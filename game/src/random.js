/**
 * Seeded deterministic pseudo-random generator (Mulberry32) and helpers.
 */

export function createRng(seedValue = 42) {
  let state = (Number(seedValue) >>> 0) || 1;

  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(min, max) {
    return min + nextFloat() * (max - min);
  }

  function intRange(min, maxInclusive) {
    return Math.floor(range(min, maxInclusive + 1));
  }

  function pick(items) {
    if (!items.length) return undefined;
    return items[Math.floor(nextFloat() * items.length)];
  }

  function chance(probability) {
    return nextFloat() < probability;
  }

  return {
    nextFloat,
    range,
    intRange,
    pick,
    chance,
  };
}
