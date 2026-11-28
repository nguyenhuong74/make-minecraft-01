// The floating archipelago: which cells hold which block, each island's jagged top and belly, the
// sun-ore that hides a shard, and the flip-crystals that hang off both faces of a specific island.
// Reading and writing cells, digging and placing are here too; nothing of the player, the score or
// the camera lives in this file.
import {
  AIR, BLOCKS, CLOUDSTONE, DEEPSTONE, GLOOMROCK, GLOOMSHROOM, MOSSROCK, PEBBLE, SHARDS, SUNORE,
  WORLD,
} from './config.js';

/**
 * Nine islands: three stacked pairs, a low shelf and two cloud perches. `top` is the row of the
 * island's highest solid cell at its middle, `depth` how many rows hang below it. Order matters: the
 * first six carry the shards, one per island, tops and bellies alternating.
 */
const ISLANDS = [
  { x: 8, top: 30, width: 32, depth: 10, kind: 'moss' },
  { x: 46, top: 33, width: 20, depth: 9, kind: 'moss' },
  { x: 72, top: 40, width: 26, depth: 9, kind: 'moss' },
  { x: 14, top: 12, width: 24, depth: 8, kind: 'moss' },
  { x: 48, top: 17, width: 22, depth: 7, kind: 'moss' },
  { x: 76, top: 23, width: 20, depth: 7, kind: 'moss' },
  { x: 28, top: 56, width: 22, depth: 8, kind: 'moss' },
  { x: 62, top: 50, width: 8, depth: 2, kind: 'cloud' },
  { x: 100, top: 8, width: 6, depth: 2, kind: 'cloud' },
];

/**
 * Where the flip-crystals hang: island, a fraction of its width, and -1 on a top or 1 under a belly.
 * The first one sits well west of the spawn column (x 22), so the opening walk never turns the world
 * over by itself: the first flip belongs to the player. They are still close enough to find in the
 * first few seconds, and the belly crystals give every underside a way back up.
 */
const CRYSTAL_SPOTS = [
  [0, 0.16, -1], [0, 0.72, -1], [1, 0.5, -1], [2, 0.55, -1],
  [0, 0.35, 1], [1, 0.45, 1], [2, 0.5, 1], [3, 0.5, 1],
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = { islands: [], shards: [], crystals: [] };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => inside(x, y) && BLOCKS[cells[index(x, y)]].solid;

  /** Build one island column by column, its rim thinning to a point so it reads as floating rock. */
  function buildIsland(island) {
    const cloud = island.kind === 'cloud';
    const record = { ...island, left: island.x, right: island.x + island.width - 1, columns: [] };
    state.islands.push(record);
    let jag = 0;
    for (let i = 0; i < island.width; i += 1) {
      const x = island.x + i;
      jag += (random() - 0.5) * 0.8;
      jag = clamp(jag, -2, 2);
      const rim = Math.max(0, 3 - Math.min(i, island.width - 1 - i));
      const top = Math.round(island.top + jag + rim * 0.5);
      const depth = Math.max(2, island.depth - rim * 3 + Math.round((random() - 0.5) * 1.4));
      const bottom = top + depth;
      for (let y = top; y <= bottom; y += 1) {
        const fromTop = y - top;
        const fromBottom = bottom - y;
        let id;
        if (cloud) id = CLOUDSTONE;
        else if (fromTop === 0) id = MOSSROCK;
        else if (fromTop <= 2) id = PEBBLE;
        else if (fromBottom === 0) id = random() < 0.48 ? GLOOMSHROOM : GLOOMROCK;
        else if (fromBottom === 1) id = random() < 0.2 ? GLOOMSHROOM : GLOOMROCK;
        else if (fromBottom === 2) id = random() < 0.08 ? GLOOMSHROOM : DEEPSTONE;
        else id = DEEPSTONE;
        set(x, y, id);
      }
      // Now and then a glowing stalactite hangs off the belly, so the underside has a silhouette.
      let realBottom = bottom;
      if (!cloud && random() < 0.1) {
        const drip = 1 + Math.floor(random() * 2);
        for (let k = 1; k <= drip; k += 1) set(x, bottom + k, k === drip ? GLOOMSHROOM : GLOOMROCK);
        realBottom = bottom + drip;
      }
      record.columns.push({ x, top, bottom, realBottom });
    }
  }

  /** Bury one sun-ore shard in a solid cell, with a couple of plain sun-ore cells beside it. */
  function buryShard(x, y) {
    if (!solid(x, y)) return false;
    set(x, y, SUNORE);
    state.shards.push({ x, y, got: false });
    for (const dx of [-2, -1, 1, 2]) {
      if (solid(x + dx, y) && get(x + dx, y) !== SUNORE && random() < 0.55) set(x + dx, y, SUNORE);
    }
    return true;
  }

  /** Hang a flip-crystal just off a column's top or belly; one crystal to a cell, so a walker never
   * trips two at once and flips twice. */
  function hangCrystal(x, side, column) {
    const y = side === -1 ? column.top - 1 : column.realBottom + 1;
    if (y < 1 || y > h - 2 || solid(x, y)) return;
    if (state.crystals.some((c) => c.x === x && c.y === y)) return;
    state.crystals.push({ x, y, side, rest: 0 });
  }

  function generate() {
    cells.fill(AIR);
    state.islands.length = 0;
    state.shards.length = 0;
    state.crystals.length = 0;
    for (const island of ISLANDS) buildIsland(island);

    // Three shards under a top, three under a belly: one per island, alternating by order.
    state.islands.slice(0, 6).forEach((island, i) => {
      const fromTop = i % 2 === 0;
      const cols = island.columns;
      const lo = Math.min(4, cols.length - 1);
      const hi = Math.max(lo + 1, cols.length - 4);
      for (let tries = 0; tries < 12; tries += 1) {
        const col = cols[lo + Math.floor(random() * (hi - lo))] ?? cols[Math.floor(cols.length / 2)];
        const y = fromTop ? col.top + 3 : col.bottom - 3;
        if (buryShard(col.x, y)) break;
      }
    });

    for (const [islandIndex, fraction, side] of CRYSTAL_SPOTS) {
      const island = state.islands[islandIndex];
      const col = island.columns[Math.min(island.columns.length - 1, Math.floor(island.columns.length * fraction))];
      hangCrystal(col.x, side, col);
    }
  }

  /** Dig a cell; returns the block that was there, or AIR when there was nothing to dig. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || !BLOCKS[id].solid || BLOCKS[id].yield === 0) return AIR;
    set(x, y, AIR);
    return id;
  }

  /** Place a block in an empty cell; false when the cell is taken, outside the world, or the block
   * is not one the explorer can lay (air and the world's own glows stay out of the hotbar). */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    if (id === AIR || !BLOCKS[id]?.solid) return false;
    set(x, y, id);
    return true;
  }

  /** The shard buried at a cell, if any and not yet taken. */
  function shardAt(x, y) {
    return state.shards.find((s) => !s.got && s.x === x && s.y === y) ?? null;
  }

  /** The first solid row at or below `fromY`: an island's own surface, even with isles overhead. */
  function topFrom(x, fromY) {
    for (let y = Math.max(0, fromY); y < h; y += 1) if (solid(x, y)) return y;
    return -1;
  }
  /** The lowest solid row of the island found at or below `fromY`: its belly, not the isle below. */
  function bottomFrom(x, fromY) {
    let y = Math.max(0, fromY);
    while (y < h && !solid(x, y)) y += 1;
    if (y >= h) return -1;
    let last = y;
    while (y < h && solid(x, y)) {
      last = y;
      y += 1;
    }
    return last;
  }

  function crystalNear(x, y, reach) {
    let best = null;
    let bestD = Infinity;
    for (const c of state.crystals) {
      const d = Math.hypot(c.x + 0.5 - x, c.y + 0.5 - y);
      if (d < reach && d < bestD) {
        best = c;
        bestD = d;
      }
    }
    return best;
  }

  generate();
  return {
    state, cells, width: w, height: h,
    inside, get, set, solid, dig, place, shardAt, topFrom, bottomFrom, crystalNear, generate,
  };
}
