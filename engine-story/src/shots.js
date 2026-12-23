// WHAT IS CACHING? (Blueprint 3D). One world: phone (near) → cache (middle) → database (far), joined by a glowing track.
// The camera never cuts; each shot moves it. Times come from the voice: cut(i) = just before line i, Wd('word', i) = a word.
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

  // ── the world ──────────────────────────────────────────────────────────
  const Wd0 = K.world(E, { fog: [7, 22] }), scene = Wd0.scene;
  const PH = K.phone({ h: 1.5 }); PH.group.position.set(-0.35, 0.95, 2.6); PH.group.rotation.y = 0.22; scene.add(PH.group);
  const pad = K.slab({ w: 1.3, h: 0.08, d: 0.9, r: 0.05, edge: 'mint', edgeK: 0.9 }); pad.position.set(-0.35, 0.04, 2.6); scene.add(pad);
  const DB = K.dbStack({ disks: 5, r: 0.8, dh: 0.32, accent: 'coral' }); DB.group.position.set(-0.2, 0, -3.6); scene.add(DB.group);
  const dbBase = K.slab({ w: 2.1, h: 0.08, d: 2.1, r: 0.08, edge: 'coral', edgeK: 0.8 }); dbBase.position.set(-0.2, 0.04, -3.6); scene.add(dbBase);
  const CA = K.glassBox({ s: 0.95, accent: 'violet' }); scene.add(CA.group);
  const caBase = K.slab({ w: 1.25, h: 0.08, d: 1.25, r: 0.06, edge: 'violet', edgeK: 1.0 }); caBase.position.set(0.15, 0.04, 0); scene.add(caBase);
  const CAPOS = V3(0.15, 0.62, 0);
  // the 3x3 slots inside the cache (copies live here)
  const slots = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const b = K.block({ s: 0.17, color: 'amber', k: 0.8 }); b.position.set((c - 1) * 0.25, (1 - r) * 0.25, 0); CA.group.add(b); slots.push(b); }
  // the track: phone → through the cache → database
  const P = K.path([[-0.32, 1.05, 2.45], [-0.12, 1.0, 1.35], [0.15, 0.62, 0], [0.08, 1.05, -1.45], [-0.2, 1.45, -2.72]], { color: 'cyan', k: 0.22, r: 0.01, smooth: true });
  scene.add(P.group);
  let kC = 0, best = 1e9; for (let i = 0; i <= 400; i++) { const d = P.at(i / 400).distanceTo(CAPOS); if (d < best) { best = d; kC = i / 400; } }
  // the request orbs (a pool) and the data cube that comes back
  const ORBS = Array.from({ length: 30 }, () => { const o = K.orb({ color: 'mint', r: 0.06 }); scene.add(o); return o; });
  const DATA = K.block({ s: 0.17, color: 'amber', k: 0.7 }); scene.add(DATA);
  const NEWDATA = K.block({ s: 0.2, color: 'mint', k: 1.0 }); scene.add(NEWDATA);
  // a crowd of phones (the million users)
  const crowdN = 260, crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.24, 0.02), new THREE.MeshStandardMaterial({ color: '#0E1219', emissive: C.mint, emissiveIntensity: 0.45 }), crowdN);
  const cpos = []; for (let i = 0; i < crowdN; i++) { let x, z, n = 0; do { x = (rnd(i * 7 + n) - 0.5) * 7; z = 1.0 + rnd(i * 13 + 99 + n) * 4.2; n++; } while (Math.abs(x + 0.35) < 0.9 && z > 1.8 && z < 3.4 && n < 50); cpos.push([x, z, rnd(i + 7)]); }
  scene.add(crowd);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3();
  function setCrowd(k) { for (let i = 0; i < crowdN; i++) { const [x, z, r] = cpos[i], a = eob(seg(k, r * 0.6, r * 0.6 + 0.4)); SC.set(a, a, a); M4.compose(V3(x, 0.14 * a, z), Q.setFromEuler(new THREE.Euler(0, 0.3, 0)), SC); crowd.setMatrixAt(i, M4); } crowd.instanceMatrix.needsUpdate = true; crowd.visible = k > 0; }

  // ── the phone screen (a tiny app: a post loading) ───────────────────────
  const sc = PH.screen;
  function drawScreen({ load = 1, ver = 1, flash = 0, ms = '' } = {}) {
    const c = sc.ctx, w = sc.w, h = sc.h; c.clearRect(0, 0, w, h);
    c.fillStyle = '#0B0F17'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#E7ECF5'; c.font = '700 30px Mono, monospace'; c.fillText('9:41', 34, 52);
    c.fillStyle = '#1A2130'; c.beginPath(); c.roundRect(30, 90, w - 60, 70, 18); c.fill();
    c.fillStyle = '#8A93A6'; c.font = '700 26px Mono, monospace'; c.fillText('feed', 56, 135);
    const card = (y, a) => {
      c.globalAlpha = a; c.fillStyle = '#141A26'; c.beginPath(); c.roundRect(30, y, w - 60, 520, 26); c.fill();
      c.fillStyle = ver === 1 ? C.amber : C.mint; c.beginPath(); c.arc(84, y + 62, 30, 0, 7); c.fill();
      c.fillStyle = '#E7ECF5'; c.font = '900 30px Inter'; c.fillText('@dev_riya', 130, y + 56);
      c.fillStyle = '#8A93A6'; c.font = '700 22px Mono, monospace'; c.fillText(ver === 1 ? 'post v1' : 'post v2', 130, y + 88);
      const g = c.createLinearGradient(0, y + 120, 0, y + 400); g.addColorStop(0, ver === 1 ? '#3A2A10' : '#0F3A2A'); g.addColorStop(1, '#141A26');
      c.fillStyle = g; c.beginPath(); c.roundRect(54, y + 120, w - 108, 280, 18); c.fill();
      c.fillStyle = ver === 1 ? C.amber : C.mint; c.font = '900 64px Inter'; c.textAlign = 'center'; c.fillText(ver === 1 ? 'v1' : 'v2', w / 2, y + 285); c.textAlign = 'left';
      c.fillStyle = '#2A3245'; c.fillRect(54, y + 430, w - 200, 18); c.fillRect(54, y + 464, w - 280, 18); c.globalAlpha = 1;
    };
    if (load < 1) {
      c.strokeStyle = '#2A3245'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, 520, 46, 0, 7); c.stroke();
      c.strokeStyle = C.mint; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, 520, 46, load * 30, load * 30 + 1.6); c.stroke();
      c.fillStyle = '#8A93A6'; c.font = '700 26px Mono, monospace'; c.textAlign = 'center'; c.fillText('loading…', w / 2, 620); c.textAlign = 'left';
    } else card(200, 1);
    if (ms) { c.fillStyle = flash > 0 ? C.mint : '#8A93A6'; c.font = '700 28px Mono, monospace'; c.textAlign = 'center'; c.fillText(ms, w / 2, h - 60); c.textAlign = 'left'; }
    if (flash > 0) { c.globalAlpha = flash * 0.35; c.fillStyle = C.mint; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    sc.update();
  }

  // ── per-frame state ────────────────────────────────────────────────────
  let caRise = 0;
  function dbHeat(k) { DB.rings.forEach((r, i) => { r.material.emissiveIntensity = 0.25 + k * (1.6 + 0.8 * Math.sin(i * 1.7 + k * 9)); }); dbBase.userData.outline.material.color.set(C.coral).multiplyScalar(0.4 + k); }
  const world = {
    scene, screenCam: cam,
    reset(t) {
      ORBS.forEach((o) => (o.visible = false)); DATA.visible = false; NEWDATA.visible = false; setCrowd(0);
      CA.group.visible = caRise > 0; slots.forEach((b) => { b.visible = caRise > 0; b.scale.setScalar(0.8); b.material.color.set('#151A24'); b.material.emissive.set(C.line); b.material.emissiveIntensity = 0.5; });
      P.show(0, 0); P.color('cyan'); dbHeat(0.35); DB.group.children.forEach((m) => { if (m.geometry && m.geometry.type === 'CylinderGeometry') m.rotation.y = t * 0.4; });
      PH.group.position.y = 0.95 + Math.sin(t * 1.3) * 0.02; drawScreen({ load: 1 });
    },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const setCache = (k) => { caRise = k; CA.group.visible = k > 0.001; CA.group.position.set(0.15, lerp(-0.6, 0.62, eob(k)), 0); CA.group.rotation.y = 0.5 + (1 - eo(k)) * 2 + 0.15; caBase.visible = true; caBase.userData.outline.material.color.set(C.violet).multiplyScalar(0.2 + 1.2 * k); };
  // an orb along the track from k0 to k1 as u goes 0..1
  const fly = (o, u, k0, k1, color = 'mint') => { if (u <= 0 || u >= 1) return; o.visible = true; K.setOrbColor(o, color); o.position.copy(P.at(lerp(k0, k1, u))); };
  const label = (text, p, dx, dy, k, color = 'white') => { const [x, y] = scr(p); callout(text, x + dx, y + dy, x, y, { k, color }); };
  const ms = (v) => v < 1 ? v.toFixed(4) : v.toFixed(v < 10 ? 2 : 0);

  // ── S01 HOOK: the app feels instant, the database is slow ───────────────
  add({ id: 'S01', at: cut(0), note: 'hook: CACHING title, orb flies, post appears instantly', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.1, 0.5, k), lerp(2.3, 2.9, k), lerp(5.6, 6.6, k)], l: [lerp(-0.3, -0.15, k), 0.7, lerp(0.4, -0.7, k)], fov: lerp(42, 46, k) }; },
    update(lt, d, t) {
      setCache(0); P.show(0, 1); const tSlow = Wd('slow', 0) - cut(0), tInst = Wd('instant', 0) - cut(0);
      fly(ORBS[0], seg(lt, 0, 1.4), 0, 1); dbHeat(0.35 + 0.65 * eo(seg(lt, tSlow - 0.1, tSlow + 0.3)));
      fly(ORBS[1], seg(lt, tInst - 0.5, tInst + 0.1), 1, 0, 'amber');
      const done = lt > tInst + 0.1; drawScreen({ load: done ? 1 : (lt * 0.7) % 1 * 0.99, ms: done ? 'loaded instantly' : '', flash: done ? 1 - seg(lt, tInst + 0.1, tInst + 0.6) : 0 });
    },
    overlay(lt, d) {
      const a = eo(seg(lt, 0, 0.35)), tSlow = Wd('slow', 0) - cut(0);
      ctx.save(); ctx.globalAlpha = a * (1 - seg(lt, d - 0.3, d)); ctx.textAlign = 'center'; ctx.font = '900 132px Inter'; ctx.letterSpacing = '-3px';
      ctx.shadowColor = hexA(C.violet, 0.6); ctx.shadowBlur = 40; ctx.fillStyle = C.white; ctx.fillText('CACHING', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.violet; ctx.fillText('HOW IT ACTUALLY WORKS', 540, 360); ctx.restore();
      label('DATABASE · SLOW', DB.group.position.clone().add(V3(-0.8, 0.9, 0)), -210, 60, seg(lt, tSlow - 0.15, tSlow + 0.35), 'coral');
    } });

  // ── S02 every request travels to the database (8 ms seek) ──────────────
  add({ id: 'S02', at: cut(1), note: 'tracking the orb to the database; readout ticks to 8 ms', chapter: { n: 1, title: 'The problem', sub: 'every request goes to the database' },
    chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(seg(lt, 0, d)); return { p: [lerp(1.5, 1.7, k), lerp(2.0, 2.6, k), lerp(4.6, -0.6, k)], l: [lerp(-0.2, -0.2, k), lerp(0.8, 0.9, k), lerp(0.8, -3.4, k)], fov: 42 }; },
    update(lt, d) {
      setCache(0); const tDb = Wd('database', 1) - cut(1), tMs = Wd('milliseconds', 1) - cut(1);
      const u = seg(lt, 0.2, tDb); P.show(0, eo(u)); fly(ORBS[0], u, 0, 1);
      dbHeat(0.35 + 0.65 * seg(lt, tDb, tDb + 0.4));
      DB.group.children.forEach((m) => { if (m.geometry && m.geometry.type === 'CylinderGeometry') m.rotation.y += lt > tDb ? (lt - tDb) * 6 : 0; });
      if (lt > tMs + 0.2) { DATA.visible = true; DATA.position.copy(P.at(1 - eo(seg(lt, tMs + 0.2, d + 0.6)) * 0.5)); DATA.rotation.set(lt, lt * 1.3, 0); }
      drawScreen({ load: (lt * 0.7) % 1 * 0.99 });
    },
    overlay(lt, d) {
      const tDb = Wd('database', 1) - cut(1), tSeek = Wd('seek', 1) - cut(1), tMs = Wd('milliseconds', 1) - cut(1);
      const v = 8 * eio(seg(lt, tDb, tMs + 0.3));
      readout('response time', ms(lt < tDb ? 0 : v), { unit: 'ms', color: v > 4 ? 'coral' : 'mint', k: seg(lt, 0.3, 0.7) });
      label('SPINNING DISK', DB.group.position.clone().add(V3(0.8, 0.9, 0)), 170, -170, seg(lt, tSeek - 0.5, tSeek), 'coral');
      label('1 SEEK ≈ 8 ms', DB.group.position.clone().add(V3(-0.8, 0.5, 0)), -150, 130, seg(lt, tMs - 0.3, tMs + 0.2), 'coral');
    } });

  // ── S03 a million users ask for the same post ──────────────────────────
  add({ id: 'S03', at: cut(2), note: 'crowd of phones appears, orbs flood the database', chapter: { n: 1, title: 'The problem', sub: 'every request goes to the database' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(4.4, 3.2, k), lerp(5.2, 6.2, k), lerp(7.5, 8.2, k)], l: [0, 0.3, lerp(0.2, -0.4, k)], fov: 44 }; },
    update(lt, d) {
      setCache(0); const tM = Wd('million', 2) - cut(2); setCrowd(seg(lt, tM - 0.3, tM + 0.9)); P.show(0, 1); P.color('coral');
      dbHeat(1);
      ORBS.forEach((o, i) => fly(o, ((lt - tM) * 0.9 + rnd(i) ) % 1 * (lt > tM ? 1 : 0), 0, 1, 'mint'));
      drawScreen({ load: (lt * 0.7) % 1 * 0.99 });
    },
    overlay(lt) {
      const tM = Wd('million', 2) - cut(2), tSame = Wd('same', 2) - cut(2);
      const v = lerp(8, 1240, eio(seg(lt, tM, tM + 2.2)));
      readout('response time', ms(v), { unit: 'ms', color: 'coral', k: 1 });
      callout('example: 1,000,000 users', 540, 1060, null, null, { k: seg(lt, tM, tM + 0.4), color: 'white' });
      label('SAME POST, AGAIN', DB.group.position.clone().add(V3(0, 1.8, 0)), 0, -80, seg(lt, tSame - 0.2, tSame + 0.3), 'coral');
    } });

  // ── S04 the cache rises between them ───────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'cache box rises from the floor, violet', chapter: { n: 2, title: 'The cache', sub: 'a fast copy, close to the app' },
    chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.6, 1.6, k), lerp(2.4, 1.5, k), lerp(4.2, 2.9, k)], l: [0.15, lerp(0.5, 0.62, k), 0], fov: 40 }; },
    update(lt, d) {
      const tC = Wd('cache', 3) - cut(3); setCache(seg(lt, tC - 0.3, tC + 0.6)); P.show(0, 1); dbHeat(0.5);
      const tM = Wd('memory', 3) - cut(3); slots.forEach((b, i) => { b.visible = true; b.material.emissive.set(lt > tM - 0.4 + i * 0.05 ? C.violet : C.line); b.material.emissiveIntensity = 0.45; });
    },
    overlay(lt) {
      const tC = Wd('cache', 3) - cut(3), tF = Wd('fast', 3) - cut(3), tM = Wd('memory', 3) - cut(3);
      label('CACHE', CAPOS.clone().add(V3(0.5, 0.5, 0)), 160, -150, seg(lt, tC + 0.2, tC + 0.6), 'violet');
      label('small + fast', CAPOS.clone().add(V3(-0.5, 0.2, 0)), -170, -60, seg(lt, tF - 0.2, tF + 0.2), 'white');
      label('lives in RAM', CAPOS.clone().add(V3(0.3, -0.45, 0.3)), 150, 150, seg(lt, tM - 0.2, tM + 0.2), 'violet');
    } });

  // ── S05 100 ns vs 8 ms: 80,000x ────────────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'speed race bars: RAM vs disk; 80,000x', chapter: { n: 2, title: 'The cache', sub: 'a fast copy, close to the app' },
    cam: (lt, d) => { const a = 0.5 + lt * 0.18; return { p: [0.15 + Math.sin(a) * 3.2, 1.6, Math.cos(a) * 3.2], l: [0.15, 0.55, 0], fov: 40 }; },
    update(lt) { setCache(1); P.show(0, 1); dbHeat(0.5); slots.forEach((b) => { b.visible = true; b.material.emissive.set(C.violet); b.material.emissiveIntensity = 0.45; }); },
    overlay(lt, d) {
      const tN = Wd('nanoseconds', 4) - cut(4), tE = Wd('eighty', 4) - cut(4);
      const k1 = seg(lt, 0.2, 0.6), k2 = seg(lt, 0.6, 1.0);
      ctx.save(); ctx.globalAlpha = clamp(k1 * 2) * (1 - seg(lt, d - 0.25, d));
      ctx.fillStyle = 'rgba(10,13,20,0.9)'; ctx.strokeStyle = '#2A3245'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(60, 880, 960, 300, 20); ctx.fill(); ctx.stroke();
      ctx.font = '700 26px Mono, monospace'; ctx.textAlign = 'left';
      const race = (y, lab, val, col, full, k) => { ctx.fillStyle = C.dim; ctx.fillText(lab, 90, y); ctx.fillStyle = '#1B2130'; ctx.fillRect(90, y + 18, 820, 30); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.fillRect(90, y + 18, Math.max(6, 820 * full * eo(k)), 30); ctx.shadowBlur = 0; ctx.fillStyle = col; ctx.textAlign = 'right'; ctx.fillText(val, 990, y); ctx.textAlign = 'left'; };
      race(940, 'RAM (CACHE)', '100 ns', C.mint, 1 / 80000, seg(lt, 0.3, tN));
      race(1060, 'DISK SEEK', '8,000,000 ns', C.coral, 1, seg(lt, 0.7, tN + 0.6));
      ctx.restore();
      bigNum('80,000×', 540, 620, { size: 180, color: 'mint', k: seg(lt, tE - 0.1, tE + 0.5) * (1 - seg(lt, d - 0.25, d)), sub: 'FASTER THAN ONE DISK SEEK' });
    } });

  // ── S06 first request: a miss → read DB → save a copy ──────────────────
  add({ id: 'S06', at: cut(5), note: 'orb hits cache: MISS, continues to DB, amber copy lands in a slot', chapter: { n: 3, title: 'Hit or miss', sub: 'check the cache first' },
    chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(3.4, 3.6, k), lerp(2.8, 3.4, k), lerp(4.2, 2.2, k)], l: [0, 0.8, lerp(0.3, -1.6, k)], fov: 46 }; },
    update(lt, d) {
      setCache(1); P.show(0, 1); dbHeat(0.5);
      const tMiss = Wd('miss', 5) - cut(5), tDb = Wd('database', 5) - cut(5), tCopy = Wd('copy', 5) - cut(5);
      slots.forEach((b) => { b.visible = true; b.material.emissive.set(C.violet); b.material.emissiveIntensity = 0.45; });
      fly(ORBS[0], seg(lt, tMiss - 0.9, tMiss), 0, kC);
      fly(ORBS[0], seg(lt, tMiss + 0.05, tDb + 0.2), kC, 1, 'coral');
      if (lt > tDb + 0.2) { DATA.visible = true; const u = eo(seg(lt, tDb + 0.2, tCopy)); DATA.position.copy(P.at(lerp(1, kC, u))); DATA.rotation.set(lt, lt, 0); dbHeat(1); }
      if (lt > tCopy) { DATA.visible = false; const b = slots[4]; b.visible = true; b.scale.setScalar(0.8 + 0.2 * eob(seg(lt, tCopy, tCopy + 0.4))); b.material.emissive.set(C.amber); b.material.emissiveIntensity = 0.9; }
      CA.edges.material.color.set(lt > tMiss && lt < tMiss + 0.6 ? C.coral : C.violet).multiplyScalar(1.6);
      drawScreen({ load: lt > tCopy + 0.3 ? 1 : (lt * 0.7) % 1 * 0.99 });
    },
    overlay(lt) {
      const tMiss = Wd('miss', 5) - cut(5), tCopy = Wd('copy', 5) - cut(5);
      const [x, y] = scr(CAPOS.clone().add(V3(0, 0.75, 0)));
      stamp('MISS', x, y - 40, { color: 'coral', k: seg(lt, tMiss - 0.05, tMiss + 0.5) * (1 - seg(lt, tMiss + 1.6, tMiss + 1.9)) });
      label('COPY SAVED', CAPOS.clone().add(V3(0.4, 0, 0.3)), 170, 120, seg(lt, tCopy, tCopy + 0.35), 'amber');
      readout('response time', lt > tCopy ? '8.00' : '—', { unit: 'ms', color: 'coral', k: seg(lt, 0.2, 0.5) });
    } });

  // ── S07 every request after that: a hit, straight from memory ──────────
  add({ id: 'S07', at: cut(6), note: 'orbs bounce off the cache: HIT; DB goes quiet', chapter: { n: 3, title: 'Hit or miss', sub: 'check the cache first' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-2.4, -1.8, k), lerp(2.2, 1.7, k), lerp(4.6, 3.4, k)], l: [0, 0.7, lerp(1.3, 0.8, k)], fov: 42 }; },
    update(lt, d) {
      setCache(1); P.show(0, kC); const tHit = Wd('hit', 6) - cut(6);
      slots[4].visible = true; slots[4].material.emissiveIntensity = 0.9;
      dbHeat(0.35 * (1 - seg(lt, tHit, tHit + 1.2)) + 0.05);
      for (let i = 0; i < 10; i++) { const st = tHit - 1.0 + i * 0.33, u = seg(lt, st, st + 0.5); if (u > 0 && u < 1) { const g = u < 0.5 ? u * 2 : 2 - u * 2; fly(ORBS[i], 0.001 + g * 0.998, 0, kC, u < 0.5 ? 'mint' : 'amber'); } }
      drawScreen({ load: 1, ms: lt > tHit ? '0.0001 ms' : '', flash: lt > tHit ? (Math.sin(lt * 9) > 0.6 ? 0.4 : 0) : 0 });
      CA.edges.material.color.set(lt > tHit && lt < tHit + 0.6 ? C.mint : C.violet).multiplyScalar(1.6);
    },
    overlay(lt) {
      const tHit = Wd('hit', 6) - cut(6), tMem = Wd('memory', 6) - cut(6);
      const [x, y] = scr(CAPOS.clone().add(V3(0, 0.75, 0)));
      stamp('HIT', x, y - 40, { color: 'mint', k: seg(lt, tHit - 0.05, tHit + 0.5) });
      readout('response time', lt > tHit ? '0.0001' : '8.00', { unit: 'ms', color: lt > tHit ? 'mint' : 'coral', k: 1 });
      label('DATABASE: RESTING', DB.group.position.clone().add(V3(0, 1.7, 0)), 0, -70, seg(lt, tMem - 0.2, tMem + 0.3), 'dim');
    } });

  // ── S08 the catch: the data changes, the copy is stale ─────────────────
  add({ id: 'S08', at: cut(7), note: 'DB gets v2 (mint); cache still holds v1; STALE', chapter: { n: 4, title: 'The catch', sub: 'copies can lie' },
    chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.0, k), lerp(3.4, 3.0, k), lerp(3.6, 3.0, k)], l: [0, 0.95, -1.7], fov: 46 }; },
    update(lt, d) {
      setCache(1); P.show(0, kC); dbHeat(0.3);
      const tCh = Wd('changes', 7) - cut(7), tSt = Wd('stale', 7) - cut(7);
      slots[4].visible = true; slots[4].material.emissiveIntensity = 0.9;
      NEWDATA.visible = lt > tCh - 0.3; NEWDATA.position.set(-0.2, 1.6 + 0.2 * (1 - eob(seg(lt, tCh - 0.3, tCh + 0.3))) + 0.05 * Math.sin(lt * 3), -3.6); NEWDATA.rotation.y = lt; NEWDATA.scale.setScalar(2.2);
      slots[4].material.emissive.set(lt > tSt ? (Math.sin(lt * 10) > 0 ? C.coral : C.amber) : C.amber);
      drawScreen({ load: 1, ver: 1 });
    },
    overlay(lt) {
      const tCh = Wd('changes', 7) - cut(7), tSt = Wd('stale', 7) - cut(7);
      label('DB NOW: v2', V3(-0.2, 1.9, -3.6), 120, -90, seg(lt, tCh, tCh + 0.4), 'mint');
      label('CACHE STILL: v1', CAPOS.clone().add(V3(0.3, 0.1, 0.3)), 200, 110, seg(lt, tSt - 0.6, tSt - 0.2), 'amber');
      const [x, y] = scr(CAPOS.clone().add(V3(0, 0.75, 0)));
      stamp('STALE', x, y - 50, { color: 'coral', k: seg(lt, tSt - 0.05, tSt + 0.5) });
    } });

  // ── S09 TTL, then LRU eviction ─────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'TTL ring runs out on the copy; cache fills; least recently used block ejected', chapter: { n: 4, title: 'The catch', sub: 'copies can lie' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 0.5, k), lerp(1.3, 1.1, k), lerp(2.6, 2.3, k)], l: [0.15, 0.62, 0], fov: lerp(40, 44, k) }; },
    update(lt, d) {
      setCache(1); P.show(0, kC); dbHeat(0.3);
      const tEx = Wd('expiry', 8) - cut(8), tFill = Wd('fills', 8) - cut(8), tUsed = Wd('used', 8) - cut(8), tOut = Wd('out', 8) - cut(8);
      const b4 = slots[4]; const exp = seg(lt, tEx + 0.6, tFill - 0.3);
      b4.visible = exp < 1; b4.scale.setScalar(1 - eo(seg(exp, 0.85, 1)) * 0.99); b4.material.emissive.set(C.amber);
      slots.forEach((b, i) => { if (i === 4 && exp < 1) return; const st = tFill - 0.2 + i * 0.09; if (lt > st) { b.visible = true; b.scale.setScalar(eob(seg(lt, st, st + 0.3))); b.material.emissive.set(i === 0 ? C.dim : C.amber); b.material.emissiveIntensity = i === 0 ? 0.4 : 1.3; } });
      if (lt > tOut - 0.15) { const b = slots[0], u = eo(seg(lt, tOut - 0.15, tOut + 0.7)); b.position.set(-0.25 - u * 1.6, 0.25 + u * 1.1 - u * u * 1.5, u * 1.2); b.rotation.set(u * 6, u * 4, 0); b.material.emissive.set(C.coral); b.material.emissiveIntensity = 0.85; }
      else slots[0].position.set(-0.25, 0.25, 0), slots[0].rotation.set(0, 0, 0);
    },
    overlay(lt) {
      const tEx = Wd('expiry', 8) - cut(8), tFill = Wd('fills', 8) - cut(8), tUsed = Wd('used', 8) - cut(8);
      const exp = seg(lt, tEx + 0.6, tFill - 0.3);
      if (lt > tEx - 0.2 && exp < 1) {
        const [x, y] = scr(CAPOS.clone()); const a = eo(seg(lt, tEx - 0.2, tEx + 0.2));
        ctx.save(); ctx.globalAlpha = a; ctx.lineWidth = 8; ctx.strokeStyle = '#232A3A'; ctx.beginPath(); ctx.arc(x, y, 92, 0, 7); ctx.stroke();
        ctx.strokeStyle = C.amber; ctx.shadowColor = C.amber; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(x, y, 92, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - exp)); ctx.stroke(); ctx.restore();
        callout(`TTL ${Math.ceil(60 * (1 - exp))}s`, x + 230, y - 120, x + 70, y - 60, { k: a, color: 'amber' });
      }
      label('CACHE FULL', CAPOS.clone().add(V3(0, 0.6, 0)), 0, -110, seg(lt, tFill + 0.6, tFill + 1.0), 'violet');
      if (lt > tUsed - 1.2) label('LEAST RECENTLY USED', CAPOS.clone().add(V3(-0.25, 0.25, 0)), -120, -230, seg(lt, tUsed - 1.2, tUsed - 0.8), 'coral');
    } });

  // ── S10 the loop: the database is still slow; the app stopped asking ───
  add({ id: 'S10', at: cut(9), note: 'back to the hook framing: hits bounce off the cache, DB dark', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.5, -0.1, k), lerp(2.9, 2.3, k), lerp(6.6, 5.6, k)], l: [lerp(-0.15, -0.3, k), 0.7, lerp(-0.7, 0.4, k)], fov: lerp(46, 42, k) }; },
    update(lt, d) {
      setCache(1); P.show(0, kC); slots.forEach((b, i) => { b.visible = i !== 0; b.material.emissive.set(C.amber); b.material.emissiveIntensity = 0.8; });
      const tSlow = Wd('slow', 9) - cut(9); dbHeat(0.6 * (1 - seg(lt, tSlow + 0.6, tSlow + 1.6)));
      for (let i = 0; i < 12; i++) { const st = 0.2 + i * 0.3, u = seg(lt, st, st + 0.45); if (u > 0 && u < 1) { const g = u < 0.5 ? u * 2 : 2 - u * 2; fly(ORBS[i], 0.001 + g * 0.998, 0, kC, u < 0.5 ? 'mint' : 'amber'); } }
      drawScreen({ load: 1, ms: '0.0001 ms', flash: 0 });
    },
    overlay(lt) {
      const tSlow = Wd('slow', 9) - cut(9), tAsk = Wd('asking', 9) - cut(9);
      label('STILL SLOW', DB.group.position.clone().add(V3(-0.8, 0.9, 0)), -190, 60, seg(lt, tSlow - 0.2, tSlow + 0.3) * (1 - seg(lt, tAsk, tAsk + 0.4)), 'coral');
    } });

  // sound: a soft whoosh on every camera move, pops on the stamps, a tock when a readout lands
  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(Wd('miss', 5), 'pop', { db: -4 }); cue(Wd('hit', 6), 'pop', { db: -4 }); cue(Wd('stale', 7), 'thud', { db: -6 });
  cue(Wd('cache', 3), 'slide', { db: -6, dur: 0.8 }); cue(Wd('eighty', 4), 'sparkle', { db: -6 }); cue(Wd('out', 8), 'zip', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 4 };
}
