// Story 3D captions (like the references): a short phrase of the narration, 1-3 words, white ExtraBold with a dark
// outline + soft shadow, centred at y 1450. The whole phrase pops in on its first word (small scale-up), no typing.
// Each script line has "caps": "Her suitcase | was lost | in another city"  ("|" = next caption; "*word" = yellow).
import { ctx, clamp, seg, eo, eob } from './lib.js';
import { T, lineWords } from './timing.js';

export const CAP = { y: 1450, size: 64, maxW: 900, lh: 76, yellow: '#FFD84A' };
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
      words.forEach((w) => {
        let j = ws.findIndex((x, k) => k >= wi && k < wi + 3 && (nm(x.w) === nm(w.txt) || (nm(w.txt).length > 2 && nm(x.w).startsWith(nm(w.txt).slice(0, 3)))));
        if (j < 0) j = Math.min(wi, ws.length - 1);
        w.s = ws[j].s; wi = j + 1;
      });
      caps.push({ line: i, s: words[0].s - 0.05, words });
    });
  });
  caps.forEach((c, k) => {
    const next = caps[k + 1], lineEnd = T.lines[c.line].end;
    c.e = next ? (next.s - lineEnd > 0.7 && next.line !== c.line ? lineEnd + 0.3 : next.s) : T.dur;
  });
  return caps;
}
export const captionList = () => caps;

export function drawCaption(t) {
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  ctx.save(); ctx.font = `800 ${CAP.size}px Inter`; ctx.letterSpacing = '-0.5px'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  const sp = CAP.size * 0.27;
  c.words.forEach((w) => (w.w = ctx.measureText(w.txt).width));
  const width = (ws) => ws.reduce((a, w) => a + w.w, 0) + sp * (ws.length - 1);
  let lines = [c.words];
  if (width(c.words) > CAP.maxW && c.words.length > 1) {
    let best = null;
    for (let i = 1; i < c.words.length; i++) { const a = c.words.slice(0, i), b = c.words.slice(i), m = Math.max(width(a), width(b)); if (!best || m < best.m) best = { m, l: [a, b] }; }
    lines = best.l;
  }
  const pop = eob(seg(t, c.s, c.s + 0.16)), a = eo(seg(t, c.s - 0.02, c.s + 0.08));
  const fit = Math.min(1, CAP.maxW / Math.max(...lines.map(width))) * (0.88 + 0.12 * pop);
  ctx.translate(540, CAP.y); ctx.scale(fit, fit); ctx.globalAlpha = a;
  const y0 = -(lines.length - 1) * CAP.lh / 2;
  for (const pass of [0, 1]) lines.forEach((ln, li) => {
    let x = -width(ln) / 2; const y = y0 + li * CAP.lh;
    for (const w of ln) {
      if (pass === 0) { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5; ctx.strokeStyle = 'rgba(10,10,14,0.92)'; ctx.lineWidth = 11; ctx.strokeText(w.txt, x, y); }
      else { ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.fillStyle = w.hi ? CAP.yellow : '#FFFFFF'; ctx.fillText(w.txt, x, y); }
      x += w.w + sp;
    }
  });
  ctx.restore();
}
