// D04 · HOW GOOGLE MAPS KNOWS A ROAD IS JAMMED. World: a main road running front → back with a cross street, cars
// (each carrying a phone dot), road stripes coloured by speed, and Google's server floating at the back.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const Z1 = 2.2, Z0 = -2.2, SRV = V3(1.15, 0, -2.4);
  const road = K.slab({ w: 0.7, h: 0.04, d: Z1 - Z0, r: 0.03, color: '#151A24' }); road.position.set(0, 0.02, (Z1 + Z0) / 2); scene.add(road);
  const cross = K.slab({ w: 3.0, h: 0.04, d: 0.6, r: 0.03, color: '#151A24' }); cross.position.set(0, 0.021, 0.9); scene.add(cross);
  const NS = 12, STR = Array.from({ length: NS }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, (Z1 - Z0) / NS * 0.8), new THREE.MeshBasicMaterial({ color: C.mint, toneMapped: false })); m.position.set(0.42, 0.05, Z1 - (i + 0.5) * (Z1 - Z0) / NS); scene.add(m); return m; });
  const XS = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.02, 0.06), new THREE.MeshBasicMaterial({ color: C.mint, toneMapped: false })); XS.position.set(0, 0.05, 1.25); scene.add(XS);
  // houses along the road
  for (let i = 0; i < 22; i++) { const side = i % 2 ? 1 : -1, z = Z1 - 0.2 - Math.floor(i / 2) * 0.42, h = 0.25 + rnd(i) * 0.5; if (Math.abs(z - 0.9) < 0.4) continue; const b = K.slab({ w: 0.32, h, d: 0.32, r: 0.03, color: '#141923' }); b.position.set(side * (0.75 + rnd(i + 5) * 0.4), h / 2, z); scene.add(b); }
  const srv = K.server({ units: 6, w: 0.7, d: 0.6, uh: 0.2, accent: 'violet' }); srv.group.position.copy(SRV); scene.add(srv.group, base(1.0, 0.8, SRV, 'violet'));
  const NC = 14, CARS = Array.from({ length: NC }, (_, i) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.2), K.gloss('#5A6478')); g.add(b); const o = K.orb({ color: 'mint', r: 0.025, halo: 2.4 }); o.position.y = 0.11; g.add(o); g.userData.o = o; scene.add(g); return g; });
  const PINGS = Array.from({ length: 10 }, () => { const o = K.orb({ color: 'mint', r: 0.025, halo: 2.4 }); scene.add(o); return o; });
  const trip = K.path([[0, 0.08, 2.0], [0, 0.08, 0.9], [-1.2, 0.08, 0.9]], { color: 'cyan', k: 0.0, r: 0.012 }); trip.base.visible = false; scene.add(trip.group);
  const ends = [V3(0, 0.12, 2.0), V3(-1.2, 0.12, 0.9)].map((p) => { const o = K.orb({ color: 'cyan', r: 0.05 }); o.position.copy(p); scene.add(o); return o; });

  // car positions: main-road cars crawl through a jam around z ∈ [-1.4, 0.4]; cross-street cars move fast
  const jamZ = (i, t, jam) => { const s = jam ? 0.08 : 0.5; return Z1 - (((i * 0.37 + t * s) % 1) * (Z1 - Z0 - 0.2)) - 0.1; };
  const placeCars = (t, { jam = true, n = NC, solo = false } = {}) => CARS.forEach((g, i) => {
    g.visible = i < n; if (!g.visible) return;
    if (solo) { g.position.set(-0.15, 0.07, Z1 - ((t * 0.4) % 1) * 4.2); return; }
    if (i < 10) { const z = jam ? lerp(0.4, -1.4, ((i / 10) + t * 0.02) % 1) : jamZ(i, t, false); g.position.set(i % 2 ? -0.15 : 0.15, 0.07, z); g.rotation.y = 0; }
    else { const x = -1.4 + (((i - 10) * 0.31 + t * 0.35) % 1) * 2.8; g.position.set(x, 0.07, 0.9 + ((i % 2) ? 0.12 : -0.12)); g.rotation.y = Math.PI / 2; }
  });
  const color = (k, emptyGrey = false) => STR.forEach((m, i) => { const z = m.position.z, inJam = z < 0.4 && z > -1.4; m.material.color.set(emptyGrey ? '#3A4458' : inJam ? lerp(0, 1, k) > 0.5 ? C.coral : C.amber : C.mint); m.visible = true; });
  const world = {
    scene,
    reset(t) { placeCars(t); color(1); PINGS.forEach((o) => (o.visible = false)); trip.show(0, 0); ends.forEach((o) => (o.visible = false)); XS.material.color.set(C.mint); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const pings = (t, from = 0) => PINGS.forEach((o, i) => { const u = ((t - from) * 0.6 + i * 0.17) % 1; if (t < from) { o.visible = false; return; } const c = CARS[i % 10]; o.visible = true; o.position.copy(c.position).lerp(SRV.clone().add(V3(0, 1.3, 0)), eio(u)).add(V3(0, Math.sin(u * Math.PI) * 0.6, 0)); });
  const DRONE = (lt, d, s = 1) => { const k = eio(lt / d); return { p: [lerp(1.6, 1.9, k) * s, lerp(3.4, 3.8, k), lerp(3.6, 3.2, k)], l: [0, 0.0, lerp(0.0, -0.4, k)], fov: 48 }; };

  add({ id: 'S01', at: cut(0), note: 'hook: drone over the main road, cars crawling, a red stretch', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.4, 0.9, k), lerp(4.6, 4.0, k), lerp(3.2, 3.8, k)], l: [0, 0, lerp(-0.4, -0.2, k)], fov: 48 }; },
    update(lt) { placeCars(lt); },
    overlay(lt, d) { hook(lt, d, 'NOBODY REPORTED THIS JAM', 'SO HOW DOES MAPS KNOW?', 'coral', 84); } });

  add({ id: 'S02', at: cut(1), note: 'close on one car: its phone dot pulses — YOU are the sensor', chapter: { n: 1, title: 'The sensor', sub: 'your phone' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const c = CARS[3].position, k = eio(lt / d); return { p: [c.x + lerp(1.3, 1.0, k), lerp(1.2, 1.0, k), c.z + lerp(1.6, 1.3, k)], l: [c.x, 0.1, c.z], fov: 44 }; },
    update(lt) { placeCars(lt); CARS[3].userData.o.scale.setScalar(1 + 0.5 * Math.abs(Math.sin(lt * 5))); },
    overlay(lt) { label('YOU', CARS[3].position.clone().add(V3(0, 0.15, 0)), 140, -160, seg(lt, 0.2, 0.5), 'mint'); } });

  add({ id: 'S03', at: cut(2), note: 'every phone sends anonymous speed pings up to Google’s server', chapter: { n: 1, title: 'The sensor', sub: 'your phone' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(2.2, 2.4, k), lerp(2.4, 2.8, k), lerp(2.6, 2.0, k)], l: [0.4, 0.5, lerp(-0.4, -1.2, k)], fov: 48 }; },
    update(lt) { placeCars(lt); pings(lt, 0.4); },
    overlay(lt) { const tA = W('anonymous', 2), tF = W('fast', 2); label('anonymous', V3(0.6, 1.2, -0.8), 120, -140, seg(lt, tA - 0.1, tA + 0.3), 'violet'); readout('this phone', '6 km/h', { unit: '(example)', color: 'amber', k: seg(lt, tF - 0.1, tF + 0.3) }); } });

  add({ id: 'S04', at: cut(3), note: 'drone view: the jammed stretch turns red; the cross street stays green', chapter: { n: 1, title: 'The sensor', sub: 'your phone' },
    cam: (lt, d) => DRONE(lt, d, -1),
    update(lt) { placeCars(lt); color(seg(lt, 0.4, 2.0)); pings(lt, 0); },
    overlay(lt) { const tR = W('red', 3); label('crawling → RED', STR[6].position, -60, -160, seg(lt, tR - 0.1, tR + 0.3), 'coral'); label('moving → green', XS.position.clone().add(V3(1.2, 0, 0)), -60, 160, seg(lt, tR + 0.2, tR + 0.6), 'mint'); } });

  add({ id: 'S05', at: cut(4), note: 'privacy: one trip drawn; its start and end points are deleted', chapter: { n: 1, title: 'The sensor', sub: 'your phone' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.4, -0.8, k), lerp(3.6, 3.8, k), lerp(3.4, 3.2, k)], l: [-0.4, 0, 1.2], fov: 46 }; },
    update(lt) { placeCars(lt); const tD = W('deletes', 4); trip.show(0, seg(lt, 0.2, 1.4)); ends.forEach((o) => { o.visible = lt < tD + 0.3; o.scale.setScalar(Math.max(0.001, 1 - seg(lt, tD, tD + 0.3))); }); },
    overlay(lt) { const tD = W('deletes', 4); label('start + end: deleted', V3(-1.2, 0.12, 0.9), 160, -180, seg(lt, tD - 0.1, tD + 0.3), 'coral'); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: a quiet road with one car — the stripe is grey: not enough data', chapter: { n: 2, title: 'The catch', sub: 'it needs a crowd' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => DRONE(lt, d),
    update(lt) { placeCars(lt, { n: 1, solo: true }); color(0, true); XS.material.color.set('#3A4458'); },
    overlay(lt) { const tM = W('more', 5); stamp('MORE PHONES = BETTER GUESS', 540, 520, { color: 'amber', k: seg(lt, tM - 0.1, tM + 0.3), size: 42 }); } });

  add({ id: 'S07', at: cut(6), note: 'loop: back to the hook drone; the red line is everyone’s phone', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.9, 0.4, k), lerp(4.0, 4.6, k), lerp(3.8, 3.2, k)], l: [0, 0, lerp(-0.2, -0.4, k)], fov: 48 }; },
    update(lt) { placeCars(lt); pings(lt, 0); },
    overlay(lt) { const tP = W('phone', 6); label("everyone's phone", STR[6].position, -40, -180, seg(lt, tP - 0.1, tP + 0.3), 'coral'); } });

  cue(cut(1) + 0.3, 'pop', { db: -6 }); cue(cut(3) + W('red', 3), 'thud', { db: -6 }); cue(cut(4) + W('deletes', 4), 'pop', { db: -6 }); cue(cut(5) + W('more', 5), 'thud', { db: -8 });
  return { ...done(2), world };
}
