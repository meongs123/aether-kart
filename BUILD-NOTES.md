# BUILD-NOTES.md — AETHER KART

## Struktur (teardown playbook §1.7, retrofit)
- `main.ts` (3.227 B, thin entry: self-gate + copy + buildDossier), `serve.ts`, `shots.json` (4), `README.md`, `DESIGN.md`, `PROGRESS.md`, `BUILD-NOTES.md`, `REVIEW.md`, `vendor/makefun-game.ts` (byte-identik kit, sha256 dc671875…), `game/vendor/three.min.js` (r128, 603.445 B, dari unpkg).
- `game/src/`: `main.js` (orchestrator + select showroom) `config.js` `random.js` (mulberry32 + fork) `loop.js` `input.js` `audio.js` `save.js` + domain: `1-trackData.js` `2-characters.js` `3-kartBuilder.js` `4-physicsDrift.js` `5-items.js` `6a-raceEngine.js` `6b-cameraController.js` `7-aiOpponents.js` `8-hud.js` `9-modes.js` `10-audio.js` `render.js` `shots.js`.
- `tools/`: `check.mjs` `gate.mjs` `probe_drift.mjs` `probe_items.mjs` `probe_fruit.mjs` `probe_laps.mjs` `probe_modes.mjs` `probe_cameras.mjs` `mission_driver.mjs` `shots_final.mjs` `capture.mjs` `contact.mjs` `blind_panel.mjs`.
- Import order = urutan baca dossier: track → characters → kart → physics → items → engine → camera → AI → HUD → modes → audio → render → shots → main.

## Shot-scene KEEL (aturan keras, dipatuhi)
`game/src/shots.js` hanya: seed + placement via player calls (input throttle/brake/drift/useItem) + tick engine + replay aksi. DILARANG menulis skor/HUD di shot-scene — semua angka di HUD (LAP, speed, fruit, posisi, toast) datang dari gameplay nyata. Bukti: `stageShot` mengembalikan `race` yang sama yang di-render browser; cover = lap 2 / fruit 10 / P3 / drift charge 3,45; finish = fired + event STAR-MISSILE HIT! dari engine.

## Pelajaran dev-run gagal (dicatat di README juga)
1. `createMissile` tanpa `speed` → missile diam, probe_items gagal 3× sebelum ketahuan.
2. Finisher progress: lap dikunci 3 → finisher kalah posisi dari yang belum finis → lap=4.
3. Throttle cap ≠ rem: top speed di-clamp, jadi `throttle=0,2` tidak memperlambat kart di cruise — staging harus pakai `brake`.
4. `fork()` mengembalikan fungsi mentah, bukan objek `.next` → `built.srng.next is not a function` membuat cover timeout 120 dtk.
5. PNG 258 KB > cap 256 KiB → JPEG q82 (93–107 KB), tetap 1280×720.
6. Favicon 404 → `data:,` link.
7. `three.min.js` berisi string namespace `http://www.w3.org/1999/xhtml` → gate mengecualikan `vendor/` + `*.min.js` dari scan http-text.

## Jalankan lokal
- Serve: `node serve.ts` → http://127.0.0.1:8080 (game/index.html).
- Probe: `node tools/check.mjs` (semua probe + mission + gate).
- Capture: `NODE_PATH=/tmp/pw/node_modules node tools/shots_final.mjs` (Playwright-core + Chromium 1255, SwiftShader).
- Dossier: `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22).
