# Story 3D: character story shorts, 9:16 (E-series)

Stylized clay-look people in small 3D worlds who **act out** how a piece of tech works: they hold and use real
objects, react with their faces, and the camera flies inside things to show the hidden part. Built from what makes
the reference shorts hold attention (studied frame by frame at 30 fps): an opening that's already mid-action, a camera
that never stops, hands on objects, inside views, small white captions, a twist at the end.
Example: `topics/story/E01` = **How an AirTag finds a lost bag** (37 s, 20 shots). Style sheet: `style-sheet.png`.

## 1. The rules
1. **Open mid-action. No title card, no question card.** The first frame is already the story ("Her suitcase got lost…" while the bag drops onto the belt).
2. **A person does it on screen.** Every mechanism is acted out by a character with an object (a phone in a pocket, a key, a cart). Explain with things, not diagrams.
3. **The camera always moves; new view every 1-3 s.** Push in, orbit, track, rise. Change shot with a **whip-pan** (`whip: [±0.14, 0]` sideways, `[0, -0.16]` up), a **hard cut** (`cut: true`) for a punch line, or a glide (default).
4. **Fly inside for the hidden part.** Cutaways (the bag with its front removed, glowing cut edge) or x-ray bodies (`human.setBodyMaterial(P.xray())`).
5. **Captions: 1-3 words, white**, ExtraBold with a dark outline, centred at y 1450, the phrase pops in on its first word. `*word` = yellow, rarely.
6. **Graphics only when needed:** a red `warn()` plate, a small `tag()` pill, a yellow `arrow()`, a number placed in the world (`P.worldText`). No progress bar, no handle, no chapter titles.
7. **End on a twist** (the stranger who helped never knew). No "follow for part 2".

## 2. Format
- 1080x1920, 30 fps, 30-45 s, narration `am_michael` x1.05, 90-120 words, written like a story told to a friend.
- ~2 s per shot; a line can hold 2-3 shots (`at('word', line)` starts a shot on a spoken word).
- Music `bed`; cues: `whoosh` on every whip (automatic), `thud` for a landing or a failure, `pop` for a lock/click.

## 3. Engine map (`engine-story/src/core`)
| file | gives you |
|---|---|
| `mh.js` (**the cast, v3**) | Real people from MakeHuman's CC0 base human (`cast/*.json/.bin`, built by `tools/mh_build.py`): 163-bone skeleton, skin weights, 28 real expression shapes, MakeHuman eyes, sculpted hair + combed strand ribbons (own SkinnedMesh, no morphs), strand brows, procedural skin detail (pores, mottling, roughness), clothes cut from the body with separate trouser/shoe vertices. `export const CAST = { maya: 'cast/maya' }` in shots.js, then `new Person(CAST_DATA.maya, { skin, shirt, pants, shoes, hair, hairStyle, sleeves, cap })`. `.pose(q)` · `.walk()` · `.sit()` · `.withFace(q, 'happy')` · `.life(t)` (breath, blinks) · **`.reach(s, point, { n, f })`** (arm IK: palm onto a point, palm facing n, fingers along f) · `.holdInPalm(obj, s)` · `.palmWorld(s)` · `.headWorld()` · **`.putInPocket(obj, h, out)`** (phone sits in a painted back pocket, top `out` m showing). L = the person's left (+x). Faces: neutral, calm, surprise, shock, fear, worry, sad, happy, laugh, puzzled, focus, angry, whistle, relief. Hands: relaxed, flat, open, fist, point, grip, phone, pinch, cup. |
| `places.js` (D-series) | More places + props: `office` (desk, chair, laptop with a drawable screen), `atmStreet` (bank wall + ATM), `cafe` (counter + card terminal), `dataVoid` (dark glowing-grid world for the "inside the computer" shots). Props: `laptop`, `atm`, `terminal`, `card`, `cash`, `blender`, `shaker`, `slab` (a text block in 3D, `.set(text)`), `bigKey`, `bigLock`, `booth` (a little house with a sign), `link`. Acting: `typeOn(person, laptop, t)`, `holdUp(person, phone, 'R')`. One person can appear in two sets: add `person.group` to the active set's scene in that set's `reset` (check `world.shot.set`). |
| `human.js` (v1, retired) | the old hand-sculpted cartoon person; kept only for reference. `new Human({ skin, shirt, pants, shoes, hair, hairStyle: 'short'\|'long'\|'bob'\|'pony'\|'cap', cap, sleeves: 'long', iris })`. `.pose({ spine, head, shL/shR [fwd, twist, out], elL/elR, wrL/wrR [x,y,z], gripL/gripR 0-1, thumbL/thumbR, hipL/hipR, knL/knR, lid, look, brow, asym, frown, mouth, smile, pucker })` (degrees). `.walk(phase, amt, overrides)`, `.sit(overrides)`, `.withFace(q, 'surprise'\|'shock'\|'puzzled'\|'worry'\|'happy'\|'focus'\|'whistle'\|'calm', k)`, `.palmWorld('L'\|'R')` (attach props), `.setBodyMaterial(m)` (x-ray) |
| `props.js` | `suitcase, airtag, phone (draw(fn) paints the screen), drawMap, envelope (lock.set(k)), padlock, key, cleaningCart (handle), sofa, serverTower, worldText, pulseRing (set(k)), xray(color), rbox, mat, glow` |
| `sets.js` | `airport(E)` (night baggage hall, moving carousel `setBelt(t)`, `along(u)` = point on the belt), `livingRoom(E)` (sofa, lamp, night window), `sky(E)` (sky-blue, clouds), `baseScene` |
| `engine.js` | film look: ACES, soft shadows, depth of field (`focus`, `aperture`), bloom, vignette, grain, saturation, **whip blur** |
| `story.js` | `story(E, cam, sets)` → `add, cut, at, W, cue, tag, arrow, warn, scr, done, world`. A shot: `{ id, at, set, cam(lt, d) → { p, l, fov }, focus, aperture, look, whip, cut, update(lt, d, t), overlay(lt, d, t), note }` |
| `captions.js` | the white phrase captions above |

Everything is a pure function of time: `sets[k].reset(t)` places the world, the shot's `update` changes it, the camera is
computed after reset (so it can follow a hand or a head) and before update (so props can face the camera).

## 4. QA pitfalls we hit
- Put hands on things with `reach()` (IK), not by guessing shoulder/elbow angles; re-apply it after any `pose()` call in a shot's update.
- Long hair falls behind the shoulders; hair above the ears is pinned to the head bone (no skin poking through when the head turns).
- The helper teeth are hidden (they read as white blocks); an open mouth shows a dark interior.
- A shot shorter than the 0.55 s glide never reaches its own camera: give short reveal shots `cut: true`.
- Phones: `lookAt(head)` makes the screen face the person; film it **over the shoulder** (camera between head and phone).
- Camera inside glass or a wall turns the frame milky: cut things open (cutaway) instead of filming through glass.
- Hidden characters: `reset()` must turn everything back on (a shot that hides someone leaks into later shots).
- White props on the white airport floor vanish: darken the shot (`look: { exposure: 0.8 }`) or frame against the wall.
- Bloom on this lit world: keep strength ≤ 0.25, threshold ≥ 0.9, or the frame goes hazy.

- A prop on a body never floats: `putInPocket` or `holdInPalm`, never a free offset from `root`.
- Shirt collars are cut by a round curve (`collarY`), never by bone boundaries (that made jagged spikes).
- Cloth sheen must stay low (≤0.35, grey): a white sheen washes every garment to the same grey.
- A close-up of a seated person: camera at or below eye level, head pitch ≤ 10°, or you film the top of the head.

## 5. Rendering
Shadows + depth of field are heavier than Blueprint 3D. On the self-hosted GPU runner it renders at full quality; on the
free CPU runner use `QS='&res=0.6&shadow=1024'` and expect ~1 h for a 40 s short.
Sandbox word timing without Whisper: `align.py` splits each line at audio pauses (the user's PC run uses Whisper).
