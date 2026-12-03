// AETHER KART — thin entry (Node 22, standard library only).
// This file does I/O + gates only: it self-validates the entry (shots.json exactly 4,
// shot names + ?shot= matching the regex, every screenshot <= 256 KiB, dossier <= 1.5 MiB),
// then copies game/ + screenshots/ to /output and writes /output/dossier.json with the
// vendored make.fun library. All game logic lives under game/src/; all checks live in
// tools/gate.mjs. No clock, no network, no randomness here: two runs write identical bytes.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_SHOT_BYTES = 262144;
const MAX_DOSSIER_BYTES = 1572864;

function fail(msg) { console.error('main.ts gate: ' + msg); process.exitCode = 1; }

// Self-gate (qwe12yuh pattern): validate before the kit does.
const shotsPath = join(here, 'shots.json');
if (!existsSync(shotsPath)) fail('shots.json is missing');
let shots = [];
try { shots = JSON.parse(readFileSync(shotsPath, 'utf8')); } catch { fail('shots.json is not valid JSON'); }
if (shots.length !== 4) fail(`shots.json must list exactly 4 shots, found ${shots.length}`);
const shotRe = /^[0-9]{2}-[a-z0-9-]+\.(png|jpg)$/;
const queryRe = /^\?shot=(cover|select|finish|trophy)&seed=\d+$/;
for (const s of shots) {
  if (!shotRe.test(s.file)) fail(`shot file name ${s.file} does not match ${shotRe}`);
  if (!queryRe.test(s.query)) fail(`shot query ${s.query} does not match ${queryRe}`);
  const p = join(here, 'screenshots', s.file);
  if (!existsSync(p)) fail(`screenshots/${s.file} is missing`);
  else if (statSync(p).size > MAX_SHOT_BYTES) fail(`screenshots/${s.file} is ${statSync(p).size} bytes (max ${MAX_SHOT_BYTES})`);
}
const shotFiles = readdirSync(join(here, 'screenshots')).filter((f) => !f.startsWith('.')).sort();
if (shotFiles.length !== 4) fail(`screenshots/ must hold exactly 4 images, found ${shotFiles.length}`);
if (process.exitCode) process.exit();

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: MAX_SHOT_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(out, caps);
  if (Buffer.byteLength(dossier) > MAX_DOSSIER_BYTES) { fail(`dossier.json is ${Buffer.byteLength(dossier)} bytes (max ${MAX_DOSSIER_BYTES})`); process.exit(); }
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${out} (game + 4 screenshots + dossier.json ${Buffer.byteLength(dossier)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: ' + err.message);
  process.exitCode = 1;
}
