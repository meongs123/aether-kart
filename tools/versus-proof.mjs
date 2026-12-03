// versus-proof.mjs — visual proof for 2P split-screen (QC #1 fix):
// load the live game (no ?shot=), pick VERSUS mode, start with Enter, hold
// W (P1) + ArrowUp (P2) so both karts drive, then screenshot 1280x720.
// Output: tools/versus-proof.png + a JSON line with the P2 HUD text.
// Headless SwiftShader runs ~2.7 fps and the loop advances max 5 fixed steps
// per frame, so game-time runs ~4x slower than wall time: wait generously.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const gameRoot = join(root, 'game');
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
await page.click('button.modeBtn[data-mode="versus"]');
await page.waitForTimeout(500);
await page.keyboard.press('Enter'); // confirm -> startRace (versus)
await page.waitForTimeout(20000); // countdown (3.6 s game-time) at ~2.7 fps
await page.keyboard.down('w');
await page.keyboard.down('ArrowUp');
await page.waitForTimeout(20000); // ~5 s game-time of driving for both karts
const p2box = await page.evaluate(() => {
  const el = document.getElementById('p2box');
  return el ? { text: el.textContent, display: el.style.display } : null;
});
const state = await page.evaluate(() => ({
  p1s: window.__dbg ? null : null,
}));
await page.screenshot({ path: join(root, 'tools', 'versus-proof.png'), type: 'png' });
await page.keyboard.up('w');
await page.keyboard.up('ArrowUp');
console.log('versus-proof: p2box=' + JSON.stringify(p2box) + ' consoleErrors=' + errors.length + (errors.length ? ' ' + errors.join(' | ') : ''));
writeFileSync(join(root, 'tools', 'versus-proof.json'), JSON.stringify({ p2box, errors }, null, 2));
await browser.close();
server.close();
process.exit(errors.length ? 1 : 0);
