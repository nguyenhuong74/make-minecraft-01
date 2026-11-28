// The scenes behind ?shot=start|play|build|end, staged with the game's own rules and state so the
// screenshots are real frames of Fliprock Isles, not mock-ups. Each starts from the same seed and
// ends with the camera settled, so the same URL always paints the same moment.
import { HEARTS, PLAYER, SHARDS, STEP, TILE, VIEW } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

/** Hold the controls for `seconds` of play. */
function play(game, seconds, controls = {}) {
  const empty = { move: 0, jump: false, slot: -1, dig: false, place: false, mouse: { x: 0, y: 0 } };
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, { ...empty, ...controls });
}

/** Put the explorer under the belly of the island above `fromRow`, gravity turned up. */
function standUnder(game, x, fromRow) {
  const bottom = game.world.bottomFrom(x, fromRow);
  if (bottom < 0) return;
  game.gravity.force(-1);
  const b = game.player.body;
  b.x = x + 0.5 - PLAYER.width / 2;
  b.y = bottom + 1.002;
  b.vx = 0;
  b.vy = 0;
  b.grounded = true;
  game.snapCamera();
}

/** Put the explorer on the island at or below `fromRow` in column `x`, gravity down. */
function standOn(game, x, fromRow = 0) {
  const top = game.world.topFrom(x, fromRow);
  if (top < 0) return;
  game.gravity.force(1);
  const b = game.player.body;
  b.x = x + 0.5 - PLAYER.width / 2;
  b.y = top - PLAYER.height - 0.02;
  b.vx = 0;
  b.vy = 0;
  b.grounded = true;
  game.snapCamera();
}

/**
 * Set `game` to the named scene and return the best crossing the screen should show. Unknown names
 * fall back to the title.
 */
export function stageShot(name, game) {
  game.reset(MODE_TITLE);
  game.animTime = 7.4;
  if (name === 'play') {
    game.reset(MODE_PLAY);
    game.animTime = 9.1;
    // Hanging under the high isle, its buried underside shard glowing overhead: the twist's home turf.
    standUnder(game, 26, 12);
    for (const dx of [-2, -1, 2]) game.digAt(26 + dx, game.world.bottomFrom(26 + dx, 12));
    // A shelf built out from the ceiling at chest height, the way a good build now works: clear the
    // stalactites, then lay two courses of cloudstone with a sunstone lamp at the end.
    const base = Math.floor(game.player.body.y);
    for (let x = 27; x <= 30; x += 1) for (let y = base; y <= base + 1; y += 1) game.digAt(x, y);
    game.run.carried[4] = 8;
    game.run.slot = 2;
    for (let x = 27; x <= 30; x += 1) game.placeAt(x, base);
    game.run.slot = 3;
    game.run.carried[5] = 8;
    game.placeAt(28, base + 1);
    // The new slot six in the bar: a mined gloomshroom, laid back onto the belly as a lamp.
    game.run.slot = 4;
    game.run.carried[6] = 3;
    game.placeAt(29, base + 1);
    game.run.slot = 5;
    game.run.carried[9] = 4;
    game.placeAt(30, base + 1);
    game.particles.burst(26.4, base - 1.2, { count: 14, color: '#8ff6e4', speed: 3.4, life: 1.2, size: 3, g: -2 });
    game.run.shards = 3;
    game.run.hearts = 2;
    game.run.time = 138;
    game.run.flips = 4;
    game.run.message = 'Gravity up — the underside is yours';
    game.run.messageTime = 99;
    game.snapCamera();
    // Nudge the frame down a little, so the shelf and the glowing belly shard both sit in view.
    game.camera.y = Math.min(game.world.height * TILE - VIEW.height, game.camera.y + 80);
    const shard = game.world.state.shards.find((s) => s.y < 30 && s.y > 10);
    game.shotMouse = shard
      ? { x: (shard.x + 0.5) * TILE - game.camera.x, y: (shard.y + 0.5) * TILE - game.camera.y }
      : { x: VIEW.width / 2, y: VIEW.height / 2 };
    play(game, 0.05);
    return 0;
  }

  if (name === 'build') {
    game.reset(MODE_PLAY);
    game.animTime = 12.6;
    standOn(game, 38, 27);
    // A cloudstone bridge pushed off the Hearthrock's rim into the void, with a sunstone beacon.
    const row = game.world.topFrom(38, 27) - 1;
    game.run.carried[4] = 6;
    game.run.slot = 2;
    game.placeAt(40, row);
    game.placeAt(41, row);
    game.placeAt(42, row);
    game.placeAt(43, row);
    game.run.carried[9] = 3;
    game.run.slot = 5;
    game.placeAt(43, row - 1);
    game.placeAt(41, row - 1);
    game.digAt(35, game.world.topFrom(35, 27));
    game.digAt(34, game.world.topFrom(34, 27));
    game.digAt(34, game.world.topFrom(34, 27) + 1);
    game.run.shards = 5;
    game.run.hearts = HEARTS;
    game.run.time = 196;
    game.run.flips = 6;
    game.particles.burst(42.5, row - 1.5, { count: 30, color: '#ffd166', speed: 5, life: 1.4, size: 3.4, g: 7 });
    game.particles.burst(42.5, row - 1.5, { count: 10, color: '#fff6cf', speed: 2.4, life: 1, size: 2.2 });
    game.run.message = `Sun-shard 5 of ${SHARDS} — one still hidden`;
    game.run.messageTime = 99;
    game.snapCamera();
    game.shotMouse = { x: 43.5 * TILE - game.camera.x, y: (row - 0.6) * TILE - game.camera.y };
    play(game, 0.05);
    return 0;
  }

  if (name === 'end' || name === 'win') {
    game.reset(MODE_PLAY);
    game.animTime = 15.2;
    standOn(game, 30);
    game.run.mode = MODE_WON;
    game.run.shards = SHARDS;
    game.run.hearts = 2;
    game.run.time = 247;
    game.run.flips = 9;
    game.run.mined = 63;
    game.run.placed = 28;
    game.snapCamera();
    return 0;
  }

  // The title screen, over the Hearthrock where every crossing starts.
  game.animTime = 3.1;
  standOn(game, 20);
  game.run.mode = MODE_TITLE;
  return 0;
}
