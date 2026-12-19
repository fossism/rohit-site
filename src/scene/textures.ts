import * as THREE from 'three';
import type { DisposableRegistry } from './types';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  reg: DisposableRegistry,
  opts: {
    srgb?: boolean;
    repeat?: [number, number];
    wrap?: THREE.Wrapping;
    anisotropy?: number;
  } = {},
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  const wrap = opts.wrap ?? THREE.ClampToEdgeWrapping;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  if (opts.repeat) {
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.anisotropy = opts.anisotropy ?? 4;
  tex.needsUpdate = true;
  reg.textures.add(tex);
  return tex;
}

/** Deterministic PRNG (Mulberry32) so patina/scuffs stay consistent every load. */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PlasticTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/** Warm aged 1980s ivory ABS plastic with subtle pebble grain, yellowing & faint edge scuffs. */
export function createIvoryPlasticTextures(reg: DisposableRegistry): PlasticTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [bumpC, bCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);
  const rand = seededRandom(198601);

  aCtx.fillStyle = '#ddd4be';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Mid-matte ABS plastic baseline (~0.56 roughness)
  rCtx.fillStyle = '#8f8f8f';
  rCtx.fillRect(0, 0, size, size);

  // Subtle uneven warm yellowing blotches (aged retro plastic soul)
  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 45 + rand() * 110;
    const warm = rand() > 0.45;
    const g = aCtx.createRadialGradient(x, y, 0, x, y, r);
    if (warm) {
      g.addColorStop(0, `rgba(196, 174, 134, ${0.045 + rand() * 0.05})`);
    } else {
      g.addColorStop(0, `rgba(238, 232, 214, ${0.04 + rand() * 0.04})`);
    }
    g.addColorStop(1, 'rgba(221, 212, 190, 0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(x - r, y - r, r * 2, r * 2);

    // Slight satin sheen patches where hands brushed over years
    const rg = rCtx.createRadialGradient(x, y, 0, x, y, r * 0.8);
    rg.addColorStop(0, `rgba(${warm ? 118 : 162}, ${warm ? 118 : 162}, ${warm ? 118 : 162}, 0.08)`);
    rg.addColorStop(1, 'rgba(143, 143, 143, 0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Subtle darker patina border around UV perimeter (gives aged seam grounding)
  const edgeGrad = aCtx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.3,
    size * 0.5,
    size * 0.5,
    size * 0.68,
  );
  edgeGrad.addColorStop(0, 'rgba(120, 102, 74, 0)');
  edgeGrad.addColorStop(1, 'rgba(116, 98, 72, 0.14)');
  aCtx.fillStyle = edgeGrad;
  aCtx.fillRect(0, 0, size, size);

  // Fine injection-molded pebble stipple
  const aImg = aCtx.getImageData(0, 0, size, size);
  const bImg = bCtx.getImageData(0, 0, size, size);
  const rImg = rCtx.getImageData(0, 0, size, size);
  const ad = aImg.data;
  const bd = bImg.data;
  const rd = rImg.data;

  for (let i = 0; i < ad.length; i += 4) {
    const n = (rand() - 0.5) * 2;
    const micro = n * 4.5;
    ad[i] = Math.min(255, Math.max(0, (ad[i] ?? 221) + micro));
    ad[i + 1] = Math.min(255, Math.max(0, (ad[i + 1] ?? 212) + micro * 0.96));
    ad[i + 2] = Math.min(255, Math.max(0, (ad[i + 2] ?? 190) + micro * 0.85));

    const bv = Math.min(255, Math.max(0, 128 + n * 28));
    bd[i] = bv;
    bd[i + 1] = bv;
    bd[i + 2] = bv;

    const rv = Math.min(255, Math.max(0, (rd[i] ?? 143) + n * 18));
    rd[i] = rv;
    rd[i + 1] = rv;
    rd[i + 2] = rv;
  }
  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Hairline lived-in micro-scuffs & tiny warm speckling
  aCtx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 34;
    const ang = rand() * Math.PI * 2;
    aCtx.strokeStyle = rand() > 0.35
      ? `rgba(112, 98, 78, ${0.06 + rand() * 0.08})`
      : `rgba(248, 244, 232, ${0.09 + rand() * 0.08})`;
    aCtx.lineWidth = 0.6 + rand() * 1.1;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    aCtx.stroke();

    rCtx.strokeStyle = 'rgba(95, 95, 95, 0.22)';
    rCtx.lineWidth = 1.0;
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    rCtx.stroke();
  }

  return {
    map: finalizeTexture(albedoC, reg, { srgb: true, wrap: THREE.RepeatWrapping, repeat: [1.4, 1.4] }),
    bumpMap: finalizeTexture(bumpC, reg, { srgb: false, wrap: THREE.RepeatWrapping, repeat: [1.4, 1.4] }),
    roughnessMap: finalizeTexture(roughC, reg, { srgb: false, wrap: THREE.RepeatWrapping, repeat: [1.4, 1.4] }),
  };
}

/** Tactile dark charcoal plastic grain for bezels, drives, cords, feet. */
export function createCharcoalPlasticTextures(reg: DisposableRegistry): PlasticTextureSet {
  const size = 256;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [bumpC, bCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);
  const rand = seededRandom(88421);

  aCtx.fillStyle = '#2d2f2b';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, size, size);

  const aImg = aCtx.getImageData(0, 0, size, size);
  const bImg = bCtx.getImageData(0, 0, size, size);
  const rImg = rCtx.getImageData(0, 0, size, size);
  for (let i = 0; i < aImg.data.length; i += 4) {
    const n = (rand() - 0.5) * 2;
    const base = 45 + n * 5;
    aImg.data[i] = base;
    aImg.data[i + 1] = base + 1;
    aImg.data[i + 2] = base - 2;
    const bv = 128 + n * 24;
    bImg.data[i] = bv;
    bImg.data[i + 1] = bv;
    bImg.data[i + 2] = bv;
    const rv = 166 + n * 20;
    rImg.data[i] = rv;
    rImg.data[i + 1] = rv;
    rImg.data[i + 2] = rv;
  }
  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: finalizeTexture(albedoC, reg, { srgb: true, wrap: THREE.RepeatWrapping, repeat: [2, 2] }),
    bumpMap: finalizeTexture(bumpC, reg, { srgb: false, wrap: THREE.RepeatWrapping, repeat: [2, 2] }),
    roughnessMap: finalizeTexture(roughC, reg, { srgb: false, wrap: THREE.RepeatWrapping, repeat: [2, 2] }),
  };
}

/** Horizontal brushed stainless steel texture for floppy shutters & badge trims. */
export function createBrushedMetalTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = seededRandom(33901);

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#c8cac6');
  grad.addColorStop(0.5, '#d8dad5');
  grad.addColorStop(1, '#aeb1ac');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const shade = 165 + Math.floor(rand() * 58);
    ctx.strokeStyle = `rgba(${shade}, ${shade + 1}, ${shade - 1}, ${0.14 + rand() * 0.2})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(256, y + 0.5);
    ctx.stroke();
  }

  return finalizeTexture(c, reg, { srgb: true });
}

/** Molded front nameplate badge for the drive base. */
export function createDriveBadgeTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);

  // Dark anodized aluminum plate
  ctx.fillStyle = '#1b1d1a';
  ctx.fillRect(0, 0, 512, 128);

  // Fine brushed sheen
  const rand = seededRandom(42);
  for (let y = 0; y < 128; y += 2) {
    ctx.fillStyle = `rgba(255,255,255,${rand() * 0.025})`;
    ctx.fillRect(0, y, 512, 1);
  }

  // Brushed silver perimeter hairline border
  ctx.strokeStyle = '#c8c3b4';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  // Iconic burnt-orange retro stripe trio on left
  ctx.fillStyle = '#d95826';
  ctx.fillRect(28, 28, 18, 72);
  ctx.fillStyle = '#e88b35';
  ctx.fillRect(52, 28, 12, 72);
  ctx.fillStyle = '#6ef2b4';
  ctx.fillRect(70, 28, 8, 72);

  // Bold industrial wordmark
  ctx.fillStyle = '#ebe4d4';
  ctx.font = '700 44px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('ROHIT-86', 102, 54);

  ctx.fillStyle = '#a8a293';
  ctx.font = '500 21px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('OPEN SYS · GEC FOSS', 104, 92);

  return finalizeTexture(c, reg, { srgb: true });
}

/** Miniature emblem badge under the CRT screen glass. */
export function createMonitorBadgeTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = '#20221f';
  ctx.fillRect(0, 0, 512, 96);

  ctx.strokeStyle = '#9c9686';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 84);

  // Tiny orange + mint pips
  ctx.fillStyle = '#d95826';
  ctx.beginPath();
  ctx.arc(38, 48, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6ef2b4';
  ctx.beginPath();
  ctx.arc(66, 48, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e7dfd0';
  ctx.font = '700 32px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('PENGUIN · CRT', 94, 49);

  return finalizeTexture(c, reg, { srgb: true });
}

/** Physical crooked masking-tape label with torn edges & handwritten 'Rohit / GEC'. */
export function createMaskingTapeTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const [c, ctx] = makeCanvas(w, h);
  const rand = seededRandom(7701);

  ctx.clearRect(0, 0, w, h);

  // Build jagged hand-torn left/right tape silhouette
  ctx.save();
  ctx.beginPath();
  const topY = 14;
  const botY = h - 14;
  ctx.moveTo(22, topY + (rand() - 0.5) * 4);
  for (let x = 22; x <= w - 22; x += 28) {
    ctx.lineTo(x, topY + (rand() - 0.5) * 3.5);
  }
  // Right torn edge
  const rightSteps = 12;
  for (let i = 0; i <= rightSteps; i++) {
    const t = i / rightSteps;
    const y = topY + t * (botY - topY);
    const jag = (rand() - 0.5) * 20 + (i % 2 === 0 ? 5 : -4);
    ctx.lineTo(w - 18 + jag, y);
  }
  for (let x = w - 22; x >= 22; x -= 28) {
    ctx.lineTo(x, botY + (rand() - 0.5) * 3.5);
  }
  // Left torn edge
  for (let i = rightSteps; i >= 0; i--) {
    const t = i / rightSteps;
    const y = topY + t * (botY - topY);
    const jag = (rand() - 0.5) * 20 + (i % 2 === 0 ? -5 : 4);
    ctx.lineTo(18 + jag, y);
  }
  ctx.closePath();
  ctx.clip();

  // Warm crepe masking-tape base color with gentle paper ripple shading
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#ead8a6');
  bg.addColorStop(0.52, '#e2cc95');
  bg.addColorStop(1, '#d8bf86');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical crepe ridges
  for (let x = 0; x < w; x += 3) {
    const a = 0.025 + rand() * 0.045;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,250,235,${a})` : `rgba(145,115,65,${a})`;
    ctx.fillRect(x, 0, 1.5, h);
  }

  // Slight soft wrinkle highlight near the middle
  const crease = ctx.createLinearGradient(w * 0.62, 0, w * 0.72, h);
  crease.addColorStop(0, 'rgba(130, 102, 55, 0)');
  crease.addColorStop(0.45, 'rgba(130, 102, 55, 0.14)');
  crease.addColorStop(0.55, 'rgba(255, 250, 232, 0.22)');
  crease.addColorStop(1, 'rgba(255, 250, 232, 0)');
  ctx.fillStyle = crease;
  ctx.fillRect(0, 0, w, h);

  // Slight edge grime
  ctx.strokeStyle = 'rgba(132, 106, 62, 0.28)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Handwritten black Sharpie text: "Rohit / GEC"
  ctx.translate(w * 0.5, h * 0.52);
  ctx.rotate(-0.025);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 60px "Marker Felt", "Comic Sans MS", "Chalkboard SE", cursive, sans-serif';
  // Slight double-pass ink bleed for real marker texture
  ctx.fillStyle = 'rgba(30, 32, 30, 0.35)';
  ctx.fillText('Rohit / GEC', 1.5, 1.5);
  ctx.fillStyle = '#1e201e';
  ctx.fillText('Rohit / GEC', 0, 0);

  // Tiny hand-drawn underline flick
  ctx.strokeStyle = 'rgba(217, 88, 38, 0.85)';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-142, 36);
  ctx.quadraticCurveTo(0, 44, 148, 31);
  ctx.stroke();

  ctx.restore();

  return finalizeTexture(c, reg, { srgb: true, anisotropy: 8 });
}

/** Hand-scribbled pale yellow sticky note: 'it works :)'. */
export function createStickyNoteTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const s = 320;
  const [c, ctx] = makeCanvas(s, s);
  const rand = seededRandom(5519);

  // Pale warm Post-it yellow (not neon, matches vintage ivory aesthetic)
  const bg = ctx.createLinearGradient(0, 0, 0, s);
  bg.addColorStop(0, '#eee086');
  bg.addColorStop(0.24, '#f5e894');
  bg.addColorStop(1, '#ede084');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  // Subtle top glue band shadow
  ctx.fillStyle = 'rgba(148, 128, 42, 0.14)';
  ctx.fillRect(0, 0, s, 44);

  // Very fine paper fiber speckles
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(120, 100, 40, ${rand() * 0.06})`;
    ctx.fillRect(rand() * s, rand() * s, 2 + rand() * 3, 1);
  }

  // Slight soft border edge
  ctx.strokeStyle = 'rgba(140, 120, 44, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, s - 4, s - 4);

  // Hand-scribbled blue/charcoal ballpoint note
  ctx.save();
  ctx.translate(s * 0.5, s * 0.52);
  ctx.rotate(-0.07);
  ctx.fillStyle = '#20324f';
  ctx.font = '600 54px "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('it works', -6, -34);
  ctx.fillText(':)', 66, 36);

  // Playful little double-underline + tiny star doodle
  ctx.strokeStyle = '#20324f';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-108, 4);
  ctx.quadraticCurveTo(0, 12, 100, -4);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-90, 16);
  ctx.quadraticCurveTo(-18, 22, 42, 12);
  ctx.stroke();

  // Tiny corner doodle arrow
  ctx.strokeStyle = '#b94b24';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-88, 66);
  ctx.quadraticCurveTo(-56, 48, -22, 62);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-88, 66, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#b94b24';
  ctx.fill();

  ctx.restore();

  return finalizeTexture(c, reg, { srgb: true, anisotropy: 8 });
}

/** Iconic die-cut black & yellow Linux penguin vinyl sticker with crisp white border. */
export function createPenguinStickerTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const s = 512;
  const [c, ctx] = makeCanvas(s, s);
  ctx.clearRect(0, 0, s, s);

  const drawPenguinSilhouette = (fill: string, scale = 1, lineWidth = 0): void => {
    ctx.save();
    ctx.translate(s * 0.5, s * 0.53);
    ctx.scale(scale, scale);
    ctx.beginPath();
    // Rounded plump classic penguin shield silhouette
    ctx.moveTo(0, -190);
    ctx.bezierCurveTo(72, -190, 92, -124, 96, -68);
    ctx.bezierCurveTo(132, -32, 164, 34, 152, 88);
    ctx.bezierCurveTo(142, 126, 124, 158, 96, 174);
    ctx.bezierCurveTo(64, 194, -64, 194, -96, 174);
    ctx.bezierCurveTo(-124, 158, -142, 126, -152, 88);
    ctx.bezierCurveTo(-164, 34, -132, -32, -96, -68);
    ctx.bezierCurveTo(-92, -124, -72, -190, 0, -190);
    ctx.closePath();
    if (lineWidth > 0) {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = fill;
      ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  };

  // Warm white die-cut vinyl border
  drawPenguinSilhouette('#f2ebd9', 1.0, 44);
  // Crisp thin inner shadow around vinyl cut edge
  drawPenguinSilhouette('#1d1e1c', 1.0, 8);

  // Golden-yellow sticker background badge halo inside the die-cut
  drawPenguinSilhouette('#f0b829', 0.96, 0);

  // Black penguin outer body
  ctx.save();
  ctx.translate(s * 0.5, s * 0.53);

  ctx.fillStyle = '#151715';
  ctx.beginPath();
  ctx.ellipse(0, 32, 108, 128, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head dome
  ctx.beginPath();
  ctx.ellipse(0, -86, 74, 78, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flippers
  ctx.beginPath();
  ctx.ellipse(-104, 24, 34, 86, 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(104, 24, 34, 86, -0.36, 0, Math.PI * 2);
  ctx.fill();

  // Cream-ivory plump belly
  ctx.fillStyle = '#f5efe0';
  ctx.beginPath();
  ctx.ellipse(0, 42, 72, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bright expressive eyes
  ctx.fillStyle = '#faf7ef';
  ctx.beginPath();
  ctx.ellipse(-26, -104, 20, 26, -0.08, 0, Math.PI * 2);
  ctx.ellipse(26, -104, 20, 26, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Pupils
  ctx.fillStyle = '#121312';
  ctx.beginPath();
  ctx.ellipse(-22, -102, 10, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(22, -102, 10, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp eye sparkles
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-25, -108, 4, 0, Math.PI * 2);
  ctx.arc(19, -108, 4, 0, Math.PI * 2);
  ctx.fill();

  // Chunky amber-gold beak
  ctx.fillStyle = '#f39b1f';
  ctx.strokeStyle = '#151715';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-36, -68);
  ctx.quadraticCurveTo(0, -90, 36, -68);
  ctx.quadraticCurveTo(0, -34, -36, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Big webbed golden feet
  ctx.fillStyle = '#f3b224';
  ctx.strokeStyle = '#151715';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(-62, 148, 48, 25, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(62, 148, 48, 25, 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle retro glossy vinyl diagonal reflection streak
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.restore();

  ctx.restore();

  // Subtle diagonal sheen over sticker graphic (without tinting transparent margin)
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const sheen = ctx.createLinearGradient(0, 0, s, s);
  sheen.addColorStop(0.28, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.42, 'rgba(255,250,235,0.16)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, s, s);
  ctx.restore();

  return finalizeTexture(c, reg, { srgb: true, anisotropy: 8 });
}

/** Tiny round FOSS club sticker — forest green, warm cream, burnt orange. */
export function createFossClubStickerTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const s = 384;
  const [c, ctx] = makeCanvas(s, s);
  const cx = s * 0.5;
  const cy = s * 0.5;
  ctx.clearRect(0, 0, s, s);

  // Outer die-cut cream vinyl border
  ctx.fillStyle = '#f0e8d5';
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.fill();

  // Forest emerald core
  ctx.fillStyle = '#1b4738';
  ctx.beginPath();
  ctx.arc(cx, cy, 160, 0, Math.PI * 2);
  ctx.fill();

  // Burnt-orange ring arc
  ctx.strokeStyle = '#de622b';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 138, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle cream inner dashed ring
  ctx.save();
  ctx.strokeStyle = 'rgba(240, 232, 213, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Bold code emblem + FOSS CLUB text
  ctx.fillStyle = '#6ef2b4';
  ctx.font = '700 66px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('</>', cx, cy - 28);

  ctx.fillStyle = '#f5eee0';
  ctx.font = '700 44px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('FOSS', cx, cy + 34);

  ctx.fillStyle = '#f2b84b';
  ctx.font = '600 26px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('CLUB · GEC', cx, cy + 74);

  return finalizeTexture(c, reg, { srgb: true, anisotropy: 8 });
}

/** Weathered college lab asset tag for the rear panel. */
export function createAssetTagTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 144);
  ctx.fillStyle = '#c8c9c2';
  ctx.fillRect(0, 0, 384, 144);

  ctx.fillStyle = '#20221f';
  ctx.fillRect(0, 0, 384, 38);
  ctx.fillStyle = '#ece5d6';
  ctx.font = '700 21px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('GEC · LAB 04  //  ASSET', 18, 20);

  // Barcode lines
  const rand = seededRandom(1204);
  let x = 22;
  ctx.fillStyle = '#1d1f1c';
  while (x < 358) {
    const bw = 2 + Math.floor(rand() * 6);
    if (rand() > 0.34) {
      ctx.fillRect(x, 54, bw, 54);
    }
    x += bw + 3;
  }

  ctx.fillStyle = '#2a2c29';
  ctx.font = '600 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('ID: 00-1986-ROHIT', 22, 126);

  return finalizeTexture(c, reg, { srgb: true });
}

/** Handwritten/printed 3.5" floppy disk label texture. */
export function createFloppyLabelTexture(
  reg: DisposableRegistry,
  opts: {
    stripeColor: string;
    title: string;
    subtitle: string;
    tag: string;
    seed: number;
  },
): THREE.CanvasTexture {
  const w = 384;
  const h = 384;
  const [c, ctx] = makeCanvas(w, h);
  const rand = seededRandom(opts.seed);

  // Aged cream paper label
  ctx.fillStyle = '#ede5d2';
  ctx.fillRect(0, 0, w, h);

  // Faint yellowed border
  ctx.strokeStyle = 'rgba(130, 114, 86, 0.32)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Top color band
  ctx.fillStyle = opts.stripeColor;
  ctx.fillRect(0, 0, w, 72);

  // Tiny brand tag on stripe
  ctx.fillStyle = '#f8f3e6';
  ctx.font = '700 26px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.tag, 24, 38);

  // Subtle printed horizontal ruled lines
  ctx.strokeStyle = 'rgba(72, 82, 92, 0.24)';
  ctx.lineWidth = 2;
  for (let y = 132; y <= 336; y += 52) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(w - 22, y);
    ctx.stroke();
  }

  // Subtle paper dust specks
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = `rgba(110,95,70,${rand() * 0.08})`;
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // Handwritten marker title
  ctx.save();
  ctx.fillStyle = '#1b2024';
  ctx.font = '700 44px "Bradley Hand", "Chalkboard SE", "IBM Plex Mono", cursive, monospace';
  ctx.rotate(-0.025);
  ctx.fillText(opts.title, 20, 166);
  ctx.fillStyle = '#334048';
  ctx.font = '600 35px "Bradley Hand", "Chalkboard SE", "IBM Plex Mono", cursive, monospace';
  ctx.fillText(opts.subtitle, 24, 224);

  // Little checkmark doodle
  ctx.strokeStyle = opts.stripeColor;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(298, 286);
  ctx.lineTo(316, 306);
  ctx.lineTo(352, 266);
  ctx.stroke();
  ctx.restore();

  return finalizeTexture(c, reg, { srgb: true, anisotropy: 8 });
}

/** Rich green FR4 PCB texture revealed in source/explode teardown mode. */
export function createPcbTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const s = 512;
  const [c, ctx] = makeCanvas(s, s);
  const rand = seededRandom(4096);

  // Deep matte solder-mask forest emerald
  ctx.fillStyle = '#123527';
  ctx.fillRect(0, 0, s, s);

  // Orthogonal & 45-degree copper trace buses
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 95; i++) {
    const x1 = Math.floor(rand() * 32) * 16;
    const y1 = Math.floor(rand() * 32) * 16;
    const horiz = rand() > 0.5;
    const len = (2 + Math.floor(rand() * 12)) * 16;
    const x2 = horiz ? Math.min(s - 12, x1 + len) : x1;
    const y2 = horiz ? y1 : Math.min(s - 12, y1 + len);

    ctx.strokeStyle = rand() > 0.35 ? '#26694a' : '#4a8f6a';
    ctx.lineWidth = rand() > 0.8 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    if (rand() > 0.55) {
      const k = (rand() > 0.5 ? 1 : -1) * 32;
      ctx.lineTo(Math.min(s - 12, Math.max(12, x2 + k)), Math.min(s - 12, Math.max(12, y2 + Math.abs(k))));
    }
    ctx.stroke();

    // Via ring
    ctx.fillStyle = '#c6a256';
    ctx.beginPath();
    ctx.arc(x1, y1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c1f17';
    ctx.beginPath();
    ctx.arc(x1, y1, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint mint schematic silkscreen border & labels
  ctx.strokeStyle = 'rgba(130, 240, 188, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, s - 28, s - 28);

  ctx.fillStyle = 'rgba(195, 250, 224, 0.8)';
  ctx.font = '700 20px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('ROHIT-86 MAINBOARD REV 2.4', 28, 44);
  ctx.font = '500 15px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('GEC OPEN HARDWARE · FOSS', 28, s - 28);

  return finalizeTexture(c, reg, { srgb: true, anisotropy: 4 });
}

/** Ultra-soft elliptical radial AO/contact shadow texture (transparent edges!). */
export function createContactShadowTexture(reg: DisposableRegistry): THREE.CanvasTexture {
  const s = 256;
  const [c, ctx] = makeCanvas(s, s);
  ctx.clearRect(0, 0, s, s);
  const g = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.04, s * 0.5, s * 0.5, s * 0.48);
  g.addColorStop(0, 'rgba(3, 4, 3, 0.72)');
  g.addColorStop(0.42, 'rgba(4, 5, 4, 0.42)');
  g.addColorStop(0.75, 'rgba(4, 5, 4, 0.12)');
  g.addColorStop(1, 'rgba(4, 5, 4, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return finalizeTexture(c, reg, { srgb: true });
}

/** Single-draw-call silkscreened retro key legend atlas. */
export function createKeyLegendAtlas(
  reg: DisposableRegistry,
  labels: string[],
  cols = 8,
): { texture: THREE.CanvasTexture; cols: number; rows: number } {
  const cell = 128;
  const rows = Math.max(1, Math.ceil(labels.length / cols));
  const [c, ctx] = makeCanvas(cols * cell, rows * cell);
  ctx.clearRect(0, 0, c.width, c.height);

  labels.forEach((label, idx) => {
    if (!label) return;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = col * cell;
    const y = row * cell;
    const isEsc = label === 'ESC';
    const isReturn = label === 'RET';
    const isLong = label.length >= 3;

    ctx.save();
    ctx.fillStyle = isEsc ? '#f7f0e2' : isReturn ? '#2a2824' : '#2f2d28';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    if (isEsc) {
      ctx.font = '700 34px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(label, x + 22, y + 26);
    } else if (isLong) {
      ctx.font = '700 28px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(label, x + 20, y + 28);
    } else if (label.length === 2) {
      ctx.font = '700 38px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(label, x + 22, y + 22);
    } else {
      ctx.font = '700 48px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(label, x + 22, y + 20);
    }
    ctx.restore();
  });

  return {
    texture: finalizeTexture(c, reg, { srgb: true, anisotropy: 8 }),
    cols,
    rows,
  };
}
