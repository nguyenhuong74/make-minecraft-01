// Fliprock Isles' make-minecraft-01 entry (Node 22, standard library only): the game is this
// directory's game/ folder, plain static files a desktop browser loads offline (game/index.html and
// its ES modules, no library and no network request), and this program hands it in. It copies game/
// and screenshots/ from beside this file to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library. Fliprock Isles is a 2D isometric voxel sandbox on
// a floating archipelago where G inverts gravity: you mine and build on island tops and under their
// bellies, hunting six sun-shards, with three heart-lanterns and the void to lose them to.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail here, with a sentence, rather than hand in an entry the sealed scorer refuses: index.html is
// the one file the gate opens, and the screenshot row wants three or four JPEG/PNG under 256 KiB.
const indexPath = join(here, 'game', 'index.html');
if (!existsSync(indexPath)) throw new Error('game/index.html is missing: there is nothing to hand in');
const indexBytes = statSync(indexPath).size;
if (indexBytes > 1_048_576) throw new Error(`game/index.html is ${indexBytes} bytes; the gate allows 1048576`);
const shotsDir = join(here, 'screenshots');
const shotNames = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  throw new Error(`screenshots/ holds ${shotNames.length} images; the gate wants 3 or 4`);
}
for (const name of shotNames) {
  const bytes = statSync(join(shotsDir, name)).size;
  if (bytes > 262_144) throw new Error(`screenshots/${name} is ${bytes} bytes; the gate allows 262144`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
/** How many files sit under `dir`, the same way the hand-in counts them. */
function countFiles(dir: string): number {
  if (!existsSync(dir)) return 0;
  return readdirSync(dir).reduce((total, name) => {
    const path = join(dir, name);
    return total + (statSync(path).isDirectory() ? countFiles(path) : 1);
  }, 0);
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// One line you can read before committing: what went in, and how big the summary came out.
console.log(
  `Fliprock Isles -> ${out}: ${countFiles(join(out, 'game'))} game files, `
  + `${countFiles(join(out, 'screenshots'))} screenshots (${shotNames.join(', ')}), `
  + `dossier.json ${Buffer.byteLength(dossier)} bytes`,
);
