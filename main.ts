// THISTLEDOWN — A Year in the Walled Garden. Entrypoint for the make.fun
// gardening game bounty (best-gardening-game-20261201-2200).
//
// What this program does, in its own words: it takes the game/ and
// screenshots/ folders that sit beside it in this repository, copies them
// into the output directory (MAKEFUN_OUTPUT_DIR, or /output in the grader),
// and writes /output/dossier.json with buildDossier from the kit's
// vendor/makefun-game.ts. The dossier is the entry's manifest: the game
// files, the screenshots, and the text of the source, held to the gate caps
// the bounty publishes (text 163840 bytes, at most 4 screenshots of at most
// 256 KiB each, game/ at most 993 files and 48 MiB, paths at most 1000
// bytes). When buildDossier refuses the input, this program prints the
// refusal and exits 1 instead of handing in a broken entry.
//
// Run it locally with:  MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(REPO_ROOT, name);
  const to = join(OUT_DIR, name);
  if (!existsSync(from)) {
    throw new Error(`missing ${name}/ beside main.ts (${from})`);
  }
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true, dereference: false });
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUT_DIR, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused (${err.limit ?? 'input'}): ${err.message}`);
    } else {
      console.error(`dossier failed: ${err instanceof Error ? err.message : String(err)}`);
    }
    process.exit(1);
  }
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
  console.log(`wrote ${join(OUT_DIR, 'dossier.json')} (${dossier.byteLength} bytes)`);
}

main();
