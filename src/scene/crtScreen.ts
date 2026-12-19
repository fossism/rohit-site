import * as THREE from 'three';
import type { DisposableRegistry } from './types';

export interface CrtScreenController {
  material: THREE.ShaderMaterial;
  setPointer: (nx: number, ny: number) => void;
  setHovered: (hovered: boolean) => void;
  triggerBoop: () => void;
  update: (dt: number, elapsed: number, sourceProgress: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

/**
 * Hand-crafted 26x24 pixel-art Linux penguin (Tux-inspired).
 * Palette codes:
 *  '.' = transparent
 *  'D' = deep shadow mint (body silhouette edge)
 *  'K' = dark phosphor slate (body interior)
 *  'M' = mid mint (flipper/shoulder sheen)
 *  'W' = bright mint (belly / face)
 *  'H' = peak ice-mint (belly highlight)
 *  'B' = warm amber-cream (beak)
 *  'F' = warm amber-cream (feet)
 */
const PENGUIN_ROWS: readonly string[] = [
  '..........DDDDDD..........',
  '........DDKKKKKKDD........',
  '.......DKKKKKKKKKKD.......',
  '......DKKKWWKKWWKKKD......',
  '......DKKWWWWWWWWKKD......',
  '......DKKWWWWWWWWKKD......',
  '......DKKWWWWWWWWKKD......',
  '......DKKWBBBBBBWKKD......',
  '.......DKBBBBBBBBKD.......',
  '......DKKKBBBBBBKKKD......',
  '.....DMKKKKBBBBKKKKMD.....',
  '....DMMKKWWWHHWWWKKMMD....',
  '...DMMKKWWWHHHHWWWKKMMD...',
  '..DMMKKWWWHHHHHHWWWKKMMD..',
  '..DMKKKWWWHHHHHHWWWKKKMD..',
  '..DMKKKWWWHHHHHHWWWKKKMD..',
  '...DMKKWWWHHHHHHWWWKKMD...',
  '....DKKKWWWHHHHWWWKKKD....',
  '.....DKKKWWWWWWWWKKKD.....',
  '....FFFFFFDKKKKDFFFFFF....',
  '...FFFFFFFFDDDDFFFFFFFF...',
  '....FFFFFF......FFFFFF....',
  '..........................',
];

const PALETTE: Record<string, string> = {
  D: '#22694d',
  K: '#0c241b',
  M: '#2fa876',
  W: '#72f4b8',
  H: '#c9ffe5',
  B: '#f4ce72',
  F: '#e9b856',
};

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uTime;
  uniform float uHover;
  uniform float uBoop;
  uniform float uSource;
  uniform float uReducedMotion;

  varying vec2 vUv;

  vec2 barrel(vec2 uv, float amount) {
    vec2 c = uv * 2.0 - 1.0;
    float r2 = dot(c, c);
    c *= 1.0 + r2 * amount;
    return c * 0.5 + 0.5;
  }

  void main() {
    vec2 uv = barrel(vUv, 0.055);
    // Compute derivatives in uniform control flow for all mobile/Metal GPUs
    vec2 gridCoord = uv * vec2(12.0, 9.0);
    vec2 gridFw = max(fwidth(gridCoord), vec2(0.0001));

    // Mask softly outside curved tube aperture
    float outMask = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    if (outMask < 0.5) {
      gl_FragColor = vec4(0.015, 0.032, 0.024, 1.0);
      return;
    }

    vec3 baseCol = texture2D(uTex, uv).rgb;

    // Velvety phosphor bloom tap (5-tap cross)
    vec2 px = vec2(1.0 / 1024.0, 1.0 / 768.0) * 3.0;
    vec3 glow = (
      texture2D(uTex, uv + vec2(px.x, 0.0)).rgb +
      texture2D(uTex, uv - vec2(px.x, 0.0)).rgb +
      texture2D(uTex, uv + vec2(0.0, px.y)).rgb +
      texture2D(uTex, uv - vec2(0.0, px.y)).rgb
    ) * 0.25;

    vec2 pxWide = vec2(1.0 / 1024.0, 1.0 / 768.0) * 8.5;
    vec3 halo = (
      texture2D(uTex, uv + vec2(pxWide.x, 0.0)).rgb +
      texture2D(uTex, uv - vec2(pxWide.x, 0.0)).rgb +
      texture2D(uTex, uv + vec2(0.0, pxWide.y)).rgb +
      texture2D(uTex, uv - vec2(0.0, pxWide.y)).rgb
    ) * 0.25;

    vec3 col = baseCol + glow * 0.42 + halo * 0.22;

    // Authentic fine raster scanlines
    float scan = 0.88 + 0.12 * sin(uv.y * 768.0 * 1.15);
    col *= scan;

    // Delicate phosphor shadow mask triad shimmer
    float mask = 0.96 + 0.04 * sin(uv.x * 1024.0 * 1.5);
    col *= mask;

    // Gentle rolling CRT refresh band (paused in reduced motion)
    float motion = 1.0 - uReducedMotion;
    float waveY = fract(uTime * 0.14);
    float band = smoothstep(0.08, 0.0, abs(uv.y - waveY)) * 0.075 * motion;
    col += vec3(0.05, 0.20, 0.13) * band;

    // Subtle boop refresh ripple on click
    if (uBoop > 0.001) {
      float ring = smoothstep(0.09, 0.0, abs(uv.y - (1.0 - uBoop)));
      col += vec3(0.22, 0.72, 0.50) * ring * 0.35;
    }

    // Subtle curved green-black tube base floor glow + corner vignette
    vec2 vigC = vUv * 2.0 - 1.0;
    float vig = smoothstep(1.38, 0.35, length(vigC));
    vec3 tubeBase = vec3(0.022, 0.058, 0.042) * (0.65 + 0.35 * vig);
    col = mix(tubeBase, col, 0.94);

    // Subtle ambient phosphor flicker
    float flicker = 1.0 + motion * (sin(uTime * 43.0) * 0.006 + sin(uTime * 19.0) * 0.004);
    col *= flicker;

    // Hover luminous boost
    col *= 1.0 + uHover * 0.14;

    // Blueprint calibration crosshair grid overlay when in Source/Explode mode
    if (uSource > 0.001) {
      vec2 grid = abs(fract(gridCoord - 0.5) - 0.5) / gridFw;
      float line = 1.0 - min(min(grid.x, grid.y), 1.0);
      col += vec3(0.18, 0.85, 0.58) * line * 0.18 * uSource;
    }

    // Edge vignette darkening into bezel recess
    float edgeDark = smoothstep(1.18, 0.62, max(abs(vigC.x), abs(vigC.y)));
    col *= 0.48 + 0.52 * edgeDark;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createCrtScreen(reg: DisposableRegistry): CrtScreenController {
  const width = 1024;
  const height = 768;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for CRT screen');
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  reg.textures.add(tex);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTex: { value: tex },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uBoop: { value: 0 },
      uSource: { value: 0 },
      uReducedMotion: { value: 0 },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    toneMapped: false,
  });
  reg.materials.add(material);

  // Interactive penguin state
  let targetEyeX = 0;
  let targetEyeY = 0;
  let eyeX = 0;
  let eyeY = 0;
  let hovered = false;
  let hoverSmooth = 0;
  let boop = 0;
  let nextBlinkIn = 2.6;
  let blinkTimer = 0;
  let doubleBlinkPending = false;
  let lastDrawSignature = '';
  let hopPhase = 0;

  const draw = (cursorOn: boolean, blinking: boolean, happy: boolean, bobPx: number, wingTilt: boolean): void => {
    const gx = Math.round(eyeX * 1.3);
    const gy = Math.round(eyeY * 1.0);
    const sig = `${cursorOn ? 1 : 0}|${blinking ? 1 : 0}|${happy ? 1 : 0}|${gx}|${gy}|${bobPx}|${wingTilt ? 1 : 0}`;
    if (sig === lastDrawSignature) return;
    lastDrawSignature = sig;

    // Deep near-black emerald CRT glass base
    ctx.fillStyle = '#06120d';
    ctx.fillRect(0, 0, width, height);

    // Subtle interior phosphor radial lift behind penguin
    const glow = ctx.createRadialGradient(width * 0.5, height * 0.44, 40, width * 0.5, height * 0.44, 440);
    glow.addColorStop(0, 'rgba(42, 165, 114, 0.22)');
    glow.addColorStop(0.55, 'rgba(18, 72, 52, 0.10)');
    glow.addColorStop(1, 'rgba(6, 18, 13, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Delicate ASCII frame border corners
    ctx.strokeStyle = 'rgba(110, 242, 180, 0.42)';
    ctx.lineWidth = 3;
    const padX = 56;
    const padY = 48;
    const br = 36;
    ctx.beginPath();
    // TL
    ctx.moveTo(padX, padY + br);
    ctx.lineTo(padX, padY);
    ctx.lineTo(padX + br, padY);
    // TR
    ctx.moveTo(width - padX - br, padY);
    ctx.lineTo(width - padX, padY);
    ctx.lineTo(width - padX, padY + br);
    // BL
    ctx.moveTo(padX, height - padY - br);
    ctx.lineTo(padX, height - padY);
    ctx.lineTo(padX + br, height - padY);
    // BR
    ctx.moveTo(width - padX - br, height - padY);
    ctx.lineTo(width - padX, height - padY);
    ctx.lineTo(width - padX, height - padY - br);
    ctx.stroke();

    // Minimal top terminal bar
    ctx.fillStyle = '#53d99d';
    ctx.font = '600 28px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('tty1 · rohit@local', padX + 24, padY + 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(114, 244, 184, 0.65)';
    ctx.fillText('FOSS · OS', width - padX - 24, padY + 14);

    // Thin divider dash rule
    ctx.fillStyle = 'rgba(114, 244, 184, 0.22)';
    ctx.fillRect(padX + 24, padY + 54, width - (padX + 24) * 2, 2);

    // Draw large crisp pixel-art Linux penguin!
    const px = 18;
    const rows = PENGUIN_ROWS.length;
    const cols = PENGUIN_ROWS[0]?.length ?? 26;
    const startX = Math.round((width - cols * px) * 0.5);
    const startY = Math.round(134 + bobPx);

    // Subtle phosphor shadow disc underneath penguin feet
    ctx.fillStyle = 'rgba(42, 165, 114, 0.22)';
    ctx.beginPath();
    ctx.ellipse(width * 0.5, startY + rows * px - 12, 155, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let r = 0; r < rows; r++) {
      const row = PENGUIN_ROWS[r];
      if (!row) continue;
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (!ch || ch === '.') continue;
        let color = PALETTE[ch];
        if (!color) continue;

        // Playful mini flipper wiggle on right side during hover/boop
        let drawY = startY + r * px;
        if (wingTilt && c >= 21 && r >= 11 && r <= 16) {
          drawY -= px;
        }
        ctx.fillStyle = color;
        // Rounded CRT phosphor pixel block (tiny crisp gap between pixels)
        ctx.fillRect(startX + c * px + 1.2, drawY + 1.2, px - 2.4, px - 2.4);
      }
    }

    // Dynamic expressive eyes drawn right on penguin's face!
    const leftEyeCx = startX + 10.5 * px;
    const rightEyeCx = startX + 15.5 * px;
    const eyeCy = startY + 5.0 * px;

    if (happy) {
      // Cute happy squint ^ ^ arcs
      ctx.strokeStyle = '#081b14';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftEyeCx - 13, eyeCy + 6);
      ctx.lineTo(leftEyeCx, eyeCy - 9);
      ctx.lineTo(leftEyeCx + 13, eyeCy + 6);
      ctx.moveTo(rightEyeCx - 13, eyeCy + 6);
      ctx.lineTo(rightEyeCx, eyeCy - 9);
      ctx.lineTo(rightEyeCx + 13, eyeCy + 6);
      ctx.stroke();

      // Tiny rosy mint blush cheeks
      ctx.fillStyle = 'rgba(244, 206, 114, 0.52)';
      ctx.fillRect(startX + 7.8 * px, startY + 6.4 * px, 16, 10);
      ctx.fillRect(startX + 17.3 * px, startY + 6.4 * px, 16, 10);
    } else if (blinking) {
      // Calm blinking closed lids
      ctx.fillStyle = '#091d15';
      ctx.fillRect(leftEyeCx - 14, eyeCy - 2, 28, 7);
      ctx.fillRect(rightEyeCx - 14, eyeCy - 2, 28, 7);
    } else {
      // Expressive tracking pupils!
      const pSize = 15;
      const ox = gx * 7;
      const oy = gy * 5;
      ctx.fillStyle = '#071a12';
      ctx.fillRect(leftEyeCx - pSize * 0.5 + ox, eyeCy - pSize * 0.5 + oy, pSize, pSize + 4);
      ctx.fillRect(rightEyeCx - pSize * 0.5 + ox, eyeCy - pSize * 0.5 + oy, pSize, pSize + 4);

      // Tiny ice-mint pixel catchlights
      ctx.fillStyle = '#e2fff2';
      ctx.fillRect(leftEyeCx - pSize * 0.5 + ox + 2, eyeCy - pSize * 0.5 + oy + 2, 5, 5);
      ctx.fillRect(rightEyeCx - pSize * 0.5 + ox + 2, eyeCy - pSize * 0.5 + oy + 2, 5, 5);
    }

    // Crisp minimal ASCII status line + blinking prompt at bottom
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#4ad198';
    ctx.font = '600 30px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText('uptime: 24/7 · kernel: open-source', padX + 28, 566);

    const promptY = 626;
    ctx.font = '700 40px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = '#80f9c1';
    const promptText = 'rohit@local:~$ ';
    ctx.fillText(promptText, padX + 28, promptY);

    const metrics = ctx.measureText(promptText);
    if (cursorOn) {
      ctx.fillStyle = '#d8ffec';
      ctx.fillRect(padX + 28 + metrics.width + 2, promptY + 4, 24, 38);
    } else {
      ctx.strokeStyle = 'rgba(130, 245, 192, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(padX + 28 + metrics.width + 2, promptY + 4, 24, 38);
    }

    tex.needsUpdate = true;
  };

  // Paint initial frame immediately so first render is never blank
  draw(true, false, false, 0, false);

  return {
    material,
    setPointer(nx: number, ny: number): void {
      targetEyeX = THREE.MathUtils.clamp(nx, -1, 1);
      targetEyeY = THREE.MathUtils.clamp(-ny, -1, 1);
    },
    setHovered(h: boolean): void {
      hovered = h;
    },
    triggerBoop(): void {
      boop = 1.0;
      hopPhase = 1.0;
    },
    update(dt: number, elapsed: number, sourceProgress: number, reducedMotion: boolean): void {
      const uniforms = material.uniforms as {
        uTime: { value: number };
        uHover: { value: number };
        uBoop: { value: number };
        uSource: { value: number };
        uReducedMotion: { value: number };
      };
      uniforms.uTime.value = elapsed;
      uniforms.uSource.value = sourceProgress;
      uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;

      hoverSmooth = THREE.MathUtils.lerp(hoverSmooth, hovered ? 1 : 0, Math.min(1, dt * 8));
      uniforms.uHover.value = hoverSmooth;

      if (boop > 0) {
        boop = Math.max(0, boop - dt * 2.2);
        uniforms.uBoop.value = boop;
      }

      if (hopPhase > 0) {
        hopPhase = Math.max(0, hopPhase - dt * 3.0);
      }

      if (reducedMotion) {
        eyeX = 0;
        eyeY = 0;
        draw(true, false, hovered, 0, false);
        return;
      }

      // Smooth eye tracking toward pointer
      const followRate = Math.min(1, dt * 7.5);
      eyeX = THREE.MathUtils.lerp(eyeX, targetEyeX, followRate);
      eyeY = THREE.MathUtils.lerp(eyeY, targetEyeY, followRate);

      // Blink timer
      let blinking = false;
      if (blinkTimer > 0) {
        blinkTimer = Math.max(0, blinkTimer - dt);
        blinking = blinkTimer > 0;
      } else {
        nextBlinkIn -= dt;
        if (nextBlinkIn <= 0) {
          blinkTimer = 0.14;
          if (doubleBlinkPending) {
            doubleBlinkPending = false;
            nextBlinkIn = 3.2 + Math.random() * 2.8;
          } else if (Math.random() < 0.25) {
            doubleBlinkPending = true;
            nextBlinkIn = 0.16;
          } else {
            nextBlinkIn = 3.0 + Math.random() * 2.8;
          }
        }
      }

      const happy = hovered || boop > 0.2;
      const bobPx = hopPhase > 0 ? Math.round(-Math.sin(hopPhase * Math.PI) * 16) : 0;
      const wingTilt = happy && Math.sin(elapsed * 9.0) > 0;
      const cursorOn = Math.floor(elapsed * 1.85) % 2 === 0;

      draw(cursorOn, blinking, happy, bobPx, wingTilt);
    },
    dispose(): void {
      tex.dispose();
      material.dispose();
    },
  };
}
