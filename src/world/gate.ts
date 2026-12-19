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

interface TextureTriple {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

interface GateMaterials {
  wallIvory: THREE.MeshStandardMaterial;
  flatIvory: THREE.MeshStandardMaterial;
  roofWhite: THREE.MeshStandardMaterial;
  roofDeckLeft: THREE.MeshStandardMaterial;
  roofDeckRight: THREE.MeshStandardMaterial;
  redBand: THREE.MeshStandardMaterial;
  copingStone: THREE.MeshStandardMaterial;
  plinthStone: THREE.MeshStandardMaterial;
  road: THREE.MeshStandardMaterial;
  walkway: THREE.MeshStandardMaterial;
  gateMaroon: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  concretePole: THREE.MeshStandardMaterial;
  doorWood: THREE.MeshStandardMaterial;
  windowCavity: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  meterPanel: THREE.MeshStandardMaterial;
  sign: THREE.MeshStandardMaterial;
  noticeBlue: THREE.MeshStandardMaterial;
  securityPlate: THREE.MeshStandardMaterial;
  gateBrass: THREE.MeshStandardMaterial;
  globe: THREE.MeshStandardMaterial;
  insulator: THREE.MeshStandardMaterial;
  drainPipe: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
}

type Pt2 = readonly [number, number]; // [x, z] in gate-local meters

function makeCanvas(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  return canvas;
}

function canvasToTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  wrapS: THREE.Wrapping = THREE.RepeatWrapping,
  wrapT: THREE.Wrapping = THREE.RepeatWrapping,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.anisotropy = 4;
  return tex;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  isColor = true,
): THREE.CanvasTexture {
  return canvasToTexture(
    makeCanvas(width, height, draw),
    isColor,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping,
  );
}

/**
 * Paired warm ivory lime-washed concrete plaster textures:
 * bottom edge carries restrained dust/splash darkening, top under frieze carries subtle streaks.
 */
function createIvoryWallTextures(): TextureTriple {
  const rand = createRng(8101);
  const size = 256;
  const colorCanvas = makeCanvas(size, size, (ctx, w, h) => {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0.0, '#ddd5c4');
    baseGrad.addColorStop(0.14, '#e7e0ce');
    baseGrad.addColorStop(0.76, '#e8e1cf');
    baseGrad.addColorStop(0.92, '#dad1be');
    baseGrad.addColorStop(1.0, '#c6bba5');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 44; i += 1) {
      const lighter = rand() > 0.45;
      ctx.fillStyle = lighter ? 'rgba(250, 245, 236, 0.14)' : 'rgba(168, 158, 140, 0.10)';
      ctx.beginPath();
      ctx.ellipse(
        rand() * w,
        rand() * h,
        20 + rand() * 44,
        10 + rand() * 24,
        (rand() - 0.5) * 0.4,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    for (let i = 0; i < 4600; i += 1) {
      const d = Math.round((rand() - 0.5) * 18);
      const r = 228 + d;
      ctx.fillStyle = `rgba(${r}, ${r - 6}, ${r - 18}, 0.24)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), rand() > 0.7 ? 2 : 1, 1);
    }

    for (let i = 0; i < 26; i += 1) {
      const sx = rand() * w;
      const len = 18 + rand() * 64;
      const sg = ctx.createLinearGradient(0, 0, 0, len);
      sg.addColorStop(0, `rgba(122, 110, 92, ${0.09 + rand() * 0.08})`);
      sg.addColorStop(1, 'rgba(122, 110, 92, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sx, 0, 1.5 + rand() * 4.5, len);
    }

    for (let i = 0; i < 32; i += 1) {
      const bx = rand() * w;
      const bh = 16 + rand() * 44;
      const bg = ctx.createLinearGradient(0, h, 0, h - bh);
      bg.addColorStop(0, `rgba(110, 98, 80, ${0.12 + rand() * 0.10})`);
      bg.addColorStop(1, 'rgba(110, 98, 80, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(bx, h - bh, 6 + rand() * 18, bh);
    }
  });

  const bumpCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i += 1) {
      const v = Math.floor(110 + rand() * 38);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), rand() > 0.65 ? 2 : 1, 1);
    }
  });

  const roughCanvas = makeCanvas(size, size, (ctx, w, h) => {
    const rg = ctx.createLinearGradient(0, 0, 0, h);
    rg.addColorStop(0.0, '#d8d8d8');
    rg.addColorStop(0.75, '#dfdfdf');
    rg.addColorStop(1.0, '#eeeeee');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2800; i += 1) {
      const v = Math.floor(206 + rand() * 42);
      ctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2);
    }
  });

  return {
    map: canvasToTexture(colorCanvas, true, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping),
    bumpMap: canvasToTexture(bumpCanvas, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping),
    roughnessMap: canvasToTexture(roughCanvas, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping),
  };
}

/**
 * Tileable flat concrete/plaster texture tinted smoothly by base Hex.
 */
function createFlatPlasterTextures(seed: number, baseHex: string, speckStrength = 16, grime = 0.08): TextureTriple {
  const rand = createRng(seed);
  const size = 256;
  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  const colorCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i += 1) {
      const light = rand() > 0.48;
      ctx.fillStyle = light
        ? `rgba(${Math.min(255, br + 16)},${Math.min(255, bg + 15)},${Math.min(255, bb + 14)},${grime * 1.1})`
        : `rgba(${Math.max(0, br - 36)},${Math.max(0, bg - 34)},${Math.max(0, bb - 32)},${grime * 1.1})`;
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 18 + rand() * 44, 12 + rand() * 30, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 3800; i += 1) {
      const d = Math.round((rand() - 0.5) * speckStrength);
      ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, br + d))},${Math.max(0, Math.min(255, bg + d))},${Math.max(0, Math.min(255, bb + d))},0.24)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 1);
    }
  });

  const bumpCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3800; i += 1) {
      const v = Math.floor(110 + rand() * 36);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 1);
    }
  });

  const roughCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#dddddd';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i += 1) {
      const v = Math.floor(204 + rand() * 44);
      ctx.fillStyle = `rgba(${v},${v},${v},0.34)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2);
    }
  });

  return {
    map: canvasToTexture(colorCanvas, true),
    bumpMap: canvasToTexture(bumpCanvas, false),
    roughnessMap: canvasToTexture(roughCanvas, false),
  };
}

/**
 * Weathered concrete flat-roof deck texture (matching bright white left roof & weathered right roof in drone photos).
 */
function createRoofDeckTextures(seed: number, baseHex: string, patchHex: string, patchAlpha: number): TextureTriple {
  const rand = createRng(seed);
  const size = 256;
  const colorCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    // Subtle rain-stain patches toward drains/corners
    for (let i = 0; i < 34; i += 1) {
      ctx.fillStyle = patchHex;
      ctx.globalAlpha = (0.35 + rand() * 0.65) * patchAlpha;
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 18 + rand() * 52, 14 + rand() * 44, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Fine concrete grit
    for (let i = 0; i < 4200; i += 1) {
      const dark = rand() > 0.5;
      ctx.fillStyle = dark ? 'rgba(92,86,78,0.14)' : 'rgba(248,246,242,0.14)';
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2);
    }
  });

  const bumpCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i += 1) {
      const v = Math.floor(104 + rand() * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 1);
    }
  });

  const roughCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#e6e6e6';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i += 1) {
      const v = Math.floor(210 + rand() * 42);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2);
    }
  });

  return {
    map: canvasToTexture(colorCanvas, true),
    bumpMap: canvasToTexture(bumpCanvas, false),
    roughnessMap: canvasToTexture(roughCanvas, false),
  };
}

/**
 * Dressed sandstone/concrete coping texture with subtle ashlar joints.
 */
function createStoneCopingTextures(): TextureTriple {
  const rand = createRng(8263);
  const size = 256;
  const colorCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#d3cab8';
    ctx.fillRect(0, 0, w, h);
    const slabs = 4;
    const sw = w / slabs;
    for (let i = 0; i < slabs; i += 1) {
      const tint = Math.round((rand() - 0.5) * 14);
      ctx.fillStyle = `rgba(${210 + tint}, ${201 + tint}, ${184 + tint}, 0.5)`;
      ctx.fillRect(i * sw + 1, 0, sw - 2, h);
      ctx.fillStyle = 'rgba(116, 108, 94, 0.36)';
      ctx.fillRect(i * sw, 0, 2, h);
    }
    for (let i = 0; i < 3800; i += 1) {
      const d = Math.round((rand() - 0.5) * 24);
      const c = 204 + d;
      ctx.fillStyle = `rgba(${c}, ${c - 8}, ${c - 20}, 0.24)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), rand() > 0.65 ? 2 : 1, 1);
    }
  });

  const bumpCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#888888';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = '#484848';
      ctx.fillRect((w / 4) * i, 0, 2, h);
    }
    for (let i = 0; i < 3400; i += 1) {
      const v = Math.floor(110 + rand() * 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 1);
    }
  });

  const roughCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i += 1) {
      const v = Math.floor(200 + rand() * 46);
      ctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2);
    }
  });

  return {
    map: canvasToTexture(colorCanvas, true),
    bumpMap: canvasToTexture(bumpCanvas, false),
    roughnessMap: canvasToTexture(roughCanvas, false),
  };
}

/**
 * Weathered concrete/masonry plinth texture.
 */
function createPlinthStoneTextures(): TextureTriple {
  const rand = createRng(8317);
  const size = 256;
  const colorCanvas = makeCanvas(size, size, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#9e9485');
    grad.addColorStop(0.55, '#8c8374');
    grad.addColorStop(1.0, '#6d6456');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const rows = 2;
    const rh = h / rows;
    for (let r = 0; r < rows; r += 1) {
      const offset = r % 2 === 0 ? 0 : 42;
      ctx.fillStyle = 'rgba(72, 66, 58, 0.30)';
      ctx.fillRect(0, r * rh, w, 2);
      for (let bx = offset; bx < w; bx += 84) {
        ctx.fillRect(bx, r * rh, 2, rh);
      }
    }
    for (let i = 0; i < 3800; i += 1) {
      const d = Math.round((rand() - 0.5) * 26);
      const c = 136 + d;
      ctx.fillStyle = `rgba(${c}, ${c - 8}, ${c - 18}, 0.26)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 1);
    }
  });

  const bumpCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#848484';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3600; i += 1) {
      const v = Math.floor(105 + rand() * 52);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 1);
    }
  });

  const roughCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#e5e5e5';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i += 1) {
      const v = Math.floor(210 + rand() * 42);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2);
    }
  });

  return {
    map: canvasToTexture(colorCanvas, true, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping),
    bumpMap: canvasToTexture(bumpCanvas, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping),
    roughnessMap: canvasToTexture(roughCanvas, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping),
  };
}

/**
 * Dusky terracotta-red architectural band paint (matches GEC Sheikhpura gate bands & pilasters).
 */
function createRedBandTextures(): TextureTriple {
  return createFlatPlasterTextures(8429, '#a55c50', 18, 0.10);
}

/**
 * Painted steel enamel for the deep maroon double gates & pedestrian gate.
 */
function createMaroonSteelTextures(): TextureTriple {
  const rand = createRng(8513);
  const size = 256;
  const colorCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#752923';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i += 1) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(140, 56, 46, 0.10)' : 'rgba(62, 20, 16, 0.10)';
      ctx.fillRect(rand() * w, 0, 2 + rand() * 4, h);
    }
    for (let i = 0; i < 1600; i += 1) {
      const d = Math.round((rand() - 0.5) * 14);
      ctx.fillStyle = `rgba(${117 + d}, ${41 + Math.round(d * 0.4)}, ${35 + Math.round(d * 0.4)}, 0.22)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 1);
    }
  });

  const bumpCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i += 1) {
      const v = Math.floor(118 + rand() * 20);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * w, 0, 2, h);
    }
  });

  const roughCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#747474';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i += 1) {
      const v = Math.floor(96 + rand() * 44);
      ctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 3, 2);
    }
  });

  return {
    map: canvasToTexture(colorCanvas, true),
    bumpMap: canvasToTexture(bumpCanvas, false),
    roughnessMap: canvasToTexture(roughCanvas, false),
  };
}

function createRoadApronTextures(): TextureTriple {
  const rand = createRng(8219);
  const size = 512;
  const colorCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#c4baa4';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 65; i += 1) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(218, 210, 192, 0.14)' : 'rgba(154, 144, 126, 0.12)';
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 24 + rand() * 54, 18 + rand() * 44, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 8500; i += 1) {
      const d = Math.round((rand() - 0.5) * 26);
      const c = 192 + d;
      ctx.fillStyle = `rgba(${c}, ${c - 8}, ${c - 22}, 0.24)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), rand() > 0.7 ? 2 : 1, 2);
    }

    // Subtle tire wear tracks crossing Z
    for (const [cx, span] of [[0.24, 0.16], [0.64, 0.16]] as const) {
      const tg = ctx.createLinearGradient(w * cx, 0, w * (cx + span), 0);
      tg.addColorStop(0, 'rgba(118, 108, 90, 0)');
      tg.addColorStop(0.5, 'rgba(116, 106, 88, 0.11)');
      tg.addColorStop(1, 'rgba(118, 108, 90, 0)');
      ctx.fillStyle = tg;
      ctx.fillRect(w * cx, 0, w * span, h);
    }

    // Subtle concrete apron expansion joints
    ctx.fillStyle = 'rgba(114, 105, 90, 0.26)';
    ctx.fillRect(0, Math.floor(h * 0.34), w, 2);
    ctx.fillRect(0, Math.floor(h * 0.68), w, 2);
    ctx.fillRect(Math.floor(w * 0.52), 0, 2, h);

    // Painted subtle white stop stripe on outer approach side (+Z => bottom of canvas)
    ctx.fillStyle = 'rgba(238, 234, 224, 0.42)';
    ctx.fillRect(w * 0.08, h * 0.86, w * 0.84, 5);
  });

  const bumpCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#848484';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7200; i += 1) {
      const v = Math.floor(108 + rand() * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 1);
    }
  });

  const roughCanvas = makeCanvas(size, size, (ctx, w, h) => {
    ctx.fillStyle = '#ededed';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2800; i += 1) {
      const v = Math.floor(215 + rand() * 38);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2);
    }
  });

  return {
    map: canvasToTexture(colorCanvas, true, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping),
    bumpMap: canvasToTexture(bumpCanvas, false, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping),
    roughnessMap: canvasToTexture(roughCanvas, false, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping),
  };
}

function createCollegeMonumentSignTexture(): THREE.CanvasTexture {
  const rand = createRng(8623);
  return makeCanvasTexture(1024, 340, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#782b24');
    bg.addColorStop(0.5, '#6e2520');
    bg.addColorStop(1.0, '#5c1d18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 2000; i += 1) {
      const a = 0.04 + rand() * 0.04;
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,240,220,${a})` : `rgba(28,8,6,${a})`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2);
    }

    ctx.strokeStyle = '#d4af68';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.strokeStyle = '#ede4d2';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    ctx.fillStyle = '#f5efe1';
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOVERNMENT', w / 2, 102);
    ctx.fillText('ENGINEERING COLLEGE', w / 2, 174);

    ctx.fillStyle = '#e4c27c';
    ctx.font = 'bold 50px sans-serif';
    ctx.fillText('SHEIKHPURA', w / 2, 248);
  });
}

function createBlueNoticeTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(256, 300, (ctx, w, h) => {
    ctx.fillStyle = '#f2f0ea';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2d579a';
    ctx.fillRect(10, 10, w - 20, h * 0.60);
    ctx.strokeStyle = '#1f3f72';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#eef4ff';
    ctx.fillRect(36, 42, w - 72, 16);
    ctx.fillRect(52, 76, w - 104, 12);
    ctx.fillRect(42, 106, w - 84, 10);
    ctx.fillRect(62, 132, w - 124, 10);

    ctx.fillStyle = '#334866';
    ctx.fillRect(34, 212, w - 68, 12);
    ctx.fillRect(46, 238, w - 92, 10);
    ctx.fillRect(58, 260, w - 116, 8);
  });
}

function createSecurityPlateTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(256, 80, (ctx, w, h) => {
    ctx.fillStyle = '#6f2722';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e7ddc8';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#f4eee0';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SECURITY', w / 2, h / 2 + 2);
  });
}

function createContactShadowTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const steps = 16;
    for (let i = 0; i < steps; i += 1) {
      const t = i / (steps - 1);
      const pad = t * 28;
      const radius = 14 + (1 - t) * 18;
      const alpha = (1 - t) * (1 - t) * 0.14;
      ctx.fillStyle = `rgba(22, 18, 14, ${alpha.toFixed(4)})`;
      ctx.beginPath();
      ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, radius);
      ctx.fill();
    }
  });
}

function createScaledBoxGeometry(w: number, h: number, d: number, tileSize = 1.6): THREE.BoxGeometry {
  const geom = new THREE.BoxGeometry(w, h, d);
  const uv = geom.getAttribute('uv');
  const dims: readonly [number, number][] = [
    [d / tileSize, h / tileSize],
    [d / tileSize, h / tileSize],
    [w / tileSize, d / tileSize],
    [w / tileSize, d / tileSize],
    [w / tileSize, h / tileSize],
    [w / tileSize, h / tileSize],
  ];
  for (let face = 0; face < 6; face += 1) {
    const [su, sv] = dims[face]!;
    for (let v = 0; v < 4; v += 1) {
      const idx = face * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geom;
}

function createVerticalWallBox(w: number, h: number, d: number, tileU = 2.0): THREE.BoxGeometry {
  const geom = new THREE.BoxGeometry(w, h, d);
  const uv = geom.getAttribute('uv');
  const dims: readonly [number, number][] = [
    [d / tileU, 1],
    [d / tileU, 1],
    [w / tileU, 0],
    [w / tileU, 0],
    [w / tileU, 1],
    [w / tileU, 1],
  ];
  for (let face = 0; face < 6; face += 1) {
    const [su, sv] = dims[face]!;
    for (let v = 0; v < 4; v += 1) {
      const idx = face * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, sv === 0 ? 0.55 : uv.getY(idx));
    }
  }
  uv.needsUpdate = true;
  return geom;
}

/**
 * Extrudes a 2D [x, z] polygon vertically from yBottom to yTop cleanly with mitered corners.
 */
function addPolygonPrism(
  parent: THREE.Object3D,
  pts: readonly Pt2[],
  yBottom: number,
  yTop: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
  uvScale = 1.6,
): THREE.Mesh {
  const shape = new THREE.Shape();
  pts.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: yTop - yBottom,
    bevelEnabled: false,
  });
  geom.rotateX(-Math.PI * 0.5);
  geom.translate(0, yBottom, 0);
  geom.computeVertexNormals();

  // World-space box-ish UV rescaling so textures stay meter-proportional
  const pos = geom.getAttribute('position');
  const norm = geom.getAttribute('normal');
  const uv = geom.getAttribute('uv');
  for (let i = 0; i < pos.count; i += 1) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ny > 0.6) {
      uv.setXY(i, x / uvScale, z / uvScale);
    } else if (nx > 0.6) {
      uv.setXY(i, z / uvScale, (y - yBottom) / Math.max(0.2, yTop - yBottom));
    } else {
      uv.setXY(i, x / uvScale, (y - yBottom) / Math.max(0.2, yTop - yBottom));
    }
  }
  uv.needsUpdate = true;

  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  geom.clearGroups();
  parent.add(mesh);
  return mesh;
}

function addMesh(
  parent: THREE.Object3D,
  geom: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  geom.clearGroups();
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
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
  tileSize?: number,
): THREE.Mesh {
  const geom = tileSize ? createScaledBoxGeometry(w, h, d, tileSize) : new THREE.BoxGeometry(w, h, d);
  return addMesh(parent, geom, x, y, z, mat, castShadow, receiveShadow);
}

function addWallBox(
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
  tileU = 2.0,
): THREE.Mesh {
  return addMesh(parent, createVerticalWallBox(w, h, d, tileU), x, y, z, mat, castShadow, receiveShadow);
}

function addCylinder(
  parent: THREE.Object3D,
  rTop: number,
  rBottom: number,
  h: number,
  radialSegments: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  return addMesh(
    parent,
    new THREE.CylinderGeometry(rTop, rBottom, h, radialSegments),
    x,
    y,
    z,
    mat,
    castShadow,
    receiveShadow,
  );
}

function addContactShadow(
  parent: THREE.Object3D,
  w: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  rotY = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.rotation.z = -rotY;
  mesh.position.set(x, y, z);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 2;
  parent.add(mesh);
  return mesh;
}

/**
 * Adds a vertical wall segment or trim band centered along the horizontal edge (x1,z1) -> (x2,z2),
 * optionally offset outward along the edge's right-hand normal (`+Z` when traveling `+X`).
 */
function addEdgeBand(
  parent: THREE.Object3D,
  p1: Pt2,
  p2: Pt2,
  yBottom: number,
  yTop: number,
  thickness: number,
  outwardOffset: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
  verticalUv = false,
): THREE.Mesh {
  const dx = p2[0] - p1[0];
  const dz = p2[1] - p1[1];
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);
  // Outward normal facing +Z when moving from -X to +X
  const nx = -dz / len;
  const nz = dx / len;
  const cx = (p1[0] + p2[0]) * 0.5 + nx * outwardOffset;
  const cz = (p1[1] + p2[1]) * 0.5 + nz * outwardOffset;
  const h = yTop - yBottom;
  const geom = verticalUv
    ? createVerticalWallBox(len, h, thickness, 2.0)
    : createScaledBoxGeometry(len, h, thickness, 1.6);
  const mesh = addMesh(parent, geom, cx, yBottom + h * 0.5, cz, mat, castShadow, receiveShadow);
  mesh.rotation.y = -angle;
  return mesh;
}

/**
 * Adds a raised parapet lip running cleanly along a closed polygon edge loop.
 */
function addParapetLoop(
  parent: THREE.Object3D,
  pts: readonly Pt2[],
  yBottom: number,
  yTop: number,
  thickness: number,
  mat: THREE.Material,
): void {
  const n = pts.length;
  for (let i = 0; i < n; i += 1) {
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % n]!;
    addEdgeBand(parent, p1, p2, yBottom, yTop, thickness, -thickness * 0.5, mat, true, true, false);
  }
}

/**
 * Helper to create a group aligned with a wall edge (local +X along p1->p2, local +Z outward).
 */
function createEdgeFrame(p1: Pt2, p2: Pt2, t = 0.5, outwardOffset = 0): THREE.Group {
  const dx = p2[0] - p1[0];
  const dz = p2[1] - p1[1];
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);
  const nx = -dz / len;
  const nz = dx / len;
  const g = new THREE.Group();
  g.position.set(p1[0] + dx * t + nx * outwardOffset, 0, p1[1] + dz * t + nz * outwardOffset);
  g.rotation.y = -angle;
  return g;
}

function buildApronAndCurbs(root: THREE.Group, mats: GateMaterials): void {
  // Main concrete road apron matching campus approach road height & tone
  addBox(root, 5.2, 0.044, 3.84, 0, 0.022, 0, mats.road, false, true);

  // Subtle beveled entry/exit transition lips so there is no sharp step against outer road
  for (const sz of [-1, 1]) {
    const lip = addBox(root, 5.2, 0.026, 0.14, 0, 0.013, sz * 1.93, mats.road, false, true);
    lip.rotation.x = sz * 0.14;
  }

  // Dedicated concrete walkway strip running through the covered pedestrian gate (x ∈ [-2.92, -1.64])
  addBox(root, 1.32, 0.058, 3.68, -2.28, 0.029, -0.02, mats.walkway, false, true, 1.2);
  // Crisp chamfered kerb edge between pedestrian path and vehicular carriageway
  addBox(root, 0.12, 0.09, 1.54, -1.60, 0.045, 1.12, mats.copingStone, false, true, 0.9);
  addBox(root, 0.12, 0.09, 1.52, -1.60, 0.045, -1.08, mats.copingStone, false, true, 0.9);

  // Right road kerb bordering the carriageway
  for (let i = 0; i < 2; i += 1) {
    const cz = i === 0 ? 1.12 : -1.08;
    addBox(root, 0.14, 0.10, 1.52, 2.26, 0.05, cz, mats.copingStone, false, true, 0.9);
  }

  // Flush dark steel track strip & center drop-bolt receiver under closed main double gate
  addBox(root, 3.62, 0.014, 0.08, 0.28, 0.048, 0.14, mats.wroughtIron, false, true);
  addBox(root, 0.14, 0.018, 0.15, 0.28, 0.050, 0.14, mats.wroughtIron, false, true);
}

/**
 * Adds a maroon-framed barred horizontal observation window in local frame (outward = +Z).
 */
function buildObservationWindow(
  parent: THREE.Object3D,
  centerY: number,
  width: number,
  height: number,
  mats: GateMaterials,
): void {
  const frameT = 0.065;
  const frameD = 0.075;

  // Deep interior cavity & reflective glazing recessed slightly into the wall face
  addBox(parent, width, height, 0.04, 0, centerY, -0.012, mats.windowCavity, false, false);
  addBox(parent, width - 0.05, height - 0.05, 0.014, 0, centerY, 0.008, mats.glass, false, false);

  // Bold maroon painted window frame surround (matches reference drone photo!)
  addBox(parent, width + frameT * 2, frameT, frameD, 0, centerY + height * 0.5 + frameT * 0.5, 0.022, mats.gateMaroon);
  addBox(parent, width + frameT * 2, frameT, frameD, 0, centerY - height * 0.5 - frameT * 0.5, 0.022, mats.gateMaroon);
  addBox(parent, frameT, height, frameD, -width * 0.5 - frameT * 0.5, centerY, 0.022, mats.gateMaroon);
  addBox(parent, frameT, height, frameD, width * 0.5 + frameT * 0.5, centerY, 0.022, mats.gateMaroon);

  // Narrow concrete sill lip + subtle top drip ledge
  addBox(parent, width + 0.20, 0.045, 0.14, 0, centerY - height * 0.5 - frameT - 0.018, 0.048, mats.copingStone, true, true, 0.9);
  addBox(parent, width + 0.24, 0.045, 0.18, 0, centerY + height * 0.5 + frameT + 0.032, 0.062, mats.copingStone, true, true, 0.9);

  // Vertical mullions & slender horizontal security grille bars
  const vCount = 4;
  for (let i = 1; i < vCount; i += 1) {
    const gx = -width * 0.5 + (width / vCount) * i;
    addBox(parent, i === 2 ? 0.028 : 0.016, height - 0.02, 0.022, gx, centerY, 0.026, mats.gateMaroon, false, false);
  }
  for (const gy of [-0.22, 0.22]) {
    addBox(parent, width - 0.02, 0.015, 0.016, 0, centerY + gy * height, 0.028, mats.wroughtIron, false, false);
  }
}

/**
 * Builds one maroon barred steel gate leaf extending from local x=0 along `dir * width`.
 * Matches the clean 2-bay-per-leaf (4 bays total) maroon barred design in shkDrone15.png / shkDrone4.png.
 */
function buildMaroonBarredLeaf(
  parent: THREE.Object3D,
  width: number,
  bottomY: number,
  topY: number,
  dir: 1 | -1,
  bays: 1 | 2,
  barsPerBay: number,
  mats: GateMaterials,
): void {
  const leafH = topY - bottomY;
  const cx = dir * (width * 0.5);
  const frameD = 0.048;
  const stileT = 0.068;
  const topRailH = 0.072;
  const botRailH = 0.078;

  // Heavy perimeter maroon steel frame
  addBox(parent, width, topRailH, frameD, cx, topY - topRailH * 0.5, 0, mats.gateMaroon);
  addBox(parent, width, botRailH, frameD, cx, bottomY + botRailH * 0.5, 0, mats.gateMaroon);
  addBox(parent, stileT, leafH, frameD, dir * (stileT * 0.5), bottomY + leafH * 0.5, 0, mats.gateMaroon);
  addBox(parent, stileT, leafH, frameD, dir * (width - stileT * 0.5), bottomY + leafH * 0.5, 0, mats.gateMaroon);

  // Subtle low kick band reinforcing the lower portion of the frame
  const kickTopY = bottomY + botRailH + 0.14;
  addBox(parent, width - stileT * 2, 0.14, 0.020, cx, bottomY + botRailH + 0.07, 0, mats.gateMaroon);
  addBox(parent, width - stileT, 0.042, frameD - 0.004, cx, kickTopY, 0, mats.gateMaroon);

  // Interior vertical bay dividers & slender vertical see-through bars
  const innerStart = stileT;
  const innerSpan = width - stileT * 2;
  const bayW = innerSpan / bays;
  const barSpanH = topY - topRailH - kickTopY;
  const barMidY = kickTopY + barSpanH * 0.5;
  const midRailY = kickTopY + barSpanH * 0.48;

  for (let b = 0; b < bays; b += 1) {
    if (b > 0) {
      const divX = dir * (innerStart + bayW * b);
      addBox(parent, 0.064, leafH - topRailH - botRailH, frameD, divX, bottomY + leafH * 0.5, 0, mats.gateMaroon);
    }

    const bayLeft = innerStart + bayW * b;
    // Slender horizontal cross-tie bar inside each bay
    addBox(parent, bayW, 0.026, 0.026, dir * (bayLeft + bayW * 0.5), midRailY, 0, mats.gateMaroon);

    // Closely spaced slender vertical maroon bars (reads light/airy between heavy maroon frames!)
    for (let i = 1; i < barsPerBay; i += 1) {
      const bx = dir * (bayLeft + (bayW / barsPerBay) * i);
      addBox(parent, 0.020, barSpanH, 0.020, bx, barMidY, 0, mats.gateMaroon);
    }
  }

  // Hinge wrap straps & forged dark-iron barrel pins at x = 0
  for (const hy of [bottomY + 0.28, topY - 0.28]) {
    addBox(parent, 0.12, 0.042, frameD + 0.014, dir * 0.055, hy, 0, mats.wroughtIron);
    addCylinder(parent, 0.022, 0.022, 0.062, 8, 0, hy, 0, mats.wroughtIron);
  }

  // Meeting-stile lock housing, handle & vertical drop cane bolt
  const latchX = dir * (width - 0.09);
  addBox(parent, 0.09, 0.19, frameD + 0.016, latchX, midRailY, 0, mats.wroughtIron);
  for (const hz of [-1, 1]) {
    addBox(parent, 0.016, 0.14, 0.016, dir * (width - 0.08), midRailY, hz * 0.052, mats.wroughtIron, false, false);
  }
  addCylinder(parent, 0.009, 0.009, 0.52, 6, dir * (width - 0.06), bottomY + 0.25, -0.036, mats.wroughtIron, false, false);

  // Small steel support wheel under outer meeting corner of wide main leaves
  if (bays === 2) {
    const wx = dir * (width - 0.15);
    addBox(parent, 0.048, 0.042, 0.034, wx, bottomY - 0.015, 0, mats.wroughtIron, false, false);
    const wheel = addCylinder(parent, 0.032, 0.032, 0.022, 10, wx, 0.072, 0, mats.wroughtIron, false, false);
    wheel.rotation.x = Math.PI * 0.5;
  }
}

/**
 * Left side: splayed ivory guardhouse + covered pedestrian entry bay under a single continuous flat white roof.
 * Matched to shkDrone15.png / shkDrone4.png.
 */
function buildLeftGuardhouseComplex(root: THREE.Group, mats: GateMaterials): void {
  // Guardhouse enclosed room footprint (west to east inner wall at x = -2.92)
  // CCW in [x, -z] shape space corresponds to CW visually? Let's define in [x, z] order traveling around +Z front:
  const roomPoly: readonly Pt2[] = [
    [-5.00, -1.60], // back-west
    [-5.00, 0.86],  // front-west
    [-4.60, 0.86],  // front flat return corner
    [-3.02, 0.26],  // splayed inner front corner
    [-2.92, 0.26],  // east front jamb corner
    [-2.92, -1.60], // back-east
  ];

  // Full roof polygon spanning guardhouse + covered pedestrian gate opening (x up to -1.52)
  const roofPoly: readonly Pt2[] = [
    [-5.08, -1.68],
    [-5.08, 0.94],
    [-4.58, 0.94],
    [-3.00, 0.34],
    [-1.44, 0.34],
    [-1.44, -1.68],
  ];

  // Grounding contact shadow beneath guardhouse + covered pedestrian bay
  addContactShadow(root, 4.2, 3.3, -3.28, 0.008, -0.35, mats.contactShadow);

  // Stepped stone/concrete base plinth
  const plinthPoly: readonly Pt2[] = [
    [-5.07, -1.66],
    [-5.07, 0.93],
    [-4.58, 0.93],
    [-3.00, 0.33],
    [-2.86, 0.33],
    [-2.86, -1.66],
  ];
  addPolygonPrism(root, plinthPoly, -0.04, 0.24, mats.plinthStone, true, true, 1.3);

  // Ivory plastered main room volume
  addPolygonPrism(root, roomPoly, 0.24, 2.04, mats.wallIvory, true, true, 1.8);
  // Ivory upper frieze wall core (behind red band)
  addPolygonPrism(root, roomPoly, 2.04, 2.30, mats.wallIvory, true, true, 1.8);

  // Red horizontal dado stripe along lower wall & continuous upper terracotta-red frieze band
  for (let i = 0; i < roomPoly.length; i += 1) {
    const p1 = roomPoly[i]!;
    const p2 = roomPoly[(i + 1) % roomPoly.length]!;
    addEdgeBand(root, p1, p2, 0.24, 0.36, 0.030, 0.014, mats.redBand, false, true);
    addEdgeBand(root, p1, p2, 2.04, 2.28, 0.036, 0.016, mats.redBand, false, true);
  }

  // Vertical terracotta-red corner pilasters framing the guardhouse corners
  for (const [px, pz, pw, pd] of [
    [-4.96, 0.84, 0.20, 0.20],
    [-4.60, 0.85, 0.19, 0.19],
    [-2.96, 0.24, 0.20, 0.22],
    [-4.96, -1.56, 0.20, 0.20],
    [-2.96, -1.56, 0.20, 0.20],
  ] as const) {
    addBox(root, pw, 2.06, pd, px, 0.24 + 1.03, pz, mats.redBand, true, true, 1.2);
  }

  // Covered pedestrian bay piers (open walkthrough between x = -2.92 and x = -1.64!)
  // East main gate pier (supports left side of main vehicular gate & covered bay roof)
  addBox(root, 0.36, 0.28, 0.42, -1.64, 0.10, 0.14, mats.plinthStone, true, true, 1.0);
  addWallBox(root, 0.30, 2.06, 0.34, -1.64, 0.24 + 1.03, 0.14, mats.wallIvory, true, true, 1.4);
  // Red pilaster wrapping front/sides of left main gate pier
  addBox(root, 0.22, 2.06, 0.04, -1.64, 0.24 + 1.03, 0.315, mats.redBand, false, true, 1.1);
  addBox(root, 0.04, 2.06, 0.22, -1.48, 0.24 + 1.03, 0.14, mats.redBand, false, true, 1.1);

  // Rear east corner pier supporting back of the covered pedestrian roof
  addBox(root, 0.36, 0.28, 0.36, -1.64, 0.10, -1.44, mats.plinthStone, true, true, 1.0);
  addWallBox(root, 0.30, 2.06, 0.30, -1.64, 0.24 + 1.03, -1.44, mats.wallIvory, true, true, 1.4);
  addBox(root, 0.22, 2.06, 0.04, -1.64, 0.24 + 1.03, -1.60, mats.redBand, false, true, 1.1);

  // Continuous front, east & rear lintel beams spanning cleanly above the pedestrian passage (clear height 1.98m)
  addBox(root, 1.48, 0.30, 0.32, -2.26, 2.15, 0.14, mats.wallIvory, true, true, 1.4);
  addBox(root, 1.50, 0.24, 0.04, -2.26, 2.16, 0.31, mats.redBand, false, true, 1.2);
  addBox(root, 1.48, 0.30, 0.30, -2.26, 2.15, -1.44, mats.wallIvory, true, true, 1.4);
  addBox(root, 1.50, 0.24, 0.04, -2.26, 2.16, -1.60, mats.redBand, false, true, 1.2);
  addBox(root, 0.30, 0.30, 1.90, -1.64, 2.15, -0.65, mats.wallIvory, true, true, 1.4);
  addBox(root, 0.04, 0.24, 1.90, -1.48, 2.16, -0.65, mats.redBand, false, true, 1.2);

  // Flat white overhanging roof slab + weathered roof deck + continuous crisp white parapet lip
  addPolygonPrism(root, roofPoly, 2.28, 2.46, mats.roofWhite, true, true, 1.8);
  addPolygonPrism(root, roofPoly, 2.46, 2.49, mats.roofDeckLeft, false, true, 2.2);
  addParapetLoop(root, roofPoly, 2.46, 2.62, 0.11, mats.roofWhite);

  // Small modest corner bulkhead/cap lamp perched above left gate pier (matching drone highlight)
  addCylinder(root, 0.06, 0.075, 0.05, 8, -1.58, 2.645, 0.22, mats.wroughtIron, true, false);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.globe);
  lamp.position.set(-1.58, 2.71, 0.22);
  root.add(lamp);

  // Splayed front observation window facing down the incoming approach road
  const frontEdgeA: Pt2 = [-4.60, 0.86];
  const frontEdgeB: Pt2 = [-3.02, 0.26];
  const winFrame = createEdgeFrame(frontEdgeA, frontEdgeB, 0.50, 0.004);
  buildObservationWindow(winFrame, 1.32, 0.96, 0.64, mats);
  // Crisp small SECURITY enamel plate neatly mounted above window hood
  const secPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.16), mats.securityPlate);
  secPlate.position.set(0, 1.87, 0.015);
  winFrame.add(secPlate);
  root.add(winFrame);

  // Secondary pedestrian-facing inner observation window on x = -2.92 (facing +X into walkthrough)
  const sideWinFrame = new THREE.Group();
  sideWinFrame.position.set(-2.916, 0, -0.58);
  sideWinFrame.rotation.y = Math.PI * 0.5;
  buildObservationWindow(sideWinFrame, 1.32, 0.68, 0.58, mats);
  root.add(sideWinFrame);

  // Rear campus-facing modest cabin door + rain hood + grounded step
  const doorX = -4.02;
  const doorZ = -1.60;
  addBox(root, 0.78, 1.70, 0.08, doorX, 0.24 + 0.85, doorZ - 0.01, mats.copingStone, true, true, 1.0);
  addBox(root, 0.68, 1.60, 0.04, doorX, 0.24 + 0.81, doorZ - 0.032, mats.doorWood, false, true, 1.0);
  addBox(root, 0.46, 0.56, 0.018, doorX, 0.24 + 0.44, doorZ - 0.052, mats.gateMaroon, false, true);
  addBox(root, 0.46, 0.58, 0.018, doorX, 0.24 + 1.15, doorZ - 0.052, mats.gateMaroon, false, true);
  addBox(root, 0.025, 0.11, 0.025, doorX + 0.22, 0.24 + 0.82, doorZ - 0.056, mats.gateBrass, false, false);
  addBox(root, 0.94, 0.05, 0.24, doorX, 0.24 + 1.75, doorZ - 0.12, mats.copingStone, true, true, 0.9);
  addBox(root, 0.88, 0.14, 0.26, doorX, 0.07, doorZ - 0.16, mats.plinthStone, true, true, 0.9);

  // Modest rainwater downpipe neatly tucked at outer west-rear corner
  addCylinder(root, 0.028, 0.028, 2.38, 8, -5.06, 1.19, -1.52, mats.drainPipe, true, true);
  for (const py of [0.68, 1.54]) {
    addBox(root, 0.08, 0.03, 0.07, -5.02, py, -1.52, mats.wroughtIron, false, false);
  }

  // Maroon barred double-leaf pedestrian gate slightly ajar inward (matches shkDrone15.png!)
  const pedLeft = new THREE.Group();
  pedLeft.position.set(-2.82, 0, 0.14);
  pedLeft.rotation.y = 0.22;
  buildMaroonBarredLeaf(pedLeft, 0.48, 0.11, 1.58, 1, 1, 5, mats);
  root.add(pedLeft);

  const pedRight = new THREE.Group();
  pedRight.position.set(-1.82, 0, 0.14);
  pedRight.rotation.y = -0.58;
  buildMaroonBarredLeaf(pedRight, 0.48, 0.11, 1.58, -1, 1, 5, mats);
  root.add(pedRight);
}

/**
 * Right side: narrow red-pilaster security/panel bay + splayed ivory flat-roofed wall monument wing.
 * Matched to shkDrone15.png / shkDrone4.png.
 */
function buildRightMonumentComplex(root: THREE.Group, mats: GateMaterials): void {
  const wingPoly: readonly Pt2[] = [
    [2.04, -1.35], // back-west
    [2.04, 0.26],  // front-west main gate pier edge
    [3.02, 0.26],  // end of narrow bay / start of splay
    [4.98, 0.94],  // outer front splay corner
    [5.38, 0.94],  // outer straight return corner
    [5.38, -1.35], // back-east
  ];

  const roofPoly: readonly Pt2[] = [
    [1.96, -1.43],
    [1.96, 0.34],
    [3.00, 0.34],
    [4.96, 1.02],
    [5.46, 1.02],
    [5.46, -1.43],
  ];

  const plinthPoly: readonly Pt2[] = [
    [1.99, -1.40],
    [1.99, 0.32],
    [3.00, 0.32],
    [4.97, 1.00],
    [5.44, 1.00],
    [5.44, -1.40],
  ];

  addContactShadow(root, 4.1, 3.0, 3.72, 0.008, -0.20, mats.contactShadow);

  // Grounded stone plinth
  addPolygonPrism(root, plinthPoly, -0.04, 0.24, mats.plinthStone, true, true, 1.3);

  // Ivory plastered masonry body
  addPolygonPrism(root, wingPoly, 0.24, 2.20, mats.wallIvory, true, true, 1.8);

  // Continuous horizontal lower dado band & upper terracotta-red frieze band
  for (let i = 0; i < wingPoly.length; i += 1) {
    const p1 = wingPoly[i]!;
    const p2 = wingPoly[(i + 1) % wingPoly.length]!;
    addEdgeBand(root, p1, p2, 0.24, 0.36, 0.030, 0.014, mats.redBand, false, true);
    addEdgeBand(root, p1, p2, 1.98, 2.20, 0.036, 0.016, mats.redBand, false, true);
  }

  // Vertical terracotta-red corner pilasters framing the main gate pier, narrow bay & splayed wall
  for (const [px, pz, pw, pd] of [
    [2.11, 0.24, 0.19, 0.22],
    [2.97, 0.24, 0.18, 0.22],
    [4.96, 0.92, 0.18, 0.18],
    [5.35, 0.92, 0.16, 0.18],
    [5.35, -1.32, 0.18, 0.18],
    [2.11, -1.32, 0.18, 0.18],
  ] as const) {
    addBox(root, pw, 1.98, pd, px, 0.24 + 0.99, pz, mats.redBand, true, true, 1.2);
  }

  // Flat white overhanging roof slab + slightly weathered concrete roof deck + white parapet
  addPolygonPrism(root, roofPoly, 2.18, 2.36, mats.roofWhite, true, true, 1.8);
  addPolygonPrism(root, roofPoly, 2.36, 2.39, mats.roofDeckRight, false, true, 2.0);
  addParapetLoop(root, roofPoly, 2.36, 2.52, 0.11, mats.roofWhite);

  // Small modest corner roof lamp above the right main gate pier (mirrors left corner lamp)
  addCylinder(root, 0.06, 0.075, 0.05, 8, 2.10, 2.545, 0.22, mats.wroughtIron, true, false);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.globe);
  lamp.position.set(2.10, 2.61, 0.22);
  root.add(lamp);

  // Narrow inner recessed arched-top electrical/security panel door (x = 2.54, z = 0.26)
  const panelX = 2.54;
  const panelZ = 0.275;
  addBox(root, 0.44, 1.26, 0.032, panelX, 0.36 + 0.63, panelZ, mats.meterPanel, false, true);
  // Subtle rounded arched top head echoing the arched niche visible in shkDrone4.png
  const arch = addCylinder(root, 0.22, 0.22, 0.032, 14, panelX, 1.62, panelZ, mats.meterPanel, false, true);
  arch.rotation.x = Math.PI * 0.5;
  // Dark recessed inner meter window & small steel latch handle
  addBox(root, 0.24, 0.36, 0.018, panelX, 1.40, panelZ + 0.014, mats.windowCavity, false, false);
  addBox(root, 0.025, 0.10, 0.022, panelX + 0.13, 1.02, panelZ + 0.020, mats.wroughtIron, false, false);
  // White plinth molding band under panel
  addBox(root, 0.54, 0.04, 0.06, panelX, 0.38, panelZ + 0.01, mats.flatIvory, false, true);

  // Splayed front monument signboard ("GOVERNMENT ENGINEERING COLLEGE / SHEIKHPURA")
  const splayA: Pt2 = [3.02, 0.26];
  const splayB: Pt2 = [4.98, 0.94];
  const signFrame = createEdgeFrame(splayA, splayB, 0.50, 0.022);
  addBox(signFrame, 1.58, 0.54, 0.032, 0, 1.18, 0, mats.flatIvory, true, true, 1.0);
  addBox(signFrame, 1.50, 0.48, 0.028, 0, 1.18, 0.014, mats.wroughtIron, false, false);
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.44), mats.sign);
  frontSign.position.set(0, 1.18, 0.030);
  signFrame.add(frontSign);
  root.add(signFrame);

  // Restrained campus-facing wall panel on -Z face (keeps back side refined from inside courtyard)
  addBox(root, 1.88, 0.04, 0.028, 3.72, 1.62, -1.365, mats.flatIvory, false, true);
  addBox(root, 1.88, 0.04, 0.028, 3.72, 0.62, -1.365, mats.flatIvory, false, true);
  addBox(root, 0.04, 1.04, 0.028, 2.78, 1.12, -1.365, mats.flatIvory, false, true);
  addBox(root, 0.04, 1.04, 0.028, 4.66, 1.12, -1.365, mats.flatIvory, false, true);
}

/**
 * Outer perimeter wall end piers (aligned to PERIMETER_WALL at x = ±5.72, z = -0.05)
 * and clean ivory stub walls joining both wings to the compound wall.
 */
function buildPerimeterJoins(root: THREE.Group, mats: GateMaterials): void {
  // End piers matched to collegeGround.ts compound wall height (wallH = 1.65, pier top ~1.99)
  for (const sx of [-1, 1] as const) {
    const px = sx * 5.72;
    const pz = -0.05;
    addContactShadow(root, 1.05, 1.05, px, 0.008, pz, mats.contactShadow);
    addWallBox(root, 0.64, 0.36, 0.64, px, 0.14, pz, mats.plinthStone, true, true, 1.0);
    addWallBox(root, 0.56, 1.54, 0.56, px, 0.32 + 0.77, pz, mats.wallIvory, true, true, 1.2);
    addBox(root, 0.68, 0.12, 0.68, px, 1.92, pz, mats.copingStone, true, true, 0.9);
  }

  // Left stub wall joining west end pier (-5.72) to guardhouse west wall (-5.00)
  const leftW = 0.76;
  const leftCx = -5.36;
  const sz = -0.05;
  addContactShadow(root, leftW + 0.25, 0.84, leftCx, 0.008, sz, mats.contactShadow);
  addWallBox(root, leftW, 0.36, 0.50, leftCx, 0.14, sz, mats.plinthStone, true, true, 1.0);
  addWallBox(root, leftW, 1.32, 0.38, leftCx, 0.32 + 0.66, sz, mats.wallIvory, true, true, 1.2);
  addBox(root, leftW + 0.04, 0.12, 0.48, leftCx, 1.70, sz, mats.copingStone, true, true, 0.9);

  // Subtle small blue/white institutional notice plaque on left stub wall (seen in shkDrone15/4.png)
  const notice = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.49), mats.noticeBlue);
  notice.position.set(leftCx - 0.02, 1.12, sz + 0.194);
  root.add(notice);

  // Short right stub wall joining right wing east face (+5.38) to east end pier (+5.72)
  const rightCx = 5.55;
  addWallBox(root, 0.38, 0.36, 0.50, rightCx, 0.14, sz, mats.plinthStone, true, true, 1.0);
  addWallBox(root, 0.38, 1.32, 0.38, rightCx, 0.32 + 0.66, sz, mats.wallIvory, true, true, 1.2);
  addBox(root, 0.42, 0.12, 0.48, rightCx, 1.70, sz, mats.copingStone, true, true, 0.9);
}

function addThinWire(
  parent: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3,
  sag: number,
  radius: number,
  mat: THREE.Material,
): void {
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const geom = new THREE.TubeGeometry(curve, 12, radius, 5, false);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
}

/**
 * Slender utility poles flanking outer left & right wings (strictly inside 12x4 footprint),
 * matched closely to shkDrone15.png & shkDrone4.png without cluttering center Admin sightline.
 */
function buildUtilityPoles(root: THREE.Group, mats: GateMaterials): void {
  // 1. Right thin dark steel pole standing just in front of the right splayed monument wing
  const rx = 4.46;
  const rz = 1.34;
  addCylinder(root, 0.08, 0.10, 0.18, 8, rx, 0.05, rz, mats.concretePole, true, true);
  addCylinder(root, 0.028, 0.044, 4.90, 8, rx, 2.45, rz, mats.wroughtIron, true, true);
  // Small cross-arm bracket & two tiny porcelain insulators
  addBox(root, 0.46, 0.032, 0.032, rx, 4.58, rz, mats.wroughtIron, true, false);
  for (const ix of [-0.18, 0.18]) {
    addCylinder(root, 0.018, 0.022, 0.055, 6, rx + ix, 4.62, rz, mats.insulator, false, false);
  }
  // Small wall service box & slender drop cable curving cleanly to right wing parapet corner
  addBox(root, 0.10, 0.16, 0.07, rx, 2.55, rz - 0.04, mats.meterPanel, false, false);
  addThinWire(
    root,
    new THREE.Vector3(rx - 0.18, 4.62, rz),
    new THREE.Vector3(4.92, 2.52, 0.98),
    0.16,
    0.009,
    mats.wroughtIron,
  );
  addThinWire(
    root,
    new THREE.Vector3(rx + 0.18, 4.62, rz),
    new THREE.Vector3(5.32, 2.52, 0.96),
    0.18,
    0.009,
    mats.wroughtIron,
  );

  // 2. Left shorter spun-concrete distribution pole with tiny steel cross-arm & 3 insulators
  const lcx = -4.18;
  const lcz = 1.56;
  addCylinder(root, 0.08, 0.10, 0.16, 8, lcx, 0.04, lcz, mats.plinthStone, true, true);
  addCylinder(root, 0.036, 0.052, 3.55, 8, lcx, 1.775, lcz, mats.concretePole, true, true);
  addBox(root, 0.56, 0.036, 0.036, lcx, 3.30, lcz, mats.wroughtIron, true, false);
  for (const ix of [-0.24, 0, 0.24]) {
    addCylinder(root, 0.018, 0.024, 0.058, 6, lcx + ix, 3.35, lcz, mats.insulator, false, false);
  }

  // 3. Left taller thin steel stay pole slightly west with delicate angled guy wire to ground peg
  const lsx = -5.18;
  const lsz = 1.42;
  addCylinder(root, 0.075, 0.095, 0.16, 8, lsx, 0.04, lsz, mats.concretePole, true, true);
  addCylinder(root, 0.026, 0.040, 4.65, 8, lsx, 2.325, lsz, mats.wroughtIron, true, true);
  addBox(root, 0.36, 0.030, 0.030, lsx, 4.35, lsz, mats.wroughtIron, true, false);
  for (const ix of [-0.14, 0.14]) {
    addCylinder(root, 0.016, 0.020, 0.050, 6, lsx + ix, 4.39, lsz, mats.insulator, false, false);
  }
  // Thin angled stay wire anchored cleanly inside footprint edge
  addThinWire(
    root,
    new THREE.Vector3(lsx - 0.02, 4.05, lsz + 0.02),
    new THREE.Vector3(-5.64, 0.04, 1.66),
    0.0,
    0.007,
    mats.wroughtIron,
  );
  // Subtle wire spanning between left twin poles (never crossing the central gate opening)
  addThinWire(
    root,
    new THREE.Vector3(lsx + 0.14, 4.39, lsz),
    new THREE.Vector3(lcx - 0.24, 3.35, lcz),
    0.18,
    0.008,
    mats.wroughtIron,
  );
  addThinWire(
    root,
    new THREE.Vector3(lsx - 0.14, 4.39, lsz),
    new THREE.Vector3(-5.02, 2.62, 0.90),
    0.14,
    0.008,
    mats.wroughtIron,
  );
}

/**
 * Builds the GEC Sheikhpura main entrance gate (matched closely to shkDrone15.png & shkDrone4.png).
 * Footprint: 12 wide (X) x 4 deep (Z), grounded at y = 0, outer approach facing +Z.
 * Left splayed ivory guardhouse with terracotta-red bands & flat white roof covering pedestrian gate;
 * center 4-bay maroon barred double gate with no overhead arch; right splayed wall monument;
 * thin flanking utility poles at outer wings preserving camera clearances.
 */
export function buildGate(parent: THREE.Group): void {
  const root = new THREE.Group();
  root.name = 'gec-main-gate';
  parent.add(root);

  const wallTex = createIvoryWallTextures();
  const flatIvoryTex = createFlatPlasterTextures(8147, '#e6dfd0', 14, 0.06);
  const roofWhiteTex = createFlatPlasterTextures(8171, '#edeae2', 12, 0.05);
  const roofDeckLeftTex = createRoofDeckTextures(8191, '#eae7e1', '#b8b1a7', 0.16);
  const roofDeckRightTex = createRoofDeckTextures(8209, '#c7c0b7', '#8d857b', 0.30);
  const redBandTex = createRedBandTextures();
  const copingTex = createStoneCopingTextures();
  const plinthTex = createPlinthStoneTextures();
  const roadTex = createRoadApronTextures();
  const walkwayTex = createFlatPlasterTextures(8291, '#ccc3b0', 22, 0.12);
  const maroonSteelTex = createMaroonSteelTextures();

  const mats: GateMaterials = {
    wallIvory: new THREE.MeshStandardMaterial({
      map: wallTex.map,
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.014,
      roughnessMap: wallTex.roughnessMap,
      roughness: 0.90,
      metalness: 0.01,
    }),
    flatIvory: new THREE.MeshStandardMaterial({
      map: flatIvoryTex.map,
      bumpMap: flatIvoryTex.bumpMap,
      bumpScale: 0.010,
      roughnessMap: flatIvoryTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.01,
    }),
    roofWhite: new THREE.MeshStandardMaterial({
      map: roofWhiteTex.map,
      bumpMap: roofWhiteTex.bumpMap,
      bumpScale: 0.008,
      roughnessMap: roofWhiteTex.roughnessMap,
      roughness: 0.84,
      metalness: 0.01,
    }),
    roofDeckLeft: new THREE.MeshStandardMaterial({
      map: roofDeckLeftTex.map,
      bumpMap: roofDeckLeftTex.bumpMap,
      bumpScale: 0.018,
      roughnessMap: roofDeckLeftTex.roughnessMap,
      roughness: 0.94,
      metalness: 0.01,
    }),
    roofDeckRight: new THREE.MeshStandardMaterial({
      map: roofDeckRightTex.map,
      bumpMap: roofDeckRightTex.bumpMap,
      bumpScale: 0.022,
      roughnessMap: roofDeckRightTex.roughnessMap,
      roughness: 0.96,
      metalness: 0.01,
    }),
    redBand: new THREE.MeshStandardMaterial({
      map: redBandTex.map,
      bumpMap: redBandTex.bumpMap,
      bumpScale: 0.012,
      roughnessMap: redBandTex.roughnessMap,
      roughness: 0.82,
      metalness: 0.02,
    }),
    copingStone: new THREE.MeshStandardMaterial({
      map: copingTex.map,
      bumpMap: copingTex.bumpMap,
      bumpScale: 0.020,
      roughnessMap: copingTex.roughnessMap,
      roughness: 0.90,
      metalness: 0.01,
    }),
    plinthStone: new THREE.MeshStandardMaterial({
      map: plinthTex.map,
      bumpMap: plinthTex.bumpMap,
      bumpScale: 0.026,
      roughnessMap: plinthTex.roughnessMap,
      roughness: 0.94,
      metalness: 0.01,
    }),
    road: new THREE.MeshStandardMaterial({
      map: roadTex.map,
      bumpMap: roadTex.bumpMap,
      bumpScale: 0.016,
      roughnessMap: roadTex.roughnessMap,
      roughness: 0.95,
      metalness: 0.01,
    }),
    walkway: new THREE.MeshStandardMaterial({
      map: walkwayTex.map,
      bumpMap: walkwayTex.bumpMap,
      bumpScale: 0.016,
      roughnessMap: walkwayTex.roughnessMap,
      roughness: 0.93,
      metalness: 0.01,
    }),
    gateMaroon: new THREE.MeshStandardMaterial({
      map: maroonSteelTex.map,
      bumpMap: maroonSteelTex.bumpMap,
      bumpScale: 0.008,
      roughnessMap: maroonSteelTex.roughnessMap,
      roughness: 0.45,
      metalness: 0.52,
    }),
    wroughtIron: new THREE.MeshStandardMaterial({
      color: 0x2b2c30,
      roughness: 0.50,
      metalness: 0.72,
    }),
    concretePole: new THREE.MeshStandardMaterial({
      color: 0xb5aea2,
      roughness: 0.90,
      metalness: 0.04,
    }),
    doorWood: new THREE.MeshStandardMaterial({
      color: 0x5c3c2f,
      roughness: 0.76,
      metalness: 0.05,
    }),
    windowCavity: new THREE.MeshStandardMaterial({
      color: 0x161a1e,
      roughness: 0.96,
      metalness: 0.0,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x2e4554,
      roughness: 0.16,
      metalness: 0.68,
    }),
    meterPanel: new THREE.MeshStandardMaterial({
      color: 0x54565a,
      roughness: 0.56,
      metalness: 0.45,
    }),
    sign: new THREE.MeshStandardMaterial({
      map: createCollegeMonumentSignTexture(),
      roughness: 0.46,
      metalness: 0.14,
    }),
    noticeBlue: new THREE.MeshStandardMaterial({
      map: createBlueNoticeTexture(),
      roughness: 0.58,
      metalness: 0.06,
    }),
    securityPlate: new THREE.MeshStandardMaterial({
      map: createSecurityPlateTexture(),
      roughness: 0.48,
      metalness: 0.12,
    }),
    gateBrass: new THREE.MeshStandardMaterial({
      color: 0xb58d4b,
      roughness: 0.36,
      metalness: 0.74,
    }),
    globe: new THREE.MeshStandardMaterial({
      color: 0xf6eed6,
      emissive: 0xffd592,
      emissiveIntensity: 0.32,
      roughness: 0.30,
      metalness: 0.04,
    }),
    insulator: new THREE.MeshStandardMaterial({
      color: 0xd9d3c8,
      roughness: 0.25,
      metalness: 0.08,
    }),
    drainPipe: new THREE.MeshStandardMaterial({
      color: 0x595753,
      roughness: 0.64,
      metalness: 0.22,
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  };

  // 1. Concrete entrance apron, pedestrian walkway strip & kerbs
  buildApronAndCurbs(root, mats);

  // 2. Left splayed ivory guardhouse with red bands, flat white roof & covered pedestrian gate
  buildLeftGuardhouseComplex(root, mats);

  // 3. Right narrow security panel bay + splayed flat-roofed wall monument
  buildRightMonumentComplex(root, mats);

  // 4. Outer compound wall end piers & stub walls connecting seamlessly to PERIMETER_WALL
  buildPerimeterJoins(root, mats);

  // 5. Center 4-bay maroon barred double vehicular gate (closed, recessed slightly, NO overhead arch)
  const leftLeaf = new THREE.Group();
  leftLeaf.position.set(-1.44, 0, 0.14);
  buildMaroonBarredLeaf(leftLeaf, 1.70, 0.10, 1.66, 1, 2, 9, mats);
  root.add(leftLeaf);

  const rightLeaf = new THREE.Group();
  rightLeaf.position.set(2.00, 0, 0.14);
  buildMaroonBarredLeaf(rightLeaf, 1.70, 0.10, 1.66, -1, 2, 9, mats);
  root.add(rightLeaf);

  // Subtle soft contact shadow line beneath closed double gate leaves
  addContactShadow(root, 3.54, 0.34, 0.28, 0.048, 0.14, mats.contactShadow);

  // 6. Slender utility poles flanking left & right outer wings
  buildUtilityPoles(root, mats);

  mergeStaticGroup(root);
}
