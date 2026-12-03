// contact.mjs — build the judge-view contact sheet: cover on top (768x480 max),
// the other 3 in a row beneath, never enlarged. Output: tools/contact-sheet.png
// (uses the PNGs directly via a tiny HTML page screenshot in Chromium).
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const imgs = shots.map((s) => {
  const b64 = readFileSync(join(root, 'screenshots', s.file)).toString('base64');
  return `data:image/jpeg;base64,${b64}`;
});
const html = `<html><body style="margin:0;background:#111"><div style="width:768px;margin:0 auto">
<img src="${imgs[0]}" style="width:768px;height:432px;object-fit:contain;display:block">
<div style="display:flex">${imgs.slice(1).map((u) => `<img src="${u}" style="width:256px;height:144px;object-fit:contain">`).join('')}</div>
</div></body></html>`;
const exe = process.env.CHROMIUM_PATH || '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 768, height: 640 } });
await page.setContent(html);
await page.waitForTimeout(600);
await page.screenshot({ path: join(root, 'tools', 'contact-sheet.png') });
await browser.close();
console.log('contact: wrote tools/contact-sheet.png (768x640)');
