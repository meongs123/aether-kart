// 4-physicsDrift.js — arcade kart physics + 3-tier drift boost. Pure logic, no THREE/DOM.
// Drift: hold drift while steering through a corner -> charge builds 0..2.2s.
// Tiers: SPARK <0.7s (blue), FLAME <1.5s (orange), OVERDRIVE >=1.5s (gold).
// Releasing drift fires a turbo boost: 0.8s / 1.4s / 2.2s. Speed lines show while boosting.
export const DRIFT_TIERS = [
  { name: 'SPARK',     min: 0,    boostTime: 0.8, boostKmh: 18, color: '#3fb8ff' },
  { name: 'FLAME',     min: 0.7,  boostTime: 1.4, boostKmh: 30, color: '#ff8a2a' },
  { name: 'OVERDRIVE', min: 1.5,  boostTime: 2.2, boostKmh: 46, color: '#ffd23b' },
];
export function driftTier(charge) {
  if (charge >= 1.5) return DRIFT_TIERS[2];
  if (charge >= 0.7) return DRIFT_TIERS[1];
  return DRIFT_TIERS[0];
}
export function createKartState(charStats) {
  return {
    s: 0, lateral: 0, speed: 0, // speed in m/s; display km/h = speed*3.6
    lap: 1, progress: 0, finished: false, finishTime: 0,
    driftHeld: false, driftCharge: 0, driftDir: 0, driftYaw: 0,
    boostTime: 0, boostKmh: 0, offTrack: false, spinTime: 0, shieldTime: 0,
    fruit: 0, juiced: false, item: null, itemUsed: 0,
    topSpeed: (132 + charStats.speed * 3.4) / 3.6,
    accel: 26 + charStats.accel * 2.6,
    grip: 0.55 + charStats.drift * 0.045,
    steer: 0, throttle: 1,
  };
}
export const KMH = 3.6;
export function kmh(state) { return Math.round(state.speed * KMH); }

// One fixed step. input: {steer:-1..1, throttle:0..1, brake, drift, useItem}
// arc: buildTrackArc result (only .length is needed here).
export function stepKart(state, input, dt, arcLength) {
  if (state.finished) { state.speed = Math.max(0, state.speed - 20 * dt); state.s += state.speed * dt; return state; }
  if (state.spinTime > 0) {
    state.spinTime -= dt; state.speed = Math.max(0, state.speed - 30 * dt);
    state.s += state.speed * dt; return state;
  }
  const top = state.topSpeed * (state.juiced ? 1.08 : 1) + (state.boostTime > 0 ? state.boostKmh / KMH : 0);
  if (input.throttle > 0) state.speed += state.accel * input.throttle * dt;
  if (input.brake) state.speed -= 34 * dt;
  state.speed -= state.speed * 0.12 * dt; // drag
  if (state.offTrack) state.speed -= 14 * dt;
  state.speed = Math.max(0, Math.min(top, state.speed));
  if (state.boostTime > 0) state.boostTime -= dt;

  // Steering: lateral velocity grows with speed; drift locks a slide angle.
  const steerAuthority = 9 * (0.35 + 0.65 * Math.min(1, state.speed / 18));
  state.steer = input.steer;
  if (input.drift && Math.abs(input.steer) > 0.2 && state.speed > 6) {
    if (!state.driftHeld) { state.driftHeld = true; state.driftCharge = 0; state.driftDir = Math.sign(input.steer); }
    state.driftCharge += dt;
    state.driftYaw = state.driftDir * Math.min(0.55, 0.25 + state.driftCharge * 0.2);
    state.lateral += input.steer * steerAuthority * 0.9 * dt;
    state.speed -= 1.5 * dt; // drift scrubs a little speed, boost pays it back
  } else {
    if (state.driftHeld) {
      const tier = driftTier(state.driftCharge);
      state.boostTime = tier.boostTime; state.boostKmh = tier.boostKmh;
      state.driftHeld = false; state.driftCharge = 0; state.driftYaw = 0;
    }
    state.lateral += input.steer * steerAuthority * state.grip * dt;
    state.driftYaw *= Math.max(0, 1 - 8 * dt);
  }
  state.lateral = Math.max(-6.2, Math.min(6.2, state.lateral));
  state.offTrack = Math.abs(state.lateral) > 5.2;
  const prevS = state.s;
  state.s += state.speed * dt;
  if (state.s >= arcLength) {
    state.s -= arcLength;
    state.lap += 1;
    if (state.lap > 3) { state.lap = 4; state.finished = true; } // lap 4 = finished; progress = 3 laps + s, so a finisher stays ahead
  }
  state.progress = (state.lap - 1) * arcLength + state.s;
  return state;
}
export function applyTurboPepper(state) { state.boostTime = 1.6; state.boostKmh = 34; }
export function applySpinOut(state) { if (state.shieldTime <= 0) { state.spinTime = 1.1; state.speed *= 0.35; } }
export function applyShockwave(state) { if (state.shieldTime <= 0) { state.speed *= 0.55; state.boostTime = 0; } }
