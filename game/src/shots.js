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
  { name: 'cover', file: SHOT_NAMES.cover, desc: 'Sunset Esses, LAP 2/3, P6 (3 AI tight ahead, 2 further up the road), fruit 10/10 JUICED, Star-Missile armed, TURBO II BOOST! with blue-orange turbo flames, fruit line + mystery crate ahead, windmill in the distance' },
  { name: 'select', file: SHOT_NAMES.select, desc: 'Character select: 12 illustrated face portraits, mode choice, full kart + standing driver on the gold podium' },
  { name: 'finish', file: SHOT_NAMES.finish, desc: 'Star-Missile hits the leader under the FINISH LINE arch, LAP 3/3, Magma Foundry, P6 — big fireball + frozen missile at impact' },
  { name: 'trophy', file: SHOT_NAMES.trophy, desc: 'Adventure Cup champion: 3D podium with the top 3 drivers + gold trophy, fireworks + confetti under a dusk sky, recap panel 100/100, 663 coins, real cup stats (45 items, 11 drift boosts)' },
];

// Tick a race with the autopilot until `stop(race)` is true (max `maxSteps` fixed steps).
// `inputFn(race)` may override the autopilot's inputs (still real engine inputs).
// `stats` (optional {driftBoosts}) counts boost rising edges — real counters, never writes.
export function tickUntil(race, stop, maxSteps, inputFn, stats) {
  const dt = 1 / 60;
  let steps = 0, wasBoost = false;
  while (!stop(race) && steps < maxSteps) {
    const input = inputFn ? inputFn(race) : autopilotInput(race, dt);
    stepRace(race, input, dt);
    if (stats) {
      const boosting = race.player.boostTime > 0;
      if (boosting && !wasBoost) stats.driftBoosts = (stats.driftBoosts || 0) + 1;
      wasBoost = boosting;
    }
    steps++;
  }
  return steps;
}

function aiCharsFor(playerId) {
  const pool = CHARACTERS.filter((c) => c.id !== playerId);
  return [pool[1], pool[2], pool[4], pool[5], pool[7]]; // demon, elf... (5 AI, fixed order)
}

function gapAheadOf(r) {
  return Math.min(...r.racers.filter((x) => x !== r.player && x.progress > r.player.progress).map((x) => x.progress - r.player.progress), 1e9);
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
    let coins = 0, steps = 0, lastRace = null;
    for (let ri = 0; ri < 3; ri++) {
      const race = createRace(TRACKS[ri], elf, aiCharsFor('elf'), seed + ri * 101, ri);
      const stats = { driftBoosts: 0 };
      steps += tickUntil(race, (r) => r.over, 60 * 240, null, stats);
      cup.push({ track: race.track.name, place: race.playerPlace, points: race.points, items: race.player.itemUsed, driftBoosts: stats.driftBoosts });
      coins += race.coins;
      lastRace = race;
    }
    // Podium = the real top 3 of the final race, not a hardcoded list (QC #2).
    const podium = (lastRace.results || []).slice(0, 3).map((r) => r.name);
    while (podium.length < 3) podium.push('ELF');
    return { kind: 'trophy', cup, coins, steps, podium };
  }
  // Race shots: real race, real autopilot. Cover runs Emerald; the finish shot
  // runs Magma (lava + orange kerbs read instantly different — Red Team #12).
  const race = createRace(name === 'finish' ? TRACKS[1] : TRACKS[0], elf, aiCharsFor('elf'), seed, 0);
  if (name === 'cover') {
    // SUNSET ESSES cover (v2): LAP 2, all 10 fruit, last in the pack (P6, 3 AI
    // tight ahead, 2 further up the road), drifting with a charged boost,
    // Star-Missile armed — staged in the Esses (s ~ 0.79 of the lap) so a
    // mystery crate (0.83, real and untaken on lap 2) and the fruit line
    // (0.88) sit ahead of the kart in the chase-cam frame, with the windmill
    // past the finish arch in the distance.
    // Phase A: lap 1 fruit run, then lap 2 up to mid-lap with the pack ahead.
    const lapRun = (r) => {
      const inp = autopilotInput(r, 1 / 60);
      if (r.player.lap >= 2) {
        if (r.place <= 4) { inp.throttle = 0; inp.brake = true; inp.drift = false; inp.useItem = false; }
        else if (r.player.item && r.player.item !== 'star-missile') inp.useItem = true;
        else inp.useItem = false;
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
    let steps = tickUntil(race, (r) => r.player.lap >= 2 && r.player.fruit >= 10 && r.place >= 5 && r.player.s > r.arc.length * 0.15, 60 * 300, lapRun);
    // Phase B: arm the Star-Missile via real crate pickups before 0.78 of the
    // lap; fire any other held item to clear the slot.
    let extra = 0;
    while (race.player.item !== 'star-missile' && extra < 60 * 90 && race.player.lap <= 2 && race.player.s < race.arc.length * 0.78) {
      const inp = lapRun(race);
      inp.useItem = !!race.player.item;
      stepRace(race, inp, 1 / 60); extra++;
    }
    // Phase C: drive to the Esses, force a hard drift from 0.74 of the lap
    // until OVERDRIVE charge (>= 1.5 s), then RELEASE the drift so the turbo
    // boost fires — and freeze mid-BOOST (v3: the v2 frame froze while
    // CHARGING, so the blue-orange boost flame never rendered — the flame
    // only spawns while boostTime > 0). The 40 settle renders do not step
    // the engine, so boostTime stays frozen and the flame stays visible.
    // Gap management: from mid-lap, brake whenever the player is P1–P5
    // (fewer than 5 AI ahead) and pace-match when the leader is <12 m
    // ahead, so the whole pack sits ahead at the drift zone; at 0.68–0.74
    // bleed speed to ~24 m/s (P6: nobody behind, so braking cannot lose a
    // place) so the player does not rocket past the pack mid-drift — at full
    // speed the player passed 3 AI in 30 steps because the AI brake for the
    // 0.75 corner. In the drift zone itself NEVER brake — prolonged braking
    // drops speed below 6 m/s and cancels the drift (charge resets).
    const homeRun = (r) => {
      const inp = autopilotInput(r, 1 / 60);
      const frac = r.player.s / r.arc.length;
      if (r.player.lap === 2 && frac > 0.74) {
        // Drift zone (v3b): hold lateral ~+2.5 m (mid-road) instead of
        // steer=1, which slid the kart to the 6.2 clamp — the road edge —
        // so the cover kart read as off-road even where the road was not
        // buried (QC v3 finding 4). Drift charge grows with TIME, not steer
        // magnitude, so a gentle steer keeps the same charge timing; steer
        // stays >= 0.3 so the drift never releases early. Throttle 0.43:
        // without the off-track -14 drag the kart no longer bleeds speed in
        // the drift, so the v3 throttle 0.6 would peak ~39 m/s and pass the
        // pack before the stop fires, while 0.25 peaked only ~28 m/s (101
        // KM/H) and 0.35 peaked ~32 m/s (115 KM/H). 0.43 matches the v3
        // freeze speed (~35 m/s, 126 KM/H, P6 held, leader ~1 m ahead).
        const latErr = 2.5 - r.player.lateral;
        inp.throttle = 0.43; inp.brake = false;
        inp.steer = Math.max(0.3, Math.min(0.8, 0.3 + latErr * 0.35));
        inp.drift = true; inp.useItem = false;
      } else if (r.player.lap === 2 && frac > 0.68) {
        if (r.place <= 5 || r.player.speed > 24) { inp.throttle = 0; inp.brake = true; inp.drift = false; inp.useItem = false; }
        else { inp.useItem = false; }
      } else if (r.player.lap === 2 && frac > 0.5 && r.place <= 5) {
        inp.throttle = 0; inp.brake = true; inp.drift = false; inp.useItem = false;
      } else if (r.player.lap === 2 && frac > 0.5 && gapAheadOf(r) < 12) {
        // Pace-match the leader instead of braking: braking here lets the AI
        // behind through as well and drops the player to P6 (v2 failure).
        inp.throttle = 0.55; inp.brake = false; inp.drift = false; inp.useItem = false;
      } else { inp.useItem = false; }
      return inp;
    };
    const home = tickUntil(race, (r) => r.player.lap === 2 && r.player.fruit >= 10 && r.place >= 5 && r.player.driftHeld && r.player.driftCharge > 0.9 && r.player.s > r.arc.length * 0.78, 60 * 120, homeRun);
    // Phase D: release the drift in ONE step — the FLAME boost fires
    // (charge 0.9-1.5 -> boostTime 1.4 s) and the frame freezes with the
    // boost live, so the blue-orange turbo flame renders. One step only:
    // the leader is ~1 m ahead here, so any more driving passes the pack
    // and the cover loses its P6 framing (charge 1.5 needed ~frac 0.84,
    // by which time place was already 4 — first v3 try, home=7200, lap 4).
    // useItem MUST stay false: the autopilot would fire the armed
    // star-missile on this step.
    stepRace(race, { steer: 0, throttle: 0.6, brake: false, drift: false, useItem: false }, 1 / 60);
    return { kind: 'race', race, steps: steps + extra + home + 1, camera: 'chase' };
  }
  if (name === 'finish') {
    // Magma, LAP 3: keep a real 30–50 m gap to the leader, then fire the
    // Star-Missile at 0.88–0.92 of the lap (real fireItem path) so the hit lands
    // with the player at ~0.90 of the lap — a visible gap between the karts,
    // and the finish arch ~55 m ahead in the chase-cam frame. The renderer's
    // hit-burst keeps the explosion visible in the frozen frame.
    // Gap control (learned the hard way): throttle CANNOT open a gap — it only
    // sets acceleration, top speed is capped — only the brake slows the kart.
    // Phase 1 (frac < 0.30): brake until P6, so the whole pack is ahead and no
    // AI is left behind to stream past and reset the gap. Phase 2: brake-taps
    // hold the gap in 30–60 m. Fire early enough that the target cannot cross
    // the finish line before the missile lands (a finished target = missile
    // 'miss', the v2 failure). Non-missile items are fired at once to clear
    // the slot for more crate rolls.
    let fired = false;
    const hitSeen = (r) => r.events.some((e) => e.text.includes('STAR-MISSILE HIT'));
    const steps = tickUntil(race, (r) => r.over || (r.player.lap === 3 && hitSeen(r)) || (r.player.lap === 3 && fired && r.player.s > r.arc.length * 0.97), 60 * 300,
      (r) => {
        const inp = autopilotInput(r, 1 / 60);
        if (r.player.lap < 3 && r.place <= 2) { inp.throttle = 0; inp.brake = true; inp.drift = false; inp.useItem = false; return inp; }
        if (r.player.lap === 3) {
          const f3 = r.player.s / r.arc.length;
          if (f3 < 0.30) {
            if (r.place < 6) { inp.throttle = 0; inp.brake = true; inp.drift = false; }
            else { inp.throttle = 1; inp.brake = false; }
          } else if (gapAheadOf(r) < 30) { inp.throttle = 0; inp.brake = true; inp.drift = false; }
          else { inp.throttle = 1; inp.brake = false; }
        }
        if (r.player.item === 'star-missile' && r.player.lap === 3 && r.place >= 2 && r.player.s > r.arc.length * 0.88 && r.player.s < r.arc.length * 0.92 && gapAheadOf(r) >= 30 && gapAheadOf(r) <= 50) { inp.useItem = true; fired = true; }
        else if (r.player.item && r.player.item !== 'star-missile') inp.useItem = true;
        else inp.useItem = false;
        return inp;
      });
    return { kind: 'race', race, steps, camera: 'chase', fired };
  }
  return { kind: 'race', race, steps: 0, camera: 'chase' };
}
