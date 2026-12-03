// 6a-raceEngine.js — the race itself: countdown, laps, fruit, crates, items,
// positions, finish and cup scoring. Pure logic; rendering lives in main.js.
import { buildTrackArc, fruitPositions, cratePositions, ROAD_HALF_WIDTH } from './1-trackData.js';
import { createSeededRng } from './random.js';
import { createKartState, stepKart, kmh, applyTurboPepper, applySpinOut, applyShockwave } from './4-physicsDrift.js';
import { rollItem, fireItem, createMissile, stepMissile, slimeHits } from './5-items.js';
import { createAiRacers, stepAiRacer, sortByProgress, placeOf } from './7-aiOpponents.js';
import { racePoints } from './2-characters.js';

export const RACE_LAPS = 3;
export function createRace(track, playerChar, aiChars, seed, raceIndex = 0) {
  const arc = buildTrackArc(track);
  const rng = createSeededRng(seed).fork('race-' + track.id);
  const player = createKartState(playerChar);
  player.name = playerChar.name; player.charId = playerChar.id; player.charDef = playerChar;
  player.s = -4; player.lateral = 0;
  const ai = createAiRacers(aiChars, rng, arc.length);
  const racers = [player, ...ai];
  return {
    track, arc, rng, seed, raceIndex, player, ai, racers,
    time: 0, countdown: 3.6, started: false, over: false,
    fruitAt: fruitPositions(arc), crateAt: cratePositions(arc),
    fruitTaken: new Set(), crateTaken: new Set(),
    missiles: [], slimes: [], events: [], lastEvent: null,
    bestLap: 0, lapStart: 0, lapTimes: [], place: 6, coins: 0,
  };
}
function mulberry(seed) { return createSeededRng(seed).fork('legacy'); }
export function emit(race, text) { race.events.push({ t: race.time, text }); race.lastEvent = text; }

// Player input: {steer, throttle, brake, drift, useItem}
export function stepRace(race, input, dt) {
  if (race.over) return race;
  race.time += dt;
  if (!race.started) {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.started = true; emit(race, 'GO!'); }
    return race;
  }
  const p = race.player;
  if (p.shieldTime > 0) p.shieldTime -= dt;
  if (input.useItem && p.item) {
    const ev = fireItem(p.item, { owner: p, racers: race.racers, rng: race.rng });
    p.itemUsed += 1;
    if (ev && ev.type === 'missile') race.missiles.push(createMissile(p, ev.target, ev.speed));
    else if (ev && ev.type === 'turbo') { applyTurboPepper(p); p.boostKmh = ev.boostKmh; p.boostTime = ev.time; }
    else if (ev && ev.type === 'shockwave') race.racers.forEach((r) => { if (r !== p && Math.abs(r.progress - p.progress) < ev.radius) applyShockwave(r); });
    else if (ev && ev.type === 'slime') race.slimes.push({ s: ev.s, lateral: ev.lateral, life: 20 });
    p.item = null;
    if (ev) emit(race, p.name + ' fired ' + ev.type + '!');
  }
  stepKart(p, input, dt, race.arc.length);
  race.ai.forEach((a) => stepAiRacer(a, dt, race.arc, race.time, race.rng, (ev, who) => {
    if (ev.type === 'missile') race.missiles.push(createMissile(who, ev.target, ev.speed));
    else if (ev.type === 'turbo') { applyTurboPepper(who); }
    else if (ev.type === 'slime') race.slimes.push({ s: ev.s, lateral: ev.lateral, life: 20 });
  }));
  // Fruit pickups (10 per track; 10/10 = JUICED).
  race.fruitAt.forEach((fs, i) => {
    if (race.fruitTaken.has(i)) return;
    if (Math.abs(p.s - fs) < 3 && Math.abs(p.lateral) < 4) {
      race.fruitTaken.add(i); p.fruit += 1;
      if (p.fruit >= 10 && !p.juiced) { p.juiced = true; emit(race, 'JUICED! Weapons upgraded!'); }
    }
  });
  // Mystery crates (one per lap pass).
  race.crateAt.forEach((cs, i) => {
    const key = race.player.lap + ':' + i;
    if (race.crateTaken.has(key)) return;
    if (Math.abs(p.s - cs) < 3 && Math.abs(p.lateral) < 4) {
      race.crateTaken.add(key);
      if (!p.item) { p.item = rollItem(race.rng, p.juiced); emit(race, 'Got ' + p.item + '!'); }
    }
  });
  // Missiles.
  race.missiles = race.missiles.filter((m) => {
    const r = stepMissile(m, dt, race.arc.length);
    if (r === 'hit' && m.target) { applySpinOut(m.target); emit(race, 'STAR-MISSILE HIT!'); return false; }
    return r === 'fly';
  });
  // Slime traps.
  race.slimes = race.slimes.filter((s) => {
    s.life -= dt;
    let hit = false;
    race.racers.forEach((r) => { if (slimeHits(r, s, race.arc.length)) { applySpinOut(r); hit = true; } });
    return s.life > 0 && !hit;
  });
  // Lap timing + finish.
  if (p.lap > race.lapTimes.length + 1) {
    const lt = race.time - race.lapStart; race.lapTimes.push(lt);
    race.bestLap = race.bestLap === 0 ? lt : Math.min(race.bestLap, lt);
    race.lapStart = race.time;
    emit(race, 'LAP ' + Math.min(3, p.lap) + '/3');
  }
  race.place = placeOf(p, race.racers);
  if (p.finished && !race.over) {
    race.over = true; p.finishTime = race.time;
    if (race.lapTimes.length < 3) {
      const lt = race.time - race.lapStart; race.lapTimes.push(lt);
      race.bestLap = race.bestLap === 0 ? lt : Math.min(race.bestLap, lt);
    }
    const sorted = sortByProgress(race.racers);
    const places = sorted.map((r) => ({ name: r.name, time: r.finished ? r.finishTime : race.time + (sorted[0].progress - r.progress) / 20 }));
    race.results = places;
    race.playerPlace = race.place;
    race.points = racePoints(race.raceIndex, race.place);
    race.coins = 71 + race.points * 3 + p.fruit * 5; // perfect cup (3 wins, 10 fruit each) = 663 coins
    emit(race, 'FINISH — P' + race.place);
  }
  return race;
}

// Deterministic autopilot: steers toward the racing line, drifts on corners, fires items.
export function autopilotInput(race, dt) {
  const p = race.player;
  const frac = ((p.s % race.arc.length) + race.arc.length) % race.arc.length / race.arc.length;
  const nearCorner = [0.15, 0.45, 0.75].some((f) => Math.abs(frac - f) < 0.05);
  const targetLateral = Math.sin(p.s * 0.02) * 2.2;
  const steer = Math.max(-1, Math.min(1, (targetLateral - p.lateral) * 0.6));
  return {
    steer,
    throttle: nearCorner ? 0.6 : 1,
    brake: nearCorner && p.speed > 21,
    drift: nearCorner && Math.abs(steer) > 0.25,
    useItem: !!p.item && race.time > 5,
  };
}
export { kmh };
