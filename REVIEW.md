# REVIEW.md — AETHER KART (self-review + known defects)

## Verifikasi lolos
- 76 probe + 7 mission = 83 checks pass, 0 fail (drift 10, items 11, fruit 12, laps 11, modes 18, cameras 14, mission 7).
- gate.mjs 12/12 PASS; main.ts self-gate jalan (3.227 B ≤ 5 KB).
- Determinisme: dossier 2× byte-identik (sha256 eae2d0ff602bcee6e000bb3dae10138a81e5253d767b8ec79da020f51869dd9e, 648.075 B); semua 4 screenshot byte-identik di 2 run capture penuh (cover e22e989d…, select 67c99ae5…, finish b268c185…, trophy 28091b31…).
- 4 screenshot 1280×720, 93–107 KB, 0 console error, dilihat langsung.
- Blind panel: cover menang di antara 4 shot sendiri, verdict tercatat di tools/blind-panel-verdict.json (pool kompetitor kosong — lihat bawah).

## Perbaikan dari QC independen 3 Des (HEAD 2cdea48 → fix pass ini)
- **QC #1 (KRITIS) — 2P split-screen rusak → DIPERBAIKI + terverifikasi visual.** render.js/main.js kini membangun + sync mesh balapan versusRace (kart P2 + lawannya), HUD P2 sendiri (tools/versus-proof.png: "P2 DEMON — P1 LAP 1/3 — 94 KM/H"), input.js P1/P2 sepenuhnya independen (panah tidak lagi menggerakkan P1; Left-Shift vs Right-Shift terpisah via e.code). Bukti visual: tools/versus-proof.png, 0 console error.
- **QC #2 (SEDANG) — statistik trophy hardcode → DIPERBAIKI.** showTrophy kini memakai counter nyata: Total wins / Items used / Drift Boosts dijumlah dari cupResults (advanceCup mencatat itemUsed + driftBoosts per race); koin live = state.coins (bukan konstanta CUP_COINS — konstanta itu kini hanya target perfect-cup untuk mission_driver); podium shot = top 3 hasil race final yang sebenarnya (ELF/GHOST/CYBORG), bukan hardcode. Frame trophy kini menampilkan "Total wins: 3 • Items used: 45 • Drift Boosts: 15" — sama dengan mission_driver (45/15). "Circuit: Emerald Ruins" → "3 circuits — Emerald Ruins, Magma Foundry, Sky Citadel"; emoji 🏆 dihapus.
- **QC #3 — deskripsi shots.json overclaim → DIPERBAIKI.** Cover "5 AI ahead" → "P3 (2 AI ahead)" (sesuai tower posisi); finish "hits the leader before the FINISH LINE arch" kini benar — arch + garis kotak-kotak masuk frame, hit dengan gap ~35 m, ledakan terlihat; trophy "3D podium, gold trophy" → "podium recap … real cup stats" (jujur: panel DOM).
- **QC #4 — blind-panel verdict → DICATAT.** tools/blind-panel-verdict.json direkam dari blind-panel.png (pool kompetitor 0, dicatat jujur).
- **QC #5 — first-person lag headless → DIMITIGASI.** Driver mesh disembunyikan saat kamera first-person, jadi kepala tidak bisa memenuhi frame saat kamera tertinggal di fps rendah; verifikasi 60 fps di hardware nyata masih residual.
- **QC #6 — klaim mikro → DIPERBAIKI.** Mesh setir ditambahkan (berputar mengikuti steer, terlihat di first-person + chase); Esc pause kini benar-benar pause (tengah race); aerial kini benar 75° (geometri kamera diubah: vertikal 52 / horizontal 14); teks P2 README diperbaiki (Right-Shift + Enter); asap ban ditambahkan sebagai efek nyata (puff abu-abu saat drift, cap 6); "contrasting silhouettes" dijujurkan (satu chassis kart, driver berbeda); contact.mjs kini fitted-inside (contain, 768×432) sesuai RULES; perintah capture diperbaiki (ESM mengabaikan NODE_PATH — `node tools/capture.mjs` langsung); capture-report.json kini lengkap 4 entri; BUILD-NOTES `audio.js` → `10-audio.js`.

## Cacat yang diketahui + biaya judinya (untuk pre-submit disclosure)
1. **Pohon "lollipop"** (batang + 3 bola daun): berlapis, bukan segitiga datar — tapi sederhana, kurang lush dibanding referensi. Biaya: shot 1 & 3 terasa agak kosong di sisi lintasan; juri bisa nilai lingkungan kalah padat vs entry ber-vegetasi rimbun.
2. **Podium trofi di shot 4 adalah panel DOM (kotak CSS)**, bukan 3 karakter 3D berdiri di podium. Biaya: shot 4 membaca sebagai "layar hasil", bukan adegan podium 3D; kalah dramatis vs referensi trophy. Kart 3D tetap terlihat di belakang/bawah panel. TIDAK SEMPAT diperbaiki di fix pass ini (butuh staging podium 3D + re-capture; waktu habis untuk P0/P1).
3. **Cover hanya 1 kart AI terlihat di frame** (P3 → 2 di depan per tower, tapi yang satu sudah melewati arch dan keluar frame). Biaya: frame kurang padat vs brief "5 lawan AI di depan"; tower P1–P6 tetap menunjukkan 6 pembalap.
4. **Shot 3: mesh missile habis saat impact** — yang terlihat adalah ledakan (fireball oranye) + toast STAR-MISSILE HIT!, bukan proyektilnya. Biaya: momen hit terbaca lewat ledakan, bukan lewat roket yang sedang terbang.
5. **Langit cover masih didominasi biru muda di bagian atas** (gradien emas kini hidup + 3 awan besar ditambahkan, tapi pita emas hanya di horizon). Biaya: kurang "golden-hour" seperti referensi.
6. **HUD P1 menutupi sebagian viewport P2** (minimap + speedo P1 membentang di atas separuh kanan saat split-screen). Biaya: kosmetik di mode versus saja.
7. **First-person 60 fps belum terverifikasi di hardware nyata** (hanya headless 2,7 fps; mitigasi: driver disembunyikan). Biaya: risiko kecil kamera first-person bermasalah di grading live.
8. **Blind panel tanpa cover kompetitor** (pool kosong). Biaya: tidak ada bukti cover menang melawan entry lain — hanya menang melawan shot sendiri.

## Tidak ada cacat kritis yang diketahui setelah fix pass ini (2P + trophy sudah diperbaiki dan terverifikasi; semua gate hijau).
