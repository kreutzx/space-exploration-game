// Starward Atlas — hand-in program (Node 22, standard library only).
// Copies the static game in game/ and the maker's screenshots in screenshots/ into the output
// directory, then writes dossier.json with the vendored make.fun library so the judge reads
// exactly what was handed in. Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function describeHandIn(dossierBytes: number): string {
  // A one-line receipt a maker can eyeball in a local run before submitting.
  return `Starward Atlas handed in to ${outputDir} (dossier ${dossierBytes} bytes, game + screenshots copied verbatim)`;
}

function validateHandIn(): void {
  // Fail loudly before copying anything if the hand-in would be incomplete: the game must
  // have its entry page and at least one real screenshot of the current build beside it.
  const gameIndex = join(repoRoot, 'game', 'index.html');
  if (!existsSync(gameIndex)) throw new Error(`hand-in aborted: ${gameIndex} is missing`);
  const shotsDir = join(repoRoot, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : [];
  if (shots.length === 0) throw new Error('hand-in aborted: screenshots/ holds no image files');
}

function countFiles(dir: string): number {
  // Recursive file count for the receipt, so a truncated copy is visible at a glance.
  return readdirSync(dir, { withFileTypes: true })
    .reduce((n, e) => n + (e.isDirectory() ? countFiles(join(dir, e.name)) : 1), 0);
}

function handIn() {
  validateHandIn();
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const gameFiles = countFiles(join(outputDir, 'game'));
  const shotFiles = countFiles(join(outputDir, 'screenshots'));
  console.log(`${describeHandIn(dossier.length)} — ${gameFiles} game files, ${shotFiles} screenshots`);
}

handIn();
