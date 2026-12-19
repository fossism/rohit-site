import * as THREE from 'three';

export const WATER_COLOR_HEX = 0x29656b;
export const WATER_COLOR_CSS = '#29656b';
export const COLLEGE_BG_COLOR_HEX = 0xd6e1de;

export type SceneMode = 'world' | 'college';

export interface AtmosphereRig {
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  riverBounceLight: THREE.DirectionalLight;
  fog: THREE.Fog;
  setMode: (mode: SceneMode) => void;
  updateFogForDistance: (distance: number) => void;
  dispose: () => void;
}

function createGoldenHourEnvMap(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Clean Bihar afternoon sky-to-river vertical gradient (cool cerulean sky, airy warm horizon)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0.0, '#1f5691'); // Crisp cerulean zenith
    skyGrad.addColorStop(0.24, '#4e91cf'); // Clear sky blue bounce
    skyGrad.addColorStop(0.41, '#bdd6ea'); // Pale cool sky haze
    skyGrad.addColorStop(0.49, '#ebe3d5'); // Airy sunlit transition
    skyGrad.addColorStop(0.53, '#f0cda0'); // Restrained warm afternoon horizon
    skyGrad.addColorStop(0.59, '#bfb2a0'); // Soft atmospheric dust belt
    skyGrad.addColorStop(0.67, '#4c7e83'); // Distant river sheen
    skyGrad.addColorStop(0.83, '#29656b'); // River water alignment
    skyGrad.addColorStop(1.0, '#173a40'); // Deep river shadow
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle soft cloud wisps in upper hemisphere for natural window/water reflections
    const cloudSpecs: Array<[number, number, number, number, number]> = [
      [0.36, 0.30, 0.13, 0.045, 0.22],
      [0.54, 0.26, 0.16, 0.055, 0.18],
      [0.72, 0.34, 0.12, 0.040, 0.20],
    ];
    for (const [cx, cy, rx, ry, alpha] of cloudSpecs) {
      ctx.save();
      ctx.translate(width * cx, height * cy);
      ctx.scale(1, ry / rx);
      const r = width * rx;
      const cg = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r);
      cg.addColorStop(0.0, `rgba(246, 249, 252, ${alpha})`);
      cg.addColorStop(1.0, 'rgba(246, 249, 252, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Restrained warm solar glow matching keyLight direction (avoids blown-out white water glare)
    const glowX = width * 0.19;
    const glowY = height * 0.32;
    const warmGlow = ctx.createRadialGradient(glowX, glowY, 4, glowX, glowY, width * 0.29);
    warmGlow.addColorStop(0.0, 'rgba(255, 242, 212, 0.62)');
    warmGlow.addColorStop(0.16, 'rgba(255, 216, 162, 0.38)');
    warmGlow.addColorStop(0.45, 'rgba(242, 184, 128, 0.14)');
    warmGlow.addColorStop(1.0, 'rgba(242, 184, 128, 0)');
    ctx.fillStyle = warmGlow;
    ctx.fillRect(0, 0, width, height);

    // Controlled sun disc for crisp but unclipped brass/glass highlights
    const sunDisc = ctx.createRadialGradient(glowX, glowY, 1, glowX, glowY, 13);
    sunDisc.addColorStop(0.0, 'rgba(255, 250, 236, 0.82)');
    sunDisc.addColorStop(0.45, 'rgba(255, 230, 186, 0.56)');
    sunDisc.addColorStop(1.0, 'rgba(255, 214, 152, 0.0)');
    ctx.fillStyle = sunDisc;
    ctx.beginPath();
    ctx.arc(glowX, glowY, 13, 0, Math.PI * 2);
    ctx.fill();

    // Cool cerulean sky fill lobe opposite the sun for balanced shadow reflections
    const coolX = width * 0.76;
    const coolY = height * 0.26;
    const coolGlow = ctx.createRadialGradient(coolX, coolY, 6, coolX, coolY, width * 0.30);
    coolGlow.addColorStop(0.0, 'rgba(116, 178, 228, 0.44)');
    coolGlow.addColorStop(1.0, 'rgba(116, 178, 228, 0)');
    ctx.fillStyle = coolGlow;
    ctx.fillRect(0, 0, width, height);
  }

  const equirect = new THREE.CanvasTexture(canvas);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;
  equirect.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = pmrem.fromEquirectangular(equirect);

  equirect.dispose();
  pmrem.dispose();

  return envTarget;
}

export function setupAtmosphere(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isMobile: boolean,
): AtmosphereRig {
  const worldBgColor = new THREE.Color(WATER_COLOR_HEX);
  const collegeBgColor = new THREE.Color(COLLEGE_BG_COLOR_HEX);
  let activeMode: SceneMode = 'world';

  scene.background = worldBgColor;
  renderer.setClearColor(worldBgColor, 1);

  // Subtle distant atmospheric depth fading smoothly into the active mode backdrop
  const fog = new THREE.Fog(WATER_COLOR_HEX, 215, 420);
  scene.fog = fog;

  // Procedural Bihar afternoon PMREM environment for natural sheen on roofs, brass, glass, water
  const envTarget = createGoldenHourEnvMap(renderer);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.35;

  // Warm directional key light casting soft crisp shadows
  const keyLight = new THREE.DirectionalLight(0xffdfb2, 2.8);
  keyLight.castShadow = true;

  const shadowSize = isMobile ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.radius = isMobile ? 1.7 : 2.1;

  scene.add(keyLight);
  scene.add(keyLight.target);

  // Cool sky fill paired with restrained neutral-warm ground bounce (luminous shadows, no mud)
  const hemiLight = new THREE.HemisphereLight(0x98c7f2, 0x726456, 0.96);
  scene.add(hemiLight);

  // Subtle cool rim light separating silhouettes along rear edges
  const rimLight = new THREE.DirectionalLight(0x88c2dc, 0.44);
  rimLight.castShadow = false;
  scene.add(rimLight);

  // Gentle indirect bounce light
  const riverBounceLight = new THREE.DirectionalLight(0x528f96, 0.22);
  riverBounceLight.castShadow = false;
  scene.add(riverBounceLight);

  const setMode = (mode: SceneMode): void => {
    activeMode = mode;

    if (mode === 'college') {
      scene.background = collegeBgColor;
      renderer.setClearColor(collegeBgColor, 1);
      fog.color.copy(collegeBgColor);
      scene.environmentIntensity = 0.36;
      renderer.toneMappingExposure = 1.01;

      // Credible warm Bihar late-afternoon sun raking from west-southwest (clean ivory, crisp relief)
      keyLight.color.setHex(0xffe1b8);
      keyLight.intensity = 2.82;
      keyLight.position.set(-86, 62, 54);
      keyLight.target.position.set(1.5, 0, 1.5);
      // Tight frustum focused on campus landmarks for crisp contact shadows at zero runtime cost
      keyLight.shadow.radius = isMobile ? 1.65 : 2.05;
      keyLight.shadow.camera.near = 24;
      keyLight.shadow.camera.far = 215;
      keyLight.shadow.camera.left = -60;
      keyLight.shadow.camera.right = 60;
      keyLight.shadow.camera.top = 52;
      keyLight.shadow.camera.bottom = -52;
      keyLight.shadow.bias = -0.00018;
      keyLight.shadow.normalBias = 0.022;
      keyLight.shadow.camera.updateProjectionMatrix();

      // Cool clear Bihar sky fill lifting recessed canopy/shadowed walls over subtle neutral ground bounce
      hemiLight.color.setHex(0x9bc9f2);
      hemiLight.groundColor.setHex(0x746658);
      hemiLight.intensity = 0.96;

      // Restrained cool cerulean rim separating cream/terracotta silhouettes from terrain
      rimLight.color.setHex(0x88c2dc);
      rimLight.intensity = 0.44;
      rimLight.position.set(78, 34, -56);

      // Gentle cool-neutral courtyard bounce (keeps front facade directional relief intact)
      riverBounceLight.color.setHex(0xb8c4c0);
      riverBounceLight.intensity = 0.10;
      riverBounceLight.position.set(14, 12, 74);
    } else {
      scene.background = worldBgColor;
      renderer.setClearColor(worldBgColor, 1);
      fog.color.copy(worldBgColor);
      scene.environmentIntensity = 0.34;
      renderer.toneMappingExposure = 1.0;

      // Credible warm Bihar afternoon sun without clipping white roofs/water while keeping diyas legible
      keyLight.color.setHex(0xffd9a8);
      keyLight.intensity = 2.75;
      keyLight.position.set(-86, 62, 48);
      keyLight.target.position.set(0, 0, 8);
      keyLight.shadow.radius = isMobile ? 1.75 : 2.15;
      keyLight.shadow.camera.near = 20;
      keyLight.shadow.camera.far = 225;
      keyLight.shadow.camera.left = -74;
      keyLight.shadow.camera.right = 74;
      keyLight.shadow.camera.top = 64;
      keyLight.shadow.camera.bottom = -64;
      keyLight.shadow.bias = -0.00020;
      keyLight.shadow.normalBias = 0.024;
      keyLight.shadow.camera.updateProjectionMatrix();

      // Cool sky fill lifting dark recesses & ghat stonework without washing out Chhath diya warmth
      hemiLight.color.setHex(0x94c5f0);
      hemiLight.groundColor.setHex(0x665c52);
      hemiLight.intensity = 0.98;

      rimLight.color.setHex(0x80c0d8);
      rimLight.intensity = 0.46;
      rimLight.position.set(78, 28, -54);

      riverBounceLight.color.setHex(0x4f8f96);
      riverBounceLight.intensity = 0.22;
      riverBounceLight.position.set(6, 7, 82);
    }

    keyLight.target.updateMatrixWorld();
    keyLight.updateMatrixWorld();
  };

  setMode('world');

  const updateFogForDistance = (distance: number): void => {
    if (activeMode === 'college') {
      // Keep entire campus crisp; gently fade only distant outer edge into pale warm sage haze
      fog.near = Math.max(150, distance + 90);
      fog.far = Math.max(360, distance + 300);
    } else {
      // Keep main island and outer satellites razor-sharp; softly tint distant horizon hills
      fog.near = Math.max(125, distance + 82);
      fog.far = Math.max(290, distance + 285);
    }
  };

  const dispose = (): void => {
    scene.environment = null;
    scene.fog = null;
    envTarget.dispose();
    keyLight.shadow.map?.dispose();
    scene.remove(keyLight, keyLight.target, hemiLight, rimLight, riverBounceLight);
  };

  return {
    keyLight,
    hemiLight,
    rimLight,
    riverBounceLight,
    fog,
    setMode,
    updateFogForDistance,
    dispose,
  };
}
