// Aurora Fjord — Seaplane Rescue: entry packager (Node 22, stdlib only).
// Copies the static game/ folder and the screenshots/ renders beside this
// file into the output directory (MAKEFUN_OUTPUT_DIR, else /output), then
// writes dossier.json with the vendored make.fun library so the judge's
// summary matches byte for byte what the scorer rebuilds. The game itself
// is plain canvas modules under game/ — no library, no network request.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — nothing to hand in');
  process.exit(1);
}
// Playtest lesson: a dossier with no cover image scores blind, so refuse
// early and loudly instead of handing in a screenshot-less entry.
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => /\.(jpe?g|png)$/i.test(n))
  : [];
if (shots.length < 3 || shots.length > 4) {
  console.error(`main.ts: screenshots/ holds ${shots.length} images — the entry needs 3 or 4`);
  process.exit(1);
}
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The bounty scorer's caps: dossier text budget, at most four screenshots
// of 256 KiB each, and the game tree limits that keep /output under its
// thousand-entry ceiling.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('main.ts: game, screenshots and dossier.json written to', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: dossier refused:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
