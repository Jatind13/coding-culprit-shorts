// WHY UBER SPLITS CITIES INTO HEXAGONS (Blueprint 3D). One world: a city floor tiled with hexagon cells (riders amber,
// drivers mint), a square-grid patch for comparison (appears beside it), and a small globe for the pentagon catch.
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
  const scene = K.world(E, { fog: [8, 22] }).scene;
  const R = 0.2, RAD = 6, CELLS = [];
  for (let q = -RAD; q <= RAD; q++) for (let r = -RAD; r <= RAD; r++) { const s = -q - r; if (Math.abs(s) > RAD) continue; CELLS.push({ q, r, x: R * Math.sqrt(3) * (q + r / 2), z: R * 1.5 * r, ring: Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) }); }
  const hexGeo = new THREE.CylinderGeometry(R * 0.93, R * 0.93, 1, 6); hexGeo.translate(0, 0.5, 0);
  const hexMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0.15 });
  const hexes = new THREE.InstancedMesh(hexGeo, hexMat, CELLS.length); hexes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CELLS.length * 3), 3); scene.add(hexes);
  const rimGeo = new THREE.EdgesGeometry(new THREE.CylinderGeometry(R * 0.93, R * 0.93, 0.001, 6));
  const rims = CELLS.map((c) => { const l = new THREE.LineSegments(rimGeo, new THREE.LineBasicMaterial({ color: C.cyan, transparent: true, opacity: 0.35 })); l.position.set(c.x, 0.03, c.z); scene.add(l); return l; });
  const DEM = CELLS.map((c, i) => Math.max(0, 0.9 * Math.exp(-((c.x - 0.35) ** 2 + (c.z + 0.2) ** 2) / 0.6) + 0.25 * rnd(i * 5) - 0.1));
  const CARS = Array.from({ length: 14 }, (_, i) => { const b = K.block({ s: 0.07, color: 'mint', k: 0.9 }); scene.add(b); const c = CELLS[Math.floor(rnd(i * 17 + 3) * CELLS.length)]; b.userData.c = c; return b; });
  const RIDERS = Array.from({ length: 18 }, (_, i) => { const o = K.orb({ color: 'amber', r: 0.03, halo: 2.4 }); scene.add(o); o.userData.c = CELLS[Math.floor(rnd(i * 29 + 7) * CELLS.length)]; return o; });
  // square patch (comparison) — floats in front-left when shown
  const SQ = new THREE.Group(); scene.add(SQ); const sq = 0.34;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const t = K.slab({ w: sq * 0.92, h: 0.06, d: sq * 0.92, r: 0.02, color: '#151B27', edge: i || j ? 'cyan' : 'mint', edgeK: 0.8 }); t.position.set(i * sq, 0.03, j * sq); SQ.add(t); }
  const SQL = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const diag = i && j; const p = K.path([[0, 0.12, 0], [i * sq / 2, 0.2, j * sq / 2], [i * sq, 0.12, j * sq]], { color: diag ? 'coral' : 'cyan', k: 0.0, r: 0.009 }); p.base.visible = false; p.userData = { diag }; SQ.add(p.group); SQL.push(p); }
  SQ.position.set(0, 0.6, 1.9);
  // hex neighbour lines from the centre cell
  const NB = CELLS.filter((c) => c.ring === 1).map((c) => { const p = K.path([[0, 0.15, 0], [c.x / 2, 0.22, c.z / 2], [c.x, 0.15, c.z]], { color: 'mint', k: 0.0, r: 0.009 }); p.base.visible = false; scene.add(p.group); return p; });
  // globe for the catch
  const GLOBE = new THREE.Group(); GLOBE.position.set(0, 1.25, 0); scene.add(GLOBE);
  const gs = new THREE.Mesh(new THREE.SphereGeometry(0.7, 48, 32), new THREE.MeshStandardMaterial({ color: '#121A2A', roughness: 0.9, metalness: 0 })); GLOBE.add(gs);
  const gw = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.705, 3)), new THREE.LineBasicMaterial({ color: C.cyan, transparent: true, opacity: 0.35 })); GLOBE.add(gw);
  const PENT = new THREE.IcosahedronGeometry(0.71, 0).attributes.position; const pv = []; for (let i = 0; i < PENT.count; i++) { const v = V3(PENT.getX(i), PENT.getY(i), PENT.getZ(i)); if (!pv.some((u) => u.distanceTo(v) < 0.01)) pv.push(v); }
  const PENTS = pv.map((v) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.09, 5), new THREE.MeshBasicMaterial({ color: C.coral, toneMapped: false, side: THREE.DoubleSide })); m.position.copy(v.clone().multiplyScalar(1.01)); m.lookAt(v.clone().multiplyScalar(2)); GLOBE.add(m); return m; });
  // aperture-7 overlay: one big hex outline + 7 small rotated outlines
  const AP = new THREE.Group(); AP.position.set(0, 0.25, 0); scene.add(AP);
  const hexLine = (r, rot, col, op = 1) => { const pts = []; for (let i = 0; i <= 6; i++) { const a = rot + i * Math.PI / 3; pts.push(V3(Math.cos(a) * r, 0, Math.sin(a) * r)); } return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op, toneMapped: false })); };
  const BIGR = 0.9, SMR = BIGR / Math.sqrt(7), tw = Math.atan(Math.sqrt(3) / 5);
  AP.add(hexLine(BIGR, 0, C.violet)); const smalls = [V3(0, 0, 0)]; for (let i = 0; i < 6; i++) { const a = tw + Math.PI / 6 + i * Math.PI / 3; smalls.push(V3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(SMR * Math.sqrt(3))); }
  const SMALL = smalls.map((p, i) => { const l = hexLine(SMR, tw, i ? C.amber : C.mint); l.position.copy(p).setY(0.02); AP.add(l); return l; });

  // ── per-frame state ────────────────────────────────────────────────────
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color();
  const setHex = ({ h = 0, hi = null, lift = 0 } = {}) => CELLS.forEach((c, i) => { const hh = 0.04 + DEM[i] * h + (hi && hi(c) ? lift : 0); M4.compose(V3(c.x, 0, c.z), Q, V3(1, hh, 1)); hexes.setMatrixAt(i, M4);
    const v = DEM[i] * h; col.set(hi && hi(c) ? C.mint : v > 0.5 ? C.coral : v > 0.25 ? C.amber : '#1A2130'); if (!(hi && hi(c)) && v <= 0.25) col.multiplyScalar(1); else col.multiplyScalar(0.75); hexes.setColorAt(i, col); rims[i].position.y = hh + 0.002; });
  const finish = () => { hexes.instanceMatrix.needsUpdate = true; hexes.instanceColor.needsUpdate = true; };
  const world = {
    scene,
    reset(t) { setHex(); finish(); hexes.visible = true; rims.forEach((r) => (r.visible = true)); SQ.visible = false; SQL.forEach((p) => p.show(0, 0)); NB.forEach((p) => p.show(0, 0)); GLOBE.visible = false; AP.visible = false;
      CARS.forEach((b, i) => { b.visible = true; const c = b.userData.c; b.position.set(c.x + Math.sin(t * 0.6 + i) * 0.05, 0.09, c.z + Math.cos(t * 0.5 + i) * 0.05); }); RIDERS.forEach((o, i) => { o.visible = true; const c = o.userData.c; o.position.set(c.x, 0.12 + Math.sin(t * 2 + i) * 0.01, c.z); }); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const hideActors = () => { CARS.forEach((b) => (b.visible = false)); RIDERS.forEach((o) => (o.visible = false)); };

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: drone over the hexagon city with cars + riders; HEXAGONS title', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d), a = -0.4 + k * 0.5; return { p: [Math.sin(a) * 3.6, lerp(3.8, 3.2, k), Math.cos(a) * 3.6], l: [0, 0, 0], fov: 46 }; },
    update(lt) { const tS = W('squares', 0); setHex({ h: 0 }); finish(); },
    overlay(lt, d) {
      const a = eo(seg(lt, 0, 0.3)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 118px Inter'; ctx.letterSpacing = '-3px'; ctx.shadowColor = hexA(C.mint, 0.5); ctx.shadowBlur = 36; ctx.fillStyle = C.white; ctx.fillText('HEXAGONS', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.mint; ctx.fillText('WHY NOT SQUARES?', 540, 360); ctx.restore();
    } });

  // ── S02 buckets: count per cell → surge ────────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'cells extrude by demand (illustration); hot cells coral', chapter: { n: 1, title: 'Buckets', sub: 'count per cell' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.6, 2.2, k), lerp(2.4, 2.2, k), lerp(2.6, 2.4, k)], l: [0.2, 0.2, -0.1], fov: 46 }; },
    update(lt) { const tC = W('counted', 1); setHex({ h: eio(seg(lt, tC - 0.4, tC + 1.2)) * 1.1 }); finish(); CARS.forEach((b, i) => { const c = b.userData.c, ci = CELLS.indexOf(c); b.position.y = 0.09 + DEM[ci] * 1.1 * eio(seg(lt, tC - 0.4, tC + 1.2)); }); RIDERS.forEach((o) => { const ci = CELLS.indexOf(o.userData.c); o.position.y = 0.12 + DEM[ci] * 1.1 * eio(seg(lt, tC - 0.4, tC + 1.2)); }); },
    overlay(lt) { const tS = W('surge', 1); label('high demand · few drivers', V3(0.35, 1.0, -0.2), 0, -200, seg(lt, tS - 0.2, tS + 0.2), 'coral'); readout('per cell', 'riders vs drivers', { color: 'amber', k: seg(lt, 0.8, 1.2) }); stamp('SURGE', 700, 640, { color: 'coral', k: seg(lt, tS, tS + 0.3), size: 64 }); } });

  // ── S03 squares: two distances ─────────────────────────────────────────
  add({ id: 'S03', at: cut(2), note: 'a 3x3 square patch floats up: side neighbours (cyan, short) vs corner neighbours (coral, long)', chapter: { n: 2, title: 'Neighbours', sub: 'squares vs hexagons' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.2, 0.0, k), lerp(2.6, 2.8, k), lerp(3.4, 3.2, k)], l: [0, 0.6, 1.9], fov: 40 }; },
    update(lt) { hideActors(); SQ.visible = true; SQ.position.y = lerp(0.2, 0.6, eo(seg(lt, 0, 0.5))); const tSd = W('side', 2), tCo = W('corner', 2); SQL.forEach((p) => p.show(0, p.userData.diag ? seg(lt, tCo - 0.2, tCo + 0.4) : seg(lt, tSd - 0.2, tSd + 0.4))); },
    overlay(lt) { const tT = W('two', 2); stamp('2 DISTANCES', 540, 520, { color: 'coral', k: seg(lt, tT - 0.1, tT + 0.3), size: 58 }); label('side', SQ.position.clone().add(V3(sq, 0.1, 0)), 120, -60, seg(lt, W('side', 2), W('side', 2) + 0.3), 'cyan'); label('corner', SQ.position.clone().add(V3(sq, 0.1, -sq)), 120, -120, seg(lt, W('corner', 2), W('corner', 2) + 0.3), 'coral'); } });

  // ── S04 hexagon: six equal neighbours ──────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'centre hex lifts; six mint lines of equal length to its neighbours', chapter: { n: 2, title: 'Neighbours', sub: 'squares vs hexagons' },
    cam: (lt, d) => { const k = eio(lt / d), a = 0.2 + lt * 0.1; return { p: [Math.sin(a) * 1.9, lerp(2.4, 2.2, k), Math.cos(a) * 1.9], l: [0, 0.1, 0], fov: 42 }; },
    update(lt) { hideActors(); const tS = W('six', 3); setHex({ hi: (c) => c.ring === 0, lift: 0.06 }); finish(); NB.forEach((p, i) => p.show(0, seg(lt, tS - 0.3 + i * 0.08, tS + 0.2 + i * 0.08))); },
    overlay(lt) { const tSm = W('same', 3); stamp('1 DISTANCE', 540, 520, { color: 'mint', k: seg(lt, tSm - 0.1, tSm + 0.3), size: 58 }); } });

  // ── S05 rings → rough circle ───────────────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'ring 1 then ring 2 light up around a rider: a rough circle', chapter: { n: 2, title: 'Neighbours', sub: 'squares vs hexagons' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, 0.2, k), lerp(3.4, 3.8, k), lerp(2.0, 1.6, k)], l: [0, 0, 0], fov: 44 }; },
    update(lt) { const t1 = W('ring', 4), t2 = W('another', 4); hideActors(); RIDERS[0].visible = true; RIDERS[0].position.set(0, 0.16, 0); setHex({ hi: (c) => c.ring === 0 || (c.ring === 1 && lt > t1) || (c.ring === 2 && lt > t2), lift: 0.03 }); finish(); },
    overlay(lt) { const tC = W('circle', 4); const [x, y] = scr(V3(0, 0.1, 0)); if (seg(lt, tC - 0.2, tC + 0.3) > 0) { ctx.save(); ctx.globalAlpha = seg(lt, tC - 0.2, tC + 0.3); ctx.setLineDash([12, 10]); ctx.strokeStyle = C.white; ctx.lineWidth = 4; const [x2, y2] = scr(V3(R * Math.sqrt(3) * 2.4, 0.1, 0)); ctx.beginPath(); ctx.ellipse(x, y, Math.abs(x2 - x), Math.abs(x2 - x) * 0.8, 0, 0, 7); ctx.stroke(); ctx.restore(); } label('≈ circle around the rider', V3(0.6, 0.1, -0.5), -120, -200, seg(lt, tC - 0.1, tC + 0.3), 'white'); } });

  // ── S06 the catch: 12 pentagons ────────────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'the floor fades; a globe with a hex wireframe rises; 12 coral pentagons', chapter: { n: 3, title: 'The catch', sub: 'spheres aren’t flat' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, 0.2, k), lerp(2.2, 1.9, k), lerp(3.0, 2.8, k)], l: [0, 1.15, 0], fov: 44 }; },
    update(lt) { hideActors(); hexes.visible = false; rims.forEach((r) => (r.visible = false)); GLOBE.visible = true; const u = eob(seg(lt, 0, 0.7)); GLOBE.scale.setScalar(Math.max(0.001, u)); GLOBE.rotation.set(0.35, lt * 0.35, 0); const tP = W('pentagons', 5); const tO = W('only', 5); PENTS.forEach((m, i) => (m.visible = lt > tO + 0.6 + i * 0.12)); },
    overlay(lt) { const tP = W('pentagons', 5), tO = W('only', 5); label('only hexagons? impossible', V3(0.3, 1.9, 0), -120, -160, seg(lt, tO - 0.1, tO + 0.3) * (1 - seg(lt, tP - 0.7, tP - 0.4)), 'white'); bigNum('12', 540, 1170, { size: 120, color: 'coral', k: seg(lt, tP - 0.1, tP + 0.3), sub: 'PENTAGONS · EVERY LEVEL' }); } });

  // ── S07 seven children only roughly fit ────────────────────────────────
  add({ id: 'S07', at: cut(6), note: 'top-down: big violet hex outline with 7 smaller rotated outlines; the overhang is visible', chapter: { n: 3, title: 'The catch', sub: 'spheres aren’t flat' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [0.0, lerp(4.8, 4.4, k), lerp(1.3, 1.0, k)], l: [0, 0.25, 0], fov: 46 }; },
    update(lt) { hideActors(); setHex({ h: 0 }); finish(); hexes.visible = true; rims.forEach((r) => (r.visible = false)); AP.visible = false; },
    overlay(lt) { const tS = W('seven', 6), tR = W('roughly', 6);
      const poly = (cx, cz, r, rot, color, k, w = 6) => { if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = rot + i * Math.PI / 3, [x, y] = scr(V3(cx + Math.cos(a) * r, 0.25, cz + Math.sin(a) * r)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); };
      poly(0, 0, BIGR, 0, C.violet, seg(lt, 0, 0.4), 9); smalls.forEach((p, i) => poly(p.x, p.z, SMR, tw, i ? C.amber : C.mint, seg(lt, tS - 0.6 + i * 0.1, tS - 0.3 + i * 0.1), 5));
      label('pokes outside', V3(BIGR * 0.98, 0.25, 0.32), -260, 260, seg(lt, tR - 0.1, tR + 0.3), 'amber'); stamp('≈ CONTAINED', 540, 520, { color: 'amber', k: seg(lt, tR - 0.1, tR + 0.3), size: 58 }); } });

  // ── S08 loop ───────────────────────────────────────────────────────────
  add({ id: 'S08', at: cut(7), note: 'back to the hook framing; six neighbour lines on the centre cell', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d), a = 0.1 - k * 0.5; return { p: [Math.sin(a) * 3.4, lerp(3.2, 3.8, k), Math.cos(a) * 3.4], l: [0, 0, 0], fov: 46 }; },
    update(lt) { setHex({ hi: (c) => c.ring === 0, lift: 0.05 }); finish(); NB.forEach((p) => p.show(0, 1)); },
    overlay(lt) { const tSm = W('same', 7); label('same distance', V3(0, 0.25, 0), 160, -200, seg(lt, tSm - 0.1, tSm + 0.3), 'mint'); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(1) + W('surge', 1), 'thud', { db: -6 }); cue(cut(2) + W('two', 2), 'thud', { db: -8 }); cue(cut(3) + W('same', 3), 'sparkle', { db: -8 }); cue(cut(4) + W('circle', 4), 'pop', { db: -6 });
  cue(cut(5) + W('pentagons', 5), 'thud', { db: -6 }); cue(cut(6) + W('roughly', 6), 'pop', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
