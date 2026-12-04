// WHY NETFLIX ALMOST NEVER BUFFERS (Blueprint 3D). One world: a night city (near), your internet provider's building
// with the Open Connect box (middle), and Netflix's far-away origin servers (deep in the fog). Amber blocks = shows.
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
  const W = (w, i) => { try { return Wd(w, i) - cut(i); } catch { const t = T.lines[i].text.toLowerCase(), k = Math.max(0, t.indexOf(w)) / t.length; return lerp(T.lines[i].start, T.lines[i].end, k) - cut(i); } };

  // ── the world ──────────────────────────────────────────────────────────
  const scene = K.world(E, { fog: [9, 30] }).scene;
  // the city: houses with lit windows
  const HN = 70, houses = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.3, 0.34), K.gloss('#141923'), HN);
  const wins = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.09), new THREE.MeshBasicMaterial({ color: '#FFD9A0', toneMapped: false, transparent: true, opacity: 0.85 }), HN);
  const M4 = new THREE.Matrix4(), HP = [];
  for (let i = 0, n = 0; n < HN && i < 600; i++) { const x = (rnd(i * 3) - 0.5) * 7, z = 1.0 + rnd(i * 5 + 1) * 4.2; if (Math.hypot(x - 0.7, z - 2.7) < 0.8 || HP.some(([a, b]) => Math.hypot(a - x, b - z) < 0.5)) continue; const h = 0.6 + rnd(i) * 0.9; HP.push([x, z, h]); M4.compose(V3(x, 0.15 * h, z), new THREE.Quaternion(), V3(1, h, 1)); houses.setMatrixAt(n, M4); M4.compose(V3(x, 0.17 * h, z + 0.171), new THREE.Quaternion(), V3(1, 1, 1)); wins.setMatrixAt(n, M4); n++; }
  houses.count = wins.count = HP.length; scene.add(houses, wins);
  // your home: a bigger house with a TV inside (canvas screen)
  const HOME = V3(0.7, 0, 2.7), home = K.slab({ w: 0.8, h: 0.6, d: 0.6, r: 0.04, color: '#161B26', edge: 'mint', edgeK: 0.7 }); home.position.set(HOME.x, 0.3, HOME.z); scene.add(home);
  const tv = K.canvasTex(512, 288), tvm = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), new THREE.MeshBasicMaterial({ map: tv.tex, color: '#B8C0CC', toneMapped: false })); tvm.position.set(HOME.x, 0.62, HOME.z + 0.31); scene.add(tvm);
  // your internet provider + the Open Connect box
  const ISP = K.server({ units: 8, w: 1.0, d: 0.8, uh: 0.22, accent: 'cyan' }); ISP.group.position.set(-1.0, 0, -0.2); scene.add(ISP.group);
  const ispBase = K.slab({ w: 2.8, h: 0.08, d: 1.4, r: 0.07, edge: 'cyan', edgeK: 0.7 }); ispBase.position.set(-0.3, 0.04, -0.2); scene.add(ispBase);
  const OCP = V3(0.45, 0.62, -0.2), OC = K.glassBox({ s: 0.95, accent: 'violet' }); scene.add(OC.group);
  const slots = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const b = K.block({ s: 0.17, color: 'amber', k: 0.8 }); b.position.set((c - 1) * 0.25, (1 - r) * 0.25, 0); OC.group.add(b); slots.push(b); }
  // Netflix origin: far away, deep in the fog
  const ORIGIN = V3(0, 0, -13);
  for (let i = -1; i <= 1; i++) { const s = K.server({ units: 9, w: 1.0, d: 0.8, uh: 0.24, accent: 'coral' }); s.group.position.set(ORIGIN.x + i * 1.3, 0, ORIGIN.z); scene.add(s.group); }
  const orBase = K.slab({ w: 4.4, h: 0.08, d: 1.4, r: 0.08, edge: 'coral', edgeK: 0.9 }); orBase.position.set(0, 0.04, ORIGIN.z); scene.add(orBase);
  // tracks
  const LONG = K.path([[0, 1.6, -12.5], [0.4, 3.6, -6.5], [0.45, 1.2, -0.6], [0.45, 0.62, -0.2]], { color: 'coral', k: 0.25, r: 0.014 }); scene.add(LONG.group);
  const SHORT = K.path([[0.45, 0.62, -0.2], [0.65, 0.95, 1.2], [0.7, 0.62, 2.6]], { color: 'mint', k: 0.25, r: 0.012 }); scene.add(SHORT.group);
  const hops = HP.slice(0, 14).map(([x, z]) => { const p = K.path([[0.45, 0.62, -0.2], [(0.45 + x) / 2, 1.0, (z - 0.2) / 2], [x, 0.3, z]], { color: 'mint', k: 0.0, r: 0.006 }); p.base.visible = false; scene.add(p.group); return p; });
  const ORBS = Array.from({ length: 16 }, () => { const o = K.orb({ color: 'mint', r: 0.05 }); scene.add(o); return o; });
  const SHOWS = Array.from({ length: 9 }, () => { const b = K.block({ s: 0.17, color: 'amber', k: 0.8 }); scene.add(b); return b; });

  function drawTV({ mode = 'play', t = 0 } = {}) {
    const c = tv.ctx, w = tv.w, h = tv.h; c.fillStyle = '#0B0F17'; c.fillRect(0, 0, w, h);
    if (mode === 'play') {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1E2A44'); g.addColorStop(1, '#3A1F2A'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,0.15)'; c.beginPath(); c.arc(w * 0.3 + Math.sin(t) * 30, h * 0.55, 60, 0, 7); c.fill();
      c.fillStyle = '#2A3245'; c.fillRect(30, h - 30, w - 60, 8); c.fillStyle = C.coral; c.fillRect(30, h - 30, (w - 60) * (0.2 + (t * 0.02) % 0.6), 8);
    } else {
      c.strokeStyle = '#2A3245'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, h / 2, 40, 0, 7); c.stroke();
      c.strokeStyle = C.coral; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, h / 2, 40, t * 6, t * 6 + 1.6); c.stroke();
    }
    tv.update();
  }

  // ── per-frame state ────────────────────────────────────────────────────
  let ocK = 0;
  const setOC = (k) => { ocK = k; OC.group.visible = k > 0.001; OC.group.position.set(OCP.x, lerp(-0.6, OCP.y, eob(k)), OCP.z); OC.group.rotation.y = 0.4 + (1 - eo(k)) * 2; };
  const fill = (n, color = 'amber') => slots.forEach((b, i) => { const on = i < n; b.material.color.set('#151A24'); b.material.emissive.set(on ? C[color] : C.line); b.material.emissiveIntensity = on ? 0.85 : 0.45; b.scale.setScalar(on ? 1 : 0.8); });
  const world = {
    scene,
    reset(t) {
      ORBS.forEach((o) => (o.visible = false)); SHOWS.forEach((b) => (b.visible = false)); setOC(ocK); fill(9);
      LONG.show(0, 0); SHORT.show(0, 0); hops.forEach((h) => h.show(0, 0)); LONG.color('coral');
      wins.material.opacity = 0.6 + 0.25 * Math.sin(t * 0.7); drawTV({ mode: 'play', t });
    },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const fly = (o, p, u, k0 = 0, k1 = 1, color = 'mint') => { if (u <= 0 || u >= 1) return; o.visible = true; K.setOrbColor(o, color); o.position.copy(p.at(lerp(k0, k1, u))); };
  const many = (lt, from, rate, color, n = 14) => { for (let i = 0; i < n; i++) { const st = from + i * rate, u = seg(lt, st, st + 0.8); if (u > 0 && u < 1) { hops[i % hops.length].show(0, 1); fly(ORBS[i], hops[i % hops.length], u, 0, 1, color); } } };

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: night city, homes press play; NETFLIX / NO BUFFERING?', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.4, 3.2, k), lerp(4.4, 4.8, k), lerp(8.0, 8.4, k)], l: [lerp(0.6, 0.2, k), lerp(0.4, 0.5, k), lerp(2.0, -0.6, k)], fov: lerp(44, 48, k) }; },
    update(lt, d) { setOC(0); fill(0); for (let i = 0; i < 14; i++) { const st = 0.3 + i * 0.25, u = seg(lt, st, st + 0.9); if (u > 0 && u < 1) { const [x, z] = HP[i]; ORBS[i].visible = true; K.setOrbColor(ORBS[i], 'coral'); ORBS[i].position.set(x, 0.4 + u * 2.4, z - u * 1.5); } } drawTV({ mode: lt < W('buffer', 0) ? 'play' : 'buffer', t: lt }); },
    overlay(lt, d) {
      const a = eo(seg(lt, 0, 0.35)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 132px Inter'; ctx.letterSpacing = '-3px';
      ctx.shadowColor = hexA(C.coral, 0.6); ctx.shadowBlur = 40; ctx.fillStyle = C.white; ctx.fillText('NETFLIX', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.coral; ctx.fillText('WHY IT ALMOST NEVER BUFFERS', 540, 360); ctx.restore();
      const tP = W('play', 0); readout('pressing play (example)', Math.round(1e6 * eio(seg(lt, tP - 0.3, tP + 2.2))).toLocaleString('en-US'), { color: 'coral', k: seg(lt, 0.4, 0.8) });
    } });

  // ── S02 not across the world: from inside your provider ────────────────
  add({ id: 'S02', at: cut(1), note: 'camera looks down the long coral track to the far origin, then settles on the provider', chapter: { n: 1, title: 'Open Connect', sub: 'Netflix’s own delivery network' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const tP = W('provider', 1), k = eio(seg(lt, 0, tP - 0.4)), k2 = eio(seg(lt, tP - 0.6, d)); return { p: [lerp(1.6, 2.4, k2), lerp(2.0, 2.4, k2), lerp(2.6, 3.4, k2)], l: [lerp(0.3, -0.3, k2), lerp(1.8, 0.7, k2), lerp(-10.0, -0.3, k2)], fov: lerp(36, 44, k2) }; },
    update(lt) { setOC(0); fill(0); const tW = W('world', 1); LONG.show(0, 1); fly(ORBS[0], LONG, seg(lt, 0.2, tW + 0.8), 0, 1, 'coral'); },
    overlay(lt) {
      const tW = W('world', 1), tP = W('provider', 1);
      label('NETFLIX ORIGIN · FAR AWAY', V3(0, 2.4, -13), 0, -80, seg(lt, 0.4, 0.8) * (1 - seg(lt, tP - 0.6, tP - 0.3)), 'coral');
      stamp('NOT FROM HERE', 540, 1120, { color: 'coral', k: seg(lt, tW - 0.05, tW + 0.4) * (1 - seg(lt, tP - 0.6, tP - 0.3)), size: 52 });
      label('YOUR INTERNET PROVIDER', V3(-1.0, 1.85, -0.2), -40, -110, seg(lt, tP - 0.1, tP + 0.3), 'cyan');
    } });

  // ── S03 Open Connect: ~1,000 locations ─────────────────────────────────
  add({ id: 'S03', at: cut(2), note: 'the Open Connect box rises next to the provider; ~1,000 locations', chapter: { n: 1, title: 'Open Connect', sub: 'Netflix’s own delivery network' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.2, 2.6, k), lerp(2.9, 2.3, k), lerp(3.6, 3.0, k)], l: [lerp(0.0, 0.3, k), 0.7, -0.2], fov: 44 }; },
    update(lt) { const tO = W('open', 2); setOC(seg(lt, tO - 0.3, tO + 0.6)); fill(0); },
    overlay(lt) {
      const tO = W('open', 2), tT = W('thousand', 2);
      label('OPEN CONNECT BOX', OCP.clone().add(V3(0.3, 0.55, 0)), -60, -170, seg(lt, tO + 0.2, tO + 0.6), 'violet');
      bigNum('~1,000', 540, 1190, { size: 110, color: 'violet', k: seg(lt, tT - 0.15, tT + 0.4), sub: 'LOCATIONS WORLDWIDE' });
    } });

  // ── S04 free to qualifying providers; they add space + power ───────────
  add({ id: 'S04', at: cut(3), note: 'orbit the box: FREE; provider adds space + power', chapter: { n: 1, title: 'Open Connect', sub: 'Netflix’s own delivery network' },
    cam: (lt, d) => { const a = 0.5 + lt * 0.12; return { p: [0.0 + Math.sin(a) * 3.8, 2.6, -0.2 + Math.cos(a) * 3.8], l: [-0.2, 0.6, -0.2], fov: 46 }; },
    update(lt) { setOC(1); fill(0); },
    overlay(lt) {
      const tF = W('free', 3), tS = W('space', 3);
      stamp('FREE', 540, 560, { color: 'mint', k: seg(lt, tF - 0.05, tF + 0.4) });
      label('provider: space + power', V3(-1.0, 1.0, 0.2), -60, 220, seg(lt, tS - 0.2, tS + 0.3), 'cyan');
    } });

  // ── S05 at night: copy the popular shows onto the box ──────────────────
  add({ id: 'S05', at: cut(4), note: 'off-peak clock; amber show blocks travel the long track and fill the box', chapter: { n: 2, title: 'At night', sub: 'copy the popular shows in' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.0, 2.2, k), lerp(4.2, 2.6, k), lerp(3.6, 3.0, k)], l: [lerp(0.3, 0.45, k), lerp(1.4, 0.7, k), lerp(-5.0, -0.2, k)], fov: 46 }; },
    update(lt, d) {
      setOC(1); const tPop = W('popular', 4), tBox = W('box', 4); LONG.show(0, 1); LONG.color('amber'); wins.material.opacity = 0.25;
      let n = 0; SHOWS.forEach((b, i) => { const st = tPop - 1.2 + i * 0.28, u = seg(lt, st, st + 1.4); if (u >= 1) n++; else if (u > 0) { b.visible = true; b.position.copy(LONG.at(eio(u))); b.rotation.set(u * 4, u * 3, 0); } }); fill(n);
    },
    overlay(lt) { const tN = W('night', 4); readout('local time', '03:00', { unit: 'off-peak', color: 'amber', k: seg(lt, tN - 0.2, tN + 0.2) }); label('popular shows', OCP.clone().add(V3(0.3, 0.5, 0)), 170, -140, seg(lt, W('popular', 4), W('popular', 4) + 0.4), 'amber'); } });

  // ── S06 press play: a short hop ────────────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'short mint hop box → your home; TV plays', chapter: { n: 2, title: 'At night', sub: 'copy the popular shows in' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.6, 2.2, k), lerp(2.0, 1.6, k), lerp(4.6, 4.2, k)], l: [lerp(0.6, 0.7, k), 0.5, lerp(1.0, 1.8, k)], fov: 44 }; },
    update(lt) { setOC(1); fill(9); const tH = W('hop', 5); SHORT.show(0, 1); fly(ORBS[0], SHORT, seg(lt, 0.4, tH + 0.2), 0, 1, 'amber'); drawTV({ mode: lt > tH + 0.2 ? 'play' : 'buffer', t: lt }); },
    overlay(lt) { const tH = W('hop', 5); label('SHORT HOP', SHORT.at(0.5).clone(), 180, -120, seg(lt, tH - 0.1, tH + 0.3), 'mint'); readout('video comes from', 'next door', { color: 'mint', k: seg(lt, tH, tH + 0.3) }); } });

  // ── S07 the catch: not on the box → the long trip ──────────────────────
  add({ id: 'S07', at: cut(6), note: 'a show that is not on the box: coral orb goes the long way; TV buffers', chapter: { n: 3, title: 'The catch', sub: 'the box only has what it was given' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.2, 3.4, k), lerp(1.8, 3.4, k), lerp(2.6, 4.2, k)], l: [lerp(0.45, 0.2, k), lerp(0.7, 1.4, k), lerp(-0.2, -5.0, k)], fov: lerp(42, 48, k) }; },
    update(lt) { setOC(1); fill(9); const tC = W('copied', 6), tP = W('predict', 6); LONG.show(0, 1); fly(ORBS[0], LONG, seg(lt, tC, tP + 1.2), 1, 0, 'coral'); drawTV({ mode: 'buffer', t: lt }); },
    overlay(lt) {
      const tC = W('copied', 6), tP = W('predict', 6);
      stamp('NOT ON THE BOX', 540, 1120, { color: 'coral', k: seg(lt, tC - 0.1, tC + 0.4), size: 46 });
      callout('so it must predict', 540, 1170, null, null, { k: seg(lt, tP - 0.2, tP + 0.3), color: 'amber' });
    } });

  // ── S08 predict well: almost everything is local ───────────────────────
  add({ id: 'S08', at: cut(7), note: 'many short mint hops from the box to homes', chapter: { n: 3, title: 'The catch', sub: 'the box only has what it was given' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-2.6, -1.8, k), lerp(3.0, 2.6, k), lerp(5.4, 5.0, k)], l: [0.3, 0.4, lerp(0.6, 1.2, k)], fov: 46 }; },
    update(lt) { setOC(1); fill(9); many(lt, 0.1, 0.18, 'mint'); drawTV({ mode: 'play', t: lt }); },
    overlay(lt) { const tE = W('everything', 7); stamp('ALMOST ALL LOCAL', 540, 520, { color: 'mint', k: seg(lt, tE - 0.05, tE + 0.4), size: 50 }); } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing: the city plays, the box glows next door', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.2, 2.4, k), lerp(4.8, 4.4, k), lerp(8.4, 8.0, k)], l: [lerp(0.2, 0.6, k), lerp(0.5, 0.4, k), lerp(-0.6, 2.0, k)], fov: lerp(48, 44, k) }; },
    update(lt) { setOC(1); fill(9); many(lt, 0.0, 0.22, 'mint'); drawTV({ mode: 'play', t: lt }); },
    overlay(lt) { const tD = W('door', 8); label('NEXT DOOR', OCP.clone().add(V3(0, 0.6, 0)), -120, -120, seg(lt, tD - 0.6, tD - 0.2), 'violet'); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(0) + W('buffer', 0), 'thud', { db: -6 }); cue(cut(1) + W('world', 1), 'thud', { db: -8 }); cue(cut(2) + W('open', 2), 'slide', { db: -6, dur: 0.8 });
  cue(cut(3) + W('free', 3), 'pop', { db: -4 }); cue(cut(5) + W('hop', 5), 'pop', { db: -6 }); cue(cut(6) + W('copied', 6), 'thud', { db: -6 }); cue(cut(7) + W('everything', 7), 'sparkle', { db: -8 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
