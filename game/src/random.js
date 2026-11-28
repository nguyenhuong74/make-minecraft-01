// A small seeded random number generator (mulberry32), plus a stable hash for block texture: the
// same seed gives the same archipelago, which is what makes the screenshot scenes repeatable. The
// hash is stateless on purpose: a block's speckle follows its cell, however the world was built.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A stable 0..1 value for a pair of integers, used to speckle a block, twinkle a star and hatch the
 * sky without storing anything. The two axes are added before a final avalanche so neighbouring
 * cells do not fall into the diagonal streaks a plain xor leaves behind.
 */
export function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/**
 * The same avalanche with a third axis, for a second independent value about one cell: a block's
 * highlight must not sit on a fixed offset from its shadow, or every block shows the same speckle.
 */
export function hash3(x, y, z) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
