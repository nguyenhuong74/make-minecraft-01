// Everything painted over the world: the heart-lanterns, the sun-shard pips, the clock, the gravity
// gauge, the block hotbar and the run's messages, then the title, pause, win and lost cards. The
// renderer owns the canvas; this file owns what the player reads on it.
import { HEARTS, HOTBAR, BLOCKS, SHARDS, VIEW } from './config.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const INK = '#f6f2ff';
const GOLD = '#ffd166';
const TEAL = '#8ff6e4';

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(12, 10, 26, 0.62)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function diamond(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
}

/** One heart-lantern: a little lamp, lit or dark. */
function lantern(ctx, x, y, lit) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 22);
  glow.addColorStop(0, lit ? 'rgba(255, 138, 108, 0.45)' : 'rgba(0, 0, 0, 0)');
  glow.addColorStop(1, 'rgba(255, 138, 108, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 22, y - 22, 44, 44);
  ctx.strokeStyle = lit ? '#ffb08a' : '#5b5468';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - 8, 5, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = lit ? '#ff8a6c' : '#3d3849';
  ctx.beginPath();
  ctx.roundRect(x - 7, y - 5, 14, 15, 4);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(x, y + 2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#191622';
    ctx.beginPath();
    ctx.arc(x, y + 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHud(ctx, game) {
  const run = game.run;

  // Heart-lanterns, top left.
  panel(ctx, 18, 16, 30 + HEARTS * 34, 50, 25);
  for (let i = 0; i < HEARTS; i += 1) lantern(ctx, 42 + i * 34, 42, i < run.hearts);

  // Sun-shard pips, top centre.
  const wide = 96;
  panel(ctx, VIEW.width / 2 - wide, 16, wide * 2, 52, 26);
  ctx.textAlign = 'center';
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = 'rgba(246, 242, 255, 0.66)';
  ctx.fillText('SUN-SHARDS', VIEW.width / 2, 36);
  for (let i = 0; i < SHARDS; i += 1) {
    const x = VIEW.width / 2 - (SHARDS - 1) * 12 + i * 24;
    diamond(ctx, x, 53, 7);
    if (i < run.shards) {
      ctx.fillStyle = GOLD;
      ctx.fill();
      ctx.strokeStyle = '#fff3c4';
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    }
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Clock, top right.
  panel(ctx, VIEW.width - 152, 16, 134, 50, 25);
  ctx.fillStyle = INK;
  ctx.font = `700 22px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(formatTime(run.time), VIEW.width - 34, 49);

  // Gravity gauge under the hearts: which way the isles pull, and the flip's cooldown.
  const up = game.gravity.sign < 0;
  panel(ctx, 18, 76, 196, 44, 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = up ? TEAL : GOLD;
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText(up ? 'GRAVITY ▲ UP' : 'GRAVITY ▼ DOWN', 32, 96);
  const charge = game.gravity.progress;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(32, 103, 108, 5);
  ctx.fillStyle = up ? TEAL : GOLD;
  ctx.fillRect(32, 103, 108 * charge, 5);
  ctx.textAlign = 'right';
  ctx.fillStyle = charge >= 1 ? 'rgba(246, 242, 255, 0.55)' : 'rgba(246, 242, 255, 0.3)';
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText('G  FLIP', 200, 96);
  ctx.textAlign = 'left';

  // Hotbar, bottom centre.
  const slot = 58;
  const total = HOTBAR.length * slot + 12;
  const x0 = VIEW.width / 2 - total / 2;
  panel(ctx, x0, VIEW.height - 84, total, 68, 16);
  HOTBAR.forEach((id, i) => {
    const x = x0 + 8 + i * slot;
    const y = VIEW.height - 78;
    const count = run.carried[id] ?? 0;
    ctx.globalAlpha = count > 0 ? 1 : 0.38;
    ctx.fillStyle = BLOCKS[id].face;
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 8, slot - 16, slot - 22, 6);
    ctx.fill();
    ctx.fillStyle = BLOCKS[id].top;
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 8, slot - 16, 7, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (i === run.slot) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 3, slot - 8, slot - 8, 9);
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.font = `700 10px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), x + 10, y + 16);
    // The count sits on its own dark chip: white-on-cloudstone (and white-on-sunstone) vanished
    // whenever a pale block was in the selected slot, which is exactly when the count matters.
    ctx.fillStyle = 'rgba(9, 7, 18, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x + slot - 38, y + slot - 32, 32, 18, 9);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = count > 0 ? INK : 'rgba(246, 242, 255, 0.5)';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(String(count), x + slot - 22, y + slot - 19);
  });

  // Message over the world.
  if (run.message) {
    ctx.font = `600 17px ${FONT}`;
    const w = ctx.measureText(run.message).width;
    panel(ctx, VIEW.width / 2 - w / 2 - 18, 120, w + 36, 38, 19);
    ctx.fillStyle = GOLD;
    ctx.textAlign = 'center';
    ctx.fillText(run.message, VIEW.width / 2, 145);
  }

  // Controls, bottom left.
  ctx.textAlign = 'left';
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = 'rgba(246, 242, 255, 0.55)';
  ctx.fillText('A / D walk   W jump   G flip   left click mine   right click place   1–6 blocks   wheel scrolls   R restart', 20, VIEW.height - 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(246, 242, 255, 0.42)';
  ctx.fillText(`${run.flips} flips`, VIEW.width - 20, VIEW.height - 16);
}

function dim(ctx, alpha = 0.55) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, `rgba(12, 9, 26, ${alpha})`);
  grad.addColorStop(0.55, `rgba(12, 9, 26, ${alpha * 0.82})`);
  grad.addColorStop(1, `rgba(12, 9, 26, ${alpha * 1.15})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function cardFrame(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16, 12, 34, 0.84)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  return { x, y, w, h };
}

export function drawScreen(ctx, game, best) {
  const run = game.run;
  if (run.mode === 'title') {
    dim(ctx, 0.4);
    const card = cardFrame(ctx, 40, 16, 760, 300);
    const cx = card.x + card.w / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = TEAL;
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText('A GRAVITY-FLIPPED VOXEL SANDBOX', cx, card.y + 34);
    ctx.font = `900 62px ${FONT}`;
    ctx.fillStyle = INK;
    ctx.shadowColor = 'rgba(143, 246, 228, 0.55)';
    ctx.shadowBlur = 26;
    ctx.fillText('FLIPROCK ISLES', cx, card.y + 98);
    ctx.shadowBlur = 0;
    ctx.fillStyle = GOLD;
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText('Six sun-shards hide across the floating isles:', cx, card.y + 134);
    ctx.fillText('three on the tops, three under the bellies.', cx, card.y + 156);
    ctx.fillStyle = 'rgba(246, 242, 255, 0.9)';
    ctx.font = `500 15px ${FONT}`;
    ctx.fillText('Mine and build on both faces. Press G (or touch a flip-crystal) to fall up.', cx, card.y + 186);
    ctx.fillStyle = 'rgba(246, 242, 255, 0.64)';
    ctx.font = `500 13px ${FONT}`;
    ctx.fillText('A / D walk    W jump    G flip gravity    left click mine    right click place', cx, card.y + 212);
    ctx.fillText('1–6 choose a block    R restart    ·    fall past the isles and a heart-lantern goes out', cx, card.y + 232);
    const pulse = 0.55 + Math.sin(game.animTime * 3.4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = GOLD;
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText('PRESS SPACE  ·  LAND ON THE HEARTHROCK', cx, card.y + 276);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = 'rgba(246, 242, 255, 0.55)';
      ctx.font = `600 13px ${FONT}`;
      ctx.fillText(`Best crossing ${formatTime(best)}`, cx, card.y + 296);
    }
    return;
  }
  if (run.mode === 'paused') {
    dim(ctx, 0.55);
    const card = cardFrame(ctx, VIEW.width / 2 - 210, 250, 420, 190);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `800 42px ${FONT}`;
    ctx.fillText('PAUSED', VIEW.width / 2, card.y + 74);
    ctx.fillStyle = 'rgba(246, 242, 255, 0.7)';
    ctx.font = `500 15px ${FONT}`;
    ctx.fillText('Press P to keep walking', VIEW.width / 2, card.y + 118);
    ctx.fillText('R starts a fresh archipelago', VIEW.width / 2, card.y + 144);
    return;
  }
  if (run.mode === 'won') {
    dim(ctx, 0.6);
    const card = cardFrame(ctx, VIEW.width / 2 - 350, 150, 700, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = `900 52px ${FONT}`;
    ctx.shadowColor = 'rgba(255, 209, 102, 0.6)';
    ctx.shadowBlur = 24;
    ctx.fillText('THE ISLES ARE LIT', VIEW.width / 2, card.y + 92);
    ctx.shadowBlur = 0;
    ctx.fillStyle = INK;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('All six sun-shards brought up, from both faces of the world.', VIEW.width / 2, card.y + 142);
    ctx.fillStyle = TEAL;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(formatTime(run.time), VIEW.width / 2, card.y + 208);
    ctx.fillStyle = 'rgba(246, 242, 255, 0.78)';
    ctx.font = `500 16px ${FONT}`;
    ctx.fillText(`${run.mined} blocks mined · ${run.placed} placed · ${run.flips} gravity flips · ${run.hearts} heart-lantern${run.hearts === 1 ? '' : 's'} left`, VIEW.width / 2, card.y + 250);
    if (best > 0) {
      ctx.fillStyle = 'rgba(246, 242, 255, 0.55)';
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText(`Best crossing ${formatTime(best)}`, VIEW.width / 2, card.y + 280);
    }
    const pulse = 0.6 + Math.sin(game.animTime * 3.4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = GOLD;
    ctx.font = `800 21px ${FONT}`;
    ctx.fillText('PRESS R TO WALK A NEW ARCHIPELAGO', VIEW.width / 2, card.y + 340);
    ctx.globalAlpha = 1;
    return;
  }
  if (run.mode === 'lost') {
    dim(ctx, 0.66);
    const card = cardFrame(ctx, VIEW.width / 2 - 330, 170, 660, 360);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8a6c';
    ctx.font = `900 50px ${FONT}`;
    ctx.fillText('THE LANTERNS ARE OUT', VIEW.width / 2, card.y + 92);
    ctx.fillStyle = INK;
    ctx.font = `600 21px ${FONT}`;
    ctx.fillText(run.message || 'The isles kept the rest of the light.', VIEW.width / 2, card.y + 142);
    ctx.fillStyle = GOLD;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(`${run.shards} of ${SHARDS} sun-shards · ${formatTime(run.time)}`, VIEW.width / 2, card.y + 208);
    ctx.fillStyle = 'rgba(246, 242, 255, 0.72)';
    ctx.font = `500 15px ${FONT}`;
    ctx.fillText('Carry blocks across the flip: a bridge built on one face can catch you on the other.', VIEW.width / 2, card.y + 252);
    const pulse = 0.6 + Math.sin(game.animTime * 3.4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = GOLD;
    ctx.font = `800 21px ${FONT}`;
    ctx.fillText('PRESS R TO TRY AGAIN', VIEW.width / 2, card.y + 316);
    ctx.globalAlpha = 1;
  }
}
