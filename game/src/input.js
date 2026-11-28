// Keyboard and mouse for a desktop browser: A/D or arrows walk, W or Space jumps away from the
// surface underfoot, G flips gravity, 1–6 (or the wheel) picks a block, R restarts, P pauses, M
// mutes. Left button mines, right button places. One-shot presses are queued as bit flags and read
// once by the loop.
//
// The wheel needs the slot the game is actually on, so the loop reports it back with setSlot(); the
// first notch then steps to the next slot instead of jumping to whichever one the sentinel happened
// to neighbour.
import { HOTBAR } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FLIP = 4;
export const ACTION_RESTART = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, dig: false, place: false };
  // A press is also latched as a one-shot, so a click that opens and closes between two simulation
  // steps still mines or places instead of being missed.
  let digOnce = false;
  let placeOnce = false;
  let actions = 0;
  let slot = -1;
  // The game's current slot, mirrored here so the wheel is relative to what the player sees.
  let currentSlot = 0;

  function toView(event) {
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(box.width / view.width, box.height / view.height);
    const ox = (box.width - view.width * scale) / 2;
    const oy = (box.height - view.height * scale) / 2;
    mouse.x = Math.max(0, Math.min(view.width, (event.clientX - box.left - ox) / scale));
    mouse.y = Math.max(0, Math.min(view.height, (event.clientY - box.top - oy) / scale));
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'Enter'].includes(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if (['KeyP', 'Escape'].includes(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    if (event.code === 'KeyG' && !event.repeat) actions |= ACTION_FLIP;
    if (event.code === 'KeyR' && !event.repeat) actions |= ACTION_RESTART;
    if (event.code === 'KeyM' && !event.repeat) actions |= ACTION_MUTE;
    if (/^Digit[1-6]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.dig = false;
    mouse.place = false;
    digOnce = false;
    placeOnce = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', toView);
  canvas.addEventListener('pointerdown', (event) => {
    toView(event);
    if (event.button === 0) {
      mouse.dig = true;
      digOnce = true;
      actions |= ACTION_CONFIRM;
    }
    if (event.button === 2) {
      mouse.place = true;
      placeOnce = true;
    }
    canvas.setPointerCapture?.(event.pointerId);
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.dig = false;
    if (event.button === 2) mouse.place = false;
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const n = HOTBAR.length;
    slot = (currentSlot + (event.deltaY > 0 ? 1 : n - 1)) % n;
    currentSlot = slot;
  }, { passive: false });

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeSlot() {
      const taken = slot;
      slot = -1;
      if (taken >= 0) currentSlot = taken;
      return taken;
    },
    /** Keep the wheel's idea of the slot in step with the game's. */
    setSlot(index) {
      if (Number.isInteger(index) && index >= 0 && index < HOTBAR.length) currentSlot = index;
    },
    takeClicks() {
      const clicks = { dig: mouse.dig || digOnce, place: mouse.place || placeOnce };
      digOnce = false;
      placeOnce = false;
      return clicks;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
