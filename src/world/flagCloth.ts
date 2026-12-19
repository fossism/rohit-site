import * as THREE from 'three';
import { createCanvas, finalizeTexture } from './campusSurfaces';

export function createIndianFlagTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(864, 576);
  ['#ff9933', '#ffffff', '#138808'].forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, index * 192, 864, 192);
  });

  ctx.save();
  ctx.translate(432, 288);
  ctx.fillStyle = ctx.strokeStyle = '#000080';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    ctx.moveTo(12, -1);
    ctx.lineTo(32, -2.6);
    ctx.lineTo(83, 0);
    ctx.lineTo(32, 2.6);
    ctx.lineTo(12, 1);
    ctx.fill();
    ctx.rotate(Math.PI / 24);
    ctx.beginPath();
    ctx.arc(80, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(Math.PI / 24);
  }
  ctx.restore();

  // Warp and weft over the dye, with a narrow doubled hem.
  ctx.fillStyle = 'rgba(48,34,18,0.065)';
  for (let x = 0; x < 864; x += 3) ctx.fillRect(x, 0, 1, 576);
  ctx.fillRect(0, 0, 12, 576);
  ctx.fillStyle = 'rgba(255,255,245,0.06)';
  for (let y = 0; y < 576; y += 3) ctx.fillRect(0, y, 864, 1);
  ctx.strokeStyle = 'rgba(65,46,32,0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(12, 5, 846, 566);
  return finalizeTexture(canvas, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: 8 });
}
