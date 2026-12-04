# Blueprint 3D: the Coding Culprit style (from Dec 2026)

Dark 3D studio explainers for software engineering. One glowing world per video, a camera that never stops moving,
a live HUD number that tells the story, and one accent colour per meaning. Built from the four DevOops-style references
(POS tap, Google Maps traffic, OSI model, git concepts) and the channel's own 90-day numbers. Example: `WHAT IS CACHING?`.

## 1. Why this style (what the data said)
- 90 days, 34 Shorts: viewers watch **~10-13 s of ~50 s (about 23%)**. People leave early, so the first seconds are the job.
- The "guess first" quiz week did not help (median 143 views vs 290 for the others). Topic + first frame mattered more.
- Best retention: Optimistic Locking (37%), CAP (70%, small sample), Passwords (33%): a concrete scene with stakes.

## 2. The look (rules)
- **Background** `#07090E`, fog to the same colour, a faint grid floor. Objects are glossy dark slabs `#141923`
  with a thin glowing outline. Nothing flat-white, no textures, no gradients on objects.
- **One accent = one meaning, on every video:** mint `#5EF2B0` = the request / success / HIT / spoken keyword ·
  coral `#FF5C6C` = problem / slow / MISS / stale · amber `#FFB547` = data · violet `#9B7BFF` = the smart layer
  (cache, queue, index) · cyan `#4FD1E8` = network / wires.
- **One world per video.** Lay it out front-to-back (near thing at the bottom of the frame, far thing at the top) so a
  tall 9:16 frame is filled by depth, like the highway reference. The request is a glowing orb on a glowing track.
- **The camera never cuts.** Every shot moves (dolly, orbit, track), and shot changes glide 0.55 s from the old pose.
- **Glow is for meaning only:** bloom 0.6, threshold 0.72. If something turns into a white blob, lower its emissive.

## 3. On-screen layers (2D, always crisp)
| layer | where | what |
|---|---|---|
| progress + handle | y 60-92 | `01 / 04`, segmented mint bar, `@CodingCulprit` |
| chapter | y 128-206 | `[01] THE PROBLEM` + mono subtitle. 3-5 chapters per video |
| hook title | y 300 | only in the first shot: `CACHING` + `HOW IT ACTUALLY WORKS` |
| callouts | near the 3D thing | mono pill + leader line to the object (`callout`, `label`) |
| stamps | over the object | `MISS` / `HIT` / `STALE`: tilted outlined badge with a pop sound |
| readout | x 60, y 1180 | the live number: `RESPONSE TIME 8.00 ms`. It changes colour with the story |
| captions | y 1405 | sentence case, built word by word, one mint word (`*word` in caps) |
| dead zone | y 1560+ | empty (YouTube UI) |

## 4. Story shape (retention rules, from the research)
1. **Frame 1 already moves and shows the subject.** No black opening, no logo. The topic title is on screen by 0.3 s.
2. **Hook = a contradiction in under 4 s**, spoken in 10 words or fewer ("Your database is slow. So why does your app
   feel instant?"). Show the problem and the payoff in the same frame.
3. **A visual change every 1.5-3 s** (camera move, callout, stamp, number), never more than 3 s of nothing new.
4. **A live number** (latency, requests, ms) that the viewer watches change. It is the stakes made visible.
5. **Open a second question before closing the first** (chapters do this: "01/04" tells them there is more).
6. **The catch at ~70%**, then the fix, then a **last line that loops into the first** (no "next video" teaser).
7. Example numbers are labelled on screen ("example: 1,000,000 users"). Every real claim has a source in `script.json`.

## 5. Engine map (`src/`)
| file | gives you |
|---|---|
| `core/engine.js` | `makeEngine` → `E.render(scene, cam, { bloom, bloomThreshold, exposure, vignette })`: ACES, bloom, FXAA, vignette, grain. No shadows/DoF (too slow without a GPU) |
| `core/kit.js` | `world`, `slab`, `phone` (screen = canvas you draw on), `server`, `dbStack`, `glassBox`, `block`, `orb`, `path` (`.at(k)`, `.show(k0,k1)`, `.color(c)`), `canvasTex` |
| `core/hud.js` | `chrome`, `readout`, `callout`, `stamp`, `bigNum`, `terminal` |
| `core/captions.js` | word-by-word captions from `caps` |
| `main.js` | one world; per shot `cam(lt, d) → { p, l, fov }`, `update(lt, d, t)`, `overlay(lt, d, t)`; camera glide between shots |
| `shots.js` | the per-video file (world layout + shots + sound cues) |

## 6. Rendering
- Without a graphics card (this sandbox, GitHub Actions): `SOFTWARE_GL=1 QS='&res=0.75'` → about 2 s a frame,
  ~50 min for a 50 s Short at 30 fps. 2D layers are always full resolution.
- Check a handful of frames first (`capture.mjs frames review/f "1,3.6,12,26"`), not the full `check` (it renders
  200 frames).

## 7. QA pitfalls we hit building the first one
- A `do…while` placement loop with a fixed random seed hangs the page forever (no error, just a timeout).
- Bloom too high turns the cache cubes and orbs into white blobs, and the track glow hazes the whole frame blue.
- Camera too close to the phone in the hook: the phone fills half the frame and sits off the edge.
- Callouts anchored to the right of the far object clip off the right edge: anchor them on the side facing the centre.
