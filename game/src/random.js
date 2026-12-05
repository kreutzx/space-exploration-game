// Deterministic seeded random so a seed always builds the same sector.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}
export function pick(random, list) { return list[Math.floor(random() * list.length) % list.length]; }
export function range(random, low, high) { return low + random() * (high - low); }
