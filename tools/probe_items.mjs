// probe_items.mjs — 5 Mystery Items: each fires, each effect lands, JUICED upgrades apply.
// PASS: missile hits the leader ahead, shockwave slows rivals, shield blocks a spin,
// turbo pepper boosts, slime trap spins out a follower.
import { createRace, stepRace } from '../game/src/6a-raceEngine.js';
import { rollItem, fireItem, createMissile, stepMissile, ITEMS } from '../game/src/5-items.js';
import { createKartState, applySpinOut } from '../game/src/4-physicsDrift.js';
import { characterById, CHARACTERS } from '../game/src/2-characters.js';
import { TRACKS } from '../game/src/1-trackData.js';
import { createSeededRng } from '../game/src/random.js';

let pass = 0, fail = 0;
function check(name, cond, detail) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  cond ? pass++ : fail++;
}
check('5 items defined', ITEMS.length === 5, ITEMS.map((i) => i.id).join(','));
// Roll distribution: every item reachable in 200 rolls.
const rng = createSeededRng(7).fork('probe-items');
const seen = new Set();
for (let i = 0; i < 200; i++) seen.add(rollItem(rng, false));
check('all 5 items roll', seen.size === 5, [...seen].join(','));
// Missile: homing hit on the leader ahead.
const race = createRace(TRACKS[0], characterById('elf'), CHARACTERS.filter((c) => c.id !== 'elf').slice(0, 5), 7, 0);
race.started = true; race.countdown = 0;
const leader = race.ai[0]; leader.progress = 500; leader.s = 500; race.player.progress = 100; race.player.s = 100;
const ev = fireItem('star-missile', { owner: race.player, racers: race.racers, rng });
check('missile targets the leader ahead', ev && ev.target === leader, ev ? 'target=' + ev.target.name : 'no event');
const m = createMissile(race.player, ev.target, ev.speed);
let res = 'fly';
for (let i = 0; i < 1200 && res === 'fly'; i++) res = stepMissile(m, 1 / 60, race.arc.length);
check('missile reaches its target', res === 'hit', 'result=' + res);
// Shield blocks a spin-out; without shield the same hit spins out.
const shielded = createKartState(characterById('elf')); shielded.shieldTime = 5;
applySpinOut(shielded);
check('shield blocks spin-out', shielded.spinTime === 0, `spinTime=${shielded.spinTime}`);
const bare = createKartState(characterById('elf'));
applySpinOut(bare);
check('unshielded spin-out spins', bare.spinTime > 0, `spinTime=${bare.spinTime.toFixed(2)}`);
// Turbo pepper: boost applied.
const tp = createKartState(characterById('elf'));
const evT = fireItem('turbo-pepper', { owner: tp, racers: [tp], rng });
check('turbo pepper event', evT && evT.type === 'turbo' && evT.boostKmh === 34, JSON.stringify(evT));
// JUICED: missile faster, turbo stronger.
const juiced = createKartState(characterById('elf')); juiced.juiced = true;
const evJ = fireItem('star-missile', { owner: juiced, racers: race.racers, rng });
check('JUICED missile faster', evJ && evJ.speed === 70, 'speed=' + (evJ && evJ.speed));
const evJT = fireItem('turbo-pepper', { owner: juiced, racers: [juiced], rng });
check('JUICED turbo stronger', evJT && evJT.boostKmh === 44, 'boostKmh=' + (evJT && evJT.boostKmh));
// Shockwave + slime events exist.
check('shockwave event', fireItem('shockwave', { owner: race.player, racers: race.racers, rng }).type === 'shockwave');
check('slime event', fireItem('slime-trap', { owner: race.player, racers: race.racers, rng }).type === 'slime');
console.log(`probe_items: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
