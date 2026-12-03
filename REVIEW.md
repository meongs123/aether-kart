# REVIEW.md — AETHER KART (self-review + known defects)

## Verifikasi lolos
- 83 probe pass, 0 fail (drift 10, items 11, fruit 12, laps 11, modes 18, cameras 14, mission 7).
- gate.mjs 12/12 PASS; main.ts self-gate jalan (3.227 B ≤ 5 KB).
- Determinisme: dossier 2× byte-identik (sha256 fc02b6bc…); cover + trophy byte-identik di 2 run capture.
- 4 screenshot 1280×720, 93–107 KB, 0 console error, dilihat langsung.
- Blind panel: cover menang di antara 4 shot sendiri (pool kompetitor kosong — lihat bawah).

## Cacat yang diketahui + biaya judinya (untuk pre-submit disclosure)
1. **Pohon "lollipop"** (batang + 3 bola daun): berlapis, bukan segitiga datar — tapi sederhana, kurang lush dibanding referensi. Biaya: shot 1 & 3 terasa agak kosong di sisi lintasan; juri bisa nilai lingkungan kalah padat vs entry ber-vegetasi rimbun.
2. **Podium trofi di shot 4 adalah panel DOM (kotak CSS)**, bukan 3 karakter 3D berdiri di podium. Biaya: shot 4 membaca sebagai "layar hasil", bukan adegan podium 3D; kalah dramatis vs referensi trophy. Kart 3D tetap terlihat di belakang panel.
3. **Cover hanya 2 lawan AI terlihat di depan** (P3 → 2 di depan, sisanya di belakang/di tikungan). Biaya: brief minta "5 lawan AI di depan"; tower posisi P1–P6 tetap menunjukkan 6 pembalap, tapi frame kurang padat.
4. **Shot 3: kart pemain dan target missile saling tumpang tindih** saat hit (target berputar di tempat sementara pemain menerjang). Biaya: momen hit terasa seperti tabrakan acak, bukan missile yang jelas terlihat.
5. **Gerbang finish tidak terlihat di shot 3** (arch ~100 m di depan, di balik tikungan); "FINISH LINE" hanya lewat banner HUD + toast. Biaya: kriteria "finish line yang berarti" hanya terpenuhi lewat teks, bukan arsitektur.
6. **2P split-screen belum diuji di browser** (hanya probe simulasi; render scissor viewport ada tapi belum diverifikasi visual). Biaya: klaim versus 2P di README tidak didukung screenshot; risiko render split salah di grading.
7. **Pergantian kamera live di browser belum diverifikasi visual** (probe hanya matematika kamera; shot hanya pakai CHASE CAM). Biaya: mode kamera 2–5 diklaim di README tanpa bukti gambar.
8. **Blind panel tanpa cover kompetitor** (pool kosong). Biaya: tidak ada bukti cover menang melawan entry lain — hanya menang melawan shot sendiri.
9. **Langit cover datar biru muda** di bagian atas frame (gradien emas hanya di horizon). Biaya: kurang "golden-hour" seperti referensi; frame terasa lebih polos di langit.

## Tidak ada cacat kritis (game jalan, 0 console error, semua gate hijau).
