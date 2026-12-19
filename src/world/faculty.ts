import * as THREE from 'three';
import { GeometryBatcher, mulberry32 } from './campusGeometry';
import { getHostelTextures } from './hostelTextures';

const GROUND_Y = 0.06;
const FLOOR_H = 2.15;
const FLOORS = 7; // Ground + 6 upper storeys -> main roof 15.11, parapet 15.83, lift head 17.00
const MAIN_ROOF_Y = GROUND_Y + FLOOR_H * FLOORS; // 15.11
const PARAPET_TOP = MAIN_ROOF_Y + 0.72; // 15.83
const RED_BASE_TOP = GROUND_Y + FLOOR_H + 0.16; // 2.37 — bold crimson ground-floor base (realdrone2/ig1/ig2)

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[idx] as T;
}

/**
 * Adds a box rotated around its local Y first and then tilted around its local X
 * (Euler order 'YXZ') so sloped chhajjas always pitch outward downward on every facade.
 */
function addTiltedBox(
  batch: GeometryBatcher,
  bucket: string,
  sx: number,
  sy: number,
  sz: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  tiltX: number,
  color?: number,
  worldUvScale?: number,
): void {
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, rotY, 0, 'YXZ'));
  mat.compose(new THREE.Vector3(x, y, z), quat, new THREE.Vector3(1, 1, 1));
  const opts: Parameters<GeometryBatcher['add']>[2] = { matrix: mat };
  if (color !== undefined) opts.color = color;
  if (worldUvScale !== undefined) opts.worldUvScale = worldUvScale;
  batch.add(bucket, new THREE.BoxGeometry(sx, sy, sz), opts);
}

/**
 * Creates a subtle seamless 256x256 stucco micro-bump texture so grazing sunlight
 * reveals restrained plastered surface relief without heavy noise or blotches.
 */
function createStuccoBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    const rng = mulberry32(4199);
    // Very faint trowel undulations
    for (let i = 0; i < 90; i++) {
      const v = rng() > 0.5 ? 142 : 114;
      ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
      ctx.beginPath();
      ctx.ellipse(
        rng() * size,
        rng() * size,
        12 + rng() * 28,
        6 + rng() * 14,
        (rng() - 0.5) * 0.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    // Fine plaster sand grain
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(108 + rng() * 42);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.floor(rng() * size), Math.floor(rng() * size), rng() > 0.72 ? 2 : 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Soft rounded-rectangle contact shadow texture used to ground plinth edges,
 * entrance canopy columns, rooftop water tank stands, and solar racks.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const steps = 14;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const pad = t * 26;
      const r = 12 + (1 - t) * 18;
      const alpha = (1 - t) * (1 - t) * 0.13;
      ctx.fillStyle = `rgba(22, 18, 14, ${alpha.toFixed(4)})`;
      ctx.beginPath();
      ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, r);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function addContactShadow(
  parent: THREE.Object3D,
  w: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
): void {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.position.set(x, y, z);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 2;
  parent.add(mesh);
}

/**
 * Deep recessed residential window with reveal jambs, dark inner shadow collar,
 * projecting stone sill with drip edge, and optional sloped concrete chhajja sunshade.
 * (x, y, z) lies on the outer wall surface; normal faces rotY (0 = +Z).
 */
function addWindow(
  batch: GeometryBatcher,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rotY: number,
  opts: {
    hasChhajja?: boolean;
    chhajjaDepth?: number;
    chhajjaColor?: number;
    surroundColor?: number;
    sillColor?: number;
    recessDepth?: number;
  } = {},
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * cos + lz * sin,
    y + ly,
    z - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];
  const surroundCol = opts.surroundColor ?? 0xede7d8;
  const sillCol = opts.sillColor ?? 0xd8d1c2;
  const shadeCol = 0x26292d;
  const depth = opts.recessDepth ?? 0.11;
  const jambT = 0.068;

  // Dark inner reveal liner framing the recessed glazing so oblique angles read deep
  batch.addBox('darkMetal', w + 0.02, 0.025, depth, ...p(0, h * 0.5 - 0.01, depth * 0.42), {
    rot,
    color: shadeCol,
  });
  batch.addBox('darkMetal', 0.025, h, depth, ...p(-w * 0.5 + 0.01, 0, depth * 0.42), {
    rot,
    color: shadeCol,
  });
  batch.addBox('darkMetal', 0.025, h, depth, ...p(w * 0.5 - 0.01, 0, depth * 0.42), {
    rot,
    color: shadeCol,
  });

  // Glass pane seated cleanly inside the proud reveal frame (always visible on the wall face)
  batch.add('windowGrille', new THREE.PlaneGeometry(w - 0.03, h - 0.03), {
    pos: p(0, 0, 0.022),
    rot,
  });

  // Proud stucco reveal casing (head, left jamb, right jamb) casting crisp micro-shadows
  batch.addBox('ivoryConcrete', w + jambT * 2 + 0.02, jambT, depth + 0.02, ...p(0, h * 0.5 + jambT * 0.5, depth * 0.5), {
    rot,
    color: surroundCol,
    worldUvScale: 0.42,
  });
  batch.addBox('ivoryConcrete', jambT, h, depth + 0.015, ...p(-w * 0.5 - jambT * 0.5, 0, depth * 0.5), {
    rot,
    color: surroundCol,
    worldUvScale: 0.42,
  });
  batch.addBox('ivoryConcrete', jambT, h, depth + 0.015, ...p(w * 0.5 + jambT * 0.5, 0, depth * 0.5), {
    rot,
    color: surroundCol,
    worldUvScale: 0.42,
  });

  // Subtle recessed cream sill + projecting drip edge
  batch.addBox('concreteGrey', w + jambT * 2 + 0.08, 0.06, depth + 0.08, ...p(0, -h * 0.5 - 0.03, depth * 0.5 + 0.035), {
    rot,
    color: sillCol,
    worldUvScale: 0.45,
  });

  // Projecting sloped concrete sunshade (chhajja) with twin brackets (matches realdrone2/ig2!)
  if (opts.hasChhajja !== false) {
    const cDepth = opts.chhajjaDepth ?? 0.34;
    const cCol = opts.chhajjaColor ?? 0xe4dccb;
    const cY = h * 0.5 + jambT + 0.055;
    addTiltedBox(
      batch,
      'ivoryConcrete',
      w + 0.34,
      0.068,
      cDepth,
      ...p(0, cY, cDepth * 0.5 + 0.01),
      rotY,
      0.16,
      cCol,
      0.42,
    );
    // Subtle dark drip shadow band under the chhajja root
    batch.addBox('ivoryConcrete', w + 0.28, 0.025, 0.06, ...p(0, cY - 0.035, 0.04), {
      rot,
      color: 0xc2b9a8,
      worldUvScale: 0.42,
    });
    for (const bx of [-w * 0.38, w * 0.38]) {
      batch.addBox('ivoryConcrete', 0.052, 0.14, 0.20, ...p(bx, cY - 0.085, 0.10), {
        rot,
        color: 0xd4ccbc,
        worldUvScale: 0.45,
      });
    }
  }
}

/**
 * Adds a compact outdoor split-AC condenser unit on steel L-brackets with dark fan grille
 * and insulated refrigerant line returning into the wall.
 */
function addAcUnit(
  batch: GeometryBatcher,
  x: number,
  y: number,
  z: number,
  rotY: number,
  lineHeight = 0.42,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * cos + lz * sin,
    y + ly,
    z - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  // Weather-worn off-white condenser body
  batch.addBox('props', 0.48, 0.32, 0.20, ...p(0, 0, 0.13), { rot, color: 0xdcd7cc });
  // Dark circular fan grille face on front (+lz), oriented with 'YXZ' so it faces rotY on every wall
  const fanMat = new THREE.Matrix4();
  const fanQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * 0.5, rotY, 0, 'YXZ'));
  fanMat.compose(new THREE.Vector3(...p(-0.08, 0.0, 0.232)), fanQuat, new THREE.Vector3(1, 1, 1));
  batch.add('darkMetal', new THREE.CylinderGeometry(0.11, 0.11, 0.018, 10), {
    matrix: fanMat,
    color: 0x22262b,
  });
  // Subtle louvered vent plate on right half
  batch.addBox('darkMetal', 0.14, 0.18, 0.014, ...p(0.13, 0.0, 0.23), { rot, color: 0x4b4f54 });
  // Supporting galvanized L-brackets anchored to wall
  for (const bx of [-0.17, 0.17]) {
    batch.addBox('darkMetal', 0.025, 0.025, 0.23, ...p(bx, -0.17, 0.115), { rot, color: 0x3b4046 });
    batch.addBox('darkMetal', 0.025, 0.12, 0.025, ...p(bx, -0.22, 0.015), { rot, color: 0x3b4046 });
  }
  // Insulated copper/PVC refrigerant line run curving neatly back to the wall sleeve
  batch.addCylinder('props', 0.018, 0.018, lineHeight, 6, ...p(0.26, -0.02 + lineHeight * 0.25, 0.055), {
    color: 0xc2bcb0,
  });
  batch.addBox('darkMetal', 0.06, 0.06, 0.04, ...p(0.26, 0.18, 0.018), { rot, color: 0x383c40 });
}

/**
 * Adds a continuous vertical rainwater downpipe (or soil/vent stack) with wall collar clamps
 * from roof scupper down to ground discharge elbow.
 */
function addVerticalPipeRun(
  batch: GeometryBatcher,
  x: number,
  z: number,
  yBottom: number,
  yTop: number,
  radius: number,
  color: number,
  clampDirX: number,
  clampDirZ: number,
  withHopper = true,
  withVentCap = false,
): void {
  const h = yTop - yBottom;
  batch.addCylinder('props', radius, radius, h, 8, x, yBottom + h * 0.5, z, { color });

  // Wall collar straps spaced cleanly one per floor
  const stride = FLOOR_H;
  for (let cy = yBottom + 0.9; cy < yTop - 0.3; cy += stride) {
    batch.addCylinder('darkMetal', radius + 0.010, radius + 0.010, 0.038, 8, x, cy, z, { color: 0x2c3035 });
    batch.addBox(
      'darkMetal',
      Math.abs(clampDirX) > 0 ? 0.10 : 0.03,
      0.03,
      Math.abs(clampDirZ) > 0 ? 0.10 : 0.03,
      x + clampDirX * 0.045,
      cy,
      z + clampDirZ * 0.045,
      { color: 0x2c3035 },
    );
  }

  // Ground discharge elbow shoe & tiny splash block
  if (withHopper) {
    batch.addCylinder('props', radius * 1.15, radius * 1.05, 0.16, 8, x - clampDirX * 0.06, yBottom + 0.08, z - clampDirZ * 0.06, {
      rot: [clampDirZ * 0.55, 0, -clampDirX * 0.55],
      color,
    });
    // Rainwater scupper hopper box near parapet roof level
    batch.addBox('props', radius * 3.4, 0.22, radius * 3.4, x, yTop - 0.08, z, { color: 0x5c6168 });
  }

  // Plumbing vent stack cowl cap extending cleanly above parapet roof
  if (withVentCap) {
    batch.addCylinder('darkMetal', radius * 1.7, radius * 0.9, 0.09, 8, x, yTop + 0.045, z, {
      color: 0x30343a,
    });
  }
}

/**
 * Adds a genuinely deep recessed balcony loggia bay:
 * (bx, fy, bz) sits flush on the recessed upper shaft back wall face, facing rotY (0 = +Z).
 * Floor slab extends outward by `bayDepth`, side piers frame left/right, upper beam casts real shadow.
 */
function addRecessedBalconyBay(
  batch: GeometryBatcher,
  bx: number,
  fy: number,
  bz: number,
  width: number,
  bayDepth: number,
  rotY: number,
  rng: () => number,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    bx + lx * cos + lz * sin,
    fy + ly,
    bz - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  // Recessed sliding balcony window/door seated directly on the visible back wall (lz = 0!)
  const winW = Math.min(width - 0.34, 1.32);
  addWindow(batch, ...p(0, 1.06, 0.0), winW, 1.32, rotY, {
    hasChhajja: false,
    recessDepth: 0.09,
    surroundColor: 0xd9d2c3,
    sillColor: 0xbcb5a6,
  });

  // Stable apartment variation without changing the seeded rooftop and AC layout.
  const apartment = mulberry32(Math.round(10000 * bx + 100 * bz + 31 * fy));
  if (apartment() < 0.52) {
    const color = pick([0xd5b588, 0x9caaa5, 0xe0d5be, 0xa77565], apartment);
    for (const side of [-1, 1]) {
      const folds = 2 + Math.floor(apartment() * 3);
      for (let i = 0; i < folds; i++) {
        const offset = side * (winW / 2 - 0.09 - i * 0.082);
        batch.addBox('clothes', 0.084, 1.21, 0.012, ...p(offset, 1.06, 0.04 + (i % 2) * 0.012), {
          rot, color: i % 2 ? color : 0x877d70,
        });
      }
    }
  }

  // Balcony floor slab spanning from slightly behind back wall to proud outer edge
  const slabLen = bayDepth + 0.24;
  batch.addBox('concreteGrey', width + 0.06, 0.11, slabLen, ...p(0, 0.055, slabLen * 0.5 - 0.04), {
    rot,
    color: 0xa6a095,
    worldUvScale: 0.32,
  });
  // Dark ambient-shaded ceiling soffit strip inside the loggia above (adds carved architectural depth)
  batch.addBox('ivoryConcrete', width + 0.02, 0.06, bayDepth + 0.08, ...p(0, FLOOR_H - 0.08, bayDepth * 0.5), {
    rot,
    color: 0xa69e90,
    worldUvScale: 0.35,
  });
  // Subtle recessed back-wall top shadow molding inside loggia
  batch.addBox('ivoryConcrete', width, 0.08, 0.04, ...p(0, FLOOR_H - 0.14, 0.02), {
    rot,
    color: 0xb2aa9b,
    worldUvScale: 0.4,
  });

  // Proud horizontal brow fascia beam / sunshade lip capping balcony opening
  batch.addBox('ivoryConcrete', width + 0.10, 0.16, 0.12, ...p(0, FLOOR_H - 0.04, bayDepth + 0.04), {
    rot,
    color: 0xeee8d8,
    worldUvScale: 0.35,
  });

  // Front dwarf concrete parapet wall + dressed stone coping cap
  const railZ = slabLen - 0.085;
  batch.addBox('ivoryConcrete', width, 0.36, 0.085, ...p(0, 0.28, railZ), {
    rot,
    color: 0xe6dfd0,
    worldUvScale: 0.35,
  });
  batch.addBox('concreteGrey', width + 0.03, 0.04, 0.115, ...p(0, 0.475, railZ), {
    rot,
    color: 0xc2bab0,
    worldUvScale: 0.4,
  });

  // Slender MS painted steel railing above dwarf parapet (top handrail + mid rail + 5 balusters)
  batch.addBox('darkMetal', width + 0.02, 0.036, 0.04, ...p(0, 0.84, railZ), {
    rot,
    color: 0x262d32,
  });
  batch.addBox('darkMetal', width, 0.02, 0.02, ...p(0, 0.66, railZ), {
    rot,
    color: 0x262d32,
  });
  const posts = 5;
  for (let i = 0; i < posts; i++) {
    const px = -width * 0.44 + (i / (posts - 1)) * (width * 0.88);
    batch.addCylinder('darkMetal', 0.013, 0.013, 0.35, 4, ...p(px, 0.665, railZ), {
      color: 0x262d32,
    });
  }

  if (apartment() < 0.35) {
    const px = (apartment() < 0.5 ? -1 : 1) * (width / 2 - 0.27);
    batch.addCylinder('props', 0.15, 0.105, 0.27, 8, ...p(px, 0.245, 0.36), { color: 0xaf5437 });
    for (let i = -1; i <= 1; i++) {
      batch.add('clothes', new THREE.OctahedronGeometry(1).scale(0.105, 0.26, 0.11), {
        pos: p(px + i * 0.105, i === 0 ? 0.61 : 0.52, 0.36),
        rot: [0, rotY, -i * 0.55], color: i === 0 ? 0x779447 : 0x476b37,
      });
    }
  }

  // Restrained lived-in balcony cloth/towel on select apartments (seen in ig2.png!)
  if (rng() > 0.76) {
    const col = pick([0xb84a3d, 0x2e6d74, 0xeae0cb, 0xd4a23a] as const, rng);
    batch.addBox('clothes', 0.42, 0.34, 0.024, ...p((rng() - 0.5) * (width * 0.38), 0.68, railZ + 0.032), {
      rot,
      color: col,
    });
  }
}

/**
 * Builds the tall 7-storey stepped residential Faculty Tower of GEC Sheikhpura.
 * Local footprint strictly inside x ∈ [-6, 6] (12w), z ∈ [-7, 7] (14d), y ∈ [0, 17.0]. Front +Z.
 * Faithful to realdrone2.png, ig1.png, ig2.png, and gecsat.png (north-central tower).
 */
export function buildFaculty(parent: THREE.Group): void {
  const tex = getHostelTextures();
  const rng = mulberry32(4077);
  const batch = new GeometryBatcher();

  const root = new THREE.Group();
  root.name = 'gec-faculty-tower';
  parent.add(root);

  const ivoryCol = 0xebe4d4;
  const creamPierCol = 0xf2ecdd;
  const redCol = 0x8e2f36; // Authentic dusty crimson-red lower base seen in realdrone2/ig1/ig2
  const terraCol = 0x944e40;
  const stoneCopingCol = 0xc9c0b0;

  // Lightweight self-contained stucco micro-bump & contact shadow textures
  const stuccoBump = createStuccoBumpTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Concrete base apron pad strictly inside 12 x 14 (bottom at y = 0)
  batch.addBox('concreteGrey', 11.8, GROUND_Y, 13.8, 0, GROUND_Y * 0.5, 0, {
    color: 0xb9b1a2,
    worldUvScale: 0.2,
  });

  // Subtle perimeter apron curb edge around base for clean contact line
  batch.addBox('concreteGrey', 11.86, 0.03, 13.86, 0, 0.015, 0, {
    color: 0x9f9788,
    worldUvScale: 0.25,
  });

  // ---- Stepped H / Cruciform Plan (matches realdrone2.png & gecsat.png!) ----
  const bodyH = MAIN_ROOF_Y - GROUND_Y;
  const upperH = MAIN_ROOF_Y - RED_BASE_TOP;
  const upperCy = RED_BASE_TOP + upperH * 0.5;
  const baseH = RED_BASE_TOP - GROUND_Y;
  const baseCy = GROUND_Y + baseH * 0.5;

  const wings: Array<{ cx: number; cz: number; w: number; d: number; sideSign: 1 | -1 }> = [
    { cx: -3.25, cz: -0.35, w: 4.35, d: 10.6, sideSign: -1 },
    { cx: 3.25, cz: 0.45, w: 4.35, d: 10.6, sideSign: 1 },
  ];

  // Recess insets create true deep architectural loggia cavities on all balcony facades
  const frontRecess = 0.36;
  const sideRecess = 0.28;

  for (const wg of wings) {
    // Ground contact shadow right around red base plinth
    addContactShadow(root, wg.w + 0.9, wg.d + 0.9, wg.cx, GROUND_Y + 0.008, wg.cz, shadowMat);

    // Bold crimson-red base storey (steps slightly proud beneath the cream tower!)
    batch.addBox('terracotta', wg.w + 0.14, baseH, wg.d + 0.14, wg.cx, baseCy, wg.cz, {
      color: redCol,
      worldUvScale: 0.28,
    });
    // Subtle dark weathered plinth skirting band right at apron contact
    batch.addBox('concreteGrey', wg.w + 0.22, 0.22, wg.d + 0.22, wg.cx, GROUND_Y + 0.11, wg.cz, {
      color: 0x7a7266,
      worldUvScale: 0.35,
    });
    // Crisp white fascia ledge capping the red base
    batch.addBox('ivoryConcrete', wg.w + 0.24, 0.12, wg.d + 0.24, wg.cx, RED_BASE_TOP + 0.04, wg.cz, {
      color: creamPierCol,
      worldUvScale: 0.35,
    });

    // Inset upper shaft (inner core-facing X stays anchored inside core so zero seam gap!)
    const upperW = wg.w - sideRecess;
    const upperD = wg.d - frontRecess * 2;
    const upperCx = wg.cx - wg.sideSign * (sideRecess * 0.5);
    const outerWallX = wg.cx + wg.sideSign * (wg.w * 0.5 - sideRecess);
    const frontWallZ = wg.cz + wg.d * 0.5 - frontRecess;
    const rearWallZ = wg.cz - wg.d * 0.5 + frontRecess;

    batch.addBox('ivoryConcrete', upperW, upperH, upperD, upperCx, upperCy, wg.cz, {
      color: ivoryCol,
      worldUvScale: 0.22,
    });

    // Full structural outer frame: corner L-piers & dividing fins framing recessed loggias
    const pierOuterZ = wg.d * 0.5 + 0.12;
    for (const fz of [-1, 1]) {
      const pDepth = frontRecess + 0.26;
      const pCenterZ = wg.cz + fz * (pierOuterZ - pDepth * 0.5);
      // Outer & inner corner piers
      for (const sx of [-1, 1]) {
        const px = wg.cx + sx * (wg.w * 0.5 - 0.18);
        batch.addBox('ivoryConcrete', 0.40, upperH + 0.14, pDepth, px, upperCy + 0.07, pCenterZ, {
          color: creamPierCol,
          worldUvScale: 0.30,
        });
      }
      // Subtle vertical crimson-red accent strip on outer corner pier face (echoes realdrone2.png!)
      const accentX = wg.cx + wg.sideSign * (wg.w * 0.5 - 0.18);
      batch.addBox('terracotta', 0.14, upperH - 0.12, 0.03, accentX, upperCy, wg.cz + fz * (pierOuterZ + 0.012), {
        color: redCol,
        worldUvScale: 0.35,
      });
      // Center vertical fin dividing front & rear into 2 recessed balcony bays
      batch.addBox('ivoryConcrete', 0.22, upperH, pDepth - 0.04, wg.cx, upperCy, pCenterZ - fz * 0.02, {
        color: creamPierCol,
        worldUvScale: 0.30,
      });
    }

    // Outer side facade structural fins dividing into 2 window bays + 2 central recessed balcony bays
    const sideFinX = wg.cx + wg.sideSign * (wg.w * 0.5 - sideRecess * 0.5 + 0.06);
    const sideFinD = sideRecess + 0.20;
    for (const dz of [-2.42, 0.0, 2.42]) {
      const finW = dz === 0.0 ? 0.22 : 0.28;
      batch.addBox('ivoryConcrete', sideFinD, upperH, finW, sideFinX, upperCy, wg.cz + dz, {
        color: creamPierCol,
        worldUvScale: 0.30,
      });
    }

    // Exterior horizontal floor slab grid bands (floors 2..6 + roof deck slab overhang)
    for (let floor = 0; floor < FLOORS; floor++) {
      const fy = GROUND_Y + floor * FLOOR_H;
      if (floor >= 2) {
        batch.addBox('ivoryConcrete', wg.w + 0.22, 0.12, wg.d + 0.22, wg.cx, fy, wg.cz, {
          color: creamPierCol,
          worldUvScale: 0.35,
        });
      }

      // Front (+Z) & Rear (-Z) bays
      if (floor === 0) {
        const baseZFront = wg.cz + wg.d * 0.5 + 0.07;
        const baseZRear = wg.cz - wg.d * 0.5 - 0.07;
        addWindow(batch, wg.cx - 0.96, fy + 1.18, baseZFront, 0.96, 0.98, 0, {
          chhajjaDepth: 0.34,
          surroundColor: creamPierCol,
        });
        addWindow(batch, wg.cx + 0.96, fy + 1.18, baseZFront, 0.96, 0.98, 0, {
          chhajjaDepth: 0.34,
          surroundColor: creamPierCol,
        });
        addWindow(batch, wg.cx - 0.96, fy + 1.18, baseZRear, 0.96, 0.98, Math.PI, {
          chhajjaDepth: 0.34,
          surroundColor: creamPierCol,
        });
        addWindow(batch, wg.cx + 0.96, fy + 1.18, baseZRear, 0.96, 0.98, Math.PI, {
          chhajjaDepth: 0.34,
          surroundColor: creamPierCol,
        });
      } else {
        const bayW = 1.66;
        const bayDepth = frontRecess + 0.26;
        addRecessedBalconyBay(batch, wg.cx - 0.94, fy, frontWallZ, bayW, bayDepth, 0, rng);
        addRecessedBalconyBay(batch, wg.cx + 0.94, fy, frontWallZ, bayW, bayDepth, 0, rng);
        addRecessedBalconyBay(batch, wg.cx - 0.94, fy, rearWallZ, bayW, bayDepth, Math.PI, rng);
        addRecessedBalconyBay(batch, wg.cx + 0.94, fy, rearWallZ, bayW, bayDepth, Math.PI, rng);
      }

      // Outer side facade (-X left wing, +X right wing)
      const sRotY = wg.sideSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      if (floor === 0) {
        const baseSideX = wg.cx + wg.sideSign * (wg.w * 0.5 + 0.07);
        for (const dz of [-3.72, -1.19, 1.19, 3.72]) {
          addWindow(batch, baseSideX, fy + 1.14, wg.cz + dz, 0.90, 0.98, sRotY, {
            chhajjaDepth: 0.34,
            surroundColor: creamPierCol,
          });
        }
      } else {
        // Two deep recessed middle balconies (dz = ±1.19) + two deep chhajja-shaded end windows (dz = ±3.72)
        for (const dz of [-1.19, 1.19]) {
          addRecessedBalconyBay(batch, outerWallX, fy, wg.cz + dz, 2.04, sideRecess + 0.28, sRotY, rng);
        }
        for (const dz of [-3.72, 3.72]) {
          addWindow(batch, outerWallX, fy + 1.14, wg.cz + dz, 0.92, 1.02, sRotY, {
            chhajjaDepth: 0.38,
            surroundColor: creamPierCol,
          });
        }
        // Stacked split-AC outdoor condensers mounted cleanly in solid plaster panels beside side windows (ig2.png)
        if (floor >= 1 && (floor % 2 === 1 || rng() > 0.45)) {
          addAcUnit(batch, outerWallX, fy + 0.68, wg.cz - 2.88, sRotY, 0.40);
        }
        if (floor >= 2 && rng() > 0.52) {
          addAcUnit(batch, outerWallX, fy + 0.68, wg.cz + 2.88, sRotY, 0.40);
        }
      }
    }

    // Continuous vertical service runs: rainwater downpipes at both outer pier corners + rear plumbing vent stack
    const dpX = wg.cx + wg.sideSign * (wg.w * 0.5 + 0.14);
    for (const fz of [-1, 1]) {
      const dpZ = wg.cz + fz * (wg.d * 0.5 - 0.12);
      addVerticalPipeRun(batch, dpX, dpZ, GROUND_Y + 0.02, MAIN_ROOF_Y - 0.06, 0.044, 0x6c7178, -wg.sideSign, 0, true, false);
    }
    // Rear soil/plumbing vent stack tucked cleanly outside the rear corner pier (clear of balcony slabs)
    addVerticalPipeRun(
      batch,
      wg.cx + wg.sideSign * 1.98,
      wg.cz - wg.d * 0.5 - 0.22,
      GROUND_Y + 0.02,
      PARAPET_TOP + 0.52,
      0.036,
      0x4f535a,
      0,
      1,
      false,
      true,
    );

    // Roof deck slab & parapet wall with terracotta coping
    batch.addBox('concreteGrey', wg.w + 0.24, 0.14, wg.d + 0.24, wg.cx, MAIN_ROOF_Y - 0.04, wg.cz, {
      color: 0xc2bbb0,
      worldUvScale: 0.28,
    });
    batch.addBox('concreteGrey', wg.w - 0.16, 0.04, wg.d - 0.16, wg.cx, MAIN_ROOF_Y + 0.05, wg.cz, {
      color: 0xb2aca0,
      worldUvScale: 0.22,
    });
    const parH = PARAPET_TOP - MAIN_ROOF_Y;
    const parCy = MAIN_ROOF_Y + parH * 0.5;
    batch.addBox('ivoryConcrete', wg.w + 0.04, parH, 0.18, wg.cx, parCy, wg.cz + wg.d * 0.5 - 0.09, {
      color: ivoryCol,
      worldUvScale: 0.3,
    });
    batch.addBox('ivoryConcrete', wg.w + 0.04, parH, 0.18, wg.cx, parCy, wg.cz - wg.d * 0.5 + 0.09, {
      color: ivoryCol,
      worldUvScale: 0.3,
    });
    batch.addBox('ivoryConcrete', 0.18, parH, wg.d + 0.04, wg.cx - wg.w * 0.5 + 0.09, parCy, wg.cz, {
      color: ivoryCol,
      worldUvScale: 0.3,
    });
    batch.addBox('ivoryConcrete', 0.18, parH, wg.d + 0.04, wg.cx + wg.w * 0.5 - 0.09, parCy, wg.cz, {
      color: ivoryCol,
      worldUvScale: 0.3,
    });
    // Hollow perimeter coping frame in terracotta + cream drip edge (never solid-caps the recessed roof!)
    const copeY = PARAPET_TOP + 0.04;
    batch.addBox('terracotta', wg.w + 0.14, 0.09, 0.28, wg.cx, copeY, wg.cz + wg.d * 0.5 - 0.09, { color: terraCol });
    batch.addBox('terracotta', wg.w + 0.14, 0.09, 0.28, wg.cx, copeY, wg.cz - wg.d * 0.5 + 0.09, { color: terraCol });
    batch.addBox('terracotta', 0.28, 0.09, wg.d + 0.14, wg.cx - wg.w * 0.5 + 0.09, copeY, wg.cz, { color: terraCol });
    batch.addBox('terracotta', 0.28, 0.09, wg.d + 0.14, wg.cx + wg.w * 0.5 - 0.09, copeY, wg.cz, { color: terraCol });

    // Rooftop Sintex water tank bank on raised masonry sleeper piers + PVC header manifold
    const tankX = wg.cx;
    const tankZ = wg.cz - 2.65;
    addContactShadow(root, 2.25, 1.2, tankX, MAIN_ROOF_Y + 0.072, tankZ, shadowMat);
    for (const px of [-0.72, 0.72]) {
      batch.addBox('concreteGrey', 0.18, 0.32, 0.80, tankX + px, MAIN_ROOF_Y + 0.22, tankZ, {
        color: 0x8d867a,
        worldUvScale: 0.4,
      });
    }
    batch.addBox('concreteGrey', 1.98, 0.09, 0.90, tankX, MAIN_ROOF_Y + 0.41, tankZ, {
      color: 0xa49e93,
      worldUvScale: 0.35,
    });
    for (const dx of [-0.52, 0.52]) {
      batch.addCylinder('props', 0.275, 0.275, 0.72, 12, tankX + dx, MAIN_ROOF_Y + 0.81, tankZ, {
        color: 0x22272c,
      });
      // Ribbed lid collar
      batch.addCylinder('props', 0.13, 0.14, 0.06, 8, tankX + dx, MAIN_ROOF_Y + 1.19, tankZ, {
        color: 0x353b42,
      });
    }
    // Connecting PVC manifold & downcomer stub
    batch.addCylinder('props', 0.025, 0.025, 1.18, 6, tankX, MAIN_ROOF_Y + 0.54, tankZ + 0.36, {
      rot: [0, 0, Math.PI * 0.5],
      color: 0x9aa0a6,
    });
    batch.addCylinder('props', 0.025, 0.025, 0.48, 6, tankX + wg.sideSign * 0.56, MAIN_ROOF_Y + 0.30, tankZ + 0.36, {
      color: 0x9aa0a6,
    });

    // Angled rooftop solar PV array with steel leg supports & concrete ballast foot blocks
    const solZ = wg.cz + 2.25;
    addContactShadow(root, 3.25, 1.38, wg.cx, MAIN_ROOF_Y + 0.072, solZ, shadowMat);
    for (let c = -1; c <= 1; c++) {
      const px = wg.cx + c * 1.04;
      // Front/rear support legs seated on concrete ballast pads
      for (const lx of [-0.36, 0.36]) {
        batch.addBox('concreteGrey', 0.16, 0.06, 0.18, px + lx, MAIN_ROOF_Y + 0.09, solZ - 0.38, { color: 0x8e887d });
        batch.addCylinder('darkMetal', 0.018, 0.018, 0.44, 4, px + lx, MAIN_ROOF_Y + 0.31, solZ - 0.38, { color: 0x454b52 });
        batch.addBox('concreteGrey', 0.16, 0.06, 0.18, px + lx, MAIN_ROOF_Y + 0.09, solZ + 0.36, { color: 0x8e887d });
        batch.addCylinder('darkMetal', 0.018, 0.018, 0.22, 4, px + lx, MAIN_ROOF_Y + 0.20, solZ + 0.36, { color: 0x454b52 });
      }
      addTiltedBox(batch, 'props', 0.92, 0.036, 1.22, px, MAIN_ROOF_Y + 0.38, solZ, 0, 0.30, 0xc5ccd2);
      batch.add('solarPanel', new THREE.PlaneGeometry(0.86, 1.16), {
        pos: [px, MAIN_ROOF_Y + 0.402, solZ + 0.008],
        rot: [-Math.PI * 0.5 + 0.30, 0, 0],
      });
    }
  }

  // ---- Central Recessed Stair / Lift Core Connecting Twin Wings (peaks at y = 17.0) ----
  const coreW = 2.65;
  const coreD = 5.4;
  batch.addBox('terracotta', coreW + 0.08, baseH, coreD + 0.12, 0, baseCy, 0, {
    color: redCol,
    worldUvScale: 0.3,
  });
  batch.addBox('concreteGrey', coreW + 0.16, 0.20, coreD + 0.20, 0, GROUND_Y + 0.10, 0, {
    color: 0x7a7266,
    worldUvScale: 0.35,
  });
  batch.addBox('ivoryConcrete', coreW, bodyH - baseH + 1.15, coreD, 0, RED_BASE_TOP + (bodyH - baseH + 1.15) * 0.5, 0, {
    color: 0xe3dcc9,
    worldUvScale: 0.25,
  });

  // Twin vertical muted crimson-red core strips flanking stairwell glazing (matches realdrone2.png!)
  for (const fz of [-1, 1]) {
    for (const sx of [-0.94, 0.94]) {
      batch.addBox('terracotta', 0.22, bodyH - baseH + 1.0, 0.04, sx, RED_BASE_TOP + (bodyH - baseH + 1.0) * 0.5, fz * (coreD * 0.5 + 0.015), {
        color: redCol,
        worldUvScale: 0.35,
      });
    }
  }

  // Core terracotta crown band + lift machine head reaching exact height <= 17.0
  batch.addBox('terracotta', coreW + 0.18, 0.30, coreD + 0.18, 0, 16.34, 0, { color: terraCol });
  batch.addBox('ivoryConcrete', 2.25, 0.56, 2.55, 0, 16.64, -0.35, { color: creamPierCol });
  // Lift machine-room side access door & exhaust louver
  batch.addBox('darkMetal', 0.04, 0.42, 0.38, 1.135, 16.58, -0.35, { color: 0x383e45 });
  batch.addBox('terracotta', 2.40, 0.09, 2.70, 0, 16.95, -0.35, { color: terraCol });

  // Vertical recessed stairwell windows with horizontal sunshade chhajjas on front (+Z) & rear (-Z)
  for (let floor = 1; floor < FLOORS; floor++) {
    const wy = GROUND_Y + floor * FLOOR_H + 1.32;
    addWindow(batch, 0, wy, coreD * 0.5, 1.08, 1.16, 0, {
      chhajjaDepth: 0.38,
      surroundColor: creamPierCol,
      sillColor: stoneCopingCol,
    });
    addWindow(batch, 0, wy, -coreD * 0.5, 1.08, 1.16, Math.PI, {
      chhajjaDepth: 0.38,
      surroundColor: creamPierCol,
      sillColor: stoneCopingCol,
    });
  }

  // The wings end at z=5.02 and 5.82. Bring the vestibule past both
  // returns so the near wing cannot mask the doors in the three-quarter view.
  batch.addBox('concreteGrey', 2, 0.30, 3.18, 0, 0.21, 4.35, { color: stoneCopingCol });
  batch.addBox('ivoryConcrete', 2, 0.14, 3.12, 0, 2.18, 4.31, { color: creamPierCol });
  batch.addBox('lit', 1.88, 1.75, 0.04, 0, 1.235, 4.84, { color: 0xd69355 });
  batch.addBox('props', 0.78, 1.48, 0.06, 0, 1.1, 4.9, { color: 0x49322b });
  batch.addBox('props', 1.82, 0.48, 0.22, 0, 0.6, 5.09, { color: 0x775040 });

  // Cantilevered porch with a folded crimson edge and inset cream ceiling.
  batch.addBox('terracotta', 3.26, 0.21, 1.38, 0, 2.265, 6.25, { color: 0xc34640 });
  batch.addBox('props', 3.31, 0.045, 1.42, 0, 2.39, 6.25, { color: 0xe6c9a5 });
  batch.addBox('ivoryConcrete', 3.16, 0.09, 1.3, 0, 2.115, 6.25, { color: 0xffefd1 });
  for (const s of [-1, 1]) {
    batch.addBox('ivoryConcrete', 0.14, 1.76, 3.22, s * 0.93, 1.24, 4.37, { color: creamPierCol });
    batch.addBox('lit', 0.38, 0.035, 0.16, s * 0.52, 2.06, 6.36, { color: 0xffedbd });
    batch.addBox('terracotta', 0.21, 1.78, 0.23, s * 1.32, 1.18, 6.47, { color: redCol });
    batch.addBox('concreteGrey', 0.29, 0.27, 0.31, s * 1.32, 0.195, 6.47, { color: 0xb5a795 });
    addContactShadow(root, 0.55, 0.6, s * 1.32, 0.069, 6.47, shadowMat);

    // Glazed sidelights and paired doors with brass pulls.
    for (const x of [0.028, 0.54, 0.85]) {
      batch.addBox('darkMetal', 0.045, 1.71, 0.07, s * x, 1.215, 5.91, { color: 0x263337 });
    }
    batch.addBox('props', 0.033, 0.38, 0.065, s * 0.105, 1.15, 5.97, { color: 0xe7be78 });
    batch.addBox('lit', 0.075, 0.39, 0.05, s * 0.93, 1.58, 6, { color: 0xffdb93 });

    for (const z of [6.2, 6.8]) {
      batch.addCylinder('darkMetal', 0.021, 0.021, 0.68, 8, s * 0.91, z === 6.2 ? 0.7 : 0.5, z, { color: 0x44484b });
    }
    for (const y of [0.64, 0.94]) {
      addTiltedBox(batch, 'darkMetal', 0.04, 0.04, 0.72, s * 0.91, y, 6.5, 0, Math.atan(1 / 3), 0x909595);
    }
  }
  batch.addBox('glass', 1.72, 1.7, 0.018, 0, 1.215, 5.91);
  for (const y of [0.39, 1.81, 2.04]) {
    batch.addBox('darkMetal', 1.74, 0.055, 0.07, 0, y, 5.91, { color: 0x293339 });
  }
  for (let i = 0; i < 3; i++) {
    const h = 0.3 - i * 0.1;
    const z = 6.24 + i * 0.3;
    batch.addBox('concreteGrey', 2.16, h, 0.3, 0, GROUND_Y + h / 2, z - 0.15, { color: 0x958979 });
    batch.addBox('props', 2.19, 0.028, 0.31, 0, GROUND_Y + h, z - 0.14, { color: 0xe1d6c4 });
  }

  // Mailboxes on the exposed face of the right wing.
  for (const x of [1.21, 1.47]) {
    for (const y of [0.91, 1.09, 1.27]) {
      batch.addBox('props', 0.248, 0.17, 0.13, x, y, 5.88, { color: 0xc5bcaa });
      batch.addBox('darkMetal', 0.16, 0.027, 0.014, x, y + 0.03, 5.95, { color: 0x292b30 });
    }
  }

  // Merge static buckets into minimal draw calls (~9 total including contact shadow plane!)
  const addMerged = (
    bucket: string,
    material: THREE.Material,
    opts: { castShadow?: boolean; receiveShadow?: boolean; name: string },
  ): void => {
    const m = batch.buildMesh(bucket, material, opts);
    if (m) root.add(m);
  };

  addMerged('lit', new THREE.MeshBasicMaterial({ vertexColors: true }), { name: 'faculty-lobby-light' });
  addMerged('glass', new THREE.MeshStandardMaterial({
    color: 0x53858f, transparent: true, opacity: 0.38, roughness: 0.16, depthWrite: false,
  }), { name: 'faculty-lobby-glass', castShadow: false });

  addMerged(
    'concreteGrey',
    new THREE.MeshStandardMaterial({
      map: tex.concreteGrey,
      bumpMap: stuccoBump,
      bumpScale: 0.012,
      roughness: 0.92,
      metalness: 0.02,
      vertexColors: true,
    }),
    {
      castShadow: true,
      receiveShadow: true,
      name: 'faculty-concrete',
    },
  );
  addMerged(
    'ivoryConcrete',
    new THREE.MeshStandardMaterial({
      map: tex.ivoryConcrete,
      bumpMap: stuccoBump,
      bumpScale: 0.016,
      roughnessMap: tex.ivoryRoughness,
      roughness: 1.0,
      metalness: 0.01,
      vertexColors: true,
    }),
    {
      castShadow: true,
      receiveShadow: true,
      name: 'faculty-ivory',
    },
  );
  addMerged(
    'terracotta',
    new THREE.MeshStandardMaterial({
      map: tex.terracotta,
      bumpMap: stuccoBump,
      bumpScale: 0.015,
      roughnessMap: tex.terracottaRoughness,
      roughness: 0.98,
      metalness: 0.02,
      vertexColors: true,
    }),
    {
      castShadow: true,
      receiveShadow: true,
      name: 'faculty-red-terra',
    },
  );
  addMerged(
    'windowGrille',
    new THREE.MeshStandardMaterial({
      map: tex.windowGrille,
      emissive: new THREE.Color(0xffc278),
      emissiveMap: tex.windowEmissive,
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.48,
    }),
    {
      castShadow: false,
      receiveShadow: true,
      name: 'faculty-windows',
    },
  );
  addMerged(
    'darkMetal',
    new THREE.MeshStandardMaterial({ roughness: 0.46, metalness: 0.50, vertexColors: true }),
    {
      castShadow: true,
      receiveShadow: true,
      name: 'faculty-metal',
    },
  );
  addMerged(
    'props',
    new THREE.MeshStandardMaterial({ roughness: 0.56, metalness: 0.26, vertexColors: true }),
    {
      castShadow: true,
      receiveShadow: true,
      name: 'faculty-props',
    },
  );
  addMerged(
    'clothes',
    new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide, vertexColors: true }),
    {
      castShadow: false,
      receiveShadow: true,
      name: 'faculty-clothes',
    },
  );
  addMerged(
    'solarPanel',
    new THREE.MeshStandardMaterial({ map: tex.solarPanel, roughness: 0.20, metalness: 0.52 }),
    {
      castShadow: true,
      receiveShadow: true,
      name: 'faculty-solar',
    },
  );
}
