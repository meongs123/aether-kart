// 3-kartBuilder.js — layered 3D art (THREE r128, global THREE): karts, drivers, track,
// environment. Multi-part layered meshes only — never a bare triangle/circle/box as a
// character, vehicle, building or tree.
function mat(color, opts) {
  return new THREE.MeshLambertMaterial(Object.assign({ color }, opts || {}));
}
function box(w, h, d, color, x, y, z, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; return m;
}
function cyl(rt, rb, h, color, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat(color));
  m.position.set(x, y, z); m.castShadow = true; return m;
}
function sph(r, color, x, y, z, opts) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; return m;
}
function cone(r, h, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), mat(color));
  m.position.set(x, y, z); m.castShadow = true; return m;
}

// Layered kart + driver for one character. Returns {group, wheels[], driver, exhaust}.
export function buildKartMesh(charDef) {
  const g = new THREE.Group();
  g.scale.set(1.25, 1.25, 1.25); // karts read big in frame, like the reference shots
  const kartColor = charDef.kart, suit = charDef.suit;
  // Chassis: layered body — lower hull, nose cone, side pods, seat back, spoiler.
  g.add(box(1.5, 0.28, 2.4, kartColor, 0, 0.42, 0));
  g.add(box(1.1, 0.22, 0.9, kartColor, 0, 0.6, 0.85)); // nose
  const nose = cone(0.5, 0.7, kartColor, 0, 0.55, 1.45); nose.rotation.x = Math.PI / 2; g.add(nose);
  g.add(box(0.28, 0.3, 0.7, 0x222226, -0.72, 0.5, -0.2)); // side pods
  g.add(box(0.28, 0.3, 0.7, 0x222226, 0.72, 0.5, -0.2));
  g.add(box(1.2, 0.5, 0.16, suit, 0, 0.78, -0.85)); // seat back
  g.add(box(1.5, 0.08, 0.34, 0x1a1a1e, 0, 1.02, -1.05)); // spoiler wing
  g.add(box(0.1, 0.3, 0.1, 0x1a1a1e, -0.6, 0.88, -1.05));
  g.add(box(0.1, 0.3, 0.1, 0x1a1a1e, 0.6, 0.88, -1.05));
  // Glossy glass cockpit canopy.
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xbfe8ff, shininess: 120, transparent: true, opacity: 0.75 }));
  glass.position.set(0, 0.62, 0.35); glass.scale.set(1, 0.7, 1.3); g.add(glass);
  // Headlights + taillights.
  g.add(sph(0.09, 0xfff2a8, -0.4, 0.55, 1.32)); g.add(sph(0.09, 0xfff2a8, 0.4, 0.55, 1.32));
  g.add(box(0.22, 0.1, 0.06, 0xff2a2a, -0.45, 0.55, -1.22)); g.add(box(0.22, 0.1, 0.06, 0xff2a2a, 0.45, 0.55, -1.22));
  // Wheels: tyre + hub + spokes, 4 mechanical wheels.
  const wheels = [];
  [[-0.78, 0.85], [0.78, 0.85], [-0.78, -0.85], [0.78, -0.85]].forEach(([x, z]) => {
    const w = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), mat(0x18181c));
    tyre.rotation.z = Math.PI / 2; tyre.castShadow = true; w.add(tyre);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 10), mat(0xd8d8e0));
    hub.rotation.z = Math.PI / 2; w.add(hub);
    w.position.set(x, 0.34, z); g.add(w); wheels.push(w);
  });
  // Exhaust pipes with smoke puffs.
  const ex1 = cyl(0.07, 0.09, 0.5, 0x8a8a92, -0.3, 0.55, -1.25); ex1.rotation.x = Math.PI / 2.4; g.add(ex1);
  const ex2 = cyl(0.07, 0.09, 0.5, 0x8a8a92, 0.3, 0.55, -1.25); ex2.rotation.x = Math.PI / 2.4; g.add(ex2);
  // Driver: torso, arms, legs, head, helmet/hair + per-character trait meshes.
  const driver = new THREE.Group();
  driver.add(box(0.62, 0.62, 0.34, suit, 0, 1.05, -0.35)); // torso with suit
  driver.add(box(0.62, 0.1, 0.36, 0xffffff, 0, 1.28, -0.35)); // collar stripe
  const armL = box(0.16, 0.5, 0.16, suit, -0.42, 1.05, -0.05); armL.rotation.x = -0.9; driver.add(armL);
  const armR = box(0.16, 0.5, 0.16, suit, 0.42, 1.05, -0.05); armR.rotation.x = -0.9; driver.add(armR);
  // Steering wheel: torus + 3 spokes in front of the driver; turns with steer
  // (render.js syncKart rotates it from kart state.steer — first-person sees it).
  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 20), mat(0x1a1a1e));
  rim.castShadow = true; wheel.add(rim);
  [[0, 0.16], [-0.14, -0.09], [0.14, -0.09]].forEach(([sx, sy]) => {
    const sp = box(0.05, 0.2, 0.04, 0x8a8a92, sx, sy, 0); wheel.add(sp);
  });
  wheel.add(cyl(0.04, 0.04, 0.3, 0x8a8a92, 0, -0.1, -0.12));
  wheel.position.set(0, 1.18, 0.02); wheel.rotation.x = -0.6;
  g.add(wheel);
  driver.add(box(0.2, 0.42, 0.2, 0x2a2a32, -0.18, 0.62, 0.15)); // legs
  driver.add(box(0.2, 0.42, 0.2, 0x2a2a32, 0.18, 0.62, 0.15));
  const head = sph(0.3, charDef.skin, 0, 1.55, -0.35); driver.add(head);
  // Eyes.
  driver.add(sph(0.05, 0x14141a, -0.11, 1.58, -0.08)); driver.add(sph(0.05, 0x14141a, 0.11, 1.58, -0.08));
  addTrait(driver, charDef);
  g.add(driver);
  return { group: g, wheels, driver, wheel };
}

function addTrait(driver, c) {
  const skin = c.skin, hair = c.hair;
  if (c.id === 'elf') {
    const hood = cone(0.34, 0.5, c.suit, 0, 1.85, -0.35); driver.add(hood);
    const earL = cone(0.08, 0.34, skin, -0.34, 1.6, -0.35); earL.rotation.z = 1.1; driver.add(earL);
    const earR = cone(0.08, 0.34, skin, 0.34, 1.6, -0.35); earR.rotation.z = -1.1; driver.add(earR);
  } else if (c.id === 'demon') {
    const h1 = cone(0.09, 0.4, 0x7a0a0a, -0.18, 1.9, -0.35); h1.rotation.z = 0.4; driver.add(h1);
    const h2 = cone(0.09, 0.4, 0x7a0a0a, 0.18, 1.9, -0.35); h2.rotation.z = -0.4; driver.add(h2);
    const wing = box(0.5, 0.3, 0.06, 0x8a1a1a, -0.5, 1.2, -0.55); wing.rotation.z = 0.5; driver.add(wing);
    const wing2 = box(0.5, 0.3, 0.06, 0x8a1a1a, 0.5, 1.2, -0.55); wing2.rotation.z = -0.5; driver.add(wing2);
  } else if (c.id === 'alien') {
    driver.add(sph(0.34, skin, 0, 1.55, -0.35)); // big domed head
    const ant = cyl(0.02, 0.02, 0.4, 0x2a7a3a, 0, 1.95, -0.35); driver.add(ant);
    driver.add(sph(0.05, 0xffe9a8, 0, 2.16, -0.35));
  } else if (c.id === 'angel') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 20), mat(0xffe9a8));
    halo.position.set(0, 1.95, -0.35); halo.rotation.x = Math.PI / 2.4; driver.add(halo);
    const w1 = box(0.55, 0.7, 0.05, 0xffffff, -0.55, 1.25, -0.6); w1.rotation.z = 0.35; driver.add(w1);
    const w2 = box(0.55, 0.7, 0.05, 0xffffff, 0.55, 1.25, -0.6); w2.rotation.z = -0.35; driver.add(w2);
  } else if (c.id === 'ghost') {
    const wisp = cone(0.3, 0.7, 0xcfe8ff, 0, 0.45, -0.35); wisp.rotation.x = Math.PI; driver.add(wisp);
  } else if (c.id === 'orc') {
    driver.add(box(0.3, 0.22, 0.3, 0x5a5a5a, -0.4, 1.38, -0.35));
    driver.add(box(0.3, 0.22, 0.3, 0x5a5a5a, 0.4, 1.38, -0.35));
    driver.add(box(0.2, 0.12, 0.1, 0xffffff, -0.1, 1.42, -0.08));
    driver.add(box(0.2, 0.12, 0.1, 0xffffff, 0.1, 1.42, -0.08));
  } else if (c.id === 'wolf') {
    const earL = cone(0.1, 0.3, 0x4a4a52, -0.18, 1.85, -0.35); driver.add(earL);
    const earR = cone(0.1, 0.3, 0x4a4a52, 0.18, 1.85, -0.35); driver.add(earR);
    driver.add(box(0.24, 0.16, 0.2, 0x6a6a72, 0, 1.48, -0.08)); // muzzle
  } else if (c.id === 'cyborg') {
    driver.add(box(0.5, 0.16, 0.1, 0x8a8a92, 0, 1.62, -0.08)); // metal jaw plate
    driver.add(sph(0.06, 0xff3b30, 0.11, 1.58, -0.06)); // glowing eye
  } else if (c.id === 'goblin') {
    const earL = cone(0.07, 0.4, c.skin, -0.36, 1.6, -0.35); earL.rotation.z = 1.2; driver.add(earL);
    const earR = cone(0.07, 0.4, c.skin, 0.36, 1.6, -0.35); earR.rotation.z = -1.2; driver.add(earR);
    driver.add(box(0.3, 0.1, 0.1, 0x2a2a32, 0, 1.5, -0.06)); // nose bridge + goggles strap
  } else if (c.id === 'dragonkin') {
    const snout = box(0.26, 0.16, 0.24, 0xc81a1a, 0, 1.48, -0.06); driver.add(snout);
    const w1 = box(0.4, 0.3, 0.05, 0xa83a1a, -0.45, 1.3, -0.55); w1.rotation.z = 0.5; driver.add(w1);
    const w2 = box(0.4, 0.3, 0.05, 0xa83a1a, 0.45, 1.3, -0.55); w2.rotation.z = -0.5; driver.add(w2);
  } else if (c.id === 'golem') {
    driver.add(box(0.7, 0.2, 0.4, 0x4a6a8a, 0, 1.42, -0.35)); // stone shoulder plates
    driver.add(sph(0.09, 0x7ae8ff, 0, 1.2, -0.14)); // crystal core
  } else if (c.id === 'human') {
    const cap = sph(0.31, 0x8a2a1a, 0, 1.66, -0.35); cap.scale.set(1, 0.6, 1); driver.add(cap);
    driver.add(box(0.62, 0.06, 0.34, 0x8a2a1a, 0, 1.68, -0.05)); // cap brim
  }
}

// Road ribbon + red-white kerbs + centre dashes from arc samples.
export function buildTrackMesh(arc, track) {
  const group = new THREE.Group();
  const N = arc.samples.length;
  const roadGeo = new THREE.BufferGeometry();
  const verts = [], uvs = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = (i % N) / N * arc.length;
    const pose = arc.poseAt(s, 0);
    verts.push(pose.x - pose.nx * 7, 0.02, pose.z - pose.nz * 7, pose.x + pose.nx * 7, 0.02, pose.z + pose.nz * 7);
    uvs.push(0, i / 24, 1, i / 24);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(idx); roadGeo.computeVertexNormals();
  const road = new THREE.Mesh(roadGeo, mat(track.road));
  road.receiveShadow = true; group.add(road);
  // Kerb blocks alternating red/white along both edges.
  for (let i = 0; i < N; i += 6) {
    const s = i / N * arc.length;
    const pose = arc.poseAt(s, 0);
    const col = (i / 6) % 2 === 0 ? track.kerbA : track.kerbB;
    [-7.9, 7.9].forEach((lat) => {
      const k = box(1.6, 0.16, 2.6, col, pose.x + pose.nx * lat, 0.08, pose.z + pose.nz * lat);
      k.rotation.y = -pose.heading; group.add(k);
    });
  }
  // Finish line: checkered strip + grand arch at s=0.
  const fin = arc.poseAt(0, 0);
  for (let r = 0; r < 2; r++) for (let cix = 0; cix < 14; cix++) {
    const col = (r + cix) % 2 === 0 ? 0x14141a : 0xffffff;
    const sq = box(1.0, 0.06, 1.0, col, fin.x + fin.nx * (-6.5 + cix), 0.06, fin.z + fin.nz * (-6.5 + cix) + fin.tz * (r - 0.5) * 1.0);
    sq.rotation.y = -fin.heading; group.add(sq);
  }
  // Grand stone finish arch: two pillars + lintel + checkered banner + flags.
  const arch = new THREE.Group();
  arch.add(box(1.6, 9, 1.6, 0x9a8a72, -8.5, 4.5, 0));
  arch.add(box(1.6, 9, 1.6, 0x9a8a72, 8.5, 4.5, 0));
  arch.add(box(19, 1.8, 1.8, 0x8a7a62, 0, 9.4, 0));
  for (let i = 0; i < 10; i++) arch.add(box(1.8, 1.2, 0.2, i % 2 ? 0x14141a : 0xffffff, -8.1 + i * 1.8, 8.2, 1.0));
  const flagGeo = new THREE.ConeGeometry(0.5, 1.4, 4);
  const f1 = new THREE.Mesh(flagGeo, mat(0x14141a)); f1.position.set(-8.5, 11, 0); arch.add(f1);
  const f2 = new THREE.Mesh(flagGeo, mat(0xffffff)); f2.position.set(8.5, 11, 0); arch.add(f2);
  arch.position.set(fin.x, 0, fin.z); arch.rotation.y = -fin.heading;
  group.add(arch);
  return group;
}

// Environment: ground, trees, ruins, windmill, stands, fences, clouds, sun.
export function buildEnvironment(scene, arc, track, rng) {
  const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 40), mat(track.ground));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true; scene.add(ground);
  // Trees: tapered trunk + 5 layered foliage blobs (dark under-canopy, mid greens,
  // pale sunlit crown) + a bush at the base — lush, never a bare lollipop.
  // Keep trees off the road: a canopy beside the racing line blocks the frame.
  const roadPts = [];
  for (let i = 0; i < arc.samples.length; i += 6) roadPts.push(arc.samples[i]);
  const clearOfRoad = (x, z) => roadPts.every(([rx, rz]) => (x - rx) * (x - rx) + (z - rz) * (z - rz) > 169);
  for (let i = 0; i < 70; i++) {
    let x = 0, z = 0, tries = 0;
    do { const a = rng() * Math.PI * 2, r = 30 + rng() * 170; x = Math.cos(a) * r; z = Math.sin(a) * r; tries++; } while (!clearOfRoad(x, z) && tries < 4);
    if (!clearOfRoad(x, z)) continue;
    const s = 0.85 + rng() * 0.5;
    const t = new THREE.Group();
    t.add(cyl(0.3, 0.55, 3.4, 0x6a4a2a, 0, 1.7, 0));
    const g = [0x1f5a2a, 0x2f7a3a, 0x3a8a44, 0x4aa84f, 0x6ab85a];
    [[0, 4.0, 0, 2.3, 0], [1.2, 5.0, 0.4, 1.7, 1], [-1.1, 4.9, -0.4, 1.6, 2], [0.4, 5.9, -0.3, 1.5, 3], [-0.5, 3.4, 0.5, 1.5, 0]].forEach(([bx, by, bz, br, gi]) => t.add(sph(br, g[gi], bx, by, bz)));
    t.add(sph(0.9, 0x2f7a3a, 1.4, 0.5, 0.6)); // base bush
    t.scale.setScalar(s); t.position.set(x, 0, z); scene.add(t);
  }
  // Stone ruins: broken pillars + lintels with ivy-green caps.
  for (let i = 0; i < 14; i++) {
    const s = (i / 14) * arc.length + 12;
    const pose = arc.poseAt(s, (i % 2 ? 13 : -13));
    const h = 3 + rng() * 4;
    scene.add(box(1.4, h, 1.4, 0x9a8a72, pose.x, h / 2, pose.z));
    scene.add(box(1.7, 0.4, 1.7, 0x2f7a3a, pose.x, h + 0.2, pose.z));
    if (i % 2 === 0) { const l = box(3.4, 0.7, 1.2, 0x8a7a62, pose.x + 1.6, h + 0.6, pose.z); l.rotation.z = 0.12; scene.add(l); }
    const fb = box(1.2, 0.9, 1.2, 0x9a8a72, pose.x + 2.2, 0.45, pose.z + 1.4); fb.rotation.y = rng() * 1.2; scene.add(fb);
  }
  // Windmill landmark (Emerald) / chimneys (Magma) / spires (Sky).
  const lm = arc.poseAt(arc.length * 0.3, 26);
  if (track.id === 'emerald') {
    const wm = new THREE.Group();
    wm.add(cyl(2.2, 3.2, 12, 0xd8c8a8, 0, 6, 0));
    wm.add(cone(3.0, 3.5, 0x8a4a2a, 0, 13.5, 0));
    const blades = new THREE.Group();
    for (let b = 0; b < 4; b++) {
      const bl = box(0.5, 6.5, 0.12, 0xf5f2e8, 0, 3.2, 0);
      const holder = new THREE.Group(); holder.rotation.z = (b * Math.PI) / 2; holder.add(bl); blades.add(holder);
    }
    blades.position.set(0, 10, 2.6); wm.add(blades); wm.userData.blades = blades;
    wm.position.set(lm.x, 0, lm.z); scene.add(wm); scene.userData.windmill = wm;
  } else if (track.id === 'magma') {
    for (let k = 0; k < 3; k++) {
      scene.add(cyl(1.6, 2.2, 14 + k * 3, 0x5a3a3a, lm.x + k * 7 - 7, 7 + k * 1.5, lm.z));
      scene.add(sph(1.8, 0xff6a1a, lm.x + k * 7 - 7, 15 + k * 3, lm.z, { emissive: 0xff5a1a }));
    }
  } else {
    for (let k = 0; k < 4; k++) {
      const sp = cone(2.2, 16 + k * 2, 0xffd23b, lm.x + k * 6 - 9, 8 + k, lm.z);
      scene.add(sp);
    }
  }
  // Grandstands: stepped benches + crowd dots + flags.
  for (let i = 0; i < 6; i++) {
    const s = (i / 6) * arc.length + 30;
    const pose = arc.poseAt(s, 16);
    const st = new THREE.Group();
    for (let r = 0; r < 3; r++) st.add(box(14, 1.1, 2.2, [0x8a3a3a, 0x3a5a8a, 0xd8c8a8][r], 0, 0.55 + r * 1.1, -r * 2.2));
    for (let cix = 0; cix < 10; cix++) st.add(sph(0.32, [0xff5a3b, 0x3fb8ff, 0xffd23b, 0x7ae83b][(i + cix) % 4], -6 + cix * 1.35, 2.0 + (cix % 3) * 1.1, -0.5));
    st.position.set(pose.x, 0, pose.z); st.rotation.y = -pose.heading; scene.add(st);
  }
  // Wooden fences + bushes + flowers hugging the road, so the frame is never empty.
  for (let i = 0; i < arc.samples.length; i += 8) {
    const s = (i / arc.samples.length) * arc.length;
    const pose = arc.poseAt(s, 0);
    [-10.5, 10.5].forEach((lat) => {
      const post = box(0.28, 1.1, 0.28, 0x7a5a34, pose.x + pose.nx * lat, 0.55, pose.z + pose.nz * lat);
      post.rotation.y = -pose.heading; scene.add(post);
    });
    if (i % 16 === 0) {
      const bush = new THREE.Group();
      bush.add(sph(0.9, 0x2f7a3a, 0, 0.5, 0));
      bush.add(sph(0.6, 0x3a8a44, 0.6, 0.7, 0.2));
      bush.add(sph(0.55, 0x2a6a32, -0.55, 0.65, -0.2));
      const bp = arc.poseAt(s, (i % 32 === 0 ? 12.5 : -12.5));
      bush.position.set(bp.x, 0, bp.z); scene.add(bush);
      // Flower tuft: 3 small bright blooms on green stems.
      [0xff5a8a, 0xffd23b, 0xffffff].forEach((fc, fi) => {
        const fp = arc.poseAt(s + 2 + fi, (i % 32 === 0 ? -11 : 11));
        scene.add(cyl(0.04, 0.04, 0.5, 0x2f7a3a, fp.x, 0.25, fp.z));
        scene.add(sph(0.16, fc, fp.x, 0.55, fp.z));
      });
    }
  }
  // Clouds: layered white puffs drifting slowly.
  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const cl = new THREE.Group();
    cl.add(sph(4, 0xffffff, 0, 0, 0, { transparent: true, opacity: 0.9 }));
    cl.add(sph(3, 0xffffff, 4, 0.5, 0, { transparent: true, opacity: 0.9 }));
    cl.add(sph(2.6, 0xffffff, -4, 0.4, 0.5, { transparent: true, opacity: 0.9 }));
    cl.position.set((rng() - 0.5) * 320, 42 + rng() * 18, (rng() - 0.5) * 320);
    scene.add(cl); clouds.push(cl);
  }
  // 3 big low clouds near the home straight, so the cover sky is never empty.
  for (let i = 0; i < 3; i++) {
    const cl = new THREE.Group();
    cl.add(sph(7, 0xffffff, 0, 0, 0, { transparent: true, opacity: 0.92 }));
    cl.add(sph(5.2, 0xffffff, 6.5, 0.8, 1, { transparent: true, opacity: 0.92 }));
    cl.add(sph(4.4, 0xffffff, -6.5, 0.6, -0.5, { transparent: true, opacity: 0.92 }));
    const a = rng() * Math.PI * 2;
    cl.position.set(Math.cos(a) * 90, 32 + rng() * 6, Math.sin(a) * 90);
    scene.add(cl); clouds.push(cl);
  }
  scene.userData.clouds = clouds;
  // Sun: bright disc + directional light with shadows.
  const sun = sph(6, 0xffe9a8, 120, 70, -140, { emissive: 0xffd23b });
  scene.add(sun);
  const light = new THREE.DirectionalLight(0xfff2d8, 1.15);
  light.position.set(90, 120, 40); light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.camera.left = -120; light.shadow.camera.right = 120;
  light.shadow.camera.top = 120; light.shadow.camera.bottom = -120;
  scene.add(light);
  scene.add(new THREE.AmbientLight(0xbfd8ff, 0.55));
  scene.add(new THREE.HemisphereLight(0xffd9a0, 0x5da24a, 0.5)); // warm golden-hour sky bounce
}

// Aether Fruit: glowing purple-pink berry with leaf + stem.
export function buildFruitMesh() {
  const g = new THREE.Group();
  const berry = sph(0.55, 0xb83bd8, 0, 0.9, 0, { emissive: 0x7a1a9a });
  g.add(berry);
  g.add(sph(0.2, 0xff7ad8, -0.2, 1.15, 0.2));
  g.add(cyl(0.05, 0.05, 0.4, 0x2f7a3a, 0, 1.6, 0));
  const leaf = box(0.5, 0.06, 0.3, 0x3a8a44, 0.25, 1.6, 0); leaf.rotation.z = 0.4; g.add(leaf);
  return g;
}
// Mystery Item Crate: rainbow translucent box with a "?" — canvas texture, procedural.
export function buildCrateMesh() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#ff5a3b'); grad.addColorStop(0.35, '#ffd23b'); grad.addColorStop(0.65, '#3fb8ff'); grad.addColorStop(1, '#b86bff');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 116, 116);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 84px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 64, 70);
  const tex = new THREE.CanvasTexture(cv);
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5),
    new THREE.MeshPhongMaterial({ map: tex, shininess: 90, transparent: true, opacity: 0.95 }));
  m.castShadow = true;
  return m;
}
// Star-Missile projectile: rocket body + fins + flame cone.
export function buildMissileMesh() {
  const g = new THREE.Group();
  const body = cyl(0.22, 0.22, 1.1, 0xff5a3b, 0, 0, 0); body.rotation.x = Math.PI / 2; g.add(body);
  const tip = cone(0.22, 0.5, 0xffd23b, 0, 0, 0.8); tip.rotation.x = Math.PI / 2; g.add(tip);
  const flame = cone(0.28, 0.9, 0xff8a2a, 0, 0, -0.9); flame.rotation.x = -Math.PI / 2; g.add(flame);
  g.add(box(0.5, 0.06, 0.4, 0xffffff, 0, 0.28, -0.3));
  return g;
}
