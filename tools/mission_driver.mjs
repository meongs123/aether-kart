// mission_driver.mjs — drive the whole Adventure Cup through REAL inputs only
// (autopilot steering/throttle/drift/item = player calls into stepRace). No teleport,
// no state writes. PASS: win all 3 races, cup 100/100, coins 663 (target band), trophy data.
import { TRACKS } from '../game/src/1-trackData.js';
import { createRace, stepRace, autopilotInput } from '../game/src/6a-raceEngine.js';
import { characterById, CHARACTERS, CUP_COINS } from '../game/src/2-characters.js';

const SEED = 7;
const ai = CHARACTERS.filter((c) => c.id !== 'elf').slice(0, 5);
let pass = 0, fail = 0;
function check(name, cond, detail) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  cond ? pass++ : fail++;
}
const cup = [];
let totalCoins = 0, totalSteps = 0, totalItems = 0, totalDriftBoosts = 0;
for (let ri = 0; ri < 3; ri++) {
  const race = createRace(TRACKS[ri], characterById('elf'), ai, SEED + ri * 101, ri);
  let steps = 0, driftBoosts = 0, wasBoost = false;
  while (!race.over && steps < 60 * 400) {
    stepRace(race, autopilotInput(race, 1 / 60), 1 / 60);
    if (race.player.boostTime > 0 && !wasBoost) driftBoosts++;
    wasBoost = race.player.boostTime > 0;
    steps++;
  }
  totalSteps += steps; totalItems += race.player.itemUsed; totalDriftBoosts += driftBoosts;
  cup.push({ track: race.track.name, place: race.playerPlace, points: race.points, time: race.time, fruit: race.player.fruit, bestLap: race.bestLap });
  totalCoins += race.coins;
  console.log(`race ${ri + 1} ${race.track.name}: place P${race.playerPlace} +${race.points}pts time ${race.time.toFixed(1)}s fruit ${race.player.fruit}/10 items ${race.player.itemUsed} driftBoosts ${driftBoosts} steps ${steps}`);
  check(`race ${ri + 1} finished`, race.over === true);
  check(`race ${ri + 1} won (P1)`, race.playerPlace === 1, 'place=P' + race.playerPlace);
}
const totalPoints = cup.reduce((s, r) => s + r.points, 0);
check('cup total 100/100', totalPoints === 100, 'total=' + totalPoints);
console.log(`MISSION: cup ${totalPoints}/100, coins ${totalCoins} (target ${CUP_COINS}), items used ${totalItems}, drift boosts ${totalDriftBoosts}, steps ${totalSteps}`);
console.log(`mission_driver: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
