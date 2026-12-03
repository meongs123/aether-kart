// input.js — keyboard + mouse input. P1: WASD + Shift drift + Space item.
// P2 (versus): Arrows + Right-Shift drift + Enter item. C cycles camera, V hold = look-back.
// Held keys + one-shot action flags (taken once, so a press between frames is never lost).
export function createInput() {
  return {
    keys: new Set(),
    shiftLeft: false, shiftRight: false, // tracked via e.code: both shifts report e.key 'Shift'
    p1: { steer: 0, throttle: 0, brake: false, drift: false, useItem: false },
    p2: { steer: 0, throttle: 0, brake: false, drift: false, useItem: false },
    cameraCycle: false, lookBack: false, confirm: false, back: false, restart: false,
  };
}
export function bindInput(input, onCameraClick) {
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    if (e.key === 'c' || e.key === 'C') input.cameraCycle = true;
    if (e.key === 'v' || e.key === 'V') input.lookBack = true;
    if (e.key === 'Enter') { input.confirm = true; input.p2.useItem = true; } // P2 item: one-shot on keydown
    if (e.code === 'ShiftLeft') input.shiftLeft = true;
    if (e.code === 'ShiftRight') input.shiftRight = true;
    if (e.key === 'Escape') input.back = true;
    if (e.key === 'r' || e.key === 'R') input.restart = true;
    if (e.key === ' ') input.p1.useItem = true;
  };
  const up = (e) => {
    input.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    if (e.code === 'ShiftLeft') input.shiftLeft = false;
    if (e.code === 'ShiftRight') input.shiftRight = false;
    if (e.key === 'v' || e.key === 'V') input.lookBack = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => { input.keys.clear(); input.lookBack = false; input.shiftLeft = false; input.shiftRight = false; });
  window.addEventListener('contextmenu', (e) => { if (input.lookBack || true) e.preventDefault(); });
  window.addEventListener('mousedown', (e) => { if (e.button === 2) input.lookBack = true; });
  window.addEventListener('mouseup', (e) => { if (e.button === 2) input.lookBack = false; });
  const badge = document.getElementById('camBadge');
  if (badge && onCameraClick) badge.addEventListener('click', onCameraClick);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}
function held(input, ...names) { return names.some((n) => input.keys.has(n)); }
// Poll held keys into per-player control structs (call once per fixed step).
// P1 and P2 are fully independent: P1 = WASD + Left-Shift, P2 = Arrows + Right-Shift.
// Arrows must NEVER move P1, and WASD must NEVER move P2 (QC #1).
export function pollInput(input) {
  const k = input.keys;
  input.p1.steer = (held(input, 'a') ? -1 : 0) + (held(input, 'd') ? 1 : 0);
  input.p1.throttle = held(input, 'w') ? 1 : 0;
  input.p1.brake = held(input, 's');
  input.p1.drift = input.shiftLeft;
  input.p2.steer = (held(input, 'ArrowLeft') ? -1 : 0) + (held(input, 'ArrowRight') ? 1 : 0);
  input.p2.throttle = held(input, 'ArrowUp') ? 1 : 0;
  input.p2.brake = held(input, 'ArrowDown');
  input.p2.drift = input.shiftRight;
  return input;
}
export function takeActions(input) {
  const a = { cameraCycle: input.cameraCycle, confirm: input.confirm, back: input.back, restart: input.restart };
  input.cameraCycle = false; input.confirm = false; input.back = false; input.restart = false;
  return a;
}
export function takeItemUse(input, who) {
  const v = who === 'p2' ? input.p2.useItem : input.p1.useItem;
  if (who === 'p2') input.p2.useItem = false; else input.p1.useItem = false;
  return v;
}
