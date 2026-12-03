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
| **Total** | **83 pass, 0 fail** |

## Mission driver (input asli, tanpa teleport)
- Race 1 Emerald Ruins: P1, +50 pts, 49,0 dtk, fruit 10/10, items 15, drift boosts 6, 2.943 steps.
- Race 2 Magma Foundry: P1, +30 pts, 46,6 dtk, fruit 10/10, items 15, drift boosts 6, 2.797 steps.
- Race 3 Sky Citadel: P1, +20 pts, 52,9 dtk, fruit 10/10, items 15, drift boosts 3, 3.173 steps.
- Cup: 100/100, coins 663 (target 663).

## Screenshot (4, 1280×720 JPEG q82, 0 console error)
- 01-cover-race.jpg 105.553 B sha256 1de1174ae8227cd97b46d86522cce81405bc52cd3c538b5d0bbe508896502391 — LAP 2/3, P3, fruit 10/10 JUICED, STAR MISSILE, 161 KM/H, TURBO III CHARGING.
- 02-character-select.jpg 96.973 B sha256 3c5802b8b551c0f6fc7d8b7956cb783cd5efd0dd6f2af7c31fb5281cd7e3830e — 12 karakter, stats, 2 mode, preview kart 3D.
- 03-weapon-finish.jpg 106.931 B sha256 6cd805d35ca12bb15fe29cf7988ef6c06e018d83be088d7a7992af2f19972670 — LAP 3/3, P2, STAR-MISSILE HIT!, 147 KM/H, FINISH LINE.
- 04-adventure-trophy.jpg 93.089 B sha256 46b065783ce127188a96f46f8d4114f48a48f4070e55c2c89ed819bb2d9872cb — 100/100, coins 663, rekap +50/+30/+20.

## Determinisme (bukti 2 run = byte sama)
- main.ts 2× run: dossier.json sha256 fc02b6bc20687e68ecbce6b7e9ab899ed372c629592f90b278369b18f02ac857 (identik), game/ + screenshots/ identik (diff -r kosong).
- Screenshot re-capture: cover 1de1174a… dan trophy 46b06578… byte-identik di 2 run capture penuh yang berbeda; select kembali ke sha yang sama persis (3c5802b8…) setelah revert sudut showroom.
- RNG terpusat: random.js mulberry32 + fork(label); tanpa Math.random / clock / network di sim (satu-satunya Math.random yang sempat ada di sparks + camera shake sudah diganti seeded/deterministik).

## Ukuran
- main.ts 3.227 B (≤5 KB, thin entry + self-gate). game/ 701.348 B, 23 entri (three.min.js 603.445 B r128). dossier.json 638.821 B (≤1,5 MiB). index.html 8.741 B.

## Blind panel
- tools/blind_panel.mjs: 4 slot (A cover, B select, C trophy, D finish — sealed, seed 99). Penilaian buta: A (cover) menang di antara 4 shot sendiri. CATATAN JUJUR: pool kompetitor kosong (0 cover kompetitor tersedia) — tidak ada perbandingan buta eksternal.

## Iterasi / perbaikan berbasis bukti (v1 → v2)
1. Missile tidak pernah kena: createMissile tidak menyetel speed (NaN) → perbaiki, speed 58 (JUICED 70).
2. Player selalu P6: progress finisher dihitung (lap-1)×L dengan lap dikunci 3 → lap finis = 4.
3. Cover staging gagal (balapan selesai duluan): drift tidak pernah charge + throttle cap tidak memperlambat di cruise → staging pakai rem untuk turun posisi + drift paksa.
4. Finish staging gagal (missile tidak tertembak): throttle cap tidak bekerja + slot item tertahan → rem + tembak item non-missile + jendela tembak 68–88% lap 3, gap <80 m.
5. Screenshot PNG 258–264 KB > cap → JPEG q82 (93–107 KB).
6. Select: HUD menembus overlay → class overlay-on; preview kart tersembunyi → podium emas + showroom orbit + lookAt offset.
7. Cover timeout 120 dtk: built.srng.next bukan fungsi (fork mengembalikan fungsi mentah) → srng().
