import * as THREE from 'three';
import { buildWorkstationRig } from './scene/buildRig';
import {
  createRegistry,
  disposeRegistry,
  type HoverGroupId,
  type PickId,
  type SceneHandle,
} from './scene/types';

interface FitSolution {
  target: THREE.Vector3;
  distance: number;
}

const DEFAULT_FOV = 29;
const BASE_AZIMUTH = THREE.MathUtils.degToRad(29); // Classic 3/4 view showing front + right stickers + left coiled cord
const BASE_ELEVATION = THREE.MathUtils.degToRad(16.5); // Looking slightly down
const EXPLODE_ELEVATION = THREE.MathUtils.degToRad(14.0);
const EXPLODE_AZIMUTH = THREE.MathUtils.degToRad(33.5);
const SOURCE_ANIM_MS = 850; // Wall-clock duration so teardown finishes in <1s even at low FPS
const MOBILE_BREAKPOINT_PX = 960;
const HOVER_PICK_INTERVAL_MS = 40;

const HOVER_CAPTIONS: Record<HoverGroupId, string> = {
  monitor: 'Open terminal',
  keyboard: 'Open terminal',
  disks: 'Browse work',
  sticker: 'Explore community',
  mouse: 'About Rohit',
};

function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  return (((rad + Math.PI) % twoPi) + twoPi) % twoPi - Math.PI;
}

function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c0e0c);

  const disposables: { dispose: () => void }[] = [];
  const makePanel = (
    w: number,
    h: number,
    colorHex: number,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
  ): void => {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  // Large warm cream overhead-left studio softbox key card
  makePanel(10, 8, 0xfff1d6, 3.6, [-7, 7.5, 6], [0, 1.2, 0]);
  // Signature burnt-orange vertical rim strip light (right-rear edge)
  makePanel(4.2, 11, 0xff6e24, 5.2, [8.5, 3.0, -5.5], [0, 1.2, 0]);
  // Soft warm ambient top bounce card
  makePanel(12, 12, 0xd8cab2, 1.0, [0, 11, 0], [0, 0, 0]);
  // Subtle left-rear warm separation strip
  makePanel(4.5, 7, 0xffcba0, 1.6, [-8.5, 2.8, -5.5], [0, 1.2, 0]);
  // Subtle cool-mint CRT phosphor bounce card front-low
  makePanel(4.5, 3.0, 0x72f7be, 1.15, [0.5, 1.6, 8.5], [0, 1.4, 0]);

  const rt = pmrem.fromScene(envScene, 0.045);

  disposables.forEach((d) => d.dispose());
  pmrem.dispose();
  return rt;
}

/** Computes exact camera distance & target so the 8 corners of `box` fit cleanly inside `[safeLeftFrac, 1]` horizontally. */
function solveCameraFit(
  box: THREE.Box3,
  azimuth: number,
  elevation: number,
  fovDeg: number,
  aspect: number,
  fillRatio: number,
  safeLeftFrac = 0,
): FitSolution {
  const center = new THREE.Vector3();
  box.getCenter(center);

  // Camera forward direction pointing FROM target TO camera
  const cosEl = Math.cos(elevation);
  const viewDir = new THREE.Vector3(
    Math.sin(azimuth) * cosEl,
    Math.sin(elevation),
    Math.cos(azimuth) * cosEl,
  ).normalize();

  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(worldUp, viewDir).normalize();
  const up = new THREE.Vector3().crossVectors(viewDir, right).normalize();

  const min = box.min;
  const max = box.max;
  const corners = [
    new THREE.Vector3(min.x, min.y, min.z),
    new THREE.Vector3(min.x, min.y, max.z),
    new THREE.Vector3(min.x, max.y, min.z),
    new THREE.Vector3(min.x, max.y, max.z),
    new THREE.Vector3(max.x, min.y, min.z),
    new THREE.Vector3(max.x, min.y, max.z),
    new THREE.Vector3(max.x, max.y, min.z),
    new THREE.Vector3(max.x, max.y, max.z),
  ];

  // Re-center projected X/Y so silhouette sits balanced optically in frame
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of corners) {
    const rel = c.clone().sub(center);
    const px = rel.dot(right);
    const py = rel.dot(up);
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const shiftX = (minX + maxX) * 0.5;
  const shiftY = (minY + maxY) * 0.5;
  const baseTarget = center.clone().addScaledVector(right, shiftX).addScaledVector(up, shiftY);

  const halfFovV = THREE.MathUtils.degToRad(fovDeg * 0.5);
  const tanV = Math.tan(halfFovV);
  const tanH = tanV * Math.max(0.25, aspect);
  const availW = Math.max(0.45, 1 - safeLeftFrac);
  const cNdc = safeLeftFrac; // Center of [safeLeftFrac * 2 - 1, 1] in NDC

  let requiredDist = 0;
  for (const c of corners) {
    const rel = c.clone().sub(baseTarget);
    const px = Math.abs(rel.dot(right));
    const py = Math.abs(rel.dot(up));
    const pz = rel.dot(viewDir);
    const distH = pz + px / (tanH * availW * fillRatio);
    const distV = pz + py / (tanV * fillRatio);
    if (distH > requiredDist) requiredDist = distH;
    if (distV > requiredDist) requiredDist = distV;
  }

  // Shift target left in camera space so the exploded model sits cleanly right of the inspector.
  const target = baseTarget.clone();
  for (let pass = 0; pass < 2; pass++) {
    target.copy(baseTarget).addScaledVector(right, -cNdc * requiredDist * tanH);
    let nextDist = 0;
    for (const c of corners) {
      const rel = c.clone().sub(baseTarget);
      const px = Math.abs(rel.dot(right));
      const py = Math.abs(rel.dot(up));
      const pz = rel.dot(viewDir);
      const distH = pz + px / (tanH * availW * fillRatio);
      const distV = pz + py / (tanV * fillRatio);
      if (distH > nextDist) nextDist = distH;
      if (distV > nextDist) nextDist = distV;
    }
    requiredDist = nextDist;
  }

  return { target, distance: requiredDist };
}

/** Excludes invisible floor shadow decals and guide lines when measuring visible product bounds. */
function measureRigBounds(root: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (!obj.visible) return;
    // Skip giant floor shadow catchers & contact AO decals
    if (obj.material instanceof THREE.ShadowMaterial) return;
    if (obj.renderOrder === -2) return;
    if (obj.geometry) {
      obj.geometry.computeBoundingBox();
      if (obj.geometry.boundingBox) {
        tmp.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        box.union(tmp);
      }
    }
  });
  return box;
}

export function mountScene(el: HTMLElement, onSelect: (id: string) => void): SceneHandle {
  const reg = createRegistry();

  const isMobileViewport = (): boolean => window.innerWidth < MOBILE_BREAKPOINT_PX;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Cache static shadow map and only re-render while teardown is animating.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  let currentDpr = Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.75 : 2);
  renderer.setPixelRatio(currentDpr);

  const canvas = renderer.domElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.touchAction = 'pan-y';
  canvas.setAttribute('aria-label', 'Interactive 3D retro Linux workstation');
  el.appendChild(canvas);

  const scene = new THREE.Scene();

  // Custom dark studio softbox environment reflections (no backdrop!)
  const envRT = createStudioEnvironment(renderer);
  scene.environment = envRT.texture;

  const camera = new THREE.PerspectiveCamera(DEFAULT_FOV, 1, 0.1, 60);

  // --- Cinematic lighting rig: warm softbox key + burnt orange rim + subtle AO bounce ---
  const hemiLight = new THREE.HemisphereLight(0xf6e9cf, 0x221b16, 0.56);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.55);
  keyLight.position.set(-4.8, 7.6, 5.2);
  keyLight.castShadow = true;
  const shadowSize = isMobileViewport() ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.camera.left = -4.2;
  keyLight.shadow.camera.right = 4.2;
  keyLight.shadow.camera.top = 4.4;
  keyLight.shadow.camera.bottom = -3.4;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 3.5;
  scene.add(keyLight);

  // Signature burnt-orange edge/rim light carving silhouette off #111210
  const rimLight = new THREE.DirectionalLight(0xff6b24, 2.55);
  rimLight.position.set(6.0, 2.9, -4.6);
  scene.add(rimLight);

  // Gentle cool-warm back-left separation fill so left coiled cord & shell never crush into #111210
  const backFill = new THREE.DirectionalLight(0xffd7b0, 0.62);
  backFill.position.set(-5.8, 2.4, -4.2);
  scene.add(backFill);

  // Invisible shadow catcher plane (zero visible slab or backdrop!)
  const shadowGeo = new THREE.PlaneGeometry(14, 14);
  reg.geometries.add(shadowGeo);
  const shadowMat = new THREE.ShadowMaterial({ color: 0x050504, opacity: 0.42 });
  reg.materials.add(shadowMat);
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI * 0.5;
  shadowPlane.position.y = 0.0;
  shadowPlane.receiveShadow = true;
  shadowPlane.raycast = () => {};
  scene.add(shadowPlane);

  // --- Assemble hero workstation ---
  const rig = buildWorkstationRig(reg);
  scene.add(rig.root);

  // Pre-measure exact bounding boxes for BOTH assembled & exploded states so framing is flawless!
  rig.setExplodeVisual(0, 0);
  const assembledBox = measureRigBounds(rig.root);
  rig.setExplodeVisual(1, 0);
  const explodedBox = measureRigBounds(rig.root);
  rig.setExplodeVisual(0, 0);

  // Collect all wireframe line objects and pickable meshes once for fast per-frame work
  const wireframeEntries: { line: THREE.LineSegments; mat: THREE.LineBasicMaterial }[] = [];
  const pickableTargets: THREE.Object3D[] = [];
  rig.root.traverse((obj) => {
    if (obj instanceof THREE.LineSegments && obj.name === 'cad-wireframe') {
      wireframeEntries.push({
        line: obj,
        mat: obj.material as THREE.LineBasicMaterial,
      });
    } else if (
      obj instanceof THREE.Mesh &&
      obj.userData.pickId &&
      obj.userData.hoverGroupId
    ) {
      pickableTargets.push(obj);
    }
  });

  // --- Fit state ---
  let width = 0;
  let height = 0;
  let initialized = false;
  let lastShadowProgress = -1;
  let assembledFit: FitSolution = solveCameraFit(
    assembledBox,
    BASE_AZIMUTH,
    BASE_ELEVATION,
    DEFAULT_FOV,
    Math.max(1, el.clientWidth) / Math.max(1, el.clientHeight),
    0.90,
  );
  let explodedFit: FitSolution = solveCameraFit(
    explodedBox,
    EXPLODE_AZIMUTH,
    EXPLODE_ELEVATION,
    DEFAULT_FOV,
    Math.max(1, el.clientWidth) / Math.max(1, el.clientHeight),
    0.88,
  );

  const computeSourceSafeLeftFrac = (stageWidth: number): number => {
    if (isMobileViewport() || stageWidth <= 0) return 0;
    const vw = window.innerWidth;
    const padX = Math.min(48, Math.max(20, vw * 0.032));
    const inspectorWidth = Math.min(vw * 0.455, 43 * 16);
    const stageLeft = el.getBoundingClientRect().left;
    const overlap = padX + inspectorWidth + 20 - stageLeft;
    return THREE.MathUtils.clamp(overlap / stageWidth, 0, 0.25);
  };

  const WORLD_OPEN_CLASS = 'is-world-open';
  let isInView = true;
  let isWorldOpen = document.documentElement.classList.contains(WORLD_OPEN_CLASS);
  const isActive = (): boolean => !document.hidden && isInView && !isWorldOpen;
  let renderNow = (_dt: number, _nowMs: number): void => {};

  const updateSize = (): void => {
    const rect = el.getBoundingClientRect();
    const nextW = Math.round(rect.width);
    const nextH = Math.round(rect.height);
    if (nextW <= 0 || nextH <= 0) return;

    const mobile = isMobileViewport();
    const nextDpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2);
    const sizeChanged = nextW !== width || nextH !== height;
    const dprChanged = nextDpr !== currentDpr;

    width = nextW;
    height = nextH;
    const aspect = width / height;

    if (dprChanged) {
      currentDpr = nextDpr;
      renderer.setPixelRatio(currentDpr);
    }
    if (sizeChanged || dprChanged) {
      renderer.setSize(width, height, false);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }

    // Tight framing; reserve left strip in desktop source mode so the rig clears the inspector.
    const fill = mobile ? 0.90 : 0.89;
    const safeLeft = computeSourceSafeLeftFrac(width);
    assembledFit = solveCameraFit(assembledBox, BASE_AZIMUTH, BASE_ELEVATION, DEFAULT_FOV, aspect, fill);
    explodedFit = solveCameraFit(
      explodedBox,
      EXPLODE_AZIMUTH,
      EXPLODE_ELEVATION,
      DEFAULT_FOV,
      aspect,
      mobile ? 0.86 : 0.86,
      safeLeft,
    );

    if (initialized && isActive()) {
      if (pointerInside) {
        hoverDirty = true;
        hoverForce = true;
      }
      renderNow(0, performance.now());
    }
  };

  updateSize();

  const resizeObserver = new ResizeObserver(() => {
    updateSize();
  });
  resizeObserver.observe(el);

  // --- Interaction: subtle parallax, source-mode horizontal drag orbit, hover picking & clicks ---
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(99, 99);
  let parallaxTargetX = 0;
  let parallaxTargetY = 0;
  let parallaxX = 0;
  let parallaxY = 0;
  let pointerInside = false;
  let hoveredGroupId: HoverGroupId | null = null;
  let hoverDirty = false;
  let hoverForce = false;
  let lastHoverCheckMs = 0;
  let activePointerId: number | null = null;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let lastDragX = 0;
  let isDragging = false;
  let didDrag = false;
  let orbitTargetYaw = 0;
  let orbitYaw = 0;

  let sourceTarget = 0;
  let sourceProgress = 0;
  let sourceFromProgress = 0;
  let sourceAnimStartMs = 0;
  let exitOrbitFromYaw = 0;

  const syncCaption = (id: HoverGroupId | null): void => {
    if (id) {
      const text = HOVER_CAPTIONS[id];
      if (el.dataset.caption !== text) {
        el.dataset.caption = text;
      }
    } else if ('caption' in el.dataset) {
      delete el.dataset.caption;
    }
  };

  const syncCursor = (): void => {
    if (isDragging) {
      canvas.style.cursor = 'grabbing';
    } else if (hoveredGroupId) {
      canvas.style.cursor = 'pointer';
    } else if (sourceTarget > 0.5 && pointerInside) {
      canvas.style.cursor = 'grab';
    } else {
      canvas.style.cursor = '';
    }
  };

  const releasePointerCaptureSafe = (pointerId: number): void => {
    try {
      if (canvas.hasPointerCapture(pointerId)) {
        canvas.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore browsers that throw when capture was already released.
    }
  };

  const updatePointerNdc = (clientX: number, clientY: number): void => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
  };

  const pickAtNdc = (): { pickId: PickId; hoverId: HoverGroupId } | null => {
    if (pickableTargets.length === 0) return null;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(pickableTargets, false);
    for (let i = 0; i < hits.length; i++) {
      const hit = hits[i];
      if (!hit) continue;
      const obj = hit.object;
      const pickId = obj.userData.pickId as PickId | undefined;
      const hoverId = obj.userData.hoverGroupId as HoverGroupId | undefined;
      if (pickId && hoverId) {
        return { pickId, hoverId };
      }
    }
    return null;
  };

  const pickAtPointer = (): { pickId: PickId; hoverId: HoverGroupId } | null => {
    if (!pointerInside || isDragging) return null;
    return pickAtNdc();
  };

  const clearHoverState = (): void => {
    if (hoveredGroupId !== null) {
      hoveredGroupId = null;
      syncCaption(null);
      rig.screen.setHovered(false);
    }
  };

  const onPointerMove = (e: PointerEvent): void => {
    const isTouch = e.pointerType === 'touch';
    if (!isTouch) {
      if (!pointerInside) {
        lastHoverCheckMs = 0;
      }
      pointerInside = true;
      hoverDirty = true;
    }

    if (activePointerId === e.pointerId && sourceTarget > 0.5) {
      const totalDx = e.clientX - pointerDownX;
      const totalDy = e.clientY - pointerDownY;
      if (!isDragging) {
        if (Math.abs(totalDx) > 7 && Math.abs(totalDx) > Math.abs(totalDy) * 1.15) {
          isDragging = true;
          didDrag = true;
          lastDragX = e.clientX;
          hoverDirty = false;
          hoverForce = false;
          clearHoverState();
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // Safe fallback when pointer capture is unavailable.
          }
          syncCursor();
        } else if (Math.abs(totalDy) > 10 && Math.abs(totalDy) > Math.abs(totalDx)) {
          // Yield to vertical touch scroll cleanly.
          activePointerId = null;
        }
      }

      if (isDragging) {
        const dx = e.clientX - lastDragX;
        lastDragX = e.clientX;
        const sensitivity = isTouch ? 0.0085 : 0.0072;
        orbitTargetYaw -= dx * sensitivity;
        return;
      }
    }

    updatePointerNdc(e.clientX, e.clientY);
    parallaxTargetX = THREE.MathUtils.clamp(pointerNdc.x, -1, 1);
    parallaxTargetY = THREE.MathUtils.clamp(pointerNdc.y, -1, 1);
    rig.screen.setPointer(parallaxTargetX, parallaxTargetY);
    syncCursor();
  };

  const onPointerLeave = (): void => {
    if (isDragging) return;
    pointerInside = false;
    hoverDirty = false;
    hoverForce = false;
    parallaxTargetX = 0;
    parallaxTargetY = 0;
    clearHoverState();
    syncCursor();
    rig.screen.setPointer(0, 0);
  };

  const onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    activePointerId = e.pointerId;
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    lastDragX = e.clientX;
    isDragging = false;
    didDrag = false;
    if (e.pointerType === 'touch') {
      pointerInside = false;
      hoverDirty = false;
      hoverForce = false;
      clearHoverState();
      syncCursor();
    } else {
      pointerInside = true;
    }
    updatePointerNdc(e.clientX, e.clientY);
  };

  const onPointerCancel = (e: PointerEvent): void => {
    if (activePointerId === e.pointerId) {
      releasePointerCaptureSafe(e.pointerId);
      activePointerId = null;
      isDragging = false;
      didDrag = false;
      if (e.pointerType === 'touch') {
        pointerInside = false;
        hoverDirty = false;
        hoverForce = false;
        clearHoverState();
      }
      syncCursor();
    }
  };

  const onPointerUp = (e: PointerEvent): void => {
    const isTouch = e.pointerType === 'touch';
    const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    const wasTracked = activePointerId === e.pointerId;
    const wasDragging = isDragging || didDrag;

    if (wasTracked) {
      releasePointerCaptureSafe(e.pointerId);
      activePointerId = null;
      isDragging = false;
      didDrag = false;
      if (!isTouch && wasDragging) {
        hoverDirty = true;
        hoverForce = true;
      }
      syncCursor();
    }

    if (isTouch) {
      pointerInside = false;
      hoverDirty = false;
      hoverForce = false;
      clearHoverState();
      syncCursor();
    }

    if (wasDragging || moved > 7) return;
    updatePointerNdc(e.clientX, e.clientY);
    if (!isTouch) {
      pointerInside = true;
      hoverDirty = true;
      hoverForce = true;
    }
    const picked = pickAtNdc();
    if (!picked) return;
    if (picked.pickId === 'terminal') {
      rig.screen.triggerBoop();
    }
    onSelect(picked.pickId);
  };

  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
  canvas.addEventListener('pointerup', onPointerUp, { passive: true });
  canvas.addEventListener('pointercancel', onPointerCancel, { passive: true });

  const onReducedMotionChange = (e: MediaQueryListEvent): void => {
    reducedMotion = e.matches;
  };
  reducedMotionQuery.addEventListener('change', onReducedMotionChange);

  let contextLost = false;
  const onContextLost = (e: Event): void => {
    e.preventDefault();
    contextLost = true;
  };
  const onContextRestored = (): void => {
    contextLost = false;
    lastShadowProgress = -1;
    renderer.shadowMap.needsUpdate = true;
    if (initialized && isActive()) {
      renderNow(0, performance.now());
    }
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  // --- Animation loop ---
  let rafId = 0;
  let disposed = false;
  let lastTime = performance.now();
  let elapsed = 0;

  const camTarget = new THREE.Vector3();
  const baseScaleVec = new THREE.Vector3();

  const renderFrame = (dt: number, nowMs: number): void => {
    if (contextLost || width <= 0 || height <= 0) return;

    // 1. Wall-clock source/explode transition so teardown completes in <1s even at low FPS
    if (reducedMotion) {
      sourceProgress = sourceTarget;
    } else if (sourceProgress !== sourceTarget) {
      const rawT = THREE.MathUtils.clamp((nowMs - sourceAnimStartMs) / SOURCE_ANIM_MS, 0, 1);
      sourceProgress = THREE.MathUtils.lerp(sourceFromProgress, sourceTarget, rawT);
      if (rawT >= 1) {
        sourceProgress = sourceTarget;
      }
      // Smoothly return orbit azimuth over the same wall-clock window when exiting source mode.
      if (sourceTarget < 0.5 && !isDragging) {
        const exitEase = 1 - Math.pow(1 - rawT, 3);
        orbitYaw = THREE.MathUtils.lerp(exitOrbitFromYaw, 0, exitEase);
        orbitTargetYaw = orbitYaw;
      }
    }

    rig.setExplodeVisual(sourceProgress, reducedMotion ? 0 : elapsed);
    shadowMat.opacity = 0.42 * (1 - sourceProgress * 0.65);

    // Refresh cached shadow map only while teardown geometry moves.
    if (Math.abs(sourceProgress - lastShadowProgress) > 0.0005) {
      renderer.shadowMap.needsUpdate = true;
      lastShadowProgress = sourceProgress;
    }

    // 2. Subtle phosphor screen spill boost + orange rim lift in source mode
    rig.screenLight.intensity = 1.35 + sourceProgress * 0.85;
    rimLight.intensity = 2.55 + sourceProgress * 0.35;

    // 3. Pointer parallax + source-mode orbit + camera positioning
    const pRate = reducedMotion ? 1 : 1 - Math.exp(-dt * 5.0);
    parallaxX = THREE.MathUtils.lerp(parallaxX, reducedMotion ? 0 : parallaxTargetX, pRate);
    parallaxY = THREE.MathUtils.lerp(parallaxY, reducedMotion ? 0 : parallaxTargetY, pRate);

    if (sourceTarget > 0.5 || sourceProgress === sourceTarget) {
      const orbitRate = reducedMotion && sourceTarget < 0.5
        ? 1
        : 1 - Math.exp(-dt * (isDragging ? 18 : sourceTarget > 0.5 ? 10 : 5.2));
      orbitYaw = THREE.MathUtils.lerp(orbitYaw, orbitTargetYaw, orbitRate);
      if (Math.abs(orbitYaw - orbitTargetYaw) < 0.0005) {
        orbitYaw = orbitTargetYaw;
      }
    }

    const inspectDamp = 1 - sourceProgress * 0.72;
    const idleYaw = reducedMotion ? 0 : Math.sin(elapsed * 0.32) * 0.018 * inspectDamp;
    const idlePitch = reducedMotion ? 0 : Math.cos(elapsed * 0.24) * 0.009 * inspectDamp;

    const azBase = THREE.MathUtils.lerp(BASE_AZIMUTH, EXPLODE_AZIMUTH, sourceProgress);
    const elBase = THREE.MathUtils.lerp(BASE_ELEVATION, EXPLODE_ELEVATION, sourceProgress);

    const az = azBase + orbitYaw + parallaxX * 0.072 * inspectDamp + idleYaw;
    const elAng = THREE.MathUtils.clamp(
      elBase + parallaxY * 0.036 * inspectDamp + idlePitch,
      THREE.MathUtils.degToRad(5),
      THREE.MathUtils.degToRad(34),
    );

    camTarget.lerpVectors(assembledFit.target, explodedFit.target, sourceProgress);
    const dist = THREE.MathUtils.lerp(assembledFit.distance, explodedFit.distance, sourceProgress);

    const cosEl = Math.cos(elAng);
    camera.position.set(
      camTarget.x + Math.sin(az) * cosEl * dist,
      camTarget.y + Math.sin(elAng) * dist,
      camTarget.z + Math.cos(az) * cosEl * dist,
    );
    camera.lookAt(camTarget);

    // 4. Update hover state & el.dataset.caption (throttled; refreshes while scene/components move)
    const sceneMoving =
      !reducedMotion ||
      sourceProgress !== sourceTarget ||
      Math.abs(orbitYaw - orbitTargetYaw) > 0.0005 ||
      Math.abs(parallaxX - parallaxTargetX) > 0.001 ||
      Math.abs(parallaxY - parallaxTargetY) > 0.001;

    if (!pointerInside || isDragging) {
      if (hoveredGroupId !== null) {
        clearHoverState();
        syncCursor();
      }
    } else if (
      hoverForce ||
      ((hoverDirty || sceneMoving) && nowMs - lastHoverCheckMs >= HOVER_PICK_INTERVAL_MS)
    ) {
      lastHoverCheckMs = nowMs;
      hoverDirty = false;
      hoverForce = false;
      const picked = pickAtPointer();
      const nextHover = picked ? picked.hoverId : null;
      if (nextHover !== hoveredGroupId) {
        hoveredGroupId = nextHover;
        syncCaption(hoveredGroupId);
        syncCursor();
        rig.screen.setHovered(hoveredGroupId === 'monitor' || hoveredGroupId === 'keyboard');
      }
    }

    // 5. Reset wireframe hover alpha before blending active hover group
    for (let i = 0; i < wireframeEntries.length; i++) {
      const we = wireframeEntries[i];
      if (!we) continue;
      we.mat.userData.hoverOpacity = 0;
    }

    // Smooth hover highlights (tiny tactile scale lift + accent emissive + subtle mint edge trace)
    rig.hoverGroups.forEach((group) => {
      group.target = group.id === hoveredGroupId ? 1 : 0;
      const hRate = reducedMotion ? 1 : 1 - Math.exp(-dt * 12);
      group.amount = THREE.MathUtils.lerp(group.amount, group.target, hRate);

      const scaleBoost =
        group.id === 'sticker'
          ? 1 + group.amount * 0.055
          : group.id === 'disks' || group.id === 'mouse'
            ? 1 + group.amount * 0.024
            : 1 + group.amount * 0.009;
      baseScaleVec.copy(group.baseScale).multiplyScalar(scaleBoost);
      group.root.scale.copy(baseScaleVec);

      for (let a = 0; a < group.accentMaterials.length; a++) {
        const am = group.accentMaterials[a];
        if (!am) continue;
        am.material.emissive.copy(am.baseEmissive).lerp(am.hoverEmissive, group.amount);
        am.material.emissiveIntensity = THREE.MathUtils.lerp(
          am.baseEmissiveIntensity,
          am.hoverIntensity,
          group.amount,
        );
      }

      const edgeLift = group.amount * 0.34;
      for (let w = 0; w < group.hoverOutlineMaterials.length; w++) {
        const wm = group.hoverOutlineMaterials[w];
        if (!wm) continue;
        const prev = (wm.userData.hoverOpacity as number | undefined) ?? 0;
        if (edgeLift > prev) {
          wm.userData.hoverOpacity = edgeLift;
        }
      }
    });

    // Apply combined source + hover wireframe opacity & toggle visibility cleanly
    for (let i = 0; i < wireframeEntries.length; i++) {
      const we = wireframeEntries[i];
      if (!we) continue;
      const srcOp = (we.mat.userData.sourceOpacity as number | undefined) ?? 0;
      const hovOp = (we.mat.userData.hoverOpacity as number | undefined) ?? 0;
      const op = Math.max(srcOp, hovOp);
      we.mat.opacity = op;
      we.line.visible = op > 0.006;
    }

    // 6. Subtle LED breath + animated CRT penguin screen!
    if (!reducedMotion) {
      const pulse = 0.88 + Math.sin(elapsed * 2.2) * 0.12;
      if (rig.ledMaterials[0]) rig.ledMaterials[0].emissiveIntensity = 1.95 * pulse;
    }
    rig.screen.update(dt, elapsed, sourceProgress, reducedMotion);

    renderer.render(scene, camera);
  };

  renderNow = renderFrame;
  initialized = true;

  const loop = (now: number): void => {
    if (disposed || !isActive()) {
      rafId = 0;
      lastTime = now;
      return;
    }
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;
    elapsed += dt;
    renderFrame(dt, now);
  };

  const syncActiveState = (refreshShadows: boolean): void => {
    if (disposed) return;
    if (!isActive()) {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      return;
    }
    lastTime = performance.now();
    if (refreshShadows) {
      renderer.shadowMap.needsUpdate = true;
    }
    updateSize();
    if (rafId === 0) {
      rafId = requestAnimationFrame(loop);
    }
  };

  const onVisibilityChange = (): void => {
    syncActiveState(true);
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const intersectionObserver = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        const nextInView = entry.isIntersecting;
        if (nextInView === isInView) return;
        isInView = nextInView;
        syncActiveState(false);
      },
      { threshold: 0 },
    )
    : null;
  intersectionObserver?.observe(el);

  const worldClassObserver = typeof MutationObserver !== 'undefined'
    ? new MutationObserver(() => {
      const nextWorldOpen = document.documentElement.classList.contains(WORLD_OPEN_CLASS);
      if (nextWorldOpen === isWorldOpen) return;
      isWorldOpen = nextWorldOpen;
      syncActiveState(!isWorldOpen);
    })
    : null;
  worldClassObserver?.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });

  // Paint first frame synchronously when active so mount is instantaneous with zero flash
  if (isActive()) {
    renderFrame(0.016, performance.now());
    rafId = requestAnimationFrame(loop);
  }

  return {
    setSource(v: boolean): void {
      const nextTarget = v ? 1 : 0;
      const changed = nextTarget !== sourceTarget;
      const exiting = sourceTarget > 0.5 && nextTarget < 0.5;
      sourceTarget = nextTarget;
      if (changed) {
        sourceFromProgress = sourceProgress;
        sourceAnimStartMs = performance.now();
        if (pointerInside) {
          hoverDirty = true;
          hoverForce = true;
        }
      }
      if (exiting) {
        if (activePointerId !== null) {
          releasePointerCaptureSafe(activePointerId);
          activePointerId = null;
        }
        isDragging = false;
        didDrag = false;
        // Wrap current angle into [-PI, PI] so exit always unwinds via shortest arc.
        orbitYaw = normalizeAngle(orbitYaw);
        exitOrbitFromYaw = orbitYaw;
        orbitTargetYaw = 0;
      }
      syncCursor();
      if (reducedMotion) {
        sourceProgress = sourceTarget;
        if (exiting) {
          orbitYaw = 0;
          exitOrbitFromYaw = 0;
          orbitTargetYaw = 0;
        }
        renderer.shadowMap.needsUpdate = true;
        if (isActive()) {
          renderFrame(0.016, performance.now());
        }
      }
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      worldClassObserver?.disconnect();
      intersectionObserver?.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      // Detach canvas and listeners before forcing context loss so sceneStage's
      // capturing webglcontextlost listener in main.ts cannot trigger fallback.
      if (canvas.parentElement === el) {
        el.removeChild(canvas);
      }

      syncCaption(null);
      canvas.style.cursor = '';
      keyLight.shadow.map?.dispose();
      rig.screen.dispose();
      envRT.dispose();
      disposeRegistry(reg);
      renderer.dispose();
      if (!contextLost && !renderer.getContext().isContextLost()) {
        renderer.forceContextLoss();
      }
    },
  };
}
