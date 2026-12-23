// D09 · WHY NO WEBSITE CAN TELL YOU YOUR PASSWORD · Story 3D. Maya at her desk (forgot password), the data world
// (the site's vault of hashes, a giant blender, salt), Ravi on his sofa with the same password.
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { T } from './core/timing.js';
import { story, V3 } from './core/story.js';
import { Person, CAST_DATA } from './core/mh.js';
import * as P from './core/props.js';
import { livingRoom } from './core/sets.js';
import { office, dataVoid, slab, blender, shaker, holdUp, typeOn, ui } from './core/places.js';

export const CAST = { maya: 'cast/maya', ravi: 'cast/ravi' };
export function buildShots(E, cam) {
  const O = office(E, { wall: '#E9DCCB', accent: '#3D5A80' }), R = livingRoom(E), D = dataVoid(E, { bg: '#0D1426', grid: '#7A5CFF' });
  const maya = new Person(CAST_DATA.maya, { skin: '#C99272', shirt: '#E07A5F', pants: '#2F3F66', hair: '#1E1410', hairStyle: 'long', shoes: '#F0F0F0' });
  const ravi = new Person(CAST_DATA.ravi, { skin: '#8A5A3C', shirt: '#4E8F6B', pants: '#2E3645', hair: '#141010', hairStyle: 'cap', cap: '#E2523F', sleeves: 'long', shoes: '#2B2B2B' });
  O.scene.add(maya.group); R.scene.add(ravi.group);
  const rPhone = P.phone({ h: 0.15 }); R.scene.add(rPhone.group);
  const lap = O.laptop;
  // ---------- data world: a giant blender at the centre, the vault shelf of stored hashes behind
  const BL = blender(); BL.group.scale.setScalar(4.2); D.scene.add(BL.group);
  const MOUTH = V3(0, 0.38 * 4.2, 0);
  const IN = slab('sunflower22', { w: 0.9, h: 0.2, color: '#FFFFFF', fg: '#14171F', font: '800 96px Inter' }); D.scene.add(IN.group);
  const OUT = slab('9f86d0…b7a2', { w: 0.95, h: 0.2, color: '#1A1530', fg: '#C7B8FF', glowCol: '#7A5CFF' }); D.scene.add(OUT.group);
  const STORED = slab('9f86d0…b7a2', { w: 0.95, h: 0.2, color: '#1A1530', fg: '#C7B8FF', glowCol: '#7A5CFF' }); D.scene.add(STORED.group);
  const OUT2 = slab('c41e93…0d5f', { w: 0.95, h: 0.2, color: '#14261E', fg: '#9CF2C0', glowCol: '#3BE37A' }); D.scene.add(OUT2.group);
  const vault = new THREE.Group(); D.scene.add(vault); const ROWS = [['ana', '2c26b4…19f0'], ['maya', '9f86d0…b7a2'], ['dev', 'e3b0c4…b855'], ['li', '7d865e…8c3d']];
  ROWS.forEach(([u, h], i) => { const s = slab(`${u}   ${h}`, { w: 1.5, h: 0.17, color: '#141821', fg: u === 'maya' ? '#FFD84A' : '#9CC0FF', font: '700 72px JetBrains Mono, monospace' }); s.group.position.set(0, 2.2 - i * 0.24, 0); vault.add(s.group); });
  vault.position.set(0, 0, -1.6);
  const vLab = P.worldText('WHAT THE SITE STORES', { size: 0.12, color: '#9CC0FF', font: '800 110px Inter' }); vLab.position.set(0, 2.5, -1.6); D.scene.add(vLab);
  const SH = shaker(); SH.group.scale.setScalar(3.2); D.scene.add(SH.group);
  const grains = new THREE.Group(); for (let i = 0; i < 40; i++) grains.add(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.018), P.glow('#FFFFFF', 1.4))); D.scene.add(grains);
  const check = P.worldText('✓', { size: 0.5, color: '#3BE37A', font: '900 140px Inter' }); D.scene.add(check);
  const cacheTxt = new Map(); const setTxt = (s, txt) => { if (cacheTxt.get(s) !== txt) { cacheTxt.set(s, txt); s.set(txt); } };

  const WT = (word, line, k = 0) => { const ws = T.words.filter((w) => w.line === line && w.w.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word)); return (ws[k] || ws[0] || { s: T.lines[line].start }).s; };
  const Ls = (i) => T.lines[i].start;
  const camP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  // ---------- Maya at the desk
  const mayaDesk = (t, face = 'focus', k = 1, type = true, extra = {}) => {
    maya.group.position.set(0, 0, 0.02); maya.group.rotation.y = 0;
    maya.sit(maya.withFace({ shL: [30, 0, 10], shR: [30, 0, 10], elL: 60, elR: 60, spine: [10, 0, 0], head: [16, 0, 0], look: [0, 10], ...extra }, face, k)); maya.B.root.position.y = 0.56; maya.life(t, 0.7);
    maya.group.updateMatrixWorld(true); typeOn(maya, lap, t, type ? 1 : 0);
  };
  const screen = (kind, t = 0) => lap.draw((c, w, h) => {
    ui.bg(c, w, h, '#F4F6FA'); ui.box(c, 0, 0, w, 60, '#2B2F3A', 0); ui.text(c, 'mybank.example', w / 2, 30, { size: 26, color: '#C9CDD3', weight: 600 });
    if (kind === 'forgot') { ui.text(c, 'Sign in', w / 2, 130, { size: 50, weight: 900 }); ui.box(c, w * 0.2, 180, w * 0.6, 60, '#E6E9EF', 12); ui.text(c, 'maya@mail.com', w / 2, 210, { size: 28, color: '#5A6372', weight: 600 }); ui.box(c, w * 0.2, 260, w * 0.6, 60, '#E6E9EF', 12); ui.text(c, '?????', w / 2, 290, { size: 32, color: '#5A6372' }); ui.box(c, w * 0.25, 360, w * 0.5, 70, '#1F6FEB', 35); ui.text(c, 'Tell me my password', w / 2, 395, { size: 30, color: '#FFFFFF' }); }
    if (kind === 'cant') { ui.text(c, "We can't show", w / 2, 170, { size: 54, weight: 900 }); ui.text(c, 'your password.', w / 2, 235, { size: 54, weight: 900 }); ui.text(c, "We don't have it.", w / 2, 315, { size: 34, color: '#5A6372', weight: 700 }); ui.box(c, w * 0.3, 380, w * 0.4, 70, '#1F6FEB', 35); ui.text(c, 'Reset it', w / 2, 415, { size: 32, color: '#FFFFFF' }); }
    if (kind === 'login') { ui.text(c, 'Sign in', w / 2, 140, { size: 50, weight: 900 }); ui.box(c, w * 0.2, 200, w * 0.6, 64, '#E6E9EF', 12); const n = Math.min(11, Math.floor(t * 9)); ui.text(c, '•'.repeat(n), w / 2, 232, { size: 40, color: '#14171F' }); ui.box(c, w * 0.3, 310, w * 0.4, 70, '#1F6FEB', 35); ui.text(c, 'Log in', w / 2, 345, { size: 32, color: '#FFFFFF' }); }
    if (kind === 'email') { ui.text(c, 'From: oldsite.example', w / 2, 120, { size: 26, color: '#5A6372', weight: 600 }); ui.text(c, 'Your password is:', w / 2, 200, { size: 46, weight: 800 }); ui.box(c, w * 0.22, 250, w * 0.56, 110, '#FFE3E5', 14); ui.text(c, 'sunflower22', w / 2, 305, { size: 64, color: '#E5363F', weight: 900 }); }
    if (kind === 'reset') { ui.text(c, 'Choose a', w / 2, 150, { size: 50, weight: 900 }); ui.text(c, 'new password', w / 2, 215, { size: 50, weight: 900 }); ui.box(c, w * 0.2, 270, w * 0.6, 60, '#E6E9EF', 12); ui.box(c, w * 0.3, 370, w * 0.4, 70, '#1E9E5A', 35); ui.text(c, 'Reset ✓', w / 2, 405, { size: 32, color: '#FFFFFF' }); }
  });
  const PH = { c: [0.3, 0.02, 0.03, 0.05, 0.07], sp: 0.05, op: 0.7 };
  const raviSofa = (t, face = 'calm', k = 1) => { ravi.group.position.set(-0.38, 0, 0.1); ravi.group.rotation.y = 0.12; ravi.sit(ravi.withFace({ shR: [26, 0, -6], elR: 100, wrR: [-15, -70, 0], handR: PH, shL: [20, 0, 8], elL: 72, handL: 'relaxed', head: [24, -6, 0], spine: [6, 0, 0], look: [0, 8] }, face, k)); ravi.B.root.position.y = 0.52; ravi.life(t, 0.8); holdUp(ravi, rPhone, 'R');
    rPhone.draw((c, w, h) => { ui.bg(c, w, h, '#F4F6FA'); ui.text(c, 'New password', w / 2, 120, { size: 36 }); ui.box(c, 30, 200, w - 60, 90, '#E6E9EF', 16); const s = 'sunflower22'.slice(0, Math.floor(clamp((t - Ls(5)) * 5, 0, 11))); ui.text(c, s, w / 2, 245, { size: 44, weight: 800 }); }); };
  // ---------- the data world as a function of time
  const tBl = WT('blender', 3), tIn = WT('password', 3), tOut = WT('scrambled', 3), tUn = WT("can't", 3), tBlends = WT('blends', 4), tComp = WT('compares', 4);
  const tSalt = WT('salt', 5), tDiff = WT('completely', 6);
  const dataAt = (t) => {
    let inK = -1, spin = 0, outK = -1, inTxt = 'sunflower22', outTxt = '9f86d0…b7a2', storedK = 0, out2K = -1, saltK = 0, checkK = 0, rev = 0;
    if (t < Ls(4)) { inK = seg(t, tIn - 0.4, tIn + 0.4); spin = clamp(seg(t, tIn + 0.2, tIn + 0.5) - seg(t, tOut + 1.2, tOut + 1.5)); outK = seg(t, tOut - 0.1, tOut + 0.6); rev = seg(t, tUn - 0.2, tUn + 0.6); }
    else if (t < Ls(5)) { inK = seg(t, tBlends - 0.5, tBlends + 0.3); spin = clamp(seg(t, tBlends, tBlends + 0.3) - seg(t, tComp, tComp + 0.3)); outK = seg(t, tBlends + 0.4, tComp); storedK = eo(seg(t, tComp - 0.4, tComp)); checkK = eob(seg(t, tComp + 0.4, tComp + 0.8)); }
    else { inK = seg(t, tSalt + 0.2, tSalt + 0.9); saltK = seg(t, tSalt - 0.4, tSalt + 0.6); spin = clamp(seg(t, tSalt + 0.8, tSalt + 1.1)); outK = seg(t, tDiff - 1.0, tDiff - 0.3); out2K = seg(t, tDiff - 0.4, tDiff + 0.2); inTxt = 'sunflower22 + salt'; outTxt = '1a7fe2…94c0'; }
    return { inK, spin, outK, inTxt, outTxt, storedK, out2K, saltK, checkK, rev };
  };
  const applyData = (t) => {
    const s = dataAt(t);
    BL.setSpin(t, s.spin > 0.05 ? 1 : 0); BL.group.position.set(0, 0, 0); BL.group.rotation.y = 0;
    setTxt(IN, s.inTxt); IN.group.visible = s.inK > 0 && s.inK < 1; IN.group.position.copy(MOUTH).add(V3(0, lerp(0.45, -0.3, eio(clamp(s.inK))), 0.2)); IN.group.rotation.set(-0.2, 0, Math.sin(t * 3) * 0.1);
    setTxt(OUT, s.outTxt); OUT.group.visible = s.outK > 0; const ok = eo(clamp(s.outK)); OUT.group.position.set(0, lerp(0.15, 0.32, ok), lerp(0.4, 1.05, ok)); OUT.group.rotation.set(-0.15, 0, 0);
    if (s.rev > 0) { OUT.group.position.x += Math.sin(t * 50) * 0.02 * (1 - s.rev); }
    STORED.group.visible = s.storedK > 0; STORED.group.position.set(0, lerp(2.2, 0.6, s.storedK), lerp(-1.6, 1.05, s.storedK)); STORED.group.rotation.set(-0.15, 0, 0);
    OUT2.group.visible = s.out2K > 0; const o2 = eo(clamp(s.out2K)); OUT2.group.position.set(0, lerp(0.15, 0.6, o2), lerp(0.4, 1.05, o2)); OUT2.group.rotation.set(-0.15, 0, 0);
    SH.group.visible = s.saltK > 0 && s.saltK < 1; SH.group.position.set(0.25, 2.3, 0.1); SH.group.rotation.set(Math.PI * 0.8, 0, Math.sin(t * 25) * 0.25);
    grains.visible = SH.group.visible; grains.children.forEach((g, i) => { const k = ((s.saltK * 3 + i / 40) % 1); g.position.set(0.25 + Math.sin(i * 7.1) * 0.06, 2.1 - k * 0.6, 0.1 + Math.cos(i * 3.3) * 0.06); });
    check.visible = s.checkK > 0.01; check.scale.setScalar(Math.max(0.01, s.checkK)); check.position.set(0.62, 0.46, 1.1);
  };
  const sets = {
    O: { ...O, reset(t) { mayaDesk(t); screen('forgot', t); } },
    R: { ...R, reset(t) { raviSofa(t); } },
    D: { ...D, reset(t) { applyData(t); } },
  };
  const { add, cut, tag, arrow, warn, done } = story(E, cam, sets);
  const head = (p, dy = 0.1) => p.headWorld().add(V3(0, dy, 0));
  const SCR = () => lap.lid.localToWorld(V3(0, 0.12, 0));
  const overShoulder = (a, b) => (lt, d) => { const s = SCR(), k = eio(lt / d); return { p: [s.x + lerp(a[0], b[0], k), s.y + lerp(a[1], b[1], k), s.z + lerp(a[2], b[2], k)], l: [s.x, s.y, s.z], fov: 34 }; };
  const deskFace = (a, b) => (lt, d) => { const k = eio(lt / d); return { p: camP(a, b, k), l: [0, 1.15, 0.1], fov: 32 }; };

  // ===== L0 · Maya forgot her password, so she asked the website to tell her.
  add({ id: 'S01', at: 0, set: 'O', note: 'cold open: across the desk, Maya typing, frowning at the login page',
    cam: deskFace([0.55, 1.5, 1.9], [0.3, 1.45, 1.5]), focus: () => head(maya, 0), aperture: 0.003,
    update(lt, d, t) { mayaDesk(t, 'puzzled', eo(seg(lt, 0.4, 1.2))); } });
  add({ id: 'S02', at: WT('asked', 0) - 0.25, set: 'O', whip: [0.14, 0], note: 'over her shoulder: the button TELL ME MY PASSWORD',
    cam: overShoulder([-0.25, 0.25, -0.75], [-0.15, 0.18, -0.55]), focus: SCR, aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'puzzled', 1, lt < d * 0.7); } });
  // ===== L1 · It couldn't. Not even the site where she made it.
  add({ id: 'S03', at: cut(1), set: 'O', cut: true, note: "screen: WE CAN'T SHOW YOUR PASSWORD",
    cam: overShoulder([0.34, 0.44, -0.66], [0.3, 0.4, -0.58]), focus: SCR, aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'surprise', 1, false); screen('cant'); } });
  add({ id: 'S04', at: WT('not', 1) - 0.15, set: 'O', cut: true, note: 'her face: surprise',
    cam: deskFace([0.2, 1.4, 1.25], [0.15, 1.38, 1.1]), focus: () => head(maya, 0), aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'surprise', eo(seg(lt, 0, 0.3)), false, { head: [6, 0, -4] }); screen('cant'); } });
  // ===== L2 · Because a good site never stores your password. It stores a hash.
  add({ id: 'S05', at: cut(2), set: 'D', whip: [0.14, 0], note: "inside the site: the vault shelf. No passwords, only hashes. maya's row highlighted",
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.5, 1.9, 1.4], [0.1, 1.95, 0.6], k), l: [0, 1.95, -1.6], fov: 36 }; },
    focus: () => V3(0, 1.96, -1.6), aperture: 0.002,
    overlay(lt, d, t) { const tH = WT('hash', 2); warn('NO PASSWORDS HERE', 540, 300, seg(lt, 0.4, 0.7) * (1 - seg(t, tH - 0.1, tH))); warn('ONLY HASHES', 540, 300, seg(t, tH - 0.05, tH + 0.2)); } });
  // ===== L3 · A hash is like a blender. Password in, scrambled code out, and you can't un-blend it.
  add({ id: 'S06', at: cut(3), set: 'D', whip: [-0.14, 0], note: 'a giant blender; her password drops in, scrambled code comes out',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.2, 1.7, 3.4], [-0.3, 1.45, 3.0], k), l: [0, 1.15, 0.3], fov: 40 }; },
    focus: () => V3(0, 1.1, 0.3), aperture: 0.0015,
    overlay(lt, d, t) { warn("CAN'T UN-BLEND", 540, 300, seg(t, tUn - 0.05, tUn + 0.25)); } });
  // ===== L4 · When she logs in, the site blends what she types, and compares the two codes.
  add({ id: 'S07', at: cut(4), set: 'O', whip: [0.14, 0], note: 'she types her password again, dots appear',
    cam: overShoulder([-0.3, 0.2, -0.7], [-0.2, 0.15, -0.55]), focus: SCR, aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'focus'); screen('login', lt); } });
  add({ id: 'S08', at: tBlends - 0.45, set: 'D', whip: [-0.14, 0], note: 'blended again: the new code matches the stored one ✓',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0, 1.3, 3.6], [0, 1.2, 3.2], k), l: [0, 0.8, 0.8], fov: 40 }; },
    focus: () => V3(0, 1.0, 0.75), aperture: 0.0015 });
  // ===== L5 · Ravi uses the exact same password, but every user gets a random salt,
  add({ id: 'S09', at: cut(5), set: 'R', whip: [0.14, 0], note: 'Ravi on his sofa types the very same password',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.35, 1.25, 1.85], [0.2, 1.2, 1.6], k), l: [-0.33, 0.98, 0.2], fov: 34 }; },
    focus: () => rPhone.group.position, aperture: 0.004,
    update(lt, d, t) { raviSofa(t, 'whistle', 0.6); } });
  add({ id: 'S10', at: tSalt - 0.6, set: 'D', whip: [-0.14, 0], note: 'a salt shaker sprinkles glowing grains on his password before the blender',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.9, 2.1, 2.6], [0.6, 1.8, 2.6], k), l: [0.15, 1.5, 0.2], fov: 40 }; },
    focus: () => V3(0.2, 1.7, 0.2), aperture: 0.0015,
    overlay(lt, d, t) { warn('+ RANDOM SALT', 540, 300, seg(lt, 0.4, 0.7)); } });
  // ===== L6 · so their codes come out completely different.
  add({ id: 'S11', at: cut(6), set: 'D', note: 'two codes side by side, totally different',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0, 0.95, 2.6], [0, 0.9, 2.25], k), l: [0, 0.5, 1.05], fov: 40 }; },
    focus: () => V3(0, 0.46, 1.05), aperture: 0.002,
    overlay(lt, d, t) { tag('MAYA', V3(-0.45, 0.32, 1.05), -60, 140, seg(lt, 0.3, 0.6)); tag('RAVI', V3(-0.45, 0.6, 1.05), -60, -140, seg(lt, 0.5, 0.8)); } });
  // ===== L7 · The catch: if a site ever emails you your old password, it was never hashing it.
  add({ id: 'S12', at: cut(7), set: 'O', whip: [0.14, 0], note: 'an email from an old site: YOUR PASSWORD IS sunflower22 (red)',
    cam: overShoulder([0.34, 0.44, -0.66], [0.3, 0.4, -0.58]), focus: SCR, aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'shock', eo(seg(lt, 0.8, 1.3)), false); screen('email'); },
    overlay(lt, d, t) { const tN = WT('never', 7); warn('NEVER HASHED', 540, 300, seg(t, tN - 0.05, tN + 0.25)); } });
  add({ id: 'S13', at: WT('never', 7) + 0.3, set: 'O', cut: true, note: 'her face: shock',
    cam: deskFace([0.15, 1.4, 1.15], [0.1, 1.38, 1.0]), focus: () => head(maya, 0), aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'shock', 1, false, { head: [4, 0, 0] }); screen('email'); } });
  // ===== L8 · That's why forgot password always means reset.
  add({ id: 'S14', at: cut(8), set: 'O', cut: true, note: 'end: she resets, relieved smile, camera pulls back across the desk',
    cam: deskFace([0.25, 1.42, 1.3], [0.6, 1.6, 2.3]), focus: () => head(maya, 0), aperture: 0.002,
    update(lt, d, t) { mayaDesk(t, 'happy', eo(seg(lt, 0.3, 1.0))); screen('reset'); },
    overlay(lt, d, t) { warn('RESET, NEVER RECOVER', 540, 300, seg(t, WT('reset', 8) - 0.1, WT('reset', 8) + 0.2)); } });
  return done();
}
