# PROGRESS.md — AETHER KART (berangka)

Build: 3 Des 2026, 10:40–13:45 WIB (builder subagent, koordinator parent). Deadline lapor 13:45 WIB.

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
| gate.mjs | 12 pass, 0 fail (main.ts 3.227 B, shots 4, dossier 638.821 B) |
| **Total** | **76 probe + 7 mission = 83 checks pass, 0 fail** |

## Mission driver (input asli, tanpa teleport)
- Race 1 Emerald Ruins: P1, +50 pts, 49,0 dtk, fruit 10/10, items 15, drift boosts 6, 2.943 steps.
- Race 2 Magma Foundry: P1, +30 pts, 46,6 dtk, fruit 10/10, items 15, drift boosts 6, 2.797 steps.
- Race 3 Sky Citadel: P1, +20 pts, 52,9 dtk, fruit 10/10, items 15, drift boosts 3, 3.173 steps.
- Cup: 100/100, coins 663 (target 663).

## Screenshot (4, 1280×720 JPEG q82, 0 console error)
- 01-cover-race.jpg 107.076 B sha256 e22e989dafb194beaba224cbb188db50ad196b936fb0697e600f10f3a321c702 — LAP 2/3, P3, fruit 10/10 JUICED, STAR MISSILE, 161 KM/H, TURBO II CHARGING, finish arch ahead.
- 02-character-select.jpg 97.197 B sha256 67c99ae57f6a6221d99ba8d298360b439ebf231342205650a2aa65b3fa5aa0fd — 12 karakter, stats, 2 mode, preview kart 3D.
- 03-weapon-finish.jpg 101.537 B sha256 b268c1851405662dcc1a121faba4cd138459c5ff9b9de95ad6d72090d448fcb1 — LAP 3/3, P5, STAR-MISSILE HIT!, 161 KM/H, FINISH LINE arch, Magma Foundry.
- 04-adventure-trophy.jpg 94.650 B sha256 28091b31fca11a2cb96a74208c5a3e41d18a595b0e99284f0143ba1945104cb6 — 100/100, coins 663, rekap +50/+30/+20, 45 items, 15 drift boosts.

## Determinisme (bukti 2 run = byte sama)
- main.ts 2× run: dossier.json sha256 eae2d0ff602bcee6e000bb3dae10138a81e5253d767b8ec79da020f51869dd9e (identik), game/ + screenshots/ identik (diff -r kosong).
- Screenshot re-capture: semua 4 shot byte-identik di 2 run capture penuh yang berbeda (cover e22e989d…, select 67c99ae5…, finish b268c185…, trophy 28091b31…); staging Node cocok dengan capture browser (cover 2268 steps, finish 3573 steps).
- RNG terpusat: random.js mulberry32 + fork(label); tanpa Math.random / clock / network di sim (satu-satunya Math.random yang sempat ada di sparks + camera shake sudah diganti seeded/deterministik).

## Ukuran
- main.ts 3.227 B (≤5 KB, thin entry + self-gate). game/ 701.348 B, 23 entri (three.min.js 603.445 B r128). dossier.json 648.075 B (≤1,5 MiB). index.html 8.741 B.

## Blind panel
- tools/blind_panel.mjs: 4 slot (A cover, B select, C trophy, D finish — sealed, seed 99). Penilaian buta: A (cover) menang di antara 4 shot sendiri — verdict tercatat di tools/blind-panel-verdict.json (dijudikan SEBELUM membaca sealed file; sealed mengonfirmasi A = cover). CATATAN JUJUR: pool kompetitor kosong (0 cover kompetitor tersedia) — tidak ada perbandingan buta eksternal.

## Fix pass 3 Des (QC independen + Red Team — fixer subagent, koordinator parent)
- Cover re-stage ke Home Straight (arch + garis finis masuk frame, P3, TURBO II); langit gradien dipulihkan (hapus override solid) + 3 awan besar; asap drift diperbaiki (tidak lagi menelan kart); ledakan hit diperbaiki (fireball terlihat).
- Finish pindah ke Magma (lava + kerb oranye), gap kontrol 30–50 m, hit di frac 0,90 (P5), ledakan terlihat di target.
- 2P split-screen diperbaiki + bukti visual tools/versus-proof.png (kart P2 + HUD P2 + input independen).
- Trophy: angka nyata (45 items, 15 drift boosts), podium nyata (ELF/GHOST/CYBORG), koin live, 3 sirkuit, tanpa emoji.
- Teks: shots.json jujur; README "83 probe" → "76 probe + 7 mission"; aerial 75° kini benar; setir 3D nyata; Esc pause nyata; contact.mjs fitted-inside.
- Residual: podium trophy masih panel DOM (bukan 3D); first-person 60 fps belum terverifikasi hardware; blind pool kompetitor 0.

## Iterasi / perbaikan berbasis bukti (v1 → v2)
1. Missile tidak pernah kena: createMissile tidak menyetel speed (NaN) → perbaiki, speed 58 (JUICED 70).
2. Player selalu P6: progress finisher dihitung (lap-1)×L dengan lap dikunci 3 → lap finis = 4.
3. Cover staging gagal (balapan selesai duluan): drift tidak pernah charge + throttle cap tidak memperlambat di cruise → staging pakai rem untuk turun posisi + drift paksa.
4. Finish staging gagal (missile tidak tertembak): throttle cap tidak bekerja + slot item tertahan → rem + tembak item non-missile + jendela tembak 68–88% lap 3, gap <80 m.
5. Screenshot PNG 258–264 KB > cap → JPEG q82 (93–107 KB).
6. Select: HUD menembus overlay → class overlay-on; preview kart tersembunyi → podium emas + showroom orbit + lookAt offset.
7. Cover timeout 120 dtk: built.srng.next bukan fungsi (fork mengembalikan fungsi mentah) → srng().
