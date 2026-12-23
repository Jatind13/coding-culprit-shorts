// Story 3D props: everyday objects the characters hold and use. All soft and rounded (toy-diorama look), sized in
// metres, origin at the bottom centre unless noted. Each returns { group, ... } with the parts a shot animates.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex } from './kit.js';

export const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0, clearcoat: 0.2, ...o });
export const glow = (color, k = 2) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: new THREE.Color(color), emissiveIntensity: k });
export const rbox = (w, h, d, r, m, seg = 4) => { const g = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2)), m); g.castShadow = true; g.receiveShadow = true; return g; };
const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

/** a hard-shell spinner suitcase. h = height. open(k) not needed: the x-ray view shows the inside instead */
export function suitcase({ color = '#2F7DD1', h = 0.62 } = {}) {
  const g = new THREE.Group(), w = h * 0.68, d = h * 0.38, M = mat(color, { roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const body = rbox(w, h, d, 0.045, M, 6); body.position.y = h / 2 + 0.05; g.add(body);
  const ribM = mat(new THREE.Color(color).multiplyScalar(0.82), { roughness: 0.35, clearcoat: 0.6 });
  for (const x of [-0.3, 0, 0.3]) for (const z of [-1, 1]) { const r = rbox(0.035, h * 0.86, 0.012, 0.006, ribM); r.position.set(x * w, h / 2 + 0.05, z * (d / 2 + 0.002)); g.add(r); }
  const zip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.004, h - 0.04, 0.012), mat('#1A1D24', { roughness: 0.8 })); zip.position.set(0, h / 2 + 0.05, 0); zip.scale.set(1.002, 1, 1); g.add(zip);
  const steel = mat('#B9C0C9', { metalness: 0.9, roughness: 0.25 }), dark = mat('#1E2128', { roughness: 0.6 });
  for (const x of [-1, 1]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.26, 10), steel); rod.position.set(x * w * 0.25, h + 0.05 + 0.12, -d * 0.3); g.add(rod); }
  const grip = rbox(w * 0.6, 0.03, 0.03, 0.012, dark); grip.position.set(0, h + 0.05 + 0.25, -d * 0.3); g.add(grip);
  const top = rbox(0.16, 0.025, 0.035, 0.01, dark); top.position.set(0, h + 0.06, 0.02); g.add(top);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.022, 16), dark); wh.rotation.z = Math.PI / 2; wh.position.set(x * (w / 2 - 0.04), 0.026, z * (d / 2 - 0.04)); g.add(wh); }
  const tag = rbox(0.06, 0.09, 0.008, 0.01, mat('#F4E3B5')); tag.position.set(w * 0.3, h * 0.82, d / 2 + 0.03); tag.rotation.z = 0.15; g.add(tag);
  return { group: shadow(g), w, h: h + 0.05, d };
}

/** an AirTag-like tag: white glossy dome over a polished steel back. r = radius (real one ≈ 0.016 m) */
export function airtag({ r = 0.016 } = {}) {
  const g = new THREE.Group();
  const prof = [[0, 0], [r * 0.98, 0], [r, r * 0.12], [r * 0.97, r * 0.38], [r * 0.85, r * 0.55], [r * 0.6, r * 0.66], [0, r * 0.7]].map(([x, y]) => new THREE.Vector2(x, y));
  const white = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), mat('#E4E7EB', { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }));
  const back = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.9, r * 0.32, 48), mat('#C9CED6', { metalness: 1, roughness: 0.15 })); back.position.y = -r * 0.16;
  g.add(white, back);
  return { group: shadow(g), r };
}

/** a phone with a drawable screen. Origin at its centre, screen faces +z. draw(fn(ctx, w, h)) repaints the screen */
export function phone({ h = 0.15, color = '#1C1F26' } = {}) {
  const g = new THREE.Group(), w = h * 0.49;
  const body = rbox(w, h, 0.008, 0.009, mat(color, { metalness: 0.6, roughness: 0.3 }), 6); g.add(body);
  const tx = canvasTex(360, Math.round(360 * h / w));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.955), new THREE.MeshBasicMaterial({ map: tx.tex, toneMapped: false })); scr.position.z = 0.0042; g.add(scr);
  const cam = rbox(w * 0.38, w * 0.38, 0.004, 0.006, mat('#2A2E36', { metalness: 0.5, roughness: 0.3 })); cam.position.set(-w * 0.22, h * 0.34, -0.005); g.add(cam);
  const draw = (fn) => { const c = tx.ctx; c.save(); c.fillStyle = '#05070A'; c.fillRect(0, 0, tx.w, tx.h); fn(c, tx.w, tx.h); c.restore(); tx.update(); };
  draw(() => {});
  return { group: shadow(g), screen: scr, tx, draw, w, h };
}

/** a soft cartoon map for phone screens: streets, park, water, with a pin at (u, v) in 0..1 and a pulsing dot */
export function drawMap(c, w, h, { pin = null, dot = null, pulse = 0, offset = [0, 0], zoom = 1, label = null } = {}) {
  c.fillStyle = '#EAE6DC'; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w / 2, h / 2); c.scale(zoom, zoom); c.translate(-w / 2 + offset[0] * w, -h / 2 + offset[1] * h);
  c.fillStyle = '#BFE3A8'; c.beginPath(); c.ellipse(w * 0.25, h * 0.3, w * 0.18, h * 0.08, 0.3, 0, 7); c.fill();
  c.fillStyle = '#A7D3F0'; c.beginPath(); c.moveTo(0, h * 0.72); c.bezierCurveTo(w * 0.3, h * 0.66, w * 0.6, h * 0.8, w, h * 0.7); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.strokeStyle = '#FFFFFF'; c.lineCap = 'round';
  for (const [x1, y1, x2, y2, lw] of [[-0.1, 0.18, 1.1, 0.25, 16], [0.55, -0.1, 0.42, 1.1, 18], [-0.1, 0.55, 1.1, 0.48, 14], [0.15, -0.1, 0.25, 0.7, 10], [0.8, 0.0, 0.9, 0.7, 10], [-0.1, 0.38, 1.1, 0.36, 8]]) { c.lineWidth = lw; c.beginPath(); c.moveTo(x1 * w, y1 * h); c.lineTo(x2 * w, y2 * h); c.stroke(); }
  c.fillStyle = '#D9D3C4'; for (let i = 0; i < 26; i++) { const x = ((i * 37) % 100) / 100, y = ((i * 61) % 64) / 100; c.fillRect(x * w + 6, y * h + 6, 22 + (i % 3) * 8, 16 + (i % 4) * 6); }
  c.restore();
  if (dot) { const [u, v] = dot, x = u * w, y = v * h; c.fillStyle = 'rgba(52,140,255,0.22)'; c.beginPath(); c.arc(x, y, 30 + pulse * 30, 0, 7); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill(); c.fillStyle = '#2F86FF'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); }
  if (pin) { const [u, v, k = 1] = pin, x = u * w, y = v * h - (1 - k) * 60; c.globalAlpha = k; c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(u * w, v * h + 4, 14, 5, 0, 0, 7); c.fill(); c.fillStyle = '#FF4D5E'; c.beginPath(); c.arc(x, y - 44, 26, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(x, y); c.closePath(); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x, y - 44, 10, 0, 7); c.fill(); c.globalAlpha = 1; }
  if (label) { c.font = '800 26px Inter'; c.textAlign = 'center'; c.fillStyle = '#1C1F26'; c.fillText(label, w / 2, h * 0.1); }
}

/** an envelope (a location report) with a padlock on the front. lock.k = 0 open … 1 locked */
export function envelope({ s = 0.12 } = {}) {
  const g = new THREE.Group(), w = s, h = s * 0.66;
  const paper = mat('#FBF7EE', { roughness: 0.7 });
  const body = rbox(w, h, 0.006, 0.004, paper); g.add(body);
  const flap = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, h / 2), new THREE.Vector2(w / 2, h / 2), new THREE.Vector2(0, -h * 0.08)])), mat('#EFE8D8', { roughness: 0.7, side: THREE.DoubleSide })); flap.position.z = 0.0035; g.add(flap);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(s * 0.07, 16, 12), mat('#2F86FF', { emissive: new THREE.Color('#2F86FF'), emissiveIntensity: 0.4 })); pin.position.set(-w * 0.28, -h * 0.18, 0.004); pin.scale.z = 0.3; g.add(pin);
  const lock = padlock({ s: s * 0.32 }); lock.group.position.set(w * 0.18, -h * 0.12, 0.012); g.add(lock.group);
  return { group: shadow(g), lock };
}
export function padlock({ s = 0.04, color = '#F2B53A' } = {}) {
  const g = new THREE.Group(), M = mat(color, { metalness: 0.85, roughness: 0.25 });
  const body = rbox(s, s * 0.8, s * 0.36, s * 0.12, M); g.add(body);
  const sh = new THREE.Mesh(new THREE.TorusGeometry(s * 0.3, s * 0.07, 10, 24, Math.PI), mat('#C9CED6', { metalness: 1, roughness: 0.2 })); sh.position.y = s * 0.4; g.add(sh);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(s * 0.09, 16), new THREE.MeshBasicMaterial({ color: '#3A2A10' })); hole.position.set(0, -s * 0.05, s * 0.19); g.add(hole);
  const api = { group: g, set(k) { sh.position.y = s * 0.4 + (1 - k) * s * 0.28; sh.rotation.y = (1 - k) * 1.2; } };
  api.set(1); return api;
}
/** a small brass key */
export function key({ s = 0.06 } = {}) {
  const g = new THREE.Group(), M = mat('#F2B53A', { metalness: 0.85, roughness: 0.25 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(s * 0.2, s * 0.07, 10, 24), M); ring.position.x = -s * 0.35; g.add(ring);
  const shaft = rbox(s * 0.6, s * 0.1, s * 0.05, s * 0.02, M); shaft.position.x = s * 0.1; g.add(shaft);
  for (const x of [0.2, 0.32]) { const t = rbox(s * 0.06, s * 0.14, s * 0.05, s * 0.01, M); t.position.set(s * x, -s * 0.1, 0); g.add(t); }
  return { group: shadow(g) };
}

/** a cleaning cart: grey frame, yellow bucket, a mop standing in it, bin bag */
export function cleaningCart() {
  const g = new THREE.Group(), grey = mat('#5B6370', { roughness: 0.6 }), yel = mat('#F2C230', { roughness: 0.4 }), blk = mat('#202329', { roughness: 0.6 });
  const base = rbox(0.75, 0.05, 0.42, 0.02, grey); base.position.y = 0.12; g.add(base);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16), blk); w.rotation.z = Math.PI / 2; w.position.set(x * 0.32, 0.045, z * 0.17); g.add(w); }
  const post = rbox(0.04, 0.9, 0.04, 0.015, grey); post.position.set(-0.35, 0.57, 0); g.add(post);
  const handle = rbox(0.04, 0.04, 0.4, 0.015, grey); handle.position.set(-0.35, 1.0, 0); g.add(handle); g.userData.handle = handle;
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.26, 24), yel); bucket.position.set(0.15, 0.28, 0); g.add(bucket);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.155, 24), mat('#7FB8D9', { roughness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.set(0.15, 0.39, 0); g.add(water);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.2, 10), mat('#C4C9D0', { metalness: 0.6, roughness: 0.3 })); stick.position.set(0.12, 0.9, 0.02); stick.rotation.z = 0.12; g.add(stick);
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), blk); bag.scale.set(1, 1.3, 1); bag.position.set(-0.18, 0.36, 0); g.add(bag);
  return { group: shadow(g), handle };
}

/** a sofa (2-seat). Seat top at y 0.45, faces +z */
export function sofa({ color = '#E9876B' } = {}) {
  const g = new THREE.Group(), M = mat(color, { roughness: 0.85, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') });
  const base = rbox(1.7, 0.28, 0.85, 0.08, M); base.position.y = 0.22; g.add(base);
  for (const x of [-0.42, 0.42]) { const c = rbox(0.82, 0.13, 0.72, 0.06, M); c.position.set(x, 0.42, 0.05); g.add(c); }
  const back = rbox(1.7, 0.5, 0.22, 0.09, M); back.position.set(0, 0.6, -0.33); back.rotation.x = -0.12; g.add(back);
  for (const x of [-1, 1]) { const a = rbox(0.2, 0.36, 0.85, 0.08, M); a.position.set(x * 0.85, 0.48, 0); g.add(a); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.08, 10), mat('#5A3A24')); l.position.set(x * 0.78, 0.04, z * 0.35); g.add(l); }
  const pillow = rbox(0.42, 0.36, 0.12, 0.06, mat('#F4D58A', { roughness: 0.9 })); pillow.position.set(0.55, 0.62, -0.15); pillow.rotation.set(-0.2, -0.3, 0.1); g.add(pillow);
  return { group: shadow(g) };
}

/** a white "cloud" building: a rounded tower with rows of soft blue lights (for "the servers") */
export function serverTower({ h = 2.2, w = 0.9 } = {}) {
  const g = new THREE.Group(), body = rbox(w, h, w * 0.8, 0.08, mat('#F3F5F8', { roughness: 0.35, clearcoat: 0.5 })); body.position.y = h / 2; g.add(body);
  const lights = [];
  for (let i = 0; i < Math.floor(h / 0.16); i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.018, 0.01), glow('#6FB8FF', 1.6)); l.position.set(0, 0.16 + i * 0.16, w * 0.4 + 0.006); g.add(l); lights.push(l); }
  return { group: shadow(g), lights };
}

/** a canvas-text sprite placed in the 3D world (a number or a word, like the references' in-world counters) */
export function worldText(text, { size = 0.3, color = '#FFFFFF', font = '900 120px Inter', glowCol = null } = {}) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d'); ctx.font = font; const w = Math.ceil(ctx.measureText(text).width) + 40; c.width = w; c.height = 170;
  const x = c.getContext('2d'); x.font = font; x.textBaseline = 'middle'; x.textAlign = 'center';
  if (glowCol) { x.shadowColor = glowCol; x.shadowBlur = 24; } x.lineWidth = 10; x.strokeStyle = 'rgba(0,0,0,0.5)'; x.strokeText(text, w / 2, 90); x.fillStyle = color; x.fillText(text, w / 2, 90);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * w / 170, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }));
  return m;
}

/** an expanding ring (a radio "whisper"): returns mesh; set(k) with k 0..1 grows + fades */
export function pulseRing({ r = 1, color = '#7FD4FF', width = 0.03 } = {}) {
  const m = new THREE.Mesh(new THREE.RingGeometry(1 - width, 1, 96), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.userData.set = (k) => { m.visible = k > 0 && k < 1; m.scale.setScalar(0.02 + k * r); m.material.opacity = (1 - k) * 0.9; };
  return m;
}
/** an x-ray glass version of a material (for see-through cutaways) */
export const xray = (color = '#7FE3FF') => new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0, emissive: new THREE.Color(color), emissiveIntensity: 0.25, depthWrite: false, side: THREE.DoubleSide });
