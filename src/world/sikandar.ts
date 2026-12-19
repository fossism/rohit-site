import * as THREE from 'three';
import { mergeStaticGroup } from './batch';
import {
  buildUnifiedShopShell,
  createShopExteriorMaterials,
  SHOP_SIGN_Y,
  SHOP_SIGN_Z,
  SHOP_W,
} from './shopExterior';

function board(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 320;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = '#144780';
    c.fillRect(0, 0, 2048, 320);
    c.strokeStyle = '#ffedbb';
    c.lineWidth = 7;
    c.strokeRect(16, 15, 2016, 290);
    c.textAlign = 'center';
    c.font = '900 176px "Arial Black", sans-serif';
    c.fillStyle = '#082654';
    c.fillText('SIKANDAR PHOTOCOPY', 1029, 179, 1920);
    c.fillStyle = '#fff1c4';
    c.fillText('SIKANDAR PHOTOCOPY', 1024, 172, 1920);
    c.font = 'bold 91px "Kohinoor Devanagari", sans-serif';
    c.fillText('सिकंदर फोटो कॉपी', 1024, 276, 1150);
    for (const x of [95, 1500]) c.fillRect(x, 244, 453, 5);
    for (let i = 0; i < 850; i++) {
      c.fillStyle = i % 2 ? '#f4dda51e' : '#12274725';
      c.fillRect((i * 719) % 2048, (i * 113) % 320, 2 + i % 14, 1 + i % 3);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function buildSikandar(parent: THREE.Group): void {
  const shop = new THREE.Group();
  shop.name = 'Sikandar Photocopy';
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const ink = 0x253139, steel = 0x697979, paper = 0xfff9e4, ivory = 0xded8bd;
  const blue = 0x205583, teak = 0x845037, plaster = 0xd7bb8b;
  function part(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
    g.clearGroups();
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const m = new THREE.Mesh(g, paint);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    shop.add(m);
    return m;
  }
  function box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    return part(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  }
  function oval(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    return part(new THREE.SphereGeometry(1, 12, 8).scale(w, h, d), color, x, y, z);
  }

  // Unified rustic red brick shell, flat unfinished light concrete roof,
  // faded mint/cream plaster fascia, and sunbleached pale corrugated lean-to awning.
  const extMats = createShopExteriorMaterials(307);
  box(0x988a74, 0, -0.06, 0.03, SHOP_W, 0.12, 4.06);
  buildUnifiedShopShell(shop, extMats, {
    floorY: 0,
    sideWallThick: 0.3,
    includeFrontPoles: true,
    includeSideBrackets: true,
    includeLintelPier: true,
  });

  // Interior painted plaster backing, damp course, shutter guides and rolled shutter.
  box(plaster, 0, 1.56, -1.79, 5.7, 3.12, 0.04);
  for (const s of [-1, 1]) {
    box(plaster, s * 2.83, 1.56, -0.45, 0.04, 3.12, 2.74);
    box(0x477577, s * 2.827, 0.35, -0.45, 0.046, 0.7, 2.74);
    // Narrow pilaster tying steel shutter guides solidly to the outer brick side walls.
    box(plaster, s * 2.76, 1.28, 0.87, 0.18, 2.56, 0.16);
    box(ink, s * 2.66, 1.32, 0.89, 0.09, 2.64, 0.15);
    box(steel, s * 2.66, 1.32, 0.975, 0.045, 2.64, 0.025);
  }
  for (let i = 0; i < 6; i++) {
    box(0x899797, 0, 2.155 + i * 0.079, 0.87, 5.3, 0.08, 0.06);
    box(steel, 0, 2.12 + i * 0.079, 0.91, 5.3, 0.014, 0.028);
  }
  box(ink, 0, 2.101, 0.89, 5.3, 0.05, 0.1);
  // Blue shop signboard mounted cleanly on the faded mint/cream plaster fascia above awning.
  box(blue, 0, SHOP_SIGN_Y, SHOP_SIGN_Z + 0.012, 5.96, 0.86, 0.05);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.86, 0.84),
    new THREE.MeshBasicMaterial({ map: board() }));
  sign.position.set(0, SHOP_SIGN_Y, SHOP_SIGN_Z + 0.04);
  shop.add(sign);
  box(steel, 0, 2.43, -0.55, 1.58, 0.08, 0.12);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.48, 12),
    new THREE.MeshBasicMaterial({ color: 0xfffce5 }));
  tube.rotation.z = Math.PI / 2;
  tube.position.set(0, 2.366, -0.55);
  shop.add(tube);
  for (const x of [-0.68, 0.68]) box(ink, x, 2.86, -0.55, 0.012, 0.8, 0.012);
  const light = new THREE.PointLight(0xfff7db, 3, 3.8);
  light.position.set(0, 2.24, -0.55);
  shop.add(light);

  // Paper reams, coloured report covers and punched files.
  function stack(x: number, base: number, z: number, count: number) {
    for (let i = 0; i < count; i++) {
      box(i % 2 ? ivory : paper, x, base + 0.024 + i * 0.049, z, 0.32, 0.048, 0.225)
        .rotation.y = Math.sin(i * 7) * 0.065;
    }
  }
  const covers = [blue, 0xaa4938, 0x357464, 0xe1ac4f];
  for (const x of [-2.47, 0, 2.47]) box(teak, x, 1.08, -1.54, 0.06, 2.16, 0.5);
  for (let row = 0; row < 5; row++) {
    const y = 0.33 + row * 0.45;
    box(teak, 0, y, -1.54, 5, 0.04, 0.51);
    for (let i = 0; i < 6; i++) stack(-2.24 + i * 0.393, y + 0.02, -1.49, 2 + (i + row * 3) % 7);
    if (row === 4) continue;
    for (let i = 0; i < 22; i++) {
      const x = 0.14 + i * 0.104;
      box(covers[(i + row) % 4]!, x, y + 0.19, -1.48, 0.092, 0.34, 0.32);
      box(paper, x, y + 0.24, -1.315, 0.062, 0.115, 0.012);
      oval(ink, x, y + 0.09, -1.31, 0.017, 0.017, 0.006);
    }
  }

  // Floor copier: drawers, recessed output, platen and hinged lid.
  const cx = -1.86;
  box(ink, cx, 0.38, 0.61, 0.84, 0.76, 0.75);
  for (let i = 0; i < 3; i++) {
    const y = 0.18 + i * 0.218;
    box(ivory, cx, y, 0.63, 0.86, 0.208, 0.77);
    box(steel, cx, y + 0.043, 1.018, 0.33, 0.05, 0.018);
  }
  box(ivory, -2.18, 0.88, 0.61, 0.22, 0.29, 0.75);
  box(ink, cx, 0.88, 0.36, 0.84, 0.28, 0.27);
  stack(-1.76, 0.76, 0.85, 1);
  box(paper, cx, 1.08, 0.61, 0.94, 0.17, 0.82);
  box(0x668e94, cx, 1.17, 0.61, 0.8, 0.015, 0.68);
  box(paper, cx, 1.182, 0.64, 0.42, 0.012, 0.3);
  box(ivory, cx, 1.39, 0.56, 0.92, 0.085, 0.8).rotation.x = -0.48;
  box(ink, -1.65, 1.075, 1.067, 0.5, 0.14, 0.105);
  box(0x88c6c4, -1.76, 1.075, 1.122, 0.19, 0.084, 0.01);
  for (let i = 0; i < 9; i++) box(ivory, -1.61 + i % 3 * 0.034,
    1.044 + Math.floor(i / 3) * 0.032, 1.122, 0.024, 0.021, 0.01);
  oval(0x49bd77, -1.46, 1.07, 1.124, 0.032, 0.032, 0.012);

  box(teak, 0.28, 0.46, 0.52, 2.84, 0.92, 0.68);
  box(ink, 0.28, 0.055, 0.52, 2.86, 0.11, 0.7);
  for (const x of [-0.63, 0.28, 1.19]) box(0xb47c4d, x, 0.51, 0.864, 0.85, 0.69, 0.02);
  box(0x593c2c, 0.28, 0.96, 0.52, 3, 0.08, 0.82);
  stack(-0.98, 1, 0.68, 4);
  // CRT, keyboard and comb binder.
  box(steel, 1.26, 1.046, 0.43, 0.39, 0.092, 0.34);
  box(ivory, 1.26, 1.29, 0.42, 0.49, 0.41, 0.46);
  box(ink, 1.26, 1.305, 0.655, 0.41, 0.31, 0.024);
  oval(0x405862, 1.26, 1.305, 0.665, 0.201, 0.149, 0.022);
  box(ivory, 1.26, 1.019, 0.8, 0.46, 0.038, 0.16);
  for (let i = 0; i < 5; i++) box(steel, 1.26, 1.04, 0.748 + i * 0.026, 0.41, 0.007, 0.02);
  box(blue, -0.42, 1.043, 0.54, 0.42, 0.086, 0.3);
  for (let i = 0; i < 18; i++) box(ink, -0.59 + i * 0.02, 1.107, 0.58, 0.009, 0.05, 0.05);
  for (const x of [-0.61, -0.23]) box(steel, x, 1.2, 0.47, 0.02, 0.29, 0.02);
  box(ink, -0.42, 1.345, 0.47, 0.42, 0.03, 0.03);

  // Student looking down at ruled notes, backpack towards the street.
  const skin = 0x985a39, shirt = 0x67a7ab, denim = 0x344761;
  for (const s of [-1, 1]) {
    const x = 0.4 + s * 0.115;
    oval(ink, x, 0.058, 1.44, 0.084, 0.058, 0.158);
    part(new THREE.CylinderGeometry(0.103, 0.074, 0.81, 10), denim, x, 0.49, 1.49);
    oval(shirt, 0.4 + s * 0.208, 1.26, 1.45, 0.087, 0.15, 0.105);
    oval(skin, 0.4 + s * 0.216, 1.15, 1.309, 0.061, 0.06, 0.19).rotation.x = 0.32;
    oval(skin, 0.4 + s * 0.163, 1.21, 1.155, 0.069, 0.046, 0.064);
  }
  oval(shirt, 0.4, 1.125, 1.49, 0.245, 0.362, 0.168);
  oval(skin, 0.4, 1.54, 1.43, 0.135, 0.175, 0.15);
  oval(0x241d1a, 0.4, 1.602, 1.456, 0.146, 0.137, 0.156);
  oval(ink, 0.4, 1.163, 1.667, 0.207, 0.28, 0.122);
  oval(0x955133, 0.4, 1.095, 1.749, 0.17, 0.134, 0.067);
  box(paper, 0.4, 1.226, 1.113, 0.32, 0.018, 0.241).rotation.x = 0.45;
  for (let i = 0; i < 7; i++) box(blue, 0.4, 1.275 - i * 0.011, 1.04 + i * 0.023,
    0.24 - i % 3 * 0.03, 0.003, 0.004);
  for (const [x, z, w, d] of [[0.4, 1.5, 0.38, 0.25], [cx, 0.61, 0.63, 0.55],
    [0.28, 0.52, 1.7, 0.55]] as const) {
    oval(0x62584a, x, 0.001, z, w, 0.002, d).castShadow = false;
  }
  mergeStaticGroup(shop);
  parent.add(shop);
}