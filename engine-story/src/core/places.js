// Story 3D places + props for the D-series (bank, office, café, the data world) and acting helpers.
// Sets return { scene, look, ... } like sets.js. Everyone faces +z by default; desks/counters are placed in front (+z).
import * as THREE from 'three';
import { lightRig } from './engine.js';
import { mat, glow, rbox, worldText, phone as mkPhone } from './props.js';
import { canvasTex } from './kit.js';
import { baseScene } from './sets.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const tex = (w, h, fn) => { const t = canvasTex(w, h); fn(t.ctx, w, h); t.update(); return t.tex; };
const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const add = (g, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); g.add(o); return o; };
/** a flat screen with a canvas you can redraw: s.draw((c, w, h) => …) */
export function screen(w, h, px = 512) {
  const t = canvasTex(px, Math.round(px * h / w)); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t.tex, toneMapped: false }));
  const draw = (fn) => { const c = t.ctx; c.save(); c.fillStyle = '#05070A'; c.fillRect(0, 0, t.w, t.h); fn(c, t.w, t.h); c.restore(); t.update(); };
  return { mesh: m, draw, tx: t };
}
/** screen UI helpers */
export const ui = {
  bg(c, w, h, col = '#F4F6FA') { c.fillStyle = col; c.fillRect(0, 0, w, h); },
  text(c, s, x, y, { size = 40, color = '#14171F', weight = 800, align = 'center', font = 'Inter' } = {}) { c.font = `${weight} ${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); },
  box(c, x, y, w, h, col, r = 16) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); },
};

// ---------------------------------------------------------------- props
export function desk({ w = 1.3, d = 0.65, h = 0.74, color = '#C79A6B' } = {}) {
  const g = new THREE.Group(); add(g, rbox(w, 0.04, d, 0.015, mat(color, { roughness: 0.45, clearcoat: 0.4 })), 0, h - 0.02, 0);
  for (const x of [-1, 1]) add(g, rbox(0.04, h - 0.04, d - 0.08, 0.01, mat('#3A3F48', { metalness: 0.5, roughness: 0.4 })), x * (w / 2 - 0.05), (h - 0.04) / 2, 0);
  return { group: shadow(g), top: h };
}
export function chair({ color = '#2E3440' } = {}) {
  const g = new THREE.Group(), m = mat(color, { roughness: 0.6 });
  add(g, rbox(0.48, 0.07, 0.46, 0.03, m), 0, 0.45, 0); add(g, rbox(0.46, 0.5, 0.06, 0.03, m), 0, 0.78, -0.22);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 10), mat('#8A9099', { metalness: 0.8, roughness: 0.3 })), 0, 0.22, 0);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, l = add(g, rbox(0.3, 0.03, 0.04, 0.01, mat('#22262E')), Math.sin(a) * 0.14, 0.04, Math.cos(a) * 0.14); l.rotation.y = a + Math.PI / 2; }
  return { group: shadow(g) };
}
/** laptop: base on the desk, lid hinged at the back edge, screen facing -z (toward the person behind it is +z…): place it with rotation.y = π so it faces the sitter */
export function laptop({ w = 0.34, color = '#B8BEC8' } = {}) {
  const g = new THREE.Group(), d = w * 0.68, m = mat(color, { metalness: 0.75, roughness: 0.3 });
  add(g, rbox(w, 0.014, d, 0.006, m), 0, 0.007, 0);
  const keys = add(g, new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, d * 0.42), mat('#1E2128', { roughness: 0.8 })), 0, 0.0145, -d * 0.08); keys.rotation.x = -Math.PI / 2;
  const lid = new THREE.Group(); lid.position.set(0, 0.014, -d / 2); g.add(lid);
  add(lid, rbox(w, d, 0.01, 0.006, m), 0, d / 2, -0.005); const s = screen(w * 0.92, d * 0.86, 768); add(lid, s.mesh, 0, d / 2, 0.0012);
  lid.rotation.x = -0.28;   // opened ~106°
  return { group: shadow(g), lid, draw: s.draw, keysAt: (side) => V3(side === 'L' ? -w * 0.18 : w * 0.18, 0.016, -d * 0.05) };
}
export function atm({ color = '#2A5DB0' } = {}) {
  const g = new THREE.Group();
  add(g, rbox(0.8, 1.6, 0.4, 0.04, mat('#D9DDE3', { metalness: 0.5, roughness: 0.35 })), 0, 0.8, 0);
  add(g, rbox(0.84, 0.26, 0.44, 0.04, mat(color, { roughness: 0.4 })), 0, 1.68, 0);
  const lab = add(g, worldText('ATM', { size: 0.16, color: '#FFFFFF', font: '900 110px Inter' }), 0, 1.68, 0.23);
  const s = screen(0.42, 0.3, 512); add(g, s.mesh, 0, 1.28, 0.205); s.mesh.rotation.x = -0.12;
  const pad = add(g, rbox(0.3, 0.04, 0.2, 0.01, mat('#3A3F48')), 0, 1.0, 0.26); pad.rotation.x = 0.35;
  for (let i = 0; i < 12; i++) { const k = add(pad, rbox(0.06, 0.02, 0.035, 0.006, mat('#C9CDD3', { metalness: 0.6 })), ((i % 3) - 1) * 0.075, 0.025, ((i / 3) | 0) * 0.045 - 0.07); }
  const slot = add(g, rbox(0.32, 0.03, 0.06, 0.01, mat('#111317')), 0, 0.84, 0.2);
  void lab;
  return { group: shadow(g), draw: s.draw, screenPos: V3(0, 1.28, 0.21), padPos: V3(0, 1.03, 0.3), slotPos: V3(0, 0.84, 0.24) };
}
export function cash({ n = 4, color = '#7FC48A' } = {}) {
  const g = new THREE.Group(); for (let i = 0; i < n; i++) { const b = add(g, rbox(0.15, 0.002, 0.07, 0.001, mat(color, { roughness: 0.8 })), (i - n / 2) * 0.004, i * 0.0025, 0); b.rotation.y = (i - n / 2) * 0.06; }
  return { group: shadow(g) };
}
export function card({ color = '#1F6FEB', s = 0.0856 } = {}) {
  const g = new THREE.Group(), c = canvasTex(428, 270); const x = c.ctx, gr = x.createLinearGradient(0, 0, 428, 270); gr.addColorStop(0, color); gr.addColorStop(1, '#0B1F44'); x.fillStyle = gr; x.fillRect(0, 0, 428, 270);
  x.fillStyle = '#E9C46A'; x.beginPath(); x.roundRect(40, 90, 64, 50, 8); x.fill(); x.fillStyle = '#FFFFFF'; x.font = '600 26px JetBrains Mono, monospace'; x.fillText('4321  ••••  ••••  1305', 40, 200); x.font = '800 22px Inter'; x.fillText('DEBIT', 330, 50); c.update();
  const m = new THREE.Mesh(new RoundedBoxGeometryLite(s, s * 0.63, 0.0012), [mat('#0B1F44'), mat('#0B1F44'), mat('#0B1F44'), mat('#0B1F44'), new THREE.MeshPhysicalMaterial({ map: c.tex, roughness: 0.3, clearcoat: 0.8 }), mat('#0B1F44')]);
  g.add(m); return { group: shadow(g) };
}
function RoundedBoxGeometryLite(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
export function terminal() {
  const g = new THREE.Group(); add(g, rbox(0.09, 0.03, 0.17, 0.012, mat('#2B2F36', { roughness: 0.4 })), 0, 0.015, 0);
  const s = screen(0.07, 0.07, 256); s.mesh.rotation.x = -Math.PI / 2 + 0.3; add(g, s.mesh, 0, 0.032, -0.035);
  const led = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.005, 10, 8), glow('#3BE37A', 0)), 0, 0.033, 0.03);
  return { group: shadow(g), draw: s.draw, led, tapPos: V3(0, 0.08, 0.01) };
}
export function blender({ k = 0 } = {}) {
  const g = new THREE.Group(); add(g, rbox(0.16, 0.12, 0.16, 0.03, mat('#E04F5F', { roughness: 0.3, clearcoat: 0.7 })), 0, 0.06, 0);
  const jar = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.24, 28, 1, true), new THREE.MeshPhysicalMaterial({ color: '#DDF3FF', transmission: 0.0, transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })), 0, 0.24, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 28), mat('#2B2F36')), 0, 0.37, 0);
  const blade = add(g, new THREE.Group(), 0, 0.14, 0); for (let i = 0; i < 4; i++) { const b = add(blade, rbox(0.06, 0.004, 0.012, 0.002, mat('#C9CDD3', { metalness: 0.9, roughness: 0.2 })), 0, 0, 0); b.rotation.y = i * Math.PI / 2; b.position.set(Math.cos(i * Math.PI / 2) * 0.03, 0, -Math.sin(i * Math.PI / 2) * 0.03); }
  const swirl = add(g, new THREE.Group(), 0, 0.2, 0); const cols = ['#FFD84A', '#7FE3FF', '#FF7A8A', '#9CF29C', '#C7A3FF'];
  for (let i = 0; i < 30; i++) add(swirl, new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.014), glow(cols[i % 5], 1.2)), 0, 0, 0);
  const setSpin = (t, on) => { blade.rotation.y = on ? t * 40 : 0; swirl.visible = on > 0; swirl.children.forEach((c, i) => { const a = t * 9 + i * 2.4, r = 0.02 + (i % 5) * 0.009; c.position.set(Math.cos(a) * r, (i % 7) * 0.02 + Math.sin(t * 7 + i) * 0.01, Math.sin(a) * r); c.rotation.set(a, a * 0.7, 0); c.scale.setScalar(on); }); };
  setSpin(0, 0); void k; void jar;
  return { group: shadow(g), setSpin, mouth: V3(0, 0.38, 0) };
}
export function shaker() {
  const g = new THREE.Group(); add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.09, 20), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.1, transparent: true, opacity: 0.55 })), 0, 0.045, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.029, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#C9CDD3', { metalness: 0.9, roughness: 0.25 })), 0, 0.09, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.05, 20), mat('#FFFFFF', { roughness: 0.9 })), 0, 0.026, 0);
  return { group: shadow(g) };
}
/** a chunky in-world word block (a hash, a key name…): flat slab with text on its face */
export function slab(text, { w = 0.6, h = 0.16, color = '#141821', fg = '#FFFFFF', font = '800 64px JetBrains Mono, monospace', glowCol = null } = {}) {
  const g = new THREE.Group(); add(g, rbox(w, h, 0.04, 0.02, glowCol ? mat(color, { emissive: new THREE.Color(glowCol), emissiveIntensity: 0.25 }) : mat(color, { roughness: 0.4 })), 0, 0, 0);
  const s = screen(w * 0.94, h * 0.8, 1024); s.mesh.material.transparent = true; add(g, s.mesh, 0, 0, 0.021);
  const set = (txt, col = fg, f = font) => s.draw((c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = color; c.fillRect(0, 0, W, H); c.font = f; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; let sz = 1; const mw = c.measureText(txt).width; if (mw > W * 0.95) sz = W * 0.95 / mw; c.save(); c.translate(W / 2, H / 2); c.scale(sz, sz); c.fillText(txt, 0, 0); c.restore(); });
  set(text); return { group: shadow(g), set };
}
export function bigKey({ color = '#F2B53A', s = 0.3 } = {}) {
  const g = new THREE.Group(), m = mat(color, { metalness: 0.85, roughness: 0.25 });
  const bow = add(g, new THREE.Mesh(new THREE.TorusGeometry(s * 0.22, s * 0.07, 16, 32), m), 0, s * 0.3, 0);
  add(g, rbox(s * 0.1, s * 0.75, s * 0.08, s * 0.02, m), 0, -s * 0.15, 0);
  for (const [y, l] of [[-0.42, 0.18], [-0.3, 0.12]]) add(g, rbox(s * l, s * 0.07, s * 0.08, s * 0.015, m), s * l / 2 + s * 0.04, s * y, 0);
  void bow; return { group: shadow(g) };
}
export function bigLock({ color = '#7FE3FF', s = 0.3 } = {}) {
  const g = new THREE.Group(), body = add(g, rbox(s * 0.8, s * 0.65, s * 0.3, s * 0.08, mat(color, { metalness: 0.3, roughness: 0.3, clearcoat: 0.8 })), 0, 0, 0);
  const sh = add(g, new THREE.Mesh(new THREE.TorusGeometry(s * 0.26, s * 0.06, 14, 32, Math.PI), mat('#C9CDD3', { metalness: 0.9, roughness: 0.2 })), 0, s * 0.32, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(s * 0.06, s * 0.06, s * 0.32, 16), mat('#1E2128')), 0, -s * 0.03, 0).rotation.x = Math.PI / 2;
  void body; return { group: shadow(g), shackle: sh };
}
/** a little house/booth with a sign (the 4 parties of a card payment, the "server") */
export function booth(label, { color = '#2F86FF', w = 0.9, h = 0.8 } = {}) {
  const g = new THREE.Group(); add(g, rbox(w, h, w * 0.8, 0.05, mat('#F3F5F8', { roughness: 0.5 })), 0, h / 2, 0);
  const roof = add(g, new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, h * 0.45, 4), mat(color, { roughness: 0.4 })), 0, h + h * 0.22, 0); roof.rotation.y = Math.PI / 4;
  add(g, rbox(w * 0.3, h * 0.45, 0.02, 0.02, mat('#3A3F48')), 0, h * 0.225, w * 0.4 + 0.01);
  const sign = add(g, worldText(label, { size: 0.13, color: '#14171F', font: '900 110px Inter' }), 0, h * 0.72, w * 0.4 + 0.012); sign.material.color = new THREE.Color('#FFFFFF');
  const lamp = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), glow('#FFD84A', 0)), w * 0.32, h + 0.05, w * 0.32);
  return { group: shadow(g), lamp, top: V3(0, h * 1.5, 0) };
}
/** a glowing tube between two points (a connection), with a moving bead (a message) */
export function link(color = '#7FE3FF', r = 0.012) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, toneMapped: false }));
  const set = (a, b, k = 1) => { const d = b.clone().sub(a), L = d.length() * k; m.visible = L > 0.001; m.scale.set(1, Math.max(L, 0.001), 1); m.position.copy(a).addScaledVector(d.normalize(), L / 2); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d); };
  return { mesh: m, set };
}

// ---------------------------------------------------------------- sets
/** OFFICE / home desk by day: desk at (0,0,0.5) facing the sitter, chair at (0,0,0), window on the back-left wall */
export function office(E, { wall = '#E8DCC8', accent = '#4E8F6B' } = {}) {
  const scene = baseScene(E, { bg: '#BFD9EA' });
  const L = lightRig(scene, { key: '#FFF0DA', keyI: 2.8, keyPos: [-2.2, 3.6, 2.6], rimCol: '#BFD8FF', rimI: 1.4, sky: '#FFF6EA', ground: '#8C6E55', hemiI: 0.95, shadowBox: 2.5, target: [0, 0.7, 0.3] });
  const wood = tex(512, 512, (c, w, h) => { c.fillStyle = '#D8B48A'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#D2AD83' : '#DDB98F'; c.fillRect(0, i * h / 12, w, h / 12 - 2); } }); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(4, 4);
  const floor = add(scene, new THREE.Mesh(new THREE.PlaneGeometry(12, 12), mat('#FFFFFF', { map: wood, roughness: 0.5, clearcoat: 0.3 }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const back = add(scene, new THREE.Mesh(new THREE.PlaneGeometry(12, 5), mat(wall, { roughness: 0.9 })), 0, 2.5, -1.3); back.receiveShadow = true;
  const side = add(scene, new THREE.Mesh(new THREE.PlaneGeometry(8, 5), mat(wall, { roughness: 0.9 })), 2.2, 2.5, 1); side.rotation.y = -Math.PI / 2; side.receiveShadow = true;
  const city = tex(768, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7EC3EE'); g.addColorStop(1, '#CFE9F8'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const bw = 40 + (i * 17) % 60, bh = 140 + (i * 53) % 220, x = (i * 53) % w; c.fillStyle = i % 2 ? '#9FB6C8' : '#B5C7D6'; c.fillRect(x, h - bh, bw, bh); c.fillStyle = 'rgba(255,255,255,0.5)'; for (let y = h - bh + 12; y < h - 10; y += 22) for (let xx = x + 8; xx < x + bw - 8; xx += 16) c.fillRect(xx, y, 7, 10); } });
  add(scene, new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), new THREE.MeshBasicMaterial({ map: city, toneMapped: false })), -1.1, 1.75, -1.29);
  add(scene, rbox(1.8, 1.3, 0.04, 0.02, mat('#FFFFFF')), -1.1, 1.75, -1.31);
  const sun = new THREE.PointLight('#FFE7C2', 3, 6, 1.5); sun.position.set(-1.1, 1.9, -0.9); scene.add(sun);
  // poster + shelf + plant
  add(scene, rbox(0.55, 0.75, 0.02, 0.01, mat(accent, { roughness: 0.7 })), 1.0, 1.75, -1.28);
  add(scene, rbox(0.42, 0.6, 0.01, 0.01, mat('#F7F2E8')), 1.0, 1.75, -1.265);
  const shelf = add(scene, rbox(0.9, 0.03, 0.25, 0.01, mat('#8A5A3C')), 1.0, 1.15, -1.17);
  ['#E07A5F', '#3D5A80', '#F2CC8F', '#81B29A', '#E07A5F'].forEach((c, i) => add(scene, rbox(0.05, 0.22 + (i % 2) * 0.04, 0.17, 0.01, mat(c)), 0.72 + i * 0.07, 1.28, -1.17));
  void shelf;
  const pot = add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.28, 20), mat('#F2F2F2')), -1.7, 0.14, -0.9);
  for (let i = 0; i < 9; i++) { const lf = add(scene, new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat('#4E9A5B', { roughness: 0.7 })), -1.7 + Math.cos(i * 0.7) * 0.11, 0.42 + (i % 3) * 0.12, -0.9 + Math.sin(i * 0.7) * 0.11); lf.scale.set(0.5, 1.6, 0.25); lf.rotation.set(Math.sin(i) * 0.6, i, Math.cos(i) * 0.6); }
  void pot;
  const dk = desk(); dk.group.position.set(0, 0, 0.5); scene.add(dk.group);
  const ch = chair(); ch.group.position.set(0, 0, 0); scene.add(ch.group);
  const lap = laptop(); lap.group.position.set(0, dk.top, 0.48); lap.group.rotation.y = Math.PI; scene.add(lap.group);
  const mug = add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.095, 20), mat('#F2F2F2')), 0.42, dk.top + 0.048, 0.55); mug.castShadow = true;
  return { scene, lights: L, desk: dk, chair: ch, laptop: lap, look: { bloom: 0.12, bloomThreshold: 0.95, exposure: 0.95, warm: 0.03, vignette: 0.35 } };
}
/** STREET with a bank wall and an ATM at (0,0,-0.2) facing +z; the person stands at z ≈ 0.35 facing -z */
export function atmStreet(E) {
  const scene = baseScene(E, { bg: '#9CCBEA', fog: [10, 30] });
  const L = lightRig(scene, { key: '#FFF1DC', keyI: 3.0, keyPos: [2.5, 5, 4], rimCol: '#CFE3FF', rimI: 1.2, sky: '#E6F3FF', ground: '#9A8C7A', hemiI: 1.0, shadowBox: 3, target: [0, 1, 0] });
  const pave = tex(512, 512, (c, w, h) => { c.fillStyle = '#C8C2B6'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,80,70,0.35)'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * w / 4, 0); c.lineTo(i * w / 4, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 4); c.lineTo(w, i * h / 4); c.stroke(); } }); pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.repeat.set(10, 10);
  const floor = add(scene, new THREE.Mesh(new THREE.PlaneGeometry(30, 30), mat('#FFFFFF', { map: pave, roughness: 0.85 }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const stone = tex(512, 512, (c, w, h) => { c.fillStyle = '#E9E1D3'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,100,80,0.25)'; c.lineWidth = 3; for (let y = 0; y < 8; y++) { c.beginPath(); c.moveTo(0, y * h / 8); c.lineTo(w, y * h / 8); c.stroke(); for (let x = 0; x < 4; x++) { const xx = (x + (y % 2) * 0.5) * w / 4; c.beginPath(); c.moveTo(xx, y * h / 8); c.lineTo(xx, (y + 1) * h / 8); c.stroke(); } } }); stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(6, 3);
  const wall = add(scene, new THREE.Mesh(new THREE.PlaneGeometry(14, 6), mat('#FFFFFF', { map: stone, roughness: 0.9 })), 0, 3, -0.42); wall.receiveShadow = true;
  const sign = add(scene, rbox(2.6, 0.5, 0.08, 0.04, mat('#1F4E9E')), 0, 2.85, -0.36); void sign;
  add(scene, worldText('CITY BANK', { size: 0.3, color: '#FFFFFF', font: '900 110px Inter' }), 0, 2.85, -0.31);
  for (const x of [-2.4, 2.4]) { add(scene, rbox(1.4, 1.8, 0.05, 0.02, mat('#3A5068', { roughness: 0.15, metalness: 0.4 })), x, 1.4, -0.4); add(scene, rbox(1.5, 0.08, 0.12, 0.02, mat('#8A8F98', { metalness: 0.7 })), x, 0.48, -0.36); }
  const a = atm(); a.group.position.set(0, 0, -0.2); scene.add(a.group);
  const pole = add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 12), mat('#2B2F36', { metalness: 0.6 })), -1.6, 1.6, 0.9); void pole;
  return { scene, lights: L, atm: a, look: { bloom: 0.1, bloomThreshold: 0.95, exposure: 0.95, warm: 0.03, vignette: 0.3 } };
}
/** CAFÉ counter at z = 0.45 (top 1.0), the customer stands at z ≈ 0.95 facing -z; terminal on the counter */
export function cafe(E) {
  const scene = baseScene(E, { bg: '#3A2A22' });
  const L = lightRig(scene, { key: '#FFD9A8', keyI: 2.6, keyPos: [1.8, 3.6, 3], rimCol: '#FFC98A', rimI: 1.2, sky: '#FFE8CC', ground: '#5A4030', hemiI: 0.8, shadowBox: 3, target: [0, 1, 0.5] });
  const wood = tex(512, 512, (c, w, h) => { c.fillStyle = '#7A5236'; c.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#734D33' : '#80573A'; c.fillRect(i * w / 10, 0, w / 10 - 2, h); } }); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(6, 6);
  const floor = add(scene, new THREE.Mesh(new THREE.PlaneGeometry(14, 14), mat('#FFFFFF', { map: wood, roughness: 0.5, clearcoat: 0.3 }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const tile = tex(512, 512, (c, w, h) => { c.fillStyle = '#F4EFE6'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 4; for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) c.strokeRect((x + (y % 2) * 0.5) * w / 4, y * h / 8, w / 4, h / 8); }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(5, 2);
  add(scene, new THREE.Mesh(new THREE.PlaneGeometry(12, 5), mat('#FFFFFF', { map: tile, roughness: 0.6 })), 0, 2.5, -0.9).receiveShadow = true;
  add(scene, rbox(2.6, 0.96, 0.6, 0.03, mat('#2E4A3F', { roughness: 0.5 })), 0, 0.48, 0.3);
  add(scene, rbox(2.7, 0.05, 0.7, 0.02, mat('#D8CFC0', { roughness: 0.25, clearcoat: 0.8 })), 0, 0.985, 0.3);
  // espresso machine, cups, menu board, pendant lamps
  const em = add(scene, rbox(0.5, 0.45, 0.35, 0.04, mat('#C9CDD3', { metalness: 0.85, roughness: 0.25 })), -0.75, 1.235, 0.15); void em;
  for (let i = 0; i < 4; i++) add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.08, 16), mat(['#FFFFFF', '#E07A5F', '#FFFFFF', '#3D5A80'][i])), 0.5 + i * 0.1, 1.05, 0.1);
  const board = add(scene, rbox(1.4, 0.8, 0.04, 0.02, mat('#1B1F1C', { roughness: 0.9 })), 0.3, 2.0, -0.87); void board;
  ['CAFÉ', 'Latte  220', 'Cold brew  250', 'Croissant  180'].forEach((s, i) => add(scene, worldText(s, { size: i ? 0.08 : 0.14, color: i ? '#F4EFE6' : '#FFD84A', font: `${i ? 600 : 900} 110px Inter` }), 0.3, 2.25 - i * 0.16 - (i ? 0.05 : 0), -0.84));
  for (const x of [-0.6, 0.6]) { add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.2, 6), mat('#222')), x, 2.6, 0.3); const sh = add(scene, new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 24, 1, true), mat('#E9C46A', { side: THREE.DoubleSide, emissive: new THREE.Color('#FFB870'), emissiveIntensity: 0.6 })), x, 1.95, 0.3); void sh; const pl = new THREE.PointLight('#FFC98A', 2.5, 4, 1.6); pl.position.set(x, 1.85, 0.3); scene.add(pl); }
  const term = terminal(); term.group.position.set(0.15, 1.01, 0.5); term.group.rotation.y = Math.PI; scene.add(term.group);
  return { scene, lights: L, terminal: term, look: { bloom: 0.16, bloomThreshold: 0.92, exposure: 0.92, warm: 0.05, vignette: 0.42 } };
}
/** THE DATA WORLD: a dark-blue void with a glowing grid floor (inside the computer / network). Clean explainer space. */
export function dataVoid(E, { bg = '#0B1630', grid = '#2F6BFF', fog = [6, 22] } = {}) {
  const scene = baseScene(E, { bg, fog });
  const L = lightRig(scene, { key: '#DDEBFF', keyI: 2.2, keyPos: [2, 5, 4], rimCol: '#7FB0FF', rimI: 2.0, sky: '#9CC0FF', ground: '#101830', hemiI: 0.8, shadowBox: 5, target: [0, 0.8, 0] });
  const gt = tex(1024, 1024, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = grid; c.globalAlpha = 0.55; c.lineWidth = 3; for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(i * w / 16, 0); c.lineTo(i * w / 16, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 16); c.lineTo(w, i * h / 16); c.stroke(); } }); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(4, 4);
  const floor = add(scene, new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.35, metalness: 0.2, emissive: new THREE.Color('#FFFFFF'), emissiveMap: gt, emissiveIntensity: 0.35 }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  return { scene, lights: L, look: { bloom: 0.35, bloomThreshold: 0.8, exposure: 0.95, warm: 0, vignette: 0.45 } };
}

// ---------------------------------------------------------------- acting helpers (all in world space; call after pose)
/** typing on a laptop in front of a seated person: both palms down on the keys, fingers bobbing */
export function typeOn(p, lap, t, k = 1) {
  lap.group.updateMatrixWorld(true);
  for (const s of ['L', 'R']) { const kp = lap.group.localToWorld(lap.keysAt(s).clone()); kp.y += 0.03 + (k ? 0.008 * Math.max(0, Math.sin(t * 17 + (s === 'L' ? 0 : 1.7))) : 0); kp.z -= 0.02;
    p.reach(s, kp, { n: V3(0, -1, 0.15).normalize(), f: V3(0, 0, 1) }); }
}
/** a phone held up in front of the chest, screen toward the face (side 'R' or 'L'). obj = props.phone() */
export function holdUp(p, ph, s = 'R', { dist = 0.3, up = 0.02, side = -0.04 } = {}) {
  const h = p.headWorld(), chest = p.bone('spine01').getWorldPosition(new THREE.Vector3());
  const yaw = p.group.rotation.y, fwd = V3(Math.sin(yaw), 0, Math.cos(yaw)), right = V3(-Math.cos(yaw), 0, Math.sin(yaw));
  const tgt = chest.clone().addScaledVector(fwd, dist).addScaledVector(right, s === 'R' ? -side : side).add(V3(0, up, 0));
  const n = h.clone().sub(tgt).normalize(), f0 = fwd.clone().add(V3(0, 0.6, 0)).normalize();
  p.reach(s, tgt, { n, f: f0.addScaledVector(n, -f0.dot(n)).normalize() });
  p.holdInPalm(ph.group, s, 0.02, 0.045);
}
export { mkPhone };
