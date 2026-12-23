// D10 · PASSKEYS: A LOGIN WITH NO PASSWORD TO STEAL · Story 3D. Ravi at his desk (laptop + phone), the data world
// (his giant phone holding the private key, the website's booth holding the public key, the challenge, the fake site).
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { T } from './core/timing.js';
import { story, V3 } from './core/story.js';
import { Person, CAST_DATA } from './core/mh.js';
import * as P from './core/props.js';
import { office, dataVoid, slab, bigKey, bigLock, booth, link, holdUp, ui } from './core/places.js';

export const CAST = { ravi: 'cast/ravi' };
export function buildShots(E, cam) {
  const O = office(E, { wall: '#DCE6EE', accent: '#E07A5F' }), D = dataVoid(E, { bg: '#0B1A24', grid: '#19C2A0' });
  const ravi = new Person(CAST_DATA.ravi, { skin: '#8A5A3C', shirt: '#3E6F9E', pants: '#2E3645', hair: '#141010', hairStyle: 'cap', cap: '#F2B53A', sleeves: 'long', shoes: '#2B2B2B' });
  O.scene.add(ravi.group);
  const ph = P.phone({ h: 0.15 }); O.scene.add(ph.group);
  const lap = O.laptop;
  // ---------- data world
  const BIG = P.phone({ h: 1.3 }); BIG.group.position.set(-0.75, 0.95, 0); BIG.group.rotation.y = 0.35; D.scene.add(BIG.group);
  BIG.draw((c, w, h) => { ui.bg(c, w, h, '#0E1E2A'); ui.text(c, 'RAVI', w / 2, h * 0.12, { size: 44, color: '#9CF2E0' }); c.strokeStyle = '#19C2A0'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, h * 0.62, 70, 0, 7); c.stroke(); ui.text(c, 'secure chip', w / 2, h * 0.84, { size: 30, color: '#6FA79B', weight: 600 }); });
  const KEY = bigKey({ color: '#F2B53A', s: 0.42 }); D.scene.add(KEY.group);
  const LOCK = bigLock({ color: '#4FB3FF', s: 0.36 }); D.scene.add(LOCK.group);
  const SITE = booth('mybank.example', { color: '#2F86FF', w: 1.0, h: 0.85 }); SITE.group.position.set(0.8, 0, -0.5); SITE.group.rotation.y = -0.35; D.scene.add(SITE.group);
  const FAKE = booth('rnybank.example', { color: '#E5363F', w: 1.0, h: 0.85 }); FAKE.group.position.set(0.8, 0, -0.5); FAKE.group.rotation.y = -0.35; D.scene.add(FAKE.group);
  const CH = slab('CHALLENGE  7f3a91', { w: 0.95, h: 0.2, color: '#141821', fg: '#FFD84A', font: '800 70px JetBrains Mono, monospace' }); D.scene.add(CH.group);
  const wire = link('#19C2A0', 0.01); D.scene.add(wire.mesh);
  const check = P.worldText('✓', { size: 0.45, color: '#3BE37A', font: '900 140px Inter' }); D.scene.add(check);
  const cross = P.worldText('✕', { size: 0.45, color: '#FF4D5E', font: '900 140px Inter' }); D.scene.add(cross);
  const spill = Array.from({ length: 6 }, () => { const l = bigLock({ color: '#4FB3FF', s: 0.26 }); D.scene.add(l.group); return l; });
  const cacheTxt = new Map(); const setTxt = (s, txt, col) => { const k = txt + (col || ''); if (cacheTxt.get(s) !== k) { cacheTxt.set(s, k); s.set(txt, col); } };

  const WT = (word, line, k = 0) => { const ws = T.words.filter((w) => w.line === line && w.w.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word)); return (ws[k] || ws[0] || { s: T.lines[line].start }).s; };
  const Ls = (i) => T.lines[i].start;
  const camP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const PHONEP = V3(-0.75, 0.95, 0.05), SITETOP = V3(0.8, 1.35, -0.45), LOCKHOME = SITETOP.clone().add(V3(0, 0.25, 0));
  // ---------- Ravi at the desk, phone in his right hand
  const raviDesk = (t, face = 'calm', k = 1, extra = {}) => {
    ravi.group.position.set(0, 0, 0.02); ravi.group.rotation.y = 0;
    ravi.sit(ravi.withFace({ shL: [30, 0, 10], elL: 70, handL: 'relaxed', shR: [26, 0, -6], elR: 100, wrR: [-15, -70, 0], handR: { c: [0.3, 0.02, 0.03, 0.05, 0.07], sp: 0.05, op: 0.7 }, spine: [8, 0, 0], head: [10, 0, 0], look: [0, 14], ...extra }, face, k));
    ravi.B.root.position.y = 0.56; ravi.life(t, 0.7); ravi.group.updateMatrixWorld(true); holdUp(ravi, ph, 'R', { dist: 0.32, up: 0.0 });
    const kp = lap.group.localToWorld(lap.keysAt('L').clone()); kp.y += 0.03; ravi.reach('L', kp, { n: V3(0, -1, 0.15).normalize(), f: V3(0, 0, 1) });
  };
  const lapScreen = (kind) => lap.draw((c, w, h) => { ui.bg(c, w, h, '#F4F6FA'); ui.box(c, 0, 0, w, 60, '#2B2F3A', 0); ui.text(c, 'mybank.example', w / 2, 30, { size: 26, color: '#C9CDD3', weight: 600 });
    if (kind === 'sign') { ui.text(c, 'Sign in', w / 2, 150, { size: 56, weight: 900 }); ui.box(c, w * 0.22, 230, w * 0.56, 90, '#14171F', 45); ui.text(c, 'Use passkey', w / 2, 275, { size: 38, color: '#FFFFFF' }); ui.text(c, 'No password needed', w / 2, 380, { size: 30, color: '#5A6372', weight: 600 }); }
    if (kind === 'in') { ui.text(c, 'Welcome back,', w / 2, 190, { size: 50, weight: 800 }); ui.text(c, 'Ravi ✓', w / 2, 270, { size: 70, weight: 900, color: '#1E9E5A' }); } });
  const phoneScreen = (kind, t = 0) => ph.draw((c, w, h) => { ui.bg(c, w, h, '#0E1E2A');
    if (kind === 'touch' || kind === 'signed') { ui.text(c, 'mybank.example', w / 2, 110, { size: 30, color: '#9CF2E0', weight: 700 }); ui.text(c, 'Sign in?', w / 2, 170, { size: 40, color: '#FFFFFF' });
      const cx = w / 2, cy = h * 0.6; c.strokeStyle = kind === 'signed' ? '#3BE37A' : '#19C2A0'; c.lineWidth = 6; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(cx, cy, 22 + i * 14, Math.PI * (1.1 + i * 0.03), Math.PI * (1.9 - i * 0.03)); c.stroke(); c.beginPath(); c.arc(cx, cy + 10, 22 + i * 14, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); }
      ui.text(c, kind === 'signed' ? 'Signed ✓' : 'Touch the sensor', w / 2, h * 0.86, { size: 34, color: kind === 'signed' ? '#3BE37A' : '#FFFFFF' }); }
    else { ui.text(c, 'Passkey', w / 2, h * 0.45, { size: 50, color: '#9CF2E0' }); } });
  // ---------- data world timeline
  const tTwo = WT('two', 1), tNever = WT('never', 2), tPub = WT('public', 3), tCh = WT('challenge', 4), tSigns = WT('signs', 5), tChecks = WT('checks', 6), tMatch = WT('matches', 6);
  const tFake = WT('fake', 7), tHack = WT('hacked', 8), tCant = WT("can't", 8);
  const applyData = (t) => {
    const twist = t > Ls(7) - 0.2, hack = t > Ls(8) - 0.2;
    BIG.group.position.copy(PHONEP).add(V3(0, Math.sin(t * 1.3) * 0.02, 0));
    // the two keys are born at the phone, then the key goes in and the lock goes to the site
    const born = eob(seg(t, tTwo - 0.2, tTwo + 0.3)), inK = eio(seg(t, tNever - 0.4, tNever + 0.3)), go = eio(seg(t, tPub - 0.3, tPub + 0.7));
    KEY.group.visible = born > 0.01 && inK < 0.98; KEY.group.scale.setScalar(Math.max(0.01, born * (1 - inK * 0.7))); KEY.group.position.copy(PHONEP).add(V3(lerp(-0.1, 0, inK), lerp(0.9, 0.2, inK), lerp(0.45, 0.05, inK))); KEY.group.rotation.set(0, t * 1.5, 0.3);
    LOCK.group.visible = born > 0.01 && !twist; LOCK.group.scale.setScalar(Math.max(0.01, born)); const lp = PHONEP.clone().add(V3(0.45, 0.75, 0.4)).lerp(LOCKHOME, go); lp.y += Math.sin(go * Math.PI) * 0.35; LOCK.group.position.copy(lp); LOCK.group.rotation.set(0, -0.35 + Math.sin(t * 2) * 0.1, 0);
    // challenge: site → phone, signed at the phone, back to the site
    let chP = null, chTxt = 'CHALLENGE  7f3a91', chCol = '#FFD84A';
    if (!twist && t > tCh - 0.3 && t < tMatch + 0.8) {
      const a = eio(seg(t, tCh - 0.3, tCh + 0.9)), b = eio(seg(t, tChecks - 0.6, tChecks + 0.2));
      chP = SITETOP.clone().add(V3(-0.2, -0.3, 0.4)).lerp(PHONEP.clone().add(V3(0.15, 0.1, 0.55)), a).lerp(SITETOP.clone().add(V3(-0.2, -0.3, 0.4)), b);
      if (t > tSigns + 0.2) { chTxt = 'SIGNED ✓  a91c…'; chCol = '#3BE37A'; }
    }
    if (twist && !hack) { const a = eio(seg(t, tFake - 0.8, tFake - 0.1)); chP = SITETOP.clone().add(V3(-0.2, -0.3, 0.4)).lerp(PHONEP.clone().add(V3(0.15, 0.1, 0.55)), a); chTxt = 'CHALLENGE  ??'; chCol = '#FF9AA2'; }
    CH.group.visible = !!chP; if (chP) { CH.group.position.copy(chP); CH.group.rotation.set(0, 0, Math.sin(t * 4) * 0.04); setTxt(CH, chTxt, chCol); }
    wire.mesh.visible = false;
    SITE.group.visible = !twist || hack; FAKE.group.visible = twist && !hack;
    SITE.lamp.material.emissiveIntensity = t > tMatch - 0.1 && !twist ? 2 : 0; SITE.lamp.material.emissive.set(hack ? '#FF4D5E' : '#3BE37A'); if (hack) SITE.lamp.material.emissiveIntensity = 1.5 + Math.sin(t * 20);
    SITE.group.position.set(0.8 + (hack ? Math.sin(t * 40) * 0.01 : 0), 0, -0.5);
    check.visible = !twist && t > tMatch - 0.1 && t < Ls(7) - 0.2; check.position.copy(SITETOP).add(V3(-0.35, 0.05, 0.5)); check.scale.setScalar(eob(seg(t, tMatch - 0.1, tMatch + 0.3)) + 0.01);
    cross.visible = twist && !hack && t > tFake - 0.1; cross.position.copy(PHONEP).add(V3(0.3, 0.35, 0.6)); cross.scale.setScalar(eob(seg(t, tFake - 0.1, tFake + 0.3)) + 0.01);
    spill.forEach((l, i) => { const k = seg(t, tHack + i * 0.12, tHack + 0.9 + i * 0.12); l.group.visible = hack && k > 0; const a = i * 1.05 - 2.6; l.group.position.set(0.8 + Math.cos(a) * 0.55 * eo(k), 0.18 + Math.sin(k * Math.PI) * 0.9, -0.5 + 1.1 * eo(k)); l.group.rotation.set(k * 4, k * 3 + i, 0); });
  };
  const sets = {
    O: { ...O, reset(t) { raviDesk(t); lapScreen('sign'); phoneScreen('idle'); } },
    D: { ...D, reset(t) { applyData(t); } },
  };
  const { add, cut, tag, warn, done } = story(E, cam, sets);
  const head = (p, dy = 0.1) => p.headWorld().add(V3(0, dy, 0));
  const SCR = () => lap.lid.localToWorld(V3(0, 0.12, 0));
  const overShoulder = (a, b) => (lt, d) => { const s = SCR(), k = eio(lt / d); return { p: [s.x + lerp(a[0], b[0], k), s.y + lerp(a[1], b[1], k), s.z + lerp(a[2], b[2], k)], l: [s.x, s.y, s.z], fov: 34 }; };
  const deskFace = (a, b, ly = 1.2) => (lt, d) => { const k = eio(lt / d); return { p: camP(a, b, k), l: [0, ly, 0.1], fov: 32 }; };
  const voidCam = (a, b, l, fov = 40) => (lt, d) => { const k = eio(lt / d); return { p: camP(a, b, k), l, fov }; };

  // ===== L0 · Ravi logs in with no password at all, so there's nothing to steal.
  add({ id: 'S01', at: 0, set: 'O', note: 'cold open: across the desk, Ravi with his phone, laptop says USE PASSKEY',
    cam: deskFace([0.6, 1.5, 1.9], [0.35, 1.45, 1.5]), focus: () => head(ravi, 0), aperture: 0.003,
    update(lt, d, t) { raviDesk(t, 'calm'); } });
  add({ id: 'S02', at: WT('nothing', 0) - 0.3, set: 'O', whip: [0.14, 0], note: 'the screen: no password box at all',
    cam: overShoulder([0.34, 0.44, -0.66], [0.3, 0.4, -0.58]), focus: SCR, aperture: 0.004,
    update(lt, d, t) { raviDesk(t, 'calm'); },
    overlay(lt, d, t) { warn('NOTHING TO STEAL', 540, 300, seg(lt, 0.2, 0.5)); } });
  // ===== L1 · When he made his passkey, his phone made two keys.
  add({ id: 'S03', at: cut(1), set: 'D', whip: [-0.14, 0], note: 'inside: his giant phone; two keys pop out of it, a gold key and a blue lock',
    cam: voidCam([0.1, 1.7, 3.9], [-0.1, 1.65, 3.4], [-0.45, 1.45, 0.2]), focus: () => PHONEP, aperture: 0.0015,
    overlay(lt, d, t) { tag('PRIVATE', KEY.group.position, -150, -120, seg(t, tTwo + 0.3, tTwo + 0.6)); tag('PUBLIC', LOCK.group.position, 120, -120, seg(t, tTwo + 0.5, tTwo + 0.8)); } });
  // ===== L2 · The private key never leaves his phone.
  add({ id: 'S04', at: cut(2), set: 'D', note: 'the gold key sinks into the phone',
    cam: voidCam([-0.3, 1.5, 2.2], [-0.5, 1.3, 1.8], [-0.75, 1.1, 0.05], 38), focus: () => PHONEP, aperture: 0.002,
    overlay(lt, d, t) { warn('NEVER LEAVES', 540, 300, seg(t, tNever - 0.05, tNever + 0.25)); } });
  // ===== L3 · The website only gets the public key, which can check his signature, but can't make one.
  add({ id: 'S05', at: cut(3), set: 'D', note: 'the blue lock arcs over to the website booth and sits above it',
    cam: voidCam([0.0, 1.8, 3.6], [0.35, 1.6, 3.0], [0.4, 1.15, -0.2], 42), focus: () => SITETOP, aperture: 0.0015,
    overlay(lt, d, t) { const tC = WT('check', 3), tM = WT("can't", 3); tag('CAN CHECK', LOCKHOME, 0, -150, seg(t, tC - 0.1, tC + 0.2) * (1 - seg(t, tM - 0.2, tM))); tag("CAN'T SIGN", LOCKHOME, 0, -150, seg(t, tM - 0.1, tM + 0.2)); } });
  // ===== L4 · To log in, the site sends him a random challenge.
  add({ id: 'S06', at: cut(4), set: 'D', whip: [0.14, 0], note: 'a random challenge flies from the site to his phone',
    cam: voidCam([0.1, 1.5, 3.4], [-0.2, 1.4, 3.0], [0, 1.15, 0], 42), focus: () => CH.group.position, aperture: 0.0015 });
  // ===== L5 · He touches the sensor, and his phone signs it.
  add({ id: 'S07', at: cut(5), set: 'O', whip: [-0.14, 0], note: 'his thumb on the phone: fingerprint',
    cam: (lt, d) => { const p = ph.group.position, k = eio(lt / d); return { p: [p.x + lerp(0.25, 0.18, k), p.y + 0.18, p.z + lerp(0.32, 0.26, k)], l: [p.x, p.y, p.z], fov: 34 }; },
    focus: () => ph.group.position, aperture: 0.004,
    update(lt, d, t) { raviDesk(t, 'focus'); phoneScreen(t > tSigns ? 'signed' : 'touch', t); } });
  add({ id: 'S08', at: tSigns - 0.1, set: 'D', whip: [0.14, 0], note: 'the challenge turns green: SIGNED',
    cam: voidCam([-0.2, 1.3, 1.9], [-0.25, 1.25, 1.7], [-0.6, 1.05, 0.6], 38), focus: () => CH.group.position, aperture: 0.002 });
  // ===== L6 · The site checks the signature with his public key. It matches. He's in.
  add({ id: 'S09', at: cut(6), set: 'D', note: 'the signed slip flies back, the blue lock checks it: ✓',
    cam: voidCam([0.6, 1.5, 2.8], [0.5, 1.45, 2.4], [0.6, 1.2, -0.2], 40), focus: () => SITETOP, aperture: 0.0015 });
  add({ id: 'S10', at: T.lines[6].end - 0.85, set: 'O', whip: [-0.14, 0], note: "laptop: WELCOME BACK RAVI, he grins",
    cam: deskFace([0.3, 1.45, 1.35], [0.2, 1.42, 1.15], 1.25), focus: () => head(ravi, 0), aperture: 0.003,
    update(lt, d, t) { raviDesk(t, 'happy', eo(seg(lt, 0, 0.4)), { head: [-4, 0, 0], look: [0, 2], spine: [4, 0, 0] }); lapScreen('in'); phoneScreen('signed'); } });
  // ===== L7 · The twist: a passkey only works on the site it was made for, so a fake site gets nothing.
  add({ id: 'S11', at: cut(7), set: 'D', whip: [0.14, 0], note: 'a red look-alike site asks; his phone refuses: ✕',
    cam: voidCam([0.3, 1.6, 3.4], [0.0, 1.45, 2.9], [0.1, 1.1, -0.1], 42), focus: () => FAKE.group.position.clone().add(V3(0, 0.7, 0)), aperture: 0.0015,
    overlay(lt, d, t) { tag('rnybank ≠ mybank', V3(0.75, 0.62, -0.05), -160, -330, seg(lt, 0.6, 0.9)); warn('GETS NOTHING', 540, 300, seg(t, WT('nothing', 7) - 0.05, WT('nothing', 7) + 0.25)); } });
  // ===== L8 · And a hacked server only leaks public keys, which can't log anyone in.
  add({ id: 'S12', at: cut(8), set: 'D', whip: [-0.14, 0], note: 'the site is hacked (red alarm): only blue locks spill out, useless',
    cam: voidCam([0.8, 1.3, 2.6], [0.7, 1.5, 3.1], [0.8, 0.7, -0.1], 46), focus: () => V3(0.8, 0.6, -0.4), aperture: 0.0015,
    overlay(lt, d, t) { warn('HACKED', 540, 300, seg(t, tHack - 0.05, tHack + 0.2) * (1 - seg(t, tCant - 0.3, tCant - 0.1))); warn("CAN'T LOG IN", 540, 300, seg(t, tCant - 0.1, tCant + 0.2)); } });
  return done();
}
