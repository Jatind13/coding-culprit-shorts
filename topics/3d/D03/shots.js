// D03 · YOU PAID FOR 1 TB, WINDOWS SAYS 931 GB. World: the drive's bytes as one long bar on the floor (front → back),
// two rulers laid along it (cyan decimal GB, amber binary GB), and a Windows "Properties" screen at the back.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp, bigNum, terminal } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, monitor, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const Z0 = 1.6, LEN = 3.2, SCR = V3(0, 1.15, -2.3);
  const bar = K.slab({ w: 0.5, h: 0.12, d: LEN, r: 0.04, color: '#1A2232', edge: 'white', edgeK: 0.5 }); bar.position.set(0, 0.06, Z0 - LEN / 2); scene.add(bar);
  const bytes = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, LEN - 0.06), new THREE.MeshStandardMaterial({ color: '#141A26', emissive: C.white, emissiveIntensity: 0.12 })); bytes.position.set(0, 0.14, Z0 - LEN / 2); scene.add(bytes);
  const seg3 = (n, len, x, col) => Array.from({ length: n }, (_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, len * 0.8), new THREE.MeshStandardMaterial({ color: '#10151F', emissive: C[col], emissiveIntensity: 0.75, roughness: 0.5 })); b.position.set(x, 0.1, Z0 - len * (i + 0.5)); scene.add(b); return b; });
  const U = LEN / 10, DEC = seg3(10, U, -0.38, 'cyan'), BIN = seg3(10, U * 1.073741824, 0.38, 'amber');
  const scr = monitor({ at: SCR, w: 1.2, h: 0.8, edge: 'cyan', px: 600 }); scene.add(scr.group, base(1.3, 0.7, SCR));
  const props = (mode) => scr.draw((c, w, h) => { // box | props | gib
    if (mode === 'box') { c.fillStyle = '#1A2232'; c.fillRect(0, 0, w, h); c.fillStyle = C.white; c.font = '900 150px Inter'; c.textAlign = 'center'; c.fillText('1 TB', w / 2, h / 2 - 20); c.fillStyle = C.cyan; c.font = '700 30px Mono, monospace'; c.fillText('PORTABLE DRIVE', w / 2, h / 2 + 90); return; }
    c.fillStyle = '#151B25'; c.fillRect(0, 0, w, 56); c.fillStyle = C.white; c.font = '700 24px Inter'; c.fillText('Local Disk (E:) Properties', 24, 29);
    c.fillStyle = '#7A8496'; c.font = '600 24px Inter'; c.fillText('Capacity:', 30, 130); c.fillStyle = C.white; c.font = '700 26px Mono, monospace'; c.fillText('1,000,000,000,000 bytes', 30, 175);
    c.fillStyle = C.amber; c.font = '900 84px Inter'; c.fillText(mode === 'gib' ? '931 GiB' : '931 GB', 30, 280);
    c.strokeStyle = '#2A3245'; c.lineWidth = 22; c.beginPath(); c.arc(w - 120, 260, 70, 0, 7); c.stroke(); c.strokeStyle = C.cyan; c.beginPath(); c.arc(w - 120, 260, 70, -1.6, 3.6); c.stroke();
  });
  const show = (arr, k) => arr.forEach((b, i) => { const on = k * arr.length - i; b.visible = on > 0; b.scale.y = clamp(on); });
  const world = {
    scene,
    reset(t) { show(DEC, 0); show(BIN, 0); props('props'); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const WIDE = (lt, d, dx = 0) => { const k = eio(lt / d); return { p: [lerp(0.6 + dx, 0.9 + dx, k), lerp(3.4, 3.7, k), lerp(4.4, 4.8, k)], l: [0, 0.3, lerp(-0.2, -0.5, k)], fov: 48 }; };
  const SCRCAM = (lt, d) => { const k = eio(lt / d); return { p: [lerp(0.15, 0.0, k), lerp(1.3, 1.25, k), lerp(0.6, 0.4, k)], l: [0, SCR.y, SCR.z], fov: 44 }; };

  add({ id: 'S01', at: cut(0), note: 'hook: the box says 1 TB, then Windows says 931 GB', chapter: null,
    cam: SCRCAM,
    update(lt) { props(lt < 2.6 ? 'box' : 'props'); },
    overlay(lt, d) { hook(lt, d, 'WHERE DID 69 GB GO?', '1 TB  →  931 GB', 'amber', 96); } });

  add({ id: 'S02', at: cut(1), note: 'the whole bar of bytes: one trillion, nothing missing', chapter: null,
    cam: (lt, d) => WIDE(lt, d),
    update(lt) {},
    overlay(lt) { const tN = W('nowhere', 1), tM = W('missing', 1); readout('on the drive', '1,000,000,000,000 bytes', { color: 'white', k: seg(lt, tN - 0.1, tN + 0.3) }); stamp('NOTHING MISSING', 540, 520, { color: 'mint', k: seg(lt, tM - 0.1, tM + 0.3), size: 54 }); } });

  add({ id: 'S03', at: cut(2), note: 'cyan ruler: the maker counts 1 GB = 1,000,000,000 bytes; ten 100 GB marks fill the bar', chapter: { n: 1, title: 'Two rulers', sub: 'same bytes, two GBs' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-1.4, -1.2, k), lerp(3.0, 3.3, k), lerp(3.4, 3.0, k)], l: [-0.2, 0.1, lerp(0.4, -0.4, k)], fov: 48 }; },
    update(lt, d) { show(DEC, eio(seg(lt, 0.2, d - 0.4))); },
    overlay(lt) { const tB = W('billion', 2); label('1 GB = 1,000,000,000 bytes', DEC[3].position.clone().add(V3(0, 0.1, 0)), 120, -200, seg(lt, tB - 0.3, tB + 0.1), 'cyan'); } });

  add({ id: 'S04', at: cut(3), note: 'amber ruler: Windows counts 1 GB = 2^30 = 1,073,741,824; each amber mark is longer', chapter: { n: 1, title: 'Two rulers', sub: 'same bytes, two GBs' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.4, 1.2, k), lerp(3.0, 3.3, k), lerp(3.4, 3.0, k)], l: [0.2, 0.1, lerp(0.4, -0.4, k)], fov: 48 }; },
    update(lt, d) { show(DEC, 1); show(BIN, eio(seg(lt, 0.4, d - 0.2)) * 0.931); },
    overlay(lt) { const tT = W('thirty', 3), tO = W('point', 3); label('1 GB = 2^30 = 1,073,741,824', BIN[3].position.clone().add(V3(0, 0.1, 0)), -120, -220, seg(lt, tT - 0.2, tT + 0.2), 'amber'); label('each one is longer', BIN[2].position.clone().add(V3(0, 0.1, 0)), 160, -60, seg(lt, tO, tO + 0.4), 'amber'); } });

  add({ id: 'S05', at: cut(4), note: 'top view: ten cyan marks vs 9.31 amber marks along the same bar; 931', chapter: { n: 1, title: 'Two rulers', sub: 'same bytes, two GBs' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [0.0, lerp(4.6, 4.9, k), lerp(1.4, 1.2, k)], l: [0, 0.1, lerp(0.1, -0.1, k)], fov: 50 }; },
    update(lt) { show(DEC, 1); show(BIN, 0.931); },
    overlay(lt) { const tN = W('nine', 4); bigNum('931', 540, 1150, { size: 140, color: 'amber', k: seg(lt, tN - 0.1, tN + 0.3), sub: '10¹² ÷ 2³⁰ = 931.3' }); } });

  add({ id: 'S06', at: cut(5), note: 'the catch: Windows calls it GB; the proper name is GiB (gibibyte)', chapter: { n: 2, title: 'The catch', sub: 'the name is wrong' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: SCRCAM,
    update(lt) { const tG = W('gibibyte', 5); props(lt > tG ? 'gib' : 'props'); },
    overlay(lt) { const tG = W('gibibyte', 5); stamp('GiB = GIBIBYTE', 540, 1110, { color: 'mint', k: seg(lt, tG - 0.1, tG + 0.3), size: 56 }); } });

  add({ id: 'S07', at: cut(6), note: 'loop: both rulers on the bar from above-front; BIGGER RULER', chapter: null,
    cam: (lt, d) => WIDE(lt, d, -0.3),
    update(lt) { show(DEC, 1); show(BIN, 0.931); props('box'); },
    overlay(lt) { const tR = W('ruler', 6); stamp('BIGGER RULER', 540, 520, { color: 'amber', k: seg(lt, tR - 0.1, tR + 0.3), size: 60 }); } });

  cue(cut(0) + 2.6, 'thud', { db: -4 }); cue(cut(1) + W('missing', 1), 'pop', { db: -6 }); cue(cut(4) + W('nine', 4), 'pop', { db: -4 }); cue(cut(5) + W('gibibyte', 5), 'sparkle', { db: -8 });
  return { ...done(2), world };
}
