// The explorer: a small box that walks the grid, jumps away from whatever surface it stands on and
// is stopped by solid cells on each axis in turn. Gravity's sign comes from the gravity state, so
// the same body walks island tops, hangs from island bellies, and falls up when the world flips.
import { GRAVITY, PLAYER } from './config.js';

export function createPlayer(world, gravity) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, grounded: false, facing: 1 };
  let jumpLatched = false;
  let coyote = 0;
  let jumpBuffer = 0;
  let landed = false;

  function spawn(x, surfaceRow) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = surfaceRow - PLAYER.height - 0.02;
    body.vx = 0;
    body.vy = 0;
    body.grounded = true;
    jumpLatched = false;
    coyote = 0.1;
    jumpBuffer = 0;
  }

  /** Whether the body's box overlaps any solid cell when placed at (x, y). */
  function blocked(x, y) {
    const x0 = Math.floor(x + 1e-4);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y + 1e-4);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  /** Solid ground under the feet, in the direction gravity pulls. */
  function supported() {
    const sign = gravity.sign;
    const probe = sign > 0 ? body.y + PLAYER.height + 0.03 : body.y - 0.03;
    const row = Math.floor(probe);
    const x0 = Math.floor(body.x + 0.02);
    const x1 = Math.floor(body.x + PLAYER.width - 0.02);
    for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, row)) return true;
    return false;
  }

  /**
   * Advance one step: `move` is -1, 0 or 1 and `jump` whether the key is held. Returns 'jump',
   * 'land' or '' for the sound the step should make.
   */
  function update(dt, move, jump) {
    const sign = gravity.sign;
    let event = '';

    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;

    if (!jump) {
      // Letting go while still rising cuts the hop short, so a tap clears one block and a hold
      // clears three: the same press reads differently on a ceiling and a floor.
      if (jumpLatched && body.vy * sign < 0) body.vy *= 0.55;
      jumpLatched = false;
    }
    if (jump && !jumpLatched) {
      jumpLatched = true;
      // Remember the press for a moment: a jump asked for a hair before touching down still counts.
      if (coyote > 0) {
        body.vy = -PLAYER.jump * sign;
        coyote = 0;
        event = 'jump';
      } else {
        jumpBuffer = PLAYER.jumpBuffer;
      }
    }
    jumpBuffer = Math.max(0, jumpBuffer - dt);
    if (jumpBuffer > 0 && coyote > 0) {
      body.vy = -PLAYER.jump * sign;
      coyote = 0;
      jumpBuffer = 0;
      event = 'jump';
    }

    body.vy = Math.max(-PLAYER.maxFall, Math.min(PLAYER.maxFall, body.vy + GRAVITY * sign * dt));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    landed = false;
    if (!blocked(body.x, ny)) {
      body.y = ny;
    } else {
      const falling = body.vy * sign > 0;
      // Snap the leading edge to the face it hit: feet down for a floor, head up for a ceiling,
      // whichever way gravity happens to point.
      if (sign > 0) {
        body.y = falling
          ? Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001
          : Math.floor(ny) + 1;
      } else {
        body.y = falling
          ? Math.floor(ny) + 1
          : Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
      }
      if (falling) {
        landed = body.vy > 3.5;
        event = landed ? 'land' : event;
      }
      body.vy = 0;
    }

    body.grounded = supported();
    if (body.grounded) coyote = 0.09;
    else coyote = Math.max(0, coyote - dt);
    return event;
  }

  /** Nudge the body in the new gravity's direction, so a flip reads as a pull, not a swap. */
  function kick(sign, power) {
    body.vy = sign * power;
    body.grounded = false;
    coyote = 0;
    jumpBuffer = 0;
  }

  /** A cell is within reach of the explorer's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** A cell overlaps the body: no placing a block inside yourself. */
  function overlaps(cx, cy) {
    return cx + 1 > body.x + 0.04 && cx < body.x + PLAYER.width - 0.04
      && cy + 1 > body.y + 0.04 && cy < body.y + PLAYER.height - 0.04;
  }

  return { body, spawn, update, kick, reaches, overlaps, blocked };
}
