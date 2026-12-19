import type * as THREE from 'three';

export type PickId = 'terminal' | 'work' | 'community' | 'about';

export type HoverGroupId = 'monitor' | 'keyboard' | 'disks' | 'sticker' | 'mouse';

export interface SceneHandle {
  setSource: (v: boolean) => void;
  dispose: () => void;
}

export interface ExplodeEntry {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  offsetPos: THREE.Vector3;
  offsetRot: THREE.Euler;
  /** Normalized stagger start in [0, 0.45] for cascading vertical separation. */
  delay: number;
  wireframes: THREE.LineBasicMaterial[];
  /** Optional subtle opacity fade factor during explode (e.g. contact shadows). */
  shadowMats?: THREE.MeshBasicMaterial[];
}

export interface HoverGroup {
  id: HoverGroupId;
  pickId: PickId;
  root: THREE.Object3D;
  baseScale: THREE.Vector3;
  /** Optional emissive-capable materials that gain a subtle rim/glow lift on hover. */
  accentMaterials: {
    material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
    baseEmissiveIntensity: number;
    hoverEmissive: THREE.Color;
    baseEmissive: THREE.Color;
    hoverIntensity: number;
  }[];
  /** Optional faint wireframe outline shown slightly on hover even outside source mode. */
  hoverOutlineMaterials: THREE.LineBasicMaterial[];
  amount: number;
  target: number;
}

export interface DisposableRegistry {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
}

export function createRegistry(): DisposableRegistry {
  return {
    geometries: new Set<THREE.BufferGeometry>(),
    materials: new Set<THREE.Material>(),
    textures: new Set<THREE.Texture>(),
  };
}

export function disposeRegistry(reg: DisposableRegistry): void {
  reg.geometries.forEach((g) => g.dispose());
  reg.materials.forEach((m) => m.dispose());
  reg.textures.forEach((t) => t.dispose());
  reg.geometries.clear();
  reg.materials.clear();
  reg.textures.clear();
}
