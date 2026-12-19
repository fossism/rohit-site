import * as THREE from 'three';

export type HostelId = 'boys1' | 'boys2' | 'girls';

export interface HostelTextureSet {
  ivoryConcrete: THREE.CanvasTexture;
  ivoryRoughness: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  terracottaRoughness: THREE.CanvasTexture;
  concreteGrey: THREE.CanvasTexture;
  windowGrille: THREE.CanvasTexture;
  windowEmissive: THREE.CanvasTexture;
  solarPanel: THREE.CanvasTexture;
  courtByHostel: Record<HostelId, THREE.CanvasTexture>;
  signByHostel: Record<HostelId, THREE.CanvasTexture>;
  netTexture: THREE.CanvasTexture;
}

let cachedTextures: HostelTextureSet | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for hostel textures');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  opts: {
    srgb?: boolean;
    repeat?: [number, number];
    wrap?: THREE.Wrapping;
    anisotropy?: number;
  } = {},
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  const wrap = opts.wrap ?? THREE.RepeatWrapping;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  if (opts.repeat) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  tex.anisotropy = opts.anisotropy ?? 4;
  tex.needsUpdate = true;
  return tex;
}

function hash2(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function makePeriodicGrid(periodX: number, periodY: number, seed: number): Float32Array {
  const grid = new Float32Array(periodX * periodY);
  for (let y = 0; y < periodY; y++) {
    for (let x = 0; x < periodX; x++) {
      grid[y * periodX + x] = hash2(x, y, seed);
    }
  }
  return grid;
}

function samplePeriodic(
  grid: Float32Array,
  periodX: number,
  u: number,
  v: number,
  periodY = periodX,
): number {
  const gx = (((u * periodX) % periodX) + periodX) % periodX;
  const gy = (((v * periodY) % periodY) + periodY) % periodY;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = (x0 + 1) % periodX;
  const y1 = (y0 + 1) % periodY;
  const sx = gx - x0;
  const sy = gy - y0;
  const fx = sx * sx * (3 - 2 * sx);
  const fy = sy * sy * (3 - 2 * sy);

  const row0 = y0 * periodX;
  const row1 = y1 * periodX;
  const n00 = grid[row0 + x0]!;
  const n10 = grid[row0 + x1]!;
  const n01 = grid[row1 + x0]!;
  const n11 = grid[row1 + x1]!;

  const nx0 = n00 + (n10 - n00) * fx;
  const nx1 = n01 + (n11 - n01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

interface PlasterOptions {
  baseRgb: [number, number, number];
  warmShift: [number, number, number];
  coolShift: [number, number, number];
  seed: number;
  baseRough: number;
  broadAmp: number;
  mediumAmp: number;
  grainAmp: number;
  streakAmp: number;
  roughMin: number;
  roughMax: number;
}

/**
 * Seamless 512×512 physical Indian institutional stucco / painted lime-plaster.
 * Uses periodic multi-octave noise (no edge seams, no heavy dark blotches) and
 * a paired linear roughness map tuned for dry matte exterior emulsion.
 */
function createPlasterTextures(opts: PlasterOptions): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const rimg = rctx.createImageData(size, size);
  const d = img.data;
  const rd = rimg.data;

  const {
    baseRgb,
    warmShift,
    coolShift,
    seed,
    baseRough,
    broadAmp,
    mediumAmp,
    grainAmp,
    streakAmp,
    roughMin,
    roughMax,
  } = opts;

  const gBroad = makePeriodicGrid(4, 4, seed);
  const gMed = makePeriodicGrid(10, 10, seed + 17);
  const gFine = makePeriodicGrid(24, 24, seed + 31);
  const gMicro = makePeriodicGrid(64, 64, seed + 53);
  const gStreak = makePeriodicGrid(16, 2, seed + 79);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const nBroad = samplePeriodic(gBroad, 4, u, v) - 0.5;
      const nMed = samplePeriodic(gMed, 10, u, v) - 0.5;
      const nFine = samplePeriodic(gFine, 24, u, v) - 0.5;
      const nMicro = samplePeriodic(gMicro, 64, u, v) - 0.5;
      const nStreak = samplePeriodic(gStreak, 16, u, v, 2) - 0.5;
      const nPx = hash2(x, y, seed + 101) - 0.5;

      // Subtle restrained tonal modulation (positive = sun-chalked highlight, negative = soft mineral shade)
      const delta =
        nBroad * broadAmp +
        nMed * mediumAmp +
        nFine * (mediumAmp * 0.55) +
        nMicro * (grainAmp * 0.72) +
        nPx * (grainAmp * 0.65) +
        nStreak * streakAmp;

      // Subtle warm/cool stucco pigment drift
      const shift = delta >= 0 ? warmShift : coolShift;
      const shiftWeight = Math.abs(delta) / Math.max(1, broadAmp + mediumAmp);

      d[idx] = clampByte(baseRgb[0] + delta + shift[0] * shiftWeight);
      d[idx + 1] = clampByte(baseRgb[1] + delta + shift[1] * shiftWeight);
      d[idx + 2] = clampByte(baseRgb[2] + delta + shift[2] * shiftWeight);
      d[idx + 3] = 255;

      // Paired linear roughness: slightly smoother on roller-burnished patches, rougher in pores/grain
      const rNoise = -nBroad * 0.045 - nMed * 0.03 + nMicro * 0.055 + nPx * 0.045;
      const rVal = Math.max(roughMin, Math.min(roughMax, baseRough + rNoise));
      const rv = clampByte(rVal * 255);
      rd[idx] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  rctx.putImageData(rimg, 0, 0);

  // Faint trowel/roller micro-skips wrapped seamlessly across edges for close-up physical plaster character
  for (let i = 0; i < 180; i++) {
    const x = hash2(i, 1, seed + 131) * size;
    const y = hash2(i, 2, seed + 139) * size;
    const len = 10 + hash2(i, 3, seed + 149) * 24;
    const ang = (hash2(i, 4, seed + 157) - 0.5) * 0.5;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    const bright = hash2(i, 5, seed + 163) > 0.45;
    ctx.strokeStyle = bright ? 'rgba(255,252,244,0.038)' : 'rgba(92,82,70,0.028)';
    ctx.lineWidth = 1;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const sx = x + ox;
        const sy = y + oy;
        const ex = sx + dx;
        const ey = sy + dy;
        if (Math.max(sx, ex) < 0 || Math.min(sx, ex) > size || Math.max(sy, ey) < 0 || Math.min(sy, ey) > size) {
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }
  }

  return [
    finalizeTexture(c, { srgb: true, anisotropy: 8 }),
    finalizeTexture(rc, { srgb: false, anisotropy: 8 }),
  ];
}

/**
 * Seamless 512×512 finer weathered grey-taupe concrete terrace screed & plinth texture.
 * High-value carrier so per-mesh vertex colors (`0x9c9589` roof, `0x8e8981` plinth, `0xbcb3a3` apron)
 * read accurately without turning roofs overly dark or striped.
 */
function createConcreteGreyTexture(): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const gBroad = makePeriodicGrid(4, 4, 811);
  const gMed = makePeriodicGrid(10, 10, 823);
  const gFine = makePeriodicGrid(28, 28, 839);
  const gMicro = makePeriodicGrid(96, 96, 853);
  const gEff = makePeriodicGrid(14, 14, 863);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const nBroad = samplePeriodic(gBroad, 4, u, v) - 0.5;
      const nMed = samplePeriodic(gMed, 10, u, v) - 0.5;
      const nFine = samplePeriodic(gFine, 28, u, v) - 0.5;
      const nMicro = samplePeriodic(gMicro, 96, u, v) - 0.5;
      const nEff = samplePeriodic(gEff, 14, u, v);
      const nPx = hash2(x, y, 877) - 0.5;

      // Subtle lime-efflorescence / sun-bleached roof weathering
      const bleach = nEff > 0.66 ? (nEff - 0.66) * 26 : 0;
      const delta = nBroad * 16 + nMed * 12 + nFine * 9 + nMicro * 10 + nPx * 11 + bleach;
      const warmDrift = nBroad * 5 - bleach * 0.1;

      d[idx] = clampByte(221 + delta + warmDrift);
      d[idx + 1] = clampByte(216 + delta + warmDrift * 0.5);
      d[idx + 2] = clampByte(207 + delta - warmDrift * 0.4);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle broken expansion joints for large roof terraces (soft, never harsh horizontal stripes)
  ctx.lineWidth = 1;
  for (const pos of [0, 256]) {
    for (let t = 0; t < size; t += 4) {
      const alpha = 0.055 + hash2(t, pos, 887) * 0.06;
      ctx.fillStyle = `rgba(74, 68, 60, ${alpha.toFixed(3)})`;
      ctx.fillRect(t, pos, 4, 1);
      ctx.fillRect(pos, t, 1, 4);
      ctx.fillStyle = `rgba(244, 240, 232, ${(alpha * 0.55).toFixed(3)})`;
      ctx.fillRect(t, pos + 1, 4, 1);
      ctx.fillRect(pos + 1, t, 1, 4);
    }
  }

  // Fine mineral sand & aggregate flecks
  for (let i = 0; i < 1600; i++) {
    const x = hash2(i, 1, 907) * size;
    const y = hash2(i, 2, 919) * size;
    const s = hash2(i, 3, 929) > 0.85 ? 2 : 1;
    ctx.fillStyle = hash2(i, 4, 937) > 0.48
      ? 'rgba(242,238,228,0.11)'
      : 'rgba(82,76,68,0.10)';
    ctx.fillRect(x, y, s, s);
  }

  return finalizeTexture(c, { srgb: true, anisotropy: 8 });
}

/** Realistic dark blue tinted sliding glass window with crisp off-white frame & fine Indian security grilles. */
function createWindowGrilleTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const w = 256;
  const h = 256;
  const [c, ctx] = makeCanvas(w, h);
  const [ec, ectx] = makeCanvas(w, h);

  // Dark blue institutional tinted glass base gradient
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#3e648c');
  g.addColorStop(0.28, '#284769');
  g.addColorStop(0.62, '#18304c');
  g.addColorStop(1.0, '#0f2035');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle interior depth variation across left/right sliding sashes (faint room curtain shadow)
  const leftShade = ctx.createLinearGradient(0, 0, w * 0.5, h);
  leftShade.addColorStop(0, 'rgba(130, 175, 220, 0.14)');
  leftShade.addColorStop(0.55, 'rgba(16, 32, 54, 0.10)');
  leftShade.addColorStop(1, 'rgba(8, 18, 32, 0.24)');
  ctx.fillStyle = leftShade;
  ctx.fillRect(10, 10, w * 0.5 - 10, h - 20);

  const rightShade = ctx.createLinearGradient(w * 0.5, 0, w, h);
  rightShade.addColorStop(0, 'rgba(10, 22, 38, 0.16)');
  rightShade.addColorStop(0.5, 'rgba(110, 158, 206, 0.10)');
  rightShade.addColorStop(1, 'rgba(8, 18, 32, 0.20)');
  ctx.fillStyle = rightShade;
  ctx.fillRect(w * 0.5, 10, w * 0.5 - 10, h - 20);

  // Subtle soft curtain fold suggestion in lower interior of right pane
  ctx.fillStyle = 'rgba(205, 218, 232, 0.055)';
  ctx.fillRect(w * 0.72, 16, w * 0.20, h - 32);

  // Layered diagonal sky reflection sheen (offset slightly per sliding pane for depth)
  const drawSheen = (x0: number, topW: number, skew: number, alpha: number): void => {
    ctx.fillStyle = `rgba(196, 224, 248, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(x0, 10);
    ctx.lineTo(x0 + topW, 10);
    ctx.lineTo(x0 + topW - skew, h - 10);
    ctx.lineTo(x0 - skew, h - 10);
    ctx.closePath();
    ctx.fill();
  };
  drawSheen(38, 42, 32, 0.17);
  drawSheen(92, 16, 26, 0.09);
  drawSheen(166, 36, 30, 0.14);
  drawSheen(212, 14, 24, 0.07);

  // Subtle horizontal sky horizon glint near upper glass
  const glint = ctx.createLinearGradient(0, 12, 0, 74);
  glint.addColorStop(0, 'rgba(210, 232, 252, 0.18)');
  glint.addColorStop(1, 'rgba(210, 232, 252, 0)');
  ctx.fillStyle = glint;
  ctx.fillRect(10, 10, w - 20, 64);

  // Subtle inner recess shadow along top & sides of glazing
  ctx.fillStyle = 'rgba(6, 14, 26, 0.42)';
  ctx.fillRect(10, 10, w - 20, 6);
  ctx.fillRect(10, 10, 5, h - 20);
  ctx.fillRect(w - 15, 10, 5, h - 20);

  // Warm interior room glow map (evening hostel life, masked strictly to glass!)
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);
  const egLeft = ectx.createLinearGradient(0, 12, 0, h - 12);
  egLeft.addColorStop(0, 'rgba(255, 204, 138, 0.22)');
  egLeft.addColorStop(1, 'rgba(255, 178, 96, 0.10)');
  ectx.fillStyle = egLeft;
  ectx.fillRect(12, 12, w * 0.5 - 16, h - 24);
  const egRight = ectx.createLinearGradient(0, 12, 0, h - 12);
  egRight.addColorStop(0, 'rgba(255, 200, 130, 0.16)');
  egRight.addColorStop(1, 'rgba(255, 170, 90, 0.08)');
  ectx.fillStyle = egRight;
  ectx.fillRect(w * 0.5 + 4, 12, w * 0.5 - 16, h - 24);

  // Crisp off-white powder-coated aluminum outer frame & sliding track bevel
  ctx.fillStyle = '#ebe8e0';
  ctx.fillRect(0, 0, w, 12);
  ctx.fillRect(0, h - 12, w, 12);
  ctx.fillRect(0, 0, 12, h);
  ctx.fillRect(w - 12, 0, 12, h);
  ctx.strokeStyle = '#c4c0b6';
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, w - 22, h - 22);
  // Subtle lower sliding track groove
  ctx.fillStyle = '#9aa0a6';
  ctx.fillRect(12, h - 15, w - 24, 2);

  // Center sliding mullion with slight overlap shadow onto recessed pane
  ctx.fillStyle = 'rgba(6, 14, 26, 0.36)';
  ctx.fillRect(w * 0.5 + 4, 12, 4, h - 24);
  ctx.fillStyle = '#e5e2d9';
  ctx.fillRect(w * 0.5 - 4, 8, 8, h - 16);
  ctx.fillStyle = '#f6f4ee';
  ctx.fillRect(w * 0.5 - 4, 8, 2, h - 16);
  ctx.fillStyle = '#bdb9af';
  ctx.fillRect(w * 0.5 + 3, 8, 1, h - 16);

  // Mask frame & mullion out of emissive map
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, 12);
  ectx.fillRect(0, h - 12, w, 12);
  ectx.fillRect(0, 0, 12, h);
  ectx.fillRect(w - 12, 0, 12, h);
  ectx.fillRect(w * 0.5 - 4, 8, 8, h - 16);

  // Finer Indian mild-steel security grilles (cast shadow + satin steel-slate core + top/left glint)
  const hBars = [0.25, 0.5, 0.75];
  const vBars = [0.25, 0.75];
  for (const gy of hBars) {
    const y = Math.round(h * gy) - 1;
    // Shadow projected slightly behind onto dark blue glass
    ctx.fillStyle = 'rgba(5, 12, 22, 0.55)';
    ctx.fillRect(12, y + 3, w - 24, 2);
    // Steel bar core (crisp satin slate-silver readable against dark blue glass)
    ctx.fillStyle = '#5a6878';
    ctx.fillRect(12, y, w - 24, 3);
    // Subtle sky-facing highlight edge
    ctx.fillStyle = '#9db0c4';
    ctx.fillRect(12, y, w - 24, 1);

    ectx.fillStyle = '#000000';
    ectx.fillRect(12, y, w - 24, 3);
  }
  for (const gx of vBars) {
    const x = Math.round(w * gx) - 1;
    ctx.fillStyle = 'rgba(5, 12, 22, 0.52)';
    ctx.fillRect(x + 3, 12, 2, h - 24);
    ctx.fillStyle = '#546270';
    ctx.fillRect(x, 12, 3, h - 24);
    ctx.fillStyle = '#96a9bd';
    ctx.fillRect(x, 12, 1, h - 24);

    ectx.fillStyle = '#000000';
    ectx.fillRect(x, 12, 3, h - 24);
  }

  return [
    finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 8 }),
    finalizeTexture(ec, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 8 }),
  ];
}

function createSolarPanelTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 192;
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#c4ccd4';
  ctx.fillRect(0, 0, w, h);

  const cols = 6;
  const rows = 4;
  const pad = 5;
  const cw = (w - pad * 2) / cols;
  const ch = (h - pad * 2) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const n = hash2(col, r, 613);
      ctx.fillStyle = `rgb(${Math.round(22 + n * 14)},${Math.round(48 + n * 20)},${Math.round(92 + n * 28)})`;
      ctx.fillRect(pad + col * cw + 1.5, pad + r * ch + 1.5, cw - 3, ch - 3);
      ctx.fillStyle = 'rgba(205,222,242,0.34)';
      ctx.fillRect(pad + col * cw + cw * 0.33, pad + r * ch + 2, 1, ch - 4);
      ctx.fillRect(pad + col * cw + cw * 0.67, pad + r * ch + 2, 1, ch - 4);
    }
  }
  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

/** Crisp courtyard badminton court markings (confirmed by college). */
function createBadmintonCourtTexture(surfaceHex: string, apronHex: string): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const [c, ctx] = makeCanvas(w, h);

  // Surrounding concrete apron
  ctx.fillStyle = apronHex;
  ctx.fillRect(0, 0, w, h);

  // Painted court rectangle
  const px = 38;
  const py = 28;
  const cw = w - px * 2;
  const ch = h - py * 2;
  ctx.fillStyle = surfaceHex;
  ctx.fillRect(px, py, cw, ch);

  // Crisp white regulation badminton lines
  ctx.strokeStyle = '#f4f1e6';
  ctx.lineWidth = 5;
  ctx.strokeRect(px + 2, py + 2, cw - 4, ch - 4);

  // Singles inner sidelines
  const sideInset = Math.round(ch * 0.08);
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(px + 2, py + sideInset);
  ctx.lineTo(px + cw - 2, py + sideInset);
  ctx.moveTo(px + 2, py + ch - sideInset);
  ctx.lineTo(px + cw - 2, py + ch - sideInset);

  // Doubles back service lines
  const backInset = Math.round(cw * 0.065);
  ctx.moveTo(px + backInset, py + 2);
  ctx.lineTo(px + backInset, py + ch - 2);
  ctx.moveTo(px + cw - backInset, py + 2);
  ctx.lineTo(px + cw - backInset, py + ch - 2);

  // Short service lines
  const midX = w * 0.5;
  const shortOff = Math.round(cw * 0.145);
  ctx.moveTo(midX - shortOff, py + 2);
  ctx.lineTo(midX - shortOff, py + ch - 2);
  ctx.moveTo(midX + shortOff, py + 2);
  ctx.lineTo(midX + shortOff, py + ch - 2);

  // Center dividing lines (left & right service courts)
  const midY = h * 0.5;
  ctx.moveTo(px + 2, midY);
  ctx.lineTo(midX - shortOff, midY);
  ctx.moveTo(midX + shortOff, midY);
  ctx.lineTo(px + cw - 2, midY);
  ctx.stroke();

  // Subtle net center dashed reference
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = 'rgba(244,241,230,0.45)';
  ctx.beginPath();
  ctx.moveTo(midX, py);
  ctx.lineTo(midX, py + ch);
  ctx.stroke();
  ctx.setLineDash([]);

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 8 });
}

function createHostelSignTexture(label: string, accentHex: string): THREE.CanvasTexture {
  const w = 512;
  const h = 112;
  const [c, ctx] = makeCanvas(w, h);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#f2ecdc';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = 'rgba(24, 10, 8, 0.45)';
  ctx.fillText(label, w * 0.5 + 2, h * 0.52 + 2);
  ctx.fillStyle = '#faf5e8';
  ctx.fillText(label, w * 0.5, h * 0.52);

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 8 });
}

function createNetTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 48;
  const [c, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);
  // Crisp white top tape
  ctx.fillStyle = 'rgba(248, 245, 236, 0.92)';
  ctx.fillRect(0, 0, w, 5);
  // Fine mesh crosshatch
  ctx.strokeStyle = 'rgba(235, 232, 224, 0.48)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= w; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 5);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 10; y < h; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

export function getHostelTextures(): HostelTextureSet {
  if (cachedTextures) return cachedTextures;

  const [ivoryConcrete, ivoryRoughness] = createPlasterTextures({
    baseRgb: [246, 243, 235],
    warmShift: [3, 2, -2],
    coolShift: [-3, -4, -3],
    seed: 19,
    baseRough: 0.92,
    broadAmp: 11,
    mediumAmp: 8,
    grainAmp: 8,
    streakAmp: 6,
    roughMin: 0.87,
    roughMax: 0.99,
  });
  const [terracotta, terracottaRoughness] = createPlasterTextures({
    // High-value chalky neutral carrier so vertex colors (0x7d262f, 0x945042, 0x91393b, 0x8e2f36)
    // render as authentic dusty crimson/terracotta instead of double-multiplying toward black.
    baseRgb: [234, 224, 218],
    warmShift: [6, 3, 1],
    coolShift: [-4, -5, -4],
    seed: 73,
    baseRough: 0.90,
    broadAmp: 13,
    mediumAmp: 9,
    grainAmp: 9,
    streakAmp: 7,
    roughMin: 0.84,
    roughMax: 0.98,
  });
  const [windowGrille, windowEmissive] = createWindowGrilleTextures();

  cachedTextures = {
    ivoryConcrete,
    ivoryRoughness,
    terracotta,
    terracottaRoughness,
    concreteGrey: createConcreteGreyTexture(),
    windowGrille,
    windowEmissive,
    solarPanel: createSolarPanelTexture(),
    courtByHostel: {
      boys1: createBadmintonCourtTexture('#3d7a5b', '#b8b0a2'),
      boys2: createBadmintonCourtTexture('#2f6f78', '#b8b0a2'),
      girls: createBadmintonCourtTexture('#39736b', '#bab2a5'),
    },
    signByHostel: {
      boys1: createHostelSignTexture('BOYS HOSTEL - 1', '#8e4a3d'),
      boys2: createHostelSignTexture('BOYS HOSTEL - 2', '#824338'),
      girls: createHostelSignTexture('GIRLS HOSTEL', '#7d202c'),
    },
    netTexture: createNetTexture(),
  };
  return cachedTextures;
}
