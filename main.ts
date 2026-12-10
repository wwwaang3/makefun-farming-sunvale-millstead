import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function syncBundleDir(sourceDir: string, targetDir: string, required: boolean): void {
  if (!existsSync(sourceDir)) {
    if (required) {
      throw new Error(`Missing required bundle directory: ${sourceDir}`);
    }
    mkdirSync(targetDir, { recursive: true });
    return;
  }
  rmSync(targetDir, { recursive: true, force: true });
  cpSync(sourceDir, targetDir, { recursive: true });
}

function exportEntry(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  syncBundleDir(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'), true);
  syncBundleDir(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'), false);

  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, GATE_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`[sunvale-millstead] dossier rejected (${err.limit ?? 'rule'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

exportEntry();
