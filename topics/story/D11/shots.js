// D11 · HOW 7 CHARACTERS NAME 3.5 TRILLION LINKS · Story 3D. Maya at her desk (shortens a link), the data world
// (a counter, base 62, the lookup, the guessable neighbours, the secret scramble), Ravi on his sofa (clicks it).
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { T } from './core/timing.js';
import { story, V3 } from './core/story.js';
import { Person, CAST_DATA } from './core/mh.js';
import * as P from './core/props.js';
import { livingRoom } from './core/sets.js';
import { office, dataVoid, slab, bigKey, booth, holdUp, typeOn, ui } from './core/places.js';

export const CAST = { maya: 'cast/maya', ravi: 'cast/ravi' };
export function buildShots(E, cam) {
  const O = office(E, { wall: '#EFE3D0', accent: '#81B29A' }), R = livingRoom(E), D = dataVoid(E, { bg: '#10142A', grid: '#E8A33A' });
  const maya = new Person(CAST_DATA.maya, { skin: '#C99272', shirt: '#81B29A', pants: '#2F3F66', hair: '#1E1410', hairStyle: 'long', shoes: '#F0F0F0' });
  const ravi = new Person(CAST_DATA.ravi, { skin: '#8A5A3C', shirt: '#E07A5F', pants: '#2E3645', hair: '#141010', hairStyle: 'cap', cap: '#3D5A80', sleeves: 'long', shoes: '#2B2B2B' });
  O.scene.add(maya.group); R.scene.add(ravi.group);
  const rPhone = P.phone({ h: 0.15 }); R.scene.add(rPhone.group);
  const lap = O.laptop;
  const LONG = 'shop.example/products/summer-sale/running-shoes?id=88412&color=blue&ref=newsletter';
  const SHORT = 'sho.rt/aZ3kP9q';
  // ---------- data world
  const LINK = slab(LONG, { w: 2.6, h: 0.2, color: '#FFFFFF', fg: '#14171F', font: '700 64px JetBrains Mono, monospace' }); D.scene.add(LINK.group);
  const SH = slab(SHORT, { w: 1.1, h: 0.26, color: '#E8A33A', fg: '#14171F', font: '900 96px JetBrains Mono, monospace' }); D.scene.add(SH.group);
  const CNT = slab('#125,000,041', { w: 1.1, h: 0.3, color: '#141821', fg: '#FFD84A', font: '900 120px JetBrains Mono, monospace', glowCol: '#E8A33A' }); D.scene.add(CNT.group);
  const cntLab = P.worldText('COUNTER', { size: 0.09, color: '#FFD3A0', font: '800 110px Inter' }); D.scene.add(cntLab);
  const ALPH = [['0–9', '#4FB3FF'], ['a–z', '#3BE37A'], ['A–Z', '#FF7A8A']].map(([s, c]) => { const b = slab(s, { w: 0.36, h: 0.22, color: c, fg: '#14171F', font: '900 110px Inter' }); D.scene.add(b.group); return b; });
  const POW = P.worldText('62⁷  ≈  3.5 TRILLION', { size: 0.12, color: '#FFFFFF', font: '900 120px Inter', glowCol: '#E8A33A' }); D.scene.add(POW);
  const SRV = booth('sho.rt', { color: '#E8A33A', w: 0.9, h: 0.8 }); SRV.group.position.set(0, 0, -0.6); D.scene.add(SRV.group);
  const NB = ['sho.rt/aZ3kP9p', 'sho.rt/aZ3kP9r', 'sho.rt/aZ3kP9s'].map((s) => { const b = slab(s, { w: 0.95, h: 0.18, color: '#2A2F3D', fg: '#C9CDD3', font: '800 80px JetBrains Mono, monospace' }); D.scene.add(b.group); return b; });
  const PRIV = slab('drive.example/private/tax-return.pdf', { w: 1.2, h: 0.18, color: '#FFE3E5', fg: '#E5363F', font: '800 60px JetBrains Mono, monospace' }); D.scene.add(PRIV.group);
  const KEY = bigKey({ color: '#F2B53A', s: 0.45 }); D.scene.add(KEY.group);
  const SCR = ['sho.rt/Q8xLw2m', 'sho.rt/7tVb0Kc', 'sho.rt/mE4zR1h'].map((s) => { const b = slab(s, { w: 0.95, h: 0.18, color: '#14261E', fg: '#9CF2C0', font: '800 80px JetBrains Mono, monospace' }); D.scene.add(b.group); return b; });
  const cacheTxt = new Map(); const setTxt = (s, txt, col) => { const k = txt + (col || ''); if (cacheTxt.get(s) !== k) { cacheTxt.set(s, k); s.set(txt, col); } };

  const WT = (word, line, k = 0) => { const ws = T.words.filter((w) => w.line === line && w.w.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word)); return (ws[k] || ws[0] || { s: T.lines[line].start }).s; };
  const Ls = (i) => T.lines[i].start;
  const camP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  // ---------- people
  const mayaDesk = (t, face = 'focus', k = 1, type = true, extra = {}) => {
    maya.group.position.set(0, 0, 0.02); maya.group.rotation.y = 0;
    maya.sit(maya.withFace({ shL: [30, 0, 10], shR: [30, 0, 10], elL: 60, elR: 60, spine: [10, 0, 0], head: [12, 0, 0], look: [0, 12], ...extra }, face, k)); maya.B.root.position.y = 0.56; maya.life(t, 0.7);
    maya.group.updateMatrixWorld(true); typeOn(maya, lap, t, type ? 1 : 0);
  };
  const lapScreen = (kind) => lap.draw((c, w, h) => { ui.bg(c, w, h, '#F4F6FA'); ui.box(c, 0, 0, w, 60, '#2B2F3A', 0); ui.text(c, 'sho.rt', w / 2, 30, { size: 26, color: '#C9CDD3', weight: 600 });
    ui.text(c, 'Shorten a link', w / 2, 130, { size: 50, weight: 900 }); ui.box(c, 40, 180, w - 80, 70, '#E6E9EF', 12); c.save(); c.beginPath(); c.rect(50, 180, w - 100, 70); c.clip(); ui.text(c, LONG, 60, 215, { size: 24, align: 'left', color: '#5A6372', weight: 600, font: 'JetBrains Mono' }); c.restore();
    if (kind === 'short') { ui.box(c, w * 0.15, 300, w * 0.7, 110, '#E8A33A', 20); ui.text(c, SHORT, w / 2, 355, { size: 52, weight: 900, font: 'JetBrains Mono' }); } });
  const PH = { c: [0.3, 0.02, 0.03, 0.05, 0.07], sp: 0.05, op: 0.7 };
  const raviSofa = (t, face = 'calm', k = 1, scr = 'link', extra = {}) => { ravi.group.position.set(-0.38, 0, 0.1); ravi.group.rotation.y = 0.12; ravi.sit(ravi.withFace({ shR: [26, 0, -6], elR: 100, wrR: [-15, -70, 0], handR: PH, shL: [20, 0, 8], elL: 72, handL: 'relaxed', head: [20, -6, 0], spine: [6, 0, 0], look: [0, 8], ...extra }, face, k)); ravi.B.root.position.y = 0.52; ravi.life(t, 0.8); holdUp(ravi, rPhone, 'R');
    rPhone.draw((c, w, h) => { ui.bg(c, w, h, '#F4F6FA');
      if (scr === 'link') { ui.text(c, 'Maya', 40, 70, { size: 34, align: 'left' }); ui.box(c, 30, 130, w - 90, 130, '#E6E9EF', 24); ui.text(c, 'look at these!', 60, 170, { size: 30, align: 'left', weight: 600 }); ui.text(c, SHORT, 60, 225, { size: 32, align: 'left', color: '#1F6FEB', font: 'JetBrains Mono' }); }
      if (scr === 'shop') { ui.box(c, 0, 0, w, 90, '#E8A33A', 0); ui.text(c, 'shop.example', w / 2, 45, { size: 32 }); ui.text(c, 'Running shoes', w / 2, 200, { size: 40 }); ui.box(c, 80, 250, w - 160, 200, '#3D8BFF', 30); ui.text(c, '2,999', w / 2, 520, { size: 46, weight: 900 }); }
      if (scr === 'priv') { ui.box(c, 0, 0, w, 90, '#E5363F', 0); ui.text(c, 'drive.example', w / 2, 45, { size: 32, color: '#FFFFFF' }); ui.text(c, 'tax-return.pdf', w / 2, 200, { size: 38 }); ui.text(c, "someone else's", w / 2, 280, { size: 30, color: '#E5363F', weight: 700 }); for (let i = 0; i < 6; i++) ui.box(c, 60, 330 + i * 34, w - 120 - (i % 3) * 40, 16, '#C9CDD3', 6); } }); };
  // ---------- data world timeline
  const tSeven = WT('seven', 0), tCnt = WT('counter', 2), tNum = WT('number', 2), t62 = WT('base', 3), tDig = WT('digits', 3), tLow = WT('lowercase', 3), tUp = WT('uppercase', 3), tPow = WT('power', 4), tTril = WT('trillion', 4);
  const tDec = WT('decodes', 5), tFinds = WT('finds', 5), tRed = WT('redirects', 5), tGuess = WT('guessable', 6), tChange = WT('change', 7), tLand = WT('land', 7), tScr = WT('scramble', 8), tSec = WT('secret', 8);
  const applyData = (t) => {
    const hideAll = () => { [LINK, SH, CNT, ...ALPH, ...NB, PRIV, ...SCR].forEach((s) => (s.group.visible = false)); POW.visible = false; cntLab.visible = false; KEY.group.visible = false; SRV.group.visible = false; };
    hideAll();
    if (t < Ls(2)) { // the long link squeezes into seven characters
      const k = eio(seg(t, tSeven - 0.5, tSeven + 0.2)); LINK.group.visible = k < 0.98; LINK.group.position.set(0, 1.2, 0); LINK.group.scale.set(1 - k * 0.6, 1 - k * 0.5, 1); LINK.group.rotation.set(0, 0, Math.sin(t * 3) * 0.02);
      SH.group.visible = k > 0.5; SH.group.position.set(0, 1.2, 0.05); SH.group.scale.setScalar(Math.max(0.01, eob(seg(t, tSeven - 0.1, tSeven + 0.4))));
      if (t > Ls(1) - 0.1) { POW.visible = true; POW.position.set(0, 1.62, 0); POW.scale.setScalar(eob(seg(t, Ls(1) + 0.4, Ls(1) + 0.9)) + 0.01); }
      return;
    }
    if (t < Ls(5)) { // counter → number → base 62 → 62^7
      CNT.group.visible = true; cntLab.visible = true; CNT.group.position.set(0, 1.55, 0); cntLab.position.set(0, 1.8, 0);
      setTxt(CNT, t > tNum - 0.1 ? '#125,000,042' : '#125,000,041'); CNT.group.scale.setScalar(1 + 0.08 * Math.exp(-Math.max(0, t - tNum + 0.1) * 6) * (t > tNum - 0.1 ? 1 : 0));
      SH.group.visible = t > t62 - 0.3; SH.group.position.set(0, 0.95, 0.05);
      const enc = 'aZ3kP9q', n = Math.floor(clamp(seg(t, tDig, tUp + 0.4)) * 7); setTxt(SH, 'sho.rt/' + enc.slice(0, n) + '·'.repeat(7 - n));
      ALPH.forEach((b, i) => { const tt = [tDig, tLow, tUp][i]; b.group.visible = t > tt - 0.15 && t < Ls(4) - 0.1; b.group.position.set((i - 1) * 0.42, 0.62, 0.2); b.group.scale.setScalar(eob(seg(t, tt - 0.15, tt + 0.2)) + 0.01); });
      if (t > Ls(4) - 0.1) { POW.visible = true; POW.position.set(0, 0.6, 0.2); setTxt; POW.scale.setScalar(eob(seg(t, tPow - 0.2, tPow + 0.3)) + 0.01); }
      return;
    }
    if (t < Ls(6)) { // lookup: short → server → long link out
      SRV.group.visible = true; SRV.lamp.material.emissiveIntensity = t > tFinds ? 2 : 0;
      const a = eio(seg(t, tDec - 0.6, tDec + 0.2)); SH.group.visible = a < 0.97; SH.group.position.set(lerp(-0.2, 0, a), lerp(1.4, 0.7, a), lerp(1.0, -0.2, a)); SH.group.scale.setScalar(1 - a * 0.5);
      const b = eio(seg(t, tFinds - 0.1, tRed)); LINK.group.visible = b > 0.02; LINK.group.position.set(0, lerp(0.6, 1.35, b), lerp(-0.2, 0.6, b)); LINK.group.scale.set(0.55, 0.9, 1);
      return;
    }
    if (t < Ls(8)) { // neighbours: aZ3kP9p, q, r, s
      SRV.group.visible = true; SH.group.visible = true; SH.group.position.set(0, 1.05, 0.4); SH.group.scale.setScalar(0.86);
      setTxt(SH, t > tChange + 0.3 ? 'sho.rt/aZ3kP9r' : SHORT, t > tChange + 0.3 ? '#E5363F' : undefined);
      NB.forEach((b, i) => { const k = eob(seg(t, tGuess - 0.4 + i * 0.12, tGuess + i * 0.12)); b.group.visible = k > 0.01 && t < tChange; b.group.position.set(0, [1.35, 0.75, 0.5][i], 0.4); b.group.scale.setScalar(k * 0.86 + 0.01); });
      PRIV.group.visible = t > tLand - 0.2; PRIV.group.position.set(0, lerp(0.3, 0.72, eo(seg(t, tLand - 0.2, tLand + 0.4))), 0.6); PRIV.group.scale.setScalar(0.85);
      return;
    }
    // scramble with a secret
    KEY.group.visible = true; KEY.group.position.set(0, 1.1, 0.2); KEY.group.rotation.set(0, t * 3, Math.PI / 2 * 0.0);
    CNT.group.visible = true; CNT.group.position.set(0, 1.62, 0); setTxt(CNT, '#125,000,042'); cntLab.visible = false;
    SCR.forEach((b, i) => { const k = eo(seg(t, tScr - 0.2 + i * 0.35, tScr + 0.4 + i * 0.35)); b.group.visible = k > 0.01; b.group.position.set(Math.sin(i * 2.3) * 0.25, lerp(1.1, 0.7 - i * 0.24, k), 0.35); b.group.scale.setScalar(0.8); });
  };
  const sets = {
    O: { ...O, reset(t) { mayaDesk(t); lapScreen('long'); } },
    R: { ...R, reset(t) { raviSofa(t); } },
    D: { ...D, reset(t) { applyData(t); } },
  };
  const { add, cut, tag, warn, done } = story(E, cam, sets);
  const head = (p, dy = 0.1) => p.headWorld().add(V3(0, dy, 0));
  const SCRN = () => lap.lid.localToWorld(V3(0, 0.12, 0));
  const overShoulder = (a, b) => (lt, d) => { const s = SCRN(), k = eio(lt / d); return { p: [s.x + lerp(a[0], b[0], k), s.y + lerp(a[1], b[1], k), s.z + lerp(a[2], b[2], k)], l: [s.x, s.y, s.z], fov: 34 }; };
  const deskFace = (a, b) => (lt, d) => { const k = eio(lt / d); return { p: camP(a, b, k), l: [0, 1.15, 0.1], fov: 32 }; };
  const voidCam = (a, b, l, fov = 40) => (lt, d) => { const k = eio(lt / d); return { p: camP(a, b, k), l, fov }; };
  const sofaCam = (a, b) => (lt, d) => { const k = eio(lt / d); return { p: camP(a, b, k), l: [-0.33, 1.0, 0.2], fov: 34 }; };

  // ===== L0 · Maya pastes a giant link, and gets back just seven characters.
  add({ id: 'S01', at: 0, set: 'O', note: 'cold open: high over her shoulder, a monster link pasted into the box',
    cam: overShoulder([0.36, 0.46, -0.7], [0.3, 0.4, -0.58]), focus: SCRN, aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'focus'); lapScreen(t > tSeven - 0.3 ? 'short' : 'long'); } });
  add({ id: 'S02', at: tSeven - 0.7, set: 'D', whip: [0.14, 0], note: 'the long link crushes down into seven characters',
    cam: voidCam([0, 1.3, 3.4], [0, 1.25, 2.9], [0, 1.2, 0]), focus: () => V3(0, 1.2, 0), aperture: 0.0015 });
  // ===== L1 · Seven characters can name three and a half trillion links.
  add({ id: 'S03', at: cut(1), set: 'O', cut: true, note: 'her face: wait, how?',
    cam: deskFace([0.2, 1.4, 1.25], [0.15, 1.38, 1.1]), focus: () => head(maya, 0), aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'surprise', eo(seg(lt, 0, 0.4)), false, { head: [0, 0, -5], look: [0, 0] }); lapScreen('short'); } });
  add({ id: 'S04', at: WT('three', 1) - 0.2, set: 'D', whip: [0.14, 0], note: '62⁷ ≈ 3.5 TRILLION above the little link',
    cam: voidCam([0.2, 1.45, 2.9], [0, 1.42, 2.6], [0, 1.4, 0]), focus: () => V3(0, 1.4, 0), aperture: 0.002 });
  // ===== L2 · The shortener gives every new link a number, from a counter.
  add({ id: 'S05', at: cut(2), set: 'D', note: 'a big counter clicks to the next number',
    cam: voidCam([0.5, 1.6, 2.9], [0.15, 1.55, 2.5], [0, 1.45, 0]), focus: () => V3(0, 1.55, 0), aperture: 0.002 });
  // ===== L3 · Then it writes that number in base sixty-two: digits, lowercase and uppercase letters.
  add({ id: 'S06', at: cut(3), set: 'D', whip: [-0.14, 0], note: 'three blocks of symbols (0–9, a–z, A–Z) spell out aZ3kP9q',
    cam: voidCam([0, 1.3, 3.1], [0, 1.2, 2.7], [0, 1.0, 0.1]), focus: () => V3(0, 0.95, 0.1), aperture: 0.0015 });
  // ===== L4 · Sixty-two to the power seven is about three and a half trillion.
  add({ id: 'S07', at: cut(4), set: 'D', note: '62⁷ ≈ 3.5 TRILLION lands under the link',
    cam: voidCam([-0.3, 1.0, 2.6], [0, 0.95, 2.2], [0, 0.85, 0.1]), focus: () => V3(0, 0.75, 0.2), aperture: 0.002 });
  // ===== L5 · Ravi clicks it. The server decodes the number, finds the long link, and redirects him.
  add({ id: 'S08', at: cut(5), set: 'R', whip: [0.14, 0], note: "Ravi on his sofa taps Maya's link",
    cam: sofaCam([0.6, 1.4, 2.3], [0.45, 1.35, 2.05]), focus: () => rPhone.group.position, aperture: 0.003,
    update(lt, d, t) { raviSofa(t, 'calm'); } });
  add({ id: 'S09', at: tDec - 0.6, set: 'D', whip: [-0.14, 0], note: 'the short link flies into the server; the long link comes out',
    cam: voidCam([0.3, 1.3, 3.2], [0, 1.25, 2.8], [0, 0.85, -0.1]), focus: () => V3(0, 0.8, -0.2), aperture: 0.0015 });
  add({ id: 'S10', at: tRed - 0.1, set: 'R', whip: [0.14, 0], note: 'his phone lands on the shoe shop',
    cam: (lt, d) => { const p = rPhone.group.position, k = eio(lt / d); return { p: [p.x + lerp(0.28, 0.2, k), p.y + 0.16, p.z + lerp(0.34, 0.27, k)], l: [p.x, p.y, p.z], fov: 34 }; },
    focus: () => rPhone.group.position, aperture: 0.004,
    update(lt, d, t) { raviSofa(t, 'happy', 0.6, 'shop'); } });
  // ===== L6 · The catch: a plain counter makes links guessable.
  add({ id: 'S11', at: cut(6), set: 'D', whip: [-0.14, 0], note: "the link's neighbours line up: …p, …q, …r, …s",
    cam: voidCam([0.4, 1.2, 2.6], [0.1, 1.1, 2.2], [0, 0.95, 0.4]), focus: () => V3(0, 0.95, 0.4), aperture: 0.002,
    overlay(lt, d, t) { warn('GUESSABLE', 540, 300, seg(t, tGuess - 0.05, tGuess + 0.25)); } });
  // ===== L7 · Change one letter, and you land on someone else's link.
  add({ id: 'S12', at: cut(7), set: 'D', note: 'q becomes r: a stranger\'s private file pops up',
    cam: voidCam([0.1, 1.2, 2.2], [0, 1.2, 1.9], [0, 1.15, 0.4]), focus: () => V3(0, 1.1, 0.45), aperture: 0.002 });
  add({ id: 'S13', at: tLand + 0.1, set: 'R', whip: [0.14, 0], note: "Ravi's face: oops, someone's tax return",
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.1, 1.25, 1.2], [-0.15, 1.22, 1.05], k), l: [-0.35, 1.12, 0.2], fov: 32 }; },
    focus: () => head(ravi, 0), aperture: 0.004,
    update(lt, d, t) { raviSofa(t, 'shock', eo(seg(lt, 0, 0.3)), 'priv', { head: [4, -6, 6], look: [0, 4] }); } });
  // ===== L8 · So real systems scramble the number with a secret first.
  add({ id: 'S14', at: cut(8), set: 'D', whip: [-0.14, 0], note: 'a secret key spins; the numbers come out as random-looking links',
    cam: voidCam([0, 1.3, 2.4], [0, 1.4, 3.3], [0, 1.0, 0.2], 42), focus: () => V3(0, 1.0, 0.3), aperture: 0.0015,
    overlay(lt, d, t) { warn('+ SECRET', 540, 300, seg(t, tSec - 0.05, tSec + 0.25)); } });
  return done();
}
