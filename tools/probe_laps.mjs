// probe_laps.mjs — lap counter: 3 laps, finish at lap 3, results + points + coins.
// PASS: lap increments on crossing the line, race ends after lap 3, place/points/coins set.
import { createRace, stepRace, autopilotInput } from '../game/src/6a-raceEngine.js';
import { characterById, CHARACTERS } from '../game/src/2-characters.js';
import { TRACKS } from '../game/src/1-trackData.js';

let pass = 0, fail = 0;
function check(name, cond, detail) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  cond ? pass++ : fail++;
}
const race = createRace(TRACKS[0], characterById('elf'), CHARACTERS.filter((c) => c.id !== 'elf').slice(0, 5), 7, 0);
check('starts LAP 1/3', race.player.lap === 1, 'lap=' + race.player.lap);
check('countdown gates the start', race.started === false && race.countdown > 0, 'countdown=' + race.countdown.toFixed(1));
let steps = 0, sawLap2 = false, sawLap3 = false;
while (!race.over && steps < 60 * 400) {
  stepRace(race, autopilotInput(race, 1 / 60), 1 / 60); steps++;
  if (race.player.lap === 2) sawLap2 = true;
  if (race.player.lap === 3) sawLap3 = true;
}
check('lap 2 reached', sawLap2);
check('lap 3 (final lap) reached', sawLap3);
check('race ends after lap 3', race.over === true, `over=${race.over} steps=${steps} time=${race.time.toFixed(1)}s`);
check('finish place recorded', race.playerPlace >= 1 && race.playerPlace <= 6, 'place=P' + race.playerPlace);
check('results list 6 racers', (race.results || []).length === 6, 'n=' + (race.results || []).length);
check('cup points awarded', race.points > 0, 'points=+' + race.points);
check('coins awarded', race.coins > 0, 'coins=' + race.coins);
check('best lap recorded', race.bestLap > 0, 'bestLap=' + race.bestLap.toFixed(2) + 's');
check('3 lap times recorded', race.lapTimes.length === 3, 'n=' + race.lapTimes.length);
console.log(`probe_laps: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
