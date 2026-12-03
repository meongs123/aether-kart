// probe_drift.mjs — drift 3-tier: hold drift through a corner, release, measure boost.
// PASS: each tier reached, boost time matches its tier, speed rises on release.
import { createKartState, stepKart, driftTier, kmh } from '../game/src/4-physicsDrift.js';
import { buildTrackArc, TRACKS } from '../game/src/1-trackData.js';
import { characterById } from '../game/src/2-characters.js';

const arc = buildTrackArc(TRACKS[0]);
let pass = 0, fail = 0;
function check(name, cond, detail) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  cond ? pass++ : fail++;
}
for (const [hold, wantTier, wantBoost] of [[0.4, 'SPARK', 0.8], [1.0, 'FLAME', 1.4], [1.8, 'OVERDRIVE', 2.2]]) {
  const st = createKartState(characterById('elf'));
  st.speed = 22;
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(hold * 60); i++) stepKart(st, { steer: 1, throttle: 1, brake: false, drift: true }, dt, arc.length);
  const tier = driftTier(st.driftCharge);
  check(`tier ${wantTier} at ${hold}s hold`, tier.name === wantTier, `charge=${st.driftCharge.toFixed(2)}s tier=${tier.name}`);
  const before = kmh(st);
  stepKart(st, { steer: 0, throttle: 1, brake: false, drift: false }, dt, arc.length);
  check(`${wantTier} boost time ${wantBoost}s`, Math.abs(st.boostTime - wantBoost) < 0.05, `boostTime=${st.boostTime.toFixed(2)}s`);
  for (let i = 0; i < 30; i++) stepKart(st, { steer: 0, throttle: 1, brake: false, drift: false }, dt, arc.length);
  check(`${wantTier} speed rises on release`, kmh(st) > before, `${before} -> ${kmh(st)} km/h`);
}
// No drift without steering input.
const st2 = createKartState(characterById('elf')); st2.speed = 22;
for (let i = 0; i < 60; i++) stepKart(st2, { steer: 0, throttle: 1, brake: false, drift: true }, 1 / 60, arc.length);
check('no drift charge without steering', st2.driftCharge === 0, `charge=${st2.driftCharge}`);
console.log(`probe_drift: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
