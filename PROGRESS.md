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
| mission_driver | 7 pass, 0 fail — cup 100/100, coins 663, items 45, drift boosts 11, 9.785 steps (v3: Magma 57,8 dtk, Sky 56,2 dtk — lintasan baru lebih panjang/berliku) |
| gate.mjs | 12 pass, 0 fail (main.ts 3.227 B, shots 4, dossier 777.569 B) |
| **Total** | **76 probe + 7 mission = 83 checks pass, 0 fail** |

## Mission driver (input asli, tanpa teleport) — v3
- Race 1 Emerald Ruins: P1, +50 pts, 49,0 dtk, fruit 10/10, items 15, drift boosts 6, 2.943 steps.
- Race 2 Magma Foundry: P1, +30 pts, 57,8 dtk, fruit 10/10, items 15, drift boosts 2, 3.469 steps.
- Race 3 Sky Citadel: P1, +20 pts, 56,2 dtk, fruit 10/10, items 15, drift boosts 3, 3.373 steps.
- Cup: 100/100, coins 663 (target 663).
- v2 (arsip): 49,0 / 46,6 / 52,9 dtk, boosts 6/6/3 = 15, steps 8.913 — Magma/Sky v3 lebih panjang (652,5 m / 666,3 m vs ~560 m) dan lebih berliku, jadi waktu naik dan autopilot lebih jarang drift (boost 11); hasil cup tidak berubah.

## Screenshot (4, 1280×720 JPEG q82, 0 console error) — v3, re-capture 3 Des 2026
- 01-cover-race.jpg 114.272 B sha256 8970504c266cb251c59f73d178d55e207bd3aed0fbaf7d39b9878a6d00cc1171 — LAP 2/3, P6, fruit 10/10 JUICED, STAR MISSILE, 126 KM/H, TURBO II BOOST! + api turbo biru-oranye, Sunset Esses + kincir angin, 3 AI rapat di depan.
- 02-character-select.jpg 107.765 B sha256 245d999ab579e08355cb80f285bf7dcbc3f8394bb7a36f6fe2a0c4030ea1b4d2 — 12 potret wajah prosedural, kart ELF membulat utuh + pembalap berdiri di panggung emas.
- 03-weapon-finish.jpg 110.307 B sha256 347de93753c82d8f6bc67251d1ef4f77e6bebb4be1fcc02426c4deadcebdd785 — LAP 3/3, P6, STAR-MISSILE HIT!, 149 KM/H, fireball besar + roket putih terbaca (profil samping) + gerbang FINISH LINE, Magma Foundry.
- 04-adventure-trophy.jpg 131.760 B sha256 81aebefb5075bf4d547904acdd81567a729243fcc206cdee7244cb549a8c248a — podium 3D 3 tingkat (ELF/GHOST/DEMON) + trofi emas jelas + kembang api radial + konfeti, rekap 100/100, coins 663.
- v2 (arsip): cover 12f9c75a… 124.429 B, select e7bc8cb7… 103.702 B, finish f7e9c67b… 103.293 B, trophy 065ecd5c… 124.810 B.

## Determinisme (bukti 2 run = byte sama) — v3
- main.ts 2× run: dossier.json sha256 28d32218b48e84d916d599bf0faa3369ad28e3a5ebfeecccf8258f0e2419cbc5 (identik), 777.569 B; game/ + screenshots/ identik (diff -r kosong).
- Screenshot re-capture: semua 4 shot byte-identik di 2 run capture penuh berturut-turut (run A & run B, 3 Des 2026): cover 8970504c…, select 245d999a…, finish 347de937…, trophy 81aebefb….
- v2 (arsip): dossier 5ee5b9ebb06324fcb2287089b79a4292c634de6c4fc4b841c49914e85db83348, 747.951 B; screenshot v2 12f9c75a… / e7bc8cb7… / f7e9c67b… / 065ecd5c….

## Ukuran
- main.ts 3.227 B (≤5 KB, thin entry + self-gate). game/ 756.952 B, 25 entri (three.min.js 603.445 B r128). dossier.json 777.569 B (≤1,5 MiB). index.html 9.879 B.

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

## Polish pass v3 (3 Des 2026, di atas f4cfd3b9 — 6 item brief, fisika + rumus skor tidak disentuh; semua file <350 baris; 76 probe + mission 7/7 + gate 12/12 tetap hijau)
1. **Podium shot 04 di-frame ulang** — kamera podium 21 m → 17 m, y +6,0 → +5,0 (di atas terrain), lookAt digeser 2,5 m ke arah podium local +X (sisi 3rd place); panel rekap dipersempit (.trophyLeft 430→380 px, .trophyRight 460→400 px); tier podium 2,6→2,3 m; trofi dinaikkan (bowl y 5,6→6,5); kart emas dipindah dari depan-tengah (0,0,4,2) ke samping kanan (4,9,0,3,0) rotasi −0,7; pohon di radius 14 m podium dibersihkan (3 pohon Emerald). Hasil: ELF/GHOST/DEMON utuh, trofi emas jelas di atas juara, "3rd" tidak terpotong panel (dilihat langsung di shot 04).
2. **Misil terbaca + api boost di cover** — `buildMissileMesh` v2 (bodi putih + band merah + hidung emas + star-tip + 4 sirip); ghost misil di finish kini 8 m di belakang blast, 4 m ke samping, skala 1,6, yaw +0,6 (profil samping — terbaca sebagai roket putih + sirip merah + hidung emas, dilihat langsung di shot 03); api turbo 3 lapis diulang (oranye 1,5 / biru 1,9 / putih 2,2 — inti terpanas menjulur paling jauh ke kamera, jadi terbaca sebagai api bukan segitiga datar); cover staging dibekukan saat boost AKTIF (satu step lepas drift, FLAME 1,4 dtk, 126 KM/H, TURBO II BOOST! — dilihat langsung di shot 01). Label tier HUD kini dinamis dari `boostKmh` (I/II/III), bukan hardcoded TURBO III.
3. **Geometri lintasan + lingkungan lebih kaya** — Magma 13 titik zigzag/hairpin (652,5 m), Sky 14 titik sweeper lebar + S-curve (666,3 m), Emerald tidak berubah (564,3 m); `elevationAt` per track (maks |y| 1,7–2,5 m) + `bankAt` dari kurvatur (clamp ±0,30); jalan mengikuti elevasi + banking (skirt timbunan di tepi); file baru `game/src/3b-environment.js` (263 baris): tekstur speckle seeded untuk tanah (per track) + kulit kayu, 3 varian pohon per track (broadleaf/pinus/mati-ember/awan) + awan berlapis ellipsoid; semua angka mission baru dilaporkan jujur (Magma 57,8 dtk, Sky 56,2 dtk, boost 11, steps 9.785).
4. **cupResults dinamis + versus-proof bersih** — HUD `Total Trophy Points` kini `cupResults.reduce((s,r)=>s+(r.points||0),0) / 100` (bukan literal 100/100); `tools/versus-proof.mjs` ditulis ulang: TANPA pause Esc (dulu banner PAUSED menutupi ~60% frame) — kedua kart dikendarai ~60 s wall time sampai top speed lalu HUD P2 dibaca sebelum DAN sesudah screenshot (identik: "P2 DEMON — P1 LAP 1/3 — 159 KM/H"); pack versus mundur 12 m dari P1 (P1 ELF hijau di viewport kiri, P2 DEMON merah di kanan, tidak tumpang tindih).
5. **Bar de-boxing** — kart membulat (ellipsoid + hidung membulat + side pod membulat + seat back membulat + spoiler sayap melengkung + fender half-tori + suspensi strut + coil + roda ban/hub/5 jari-jari/ring emas + knalpot ber-ring); driver berlengan (torso silinder meruncing + bahu bola + lengan silinder + sarung tangan + kaki + sepatu membulat, trait per karakter tanpa kerucut kecuali yang memang runcing: tanduk/telinga); lintasan banking + elevasi + penampang/wall beda per track; pohon/prop bervariasi + bertekstur.
6. **Bug mobil hadap belakang — DIREPRODUKSI lalu DIPERBAIKI (bukti nyata)** — `tools/drive-test.mjs` (game live, tanpa `?shot=`, Enter → Adventure, tahan W, screenshot start + mid-race): PRE-fix (drive-test-pre-start.png sha a649e259…, drive-test-pre-mid.png sha dff745ef…) — kart ELF di garis start menampakkan hidung + lampu depan + WAJAH pengemudi + setir menghadap kamera chase (kart menghadap ke belakang, terbukti); kerb miring (bug rotasi −heading). Akar masalah: mesh kart forward = +Z tapi `render.js` memakai `rotation.y = -pose.heading` (yang benar untuk mesh +Z-forward adalah +heading). Fix: `rotation.y = pose.heading` di syncKart/syncMissiles/explosion ghost + `+pose.heading` untuk kerb/finish/arch/grandstand/fence di 3-kartBuilder.js. POST-fix (drive-test-post-start.png sha 63fb30cd…, drive-test-post-mid.png sha a17ce4d1…) — kart menampakkan BAGIAN BELAKANG ke kamera chase (seat back membulat, spoiler melengkung, knalpot, lampu rem merah, belakang tudung + telinga pengemudi) menghadap ke depan saat GO! dan di 149 KM/H; kerb sejajar tepi jalan; 0 console error di kedua run.
- **Bug turunan v3 (cover jadi rumput semua — ditemukan dari screenshot, bukan teori):** elevasi lintasan turun sampai −2,25 m (Sunset Esses) sementara tanah berupa disc DATAR di −0,05 → disc mengubur jalan + kart di setiap lembah (shot cover pertama = rumput semua, kart tak terlihat). Fix: terrain bergelombang (`terrainHeightAt` di 3b-environment.js — plane 560×560, 96×96 segmen, mengikuti permukaan jalan ber-banking dan merata ke datar 12–40 m dari jalan); pohon/reruntuhan/kincir/tribun/pagar/semak/bunga + podium + kamera podium duduk di atas terrain.
- **Staging cover, 2 kegagalan sebelum berhasil:** charge ≥1,5 → kart melaju ~44 m/s saat drift dan melewati pack (P6→P4) sebelum stop (home=7200, lap 4); throttle 0 di zona drift → kart stall off-track (steer=1 geser lateral ke clamp 6,2, speed <6, drift batal, speed 0,0, frac 0,77). Solusi final: threshold v2 (charge >0,9, frac >0,78, place ≥5, lap 2, fruit 10) + throttle 0,6, lalu SATU step lepas drift (FLAME 1,4 dtk, 126 KM/H, P6).
- **Klaim QC v2 (sudah benar, diverifikasi ulang di v3):** 76 probe 0 fail, mission 7/7, gate 12/12, determinisme dossier 2× byte-identik.
