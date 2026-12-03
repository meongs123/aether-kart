// 11-visuals.js — procedural visual layer (v2 polish): 2D portrait baker for the
// character-select cards, 3D trophy podium + fireworks/confetti, dusk sky, distant
// windmill. Visual-only: no physics, no score, no RNG outside the seeded source.
// Portraits are drawn with plain Canvas 2D (no text) so two runs are byte-identical.
import { buildKartMesh } from './3-kartBuilder.js';
import { hasGlbDriver, makeStandingFigure } from './12-charLoader.js';
import { createSeededRng } from './random.js';

function hex(n) { return '#' + n.toString(16).padStart(6, '0'); }
function circ(x, y, r, c) { x.fillStyle = c; x.beginPath(); x.arc(y[0], y[1], r, 0, 7); x.fill(); }

// 128x128 illustrated face portrait for one character (OffscreenCanvas in browser;
// document canvas here — same 2D API). Layered shapes only: face + hair/hat + eyes +
// mouth + shoulders + per-character trait. Returns a data: URL for an <img>.
export function bakePortrait(c) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const x = cv.getContext('2d');
  const skin = hex(c.skin), suit = hex(c.suit), kart = hex(c.kart), hair = hex(c.hair);
  const bg = x.createRadialGradient(64, 46, 8, 64, 64, 92);
  bg.addColorStop(0, kart); bg.addColorStop(1, '#1a1420');
  x.fillStyle = bg; x.fillRect(0, 0, 128, 128);
  // Shoulders / suit.
  x.fillStyle = suit; x.beginPath(); x.moveTo(18, 128); x.quadraticCurveTo(22, 96, 64, 94);
  x.quadraticCurveTo(106, 96, 110, 128); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(60, 96, 8, 32); // collar stripe
  // Face.
  const ghostly = c.id === 'ghost';
  x.globalAlpha = ghostly ? 0.92 : 1;
  x.fillStyle = skin; x.beginPath(); x.ellipse(64, 58, 29, 33, 0, 0, 7); x.fill();
  x.globalAlpha = 1;
  const eye = (ex, ey, r, col) => { circ(x, [ex, ey], r, col || '#14141a'); };
  const ear = (sx, sy, len, ang) => { // pointed ear: rotated triangle
    x.save(); x.translate(sx, sy); x.rotate(ang); x.fillStyle = skin;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(len, -6); x.lineTo(len, 6); x.closePath(); x.fill(); x.restore();
  };
  const horn = (sx, sy, dir) => {
    x.fillStyle = '#7a0a0a'; x.beginPath(); x.moveTo(sx, sy);
    x.quadraticCurveTo(sx + dir * 14, sy - 26, sx + dir * 24, sy - 30);
    x.quadraticCurveTo(sx + dir * 12, sy - 8, sx + 4 * dir, sy + 2); x.closePath(); x.fill();
  };
  if (c.id === 'elf') { ear(36, 56, 22, 2.6); ear(92, 56, 22, 0.5); }
  if (c.id === 'goblin') { ear(36, 54, 30, 2.7); ear(92, 54, 30, 0.4); }
  if (c.id === 'wolf') { // pointed fur ears
    x.fillStyle = hair; x.beginPath(); x.moveTo(42, 38); x.lineTo(48, 12); x.lineTo(58, 34); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(86, 38); x.lineTo(80, 12); x.lineTo(70, 34); x.closePath(); x.fill();
  }
  if (c.id === 'demon') { horn(46, 34, -1); horn(82, 34, 1); }
  if (c.id === 'dragonkin') { horn(48, 32, -1); horn(80, 32, 1); }
  // Hair / headgear (drawn over the top of the face).
  if (c.id === 'human') { // pilot cap: dome + brim
    x.fillStyle = '#8a2a1a'; x.beginPath(); x.ellipse(64, 34, 30, 14, 0, Math.PI, 0); x.fill();
    x.fillRect(34, 32, 60, 7); x.fillStyle = '#ffd23b'; x.fillRect(60, 26, 8, 6);
  } else if (c.id === 'elf') { // green hood with a point
    x.fillStyle = c.suit ? suit : '#2f8a4a'; x.beginPath(); x.moveTo(34, 62);
    x.quadraticCurveTo(30, 18, 64, 12); x.quadraticCurveTo(98, 18, 94, 62);
    x.quadraticCurveTo(88, 40, 64, 36); x.quadraticCurveTo(40, 40, 34, 62); x.fill();
    x.beginPath(); x.moveTo(58, 14); x.lineTo(70, 2); x.lineTo(72, 16); x.closePath(); x.fill();
  } else if (c.id === 'alien') { // tall dome + antenna
    x.fillStyle = skin; x.beginPath(); x.ellipse(64, 44, 27, 30, 0, Math.PI, 0); x.fill();
    x.strokeStyle = '#2a7a3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 16); x.lineTo(64, 2); x.stroke();
    circ(x, [64, 2], 4, '#ffe9a8');
  } else if (c.id === 'angel') { // blonde hair + halo
    x.fillStyle = '#ffe9a8'; x.beginPath(); x.ellipse(64, 32, 29, 15, 0, Math.PI, 0); x.fill();
    x.strokeStyle = '#ffd23b'; x.lineWidth = 4; x.beginPath(); x.ellipse(64, 16, 20, 5, 0, 0, 7); x.stroke();
  } else if (c.id === 'orc') { // black topknot + heavy brow
    x.fillStyle = '#1a1a1a'; x.beginPath(); x.ellipse(64, 30, 16, 9, 0, Math.PI, 0); x.fill();
    x.fillStyle = skin; x.fillRect(44, 44, 40, 5);
  } else if (c.id === 'cyborg') { // metal brow plate + circuit lines
    x.fillStyle = '#8a8a92'; x.fillRect(38, 26, 52, 12);
    x.strokeStyle = '#3fb8ff'; x.lineWidth = 2; x.beginPath(); x.moveTo(44, 38); x.lineTo(52, 46); x.lineTo(60, 38); x.stroke();
  } else if (c.id === 'goblin') { // goggles on forehead
    x.strokeStyle = '#2a2a32'; x.lineWidth = 4; x.beginPath(); x.arc(52, 30, 8, 0, 7); x.arc(76, 30, 8, 0, 7); x.stroke();
    circ(x, [52, 30], 6, '#3fb8ff'); circ(x, [76, 30], 6, '#3fb8ff');
  } else if (c.id === 'dragonkin') { // scale ridge on forehead
    x.fillStyle = '#c81a1a'; for (let i = 0; i < 5; i++) { circ(x, [46 + i * 9, 32], 5, '#c81a1a'); }
  } else if (c.id === 'golem') { // stone brow + crystal core
    x.fillStyle = '#4a6a8a'; x.fillRect(38, 26, 52, 10);
    x.fillStyle = '#7ae8ff'; x.beginPath(); x.moveTo(64, 34); x.lineTo(71, 42); x.lineTo(64, 50); x.lineTo(57, 42); x.closePath(); x.fill();
  } else if (c.id === 'ghost') { // wisp tail instead of shoulders
    x.fillStyle = skin; x.beginPath(); x.moveTo(40, 84); x.quadraticCurveTo(48, 108, 40, 126);
    x.quadraticCurveTo(64, 112, 88, 126); x.quadraticCurveTo(80, 108, 88, 84); x.closePath(); x.fill();
  }
  // Eyes.
  if (c.id === 'alien') { // huge black eyes with green glint
    x.fillStyle = '#0a2010'; x.beginPath(); x.ellipse(52, 56, 8, 13, 0.25, 0, 7); x.fill();
    x.beginPath(); x.ellipse(76, 56, 8, 13, -0.25, 0, 7); x.fill();
    circ(x, [54, 51], 2.5, '#7ae83b'); circ(x, [78, 51], 2.5, '#7ae83b');
  } else if (c.id === 'ghost') { eye(52, 56, 7); eye(76, 56, 7); }
  else if (c.id === 'cyborg') { eye(52, 56, 5); circ(x, [76, 56], 6, '#ff3b30'); circ(x, [76, 56], 2.5, '#ffd23b'); }
  else if (c.id === 'dragonkin') { eye(52, 56, 5, '#ffd23b'); eye(76, 56, 5, '#ffd23b'); circ(x, [52, 56], 2, '#14141a'); circ(x, [76, 56], 2, '#14141a'); }
  else if (c.id === 'wolf') { eye(52, 54, 5, '#ffd23b'); eye(76, 54, 5, '#ffd23b'); }
  else { eye(52, 56, 5); eye(76, 56, 5); circ(x, [54, 54], 1.6, '#fff'); circ(x, [78, 54], 1.6, '#fff'); }
  // Nose + mouth.
  if (c.id === 'wolf' || c.id === 'dragonkin') {
    x.fillStyle = c.id === 'wolf' ? '#6a6a72' : '#c81a1a';
    x.beginPath(); x.ellipse(64, 70, 12, 8, 0, 0, 7); x.fill();
    circ(x, [64, 66], 3.5, '#14141a');
  } else if (c.id === 'goblin') { // long nose
    x.fillStyle = skin; x.beginPath(); x.moveTo(64, 58); x.lineTo(72, 74); x.lineTo(60, 74); x.closePath(); x.fill();
  }
  x.strokeStyle = '#5a2a1a'; x.lineWidth = 2.5; x.beginPath();
  if (c.id === 'ghost') { x.arc(64, 80, 5, 0, 7); x.stroke(); }
  else if (c.id === 'demon' || c.id === 'orc' || c.id === 'goblin') {
    x.moveTo(50, 78); x.quadraticCurveTo(64, 88, 78, 78); x.stroke();
    x.fillStyle = '#fff'; // tusks / fangs
    if (c.id === 'orc') { x.beginPath(); x.moveTo(54, 80); x.lineTo(58, 70); x.lineTo(62, 80); x.closePath(); x.fill(); x.beginPath(); x.moveTo(66, 80); x.lineTo(70, 70); x.lineTo(74, 80); x.closePath(); x.fill(); }
    else { x.beginPath(); x.moveTo(56, 79); x.lineTo(60, 72); x.lineTo(64, 79); x.closePath(); x.fill(); }
  } else { x.moveTo(54, 80); x.quadraticCurveTo(64, 86, 74, 80); x.stroke(); }
  if (c.id === 'angel') { // white feather wings at the sides
    x.fillStyle = 'rgba(255,255,255,0.95)';
    x.beginPath(); x.ellipse(14, 92, 12, 22, 0.5, 0, 7); x.fill();
    x.beginPath(); x.ellipse(114, 92, 12, 22, -0.5, 0, 7); x.fill();
  }
  if (c.id === 'demon') { // bat wings at the sides
    x.fillStyle = '#8a1a1a';
    x.beginPath(); x.moveTo(16, 128); x.quadraticCurveTo(4, 96, 26, 92); x.quadraticCurveTo(22, 112, 30, 128); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(112, 128); x.quadraticCurveTo(124, 96, 102, 92); x.quadraticCurveTo(106, 112, 98, 128); x.closePath(); x.fill();
  }
  return cv.toDataURL('image/png');
}

// Rank plate: canvas texture with a big number on a metal background.
function rankPlate(text, bg, fg) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96;
  const x = cv.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 128, 96);
  x.strokeStyle = '#ffd23b'; x.lineWidth = 5; x.strokeRect(4, 4, 120, 88);
  x.fillStyle = fg; x.font = '900 52px Trebuchet MS, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 64, 52);
  return new THREE.CanvasTexture(cv);
}

// 3D trophy podium: 3 stone tiers (gold/silver/bronze tops), the top-3 drivers
// standing on them, a gold trophy held above the winner, a gold kart parked in
// front, firework bursts + confetti in the air. Front faces +z; caller rotates it.
export function buildPodiumGroup(podiumChars, seed) {
  const rng = createSeededRng(seed || 7).fork('podium');
  const g = new THREE.Group();
  // Round podium tiers (v3c: the old box slabs were the single boxiest thing
  // in the trophy shot): turned-stone cylinders with a metal cap disc.
  const stone = (r, h, color) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 24),
      new THREE.MeshLambertMaterial({ color }));
    m.castShadow = true; m.receiveShadow = true; return m;
  };
  // Tiers: 2nd left, 1st centre (tallest), 3rd right. Tops are gold/silver/bronze.
  // Narrow (2.3 m tiers, 4.6 m span) so the whole podium fits left of the
  // recap panel (v3: the 2.6 m tiers pushed 3rd place under the panel).
  const tiers = [
    { x: -2.3, h: 1.8, top: 0xd8d8e0, plate: ['2nd', '#c8c8d0', '#1a1a1a'], ch: podiumChars[1] },
    { x: 0, h: 2.8, top: 0xffd23b, plate: ['1st', '#ffd23b', '#1a1a1a'], ch: podiumChars[0] },
    { x: 2.3, h: 1.3, top: 0xc87a2a, plate: ['3rd', '#c87a2a', '#ffffff'], ch: podiumChars[2] },
  ];
  tiers.forEach((t) => {
    const base = stone(1.25, t.h, 0x8a8a92); base.position.set(t.x, t.h / 2, 0); g.add(base);
    const slab = stone(1.38, 0.22, t.top); slab.position.set(t.x, t.h + 0.11, 0); g.add(slab);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1),
      new THREE.MeshBasicMaterial({ map: rankPlate(t.plate[0], t.plate[1], t.plate[2]) }));
    plate.position.set(t.x, t.h / 2, 1.3); g.add(plate);
    if (t.ch) {
      // Ronde 4 hybrid: GLB slots get a fresh standing instance (winner
      // cheers, 2nd/3rd idle); procedural slots keep the cloned seated driver.
      if (hasGlbDriver(t.ch.id)) {
        const fig = makeStandingFigure(t.ch.id, t.x === 0 ? 'Cheer' : null);
        if (fig) { fig.group.scale.multiplyScalar(1.35); fig.group.position.set(t.x, t.h + 0.22, 0.1); g.add(fig.group); }
      } else {
        const k = buildKartMesh(t.ch);
        const fig = k.driver.clone();
        fig.scale.set(1.35, 1.35, 1.35);
        fig.position.set(t.x, t.h + 0.22, 0.1);
        g.add(fig);
      }
    }
  });
  // Gold trophy cup HIGH above the winner's head AND 1.0 m behind them
  // (bowl y 7.4, z -0.9: Ronde 4 fix F3 — at 6.9/z -0.6 the stem stacked on
  // the ELF hood tip in shot 04; pushed up +0.5 and back +0.3, the cup
  // clears the hood and reads as held above the champion).
  const gold = new THREE.MeshPhongMaterial({ color: 0xffd23b, shininess: 130, emissive: 0x664400 });
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.3, 0.7, 16), gold);
  bowl.position.set(0, 7.4, -0.9); g.add(bowl);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 10), gold);
  stem.position.set(0, 6.7, -0.9); g.add(stem);
  const tbase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.22, 12), gold); // round base, not a slab
  tbase.position.set(0, 6.25, -0.9); g.add(tbase);
  [-1, 1].forEach((s) => {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 16), gold);
    h.position.set(s * 0.62, 7.3, -0.9); g.add(h);
  });
  // Winner's kart, repainted gold, parked to the RIGHT of the podium, angled —
  // v2 parked it dead-centre in front, hiding the 1st-place driver's legs.
  if (podiumChars[0]) {
    const k = buildKartMesh(podiumChars[0]);
    k.group.traverse((o) => {
      if (o.material && o.material.color && o.material.color.getHex() === podiumChars[0].kart) {
        o.material.color.setHex(0xffd23b);
      }
    });
    k.group.position.set(4.9, 0, 3.0); k.group.rotation.y = -0.7; g.add(k.group);
  }
  // Fireworks: 3 RADIAL bursts (gold / red / blue) — thin streak lines
  // radiating from a bright core + dots at their tips (v3b: the old 0.16 r
  // cones read as an asterisk/star; thin 0.09 r streaks + small dots read
  // as firework trails), so they read as bursts, not scattered balls
  // (v2 defect #5).
  const burstCols = [0xffd23b, 0xff5a3b, 0x3fb8ff];
  burstCols.forEach((col, bi) => {
    const b = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }));
    b.add(core);
    for (let i = 0; i < 12; i++) {
      const th = rng() * Math.PI * 2, ph = rng() * Math.PI;
      const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      const streak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 2.3, 5),
        new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : col }));
      streak.position.copy(dir).multiplyScalar(2.1);
      streak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      b.add(streak);
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6),
        new THREE.MeshBasicMaterial({ color: col }));
      spark.position.copy(dir).multiplyScalar(3.4 + rng() * 0.7);
      b.add(spark);
    }
    b.position.set([-4.5, 0, 4.5][bi], 9.5 + bi * 1.4, -1.5);
    g.add(b);
  });
  // Confetti: 36 small bright planes floating over the podium.
  const confCols = [0xffd23b, 0xff5a3b, 0x3fb8ff, 0x7ae83b, 0xff7ad8, 0xffffff];
  for (let i = 0; i < 36; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.34),
      new THREE.MeshBasicMaterial({ color: confCols[i % 6], side: THREE.DoubleSide }));
    p.position.set((rng() - 0.5) * 13, 3 + rng() * 6, (rng() - 0.5) * 4 + 1);
    p.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    g.add(p);
  }
  return g;
}

// Dusk sky for the trophy shot: deep blue-violet up top, warm orange band at the
// horizon, seeded stars. Replaces scene.background (visual only).
export function applyDuskSky(scene) {
  // Wide canvas: a 16 px-wide star field stretches into horizontal dashes
  // when the texture fills the screen (v2 trophy, first try).
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
  const x = cv.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#141c3a'); grad.addColorStop(0.42, '#2a2350');
  grad.addColorStop(0.58, '#7a3a5a'); grad.addColorStop(0.68, '#ff8a3c');
  grad.addColorStop(0.78, '#3a2a4a'); grad.addColorStop(1, '#241a30');
  x.fillStyle = grad; x.fillRect(0, 0, 256, 512);
  const rng = createSeededRng(7).fork('stars');
  x.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const sx = rng() * 256, sy = rng() * 200, r = 0.8 + rng() * 1.4;
    x.globalAlpha = 0.4 + rng() * 0.6; x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  scene.background = new THREE.CanvasTexture(cv);
  // Ronde 4: the golden-hour sky dome (13-lux.js) would hide the dusk
  // background, so remove it for the trophy shot.
  if (scene.userData.skyDome) { scene.remove(scene.userData.skyDome); scene.userData.skyDome = null; }
}

// Distant windmill (tower + roof + 4 blades) for the home-straight sightline.
export function buildWindmill(x, z, scale) {
  const g = new THREE.Group();
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 3.0, 12, 12), mat(0xd8c8a8));
  tower.position.y = 6; tower.castShadow = true; g.add(tower);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.4, 12), mat(0x8a4a2a));
  roof.position.y = 13.6; g.add(roof);
  const blades = new THREE.Group();
  for (let b = 0; b < 4; b++) {
    const holder = new THREE.Group(); holder.rotation.z = (b * Math.PI) / 2;
    const bl = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat(0xf5f2e8));
    bl.scale.set(0.32, 3.2, 0.09); bl.position.y = 3.2; holder.add(bl); blades.add(holder);
  }
  blades.position.set(0, 10, 2.6); g.add(blades);
  g.position.set(x, 0, z); g.scale.setScalar(scale || 1);
  return g;
}
