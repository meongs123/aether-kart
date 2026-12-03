// render.js — Three.js scene: build once per track, sync kart meshes every frame.
// Data (race state) and render (meshes) are separate modules.
import { buildKartMesh, buildTrackMesh, buildFruitMesh, buildCrateMesh, buildMissileMesh } from './3-kartBuilder.js';
import { buildEnvironment, terrainHeightAt } from './3b-environment.js';
import { buildWindmill } from './11-visuals.js';
import { createSeededRng } from './random.js';

function mixHex(a, b, t) {
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return '#' + ((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0');
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function buildScene(race, extraRace) {
  const scene = new THREE.Scene();
  const track = race.track;
  // Golden-hour sky: blue up top, a wide warm gold band, orange at the horizon.
  // The gold must dominate the lower half — a thin horizon strip reads as noon.
  const skyCv = document.createElement('canvas'); skyCv.width = 16; skyCv.height = 512;
  const sctx = skyCv.getContext('2d');
  const grad = sctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#' + track.sky.toString(16).padStart(6, '0'));
  grad.addColorStop(0.24, '#' + track.sky.toString(16).padStart(6, '0'));
  grad.addColorStop(0.36, mixHex(track.sky, track.skyBottom, 0.7));
  grad.addColorStop(0.52, '#' + track.skyBottom.toString(16).padStart(6, '0'));
  grad.addColorStop(1, '#' + track.skyBottom.toString(16).padStart(6, '0'));
  sctx.fillStyle = grad; sctx.fillRect(0, 0, 16, 512);
  scene.background = new THREE.CanvasTexture(skyCv);
  scene.fog = new THREE.Fog(track.fog, 120, 320);
  const rng = createSeededRng(race.seed).fork('env-' + track.id);
  scene.add(buildTrackMesh(race.arc, track));
  buildEnvironment(scene, race.arc, track, rng);
  // Second windmill on the home-straight sightline (Emerald): the landmark at
  // 0.30 of the lap never enters the cover frame; this one sits just past the
  // finish arch so the golden-hour cover has a windmill in the distance.
  if (track.id === 'emerald') {
    const wp = race.arc.poseAt(race.arc.length * 0.90, -28);
    const wm2 = buildWindmill(wp.x, wp.z, 1.5);
    wm2.position.y = terrainHeightAt(race.arc, wp.x, wp.z);
    scene.add(wm2);
  }
  // Fruit meshes (10) + crate meshes (5), bobbing and spinning.
  // Base heights follow the track elevation at their arc position.
  const fruitBaseY = race.fruitAt.map((s) => race.arc.poseAt(s, 0).y);
  const crateBaseY = race.crateAt.map((s) => race.arc.poseAt(s, 0).y);
  const fruits = race.fruitAt.map((s, fi) => {
    const m = buildFruitMesh();
    const pose = race.arc.poseAt(s, (s % 7) - 3);
    m.position.set(pose.x, fruitBaseY[fi], pose.z); scene.add(m); return m;
  });
  const crates = race.crateAt.map((s, ci) => {
    const m = buildCrateMesh();
    const pose = race.arc.poseAt(s, 0);
    m.position.set(pose.x, crateBaseY[ci] + 1.1, pose.z); scene.add(m); return m;
  });
  // Kart meshes for every racer.
  const karts = race.racers.map((r) => {
    const k = buildKartMesh(r.charDef);
    scene.add(k.group); return k;
  });
  // Versus: the second race's karts (P2 + its rivals) live in the same scene,
  // otherwise the right split-screen viewport shows P1's world from P2's camera (QC #1).
  const karts2 = extraRace ? extraRace.racers.map((r) => {
    const k = buildKartMesh(r.charDef);
    scene.add(k.group); return k;
  }) : null;
  const missiles = new Map(); // race missile object -> mesh
  const missiles2 = new Map(); // versus-race missiles -> mesh
  const slimeMeshes = new Map();
  const sparks = []; // {mesh, life}
  const explosions = []; // {mesh, life} — missile-hit bursts, kept visible for the shot
  const srng = createSeededRng(race.seed).fork('sparks'); // visual randomness is seeded too
  return { scene, fruits, crates, fruitBaseY, crateBaseY, karts, karts2, missiles, missiles2, slimeMeshes, sparks, explosions, srng };
}

function syncKart(k, state, arc, time) {
  const pose = arc.poseAt(state.s, state.lateral);
  k.group.position.set(pose.x, pose.y, pose.z);
  // v3 BUG FIX (user 13:13 WIB, live drive-test proved it): the kart mesh is
  // +Z-forward (nose cone z=+1.45, exhausts z=-1.25) and heading =
  // atan2(tx,tz), so the correct yaw is +heading — -heading turned every kart
  // 180 deg, nose-first into the chase camera. Kart also leans INTO the
  // banking (-bank: inside edge lower) and sits at the road elevation.
  k.group.rotation.y = pose.heading + (state.driftYaw || 0) + (state.spinTime > 0 ? time * 9 : 0);
  k.group.rotation.z = -(state.driftYaw || 0) * 0.4 - pose.bank * 0.9;
  const spin = state.speed * 0.6;
  k.wheels.forEach((w) => { w.rotation.x += spin * 0.016; });
  // Steering wheel turns with the kart (first-person view shows it).
  if (k.wheel) k.wheel.rotation.z = -(state.steer || 0) * 0.55;
  // Boost flame: scale the exhaust glow by boost.
  k.group.scale.y = 1;
}

function syncMissiles(built, race) {
  const { scene } = built;
  const missiles = race === built.extraRace ? built.missiles2 : built.missiles;
  const live = new Set(race.missiles);
  race.missiles.forEach((mis) => {
    let mesh = missiles.get(mis);
    if (!mesh) { mesh = buildMissileMesh(); scene.add(mesh); missiles.set(mis, mesh); }
    const pose = race.arc.poseAt(mis.s, mis.lateral);
    mesh.position.set(pose.x, pose.y + 1.0, pose.z);
    mesh.rotation.y = pose.heading;
  });
  [...missiles.keys()].forEach((mis) => {
    if (!live.has(mis)) { scene.remove(missiles.get(mis)); missiles.delete(mis); }
  });
}

// Per-frame sync: positions, fruit/crate visibility, missiles, sparks, clouds, windmill.
export function syncScene(built, race, time, dt, extraRace) {
  const { scene, fruits, crates, karts, missiles, slimeMeshes, sparks, explosions } = built;
  built.extraRace = extraRace || null;
  race.racers.forEach((r, i) => syncKart(karts[i], r, race.arc, time));
  if (extraRace && built.karts2) extraRace.racers.forEach((r, i) => syncKart(built.karts2[i], r, extraRace.arc, time));
  // In shot mode the fruit/crates ahead of the player stay visible (reference
  // mockup shows a fruit line + crate ahead while the HUD reads 10/10); live
  // play hides collected ones. Only items AHEAD (within 70 m) are shown — a
  // fruit right beside/behind the camera renders as a giant berry in the frame.
  const aheadDist = (s) => (((s - race.player.s) % race.arc.length) + race.arc.length) % race.arc.length;
  fruits.forEach((m, i) => {
    const d = aheadDist(race.fruitAt[i]);
    m.visible = built.shotMode ? (d > 2 && d <= 70) : !race.fruitTaken.has(i);
    m.position.y = (built.fruitBaseY ? built.fruitBaseY[i] : 0) + Math.sin(time * 2 + i) * 0.15;
    m.rotation.y = time * 1.2 + i;
  });
  crates.forEach((m, i) => {
    const key = race.player.lap + ':' + i;
    const d = aheadDist(race.crateAt[i]);
    m.visible = built.shotMode ? (d > 2 && d <= 70) : !race.crateTaken.has(key);
    m.rotation.y = time * 1.5 + i;
    m.position.y = (built.crateBaseY ? built.crateBaseY[i] : 0) + 1.1 + Math.sin(time * 2.4 + i) * 0.15;
  });
  // Missiles (P1 race + versus race, separate meshes).
  syncMissiles(built, race);
  if (extraRace) syncMissiles(built, extraRace);
  // Missile-hit explosion: when the engine logs STAR-MISSILE HIT, burst a BIG
  // layered fireball at the spinning target and keep it for 1.5 s, so the hit is
  // visible in the shot frame instead of only in the HUD toast. A frozen missile
  // mesh stays at the impact point (the live projectile is consumed on hit).
  const lastEv = race.events[race.events.length - 1];
  if (lastEv && lastEv.text.includes('STAR-MISSILE HIT') && built.explosionFor !== race.events.length) {
    built.explosionFor = race.events.length;
    const target = race.racers.find((r) => r.spinTime > 0) || race.racers[1];
    const pose = race.arc.poseAt(target.s, target.lateral);
    const boom = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.SphereGeometry(5.0, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.92 }));
    const mid = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.95 }));
    const core = new THREE.Mesh(new THREE.SphereGeometry(2.0, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd23b }));
    boom.add(outer); boom.add(mid); boom.add(core);
    // Spark shards radiating from the blast (seeded directions — deterministic).
    // They sit OUTSIDE the fireball (r 5.5–6.5 > outer 5.0) so they read as
    // sparks instead of hiding inside the blast (v2 finish, first try).
    for (let i = 0; i < 12; i++) {
      const th = built.srng() * Math.PI * 2, ph = built.srng() * Math.PI;
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 5),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd23b : 0xff8a2a }));
      sh.position.set(Math.sin(ph) * Math.cos(th) * 6.0, Math.cos(ph) * 4.0 + 0.6, Math.sin(ph) * Math.sin(th) * 6.0);
      sh.rotation.set(built.srng() * 3, built.srng() * 3, 0);
      boom.add(sh);
    }
    // Frozen missile OUTSIDE the blast, nose into it (8 m behind the blast
    // centre, 4 m to the side, scaled 1.6x, yawed 0.6 rad off the flight
    // line) so the rocket reads in SIDE profile — v3 first try aimed it
    // dead at the blast, so the chase camera only saw its tail flame.
    const ghost = buildMissileMesh();
    ghost.scale.setScalar(1.6);
    ghost.position.set(-pose.tx * 8 + pose.nx * 4, -0.6, -pose.tz * 8 + pose.nz * 4);
    ghost.rotation.y = pose.heading + 0.6;
    boom.add(ghost);
    boom.position.set(pose.x, pose.y + 2.2, pose.z);
    scene.add(boom);
    explosions.push({ mesh: boom, life: 1.5 });
  }
  for (let i = explosions.length - 1; i >= 0; i--) {
    explosions[i].life -= dt;
    // Gentle shrink: 0.94/frame collapses the burst to 8% over the 40 settle
    // renders and the hit reads as nothing at all (cover/finish re-capture).
    explosions[i].mesh.scale.multiplyScalar(0.995);
    if (explosions[i].life <= 0) { scene.remove(explosions[i].mesh); explosions.splice(i, 1); }
  }
  // Slime traps: green glossy blobs.
  race.slimes.forEach((s) => {
    let mesh = slimeMeshes.get(s);
    if (!mesh) {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshPhongMaterial({ color: 0x7ae83b, shininess: 80 }));
      mesh.scale.y = 0.4; mesh.position.y = 0.25; scene.add(mesh); slimeMeshes.set(s, mesh);
    }
    const pose = race.arc.poseAt(s.s, s.lateral);
    mesh.position.set(pose.x, pose.y + 0.25, pose.z);
  });
  // Drift sparks: orange cones at the rear wheels while drifting or boosting.
  // Plus blue-orange turbo flames at both rear wheels on boost, and thick tyre
  // smoke: big grey puffs at the rear wheels while drifting (grows, then fades).
  const p = race.player;
  if ((p.driftHeld && p.driftCharge > 0.25) || p.boostTime > 0) {
    const pose = race.arc.poseAt(p.s, p.lateral);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 6),
      new THREE.MeshBasicMaterial({ color: p.driftCharge >= 1.5 ? 0xffd23b : 0xff8a2a }));
    sp.position.set(pose.x - pose.tx * 1.4 + (built.srng() - 0.5), pose.y + 0.4, pose.z - pose.tz * 1.4 + (built.srng() - 0.5));
    sp.rotation.x = Math.PI / 2; scene.add(sp);
    sparks.push({ mesh: sp, life: 0.35 });
    // Turbo flame: 3-stage layered cone at each rear wheel while boosting
    // (v3: the blue/white cores were SHORTER than the orange envelope, so the
    // camera (behind the kart) only ever saw flat orange triangles. Now the
    // hottest core pokes furthest toward the camera: white tip, blue ring,
    // orange envelope — it reads as fire, not a fin).
    if (p.boostTime > 0) {
      [-0.8, 0.8].forEach((lat) => {
        const fp = race.arc.poseAt(p.s, p.lateral + lat);
        const outer = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.5, 6),
          new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
        outer.position.set(fp.x - fp.tx * 1.7, fp.y + 0.45, fp.z - fp.tz * 1.7);
        outer.rotation.x = -Math.PI / 2; scene.add(outer); sparks.push({ mesh: outer, life: 0.3 });
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.9, 6),
          new THREE.MeshBasicMaterial({ color: 0x3fb8ff }));
        inner.position.set(fp.x - fp.tx * 1.7, fp.y + 0.45, fp.z - fp.tz * 1.7);
        inner.rotation.x = -Math.PI / 2; scene.add(inner); sparks.push({ mesh: inner, life: 0.3 });
        const core = new THREE.Mesh(new THREE.ConeGeometry(0.1, 2.2, 6),
          new THREE.MeshBasicMaterial({ color: 0xffffff }));
        core.position.set(fp.x - fp.tx * 1.7, fp.y + 0.45, fp.z - fp.tz * 1.7);
        core.rotation.x = -Math.PI / 2; scene.add(core); sparks.push({ mesh: core, life: 0.3 });
      });
    }
    // Tyre smoke: thick grey puffs at the rear wheels while drifting.
    // Capped at 6 alive and slow-growing (1.02/frame): in the frozen shot
    // frame the kart does not move, so puffs pile up on one spot — 0.45 r /
    // cap 10 grew into a wall that swallowed the kart (v2 cover, first try).
    if (p.driftHeld && sparks.filter((s) => s.mesh.userData.smoke).length < 6) {
      const smoke = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0.4 }));
      smoke.userData.smoke = true;
      smoke.position.set(pose.x - pose.tx * 1.6 + (built.srng() - 0.5) * 0.6, pose.y + 0.55, pose.z - pose.tz * 1.6 + (built.srng() - 0.5) * 0.6);
      scene.add(smoke);
      sparks.push({ mesh: smoke, life: 0.5 });
    }
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    sparks[i].life -= dt;
    if (sparks[i].mesh.userData.smoke) sparks[i].mesh.scale.multiplyScalar(1.02);
    else sparks[i].mesh.scale.multiplyScalar(0.92);
    if (sparks[i].life <= 0) { scene.remove(sparks[i].mesh); sparks.splice(i, 1); }
  }
  // Ambient motion: windmill blades, clouds drift.
  if (scene.userData.windmill) scene.userData.windmill.userData.blades.rotation.z += dt * 0.7;
  (scene.userData.clouds || []).forEach((c, i) => { c.position.x += dt * (0.6 + i * 0.05); if (c.position.x > 180) c.position.x = -180; });
}
