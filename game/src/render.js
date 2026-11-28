// Drawing the world: a dusk sky that turns over with gravity, parallax cloud bands, the floating
// blocks (each with a lit top lip and a shaded right face, so the grid reads as voxels), glowing
// ores and flip-crystals, the explorer, sparks and the aim bracket. The HUD and the cards live in
// hud.js; this file paints the archipelago and its actors.
import {
  BLOCKS, GLOOMSHROOM, LIP, MOSSROCK, PLAYER, SUNORE, TILE, VIEW,
} from './config.js';
import { MODE_PLAY } from './game.js';
import { drawHud, drawScreen } from './hud.js';
import { hash2, hash3 } from './random.js';

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const skies = {};
  const glows = {};
  let vignette = null;

  function glowSprite(color) {
    if (glows[color]) return glows[color];
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const rad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rad.addColorStop(0, color);
    rad.addColorStop(0.45, color.replace(/[\d.]+\)$/, '0.35)'));
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, 64, 64);
    glows[color] = c;
    return c;
  }

  function skyGradient(up) {
    const key = up ? 'up' : 'down';
    if (!skies[key]) {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
      if (up) {
        grad.addColorStop(0, '#2b1f45');
        grad.addColorStop(0.38, '#5a3f72');
        grad.addColorStop(0.7, '#a86a7c');
        grad.addColorStop(1, '#ffc48a');
      } else {
        grad.addColorStop(0, '#121731');
        grad.addColorStop(0.42, '#38325f');
        grad.addColorStop(0.72, '#8a5f86');
        grad.addColorStop(1, '#f0a06a');
      }
      skies[key] = grad;
    }
    return skies[key];
  }

  function drawSky(game) {
    const up = game.gravity.sign < 0;
    const anim = game.animTime || 0;
    ctx.fillStyle = skyGradient(up);
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // Stars, faint and fixed to the upper half of the sky whichever way it is turned.
    for (let i = 0; i < 90; i += 1) {
      const sx = hash2(i, 3) * VIEW.width;
      const sy = hash2(i, 9) * VIEW.height * 0.6;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(anim * 0.6 + i));
      ctx.globalAlpha = 0.25 + hash2(i, 17) * 0.5 * tw;
      ctx.fillStyle = i % 7 === 0 ? '#ffe6a8' : '#dfe6ff';
      const r = i % 11 === 0 ? 1.8 : 1.1;
      ctx.fillRect(sx, up ? VIEW.height - sy : sy, r, r);
    }
    ctx.globalAlpha = 1;

    // Two cloud bands drifting at different depths.
    const cam = game.camera;
    for (let band = 0; band < 2; band += 1) {
      const speed = band === 0 ? 0.08 : 0.18;
      const yBase = band === 0 ? VIEW.height * 0.18 : VIEW.height * 0.46;
      const alpha = band === 0 ? 0.1 : 0.07;
      const drift = (anim * (6 + band * 5)) - cam.x * speed;
      ctx.fillStyle = `rgba(255, 236, 214, ${alpha})`;
      for (let i = 0; i < 7; i += 1) {
        const w = 180 + hash2(i, band) * 200;
        const span = VIEW.width + 400;
        const cx = ((((i * 233 + drift) % span) + span) % span) - 200;
        const cy = yBase + hash2(i + band * 20, 5) * 120 - cam.y * speed;
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.5, 20 + hash2(i, band + 3) * 14, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + w * 0.22, cy - 12, w * 0.32, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // A far archipelago silhouette, slower than the blocks.
    ctx.fillStyle = up ? 'rgba(48, 30, 56, 0.35)' : 'rgba(38, 28, 62, 0.4)';
    for (let i = 0; i < 5; i += 1) {
      const w = 150 + hash2(i, 31) * 220;
      const cx = ((i * 300 - cam.x * 0.12) % (VIEW.width + 400) + VIEW.width + 400) % (VIEW.width + 400) - 200;
      const cy = 210 + hash2(i, 41) * 220 - cam.y * 0.12;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.5, 13 + hash2(i, 47) * 10, 0, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy + 40, w * 0.34, 8, 0, Math.PI, 0);
      ctx.fill();
    }
  }

  function drawVignette() {
    if (!vignette) {
      vignette = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.25, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.78);
      vignette.addColorStop(0, 'rgba(8, 6, 18, 0)');
      vignette.addColorStop(1, 'rgba(8, 6, 18, 0.45)');
    }
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawBlock(id, sx, sy, x, y, anim, covered) {
    const b = BLOCKS[id];
    if (b.glow) {
      const tint = id === GLOOMSHROOM ? 'rgba(177, 132, 255, 0.9)' : 'rgba(255, 209, 102, 0.9)';
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.12 * Math.sin(anim * 2 + x);
      ctx.drawImage(glowSprite(tint), sx - 22, sy - 22, TILE + 44, TILE + 44);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.fillStyle = b.face;
    ctx.fillRect(sx, sy, TILE, TILE);

    // The lit top lip, and the shaded right face that gives the block its depth. A block with a
    // solid neighbour overhead needs no lip: that neighbour's own face is painted over it anyway.
    if (!covered) {
      ctx.fillStyle = b.top;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + TILE, sy);
      ctx.lineTo(sx + TILE + LIP, sy - LIP);
      ctx.lineTo(sx + LIP, sy - LIP);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.moveTo(sx + TILE, sy);
    ctx.lineTo(sx + TILE + LIP, sy - LIP);
    ctx.lineTo(sx + TILE + LIP, sy + TILE - LIP);
    ctx.lineTo(sx + TILE, sy + TILE);
    ctx.closePath();
    ctx.fill();

    const h = hash2(x, y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.fillRect(sx + 4 + ((h * 61) % 18 | 0), sy + 9 + ((h * 97) % 16 | 0), 4, 3);
    // A second, independent value: a highlight locked to the shadow's offset made every block in a
    // row wear the same two flecks.
    const h3 = hash3(x, y, 7);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(sx + 7 + ((h3 * 37) % 17 | 0), sy + 15 + ((h3 * 53) % 12 | 0), 3, 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(sx, sy + TILE - 2, TILE, 2);

    if (id === MOSSROCK) {
      ctx.strokeStyle = 'rgba(198, 240, 150, 0.55)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i += 1) {
        const gx = sx + 6 + i * 10;
        ctx.beginPath();
        ctx.moveTo(gx, sy - 1);
        ctx.lineTo(gx + 2, sy - 6 - (i % 2) * 2);
        ctx.stroke();
      }
    }
    if (id === GLOOMSHROOM) {
      ctx.fillStyle = 'rgba(232, 214, 255, 0.85)';
      for (let i = 0; i < 3; i += 1) {
        const gx = sx + 8 + ((h * (13 + i * 7)) % 20 | 0);
        const gy = sy + 8 + ((h * (29 + i * 5)) % 18 | 0);
        ctx.beginPath();
        ctx.arc(gx, gy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (id === SUNORE) {
      const pulse = 0.5 + 0.5 * Math.sin(anim * 3 + x * 0.7);
      ctx.strokeStyle = `rgba(255, 245, 200, ${0.35 + pulse * 0.5})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx + TILE / 2, sy + 9);
      ctx.lineTo(sx + TILE - 9, sy + TILE / 2);
      ctx.lineTo(sx + TILE / 2, sy + TILE - 9);
      ctx.lineTo(sx + 9, sy + TILE / 2);
      ctx.closePath();
      ctx.stroke();
    }
  }

  function drawWorld(game) {
    const { world, camera } = game;
    const anim = game.animTime || 0;
    const x0 = Math.max(0, Math.floor(camera.x / TILE) - 1);
    const x1 = Math.min(world.width - 1, Math.floor((camera.x + VIEW.width) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(camera.y / TILE) - 1);
    const y1 = Math.min(world.height - 1, Math.floor((camera.y + VIEW.height) / TILE) + 1);
    for (let y = y1; y >= y0; y -= 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (!id) continue;
        drawBlock(id, x * TILE - camera.x, y * TILE - camera.y, x, y, anim, world.solid(x, y - 1));
      }
    }
  }

  /**
   * Slow dust that drifts the way gravity points. It is the cheapest way to make a flip read as the
   * world turning over rather than the camera tilting: the specks reverse before the body lands.
   */
  function drawMotes(game) {
    const anim = game.animTime || 0;
    const cam = game.camera;
    const down = game.gravity.sign > 0;
    const spanY = VIEW.height + 120;
    const spanX = VIEW.width + 80;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i += 1) {
      const speed = 14 + hash2(i, 65) * 22;
      const dy = (down ? 1 : -1) * anim * speed;
      const y = ((((hash2(i, 71) * spanY + dy - cam.y * 0.3) % spanY) + spanY) % spanY) - 60;
      const x = ((((hash2(i, 83) * spanX - cam.x * 0.2) % spanX) + spanX) % spanX) - 40;
      ctx.globalAlpha = 0.05 + hash2(i, 97) * 0.13;
      ctx.fillStyle = i % 5 === 0 ? '#ffe3a8' : '#cdd8ff';
      const s = 1 + hash2(i, 103) * 1.6;
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** A star-sparkle on every shard still buried in the rock. */
  function drawShards(game) {
    const anim = game.animTime || 0;
    for (const s of game.world.state.shards) {
      if (s.got) continue;
      const sx = (s.x + 0.5) * TILE - game.camera.x;
      const sy = (s.y + 0.5) * TILE - game.camera.y;
      if (sx < -80 || sy < -80 || sx > VIEW.width + 80 || sy > VIEW.height + 80) continue;
      const pulse = 0.6 + 0.4 * Math.sin(anim * 3 + s.x);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.72;
      ctx.drawImage(glowSprite('rgba(255, 214, 120, 0.95)'), sx - 34, sy - 34, 68, 68);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(anim * 0.9 + s.x);
      ctx.fillStyle = `rgba(255, 248, 214, ${0.75 + pulse * 0.25})`;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(3.2, -3.2);
      ctx.lineTo(10, 0);
      ctx.lineTo(3.2, 3.2);
      ctx.lineTo(0, 10);
      ctx.lineTo(-3.2, 3.2);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-3.2, -3.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCrystals(game) {
    const anim = game.animTime || 0;
    for (const c of game.world.state.crystals) {
      const sx = (c.x + 0.5) * TILE - game.camera.x;
      const sy = (c.y + 0.5) * TILE - game.camera.y;
      if (sx < -90 || sy < -90 || sx > VIEW.width + 90 || sy > VIEW.height + 90) continue;
      const bob = Math.sin(anim * 2 + c.x * 0.6) * 3;
      const ready = c.rest <= 0;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ready ? 0.85 : 0.4;
      ctx.drawImage(glowSprite('rgba(143, 246, 228, 0.95)'), sx - 30, sy - 30 + bob, 60, 60);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.translate(sx, sy + bob);
      ctx.rotate(Math.PI / 4);
      const size = 9;
      ctx.fillStyle = ready ? '#a9fff0' : '#6f9d96';
      ctx.fillRect(-size, -size, size * 2, size * 2);
      ctx.fillStyle = ready ? '#2f9c93' : '#41655f';
      ctx.fillRect(-size + 3, -size + 3, size * 2 - 6, size * 2 - 6);
      ctx.strokeStyle = '#e8fffb';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-size, -size, size * 2, size * 2);
      ctx.restore();
      ctx.fillStyle = ready ? 'rgba(216, 255, 249, 0.9)' : 'rgba(180, 200, 196, 0.5)';
      ctx.beginPath();
      ctx.arc(sx, sy + bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(game) {
    for (const p of game.particles.list) {
      const a = Math.max(0, Math.min(1, p.life / p.max));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      const sx = p.x * TILE - game.camera.x;
      const sy = p.y * TILE - game.camera.y;
      ctx.fillRect(sx - p.size / 2, sy - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(game) {
    const b = game.player.body;
    const sx = (b.x + PLAYER.width / 2) * TILE - game.camera.x;
    const sy = (b.y + PLAYER.height / 2) * TILE - game.camera.y;
    const up = game.gravity.sign < 0;
    const anim = game.animTime || 0;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1.12, 1.12);
    if (up) ctx.scale(1, -1);
    ctx.scale(b.facing, 1);

    // The lantern's halo, held out toward whatever the isles call down.
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.9;
    ctx.drawImage(glowSprite('rgba(255, 198, 120, 0.95)'), -26, -46, 52, 52);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // Scarf, trailing behind the walk.
    ctx.strokeStyle = '#e2604f';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.quadraticCurveTo(-14, -2 + Math.sin(anim * 6) * 2, -20, 4 + Math.sin(anim * 5) * 3);
    ctx.stroke();

    // Cloak and boots.
    ctx.fillStyle = '#2f3f66';
    ctx.beginPath();
    ctx.moveTo(-9, 18);
    ctx.lineTo(9, 18);
    ctx.lineTo(7, -2);
    ctx.lineTo(-7, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#26334f';
    ctx.fillRect(-8, 15, 6, 5);
    ctx.fillRect(2, 15, 6, 5);

    // Head and goggles.
    ctx.fillStyle = '#f0c89a';
    ctx.beginPath();
    ctx.arc(0, -10, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d2436';
    ctx.fillRect(-2, -13, 8, 5);
    ctx.fillStyle = '#8ff6e4';
    ctx.fillRect(2, -12, 3, 3);

    // Lantern in hand.
    ctx.strokeStyle = '#c9a25c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(0, -22);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.roundRect(-3.5, -30, 7, 9, 2);
    ctx.fill();
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(0, -25.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    const sx = cell.x * TILE - game.camera.x;
    const sy = cell.y * TILE - game.camera.y;
    const ok = game.player.reaches(cell.x, cell.y);
    ctx.strokeStyle = ok ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 120, 100, 0.75)';
    ctx.lineWidth = 2;
    const len = 8;
    const corners = [
      [sx + 1, sy + 1, 1, 1],
      [sx + TILE - 1, sy + 1, -1, 1],
      [sx + 1, sy + TILE - 1, 1, -1],
      [sx + TILE - 1, sy + TILE - 1, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * len, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * len);
      ctx.stroke();
    }
    if (!ok) {
      ctx.fillStyle = 'rgba(255, 120, 100, 0.1)';
      ctx.fillRect(sx, sy, TILE, TILE);
    }
  }

  /** Paint one whole frame for `game`, aiming at `mouse`, with `best` the best crossing kept. */
  function draw(game, mouse, best) {
    drawSky(game);
    ctx.save();
    const shake = game.run.shake;
    if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    drawWorld(game);
    drawMotes(game);
    drawShards(game);
    drawCrystals(game);
    drawParticles(game);
    drawPlayer(game);
    if (game.run.mode === MODE_PLAY) drawAim(game, mouse);
    ctx.restore();
    drawVignette();
    if (game.run.mode === MODE_PLAY) drawHud(ctx, game);
    drawScreen(ctx, game, best);
  }

  return { draw, ctx };
}
