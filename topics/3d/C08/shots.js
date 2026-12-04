// 502 vs 504 (Blueprint 3D). One world in a line from front to back: your browser (a laptop, front), the gateway
// (violet glass arch: proxy / load balancer / CDN, middle), the app server upstream (back).
// Mint = request, coral = 502 broken answer, amber = 504 waiting / timeout.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, rnd, hexA } from './core/lib.js';
import { L, Wd, T } from './core/timing.js';
import * as K from './core/kit.js';
import { callout, readout, stamp, terminal } from './core/hud.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildShots(E, cam) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.12);
  const scr = (p) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * 1080, (1 - v.y) / 2 * 1920]; };
  const label = (text, p, dx, dy, k, color = 'white') => { const [x, y] = scr(p); callout(text, x + dx, y + dy, x, y, { k, color }); };
  const W = (w, i) => { try { return Wd(w, i) - cut(i); } catch { const t = T.lines[i].text.toLowerCase(), k = Math.max(0, t.indexOf(w)) / t.length; return lerp(T.lines[i].start, T.lines[i].end, k) - cut(i); } };

  // ── the world ──────────────────────────────────────────────────────────
  const scene = K.world(E, { fog: [9, 26] }).scene;
  const YOU = V3(0, 0, 2.4), GW = V3(0, 0, 0), APP = V3(0, 0, -2.6);
  // laptop: base + screen
  const lapB = K.slab({ w: 0.95, h: 0.05, d: 0.62, r: 0.03, color: '#151A24', edge: 'mint', edgeK: 0.6 }); lapB.position.set(YOU.x, 0.5, YOU.z); scene.add(lapB);
  const lapS = K.slab({ w: 0.95, h: 0.6, d: 0.04, r: 0.03, color: '#0E1219' }); lapS.position.set(YOU.x, 0.82, YOU.z - 0.3); lapS.rotation.x = -0.18; scene.add(lapS);
  const scrT = K.canvasTex(640, 400), scrM = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.54), new THREE.MeshBasicMaterial({ map: scrT.tex, color: '#C4CCD8', toneMapped: false })); scrM.position.z = 0.025; lapS.add(scrM);
  const desk = K.slab({ w: 1.4, h: 0.5, d: 0.9, r: 0.04, color: '#121722' }); desk.position.set(YOU.x, 0.25, YOU.z); scene.add(desk);
  // gateway: two pillars + a glass arch
  const gw = K.glassBox({ s: 1, accent: 'violet' }); gw.group.scale.set(1.5, 1.1, 0.35); gw.group.position.set(GW.x, 0.75, GW.z); scene.add(gw.group);
  const gBase = K.slab({ w: 2.0, h: 0.08, d: 0.8, r: 0.05, edge: 'violet', edgeK: 0.9 }); gBase.position.set(GW.x, 0.04, GW.z); scene.add(gBase);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, 10, 64), new THREE.MeshBasicMaterial({ color: C.violet, toneMapped: false })); ring.position.set(GW.x, 0.8, GW.z + 0.2); scene.add(ring);
  // app server upstream
  const app = K.server({ units: 9, w: 1.1, d: 0.85, uh: 0.22, accent: 'cyan' }); app.group.position.copy(APP); scene.add(app.group);
  // tracks
  const P1 = K.path([[0, 0.95, 2.05], [0, 1.25, 1.1], [0, 0.8, 0.0]], { color: 'mint', k: 0.12, r: 0.008 }); scene.add(P1.group);
  const P2 = K.path([[0, 0.8, 0.0], [0, 1.35, -1.3], [0, 1.1, -2.2]], { color: 'cyan', k: 0.12, r: 0.008 }); scene.add(P2.group);
  const ORB = K.orb({ color: 'mint', r: 0.06 }); scene.add(ORB);
  const FRAG = Array.from({ length: 6 }, () => { const b = K.block({ s: 0.06, color: 'coral', k: 1.0 }); scene.add(b); return b; });

  function drawScreen(mode = 'load', t = 0) { // load | 502 | 504 | ok
    const c = scrT.ctx, w = scrT.w, h = scrT.h; c.fillStyle = '#0B0F17'; c.fillRect(0, 0, w, h); c.fillStyle = '#151B25'; c.fillRect(0, 0, w, 50);
    ['#FF5C6C', '#FFB547', '#5EF2B0'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(28 + i * 24, 25, 7, 0, 7); c.fill(); });
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (mode === 'load') { c.strokeStyle = '#2A3245'; c.lineWidth = 12; c.beginPath(); c.arc(w / 2, h / 2 + 25, 46, 0, 7); c.stroke(); c.strokeStyle = C.mint; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, h / 2 + 25, 46, t * 6, t * 6 + 1.7); c.stroke(); }
    else { const col = mode === '502' ? C.coral : mode === '504' ? C.amber : C.mint; c.fillStyle = col; c.font = '900 120px Inter'; c.fillText(mode === 'ok' ? '200' : mode, w / 2, h / 2 + 5); c.font = '700 34px Mono, monospace'; c.fillStyle = C.white; c.fillText(mode === '502' ? 'Bad Gateway' : mode === '504' ? 'Gateway Timeout' : 'OK', w / 2, h / 2 + 95); }
    scrT.update();
  }

  // ── per-frame state ────────────────────────────────────────────────────
  const appLeds = (c) => app.leds.forEach((l) => l.material.emissive && l.material.emissive.set(C[c]));
  const world = {
    scene,
    reset(t) { ORB.visible = false; FRAG.forEach((b) => (b.visible = false)); P1.show(0, 1); P2.show(0, 1); P1.color('mint'); P2.color('cyan'); appLeds('cyan'); drawScreen('load', t); ring.material.color.set(C.violet); ring.rotation.z = 0; },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const orbOn = (p, u, color, back = false) => { if (u <= 0 || u >= 1) return; ORB.visible = true; K.setOrbColor(ORB, color); ORB.position.copy(p.at(back ? 1 - eio(u) : eio(u))); };
  const timer = (lt, t0, dur) => { const u = clamp((lt - t0) / dur); ring.material.color.set(u >= 1 ? C.coral : C.amber); ring.scale.setScalar(1 + 0.05 * Math.sin(lt * 10) * (u < 1 ? 1 : 0)); return u; };
  // a broken answer: fragments tumbling back from the server to the gateway
  const broken = (lt, t0) => FRAG.forEach((b, i) => { const u = seg(lt, t0 + i * 0.07, t0 + 1.1 + i * 0.07); if (u <= 0 || u >= 1) return; b.visible = true; const p = P2.at(1 - eio(u)); b.position.copy(p).add(V3((rnd(i) - 0.5) * 0.3, (rnd(i + 9) - 0.5) * 0.25, 0)); b.rotation.set(u * 6 + i, u * 4, i); });

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: the whole chain from behind your laptop; 502 / 504 titles', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.8, 1.2, k), lerp(3.0, 3.5, k), lerp(5.0, 5.6, k)], l: [0, lerp(0.7, 0.6, k), lerp(-0.8, -1.2, k)], fov: 46 }; },
    update(lt) { const t5 = W('504', 0) > 0.5 ? W('504', 0) : 2.0; drawScreen(lt < 1.6 ? '502' : '504', lt); },
    overlay(lt, d) {
      const a = (1 - seg(lt, d - 0.3, d)), k1 = eob(seg(lt, 0.05, 0.4)), k2 = eob(seg(lt, 1.4, 1.75));
      ctx.save(); ctx.textAlign = 'center'; ctx.font = '900 150px Inter'; ctx.letterSpacing = '-3px';
      ctx.globalAlpha = a * clamp(k1); ctx.fillStyle = C.coral; ctx.shadowColor = hexA(C.coral, 0.5); ctx.shadowBlur = 30; ctx.fillText('502', 310, 320);
      ctx.globalAlpha = a * clamp(k2); ctx.fillStyle = C.amber; ctx.shadowColor = hexA(C.amber, 0.5); ctx.fillText('504', 770, 320);
      ctx.shadowBlur = 0; ctx.globalAlpha = a * clamp(k2); ctx.font = '700 64px Inter'; ctx.fillStyle = C.white; ctx.fillText('vs', 540, 300);
      ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillText('WHAT’S DIFFERENT?', 540, 390); ctx.restore();
    } });

  // ── S02 a middleman first ──────────────────────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'request leaves the laptop and reaches the violet gateway first', chapter: { n: 1, title: 'The middleman', sub: 'between you and the app' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.6, 2.4, k), lerp(1.8, 2.0, k), lerp(3.0, 2.2, k)], l: [0, 0.8, lerp(1.2, 0.2, k)], fov: 46 }; },
    update(lt) { const tM = W('middleman', 1); orbOn(P1, seg(lt, tM - 1.2, tM + 0.2), 'mint'); if (lt > tM + 0.2) { ORB.visible = true; K.setOrbColor(ORB, 'mint'); ORB.position.set(0, 0.8, 0); } },
    overlay(lt) { const tL = W('load', 1); label('proxy · load balancer · CDN', V3(0, 1.35, 0), -120, -160, seg(lt, tL - 0.4, tL), 'violet'); } });

  // ── S03 the gateway forwards upstream ──────────────────────────────────
  add({ id: 'S03', at: cut(2), note: 'orb continues gateway → app server; labels GATEWAY and UPSTREAM', chapter: { n: 1, title: 'The middleman', sub: 'between you and the app' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-2.6, -2.8, k), lerp(2.2, 2.6, k), lerp(1.6, 0.6, k)], l: [0, 0.9, lerp(-0.4, -1.4, k)], fov: 46 }; },
    update(lt) { const tF = W('forwards', 2); orbOn(P2, seg(lt, tF - 0.2, tF + 1.4), 'mint'); },
    overlay(lt) { const tG = W('gateway', 2), tU = W('upstream', 2); label('GATEWAY', V3(0, 1.35, 0), 140, -140, seg(lt, tG - 0.1, tG + 0.3), 'violet'); label('UPSTREAM', V3(0, 2.15, -2.6), 140, -100, seg(lt, tU - 0.1, tU + 0.3), 'cyan'); } });

  // ── S04 502: an invalid answer ─────────────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'the server answers, but the answer comes back as coral fragments; laptop shows 502', chapter: { n: 2, title: '502 Bad Gateway', sub: 'a bad answer' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.3, k), lerp(2.6, 2.4, k), lerp(0.6, 0.2, k)], l: [0, 0.9, lerp(-1.8, -1.4, k)], fov: 46 }; },
    update(lt) { const tA = W('answer', 3), tI = W('invalid', 3); orbOn(P2, seg(lt, 0, tA - 0.3), 'mint'); broken(lt, tA - 0.2); if (lt > tI) { P2.color('coral'); ring.material.color.set(C.coral); } drawScreen(lt > tI + 0.4 ? '502' : 'load', lt); },
    overlay(lt) { const tI = W('invalid', 3); stamp('INVALID ANSWER', 540, 520, { color: 'coral', k: seg(lt, tI - 0.1, tI + 0.3), size: 54 }); } });

  // ── S05 cut off halfway / not HTTP ─────────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'terminal shows a cut-off reply and a non-HTTP reply; server LEDs coral', chapter: { n: 2, title: '502 Bad Gateway', sub: 'a bad answer' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-1.9, -1.6, k), lerp(2.0, 1.8, k), lerp(0.4, 0.0, k)], l: [0, 1.0, -2.4], fov: 44 }; },
    update(lt) { appLeds('coral'); P2.color('coral'); broken(lt, 0.2); broken(lt, 2.6); },
    overlay(lt) { const tH = W('halfway', 4), tP = W('http', 4);
      terminal([['HTTP/1.1 200 OK', 'mint'], ['Content-Length: 5120', 'white'], ['{"items":[{"id":1,"na▌', 'coral']], 130, 360, 820, { k: seg(lt, tH - 1.0, tH - 0.6), typed: (lt - tH + 0.9) * 40 });
      label('connection closed mid-reply', V3(0, 1.1, -2.2), 60, 200, seg(lt, tH - 0.1, tH + 0.3), 'coral'); label('not HTTP at all', V3(0, 0.6, -2.2), -60, 300, seg(lt, tP - 0.2, tP + 0.2), 'coral'); } });

  // ── S06 504: no answer in time ─────────────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'request goes up; server amber/slow; gateway timer ring runs out; laptop shows 504', chapter: { n: 3, title: '504 Gateway Timeout', sub: 'no answer in time' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.7, k), lerp(1.7, 1.9, k), lerp(2.6, 3.0, k)], l: [0, 0.45, lerp(-0.8, -0.4, k)], fov: 46 }; },
    update(lt) { appLeds('amber'); const tW = W('waited', 5), tT = W('time', 5); orbOn(P2, seg(lt, 0, 1.0), 'mint'); const u = timer(lt, tW - 0.6, tT - tW + 0.6); ring.rotation.z = -u * Math.PI * 2; drawScreen(lt > tT + 0.2 ? '504' : 'load', lt); },
    overlay(lt) { const tW = W('waited', 5), tT = W('time', 5), u = clamp((lt - tW + 0.6) / (tT - tW + 0.6)); readout('gateway waiting', `${Math.round(u * 30)} s`, { x: 600, unit: '/ 30 s (example)', color: u >= 1 ? 'coral' : 'amber', k: seg(lt, tW - 0.8, tW - 0.4) }); stamp('NO ANSWER', 540, 520, { color: 'amber', k: seg(lt, tT - 0.1, tT + 0.3), size: 58 }); } });

  // ── S07 the catch: the problem is behind the gateway ───────────────────
  add({ id: 'S07', at: cut(6), note: 'camera pushes through the gateway to the server; arrow label: usually here', chapter: { n: 4, title: 'The catch', sub: 'look behind the gateway' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, 0.5, k), lerp(1.3, 1.5, k), lerp(1.6, -0.6, k)], l: [0, lerp(0.9, 1.1, k), -2.6], fov: lerp(46, 40, k) }; },
    update(lt) { appLeds(lt % 1 < 0.5 ? 'coral' : 'amber'); },
    overlay(lt) { const tR = W('reports', 6), tB = W('behind', 6); label('the middleman REPORTS it', V3(0, 1.35, 0), 120, -60, seg(lt, tR - 0.1, tR + 0.3) * (1 - seg(lt, tB - 0.8, tB - 0.5)), 'violet'); label('the problem: usually HERE', V3(0, 2.1, -2.6), 0, -140, seg(lt, tB - 0.1, tB + 0.3), 'coral'); } });

  // ── S08 what to check ──────────────────────────────────────────────────
  add({ id: 'S08', at: cut(7), note: 'side view of the chain; checklist terminal', chapter: { n: 4, title: 'The catch', sub: 'look behind the gateway' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.6, 3.8, k), lerp(2.4, 2.6, k), lerp(-0.4, 0.2, k)], l: [0, 0.8, lerp(-0.6, -0.2, k)], fov: 46 }; },
    update(lt) { const tS = W('slow', 7); appLeds(lt < tS - 1 ? 'coral' : 'amber'); },
    overlay(lt) { const tA = W('sent', 7), tS = W('slow', 7);
      terminal([['502 → what did the app send back?', 'coral'], ['504 → what made it slow?', 'amber']], 110, 360, 860, { k: seg(lt, 0.1, 0.5), typed: lt < tA - 0.6 ? 0 : lt < tS - 0.8 ? 33 : 999 }); } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing; two labels at the server', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.2, 0.8, k), lerp(3.5, 3.0, k), lerp(5.6, 5.0, k)], l: [0, lerp(0.6, 0.7, k), lerp(-1.2, -0.8, k)], fov: 46 }; },
    update(lt) { const tN = W('no', 8); drawScreen(lt < tN ? '502' : '504', lt); appLeds('cyan'); },
    overlay(lt) { const tB = W('bad', 8), tN = W('no', 8); label('502 · bad answer', V3(0.4, 1.6, -2.6), 120, -120, seg(lt, tB - 0.1, tB + 0.3), 'coral'); label('504 · no answer', V3(-0.4, 1.4, -2.6), -160, -60, seg(lt, tN - 0.1, tN + 0.3), 'amber'); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(0) + 0.1, 'thud', { db: -6 }); cue(cut(0) + 1.45, 'thud', { db: -6 }); cue(cut(3) + W('invalid', 3), 'thud', { db: -6 }); cue(cut(5) + W('time', 5), 'thud', { db: -6 }); cue(cut(6) + W('behind', 6), 'pop', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 4 };
}
