// D12 · 2 MILLION PHONES ON ONE SERVER · Story 3D. The data world (one server, a sea of phones each on one open line),
// Maya the engineer at her desk watching the counter, Ravi on his sofa (an idle phone, one open connection).
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { T } from './core/timing.js';
import { story, V3 } from './core/story.js';
import { Person, CAST_DATA } from './core/mh.js';
import * as P from './core/props.js';
import { livingRoom } from './core/sets.js';
import { office, dataVoid, slab, bigLock, holdUp, typeOn, ui } from './core/places.js';

export const CAST = { maya: 'cast/maya', ravi: 'cast/ravi' };
export function buildShots(E, cam) {
  const O = office(E, { wall: '#E3E8D8', accent: '#25D366' }), R = livingRoom(E), D = dataVoid(E, { bg: '#07130E', grid: '#25D366', fog: [7, 26] });
  const maya = new Person(CAST_DATA.maya, { skin: '#C99272', shirt: '#2F3F66', pants: '#3A3F48', hair: '#1E1410', hairStyle: 'long', shoes: '#F0F0F0' });
  const ravi = new Person(CAST_DATA.ravi, { skin: '#8A5A3C', shirt: '#F2CC8F', pants: '#2E3645', hair: '#141010', hairStyle: 'cap', cap: '#25D366', sleeves: 'short', shoes: '#2B2B2B' });
  O.scene.add(maya.group); R.scene.add(ravi.group);
  const rPhone = P.phone({ h: 0.15 }); R.scene.add(rPhone.group);
  const lap = O.laptop;
  // ---------- data world: one server, N phones in rings, one line each
  const MAIN = P.serverTower({ h: 1.6, w: 0.7 }); D.scene.add(MAIN.group); const darken = (g) => g.children[0].material = P.mat('#1E2731', { roughness: 0.35, metalness: 0.5, clearcoat: 0.6 }); darken(MAIN.group);
  const TOP = V3(0, 1.5, 0), N = 1400;
  const dots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.18, 0.015), new THREE.MeshBasicMaterial({ toneMapped: false }), N); D.scene.add(dots);
  const DP = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  for (let i = 0; i < N; i++) { const r = 1.0 + Math.sqrt(i / N) * 5.5, a = i * 2.39996; const p = V3(Math.cos(a) * r, 0.1 + (i % 7) * 0.01, Math.sin(a) * r); DP.push(p); q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0)); m4.compose(p, q, V3(1, 1, 1)); dots.setMatrixAt(i, m4); dots.setColorAt(i, col.set('#25D366')); }
  const lineGeo = new THREE.BufferGeometry(), LP = new Float32Array(N * 6); lineGeo.setAttribute('position', new THREE.BufferAttribute(LP, 3));
  const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: '#25D366', transparent: true, opacity: 0.22, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false })); D.scene.add(lines);
  const EXTRA = [V3(-2.4, 0, -1.6), V3(2.4, 0, -1.6), V3(0, 0, 2.6)].map((p) => { const s = P.serverTower({ h: 1.3, w: 0.6 }); darken(s.group); s.group.position.copy(p); D.scene.add(s.group); return s; });
  const COUNT = slab('0', { w: 1.4, h: 0.34, color: '#0B1F16', fg: '#25D366', font: '900 150px Inter', glowCol: '#25D366' }); D.scene.add(COUNT.group);
  const ERL = slab('Erlang', { w: 0.7, h: 0.2, color: '#A90533', fg: '#FFFFFF', font: '900 110px Inter' }), BSD = slab('FreeBSD', { w: 0.7, h: 0.2, color: '#AB2B28', fg: '#FFFFFF', font: '900 110px Inter' }); D.scene.add(ERL.group, BSD.group);
  const JAM = Array.from({ length: 6 }, () => { const l = bigLock({ color: '#FF4D5E', s: 0.18 }); D.scene.add(l.group); return l; });
  const cacheTxt = new Map(); const setTxt = (s, txt) => { if (cacheTxt.get(s) !== txt) { cacheTxt.set(s, txt); s.set(txt); } };

  const WT = (word, line, k = 0) => { const ws = T.words.filter((w) => w.line === line && w.w.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word)); return (ws[k] || ws[0] || { s: T.lines[line].start }).s; };
  const Ls = (i) => T.lines[i].start;
  const camP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  // ---------- people
  const mayaDesk = (t, face = 'focus', k = 1, type = true, extra = {}) => {
    maya.group.position.set(0, 0, 0.02); maya.group.rotation.y = 0;
    maya.sit(maya.withFace({ shL: [30, 0, 10], shR: [30, 0, 10], elL: 60, elR: 60, spine: [10, 0, 0], head: [8, 0, 0], look: [0, 12], ...extra }, face, k)); maya.B.root.position.y = 0.56; maya.life(t, 0.7);
    maya.group.updateMatrixWorld(true); typeOn(maya, lap, t, type ? 1 : 0);
  };
  const dash = (n, label = 'open connections') => lap.draw((c, w, h) => { ui.bg(c, w, h, '#0B1F16'); ui.text(c, 'chat-server-01', w / 2, 50, { size: 28, color: '#7FBF9C', weight: 600, font: 'JetBrains Mono' }); ui.text(c, fmt(n), w / 2, h * 0.45, { size: 110, color: '#25D366', weight: 900 }); ui.text(c, label, w / 2, h * 0.66, { size: 34, color: '#B9E8CB', weight: 700 });
    c.strokeStyle = '#25D366'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 40; i++) { const x = 60 + i * (w - 120) / 40, y = h * 0.92 - Math.pow(i / 40, 1.6) * h * 0.14; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
  const PH = { c: [0.3, 0.02, 0.03, 0.05, 0.07], sp: 0.05, op: 0.7 };
  const raviSofa = (t, face = 'calm', k = 1, scr = 'idle', extra = {}) => { ravi.group.position.set(-0.38, 0, 0.1); ravi.group.rotation.y = 0.12; ravi.sit(ravi.withFace({ shR: [26, 0, -6], elR: 100, wrR: [-15, -70, 0], handR: PH, shL: [20, 0, 8], elL: 72, handL: 'relaxed', head: [20, -6, 0], spine: [2, 0, 0], look: [0, 8], ...extra }, face, k)); ravi.B.root.position.y = 0.52; ravi.life(t, 0.8); holdUp(ravi, rPhone, 'R');
    rPhone.draw((c, w, h) => { ui.bg(c, w, h, '#ECE5DD'); ui.box(c, 0, 0, w, 100, '#075E54', 0); ui.text(c, 'Maya', 60, 50, { size: 34, color: '#FFFFFF', align: 'left' });
      if (scr === 'idle') { ui.box(c, 30, 160, w * 0.6, 70, '#FFFFFF', 16); ui.text(c, 'see you at 8?', 50, 195, { size: 28, align: 'left', weight: 600 }); ui.box(c, w * 0.35, 260, w * 0.58, 70, '#DCF8C6', 16); ui.text(c, 'yes!', w * 0.4, 295, { size: 28, align: 'left', weight: 600 }); ui.text(c, 'online', 60, 82, { size: 20, color: '#B9E8CB', align: 'left', weight: 600 }); }
      if (scr === 'down') { ui.text(c, 'Connecting…', 60, 82, { size: 20, color: '#FFD3A0', align: 'left', weight: 600 }); ui.box(c, 30, 160, w * 0.6, 70, '#FFFFFF', 16); ui.text(c, 'see you at 8?', 50, 195, { size: 28, align: 'left', weight: 600 }); ui.box(c, w * 0.35, 260, w * 0.58, 70, '#DCF8C6', 16); ui.text(c, 'running late', w * 0.4, 295, { size: 26, align: 'left', weight: 600 }); } }); };
  // ---------- data world timeline
  const tTwoM = WT('million', 0), tOpen = WT('open', 2), tIdle = WT('idle', 3), tHold = WT('holding', 3), tErl = WT('erlang', 4), tBsd = WT('freebsd', 4), t200 = WT('two', 4), tRoad = WT('road', 5), tCont = WT('contention', 5);
  const tDies = WT('dies', 6), tCut = WT('cut', 6), tStop = WT('stopped', 7), tBox = WT('box', 7);
  const applyData = (t) => {
    const dead = t > tDies - 0.1 && t < Ls(7) - 0.1, multi = t > Ls(7) - 0.1;
    // how many phones are on: grows in L0, everyone in L2-3, recount in L4-5
    let on = N; if (t < Ls(1)) on = N * eo(seg(t, 0, tTwoM + 0.6)); else if (t > Ls(4) - 0.1 && t < Ls(6)) on = N * lerp(0.1, 1, eio(seg(t, t200, tCont + 0.4)));
    const blink = (i) => { const ph = (i * 0.618) % 1, k = (t * 0.7 + ph) % 1; return k < 0.05 ? 1 : 0; };
    const towers = multi ? [TOP, ...EXTRA.map((s) => s.group.position.clone().add(V3(0, 1.2, 0)))] : [TOP];
    const cutK = dead ? eo(seg(t, tDies - 0.1, tCut + 0.2)) : 0;
    for (let i = 0; i < N; i++) {
      const p = DP[i], vis = i < on; let tp = towers[0];
      if (multi) { let best = 1e9; for (const tw of towers) { const d = (tw.x - p.x) ** 2 + (tw.z - p.z) ** 2; if (d < best) { best = d; tp = tw; } } }
      const lk = vis ? 1 - cutK : 0; LP.set([p.x, p.y + 0.05, p.z, lerp(p.x, tp.x, lk), lerp(p.y + 0.05, tp.y, lk), lerp(p.z, tp.z, lk)], i * 6);
      const b = blink(i); col.set(dead ? '#3A4A40' : (b ? '#FFFFFF' : (t > tIdle - 0.2 && t < Ls(4) ? '#1C7A45' : '#25D366'))); if (!vis) col.set('#0E2018'); dots.setColorAt(i, col);
    }
    lineGeo.attributes.position.needsUpdate = true; dots.instanceColor.needsUpdate = true; lines.material.opacity = dead ? 0.3 * (1 - cutK) : 0.3;
    MAIN.lights.forEach((l, i) => l.material.emissive.set(dead ? (Math.sin(t * 20 + i) > 0 ? '#FF2A2A' : '#300000') : '#25D366'));
    EXTRA.forEach((s, i) => { const k = eob(seg(t, tStop + i * 0.2, tStop + 0.5 + i * 0.2)); s.group.visible = multi && k > 0.01; s.group.scale.setScalar(Math.max(0.01, k)); s.lights.forEach((l) => l.material.emissive.set('#25D366')); });
    // the counter
    let n = 2000000 * eo(seg(t, 0.3, tTwoM + 0.4)); if (t > Ls(4) - 0.1 && t < Ls(6)) n = lerp(200000, 2000000, eio(seg(t, tRoad, tCont + 0.4))); if (t >= Ls(6)) n = dead ? 0 : 2000000; if (multi) n = 500000;
    setTxt(COUNT, multi ? fmt(n) + ' / box' : fmt(Math.round(n / 1000) * 1000)); COUNT.group.position.set(0, 2.1, 0.1); COUNT.group.visible = t < Ls(2) - 0.1 || t > Ls(4) - 0.1;
    ERL.group.visible = BSD.group.visible = t > tErl - 0.2 && t < Ls(6) - 0.1; ERL.group.position.set(0, 1.15, 0.42); BSD.group.position.set(0, 0.88, 0.42); ERL.group.scale.setScalar(eob(seg(t, tErl - 0.2, tErl + 0.2)) + 0.01); BSD.group.scale.setScalar(eob(seg(t, tBsd - 0.2, tBsd + 0.2)) + 0.01);
    JAM.forEach((l, i) => { const k = seg(t, tRoad + i * 0.25, tRoad + 0.7 + i * 0.25); l.group.visible = t > tRoad - 1.5 && t < Ls(6) && k < 1; const a = i * 1.05; l.group.position.set(Math.cos(a) * (0.45 + k * 1.0), 1.2 + Math.sin(i) * 0.3 + k * 0.8, Math.sin(a) * (0.45 + k * 1.0) + 0.1); l.group.scale.setScalar(0.01 + (1 - k)); l.group.rotation.set(k * 5, k * 3, 0); });
  };
  const sets = {
    O: { ...O, reset(t) { mayaDesk(t); dash(2000000); } },
    R: { ...R, reset(t) { raviSofa(t); } },
    D: { ...D, reset(t) { applyData(t); } },
  };
  const { add, cut, tag, warn, done } = story(E, cam, sets);
  const head = (p, dy = 0.1) => p.headWorld().add(V3(0, dy, 0));
  const SCRN = () => lap.lid.localToWorld(V3(0, 0.12, 0));
  const overShoulder = (a, b) => (lt, d) => { const s = SCRN(), k = eio(lt / d); return { p: [s.x + lerp(a[0], b[0], k), s.y + lerp(a[1], b[1], k), s.z + lerp(a[2], b[2], k)], l: [s.x, s.y, s.z], fov: 34 }; };
  const deskFace = (a, b) => (lt, d) => { const k = eio(lt / d); return { p: camP(a, b, k), l: [0, 1.15, 0.1], fov: 32 }; };
  const orbit = (r0, r1, y0, y1, a0, a1, ly = 1.2, fov = 44) => (lt, d) => { const k = eio(lt / d), r = lerp(r0, r1, k), a = lerp(a0, a1, k); return { p: [Math.sin(a) * r, lerp(y0, y1, k), Math.cos(a) * r], l: [0, ly, 0], fov }; };

  // ===== L0 · Two million phones, connected to one server, at the same time.
  add({ id: 'S01', at: 0, set: 'D', note: 'cold open: rising over a sea of phones lighting up, every line running to one server',
    cam: orbit(3.4, 7.5, 1.0, 5.0, 0.3, 0.7, 0.5, 46), focus: () => TOP, aperture: 0.0008 });
  // ===== L1 · That's what WhatsApp's engineers reported, back in twenty twelve.
  add({ id: 'S02', at: cut(1), set: 'O', whip: [0.14, 0], note: "engineer Maya's dashboard: 2,000,000 open connections",
    cam: overShoulder([0.36, 0.46, -0.7], [0.3, 0.4, -0.58]), focus: SCRN, aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'focus'); dash(2000000); },
    overlay(lt, d, t) { warn('2012', 540, 300, seg(t, WT('twenty', 1) - 0.1, WT('twenty', 1) + 0.2)); } });
  add({ id: 'S03', at: WT('back', 1) - 0.2, set: 'O', cut: true, note: 'her face: proud grin',
    cam: deskFace([0.25, 1.42, 1.3], [0.18, 1.4, 1.12]), focus: () => head(maya, 0), aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'happy', eo(seg(lt, 0, 0.4)), false, { head: [0, 0, -4], look: [0, 2] }); dash(2000000); } });
  // ===== L2 · Every phone keeps one connection open, waiting for messages.
  add({ id: 'S04', at: cut(2), set: 'R', whip: [-0.14, 0], note: 'Ravi on his sofa, chat open, doing nothing',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.6, 1.4, 2.3], [0.45, 1.35, 2.0], k), l: [-0.33, 1.0, 0.2], fov: 34 }; },
    focus: () => rPhone.group.position, aperture: 0.003,
    update(lt, d, t) { raviSofa(t, 'calm'); } });
  add({ id: 'S05', at: tOpen - 0.15, set: 'D', whip: [0.14, 0], note: 'down at phone level: one phone, one line up to the server, staying open',
    cam: (lt, d) => { const p = DP[420], o = p.clone().normalize(), k = eio(lt / d); return { p: [p.x + o.x * lerp(0.5, 1.1, k) + 0.15, lerp(0.3, 0.8, k), p.z + o.z * lerp(0.5, 1.1, k)], l: [lerp(p.x, 0, k * 0.6), lerp(0.25, 1.0, k), lerp(p.z, 0, k * 0.6)], fov: 42 }; },
    focus: () => DP[420], aperture: 0.003 });
  // ===== L3 · Most of them just sit there, idle. So the hard part isn't speed. It's holding that many at once.
  add({ id: 'S06', at: cut(3), set: 'D', note: 'dim, waiting phones; only a few blink with a message',
    cam: orbit(5.0, 5.6, 1.8, 2.3, -0.6, -0.3, 0.3, 44), focus: () => V3(0, 0.4, 0), aperture: 0.0015,
    overlay(lt, d, t) { warn('IDLE', 540, 300, seg(t, tIdle - 0.05, tIdle + 0.2) * (1 - seg(t, tHold - 0.3, tHold - 0.1))); } });
  add({ id: 'S07', at: tHold - 0.3, set: 'D', note: 'crane up: all of them, at once',
    cam: orbit(5.0, 7.0, 2.5, 6.0, -0.3, 0.1, 0.2, 48), focus: () => TOP, aperture: 0.001,
    overlay(lt, d, t) { warn('HOLD THEM ALL', 540, 300, seg(lt, 0.3, 0.6)); } });
  // ===== L4 · They ran Erlang on FreeBSD, starting near two hundred thousand.
  add({ id: 'S08', at: cut(4), set: 'D', whip: [0.14, 0], note: 'the server up close: Erlang · FreeBSD plates, counter at 200,000',
    cam: orbit(3.4, 3.0, 1.3, 1.35, 0.2, 0.05, 1.15, 40), focus: () => V3(0, 1.0, 0.4), aperture: 0.002 });
  // ===== L5 · The road to two million was mostly removing contention.
  add({ id: 'S09', at: cut(5), set: 'D', note: 'red locks (things fighting over one resource) pop off the server; counter climbs to 2,000,000',
    cam: orbit(3.9, 4.6, 1.6, 2.0, -0.1, 0.25, 1.25, 42), focus: () => V3(0, 1.4, 0), aperture: 0.0015,
    overlay(lt, d, t) { warn('REMOVE CONTENTION', 540, 300, seg(t, tCont - 0.1, tCont + 0.2)); } });
  // ===== L6 · The catch: if that one box dies, two million people are cut off.
  add({ id: 'S10', at: cut(6), set: 'D', whip: [-0.14, 0], note: 'the server flashes red and dies; every line drops',
    cam: orbit(4.0, 5.0, 1.6, 2.6, 0.5, 0.75, 0.8, 44), focus: () => TOP, aperture: 0.0012,
    overlay(lt, d, t) { warn('CUT OFF', 540, 300, seg(t, tCut - 0.05, tCut + 0.25)); } });
  add({ id: 'S11', at: tCut + 0.15, set: 'R', whip: [0.14, 0], note: 'Ravi: Connecting… he frowns at his phone',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.05, 1.25, 1.25], [-0.1, 1.22, 1.08], k), l: [-0.35, 1.08, 0.2], fov: 32 }; },
    focus: () => head(ravi, 0), aperture: 0.004,
    update(lt, d, t) { raviSofa(t, 'puzzled', eo(seg(lt, 0, 0.4)), 'down', { head: [16, -6, 8] }); } });
  // ===== L7 · So later, they stopped chasing connections per box.
  add({ id: 'S12', at: cut(7), set: 'D', whip: [-0.14, 0], note: 'more servers rise; the phones split between them',
    cam: orbit(6.5, 7.5, 3.5, 4.5, 0.9, 1.2, 0.4, 48), focus: () => V3(0, 0.6, 0), aperture: 0.001 });
  // ===== L8 · Two million chats. One machine. Mostly waiting.
  add({ id: 'S13', at: cut(8), set: 'R', cut: true, note: "end: Ravi back online, idle again, the room's lamp glow; camera drifts away",
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.4, 1.3, 1.9], [0.9, 1.6, 3.2], k), l: [-0.3, 0.95, 0.2], fov: 36 }; },
    focus: () => head(ravi, 0), aperture: 0.002,
    update(lt, d, t) { raviSofa(t, 'calm'); },
    overlay(lt, d, t) { warn('MOSTLY WAITING', 540, 300, seg(t, WT('waiting', 8) - 0.1, WT('waiting', 8) + 0.2)); } });
  return done();
}
