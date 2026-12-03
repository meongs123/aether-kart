// strip-glb.mjs — strip a KayKit / FBX2glTF character GLB down to the animations
// and nodes a kart driver needs, and rebuild a compact GLB.
// Usage: node strip-glb.mjs <in.glb|in.gltf> <out.glb> <keepAnimsCsv> [dropNodeRegex]
// - keeps only animations whose name (after any '|' prefix) is in keepAnimsCsv
// - drops nodes whose name matches dropNodeRegex (hand-held weapons etc.)
// - prunes orphan accessors / bufferViews / meshes, rebuilds BIN compactly
// - no dependencies: pure Node (GLB = JSON chunk + BIN chunk).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const COMP_SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const accBytes = (a) => (a.count || 0) * (COMP_SIZE[a.componentType] || 0) * (NCOMP[a.type] || 0);

function loadGltf(path) {
  const buf = readFileSync(path);
  if (path.endsWith('.gltf')) {
    const json = JSON.parse(buf.toString('utf8'));
    // FBX2glTF emits one external buffer (data: URI or file). Resolve it.
    let bin = null;
    for (const b of json.buffers || []) {
      if (b.uri && b.uri.startsWith('data:')) {
        bin = Buffer.from(b.uri.split(',')[1], 'base64');
      } else if (b.uri) {
        bin = readFileSync(new URL(b.uri, pathToFileURL(path)));
      }
    }
    return { json, bin: bin || Buffer.alloc(0) };
  }
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546c67) throw new Error('not a GLB: ' + path);
  const jlen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jlen).toString('utf8'));
  let off = 20 + jlen;
  let bin = Buffer.alloc(0);
  if (off < buf.length) {
    const blen = buf.readUInt32LE(off);
    bin = buf.subarray(off + 8, off + 8 + blen);
  }
  return { json, bin };
}
function awaitImportFs() { return { readFileSync }; }

// Quantize bulky float vertex attributes to compact normalized integers.
// NORMAL float32 VEC3 -> BYTE normalized (3 B/vert), TEXCOORD_0 float32 VEC2 ->
// USHORT normalized (4 B/vert), WEIGHTS_0 float32 VEC4 -> UBYTE normalized
// (4 B/vert). Saves ~135 KB/character; three r128 GLTFLoader handles the
// normalized integer attributes correctly. Returns map: accessorIdx -> Buffer.
function quantizeAttributes(json, bin, meshes) {
  const out = new Map(); // accessor index -> { bytes, componentType, normalized, min, max }
  const readF32 = (acc) => {
    const bv = json.bufferViews[acc.bufferView];
    const off = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const n = NCOMP[acc.type];
    const arr = new Float32Array(acc.count * n);
    for (let i = 0; i < acc.count * n; i++) arr[i] = bin.readFloatLE(off + i * 4);
    return arr;
  };
  for (const m of meshes) for (const p of m.primitives) {
    const q = (attr, comp, norm, conv, min, max) => {
      const ai = p.attributes[attr];
      if (ai === undefined) return;
      const acc = json.accessors[ai];
      if (acc.componentType !== 5126 || acc.sparse) return; // only plain float32
      const src = readF32(acc);
      const n = NCOMP[acc.type];
      const bytes = Buffer.alloc(acc.count * n * (comp === 5120 || comp === 5121 ? 1 : 2));
      for (let i = 0; i < src.length; i++) bytes[comp === 5120 ? 'writeInt8' : comp === 5121 ? 'writeUInt8' : 'writeUInt16LE'](conv(src[i]), i * (comp === 5120 || comp === 5121 ? 1 : 2));
      out.set(ai, { bytes, componentType: comp, normalized: norm, min, max });
    };
    q('NORMAL', 5120, true, (v) => Math.max(-127, Math.min(127, Math.round(v * 127))), [-1, -1, -1], [1, 1, 1]);
    q('TEXCOORD_0', 5123, true, (v) => Math.max(0, Math.min(65535, Math.round(v * 65535))), [0, 0], [1, 1]);
    q('WEIGHTS_0', 5121, true, (v) => Math.max(0, Math.min(255, Math.round(v * 255))), [0, 0, 0, 0], [1, 1, 1, 1]);
  }
  return out;
}

function main() {
  const [inPath, outPath, keepCsv, dropRe] = process.argv.slice(2);
  if (!inPath || !outPath || !keepCsv) {
    console.error('usage: node strip-glb.mjs <in.glb|in.gltf> <out.glb> <keepAnimsCsv> [dropNodeRegex]');
    process.exit(2);
  }
  const keepAnims = new Set(keepCsv.split(',').map((s) => s.trim()));
  const dropPat = dropRe ? new RegExp(dropRe, 'i') : null;
  const { json, bin } = loadGltf(inPath);
  const origSize = readFileSync(inPath).length;

  // --- 1. drop weapon nodes -------------------------------------------------
  const dropNode = new Set();
  (json.nodes || []).forEach((n, i) => {
    if (dropPat && dropPat.test(n.name || '')) dropNode.add(i);
  });
  const nodeRemap = new Map();
  (json.nodes || []).forEach((n, i) => { if (!dropNode.has(i)) nodeRemap.set(i, nodeRemap.size); });
  const nodes = (json.nodes || []).filter((_, i) => !dropNode.has(i)).map((n) => {
    const c = { ...n };
    if (c.children) c.children = c.children.filter((ch) => !dropNode.has(ch)).map((ch) => nodeRemap.get(ch));
    if (c.skin !== undefined) c.skin = c.skin; // skins are not reindexed (none dropped)
    return c;
  });
  // skins: joints reference node indices -> remap
  const skins = (json.skins || []).map((s) => ({ ...s, joints: s.joints.map((j) => nodeRemap.get(j)) }));

  // --- 2. keep meshes referenced by kept nodes ------------------------------
  const keepMesh = new Set();
  nodes.forEach((n) => { if (n.mesh !== undefined) keepMesh.add(n.mesh); });
  const meshRemap = new Map();
  (json.meshes || []).forEach((m, i) => { if (keepMesh.has(i)) meshRemap.set(i, meshRemap.size); });
  const meshes = (json.meshes || []).filter((_, i) => keepMesh.has(i));
  nodes.forEach((n) => { if (n.mesh !== undefined) n.mesh = meshRemap.get(n.mesh); });

  // --- 3. keep animations ----------------------------------------------------
  const animName = (a) => (a.name || '').split('|').pop();
  const animations = (json.animations || [])
    .filter((a) => keepAnims.has(animName(a)))
    .map((a) => ({
      ...a,
      channels: a.channels.filter((ch) => !dropNode.has(ch.target.node))
        .map((ch) => ({ ...ch, target: { ...ch.target, node: nodeRemap.get(ch.target.node) } })),
    }))
    .filter((a) => a.channels.length > 0);
  // samplers referenced by kept channels only
  animations.forEach((a) => {
    const used = new Set(a.channels.map((ch) => ch.sampler));
    a.samplers = a.samplers.filter((_, i) => used.has(i));
    const sRemap = new Map();
    [...used].sort((x, y) => x - y).forEach((old, ni) => sRemap.set(old, ni));
    a.channels.forEach((ch) => { ch.sampler = sRemap.get(ch.sampler); });
  });

  // --- 4. collect used accessors --------------------------------------------
  const usedAcc = new Set();
  meshes.forEach((m) => m.primitives.forEach((p) => {
    Object.values(p.attributes).forEach((ai) => usedAcc.add(ai));
    if (p.indices !== undefined) usedAcc.add(p.indices);
  }));
  skins.forEach((s) => usedAcc.add(s.inverseBindMatrices));
  animations.forEach((a) => a.samplers.forEach((s) => { usedAcc.add(s.input); usedAcc.add(s.output); }));
  const accRemap = new Map();
  [...usedAcc].sort((x, y) => x - y).forEach((old) => accRemap.set(old, accRemap.size));
  const accessors = [...usedAcc].sort((x, y) => x - y).map((old) => {
    const a = { ...json.accessors[old] };
    a.bufferView = json.accessors[old].bufferView;
    return a;
  });
  const remapAccIn = (o) => { if (o === undefined) return o; return accRemap.get(o); };
  meshes.forEach((m) => m.primitives.forEach((p) => {
    for (const k of Object.keys(p.attributes)) p.attributes[k] = remapAccIn(p.attributes[k]);
    if (p.indices !== undefined) p.indices = remapAccIn(p.indices);
  }));
  skins.forEach((s) => { s.inverseBindMatrices = remapAccIn(s.inverseBindMatrices); });
  animations.forEach((a) => a.samplers.forEach((s) => { s.input = remapAccIn(s.input); s.output = remapAccIn(s.output); }));

  // --- 4b. quantize bulky float vertex attributes (see quantizeAttributes) --
  const qmap = quantizeAttributes({ accessors, bufferViews: json.bufferViews }, bin, meshes);
  const extraBvData = new Map(); // new bufferView index -> Buffer
  for (const [ai, q] of qmap) {
    const nbvIdx = json.bufferViews.length + extraBvData.size;
    accessors[ai].bufferView = nbvIdx;
    accessors[ai].componentType = q.componentType;
    accessors[ai].normalized = q.normalized;
    accessors[ai].min = q.min;
    accessors[ai].max = q.max;
    extraBvData.set(nbvIdx, q.bytes);
  }
  const allBvs = json.bufferViews.concat([...extraBvData.entries()].map(([, b]) => ({ byteLength: b.length })));

  // --- 5. collect used bufferViews (accessors + images) ----------------------
  const usedBv = new Set();
  accessors.forEach((a) => { if (a.bufferView !== undefined) usedBv.add(a.bufferView); });
  (json.images || []).forEach((im) => { if (im.bufferView !== undefined) usedBv.add(im.bufferView); });
  const bvRemap = new Map();
  [...usedBv].sort((x, y) => x - y).forEach((old) => bvRemap.set(old, bvRemap.size));
  // rebuild BIN compactly, 4-byte aligned
  const chunks = [];
  let binLen = 0;
  const newBvs = [...usedBv].sort((x, y) => x - y).map((old) => {
    const bv = allBvs[old];
    const src = extraBvData.has(old) ? extraBvData.get(old)
      : bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    const pad = (4 - (binLen % 4)) % 4;
    if (pad) { chunks.push(Buffer.alloc(pad)); binLen += pad; }
    chunks.push(src);
    const nbv = { ...bv, buffer: 0, byteOffset: binLen, byteLength: src.length };
    delete nbv.byteStride; // keep stride only when present in original? preserve:
    if (bv.byteStride !== undefined) nbv.byteStride = bv.byteStride;
    binLen += src.length;
    return nbv;
  });
  accessors.forEach((a) => { if (a.bufferView !== undefined) a.bufferView = bvRemap.get(a.bufferView); });
  const images = (json.images || []).map((im) => {
    const c = { ...im };
    if (c.bufferView !== undefined) c.bufferView = bvRemap.get(c.bufferView);
    return c;
  });
  const newBin = Buffer.concat(chunks);

  // --- 6. assemble output JSON ----------------------------------------------
  const out = { ...json };
  out.nodes = nodes;
  out.skins = skins;
  out.meshes = meshes;
  out.animations = animations;
  out.accessors = accessors;
  out.bufferViews = newBvs;
  out.images = images;
  out.scenes = (json.scenes || []).map((s) => ({ ...s, nodes: (s.nodes || []).filter((n) => !dropNode.has(n)).map((n) => nodeRemap.get(n)) }));
  out.buffers = [{ byteLength: newBin.length }];
  const jsonStr = JSON.stringify(out);
  const jsonBuf = Buffer.from(jsonStr, 'utf8');
  const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
  const binPad = (4 - (newBin.length % 4)) % 4;
  const total = 12 + 8 + jsonBuf.length + jsonPad + 8 + newBin.length + binPad;
  const outBuf = Buffer.alloc(total);
  outBuf.writeUInt32LE(0x46546c67, 0);
  outBuf.writeUInt32LE(2, 4);
  outBuf.writeUInt32LE(total, 8);
  outBuf.writeUInt32LE(jsonBuf.length + jsonPad, 12);
  outBuf.writeUInt32LE(0x4e4f534a, 16);
  jsonBuf.copy(outBuf, 20);
  outBuf.fill(0x20, 20 + jsonBuf.length, 20 + jsonBuf.length + jsonPad);
  const binOff = 20 + jsonBuf.length + jsonPad;
  outBuf.writeUInt32LE(newBin.length + binPad, binOff);
  outBuf.writeUInt32LE(0x004e4942, binOff + 4);
  newBin.copy(outBuf, binOff + 8);

  writeFileSync(outPath, outBuf);
  // stats: tris from remapped accessors
  let tris2 = 0;
  meshes.forEach((m) => m.primitives.forEach((p) => {
    if (p.indices !== undefined) tris2 += (accessors[p.indices].count || 0) / 3;
    else if (p.attributes.POSITION !== undefined) tris2 += (accessors[p.attributes.POSITION].count || 0) / 3;
  }));
  console.log(`${outPath}: ${origSize} -> ${outBuf.length} B (${(100 * outBuf.length / origSize).toFixed(1)}%), ` +
    `anims ${json.animations?.length || 0}->${animations.length} [${animations.map(animName).join(', ')}], ` +
    `nodes ${json.nodes?.length || 0}->${nodes.length} (dropped ${dropNode.size}), ` +
    `meshes ${json.meshes?.length || 0}->${meshes.length}, tris ~${Math.round(tris2)}, accessors ${json.accessors?.length || 0}->${accessors.length}`);
}
main();
