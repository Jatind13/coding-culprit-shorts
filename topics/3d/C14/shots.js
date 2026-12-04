// HOW GOOGLE DOCS LETS TWO PEOPLE TYPE AT ONCE (Blueprint 3D). One world: the shared page (a tall slab with the text,
// middle), you (mint avatar, front-left) and your friend (amber avatar, front-right), and the server (violet, back)
// with its revision log stacking up as blocks. Changes fly as small glowing tiles.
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
  const PG = V3(0, 1.0, 0), YOU = V3(-0.85, 0, 1.2), FR = V3(0.85, 0, 1.2), SV = V3(0, 0, -2.2);
  const page = K.slab({ w: 1.4, h: 1.0, d: 0.05, r: 0.03, color: '#2A3245' }); page.position.copy(PG); scene.add(page);
  const pt = K.canvasTex(840, 600), pm = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.95), new THREE.MeshBasicMaterial({ map: pt.tex, color: '#B4BCC8', toneMapped: false })); pm.position.z = 0.03; page.add(pm);
  const pBase = K.slab({ w: 1.8, h: 0.05, d: 0.8, r: 0.04, edge: 'cyan', edgeK: 0.5 }); pBase.position.set(0, 0.025, 0); scene.add(pBase);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.5, 12), K.gloss('#1A2030')); post.position.set(0, 0.25, 0); scene.add(post);
  const avatar = (p, col) => { const g = new THREE.Group(); g.position.copy(p); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 6, 16), K.gloss('#1A2232')); body.position.y = 0.36; g.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshStandardMaterial({ color: '#1A2232', emissive: C[col], emissiveIntensity: 0.6 })); head.position.y = 0.78; g.add(head); const b = K.slab({ w: 0.6, h: 0.04, d: 0.6, r: 0.04, edge: col, edgeK: 0.8 }); b.position.y = 0.02; g.add(b); scene.add(g); return g; };
  avatar(YOU, 'mint'); avatar(FR, 'amber');
  const srv = K.server({ units: 8, w: 0.9, d: 0.75, uh: 0.22, accent: 'violet' }); srv.group.position.copy(SV); scene.add(srv.group);
  const LOG = Array.from({ length: 8 }, (_, i) => { const b = K.slab({ w: 0.42, h: 0.07, d: 0.3, r: 0.02, color: '#151A24', edge: i % 2 ? 'amber' : 'mint', edgeK: 1.0 }); b.position.set(SV.x + 0.85, 0.06 + i * 0.09, SV.z + 0.1); scene.add(b); return b; });
  const logBase = K.slab({ w: 2.0, h: 0.05, d: 1.0, r: 0.04, edge: 'violet', edgeK: 0.5 }); logBase.position.set(SV.x + 0.35, 0.025, SV.z); scene.add(logBase);
  const TILE = (col) => { const b = K.block({ s: 0.1, color: col, k: 1.0 }); scene.add(b); return b; };
  const T1 = TILE('mint'), T2 = TILE('amber');
  const pathFrom = (a, b, h = 0.6) => (u) => a.clone().lerp(b, eio(u)).add(V3(0, Math.sin(u * Math.PI) * h, 0));
  const youToPage = pathFrom(V3(YOU.x, 0.95, YOU.z), V3(-0.3, 1.2, 0.1)), frToPage = pathFrom(V3(FR.x, 0.95, FR.z), V3(0.3, 1.2, 0.1));
  const youToSrv = pathFrom(V3(YOU.x, 0.95, YOU.z), V3(SV.x, 1.4, SV.z + 0.4), 1.0), frToSrv = pathFrom(V3(FR.x, 0.95, FR.z), V3(SV.x, 1.4, SV.z + 0.4), 1.0);

  // page text: chars with optional highlight states
  function drawPage({ text = 'HELLO WORLD', you = null, fr = null, del = null, delK = 0, bang = null, bangCol = C.mint, idx = false } = {}) {
    const c = pt.ctx, w = pt.w, h = pt.h; c.fillStyle = '#F4F6FA'; c.fillRect(0, 0, w, h); c.fillStyle = '#D6DCE6'; for (let i = 0; i < 5; i++) c.fillRect(60, 380 + i * 36, 720 - (i % 2) * 180, 14);
    c.font = '800 92px Mono, monospace'; c.textBaseline = 'alphabetic'; const cw = c.measureText('M').width, x0 = 70, y0 = 230;
    for (let i = 0; i < text.length; i++) { const isDel = del && i >= del[0] && i < del[1]; c.globalAlpha = isDel ? 1 - delK * 0.85 : 1; if (isDel) { c.fillStyle = 'rgba(255,92,108,0.25)'; c.fillRect(x0 + i * cw, y0 - 80, cw, 100); } c.fillStyle = isDel ? C.coral : '#1A2030'; c.fillText(text[i], x0 + i * cw, y0); c.globalAlpha = 1; if (isDel && delK > 0.5) { c.strokeStyle = C.coral; c.lineWidth = 6; c.beginPath(); c.moveTo(x0 + i * cw, y0 - 30); c.lineTo(x0 + (i + 1) * cw, y0 - 30); c.stroke(); } }
    if (idx) { c.font = '700 26px Mono, monospace'; c.fillStyle = '#7A8496'; for (let i = 0; i <= text.length; i++) c.fillText(String(i), x0 + i * cw - 8, y0 + 50); }
    if (bang != null) { c.font = '800 92px Mono, monospace'; c.fillStyle = bangCol; c.fillText('!', x0 + bang * cw, y0); }
    const caret = (pos, col, name) => { if (pos == null) return; const x = x0 + pos * cw; c.fillStyle = col; c.fillRect(x - 3, y0 - 88, 6, 104); c.font = '800 24px Inter'; c.fillRect(x - 3, y0 - 120, c.measureText(name).width + 20, 34); c.fillStyle = '#07090E'; c.fillText(name, x + 7, y0 - 96); };
    caret(fr, C.amber, 'Friend'); caret(you, C.mint, 'You'); pt.update();
  }

  // ── per-frame state ────────────────────────────────────────────────────
  const logN = (n) => LOG.forEach((b, i) => (b.visible = i < n));
  const world = {
    scene,
    reset(t) { T1.visible = T2.visible = false; logN(4); drawPage({ you: 11, fr: 0 }); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const tile = (b, f, u) => { if (u <= 0 || u >= 1) { return; } b.visible = true; b.position.copy(f(u)); b.rotation.set(u * 5, u * 3, 0); };
  const STD = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.3, 0.5, k), lerp(2.0, 2.3, k), lerp(4.4, 4.8, k)], l: [0, 0.85, lerp(0.4, 0.0, k)], fov: 46 }; };
  const PAGECAM = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.15, 0.0, k), lerp(1.25, 1.2, k), lerp(3.6, 3.4, k)], l: [0, 0.92, 0], fov: 42 }; };

  // ── S01 hook ───────────────────────────────────────────────────────────
  add({ id: 'S01', at: cut(0), note: 'hook: two avatars, one page, two carets typing at once', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.0, 0.3, k), lerp(1.9, 2.4, k), lerp(5.0, 5.6, k)], l: [0, lerp(0.8, 0.75, k), lerp(0.4, 0.3, k)], fov: 48 }; },
    update(lt) { tile(T1, youToPage, (lt * 0.8) % 1); tile(T2, frToPage, (lt * 0.8 + 0.5) % 1); drawPage({ you: 11, fr: Math.floor(lt * 2) % 6 }); },
    overlay(lt, d) { const a = eo(seg(lt, 0, 0.3)) * (1 - seg(lt, d - 0.3, d));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = '900 104px Inter'; ctx.letterSpacing = '-3px'; ctx.shadowColor = hexA(C.cyan, 0.5); ctx.shadowBlur = 36; ctx.fillStyle = C.white; ctx.fillText('SAME DOC', 540, 300);
      ctx.shadowBlur = 0; ctx.letterSpacing = '6px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C.cyan; ctx.fillText('SAME MOMENT. NO CLASH?', 540, 360); ctx.restore(); } });

  // ── S02 every keystroke is a small change ──────────────────────────────
  add({ id: 'S02', at: cut(1), note: 'a mint tile leaves you; terminal shows the change as an operation', chapter: { n: 1, title: 'Changes', sub: 'every keystroke is an operation' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-1.4, -1.0, k), lerp(1.8, 1.9, k), lerp(3.4, 3.6, k)], l: [-0.3, 0.9, 0.6], fov: 44 }; },
    update(lt) { const tC = W('change', 1); tile(T1, youToPage, seg(lt, tC - 0.4, tC + 0.8)); drawPage({ you: 11, fr: 0 }); },
    overlay(lt) { const tC = W('change', 1), tP = W('position', 1); terminal([["{ insert '!' @ 11 }", 'mint']], 120, 340, 840, { k: seg(lt, tC - 0.2, tC + 0.2), typed: lt < tP - 0.3 ? 12 : 999 }); } });

  // ── S03 the setup: you insert at 11, friend deletes the first word ─────
  add({ id: 'S03', at: cut(2), note: 'close on the page with positions 0-11; your caret at 11, friend selects HELLO_', chapter: { n: 1, title: 'Changes', sub: 'every keystroke is an operation' },
    cam: PAGECAM,
    update(lt) { const tE = W('eleven', 2), tD = W('deletes', 2); drawPage({ you: 11, fr: 0, idx: true, bang: lt > tE ? 11 : null, del: lt > tD - 0.2 ? [0, 6] : null, delK: seg(lt, tD, tD + 0.6) }); },
    overlay(lt) { const tE = W('eleven', 2), tD = W('deletes', 2); terminal([["you:    { insert '!' @ 11 }", 'mint'], ['friend: { delete @ 0–6 }', 'amber']], 90, 330, 900, { k: seg(lt, tE - 0.4, tE), typed: lt < tD - 0.3 ? 27 : 999 }); } });

  // ── S04 applied as is: wrong spot ──────────────────────────────────────
  add({ id: 'S04', at: cut(3), note: 'friend’s delete lands; page shows WORLD; your ! is drawn at 11 — past the end (coral)', chapter: { n: 2, title: 'The fix', sub: 'transform the change' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: PAGECAM,
    update(lt) { const tA = W('apply', 3), tE = W('end', 3); drawPage({ text: 'WORLD', you: null, fr: 0, idx: true, bang: lt > tA + 0.3 ? 11 : null, bangCol: C.coral }); },
    overlay(lt) { const tE = W('end', 3); stamp('PAST THE END', 540, 1110, { color: 'coral', k: seg(lt, tE - 0.1, tE + 0.3), size: 58 }); } });

  // ── S05 transformed: 11 − 6 = 5 ────────────────────────────────────────
  add({ id: 'S05', at: cut(4), note: 'terminal rewrites @11 → @5; the ! slides into place after WORLD (mint)', chapter: { n: 2, title: 'The fix', sub: 'transform the change' },
    cam: PAGECAM,
    update(lt) { const tF = W('becomes', 4), tS = W('six', 4); const u = eio(seg(lt, tF - 0.2, tF + 0.6)); drawPage({ text: 'WORLD', fr: 0, idx: true, bang: lerp(11, 5, u), bangCol: u >= 1 ? C.mint : C.coral, you: u >= 1 ? 6 : null }); },
    overlay(lt) { const tT = W('transformed', 4), tS = W('six', 4), tF = W('becomes', 4); terminal([["{ insert '!' @ 11 }", 'white'], ['  − 6 (their delete)', 'amber'], ["= { insert '!' @ 5 }", 'mint']], 120, 330, 840, { k: seg(lt, tT - 0.2, tT + 0.2), typed: lt < tS - 0.2 ? 19 : lt < tF - 0.2 ? 39 : 999 }); } });

  // ── S06 operational transformation; the server's ordered log ───────────
  add({ id: 'S06', at: cut(5), note: 'pull back: both tiles go to the server; the revision log stacks one block at a time', chapter: { n: 2, title: 'The fix', sub: 'transform the change' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.8, 2.2, k), lerp(2.4, 2.8, k), lerp(3.6, 3.8, k)], l: [0.2, 0.8, lerp(-0.4, -1.0, k)], fov: 48 }; },
    update(lt) { const tSv = W('server', 5); tile(T1, youToSrv, seg(lt, tSv - 0.6, tSv + 0.6)); tile(T2, frToSrv, seg(lt, tSv - 0.2, tSv + 1.0)); logN(4 + Math.min(4, Math.floor(clamp((lt - tSv) / 3) * 4))); drawPage({ text: 'WORLD!', you: 6, fr: 0 }); },
    overlay(lt) { const tO = W('operational', 5), tL = W('log', 5); stamp('OPERATIONAL TRANSFORMATION', 540, 500, { color: 'cyan', k: seg(lt, tO - 0.1, tO + 0.3), size: 40 }); label('one ordered log', V3(SV.x + 0.85, 0.85, SV.z + 0.1), 120, -120, seg(lt, tL - 0.1, tL + 0.3), 'violet'); } });

  // ── S07 the catch: pending until confirmed ─────────────────────────────
  add({ id: 'S07', at: cut(6), note: 'three mint tiles hover above you in a pending queue until the server sends a confirmation back', chapter: { n: 3, title: 'The catch', sub: 'wait for the server' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-1.6, -1.9, k), lerp(2.0, 2.2, k), lerp(3.4, 3.6, k)], l: [-0.4, 0.9, lerp(0.6, 0.2, k)], fov: 46 }; },
    update(lt) { const tW = W('wait', 6), tC = W('confirms', 6); T1.visible = true; T1.position.set(YOU.x, 1.25 + Math.sin(lt * 3) * 0.02, YOU.z); T2.visible = lt < tC; T2.position.set(YOU.x, 1.4 + Math.sin(lt * 3 + 1) * 0.02, YOU.z); K.setOrbColor && 0; if (lt > tC) tile(T2, (u) => youToSrv(u), seg(lt, tC, tC + 0.9)); },
    overlay(lt) { const tW = W('wait', 6), tC = W('confirms', 6); label('pending…', V3(YOU.x, 1.45, YOU.z), 140, -120, seg(lt, tW - 0.1, tW + 0.3) * (1 - seg(lt, tC + 0.6, tC + 0.9)), 'amber'); label('✓ confirmed', V3(SV.x, 2.1, SV.z), 140, -60, seg(lt, tC - 0.1, tC + 0.3), 'mint'); } });

  // ── S08 you see yours instantly; others once it's through ──────────────
  add({ id: 'S08', at: cut(7), note: 'your page updates at once; the friend’s view gets the ! only after it passes the server', chapter: { n: 3, title: 'The catch', sub: 'wait for the server' },
    cam: STD,
    update(lt) { const tI = W('instantly', 7), tTh = W('through', 7); drawPage({ text: 'WORLD', you: 5, fr: 0, bang: lt > tI ? 5 : null }); tile(T1, youToSrv, seg(lt, tI, tTh)); tile(T2, (u) => frToSrv(1 - u), seg(lt, tTh, tTh + 0.8)); },
    overlay(lt) { const tI = W('instantly', 7), tTh = W('through', 7); label('you: instant', V3(YOU.x, 1.05, YOU.z), -60, -150, seg(lt, tI - 0.1, tI + 0.3), 'mint'); label('friend: after the server', V3(FR.x, 1.05, FR.z), 40, -220, seg(lt, tTh - 0.1, tTh + 0.3), 'amber'); } });

  // ── S09 loop ───────────────────────────────────────────────────────────
  add({ id: 'S09', at: cut(8), note: 'back to the hook framing: final text WORLD! with both carets', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.3, 0.0, k), lerp(2.4, 1.9, k), lerp(5.6, 5.0, k)], l: [0, lerp(0.75, 0.8, k), lerp(0.3, 0.4, k)], fov: 48 }; },
    update(lt) { drawPage({ text: 'WORLD!', you: 6, fr: 0 }); },
    overlay(lt) { const tR = W('rewritten', 8); stamp('REWRITTEN TO FIT', 540, 520, { color: 'mint', k: seg(lt, tR - 0.1, tR + 0.3), size: 50 }); } });

  S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); });
  cue(cut(2) + W('deletes', 2), 'pop', { db: -6 }); cue(cut(3) + W('end', 3), 'thud', { db: -6 }); cue(cut(4) + W('becomes', 4), 'sparkle', { db: -8 }); cue(cut(6) + W('confirms', 6), 'pop', { db: -6 }); cue(cut(8) + W('rewritten', 8), 'pop', { db: -6 });
  return { shots: S, cues: CUES, world, chapters: 3 };
}
