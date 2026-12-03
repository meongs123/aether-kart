// blind_panel.mjs — blind-judge panel: shuffle our cover with the other shots and
// any competitor covers placed in tools/blind-pool/ (PNG/JPG, no names shown), build one
// contact sheet with hidden labels, and record the shuffle order in
// tools/blind-panel-sealed.json (do NOT read it before judging the sheet).
// Then a human judges the sheet blind and records the pick in tools/blind-panel-verdict.json.
// If no competitor covers are present, the panel still runs as a self-check: the cover
// must beat our own other 3 shots blind, and must pass the 300px legibility audit.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeededRng } from '../game/src/random.js';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const poolDir = join(root, 'tools', 'blind-pool');
const pool = [];
if (existsSync(poolDir)) {
  for (const f of readdirSync(poolDir).filter((x) => /\.(png|jpg|jpeg)$/i.test(x))) {
    pool.push({ label: 'competitor:' + f, path: join(poolDir, f) });
  }
}
const cover = join(root, 'screenshots', '01-cover-race.jpg');
const others = ['02-character-select.jpg', '03-weapon-finish.jpg', '04-adventure-trophy.jpg'].map((f) => ({ label: 'own:' + f, path: join(root, 'screenshots', f) }));
const entries = [{ label: 'own:01-cover-race.jpg', path: cover }, ...others, ...pool];
// Deterministic shuffle (seed 99) so the panel is reproducible.
const rng = createSeededRng(99).fork('blind-panel');
for (let i = entries.length - 1; i > 0; i--) {
  const j = Math.floor(rng() * (i + 1));
  [entries[i], entries[j]] = [entries[j], entries[i]];
}
const sealed = entries.map((e, i) => ({ slot: i + 1, label: e.label }));
writeFileSync(join(root, 'tools', 'blind-panel-sealed.json'), JSON.stringify({ seed: 99, slots: sealed }, null, 2));
// Build the blind sheet (labels hidden) via Chromium.
const { chromium } = await import('playwright-core');
const imgs = entries.map((e) => `data:image/jpeg;base64,${readFileSync(e.path).toString('base64')}`);
const cells = imgs.map((u, i) => `<div style="position:relative;width:384px;height:240px"><img src="${u}" style="width:384px;height:240px;object-fit:cover"><span style="position:absolute;top:6px;left:6px;background:#000;color:#fff;font:900 22px sans-serif;padding:2px 10px;border-radius:6px">${String.fromCharCode(65 + i)}</span></div>`).join('');
const html = `<html><body style="margin:0;background:#111"><div style="width:768px;display:flex;flex-wrap:wrap">${cells}</div></body></html>`;
const exe = process.env.CHROMIUM_PATH || '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 768, height: Math.ceil(entries.length / 2) * 240 } });
await page.setContent(html);
await page.waitForTimeout(500);
await page.screenshot({ path: join(root, 'tools', 'blind-panel.png') });
await browser.close();
console.log(`blind_panel: ${entries.length} entries (${pool.length} competitor covers in pool), sheet tools/blind-panel.png, order sealed in tools/blind-panel-sealed.json — judge the sheet BEFORE reading the sealed file.`);
console.log('slots: ' + entries.map((_, i) => String.fromCharCode(65 + i)).join(' '));
