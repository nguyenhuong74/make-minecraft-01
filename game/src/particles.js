// Short-lived sparks: block chips when something is mined or placed, a puff on a flip, a burst of
// gold when a shard comes up. Coordinates are in tiles; the renderer scales them. The sparks draw
// from the game's seeded random, so a screenshot scene paints the same frame every time.

const MAX = 420;

export function createParticles(random = Math.random) {
  const list = [];

  /** Throw `count` sparks out of a cell. `dir` and `spread` shape the cone, in radians. */
  function burst(x, y, { count = 8, color = '#ffffff', speed = 4, life = 0.5, size = 3, g = 0, dir = 0, spread = Math.PI * 2, drag = 2.4 } = {}) {
    for (let i = 0; i < count; i += 1) {
      const a = dir + (random() - 0.5) * spread;
      const v = speed * (0.35 + random() * 0.85);
      list.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: life * (0.6 + random() * 0.7),
        max: life,
        color,
        size: size * (0.6 + random() * 0.8),
        g,
        drag,
      });
    }
    // A held dig on a long run can outrun the fades; drop the oldest rather than let the list grow
    // without bound (each spark is a fillRect every frame).
    if (list.length > MAX) list.splice(0, list.length - MAX);
  }

  /** Advance every spark; a spent one is swapped with the tail so the list never shifts. */
  function update(dt) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list[i] = list[list.length - 1];
        list.pop();
        continue;
      }
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vy = p.vy * k + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function clear() {
    list.length = 0;
  }

  return { list, burst, update, clear };
}
