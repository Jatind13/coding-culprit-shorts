// WHAT "CANNOT READ PROPERTIES OF UNDEFINED" MEANS (Blueprint 3D). One world: a property chain floating in a diagonal
// line — user (mint box) → address (missing: hollow coral outline) → city (amber box) — walked by a mint orb, plus
// a small web page (a slab with a screen) at the side for the catch.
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
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const NP = [V3(-0.1, 0.9, 1.3), V3(0, 0.9, 0), V3(0.1, 0.9, -1.3)];
  const nodes = NP.map((p, i) => { const g = K.glassBox({ s: 0.55, accent: ['mint', 'coral', 'amber'][i] }); g.group.position.copy(p); scene.add(g.group); return g; });
  const cores = NP.map((p, i) => { const b = K.block({ s: 0.24, color: ['mint', 'violet', 'amber'][i], k: 0.9 }); b.position.copy(p); scene.add(b); return b; });
  NP.forEach((p) => { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, p.y - 0.3, 12), K.gloss('#1A2030')); pl.position.set(p.x, (p.y - 0.3) / 2, p.z); scene.add(pl); const b = K.slab({ w: 0.7, h: 0.05, d: 0.7, r: 0.04, edge: 'cyan', edgeK: 0.4 }); b.position.set(p.x, 0.025, p.z); scene.add(b); });
  const LINKS = [0, 1].map((i) => { const a = NP[i], b = NP[i + 1], m = a.clone().lerp(b, 0.5).add(V3(0, 0.35, 0)); const p = K.path([[a.x, a.y + 0.3, a.z], [m.x, m.y, m.z], [b.x, b.y + 0.3, b.z]], { color: 'cyan', k: 0.07, r: 0.005 }); scene.add(p.group); return p; });
  const ORB = K.orb({ color: 'mint', r: 0.045, halo: 2.8 }); scene.add(ORB);
  const SHARDS = Array.from({ length: 10 }, (_, i) => { const b = K.block({ s: 0.05, color: 'coral', k: 1.0 }); scene.add(b); return b; });
  // the ?. gate: a violet ring in front of the missing step
  const gate = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 10, 48), new THREE.MeshBasicMaterial({ color: C.violet, toneMapped: false })); gate.position.copy(NP[0].clone().lerp(NP[1], 0.55).add(V3(0, 0.45, 0))); gate.lookAt(NP[1].clone().add(V3(0, 0.45, 0))); scene.add(gate);
  // the web page
  const PG = V3(1.25, 0, 0.5), page = K.slab({ w: 1.1, h: 0.75, d: 0.05, r: 0.03, color: '#0E1219' }); page.position.set(PG.x, 0.95, PG.z); page.rotation.y = -0.5; scene.add(page);
  const pst = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 12), K.gloss('#1A2030')); pst.position.set(PG.x, 0.3, PG.z); scene.add(pst);
  const pt = K.canvasTex(640, 440), ptm = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.68), new THREE.MeshBasicMaterial({ map: pt.tex, color: '#C4CCD8', toneMapped: false })); ptm.position.z = 0.03; page.add(ptm);
  function drawPage(mode = 'ok') { // ok | blank | fallback | crash
    const c = pt.ctx, w = pt.w, h = pt.h; c.fillStyle = '#0B0F17'; c.fillRect(0, 0, w, h); c.fillStyle = '#151B25'; c.fillRect(0, 0, w, 56);
    ['#FF5C6C', '#FFB547', '#5EF2B0'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(30 + i * 26, 28, 8, 0, 7); c.fill(); });
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#7A8496'; c.font = '600 32px Inter'; c.fillText('Deliver to', 40, 150);
    if (mode === 'crash') { c.fillStyle = C.coral; c.font = '800 44px Inter'; c.fillText('Something went wrong', 40, 230); }
    else { c.fillStyle = mode === 'ok' ? C.white : mode === 'fallback' ? C.amber : '#2A3245'; c.font = '800 64px Inter'; c.fillText(mode === 'ok' ? 'Mumbai' : mode === 'fallback' ? 'City not set' : '', 40, 225); if (mode === 'blank') { c.strokeStyle = '#2A3245'; c.setLineDash([12, 10]); c.lineWidth = 4; c.strokeRect(40, 190, 360, 72); c.setLineDash([]); } }
    c.fillStyle = C.mint; c.beginPath(); c.roundRect(40, 320, 260, 70, 16); c.fill(); c.fillStyle = '#07090E'; c.font = '800 32px Inter'; c.fillText('Place order', 66, 356);
    pt.update();
  }

  // ── per-frame state ────────────────────────────────────────────────────
  const missing = (k) => { cores[1].visible = k < 0.5; nodes[1].mat.opacity = lerp(0.22, 0.02, k); nodes[1].edges.material.color.set(k > 0.5 ? C.coral : C.violet); };
  const world = {
    scene,
    reset(t) { ORB.visible = false; SHARDS.forEach((b) => (b.visible = false)); LINKS.forEach((p) => { p.show(0, 1); p.color('cyan'); }); missing(1); cores.forEach((c, i) => (c.rotation.y = t * 0.6 + i)); gate.visible = false; drawPage('ok'); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const walk = (lt, t0, upTo = 2, col = 'mint') => { const u = clamp((lt - t0) / 1.1); if (u <= 0) return -1; const seg_ = Math.min(upTo - 1, Math.floor(u * upTo)), v = u * upTo - seg_; if (u >= 1) return upTo; ORB.visible = true; K.setOrbColor(ORB, col); ORB.position.copy(LINKS[Math.min(seg_, 1)].at(eio(Math.min(1, v)))); return seg_; };
  const shatter = (lt, t0, at) => SHARDS.forEach((b, i) => { const u = seg(lt, t0, t0 + 1.1); if (u <= 0 || u >= 1) return; b.visible = true; const a = i / SHARDS.length * Math.PI * 2; b.position.copy(at).add(V3(Math.cos(a) * u * 0.6, Math.sin(u * Math.PI) * 0.4 - u * 0.4 + (rnd(i) - 0.5) * 0.2, Math.sin(a) * u * 0.6)); b.rotation.set(u * 8, u * 5 + i, 0); });

  const CODE = (k, typed, extra = []) => terminal([['const city = user.address.city;', 'white'], ...extra], 90, 340, 900, { k, typed });

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: the chain with a hollow middle; the error message types out in a terminal', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.0, 1.4, k), lerp(2.6, 3.0, k), lerp(3.4, 4.0, k)], l: [0, 0.8, lerp(0.2, -0.1, k)], fov: 46 }; },
    update(lt) { drawPage('crash'); },
    overlay(lt, d) { const a = 1 - seg(lt, d - 0.3, d);
      ctx.save(); ctx.globalAlpha = a; terminal([['TypeError: Cannot read properties', 'coral'], ['of undefined (reading \'city\')', 'coral']], 90, 300, 900, { k: seg(lt, 0, 0.3), typed: lt * 30 }); ctx.restore();
      const tT = W('telling', 0); ctx.save(); ctx.globalAlpha = a * seg(lt, tT - 0.4, tT); ctx.textAlign = 'center'; ctx.font = '900 84px Inter'; ctx.fillStyle = C.white; ctx.shadowColor = hexA(C.coral, 0.5); ctx.shadowBlur = 30; ctx.fillText('WHAT IT MEANS', 540, 560); ctx.restore(); } });

  // ── S02 the chain, one dot at a time ───────────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'labels user / address / city appear on the boxes; the orb starts at user', chapter: { n: 1, title: 'The chain', sub: 'one dot at a time' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.1, k), lerp(2.6, 2.4, k), lerp(3.6, 3.4, k)], l: [0, 0.8, -0.1], fov: 46 }; },
    update(lt) { missing(0); const tD = W('dot', 1); if (lt > tD - 0.4) walk(lt, tD - 0.4, 2); },
    overlay(lt) { const tW = W('wrote', 1); CODE(seg(lt, 0, 0.3), (lt - 0.2) * 30); ['user', 'address', 'city'].forEach((n, i) => label(n, NP[i].clone().add(V3(0, 0.38, 0)), [160, 150, 130][i], [-40, -100, -110][i], seg(lt, tW + i * 0.35, tW + 0.3 + i * 0.35), ['mint', 'white', 'amber'][i])); } });

  // ── S03 address is missing → undefined ─────────────────────────────────
  add({ id: 'S03', at: cut(2), note: 'the address box empties into a hollow coral outline; the orb stops there', chapter: { n: 1, title: 'The chain', sub: 'one dot at a time' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.7, 1.5, k), lerp(2.3, 2.1, k), lerp(3.0, 2.7, k)], l: [0, 0.9, -0.1], fov: 44 }; },
    update(lt) { const tM = W('missing', 2); missing(seg(lt, tM - 0.3, tM + 0.3)); const s = walk(lt, 0.0, 1); if (s >= 1) { ORB.visible = true; ORB.position.copy(NP[1]).add(V3(0, 0.3, 0)); } },
    overlay(lt) { const tU = W('undefined', 2); label('undefined', NP[1].clone().add(V3(0, 0.3, 0)), 140, -160, seg(lt, tU - 0.1, tU + 0.3), 'coral'); label('user ✓', NP[0].clone().add(V3(0, 0.38, 0)), 160, -40, seg(lt, 0.2, 0.6), 'mint'); } });

  // ── S04 read city from undefined → crash ───────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'orb tries to continue to city, shatters at the hollow box; the page shows "Something went wrong"', chapter: { n: 2, title: 'The crash', sub: 'undefined has no properties' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-1.1, -1.4, k), lerp(2.2, 2.5, k), lerp(2.6, 3.0, k)], l: [0, 0.9, -0.2], fov: 46 }; },
    update(lt) { const tC = W('crash', 3); missing(1); if (lt < tC) { ORB.visible = true; K.setOrbColor(ORB, 'mint'); ORB.position.copy(NP[1]).add(V3(0, 0.3, 0)).lerp(NP[1].clone().lerp(NP[2], 0.35).add(V3(0, 0.45, 0)), eio(seg(lt, 0.4, tC))); LINKS[1].color('coral'); } shatter(lt, tC, NP[1].clone().lerp(NP[2], 0.35).add(V3(0, 0.45, 0))); },
    overlay(lt) { const tN = W('properties', 3), tC = W('crash', 3); label('no properties', NP[1].clone().add(V3(0, -0.1, 0)), 160, 140, seg(lt, tN - 0.2, tN + 0.2), 'coral'); stamp('CRASH', 540, 520, { color: 'coral', k: seg(lt, tC - 0.1, tC + 0.3), size: 74 }); } });

  // ── S05 read the brackets, look left ───────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'terminal: the message with (reading \'city\') highlighted; an arrow points left to address', chapter: { n: 2, title: 'The crash', sub: 'undefined has no properties' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.6, k), lerp(2.8, 3.0, k), lerp(3.4, 3.8, k)], l: [0, 0.8, -0.1], fov: 46 }; },
    update(lt) { missing(1); },
    overlay(lt) { const tB = W('brackets', 4), tL = W('left', 4);
      terminal([['user.address.city', 'white'], ['     ↑ undefined  ↑ reading \'city\'', lt > tL ? 'coral' : 'amber']], 90, 340, 900, { k: seg(lt, 0, 0.3), typed: lt < tB ? 17 : 999 });
      label('read this', NP[2].clone().add(V3(0, 0.38, 0)), 140, -100, seg(lt, tB - 0.1, tB + 0.3), 'amber'); label('…the problem is HERE', NP[1].clone().add(V3(0, 0.3, 0)), -260, -60, seg(lt, tL - 0.1, tL + 0.3), 'coral'); } });

  // ── S06 ?. stops at the gap ────────────────────────────────────────────
  add({ id: 'S06', at: cut(5), note: 'violet ?. ring appears before the gap; the orb passes it and softly turns grey: undefined, no crash', chapter: { n: 3, title: 'The fix', sub: '?. and a fallback' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.2, 1.0, k), lerp(1.9, 1.8, k), lerp(2.8, 2.5, k)], l: [0, 1.0, 0.5], fov: 44 }; },
    update(lt) { missing(1); gate.visible = true; gate.scale.setScalar(eob(seg(lt, 0.3, 0.8)) + 0.001); gate.rotation.z = lt; const u = seg(lt, 1.4, 3.0); if (u > 0) { ORB.visible = true; K.setOrbColor(ORB, u > 0.7 ? '#7A8496' : 'mint'); ORB.position.copy(LINKS[0].at(eio(Math.min(1, u * 1.1)))).add(V3(0, u > 0.75 ? -0.2 * (u - 0.75) : 0, 0)); } },
    overlay(lt) { const tS = W('stops', 5); CODE(seg(lt, 0, 0.3), 999, [['const city = user.address?.city;', 'violet']]); label('→ undefined, no crash', gate.position, 120, -180, seg(lt, tS - 0.1, tS + 0.3), 'violet'); } });

  // ── S07 the catch: blank page → fallback ───────────────────────────────
  add({ id: 'S07', at: cut(6), note: 'camera turns to the page: the city slot is blank; with ?? it shows "City not set"', chapter: { n: 3, title: 'The fix', sub: '?. and a fallback' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.0, 2.4, k), lerp(1.4, 1.3, k), lerp(2.6, 2.5, k)], l: [PG.x, 0.95, PG.z], fov: 40 }; },
    update(lt) { missing(1); const tF = W('fallback', 6); drawPage(lt > tF + 0.2 ? 'fallback' : 'blank'); },
    overlay(lt) { const tB = W('bug', 6), tF = W('fallback', 6); stamp('SILENT BUG', 540, 520, { color: 'coral', k: seg(lt, tB - 0.1, tB + 0.3) * (1 - seg(lt, tF - 0.4, tF - 0.1)), size: 58 }); terminal([["user.address?.city ?? 'City not set'", 'amber']], 90, 340, 900, { k: seg(lt, tF - 0.3, tF), typed: 999 }); } });

  // ── S08 loop ───────────────────────────────────────────────────────────
  add({ id: 'S08', at: cut(7), note: 'back to the hook framing; brackets → city, look left → address glows coral', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.0, k), lerp(3.0, 2.6, k), lerp(4.0, 3.4, k)], l: [0, 0.8, lerp(-0.1, 0.2, k)], fov: 46 }; },
    update(lt) { missing(1); nodes[1].edges.material.color.set(Math.sin(lt * 6) > 0 ? C.coral : C.white); },
    overlay(lt) { const tL = W('left', 7), tV = W('lives', 7); label('read: city', NP[2].clone().add(V3(0, 0.38, 0)), 140, -100, seg(lt, 0.3, 0.7), 'amber'); label('look left: address', NP[1].clone().add(V3(0, 0.3, 0)), -200, -80, seg(lt, tL - 0.1, tL + 0.3), 'coral'); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(2) + W('missing', 2), 'thud', { db: -8 }); cue(cut(3) + W('crash', 3), 'thud', { db: -2 }); cue(cut(4) + W('left', 4), 'pop', { db: -6 }); cue(cut(5) + W('stops', 5), 'pop', { db: -6 }); cue(cut(6) + W('fallback', 6), 'sparkle', { db: -8 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
