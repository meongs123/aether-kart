// 5-items.js — Mystery Item Crates: 5 items, JUICED upgrades, projectiles and traps.
// Pure logic: fireItem returns an event object the engine turns into visuals/sound.
export const ITEMS = [
  { id: 'star-missile', name: 'Star-Missile', desc: 'Homing rocket — hits the racer ahead', color: '#ff5a3b' },
  { id: 'shockwave',    name: 'Shockwave Bomb', desc: 'Blast wave — slows every rival nearby', color: '#b86bff' },
  { id: 'shield',       name: 'Aether Shield', desc: 'Bubble shield — blocks one hit', color: '#3fb8ff' },
  { id: 'turbo-pepper', name: 'Turbo Pepper', desc: 'Instant hot boost', color: '#ff8a2a' },
  { id: 'slime-trap',   name: 'Slime Trap', desc: 'Drop slime behind — spins out followers', color: '#7ae83b' },
];
export function itemById(id) { return ITEMS.find((i) => i.id === id) || null; }
export function rollItem(rng, juiced) {
  // JUICED racers roll from the attack-weighted table (more Star-Missiles).
  const table = juiced
    ? ['star-missile', 'star-missile', 'shockwave', 'turbo-pepper', 'shield', 'slime-trap']
    : ['star-missile', 'shockwave', 'shield', 'turbo-pepper', 'slime-trap', 'turbo-pepper'];
  return table[Math.floor(rng() * table.length)];
}
// Fire the held item. ctx: {owner, racers, rng}. Returns event {type, ...} or null.
export function fireItem(itemId, ctx) {
  const { owner, racers } = ctx;
  if (!itemId) return null;
  if (itemId === 'star-missile') {
    const ahead = racers.filter((r) => r !== owner && r.progress > owner.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    return { type: 'missile', target: ahead || null, speed: owner.juiced ? 70 : 58 };
  }
  if (itemId === 'shockwave') return { type: 'shockwave', radius: owner.juiced ? 42 : 30 };
  if (itemId === 'shield') { owner.shieldTime = owner.juiced ? 9 : 6; return { type: 'shield' }; }
  if (itemId === 'turbo-pepper') return { type: 'turbo', boostKmh: owner.juiced ? 44 : 34, time: owner.juiced ? 2.2 : 1.6 };
  if (itemId === 'slime-trap') return { type: 'slime', s: owner.s, lateral: owner.lateral };
  return null;
}
export function createMissile(owner, target, speed) {
  return { owner, target, speed: speed || 58, s: owner.s, lateral: owner.lateral, travelled: 0, hit: false };
}
// Step a missile along the track toward its target; returns 'hit' | 'miss' | 'fly'.
export function stepMissile(m, dt, arcLength) {
  if (!m.target || m.target.finished) return 'miss';
  const gap = ((m.target.progress - (m.owner.progress + m.travelled)) % arcLength + arcLength) % arcLength;
  m.travelled += m.speed * dt;
  m.s = (m.owner.s + m.travelled) % arcLength;
  m.lateral += (m.target.lateral - m.lateral) * Math.min(1, 4 * dt);
  if (m.travelled >= gap) return 'hit';
  if (m.travelled > arcLength * 0.6) return 'miss';
  return 'fly';
}
export function slimeHits(state, slime, arcLength) {
  const d = Math.abs(((state.s - slime.s) % arcLength + arcLength) % arcLength);
  return d < 2.5 && Math.abs(state.lateral - slime.lateral) < 2.2;
}
