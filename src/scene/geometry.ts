import * as THREE from 'three';
import type { DisposableRegistry } from './types';

function track<T extends THREE.BufferGeometry>(g: T, reg: DisposableRegistry): T {
  reg.geometries.add(g);
  return g;
}

/** Rounded rectangle THREE.Shape centered at (0, 0). */
export function roundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.9, hh * 0.9);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Rounded rectangle THREE.Path hole centered at (cx, cy). */
export function roundedRectHole(
  width: number,
  height: number,
  radius: number,
  cx = 0,
  cy = 0,
): THREE.Path {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.9, hh * 0.9);
  const p = new THREE.Path();
  p.moveTo(cx - hw + r, cy - hh);
  p.lineTo(cx + hw - r, cy - hh);
  p.quadraticCurveTo(cx + hw, cy - hh, cx + hw, cy - hh + r);
  p.lineTo(cx + hw, cy + hh - r);
  p.quadraticCurveTo(cx + hw, cy + hh, cx + hw - r, cy + hh);
  p.lineTo(cx - hw + r, cy + hh);
  p.quadraticCurveTo(cx - hw, cy + hh, cx - hw, cy + hh - r);
  p.lineTo(cx - hw, cy - hh + r);
  p.quadraticCurveTo(cx - hw, cy - hh, cx - hw + r, cy - hh);
  return p;
}

/** Hollow beveled CRT faceplate frame with true recessed screen aperture. */
export function createBeveledApertureFrame(
  outerW: number,
  outerH: number,
  outerR: number,
  holeW: number,
  holeH: number,
  holeR: number,
  holeOffsetY: number,
  depth: number,
  bevelSize: number,
  reg: DisposableRegistry,
): THREE.ExtrudeGeometry {
  const shape = roundedRectShape(outerW, outerH, outerR);
  shape.holes.push(roundedRectHole(holeW, holeH, holeR, 0, holeOffsetY));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize * 1.05,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 16,
  });
  // Center Z depth cleanly around 0
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return track(geo, reg);
}

/** Super-ellipsoid pillow-curved CRT screen geometry. */
export function createCurvedScreenGeometry(
  width: number,
  height: number,
  bulge: number,
  reg: DisposableRegistry,
  segX = 36,
  segY = 28,
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hw = width * 0.5;
  const hh = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / hw;
    const ny = y / hh;
    const dome = Math.max(0, 1 - nx * nx * 0.88) * Math.max(0, 1 - ny * ny * 0.88);
    const z = bulge * Math.pow(dome, 0.72);
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return track(geo, reg);
}

/** Gently curled paper sticky note (top anchored flush at z=0, bottom curls forward). */
export function createCurledPaperGeometry(
  width: number,
  height: number,
  curl: number,
  reg: DisposableRegistry,
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 6, 12);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // t = 0 at top adhesive edge, 1 at bottom free edge
    const t = Math.max(0, (height * 0.5 - y) / height);
    const sideLift = Math.pow(Math.abs(x / (width * 0.5)), 2) * curl * 0.22 * t;
    const z = Math.pow(t, 2.15) * curl + sideLift;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return track(geo, reg);
}

/** Sculpted tapered retro mechanical keycap with subtle cylindrical top dish. */
export function createKeycapGeometry(
  width: number,
  depth: number,
  height: number,
  reg: DisposableRegistry,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 6, 4, 6);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const hh = height * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Normalized height 0 (base) -> 1 (top)
    const ty = (y + hh) / height;
    // Taper inward strongly toward top cap face for authentic IBM/Cherry sculpt
    const taperX = 1 - ty * 0.20;
    const taperZ = 1 - ty * 0.24;
    x *= taperX;
    z *= taperZ;

    // Slight backward shift of top surface for classic keycap silhouette
    z -= ty * depth * 0.04;

    // Soft bevel near upper edges
    const nx = Math.abs(x) / Math.max(0.001, hw * taperX);
    const nz = Math.abs(z) / Math.max(0.001, hd * taperZ);
    const corner = Math.max(0, nx * nx + nz * nz - 1.15);
    y -= ty * ty * corner * height * 0.14;

    // Cylindrical finger dish scoop on top face (convex slightly only on very wide spacebar)
    if (ty > 0.85) {
      const dish = width > 0.5
        ? -Math.max(0, 1 - nx * nx * 0.7) * 0.007
        : Math.max(0, 1 - nx * nx * 0.85) * Math.max(0, 1 - nz * nz * 0.55) * 0.016;
      y -= dish;
    }

    pos.setXYZ(i, x, y + hh, z);
  }

  geo.computeVertexNormals();
  return track(geo, reg);
}

/** Side-profile extruded wedge chassis for the chunky 1980s keyboard. */
export function createKeyboardWedgeGeometry(
  width: number,
  depth: number,
  frontH: number,
  backH: number,
  reg: DisposableRegistry,
): THREE.ExtrudeGeometry {
  const hd = depth * 0.5;
  const s = new THREE.Shape();
  // Profile in XY (X = -Z->+Z depth, Y = height), later rotated -90° around Y
  s.moveTo(-hd + 0.05, 0);
  s.lineTo(hd - 0.06, 0);
  s.quadraticCurveTo(hd, 0, hd, 0.06);
  s.lineTo(hd, frontH - 0.06);
  s.quadraticCurveTo(hd, frontH, hd - 0.08, frontH + 0.015);
  // Subtle front wrist lip step
  s.lineTo(hd - 0.2, frontH + 0.03);
  // Sloped main deck up to stepped rear rim
  s.lineTo(-hd + 0.14, backH);
  s.quadraticCurveTo(-hd, backH + 0.01, -hd, backH - 0.08);
  s.lineTo(-hd, 0.06);
  s.quadraticCurveTo(-hd, 0, -hd + 0.05, 0);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 10,
  });
  // Center extrusion along X, mapping shape X -> world Z
  geo.rotateY(-Math.PI * 0.5);
  geo.translate(width * 0.5, 0, 0);
  geo.computeVertexNormals();
  return track(geo, reg);
}

/** Helical coiled retro terminal cable connecting keyboard left-rear to drive base rear-left. */
export function createCoiledCordGeometry(reg: DisposableRegistry): THREE.TubeGeometry {
  const points: THREE.Vector3[] = [];
  const totalSamples = 420;
  const coilRadius = 0.056;
  const coilTurns = 19;

  // Centerline sweeping cleanly from keyboard left-rear grommet out left, curling back into base rear-left
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.60, 0.13, 1.32),
    new THREE.Vector3(-1.90, 0.095, 1.16),
    new THREE.Vector3(-2.08, 0.062, 0.68),
    new THREE.Vector3(-2.12, 0.062, 0.02),
    new THREE.Vector3(-1.96, 0.062, -0.82),
    new THREE.Vector3(-1.58, 0.12, -1.34),
    new THREE.Vector3(-1.12, 0.28, -1.44),
  ]);

  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= totalSamples; i++) {
    const t = i / totalSamples;
    const basePt = spine.getPointAt(t);
    const tangent = spine.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const localUp = new THREE.Vector3().crossVectors(right, tangent).normalize();

    // Smoothly ramp coil amplitude in/out leaving straight strain-relief tails at both ends
    const rampIn = THREE.MathUtils.smoothstep(t, 0.09, 0.18);
    const rampOut = 1 - THREE.MathUtils.smoothstep(t, 0.80, 0.89);
    const env = rampIn * rampOut;

    const angle = t * Math.PI * 2 * coilTurns;
    const offset = right
      .clone()
      .multiplyScalar(Math.cos(angle) * coilRadius * env)
      .addScaledVector(localUp, Math.sin(angle) * coilRadius * env);

    const p = basePt.add(offset);
    // Keep coils resting softly on desk plane (y >= 0.018)
    p.y = Math.max(0.018, p.y);
    points.push(p);
  }

  const coiledCurve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(coiledCurve, 360, 0.019, 8, false);
  return track(geo, reg);
}

/** Thin curved cable connecting the retro mouse gracefully around the floppy stack to the drive base. */
export function createMouseCordGeometry(reg: DisposableRegistry): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.68, 0.052, 1.21),
    new THREE.Vector3(1.94, 0.025, 1.12),
    new THREE.Vector3(2.48, 0.018, 0.88),
    new THREE.Vector3(2.58, 0.018, 0.34),
    new THREE.Vector3(2.38, 0.020, -0.46),
    new THREE.Vector3(1.62, 0.14, -1.36),
    new THREE.Vector3(0.86, 0.28, -1.44),
  ]);
  const geo = new THREE.TubeGeometry(curve, 72, 0.013, 7, false);
  return track(geo, reg);
}

/** Sculpted chunky 1980s ergonomic mouse dome geometry. */
export function createMouseShellGeometry(reg: DisposableRegistry): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(0.46, 0.21, 0.72, 16, 8, 22);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.23; // -1..1
    const nz = z / 0.36; // -1 (front/-z) .. +1 (rear/+z)
    const ty = (y + 0.105) / 0.21; // 0 base .. 1 top

    // Taper front gently and round back palm nicely
    const widthScale = 1 - Math.pow(Math.max(0, Math.abs(nz) - 0.35) / 0.65, 2) * 0.26;
    const rearRound = nz > 0 ? 1 - Math.pow(nz, 3) * 0.18 : 1 - Math.pow(-nz, 3) * 0.08;
    x *= widthScale * rearRound;

    // Gentle side bevel inward near top
    x *= 1 - Math.pow(ty, 2.2) * 0.12;

    // Ergonomic palm arch: lower near front buttons (-z), taller hump toward back (+z)
    const palmCurve = 0.62 + 0.42 * Math.sin(((nz + 1) * 0.5) * Math.PI * 0.88 + 0.15);
    const domeAcross = Math.max(0, 1 - nx * nx * 0.28);
    if (ty > 0.1) {
      const targetH = 0.21 * palmCurve * (0.72 + 0.28 * domeAcross);
      y = -0.105 + ty * targetH;
      // Soft front nose slope
      if (nz < -0.25) {
        y -= Math.pow((-nz - 0.25) / 0.75, 2) * ty * 0.055;
      }
      // Subtle round-over along perimeter edge
      const rim = Math.max(0, Math.abs(nx) - 0.72) * 0.18 + Math.max(0, Math.abs(nz) - 0.76) * 0.22;
      y -= ty * ty * rim;
    }

    pos.setXYZ(i, x, y + 0.105, z);
  }
  geo.computeVertexNormals();
  return track(geo, reg);
}

/** Authentic lathe-turned CRT glass tube funnel + electron gun neck (revealed in source mode!). */
export function createCrtTubeGeometry(reg: DisposableRegistry): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -1.48),
    new THREE.Vector2(0.14, -1.48),
    new THREE.Vector2(0.14, -1.04),
    new THREE.Vector2(0.19, -0.84),
    new THREE.Vector2(0.32, -0.64),
    new THREE.Vector2(0.62, -0.32),
    new THREE.Vector2(0.76, -0.10),
    new THREE.Vector2(0.78, 0.0),
    new THREE.Vector2(0.72, 0.06),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  // Rotate so axis points along +Z (funnel front) to -Z (electron gun neck)
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return track(geo, reg);
}

/** Beveled 3.5" floppy disk body shape with the iconic chamfered corner. */
export function createFloppyBodyGeometry(reg: DisposableRegistry): THREE.ExtrudeGeometry {
  const s = 0.78;
  const hs = s * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hs + 0.025, -hs);
  shape.lineTo(hs - 0.025, -hs);
  shape.quadraticCurveTo(hs, -hs, hs, -hs + 0.025);
  // Top-right cut corner
  shape.lineTo(hs, hs - 0.095);
  shape.lineTo(hs - 0.095, hs);
  shape.lineTo(-hs + 0.025, hs);
  shape.quadraticCurveTo(-hs, hs, -hs, hs - 0.025);
  shape.lineTo(-hs, -hs + 0.025);
  shape.quadraticCurveTo(-hs, -hs, -hs + 0.025, -hs);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, 0.008, 0);
  geo.computeVertexNormals();
  return track(geo, reg);
}

/** Attaches crisp CAD engineering edge wireframes onto a mesh for source/explode mode. */
export function attachWireframe(
  mesh: THREE.Mesh,
  reg: DisposableRegistry,
  color = 0x5df7b8,
  thresholdAngle = 22,
): THREE.LineBasicMaterial {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  reg.geometries.add(edges);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  reg.materials.add(mat);
  const lines = new THREE.LineSegments(edges, mat);
  lines.name = 'cad-wireframe';
  lines.raycast = () => {};
  lines.renderOrder = 10;
  lines.visible = false;
  mesh.add(lines);
  return mat;
}
