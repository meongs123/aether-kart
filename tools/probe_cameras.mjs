// probe_cameras.mjs — 5-camera controller: all 5 modes exist, cycling works, transitions
// are smooth (blend 0->1), FOV widens on turbo, look-back is hold-only (not in the cycle).
// PASS: 5 modes, cycle visits 4 main modes, blend settles, FOV 62 -> 76 on boost.
import { CAMERA_MODES, createCameraController, setCameraMode, cycleCameraMode, cameraModeName, desiredPose, updateCamera, triggerCameraShake } from '../game/src/6b-cameraController.js';

let pass = 0, fail = 0;
function check(name, cond, detail) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  cond ? pass++ : fail++;
}
check('5 camera modes', CAMERA_MODES.length === 5, CAMERA_MODES.map((m) => m.id).join(','));
check('mode ids', CAMERA_MODES.map((m) => m.id).join(',') === 'chase,first,aerial,drift,lookback', '');
const ctrl = createCameraController();
check('default is CHASE CAM', cameraModeName(ctrl) === 'CHASE CAM', cameraModeName(ctrl));
const seen = [ctrl.mode];
for (let i = 0; i < 3; i++) { cycleCameraMode(ctrl); seen.push(ctrl.mode); }
check('C cycles chase->first->aerial->drift', seen.join(',') === 'chase,first,aerial,drift', seen.join(','));
cycleCameraMode(ctrl);
check('C wraps drift->chase (look-back is hold-only)', ctrl.mode === 'chase', ctrl.mode);
setCameraMode(ctrl, 'aerial');
check('setCameraMode jumps to aerial', ctrl.mode === 'aerial' && ctrl.blend === 0, 'blend=' + ctrl.blend);
// Smooth transition: blend rises 0 -> 1, camera position moves gradually.
const fakeCam = { position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, lookAt() {}, fov: 62, updateProjectionMatrix() {} };
const pose = { x: 0, z: 0, heading: 0, tx: 0, tz: 1, nx: -1, nz: 0, speed: 20, driftYaw: 0, boostTime: 0, steer: 0 };
const p0 = { ...ctrl.pos };
updateCamera(ctrl, fakeCam, pose, 1 / 60, false);
check('transition starts smooth (small first step)', Math.hypot(ctrl.pos.x - p0.x, ctrl.pos.z - p0.z) < 8, 'moved=' + Math.hypot(ctrl.pos.x - p0.x, ctrl.pos.z - p0.z).toFixed(2));
for (let i = 0; i < 120; i++) updateCamera(ctrl, fakeCam, pose, 1 / 60, false);
check('transition settles (blend = 1)', ctrl.blend === 1, 'blend=' + ctrl.blend);
// FOV widens on turbo.
const wantBoost = desiredPose('chase', { ...pose, boostTime: 1.5 }, 1 / 60);
const wantCalm = desiredPose('chase', { ...pose, boostTime: 0 }, 1 / 60);
check('FOV widens on Turbo Boost', wantBoost.fov === 76 && wantCalm.fov === 62, `boost=${wantBoost.fov} calm=${wantCalm.fov}`);
// First-person sits at the kart; aerial sits high; drift is low.
check('first-person is low (cockpit)', desiredPose('first', pose).pos.y < 2.5, 'y=' + desiredPose('first', pose).pos.y);
check('aerial is high (bird-eye)', desiredPose('aerial', pose).pos.y > 40, 'y=' + desiredPose('aerial', pose).pos.y);
check('drift action is low angle', desiredPose('drift', pose).pos.y < 3, 'y=' + desiredPose('drift', pose).pos.y);
// Look-back looks behind the kart.
const lb = desiredPose('lookback', pose);
check('look-back looks behind', lb.look.z < pose.z, 'look.z=' + lb.look.z.toFixed(1));
// Shake: deterministic (same inputs, same offsets) — no Math.random in the controller.
const c1 = createCameraController(); setCameraMode(c1, 'aerial'); triggerCameraShake(c1, 1);
const c2 = createCameraController(); setCameraMode(c2, 'aerial'); triggerCameraShake(c2, 1);
const a = [], b = [];
for (let i = 0; i < 10; i++) { updateCamera(c1, fakeCam, pose, 1 / 60, false); a.push(c1.pos.x.toFixed(4)); updateCamera(c2, fakeCam, pose, 1 / 60, false); b.push(c2.pos.x.toFixed(4)); }
check('camera shake is deterministic', a.join(',') === b.join(','), '');
console.log(`probe_cameras: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
