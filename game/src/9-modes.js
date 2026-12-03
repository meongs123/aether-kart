// 9-modes.js — game modes: ADVENTURE TROPHY CUP (3 tracks in sequence) and
// 2P LOCAL SPLIT-SCREEN VERSUS (P1 WASD + Shift, P2 Arrows + Right-Shift).
// Pure state machine; the renderer (main.js) owns the Three.js scene.
import { TRACKS } from './1-trackData.js';
import { createRace } from './6a-raceEngine.js';
import { CUP_POINTS } from './2-characters.js';

export function createGameState(seed) {
  return {
    screen: 'select', // select | race | results | trophy
    mode: 'adventure',
    selectedChar: 'elf',
    seed: seed || 7,
    raceIndex: 0,
    cup: [], // [{track, place, points, items, driftBoosts}] — real per-race counters
    cupPoints: 0,
    coins: 0,
    raceDriftBoosts: 0, // drift boosts in the current cup race (rising-edge count)
    _wasBoost: false,
    race: null,
    versusRace: null, // second race instance for P2 in split-screen
  };
}
export function startAdventureRace(state, playerChar, aiChars) {
  const track = TRACKS[state.raceIndex];
  state.race = createRace(track, playerChar, aiChars, state.seed + state.raceIndex * 101, state.raceIndex);
  state.screen = 'race';
  return state.race;
}
export function startVersusRace(state, p1Char, p2Char, aiChars) {
  const track = TRACKS[0];
  state.race = createRace(track, p1Char, aiChars, state.seed, 0);
  state.versusRace = createRace(track, p2Char, aiChars, state.seed + 55, 0);
  state.versusRace.player.name = p2Char.name;
  // v3: the versus pack starts 12 m behind the P1 pack (same arc, own race
  // instance — logic untouched). Before this both packs shared grid slot 0,
  // so P1's ELF and P2's DEMON karts overlapped exactly and both viewports
  // showed the same red kart; now each viewport centres on its own kart.
  state.versusRace.racers.forEach((r) => { r.s -= 12; r.progress -= 12; });
  state.screen = 'race';
  return state.race;
}
// Called when a cup race ends: record points, advance or finish the cup.
export function advanceCup(state) {
  const race = state.race;
  state.cup.push({ track: race.track.name, place: race.playerPlace, points: race.points, items: race.player.itemUsed, driftBoosts: state.raceDriftBoosts || 0 });
  state.cupPoints += race.points;
  state.coins += race.coins;
  if (state.raceIndex < 2) {
    state.raceIndex += 1;
    state.screen = 'results';
    return 'next';
  }
  state.screen = 'trophy';
  return 'trophy';
}
export function cupTotalPoints(state) { return state.cup.reduce((s, r) => s + r.points, 0); }
export function resetCup(state) {
  state.raceIndex = 0; state.cup = []; state.cupPoints = 0; state.coins = 0; state.raceDriftBoosts = 0; state._wasBoost = false; state.screen = 'select';
}
export { CUP_POINTS };
