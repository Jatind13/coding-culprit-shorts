// E01 · HOW AN AIRTAG FINDS A LOST BAG (Story 3D). Three places: the airport baggage hall at night (the bag, the
// cleaner), her living room (the owner on the sofa), the sky (the servers). One story: lost bag → whisper → a
// stranger's phone relays it, locked → Apple can't read it → her phone unlocks it → the cleaner never knew.
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { T } from './core/timing.js';
import { story, V3 } from './core/story.js';
import { Person, CAST_DATA } from './core/mh.js';
import * as P from './core/props.js';
import { airport, livingRoom, sky } from './core/sets.js';

export const CAST = { maya: 'cast/maya', ravi: 'cast/ravi' };
export function buildShots(E, cam) {
  const A = airport(E), R = livingRoom(E), K = sky(E);
  // ---------- cast
  const maya = new Person(CAST_DATA.maya, { skin: '#C99272', shirt: '#E8A33A', pants: '#2F3F66', hair: '#1E1410', hairStyle: 'long', shoes: '#F0F0F0' });
  const ravi = new Person(CAST_DATA.ravi, { skin: '#8A5A3C', shirt: '#3E6F9E', pants: '#2E3645', hair: '#141010', hairStyle: 'cap', cap: '#E2523F', sleeves: 'long', shoes: '#2B2B2B' });
  R.scene.add(maya.group); A.scene.add(ravi.group);
  // ---------- props: airport
  const bag = P.suitcase({ color: '#2F7DD1' }); A.scene.add(bag.group);
  const xbag = new THREE.Group(); A.scene.add(xbag);                        // the cutaway twin: front shell removed, glowing cut edge, what's inside
  { const M = P.mat('#2F7DD1', { roughness: 0.35, clearcoat: 0.8 }), lin = P.mat('#3B4150', { roughness: 0.9 }), t = 0.012, W2 = bag.w / 2, H = bag.h - 0.05, D2 = bag.d / 2, y0 = 0.05;
    const box = (w, h, d, x, y, z, m) => { const o = P.rbox(w, h, d, 0.005, m); o.position.set(x, y, z); xbag.add(o); return o; };
    box(bag.w, H, t, 0, y0 + H / 2, -D2, M); box(bag.w - 0.03, H - 0.03, 0.004, 0, y0 + H / 2, -D2 + 0.009, lin);
    for (const sx of [-1, 1]) { box(t, H, bag.d, sx * W2, y0 + H / 2, 0, M); box(0.004, H - 0.03, bag.d - 0.02, sx * (W2 - 0.009), y0 + H / 2, 0, lin); }
    box(bag.w, t, bag.d, 0, y0 + H, 0, M); box(bag.w, t, bag.d, 0, y0, 0, M);
    const cut = P.glow('#7FE3FF', 2.2);
    box(bag.w + 0.01, 0.01, 0.01, 0, y0 + H, D2, cut); box(bag.w + 0.01, 0.01, 0.01, 0, y0, D2, cut); for (const sx of [-1, 1]) box(0.01, H, 0.01, sx * W2, y0 + H / 2, D2, cut);
    [['#E8E2D4', 0.1], ['#D96C5A', 0.17], ['#4E8F6B', 0.24], ['#F1C75B', 0.31], ['#8C7AD9', 0.38]].forEach(([c, y], i) => { const cl = P.rbox(bag.w * 0.86, 0.065, bag.d * 0.8, 0.03, P.mat(c, { roughness: 0.95 })); cl.position.set((i % 2) * 0.012 - 0.006, y, -0.01); cl.rotation.y = (i - 2) * 0.03; xbag.add(cl); });
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.022, 16), P.mat('#1E2128')); wh.rotation.z = Math.PI / 2; wh.position.set(x * (W2 - 0.04), 0.026, z * (D2 - 0.04)); xbag.add(wh); } }
  const tag = P.airtag({ r: 0.016 }); tag.group.position.set(0.05, 0.44, 0.06); tag.group.rotation.set(Math.PI / 2 - 0.7, 0.3, 0); xbag.add(tag.group);
  const tagLight = new THREE.PointLight('#9FE6FF', 0.0, 0.6, 2); tagLight.position.set(0.05, 0.46, 0.12); xbag.add(tagLight);
  const RINGS = Array.from({ length: 5 }, () => P.pulseRing({ r: 1, color: '#8FE3FF', width: 0.06 })); RINGS.forEach((r) => A.scene.add(r));
  const cart = P.cleaningCart(); A.scene.add(cart.group);
  const pocketPhone = P.phone({ h: 0.15 }); ravi.putInPocket(pocketPhone.group, 0.15, 0.035);
  const phoneGlow = new THREE.PointLight('#7FD4FF', 0, 0.5, 2); pocketPhone.group.add(phoneGlow);
  const pin = new THREE.Group(); { const m = P.mat('#2F86FF', { emissive: new THREE.Color('#2F86FF'), emissiveIntensity: 0.5 }); const h = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), m); h.position.y = 0.06; const c = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 16), m); c.rotation.x = Math.PI; c.position.y = 0.025; const d = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), P.mat('#FFFFFF')); d.position.set(0, 0.06, 0.026); pin.add(h, c, d); } A.scene.add(pin);
  const envA = P.envelope({ s: 0.13 }); A.scene.add(envA.group);
  const ravX = P.xray('#9FDBFF');
  // ---------- props: room
  const myPhone = P.phone({ h: 0.15 }); R.scene.add(myPhone.group);
  const keyR = P.key({ s: 0.035 }); R.scene.add(keyR.group);
  const envR = P.envelope({ s: 0.06 }); R.scene.add(envR.group);
  // ---------- props: sky
  const towers = [[-0.6, -3.2, 2.8], [0.9, -4.2, 3.4], [-2.0, -5.0, 2.6]].map(([x, z, h]) => { const t = P.serverTower({ h, w: 0.9 }); t.group.position.set(x, -1.4, z); K.scene.add(t.group); return t; });
  const envK = P.envelope({ s: 0.5 }); K.scene.add(envK.group);
  const flash = new THREE.PointLight('#FF4A4A', 0, 4, 2); flash.position.set(-0.45, 0.9, -1.9); K.scene.add(flash);

  // ---------- where things are, as functions of film time
  const BELT = 0.18, bagU = (t) => (t < 14 ? 0.35 + BELT * t : 0.9 + BELT * (t - 16));
  const drop = (t) => { if (t > 1.2) return 0; const T1 = 0.5; if (t < T1) return 1.5 * (1 - (t / T1) ** 2); const u = (t - T1) / 0.7; return Math.abs(Math.sin(u * Math.PI * 2)) * 0.12 * (1 - u) ** 2; };
  const bagAt = (t) => { const [x, z] = A.along(bagU(t)); return V3(x, 0.345 + drop(t), z); };
  const tagWorld = (t) => { const b = bagAt(t), o = V3(0.05, 0.44, 0.06).applyAxisAngle(V3(0, 1, 0), 0.35); return b.add(o); };
  const RZ = 1.95, raviX = (t) => (t < 30 ? -2.3 + 0.85 * (t - 16.4) : 0.6 + 0.6 * (t - 34)), raviPh = (t) => (t < 30 ? (t - 16.4) * 4.1 : (t - 34) * 3.2);
  const MAYA = V3(-0.38, 0, 0.1);
  const PHONEHAND = { c: [0.3, 0.02, 0.03, 0.05, 0.07], sp: 0.05, op: 0.7 };
  const mayaPhonePose = (extra = {}) => ({ shR: [26, 0, -6], elR: 100, wrR: [-15, -70, 0], handR: PHONEHAND, shL: [20, 0, 8], elL: 72, handL: 'relaxed', head: [24, -6, 0], spine: [6, 0, 0], look: [0, 8], ...extra });
  const holdPhone = () => {
    const h = maya.headWorld(), chest = maya.bone('spine01').getWorldPosition(new THREE.Vector3());
    const fwd = V3(Math.sin(0.12), 0, Math.cos(0.12));
    const tgt = chest.clone().addScaledVector(fwd, 0.3).add(V3(-0.04, 0.02, 0));
    const n = h.clone().sub(tgt).normalize(), f0 = fwd.clone().add(V3(0, 0.6, 0)).normalize();
    maya.reach('R', tgt, { n, f: f0.addScaledVector(n, -f0.dot(n)).normalize() });
  };
  const setMayaPhone = (draw) => { maya.holdInPalm(myPhone.group, 'R', 0.02, 0.045); myPhone.draw(draw); };

  const raviPush = (t, face) => {
    ravi.walk(raviPh(t), 1, ravi.withFace({ shL: [45, 0, 8], shR: [45, 0, 8], elL: 35, elR: 35, handL: 'grip', handR: 'grip', spine: [8, 0, 0], head: [-4 + 3 * Math.sin(t * 5.2), 7 * Math.sin(t * 1.3), 4 * Math.sin(t * 2.6)] }, face)); ravi.life(t, 0.6);
      cart.group.position.set(raviX(t) + 0.62, 0, RZ); cart.group.rotation.y = 0; cart.handle.position.y = 0.98; cart.group.updateMatrixWorld(true);
      // both hands on the handle bar (it runs along z at x = cart - 0.35)
      for (const [s, dz] of [['L', -0.12], ['R', 0.12]]) ravi.reach(s, V3(raviX(t) + 0.62 - 0.35, 0.99, RZ + dz), { n: V3(0, -0.2, 0).add(V3(-1, 0, 0)).normalize(), f: V3(0, 0, dz > 0 ? 1 : -1) });

  };
  let mapDot = (t) => [0.48 + 0.1 * Math.sin(t * 0.6), 0.42 + 0.05 * Math.cos(t * 0.5)];
  const sets = {
    A: { ...A, reset(t) {
      A.setBelt(t, BELT); const b = bagAt(t); bag.group.position.copy(b); bag.group.rotation.set(t < 0.5 ? (0.5 - t) * 1.4 : Math.sin(seg(t, 0.5, 1.2) * 12) * 0.08 * (1 - seg(t, 0.5, 1.2)), 0.35, 0); xbag.position.copy(b); xbag.rotation.y = 0.35; bag.group.visible = true; xbag.visible = false;
      tagLight.intensity = 0; RINGS.forEach((r) => r.userData.set(0)); envA.group.visible = false; pin.visible = false; phoneGlow.intensity = 0;
      ravi.setBodyMaterial(null); pocketPhone.draw(() => {}); ravi.group.visible = true; cart.group.visible = true;
      ravi.group.position.set(raviX(t), 0, RZ); ravi.group.rotation.y = Math.PI / 2;
      raviPush(t, 'calm');
    } },
    R: { ...R, reset(t) {
      maya.group.position.copy(MAYA); maya.group.rotation.y = 0.12; maya.sit(mayaPhonePose()); maya.B.root.position.y = 0.52; maya.life(t, 0.8); holdPhone();
      keyR.group.visible = false; envR.group.visible = false;
      setMayaPhone((c, w, h) => P.drawMap(c, w, h, { dot: mapDot(t), pulse: (t * 1.2) % 1, label: 'Find My' }));
    } },
    K: { ...K, reset(t) { K.clouds.children.forEach((c, i) => (c.position.x += Math.sin(t * 0.1 + i) * 0.0)); towers.forEach((tw) => tw.lights.forEach((l, i) => l.material.emissive.set('#6FB8FF'))); flash.intensity = 0; envK.group.visible = true; envK.lock.set(1); } },
  };
  const { add, cue, cut, W, at, scr, tag: tagPill, arrow, warn, done, world } = story(E, cam, sets);
  const WT = (word, line, k = 0) => { const ws = T.words.filter((w) => w.line === line && w.w.toLowerCase().replace(/[^a-z']/g, '').startsWith(word)); return (ws[k] || ws[0]).s; };
  const ringsAt = (c, t, { every = 0.55, life = 1.6, r = 1.2 } = {}) => RINGS.forEach((ring, i) => { const k = ((t / every - i) % RINGS.length) * every / life; ring.position.copy(c); ring.lookAt(cam.position); ring.userData.r = r; ring.scale.setScalar(1); ring.userData.set(k >= 0 && k < 1 ? k : 0); ring.scale.multiplyScalar(r); });
  const camP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

  // ===== L0 · Her suitcase got lost in another city.  (cold open: the bag alone, circling an empty hall at night)
  add({ id: 'S01', at: 0, set: 'A', note: 'cold open: a lone blue suitcase rides the carousel through an empty night hall; low tracking shot',
    cam: (lt, d) => { const b = bagAt(lt), k = eio(lt / d); return { p: [b.x + lerp(1.0, 0.5, k), lerp(0.5, 0.75, k), b.z + lerp(1.7, 1.9, k)], l: [b.x - 0.1, 0.62 + Math.min(0.5, (b.y - 0.345) * 0.4), b.z], fov: 40 }; },
    focus: (lt) => bagAt(lt).add(V3(0, 0.3, 0)), aperture: 0.003,
    update(lt, d, t) { ravi.group.visible = false; cart.group.visible = false; } });
  // ===== L1 · But she watched it move on a map, from her sofa.
  const overPhone = (a, b) => (lt, d) => { const p = myPhone.group.position.clone(), hp = maya.headWorld().add(V3(0, 0.13, 0)), dir = hp.sub(p).normalize(), k = eio(lt / d), r = lerp(a, b, k); return { p: [p.x + dir.x * r + 0.05, p.y + dir.y * r, p.z + dir.z * r + 0.04], l: [p.x, p.y, p.z], fov: 34 }; };
  add({ id: 'S02', at: cut(1), set: 'R', whip: [0.14, 0], note: 'over her shoulder: her phone, the map dot moving',
    cam: overPhone(0.36, 0.28),
    focus: () => myPhone.group.position, aperture: 0.004,
    update(lt, d, t) { mapDot = (tt) => [0.35 + 0.3 * seg(tt, cut(1), cut(1) + 4), 0.5 - 0.12 * seg(tt, cut(1), cut(1) + 4)]; sets.R.reset(t); } });
  add({ id: 'S03', at: at('from', 1), set: 'R', cut: true, note: 'pull back: she is on her sofa at home, lamp on, calm',
    cam: (lt, d) => { const k = eo(lt / d); return { p: camP([0.3, 1.15, 1.8], [0.6, 1.3, 2.7], k), l: [MAYA.x, 0.85, MAYA.z], fov: 40 }; },
    focus: () => maya.headWorld(), aperture: 0.002,
    update(lt, d, t) { maya.pose(maya.withFace(maya.q, 'calm')); maya.B.root.position.y = 0.52; maya.life(t, 0.8); holdPhone(); } });
  // ===== L2 · Inside the bag was an AirTag. No GPS. No internet. No SIM.
  const tIn = 0.9;
  add({ id: 'S04', at: cut(2), set: 'A', whip: [-0.14, 0], note: 'camera rushes at the bag and through its shell: x-ray, clothes, a glowing AirTag',
    cam: (lt, d) => { const tw = tagWorld(cut(2) + lt), k = eio(seg(lt, 0, tIn)), k2 = eo(seg(lt, tIn, d)); const fw = V3(Math.sin(0.35), 0, Math.cos(0.35)); const far = [tw.x + fw.x * 1.6 + 0.4, 0.95, tw.z + fw.z * 1.6], near = [tw.x + fw.x * 1.0 + 0.05, tw.y + 0.2, tw.z + fw.z * 1.0], end = [tw.x + fw.x * 0.85 + 0.08, tw.y + 0.16, tw.z + fw.z * 0.85]; return { p: lt < tIn ? camP(far, near, k) : camP(near, end, k2), l: [tw.x, tw.y, tw.z], fov: 38 }; },
    focus: (lt) => tagWorld(cut(2) + lt), aperture: 0.004, look: { exposure: 1.0 },
    update(lt, d, t) { ravi.group.visible = false; cart.group.visible = false; const x = lt > tIn - 0.15; bag.group.visible = !x; xbag.visible = x; tagLight.intensity = 0; world.whip = lt > tIn - 0.15 && lt < tIn + 0.1 ? [0, 0.09] : world.whip; } });
  const tGPS = WT('gps', 2), tNET = WT('internet', 2), tSIM = WT('sim', 2);
  add({ id: 'S05', at: tGPS - 0.35, set: 'A', note: 'macro: the AirTag turning in the open bag; NO GPS · NO INTERNET · NO SIM stack up on their words',
    cam: (lt, d) => { const tw = tagWorld(tGPS - 0.35 + lt), a = 0.15 + lt * 0.12; return { p: [tw.x + Math.sin(a) * 0.3, tw.y + 0.08, tw.z + Math.cos(a) * 0.3], l: [tw.x, tw.y - 0.02, tw.z], fov: 32 }; },
    focus: (lt) => tagWorld(tGPS - 0.35 + lt), aperture: 0.005,
    update(lt, d, t) { ravi.group.visible = false; cart.group.visible = false; bag.group.visible = false; xbag.visible = true; tagLight.intensity = 0; },
    overlay(lt, d, t) { [[tGPS, 'NO GPS'], [tNET, 'NO INTERNET'], [tSIM, 'NO SIM']].forEach(([tw, s], i) => warn(s, 540, 470 + i * 110, seg(t, tw - 0.05, tw + 0.2))); } });
  // ===== L3 · So how does it know where it is? It doesn't.
  const tDoesnt = WT("doesn't", 3, 0) > WT('does', 3) + 0.3 ? WT("doesn't", 3) : T.lines[3].end - 0.55;
  add({ id: 'S06', at: cut(3), set: 'R', whip: [0.14, 0], note: 'her face, puzzled, looking at the dot',
    cam: (lt, d) => { const hp = maya.headWorld().add(V3(0, 0.12, 0)), k = eio(lt / d); return { p: [hp.x + lerp(0.22, 0.14, k), hp.y - 0.16, hp.z + lerp(1.0, 0.85, k)], l: [hp.x, hp.y - 0.08, hp.z], fov: 30 }; },
    focus: () => maya.headWorld().add(V3(0, 0.12, 0.1)), aperture: 0.004,
    update(lt, d, t) { const k = eio(seg(lt, 0, d * 0.8)); maya.pose(maya.withFace(maya.withFace({ ...maya.q, spine: [lerp(4, 9, k), 0, 0], head: [lerp(2, 7, k), lerp(-4, -12, k), lerp(2, 9, k)] }, 'worry', 0.5), 'puzzled', 0.55 + 0.45 * k)); maya.B.root.position.y = 0.52; maya.life(t, 0.6); holdPhone(); setMayaPhone((c, w, h) => P.drawMap(c, w, h, { dot: [0.6, 0.38], pulse: (t * 1.2) % 1, label: 'Find My' })); } });
  add({ id: 'S07', at: tDoesnt - 0.15, set: 'A', cut: true, note: "IT DOESN'T: the AirTag sitting dark and still in the bag, silence",
    cam: (lt, d) => { const tw = tagWorld(tDoesnt + lt); return { p: [tw.x + 0.02, tw.y + 0.16, tw.z + 0.3], l: [tw.x, tw.y, tw.z], fov: 30 }; },
    focus: (lt) => tagWorld(tDoesnt + lt), aperture: 0.005, look: { exposure: 0.7 },
    update() { ravi.group.visible = false; cart.group.visible = false; bag.group.visible = false; xbag.visible = true; tagLight.intensity = 0; } });
  // ===== L4 · It just whispers a tiny Bluetooth signal, again and again.
  add({ id: 'S08', at: cut(4), set: 'A', note: 'the AirTag breathes out rings of light (a whisper), close',
    cam: (lt, d) => { const tw = tagWorld(cut(4) + lt), k = eio(lt / d); return { p: [tw.x + lerp(0.12, 0.3, k), tw.y + lerp(0.08, 0.22, k), tw.z + lerp(0.32, 0.75, k)], l: [tw.x, tw.y, tw.z], fov: 36 }; },
    focus: (lt) => tagWorld(cut(4) + lt), aperture: 0.004,
    update(lt, d, t) { ravi.group.visible = false; cart.group.visible = false; bag.group.visible = false; xbag.visible = true; tagLight.intensity = 0.03 + 0.05 * (0.5 + 0.5 * Math.sin(t * 11)); ringsAt(tagWorld(t), lt, { every: 0.45, life: 1.2, r: 0.5 }); } });
  add({ id: 'S09', at: at('again', 4, -0.25), set: 'A', note: 'wide: the rings roll out of the bag across the empty hall',
    cam: (lt, d) => { const b = bagAt(at('again', 4) + lt), k = eio(lt / d); return { p: [b.x + lerp(1.6, 2.4, k), lerp(1.6, 2.2, k), b.z + lerp(3.2, 4.2, k)], l: [b.x, 0.7, b.z], fov: 44 }; },
    focus: (lt) => bagAt(at('again', 4) + lt), aperture: 0.0015,
    update(lt, d, t) { ravi.group.visible = false; cart.group.visible = false; ringsAt(tagWorld(t), lt, { every: 0.4, life: 2.0, r: 3.2 }); tagLight.intensity = 0; } });
  // ===== L5 · Then a cleaner walks past, with an iPhone in his pocket.
  add({ id: 'S10', at: cut(5), set: 'A', whip: [0.14, 0], note: 'the cleaner walks into frame pushing his cart, whistling; the rings keep rolling',
    cam: (lt, d) => { const x = raviX(cut(5) + lt); return { p: [x + 0.2, 1.25, RZ + 2.4], l: [x + 0.2, 1.0, RZ], fov: 40 }; },
    focus: (lt) => V3(raviX(cut(5) + lt), 1.2, RZ),
    update(lt, d, t) { raviPush(t, 'whistle'); ringsAt(tagWorld(t), lt, { every: 0.45, life: 2.2, r: 3.4 }); } });
  add({ id: 'S11', at: at('with', 5), set: 'A', note: 'tracking behind him at hip height: a phone in his back pocket',
    cam: (lt, d) => { const x = raviX(at('with', 5) + lt); const pp = pocketPhone.group.getWorldPosition(new THREE.Vector3()); return { p: [pp.x - 1.0, 1.25, pp.z + 0.95], l: [pp.x + 0.1, pp.y + 0.12, pp.z], fov: 38 }; },
    focus: () => pocketPhone.group.getWorldPosition(new THREE.Vector3()), aperture: 0.004,
    update(lt, d, t) { raviPush(t, 'whistle'); ringsAt(tagWorld(t), lt, { every: 0.45, life: 2.2, r: 3.4 }); } });
  // ===== L6 · His phone hears the whisper, adds its own location, and locks it with a key only she has.
  const xrayPocket = (t, glow) => { ravi.setBodyMaterial(ravX);  phoneGlow.intensity = glow; pocketPhone.draw((c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h * 0.6); g.addColorStop(0, `rgba(140,220,255,${0.9 * glow})`); g.addColorStop(1, 'rgba(10,20,40,1)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }); };
  const pocketCam = (t0, a = [-0.3, 0.05, 0.45], b = [-0.24, 0.08, 0.36]) => (lt, d) => { const pp = pocketPhone.group.getWorldPosition(new THREE.Vector3()), k = eio(lt / d); return { p: [pp.x + lerp(a[0], b[0], k), pp.y + lerp(a[1], b[1], k), pp.z + lerp(a[2], b[2], k)], l: [pp.x, pp.y + 0.02, pp.z], fov: 34 }; };
  add({ id: 'S12', at: cut(6), set: 'A', note: 'x-ray: the rings reach the phone in his pocket and it lights up from inside',
    cam: pocketCam(cut(6)), focus: () => pocketPhone.group.getWorldPosition(new THREE.Vector3()), aperture: 0.004,
    update(lt, d, t) { const tH = W('whisper', 6); ringsAt(tagWorld(t), lt, { every: 0.45, life: 2.2, r: 3.4 }); xrayPocket(t, eo(seg(lt, tH - 0.6, tH))); } });
  const tAdds = at('adds', 6), tLocks = at('locks', 6);
  const envPos = () => pocketPhone.group.getWorldPosition(new THREE.Vector3()).add(V3(-0.12, 0.3, 0.1));
  add({ id: 'S13', at: tAdds, set: 'A', note: 'a blue location pin pops out of the phone and drops into an envelope',
    cam: (lt, d) => { const pp = envPos(), k = eio(lt / d); return { p: [pp.x + lerp(-0.45, -0.35, k), pp.y + 0.05, pp.z + lerp(0.55, 0.45, k)], l: [pp.x, pp.y - 0.08, pp.z], fov: 36 }; },
    focus: () => envPos(), aperture: 0.004, look: { exposure: 0.8 },
    update(lt, d, t) { xrayPocket(t, 1); const pp = pocketPhone.group.getWorldPosition(new THREE.Vector3()), e = envPos(); envA.group.visible = true; envA.group.position.copy(e); envA.group.lookAt(cam.position); envA.group.scale.setScalar(eob(seg(lt, 0.0, 0.35)) + 0.001); envA.lock.set(0);
      const u = seg(lt, 0.1, 0.9); pin.visible = u < 1; pin.position.copy(pp).lerp(e, eio(u)).add(V3(0, Math.sin(u * Math.PI) * 0.22, 0)); pin.scale.setScalar(0.9 * (1 - 0.4 * u)); },
    overlay(lt) { tagPill('its own location', envPos(), 170, -170, seg(lt, 0.9, 1.2)); } });
  add({ id: 'S14', at: tLocks, set: 'A', note: 'the padlock snaps shut (gold glint); "only she has the key"',
    cam: (lt, d) => { const e = envPos(), k = eio(lt / d); return { p: [e.x - 0.18, e.y + 0.03, e.z + lerp(0.36, 0.28, k)], l: [e.x, e.y, e.z], fov: 32 }; },
    focus: () => envPos(), aperture: 0.004,
    update(lt, d, t) { xrayPocket(t, 1); envA.group.visible = true; envA.group.position.copy(envPos()); envA.group.lookAt(cam.position); envA.group.scale.setScalar(1); envA.lock.set(eob(seg(lt, 0.15, 0.4))); },
    overlay(lt, d, t) { const tS = W('she', 6) - (tLocks - cut(6)); tagPill('only she has the key', envPos(), 0, 260, seg(lt, tS - 0.3, tS)); } });
  cue(tLocks + 0.4, 'pop', { db: -4 }); cue(0.5, 'thud', { db: -2 });
  // ===== L7 · It sends that to Apple, and Apple can't open it either.
  const ENV0 = V3(0.1, -1.8, 0.6), ENV1 = V3(-0.45, 0.7, -2.4);
  const envK_at = (lt, d) => { const u = eio(seg(lt, 0, d)); return ENV0.clone().lerp(ENV1, u).add(V3(Math.sin(u * 3) * 0.2, 0, 0)); };
  const tCant = at("can't", 7, -0.25);
  add({ id: 'S15', at: cut(7), set: 'K', whip: [0, -0.16], note: 'the locked envelope rises through the clouds to white server towers',
    cam: (lt, d) => { const e = envK_at(lt, tCant - cut(7)), k = eio(lt / d); return { p: [e.x + 0.5, e.y + 0.35, e.z + lerp(2.4, 2.0, k)], l: [e.x, e.y + 0.25, e.z - 0.6], fov: 44 }; },
    focus: (lt) => envK_at(lt, tCant - cut(7)),
    update(lt, d, t) { const e = envK_at(lt, tCant - cut(7)); envK.group.position.copy(e); envK.group.rotation.set(-0.1, Math.sin(lt * 2) * 0.3, Math.sin(lt * 3) * 0.1); } });
  add({ id: 'S16', at: tCant, set: 'K', note: "Apple tries: the lock holds, the tower's lights flash red, CAN'T READ IT",
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.5, 0.8, k), 1.05, lerp(-0.2, 0.2, k)], l: [-0.45, 0.85, -2.6], fov: 42 }; },
    focus: () => ENV1,
    update(lt, d, t) { envK.group.position.copy(ENV1); const sh = seg(lt, 0.25, 1.0) * (1 - seg(lt, 1.0, 1.3)); envK.group.rotation.set(-0.1, 0.2 + Math.sin(lt * 40) * 0.12 * sh, Math.sin(lt * 35) * 0.08 * sh); const red = lt > 0.3 && Math.sin(lt * 14) > 0; towers[0].lights.forEach((l) => l.material.emissive.set(red ? '#FF4A4A' : '#6FB8FF')); flash.intensity = red ? 3 : 0; },
    overlay(lt, d) { warn("CAN'T READ IT", 540, 520, seg(lt, 0.35, 0.6)); } });
  cue(tCant + 0.35, 'thud', { db: -5 });
  // ===== L8 · Her phone holds the key. It unlocks the message, and the bag appears on the map.
  const phoneCam = (a, b) => overPhone(a, b);
  const keyPos = () => myPhone.group.localToWorld(V3(0, 0.0, 0.05));
  add({ id: 'S17', at: cut(8), set: 'R', whip: [0.14, 0], note: 'her phone: a gold key rises out of the screen',
    cam: phoneCam(0.4, 0.32), focus: () => myPhone.group.position, aperture: 0.004,
    update(lt, d, t) { keyR.group.visible = true; const k = eob(seg(lt, 0.2, 0.7)); keyR.group.position.copy(myPhone.group.localToWorld(V3(0, 0, 0.02 + 0.06 * k))); keyR.group.quaternion.copy(myPhone.group.quaternion); keyR.group.rotateZ(Math.sin(t * 3) * 0.2); keyR.group.scale.setScalar(0.001 + k); setMayaPhone((c, w, h) => { P.drawMap(c, w, h, { label: 'Find My' }); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, w, h); }); } });
  const tUnl = at('unlocks', 8), tApp = WT('appears', 8);
  add({ id: 'S18', at: tUnl, set: 'R', note: 'the envelope drops in, the key turns, the lock pops, a red pin drops on the map',
    cam: phoneCam(0.34, 0.27), focus: () => myPhone.group.position, aperture: 0.004,
    update(lt, d, t) { const e = keyPos().add(V3(0, 0.02, 0)), u = eo(seg(lt, 0.0, 0.5)); envR.group.visible = lt < 1.2; envR.group.position.copy(e).add(V3(0, (1 - u) * 0.3, 0)); envR.group.quaternion.copy(myPhone.group.quaternion); envR.lock.set(1 - eob(seg(lt, 0.6, 0.85))); envR.group.scale.setScalar(1 - seg(lt, 0.9, 1.2) + 0.001);
      keyR.group.visible = lt < 0.7; keyR.group.position.copy(keyPos()); keyR.group.quaternion.copy(myPhone.group.quaternion);
      const pk = seg(t, tApp - 0.35, tApp + 0.1); setMayaPhone((c, w, h) => P.drawMap(c, w, h, { label: 'Find My', pin: pk > 0 ? [0.55, 0.5, eob(pk)] : null })); } });
  cue(tUnl + 0.75, 'pop', { db: -4 });
  add({ id: 'S19', at: tApp + 0.15, set: 'R', note: 'her face: relief, a smile',
    cam: (lt, d) => { const hp = maya.headWorld().add(V3(0, 0.1, 0)), k = eio(lt / d); return { p: [hp.x + 0.3, hp.y - 0.16, hp.z + lerp(1.05, 0.9, k)], l: [hp.x, hp.y - 0.09, hp.z], fov: 32 }; },
    focus: () => maya.headWorld().add(V3(0, 0.1, 0.1)), aperture: 0.003,
    update(lt, d, t) { const g = seg(lt, 0, 0.35), r = eo(seg(lt, 0.35, 0.9)), sm = eo(seg(lt, 0.8, 1.5)); const fq = maya.withFace(maya.withFace(maya.withFace({ ...maya.q, spine: [lerp(4, 10, r), 0, 0], head: [lerp(-4, 4, r), -6, lerp(0, -4, r)] }, 'surprise', 1 - r), 'relief', r * (1 - sm)), 'happy', sm); maya.pose(fq); void g; maya.B.root.position.y = 0.52; maya.life(t, 0.6); holdPhone(); setMayaPhone((c, w, h) => P.drawMap(c, w, h, { label: 'Find My', pin: [0.55, 0.5, 1] })); } });
  // ===== L9 · And the cleaner? He never even knew he helped.
  add({ id: 'S20', at: cut(9), set: 'A', whip: [-0.14, 0], note: 'back in the hall: the cleaner strolls away whistling; the camera rises and lets him go',
    cam: (lt, d) => { const x = raviX(cut(9) + lt), k = eio(lt / d); return { p: [x - lerp(0.6, 1.6, k), lerp(1.4, 2.8, k), RZ + lerp(1.6, 3.6, k)], l: [x + 0.4, lerp(1.2, 0.7, k), RZ], fov: 40 }; },
    focus: (lt) => V3(raviX(cut(9) + lt), 1.2, RZ),
    update(lt, d, t) { raviPush(t, 'whistle'); } });

  return done();
}
