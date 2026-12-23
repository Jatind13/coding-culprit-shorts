// Blueprint 3D kit: the pieces every video's world is built from. One dark studio, glossy slabs, glowing accents.
// Units: 1 = about a phone's height. y is up, the floor is y = 0. Everything is a pure function of time (set it, render).
//   world(E)                 → { scene, grid }     dark studio, fog, faint grid floor, cool key + rim light
//   slab({ w, h, d, r, color, edge }) → Mesh       rounded glossy block with a glowing outline on top (edge = accent)
//   phone({ screen })        → { group, screen }   a phone standing up; screen = canvas texture you draw on
//   server({ units, accent })→ { group, leds }     a rack of slabs with status lights
//   dbStack({ disks, accent })→ { group, rings }   the database: stacked disks with glowing seams
//   glassBox({ s, accent })  → { group, mat }      a see-through cube (the cache, a container…)
//   block({ s, color })      → Mesh                a glowing data cube
//   orb({ color, r })        → Group               a glowing sphere with a halo (the request)
//   path(points, { color })  → { group, curve, at(k), show(k0, k1) }  a glowing track between things
//   canvasTex(w, h)          → { tex, ctx, update() } draw 2D onto a 3D surface
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C } from './lib.js';

const col = (c) => new THREE.Color(C[c] || c);

export function world(E, { fog = [9, 30], grid = true } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.bg); scene.fog = new THREE.Fog(C.bg, fog[0], fog[1]);
  scene.environment = E.envMap; scene.environmentIntensity = 0.2;
  const key = new THREE.DirectionalLight('#DCE6FF', 1.6); key.position.set(3, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#7FA8FF', 1.1); rim.position.set(-4, 3, -5); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#2B3550', '#05070B', 0.6));
  let g = null;
  if (grid) {
    g = new THREE.GridHelper(80, 80, '#1C2333', '#121722'); g.material.transparent = true; g.material.opacity = 0.9; scene.add(g);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#080A10', roughness: 0.55, metalness: 0.3 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; scene.add(floor);
  }
  return { scene, grid: g };
}

export const glow = (c, k = 1.6) => new THREE.MeshStandardMaterial({ color: '#000', emissive: col(c), emissiveIntensity: k, roughness: 1 });
export const gloss = (c = C.slab, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.28, metalness: 0.55, ...o });

export function slab({ w = 1, h = 0.12, d = 1, r = 0.06, color = C.slab, edge = null, edgeK = 1.4 } = {}) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, h / 2 - 0.001)), gloss(color));
  if (edge) {
    const s = new THREE.Shape(), x = w / 2 - r * 0.6, z = d / 2 - r * 0.6, rr = r * 0.8;
    s.moveTo(-x + rr, -z); s.lineTo(x - rr, -z); s.quadraticCurveTo(x, -z, x, -z + rr); s.lineTo(x, z - rr); s.quadraticCurveTo(x, z, x - rr, z);
    s.lineTo(-x + rr, z); s.quadraticCurveTo(-x, z, -x, z - rr); s.lineTo(-x, -z + rr); s.quadraticCurveTo(-x, -z, -x + rr, -z);
    const ring = new THREE.Mesh(new THREE.ShapeGeometry(s.clone()).translate(0, 0, 0), new THREE.MeshBasicMaterial({ color: '#000' }));
    const outline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(s.getPoints(48)), new THREE.LineBasicMaterial({ color: col(edge).multiplyScalar(edgeK), toneMapped: false }));
    outline.rotation.x = Math.PI / 2; outline.position.y = h / 2 + 0.002; m.add(outline); m.userData.outline = outline; ring.visible = false;
  }
  return m;
}

export function canvasTex(w = 512, h = 1024) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { tex, ctx: cv.getContext('2d'), w, h, update() { tex.needsUpdate = true; } };
}

export function phone({ h = 1.5 } = {}) {
  const group = new THREE.Group(), w = h * 0.49;
  const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.07, 4, 0.06), gloss('#0E1219', { metalness: 0.7, roughness: 0.25 }));
  group.add(body);
  const screen = canvasTex(512, 1048);
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.95), new THREE.MeshBasicMaterial({ map: screen.tex, color: '#B8C0CC', toneMapped: false }));
  sm.position.z = 0.0365; group.add(sm);
  return { group, screen, body };
}

export function server({ units = 5, w = 1.1, d = 0.8, uh = 0.2, accent = 'mint' } = {}) {
  const group = new THREE.Group(), leds = [];
  for (let i = 0; i < units; i++) {
    const s = slab({ w, h: uh * 0.86, d, r: 0.03, color: C.slab2 }); s.position.y = uh / 2 + i * uh; group.add(s);
    for (let j = 0; j < 3; j++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), glow(accent, 2)); l.position.set(-w / 2 + 0.12 + j * 0.07, uh / 2 + i * uh, d / 2 + 0.004); group.add(l); leds.push(l);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 0.02, 0.005), glow('dim', 0.25)); bar.position.set(0.18, uh / 2 + i * uh, d / 2 + 0.003); group.add(bar);
  }
  return { group, leds, height: units * uh };
}

export function dbStack({ disks = 4, r = 0.62, dh = 0.26, accent = 'coral' } = {}) {
  const group = new THREE.Group(), rings = [];
  for (let i = 0; i < disks; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dh * 0.84, 64), gloss(C.slab2, { metalness: 0.6 })); c.position.y = dh / 2 + i * dh; group.add(c);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.002, 0.012, 8, 96), glow(accent, 1.8)); ring.rotation.x = Math.PI / 2; ring.position.y = (i + 1) * dh - dh * 0.04; group.add(ring); rings.push(ring);
  }
  const top = new THREE.Mesh(new THREE.TorusGeometry(r * 0.55, 0.01, 8, 64), glow(accent, 1.2)); top.rotation.x = Math.PI / 2; top.position.y = disks * dh - dh * 0.07 + 0.012; group.add(top); rings.push(top);
  return { group, rings, height: disks * dh };
}

export function glassBox({ s = 1, accent = 'violet' } = {}) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: col(accent).multiplyScalar(0.25), transparent: true, opacity: 0.22, roughness: 0.45, metalness: 0.1, depthWrite: false });
  const box = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 3, s * 0.06), mat); group.add(box);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s * 0.995, s * 0.995, s * 0.995)), new THREE.LineBasicMaterial({ color: col(accent).multiplyScalar(1.6), toneMapped: false, transparent: true }));
  group.add(edges);
  return { group, mat, edges };
}

export function block({ s = 0.18, color = 'amber', k = 1.2 } = {}) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 2, s * 0.15), new THREE.MeshStandardMaterial({ color: '#151A24', emissive: col(color), emissiveIntensity: k, roughness: 0.4 }));
  return m;
}

let HALO = null;
function haloTex() {
  if (HALO) return HALO;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.25, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); HALO = new THREE.CanvasTexture(cv); return HALO;
}
export function orb({ color = 'mint', r = 0.07, halo = 3.6 } = {}) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), glow(color, 1.8)); g.add(core);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: col(color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
  sp.scale.setScalar(r * halo); g.add(sp); g.userData = { core, sp };
  return g;
}
export function setOrbColor(o, c) { o.userData.core.material.emissive.set(C[c] || c); o.userData.sp.material.color.set(C[c] || c); }

export function path(points, { color = 'cyan', r = 0.012, k = 0.5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35);
  const geo = new THREE.TubeGeometry(curve, 160, r, 8, false), group = new THREE.Group();
  const base = new THREE.Mesh(geo, glow(color, k)); group.add(base);
  const hg = new THREE.TubeGeometry(curve, 160, r * 1.6, 8, false), hot = new THREE.Mesh(hg, glow(color, 1.5)); group.add(hot);
  const segs = hg.index.count / 160;
  return {
    group, curve, base, hot,
    at: (k) => curve.getPointAt(Math.max(0, Math.min(1, k))),
    /** light up the part of the track between k0 and k1 (0..1) */
    show(k0 = 0, k1 = 0) { const a = Math.floor(Math.max(0, Math.min(1, k0)) * 160), b = Math.floor(Math.max(0, Math.min(1, k1)) * 160); hot.visible = b > a; hg.setDrawRange(a * segs, Math.max(0, b - a) * segs); },
    color(c) { base.material.emissive.set(C[c] || c); hot.material.emissive.set(C[c] || c); },
  };
}
