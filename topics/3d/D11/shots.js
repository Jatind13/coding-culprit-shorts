// D11 · HOW 7 CHARACTERS NAME 3.5 TRILLION LINKS. World: seven character tiles in a row (front), the counter screen
// and the link database (back), and a violet "secret scramble" box between them for the fix.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp, bigNum, terminal } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, monitor, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const TZ = 1.2, CNT = V3(-0.45, 1.05, -0.8), DB = V3(0.6, 0, -1.9), SEC = V3(0.3, 0.85, 0.3);
  const AL = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const TILES = Array.from({ length: 7 }, (_, i) => { const tx = K.canvasTex(128, 160); const m = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.24, 0.06), [K.gloss('#151A24'), K.gloss('#151A24'), K.gloss('#151A24'), K.gloss('#151A24'), new THREE.MeshBasicMaterial({ map: tx.tex, toneMapped: false }), K.gloss('#151A24')]); m.position.set((i - 3) * 0.22, 0.42, TZ); scene.add(m); m.userData.tx = tx; return m; });
  const tbase = K.slab({ w: 1.75, h: 0.06, d: 0.5, r: 0.04, edge: 'mint', edgeK: 0.7 }); tbase.position.set(0, 0.27, TZ); scene.add(tbase);
  const tstand = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.3), K.gloss('#121722')); tstand.position.set(0, 0.12, TZ); scene.add(tstand);
  const cnt = monitor({ at: CNT, w: 0.9, h: 0.45, edge: 'amber', px: 500 }); const cntB = base(1.0, 0.6, CNT, 'amber'); scene.add(cnt.group, cntB);
  const db = K.dbStack({ disks: 4, r: 0.45, dh: 0.22, accent: 'cyan' }); db.group.position.copy(DB); const dbB = base(1.1, 1.1, DB); scene.add(db.group, dbB);
  const sec = K.glassBox({ s: 0.55, accent: 'violet' }); sec.group.position.copy(SEC); scene.add(sec.group);
  const P = K.path([[0, 0.7, TZ - 0.1], [0.3, 1.3, -0.4], [DB.x, 1.0, DB.z + 0.2]], { color: 'cyan', k: 0.05, r: 0.005 }); scene.add(P.group);
  const O = K.orb({ color: 'mint', r: 0.05 }); scene.add(O);
  const setTile = (i, ch, col = C.white, bg = '#0E1219') => { const t = TILES[i].userData.tx, c = t.ctx; c.fillStyle = bg; c.fillRect(0, 0, 128, 160); c.fillStyle = col; c.font = '900 104px Mono, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 64, 86); t.update(); };
  const code = (s, cols) => [...s].forEach((ch, i) => setTile(i, ch, cols ? cols[i] : C.white));
  const spin = (t) => TILES.forEach((_, i) => setTile(i, AL[Math.floor(rnd(Math.floor(t * 12) * 7 + i) * 62)], C.mint));
  const CODE = 'a8Xk2Pz', NEXT = 'a8Xk2Q0';
  const counter = (n, col = C.amber) => cnt.draw((c, w, h) => { c.fillStyle = '#7A8496'; c.font = '700 24px Mono, monospace'; c.fillText('link counter', 20, 34); c.fillStyle = col; c.font = '900 64px Mono, monospace'; c.fillText('#' + n.toLocaleString('en-US'), 20, h / 2 + 30); });
  const world = {
    scene,
    reset(t) { [cnt.group, cntB, db.group, dbB, P.group].forEach((o) => (o.visible = true)); O.visible = false; P.show(0, 1); sec.group.visible = false; code(CODE); counter(125000123); TILES.forEach((m) => (m.rotation.x = 0)); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const flip = (lt, t0) => TILES.forEach((m, i) => { const u = seg(lt, t0 + i * 0.08, t0 + 0.35 + i * 0.08); m.rotation.x = u > 0 && u < 1 ? Math.sin(u * Math.PI) * 1.2 : 0; });
  const TILECAM = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.1, 0.0, k), lerp(1.0, 0.95, k), lerp(5.0, 4.8, k)], l: [0, 0.48, TZ], fov: 44 }; };
  const WIDE = (lt, d, dx = 0) => { const k = eio(lt / d); return { p: [lerp(0.5 + dx, 0.8 + dx, k), lerp(2.8, 3.1, k), lerp(4.8, 4.4, k)], l: [0, 0.6, lerp(0.1, -0.3, k)], fov: 48 }; };

  add({ id: 'S01', at: cut(0), note: 'hook: seven tiles spinning through characters; 3.5 TRILLION', chapter: null,
    cam: TILECAM,
    update(lt) { [cnt.group, cntB, db.group, dbB, P.group].forEach((o) => (o.visible = false)); if (lt < 2.6) spin(lt); else code(CODE); },
    overlay(lt, d) { hook(lt, d, '7 CHARACTERS', '= 3.5 TRILLION LINKS', 'mint', 110); } });

  add({ id: 'S02', at: cut(1), note: 'every new link gets the next number from a counter', chapter: { n: 1, title: 'Count, then encode', sub: 'a number per link' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.3, -0.4, k), lerp(1.4, 1.3, k), lerp(2.0, 1.7, k)], l: [CNT.x, CNT.y - 0.1, CNT.z], fov: 44 }; },
    update(lt) { counter(125000120 + Math.min(3, Math.floor(lt * 1.2))); },
    overlay(lt) {} });

  add({ id: 'S03', at: cut(2), note: 'the number is written in base 62; the tiles flip to the code', chapter: { n: 1, title: 'Count, then encode', sub: 'a number per link' },
    cam: TILECAM,
    update(lt) { const tB = W('base', 2); flip(lt, tB); if (lt < tB + 0.2) TILES.forEach((_, i) => setTile(i, '·', '#3A4458')); else code(CODE, [...CODE].map((ch) => (/[0-9]/.test(ch) ? C.amber : /[a-z]/.test(ch) ? C.mint : C.cyan))); },
    overlay(lt) { const tD = W('digits', 2); terminal([['#125,000,123  →  base 62', 'white'], ['0-9  a-z  A-Z  = 62 symbols', 'mint']], 90, 340, 900, { k: seg(lt, 0.2, 0.6), typed: lt < tD ? 25 : 999 }); } });

  add({ id: 'S04', at: cut(3), note: '62 to the power 7 ≈ 3.5 trillion', chapter: { n: 1, title: 'Count, then encode', sub: 'a number per link' },
    cam: (lt, d) => WIDE(lt, d),
    update(lt) {},
    overlay(lt) { const tT = W('trillion', 3); bigNum('62⁷', 540, 560, { size: 150, color: 'mint', k: seg(lt, 0.2, 0.6), sub: '' }); bigNum('≈ 3.5 TRILLION', 540, 760, { size: 84, color: 'white', k: seg(lt, tT - 0.3, tT + 0.1), sub: '3,521,614,606,208' }); } });

  add({ id: 'S05', at: cut(4), note: 'a click: the code goes to the database, finds the long link, redirect', chapter: { n: 1, title: 'Count, then encode', sub: 'a number per link' },
    cam: (lt, d) => WIDE(lt, d, 0.3),
    update(lt) { const u = seg(lt, 0.4, 2.0); O.visible = u > 0 && u < 1; if (O.visible) { K.setOrbColor(O, u < 0.5 ? 'mint' : 'cyan'); O.position.copy(P.at(u < 0.5 ? eio(u * 2) : 1 - eio((u - 0.5) * 2))); } },
    overlay(lt) { const tR = W('redirects', 4); terminal([['sho.rt/a8Xk2Pz', 'mint'], ['→ https://example.com/very/long/…', 'cyan'], [lt > tR ? '302 redirect ✓' : '', 'mint']], 80, 340, 920, { k: seg(lt, 0.2, 0.6), typed: (lt - 0.4) * 30 }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: change one letter and you land on someone else’s link', chapter: { n: 2, title: 'The catch', sub: 'counters are guessable' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: TILECAM,
    update(lt) { const tL = W('letter', 5); if (lt > tL) { code(NEXT, [...NEXT].map((_, i) => (i >= 5 ? C.coral : C.white))); flip(lt, tL - 0.5 * 0); } else code(CODE); },
    overlay(lt) { const tS = W('someone', 5); terminal([["sho.rt/a8Xk2Q0 → someone else's private doc", 'coral']], 60, 340, 960, { k: seg(lt, tS - 0.3, tS), typed: 999 }); stamp('GUESSABLE', 540, 1080, { color: 'coral', k: seg(lt, tS - 0.1, tS + 0.3), size: 62 }); } });

  add({ id: 'S07', at: cut(6), note: 'the fix: the counter passes through a violet secret scramble box before the tiles', chapter: { n: 2, title: 'The catch', sub: 'counters are guessable' },
    cam: (lt, d) => { const c = WIDE(lt, d, -0.2); c.p[2] += 0.6; c.p[1] -= 0.3; c.l[1] = 0.7; return c; },
    update(lt) { const tS = W('scramble', 6); sec.group.visible = true; sec.group.scale.setScalar(eob(seg(lt, tS - 0.3, tS + 0.3)) + 0.001); sec.group.rotation.y = lt; if (lt > tS + 0.4) { spin(lt); if (lt > tS + 1.6) code('Q7rZ0dK'); } },
    overlay(lt) { const tS = W('secret', 6); label('secret scramble', SEC.clone().add(V3(0.2, 0.2, 0)), 120, 160, seg(lt, tS - 0.1, tS + 0.3), 'violet'); } });

  cue(cut(0) + 2.6, 'pop', { db: -4 }); cue(cut(2) + W('base', 2), 'slide', { db: -6, dur: 0.6 }); cue(cut(3) + W('trillion', 3), 'sparkle', { db: -8 }); cue(cut(5) + W('someone', 5), 'thud', { db: -4 });
  return { ...done(2), world };
}
