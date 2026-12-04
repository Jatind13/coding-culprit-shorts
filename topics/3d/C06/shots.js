// WHERE YOUR WHATSAPP MESSAGE WAITS (Blueprint 3D). One world: your phone (front-left), the server with a glass
// vault (back-centre), your friend's phone (front-right, screen off until it comes online).
// Mint = the message on its way, violet = the server's vault, coral = offline / deleted, cyan = blue ticks.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, hexA } from './core/lib.js';
import { L, Wd, T } from './core/timing.js';
import * as K from './core/kit.js';
import { callout, readout, stamp } from './core/hud.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildShots(E, cam) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.12);
  const scr = (p) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * 1080, (1 - v.y) / 2 * 1920]; };
  const label = (text, p, dx, dy, k, color = 'white') => { const [x, y] = scr(p); callout(text, x + dx, y + dy, x, y, { k, color }); };
  const W = (w, i) => { try { return Wd(w, i) - cut(i); } catch { const t = T.lines[i].text.toLowerCase(), k = Math.max(0, t.indexOf(w)) / t.length; return lerp(T.lines[i].start, T.lines[i].end, k) - cut(i); } };

  // ── the world ──────────────────────────────────────────────────────────
  const scene = K.world(E, { fog: [9, 26] }).scene;
  const ME = V3(-0.78, 0.95, 1.9), YOU = V3(0.78, 0.95, 1.9), SRVP = V3(0, 0, -1.8), VAULT = V3(0, 0.8, -0.6);
  const mine = K.phone({ h: 1.5 }); mine.group.position.copy(ME); mine.group.rotation.set(-0.12, 0.25, 0); scene.add(mine.group);
  const theirs = K.phone({ h: 1.5 }); theirs.group.position.copy(YOU); theirs.group.rotation.set(-0.12, -0.25, 0); scene.add(theirs.group);
  for (const p of [ME, YOU]) { const b = K.slab({ w: 1.0, h: 0.06, d: 0.7, r: 0.04, edge: p === ME ? 'mint' : 'coral', edgeK: 0.6 }); b.position.set(p.x, 0.03, p.z); scene.add(b); }
  const youBase = scene.children[scene.children.length - 1];
  const srv = K.server({ units: 9, w: 1.2, d: 0.85, uh: 0.22, accent: 'violet' }); srv.group.position.copy(SRVP); scene.add(srv.group);
  const vault = K.glassBox({ s: 0.62, accent: 'violet' }); vault.group.position.copy(VAULT); scene.add(vault.group);
  const vBase = K.slab({ w: 1.0, h: 0.06, d: 1.0, r: 0.05, edge: 'violet', edgeK: 0.8 }); vBase.position.set(VAULT.x, 0.42, VAULT.z); scene.add(vBase);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 16), K.gloss('#1A2030')); pillar.position.set(VAULT.x, 0.2, VAULT.z); scene.add(pillar);
  const msg = K.block({ s: 0.2, color: 'mint', k: 1.0 }); scene.add(msg);
  const UP = K.path([[ME.x + 0.2, 1.45, ME.z - 0.1], [-0.6, 1.8, 0.7], [VAULT.x, VAULT.y, VAULT.z]], { color: 'mint', k: 0.07, r: 0.007 }); scene.add(UP.group);
  const DOWN = K.path([[VAULT.x, VAULT.y, VAULT.z], [0.6, 1.8, 0.7], [YOU.x - 0.2, 1.45, YOU.z - 0.1]], { color: 'mint', k: 0.07, r: 0.007 }); scene.add(DOWN.group);

  // phone screens
  function tick(c, x, y, s, col) { c.strokeStyle = col; c.lineWidth = 6 * s; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 9 * s, y + 9 * s); c.lineTo(x + 24 * s, y - 10 * s); c.stroke(); }
  function drawMine(state = 'clock', t = 0) { // clock | one | two | blue
    const c = mine.screen.ctx, w = mine.screen.w, h = mine.screen.h; c.fillStyle = '#0D1117'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#151B25'; c.fillRect(0, 0, w, 150); c.fillStyle = '#2A3245'; c.beginPath(); c.arc(70, 92, 34, 0, 7); c.fill();
    c.fillStyle = C.white; c.font = '800 34px Inter'; c.textBaseline = 'middle'; c.fillText('Friend', 124, 80); c.fillStyle = '#7A8496'; c.font = '600 24px Inter'; c.fillText(state === 'clock' || state === 'one' ? 'last seen today' : 'online', 124, 116);
    c.fillStyle = '#1F5E46'; c.beginPath(); c.roundRect(140, 470, 340, 120, 22); c.fill();
    c.fillStyle = C.white; c.font = '700 40px Inter'; c.fillText('you up?', 170, 520);
    c.fillStyle = '#B7C2CF'; c.font = '600 22px Inter'; c.fillText('23:41', 330, 566);
    if (state === 'clock') { c.strokeStyle = '#B7C2CF'; c.lineWidth = 4; c.beginPath(); c.arc(425, 563, 12, 0, 7); c.stroke(); c.beginPath(); c.moveTo(425, 563); c.lineTo(425, 555); c.moveTo(425, 563); c.lineTo(431, 566); c.stroke(); }
    else { const col = state === 'blue' ? C.cyan : '#B7C2CF'; if (state !== 'one') tick(c, 404, 566, 1, col); tick(c, 420, 566, 1, col); }
    mine.screen.update();
  }
  function drawTheirs(on = 0, got = false) {
    const c = theirs.screen.ctx, w = theirs.screen.w, h = theirs.screen.h; c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    if (on <= 0) { theirs.screen.update(); return; }
    c.globalAlpha = on; c.fillStyle = '#0D1117'; c.fillRect(0, 0, w, h); c.fillStyle = C.white; c.font = '800 96px Inter'; c.textAlign = 'center'; c.fillText('23:59', w / 2, 260); c.font = '600 28px Inter'; c.fillStyle = '#7A8496'; c.fillText('back online', w / 2, 310);
    if (got) { c.fillStyle = '#1A2230'; c.beginPath(); c.roundRect(40, 420, w - 80, 130, 24); c.fill(); c.textAlign = 'left'; c.fillStyle = C.mint; c.font = '800 28px Inter'; c.fillText('WhatsApp · You', 70, 470); c.fillStyle = C.white; c.font = '600 34px Inter'; c.fillText('you up?', 70, 518); }
    c.globalAlpha = 1; c.textAlign = 'left'; theirs.screen.update();
  }

  // ── per-frame state ────────────────────────────────────────────────────
  const msgAt = (p, s = 1, col = 'mint') => { msg.visible = s > 0.01; msg.position.copy(p); msg.scale.setScalar(Math.max(0.001, s)); msg.material.emissive.set(C[col]); msg.rotation.set(0.4, 0.6, 0); };
  const world = {
    scene,
    reset(t) { msg.visible = false; UP.show(0, 1); DOWN.show(0, 1); drawMine('clock', t); drawTheirs(0); youBase.material && 0; },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const inVault = (t, col = 'mint', s = 1) => msgAt(VAULT.clone().add(V3(0, Math.sin(t * 2) * 0.03, 0)), s, col);

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: your phone shows a message with a clock; friend’s phone is dark', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [0, lerp(1.9, 2.6, k), lerp(5.6, 6.6, k)], l: [0, lerp(0.95, 0.85, k), lerp(1.4, 0.6, k)], fov: lerp(44, 46, k) }; },
    update(lt) { drawMine(lt > W('send', 0) ? 'clock' : 'clock', lt); },
    overlay(lt, d) {
      const a = eo(seg(lt, 0, 0.3)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 124px Inter'; ctx.letterSpacing = '-3px'; ctx.shadowColor = hexA(C.mint, 0.5); ctx.shadowBlur = 36; ctx.fillStyle = C.white; ctx.fillText('OFFLINE', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.mint; ctx.fillText('WHERE DOES IT WAIT?', 540, 360); ctx.restore();
      label('PHONE OFF', YOU.clone().add(V3(0, 0.8, 0)), -40, -110, seg(lt, W('off', 0) - 0.1, W('off', 0) + 0.3), 'coral');
    } });

  // ── S02 up to the server; one grey tick ────────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'message block flies your phone → the vault; one grey tick on your screen', chapter: { n: 1, title: 'Sent', sub: 'one grey tick' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-3.0, -2.6, k), lerp(2.4, 2.8, k), lerp(3.6, 3.2, k)], l: [lerp(-0.8, -0.3, k), 1.0, lerp(0.6, -0.4, k)], fov: 46 }; },
    update(lt) { const tS = W('servers', 1), u = seg(lt, 0.3, tS + 0.4); if (u < 1) { if (u > 0) msgAt(UP.at(eio(u))); } else inVault(lt); drawMine(lt > W('tick', 1) - 0.2 ? 'one' : 'clock', lt); },
    overlay(lt) { const tS = W('servers', 1), tT = W('tick', 1); label('WHATSAPP SERVER', V3(0, 2.15, -1.8), 120, -90, seg(lt, tS - 0.1, tS + 0.3), 'violet'); label('✓ SENT', ME.clone().add(V3(0.15, 0.1, 0)), 180, -160, seg(lt, tT - 0.1, tT + 0.3), 'white'); } });

  // ── S03 kept, encrypted, until it can deliver ──────────────────────────
  add({ id: 'S03', at: cut(2), note: 'close on the vault: the message held inside, lock stamp; friend still offline', chapter: { n: 1, title: 'Sent', sub: 'one grey tick' },
    cam: (lt, d) => { const a = 0.5 + lt * 0.12; return { p: [Math.sin(a) * 3.0, 1.9, VAULT.z + Math.cos(a) * 3.0], l: [VAULT.x, 0.85, VAULT.z], fov: 42 }; },
    update(lt) { inVault(lt); drawMine('one', lt); },
    overlay(lt) { const tK = W('keeps', 2), tE = W('encrypted', 2); stamp('KEPT', 540, 520, { color: 'violet', k: seg(lt, tK - 0.1, tK + 0.3), size: 60 }); label('ENCRYPTED', VAULT.clone().add(V3(0, 0.15, 0)), 180, 220, seg(lt, tE - 0.1, tE + 0.3), 'violet'); readout('friend', 'offline', { color: 'coral', k: seg(lt, 0.2, 0.6) }); } });

  // ── S04 friend comes online; delivered down ────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'friend’s screen wakes; message flies vault → their phone', chapter: { n: 2, title: 'Delivered', sub: 'two grey ticks' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.8, k), lerp(2.2, 1.9, k), lerp(5.2, 4.8, k)], l: [lerp(0.3, 0.6, k), 1.0, lerp(0.4, 1.2, k)], fov: 44 }; },
    update(lt) { const tO = W('online', 3), tD = W('delivers', 3), on = seg(lt, tO - 0.3, tO + 0.3), u = seg(lt, tD - 0.3, tD + 1.1); drawTheirs(on, u >= 1); if (u <= 0) inVault(lt); else if (u < 1) msgAt(DOWN.at(eio(u))); drawMine('one', lt); },
    overlay(lt) { const tO = W('online', 3); label('BACK ONLINE', YOU.clone().add(V3(0, 0.8, 0)), -80, -110, seg(lt, tO - 0.1, tO + 0.3), 'mint'); } });

  // ── S05 lands; one tick becomes two ────────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'close on your phone: the second tick appears', chapter: { n: 2, title: 'Delivered', sub: 'two grey ticks' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.4, -0.7, k), lerp(1.35, 1.3, k), lerp(3.4, 3.0, k)], l: [ME.x + 0.1, 0.92, ME.z], fov: lerp(36, 33, k) }; },
    update(lt) { drawTheirs(1, true); drawMine(lt > W('two', 4) - 0.1 ? 'two' : 'one', lt); },
    overlay(lt) { const tD = W('delivered', 4); stamp('✓✓ DELIVERED', 540, 1120, { color: 'mint', k: seg(lt, tD - 0.1, tD + 0.3), size: 54 }); } });

  // ── S06 server copy deleted ────────────────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'back at the vault: it is now empty; ghost of the block shrinks away', chapter: { n: 2, title: 'Delivered', sub: 'two grey ticks' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.2, k), lerp(1.9, 1.7, k), lerp(1.6, 1.2, k)], l: [VAULT.x, 0.85, VAULT.z], fov: 42 }; },
    update(lt) { const tX = W('deleted', 5); inVault(lt, 'mint', 1 - seg(lt, tX - 0.3, tX + 0.3)); drawTheirs(1, true); drawMine('two', lt); },
    overlay(lt) { const tX = W('deleted', 5); label('server copy deleted', VAULT.clone().add(V3(0, 0.4, 0)), -140, -170, seg(lt, tX - 0.1, tX + 0.3), 'white'); } });

  // ── S07 the catch: 30 days ─────────────────────────────────────────────
  add({ id: 'S07', at: cut(6), note: 'another message waiting in the vault; day counter to 30; it turns coral and vanishes', chapter: { n: 3, title: 'The catch', sub: 'it won’t wait forever' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-1.4, -1.8, k), lerp(1.9, 2.2, k), lerp(1.2, 1.6, k)], l: [VAULT.x, 0.85, VAULT.z], fov: 42 }; },
    update(lt) { const t30 = W('days', 6), tG = W('gone', 6), u = seg(lt, 0.6, t30); inVault(lt, u >= 1 ? 'coral' : 'mint', 1 - seg(lt, tG - 0.2, tG + 0.3)); drawTheirs(0); drawMine('one', lt); },
    overlay(lt) { const t30 = W('days', 6), tG = W('gone', 6), day = Math.min(30, Math.max(1, Math.round(1 + 29 * eio(seg(lt, 0.6, t30))))); readout('undelivered', `day ${day}`, { color: day >= 30 ? 'coral' : 'amber', k: seg(lt, 0.3, 0.6) }); stamp('DELETED', 540, 520, { color: 'coral', k: seg(lt, tG - 0.1, tG + 0.3), size: 64 }); } });

  // ── S08 opened: ticks turn blue ────────────────────────────────────────
  add({ id: 'S08', at: cut(7), note: 'close on your phone again: ticks turn blue; note about read receipts', chapter: { n: 3, title: 'The catch', sub: 'it won’t wait forever' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.7, -0.4, k), lerp(1.3, 1.4, k), lerp(3.0, 3.4, k)], l: [ME.x + 0.1, 0.92, ME.z], fov: lerp(33, 36, k) }; },
    update(lt) { drawTheirs(1, true); drawMine(lt > W('blue', 7) - 0.1 ? 'blue' : 'two', lt); },
    overlay(lt) { const tR = W('receipts', 7); callout('unless read receipts are off', 540, 560, null, null, { k: seg(lt, tR - 0.2, tR + 0.2), color: 'white' }); } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing; one-tick = server, two-tick = their phone labels', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [0, lerp(2.6, 1.9, k), lerp(6.6, 5.6, k)], l: [0, lerp(0.85, 0.95, k), lerp(0.6, 1.4, k)], fov: lerp(46, 44, k) }; },
    update(lt) { drawTheirs(1, true); drawMine('blue', lt); const u = seg(lt, 0.2, 2.2); if (u > 0 && u < 1) msgAt(u < 0.5 ? UP.at(eio(u * 2)) : DOWN.at(eio((u - 0.5) * 2))); },
    overlay(lt) { const tS = W('server', 8), tP = W('phone', 8); label('✓ = server has it', VAULT.clone().add(V3(0, 0.4, 0)), 0, -170, seg(lt, tS - 0.1, tS + 0.3), 'violet'); label('✓✓ = their phone', YOU.clone().add(V3(0, 0.8, 0)), -60, -120, seg(lt, tP - 0.1, tP + 0.3), 'mint'); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(1) + W('tick', 1), 'pop', { db: -6 }); cue(cut(2) + W('keeps', 2), 'thud', { db: -8 }); cue(cut(3) + W('online', 3), 'slide', { db: -6, dur: 0.6 });
  cue(cut(4) + W('two', 4), 'pop', { db: -4 }); cue(cut(6) + W('gone', 6), 'thud', { db: -6 }); cue(cut(7) + W('blue', 7), 'sparkle', { db: -8 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
