// Seeded RNG (mulberry32) so a ?seed= always replays the same battle,
// which is what makes the screenshot scenes deterministic.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return {
    next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(n) { return Math.floor(this.next() * n); },
    // A 1..100 combat roll; a hit needs roll <= hitChance.
    roll100() { return 1 + this.int(100); },
  };
}

export function seedFromQuery() {
  const q = new URLSearchParams(location.search);
  const s = Number(q.get('seed'));
  return Number.isFinite(s) && s > 0 ? Math.floor(s) : 1;
}
