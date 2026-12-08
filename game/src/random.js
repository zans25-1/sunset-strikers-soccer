// Seeded random numbers (mulberry32). The match uses one fixed seed so a
// staged screenshot and a replayed kickoff always set up the same way;
// nothing in the game reads the wall clock or Math.random for gameplay.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a value in [min, max) from a seeded generator.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one item from an array with a seeded generator.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
