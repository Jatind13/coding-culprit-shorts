// D13 · GIT SAYS 'DETACHED HEAD' · Story 3D. Maya at her desk (the terminal), and Maya inside the data world, walking
// along her commit history: HEAD is a glowing "you are here" sign above her; branches are flags planted on commits.
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { T } from './core/timing.js';
import { story, V3 } from './core/story.js';
import { Person, CAST_DATA } from './core/mh.js';
import * as P from './core/props.js';
import { office, dataVoid, slab, typeOn, ui } from './core/places.js';

export const CAST = { maya: 'cast/maya' };
export function buildShots(E, cam) {
  const O = office(E, { wall: '#E6E0F0', accent: '#F05133' }), D = dataVoid(E, { bg: '#120F1F', grid: '#F05133', fog: [7, 24] });
  const maya = new Person(CAST_DATA.maya, { skin: '#C99272', shirt: '#F2CC8F', pants: '#2F3F66', hair: '#1E1410', hairStyle: 'long', shoes: '#F0F0F0' });
  const lap = O.laptop;
  // ---------- the history: a rail of commit cubes along x, "main" flag at the tip
  const CX = [-3.0, -2.1, -1.2, -0.3, 0.6], TIP = 4, OLD = 1;
  const cube = (color, label) => { const g = new THREE.Group(); const b = P.rbox(0.42, 0.42, 0.42, 0.06, P.mat(color, { roughness: 0.3, clearcoat: 0.8, emissive: new THREE.Color(color), emissiveIntensity: 0.25 })); b.position.y = 0.21; g.add(b); const t = P.worldText(label, { size: 0.09, color: '#FFFFFF', font: '800 100px JetBrains Mono, monospace' }); t.position.set(0, 0.21, 0.215); g.add(t); D.scene.add(g); return { group: g, body: b }; };
  const C = CX.map((x, i) => { const c = cube('#4FB3FF', ['a1f', '3f2', '7bc', '9d0', 'e45'][i]); c.group.position.set(x, 0, 0); return c; });
  const rail = P.rbox(4.2, 0.03, 0.06, 0.01, P.glow('#4FB3FF', 1.2)); rail.position.set(-1.2, 0.02, 0); D.scene.add(rail);
  const DPOS = [V3(-1.5, 0, 0.95), V3(-0.9, 0, 1.9)];
  const DC = DPOS.map((p, i) => { const c = cube('#F2A33A', ['b72', 'c08'][i]); c.group.position.copy(p); return c; });
  const dRail = [0, 1].map(() => { const r = P.rbox(1.0, 0.03, 0.06, 0.01, P.glow('#F2A33A', 1.2)); D.scene.add(r); return r; });
  const flag = (name, color) => { const g = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 8), P.mat('#C9CDD3', { metalness: 0.8 })); pole.position.y = 0.6; g.add(pole); const cloth = P.rbox(0.5, 0.22, 0.02, 0.01, P.mat(color, { emissive: new THREE.Color(color), emissiveIntensity: 0.3 })); cloth.position.set(0.26, 1.06, 0); g.add(cloth); const t = P.worldText(name, { size: 0.1, color: '#FFFFFF', font: '900 110px Inter' }); t.position.set(0.26, 1.06, 0.015); g.add(t); D.scene.add(g); return { group: g, cloth }; };
  const MAIN = flag('main', '#3BA55D'); MAIN.group.position.set(CX[TIP] + 0.25, 0.42, -0.1);
  const RESCUE = flag('rescue', '#3BA55D');
  const HEAD = new THREE.Group(); { const s = P.rbox(0.62, 0.24, 0.05, 0.05, P.mat('#FFD84A', { emissive: new THREE.Color('#FFD84A'), emissiveIntensity: 0.6 })); HEAD.add(s); const t = P.worldText('HEAD', { size: 0.15, color: '#14171F', font: '900 120px Inter' }); t.position.z = 0.03; HEAD.add(t); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 4), P.mat('#FFD84A', { emissive: new THREE.Color('#FFD84A'), emissiveIntensity: 0.6 })); tip.rotation.x = Math.PI; tip.position.y = -0.2; HEAD.add(tip); } D.scene.add(HEAD);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), new THREE.MeshBasicMaterial({ color: '#FFD84A', toneMapped: false })); D.scene.add(beam);
  const LOG = slab('', { w: 1.6, h: 0.9, color: '#1A1626', fg: '#FFD84A' }); D.scene.add(LOG.group);
  let logDrawn = false; const drawLog = () => { if (logDrawn) return; logDrawn = true; const s = LOG.group.children[1]; s.material.map.image.getContext('2d'); };
  void drawLog;
  const logScr = (() => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 576; const x = cv.getContext('2d'); x.fillStyle = '#1A1626'; x.fillRect(0, 0, 1024, 576); x.font = '800 56px Inter'; x.fillStyle = '#FFFFFF'; x.fillText('git reflog', 50, 80); x.font = '600 40px JetBrains Mono, monospace';
    [['e45', 'HEAD@{0}: checkout: moving to main', '#C9CDD3'], ['c08', 'HEAD@{1}: commit: fix the chart', '#FFD84A'], ['b72', 'HEAD@{2}: commit: try new layout', '#FFD84A'], ['3f2', 'HEAD@{3}: checkout: moving to 3f2', '#C9CDD3']].forEach(([h, s, c], i) => { x.fillStyle = c; x.fillText(`${h}  ${s}`, 50, 180 + i * 90); });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * 1.25, 0.9 * 1.25), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); D.scene.add(m); return m; })();
  LOG.group.visible = false;
  const gray = P.mat('#3A3F48', { roughness: 0.6 }), orange = DC[0].body.material;

  const WT = (word, line, k = 0) => { const ws = T.words.filter((w) => w.line === line && w.w.toLowerCase().replace(/[^a-z0-9']/g, '').startsWith(word)); return (ws[k] || ws[0] || { s: T.lines[line].start }).s; };
  const Ls = (i) => T.lines[i].start;
  const camP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  // ---------- timeline of the history world
  const tChk = WT('checked', 2), tDet = WT('detached', 2, 0) > tChk ? WT('detached', 2) : WT("that's", 2) + 0.2, tCommit = WT('commit', 3), tNoBr = WT('no', 3);
  const tSw = WT('switches', 4), tOrph = WT('orphaned', 4), tGc = WT('garbage', 4), tFix = Ls(5), tName = WT('name', 5), tHold = WT('holds', 6), tRef = WT('reflog', 7), tDays = WT('thirty', 7);
  const world = (t) => {
    // where Maya stands (on the rail) and which way she walks
    let pos = V3(CX[TIP] - 0.45, 0, 0.55), walk = 0, dir = 0, headAt = null, attached = true, dk = [0, 0], dGray = 0, dGone = 0, rescue = 0;
    if (t > tChk - 0.6) { const k = eio(seg(t, tChk - 0.6, tChk + 1.6)); pos = V3(lerp(CX[TIP] - 0.45, CX[OLD] - 0.45, k), 0, 0.55); walk = k > 0 && k < 1 ? 1 : 0; dir = -Math.PI / 2; attached = t < tChk + 0.2; }
    if (t > Ls(3) - 0.2) { dk = [eob(seg(t, tCommit - 0.2, tCommit + 0.25)), eob(seg(t, tCommit + 0.3, tCommit + 0.75))]; const k = eio(seg(t, tCommit, tNoBr)); pos = V3(CX[OLD] - 0.45, 0, 0.55).lerp(DPOS[1].clone().add(V3(-0.5, 0, 0.35)), k); walk = k > 0 && k < 1 ? 1 : 0; dir = 0.6; }
    if (t > Ls(4) - 0.1 && t < tFix - 0.1) { const k = eio(seg(t, tSw - 0.2, tSw + 1.8)); pos = DPOS[1].clone().add(V3(-0.5, 0, 0.35)).lerp(V3(CX[TIP] - 0.45, 0, 0.55), k); walk = k > 0 && k < 1 ? 1 : 0; dir = 1.9; attached = k > 0.95; dGray = seg(t, tOrph - 0.2, tOrph + 0.2); dGone = eio(seg(t, tGc, tGc + 0.9)); }
    if (t >= tFix - 0.1) { dk = [1, 1]; pos = DPOS[1].clone().add(V3(-0.5, 0, 0.35)); dir = 0.6; attached = t > tName; rescue = eob(seg(t, tName - 0.3, tName + 0.2)); }
    if (t > Ls(7) - 0.1) { pos = V3(CX[TIP] - 0.45, 0, 0.55); attached = true; dGray = 0.6; rescue = 0; }
    headAt = pos.clone().add(V3(0.05, 2.15, 0));
    return { pos, walk, dir, headAt, attached, dk, dGray, dGone, rescue };
  };
  const applyWorld = (t) => {
    const w = world(t);
    D.scene.add(maya.group); maya.group.position.copy(w.pos); maya.group.rotation.y = w.walk ? w.dir : 0.2;
    if (w.walk) maya.walk(t * 4.2, 1, maya.withFace({ head: [4, 0, 0] }, 'focus')); else maya.pose(maya.withFace({ shL: [8, 0, 8], shR: [8, 0, 8], elL: 10, elR: 10, head: [-6, 10, 0], look: [10, 4] }, 'calm')); maya.life(t, 0.8);
    HEAD.position.copy(w.headAt).add(V3(0, Math.sin(t * 2.4) * 0.03, 0)); HEAD.rotation.y = 0.15;
    // the beam: from HEAD to what it points at (the main flag when attached, the commit under her when detached)
    let target = MAIN.cloth.getWorldPosition(new THREE.Vector3());
    if (!w.attached) { const cand = [...C.map((c) => c.group.position), ...DC.map((c) => c.group.position)]; let best = cand[0]; for (const c of cand) if (c.distanceTo(w.pos) < best.distanceTo(w.pos)) best = c; target = best.clone().add(V3(0, 0.45, 0)); }
    if (w.rescue > 0.5) target = RESCUE.cloth.getWorldPosition(new THREE.Vector3());
    const a = HEAD.position.clone().add(V3(0, -0.28, 0)), d = target.clone().sub(a); beam.scale.y = d.length(); beam.position.copy(a).addScaledVector(d, 0.5); beam.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); beam.material.color.set(w.attached ? '#FFD84A' : '#FF7A3A');
    DC.forEach((c, i) => { const k = w.dk[i] * (1 - w.dGone); c.group.visible = k > 0.01; c.group.scale.setScalar(Math.max(0.01, k)); c.body.material = w.dGray > 0.5 ? gray : orange; c.group.position.y = -w.dGone * 0.3; });
    dRail.forEach((r, i) => { const a2 = i ? DPOS[0] : C[OLD].group.position, b = DPOS[i], k = w.dk[i] * (1 - w.dGone); r.visible = k > 0.01; const dd = b.clone().sub(a2); r.scale.set(dd.length() / 1.0 * k, 1, 1); r.position.copy(a2).addScaledVector(dd, 0.5 * k).add(V3(0, 0.02, 0)); r.rotation.y = -Math.atan2(dd.z, dd.x); r.material = w.dGray > 0.5 ? gray : r.material; });
    RESCUE.group.visible = w.rescue > 0.01 || (t > tHold - 0.5 && t < Ls(7) - 0.1); RESCUE.group.position.copy(DPOS[1]).add(V3(0.25, 0.42, -0.1)); RESCUE.group.scale.setScalar(Math.max(0.01, t > tHold - 0.5 ? 1 : w.rescue));
    logScr.visible = t > tRef - 0.3; logScr.position.set(-0.7, 1.4, 1.6); logScr.rotation.y = 0.05; logScr.scale.setScalar((eob(seg(t, tRef - 0.3, tRef + 0.2)) + 0.01) * 0.55);
  };
  // ---------- Maya at the desk
  const mayaDesk = (t, face = 'focus', k = 1, type = true, extra = {}) => {
    O.scene.add(maya.group); maya.group.position.set(0, 0, 0.02); maya.group.rotation.y = 0;
    maya.sit(maya.withFace({ shL: [30, 0, 10], shR: [30, 0, 10], elL: 60, elR: 60, spine: [10, 0, 0], head: [8, 0, 0], look: [0, 12], ...extra }, face, k)); maya.B.root.position.y = 0.56; maya.life(t, 0.7);
    maya.group.updateMatrixWorld(true); typeOn(maya, lap, t, type ? 1 : 0);
  };
  const term = (kind, t = 0) => lap.draw((c, w, h) => { ui.bg(c, w, h, '#14121C'); const L = (s, y, col = '#E6E1F5', sz = 26) => ui.text(c, s, 30, y, { size: sz, align: 'left', color: col, weight: 600, font: 'JetBrains Mono' });
    L('~/dashboard $ git checkout 3f2', 50, '#9CF2C0');
    if (kind === 'det') { L("You are in 'detached HEAD' state.", 110, '#FFD84A', 28); L('You can look around, make', 160); L('experimental changes and commit', 200); L('them...', 240); L('HEAD is now at 3f2', 300, '#FF7A8A', 28); }
    if (kind === 'fix') { L("You are in 'detached HEAD' state.", 110, '#FFD84A', 28); const s = 'git switch -c rescue'; L('~/dashboard $ ' + s.slice(0, Math.floor(clamp(t * 9, 0, s.length))), 200, '#9CF2C0', 28); if (t > 2.6) L("Switched to a new branch 'rescue'", 260, '#3BE37A', 28); } });
  const sets = {
    O: { ...O, reset(t) { if (W.shot && W.shot.set === 'O') mayaDesk(t); term('det'); } },
    D: { ...D, reset(t) { if (W.shot && W.shot.set === 'D') applyWorld(t); } },
  };
  const { add, cut, tag, warn, done, world: W } = story(E, cam, sets);
  const head = (p, dy = 0.1) => p.headWorld().add(V3(0, dy, 0));
  const SCRN = () => lap.lid.localToWorld(V3(0, 0.12, 0));
  const overShoulder = (a, b) => (lt, d) => { const s = SCRN(), k = eio(lt / d); return { p: [s.x + lerp(a[0], b[0], k), s.y + lerp(a[1], b[1], k), s.z + lerp(a[2], b[2], k)], l: [s.x, s.y, s.z], fov: 34 }; };
  const deskFace = (a, b) => (lt, d) => { const k = eio(lt / d); return { p: camP(a, b, k), l: [0, 1.15, 0.1], fov: 32 }; };
  const follow = (dx, dy, dz, ly = 1.1, fov = 42) => (lt, d) => { const w = world(W.shot.at + lt); return { p: [w.pos.x + dx, dy, w.pos.z + dz], l: [w.pos.x + dx * 0.25, ly, w.pos.z - 0.2], fov }; };

  // ===== L0 · Maya's terminal says: detached HEAD. Her work isn't gone. Yet.
  add({ id: 'S01', at: 0, set: 'O', note: "cold open: high over her shoulder, the terminal: You are in 'detached HEAD' state",
    cam: overShoulder([0.36, 0.46, -0.7], [0.3, 0.4, -0.58]), focus: SCRN, aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'focus', 1, false); term('det'); } });
  add({ id: 'S02', at: WT('her', 0) - 0.2, set: 'O', cut: true, note: 'her face: panic',
    cam: deskFace([0.22, 1.42, 1.3], [0.16, 1.4, 1.12]), focus: () => head(maya, 0), aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'fear', eo(seg(lt, 0, 0.3)), false, { head: [0, 0, 5], look: [0, 2] }); term('det'); },
    overlay(lt, d, t) { warn('YET.', 540, 300, seg(t, WT('yet', 0) - 0.05, WT('yet', 0) + 0.2)); } });
  // ===== L1 · HEAD is Git's you are here pointer. Normally, it points at a branch.
  add({ id: 'S03', at: cut(1), set: 'D', whip: [0.14, 0], note: 'inside her history: Maya stands at the newest commit; a glowing HEAD sign above her points at the main flag',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([1.6, 2.0, 3.8], [1.1, 1.95, 3.2], k), l: [0.1, 1.45, 0.3], fov: 42 }; },
    focus: () => V3(0.2, 1.2, 0.5), aperture: 0.0015,
    overlay(lt, d, t) { tag('YOU ARE HERE', HEAD.position, -190, -120, seg(t, WT('you', 1) - 0.1, WT('you', 1) + 0.2)); } });
  // ===== L2 · She checked out an old commit, so HEAD points straight at that commit. That's detached.
  add({ id: 'S04', at: cut(2), set: 'D', note: 'she walks back along the rail to an old commit; HEAD comes with her and now points at the cube, not a flag',
    cam: follow(0.9, 1.95, 3.0, 1.45), focus: () => world(W.shot.at + W.lt).pos.clone().add(V3(0, 1.2, 0)), aperture: 0.0015,
    overlay(lt, d, t) { warn('DETACHED', 540, 300, seg(t, tDet - 0.05, tDet + 0.25)); } });
  // ===== L3 · She can still commit there, but no branch is holding those commits.
  add({ id: 'S05', at: cut(3), set: 'D', whip: [-0.14, 0], note: 'two new orange commits sprout sideways; no flag on them',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.5, 2.4, 5.0], [0.3, 2.3, 4.6], k), l: [-1.3, 1.0, 1.0], fov: 42 }; },
    focus: () => DPOS[0], aperture: 0.0015,
    overlay(lt, d, t) { warn('NO BRANCH', 540, 300, seg(t, tNoBr - 0.05, tNoBr + 0.25)); } });
  // ===== L4 · If she switches away, they're orphaned, and eventually Git garbage collects them.
  add({ id: 'S06', at: cut(4), set: 'D', note: 'she walks back to main; behind her the orange commits go grey and sink away',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.6, 2.2, 4.2], [-0.2, 2.6, 4.8], k), l: [-0.9, 0.6, 0.8], fov: 44 }; },
    focus: () => DPOS[1], aperture: 0.0012,
    overlay(lt, d, t) { warn('ORPHANED', 540, 300, seg(t, tOrph - 0.05, tOrph + 0.2) * (1 - seg(t, tGc - 0.2, tGc))); warn('DELETED', 540, 300, seg(t, tGc + 0.3, tGc + 0.6)); } });
  // ===== L5 · The fix: before she leaves, git switch dash c, and give it a name.
  add({ id: 'S07', at: cut(5), set: 'O', whip: [0.14, 0], note: 'back at the desk: she types git switch -c rescue',
    cam: overShoulder([0.36, 0.46, -0.7], [0.3, 0.4, -0.6]), focus: SCRN, aperture: 0.004,
    update(lt, d, t) { mayaDesk(t, 'focus'); term('fix', lt); } });
  add({ id: 'S08', at: tName - 0.5, set: 'D', whip: [-0.14, 0], note: 'a green "rescue" flag slams into her newest orange commit',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([0.2, 1.9, 4.4], [0.0, 1.85, 4.1], k), l: [-0.8, 1.1, 1.8], fov: 40 }; },
    focus: () => DPOS[1], aperture: 0.002 });
  // ===== L6 · Now a branch holds them.
  add({ id: 'S09', at: cut(6), set: 'D', note: 'the flag holds; HEAD points at rescue',
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.3, 1.7, 3.9], [-0.5, 1.75, 3.6], k), l: [-0.75, 1.1, 1.8], fov: 40 }; },
    focus: () => DPOS[1], aperture: 0.002 });
  // ===== L7 · Already left? Git reflog still remembers, usually for about thirty days.
  add({ id: 'S10', at: cut(7), set: 'D', whip: [0.14, 0], note: "already gone? the reflog: a glowing diary of everywhere HEAD has been",
    cam: (lt, d) => { const k = eio(lt / d); return { p: camP([-0.6, 1.5, 4.9], [-0.7, 1.45, 4.5], k), l: [-0.7, 1.3, 1.6], fov: 40 }; },
    focus: () => V3(-1.6, 1.4, 1.4), aperture: 0.002,
    overlay(lt, d, t) { warn('~30 DAYS', 540, 300, seg(t, tDays - 0.05, tDays + 0.25)); } });
  add({ id: 'S11', at: tDays + 0.4, set: 'O', cut: true, note: 'end: her face, relief',
    cam: deskFace([0.22, 1.42, 1.25], [0.35, 1.5, 1.7]), focus: () => head(maya, 0), aperture: 0.003,
    update(lt, d, t) { mayaDesk(t, 'relief', eo(seg(lt, 0, 0.4)), false, { head: [-2, 0, -4], look: [0, 0] }); term('fix', 5); } });
  return done();
}
