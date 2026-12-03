// main.js — orchestrator only: boot, screen state machine, fixed-step loop, cameras.
// Simulation lives in 6a-raceEngine, art in 3-kartBuilder/render, HUD in 8-hud,
// shots in shots.js (KEEL rule: scenes only seed + place + tick + replay actions).
import { CONFIG } from './config.js';
import { CHARACTERS, characterById } from './2-characters.js';
import { TRACKS } from './1-trackData.js';
import { createGameState, startAdventureRace, startVersusRace, advanceCup, resetCup } from './9-modes.js';
import { stepRace, autopilotInput } from './6a-raceEngine.js';
import { createInput, bindInput, pollInput, takeActions, takeItemUse } from './input.js';
import { createLoop } from './loop.js';
import { createAudio } from './10-audio.js';
import { loadSave, recordRaceResult, recordCupWin } from './save.js';
import { createRenderer, buildScene, syncScene } from './render.js';
import { buildHud, updateHud, updateHudP2, showCharacterSelect, showResults, showTrophy, hideOverlay } from './8-hud.js';
import { createCameraController, setCameraMode, cycleCameraMode, updateCamera, cameraModeName, triggerCameraShake } from './6b-cameraController.js';
import { stageShot } from './shots.js';
import { buildKartMesh } from './3-kartBuilder.js';
import { buildPodiumGroup, applyDuskSky } from './11-visuals.js';
import { loadCharacterModels, hasGlbDriver, makeStandingFigure } from './12-charLoader.js';
import { terrainHeightAt } from './3b-environment.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || String(CONFIG.seed), 10) || CONFIG.seed;
const shotName = params.get('shot');
const state = createGameState(seed);
const input = createInput();
const audio = createAudio();
const save = loadSave();
const hud = buildHud(document.getElementById('hud'));
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const camera = new THREE.PerspectiveCamera(62, 1280 / 720, 0.1, 800);
const camera2 = new THREE.PerspectiveCamera(62, 1280 / 720, 0.1, 800);
const camCtrl = createCameraController();
const camCtrl2 = createCameraController();

let built = null; // render.js scene for the current race
let shot = null;
let previewKart = null;
let previewFig = null; // standing driver figure beside the showroom kart
let paused = false; // Esc toggles pause mid-race (README "Esc pause" is real)
let showroomAngle = 0.45; // kart fully visible right of the panel after the 40 settle renders

function aiCharsFor(playerId) {
  const pool = CHARACTERS.filter((c) => c.id !== playerId);
  return [pool[1], pool[2], pool[4], pool[5], pool[7]];
}
function rebuildScene(race, extraRace) {
  if (built) { renderer.dispose(); }
  // NOTE: no scene.background override here — render.js builds the golden-hour
  // gradient sky; overwriting it with a flat colour killed the sky (P0 fix).
  built = buildScene(race, extraRace);
  // Shot mode (only when ?shot= is present): render.js keeps fruit/crates
  // visible on the track for the shot frames; live play hides collected ones.
  built.shotMode = shotName || null;
}
function onSelectPick(charId, mode) {
  if (charId) { state.selectedChar = charId; rebuildPreviewKart(); }
  if (mode) { state.mode = mode; }
  showCharacterSelect(hud, state.selectedChar, state.mode, onSelectPick);
}
function enterSelect() {
  state.screen = 'select';
  const race = startAdventureRace(state, characterById(state.selectedChar), aiCharsFor(state.selectedChar));
  state.screen = 'select'; // preview race behind the select panel (not started)
  rebuildScene(race);
  showCharacterSelect(hud, state.selectedChar, state.mode, onSelectPick);
  rebuildPreviewKart();
}
function rebuildPreviewKart() {
  if (!built) return;
  if (previewKart) built.scene.remove(previewKart.group);
  if (previewFig) built.scene.remove(previewFig);
  previewKart = buildKartMesh(characterById(state.selectedChar));
  previewKart.group.scale.set(0.9, 0.9, 0.9); // showroom kart fits the frame whole
  previewKart.group.position.set(2.5, 0.5, 6);
  previewKart.group.rotation.y = 0.6;
  built.scene.add(previewKart.group);
  // Standing driver figure beside the kart (like the reference showroom):
  // for GLB slots a fresh standing instance (Idle clip); procedural slots
  // keep the cloned seated driver, as in v3. (A skinned mesh cannot be
  // .clone()d — SkeletonUtils is used inside makeStandingFigure.)
  if (hasGlbDriver(state.selectedChar)) {
    const fig = makeStandingFigure(state.selectedChar);
    previewFig = fig ? fig.group : null;
  } else {
    previewFig = previewKart.driver.clone();
    previewFig.scale.set(1.25, 1.25, 1.25);
  }
  if (previewFig) {
    previewFig.position.set(0.9, 0.5, 7.6);
    previewFig.rotation.y = 1.1;
    built.scene.add(previewFig);
  }
  if (!built.scene.userData.podium) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.5, 24),
      new THREE.MeshPhongMaterial({ color: 0xffd23b, shininess: 100 }));
    disc.position.set(2.5, 0.25, 6); disc.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 8, 32),
      new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 120 }));
    rim.rotation.x = Math.PI / 2; rim.position.set(2.5, 0.52, 6);
    built.scene.add(disc); built.scene.add(rim);
    built.scene.userData.podium = true;
  }
}
function startRace() {
  hideOverlay(hud);
  paused = false;
  state.raceDriftBoosts = 0; state._wasBoost = false;
  const playerChar = characterById(state.selectedChar);
  if (state.mode === 'versus') {
    startVersusRace(state, playerChar, characterById('demon'), aiCharsFor(state.selectedChar));
    rebuildScene(state.race, state.versusRace);
  } else {
    startAdventureRace(state, playerChar, aiCharsFor(state.selectedChar));
    rebuildScene(state.race);
  }
  state.screen = 'race';
}
function onRaceOver() {
  const race = state.race;
  recordRaceResult(save, race.track.id, race.bestLap, race.playerPlace, race.coins);
  audio.finish();
  if (state.mode === 'adventure') {
    const next = advanceCup(state);
    if (next === 'trophy') {
      recordCupWin(save, state.cupPoints);
      const podium = [race.player.name, ...race.results.slice(1, 3).map((r) => r.name)];
      // Live trophy coins = real sum from the cup races (state.coins), never the
      // perfect-cup target constant (QC #2).
      showTrophy(hud, state.cup, state.coins, podium);
      state.screen = 'trophy';
    } else {
      showResults(hud, race, true);
      state.screen = 'results';
    }
  } else {
    showResults(hud, race, false);
    state.screen = 'results';
  }
}

bindInput(input, () => { cycleCameraMode(camCtrl); });
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
});

function step(dt) {
  const acts = takeActions(input);
  if (acts.cameraCycle) cycleCameraMode(camCtrl);
  if (state.screen === 'race' && acts.back) {
    paused = !paused; // Esc pauses mid-race; Esc in results/trophy still goes back
    if (paused) return;
  }
  if (paused) return;
  if (state.screen === 'select') {
    if (acts.confirm) startRace();
    return;
  }
  if (state.screen === 'results') {
    if (acts.confirm) {
      if (state.mode === 'adventure' && state.raceIndex < 3) startRace(); else enterSelect();
    }
    if (acts.back) enterSelect();
    return;
  }
  if (state.screen === 'trophy') { if (acts.restart || acts.confirm) { resetCup(state); enterSelect(); } return; }
  if (state.screen !== 'race' || !state.race) return;
  const race = state.race;
  pollInput(input);
  const p1 = {
    steer: input.p1.steer, throttle: input.p1.throttle, brake: input.p1.brake,
    drift: input.p1.drift, useItem: takeItemUse(input, 'p1'),
  };
  stepRace(race, p1, dt);
  // Count drift boosts (rising edge of boostTime) for the real trophy stats.
  const boosting = race.player.boostTime > 0;
  if (boosting && !state._wasBoost) state.raceDriftBoosts = (state.raceDriftBoosts || 0) + 1;
  state._wasBoost = boosting;
  if (state.mode === 'versus' && state.versusRace) {
    const p2 = {
      steer: input.p2.steer, throttle: input.p2.throttle, brake: input.p2.brake,
      drift: input.p2.drift, useItem: takeItemUse(input, 'p2'),
    };
    stepRace(state.versusRace, p2, dt);
  }
  if (race.over && state.screen === 'race') onRaceOver();
  if (race.lastEvent && race.lastEvent.includes('HIT')) triggerCameraShake(camCtrl, 0.9);
  audio.setEngine(Math.round(race.player.speed * 3.6), race.player.boostTime > 0);
}

function poseFor(race, kartState) {
  const pose = race.arc.poseAt(kartState.s, kartState.lateral);
  return { x: pose.x, z: pose.z, y: pose.y, bank: pose.bank, heading: pose.heading, tx: pose.tx, tz: pose.tz, nx: pose.nx, nz: pose.nz, speed: kartState.speed, driftYaw: kartState.driftYaw || 0, boostTime: kartState.boostTime, steer: kartState.steer };
}

function render(dt) {
  if (!built || !state.race) return;
  const race = state.race;
  // Versus: keep P1's minimap/speedo inside the left viewport (v3b).
  if (hud.hud) hud.hud.classList.toggle('versus', state.mode === 'versus');
  const time = race.time;
  syncScene(built, race, time, dt, state.mode === 'versus' ? state.versusRace : null);
  if (state.screen === 'trophy' && state.podiumCam) {
    // Trophy shot: dedicated camera framing the 3D podium (left of frame, the
    // recap panel covers the right); the start-line karts are hidden.
    const pc = state.podiumCam;
    camera.position.set(pc.x, pc.y, pc.z);
    camera.lookAt(pc.lx, pc.ly, pc.lz);
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.render(built.scene, camera);
    return;
  }
  if (state.screen === 'select' && previewKart) {
    // Showroom: slow orbit around the selected kart on its golden podium.
    // Aim well left of the kart so kart + standing driver sit in the free
    // right third of the screen, fully inside the frame.
    showroomAngle += dt * 0.15;
    const a = showroomAngle;
    camera.position.set(9.5 * Math.sin(a), 4.2, 6 + 9.5 * Math.cos(a));
    camera.lookAt(-7.5, 1.1, 6);
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.render(built.scene, camera);
    previewKart.group.rotation.y += dt * 0.5;
    return;
  }
  const activeName = updateCamera(camCtrl, camera, poseFor(race, race.player), dt, input.lookBack);
  // First-person: hide the player's own driver so the head can never fill the
  // frame when the camera lags at low fps (QC #5 — the kart + wheel stay visible).
  if (built.karts && built.karts[0] && built.karts[0].driver) {
    built.karts[0].driver.visible = activeName !== 'first';
  }
  if (state.mode === 'versus' && state.versusRace) {
    const w = window.innerWidth, hgt = window.innerHeight;
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, w / 2, hgt); renderer.setScissor(0, 0, w / 2, hgt);
    camera.aspect = (w / 2) / hgt; camera.updateProjectionMatrix();
    renderer.render(built.scene, camera);
    updateCamera(camCtrl2, camera2, poseFor(state.versusRace, state.versusRace.player), dt, false);
    camera2.aspect = (w / 2) / hgt; camera2.updateProjectionMatrix();
    renderer.setViewport(w / 2, 0, w / 2, hgt); renderer.setScissor(w / 2, 0, w / 2, hgt);
    renderer.render(built.scene, camera2);
    renderer.setScissorTest(false);
  } else {
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.render(built.scene, camera);
  }
  if (state.screen === 'race') {
    updateHud(hud, race, cameraModeName(camCtrl), input.lookBack);
    if (state.mode === 'versus' && state.versusRace) updateHudP2(hud, state.versusRace);
    else hud.p2box.style.display = 'none';
  }
  const cd = race.countdown;
  hud.countdown.textContent = paused ? 'PAUSED — ESC TO RESUME'
    : !race.started ? (cd > 2.6 ? '3' : cd > 1.6 ? '2' : cd > 0.6 ? '1' : 'GO!') : '';
}

// ---- Shot staging (capture only): stage via stageShot, render one frame, signal ready.
function stageAndSignal() {
  shot = stageShot(shotName, seed);
  if (shot.kind === 'select') {
    state.selectedChar = shot.selectedChar; state.mode = shot.mode;
    enterSelect();
  } else if (shot.kind === 'trophy') {
    state.cup = shot.cup; state.cupPoints = shot.cup.reduce((s, r) => s + r.points, 0);
    const race = startAdventureRace(state, characterById('elf'), aiCharsFor('elf'));
    state.screen = 'trophy';
    rebuildScene(race);
    // 3D podium beside the start line: top-3 drivers standing on stone tiers
    // with the gold trophy, fireworks + confetti, under a dusk sky. The podium
    // sits 20 m off the track so the camera stands on grass, not on the kerbs;
    // the camera looks 3 m track-side of the podium centre so the whole podium
    // lands left of the recap panel.
    const startPose = race.arc.poseAt(6, 0);
    const px = startPose.x + startPose.nx * 20 + startPose.tx * 10;
    const pz = startPose.z + startPose.nz * 20 + startPose.tz * 10;
    // Clear trees near the podium (v3: a seeded tree stood directly behind
    // the podium and its canopy swallowed the gold trophy in the v2 shot).
    (built.scene.userData.trees || []).forEach((t) => {
      if (Math.hypot(t.position.x - px, t.position.z - pz) < 14) built.scene.remove(t);
    });
    const podiumChars = shot.podium.map((n) => characterById(String(n).toLowerCase()));
    const podiumGroup = buildPodiumGroup(podiumChars, seed);
    // Podium sits on the rolling terrain (v3: flat y=0 would bury it where
    // the terrain rises toward the road).
    const podiumY = terrainHeightAt(race.arc, px, pz);
    podiumGroup.position.set(px, podiumY, pz);
    const camX = px - startPose.nx * 17 - startPose.tx * 2;
    const camZ = pz - startPose.nz * 17 - startPose.tz * 2;
    podiumGroup.rotation.y = Math.atan2(camX - px, camZ - pz);
    built.scene.add(podiumGroup);
    applyDuskSky(built.scene);
    // Dusk clouds are dark silhouettes, not white daytime puffs (they read as
    // scratch lines across a dark sky).
    (built.scene.userData.clouds || []).forEach((c) => c.traverse((o) => {
      if (o.material) { o.material.color.setHex(0x2a2a4a); o.material.opacity = 0.55; }
    }));
    built.karts.forEach((k) => { k.group.visible = false; });
    // Look 2.5 m toward the podium's 3rd-place side (local +X): the whole
    // podium shifts left in frame, so 3rd place clears the recap panel (v3).
    // Recap panel also narrowed in index.html (460 -> 400 px).
    const lx = Math.cos(podiumGroup.rotation.y), lz = -Math.sin(podiumGroup.rotation.y);
    // Camera stands on the terrain too (its y follows the ground at the
    // camera spot, +6 m up), and looks at the podium top.
    const camY = terrainHeightAt(race.arc, camX, camZ) + 5.0;
    state.podiumCam = { x: camX, y: camY, z: camZ, lx: px + lx * 2.5, ly: podiumY + 2.6, lz: pz + lz * 2.5 };
    showTrophy(hud, shot.cup, shot.coins, shot.podium);
  } else {
    state.race = shot.race; state.screen = 'race';
    rebuildScene(shot.race);
    if (shot.camera) setCameraMode(camCtrl, shot.camera);
  }
  // Renders so shadows, camera lerp and HUD settle, then signal.
  for (let i = 0; i < 40; i++) render(1 / 60);
  if (state.screen === 'race') updateHud(hud, state.race, cameraModeName(camCtrl), false);
  window.__shotReady = true;
  window.__shotInfo = { shot: shotName, steps: shot.steps || 0, lap: state.race ? state.race.player.lap : null, fruit: state.race ? state.race.player.fruit : null, item: state.race ? state.race.player.item : null, place: state.race ? state.race.place : null, fired: shot.fired || false };
}

if (shotName) {
  // Shot mode: GLB drivers must finish loading BEFORE staging, otherwise the
  // first capture would show procedural stand-ins. loadCharacterModels is
  // local-only (no network) and resolves even when a file fails to load.
  loadCharacterModels().then(() => stageAndSignal());
} else {
  loadCharacterModels().then(() => {
    enterSelect();
    createLoop(step, render).start();
    document.addEventListener('click', () => audio.unlock(), { once: true });
  });
}
