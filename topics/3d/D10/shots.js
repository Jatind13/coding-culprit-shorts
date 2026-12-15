// D10 · PASSKEYS: A LOGIN WITH NOTHING TO STEAL. World: your phone (front) with the private key (mint) kept
// inside it, the real website (cyan server, back) holding only the public key, and a fake site (coral, right).
import * as THREE from 'three';
import { ctx, C, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import * as K from './core/kit.js';
import { readout, stamp } from './core/hud.js';
import { story, V3 } from './core/story.js';

export function buildShots(E, cam) {
  const { add, cue, cut, W, label, hook, base, done } = story(E, cam);
  const scene = K.world(E, { fog: [9, 24] }).scene;
  const PH = V3(-0.2, 0.75, 1.5), SITE = V3(-0.2, 0, -1.9), FAKE = V3(1.0, 0, -0.6);
  const phone = K.phone({ h: 1.0 }); phone.group.position.copy(PH); phone.group.rotation.set(-0.12, 0.25, 0); scene.add(phone.group, base(0.9, 0.6, PH, 'mint'));
  const site = K.server({ units: 7, w: 0.85, d: 0.7, uh: 0.22, accent: 'cyan' }); site.group.position.copy(SITE); scene.add(site.group, base(1.2, 1.0, SITE));
  const fake = K.server({ units: 5, w: 0.6, d: 0.55, uh: 0.2, accent: 'coral' }); fake.group.position.copy(FAKE); scene.add(fake.group, base(0.9, 0.8, FAKE, 'coral'));
  const key = (col) => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#10151F', emissive: C[col], emissiveIntensity: 0.9, roughness: 0.4 }); const r = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 10, 28), m); r.position.x = -0.1; g.add(r); const s = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.03), m); s.position.x = 0.04; g.add(s); [0.08, 0.12].forEach((x) => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.03), m); t.position.set(x, -0.035, 0); g.add(t); }); g.userData.m = m; g.scale.setScalar(1.8); scene.add(g); return g; };
  const PRIV = key('mint'), PUB = key('cyan');
  const vault = K.glassBox({ s: 0.3, accent: 'mint' }); vault.group.position.copy(PH).add(V3(0.55, 0.0, 0.05)); scene.add(vault.group);
  const P = K.path([[PH.x + 0.3, 1.2, PH.z - 0.1], [-0.1, 1.6, 0.0], [SITE.x, 1.6, SITE.z + 0.3]], { color: 'cyan', k: 0.05, r: 0.005 }); scene.add(P.group);
  const PF = K.path([[PH.x + 0.3, 1.2, PH.z - 0.1], [0.6, 1.4, 0.6], [FAKE.x, 1.2, FAKE.z + 0.2]], { color: 'coral', k: 0.0, r: 0.005 }); PF.base.visible = false; scene.add(PF.group);
  const CH = K.orb({ color: 'amber', r: 0.05 }); scene.add(CH);
  const drawPhone = (mode) => { const c = phone.screen.ctx, w = phone.screen.w, h = phone.screen.h; c.fillStyle = '#0D1117'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = C.white; c.font = '800 40px Inter'; c.fillText(mode === 'fake' ? 'No passkey for' : 'Sign in to', w / 2, 220); c.fillStyle = mode === 'fake' ? C.coral : C.cyan; c.font = '800 36px Inter'; c.fillText(mode === 'fake' ? 'examp1e.com' : 'example.com', w / 2, 280);
    if (mode !== 'fake') { c.strokeStyle = mode === 'ok' ? C.mint : '#7A8496'; c.lineWidth = 8; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w / 2, 560, 30 + i * 22, Math.PI * 1.1, Math.PI * 1.9 + i * 0.05); c.stroke(); } c.fillStyle = mode === 'ok' ? C.mint : '#B7C2CF'; c.font = '700 30px Inter'; c.fillText(mode === 'ok' ? 'Signed in' : 'Touch to sign in', w / 2, 760); }
    phone.screen.update(); };
  const world = {
    scene,
    reset(t) { CH.visible = false; P.show(0, 1); PF.show(0, 0); PRIV.position.copy(vault.group.position); PRIV.rotation.set(0, t, 0); PUB.position.copy(SITE).add(V3(0, 2.0, 0.2)); PUB.rotation.set(0, t, 0); PUB.userData.m.emissive.set(C.cyan); drawPhone('touch'); },
    render(c, t) { E.render(scene, c, { bloom: 0.6, bloomThreshold: 0.72, t }); },
  };
  const WIDE = (lt, d, dx = 0) => { const k = eio(lt / d); return { p: [lerp(0.5 + dx, 0.8 + dx, k), lerp(3.0, 3.3, k), lerp(5.0, 4.6, k)], l: [0.1, 0.8, lerp(0.0, -0.4, k)], fov: 48 }; };
  const chal = (u, back) => { if (u <= 0 || u >= 1) { CH.visible = false; return; } CH.visible = true; K.setOrbColor(CH, back ? 'mint' : 'amber'); CH.position.copy(P.at(back ? eio(u) : 1 - eio(u))); };

  add({ id: 'S01', at: cut(0), note: 'hook: phone asking for a fingerprint, no password field; title', chapter: null,
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(-0.1, 0.4, k), lerp(1.0, 2.4, k), lerp(3.2, 4.6, k)], l: [lerp(-0.2, 0.0, k), lerp(0.8, 0.8, k), lerp(1.5, 0.4, k)], fov: lerp(42, 46, k) }; },
    update(lt) { drawPhone(lt > 2.2 ? 'ok' : 'touch'); },
    overlay(lt, d) { hook(lt, d, 'NO PASSWORD TO STEAL', 'HOW PASSKEYS WORK', 'mint', 96); } });

  add({ id: 'S02', at: cut(1), note: 'creating a passkey: two keys appear above the phone', chapter: { n: 1, title: 'Two keys', sub: 'one never leaves' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.0, 0.8, k), lerp(1.8, 1.7, k), lerp(3.6, 3.3, k)], l: [0.0, 1.25, PH.z], fov: 46 }; },
    update(lt) { const tT = W('two', 1), k = eob(seg(lt, tT - 0.2, tT + 0.4)); PRIV.position.copy(PH).add(V3(-0.2, 0.8, 0)); PUB.position.copy(PH).add(V3(0.35, 0.8, 0)); PRIV.scale.setScalar(k + 0.001); PUB.scale.setScalar(k + 0.001); },
    overlay(lt) { const tT = W('two', 1); label('private', PH.clone().add(V3(-0.2, 0.9, 0)), -140, -100, seg(lt, tT + 0.3, tT + 0.6), 'mint'); label('public', PH.clone().add(V3(0.35, 0.9, 0)), 140, -100, seg(lt, tT + 0.4, tT + 0.7), 'cyan'); } });

  add({ id: 'S03', at: cut(2), note: 'the private key drops into a vault in the phone; the public key flies to the website', chapter: { n: 1, title: 'Two keys', sub: 'one never leaves' },
    cam: (lt, d) => WIDE(lt, d),
    update(lt) { const tP = W('public', 2), u = seg(lt, 0.3, 1.2); PRIV.position.copy(PH).add(V3(-0.15, 0.75, 0)).lerp(vault.group.position, eio(u)); const v = seg(lt, tP - 0.4, tP + 1.0); PUB.position.copy(v > 0 ? P.at(eio(v)) : PH.clone().add(V3(0.3, 0.75, 0))); if (v >= 1) PUB.position.copy(SITE).add(V3(0, 2.0, 0.2)); },
    overlay(lt) { const tN = W('never', 2); label('never leaves your phone', vault.group.position.clone().add(V3(0, 0.2, 0)), 160, -120, seg(lt, tN - 0.1, tN + 0.3), 'mint'); } });

  add({ id: 'S04', at: cut(3), note: 'log in: an amber challenge comes down; after the fingerprint, the phone signs it', chapter: { n: 2, title: 'Logging in', sub: 'sign a challenge' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => WIDE(lt, d, -0.3),
    update(lt) { const tF = W('fingerprint', 3); chal(seg(lt, 0.2, 1.6), false); drawPhone(lt > tF + 0.4 ? 'ok' : 'touch'); if (lt > 1.6 && lt < tF + 0.4) { CH.visible = true; K.setOrbColor(CH, 'amber'); CH.position.copy(PH).add(V3(0.1, 0.65, 0)); } },
    overlay(lt) { const tC = W('challenge', 3), tS = W('signs', 3); label('random challenge', P.at(0.6), 160, -140, seg(lt, tC - 0.2, tC + 0.2), 'amber'); label('signed with the private key', PH.clone().add(V3(0.1, 0.7, 0)), 160, -60, seg(lt, tS - 0.1, tS + 0.3), 'mint'); } });

  add({ id: 'S05', at: cut(4), note: 'the signed answer goes up; the site checks it with the public key → match', chapter: { n: 2, title: 'Logging in', sub: 'sign a challenge' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.8, 2.0, k), lerp(2.6, 2.8, k), lerp(2.4, 2.0, k)], l: [SITE.x, 1.5, SITE.z], fov: 48 }; },
    update(lt) { chal(seg(lt, 0.0, 1.2), true); drawPhone('ok'); },
    overlay(lt) { const tM = W('matches', 4); stamp('MATCH → IN', 540, 520, { color: 'mint', k: seg(lt, tM - 0.1, tM + 0.3), size: 62 }); } });

  add({ id: 'S06', at: cut(5), note: 'the twist: a look-alike fake site asks; the phone has no passkey for it, nothing is sent', chapter: { n: 3, title: 'The twist', sub: 'nothing to steal' }, chapterK: (lt) => seg(lt, 0, 0.4),
    cam: (lt, d) => WIDE(lt, d, 0.5),
    update(lt) { drawPhone('fake'); PF.show(0, seg(lt, 0.3, 1.0)); },
    overlay(lt) { const tF = W('fake', 5), tN = W('nothing', 5); label('examp1e.com (fake)', FAKE.clone().add(V3(0, 1.5, 0)), 120, -120, seg(lt, tF - 0.2, tF + 0.2), 'coral'); stamp('GETS NOTHING', 540, 520, { color: 'coral', k: seg(lt, tN - 0.1, tN + 0.3), size: 62 }); } });

  add({ id: 'S07', at: cut(6), note: 'a hacked server leaks only public keys: the cyan key goes grey, useless', chapter: { n: 3, title: 'The twist', sub: 'nothing to steal' },
    cam: (lt, d) => { const k = eio(lt / d); return { p: [lerp(1.8, 1.4, k), lerp(2.6, 2.4, k), lerp(2.4, 3.0, k)], l: [lerp(SITE.x, 0, k), lerp(1.6, 1.1, k), lerp(SITE.z, -0.4, k)], fov: 48 }; },
    update(lt) { const tU = W('useless', 6); PUB.userData.m.emissive.set(lt > tU ? '#3A4458' : C.cyan); drawPhone('ok'); },
    overlay(lt) { const tL = W('leaks', 6), tU = W('useless', 6); label('leaked: public key', SITE.clone().add(V3(0, 2.0, 0.2)), 160, -100, seg(lt, tL - 0.1, tL + 0.3), 'coral'); stamp('USELESS', 540, 520, { color: 'white', k: seg(lt, tU - 0.1, tU + 0.3), size: 64 }); } });

  cue(cut(1) + W('two', 1), 'pop', { db: -6 }); cue(cut(3) + W('fingerprint', 3) + 0.4, 'sparkle', { db: -8 }); cue(cut(4) + W('matches', 4), 'pop', { db: -4 }); cue(cut(5) + W('nothing', 5), 'thud', { db: -6 });
  return { ...done(3), world };
}
