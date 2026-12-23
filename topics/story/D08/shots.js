// D08 · TWO WITHDRAWALS, SAME SECOND (lost update) · Story 3D. Three places: a bank street with an ATM (Ravi), her
// living room (Maya paying on her phone), the data world (the account row, the two requests, the lock).
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { T } from './core/timing.js';
import { story, V3 } from './core/story.js';
import { Person, CAST_DATA } from './core/mh.js';
import * as P from './core/props.js';
import { livingRoom } from './core/sets.js';
import { atmStreet, dataVoid, slab, bigLock, cash, holdUp, ui } from './core/places.js';

export const CAST = { maya: 'cast/maya', ravi: 'cast/ravi' };
export function buildShots(E, cam) {
  const A = atmStreet(E), R = livingRoom(E), D = dataVoid(E);
  const maya = new Person(CAST_DATA.maya, { skin: '#C99272', shirt: '#6C8EBF', pants: '#2F3F66', hair: '#1E1410', hairStyle: 'long', shoes: '#F0F0F0' });
  const ravi = new Person(CAST_DATA.ravi, { skin: '#8A5A3C', shirt: '#E8A33A', pants: '#2E3645', hair: '#141010', hairStyle: 'cap', cap: '#2F6BFF', sleeves: 'short', shoes: '#2B2B2B' });
  R.scene.add(maya.group); A.scene.add(ravi.group);
  const myPhone = P.phone({ h: 0.15 }); R.scene.add(myPhone.group);
  const notes = cash({ n: 5 }); A.scene.add(notes.group);
  // ---------- the data world: the account row, two requests (blue = Ravi's ATM, orange = Maya's payment), the lock
  const ROW = slab('500', { w: 1.3, h: 0.5, color: '#141B2E', font: '900 230px Inter', glowCol: '#2F6BFF' }); ROW.group.position.set(0, 1.25, 0); D.scene.add(ROW.group);
  const rowLab = P.worldText('SHARED ACCOUNT', { size: 0.12, color: '#9CC0FF', font: '800 110px Inter' }); rowLab.position.set(0, 1.62, 0); D.scene.add(rowLab);
  const reqA = slab('READ', { w: 0.56, h: 0.2, color: '#1F6FEB', font: '900 120px Inter' }), reqB = slab('READ', { w: 0.56, h: 0.2, color: '#E8833A', font: '900 120px Inter' });
  D.scene.add(reqA.group, reqB.group);
  const labA = P.worldText('RAVI · ATM', { size: 0.08, color: '#BFD8FF', font: '800 110px Inter' }), labB = P.worldText('MAYA · PHONE', { size: 0.08, color: '#FFD3B0', font: '800 110px Inter' }); D.scene.add(labA, labB);
  const lock = bigLock({ color: '#FFD84A', s: 0.32 }); D.scene.add(lock.group);
  const ghost = slab('−400', { w: 0.7, h: 0.22, color: '#1F6FEB', font: '900 120px Inter' }); D.scene.add(ghost.group);
  const bar = P.rbox(0.62, 0.045, 0.045, 0.02, P.glow('#FF4D5E', 1.6)); D.scene.add(bar);
  const cacheTxt = new Map(); const setTxt = (s, txt) => { if (cacheTxt.get(s) !== txt) { cacheTxt.set(s, txt); s.set(txt); } };

  // ---------- timing helpers
  const WT = (word, line, k = 0) => { const ws = T.words.filter((w) => w.line === line && w.w.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word)); return (ws[k] || ws[0] || { s: T.lines[line].start }).s; };
  const Ls = (i) => T.lines[i].start;
  const camP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  // ---------- Ravi at the ATM (stands at z 0.38 facing the machine at -z)
  const RAV = V3(0.05, 0, 0.36);
  const raviATM = (t, face = 'focus', act = 'type') => {
    ravi.group.position.copy(RAV); ravi.group.rotation.y = Math.PI;
    ravi.pose(ravi.withFace({ shL: [8, 0, 6], elL: 15, handL: 'relaxed', spine: [6, 0, 0], head: [16, 0, 0], look: [0, 10] }, face)); ravi.life(t, 0.6);
    A.atm.group.updateMatrixWorld(true);
    if (act === 'type') { const p = A.atm.group.localToWorld(A.atm.padPos.clone()).add(V3(0.03 * Math.sin(t * 5), 0.03 + 0.012 * Math.max(0, Math.sin(t * 13)), 0.02)); ravi.reach('R', p, { n: V3(0, -0.6, 0.8).normalize(), f: V3(0, 0.2, -1).normalize() }); }
    if (act === 'grab') { const p = A.atm.group.localToWorld(A.atm.slotPos.clone()).add(V3(0.02, 0.02, 0.05)); ravi.reach('R', p, { n: V3(0, 0, 1), f: V3(0, -0.2, -1).normalize() }); }
    if (act === 'count') { ravi.pose(ravi.withFace({ ...ravi.q, head: [28, 0, 0], look: [0, 14] }, face)); const p = ravi.bone('spine01').getWorldPosition(new THREE.Vector3()).add(V3(-0.02, 0.0, -0.3)); ravi.reach('R', p, { n: V3(0, 1, 0.3).normalize(), f: V3(0, 0, -1) }); ravi.reach('L', p.clone().add(V3(0.1, 0.04, 0)), { n: V3(-0.3, 0, 1).normalize(), f: V3(0, 1, 0) }); }
  };
  const raviCount = () => { const p = ravi.bone('spine01').getWorldPosition(new THREE.Vector3()).add(V3(Math.sin(0.35) * 0.3, -0.02, Math.cos(0.35) * 0.3)); ravi.reach('R', p, { n: V3(0, 1, 0), f: V3(0.3, 0, 1).normalize() }); ravi.reach('L', p.clone().add(V3(0.08, 0.05, 0)), { n: V3(-1, 0, 0), f: V3(0, 1, 0.3).normalize() }); };
  const atmScreen = (msg, col = '#1F4E9E', sub = '') => A.atm.draw((c, w, h) => { ui.bg(c, w, h, '#EAF1FB'); ui.box(c, 0, 0, w, 70, col, 0); ui.text(c, 'CITY BANK', w / 2, 36, { size: 34, color: '#FFFFFF' }); ui.text(c, msg, w / 2, h * 0.52, { size: 58, color: '#14171F', weight: 900 }); if (sub) ui.text(c, sub, w / 2, h * 0.78, { size: 32, color: '#5A6372', weight: 700 }); });
  // ---------- Maya on the sofa with her phone
  const MAYA = V3(-0.38, 0, 0.1);
  const PH = { c: [0.3, 0.02, 0.03, 0.05, 0.07], sp: 0.05, op: 0.7 };
  const mayaSit = (t, face = 'calm', k = 1, extra = {}) => { maya.group.position.copy(MAYA); maya.group.rotation.y = 0.12; maya.sit(maya.withFace({ shR: [26, 0, -6], elR: 100, wrR: [-15, -70, 0], handR: PH, shL: [20, 0, 8], elL: 72, handL: 'relaxed', head: [24, -6, 0], spine: [6, 0, 0], look: [0, 8], ...extra }, face, k)); maya.B.root.position.y = 0.52; maya.life(t, 0.8); holdUp(maya, myPhone, 'R'); };
  const payScreen = (state, t = 0) => myPhone.draw((c, w, h) => { ui.bg(c, w, h, '#F4F6FA'); ui.text(c, 'Pay', w / 2, 70, { size: 40 }); ui.text(c, '300', w / 2, h * 0.33, { size: 120, weight: 900 }); ui.text(c, 'to Grocery Mart', w / 2, h * 0.43, { size: 30, color: '#5A6372', weight: 600 });
    if (state === 'pay') { ui.box(c, 40, h * 0.72, w - 80, 110, '#1F6FEB', 55); ui.text(c, 'Pay now', w / 2, h * 0.72 + 55, { size: 44, color: '#FFFFFF' }); }
    if (state === 'wait') { ui.text(c, 'Processing…', w / 2, h * 0.75, { size: 40, color: '#5A6372' }); c.strokeStyle = '#1F6FEB'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, h * 0.62, 34, t * 6, t * 6 + 4.2); c.stroke(); }
    if (state === 'ok') { ui.box(c, 40, h * 0.66, w - 80, 140, '#1E9E5A', 30); ui.text(c, 'Paid ✓', w / 2, h * 0.66 + 70, { size: 52, color: '#FFFFFF' }); }
    if (state === 'no') { ui.box(c, 40, h * 0.66, w - 80, 140, '#E5363F', 30); ui.text(c, 'Declined', w / 2, h * 0.66 + 55, { size: 52, color: '#FFFFFF' }); ui.text(c, 'Insufficient balance', w / 2, h * 0.66 + 108, { size: 26, color: '#FFFFFF', weight: 600 }); } });
  // ---------- data world state as a function of film time
  const tRead = WT('reads', 2), tRead2 = WT('hers', 2), tTake = WT('takes', 3), tWrite1 = WT('writes', 3), tB = WT('takes', 4), tWrite2 = WT('writes', 4), tOver = WT('right', 4);
  const tLock = WT('lock', 7), tWait = WT('wait', 7), tNow = WT('reads', 8), tDecl = WT('declined', 8);
  const fixed = (t) => t > Ls(7) - 0.2;   // the replay with a lock
  const ROWP = V3(0, 1.25, 0), HOMEA = V3(-1.05, 0.5, 0.9), HOMEB = V3(1.05, 0.5, 0.9), NEARA = V3(-0.31, 0.72, 0.5), NEARB = V3(0.31, 0.72, 0.55), WAITB = V3(0.42, 0.38, 0.75);
  const lerpV = (a, b, k) => a.clone().lerp(b, k);
  const dataState = (t) => {
    let row = '500', a = 'READ', b = 'READ', pa = HOMEA, pb = HOMEB, lockK = 0, ghostK = 0, barK = 0, shake = 0;
    if (!fixed(t)) {
      pa = lerpV(HOMEA, NEARA, eo(seg(t, tRead - 0.4, tRead + 0.2))); pb = lerpV(HOMEB, NEARB, eo(seg(t, tRead2 - 0.4, tRead2 + 0.2)));
      if (t > tRead) a = 'SAW 500'; if (t > tRead2) b = 'SAW 500';
      if (t > tTake) a = '500 − 400'; if (t > tWrite1 - 0.1) { a = 'WRITE 100'; pa = lerpV(NEARA, ROWP.clone().add(V3(0, -0.36, 0.25)), eio(seg(t, tWrite1 - 0.1, tWrite1 + 0.35))); }
      if (t > tWrite1 + 0.3) row = '100';
      if (t > tB) b = '500 − 300'; if (t > tWrite2 - 0.1) { b = 'WRITE 200'; pb = lerpV(NEARB, ROWP.clone().add(V3(0, -0.36, 0.3)), eio(seg(t, tWrite2 - 0.1, tWrite2 + 0.35))); pa = lerpV(pa, V3(-0.6, 0.12, 0.6), eo(seg(t, tWrite2 + 0.2, tWrite2 + 0.8))); }
      if (t > tWrite2 + 0.3) { row = '200'; shake = Math.exp(-(t - tWrite2 - 0.3) * 6); }
      ghostK = t > tWrite2 + 0.3 ? 1 : 0;
    } else {
      const t0 = Ls(7);
      lockK = eob(seg(t, tLock - 0.2, tLock + 0.3)); pa = lerpV(HOMEA, ROWP.clone().add(V3(-0.3, -0.4, 0.3)), eio(seg(t, t0, tLock))); a = t > tLock ? 'HOLDS LOCK' : 'READ';
      pb = lerpV(HOMEB, WAITB, eo(seg(t, t0 + 0.4, tWait))); b = t > tWait - 0.3 ? 'WAITING…' : 'READ'; barK = eo(seg(t, tLock, tLock + 0.4));
      const tDone = Ls(8) - 0.15; if (t > tDone) { row = '100'; lockK = 1 - eo(seg(t, tDone, tDone + 0.35)); barK = 1 - eo(seg(t, tDone, tDone + 0.3)); pa = lerpV(pa, HOMEA.clone().add(V3(-0.5, 0, 0)), eo(seg(t, tDone, tDone + 0.6))); }
      else row = '100';
      if (t > tNow) { b = 'SAW 100'; pb = lerpV(WAITB, NEARB, eo(seg(t, tNow - 0.2, tNow + 0.2))); }
      if (t > tDecl - 0.1) b = 'DECLINED';
    }
    return { row, a, b, pa, pb, lockK, ghostK, barK, shake };
  };
  const applyData = (t) => {
    const s = dataState(t);
    setTxt(ROW, s.row); ROW.group.position.copy(ROWP).add(V3(Math.sin(t * 60) * 0.03 * s.shake, 0, 0));
    setTxt(reqA, s.a); setTxt(reqB, s.b); reqA.group.position.copy(s.pa); reqB.group.position.copy(s.pb);
    reqA.group.rotation.y = 0.25; reqB.group.rotation.y = -0.25; reqA.group.visible = !(t > tWrite2 + 0.9 && t < Ls(7) - 0.2);
    labA.position.copy(s.pa).add(V3(0, 0.2, 0)); labB.position.copy(s.pb).add(V3(0, 0.2, 0)); labA.visible = reqA.group.visible;
    lock.group.visible = s.lockK > 0.01; lock.group.scale.setScalar(Math.max(0.01, s.lockK)); lock.group.position.set(0.5, 1.48, 0.3);
    bar.visible = s.barK > 0.01; bar.scale.y = Math.max(0.01, s.barK); bar.scale.y = 1; bar.scale.x = Math.max(0.01, s.barK); bar.position.set(0.42, 0.58, 0.75);
    ghost.group.visible = false;
  };
  const sets = {
    A: { ...A, reset(t) { raviATM(t); atmScreen('Withdraw 400', '#1F4E9E'); notes.group.visible = false; } },
    R: { ...R, reset(t) { mayaSit(t); payScreen('pay', t); } },
    D: { ...D, reset(t) { applyData(t); } },
  };
  const { add, cut, at, scr, tag, arrow, warn, done } = story(E, cam, sets);
  const head = (p, dy = 0.1) => p.headWorld().add(V3(0, dy, 0));

  // ===== L0 · Ravi and Maya share one bank account, with five hundred in it.
  add({ id: 'S01', at: 0, set: 'A', note: 'cold open: Ravi already at the ATM, camera sweeping in from the street',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([1.7, 1.45, 2.3], [1.1, 1.5, 1.5], k), l: [0, 1.2, 0.2], fov: 38 }; },
    focus: () => head(ravi), aperture: 0.002,
    update(lt, d, t) { raviATM(t, 'calm'); } });
  add({ id: 'S02', at: WT('with', 0) - 0.15, set: 'D', whip: [0.14, 0], note: 'the data world: one glowing row, 500',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.3, 1.3, 3.2], [0.1, 1.35, 2.4], k), l: [0, 1.2, 0], fov: 36 }; },
    focus: () => ROWP, aperture: 0.002 });
  // ===== L1 · At the same second, he's at an ATM, and she's paying on her phone.
  const clockTag = (k) => { if (k <= 0) return; tag('12:04:07', V3(0, 0, 0), 0, 0, 0); };
  add({ id: 'S03', at: cut(1), set: 'A', whip: [-0.14, 0], note: 'over his shoulder: keypad, screen WITHDRAW 400',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([1.75, 1.55, 0.5], [1.5, 1.5, 0.4], k), l: [0, 1.3, 0.15], fov: 38 }; },
    focus: () => A.atm.group.localToWorld(A.atm.screenPos.clone()), aperture: 0.003,
    update(lt, d, t) { raviATM(t, 'focus'); },
    overlay(lt, d, t) { warn('12:04:07', 540, 270, seg(lt, 0.1, 0.4)); void clockTag; } });
  add({ id: 'S04', at: WT('she', 1) - 0.2, set: 'R', whip: [0.14, 0], note: 'same second: Maya on her sofa taps Pay now',
    cam: (lt, d) => { const p = myPhone.group.position.clone(), hp = head(maya, 0.13), dir = hp.sub(p).normalize(), r = lerp(0.42, 0.3, eio(lt / d)); return { p: [p.x + dir.x * r + 0.06, p.y + dir.y * r, p.z + dir.z * r + 0.05], l: [p.x, p.y, p.z], fov: 34 }; },
    focus: () => myPhone.group.position, aperture: 0.004,
    update(lt, d, t) { mayaSit(t, 'calm'); payScreen(lt > d * 0.6 ? 'wait' : 'pay', t); },
    overlay(lt, d, t) { warn('12:04:07', 540, 270, seg(lt, 0.0, 0.3)); } });
  // ===== L2 · His request reads the balance: five hundred. Hers reads it too: five hundred.
  add({ id: 'S05', at: cut(2), set: 'D', whip: [-0.14, 0], note: 'two requests fly in from both sides and read the row: both SAW 500',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0, 1.3, 4.1], [0, 1.2, 3.6], k), l: [0, 0.95, 0.3], fov: 42 }; },
    focus: () => ROWP, aperture: 0.0015 });
  // ===== L3 · He takes four hundred, and the bank writes one hundred.
  add({ id: 'S06', at: cut(3), set: 'A', cut: true, note: 'cash slides out; he grabs it',
    cam: (lt, d) => { const k = eio(lt / d), s = A.atm.group.localToWorld(A.atm.slotPos.clone()); return { p: [s.x + lerp(1.25, 1.05, k), s.y + 0.45, s.z + 0.3], l: [s.x + 0.08, s.y + 0.15, s.z + 0.1], fov: 34 }; },
    focus: () => A.atm.group.localToWorld(A.atm.slotPos.clone()), aperture: 0.004,
    update(lt, d, t) { const s = A.atm.group.localToWorld(A.atm.slotPos.clone()), k = eo(seg(lt, 0.1, 0.7)); atmScreen('Take your cash', '#1E9E5A'); notes.group.visible = true; notes.group.position.copy(s).add(V3(0, 0.01, -0.04 + 0.1 * k)); raviATM(t, 'happy', lt > 0.6 ? 'grab' : 'type'); if (lt > 0.75) { ravi.palmWorld('R', notes.group.position); notes.group.position.y -= 0.02; } } });
  add({ id: 'S07', at: tWrite1 - 0.35, set: 'D', whip: [-0.14, 0], note: 'his write lands: the row becomes 100',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.5, 1.3, 3.2], [-0.3, 1.25, 2.9], k), l: [0, 1.0, 0.2], fov: 40 }; },
    focus: () => ROWP, aperture: 0.002 });
  // ===== L4 · Then her payment takes three hundred, and writes two hundred, right over his.
  add({ id: 'S08', at: cut(4), set: 'R', whip: [0.14, 0], note: 'her phone: Paid ✓, she smiles',
    cam: (lt, d) => { const hp = head(maya, 0.02), k = eio(lt / d); return { p: [hp.x + 0.25, hp.y - 0.1, hp.z + lerp(1.0, 0.85, k)], l: [hp.x - 0.02, hp.y - 0.12, hp.z], fov: 32 }; },
    focus: () => head(maya, 0.02), aperture: 0.004,
    update(lt, d, t) { mayaSit(t, 'happy', eo(seg(lt, 0.3, 0.9))); payScreen(lt > 0.4 ? 'ok' : 'wait', t); } });
  add({ id: 'S09', at: tWrite2 - 0.4, set: 'D', whip: [0.14, 0], note: 'her write slams into the row: 100 → 200, his write knocked away',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.5, 1.3, 3.2], [0.3, 1.25, 2.9], k), l: [0, 1.0, 0.2], fov: 40 }; },
    focus: () => ROWP, aperture: 0.002,
    overlay(lt, d, t) { arrow(560, 760, Math.PI / 2, seg(t, tOver - 0.1, tOver + 0.3), t, 0.8); } });
  // ===== L5 · Seven hundred just left the account. The balance says two hundred.
  add({ id: 'S10', at: cut(5), set: 'D', note: 'pull back: 400 + 300 out, the row says 200',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0, 1.3, 2.8], [0, 1.4, 4.0], k), l: [0, 1.0, 0.2], fov: 40 }; },
    focus: () => ROWP, aperture: 0.0015,
    overlay(lt, d, t) { warn('400 + 300 = 700 OUT', 540, 300, seg(lt, 0.1, 0.4)); } });
  // ===== L6 · His withdrawal vanished. Engineers call this a lost update.
  add({ id: 'S11', at: cut(6), set: 'A', cut: true, note: 'irony: Ravi happily counting his cash, unaware',
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.7, 0.55, k), 1.55, lerp(2.2, 2.0, k)], l: [0.17, 1.42, 0.6], fov: 34 }; },
    focus: () => V3(0.17, 1.55, 0.65), aperture: 0.003,
    update(lt, d, t) { atmScreen('Thank you', '#1F4E9E'); raviATM(t, 'happy', 'count'); ravi.group.rotation.y = 0.35; ravi.group.position.set(0.15, 0, 0.6); ravi.group.updateMatrixWorld(true); raviCount(); notes.group.visible = true; ravi.palmWorld('R', notes.group.position); notes.group.position.y += 0.012; notes.group.rotation.set(0, Math.PI + Math.sin(t * 6) * 0.1, 0); } });
  add({ id: 'S12', at: WT('engineers', 6) - 0.2, set: 'D', whip: [0.14, 0], note: 'LOST UPDATE: his request has vanished from the world',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0, 1.3, 2.0], [0, 1.3, 1.7], k), l: [0, 1.15, 0], fov: 38 }; },
    focus: () => ROWP, aperture: 0.002,
    overlay(lt, d, t) { warn('LOST UPDATE', 540, 300, seg(t, WT('lost', 6) - 0.1, WT('lost', 6) + 0.2)); } });
  // ===== L7 · The fix is to lock the row. With select for update, her request has to wait.
  add({ id: 'S13', at: cut(7), set: 'D', whip: [-0.14, 0], note: 'replay with a lock: his request clamps a padlock on the row; hers stops at a red bar',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.3, 1.3, 4.1], [0.15, 1.2, 3.6], k), l: [0, 0.95, 0.3], fov: 42 }; },
    focus: () => ROWP, aperture: 0.0015,
    overlay(lt, d, t) { const tS = WT('select', 7); tag('SELECT … FOR UPDATE', ROWP.clone().add(V3(0, 0.45, 0.3)), 0, -120, seg(t, tS - 0.1, tS + 0.3)); } });
  // ===== L8 · Now it reads one hundred, and her payment gets declined.
  add({ id: 'S14', at: cut(8), set: 'D', note: 'lock released: her request finally reads 100',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.35, 1.15, 2.6], [0.3, 1.1, 2.3], k), l: [0.15, 0.85, 0.4], fov: 38 }; },
    focus: () => reqB.group.position, aperture: 0.002 });
  add({ id: 'S15', at: tDecl - 0.35, set: 'R', whip: [0.14, 0], note: 'her phone: Declined; her face drops',
    cam: (lt, d) => { const hp = head(maya, 0.02), k = eio(lt / d); return { p: [hp.x + 0.22, hp.y - 0.12, hp.z + lerp(0.95, 0.8, k)], l: [hp.x - 0.02, hp.y - 0.12, hp.z], fov: 32 }; },
    focus: () => head(maya, 0.02), aperture: 0.004,
    update(lt, d, t) { mayaSit(t, 'surprise', eo(seg(lt, 0.15, 0.5)), { head: [12, -6, 4] }); payScreen('no', t); } });
  // ===== L9 · Without a lock, the last write wins, and the bank pays for it.
  add({ id: 'S16', at: cut(9), set: 'A', cut: true, note: 'end: wide street, Ravi walks off counting cash, the bank sign above',
    cam: (lt, d) => { const k = eio(lt / d); const rx = 0.3 + lt * 0.55; return { p: [rx + lerp(0.6, 1.0, k), lerp(1.4, 2.0, k), lerp(2.4, 4.0, k)], l: [rx - 0.15, 1.3, 0.5], fov: 42 }; },
    focus: () => V3(0, 1.6, 0), aperture: 0.0012,
    update(lt, d, t) { atmScreen('Welcome', '#1F4E9E'); const ph = lt * 4; ravi.group.position.set(0.3 + lt * 0.55, 0, 0.6); ravi.group.rotation.y = Math.PI / 2; ravi.walk(ph, 1, ravi.withFace({ head: [20, 0, 0], look: [0, 12] }, 'happy')); ravi.life(t); const p = ravi.bone('spine01').getWorldPosition(new THREE.Vector3()).add(V3(0.3, -0.05, 0)); ravi.reach('R', p, { n: V3(0, 1, 0), f: V3(1, 0, 0) }); notes.group.visible = true; ravi.palmWorld('R', notes.group.position); notes.group.position.y += 0.012; },
    overlay(lt, d, t) { warn('LAST WRITE WINS', 540, 420, seg(t, WT('last', 9) - 0.1, WT('last', 9) + 0.2)); } });
  return done();
}
