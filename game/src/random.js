// Deterministic seeded randomness: mulberry32 plus the small helpers built on it.
// Every random choice in a run flows through one of these streams so a seed
// always reproduces the same chart, shuffles, and rewards.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.next = mulberry32(this.seed);
    this.calls = 0;
  }
  float() {
    this.calls += 1;
    return this.next();
  }
  // Integer in [min, max], both ends included.
  int(min, max) {
    return min + Math.floor(this.float() * (max - min + 1));
  }
  chance(p) {
    return this.float() < p;
  }
  pick(list) {
    return list[Math.floor(this.float() * list.length)];
  }
  // entries: [{ value, weight }] — returns one value, weight-proportional.
  weighted(entries) {
    let total = 0;
    for (const e of entries) total += e.weight;
    let roll = this.float() * total;
    for (const e of entries) {
      roll -= e.weight;
      if (roll <= 0) return e.value;
    }
    return entries[entries.length - 1].value;
  }
  // Fisher-Yates on a copy; the input array is never mutated.
  shuffled(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.float() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }
  // A child stream derived from this one, so map/combat/reward rolls stay independent.
  fork(tag) {
    let h = this.seed ^ 0x9e3779b9;
    for (let i = 0; i < tag.length; i += 1) {
      h = Math.imul(h ^ tag.charCodeAt(i), 0x85ebca6b);
      h ^= h >>> 13;
    }
    return new Rng(h >>> 0);
  }
}
