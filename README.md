# make-minecraft-01

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/nguyenhuong74/make-minecraft-01/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/nguyenhuong74/make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

Fliprock Isles — a 2D isometric voxel sandbox with one rule bent: gravity flips. Mine, build and explore a floating archipelago where every island has a walkable underside, and bring home six sun-shards: three buried on the tops, three under the bellies.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080.

| Input | Does |
| --- | --- |
| `A` / `D` or arrows | walk |
| `W` or `Space` | jump away from the surface underfoot |
| `G` | flip gravity |
| left click | mine the aimed block |
| right click | place the selected block |
| `1`–`6` or the mouse wheel | pick a block (mossrock, pebble, cloudstone, gloomrock, gloomshroom, sunstone) |
| `P` / `Esc` | pause |
| `M` | sound on/off |
| `R` | restart with a fresh archipelago |

Touch a flip-crystal and gravity turns over on its own. Fall past the isles and a heart-lantern goes out; three of those end the run. The clock stops when the sixth shard comes up.

## Screenshot scenes

The game takes a `?shot=` query that stages one deterministic frame and sets `window.__shotReady` instead of starting the loop, so `screenshots/` can be re-taken from the same URL:

```sh
# start | play | build | end, fixed archipelago with &seed=7
http://localhost:8080/?shot=play&seed=7
```

`screenshots/` holds four real renders — title, the underside at work, a build, and the win screen — and `shots.json` lists the scene behind each one.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`, refusing early if the gate's size limits are broken. `node main.ts` without `MAKEFUN_OUTPUT_DIR` writes to `/output`, as the grader does.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
