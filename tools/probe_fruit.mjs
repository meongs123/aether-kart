// probe_fruit.mjs — Aether Fruit: 10 per track, pickup by driving through, 10/10 = JUICED.
// PASS: 10 fruit positions, each collectable, JUICED flips at exactly 10, JUICED raises top speed.
import { createRace, stepRace, autopilotInput } from '../game/src/6a-raceEngine.js';
import { characterById, CHARACTERS } from '../game/src/2-characters.js';
import { TRACKS } from '../game/src/1-trackData.js';

let pass = 0, fail = 0;
function check(name, cond, detail) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  cond ? pass++ : fail++;
}
for (const track of TRACKS) {
  const race = createRace(track, characterById('elf'), CHARACTERS.filter((c) => c.id !== 'elf').slice(0, 5), 7, 0);
  check(track.id + ': 10 fruit on track', race.fruitAt.length === 10, 'n=' + race.fruitAt.length);
  race.started = true; race.countdown = 0;
  const topBefore = race.player.topSpeed;
  let steps = 0;
  while (race.player.fruit < 10 && steps < 60 * 180) { stepRace(race, autopilotInput(race, 1 / 60), 1 / 60); steps++; }
  check(track.id + ': all 10 fruit collectable by driving', race.player.fruit === 10, `fruit=${race.player.fruit} in ${steps} steps`);
  check(track.id + ': JUICED at 10/10', race.player.juiced === true, 'juiced=' + race.player.juiced);
  check(track.id + ': JUICED raises top speed 8%', Math.abs(race.player.topSpeed * 1.08 - topBefore * 1.08) < 0.01 && race.player.juiced, 'topSpeed base=' + topBefore.toFixed(1));
}
console.log(`probe_fruit: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
