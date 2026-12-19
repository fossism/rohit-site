import * as THREE from 'three';
import {
  CHOWK_SHRINE,
  NORTH_POND,
  clamp,
  createRng,
  islandSignedDistance,
  isClearForProp,
  isGoodTallTreeSpot,
  lerp,
  pondSignedDist,
  terrainHeight,
} from './terrainMath.ts';
import { mergeColoredGeometries, tintGeometry } from './terrainFeatures.ts';

// Handcrafted sculpted miniature foliage & river boulders for the Bihar diorama.
// Uses InstancedMesh so hundreds of rich multi-part trees, palms, shrubs, grasses,
// reeds, and shoreline rocks render in ~10 draw calls total!

export interface FoliageHandle {
  group: THREE.Group;
  update: (timeSeconds: number) => void;
}

// Organic puffy canopy lobe helper with soft gentle ridges (clay-miniature look).
function makePuffLobe(
  radius: number,
  sx: number,
  sy: number,
  sz: number,
  seed: number,
  hexTop: string,
  hexBot: string,
  ox = 0,
  oy = 0,
  oz = 0,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const bump =
      1.0 +
      0.09 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.8 - seed * 0.7) +
      0.05 * Math.cos(y * 3.8 + x * 2.2 + seed * 1.3);
    // Gently flatten underside like real sculpted mango foliage
    const flatY = y < 0 ? y * 0.62 : y;
    pos.setXYZ(i, x * sx * bump + ox, flatY * sy * bump + oy, z * sz * bump + oz);
  }
  geo.computeVertexNormals();
  tintGeometry(geo, hexTop, hexBot, oy - radius * sy * 0.6, oy + radius * sy * 0.9);
  return geo;
}

// Sculpted mango tree trunk (slightly curved, flared root base)
function buildMangoTrunkGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const base = new THREE.CylinderGeometry(0.24, 0.42, 1.35, 8);
  base.translate(0, 0.62, 0);
  tintGeometry(base, '#6e4f37', '#4e3524', 0, 1.35);
  parts.push(base);

  const upper = new THREE.CylinderGeometry(0.16, 0.24, 1.15, 7);
  upper.rotateZ(0.12);
  upper.translate(-0.08, 1.68, 0.04);
  tintGeometry(upper, '#7a563b', '#5d412c', 1.1, 2.3);
  parts.push(upper);

  // Two short stout scaffold branches cradling the canopy
  const b1 = new THREE.CylinderGeometry(0.1, 0.16, 0.9, 6);
  b1.rotateZ(-0.55);
  b1.rotateY(0.4);
  b1.translate(0.28, 2.15, 0.18);
  tintGeometry(b1, '#755237', '#5a3d29', 1.8, 2.6);
  parts.push(b1);

  const b2 = new THREE.CylinderGeometry(0.09, 0.14, 0.85, 6);
  b2.rotateZ(0.62);
  b2.rotateY(-0.9);
  b2.translate(-0.34, 2.12, -0.14);
  tintGeometry(b2, '#755237', '#5a3d29', 1.8, 2.6);
  parts.push(b2);

  return mergeColoredGeometries(parts);
}

// Lush clustered mango tree canopy (7 overlapping sculpted lobes with warm sunset shading)
function buildMangoCanopyGeo(): THREE.BufferGeometry {
  const lobes: THREE.BufferGeometry[] = [
    makePuffLobe(1.18, 1.12, 0.86, 1.08, 1.1, '#849a42', '#3f592c', 0.0, 2.85, 0.0),
    makePuffLobe(0.84, 1.06, 0.78, 0.98, 2.3, '#90a347', '#435e2e', 0.78, 2.62, 0.34),
    makePuffLobe(0.82, 1.02, 0.76, 0.95, 3.7, '#7c943f', '#3d542b', -0.78, 2.68, -0.22),
    makePuffLobe(0.76, 1.05, 0.74, 0.96, 5.1, '#8ea044', '#40582c', 0.18, 2.62, -0.78),
    makePuffLobe(0.74, 1.0, 0.76, 0.95, 6.4, '#889e43', '#3e572b', -0.22, 2.58, 0.76),
    makePuffLobe(0.78, 1.02, 0.76, 0.98, 7.9, '#9eb04d', '#546b31', -0.28, 3.42, -0.18),
    makePuffLobe(0.62, 0.95, 0.72, 0.92, 9.2, '#a3b34f', '#5a7234', 0.42, 3.3, 0.28),
  ];
  return mergeColoredGeometries(lobes);
}

// Iconic Bihar curved Toddy Palm (Taad) trunk with subtle bark ring ridges
function buildPalmTrunkGeo(): THREE.BufferGeometry {
  const segs = 12;
  const parts: THREE.BufferGeometry[] = [];
  const totalH = 6.2;

  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const y0 = t0 * totalH;
    const y1 = t1 * totalH;
    const curve0 = Math.sin(t0 * Math.PI * 0.78) * 0.95;
    const curve1 = Math.sin(t1 * Math.PI * 0.78) * 0.95;
    const r0 = lerp(0.28, 0.125, t0) * (i === 0 ? 1.25 : 1.0);
    const r1 = lerp(0.28, 0.125, t1) * 1.06; // subtle ring flare

    const segGeo = new THREE.CylinderGeometry(r1, r0, (y1 - y0) * 1.08, 7);
    const tilt = Math.atan2(curve1 - curve0, y1 - y0);
    segGeo.rotateZ(-tilt);
    segGeo.translate((curve0 + curve1) * 0.5, (y0 + y1) * 0.5, 0);
    tintGeometry(
      segGeo,
      i % 2 === 0 ? '#7f6246' : '#6b4f37',
      '#533d2a',
      y0,
      y1,
    );
    parts.push(segGeo);
  }
  return mergeColoredGeometries(parts);
}

// Arched fan-palm crown positioned cleanly at the curved trunk tip (x≈0.58, y≈6.2)
function buildPalmCrownGeo(): THREE.BufferGeometry {
  const tipX = Math.sin(Math.PI * 0.78) * 0.95;
  const tipY = 6.18;
  const fronds: THREE.BufferGeometry[] = [];

  const rings = [
    { count: 6, pitch: 0.42, len: 1.95, width: 0.52, yOff: 0.18, hexTop: '#93a645', hexBot: '#566d32' },
    { count: 7, pitch: 0.88, len: 2.25, width: 0.58, yOff: 0.0, hexTop: '#7f953f', hexBot: '#465d2b' },
    { count: 5, pitch: 1.24, len: 1.65, width: 0.48, yOff: -0.18, hexTop: '#6d8237', hexBot: '#3c4f26' },
  ];

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r]!;
    for (let i = 0; i < ring.count; i++) {
      const yaw = (i / ring.count) * Math.PI * 2 + r * 0.52;
      // Arched diamond-like ribbed palm leaf built from a subtly curved tapered plane
      const fGeo = new THREE.BoxGeometry(ring.width, 0.055, ring.len, 2, 1, 5);
      const pos = fGeo.getAttribute('position');
      for (let v = 0; v < pos.count; v++) {
        const px = pos.getX(v);
        const py = pos.getY(v);
        const pz = pos.getZ(v); // -len/2 .. len/2
        const t = clamp((pz + ring.len * 0.5) / ring.len, 0, 1);
        const taper = Math.sin(Math.pow(t, 0.7) * Math.PI);
        const arch = Math.sin(t * Math.PI) * 0.28 - t * t * 0.62;
        const rib = Math.abs(px) * 0.14;
        pos.setXYZ(v, px * (0.28 + 0.92 * taper), py + arch + rib, pz + ring.len * 0.48);
      }
      fGeo.computeVertexNormals();
      tintGeometry(fGeo, ring.hexTop, ring.hexBot, -0.5, 0.35);
      fGeo.rotateX(ring.pitch - 0.35);
      fGeo.rotateY(yaw);
      fGeo.translate(tipX, tipY + ring.yOff, 0);
      fronds.push(fGeo);
    }
  }

  // Tiny cluster of dark palm fruits nestled beneath fronds
  const fruit = new THREE.DodecahedronGeometry(0.24, 0);
  fruit.translate(tipX, tipY - 0.22, 0);
  tintGeometry(fruit, '#5b3c25', '#3e2717');
  fronds.push(fruit);

  return mergeColoredGeometries(fronds);
}

// Sculpted river boulder with flat seated base
function buildRockGeo(seed: number): THREE.BufferGeometry {
  const geo = new THREE.DodecahedronGeometry(0.65, 1);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      0.86 +
      0.22 * Math.sin(x * 3.4 + seed) * Math.cos(z * 2.9 - seed * 0.8) +
      0.1 * Math.cos(y * 4.2 + seed * 1.4);
    const flatY = y < -0.18 ? lerp(y, -0.22, 0.72) : y * 0.68;
    pos.setXYZ(i, x * n * 1.28, flatY * n, z * n * 1.04);
  }
  geo.computeVertexNormals();
  tintGeometry(geo, '#9f9482', '#655c50', -0.28, 0.45);
  return geo;
}

// Low clustered shrub / orchard undergrowth bush
function buildShrubGeo(): THREE.BufferGeometry {
  return mergeColoredGeometries([
    makePuffLobe(0.55, 1.15, 0.78, 1.05, 1.5, '#7f933e', '#3e5229', 0, 0.24, 0),
    makePuffLobe(0.42, 1.05, 0.72, 0.98, 3.2, '#8fa046', '#455a2c', 0.42, 0.2, 0.16),
    makePuffLobe(0.38, 1.0, 0.7, 0.95, 4.9, '#73893b', '#3a4d27', -0.36, 0.18, -0.18),
  ]);
}

// Small crossed grass/mustard flower tuft
function buildTuftGeo(): THREE.BufferGeometry {
  const blades: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const yaw = (i / 4) * Math.PI + 0.2;
    const b = new THREE.ConeGeometry(0.11, 0.42, 4);
    b.scale(1.2, 1.0, 0.28);
    b.rotateZ((i % 2 === 0 ? 1 : -1) * 0.24);
    b.rotateY(yaw);
    b.translate(Math.cos(yaw) * 0.08, 0.18, Math.sin(yaw) * 0.08);
    tintGeometry(b, '#b9b850', '#5a6e34', 0, 0.4);
    blades.push(b);
  }
  return mergeColoredGeometries(blades);
}

// Tall slender lakeside reed clump
function buildReedGeo(): THREE.BufferGeometry {
  const stalks: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const h = 0.72 + (i % 3) * 0.24;
    const s = new THREE.CylinderGeometry(0.022, 0.045, h, 4);
    s.rotateZ((i % 2 === 0 ? 1 : -1) * 0.14);
    s.rotateY(ang);
    s.translate(Math.cos(ang) * 0.16, h * 0.45, Math.sin(ang) * 0.16);
    tintGeometry(s, '#8d9b4f', '#425b37', 0, h);
    stalks.push(s);
    if (i < 2) {
      const tip = new THREE.CylinderGeometry(0.042, 0.036, 0.2, 5);
      tip.translate(Math.cos(ang) * 0.2, h * 0.88, Math.sin(ang) * 0.2);
      tintGeometry(tip, '#6c4930', '#4f3320', h * 0.78, h);
      stalks.push(tip);
    }
  }
  return mergeColoredGeometries(stalks);
}

// Hero sacred Peepal/Banyan tree anchored on the central octagonal chowk shrine
function buildHeroChowkTree(): { group: THREE.Group; crown: THREE.Mesh } {
  const group = new THREE.Group();
  group.name = 'bihar-sacred-chowk-tree';
  group.position.set(CHOWK_SHRINE.cx - 0.15, 0.52, CHOWK_SHRINE.cz - 0.15);

  const trunkParts: THREE.BufferGeometry[] = [];
  // Broad buttressed central trunk
  const main = new THREE.CylinderGeometry(0.32, 0.58, 2.35, 9);
  main.translate(0, 1.15, 0);
  tintGeometry(main, '#78573d', '#4c3424', 0, 2.35);
  trunkParts.push(main);

  // Subtle aerial prop roots & flared root spurs resting onto the stone chabutra
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const root = new THREE.CylinderGeometry(0.075, 0.12, 1.9, 6);
    root.rotateZ(0.22);
    root.rotateY(a);
    root.translate(Math.cos(a) * 0.68, 0.92, Math.sin(a) * 0.68);
    tintGeometry(root, '#6c4d35', '#4c3525', 0, 1.8);
    trunkParts.push(root);
  }

  const trunkMesh = new THREE.Mesh(
    mergeColoredGeometries(trunkParts),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }),
  );
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  group.add(trunkMesh);

  // Majestic broad layered parasol crown
  const crownGeo = mergeColoredGeometries([
    makePuffLobe(1.45, 1.25, 0.72, 1.22, 2.2, '#8fa345', '#415b2d', 0.0, 2.95, 0.0),
    makePuffLobe(1.08, 1.18, 0.68, 1.05, 3.8, '#9cb04c', '#4b6530', 1.15, 2.68, 0.42),
    makePuffLobe(1.06, 1.15, 0.68, 1.02, 5.4, '#889e42', '#3f572b', -1.12, 2.75, -0.34),
    makePuffLobe(0.95, 1.12, 0.66, 1.0, 7.1, '#94a846', '#435d2e', 0.25, 2.65, -1.08),
    makePuffLobe(0.92, 1.08, 0.65, 0.98, 8.6, '#90a444', '#40592c', -0.22, 2.62, 1.02),
    makePuffLobe(0.98, 1.1, 0.74, 1.05, 10.1, '#aab954', '#5c7535', -0.32, 3.68, -0.15),
    makePuffLobe(0.76, 1.0, 0.68, 0.96, 11.4, '#b2be57', '#667e38', 0.52, 3.55, 0.24),
  ]);
  const crown = new THREE.Mesh(
    crownGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }),
  );
  crown.castShadow = true;
  crown.receiveShadow = true;
  group.add(crown);

  return { group, crown };
}

export function buildFoliageAndRocks(): FoliageHandle {
  const group = new THREE.Group();
  group.name = 'bihar-foliage-and-rocks';

  const rng = createRng(20261219);
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  // 1. Hero Sacred Chowk Tree
  const hero = buildHeroChowkTree();
  group.add(hero.group);

  // 2. Mango Trees (curated artistic groves framing north, west, and far east-back + scattered)
  const mangoCandidates: { x: number; z: number; s: number }[] = [
    // Lush north-west mango grove behind Campus
    { x: -37.2, z: -26.5, s: 1.18 },
    { x: -34.2, z: -29.8, s: 1.02 },
    { x: -28.0, z: -30.2, s: 1.12 },
    { x: -20.0, z: -30.0, s: 0.94 },
    { x: -12.2, z: -29.5, s: 1.14 },
    // North lotus pond framing pair
    { x: -9.4, z: -25.8, s: 1.08 },
    { x: 4.8, z: -26.0, s: 1.02 },
    { x: -5.4, z: -29.8, s: 0.92 },
    { x: 1.6, z: -29.8, s: 1.06 },
    // North-east grove behind Workshop
    { x: 8.6, z: -29.4, s: 1.12 },
    { x: 15.8, z: -30.2, s: 0.96 },
    { x: 24.4, z: -29.9, s: 1.15 },
    { x: 32.0, z: -28.6, s: 1.05 },
    { x: 35.8, z: -25.0, s: 1.16 },
    // West orchard cluster flanking Campus & Station
    { x: -40.2, z: -21.8, s: 1.02 },
    { x: -40.6, z: -13.6, s: 0.95 },
    { x: -40.2, z: -5.8, s: 1.08 },
    { x: -40.5, z: 5.8, s: 0.92 },
    { x: -40.6, z: 14.8, s: 0.88 },
    // East bank grove (pulled well back toward +X outer edge & north so Ghat stays crystal clear)
    { x: 39.2, z: -21.2, s: 1.08 },
    { x: 39.6, z: -13.2, s: 0.96 },
    { x: 38.8, z: -5.6, s: 1.02 },
    { x: 39.4, z: 5.8, s: 0.86 },
    // Intimate central N-S corridor mango accents (well clear of roads & footprints)
    { x: -7.8, z: -11.2, s: 0.82 },
    { x: 3.4, z: -11.6, s: 0.78 },
    { x: -7.6, z: -21.8, s: 0.76 },
    { x: 3.6, z: -22.2, s: 0.84 },
    { x: -7.8, z: 7.2, s: 0.72 },
    { x: 3.6, z: 7.0, s: 0.72 },
  ];

  const validMangos = mangoCandidates.filter((m) => isGoodTallTreeSpot(m.x, m.z, 0.75 * m.s));
  const mangoTrunkGeo = buildMangoTrunkGeo();
  const mangoCanopyGeo = buildMangoCanopyGeo();
  const mangoTrunks = new THREE.InstancedMesh(
    mangoTrunkGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }),
    validMangos.length,
  );
  const mangoCanopies = new THREE.InstancedMesh(
    mangoCanopyGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.89 }),
    validMangos.length,
  );
  mangoTrunks.castShadow = true;
  mangoTrunks.receiveShadow = true;
  mangoCanopies.castShadow = true;
  mangoCanopies.receiveShadow = true;

  const mangoTints = ['#ffffff', '#f5ebc8', '#dce6c8', '#efe0be', '#e5ebd0'];
  for (let i = 0; i < validMangos.length; i++) {
    const m = validMangos[i]!;
    const y = terrainHeight(m.x, m.z) - 0.08;
    dummy.position.set(m.x, y, m.z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const sx = m.s * (0.94 + rng() * 0.14);
    const sy = m.s * (0.9 + rng() * 0.22);
    dummy.scale.set(sx, sy, sx);
    dummy.updateMatrix();
    mangoTrunks.setMatrixAt(i, dummy.matrix);
    mangoCanopies.setMatrixAt(i, dummy.matrix);
    colorTmp.set(mangoTints[i % mangoTints.length]!);
    mangoCanopies.setColorAt(i, colorTmp);
  }
  mangoTrunks.instanceMatrix.needsUpdate = true;
  mangoCanopies.instanceMatrix.needsUpdate = true;
  if (mangoCanopies.instanceColor) mangoCanopies.instanceColor.needsUpdate = true;
  group.add(mangoTrunks, mangoCanopies);

  // 3. Iconic Bihar Toddy Palms (Taad) — slender silhouettes against the hazy hills!
  const palmCandidates: { x: number; z: number; s: number }[] = [
    // Back north skyline silhouettes
    { x: -38.8, z: -24.2, s: 1.12 },
    { x: -30.5, z: -29.2, s: 1.2 },
    { x: -23.0, z: -30.4, s: 1.05 },
    { x: -16.8, z: -29.4, s: 1.18 },
    { x: -8.6, z: -28.6, s: 1.22 },
    { x: 3.4, z: -28.8, s: 1.15 },
    { x: 12.2, z: -29.6, s: 1.1 },
    { x: 20.6, z: -30.2, s: 1.22 },
    { x: 28.4, z: -29.5, s: 1.08 },
    { x: 34.4, z: -27.8, s: 1.18 },
    // Graceful west bank palms
    { x: -41.4, z: -18.2, s: 1.15 },
    { x: -41.6, z: -9.5, s: 1.04 },
    { x: -41.2, z: -2.4, s: 0.96 },
    { x: -41.0, z: 9.2, s: 1.0 },
    // East bank outer edge (kept far right so never blocking Workshop or Ghat!)
    { x: 40.6, z: -17.6, s: 1.14 },
    { x: 40.8, z: -8.8, s: 1.02 },
    { x: 40.2, z: -1.8, s: 0.94 },
    { x: 40.4, z: 12.8, s: 0.92 },
  ];

  const validPalms = palmCandidates.filter((p) => isGoodTallTreeSpot(p.x, p.z, 0.55));
  const palmTrunkGeo = buildPalmTrunkGeo();
  const palmCrownGeo = buildPalmCrownGeo();
  const palmTrunks = new THREE.InstancedMesh(
    palmTrunkGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
    validPalms.length,
  );
  const palmCrowns = new THREE.InstancedMesh(
    palmCrownGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }),
    validPalms.length,
  );
  palmTrunks.castShadow = true;
  palmTrunks.receiveShadow = true;
  palmCrowns.castShadow = true;
  palmCrowns.receiveShadow = true;

  for (let i = 0; i < validPalms.length; i++) {
    const p = validPalms[i]!;
    const y = terrainHeight(p.x, p.z) - 0.1;
    // Lean slightly gracefully away from island center toward the river light
    const outwardYaw = Math.atan2(-p.z, p.x) + (rng() - 0.5) * 1.1;
    dummy.position.set(p.x, y, p.z);
    dummy.rotation.set(0, outwardYaw, (rng() - 0.5) * 0.08);
    dummy.scale.set(p.s * 0.96, p.s * (0.9 + rng() * 0.22), p.s * 0.96);
    dummy.updateMatrix();
    palmTrunks.setMatrixAt(i, dummy.matrix);
    palmCrowns.setMatrixAt(i, dummy.matrix);
    colorTmp.set(i % 2 === 0 ? '#ffffff' : '#f2eac6');
    palmCrowns.setColorAt(i, colorTmp);
  }
  palmTrunks.instanceMatrix.needsUpdate = true;
  palmCrowns.instanceMatrix.needsUpdate = true;
  if (palmCrowns.instanceColor) palmCrowns.instanceColor.needsUpdate = true;
  group.add(palmTrunks, palmCrowns);

  // 4. Low Shrubs & Orchard Undergrowth (fill bases of groves & road margins gently)
  const shrubTransforms: THREE.Matrix4[] = [];
  const shrubColors: THREE.Color[] = [];
  const shrubPalette = ['#ffffff', '#e7e2b2', '#d7e2bd', '#f4d9a2'];

  const pushShrub = (x: number, z: number, s: number) => {
    if (!isClearForProp(x, z, 0.35 * s)) return;
    const y = terrainHeight(x, z) - 0.06;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(s * (0.9 + rng() * 0.25), s * (0.8 + rng() * 0.3), s * (0.9 + rng() * 0.25));
    dummy.updateMatrix();
    shrubTransforms.push(dummy.matrix.clone());
    shrubColors.push(new THREE.Color(shrubPalette[Math.floor(rng() * shrubPalette.length)]!));
  };

  // Cluster softly under mangos
  for (let i = 0; i < validMangos.length; i++) {
    const m = validMangos[i]!;
    const count = 2 + Math.floor(rng() * 2);
    for (let k = 0; k < count; k++) {
      const ang = rng() * Math.PI * 2;
      const rad = 1.2 + rng() * 1.1;
      pushShrub(m.x + Math.cos(ang) * rad, m.z + Math.sin(ang) * rad, 0.65 + rng() * 0.55);
    }
  }
  // Scatter organic low greenery along central corridor & outer terraces
  for (let attempt = 0; attempt < 220; attempt++) {
    const x = lerp(-41.5, 41.5, rng());
    const z = lerp(-30.5, 22.5, rng());
    pushShrub(x, z, 0.55 + rng() * 0.55);
    if (shrubTransforms.length >= 115) break;
  }

  const shrubGeo = buildShrubGeo();
  const shrubs = new THREE.InstancedMesh(
    shrubGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
    shrubTransforms.length,
  );
  shrubs.castShadow = true;
  shrubs.receiveShadow = true;
  for (let i = 0; i < shrubTransforms.length; i++) {
    shrubs.setMatrixAt(i, shrubTransforms[i]!);
    shrubs.setColorAt(i, shrubColors[i]!);
  }
  shrubs.instanceMatrix.needsUpdate = true;
  if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
  group.add(shrubs);

  // 5. Grass & Mustard Flower Tufts (subtle painterly micro-detail!)
  const tuftMatrices: THREE.Matrix4[] = [];
  const tuftColors: THREE.Color[] = [];
  const tuftPalette = ['#b8be56', '#d8be48', '#899f44', '#c5a54a', '#a1b24a'];

  for (let i = 0; i < 650; i++) {
    const x = lerp(-42, 42, rng());
    const z = lerp(-31, 23, rng());
    if (!isClearForProp(x, z, 0.25)) continue;
    const y = terrainHeight(x, z) - 0.03;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const s = 0.72 + rng() * 0.85;
    dummy.scale.set(s, s * (0.7 + rng() * 0.65), s);
    dummy.updateMatrix();
    tuftMatrices.push(dummy.matrix.clone());
    tuftColors.push(new THREE.Color(tuftPalette[Math.floor(rng() * tuftPalette.length)]!));
    if (tuftMatrices.length >= 210) break;
  }

  const tufts = new THREE.InstancedMesh(
    buildTuftGeo(),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    tuftMatrices.length,
  );
  tufts.receiveShadow = true;
  for (let i = 0; i < tuftMatrices.length; i++) {
    tufts.setMatrixAt(i, tuftMatrices[i]!);
    tufts.setColorAt(i, tuftColors[i]!);
  }
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  group.add(tufts);

  // 6. Rock-lined Irregular Shores (2 sculpted boulder prototypes, strictly avoiding Ghat steps & rail!)
  const rockMatricesA: THREE.Matrix4[] = [];
  const rockMatricesB: THREE.Matrix4[] = [];
  const rockColorsA: THREE.Color[] = [];
  const rockColorsB: THREE.Color[] = [];
  const rockPalette = ['#b4a38c', '#988b79', '#a6876d', '#868077', '#bda483'];

  const sampleCount = 340;
  for (let i = 0; i < sampleCount; i++) {
    const ang = (i / sampleCount) * Math.PI * 2 + (rng() - 0.5) * 0.05;
    // March outward from center to find exact shoreline contour
    let r = 20;
    while (r < 54) {
      const rx = Math.cos(ang) * r * 1.15;
      const rz = Math.sin(ang) * r * 0.85 - 4.0;
      if (islandSignedDistance(rx, rz) >= 0.0) {
        // Check Ghat step exclusion and rail corridor exclusion
        const nearGhatSteps = rx >= 4.8 && rx <= 33.4 && rz >= 21.2 && rz <= 29.0;
        const nearWestRail = rx <= -38.0 && Math.abs(rz - 22.0) <= 3.0;
        if (!nearGhatSteps && !nearWestRail && isClearForProp(rx, rz, 0.25, { allowShore: true })) {
          const cluster = rng() > 0.42 ? 1 : 2;
          for (let c = 0; c < cluster; c++) {
            const ox = rx + (rng() - 0.5) * 1.65;
            const oz = rz + (rng() - 0.5) * 1.45;
            if (ox >= 4.8 && ox <= 33.4 && oz >= 21.2 && oz <= 29.0) continue;
            const h = terrainHeight(ox, oz);
            // Only place rocks right around the bank & water edge
            if (h > 0.28 || h < -1.15) continue;
            dummy.position.set(ox, h - 0.08, oz);
            dummy.rotation.set(
              (rng() - 0.5) * 0.22,
              rng() * Math.PI * 2,
              (rng() - 0.5) * 0.22,
            );
            const s = 0.48 + rng() * 1.05;
            dummy.scale.set(s * (0.9 + rng() * 0.35), s * (0.65 + rng() * 0.5), s * (0.9 + rng() * 0.3));
            dummy.updateMatrix();
            const col = new THREE.Color(rockPalette[Math.floor(rng() * rockPalette.length)]!);
            if (rng() > 0.5) {
              rockMatricesA.push(dummy.matrix.clone());
              rockColorsA.push(col);
            } else {
              rockMatricesB.push(dummy.matrix.clone());
              rockColorsB.push(col);
            }
          }
        }
        break;
      }
      r += 0.65;
    }
  }

  // Add subtle river overlook flat stones near the south end of central corridor (x -4..1, z 22..24)
  for (let i = 0; i < 6; i++) {
    const ox = lerp(-4.8, 2.8, i / 5) + (rng() - 0.5) * 0.7;
    const oz = 24.4 + (rng() - 0.5) * 0.9;
    const h = terrainHeight(ox, oz);
    dummy.position.set(ox, clamp(h - 0.05, -0.78, -0.1), oz);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const s = 0.7 + rng() * 0.55;
    dummy.scale.set(s * 1.25, s * 0.55, s);
    dummy.updateMatrix();
    rockMatricesA.push(dummy.matrix.clone());
    rockColorsA.push(new THREE.Color('#a79883'));
  }

  const makeRockMesh = (
    geo: THREE.BufferGeometry,
    mats: THREE.Matrix4[],
    cols: THREE.Color[],
  ) => {
    const mesh = new THREE.InstancedMesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 }),
      mats.length,
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    for (let i = 0; i < mats.length; i++) {
      mesh.setMatrixAt(i, mats[i]!);
      mesh.setColorAt(i, cols[i]!);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  };

  if (rockMatricesA.length > 0) {
    group.add(makeRockMesh(buildRockGeo(1.7), rockMatricesA, rockColorsA));
  }
  if (rockMatricesB.length > 0) {
    group.add(makeRockMesh(buildRockGeo(6.3), rockMatricesB, rockColorsB));
  }

  // 7. Shoreline & Pond-Edge Reeds / Cattails
  const reedMatrices: THREE.Matrix4[] = [];
  // Quiet north pond edge reeds
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + rng() * 0.2;
    const x = NORTH_POND.cx + Math.cos(ang) * (NORTH_POND.rx + 0.12);
    const z = NORTH_POND.cz + Math.sin(ang) * (NORTH_POND.rz + 0.1);
    if (pondSignedDist(x, z) < -0.25) continue;
    // Leave south pond view slightly open
    if (Math.sin(ang) > 0.72) continue;
    dummy.position.set(x, NORTH_POND.waterY - 0.14, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const s = 0.75 + rng() * 0.55;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    reedMatrices.push(dummy.matrix.clone());
  }
  // Quiet coves along river shoreline (strictly outside Ghat steps and rail)
  for (let i = 0; i < 140; i++) {
    const ang = (i / 140) * Math.PI * 2;
    let r = 22;
    while (r < 54) {
      const rx = Math.cos(ang) * r * 1.15;
      const rz = Math.sin(ang) * r * 0.85 - 4.0;
      const sd = islandSignedDistance(rx, rz);
      if (sd >= 0.05) {
        const nearGhat = rx >= 4.2 && rx <= 33.8 && rz >= 20.5 && rz <= 29.0;
        const nearRail = rx <= -36.5 && Math.abs(rz - 22.0) <= 3.5;
        if (!nearGhat && !nearRail && rng() < 0.34) {
          dummy.position.set(rx, -0.62, rz);
          dummy.rotation.set(0, rng() * Math.PI * 2, 0);
          const s = 0.8 + rng() * 0.65;
          dummy.scale.set(s, s * (0.85 + rng() * 0.35), s);
          dummy.updateMatrix();
          reedMatrices.push(dummy.matrix.clone());
        }
        break;
      }
      r += 0.8;
    }
  }

  if (reedMatrices.length > 0) {
    const reeds = new THREE.InstancedMesh(
      buildReedGeo(),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
      reedMatrices.length,
    );
    reeds.receiveShadow = true;
    for (let i = 0; i < reedMatrices.length; i++) {
      reeds.setMatrixAt(i, reedMatrices[i]!);
    }
    reeds.instanceMatrix.needsUpdate = true;
    group.add(reeds);
  }

  // 8. Tiny terracotta mileposts marking the straight road entrance edges (strictly outside z=-1.5..3.5!)
  const postGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.56, 6);
  postGeo.translate(0, 0.28, 0);
  tintGeometry(postGeo, '#d9a16e', '#a95838', 0, 0.56);
  const postSpots = [
    [-9.2, -1.75],
    [5.2, -1.75],
    [-9.2, 3.75],
    [5.2, 3.75],
    [-25.5, -1.75],
    [16.5, -1.75],
    [-25.5, 3.75],
    [16.5, 3.75],
  ] as const;
  const posts = new THREE.InstancedMesh(
    postGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    postSpots.length,
  );
  posts.castShadow = true;
  posts.receiveShadow = true;
  for (let i = 0; i < postSpots.length; i++) {
    const [px, pz] = postSpots[i]!;
    dummy.position.set(px, 0, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
  }
  posts.instanceMatrix.needsUpdate = true;
  group.add(posts);

  return {
    group,
    update(timeSeconds: number) {
      // Gentle evening river breeze swaying the sacred chowk tree crown subtly
      // (its pivot sits right on top of its own trunk, keeping it anchored).
      hero.crown.rotation.z = Math.sin(timeSeconds * 0.85) * 0.016;
      hero.crown.rotation.x = Math.cos(timeSeconds * 0.62) * 0.011;
    },
  };
}
