import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createCrtScreen, type CrtScreenController } from './crtScreen';
import {
  attachWireframe,
  createBeveledApertureFrame,
  createCoiledCordGeometry,
  createCrtTubeGeometry,
  createCurledPaperGeometry,
  createCurvedScreenGeometry,
  createFloppyBodyGeometry,
  createKeyboardWedgeGeometry,
  createKeycapGeometry,
  createMouseCordGeometry,
  createMouseShellGeometry,
} from './geometry';
import {
  createAssetTagTexture,
  createBrushedMetalTexture,
  createCharcoalPlasticTextures,
  createContactShadowTexture,
  createDriveBadgeTexture,
  createFloppyLabelTexture,
  createFossClubStickerTexture,
  createIvoryPlasticTextures,
  createKeyLegendAtlas,
  createMaskingTapeTexture,
  createMonitorBadgeTexture,
  createPcbTexture,
  createPenguinStickerTexture,
  createStickyNoteTexture,
} from './textures';
import type {
  DisposableRegistry,
  ExplodeEntry,
  HoverGroup,
  HoverGroupId,
  PickId,
} from './types';

export interface WorkstationRig {
  root: THREE.Group;
  screen: CrtScreenController;
  explodeEntries: ExplodeEntry[];
  hoverGroups: Map<HoverGroupId, HoverGroup>;
  guideLineMaterials: THREE.LineDashedMaterial[];
  shadowMaterials: THREE.MeshBasicMaterial[];
  screenLight: THREE.PointLight;
  ledMaterials: THREE.MeshStandardMaterial[];
  crtTubeGlowMat: THREE.MeshBasicMaterial;
  setExplodeVisual: (progress: number, elapsed: number) => void;
}

function tagPickable(obj: THREE.Object3D, pickId: PickId, hoverGroupId: HoverGroupId): void {
  obj.traverse((child) => {
    child.userData.pickId = pickId;
    child.userData.hoverGroupId = hoverGroupId;
  });
}

function addExplodeEntry(
  list: ExplodeEntry[],
  object: THREE.Object3D,
  offsetPos: [number, number, number],
  offsetRot: [number, number, number] = [0, 0, 0],
  delay = 0,
  wireframes: THREE.LineBasicMaterial[] = [],
): void {
  list.push({
    object,
    basePos: object.position.clone(),
    baseRot: object.rotation.clone(),
    offsetPos: new THREE.Vector3(offsetPos[0], offsetPos[1], offsetPos[2]),
    offsetRot: new THREE.Euler(offsetRot[0], offsetRot[1], offsetRot[2]),
    delay,
    wireframes,
  });
}

function trackGeo<T extends THREE.BufferGeometry>(g: T, reg: DisposableRegistry): T {
  reg.geometries.add(g);
  return g;
}

function trackMat<T extends THREE.Material>(m: T, reg: DisposableRegistry): T {
  reg.materials.add(m);
  return m;
}

function mergeStaticGeometries(parts: THREE.BufferGeometry[], reg: DisposableRegistry): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  for (let i = 0; i < parts.length; i++) {
    parts[i]?.dispose();
  }
  if (!merged) {
    throw new Error('Failed to merge static geometries');
  }
  return trackGeo(merged, reg);
}

interface KeyDef {
  label: string;
  w: number; // in units (1u = 0.145)
  x: number; // center x in u from row start
  row: number;
  kind: 'alpha' | 'mod' | 'esc' | 'accent';
}

function buildKeyLayout(): KeyDef[] {
  const rows: { label: string; w?: number; kind?: 'alpha' | 'mod' | 'esc' | 'accent' }[][] = [
    [
      { label: 'ESC', w: 1, kind: 'esc' },
      { label: '1' }, { label: '2' }, { label: '3' }, { label: '4' }, { label: '5' },
      { label: '6' }, { label: '7' }, { label: '8' }, { label: '9' }, { label: '0' },
      { label: '-' }, { label: '=' },
      { label: 'BKSP', w: 2.0, kind: 'mod' },
    ],
    [
      { label: 'TAB', w: 1.5, kind: 'mod' },
      { label: 'Q' }, { label: 'W' }, { label: 'E' }, { label: 'R' }, { label: 'T' },
      { label: 'Y' }, { label: 'U' }, { label: 'I' }, { label: 'O' }, { label: 'P' },
      { label: '[' }, { label: ']' },
      { label: '\\', w: 1.5, kind: 'mod' },
    ],
    [
      { label: 'CAPS', w: 1.75, kind: 'mod' },
      { label: 'A' }, { label: 'S' }, { label: 'D' }, { label: 'F' }, { label: 'G' },
      { label: 'H' }, { label: 'J' }, { label: 'K' }, { label: 'L' },
      { label: ';' }, { label: "'" },
      { label: 'RET', w: 2.25, kind: 'accent' },
    ],
    [
      { label: 'SHF', w: 2.25, kind: 'mod' },
      { label: 'Z' }, { label: 'X' }, { label: 'C' }, { label: 'V' }, { label: 'B' },
      { label: 'N' }, { label: 'M' }, { label: ',' }, { label: '.' }, { label: '/' },
      { label: 'SHF', w: 1.75, kind: 'mod' },
      { label: '▲', w: 1.0, kind: 'mod' },
    ],
    [
      { label: 'CTRL', w: 1.4, kind: 'mod' },
      { label: 'ALT', w: 1.25, kind: 'mod' },
      { label: 'META', w: 1.25, kind: 'mod' },
      { label: '', w: 5.85, kind: 'alpha' }, // Spacebar
      { label: 'ALT', w: 1.25, kind: 'mod' },
      { label: '◄', w: 1.0, kind: 'mod' },
      { label: '▼', w: 1.0, kind: 'mod' },
      { label: '►', w: 1.0, kind: 'mod' },
    ],
  ];

  const defs: KeyDef[] = [];
  rows.forEach((rowItems, row) => {
    let cursor = 0;
    rowItems.forEach((item) => {
      const w = item.w ?? 1;
      defs.push({
        label: item.label,
        w,
        x: cursor + w * 0.5,
        row,
        kind: item.kind ?? 'alpha',
      });
      cursor += w;
    });
  });
  return defs;
}

export function buildWorkstationRig(reg: DisposableRegistry): WorkstationRig {
  const root = new THREE.Group();
  root.name = 'rohit-workstation';

  const explodeEntries: ExplodeEntry[] = [];
  const hoverGroups = new Map<HoverGroupId, HoverGroup>();
  const guideLineMaterials: THREE.LineDashedMaterial[] = [];
  const shadowMaterials: THREE.MeshBasicMaterial[] = [];
  const ledMaterials: THREE.MeshStandardMaterial[] = [];

  // --- Shared procedural PBR textures & materials ---
  const ivoryTex = createIvoryPlasticTextures(reg);
  const charcoalTex = createCharcoalPlasticTextures(reg);
  const metalTex = createBrushedMetalTexture(reg);
  const pcbTex = createPcbTexture(reg);
  const shadowTex = createContactShadowTexture(reg);

  const ivoryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6decb,
      map: ivoryTex.map,
      bumpMap: ivoryTex.bumpMap,
      bumpScale: 0.008,
      roughnessMap: ivoryTex.roughnessMap,
      roughness: 0.62,
      metalness: 0.03,
      envMapIntensity: 0.9,
    }),
    reg,
  );

  // Slightly warmer aged ivory for monitor housing & keyboard outer shell variation
  const ivoryWarmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xddd2b9,
      map: ivoryTex.map,
      bumpMap: ivoryTex.bumpMap,
      bumpScale: 0.009,
      roughnessMap: ivoryTex.roughnessMap,
      roughness: 0.64,
      metalness: 0.03,
      envMapIntensity: 0.88,
    }),
    reg,
  );

  const taupeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb7ae98,
      map: ivoryTex.map,
      bumpMap: ivoryTex.bumpMap,
      bumpScale: 0.006,
      roughness: 0.62,
      metalness: 0.04,
      envMapIntensity: 0.8,
    }),
    reg,
  );

  const charcoalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x353732,
      map: charcoalTex.map,
      bumpMap: charcoalTex.bumpMap,
      bumpScale: 0.007,
      roughnessMap: charcoalTex.roughnessMap,
      roughness: 0.72,
      metalness: 0.08,
      envMapIntensity: 0.75,
    }),
    reg,
  );

  const deepSlotMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111210,
      roughness: 0.95,
      metalness: 0.05,
    }),
    reg,
  );

  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222320,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.55,
    }),
    reg,
  );

  const orangeAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd95826,
      roughness: 0.42,
      metalness: 0.06,
      envMapIntensity: 0.95,
    }),
    reg,
  );

  const brushedMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4d7d2,
      map: metalTex,
      roughness: 0.34,
      metalness: 0.86,
      envMapIntensity: 1.15,
    }),
    reg,
  );

  const screwMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b7e79,
      roughness: 0.38,
      metalness: 0.85,
    }),
    reg,
  );

  const pcbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pcbTex,
      roughness: 0.48,
      metalness: 0.22,
      emissive: new THREE.Color(0x0b2a1d),
      emissiveIntensity: 0.35,
    }),
    reg,
  );

  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc26e38,
      roughness: 0.32,
      metalness: 0.84,
    }),
    reg,
  );

  const mintLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7df5bc,
      emissive: new THREE.Color(0x5ff5b0),
      emissiveIntensity: 2.1,
      roughness: 0.25,
      toneMapped: false,
    }),
    reg,
  );
  ledMaterials.push(mintLedMat);

  const amberLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7a440,
      emissive: new THREE.Color(0xe67222),
      emissiveIntensity: 1.5,
      roughness: 0.28,
      toneMapped: false,
    }),
    reg,
  );
  ledMaterials.push(amberLedMat);

  // Subtle baked AO contact shadow helper (no visible floor slab!)
  const addContactShadow = (x: number, z: number, sx: number, sz: number, opacity: number, rotY = 0): void => {
    const geo = trackGeo(new THREE.PlaneGeometry(sx, sz), reg);
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
      reg,
    );
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI * 0.5;
    m.rotation.z = rotY;
    m.position.set(x, 0.003, z);
    m.raycast = () => {};
    m.renderOrder = -2;
    root.add(m);
    shadowMaterials.push(mat);
  };

  addContactShadow(0.0, -0.34, 4.9, 3.6, 0.72); // drive base AO
  addContactShadow(-0.22, 1.66, 3.9, 1.8, 0.64); // keyboard AO
  addContactShadow(1.62, 1.56, 1.15, 1.35, 0.56, -0.18); // mouse AO
  addContactShadow(2.04, 0.64, 1.65, 1.65, 0.54); // floppy stack AO
  addContactShadow(-1.92, -0.05, 0.85, 2.9, 0.36); // coiled cord AO

  // Helper to place recessed micro-screws
  const screwGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10), reg);
  screwGeo.rotateX(Math.PI * 0.5);
  const addScrew = (parent: THREE.Object3D, x: number, y: number, z: number, rotY = 0): void => {
    const m = new THREE.Mesh(screwGeo, screwMat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    parent.add(m);
  };

  // =========================================================================
  // 1. DRIVE BASE (LOW DESKTOP UNIT)
  // =========================================================================
  const baseAnchor = new THREE.Group();
  baseAnchor.position.set(0, 0, -0.34);
  root.add(baseAnchor);

  // Lower chassis pan + feet
  const baseLower = new THREE.Group();
  baseLower.name = 'drive-base-lower';
  baseAnchor.add(baseLower);

  const footGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.145, 0.058, 18), reg);
  const footOffsets: [number, number][] = [
    [-1.34, -0.84],
    [1.34, -0.84],
    [-1.34, 0.84],
    [1.34, 0.84],
  ];
  footOffsets.forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(fx, 0.029, fz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    baseLower.add(foot);
  });

  const panMesh = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(3.16, 0.11, 2.16, 3, 0.03), reg),
    charcoalMat,
  );
  panMesh.position.set(0, 0.105, 0);
  panMesh.castShadow = true;
  panMesh.receiveShadow = true;
  const baseLowerWires = [attachWireframe(panMesh, reg)];
  baseLower.add(panMesh);

  // Internal motherboard PCB revealed in source/explode mode
  const mainPcb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.84, 0.032, 1.84), reg),
    pcbMat,
  );
  mainPcb.position.set(0, 0.175, 0);
  const pcbWires = [attachWireframe(mainPcb, reg, 0x72f7ba, 15)];
  baseLower.add(mainPcb);

  // Tactile IC chips, CPU heatspreader, capacitors on mainboard
  const chipGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.048, 0.16), reg);
  const chipPositions: [number, number, number][] = [
    [-0.95, 0.215, 0.42],
    [-0.50, 0.215, 0.42],
    [-0.95, 0.215, 0.08],
    [-0.50, 0.215, 0.08],
    [-0.92, 0.215, -0.35],
    [0.08, 0.215, 0.48],
    [0.52, 0.215, 0.48],
  ];
  chipPositions.forEach(([cx, cy, cz]) => {
    const chip = new THREE.Mesh(chipGeo, charcoalMat);
    chip.position.set(cx, cy, cz);
    baseLower.add(chip);
  });

  // Hero CPU ceramic package
  const cpu = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.46, 0.06, 0.46, 2, 0.015), reg),
    brushedMetalMat,
  );
  cpu.position.set(-0.22, 0.22, -0.22);
  baseLower.add(cpu);

  // Tiny orange + emerald electrolytic capacitors
  const capGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 12), reg);
  const capPos: [number, number, boolean][] = [
    [-1.22, 0.56, true],
    [-1.22, 0.36, false],
    [-1.22, -0.18, true],
    [0.24, -0.45, false],
    [0.42, -0.45, true],
  ];
  capPos.forEach(([x, z, orange]) => {
    const cap = new THREE.Mesh(capGeo, orange ? orangeAccentMat : charcoalMat);
    cap.position.set(x, 0.24, z);
    baseLower.add(cap);
  });

  // Internal drive bay mechanical cage (lifts slightly between PCB and shell in explode mode)
  const driveCage = new THREE.Group();
  driveCage.name = 'drive-cage';
  baseAnchor.add(driveCage);

  const cageBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.30, 0.21, 1.48), reg),
    brushedMetalMat,
  );
  cageBox.position.set(0.76, 0.31, 0.20);
  const cageWires = [attachWireframe(cageBox, reg)];
  driveCage.add(cageBox);

  const spindle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20), reg),
    copperMat,
  );
  spindle.position.set(0.76, 0.43, 0.24);
  driveCage.add(spindle);

  // Upper ivory desktop housing
  const baseUpper = new THREE.Group();
  baseUpper.name = 'drive-base-upper';
  baseAnchor.add(baseUpper);

  const baseBody = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(3.28, 0.43, 2.28, 4, 0.065), reg),
    ivoryMat,
  );
  baseBody.position.set(0, 0.355, 0);
  baseBody.castShadow = true;
  baseBody.receiveShadow = true;
  const baseUpperWires = [attachWireframe(baseBody, reg, 0x5df7b8, 18)];
  baseUpper.add(baseBody);

  // Dark parting seam trim collar around lower lip
  const seamRim = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(3.29, 0.022, 2.29, 2, 0.008), reg),
    deepSlotMat,
  );
  seamRim.position.set(0, 0.155, 0);
  baseUpper.add(seamRim);

  // Front fascia recess frame
  const fasciaRecess = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(3.04, 0.30, 0.04, 2, 0.014), reg),
    taupeMat,
  );
  fasciaRecess.position.set(0, 0.36, 1.132);
  baseUpper.add(fasciaRecess);

  // Left fascia: horizontal cooling louvers (merged into 1 draw call with side louvers below)
  const baseDarkSlotGeos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.BoxGeometry(0.92, 0.016, 0.03);
    g.translate(-0.98, 0.275 + i * 0.034, 1.148);
    baseDarkSlotGeos.push(g);
  }

  // Nameplate badge: ROHIT-86 / OPEN SYS
  const driveBadgeTex = createDriveBadgeTexture(reg);
  const driveBadgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: driveBadgeTex,
      roughness: 0.36,
      metalness: 0.42,
    }),
    reg,
  );
  const driveBadge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.165, 0.022), reg),
    driveBadgeMat,
  );
  driveBadge.position.set(-0.14, 0.39, 1.15);
  baseUpper.add(driveBadge);

  // Burnt-orange power rocker switch + mint power LED
  const switchWell = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.095, 0.025), reg),
    deepSlotMat,
  );
  switchWell.position.set(-0.34, 0.255, 1.148);
  baseUpper.add(switchWell);

  const rocker = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.105, 0.068, 0.045, 2, 0.01), reg),
    orangeAccentMat,
  );
  rocker.position.set(-0.34, 0.255, 1.162);
  rocker.rotation.x = -0.14;
  baseUpper.add(rocker);

  const pwrLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.022, 0.02), reg),
    mintLedMat,
  );
  pwrLed.position.set(-0.14, 0.255, 1.152);
  baseUpper.add(pwrLed);

  // Right fascia: Dual floppy bays (5.25" top + 3.5" bottom)
  const bay525 = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.18, 0.135, 0.045, 2, 0.012), reg),
    charcoalMat,
  );
  bay525.position.set(0.84, 0.42, 1.142);
  baseUpper.add(bay525);

  const slot525 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.96, 0.024, 0.03), reg),
    deepSlotMat,
  );
  slot525.position.set(0.84, 0.42, 1.16);
  baseUpper.add(slot525);

  // Chunky rotating latch lever on 5.25" drive
  const latch = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.16, 0.038, 0.055, 2, 0.008), reg),
    rubberMat,
  );
  latch.position.set(0.84, 0.445, 1.178);
  latch.rotation.z = 0.04;
  baseUpper.add(latch);

  const latchPip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.03, 0.014, 0.015), reg),
    orangeAccentMat,
  );
  latchPip.position.set(0.84, 0.445, 1.204);
  baseUpper.add(latchPip);

  const led525 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.042, 0.016, 0.016), reg),
    amberLedMat,
  );
  led525.position.set(0.36, 0.388, 1.162);
  baseUpper.add(led525);

  // 3.5" lower floppy bay with brushed shutter peeking inside + eject button
  const bay35 = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.18, 0.115, 0.045, 2, 0.012), reg),
    charcoalMat,
  );
  bay35.position.set(0.84, 0.275, 1.142);
  baseUpper.add(bay35);

  const slot35 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.022, 0.03), reg),
    deepSlotMat,
  );
  slot35.position.set(0.78, 0.282, 1.16);
  baseUpper.add(slot35);

  // Tiny glint of brushed steel flap inside slot
  const flap35 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.012, 0.012), reg),
    brushedMetalMat,
  );
  flap35.position.set(0.78, 0.282, 1.158);
  baseUpper.add(flap35);

  const ejectBtn = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.088, 0.034, 0.04, 2, 0.008), reg),
    ivoryWarmMat,
  );
  ejectBtn.position.set(1.24, 0.268, 1.166);
  baseUpper.add(ejectBtn);

  const led35 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.038, 0.014, 0.016), reg),
    mintLedMat,
  );
  led35.position.set(0.36, 0.268, 1.162);
  baseUpper.add(led35);

  // Side cooling louvers on drive base (left & right, merged with front louvers)
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 4; i++) {
      const g = new THREE.BoxGeometry(0.022, 0.018, 0.72);
      g.translate(side * 1.638, 0.27 + i * 0.045, -0.18);
      baseDarkSlotGeos.push(g);
    }
  });
  baseUpper.add(new THREE.Mesh(mergeStaticGeometries(baseDarkSlotGeos, reg), deepSlotMat));

  // Subtle front corner screws on drive fascia
  addScrew(baseUpper, -1.46, 0.45, 1.15);
  addScrew(baseUpper, -1.46, 0.26, 1.15);
  addScrew(baseUpper, 1.46, 0.45, 1.15);
  addScrew(baseUpper, 1.46, 0.26, 1.15);

  // Rear panel ports & GEC lab asset sticker
  const iec = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.04), reg),
    deepSlotMat,
  );
  iec.position.set(-1.12, 0.31, -1.14);
  baseUpper.add(iec);

  const dsub = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.38, 0.11, 0.04), reg),
    brushedMetalMat,
  );
  dsub.position.set(0.86, 0.32, -1.14);
  baseUpper.add(dsub);

  const assetTex = createAssetTagTexture(reg);
  const assetMat = trackMat(
    new THREE.MeshStandardMaterial({ map: assetTex, roughness: 0.46, metalness: 0.35 }),
    reg,
  );
  const assetTag = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.17), reg), assetMat);
  assetTag.rotation.y = Math.PI;
  assetTag.position.set(-0.22, 0.36, -1.146);
  baseUpper.add(assetTag);

  addExplodeEntry(explodeEntries, baseLower, [0, -0.34, 0], [0, 0, 0], 0.0, [...baseLowerWires, ...pcbWires]);
  addExplodeEntry(explodeEntries, driveCage, [0, 0.06, 0], [0, 0, 0], 0.06, cageWires);
  addExplodeEntry(explodeEntries, baseUpper, [0, 0.56, 0], [0, 0, 0], 0.11, baseUpperWires);

  // =========================================================================
  // 2. SWIVEL-TILT PEDESTAL COLLAR
  // =========================================================================
  const pedestal = new THREE.Group();
  pedestal.name = 'monitor-pedestal';
  pedestal.position.set(0, 0.57, -0.36);
  root.add(pedestal);

  const pedRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.86, 0.94, 0.08, 36), reg),
    charcoalMat,
  );
  pedRing.position.y = 0.04;
  pedRing.castShadow = true;
  pedRing.receiveShadow = true;
  const pedWires = [attachWireframe(pedRing, reg, 0x5df7b8, 32)];
  pedestal.add(pedRing);

  const pedCradle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.76, 0.72, 0.085, 32), reg),
    ivoryWarmMat,
  );
  pedCradle.position.y = 0.11;
  pedCradle.castShadow = true;
  pedCradle.receiveShadow = true;
  pedWires.push(attachWireframe(pedCradle, reg, 0x5df7b8, 32));
  pedestal.add(pedCradle);

  addExplodeEntry(explodeEntries, pedestal, [0, 0.98, 0], [0, 0, 0], 0.16, pedWires);

  // =========================================================================
  // 3. CRT MONITOR (pickId = 'terminal', hoverGroupId = 'monitor')
  // =========================================================================
  const monitorGroup = new THREE.Group();
  monitorGroup.name = 'crt-monitor';
  monitorGroup.position.set(0, 1.66, -0.34);
  root.add(monitorGroup);

  const monitorWires: THREE.LineBasicMaterial[] = [];

  // --- Front beveled hollow CRT bezel frame ---
  const monitorFront = new THREE.Group();
  monitorFront.name = 'monitor-front-frame';
  monitorGroup.add(monitorFront);

  const bezelFrameGeo = createBeveledApertureFrame(
    2.44, // outerW
    1.86, // outerH
    0.15, // outerR
    1.86, // holeW
    1.34, // holeH
    0.12, // holeR
    0.09, // holeOffsetY (leaves crisp lower chin for knobs/badge/sticky note!)
    0.34, // depth
    0.052, // bevelSize
    reg,
  );
  const bezelFrame = new THREE.Mesh(bezelFrameGeo, ivoryWarmMat);
  bezelFrame.position.set(0, 0, 0.74);
  bezelFrame.castShadow = true;
  bezelFrame.receiveShadow = true;
  monitorWires.push(attachWireframe(bezelFrame, reg, 0x5df7b8, 22));
  monitorFront.add(bezelFrame);

  // Recessed inner dark charcoal aperture surround (creates dramatic frame depth)
  const innerSurroundGeo = createBeveledApertureFrame(
    1.98,
    1.46,
    0.13,
    1.82,
    1.30,
    0.11,
    0.0,
    0.20,
    0.018,
    reg,
  );
  const innerSurround = new THREE.Mesh(innerSurroundGeo, charcoalMat);
  innerSurround.position.set(0, 0.09, 0.73);
  monitorFront.add(innerSurround);

  // Curved glowing phosphor CRT screen inside the recessed bezel
  const screenCtrl = createCrtScreen(reg);
  const screenGeo = createCurvedScreenGeometry(1.88, 1.35, 0.145, reg, 36, 28);
  const screenMesh = new THREE.Mesh(screenGeo, screenCtrl.material);
  screenMesh.name = 'crt-screen';
  screenMesh.position.set(0, 0.09, 0.675);
  monitorFront.add(screenMesh);

  // Curved clear glossy outer tube glass layer (catches studio softbox & orange rim!)
  const glassGeo = createCurvedScreenGeometry(1.88, 1.35, 0.152, reg, 28, 22);
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c1913,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      envMapIntensity: 1.65,
    }),
    reg,
  );
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.set(0, 0.09, 0.688);
  glassMesh.raycast = () => {};
  monitorFront.add(glassMesh);

  // Miniature CRT brand badge on front lower chin
  const monBadgeTex = createMonitorBadgeTexture(reg);
  const monBadgeMat = trackMat(
    new THREE.MeshStandardMaterial({ map: monBadgeTex, roughness: 0.36, metalness: 0.35 }),
    reg,
  );
  const monBadge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.088, 0.018), reg),
    monBadgeMat,
  );
  monBadge.position.set(-0.04, -0.785, 0.962);
  monitorFront.add(monBadge);

  // Lower-right knurled brightness/contrast thumbwheels + power LED + jack
  const dialGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16), reg);
  dialGeo.rotateX(Math.PI * 0.5);
  [0.64, 0.80].forEach((dx) => {
    const dialWell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.066, 0.066, 0.022, 16), reg),
      deepSlotMat,
    );
    dialWell.rotation.x = Math.PI * 0.5;
    dialWell.position.set(dx, -0.785, 0.955);
    monitorFront.add(dialWell);

    const dial = new THREE.Mesh(dialGeo, charcoalMat);
    dial.position.set(dx, -0.785, 0.968);
    monitorFront.add(dial);

    const notch = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.012, 0.05, 0.014), reg),
      ivoryMat,
    );
    notch.position.set(dx, -0.768, 0.992);
    monitorFront.add(notch);
  });

  const monPowerLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.046, 0.02, 0.018), reg),
    mintLedMat,
  );
  monPowerLed.position.set(0.98, -0.785, 0.962);
  monitorFront.add(monPowerLed);

  const audioJack = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 12), reg),
    deepSlotMat,
  );
  audioJack.rotation.x = Math.PI * 0.5;
  audioJack.position.set(0.47, -0.785, 0.958);
  monitorFront.add(audioJack);

  // Subtle corner screws on front lower chin
  addScrew(monitorFront, -1.10, -0.82, 0.96);
  addScrew(monitorFront, 1.12, -0.82, 0.96);

  // --- LIVED-IN DETAIL #1: Crooked torn masking-tape label 'Rohit / GEC' ---
  const tapeTex = createMaskingTapeTexture(reg);
  const tapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tapeTex,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    reg,
  );
  const tapeShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x0c0b09,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    reg,
  );
  const tapeGroup = new THREE.Group();
  tapeGroup.position.set(-0.74, 0.855, 0.968);
  tapeGroup.rotation.z = 0.085;
  const tapeShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.20), reg), tapeShadowMat);
  tapeShadow.position.set(0.008, -0.012, -0.005);
  tapeShadow.raycast = () => {};
  tapeGroup.add(tapeShadow);
  const tapeMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.69, 0.215), reg), tapeMat);
  tapeGroup.add(tapeMesh);
  monitorFront.add(tapeGroup);

  // --- LIVED-IN DETAIL #2: Curled pale yellow sticky note 'it works :)' ---
  const noteTex = createStickyNoteTexture(reg);
  const noteMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: noteTex,
      roughness: 0.90,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    reg,
  );
  const noteGroup = new THREE.Group();
  noteGroup.position.set(-0.72, -0.77, 0.966);
  noteGroup.rotation.z = -0.095;
  const noteShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.32, 0.31), reg), tapeShadowMat);
  noteShadow.position.set(0.014, -0.022, -0.004);
  noteShadow.raycast = () => {};
  noteGroup.add(noteShadow);
  const noteMesh = new THREE.Mesh(createCurledPaperGeometry(0.325, 0.325, 0.048, reg), noteMat);
  noteGroup.add(noteMesh);
  monitorFront.add(noteGroup);

  // --- Internal CRT Glass Tube / Funnel & Copper Deflection Yoke (Source Mode!) ---
  const crtTubeGroup = new THREE.Group();
  crtTubeGroup.name = 'crt-tube-internal';
  monitorGroup.add(crtTubeGroup);

  const smokedGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x222c28,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.88,
    }),
    reg,
  );
  const crtTube = new THREE.Mesh(createCrtTubeGeometry(reg), smokedGlassMat);
  crtTube.position.set(0, 0.09, 0.56);
  const tubeWires = [attachWireframe(crtTube, reg, 0x72f7ba, 22)];
  crtTubeGroup.add(crtTube);

  const yokeRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.075, 14, 24), reg),
    copperMat,
  );
  yokeRing.position.set(0, 0.09, 0.02);
  tubeWires.push(attachWireframe(yokeRing, reg, 0x9efad2, 26));
  crtTubeGroup.add(yokeRing);

  const crtTubeGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff9b45,
      transparent: true,
      opacity: 0.0,
      toneMapped: false,
    }),
    reg,
  );
  const filament = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.068, 12, 12), reg),
    crtTubeGlowMat,
  );
  filament.position.set(0, 0.09, -0.78);
  crtTubeGroup.add(filament);

  // --- Rear housing + tapered CRT neck cowl + vents ---
  const monitorRear = new THREE.Group();
  monitorRear.name = 'monitor-rear-shell';
  monitorGroup.add(monitorRear);

  // Dark hairline parting seam between front bezel and main shell
  const midSeam = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.38, 1.80, 0.04, 3, 0.06), reg),
    deepSlotMat,
  );
  midSeam.position.set(0, 0, 0.55);
  monitorRear.add(midSeam);

  // Main mid housing
  const midShell = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.36, 1.78, 0.84, 4, 0.11), reg),
    ivoryMat,
  );
  midShell.position.set(0, 0, 0.12);
  midShell.castShadow = true;
  midShell.receiveShadow = true;
  const rearWires = [attachWireframe(midShell, reg, 0x5df7b8, 18)];
  monitorRear.add(midShell);

  // Tapered iconic rear CRT neck box
  const rearCowl = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.78, 1.34, 0.72, 4, 0.12), reg),
    ivoryWarmMat,
  );
  rearCowl.position.set(0, 0.02, -0.58);
  rearCowl.castShadow = true;
  rearCowl.receiveShadow = true;
  rearWires.push(attachWireframe(rearCowl, reg, 0x5df7b8, 18));
  monitorRear.add(rearCowl);

  // Real physical side, top & rear cooling vent louvers (merged into 1 draw call!)
  const monDarkSlotGeos: THREE.BufferGeometry[] = [];
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 8; i++) {
      const g = new THREE.BoxGeometry(0.028, 0.028, 0.36);
      g.translate(side * 1.176, 0.46 - i * 0.072, -0.22);
      monDarkSlotGeos.push(g);
    }
    // Lower molded side edge recess line
    const grip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.022, 0.10, 0.36), reg),
      charcoalMat,
    );
    grip.position.set(side * 1.172, -0.60, 0.08);
    monitorRear.add(grip);
  });

  // Top exhaust cooling vent slots
  for (let i = 0; i < 12; i++) {
    const g = new THREE.BoxGeometry(0.028, 0.028, 0.46);
    g.translate(-0.78 + i * 0.142, 0.886, 0.08);
    monDarkSlotGeos.push(g);
  }

  // Rear cowl recessed vent grid & corner screws
  for (let i = 0; i < 6; i++) {
    const g = new THREE.BoxGeometry(0.92, 0.028, 0.03);
    g.translate(0, 0.36 - i * 0.09, -0.935);
    monDarkSlotGeos.push(g);
  }
  monitorRear.add(new THREE.Mesh(mergeStaticGeometries(monDarkSlotGeos, reg), deepSlotMat));
  addScrew(monitorRear, -0.70, 0.50, -0.94);
  addScrew(monitorRear, 0.70, 0.50, -0.94);
  addScrew(monitorRear, -0.70, -0.46, -0.94);
  addScrew(monitorRear, 0.70, -0.46, -0.94);

  // Subtle green CRT screen spill light onto bezel/keyboard!
  const screenLight = new THREE.PointLight(0x5ff5b5, 1.35, 3.6, 2);
  screenLight.position.set(0, 1.62, 0.86);
  root.add(screenLight);

  // Tag monitor pickables BEFORE mounting sticker cluster (so sticker overrides to 'community')
  tagPickable(monitorGroup, 'terminal', 'monitor');

  // --- LIVED-IN HERO STICKER CLUSTER (pickId = 'community', hoverGroupId = 'sticker') ---
  // Mounted on the right side cheek of the CRT housing, facing straight into the 3/4 view!
  const stickerGroup = new THREE.Group();
  stickerGroup.name = 'sticker-cluster';
  stickerGroup.position.set(1.186, 0.08, 0.28);
  stickerGroup.rotation.y = Math.PI * 0.5;
  monitorRear.add(stickerGroup);

  const penguinStickerTex = createPenguinStickerTexture(reg);
  const penguinStickerMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: penguinStickerTex,
      transparent: true,
      alphaTest: 0.12,
      roughness: 0.24,
      metalness: 0.0,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    }),
    reg,
  );
  const penguinSticker = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.50, 0.50), reg),
    penguinStickerMat,
  );
  penguinSticker.position.set(0.0, 0.18, 0.008);
  penguinSticker.rotation.z = -0.07;
  stickerGroup.add(penguinSticker);

  // Tiny round FOSS Club sticker right beside/below the penguin sticker
  const fossStickerTex = createFossClubStickerTexture(reg);
  const fossStickerMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: fossStickerTex,
      transparent: true,
      alphaTest: 0.15,
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.26,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    }),
    reg,
  );
  const fossSticker = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.30, 0.30), reg),
    fossStickerMat,
  );
  fossSticker.position.set(-0.06, -0.22, 0.011);
  fossSticker.rotation.z = 0.14;
  stickerGroup.add(fossSticker);

  tagPickable(stickerGroup, 'community', 'sticker');

  // Register monitor exploded stack (rear cowl moves slightly back & up, tube floats mid, front bezel highest!)
  addExplodeEntry(explodeEntries, monitorRear, [0, 1.56, -0.22], [0, 0, 0], 0.20, rearWires);
  addExplodeEntry(explodeEntries, crtTubeGroup, [0, 1.78, 0.06], [0, 0, 0], 0.26, tubeWires);
  addExplodeEntry(explodeEntries, monitorFront, [0, 2.26, 0.24], [0, 0, 0], 0.32, monitorWires);

  // =========================================================================
  // 4. CHUNKY SCULPTED KEYBOARD (pickId = 'terminal', hoverGroupId = 'keyboard')
  // =========================================================================
  const kbRoot = new THREE.Group();
  kbRoot.name = 'keyboard-root';
  kbRoot.position.set(-0.22, 0, 1.64);
  root.add(kbRoot);

  const kbW = 2.74;
  const kbD = 1.04;
  const kbFrontH = 0.145;
  const kbBackH = 0.285;
  const deckSlope = Math.atan2(kbBackH - (kbFrontH + 0.03), kbD - 0.34);

  const kbLower = new THREE.Group();
  kbLower.name = 'keyboard-shell';
  kbRoot.add(kbLower);

  const kbShellMesh = new THREE.Mesh(
    createKeyboardWedgeGeometry(kbW, kbD, kbFrontH, kbBackH, reg),
    ivoryMat,
  );
  kbShellMesh.castShadow = true;
  kbShellMesh.receiveShadow = true;
  const kbShellWires = [attachWireframe(kbShellMesh, reg, 0x5df7b8, 22)];
  kbLower.add(kbShellMesh);

  // Recessed dark keyboard well bed under keys
  const wellDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.38, 0.025, 0.78), reg),
    deepSlotMat,
  );
  wellDeck.position.set(0, 0.205, -0.02);
  wellDeck.rotation.x = deckSlope;
  kbLower.add(wellDeck);

  // Tiny status LED trio on upper right keyboard rim
  const statusBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.014, 0.055), reg),
    charcoalMat,
  );
  statusBase.position.set(1.06, 0.278, -0.42);
  statusBase.rotation.x = deckSlope;
  kbLower.add(statusBase);

  [-0.08, 0.0, 0.08].forEach((ox, idx) => {
    const led = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.028, 0.014, 0.018), reg),
      idx === 1 ? mintLedMat : charcoalMat,
    );
    led.position.set(1.06 + ox, 0.287, -0.42);
    led.rotation.x = deckSlope;
    kbLower.add(led);
  });

  // Molded rubber cord strain-relief boot on left-rear of keyboard
  const kbBoot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.044, 0.14, 12), reg),
    rubberMat,
  );
  kbBoot.rotation.z = Math.PI * 0.5;
  kbBoot.position.set(-1.38, 0.13, -0.32);
  kbLower.add(kbBoot);

  // Internal green mechanical switch PCB plate (exposed when keyboard explodes!)
  const kbPcbGroup = new THREE.Group();
  kbPcbGroup.name = 'keyboard-pcb';
  kbPcbGroup.position.set(0, 0.212, -0.02);
  kbPcbGroup.rotation.x = deckSlope;
  kbRoot.add(kbPcbGroup);

  const kbPcb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.30, 0.016, 0.72), reg),
    pcbMat,
  );
  const kbPcbWires = [attachWireframe(kbPcb, reg, 0x72f7ba, 15)];
  kbPcbGroup.add(kbPcb);

  // Individual sculpted keycaps + single-draw-call legend atlas!
  const kbKeysGroup = new THREE.Group();
  kbKeysGroup.name = 'keyboard-keys';
  kbKeysGroup.position.set(0, 0.218, -0.02);
  kbKeysGroup.rotation.x = deckSlope;
  kbRoot.add(kbKeysGroup);

  const keyDefs = buildKeyLayout();
  const unit = 0.152;
  const gap = 0.018;
  const rowPitch = 0.148;
  const totalWidthU = 15.0; // max row width

  const keyAlphaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6decb,
      roughness: 0.54,
      metalness: 0.02,
      envMapIntensity: 0.85,
    }),
    reg,
  );
  const keyModMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb7ad97,
      roughness: 0.58,
      metalness: 0.03,
      envMapIntensity: 0.8,
    }),
    reg,
  );
  const keyEscMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc5924,
      roughness: 0.42,
      metalness: 0.04,
      envMapIntensity: 0.95,
    }),
    reg,
  );

  // Build legend texture atlas & single merged legend quad geometry
  const labels = keyDefs.map((k) => k.label);
  const atlas = createKeyLegendAtlas(reg, labels, 8);
  const legendMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: atlas.texture,
      transparent: true,
      alphaTest: 0.06,
      depthWrite: false,
    }),
    reg,
  );

  const legendPositions: number[] = [];
  const legendUvs: number[] = [];
  const legendIndices: number[] = [];
  const keyWires: THREE.LineBasicMaterial[] = [];
  const alphaCapParts: THREE.BufferGeometry[] = [];
  const modCapParts: THREE.BufferGeometry[] = [];
  const keyEdgeParts: THREE.BufferGeometry[] = [];
  const tempReg: DisposableRegistry = { geometries: new Set(), materials: new Set(), textures: new Set() };

  keyDefs.forEach((def, i) => {
    const capW = def.w * unit - gap;
    const capD = rowPitch - gap;
    const capH = 0.082 + (4 - def.row) * 0.008; // authentic stepped row sculpting!
    const kx = (def.x - totalWidthU * 0.5) * unit;
    const kz = (def.row - 2.0) * rowPitch;

    const geo = createKeycapGeometry(capW, capD, capH, tempReg);
    geo.translate(kx, 0, kz);
    tempReg.geometries.delete(geo);

    if (def.kind === 'esc') {
      trackGeo(geo, reg);
      const escCap = new THREE.Mesh(geo, keyEscMat);
      escCap.castShadow = true;
      escCap.receiveShadow = true;
      kbKeysGroup.add(escCap);
      keyWires.push(attachWireframe(escCap, reg, 0xff9f68, 30));
    } else {
      if (def.kind === 'mod' || def.kind === 'accent') {
        modCapParts.push(geo);
      } else {
        alphaCapParts.push(geo);
      }
      // Collect crisp outer-row wireframe edges into a single draw call
      if (def.row === 0 || def.row === 4 || def.label === 'RET') {
        keyEdgeParts.push(new THREE.EdgesGeometry(geo, 30));
      }
    }

    // Add tiny legend quad hovering cleanly on top of dished keycap surface
    if (def.label) {
      const col = i % atlas.cols;
      const row = Math.floor(i / atlas.cols);
      const u0 = col / atlas.cols;
      const u1 = (col + 1) / atlas.cols;
      // Flip V so Canvas top-left aligns properly
      const v1 = 1 - row / atlas.rows;
      const v0 = 1 - (row + 1) / atlas.rows;

      const qW = Math.min(capW * 0.78, capD * 0.85 * Math.max(1, Math.min(1.6, def.label.length * 0.45)));
      const qD = capD * 0.72;
      const qx = kx - capW * 0.38 + qW * 0.5;
      const qz = kz - capD * 0.04;
      const qy = capH - (def.w > 3 ? -0.002 : 0.011);

      const baseIdx = legendPositions.length / 3;
      legendPositions.push(
        qx - qW * 0.5, qy, qz - qD * 0.5,
        qx + qW * 0.5, qy, qz - qD * 0.5,
        qx + qW * 0.5, qy, qz + qD * 0.5,
        qx - qW * 0.5, qy, qz + qD * 0.5,
      );
      legendUvs.push(
        u0, v1,
        u1, v1,
        u1, v0,
        u0, v0,
      );
      legendIndices.push(
        baseIdx, baseIdx + 3, baseIdx + 1,
        baseIdx + 1, baseIdx + 3, baseIdx + 2,
      );
    }
  });

  if (alphaCapParts.length > 0) {
    const alphaCaps = new THREE.Mesh(mergeStaticGeometries(alphaCapParts, reg), keyAlphaMat);
    alphaCaps.castShadow = true;
    alphaCaps.receiveShadow = true;
    kbKeysGroup.add(alphaCaps);
  }
  if (modCapParts.length > 0) {
    const modCaps = new THREE.Mesh(mergeStaticGeometries(modCapParts, reg), keyModMat);
    modCaps.castShadow = true;
    modCaps.receiveShadow = true;
    kbKeysGroup.add(modCaps);
  }
  if (keyEdgeParts.length > 0) {
    const keyEdgeMat = trackMat(
      new THREE.LineBasicMaterial({
        color: 0x5df7b8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
      reg,
    );
    const keyEdgeLines = new THREE.LineSegments(mergeStaticGeometries(keyEdgeParts, reg), keyEdgeMat);
    keyEdgeLines.name = 'cad-wireframe';
    keyEdgeLines.raycast = () => {};
    keyEdgeLines.renderOrder = 10;
    keyEdgeLines.visible = false;
    kbKeysGroup.add(keyEdgeLines);
    keyWires.push(keyEdgeMat);
  }

  const legendGeo = trackGeo(new THREE.BufferGeometry(), reg);
  legendGeo.setAttribute('position', new THREE.Float32BufferAttribute(legendPositions, 3));
  legendGeo.setAttribute('uv', new THREE.Float32BufferAttribute(legendUvs, 2));
  legendGeo.setIndex(legendIndices);
  legendGeo.computeVertexNormals();
  const legendMesh = new THREE.Mesh(legendGeo, legendMat);
  legendMesh.raycast = () => {};
  kbKeysGroup.add(legendMesh);

  tagPickable(kbRoot, 'terminal', 'keyboard');

  addExplodeEntry(explodeEntries, kbLower, [0, 0, 0.22], [0, 0, 0], 0.05, kbShellWires);
  addExplodeEntry(explodeEntries, kbPcbGroup, [0, 0.34, 0.22], [0, 0, 0], 0.12, kbPcbWires);
  addExplodeEntry(explodeEntries, kbKeysGroup, [0, 0.68, 0.22], [0, 0, 0], 0.19, keyWires);

  // =========================================================================
  // 5. COILED KEYBOARD CORD & MOUSE CORD
  // =========================================================================
  const coiledCord = new THREE.Mesh(createCoiledCordGeometry(reg), rubberMat);
  coiledCord.name = 'coiled-cord';
  coiledCord.castShadow = true;
  coiledCord.receiveShadow = true;
  const cordWires = [attachWireframe(coiledCord, reg, 0x4ee8a8, 42)];
  root.add(coiledCord);
  addExplodeEntry(explodeEntries, coiledCord, [-0.14, -0.05, 0], [0, 0, 0], 0.08, cordWires);

  const mouseCord = new THREE.Mesh(createMouseCordGeometry(reg), rubberMat);
  mouseCord.name = 'mouse-cord';
  mouseCord.castShadow = true;
  root.add(mouseCord);
  addExplodeEntry(explodeEntries, mouseCord, [0.12, -0.04, 0], [0, 0, 0], 0.08, []);

  // =========================================================================
  // 6. RETRO 3-BUTTON WORKSTATION MOUSE (pickId = 'about', hoverGroupId = 'mouse')
  // =========================================================================
  const mouseRoot = new THREE.Group();
  mouseRoot.name = 'retro-mouse';
  mouseRoot.position.set(1.62, 0, 1.56);
  mouseRoot.rotation.y = -0.18;
  root.add(mouseRoot);

  const mouseLower = new THREE.Group();
  mouseRoot.add(mouseLower);

  const mouseSkirt = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.45, 0.04, 0.70, 3, 0.02), reg),
    charcoalMat,
  );
  mouseSkirt.position.set(0, 0.02, 0);
  mouseSkirt.castShadow = true;
  const mouseLowerWires = [attachWireframe(mouseSkirt, reg)];
  mouseLower.add(mouseSkirt);

  const mousePcb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.02, 0.50), reg),
    pcbMat,
  );
  mousePcb.position.set(0, 0.055, 0);
  const mousePcbWires = [attachWireframe(mousePcb, reg, 0x72f7ba, 15)];
  mouseLower.add(mousePcb);

  const mouseTop = new THREE.Group();
  mouseRoot.add(mouseTop);

  const mouseShell = new THREE.Mesh(createMouseShellGeometry(reg), ivoryMat);
  mouseShell.position.set(0, 0.032, 0);
  mouseShell.castShadow = true;
  mouseShell.receiveShadow = true;
  const mouseTopWires = [attachWireframe(mouseShell, reg, 0x5df7b8, 22)];
  mouseTop.add(mouseShell);

  // 3 distinct classic Unix/Linux workstation tactile mouse buttons!
  const btnSideGeo = trackGeo(new RoundedBoxGeometry(0.118, 0.032, 0.24, 2, 0.01), reg);
  const btnMidGeo = trackGeo(new RoundedBoxGeometry(0.088, 0.032, 0.24, 2, 0.01), reg);

  const leftBtn = new THREE.Mesh(btnSideGeo, ivoryWarmMat);
  leftBtn.position.set(-0.118, 0.172, -0.18);
  leftBtn.rotation.x = -0.15;
  mouseTop.add(leftBtn);

  const midBtn = new THREE.Mesh(btnMidGeo, taupeMat);
  midBtn.position.set(0, 0.174, -0.18);
  midBtn.rotation.x = -0.15;
  mouseTop.add(midBtn);

  const rightBtn = new THREE.Mesh(btnSideGeo, ivoryWarmMat);
  rightBtn.position.set(0.118, 0.172, -0.18);
  rightBtn.rotation.x = -0.15;
  mouseTop.add(rightBtn);

  // Tiny burnt-orange accent dot on mouse nose
  const mouseDot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.036, 0.014, 0.036), reg),
    orangeAccentMat,
  );
  mouseDot.position.set(0, 0.215, 0.08);
  mouseTop.add(mouseDot);

  tagPickable(mouseRoot, 'about', 'mouse');

  addExplodeEntry(explodeEntries, mouseLower, [0.18, 0, 0.14], [0, 0, 0], 0.08, [...mouseLowerWires, ...mousePcbWires]);
  addExplodeEntry(explodeEntries, mouseTop, [0.18, 0.44, 0.14], [0, 0, 0], 0.16, mouseTopWires);

  // =========================================================================
  // 7. FLOPPY DISKS STACK (pickId = 'work', hoverGroupId = 'disks')
  // =========================================================================
  const disksRoot = new THREE.Group();
  disksRoot.name = 'floppy-disks';
  disksRoot.position.set(2.04, 0, 0.56);
  root.add(disksRoot);

  const floppyBodyGeo = createFloppyBodyGeometry(reg);
  const shutterGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.048, 0.24), reg);
  const shutterWindowGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.051, 0.14), reg);
  const labelGeo = trackGeo(new THREE.PlaneGeometry(0.56, 0.43), reg);
  labelGeo.rotateX(-Math.PI * 0.5);

  const diskSpecs = [
    {
      bodyColor: 0x355c52,
      stripeColor: '#223e37',
      title: 'gec-foss',
      subtitle: "zine '26",
      tag: '3.5" HD · 03',
      y: 0.0,
      rotY: -0.24,
      offsetX: -0.04,
      offsetZ: 0.05,
      explodeY: 0.18,
      seed: 101,
    },
    {
      bodyColor: 0xc25128,
      stripeColor: '#8d3616',
      title: 'rohit-oss',
      subtitle: 'v2.4 · src',
      tag: '3.5" HD · 02',
      y: 0.054,
      rotY: 0.14,
      offsetX: 0.03,
      offsetZ: -0.02,
      explodeY: 0.50,
      seed: 202,
    },
    {
      bodyColor: 0x2a2c29,
      stripeColor: '#d95826',
      title: 'linux-0.99',
      subtitle: 'boot.img',
      tag: '3.5" HD · 01',
      y: 0.108,
      rotY: -0.09,
      offsetX: 0.0,
      offsetZ: 0.0,
      explodeY: 0.84,
      seed: 303,
    },
  ];

  const diskWires: THREE.LineBasicMaterial[] = [];
  diskSpecs.forEach((spec, idx) => {
    const disk = new THREE.Group();
    disk.name = `floppy-disk-${idx + 1}`;
    disk.position.set(spec.offsetX, spec.y, spec.offsetZ);
    disk.rotation.y = spec.rotY;

    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.bodyColor,
        map: charcoalTex.map,
        roughness: 0.56,
        metalness: 0.06,
        envMapIntensity: 0.85,
      }),
      reg,
    );
    const body = new THREE.Mesh(floppyBodyGeo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    const dw = [attachWireframe(body, reg, 0x5df7b8, 22)];
    diskWires.push(...dw);
    disk.add(body);

    // Sliding brushed stainless steel shutter
    const shutter = new THREE.Mesh(shutterGeo, brushedMetalMat);
    shutter.position.set(-0.04, 0.028, -0.275);
    shutter.castShadow = true;
    disk.add(shutter);

    // Dark recessed shutter slot revealing magnetic media
    const shutterWin = new THREE.Mesh(shutterWindowGeo, deepSlotMat);
    shutterWin.position.set(-0.11, 0.028, -0.268);
    disk.add(shutterWin);

    // Write-protect corner notch
    const notch = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.05, 0.052, 0.05), reg),
      deepSlotMat,
    );
    notch.position.set(-0.31, 0.026, 0.30);
    disk.add(notch);

    // Crisp handwritten cream adhesive label
    const lblTex = createFloppyLabelTexture(reg, {
      stripeColor: spec.stripeColor,
      title: spec.title,
      subtitle: spec.subtitle,
      tag: spec.tag,
      seed: spec.seed,
    });
    const lblMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: lblTex,
        roughness: 0.86,
        metalness: 0.0,
      }),
      reg,
    );
    const label = new THREE.Mesh(labelGeo, lblMat);
    label.position.set(0, 0.054, 0.145);
    disk.add(label);

    disksRoot.add(disk);
    addExplodeEntry(
      explodeEntries,
      disk,
      [0.24, spec.explodeY, 0.02],
      [idx === 2 ? -0.14 : 0.05, spec.rotY * 0.6, 0.04 * (idx - 1)],
      0.10 + idx * 0.06,
      dw,
    );
  });

  tagPickable(disksRoot, 'work', 'disks');

  // =========================================================================
  // 8. ENGINEERING EXPLOSION VERTICAL DATUM GUIDE LINES
  // =========================================================================
  const guideLines: THREE.Line[] = [];
  const addDatumLine = (x: number, z: number, y0: number, y1: number): void => {
    const pts = [new THREE.Vector3(x, y0, z), new THREE.Vector3(x, y1, z)];
    const geo = trackGeo(new THREE.BufferGeometry().setFromPoints(pts), reg);
    const mat = trackMat(
      new THREE.LineDashedMaterial({
        color: 0x5ff5b8,
        dashSize: 0.10,
        gapSize: 0.08,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
      reg,
    );
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    line.raycast = () => {};
    line.visible = false;
    root.add(line);
    guideLineMaterials.push(mat);
    guideLines.push(line);
  };

  addDatumLine(-1.32, -1.24, -0.35, 3.8);
  addDatumLine(1.32, -1.24, -0.35, 3.8);
  addDatumLine(-1.32, 0.62, -0.35, 3.9);
  addDatumLine(1.32, 0.62, -0.35, 3.9);
  addDatumLine(-0.22, 1.86, 0.15, 1.25);
  addDatumLine(1.80, 1.70, 0.05, 0.85);
  addDatumLine(2.28, 0.58, 0.05, 1.45);

  // =========================================================================
  // 9. REGISTER HOVER GROUPS
  // =========================================================================
  const registerHover = (
    id: HoverGroupId,
    pickId: PickId,
    groupRoot: THREE.Object3D,
    hoverOutlineMaterials: THREE.LineBasicMaterial[],
    accentList: THREE.MeshStandardMaterial[] | THREE.MeshPhysicalMaterial[],
    hoverColorHex: number,
    hoverIntensity: number,
  ): void => {
    hoverGroups.set(id, {
      id,
      pickId,
      root: groupRoot,
      baseScale: groupRoot.scale.clone(),
      hoverOutlineMaterials,
      accentMaterials: accentList.map((m) => ({
        material: m,
        baseEmissive: m.emissive.clone(),
        baseEmissiveIntensity: m.emissiveIntensity,
        hoverEmissive: new THREE.Color(hoverColorHex),
        hoverIntensity,
      })),
      amount: 0,
      target: 0,
    });
  };

  registerHover('monitor', 'terminal', monitorGroup, [...monitorWires, ...rearWires], [], 0x5ff5b8, 0.12);
  registerHover('keyboard', 'terminal', kbRoot, [...kbShellWires, ...keyWires], [keyEscMat], 0xff8040, 0.25);
  registerHover('disks', 'work', disksRoot, diskWires, [], 0xff9248, 0.15);
  registerHover('sticker', 'community', stickerGroup, [], [penguinStickerMat, fossStickerMat], 0xffe08a, 0.22);
  registerHover('mouse', 'about', mouseRoot, mouseTopWires, [mouseDot.material as THREE.MeshStandardMaterial], 0xff8040, 0.28);

  const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

  const setExplodeVisual = (progress: number, elapsed: number): void => {
    // Update exploded transforms with smooth staggered phase offsets
    for (let i = 0; i < explodeEntries.length; i++) {
      const e = explodeEntries[i];
      if (!e) continue;
      const localT = THREE.MathUtils.clamp((progress - e.delay * 0.55) / (1 - e.delay * 0.55), 0, 1);
      const eased = easeOutCubic(localT);
      e.object.position.copy(e.basePos).addScaledVector(e.offsetPos, eased);
      e.object.rotation.set(
        e.baseRot.x + e.offsetRot.x * eased,
        e.baseRot.y + e.offsetRot.y * eased,
        e.baseRot.z + e.offsetRot.z * eased,
      );

      // Subtle breathing float on exploded layers when settled
      if (progress > 0.2 && e.offsetPos.y > 0.2) {
        e.object.position.y += Math.sin(elapsed * 1.1 + i * 0.7) * 0.014 * progress;
      }

      // Luminous mint engineering wireframe overlays fade in seamlessly
      const wireAlpha = THREE.MathUtils.clamp((progress - 0.06) / 0.65, 0, 1) * 0.56;
      for (let w = 0; w < e.wireframes.length; w++) {
        const wm = e.wireframes[w];
        if (!wm) continue;
        wm.userData.sourceOpacity = wireAlpha;
      }
    }

    // Guide lines fade in smoothly
    const guideAlpha = THREE.MathUtils.clamp((progress - 0.18) / 0.65, 0, 1) * 0.48;
    for (let g = 0; g < guideLineMaterials.length; g++) {
      const gm = guideLineMaterials[g];
      const gl = guideLines[g];
      if (!gm || !gl) continue;
      gm.opacity = guideAlpha;
      gl.visible = guideAlpha > 0.005;
    }

    // Fade soft desk contact shadows gracefully as assembly lifts off
    const shadowMul = 1 - progress * 0.58;
    for (let s = 0; s < shadowMaterials.length; s++) {
      const sm = shadowMaterials[s];
      if (!sm) continue;
      if (sm.userData.baseOpacity === undefined) {
        sm.userData.baseOpacity = sm.opacity;
      }
      sm.opacity = (sm.userData.baseOpacity as number) * shadowMul;
    }

    // Subtle warm filament ember inside exposed CRT electron gun neck!
    crtTubeGlowMat.opacity = THREE.MathUtils.clamp((progress - 0.2) / 0.6, 0, 1) * 0.9;
  };

  return {
    root,
    screen: screenCtrl,
    explodeEntries,
    hoverGroups,
    guideLineMaterials,
    shadowMaterials,
    screenLight,
    ledMaterials,
    crtTubeGlowMat,
    setExplodeVisual,
  };
}
