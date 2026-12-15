// D05 · "I'M NOT A ROBOT": THE CLICK ISN'T THE TEST. World: a browser screen (front) with the reCAPTCHA checkbox,
// and Google's risk-analysis box (violet glass, back) collecting signals from before, during and after the click.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, monitor, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const SCR = V3(0, 0.95, 1.4), ENG = V3(0, 1.0, -1.6);
  const scr = monitor({ at: SCR, w: 1.1, h: 0.82, edge: 'cyan', px: 600 }); scene.add(scr.group, base(1.2, 0.7, SCR));
  const eng = K.glassBox({ s: 0.8, accent: 'violet' }); eng.group.position.copy(ENG); scene.add(eng.group, base(1.2, 1.2, ENG, 'violet'));
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, ENG.y - 0.4, 12), K.gloss('#1A2030')); ped.position.set(ENG.x, (ENG.y - 0.4) / 2, ENG.z); scene.add(ped);
  const core = K.block({ s: 0.26, color: 'violet', k: 1.0 }); core.position.copy(ENG); scene.add(core);
  const SIG = Array.from({ length: 12 }, () => { const o = K.orb({ color: 'violet', r: 0.03, halo: 2.4 }); scene.add(o); return o; });
  const P = K.path([[SCR.x, 1.4, SCR.z - 0.1], [0, 1.7, 0], [ENG.x, ENG.y + 0.1, ENG.z + 0.3]], { color: 'violet', k: 0.04, r: 0.004 }); scene.add(P.group);

  // the screen: checkbox widget, cursor trail, puzzle, or an invisible-mode form
  const HUMAN = Array.from({ length: 40 }, (_, i) => { const u = i / 39; return [lerp(520, 112, u) + Math.sin(u * 9) * 30 * (1 - u), lerp(420, 236, u) + Math.cos(u * 7) * 26 * (1 - u)]; });
  const draw = (mode, t = 0, k = 1) => scr.draw((c, w, h) => { // box | moving | checked | puzzle | invisible
    c.fillStyle = '#151B25'; c.fillRect(0, 0, w, 48); c.fillStyle = '#7A8496'; c.font = '600 20px Inter'; c.fillText('example-shop.com/checkout', 20, 25);
    if (mode === 'invisible') {
      c.fillStyle = C.white; c.font = '700 30px Inter'; c.fillText('Create account', 40, 110); c.fillStyle = '#1A2130'; c.fillRect(40, 140, w - 80, 50); c.fillRect(40, 205, w - 80, 50);
      c.fillStyle = C.mint; c.beginPath(); c.roundRect(40, 290, 200, 60, 12); c.fill(); c.fillStyle = '#07090E'; c.font = '800 26px Inter'; c.fillText('Sign up', 80, 321);
      c.fillStyle = '#2B6BD8'; c.beginPath(); c.roundRect(w - 120, h - 80, 90, 60, 8); c.fill(); c.fillStyle = C.white; c.font = '700 14px Inter'; c.fillText('reCAPTCHA', w - 115, h - 50); return;
    }
    if (mode === 'puzzle') {
      c.fillStyle = '#2B6BD8'; c.fillRect(40, 70, w - 80, 70); c.fillStyle = C.white; c.font = '700 24px Inter'; c.fillText('Select all images with', 60, 95); c.font = '900 28px Inter'; c.fillText('traffic lights', 60, 125);
      for (let i = 0; i < 9; i++) { const x = 40 + (i % 3) * 176, y = 150 + Math.floor(i / 3) * 90, sel = [1, 4, 5].includes(i) && k > (i / 9); c.fillStyle = '#1F2A3A'; c.fillRect(x + 3, y + 3, 170, 84); c.fillStyle = '#2E3D52'; c.fillRect(x + 20, y + 30, 120, 40);
        if ([1, 4, 5].includes(i)) { c.fillStyle = '#10151F'; c.fillRect(x + 76, y + 14, 22, 58); [C.coral, C.amber, C.mint].forEach((cl, j) => { c.fillStyle = cl; c.beginPath(); c.arc(x + 87, y + 25 + j * 18, 6, 0, 7); c.fill(); }); }
        if (sel) { c.strokeStyle = C.mint; c.lineWidth = 6; c.strokeRect(x + 6, y + 6, 164, 78); } }
      return;
    }
    c.fillStyle = '#F2F4F7'; c.beginPath(); c.roundRect(60, 190, 480, 100, 6); c.fill();
    c.strokeStyle = '#B7C2CF'; c.lineWidth = 3; c.strokeRect(92, 218, 44, 44);
    if (mode === 'checked') { c.strokeStyle = '#1E9E5A'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(98, 240); c.lineTo(112, 256); c.lineTo(134, 222); c.stroke(); }
    c.fillStyle = '#1A2030'; c.font = '600 28px Inter'; c.fillText("I'm not a robot", 160, 241); c.fillStyle = '#2B6BD8'; c.font = '700 14px Inter'; c.fillText('reCAPTCHA', 440, 270);
    if (mode === 'moving' || mode === 'checked') { const n = Math.floor(clamp(k) * (HUMAN.length - 1)); c.strokeStyle = 'rgba(155,123,255,0.9)'; c.lineWidth = 4; c.beginPath(); HUMAN.slice(0, n + 1).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); const [x, y] = HUMAN[n]; c.fillStyle = C.white; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18, y + 26); c.lineTo(x + 6, y + 24); c.lineTo(x, y + 34); c.closePath(); c.fill(); }
  });
  const signals = (lt, from, rate = 0.25) => SIG.forEach((o, i) => { const u = ((lt - from) * 0.5 + i / SIG.length) % 1; o.visible = lt > from; if (o.visible) o.position.copy(P.at(eio(u))); });
  const world = {
    scene,
    reset(t) { SIG.forEach((o) => (o.visible = false)); P.show(0, 1); core.material.emissive.set(C.violet); core.rotation.set(t * 0.6, t, 0); draw('box', t); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const SCRCAM = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.15, 0.0, k), lerp(1.05, 1.0, k), lerp(4.2, 3.95, k)], l: [0, SCR.y, SCR.z], fov: 44 }; };
  const WIDE = (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.0, 1.3, k), lerp(2.8, 3.1, k), lerp(4.4, 4.0, k)], l: [0, 0.8, lerp(0.0, -0.4, k)], fov: 48 }; };

  add({ id: 'S01', at: cut(0), note: 'hook: the cursor wanders to the checkbox and clicks; title says the click is not the test', chapter: null,
    cam: SCRCAM,
    update(lt, d) { const k = seg(lt, 0.2, 2.6); draw(k >= 1 ? 'checked' : 'moving', lt, k); },
    overlay(lt, d) { hook(lt, d, "THE CLICK ISN'T THE TEST", 'EVERYTHING AROUND IT IS', 'violet', 92); } });

  add({ id: 'S02', at: cut(1), note: 'pull back: the checkbox is Google’s reCAPTCHA; the risk box sits behind', chapter: null,
    cam: WIDE,
    update(lt) { draw('checked', lt, 1); },
    overlay(lt) { const tR = W('recaptcha', 1); label("Google's reCAPTCHA", SCR.clone().add(V3(0, 0.45, 0)), 140, -140, seg(lt, tR - 0.2, tR + 0.2), 'cyan'); } });

  add({ id: 'S03', at: cut(2), note: 'risk analysis: signals stream into the violet box; BEFORE / DURING / AFTER timeline', chapter: { n: 1, title: 'Risk analysis', sub: 'your whole visit' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.4, k), lerp(2.2, 2.0, k), lerp(1.6, 1.2, k)], l: [0, 1.1, lerp(-0.6, -1.2, k)], fov: 46 }; },
    update(lt) { signals(lt, 0.2); draw('moving', lt, (lt * 0.3) % 1); },
    overlay(lt) { const tB = W('before', 2), tD = W('during', 2), tA = W('after', 2); const y = 1120, k0 = seg(lt, tB - 0.3, tB); if (k0 <= 0) return;
      ctx.save(); ctx.globalAlpha = k0; ctx.strokeStyle = '#2A3245'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(140, y); ctx.lineTo(940, y); ctx.stroke();
      [['BEFORE', 200, tB], ['DURING', 540, tD], ['AFTER', 880, tA]].forEach(([s, x, t0]) => { const k = seg(lt, t0 - 0.1, t0 + 0.2); ctx.globalAlpha = k0 * (0.25 + 0.75 * k); ctx.fillStyle = C.violet; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill(); ctx.font = '800 30px Mono, monospace'; ctx.textAlign = 'center'; ctx.fillText(s, x, y - 34); });
      ctx.globalAlpha = k0; ctx.fillStyle = C.white; ctx.font = '700 26px Mono, monospace'; ctx.fillText('the click', 540, y + 56); ctx.restore(); } });

  add({ id: 'S04', at: cut(3), note: 'the box turns mint: confident → one click is enough (green tick)', chapter: { n: 1, title: 'Risk analysis', sub: 'your whole visit' },
    cam: WIDE,
    update(lt) { signals(lt, 0); core.material.emissive.set(lt > 0.6 ? C.mint : C.violet); eng.edges.material.color.set(lt > 0.6 ? C.mint : C.violet); draw('checked', lt, 1); },
    overlay(lt) { readout('verdict', 'human ✓', { color: 'mint', k: seg(lt, 0.6, 0.9) }); } });

  add({ id: 'S05', at: cut(4), note: 'not sure → the box turns amber and the screen shows the traffic-light puzzle', chapter: { n: 1, title: 'Risk analysis', sub: 'your whole visit' },
    cam: SCRCAM,
    update(lt, d) { const tP = W('puzzle', 4); core.material.emissive.set(C.amber); draw(lt > tP - 0.3 ? 'puzzle' : 'checked', lt, seg(lt, tP + 0.6, d - 0.2)); },
    overlay(lt) { const tS = W('sure', 4); readout('verdict', 'not sure…', { color: 'amber', k: seg(lt, tS - 0.2, tS + 0.1) }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: an invisible mode — a normal sign-up form, no checkbox, signals still flowing', chapter: { n: 2, title: 'The catch', sub: 'sometimes there’s no box' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.2, 0.9, k), lerp(1.8, 2.0, k), lerp(3.6, 3.4, k)], l: [0, 1.0, lerp(0.8, 0.2, k)], fov: 46 }; },
    update(lt) { draw('invisible', lt); signals(lt, 0.4); },
    overlay(lt) { const tI = W('invisibly', 5); stamp('NO CHECKBOX', 540, 520, { color: 'coral', k: seg(lt, tI - 0.1, tI + 0.3), size: 60 }); } });

  add({ id: 'S07', at: cut(6), note: 'loop: back on the checkbox; IT’S CHECKING', chapter: null,
    cam: SCRCAM,
    update(lt) { draw('box', lt); },
    overlay(lt) { const tC = W('checking', 6); stamp("IT'S CHECKING", 540, 520, { color: 'violet', k: seg(lt, tC - 0.1, tC + 0.3), size: 60 }); } });

  cue(cut(0) + 2.6, 'pop', { db: -4 }); cue(cut(3) + 0.6, 'sparkle', { db: -8 }); cue(cut(4) + W('puzzle', 4), 'thud', { db: -8 }); cue(cut(5) + W('invisibly', 5), 'thud', { db: -6 });
  return { ...done(2), world };
}
