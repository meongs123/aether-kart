// render.js — Three.js scene: build once per track, sync kart meshes every frame.
// Data (race state) and render (meshes) are separate modules.
import { buildKartMesh, buildTrackMesh, buildEnvironment, buildFruitMesh, buildCrateMesh, buildMissileMesh } from './3-kartBuilder.js';
import { createSeededRng } from './random.js';

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function buildScene(race) {
  const scene = new THREE.Scene();
  const track = race.track;
  // Golden-hour sky: vertical gradient (sky blue -> warm gold horizon), procedural canvas.
  const skyCv = document.createElement('canvas'); skyCv.width = 16; skyCv.height = 512;
  const sctx = skyCv.getContext('2d');
  const grad = sctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#' + track.sky.toString(16).padStart(6, '0'));
  grad.addColorStop(0.42, '#' + track.sky.toString(16).padStart(6, '0'));
  grad.addColorStop(0.55, '#' + track.skyBottom.toString(16).padStart(6, '0'));
  grad.addColorStop(1, '#' + track.skyBottom.toString(16).padStart(6, '0'));
  sctx.fillStyle = grad; sctx.fillRect(0, 0, 16, 512);
  scene.background = new THREE.CanvasTexture(skyCv);
  scene.fog = new THREE.Fog(track.fog, 120, 320);
  const rng = createSeededRng(race.seed).fork('env-' + track.id);
  scene.add(buildTrackMesh(race.arc, track));
  buildEnvironment(scene, race.arc, track, rng);
  // Fruit meshes (10) + crate meshes (5), bobbing and spinning.
  const fruits = race.fruitAt.map((s) => {
    const m = buildFruitMesh();
    const pose = race.arc.poseAt(s, (s % 7) - 3);
    m.position.set(pose.x, 0, pose.z); scene.add(m); return m;
  });
  const crates = race.crateAt.map((s) => {
    const m = buildCrateMesh();
    const pose = race.arc.poseAt(s, 0);
    m.position.set(pose.x, 1.1, pose.z); scene.add(m); return m;
  });
  // Kart meshes for every racer.
  const karts = race.racers.map((r) => {
    const k = buildKartMesh(r.charDef);
    scene.add(k.group); return k;
  });
  const missiles = new Map(); // race missile object -> mesh
  const slimeMeshes = new Map();
  const sparks = []; // {mesh, life}
  const srng = createSeededRng(race.seed).fork('sparks'); // visual randomness is seeded too
  return { scene, fruits, crates, karts, missiles, slimeMeshes, sparks, srng };
}

function syncKart(k, state, arc, time) {
  const pose = arc.poseAt(state.s, state.lateral);
  k.group.position.set(pose.x, 0, pose.z);
  k.group.rotation.y = -pose.heading + (state.driftYaw || 0) + (state.spinTime > 0 ? time * 9 : 0);
  k.group.rotation.z = -(state.driftYaw || 0) * 0.4;
  const spin = state.speed * 0.6;
  k.wheels.forEach((w) => { w.rotation.x += spin * 0.016; });
  // Boost flame: scale the exhaust glow by boost.
  k.group.scale.y = 1;
}

// Per-frame sync: positions, fruit/crate visibility, missiles, sparks, clouds, windmill.
export function syncScene(built, race, time, dt) {
  const { scene, fruits, crates, karts, missiles, slimeMeshes, sparks } = built;
  race.racers.forEach((r, i) => syncKart(karts[i], r, race.arc, time));
  fruits.forEach((m, i) => {
    m.visible = !race.fruitTaken.has(i);
    m.position.y = Math.sin(time * 2 + i) * 0.15;
    m.rotation.y = time * 1.2 + i;
  });
  crates.forEach((m, i) => {
    const key = race.player.lap + ':' + i;
    m.visible = !race.crateTaken.has(key);
    m.rotation.y = time * 1.5 + i;
    m.position.y = 1.1 + Math.sin(time * 2.4 + i) * 0.15;
  });
  // Missiles.
  const live = new Set(race.missiles);
  race.missiles.forEach((mis) => {
    let mesh = missiles.get(mis);
    if (!mesh) { mesh = buildMissileMesh(); scene.add(mesh); missiles.set(mis, mesh); }
    const pose = race.arc.poseAt(mis.s, mis.lateral);
    mesh.position.set(pose.x, 1.0, pose.z);
    mesh.rotation.y = -pose.heading;
  });
  [...missiles.keys()].forEach((mis) => {
    if (!live.has(mis)) { scene.remove(missiles.get(mis)); missiles.delete(mis); }
  });
  // Slime traps: green glossy blobs.
  race.slimes.forEach((s) => {
    let mesh = slimeMeshes.get(s);
    if (!mesh) {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshPhongMaterial({ color: 0x7ae83b, shininess: 80 }));
      mesh.scale.y = 0.4; mesh.position.y = 0.25; scene.add(mesh); slimeMeshes.set(s, mesh);
    }
    const pose = race.arc.poseAt(s.s, s.lateral);
    mesh.position.set(pose.x, 0.25, pose.z);
  });
  // Drift sparks: orange cones at the rear wheels while drifting or boosting.
  const p = race.player;
  if ((p.driftHeld && p.driftCharge > 0.25) || p.boostTime > 0) {
    const pose = race.arc.poseAt(p.s, p.lateral);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 6),
      new THREE.MeshBasicMaterial({ color: p.driftCharge >= 1.5 ? 0xffd23b : 0xff8a2a }));
    sp.position.set(pose.x - pose.tx * 1.4 + (built.srng() - 0.5), 0.4, pose.z - pose.tz * 1.4 + (built.srng() - 0.5));
    sp.rotation.x = Math.PI / 2; scene.add(sp);
    sparks.push({ mesh: sp, life: 0.35 });
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    sparks[i].life -= dt;
    sparks[i].mesh.scale.multiplyScalar(0.92);
    if (sparks[i].life <= 0) { scene.remove(sparks[i].mesh); sparks.splice(i, 1); }
  }
  // Ambient motion: windmill blades, clouds drift.
  if (scene.userData.windmill) scene.userData.windmill.userData.blades.rotation.z += dt * 0.7;
  (scene.userData.clouds || []).forEach((c, i) => { c.position.x += dt * (0.6 + i * 0.05); if (c.position.x > 180) c.position.x = -180; });
}
