// D08 · TWO WITHDRAWALS, SAME MILLISECOND: ONE VANISHES. World: the account row (violet glass box with a balance
// screen, back-centre) and two requests: A (mint, left) withdrawing 400 and B (amber, right) withdrawing 300.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp, terminal } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, monitor, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const ROW = V3(0, 0.75, -0.6), A = V3(-0.42, 0.7, 1.5), B = V3(0.42, 0.7, 1.5);
  const row = K.glassBox({ s: 0.7, accent: 'violet' }); row.group.position.copy(ROW); scene.add(row.group, base(1.4, 1.0, ROW, 'violet'));
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, ROW.y - 0.35, 12), K.gloss('#1A2030')); ped.position.set(ROW.x, (ROW.y - 0.35) / 2, ROW.z); scene.add(ped);
  const bal = monitor({ at: ROW.clone().add(V3(0, 0.75, 0)), w: 0.8, h: 0.36, edge: 'violet', px: 400, stand: false }); scene.add(bal.group);
  const atm = (p, col, txt) => { const m = monitor({ at: p, w: 0.5, h: 0.36, edge: col, px: 360 }); m.group.rotation.y = p.x < 0 ? 0.2 : -0.2; scene.add(m.group, base(0.6, 0.5, p, col)); m.txt = txt; return m; };
  const mA = atm(A, 'mint', 'A'), mB = atm(B, 'amber', 'B');
  const PA = K.path([[A.x, 1.05, A.z - 0.1], [-0.35, 1.3, 0.5], [ROW.x - 0.1, 0.9, ROW.z + 0.3]], { color: 'mint', k: 0.05, r: 0.005 }); scene.add(PA.group);
  const PB = K.path([[B.x, 1.05, B.z - 0.1], [0.35, 1.3, 0.5], [ROW.x + 0.1, 0.9, ROW.z + 0.3]], { color: 'amber', k: 0.05, r: 0.005 }); scene.add(PB.group);
  const OA = K.orb({ color: 'mint', r: 0.06 }), OB = K.orb({ color: 'amber', r: 0.06 }); scene.add(OA, OB);
  // the lock: a shackle (half torus) over a block
  const lock = new THREE.Group(); const lb = K.block({ s: 0.2, color: 'coral', k: 0.9 }); lb.scale.set(1.2, 1, 0.6); lock.add(lb); const sh = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 24, Math.PI), new THREE.MeshBasicMaterial({ color: C.coral, toneMapped: false })); sh.position.y = 0.1; lock.add(sh); lock.position.copy(ROW).add(V3(0, 0.05, 0.42)); scene.add(lock);

  const showBal = (v, col = C.white) => bal.draw((c, w, h) => { c.fillStyle = '#7A8496'; c.font = '700 26px Mono, monospace'; c.fillText('balance', 20, 36); c.fillStyle = col; c.font = '900 96px Inter'; c.textAlign = 'right'; c.fillText(String(v), w - 24, h / 2 + 20); });
  const showAtm = (m, lines, col) => m.draw((c, w, h) => { c.fillStyle = C[col]; c.font = '900 36px Inter'; c.fillText(`Request ${m.txt}`, 16, 34); lines.forEach(([s, cl], i) => { c.fillStyle = cl || C.white; c.font = '700 28px Mono, monospace'; c.fillText(s, 16, 96 + i * 52); }); });
  const go = (o, p, u, back = false) => { if (u <= 0 || u >= 1) { o.visible = false; return; } o.visible = true; o.position.copy(p.at(back ? 1 - eio(u) : eio(u))); };
  const world = {
    scene,
    reset(t) { OA.visible = OB.visible = false; PA.show(0, 1); PB.show(0, 1); lock.visible = false; showBal(500); showAtm(mA, [['withdraw 400']], 'mint'); showAtm(mB, [['withdraw 300']], 'amber'); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const WIDE = (lt, d, dx = 0) => { const k = eio(lt / d); return { p: [lerp(0.2 + dx, 0.4 + dx, k), lerp(3.1, 3.4, k), lerp(4.6, 4.2, k)], l: [0, 0.55, lerp(0.3, 0.0, k)], fov: 50 }; };
  const ROWCAM = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.2, 0.0, k), lerp(1.7, 1.6, k), lerp(1.6, 1.3, k)], l: [0, 1.25, ROW.z], fov: 46 }; };

  add({ id: 'S01', at: cut(0), note: 'hook: A and B fire at the row at the same instant', chapter: null,
    cam: (lt, d) => WIDE(lt, d),
    update(lt) { go(OA, PA, seg(lt, 0.5, 1.6)); go(OB, PB, seg(lt, 0.5, 1.6)); },
    overlay(lt, d) { hook(lt, d, 'ONE WITHDRAWAL VANISHES', 'SAME ACCOUNT · SAME MILLISECOND', 'coral', 88); } });

  add({ id: 'S02', at: cut(1), note: 'the balance: 500', chapter: { n: 1, title: 'The race', sub: 'read, then write' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: ROWCAM, update(lt) { showBal(500); }, overlay(lt) {} });

  add({ id: 'S03', at: cut(2), note: 'A reads 500; B reads 500 (both orbs go to the row and come back carrying 500)', chapter: { n: 1, title: 'The race', sub: 'read, then write' },
    cam: (lt, d) => WIDE(lt, d, 0),
    update(lt) { const tA = W('reads', 2), tB = W('also', 2); go(OA, PA, seg(lt, 0, tA + 0.4)); go(OA, PA, seg(lt, tA + 0.4, tA + 1.4), true); if (lt > tA + 1.4) showAtm(mA, [['withdraw 400'], ['read: 500', C.mint]], 'mint');
      go(OB, PB, seg(lt, tB - 0.6, tB + 0.3)); go(OB, PB, seg(lt, tB + 0.3, tB + 1.3), true); if (lt > tB + 1.3) showAtm(mB, [['withdraw 300'], ['read: 500', C.amber]], 'amber'); },
    overlay(lt) {} });

  add({ id: 'S04', at: cut(3), note: 'A writes 100 (balance shows 100), then B writes 200 over it', chapter: { n: 1, title: 'The race', sub: 'read, then write' },
    cam: ROWCAM,
    update(lt) { const t1 = W('writes', 3), t2 = W('then', 3); showAtm(mA, [['withdraw 400'], ['read: 500', C.mint], ['write: 100', C.mint]], 'mint'); showAtm(mB, [['withdraw 300'], ['read: 500', C.amber], ['write: 200', C.amber]], 'amber'); showBal(lt < t1 ? 500 : lt < t2 + 1.2 ? 100 : 200, lt < t1 ? C.white : lt < t2 + 1.2 ? C.mint : C.amber); },
    overlay(lt) {} });

  add({ id: 'S05', at: cut(4), note: '700 left the account, balance says 200: A’s write is lost', chapter: { n: 1, title: 'The race', sub: 'read, then write' },
    cam: (lt, d) => WIDE(lt, d, -0.2),
    update(lt) { showBal(200, C.amber); showAtm(mA, [['withdraw 400'], ['write: 100', C.mint], ['LOST', C.coral]], 'mint'); },
    overlay(lt) { const tS = W('seven', 4), tL = W('lost', 4); readout('cash paid out', '700', { y: 760, color: 'coral', k: seg(lt, tS - 0.1, tS + 0.3) }); stamp('LOST UPDATE', 540, 520, { color: 'coral', k: seg(lt, tL - 0.1, tL + 0.3), size: 62 }); } });

  add({ id: 'S06', at: cut(5), note: 'the fix: a coral lock snaps onto the row; B waits at the lock while A finishes', chapter: { n: 2, title: 'The fix', sub: 'lock the row' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.5, 0.7, k), lerp(3.0, 3.2, k), lerp(4.4, 4.1, k)], l: [0, 0.95, lerp(0.2, 0.0, k)], fov: 50 }; },
    update(lt) { const tL = W('lock', 5), tW = W('waits', 5); showBal(500); showAtm(mA, [['withdraw 400']], 'mint'); showAtm(mB, [['withdraw 300']], 'amber'); lock.visible = lt > tL; lock.scale.setScalar(eob(seg(lt, tL, tL + 0.4)) + 0.001); go(OA, PA, seg(lt, tL + 0.2, tL + 1.0)); if (lt > tL + 1.0) { OA.visible = true; OA.position.copy(ROW).add(V3(0, 0.1, 0)); showBal(100, C.mint); } OB.visible = lt > tW - 1.0; if (OB.visible) OB.position.copy(PB.at(lerp(0.5, 0.82, eio(seg(lt, tW - 1.0, tW))))); },
    overlay(lt) { terminal([['SELECT balance FROM accounts', 'white'], ['WHERE id = 7 FOR UPDATE;', 'violet']], 90, 340, 900, { k: seg(lt, 0.4, 0.8), typed: (lt - 0.5) * 40 }); const tW = W('waits', 5); label('B waits', PB.at(0.82), 140, 120, seg(lt, tW - 0.1, tW + 0.3), 'amber'); } });

  add({ id: 'S07', at: cut(6), note: 'B finally reads 100 and is declined', chapter: { n: 2, title: 'The fix', sub: 'lock the row' },
    cam: ROWCAM,
    update(lt) { const tD = W('declined', 6); showBal(100, C.mint); showAtm(mB, [['withdraw 300'], ['read: 100', C.amber], lt > tD ? ['DECLINED', C.coral] : ['…']], 'amber'); },
    overlay(lt) { const tD = W('declined', 6); stamp('DECLINED', 540, 1110, { color: 'coral', k: seg(lt, tD - 0.1, tD + 0.3), size: 64 }); } });

  add({ id: 'S08', at: cut(7), note: 'loop: back to the hook framing; LAST WRITE WINS', chapter: null,
    cam: (lt, d) => WIDE(lt, d),
    update(lt) { go(OA, PA, seg(lt, 0.2, 1.2)); go(OB, PB, seg(lt, 0.2, 1.2)); showBal(200, C.amber); },
    overlay(lt) { const tW = W('wins', 7); stamp('LAST WRITE WINS', 540, 520, { color: 'coral', k: seg(lt, tW - 0.1, tW + 0.3), size: 56 }); } });

  cue(cut(0) + 0.5, 'whoosh', { db: -8 }); cue(cut(3) + W('writes', 3), 'pop', { db: -6 }); cue(cut(3) + W('then', 3) + 1.2, 'pop', { db: -6 }); cue(cut(4) + W('lost', 4), 'thud', { db: -4 }); cue(cut(5) + W('lock', 5), 'pop', { db: -4 }); cue(cut(6) + W('declined', 6), 'thud', { db: -6 });
  return { ...done(2), world };
}
