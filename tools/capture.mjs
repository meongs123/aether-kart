// capture.mjs — take the 4 screenshots from the real game in headless Chromium
// (Playwright-core + the VM's Chromium, WebGL via SwiftShader). Each shot loads
// game/index.html with its shots.json query (?shot=<name>&seed=7), waits for
// window.__shotReady, then screenshots 1280x720. No staging, no edits.
// Usage: node tools/capture.mjs [shot-name]  (no arg = all 4)
// Env: CHROMIUM_PATH overrides the executable path.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const gameRoot = join(root, 'game');
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const only = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };

const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const path = normalize(join(gameRoot, url === '/' ? 'index.html' : url));
  if (!path.startsWith(gameRoot) || !existsSync(path)) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': mime[extname(path)] || 'application/octet-stream' });
  res.end(readFileSync(path));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const exe = process.env.CHROMIUM_PATH || '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
});
const results = [];
for (const shot of shots) {
  if (only && shot.query.indexOf('shot=' + only) === -1) continue;
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  const url = `http://127.0.0.1:${port}/index.html${shot.query}`;
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  try {
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 120000 });
  } catch (e) {
    console.log(`TIMEOUT waiting __shotReady for ${shot.file} (${url})`);
    results.push({ file: shot.file, ok: false, errors });
    await page.close(); continue;
  }
  await page.waitForTimeout(400);
  const outPath = join(root, 'screenshots', shot.file);
  // Ronde 4: Standard materials + GLSL sky dome + GLB drivers make the
  // SwiftShader composite much slower than v3 (the 30 s default timed out
  // on every shot); 120 s is a tool timeout only, not a game change.
  await page.screenshot({ path: outPath, type: 'jpeg', quality: 82, timeout: 120000 });
  const info = await page.evaluate(() => window.__shotInfo || null);
  const buf = readFileSync(outPath);
  const sha = createHash('sha256').update(buf).digest('hex');
  console.log(`${shot.file}: ${buf.length} B sha256=${sha} info=${JSON.stringify(info)} consoleErrors=${errors.length}${errors.length ? ' ' + errors.join(' | ') : ''}`);
  results.push({ file: shot.file, bytes: buf.length, sha256: sha, info, errors, ok: buf.length <= 262144 && errors.length === 0 });
  await page.close();
}
await browser.close();
server.close();
mkdirSync(join(root, 'tools'), { recursive: true });
writeFileSync(join(root, 'tools', 'capture-report.json'), JSON.stringify(results, null, 2));
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `capture: FAIL ${bad.map((r) => r.file).join(', ')}` : 'capture: ALL 4 OK');
process.exit(bad.length ? 1 : 0);
