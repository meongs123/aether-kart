// 12-charLoader.js — hybrid character models: async GLB loading, seated
// driver instances (kart) and standing figure instances (showroom / podium).
// Visual-only: every slot falls back to the procedural driver in
// 3-kartBuilder.js when its model is missing or fails to load, so a bad
// asset can never break the race. Loading finishes BEFORE any shot is
// staged (main.js awaits loadCharacterModels), so capture stays deterministic.
// Sources: KayKit Adventurers + Skeletons (CC0, LICENSE-*.txt in
// assets/characters/), Quaternius Animated Alien (pack License.txt says CC0
// 1.0; the Quaternius site licence page now shows QAL v1.0 instead — user
// accepted that ambiguity 2026-12-03 16:29 WIB, see README).
// GLBs are stripped by tools/strip-glb.mjs: only Sit/Idle/Cheer/Death clips
// kept, hand-held weapons removed, vertex attributes quantized (<500 KB each).
export const CHARACTER_MODELS = {
  // scale/y/z are kart-local (driver group sits inside the kart group, which
  // is itself scaled 1.25): y puts the seated hips on the seat pan, z puts
  // the head just forward of the seat back (measured from the seated pose:
  // KayKit hips (0, .48, -.40), head (0, 1.31, -.46); alien hips .57, head
  // 1.81, dome top ~3.15). Characters face +Z, the kart's forward.
  human: { file: 'knight.glb', sit: 'Sit_Chair_Idle', idle: 'Idle', cheer: 'Cheer', scale: 1.0, y: 0.30, z: 0.0 },
  orc: { file: 'barbarian.glb', sit: 'Sit_Chair_Idle', idle: 'Idle', cheer: 'Cheer', scale: 1.0, y: 0.30, z: 0.0 },
  elf: { file: 'mage.glb', sit: 'Sit_Chair_Idle', idle: 'Idle', cheer: 'Cheer', scale: 1.0, y: 0.30, z: 0.0 },
  goblin: { file: 'rogue_hooded.glb', sit: 'Sit_Chair_Idle', idle: 'Idle', cheer: 'Cheer', scale: 1.0, y: 0.30, z: 0.0 },
  // Alien: FBX -> GLB via FBX2glTF 0.9.7 (alien1 file, 6 materials incl. the
  // glass dome). The dome ships opaque in the FBX, so it is made transparent
  // here; the dark-teal body is brightened x2.2 so it reads at race distance.
  // Alien_Sitting is a one-shot sit-down (1.08 s), clamped at its final frame.
  alien: { file: 'alien.glb', sit: 'Alien_Sitting', idle: 'Alien_Idle', cheer: null, scale: 0.50, y: 0.35, z: -0.35, glass: true, brighten: 2.2, sitOnce: true },
};

let loaded = null; // charId -> GLTF result (template; never added to a scene)

export function hasGlbDriver(id) { return !!(loaded && loaded[id]); }

export function loadCharacterModels() {
  if (loaded) return Promise.resolve(loaded);
  const loader = new THREE.GLTFLoader();
  const jobs = Object.entries(CHARACTER_MODELS).map(([id, spec]) => new Promise((resolve) => {
    loader.load('./assets/characters/' + spec.file, (g) => resolve([id, g]),
      undefined, () => resolve([id, null])); // failure -> procedural fallback
  }));
  return Promise.all(jobs).then((pairs) => {
    loaded = {};
    pairs.forEach(([id, g]) => {
      if (!g) return;
      const spec = CHARACTER_MODELS[id];
      g.scene.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        if (spec.glass && o.material.name === 'Glass') {
          o.material.transparent = true; o.material.opacity = 0.28; o.material.depthWrite = false;
        }
        if (spec.brighten && o.material.name === 'Main') o.material.color.multiplyScalar(spec.brighten);
        o.castShadow = true;
      });
      loaded[id] = g;
    });
    return loaded;
  });
}

function findClip(g, name) {
  if (!name) return null;
  return g.animations.find((a) => a.name === name || a.name.endsWith('|' + name)) || null;
}

// Clone the template with SkeletonUtils (keeps skinning bound) and bake the
// clip to its end pose, so the first rendered frame is already seated/standing.
function makeInstance(id, clipName) {
  const tpl = loaded[id];
  if (!tpl) return null;
  const spec = CHARACTER_MODELS[id];
  const clone = THREE.SkeletonUtils.clone(tpl.scene);
  const clip = findClip(tpl, clipName);
  let mixer = null;
  if (clip) {
    mixer = new THREE.AnimationMixer(clone);
    const act = mixer.clipAction(clip);
    if (spec.sitOnce && clipName === spec.sit) { act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; }
    act.play();
    // Bake pose: Sit/Idle bake at the clip END (seated/standing rest pose).
    // Cheer bakes at 47% of its 1.67 s clip — the arms-up PEAK (at the end
    // the arms have already come back down, so the podium winner read as
    // idle, not cheering; Ronde 4 fix F1).
    mixer.update(clipName === 'Cheer' ? clip.duration * 0.47 : clip.duration);
  }
  const group = new THREE.Group();
  group.add(clone);
  group.scale.setScalar(spec.scale);
  group.position.set(0, spec.y, spec.z);
  return { group, mixer };
}

// Seated driver for a kart (kart-local coords; caller adds it to the kart group).
export function makeSeatedDriver(id) {
  return makeInstance(id, CHARACTER_MODELS[id].sit);
}

// Standing figure for the showroom / podium (feet on the ground, y/z reset
// by the caller; clip defaults to the idle loop, or 'Cheer' for a winner).
export function makeStandingFigure(id, clipName) {
  const inst = makeInstance(id, clipName || CHARACTER_MODELS[id].idle);
  if (inst) inst.group.position.set(0, 0, 0);
  return inst;
}
