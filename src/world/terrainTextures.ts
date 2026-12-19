import * as THREE from 'three';
import { clamp, createRng, islandSignedDistance } from './terrainMath.ts';

// Procedural painterly textures for the handcrafted miniature Bihar diorama.
// Kept compact (256-512px) so startup is instant and memory stays tiny.

export interface TerrainTextureSet {
  groundGrain: THREE.CanvasTexture;
  roadAlbedo: THREE.CanvasTexture;
  paddyStripes: THREE.CanvasTexture;
  sandstone: THREE.CanvasTexture;
  shoreSdf: THREE.DataTexture;
  shoreBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for terrain texture');
  }
  return [canvas, ctx];
}

function configureRepeat(
  tex: THREE.CanvasTexture,
  repeatX: number,
  repeatY: number,
  isColor = true,
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Neutral high-value painterly gouache/clay grain multiplied onto terrain vertex colors.
function buildGroundGrainTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const rng = createRng(104729);

  ctx.fillStyle = '#ece8df';
  ctx.fillRect(0, 0, size, size);

  // Soft mottled brush patches (subtle warm/cool soil micro variation)
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 6 + rng() * 20;
    const shade = rng();
    ctx.fillStyle =
      shade < 0.35
        ? 'rgba(196, 188, 160, 0.14)'
        : shade < 0.7
          ? 'rgba(248, 243, 228, 0.14)'
          : 'rgba(170, 178, 146, 0.12)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine tactile specks / grass strokes
  for (let i = 0; i < 1800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 1.5 + rng() * 4.0;
    const ang = rng() * Math.PI * 2;
    ctx.strokeStyle =
      rng() > 0.5 ? 'rgba(145, 140, 114, 0.16)' : 'rgba(255, 252, 240, 0.14)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), 14, 10, true);
}

// Dusty warm ochre packed-earth road texture with subtle pebbles and ruts.
function buildRoadTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const rng = createRng(48271);

  ctx.fillStyle = '#cf9e69';
  ctx.fillRect(0, 0, size, size);

  // Soft sunlit dusty patches
  for (let i = 0; i < 360; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 5 + rng() * 20;
    const ry = 4 + rng() * 14;
    ctx.fillStyle =
      rng() > 0.45 ? 'rgba(229, 191, 134, 0.22)' : 'rgba(176, 123, 76, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny terracotta & pale ochre grit speckles
  for (let i = 0; i < 2400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 0.8 + rng() * 1.9;
    const p = rng();
    ctx.fillStyle =
      p < 0.35
        ? 'rgba(148, 96, 58, 0.28)'
        : p < 0.72
          ? 'rgba(244, 214, 165, 0.26)'
          : 'rgba(182, 132, 85, 0.24)';
    ctx.fillRect(x, y, s, s);
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), 6, 4, true);
}

// Subtle parallel rice-row striations for golden harvest paddy beds.
function buildPaddyTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const rng = createRng(7717);

  ctx.fillStyle = '#d4b357';
  ctx.fillRect(0, 0, size, size);

  // Sculpted furrows
  const rows = 24;
  const step = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * step;
    ctx.fillStyle = r % 2 === 0 ? 'rgba(155, 138, 55, 0.28)' : 'rgba(236, 208, 114, 0.24)';
    ctx.fillRect(0, y, size, step * 0.48);
    ctx.fillStyle = 'rgba(116, 108, 46, 0.16)';
    ctx.fillRect(0, y + step * 0.55, size, 1.5);
  }

  // Organic sun-dappled crop clumps
  for (let i = 0; i < 700; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1.5 + rng() * 3.8;
    ctx.fillStyle =
      rng() > 0.45 ? 'rgba(245, 224, 132, 0.22)' : 'rgba(130, 128, 48, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// Warm sandstone / terracotta block grain for the central chowk shrine and curbs.
function buildSandstoneTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const rng = createRng(99371);

  ctx.fillStyle = '#c47b54';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * 26;
    const cols = 4;
    const colW = size / cols;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const tone = 0.88 + rng() * 0.22;
      const rr = Math.round(clamp(198 * tone, 0, 255));
      const gg = Math.round(clamp(124 * tone, 0, 255));
      const bb = Math.round(clamp(82 * tone, 0, 255));
      ctx.fillStyle = `rgb(${rr}, ${gg}, ${bb})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
  }

  // Subtle dusty aging
  for (let i = 0; i < 650; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(242, 204, 162, 0.14)' : 'rgba(92, 52, 36, 0.14)';
    ctx.fillRect(x, y, 2.2, 2.2);
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), 2, 1, true);
}

// Baked 2D signed distance texture for the island shoreline so the river water shader
// gets pixel-accurate shallow turquoise shoals and animated lapping foam in 1 draw call.
function buildShoreSdfTexture(): {
  texture: THREE.DataTexture;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
} {
  const res = 256;
  const bounds = { minX: -58, maxX: 58, minZ: -48, maxZ: 42 };
  const data = new Uint8Array(res * res * 4);

  const rangeMin = -6.0;
  const rangeMax = 14.0;

  for (let iz = 0; iz < res; iz++) {
    const v = iz / (res - 1);
    const z = bounds.minZ + v * (bounds.maxZ - bounds.minZ);
    for (let ix = 0; ix < res; ix++) {
      const u = ix / (res - 1);
      const x = bounds.minX + u * (bounds.maxX - bounds.minX);
      const sd = islandSignedDistance(x, z);
      const norm = clamp((sd - rangeMin) / (rangeMax - rangeMin), 0, 1);
      const byte = Math.round(norm * 255);
      // Slight ghat quiet mask in green channel so foam sits subtly along straight steps
      const ghatEdge =
        x >= 5.8 && x <= 32.2 && z >= 22.5 && z <= 27.5 ? 255 : 0;

      const idx = (iz * res + ix) * 4;
      data[idx] = byte;
      data[idx + 1] = ghatEdge;
      data[idx + 2] = 0;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, res, res, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  return { texture: tex, bounds };
}

export function createTerrainTextures(): TerrainTextureSet {
  const { texture: shoreSdf, bounds: shoreBounds } = buildShoreSdfTexture();
  return {
    groundGrain: buildGroundGrainTexture(),
    roadAlbedo: buildRoadTexture(),
    paddyStripes: buildPaddyTexture(),
    sandstone: buildSandstoneTexture(),
    shoreSdf,
    shoreBounds,
  };
}
