// 1-trackData.js — track definitions, Catmull-Rom sampling, arc-length lookup.
// Pure logic (no THREE, no DOM): probes and the race engine import this in Node.
// RNG comes from the single central source, ./random.js.
import { mulberry32 } from './random.js';
export { mulberry32 };

// Closed Catmull-Rom sample of control points [[x,z],...] into n points.
export function sampleLoop(points, n) {
  const p = points;
  const m = p.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * m;
    const i0 = Math.floor(t) % m;
    const f = t - Math.floor(t);
    const p0 = p[(i0 - 1 + m) % m], p1 = p[i0], p2 = p[(i0 + 1) % m], p3 = p[(i0 + 2) % m];
    const f2 = f * f, f3 = f2 * f;
    const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * f + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * f2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * f3);
    const z = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * f + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * f2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * f3);
    out.push([x, z]);
  }
  return out;
}

export const TRACKS = [
  // Emerald ground 0x5da24a -> 0x3ccc22 (Ronde 4 fix F2, deviasi dari brief
  // yang tercatat: lampu sesuai brief saja TIDAK mencapai gate rumput —
  // val 0,60/sat 0,42 di total 1,1 -> val 0,77/sat 0,27 di total 1,9; ACES
  // mendesaturasi, jadi tidak ada titik lampu yang lolos val >=0,8 +
  // sat >=0,42. Sumber rumput dijenuhkan (S 0,54 -> 0,83, V 0,64 -> 0,80)
  // agar render mencapai gate tanpa revert ACES. Visual-only; fisika/skor tak berubah.
  {
    id: 'emerald', name: 'Emerald Ruins', laps: 3,
    sky: 0x87c5e8, skyBottom: 0xffb347, ground: 0x3ccc22, road: 0x4a4a52, kerbA: 0xe23b3b, kerbB: 0xf5f2e8,
    fog: 0xcfe8f5, accent: 0x2fae5f,
    points: [[0,-78],[58,-62],[86,-14],[64,34],[80,72],[24,92],[-32,76],[-74,58],[-90,8],[-64,-34],[-38,-62]],
    fruitFractions: [0.06,0.15,0.24,0.33,0.42,0.51,0.60,0.69,0.78,0.88],
    crateFractions: [0.11,0.29,0.47,0.65,0.83],
    landmark: 'windmill + stone ruins arch',
  },
  {
    id: 'magma', name: 'Magma Foundry', laps: 3,
    sky: 0x3a1f2e, skyBottom: 0xff7a2a, ground: 0x3d2b26, road: 0x3a3a40, kerbA: 0xff5a1a, kerbB: 0xffe9a8,
    fog: 0x8a4a30, accent: 0xff6a1a,
    points: [[0,-70],[52,-72],[88,-50],[80,-6],[52,10],[84,34],[56,62],[10,86],[-38,68],[-80,84],[-94,40],[-60,2],[-88,-32]],
    fruitFractions: [0.05,0.16,0.25,0.36,0.45,0.55,0.64,0.73,0.82,0.92],
    crateFractions: [0.12,0.30,0.48,0.66,0.84],
    landmark: 'lava falls + foundry chimneys',
  },
  {
    id: 'sky', name: 'Sky Citadel', laps: 3,
    sky: 0x6fb7ff, skyBottom: 0xfff3c4, ground: 0x7fb8d8, road: 0x55607a, kerbA: 0x2faeef, kerbB: 0xffffff,
    fog: 0xd8ecff, accent: 0xffd23b,
    points: [[0,-84],[52,-82],[90,-58],[100,-8],[78,34],[88,72],[40,92],[-12,96],[-62,84],[-94,56],[-88,6],[-60,-28],[-84,-62],[-40,-78]],
    fruitFractions: [0.07,0.15,0.26,0.34,0.43,0.52,0.61,0.70,0.79,0.89],
    crateFractions: [0.10,0.28,0.46,0.64,0.82],
    landmark: 'cloud bridge + golden citadel spires',
  },
];

export const ROAD_HALF_WIDTH = 7;
export const SAMPLE_COUNT = 720;

// Build an arc-length table for one track: {samples, cum, length, pointAt(s), tangentAt(s)}
export function buildTrackArc(track) {
  const samples = sampleLoop(track.points, SAMPLE_COUNT);
  const cum = [0];
  for (let i = 1; i <= SAMPLE_COUNT; i++) {
    const a = samples[(i - 1) % SAMPLE_COUNT], b = samples[i % SAMPLE_COUNT];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum[SAMPLE_COUNT];
  function pointAt(s) {
    let d = ((s % length) + length) % length;
    let lo = 0, hi = SAMPLE_COUNT;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] <= d) lo = mid + 1; else hi = mid; }
    const i = Math.max(0, lo - 1);
    const segLen = cum[i + 1] - cum[i] || 1;
    const f = (d - cum[i]) / segLen;
    const a = samples[i % SAMPLE_COUNT], b = samples[(i + 1) % SAMPLE_COUNT];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  function tangentAt(s) {
    const p0 = pointAt(s - 1.5), p1 = pointAt(s + 1.5);
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz) || 1;
    return [dx / len, dz / len];
  }
  // Track elevation (pure sine profile per track, max ~2.5 m) + banking.
  // Banking = road cross-slope from curvature: tight corners tilt inwards
  // (inside edge lower), straights stay flat. Pure math — deterministic,
  // and the physics (s-only) never sees it: it is visual only.
  function elevationAt(s) {
    const L = length, u = (2 * Math.PI * (((s % L) + L) % L)) / L;
    if (track.id === 'magma') return 1.1 * Math.sin(2 * u + 0.8) + 0.9 * Math.sin(u + 2.2);
    if (track.id === 'sky') return 1.8 * Math.sin(u + 0.1) + 0.8 * Math.sin(4 * u + 0.6);
    return 1.4 * Math.sin(u + 0.4) + 0.7 * Math.sin(3 * u + 1.9);
  }
  function bankAt(s) {
    const h0 = Math.atan2(...tangentAt(s - 3)), h1 = Math.atan2(...tangentAt(s + 3));
    let d = h1 - h0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const k = d / 6; // curvature 1/m (signed)
    return Math.max(-0.30, Math.min(0.30, k * 4));
  }
  function poseAt(s, lateral) {
    const [x, z] = pointAt(s);
    const [tx, tz] = tangentAt(s);
    // lateral offset to the left of travel: normal = (-tz, tx)
    const nx = -tz, nz = tx;
    const y = elevationAt(s), bank = bankAt(s);
    return { x: x + nx * lateral, z: z + nz * lateral, y: y + lateral * bank, bank, heading: Math.atan2(tx, tz), tx, tz, nx, nz };
  }
  return { track, samples, cum, length, pointAt, tangentAt, poseAt };
}

export function fruitPositions(arc) {
  return arc.track.fruitFractions.map((f) => arc.length * f);
}
export function cratePositions(arc) {
  return arc.track.crateFractions.map((f) => arc.length * f);
}

// Corner names for the HUD sector readout (8 named corners per track).
export const CORNER_NAMES = ['T1 Ruins Bend', 'T2 Windmill Hairpin', 'T3 Ivy Sweeper', 'T4 Arch Curve', 'T5 Grove Kink', 'T6 Stone Chicane', 'T7 Sunset Esses', 'T8 Home Straight'];
export const CORNER_NAMES_MAGMA = ['T1 Foundry Bend', 'T2 Lava Hairpin', 'T3 Ember Sweeper', 'T4 Chimney Curve', 'T5 Slag Kink', 'T6 Magma Chicane', 'T7 Furnace Esses', 'T8 Home Straight'];
export const CORNER_NAMES_SKY = ['T1 Citadel Bend', 'T2 Cloud Hairpin', 'T3 Spire Sweeper', 'T4 Bridge Curve', 'T5 Gale Kink', 'T6 Sky Chicane', 'T7 Zephyr Esses', 'T8 Home Straight'];
// Per-track corner names (a Magma corner must never be called "Ivy Sweeper").
TRACKS[0].corners = CORNER_NAMES;
TRACKS[1].corners = CORNER_NAMES_MAGMA;
TRACKS[2].corners = CORNER_NAMES_SKY;
export function cornerNameAt(fraction, track) {
  const names = (track && track.corners) ? track.corners : CORNER_NAMES;
  return names[Math.min(7, Math.floor(fraction * 8))];
}
