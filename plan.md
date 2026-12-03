# Rencana Build — best-racing-game-20261202-2000 / AETHER KART

**Kompetisi:** best-racing-game-20261202-2000
**Entry:** AETHER KART — kart racer 3D Three.js, 12 karakter fantasi, 5 item, Aether Fruit, drift 3-tier, 5 kamera, 2 mode (Adventure Trophy Cup + 2P Split-Screen)
**Penulis rencana:** Builder (subagent), 3 Des 2026 ~10:40 WIB
**Deadline lapor:** 13:45 WIB 3 Des 2026 (build + verifikasi lokal saja; JANGAN bundle/kit-check/submit)
**Pay line:** Top 50 dibayar ($1–$20); target Top 10, aim Top 3. Lapangan sudah 5.184 submission.
**Pola pemenang (1 paragraf):** Juri pairwise hanya melihat contact sheet screenshot (cover 768×480) + outline source dalam 1.536 token — entry menang bila dalam satu lirikan terbaca sebagai game balap lengkap: kamera chase 3D cerah di belakang kart berlapis besar di frame, lintasan berbentuk khas + landmark (gerbang finish megah, kincir, reruntuhan), HUD kaya berlabel besar (LAP 2/3, 156 KM/H, Aether Fruit 10/10 JUICED, slot senjata, bar Drift Boost, minimap bentuk lintasan, menara posisi), 5 lawan AI rapat di depan, isyarat kecepatan nyata (asap ban, percikan drift, speed lines). Satu hook sistemik terlihat di HUD + cover: Aether Fruit → JUICED + upgrade senjata, dipadu drift boost 3-tier dan 5 Mystery Item. Referensi gaya: 4 gambar user (race LAP 2/3, character select 12 karakter, weapon finish LAP 3/3, trophy podium) — game harus sesuai screenshot itu, jangan ada yang dikurangi.
Artefak riset: ../dossier.md · ../kit-verification.md · ../plan.md (PACK TOW DIGANTI — hook lama tidak dipakai)

## 1. Tugas

| # | Tugas | Hasil yang diharapkan | Bergantung pada | Pemilik |
|---|---|---|---|---|
| 1 | Repo baru meongs123 (dibuat setelah 03:00 WIB 3 Des), LICENSE MIT tanpa baris SPDX, .makefun/owner.json wallet 7xF3VspVJX1NnX4iQJsVY2ufEAQ1VVAXwZGwn133cg2y, vendor/makefun-game.ts byte-identik kit, main.ts ditulis sendiri | Repo siap build | — | Builder |
| 2 | Three.js r128 download CDN → game/vendor/three.min.js, verifikasi load offline | three.min.js 603.445 B, REVISION 128, load offline | 1 | Builder |
| 3 | Engine: 3 lintasan (Emerald Ruins / Magma Foundry / Sky Citadel), fisika arcade + drift 3-tier, 5 AI, lap 3x, posisi P1–P6, countdown, finish | Playable end-to-end, deterministik seed tetap | 2 | Builder |
| 4 | Sistem: Aether Fruit 0–10 + JUICED, 5 Mystery Item (Star-Missile, Shockwave Bomb, Aether Shield, Turbo Pepper, Slime Trap), 12 karakter ber-stat beda, 2 mode (Adventure Cup 3 lintasan + 2P split-screen) | Semua sistem berfungsi + teruji probe | 3 | Builder |
| 5 | Multi-camera controller (6b): 5 mode + transisi lerp + badge HUD + C / klik / tahan V | 5 kamera teruji di probe + browser | 3 | Builder |
| 6 | Art berlapis (HARAM geometris polos): kart chassis+kaca+roda+driver berlapis per karakter, pohon berbatang+daun, reruntuhan, kincir, tribun, gerbang finish, drop-shadow | 0 bentuk geometris polos sebagai objek dunia nyata | 3 | Builder |
| 7 | HUD + screens: title, character select 12 kartu + preview kart 3D, race HUD kaya, finish, trophy podium + rekap +50/+30/+20 = 100/100, coins 663 | HUD terbaca 768×480 dan 300px | 3–6 | Builder |
| 8 | Shot-scene system (?shot=cover/select/finish/trophy + __shotReady) + 4 screenshot 1280×720 ≤256 KiB dari run nyata via Playwright/Chromium | 4 shot nyata, sha256 tercatat | 7 | Builder |
| 9 | Probe-suite per mekanik + mission_driver menang Adventure Cup + determinisme 2× byte-identik | Semua probe PASS, determinisme terbukti | 8 | Builder |
| 10 | DESIGN.md + PROGRESS.md + REVIEW.md + README.md (angka padat, 5 kamera, determinisme) + commit + push, tree clean | Repo final, laporan ke koordinator | 9 | Builder |

## 2. Dependensi

- Tugas 2 butuh network CDN (unpkg) — sudah terverifikasi bisa di-download.
- Screenshot butuh Chromium headless + WebGL swiftshader di VM.
- Tidak ada dependensi tersembunyi lain.

## 3. Alokasi — kecocokan builder

| Tugas | Pemilik | Kekuatan terbukti | Gaya kerja |
|---|---|---|---|
| 1–10 | Builder (satu orang, subagent) | Pola build make.fun tim (PRISM/TERRACE): engine + probe + shot-scene + screenshot terverifikasi | Rencana-dulu, tulis modular, probe per mekanik, verifikasi di browser |

Catatan: tugas ini dikerjakan solo oleh satu subagent builder atas perintah koordinator (deadline ~3 jam, tidak ada tim paralel yang ditugaskan) — risiko dicatat di §4.

## 4. Skor risiko

| Tugas | Skor (1–5) | Alasan skor |
|---|---|---|
| 1 | 1 | Rutin, pernah dikerjakan |
| 2 | 2 | Pernah dikerjakan, CDN baru untuk repo ini |
| 3 | 4 | Engine 3D chase-cam + AI + 3 lintasan belum pernah dikerjakan tim ini |
| 4 | 3 | Sistem baru, ada jalan keluar (item/sistem jadi sekunder bila tidak terbaca) |
| 5 | 3 | Kamera baru, ada jalan keluar (default chase tetap jalan) |
| 6 | 3 | Art berlapis 3D lebih sulit dari 2.5D sebelumnya |
| 7 | 2 | HUD pola tim terbukti |
| 8 | 3 | Screenshot WebGL headless belum pernah dicoba di VM ini |
| 9 | 2 | Probe pola tim terbukti |
| 10 | 1 | Rutin |

**Skor total:** 24 / 50

**Ambang pemicu revisi:** 30 (60% dari maksimum, default berlaku). **Cap iterasi:** 2 putaran fix (perintah koordinator). Setelah cap, lapor apa adanya ke koordinator.

## 5. Freeze checklist — HANYA untuk langkah sensitif

Tidak ada submit/klaim/transaksi dalam tugas ini (koordinator yang submit). JANGAN bundle, JANGAN kit-check, JANGAN submit.

## 6. Kriteria selesai

- Game jalan offline di Chromium headless: 0 console error, 0 network request.
- Probe drift/items/fruit/laps/modes/cameras + mission_driver: semua PASS.
- 4 screenshot 1280×720, masing-masing ≤256 KiB, dari run nyata (bukan staging/edit).
- Determinisme: 2× capture sha256 sama.
- Repo push, tree clean, HEAD commit tercatat di laporan.
- Laporan ke koordinator sebelum 13:45 WIB: repo + HEAD, hasil probe mentah, determinisme, 4 screenshot (path+ukuran+sha256), cacat + biaya judi, rekomendasi submit YA/TIDAK.

## 7. Revisi

| Putaran | Tanggal | Yang berubah | Skor total baru |
|---|---|---|---|
| 0 (awal) | 2026-12-03 10:40 WIB | — | 24 |
