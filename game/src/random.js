// random.js — seeded RNG terpusat (satu sumber kebenaran): mulberry32 + fork(label).
// Setiap konsumen mengambil substream lewat fork(label) supaya konsumen baru tidak
// menggeser angka lama (pola breakwater-v2). Tanpa Math.random, tanpa clock.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashLabel(label) {
  let h = 2166136261;
  for (let i = 0; i < label.length; i++) { h ^= label.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// createSeededRng(seed) -> { next(), fork(label), int(n), pick(arr) }
export function createSeededRng(seed) {
  const base = mulberry32(seed);
  return {
    next: base,
    fork(label) { return mulberry32((seed ^ hashLabel(label)) >>> 0); },
    int(n) { return Math.floor(base() * n); },
    pick(arr) { return arr[Math.floor(base() * arr.length)]; },
  };
}
