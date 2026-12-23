// Blueprint 3D: canvas, palette, math. Every 2D overlay draws on the shared `ctx` (set once by main.js).
export const W = 1080, H = 1920;
export let ctx = null;
export function setCtx(c) { ctx = c; }

// The palette. One accent = one meaning, everywhere in the channel:
//   mint  = the request / success / HIT / the spoken keyword     coral = problem / slow / MISS / stale
//   amber = data (the thing being fetched)                        violet = the cache / the "smart" layer
//   cyan  = network / wires                                       ink, slab, line = the world
export const C = {
  bg: '#07090E', ink: '#0B0E15', slab: '#141923', slab2: '#1B2130', line: '#2A3245',
  white: '#F4F7FB', dim: '#8A93A6', faint: '#4A5366',
  mint: '#5EF2B0', coral: '#FF5C6C', amber: '#FFB547', violet: '#9B7BFF', cyan: '#4FD1E8',
};
export const ACCENT = { mint: C.mint, coral: C.coral, amber: C.amber, violet: C.violet, cyan: C.cyan, white: C.white, dim: C.dim };

// ---------- math ----------
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / ((b - a) || 1e-6));
export const eo = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const eio = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const eob = (t) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const TAU = Math.PI * 2;
export function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
