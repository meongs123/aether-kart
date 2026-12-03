// check.mjs — full local QC: every probe + mission driver + gate, one command.
// Run: node tools/check.mjs  (exit 1 if anything fails)
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const dir = join(dirname(fileURLToPath(import.meta.url)));
const node = process.execPath;
const jobs = ['probe_drift.mjs', 'probe_items.mjs', 'probe_fruit.mjs', 'probe_laps.mjs', 'probe_modes.mjs', 'probe_cameras.mjs', 'mission_driver.mjs', 'gate.mjs'];
let failed = [];
for (const j of jobs) {
  console.log('\n=== ' + j + ' ===');
  try { execFileSync(node, [join(dir, j)], { stdio: 'inherit' }); }
  catch (e) { failed.push(j); }
}
console.log('\ncheck: ' + (failed.length ? 'FAIL — ' + failed.join(', ') : 'ALL GREEN (' + jobs.length + ' jobs)'));
process.exit(failed.length ? 1 : 0);
