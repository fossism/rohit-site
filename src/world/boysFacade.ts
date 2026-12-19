import * as THREE from 'three';
import type { GeometryBatcher } from './campusGeometry';
import type { HostelId } from './hostelTextures';

/** Shared vertical and horizontal datum matching hostel.ts. */
export interface BoysFacadeDims {
  groundY: number;
  plinthY: number;
  floorH: number;
  floors: number;
  roofY: number;
  parapetTop: number;
  outerW: number;
  outerD: number;
  wingThick: number;
}

const TAN_TOWER_HEX = 0xcbb182;
const TAN_BAND_HEX = 0xc8ad7c;
const OCHRE_PORTAL_HEX = 0xd4bb8c;
const IVORY_HEX = 0xeee8da;
const BRICK_RED_HEX = 0x963a2e;
const BRICK_RED_DARK_HEX = 0x7d2f25;
const PLINTH_HEX = 0x8f8a81;
const STEP_HEX = 0x9c968b;
const DARK_STEEL_HEX = 0x2c343a;
const DARK_FRAME_HEX = 0x22262a;
const LETTER_BRONZE_HEX = 0x2d241e;
const LETTER_SHADOW_HEX = 0x6f5d42;
const DOOR_WOOD_HEX = 0x6e432d;

/** Creates a reflective institutional blue glazing texture with subtle diagonal sky sheen. */
export function createBoysBlueGlassTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for boys hostel blue glass');
  }

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#4476b5');
  grad.addColorStop(0.28, '#28528e');
  grad.addColorStop(0.62, '#17376b');
  grad.addColorStop(1.0, '#0f2447');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft diagonal cloud/sky reflection streaks matching official photos
  const streak = (x0: number, width: number, skew: number, alpha: number): void => {
    ctx.fillStyle = `rgba(196, 224, 255, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + width, 0);
    ctx.lineTo(x0 + width - skew, h);
    ctx.lineTo(x0 - skew, h);
    ctx.closePath();
    ctx.fill();
  };
  streak(48, 56, 44, 0.20);
  streak(128, 22, 34, 0.10);
  streak(196, 44, 40, 0.15);

  // Subtle horizontal cloud band highlight near top
  const band = ctx.createLinearGradient(0, h * 0.08, 0, h * 0.34);
  band.addColorStop(0.0, 'rgba(214, 234, 255, 0.0)');
  band.addColorStop(0.5, 'rgba(214, 234, 255, 0.18)');
  band.addColorStop(1.0, 'rgba(214, 234, 255, 0.0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, h * 0.08, w, h * 0.26);

  // Slight dark interior perimeter vignette
  ctx.strokeStyle = 'rgba(8, 18, 36, 0.45)';
  ctx.lineWidth = 10;
  ctx.strokeRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Geometric uppercase stroke glyphs for raised individual 3D portal letters.
 * Each rect is normalized [x0, y0, x1, y1] within [0..advance] x [0..1].
 * Built as solid extruded boxes to guarantee clean outward normals and zero winding bugs.
 */
interface StrokeGlyph {
  w: number;
  rects: ReadonlyArray<readonly [number, number, number, number]>;
}

const T = 0.20;
const GLYPH_MAP: Readonly<Record<string, StrokeGlyph>> = {
  B: {
    w: 0.72,
    rects: [
      [0, 0, T, 1],
      [0, 0.80, 0.56, 1],
      [0, 0.41, 0.58, 0.60],
      [0, 0, 0.58, T],
      [0.48, 0.56, 0.68, 0.86],
      [0.50, 0.14, 0.70, 0.45],
    ],
  },
  O: {
    w: 0.76,
    rects: [
      [0, 0.10, T, 0.90],
      [0.56, 0.10, 0.76, 0.90],
      [0.10, 0.80, 0.66, 1],
      [0.10, 0, 0.66, T],
    ],
  },
  Y: {
    w: 0.72,
    rects: [
      [0.26, 0, 0.46, 0.48],
      [0, 0.62, 0.20, 1],
      [0.52, 0.62, 0.72, 1],
      [0.12, 0.44, 0.36, 0.68],
      [0.36, 0.44, 0.60, 0.68],
    ],
  },
  S: {
    w: 0.68,
    rects: [
      [0.06, 0.80, 0.66, 1],
      [0, 0.50, T, 0.92],
      [0.06, 0.41, 0.62, 0.60],
      [0.48, 0.08, 0.68, 0.50],
      [0.02, 0, 0.62, T],
    ],
  },
  H: {
    w: 0.74,
    rects: [
      [0, 0, T, 1],
      [0.54, 0, 0.74, 1],
      [T, 0.40, 0.54, 0.60],
    ],
  },
  T: {
    w: 0.68,
    rects: [
      [0, 0.80, 0.68, 1],
      [0.24, 0, 0.44, 0.82],
    ],
  },
  E: {
    w: 0.66,
    rects: [
      [0, 0, T, 1],
      [T, 0.80, 0.64, 1],
      [T, 0.41, 0.56, 0.60],
      [T, 0, 0.66, T],
    ],
  },
  L: {
    w: 0.62,
    rects: [
      [0, 0, T, 1],
      [T, 0, 0.62, T],
    ],
  },
  '1': {
    w: 0.46,
    rects: [
      [0.16, 0, 0.36, 1],
      [0.04, 0.74, 0.22, 0.92],
      [0.04, 0, 0.46, 0.16],
    ],
  },
  '2': {
    w: 0.68,
    rects: [
      [0.04, 0.80, 0.64, 1],
      [0.48, 0.46, 0.68, 0.86],
      [0.08, 0.40, 0.60, 0.58],
      [0, 0.08, T, 0.46],
      [0, 0, 0.68, T],
    ],
  },
};

function addRaisedPortalLetters(
  batch: GeometryBatcher,
  text: string,
  cx: number,
  cy: number,
  frontZ: number,
  capH: number,
): void {
  const track = 0.20 * capH;
  const spaceW = 0.42 * capH;
  let totalW = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === ' ') {
      totalW += spaceW;
    } else {
      totalW += (GLYPH_MAP[ch]?.w ?? 0.6) * capH;
    }
    if (i < text.length - 1) totalW += track;
  }

  let cursorX = cx - totalW * 0.5;
  const baseY = cy - capH * 0.5;
  const depth = 0.042;
  const isDigit = (c: string): boolean => c === '1' || c === '2';

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === ' ') {
      cursorX += spaceW + track;
      continue;
    }
    const g = GLYPH_MAP[ch];
    if (!g) {
      cursorX += 0.6 * capH + track;
      continue;
    }
    const col = isDigit(ch) ? BRICK_RED_HEX : LETTER_BRONZE_HEX;
    for (const [x0, y0, x1, y1] of g.rects) {
      const rw = (x1 - x0) * capH;
      const rh = (y1 - y0) * capH;
      const rx = cursorX + (x0 + x1) * 0.5 * capH;
      const ry = baseY + (y0 + y1) * 0.5 * capH;
      // Subtle cast-shadow backing plate slightly down/right behind each stroke
      batch.addBox('darkMetal', rw + 0.008, rh + 0.008, 0.012, rx + 0.010, ry - 0.010, frontZ + 0.007, {
        color: LETTER_SHADOW_HEX,
      });
      // Solid raised individual glyph stroke
      batch.addBox('darkMetal', rw, rh, depth, rx, ry, frontZ + depth * 0.5 + 0.006, {
        color: col,
      });
    }
    cursorX += g.w * capH + track;
  }
}

/** Places a dark punched rectangular window set cleanly inside an ivory plaster reveal. */
function addDarkPunchedWindow(
  batch: GeometryBatcher,
  cx: number,
  cy: number,
  wallZ: number,
  w: number,
  h: number,
): void {
  // Deep dark glazing plane slightly proud of base wall plane
  batch.addBox('darkWindow', w, h, 0.024, cx, cy, wallZ + 0.010, {
    color: 0xffffff,
  });
  // Thin inner dark aluminum mullion frame (outer perimeter + center vertical bar)
  const ft = 0.028;
  batch.addBox('darkMetal', w, ft, 0.036, cx, cy + h * 0.5 - ft * 0.5, wallZ + 0.022, { color: DARK_FRAME_HEX });
  batch.addBox('darkMetal', w, ft, 0.036, cx, cy - h * 0.5 + ft * 0.5, wallZ + 0.022, { color: DARK_FRAME_HEX });
  batch.addBox('darkMetal', ft, h, 0.036, cx - w * 0.5 + ft * 0.5, cy, wallZ + 0.022, { color: DARK_FRAME_HEX });
  batch.addBox('darkMetal', ft, h, 0.036, cx + w * 0.5 - ft * 0.5, cy, wallZ + 0.022, { color: DARK_FRAME_HEX });
  batch.addBox('darkMetal', 0.020, h - ft * 2, 0.034, cx, cy, wallZ + 0.022, { color: 0x30363c });
  // Crisp ivory lintel head shadow & reveal cheek strips giving real punched depth
  batch.addBox('ivoryConcrete', w + 0.06, 0.030, 0.056, cx, cy + h * 0.5 + 0.015, wallZ + 0.028, {
    color: 0x9e9586,
    worldUvScale: 0.48,
  });
  for (const sx of [-1, 1]) {
    batch.addBox('ivoryConcrete', 0.032, h + 0.05, 0.052, cx + sx * (w * 0.5 + 0.016), cy + 0.005, wallZ + 0.026, {
      color: 0xc2b8a6,
      worldUvScale: 0.48,
    });
  }
  // Subtle projecting concrete sill
  batch.addBox('concreteGrey', w + 0.09, 0.036, 0.072, cx, cy - h * 0.5 - 0.018, wallZ + 0.036, {
    color: 0xb6aea2,
    worldUvScale: 0.48,
  });
}

/** Places a sloped right-side entrance ramp with crisp dark steel railing matching official photos. */
function addRightRailedRamp(
  batch: GeometryBatcher,
  startX: number,
  endX: number,
  groundY: number,
  topY: number,
  zCenter: number,
  rampDepth: number,
): void {
  const dx = endX - startX; // negative (ramps UP going left toward portal)
  const run = Math.abs(dx);
  const rise = topY - groundY;
  const midX = (startX + endX) * 0.5;
  const segs = 10;
  // Solid stepped wedge approximated cleanly with flush slabs so no underside gaps appear
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const h = rise * t1;
    const segW = run / segs + 0.012;
    const sx = startX - (t0 + t1) * 0.5 * run;
    batch.addBox('concreteGrey', segW, h, rampDepth, sx, groundY + h * 0.5, zCenter, {
      color: STEP_HEX,
      worldUvScale: 0.4,
    });
  }
  // Smooth sloped top surface plane matching ramp grade
  const slopeLen = Math.hypot(run, rise);
  const slopeAngle = Math.atan2(rise, run);
  batch.addBox('concreteGrey', slopeLen, 0.055, rampDepth + 0.02, midX, groundY + rise * 0.5, zCenter, {
    rot: [0, 0, -slopeAngle],
    color: 0xb0a99d,
    worldUvScale: 0.35,
  });

  // Painted dark-steel ramp handrail along the front edge
  const railZ = zCenter + rampDepth * 0.5 - 0.05;
  const railH = 0.66;
  const posts = 4;
  for (let i = 0; i < posts; i++) {
    const t = i / (posts - 1);
    const px = startX - t * run;
    const py = groundY + t * rise;
    batch.addBox('darkMetal', 0.032, railH, 0.032, px, py + railH * 0.5, railZ, {
      color: DARK_STEEL_HEX,
    });
  }
  // Top & mid inclined rails
  batch.addBox('darkMetal', slopeLen + 0.06, 0.034, 0.034, midX, groundY + rise * 0.5 + railH, railZ, {
    rot: [0, 0, -slopeAngle],
    color: DARK_STEEL_HEX,
  });
  batch.addBox('darkMetal', slopeLen + 0.04, 0.020, 0.020, midX, groundY + rise * 0.5 + railH * 0.52, railZ, {
    rot: [0, 0, -slopeAngle],
    color: DARK_STEEL_HEX,
  });
}

/**
 * Faithfully builds the iconic +Z front facade & open rectangular portal gate
 * of Boys Hostel 1 and Boys Hostel 2 directly from the official campus photos.
 */
export function buildBoysFrontFacade(
  batch: GeometryBatcher,
  id: Extract<HostelId, 'boys1' | 'boys2'>,
  dims: BoysFacadeDims,
): void {
  const { groundY, plinthY, floorH, roofY, parapetTop, outerW, outerD } = dims;
  const hw = outerW * 0.5; // 8.20
  const hd = outerD * 0.5; // 6.50
  const plinthH = plinthY - groundY; // 0.36
  const plinthCy = groundY + plinthH * 0.5;

  // ---- 1. Two Outer Warm-Tan Stair Towers with Tall Narrow Blue Window Strips ----
  const towerW = 2.76;
  const towerInnerX = hw - 2.62; // 5.58
  const towerOuterX = towerInnerX + towerW; // 8.34
  const towerCxAbs = (towerInnerX + towerOuterX) * 0.5; // 6.96
  const towerFrontZ = hd + 0.88; // 7.38
  const towerBackZ = hd - 2.38; // 4.12
  const towerD = towerFrontZ - towerBackZ; // 3.26
  const towerCz = (towerFrontZ + towerBackZ) * 0.5;
  const towerTopY = parapetTop + 0.62; // 9.60 (commands skyline above wing parapet)
  const towerBodyH = towerTopY - plinthY;

  for (const sx of [-1, 1]) {
    const cx = sx * towerCxAbs;
    // Grey concrete plinth skirt
    batch.addBox('concreteGrey', towerW + 0.06, plinthH, towerD + 0.06, cx, plinthCy, towerCz, {
      color: PLINTH_HEX,
      worldUvScale: 0.3,
    });
    // Main tan stair tower mass
    batch.addBox('ivoryConcrete', towerW, towerBodyH, towerD, cx, plinthY + towerBodyH * 0.5, towerCz, {
      color: TAN_TOWER_HEX,
      worldUvScale: 0.24,
    });
    // Subtle top coping cap & drip shadow line
    batch.addBox('ivoryConcrete', towerW + 0.14, 0.15, towerD + 0.14, cx, towerTopY + 0.04, towerCz, {
      color: 0xd9c298,
      worldUvScale: 0.35,
    });
    batch.addBox('ivoryConcrete', towerW + 0.06, 0.04, towerD + 0.06, cx, towerTopY - 0.055, towerCz, {
      color: 0x9b8662,
      worldUvScale: 0.42,
    });

    // Tall narrow reflective blue window strip centered on +Z face
    const stripW = 0.68;
    const stripBot = plinthY + 0.08; // 0.50
    const stripTop = 9.04;
    const stripH = stripTop - stripBot; // 8.54
    const stripCy = (stripBot + stripTop) * 0.5;

    // Crisp off-white vertical frame surround
    const frameThick = 0.085;
    for (const fx of [-1, 1]) {
      batch.addBox('ivoryConcrete', frameThick, stripH + frameThick * 2, 0.055, cx + fx * (stripW * 0.5 + frameThick * 0.5), stripCy, towerFrontZ + 0.022, {
        color: IVORY_HEX,
        worldUvScale: 0.45,
      });
    }
    batch.addBox('ivoryConcrete', stripW + frameThick * 2, frameThick, 0.058, cx, stripTop + frameThick * 0.5, towerFrontZ + 0.024, {
      color: IVORY_HEX,
      worldUvScale: 0.45,
    });
    batch.addBox('concreteGrey', stripW + frameThick * 2 + 0.04, 0.06, 0.075, cx, stripBot - 0.03, towerFrontZ + 0.032, {
      color: 0xb6aea2,
      worldUvScale: 0.45,
    });

    // Five stacked panes separated by crisp ivory horizontal transoms
    const panes = 5;
    const transomH = 0.068;
    const paneH = (stripH - transomH * (panes - 1)) / panes;
    for (let pIdx = 0; pIdx < panes; pIdx++) {
      const py = stripBot + pIdx * (paneH + transomH) + paneH * 0.5;
      // boys-hostel2.png shows the top pane on the right tower as a recessed dark opening
      const isDarkTopVent = id === 'boys2' && sx === 1 && pIdx === panes - 1;
      if (isDarkTopVent) {
        batch.addBox('darkWindow', stripW, paneH, 0.020, cx, py, towerFrontZ + 0.008, {
          color: 0x1c1e21,
        });
        batch.addBox('ivoryConcrete', stripW, 0.04, 0.048, cx, py + paneH * 0.5 - 0.02, towerFrontZ + 0.020, {
          color: 0xa09582,
        });
      } else {
        batch.add('blueGlass', new THREE.PlaneGeometry(stripW, paneH), {
          pos: [cx, py, towerFrontZ + 0.016],
        });
      }
      if (pIdx < panes - 1) {
        batch.addBox('ivoryConcrete', stripW + 0.02, transomH, 0.048, cx, py + paneH * 0.5 + transomH * 0.5, towerFrontZ + 0.022, {
          color: IVORY_HEX,
          worldUvScale: 0.45,
        });
      }
    }

    // Small brown timber side door on the inner return wall of each tower (matches both photos!)
    const innerWallX = sx * towerInnerX;
    const doorDir = -sx; // faces inward toward center bay
    const doorZ = towerFrontZ - 0.44;
    batch.addBox('terracotta', 0.036, 1.38, 0.48, innerWallX + doorDir * 0.014, plinthY + 0.69, doorZ, {
      color: DOOR_WOOD_HEX,
      worldUvScale: 0.45,
    });
    batch.addBox('ivoryConcrete', 0.055, 0.05, 0.56, innerWallX + doorDir * 0.022, plinthY + 1.40, doorZ, {
      color: 0xa8926d,
    });
    // Subtle recessed architectural shadow groove near top of inner return wall
    batch.addBox('ivoryConcrete', 0.04, 0.30, 0.72, innerWallX + doorDir * 0.012, 8.20, towerFrontZ - 0.46, {
      color: 0xa9936d,
    });
  }

  // ---- 2. Symmetric Four-Storey Ivory Recessed Bays with Tan Pilasters & Upper Tan Band ----
  const frameHalfW = 2.42;
  // Vertical warm-tan pilasters linking plinth cleanly up into the horizontal band
  const bandBot = 5.78;
  const bandTop = 6.56;
  const pilasterH = bandBot - plinthY;
  const pilasterCy = plinthY + pilasterH * 0.5;
  for (const sx of [-1, 1]) {
    const bayOuterX = sx * towerInnerX; // ±5.58
    const bayInnerX = sx * frameHalfW; // ±2.42
    const bayCx = (bayOuterX + bayInnerX) * 0.5; // ±4.00
    const bayW = Math.abs(bayOuterX - bayInnerX); // 3.16

    // Crisp ivory front backing panel covering the full 4-storey recessed wing zone (clean over base wing)
    const bayFaceZ = hd + 0.012;
    batch.addBox('ivoryConcrete', bayW, roofY - plinthY, 0.04, bayCx, plinthY + (roofY - plinthY) * 0.5, bayFaceZ, {
      color: IVORY_HEX,
      worldUvScale: 0.28,
    });

    // Horizontal subtle cream floor stringcourse lines at Floor 1 & Floor 2 slabs
    for (const fl of [1, 2]) {
      const sy = plinthY + fl * floorH;
      batch.addBox('ivoryConcrete', bayW, 0.06, 0.055, bayCx, sy, bayFaceZ + 0.018, {
        color: 0xddd6c5,
        worldUvScale: 0.4,
      });
    }

    // Iconic thick warm-tan horizontal frieze band below top-storey (Floor 3) windows
    batch.addBox('ivoryConcrete', bayW + 0.02, bandTop - bandBot, 0.095, bayCx, (bandBot + bandTop) * 0.5, bayFaceZ + 0.042, {
      color: TAN_BAND_HEX,
      worldUvScale: 0.3,
    });
    // Crisp shadow strip underneath top of band & subtle ivory sill cap above
    batch.addBox('ivoryConcrete', bayW + 0.02, 0.032, 0.105, bayCx, bandTop + 0.016, bayFaceZ + 0.046, {
      color: IVORY_HEX,
      worldUvScale: 0.4,
    });

    // Outer thin pilaster against stair tower
    batch.addBox('ivoryConcrete', 0.16, pilasterH, 0.095, sx * (towerInnerX - 0.08), pilasterCy, bayFaceZ + 0.042, {
      color: TAN_BAND_HEX,
      worldUvScale: 0.32,
    });
    // Bold central pilaster splitting the bay into two paired-window sub-bays
    batch.addBox('ivoryConcrete', 0.34, pilasterH, 0.095, sx * 3.94, pilasterCy, bayFaceZ + 0.042, {
      color: TAN_BAND_HEX,
      worldUvScale: 0.32,
    });
    // Inner thin pilaster against brick-red frame
    batch.addBox('ivoryConcrete', 0.16, pilasterH, 0.095, sx * (frameHalfW + 0.08), pilasterCy, bayFaceZ + 0.042, {
      color: TAN_BAND_HEX,
      worldUvScale: 0.32,
    });

    // Crisp projecting ivory top cornice / soffit fascia along top of 4th storey
    batch.addBox('ivoryConcrete', bayW + 0.04, 0.24, 0.24, bayCx, roofY + 0.08, bayFaceZ + 0.10, {
      color: 0xf2ede0,
      worldUvScale: 0.38,
    });
    batch.addBox('ivoryConcrete', bayW + 0.02, 0.045, 0.16, bayCx, roofY - 0.06, bayFaceZ + 0.065, {
      color: 0xb1a898,
      worldUvScale: 0.42,
    });
    // Ivory parapet cap continuation flush above cornice
    batch.addBox('ivoryConcrete', bayW, parapetTop - (roofY + 0.20), 0.18, bayCx, (parapetTop + roofY + 0.20) * 0.5, bayFaceZ + 0.04, {
      color: IVORY_HEX,
      worldUvScale: 0.34,
    });

    // Four symmetric dark punched windows per floor (2 in inner sub-bay, 2 in outer sub-bay)
    const winXs = [sx * 2.90, sx * 3.46, sx * 4.46, sx * 5.06];
    for (let fl = 0; fl < 4; fl++) {
      const fy = plinthY + fl * floorH;
      const isTopFloor = fl === 3;
      const wy = isTopFloor ? 7.28 : fl === 2 ? 5.26 : fy + 0.96;
      const wh = isTopFloor ? 0.76 : fl === 2 ? 0.84 : 0.88;
      const ww = 0.42;
      for (const wx of winXs) {
        addDarkPunchedWindow(batch, wx, wy, bayFaceZ + 0.02, ww, wh);
      }
    }
  }

  // ---- 3. Central Blue Curtain Glazing Behind Portal & Under Brick-Red Frame ----
  const glazeW = frameHalfW * 2 - 0.04; // 4.80
  const glazeBot = plinthY;
  const glazeTop = 4.34;
  const glazeH = glazeTop - glazeBot;
  const glazeZ = hd + 0.06;
  batch.add('blueGlass', new THREE.PlaneGeometry(glazeW, glazeH), {
    pos: [0, glazeBot + glazeH * 0.5, glazeZ],
  });
  // Clean silver/dark curtain-wall mullions & transoms matching photos
  for (const mx of [-2.36, -1.62, -0.82, 0.0, 0.82, 1.62, 2.36]) {
    batch.addBox('darkMetal', 0.045, glazeH, 0.045, mx, glazeBot + glazeH * 0.5, glazeZ + 0.015, {
      color: 0x3b444d,
    });
  }
  for (const my of [plinthY + 0.04, 2.36, 3.06, 3.68, glazeTop - 0.04]) {
    batch.addBox('darkMetal', glazeW, 0.045, 0.045, 0, my, glazeZ + 0.015, {
      color: 0x3b444d,
    });
  }

  // ---- 4. Large Projecting Brick-Red Square Frame & Recessed Two-Level Ivory Loggias ----
  const redW = frameHalfW * 2; // 4.84
  const redBot = 4.28;
  const redTop = 9.18;
  const redH = redTop - redBot; // 4.90 (bold near-square frame!)
  const redFrontZ = hd + 0.78; // 7.28
  const redBackZ = hd - 0.04; // 6.46
  const redDepth = redFrontZ - redBackZ; // 0.82
  const redCz = (redFrontZ + redBackZ) * 0.5;

  const legW = 0.78;
  const sillH = 0.86;
  const headH = 0.76;
  const openW = redW - legW * 2; // 3.28
  const openBot = redBot + sillH; // 5.14
  const openTop = redTop - headH; // 8.42
  const openH = openTop - openBot; // 3.28

  // Left & right thick brick-red frame jambs
  for (const sx of [-1, 1]) {
    batch.addBox('terracotta', legW, redH, redDepth, sx * (frameHalfW - legW * 0.5), (redBot + redTop) * 0.5, redCz, {
      color: BRICK_RED_HEX,
      worldUvScale: 0.28,
    });
  }
  // Bottom horizontal brick-red frame sill
  batch.addBox('terracotta', openW + 0.02, sillH, redDepth, 0, redBot + sillH * 0.5, redCz, {
    color: BRICK_RED_HEX,
    worldUvScale: 0.28,
  });
  // Top horizontal brick-red frame header
  batch.addBox('terracotta', openW + 0.02, headH, redDepth, 0, redTop - headH * 0.5, redCz, {
    color: BRICK_RED_HEX,
    worldUvScale: 0.28,
  });
  // Crisp thin projecting coping lip on top of brick-red frame + underside soffit shadow
  batch.addBox('terracotta', redW + 0.12, 0.11, redDepth + 0.10, 0, redTop + 0.055, redCz + 0.02, {
    color: BRICK_RED_DARK_HEX,
    worldUvScale: 0.35,
  });
  batch.addBox('terracotta', redW + 0.04, 0.04, redDepth + 0.04, 0, redBot - 0.02, redCz, {
    color: 0x5c231c,
    worldUvScale: 0.4,
  });

  // Recessed ivory/white inner double-level colonnade box lining (clear in front of solid wing face at hd!)
  const loggiaBackZ = hd + 0.045;
  const loggiaDepth = redFrontZ - loggiaBackZ;
  const loggiaCz = (loggiaBackZ + redFrontZ) * 0.5;
  // Dark recessed corridor wall proud of wing face for true deep shadow behind the columns
  batch.addBox('darkWindow', openW + 0.02, openH + 0.02, 0.04, 0, (openBot + openTop) * 0.5, loggiaBackZ, {
    color: 0x1a1d20,
  });
  // White inner cheek returns, floor slab & ceiling soffit
  for (const sx of [-1, 1]) {
    batch.addBox('ivoryConcrete', 0.08, openH, loggiaDepth, sx * (openW * 0.5 - 0.04), (openBot + openTop) * 0.5, loggiaCz, {
      color: IVORY_HEX,
      worldUvScale: 0.35,
    });
  }
  batch.addBox('ivoryConcrete', openW, 0.12, loggiaDepth, 0, openBot + 0.06, loggiaCz, {
    color: 0xd8d1c2,
    worldUvScale: 0.35,
  });
  batch.addBox('ivoryConcrete', openW, 0.10, loggiaDepth, 0, openTop - 0.05, loggiaCz, {
    color: 0xd8d1c2,
    worldUvScale: 0.35,
  });
  // Middle horizontal ivory floor slab dividing lower (Fl 2) and upper (Fl 3) loggias
  const midSlabY = 6.66;
  const midSlabH = 0.42;
  batch.addBox('ivoryConcrete', openW - 0.04, midSlabH, loggiaDepth - 0.12, 0, midSlabY, loggiaCz + 0.04, {
    color: IVORY_HEX,
    worldUvScale: 0.34,
  });
  // Two crisp vertical ivory square columns splitting both loggias into 3 open bays
  for (const cx of [-0.56, 0.56]) {
    batch.addBox('ivoryConcrete', 0.24, openH - 0.08, 0.26, cx, (openBot + openTop) * 0.5, redFrontZ - 0.24, {
      color: IVORY_HEX,
      worldUvScale: 0.38,
    });
  }
  // Upper loggia dark metal railing clearly visible between the columns (Fl 3)
  const upperRailY = midSlabY + midSlabH * 0.5;
  const upperRailH = 0.52;
  const railZ = redFrontZ - 0.26;
  for (const [rx, rw] of [
    [-1.12, 0.96],
    [0.0, 0.88],
    [1.12, 0.96],
  ] as Array<[number, number]>) {
    // Top and bottom rail bars
    batch.addBox('darkMetal', rw, 0.032, 0.032, rx, upperRailY + upperRailH, railZ, { color: DARK_STEEL_HEX });
    batch.addBox('darkMetal', rw, 0.020, 0.020, rx, upperRailY + upperRailH * 0.48, railZ, { color: DARK_STEEL_HEX });
    // Slender vertical balusters
    const nBal = 5;
    for (let b = 0; b < nBal; b++) {
      const bx = rx - rw * 0.44 + (b / (nBal - 1)) * rw * 0.88;
      batch.addBox('darkMetal', 0.018, upperRailH, 0.018, bx, upperRailY + upperRailH * 0.5, railZ, {
        color: DARK_STEEL_HEX,
      });
    }
  }

  // ---- 5. Warm-Ochre Rectangular Open Portal Gate at z=7.80 + Raised Individual Letters ----
  const portOuterW = 3.32;
  const portPierW = 0.42;
  const portOpenW = portOuterW - portPierW * 2; // 2.48
  const portFrontZ = 7.80;
  const portDepth = 1.00;
  const portBackZ = portFrontZ - portDepth; // 6.80
  const portCz = (portFrontZ + portBackZ) * 0.5;
  const portOpenTop = 2.30;
  const portTopY = 3.06;
  const portHeadH = portTopY - portOpenTop; // 0.76

  // Left & right solid warm-ochre piers grounded on concrete plinth bases
  for (const sx of [-1, 1]) {
    const px = sx * (portOuterW * 0.5 - portPierW * 0.5);
    batch.addBox('concreteGrey', portPierW + 0.04, plinthH, portDepth + 0.04, px, plinthCy, portCz, {
      color: PLINTH_HEX,
      worldUvScale: 0.35,
    });
    batch.addBox('ivoryConcrete', portPierW, portOpenTop - plinthY, portDepth, px, plinthY + (portOpenTop - plinthY) * 0.5, portCz, {
      color: OCHRE_PORTAL_HEX,
      worldUvScale: 0.3,
    });
  }
  // Top warm-ochre lintel fascia spanning across portal opening
  batch.addBox('ivoryConcrete', portOuterW, portHeadH, portDepth, 0, portOpenTop + portHeadH * 0.5, portCz, {
    color: OCHRE_PORTAL_HEX,
    worldUvScale: 0.3,
  });
  // Thin coping trim cap on portal top + subtle soffit underside
  batch.addBox('ivoryConcrete', portOuterW + 0.08, 0.065, portDepth + 0.06, 0, portTopY + 0.032, portCz + 0.01, {
    color: 0xe0cba0,
    worldUvScale: 0.4,
  });
  batch.addBox('ivoryConcrete', portOpenW, 0.025, portDepth - 0.06, 0, portOpenTop + 0.012, portCz, {
    color: 0x8e7c5d,
    worldUvScale: 0.42,
  });
  // Recessed porch landing slab connecting portal to building wall
  const landD = portFrontZ - hd;
  batch.addBox('concreteGrey', portOuterW + 0.16, plinthH, landD, 0, plinthCy, hd + landD * 0.5, {
    color: 0xa6a095,
    worldUvScale: 0.38,
  });
  // Open vestibule double-door frame & dark glass lobby visible straight through the portal
  batch.addBox('darkWindow', 2.08, 1.84, 0.06, 0, plinthY + 0.92, glazeZ + 0.04, {
    color: 0x161a1f,
  });
  for (const fx of [-1.04, -0.52, 0.0, 0.52, 1.04]) {
    batch.addBox('darkMetal', 0.042, 1.86, 0.08, fx, plinthY + 0.93, glazeZ + 0.055, { color: 0x262c32 });
  }
  batch.addBox('darkMetal', 2.12, 0.045, 0.08, 0, plinthY + 1.84, glazeZ + 0.055, { color: 0x262c32 });
  batch.addBox('darkMetal', 2.12, 0.042, 0.08, 0, plinthY + 0.96, glazeZ + 0.055, { color: 0x262c32 });
  // Subtle overhead warm porch ceiling light inside open portal
  batch.addBox('warmGlow', 0.92, 0.035, 0.24, 0, portOpenTop - 0.018, portCz);

  // Raised individual numbered 3D letters on the ochre portal lintel
  const label = id === 'boys1' ? 'BOYS HOSTEL 1' : 'BOYS HOSTEL 2';
  addRaisedPortalLetters(batch, label, 0, portOpenTop + portHeadH * 0.52, portFrontZ, 0.205);

  // ---- 6. Center Entrance Steps, Step Handrails & Right-Side Railed Ramp ----
  const stepsCount = 3;
  const stepH = plinthH / stepsCount;
  for (let s = 0; s < stepsCount; s++) {
    const sh = stepH * (s + 1);
    const sz = portFrontZ - 0.12 - s * 0.20;
    batch.addBox('concreteGrey', portOpenW, sh, 0.24, 0, groundY + sh * 0.5, sz, {
      color: s % 2 === 0 ? STEP_HEX : 0x908a80,
      worldUvScale: 0.4,
    });
  }
  // Low-profile steel grab handrails flanking inner portal step edges
  const stepRun = (stepsCount - 1) * 0.20;
  const stepSlopeLen = Math.hypot(stepRun, plinthH);
  const stepSlopeAng = Math.atan2(plinthH, stepRun);
  for (const sx of [-1, 1]) {
    const hx = sx * (portOpenW * 0.5 - 0.08);
    batch.addBox('darkMetal', 0.026, 0.56, 0.026, hx, groundY + 0.28, portFrontZ - 0.10, {
      color: DARK_STEEL_HEX,
    });
    batch.addBox('darkMetal', 0.026, 0.56, 0.026, hx, plinthY + 0.28, portFrontZ - 0.10 - stepRun, {
      color: DARK_STEEL_HEX,
    });
    batch.addBox('darkMetal', 0.030, 0.030, stepSlopeLen + 0.06, hx, groundY + plinthH * 0.5 + 0.56, portFrontZ - 0.10 - stepRun * 0.5, {
      rot: [stepSlopeAng, 0, 0],
      color: DARK_STEEL_HEX,
    });
  }
  // Right-side gently sloped railed concrete ramp along front plinth (+X side of portal)
  addRightRailedRamp(batch, 3.88, portOuterW * 0.5 - 0.02, groundY, plinthY, hd + 0.56, 0.58);
}

/**
 * Builds the -Z rear facade of Boys Hostel 1 & 2 facing the academic block,
 * matching shkDrone11.png: tan/ivory horizontal bands, central brick-red squared
 * surround, tall brick-red corner accent strip & small dark punched windows.
 */
export function buildBoysBackFacade(
  batch: GeometryBatcher,
  dims: BoysFacadeDims,
): void {
  const { plinthY, floorH, roofY, parapetTop, outerW, outerD } = dims;
  const hw = outerW * 0.5; // 8.20
  const hd = outerD * 0.5; // 6.50
  const wallZ = -hd; // -6.50 (outward normal -Z)

  // Wing span between rear projecting corner bays (corner bays run ±[5.86, 8.31])
  const baySpanHalf = hw - 2.34; // 5.86
  const frameHalfW = 2.02;

  // ---- 1. Central Brick-Red Squared Surround Framing Rear Stair/Lobby Bay ----
  const redW = frameHalfW * 2; // 4.04
  const redBot = plinthY + 0.08;
  const redTop = parapetTop - 0.02;
  const redH = redTop - redBot;
  const redDepth = 0.24;
  const redCz = wallZ - redDepth * 0.5 + 0.02;
  const legW = 0.48;
  const topH = 0.52;
  const botH = 0.34;
  const openW = redW - legW * 2;
  const openBot = redBot + botH;
  const openTop = redTop - topH;
  const openH = openTop - openBot;

  // Crisp brick-red squared frame legs, sill, header & cap
  for (const sx of [-1, 1]) {
    batch.addBox('terracotta', legW, redH, redDepth, sx * (frameHalfW - legW * 0.5), (redBot + redTop) * 0.5, redCz, {
      color: BRICK_RED_HEX,
      worldUvScale: 0.3,
    });
  }
  batch.addBox('terracotta', openW + 0.02, botH, redDepth, 0, redBot + botH * 0.5, redCz, {
    color: BRICK_RED_HEX,
    worldUvScale: 0.3,
  });
  batch.addBox('terracotta', openW + 0.02, topH, redDepth, 0, redTop - topH * 0.5, redCz, {
    color: BRICK_RED_HEX,
    worldUvScale: 0.3,
  });
  batch.addBox('terracotta', redW + 0.08, 0.08, redDepth + 0.08, 0, redTop + 0.04, redCz - 0.01, {
    color: BRICK_RED_DARK_HEX,
    worldUvScale: 0.36,
  });

  // Recessed cream/tan interior bay inside the central red frame
  batch.addBox('ivoryConcrete', openW + 0.04, openH + 0.04, 0.06, 0, (openBot + openTop) * 0.5, wallZ - 0.02, {
    color: IVORY_HEX,
    worldUvScale: 0.3,
  });
  // Horizontal tan bands & small dark punched windows across all 4 levels in central bay
  for (let fl = 0; fl < 4; fl++) {
    const fy = plinthY + fl * floorH;
    const wy = fl === 3 ? 7.26 : fy + 0.96;
    if (fl === 1 || fl === 2) {
      batch.addBox('ivoryConcrete', openW, 0.44, 0.09, 0, fy + 0.06, wallZ - 0.045, {
        color: TAN_BAND_HEX,
        worldUvScale: 0.34,
      });
    }
    for (const wx of [-0.88, 0.0, 0.88]) {
      batch.addBox('darkWindow', 0.44, fl === 3 ? 0.66 : 0.78, 0.028, wx, wy, wallZ - 0.06, {
        color: 0xffffff,
      });
      batch.addBox('concreteGrey', 0.52, 0.036, 0.06, wx, wy - (fl === 3 ? 0.35 : 0.41), wallZ - 0.07, {
        color: 0xb6aea2,
        worldUvScale: 0.48,
      });
    }
  }

  // ---- 2. Flanking Rear Bays: Tan/Ivory Bands, Slender Pilasters & Small Black Windows ----
  for (const sx of [-1, 1]) {
    const bayW = baySpanHalf - frameHalfW; // 3.84
    const bayCx = sx * (frameHalfW + bayW * 0.5);

    // Ivory base face flush on rear wall
    batch.addBox('ivoryConcrete', bayW, roofY - plinthY, 0.05, bayCx, plinthY + (roofY - plinthY) * 0.5, wallZ - 0.02, {
      color: IVORY_HEX,
      worldUvScale: 0.28,
    });

    // Horizontal tan-white alternating floor bands (prominent in shkDrone11.png!)
    for (const [bBot, bTop] of [
      [plinthY + floorH - 0.16, plinthY + floorH + 0.24],
      [plinthY + floorH * 2 - 0.16, plinthY + floorH * 2 + 0.24],
      [5.80, 6.56],
    ] as Array<[number, number]>) {
      batch.addBox('ivoryConcrete', bayW + 0.02, bTop - bBot, 0.09, bayCx, (bBot + bTop) * 0.5, wallZ - 0.045, {
        color: TAN_BAND_HEX,
        worldUvScale: 0.32,
      });
    }

    // Slender vertical tan pilasters
    for (const px of [sx * (frameHalfW + 0.10), sx * 3.94, sx * (baySpanHalf - 0.12)]) {
      batch.addBox('ivoryConcrete', 0.22, 5.80 - plinthY, 0.09, px, plinthY + (5.80 - plinthY) * 0.5, wallZ - 0.045, {
        color: TAN_BAND_HEX,
        worldUvScale: 0.34,
      });
    }

    // Crisp ivory parapet cornice band
    batch.addBox('ivoryConcrete', bayW + 0.04, 0.22, 0.18, bayCx, roofY + 0.08, wallZ - 0.06, {
      color: 0xf2ede0,
      worldUvScale: 0.38,
    });

    // Small black punched windows across all 4 storeys
    const winXs = [sx * 2.86, sx * 3.44, sx * 4.48, sx * 5.10];
    for (let fl = 0; fl < 4; fl++) {
      const fy = plinthY + fl * floorH;
      const wy = fl === 3 ? 7.26 : fl === 2 ? 5.26 : fy + 0.96;
      const wh = fl === 3 ? 0.66 : 0.78;
      for (const wx of winXs) {
        batch.addBox('darkWindow', 0.40, wh, 0.028, wx, wy, wallZ - 0.06, {
          color: 0xffffff,
        });
        batch.addBox('concreteGrey', 0.48, 0.036, 0.06, wx, wy - wh * 0.5 - 0.018, wallZ - 0.07, {
          color: 0xb6aea2,
          worldUvScale: 0.48,
        });
      }
    }
  }
}
