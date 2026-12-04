// HOW UPI MOVES YOUR MONEY (Blueprint 3D). One world: your phone (near) → the NPCI hub (middle) → your bank (left back)
// and the shop's bank (right back), plus a ring of other banks behind the hub. Amber blocks = money, mint orb = the request.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, rnd, hexA } from './core/lib.js';
import { L, Wd, T } from './core/timing.js';
import * as K from './core/kit.js';
import { callout, readout, stamp, bigNum } from './core/hud.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildShots(E, cam) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.12);
  const scr = (p) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * 1080, (1 - v.y) / 2 * 1920]; };
  const label = (text, p, dx, dy, k, color = 'white') => { const [x, y] = scr(p); callout(text, x + dx, y + dy, x, y, { k, color }); };
  // a word's time in shot-local seconds; if Whisper spells it differently (e.g. "N.P.C.I."), fall back to its place in the line
  const W = (w, i) => { try { return Wd(w, i) - cut(i); } catch { const t = T.lines[i].text.toLowerCase(), k = Math.max(0, t.indexOf(w)) / t.length; return lerp(T.lines[i].start, T.lines[i].end, k) - cut(i); } };

  // ── the world ──────────────────────────────────────────────────────────
  const scene = K.world(E, { fog: [8, 24] }).scene;
  const PH = K.phone({ h: 1.5 }); PH.group.position.set(0, 0.95, 2.7); PH.group.rotation.y = 0.12; scene.add(PH.group);
  const pad = K.slab({ w: 1.3, h: 0.08, d: 0.9, r: 0.05, edge: 'mint', edgeK: 0.9 }); pad.position.set(0, 0.04, 2.7); scene.add(pad);
  // NPCI hub: a glowing ring with a core
  const HUBP = V3(0, 0.9, -0.3), hub = new THREE.Group(); hub.position.copy(HUBP); scene.add(hub);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 12, 96), K.glow('violet', 1.3)); hub.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.02, 12, 96), K.glow('violet', 0.8)); ring2.rotation.x = Math.PI / 2; hub.add(ring2);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshStandardMaterial({ color: '#151A24', emissive: C.violet, emissiveIntensity: 0.6, flatShading: true, roughness: 0.4 })); hub.add(core);
  const hubBase = K.slab({ w: 1.5, h: 0.08, d: 1.5, r: 0.07, edge: 'violet', edgeK: 1.0 }); hubBase.position.set(0, 0.04, -0.3); scene.add(hubBase);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.5, 12), K.gloss('#1B2130')); pole.position.set(0, 0.3, -0.3); scene.add(pole);
  // banks
  const bank = (x, z, accent) => { const s = K.server({ units: 5, w: 0.95, d: 0.7, uh: 0.2, accent }); s.group.position.set(x, 0, z); scene.add(s.group); const b = K.slab({ w: 1.3, h: 0.08, d: 1.05, r: 0.05, edge: accent, edgeK: 0.7 }); b.position.set(x, 0.04, z); scene.add(b); return s; };
  const BA = bank(-1.55, -2.7, 'amber'), BB = bank(1.55, -2.7, 'mint');
  const BAP = V3(-1.55, 0.55, -2.45), BBP = V3(1.55, 0.55, -2.45);
  const others = []; for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225, x = Math.sin(a) * 4.8, z = -0.3 - Math.cos(a) * 4.8; if (Math.abs(x) < 2.3) continue; const s = K.server({ units: 3, w: 0.6, d: 0.5, uh: 0.16, accent: 'violet' }); s.group.position.set(x, 0, z); s.group.lookAt(0, 0, -0.3); scene.add(s.group); others.push([s, V3(x, 0.3, z)]); }
  // tracks
  const P0 = K.path([[0, 1.05, 2.62], [0.05, 1.15, 1.2], [0, 0.9, -0.3]], { color: 'cyan', k: 0.22, r: 0.01 }); scene.add(P0.group);
  const PA = K.path([[0, 0.9, -0.3], [-0.9, 1.05, -1.4], [-1.55, 0.75, -2.35]], { color: 'cyan', k: 0.22, r: 0.01 }); scene.add(PA.group);
  const PB = K.path([[-1.55, 0.75, -2.35], [0, 1.6, -2.0], [1.55, 0.75, -2.35]], { color: 'cyan', k: 0.18, r: 0.01 }); scene.add(PB.group);
  const spokes = others.map(([s, p]) => { const q = K.path([[0, 0.9, -0.3], [p.x * 0.55, 0.7, (p.z + 0.3) * 0.55 - 0.3], [p.x, 0.35, p.z]], { color: 'violet', k: 0.12, r: 0.006 }); scene.add(q.group); return q; });
  const ORB = K.orb({ color: 'mint', r: 0.06 }); scene.add(ORB);
  const MONEY = K.block({ s: 0.2, color: 'amber', k: 0.9 }); scene.add(MONEY);
  const STACK = Array.from({ length: 4 }, (_, i) => { const b = K.block({ s: 0.16, color: 'amber', k: 0.6 }); b.position.set(-1.55 + (i % 2) * 0.2 - 0.1, 1.08 + Math.floor(i / 2) * 0.18, -2.7); scene.add(b); return b; });

  // ── the phone screen ───────────────────────────────────────────────────
  const sc = PH.screen;
  function drawScreen({ mode = 'qr', pin = 0, scan = 0, bad = 0 } = {}) {
    const c = sc.ctx, w = sc.w, h = sc.h; c.clearRect(0, 0, w, h); c.fillStyle = '#0B0F17'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#E7ECF5'; c.font = '700 30px Mono, monospace'; c.fillText('9:41', 34, 52);
    c.textAlign = 'center';
    if (mode === 'qr') {
      c.fillStyle = '#8A93A6'; c.font = '700 28px Mono, monospace'; c.fillText('scan to pay', w / 2, 170);
      c.fillStyle = '#E7ECF5'; c.fillRect(96, 220, 320, 320); c.fillStyle = '#0B0F17';
      for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) if (rnd(i * 13 + j) > 0.5) c.fillRect(110 + i * 27, 234 + j * 27, 25, 25);
      [[110, 234], [110 + 8 * 27, 234], [110, 234 + 8 * 27]].forEach(([x, y]) => { c.fillStyle = '#0B0F17'; c.fillRect(x, y, 78, 78); c.fillStyle = '#E7ECF5'; c.fillRect(x + 12, y + 12, 54, 54); c.fillStyle = '#0B0F17'; c.fillRect(x + 24, y + 24, 30, 30); });
      if (scan > 0 && scan < 1) { c.fillStyle = C.mint; c.globalAlpha = 0.8; c.fillRect(90, 220 + 320 * scan, 332, 6); c.globalAlpha = 1; }
      c.fillStyle = '#E7ECF5'; c.font = '900 40px Inter'; c.fillText('Chai Point', w / 2, 610); c.fillStyle = C.amber; c.font = '900 64px Inter'; c.fillText('₹250', w / 2, 700);
    } else if (mode === 'pin' || mode === 'collect') {
      if (mode === 'collect') { c.fillStyle = hexA(C.coral, 0.15); c.fillRect(0, 90, w, 260); c.fillStyle = C.coral; c.font = '900 34px Inter'; c.fillText('RECEIVE ₹5,000', w / 2, 170); c.fillStyle = '#E7ECF5'; c.font = '700 24px Mono, monospace'; c.fillText('enter PIN to receive', w / 2, 220); }
      else { c.fillStyle = '#8A93A6'; c.font = '700 28px Mono, monospace'; c.fillText('ENTER UPI PIN', w / 2, 200); c.fillStyle = C.amber; c.font = '900 56px Inter'; c.fillText('₹250', w / 2, 290); }
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(w / 2 - 105 + i * 70, 420, 20, 0, 7); c.fillStyle = i < pin ? (mode === 'collect' ? C.coral : C.mint) : '#2A3245'; c.fill(); }
      c.fillStyle = '#1A2130'; for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { c.beginPath(); c.roundRect(76 + q * 128, 520 + r * 112, 104, 88, 16); c.fill(); }
      c.fillStyle = '#E7ECF5'; c.font = '900 40px Inter'; ['1','2','3','4','5','6','7','8','9','','0','✓'].forEach((d, k) => c.fillText(d, 128 + (k % 3) * 128, 578 + Math.floor(k / 3) * 112));
      if (bad > 0) { c.globalAlpha = bad; c.fillStyle = hexA(C.coral, 0.85); c.fillRect(0, h / 2 - 90, w, 180); c.fillStyle = '#fff'; c.font = '900 64px Inter'; c.fillText('REJECT', w / 2, h / 2 + 22); c.globalAlpha = 1; }
    } else if (mode === 'wait') {
      c.strokeStyle = '#2A3245'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, 480, 50, 0, 7); c.stroke();
      c.strokeStyle = C.mint; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, 480, 50, scan * 30, scan * 30 + 1.6); c.stroke();
      c.fillStyle = '#8A93A6'; c.font = '700 28px Mono, monospace'; c.fillText('processing…', w / 2, 600);
    } else if (mode === 'paid') {
      c.fillStyle = hexA(C.mint, 0.12); c.beginPath(); c.arc(w / 2, 430, 130, 0, 7); c.fill();
      c.strokeStyle = C.mint; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(w / 2 - 55, 430); c.lineTo(w / 2 - 12, 475); c.lineTo(w / 2 + 62, 385); c.stroke();
      c.fillStyle = '#E7ECF5'; c.font = '900 52px Inter'; c.fillText('Paid ₹250', w / 2, 650); c.fillStyle = '#8A93A6'; c.font = '700 26px Mono, monospace'; c.fillText('to Chai Point', w / 2, 710);
    }
    c.textAlign = 'left'; sc.update();
  }

  // ── per-frame state ────────────────────────────────────────────────────
  const hubOn = (k) => { ring.material.emissiveIntensity = 0.5 + 1.2 * k; core.material.emissiveIntensity = 0.3 + 0.9 * k; };
  const spokesOn = (k) => spokes.forEach((s, i) => s.show(0, eo(seg(k, i * 0.06, i * 0.06 + 0.5))));
  const world = {
    scene,
    reset(t) {
      ORB.visible = false; MONEY.visible = false; STACK.forEach((b) => (b.visible = true, b.material.emissive.set(C.amber)));
      [P0, PA, PB].forEach((p) => { p.show(0, 0); p.color('cyan'); }); spokes.forEach((s) => s.show(0, 0));
      hubOn(0.2); hub.rotation.y = t * 0.5; ring.rotation.z = t * 0.3; core.rotation.y = t * 0.8;
      [BA, BB].forEach((b) => b.leds.forEach((l, i) => (l.material.emissiveIntensity = 0.6 + 0.6 * Math.sin(t * 3 + i))));
      PH.group.position.y = 0.95 + Math.sin(t * 1.3) * 0.02; drawScreen({ mode: 'qr' });
    },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const fly = (p, u, k0 = 0, k1 = 1, color = 'mint') => { if (u <= 0 || u >= 1) return; ORB.visible = true; K.setOrbColor(ORB, color); ORB.position.copy(p.at(lerp(k0, k1, u))); };
  const carry = (p, u, k0 = 0, k1 = 1) => { if (u <= 0 || u >= 1) return; MONEY.visible = true; MONEY.position.copy(p.at(lerp(k0, k1, eio(u)))).add(V3(0, 0.12, 0)); MONEY.rotation.set(u * 4, u * 5, 0); };

  // ── S01 hook: scan, pay, money lands in another bank ───────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: UPI title, QR scan, PIN, orb flies to the banks', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.4, 1.8, k), lerp(2.0, 3.6, k), lerp(6.3, 7.4, k)], l: [0, lerp(0.85, 0.6, k), lerp(1.6, -1.2, k)], fov: lerp(42, 48, k) }; },
    update(lt, d) {
      const tScan = W('scan', 0), tDig = W('digits', 0), tBank = W('bank', 0), tMov = W('moved', 0);
      if (lt < tDig - 0.2) drawScreen({ mode: 'qr', scan: seg(lt, tScan - 0.1, tScan + 0.8) });
      else if (lt < tDig + 0.9) drawScreen({ mode: 'pin', pin: Math.floor(4 * seg(lt, tDig - 0.2, tDig + 0.6)) + 0 });
      else drawScreen({ mode: lt < tBank ? 'wait' : 'paid', scan: lt });
      P0.show(0, 1); PA.show(0, 1); PB.show(0, 1); hubOn(0.6);
      fly(P0, seg(lt, tDig + 0.9, tDig + 1.6)); fly(PA, seg(lt, tDig + 1.6, tDig + 2.1));
      carry(PB, seg(lt, tDig + 2.0, tBank + 0.2)); STACK[3].visible = lt < tDig + 2.0;
      hubOn(0.6 + 0.4 * seg(lt, tMov - 0.3, tMov + 0.3));
    },
    overlay(lt, d) {
      const a = eo(seg(lt, 0, 0.35)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 150px Inter'; ctx.letterSpacing = '-3px';
      ctx.shadowColor = hexA(C.amber, 0.6); ctx.shadowBlur = 40; ctx.fillStyle = C.white; ctx.fillText('UPI', 540, 310);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.amber; ctx.fillText('WHO REALLY MOVES YOUR MONEY', 540, 370); ctx.restore();
      const tMov = W('moved', 0);
      bigNum('?', 540, 900, { size: 220, color: 'amber', k: seg(lt, tMov - 0.2, tMov + 0.3) });
    } });

  // ── S02 not your app ───────────────────────────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'close on the phone: NOT YOUR APP; the money sits in the bank', chapter: { n: 1, title: 'The network', sub: 'apps don’t hold your money' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.2, -0.6, k), lerp(1.8, 2.1, k), lerp(4.6, 4.4, k)], l: [lerp(0, -0.6, k), lerp(0.95, 0.8, k), lerp(2.6, -0.8, k)], fov: 44 }; },
    update(lt) { drawScreen({ mode: 'paid' }); P0.show(0, 1); },
    overlay(lt) {
      const tApp = W('app', 1), tHolds = W('holds', 1);
      const [x, y] = scr(PH.group.position.clone().add(V3(0, 0.6, 0)));
      stamp('NOT YOUR APP', x, y - 60, { color: 'coral', k: seg(lt, tApp - 0.05, tApp + 0.5), size: 52 });
      label('money stays in banks', V3(-1.55, 1.3, -2.7), 120, -120, seg(lt, tHolds - 0.2, tHolds + 0.3), 'amber');
    } });

  // ── S03 NPCI connects every app to every bank ──────────────────────────
  add({ id: 'S03', at: cut(2), note: 'camera rises; the hub lights up, spokes reach every bank', chapter: { n: 1, title: 'The network', sub: 'apps don’t hold your money' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.6, 0.8, k), lerp(2.1, 5.2, k), lerp(4.4, 4.8, k)], l: [lerp(-0.6, 0, k), lerp(0.8, 0.4, k), lerp(-0.8, -1.4, k)], fov: lerp(44, 50, k) }; },
    update(lt, d) {
      const tN = W('npci', 2), tNet = W('network', 2), tB = W('bank', 2);
      P0.show(0, 1); fly(P0, seg(lt, 0.2, tN)); hubOn(0.3 + 0.7 * seg(lt, tN - 0.2, tN + 0.3));
      spokesOn(seg(lt, tNet, tB + 0.6)); PA.show(0, seg(lt, tNet, tB)); PB.show(0, 0); drawScreen({ mode: 'paid' });
    },
    overlay(lt) {
      const tN = W('npci', 2), tB = W('bank', 2);
      label('NPCI · RUNS UPI', HUBP.clone().add(V3(0, 0.6, 0)), 0, -110, seg(lt, tN, tN + 0.4), 'violet');
      callout('every app ↔ every bank', 540, 1170, null, null, { k: seg(lt, tB - 0.3, tB + 0.2), color: 'white' });
    } });

  // ── S04 two proofs: the phone + the PIN ────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'PIN pad on the phone; proof 1 = phone, proof 2 = PIN', chapter: { n: 2, title: 'Two proofs', sub: 'this phone + your UPI PIN' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.9, 0.4, k), lerp(1.4, 1.2, k), lerp(4.6, 4.1, k)], l: [0, 0.95, 2.6], fov: 40 }; },
    update(lt) { const tPin = W('pin', 3); drawScreen({ mode: 'pin', pin: Math.floor(4.99 * seg(lt, tPin - 0.2, tPin + 1.2)) }); },
    overlay(lt) {
      const tPh = W('phone', 3), tPin = W('pin', 3);
      label('1 · THIS PHONE', PH.group.position.clone().add(V3(0.35, 0.55, 0)), 220, -120, seg(lt, tPh - 0.1, tPh + 0.3), 'mint');
      label('2 · YOUR UPI PIN', PH.group.position.clone().add(V3(0.0, -0.05, 0.04)), 230, 260, seg(lt, tPin - 0.1, tPin + 0.3), 'mint');
    } });

  // ── S05 your bank checks the PIN and takes the money out ───────────────
  add({ id: 'S05', at: cut(4), note: 'orb → hub → your bank; LEDs check; one money block lifts out', chapter: { n: 2, title: 'Two proofs', sub: 'this phone + your UPI PIN' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-3.4, -3.8, k), lerp(3.1, 2.7, k), lerp(2.0, 1.0, k)], l: [lerp(-0.7, -1.3, k), 0.75, lerp(-1.2, -2.2, k)], fov: 48 }; },
    update(lt, d) {
      const tCh = W('checks', 4), tOut = W('out', 4); P0.show(0, 1); PA.show(0, 1); hubOn(0.7);
      fly(P0, seg(lt, 0, 0.7)); fly(PA, seg(lt, 0.7, tCh));
      BA.leds.forEach((l, i) => { if (lt > tCh) l.material.emissive.set(C.mint); else l.material.emissive.set(C.amber); });
      if (lt > tOut - 0.3) { const b = STACK[3]; b.position.y = 1.26 + 0.5 * eo(seg(lt, tOut - 0.3, tOut + 0.4)); b.material.emissive.set(C.amber); b.material.emissiveIntensity = 1.0; }
      drawScreen({ mode: 'wait', scan: lt });
    },
    overlay(lt) {
      const tCh = W('checks', 4), tOut = W('out', 4);
      label('YOUR BANK · PIN OK', BAP.clone().add(V3(0, 0.6, 0)), 150, -150, seg(lt, tCh, tCh + 0.4), 'mint');
      readout('your balance (example)', lt > tOut ? '₹750' : '₹1,000', { color: lt > tOut ? 'amber' : 'white', k: 1 });
    } });

  // ── S06 the shop's bank credits; done ──────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'money block arcs to the shop bank; phone shows Paid', chapter: { n: 2, title: 'Two proofs', sub: 'this phone + your UPI PIN' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.4, 3.8, k), lerp(3.1, 2.7, k), lerp(2.0, 1.0, k)], l: [lerp(0.2, 1.3, k), 0.75, lerp(-1.6, -2.2, k)], fov: 48 }; },
    update(lt) {
      const tCr = W('credits', 5), tDone = W('done', 5); PB.show(0, 1); PA.show(0, 1); hubOn(0.7);
      STACK[3].visible = false; carry(PB, seg(lt, 0.1, tCr + 0.2));
      BB.leds.forEach((l) => l.material.emissive.set(lt > tCr ? C.mint : C.amber));
      drawScreen({ mode: lt > tDone - 0.1 ? 'paid' : 'wait', scan: lt });
    },
    overlay(lt) {
      const tCr = W('credits', 5), tDone = W('done', 5);
      label('SHOP’S BANK · +₹250', BBP.clone().add(V3(0, 0.6, 0)), -170, -150, seg(lt, tCr, tCr + 0.4), 'mint');
      stamp('DONE', 540, 1120, { color: 'mint', k: seg(lt, tDone - 0.05, tDone + 0.4) });
    } });

  // ── S07 the catch: the PIN only sends money ────────────────────────────
  add({ id: 'S07', at: cut(6), note: 'back to the phone: PIN pad; PIN = SEND ONLY', chapter: { n: 3, title: 'The catch', sub: 'the PIN only ever sends' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.9, -0.3, k), lerp(1.6, 1.3, k), lerp(4.8, 4.2, k)], l: [0, 0.95, 2.6], fov: 40 }; },
    update(lt) { drawScreen({ mode: 'pin', pin: 4 }); },
    overlay(lt) {
      const tS = W('sends', 6), tR = W('receive', 6);
      stamp('PIN = SEND ONLY', 540, 560, { color: 'amber', k: seg(lt, tS - 0.05, tS + 0.4), size: 52 });
      callout('to receive: no PIN, ever', 540, 1170, null, null, { k: seg(lt, tR - 0.2, tR + 0.3), color: 'mint' });
    } });

  // ── S08 the scam: enter PIN to receive → reject ─────────────────────────
  add({ id: 'S08', at: cut(7), note: 'collect request "receive ₹5,000, enter PIN"; money would flow OUT; REJECT', chapter: { n: 3, title: 'The catch', sub: 'the PIN only ever sends' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, 1.4, k), lerp(1.3, 2.4, k), lerp(4.2, 5.4, k)], l: [0, lerp(0.95, 0.8, k), lerp(2.6, 0.6, k)], fov: lerp(40, 46, k) }; },
    update(lt) {
      const tPaid = W('paid', 7), tOut = W('out', 7), tRej = W('reject', 7);
      drawScreen({ mode: 'collect', pin: lt > tPaid ? Math.floor(3.99 * seg(lt, tPaid, tOut)) : 0, bad: seg(lt, tRej - 0.1, tRej + 0.3) });
      if (lt > tOut - 0.3 && lt < tRej) { P0.show(0, 1); P0.color('coral'); carry(P0, seg(lt, tOut - 0.3, tRej), 0, 1); MONEY.material.emissive.set(C.coral); } else MONEY.material.emissive.set(C.amber);
    },
    overlay(lt) {
      const tPaid = W('paid', 7), tOut = W('out', 7), tRej = W('reject', 7);
      label('“collect request”', PH.group.position.clone().add(V3(0.3, 0.6, 0)), 220, -140, seg(lt, tPaid - 0.4, tPaid), 'coral');
      if (lt > tOut - 0.2 && lt < tRej + 0.2) stamp('MONEY GOES OUT', 540, 1120, { color: 'coral', k: seg(lt, tOut - 0.1, tOut + 0.3), size: 50 });
      stamp('REJECT IT', 540, 1120, { color: 'mint', k: seg(lt, tRej - 0.05, tRej + 0.4), size: 60 });
    } });

  // ── S09 loop: your app didn't move a rupee ─────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'wide: phone → hub → banks, the message travels; back toward the hook framing', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.8, 0.4, k), lerp(3.6, 2.0, k), lerp(7.4, 6.3, k)], l: [0, lerp(0.6, 0.85, k), lerp(-1.2, 1.6, k)], fov: lerp(48, 42, k) }; },
    update(lt) {
      const tBank = W('bank', 8), tMsg = W('message', 8); P0.show(0, 1); PA.show(0, 1); PB.show(0, 1); hubOn(0.5 + 0.5 * seg(lt, tMsg - 0.4, tMsg)); spokesOn(1);
      fly(P0, seg(lt, tMsg - 1.2, tMsg - 0.4), 0, 1, 'violet'); BA.leds.forEach((l) => l.material.emissive.set(lt > tBank ? C.mint : C.amber));
      drawScreen({ mode: 'qr' });
    },
    overlay(lt) {
      const tR = W('rupee', 8), tBank = W('bank', 8);
      label('₹0 here', PH.group.position.clone().add(V3(0.35, 0.4, 0)), 200, -60, seg(lt, tR - 0.2, tR + 0.2) * (1 - seg(lt, tBank, tBank + 0.3)), 'coral');
      label('YOUR BANK MOVED IT', BAP.clone().add(V3(0, 0.6, 0)), 60, -120, seg(lt, tBank, tBank + 0.4), 'mint');
    } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(Wd('scan', 0), 'tock', { db: -4 }); cue(Wd('app', 1), 'thud', { db: -6 }); cue(cut(2) + W('npci', 2), 'sparkle', { db: -8 });
  cue(Wd('out', 4), 'pop', { db: -6 }); cue(Wd('done', 5), 'pop', { db: -4 }); cue(Wd('sends', 6), 'thud', { db: -6 }); cue(Wd('reject', 7), 'slam', { db: -10 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
