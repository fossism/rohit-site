import * as THREE from 'three';
import { addCanopyCluster, type GeometryBatcher } from './campusGeometry';

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[idx] as T;
}

/** Raised concrete stand with ribbed matte-black Sintex-style cylindrical roof water tanks. */
export function addRoofTankBank(
  batch: GeometryBatcher,
  cx: number,
  baseY: number,
  cz: number,
  count: number,
  rotY = 0,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    cx + lx * cos + lz * sin,
    baseY + ly,
    cz - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  const spanX = count * 0.92 + 0.30;
  const plinthH = 0.36;
  batch.addBox('concreteGrey', spanX, 0.11, 1.02, ...p(0, plinthH, 0), {
    rot,
    color: 0xa6a29a,
    worldUvScale: 0.5,
  });
  for (const lx of [-spanX * 0.42, spanX * 0.42]) {
    batch.addBox('concreteGrey', 0.16, plinthH, 0.88, ...p(lx, plinthH * 0.5, 0), {
      rot,
      color: 0x8e8a82,
      worldUvScale: 0.6,
    });
  }

  for (let i = 0; i < count; i++) {
    const lx = -((count - 1) * 0.88) * 0.5 + i * 0.88;
    const isWhite = count >= 3 && i === count - 1;
    const bodyCol = isWhite ? 0xdedad0 : 0x24292e;
    const ribCol = isWhite ? 0xc4bfb4 : 0x1a1e22;
    const r = i % 2 === 0 ? 0.34 : 0.31;
    const h = i % 2 === 0 ? 0.82 : 0.72;
    const ty = plinthH + 0.055 + h * 0.5;
    batch.addCylinder('props', r, r, h, 14, ...p(lx, ty, 0), { color: bodyCol });
    for (const ry of [-0.24, 0, 0.24]) {
      batch.addCylinder('props', r + 0.022, r + 0.022, 0.05, 14, ...p(lx, ty + ry, 0), { color: ribCol });
    }
    batch.addCylinder('props', r * 0.52, r * 0.58, 0.08, 12, ...p(lx, plinthH + 0.055 + h + 0.035, 0), {
      color: ribCol,
    });
    batch.addCylinder('props', 0.024, 0.024, plinthH + 0.10, 6, ...p(lx + 0.12, plinthH * 0.5, 0.28), {
      color: 0xc2c8cc,
    });
  }
}

/** South-tilted solar PV panel array mounted on galvanized steel struts (featured prominently in aerial drone shots). */
export function addSolarArray(
  batch: GeometryBatcher,
  cx: number,
  baseY: number,
  cz: number,
  cols: number,
  rows: number,
  rotY = 0,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    cx + lx * cos + lz * sin,
    baseY + ly,
    cz - lx * sin + lz * cos,
  ];
  const pw = 0.74;
  const ph = 0.98;
  const gapX = 0.10;
  const gapZ = 0.26;
  const tilt = 0.36;

  for (let r = 0; r < rows; r++) {
    const rz = -((rows - 1) * (ph * Math.cos(tilt) + gapZ)) * 0.5 + r * (ph * Math.cos(tilt) + gapZ);
    const totalW = cols * pw + (cols - 1) * gapX;
    batch.addBox('props', totalW - 0.1, 0.038, 0.038, ...p(0, 0.34, rz), {
      rot: [0, rotY, 0],
      color: 0x9aa4ac,
    });
    for (let c = 0; c < cols; c++) {
      const lx = -((cols - 1) * (pw + gapX)) * 0.5 + c * (pw + gapX);
      batch.addBox('props', pw, 0.042, ph, ...p(lx, 0.39, rz), {
        rot: [tilt, rotY, 0],
        color: 0xc9d0d6,
      });
      const panelFace = new THREE.PlaneGeometry(pw - 0.05, ph - 0.05);
      batch.add('solarPanel', panelFace, {
        pos: p(lx, 0.39 + Math.cos(tilt) * 0.025, rz + Math.sin(tilt) * 0.025),
        rot: [-Math.PI * 0.5 + tilt, rotY, 0],
      });
      batch.addCylinder('props', 0.02, 0.02, 0.22, 6, ...p(lx, 0.11, rz + 0.30), { color: 0x89949c });
      batch.addCylinder('props', 0.02, 0.02, 0.52, 6, ...p(lx, 0.26, rz - 0.30), { color: 0x89949c });
    }
  }
}

/** Wall-mounted split-AC outdoor unit. */
export function addAcUnit(
  batch: GeometryBatcher,
  x: number,
  y: number,
  z: number,
  rotY: number,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const place = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * cos + lz * sin,
    y + ly,
    z - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];
  batch.addBox('props', 0.54, 0.36, 0.22, ...place(0, 0, 0.11), { rot, color: 0xe3dfd4 });
  batch.addCylinder('props', 0.12, 0.12, 0.04, 10, ...place(-0.08, 0, 0.225), {
    rot: [Math.PI * 0.5, rotY, 0],
    color: 0x2c3438,
  });
}

/** Clean modern white/silver compact SUV/hatchback parked at campus forecourt (seen in both reference photos). */
export function addCampusCar(
  batch: GeometryBatcher,
  cx: number,
  baseY: number,
  cz: number,
  rotY: number,
  bodyColor = 0xf0ede6,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    cx + lx * cos + lz * sin,
    baseY + ly,
    cz - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  // Lower body shell
  batch.addBox('props', 1.18, 0.42, 2.38, ...p(0, 0.40, 0), { rot, color: bodyColor });
  // Cabin greenhouse
  batch.addBox('props', 1.06, 0.36, 1.32, ...p(0, 0.76, -0.14), { rot, color: bodyColor });
  // Dark tinted windshield / side glass wrap
  batch.addBox('props', 1.09, 0.24, 1.16, ...p(0, 0.76, -0.14), { rot, color: 0x1d2630 });
  batch.addBox('props', 0.96, 0.24, 1.35, ...p(0, 0.76, -0.14), { rot, color: 0x1d2630 });
  // Dark lower bumper & grille
  batch.addBox('props', 1.16, 0.14, 0.12, ...p(0, 0.25, 1.18), { rot, color: 0x22262a });
  batch.addBox('props', 1.16, 0.14, 0.12, ...p(0, 0.25, -1.18), { rot, color: 0x22262a });
  // Subtle taillights
  for (const lx of [-0.42, 0.42]) {
    batch.addBox('burgundy', 0.22, 0.10, 0.04, ...p(lx, 0.48, -1.19), { rot, color: 0xa61c28 });
    batch.addBox('warmGlow', 0.22, 0.09, 0.04, ...p(lx, 0.46, 1.19), { rot });
  }
  // 4 wheels with silver rims
  for (const lx of [-0.57, 0.57]) {
    for (const lz of [-0.74, 0.74]) {
      batch.addCylinder('props', 0.20, 0.20, 0.14, 12, ...p(lx, 0.20, lz), {
        rot: [0, rotY, Math.PI * 0.5],
        color: 0x1d2124,
      });
      batch.addCylinder('props', 0.11, 0.11, 0.15, 8, ...p(lx, 0.20, lz), {
        rot: [0, rotY, Math.PI * 0.5],
        color: 0xc2c8cc,
      });
    }
  }
}

/** Stylized miniature Indian commuter motorcycle / scooter. */
export function addMotorcycle(
  batch: GeometryBatcher,
  x: number,
  baseY: number,
  z: number,
  rotY: number,
  tankColor: number,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * cos + lz * sin,
    baseY + ly,
    z - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  for (const lz of [-0.33, 0.33]) {
    batch.addCylinder('props', 0.15, 0.15, 0.068, 10, ...p(0, 0.15, lz), {
      rot: [0, rotY, Math.PI * 0.5],
      color: 0x1e2226,
    });
    batch.addCylinder('props', 0.075, 0.075, 0.076, 8, ...p(0, 0.15, lz), {
      rot: [0, rotY, Math.PI * 0.5],
      color: 0xaab2b8,
    });
  }
  batch.addBox('props', 0.13, 0.19, 0.42, ...p(0, 0.25, 0), { rot, color: 0x3a4046 });
  batch.addBox('props', 0.17, 0.14, 0.30, ...p(0, 0.39, 0.08), {
    rot: [-0.12, rotY, 0],
    color: tankColor,
  });
  batch.addBox('props', 0.16, 0.07, 0.32, ...p(0, 0.37, -0.21), { rot, color: 0x22262a });
  batch.addCylinder('props', 0.022, 0.022, 0.40, 6, ...p(0, 0.34, 0.27), {
    rot: [-0.26, rotY, 0],
    color: 0xbac2c8,
  });
  batch.addBox('props', 0.32, 0.026, 0.026, ...p(0, 0.52, 0.21), { rot, color: 0x2c3238 });
  batch.addSphere('warmGlow', 0.05, 7, 6, ...p(0, 0.45, 0.31));
}

/** Slender miniature bicycle. */
export function addBicycle(
  batch: GeometryBatcher,
  x: number,
  baseY: number,
  z: number,
  rotY: number,
  frameColor: number,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * cos + lz * sin,
    baseY + ly,
    z - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  for (const lz of [-0.29, 0.29]) {
    batch.addCylinder('props', 0.16, 0.16, 0.03, 10, ...p(0, 0.16, lz), {
      rot: [0, rotY, Math.PI * 0.5],
      color: 0x24292e,
    });
  }
  batch.addBox('props', 0.03, 0.035, 0.44, ...p(0, 0.33, 0), { rot, color: frameColor });
  batch.addBox('props', 0.03, 0.27, 0.03, ...p(0, 0.29, -0.07), { rot: [0.18, rotY, 0], color: frameColor });
  batch.addBox('props', 0.03, 0.32, 0.03, ...p(0, 0.33, 0.22), { rot: [-0.22, rotY, 0], color: frameColor });
  batch.addBox('props', 0.23, 0.022, 0.022, ...p(0, 0.48, 0.19), { rot, color: 0x3b4248 });
  batch.addBox('props', 0.08, 0.03, 0.11, ...p(0, 0.42, -0.10), { rot, color: 0x26292c });
}

/** Warm slatted wood & wrought-iron bench. */
export function addBench(
  batch: GeometryBatcher,
  x: number,
  baseY: number,
  z: number,
  rotY: number,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * cos + lz * sin,
    baseY + ly,
    z - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  for (const lx of [-0.50, 0.50]) {
    batch.addBox('darkMetal', 0.055, 0.27, 0.34, ...p(lx, 0.135, 0), { rot, color: 0x282d32 });
    batch.addBox('darkMetal', 0.055, 0.32, 0.055, ...p(lx, 0.40, -0.14), {
      rot: [-0.14, rotY, 0],
      color: 0x282d32,
    });
  }
  for (const lz of [-0.09, 0, 0.09]) {
    batch.addBox('bark', 1.18, 0.042, 0.08, ...p(0, 0.28, lz), { rot, color: 0x8d5b34 });
  }
  for (const ly of [0.40, 0.50]) {
    batch.addBox('bark', 1.18, 0.075, 0.038, ...p(0, ly, -0.15), {
      rot: [-0.14, rotY, 0],
      color: 0x9b663c,
    });
  }
}

/** Terracotta planter pot with lush green shrub. */
export function addPlanterPot(
  batch: GeometryBatcher,
  x: number,
  baseY: number,
  z: number,
  rng: () => number,
  scale = 1,
): void {
  batch.addCylinder('terracotta', 0.24 * scale, 0.17 * scale, 0.30 * scale, 10, x, baseY + 0.15 * scale, z, {
    color: 0xb2543a,
  });
  batch.addSphere('foliage', 0.22 * scale, 7, 6, x, baseY + 0.42 * scale, z, {
    scale: [1.05, 0.86, 1.05],
    color: pick([0x4d7d3d, 0x5c8c42, 0x436f38], rng),
  });
}

/** Modern dark-slate campus bollard/lamp post. */
export function addLampPost(
  batch: GeometryBatcher,
  x: number,
  baseY: number,
  z: number,
  height = 2.45,
): void {
  batch.addCylinder('darkMetal', 0.08, 0.11, 0.24, 8, x, baseY + 0.12, z, { color: 0x2a3036 });
  batch.addCylinder('darkMetal', 0.038, 0.052, height - 0.24, 8, x, baseY + 0.24 + (height - 0.24) * 0.5, z, {
    color: 0x31383e,
  });
  batch.addSphere('warmGlow', 0.115, 10, 8, x, baseY + height + 0.08, z);
  batch.addCylinder('darkMetal', 0.02, 0.13, 0.07, 8, x, baseY + height + 0.18, z, { color: 0x24292e });
}

const STUDENT_TOPS = [
  0xf2ede0, 0xd85c6b, 0x2d6b8a, 0xd96838, 0x3b4958, 0xe8b238, 0x4f7d48, 0x8f3445,
] as const;
const STUDENT_BOTTOMS = [0x2a3444, 0x363b42, 0x1e2530, 0x44526a, 0x4c4844] as const;
const STUDENT_SKINS = [0xc9966f, 0xb68158, 0xd4a57c, 0x9e6c47] as const;
const STUDENT_PACKS = [0x1e3c42, 0x7a242c, 0x2c4260, 0x3d4245] as const;

/** Stylized miniature college student. */
export function addStudent(
  batch: GeometryBatcher,
  x: number,
  baseY: number,
  z: number,
  rotY: number,
  rng: () => number,
  opts: { seated?: boolean; hasBackpack?: boolean; scale?: number; topColor?: number; bottomColor?: number } = {},
): void {
  const s = (opts.scale ?? 1) * (0.94 + rng() * 0.12);
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * s * cos + lz * s * sin,
    baseY + ly * s,
    z - lx * s * sin + lz * s * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  const topCol = opts.topColor ?? pick(STUDENT_TOPS, rng);
  const botCol = opts.bottomColor ?? pick(STUDENT_BOTTOMS, rng);
  const skinCol = pick(STUDENT_SKINS, rng);
  const hairCol = rng() > 0.15 ? 0x1c1816 : 0x33241c;

  if (opts.seated) {
    for (const lx of [-0.06, 0.06]) {
      batch.addCylinder('students', 0.045 * s, 0.04 * s, 0.23 * s, 6, ...p(lx, 0.115, 0.15), { color: botCol });
      batch.addCylinder('students', 0.048 * s, 0.045 * s, 0.21 * s, 6, ...p(lx, 0.26, 0.06), {
        rot: [Math.PI * 0.5, rotY, 0],
        color: botCol,
      });
    }
    batch.addCylinder('students', 0.10 * s, 0.118 * s, 0.29 * s, 8, ...p(0, 0.43, -0.02), { color: topCol });
    batch.addSphere('students', 0.088 * s, 8, 7, ...p(0, 0.65, -0.01), { color: skinCol });
    batch.addSphere('students', 0.094 * s, 8, 6, ...p(0, 0.68, -0.024), {
      scale: [1, 0.85, 1.05],
      color: hairCol,
    });
    return;
  }

  const stride = rng() > 0.45 ? 0.045 : 0;
  batch.addCylinder('students', 0.048 * s, 0.04 * s, 0.34 * s, 6, ...p(-0.056, 0.17, stride), { color: botCol });
  batch.addCylinder('students', 0.048 * s, 0.04 * s, 0.34 * s, 6, ...p(0.056, 0.17, -stride), { color: botCol });
  batch.addCylinder('students', 0.10 * s, 0.118 * s, 0.30 * s, 8, ...p(0, 0.46, 0), { color: topCol });
  for (const lx of [-0.12, 0.12]) {
    batch.addCylinder('students', 0.03 * s, 0.026 * s, 0.23 * s, 5, ...p(lx, 0.45, 0), {
      rot: [lx > 0 ? -stride * 2.4 : stride * 2.4, rotY, lx > 0 ? -0.13 : 0.13],
      color: topCol,
    });
  }
  batch.addSphere('students', 0.09 * s, 8, 7, ...p(0, 0.70, 0), { color: skinCol });
  batch.addSphere('students', 0.095 * s, 8, 6, ...p(0, 0.735, -0.016), {
    scale: [1, 0.84, 1.05],
    color: hairCol,
  });
  if (opts.hasBackpack ?? rng() > 0.48) {
    batch.addBox('students', 0.15 * s, 0.21 * s, 0.085 * s, ...p(0, 0.47, -0.11), {
      rot,
      color: pick(STUDENT_PACKS, rng),
    });
  }
}

/** Lush Indian Neem / Peepal shade tree. */
export function addNeemTree(
  batch: GeometryBatcher,
  x: number,
  baseY: number,
  z: number,
  height: number,
  rng: () => number,
): void {
  const trunkH = height * 0.48;
  const rBot = height * 0.048;
  batch.addCylinder('bark', rBot * 0.65, rBot, trunkH, 7, x, baseY + trunkH * 0.5, z, { color: 0x6b4d36 });
  batch.addCylinder('bark', rBot, rBot * 1.42, trunkH * 0.14, 7, x, baseY + trunkH * 0.07, z, { color: 0x5c422f });

  const greens = [0x4c7a38, 0x5d8d42, 0x6e9d4b, 0x3f6930, 0x7ea851] as const;
  const canopyBase = baseY + trunkH + height * 0.14;
  addCanopyCluster(batch, 'foliage', x, canopyBase + height * 0.18, z, height * 0.27, pick(greens, rng), rng, 0.72);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rng() * 0.4;
    const rad = height * (0.15 + rng() * 0.07);
    const dist = height * (0.18 + rng() * 0.06);
    addCanopyCluster(
      batch,
      'foliage',
      x + Math.cos(a) * dist,
      canopyBase + (rng() - 0.15) * height * 0.18,
      z + Math.sin(a) * dist,
      rad,
      pick(greens, rng),
      rng,
      0.74,
    );
  }
}

/** Graceful slender Indian campus Ashoka tree. */
export function addAshokaTree(
  batch: GeometryBatcher,
  x: number,
  baseY: number,
  z: number,
  height: number,
  rng: () => number,
): void {
  batch.addCylinder('bark', 0.075, 0.12, height * 0.35, 6, x, baseY + height * 0.175, z, { color: 0x624632 });
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const r = height * (0.15 * (1 - t * 0.56));
    const cy = baseY + height * (0.28 + t * 0.62);
    addCanopyCluster(batch, 'foliage', x, cy, z, r, pick([0x3c6930, 0x4c7a38, 0x5a893f], rng), rng, 1.38);
  }
}

/** Tasteful compact FOSS Club roll-up standee. */
export function addFossStandee(
  batch: GeometryBatcher,
  cx: number,
  baseY: number,
  cz: number,
  rotY: number,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    cx + lx * cos + lz * sin,
    baseY + ly,
    cz - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  batch.addBox('props', 0.80, 0.08, 0.22, ...p(0, 0.04, 0), { rot, color: 0xbac2c8 });
  batch.addCylinder('props', 0.018, 0.018, 1.56, 6, ...p(0, 0.82, -0.04), { color: 0x8e98a0 });
  batch.addBox('props', 0.76, 0.04, 0.04, ...p(0, 1.60, 0), { rot, color: 0xbac2c8 });

  batch.add('fossStandee', new THREE.PlaneGeometry(0.72, 1.50), { pos: p(0, 0.84, 0.014), rot });
  batch.add('fossStandee', new THREE.PlaneGeometry(0.72, 1.50), {
    pos: p(0, 0.84, -0.014),
    rot: [0, rotY + Math.PI, 0],
  });
}

/** Tasteful small FOSS Club registration desk with laptops and clean front banner. */
export function addFossDesk(
  batch: GeometryBatcher,
  cx: number,
  baseY: number,
  cz: number,
  rotY: number,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    cx + lx * cos + lz * sin,
    baseY + ly,
    cz - lx * sin + lz * cos,
  ];
  const rot: [number, number, number] = [0, rotY, 0];

  batch.addBox('darkMetal', 1.48, 0.56, 0.68, ...p(0, 0.28, 0), { rot, color: 0x163d44 });
  batch.addBox('ivoryConcrete', 1.52, 0.055, 0.72, ...p(0, 0.58, 0), { rot, color: 0xeee6d4 });
  batch.add('fossDeskBanner', new THREE.PlaneGeometry(1.38, 0.48), { pos: p(0, 0.29, 0.346), rot });

  for (const lx of [-0.36, 0.32]) {
    const yaw = rotY + (lx < 0 ? 0.16 : -0.18);
    batch.addBox('props', 0.24, 0.018, 0.18, ...p(lx, 0.62, 0.03), { rot: [0, yaw, 0], color: 0x3b4248 });
    batch.addBox('props', 0.24, 0.16, 0.018, ...p(lx, 0.69, -0.05), { rot: [-0.25, yaw, 0], color: 0x262c32 });
    batch.add('warmGlow', new THREE.PlaneGeometry(0.20, 0.125), {
      pos: p(lx, 0.69, -0.036),
      rot: [-0.25, yaw, 0],
    });
  }
}
