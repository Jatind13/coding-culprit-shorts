// Story 3D people, v2: realistic proportions (not cartoon). Sculpted with SDFs (smooth skin), split into rigid parts
// on a skeleton. The face is one mesh with MORPH TARGETS made from analytic deformations of the neutral sculpt, so the
// mouth really opens (jaw), smiles, frowns, and the skin moves smoothly. Hands have a palm with thumb/heel pads and
// 3-joint tapered fingers with knuckles and nails, posed by gesture presets.
//   const h = new Human({ skin, shirt, pants, shoes, hair, hairStyle: 'short'|'long'|'bob'|'pony'|'cap', cap, sleeves,
//                         iris, sex: 'f'|'m', lips })
//   h.pose(q) · h.walk(phase, amt, q) · h.sit(q) · h.withFace(q, 'surprise', k) · h.palmWorld('R') · h.life(t, k)
//   q keys: spine, chest, head [x,y,z] · shL/shR [fwd, twist, out] · elL/elR · wrL/wrR [x,y,z]
//           handL/handR: 'relaxed'|'fist'|'point'|'open'|'grip'|'phone'|'pinch'|'cup'|'flat' (or gripL/gripR 0..1)
//           hipL/hipR, knL/knR · lid (-0.4 wide … 1 shut) · look [yaw, pitch]
//           face: brow (raise), inner (inner brows up = worry/fear), frown (brows down + in), asym, mouth (jaw open),
//                 smile, sad (corners down), pucker, squint, sneer
import * as THREE from 'three';
import { sphere, ellipsoid, capsule, smin, smax, ssub, noise3, mesh, rgb } from './sdf.js';

const D = THREE.MathUtils.degToRad;
const cache = new Map();
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (dx, dy, dz, r) => Math.exp(-(dx * dx + dy * dy + dz * dz) / (r * r));
function sculpt(key, f, bounds, step, color) { if (!cache.has(key)) cache.set(key, mesh(f, bounds, step, color)); return cache.get(key); }

export const SKIN_MAT = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, sheen: 0.5, sheenRoughness: 0.55, sheenColor: new THREE.Color('#ffc9b0'), clearcoat: 0.08, clearcoatRoughness: 0.6 });

export const FACES = {
  neutral: {}, calm: { lid: 0.12, smile: 0.15 },
  surprise: { brow: 1, inner: 0.3, lid: -0.35, mouth: 0.55 },
  shock: { brow: 1, inner: 0.6, lid: -0.45, mouth: 1 },
  fear: { brow: 0.6, inner: 1, lid: -0.3, mouth: 0.4, sad: 0.3 },
  worry: { inner: 0.9, brow: 0.2, frown: 0.2, lid: 0.05, sad: 0.5, mouth: 0.05 },
  sad: { inner: 1, sad: 1, lid: 0.25, mouth: 0.0 },
  happy: { brow: 0.3, smile: 1, squint: 0.6, lid: 0.15, mouth: 0.12 },
  laugh: { brow: 0.4, smile: 1, squint: 1, lid: 0.35, mouth: 0.7 },
  puzzled: { brow: 0.2, asym: 0.9, frown: 0.35, sad: 0.15, mouth: 0.05, squint: 0.2 },
  focus: { frown: 0.6, squint: 0.5, lid: 0.2 },
  angry: { frown: 1, sneer: 0.6, squint: 0.6, mouth: 0.15 },
  whistle: { brow: 0.4, pucker: 1, lid: 0.15 },
  relief: { brow: 0.4, inner: 0.4, smile: 0.7, lid: 0.3, mouth: 0.15 },
};
export const HANDS = {
  relaxed: { c: [0.22, 0.28, 0.34, 0.4], sp: 0.05, t: [0.25, 0.25, 0.3] },
  flat: { c: [0.02, 0.02, 0.03, 0.04], sp: 0.02, t: [0.05, 0.1, 0.25] },
  open: { c: [0.02, 0.02, 0.03, 0.05], sp: 0.3, t: [0.05, 0.0, 0.8] },
  fist: { c: [0.98, 1, 1, 1], sp: 0, t: [0.8, 0.7, 0.2] },
  point: { c: [0.0, 0.92, 0.95, 0.95], sp: 0.05, t: [0.7, 0.6, 0.2] },
  grip: { c: [0.62, 0.65, 0.68, 0.7], sp: 0.02, t: [0.45, 0.85, 0.2] },
  phone: { c: [0.42, 0.5, 0.56, 0.62], sp: 0.04, t: [0.25, 0.55, 0.3] },
  pinch: { c: [0.5, 0.42, 0.45, 0.5], sp: 0.05, t: [0.55, 0.9, 0.1] },
  cup: { c: [0.38, 0.4, 0.42, 0.45], sp: 0.04, t: [0.3, 0.5, 0.3] },
};

export class Human {
  constructor(o = {}) {
    const c = { skin: '#D49A78', shirt: '#3E7CC9', pants: '#2B3550', shoes: '#EDEDED', hair: '#3A2618', iris: '#5A3E28', hairStyle: 'short', cap: '#C8463C', sleeves: 'short', sex: 'm', lips: null, ...o };
    this.o = c; const K = JSON.stringify(c), F = c.sex === 'f';
    const S = rgb(c.skin), SH = rgb(c.shirt), PA = rgb(c.pants), SO = rgb(c.shoes);
    const SKR = mixc(S, rgb('#C2554A'), 0.16), LIP = rgb(c.lips || (F ? '#B0585A' : '#A86A60')), SOCK = mixc(S, rgb('#6A4033'), 0.22);
    this.mat = SKIN_MAT(); this.parts = []; this.q = {}; this.blinkSeed = (c.skin.charCodeAt(2) || 7) * 0.37;
    const add = (parent, geo, pos = [0, 0, 0], mat = this.mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.position.set(...pos); parent.add(m); this.parts.push(m); return m; };
    const G = (parent, pos) => { const g = new THREE.Group(); g.position.set(...pos); parent.add(g); return g; };
    this.G = G;
    this.group = new THREE.Group(); this.group.scale.setScalar(c.scale || (F ? 0.96 : 1));
    this.hips = G(this.group, [0, 0.95, 0]);
    this.spine = G(this.hips, [0, 0.04, 0]);
    this.chest = G(this.spine, [0, 0.22, 0]);
    const shW = F ? 0.15 : 0.172, waist = F ? 0.118 : 0.135;
    add(this.spine, sculpt('belly' + K, (p) => {
      let d = ellipsoid(p, [0, 0.12, 0.0], [waist, 0.14, 0.098]);
      d = smin(d, ellipsoid(p, [0, -0.03, 0.0], [F ? 0.158 : 0.15, 0.1, 0.11]), 0.07);
      return d + 0.0018 * noise3(p[0] * 30, p[1] * 14, p[2] * 30);
    }, [[-0.2, -0.15, -0.14], [0.2, 0.3, 0.14]], 0.006, (p) => mixc(PA, SH, sstep(-0.01, 0.015, p[1]))));
    add(this.chest, sculpt('chest' + K, (p) => {
      let d = ellipsoid(p, [0, 0.1, 0.0], [shW - 0.02, 0.15, 0.105]);
      d = smin(d, capsule(p, [-shW + 0.03, 0.2, -0.01], [shW - 0.03, 0.2, -0.01], 0.052), 0.06);
      if (F) for (const s of [-1, 1]) d = smin(d, ellipsoid(p, [s * 0.058, 0.1, 0.07], [0.055, 0.052, 0.045]), 0.035);
      else d = smin(d, ellipsoid(p, [0, 0.12, 0.045], [0.12, 0.07, 0.07]), 0.05);
      d = smin(d, capsule(p, [0, 0.22, -0.008], [0, 0.34, 0.0], F ? 0.043 : 0.05, F ? 0.04 : 0.047), 0.04);
      return d + 0.0018 * noise3(p[0] * 28, p[1] * 16, p[2] * 28);
    }, [[-0.24, -0.08, -0.15], [0.24, 0.36, 0.15]], 0.006, (p) => {
      const collar = ellipsoid(p, [0, 0.29, 0.035], [0.07, 0.075, 0.07]); return mixc(SH, S, Math.max(sstep(0.006, -0.006, collar), sstep(0.27, 0.285, p[1])));
    }));
    this.head = G(this.chest, [0, 0.27, 0]);
    this.buildHead(c, F, S, SKR, LIP, SOCK);
    this.arm = {}; this.hand = {};
    const longS = c.sleeves === 'long';
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R', sh = G(this.chest, [s * (shW - 0.005), 0.2, -0.01]);
      add(sh, sculpt('uarm' + K + s, (p) => smin(capsule(p, [0, 0, 0], [0, -0.285, 0], F ? 0.04 : 0.047, F ? 0.033 : 0.038), ellipsoid(p, [s * 0.008, -0.04, 0], [0.055, 0.07, 0.052]), 0.03),
        [[-0.08, -0.33, -0.08], [0.08, 0.07, 0.08]], 0.005, (p) => (longS ? SH : mixc(S, SH, sstep(-0.15, -0.135, p[1])))));
      const el = G(sh, [0, -0.285, 0]);
      add(el, sculpt('farm' + K, (p) => smin(capsule(p, [0, 0, 0], [0, -0.245, 0.0], F ? 0.031 : 0.036, F ? 0.022 : 0.025), ellipsoid(p, [0, -0.06, 0.004], [F ? 0.033 : 0.039, 0.07, F ? 0.03 : 0.035]), 0.03),
        [[-0.06, -0.28, -0.06], [0.06, 0.05, 0.06]], 0.004, (p) => (longS && p[1] > -0.21 ? SH : S)));
      const wr = G(el, [0, -0.25, 0]);
      this.arm[k] = { sh, el, wr }; this.hand[k] = this.buildHand(wr, s, c, F);
    }
    this.leg = {};
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R', hip = G(this.hips, [s * (F ? 0.085 : 0.09), -0.035, 0]);
      add(hip, sculpt('thigh' + c.pants + F, (p) => smin(capsule(p, [0, 0, 0], [0, -0.43, 0.005], F ? 0.078 : 0.08, 0.055), ellipsoid(p, [0, -0.12, 0.01], [0.075, 0.13, 0.075]), 0.05), [[-0.11, -0.5, -0.11], [0.11, 0.1, 0.11]], 0.007, () => PA));
      const kn = G(hip, [0, -0.43, 0.005]);
      add(kn, sculpt('shin' + c.pants + c.shoes + F, (p) => {
        let d = smin(capsule(p, [0, 0, 0], [0, -0.39, -0.005], 0.052, 0.04), ellipsoid(p, [0, -0.1, -0.02], [0.05, 0.1, 0.05]), 0.04);
        d = smin(d, ellipsoid(p, [0, -0.44, 0.04], [0.048, 0.042, 0.115]), 0.035);
        return smax(d, -(p[1] + 0.482), 0.008);
      }, [[-0.09, -0.5, -0.1], [0.09, 0.07, 0.19]], 0.006, (p) => (p[1] > -0.37 ? PA : (p[1] < -0.465 ? mixc(SO, [0.1, 0.1, 0.1], 0.6) : SO))));
      this.leg[k] = { hip, kn };
    }
    this.pose({});
  }

  buildHead(c, F, S, SKR, LIP, SOCK) {
    const G = this.G, MY = 0.078, FRONT = 0.094;
    const E = [[-0.0315, 0.137, 0.069], [0.0315, 0.137, 0.069]], ER = 0.0122;
    const shape = (p) => {
      let d = ellipsoid(p, [0, 0.168, -0.012], [F ? 0.074 : 0.077, 0.1, 0.098]);
      d = smin(d, ellipsoid(p, [0, 0.118, 0.022], [F ? 0.062 : 0.066, 0.08, 0.074]), 0.03);
      for (const s of [-1, 1]) {
        d = smin(d, capsule(p, [s * (F ? 0.056 : 0.06), 0.1, -0.012], [s * (F ? 0.022 : 0.027), 0.052, 0.058], F ? 0.016 : 0.019), 0.022);
        d = smin(d, ellipsoid(p, [s * 0.042, 0.116, 0.055], [0.024, 0.016, 0.022]), 0.03);
        d = smin(d, ellipsoid(p, [s * 0.028, 0.094, 0.066], [0.024, 0.022, 0.02]), 0.035);
        const ec = E[s < 0 ? 0 : 1];
        d = ssub(d, sphere(p, [ec[0], ec[1] + 0.001, ec[2] + 0.017], 0.0152), 0.01);
        d = smin(d, ellipsoid(p, [s * 0.0775, 0.128, -0.006], [0.01, 0.03, 0.019]), 0.008);
        d = ssub(d, ellipsoid(p, [s * 0.086, 0.128, -0.004], [0.005, 0.02, 0.012]), 0.004);
      }
      d = smin(d, capsule(p, [-0.042, 0.155, 0.074], [0.042, 0.155, 0.074], F ? 0.009 : 0.012), 0.02);
      d = smin(d, ellipsoid(p, [0, 0.052, 0.068], [F ? 0.019 : 0.023, 0.016, 0.018]), 0.02);
      d = smin(d, capsule(p, [0, 0.143, 0.083], [0, 0.104, 0.104], 0.0062, F ? 0.0085 : 0.0095), 0.012);
      d = smin(d, sphere(p, [0, 0.1, 0.1035], F ? 0.0098 : 0.011), 0.01);
      for (const s of [-1, 1]) { d = smin(d, sphere(p, [s * 0.0112, 0.0965, 0.0935], 0.0078), 0.008); d = ssub(d, sphere(p, [s * 0.0062, 0.0915, 0.1], 0.0031), 0.002); }
      d = smin(d, ellipsoid(p, [0, MY + 0.0065, FRONT - 0.003], [0.023, F ? 0.0082 : 0.0072, 0.012]), 0.008);
      d = smin(d, ellipsoid(p, [0, MY - 0.0075, FRONT - 0.005], [0.02, F ? 0.0085 : 0.0072, 0.0115]), 0.008);
      d = ssub(d, ellipsoid(p, [0, MY, FRONT - 0.016], [0.0235, 0.0016, 0.024]), 0.0015);
      for (const s of [-1, 1]) d = ssub(d, sphere(p, [s * 0.0238, MY, FRONT - 0.008], 0.0022), 0.004);
      d = smin(d, capsule(p, [0, -0.06, -0.015], [0, 0.07, -0.02], F ? 0.043 : 0.049), 0.04);
      return d;
    };
    const color = (p) => {
      let col = S;
      const cheek = Math.max(gauss(p[0] - 0.04, p[1] - 0.1, p[2] - 0.07, 0.022), gauss(p[0] + 0.04, p[1] - 0.1, p[2] - 0.07, 0.022));
      const nose = gauss(p[0], p[1] - 0.1, p[2] - 0.104, 0.014), ear = sstep(0.07, 0.078, Math.abs(p[0])) * sstep(0.09, 0.1, p[1]) * (1 - sstep(0.16, 0.17, p[1]));
      col = mixc(col, SKR, Math.min(1, cheek * 0.8 + nose * 0.6 + ear * 0.7));
      const sock = Math.max(gauss(p[0] - 0.0315, p[1] - 0.137, p[2] - 0.085, 0.014), gauss(p[0] + 0.0315, p[1] - 0.137, p[2] - 0.085, 0.014));
      col = mixc(col, SOCK, sock * 0.55);
      const lip = Math.abs(p[0]) < 0.026 && Math.abs(p[1] - MY) < 0.011 && p[2] > FRONT - 0.016 ? sstep(0.026, 0.019, Math.abs(p[0])) * sstep(0.011, 0.007, Math.abs(p[1] - MY)) : 0;
      col = mixc(col, LIP, lip);
      if (p[2] < FRONT - 0.014 && Math.abs(p[1] - MY) < 0.004 && Math.abs(p[0]) < 0.024) col = rgb('#4A1E1E');
      return col;
    };
    const key = 'face2' + c.skin + (c.lips || '') + F;
    let geo = cache.get(key);
    if (!geo) {
      geo = mesh(shape, [[-0.1, -0.06, -0.125], [0.1, 0.275, 0.125]], 0.0021, color);
      const P = geo.attributes.position, n = P.count, T = {};
      const names = ['mouth', 'smile', 'sad', 'brow', 'inner', 'frown', 'pucker', 'squint', 'sneer', 'browL'];
      names.forEach((m) => (T[m] = new Float32Array(n * 3)));
      const piv = [0, 0.112, -0.03], ang = 0.36;
      for (let i = 0; i < n; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(x), sx = Math.sign(x) || 1, o = i * 3;
        const bound = MY - 0.001 + Math.max(0, (FRONT - 0.012 - z)) * 0.38;
        let w = sstep(bound + 0.004, bound - 0.006, y) * sstep(-0.05, 0.0, z);
        w *= 1 - sstep(0.035, -0.005, y) * sstep(0.04, 0.0, z);
        if (y < MY + 0.004 && z > FRONT - 0.03 && ax < 0.026) w = Math.max(w, sstep(MY + 0.0005, MY - 0.0015, y));
        const ry = y - piv[1], rz = z - piv[2], ca = Math.cos(ang), sa = Math.sin(ang);
        T.mouth[o + 1] = (ry * ca - rz * sa - ry) * w; T.mouth[o + 2] = (ry * sa + rz * ca - rz) * w;
        const cor = gauss(ax - 0.024, y - MY, z - (FRONT - 0.006), 0.017), chk = gauss(ax - 0.034, y - 0.1, z - 0.07, 0.02);
        T.smile[o] = sx * 0.0045 * cor; T.smile[o + 1] = 0.0055 * cor + 0.0035 * chk; T.smile[o + 2] = -0.0035 * cor + 0.002 * chk;
        T.sad[o + 1] = -0.0055 * cor; T.sad[o] = -sx * 0.001 * cor;
        const fh = sstep(0.142, 0.158, y) * (1 - sstep(0.2, 0.23, y)) * sstep(0.03, 0.065, z);
        T.brow[o + 1] = 0.0055 * fh;
        const inn = gauss(ax - 0.012, y - 0.155, z - 0.083, 0.018); T.inner[o + 1] = 0.0055 * inn;
        const frn = gauss(ax - 0.016, y - 0.152, z - 0.085, 0.02); T.frown[o + 1] = -0.0035 * frn; T.frown[o] = -sx * 0.0025 * frn; T.frown[o + 2] = 0.0015 * frn;
        T.browL[o + 1] = 0.0055 * fh * (x < 0 ? 1 : 0.0);
        const lp = gauss(x * 0.6, y - MY, z - FRONT, 0.016) * sstep(FRONT - 0.03, FRONT - 0.01, z);
        T.pucker[o] = -x * 0.35 * lp; T.pucker[o + 2] = 0.007 * lp;
        const sq = gauss(ax - 0.031, y - 0.122, z - 0.08, 0.013); T.squint[o + 1] = 0.003 * sq; T.squint[o + 2] = 0.001 * sq;
        const sn = gauss(ax - 0.012, y - 0.097, z - 0.1, 0.012); T.sneer[o + 1] = 0.003 * sn;
      }
      geo.morphAttributes.position = names.map((m) => new THREE.BufferAttribute(T[m], 3));
      geo.morphTargetsRelative = true; geo.userData.morphNames = names; cache.set(key, geo);
    }
    const face = new THREE.Mesh(geo, this.mat); face.castShadow = face.receiveShadow = true; this.head.add(face); this.parts.push(face); this.face = face;
    face.morphTargetDictionary = {}; geo.userData.morphNames.forEach((m, i) => (face.morphTargetDictionary[m] = i)); face.morphTargetInfluences = geo.userData.morphNames.map(() => 0);
    const dark = new THREE.MeshStandardMaterial({ color: '#2A0F10', roughness: 0.9 }), teethM = new THREE.MeshPhysicalMaterial({ color: '#EFEAE0', roughness: 0.3, clearcoat: 0.6 });
    const cav = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), dark); cav.scale.set(0.022, 0.016, 0.022); cav.position.set(0, MY - 0.004, FRONT - 0.03); this.head.add(cav);
    const tU = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.007, 24, 1, false, -1.25, 2.5), teethM); tU.position.set(0, MY + 0.0035, FRONT - 0.03); this.head.add(tU);
    this.jaw = G(this.head, [0, 0.112, -0.03]);
    const tL = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.006, 24, 1, false, -1.2, 2.4), teethM); tL.position.set(0, MY - 0.004 - 0.112, FRONT - 0.03 + 0.03); this.jaw.add(tL);
    const tg = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: '#9A4A4A', roughness: 0.6 })); tg.scale.set(0.016, 0.005, 0.02); tg.position.set(0, MY - 0.009 - 0.112, FRONT - 0.035 + 0.03); this.jaw.add(tg);
    const irisTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); const base = new THREE.Color(c.iris);
      x.fillStyle = '#F2EEE8'; x.fillRect(0, 0, 128, 128);
      const g = x.createRadialGradient(64, 64, 6, 64, 64, 30); g.addColorStop(0, '#' + base.clone().multiplyScalar(0.5).getHexString()); g.addColorStop(0.55, '#' + base.getHexString()); g.addColorStop(0.92, '#' + base.clone().multiplyScalar(0.6).getHexString()); g.addColorStop(1, '#1A120C');
      x.fillStyle = g; x.beginPath(); x.arc(64, 64, 30, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,235,200,0.18)'; x.lineWidth = 1; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; x.beginPath(); x.moveTo(64 + Math.cos(a) * 11, 64 + Math.sin(a) * 11); x.lineTo(64 + Math.cos(a) * 27, 64 + Math.sin(a) * 27); x.stroke(); }
      x.fillStyle = '#060404'; x.beginPath(); x.arc(64, 64, 11, 0, 7); x.fill();
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    // sphere UVs: map a planar iris onto the front with a custom UV projection
    const ballGeo = new THREE.SphereGeometry(ER, 32, 24); { const pp = ballGeo.attributes.position, uv = ballGeo.attributes.uv; for (let i = 0; i < pp.count; i++) { const zf = pp.getZ(i) > 0 ? 1 : 0; uv.setXY(i, zf ? 0.5 + pp.getX(i) / ER * 0.5 : 0.02, zf ? 0.5 + pp.getY(i) / ER * 0.5 : 0.02); } }
    const ballM = new THREE.MeshStandardMaterial({ map: irisTex, roughness: 0.35 }), corM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false });
    const lidM = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c.skin).lerp(new THREE.Color('#7a4a3a'), 0.12), roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color('#ffc9b0') });
    const lashM = new THREE.MeshStandardMaterial({ color: '#120C0A', roughness: 0.8 });
    this.eyes = []; this.lids = []; this.lowLids = [];
    E.forEach((ec) => {
      const e = G(this.head, ec); this.eyes.push(e);
      e.add(new THREE.Mesh(ballGeo, ballM));
      const cor = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.02, 32, 16, 0, Math.PI * 2, 0, 0.6), corM); cor.rotation.x = Math.PI / 2; e.add(cor);
      const up = G(this.head, ec), lo = G(this.head, ec);
      const ul = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.06, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), lidM); up.add(ul);
      const rr = ER * 1.06 * Math.sin(Math.PI * 0.45), yy = ER * 1.06 * Math.cos(Math.PI * 0.45);
      const lash = new THREE.Mesh(new THREE.TorusGeometry(rr, F ? 0.0011 : 0.0008, 6, 40, Math.PI), lashM); lash.rotation.x = Math.PI / 2; lash.position.y = yy; up.add(lash);
      const ll = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.05, 32, 10, 0, Math.PI * 2, Math.PI * 0.7, Math.PI * 0.3), lidM); lo.add(ll);
      this.lids.push(up); this.lowLids.push(lo);
    });
    const browM = new THREE.MeshStandardMaterial({ color: new THREE.Color(c.hair).multiplyScalar(0.85), roughness: 0.9 });
    this.brows = [-1, 1].map((s) => {
      const g = G(this.head, [s * 0.031, 0.1565, 0.086]);
      const geoB = sculpt('brow' + F + s, (p) => { const t = (p[0] * s + 0.022) / 0.044; const d = capsule(p, [-s * 0.019, -0.002, 0.0], [s * 0.022, 0.001 - 0.004 * Math.max(0, t), -0.009], F ? 0.0026 : 0.0036, F ? 0.0012 : 0.0018); return d + 0.0006 * noise3(p[0] * 900, p[1] * 300, p[2] * 300); }, [[-0.03, -0.012, -0.02], [0.03, 0.012, 0.012]], 0.0008, null);
      const b = new THREE.Mesh(geoB, browM); g.add(b); g.userData.s = s; return g;
    });
    const hs = c.hairStyle, HA = rgb(c.hair);
    const hairGeo = sculpt('hair2' + hs + c.hair + F, (p) => {
      let d = ellipsoid(p, [0, 0.172, -0.016], [0.081, 0.106, 0.103]);
      const front = 0.183 + 0.01 * Math.cos(p[0] * 30);
      const line = (zz) => 0.11 + 0.08 * sstep(-0.06, 0.06, zz);
      if (hs === 'long' || hs === 'bob' || hs === 'pony') {
        if (hs !== 'pony') {
          const low = hs === 'long' ? -0.06 : 0.05;
          d = smin(d, ellipsoid(p, [0, (0.24 + low) / 2, -0.03], [0.088, (0.25 - low) / 2 + 0.01, 0.1]), 0.03);
          d = smax(d, -(p[1] - low), 0.02);
          d = smax(d, -Math.max(0.03 - p[2] + 0.02 * sstep(0.12, 0.2, p[1]), p[1] - front), 0.016);
          d = smin(d, capsule(p, [-0.05, 0.205, 0.07], [0.05, 0.185, 0.088], 0.016, 0.01), 0.025);
        } else {
          d = smax(d, -(p[1] - line(p[2])), 0.015); d = smax(d, -(front - 0.006 - p[1]) * sstep(0.04, 0.07, p[2]), 0.01);
          d = smin(d, sphere(p, [0, 0.2, -0.115], 0.028), 0.02); d = smin(d, capsule(p, [0, 0.19, -0.13], [0, 0.04, -0.16], 0.025, 0.012), 0.015);
        }
        d += 0.0016 * Math.sin(Math.atan2(p[0], p[2] + 0.02) * 46 + p[1] * 8) + 0.0012 * noise3(p[0] * 40, p[1] * 18, p[2] * 40);
      } else {
        d = smax(d, -(p[1] - line(p[2])), 0.015);
        d = smax(d, (p[1] - front) * sstep(0.06, 0.09, p[2]) - (1 - sstep(0.06, 0.09, p[2])) * 0.02, 0.012);
        if (hs === 'cap') d = smax(d, p[1] - 0.2, 0.015);
        else d = smin(d, ellipsoid(p, [0.01, 0.245, 0.03], [0.07, 0.03, 0.06]), 0.03);
        d += 0.0009 * noise3(p[0] * 160, p[1] * 80, p[2] * 160);
      }
      return d;
    }, [[-0.11, -0.1, -0.2], [0.11, 0.3, 0.13]], 0.0028, () => HA);
    const hairM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(c.hair).lerp(new THREE.Color('#ffffff'), 0.35) });
    const hair = new THREE.Mesh(hairGeo, hairM); hair.castShadow = true; this.head.add(hair); this.parts.push(hair);
    if (hs === 'cap') {
      const capM = new THREE.MeshStandardMaterial({ color: c.cap, roughness: 0.75 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.087, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), capM); dome.position.set(0, 0.176, -0.012); dome.scale.set(1.0, 0.95, 1.2); this.head.add(dome); this.parts.push(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.006, 24, 1, false, -Math.PI / 2, Math.PI), capM); brim.position.set(0, 0.182, 0.085); brim.scale.set(1, 1, 0.9); brim.rotation.x = 0.14; this.head.add(brim); this.parts.push(brim);
    }
  }

  buildHand(wr, s, c, F) {
    const root = new THREE.Group(); wr.add(root);
    const S = rgb(c.skin), k = F ? 0.92 : 1, key = 'palm2' + c.skin + s + F;
    const palm = new THREE.Mesh(sculpt(key, (p) => {
      let d = ellipsoid(p, [0, -0.052 * k, 0], [0.04 * k, 0.05 * k, 0.0145 * k]);
      d = smin(d, capsule(p, [-0.026 * k, -0.094 * k, -0.002], [0.029 * k, -0.098 * k, -0.002], 0.0105 * k), 0.012);
      d = smin(d, ellipsoid(p, [s * 0.021 * k, -0.034 * k, 0.008], [0.019 * k, 0.03 * k, 0.014 * k]), 0.012);
      d = smin(d, ellipsoid(p, [-s * 0.028 * k, -0.06 * k, 0.006], [0.013 * k, 0.034 * k, 0.012 * k]), 0.01);
      d = smin(d, capsule(p, [0, 0.015, 0], [0, -0.012, 0], 0.021 * k), 0.02);
      d = ssub(d, ellipsoid(p, [s * 0.002, -0.058 * k, 0.019 * k], [0.022 * k, 0.028 * k, 0.006]), 0.008);
      return d;
    }, [[-0.06, -0.115, -0.035], [0.06, 0.03, 0.04]], 0.0022, (p) => (p[2] > 0.008 ? mixc(S, rgb('#E8A898'), 0.18) : S)), this.mat);
    palm.castShadow = true; root.add(palm); this.parts.push(palm);
    const nailM = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c.skin).lerp(new THREE.Color('#F4D2CC'), 0.55), roughness: 0.25, clearcoat: 1 });
    const seg = (len, r0, r1, nail) => sculpt(`ph${len}${r0}${r1}${nail}${c.skin}`, (p) => {
      const q = [p[0], p[1], p[2] * 1.15];
      let d = capsule(q, [0, 0, 0], [0, -len, 0], r0, r1);
      d = smin(d, sphere(p, [0, -0.002, -r0 * 0.35], r0 * 0.92), r0 * 0.6);
      if (nail) d = ssub(d, ellipsoid(p, [0, -len * 0.62, -r1 * 1.05], [r1 * 0.75, len * 0.42, r1 * 0.32]), 0.0015);
      return d;
    }, [[-0.014, -len - 0.013, -0.014], [0.014, 0.013, 0.014]], 0.0011, () => S);
    const fingers = [];
    const FD = [[0.026, 0.044, 0.025, 0.021, 0.0088], [0.0085, 0.048, 0.029, 0.022, 0.0091], [-0.0085, 0.045, 0.027, 0.021, 0.0086], [-0.025, 0.035, 0.02, 0.018, 0.0075]];
    const r4 = (v) => +v.toFixed(4);
    FD.forEach(([x, l1, l2, l3, r], i) => {
      const b = new THREE.Group(); b.position.set(s * x * k, (-0.097 + (i === 3 ? 0.008 : i === 0 ? 0.002 : 0)) * k, -0.001); root.add(b);
      const m1 = new THREE.Mesh(seg(r4(l1 * k), r4(r * k), r4(r * 0.88 * k), false), this.mat); b.add(m1);
      const j1 = new THREE.Group(); j1.position.y = -l1 * k; b.add(j1);
      const m2 = new THREE.Mesh(seg(r4(l2 * k), r4(r * 0.88 * k), r4(r * 0.8 * k), false), this.mat); j1.add(m2);
      const j2 = new THREE.Group(); j2.position.y = -l2 * k; j1.add(j2);
      const m3 = new THREE.Mesh(seg(r4(l3 * k), r4(r * 0.8 * k), r4(r * 0.66 * k), true), this.mat); j2.add(m3);
      const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), nailM); nail.scale.set(r * 0.62 * k, l3 * 0.4 * k, r * 0.18); nail.position.set(0, -l3 * 0.6 * k, -r * 0.72 * k); j2.add(nail);
      [m1, m2, m3].forEach((m) => { m.castShadow = true; this.parts.push(m); });
      fingers.push({ b, j1, j2 });
    });
    const tb = new THREE.Group(); tb.position.set(s * 0.026 * k, -0.02 * k, 0.006); root.add(tb);
    const tr = new THREE.Group(); tb.add(tr);
    const t1 = new THREE.Mesh(seg(r4(0.036 * k), r4(0.0115 * k), r4(0.0098 * k), false), this.mat); tr.add(t1);
    const tj1 = new THREE.Group(); tj1.position.y = -0.036 * k; tr.add(tj1);
    const t2 = new THREE.Mesh(seg(r4(0.03 * k), r4(0.0098 * k), r4(0.0088 * k), false), this.mat); tj1.add(t2);
    const tj2 = new THREE.Group(); tj2.position.y = -0.03 * k; tj1.add(tj2);
    const t3 = new THREE.Mesh(seg(r4(0.026 * k), r4(0.0088 * k), r4(0.0072 * k), true), this.mat); tj2.add(t3);
    const tn = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), nailM); tn.scale.set(0.0062 * k, 0.011 * k, 0.0018); tn.position.set(0, -0.016 * k, -0.0072 * k); tj2.add(tn);
    [t1, t2, t3].forEach((m) => { m.castShadow = true; this.parts.push(m); });
    return { root, fingers, thumb: { b: tb, r: tr, j1: tj1, j2: tj2 }, s };
  }
  setHand(k, g, wr = null) {
    const h = this.hand[k], s = h.s;
    let G = typeof g === 'string' ? HANDS[g] || HANDS.relaxed : g;
    if (typeof g === 'number') { const a = HANDS.relaxed, b = HANDS.grip, t = g; G = { c: a.c.map((v, i) => v + (b.c[i] - v) * t), sp: a.sp * (1 - t), t: a.t.map((v, i) => v + (b.t[i] - v) * t) }; }
    h.root.rotation.set(D(wr?.[0] ?? 0), D(wr?.[1] ?? -s * 90), D(wr?.[2] ?? 0));
    h.fingers.forEach((f, i) => { const cc = G.c[i]; f.b.rotation.set(-D(85 * cc + 4), 0, s * D((1.5 - i) * 6 * G.sp)); f.j1.rotation.set(-D(100 * cc + 6), 0, 0); f.j2.rotation.set(-D(70 * cc + 4), 0, 0); });
    const [tc, opp, abd] = G.t;
    h.thumb.b.rotation.set(D(-20 - 25 * opp), 0, s * D(38 + 25 * abd - 30 * opp)); h.thumb.r.rotation.set(0, -s * D(55 + 35 * opp), 0);
    h.thumb.j1.rotation.set(-D(10 + 45 * tc), 0, 0); h.thumb.j2.rotation.set(-D(10 + 60 * tc), 0, 0);
  }
  pose(q) {
    this.q = q;
    const r3 = (g, a = [0, 0, 0]) => g.rotation.set(D(a[0]), D(a[1]), D(a[2]));
    r3(this.spine, q.spine); r3(this.chest, q.chest); r3(this.head, q.head); this.chest.scale.set(1, 1, 1);
    r3(this.arm.L.sh, [-(q.shL?.[0] ?? 0), q.shL?.[1] ?? 0, -(q.shL?.[2] ?? 5)]); this.arm.L.el.rotation.set(-D(q.elL ?? 12), 0, 0);
    r3(this.arm.R.sh, [-(q.shR?.[0] ?? 0), q.shR?.[1] ?? 0, q.shR?.[2] ?? 5]); this.arm.R.el.rotation.set(-D(q.elR ?? 12), 0, 0);
    this.setHand('L', q.handL ?? q.gripL ?? 'relaxed', q.wrL); this.setHand('R', q.handR ?? q.gripR ?? 'relaxed', q.wrR);
    r3(this.leg.L.hip, [-(q.hipL?.[0] ?? 0), q.hipL?.[1] ?? 0, -(q.hipL?.[2] ?? 2)]); this.leg.L.kn.rotation.set(D(q.knL ?? 3), 0, 0);
    r3(this.leg.R.hip, [-(q.hipR?.[0] ?? 0), q.hipR?.[1] ?? 0, q.hipR?.[2] ?? 2]); this.leg.R.kn.rotation.set(D(q.knR ?? 3), 0, 0);
    const f = (k) => Math.max(0, Math.min(1.2, q[k] ?? 0)), mi = this.face.morphTargetInfluences, md = this.face.morphTargetDictionary;
    const brow = Math.max(0, q.brow ?? 0), browDown = Math.max(0, -(q.brow ?? 0));
    mi[md.mouth] = f('mouth'); mi[md.smile] = f('smile'); mi[md.sad] = f('sad'); mi[md.brow] = brow; mi[md.inner] = f('inner'); mi[md.frown] = f('frown') + browDown * 0.6;
    mi[md.pucker] = f('pucker'); mi[md.squint] = f('squint'); mi[md.sneer] = f('sneer'); mi[md.browL] = f('asym');
    this.jaw.rotation.x = 0.36 * f('mouth');
    const lid = q.lid ?? 0, sq = f('squint');
    this.lids.forEach((l) => (l.rotation.x = D(-14 + lid * 72 + sq * 8 - brow * 6)));
    this.lowLids.forEach((l) => (l.rotation.x = D(-sq * 14 - f('smile') * 6)));
    this.eyes.forEach((e) => e.rotation.set(D(q.look?.[1] || 0), D(q.look?.[0] || 0), 0));
    this.brows.forEach((b) => { const s = b.userData.s, up = brow * 0.0055 + f('inner') * 0.002 - (f('frown') + browDown * 0.6) * 0.003 + (s < 0 ? f('asym') * 0.0055 : 0);
      b.position.set(s * (0.031 - f('frown') * 0.0022), 0.1565 + up, 0.086); b.rotation.z = s * (-f('inner') * 0.28 + f('frown') * 0.22); });
    this.group.updateMatrixWorld(true);
  }
  withFace(q, name, k = 1) { const fc = FACES[name] || {}; const o = { ...q }; for (const key in fc) o[key] = (q[key] ?? 0) * (1 - k) + fc[key] * k; return o; }
  life(t, k = 1) {
    const b = Math.sin(t * 1.7 + this.blinkSeed) * 0.5 + 0.5;
    this.chest.scale.set(1 + 0.008 * b * k, 1 + 0.004 * b * k, 1 + 0.012 * b * k);
    this.head.rotation.x += D(1.2 * Math.sin(t * 0.9 + this.blinkSeed) * k); this.head.rotation.y += D(1.6 * Math.sin(t * 0.6 + 1.3 * this.blinkSeed) * k);
    this.spine.rotation.z += D(0.8 * Math.sin(t * 0.5 + this.blinkSeed) * k);
    const ph = (t + this.blinkSeed * 3) % 3.4; const bl = ph < 0.16 ? Math.sin(ph / 0.16 * Math.PI) : 0;
    if (bl > 0) this.lids.forEach((l) => (l.rotation.x = Math.max(l.rotation.x, D(-14 + 72 * bl * k))));
    this.group.updateMatrixWorld(true);
  }
  walk(ph, amt = 1, extra = {}) {
    const s = Math.sin(ph) * amt;
    this.pose({ hipL: [s * 26, 0, 2], hipR: [-s * 26, 0, 2], knL: Math.max(0, -Math.sin(ph + 0.6)) * 42 * amt + 5, knR: Math.max(0, Math.sin(ph + 0.6)) * 42 * amt + 5, shL: [-s * 18, 0, 5], shR: [s * 18, 0, 5], elL: 20, elR: 20, spine: [3, s * 4, 0], chest: [0, -s * 5, 0], ...extra });
    this.hips.position.y = 0.95 - Math.abs(Math.cos(ph)) * 0.016 * amt;
  }
  sit(extra = {}) { this.pose({ hipL: [86, 0, 6], hipR: [86, 0, 6], knL: 86, knR: 86, spine: [-8, 0, 0], chest: [6, 0, 0], ...extra }); this.hips.position.y = 0.5; }
  palmWorld(k, out = new THREE.Vector3()) { return this.hand[k].root.localToWorld(out.set(0, -0.06, 0.018)); }
  setBodyMaterial(m) { this.parts.forEach((p) => { if (p.parent !== this.head && p.parent?.parent !== this.head) p.material = m || this.mat; p.castShadow = !m; }); }
}
