// Shared helpers for Blueprint 3D shot files (D-series onwards): timing by word, screen-space labels,
// the hook title card, a monitor with a drawable screen, and sound cues. Keeps each topic's shots.js short.
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, hexA } from './lib.js';
import { L, Wd, T } from './timing.js';
import * as K from './kit.js';
import { callout } from './hud.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function story(E, cam) {
  const S = [], CUES = [];
  const add = (o) => (S.push(o), o);
  const cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.12);
  // time of a spoken word inside shot i (shot-local); falls back to its position in the line's text
  const W = (w, i) => {
    try { return Wd(w, i) - cut(i); } catch {
      const t = T.lines[i].text.toLowerCase(), k = Math.max(0, t.indexOf(w.toLowerCase())) / t.length;
      return lerp(T.lines[i].start, T.lines[i].end, k) - cut(i);
    }
  };
  const scr = (p) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * 1080, (1 - v.y) / 2 * 1920]; };
  // label next to a 3D point; dx/dy move the text, the leader line stays on the point. Text is kept inside the frame.
  const label = (text, p, dx, dy, k, color = 'white') => {
    if (k <= 0) return; const [x, y] = scr(p);
    callout(text, clamp(x + dx, 150, 930), clamp(y + dy, 300, 1180), x, y, { k, color });
  };
  // the first-frame hook card: big claim on top, small mono line under it
  const hook = (lt, d, big, small, color = 'mint', size = 104) => {
    const a = eo(seg(lt, -0.2, 0.12)) * (1 - seg(lt, d - 0.3, d));
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.letterSpacing = '-2px';
    let s = size; ctx.font = `900 ${s}px Inter`; while (ctx.measureText(big).width > 980 && s > 56) { s -= 4; ctx.font = `900 ${s}px Inter`; }
    ctx.shadowColor = hexA(C[color] || color, 0.5); ctx.shadowBlur = 34; ctx.fillStyle = C.white; ctx.fillText(big, 540, 300);
    ctx.shadowBlur = 0; ctx.letterSpacing = '5px'; ctx.font = '700 30px Mono, monospace'; ctx.fillStyle = C[color] || color; ctx.fillText(small, 540, 300 + s * 0.55);
    ctx.restore();
  };
  // a framed screen standing on a small stand; draw(fn) paints the canvas each frame
  const monitor = ({ w = 1.3, h = 0.85, at = V3(0, 0.9, 0), ry = 0, px = 640, edge = 'cyan', stand = true } = {}) => {
    const g = new THREE.Group(); g.position.copy(at); g.rotation.y = ry;
    const body = K.slab({ w: w + 0.08, h: h + 0.08, d: 0.06, r: 0.03, color: '#0E1219', edge, edgeK: 0.6 }); g.add(body);
    const tx = K.canvasTex(px, Math.round(px * h / w));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx.tex, color: '#C4CCD8', toneMapped: false })); m.position.z = 0.035; g.add(m);
    if (stand) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, at.y - h / 2, 12), K.gloss('#1A2030')); p.position.y = -(at.y + h / 2) / 2; g.add(p); }
    return { group: g, tx, draw(fn) { const c = tx.ctx; c.save(); c.fillStyle = '#0B0F17'; c.fillRect(0, 0, tx.w, tx.h); c.textBaseline = 'middle'; fn(c, tx.w, tx.h); c.restore(); tx.update(); } };
  };
  const base = (w, d, at, edge = 'cyan') => { const b = K.slab({ w, h: 0.05, d, r: 0.04, edge, edgeK: 0.5 }); b.position.set(at.x, 0.025, at.z); return b; };
  const done = (chapters = 3) => { S.forEach((s, i) => { if (i) cue(s.at, 'whoosh', { db: -11 }); }); return { shots: S, cues: CUES, chapters }; };
  return { S, CUES, add, cue, cut, W, scr, label, hook, monitor, base, done };
}
