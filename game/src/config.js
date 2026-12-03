// config.js — semua angka tuning di satu tempat (pola nightloom/KEEL).
// Domain modules membaca dari sini; tidak ada angka ajaib tersebar.
export const CONFIG = {
  seed: 7,
  laps: 3,
  racers: 6, // player + 5 AI
  fixedStep: 1 / 60,
  maxFrame: 0.25,
  renderWidth: 1280,
  renderHeight: 720,
  camera: { fov: 62, fovBoost: 76, chaseBack: 11, chaseUp: 4.6 },
  fruitPerTrack: 10,
  cratesPerTrack: 5,
  cup: { points: [50, 30, 20], coins: 663 },
  shots: ['cover', 'select', 'finish', 'trophy'],
  hud: { headlinePx: 32, lapPx: 30, speedPx: 44 },
  gate: { screenshotMaxBytes: 262144, dossierMaxBytes: 1572864, maxShots: 4 },
};
export const SHOT_NAMES = {
  cover: '01-cover-race.jpg',
  select: '02-character-select.jpg',
  finish: '03-weapon-finish.jpg',
  trophy: '04-adventure-trophy.jpg',
};
