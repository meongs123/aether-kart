// probe_modes.mjs — 2 modes: Adventure Trophy Cup (3 tracks, +50/+30/+20 = 100) and
// 2P Local Split-Screen Versus (two independent races, P1 + P2). 12 characters all differ.
// PASS: cup advances 3 races and totals 100 on 3 wins; versus has 2 live races; stats differ.
import { createGameState, startAdventureRace, startVersusRace, advanceCup, cupTotalPoints } from '../game/src/9-modes.js';
import { createRace, stepRace, autopilotInput } from '../game/src/6a-raceEngine.js';
import { characterById, CHARACTERS, racePoints, CUP_POINTS } from '../game/src/2-characters.js';
import { TRACKS } from '../game/src/1-trackData.js';

let pass = 0, fail = 0;
function check(name, cond, detail) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  cond ? pass++ : fail++;
}
check('12 characters', CHARACTERS.length === 12, CHARACTERS.map((c) => c.id).join(','));
const statKeys = new Set(CHARACTERS.map((c) => `${c.speed}/${c.accel}/${c.drift}`));
check('all 12 stat triples differ', statKeys.size === 12, 'unique=' + statKeys.size);
check('cup points table +50/+30/+20', CUP_POINTS.join(',') === '50,30,20', CUP_POINTS.join(','));
check('racePoints win race1 = 50', racePoints(0, 1) === 50, 'got ' + racePoints(0, 1));
check('racePoints win race2 = 30', racePoints(1, 1) === 30, 'got ' + racePoints(1, 1));
check('racePoints win race3 = 20', racePoints(2, 1) === 20, 'got ' + racePoints(2, 1));
// Adventure cup: 3 races, 3 tracks in order.
const gs = createGameState(7);
const ai = CHARACTERS.filter((c) => c.id !== 'elf').slice(0, 5);
for (let ri = 0; ri < 3; ri++) {
  const race = startAdventureRace(gs, characterById('elf'), ai);
  check(`cup race ${ri + 1} is ${TRACKS[ri].name}`, race.track.id === TRACKS[ri].id, race.track.name);
  gs.race.playerPlace = 1; gs.race.points = racePoints(ri, 1); gs.race.coins = 200;
  const next = advanceCup(gs);
  check(`cup race ${ri + 1} advance -> ${ri < 2 ? 'next' : 'trophy'}`, next === (ri < 2 ? 'next' : 'trophy'), next);
}
check('cup total 100/100 on 3 wins', cupTotalPoints(gs) === 100, 'total=' + cupTotalPoints(gs));
check('cup ends on trophy screen', gs.screen === 'trophy', gs.screen);
// Versus: two independent race instances.
const vs = createGameState(7);
startVersusRace(vs, characterById('elf'), characterById('demon'), ai);
check('versus has race + versusRace', !!vs.race && !!vs.versusRace, '');
let steps = 0;
while (steps < 600) { stepRace(vs.race, autopilotInput(vs.race, 1 / 60), 1 / 60); stepRace(vs.versusRace, autopilotInput(vs.versusRace, 1 / 60), 1 / 60); steps++; }
check('versus P1 advances', vs.race.player.progress > 0, 'progress=' + vs.race.player.progress.toFixed(0));
check('versus P2 advances independently', vs.versusRace.player.progress > 0, 'progress=' + vs.versusRace.player.progress.toFixed(0));
check('versus P2 is the Demon', vs.versusRace.player.name === 'DEMON', vs.versusRace.player.name);
console.log(`probe_modes: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
