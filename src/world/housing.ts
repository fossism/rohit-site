import * as THREE from 'three';
import { GeometryBatcher, mulberry32 } from './campusGeometry';
import { getHostelTextures } from './hostelTextures';

const GROUND_Y = 0.06;
const PLINTH_Y = 0.38;

function addWindow(
  batch: GeometryBatcher,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rotY: number,
): void {
  const sin = Math.sin(rotY);
  const cos = Math.cos(rotY);
  const p = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * cos + lz * sin,
    y + ly,
    z - lx * sin + lz * cos,
  ];
  batch.add('windowGrille', new THREE.PlaneGeometry(w, h), {
    pos: p(0, 0, 0.025),
    rot: [0, rotY, 0],
  });
  batch.addBox('ivoryConcrete', w + 0.09, 0.045, 0.075, ...p(0, -h * 0.5 - 0.022, 0.038), {
    rot: [0, rotY, 0],
    color: 0xeee8d8,
  });
}

interface HousingBlockSpec {
  cx: number;
  cz: number;
  w: number;
  d: number;
  floors: number;
  floorH: number;
  redTowerMumty: boolean;
  mumtySide: 1 | -1;
}

/**
 * Matches the two real GEC Sheikhpura residential blocks in realdrone2.png:
 * 4 distinct window rows (G+3), warm cream walls with vertical muted-red strip recesses,
 * weathered grey-taupe concrete flat roof, crisp cream parapet, and raised stairhead mumties.
 */
function addHousingBlock(
  batch: GeometryBatcher,
  spec: HousingBlockSpec,
  rng: () => number,
): void {
  const { cx, cz, w, d, floors, floorH, redTowerMumty, mumtySide } = spec;
  const roofY = PLINTH_Y + floors * floorH;
  const parapetTop = roofY + 0.54;
  const ivoryCol = 0xe8e0cb;
  const creamCol = 0xf0ead8;
  const redCol = 0x91393b; // Muted crimson-terracotta vertical strip accent from realdrone2.png
  const mutedTerraCol = 0x9c5646;
  const roofGreyCol = 0x9c9589; // Weathered grey-taupe concrete roof deck from realdrone2.png

  const plinthH = PLINTH_Y - GROUND_Y;
  const bodyH = roofY - PLINTH_Y;
  const bodyCy = PLINTH_Y + bodyH * 0.5;

  // Concrete base plinth
  batch.addBox('concreteGrey', w + 0.12, plinthH, d + 0.12, cx, GROUND_Y + plinthH * 0.5, cz, {
    color: 0x908b82,
    worldUvScale: 0.3,
  });
  // Main 4-storey warm cream concrete mass
  batch.addBox('ivoryConcrete', w, bodyH, d, cx, bodyCy, cz, {
    color: ivoryCol,
    worldUvScale: 0.25,
  });

  // Vertical muted-red architectural strip panels flanking center column (front +Z & back -Z)
  for (const sx of [-1, 1]) {
    const px = cx + sx * (w * 0.25);
    batch.addBox('terracotta', 1.24, bodyH - 0.12, 0.08, px, bodyCy - 0.04, cz + d * 0.5 + 0.015, {
      color: redCol,
      worldUvScale: 0.35,
    });
    batch.addBox('terracotta', 1.24, bodyH - 0.12, 0.08, px, bodyCy - 0.04, cz - d * 0.5 - 0.015, {
      color: redCol,
      worldUvScale: 0.35,
    });
  }
  // Ground-storey muted-red corner accents matching realdrone2.png
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      batch.addBox('terracotta', 0.56, floorH * 1.15, 0.56, cx + sx * (w * 0.5 - 0.22), PLINTH_Y + floorH * 0.575, cz + sz * (d * 0.5 - 0.22), {
        color: redCol,
        worldUvScale: 0.38,
      });
    }
  }

  // Subtle cream entrance canopy on +Z
  batch.addBox('terracotta', 2.0, 0.26, 0.62, cx, PLINTH_Y + floorH - 0.06, cz + d * 0.5 + 0.28, {
    color: redCol,
  });
  batch.add('windowGrille', new THREE.PlaneGeometry(1.02, Math.min(1.42, floorH - 0.24)), {
    pos: [cx, PLINTH_Y + Math.min(1.42, floorH - 0.24) * 0.5 + 0.04, cz + d * 0.5 + 0.03],
  });

  // Weathered grey-taupe flat concrete roof + crisp cream parapet coping
  const parH = parapetTop - roofY;
  const parCy = roofY + parH * 0.5;
  batch.addBox('concreteGrey', w - 0.22, 0.05, d - 0.22, cx, roofY + 0.025, cz, { color: roofGreyCol });
  batch.addBox('ivoryConcrete', w, parH, 0.18, cx, parCy, cz + d * 0.5 - 0.09, { color: creamCol });
  batch.addBox('ivoryConcrete', w, parH, 0.18, cx, parCy, cz - d * 0.5 + 0.09, { color: creamCol });
  batch.addBox('ivoryConcrete', 0.18, parH, d, cx - w * 0.5 + 0.09, parCy, cz, { color: creamCol });
  batch.addBox('ivoryConcrete', 0.18, parH, d, cx + w * 0.5 - 0.09, parCy, cz, { color: creamCol });

  // Stairhead mumty block (left block: cream & grey; right block: prominent taller red stairhead tower!)
  const mx = cx + mumtySide * 1.45;
  const mz = cz - 0.85;
  const mH = redTowerMumty ? 2.15 : 1.72;
  const mW = redTowerMumty ? 1.75 : 1.92;
  const mD = redTowerMumty ? 1.95 : 1.85;
  batch.addBox(redTowerMumty ? 'terracotta' : 'ivoryConcrete', mW, mH - 0.14, mD, mx, roofY + (mH - 0.14) * 0.5, mz, {
    color: redTowerMumty ? mutedTerraCol : ivoryCol,
    worldUvScale: 0.35,
  });
  batch.addBox('concreteGrey', mW + 0.10, 0.14, mD + 0.10, mx, roofY + mH - 0.07, mz, {
    color: roofGreyCol,
  });

  // Compact black Sintex water tank on opposite roof side
  const tx = cx - mumtySide * 1.75;
  batch.addBox('concreteGrey', 1.15, 0.16, 0.78, tx, roofY + 0.08, cz + 1.05, { color: 0x948e84 });
  batch.addCylinder('props', 0.24, 0.24, 0.62, 10, tx, roofY + 0.47, cz + 1.05, { color: 0x24292e });

  // 4 distinct stacked window rows across ALL 4 facades (exact match to realdrone2.png!)
  for (let floor = 0; floor < floors; floor++) {
    const fy = PLINTH_Y + floor * floorH;
    const wy = fy + floorH * 0.53;
    const winH = Math.min(0.86, floorH * 0.50);

    // Front (+Z) & Rear (-Z) windows inside the vertical red strip bays + center bay
    for (const dx of [-w * 0.25, w * 0.25]) {
      addWindow(batch, cx + dx, wy, cz + d * 0.5 + 0.055, 0.72, winH, 0);
      addWindow(batch, cx + dx, wy, cz - d * 0.5 - 0.055, 0.72, winH, Math.PI);
    }
    if (floor > 0) {
      addWindow(batch, cx, wy, cz + d * 0.5, 0.70, winH, 0);
    }
    addWindow(batch, cx, wy, cz - d * 0.5, 0.70, winH, Math.PI);

    // Side facades (+X, -X): 3 crisp narrow vertical window columns per row
    for (const dz of [-1.95, 0, 1.95]) {
      addWindow(batch, cx + w * 0.5, wy, cz + dz, 0.68, winH, Math.PI * 0.5);
      addWindow(batch, cx - w * 0.5, wy, cz + dz, 0.68, winH, -Math.PI * 0.5);
    }

    // Subtle dark metal balcony/window railing hint on upper center bay
    if (floor >= 1 && rng() > 0.45) {
      batch.addBox('darkMetal', 1.15, 0.035, 0.035, cx, fy + 0.52, cz + d * 0.5 + 0.14, { color: 0x2b3237 });
    }
  }
}

/**
 * Builds the two compact south-east residential blocks of GEC Sheikhpura matching realdrone2.png.
 * Local footprint strictly inside x ∈ [-4.5, 4.5] (9w), z ∈ [-9.5, 9.5] (19d), y >= 0. Front +Z.
 */
export function buildHousing(parent: THREE.Group): void {
  const tex = getHostelTextures();
  const rng = mulberry32(5123);
  const batch = new GeometryBatcher();

  const root = new THREE.Group();
  root.name = 'gec-staff-housing';
  parent.add(root);

  // Shared concrete ground apron strictly inside 9 × 19 (bottom at y = 0)
  batch.addBox('concreteGrey', 8.9, GROUND_Y, 18.9, 0, GROUND_Y * 0.5, 0, {
    color: 0xbcb4a4,
    worldUvScale: 0.2,
  });

  // Block 1 (taller 4-storey + raised stairhead feel from realdrone2.png top-left)
  addHousingBlock(batch, {
    cx: -0.35,
    cz: -4.45,
    w: 7.1,
    d: 6.9,
    floors: 4,
    floorH: 1.88, // main roof 7.90, parapet 8.44, mumty 9.62
    redTowerMumty: false,
    mumtySide: 1,
  }, rng);

  // Block 2 (slightly lower 4-storey with prominent tall red stairhead tower from realdrone2.png top-right)
  addHousingBlock(batch, {
    cx: 0.35,
    cz: 4.45,
    w: 7.1,
    d: 6.9,
    floors: 4,
    floorH: 1.66, // main roof 7.02, parapet 7.56, red mumty 9.17
    redTowerMumty: true,
    mumtySide: -1,
  }, rng);

  // Compact white parked car/scooter tucked between the two blocks (seen in realdrone2.png!)
  batch.addCylinder('props', 0.14, 0.14, 0.06, 8, -2.55, GROUND_Y + 0.14, 0.15, {
    rot: [0, 0.2, Math.PI * 0.5],
    color: 0x22262a,
  });
  batch.addCylinder('props', 0.14, 0.14, 0.06, 8, -2.42, GROUND_Y + 0.14, 0.72, {
    rot: [0, 0.2, Math.PI * 0.5],
    color: 0x22262a,
  });
  batch.addBox('props', 0.16, 0.22, 0.62, -2.49, GROUND_Y + 0.32, 0.44, {
    rot: [0, 0.2, 0],
    color: 0x2d6a4f,
  });

  const addMerged = (
    bucket: string,
    material: THREE.Material,
    opts: { castShadow?: boolean; receiveShadow?: boolean; name: string },
  ): void => {
    const m = batch.buildMesh(bucket, material, opts);
    if (m) root.add(m);
  };

  addMerged('concreteGrey', new THREE.MeshStandardMaterial({ map: tex.concreteGrey, roughness: 0.9, metalness: 0.02, vertexColors: true }), {
    castShadow: true,
    receiveShadow: true,
    name: 'housing-concrete',
  });
  addMerged('ivoryConcrete', new THREE.MeshStandardMaterial({ map: tex.ivoryConcrete, roughnessMap: tex.ivoryRoughness, roughness: 0.85, metalness: 0.02, vertexColors: true }), {
    castShadow: true,
    receiveShadow: true,
    name: 'housing-ivory',
  });
  addMerged('terracotta', new THREE.MeshStandardMaterial({ map: tex.terracotta, roughnessMap: tex.terracottaRoughness, roughness: 0.82, metalness: 0.03, vertexColors: true }), {
    castShadow: true,
    receiveShadow: true,
    name: 'housing-terracotta',
  });
  addMerged('windowGrille', new THREE.MeshStandardMaterial({ map: tex.windowGrille, emissive: new THREE.Color(0xffc278), emissiveMap: tex.windowEmissive, emissiveIntensity: 0.25, roughness: 0.26, metalness: 0.42 }), {
    castShadow: false,
    receiveShadow: true,
    name: 'housing-windows',
  });
  addMerged('darkMetal', new THREE.MeshStandardMaterial({ roughness: 0.46, metalness: 0.46, vertexColors: true }), {
    castShadow: true,
    receiveShadow: true,
    name: 'housing-metal',
  });
  addMerged('props', new THREE.MeshStandardMaterial({ roughness: 0.56, metalness: 0.25, vertexColors: true }), {
    castShadow: true,
    receiveShadow: true,
    name: 'housing-props',
  });
}
