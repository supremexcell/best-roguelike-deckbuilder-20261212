// Tidebound — entry point for make.fun's "best roguelike deckbuilder game" bounty.
// Node 22, standard library only. The game itself is the static site in game/
// (DOM + CSS + ES modules, no network, no build step). This program hands it
// in: it copies game/ and screenshots/ next to this file into the output
// directory and writes dossier.json with the vendored make.fun library, so
// the judge reads exactly what the scorer recomputes.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty. Only text_max_bytes shapes the dossier
// bytes; the rest refuse an entry the scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  // Clear stale contents of the target tree, never the output directory itself.
  for (const entry of readdirSync(to)) {
    rmSync(join(to, entry), { recursive: true, force: true });
  }
  cpSync(from, to, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyTree(join(here, 'game'), join(outDir, 'game'));
if (existsSync(join(here, 'screenshots'))) {
  copyTree(join(here, 'screenshots'), join(outDir, 'screenshots'));
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const parsed = JSON.parse(new TextDecoder().decode(dossier)) as { text?: string };
  const textBytes = parsed.text ? Buffer.byteLength(parsed.text, 'utf8') : 0;
  console.log(`dossier.json written: ${dossier.byteLength} bytes, text ${textBytes} / ${caps.text_max_bytes} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused (${err.limit ?? 'rule'}): ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
