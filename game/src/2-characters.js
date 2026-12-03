// 2-characters.js — the 12 fantasy racers: name, title, colours, stats (Speed/Accel/Drift).
// Stats are 1..10 and all twelve differ; top speed = 132 + speed*3.4 km/h, accel and drift
// handling scale from the same numbers. Pure data + helpers (no THREE, no DOM).
export const CHARACTERS = [
  { id: 'human',    name: 'HUMAN',     title: 'Vanguard Pilot',  skin: 0xe8b98a, hair: 0x5a3a1a, suit: 0x3a6fd8, kart: 0x2f6fd0, speed: 6, accel: 7, drift: 6, trait: 'balanced veteran' },
  { id: 'alien',    name: 'ALIEN',     title: 'Nebula Scout',    skin: 0x8fe38a, hair: 0x2a7a3a, suit: 0x7a3fd0, kart: 0x8a3fd0, speed: 7, accel: 6, drift: 7, trait: 'big black eyes, antenna' },
  { id: 'demon',    name: 'DEMON',     title: 'Inferno Imp',     skin: 0xd8382a, hair: 0x7a0a0a, suit: 0x8a1a1a, kart: 0xd02020, speed: 8, accel: 5, drift: 5, trait: 'horns, bat wings, tail' },
  { id: 'elf',      name: 'ELF',       title: 'Sylvan Ranger',   skin: 0xf0c8a0, hair: 0x2fae5f, suit: 0x2f8a4a, kart: 0x3a8a2f, speed: 5, accel: 8, drift: 9, trait: 'long ears, green hood' },
  { id: 'orc',      name: 'ORC',       title: 'Ironclad Brute',  skin: 0x6aa84f, hair: 0x1a1a1a, suit: 0x5a5a5a, kart: 0x6a6a72, speed: 7, accel: 4, drift: 4, trait: 'tusks, heavy pauldrons' },
  { id: 'angel',    name: 'ANGEL',     title: 'Seraph Wing',     skin: 0xffe8c8, hair: 0xffe9a8, suit: 0xffffff, kart: 0xf5f2e8, speed: 6, accel: 7, drift: 8, trait: 'halo, white feather wings' },
  { id: 'ghost',    name: 'GHOST',     title: 'Phantom Wisp',    skin: 0xcfe8ff, hair: 0xcfe8ff, suit: 0x9fd8ff, kart: 0x7fb8e8, speed: 9, accel: 6, drift: 6, trait: 'translucent wisp, no legs' },
  { id: 'wolf',     name: 'WOLF-BEAST',title: 'Timber Fang',     skin: 0x8a8a92, hair: 0x4a4a52, suit: 0x6a5a3a, kart: 0x8a6a3a, speed: 8, accel: 7, drift: 5, trait: 'muzzle, pointed ears, tail' },
  { id: 'cyborg',   name: 'CYBORG',    title: 'Clockwork Ace',   skin: 0xc8c8d0, hair: 0x3a3a42, suit: 0x2a2a32, kart: 0x4a4a5a, speed: 7, accel: 8, drift: 6, trait: 'metal jaw, glowing eye' },
  { id: 'goblin',   name: 'GOBLIN',    title: 'Tinker Gremlin',  skin: 0x7ac74f, hair: 0x1a3a1a, suit: 0x8a6a2a, kart: 0xc8a83a, speed: 5, accel: 9, drift: 8, trait: 'long nose, big ears, goggles' },
  { id: 'dragonkin',name: 'DRAGONKIN', title: 'Ember Drake',     skin: 0xe85a2a, hair: 0xc81a1a, suit: 0xa83a1a, kart: 0xe84a1a, speed: 9, accel: 5, drift: 7, trait: 'scales, snout, small wings' },
  { id: 'golem',    name: 'GOLEM',     title: 'Crystal Titan',   skin: 0x8ab8d8, hair: 0x5a8ab8, suit: 0x4a6a8a, kart: 0x5a7a9a, speed: 6, accel: 5, drift: 9, trait: 'stone plates, crystal core' },
];

export function characterById(id) {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[3];
}
export function topSpeedKmh(c) { return 132 + c.speed * 3.4; }          // 149..166 km/h
export function accelRate(c) { return 26 + c.accel * 2.6; }              // m/s^2
export function driftGrip(c) { return 0.55 + c.drift * 0.045; }          // 0.6..1.0 lateral hold
export function cssHex(n) { return '#' + n.toString(16).padStart(6, '0'); }

// Cup points: winning race 1 pays 50, race 2 pays 30, race 3 pays 20 (total 100/100).
export const CUP_POINTS = [50, 30, 20];
export function racePoints(raceIndex, place) {
  const base = CUP_POINTS[raceIndex] || 20;
  const scale = [1, 0.6, 0.4, 0.25, 0.15, 0.1][place - 1] || 0.05;
  return Math.round(base * scale);
}
// Perfect-cup coin target (71 + 3*points + 5*fruit per race, 3 wins, 10 fruit each).
// This is a TARGET for the mission driver, never a live-play coin count: live trophy
// coins come from state.coins (sum of the real race.coins), see main.js onRaceOver.
export const CUP_COINS = 663;
