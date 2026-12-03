# PROGRESS.md — AETHER KART (berangka)

Build: 3 Des 2026, 10:40–13:45 WIB (builder subagent, koordinator parent). Deadline lapor 13:45 WIB.

Polish pass v2: 3 Des 2026 (builder subagent yang sama, di atas HEAD c1968de) — laporan ini TERLAMBAT vs deadline builder 13:00 WIB (iterasi framing select/trophy + re-run determinisme + perbaikan versus-proof; selesai ~13:25 WIB, masih sebelum batas lapor koordinator 14:15 WIB).

## Probe-suite (tools/check.mjs — 6 probe + mission_driver + gate)

| Probe | Hasil |
|---|---|
| probe_drift | 10 pass, 0 fail (SPARK/FLAME/OVERDRIVE + boost time + speed naik) |
| probe_items | 11 pass, 0 fail (5 item, missile hit, shield block, JUICED upgrade) |
| probe_fruit | 12 pass, 0 fail (10/track, JUICED di 10/10, top speed +8%) |
| probe_laps | 11 pass, 0 fail (LAP 1→3, finish, P1, +50 pts, 3 lap times) |
| probe_modes | 18 pass, 0 fail (12 karakter unik, cup +50/+30/+20=100, versus 2 race) |
| probe_cameras | 14 pass, 0 fail (5 mode, cycle, blend, FOV 62→76, shake deterministik) |
| mission_driver | 7 pass, 0 fail — cup 100/100, coins 663, items 45, drift boosts 15, 8.913 steps |
| gate.mjs | 12 pass, 0 fail (main.ts 3.227 B, shots 4, dossier 747.951 B) |
| **Total** | **76 probe + 7 mission = 83 checks pass, 0 fail** |

## Mission driver (input asli, tanpa teleport)
- Race 1 Emerald Ruins: P1, +50 pts, 49,0 dtk, fruit 10/10, items 15, drift boosts 6, 2.943 steps.
- Race 2 Magma Foundry: P1, +30 pts, 46,6 dtk, fruit 10/10, items 15, drift boosts 6, 2.797 steps.
- Race 3 Sky Citadel: P1, +20 pts, 52,9 dtk, fruit 10/10, items 15, drift boosts 3, 3.173 steps.
- Cup: 100/100, coins 663 (target 663).

## Screenshot (4, 1280×720 JPEG q82, 0 console error) — v2, re-capture 3 Des 2026
- 01-cover-race.jpg 124.429 B sha256 12f9c75a37f8b1c5aa7b9f0e80a8700bb2ea4d4a61efe673e936d8e9e75d2fd3 — LAP 2/3, P6, fruit 10/10 JUICED, STAR MISSILE, 125 KM/H, TURBO II CHARGING, Sunset Esses + kincir angin, 3 AI rapat di depan.
- 02-character-select.jpg 103.702 B sha256 e7bc8cb79d91b0ad0a1b122eb611c82e3d957218d5643f3efde2c03b8f6a2108 — 12 potret wajah prosedural, kart ELF utuh + pembalap berdiri di panggung emas.
- 03-weapon-finish.jpg 103.293 B sha256 f7e9c67b0b192521cb2267dcba3b978109fc633567691ec0d43d300181e019ee — LAP 3/3, P5, STAR-MISSILE HIT!, 161 KM/H, fireball besar + gerbang FINISH LINE, Magma Foundry.
- 04-adventure-trophy.jpg 124.810 B sha256 065ecd5c02bc6b1789d0e3fefb371bf66c5d314ec208c270de23fb1f946b6466 — podium 3D 3 tingkat (ELF/GHOST/CYBORG) + trofi emas + kembang api & konfeti, rekap 100/100, coins 663.
- v1 (arsip): cover e22e989d… 107.076 B, select 67c99ae5… 97.197 B, finish b268c185… 101.537 B, trophy 28091b31… 94.650 B.

## Determinisme (bukti 2 run = byte sama) — v2
- main.ts 2× run: dossier.json sha256 5ee5b9ebb06324fcb2287089b79a4292c634de6c4fc4b841c49914e85db83348 (identik), 747.951 B; game/ + screenshots/ identik (diff -r kosong).
- Screenshot re-capture: semua 4 shot byte-identik di 2 run capture penuh berturut-turut (run B & run C, 3 Des 2026): cover 12f9c75a…, select e7bc8cb7…, finish f7e9c67b…, trophy 065ecd5c…; staging Node cocok dengan capture browser (cover 2210 steps, finish 3573 steps).
- v1 (arsip): dossier eae2d0ff602bcee6e000bb3dae10138a81e5253d767b8ec79da020f51869dd9e, 648.075 B; screenshot v1 e22e989d… / 67c99ae5… / b268c185… / 28091b31….
- RNG terpusat: random.js mulberry32 + fork(label); tanpa Math.random / clock / network di sim (satu-satunya Math.random yang sempat ada di sparks + camera shake sudah diganti seeded/deterministik).

## Ukuran
- main.ts 3.227 B (≤5 KB, thin entry + self-gate). game/ 738.223 B, 24 entri (three.min.js 603.445 B r128). dossier.json 747.951 B (≤1,5 MiB). index.html 9.879 B.

## Blind panel
- tools/blind_panel.mjs: 4 slot (A cover, B select, C trophy, D finish — sealed, seed 99). Penilaian buta: A (cover) menang di antara 4 shot sendiri — verdict tercatat di tools/blind-panel-verdict.json (dijudikan SEBELUM membaca sealed file; sealed mengonfirmasi A = cover). CATATAN JUJUR: pool kompetitor kosong (0 cover kompetitor tersedia) — tidak ada perbandingan buta eksternal.

## Fix pass 3 Des (QC independen + Red Team — fixer subagent, koordinator parent)
- Cover re-stage ke Home Straight (arch + garis finis masuk frame, P3, TURBO II); langit gradien dipulihkan (hapus override solid) + 3 awan besar; asap drift diperbaiki (tidak lagi menelan kart); ledakan hit diperbaiki (fireball terlihat).
- Finish pindah ke Magma (lava + kerb oranye), gap kontrol 30–50 m, hit di frac 0,90 (P5), ledakan terlihat di target.
- 2P split-screen diperbaiki + bukti visual tools/versus-proof.png (kart P2 + HUD P2 + input independen).
- Trophy: angka nyata (45 items, 15 drift boosts), podium nyata (ELF/GHOST/CYBORG), koin live, 3 sirkuit, tanpa emoji.
- Teks: shots.json jujur; README "83 probe" → "76 probe + 7 mission"; aerial 75° kini benar; setir 3D nyata; Esc pause nyata; contact.mjs fitted-inside.
- Residual: podium trophy masih panel DOM (bukan 3D) → DIPERBAIKI di v2 (podium 3D + kembang api + konfeti, lihat bawah); first-person 60 fps belum terverifikasi hardware; blind pool kompetitor 0.

## Iterasi / perbaikan berbasis bukti (v1 → v2)
1. Missile tidak pernah kena: createMissile tidak menyetel speed (NaN) → perbaiki, speed 58 (JUICED 70).
2. Player selalu P6: progress finisher dihitung (lap-1)×L dengan lap dikunci 3 → lap finis = 4.
3. Cover staging gagal (balapan selesai duluan): drift tidak pernah charge + throttle cap tidak memperlambat di cruise → staging pakai rem untuk turun posisi + drift paksa.
4. Finish staging gagal (missile tidak tertembak): throttle cap tidak bekerja + slot item tertahan → rem + tembak item non-missile + jendela tembak 68–88% lap 3, gap <80 m.
5. Screenshot PNG 258–264 KB > cap → JPEG q82 (93–107 KB).
6. Select: HUD menembus overlay → class overlay-on; preview kart tersembunyi → podium emas + showroom orbit + lookAt offset.
7. Cover timeout 120 dtk: built.srng.next bukan fungsi (fork mengembalikan fungsi mentah) → srng().

## Polish pass v2 (3 Des 2026, HEAD c1968de → commit baru di main)
Lima item brief, semua diimplementasikan di atas c1968de (fisika + rumus skor tidak disentuh; semua file <350 baris; 76 probe + mission 7/7 + gate 12/12 tetap hijau, lihat tabel di atas):
1. **12 potret wajah prosedural** — file baru `game/src/11-visuals.js` (252 baris): `bakePortrait(c)` 128×128 OffscreenCanvas per karakter (topi pilot, mata alien besar, tanduk demon, tudung elf + telinga lancip, taring orc, halo angel, ghost melayang, wolf, mata laser cyborg, goblin, sisik dragonkin, kristal golem); kartu karakter di `8-hud.js` kini pakai `<img>` potret, bukan huruf kapital. Select showroom: kart skala 0,9 di (2,5, 0,5, 6) + pembalap berdiri (klon driver, skala 1,25) di (0,9, 0,5, 7,6), kamera orbit radius 9,5 / tinggi 4,2 / lookAt (−7,5, 1,1, 6) — kart utuh + pembalap utuh di kanan panel (dilihat langsung di shot 02).
2. **Chase cam + kepadatan aksi** — cover re-stage ke Sunset Esses P6 (bukan Home Straight P3): 3 AI rapat di depan (Angel 4 m, Demon 7 m, Alien 13 m) + 2 AI jauh ~60 m; drift charge 0,90, 125 KM/H, STAR MISSILE siap; buah + crate di depan dibiarkan terlihat di shot-mode (lihat cacat #9 di REVIEW.md); api turbo biru-oranye + asap ban (radius 0,35, cap 6, hidup 0,5 dtk) + speed lines di tepi layar saat boost/drift keras.
3. **Lingkungan golden hour** — pohon berlapis (batang runcing + 5 gumpal dedaunan + semak bawah, 70 pohon, jarak ≥13 m dari jalan); reruntuhan pilar + balok lintel + blok jatuh; kincir angin kedua di Emerald (frac 0,90) terlihat di cover; langit gradien biru-ke-emas + 70 bintang seeded di langit trophy (dusk).
4. **Ledakan besar + misil** — fireball r 5,0/3,4/2,0 + 12 shard di luar blast (radius 6,0) + misil beku 7 m di belakang pusat ledakan; toast STAR-MISSILE HIT! kontras; hit di LAP 3/3 depan gerbang FINISH LINE (shot 03 dilihat langsung — misil beku TIDAK terbaca jelas sebagai roket, lihat cacat #10 REVIEW.md).
5. **Podium 3D mewah** — `buildPodiumGroup`: 3 tingkat batu (emas/perak/perunggu) + 3 pembalap berdiri + trofi emas di atas juara + kart emas di depan + 3 kembang api (18 bola tiap) + 36 konfeti; langit dusk + awan digelapkan; panel rekap tetap bersih di kanan (shot 04 dilihat langsung).
- **Versus-proof diperbaiki (angka basi 61 vs 94):** `tools/versus-proof.mjs` kini pause game (Esc) SEBELUM screenshot, lalu baca HUD P2 — JSON kini sama persis dengan frame PNG: `{"text": "P2 DEMON — P6  LAP 1/3  —  0 KM/H", "display": "block"}`, errors 0. P6 adalah nilai awal `place` (6a-raceEngine.js:25, `place: 6`) yang baru dihitung ulang setelah countdown selesai — frame dibekukan saat countdown, jadi P6 BUKAN posisi nyata; dicatat jujur, bukan diperbaiki (di luar scope v2, engine tidak disentuh). Kart P1/P2 juga tumpang tindih di garis start (dua balapan berbagi slot grid 0 di scene yang sama) — bukti P2 (kart + HUD di viewport kanan) tetap valid.
- **Klaim QC v1 (sudah benar di c1968de, diverifikasi ulang di v2 — bukan klaim baru):** mesh setir 3D ada (3-kartBuilder.js, berputar ikut steer); Esc pause mid-race ada (main.js step()); aerial 75° benar (geometri 6b-cameraController.js); teks 2P benar ("P2 Arrows + Right-Shift drift + Enter item"); asap ban nyata (render.js, puff saat drift).
