// HOW YOUR PHONE KNOWS TO SHOW THE AIRPORT WI-FI LOGIN (Blueprint 3D). One world stacked front → back: your phone
// (front), the airport's Wi-Fi gateway (violet router with waves, middle) holding its own login page, and the
// phone maker's test page server (cyan, back). Mint = the expected answer, coral = the hijacked answer.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, hexA } from './core/lib.js';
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
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const PH = V3(0.2, 0.7, 1.6), GW = V3(-0.25, 0, 0), TS = V3(-0.1, 0, -2.0);
  const phone = K.phone({ h: 1.05 }); phone.group.position.copy(PH); phone.group.rotation.set(-0.15, 0.15, 0); scene.add(phone.group);
  const pb = K.slab({ w: 1.0, h: 0.05, d: 0.7, r: 0.04, edge: 'mint', edgeK: 0.5 }); pb.position.set(PH.x, 0.025, PH.z); scene.add(pb);
  // router
  const rt = K.slab({ w: 0.9, h: 0.16, d: 0.55, r: 0.05, color: '#151A24', edge: 'violet', edgeK: 1.0 }); rt.position.set(GW.x, 0.28, GW.z); scene.add(rt);
  const rStand = K.slab({ w: 1.3, h: 0.05, d: 0.9, r: 0.04, edge: 'violet', edgeK: 0.5 }); rStand.position.set(GW.x, 0.025, GW.z); scene.add(rStand);
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.2, 10), K.gloss('#1A2030')); legs.position.set(GW.x, 0.1, GW.z); scene.add(legs);
  [-0.3, 0.3].forEach((x) => { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.45, 10), K.gloss('#1A2030')); a.position.set(GW.x + x, 0.56, GW.z - 0.15); a.rotation.z = x * 0.5; scene.add(a); });
  const WAVES = [0, 1, 2].map((i) => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.25 + i * 0.18, 0.008, 8, 48, Math.PI * 0.6), new THREE.MeshBasicMaterial({ color: C.violet, transparent: true, toneMapped: false })); w.position.set(GW.x, 0.5, GW.z); w.rotation.set(0, 0, Math.PI * 0.2); scene.add(w); return w; });
  // the airport's login page panel, standing beside the router
  const LP = V3(0.75, 0, -0.35), lpS = K.slab({ w: 0.85, h: 1.0, d: 0.05, r: 0.03, color: '#0E1219' }); lpS.position.set(LP.x, 0.95, LP.z); lpS.rotation.y = -0.35; scene.add(lpS);
  const lpPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.45, 10), K.gloss('#1A2030')); lpPost.position.set(LP.x, 0.22, LP.z); scene.add(lpPost);
  const lpt = K.canvasTex(512, 600), lpm = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.92), new THREE.MeshBasicMaterial({ map: lpt.tex, color: '#C4CCD8', toneMapped: false })); lpm.position.z = 0.03; lpS.add(lpm);
  const drawLP = () => { const c = lpt.ctx, w = lpt.w, h = lpt.h; c.fillStyle = '#0B0F17'; c.fillRect(0, 0, w, h); c.fillStyle = C.violet; c.fillRect(0, 0, w, 90); c.fillStyle = '#07090E'; c.font = '800 40px Inter'; c.textBaseline = 'middle'; c.fillText('✈ Airport Wi-Fi', 30, 46);
    c.fillStyle = C.white; c.font = '700 34px Inter'; c.fillText('Free Wi-Fi · 2 hours', 30, 160); c.fillStyle = '#151B25'; c.beginPath(); c.roundRect(30, 220, w - 60, 70, 12); c.fill(); c.fillStyle = '#7A8496'; c.font = '600 28px Inter'; c.fillText('Email address', 52, 256);
    c.fillStyle = C.mint; c.beginPath(); c.roundRect(30, 330, w - 60, 80, 14); c.fill(); c.fillStyle = '#07090E'; c.font = '800 32px Inter'; c.textAlign = 'center'; c.fillText('Connect', w / 2, 371); c.textAlign = 'left'; lpt.update(); };
  drawLP();
  // test page server
  const ts = K.server({ units: 8, w: 0.95, d: 0.8, uh: 0.22, accent: 'cyan' }); ts.group.position.copy(TS); scene.add(ts.group);
  const tsb = K.slab({ w: 1.4, h: 0.05, d: 1.1, r: 0.04, edge: 'cyan', edgeK: 0.5 }); tsb.position.set(TS.x, 0.025, TS.z); scene.add(tsb);
  // tracks
  const UP = K.path([[PH.x + 0.1, 1.3, PH.z - 0.1], [-0.1, 1.2, 0.8], [GW.x, 0.5, GW.z]], { color: 'mint', k: 0.08, r: 0.006 }); scene.add(UP.group);
  const ON = K.path([[GW.x, 0.5, GW.z], [0.1, 1.4, -1.0], [TS.x, 1.3, TS.z + 0.3]], { color: 'cyan', k: 0.08, r: 0.006 }); scene.add(ON.group);
  const BACK = K.path([[LP.x - 0.2, 1.1, LP.z + 0.1], [0.5, 1.5, 1.0], [PH.x + 0.15, 1.3, PH.z - 0.05]], { color: 'coral', k: 0.0, r: 0.006 }); BACK.base.visible = false; scene.add(BACK.group);
  const ORB = K.orb({ color: 'mint', r: 0.045, halo: 2.8 }); scene.add(ORB);
  const X = new THREE.Group(); [1, -1].forEach((s) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: C.coral, toneMapped: false })); b.rotation.z = s * Math.PI / 4; X.add(b); }); X.position.copy(ON.at(0.5)); scene.add(X);

  // phone screen
  function drawPhone(mode = 'wifi', t = 0) { // wifi | sheet | noint | loading
    const c = phone.screen.ctx, w = phone.screen.w, h = phone.screen.h; c.fillStyle = '#0D1117'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'left';
    c.fillStyle = C.white; c.font = '800 38px Inter'; c.fillText('Wi-Fi', 40, 90);
    c.fillStyle = '#151B25'; c.beginPath(); c.roundRect(30, 150, w - 60, 110, 18); c.fill(); c.fillStyle = C.white; c.font = '700 32px Inter'; c.fillText('Airport_Free_WiFi', 60, 190);
    c.fillStyle = mode === 'noint' ? C.coral : '#7A8496'; c.font = '600 24px Inter'; c.fillText(mode === 'noint' ? 'Connected, no internet' : mode === 'loading' ? 'Checking…' : 'Connected', 60, 228);
    if (mode === 'sheet') { c.fillStyle = '#151B25'; c.beginPath(); c.roundRect(20, 360, w - 40, h - 380, 26); c.fill(); c.fillStyle = C.violet; c.fillRect(20, 360, w - 40, 70); c.fillStyle = '#07090E'; c.font = '800 30px Inter'; c.fillText('Log in to network', 50, 396);
      c.fillStyle = C.white; c.font = '700 30px Inter'; c.fillText('✈ Airport Wi-Fi', 50, 480); c.fillStyle = C.mint; c.beginPath(); c.roundRect(50, 560, w - 100, 74, 14); c.fill(); c.fillStyle = '#07090E'; c.font = '800 30px Inter'; c.textAlign = 'center'; c.fillText('Connect', w / 2, 598); }
    phone.screen.update();
  }

  // ── per-frame state ────────────────────────────────────────────────────
  const world = {
    scene,
    reset(t) { ORB.visible = false; UP.show(0, 1); ON.show(0, 1); BACK.show(0, 0); X.visible = false; WAVES.forEach((w, i) => { const u = (t * 0.7 + i / 3) % 1; w.material.opacity = 0.9 * (1 - u); w.scale.setScalar(0.7 + u * 0.8); }); drawPhone('wifi', t); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const orbOn = (p, u, col, rev = false) => { if (u <= 0 || u >= 1) return; ORB.visible = true; K.setOrbColor(ORB, col); ORB.position.copy(p.at(rev ? 1 - eio(u) : eio(u))); };
  const STD = (a, b) => ({ p: [lerp(a[0], b[0], 0), 0, 0] });

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: phone joins Wi-Fi; the sign-in sheet slides up by itself', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.5, 0.7, k), lerp(1.5, 2.8, k), lerp(3.6, 4.6, k)], l: [lerp(0.2, 0.1, k), lerp(0.55, 0.45, k), lerp(1.4, 0.0, k)], fov: lerp(42, 48, k) }; },
    update(lt) { const tP = W('pops', 0); drawPhone(lt > tP ? 'sheet' : 'wifi', lt); },
    overlay(lt, d) { const a = eo(seg(lt, 0, 0.3)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 110px Inter'; ctx.letterSpacing = '-3px'; ctx.shadowColor = hexA(C.violet, 0.5); ctx.shadowBlur = 36; ctx.fillStyle = C.white; ctx.fillText('WI-FI LOGIN', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.violet; ctx.fillText('HOW DOES IT POP UP?', 540, 360); ctx.restore(); } });

  // ── S02 a quiet test request ───────────────────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'a mint probe orb leaves the phone through the router towards the test page', chapter: { n: 1, title: 'The test', sub: 'a quiet check on connect' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.7, 0.6, k), lerp(2.6, 3.0, k), lerp(4.2, 4.6, k)], l: [0.0, 0.5, lerp(0.4, -0.4, k)], fov: 48 }; },
    update(lt) { const tT = W('test', 1); drawPhone('loading', lt); orbOn(UP, seg(lt, tT - 1.0, tT), 'mint'); orbOn(ON, seg(lt, tT, tT + 1.0), 'mint'); },
    overlay(lt) { const tT = W('test', 1); label('maker’s test page', V3(TS.x, 1.6, TS.z), 200, 60, seg(lt, tT - 0.1, tT + 0.3), 'cyan'); terminal([['GET http://…/generate_204', 'mint']], 120, 360, 840, { k: seg(lt, 0.3, 0.6), typed: (lt - 0.4) * 30 }); } });

  // ── S03 expected answers ───────────────────────────────────────────────
  add({ id: 'S03', at: cut(2), note: 'what a normal network returns: Android 204 empty / iPhone "Success"', chapter: { n: 1, title: 'The test', sub: 'a quiet check on connect' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.4, k), lerp(2.6, 2.4, k), lerp(0.6, 0.2, k)], l: [TS.x, 1.2, TS.z], fov: 46 }; },
    update(lt) { drawPhone('loading', lt); orbOn(ON, seg(lt, 0.2, 1.4), 'mint', true); },
    overlay(lt) { const tA = W('android', 2), tS = W('success', 2);
      terminal([['Android  →  204 No Content  (empty)', 'mint'], ['iPhone   →  200  "Success"', 'mint']], 90, 360, 900, { k: seg(lt, tA - 0.4, tA), typed: lt < tS - 0.4 ? 36 : 999 });
      stamp('EXPECTED', 540, 1110, { color: 'mint', k: seg(lt, tS + 0.2, tS + 0.5), size: 56 }); } });

  // ── S04 the network grabs it ───────────────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'the probe reaches the router and is blocked from going further (coral X); the router answers with its login page', chapter: { n: 2, title: 'The hijack', sub: 'a wrong answer' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.8, k), lerp(2.0, 2.2, k), lerp(2.6, 2.8, k)], l: [0.4, 0.7, lerp(0.2, 0.0, k)], fov: 46 }; },
    update(lt) { const tG = W('grabs', 3), tL = W('login', 3); drawPhone('loading', lt); orbOn(UP, seg(lt, 0.1, tG), 'mint'); if (lt >= tG) { X.visible = true; X.scale.setScalar(eob(seg(lt, tG, tG + 0.4)) + 0.001); X.rotation.y = 0.4; } BACK.show(0, seg(lt, tL - 0.3, tL + 0.6)); orbOn(BACK, seg(lt, tL - 0.3, tL + 0.8), 'coral'); },
    overlay(lt) { const tG = W('grabs', 3), tL = W('login', 3); label('GRABBED', V3(GW.x, 0.7, GW.z), -200, -120, seg(lt, tG - 0.1, tG + 0.3), 'coral'); label('its own login page', V3(LP.x, 1.5, LP.z), 60, -140, seg(lt, tL - 0.1, tL + 0.3), 'violet'); } });

  // ── S05 wrong answer → open the sign-in sheet ──────────────────────────
  add({ id: 'S05', at: cut(4), note: 'close on the phone: terminal shows 302 instead of 204; the sign-in sheet slides up', chapter: { n: 2, title: 'The hijack', sub: 'a wrong answer' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.5, 0.4, k), lerp(1.2, 1.15, k), lerp(4.0, 3.7, k)], l: [PH.x, 0.62, PH.z], fov: lerp(40, 37, k) }; },
    update(lt) { const tS = W('sign', 4); drawPhone(lt > tS - 0.2 ? 'sheet' : 'loading', lt); },
    overlay(lt) { const tW = W('wrong', 4); terminal([['expected 204 … got 302 → /login', 'coral']], 90, 340, 900, { k: seg(lt, tW - 0.3, tW), typed: (lt - tW + 0.3) * 40 }); stamp('PORTAL!', 540, 1120, { color: 'violet', k: seg(lt, W('portal', 4) - 0.1, W('portal', 4) + 0.3), size: 64 }); } });

  // ── S06 plain HTTP on purpose ──────────────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'two probes side by side: HTTP is redirected; HTTPS hits a lock and a warning', chapter: { n: 2, title: 'The hijack', sub: 'a wrong answer' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, 0.7, k), lerp(2.6, 2.8, k), lerp(4.2, 4.4, k)], l: [0.1, 0.45, 0.2], fov: 48 }; },
    update(lt) { const tH = W('http', 5); drawPhone('sheet', lt); orbOn(UP, seg(lt, 0.2, 1.4), 'mint'); BACK.show(0, 1); orbOn(BACK, seg(lt, 1.5, 2.6), 'coral'); },
    overlay(lt) { const tH = W('https', 5), tWn = W('warning', 5);
      terminal([['http://  → can be redirected ✓', 'mint'], ['https:// → redirect = security warning ✗', 'coral']], 90, 340, 900, { k: seg(lt, 0.2, 0.5), typed: lt < tH - 0.3 ? 31 : 999 }); stamp('⚠ NOT SECURE', 540, 1120, { color: 'amber', k: seg(lt, tWn - 0.1, tWn + 0.3), size: 54 }); } });

  // ── S07 the catch: blocked, not answered ───────────────────────────────
  add({ id: 'S07', at: cut(6), note: 'the probe hits the router and simply dies (no answer back); phone shows Connected, no internet', chapter: { n: 3, title: 'The catch', sub: 'blocked ≠ hijacked' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.7, 0.6, k), lerp(2.3, 2.1, k), lerp(4.2, 3.9, k)], l: [0.1, 0.45, lerp(0.6, 1.0, k)], fov: 46 }; },
    update(lt) { const tB = W('blocked', 6); drawPhone(lt > tB + 0.4 ? 'noint' : 'loading', lt); const u = seg(lt, 0.2, tB); orbOn(UP, u, 'mint'); if (lt > tB && lt < tB + 0.6) { ORB.visible = true; K.setOrbColor(ORB, 'coral'); ORB.position.copy(UP.at(1)); ORB.scale.setScalar(1 - seg(lt, tB, tB + 0.6)); } else ORB.scale.setScalar(1); X.visible = lt > tB; X.position.copy(UP.at(0.92)); },
    overlay(lt) { const tP = W('pop', 6), tN = W('internet', 6); stamp('NO POP-UP', 540, 520, { color: 'coral', k: seg(lt, tP - 0.1, tP + 0.3), size: 58 }); label('connected, no internet', PH.clone().add(V3(0.1, 0.55, 0)), 140, -120, seg(lt, tN - 0.1, tN + 0.3), 'coral'); } });

  // ── S08 stuck? open a plain HTTP page ──────────────────────────────────
  add({ id: 'S08', at: cut(7), note: 'terminal types an http:// address; the coral answer returns the login page; sheet appears', chapter: { n: 3, title: 'The catch', sub: 'blocked ≠ hijacked' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, 0.8, k), lerp(2.5, 2.7, k), lerp(4.2, 4.4, k)], l: [0.1, 0.45, 0.4], fov: 48 }; },
    update(lt) { const tA = W('appears', 7); drawPhone(lt > tA ? 'sheet' : 'noint', lt); orbOn(UP, seg(lt, 0.6, 1.8), 'mint'); BACK.show(0, 1); orbOn(BACK, seg(lt, 1.9, tA), 'coral'); },
    overlay(lt) { const tH = W('http', 7); terminal([['http://example.com', 'amber']], 120, 360, 840, { k: seg(lt, tH - 0.4, tH), typed: (lt - tH + 0.3) * 30 }); label('example address', V3(0.2, 1.8, 0.4), 140, -200, seg(lt, tH, tH + 0.3), 'white'); } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing: the sheet on the phone; WRONG ANSWER label on the router', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.7, 0.5, k), lerp(2.8, 1.5, k), lerp(4.6, 3.6, k)], l: [lerp(0.1, 0.2, k), lerp(0.45, 0.55, k), lerp(0.0, 1.4, k)], fov: lerp(48, 42, k) }; },
    update(lt) { drawPhone('sheet', lt); },
    overlay(lt) { const tW = W('wrong', 8); label('a wrong answer', V3(GW.x, 0.7, GW.z), 160, -140, seg(lt, tW - 0.1, tW + 0.3) * (1 - seg(lt, 2.6, 3.0)), 'coral'); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(0) + W('pops', 0), 'pop', { db: -4 }); cue(cut(3) + W('grabs', 3), 'thud', { db: -6 }); cue(cut(4) + W('sign', 4), 'slide', { db: -6, dur: 0.6 }); cue(cut(5) + W('warning', 5), 'thud', { db: -8 }); cue(cut(6) + W('blocked', 6), 'thud', { db: -6 }); cue(cut(7) + W('appears', 7), 'pop', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
