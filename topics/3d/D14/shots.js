// D14 · TAP TO PAY: FOUR PARTIES IN SECONDS. World (front → back, zig-zag): the card reader, the shop's payment
// provider (violet), the acquirer bank (amber), the card network (cyan), your bank, the issuer (mint).
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import * as K from './core/kit.js';
import { stamp, bigNum, terminal } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [10, 26] }).scene;
  const POS = V3(0, 0.5, 1.9), PSP = V3(0.38, 0, 0.7), ACQ = V3(-0.38, 0, -0.5), NET = V3(0.38, 0, -1.7), ISS = V3(-0.38, 0, -2.9);
  const rd = K.phone({ h: 0.8 }); rd.group.position.copy(POS); rd.group.rotation.set(-0.85, 0, 0); scene.add(rd.group, base(0.7, 0.5, POS, 'mint'));
  const node = (p, accent, units) => { const s = K.server({ units, w: 0.6, d: 0.55, uh: 0.2, accent }); s.group.position.copy(p); scene.add(s.group, base(0.85, 0.75, p, accent)); return s; };
  node(PSP, 'violet', 3); node(ACQ, 'amber', 3); node(NET, 'cyan', 3); node(ISS, 'mint', 3);
  const top = (p, h) => V3(p.x, h, p.z);
  const HTOP = { psp: 0.6, acq: 0.6, net: 0.6, iss: 0.6 };
  const PTS = [[POS.x, POS.y + 0.25, POS.z - 0.2], [PSP.x, HTOP.psp + 0.1, PSP.z], [ACQ.x, HTOP.acq + 0.1, ACQ.z], [NET.x, HTOP.net + 0.1, NET.z], [ISS.x, HTOP.iss + 0.1, ISS.z]];
  const PTS2 = []; PTS.forEach((p, i) => { PTS2.push(p); const q = PTS[i + 1]; if (q) PTS2.push([(p[0] + q[0]) / 2, Math.max(p[1], q[1]) + 0.05, (p[2] + q[2]) / 2]); });
  const P = K.path(PTS2, { color: 'cyan', k: 0.05, r: 0.005 }); scene.add(P.group);
  const stop = [0, 0.25, 0.5, 0.75, 1]; // path fractions at each party (path.at is by control points, close enough for 5 evenly spread points)
  const ctex = K.canvasTex(512, 324); { const c = ctex.ctx; c.fillStyle = '#16203A'; c.fillRect(0, 0, 512, 324); c.fillStyle = C.amber; c.fillRect(48, 110, 80, 60); c.fillStyle = '#C9D1DC'; c.font = '700 40px Mono, monospace'; c.fillText('•••• 4242', 48, 250); c.strokeStyle = C.mint; c.lineWidth = 6; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(420, 80, 14 + i * 14, -0.7, 0.7); c.stroke(); } ctex.update(); }
  const cg = K.gloss('#16203A'); const card = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.215, 0.012), [cg, cg, cg, cg, new THREE.MeshBasicMaterial({ map: ctex.tex, toneMapped: false }), cg]); scene.add(card);
  const cardEdge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.235, 0.006), new THREE.MeshBasicMaterial({ color: C.mint, toneMapped: false })); card.add(cardEdge); cardEdge.position.z = -0.006;
  const REQ = K.orb({ color: 'amber', r: 0.05 }); scene.add(REQ);
  const HOLD = K.glassBox({ s: 0.4, accent: 'amber' }); HOLD.group.position.set(ISS.x + 0.15, 0.3, ISS.z + 0.75); scene.add(HOLD.group);
  const COIN = K.block({ s: 0.18, color: 'amber', k: 1.4 }); COIN.position.copy(HOLD.group.position); scene.add(COIN);
  const screen = (mode) => { const c = rd.screen.ctx, w = rd.screen.w, h = rd.screen.h; c.fillStyle = '#0D1117'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = mode === 'ok' ? C.mint : C.white; c.font = '900 64px Inter'; c.fillText(mode === 'ok' ? 'APPROVED' : mode === 'wait' ? 'Processing' : 'Tap card', w / 2, 330);
    c.fillStyle = '#7A8496'; c.font = '700 44px Mono, monospace'; c.fillText('$12.50', w / 2, 460);
    c.strokeStyle = mode === 'ok' ? C.mint : C.cyan; c.lineWidth = 10; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w / 2, 700, 40 + i * 34, -0.7, 0.7); c.stroke(); }
    rd.screen.update(); };
  const world = {
    scene,
    reset(t) { REQ.visible = false; P.show(0, 1); HOLD.group.visible = false; COIN.visible = false; card.position.copy(POS).add(V3(0.05, 0.25, 0.3)); card.rotation.set(-0.85, 0, 0); screen('wait'); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const go = (u0, u1, k, col = 'amber') => { if (k <= 0 || k >= 1) { REQ.visible = false; return; } REQ.visible = true; K.setOrbColor(REQ, col); REQ.position.copy(P.at(lerp(u0, u1, eio(k)))); };
  const CHAIN = (lt, d, z0 = 0, z1 = 0) => { const k = eio(lt / d); return { p: [lerp(0.25, -0.15, k), 5.6, 3.7 + lerp(z0, z1, k)], l: [0, 0, -0.55 + lerp(z0, z1, k) * 0.5], fov: 50 }; };
  const name = (t, p, k, col, dx = 160) => label(t, p, dx * (p.x > 0 ? 1 : -1), -80, k, col);

  add({ id: 'S01', at: cut(0), note: 'hook: card taps the reader, camera pulls back to reveal four parties in a chain', chapter: null,
    cam: (lt, d) => { const k = eio(seg(lt, 1.2, d)); return { p: [lerp(0.2, 0.25, k), lerp(1.9, 5.6, k), lerp(POS.z + 1.6, 3.9, k)], l: [0, lerp(POS.y, 0, k), lerp(POS.z, -0.5, k)], fov: lerp(42, 50, k) }; },
    update(lt) { const u = eob(seg(lt, 0.1, 0.6)); card.position.copy(POS).add(V3(0.05, lerp(0.8, 0.25, u), lerp(0.6, 0.3, u))); screen(lt > 0.6 ? 'wait' : 'tap'); go(0, 1, seg(lt, 1.6, 4.6)); },
    overlay(lt, d) { hook(lt, d, 'TAP = 4 PARTIES AGREE', 'IN SECONDS', 'mint', 100); } });

  add({ id: 'S02', at: cut(1), note: 'request: reader → payment provider → acquirer', chapter: { n: 1, title: 'The request', sub: 'four parties' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => CHAIN(lt, d, 0.2, 0),
    update(lt) { const tA = W('acquirer.', 1); go(0, 0.25, seg(lt, 0.3, 1.2)); if (lt > 1.2) go(0.25, 0.5, seg(lt, tA - 1.0, tA)); },
    overlay(lt) { name("shop's payment provider", top(PSP, HTOP.psp), seg(lt, W('provider', 1) - 0.3, W('provider', 1)), 'violet'); name('acquirer (shop\'s bank)', top(ACQ, HTOP.acq), seg(lt, W('acquirer.', 1) - 0.3, W('acquirer.', 1)), 'amber'); } });

  add({ id: 'S03', at: cut(2), note: 'acquirer → card network → issuer (your bank)', chapter: { n: 1, title: 'The request', sub: 'four parties' },
    cam: (lt, d) => CHAIN(lt, d, 0, -0.3),
    update(lt) { const tN = W('network,', 2), tI = W('issuer.', 2); go(0.5, 0.75, seg(lt, tN - 1.4, tN)); if (lt > tN) go(0.75, 1, seg(lt, tI - 1.2, tI)); },
    overlay(lt) { const tN = W('network,', 2), tV = W('Visa', 2), tI = W('issuer.', 2); name('card network', top(NET, HTOP.net), seg(lt, tN - 0.3, tN), 'cyan'); if (lt > tV) label('e.g. Visa / Mastercard', top(NET, HTOP.net - 0.4), 170, 40, seg(lt, tV - 0.1, tV + 0.2), 'cyan'); name('issuer (your bank)', top(ISS, HTOP.iss), seg(lt, tI - 0.3, tI), 'mint'); } });

  add({ id: 'S04', at: cut(3), note: 'the issuer checks: valid card, enough money or credit, fraud', chapter: { n: 2, title: 'Your bank decides', sub: 'three checks' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [ISS.x + lerp(0.3, 0.2, k), lerp(2.7, 2.5, k), ISS.z + lerp(2.4, 2.1, k)], l: [ISS.x, 0.45, ISS.z], fov: 46 }; },
    update(lt) {},
    overlay(lt) { const a = W('valid,', 3), b = W('money', 3), f = W('fraud?', 3); terminal([['issuer checks', 'white'], [lt > a ? '✓ card valid' : '', 'mint'], [lt > b ? '✓ money or credit available' : '', 'mint'], [lt > f ? '✓ fraud score: low' : '', 'mint']], 80, 360, 920, { k: seg(lt, 0.2, 0.5), typed: 999 }); } });

  add({ id: 'S05', at: cut(4), note: 'APPROVED: a mint answer races back down the chain to the reader', chapter: { n: 2, title: 'Your bank decides', sub: 'three checks' },
    cam: (lt, d) => CHAIN(lt, d, -0.3, 0.1),
    update(lt) { go(1, 0, seg(lt, 0.4, 2.6), 'mint'); screen(lt > 2.6 ? 'ok' : 'wait'); },
    overlay(lt) { stamp('APPROVED', 540, 560, { color: 'mint', k: seg(lt, 0.0, 0.3), size: 72, rot: -0.04 }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: no money moved; the issuer only reserves it (amber coin in a glass hold box); transfer later', chapter: { n: 3, title: 'The catch', sub: 'nothing moved yet' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [ISS.x + lerp(0.5, 0.35, k), lerp(2.6, 2.4, k), ISS.z + lerp(2.6, 2.3, k)], l: [ISS.x + 0.1, 0.4, ISS.z + 0.35], fov: 46 }; },
    update(lt) { const tR = W('reserves', 5); HOLD.group.visible = lt > tR - 0.2; HOLD.group.scale.setScalar(eob(seg(lt, tR - 0.2, tR + 0.3)) + 0.001); HOLD.group.rotation.y = lt * 0.6; COIN.visible = true; COIN.rotation.y = lt; },
    overlay(lt) { const tN = W('moved', 5), tR = W('reserves', 5), tL = W('later.', 5); bigNum('$0 MOVED', 540, 560, { size: 120, color: 'coral', k: seg(lt, tN - 0.3, tN) * (1 - seg(lt, tR - 0.3, tR)), sub: 'at the moment of approval' }); label('$12.50 on hold', HOLD.group.position, 150, -140, seg(lt, tR, tR + 0.3), 'amber'); terminal([['transfer: later (clearing & settlement)', 'amber']], 80, 360, 920, { k: seg(lt, tL - 0.6, tL - 0.2), typed: (lt - tL + 0.6) * 40 }); } });

  add({ id: 'S07', at: cut(6), note: 'outro: back at the reader showing APPROVED; promise, not payment', chapter: { n: 3, title: 'The catch', sub: 'nothing moved yet' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.3, 0.1, k), lerp(2.1, 2.0, k), POS.z + lerp(1.9, 1.7, k)], l: [POS.x, POS.y, POS.z], fov: 44 }; },
    update(lt) { screen('ok'); card.position.copy(POS).add(V3(0.9 * eio(seg(lt, 0.0, 0.8)), 0.25, 0.3)); },
    overlay(lt) { const tP = W('promise,', 6); stamp('PROMISE, NOT PAYMENT', 540, 560, { color: 'amber', k: seg(lt, tP - 0.2, tP + 0.2), size: 60, rot: -0.04 }); } });

  cue(cut(0) + 0.6, 'pop', { db: -4 }); cue(cut(4) + 2.6, 'sparkle', { db: -6 }); cue(cut(5) + W('moved', 5), 'thud', { db: -5 });
  return { ...done(3), world };
}
