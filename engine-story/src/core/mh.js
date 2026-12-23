// Story 3D cast v3: real human bodies from MakeHuman's CC0 base mesh (built by tools/mh_build.py into cast/*.json/.bin).
// One skinned mesh per person (body + teeth + tongue + lashes + clothes from the tights helper) on MakeHuman's 163-bone
// skeleton, 28 real facial expression shapes (morph targets), MakeHuman's eyes. Hair is sculpted to the scalp.
//   await loadCast({ maya: 'cast/maya' })            (main.js does this from shots.js `export const CAST`)
//   const h = new Person(CAST_DATA.maya, { skin, shirt, pants, shoes, hair, hairStyle, sleeves, cap, iris })
//   h.group · h.pose(q) · h.walk(ph, amt, q) · h.sit(q) · h.withFace(q, name, k) · h.life(t) · h.palmWorld('R') · h.bone(name)
// Pose keys (degrees, character space; L = the person's left = +x):
//   spine [x,y,z] (pitch fwd +, yaw, roll) · neck/head [x,y,z] · shL/shR [fwd, twist, out] (out 0 = arm hanging)
//   elL/elR (bend) · wrL/wrR [flex, twist, side] · handL/handR gesture name · hipL/hipR [fwd, twist, out] · knL/knR
//   face: mouth, smile, sad, pucker, brow, inner, frown, asym, squint, lid (-0.4 … 1), sneer, look [yaw, pitch]
import * as THREE from 'three';

export const CAST_DATA = {};
export async function loadCast(map) {
  await Promise.all(Object.entries(map).map(async ([k, url]) => {
    const [meta, bin] = await Promise.all([fetch(url + '.json').then((r) => r.json()), fetch(url + '.bin').then((r) => r.arrayBuffer())]);
    const A = {}; const T = { float32: Float32Array, uint32: Uint32Array, uint16: Uint16Array, int8: Int8Array, int64: BigInt64Array };
    for (const [key, a] of Object.entries(meta.arrays)) A[key] = new T[a.dtype](bin, a.offset, a.bytes / T[a.dtype].BYTES_PER_ELEMENT);
    CAST_DATA[k] = { meta, A };
  }));
}

const D = THREE.MathUtils.degToRad, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const FACES = {
  neutral: {}, calm: { lid: 0.1, smile: 0.15 },
  surprise: { brow: 1, inner: 0.3, lid: -0.4, mouth: 0.35 },
  shock: { brow: 1, inner: 0.7, lid: -0.5, mouth: 0.8 },
  fear: { brow: 0.5, inner: 1, lid: -0.3, mouth: 0.3, sad: 0.3 },
  worry: { inner: 0.9, brow: 0.2, frown: 0.15, sad: 0.5, mouth: 0.05 },
  sad: { inner: 1, sad: 1, lid: 0.25 },
  happy: { brow: 0.25, smile: 0.9, squint: 0.4, mouth: 0.08 },
  laugh: { brow: 0.35, smile: 1, squint: 0.8, lid: 0.2, mouth: 0.55 },
  puzzled: { asym: 0.9, frown: 0.35, sad: 0.2, squint: 0.25, pucker: 0.15 },
  focus: { frown: 0.6, squint: 0.5, lid: 0.1 },
  angry: { frown: 1, sneer: 0.6, squint: 0.5, mouth: 0.1 },
  whistle: { brow: 0.35, pucker: 1, lid: 0.15 },
  relief: { brow: 0.3, inner: 0.5, smile: 0.6, lid: 0.3, mouth: 0.1 },
};
// finger curl per finger [thumb, index, middle, ring, pinky] 0..1, spread, thumb opposition 0..1
export const HANDS = {
  relaxed: { c: [0.2, 0.18, 0.24, 0.3, 0.36], sp: 0.1, op: 0.2 },
  flat: { c: [0.0, 0.02, 0.02, 0.03, 0.04], sp: 0.0, op: 0.0 },
  open: { c: [0.0, 0.0, 0.0, 0.02, 0.04], sp: 1, op: -0.3 },
  fist: { c: [0.7, 0.95, 1, 1, 1], sp: 0, op: 0.8 },
  point: { c: [0.6, 0.0, 0.92, 0.95, 0.95], sp: 0.1, op: 0.8 },
  grip: { c: [0.45, 0.6, 0.64, 0.66, 0.68], sp: 0.05, op: 0.9 },
  phone: { c: [0.2, 0.45, 0.52, 0.58, 0.62], sp: 0.1, op: 0.5 },
  pinch: { c: [0.55, 0.5, 0.42, 0.45, 0.5], sp: 0.1, op: 1 },
  cup: { c: [0.3, 0.38, 0.4, 0.42, 0.45], sp: 0.1, op: 0.5 },
};
const MORPH = { mouth: ['mouth-open'], smile: ['mouth-corner-puller'], sad: ['mouth-depression'], pucker: ['mouth-pursing'],
  brow: ['eyebrows-left-up', 'eyebrows-right-up'], inner: ['eyebrows-left-inner-up', 'eyebrows-right-inner-up'], frown: ['eyebrows-left-down', 'eyebrows-right-down'],
  asym: ['eyebrows-left-up'], squint: ['eye-left-slit', 'eye-right-slit'], blink: ['eye-left-closure', 'eye-right-closure'], wide: ['eye-left-opened-up', 'eye-right-opened-up'],
  sneer: ['nose-left-elevation', 'nose-right-elevation'] };
const TORSO = /^(root|spine0[1-5]|breast|clavicle|shoulder01|special01|pelvis)/;

let eyeTex = null, skinTex = null;
/** skin detail, made once: pores + fine creases (bump), soft mottling (colour), oily/matte variation (roughness) */
function skinMaps() {
  if (skinTex) return skinTex;
  const N = 512, rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
  const mk = (fn) => { const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) { const v = fn(xx, y); const k = (y * N + xx) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v[0]; if (v.length > 1) { im.data[k] = v[0]; im.data[k + 1] = v[1]; im.data[k + 2] = v[2]; } im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t; };
  // value noise (tileable)
  const vn = (x, y, f) => { const X = Math.floor(x * f), Y = Math.floor(y * f), fx = x * f - X, fy = y * f - Y, h = (a, b) => rnd(((a % f) + f) % f * 7919 + (((b % f) + f) % f) * 104729 + f);
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (h(X, Y) * (1 - sx) + h(X + 1, Y) * sx) * (1 - sy) + (h(X, Y + 1) * (1 - sx) + h(X + 1, Y + 1) * sx) * sy; };
  const pores = new Float32Array(N * N); for (let k = 0; k < 7000; k++) { const px = rnd(k * 3.1) * N, py = rnd(k * 7.7) * N, r = 0.5 + rnd(k) * 0.9; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const d = Math.hypot(dx, dy); if (d < r + 1) { const xx = ((Math.round(px) + dx) % N + N) % N, yy = ((Math.round(py) + dy) % N + N) % N; pores[yy * N + xx] = Math.max(pores[yy * N + xx], 1 - d / (r + 1)); } } }
  const bump = mk((x, y) => { const u = x / N, v = y / N; const n = 0.55 * vn(u, v, 64) + 0.3 * vn(u, v, 128) + 0.15 * vn(u, v, 32); return [Math.max(0, Math.min(255, 150 + (n - 0.5) * 90 - pores[y * N + x] * 70))]; });
  const color = mk((x, y) => { const u = x / N, v = y / N, m = 0.6 * vn(u, v, 8) + 0.4 * vn(u, v, 24); const r = 238 + (m - 0.5) * 30, g = 236 + (m - 0.5) * 34 - pores[y * N + x] * 6, b = 236 + (m - 0.5) * 34; return [r, g, b].map((q) => Math.max(0, Math.min(255, q))); });
  color.colorSpace = THREE.SRGBColorSpace;
  const rough = mk((x, y) => { const u = x / N, v = y / N; return [Math.max(0, Math.min(255, 150 + (vn(u, v, 16) - 0.5) * 70 + pores[y * N + x] * 40))]; });
  return (skinTex = { bump, color, rough });
}
export class Person {
  constructor(data, o = {}) {
    const c = { skin: '#C68863', shirt: '#3E7CC9', pants: '#2B3550', shoes: '#EDEDED', hair: '#2A1A12', hairStyle: 'short', sleeves: 'short', cap: '#C8463C', iris: null, lips: null, ...o };
    this.o = c; const { meta, A } = data; let nv0 = meta.nv, nv = nv0;
    // ---- skeleton (rest = identity rotations; bones at their heads)
    let pos = new Float32Array(A.position); let minY = Infinity;
    let gid = A.group; for (let i = 0; i < nv; i++) if (gid[i] === 0) minY = Math.min(minY, pos[i * 3 + 1]);
    for (let i = 0; i < nv; i++) pos[i * 3 + 1] -= minY;
    this.bones = []; this.B = {}; this.rest = {};
    meta.bones.forEach((b, i) => {
      const bone = new THREE.Bone(); bone.name = b.name; const h = V3(b.head[0], b.head[1] - minY, b.head[2]);
      const ph = b.parent >= 0 ? V3(meta.bones[b.parent].head[0], meta.bones[b.parent].head[1] - minY, meta.bones[b.parent].head[2]) : V3(0, 0, 0);
      bone.position.copy(h.clone().sub(ph)); if (b.parent >= 0) this.bones[b.parent].add(bone);
      this.bones.push(bone); this.B[b.name] = bone; this.rest[b.name] = { head: h, tail: V3(b.tail[0], b.tail[1] - minY, b.tail[2]) };
    });
    this.group = new THREE.Group(); this.group.add(this.bones[0]);
    // ---- back pocket anchor (right buttock, on the trouser surface): for a phone that sits IN the pocket
    { let best = -1, bz = Infinity; const hy = this.rest['upperleg01.R'].head.y, ux = this.rest['upperleg01.R'].head.x;
      for (let i = 0; i < nv0; i++) { if (gid[i] !== 0) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
        if (Math.abs(x - ux) > 0.012 || y < hy - 0.01 || y > hy + 0.04) continue; if (z < bz) { bz = z; best = i; } }
      if (best >= 0) { const p = V3(pos[best * 3], pos[best * 3 + 1], pos[best * 3 + 2]); const bname = meta.bones[A.skinIndex[best * 4]].name; this.pocket = { bone: bname, w: p.clone(), p: p.clone().sub(this.rest[bname].head) }; } }
    // ---- hair (sculpted volume + combed strands) lives at the end of the buffer: give it its own mesh (no morphs)
    const H0 = meta.hairStart ?? nv0, idxAll = A.index, Gm = {}; meta.groups.forEach((g) => (Gm[g.name] = g));
    const hairPart = { pos: pos.slice(H0 * 3, nv0 * 3), si: A.skinIndex.slice(H0 * 4, nv0 * 4), sw: A.skinWeight.slice(H0 * 4, nv0 * 4), uv: A.uv.slice(H0 * 2, nv0 * 2), gid: A.group.slice(H0, nv0), idx: [] , groups: [] };
    for (const [gname, mi] of [['hair', 0], ['strands', 1]]) { const g = Gm[gname]; if (!g) continue; const s0 = hairPart.idx.length; for (let k = g.start; k < g.start + g.count; k++) hairPart.idx.push(idxAll[k] - H0); hairPart.groups.push([s0, g.count, mi]); }
    pos = pos.slice(0, H0 * 3); gid = gid.slice(0, H0); nv0 = H0; nv = H0;
    // ---- geometry: kept groups, clothes cut from the tights helper by the bone that moves each vertex
    let SI = A.skinIndex.slice(0, H0 * 4), SW = A.skinWeight.slice(0, H0 * 4), UVA = A.uv.slice(0, H0 * 2), dom = new Int32Array(nv); for (let i = 0; i < nv; i++) dom[i] = SI[i * 4];
    const bn = (i) => meta.bones[dom[i]].name;
    const longS = c.sleeves === 'long';
    const hipY = (this.rest['upperleg01.L'].head.y), waistY = hipY + 0.085, posY = (i) => pos[i * 3 + 1];
    const over = new Map();
    const NK = this.rest.neck01.head, collarY = (z) => NK.y - 0.004 - 0.05 * Math.min(1, Math.max(0, (z - NK.z + 0.01) / 0.075));   // a round collar, scooped at the front
    const aboveCollar = (i) => { const n = bn(i), y = posY(i); return y > collarY(pos[i * 3 + 2]) && y > NK.y - 0.08 && (TORSO.test(n) || /^(neck|clavicle|shoulder)/.test(n)); };
    const region = (i) => { if (over.has(i)) return over.get(i); const n = bn(i), y = posY(i);
      if (aboveCollar(i)) return null;
      if (/^(foot|toe)/.test(n)) return 'shoes';
      if (/^(upperleg|lowerleg)/.test(n)) return 'pants';
      if (/^(pelvis|root)/.test(n)) return y > waistY ? 'shirt' : 'pants';
      if (TORSO.test(n)) return y < waistY - 0.01 ? 'pants' : 'shirt';
      if (/^upperarm01/.test(n) || (longS && /^(upperarm02|lowerarm0)/.test(n))) return 'shirt';
      if (/^upperarm02/.test(n)) return 'sleeveEnd';
      return null; };
    const geo = new THREE.BufferGeometry();
    let col = null; const skin = new THREE.Color(c.skin);
    const idx = A.index, G = {}; meta.groups.forEach((g) => (G[g.name] = g));
    const keepIdx = [], groups = [];
    const pushGroup = (name, tri, mat) => { const s = keepIdx.length; for (const t of tri) keepIdx.push(t[0], t[1], t[2]); if (keepIdx.length > s) groups.push({ start: s, count: keepIdx.length - s, mat }); };
    const tris = (g) => { const out = []; for (let k = G[g].start; k < G[g].start + G[g].count; k += 3) out.push([idx[k], idx[k + 1], idx[k + 2]]); return out; };
    // clothes regions on the tights helper; body faces fully under the clothes are dropped (no poke-through)
    const clothTri = { shirt: [], pants: [], shoes: [] }, covered = new Set();
    for (const t of tris('tights')) { const r = t.map(region).filter((x) => x && x !== 'sleeveEnd'); if (r.length < 2 && !(r.length === 1 && t.map(region).every((x) => x))) continue; if (!r.length) continue;
      if (t.some(aboveCollar) || t.some((v) => posY(v) > NK.y - 0.03 && Math.abs(pos[v * 3]) > 0.04)) continue;
      const pick = r.includes('shirt') && r.includes('pants') ? 'shirt' : r.includes('shoes') && r.includes('pants') ? 'pants' : r[0]; clothTri[pick].push(t); }
    const nearCollar = (v) => posY(v) > collarY(pos[v * 3 + 2]) - 0.035 && posY(v) > NK.y - 0.11;
    const bodyT = tris('body').filter((t) => { const r = t.map(region); return !(r[0] && r[1] && r[2] && r.every((x) => x !== 'sleeveEnd')) || t.some(nearCollar); });
    // trousers and shoes get their own copy of the tights vertices, so the shirt can hang over the trousers
    { const dmap = new Map(), src = [];
      for (const r of ['pants', 'shoes']) clothTri[r] = clothTri[r].map((t) => t.map((v) => { const k = r + ':' + v; if (!dmap.has(k)) { dmap.set(k, nv0 + src.length); src.push([v, r]); } return dmap.get(k); }));
      const n2 = nv0 + src.length, P2 = new Float32Array(n2 * 3), S2 = new Uint16Array(n2 * 4), W2 = new Float32Array(n2 * 4), U2 = new Float32Array(n2 * 2), G2 = new Int8Array(n2), D2 = new Int32Array(n2);
      P2.set(pos); S2.set(SI); W2.set(SW); U2.set(UVA); G2.set(gid); D2.set(dom);
      src.forEach(([v, r], k) => { const i = nv0 + k; P2.set(pos.subarray(v * 3, v * 3 + 3), i * 3); S2.set(SI.subarray(v * 4, v * 4 + 4), i * 4); W2.set(SW.subarray(v * 4, v * 4 + 4), i * 4); U2.set(UVA.subarray(v * 2, v * 2 + 2), i * 2); G2[i] = 4; D2[i] = dom[v]; over.set(i, r); });
      pos = P2; SI = S2; SW = W2; UVA = U2; gid = G2; dom = D2; nv = n2; }
    col = new Float32Array(nv * 3);
    // vertex colours: skin with warm cheeks/ears/nose, lips (from the lip-pursing shape), clothes
    const mI = (u) => A['m:' + u + ':i'], mD = (u) => A['m:' + u + ':d'];
    const lipW = new Float32Array(nv0 + 1e6 > 0 ? nv : nv); { const I = mI('mouth-pursing'), Dd = mD('mouth-pursing'); let mx = 0; for (let k = 0; k < I.length; k++) mx = Math.max(mx, Math.hypot(Dd[k * 3], Dd[k * 3 + 1], Dd[k * 3 + 2])); for (let k = 0; k < I.length; k++) lipW[I[k]] = Math.hypot(Dd[k * 3], Dd[k * 3 + 1], Dd[k * 3 + 2]) / mx; }
    const browW = new Float32Array(nv); { const I = mI('eyebrows-left-up'), Dd = mD('eyebrows-left-up'), I2 = mI('eyebrows-right-up'), D2 = mD('eyebrows-right-up'); let mx = 0;
      const acc = (I, Dd) => { for (let k = 0; k < I.length; k++) { const v = Math.hypot(Dd[k * 3], Dd[k * 3 + 1], Dd[k * 3 + 2]); browW[I[k]] = Math.max(browW[I[k]], v); mx = Math.max(mx, v); } }; acc(I, Dd); acc(I2, D2); for (let i = 0; i < nv; i++) browW[i] /= mx; }
    const eyeY = meta.anchors.eyeL[1] - minY, eyeZ = meta.anchors.eyeL[2], eyeX = Math.abs(meta.anchors.eyeL[0]);
    const lipC = new THREE.Color(c.lips || (meta.sex === 'f' ? '#A8545A' : '#9A5E58')), blush = new THREE.Color('#C9594C'), browC = new THREE.Color(c.hair).multiplyScalar(0.7), tmp = new THREE.Color();
    const shirt = new THREE.Color(c.shirt), pants = new THREE.Color(c.pants), shoes = new THREE.Color(c.shoes);
    for (let i = 0; i < nv; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; tmp.copy(skin);
      if (gid[i] === 0) {
        const ax = Math.abs(x), dy = y - eyeY;
        const cheek = Math.exp(-(((ax - eyeX - 0.008) ** 2) + ((dy + 0.03) ** 2)) / 0.0005) * sstep(eyeZ - 0.03, eyeZ, z);
        tmp.lerp(blush, cheek * 0.22);
        if (Math.abs(x) < 0.032 && dy < -0.04 && dy > -0.09 && z < eyeZ + 0.004 && lipW[i] < 0.6) tmp.lerp(new THREE.Color('#3A1616'), sstep(eyeZ - 0.004, eyeZ - 0.02, z));   // inside the mouth
        tmp.lerp(lipC, 0.75 * sstep(0.55, 0.9, lipW[i]) * (1 - sstep(0.018, 0.028, Math.abs(x))) * sstep(eyeY - 0.045, eyeY - 0.06, y));
        // brows: the skin the brow-raise shape moves most, just above the eye, painted with hair colour
        const band = sstep(0.008, 0.016, dy) * (1 - sstep(0.026, 0.034, dy)) * sstep(0.004, 0.012, ax) * (1 - sstep(0.048, 0.058, ax));
      }
      const r = region(i);
      if (gid[i] === 4) { const o2 = over.get(i); tmp.copy(o2 === 'pants' ? pants : o2 === 'shoes' ? shoes : shirt); if (o2 === 'shoes' && pos[i * 3 + 1] < 0.022) tmp.multiplyScalar(0.35);
        if (o2 === 'pants' && this.pocket && c.pocket !== false) { const q = this.pocket.w, dx = Math.abs(pos[i * 3] - q.x), dy = pos[i * 3 + 1] - q.y; // back pocket, painted on the cloth
          if (dx < 0.058 && dy > -0.13 && dy < 0.014 && pos[i * 3 + 2] < q.z + 0.045) tmp.multiplyScalar(dy > 0.0 ? 0.5 : dx > 0.05 || dy < -0.12 ? 0.62 : 0.8); } }
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    // clothes sit a little off the body; cloth gets a soft fold noise
    for (const r of ['shirt', 'pants', 'shoes']) for (const t of clothTri[r]) for (const v of t) covered.add(v);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(UVA, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
    const M = {
      skin: new THREE.MeshPhysicalMaterial({ vertexColors: true, map: skinMaps().color, bumpMap: skinMaps().bump, bumpScale: 0.4, roughnessMap: skinMaps().rough, roughness: 0.7, sheen: 0.45, sheenRoughness: 0.55, sheenColor: new THREE.Color('#ff9a80'), specularIntensity: 0.42, clearcoat: 0.05, clearcoatRoughness: 0.45 }),
      teeth: new THREE.MeshPhysicalMaterial({ color: '#EDE6D8', roughness: 0.3, clearcoat: 0.6 }),
      tongue: new THREE.MeshStandardMaterial({ color: '#A2484C', roughness: 0.55 }),
      lashes: new THREE.MeshStandardMaterial({ color: '#1A1210', roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false }),
      cloth: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.88, sheen: 0.35, sheenRoughness: 0.7, sheenColor: new THREE.Color('#9a9a9a'), specularIntensity: 0.3 }),
    };
    M.hair = new THREE.MeshPhysicalMaterial({ color: c.hair, roughness: 0.55, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(c.hair).lerp(new THREE.Color('#ffffff'), 0.45) }); M.brows = new THREE.MeshStandardMaterial({ color: new THREE.Color(c.hair).multiplyScalar(0.75), roughness: 0.85, side: THREE.DoubleSide }); const mats = [M.skin, M.teeth, M.tongue, M.lashes, M.cloth, M.hair, M.brows];
    pushGroup('body', bodyT, 0); if (c.teeth) { pushGroup('teeth', tris('teeth'), 1); pushGroup('tongue', tris('tongue'), 2); } pushGroup('lashes', tris('lashes'), 3);
    pushGroup('shirt', clothTri.shirt, 4); pushGroup('pants', clothTri.pants, 4); pushGroup('shoes', clothTri.shoes, 4); pushGroup('brows', tris('brows'), 6);
    geo.setIndex(keepIdx); groups.forEach((g) => geo.addGroup(g.start, g.count, g.mat));
    geo.computeVertexNormals();
    // push cloth out along normals a touch (tights helper sits right on the skin)
    // ---- garments: a real cut instead of a skin-tight layer. The shirt hangs straight down from the chest, short
    //      sleeves flare, trousers fall straight from the thigh; a little thickness everywhere.
    {
      const N = geo.attributes.normal, P = (v) => new THREE.Vector3(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      const set = (v, p) => { pos[v * 3] = p.x; pos[v * 3 + 1] = p.y; pos[v * 3 + 2] = p.z; };
      const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
      const shirtT = [], sleeve = [], legs = [], hipsV = [], shoesV = [];
      for (const v of covered) { const r = region(v), n = bn(v);
        if (r === 'shirt') (/^upperarm|^lowerarm/.test(n) ? sleeve : shirtT).push(v);
        else if (r === 'pants') (/^(upperleg|lowerleg)/.test(n) ? legs : hipsV).push(v);
        else if (r === 'shoes') shoesV.push(v); }
      // torso: centre line per 2 cm band, radius per angle at the widest upper band, then hang
      const band = (y) => Math.floor(y / 0.02), C = new Map();
      for (const v of shirtT) { const k = band(pos[v * 3 + 1]); const c = C.get(k) || [0, 0, 0]; c[0] += pos[v * 3]; c[1] += pos[v * 3 + 2]; c[2]++; C.set(k, c); }
      const ctr = (y) => { const c = C.get(band(y)) || C.get(band(y) + 1) || C.get(band(y) - 1) || [0, 0, 1]; return [c[0] / c[2], c[1] / c[2]]; };
      const NB = 32, ang = (x, z) => Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * NB) % NB;
      const shoulderY = this.rest['upperarm01.L'].head.y, chestY = shoulderY - (meta.sex === 'f' ? 0.17 : 0.13);
      const Rc = new Float32Array(NB);
      for (const v of shirtT) { const y = pos[v * 3 + 1]; if (Math.abs(y - chestY) > 0.03) continue; const [cx, cz] = ctr(y), dx = pos[v * 3] - cx, dz = pos[v * 3 + 2] - cz; const b = ang(dx, dz); Rc[b] = Math.max(Rc[b], Math.hypot(dx, dz)); }
      for (let i = 0; i < NB; i++) if (!Rc[i]) Rc[i] = Math.max(Rc[(i + 1) % NB], Rc[(i + NB - 1) % NB]);
      let yMinShirt = Infinity; for (const v of shirtT) yMinShirt = Math.min(yMinShirt, pos[v * 3 + 1]);
      for (const v of shirtT) {
        const p = P(v), [cx, cz] = ctr(chestY), dx = p.x - cx, dz = p.z - cz, r = Math.hypot(dx, dz) || 1e-6;
        let rr = r + 0.008;
        if (p.y < chestY) { const hang = cl((chestY - p.y) / 0.06), target = Rc[ang(dx, dz)] * 0.96 + 0.006; rr = Math.max(rr, r + (target - r) * hang * 0.92); }
        rr += 0.008 * cl((yMinShirt + 0.05 - p.y) / 0.05);                                  // a loose hem
        if (p.y > shoulderY - 0.04) { const n = new THREE.Vector3(N.getX(v), N.getY(v), N.getZ(v)); set(v, p.addScaledVector(n, 0.008)); continue; }
        set(v, new THREE.Vector3(cx + dx / r * rr, p.y, cz + dz / r * rr));
      }
      // sleeves and trouser legs: push away from the bone axis
      const axisPush = (vs, fn) => { for (const v of vs) { const r0 = this.rest[bn(v)]; if (!r0) continue; const a = r0.head, ab = r0.tail.clone().sub(a), p = P(v);
        const t = cl(p.clone().sub(a).dot(ab) / ab.lengthSq()), c = a.clone().addScaledVector(ab, t), d = p.clone().sub(c), r = d.length() || 1e-6; set(v, c.addScaledVector(d, fn(r, t, v, p) / r)); } };
      axisPush(sleeve, (r, t, v) => r * 1.06 + 0.007 + (/upperarm01/.test(bn(v)) ? 0.006 * t : 0));
      const hipY = this.rest['upperleg01.L'].head.y, kneeY = this.rest['lowerleg01.L'].head.y;
      axisPush(legs, (r, t, v, p) => { const k = cl((hipY - p.y) / (hipY - kneeY)); const R = p.y > kneeY ? 0.084 - 0.012 * k : 0.07 - 0.004 * cl((kneeY - p.y) / 0.4); return Math.max(r + 0.007, R * (meta.sex === 'f' ? 0.94 : 1)); });
      for (const v of legs) { const x = pos[v * 3]; if (Math.abs(x) < 0.006) pos[v * 3] = Math.sign(x || 1) * 0.006; }
      for (const v of hipsV) { const o = 0.012; pos[v * 3] += N.getX(v) * o; pos[v * 3 + 1] += N.getY(v) * o; pos[v * 3 + 2] += N.getZ(v) * o; }
      // clean edges: every open edge of a garment (hem, collar, sleeve end, trouser hem) is straightened
      const edgeCount = new Map();
      for (const r of ['shirt', 'pants']) for (const t of clothTri[r]) for (let k = 0; k < 3; k++) { const a2 = t[k], b2 = t[(k + 1) % 3], key = r + ':' + (a2 < b2 ? a2 + '_' + b2 : b2 + '_' + a2); edgeCount.set(key, (edgeCount.get(key) || 0) + 1); }
      const bnd = new Set(); for (const [key, n] of edgeCount) if (n === 1 && key.startsWith('shirt')) key.split(':')[1].split('_').forEach((x) => bnd.add(+x)); const bndP = new Set(); for (const [key, n] of edgeCount) if (n === 1 && key.startsWith('pants')) key.split(':')[1].split('_').forEach((x) => bndP.add(+x)); for (const v of bndP) if (/^(lowerleg|foot)/.test(bn(v))) bnd.add(v);
      const groupsB = new Map();
      for (const v of bnd) { const n = bn(v), y = pos[v * 3 + 1], side = pos[v * 3] > 0 ? 'L' : 'R'; let g;
        if (/^(upperarm|lowerarm)/.test(n)) g = 'sleeve' + side; else if (/^lowerleg|^foot/.test(n)) g = 'leg' + side;
        else if (y > shoulderY - 0.1) g = 'neck'; else if (y < chestY - 0.06 && region(v) === 'shirt') g = 'hem'; else continue;
        (groupsB.get(g) || groupsB.set(g, []).get(g)).push(v); }
      for (const [g, vs] of groupsB) {
        if (g.startsWith('sleeve')) { const bnm = bn(vs[0]).replace(/0\d\./, '01.'), r0 = this.rest[/lowerarm/.test(bn(vs[0])) ? 'lowerarm01.' + g.slice(-1) : 'upperarm01.' + g.slice(-1)]; const a2 = r0.head, ab = r0.tail.clone().sub(a2).normalize();
          const len = r0.tail.distanceTo(a2), end = vs.filter((v) => new THREE.Vector3(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]).sub(a2).dot(ab) > len * 0.35); if (!end.length) continue; vs.length = 0; vs.push(...end);
          let m = 0; vs.forEach((v) => (m += new THREE.Vector3(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]).sub(a2).dot(ab))); m /= vs.length;
          vs.forEach((v) => { const p = new THREE.Vector3(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); p.addScaledVector(ab, m - p.clone().sub(a2).dot(ab)); set(v, p); }); }
        else { let m = 0; vs.forEach((v) => (m += pos[v * 3 + 1])); m /= vs.length; if (g === 'hem') m = Math.min(m, waistY - 0.07); vs.forEach((v) => { if (g !== 'neck') pos[v * 3 + 1] = m; else { const cy = collarY(pos[v * 3 + 2]); if (Math.abs(pos[v * 3 + 1] - cy) < 0.025) pos[v * 3 + 1] = cy; else if (pos[v * 3 + 1] > cy) pos[v * 3 + 1] = Math.max(cy, pos[v * 3 + 1] - 0.03); } }); }
      }
      // shoes: a little chunkier, flat soles on the floor
      for (const v of shoesV) { pos[v * 3] += N.getX(v) * 0.01; pos[v * 3 + 2] += N.getZ(v) * 0.012 + (N.getZ(v) > 0.5 ? 0.008 : 0); pos[v * 3 + 1] = Math.max(0.0, pos[v * 3 + 1] + N.getY(v) * 0.008); }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    }
    // morph targets (dense from sparse)
    geo.morphAttributes.position = meta.morphs.map((u) => { const a = new Float32Array(nv * 3), I = mI(u), Dd = mD(u); for (let k = 0; k < I.length; k++) { if (I[k] >= nv) continue; a[I[k] * 3] = Dd[k * 3]; a[I[k] * 3 + 1] = Dd[k * 3 + 1]; a[I[k] * 3 + 2] = Dd[k * 3 + 2]; } return new THREE.BufferAttribute(a, 3); });
    geo.morphTargetsRelative = true;
    const mesh = new THREE.SkinnedMesh(geo, mats); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.morphTargetDictionary = {}; meta.morphs.forEach((u, i) => (mesh.morphTargetDictionary[u] = i)); mesh.morphTargetInfluences = meta.morphs.map(() => 0);
    this.group.add(mesh); this.group.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(this.bones)); this.mesh = mesh; this.M = M;
    { const hg = new THREE.BufferGeometry(), h = hairPart, n = h.gid.length, hc = new Float32Array(n * 3), base = new THREE.Color(c.hair), t3 = new THREE.Color();
      for (let i = 0; i < n; i++) { if (h.gid[i] === 8) { const tint = h.uv[i * 2], al = h.uv[i * 2 + 1]; t3.copy(base).multiplyScalar(tint * (0.9 + 0.35 * al)).lerp(new THREE.Color('#ffffff'), 0.04 * tint); } else t3.copy(base).multiplyScalar(0.7); hc[i * 3] = t3.r; hc[i * 3 + 1] = t3.g; hc[i * 3 + 2] = t3.b; }
      hg.setAttribute('position', new THREE.BufferAttribute(h.pos, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 3));
      hg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(h.si, 4)); hg.setAttribute('skinWeight', new THREE.BufferAttribute(h.sw, 4));
      hg.setIndex(h.idx); h.groups.forEach(([s0, cnt, mi]) => hg.addGroup(s0, cnt, mi)); hg.computeVertexNormals();
      const shellM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.7, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color(c.hair).lerp(new THREE.Color('#ffffff'), 0.3) });
      const strandM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color(c.hair).lerp(new THREE.Color('#ffffff'), 0.5), side: THREE.DoubleSide });
      const hm = new THREE.SkinnedMesh(hg, [shellM, strandM]); hm.castShadow = true; hm.frustumCulled = false; this.group.add(hm); hm.bind(mesh.skeleton, mesh.bindMatrix); this.hairMesh = hm; M.hairShell = shellM; M.strands = strandM; }
    // ---- eyes (MakeHuman high-poly eyes), parented to the eye bones so they can look around
    if (!eyeTex) { eyeTex = new THREE.TextureLoader().load('cast/eye.png'); eyeTex.colorSpace = THREE.SRGBColorSpace; }
    const eyeM = new THREE.MeshPhysicalMaterial({ map: eyeTex, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.03, color: c.iris ? new THREE.Color(c.iris).lerp(new THREE.Color('#ffffff'), 0.6) : 0xffffff });
    const corneaM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.08, roughness: 0.0, clearcoat: 1, clearcoatRoughness: 0.0, depthWrite: false });
    for (const [side, key] of [['L', 'eyeL'], ['R', 'eyeR']]) {
      const ids = A[key], g = new THREE.BufferGeometry(), p = new Float32Array(ids.length * 3), uv = new Float32Array(ids.length * 2);
      for (let k = 0; k < ids.length; k++) { const j = ids[k]; p[k * 3] = A.eyePos[j * 3]; p[k * 3 + 1] = A.eyePos[j * 3 + 1] - minY; p[k * 3 + 2] = A.eyePos[j * 3 + 2]; uv[k * 2] = A.eyeUV[j * 2]; uv[k * 2 + 1] = A.eyeUV[j * 2 + 1]; }
      const bh = this.rest['eye.' + side].head; for (let k = 0; k < ids.length; k++) { p[k * 3] -= bh.x; p[k * 3 + 1] -= bh.y; p[k * 3 + 2] -= bh.z; }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
      // the cornea (outer layer) maps to the little circle in the texture corner: make it clear glass
      { const ord = [[], []]; for (let k = 0; k < ids.length; k += 3) { const cu = (uv[k * 2] + uv[k * 2 + 2] + uv[k * 2 + 4]) / 3, cv = (uv[k * 2 + 1] + uv[k * 2 + 3] + uv[k * 2 + 5]) / 3; ord[cu > 0.84 && cv < 0.16 ? 1 : 0].push(k); }
        const p2 = new Float32Array(p.length), u2 = new Float32Array(uv.length); let o = 0; for (const list of ord) for (const k of list) { for (let j = 0; j < 3; j++) { p2.set(p.subarray((k + j) * 3, (k + j) * 3 + 3), (o + j) * 3); u2.set(uv.subarray((k + j) * 2, (k + j) * 2 + 2), (o + j) * 2); } o += 3; }
        g.setAttribute('position', new THREE.BufferAttribute(p2, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u2, 2)); g.computeVertexNormals(); g.addGroup(0, ord[0].length * 3, 0); g.addGroup(ord[0].length * 3, ord[1].length * 3, 1); }
      const e = new THREE.Mesh(g, [eyeM, corneaM]); this.B['eye.' + side].add(e);
    }
    if (c.hairStyle === 'cap') this.buildCap(c);
    // ---- rest directions for posing
    const dir = (n) => this.rest[n].tail.clone().sub(this.rest[n].head).normalize();
    this.armRest = { L: dir('upperarm01.L'), R: dir('upperarm01.R') }; this.foreRest = { L: dir('lowerarm01.L'), R: dir('lowerarm01.R') };
    this.palmN = {};
    for (const s of ['L', 'R']) {
      const w = this.rest['wrist.' + s].head, i2 = this.rest['finger2-1.' + s].head, i5 = this.rest['finger5-1.' + s].head;
      let n = i2.clone().sub(w).cross(i5.clone().sub(w)).normalize(); const sx = s === 'L' ? 1 : -1; if (n.dot(V3(-sx, -1, 0.2)) < 0) n.negate(); this.palmN[s] = n;
    }
    this.q = {}; this.blinkSeed = (c.skin.charCodeAt(3) || 5) * 0.53;
    this.pose({});
  }
  /** a work cap over the sculpted short hair */
  buildCap(c) {
    const head = this.rest.head.head, top = this.rest.head.tail, ex = this.rest['eye.L'].head;
    const capM = new THREE.MeshStandardMaterial({ color: c.cap, roughness: 0.75 }), cy = ex.y + 0.035 - head.y, cz = ex.z - 0.075 - head.z;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), capM); dome.scale.set(0.088, 0.095, 0.108); dome.position.set(0, cy, cz); dome.castShadow = true; this.B.head.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.006, 32, 1, false, -Math.PI / 2, Math.PI), capM); brim.position.set(0, cy + 0.002, cz + 0.1); brim.rotation.x = 0.12; brim.scale.set(1, 1, 0.85); this.B.head.add(brim);
  }
  bone(n) { return this.B[n]; }
  /** slide an object (phone) into the back pocket: `out` = how much of it sticks out above the pocket (m) */
  putInPocket(obj, h = 0.15, out = 0.035) {
    const pk = this.pocket; if (!pk) return; this.B[pk.bone].add(obj);
    obj.position.copy(pk.p).add(V3(0, out - h / 2, this.o.pocketZ ?? -0.008)); obj.rotation.set(this.o.pocketRX ?? -0.3, Math.PI + (this.o.pocketRY ?? 0.35), 0);
  }

  // rotation of a bone given in CHARACTER space (rest frames are identity), composed in order
  _rot(n, q) { this.B[n].quaternion.copy(q); }
  pose(q) {
    this.q = q; for (const b of this.bones) b.quaternion.identity();
    const E = (a = [0, 0, 0], k = 1) => new THREE.Quaternion().setFromEuler(new THREE.Euler(D(a[0] * k), D(a[1] * k), D(a[2] * k), 'YXZ'));
    // spine (spread over 3 bones) and neck/head
    const sp = q.spine || [0, 0, 0]; ['spine04', 'spine03', 'spine02'].forEach((n) => this.B[n].quaternion.copy(E(sp, 1 / 3)));
    const ck = q.chest || [0, 0, 0]; this.B.spine01.quaternion.copy(E(ck));
    const hd = q.head || [0, 0, 0], nk = q.neck || [0, 0, 0]; ['neck01', 'neck02', 'neck03'].forEach((n) => this.B[n].quaternion.copy(E([nk[0] + hd[0] * 0.3, nk[1] + hd[1] * 0.3, nk[2] + hd[2] * 0.3], 1 / 3))); this.B.head.quaternion.copy(E(hd, 0.7));
    // arms: direction from [fwd, twist, out]; elbow bends the forearm toward the palm side
    for (const s of ['L', 'R']) {
      const sx = s === 'L' ? 1 : -1, a = q['sh' + s] || [0, 0, 5];
      const want = V3(0, -1, 0).applyAxisAngle(V3(0, 0, 1), sx * D(a[2] ?? 5)).applyAxisAngle(V3(1, 0, 0), -D(a[0] ?? 0));
      const qa = new THREE.Quaternion().setFromUnitVectors(this.armRest[s], want.normalize());
      const tw = new THREE.Quaternion().setFromAxisAngle(want, D(a[1] ?? 0) * sx); qa.premultiply(tw);
      this.B['upperarm01.' + s].quaternion.copy(qa);
      // undo the rest elbow bend, then bend by el (axis: perpendicular to the arm, so the forearm comes forward)
      const fr = this.foreRest[s].clone(), ar = this.armRest[s].clone();
      const straight = new THREE.Quaternion().setFromUnitVectors(fr, ar);
      // bend axis: perpendicular to the arm and to world forward AFTER the shoulder turn (so the forearm comes forward)
      const axisW = want.clone().cross(V3(0, 0, 1)); if (axisW.lengthSq() < 1e-4) axisW.set(-sx, 0, 0); axisW.normalize();
      const axis = axisW.applyQuaternion(qa.clone().invert()).normalize();
      const bend = new THREE.Quaternion().setFromAxisAngle(axis, D(q['el' + s] ?? 10));
      this.B['lowerarm01.' + s].quaternion.copy(bend.multiply(straight));
      const w = q['wr' + s] || [0, 0, 0];
      this.B['lowerarm02.' + s].quaternion.setFromAxisAngle(ar, D(w[1] || 0) * sx);
      const pn = this.palmN[s], wax = ar.clone().cross(pn).normalize();
      this.B['wrist.' + s].quaternion.copy(new THREE.Quaternion().setFromAxisAngle(wax, D(w[0] || 0)).multiply(new THREE.Quaternion().setFromAxisAngle(pn, D(w[2] || 0) * sx)));
      this.setHand(s, q['hand' + s] ?? 'relaxed');
    }
    // legs
    for (const s of ['L', 'R']) {
      const sx = s === 'L' ? 1 : -1, h = q['hip' + s] || [0, 0, 2];
      this.B['upperleg01.' + s].quaternion.copy(new THREE.Quaternion().setFromEuler(new THREE.Euler(-D(h[0] || 0), D(h[1] || 0) * sx, D(h[2] || 0) * sx, 'XYZ')));
      this.B['lowerleg01.' + s].quaternion.setFromAxisAngle(V3(1, 0, 0), D(q['kn' + s] ?? 2));
      this.B['foot.' + s].quaternion.setFromAxisAngle(V3(1, 0, 0), -D((q['kn' + s] ?? 2) - (h[0] || 0)) * 0.3);
    }
    this.group.updateMatrixWorld(true);
    // face
    const mi = this.mesh.morphTargetInfluences, md = this.mesh.morphTargetDictionary; mi.fill(0);
    const set = (k, v) => { for (const u of MORPH[k]) if (md[u] !== undefined) mi[md[u]] = Math.max(mi[md[u]], v); };
    const f = (k) => Math.max(0, Math.min(1.2, q[k] ?? 0));
    set('mouth', f('mouth')); set('smile', f('smile')); set('sad', f('sad')); set('pucker', f('pucker')); set('brow', f('brow')); set('inner', f('inner')); set('frown', f('frown'));
    if (f('asym') > 0) set('asym', f('asym')); set('squint', f('squint')); set('sneer', f('sneer'));
    const lid = q.lid ?? 0; if (lid > 0) set('blink', lid); else set('wide', -lid * 1.5);
    const lk = q.look || [0, 0]; for (const s of ['L', 'R']) this.B['eye.' + s].quaternion.setFromEuler(new THREE.Euler(D(lk[1]), D(lk[0]), 0));
    this.B.jaw.quaternion.identity();
  }
  setHand(s, g) {
    const G = typeof g === 'string' ? HANDS[g] || HANDS.relaxed : g, pn = this.palmN[s], sx = s === 'L' ? 1 : -1;
    for (let f = 1; f <= 5; f++) {
      const cc = G.c[f - 1];
      for (let j = 1; j <= 3; j++) {
        const n = `finger${f}-${j}.${s}`, r = this.rest[n]; if (!r) continue;
        const v = r.tail.clone().sub(r.head).normalize();
        let nn = pn.clone();
        if (f === 1) nn = pn.clone().add(this.rest[`finger3-1.${s}`].head.clone().sub(r.head).normalize().multiplyScalar(0.8 * (G.op ?? 0.5))).normalize();
        const ax = v.clone().cross(nn).normalize();
        const ang = f === 1 ? [25, 35, 45][j - 1] * cc : [80, 95, 65][j - 1] * cc;
        let qq = new THREE.Quaternion().setFromAxisAngle(ax, D(ang));
        if (j === 1 && f > 1) qq = new THREE.Quaternion().setFromAxisAngle(pn, D((3 - f) * 5 * (G.sp ?? 0)) * sx).multiply(qq);
        if (j === 1 && f === 1) { const opAx = this.rest[`finger3-1.${s}`].head.clone().sub(this.rest['wrist.' + s].head).normalize(); qq = new THREE.Quaternion().setFromAxisAngle(opAx, -D(35 * (G.op ?? 0.5)) * sx).multiply(qq); }
        this.B[n].quaternion.copy(qq);
      }
    }
  }
  withFace(q, name, k = 1) { const fc = FACES[name] || {}; const o = { ...q }; for (const key in fc) o[key] = (q[key] ?? 0) * (1 - k) + fc[key] * k; return o; }
  /** life: breathing, blinks, head drift (call after pose) */
  life(t, k = 1) {
    const b = Math.sin(t * 1.6 + this.blinkSeed);
    this.B.spine01.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), D(-0.8 * b * k)));
    this.B.head.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(D(1.2 * Math.sin(t * 0.9 + this.blinkSeed) * k), D(1.5 * Math.sin(t * 0.6 + 2 * this.blinkSeed) * k), 0)));
    const ph = (t + this.blinkSeed * 3) % 3.6, bl = ph < 0.18 ? Math.sin(ph / 0.18 * Math.PI) : 0;
    if (bl > 0) { const mi = this.mesh.morphTargetInfluences, md = this.mesh.morphTargetDictionary; for (const u of MORPH.blink) mi[md[u]] = Math.max(mi[md[u]], bl * k); }
    this.group.updateMatrixWorld(true);
  }
  walk(ph, amt = 1, extra = {}) {
    const s = Math.sin(ph) * amt;
    this.pose({ hipL: [s * 24, 0, 2], hipR: [-s * 24, 0, 2], knL: Math.max(0, -Math.sin(ph + 0.6)) * 40 * amt + 4, knR: Math.max(0, Math.sin(ph + 0.6)) * 40 * amt + 4, shL: [-s * 16, 0, 6], shR: [s * 16, 0, 6], elL: 16, elR: 16, spine: [3, s * 4, 0], ...extra });
    this.B.root.position.y = this.rest.root.head.y - Math.abs(Math.cos(ph)) * 0.014 * amt;
  }
  sit(extra = {}) { this.pose({ hipL: [85, 0, 5], hipR: [85, 0, 5], knL: 85, knR: 85, spine: [-6, 0, 0], ...extra }); this.B.root.position.y = this.rest.root.head.y - 0.42; this.group.updateMatrixWorld(true); }
  /** palm centre in world space (to put objects in a hand) */
  palmWorld(s, out = new THREE.Vector3()) { const w = this.rest['wrist.' + s].head, m = this.rest[`finger3-1.${s}`].head; const local = m.clone().sub(w).multiplyScalar(0.55).add(this.palmN[s].clone().multiplyScalar(0.018)); return this.B['wrist.' + s].localToWorld(out.copy(local)); }
  /** 2-bone IK: put the palm of hand s at world point `target`. Optional: palm normal `n` and finger direction `f`
   *  (world unit vectors) to orient the hand, and `pole` (world point the elbow bends toward). Call after pose(). */
  reach(s, target, { n = null, f = null, pole = null } = {}) {
    const B = this.B, ua = B['upperarm01.' + s], la = B['lowerarm01.' + s], wr = B['wrist.' + s];
    this.group.updateMatrixWorld(true);
    const S = ua.getWorldPosition(new THREE.Vector3()), r = this.rest;
    const l1 = r['lowerarm01.' + s].head.distanceTo(r['upperarm01.' + s].head), l2 = r['wrist.' + s].head.distanceTo(r['lowerarm01.' + s].head);
    // the palm centre sits ~0.06 m past the wrist; aim the wrist so the palm lands on target
    const wristT = target.clone(); if (f) wristT.addScaledVector(f, -0.055); if (n) wristT.addScaledVector(n, -0.018);
    let d = wristT.clone().sub(S); const L = Math.min(d.length(), (l1 + l2) * 0.999); d.normalize();
    const gq = this.group.getWorldQuaternion(new THREE.Quaternion()), sx = s === 'L' ? 1 : -1;
    const P = pole ? pole.clone().sub(S) : new THREE.Vector3(sx * 0.3, -1, -0.4).applyQuaternion(gq);
    const pn = P.clone().addScaledVector(d, -P.dot(d)).normalize();
    const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))));
    const elbow = S.clone().addScaledVector(d, Math.cos(a) * l1).addScaledVector(pn, Math.sin(a) * l1);
    const setDir = (bone, restDir, dirW) => {
      const pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
      const qw = new THREE.Quaternion().setFromUnitVectors(restDir.clone().applyQuaternion(gq), dirW.clone().normalize()).multiply(gq);   // from the body's own rest frame, so a turned body doesn't twist the arm
      bone.quaternion.copy(pq.invert().multiply(qw)); bone.updateMatrixWorld(true);
    };
    setDir(ua, this.armRest[s], elbow.clone().sub(S));
    B['upperarm02.' + s].quaternion.identity(); B['lowerarm02.' + s].quaternion.identity(); B['upperarm02.' + s].updateMatrixWorld(true);
    setDir(la, this.foreRest[s], S.clone().addScaledVector(d, L).sub(elbow));
    if (n || f) {
      const pq = wr.parent.getWorldQuaternion(new THREE.Quaternion());
      const fr = r[`finger3-1.${s}`].head.clone().sub(r['wrist.' + s].head).normalize(), nr = this.palmN[s].clone();
      const fw = (f || fr.clone().applyQuaternion(wr.getWorldQuaternion(new THREE.Quaternion()))).clone().normalize();
      let nw = (n || nr.clone().applyQuaternion(wr.getWorldQuaternion(new THREE.Quaternion()))).clone(); nw.addScaledVector(fw, -nw.dot(fw)).normalize();
      const xr = new THREE.Vector3().crossVectors(fr, nr).normalize(), nr2 = new THREE.Vector3().crossVectors(xr, fr);
      const xw = new THREE.Vector3().crossVectors(fw, nw).normalize();
      const Mr = new THREE.Matrix4().makeBasis(xr, fr, nr2), Mw = new THREE.Matrix4().makeBasis(xw, fw, nw);
      const qw = new THREE.Quaternion().setFromRotationMatrix(Mw.multiply(Mr.clone().transpose()));
      wr.quaternion.copy(pq.invert().multiply(qw));
    }
    this.group.updateMatrixWorld(true);
  }
  /** put an object flat in a palm: its +z = out of the palm, its +y = along the fingers; off = gap above the palm (m) */
  holdInPalm(obj, s, off = 0.012, slide = 0) {
    const wb = this.B['wrist.' + s], w = this.rest['wrist.' + s].head, m = this.rest[`finger3-1.${s}`].head;
    const q = new THREE.Quaternion(); wb.getWorldQuaternion(q);
    const n = this.palmN[s].clone().applyQuaternion(q), f = m.clone().sub(w).normalize().applyQuaternion(q);
    const x = new THREE.Vector3().crossVectors(f, n).normalize(); const y = new THREE.Vector3().crossVectors(n, x).normalize();
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n));
    const p = this.palmWorld(s); obj.position.copy(p).addScaledVector(n, off).addScaledVector(y, slide);
    obj.updateMatrixWorld(true);
  }
  headWorld(out = new THREE.Vector3()) { return this.B.head.localToWorld(out.set(0, 0.06, 0.05)); }
  setBodyMaterial(m) { this.mesh.material = m ? this.mesh.material.map(() => m) : [this.M.skin, this.M.teeth, this.M.tongue, this.M.lashes, this.M.cloth]; this.mesh.castShadow = !m; }
}
