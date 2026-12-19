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

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function createWarmTanStuccoTexture(): THREE.CanvasTexture {
  const rand = createRng(6217);
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8af86';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i += 1) {
      const x = Math.floor(rand() * w);
      const y = Math.floor(rand() * h);
      const d = Math.round((rand() - 0.5) * 14);
      const r = 198 + d;
      const g = 173 + d;
      const b = 132 + d;
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.24)`;
      ctx.fillRect(x, y, 2, 2);
    }
    const grad = ctx.createLinearGradient(0, h * 0.78, 0, h);
    grad.addColorStop(0, 'rgba(92, 78, 56, 0)');
    grad.addColorStop(1, 'rgba(84, 70, 48, 0.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
  });
}

function createConcretePlinthTexture(): THREE.CanvasTexture {
  const rand = createRng(6289);
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#8b8c8b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i += 1) {
      const x = Math.floor(rand() * w);
      const y = Math.floor(rand() * h);
      const d = Math.round((rand() - 0.5) * 26);
      const c = 136 + d;
      ctx.fillStyle = `rgba(${c}, ${c}, ${c - 2}, 0.25)`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Subtle rainwater streaks matching the exposed concrete plinth in photo
    for (let i = 0; i < 28; i += 1) {
      const sx = rand() * w;
      const sw = 2 + rand() * 5;
      ctx.fillStyle = `rgba(68, 70, 68, ${0.06 + rand() * 0.1})`;
      ctx.fillRect(sx, 0, sw, h * (0.4 + rand() * 0.6));
    }
  });
}

function createPavingTexture(): THREE.CanvasTexture {
  const rand = createRng(6311);
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#bfb9ae';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 3000; i += 1) {
        const x = Math.floor(rand() * w);
        const y = Math.floor(rand() * h);
        const d = Math.round((rand() - 0.5) * 18);
        const c = 188 + d;
        ctx.fillStyle = `rgba(${c}, ${c - 4}, ${c - 10}, 0.22)`;
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.strokeStyle = 'rgba(78, 74, 68, 0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    },
    2,
    3,
  );
}

function createSolarTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#142b52';
    ctx.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 9;
    const cw = w / cols;
    const ch = h / rows;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const shade = (r + c) % 2 === 0 ? 5 : -4;
        ctx.fillStyle = `rgb(${23 + shade}, ${47 + shade}, ${88 + shade})`;
        ctx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
      }
    }
    ctx.strokeStyle = 'rgba(186, 210, 236, 0.45)';
    ctx.lineWidth = 1;
    for (let c = 1; c < cols; c += 1) {
      ctx.beginPath();
      ctx.moveTo(c * cw, 0);
      ctx.lineTo(c * cw, h);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r += 1) {
      ctx.beginPath();
      ctx.moveTo(0, r * ch);
      ctx.lineTo(w, r * ch);
      ctx.stroke();
    }
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(200, 224, 255, 0.16)');
    sheen.addColorStop(1, 'rgba(8, 18, 36, 0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  });
}

function createAuditoriumFasciaSignTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(512, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Subtle dark drop shadow mimicking raised metallic letters on crimson fascia
    ctx.font = '700 48px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(42, 8, 10, 0.58)';
    ctx.fillText('AUDITORIUM', w / 2 + 2, h / 2 + 4);
    ctx.fillStyle = '#ece9e1';
    ctx.fillText('AUDITORIUM', w / 2, h / 2 + 1);
  });
}

function createJaliVentTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, 96, (ctx, w, h) => {
    ctx.fillStyle = '#e8e4da';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9b9589';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#383d42';
    const cols = 4;
    const rows = 3;
    const cw = (w - 16) / cols;
    const ch = (h - 14) / rows;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const cx = 8 + c * cw + cw * 0.5;
        const cy = 7 + r * ch + ch * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - ch * 0.34);
        ctx.lineTo(cx + cw * 0.34, cy);
        ctx.lineTo(cx, cy + ch * 0.34);
        ctx.lineTo(cx - cw * 0.34, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
  });
}

function createBlueGlassTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(64, 192, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#41769a');
    grad.addColorStop(0.45, '#2b5878');
    grad.addColorStop(1, '#1d3c54');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Subtle sky reflection band
    ctx.fillStyle = 'rgba(210, 232, 248, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.18);
    ctx.lineTo(w, h * 0.04);
    ctx.lineTo(w, h * 0.24);
    ctx.lineTo(0, h * 0.38);
    ctx.closePath();
    ctx.fill();
    // Horizontal mullion bar
    ctx.fillStyle = 'rgba(20, 28, 36, 0.55)';
    ctx.fillRect(0, h * 0.49, w, 4);
  });
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

/**
 * Adds a horizontal-bar black tubular railing between two 3D points (x0,y0,z0) and (x1,y1,z1).
 */
function addRailSegment(
  parent: THREE.Object3D,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  mat: THREE.Material,
  height = 0.72,
  posts = 2,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.05) return;

  const horiz = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const pitch = Math.atan2(dy, horiz);

  const barGeo = new THREE.BoxGeometry(0.032, 0.032, len);
  for (const frac of [1.0, 0.66, 0.34]) {
    const bar = new THREE.Mesh(barGeo, mat);
    bar.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + height * frac, (z0 + z1) * 0.5);
    bar.rotation.order = 'YXZ';
    bar.rotation.y = yaw;
    bar.rotation.x = -pitch;
    parent.add(bar);
  }

  const count = Math.max(2, posts);
  const postGeo = new THREE.BoxGeometry(0.036, height + 0.02, 0.036);
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const post = new THREE.Mesh(postGeo, mat);
    post.position.set(
      THREE.MathUtils.lerp(x0, x1, t),
      THREE.MathUtils.lerp(y0, y1, t) + height * 0.5,
      THREE.MathUtils.lerp(z0, z1, t),
    );
    parent.add(post);
  }
}

/**
 * Adds a sloped solid concrete ramp wedge spanning from (x0,y0,z0) to (x1,y1,z1) with width perpendicular to XZ direction.
 */
function addRampSlab(
  parent: THREE.Object3D,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  width: number,
  mat: THREE.Material,
): void {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);

  // Build wedge extruded sideways so it grounds cleanly down to y = 0
  const shape = new THREE.Shape();
  shape.moveTo(-len * 0.5, 0);
  shape.lineTo(len * 0.5, 0);
  shape.lineTo(len * 0.5, Math.max(0.04, y1));
  shape.lineTo(-len * 0.5, Math.max(0.04, y0));
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.translate(0, 0, -width * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
  mesh.rotation.y = -Math.atan2(dz, dx);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/**
 * Builds the GEC Sheikhpura College Auditorium faithfully matching realgechall.png
 * inside the existing 10 x 15 footprint, grounded at y = 0, front entrance facing +Z.
 * Features the projecting deep-red porte-cochere with raised metallic AUDITORIUM lettering,
 * slim dark-red structural columns, cream-white inner side colonnade verandahs with black
 * tubular railings and accessible concrete ramps, tall narrow red-framed blue glass windows,
 * upper clerestory jali vents capped by a deep-red fascia band, low-pitched gable roof with
 * rooftop solar PV arrays, and rear slit-window utility wing.
 */
export function buildHall(parent: THREE.Group): void {
  const root = new THREE.Group();
  root.name = 'gec-college-auditorium';
  parent.add(root);

  const tanMat = new THREE.MeshStandardMaterial({
    map: createWarmTanStuccoTexture(),
    roughness: 0.87,
    metalness: 0.02,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xeae5d8,
    roughness: 0.88,
    metalness: 0.02,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0x7e2124,
    roughness: 0.78,
    metalness: 0.04,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    map: createConcretePlinthTexture(),
    roughness: 0.92,
    metalness: 0.02,
  });
  const stepMat = new THREE.MeshStandardMaterial({
    color: 0x9b9da0,
    roughness: 0.88,
    metalness: 0.02,
  });
  const pavingMat = new THREE.MeshStandardMaterial({
    map: createPavingTexture(),
    roughness: 0.94,
    metalness: 0.02,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x6c7278,
    roughness: 0.56,
    metalness: 0.42,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x868d94,
    roughness: 0.42,
    metalness: 0.7,
  });
  const blackRailMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e21,
    roughness: 0.46,
    metalness: 0.58,
  });
  const doorFrameMat = new THREE.MeshStandardMaterial({
    color: 0x222529,
    roughness: 0.48,
    metalness: 0.5,
  });
  const blueGlassMat = new THREE.MeshStandardMaterial({
    map: createBlueGlassTexture(),
    roughness: 0.16,
    metalness: 0.68,
  });
  const jaliMat = new THREE.MeshStandardMaterial({
    map: createJaliVentTexture(),
    roughness: 0.86,
    metalness: 0.02,
  });
  const pvMat = new THREE.MeshStandardMaterial({
    map: createSolarTexture(),
    roughness: 0.24,
    metalness: 0.6,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: createAuditoriumFasciaSignTexture(),
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.36,
    metalness: 0.45,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd792,
    emissive: 0xffaa44,
    emissiveIntensity: 0.82,
    roughness: 0.48,
    metalness: 0.0,
  });

  // 1. Site paving pad (exact 10 x 15 footprint)
  addBox(root, 10.0, 0.08, 15.0, 0, 0.04, 0, pavingMat, false, true);

  // Core coordinate layout
  const padTop = 0.08;
  const plinthH = 0.62; // Real auditorium sits noticeably raised on concrete plinth
  const deckY = padTop + plinthH; // 0.70
  const lowWingRoofY = 4.65;
  const lowFasciaBotY = 3.68;
  const lowClearH = lowFasciaBotY - deckY; // 2.98

  const hallW = 5.4; // Central elevated hall width (X: -2.7..+2.7)
  const hallBackZ = -6.7;
  const hallFrontZ = 3.35;
  const hallD = hallFrontZ - hallBackZ; // 10.05
  const hallCenterZ = (hallFrontZ + hallBackZ) * 0.5; // -1.675
  const hallEaveY = 6.22;
  const hallRidgeY = 7.05;

  // Exposed concrete plinth under main hall & wings (notched clear at rear colonnade stairs)
  addBox(root, hallW + 0.12, plinthH, hallD, 0, padTop + plinthH * 0.5, hallCenterZ, plinthMat);
  for (const sx of [-1, 1]) {
    addBox(root, 1.85, plinthH, 6.55, sx * 3.55, padTop + plinthH * 0.5, -0.175, plinthMat);
    addBox(root, 1.85, plinthH, 2.25, sx * 3.55, padTop + plinthH * 0.5, -5.575, plinthMat);
  }

  // 2. Central elevated auditorium hall volume
  // Lower central body (warm sandy-tan)
  addBox(root, hallW, lowWingRoofY - deckY, hallD, 0, (deckY + lowWingRoofY) * 0.5, hallCenterZ, tanMat);
  // Recessed off-white/cream inner walls along east/west flanks inside the colonnade verandah
  for (const sx of [-1, 1]) {
    addBox(root, 0.08, lowClearH, 6.25, sx * (hallW * 0.5 + 0.02), deckY + lowClearH * 0.5, -0.35, creamMat);
  }
  // Rear wall above verandah & upper hall clerestory strip (cream recessed band + square jali vents)
  const clereH = hallEaveY - lowWingRoofY; // 1.57
  addBox(root, hallW - 0.16, clereH - 0.44, hallD - 0.1, 0, lowWingRoofY + (clereH - 0.44) * 0.5, hallCenterZ, creamMat);
  // Subtle sandy-tan rear gable shoulder & front gable wall
  addBox(root, hallW, clereH, 0.36, 0, lowWingRoofY + clereH * 0.5, hallFrontZ - 0.18, tanMat);
  addBox(root, hallW, clereH, 0.36, 0, lowWingRoofY + clereH * 0.5, hallBackZ + 0.18, tanMat);

  // Square diamond-lattice jali ventilator windows along upper clerestory sides
  for (const sx of [-1, 1]) {
    for (const vz of [-4.6, -2.55, -0.5, 1.55]) {
      const vent = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.44), jaliMat);
      vent.position.set(sx * (hallW * 0.5 - 0.07), lowWingRoofY + 0.62, vz);
      vent.rotation.y = sx * Math.PI * 0.5;
      root.add(vent);
    }
    // Bold deep-red upper clerestory fascia band along both sides
    addBox(root, 0.32, 0.48, hallD + 0.24, sx * (hallW * 0.5 + 0.08), hallEaveY - 0.22, hallCenterZ, redMat);
    // Subtle vertical rainwater downspouts from clerestory band
    for (const dz of [-3.3, 1.2]) {
      addBox(root, 0.08, hallEaveY - lowWingRoofY, 0.08, sx * (hallW * 0.5 + 0.02), lowWingRoofY + clereH * 0.5, dz, tanMat);
    }
  }

  // Front & rear sandy-tan triangular gable ends
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-hallW * 0.5, 0);
  gableShape.lineTo(hallW * 0.5, 0);
  gableShape.lineTo(0, hallRidgeY - hallEaveY);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: hallD, bevelEnabled: false });
  gableGeo.translate(0, hallEaveY, hallBackZ);
  const gableMesh = new THREE.Mesh(gableGeo, tanMat);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  root.add(gableMesh);

  // Corrugated dark-metal gable roof slopes + slim fascia drip edge
  const overhangX = 0.24;
  const overhangZ = 0.26;
  const runX = hallW * 0.5 + overhangX;
  const riseY = ((hallRidgeY - hallEaveY) / (hallW * 0.5)) * runX;
  const slopeLen = Math.hypot(runX, riseY);
  const slopeAngle = Math.atan2(riseY, runX);
  const roofD = hallD + overhangZ * 2;
  const midY = hallRidgeY - riseY * 0.5;

  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.1, roofD), roofMat);
    slab.position.set(side * runX * 0.5, midY + 0.04, hallCenterZ);
    slab.rotation.z = -side * slopeAngle;
    slab.castShadow = true;
    slab.receiveShadow = true;
    root.add(slab);

    // Subtle dark-grey gable bargeboard ribs matching corrugated roof edge in photo
    for (let bz = hallBackZ + 0.4; bz <= hallFrontZ - 0.3; bz += 1.45) {
      addBox(root, 0.08, 0.12, 0.08, side * runX * 0.5, midY + 0.09, bz, doorFrameMat);
    }

    // Retained blue solar PV arrays mounted neatly on both gable slopes (3 longitudinal panels per side)
    const pvLen = 2.65;
    for (const pz of [-4.45, -1.55, 1.35]) {
      const pv = new THREE.Mesh(new THREE.BoxGeometry(slopeLen * 0.68, 0.06, pvLen), pvMat);
      pv.position.set(side * runX * 0.5, midY + 0.14, pz);
      pv.rotation.z = -side * slopeAngle;
      pv.castShadow = true;
      pv.receiveShadow = true;
      root.add(pv);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(slopeLen * 0.72, 0.035, pvLen + 0.08), metalMat);
      frame.position.set(side * runX * 0.5, midY + 0.115, pz);
      frame.rotation.z = -side * slopeAngle;
      root.add(frame);
    }
  }
  // Ridge cap
  addBox(root, 0.24, 0.11, roofD + 0.04, 0, hallRidgeY + 0.07, hallCenterZ, doorFrameMat);

  // 3. Lower flanking verandah colonnades (cream inner wall, tan outer piers, deep red coping cap)
  const wingOuterX = 4.45;
  const wingColCenterX = 4.22;
  const frontCornerZ = 3.1;
  const colEndZ = -3.45;
  const rearWingBackZ = -6.7;

  for (const sx of [-1, 1]) {
    const wingW = wingOuterX - hallW * 0.5; // 1.75
    const wingCenterX = sx * (hallW * 0.5 + wingW * 0.5);

    // Solid front corner bay (houses tall narrow blue-tinted red-framed vertical window)
    addBox(root, wingW, lowWingRoofY - deckY, 1.55, wingCenterX, (deckY + lowWingRoofY) * 0.5, frontCornerZ - 0.775, tanMat);
    // Tall narrow blue-tinted glass window with crimson-red surround on front corner face
    const wx = sx * 3.56;
    addBox(root, 0.76, 2.38, 0.1, wx, deckY + 1.48, frontCornerZ + 0.02, redMat);
    addBox(root, 0.58, 2.18, 0.12, wx, deckY + 1.48, frontCornerZ + 0.04, blueGlassMat, false, false);

    // Deep sandy-tan colonnade header fascia wrapping along outer edge
    const colSpanZ = frontCornerZ - 1.55 - colEndZ; // 5.0
    const colMidZ = (frontCornerZ - 1.55 + colEndZ) * 0.5; // -0.95
    addBox(root, 0.44, lowWingRoofY - lowFasciaBotY, colSpanZ, sx * wingColCenterX, (lowFasciaBotY + lowWingRoofY) * 0.5, colMidZ, tanMat);
    // Flat verandah roof slab covering the colonnade
    addBox(root, wingW, 0.16, colSpanZ + 1.55, wingCenterX, lowWingRoofY - 0.08, (frontCornerZ + colEndZ) * 0.5, tanMat);
    // Slim deep-red parapet coping cap running around the entire lower wing roof edge
    addBox(root, wingW + 0.14, 0.1, 0.14, wingCenterX, lowWingRoofY + 0.05, frontCornerZ + 0.02, redMat);
    addBox(root, 0.14, 0.1, frontCornerZ - colEndZ + 0.12, sx * (wingOuterX + 0.02), lowWingRoofY + 0.05, (frontCornerZ + colEndZ) * 0.5, redMat);

    // Slender tan square colonnade piers along side verandah (creating 4 open bays like photo)
    for (const pz of [1.45, -0.15, -1.75, -3.35]) {
      addBox(root, 0.34, lowClearH, 0.34, sx * wingColCenterX, deckY + lowClearH * 0.5, pz, tanMat);
    }

    // Recessed dark-framed side door & vertical windows on cream inner wall
    const innerX = sx * (hallW * 0.5 + 0.08);
    // Front side door near corner bay
    addBox(root, 0.06, 2.02, 0.72, innerX, deckY + 1.01, 1.05, doorFrameMat);
    addBox(root, 0.08, 0.62, 0.46, innerX + sx * 0.01, deckY + 1.48, 1.05, blueGlassMat, false, false);
    // Narrow mid windows
    addBox(root, 0.06, 1.32, 0.36, innerX, deckY + 1.56, -0.68, doorFrameMat);
    addBox(root, 0.06, 1.12, 0.24, innerX, deckY + 1.56, -2.05, doorFrameMat);
    // Rear dark door opening
    addBox(root, 0.06, 2.08, 0.72, innerX, deckY + 1.04, -2.9, doorFrameMat);

    // Exposed vertical beige rainwater downspouts flanking colonnade piers
    addBox(root, 0.07, lowClearH + 0.9, 0.07, sx * (wingColCenterX - 0.16), deckY + (lowClearH + 0.9) * 0.5, 0.06, tanMat);

    // Black horizontal tubular railings along the front bays of the colonnade plinth edge
    addRailSegment(root, sx * (wingColCenterX + 0.06), deckY, 1.28, sx * (wingColCenterX + 0.06), deckY, -0.02, blackRailMat, 0.72, 2);
    addRailSegment(root, sx * (wingColCenterX + 0.06), deckY, -0.32, sx * (wingColCenterX + 0.06), deckY, -1.62, blackRailMat, 0.72, 2);
    addRailSegment(root, sx * (wingColCenterX + 0.06), deckY, -1.92, sx * (wingColCenterX + 0.06), deckY, -3.18, blackRailMat, 0.72, 2);

    // Rear lower solid tan utility bay behind colonnade (gap leaves stair exit clear!)
    const rearStartZ = -4.45;
    const rearD = rearStartZ - rearWingBackZ; // 2.25
    const rearMidZ = (rearStartZ + rearWingBackZ) * 0.5; // -5.575
    const rearH = 3.65;
    addBox(root, wingW, rearH, rearD, wingCenterX, deckY + rearH * 0.5, rearMidZ, tanMat);
    addBox(root, wingW + 0.08, 0.1, rearD + 0.08, wingCenterX, deckY + rearH + 0.05, rearMidZ, redMat);
    // Vertical terracotta-red framed slit louver fins (seen on far right of realgechall.png)
    for (const fz of [-4.85, -5.55, -6.25]) {
      addBox(root, 0.18, 1.38, 0.36, sx * (wingOuterX + 0.06), deckY + 1.55, fz, redMat);
      addBox(root, 0.12, 1.18, 0.18, sx * (wingOuterX + 0.1), deckY + 1.55, fz, doorFrameMat);
    }

    // Rear colonnade concrete stair descending into clear recess between colonnade & rear wing
    for (let st = 0; st < 3; st += 1) {
      const sy = deckY - (st + 1) * 0.16;
      addBox(root, 0.92, Math.max(0.12, sy), 0.3, sx * 3.85, sy * 0.5, colEndZ - 0.15 - st * 0.3, stepMat, false, true);
    }
    addRailSegment(root, sx * 4.3, deckY, colEndZ - 0.05, sx * 4.3, padTop + 0.12, colEndZ - 0.95, blackRailMat, 0.68, 2);
  }

  // Right-side rooftop tiny stairhead block seen at far right of photo
  addBox(root, 1.05, 0.95, 1.05, 3.65, deckY + 3.65 + 0.475, -6.12, tanMat);

  // 4. ICONIC PROJECTING DEEP-RED PORTE-COCHERE (front +Z)
  const porticoW = 5.1;
  const porticoFrontZ = 6.0;
  const porticoBackZ = hallFrontZ - 0.1; // 3.25
  const porticoD = porticoFrontZ - porticoBackZ; // 2.75
  const porticoMidZ = (porticoFrontZ + porticoBackZ) * 0.5; // 4.625
  const porticoBotY = 3.62;
  const porticoTopY = 4.72;
  const porticoFasciaH = porticoTopY - porticoBotY; // 1.10

  // Deep-red thick cantilevered fascia box
  addBox(root, porticoW, porticoFasciaH, porticoD, 0, porticoBotY + porticoFasciaH * 0.5, porticoMidZ, redMat);
  // Subtle cream recessed soffit underside
  addBox(root, porticoW - 0.28, 0.08, porticoD - 0.22, 0, porticoBotY + 0.02, porticoMidZ - 0.04, creamMat, false, true);
  // Crisp thin tan lip along top edge of red fascia
  addBox(root, porticoW + 0.08, 0.06, porticoD + 0.08, 0, porticoTopY + 0.03, porticoMidZ, tanMat);
  // Subtle warm soffit downlights visible underneath canopy
  for (const lx of [-1.25, 0, 1.25]) {
    addBox(root, 0.22, 0.04, 0.22, lx, porticoBotY - 0.01, porticoMidZ + 0.35, warmGlowMat, false, false);
  }

  // Raised metallic AUDITORIUM lettering centered directly on the crimson fascia
  const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.85, 0.72), signMat);
  signPlane.position.set(0, porticoBotY + porticoFasciaH * 0.5, porticoFrontZ + 0.025);
  root.add(signPlane);

  // Two slender dark-red square structural columns supporting porte-cochere
  for (const cx of [-2.05, 2.05]) {
    addBox(root, 0.24, porticoBotY - padTop - 0.12, 0.24, cx, padTop + 0.12 + (porticoBotY - padTop - 0.12) * 0.5, porticoFrontZ - 0.38, redMat);
    addBox(root, 0.34, 0.14, 0.34, cx, padTop + 0.07, porticoFrontZ - 0.38, plinthMat);
  }

  // Entrance recessed wall beneath porte-cochere: dark-framed glazed double doors + red-framed tall blue strip windows
  // Central dark-framed glazed auditorium entrance doors
  addBox(root, 2.48, 2.45, 0.1, 0, deckY + 1.225, hallFrontZ + 0.04, doorFrameMat);
  for (const dx of [-0.62, 0.62]) {
    addBox(root, 1.02, 1.78, 0.12, dx, deckY + 0.94, hallFrontZ + 0.06, blueGlassMat, false, false);
    addBox(root, 1.02, 0.42, 0.12, dx, deckY + 2.16, hallFrontZ + 0.06, warmGlowMat, false, false);
  }
  // Vertical mullions & transom rail
  addBox(root, 0.08, 2.45, 0.14, 0, deckY + 1.225, hallFrontZ + 0.07, doorFrameMat);
  addBox(root, 2.48, 0.08, 0.14, 0, deckY + 1.88, hallFrontZ + 0.07, doorFrameMat);

  // Tall narrow blue-tinted glass strip window flanking left side under portico (prominent in photo)
  addBox(root, 0.62, 2.38, 0.1, -1.78, deckY + 1.48, hallFrontZ + 0.03, redMat);
  addBox(root, 0.44, 2.18, 0.12, -1.78, deckY + 1.48, hallFrontZ + 0.05, blueGlassMat, false, false);

  // 5. Front landing, terraced light-grey concrete steps & left accessible ramp with black handrails
  addBox(root, 5.15, plinthH, 2.35, 0, padTop + plinthH * 0.5, 4.48, plinthMat, false, true);
  // Wide centered entrance steps descending to z = +7.18 (strictly inside 7.5 pad)
  const stepCount = 4;
  for (let i = 0; i < stepCount; i += 1) {
    const sy = deckY - (i + 1) * (plinthH / stepCount);
    const stepD = 0.34;
    const stepZ = 5.72 + i * stepD;
    addBox(root, 3.65, Math.max(0.08, sy - padTop), stepD + 0.02, 0, padTop + Math.max(0.04, (sy - padTop) * 0.5), stepZ, stepMat, false, true);
  }
  // Black tubular handrails flanking the front steps
  for (const sx of [-1, 1]) {
    addRailSegment(root, sx * 1.84, deckY, 5.56, sx * 1.84, padTop + 0.1, 6.95, blackRailMat, 0.72, 3);
  }
  // Front right landing guardrail return
  addRailSegment(root, 1.84, deckY, 5.56, 2.55, deckY, 5.56, blackRailMat, 0.72, 2);
  addRailSegment(root, 2.55, deckY, 5.56, 2.55, deckY, 3.25, blackRailMat, 0.72, 3);

  // Accessible left concrete ramp climbing to raised landing connecting seamlessly to portico deck
  addBox(root, 1.62, plinthH, 1.48, -3.36, padTop + plinthH * 0.5, 3.81, plinthMat, false, true);
  addRampSlab(root, -3.55, padTop, 6.55, -3.55, deckY, 4.55, 1.15, stepMat);
  // Black tubular railing along left ramp outer and inner edges + landing edge
  addRailSegment(root, -4.1, padTop + 0.08, 6.52, -4.1, deckY, 4.55, blackRailMat, 0.72, 4);
  addRailSegment(root, -4.1, deckY, 4.55, -4.1, deckY, 3.3, blackRailMat, 0.72, 2);
  addRailSegment(root, -3.0, padTop + 0.08, 6.52, -3.0, deckY, 4.55, blackRailMat, 0.72, 4);
  // Top landing guard returning onto portico west edge
  addRailSegment(root, -2.55, deckY, 5.56, -2.55, deckY, 4.55, blackRailMat, 0.72, 2);

  // Subtle slender lamp post near front-right corner of portico (visible in photo!)
  addBox(root, 0.06, 2.95, 0.06, 2.48, padTop + 1.475, 5.9, metalMat);
  addBox(root, 0.06, 0.06, 0.42, 2.48, padTop + 2.95, 6.08, metalMat);
  addBox(root, 0.16, 0.06, 0.24, 2.48, padTop + 2.92, 6.26, warmGlowMat, false, false);

  mergeStaticGroup(root);
}
