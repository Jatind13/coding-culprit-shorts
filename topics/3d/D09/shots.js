// D09 · WHY NO WEBSITE CAN TELL YOU YOUR PASSWORD. World (front → back): the login screen, the hash box (violet
// glass with a spinning core), and the user database (dbStack) that only ever receives hashes.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp, terminal } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, monitor, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const SCR = V3(0, 0.85, 1.6), HSH = V3(0, 0.8, 0.0), DB = V3(0, 0, -1.7);
  const scr = monitor({ at: SCR, w: 1.0, h: 0.72, edge: 'mint', px: 600 }); scene.add(scr.group, base(1.2, 0.7, SCR, 'mint'));
  const hb = K.glassBox({ s: 0.6, accent: 'violet' }); hb.group.position.copy(HSH); scene.add(hb.group, base(1.0, 1.0, HSH, 'violet'));
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, HSH.y - 0.3, 12), K.gloss('#1A2030')); ped.position.set(HSH.x, (HSH.y - 0.3) / 2, HSH.z); scene.add(ped);
  const gear = K.block({ s: 0.22, color: 'violet', k: 1.0 }); gear.position.copy(HSH); scene.add(gear);
  const db = K.dbStack({ disks: 4, r: 0.5, dh: 0.24, accent: 'cyan' }); db.group.position.copy(DB); scene.add(db.group, base(1.3, 1.3, DB));
  const P1 = K.path([[SCR.x, 1.25, SCR.z - 0.1], [0, 1.2, 0.8], [HSH.x, HSH.y, HSH.z + 0.1]], { color: 'mint', k: 0.05, r: 0.005 }); scene.add(P1.group);
  const P2 = K.path([[HSH.x, HSH.y, HSH.z - 0.1], [0, 1.4, -0.8], [DB.x, 1.1, DB.z + 0.2]], { color: 'violet', k: 0.05, r: 0.005 }); scene.add(P2.group);
  const O = K.orb({ color: 'mint', r: 0.055 }); scene.add(O);
  const SALT = [0, 1].map(() => { const b = K.block({ s: 0.08, color: 'amber', k: 1.0 }); scene.add(b); return b; });
  const X = new THREE.Group(); [1, -1].forEach((s) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: C.coral, toneMapped: false })); b.rotation.z = s * Math.PI / 4; X.add(b); }); X.position.copy(P1.at(0.5)); X.lookAt(cam.position); scene.add(X);

  const screen = (mode) => scr.draw((c, w, h) => { // login | forgot | badmail
    c.fillStyle = '#151B25'; c.fillRect(0, 0, w, 50); c.fillStyle = '#7A8496'; c.font = '600 20px Inter'; c.fillText(mode === 'badmail' ? 'Inbox' : 'example.com/login', 20, 26);
    if (mode === 'login') { c.fillStyle = C.white; c.font = '800 34px Inter'; c.fillText('Log in', 40, 100); c.fillStyle = '#1A2130'; c.fillRect(40, 130, w - 80, 56); c.fillRect(40, 200, w - 80, 56); c.fillStyle = '#B7C2CF'; c.font = '600 24px Mono, monospace'; c.fillText('you@mail.com', 56, 158); c.fillText('sunshine1', 56, 228); c.fillStyle = '#2B6BD8'; c.font = '700 22px Inter'; c.fillText('Forgot password?', 40, 300); }
    if (mode === 'forgot') { c.fillStyle = C.white; c.font = '800 32px Inter'; c.fillText('Forgot password?', 40, 110); c.fillStyle = '#B7C2CF'; c.font = '600 24px Inter'; c.fillText("We can't show it to you.", 40, 165); c.fillStyle = C.mint; c.beginPath(); c.roundRect(40, 210, 300, 64, 14); c.fill(); c.fillStyle = '#07090E'; c.font = '800 26px Inter'; c.fillText('Reset password', 66, 243); }
    if (mode === 'badmail') { c.fillStyle = '#1A2130'; c.fillRect(30, 80, w - 60, 230); c.fillStyle = C.white; c.font = '800 28px Inter'; c.fillText('Your account details', 50, 120); c.fillStyle = '#B7C2CF'; c.font = '600 24px Inter'; c.fillText('Your password is:', 50, 180); c.fillStyle = C.coral; c.font = '900 40px Mono, monospace'; c.fillText('sunshine1', 50, 240); }
  });
  const world = {
    scene,
    reset(t) { O.visible = false; X.visible = false; SALT.forEach((b) => (b.visible = false)); P1.show(0, 1); P2.show(0, 1); gear.rotation.set(t * 2, t * 3, 0); screen('login'); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const move = (p, u, col, back = false) => { if (u <= 0 || u >= 1) { O.visible = false; return; } O.visible = true; K.setOrbColor(O, col); O.position.copy(p.at(back ? 1 - eio(u) : eio(u))); };
  const WIDE = (lt, d, dx = 0) => { const k = eio(lt / d); return { p: [lerp(0.6 + dx, 0.9 + dx, k), lerp(3.2, 3.5, k), lerp(5.2, 4.8, k)], l: [0, 0.6, lerp(0.0, -0.4, k)], fov: 48 }; };
  const SCRCAM = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.15, 0.0, k), lerp(0.95, 0.9, k), lerp(4.1, 3.9, k)], l: [0, SCR.y, SCR.z], fov: 44 }; };
  const HASH = (s, col = 'violet') => [[s, col]];

  add({ id: 'S01', at: cut(0), note: 'hook: the login screen; title: no website can tell you your password', chapter: null,
    cam: SCRCAM,
    update(lt) { screen(lt > 2.4 ? 'forgot' : 'login'); },
    overlay(lt, d) { hook(lt, d, 'NO SITE KNOWS YOUR PASSWORD', 'NOT EVEN THE ONE YOU MADE IT ON', 'mint', 80); } });

  add({ id: 'S02', at: cut(1), note: 'the password goes through the hash box; only the hash lands in the database', chapter: { n: 1, title: 'The hash', sub: 'stored, not the password' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => WIDE(lt, d),
    update(lt) { move(P1, seg(lt, 0.2, 1.4), 'mint'); move(P2, seg(lt, 1.4, 2.6), 'violet'); if (lt > 2.6) { O.visible = true; K.setOrbColor(O, 'violet'); O.position.copy(DB).add(V3(0, 1.1, 0.2)); } },
    overlay(lt) { const tH = W('hash', 1); terminal([['sunshine1  →  9f2c…a71e', 'violet']], 120, 340, 840, { k: seg(lt, tH - 0.4, tH), typed: (lt - tH + 0.4) * 40 }); label('stored: the hash', DB.clone().add(V3(0.5, 1.0, 0)), 140, -120, seg(lt, 2.6, 3.0), 'cyan'); } });

  add({ id: 'S03', at: cut(2), note: 'one-way: an orb tries to go back from the hash to the password and hits a coral X', chapter: { n: 1, title: 'The hash', sub: 'stored, not the password' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.3, k), lerp(2.0, 1.8, k), lerp(2.4, 2.0, k)], l: [0, 0.95, 0.5], fov: 46 }; },
    update(lt) { const tB = W('back', 2); if (lt < tB) { O.visible = true; K.setOrbColor(O, 'violet'); O.position.copy(HSH); } else move(P1, lerp(1, 0.5, seg(lt, tB, tB + 0.6)) > 0.5 ? 1 - lerp(0, 0.5, seg(lt, tB, tB + 0.6)) : 0.5, 'coral'); X.visible = lt > tB + 0.5; X.scale.setScalar(eob(seg(lt, tB + 0.5, tB + 0.9)) + 0.001); },
    overlay(lt) { const tO = W('one', 2); stamp('ONE-WAY', 540, 520, { color: 'violet', k: seg(lt, tO - 0.1, tO + 0.3), size: 64 }); } });

  add({ id: 'S04', at: cut(3), note: 'login: what you type is hashed and compared with the stored hash → match', chapter: { n: 1, title: 'The hash', sub: 'stored, not the password' },
    cam: (lt, d) => WIDE(lt, d, -0.3),
    update(lt) { move(P1, seg(lt, 0.0, 1.2), 'mint'); },
    overlay(lt) { const tC = W('compares', 3); terminal([['typed   sunshine1 → 9f2c…a71e', 'mint'], ['stored            9f2c…a71e', 'cyan'], [lt > tC ? '✓ match → logged in' : '', 'mint']], 90, 340, 900, { k: seg(lt, 0.4, 0.8), typed: (lt - 0.5) * 40 }); } });

  add({ id: 'S05', at: cut(4), note: 'salt: two users, same password, two amber salt cubes → two different hashes', chapter: { n: 2, title: 'The salt', sub: 'same password, new hash' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.2, k), lerp(2.0, 1.9, k), lerp(2.2, 2.0, k)], l: [0, 0.9, 0.2], fov: 46 }; },
    update(lt) { const tS = W('salt', 4); SALT.forEach((b, i) => { b.visible = lt > tS - 0.3; b.position.copy(HSH).add(V3(i ? 0.18 : -0.18, 0.45 - 0.45 * eio(seg(lt, tS, tS + 1.0)), 0.1)); b.rotation.set(lt * 2, lt, 0); }); },
    overlay(lt) { const tS = W('salt', 4), tD = W('different', 4); terminal([['Asha  sunshine1 + k3Q… → 41be…07d2', 'amber'], ['Ravi  sunshine1 + Zp8… → c9a0…5f13', 'amber'], [lt > tD ? 'same password, different hashes (examples)' : '', 'white']], 70, 340, 940, { k: seg(lt, tS - 0.2, tS + 0.2), typed: (lt - tS) * 45 }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: an email that shows your old password = the site never hashed it', chapter: { n: 3, title: 'The catch', sub: 'a red flag' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: SCRCAM,
    update(lt) { screen('badmail'); },
    overlay(lt) { const tH = W('hashing', 5); stamp('NEVER HASHED', 540, 1110, { color: 'coral', k: seg(lt, tH - 0.1, tH + 0.3), size: 60 }); } });

  add({ id: 'S07', at: cut(6), note: 'loop: Forgot password always leads to Reset', chapter: null,
    cam: SCRCAM,
    update(lt) { screen('forgot'); },
    overlay(lt) { const tR = W('reset', 6); stamp('FORGOT = RESET', 540, 520, { color: 'mint', k: seg(lt, tR - 0.1, tR + 0.3), size: 60 }); } });

  cue(cut(1) + 1.4, 'slide', { db: -6, dur: 1.0 }); cue(cut(2) + W('back', 2) + 0.5, 'thud', { db: -6 }); cue(cut(3) + W('compares', 3), 'sparkle', { db: -8 }); cue(cut(5) + W('hashing', 5), 'thud', { db: -4 });
  return { ...done(3), world };
}
