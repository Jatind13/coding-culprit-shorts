// Blueprint 3D captions: one short line in sentence case, built word by word as it is spoken (like a subtitle that
// types itself), white Inter Black with a soft shadow, the "*" word in mint. Sits at y 1400, under the 3D stage.
// Each script line has "caps": "Your database is *slow. | So why does your app feel *instant?"  ("|" = next caption).
import { ctx, C, clamp, lerp, seg, eo } from './lib.js';
import { T, lineWords } from './timing.js';

export const CAP = { y: 1405, size: 66, maxW: 940, lh: 80 };
let caps = [];
const nm = (w) => String(w).toLowerCase().replace(/[^a-z0-9']+/g, '');

export function buildCaptions(script) {
  caps = [];
  script.lines.forEach((ln, i) => {
    const chunks = (ln.caps || ln.text).split('|').map((s) => s.trim()).filter(Boolean);
    const ws = lineWords(i); if (!ws.length) return;
    let wi = 0;
    chunks.forEach((c) => {
      const words = c.split(/\s+/).map((w) => ({ txt: w.replace('*', ''), hi: w.startsWith('*') }));
      // match each caption word to the next spoken word (by text where possible, else in order)
      words.forEach((w) => {
        let j = ws.findIndex((x, k) => k >= wi && k < wi + 3 && (nm(x.w) === nm(w.txt) || (nm(w.txt).length > 2 && nm(x.w).startsWith(nm(w.txt).slice(0, 3)))));
        if (j < 0) j = Math.min(wi, ws.length - 1);
        w.s = ws[j].s; wi = j + 1;
      });
      for (let k = 1; k < words.length; k++) words[k].s = Math.max(words[k].s, words[k - 1].s);
      caps.push({ line: i, s: words[0].s - 0.04, words });
    });
  });
  caps.forEach((c, k) => {
    const next = caps[k + 1], lineEnd = T.lines[c.line].end;
    c.e = next ? (next.s - lineEnd > 0.7 && next.line !== c.line ? lineEnd + 0.35 : next.s) : T.dur;
  });
  return caps;
}
export const captionList = () => caps;

export function drawCaption(t) {
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  ctx.save(); ctx.font = `900 ${CAP.size}px Inter`; ctx.letterSpacing = '-1px'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const sp = CAP.size * 0.26;
  c.words.forEach((w) => (w.w = ctx.measureText(w.txt).width));
  const width = (ws) => ws.reduce((a, w) => a + w.w, 0) + sp * (ws.length - 1);
  let lines = [c.words];
  if (width(c.words) > CAP.maxW && c.words.length > 1) {
    let best = null;
    for (let i = 1; i < c.words.length; i++) { const a = c.words.slice(0, i), b = c.words.slice(i), m = Math.max(width(a), width(b)); if (!best || m < best.m) best = { m, l: [a, b] }; }
    lines = best.l;
  }
  const fit = Math.min(1, CAP.maxW / Math.max(...lines.map(width)));
  ctx.translate(540, CAP.y); ctx.scale(fit, fit);
  const y0 = -(lines.length - 1) * CAP.lh / 2;
  lines.forEach((ln, li) => {
    let x = -width(ln) / 2; const y = y0 + li * CAP.lh;
    for (const w of ln) {
      const a = eo(seg(t, w.s - 0.06, w.s + 0.1));
      if (a > 0) {
        ctx.globalAlpha = a; const dy = (1 - a) * 14;
        ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
        ctx.fillStyle = w.hi ? C.mint : C.white; ctx.fillText(w.txt, x, y + dy);
        if (w.hi) { ctx.shadowColor = 'rgba(94,242,176,0.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 0; ctx.fillText(w.txt, x, y + dy); }
      }
      x += w.w + sp;
    }
  });
  ctx.restore();
}
