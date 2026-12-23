// Story 3D shot helpers. One file per video (src/shots.js) builds its sets, cast and props, then adds shots:
//   const { add, cue, cut, W, at, scr, tag, arrow, done, world } = story(E, cam, { airport: A, room: R })
//   add({ id, at, set: 'airport', cam(lt, d) → { p, l, fov }, focus: V3 | (lt, d) => V3, aperture, look: {},
//         whip: [dx, dy] (whip-pan INTO this shot), cut: true (hard cut), update(lt, d, t), overlay(lt, d, t), note })
// The world renders the shot's set with that set's look, depth of field focused on `focus` (default: the camera target).
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eob } from './lib.js';
import { L, Wd, T } from './timing.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const YEL = '#FFD84A';

export function story(E, cam, sets) {
  const S = [], CUES = [];
  const add = (o) => (S.push(o), o);
  const cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.1);
  /** time of a spoken word, local to shot i (falls back to its position in the line's text) */
  const W = (w, i) => {
    try { return Wd(w, i) - cut(i); } catch {
      const t = T.lines[i].text.toLowerCase(), k = Math.max(0, t.indexOf(w.toLowerCase())) / t.length;
      return lerp(T.lines[i].start, T.lines[i].end, k) - cut(i);
    }
  };
  /** absolute time of a word (to place a second shot inside a long line) */
  const at = (w, i, dt = -0.1) => { try { return Wd(w, i) + dt; } catch { return cut(i) + W(w, i) + dt; } };
  const scr = (p) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * 1080, (1 - v.y) / 2 * 1920]; };
  /** a small dark pill with white text next to a 3D point, with a thin leader line (sparingly, like the references) */
  const tag = (text, p, dx, dy, k) => {
    if (k <= 0) return; const [x, y] = scr(p), tx = clamp(x + dx, 170, 910), ty = clamp(y + dy, 260, 1300);
    ctx.save(); ctx.globalAlpha = eo(k); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
    ctx.font = '800 38px Inter'; const w = ctx.measureText(text).width + 44, s = 0.85 + 0.15 * eob(k);
    ctx.translate(tx, ty); ctx.scale(s, s); ctx.fillStyle = 'rgba(14,16,22,0.88)'; ctx.beginPath(); ctx.roundRect(-w / 2, -32, w, 64, 32); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 1); ctx.restore();
  };
  /** the references' fat yellow arrow, pointing at screen point (x, y) from direction ang (radians), bobbing */
  const arrow = (x, y, ang, k, t = 0, size = 1) => {
    if (k <= 0) return; ctx.save(); const bob = Math.sin(t * 9) * 10;
    ctx.translate(x - Math.cos(ang) * (bob + 20), y - Math.sin(ang) * (bob + 20)); ctx.rotate(ang); ctx.scale(size * eob(k), size * eob(k)); ctx.globalAlpha = clamp(k * 2);
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 14; ctx.fillStyle = YEL;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-62, -52); ctx.lineTo(-62, -22); ctx.lineTo(-150, -22); ctx.lineTo(-150, 22); ctx.lineTo(-62, 22); ctx.lineTo(-62, 52); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  /** a red warning plate (like the references' leak warning) */
  const warn = (text, x, y, k) => { if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.translate(x, y); const s = eob(k); ctx.scale(s, s); ctx.font = '900 62px Inter'; const w = ctx.measureText(text).width + 70; ctx.fillStyle = '#E5363F'; ctx.shadowColor = 'rgba(229,54,63,0.6)'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.roundRect(-w / 2, -52, w, 104, 18); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#FFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2); ctx.restore(); };
  const world = {
    shot: null, lt: 0, d: 1, whip: null,
    reset(t) { for (const k in sets) sets[k].reset?.(t); },
    render(c, t) {
      const sh = world.shot, set = sets[sh.set], lt = world.lt, d = world.d;
      const f = typeof sh.focus === 'function' ? sh.focus(lt, d) : sh.focus;
      const lp = sh.cam(clamp(lt, 0, d), d).l, focusP = f || V3(...lp);
      E.render(set.scene, c, { ...set.look, aperture: sh.aperture ?? set.look.aperture ?? 0.0022, maxblur: 0.009, ...(sh.look || {}), focus: c.position.distanceTo(focusP), whip: world.whip, t });
    },
  };
  const done = () => { S.forEach((s, i) => { if (i && (s.whip || s.cut)) cue(s.at - 0.08, 'whoosh', { db: s.whip ? -9 : -13 }); }); return { shots: S, cues: CUES, world, chapters: 0 }; };
  return { S, CUES, add, cue, cut, W, at, scr, tag, arrow, warn, done, world };
}
