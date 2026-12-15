// D12 · 2 MILLION CONNECTIONS ON ONE SERVER (WhatsApp, 2012). World: one cyan server in the middle, a cloud of
// phone dots around it, each one with a thin open connection back to the box.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import * as K from './core/kit.js';
import { stamp, bigNum, terminal } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 26] }).scene;
  const SV = V3(0, 0, -0.9), TOP = V3(0, 1.35, -0.9);
  const srv = K.server({ units: 6, w: 0.8, d: 0.7, uh: 0.22, accent: 'cyan' }); srv.group.position.copy(SV); scene.add(srv.group, base(1.1, 1.0, SV));
  const N = 900, L = 140;
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), N);
  const pos = [], tmp = new THREE.Object3D();
  for (let i = 0; i < N; i++) { const a = rnd(i * 3 + 1) * Math.PI * 2, r = 1.0 + rnd(i * 3 + 2) * 1.6, y = 0.15 + rnd(i * 3 + 3) * 2.3; pos.push(V3(SV.x + Math.cos(a) * r, y, SV.z + Math.sin(a) * r * 0.9)); }
  scene.add(dots);
  const lg = new THREE.BufferGeometry(), la = new Float32Array(L * 6);
  for (let i = 0; i < L; i++) { const p = pos[i * 6]; la.set([p.x, p.y, p.z, TOP.x, TOP.y, TOP.z], i * 6); }
  lg.setAttribute('position', new THREE.BufferAttribute(la, 3));
  const lm = new THREE.LineBasicMaterial({ color: C.cyan, transparent: true, opacity: 0.22, toneMapped: false });
  const lines = new THREE.LineSegments(lg, lm); scene.add(lines);
  const ONE = V3(-0.75, 0.95, 0.6); // a single phone we follow
  const OP = K.path([[ONE.x, ONE.y, ONE.z], [-0.4, 1.6, 0.0], [TOP.x, TOP.y, TOP.z]], { color: 'mint', k: 0.05, r: 0.005 }); scene.add(OP.group);
  const one = K.orb({ color: 'mint', r: 0.05 }); scene.add(one);
  const ping = K.orb({ color: 'mint', r: 0.035 }); scene.add(ping);
  const col = new THREE.Color();
  // n = how many dots are shown (0..1), mode: 'live' | 'idle' | 'dead'
  const setDots = (n, mode, t) => {
    const shown = Math.floor(N * n);
    for (let i = 0; i < N; i++) {
      tmp.position.copy(pos[i]); tmp.scale.setScalar(i < shown ? 1 : 0.0001); tmp.updateMatrix(); dots.setMatrixAt(i, tmp.matrix);
      if (mode === 'dead') col.set(C.coral).multiplyScalar(0.7);
      else if (mode === 'idle') { const busy = rnd(i * 7 + Math.floor(t * 3)) > 0.95; col.set(busy ? C.mint : '#5A6478'); }
      else col.set(i % 5 === 0 ? C.mint : C.cyan);
      dots.setColorAt(i, col);
    }
    dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
    lg.setDrawRange(0, Math.floor(L * n) * 2);
  };
  const world = {
    scene,
    reset(t) { one.visible = false; OP.group.visible = false; ping.visible = false; lines.visible = true; lm.color.set(C.cyan); lm.opacity = 0.22; setDots(1, 'live', t); srv.group.traverse((o) => { if (o.material && o.material.emissive && o.userData.c0 === undefined) o.userData.c0 = o.material.emissive.getHex(); if (o.userData.c0 !== undefined) o.material.emissive.setHex(o.userData.c0); }); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const ORBIT = (lt, d, r0 = 5.2, r1 = 4.8, a0 = 0.15, a1 = 0.35, y = 2.6) => { const k = eio(lt / d), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { p: [SV.x + Math.sin(a) * r, y, SV.z + Math.cos(a) * r], l: [SV.x, 1.1, SV.z], fov: 48 }; };
  const count = (lt, t0, t1) => Math.round(2000000 * eo(seg(lt, t0, t1)));

  add({ id: 'S01', at: cut(0), note: 'hook: the dot cloud fills in around the server while a counter runs to 2,000,000', chapter: null,
    cam: (lt, d) => ORBIT(lt, d, 6.0, 5.2, -0.2, 0.15, 2.4),
    update(lt, d) { setDots(eo(seg(lt, 0, d - 0.3)), 'live', lt); },
    overlay(lt, d) { hook(lt, d, '2,000,000 PHONES', 'ONE SERVER', 'cyan', 104); bigNum(count(lt, 0, d - 0.3).toLocaleString('en-US'), 540, 560, { size: 96, color: 'white', k: seg(lt, 0.3, 0.6), sub: 'open connections' }); } });

  add({ id: 'S02', at: cut(1), note: '2012: WhatsApp engineering blog', chapter: { n: 1, title: 'One box, 2M phones', sub: 'WhatsApp · 2012' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => ORBIT(lt, d, 4.6, 4.3, 0.4, 0.55, 2.2),
    update(lt) {},
    overlay(lt) { const t = W('2012', 1); terminal([["WhatsApp engineering blog", 'white'], ['"over 2 million tcp connections"', 'cyan'], ['January 2012', 'mint']], 80, 360, 920, { k: seg(lt, 0.2, 0.6), typed: (lt - 0.3) * 30 }); } });

  add({ id: 'S03', at: cut(2), note: 'follow one phone: its connection stays open, waiting', chapter: { n: 1, title: 'One box, 2M phones', sub: 'WhatsApp · 2012' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.4, 0.2, k), lerp(1.9, 1.8, k), lerp(3.9, 3.6, k)], l: [-0.3, 1.1, -0.1], fov: 46 }; },
    update(lt) { setDots(1, 'idle', lt); lm.opacity = 0.12; one.visible = true; one.position.copy(ONE); one.scale.setScalar(1 + 0.15 * Math.sin(lt * 4)); OP.group.visible = true; const u = (lt * 0.5) % 1; ping.visible = lt > 1.5; ping.position.copy(OP.at(u)); },
    overlay(lt) { const t = W('open', 2); label('one phone', ONE.clone().add(V3(0, 0.08, 0)), -120, -120, seg(lt, 0.3, 0.6), 'mint'); label('connection: open', OP.at(0.5), 160, -80, seg(lt, t - 0.2, t + 0.2), 'cyan'); } });

  add({ id: 'S04', at: cut(3), note: 'most are idle (grey), a few blink mint; it is about holding, not speed', chapter: { n: 2, title: 'Hold, not speed', sub: 'most are idle' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => ORBIT(lt, d, 5.4, 5.0, -0.35, -0.15, 2.8),
    update(lt) { setDots(1, 'idle', lt); lm.opacity = 0.1; },
    overlay(lt) { const t = W('holding', 3); stamp('HOLD, NOT SPEED', 540, 520, { color: 'mint', k: seg(lt, t - 0.2, t + 0.2), size: 64, rot: -0.04 }); } });

  add({ id: 'S05', at: cut(4), note: 'Erlang on FreeBSD; 200K at first, 2M after removing contention', chapter: { n: 2, title: 'Hold, not speed', sub: 'most are idle' },
    cam: (lt, d) => ORBIT(lt, d, 4.8, 4.4, 0.25, 0.45, 2.3),
    update(lt, d) { const t2 = W('road', 4), t3 = W('contention', 4); setDots(lt < t2 ? 0.1 : lerp(0.1, 1, eo(seg(lt, t2, t3 + 0.4))), 'live', lt); },
    overlay(lt) { const t1 = W('two', 4), t2 = W('road', 4), t3 = W('contention', 4); terminal([['Erlang  +  FreeBSD', 'white'], ['start: ~200,000', 'amber'], [lt > t2 ? '→ 2,000,000: contention fixes' : '', 'mint']], 80, 360, 920, { k: seg(lt, 0.2, 0.6), typed: (lt - 0.3) * 26 }); bigNum(lt < t2 ? '200K' : '2M', 540, 680, { size: 120, color: lt < t2 ? 'amber' : 'mint', k: seg(lt, t1 - 0.3, t1) }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: the box dies, every dot turns coral and the lines drop; later: fewer per box', chapter: { n: 3, title: 'The catch', sub: 'one box, one blast radius' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => ORBIT(lt, d, 5.0, 5.6, 0.0, -0.1, 2.6),
    update(lt) { const t = W('cut', 5); if (lt > t) { setDots(1, 'dead', lt); lines.visible = false; srv.group.traverse((o) => { if (o.userData.c0 !== undefined) o.material.emissive.set(C.coral).multiplyScalar(0.3); }); } },
    overlay(lt) { const t = W('cut', 5), t2 = W('Later', 5); stamp('2,000,000 CUT OFF', 540, 640, { color: 'coral', k: seg(lt, t - 0.1, t + 0.3), size: 62 }); terminal([['later: fewer connections per box', 'mint']], 80, 360, 920, { k: seg(lt, t2 - 0.2, t2 + 0.2), typed: (lt - t2) * 30 }); } });

  add({ id: 'S07', at: cut(6), note: 'outro: calm, mostly idle cloud; 2M, 1 box', chapter: { n: 3, title: 'The catch', sub: 'one box, one blast radius' },
    cam: (lt, d) => ORBIT(lt, d, 5.6, 6.2, 0.5, 0.8, 3.0),
    update(lt) { setDots(1, 'idle', lt); lm.opacity = 0.14; },
    overlay(lt) { bigNum('2M · 1 BOX', 540, 520, { size: 110, color: 'cyan', k: seg(lt, 0.3, 0.7), sub: 'mostly waiting' }); } });

  cue(cut(0) + 0.2, 'sparkle', { db: -10 }); cue(cut(3) + W('holding', 3), 'pop', { db: -6 }); cue(cut(4) + W('road', 4), 'slide', { db: -6, dur: 0.6 }); cue(cut(5) + W('cut', 5), 'thud', { db: -3 });
  return { ...done(3), world };
}
