// 3-kartBuilder.js — layered 3D art (THREE r128, global THREE): karts, drivers, track,
// missiles. Multi-part ROUNDED meshes only — never a bare box/cylinder/cone as a
// character, vehicle or tree (v3 de-boxing: ellipsoids, tori, curved wings, fenders).
// Environment (trees/ruins/stands/clouds) lives in 3b-environment.js.
// Ronde 4 hybrid: drivers for the 5 GLB slots come from 12-charLoader.js
// (KayKit CC0 + Quaternius Alien); the other 7 keep the procedural driver.
import { hasGlbDriver, makeSeatedDriver } from './12-charLoader.js';
function mat(color, opts) {
  // MeshStandardMaterial (r4 luxury): real roughness/metal response under the
  // dir + hemi lights, instead of the flat Lambert of v3.
  return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0.05 }, opts || {}));
}
function shade(hex, f) {
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((hex >> 8) & 255) * f));
  const b = Math.min(255, Math.round((hex & 255) * f));
  return (r << 16) | (g << 8) | b;
}
function cyl(rt, rb, h, color, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat(color));
  m.position.set(x, y, z); m.castShadow = true; return m;
}
function sph(r, color, x, y, z, opts) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; return m;
}
function ell(rx, ry, rz, color, x, y, z, opts) {
  const m = sph(1, color, x, y, z, opts); m.scale.set(rx, ry, rz); return m;
}
function cone(r, h, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), mat(color));
  m.position.set(x, y, z); m.castShadow = true; return m;
}
function torus(r, t, color, x, y, z, arc) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 20, arc || Math.PI * 2), mat(color));
  m.position.set(x, y, z); m.castShadow = true; return m;
}

// Rounded kart + driver for one character. Returns {group, wheels[], driver, exhaust}.
// Forward = +Z (nose cone + headlights at +z, spoiler + exhausts at -z);
// render.js must rotate the group by +pose.heading (NOT -heading — v3 bug fix).
export function buildKartMesh(charDef) {
  const g = new THREE.Group();
  g.scale.set(1.25, 1.25, 1.25); // karts read big in frame, like the reference shots
  const kartColor = charDef.kart, suit = charDef.suit;
  // Chassis: rounded ellipsoid hull + darker belly + rounded nose + nose tip.
  g.add(ell(0.85, 0.32, 1.35, kartColor, 0, 0.45, 0));
  g.add(ell(0.7, 0.2, 1.1, shade(kartColor, 0.55), 0, 0.32, 0));
  g.add(ell(0.55, 0.28, 0.7, kartColor, 0, 0.5, 1.05));
  g.add(sph(0.22, 0xffe9a8, 0, 0.52, 1.62)); // nose tip jewel
  g.add(ell(0.3, 0.25, 0.62, 0x222226, -0.72, 0.48, -0.1)); // side pods, rounded
  g.add(ell(0.3, 0.25, 0.62, 0x222226, 0.72, 0.48, -0.1));
  // Rounded seat back + curved spoiler wing (cylinder theta slice) + struts.
  g.add(ell(0.6, 0.45, 0.2, suit, 0, 0.85, -0.8));
  const wing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.07, 12, 1, false, -0.55, 1.1), mat(0x1a1a1e));
  wing.position.set(0, 1.06, -1.05); wing.castShadow = true; g.add(wing);
  g.add(cyl(0.05, 0.05, 0.28, 0x8a8a92, -0.6, 0.92, -1.05));
  g.add(cyl(0.05, 0.05, 0.28, 0x8a8a92, 0.6, 0.92, -1.05));
  // Glossy glass cockpit canopy.
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xbfe8ff, shininess: 120, transparent: true, opacity: 0.75 }));
  glass.position.set(0, 0.62, 0.35); glass.scale.set(1, 0.7, 1.3); g.add(glass);
  // Headlights + taillights (rounded).
  g.add(sph(0.09, 0xfff2a8, -0.4, 0.55, 1.32)); g.add(sph(0.09, 0xfff2a8, 0.4, 0.55, 1.32));
  g.add(ell(0.22, 0.1, 0.06, 0xff2a2a, -0.45, 0.55, -1.22)); g.add(ell(0.22, 0.1, 0.06, 0xff2a2a, 0.45, 0.55, -1.22));
  // Wheels: tyre + hub + 5 spokes + rim ring; fender arch + suspension strut + coil.
  const wheels = [];
  [[-0.78, 0.85], [0.78, 0.85], [-0.78, -0.85], [0.78, -0.85]].forEach(([x, z]) => {
    const w = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), mat(0x18181c));
    tyre.rotation.z = Math.PI / 2; tyre.castShadow = true; w.add(tyre);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 10), mat(0xd8d8e0));
    hub.rotation.z = Math.PI / 2; w.add(hub);
    for (let i = 0; i < 5; i++) {
      const sp = cyl(0.03, 0.03, 0.3, 0x8a8a92, 0, 0, 0, 6); // round spoke, not a box
      sp.rotation.x = (i * Math.PI * 2) / 5; w.add(sp);
    }
    const rim = torus(0.24, 0.03, 0xffd23b, x > 0 ? 0.13 : -0.13, 0, 0);
    rim.rotation.y = Math.PI / 2; w.add(rim);
    w.position.set(x, 0.34, z); g.add(w); wheels.push(w);
    // Fender arch over the wheel + suspension strut + coil spring.
    const fender = torus(0.44, 0.09, kartColor, x, 0.42, z, Math.PI);
    fender.rotation.y = Math.PI / 2; g.add(fender);
    const strut = cyl(0.05, 0.05, 0.5, 0x8a8a92, x * 0.82, 0.62, z);
    strut.rotation.z = x > 0 ? 0.5 : -0.5; g.add(strut);
    const coil = torus(0.11, 0.035, 0xffd23b, x * 0.82, 0.62, z);
    coil.rotation.x = Math.PI / 2.4; g.add(coil);
  });
  // Exhaust pipes with tip rings.
  [-0.3, 0.3].forEach((ex) => {
    const p = cyl(0.07, 0.09, 0.5, 0x8a8a92, ex, 0.55, -1.25); p.rotation.x = Math.PI / 2.4; g.add(p);
    const tip = torus(0.08, 0.02, 0xd8d8e0, ex, 0.44, -1.42); tip.rotation.x = Math.PI / 2.4; g.add(tip);
  });
  // Driver: tapered torso, belt + collar rings, shoulder spheres, cylinder arms
  // with glove spheres, cylinder legs + rounded boots, head + eyes.
  const driver = new THREE.Group();
  driver.add(cyl(0.24, 0.32, 0.6, suit, 0, 1.05, -0.35, 12)); // tapered torso
  const belt = torus(0.31, 0.045, 0xffffff, 0, 0.82, -0.35); belt.rotation.x = Math.PI / 2; driver.add(belt);
  const collar = torus(0.25, 0.045, 0xffffff, 0, 1.3, -0.35); collar.rotation.x = Math.PI / 2; driver.add(collar);
  driver.add(sph(0.16, suit, -0.3, 1.3, -0.35)); driver.add(sph(0.16, suit, 0.3, 1.3, -0.35)); // shoulders
  [-0.42, 0.42].forEach((ax) => {
    const arm = cyl(0.08, 0.07, 0.5, suit, ax, 1.05, -0.05, 8); arm.rotation.x = -0.9; driver.add(arm);
    driver.add(sph(0.1, 0xf0c8a0, ax, 1.18, 0.12)); // glove
  });
  // Steering wheel: torus + 3 spokes in front of the driver; turns with steer
  // (render.js syncKart rotates it from kart state.steer — first-person sees it).
  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 20), mat(0x1a1a1e));
  rim.castShadow = true; wheel.add(rim);
  [[0, 0.16, 0], [-0.14, -0.09, 0.6], [0.14, -0.09, -0.6]].forEach(([sx, sy, rz]) => {
    const sp = cyl(0.025, 0.025, 0.2, 0x8a8a92, sx, sy, 0, 6); sp.rotation.z = rz; wheel.add(sp);
  });
  wheel.add(cyl(0.04, 0.04, 0.3, 0x8a8a92, 0, -0.1, -0.12));
  wheel.position.set(0, 1.18, 0.02); wheel.rotation.x = -0.6;
  g.add(wheel);
  [-0.18, 0.18].forEach((lx) => {
    driver.add(cyl(0.11, 0.09, 0.45, 0x2a2a32, lx, 0.62, 0.15, 8)); // leg
    driver.add(ell(0.12, 0.09, 0.2, 0x1a1a1e, lx, 0.42, 0.35)); // rounded boot
  });
  const head = sph(0.3, charDef.skin, 0, 1.55, -0.35); driver.add(head);
  // Eyes.
  driver.add(sph(0.05, 0x14141a, -0.11, 1.58, -0.08)); driver.add(sph(0.05, 0x14141a, 0.11, 1.58, -0.08));
  addTrait(driver, charDef);
  g.add(driver);
  // Ronde 4 hybrid: swap the procedural driver for the GLB model when this
  // slot has one loaded. Kart/wheels/steering stay procedural; the mixer is
  // returned so render.js can advance the seated-pose clip. Load failure
  // falls through to the procedural driver above — the race never breaks.
  if (hasGlbDriver(charDef.id)) {
    const glb = makeSeatedDriver(charDef.id);
    if (glb) { g.remove(driver); g.add(glb.group); return { group: g, wheels, driver: glb.group, wheel, mixer: glb.mixer }; }
  }
  return { group: g, wheels, driver, wheel };
}

function addTrait(driver, c) {
  const skin = c.skin;
  if (c.id === 'elf') {
    driver.add(ell(0.34, 0.3, 0.34, c.suit, 0, 1.78, -0.35)); // rounded hood
    driver.add(sph(0.12, c.suit, 0, 1.98, -0.5)); // hood tip droop
    const earL = cone(0.08, 0.34, skin, -0.34, 1.6, -0.35); earL.rotation.z = 1.1; driver.add(earL);
    const earR = cone(0.08, 0.34, skin, 0.34, 1.6, -0.35); earR.rotation.z = -1.1; driver.add(earR);
  } else if (c.id === 'demon') {
    const h1 = cone(0.09, 0.4, 0x7a0a0a, -0.18, 1.9, -0.35); h1.rotation.z = 0.4; driver.add(h1);
    const h2 = cone(0.09, 0.4, 0x7a0a0a, 0.18, 1.9, -0.35); h2.rotation.z = -0.4; driver.add(h2);
    // Bat wings: layered flattened ellipsoids, not flat boxes.
    [-1, 1].forEach((s) => {
      driver.add(ell(0.42, 0.3, 0.06, 0x8a1a1a, s * 0.5, 1.25, -0.55));
      driver.add(ell(0.3, 0.2, 0.05, 0x6a1212, s * 0.72, 1.05, -0.58));
    });
  } else if (c.id === 'alien') {
    driver.add(sph(0.34, skin, 0, 1.55, -0.35)); // big domed head
    const ant = cyl(0.02, 0.02, 0.4, 0x2a7a3a, 0, 1.95, -0.35); driver.add(ant);
    driver.add(sph(0.05, 0xffe9a8, 0, 2.16, -0.35));
  } else if (c.id === 'angel') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 20), mat(0xffe9a8));
    halo.position.set(0, 1.95, -0.35); halo.rotation.x = Math.PI / 2.4; driver.add(halo);
    // Feather wings: 3 overlapping flattened ellipsoids per side.
    [-1, 1].forEach((s) => {
      driver.add(ell(0.28, 0.55, 0.05, 0xffffff, s * 0.5, 1.3, -0.6));
      driver.add(ell(0.2, 0.42, 0.05, 0xf0ead8, s * 0.68, 1.1, -0.62));
      driver.add(ell(0.14, 0.3, 0.05, 0xffffff, s * 0.82, 0.92, -0.64));
    });
  } else if (c.id === 'ghost') {
    // Wisp tail: stacked shrinking spheres, no cone.
    driver.add(sph(0.26, 0xcfe8ff, 0, 0.5, -0.35));
    driver.add(sph(0.18, 0xcfe8ff, 0, 0.28, -0.35));
    driver.add(sph(0.1, 0xcfe8ff, 0, 0.12, -0.35));
  } else if (c.id === 'orc') {
    driver.add(ell(0.42, 0.22, 0.3, 0x5a5a5a, -0.4, 1.38, -0.35)); // pauldrons, rounded
    driver.add(ell(0.42, 0.22, 0.3, 0x5a5a5a, 0.4, 1.38, -0.35));
    driver.add(ell(0.2, 0.12, 0.1, 0xffffff, -0.1, 1.42, -0.08));
    driver.add(ell(0.2, 0.12, 0.1, 0xffffff, 0.1, 1.42, -0.08));
  } else if (c.id === 'wolf') {
    const earL = cone(0.1, 0.3, 0x4a4a52, -0.18, 1.85, -0.35); driver.add(earL);
    const earR = cone(0.1, 0.3, 0x4a4a52, 0.18, 1.85, -0.35); driver.add(earR);
    driver.add(ell(0.24, 0.16, 0.2, 0x6a6a72, 0, 1.48, -0.08)); // muzzle
    driver.add(ell(0.16, 0.14, 0.3, 0x4a4a52, 0, 0.35, -0.62)); // tail tip behind seat
  } else if (c.id === 'cyborg') {
    driver.add(ell(0.5, 0.16, 0.1, 0x8a8a92, 0, 1.62, -0.08)); // metal jaw plate
    driver.add(sph(0.06, 0xff3b30, 0.11, 1.58, -0.06)); // glowing eye
    driver.add(cyl(0.05, 0.05, 0.3, 0x8a8a92, -0.32, 1.05, -0.5, 6)); // arm piston
    driver.add(cyl(0.05, 0.05, 0.3, 0x8a8a92, 0.32, 1.05, -0.5, 6));
  } else if (c.id === 'goblin') {
    const earL = cone(0.07, 0.4, c.skin, -0.36, 1.6, -0.35); earL.rotation.z = 1.2; driver.add(earL);
    const earR = cone(0.07, 0.4, c.skin, 0.36, 1.6, -0.35); earR.rotation.z = -1.2; driver.add(earR);
    driver.add(ell(0.3, 0.1, 0.1, 0x2a2a32, 0, 1.5, -0.06)); // nose bridge + goggles strap
  } else if (c.id === 'dragonkin') {
    const snout = ell(0.26, 0.16, 0.24, 0xc81a1a, 0, 1.48, -0.06); driver.add(snout);
    [-1, 1].forEach((s) => {
      driver.add(ell(0.34, 0.26, 0.05, 0xa83a1a, s * 0.45, 1.3, -0.55));
      driver.add(ell(0.22, 0.18, 0.05, 0x8a2a12, s * 0.62, 1.12, -0.58));
    });
  } else if (c.id === 'golem') {
    driver.add(ell(0.42, 0.2, 0.3, 0x4a6a8a, 0, 1.42, -0.35)); // stone shoulder plates
    driver.add(ell(0.4, 0.16, 0.26, 0x3a5a7a, 0, 1.32, -0.35));
    driver.add(sph(0.09, 0x7ae8ff, 0, 1.2, -0.14)); // crystal core
  } else if (c.id === 'human') {
    const cap = sph(0.31, 0x8a2a1a, 0, 1.66, -0.35); cap.scale.set(1, 0.6, 1); driver.add(cap);
    driver.add(ell(0.62, 0.06, 0.34, 0x8a2a1a, 0, 1.68, -0.05)); // cap brim, rounded
  }
}

// Road ribbon + kerbs + centre dashes from arc samples. The road follows the
// track elevation + banking (poseAt y/bank): outer edge higher in corners,
// crests and dips along the lap; skirts drop from the road edge to the ground
// so an elevated road reads as an embankment, never a floating ribbon.
export function buildTrackMesh(arc, track) {
  const group = new THREE.Group();
  const N = arc.samples.length;
  const roadGeo = new THREE.BufferGeometry();
  const verts = [], uvs = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = (i % N) / N * arc.length;
    const pl = arc.poseAt(s, -7), pr = arc.poseAt(s, 7);
    verts.push(pl.x, pl.y + 0.02, pl.z, pr.x, pr.y + 0.02, pr.z);
    uvs.push(0, i / 24, 1, i / 24);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(idx); roadGeo.computeVertexNormals();
  const road = new THREE.Mesh(roadGeo, mat(track.road));
  road.receiveShadow = true; group.add(road);
  // Embankment skirts: vertical strips from each road edge down 2.0 m below
  // the road (v3b: the old absolute -0.05 bottom left a see-through undercut
  // in the dips once the terrain dips below the road — terrainHeightAt dips
  // up to 1.65 m at max bank, so the skirt must reach past it).
  [-7.3, 7.3].forEach((lat) => {
    const sg = new THREE.BufferGeometry();
    const sv = [], si = [];
    for (let i = 0; i <= N; i++) {
      const s = (i % N) / N * arc.length;
      const p = arc.poseAt(s, lat);
      sv.push(p.x, p.y, p.z, p.x, p.y - 2.0, p.z);
      if (i < N) { const a = i * 2; si.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
    sg.setIndex(si); sg.computeVertexNormals();
    group.add(new THREE.Mesh(sg, mat(shade(track.ground, 0.75))));
  });
  // Kerbs: ONE continuous rounded dome ribbon per edge (v3c: the old 2.6 m
  // plates every ~5 m read as loose slabs sitting on the grass). Dome profile
  // (5 pts across lat 7.0-7.9, smooth normals) + vertex colours alternate
  // red/white every 2.5 m along the lap — a kerb line, never plates.
  const kerbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const kerbProf = [[0, 0.03], [0.22, 0.14], [0.45, 0.18], [0.68, 0.14], [0.9, 0.03]];
  [-1, 1].forEach((side) => {
    const step = 3, segs = Math.floor(N / step), pos = [], col = [], idx = [];
    const cA = new THREE.Color(track.kerbA), cB = new THREE.Color(track.kerbB);
    for (let k = 0; k <= segs; k++) {
      const s = ((k * step) % N) / N * arc.length;
      const c = Math.floor(s / 2.5) % 2 === 0 ? cA : cB;
      kerbProf.forEach(([off, h]) => {
        const p = arc.poseAt(s, side * (7 + off));
        pos.push(p.x, p.y + h, p.z); col.push(c.r, c.g, c.b);
      });
    }
    for (let k = 0; k < segs; k++) for (let j = 0; j < 4; j++) {
      const a = k * 5 + j, b = a + 5; idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    kg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    kg.setIndex(idx); kg.computeVertexNormals();
    group.add(new THREE.Mesh(kg, kerbMat));
  });
  // Finish line: ONE checkered canvas plane painted on the asphalt (v3c: the
  // old 28 flat boxes were 28 little slabs). Plane geometry rotated flat.
  const fin = arc.poseAt(0, 0);
  const fcv = document.createElement('canvas'); fcv.width = 224; fcv.height = 32;
  const fx = fcv.getContext('2d');
  for (let r = 0; r < 2; r++) for (let c = 0; c < 14; c++) { fx.fillStyle = (r + c) % 2 ? '#ffffff' : '#14141a'; fx.fillRect(c * 16, r * 16, 16, 16); }
  const finGeo = new THREE.PlaneGeometry(14, 2); finGeo.rotateX(-Math.PI / 2); finGeo.rotateY(fin.heading);
  const finMesh = new THREE.Mesh(finGeo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fcv) }));
  finMesh.position.set(fin.x, fin.y + 0.06, fin.z); group.add(finMesh);
  // Grand stone finish arch, fully rounded (v3c: the v3 pillars + lintel +
  // banner were stacked slabs). Turned-stone pillars with ball caps, a
  // half-torus arch ring, and a checkered cord following the curve below it.
  const arch = new THREE.Group();
  [-8.5, 8.5].forEach((px) => {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 5, 16), mat(0x9a8a72));
    pil.position.set(px, 2.5, 0); pil.castShadow = true; arch.add(pil);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 10), mat(0x8a7a62));
    cap.position.set(px, 5.1, 0); arch.add(cap);
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.95, 12, 32, Math.PI), mat(0x8a7a62));
  ring.position.set(0, 0.9, 0); ring.castShadow = true; arch.add(ring);
  const ccv = document.createElement('canvas'); ccv.width = 256; ccv.height = 16;
  const cx = ccv.getContext('2d');
  for (let i = 0; i < 16; i++) { cx.fillStyle = i % 2 ? '#ffffff' : '#14141a'; cx.fillRect(i * 16, 0, 16, 16); }
  const ctex = new THREE.CanvasTexture(ccv); ctex.wrapS = THREE.RepeatWrapping; ctex.repeat.set(3, 1);
  const band = new THREE.Mesh(new THREE.TorusGeometry(7.15, 0.45, 8, 32, Math.PI),
    new THREE.MeshBasicMaterial({ map: ctex }));
  band.position.set(0, 0.9, 0); arch.add(band);
  const flagGeo = new THREE.ConeGeometry(0.5, 1.4, 8);
  const f1 = new THREE.Mesh(flagGeo, mat(0x14141a)); f1.position.set(-8.5, 6.6, 0); arch.add(f1);
  const f2 = new THREE.Mesh(flagGeo, mat(0xffffff)); f2.position.set(8.5, 6.6, 0); arch.add(f2);
  arch.position.set(fin.x, fin.y, fin.z); arch.rotation.y = fin.heading;
  group.add(arch);
  return group;
}

// Aether Fruit: glowing purple-pink berry with leaf + stem.
export function buildFruitMesh() {
  const g = new THREE.Group();
  const berry = sph(0.55, 0xb83bd8, 0, 0.9, 0, { emissive: 0x7a1a9a });
  g.add(berry);
  g.add(sph(0.2, 0xff7ad8, -0.2, 1.15, 0.2));
  g.add(cyl(0.05, 0.05, 0.4, 0x2f7a3a, 0, 1.6, 0));
  const leaf = ell(0.28, 0.05, 0.16, 0x3a8a44, 0.25, 1.6, 0); leaf.rotation.z = 0.4; g.add(leaf); // rounded leaf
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
// Star-Missile projectile (v3): white body + red bands, gold nose, 4 swept fins,
// bright two-stage flame. Reads as a rocket at a glance, not an orange blob.
export function buildMissileMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.2, 12), mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.35 })); body.rotation.x = Math.PI / 2; body.castShadow = true; g.add(body); // Ronde 4 fix F4: emissive putih 0.35 — bodi putih harus tetap putih di bawah ACES (tanpa ini peak p99 bodi hanya ~205 vs v3d 252)
  [-0.35, 0.35].forEach((z) => {
    const band = torus(0.25, 0.05, 0xd02020, 0, 0, z); band.rotation.x = 0; g.add(band);
  });
  const tip = cone(0.24, 0.55, 0xffd23b, 0, 0, 0.85); tip.rotation.x = Math.PI / 2; g.add(tip);
  g.add(sph(0.09, 0xfff2a8, 0, 0, 1.18));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 4), mat(0xd02020));
    fin.scale.set(1, 1, 0.35); fin.castShadow = true;
    fin.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, -0.45);
    fin.rotation.z = a - Math.PI / 2; g.add(fin);
  }
  const flame = cone(0.3, 1.0, 0xff8a2a, 0, 0, -1.0); flame.rotation.x = -Math.PI / 2; g.add(flame);
  const core = cone(0.16, 0.7, 0x3fb8ff, 0, 0, -0.95); core.rotation.x = -Math.PI / 2; g.add(core);
  return g;
}
