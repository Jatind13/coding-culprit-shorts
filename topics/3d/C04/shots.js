// WHAT 429 TOO MANY REQUESTS MEANS (Blueprint 3D). One world: your app (a monitor, front-left), the rate limiter
// (a violet glass gate with a stack of call tokens beside it, middle), the API server (back). Mint = allowed call,
// coral = bounced call, amber = the counter tokens.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, hexA } from './core/lib.js';
import { L, Wd, T } from './core/timing.js';
import * as K from './core/kit.js';
import { callout, readout, stamp, bigNum, terminal } from './core/hud.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildShots(E, cam) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.12);
  const scr = (p) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * 1080, (1 - v.y) / 2 * 1920]; };
  const label = (text, p, dx, dy, k, color = 'white') => { const [x, y] = scr(p); callout(text, x + dx, y + dy, x, y, { k, color }); };
  const W = (w, i) => { try { return Wd(w, i) - cut(i); } catch { const t = T.lines[i].text.toLowerCase(), k = Math.max(0, t.indexOf(w)) / t.length; return lerp(T.lines[i].start, T.lines[i].end, k) - cut(i); } };

  // ── the world ──────────────────────────────────────────────────────────
  const scene = K.world(E, { fog: [9, 26] }).scene;
  // your app: a monitor with a live log
  const APP = V3(-1.5, 0, 1.9);
  const stand = K.slab({ w: 1.5, h: 0.06, d: 0.7, r: 0.04, edge: 'mint', edgeK: 0.7 }); stand.position.set(APP.x, 0.03, APP.z); scene.add(stand);
  const mon = K.slab({ w: 1.36, h: 0.86, d: 0.06, r: 0.03, color: '#0E1219' }); mon.position.set(APP.x, 0.75, APP.z); mon.rotation.y = 0.45; scene.add(mon);
  const log = K.canvasTex(640, 400), logm = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.78), new THREE.MeshBasicMaterial({ map: log.tex, color: '#C4CCD8', toneMapped: false }));
  logm.position.set(0, 0, 0.035); mon.add(logm);
  // the rate limiter: a glass gate on a base
  const GATE = V3(0.1, 0.75, 0.1), gate = K.glassBox({ s: 0.9, accent: 'violet' }); gate.group.position.copy(GATE); scene.add(gate.group);
  const gBase = K.slab({ w: 2.2, h: 0.08, d: 1.2, r: 0.07, edge: 'violet', edgeK: 0.8 }); gBase.position.set(0.5, 0.04, 0.1); scene.add(gBase);
  const TOK = Array.from({ length: 10 }, (_, i) => { const b = K.block({ s: 0.15, color: 'amber', k: 0.9 }); b.position.set(0.95, 0.16 + i * 0.17, 0.1); scene.add(b); return b; });
  // the API server
  const SRV = K.server({ units: 9, w: 1.1, d: 0.85, uh: 0.22, accent: 'cyan' }); SRV.group.position.set(0.6, 0, -2.6); scene.add(SRV.group);
  // tracks
  const TO = K.path([[-1.25, 0.9, 1.75], [-0.6, 1.0, 0.9], [GATE.x, GATE.y, GATE.z]], { color: 'mint', k: 0.14, r: 0.008 }); scene.add(TO.group);
  const ON = K.path([[GATE.x, GATE.y, GATE.z], [0.35, 1.0, -1.2], [0.6, 1.15, -2.2]], { color: 'mint', k: 0.14, r: 0.008 }); scene.add(ON.group);
  const ORBS = Array.from({ length: 14 }, () => { const o = K.orb({ color: 'mint', r: 0.055 }); scene.add(o); return o; });

  // log lines on the monitor: each entry [text, color]
  function drawLog(lines, t = 0) {
    const c = log.ctx, w = log.w, h = log.h; c.fillStyle = '#0B0F17'; c.fillRect(0, 0, w, h);
    c.font = '700 34px Mono, monospace'; c.textBaseline = 'top';
    lines.slice(-8).forEach(([s, col], i) => { c.fillStyle = C[col] || col; c.fillText(s, 26, 22 + i * 46); });
    if (Math.floor(t * 2) % 2) { c.fillStyle = C.mint; c.fillRect(26, 22 + Math.min(8, lines.length) * 46, 18, 34); }
    log.update();
  }
  const okLog = (n) => Array.from({ length: n }, (_, i) => [`GET /repos  200 OK`, 'mint']);
  const badLog = (n) => Array.from({ length: n }, () => [`GET /repos  429`, 'coral']);

  // ── per-frame state ────────────────────────────────────────────────────
  const setTok = (n) => TOK.forEach((b, i) => { const on = i < n; b.material.emissive.set(on ? C.amber : C.line); b.material.emissiveIntensity = on ? 0.9 : 0.35; b.scale.setScalar(on ? 1 : 0.75); });
  const gateColor = (c) => { gate.mat.color.set(C[c]); gate.edges.material.color.set(C[c]); };
  const world = {
    scene,
    reset(t) { ORBS.forEach((o) => (o.visible = false)); TO.show(0, 1); ON.show(0, 1); setTok(10); gateColor('violet'); drawLog(okLog(6), t); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  // one call: client → gate (u 0..0.5), then either on to the server (ok) or back to the client (bounced)
  const call = (o, u, ok) => {
    if (u <= 0 || u >= 1) return; o.visible = true;
    if (u < 0.5) { K.setOrbColor(o, 'mint'); o.position.copy(TO.at(eio(u * 2))); return; }
    const v = (u - 0.5) * 2;
    if (ok) { K.setOrbColor(o, 'mint'); o.position.copy(ON.at(eio(v))); }
    else { K.setOrbColor(o, 'coral'); o.position.copy(TO.at(1 - eo(v))).add(V3(0, Math.sin(v * Math.PI) * 0.35, 0)); }
  };
  const stream = (lt, from, every, ok, n = 10, dur = 1.1) => { for (let i = 0; i < n; i++) { const st = from + i * every; call(ORBS[i % ORBS.length], seg(lt, st, st + dur), typeof ok === 'function' ? ok(i) : ok); } };

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: calls flow fine, then everything bounces coral; 429 title', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.2, 0.6, k), lerp(3.0, 3.4, k), lerp(6.6, 7.2, k)], l: [lerp(-0.7, -0.2, k), 0.6, lerp(0.6, 0.0, k)], fov: lerp(42, 46, k) }; },
    update(lt) { const tB = W('four', 0); stream(lt, 0.1, 0.32, (i) => 0.1 + i * 0.32 < tB - 0.9, 14); setTok(lt < tB ? Math.round(lerp(10, 0, clamp((lt - 0.2) / (tB - 0.2)))) : 0); if (lt > tB - 0.3) gateColor('coral');
      drawLog(lt < tB ? okLog(2 + Math.floor(lt * 2)) : [...okLog(3), ...badLog(1 + Math.floor((lt - tB) * 4))], lt); },
    overlay(lt, d) {
      const tB = W('four', 0), a = eo(seg(lt, tB - 0.1, tB + 0.25)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.textAlign = 'center';
      ctx.globalAlpha = eo(seg(lt, 0, 0.3)) * (1 - a); ctx.font = '900 92px Inter'; ctx.fillStyle = C.white; ctx.fillText('ALL GOOD…', 540, 300);
      ctx.globalAlpha = a; ctx.font = '900 190px Inter'; ctx.shadowColor = hexA(C.coral, 0.6); ctx.shadowBlur = 40; ctx.fillStyle = C.coral; ctx.fillText('429', 540, 350);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.white; ctx.fillText('WHAT DID YOU DO?', 540, 410); ctx.restore();
    } });

  // ── S02 nothing broke: too many requests ───────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'server is healthy (mint label); gate holds the calls back; SLOW DOWN', chapter: { n: 1, title: 'Rate limit', sub: 'the server’s speed limit' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.8, 3.4, k), lerp(2.8, 2.5, k), lerp(4.0, 4.4, k)], l: [0.2, 0.8, lerp(-1.2, -0.4, k)], fov: 44 }; },
    update(lt) { setTok(0); gateColor('coral'); stream(lt, 0.0, 0.3, false, 12); drawLog([...okLog(2), ...badLog(6)], lt); },
    overlay(lt) {
      const tB = W('broke', 1), tS = W('slow', 1);
      label('SERVER IS FINE', V3(0.6, 2.15, -2.6), -200, -90, seg(lt, tB - 0.2, tB + 0.2), 'mint');
      stamp('SLOW DOWN', 540, 1110, { color: 'coral', k: seg(lt, tS - 0.1, tS + 0.3), size: 58 });
    } });

  // ── S03 counted in a window: 5,000 an hour ─────────────────────────────
  add({ id: 'S03', at: cut(2), note: 'token stack refills; each call takes one; 5,000/hour (GitHub)', chapter: { n: 1, title: 'Rate limit', sub: 'the server’s speed limit' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.4, 3.6, k), lerp(2.3, 2.6, k), lerp(3.4, 2.9, k)], l: [0.5, 0.9, 0.0], fov: 44 }; },
    update(lt) { const tC = W('counts', 2); const used = Math.floor(clamp((lt - tC) / 4.5) * 6); setTok(10 - used); stream(lt, tC - 0.5, 0.75, true, 7); drawLog(okLog(4 + used), lt); },
    overlay(lt) {
      const tC = W('counts', 2), tT = W('thousand', 2);
      label('CALLS LEFT', V3(0.95, 1.78, 0.1), 120, -120, seg(lt, tC - 0.1, tC + 0.3), 'amber');
      bigNum('5,000', 330, 1120, { size: 120, color: 'amber', k: seg(lt, tT - 0.2, tT + 0.3), sub: 'CALLS / HOUR · GITHUB' });
    } });

  // ── S04 every reply: remaining + reset ─────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'replies come back carrying the headers (terminal)', chapter: { n: 2, title: 'Out of calls', sub: 'what the server tells you' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.2, 0.6, k), lerp(2.2, 2.0, k), lerp(4.4, 4.0, k)], l: [lerp(-0.4, -0.8, k), 0.8, 0.8], fov: 44 }; },
    update(lt) { setTok(4); stream(lt, 0.1, 0.9, true, 5); drawLog(okLog(8), lt); },
    overlay(lt) {
      const tL = W('left', 3), tR = W('resets', 3);
      terminal([['HTTP/1.1 200 OK', 'mint'], ['x-ratelimit-remaining: 4', 'amber'], ['x-ratelimit-reset: 1765000800', 'cyan']], 130, 360, 820, { k: seg(lt, 0.1, 0.5), typed: lt < tL ? 16 + (lt - 0.4) * 20 : lt < tR ? 42 + (lt - tL) * 30 : 999 });
      label('example numbers', V3(0.95, 1.4, 0.1), 140, 80, seg(lt, 0.6, 1.0), 'white');
    } });

  // ── S05 hit zero: bounced ──────────────────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'last tokens drain; gate turns coral; calls bounce back to the app', chapter: { n: 2, title: 'Out of calls', sub: 'what the server tells you' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-2.6, -3.0, k), lerp(2.3, 2.6, k), lerp(4.0, 4.4, k)], l: [lerp(0.0, -0.3, k), 0.8, lerp(0.2, 0.6, k)], fov: 44 }; },
    update(lt) { const tZ = W('zero', 4); setTok(Math.max(0, 4 - Math.floor(clamp(lt / tZ) * 4.2))); if (lt > tZ) gateColor('coral'); stream(lt, 0.0, 0.38, (i) => i * 0.38 < tZ - 0.55, 11); drawLog(lt < tZ ? okLog(8) : [...okLog(4), ...badLog(Math.floor((lt - tZ) * 3) + 1)], lt); },
    overlay(lt) { const tZ = W('zero', 4), tB = W('bounced', 4); readout('calls left', lt < tZ ? String(Math.max(0, 4 - Math.floor(clamp(lt / tZ) * 4.2))) : '0', { color: lt < tZ ? 'amber' : 'coral', k: seg(lt, 0, 0.3) }); stamp('429', 540, 560, { color: 'coral', k: seg(lt, tB - 0.1, tB + 0.3), size: 110 }); } });

  // ── S06 Retry-After ────────────────────────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'the 429 reply carries Retry-After: 30; a countdown ring above the gate', chapter: { n: 2, title: 'Out of calls', sub: 'what the server tells you' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.0, k), lerp(2.2, 2.0, k), lerp(4.2, 3.8, k)], l: [lerp(-0.2, -0.4, k), 0.9, 0.6], fov: 44 }; },
    update(lt) { setTok(0); gateColor('coral'); stream(lt, 0.0, 1.6, false, 3, 1.4); drawLog([...okLog(2), ...badLog(6)], lt); },
    overlay(lt) {
      const tW = W('wait', 5), tR = W('retry', 5);
      terminal([['HTTP/1.1 429 Too Many Requests', 'coral'], ['Retry-After: 30', 'amber']], 130, 360, 820, { k: seg(lt, tW - 0.6, tW - 0.2), typed: lt < tR ? 32 : 32 + (lt - tR) * 30 });
      const [x, y] = scr(V3(GATE.x, 1.55, GATE.z)), k = seg(lt, tR + 0.1, tR + 0.5), left = Math.max(0, 30 - Math.floor((lt - tR) * 6));
      if (k > 0) { ctx.save(); ctx.globalAlpha = k; ctx.lineWidth = 10; ctx.strokeStyle = '#2A3245'; ctx.beginPath(); ctx.arc(x, y - 70, 62, 0, 7); ctx.stroke(); ctx.strokeStyle = C.amber; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y - 70, 62, -Math.PI / 2, -Math.PI / 2 + (left / 30) * Math.PI * 2); ctx.stroke(); ctx.font = '800 46px Inter'; ctx.fillStyle = C.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(left), x, y - 70); ctx.restore(); }
    } });

  // ── S07 the catch: instant retries in a loop ───────────────────────────
  add({ id: 'S07', at: cut(6), note: 'a burst of coral retries hammering the gate; STILL BLOCKED', chapter: { n: 3, title: 'The catch', sub: 'retrying makes it worse' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d), sh = Math.sin(lt * 40) * 0.015 * seg(lt, 1.5, 2) * (1 - seg(lt, 4.5, 5)); return { p: [lerp(-1.0, -1.6, k) + sh, lerp(2.4, 2.2, k), lerp(4.6, 4.2, k)], l: [lerp(-0.4, -0.6, k), 0.8, 0.7], fov: lerp(46, 42, k) }; },
    update(lt) { setTok(0); gateColor('coral'); const tI = W('instantly', 6); stream(lt, tI - 0.2, 0.12, false, 14, 0.8); drawLog(badLog(8), lt); },
    overlay(lt) { const tI = W('instantly', 6), tB = W('blocked', 6); readout('retries', String(Math.max(0, Math.floor((lt - tI + 0.2) / 0.12))), { color: 'coral', k: seg(lt, tI - 0.2, tI + 0.1) }); stamp('STILL BLOCKED', 540, 560, { color: 'coral', k: seg(lt, tB - 0.1, tB + 0.3), size: 56 }); } });

  // ── S08 wait; double the wait ──────────────────────────────────────────
  add({ id: 'S08', at: cut(7), note: 'backoff timeline 1s 2s 4s 8s; calls spaced out; tokens refill and the last goes through', chapter: { n: 3, title: 'The catch', sub: 'retrying makes it worse' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.6, 3.0, k), lerp(2.6, 2.8, k), lerp(3.6, 4.0, k)], l: [0.0, 0.8, lerp(0.2, -0.6, k)], fov: 46 }; },
    update(lt, d) { const tD = W('double', 7), tF = W('failure', 7), ok = lt > tF + 0.2; setTok(ok ? 10 : 0); gateColor(ok ? 'violet' : 'coral');
      [0, 1, 2, 4].forEach((s, i) => call(ORBS[i], seg(lt, tD - 0.4 + s * 0.55, tD + 0.7 + s * 0.55), i === 3)); if (ok) stream(lt, tF + 0.5, 0.35, true, 4); drawLog(ok ? [...badLog(3), ...okLog(5)] : badLog(8), lt); },
    overlay(lt) {
      const tW = W('gives', 7), tD = W('double', 7), y = 520, xs = [170, 300, 470, 790], tx = ['1 s', '2 s', '4 s', '8 s'];
      callout('wait the time it gives', 540, 470, null, null, { k: seg(lt, tW - 0.3, tW + 0.1) * (1 - seg(lt, tD - 0.5, tD - 0.2)), color: 'amber' });
      const k = seg(lt, tD - 0.3, tD + 0.1); if (k <= 0) return;
      ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = '#2A3245'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(120, y); ctx.lineTo(960, y); ctx.stroke();
      xs.forEach((x, i) => { const on = seg(lt, tD - 0.4 + [0, 1, 2, 4][i] * 0.55, tD - 0.2 + [0, 1, 2, 4][i] * 0.55); ctx.globalAlpha = k * (0.3 + 0.7 * on); ctx.fillStyle = i === 3 ? C.mint : C.amber; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill(); ctx.font = '700 30px Mono, monospace'; ctx.textAlign = 'center'; ctx.fillText(tx[i], x, y - 34); });
      ctx.globalAlpha = k; ctx.font = '700 24px Mono, monospace'; ctx.fillStyle = C.white; ctx.textAlign = 'left'; ctx.fillText('WAIT BEFORE EACH RETRY', 120, y + 52); ctx.restore();
    } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing; calls flow mint at a calm pace', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, -0.2, k), lerp(3.4, 3.0, k), lerp(7.2, 6.6, k)], l: [lerp(-0.2, -0.7, k), 0.6, lerp(0.0, 0.6, k)], fov: lerp(46, 42, k) }; },
    update(lt) { setTok(10 - Math.floor(lt / 0.7) % 3); stream(lt, 0.0, 0.7, true, 8); drawLog(okLog(8), lt); },
    overlay(lt) { const tB = W('breathe', 8); stamp('BREATHE', 540, 560, { color: 'mint', k: seg(lt, tB - 0.1, tB + 0.3), size: 64 }); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(0) + W('four', 0), 'thud', { db: -4 }); cue(cut(1) + W('slow', 1), 'thud', { db: -8 }); cue(cut(2) + W('thousand', 2), 'pop', { db: -6 });
  cue(cut(4) + W('bounced', 4), 'thud', { db: -6 }); cue(cut(6) + W('blocked', 6), 'thud', { db: -6 }); cue(cut(7) + W('failure', 7), 'sparkle', { db: -8 }); cue(cut(8) + W('breathe', 8), 'pop', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
