// versus-proof.mjs — visual proof for 2P split-screen (v3 rewrite):
// load the live game (no ?shot=), pick VERSUS mode, start with Enter, hold
// W (P1 ELF) + ArrowUp (P2 DEMON) so both karts drive, then screenshot
// 1280x720 WITHOUT pausing — the v2 proof froze the game with Esc, so the
// PNG was dominated (~60% of the frame) by the PAUSED banner. The game runs
// at ~2.7 fps headless, so the screenshot itself is one frame: read the P2
// HUD immediately before AND after the shot; both karts drive at top speed
// by then, so the numbers are stable and the two reads agree.
// P2's pack starts 12 m behind P1's (9-modes.js) so the right viewport
// centres on the red DEMON kart, not on a kart overlapping P1's green ELF.
// Output: tools/versus-proof.png + tools/versus-proof.json.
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
await page.waitForTimeout(60000); // ~13 s game-time: both karts at top speed, numbers stable
const readP2 = () => page.evaluate(() => {
  const el = document.getElementById('p2box');
  const cd = document.getElementById('countdown');
  return el ? { text: el.textContent, display: el.style.display, countdown: cd ? cd.textContent : '' } : null;
});
const p2Before = await readP2();
await page.screenshot({ path: join(root, 'tools', 'versus-proof.png'), type: 'png' });
const p2After = await readP2();
await page.keyboard.up('w');
await page.keyboard.up('ArrowUp');
console.log('versus-proof: p2Before=' + JSON.stringify(p2Before) + ' p2After=' + JSON.stringify(p2After) + ' consoleErrors=' + errors.length + (errors.length ? ' ' + errors.join(' | ') : ''));
writeFileSync(join(root, 'tools', 'versus-proof.json'), JSON.stringify({ p2box: p2After, p2boxBefore: p2Before, paused: false, errors }, null, 2));
await browser.close();
server.close();
process.exit(errors.length ? 1 : 0);
