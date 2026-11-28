// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps and
// the renderer paints what is there. Title, play, paused, won and lost are the five screens.
//
// ?seed=N fixes the archipelago. ?shot=start|play|build|end (with &seed=N) stages that scene, paints
// it twice and sets window.__shotReady for a screenshot instead of running the loop.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import {
  ACTION_CONFIRM, ACTION_FLIP, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const audio = shot ? null : createAudio();
// The archipelago and its sparks draw from separate streams, so a burst of chips never shifts the
// isles a restart generates.
const game = createGame(createRandom(seed), audio, createRandom(seed ^ 0x2c1b3d4f));
// A handle for the browser's console and for the screenshot harness.
window.__fliprock = game;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function runShot(name) {
  const best = stageShot(name, game);
  const mouse = game.shotMouse ?? { x: VIEW.width / 2, y: VIEW.height / 2 };
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  window.__fliprockInput = input;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function startRun() {
    game.reset(MODE_PLAY);
    input.takeClicks();
    audio?.resume();
  }

  function rememberBest() {
    if (game.run.mode === MODE_WON && (best === 0 || game.run.time < best)) {
      best = Math.floor(game.run.time);
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // Storage can be off: the best crossing then lasts this visit only.
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    accumulator += dt;
    last = now;
    game.animTime += dt;

    const actions = input.takeActions();
    const { run } = game;
    if (actions & ACTION_MUTE) {
      const muted = audio?.toggleMute();
      game.run.message = muted ? 'Sound off' : 'Sound on';
      game.run.messageTime = 1.4;
    }
    if (actions & ACTION_RESTART) {
      startRun();
    } else if (actions & ACTION_FLIP && run.mode === MODE_PLAY) {
      game.flip('key');
    }
    if (actions & ACTION_CONFIRM) {
      if (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST) startRun();
      else if (run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    } else if (actions & ACTION_PAUSE) {
      if (run.mode === MODE_PLAY) run.mode = MODE_PAUSED;
      else if (run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    }

    while (accumulator >= STEP) {
      const clicks = input.takeClicks();
      const before = run.mode;
      game.step(STEP, {
        move: input.move(),
        jump: input.jump(),
        slot: input.takeSlot(),
        dig: clicks.dig,
        place: clicks.place,
        mouse: input.mouse,
      });
      if (before === MODE_PLAY && run.mode === MODE_WON) rememberBest();
      accumulator -= STEP;
    }
    // Tell the wheel which slot the game is on, so its next notch steps by one from here.
    input.setSlot(run.slot);
    renderer.draw(game, input.mouse, best);
  }

  // Leaving the tab, or the window, mid-run stops the clock instead of letting the explorer fall.
  function pauseAway() {
    if (game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAway();
  });
  window.addEventListener('blur', pauseAway);
  window.addEventListener('pointerdown', () => audio?.resume(), { once: true });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
