// save.js — best times + cup progress in localStorage (best-effort, never blocks play).
const KEY = 'aether-kart-save-v1';
export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { bestLap: {}, cupBest: 0, coins: 0, racesWon: 0 };
    return JSON.parse(raw);
  } catch (e) { return { bestLap: {}, cupBest: 0, coins: 0, racesWon: 0 }; }
}
export function recordRaceResult(save, trackId, bestLap, place, coins) {
  if (!save.bestLap[trackId] || bestLap < save.bestLap[trackId]) save.bestLap[trackId] = bestLap;
  if (place === 1) save.racesWon += 1;
  save.coins += coins;
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* storage unavailable: play on */ }
  return save;
}
export function recordCupWin(save, points) {
  save.cupBest = Math.max(save.cupBest, points);
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  return save;
}
