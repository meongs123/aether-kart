// shots_final.mjs — re-capture all 4 shots from real play and verify the set:
// 4 files, each <= 256 KiB, long side <= 1280, short side >= 480, sha256 recorded.
// Usage: node tools/shots_final.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

function imageSize(buf) {
  if (buf[0] === 0x89) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; // PNG
  // JPEG: scan markers for SOF0/SOF2.
  let off = 2;
  while (off < buf.length - 9) {
    if (buf[off] !== 0xff) { off++; continue; }
    const marker = buf[off + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return { w: buf.readUInt16BE(off + 7), h: buf.readUInt16BE(off + 5) };
    off += 2 + buf.readUInt16BE(off + 2);
  }
  return { w: 0, h: 0 };
}
const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
execFileSync(process.execPath, [join(root, 'tools', 'capture.mjs')], { stdio: 'inherit' });
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
let ok = true;
for (const s of shots) {
  const p = join(root, 'screenshots', s.file);
  const buf = readFileSync(p);
  const { w, h } = imageSize(buf);
  const good = buf.length <= 262144 && Math.max(w, h) <= 1280 && Math.min(w, h) >= 480;
  console.log(`${s.file}: ${w}x${h} ${buf.length} B sha256=${createHash('sha256').update(buf).digest('hex')} ${good ? 'OK' : 'FAIL'}`);
  if (!good) ok = false;
}
console.log(ok ? 'shots_final: ALL 4 OK' : 'shots_final: FAIL');
process.exit(ok ? 0 : 1);
