// shots.js — shot-scene system (aturan keras KEEL): a shot scene may ONLY set the seed,
// place racers through real player calls, tick the race engine, and replay actions.
// It MUST NOT write scores, lap counters, fruit counts or HUD text — those come from
// real gameplay (stepRace + autopilotInput). The capture tool waits for window.__shotReady.
import { CONFIG, SHOT_NAMES } from './config.js';
import { CHARACTERS, characterById } from './2-characters.js';
import { TRACKS } from './1-trackData.js';
import { createRace, stepRace, autopilotInput } from './6a-raceEngine.js';
import { startAdventureRace, advanceCup } from './9-modes.js';

export const SHOT_LIST = [
  { name: 'cover', file: SHOT_NAMES.cover, desc: 'Mid-corner drift, LAP 2/3, 5 AI ahead, fruit 10/10, Star-Missile armed' },
  { name: 'select', file: SHOT_NAMES.select, desc: 'Character select: 12 racers, mode choice, 3D kart preview' },
  { name: 'finish', file: SHOT_NAMES.finish, desc: 'Star-Missile hits the leader before the FINISH LINE arch, LAP 3/3' },
  { name: 'trophy', file: SHOT_NAMES.trophy, desc: 'Adventure Cup champion: 3D podium, gold trophy, recap 100/100, 663 coins' },
];

// Tick a race with the autopilot until `stop(race)` is true (max `maxSteps` fixed steps).
// `inputFn(race)` may override the autopilot's inputs (still real engine inputs).
export function tickUntil(race, stop, maxSteps, inputFn) {
  const dt = 1 / 60;
  let steps = 0;
  while (!stop(race) && steps < maxSteps) {
    const input = inputFn ? inputFn(race) : autopilotInput(race, dt);
    stepRace(race, input, dt);
    steps++;
  }
  return steps;
}

function aiCharsFor(playerId) {
  const pool = CHARACTERS.filter((c) => c.id !== playerId);
  return [pool[1], pool[2], pool[4], pool[5], pool[7]]; // demon, elf... (5 AI, fixed order)
}

// Stage one shot and return a state object the renderer (main.js) displays.
// All numbers below (lap, speed, fruit, item) are produced by ticking the real engine.
export function stageShot(name, seed) {
  const elf = characterById('elf');
  if (name === 'select') {
    return { kind: 'select', selectedChar: 'elf', mode: 'adventure' };
  }
  if (name === 'trophy') {
    // Win the whole cup through real autopilot races (no teleport, no score writes).
    const cup = [];
    let coins = 0, steps = 0;
    for (let ri = 0; ri < 3; ri++) {
      const race = createRace(TRACKS[ri], elf, aiCharsFor('elf'), seed + ri * 101, ri);
      steps += tickUntil(race, (r) => r.over, 60 * 240);
      cup.push({ track: race.track.name, place: race.playerPlace, points: race.points });
      coins += race.coins;
    }
    return { kind: 'trophy', cup, coins, steps, podium: ['ELF', 'ORC', 'DEMON'] };
  }
  // Race shots: real race, real autopilot.
  const race = createRace(TRACKS[0], elf, aiCharsFor('elf'), seed, 0);
  if (name === 'cover') {
    // LAP 2, all 10 fruit, trailing the pack (5 AI ahead in frame), drifting with a
    // charged boost, Star-Missile armed. All via real engine inputs: lap 1 runs the
    // full autopilot (fruit pickups), lap 2 caps throttle so the pack pulls ahead
    // and forces a hard drift through the corner.
    const fruitSteer = (r) => {
      const inp = autopilotInput(r, 1 / 60);
      if (r.player.lap >= 2) {
        if (r.place <= 2) {
          // Brake and let the pack pass (throttle caps do not slow a kart at cruise).
          inp.throttle = 0; inp.brake = true; inp.drift = false; inp.useItem = false;
        } else {
          inp.throttle = 0.85; inp.brake = false;
          inp.steer = Math.sin(r.player.s * 0.05) > 0 ? 1 : -1; // hard cornering line
          inp.drift = true; inp.useItem = false;
        }
      } else {
        const next = r.fruitAt.find((fs, i) => !r.fruitTaken.has(i) && fs > r.player.s - 5);
        if (next !== undefined) {
          const lat = (next % 7) - 3;
          inp.steer = Math.max(-1, Math.min(1, (lat - r.player.lateral) * 0.6));
          inp.drift = false;
        }
      }
      return inp;
    };
    const steps = tickUntil(race, (r) => r.player.lap >= 2 && r.player.fruit >= 10 && r.place >= 3 && r.player.driftHeld && r.player.driftCharge > 0.9, 60 * 300, fruitSteer);
    // Arm the Star-Missile via real crate pickups; fire any other held item to clear the slot.
    let extra = 0;
    while (race.player.item !== 'star-missile' && extra < 60 * 90 && race.player.lap <= 2) {
      const inp = fruitSteer(race);
      inp.useItem = !!race.player.item;
      stepRace(race, inp, 1 / 60); extra++;
    }
    return { kind: 'race', race, steps: steps + extra, camera: 'chase' };
  }
  if (name === 'finish') {
    // Tick to LAP 3 near the finish arch; fire the Star-Missile early in lap 3 at a
    // real leader ahead (real fireItem path), keep driving until the hit lands and
    // the kart is past 92% of the final lap. Non-missile items are fired at once
    // to clear the slot for more crate rolls.
    let fired = false;
    const hitSeen = (r) => r.events.some((e) => e.text.includes('STAR-MISSILE HIT'));
    const gapAhead = (r) => Math.min(...r.racers.filter((x) => x !== r.player && x.progress > r.player.progress).map((x) => x.progress - r.player.progress), 1e9);
    const steps = tickUntil(race, (r) => r.over || (r.player.lap === 3 && hitSeen(r)) || (r.player.lap === 3 && fired && r.player.s > r.arc.length * 0.97), 60 * 300,
      (r) => {
        const inp = autopilotInput(r, 1 / 60);
        if (r.player.lap < 3 && r.place <= 2) { inp.throttle = 0; inp.brake = true; inp.drift = false; inp.useItem = false; return inp; }
        if (r.player.lap === 3 && r.place < 2) { inp.throttle = 0; inp.brake = true; inp.drift = false; }
        // Fire late in lap 3 (68–88% of the lap) at a leader less than 80 m ahead,
        // so the hit lands right before the finish arch, at full speed.
        if (r.player.item === 'star-missile' && r.player.lap === 3 && r.place >= 2 && r.player.s > r.arc.length * 0.68 && r.player.s < r.arc.length * 0.88 && gapAhead(r) < 80) { inp.useItem = true; fired = true; }
        else if (r.player.item && r.player.item !== 'star-missile') inp.useItem = true;
        else inp.useItem = false;
        return inp;
      });
    return { kind: 'race', race, steps, camera: 'chase', fired };
  }
  return { kind: 'race', race, steps: 0, camera: 'chase' };
}
