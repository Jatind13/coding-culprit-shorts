// Blueprint 3D 2D layer: everything drawn on top of the 3D frame. Crisp at full 1080x1920 even when 3D renders smaller.
//   chrome(t, { n, of, title, sub })   top bar: segmented progress, chapter number + title, handle
//   readout(label, value, { x, y, color, k })   the live HUD number (latency, requests…) bottom-left of the stage
//   callout(text, x, y, tx, ty, { k, color })   mono pill with a leader line to a 3D point (tx, ty from screen())
//   stamp(text, x, y, { color, k, rot, size })  a tilted outlined badge: HIT / MISS / STALE
//   bigNum(text, x, y, { size, color, k })      a giant number with glow
//   terminal(lines, x, y, w, { k, typed })      a small terminal card ([text, color] lines, typed = chars shown)
import { ctx, C, ACCENT, clamp, lerp, eo, eob, seg, hexA } from './lib.js';

export const HANDLE = { text: '@CodingCulprit' };
const MONO = 'Mono, monospace';

export function chrome(t, { n = 1, of = 4, title = '', sub = '', k = 1 } = {}) {
  ctx.save(); ctx.globalAlpha = clamp(k);
  // segmented progress
  const x0 = 60, x1 = 1020, gap = 10, sw = (x1 - x0 - gap * (of - 1)) / of;
  for (let i = 0; i < of; i++) {
    ctx.fillStyle = i < n - 1 ? C.mint : i === n - 1 ? C.mint : '#232A3A';
    ctx.globalAlpha = clamp(k) * (i === n - 1 ? 1 : i < n - 1 ? 0.55 : 1);
    ctx.beginPath(); ctx.roundRect(x0 + i * (sw + gap), 86, sw, 6, 3); ctx.fill();
  }
  ctx.globalAlpha = clamp(k);
  ctx.font = `700 26px ${MONO}`; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = C.dim; ctx.fillText(HANDLE.text, 1020, 60);
  ctx.textAlign = 'left'; ctx.fillText(`${String(n).padStart(2, '0')} / ${String(of).padStart(2, '0')}`, 60, 60);
  if (title) {
    const a = eo(seg(k, 0, 1));
    ctx.font = `700 30px ${MONO}`; const num = String(n).padStart(2, '0');
    ctx.strokeStyle = C.mint; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(60, 128, 62, 44, 8); ctx.stroke();
    ctx.fillStyle = C.mint; ctx.textAlign = 'center'; ctx.fillText(num, 91, 161);
    ctx.textAlign = 'left'; ctx.font = '900 48px Inter'; ctx.fillStyle = C.white; ctx.letterSpacing = '1px'; ctx.fillText(title.toUpperCase(), 140 + (1 - a) * 20, 168); ctx.letterSpacing = '0px';
    if (sub) { ctx.font = `700 24px ${MONO}`; ctx.fillStyle = C.dim; ctx.fillText(sub, 142, 206); }
  }
  ctx.restore();
}

export function readout(label, value, { x = 60, y = 1180, color = 'mint', k = 1, unit = '' } = {}) {
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(k);
  const c = ACCENT[color] || color;
  ctx.fillStyle = c; ctx.fillRect(x, y - 54, 5, 66);
  ctx.font = `700 22px ${MONO}`; ctx.fillStyle = C.dim; ctx.textAlign = 'left'; ctx.fillText(label.toUpperCase(), x + 22, y - 32);
  ctx.font = `700 50px ${MONO}`; ctx.fillStyle = c; ctx.shadowColor = hexA(c.startsWith('#') ? c : C.mint, 0.6); ctx.shadowBlur = 18; ctx.fillText(value, x + 20, y + 12);
  if (unit) { const w = ctx.measureText(value).width; ctx.shadowBlur = 0; ctx.font = `700 26px ${MONO}`; ctx.fillStyle = C.dim; ctx.fillText(unit, x + 32 + w, y + 10); }
  ctx.restore();
}

export function callout(text, x, y, tx, ty, { k = 1, color = 'white', size = 26 } = {}) {
  if (k <= 0) return;
  ctx.save(); const a = clamp(k), c = ACCENT[color] || color;
  ctx.globalAlpha = a;
  ctx.font = `700 ${size}px ${MONO}`; const w = ctx.measureText(text).width + 30, h = size + 22;
  if (tx != null) {
    const ex = lerp(x, tx, eo(seg(k, 0.2, 1))), ey = lerp(y, ty, eo(seg(k, 0.2, 1)));
    ctx.strokeStyle = hexA(C.white, 0.55); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + (ty > y ? h / 2 : -h / 2)); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(ex, ey, 6 * eo(seg(k, 0.8, 1)), 0, 7); ctx.fill();
  }
  const s = lerp(0.85, 1, eob(seg(k, 0, 0.6)));
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(10,13,20,0.88)'; ctx.strokeStyle = hexA(c.startsWith('#') ? c : C.white, 0.7); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2);
  ctx.restore();
}

export function stamp(text, x, y, { color = 'coral', k = 1, rot = -0.08, size = 64 } = {}) {
  if (k <= 0) return;
  ctx.save(); const c = ACCENT[color] || color;
  const s = lerp(1.6, 1, eo(seg(k, 0, 0.35))); ctx.globalAlpha = clamp(k * 3);
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.font = `900 ${size}px Inter`; ctx.letterSpacing = '3px'; const w = ctx.measureText(text).width + size * 0.7, h = size * 1.35;
  ctx.shadowColor = c; ctx.shadowBlur = 24;
  ctx.fillStyle = hexA(c, 0.14); ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, size * 0.04);
  ctx.letterSpacing = '0px'; ctx.restore();
}

export function bigNum(text, x, y, { size = 170, color = 'mint', k = 1, sub = '' } = {}) {
  if (k <= 0) return;
  ctx.save(); const c = ACCENT[color] || color; const s = lerp(0.6, 1, eob(seg(k, 0, 0.5)));
  ctx.globalAlpha = clamp(k * 2); ctx.translate(x, y); ctx.scale(s, s);
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '-4px';
  ctx.shadowColor = c; ctx.shadowBlur = 40; ctx.fillStyle = c; ctx.fillText(text, 0, 0); ctx.shadowBlur = 0; ctx.letterSpacing = '0px';
  if (sub) { ctx.font = `700 30px ${MONO}`; ctx.fillStyle = C.dim; ctx.fillText(sub, 0, size * 0.62); }
  ctx.restore();
}

export function terminal(lines, x, y, w, { k = 1, typed = 1e9 } = {}) {
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.translate(0, (1 - eo(clamp(k))) * 30);
  const lh = 42, h = 64 + lines.length * lh;
  ctx.fillStyle = 'rgba(12,15,23,0.94)'; ctx.strokeStyle = '#2A3245'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
  ['#FF5C6C', '#FFB547', '#5EF2B0'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 26 + i * 22, y + 24, 6, 0, 7); ctx.fill(); });
  ctx.font = `700 28px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let left = typed;
  lines.forEach(([txt, c], i) => {
    const s = txt.slice(0, Math.max(0, left)); left -= txt.length;
    ctx.fillStyle = ACCENT[c] || c || C.white; ctx.fillText(s, x + 26, y + 80 + i * lh);
    if (left < 0 && left > -txt.length - 1 && s.length < txt.length) { const cw = ctx.measureText(s).width; ctx.fillStyle = C.mint; ctx.fillRect(x + 28 + cw, y + 56 + i * lh, 14, 30); }
  });
  ctx.restore();
}
