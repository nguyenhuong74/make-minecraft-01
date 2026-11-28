// The one rule the whole game bends: gravity's sign. A flip swaps down for up (or back), starts a
// short cooldown so a single tap cannot spin the world, and is the only place that sign changes.
import { FLIP_COOLDOWN } from './config.js';

export function createGravity() {
  let sign = 1;
  let cooldown = 0;

  function update(dt) {
    if (cooldown > 0) cooldown = Math.max(0, cooldown - dt);
  }

  /** Swap gravity; false while the cooldown still holds. */
  function flip() {
    if (cooldown > 0) return false;
    sign = -sign;
    cooldown = FLIP_COOLDOWN;
    return true;
  }

  function reset() {
    sign = 1;
    cooldown = 0;
  }

  /**
   * Put gravity back the way a respawn or a staged scene needs it, without a flip's sound or kick.
   * A no-op when it already points that way: waking on the same face should not cost the player the
   * next G press.
   */
  function force(value) {
    const next = value < 0 ? -1 : 1;
    if (next === sign) return;
    sign = next;
    cooldown = FLIP_COOLDOWN;
  }

  return {
    update,
    flip,
    reset,
    force,
    get sign() {
      return sign;
    },
    get ready() {
      return cooldown <= 0;
    },
    /** How far the flip has recovered, 0 just after a flip to 1 when it is ready again. */
    get progress() {
      return FLIP_COOLDOWN <= 0 ? 1 : Math.min(1, 1 - cooldown / FLIP_COOLDOWN);
    },
    get cooldown() {
      return cooldown;
    },
  };
}
