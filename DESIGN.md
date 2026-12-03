# DESIGN.md — "THE BAR" — AETHER KART

## The game in one line
AETHER KART — a 3D kart racer (Three.js r128, vendored, zero-network): 12 fantasy racers,
3 tracks, Aether Fruit → JUICED weapon upgrades, 5 Mystery Items, 3-tier drift boost,
5 cameras, Adventure Trophy Cup (3 races, 100/100) + 2P local split-screen versus.

## Sumbu A — Kriteria 1: kelengkapan harfiah (yang memutuskan pairwise duluan)
Pembanding: house game #2 (starter — bukan game balap) dan modal entry generik (top-down 2D,
mobil geometris, oval datar, tanpa posisi, tanpa hasil finis).
Target "must beat on every axis":
- [x] Cover (768×480 DAN 300 px): track + kart + LAP 2/3 + 127 KM/H + P6 + Aether Fruit 10/10 JUICED + STAR MISSILE + TURBO II BOOST! + minimap bentuk lintasan + mystery crate + fruit line di depan + kincir angin di kejauhan — semua terbaca tanpa zoom.
- [x] 4 shot, 4 beat berbeda (mid-race drift / character select / weapon finish / trophy podium).
- [x] Finish line yang berarti: shot 3 = STAR-MISSILE HIT! di LAP 3/3 + banner FINISH LINE + arch batu membulat + garis kotak-kotak di frame (Magma Foundry, P6, gap ~30 m saat hit — terukur 29,5 m, seed 7, probe node stageShot) + bola api besar berlapis + misil beku di titik hantam; shot 4 = hasil cup (P1–P3, +50/+30/+20, 100/100, 663 coins).

## Sumbu B — Kriteria 2: depth yang TERLIHAT
- [x] Aether Fruit 0–10 di HUD, JUICED menyala saat 10/10; JUICED upgrade senjata (missile 58→70 m/s, turbo +34→+44 km/h).
- [x] Menara posisi P1–P6 selalu di layar; paket rapat: autopilot mission menang P1 dengan selisih tipis (49,0 dtk vs AI ~51 dtk).
- [x] 12 karakter, stat Speed/Accel/Drift semua berbeda (12 triple unik); 3 lintasan (Emerald Ruins / Magma Foundry / Sky Citadel) dengan palet + landmark berbeda; corner names per lintasan (Magma tidak lagi memakai nama Emerald).
- [x] 2P split-screen versus terverifikasi visual (tools/versus-proof.png): mesh balapan P2 + HUD P2 + kontrol P1/P2 independen (WASD/Left-Shift vs Arrows/Right-Shift).
- [x] Drift 3-tier terlihat: percikan api roda belakang + bar TURBO I/II/III + speed lines (FOV 62→76 saat boost).

## Sumbu C — Kriteria 3+4: feel, polish, look
- [x] Kecepatan terlihat: speedometer berubah antar shot (127 / 149 km/h), asap ban tebal + percikan drift + api turbo biru-oranye + speed lines di tepi layar saat boost.
- [x] Drift terbaca tanpa suara: shot 1 = TURBO II BOOST! + api turbo biru-oranye + asap ban + speed lines.
- [x] Start terasa seperti start: countdown 3-2-1-GO + grid 6 kart (probe_laps: countdown gates the start).
- [x] Art berlapis (HARAM geometris — v3c: TIDAK ADA BoxGeometry tersisa kecuali crate misteri, yang memang kotak di semua kart racer): kart = bodi ellipsoid membulat + hidung membulat + fender lengkung di atas roda + suspensi (strut + coil) + roda (ban + hub + 5 jari-jari silinder + ring) + spoiler sayap melengkung + kaca kokpit; driver = **Ronde 4: 5 slot memakai mesh GLB rigged + animated asli (KayKit Knight/Barbarian/Mage/Rogue_Hooded + Quaternius Alien — CC0, <500 KB/slot, pose duduk Sit_Chair_*/Alien_Sitting, Cheer di podium)**; 7 slot lainnya tetap driver prosedural (torso silinder meruncing + bahu bulat + lengan silinder + sarung tangan + kaki silinder + sepatu membulat + trait per karakter (tanduk/sayap berlapis ellipsoid/halo/taring/dll)); alam = pohon bertekstur kulit kayu + kanopi speckle (4 varian: broadleaf/pinus/oak-melebar/mati-ember/awan — broadleaf + oak berdahan, semak pangkal, skala 0,75–1,5; **Ronde 4: pinus LatheGeometry profil melengkung**) + semak + bunga + pagar kayu berpuncak bola + reruntuhan berpilar silinder + kincir berbilah ellipsoid + tribun berjenjang membulat + gerbang finish batu membulat (pilar silinder + cincin torus + pita kotak-kotak melengkung) + kerb pita dome kontinu + terrain bergelombang mengikuti jalan.
- [x] **Ronde 4 — rendering mewah (§8.3): langit GLSL gradient dome (indigo→emas + matahari + glow, deterministik, tanpa uniform waktu) · MeshStandardMaterial ganti Lambert · ACESFilmicToneMapping exposure 1,15 · lampu dir 1,0 / ambient 0,45 / hemisphere 0,45 (fix F2 — naik dari 0,7/0,2/0,2; rumput Emerald dijenuhkan 0x5da24a→0x3ccc22 karena ACES mendesaturasi di total cahaya 1,9 — lihat REVIEW R1) · antialias + soft shadow 2048 + fog. Kehalusan jujur 7,0/10 (QC independen; v3d 6,5/10).**
- [x] Satu bentuk lintasan yang diingat: loop ginjal Emerald Ruins + minimap hijau bentuknya; landmark kincir + gerbang finish batu membulat (pilar silinder + cincin torus + pita kotak-kotak melengkung). Magma zigzag 652,5 m + Sky sweeper 666,3 m — ketiganya beda bentuk di minimap.
- [x] Character select: 12 potret wajah ilustrasi prosedural (bukan huruf), kart utuh + pembalap berdiri di podium emas; trophy: podium 3D 3 tingkat + piala emas + kembang api + konfeti di langit senja.
- [x] UI di tepi frame, tidak menutupi jalan; HUD DOM tajam di 768×480 dan 300 px.

## Art Bible
- Palet Emerald: langit biru-emas (#87c5e8→#ffe9a8), rumput #5da24a, aspal #4a4a52, kerb merah-putih. Magma: langit senja #3a1f2e→#ff7a2a, kerb oranye. Sky: biru #6fb7ff→#fff3c4, kerb biru-putih.
- Kart (12): warna unik per karakter; Elf hijau (5/8/9), Demon merah (8/5/5), Ghost biru pucat (9/6/6), Golem biru batu (6/5/9), dst — lihat 2-characters.js.
- Lintasan: Emerald 564 m, 8 tikungan bernama (T1 Ruins Bend … T8 Home Straight); Magma 652,5 m zigzag 13 titik + Sky 666,3 m sweeper 14 titik — bentuk ketiganya beda signifikan di minimap; semua lintasan ber-elevasi (±2,5 m) + banking (tepi dalam lebih rendah) + terrain bergelombang.
- HUD: LAP 30 px, speed 52 px, headline 26 px, fruit bar 220 px, minimap 220×170.
- Shot: 1-cover (chase, P6 pack, TURBO II BOOST! + api turbo, crate + fruit line + windmill) / 2-select (12 illustrated portraits + full kart + standing driver on the gold podium) / 3-finish (missile hit, LAP 3/3, fireball berlapis + cincin vertikal + ember streaks + readable white rocket side-profile skala 3,4 + smoke trail, ~34 px di 300 px, hidung emas ke arah blast; arch: tengah lintel bersih — kanan tertutup fireball, BUKAN utuh) / 4-trophy (3D podium bulat ELF/GHOST/DEMON + gold trophy + radial fireworks + confetti, recap 100/100).

## Kamera (5 mode, 6b-cameraController.js)
CHASE CAM (default, FOV 62→76 saat turbo, shake saat ledakan) · FIRST-PERSON (kokpit, kemudi visual ikut belok) · AERIAL VIEW (bird-eye 75°, seluruh tikungan) · DRIFT ACTION (low-angle, ayun saat drift) · LOOK-BACK (tahan V / klik kanan). Ganti via C atau klik badge HUD; transisi smooth lerp ~0,4 dtk.

## Rumus (kontrak angka)
- Top speed = 132 + Speed×3,4 km/h (149–166); accel = 26 + Accel×2,6 m/s²; grip = 0,55 + Drift×0,045.
- Drift: SPARK <0,7 dtk → boost 0,8 dtk +18 km/h; FLAME <1,5 dtk → 1,4 dtk +30; OVERDRIVE ≥1,5 dtk → 2,2 dtk +46.
- Coins per race = 71 + 3×points + 5×fruit; perfect cup = 663. Cup points: menang race 1 +50, race 2 +30, race 3 +20 = 100/100.
- JUICED: top speed +8%, missile 58→70 m/s, turbo +34→+44 km/h, shield 6→9 dtk.
