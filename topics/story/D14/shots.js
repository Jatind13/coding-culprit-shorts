// D14 · YOU TAP YOUR CARD. 4 PARTIES SAY YES IN SECONDS · Story 3D. A café counter (Ravi taps his card), the data
// world (four little houses: the café's payment provider, its bank the acquirer, the card network, his bank the issuer).
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { T } from './core/timing.js';
import { story, V3 } from './core/story.js';
import { Person, CAST_DATA } from './core/mh.js';
import * as P from './core/props.js';
import { cafe, dataVoid, slab, booth, card, cash, link, bigLock, ui } from './core/places.js';

export const CAST = { ravi: 'cast/ravi' };
export function buildShots(E, cam) {
  const C = cafe(E), D = dataVoid(E, { bg: '#0C1222', grid: '#3D8BFF' });
  const ravi = new Person(CAST_DATA.ravi, { skin: '#8A5A3C', shirt: '#E9E2D0', pants: '#2E3645', hair: '#141010', hairStyle: 'cap', cap: '#1F6FEB', sleeves: 'long', shoes: '#2B2B2B' });
  C.scene.add(ravi.group);
  const cd = card({ color: '#1F6FEB' }); C.scene.add(cd.group);
  const term = C.terminal;
  // ---------- data world: four houses on a zig-zag road
  const HP = [V3(-0.55, 0, 1.3), V3(0.55, 0, 0.1), V3(-0.55, 0, -1.1), V3(0.55, 0, -2.3)];
  const H = [['CAFÉ PROVIDER', '#E8A33A'], ['ACQUIRER', '#3D8BFF'], ['CARD NETWORK', '#9B6BFF'], ['ISSUER · HIS BANK', '#3BA55D']].map(([n, c], i) => { const b = booth(n, { color: c, w: 0.8, h: 0.7 }); b.group.position.copy(HP[i]); b.group.rotation.y = i % 2 ? -0.5 : 0.5; D.scene.add(b.group); return b; });
  const roads = [0, 1, 2].map(() => { const l = link('#3D8BFF', 0.012); D.scene.add(l.mesh); return l; });
  const REQ = slab('PAY 250?', { w: 0.62, h: 0.2, color: '#FFFFFF', fg: '#14171F', font: '900 110px Inter' }); D.scene.add(REQ.group);
  const CHK = ['CARD VALID  ✓', 'ENOUGH MONEY  ✓', 'FRAUD?  NO  ✓'].map((s) => { const b = slab(s, { w: 0.8, h: 0.16, color: '#14261E', fg: '#9CF2C0', font: '800 90px Inter' }); D.scene.add(b.group); return b; });
  const COINS = cash({ n: 8, color: '#7FC48A' }); COINS.group.scale.setScalar(4); D.scene.add(COINS.group);
  const HOLD = bigLock({ color: '#FFD84A', s: 0.2 }); D.scene.add(HOLD.group);
  const LATER = P.worldText('LATER…', { size: 0.14, color: '#FFD84A', font: '900 110px Inter' }); D.scene.add(LATER);
  const cacheTxt = new Map(); const setTxt = (s, txt, col) => { const k = txt + (col || ''); if (cacheTxt.get(s) !== k) { cacheTxt.set(s, k); s.set(txt, col); } };

  const WT = (word, line, k = 0) => { const ws = T.words.filter((w) => w.line === line && w.w.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word)); return (ws[k] || ws[0] || { s: T.lines[line].start }).s; };
  const Ls = (i) => T.lines[i].start;
  const camP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  // ---------- Ravi at the counter: stands at z 0.98 facing the counter (-z), card in his right hand
  const tTap = WT('taps', 0);
  const raviAt = (t, face = 'calm', k = 1, act = 'tap', extra = {}) => {
    ravi.group.position.set(0.05, 0, 1.0); ravi.group.rotation.y = Math.PI;
    ravi.pose(ravi.withFace({ shL: [6, 0, 6], elL: 12, handL: 'relaxed', spine: [6, 0, 0], head: [16, 0, 0], look: [0, 10], ...extra }, face, k)); ravi.life(t, 0.6); ravi.group.updateMatrixWorld(true); term.group.updateMatrixWorld(true);
    const tp = term.group.localToWorld(term.tapPos.clone());
    if (act === 'tap') { const lift = act === 'tap' ? 0.12 * (1 - eio(seg(t, tTap - 0.5, tTap))) + 0.1 * eio(seg(t, tTap + 0.6, tTap + 1.1)) : 0; ravi.reach('R', tp.clone().add(V3(0.02, lift, 0.05)), { n: V3(0, -1, 0.2).normalize(), f: V3(0, 0, -1) }); }
    else { const p = ravi.bone('spine01').getWorldPosition(new THREE.Vector3()).add(V3(-0.1, -0.22, -0.22)); ravi.reach('R', p, { n: V3(0, 1, 0.3).normalize(), f: V3(0.3, 0, -1).normalize() }); }
    ravi.holdInPalm(cd.group, 'R', 0.006, 0.02); cd.group.visible = act === 'tap';
  };
  const termScreen = (kind, t = 0) => term.draw((c, w, h) => { ui.bg(c, w, h, kind === 'ok' ? '#1E9E5A' : '#14171F'); if (kind === 'ok') ui.text(c, '✓', w / 2, h / 2, { size: 160, color: '#FFFFFF', weight: 900 }); else { ui.text(c, '250', w / 2, h * 0.4, { size: 80, color: '#FFFFFF', weight: 900 }); ui.text(c, kind === 'wait' ? '• • •' : 'TAP', w / 2, h * 0.75, { size: 44, color: '#9CC0FF' }); } });
  // ---------- data world timeline: the request hops house to house, the answer races back
  const tF = WT('four', 0), tAcq = WT('acquirer', 1), tNet = WT('network', 2), tIss = WT('issuer', 3), tVal = WT('valid', 4), tEn = WT('enough', 4), tFr = WT('fraud', 4), tApp = Ls(5), tBack = WT('races', 5);
  const tMoved = WT('moved', 6), tRes = WT('reserves', 7), tLater = WT('later', 7);
  const hop = (i) => HP[i].clone().add(V3(0, 1.05, 0.45));
  const applyData = (t) => {
    H.forEach((b, i) => { b.lamp.material.emissiveIntensity = 0; });
    if (t < Ls(1)) H.forEach((b, i) => { b.group.scale.setScalar(eob(seg(t, tF - 0.75 + i * 0.12, tF - 0.35 + i * 0.12)) + 0.01); }); else H.forEach((b) => b.group.scale.setScalar(1));
    roads.forEach((r, i) => r.set(HP[i].clone().add(V3(0, 0.05, 0)), HP[i + 1].clone().add(V3(0, 0.05, 0)), t < Ls(1) ? seg(t, tF, tF + 1.2) : 1));
    // request path
    const legs = [[Ls(1), tAcq], [tAcq + 0.2, tNet], [tNet + 0.2, tIss]];
    let p = null, txt = 'PAY 250?', col;
    if (t > Ls(1) - 0.2 && t < tApp) { p = hop(0); legs.forEach(([a, b], i) => { if (t > a) p = hop(i).lerp(hop(i + 1), eio(seg(t, a, b))); }); }
    if (t >= tApp && t < Ls(6)) { txt = 'APPROVED ✓'; col = '#1E9E5A'; const k = eio(seg(t, tBack - 0.3, tBack + 1.0)); const path = [hop(3), hop(2), hop(1), hop(0)], f = k * 3, i = Math.min(2, Math.floor(f)); p = path[i].clone().lerp(path[i + 1], f - i); }
    REQ.group.visible = !!p; if (p) { REQ.group.position.copy(p).add(V3(0, Math.sin(t * 8) * 0.02, 0)); setTxt(REQ, txt, col); }
    H.forEach((b, i) => { if (p && p.distanceTo(hop(i)) < 0.15) b.lamp.material.emissiveIntensity = 2; });
    // the checks at his bank
    CHK.forEach((b, i) => { const tt = [tVal, tEn, tFr][i]; b.group.visible = t > tt - 0.15 && t < Ls(6); b.group.position.copy(HP[3]).add(V3(-0.45, 1.5 - i * 0.22, 0.6)); b.group.scale.setScalar(eob(seg(t, tt - 0.15, tt + 0.2)) + 0.01); });
    // the catch: the money is only held; later it moves
    const hk = t > tMoved - 0.4; COINS.group.visible = hk; HOLD.group.visible = hk && t < tLater + 0.3; LATER.visible = t > tLater - 0.2;
    const mv = eio(seg(t, tLater + 0.2, tLater + 1.6)); COINS.group.position.copy(HP[3].clone().add(V3(-0.55, 0.05, 0.5)).lerp(HP[0].clone().add(V3(0.55, 0.05, 0.2)), mv)); COINS.group.position.y += Math.sin(mv * Math.PI) * 0.8;
    HOLD.group.position.copy(HP[3]).add(V3(-0.55, 0.3, 0.6)); HOLD.group.scale.setScalar(eob(seg(t, tRes - 0.2, tRes + 0.2)) * 1 + 0.01); LATER.position.set(0, 1.9, -0.5);
  };
  const sets = {
    C: { ...C, reset(t) { raviAt(t); termScreen(t > tTap + 0.3 ? 'wait' : 'tap', t); } },
    D: { ...D, reset(t) { applyData(t); } },
  };
  const { add, cut, tag, warn, done } = story(E, cam, sets);
  const head = (p, dy = 0.1) => p.headWorld().add(V3(0, dy, 0));
  const TP = () => term.group.localToWorld(V3(0, 0.03, 0));
  const voidCam = (a, b, l, fov = 42) => (lt, d) => { const k = eio(lt / d); return { p: camP(a, b, k), l, fov }; };

  // ===== L0 · Ravi taps his card, and in two seconds, four parties agree to let him pay.
  add({ id: 'S01', at: 0, set: 'C', note: 'cold open: barista POV across the counter, Ravi brings his card down onto the terminal',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.5, 1.62, -0.7], [-0.4, 1.58, -0.5], k), l: [0.05, 1.38, 0.85], fov: 40 }; },
    focus: () => head(ravi, 0), aperture: 0.003,
    update(lt, d, t) { raviAt(t, 'calm'); termScreen(t > tTap + 0.2 ? 'wait' : 'tap', t); } });
  add({ id: 'S02', at: tTap + 0.15, set: 'C', cut: true, note: 'macro: card on the terminal',
    cam: (lt, d) => { const p = TP(), k = eio(lt / d); return { p: [p.x + lerp(0.3, 0.24, k), p.y + 0.22, p.z + lerp(0.35, 0.3, k)], l: [p.x, p.y + 0.02, p.z], fov: 34 }; },
    focus: TP, aperture: 0.005,
    update(lt, d, t) { raviAt(t, 'calm'); termScreen('wait', t); } });
  add({ id: 'S03', at: tF - 0.8, set: 'D', whip: [0.14, 0], note: 'four little houses pop up on a winding road',
    cam: voidCam([0.6, 2.8, 4.4], [0.3, 2.5, 3.9], [0, 0.6, -0.4], 44), focus: () => V3(0, 0.5, -0.4), aperture: 0.001 });
  // ===== L1 · The café's payment provider sends the request to its bank, the acquirer.
  add({ id: 'S04', at: cut(1), set: 'D', note: 'the request (PAY 250?) leaves the café provider and hops to the acquirer',
    cam: voidCam([-0.2, 1.8, 3.4], [0.3, 1.7, 2.6], [0, 0.9, 0.6], 42), focus: () => REQ.group.position, aperture: 0.0015 });
  // ===== L2 · The acquirer passes it through the card network, like Visa or Mastercard,
  add({ id: 'S05', at: cut(2), set: 'D', note: 'on to the card network',
    cam: voidCam([0.4, 1.9, 2.4], [-0.1, 1.8, 1.4], [0, 0.8, -0.6], 42), focus: () => REQ.group.position, aperture: 0.0015,
    overlay(lt, d, t) { tag('e.g. Visa · Mastercard', hop(2), 0, -180, seg(t, WT('visa', 2) - 0.1, WT('visa', 2) + 0.2)); } });
  // ===== L3 · to his bank, the issuer.
  add({ id: 'S06', at: cut(3), set: 'D', note: 'and to his bank, the issuer',
    cam: voidCam([-0.3, 1.8, 0.6], [-0.2, 1.7, 0.2], [0.4, 0.8, -2.2], 40), focus: () => HP[3], aperture: 0.0015 });
  // ===== L4 · His bank checks: is the card valid, is there enough money, does this look like fraud?
  add({ id: 'S07', at: cut(4), set: 'D', note: 'three checks tick on, one by one',
    cam: voidCam([0.2, 1.5, 0.1], [0.1, 1.45, -0.2], [0.1, 1.2, -1.7], 40), focus: () => HP[3].clone().add(V3(-0.45, 1.3, 0.6)), aperture: 0.002 });
  // ===== L5 · Approved. And the answer races back the same way.
  add({ id: 'S08', at: cut(5), set: 'D', whip: [0.14, 0], note: 'APPROVED: the green slip races back down the road',
    cam: voidCam([0.8, 2.6, 3.6], [0.5, 2.3, 3.2], [0, 0.7, -0.5], 46), focus: () => REQ.group.position, aperture: 0.001 });
  // ===== L6 · Beep. But here's the catch: no money has moved yet.
  add({ id: 'S09', at: cut(6), set: 'C', cut: true, note: 'BEEP: the terminal flashes green, Ravi smiles',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.4, 1.62, -0.55], [-0.3, 1.6, -0.35], k), l: [0.05, 1.52, 0.95], fov: 34 }; },
    focus: () => head(ravi, 0), aperture: 0.003,
    update(lt, d, t) { raviAt(t, 'happy', eo(seg(lt, 0.1, 0.5)), 'hold', { head: [6, 0, 0], look: [0, 4] }); termScreen('ok'); } });
  add({ id: 'S10', at: tMoved - 0.6, set: 'D', whip: [-0.14, 0], note: 'his bank: the money is still sitting there',
    cam: voidCam([0.1, 1.3, -0.4], [0.0, 1.25, -0.7], [0.0, 0.5, -1.8], 40), focus: () => HP[3].clone().add(V3(-0.55, 0.2, 0.5)), aperture: 0.002,
    overlay(lt, d, t) { warn('NOT MOVED YET', 540, 300, seg(t, tMoved - 0.05, tMoved + 0.25)); } });
  // ===== L7 · Approval only reserves it. The real transfer happens later.
  add({ id: 'S11', at: cut(7), set: 'D', note: 'a gold lock clamps the money (reserved); later it flies to the café',
    cam: voidCam([0.6, 2.2, 1.6], [0.6, 3.0, 3.4], [0, 0.6, -0.6], 44), focus: () => COINS.group.position, aperture: 0.001,
    overlay(lt, d, t) { warn('RESERVED', 540, 300, seg(t, tRes - 0.05, tRes + 0.25) * (1 - seg(t, tLater - 0.3, tLater - 0.1))); } });
  // ===== L8 · That beep is a promise, not a payment.
  add({ id: 'S12', at: cut(8), set: 'C', cut: true, note: 'end: Ravi pockets his card and leaves; the terminal still glowing green',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.35, 1.6, -0.4], [-0.45, 1.7, -0.75], k), l: [0.05, 1.42, 1.0], fov: 38 }; },
    focus: () => head(ravi, 0), aperture: 0.002,
    update(lt, d, t) { raviAt(t, 'calm', 1, 'hold', { head: [6, 0, 0], look: [0, 4] }); ravi.group.position.z = 1.0 + lt * 0.25; termScreen('ok'); },
    overlay(lt, d, t) { warn('A PROMISE, NOT A PAYMENT', 540, 300, seg(t, WT('promise', 8) - 0.1, WT('promise', 8) + 0.2)); } });
  return done();
}
