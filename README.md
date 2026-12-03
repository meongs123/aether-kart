# AETHER KART — make.fun Best Racing Game 20261202-2000

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/meongs123/aether-kart/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/meongs123/aether-kart/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Kart racer 3D (Three.js r128, vendored, zero-network): 12 fantasy racers, 3 tracks, Aether Fruit → JUICED weapon upgrades, 5 Mystery Items, 3-tier drift boost, 5 cameras, Adventure Trophy Cup + 2P local split-screen versus. Fee $0, pot $100, 50 places.

## Numbers (verified, not claimed)
- **Probes: 76 probes + 7 mission = 83 checks pass, 0 fail** — drift 10, items 11, fruit 12, laps 11, modes 18, cameras 14, mission_driver 7. Gate 12/12 PASS.
- **Mission driver (real inputs, no teleport): wins all 3 races P1** — Emerald 49.0 s (+50), Magma 46.6 s (+30), Sky 52.9 s (+20) — **cup 100/100, coins 663** (target 663), 45 items used, 15 drift boosts, 8,913 steps.
- **Screenshots: 4 × 1280×720 JPEG, 103–125 KB (≤256 KiB), 0 console errors** — 01-cover-race (LAP 2/3, P6, fruit 10/10 JUICED, STAR MISSILE, 125 KM/H, TURBO II CHARGING, Sunset Esses + windmill, 3 AI tight ahead) · 02-character-select (12 procedural face portraits + whole 3D kart + standing driver on the gold stage) · 03-weapon-finish (STAR-MISSILE HIT!, LAP 3/3, P5, 161 KM/H, big fireball + FINISH LINE arch, Magma Foundry) · 04-adventure-trophy (3D podium with ELF/GHOST/CYBORG + gold trophy + fireworks & confetti, 100/100, 663 coins, recap +50/+30/+20, 45 items, 15 drift boosts).
- **Determinism (contract): 2× main.ts runs → dossier.json sha256 5ee5b9ebb06324fcb2287089b79a4292c634de6c4fc4b841c49914e85db83348, byte-identical (747,951 B); game/ + screenshots/ diff-empty. All 4 screenshots byte-identical across 2 consecutive full capture runs.** Seeded RNG (mulberry32 + fork(label)); no clock/network in the sim.
- **main.ts 3,227 B (≤5 KB, thin entry)** with a self-gate (shots.json exactly 4, names + `?shot=` regex, screenshots ≤256 KiB, dossier ≤1.5 MiB) before kit. Dossier 747,951 B. game/ 738,223 B, index.html 9,879 B.

## The hook: Aether Fruit (0–10) → JUICED
Collect Aether Fruit on track; at 10/10 you are JUICED: +8% top speed, Star-Missile 58→70 m/s, Turbo Pepper +34→+44 km/h, Shield 6→9 s. The fruit bar + JUICED label are always on the HUD and in the cover shot.

## Mystery Items (5)
Star-Missile (homing, hits the leader) · Shockwave Bomb (area spin) · Aether Shield (blocks one hit) · Turbo Pepper (instant boost) · Slime Trap (dropped behind, spins the next racer).

## Drift & Boost (3-tier)
Hold drift in corners → rear-wheel fire sparks: SPARK (<0.7 s, +18 km/h, 0.8 s) → FLAME (<1.5 s, +30 km/h, 1.4 s) → OVERDRIVE (≥1.5 s, +46 km/h, 2.2 s) + speed lines (FOV widens 62→76).

## 12 characters (unique Speed/Accel/Drift)
Human · Alien · Demon · Elf · Orc · Angel · Ghost · Wolf-Beast · Cyborg · Goblin · Dragonkin · Golem — each a layered 3D build (head + helmet/hair + clothed body + arms + legs + character trait: horns, wings, halo, tusks, fur, circuits…), same kart chassis with distinct drivers + unique colours, 12 different stat triples. Character-select cards show a procedural 128×128 illustrated face portrait per character (baked on OffscreenCanvas, `game/src/11-visuals.js`), not a letter tile.

## 3 tracks — Adventure Trophy Cup
Emerald Ruins (564 m, 8 named corners, windmill + ruins) · Magma Foundry (lava, chimneys, orange kerbs) · Sky Citadel (clouds, spires, blue-white kerbs). Win all 3 → Gold Trophy, 100/100, 663 coins.

## 5 camera modes (6b-cameraController.js) — switch anytime with C (or click the HUD badge)
1. **CHASE CAM** (default, behind-above, FOV widens on Turbo, light shake on explosion) · 2. **FIRST-PERSON** (cockpit/hood, visual steering wheel turns with you) · 3. **AERIAL VIEW** (bird's-eye 75°, whole corner, all racers, item spread) · 4. **DRIFT ACTION** (cinematic low angle, swings sideways while drifting, sparks up close) · 5. **LOOK-BACK** (hold V / right-click — instant rear mirror, watch chasers + drop Slime Trap accurately). Smooth lerp transitions, active-camera badge in HUD.

## 2 modes
Adventure Trophy Cup (3 races in sequence) and 2P Local Split-Screen Versus (P1 WASD + Left-Shift drift + Space item, P2 Arrows + Right-Shift drift + Enter item) — versus verified visually (tools/versus-proof.png + .json: P2 DEMON kart in the right viewport + P2 HUD; the tool pauses the game with Esc before the screenshot so the JSON text matches the PNG frame exactly — "P2 DEMON — P6 LAP 1/3 — 0 KM/H"; P6 is the engine's initial `place` placeholder before the countdown ends, not a real position).

## Controls
WASD / Arrows move · Shift drift · Space item · C camera · V look-back (hold) · Esc pause · R restart (results screen).

## Failed dev runs (lessons, not hidden)
1. Missile never hit: `createMissile` forgot `speed` (NaN) — probe caught it.
2. Finisher ranked P6: finished progress used lap 3 instead of lap 4.
3. Throttle cap ≠ brake: cutting throttle does not slow a kart at cruise — staging must brake.
4. `fork()` returns a raw function, not `.next` — one bad call timed out the cover capture for 120 s.
5. PNG screenshots 258 KB > 256 KiB cap — switched to JPEG q82 (93–107 KB).
6. Tyre smoke piles up in frozen shot frames (kart does not move during 40 settle renders) — radius 0.35, cap 6, life 0.5 s, growth 1.02×/frame.
7. A 16 px-wide star canvas stretches stars into horizontal dashes — dusk sky canvas is 256×512.
8. Explosion shards placed inside the fireball radius are invisible — shards sit at radius 6.0, outside the r 5.0 blast; the frozen missile sits 7 m behind the blast centre.
9. Select framing: lookAt −6.5 cropped the kart, −4.5 hid it behind the panel — final: kart scale 0.9 at (2.5, 0.5, 6), standing driver at (0.9, 0.5, 7.6), lookAt (−7.5, 1.1, 6).

## Known defects (honest — see REVIEW.md)
Layered trees (trunk + 5 foliage blobs + bush) and a real 3D trophy podium are in; the cover is a P6 pack (3 AI tight ahead, 2 more ~60 m ahead reading as small dots); the finish-shot explosion is a big fireball + STAR-MISSILE HIT! toast, but the frozen missile mesh does not read clearly as a rocket (it blends into the fireball/shards); in shot mode only, fruit/crates ahead of the player stay visible even when already collected (live play hides them — deliberate, matches the reference mockup); the 3rd-place CYBORG on the trophy podium stands at the recap panel's left edge, partly clipped by it; fireworks read as scattered spheres at this distance, not radial bursts; first-person at 60 fps not yet verified on real hardware (driver mesh is hidden in first-person so the head cannot block the frame); blind panel had no competitor covers (own-cover win only, verdict recorded in tools/blind-panel-verdict.json).

## Run it
`node serve.ts` → http://127.0.0.1:8080. Probes: `node tools/check.mjs`. Capture: `node tools/capture.mjs` (Playwright-core resolves from the repo's node_modules; ESM ignores NODE_PATH, so the old `NODE_PATH=…` form does not work). Dossier: `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22).

## Structure
`main.ts` (thin entry + self-gate) · `serve.ts` · `shots.json` · `game/` (index.html + src: track/characters/kart/physics/items/engine/camera/AI/HUD/modes/audio/render/shots/visuals + config/random/loop/input/save) · `vendor/makefun-game.ts` (kit, byte-identical) · `game/vendor/three.min.js` (r128) · `tools/` (probes, mission_driver, gate, capture, shots_final, contact, blind_panel, versus-proof) · `DESIGN.md` · `PROGRESS.md` · `BUILD-NOTES.md` · `REVIEW.md`.

All content 100% original and procedural. No commercial names. No copied code, assets, names or text.
