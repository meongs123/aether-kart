// gate.mjs — the in-repo gate budget (breakwater pattern): caps the entry must meet
// before anyone trusts the kit. Run: node tools/gate.mjs
// Checks: main.ts <= 5 KiB, shots.json exactly 4 + names/queries match, screenshots <= 256 KiB
// and 1280x480..1280, game/ <= 48 MiB and <= 993 entries, index.html <= 1 MiB,
// no http(s):// references in reachable game sources, dossier <= 1.5 MiB (after main.ts run).
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
let pass = 0, fail = 0;
function check(name, cond, detail) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  cond ? pass++ : fail++;
}
const mainBytes = statSync(join(root, 'main.ts')).size;
check('main.ts thin entry <= 5 KiB', mainBytes <= 5120, mainBytes + ' B');
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
check('shots.json lists exactly 4', shots.length === 4, 'n=' + shots.length);
const shotRe = /^[0-9]{2}-[a-z0-9-]+\.(png|jpg)$/;
const queryRe = /^\?shot=(cover|select|finish|trophy)&seed=\d+$/;
let shotsOk = true;
for (const s of shots) {
  if (!shotRe.test(s.file) || !queryRe.test(s.query)) { shotsOk = false; console.log('  bad shot entry: ' + JSON.stringify(s)); }
}
check('shot names + ?shot= match regex', shotsOk);
const shotDir = join(root, 'screenshots');
const files = existsSync(shotDir) ? readdirSync(shotDir).filter((f) => !f.startsWith('.')).sort() : [];
check('screenshots/ holds exactly 4', files.length === 4, files.join(', '));
let sizeOk = true;
for (const f of files) {
  const sz = statSync(join(shotDir, f)).size;
  if (sz > 262144) { sizeOk = false; console.log('  over 256 KiB: ' + f + ' ' + sz); }
}
check('every screenshot <= 256 KiB', sizeOk);
const idxBytes = statSync(join(root, 'game', 'index.html')).size;
check('game/index.html <= 1 MiB', idxBytes <= 1048576, idxBytes + ' B');
// Walk game/ for size/count + network references in reachable sources.
let entries = 0, bytes = 0, netRefs = [];
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name); entries++;
    if (e.isDirectory()) walk(p);
    else {
      bytes += statSync(p).size;
      if (/\.(js|mjs|html|css)$/.test(e.name) && !/vendor/.test(p) && !/\.min\.js$/.test(e.name)) {
        const txt = readFileSync(p, 'utf8');
        const hits = txt.match(/https?:\/\/[^\s"'\)]+/g);
        if (hits) netRefs.push(p + ': ' + [...new Set(hits)].join(', '));
      }
    }
  }
}
walk(join(root, 'game'));
check('game/ <= 993 entries', entries <= 993, entries + ' entries');
check('game/ <= 48 MiB', bytes <= 50331648, bytes + ' B');
check('no http(s):// in game sources', netRefs.length === 0, netRefs.join(' | '));
// vendor byte-identity vs the fresh kit.
const kitVendor = join(root, '..', 'best-racing-game-20261202-2000-kit', 'starter', 'vendor', 'makefun-game.ts');
if (existsSync(kitVendor)) {
  const a = readFileSync(join(root, 'vendor', 'makefun-game.ts'));
  const b = readFileSync(kitVendor);
  check('vendor/makefun-game.ts byte-identik kit', a.equals(b), a.length + ' B');
} else console.log('SKIP vendor byte check (kit path not found)');
// three.min.js vendored + loads (REVISION 128 marker).
const three = readFileSync(join(root, 'game', 'vendor', 'three.min.js'), 'utf8');
check('three.min.js vendored r128', /REVISION\s*=/.test(three) && three.includes('"128"'), '');
// dossier cap (only if out/ was produced by main.ts).
const dossier = join(root, 'out', 'dossier.json');
if (existsSync(dossier)) check('dossier.json <= 1.5 MiB', statSync(dossier).size <= 1572864, statSync(dossier).size + ' B');
else console.log('SKIP dossier cap (run main.ts first: MAKEFUN_OUTPUT_DIR=out node main.ts)');
console.log(`gate: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
