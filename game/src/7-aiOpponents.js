// 7-aiOpponents.js — the 5 AI rivals: follow the racing line, keep the pack close,
// use items, drift through corners. Pure logic; the engine owns their kart states.
import { createKartState, stepKart, driftTier } from './4-physicsDrift.js';
import { rollItem, fireItem } from './5-items.js';

export function createAiRacers(characters, rng, arcLength) {
  return characters.map((c, i) => {
    const st = createKartState(c);
    st.s = -8 - i * 6; // staggered grid behind the line
    st.lateral = [-3.5, 3.5, -1.5, 1.5, 0][i];
    st.name = c.name; st.charId = c.id; st.charDef = c; st.isAi = true;
    st.aiSkill = 0.88 + rng() * 0.08; // near-player pace, pack stays close; player can win with fruit + drift
    st.aiPhase = rng() * Math.PI * 2;
    st.aiItemTimer = 6 + rng() * 8;
    return st;
  });
}

// One AI step: steer toward a weaving racing line, brake for corners, drift on hairpins.
export function stepAiRacer(st, dt, arc, raceTime, rng, onEvent) {
  const frac = ((st.s % arc.length) + arc.length) % arc.length / arc.length;
  // Corner ahead? The track bends hardest near fractions 0.15, 0.45, 0.75 — brake + drift there.
  const nearCorner = [0.15, 0.45, 0.75].some((f) => Math.abs(frac - f) < 0.06);
  const targetLateral = Math.sin(st.s * 0.02 + st.aiPhase) * 2.4;
  const steer = Math.max(-1, Math.min(1, (targetLateral - st.lateral) * 0.5));
  const throttle = nearCorner ? 0.55 : 0.95;
  const input = { steer, throttle, brake: nearCorner && st.speed > 20, drift: nearCorner && Math.abs(steer) > 0.3 };
  // Rubber-band, capped: never faster than 97% of the player's pace band.
  const capped = Math.min(0.97, st.aiSkill);
  const savedTop = st.topSpeed; st.topSpeed = savedTop * capped;
  stepKart(st, input, dt, arc.length);
  st.topSpeed = savedTop;
  if (st.driftHeld && st.driftCharge > 1.2 && Math.abs(steer) < 0.2) {
    // releasing a drift fires the boost inside stepKart on the next non-drift step
  }
  // AI picks up crates and fires items on a timer.
  st.aiItemTimer -= dt;
  if (st.aiItemTimer <= 0 && !st.item) { st.item = rollItem(rng, st.juiced); st.aiItemTimer = 7 + rng() * 9; }
  if (st.item && st.aiItemTimer < -1) {
    const ev = fireItem(st.item, { owner: st, racers: [], rng });
    st.item = null; st.aiItemTimer = 7 + rng() * 9;
    if (onEvent && ev) onEvent(ev, st);
  }
  return st;
}

export function sortByProgress(racers) {
  return [...racers].sort((a, b) => b.progress - a.progress);
}
export function placeOf(racer, racers) {
  return sortByProgress(racers).indexOf(racer) + 1;
}
