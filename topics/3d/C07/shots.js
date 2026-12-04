// HOW SHAZAM KNOWS THE SONG (Blueprint 3D). One world: your phone (front-left), a 3D spectrogram terrain (middle:
// x = time, z = pitch, height = loudness) whose peaks become an amber star map, and a song library at the back
// (shelf strips with dot patterns). Violet = hash pairs, mint = the real match, coral = chance matches.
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
  const phone = K.phone({ h: 1.0 }); phone.group.position.set(-1.05, 0.75, 1.75); phone.group.rotation.set(-0.15, 0.4, 0); scene.add(phone.group);
  const RINGS = Array.from({ length: 3 }, () => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.008, 8, 48), new THREE.MeshBasicMaterial({ color: C.mint, transparent: true, toneMapped: false })); r.position.set(-1.05, 1.0, 1.75); r.rotation.y = 0.4; scene.add(r); return r; });
  // spectrogram terrain
  const NX = 26, NZ = 12, X0 = -1.15, X1 = 1.15, Z0 = -0.6, Z1 = 0.6, dx = (X1 - X0) / NX, dz = (Z1 - Z0) / NZ;
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(dx * 0.82, 1, dz * 0.82), new THREE.MeshStandardMaterial({ color: '#1A2234', emissive: C.cyan, emissiveIntensity: 0.1, roughness: 0.6 }), NX * NZ); scene.add(bars);
  const AMP = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) AMP.push(0.12 + 0.35 * rnd(i * 31 + j * 7) * rnd(i * 3 + j * 17 + 5));
  const PEAKS = []; for (let i = 1; i < NX; i += 2) { const j = Math.floor(rnd(i * 13 + 2) * NZ); PEAKS.push([i, j]); AMP[i * NZ + j] = 0.85 + 0.3 * rnd(i); }
  const cell = (i, j) => V3(X0 + (i + 0.5) * dx, 0, Z0 + (j + 0.5) * dz);
  const terr = new THREE.Group(); terr.position.set(0.15, 0.12, 0.2); terr.add(bars); scene.add(terr);
  const tBase = K.slab({ w: 2.6, h: 0.08, d: 1.5, r: 0.06, edge: 'cyan', edgeK: 0.6 }); tBase.position.set(0.15, 0.04, 0.2); scene.add(tBase);
  const POrbs = PEAKS.map(([i, j]) => { const o = K.orb({ color: 'amber', r: 0.045, halo: 2.6 }); terr.add(o); o.position.copy(cell(i, j)).setY(AMP[i * NZ + j] * 0.55 + 0.1); return o; });
  // hash pairs: each anchor pairs with the next two peaks
  const PAIRS = []; for (let a = 0; a < PEAKS.length - 2; a++) for (const b of [a + 1, a + 2]) { const p = POrbs[a].position, q = POrbs[b].position, m = p.clone().lerp(q, 0.5).add(V3(0, 0.25, 0)); const pp = K.path([[p.x, p.y, p.z], [m.x, m.y, m.z], [q.x, q.y, q.z]], { color: 'violet', k: 0.0, r: 0.0035 }); pp.base.visible = false; terr.add(pp.group); PAIRS.push(pp); }
  // song library: shelf strips at the back
  const LIB = V3(0.15, 0, -2.8), SN = 5, STRIP = [], DOTS = [];
  const shelf = K.slab({ w: 2.7, h: 0.08, d: 0.6, r: 0.05, edge: 'violet', edgeK: 0.6 }); shelf.position.set(LIB.x, 0.04, LIB.z); scene.add(shelf);
  for (let s = 0; s < SN; s++) { const y = 0.35 + s * 0.36, st = K.slab({ w: 2.5, h: 0.22, d: 0.1, r: 0.03, color: '#121826', edge: 'violet', edgeK: 0.4 }); st.position.set(LIB.x, y, LIB.z); scene.add(st); STRIP.push(st);
    const d = []; for (let n = 0; n < 16; n++) { const b = K.block({ s: 0.05, color: 'amber', k: 0.5 }); b.position.set(LIB.x - 1.15 + n * 0.15 + rnd(s * 50 + n) * 0.05, y + (rnd(s * 70 + n * 3) - 0.5) * 0.12, LIB.z + 0.07); scene.add(b); d.push(b); } DOTS.push(d); }
  const MATCH = 2, SAMPLE = new THREE.Group(); scene.add(SAMPLE);
  const sBar = K.slab({ w: 0.75, h: 0.26, d: 0.06, r: 0.03, color: '#0E1420', edge: 'mint', edgeK: 1.0 }); sBar.material.transparent = true; sBar.material.opacity = 0.85; SAMPLE.add(sBar);
  const SD = DOTS[MATCH].slice(6, 11).map((b) => { const o = K.block({ s: 0.05, color: 'mint', k: 1.0 }); o.userData.dx = b.position.x - DOTS[MATCH][6].position.x; o.userData.dy = b.position.y - STRIP[MATCH].position.y; SAMPLE.add(o); o.position.set(o.userData.dx - 0.3, o.userData.dy, 0.05); return o; });
  const FLY = Array.from({ length: 10 }, () => { const o = K.orb({ color: 'violet', r: 0.035, halo: 2.4 }); scene.add(o); return o; });

  // ── per-frame state ────────────────────────────────────────────────────
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const setTerrain = (rise, keepPeaks = 0) => { for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = AMP[i * NZ + j], isPeak = a > 0.8, h = Math.max(0.002, a * eio(clamp(rise * 1.4 - i / NX * 0.4)) * (1 - keepPeaks * (isPeak ? 0.97 : 1))); const p = cell(i, j); M4.compose(V3(p.x, h / 2, p.z), Q, V3(1, h, 1)); bars.setMatrixAt(i * NZ + j, M4); } bars.instanceMatrix.needsUpdate = true; };
  const peaks = (k) => POrbs.forEach((o, n) => { o.visible = k > n / POrbs.length; });
  const pairs = (k) => PAIRS.forEach((p, n) => p.show(0, clamp(k * PAIRS.length - n)));
  const libGlow = (cand = [], col = 'violet') => STRIP.forEach((s, i) => { const on = cand.includes(i); s.userData.outline && s.userData.outline.material.color.set(on ? C[col] : C.violet); DOTS[i].forEach((b) => (b.material.emissiveIntensity = on ? 0.9 : 0.35)); });
  const dot = (s, n, col, on) => { const b = DOTS[s][n]; b.material.emissive.set(on ? C[col] : C.amber); b.scale.setScalar(on ? 1.6 : 1); };
  const world = {
    scene,
    reset(t) { setTerrain(1, 1); peaks(1); pairs(0); FLY.forEach((o) => (o.visible = false)); SAMPLE.visible = false; libGlow([]); DOTS.forEach((d, s) => d.forEach((_, n) => dot(s, n, 'amber', false))); RINGS.forEach((r, i) => { const u = ((t * 0.8 + i / 3) % 1); r.scale.setScalar(0.5 + u * 1.6); r.material.opacity = (1 - u) * 0.7; }); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const sampleAt = (x, k = 1) => { SAMPLE.visible = k > 0.01; SAMPLE.position.set(x, STRIP[MATCH].position.y, LIB.z + 0.1 + (1 - eo(k)) * 0.6); };

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: phone listening (rings), live sound terrain behind; SHAZAM title', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.2, 0.6, k), lerp(1.8, 2.6, k), lerp(4.6, 5.0, k)], l: [lerp(-0.5, 0.0, k), 0.6, lerp(1.0, 0.3, k)], fov: 44 }; },
    update(lt) { setTerrain(0.5 + 0.5 * Math.abs(Math.sin(lt * 1.7)), 0); peaks(0); },
    overlay(lt, d) {
      const a = eo(seg(lt, 0, 0.3)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 124px Inter'; ctx.letterSpacing = '-3px'; ctx.shadowColor = hexA(C.cyan, 0.5); ctx.shadowBlur = 36; ctx.fillStyle = C.white; ctx.fillText('SHAZAM', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.cyan; ctx.fillText('HOW DOES IT KNOW?', 540, 360); ctx.restore();
      readout('listening', `0:0${Math.min(9, Math.floor(lt * 1.5))}`, { color: 'mint', k: seg(lt, 0.2, 0.5) });
    } });

  // ── S02 not waves: a spectrogram ───────────────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'terrain rises from flat: time → , pitch ↑ axes', chapter: { n: 1, title: 'Fingerprint', sub: 'turn sound into a map' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.2, k), lerp(2.2, 2.4, k), lerp(2.8, 2.6, k)], l: [0.15, 0.3, 0.2], fov: 46 }; },
    update(lt) { const tM = W('map', 1); setTerrain(seg(lt, tM - 0.5, tM + 1.2), 0); peaks(0); },
    overlay(lt) { const tT = W('time', 1), tP = W('pitch', 1), tS = W('spectrogram', 1);
      label('time →', V3(1.2, 0.15, 0.85), -60, 120, seg(lt, tT - 0.1, tT + 0.3), 'cyan'); label('pitch ↑', V3(-1.0, 0.15, -0.4), -60, -150, seg(lt, tP - 0.1, tP + 0.3), 'cyan');
      stamp('SPECTROGRAM', 540, 560, { color: 'cyan', k: seg(lt, tS - 0.1, tS + 0.3), size: 54 }); } });

  // ── S03 keep only the peaks: a star map ────────────────────────────────
  add({ id: 'S03', at: cut(2), note: 'everything sinks except the peaks; amber star map remains', chapter: { n: 1, title: 'Fingerprint', sub: 'turn sound into a map' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.2, 0.2, k), lerp(2.4, 3.4, k), lerp(2.6, 2.2, k)], l: [0.15, 0.4, 0.15], fov: 46 }; },
    update(lt) { const tP = W('peaks', 2); setTerrain(1, seg(lt, tP - 0.2, tP + 1.0)); peaks(seg(lt, tP - 0.4, tP + 0.4)); },
    overlay(lt) { const tN = W('noise', 2), tS = W('star', 2); label('peaks survive noise', POrbs[6].position.clone().add(terr.position), 60, -200, seg(lt, tN - 0.2, tN + 0.2), 'amber'); stamp('STAR MAP', 540, 1120, { color: 'amber', k: seg(lt, tS - 0.1, tS + 0.3), size: 58 }); } });

  // ── S04 pair peaks → hash ──────────────────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'violet arcs pair each anchor with nearby peaks; terminal shows one hash (example)', chapter: { n: 1, title: 'Fingerprint', sub: 'turn sound into a map' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.6, -1.0, k), lerp(2.2, 2.0, k), lerp(2.4, 2.2, k)], l: [0.0, 0.5, 0.1], fov: 44 }; },
    update(lt) { setTerrain(1, 1); peaks(1); const tP = W('pairs', 3); pairs(seg(lt, tP - 0.2, tP + 3.5)); },
    overlay(lt) { const tH = W('hash', 3);
      terminal([['peak A: 820 Hz', 'amber'], ['peak B: 1340 Hz   gap: 0.21 s', 'amber'], ['→ hash  7f3a91c2', 'violet']], 130, 360, 820, { k: seg(lt, tH - 1.6, tH - 1.2), typed: (lt - tH + 1.4) * 34 });
      label('example numbers', V3(1.0, 0.4, 0.8), -60, 120, seg(lt, tH - 0.6, tH - 0.2), 'white'); } });

  // ── S05 the catalogue, pre-hashed ──────────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'camera rises over the terrain to the song library; every strip lights its dots', chapter: { n: 2, title: 'Lookup', sub: 'match hashes, not sound' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.0, k), lerp(2.8, 2.0, k), lerp(1.6, 0.4, k)], l: [LIB.x, lerp(0.6, 1.0, k), lerp(-0.8, -2.8, k)], fov: 46 }; },
    update(lt) { setTerrain(1, 1); peaks(1); pairs(1); const tC = W('catalogue', 4); libGlow(seg(lt, tC - 0.2, tC + 0.2) > 0 ? [0, 1, 2, 3, 4] : []); },
    overlay(lt) { const tA = W('ahead', 4); label('every song, pre-hashed', V3(LIB.x + 1.25, 2.0, LIB.z), -200, -120, seg(lt, tA - 0.3, tA + 0.1), 'violet'); } });

  // ── S06 look up → candidates ───────────────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'violet hash orbs fly from the star map to the shelves; three strips become candidates', chapter: { n: 2, title: 'Lookup', sub: 'match hashes, not sound' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.2, 1.6, k), lerp(2.0, 1.8, k), lerp(1.4, 0.8, k)], l: [LIB.x, 0.9, lerp(-1.2, -2.6, k)], fov: 46 }; },
    update(lt) { setTerrain(1, 1); peaks(1); pairs(1); const tL = W('looked', 5), tC = W('candidates', 5);
      FLY.forEach((o, n) => { const st = tL - 0.5 + n * 0.12, u = seg(lt, st, st + 1.0); if (u <= 0 || u >= 1) return; o.visible = true; const a = POrbs[n * 2 % POrbs.length].position.clone().add(terr.position), b = V3(LIB.x - 1.0 + n * 0.22, STRIP[[1, 2, 4][n % 3]].position.y, LIB.z + 0.1); o.position.copy(a.lerp(b, eio(u))).add(V3(0, Math.sin(u * Math.PI) * 0.6, 0)); });
      libGlow(lt > tC - 0.2 ? [1, 2, 4] : []); },
    overlay(lt) { const tC = W('candidates', 5); readout('candidates', lt > tC - 0.2 ? '3 songs' : '…', { color: 'violet', k: seg(lt, tC - 0.4, tC) }); } });

  // ── S07 the catch: chance matches ──────────────────────────────────────
  add({ id: 'S07', at: cut(6), note: 'scattered coral single hits blink on several strips', chapter: { n: 3, title: 'The catch', sub: 'chance matches' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.0, 1.4, k), lerp(1.6, 1.4, k), lerp(1.0, 0.6, k)], l: [LIB.x, 1.0, LIB.z], fov: 44 }; },
    update(lt) { libGlow([1, 2, 4]); [[0, 3], [1, 9], [4, 5], [2, 13], [3, 1], [1, 14], [4, 11]].forEach(([s, n], q) => dot(s, n, 'coral', Math.sin(lt * 5 + q * 1.7) > 0.2)); },
    overlay(lt) { const tC = W('chance', 6); stamp('CHANCE MATCHES', 540, 520, { color: 'coral', k: seg(lt, tC - 0.1, tC + 0.3), size: 52 }); } });

  // ── S08 the real match: same time offset ───────────────────────────────
  add({ id: 'S08', at: cut(7), note: 'the sample strip slides along song C; at the right offset all dots align mint; offset histogram spikes', chapter: { n: 3, title: 'The catch', sub: 'chance matches' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.5, 0.2, k), lerp(1.4, 1.25, k), lerp(0.2, -0.2, k)], l: [LIB.x, STRIP[MATCH].position.y, LIB.z], fov: 42 }; },
    update(lt) { libGlow([MATCH], 'mint'); const tO = W('offset', 7), x0 = LIB.x - 0.9, xs = DOTS[MATCH][6].position.x - SD[0].userData.dx * 0 + 0.3, u = eio(seg(lt, 0.3, tO + 0.2)); sampleAt(lerp(x0, xs, u), seg(lt, 0, 0.4));
      const ok = u >= 0.999; SD.forEach((o) => { o.material.emissive.set(ok ? C.mint : C.cyan); o.material.emissiveIntensity = ok ? 0.9 : 0.5; }); for (let n = 6; n < 11; n++) dot(MATCH, n, 'mint', ok); },
    overlay(lt) { const tO = W('offset', 7), tR = W('row', 7), k = seg(lt, tO, tO + 0.4); if (k > 0) { ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = 'rgba(12,15,23,0.94)'; ctx.strokeStyle = '#2A3245'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(160, 340, 760, 340, 18); ctx.fill(); ctx.stroke(); const hs = [0.12, 0.2, 0.1, 0.15, 1, 0.14, 0.1, 0.18]; hs.forEach((h, i) => { ctx.fillStyle = i === 4 ? C.mint : '#2A3245'; ctx.fillRect(200 + i * 85, 600 - h * 220 * eo(k), 60, h * 220 * eo(k)); }); ctx.font = '700 24px Mono, monospace'; ctx.fillStyle = C.white; ctx.textAlign = 'center'; ctx.fillText('MATCHES PER TIME OFFSET', 540, 650); ctx.restore(); }
      stamp('ALL IN A ROW', 540, 1120, { color: 'mint', k: seg(lt, tR - 0.1, tR + 0.3), size: 54 }); } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing: phone + glowing star map; song name card', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.6, -0.2, k), lerp(2.6, 1.8, k), lerp(5.0, 4.6, k)], l: [lerp(0.0, -0.5, k), 0.6, lerp(0.3, 1.0, k)], fov: 44 }; },
    update(lt) { setTerrain(1, 1); peaks(1); pairs(1); },
    overlay(lt) { const tS = W('star', 8); label('MATCH: SONG C', V3(-1.05, 1.35, 1.75), 160, -160, seg(lt, 0.2, 0.6), 'mint'); label('its star map', POrbs[8].position.clone().add(terr.position), 40, -220, seg(lt, tS - 0.1, tS + 0.3), 'amber'); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(1) + W('spectrogram', 1), 'slide', { db: -6, dur: 0.8 }); cue(cut(2) + W('star', 2), 'sparkle', { db: -8 }); cue(cut(3) + W('hash', 3), 'pop', { db: -6 });
  cue(cut(5) + W('candidates', 5), 'pop', { db: -6 }); cue(cut(6) + W('chance', 6), 'thud', { db: -6 }); cue(cut(7) + W('row', 7), 'sparkle', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
