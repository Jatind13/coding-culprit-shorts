// HOW A SITE SURVIVES THE 10 AM TATKAL RUSH (Blueprint 3D). One world: a crowd of users (front), a virtual waiting
// room (violet glass hall with a queue lane, middle), the booking servers + a seat grid (back).
// Mint = let in / booked, coral = overload, amber = seats, violet = the waiting room.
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
  const scene = K.world(E, { fog: [9, 26] }).scene;
  // crowd: small people (capsule bodies) in a loose field at the front
  const PN = 90, pGeo = new THREE.CapsuleGeometry(0.07, 0.14, 3, 8), pMat = K.gloss('#2A3245');
  const crowd = new THREE.InstancedMesh(pGeo, pMat, PN); crowd.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(crowd);
  const HOME = [], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0, n = 0; n < PN && i < 900; i++) { const x = (rnd(i * 7 + 3) - 0.5) * 4.2, z = 2.3 + rnd(i * 11 + 5) * 2.2; if (HOME.some(([a, b]) => Math.hypot(a - x, b - z) < 0.22)) continue; HOME.push([x, z]); n++; }
  crowd.count = HOME.length;
  // queue slots: a lane through the waiting room from front to back
  const ROOM = V3(0, 0, 0.2), LANE = (k) => V3(lerp(-1.3, 1.3, k), 0.14, ROOM.z + Math.sin(k * Math.PI * 3) * 0.25);
  const room = K.glassBox({ s: 1, accent: 'violet' }); room.group.scale.set(3.2, 0.9, 1.2); room.group.position.set(ROOM.x, 0.45, ROOM.z); scene.add(room.group);
  const rBase = K.slab({ w: 3.5, h: 0.06, d: 1.5, r: 0.06, edge: 'violet', edgeK: 0.8 }); rBase.position.set(ROOM.x, 0.03, ROOM.z); scene.add(rBase);
  // booking servers + seat grid (a coach: 4 x 4 seats)
  const SRV = []; for (let i = -1; i <= 1; i += 2) { const s = K.server({ units: 8, w: 0.9, d: 0.75, uh: 0.22, accent: 'cyan' }); s.group.position.set(i * 0.75, 0, -2.4); scene.add(s.group); SRV.push(s); }
  const COACH = V3(2.1, 0, -2.0), coach = K.slab({ w: 1.3, h: 0.1, d: 1.3, r: 0.06, edge: 'amber', edgeK: 0.8 }); coach.position.set(COACH.x, 0.05, COACH.z); scene.add(coach);
  const SEATS = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const b = K.block({ s: 0.2, color: 'amber', k: 0.8 }); b.position.set(COACH.x + (c - 1.5) * 0.28, 0.22, COACH.z + (r - 1.5) * 0.28); scene.add(b); SEATS.push(b); }
  // tracks: room exit → servers; crowd → servers (no room)
  const IN = K.path([[1.3, 0.3, 0.2], [1.5, 0.9, -1.0], [0.0, 1.3, -2.0]], { color: 'mint', k: 0.14, r: 0.008 }); scene.add(IN.group);
  const RUSH = Array.from({ length: 10 }, (_, i) => { const [x, z] = HOME[i * 7]; const p = K.path([[x, 0.3, z], [x * 0.5, 1.6, (z - 2.4) / 2], [0, 1.2, -2.2]], { color: 'coral', k: 0.0, r: 0.005 }); p.base.visible = false; scene.add(p.group); return p; });
  const ORBS = Array.from({ length: 24 }, () => { const o = K.orb({ color: 'mint', r: 0.05 }); scene.add(o); return o; });

  // ── per-frame state ────────────────────────────────────────────────────
  const room$ = (k) => { room.group.visible = rBase.visible = k > 0.001; const s = eob(k); room.group.scale.set(3.2 * s, 0.9 * s, 1.2 * s); rBase.scale.set(s, 1, s); };
  const seats = (n, col = 'mint') => SEATS.forEach((b, i) => { const on = i < n; b.material.emissive.set(on ? C[col] : C.amber); b.material.emissiveIntensity = on ? 0.95 : 0.55; });
  const srvColor = (c) => SRV.forEach((s) => s.leds.forEach((l) => l.material.emissive && l.material.emissive.set(C[c])));
  // place people: k=0 home field, k=1 in the queue lane (slot order = person index, optional shuffle)
  let ORDER = HOME.map((_, i) => i);
  const placeCrowd = (qk, { hidden = 0, jitter = 0, t = 0 } = {}) => {
    for (let i = 0; i < HOME.length; i++) {
      const [x, z] = HOME[i], slot = ORDER.indexOf(i), lane = LANE(clamp(slot / (HOME.length - 1))), k = eio(clamp(qk * 1.6 - (i / HOME.length) * 0.6));
      const p = V3(lerp(x, lane.x, k), 0.14, lerp(z, lane.z, k)); if (jitter) { p.x += Math.sin(t * 9 + i) * jitter; p.z += Math.cos(t * 7 + i * 2) * jitter; }
      const gone = slot < hidden; M4.compose(p, Q, V3(1, 1, 1).multiplyScalar(gone ? 0.0001 : 1)); crowd.setMatrixAt(i, M4);
    }
    crowd.instanceMatrix.needsUpdate = true;
  };
  const world = {
    scene,
    reset(t) { ORBS.forEach((o) => (o.visible = false)); RUSH.forEach((p) => p.show(0, 0)); IN.show(0, 1); room$(1); seats(0); srvColor('cyan'); ORDER = HOME.map((_, i) => i); placeCrowd(0, { t }); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const fly = (o, p, u, color) => { if (u <= 0 || u >= 1) return; o.visible = true; K.setOrbColor(o, color); o.position.copy(p.at(eio(u))); };
  const rush = (lt, from, n = 24) => { for (let i = 0; i < n; i++) { const st = from + (i % 12) * 0.09 + Math.floor(i / 12) * 0.5; RUSH[i % 10].show(0, 1); fly(ORBS[i], RUSH[i % 10], seg(lt, st, st + 0.9), 'coral'); } };
  const letIn = (lt, from, every, n = 8) => { for (let i = 0; i < n; i++) { const st = from + i * every; fly(ORBS[i], IN, seg(lt, st, st + 1.2), 'mint'); } };
  const clock = (lt, base = 59.4) => { const s = Math.floor(base + lt); return s < 60 ? `09:59:${String(s).padStart(2, '0')}` : `10:00:${String(s - 60).padStart(2, '0')}`; };

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: crowd fidgets, clock hits 10:00, everyone rushes the servers (no room yet)', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.4, 3.4, k), lerp(3.2, 4.0, k), lerp(6.8, 7.4, k)], l: [0, lerp(0.4, 0.8, k), lerp(2.6, -0.6, k)], fov: lerp(42, 46, k) }; },
    update(lt) { const tO = W('opens', 0); room$(0); placeCrowd(0, { jitter: lt > tO ? 0.04 : 0.01, t: lt }); if (lt > tO) rush(lt, tO); if (lt > tO + 1.2) srvColor('coral'); },
    overlay(lt, d) {
      const a = eo(seg(lt, 0, 0.3)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 128px Inter'; ctx.letterSpacing = '-3px'; ctx.shadowColor = hexA(C.coral, 0.5); ctx.shadowBlur = 36; ctx.fillStyle = C.white; ctx.fillText('TATKAL', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.coral; ctx.fillText('EVERYONE AT ONCE', 540, 360); ctx.restore();
      const tO = W('opens', 0); readout('booking opens', clock(lt, 60 - tO), { color: lt > tO ? 'coral' : 'amber', k: seg(lt, 0.1, 0.4) });
    } });

  // ── S02 without a room: the servers choke ──────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'every click straight at the servers; they go coral; nobody books', chapter: { n: 1, title: 'The rush', sub: 'every click at once' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.6, 2.2, k), lerp(2.4, 2.8, k), lerp(1.8, 1.0, k)], l: [0, lerp(1.0, 1.4, k), -2.2], fov: 46 }; },
    update(lt) { room$(0); placeCrowd(0, { jitter: 0.04, t: lt }); rush(lt, 0.0); rush(lt, 1.5); rush(lt, 3.0); srvColor('coral'); },
    overlay(lt) { const tC = W('choke', 1), tN = W('nobody', 1); stamp('OVERLOADED', 540, 520, { color: 'coral', k: seg(lt, tC - 0.1, tC + 0.3), size: 58 }); label('0 BOOKED', V3(2.1, 0.4, -2.0), -60, -160, seg(lt, tN - 0.1, tN + 0.3), 'coral'); } });

  // ── S03 the waiting room rises, outside the main site ──────────────────
  add({ id: 'S03', at: cut(2), note: 'the violet waiting room rises between the crowd and the servers', chapter: { n: 2, title: 'Waiting room', sub: 'a line in front of the site' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.6, 3.0, k), lerp(3.4, 3.0, k), lerp(4.6, 4.2, k)], l: [0, 0.6, lerp(0.0, 0.2, k)], fov: 46 }; },
    update(lt) { const tW = W('waiting', 2); room$(seg(lt, tW - 0.4, tW + 0.5)); placeCrowd(0, { jitter: 0.02, t: lt }); srvColor(lt > tW + 0.6 ? 'cyan' : 'coral'); },
    overlay(lt) { const tW = W('waiting', 2), tO = W('outside', 2); label('VIRTUAL WAITING ROOM', V3(0, 1.0, 0.2), 0, -180, seg(lt, tW + 0.1, tW + 0.5), 'violet'); label('outside the main site', V3(0.6, 2.0, -2.4), -140, -60, seg(lt, tO - 0.1, tO + 0.3), 'white'); } });

  // ── S04 a place in line + wait time ────────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'people file into the queue lane; ticket card shows place + wait (example numbers)', chapter: { n: 2, title: 'Waiting room', sub: 'a line in front of the site' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-2.4, -2.0, k), lerp(2.2, 1.9, k), lerp(3.4, 3.0, k)], l: [lerp(-0.4, 0.0, k), 0.3, 0.6], fov: 44 }; },
    update(lt, d) { placeCrowd(seg(lt, 0, d * 0.8), { t: lt }); },
    overlay(lt) {
      const tP = W('place', 3), tC = W('calm', 3), k = seg(lt, tP - 0.2, tP + 0.3); if (k > 0) {
        ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.translate(0, (1 - eo(k)) * 30); ctx.fillStyle = 'rgba(12,15,23,0.94)'; ctx.strokeStyle = C.violet; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(200, 330, 680, 250, 22); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'left'; ctx.font = '700 26px Mono, monospace'; ctx.fillStyle = C.violet; ctx.fillText('YOUR PLACE IN LINE', 240, 384);
        ctx.font = '900 92px Inter'; ctx.fillStyle = C.white; ctx.fillText('#18,402', 236, 476); ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.amber; ctx.fillText('est. wait ~6 min', 240, 540);
        ctx.font = '700 20px Mono, monospace'; ctx.fillStyle = '#7A8496'; ctx.textAlign = 'right'; ctx.fillText('example numbers', 852, 540); ctx.restore(); }
      label('SITE: CALM', V3(0.75, 2.0, -2.4), -60, -80, seg(lt, tC - 0.1, tC + 0.3), 'mint');
    } });

  // ── S05 let in at a rate; FIFO ─────────────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'front of the line leaves one by one along the mint track; seats start filling', chapter: { n: 2, title: 'Waiting room', sub: 'a line in front of the site' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.6, 3.2, k), lerp(2.4, 2.8, k), lerp(2.6, 2.0, k)], l: [lerp(0.6, 0.2, k), lerp(0.6, 1.4, k), lerp(-0.4, -1.6, k)], fov: 46 }; },
    update(lt, d) { placeCrowd(1, { hidden: Math.min(9, Math.floor((lt + 0.4) / 0.55)) }); letIn(lt, 0.1, 0.55, 9); seats(Math.min(8, Math.floor(clamp((lt - 1.2) / 5) * 8))); },
    overlay(lt) { const tR = W('rate', 4), tF = W('first', 4); readout('let in', 'steady rate', { color: 'mint', k: seg(lt, tR - 0.2, tR + 0.2) }); stamp('FIRST IN, FIRST OUT', 540, 520, { color: 'mint', k: seg(lt, tF - 0.1, tF + 0.3), size: 46 }); } });

  // ── S06 early arrivals shuffled at zero ────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'pre-queue crowd swaps places at zero (raffle)', chapter: { n: 2, title: 'Waiting room', sub: 'a line in front of the site' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, -0.4, k), lerp(5.6, 5.2, k), lerp(7.6, 7.2, k)], l: [0, 0.0, lerp(2.0, 1.6, k)], fov: 44 }; },
    update(lt) { const tZ = W('zero', 5), u = seg(lt, tZ, tZ + 1.6); room$(1);
      if (u > 0) { ORDER = HOME.map((_, i) => i).sort((a, b) => rnd(a * 13 + 1) - rnd(b * 13 + 1)); placeCrowd(u, { jitter: 0.03 * (1 - u), t: lt }); } else placeCrowd(0, { jitter: 0.03, t: lt }); },
    overlay(lt) { const tE = W('early', 5), tZ = W('zero', 5), tR = W('raffle', 5); readout('start in', lt < tZ ? `0:0${Math.max(0, Math.ceil(tZ - lt))}` : '0:00', { color: 'amber', k: seg(lt, tE - 0.2, tE + 0.2) }); stamp('SHUFFLED', 540, 520, { color: 'violet', k: seg(lt, tR - 0.2, tR + 0.2), size: 60 }); } });

  // ── S07 the catch: no new seats ────────────────────────────────────────
  add({ id: 'S07', at: cut(6), note: 'close on the seat grid: the same 16 seats, nothing added', chapter: { n: 3, title: 'The catch', sub: 'the line adds no seats' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.6, 3.2, k), lerp(2.6, 2.3, k), lerp(0.4, 0.0, k)], l: [lerp(1.6, 1.9, k), 0.3, -2.0], fov: 44 }; },
    update(lt) { placeCrowd(1); letIn(lt, 0.0, 0.6, 8); seats(Math.min(16, 8 + Math.floor(lt / 0.6))); },
    overlay(lt) { const tS = W('seat', 6), tO = W('order', 6); stamp('SAME SEATS', 540, 520, { color: 'amber', k: seg(lt, tS - 0.1, tS + 0.3), size: 58 }); label('only the ORDER changes', V3(-1.3, 0.5, 0.2), 120, -260, seg(lt, tO - 0.2, tO + 0.2), 'violet'); } });

  // ── S08 fixed quota: many left without one ─────────────────────────────
  add({ id: 'S08', at: cut(7), note: 'seats all mint (full); most of the line is still waiting', chapter: { n: 3, title: 'The catch', sub: 'the line adds no seats' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-3.0, -3.4, k), lerp(3.0, 3.4, k), lerp(2.6, 3.2, k)], l: [0, lerp(1.4, 1.0, k), -0.8], fov: 46 }; },
    update(lt) { placeCrowd(1); seats(16); },
    overlay(lt) { const tQ = W('quota', 7), tW = W('without', 7); label('FIXED QUOTA · FULL', V3(2.1, 0.4, -2.0), -120, -160, seg(lt, tQ - 0.1, tQ + 0.3), 'amber'); stamp('STILL WAITING', 540, 1120, { color: 'coral', k: seg(lt, tW - 0.2, tW + 0.2), size: 52 }); } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing: the room in place, servers calm, a steady mint flow', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.4, 2.4, k), lerp(4.0, 3.2, k), lerp(7.4, 6.8, k)], l: [0, lerp(0.8, 0.4, k), lerp(-0.6, 2.6, k)], fov: lerp(46, 42, k) }; },
    update(lt) { placeCrowd(1); letIn(lt, 0.0, 0.6, 9); seats(16); },
    overlay(lt) { const tA = W('alive', 8); label('SITE ALIVE', V3(0.75, 2.0, -2.4), -60, -80, seg(lt, tA - 0.1, tA + 0.3), 'mint'); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(0) + W('opens', 0), 'thud', { db: -4 }); cue(cut(1) + W('choke', 1), 'thud', { db: -6 }); cue(cut(2) + W('waiting', 2), 'slide', { db: -6, dur: 0.8 });
  cue(cut(4) + W('first', 4), 'pop', { db: -6 }); cue(cut(5) + W('raffle', 5), 'sparkle', { db: -8 }); cue(cut(6) + W('seat', 6), 'thud', { db: -6 }); cue(cut(8) + W('alive', 8), 'pop', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
