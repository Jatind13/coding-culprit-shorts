// HOW AUTHENTICATOR CODES WORK OFFLINE (Blueprint 3D). One world: your phone (front) and the website's server (back),
// with NO link between them. Each side has the same violet secret key, an amber clock, and a glass hash box.
// Mint = matching code, coral = no connection / fake site / wrong code.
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
  const PH = V3(-0.12, 0.7, 1.5), SV = V3(-0.3, 0, -1.7), HB = (side) => (side ? V3(0.6, 0.75, -1.4) : V3(0.78, 0.45, 1.6));
  const phone = K.phone({ h: 1.05 }); phone.group.position.copy(PH); phone.group.rotation.set(-0.15, 0.25, 0); scene.add(phone.group);
  const pBase = K.slab({ w: 1.9, h: 0.06, d: 1.0, r: 0.05, edge: 'mint', edgeK: 0.6 }); pBase.position.set(0.1, 0.03, 1.5); scene.add(pBase);
  const srv = K.server({ units: 9, w: 1.0, d: 0.8, uh: 0.22, accent: 'cyan' }); srv.group.position.copy(SV); scene.add(srv.group);
  const sBase = K.slab({ w: 2.3, h: 0.06, d: 1.2, r: 0.05, edge: 'cyan', edgeK: 0.6 }); sBase.position.set(0.1, 0.03, -1.6); scene.add(sBase);
  const fake = K.server({ units: 6, w: 0.8, d: 0.7, uh: 0.2, accent: 'coral' }); fake.group.position.set(1.5, 0, -0.1); scene.add(fake.group);
  // per side: hash box, key, clock ring
  const SIDE = [0, 1].map((s) => {
    const box = K.glassBox({ s: 0.42, accent: 'violet' }); box.group.position.copy(HB(s)); scene.add(box.group);
    const key = K.block({ s: 0.14, color: 'violet', k: 1.0 }); scene.add(key);
    const clk = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 40), new THREE.MeshBasicMaterial({ color: C.amber, toneMapped: false })); scene.add(clk);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.01), new THREE.MeshBasicMaterial({ color: C.amber, toneMapped: false })); hand.geometry.translate(0, 0.045, 0); clk.add(hand);
    return { box, key, clk, hand };
  });
  // the missing link: a dashed coral line between phone and server
  const GAP = K.path([[0.1, 1.3, 1.2], [0.1, 1.7, 0], [0.1, 1.6, -1.2]], { color: 'coral', k: 0.0, r: 0.006 }); GAP.base.visible = false; scene.add(GAP.group);
  const QR = K.orb({ color: 'violet', r: 0.05 }); scene.add(QR);

  // authenticator screen
  const CODES = ['482 913', '670 254', '193 806'];
  function drawPhone({ mode = 'code', code = 0, left = 20, col = C.mint, t = 0 } = {}) {
    const c = phone.screen.ctx, w = phone.screen.w, h = phone.screen.h; c.fillStyle = '#0D1117'; c.fillRect(0, 0, w, h);
    c.fillStyle = C.white; c.font = '800 36px Inter'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Authenticator', 40, 90);
    c.strokeStyle = C.coral; c.lineWidth = 6; c.beginPath(); c.arc(w - 70, 90, 22, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.beginPath(); c.moveTo(w - 96, 66); c.lineTo(w - 44, 114); c.stroke();
    if (mode === 'qr') { for (let i = 0; i < 21; i++) for (let j = 0; j < 21; j++) { const f = (i < 7 && j < 7) || (i < 7 && j > 13) || (i > 13 && j < 7); const on = f ? (Math.max(Math.abs((i % 14) - 3), Math.abs((j % 14) - 3)) !== 2) : ((i * 7 + j * 13 + i * j) % 3 === 0); if (on) { c.fillStyle = C.white; c.fillRect(76 + j * 17, 300 + i * 17, 17, 17); } } c.fillStyle = '#7A8496'; c.font = '600 28px Inter'; c.fillText('Scan to set up', 150, 700); }
    else {
      c.fillStyle = '#151B25'; c.beginPath(); c.roundRect(30, 300, w - 60, 300, 26); c.fill();
      c.fillStyle = '#7A8496'; c.font = '600 28px Inter'; c.fillText('example.com · you', 60, 350);
      c.fillStyle = col; c.font = '800 92px Inter'; c.fillText(CODES[code % 3], 60, 460);
      c.strokeStyle = '#2A3245'; c.lineWidth = 10; c.beginPath(); c.arc(w - 90, 540, 26, 0, 7); c.stroke(); c.strokeStyle = C.amber; c.beginPath(); c.arc(w - 90, 540, 26, -Math.PI / 2, -Math.PI / 2 + (left / 30) * Math.PI * 2); c.stroke();
      c.fillStyle = C.amber; c.font = '700 28px Mono, monospace'; c.fillText(`${Math.ceil(left)}s`, 60, 545);
    }
    phone.screen.update();
  }

  // ── per-frame state ────────────────────────────────────────────────────
  const parts = (k, t) => SIDE.forEach((s, i) => { const b = HB(i); s.key.visible = s.clk.visible = k > 0.01; s.key.position.copy(b).add(V3(-0.38, 0.0, 0)); s.key.rotation.set(0.3, t, 0); s.clk.position.copy(b).add(V3(0.0, 0.42, 0)); s.hand.rotation.z = -t * 1.2; });
  const feed = (u, t) => SIDE.forEach((s, i) => { const b = HB(i); s.key.position.copy(b).add(V3(-0.38, 0, 0)).lerp(b, eio(u)); s.clk.position.copy(b).add(V3(0, 0.42, 0)).lerp(b, eio(u)); s.key.scale.setScalar(1 - 0.6 * u); s.clk.scale.setScalar(1 - 0.6 * u); s.box.mat.color.set(u > 0.9 ? C.mint : C.violet); });
  const world = {
    scene,
    reset(t) { parts(1, t); feed(0, t); SIDE.forEach((s) => { s.key.scale.setScalar(1); s.clk.scale.setScalar(1); }); GAP.show(0, 0); QR.visible = false; drawPhone({ left: 30 - ((t * 3) % 30) }); srvLeds('cyan'); fake.group.visible = false; },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  function srvLeds(c) { srv.leds.forEach((l) => l.material.emissive && l.material.emissive.set(C[c])); }
  const codeAtServer = (text, k, col = 'mint') => { const [x, y] = scr(V3(0.75, 1.45, -1.4)); bigNum(text, Math.min(x + 60, 860), y, { size: 60, color: col, k, sub: 'WEBSITE' }); };

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: phone with a code + countdown, no-wifi icon; the site far behind; titles', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.3, 0.9, k), lerp(1.5, 2.8, k), lerp(3.4, 4.8, k)], l: [lerp(-0.1, 0.1, k), lerp(0.7, 0.5, k), lerp(1.4, -0.1, k)], fov: lerp(40, 48, k) }; },
    update(lt) { parts(0, lt); drawPhone({ left: 24 - lt }); },
    overlay(lt, d) {
      const a = eo(seg(lt, 0, 0.3)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 112px Inter'; ctx.letterSpacing = '-3px'; ctx.shadowColor = hexA(C.coral, 0.5); ctx.shadowBlur = 36; ctx.fillStyle = C.white; ctx.fillText('NO INTERNET', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.mint; ctx.fillText('…AND THE CODE STILL WORKS', 540, 360); ctx.restore();
      const tE = W('exact', 0); label('the site expects 482 913', V3(SV.x, 2.1, SV.z), 140, -80, seg(lt, tE - 0.2, tE + 0.2), 'cyan');
    } });

  // ── S02 the QR: one secret, saved on both sides ────────────────────────
  add({ id: 'S02', at: cut(1), note: 'phone shows the QR; a violet key appears on both sides', chapter: { n: 1, title: 'The secret', sub: 'saved once, on both sides' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.0, k), lerp(2.4, 2.8, k), lerp(4.2, 4.8, k)], l: [0.1, 0.5, lerp(0.6, -0.1, k)], fov: 48 }; },
    update(lt) { const tQ = W('qr', 1), tS = W('secret', 1); drawPhone({ mode: lt < tS + 0.6 ? 'qr' : 'code', left: 24 }); parts(seg(lt, tS - 0.2, tS + 0.2) > 0 ? 1 : 0, lt); SIDE.forEach((s) => s.key.scale.setScalar(eob(seg(lt, tS - 0.2, tS + 0.4)) + 0.001)); SIDE.forEach((s) => (s.clk.visible = false)); },
    overlay(lt) { const tS = W('secret', 1); label('secret key', HB(0).add(V3(-0.38, 0.1, 0)), -60, -170, seg(lt, tS, tS + 0.4), 'violet'); label('same secret key', HB(1).add(V3(-0.38, 0.1, 0)), 120, -120, seg(lt, tS + 0.2, tS + 0.6), 'violet'); } });

  // ── S03 nothing is sent; both calculate ────────────────────────────────
  add({ id: 'S03', at: cut(2), note: 'coral dashed gap between the two with an X: nothing sent', chapter: { n: 1, title: 'The secret', sub: 'saved once, on both sides' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.8, 3.0, k), lerp(2.4, 2.8, k), lerp(2.0, 1.4, k)], l: [0.1, 0.9, 0.0], fov: 50 }; },
    update(lt) { const tN = W('sends', 2); GAP.show(0, seg(lt, tN - 0.6, tN)); parts(1, lt); SIDE.forEach((s) => (s.clk.visible = false)); },
    overlay(lt) { const tN = W('sends', 2), tC = W('calculate', 2); stamp('NOTHING SENT', 540, 520, { color: 'coral', k: seg(lt, tN - 0.1, tN + 0.3), size: 54 }); label('both CALCULATE it', V3(0.75, 1.1, 0.1), 0, 200, seg(lt, tC - 0.1, tC + 0.3), 'mint'); } });

  // ── S04 secret + time in 30 s steps ────────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'close on the phone-side hash box: key and amber clock beside it; T = floor(unix/30)', chapter: { n: 2, title: 'The math', sub: 'secret + time → code' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.3, k), lerp(1.4, 1.3, k), lerp(3.6, 3.3, k)], l: [0.4, 0.6, 1.5], fov: 42 }; },
    update(lt) { const tT = W('time', 3); parts(1, lt); SIDE.forEach((s) => (s.clk.visible = lt > tT - 0.3)); },
    overlay(lt) { const tS = W('secret', 3), tT = W('time', 3), tX = W('thirty', 3);
      label('SECRET', HB(0).add(V3(-0.38, 0.1, 0)), -60, -200, seg(lt, tS - 0.1, tS + 0.3), 'violet'); label('TIME', HB(0).add(V3(0, 0.55, 0)), 120, -150, seg(lt, tT - 0.1, tT + 0.3), 'amber');
      terminal([['step = floor(unix_time / 30)', 'amber'], ['e.g. 1765000800 / 30 → 58833360', 'white']], 110, 360, 860, { k: seg(lt, tX - 0.4, tX), typed: (lt - tX + 0.4) * 40 }); } });

  // ── S05 hash → short code; same inputs, same code ──────────────────────
  add({ id: 'S05', at: cut(4), note: 'both sides feed key + clock into the box; the same code appears on phone and above the server', chapter: { n: 2, title: 'The math', sub: 'secret + time → code' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.0, 0.8, k), lerp(2.6, 3.0, k), lerp(4.6, 5.0, k)], l: [0.1, 0.5, lerp(0.2, -0.1, k)], fov: 48 }; },
    update(lt) { const tH = W('hash', 4), tC = W('code', 4); parts(1, lt); feed(seg(lt, tH - 0.3, tH + 0.8), lt); drawPhone({ code: 0, left: 18, col: lt > tC ? C.mint : '#2A3245' }); },
    overlay(lt) { const tC = W('code', 4), tSm = W('same', 4); codeAtServer('482 913', seg(lt, tC - 0.1, tC + 0.3)); stamp('SAME CODE', 540, 1120, { color: 'mint', k: seg(lt, tSm - 0.1, tSm + 0.3), size: 56 }); } });

  // ── S06 30 s later: new step, new code ─────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'countdown runs out; both codes flip to the next value', chapter: { n: 2, title: 'The math', sub: 'secret + time → code' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.8, 0.6, k), lerp(3.0, 2.8, k), lerp(5.0, 4.8, k)], l: [0.1, 0.5, -0.1], fov: 48 }; },
    update(lt) { const tC = W('changes', 5); parts(1, lt); feed(1, lt); const left = Math.max(0, 3 - lt * 1.2); drawPhone({ code: lt > tC ? 1 : 0, left: lt > tC ? 30 : left * (30 / 3) / 10 }); },
    overlay(lt) { const tC = W('changes', 5); codeAtServer(lt > tC ? '670 254' : '482 913', 1); readout('time step', lt > tC ? '58833361' : '58833360', { x: 620, color: 'amber', k: seg(lt, 0, 0.3) }); } });

  // ── S07 the catch: valid for the whole window ──────────────────────────
  add({ id: 'S07', at: cut(6), note: 'a coral fake site appears; the typed code flies to it and on to the real site within the window', chapter: { n: 3, title: 'The catch', sub: 'valid for the whole window' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.0, 2.4, k), lerp(2.8, 3.2, k), lerp(4.4, 4.6, k)], l: [0.5, 0.8, lerp(0.2, -0.2, k)], fov: 50 }; },
    update(lt) { fake.group.visible = true; parts(1, lt); feed(1, lt); const tF = W('fake', 6), u = seg(lt, tF, tF + 1.4), u2 = seg(lt, tF + 1.5, tF + 2.6); drawPhone({ code: 1, left: 30 - lt * 2 });
      QR.visible = (u > 0 && u < 1) || (u2 > 0 && u2 < 1); K.setOrbColor(QR, 'coral'); if (u > 0 && u < 1) QR.position.copy(PH.clone().add(V3(0.2, 0.6, 0))).lerp(V3(1.5, 1.5, -0.1), eio(u)).add(V3(0, Math.sin(u * Math.PI) * 0.4, 0)); if (u2 > 0 && u2 < 1) QR.position.copy(V3(1.5, 1.5, -0.1)).lerp(V3(SV.x, 1.6, SV.z), eio(u2)); },
    overlay(lt) { const tW = W('window', 6), tI = W('right', 6); label('FAKE SITE', V3(1.5, 1.4, -0.1), -40, -150, seg(lt, W('fake', 6) - 0.2, W('fake', 6) + 0.2), 'coral'); stamp('VALID ALL 30 s', 540, 520, { color: 'amber', k: seg(lt, tW - 0.1, tW + 0.3), size: 52 }); label('used instantly', V3(SV.x, 2.1, SV.z), -140, -90, seg(lt, tI - 0.1, tI + 0.3), 'coral'); } });

  // ── S08 clock drift → wrong codes ──────────────────────────────────────
  add({ id: 'S08', at: cut(7), note: 'the phone-side clock spins ahead; phone code turns coral and no longer matches the server', chapter: { n: 3, title: 'The catch', sub: 'valid for the whole window' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, 0.4, k), lerp(2.8, 3.0, k), lerp(4.8, 5.0, k)], l: [0.1, 0.5, -0.1], fov: 48 }; },
    update(lt) { const tO = W('off', 7); parts(1, lt); feed(1, lt); if (lt > tO - 0.6) SIDE[0].hand.rotation.z = -lt * 12; drawPhone({ code: lt > tO ? 2 : 1, left: 20, col: lt > tO ? C.coral : C.mint }); },
    overlay(lt) { const tO = W('off', 7), tWr = W('wrong', 7); codeAtServer('670 254', 1); readout('phone clock', lt > tO ? '+3 min' : 'on time', { x: 620, color: lt > tO ? 'coral' : 'amber', k: seg(lt, 0.2, 0.5) }); stamp('NO MATCH', 540, 1120, { color: 'coral', k: seg(lt, tWr - 0.1, tWr + 0.3), size: 58 }); } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing: two keys, two clocks, no link', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.9, 0.3, k), lerp(2.8, 1.5, k), lerp(4.8, 3.4, k)], l: [lerp(0.1, -0.1, k), lerp(0.5, 0.7, k), lerp(-0.1, 1.4, k)], fov: lerp(48, 40, k) }; },
    update(lt) { parts(1, lt); drawPhone({ code: 1, left: 22 - lt }); },
    overlay(lt) { const tS = W('secret', 8), tC = W('clock', 8); label('shared secret', HB(1).add(V3(-0.38, 0.1, 0)), 120, -100, seg(lt, tS - 0.1, tS + 0.3) * (1 - seg(lt, 2.4, 2.8)), 'violet'); label('shared clock', HB(0).add(V3(0, 0.45, 0)), 140, -160, seg(lt, tC - 0.1, tC + 0.3), 'amber'); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(1) + W('secret', 1), 'pop', { db: -6 }); cue(cut(2) + W('sends', 2), 'thud', { db: -8 }); cue(cut(4) + W('same', 4), 'sparkle', { db: -8 });
  cue(cut(5) + W('changes', 5), 'pop', { db: -6 }); cue(cut(6) + W('right', 6), 'thud', { db: -6 }); cue(cut(7) + W('wrong', 7), 'thud', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
