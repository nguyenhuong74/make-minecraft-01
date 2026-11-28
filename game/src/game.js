// The rules of a run: the archipelago, the explorer, the gravity state, the blocks carried, the
// shards brought up and the heart-lanterns left. A step advances gravity, the body, a flip from a
// crystal or the player, and the dig or place the mouse asked for; falling past the isles costs a
// heart-lantern, and the sixth shard ends the run in the light.
import {
  BLOCKS, CRYSTAL_REACH, CRYSTAL_REST, HEARTS, HOTBAR, MINE_EVERY, PLACE_EVERY, PLAYER, SHARDS,
  START_CARRIED, SUNORE, TILE, VIEW,
} from './config.js';
import { createGravity } from './gravity.js';
import { createParticles } from './particles.js';
import { createPlayer } from './player.js';
import { createWorld } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const SPAWN_X = 22;
/** The row to look down from when finding the Hearthrock's surface: the first isle sits above it. */
const HEARTH_ROW = 27;
const MESSAGE_TIME = 2.8;

export function createGame(random, audio, sparkRandom = Math.random) {
  const world = createWorld(random);
  const gravity = createGravity();
  const player = createPlayer(world, gravity);
  const particles = createParticles(sparkRandom);
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    shards: 0,
    hearts: HEARTS,
    slot: 0,
    carried: { ...START_CARRIED },
    mined: 0,
    placed: 0,
    flips: 0,
    message: '',
    messageTime: 0,
    shake: 0,
  };
  let mineClock = 0;
  let placeClock = 0;
  let safeSpot = { x: SPAWN_X, y: 0, sign: 1 };

  function say(text) {
    run.message = text;
    run.messageTime = MESSAGE_TIME;
  }

  /** Route a sound to the audio synth when there is one (the screenshot scenes run without). */
  function sound(name) {
    if (audio) audio[name]?.();
  }

  function reset(mode = MODE_TITLE) {
    world.generate();
    gravity.reset();
    particles.clear();
    player.spawn(SPAWN_X, world.topFrom(SPAWN_X, HEARTH_ROW));
    Object.assign(run, {
      mode,
      time: 0,
      shards: 0,
      hearts: HEARTS,
      slot: 0,
      carried: { ...START_CARRIED },
      mined: 0,
      placed: 0,
      flips: 0,
      message: '',
      messageTime: 0,
      shake: 0,
    });
    for (const crystal of world.state.crystals) crystal.rest = 0;
    safeSpot = { x: player.body.x, y: player.body.y, sign: 1 };
    mineClock = 0;
    placeClock = 0;
    snapCamera();
  }

  /** Ease the camera toward the explorer, kept inside the archipelago. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  function snapCamera() {
    follow(1);
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  /** Swap gravity, with the kick, the sound and the sparks a flip deserves. */
  function flip(source = 'key') {
    if (!gravity.flip()) return false;
    const sign = gravity.sign;
    player.kick(sign, PLAYER.flipBoost);
    run.flips += 1;
    const cx = player.body.x + PLAYER.width / 2;
    const cy = player.body.y + PLAYER.height / 2;
    particles.burst(cx, cy, { count: 26, color: sign < 0 ? '#8ff6e4' : '#ffd77a', speed: 7, life: 0.7, size: 3.4, spread: Math.PI * 2 });
    particles.burst(cx, cy, { count: 10, color: '#ffffff', speed: 3, life: 0.5, size: 2 });
    run.shake = Math.max(run.shake, 6);
    sound('flip');
    say(source === 'crystal' ? 'Flip-crystal: the isles turn over' : (sign < 0 ? 'Gravity up — the underside is yours' : 'Gravity down — back to the tops'));
    return true;
  }

  /** A shard comes up: gold sparks, a chime, and the run's goal moves. */
  function takeShard(x, y) {
    run.shards += 1;
    particles.burst(x + 0.5, y + 0.5, { count: 26, color: '#ffd166', speed: 6, life: 1.1, size: 3.6, g: 6, spread: Math.PI * 2 });
    particles.burst(x + 0.5, y + 0.5, { count: 12, color: '#fff6cf', speed: 3, life: 0.8, size: 2 });
    run.shake = Math.max(run.shake, 4);
    sound('shard');
    if (run.shards >= SHARDS) {
      run.mode = MODE_WON;
      say('All six sun-shards!');
      sound('win');
    } else {
      const left = SHARDS - run.shards;
      say(`Sun-shard ${run.shards} of ${SHARDS} — ${left} still hidden`);
    }
  }

  function digAt(cx, cy) {
    if (run.mode !== MODE_PLAY || !player.reaches(cx, cy)) return false;
    const id = world.dig(cx, cy);
    if (id === 0) return false;
    run.mined += 1;
    const block = BLOCKS[id];
    const yieldId = block.yield;
    if (yieldId) run.carried[yieldId] = (run.carried[yieldId] ?? 0) + 1;
    if (id === SUNORE && world.shardAt(cx, cy)) {
      run.carried[yieldId] = Math.max(0, run.carried[yieldId] - 1);
      world.shardAt(cx, cy).got = true;
      takeShard(cx, cy);
    } else {
      particles.burst(cx + 0.5, cy + 0.5, { count: 7, color: block.top, speed: 3.4, life: 0.45, size: 2.6, g: 9 });
      sound('mine');
    }
    run.shake = Math.max(run.shake, 1.6);
    return true;
  }

  function placeAt(cx, cy) {
    if (run.mode !== MODE_PLAY || !player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    const id = HOTBAR[run.slot];
    if ((run.carried[id] ?? 0) <= 0) {
      // A held button retries every step; say it once, not ten times a second.
      const text = `No ${BLOCKS[id].name} carried — mine some first`;
      if (run.message !== text) say(text);
      return false;
    }
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    particles.burst(cx + 0.5, cy + 0.5, { count: 5, color: BLOCKS[id].top, speed: 2.6, life: 0.35, size: 2.4 });
    sound('place');
    return true;
  }

  /** Lose a heart-lantern: the explorer falls past the isles and wakes at the last safe perch. */
  function fallOut() {
    run.hearts -= 1;
    run.shake = 12;
    sound('hurt');
    if (run.hearts <= 0) {
      run.mode = MODE_LOST;
      say('No heart-lanterns left');
      sound('lose');
      return;
    }
    say(`Fell past the isles — ${run.hearts} heart-lantern${run.hearts === 1 ? '' : 's'} left`);
    player.body.x = safeSpot.x;
    player.body.y = safeSpot.y;
    player.body.vx = 0;
    player.body.vy = 0;
    gravity.force(safeSpot.sign);
    snapCamera();
  }

  /**
   * One step of play. `controls` carries `move`, `jump`, `dig` (held), `place` (held), `slot` and
   * the mouse position.
   */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    run.messageTime = Math.max(0, run.messageTime - dt);
    if (run.messageTime === 0) run.message = '';
    gravity.update(dt);
    // Sparks were born last step (or by the flip this one); age them every step, or a burst would
    // hang in the air forever and a long run would keep every chip it ever threw.
    particles.update(dt);
    for (const crystal of world.state.crystals) if (crystal.rest > 0) crystal.rest -= dt;

    const event = player.update(dt, controls.move, controls.jump);
    if (event) sound(event);

    const b = player.body;
    const cx = b.x + PLAYER.width / 2;
    const cy = b.y + PLAYER.height / 2;
    const crystal = world.crystalNear(cx, cy, CRYSTAL_REACH + PLAYER.width / 2);
    if (crystal && crystal.rest <= 0 && run.mode === MODE_PLAY) {
      if (flip('crystal')) crystal.rest = CRYSTAL_REST;
    }

    if (b.grounded && run.mode === MODE_PLAY) {
      safeSpot = { x: b.x - 0.02, y: b.y, sign: gravity.sign };
    }

    if (controls.slot >= 0) run.slot = controls.slot;

    mineClock = Math.max(0, mineClock - dt);
    placeClock = Math.max(0, placeClock - dt);
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig && mineClock === 0) {
      if (digAt(cell.x, cell.y)) mineClock = MINE_EVERY;
    }
    if (controls.place && placeClock === 0) {
      if (placeAt(cell.x, cell.y)) placeClock = PLACE_EVERY;
    }

    if (b.y < -1.6 || b.y > world.height + 1.2 || b.x < -1.6 || b.x > world.width + 1.2) {
      fallOut();
      return;
    }

    run.shake = Math.max(0, run.shake - dt * 30);
    follow(0.14);
  }

  reset(MODE_TITLE);
  return {
    world, player, gravity, particles, run, camera, animTime: 0,
    reset, step, follow, snapCamera, cellAt, digAt, placeAt, flip, fallOut,
    blockName: (id) => BLOCKS[id].name,
  };
}
