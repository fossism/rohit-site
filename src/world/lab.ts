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

function createKhakiTanTexture(): THREE.CanvasTexture {
  const rand = createRng(4109);
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9c8f6d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4800; i += 1) {
      const x = Math.floor(rand() * w);
      const y = Math.floor(rand() * h);
      const d = Math.round((rand() - 0.5) * 16);
      const r = Math.max(0, Math.min(255, 156 + d));
      const g = Math.max(0, Math.min(255, 143 + d));
      const b = Math.max(0, Math.min(255, 109 + d));
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.25)`;
      ctx.fillRect(x, y, 2, 2);
    }
    const grad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    grad.addColorStop(0, 'rgba(66, 58, 42, 0)');
    grad.addColorStop(1, 'rgba(62, 54, 38, 0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  });
}

function createConcreteTexture(): THREE.CanvasTexture {
  const rand = createRng(4211);
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#c1bcb2';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 3600; i += 1) {
        const x = Math.floor(rand() * w);
        const y = Math.floor(rand() * h);
        const d = Math.round((rand() - 0.5) * 22);
        const c = 190 + d;
        ctx.fillStyle = `rgba(${c}, ${c - 3}, ${c - 8}, 0.22)`;
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.strokeStyle = 'rgba(78, 74, 68, 0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
    },
    3,
    2,
  );
}

function createSolarPvTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#13274a';
    ctx.fillRect(0, 0, w, h);
    const cols = 12;
    const rows = 4;
    const cw = w / cols;
    const ch = h / rows;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const tint = (r + c) % 2 === 0 ? 4 : -4;
        ctx.fillStyle = `rgb(${22 + tint}, ${45 + tint}, ${84 + tint})`;
        ctx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
      }
    }
    ctx.strokeStyle = 'rgba(182, 206, 232, 0.45)';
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
    sheen.addColorStop(0, 'rgba(195, 222, 255, 0.16)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(10, 22, 42, 0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  });
}

function createDarkShutterTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#252729';
    ctx.fillRect(0, 0, w, h);
    const slats = 26;
    const sh = h / slats;
    for (let i = 0; i < slats; i += 1) {
      const y = i * sh;
      ctx.fillStyle = '#333639';
      ctx.fillRect(0, y, w, sh * 0.44);
      ctx.fillStyle = '#202225';
      ctx.fillRect(0, y + sh * 0.44, w, sh * 0.36);
      ctx.fillStyle = '#121315';
      ctx.fillRect(0, y + sh * 0.8, w, sh * 0.2);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, 0, 8, h);
    ctx.fillRect(w - 8, 0, 8, h);
  });
}

function createGrilleWindowTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(96, 96, (ctx, w, h) => {
    ctx.fillStyle = '#181c20';
    ctx.fillRect(0, 0, w, h);
    // Subtle dark glass reflection
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(72, 92, 108, 0.28)');
    grad.addColorStop(1, 'rgba(18, 22, 26, 0.05)');
    ctx.fillStyle = grad;
    ctx.fillRect(4, 4, w - 8, h - 8);
    // Fine steel security grille bars
    ctx.strokeStyle = '#383d42';
    ctx.lineWidth = 3;
    for (const x of [w * 0.25, w * 0.5, w * 0.75]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (const y of [h * 0.33, h * 0.67]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
}

function createWorkshopSignTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(512, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = '700 46px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(42, 36, 26, 0.58)';
    ctx.fillText('WORKSHOP', w / 2 + 2, h / 2 + 4);
    ctx.fillStyle = '#edece6';
    ctx.fillText('WORKSHOP', w / 2, h / 2 + 1);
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
 * Adds a deeply projecting buff-tan boxed window surround with recessed dark grille glazing.
 * Works on both +Z (depth > 0) and -Z (depth < 0) facades.
 */
function addBoxedWindow(
  parent: THREE.Object3D,
  x: number,
  y: number,
  wallZ: number,
  w: number,
  h: number,
  signedDepth: number,
  frameThick: number,
  trimMat: THREE.Material,
  glassMat: THREE.Material,
): void {
  const dir = signedDepth >= 0 ? 1 : -1;
  const depth = Math.abs(signedDepth);
  // Recessed dark grille glass pane sitting slightly outside the wall surface
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - frameThick * 1.4, h - frameThick * 1.4), glassMat);
  pane.position.set(x, y, wallZ + dir * 0.02);
  if (dir < 0) pane.rotation.y = Math.PI;
  parent.add(pane);

  // Projecting 4-sided box hood frame (signature detail in realgeclab.png)
  const cz = wallZ + dir * depth * 0.5;
  addBox(parent, w, frameThick, depth, x, y + h * 0.5 - frameThick * 0.5, cz, trimMat);
  addBox(parent, w, frameThick, depth, x, y - h * 0.5 + frameThick * 0.5, cz, trimMat);
  addBox(parent, frameThick, h - frameThick * 2, depth, x - w * 0.5 + frameThick * 0.5, y, cz, trimMat);
  addBox(parent, frameThick, h - frameThick * 2, depth, x + w * 0.5 - frameThick * 0.5, y, cz, trimMat);
}

/**
 * Adds a tall vertical ground-floor window bay framed by projecting buff-tan fins,
 * with dark security-grille glazing in the upper section and a recessed tan panel below.
 */
function addTallFramedBay(
  parent: THREE.Object3D,
  x: number,
  botY: number,
  topY: number,
  frontZ: number,
  w: number,
  frameThick: number,
  trimMat: THREE.Material,
  glassMat: THREE.Material,
  sidePilasterDepth = 0.24,
  transomGap = true,
): void {
  const h = topY - botY;
  const cy = (botY + topY) * 0.5;
  const cz = frontZ + sidePilasterDepth * 0.5;
  // Projecting vertical cheek fins & top lintel hood
  addBox(parent, frameThick, h, sidePilasterDepth, x - w * 0.5 + frameThick * 0.5, cy, cz, trimMat);
  addBox(parent, frameThick, h, sidePilasterDepth, x + w * 0.5 - frameThick * 0.5, cy, cz, trimMat);
  addBox(parent, w, frameThick, sidePilasterDepth + 0.04, x, topY - frameThick * 0.5, cz + 0.02, trimMat);

  // Upper dark grille window pane
  const innerW = w - frameThick * 2;
  const glassH = Math.min(1.18, h * 0.44);
  const glassTop = topY - frameThick - 0.14;
  if (transomGap) {
    // Narrow upper dark transom slot above mullion bar
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(innerW, 0.22), glassMat);
    slot.position.set(x, topY - frameThick - 0.11, frontZ + 0.02);
    parent.add(slot);
    addBox(parent, innerW + 0.04, 0.12, 0.12, x, glassTop - 0.12, frontZ + 0.05, trimMat);
  }
  const glassY = glassTop - 0.22 - glassH * 0.5;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(innerW, glassH), glassMat);
  pane.position.set(x, glassY, frontZ + 0.02);
  parent.add(pane);
}

/**
 * Adds a horizontal-bar black tubular railing between two 3D points.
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
  height = 0.78,
  posts = 6,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.05) return;

  const horiz = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const pitch = Math.atan2(dy, horiz);

  const barGeo = new THREE.BoxGeometry(0.036, 0.036, len);
  for (const frac of [1.0, 0.66, 0.34]) {
    const bar = new THREE.Mesh(barGeo, mat);
    bar.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + height * frac, (z0 + z1) * 0.5);
    bar.rotation.order = 'YXZ';
    bar.rotation.y = yaw;
    bar.rotation.x = -pitch;
    parent.add(bar);
  }

  const count = Math.max(2, posts);
  const postGeo = new THREE.BoxGeometry(0.04, height + 0.02, 0.04);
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
 * Builds the GEC Sheikhpura Engineering Workshop / Lab faithfully matching realgeclab.png.
 * Footprint: 18 wide (X) x 10 deep (Z), grounded at y = 0, front facing +Z.
 * Features the monochrome khaki-tan stucco facade with flat buff-tan parapet,
 * deeply boxed projecting square grille windows (1-1-3-3 rhythm), tall framed lower
 * window bays, dark twin roll-up shutter doors served by a long concrete ramp with
 * black tubular handrail, recessed right entry bay & taller vertical stair tower,
 * raised metallic WORKSHOP lettering, and rooftop solar PV arrays behind the parapet.
 */
export function buildLab(parent: THREE.Group): void {
  const root = new THREE.Group();
  root.name = 'gec-workshop-lab';
  parent.add(root);

  const tanMat = new THREE.MeshStandardMaterial({
    map: createKhakiTanTexture(),
    roughness: 0.9,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xc2af88,
    roughness: 0.85,
    metalness: 0.02,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x877b61,
    roughness: 0.93,
    metalness: 0.02,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: createConcreteTexture(),
    roughness: 0.94,
    metalness: 0.02,
  });
  const rampDeckMat = new THREE.MeshStandardMaterial({
    color: 0xb4a29a,
    roughness: 0.92,
    metalness: 0.02,
  });
  const roofDeckMat = new THREE.MeshStandardMaterial({
    color: 0xa69c86,
    roughness: 0.9,
    metalness: 0.04,
  });
  const pvMat = new THREE.MeshStandardMaterial({
    map: createSolarPvTexture(),
    roughness: 0.26,
    metalness: 0.58,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x8b9298,
    roughness: 0.42,
    metalness: 0.72,
  });
  const blackRailMat = new THREE.MeshStandardMaterial({
    color: 0x1c1f22,
    roughness: 0.46,
    metalness: 0.58,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    map: createDarkShutterTexture(),
    roughness: 0.52,
    metalness: 0.55,
  });
  const grilleGlassMat = new THREE.MeshStandardMaterial({
    map: createGrilleWindowTexture(),
    roughness: 0.26,
    metalness: 0.52,
  });
  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x1b1916,
    roughness: 0.95,
    metalness: 0.0,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: createWorkshopSignTexture(),
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.36,
    metalness: 0.45,
  });

  // 1. Concrete pad & forecourt apron (exact 18 x 10 footprint)
  addBox(root, 18.0, 0.08, 10.0, 0, 0.04, 0, concreteMat, false, true);
  const padTop = 0.08;

  // Main monochrome tan workshop wing (X: -8.35..+4.15, Z: -4.1..+1.95)
  const mainW = 12.5;
  const mainCenterX = -2.1;
  const mainD = 6.05;
  const mainCenterZ = -1.075;
  const frontZ = 1.95;
  const backZ = -4.1;
  const plinthH = 0.56;
  const deckY = padTop + plinthH; // 0.64
  const wallTopY = 5.18;
  const parapetTopY = 5.88;
  const wallH = wallTopY - padTop;

  // Main building volume & flat parapet
  addBox(root, mainW, wallH, mainD, mainCenterX, padTop + wallH * 0.5, mainCenterZ, tanMat);
  // Crisp flat buff-tan parapet fascia band wrapping all 4 sides
  const paraH = parapetTopY - wallTopY; // 0.70
  addBox(root, mainW + 0.14, paraH, 0.26, mainCenterX, wallTopY + paraH * 0.5, frontZ - 0.08, trimMat);
  addBox(root, mainW + 0.14, paraH, 0.26, mainCenterX, wallTopY + paraH * 0.5, backZ + 0.08, trimMat);
  addBox(root, 0.26, paraH, mainD - 0.16, -8.35 + 0.08, wallTopY + paraH * 0.5, mainCenterZ, trimMat);
  addBox(root, 0.26, paraH, mainD - 0.16, 4.15 - 0.08, wallTopY + paraH * 0.5, mainCenterZ, trimMat);
  // Recessed flat concrete roof deck
  addBox(root, mainW - 0.44, 0.08, mainD - 0.44, mainCenterX, wallTopY + 0.04, mainCenterZ, roofDeckMat, false, true);

  // Subtle base plinth & mid-level horizontal buff-tan stringcourse ledges across front & rear
  addBox(root, mainW + 0.12, 0.18, mainD + 0.1, mainCenterX, padTop + 0.09, mainCenterZ, plinthMat);
  addBox(root, mainW + 0.18, 0.14, 0.2, mainCenterX, 3.04, frontZ + 0.06, trimMat);
  addBox(root, mainW + 0.18, 0.14, 0.2, mainCenterX, 4.88, frontZ + 0.06, trimMat);
  addBox(root, mainW + 0.18, 0.14, 0.2, mainCenterX, 3.04, backZ - 0.06, trimMat);
  addBox(root, mainW + 0.18, 0.14, 0.2, mainCenterX, 4.88, backZ - 0.06, trimMat);

  // Vertical structural pilasters & buff-tan rainwater downspout pipes along front facade
  for (const px of [-8.28, -5.85, -0.05, 4.02]) {
    addBox(root, 0.28, wallTopY - padTop + 0.04, 0.22, px, padTop + (wallTopY - padTop) * 0.5, frontZ + 0.08, trimMat);
  }
  // Rainwater downspouts tucked neatly inside left-mid and right-end bays
  for (const dx of [-3.95, 3.84]) {
    addBox(root, 0.09, wallTopY - padTop, 0.09, dx, padTop + (wallTopY - padTop) * 0.5, frontZ + 0.12, trimMat);
  }

  // 2. Right recessed entry bay (X: +4.15..+6.15) & taller vertical stair tower (X: +6.15..+8.25)
  const entryCenterX = 5.15;
  const entryTopY = 6.38;
  const entryFrontZ = 1.62; // Recessed slightly behind main facade!
  const entryD = entryFrontZ - backZ; // 5.72
  addBox(root, 2.0, entryTopY - padTop, entryD, entryCenterX, padTop + (entryTopY - padTop) * 0.5, (entryFrontZ + backZ) * 0.5, tanMat);
  // Subtle buff-tan upper band across entry bay
  addBox(root, 2.06, 0.42, 0.18, entryCenterX, 5.56, entryFrontZ + 0.04, trimMat);
  // Dark recessed entry doorway shadow alcove on ground floor + 2 wide concrete steps
  addBox(root, 0.96, 2.48, 0.36, 4.72, padTop + 0.28 + 1.24, entryFrontZ - 0.1, darkRecessMat, false, true);
  addBox(root, 1.32, 0.14, 0.42, 4.72, padTop + 0.07, entryFrontZ + 0.16, trimMat, false, true);
  addBox(root, 1.28, 0.14, 0.26, 4.72, padTop + 0.21, entryFrontZ + 0.05, trimMat, false, true);
  // Small boxed meter/vent window beside doorway
  addBoxedWindow(root, 5.62, 1.82, entryFrontZ, 0.86, 0.64, 0.18, 0.1, trimMat, grilleGlassMat);
  // Upper boxed square grille window centered above entry alcove
  addBoxedWindow(root, 5.15, 4.02, entryFrontZ, 1.12, 1.02, 0.28, 0.12, trimMat, grilleGlassMat);

  // Tall projecting vertical stair tower at far right (+X)
  const towerX = 7.2;
  const towerW = 2.1;
  const towerFrontZ = 2.12; // Steps slightly forward of main facade
  const towerD = towerFrontZ - backZ; // 6.22
  const towerTopY = 6.72;
  addBox(root, towerW, towerTopY - padTop, towerD, towerX, padTop + (towerTopY - padTop) * 0.5, (towerFrontZ + backZ) * 0.5, tanMat);
  // Crisp flat cap & thin vertical buff-tan corner pilasters framing tower
  addBox(root, towerW + 0.14, 0.2, 0.26, towerX, towerTopY - 0.1, towerFrontZ - 0.05, trimMat);
  addBox(root, towerW + 0.14, 0.2, towerD + 0.1, towerX, towerTopY + 0.04, (towerFrontZ + backZ) * 0.5, trimMat);
  addBox(root, 0.22, towerTopY - padTop, 0.22, towerX - towerW * 0.5 + 0.06, padTop + (towerTopY - padTop) * 0.5, towerFrontZ + 0.04, trimMat);
  addBox(root, 0.22, towerTopY - padTop, 0.22, towerX + towerW * 0.5 - 0.06, padTop + (towerTopY - padTop) * 0.5, towerFrontZ + 0.04, trimMat);

  // Three vertically linked stair-landing windows in continuous buff-tan surround frame
  const stWinW = 1.06;
  addBox(root, 0.14, 5.6, 0.2, towerX - stWinW * 0.5 - 0.05, padTop + 2.8, towerFrontZ + 0.06, trimMat);
  addBox(root, 0.14, 5.6, 0.2, towerX + stWinW * 0.5 + 0.05, padTop + 2.8, towerFrontZ + 0.06, trimMat);
  for (const wy of [1.45, 3.25, 5.05]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(stWinW - 0.04, 0.96), grilleGlassMat);
    pane.position.set(towerX, wy, towerFrontZ + 0.03);
    root.add(pane);
    addBox(root, stWinW + 0.24, 0.14, 0.22, towerX, wy + 0.52, towerFrontZ + 0.07, trimMat);
    addBox(root, stWinW + 0.24, 0.12, 0.2, towerX, wy - 0.51, towerFrontZ + 0.06, trimMat);
  }
  // Rainwater pipe along far-right corner
  addBox(root, 0.09, towerTopY - padTop, 0.09, 8.16, padTop + (towerTopY - padTop) * 0.5, towerFrontZ + 0.08, trimMat);

  // 3. Upper-floor deeply boxed square grille windows (faithful 1 - 1 - 3 - 3 rhythm from realgeclab.png!)
  const upperWinY = 4.02;
  const upperWinSpecs: Array<{ x: number; w: number; h: number }> = [
    // Far left bay (1)
    { x: -7.15, w: 0.96, h: 0.96 },
    // Left-mid bay (1)
    { x: -4.95, w: 1.0, h: 0.96 },
    // Three grouped windows over twin shutter doors & WORKSHOP lettering
    { x: -3.15, w: 0.92, h: 0.96 },
    { x: -2.02, w: 0.92, h: 0.96 },
    { x: -0.9, w: 0.92, h: 0.96 },
    // Three wider spaced windows over right tall-framed bays
    { x: 0.8, w: 1.08, h: 0.98 },
    { x: 2.08, w: 1.08, h: 0.98 },
    { x: 3.32, w: 1.08, h: 0.98 },
  ];
  for (const win of upperWinSpecs) {
    addBoxedWindow(root, win.x, upperWinY, frontZ, win.w, win.h, 0.26, 0.11, trimMat, grilleGlassMat);
  }
  // Subtle round exhaust vents above the rightmost 3 upper windows
  for (const vx of [0.8, 2.08, 3.32]) {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), darkRecessMat);
    vent.rotation.x = Math.PI * 0.5;
    vent.position.set(vx, 4.7, frontZ + 0.02);
    root.add(vent);
  }

  // Rear (-Z) matching boxed upper grille windows so 360° orbit reads cleanly
  for (const rx of [-7.0, -4.6, -2.2, 0.2, 2.6, 5.2]) {
    addBoxedWindow(root, rx, upperWinY, backZ, 1.0, 0.92, -0.22, 0.11, trimMat, grilleGlassMat);
  }
  for (const rx of [-7.0, -4.6, -2.2, 0.2, 2.6]) {
    addBoxedWindow(root, rx, 1.88, backZ, 1.0, 1.02, -0.18, 0.1, trimMat, grilleGlassMat);
  }

  // 4. Ground-floor twin dark roll-up shutter doors + tall framed bays (exact realgeclab.png layout!)
  // Far-left tall framed window bay
  addTallFramedBay(root, -7.25, padTop + 0.18, 2.75, frontZ, 1.05, 0.12, trimMat, grilleGlassMat, 0.22, true);

  // Twin side-by-side dark charcoal roll-up shutter doors with crisp buff-tan hood ledges
  const shutterW = 1.38;
  const shutterH = 1.98;
  const shutterY = deckY + shutterH * 0.5 - 0.12;
  for (const sx of [-4.85, -3.22]) {
    addBox(root, shutterW, shutterH, 0.1, sx, shutterY, frontZ + 0.03, shutterMat);
    // Thin side guide channels
    addBox(root, 0.08, shutterH + 0.06, 0.12, sx - shutterW * 0.5 - 0.02, shutterY, frontZ + 0.05, blackRailMat);
    addBox(root, 0.08, shutterH + 0.06, 0.12, sx + shutterW * 0.5 + 0.02, shutterY, frontZ + 0.05, blackRailMat);
    // Flat projecting tan rain-hood chajja over each shutter
    addBox(root, shutterW + 0.34, 0.09, 0.42, sx, deckY + shutterH - 0.06, frontZ + 0.2, trimMat);
  }

  // Raised metallic WORKSHOP lettering directly on tan stucco between stringcourse and upper windows
  const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 0.36), signMat);
  signPlane.position.set(-2.3, 3.32, frontZ + 0.04);
  root.add(signPlane);

  // Two tall framed bays right of the twin shutters (behind upper end of ramp)
  for (const bx of [-1.92, -0.78]) {
    addTallFramedBay(root, bx, padTop + 0.18, 2.86, frontZ, 0.96, 0.11, trimMat, grilleGlassMat, 0.22, true);
  }

  // Three prominent tall framed bays right of the central pilaster
  for (const bx of [0.8, 2.08, 3.32]) {
    addTallFramedBay(root, bx, padTop + 0.18, 2.86, frontZ, 1.08, 0.12, trimMat, grilleGlassMat, 0.24, true);
  }

  // 5. Long accessible concrete ramp with crisp black horizontal tubular handrail
  // Flat upper landing in front of the twin shutter doors (X: -5.8..-2.55)
  const rampFrontZ = frontZ + 1.25; // +3.20
  const rampMidZ = (frontZ + rampFrontZ) * 0.5;
  const rampD = rampFrontZ - frontZ; // 1.25
  addBox(root, 3.25, plinthH - 0.04, rampD, -4.175, padTop + (plinthH - 0.04) * 0.5, rampMidZ, rampDeckMat, false, true);
  // Sloping wedge ramp running rightwards from X = -2.55 down to apron level at X = +1.35
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(3.9, 0);
  rampShape.lineTo(0, plinthH - 0.04);
  rampShape.closePath();
  const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: rampD, bevelEnabled: false });
  rampGeo.translate(-2.55, padTop, frontZ);
  const rampMesh = new THREE.Mesh(rampGeo, rampDeckMat);
  rampMesh.castShadow = true;
  rampMesh.receiveShadow = true;
  root.add(rampMesh);

  // Full black horizontal tubular handrail along top landing & sloped ramp front edge
  addRailSegment(root, -5.75, deckY - 0.04, rampFrontZ - 0.06, -2.55, deckY - 0.04, rampFrontZ - 0.06, blackRailMat, 0.78, 4);
  addRailSegment(root, -2.55, deckY - 0.04, rampFrontZ - 0.06, 1.35, padTop + 0.02, rampFrontZ - 0.06, blackRailMat, 0.78, 5);
  // Left end return guard rail
  addRailSegment(root, -5.75, deckY - 0.04, rampFrontZ - 0.06, -5.75, deckY - 0.04, frontZ + 0.12, blackRailMat, 0.78, 2);

  // 6. Retained rooftop solar PV arrays mounted neatly behind the flat buff-tan parapet (2 rows x 3 columns)
  for (const rz of [-2.45, 0.15]) {
    for (const ax of [-5.8, -2.1, 1.6]) {
      const tilt = 0.22;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.06, 1.92), pvMat);
      panel.position.set(ax, wallTopY + 0.44, rz);
      panel.rotation.x = tilt;
      panel.castShadow = true;
      panel.receiveShadow = true;
      root.add(panel);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.04, 2.0), metalMat);
      frame.position.set(ax, wallTopY + 0.415, rz);
      frame.rotation.x = tilt;
      root.add(frame);

      for (const lx of [-1.2, 1.2]) {
        addBox(root, 0.08, 0.24, 0.08, ax + lx, wallTopY + 0.16, rz + 0.72, metalMat);
        addBox(root, 0.08, 0.62, 0.08, ax + lx, wallTopY + 0.35, rz - 0.72, metalMat);
      }
    }
  }

  // Merge all static meshes by material for low draw calls
  mergeStaticGroup(root);
}
