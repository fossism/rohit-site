import * as THREE from 'three';
import { mergeStaticGroup } from './batch';

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintGeometry(
  geo: THREE.BufferGeometry,
  colorFn: (x: number, y: number, z: number, ny: number) => THREE.Color,
): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  if (!nonIndexed.getAttribute('normal')) {
    nonIndexed.computeVertexNormals();
  }
  const pos = nonIndexed.getAttribute('position');
  const norm = nonIndexed.getAttribute('normal');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const c = colorFn(pos.getX(i), pos.getY(i), pos.getZ(i), norm.getY(i));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  nonIndexed.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return nonIndexed;
}

function solidColorGeometry(
  geo: THREE.BufferGeometry,
  hex: number,
  jitter = 0.03,
  seed = 101,
): THREE.BufferGeometry {
  const rand = createRng(seed);
  const base = new THREE.Color(hex);
  const out = geo.index ? geo.toNonIndexed() : geo;
  if (!out.getAttribute('normal')) {
    out.computeVertexNormals();
  }
  const pos = out.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 3) {
    const delta = (rand() - 0.5) * jitter;
    c.copy(base).offsetHSL(0, 0, delta);
    for (let k = 0; k < 3; k += 1) {
      colors[(i + k) * 3] = c.r;
      colors[(i + k) * 3 + 1] = c.g;
      colors[(i + k) * 3 + 2] = c.b;
    }
  }
  out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return out;
}

function createSolarCellTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f2345';
    ctx.fillRect(0, 0, 256, 160);

    const cols = 8;
    const rows = 5;
    const cw = 256 / cols;
    const ch = 160 / rows;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const shift = (r + c) % 2 === 0 ? 5 : -4;
        ctx.fillStyle = `rgb(${21 + shift}, ${49 + shift}, ${96 + shift})`;
        ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
      }
    }

    // Crisp silver cell grid & subtle busbars
    ctx.strokeStyle = 'rgba(196, 220, 246, 0.58)';
    ctx.lineWidth = 1.5;
    for (let c = 1; c < cols; c += 1) {
      ctx.beginPath();
      ctx.moveTo(c * cw, 0);
      ctx.lineTo(c * cw, 160);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r += 1) {
      ctx.beginPath();
      ctx.moveTo(0, r * ch);
      ctx.lineTo(256, r * ch);
      ctx.stroke();
    }

    // Diagonal sky reflection sheen
    const grad = ctx.createLinearGradient(0, 0, 256, 160);
    grad.addColorStop(0, 'rgba(204, 228, 255, 0.22)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    grad.addColorStop(1, 'rgba(8, 18, 38, 0.2)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 160);

    // Outer anodized rim
    ctx.strokeStyle = '#d3dbe2';
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, 251, 155);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildIslandGeometry(): THREE.BufferGeometry {
  const rand = createRng(9041);
  const segs = 24;
  const rx = 10.0;
  const rz = 8.0;

  // Radial profiles from deep seabed up to flat top plateau at y = 0
  const rings: Array<{ scale: number; y: number; wobble: number }> = [
    { scale: 1.07, y: -1.65, wobble: 0.08 },
    { scale: 1.02, y: -0.78, wobble: 0.07 },
    { scale: 0.99, y: -0.5, wobble: 0.06 },
    { scale: 0.93, y: -0.14, wobble: 0.05 },
    { scale: 0.87, y: 0.0, wobble: 0.035 },
  ];

  // Shared organic silhouette around angle
  const angleFactors: number[] = [];
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    const wave =
      Math.sin(a * 3 + 0.6) * 0.045 +
      Math.cos(a * 5 - 1.1) * 0.03 +
      (rand() - 0.5) * 0.04;
    angleFactors.push(1.0 + wave);
  }

  const positions: number[] = [];
  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]): void => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  const ringPts: Array<Array<[number, number, number]>> = rings.map((ring) => {
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i < segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      const f = (angleFactors[i] ?? 1) + (rand() - 0.5) * ring.wobble;
      const y = ring.y === 0 ? 0 : ring.y + (rand() - 0.5) * 0.06;
      pts.push([Math.cos(a) * rx * ring.scale * f, y, Math.sin(a) * rz * ring.scale * f]);
    }
    return pts;
  });

  // Side rocky facets between rings
  for (let r = 0; r < ringPts.length - 1; r += 1) {
    const lower = ringPts[r]!;
    const upper = ringPts[r + 1]!;
    for (let i = 0; i < segs; i += 1) {
      const next = (i + 1) % segs;
      const l0 = lower[i]!;
      const l1 = lower[next]!;
      const u0 = upper[i]!;
      const u1 = upper[next]!;
      pushTri(l0, u0, u1);
      pushTri(l0, u1, l1);
    }
  }

  // Flat grassy plateau cap at y = 0
  const topRing = ringPts[ringPts.length - 1]!;
  const center: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < segs; i += 1) {
    const next = (i + 1) % segs;
    pushTri(center, topRing[next]!, topRing[i]!);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();

  const cGrassA = new THREE.Color(0x6d8e4a);
  const cGrassB = new THREE.Color(0x839e56);
  const cMoss = new THREE.Color(0x5d7244);
  const cRockLight = new THREE.Color(0x8a8172);
  const cRockDark = new THREE.Color(0x5e5950);
  const cWetShore = new THREE.Color(0x46453e);

  return paintGeometry(geo, (x, y, z, ny) => {
    const n = (Math.sin(x * 0.72 + z * 0.54) + Math.cos(z * 0.91 - x * 0.43)) * 0.5;
    if (ny > 0.78 && y > -0.05) {
      // Soft meadow variation across flat plateau
      return new THREE.Color().lerpColors(cGrassA, cGrassB, Math.max(0, Math.min(1, 0.5 + n * 0.45)));
    }
    if (y > -0.22) {
      return new THREE.Color().lerpColors(cRockLight, cMoss, 0.42 + n * 0.2);
    }
    if (y > -0.62) {
      return new THREE.Color().lerpColors(cRockDark, cRockLight, Math.max(0, Math.min(1, 0.5 + n * 0.4)));
    }
    return new THREE.Color().lerpColors(cWetShore, cRockDark, 0.4);
  });
}

function buildWheatRowGeometry(
  originX: number,
  originZ: number,
  length: number,
  depth: number,
  stalkCount: number,
  seed: number,
): THREE.BufferGeometry {
  const rand = createRng(seed);
  const positions: number[] = [];
  const colors: number[] = [];
  const cBase = new THREE.Color(0x9b7128);
  const cMid = new THREE.Color(0xcfa13e);
  const cTip = new THREE.Color(0xeac968);

  const pushTri = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    c0: THREE.Color,
    c1: THREE.Color,
    c2: THREE.Color,
  ): void => {
    positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    colors.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c2.r, c2.g, c2.b);
  };

  for (let i = 0; i < stalkCount; i += 1) {
    const x = originX + (rand() - 0.5) * length;
    const z = originZ + (rand() - 0.5) * depth;
    const h = 0.62 + rand() * 0.34;
    const leanX = (rand() - 0.5) * 0.14;
    const leanZ = (rand() - 0.5) * 0.14;
    const w = 0.11 + rand() * 0.05;
    const ang = rand() * Math.PI;
    const dx = Math.cos(ang) * w;
    const dz = Math.sin(ang) * w;
    const shade = (rand() - 0.5) * 0.06;
    const base = cBase.clone().offsetHSL(0, 0, shade);
    const tip = new THREE.Color().lerpColors(cMid, cTip, rand()).offsetHSL(0, 0, shade);

    // Crossed blade pair for fullness from every orbit angle
    pushTri([x - dx, 0, z - dz], [x + dx, 0, z + dz], [x + leanX, h, z + leanZ], base, base, tip);
    pushTri([x + dz, 0, z - dx], [x - dz, 0, z + dx], [x + leanX * 0.6, h * 0.94, z + leanZ * 0.6], base, base, tip);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildTurbineBladeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.08, 0.0);
  shape.lineTo(0.11, 0.0);
  shape.lineTo(0.065, 2.38);
  shape.lineTo(-0.025, 2.38);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: false });
  geo.translate(0, 0, -0.0225);
  // Subtle aerodynamic pitch twist
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, y / 2.38));
    const twist = 0.24 * (1 - t * 0.72);
    const cos = Math.cos(twist);
    const sin = Math.sin(twist);
    pos.setXYZ(i, x * cos - z * sin, y, x * sin + z * cos);
  }
  geo.computeVertexNormals();
  return solidColorGeometry(geo, 0xf3efe5, 0.02, 711);
}

/**
 * Builds a small low-poly green rocky archipelago island hosting a solar farm
 * (neat rows of tilted gridded blue PV panels), warm golden wheat patch,
 * rotating white wind turbine, and tiny inverter service hut.
 *
 * Island radius: ~10 (X) x ~8 (Z), flat plateau at y = 0, sea level y = -0.55.
 * Returns an animation updater for turbine rotation, beacon pulse, and wheat sway.
 */
export function buildSolar(parent: THREE.Group): (t: number) => void {
  const root = new THREE.Group();
  root.name = 'island-solar-farm';
  parent.add(root);

  const staticGroup = new THREE.Group();
  staticGroup.name = 'solar-static';
  root.add(staticGroup);

  const matteVertexMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
  });

  const doubleVertexMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
    flatShading: true,
  });

  const metalVertexMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.65,
    flatShading: true,
  });

  const pvMat = new THREE.MeshStandardMaterial({
    map: createSolarCellTexture(),
    roughness: 0.26,
    metalness: 0.56,
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff4d14,
    emissiveIntensity: 0.9,
    roughness: 0.35,
    metalness: 0.1,
  });

  const addPainted = (
    geo: THREE.BufferGeometry,
    hex: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    seed: number,
    castShadow = true,
    receiveShadow = true,
    jitter = 0.025,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(solidColorGeometry(geo, hex, jitter, seed), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    staticGroup.add(mesh);
    return mesh;
  };

  // 1. Low-poly green rocky island plateau (flat y = 0, submerged below sea y = -0.55)
  const islandMesh = new THREE.Mesh(buildIslandGeometry(), matteVertexMat);
  islandMesh.castShadow = true;
  islandMesh.receiveShadow = true;
  staticGroup.add(islandMesh);

  // Subtle shoreline seafoam rim kissing y = -0.54
  const foamGeo = solidColorGeometry(new THREE.RingGeometry(8.95, 9.65, 24), 0xcfdcd8, 0.02, 111);
  foamGeo.rotateX(-Math.PI * 0.5);
  foamGeo.scale(1.01, 1, 0.81);
  const foamMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
  });
  const foamMesh = new THREE.Mesh(foamGeo, foamMat);
  foamMesh.position.y = -0.535;
  foamMesh.receiveShadow = true;
  root.add(foamMesh);

  // Gravel pad beneath the solar array & walkway to service hut
  addPainted(new THREE.BoxGeometry(9.6, 0.05, 6.4), 0xb8aa90, matteVertexMat, -2.0, 0.025, -1.65, 202, false, true);
  addPainted(new THREE.BoxGeometry(4.2, 0.04, 1.5), 0xb2a48a, matteVertexMat, 3.2, 0.02, 1.0, 203, false, true);

  // Subtle buried-top cable conduit run from solar farm to service hut
  addPainted(new THREE.BoxGeometry(4.8, 0.08, 0.14), 0x5c6066, metalVertexMat, 2.2, 0.06, 0.2, 205, false, true);
  addPainted(new THREE.BoxGeometry(0.14, 0.08, 2.0), 0x5c6066, metalVertexMat, 4.53, 0.06, 1.15, 206, false, true);

  // 2. Solar farm: 3 neat rows x 4 tilted blue PV panels (InstancedMesh = 2 draw calls!)
  const rows = 3;
  const cols = 4;
  const panelCount = rows * cols;
  const panelW = 1.98;
  const panelD = 1.24;
  const tilt = 0.42;

  const panelGeo = new THREE.BoxGeometry(panelW, 0.06, panelD);
  const frameGeo = solidColorGeometry(new THREE.BoxGeometry(panelW + 0.08, 0.04, panelD + 0.08), 0x9aa3ac, 0.02, 301);
  const postGeo = solidColorGeometry(new THREE.BoxGeometry(0.08, 0.72, 0.08), 0x7d868f, 0.02, 302);

  const panelsMesh = new THREE.InstancedMesh(panelGeo, pvMat, panelCount);
  panelsMesh.castShadow = true;
  panelsMesh.receiveShadow = true;

  const framesMesh = new THREE.InstancedMesh(frameGeo, metalVertexMat, panelCount);
  framesMesh.castShadow = true;

  const postsMesh = new THREE.InstancedMesh(postGeo, metalVertexMat, panelCount * 2);
  postsMesh.castShadow = true;

  const dummy = new THREE.Object3D();
  let pIdx = 0;
  let postIdx = 0;
  for (let r = 0; r < rows; r += 1) {
    const pz = -3.75 + r * 2.05;
    for (let c = 0; c < cols; c += 1) {
      const px = -5.3 + c * 2.22;

      dummy.position.set(px, 0.76, pz);
      dummy.rotation.set(tilt, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      panelsMesh.setMatrixAt(pIdx, dummy.matrix);

      dummy.position.set(px, 0.73, pz - 0.01);
      dummy.updateMatrix();
      framesMesh.setMatrixAt(pIdx, dummy.matrix);

      // Rear high support post (z - 0.3) & front low support post (z + 0.3), grounded at y = 0
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(px - 0.62, 0.43, pz - 0.3);
      dummy.scale.set(1, 1.2, 1);
      dummy.updateMatrix();
      postsMesh.setMatrixAt(postIdx++, dummy.matrix);

      dummy.position.set(px + 0.62, 0.305, pz + 0.3);
      dummy.scale.set(1, 0.85, 1);
      dummy.updateMatrix();
      postsMesh.setMatrixAt(postIdx++, dummy.matrix);

      pIdx += 1;
    }
  }
  panelsMesh.instanceMatrix.needsUpdate = true;
  framesMesh.instanceMatrix.needsUpdate = true;
  postsMesh.instanceMatrix.needsUpdate = true;
  root.add(panelsMesh, framesMesh, postsMesh);

  // 3. Low-poly rocky shore boulders (single InstancedMesh)
  const boulderRand = createRng(9907);
  const rockGeo = solidColorGeometry(new THREE.DodecahedronGeometry(0.65, 0), 0x7a7467, 0.06, 401);
  const rockSpots: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + (boulderRand() - 0.5) * 0.24;
    const dist = 0.88 + boulderRand() * 0.14;
    const s = 0.55 + boulderRand() * 0.78;
    rockSpots.push([Math.cos(a) * 9.3 * dist, -0.32 + boulderRand() * 0.22, Math.sin(a) * 7.3 * dist, s]);
  }
  const bouldersMesh = new THREE.InstancedMesh(rockGeo, matteVertexMat, rockSpots.length);
  bouldersMesh.castShadow = true;
  bouldersMesh.receiveShadow = true;
  rockSpots.forEach(([x, y, z, s], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(boulderRand() * 3, boulderRand() * 3, boulderRand() * 3);
    dummy.scale.set(s * (0.9 + boulderRand() * 0.4), s * 0.65, s * (0.85 + boulderRand() * 0.4));
    dummy.updateMatrix();
    bouldersMesh.setMatrixAt(i, dummy.matrix);
  });
  bouldersMesh.instanceMatrix.needsUpdate = true;
  root.add(bouldersMesh);

  // 4. Tiny inverter service hut (warm ivory + terracotta roof, facing solar farm)
  const hx = 4.6;
  const hz = 2.65;
  addPainted(new THREE.BoxGeometry(2.45, 0.16, 1.95), 0x7d7468, matteVertexMat, hx, 0.08, hz, 501);
  addPainted(new THREE.BoxGeometry(2.15, 1.56, 1.65), 0xeae1cf, matteVertexMat, hx, 0.94, hz, 502);
  // Subtle pitched terracotta shed roof overhanging front
  const hutRoof = addPainted(new THREE.BoxGeometry(2.58, 0.12, 2.08), 0x9b5342, matteVertexMat, hx, 1.79, hz, 503);
  hutRoof.rotation.x = 0.09;
  // Door facing -Z / solar array side
  addPainted(new THREE.BoxGeometry(0.68, 1.24, 0.07), 0x3b636b, metalVertexMat, hx - 0.36, 0.78, hz - 0.82, 504);
  // Louvered inverter vent & safety-orange breaker tag on front face
  addPainted(new THREE.BoxGeometry(0.55, 0.38, 0.06), 0x677078, metalVertexMat, hx + 0.52, 1.18, hz - 0.82, 505);
  addPainted(new THREE.BoxGeometry(0.28, 0.36, 0.08), 0x89929b, metalVertexMat, hx - 0.92, 0.92, hz - 0.8, 506);
  addPainted(new THREE.BoxGeometry(0.12, 0.12, 0.09), 0xe85a20, matteVertexMat, hx - 0.92, 1.0, hz - 0.82, 507);
  // Window on +Z sunny side
  addPainted(new THREE.BoxGeometry(0.76, 0.44, 0.07), 0x2c485a, metalVertexMat, hx + 0.25, 1.14, hz + 0.82, 508);
  // Cable reel prop beside hut
  const reel = addPainted(new THREE.CylinderGeometry(0.28, 0.28, 0.28, 10), 0x9d7548, matteVertexMat, hx + 1.55, 0.28, hz - 0.25, 509);
  reel.rotation.z = Math.PI * 0.5;

  // Sparse olive shrubs tucked behind hut & far rim (keep solar rows unshaded)
  const shrubSpots: Array<[number, number, number]> = [
    [6.85, 0.38, 1.85],
    [6.35, 0.28, 3.1],
    [-7.35, 0.34, 1.55],
    [7.4, 0.32, -2.5],
  ];
  shrubSpots.forEach(([sx, sr, sz], idx) => {
    addPainted(new THREE.IcosahedronGeometry(sr, 0), idx % 2 === 0 ? 0x527542 : 0x62854b, matteVertexMat, sx, sr * 0.72, sz, 600 + idx, true, true, 0.05);
  });

  // 5. White wind turbine (static tower + nacelle; spinning rotor + pulsing beacon)
  const tx = 5.4;
  const tz = -2.25;
  const hubY = 5.95;

  addPainted(new THREE.CylinderGeometry(0.78, 0.96, 0.28, 8), 0x898276, matteVertexMat, tx, 0.14, tz, 701);
  addPainted(new THREE.CylinderGeometry(0.16, 0.34, hubY - 0.22, 12), 0xeeebe2, matteVertexMat, tx, 0.24 + (hubY - 0.22) * 0.5, tz, 702);
  // Nacelle body & safety-orange accent stripe
  addPainted(new THREE.BoxGeometry(0.48, 0.44, 0.98), 0xf2eee6, matteVertexMat, tx, hubY, tz - 0.08, 703);
  addPainted(new THREE.BoxGeometry(0.5, 0.09, 0.3), 0xff5a1f, matteVertexMat, tx, hubY + 0.02, tz - 0.26, 704);
  // Tiny aviation beacon on nacelle roof
  const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), beaconMat);
  beaconMesh.position.set(tx, hubY + 0.28, tz - 0.34);
  root.add(beaconMesh);

  // Rotating 3-blade rotor merged into a single animated mesh
  const rotorGroup = new THREE.Group();
  rotorGroup.name = 'turbine-rotor';
  rotorGroup.position.set(tx, hubY, tz + 0.48);

  const hubConeGeo = solidColorGeometry(new THREE.ConeGeometry(0.22, 0.46, 10), 0xf4f1ea, 0.015, 710);
  hubConeGeo.rotateX(Math.PI * 0.5);
  const hubMesh = new THREE.Mesh(hubConeGeo, matteVertexMat);
  hubMesh.position.z = 0.12;
  hubMesh.castShadow = true;
  rotorGroup.add(hubMesh);

  const baseBladeGeo = buildTurbineBladeGeometry();
  for (let b = 0; b < 3; b += 1) {
    const blade = new THREE.Mesh(baseBladeGeo, matteVertexMat);
    blade.rotation.z = (b * Math.PI * 2) / 3;
    blade.castShadow = true;
    rotorGroup.add(blade);
  }
  mergeStaticGroup(rotorGroup);
  root.add(rotorGroup);

  // 6. Warm golden wheat patch (3 merged swaying strips along sunny south-west flank)
  const wheatGroups: THREE.Group[] = [];
  const wheatSpecs: Array<{ x: number; z: number; len: number; depth: number; count: number; seed: number }> = [
    { x: -3.2, z: 3.15, len: 6.2, depth: 1.05, count: 52, seed: 801 },
    { x: -3.6, z: 4.15, len: 5.8, depth: 1.05, count: 50, seed: 802 },
    { x: -2.6, z: 5.05, len: 4.4, depth: 0.9, count: 38, seed: 803 },
  ];

  // Warm soil base patch under wheat so the field reads lush even between blades
  addPainted(new THREE.BoxGeometry(6.6, 0.04, 3.05), 0x7b633c, matteVertexMat, -3.2, 0.02, 4.05, 800, false, true);

  for (const spec of wheatSpecs) {
    const wg = new THREE.Group();
    wg.position.set(spec.x, 0, spec.z);
    const wMesh = new THREE.Mesh(
      buildWheatRowGeometry(0, 0, spec.len, spec.depth, spec.count, spec.seed),
      doubleVertexMat,
    );
    wMesh.castShadow = false;
    wMesh.receiveShadow = true;
    wg.add(wMesh);
    root.add(wg);
    wheatGroups.push(wg);
  }

  // Merge all static terrain/hut/tower/shrub geometry by material
  mergeStaticGroup(staticGroup);

  // Smooth animation updater (turbine spin + beacon pulse + gentle wheat breeze)
  return (t: number): void => {
    rotorGroup.rotation.z = -t * 1.15;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.8);
    beaconMat.emissiveIntensity = 0.35 + pulse * 1.15;
    for (let i = 0; i < wheatGroups.length; i += 1) {
      const wg = wheatGroups[i]!;
      wg.rotation.z = Math.sin(t * 1.4 + i * 0.85) * 0.045;
      wg.rotation.x = Math.cos(t * 1.1 + i * 0.6) * 0.02;
    }
  };
}
