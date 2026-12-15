// D07 · INCOGNITO DOESN'T HIDE YOU FROM YOUR BOSS. World (front → back): your laptop in an Incognito window, the
// office network box (violet), the internet provider (cyan tower) and the website (amber server).
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, monitor, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const LAP = V3(0, 0.85, 1.7), OFF = V3(-0.85, 0, 0.35), ISP = V3(0.5, 0, -0.9), SITE = V3(-0.2, 0, -2.3);
  const lap = monitor({ at: LAP, w: 1.0, h: 0.7, edge: 'violet', px: 600 }); scene.add(lap.group, base(1.2, 0.7, LAP, 'violet'));
  const off = K.slab({ w: 0.7, h: 0.5, d: 0.6, r: 0.05, color: '#161B26', edge: 'violet', edgeK: 0.9 }); off.position.set(OFF.x, 0.25, OFF.z); scene.add(off);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.3, 8), K.gloss('#1A2030')); ant.position.set(OFF.x + 0.2, 0.62, OFF.z); scene.add(ant);
  const isp = new THREE.Group(); [0, 1, 2].forEach((i) => { const b = K.slab({ w: 0.36 - i * 0.08, h: 0.45, d: 0.36 - i * 0.08, r: 0.03, color: '#141923', edge: 'cyan', edgeK: 0.9 }); b.position.y = 0.22 + i * 0.45; isp.add(b); }); isp.position.copy(ISP); scene.add(isp);
  const site = K.server({ units: 7, w: 0.85, d: 0.7, uh: 0.22, accent: 'amber' }); site.group.position.copy(SITE); scene.add(site.group, base(1.2, 1.0, SITE, 'amber'));
  const P = K.path([[LAP.x, 1.25, LAP.z - 0.1], [OFF.x, 0.7, OFF.z], [ISP.x, 1.5, ISP.z], [SITE.x, 1.6, SITE.z + 0.3]], { color: 'cyan', k: 0.05, r: 0.005 }); scene.add(P.group);
  const ORB = K.orb({ color: 'mint', r: 0.05 }); scene.add(ORB);
  const EYES = [OFF.clone().add(V3(0, 0.75, 0)), ISP.clone().add(V3(0, 1.55, 0)), SITE.clone().add(V3(0, 1.85, 0))];

  const screen = (mode, k = 1) => lap.draw((c, w, h) => { // incog | history | signed | normal
    const dark = mode !== 'normal'; c.fillStyle = dark ? '#202124' : '#F2F4F7'; c.fillRect(0, 0, w, h); c.fillStyle = dark ? '#35363A' : '#DDE1E6'; c.fillRect(0, 0, w, 52);
    c.fillStyle = dark ? '#9AA0A6' : '#3C4043'; c.font = '600 22px Inter'; c.fillText(mode === 'signed' ? 'example-shop.com' : mode === 'normal' ? 'New Tab' : 'New Incognito Tab', 20, 26);
    if (mode === 'incog') { c.fillStyle = '#9AA0A6'; c.beginPath(); c.ellipse(w / 2, 170, 70, 26, 0, 0, 7); c.fill(); c.fillRect(w / 2 - 45, 110, 90, 60); c.beginPath(); c.arc(w / 2 - 34, 215, 20, 0, 7); c.arc(w / 2 + 34, 215, 20, 0, 7); c.fill(); c.fillStyle = C.white; c.font = '700 30px Inter'; c.textAlign = 'center'; c.fillText("You've gone Incognito", w / 2, 290); }
    if (mode === 'history') { c.fillStyle = C.white; c.font = '700 28px Inter'; c.fillText('History', 30, 100); ['news-site.com', 'job-portal.com', 'shop.com'].forEach((s, i) => { c.globalAlpha = 1 - clamp(k * 3 - i); c.fillStyle = '#3A3B3F'; c.fillRect(30, 130 + i * 60, w - 60, 48); c.fillStyle = '#BDC1C6'; c.font = '600 22px Inter'; c.fillText(s, 50, 154 + i * 60); }); c.globalAlpha = 1; if (k > 0.9) { c.fillStyle = C.mint; c.font = '700 24px Inter'; c.fillText('Nothing saved on this device', 30, 340); } }
    if (mode === 'signed') { c.fillStyle = C.white; c.font = '700 30px Inter'; c.fillText('Welcome back,', 30, 130); c.fillStyle = C.amber; c.font = '900 44px Inter'; c.fillText('you@mail.com', 30, 190); }
    if (mode === 'normal') { c.fillStyle = '#3C4043'; c.font = '700 26px Inter'; c.fillText('Downloads', 30, 110); c.fillStyle = '#1A2030'; c.fillText('report.pdf  ✓ kept', 30, 160); c.fillStyle = '#3C4043'; c.fillText('Bookmarks', 30, 240); c.fillStyle = '#1A2030'; c.fillText('★  job-portal.com', 30, 290); }
  });
  const eye = (p, k, col) => { if (k <= 0) return; const v = p.clone().project(cam), x = (v.x + 1) / 2 * 1080, y = (1 - v.y) / 2 * 1920; ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = C[col]; ctx.fillStyle = C[col]; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y, 40, 22, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.restore(); };
  const world = {
    scene,
    reset(t) { ORB.visible = false; P.show(0, 1); screen('incog'); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const travel = (lt, t0, dur = 2.0) => { const u = seg(lt, t0, t0 + dur); ORB.visible = u > 0 && u < 1; if (ORB.visible) ORB.position.copy(P.at(eio(u))); };
  const WIDE = (lt, d, dx = 0) => { const k = eio(lt / d); return { p: [lerp(0.7 + dx, 1.0 + dx, k), lerp(3.2, 3.5, k), lerp(5.4, 5.0, k)], l: [0, 0.6, lerp(-0.2, -0.6, k)], fov: 48 }; };
  const LAPCAM = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.15, 0.0, k), lerp(1.0, 0.95, k), lerp(4.2, 4.0, k)], l: [0, LAP.y, LAP.z], fov: 44 }; };

  add({ id: 'S01', at: cut(0), note: 'hook: an Incognito window; title says it does not hide you from your boss', chapter: null,
    cam: LAPCAM,
    update(lt) { screen('incog'); },
    overlay(lt, d) { hook(lt, d, 'INCOGNITO ≠ INVISIBLE', 'YOUR BOSS CAN STILL SEE IT', 'violet', 96); } });

  add({ id: 'S02', at: cut(1), note: 'what it actually does: history and site data are not kept on this device', chapter: { n: 1, title: 'What it hides', sub: 'only your device' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: LAPCAM,
    update(lt, d) { screen('history', seg(lt, 0.6, d - 0.6)); },
    overlay(lt) {} });

  add({ id: 'S03', at: cut(2), note: 'pull back: the request still travels through office network → provider → website', chapter: { n: 2, title: 'Who still sees', sub: 'the whole path' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => WIDE(lt, d),
    update(lt) { travel(lt, 0.2, 2.4); },
    overlay(lt) { const tN = W('network', 2); label('same network', V3(0, 1.4, -0.4), 160, -160, seg(lt, tN - 0.2, tN + 0.2), 'cyan'); } });

  add({ id: 'S04', at: cut(3), note: 'eyes open over each hop: employer / school, internet provider, the site itself', chapter: { n: 2, title: 'Who still sees', sub: 'the whole path' },
    cam: (lt, d) => WIDE(lt, d, -0.4),
    update(lt) { travel(lt, 0, 2.4); },
    overlay(lt) { const tE = W('employer', 3), tI = W('internet', 3); eye(EYES[0], seg(lt, tE - 0.1, tE + 0.2), 'violet'); eye(EYES[1], seg(lt, tI - 0.1, tI + 0.2), 'cyan'); eye(EYES[2], seg(lt, tI + 0.4, tI + 0.7), 'amber');
      label('employer / school', EYES[0], -160, -60, seg(lt, tE, tE + 0.3), 'violet'); label('internet provider', EYES[1], 160, -60, seg(lt, tI, tI + 0.3), 'cyan'); } });

  add({ id: 'S05', at: cut(4), note: 'sign in: the site greets you by account — it knows it is you', chapter: { n: 2, title: 'Who still sees', sub: 'the whole path' },
    cam: LAPCAM,
    update(lt) { const tS = W('sign', 4); screen(lt > tS + 0.3 ? 'signed' : 'incog'); },
    overlay(lt) { const tY = W('who', 4); stamp('IT KNOWS IT’S YOU', 540, 520, { color: 'amber', k: seg(lt, tY - 0.1, tY + 0.3), size: 56 }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: after closing Incognito, the download and the bookmark are still there', chapter: { n: 3, title: 'The catch', sub: 'some things stay' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: LAPCAM,
    update(lt) { screen('normal'); },
    overlay(lt) { const tS = W('stay', 5); stamp('STILL ON YOUR DEVICE', 540, 520, { color: 'coral', k: seg(lt, tS - 0.1, tS + 0.3), size: 48 }); } });

  add({ id: 'S07', at: cut(6), note: 'loop: wide view with all three eyes; hidden from your computer, not the internet', chapter: null,
    cam: (lt, d) => WIDE(lt, d, 0.2),
    update(lt) { screen('incog'); travel(lt, 0.3, 2.2); },
    overlay(lt) { EYES.forEach((p, i) => eye(p, 1, ['violet', 'cyan', 'amber'][i])); const tI = W('internet', 6); stamp('NOT FROM THE INTERNET', 540, 520, { color: 'violet', k: seg(lt, tI - 0.1, tI + 0.3), size: 48 }); } });

  cue(cut(3) + W('employer', 3), 'pop', { db: -6 }); cue(cut(3) + W('internet', 3), 'pop', { db: -6 }); cue(cut(4) + W('who', 4), 'thud', { db: -6 }); cue(cut(5) + W('stay', 5), 'thud', { db: -8 });
  return { ...done(3), world };
}
