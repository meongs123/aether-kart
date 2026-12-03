// 3b-environment.js — track environment (THREE r128, global THREE): textured ground,
// varied trees per track, ruins, stands, fences, layered clouds, sun.
// Visual-only; all randomness comes from the seeded rng passed in (deterministic).
function mat(color, opts) {
  return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9, metalness: 0.0 }, opts || {}));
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
// Seeded speckle canvas texture (deterministic): base colour + lighter/darker
// blotches + fine grain, so grass/rock/cloud-ground never reads as flat colour.
export function speckleTexture(rng, base, blotches, size) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = blotches[Math.floor(rng() * blotches.length)];
    x.globalAlpha = 0.22 + rng() * 0.35;
    const r = 1 + rng() * (size || 7);
    x.beginPath(); x.arc(rng() * 256, rng() * 256, r, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv);
  // v3b: repeat 16 (was 10) + stronger blotch alpha, so the speckle reads
  // at 1280 px instead of washing out to flat colour under Lambert + fog.
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(16, 16);
  return tex;
}
// Bark texture: vertical dark streaks on a brown base.
function barkTexture(rng) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#6a4a2a'; x.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 46; i++) {
    x.strokeStyle = rng() > 0.5 ? '#4a3018' : '#8a6a42';
    x.globalAlpha = 0.35 + rng() * 0.4; x.lineWidth = 1 + rng() * 2.5;
    const bx = rng() * 64;
    x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx + (rng() - 0.5) * 10, 128); x.stroke();
  }
  x.globalAlpha = 1;
  return new THREE.CanvasTexture(cv);
}

// Terrain height at (x,z): the road's banked surface height near the track,
// fading to flat ground 12-40 m away. The road has real elevation (dips to
// -2.5 m), so a FLAT ground disc would bury the road and the karts in every
// dip (v3 cover bug: the Esses sit at -2.25 m and the flat disc at -0.05 hid
// the whole shot). The terrain follows the road instead.
export function terrainHeightAt(arc, x, z) {
  const S = arc.samples, N = S.length;
  // Exact projection onto the track polyline: closest point on any segment.
  // v3b (QC v3 finding 1 — terrain buried 27-55% of every road): the old
  // nearest-SAMPLE lookup was wrong twice over. (1) (bi/S.length)*length
  // assumed uniform sample spacing; real spacing is non-uniform (max error
  // 26-47 m), so elevationAt(s) was up to ~1 m off. (2) Near max-bank
  // corners the road tilts 2.1 m across its 14 m width (bank 0.30 x 7 m),
  // but the nearest sample's bank/lateral did not match the query point —
  // the coarse 5.8 m ground grid then buried the LOW edge of the ribbon
  // (worst -1.33 m at Magma s=179). Exact projection gives the correct s,
  // lateral and bank for every query point, so the terrain follows the
  // banked road surface instead of a neighbouring sample's height.
  let best = 1e9, bestS = 0, bestLat = 0;
  for (let i = 0; i < N; i++) {
    const ax = S[i][0], az = S[i][1];
    const bx = S[(i + 1) % N][0], bz = S[(i + 1) % N][1];
    const abx = bx - ax, abz = bz - az;
    const len2 = abx * abx + abz * abz || 1;
    let t = ((x - ax) * abx + (z - az) * abz) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + abx * t, pz = az + abz * t;
    const dx = x - px, dz = z - pz;
    const d2 = dx * dx + dz * dz;
    if (d2 < best) {
      best = d2;
      bestS = arc.cum[i] + t * (arc.cum[i + 1] - arc.cum[i]);
      const il = 1 / Math.sqrt(len2);
      bestLat = dx * (-abz * il) + dz * (abx * il); // offset dot normal (-tz, tx)
    }
  }
  const d = Math.sqrt(best);
  if (d > 40) return 0;
  const pose = arc.poseAt(bestS, 0);
  const edge = pose.y + Math.max(-7, Math.min(7, bestLat)) * pose.bank;
  const w = d <= 12 ? 1 : (40 - d) / 28;
  // Dip the terrain below the road near the centreline (fading to 0 at 40 m):
  // the ground mesh is a coarse 5.8 m grid, so linear interpolation between
  // vertices can still poke above the ribbon. The base 0.6 m covers the
  // elevation slope; the bank term covers the tilt: in S-curves the bank
  // flips sign within one grid cell, so a vertex 6 m along-track can sit on
  // a plane tilted the opposite way — up to ~1.3 m above the low edge of the
  // ribbon (Magma s=179, worst case). maxBank over ±8 m of arc makes the dip
  // 0.6 m on straights and up to 1.65 m at max bank (0.30), which keeps the
  // asphalt clear everywhere; it reads as a berm/apron beside the road.
  let maxBank = 0;
  for (let ds = -8; ds <= 8; ds += 2) {
    const b = Math.abs(arc.poseAt(bestS + ds, 0).bank);
    if (b > maxBank) maxBank = b;
  }
  const dipBase = 0.6 + 7 * maxBank * 0.5;
  const dip = d <= 12 ? dipBase : dipBase * (40 - d) / 28;
  return edge * w - dip;
}

// Environment: ground, trees, ruins, windmill, stands, fences, clouds, sun.
export function buildEnvironment(scene, arc, track, rng) {
  const groundTex = speckleTexture(rng,
    '#' + track.ground.toString(16).padStart(6, '0'),
    track.id === 'magma' ? ['#2a1a16', '#5a3a28', '#ff6a1a', '#1a1210']
      : track.id === 'sky' ? ['#9fd0f0', '#ffffff', '#6aa8d8', '#e8f8ff']
      : ['#2c9113', '#46c12d', '#1b800f', '#70d23e'],
    track.id === 'magma' ? 5 : 7);
  // Rolling terrain (not a flat disc): a 560 m plane displaced by
  // terrainHeightAt, so the ground hugs the elevated/banked road and the
  // world reads as hills and valleys instead of a tabletop.
  const groundGeo = new THREE.PlaneGeometry(560, 560, 96, 96);
  groundGeo.rotateX(-Math.PI / 2);
  const gp = groundGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    gp.setY(i, terrainHeightAt(arc, gp.getX(i), gp.getZ(i)) - 0.05);
  }
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo,
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1.0, metalness: 0.0 }));
  ground.position.y = 0; ground.receiveShadow = true; scene.add(ground);
  const barkTex = barkTexture(rng);
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 1.0 });
  const leafTex = speckleTexture(rng, '#2f7a3a', ['#1f5a2a', '#4aa84f', '#6ab85a', '#2a6a32'], 6);
  // Trees: 3 variants per track — broadleaf + pine (Emerald), dead ember trees
  // (Magma), pale cloud-trees + crystal spires (Sky). Trunks use the bark
  // texture; canopies use the speckled leaf texture — never flat colour.
  const roadPts = [];
  for (let i = 0; i < arc.samples.length; i += 6) roadPts.push(arc.samples[i]);
  const clearOfRoad = (x, z) => roadPts.every(([rx, rz]) => (x - rx) * (x - rx) + (z - rz) * (z - rz) > 169);
  const trees = [];
  const leafCols = track.id === 'magma' ? [0x3a2a1a, 0x4a2a12, 0x2a1a10]
    : track.id === 'sky' ? [0xe8f4ff, 0xc8e4f8, 0xffffff] : [0x1f5a2a, 0x2f7a3a, 0x3a8a44, 0x4aa84f, 0x6ab85a];
  for (let i = 0; i < 70; i++) {
    let x = 0, z = 0, tries = 0;
    do { const a = rng() * Math.PI * 2, r = 30 + rng() * 170; x = Math.cos(a) * r; z = Math.sin(a) * r; tries++; } while (!clearOfRoad(x, z) && tries < 4);
    if (!clearOfRoad(x, z)) continue;
    const s = 0.75 + rng() * 0.75; // wider size range: no two trees share one silhouette
    const t = new THREE.Group();
    const variant = Math.floor(rng() * 3);
    if (track.id === 'magma') {
      // Dead ember tree: bare dark trunk + 2-3 angled branches + glowing ember orbs.
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.5, 4.2, 8), mat(0x2a1a10));
      trunk.position.y = 2.1; trunk.castShadow = true; t.add(trunk);
      for (let b = 0; b < 3; b++) {
        const br = cyl(0.06, 0.12, 1.8, 0x2a1a10, 0, 3.6 + b * 0.4, 0, 6);
        br.rotation.z = (b - 1) * 0.9; br.position.x = (b - 1) * 0.7; t.add(br);
      }
      t.add(sph(0.22, 0xff6a1a, 0.7, 4.4, 0.3, { emissive: 0xff5a1a }));
      t.add(sph(0.16, 0xffd23b, -0.6, 3.9, -0.2, { emissive: 0xff8a2a }));
    } else if (variant === 1) {
      // Pine: ONE smooth lathe silhouette (r4: the old 4 stacked cones had
      // visible tier seams). Curved profile, speckled leaf texture.
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 3.0, 8), barkMat);
      trunk.position.y = 1.5; trunk.castShadow = true; t.add(trunk);
      const greens = track.id === 'sky' ? [0xd8ecff, 0xc8e4f8, 0xe8f4ff, 0xffffff] : [0x1f5a2a, 0x2f7a3a, 0x3a8a44, 0x4aa84f];
      const prof = [[0.01, 0], [2.6, 0], [2.45, 0.9], [1.9, 1.9], [1.35, 2.9], [0.85, 3.9], [0.4, 4.9], [0.01, 5.6]]
        .map(([r, y]) => new THREE.Vector2(r, y));
      const pine = new THREE.Mesh(new THREE.LatheGeometry(prof, 12),
        new THREE.MeshStandardMaterial({ map: leafTex, color: greens[1], roughness: 0.95 }));
      pine.position.y = 1.8; pine.castShadow = true; t.add(pine);
    } else if (variant === 2) {
      // Spreading oak (v3c, new 3rd broadleaf variant): short thick trunk
      // splitting into 3 limbs + a wide flat canopy of small clustered
      // blobs + a base bush — a different silhouette from tall broadleaf
      // and pine, and the trunk is never bare.
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 2.2, 8), barkMat);
      trunk.position.y = 1.1; trunk.castShadow = true; t.add(trunk);
      [-0.9, 0, 0.9].forEach((a, k) => { const br = cyl(0.09, 0.16, 1.9, 0x6a4a2a, Math.sin(a) * 0.9, 2.8, Math.cos(a) * 0.4, 6); br.rotation.z = a * 0.55; br.rotation.x = (k - 1) * 0.25; t.add(br); });
      const og = [0x2f7a3a, 0x3a8a44, 0x4aa84f, 0x1f5a2a];
      for (let k = 0; k < 7; k++) { const an = (k / 7) * Math.PI * 2; t.add(ell(1.3 + rng() * 0.5, 0.7 + rng() * 0.3, 1.1 + rng() * 0.4, track.id === 'sky' ? leafCols[k % 3] : og[k % 4], Math.cos(an) * 1.6, 3.6 + rng() * 0.7, Math.sin(an) * 1.3, { map: leafTex })); }
      t.add(ell(1.8, 0.9, 1.5, track.id === 'sky' ? leafCols[0] : og[1], 0, 4.1, 0, { map: leafTex }));
      t.add(ell(1.0, 0.55, 0.8, track.id === 'sky' ? leafCols[1] : og[0], -1.2, 0.45, 0.5, { map: leafTex }));
    } else {
      // Broadleaf: bark trunk + flattened overlapping canopy ellipsoids
      // (v3b: 5 round spheres read as ball-on-cylinder from the chase cam —
      // 3 big squashed ellipsoids + 2 small ones, seeded jitter, read as a
      // layered canopy) + a squashed bush, colour-varied.
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.55, 3.4, 8), barkMat);
      trunk.position.y = 1.7; trunk.castShadow = true; t.add(trunk);
      // v3c: bare cylinder trunks read as poles — 2 limbs reach into the canopy.
      [-0.7, 0.7].forEach((a) => { const br = cyl(0.08, 0.14, 1.8, 0x6a4a2a, a * 0.8, 3.4, 0.2, 6); br.rotation.z = a * 0.6; t.add(br); });
      const g = [0x1f5a2a, 0x2f7a3a, 0x3a8a44, 0x4aa84f, 0x6ab85a];
      [[0, 4.2, 0, 2.5, 1.5, 2.2, 0], [1.3, 5.0, 0.5, 1.8, 1.2, 1.6, 1], [-1.2, 4.9, -0.5, 1.7, 1.15, 1.5, 2], [0.5, 5.9, -0.4, 1.4, 0.95, 1.3, 3], [-0.6, 3.5, 0.6, 1.3, 0.9, 1.2, 0]].forEach(([bx, by, bz, rx, ry, rz, gi]) => {
        const blob = ell(rx, ry, rz, track.id === 'sky' ? leafCols[gi % 3] : g[gi],
          bx + (rng() - 0.5) * 0.5, by, bz + (rng() - 0.5) * 0.5, { map: leafTex });
        blob.castShadow = true; t.add(blob);
      });
      t.add(ell(1.1, 0.6, 0.9, leafCols[1], 1.4, 0.5, 0.6, { map: leafTex }));
    }
    t.scale.setScalar(s); t.position.set(x, terrainHeightAt(arc, x, z), z);
    t.userData.tree = true; scene.add(t); trees.push(t);
  }
  scene.userData.trees = trees;
  // Stone ruins: broken pillars + lintels with ivy-green caps, on the terrain.
  for (let i = 0; i < 14; i++) {
    const s = (i / 14) * arc.length + 12;
    const pose = arc.poseAt(s, (i % 2 ? 13 : -13));
    const gy = terrainHeightAt(arc, pose.x, pose.z);
    const h = 3 + rng() * 4;
    // Stone ruins, fully rounded (v3c: the old box pillars + lintels were
    // stacked slabs): turned pillar + moss dome cap + a round fallen beam.
    const pil = cyl(0.55, 0.75, h, 0x9a8a72, pose.x, gy + h / 2, pose.z, 12); scene.add(pil);
    scene.add(ell(0.85, 0.35, 0.85, 0x2f7a3a, pose.x, gy + h + 0.15, pose.z));
    if (i % 2 === 0) { const l = cyl(0.35, 0.35, 3.4, 0x8a7a62, pose.x + 1.6, gy + h + 0.6, pose.z, 10); l.rotation.z = Math.PI / 2 + 0.12; scene.add(l); }
    const fb = ell(0.9, 0.55, 0.7, 0x9a8a72, pose.x + 2.2, gy + 0.45, pose.z + 1.4); fb.rotation.y = rng() * 1.2; scene.add(fb);
  }
  // Windmill landmark (Emerald) / chimneys (Magma) / spires (Sky).
  const lm = arc.poseAt(arc.length * 0.3, 26);
  const lmY = terrainHeightAt(arc, lm.x, lm.z);
  if (track.id === 'emerald') {
    const wm = new THREE.Group();
    wm.add(cyl(2.2, 3.2, 12, 0xd8c8a8, 0, 6, 0));
    wm.add(cone(3.0, 3.5, 0x8a4a2a, 0, 13.5, 0));
    const blades = new THREE.Group();
    for (let b = 0; b < 4; b++) {
      const bl = ell(0.32, 3.2, 0.09, 0xf5f2e8, 0, 3.2, 0); // rounded blade, not a slab
      const holder = new THREE.Group(); holder.rotation.z = (b * Math.PI) / 2; holder.add(bl); blades.add(holder);
    }
    blades.position.set(0, 10, 2.6); wm.add(blades); wm.userData.blades = blades;
    wm.position.set(lm.x, lmY, lm.z); scene.add(wm); scene.userData.windmill = wm;
  } else if (track.id === 'magma') {
    for (let k = 0; k < 3; k++) {
      scene.add(cyl(1.6, 2.2, 14 + k * 3, 0x5a3a3a, lm.x + k * 7 - 7, lmY + 7 + k * 1.5, lm.z));
      scene.add(sph(1.8, 0xff6a1a, lm.x + k * 7 - 7, lmY + 15 + k * 3, lm.z, { emissive: 0xff5a1a }));
    }
  } else {
    for (let k = 0; k < 4; k++) {
      const sp = cone(2.2, 16 + k * 2, 0xffd23b, lm.x + k * 6 - 9, lmY + 8 + k, lm.z);
      scene.add(sp);
    }
  }
  // Grandstands: stepped benches + crowd dots + flags.
  for (let i = 0; i < 6; i++) {
    const s = (i / 6) * arc.length + 30;
    const pose = arc.poseAt(s, 16);
    const st = new THREE.Group();
    // Grandstands: rounded terrace benches (v3c: the old stacked box slabs).
    // Flattened cylinders along X: round profile, flat ends; scale.x flattens
    // the LOCAL X axis, which the z-rotation maps to world vertical.
    for (let r = 0; r < 3; r++) {
      const bn = cyl(1.1, 1.1, 14, [0x8a3a3a, 0x3a5a8a, 0xd8c8a8][r], 0, 0.55 + r * 1.1, -r * 2.2, 14);
      bn.rotation.z = Math.PI / 2; bn.scale.x = 0.5; st.add(bn);
    }
    for (let cix = 0; cix < 10; cix++) st.add(sph(0.32, [0xff5a3b, 0x3fb8ff, 0xffd23b, 0x7ae83b][(i + cix) % 4], -6 + cix * 1.35, 2.0 + (cix % 3) * 1.1, -0.5));
    st.position.set(pose.x, terrainHeightAt(arc, pose.x, pose.z), pose.z); st.rotation.y = pose.heading; scene.add(st);
  }
  // Wooden fences + bushes + flowers hugging the road, so the frame is never empty.
  for (let i = 0; i < arc.samples.length; i += 8) {
    const s = (i / arc.samples.length) * arc.length;
    const pose = arc.poseAt(s, 0);
    [-10.5, 10.5].forEach((lat) => {
      const p = arc.poseAt(s, lat);
      const py = terrainHeightAt(arc, p.x, p.z);
      scene.add(cyl(0.13, 0.16, 1.1, 0x7a5a34, p.x, py + 0.55, p.z, 8)); // round post
      scene.add(sph(0.15, 0x8a6a42, p.x, py + 1.12, p.z)); // ball top, no flat cap
    });
    if (i % 16 === 0) {
      // Roadside bush: 3 squashed overlapping ellipsoids (v3b: round spheres
      // read as balls on the grass — flattened reads as a shrub).
      const bush = new THREE.Group();
      bush.add(ell(1.0, 0.55, 0.8, 0x2f7a3a, 0, 0.5, 0));
      bush.add(ell(0.7, 0.45, 0.55, 0x3a8a44, 0.6, 0.7, 0.2));
      bush.add(ell(0.6, 0.4, 0.5, 0x2a6a32, -0.55, 0.65, -0.2));
      const bp = arc.poseAt(s, (i % 32 === 0 ? 12.5 : -12.5));
      bush.position.set(bp.x, terrainHeightAt(arc, bp.x, bp.z), bp.z); scene.add(bush);
      // Flower tuft: 3 small bright blooms on green stems.
      [0xff5a8a, 0xffd23b, 0xffffff].forEach((fc, fi) => {
        const fp = arc.poseAt(s + 2 + fi, (i % 32 === 0 ? -11 : 11));
        const fy = terrainHeightAt(arc, fp.x, fp.z);
        scene.add(cyl(0.04, 0.04, 0.5, 0x2f7a3a, fp.x, fy + 0.25, fp.z));
        scene.add(sph(0.16, fc, fp.x, fy + 0.55, fp.z));
      });
    }
    if (i % 24 === 0) {
      // Grass tuft cluster (v3b): 5 small flattened green ellipsoids hugging
      // the road edge, so the near-road ground reads as textured grass
      // instead of flat speckle at 1280 px.
      const gp0 = arc.poseAt(s, (i % 48 === 0 ? 11.5 : -11.5));
      const gy = terrainHeightAt(arc, gp0.x, gp0.z);
      for (let k = 0; k < 5; k++) {
        const ox = (rng() - 0.5) * 2.2, oz = (rng() - 0.5) * 1.4;
        scene.add(ell(0.3 + rng() * 0.2, 0.22 + rng() * 0.12, 0.3 + rng() * 0.2,
          [0x2f7a3a, 0x3a8a44, 0x4aa84f][k % 3], gp0.x + ox, gy + 0.2, gp0.z + oz));
      }
    }
  }
  // Clouds: layered puffs with a warm golden-hour belly (v3c: the old
  // cool-grey belly + pure-white puffs read as flat noon clouds) + long
  // thin streak clouds low on the horizon — layered, never plain blobs.
  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const cl = new THREE.Group();
    cl.add(ell(4, 2.2, 2.6, 0xfff0d0, 0, 0, 0, { transparent: true, opacity: 0.9 }));
    cl.add(ell(3, 1.8, 2.2, 0xfff0d0, 4, 0.5, 0, { transparent: true, opacity: 0.9 }));
    cl.add(ell(2.6, 1.6, 2, 0xfff0d0, -4, 0.4, 0.5, { transparent: true, opacity: 0.9 }));
    cl.add(ell(4.4, 1.2, 2.4, 0xe8b088, 0, -1.1, 0, { transparent: true, opacity: 0.55 })); // warm belly
    cl.position.set((rng() - 0.5) * 320, 42 + rng() * 18, (rng() - 0.5) * 320);
    scene.add(cl); clouds.push(cl);
  }
  // 3 big low clouds near the home straight, so the cover sky is never empty.
  for (let i = 0; i < 3; i++) {
    const cl = new THREE.Group();
    cl.add(ell(7, 3, 3.4, 0xfff0d0, 0, 0, 0, { transparent: true, opacity: 0.92 }));
    cl.add(ell(5.2, 2.4, 2.8, 0xfff0d0, 6.5, 0.8, 1, { transparent: true, opacity: 0.92 }));
    cl.add(ell(4.4, 2, 2.4, 0xfff0d0, -6.5, 0.6, -0.5, { transparent: true, opacity: 0.92 }));
    cl.add(ell(7.5, 1.6, 3.2, 0xe8b088, 0, -1.6, 0, { transparent: true, opacity: 0.5 }));
    const a = rng() * Math.PI * 2;
    cl.position.set(Math.cos(a) * 90, 32 + rng() * 6, Math.sin(a) * 90);
    scene.add(cl); clouds.push(cl);
  }
  // Golden-hour streak clouds: long thin warm bands low on the horizon.
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Group();
    st.add(ell(14 + rng() * 8, 0.9, 2.2, 0xffc890, 0, 0, 0, { transparent: true, opacity: 0.65 }));
    st.add(ell(9 + rng() * 5, 0.7, 1.8, 0xffe0b0, 3, 0.5, 0, { transparent: true, opacity: 0.6 }));
    const a = rng() * Math.PI * 2;
    st.position.set(Math.cos(a) * 150, 20 + rng() * 8, Math.sin(a) * 150);
    st.rotation.y = rng() * Math.PI; scene.add(st); clouds.push(st);
  }
  scene.userData.clouds = clouds;
  // Sun: bright disc + directional light with shadows.
  const sun = sph(6, 0xffe9a8, 120, 70, -140, { emissive: 0xffd23b });
  scene.add(sun);
  const light = new THREE.DirectionalLight(0xfff2d8, 1.0);
  light.position.set(90, 120, 40); light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.camera.left = -120; light.shadow.camera.right = 120;
  light.shadow.camera.top = 120; light.shadow.camera.bottom = -120;
  scene.add(light);
  scene.add(new THREE.AmbientLight(0xbfd8ff, 0.45));
  scene.add(new THREE.HemisphereLight(0xffd9a0, 0x3ccc22, 0.45)); // warm golden-hour sky bounce (ground = Emerald grass, Ronde 4 fix F2)
}
