// D01 · GMAIL'S UNDO SEND NEVER UNSENDS ANYTHING. World (front → back): your laptop with Gmail, a violet
// "holding box" where the email waits out the timer, the mail server, and the recipient's phone.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, monitor, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const LAP = V3(0, 0.85, 1.7), BOX = V3(0, 0.8, 0.1), SRV = V3(-0.35, 0, -2.0), RCP = V3(0.75, 0.75, -1.6);
  const lap = monitor({ at: LAP, w: 1.0, h: 0.72, edge: 'mint', px: 600 }); scene.add(lap.group, base(1.2, 0.7, LAP, 'mint'));
  const box = K.glassBox({ s: 0.62, accent: 'violet' }); box.group.position.copy(BOX); scene.add(box.group, base(1.0, 1.0, BOX, 'violet'));
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, BOX.y - 0.31, 12), K.gloss('#1A2030')); ped.position.set(BOX.x, (BOX.y - 0.31) / 2, BOX.z); scene.add(ped);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 10, 64), new THREE.MeshBasicMaterial({ color: C.amber, toneMapped: false })); ring.position.copy(BOX); scene.add(ring);
  const srv = K.server({ units: 8, w: 0.9, d: 0.75, uh: 0.22, accent: 'cyan' }); srv.group.position.copy(SRV); scene.add(srv.group, base(1.3, 1.0, SRV));
  const rcp = K.phone({ h: 0.95 }); rcp.group.position.copy(RCP); rcp.group.rotation.set(-0.1, -0.5, 0); scene.add(rcp.group);
  const env = K.block({ s: 0.2, color: 'amber', k: 1.0 }); env.scale.set(1.5, 1, 0.3); scene.add(env);
  const P1 = K.path([[LAP.x, 1.25, LAP.z - 0.1], [0, 1.35, 0.9], [BOX.x, BOX.y, BOX.z]], { color: 'mint', k: 0.05, r: 0.005 }); scene.add(P1.group);
  const P2 = K.path([[BOX.x, BOX.y, BOX.z], [-0.2, 1.3, -1.0], [SRV.x, 1.5, SRV.z + 0.3]], { color: 'cyan', k: 0.05, r: 0.005 }); scene.add(P2.group);
  const P3 = K.path([[SRV.x, 1.5, SRV.z + 0.3], [0.3, 1.6, -1.7], [RCP.x - 0.1, 1.1, RCP.z]], { color: 'cyan', k: 0.05, r: 0.005 }); scene.add(P3.group);

  const gmail = (mode, t = 0, left = 5) => lap.draw((c, w, h) => { // compose | toast | settings | sent | sentEmpty
    c.fillStyle = '#151B25'; c.fillRect(0, 0, w, 60); c.fillStyle = C.coral; c.font = '800 30px Inter'; c.fillText('M', 24, 31); c.fillStyle = C.white; c.font = '700 26px Inter'; c.fillText('Gmail', 60, 31);
    if (mode === 'compose' || mode === 'toast') {
      c.fillStyle = '#1A2130'; c.fillRect(20, 75, w - 40, 230); c.fillStyle = '#7A8496'; c.font = '600 24px Inter'; c.fillText('To: boss@work.com', 50, 115); c.fillText('Subject: Resignation (draft!)', 50, 155);
      c.fillStyle = mode === 'compose' ? C.violet : '#2A3245'; c.beginPath(); c.roundRect(50, 270, 120, 46, 23); c.fill(); c.fillStyle = C.white; c.font = '800 24px Inter'; c.fillText('Send', 80, 294);
      if (mode === 'toast') { c.fillStyle = '#E8ECF2'; c.beginPath(); c.roundRect(30, 340, w - 60, 54, 10); c.fill(); c.fillStyle = '#1A2030'; c.font = '700 24px Inter'; c.fillText(`Message sent.  (${Math.ceil(left)}s)`, 50, 367); c.fillStyle = '#2B6BD8'; c.font = '800 26px Inter'; c.fillText('Undo', w - 130, 367); }
    } else if (mode === 'settings') {
      c.fillStyle = C.white; c.font = '700 26px Inter'; c.fillText('Undo Send', 40, 110); c.fillStyle = '#7A8496'; c.font = '600 22px Inter'; c.fillText('Send cancellation period:', 40, 150);
      [5, 10, 20, 30].forEach((s, i) => { const on = left === s; c.fillStyle = on ? C.mint : '#1A2130'; c.beginPath(); c.roundRect(40 + i * 140, 180, 120, 56, 12); c.fill(); c.fillStyle = on ? '#07090E' : C.white; c.font = '800 26px Inter'; c.fillText(`${s} s`, 70 + i * 140, 208); });
    } else {
      c.fillStyle = C.white; c.font = '700 26px Inter'; c.fillText('Sent', 40, 100);
      if (mode === 'sent') { c.fillStyle = '#1A2130'; c.fillRect(30, 130, w - 60, 60); c.fillStyle = C.white; c.font = '600 22px Inter'; c.fillText('Resignation (draft!)', 50, 160); }
      else { c.fillStyle = '#7A8496'; c.font = '600 22px Inter'; c.fillText('Deleted from Sent', 50, 160); }
    }
  });
  const inbox = (got) => { const c = rcp.screen.ctx, w = rcp.screen.w, h = rcp.screen.h; c.fillStyle = '#0D1117'; c.fillRect(0, 0, w, h); c.fillStyle = C.white; c.font = '800 40px Inter'; c.textBaseline = 'middle'; c.fillText('Inbox', 40, 90);
    if (got) { c.fillStyle = '#1A2130'; c.beginPath(); c.roundRect(30, 160, w - 60, 140, 20); c.fill(); c.fillStyle = C.amber; c.font = '800 30px Inter'; c.fillText('You', 60, 205); c.fillStyle = C.white; c.font = '600 28px Inter'; c.fillText('Resignation (draft!)', 60, 255); }
    rcp.screen.update(); };
  const ringSet = (u, col = 'amber', s = 1) => { ring.visible = u > 0 && u < 1; ring.material.color.set(C[col]); ring.scale.setScalar(s); ring.geometry.dispose?.(); ring.rotation.z = -u * Math.PI * 2; ring.material.opacity = 1; };
  const envAt = (p) => { env.visible = true; env.position.copy(p); env.rotation.set(0.2, 0.4, 0); };
  const world = {
    scene,
    reset(t) { env.visible = false; ring.visible = false; P1.show(0, 1); P2.show(0, 1); P3.show(0, 1); gmail('compose', t); inbox(false); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const WIDE = (lt, d, dx = 0) => { const k = eio(lt / d); return { p: [lerp(0.5 + dx, 0.8 + dx, k), lerp(3.2, 3.5, k), lerp(5.4, 5.8, k)], l: [0, 0.55, lerp(-0.1, -0.4, k)], fov: 48 }; };
  const CLOSE = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.15, 0.0, k), lerp(1.05, 1.0, k), lerp(4.1, 3.9, k)], l: [0, 0.82, LAP.z], fov: 46 }; };
  const STD = (lt, d, a = [0.6, 2.6, 4.6], b = [0.9, 3.0, 5.0], l = [0.1, 0.8, 0.2]) => { const k = eio(lt / d); return { p: [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], l, fov: 48 }; };

  add({ id: 'S01', at: cut(0), note: 'hook: laptop with a risky email, Send pressed; claim on screen', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.1, 0.6, k), lerp(1.1, 2.8, k), lerp(4.0, 5.2, k)], l: [0, lerp(0.82, 0.6, k), lerp(1.7, 0.0, k)], fov: lerp(44, 48, k) }; },
    update(lt) { gmail(lt > 1.2 ? 'toast' : 'compose', lt, 5); if (lt > 1.2) envAt(P1.at(eio(seg(lt, 1.2, 2.6)))); },
    overlay(lt, d) { hook(lt, d, 'UNDO SEND', 'NEVER UNSENDS ANYTHING', 'coral'); } });

  add({ id: 'S02', at: cut(1), note: 'the email lands in the violet holding box; a 5 s ring counts down', chapter: { n: 1, title: 'The trick', sub: 'it just waits' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.3, k), lerp(2.2, 2.0, k), lerp(3.0, 2.6, k)], l: [0, 0.8, 0.2], fov: 46 }; },
    update(lt, d) { const tH = W('holds', 1); envAt(lt < tH ? P1.at(eio(seg(lt, 0, tH))) : BOX); gmail('toast', lt, 5 - clamp((lt - tH) / (d - tH)) * 4); if (lt > tH) ringSet(clamp((lt - tH) / (d - tH) * 0.8)); },
    overlay(lt) { const tF = W('five', 1); label('held · 5 s by default', BOX.clone().add(V3(0, 0.45, 0)), 140, -160, seg(lt, tF - 0.2, tF + 0.2), 'amber'); } });

  add({ id: 'S03', at: cut(2), note: 'Undo clicked: the envelope flies back to the laptop; NEVER SENT', chapter: { n: 1, title: 'The trick', sub: 'it just waits' },
    cam: (lt, d) => WIDE(lt, d, -0.3),
    update(lt) { const tU = W('undo', 2); gmail(lt < tU + 0.3 ? 'toast' : 'compose', lt, 3); envAt(lt < tU ? BOX : P1.at(1 - eio(seg(lt, tU, tU + 1.0)))); if (lt > tU + 1.0) env.visible = false; ringSet(lt < tU ? 0.4 : 0); },
    overlay(lt) { const tN = W('never', 2); stamp('NEVER SENT', 540, 520, { color: 'mint', k: seg(lt, tN - 0.1, tN + 0.3), size: 62 }); } });

  add({ id: 'S04', at: cut(3), note: 'timer runs out: the envelope leaves the box → server → their phone', chapter: { n: 1, title: 'The trick', sub: 'it just waits' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.0, 2.4, k), lerp(3.0, 3.4, k), lerp(3.6, 3.2, k)], l: [0.1, 0.8, lerp(-0.6, -1.0, k)], fov: 48 }; },
    update(lt) { const tO = W('out', 3), tL = W('leave', 3); ringSet(lt < tO ? 0.8 + 0.2 * seg(lt, 0, tO) : 0, 'coral'); gmail('toast', lt, Math.max(0, 1 - lt)); if (lt < tL - 0.4) envAt(BOX); else if (lt < tL + 0.8) envAt(P2.at(eio(seg(lt, tL - 0.4, tL + 0.8)))); else { envAt(P3.at(eio(seg(lt, tL + 0.8, tL + 1.8)))); if (lt > tL + 1.8) { env.visible = false; inbox(true); } } },
    overlay(lt) { const tL = W('leave', 3); label('only NOW it leaves', V3(0, 1.9, -1.0), 120, -140, seg(lt, tL - 0.2, tL + 0.2), 'cyan'); } });

  add({ id: 'S05', at: cut(4), note: 'settings: 5 / 10 / 20 / 30 s; 30 highlighted; the ring grows', chapter: { n: 1, title: 'The trick', sub: 'it just waits' },
    cam: CLOSE,
    update(lt) { const tT = W('thirty', 4); gmail('settings', lt, lt > tT ? 30 : 5); },
    overlay(lt) { const tT = W('thirty', 4); readout('max undo window', '30 s', { color: 'mint', k: seg(lt, tT - 0.1, tT + 0.3) }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: you delete it from Sent, but their phone still shows it', chapter: { n: 2, title: 'The catch', sub: 'sent is sent' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => WIDE(lt, d, -0.8),
    update(lt) { const tD = W('deleting', 5); gmail(lt > tD + 0.4 ? 'sentEmpty' : 'sent', lt); inbox(true); },
    overlay(lt) { const tT = W('touch', 5), tD = W('deleting', 5); label('deleted from Sent', LAP.clone().add(V3(0, 0.45, 0)), -60, -170, seg(lt, tD + 0.3, tD + 0.6), 'white'); stamp('STILL IN THEIR INBOX', 540, 520, { color: 'coral', k: seg(lt, tT - 0.1, tT + 0.3), size: 48 }); label('their inbox', RCP.clone().add(V3(0, 0.55, 0)), -40, -140, seg(lt, tT, tT + 0.3), 'coral'); } });

  add({ id: 'S07', at: cut(6), note: 'loop: back to the hook framing; DELAY + CANCEL BUTTON labels', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, 0.1, k), lerp(2.8, 1.1, k), lerp(5.2, 4.0, k)], l: [0, lerp(0.6, 0.82, k), lerp(0.0, 1.7, k)], fov: lerp(48, 44, k) }; },
    update(lt) { gmail('toast', lt, 5); envAt(BOX); ringSet(0.3 + 0.1 * Math.sin(lt)); },
    overlay(lt) { const tD = W('delay', 6), tC = W('cancel', 6); label('a delay', BOX.clone().add(V3(0, 0.45, 0)), 140, -120, seg(lt, tD - 0.1, tD + 0.3) * (1 - seg(lt, 2.4, 2.8)), 'amber'); stamp('+ CANCEL BUTTON', 540, 520, { color: 'mint', k: seg(lt, tC - 0.1, tC + 0.3), size: 52 }); } });

  cue(cut(0) + 1.2, 'pop', { db: -4 }); cue(cut(2) + W('undo', 2), 'slide', { db: -6, dur: 0.6 }); cue(cut(3) + W('leave', 3), 'thud', { db: -6 }); cue(cut(5) + W('touch', 5), 'thud', { db: -6 }); cue(cut(6) + W('cancel', 6), 'pop', { db: -6 });
  return { ...done(2), world };
}
