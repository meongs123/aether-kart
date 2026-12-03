// 6b-cameraController.js — MULTI-CAMERA CONTROLLER: 5 viewpoints, smooth lerp
// transitions, active-camera badge for the HUD. Pure math + THREE camera writes.
// (1) CHASE CAM — default, behind/above the kart, FOV widens on Turbo Boost, shakes on explosions.
// (2) FIRST-PERSON — cockpit/hood view, visual steering wheel turns with the kart.
// (3) AERIAL VIEW — bird's-eye 75 deg, whole corner, every racer, item spread.
// (4) DRIFT ACTION — cinematic low angle, swings sideways while drifting, sparks in frame.
// (5) LOOK-BACK — hold V / right-click: instant rear mirror, watch chasers, drop Slime Trap.
export const CAMERA_MODES = [
  { id: 'chase',  name: 'CHASE CAM',    key: '1', desc: 'Behind and above your kart' },
  { id: 'first',  name: 'FIRST-PERSON', key: '2', desc: 'Cockpit / hood view' },
  { id: 'aerial', name: 'AERIAL VIEW',  key: '3', desc: "Bird's-eye 75 deg — whole corner" },
  { id: 'drift',  name: 'DRIFT ACTION', key: '4', desc: 'Cinematic low angle, drift swing' },
  { id: 'lookback', name: 'LOOK-BACK', key: '5', desc: 'Hold V — rear mirror' },
];
export function createCameraController() {
  return {
    mode: 'chase', prevMode: 'chase', blend: 1, // blend 1 = fully settled
    shake: 0, fov: 62, wheelAngle: 0,
    pos: { x: 0, y: 8, z: -12 }, look: { x: 0, y: 1, z: 0 },
  };
}
export function setCameraMode(ctrl, modeId) {
  if (!CAMERA_MODES.some((m) => m.id === modeId) || ctrl.mode === modeId) return ctrl;
  ctrl.prevMode = ctrl.mode; ctrl.mode = modeId; ctrl.blend = 0;
  return ctrl;
}
export function cycleCameraMode(ctrl) {
  const i = CAMERA_MODES.findIndex((m) => m.id === ctrl.mode);
  return setCameraMode(ctrl, CAMERA_MODES[(i + 1) % 4].id); // cycle the 4 main modes; look-back is hold-only
}
export function cameraModeName(ctrl) {
  return CAMERA_MODES.find((m) => m.id === ctrl.mode).name;
}
function lerp(a, b, t) { return a + (b - a) * t; }
function lerp3(a, b, t) { return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) }; }

// Desired camera pose for a mode, from the kart pose {x,z,y,bank,heading,tx,tz,nx,nz,speed,driftYaw,boostTime}.
// Camera heights ride on the track elevation (pose.y), so a cresting road
// never swallows the chase cam (v3: elevation added to the track).
export function desiredPose(mode, pose, dt) {
  const back = 9, up = 3.9;
  const ey = pose.y || 0;
  const bx = pose.x - pose.tx * back, bz = pose.z - pose.tz * back;
  const lx = pose.x + pose.tx * 14, lz = pose.z + pose.tz * 14;
  switch (mode) {
    case 'first':
      return { pos: { x: pose.x + pose.tx * 0.4, y: ey + 1.7, z: pose.z + pose.tz * 0.4 }, look: { x: lx, y: ey + 1.4, z: lz }, fov: 68 };
    case 'aerial': // true 75 deg: vertical 52 over horizontal 14 (4 back + 10 ahead)
      return { pos: { x: pose.x - pose.tx * 4, y: ey + 52, z: pose.z - pose.tz * 4 }, look: { x: pose.x + pose.tx * 10, y: ey, z: pose.z + pose.tz * 10 }, fov: 55 };
    case 'drift': {
      const side = pose.driftYaw !== 0 ? Math.sign(pose.driftYaw) : 1;
      return {
        pos: { x: pose.x - pose.tx * 7 + pose.nx * side * 5, y: ey + 2.1, z: pose.z - pose.tz * 7 + pose.nz * side * 5 },
        look: { x: pose.x + pose.tx * 8, y: ey + 1.1, z: pose.z + pose.tz * 8 }, fov: 70,
      };
    }
    case 'lookback':
      return { pos: { x: pose.x + pose.tx * 6.5, y: ey + 3.4, z: pose.z + pose.tz * 6.5 }, look: { x: pose.x - pose.tx * 16, y: ey + 1.2, z: pose.z - pose.tz * 16 }, fov: 62 };
    case 'chase':
    default:
      return { pos: { x: bx, y: ey + up, z: bz }, look: { x: lx, y: ey + 1.2, z: lz }, fov: pose.boostTime > 0 ? 76 : 62 };
  }
}
// Apply to a THREE camera; returns the active mode name for the HUD badge.
export function updateCamera(ctrl, camera, pose, dt, lookBackHeld) {
  const active = lookBackHeld ? 'lookback' : ctrl.mode;
  if (lookBackHeld && ctrl.mode !== 'lookback') ctrl.prevMode = ctrl.mode;
  const want = desiredPose(active, pose, dt);
  ctrl.blend = Math.min(1, ctrl.blend + dt * 2.4); // ~0.4s smooth transition
  const t = ctrl.blend * ctrl.blend * (3 - 2 * ctrl.blend); // smoothstep
  ctrl.pos = lerp3(ctrl.pos, want.pos, Math.min(1, t * 0.55 + 0.12));
  ctrl.look = lerp3(ctrl.look, want.look, Math.min(1, t * 0.55 + 0.12));
  if (ctrl.shake > 0) {
    ctrl.shake = Math.max(0, ctrl.shake - dt * 2.2);
    ctrl.shakeT = (ctrl.shakeT || 0) + dt * 31; // deterministic jitter (no Math.random: screenshots stay byte-identical)
    ctrl.pos.x += Math.sin(ctrl.shakeT * 1.7) * ctrl.shake * 0.45;
    ctrl.pos.y += Math.cos(ctrl.shakeT * 2.3) * ctrl.shake * 0.3;
  }
  camera.position.set(ctrl.pos.x, ctrl.pos.y, ctrl.pos.z);
  camera.lookAt(ctrl.look.x, ctrl.look.y, ctrl.look.z);
  const targetFov = want.fov;
  ctrl.fov = lerp(ctrl.fov, targetFov, Math.min(1, dt * 5));
  if (Math.abs(camera.fov - ctrl.fov) > 0.05) { camera.fov = ctrl.fov; camera.updateProjectionMatrix(); }
  ctrl.wheelAngle = lerp(ctrl.wheelAngle, pose.driftYaw * 1.4 + (pose.steer || 0) * 0.5, Math.min(1, dt * 8));
  return active;
}
export function triggerCameraShake(ctrl, amount) { ctrl.shake = Math.max(ctrl.shake, amount); }
