// EMBER DASH — small seeded random number generator.
// mulberry32: tiny, fast, deterministic. The game uses it for the starfield
// and for the staged screenshot scenes, so a screenshot URL with a seed
// always renders the same arrangement.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

export function angle(rng) {
  return rng() * Math.PI * 2;
}
