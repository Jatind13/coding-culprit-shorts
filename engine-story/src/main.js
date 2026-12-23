// Story 3D boot (from Blueprint 3D): no chrome; shot transitions: glide (default), cut: true, whip: [dx, dy].
// Boot: fonts → script + timing → 3D engine + world → captions → shots. draw(t) renders film time t (a pure function of t).
// One world for the whole video. A shot = { id, at, note, chapter, cam(lt, d), update(lt, d, t), overlay(lt, d, t) }.
// The camera never cuts: at each shot change it glides from where the last shot ended to the new shot's path (0.55 s).
import * as THREE from 'three';
import { W, H, setCtx, ctx, clamp, eio } from './core/lib.js';
import { T, loadTiming } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { makeEngine, camera, RES, AA } from './core/engine.js';
import { buildShots } from './shots.js';
import * as SHOTS from './shots.js';
import { loadCast } from './core/mh.js';

const cv = document.getElementById('cv'), GL = document.getElementById('gl');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });
const BLEND = 0.55;
const cam = camera(34);
const WHIP = 0.16;
const v = (a) => new THREE.Vector3(...a);

function pose(sh, lt, d) { const c = sh.cam(Math.max(0, Math.min(lt, d)), d); return { p: v(c.p), l: v(c.l), fov: c.fov || 34 }; }

function draw(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.letterSpacing = '0px'; ctx.shadowBlur = 0;
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  OP._world.shot = sh; OP._world.lt = lt; OP._world.d = d; OP._world.reset(t);
  let P = pose(sh, lt, d);
  if (i > 0 && lt < BLEND && !sh.cut && !sh.whip) {
    const pv = S[i - 1], pd = sh.at - pv.at, Q = pose(pv, pd, pd), k = eio(lt / BLEND);
    P = { p: Q.p.lerp(P.p, k), l: Q.l.lerp(P.l, k), fov: Q.fov + (P.fov - Q.fov) * k };
  }
  cam.position.copy(P.p); cam.fov = P.fov; cam.updateProjectionMatrix(); cam.lookAt(P.l);
  // whip-pan: blur peaks on the cut between the two shots
  let whip = null; const nx = S[i + 1];
  if (sh.whip && lt < WHIP) whip = sh.whip.map((v) => v * (1 - lt / WHIP));
  else if (nx && nx.whip && nx.at - t < WHIP) whip = nx.whip.map((v) => v * (1 - (nx.at - t) / WHIP));
  OP._world.whip = whip;
  sh.update && sh.update(lt, d, t);
  OP._world.render(cam, t);
  ctx.drawImage(GL, 0, 0, W, H);
  OP._world.screenCam = cam;
  ctx.save(); sh.overlay && sh.overlay(lt, d, t); ctx.restore();
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px'; ctx.shadowBlur = 0;
  const fade = Math.min(clamp(t / 0.12), clamp((T.dur - t) / 0.35));
  if (fade < 1) { ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - fade; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  drawCaption(t);
}

(async () => {
  try {
    await document.fonts.load('900 100px Inter'); await document.fonts.load('800 100px Inter'); await document.fonts.load('700 30px Mono'); await document.fonts.load('800 60px Inter');
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    await loadTiming();
    buildCaptions(script);
    if (SHOTS.CAST) await loadCast(SHOTS.CAST);
    GL.width = Math.round(1080 * RES); GL.height = Math.round(1920 * RES);
    const E = makeEngine(GL, { w: GL.width, h: GL.height, samples: AA });
    const { shots, cues, world, chapters } = buildShots(E, cam);
    shots.sort((a, b) => a.at - b.at);
    try { const g = E.renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); OP.gpu = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); } catch { OP.gpu = 'unknown'; }
    OP._shots = shots; OP._world = world; OP._chapters = chapters; OP.script = script;
    OP.duration = () => T.dur;
    OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => shots.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < shots.length - 1 ? shots[i + 1].at : T.dur).toFixed(3), note: s.note || '' }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.ready = true;
    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else {
        const audio = new Audio('data/mix.wav'); let t0 = null; const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = (now) => { const t = t0 == null ? 0 : (now - t0) / 1000; draw(t); if (t0 != null && t > T.dur) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      }
    }
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
