// Every tuning number of Fliprock Isles in one place: the size of the floating archipelago, the
// block kinds and their faces, the explorer's body, gravity and reach, and the rules' timings.
// One tile is the unit of length; one second the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface in pixels; the canvas is scaled to fit the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 34;
/** The depth of the fake-isometric lip drawn on each block, in pixels. */
export const LIP = 7;
/** The archipelago, in tiles. Nothing outside it exists: falling past its edge costs a heart. */
export const WORLD = { width: 112, height: 72 };

/** Gravity's pull, in tiles per second squared. It points down, or up while inverted. */
export const GRAVITY = 34;
/** Seconds between two gravity flips. */
export const FLIP_COOLDOWN = 0.3;
/** Seconds one mining click takes to clear a block. */
export const MINE_EVERY = 0.1;
/** Seconds between two blocks laid by a held right button: a little longer than mining, so a wall
 * goes up at a readable pace. */
export const PLACE_EVERY = 0.13;
/** Sun-shards to bring home, and how many heart-lanterns a run starts with. */
export const SHARDS = 6;
export const HEARTS = 3;

export const AIR = 0;
export const MOSSROCK = 1;
export const PEBBLE = 2;
export const DEEPSTONE = 3;
export const CLOUDSTONE = 4;
export const GLOOMROCK = 5;
export const GLOOMSHROOM = 6;
export const FLIPCRYSTAL = 7;
export const SUNORE = 8;
export const SUNSTONE = 9;

/**
 * Each block kind: its name, the colours of its lit top and its front face, whether it is solid,
 * whether it glows, and what a mined block turns into (0 when it cannot be dug).
 */
export const BLOCKS = [
  { name: 'air', top: null, face: null, solid: false, glow: false, yield: 0 },
  { name: 'mossrock', top: '#7fbb55', face: '#4c7c3a', solid: true, glow: false, yield: MOSSROCK },
  { name: 'pebble', top: '#a0805c', face: '#6f5540', solid: true, glow: false, yield: PEBBLE },
  { name: 'deepstone', top: '#7c8796', face: '#515b68', solid: true, glow: false, yield: DEEPSTONE },
  { name: 'cloudstone', top: '#e6edf8', face: '#b3c3da', solid: true, glow: false, yield: CLOUDSTONE },
  { name: 'gloomrock', top: '#5b4a75', face: '#3a3050', solid: true, glow: false, yield: GLOOMROCK },
  { name: 'gloomshroom', top: '#b184ff', face: '#6a3fb0', solid: true, glow: true, yield: GLOOMSHROOM },
  { name: 'flipcrystal', top: '#8ff6e4', face: '#2f9c93', solid: true, glow: true, yield: 0 },
  { name: 'sunore', top: '#ffd77a', face: '#c98a22', solid: true, glow: true, yield: SUNSTONE },
  { name: 'sunstone', top: '#ffcf6b', face: '#d99a2c', solid: true, glow: true, yield: SUNSTONE },
];

/** The blocks a run can place, in hotbar order (keys 1 to 6, or the mouse wheel). Gloomshroom is in
 * the bar on purpose: it is what an underside is made of, so mining a belly hands you the lamp you
 * need to build back onto it instead of an item that only fills a counter. */
export const HOTBAR = [MOSSROCK, PEBBLE, CLOUDSTONE, GLOOMROCK, GLOOMSHROOM, SUNSTONE];

/** What the explorer carries at the start of a run. */
export const START_CARRIED = {
  [MOSSROCK]: 14, [PEBBLE]: 6, [CLOUDSTONE]: 0, [GLOOMROCK]: 0, [GLOOMSHROOM]: 0, [SUNSTONE]: 0,
};

export const PLAYER = {
  width: 0.72,
  height: 1.62,
  speed: 6.4,
  jump: 11.6,
  /** Long enough to reach the shard three cells inside a belly from the ledge below it. */
  reach: 5.2,
  /** The fastest either way the body may fall; it also caps a flip's kick. */
  maxFall: 34,
  flipBoost: 7.5,
  /** Seconds a jump pressed just before landing is still honoured, so the walk stays forgiving. */
  jumpBuffer: 0.12,
};

/** How far right or left of its column a flip-crystal reaches out to catch a walker, in tiles. */
export const CRYSTAL_REACH = 0.62;
/** Seconds a flip-crystal rests before it can flip gravity again. */
export const CRYSTAL_REST = 1.4;

export const BEST_KEY = 'fliprock-isles-best';
