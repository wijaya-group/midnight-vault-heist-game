// MIDNIGHT VAULT — entrypoint: hands the game, its screenshots and its
// dossier to the grader. Copies game/ and screenshots/ from this repository
// into the output directory, then writes dossier.json exactly as the kit's
// buildDossier writes it. Standard library only; runs on Node 22.

import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The bounty caps, as RULES.txt states them: the dossier text cap, the
// screenshot caps, and the game tree caps.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  // Empty only the contents of outDir. The grader runs as a user who can
  // write inside /output but cannot remove /output itself (its parent is
  // not writable), so rmSync on the directory itself fails with EACCES.
  // (Round 1 was rejected for exactly that: the old rmSync(outDir) line.)
  mkdirSync(outDir, { recursive: true });
  for (const child of readdirSync(outDir)) {
    rmSync(join(outDir, child), { recursive: true, force: true });
  }
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`wrote ${outDir} (dossier ${dossier.length} bytes)`);
}

handIn();
