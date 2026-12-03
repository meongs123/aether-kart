# BUILD-NOTES.md — AETHER KART

## Struktur (teardown playbook §1.7, retrofit)
- `main.ts` (3.227 B, thin entry: self-gate + copy + buildDossier), `serve.ts`, `shots.json` (4), `README.md`, `DESIGN.md`, `PROGRESS.md`, `BUILD-NOTES.md`, `REVIEW.md`, `vendor/makefun-game.ts` (byte-identik kit, sha256 dc671875…), `game/vendor/three.min.js` (r128, 603.445 B, dari unpkg).
- `game/src/`: `main.js` (orchestrator + select showroom) `config.js` `random.js` (mulberry32 + fork) `loop.js` `input.js` `save.js` + domain: `1-trackData.js` `2-characters.js` `3-kartBuilder.js` `4-physicsDrift.js` `5-items.js` `6a-raceEngine.js` `6b-cameraController.js` `7-aiOpponents.js` `8-hud.js` `9-modes.js` `10-audio.js` `11-visuals.js` (portrait baker + podium + dusk sky + windmill) `render.js` `shots.js`.
- `tools/`: `check.mjs` `gate.mjs` `probe_drift.mjs` `probe_items.mjs` `probe_fruit.mjs` `probe_laps.mjs` `probe_modes.mjs` `probe_cameras.mjs` `mission_driver.mjs` `shots_final.mjs` `capture.mjs` `contact.mjs` `blind_panel.mjs` `versus-proof.mjs`.
- Import order = urutan baca dossier: track → characters → kart → physics → items → engine → camera → AI → HUD → modes → audio → render → shots → main.

## Shot-scene KEEL (aturan keras, dipatuhi)
`game/src/shots.js` hanya: seed + placement via player calls (input throttle/brake/drift/useItem) + tick engine + replay aksi. DILARANG menulis skor/HUD di shot-scene — semua angka di HUD (LAP, speed, fruit, posisi, toast) datang dari gameplay nyata. Bukti: `stageShot` mengembalikan `race` yang sama yang di-render browser; cover v2 = lap 2 / fruit 10 / P6 / drift charge 0,90 / 125 KM/H di Sunset Esses (2210 steps); finish = fired + event STAR-MISSILE HIT! dari engine (gap ~40 m, P5, Magma, 3573 steps). Pengecualian dekorasi shot-mode SAJA (bukan angka): saat `?shot=`, buah/crate di depan pemain tetap terlihat meski sudah dikumpulkan — live play menyembunyikannya; dicatat di REVIEW.md cacat #9.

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
- Capture: `node tools/capture.mjs` (Playwright-core + Chromium 1255, SwiftShader; ESM mengabaikan NODE_PATH, jadi bentuk `NODE_PATH=… node …` tidak jalan dari fresh clone).
- Dossier: `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22).
- Versus proof: `node tools/versus-proof.mjs` → tools/versus-proof.png (+ .json dengan teks HUD P2).

## Fix pass 3 Des (QC + Red Team, HEAD 2cdea48 → fix)
8. Langit datar: `main.js` menimpa `scene.background` dengan warna solid → hapus 1 baris, gradien emas render.js tampil + 3 awan besar.
9. Cover tanpa arch: re-stage ke Home Straight (s > 0,92 lap) — rem di zona drift me-reset drift charge (place osilasi P2↔P3), solusinya pace-match + jangan rem di zona drift.
10. Finish tumpang tindih + tanpa arch: tembak di 0,88–0,92 lap dengan gap 30–50 m; throttle TIDAK bisa membuka gap (top speed di-clamp) — hanya rem; rem panjang membuat gap overshoot 180 m; target yang sudah finis = missile 'miss' (stepMissile). Solusi: rem sampai P6 di awal lap 3, lalu brake-tap jaga gap 30–60 m.
11. Asap drift menelan kart di cover: puff tumbuh 1,08×/frame × 40 settle render → cap 6 + tumbuh 1,03× + hidup 0,4 dtk.
12. Ledakan hit tidak terlihat: fireball menyusut 0,94×/frame → 8% setelah 40 settle render → 0,99×/frame.
13. 2P rusak (QC #1): buildScene/syncScene hanya balapan P1; input panah menggerakkan P1+P2; tanpa HUD P2 → mesh versusRace + HUD P2 + input terpisah (e.code ShiftLeft/Right).
14. Trophy hardcode (QC #2): angka 24/48 + koin konstanta + podium hardcode → counter nyata dari cupResults/state.coins/hasil race final.

## Polish pass v2 (3 Des 2026, HEAD c1968de → commit baru)
15. Cover staging v2 (Esses P6): di tikungan 0,75 pemain full-speed melewati 3 AI dalam 30 step (AI rem di tikungan) — solusinya pace-match (throttle 0,55 saat gap ke leader <12 m) + rem sampai P6 sebelum frac 0,68, lalu bleed speed ke ~24 m/s di frac 0,68–0,74 (tidak ada yang di belakang, jadi rem tidak kehilangan posisi), lalu drift dari frac 0,74 throttle 0,6 steer 1 → STOP HIT: P6, frac 0,788, charge 0,90, 125 KM/H, gap AI terdekat 8 m. Pelajaran: rem panjang saat drift menurunkan speed <6 m/s dan me-reset drift charge; throttle TIDAK memperlambat di cruise (top speed di-clamp, bukan throttle-cap).
16. Asap drift menumpuk di frame beku (kart diam selama 40 settle render) → radius 0,35, opasitas 0,40, cap 6, hidup 0,5 dtk, tumbuh 1,02×/frame.
17. Langit dusk: canvas gradien 16 px melebar → bintang jadi garis putih horizontal → canvas 256×512 + 70 bintang seeded; awan siang (putih) digelapkan ke 0x2a2a4a opasitas 0,55 di langit trophy.
18. Shard ledakan di dalam fireball (radius 4,5 < blast 5,0) tidak terlihat → shard di radius 6,0; misil beku 2,5 m di belakang blast tersembunyi → 7 m + 3 m lateral (tetap kurang terbaca sebagai roket — lihat REVIEW.md cacat #3).
19. Framing select: lookAt −6,5/skala 1,7 (kart terpotong kanan) → −7,5/skala 1,25 (kart utuh, pembalap tersembunyi di balik panel) → −4,5 (lebih buruk) → −7,5/skala 1,0 + pembalap berdiri di depan-kanan → geser dunia +2,5 m → skala 0,9 final (kart + pembalap utuh di frame).
20. Versus-proof JSON vs PNG selalu beda (v1: 61 vs 94; v2 awal: 39 vs 5) karena game terus jalan selama ~2 dtk screenshot diambil → tool kini tekan Esc (pause) sebelum screenshot, lalu baca HUD P2 → JSON == PNG persis ("P2 DEMON — P6 LAP 1/3 — 0 KM/H"). P6 = nilai awal `place: 6` (6a-raceEngine.js:25) sebelum countdown selesai; tidak diperbaiki (di luar scope, engine tidak disentuh).
