// D06 · HOW FIND MY FINDS A PHONE WITH NO INTERNET. World: a lost phone on a bench (front), a stranger walking past,
// iCloud (violet server, back) and your own device showing the pin (left). Cyan = Bluetooth, violet = encrypted report.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, monitor, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const LOST = V3(0, 0.42, 1.3), CLOUD = V3(0.4, 0, -2.2), MINE = V3(-0.9, 0.9, -0.8);
  const bench = K.slab({ w: 1.2, h: 0.06, d: 0.4, r: 0.03, color: '#2A2218', edge: 'amber', edgeK: 0.3 }); bench.position.set(0, 0.36, 1.3); scene.add(bench);
  [-0.5, 0.5].forEach((x) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.34), K.gloss('#1A2030')); l.position.set(x, 0.18, 1.3); scene.add(l); });
  const lost = K.phone({ h: 0.42 }); lost.group.position.copy(LOST).add(V3(0, 0.02, 0)); lost.group.rotation.set(-Math.PI / 2 + 0.05, 0, 0.3); scene.add(lost.group);
  const RINGS = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.008, 8, 64), new THREE.MeshBasicMaterial({ color: C.cyan, transparent: true, toneMapped: false })); r.rotation.x = Math.PI / 2; r.position.copy(LOST); scene.add(r); return r; });
  const person = (col) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 6, 14), K.gloss('#2A3245')); b.position.y = 0.4; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), K.gloss('#2A3245')); h.position.y = 0.82; g.add(h); const p = K.block({ s: 0.06, color: col, k: 0.6 }); p.scale.set(0.7, 1.2, 0.3); p.position.set(0.15, 0.55, 0.06); g.add(p); g.userData.p = p; scene.add(g); return g; };
  const STR = [person('cyan'), person('cyan'), person('cyan')];
  const cloud = K.server({ units: 7, w: 0.85, d: 0.7, uh: 0.22, accent: 'violet' }); cloud.group.position.copy(CLOUD); scene.add(cloud.group, base(1.2, 1.0, CLOUD, 'violet'));
  const mine = monitor({ at: MINE, w: 0.7, h: 0.5, edge: 'mint', px: 420 }); mine.group.rotation.y = 0.5; scene.add(mine.group, base(0.9, 0.6, MINE, 'mint'));
  const REP = K.orb({ color: 'violet', r: 0.08 }); scene.add(REP);
  const lock = (o) => o; // the orb stands for the encrypted report
  const drawLost = () => { const c = lost.screen.ctx, w = lost.screen.w, h = lost.screen.h; c.fillStyle = '#0D1117'; c.fillRect(0, 0, w, h); c.fillStyle = C.coral; c.font = '800 46px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('No Service', w / 2, h / 2 - 30); c.fillText('No Wi-Fi', w / 2, h / 2 + 40); lost.screen.update(); };
  drawLost();
  const drawMine = (pin) => mine.draw((c, w, h) => { c.fillStyle = '#16202C'; c.fillRect(0, 0, w, h); c.strokeStyle = '#243244'; c.lineWidth = 10; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(0, 40 + i * 60); c.lineTo(w, 10 + i * 70); c.stroke(); } c.fillStyle = C.white; c.font = '700 22px Inter'; c.fillText('Find My', 16, 22);
    if (pin) { c.fillStyle = C.mint; c.beginPath(); c.arc(w / 2, h / 2 - 10, 22, Math.PI, 0); c.lineTo(w / 2, h / 2 + 34); c.closePath(); c.fill(); c.fillStyle = '#07090E'; c.beginPath(); c.arc(w / 2, h / 2 - 10, 8, 0, 7); c.fill(); c.fillStyle = C.mint; c.font = '700 18px Inter'; c.textAlign = 'center'; c.fillText('Your iPhone · just now', w / 2, h - 30); } });
  const rings = (t, on = 1) => RINGS.forEach((r, i) => { const u = (t * 0.6 + i / 3) % 1; r.visible = on > 0; r.scale.setScalar(0.4 + u * 4.5); r.material.opacity = (1 - u) * 0.8 * on; });
  const walk = (g, t, x0, x1, z, t0, t1) => { const u = seg(t, t0, t1); g.visible = u > 0 && u < 1; g.position.set(lerp(x0, x1, u), 0, z); g.rotation.y = x1 < x0 ? -Math.PI / 2 : Math.PI / 2; g.children[0].position.y = 0.4 + Math.abs(Math.sin(t * 8)) * 0.03; };
  const hear = (g, k) => { g.userData.p.material.emissive.set(k > 0 ? C.cyan : C.line); g.userData.p.material.emissiveIntensity = 0.4 + k; };
  const world = {
    scene,
    reset(t) { rings(t); STR.forEach((g) => { g.visible = false; hear(g, 0); }); REP.visible = false; drawMine(false); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const WIDE = (lt, d, dx = 0) => { const k = eio(lt / d); return { p: [lerp(0.8 + dx, 1.1 + dx, k), lerp(3.0, 3.3, k), lerp(4.8, 4.4, k)], l: [0, 0.4, lerp(0.2, -0.4, k)], fov: 48 }; };
  const fly = (a, b, u, h = 0.6) => { if (u <= 0 || u >= 1) { REP.visible = false; return; } REP.visible = true; REP.position.copy(a).lerp(b, eio(u)).add(V3(0, Math.sin(u * Math.PI) * h, 0)); };

  add({ id: 'S01', at: cut(0), note: 'hook: a lost phone on a bench, no service, Bluetooth rings', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.2, 0.6, k), lerp(1.4, 2.2, k), lerp(2.6, 3.6, k)], l: [0, 0.4, lerp(1.3, 0.8, k)], fov: 46 }; },
    update(lt) {},
    overlay(lt, d) { hook(lt, d, 'NO INTERNET. STILL FOUND.', 'HOW?', 'cyan', 92); } });

  add({ id: 'S02', at: cut(1), note: 'the rings are Bluetooth signals', chapter: { n: 1, title: 'The relay', sub: 'strangers carry it' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => WIDE(lt, d, -0.4),
    update(lt) {},
    overlay(lt) { const tB = W('bluetooth', 1); label('Bluetooth', LOST.clone().add(V3(0.6, 0.05, 0)), 120, -140, seg(lt, tB - 0.2, tB + 0.2), 'cyan'); } });

  add({ id: 'S03', at: cut(2), note: 'a stranger walks past; their phone lights up when the rings reach it', chapter: { n: 1, title: 'The relay', sub: 'strangers carry it' },
    cam: (lt, d) => WIDE(lt, d, 0.2),
    update(lt, d) { walk(STR[0], lt, 1.8, -1.8, 0.6, 0, d + 2); hear(STR[0], Math.abs(STR[0].position.x) < 1.1 ? 1 : 0); },
    overlay(lt) { const tS = W('stranger', 2); label("a stranger's iPhone", STR[0].position.clone().add(V3(0, 0.95, 0)), 120, -120, seg(lt, tS - 0.2, tS + 0.2), 'white'); } });

  add({ id: 'S04', at: cut(3), note: 'the stranger’s phone sends a violet encrypted report up to iCloud', chapter: { n: 1, title: 'The relay', sub: 'strangers carry it' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.2, 0.2, k), lerp(2.4, 2.8, k), lerp(3.8, 3.4, k)], l: [-0.1, 0.9, lerp(0.0, -0.8, k)], fov: 50 }; },
    update(lt, d) { STR[0].visible = true; STR[0].position.set(-0.5 - lt * 0.08, 0, 0.6); STR[0].rotation.y = -Math.PI / 2; hear(STR[0], 1); fly(STR[0].position.clone().add(V3(0.15, 0.6, 0)), CLOUD.clone().add(V3(0, 1.6, 0.3)), seg(lt, 0.4, 2.2), 0.8); },
    overlay(lt) { const tE = W('encrypted', 3); label('encrypted', V3(0.4, 1.9, -0.8), 140, -120, seg(lt, tE - 0.2, tE + 0.2), 'violet'); } });

  add({ id: 'S05', at: cut(4), note: 'iCloud passes it to your own device: a pin appears; NOT EVEN APPLE', chapter: { n: 1, title: 'The relay', sub: 'strangers carry it' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-2.0, -2.3, k), lerp(2.2, 2.4, k), lerp(2.0, 1.6, k)], l: [-0.4, 1.0, lerp(-1.0, -1.2, k)], fov: 48 }; },
    update(lt) { fly(CLOUD.clone().add(V3(0, 1.6, 0.3)), MINE.clone(), seg(lt, 0.1, 1.4), 0.5); drawMine(lt > 1.4); },
    overlay(lt) { const tA = W('apple', 4); label('only YOUR devices can read it', MINE.clone().add(V3(0, 0.35, 0)), 160, -140, seg(lt, 1.4, 1.8), 'mint'); stamp('NOT EVEN APPLE', 540, 520, { color: 'violet', k: seg(lt, tA - 0.1, tA + 0.3), size: 56 }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: an empty field — rings spread and nobody hears them', chapter: { n: 2, title: 'The catch', sub: 'it needs a crowd' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.3, 0.0, k), lerp(4.6, 5.6, k), lerp(4.4, 5.0, k)], l: [0, 0, lerp(1.0, 0.6, k)], fov: 48 }; },
    update(lt) { drawMine(false); },
    overlay(lt) { const tN = W('nobody', 5); stamp('NOBODY HEARS IT', 540, 520, { color: 'coral', k: seg(lt, tN - 0.1, tN + 0.3), size: 56 }); } });

  add({ id: 'S07', at: cut(6), note: 'loop: back to the bench; three strangers walk past, each lighting up: found by a crowd', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.8, 0.3, k), lerp(2.6, 1.6, k), lerp(4.2, 2.8, k)], l: [0, lerp(0.4, 0.4, k), lerp(0.6, 1.3, k)], fov: 46 }; },
    update(lt, d) { STR.forEach((g, i) => { walk(g, lt, i % 2 ? -1.8 : 1.8, i % 2 ? 1.8 : -1.8, -0.1 + i * 0.25, i * 0.6, d + 1 + i * 0.6); hear(g, Math.abs(g.position.x) < 1.2 ? 1 : 0); }); drawMine(true); },
    overlay(lt) { const tC = W('crowd', 6); stamp('FOUND BY A CROWD', 540, 520, { color: 'cyan', k: seg(lt, tC - 0.1, tC + 0.3), size: 54 }); } });

  cue(cut(2) + W('stranger', 2), 'pop', { db: -6 }); cue(cut(3) + 0.4, 'slide', { db: -6, dur: 1.2 }); cue(cut(4) + 1.4, 'sparkle', { db: -8 }); cue(cut(5) + W('nobody', 5), 'thud', { db: -8 });
  return { ...done(2), world };
}
