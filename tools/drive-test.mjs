// drive-test.mjs — LIVE-DRIVE facing test (v3 bug report, user 13:13 WIB):
// load the live game (no ?shot=), start Adventure, hold W from the grid,
// screenshot (a) just after GO at the start line and (b) mid-race on the
// straight. NO pause, NO Esc: the frame must show the kart as a live player
// sees it. Decisive read: chase cam sits BEHIND the kart, so a correct kart
// shows its REAR (spoiler, exhausts, driver's back); a backwards kart shows
// its NOSE CONE + HEADLIGHTS facing the camera.
// Usage: node tools/drive-test.mjs [tag]  (default tag "pre")
// Output: tools/drive-test-<tag>-start.png, tools/drive-test-<tag>-mid.png
//   + tools/drive-test-<tag>.json {started, speedKmh, lap, countdownDone}
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const gameRoot = join(root, 'game');
const tag = process.argv[2] || 'pre';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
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
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(3000);
await page.keyboard.press('Enter'); // select screen -> startRace (adventure, ELF)
await page.waitForTimeout(20000); // countdown 3.6 s game-time at ~2.7 fps
await page.keyboard.down('w');
await page.waitForTimeout(12000); // ~3 s game-time of driving
const startInfo = await page.evaluate(() => {
  const sp = document.getElementById('speedNum');
  const cd = document.getElementById('countdown');
  return { speedKmh: sp ? sp.textContent : null, countdown: cd ? cd.textContent : null };
});
await page.screenshot({ path: join(root, 'tools', `drive-test-${tag}-start.png`), type: 'png' });
await page.waitForTimeout(20000); // keep driving, mid-race on the straight
const midInfo = await page.evaluate(() => {
  const sp = document.getElementById('speedNum');
  return { speedKmh: sp ? sp.textContent : null };
});
await page.screenshot({ path: join(root, 'tools', `drive-test-${tag}-mid.png`), type: 'png' });
await page.keyboard.up('w');
console.log(`drive-test ${tag}: start=${JSON.stringify(startInfo)} mid=${JSON.stringify(midInfo)} consoleErrors=${errors.length}${errors.length ? ' ' + errors.join(' | ') : ''}`);
writeFileSync(join(root, 'tools', `drive-test-${tag}.json`), JSON.stringify({ tag, start: startInfo, mid: midInfo, errors }, null, 2));
await browser.close();
server.close();
process.exit(errors.length ? 1 : 0);
