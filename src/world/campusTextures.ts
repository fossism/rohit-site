import { createIndianFlagTexture } from './flagCloth';
import * as THREE from 'three';
import {
  buildBlueCurtainGlassMaps,
  buildBurgundyConcreteMaps,
  buildBurntRedConcreteMaps,
  buildDarkWindowMaps,
  buildForecourtMaps,
  buildGranitePlinthMaps,
  buildGrassMaps,
  buildIvoryStuccoMaps,
  buildSunBleachedRoofMaps,
  clamp01,
  createCanvas,
  disposeTextureMapSet,
  finalizeTexture,
  hash2,
  periodicFbm,
} from './campusSurfaces';

export interface CampusTextureSet {
  // Core interface (preserved for full compatibility with campus.ts)
  ivoryConcrete: THREE.CanvasTexture;
  ivoryRoughness: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  terracottaRoughness: THREE.CanvasTexture;
  concreteGrey: THREE.CanvasTexture;
  forecourt: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  darkWindow: THREE.CanvasTexture;
  darkWindowEmissive: THREE.CanvasTexture;
  blueCurtainGlass: THREE.CanvasTexture;
  solarPanel: THREE.CanvasTexture;
  mainFasciaSign: THREE.CanvasTexture;
  canopySign: THREE.CanvasTexture;
  tiranga: THREE.CanvasTexture;
  fossStandee: THREE.CanvasTexture;
  fossDeskBanner: THREE.CanvasTexture;

  // Extended realistic PBR data maps (NoColorSpace for roughness/normal, SRGBColorSpace for albedo)
  ivoryNormal: THREE.CanvasTexture;
  terracottaNormal: THREE.CanvasTexture;
  concreteGreyRoughness: THREE.CanvasTexture;
  concreteGreyNormal: THREE.CanvasTexture;
  burgundyConcrete: THREE.CanvasTexture;
  burgundyRoughness: THREE.CanvasTexture;
  burgundyNormal: THREE.CanvasTexture;
  roofConcrete: THREE.CanvasTexture;
  roofRoughness: THREE.CanvasTexture;
  roofNormal: THREE.CanvasTexture;
  forecourtRoughness: THREE.CanvasTexture;
  forecourtNormal: THREE.CanvasTexture;
  grassRoughness: THREE.CanvasTexture;
  darkWindowRoughness: THREE.CanvasTexture;
  darkWindowNormal: THREE.CanvasTexture;
  blueCurtainRoughness: THREE.CanvasTexture;
  blueCurtainNormal: THREE.CanvasTexture;
  solarPanelRoughness: THREE.CanvasTexture;
}

function createSolarPanelMaps(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 192;
  const [c, ctx] = createCanvas(w, h);
  const [rc, rctx] = createCanvas(w, h);

  // Brushed anodized aluminum outer frame
  ctx.fillStyle = '#c8d0d8';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = 'rgb(102,102,102)'; // ~0.40 roughness aluminum frame
  rctx.fillRect(0, 0, w, h);

  const cols = 6;
  const rows = 4;
  const pad = 5;
  const cw = (w - pad * 2) / cols;
  const ch = (h - pad * 2) / rows;

  // Thin pale backsheet spacing between cells
  ctx.fillStyle = '#cfd6dc';
  ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const n = hash2(col, r, 613);
      const x = pad + col * cw + 1.4;
      const y = pad + r * ch + 1.4;
      const cellW = cw - 2.8;
      const cellH = ch - 2.8;

      const cg = ctx.createLinearGradient(x, y, x, y + cellH);
      cg.addColorStop(0, `rgb(${Math.round(18 + n * 10)},${Math.round(42 + n * 12)},${Math.round(86 + n * 20)})`);
      cg.addColorStop(1, `rgb(${Math.round(28 + n * 12)},${Math.round(58 + n * 16)},${Math.round(108 + n * 22)})`);
      ctx.fillStyle = cg;
      ctx.fillRect(x, y, cellW, cellH);

      // Fine silver busbars
      ctx.fillStyle = 'rgba(204,220,240,0.38)';
      ctx.fillRect(x + cellW * 0.33, y, 1, cellH);
      ctx.fillRect(x + cellW * 0.67, y, 1, cellH);

      // Ultra-subtle micro-finger grid
      ctx.fillStyle = 'rgba(195,214,236,0.09)';
      for (let fy = 4; fy < cellH - 2; fy += 5) {
        ctx.fillRect(x, y + fy, cellW, 1);
      }

      // Glossy tempered solar glass cell surface (~0.14 roughness)
      const rv = Math.round(clamp01(0.13 + n * 0.03) * 255);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, cellW, cellH);
    }
  }

  // Subtle diagonal sky reflection sheen across panel glass
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0.0, 'rgba(180,212,245,0.16)');
  sheen.addColorStop(0.38, 'rgba(180,212,245,0.02)');
  sheen.addColorStop(0.65, 'rgba(255,232,196,0.08)');
  sheen.addColorStop(1.0, 'rgba(180,212,245,0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);

  return {
    map: finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 4 }),
    roughnessMap: finalizeTexture(rc, { srgb: false, wrap: THREE.ClampToEdgeWrapping, anisotropy: 4 }),
  };
}

/**
 * Fallback upper fascia texture matched to rendered muted burnt red concrete (#894639).
 * Fake concentric-circle emblem intentionally removed; campusSignage.ts provides raised 3D letters and crest.
 */
function createMainFasciaSignTexture(): THREE.CanvasTexture {
  const w = 1536;
  const h = 192;
  const [c, ctx] = createCanvas(w, h);

  // Seamless muted burnt red painted concrete backing matching terracotta (#f3eae6 * 0x904d40)
  ctx.fillStyle = '#894639';
  ctx.fillRect(0, 0, w, h);

  // Faint concrete micro-grain so flat fascia matches surrounding painted concrete
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y += 2) {
    const v = y / h;
    for (let x = 0; x < w; x += 2) {
      const n = periodicFbm(x / w, v, 8, 2, 2, 1021, 0.5) * 3.2;
      const g = (hash2(x, y, 1039) - 0.5) * 2.2 + n;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const idx = ((y + dy) * w + (x + dx)) * 4;
          d[idx] = Math.min(255, Math.max(0, Math.round(137 + g)));
          d[idx + 1] = Math.min(255, Math.max(0, Math.round(70 + g * 0.72)));
          d[idx + 2] = Math.min(255, Math.max(0, Math.round(57 + g * 0.65)));
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Clean restrained off-white typography (no fake emblem rings)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 60px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = 'rgba(28, 12, 8, 0.42)';
  ctx.fillText('GOVERNMENT ENGINEERING COLLEGE', w * 0.5 + 1.5, h * 0.39 + 2);
  ctx.fillStyle = '#f3eee2';
  ctx.fillText('GOVERNMENT ENGINEERING COLLEGE', w * 0.5, h * 0.39);

  ctx.font = '700 42px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = 'rgba(28, 12, 8, 0.42)';
  ctx.fillText('SHEIKHPURA', w * 0.5 + 1.5, h * 0.74 + 1.5);
  ctx.fillStyle = '#f3eee2';
  ctx.fillText('SHEIKHPURA', w * 0.5, h * 0.74);

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 8 });
}

/**
 * Fallback projecting canopy sign matched to deep burgundy concrete (#7b1520).
 * campusSignage.ts replaces this plane with raised 3D architectural letters.
 */
function createCanopySignTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const [c, ctx] = createCanvas(w, h);

  ctx.fillStyle = '#7b1520';
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 64px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = 'rgba(24, 4, 8, 0.42)';
  ctx.fillText('ADMINISTRATIVE BLOCK', w * 0.5 + 1.5, h * 0.52 + 2);
  ctx.fillStyle = '#f7f3ea';
  ctx.fillText('ADMINISTRATIVE BLOCK', w * 0.5, h * 0.52);

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 8 });
}

/** Tasteful compact FOSS Club standee (no fictitious event labels). */
function createFossStandeeTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const [c, ctx] = createCanvas(w, h);

  ctx.fillStyle = '#153b42';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#7b1520';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillStyle = '#894639';
  ctx.fillRect(0, h - 24, w, 24);
  ctx.strokeStyle = '#efe6d0';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 28, w - 24, h - 62);

  ctx.fillStyle = '#efe6d0';
  ctx.beginPath();
  ctx.arc(w * 0.5, 132, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#153b42';
  ctx.beginPath();
  ctx.arc(w * 0.5, 132, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2a13f';
  ctx.font = '800 46px "Courier New", monospace';
  ctx.fillText('>_', w * 0.5, 136);

  ctx.fillStyle = '#fbf4e4';
  ctx.font = '900 54px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('FOSS', w * 0.5, 256);
  ctx.fillText('CLUB', w * 0.5, 314);
  ctx.fillStyle = '#e7b971';
  ctx.font = '700 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('GEC SHEIKHPURA', w * 0.5, 384);
  ctx.fillStyle = '#d8e4e4';
  ctx.font = '600 19px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('OPEN SOURCE', w * 0.5, 424);

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 8 });
}

function createFossDeskBannerTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const [c, ctx] = createCanvas(w, h);
  ctx.fillStyle = '#163d44';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#efe6d0';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbf4e4';
  ctx.font = '900 54px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('>_ FOSS CLUB', w * 0.5, h * 0.44);
  ctx.fillStyle = '#ebb86b';
  ctx.font = '700 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('GEC SHEIKHPURA', w * 0.5, h * 0.74);
  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 4 });
}

export function createCampusTextures(): CampusTextureSet {
  const ivory = buildIvoryStuccoMaps();
  const terracotta = buildBurntRedConcreteMaps();
  const burgundy = buildBurgundyConcreteMaps();
  const granite = buildGranitePlinthMaps();
  const roof = buildSunBleachedRoofMaps();
  const forecourt = buildForecourtMaps();
  const grass = buildGrassMaps();
  const darkWindow = buildDarkWindowMaps();
  const blueCurtain = buildBlueCurtainGlassMaps();
  const solar = createSolarPanelMaps();

  return {
    ivoryConcrete: ivory.map,
    ivoryRoughness: ivory.roughnessMap,
    ivoryNormal: ivory.normalMap,
    terracotta: terracotta.map,
    terracottaRoughness: terracotta.roughnessMap,
    terracottaNormal: terracotta.normalMap,
    concreteGrey: granite.map,
    concreteGreyRoughness: granite.roughnessMap,
    concreteGreyNormal: granite.normalMap,
    burgundyConcrete: burgundy.map,
    burgundyRoughness: burgundy.roughnessMap,
    burgundyNormal: burgundy.normalMap,
    roofConcrete: roof.map,
    roofRoughness: roof.roughnessMap,
    roofNormal: roof.normalMap,
    forecourt: forecourt.map,
    forecourtRoughness: forecourt.roughnessMap,
    forecourtNormal: forecourt.normalMap,
    grass: grass.map,
    grassRoughness: grass.roughnessMap,
    darkWindow: darkWindow.map,
    darkWindowEmissive: darkWindow.emissiveMap,
    darkWindowRoughness: darkWindow.roughnessMap,
    darkWindowNormal: darkWindow.normalMap,
    blueCurtainGlass: blueCurtain.map,
    blueCurtainRoughness: blueCurtain.roughnessMap,
    blueCurtainNormal: blueCurtain.normalMap,
    solarPanel: solar.map,
    solarPanelRoughness: solar.roughnessMap,
    mainFasciaSign: createMainFasciaSignTexture(),
    canopySign: createCanopySignTexture(),
    tiranga: createIndianFlagTexture(),
    fossStandee: createFossStandeeTexture(),
    fossDeskBanner: createFossDeskBannerTexture(),
  };
}

export function disposeCampusTextures(textures: CampusTextureSet): void {
  disposeTextureMapSet(textures);
}
