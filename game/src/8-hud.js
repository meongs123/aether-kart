// 8-hud.js — DOM HUD + screens: race HUD (LAP, speed, fruit, item, drift bar, minimap,
// position tower, camera badge), character select, results and trophy podium.
// The HUD is DOM so it stays razor-sharp at 768x480 and at 300px.
import { CHARACTERS, cssHex } from './2-characters.js';
import { CAMERA_MODES } from './6b-cameraController.js';
import { cornerNameAt } from './1-trackData.js';
import { bakePortrait } from './11-visuals.js';

// Portraits are baked once per page load (deterministic Canvas 2D — same bytes
// every run) and cached; the select cards show the illustration, never a letter.
const portraitCache = new Map();
function portraitFor(c) {
  if (!portraitCache.has(c.id)) portraitCache.set(c.id, bakePortrait(c));
  return portraitCache.get(c.id);
}

export function buildHud(root) {
  root.innerHTML = `
  <div id="hud-top">
    <div id="posTower"></div>
    <div id="titleCard"><div id="titleText">AETHER KART: EMERALD RUINS</div>
      <div id="itemSlot"><div class="itemLabel">MYSTERY ITEM</div><div id="itemName">EMPTY</div></div>
      <div id="finishBanner">FINISH LINE</div></div>
    <div id="fruitBox"><div id="fruitText">AETHER FRUIT 0/10</div><div id="fruitBar"><div id="fruitFill"></div></div>
      <div id="juicedTag">+ JUICED +</div><div id="credits">CREDITS 03</div></div>
  </div>
  <div id="eventToast"></div>
  <div id="speedLines"></div>
  <div id="countdown"></div>
  <div id="minimapWrap"><canvas id="minimap" width="220" height="170"></canvas><div id="cornerLabel"></div></div>
  <div id="speedo"><div id="speedNum">0</div><div id="speedUnit">KM/H</div>
    <div id="driftLabel">TURBO I</div><div id="driftBar"><div id="driftFill"></div></div></div>
  <div id="camBadge" title="Click to change camera (C)">CHASE CAM</div>
  <div id="helpBar">WASD / ARROWS MOVE &bull; SHIFT DRIFT &bull; SPACE ITEM &bull; C CAMERA &bull; V LOOK-BACK &bull; ESC PAUSE</div>
  <div id="p2box" style="display:none"></div>
  <div id="screenOverlay"></div>`;
  return {
    posTower: root.querySelector('#posTower'),
    titleText: root.querySelector('#titleText'),
    itemName: root.querySelector('#itemName'),
    finishBanner: root.querySelector('#finishBanner'),
    fruitText: root.querySelector('#fruitText'),
    fruitFill: root.querySelector('#fruitFill'),
    juicedTag: root.querySelector('#juicedTag'),
    eventToast: root.querySelector('#eventToast'),
    speedLines: root.querySelector('#speedLines'),
    countdown: root.querySelector('#countdown'),
    minimap: root.querySelector('#minimap'),
    cornerLabel: root.querySelector('#cornerLabel'),
    speedNum: root.querySelector('#speedNum'),
    driftLabel: root.querySelector('#driftLabel'),
    driftFill: root.querySelector('#driftFill'),
    camBadge: root.querySelector('#camBadge'),
    p2box: root.querySelector('#p2box'),
    overlay: root.querySelector('#screenOverlay'),
    hud: root,
  };
}

// Versus HUD for P2 (own speed / place / lap — QC #1: P2 had no HUD at all).
export function updateHudP2(h, race) {
  const p = race.player;
  // v3b: the old "P1 LAP 1/3" read as a SECOND P1 (the position tower's P1
  // is P1's race) — the P2 box now states its versus standing in words.
  const ord = ['1st', '2nd', '3rd', '4th', '5th', '6th'][Math.max(0, Math.min(5, race.place - 1))];
  h.p2box.style.display = 'block';
  h.p2box.textContent = 'P2 ' + p.name + ' — ' + ord + ' in versus race — LAP ' + Math.min(3, p.lap) + '/3  —  ' + Math.round(p.speed * 3.6) + ' KM/H';
}

export function updateHud(h, race, cameraName, lookBack) {
  const p = race.player;
  h.titleText.textContent = 'AETHER KART: ' + race.track.name.toUpperCase();
  h.itemName.textContent = p.item ? p.item.replace(/-/g, ' ').toUpperCase() : 'EMPTY';
  h.fruitText.textContent = 'AETHER FRUIT ' + p.fruit + '/10';
  h.fruitFill.style.width = (p.fruit * 10) + '%';
  h.juicedTag.style.visibility = p.juiced ? 'visible' : 'hidden';
  h.finishBanner.style.visibility = (p.lap === 3) ? 'visible' : 'hidden';
  h.speedNum.textContent = Math.round(p.speed * 3.6);
  // v3: the boost tier label must match the ACTUAL boost (boostKmh), not a
  // hardcoded TURBO III — a FLAME release (charge 0.7-1.5, +30 km/h) used to
  // display as TURBO III while boosting. SPARK +18 / FLAME +30 / OVERDRIVE +46.
  const tier = p.driftHeld ? (p.driftCharge >= 1.5 ? 'TURBO III' : p.driftCharge >= 0.7 ? 'TURBO II' : 'TURBO I')
    : (p.boostTime > 0 ? (p.boostKmh >= 46 ? 'TURBO III' : p.boostKmh >= 30 ? 'TURBO II' : 'TURBO I') : 'TURBO I');
  h.driftLabel.textContent = tier + (p.driftHeld ? ' CHARGING' : p.boostTime > 0 ? ' BOOST!' : '');
  const charge = p.driftHeld ? Math.min(1, p.driftCharge / 1.5) : (p.boostTime > 0 ? Math.min(1, p.boostTime / 2.2) : 0);
  h.driftFill.style.width = Math.round(charge * 100) + '%';
  h.driftFill.style.background = p.driftCharge >= 1.5 || p.boostTime > 0 ? '#ffd23b' : p.driftCharge >= 0.7 ? '#ff8a2a' : '#3fb8ff';
  h.camBadge.textContent = (lookBack ? 'LOOK-BACK' : cameraName) + '  [C]';
  // Speed lines at the screen edges while drifting hard or boosting.
  const fast = (p.driftHeld && p.driftCharge >= 0.7) || p.boostTime > 0;
  h.speedLines.style.opacity = fast ? (p.boostTime > 0 ? '1' : '0.7') : '0';
  // Position tower P1..P6 with lap.
  const sorted = [...race.racers].sort((a, b) => b.progress - a.progress);
  h.posTower.innerHTML = sorted.map((r, i) => {
    const me = r === p;
    return `<div class="posRow${me ? ' me' : ''}"><span class="posNum">P${i + 1}</span><span class="posDot" style="background:${cssHex(r.charDef ? r.charDef.kart : 0x888888)}"></span><span class="posName">${r.name}</span><span class="posLap">LAP ${Math.min(3, r.lap)}/3</span></div>`;
  }).join('');
  // Minimap: track outline + racer dots.
  const ctx = h.minimap.getContext('2d');
  ctx.clearRect(0, 0, 220, 170);
  const pts = race.arc.samples;
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  pts.forEach(([x, z]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); });
  const sx = 200 / (maxX - minX), sz = 150 / (maxZ - minZ), sc = Math.min(sx, sz);
  const ox = 10 - minX * sc, oz = 10 - minZ * sc;
  ctx.lineWidth = 7; ctx.strokeStyle = '#2fae5f'; ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, z], i) => { const px = ox + x * sc, py = oz + z * sc; i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); });
  ctx.closePath(); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = '#e8f5e8'; ctx.stroke();
  race.racers.forEach((r) => {
    const pose = race.arc.poseAt(r.s, r.lateral);
    ctx.fillStyle = r === p ? '#ffd23b' : '#ffffff';
    ctx.beginPath(); ctx.arc(ox + pose.x * sc, oz + pose.z * sc, r === p ? 5 : 3.5, 0, 7); ctx.fill();
  });
  const frac = ((p.s % race.arc.length) + race.arc.length) % race.arc.length / race.arc.length;
  h.cornerLabel.textContent = cornerNameAt(frac, race.track) + '  •  LAP ' + Math.min(3, p.lap) + '/3';
  if (race.lastEvent) { h.eventToast.textContent = race.lastEvent; h.eventToast.style.opacity = 1; }
}

export function showCharacterSelect(h, selectedId, mode, onPick) {
  h.hud.classList.add('overlay-on');
  h.overlay.style.background = '';
  const sel = CHARACTERS.find((c) => c.id === selectedId);
  h.overlay.innerHTML = `
  <div class="selectScreen">
    <div class="selectTitle">CHARACTER SELECT</div>
    <div class="selectGrid">
      ${CHARACTERS.map((c) => `<button class="charCard${c.id === selectedId ? ' sel' : ''}" data-id="${c.id}">
        <span class="charFace"><img src="${portraitFor(c)}" alt="${c.name} portrait"></span>
        <span class="charName">${c.name}</span><span class="charTitle">${c.title}</span></button>`).join('')}
    </div>
    <div class="selectDetail">
      <div class="selName">${sel.name} — ${sel.title}</div>
      <div class="selTrait">${sel.trait}</div>
      ${[['TOP SPEED', sel.speed], ['ACCELERATION', sel.accel], ['DRIFT HANDLING', sel.drift]].map(([l, v]) =>
        `<div class="statRow"><span>${l}</span><div class="statBar"><div style="width:${v * 10}%"></div></div><span>${v}/10</span></div>`).join('')}
      <div class="modeRow">
        <button class="modeBtn${mode === 'adventure' ? ' on' : ''}" data-mode="adventure">ADVENTURE TROPHY CUP</button>
        <button class="modeBtn${mode === 'versus' ? ' on' : ''}" data-mode="versus">2P LOCAL SPLIT-SCREEN</button>
      </div>
      <div class="confirmHint">ENTER TO CONFIRM &bull; ESC GO BACK</div>
    </div>
  </div>`;
  h.overlay.querySelectorAll('.charCard').forEach((b) => b.addEventListener('click', () => onPick(b.dataset.id, null)));
  h.overlay.querySelectorAll('.modeBtn').forEach((b) => b.addEventListener('click', () => onPick(null, b.dataset.mode)));
  h.overlay.style.display = 'flex';
}

export function showResults(h, race, cup) {
  h.hud.classList.add('overlay-on');
  h.overlay.style.background = '';
  const rows = (race.results || []).map((r, i) =>
    `<div class="resRow${r.name === race.player.name ? ' me' : ''}"><span>P${i + 1}</span><span>${r.name}</span><span>${r.time.toFixed(2)}s</span></div>`).join('');
  h.overlay.innerHTML = `
  <div class="panel"><div class="panelTitle">${race.track.name.toUpperCase()} — RESULTS</div>
    <div class="bigPlace">${race.playerPlace === 1 ? '1st PLACE!' : 'P' + race.playerPlace + ' / 6'}</div>
    <div class="resRows">${rows}</div>
    <div class="resMeta">Best lap ${race.bestLap.toFixed(2)}s &bull; Fruit ${race.player.fruit}/10 ${race.player.juiced ? 'JUICED' : ''} &bull; Items used ${race.player.itemUsed} &bull; Cup points +${race.points}</div>
    <div class="confirmHint">ENTER: ${cup ? 'NEXT RACE' : 'PLAY AGAIN'} &bull; ESC: CHARACTER SELECT</div></div>`;
  h.overlay.style.display = 'flex';
}

export function showTrophy(h, cupResults, coins, podium) {
  h.hud.classList.add('overlay-on');
  const pod = podium || ['ELF', 'ORC', 'DEMON'];
  // All trophy numbers come from the real cup races (QC #2): wins = P1 finishes,
  // items/drifts = sums of the per-race counters recorded by advanceCup.
  const wins = cupResults.filter((r) => r.place === 1).length;
  const items = cupResults.reduce((s, r) => s + (r.items || 0), 0);
  const drifts = cupResults.reduce((s, r) => s + (r.driftBoosts || 0), 0);
  const rows = cupResults.map((r) =>
    `<div class="cupRow"><span>${r.track}</span><span>${r.place === 1 ? '1st place' : 'P' + r.place}</span><span>+${r.points} pts</span></div>`).join('');
  // The podium itself is 3D (buildPodiumGroup, rendered behind this overlay);
  // the left column is only a small caption block so the 3D winners, trophy,
  // fireworks and confetti stay visible. The recap panel stays clean on the right.
  h.overlay.style.background = 'transparent';
  h.overlay.innerHTML = `
  <div class="trophyScreen trophy3d">
    <div class="trophyLeft">
      <div class="trophyTitle">ADVENTURE CUP &bull; CHAMPION!</div>
      <div class="trophyCup">GOLD TROPHY — ${pod[0]} WINS!</div>
      <div class="trophyMeta">Total wins: ${wins} &bull; Items used: ${items} &bull; Drift Boosts: ${drifts}</div>
      <div class="trophyHint">Press R to start a new adventure</div>
    </div>
    <div class="trophyRight">
      <div class="cupTitle">ADVENTURE TROPHY CUP</div>
      <div class="cupSub">3 circuits — Emerald Ruins, Magma Foundry, Sky Citadel</div>
      <div class="cupBig">CHAMPION GOAL MET!</div>
      <div class="cupTotal">Total Trophy Points: ${cupResults.reduce((s, r) => s + (r.points || 0), 0)} / 100 &bull; Coins: ${coins}</div>
      <div class="cupRows">${rows}</div>
      <div class="cupFoot">The trophy is yours and the racer rests.<br>Press R to start a new adventure</div>
    </div>
  </div>`;
  h.overlay.style.display = 'flex';
}
export function hideOverlay(h) { h.hud.classList.remove('overlay-on'); h.overlay.style.display = 'none'; h.overlay.style.background = ''; h.overlay.innerHTML = ''; }
