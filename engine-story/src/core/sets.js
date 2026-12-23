// Story 3D sets: whole places built once per video. Each returns { scene, ...animatable parts, look } where look is the
// default render look for that place (pass it to E.render). Every set has warm key light with soft shadows.
import * as THREE from 'three';
import { lightRig } from './engine.js';
import { mat, glow, rbox, sofa, worldText } from './props.js';
import { canvasTex } from './kit.js';

const tex = (w, h, fn) => { const t = canvasTex(w, h); fn(t.ctx, w, h); t.update(); return t.tex; };
export function baseScene(E, { bg = '#4FB3E0', fog = null } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg); scene.environment = E.envMap; scene.environmentIntensity = 0.35;
  if (fog) scene.fog = new THREE.Fog(bg, fog[0], fog[1]);
  return scene;
}

/** AIRPORT BAGGAGE HALL at night: glossy floor, an oval carousel whose belt moves (setBelt(t)), a hanging sign,
 *  big windows with a night runway. Carousel centre at (0, 0, 0), straight runs along x. */
export function airport(E, { sign = 'BAGGAGE CLAIM  7' } = {}) {
  const scene = baseScene(E, { bg: '#121A2B', fog: [9, 26] });
  const L = lightRig(scene, { key: '#FFE3C4', keyI: 2.6, keyPos: [2, 6, 4], rimCol: '#7FA8FF', rimI: 1.6, sky: '#C9D8F0', ground: '#3A3328', hemiI: 0.55, shadowBox: 5, target: [0, 0.4, 0] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mat('#C9C3B8', { roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.15 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // floor tiles (lines)
  const tl = tex(1024, 1024, (c, w, h) => { c.fillStyle = '#C9C3B8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(80,70,60,0.25)'; c.lineWidth = 4; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 8); c.lineTo(w, i * h / 8); c.stroke(); } });
  tl.wrapS = tl.wrapT = THREE.RepeatWrapping; tl.repeat.set(5, 5); floor.material.map = tl; floor.material.color.set('#FFFFFF');
  // back wall with windows (night runway lights)
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), mat('#E6DED0', { roughness: 0.8 })); wall.position.set(0, 4, -5); wall.receiveShadow = true; scene.add(wall);
  const night = tex(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0B1630'); g.addColorStop(1, '#1E2C4F'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { c.fillStyle = i % 3 ? 'rgba(255,214,120,0.9)' : 'rgba(120,200,255,0.9)'; c.beginPath(); c.arc((i * 97) % w, h * 0.72 + ((i * 31) % 40), 2 + (i % 3), 0, 7); c.fill(); } });
  for (const x of [-6, -2, 2, 6]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6), new THREE.MeshBasicMaterial({ map: night, toneMapped: false })); win.position.set(x, 2.6, -4.98); scene.add(win); const fr = rbox(3.5, 0.08, 0.1, 0.02, mat('#8A8F98', { metalness: 0.7 })); fr.position.set(x, 1.28, -4.95); scene.add(fr); }
  // ceiling light strips
  for (let i = -3; i <= 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 8), glow('#FFF1D6', 1.4)); s.position.set(i * 2.2, 5.2, 0); scene.add(s); }
  // carousel: steel skirt + moving plates around a stadium loop
  const RUN = 2.4, R = 0.62, steel = mat('#A9B0BA', { metalness: 0.85, roughness: 0.28 });
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.34, 48, 1, true), steel);
  const stadium = (r, h, y, m) => { const sh = new THREE.Shape(); sh.absarc(RUN / 2, 0, r, -Math.PI / 2, Math.PI / 2, false); sh.absarc(-RUN / 2, 0, r, Math.PI / 2, Math.PI * 1.5, false); const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 32 }); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  stadium(R + 0.42, 0.3, 0.0, steel); stadium(R - 0.12, 0.62, 0.0, mat('#8C939D', { metalness: 0.8, roughness: 0.3 }));
  const hood = stadium(R - 0.2, 0.08, 0.62, mat('#D7DCE2', { metalness: 0.6, roughness: 0.25 }));
  const plateM = mat('#24272E', { roughness: 0.55 }), plates = [], N = 46, per = 2 * RUN + 2 * Math.PI * R;
  for (let i = 0; i < N; i++) { const p = rbox(0.34, 0.025, 0.15, 0.03, plateM); scene.add(p); plates.push(p); }
  const along = (u) => { // u in [0, per): point + heading on the loop at radius R+0.15
    const r = R + 0.17; u = ((u % per) + per) % per;
    if (u < RUN) return [RUN / 2 - u, r, Math.PI];                                   // front straight (z = +r), moving -x
    u -= RUN; if (u < Math.PI * R) { const a = Math.PI / 2 + u / R; return [-RUN / 2 + Math.cos(a) * r, Math.sin(a) * r, a + Math.PI / 2]; }
    u -= Math.PI * R; if (u < RUN) return [-RUN / 2 + u, -r, 0];
    u -= RUN; const a = -Math.PI / 2 + u / R; return [RUN / 2 + Math.cos(a) * r, Math.sin(a) * r, a + Math.PI / 2];
  };
  const setBelt = (t, speed = 0.35) => plates.forEach((p, i) => { const [x, z, h] = along(i * per / N + t * speed); p.position.set(x, 0.33, z); p.rotation.set(0, -h + Math.PI / 2, 0.12); });
  setBelt(0);
  // hanging sign
  const sg = new THREE.Group(); const board = rbox(2.6, 0.5, 0.08, 0.05, mat('#1E2633', { roughness: 0.5 })); sg.add(board);
  const txt = worldText(sign, { size: 0.24, color: '#FFD84A', font: '800 110px Inter' }); txt.position.z = 0.045; sg.add(txt);
  for (const x of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2, 6), steel); w.position.set(x * 1.1, 1.25, 0); sg.add(w); }
  sg.position.set(0, 2.9, -1.6); scene.add(sg);
  // benches + bins in the back for depth
  for (const x of [-4.5, 4.5]) { const b = rbox(1.6, 0.08, 0.5, 0.03, mat('#3D4554')); b.position.set(x, 0.45, -3.4); scene.add(b); const l = rbox(1.5, 0.4, 0.06, 0.02, mat('#2B313C')); l.position.set(x, 0.22, -3.4); scene.add(l); }
  return { scene, lights: L, setBelt, along, carousel: { RUN, R }, look: { bloom: 0.2, bloomThreshold: 0.92, exposure: 0.92, warm: 0.02, vignette: 0.42 } };
}

/** LIVING ROOM at night: warm lamp, sofa facing +z at (0, 0, 0), window with city lights behind, rug, plant */
export function livingRoom(E) {
  const scene = baseScene(E, { bg: '#2A1E1A' });
  const L = lightRig(scene, { key: '#FFD2A1', keyI: 2.4, keyPos: [1.6, 3.2, 2.4], rimCol: '#9CB8FF', rimI: 1.2, sky: '#FFE6CC', ground: '#5A4030', hemiI: 0.7, shadowBox: 3, target: [0, 0.6, 0] });
  const lamp = new THREE.PointLight('#FFB870', 6, 6, 1.6); lamp.position.set(-1.25, 1.45, 0.1); scene.add(lamp);
  const wood = tex(512, 512, (c, w, h) => { c.fillStyle = '#9A6A45'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#93633F' : '#A0704A'; c.fillRect(0, i * h / 16, w, h / 16 - 2); } });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), mat('#FFFFFF', { map: wood, roughness: 0.45, clearcoat: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), mat('#5E8C86', { roughness: 0.9 })); wall.position.set(0, 2.5, -0.85); wall.receiveShadow = true; scene.add(wall);
  const city = tex(768, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0E1735'); g.addColorStop(1, '#2B2D55'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { const bw = 30 + (i * 13) % 50, bh = 120 + (i * 53) % 220, x = (i * 47) % w; c.fillStyle = '#141A33'; c.fillRect(x, h - bh, bw, bh); c.fillStyle = 'rgba(255,210,130,0.85)'; for (let y = h - bh + 10; y < h - 10; y += 18) for (let xx = x + 5; xx < x + bw - 6; xx += 12) if ((xx * 7 + y * 3) % 5 < 2) c.fillRect(xx, y, 5, 8); } });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: city, toneMapped: false })); win.position.set(1.4, 1.75, -0.84); scene.add(win);
  const frame = rbox(1.6, 1.2, 0.04, 0.02, mat('#F3EDE2')); frame.position.set(1.4, 1.75, -0.86); scene.add(frame);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), mat('#E8D9B8', { roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.005, 1.0); rug.scale.y = 0.7; rug.receiveShadow = true; scene.add(rug);
  const s = sofa({ color: '#E07A5F' }); scene.add(s.group);
  // floor lamp
  const lampG = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 10), mat('#2B2B2B', { metalness: 0.6 })); pole.position.y = 0.7; lampG.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.26, 24, 1, true), mat('#FFE2B0', { emissive: new THREE.Color('#FFB870'), emissiveIntensity: 0.9, side: THREE.DoubleSide })); shade.position.y = 1.45; lampG.add(shade);
  lampG.position.set(-1.25, 0, 0.1); scene.add(lampG);
  // plant
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 20), mat('#D8C3A5')); pot.position.set(1.25, 0.15, 0.1); scene.add(pot);
  for (let i = 0; i < 9; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat('#4E9A5B', { roughness: 0.7 })); lf.scale.set(0.5, 1.6, 0.25); lf.position.set(1.25 + Math.cos(i * 0.7) * 0.12, 0.45 + (i % 3) * 0.12, 0.1 + Math.sin(i * 0.7) * 0.12); lf.rotation.set(Math.sin(i) * 0.6, i, Math.cos(i) * 0.6); lf.castShadow = true; scene.add(lf); }
  // coffee table with a mug
  const top = rbox(0.9, 0.05, 0.5, 0.03, mat('#6B4A33', { roughness: 0.4, clearcoat: 0.5 })); top.position.set(0, 0.4, 1.0); scene.add(top);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 8), mat('#3A2A1E')); l.position.set(x * 0.38, 0.19, 1.0 + z * 0.2); scene.add(l); }
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 20), mat('#F2F2F2')); mug.position.set(0.25, 0.48, 1.0); mug.castShadow = true; scene.add(mug);
  return { scene, lights: L, sofa: s, look: { bloom: 0.22, bloomThreshold: 0.9, exposure: 0.9, warm: 0.04, vignette: 0.45 } };
}

/** SKY: bright sky-blue void with soft clouds (the "network" world, like the references' clean explainer shots) */
export function sky(E) {
  const scene = baseScene(E, { bg: '#5DB8E8', fog: [8, 30] }); scene.fog.color.set('#8FD0F2');
  const L = lightRig(scene, { key: '#FFF4E0', keyI: 3, keyPos: [3, 6, 4], rimCol: '#FFFFFF', rimI: 1.4, sky: '#DFF3FF', ground: '#6BA7C9', hemiI: 1.0, shadowBox: 6, target: [0, 1, 0] });
  const cloudM = mat('#FFFFFF', { roughness: 0.9 }), clouds = new THREE.Group();
  const puff = (x, y, z, s) => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(s * (0.5 + (i % 3) * 0.2), 20, 14), cloudM); b.position.set((i - 2.5) * s * 0.45, Math.sin(i * 2.1) * s * 0.15, Math.cos(i * 1.3) * s * 0.2); g.add(b); } g.position.set(x, y, z); clouds.add(g); return g; };
  [[-3, 0.2, -6, 1.2], [3.5, -0.6, -8, 1.6], [0, -1.6, -3, 1.0], [-4.5, 2.4, -10, 1.8], [4, 3.2, -12, 2]].forEach((a) => puff(...a));
  scene.add(clouds);
  return { scene, lights: L, clouds, puff, look: { bloom: 0.15, bloomThreshold: 0.95, exposure: 0.95, warm: 0.0, vignette: 0.25 } };
}
