// D02 · DELETING A FILE DOESN'T DELETE IT. World: a drive (6×6 grid of storage blocks on a slab, middle) and the
// file map (a screen behind it). Amber = the photo's bytes, cyan = a new file, coral = TRIM wiping.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, monitor, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const DRV = V3(0, 0, 0.5), MAP = V3(0, 1.25, -1.3), N = 6, SP = 0.22;
  const drive = K.slab({ w: N * SP + 0.3, h: 0.1, d: N * SP + 0.3, r: 0.05, color: '#121722', edge: 'cyan', edgeK: 0.7 }); drive.position.set(DRV.x, 0.05, DRV.z); scene.add(drive);
  const BL = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const b = K.block({ s: 0.17, color: 'amber', k: 0.9 }); b.position.set(DRV.x + (c - (N - 1) / 2) * SP, 0.19, DRV.z + (r - (N - 1) / 2) * SP); scene.add(b); BL.push(b); }
  const PHOTO = [7, 8, 9, 10, 13, 14, 15, 16, 19, 20], NEW = [9, 15, 16];
  const map = monitor({ at: MAP, w: 1.1, h: 0.72, edge: 'violet', px: 600 }); scene.add(map.group, base(1.2, 0.6, MAP, 'violet'));
  const LINK = K.path([[MAP.x - 0.2, MAP.y - 0.2, MAP.z + 0.05], [-0.3, 0.8, -0.4], [BL[8].position.x, 0.3, BL[8].position.z]], { color: 'amber', k: 0.03, r: 0.0035 }); scene.add(LINK.group);
  const sweep = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, N * SP + 0.2), new THREE.MeshBasicMaterial({ color: C.mint, transparent: true, opacity: 0.6, toneMapped: false })); scene.add(sweep);

  const drawMap = (state) => map.draw((c, w, h) => { // listed | struck | gone
    c.fillStyle = '#151B25'; c.fillRect(0, 0, w, 56); c.fillStyle = C.violet; c.font = '800 26px Mono, monospace'; c.fillText('FILE MAP', 24, 29);
    const row = (y, name, where, col, strike = false, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.font = '700 28px Mono, monospace'; c.fillText(name, 30, y); c.fillStyle = '#7A8496'; c.font = '600 24px Mono, monospace'; c.fillText(where, 330, y); if (strike) { c.strokeStyle = C.coral; c.lineWidth = 5; c.beginPath(); c.moveTo(24, y); c.lineTo(w - 24, y); c.stroke(); } c.globalAlpha = 1; };
    row(110, 'notes.txt', 'blocks 1-2', C.white);
    if (state !== 'gone') row(170, 'photo.jpg', 'blocks 8-21', C.amber, state === 'struck', state === 'struck' ? 0.6 : 1);
    row(state === 'gone' ? 170 : 230, 'song.mp3', 'blocks 25-30', C.white);
    c.fillStyle = '#7A8496'; c.font = '600 22px Mono, monospace'; c.fillText(state === 'listed' ? '' : 'free: blocks 8-21', 30, h - 40);
  });
  // block look: 'used' amber, 'free' (amber but dim + small), 'new' cyan, 'wiped' dark, 'other' dim grey, 'found' mint
  const look = (i, s) => { const b = BL[i]; const m = { used: [C.amber, 0.9, 1], free: [C.amber, 0.35, 0.85], new: [C.cyan, 0.9, 1], wiped: [C.line, 0.15, 0.7], other: ['#3A4458', 0.5, 0.95], found: [C.mint, 1.0, 1] }[s]; b.material.emissive.set(m[0]); b.material.emissiveIntensity = m[1]; b.scale.setScalar(m[2]); };
  const paint = (photoState, opts = {}) => BL.forEach((b, i) => { if (PHOTO.includes(i)) { if (opts.newOver && NEW.includes(i)) look(i, 'new'); else look(i, typeof photoState === 'function' ? photoState(i) : photoState); } else look(i, opts.wiped && opts.wiped(i) ? 'wiped' : 'other'); });
  const world = {
    scene,
    reset(t) { paint('used'); drawMap('listed'); LINK.show(0, 1); LINK.color('amber'); sweep.visible = false; },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const WIDE = (lt, d, dx = 0) => { const k = eio(lt / d); return { p: [lerp(0.6 + dx, 0.9 + dx, k), lerp(3.0, 3.3, k), lerp(4.6, 5.0, k)], l: [0, 0.45, lerp(0.1, -0.2, k)], fov: 46 }; };
  const DRIVE = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.9, 0.6, k), lerp(2.3, 2.1, k), lerp(2.6, 2.4, k)], l: [0, 0.15, DRV.z], fov: 44 }; };
  const MAPCAM = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.1, 0.0, k), lerp(1.4, 1.35, k), lerp(1.4, 1.2, k)], l: [0, MAP.y, MAP.z], fov: 46 }; };

  add({ id: 'S01', at: cut(0), note: 'hook: photo.jpg deleted from the map, but its amber blocks stay lit', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.3, 0.7, k), lerp(2.4, 3.0, k), lerp(3.4, 4.4, k)], l: [0, 0.3, lerp(0.3, 0.0, k)], fov: 46 }; },
    update(lt) { drawMap(lt > 0.9 ? 'gone' : 'listed'); },
    overlay(lt, d) { hook(lt, d, 'DELETE ≠ ERASE', 'THE BYTES ARE STILL THERE', 'amber'); } });

  add({ id: 'S02', at: cut(1), note: 'the file map: photo.jpg points at its blocks', chapter: { n: 1, title: 'The map', sub: 'where every file lives' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.1, k), lerp(2.2, 2.4, k), lerp(2.8, 3.0, k)], l: [0, 0.6, lerp(-0.6, -0.2, k)], fov: 46 }; },
    update(lt) { drawMap('listed'); },
    overlay(lt) { const tM = W('map', 1); label('the MAP', MAP.clone().add(V3(0, 0.45, 0)), 140, -100, seg(lt, tM - 0.1, tM + 0.3), 'violet'); label('photo.jpg lives here', BL[14].position.clone().add(V3(0, 0.1, 0)), 180, 150, seg(lt, tM + 0.3, tM + 0.7), 'amber'); } });

  add({ id: 'S03', at: cut(2), note: 'delete: the map entry is struck out; the blocks dim but keep their amber bytes; MARKED FREE', chapter: { n: 1, title: 'The map', sub: 'where every file lives' },
    cam: MAPCAM,
    update(lt) { const tE = W('entry', 2), tF = W('free', 2); drawMap(lt < tE ? 'listed' : lt < tF ? 'struck' : 'gone'); paint(lt > tF ? 'free' : 'used'); LINK.show(0, 1 - seg(lt, tE, tE + 0.6)); },
    overlay(lt) { const tF = W('free', 2); stamp('MARKED FREE', 540, 1110, { color: 'violet', k: seg(lt, tF - 0.1, tF + 0.3), size: 58 }); } });

  add({ id: 'S04', at: cut(3), note: 'close on the drive: the bytes are still there; a new cyan file overwrites three of them', chapter: { n: 1, title: 'The map', sub: 'where every file lives' },
    cam: DRIVE,
    update(lt) { const tO = W('overwrites', 3); LINK.show(0, 0); paint('free', { newOver: lt > tO }); NEW.forEach((i) => { if (lt > tO - 0.3 && lt < tO + 0.4) BL[i].position.y = 0.19 + 0.15 * Math.sin(seg(lt, tO - 0.3, tO + 0.4) * Math.PI); else BL[i].position.y = 0.19; }); },
    overlay(lt) { const tB = W('bytes', 3), tO = W('overwrites', 3); label('still here', BL[8].position.clone().add(V3(0, 0.12, 0)), -180, -160, seg(lt, tB - 0.1, tB + 0.3), 'amber'); label('new file writes on top', BL[15].position.clone().add(V3(0, 0.12, 0)), 160, -120, seg(lt, tO - 0.1, tO + 0.3), 'cyan'); } });

  add({ id: 'S05', at: cut(4), note: 'recovery tool: a mint sweep passes; surviving photo blocks light up mint', chapter: { n: 1, title: 'The map', sub: 'where every file lives' },
    cam: (lt, d) => WIDE(lt, d, -0.2),
    update(lt, d) { LINK.show(0, 0); const u = seg(lt, 0.3, d - 0.6), x = lerp(-0.8, 0.8, u); sweep.visible = u > 0 && u < 1; sweep.position.set(DRV.x + x, 0.3, DRV.z); paint((i) => (BL[i].position.x < DRV.x + x ? 'found' : 'free'), { newOver: true }); },
    overlay(lt) { const tR = W('recovery', 4); readout('recovered (example)', `${Math.round(70 * clamp((lt - tR) / 2.5))}%`, { color: 'mint', k: seg(lt, tR - 0.2, tR + 0.2) }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: on an SSD, a coral TRIM sweep clears the freed blocks dark', chapter: { n: 2, title: 'The catch', sub: 'SSDs and TRIM' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: DRIVE,
    update(lt) { LINK.show(0, 0); const tT = W('trim', 5), u = seg(lt, tT, tT + 1.6), x = lerp(-0.8, 0.8, u); sweep.visible = u > 0 && u < 1; sweep.material.color.set(C.coral); sweep.position.set(DRV.x + x, 0.3, DRV.z); paint((i) => (BL[i].position.x < DRV.x + x && u > 0 ? 'wiped' : 'free'), { newOver: true }); },
    overlay(lt) { const tT = W('trim', 5), tF = W('fails', 5); stamp('TRIM', 540, 520, { color: 'coral', k: seg(lt, tT - 0.1, tT + 0.3), size: 72 }); readout('recovery', lt > tF - 0.2 ? 'often fails' : '…', { color: 'coral', k: seg(lt, tF - 0.4, tF) }); } });

  add({ id: 'S07', at: cut(6), note: 'loop: hook framing; amber blocks lit again: forgotten, not erased', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.7, 0.3, k), lerp(3.0, 2.4, k), lerp(4.4, 3.4, k)], l: [0, 0.3, lerp(0.0, 0.3, k)], fov: 46 }; },
    update(lt) { LINK.show(0, 0); drawMap('gone'); paint('free'); },
    overlay(lt) { const tF = W('forgotten', 6), tE = W('erased', 6); label('forgotten', MAP.clone().add(V3(0, 0.45, 0)), -120, -100, seg(lt, tF - 0.1, tF + 0.3), 'violet'); label('not erased', BL[14].position.clone().add(V3(0, 0.12, 0)), 160, 140, seg(lt, tE - 0.1, tE + 0.3), 'amber'); } });

  cue(cut(0) + 0.9, 'thud', { db: -6 }); cue(cut(2) + W('free', 2), 'pop', { db: -6 }); cue(cut(3) + W('overwrites', 3), 'thud', { db: -8 }); cue(cut(4) + W('recovery', 4), 'slide', { db: -6, dur: 1.2 }); cue(cut(5) + W('trim', 5), 'slide', { db: -6, dur: 1.2 });
  return { ...done(2), world };
}
