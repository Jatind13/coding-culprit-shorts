// THE MOST USED DATABASE IS IN YOUR POCKET (Blueprint 3D). One world: your phone (front-left) with a swarm of little
// database files, your app (violet glass box, middle) holding the SQLite library (cyan) beside its one file (amber
// app.db), and a classic database server at the back reached over a long network track.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, rnd, hexA } from './core/lib.js';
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
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const PH = V3(0, 0.8, 2.4), APP = V3(0, 0.75, 0.6), FILE = V3(0.55, 0.62, 0.65), SRV = V3(0, 0, -2.4);
  const phone = K.phone({ h: 1.1 }); phone.group.position.copy(PH); phone.group.rotation.set(-0.12, 0, 0); scene.add(phone.group);
  const drawPhone = () => { const c = phone.screen.ctx, w = phone.screen.w, h = phone.screen.h; c.fillStyle = '#0D1117'; c.fillRect(0, 0, w, h); const ic = ['Chat', 'Photos', 'Maps', 'Mail', 'Notes', 'Music', 'Browser', 'Bank', 'Shop'];
    ic.forEach((n, i) => { const x = 60 + (i % 3) * 140, y = 160 + Math.floor(i / 3) * 170; c.fillStyle = ['#1F5E46', '#3A2A5E', '#1E3A5E', '#5E3A1E', '#4A4A1E', '#5E1E3A', '#1E4A5E', '#2A3A2A', '#3A1E1E'][i]; c.beginPath(); c.roundRect(x, y, 110, 110, 26); c.fill(); c.fillStyle = '#B7C2CF'; c.font = '600 22px Inter'; c.textAlign = 'center'; c.fillText(n, x + 55, y + 140); }); phone.screen.update(); };
  drawPhone();
  const SWARM = Array.from({ length: 36 }, (_, i) => { const b = K.block({ s: 0.06, color: 'amber', k: 0.9 }); scene.add(b); return b; });
  // your app + library + file
  const app = K.glassBox({ s: 0.8, accent: 'violet' }); app.group.position.copy(APP); scene.add(app.group);
  const appBase = K.slab({ w: 1.8, h: 0.05, d: 1.1, r: 0.04, edge: 'violet', edgeK: 0.5 }); appBase.position.set(0.2, 0.025, 0.6); scene.add(appBase);
  const lib = K.block({ s: 0.22, color: 'cyan', k: 1.0 }); lib.position.copy(APP); scene.add(lib);
  const file = K.slab({ w: 0.42, h: 0.56, d: 0.05, r: 0.03, color: '#1C1810', edge: 'amber', edgeK: 1.2 }); file.position.copy(FILE); file.rotation.y = -0.3; scene.add(file);
  const fileT = K.canvasTex(256, 340), fileM = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.5), new THREE.MeshBasicMaterial({ map: fileT.tex, toneMapped: false, transparent: true })); fileM.position.z = 0.03; file.add(fileM);
  (() => { const c = fileT.ctx; c.clearRect(0, 0, 256, 340); c.fillStyle = C.amber; c.font = '800 40px Mono, monospace'; c.textAlign = 'center'; c.fillText('app.db', 128, 60); c.fillStyle = 'rgba(255,181,71,0.5)'; for (let i = 0; i < 6; i++) c.fillRect(30, 100 + i * 36, 196 - (i % 3) * 30, 14); fileT.update(); })();
  // server database at the back
  const srv = K.server({ units: 9, w: 1.0, d: 0.8, uh: 0.22, accent: 'cyan' }); srv.group.position.copy(SRV); scene.add(srv.group);
  const sBase = K.slab({ w: 1.4, h: 0.05, d: 1.1, r: 0.04, edge: 'cyan', edgeK: 0.5 }); sBase.position.set(SRV.x, 0.025, SRV.z); scene.add(sBase);
  const NET = K.path([[APP.x - 0.3, 1.0, APP.z - 0.3], [-0.6, 1.8, -0.9], [SRV.x, 1.4, SRV.z + 0.4]], { color: 'cyan', k: 0.08, r: 0.006 }); scene.add(NET.group);
  const ORBS = Array.from({ length: 6 }, () => { const o = K.orb({ color: 'mint', r: 0.04, halo: 2.6 }); scene.add(o); return o; });

  // ── per-frame state ────────────────────────────────────────────────────
  let srvK = 1;
  const server = (k) => { srvK = k; srv.group.visible = sBase.visible = NET.group.visible = k > 0.01; srv.group.scale.setScalar(Math.max(0.001, k)); sBase.scale.setScalar(Math.max(0.001, k)); NET.show(0, k); };
  const swarm = (k, t) => SWARM.forEach((b, i) => { b.visible = k > 0.01; const a = i * 2.4 + t * (0.3 + (i % 5) * 0.06), r = 0.55 + (i % 4) * 0.12, y = 0.3 + (i % 9) * 0.12; b.position.set(PH.x + Math.cos(a) * r * k, y * k + 0.2, PH.z + Math.sin(a) * r * 0.5 * k); b.rotation.set(t + i, t * 0.7, 0); });
  const world = {
    scene,
    reset(t) { ORBS.forEach((o) => (o.visible = false)); server(1); swarm(0, t); lib.rotation.set(t * 0.8, t, 0); file.position.copy(FILE); app.group.position.copy(APP); lib.position.copy(APP); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const fly = (o, a, b, u, col, arc = 0.3) => { if (u <= 0 || u >= 1) return; o.visible = true; K.setOrbColor(o, col); o.position.copy(a).lerp(b, eio(u)).add(V3(0, Math.sin(u * Math.PI) * arc, 0)); };

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: phone with a swarm of little amber database files orbiting it', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.4, 0.9, k), lerp(1.4, 2.0, k), lerp(4.6, 5.2, k)], l: [0, lerp(0.75, 0.7, k), lerp(2.4, 2.0, k)], fov: 44 }; },
    update(lt) { const tP = W('pocket', 0); swarm(eob(seg(lt, tP - 0.4, tP + 0.6)), lt); },
    overlay(lt, d) { const a = eo(seg(lt, 0, 0.3)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 104px Inter'; ctx.letterSpacing = '-3px'; ctx.shadowColor = hexA(C.amber, 0.5); ctx.shadowBlur = 36; ctx.fillStyle = C.white; ctx.fillText('THE #1 DATABASE', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.amber; ctx.fillText('IS IN YOUR POCKET', 540, 360); ctx.restore(); } });

  // ── S02 it's SQLite; everywhere ────────────────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'swarm stays; terminal ticks Android / iPhone / browsers', chapter: { n: 1, title: 'SQLite', sub: 'everywhere' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const a = -0.4 + lt * 0.12; return { p: [Math.sin(a) * 2.6, 1.6, PH.z + Math.cos(a) * 2.6], l: [0, 0.75, PH.z], fov: 44 }; },
    update(lt) { swarm(1, lt); },
    overlay(lt) { const tA = W('android', 1), tI = W('iphone', 1), tB = W('browser', 1);
      terminal([['✓ every Android', 'mint'], ['✓ every iPhone', 'mint'], ['✓ every major browser', 'mint']], 120, 360, 840, { k: seg(lt, tA - 0.3, tA), typed: lt < tI ? 15 : lt < tB ? 29 : 999 }); label('hundreds of .db files per phone', PH.clone().add(V3(0.5, 0.9, 0)), -100, -160, seg(lt, tB + 0.3, tB + 0.7), 'amber'); } });

  // ── S03 most databases are a server ────────────────────────────────────
  add({ id: 'S03', at: cut(2), note: 'queries travel from the app over the long cyan network track to the server and back', chapter: { n: 2, title: 'No server', sub: 'a library + a file' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.4, 2.8, k), lerp(2.6, 3.0, k), lerp(2.6, 2.2, k)], l: [0, 0.9, lerp(-0.4, -1.0, k)], fov: 48 }; },
    update(lt) { for (let i = 0; i < 4; i++) { const st = 0.6 + i * 1.2, u = seg(lt, st, st + 1.1); if (u > 0 && u < 1) { ORBS[i].visible = true; K.setOrbColor(ORBS[i], u < 0.5 ? 'mint' : 'cyan'); ORBS[i].position.copy(NET.at(u < 0.5 ? eio(u * 2) : 1 - eio((u - 0.5) * 2))); } } },
    overlay(lt) { const tS = W('server', 2), tN = W('network', 2); label('database SERVER', V3(SRV.x, 2.2, SRV.z), -220, -60, seg(lt, tS - 0.1, tS + 0.3), 'cyan'); label('over the network', NET.at(0.5), -200, -120, seg(lt, tN - 0.1, tN + 0.3), 'cyan'); label('your app', APP.clone().add(V3(-0.3, 0.45, 0)), -140, -80, seg(lt, 0.3, 0.7), 'violet'); } });

  // ── S04 SQLite: no server, a library writing a file ────────────────────
  add({ id: 'S04', at: cut(3), note: 'the server shrinks away; the cyan library inside the app sends orbs straight into app.db', chapter: { n: 2, title: 'No server', sub: 'a library + a file' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.3, k), lerp(1.9, 1.7, k), lerp(2.8, 2.5, k)], l: [0.25, 0.7, 0.6], fov: 44 }; },
    update(lt) { const tN = W('no', 3), tF = W('file', 3); server(1 - eio(seg(lt, tN - 0.2, tN + 0.8))); for (let i = 0; i < 4; i++) fly(ORBS[i], APP, FILE, seg(lt, tF - 0.6 + i * 0.5, tF + 0.1 + i * 0.5), 'mint', 0.15); },
    overlay(lt) { const tL = W('library', 3), tF = W('file', 3); label('SQLite = a library', APP.clone().add(V3(0, 0.12, 0)), -200, -200, seg(lt, tL - 0.1, tL + 0.3), 'cyan'); label('reads/writes the file', FILE.clone().add(V3(0, 0.3, 0)), 120, -160, seg(lt, tF - 0.1, tF + 0.3), 'amber'); stamp('NO SERVER', 540, 520, { color: 'cyan', k: seg(lt, W('no', 3) - 0.1, W('no', 3) + 0.3), size: 58 }); } });

  // ── S05 the whole database is one file ─────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'close on app.db; terminal lists tables + indexes inside one file', chapter: { n: 2, title: 'No server', sub: 'a library + a file' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.9, 0.7, k), lerp(0.9, 0.85, k), lerp(2.2, 1.9, k)], l: [FILE.x, 0.62, FILE.z], fov: 38 }; },
    update(lt) { server(0); file.rotation.y = -0.3 + Math.sin(lt * 0.8) * 0.12; },
    overlay(lt) { const tW = W('whole', 4), tO = W('one', 4); terminal([['app.db', 'amber'], ['  tables · indexes · views', 'white'], ['  = ONE ordinary file', 'amber']], 120, 360, 840, { k: seg(lt, tW - 0.3, tW), typed: lt < tO ? 33 : 999 }); } });

  // ── S06 no setup, no network, travels with the app ─────────────────────
  add({ id: 'S06', at: cut(5), note: 'the app box and its file glide together as one unit', chapter: { n: 2, title: 'No server', sub: 'a library + a file' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.8, 1.6, k), lerp(2.2, 2.0, k), lerp(3.0, 3.2, k)], l: [0.25, 0.6, lerp(0.6, 1.0, k)], fov: 46 }; },
    update(lt) { server(0); const tT = W('travels', 5), u = eio(seg(lt, tT - 0.4, tT + 1.2)), off = V3(0, 0, u * 0.6); app.group.position.copy(APP).add(off); lib.position.copy(APP).add(off); file.position.copy(FILE).add(off); },
    overlay(lt) { const tS = W('setup', 5), tN = W('network', 5); stamp('NO SETUP', 540, 470, { color: 'mint', k: seg(lt, tS - 0.1, tS + 0.3), size: 52 }); stamp('NO NETWORK', 540, 580, { color: 'mint', k: seg(lt, tN - 0.1, tN + 0.3), size: 52, rot: 0.06 }); } });

  // ── S07 the catch: one writer at a time ────────────────────────────────
  add({ id: 'S07', at: cut(6), note: 'five coral writers line up at app.db; only one enters at a time', chapter: { n: 3, title: 'The catch', sub: 'one writer at a time' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.5, k), lerp(1.4, 1.35, k), lerp(2.9, 2.7, k)], l: [FILE.x, 0.85, FILE.z], fov: 44 }; },
    update(lt) { server(0); const tO = W('one', 6); for (let i = 0; i < 6; i++) { const o = ORBS[i]; o.visible = true; const slot = Math.max(0, i - Math.floor(Math.max(0, lt - tO) / 0.9)); K.setOrbColor(o, slot === 0 && lt > tO ? 'mint' : 'coral'); const tgt = FILE.clone().add(V3(0.32, 0.05 + slot * 0.15, 0.08)); o.position.lerp(tgt, 0.25).copy(tgt); o.visible = slot > 0 || (lt - tO) % 0.9 < 0.6 || lt < tO; } },
    overlay(lt) { const tO = W('one', 6), tWt = W('wait', 6); stamp('ONE WRITER AT A TIME', 540, 520, { color: 'coral', k: seg(lt, tO - 0.1, tO + 0.3), size: 48 }); label('the rest wait', FILE.clone().add(V3(0.32, 0.6, 0.08)), 120, -60, seg(lt, tWt - 0.1, tWt + 0.3), 'coral'); } });

  // ── S08 perfect inside one device; poor fit for a busy backend ─────────
  add({ id: 'S08', at: cut(7), note: 'pull back: phone on the left ✓, a busy shared backend (server returns, crowded with writers) ✗', chapter: { n: 3, title: 'The catch', sub: 'one writer at a time' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.0, 1.3, k), lerp(3.0, 3.4, k), lerp(5.4, 5.6, k)], l: [0, 0.7, lerp(0.4, 0.0, k)], fov: 48 }; },
    update(lt) { const tB = W('busy', 7); server(eob(seg(lt, tB - 0.4, tB + 0.2))); swarm(1, lt); for (let i = 0; i < 6; i++) fly(ORBS[i], V3(-1.4 + i * 0.5, 1.6, -0.6), V3(SRV.x, 1.2, SRV.z + 0.4), seg(lt, tB + i * 0.12, tB + 0.9 + i * 0.12), 'coral', 0.2); },
    overlay(lt) { const tP = W('perfect', 7), tB = W('busy', 7); label('✓ one device', PH.clone().add(V3(0, 0.7, 0)), 140, -60, seg(lt, tP - 0.1, tP + 0.3), 'mint'); label('✗ busy shared backend', V3(SRV.x, 2.2, SRV.z), 120, -80, seg(lt, tB - 0.1, tB + 0.3), 'coral'); } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing: the phone and its swarm; 1 trillion+ (sqlite.org estimate)', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.9, 0.4, k), lerp(2.0, 1.4, k), lerp(5.2, 4.6, k)], l: [0, lerp(0.7, 0.75, k), lerp(2.0, 2.4, k)], fov: 44 }; },
    update(lt) { server(0); swarm(1, lt); },
    overlay(lt) { const tT = W('trillion', 8); bigNum('1 TRILLION+', 540, 520, { size: 96, color: 'amber', k: seg(lt, tT - 0.1, tT + 0.3), sub: 'SQLITE DATABASES · SQLITE.ORG ESTIMATE' }); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(0) + W('pocket', 0), 'sparkle', { db: -8 }); cue(cut(3) + W('no', 3), 'thud', { db: -6 }); cue(cut(4) + W('one', 4), 'pop', { db: -6 }); cue(cut(6) + W('one', 6), 'thud', { db: -6 }); cue(cut(8) + W('trillion', 8), 'pop', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
