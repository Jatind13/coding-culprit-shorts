// D13 · GIT DETACHED HEAD. World: a vertical commit graph. main (left column, amber tag at the tip), HEAD as a mint
// marker beside whichever commit you are on, and two commits made while detached (right column).
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import * as K from './core/kit.js';
import { stamp, bigNum, terminal } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const MX = -0.22, DX = 0.32, Y0 = 0.4, DY = 0.42;
  const M = [0, 1, 2, 3, 4].map((i) => V3(MX, Y0 + i * DY, 0)), D = [1, 2].map((i) => V3(DX, M[1].y + i * DY, 0));
  const mk = (p, c) => { const b = K.block({ s: 0.2, color: c, k: 0.45 }); b.position.copy(p); scene.add(b); return b; };
  const MB = M.map((p) => mk(p, 'cyan')), DB = D.map((p) => mk(p, 'violet'));
  const edge = (a, b, c) => { const p = K.path([[a.x, a.y, a.z], [(a.x + b.x) / 2, (a.y + b.y) / 2, 0], [b.x, b.y, b.z]], { color: c, k: 0.05, r: 0.006 }); scene.add(p.group); return p; };
  for (let i = 0; i < 4; i++) edge(M[i], M[i + 1], 'cyan');
  const DE = [edge(M[1], D[0], 'violet'), edge(D[0], D[1], 'violet')];
  scene.add(base(1.6, 0.8, V3(0, 0, 0)));
  const HEAD = K.orb({ color: 'mint', r: 0.06 }); scene.add(HEAD);
  const TAG = K.block({ s: 0.12, color: 'amber', k: 1.4 }); TAG.position.copy(M[4]).add(V3(-0.42, 0, 0)); scene.add(TAG);
  const TAGF = K.block({ s: 0.12, color: 'mint', k: 1.4 }); TAGF.position.copy(D[1]).add(V3(0.36, 0, 0)); scene.add(TAGF);
  const headAt = (p, side = -1, dx = 0.26) => p.clone().add(V3(side * dx, 0, 0));
  const setD = (mode, k = 1) => { // mode: hidden | live | grey | saved
    DB.forEach((b, i) => { b.visible = mode !== 'hidden'; b.scale.setScalar(Math.max(0.001, k)); b.material.emissive.set(mode === 'grey' ? '#3A4252' : mode === 'saved' ? C.mint : C.violet); });
    DE.forEach((e) => { e.group.visible = mode !== 'hidden' && k > 0.05; });
  };
  const world = {
    scene,
    reset(t) { setD('hidden'); TAGF.visible = false; HEAD.position.copy(headAt(M[4])); TAG.rotation.y = t; TAGF.rotation.y = t; },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const FRONT = (lt, d, y = 1.25, z0 = 4.4, z1 = 4.1, x0 = 0.35, x1 = 0.15) => { const k = eio(lt / d); return { p: [lerp(x0, x1, k) * 0.3, y + 0.35, lerp(z0, z1, k) + 0.5], l: [0, y, 0], fov: 46 }; };
  const hl = (text, p, side, k, color) => label(text, p, side * 150, -70, k, color);
  const tags = (lt, k = 1) => { label('HEAD', HEAD.position, -110, 40, k, 'mint'); label('main', TAG.position, -90, -50, k, 'amber'); };

  add({ id: 'S01', at: cut(0), note: 'hook: HEAD sitting on an old commit, warning; title', chapter: null,
    cam: (lt, d) => FRONT(lt, d, 1.1, 5.0, 4.5, -0.3, 0.1),
    update(lt) { HEAD.position.copy(headAt(M[1])); setD('live'); },
    overlay(lt, d) { hook(lt, d, 'DETACHED HEAD', "YOUR WORK ISN'T GONE. YET.", 'coral', 110); } });

  add({ id: 'S02', at: cut(1), note: 'HEAD is your pointer; normally it points at a branch (main)', chapter: { n: 1, title: 'What HEAD is', sub: 'a pointer' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => FRONT(lt, d, 1.5, 4.2, 4.0),
    update(lt) {},
    overlay(lt) { const tP = W('pointer', 1), tB = W('branch', 1); label('main', TAG.position, -90, -50, seg(lt, tB - 0.3, tB), 'amber'); hl('HEAD = you are here', HEAD.position, -1, seg(lt, tP - 0.3, tP + 0.1), 'mint'); if (lt > tB) label('HEAD → main', M[4], 170, 120, seg(lt, tB + 0.1, tB + 0.5), 'mint'); } });

  add({ id: 'S03', at: cut(2), note: 'check out an old commit: HEAD slides down to it. detached', chapter: { n: 1, title: 'What HEAD is', sub: 'a pointer' },
    cam: (lt, d) => FRONT(lt, d, 1.2, 4.2, 4.0),
    update(lt) { const tO = W('old', 2), u = eio(seg(lt, tO, tO + 0.9)); HEAD.position.copy(headAt(M[4])).lerp(headAt(M[1]), u); },
    overlay(lt) { tags(lt);  const tO = W('old', 2), tD = W('detached.', 2); terminal([['$ git checkout a1b2c3d', 'white']], 80, 360, 920, { k: seg(lt, 0.2, 0.5), typed: (lt - 0.3) * 30 }); stamp('DETACHED', 540, 640, { color: 'coral', k: seg(lt, tD - 0.2, tD + 0.2), size: 64 }); } });

  add({ id: 'S04', at: cut(3), note: 'you can still commit: two violet commits grow from the old one; no branch holds them', chapter: { n: 1, title: 'What HEAD is', sub: 'a pointer' },
    cam: (lt, d) => FRONT(lt, d, 1.3, 4.0, 3.8, 0.4, 0.3),
    update(lt) { const tC = W('commit', 3), k = eob(seg(lt, tC - 0.1, tC + 0.5)); setD('live', k); const j = lt < tC + 0.3 ? -1 : lt < tC + 1.0 ? 0 : 1; HEAD.position.copy(j < 0 ? headAt(M[1]) : headAt(D[j], 1, 0.22)); },
    overlay(lt) { tags(lt);  const tN = W('no', 3); label('no branch holds these', D[0], 170, 110, seg(lt, tN - 0.2, tN + 0.2), 'coral'); } });

  add({ id: 'S05', at: cut(4), note: 'switch away: HEAD jumps back to main; the violet commits go grey and shrink away', chapter: { n: 2, title: 'Switch away', sub: 'and they are orphaned' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => FRONT(lt, d, 1.3, 4.4, 4.6, 0.2, 0.3),
    update(lt) { const tS = 0.2, tO = W('orphaned.', 4), tG = W('garbage', 4); HEAD.position.copy(headAt(D[1], 1, 0.22)).lerp(headAt(M[4]), eio(seg(lt, tS, tS + 0.8))); setD(lt > tO - 0.2 ? 'grey' : 'live', 1 - eio(seg(lt, tG, tG + 1.2))); },
    overlay(lt) { tags(lt);  const tO = W('orphaned.', 4), tG = W('garbage', 4); terminal([['$ git switch main', 'white'], [lt > tO ? 'warning: leaving 2 commits behind' : '', 'coral']], 80, 360, 920, { k: seg(lt, 0.1, 0.4), typed: (lt - 0.2) * 34 }); stamp('ORPHANED', 540, 1100, { color: 'coral', k: seg(lt, tO - 0.2, tO + 0.2) * (1 - seg(lt, tG + 1.0, tG + 1.4)), size: 60 }); } });

  add({ id: 'S06', at: cut(5), note: 'the fix: still on the detached commit, git switch -c gives them a name; tag appears, commits turn mint', chapter: { n: 3, title: 'The fix', sub: 'name it before you leave' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => FRONT(lt, d, 1.4, 4.0, 3.8, 0.4, 0.25),
    update(lt) { const tN = W('name.', 5); HEAD.position.copy(headAt(D[1], 1, 0.22)); setD(lt > tN ? 'saved' : 'live'); TAGF.visible = lt > tN; TAGF.scale.setScalar(eob(seg(lt, tN, tN + 0.4)) + 0.001); },
    overlay(lt) { tags(lt);  const tN = W('name.', 5), tH = W('holds', 5); terminal([['$ git switch -c my-fix', 'mint']], 80, 360, 920, { k: seg(lt, 0.3, 0.6), typed: (lt - W('switch', 5)) * 24 }); hl('my-fix (a branch)', TAGF.position, 1, seg(lt, tN + 0.2, tN + 0.5), 'mint'); stamp('SAFE', 540, 1100, { color: 'mint', k: seg(lt, tH - 0.1, tH + 0.3), size: 64, rot: -0.04 }); } });

  add({ id: 'S07', at: cut(6), note: 'already left? reflog still lists them; ghost commits come back', chapter: { n: 3, title: 'The fix', sub: 'name it before you leave' },
    cam: (lt, d) => FRONT(lt, d, 1.75, 5.6, 5.8, 0.1, 0.3),
    update(lt) { const tR = W('reflog', 6); setD('grey', 0.6 + 0.4 * eob(seg(lt, tR, tR + 0.6))); },
    overlay(lt) { tags(lt);  const tR = W('reflog', 6), tT = W('thirty', 6); terminal([['$ git reflog', 'white'], ['f9e8d7c HEAD@{1}: commit: wip 2', 'amber'], ['c4d5e6f HEAD@{2}: commit: wip 1', 'amber']], 80, 360, 920, { k: seg(lt, tR - 0.3, tR), typed: (lt - tR) * 40 }); bigNum('~30 DAYS', 540, 700, { size: 110, color: 'mint', k: seg(lt, tT - 0.2, tT + 0.2), sub: 'default reflog expiry for these' }); } });

  cue(cut(2) + W('old', 2), 'slide', { db: -6, dur: 0.6 }); cue(cut(3) + W('commit', 3), 'pop', { db: -6 }); cue(cut(4) + W('orphaned.', 4), 'thud', { db: -4 }); cue(cut(5) + W('name.', 5), 'sparkle', { db: -8 });
  return { ...done(3), world };
}
