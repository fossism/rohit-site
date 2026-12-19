import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const POND_W = 23;
const POND_D = 22;
const WATER_Y = 0.28;
const FLOOR_Y = 0.16;

/**
 * Organic GEC Sheikhpura campus pond contour matching gecsat.png and
 * drone frames shkDrone9.5.png / shkDrone13.5.png.
 * Local coords fit inside x in [-11.5, 11.5], z in [-11, 11].
 */
function buildPondContour(scaleX = 1, scaleZ = 1): THREE.Vector2[] {
  const base: Array<[number, number]> = [
    [-6.6, -7.8],
    [-2.8, -9.2],
    [1.8, -9.1],
    [5.8, -7.8],
    [8.2, -5.0],
    [8.7, -1.2],
    [8.5, 3.2],
    [7.8, 6.8],
    [5.1, 8.2],
    [0.8, 8.5],
    [-3.8, 8.6],
    [-7.1, 7.6],
    [-8.6, 4.8],
    [-9.4, 1.1],
    [-9.5, -2.8],
    [-8.6, -5.8],
  ];
  const pts = base.map(([x, z]) => new THREE.Vector2(x * scaleX, z * scaleZ));
  const curve = new THREE.SplineCurve([...pts, pts[0]!.clone()]);
  const sampled = curve.getPoints(72);
  sampled.pop(); // remove duplicate closing vertex
  return sampled;
}

/**
 * Waterline shrink factor matching exposed buff sloping earthen banks in
 * shkDrone9.5.png & shkDrone13.5.png: wider dry slopes along N/NE/E/SE,
 * steeper rim near the SW ghat stairs so steps descend cleanly into water.
 */
function getWaterlineScale(p: THREE.Vector2): number {
  const a = Math.atan2(p.y, p.x); // 0=+X east, -PI/2=-Z north, +PI/2=+Z south
  const wide = 0.5 + 0.5 * Math.cos(a + 0.55); // peaks on N/NE/E sloping bank
  const ripple = 0.025 * Math.sin(a * 5.0 + 0.8) + 0.015 * Math.cos(a * 3.0 - 0.5);
  return THREE.MathUtils.clamp(0.93 - wide * 0.16 + ripple, 0.72, 0.95);
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Unable to create 2D canvas context');
  return [c, ctx];
}

/**
 * Bathymetric muted olive-green pond floor texture matching actual lake water
 * in shkDrone9.5.png & shkDrone13.5.png with earthy shallow rim.
 */
function createBedTexture(): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const rng = makeRng(60129);

  // Muted sage-olive bed with darker core and warm silt margin
  const grad = ctx.createRadialGradient(size * 0.44, size * 0.50, size * 0.06, size * 0.48, size * 0.5, size * 0.52);
  grad.addColorStop(0, '#2a382c');
  grad.addColorStop(0.45, '#3d4f3d');
  grad.addColorStop(0.76, '#57654d');
  grad.addColorStop(0.92, '#786f53');
  grad.addColorStop(1, '#8c7754');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic algae/silt shallow patches along east bank
  ctx.save();
  for (let i = 0; i < 95; i++) {
    const t = i / 94;
    const py = size * (0.16 + t * 0.68);
    const bulge = Math.sin(t * Math.PI);
    const px = size * (0.76 + (rng() - 0.4) * 0.12 - bulge * 0.05);
    const rx = 14 + rng() * 28 * (0.5 + bulge * 0.5);
    const ry = 12 + rng() * 22;
    ctx.fillStyle =
      rng() > 0.45 ? 'rgba(92, 114, 72, 0.28)' : 'rgba(130, 112, 82, 0.24)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle submerged silt speckles
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(128, 142, 110, 0.08)' : 'rgba(24, 34, 24, 0.16)';
    ctx.beginPath();
    ctx.arc(rng() * size, rng() * size, 1 + rng() * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Muted green reflective lake surface texture matching shkDrone9.5.png &
 * shkDrone13.5.png: calm grey-green water with soft pale sky reflection and
 * warm muddy-olive shallows where the sloping buff banks meet the edge.
 */
function createWaterSurfaceTexture(): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const rng = makeRng(88421);

  const grad = ctx.createRadialGradient(size * 0.43, size * 0.49, size * 0.06, size * 0.48, size * 0.5, size * 0.54);
  grad.addColorStop(0.0, '#4a5f4d');  // calm muted olive-green center
  grad.addColorStop(0.42, '#5d735e'); // natural grey-green lake body
  grad.addColorStop(0.74, '#73856f'); // soft sky-tinted sage edge
  grad.addColorStop(0.90, '#8b8a6d'); // shallow olive-buff shoreline tint
  grad.addColorStop(1.0, '#968362');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Broad calm sky reflection sheen shifted slightly north-west
  const skySheen = ctx.createRadialGradient(size * 0.38, size * 0.36, 12, size * 0.42, size * 0.40, size * 0.42);
  skySheen.addColorStop(0, 'rgba(202, 212, 198, 0.34)');
  skySheen.addColorStop(0.55, 'rgba(154, 172, 152, 0.16)');
  skySheen.addColorStop(1, 'rgba(92, 114, 94, 0)');
  ctx.fillStyle = skySheen;
  ctx.fillRect(0, 0, size, size);

  // Warm faint reflection from the exposed buff earthen north-east bank
  const bankReflect = ctx.createRadialGradient(size * 0.72, size * 0.28, 10, size * 0.68, size * 0.32, size * 0.28);
  bankReflect.addColorStop(0, 'rgba(176, 148, 110, 0.22)');
  bankReflect.addColorStop(1, 'rgba(120, 128, 102, 0)');
  ctx.fillStyle = bankReflect;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic algae/duckweed feathered edge near east shallows
  ctx.save();
  for (let i = 0; i < 85; i++) {
    const t = i / 84;
    const py = size * (0.20 + t * 0.62);
    const bulge = Math.sin(t * Math.PI);
    const px = size * (0.76 + (rng() - 0.42) * 0.10 - bulge * 0.04);
    const rx = 10 + rng() * 24 * (0.45 + bulge * 0.5);
    const ry = 8 + rng() * 20;
    ctx.fillStyle =
      rng() > 0.48 ? 'rgba(98, 126, 82, 0.26)' : 'rgba(124, 142, 96, 0.20)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Gentle wind-brushed horizontal surface streaks
  for (let i = 0; i < 85; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 16 + rng() * 48;
    ctx.strokeStyle =
      rng() > 0.5 ? 'rgba(210, 220, 206, 0.12)' : 'rgba(54, 68, 54, 0.12)';
    ctx.lineWidth = 1 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Subtle looping water ripple / sheen overlay texture. */
function createShimmerTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rng = makeRng(7741);

  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 160; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 10 + rng() * 24;
    const ry = 2.4 + rng() * 4.8;
    ctx.strokeStyle =
      rng() > 0.42 ? 'rgba(196, 214, 194, 0.22)' : 'rgba(232, 238, 226, 0.18)';
    ctx.lineWidth = 1.1 + rng() * 1.0;
    // Tile-wrap across boundaries so UV scrolling is seamless
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.ellipse(x + ox, y + oy, rx, ry, -0.18 + (rng() - 0.5) * 0.12, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Exposed buff/ochre sloping earth embankment texture matching
 * shkDrone9.5.png & shkDrone13.5.png: damp warm mud waterline (v=0),
 * dry compacted buff clay/sand slope with rills (v=0.32..0.80), and
 * patchy olive grass tufts along upper rim edge (v=0.80..1.0).
 */
function createSlopedBankTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const [c, ctx] = makeCanvas(w, h);
  const rng = makeRng(31477);

  // Canvas y=0 corresponds to UV v=1 (top rim); y=h corresponds to v=0 (submerged toe)
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#b59e7a');  // upper buff earth rim
  g.addColorStop(0.24, '#cfb388'); // sunlit dry buff clay
  g.addColorStop(0.56, '#c29e73'); // compacted ochre earth slope
  g.addColorStop(0.76, '#8f7250'); // damp shoreline mud transition
  g.addColorStop(1.0, '#5e4f3b');  // submerged wet silt
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal strata / excavation terrace streaks matching drone slope
  for (let i = 0; i < 110; i++) {
    const py = rng() * h * 0.85;
    const len = 35 + rng() * 110;
    const px = rng() * w;
    ctx.fillStyle =
      rng() > 0.48 ? 'rgba(232, 212, 178, 0.22)' : 'rgba(130, 98, 66, 0.20)';
    for (const ox of [-w, 0, w]) {
      ctx.fillRect(px + ox, py, len, 2 + rng() * 5);
    }
  }

  // Fine compacted earth speckles and pebbles
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle =
      rng() > 0.52 ? 'rgba(238, 224, 198, 0.16)' : 'rgba(92, 68, 44, 0.20)';
    const s = 1 + rng() * 2.5;
    ctx.fillRect(rng() * w, rng() * h, s, s * (0.6 + rng() * 0.8));
  }

  // Sparse patchy muted olive grass/weed tufts along the upper half near masonry wall
  for (let i = 0; i < 145; i++) {
    const gx = rng() * w;
    const gy = rng() * h * 0.34;
    const rx = 6 + rng() * 18;
    const ry = 4 + rng() * 10;
    ctx.fillStyle =
      rng() > 0.4 ? 'rgba(104, 118, 74, 0.46)' : 'rgba(128, 134, 86, 0.34)';
    for (const ox of [-w, 0, w]) {
      ctx.beginPath();
      ctx.ellipse(gx + ox, gy, rx, ry, (rng() - 0.5) * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(7, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Matte pale poured-cement texture for the lower retaining wall.
 * Restrained weathering with subtle formwork mottling, fine mineral grain,
 * and faint damp splash along the base — no brick/masonry courses.
 */
function createWallTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const rng = makeRng(1192);
  ctx.fillStyle = '#d3d0c8';
  ctx.fillRect(0, 0, 512, 256);

  // Soft tonal clouds typical of matte poured cement
  for (let i = 0; i < 90; i++) {
    const x = rng() * 512;
    const y = rng() * 256;
    const rx = 24 + rng() * 68;
    const ry = 16 + rng() * 44;
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(226, 223, 215, 0.14)' : 'rgba(162, 157, 146, 0.12)';
    for (const ox of [-512, 0, 512]) {
      ctx.beginPath();
      ctx.ellipse(x + ox, y, rx, ry, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fine mineral aggregate speckles
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle =
      rng() > 0.48 ? 'rgba(240, 237, 230, 0.14)' : 'rgba(104, 98, 88, 0.11)';
    const s = 1 + rng() * 2.2;
    ctx.fillRect(rng() * 512, rng() * 256, s, s);
  }

  // Faint weathering & damp earth splash near base
  const g = ctx.createLinearGradient(0, 155, 0, 256);
  g.addColorStop(0, 'rgba(92, 86, 74, 0)');
  g.addColorStop(1, 'rgba(84, 78, 66, 0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 155, 512, 101);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Seamless matte pale poured-cement texture for the continuous perimeter
 * boundary wall (arc-length U, vertical V=0 at base .. V=1 below coping).
 * Features restrained mottling, a subtle formwork lift line, faint tie-rod
 * dimples, soft rainwater drip streaks, and mild base weathering.
 */
function createCementWallTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const [c, ctx] = makeCanvas(w, h);
  const rng = makeRng(49207);

  ctx.fillStyle = '#d6d3cb';
  ctx.fillRect(0, 0, w, h);

  // Broad subtle troweling / curing tone variation (wrapped horizontally)
  for (let i = 0; i < 110; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const rx = 28 + rng() * 76;
    const ry = 18 + rng() * 54;
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(232, 229, 221, 0.14)' : 'rgba(168, 163, 152, 0.12)';
    for (const ox of [-w, 0, w]) {
      ctx.beginPath();
      ctx.ellipse(x + ox, y, rx, ry, (rng() - 0.5) * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Restrained horizontal poured-formwork lift seam
  const liftY = h * 0.50;
  ctx.fillStyle = 'rgba(128, 123, 112, 0.16)';
  ctx.fillRect(0, liftY, w, 2);
  ctx.fillStyle = 'rgba(236, 234, 228, 0.18)';
  ctx.fillRect(0, liftY + 2, w, 1.5);

  // Subtle formwork tie-hole dimples spaced evenly across the panel
  for (const tx of [64, 192, 320, 448]) {
    for (const ty of [h * 0.28, h * 0.72]) {
      ctx.fillStyle = 'rgba(116, 110, 99, 0.20)';
      ctx.beginPath();
      ctx.arc(tx, ty, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(236, 233, 226, 0.16)';
      ctx.beginPath();
      ctx.arc(tx, ty + 1.4, 2.6, 0, Math.PI);
      ctx.fill();
    }
  }

  // Restrained rainwater drip streaks descending softly from under the coping
  for (let i = 0; i < 42; i++) {
    const sx = rng() * w;
    const sw = 2 + rng() * 6;
    const sh = 24 + rng() * 120;
    const alpha = 0.04 + rng() * 0.08;
    const dg = ctx.createLinearGradient(0, 0, 0, sh);
    dg.addColorStop(0, `rgba(104, 100, 90, ${alpha})`);
    dg.addColorStop(1, 'rgba(104, 100, 90, 0)');
    ctx.fillStyle = dg;
    for (const ox of [-w, 0, w]) {
      ctx.fillRect(sx + ox, 0, sw, sh);
    }
  }

  // Fine matte sand/aggregate texture
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(242, 240, 234, 0.12)' : 'rgba(98, 94, 84, 0.11)';
    const s = 1 + rng() * 1.9;
    ctx.fillRect(rng() * w, rng() * h, s, s);
  }

  // Subtle shadow directly beneath overhanging coping (canvas y=0 is UV v=1)
  const topShadow = ctx.createLinearGradient(0, 0, 0, 28);
  topShadow.addColorStop(0, 'rgba(86, 82, 72, 0.22)');
  topShadow.addColorStop(1, 'rgba(86, 82, 72, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, w, 28);

  // Restrained damp/dust splash weathering near base (canvas y=h is UV v=0)
  const baseGrad = ctx.createLinearGradient(0, h - 68, 0, h);
  baseGrad.addColorStop(0, 'rgba(94, 88, 74, 0)');
  baseGrad.addColorStop(1, 'rgba(86, 80, 66, 0.28)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, h - 68, w, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Slightly lighter weathered pale cement texture for the wall coping cap
 * and precast post caps.
 */
function createCopingTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const [c, ctx] = makeCanvas(w, h);
  const rng = makeRng(83104);

  ctx.fillStyle = '#dddad2';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 65; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const rx = 16 + rng() * 44;
    const ry = 10 + rng() * 28;
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(240, 238, 232, 0.14)' : 'rgba(156, 150, 138, 0.12)';
    for (const ox of [-w, 0, w]) {
      ctx.beginPath();
      ctx.ellipse(x + ox, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < 950; i++) {
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(244, 242, 236, 0.14)' : 'rgba(104, 98, 88, 0.10)';
    const s = 1 + rng() * 1.8;
    ctx.fillRect(rng() * w, rng() * h, s, s);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-contrast weatherproof bilingual enamel sign texture:
 * 'बिना अनुमति प्रवेश वर्जित' / 'ENTRY BY PERMISSION ONLY'
 */
function createPermissionSignTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 440;
  const [c, ctx] = makeCanvas(w, h);

  // Weatherproof enamel warm ivory background
  ctx.fillStyle = '#faf7ee';
  ctx.fillRect(0, 0, w, h);

  // Very subtle protective sheen gradient
  const sheen = ctx.createLinearGradient(0, 0, 0, h);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.0)');
  sheen.addColorStop(1, 'rgba(218, 212, 198, 0.25)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Crisp crimson outer frame border
  ctx.strokeStyle = '#a81818';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, w - 22, h - 22);

  // Thin dark steel inner trim rule
  ctx.strokeStyle = '#1b222a';
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  // Top crimson warning header strip
  ctx.fillStyle = '#a81818';
  ctx.fillRect(32, 32, w - 64, 78);

  // Left & right high-contrast no-entry circle-slash glyphs in header
  const drawNoEntry = (cx: number, cy: number, r: number): void => {
    ctx.save();
    ctx.fillStyle = '#faf7ee';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a81818';
    ctx.fillRect(cx - r * 0.62, cy - r * 0.20, r * 1.24, r * 0.40);
    ctx.restore();
  };
  drawNoEntry(84, 71, 24);
  drawNoEntry(w - 84, 71, 24);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Header label
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Noto Sans Devanagari", "Kohinoor Devanagari", "Devanagari Sangam MN", "Space Grotesk", system-ui, sans-serif';
  ctx.fillText('वर्जित क्षेत्र  •  RESTRICTED AREA', w * 0.5, 72);

  // Primary bold Hindi headline
  ctx.fillStyle = '#8f1111';
  ctx.font = '800 72px "Noto Sans Devanagari", "Kohinoor Devanagari", "Devanagari Sangam MN", system-ui, sans-serif';
  ctx.fillText('बिना अनुमति प्रवेश वर्जित', w * 0.5, 194);

  // Crisp divider line
  ctx.fillStyle = '#1e252c';
  ctx.fillRect(92, 260, w - 184, 6);

  // Secondary bold English headline
  ctx.fillStyle = '#121820';
  ctx.font = '800 54px "Space Grotesk", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('ENTRY BY PERMISSION ONLY', w * 0.5, 326);

  // Subtle bottom credit strip
  ctx.fillStyle = '#4a525a';
  ctx.font = '700 22px "IBM Plex Mono", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('GEC SHEIKHPURA  •  CAMPUS LAKE', w * 0.5, 384);

  // Corner mounting rivet dots
  const rivets: Array<[number, number]> = [
    [48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48],
  ];
  for (const [rx, ry] of rivets) {
    ctx.fillStyle = '#2a3138';
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#737d87';
    ctx.beginPath();
    ctx.arc(rx - 1.5, ry - 1.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Creates an extruded ring geometry following an organic pond contour. */
function createPerimeterRing(
  innerPts: THREE.Vector2[],
  outerPts: THREE.Vector2[],
  bottomY: number,
  topY: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape(outerPts.map((p) => new THREE.Vector2(p.x, -p.y)));
  const hole = new THREE.Path(innerPts.map((p) => new THREE.Vector2(p.x, -p.y)));
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: topY - bottomY,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bottomY, 0);
  geo.computeVertexNormals();
  return geo;
}

/** Assigns planar XZ UVs covering the pond bounding area [0..1] for seamless bathymetric maps. */
function applyPlanarUVs(geo: THREE.BufferGeometry, halfW: number, halfD: number): void {
  const pos = geo.attributes['position'] as THREE.BufferAttribute;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uvs[i * 2] = (x + halfW) / (halfW * 2);
    uvs[i * 2 + 1] = (z + halfD) / (halfD * 2);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

function buildShapeMeshGeo(pts: THREE.Vector2[], y: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, -p.y)));
  const geo = new THREE.ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, y, 0);
  applyPlanarUVs(geo, 10.2, 9.6);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a notched circular lotus pad geometry. */
function createLotusPadGeometry(radius: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const segs = 16;
  const notch = 0.24;
  for (let i = 0; i <= segs; i++) {
    const a = notch + (i / segs) * (Math.PI * 2 - notch * 2);
    shape.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
  }
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** Normalizes buffer geometry attributes so mergeGeometries succeeds cleanly. */
function normalizeGeo(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g.clone();
  if (!out.attributes['normal']) out.computeVertexNormals();
  if (!out.attributes['uv']) {
    const n = (out.attributes['position'] as THREE.BufferAttribute).count;
    out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  for (const k of Object.keys(out.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') out.deleteAttribute(k);
  }
  g.dispose();
  return out;
}

/**
 * Builds the contoured exposed buff sloping earth bank rising from the
 * pond floor (y=0.155) through the waterline (y=0.28) up to meet the inside
 * face of the pale masonry enclosure wall (y=0.50).
 */
function buildSlopedEarthBank(innerPts: THREE.Vector2[]): THREE.BufferGeometry {
  const n = innerPts.length;
  const rings = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const p = innerPts[idx]!;
    const a = Math.atan2(p.y, p.x);
    const wScale = getWaterlineScale(p);
    // Keep SW stair notch slightly steeper/deeper so existing stone steps emerge cleanly
    const inStairNotch = idx >= 43 && idx <= 48;
    const stairDip = inStairNotch ? Math.max(0, 1 - Math.abs(idx - 45.5) / 2.6) * 0.11 : 0;
    const micro = 0.014 * Math.sin(a * 9.0 + 0.4) + 0.008 * Math.cos(a * 13.0 - 0.7);

    const ringSpecs: Array<[number, number, number]> = [
      [wScale * 0.89, FLOOR_Y - 0.005, 0.0],                                   // submerged toe
      [wScale * 1.00, WATER_Y - 0.006 - stairDip * 0.45, 0.28],                // damp shoreline
      [THREE.MathUtils.lerp(wScale, 1.015, 0.56), 0.39 + micro - stairDip, 0.66], // exposed buff mid-slope
      [1.015, 0.50 + micro * 0.6 - stairDip * 0.35, 1.0],                      // upper rim meeting wall
    ];

    const u = i / n;
    for (let r = 0; r < rings; r++) {
      const [sc, ry, v] = ringSpecs[r]!;
      positions.push(p.x * sc, ry, p.y * sc);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < n; i++) {
    const base0 = i * rings;
    const base1 = (i + 1) * rings;
    for (let r = 0; r < rings - 1; r++) {
      const a = base0 + r;
      const b = base0 + r + 1;
      const c = base1 + r;
      const d = base1 + r + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Appends an oriented rectangular box spanning between two XZ points at Y center. */
function addSegmentBox(
  target: THREE.BufferGeometry[],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  yCenter: number,
  height: number,
  thickness: number,
  extend = 0,
): void {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) return;
  const g = new THREE.BoxGeometry(len + extend, height, thickness);
  g.rotateY(-Math.atan2(dz, dx));
  g.translate((x0 + x1) * 0.5, yCenter, (z0 + z1) * 0.5);
  target.push(normalizeGeo(g));
}

/**
 * Sweeps a closed cross-section profile `[outOffset, y, v]` smoothly along an
 * open contour arc, producing a continuous, seam-free poured-cement wall or
 * coping geometry with outward-facing hard-edged quads and arc-length UVs.
 */
function buildContinuousProfileArc(
  pts: THREE.Vector2[],
  profile: Array<[number, number, number]>,
  uScale: number,
): THREE.BufferGeometry {
  const count = pts.length;
  const normals: THREE.Vector2[] = [];
  const cumLen: number[] = [0];

  for (let i = 0; i < count; i++) {
    const prev = pts[Math.max(0, i - 1)]!;
    const curr = pts[i]!;
    const next = pts[Math.min(count - 1, i + 1)]!;
    if (i > 0) cumLen.push(cumLen[i - 1]! + curr.distanceTo(prev));

    const tx = next.x - prev.x;
    const tz = next.y - prev.y;
    const tl = Math.hypot(tx, tz) || 1;
    let nx = -tz / tl;
    let nz = tx / tl;
    // Ensure normal points outward away from pond origin (0, 0)
    if (nx * curr.x + nz * curr.y < 0) {
      nx = -nx;
      nz = -nz;
    }
    normals.push(new THREE.Vector2(nx, nz));
  }

  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    ax: number, ay: number, az: number, au: number, av: number,
    bx: number, by: number, bz: number, bu: number, bv: number,
    cx: number, cy: number, cz: number, cu: number, cv: number,
    expNx: number, expNy: number, expNz: number,
  ): void => {
    const abx = bx - ax; const aby = by - ay; const abz = bz - az;
    const acx = cx - ax; const acy = cy - ay; const acz = cz - az;
    const fnx = aby * acz - abz * acy;
    const fny = abz * acx - abx * acz;
    const fnz = abx * acy - aby * acx;
    if (fnx * expNx + fny * expNy + fnz * expNz >= 0) {
      positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      uvs.push(au, av, bu, bv, cu, cv);
    } else {
      positions.push(ax, ay, az, cx, cy, cz, bx, by, bz);
      uvs.push(au, av, cu, cv, bu, bv);
    }
  };

  // Centroid of profile for reliable outward normal checks
  let pOffC = 0;
  let pYC = 0;
  for (const [po, py] of profile) {
    pOffC += po;
    pYC += py;
  }
  pOffC /= profile.length;
  pYC /= profile.length;

  const P = profile.length;
  for (let i = 0; i < count - 1; i++) {
    const p0 = pts[i]!;
    const p1 = pts[i + 1]!;
    const n0 = normals[i]!;
    const n1 = normals[i + 1]!;
    const u0 = cumLen[i]! / uScale;
    const u1 = cumLen[i + 1]! / uScale;
    const segN = new THREE.Vector2(n0.x + n1.x, n0.y + n1.y).normalize();

    for (let j = 0; j < P; j++) {
      const [oA, yA, vA] = profile[j]!;
      const [oB, yB, vB] = profile[(j + 1) % P]!;

      const a0x = p0.x + n0.x * oA; const a0z = p0.y + n0.y * oA;
      const b0x = p0.x + n0.x * oB; const b0z = p0.y + n0.y * oB;
      const a1x = p1.x + n1.x * oA; const a1z = p1.y + n1.y * oA;
      const b1x = p1.x + n1.x * oB; const b1z = p1.y + n1.y * oB;

      // Midpoint relative to profile centroid determines outward side direction
      const midOff = (oA + oB) * 0.5 - pOffC;
      const midY = (yA + yB) * 0.5 - pYC;
      const doOut = oB - oA;
      const dyOut = yB - yA;
      // Tangent along profile in (outOffset, y) -> perpendiculars
      let expOut = dyOut;
      let expY = -doOut;
      if (expOut * midOff + expY * midY < 0) {
        expOut = -expOut;
        expY = -expY;
      }
      const expNx = segN.x * expOut;
      const expNy = expY;
      const expNz = segN.y * expOut;

      pushTri(a0x, yA, a0z, u0, vA, a1x, yA, a1z, u1, vA, b1x, yB, b1z, u1, vB, expNx, expNy, expNz);
      pushTri(a0x, yA, a0z, u0, vA, b1x, yB, b1z, u1, vB, b0x, yB, b0z, u0, vB, expNx, expNy, expNz);
    }
  }

  // Cap both ends cleanly (buried inside the two concrete gate piers)
  const capEnd = (idx: number, dirSign: number): void => {
    const p = pts[idx]!;
    const n = normals[idx]!;
    const prev = pts[Math.max(0, idx - 1)]!;
    const next = pts[Math.min(count - 1, idx + 1)]!;
    const tx = (next.x - prev.x) * dirSign;
    const tz = (next.y - prev.y) * dirSign;
    const cx = p.x + n.x * pOffC;
    const cy = pYC;
    const cz = p.y + n.y * pOffC;
    for (let j = 0; j < P; j++) {
      const [oA, yA] = profile[j]!;
      const [oB, yB] = profile[(j + 1) % P]!;
      pushTri(
        cx, cy, cz, 0.5, 0.5,
        p.x + n.x * oA, yA, p.y + n.y * oA, 0.5 + oA, 0.5,
        p.x + n.x * oB, yB, p.y + n.y * oB, 0.5 + oB, 0.5,
        tx, 0, tz,
      );
    }
  };
  capEnd(0, -1);
  capEnd(count - 1, 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Appends a poured-concrete post (plinth + shaft + collar + chamfered cap). */
function addConcretePost(
  target: THREE.BufferGeometry[],
  x: number,
  z: number,
  yaw: number,
  baseY: number,
  shaftW: number,
  shaftH: number,
  plinthH: number,
  capH: number,
): void {
  const place = (g: THREE.BufferGeometry, cy: number): void => {
    g.rotateY(yaw);
    g.translate(x, cy, z);
    target.push(normalizeGeo(g));
  };

  const plinthW = shaftW + 0.08;
  place(new THREE.BoxGeometry(plinthW, plinthH, plinthW), baseY + plinthH * 0.5);

  const shaftY = baseY + plinthH;
  place(new THREE.BoxGeometry(shaftW, shaftH, shaftW), shaftY + shaftH * 0.5);

  const collarH = 0.042;
  const collarY = shaftY + shaftH;
  const collarW = shaftW + 0.05;
  place(new THREE.BoxGeometry(collarW, collarH, collarW), collarY + collarH * 0.5);

  const capY = collarY + collarH;
  const capBaseW = shaftW + 0.10;
  const capSlabH = capH * 0.45;
  place(new THREE.BoxGeometry(capBaseW, capSlabH, capBaseW), capY + capSlabH * 0.5);

  const pyrH = capH * 0.55;
  const pyr = new THREE.CylinderGeometry(capBaseW * 0.24, capBaseW * 0.70, pyrH, 4);
  pyr.rotateY(Math.PI * 0.25);
  place(pyr, capY + capSlabH + pyrH * 0.5);
}

/** Appends a vertical steel picket with subtle pointed spear finial. */
function addPicket(
  target: THREE.BufferGeometry[],
  x: number,
  z: number,
  yaw: number,
  bottomY: number,
  topY: number,
  thickness: number,
  finialH: number,
): void {
  const shaftH = Math.max(0.05, topY - bottomY);
  const bar = new THREE.BoxGeometry(thickness, shaftH, thickness);
  bar.rotateY(yaw);
  bar.translate(x, bottomY + shaftH * 0.5, z);
  target.push(normalizeGeo(bar));

  if (finialH > 0.005) {
    const tip = new THREE.ConeGeometry(thickness * 0.85, finialH, 4);
    tip.rotateY(yaw + Math.PI * 0.25);
    tip.translate(x, topY + finialH * 0.5, z);
    target.push(normalizeGeo(tip));
  }
}

/**
 * Builds the GEC Sheikhpura campus pond (23 x 22) matching drone references
 * shkDrone9.5.png & shkDrone13.5.png: muted olive-green reflective water,
 * partly exposed buff sloping earthen banks, continuous matte pale
 * poured-cement boundary wall with coping and 24 concrete posts (no metal
 * railing along wall), locked double-leaf gate across the SW stair landing
 * with interlocking chain and brass padlock, and a high-contrast bilingual
 * sign facing camera az -46.
 */
export function buildPond(parent: THREE.Group): (time: number) => void {
  const root = new THREE.Group();
  root.name = 'gec-campus-pond';
  root.userData = {
    hasBoundary: true,
    gateLocked: true,
    gateCanOpen: false,
    blocksPassage: true,
  };
  parent.add(root);

  const bedTex = createBedTexture();
  const waterTex = createWaterSurfaceTexture();
  const shimmerTex = createShimmerTexture();
  const slopedBankTex = createSlopedBankTexture();
  const wallTex = createWallTexture();
  const cementTex = createCementWallTexture();
  const copingTex = createCopingTexture();
  const signTex = createPermissionSignTexture();

  const innerPts = buildPondContour(1.0, 1.0);
  const wallOuterPts = buildPondContour(1.08, 1.08);
  const apronOuterPts = buildPondContour(1.155, 1.145);
  const railPts = buildPondContour(1.048, 1.048);
  const waterPts = buildPondContour(1.01, 1.01);

  // Materials (polygonOffset strictly beats collegeGround's lawn offset -1 at overview distances)
  const bedMat = new THREE.MeshStandardMaterial({
    map: bedTex,
    roughness: 0.94,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    color: 0xffffff,
    emissive: 0x263428,
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.90,
    roughness: 0.11,
    metalness: 0.34,
    envMapIntensity: 1.35,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const shimmerMat = new THREE.MeshStandardMaterial({
    map: shimmerTex,
    color: 0xdce6d6,
    emissive: 0x62745e,
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.22,
    roughness: 0.10,
    metalness: 0.20,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  const slopeBankMat = new THREE.MeshStandardMaterial({
    map: slopedBankTex,
    roughness: 0.95,
    metalness: 0.01,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.94,
    metalness: 0.0,
  });
  const cementMat = new THREE.MeshStandardMaterial({
    map: cementTex,
    roughness: 0.95,
    metalness: 0.0,
  });
  const copingMat = new THREE.MeshStandardMaterial({
    map: copingTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const bankMat = new THREE.MeshStandardMaterial({
    color: 0xb5a182,
    roughness: 0.93,
    metalness: 0.01,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1f252c,
    roughness: 0.40,
    metalness: 0.68,
  });
  const chainMat = new THREE.MeshStandardMaterial({
    color: 0x565d66,
    roughness: 0.42,
    metalness: 0.82,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc89d3c,
    roughness: 0.32,
    metalness: 0.80,
  });
  const shackleMat = new THREE.MeshStandardMaterial({
    color: 0xb6bec7,
    roughness: 0.26,
    metalness: 0.88,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.26,
    metalness: 0.08,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x82796a,
    roughness: 0.93,
    metalness: 0.02,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x426f3c,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const lotusPetalMat = new THREE.MeshStandardMaterial({
    color: 0xe69eb1,
    emissive: 0x5c2434,
    emissiveIntensity: 0.10,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const lotusCenterMat = new THREE.MeshStandardMaterial({
    color: 0xf2c84d,
    roughness: 0.62,
  });
  const reedMat = new THREE.MeshStandardMaterial({
    color: 0x5c6e3d,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });

  // 1. Solid organic pond floor bed (y = 0.16)
  const floorGeo = buildShapeMeshGeo(buildPondContour(1.02, 1.02), FLOOR_Y);
  const floorMesh = new THREE.Mesh(floorGeo, bedMat);
  floorMesh.name = 'pond-solid-floor';
  floorMesh.receiveShadow = true;
  floorMesh.castShadow = false;
  floorMesh.renderOrder = 1;
  root.add(floorMesh);

  // 2. Calm muted olive-green reflective water surface (y = 0.28)
  const waterGeo = buildShapeMeshGeo(waterPts, WATER_Y);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.name = 'pond-water';
  waterMesh.receiveShadow = true;
  waterMesh.castShadow = false;
  waterMesh.renderOrder = 2;
  root.add(waterMesh);

  // 3. Subtle scrolling ripple sheen plane (y = 0.286)
  const shimmerGeo = buildShapeMeshGeo(waterPts, WATER_Y + 0.006);
  const shimmerMesh = new THREE.Mesh(shimmerGeo, shimmerMat);
  shimmerMesh.name = 'pond-shimmer';
  shimmerMesh.receiveShadow = false;
  shimmerMesh.castShadow = false;
  shimmerMesh.renderOrder = 3;
  root.add(shimmerMesh);

  // 4. Outer subtle sandy earth apron skirt blending pond into campus terrain (within 23x22)
  const apronGeo = createPerimeterRing(innerPts, apronOuterPts, 0.005, 0.12);
  const apronMesh = new THREE.Mesh(apronGeo, bankMat);
  apronMesh.name = 'pond-earth-apron';
  apronMesh.receiveShadow = true;
  apronMesh.castShadow = true;
  root.add(apronMesh);

  // 5. Partly exposed buff sloping earthen embankments inside the pale masonry wall
  const slopedBankGeo = buildSlopedEarthBank(innerPts);
  const slopedBankMesh = new THREE.Mesh(slopedBankGeo, slopeBankMat);
  slopedBankMesh.name = 'pond-sloping-banks';
  slopedBankMesh.receiveShadow = true;
  slopedBankMesh.castShadow = true;
  root.add(slopedBankMesh);

  // 6. Continuous pale masonry retaining wall rising cleanly from ground to y = 0.44
  const wallGeo = createPerimeterRing(innerPts, wallOuterPts, 0.0, 0.44);
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);
  wallMesh.name = 'pond-retaining-wall';
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  root.add(wallMesh);

  // 7. Pale masonry coping rim, SW access stairs & east inlet slab
  const copingGeos: THREE.BufferGeometry[] = [];
  copingGeos.push(
    normalizeGeo(
      createPerimeterRing(
        buildPondContour(0.99, 0.99),
        buildPondContour(1.095, 1.095),
        0.44,
        0.54,
      ),
    ),
  );

  // Stepped stone access ghat stairs descending to waterline on the SW shore
  const stairX = -4.2;
  const stairZ = 8.4;
  for (let i = 0; i < 4; i++) {
    const sy = 0.44 - i * 0.11;
    const g = new THREE.BoxGeometry(2.6, sy + 0.08, 0.44);
    g.translate(stairX, (sy + 0.08) * 0.5, stairZ - i * 0.4);
    copingGeos.push(normalizeGeo(g));
  }
  // Small concrete inlet slab on east bank (proud of waterline)
  const slab = new THREE.BoxGeometry(1.15, 0.36, 3.2);
  slab.translate(8.42, 0.20, 0.8);
  copingGeos.push(normalizeGeo(slab));

  const mergedCoping = mergeGeometries(copingGeos, false);
  for (const g of copingGeos) g.dispose();
  if (mergedCoping) {
    const copingMesh = new THREE.Mesh(mergedCoping, copingMat);
    copingMesh.name = 'pond-coping-and-stairs';
    copingMesh.castShadow = true;
    copingMesh.receiveShadow = true;
    root.add(copingMesh);
  }

  // 8. Continuous contour-following matte pale poured-cement boundary wall,
  //    weathered coping cap, and 24 concrete posts (zero metal along wall).
  //    Post indices every 3rd contour vertex around 72-point loop.
  //    Gate spans cleanly across the existing SW stair landing: pier 44 (east) to pier 47 (west).
  const GATE_E_IDX = 44;
  const GATE_W_IDX = 47;
  const N = railPts.length;
  const pierSet = new Set<number>();
  for (let i = 2; i < N; i += 3) pierSet.add(i);

  const pierGeos: THREE.BufferGeometry[] = [];
  const signPostGeos: THREE.BufferGeometry[] = [];
  const gateGeos: THREE.BufferGeometry[] = [];

  for (const idx of pierSet) {
    const p = railPts[idx]!;
    const prev = railPts[(idx - 1 + N) % N]!;
    const next = railPts[(idx + 1) % N]!;
    const yaw = -Math.atan2(next.y - prev.y, next.x - prev.x);
    const isGatePier = idx === GATE_E_IDX || idx === GATE_W_IDX;
    if (isGatePier) {
      addConcretePost(pierGeos, p.x, p.y, yaw, 0.44, 0.44, 1.18, 0.18, 0.12);
    } else {
      // Concrete post rising modestly above coping while keeping pond water clearly visible
      addConcretePost(pierGeos, p.x, p.y, yaw, 0.46, 0.36, 0.56, 0.16, 0.10);
    }
  }

  // Ordered open arc running continuously around the entire perimeter from GATE_W_IDX to GATE_E_IDX
  const wallArcPts: THREE.Vector2[] = [];
  for (let step = 0; step <= N - (GATE_W_IDX - GATE_E_IDX); step++) {
    wallArcPts.push(railPts[(GATE_W_IDX + step) % N]!);
  }

  // Continuous solid poured-cement wall body (y = 0.50 .. 1.06, base flare 0.29m, shaft 0.24m)
  const parapetProfile: Array<[number, number, number]> = [
    [-0.145, 0.50, 0.00],
    [-0.145, 0.61, 0.19],
    [-0.120, 0.635, 0.24],
    [-0.120, 1.06, 1.00],
    [0.120, 1.06, 1.00],
    [0.120, 0.635, 0.24],
    [0.145, 0.61, 0.19],
    [0.145, 0.50, 0.00],
  ];
  const parapetGeo = buildContinuousProfileArc(wallArcPts, parapetProfile, 3.8);
  const parapetMesh = new THREE.Mesh(parapetGeo, cementMat);
  parapetMesh.name = 'pond-cement-boundary-wall';
  parapetMesh.castShadow = true;
  parapetMesh.receiveShadow = true;
  root.add(parapetMesh);

  // Continuous overhanging beveled poured-cement coping (y = 1.055 .. 1.158)
  const copingProfile: Array<[number, number, number]> = [
    [-0.165, 1.055, 0.00],
    [-0.165, 1.125, 0.30],
    [-0.125, 1.158, 0.45],
    [0.125, 1.158, 0.55],
    [0.165, 1.125, 0.70],
    [0.165, 1.055, 1.00],
  ];
  const wallCopingGeo = buildContinuousProfileArc(wallArcPts, copingProfile, 2.8);
  const wallCopingMesh = new THREE.Mesh(wallCopingGeo, copingMat);
  wallCopingMesh.name = 'pond-cement-coping';
  wallCopingMesh.castShadow = true;
  wallCopingMesh.receiveShadow = true;
  root.add(wallCopingMesh);

  // 9. Closed locked double-leaf gate spanning SW stair landing (GATE_E_IDX -> GATE_W_IDX)
  const gEast = railPts[GATE_E_IDX]!;
  const gWest = railPts[GATE_W_IDX]!;
  const gateMidX = (gEast.x + gWest.x) * 0.5;
  const gateMidZ = (gEast.y + gWest.y) * 0.5;
  const gateVecX = gWest.x - gEast.x;
  const gateVecZ = gWest.y - gEast.y;
  const gateCenterDist = Math.hypot(gateVecX, gateVecZ);
  const gTx = gateVecX / gateCenterDist; // unit tangent east -> west
  const gTz = gateVecZ / gateCenterDist;
  // Outward normal pointing SW away from pond center
  const gNx = gTz;
  const gNz = -gTx;
  const gateYaw = -Math.atan2(gTz, gTx);

  // Flush steel threshold strip across stair landing (eliminates bottom gap)
  addSegmentBox(gateGeos, gEast.x, gEast.y, gWest.x, gWest.y, 0.545, 0.055, 0.14, -0.34);

  const halfClear = gateCenterDist * 0.5 - 0.21; // sits snug against 0.44m gate pier inner faces
  const leafGap = 0.016; // tight center meeting seam covered by astragal strip
  const leafW = halfClear - leafGap;
  const gateBotY = 0.59;
  const gateMidY = 1.12;
  const gateTopOuterY = 1.62;
  const gateTopInnerY = 1.78; // gentle arched crown meeting at center

  const gatePt = (s: number, nOff = 0): [number, number] => [
    gateMidX + gTx * s + gNx * nOff,
    gateMidZ + gTz * s + gNz * nOff,
  ];

  // Build both closed leaves symmetrically (side = -1 east leaf, +1 west leaf)
  for (const side of [-1, 1] as const) {
    const outerS = side * halfClear;
    const innerS = side * leafGap;
    const sMin = Math.min(outerS, innerS);
    const sMax = Math.max(outerS, innerS);

    // Outer hinge stile & inner meeting stile
    const [ox, oz] = gatePt(outerS);
    const [ix, iz] = gatePt(innerS);
    const outerH = gateTopOuterY - gateBotY;
    const innerH = gateTopInnerY - gateBotY;
    const oStile = new THREE.BoxGeometry(0.052, outerH, 0.052);
    oStile.rotateY(gateYaw);
    oStile.translate(ox, gateBotY + outerH * 0.5, oz);
    gateGeos.push(normalizeGeo(oStile));

    const iStile = new THREE.BoxGeometry(0.052, innerH, 0.052);
    iStile.rotateY(gateYaw);
    iStile.translate(ix, gateBotY + innerH * 0.5, iz);
    gateGeos.push(normalizeGeo(iStile));

    // Bottom horizontal rail + mid lock rail + sloped upper arch rail
    const [x0, z0] = gatePt(sMin);
    const [x1, z1] = gatePt(sMax);
    addSegmentBox(gateGeos, x0, z0, x1, z1, gateBotY + 0.028, 0.052, 0.050, 0.02);
    addSegmentBox(gateGeos, x0, z0, x1, z1, gateMidY, 0.048, 0.048, 0.02);

    // Angled top arch rail connecting outer height to higher center meeting height
    const topDx = ix - ox;
    const topDz = iz - oz;
    const topLen = Math.hypot(topDx, topDz);
    const topDy = gateTopInnerY - gateTopOuterY;
    const topHyp = Math.hypot(topLen, topDy);
    const topBar = new THREE.BoxGeometry(topHyp + 0.03, 0.050, 0.050);
    topBar.rotateZ(Math.atan2(topDy, topLen));
    topBar.rotateY(-Math.atan2(topDz, topDx));
    topBar.translate((ox + ix) * 0.5, (gateTopOuterY + gateTopInnerY) * 0.5, (oz + iz) * 0.5);
    gateGeos.push(normalizeGeo(topBar));

    // Vertical gate pickets with crisp spear tips
    const pCount = Math.max(5, Math.floor(leafW / 0.125));
    for (let k = 1; k < pCount; k++) {
      const f = k / pCount; // 0 = outer hinge stile, 1 = inner meeting stile
      const ps = THREE.MathUtils.lerp(outerS, innerS, f);
      const [px, pz] = gatePt(ps);
      const pyTop = THREE.MathUtils.lerp(gateTopOuterY, gateTopInnerY, f);
      addPicket(gateGeos, px, pz, gateYaw, gateBotY + 0.03, pyTop + 0.02, 0.024, 0.085);
    }

    // Two heavy welded hinge barrels anchoring outer stile solidly into masonry pier
    for (const hy of [0.80, 1.44]) {
      const [hx, hz] = gatePt(outerS + side * 0.042);
      const hinge = new THREE.CylinderGeometry(0.026, 0.026, 0.11, 8);
      hinge.translate(hx, hy, hz);
      gateGeos.push(normalizeGeo(hinge));
      const strap = new THREE.BoxGeometry(0.095, 0.036, 0.068);
      strap.rotateY(gateYaw);
      strap.translate(hx, hy, hz);
      gateGeos.push(normalizeGeo(strap));
    }
  }

  // Center overlap astragal plate sealing the seam & cane drop-bolt into threshold
  const [ax, az] = gatePt(0, 0.030);
  const astragal = new THREE.BoxGeometry(0.068, gateTopInnerY - gateBotY + 0.04, 0.016);
  astragal.rotateY(gateYaw);
  astragal.translate(ax, (gateBotY + gateTopInnerY) * 0.5, az);
  gateGeos.push(normalizeGeo(astragal));

  const [bx, bz] = gatePt(-0.042, 0.036);
  const dropBolt = new THREE.CylinderGeometry(0.014, 0.014, 0.42, 8);
  dropBolt.translate(bx, 0.74, bz);
  gateGeos.push(normalizeGeo(dropBolt));

  // 10. Interlocking steel lock chain + brass padlock with U-shackle (on SW front face)
  const chainGeos: THREE.BufferGeometry[] = [];
  // Two horizontal figure-8 wrapped chain loops around both center meeting stiles
  const linkOffsets: Array<[number, number, number, number, number, number]> = [
    [-0.085, gateMidY + 0.01, 0.045, 0.0, 0.0, 0.0],
    [-0.052, gateMidY + 0.005, 0.066, 0.3, Math.PI * 0.5, 0.2],
    [-0.018, gateMidY, 0.072, 0.0, 0.0, 0.08],
    [0.018, gateMidY, 0.072, 0.25, Math.PI * 0.5, -0.1],
    [0.052, gateMidY + 0.005, 0.066, 0.0, 0.0, -0.15],
    [0.085, gateMidY + 0.01, 0.045, 0.3, Math.PI * 0.5, 0.0],
    // Rear wrap behind meeting stiles for solid 360° silhouette
    [-0.060, gateMidY + 0.01, -0.052, 0.0, 0.0, 0.0],
    [0.0, gateMidY + 0.01, -0.062, 0.0, Math.PI * 0.5, 0.0],
    [0.060, gateMidY + 0.01, -0.052, 0.0, 0.0, 0.0],
    // Hanging front links descending cleanly to padlock shackle
    [-0.022, gateMidY - 0.042, 0.078, 0.15, 0.2, Math.PI * 0.38],
    [0.022, gateMidY - 0.042, 0.078, 0.15, -0.2, -Math.PI * 0.38],
    [0.0, gateMidY - 0.082, 0.088, 0.0, Math.PI * 0.5, Math.PI * 0.5],
  ];
  for (const [sOff, ly, nOff, rx, ry, rz] of linkOffsets) {
    const [lx, lz] = gatePt(sOff, nOff);
    const link = new THREE.TorusGeometry(0.028, 0.0085, 6, 12);
    link.scale(1.32, 0.85, 1.0);
    link.rotateX(rx);
    link.rotateY(ry + gateYaw);
    link.rotateZ(rz);
    link.translate(lx, ly, lz);
    chainGeos.push(normalizeGeo(link));
  }

  // Padlock body & steel U-shackle positioned on front SW side facing camera
  const [lockX, lockZ] = gatePt(0, 0.095);
  const padlockBodyY = gateMidY - 0.185;
  const bodyGeo = new THREE.BoxGeometry(0.115, 0.132, 0.050);
  bodyGeo.rotateY(gateYaw);
  bodyGeo.translate(lockX, padlockBodyY, lockZ);
  const lockBodyMesh = new THREE.Mesh(bodyGeo, brassMat);
  lockBodyMesh.name = 'pond-padlock-body';
  lockBodyMesh.castShadow = true;
  lockBodyMesh.receiveShadow = true;
  root.add(lockBodyMesh);

  const shackleGeo = new THREE.TorusGeometry(0.036, 0.011, 8, 16, Math.PI);
  shackleGeo.rotateY(gateYaw);
  shackleGeo.translate(lockX, padlockBodyY + 0.072, lockZ);
  const shackleMesh = new THREE.Mesh(shackleGeo, shackleMat);
  shackleMesh.name = 'pond-padlock-shackle';
  shackleMesh.castShadow = true;
  shackleMesh.receiveShadow = true;
  root.add(shackleMesh);

  // Dark keyhole recess accent merged into chain/steel detail
  const [khX, khZ] = gatePt(0, 0.122);
  const keyhole = new THREE.BoxGeometry(0.016, 0.044, 0.008);
  keyhole.rotateY(gateYaw);
  keyhole.translate(khX, padlockBodyY - 0.008, khZ);
  gateGeos.push(normalizeGeo(keyhole));

  // 11. Weatherproof high-contrast bilingual sign facing camera az -46 (el 38)
  //     Positioned cleanly outside coping east of gate with zero clipping or obstruction.
  const SIGN_X = -0.98;
  const SIGN_Z = 10.12;
  const SIGN_Y = 1.56;
  const SIGN_W = 1.92;
  const SIGN_H = 0.82;
  const SIGN_YAW = THREE.MathUtils.degToRad(-46);
  const SIGN_TILT = THREE.MathUtils.degToRad(-14); // tilts face upward toward el 38 camera

  const signGroup = new THREE.Group();
  signGroup.name = 'pond-sign-assembly';
  signGroup.position.set(SIGN_X, SIGN_Y, SIGN_Z);
  signGroup.rotation.order = 'YXZ';
  signGroup.rotation.y = SIGN_YAW;
  signGroup.rotation.x = SIGN_TILT;
  root.add(signGroup);

  // Twin vertical dark-steel posts grounded into concrete footing pads
  const cosS = Math.cos(SIGN_YAW);
  const sinS = Math.sin(SIGN_YAW);
  for (const side of [-1, 1] as const) {
    const localX = side * 0.62;
    const localBackZ = -0.055;
    const wx = SIGN_X + localX * cosS + localBackZ * sinS;
    const wz = SIGN_Z - localX * sinS + localBackZ * cosS;

    // Pale masonry footing pad seated firmly at y = 0
    const pad = new THREE.BoxGeometry(0.22, 0.14, 0.22);
    pad.rotateY(SIGN_YAW);
    pad.translate(wx, 0.07, wz);
    pierGeos.push(normalizeGeo(pad));

    // Painted dark steel post reaching into rear bracket of tilted sign
    const postH = SIGN_Y + 0.22;
    const post = new THREE.BoxGeometry(0.058, postH, 0.058);
    post.rotateY(SIGN_YAW);
    post.translate(wx, postH * 0.5, wz);
    signPostGeos.push(normalizeGeo(post));
  }

  // Painted dark steel perimeter backing box + subtle weather drip hood on sign frame
  const signBack = new THREE.Mesh(
    new THREE.BoxGeometry(SIGN_W + 0.09, SIGN_H + 0.09, 0.056),
    steelMat,
  );
  signBack.name = 'pond-sign-frame';
  signBack.position.z = -0.032;
  signBack.castShadow = true;
  signBack.receiveShadow = true;
  signGroup.add(signBack);

  const signHood = new THREE.Mesh(
    new THREE.BoxGeometry(SIGN_W + 0.14, 0.028, 0.13),
    steelMat,
  );
  signHood.position.set(0, SIGN_H * 0.5 + 0.052, 0.015);
  signHood.castShadow = true;
  signGroup.add(signHood);

  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(SIGN_W, SIGN_H), signMat);
  signFace.name = 'pond-permission-sign';
  signFace.position.z = 0.002;
  signFace.castShadow = false;
  signFace.receiveShadow = true;
  signGroup.add(signFace);

  // Merge concrete posts + sign footing pads (1 draw call)
  const mergedPiers = mergeGeometries(pierGeos, false);
  for (const g of pierGeos) g.dispose();
  if (mergedPiers) {
    const pierMesh = new THREE.Mesh(mergedPiers, cementMat);
    pierMesh.name = 'pond-concrete-posts';
    pierMesh.castShadow = true;
    pierMesh.receiveShadow = true;
    root.add(pierMesh);
  }

  // Merge bilingual sign support posts only (no perimeter metal railing)
  const mergedSignPosts = mergeGeometries(signPostGeos, false);
  for (const g of signPostGeos) g.dispose();
  if (mergedSignPosts) {
    const signPostMesh = new THREE.Mesh(mergedSignPosts, steelMat);
    signPostMesh.name = 'pond-sign-posts';
    signPostMesh.castShadow = true;
    signPostMesh.receiveShadow = true;
    root.add(signPostMesh);
  }

  // Merge closed locked double-leaf gate (1 draw call, permanently closed)
  const mergedGate = mergeGeometries(gateGeos, false);
  for (const g of gateGeos) g.dispose();
  if (mergedGate) {
    const gateMesh = new THREE.Mesh(mergedGate, steelMat);
    gateMesh.name = 'pond-locked-gate';
    gateMesh.userData = {
      locked: true,
      canOpen: false,
      closed: true,
      blocksPassage: true,
    };
    gateMesh.castShadow = true;
    gateMesh.receiveShadow = true;
    root.add(gateMesh);
  }

  // Merge interlocking steel lock chain (1 draw call)
  const mergedChain = mergeGeometries(chainGeos, false);
  for (const g of chainGeos) g.dispose();
  if (mergedChain) {
    const chainMesh = new THREE.Mesh(mergedChain, chainMat);
    chainMesh.name = 'pond-lock-chain';
    chainMesh.castShadow = true;
    chainMesh.receiveShadow = true;
    root.add(chainMesh);
  }

  // 12. Weathered bank boulders tucked naturally along the sloping shoreline
  const rockGeos: THREE.BufferGeometry[] = [];
  const rockSpots: Array<[number, number, number]> = [
    [-7.1, 4.9, 0.56],
    [-7.6, 4.1, 0.38],
    [-6.1, -6.1, 0.48],
    [5.6, -5.8, 0.52],
    [6.3, -5.0, 0.36],
    [6.1, 5.5, 0.46],
    [-2.4, 7.6, 0.34],
  ];
  for (const [rx, rz, rs] of rockSpots) {
    const rg = new THREE.DodecahedronGeometry(rs, 1);
    rg.scale(1.25, 0.58, 0.95);
    rg.rotateY(rx * 1.1 + rz);
    rg.translate(rx, WATER_Y + rs * 0.14, rz);
    rockGeos.push(normalizeGeo(rg));
  }
  const mergedRocks = mergeGeometries(rockGeos, false);
  for (const g of rockGeos) g.dispose();
  if (mergedRocks) {
    const rockMesh = new THREE.Mesh(mergedRocks, rockMat);
    rockMesh.name = 'pond-boulders';
    rockMesh.castShadow = true;
    rockMesh.receiveShadow = true;
    root.add(rockMesh);
  }

  // 13. Floating lotus pads & rose-pink lotus blooms strictly inside the water edge
  const rng = makeRng(44091);
  interface LotusPadSpec {
    x: number;
    z: number;
    scale: number;
    rot: number;
    phase: number;
  }
  const colonies: Array<[number, number, number, number]> = [
    [-4.6, -2.8, 10, 1.9], // north-west cove
    [-4.2, 4.4, 9, 1.8],   // south-west stairs edge
    [4.0, 2.2, 9, 1.8],    // east shallow edge
  ];
  const pads: LotusPadSpec[] = [];
  const blooms: Array<{ x: number; z: number; scale: number; phase: number }> = [];
  for (const [cx, cz, count, spread] of colonies) {
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * spread;
      const px = cx + Math.cos(a) * r;
      const pz = cz + Math.sin(a) * r;
      const ps = 0.72 + rng() * 0.58;
      const phase = rng() * Math.PI * 2;
      pads.push({ x: px, z: pz, scale: ps, rot: rng() * Math.PI * 2, phase });
      if (i < 3) {
        blooms.push({ x: px + 0.08, z: pz - 0.06, scale: 0.8 + rng() * 0.35, phase });
      }
    }
  }

  const padIm = new THREE.InstancedMesh(createLotusPadGeometry(0.46), padMat, pads.length);
  padIm.name = 'pond-lotus-pads';
  padIm.castShadow = false;
  padIm.receiveShadow = true;
  padIm.renderOrder = 4;
  root.add(padIm);

  const petalParts: THREE.BufferGeometry[] = [];
  for (let p = 0; p < 7; p++) {
    const a = (p / 7) * Math.PI * 2;
    const pg = new THREE.ConeGeometry(0.11, 0.28, 4);
    pg.scale(1.0, 1.0, 0.34);
    pg.translate(0, 0.12, 0);
    pg.rotateX(0.68);
    pg.rotateY(a);
    petalParts.push(normalizeGeo(pg));
  }
  const lotusGeo = mergeGeometries(petalParts, false)!;
  for (const g of petalParts) g.dispose();
  const petalIm = new THREE.InstancedMesh(lotusGeo, lotusPetalMat, blooms.length);
  petalIm.name = 'pond-lotus-blooms';
  petalIm.castShadow = false;
  petalIm.receiveShadow = true;
  petalIm.renderOrder = 5;
  root.add(petalIm);

  const centerIm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 7, 5), lotusCenterMat, blooms.length);
  centerIm.name = 'pond-lotus-centers';
  centerIm.castShadow = false;
  centerIm.receiveShadow = false;
  centerIm.renderOrder = 5;
  root.add(centerIm);

  // 14. Sparse shoreline reeds along the buff bank water edge
  const reedCount = 46;
  const reedGeo = new THREE.ConeGeometry(0.036, 0.86, 4);
  reedGeo.scale(1, 1, 0.32);
  reedGeo.translate(0, 0.41, 0);
  const reedIm = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
  reedIm.name = 'pond-bank-reeds';
  reedIm.castShadow = false;
  reedIm.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < reedCount; i++) {
    const cluster = i < 18 ? 0 : i < 34 ? 1 : 2;
    const baseIdx = cluster === 0 ? 52 : cluster === 1 ? 68 : 28;
    const pt = innerPts[(baseIdx + Math.floor((rng() - 0.5) * 6) + innerPts.length) % innerPts.length]!;
    const ws = getWaterlineScale(pt) * 0.99;
    dummy.position.set(pt.x * ws + (rng() - 0.5) * 0.32, WATER_Y - 0.08, pt.y * ws + (rng() - 0.5) * 0.32);
    dummy.rotation.set((rng() - 0.5) * 0.28, rng() * Math.PI * 2, (rng() - 0.5) * 0.28);
    const sc = 0.72 + rng() * 0.72;
    dummy.scale.set(sc, sc * (0.85 + rng() * 0.45), sc);
    dummy.updateMatrix();
    reedIm.setMatrixAt(i, dummy.matrix);
  }
  reedIm.instanceMatrix.needsUpdate = true;
  root.add(reedIm);

  // Zero-allocation animation updater (gate remains permanently locked/closed)
  const _mat = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler();
  const _scl = new THREE.Vector3();

  const animate = (time: number): void => {
    shimmerTex.offset.x = (time * 0.015) % 1;
    shimmerTex.offset.y = (time * 0.009) % 1;
    shimmerMat.opacity = 0.19 + Math.sin(time * 1.05) * 0.04;

    waterMesh.position.y = Math.sin(time * 1.25) * 0.003;
    shimmerMesh.position.y = waterMesh.position.y;

    for (let i = 0; i < pads.length; i++) {
      const p = pads[i]!;
      const bob = Math.sin(time * 1.45 + p.phase) * 0.007;
      _pos.set(
        p.x + Math.sin(time * 0.35 + p.phase) * 0.035,
        WATER_Y + 0.012 + bob,
        p.z + Math.cos(time * 0.3 + p.phase) * 0.035,
      );
      _euler.set(Math.sin(time * 1.0 + p.phase) * 0.025, p.rot + Math.sin(time * 0.28 + p.phase) * 0.07, 0);
      _quat.setFromEuler(_euler);
      _scl.setScalar(p.scale);
      _mat.compose(_pos, _quat, _scl);
      padIm.setMatrixAt(i, _mat);
    }
    padIm.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < blooms.length; i++) {
      const b = blooms[i]!;
      const bob = Math.sin(time * 1.45 + b.phase) * 0.008;
      _pos.set(
        b.x + Math.sin(time * 0.35 + b.phase) * 0.035,
        WATER_Y + 0.02 + bob,
        b.z + Math.cos(time * 0.3 + b.phase) * 0.035,
      );
      _euler.set(0, b.phase, 0);
      _quat.setFromEuler(_euler);
      _scl.setScalar(b.scale);
      _mat.compose(_pos, _quat, _scl);
      petalIm.setMatrixAt(i, _mat);

      _pos.y += 0.065 * b.scale;
      _mat.compose(_pos, _quat, _scl);
      centerIm.setMatrixAt(i, _mat);
    }
    petalIm.instanceMatrix.needsUpdate = true;
    centerIm.instanceMatrix.needsUpdate = true;
  };

  void POND_W;
  void POND_D;

  animate(0);
  return animate;
}
