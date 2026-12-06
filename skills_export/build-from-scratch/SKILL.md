---
name: build-from-scratch
description: >
  "ابنيها من الصفر" (Build it from scratch): vertical 1080x1920 hyper-real 3D diorama shorts in Egyptian Arabic.
  Each video starts from a primitive version of an everyday Egyptian place (shop, farm, school, hospital...)
  and upgrades it through 6 problem -> fix rounds into the modern version. Use it to install the engine,
  suggest 10 new ideas, write the script, turn the user's own voice note into the finished MP4, score it,
  and give the title, caption and hashtags.
---

# ابنيها من الصفر — skill for an AI agent with a shell

Everything below is written for you, the agent. **The user is Egyptian, not technical.**
- Talk to the user ONLY in short, simple Egyptian Arabic (عامية مصرية). Short lines, no jargon, no code talk.
- **Never ask the user to run a command, open a terminal, or install anything.** You do all of it.
- One video per conversation is ideal. If the chat gets long, tell them: "الشات طوّل، افتح شات جديد وابعتلي الملف تاني وكمّل."

All paths below are relative to this skill folder (`build-from-scratch/`). The engine lives in `engine/`
and **every engine command is run from inside `engine/`** (relative paths in the code depend on it).

Folder map:
| path | what |
|---|---|
| `engine/` | the renderer + pipeline (mirror of the original repo layout): `run.mjs`, `renderer/`, `pipeline/`, `plans/`, `tools/`, `assets/` (fetch scripts, stickers, catalogs, licences), `memory/` |
| `examples/<name>/` | the 8 produced videos of this series: `plan.mjs`, `script.txt`, `sheet_final.jpg` (frame sheet of the final video) |
| `docs/` | `STYLE_GUIDE.md`, `STYLE_ZD.md`, `GROUNDS.md`, `HANDOFF.md`, `CHARACTERS.md`, `visual_lessons.md`, `lessons.json`, `scores.jsonl` (copies for reading) |
| `scripts/install.sh`, `scripts/check.sh` | install everything / health check |
| `archive/CONVERSATION.md` | history of how this series was made (format decisions, scores, used topics) |

---

## 1. INSTALL (first message with the zip, or "ثبّت المهارة")

1. Unzip the archive somewhere writable (e.g. `~/build-from-scratch`), then `cd build-from-scratch`.
2. Run `bash scripts/install.sh` (takes ~5-15 min; run it in the background if your tool times out, and poll the log).
   It does: `npm install` (three, express, fonts, ...), `pip install faster-whisper numpy pillow`,
   Playwright + headless Chromium check (installs Chromium if missing), ffmpeg check,
   then the asset fetches (not stored in the zip):
   - `bash assets/fetch_library.sh` – Quaternius CC0 packs (animals, modular men/women, nature, crops, village props) + Renderpeople scan, ~120 MB
   - `python3 assets/fetch_polyhaven.py` – Poly Haven CC0 ground textures (**required by `env.ground`**) + props, ~1.4 GB
   - `bash assets/fetch_sfx.sh` – Mixkit sound beds and calls (wind, birds, street, cow, chicken, motor, hit...), ~150 MB
   - `bash assets/fetch_ual.sh` – optional Quaternius Universal Animation Library (needs itch.io via Playwright; may fail, that is OK)
3. Verify: `bash scripts/check.sh` must print no `MISSING`. Then from `engine/`: `node tools/grounds_test.mjs` ->
   `engine/runs/grounds_test/sheet.jpg` (5 ground presets). Look at that sheet once: you should see a street, a dirt road
   with a canal, a tiled courtyard, a concrete lot and a farm island under a blue sky.
4. If something fails, fix it yourself (missing apt package, proxy, pip flag). Only tell the user if it is truly blocked, in one simple Arabic line.
5. Then send the user **exactly**:

   تم تثبيت المهارة ✅ تحب نعمل فيديو عن فكرة جاهزة عندك، ولا أقترح عليك ١٠ أفكار؟

---

## 2. IDEAS (when the user wants suggestions)

Give **10 new topics** in this exact shape (Egyptian everyday places: shops, farms, workshops, public buildings):

```
**1. محل الكشري** (city)
عربية كشري على الرصيف ← الأكل بيبرد ← قِدرة على نار ← الدخان في وش الزبون ← شفّاط ← ... → محل كشري حديث
```
- Line 1: `**N. Topic** (ground)` where ground is one of `city`, `village_road`, `courtyard`, `concrete_lot`, `farm`.
- Line 2: one chain `primitive version ← problem ← fix ← problem ← fix … → modern version` with **6 problem/fix rounds**
  (that is what makes the video ≥ 60 s).
- Mix grounds across the 10 so the videos are not all farmland.
- **Never repeat** a topic from the "used topics" list below, nor any topic already suggested in the current chat. Keep adding to that list as you go.
- End with: **اختار رقم، وأكتبلك السكريبت.**

### Used topics (never suggest again)
Produced as videos (★): ★ poultry house (عنبر فراخ / تبريد), ★ cattle barn (حظيرة مواشي), ★ village school (مدرسة القرية),
★ electric-scooter park (جراج سكوترات كهربا), ★ village hospital (مستشفى القرية), ★ foul/falafel shop (محل فول وطعمية),
★ cane juice shop (محل عصير قصب), ★ ostrich farm (مزرعة نعام).
Suggested earlier (also blocked): water tank, toilet, fridge, bakery, home electricity, well, greenhouse, grain silo, AC,
incubator, fish farm, cold store, dairy, apiary, flour mill, brick factory, EV charging, small dam, layer house, mud house,
rabbit house, vegetable market, carpentry, irrigation pump station, pigeon tower, vet clinic, alley bakery, bus stop,
footbridge, mosque, football pitch, butcher, car wash, ice factory, pharmacy, fish market, fire station, rural train station,
multi-storey garage, supermarket, nursery, medical lab, fishing harbour, small hotel, parcel centre, ahwa (coffee house),
mechanic workshop, swimming pool, pickle factory, village water plant, public library, laundry, barber, date packing, koshary,
kunafa shop, mushroom farm, plant nursery, flower shop, gym, blacksmith, ice-cream factory, phone repair.
(Note: the example above uses koshary only to show the format; koshary itself is already used.)

---

## 3. SCRIPT (when the user picks a number or gives their own idea)

Say the ground first, one line: e.g. `الأرضية: شارع مدينة (city)`.

Formula (exact):
1. Line 1: `عايز تعمل/تبني X؟ هات <primitive>، و<do it>.`
2. Then alternate: `بس <problem>…` / `فـ<fix>…` — 6 rounds.
3. Put 1–2 lines `ده بسبب إن <true science reason>.` right after the problem they explain.
4. Ending: `وده/ودي X الحديث… اللي كان <primitive>.`
5. Last line: `تابعنا، عشان نبني حاجة جديدة كل مرة.`

Rules: **~170–190 words** (the user reads fast, ~3 words/s, so this gives ≥ 60 s). One spoken sentence per line.
Every fact must be true (check numbers: sizes, temperatures, times). Every problem must be something a camera can show,
every fix something you can build in 3D. General Egyptian Arabic, everyday words.
Reference: `examples/cane_juice_shop/script.txt` (19 lines, 66 s) and `examples/ostrich_farm/script.txt`.

Present it like this:
1. The script in ONE code block (ready to read aloud).
2. A bullet list titled **اللي هيظهر في الفيديو**: one bullet per line, ✗ on problem beats, ✓ on fix beats, describing the picture.
3. Last line: **ابعتلي التسجيل، وأنا أبدأ.**

---

## 4. BUILD (the user sends their voice note, usually WhatsApp .ogg)

Pick a short ascii `<name>` (e.g. `koshary_cart`). From `engine/`:
1. Save the final script to `runs/<name>/script.txt`, **one spoken sentence per line, exactly as recorded** (if the user changed words while reading, follow the audio).
2. Copy the voice to `runs/<name>/voice.ogg` (any ffmpeg-readable format works).
3. Read `memory/visual_lessons.md` (at least the last 60 lines), `memory/lessons.json`, the last 10 lines of `memory/scores.jsonl`. Do not repeat any logged mistake.
4. Write `plans/<name>.mjs` by copying the closest example plan (`plans/*.mjs` of this series):
   city shop → `cane_juice_shop` / `falafel_shop`; street/parking → `scooter_park`; courtyard public building → `village_hospital`;
   rural yard / animals → `ostrich_farm`; farm building → `poultry_cooling` / `cattle_barn`; classroom → `village_school`.
   Keep the skeleton: header comment (lines + what each beat shows), `W(line, word)` timing helpers, `T` word times,
   objects, `beats[]` (one per line, `split` long lines into 2 beats), short-beat merge (MIN 1.5 s), `plan` object with
   `captions: buildCaptions(...,2)`, `env` (ground, pad, sun, `sfxBeds`, `sfxCalls`, `expK`), `style` (`camEase:.6`, `captionY:.78`, `handheld:1`).
   New props: see section 7.
5. Preview + full render, **one command** (real flags of `run.mjs`):
   ```bash
   node run.mjs --plan plans/<name>.mjs --audio runs/<name>/voice.ogg --script runs/<name>/script.txt --lang ar --out runs/<name> --preview-only
   ```
   It transcribes (faster-whisper), aligns the exact script words to the audio (`pipeline/align.py` -> `runs/<name>/transcript.json`),
   runs your plan (`node plans/<name>.mjs transcript.json plan.json`) and renders a low-res preview with `runs/<name>/sheet_preview.jpg`.
   Look at the preview sheet ONCE. Check: key object big and centred, nothing in the foreground blocking it, no washed-out
   frame, nothing overlapping, hands on what they hold. Fix the plan.
   (Single frames: `node tools/shot_stills.mjs runs/<name>/plan.json "3.2,10.5" runs/<name>/still` ; hand/foot contact numbers:
   `node tools/probe_palms.mjs runs/<name>/plan.json "t1,t2"` for persons with `link:`.)
   After editing the plan just run the same command again: the plan is re-run every time, the transcript is cached (`transcript.json`).
6. Full render: the same command **without** `--preview-only` (other flags: `--no-sfx`, `--fps 30`, `--workers N`, `--gpu`).
   It renders 630x1120 with realism post, upscales to 1080x1920 30 fps, mixes SFX (`pipeline/sfx.py`), writes
   `runs/<name>/final.mp4`, `runs/<name>/sheet_final.jpg` (one tile per beat) and runs `pipeline/critic.py` (-> `report.json`, `memory/history.jsonl`).
   CPU time: ~12–20 min per minute of video. Run it in the background, check with one long wait (`tail` the log, `status.json`).
7. Look at `sheet_final.jpg` once. Score the video **honestly /100**: motion 20, camera 20, graphics 20, lighting 15, realism 15, captions 8, audio 10
   (the series so far: 84, 80, 76, 78, 77, 76, 78, 74 – do not inflate).
8. Append one JSON line to `memory/scores.jsonl`: `{"run","n","score","breakdown","mistakes","fixes"}` (n = previous n + 1),
   and a `## <date> <name>` block to `memory/visual_lessons.md` (Mistake / Fix / Works / Source).
9. Deliver `runs/<name>/final.mp4` to the user (attach / upload with whatever file tool you have) with the message in section 5.

Improvement rule: every new video must improve motion, graphics and realism vs the last one; name the improvements in the plan header comment.

---

## 5. DELIVERY message (template, Egyptian Arabic)

```
الفيديو جاهز 🎬 (المدة: 66 ثانية)
النمرة: 78/100

الحاجات الحلوة:
• ...
• ...

اللي نقّص النمرة:
• ...
• ...
```
Then three separate code blocks:

Title — pattern `إزاي تبني X من الصفر؟ <2 emoji>`:
```
إزاي تبني محل عصير قصب من الصفر؟ 🥤🔥
```
Caption — pattern:
```
بدأنا بعود قصب في الإيد… وخلصنا بمحل عصير حديث 🥤
تابعنا عشان نبني حاجة جديدة كل مرة 👇
```
Hashtags (8–12, Arabic + a few English):
```
#ابنيها_من_الصفر #عصير_قصب #مصر #معلومات #تعلم_على_تيك_توك #ريلز #shorts #3d
```

---

## 6. STYLE LOCK + visual rules (never break without the user asking)

Full detail: `docs/STYLE_GUIDE.md` (section 2 + 2b), `docs/GROUNDS.md`, `docs/visual_lessons.md`.
- **No words on screen** except the spoken captions: no signs, labels, numbers, counters, logos, button text. Only wordless 3D emoji stickers.
- **Captions:** 2 Arabic words at a time, white bold, at 78 % height (`captionY:.78`), never mixing two spoken lines, exact script words.
- **✓ / ✗ stickers** on every fix / problem beat (`type:'sticker'`, names in `engine/assets/stickers/catalog.json`: `check`, `cross`,
  `point_down`, `arrow_*`, `circle_ring`, `fire`, `water_drop`, `bone`, `face_sick`, `hourglass`, `sparkles`, `thumbs_up`...).
  Pop-in with overshoot, gentle bob, `pulse:true` for warnings. Never a sticker containing letters or digits.
- **Camera:** continuous, always moving, no hard cuts (`camEase .6`, `punch:false`), zoom in/out alternate; handheld 1.
  Last real beat: camera rises over the whole modern place (`camera.fly`). CTA beat: a person waves / thumbs-up.
- **Hyper-real look:** 3D sky (default `sky3d`), sun behind the camera, natural colours, real models at **real sizes**
  (man 1.70–1.78 m, woman 1.60–1.66 m, doors 2.1 m, car 4.4 m...). Real textures (Poly Haven) via ground presets.
- **Ground preset per story** (`env.ground`): `city` (Egyptian street), `village_road` (dirt road + canal), `courtyard`
  (schools/hospitals/markets), `concrete_lot` (factories/workshops/parking), `farm` (default island). Hero area kept clear with `env.pad`.
- **Key object big and centred** (≥ 1/3 of the frame in close-ups). **No foreground clutter**: check every shot for props, pillars,
  people, glass, mullions between the camera and the subject; remove props after their beat.
- **No washed-out shots:** interior shots use `env.expK` (≈ .45 indoors) and hide shop glass; pale buildings shot against a darker side.
  Night beats: `env.nightK` ≈ .7, lamps as key light (pure 1.0 goes too blue).
- **Every spoken claim gets a visual** (the thing said is shown, wordless). **No dead beats**: each beat has new action. No beat < 1.5 s.
- **Contact:** hands/feet must touch what they hold/press/stand on: tolerance 0.2–0.4 m max (use `reach` IK + `probe_palms`).
- **No overlap**: animals/objects never pass through each other or walls.
- **Sound:** voice on top. Beds `gain ≈ .02–.03`, calls `≈ .04–.05`, transition = soft low "whoom" (never the hissy whoosh). SFX mix weight .5. Never louder.
  Loudness -14 LUFS (done by the pipeline). Use real recorded SFX from the fetched library (`env.sfxBeds`, `env.sfxCalls`; `cat` = folder in `assets/sfx/`, `idx` = file index).
- No dust puffs / motes on hard-ground scenes (`dust:false`, `motes:0`). No heat-haze sprites in close-ups.
- Close-up props on the camera side (+z) of animals/people; corner posts only at the front of buildings.
- Format: 1080x1920, 30 fps, H.264 + AAC.

---

## 7. How the engine draws (for building new props)

- `engine/run.mjs` → `pipeline/transcribe.py` (faster-whisper) → `pipeline/align.py` (script words get ASR timings)
  → your plan script → `pipeline/render.mjs` (Express static server + Playwright Chromium, WebGL via SwiftShader, parallel workers,
  chunks encoded with ffmpeg) → `pipeline/sfx.py` (beds, calls, whooms, loudness) → `pipeline/critic.py` (frame stats, report).
- `renderer/index.html` loads `renderer/scene.js` (≈ 12 000 lines, the whole diorama engine). It exposes `window.setup(plan)` and
  `window.renderAt(t)` (deterministic: every frame is a pure function of time t, so workers can render chunks in parallel).
  - Plan = `{ duration, captions, env, style, beats:[{start,end,add:[objects],remove:[ids],modes:{id:{...}},camera:{target,dist,elev,az,spin,zoom,fly}}] }`.
  - Object = `{ id, type, pos:[x,y,z], rotY, params, anim, delay, dust }`. `type` is a key of the `ASSETS` table in `scene.js`.
    Builders return a `THREE.Object3D`; animation is `obj.userData.tick = (t, age) => {...}` (t = global time). Per-beat changes come in through `modes`.
  - `type:'glb'` loads library models (`params.model:'animals_pack/Cow'`, `height`, `clip`, `path`, `pathSpeed`). Catalog: `assets/lib/catalog.json`.
  - `type:'rig_person'`: a Quaternius modular man/woman with a bone rig. `params.track` = keys `[t, x, y, z, yaw, pose, gait]`
    (`K(...)` helper in plans), poses from `RIG_POSES` (`stand, gaze, point, gasp, cheer, relief, carry...`, blended with `blendPose`),
    gaits `walk / run / shuffle` (stride-locked so feet do not slide). `reach:[{s:'R', k:[[t,w]...], ...target}]` = two-bone arm IK onto a moving target;
    `link:'name'` publishes palm/head world points (`window.__LINK`) so other objects can `follow: [link, field, offset]` (stickers on a head, an egg in the palms).
  - `ik2(...)` = closed-form two-bone IK used by legs of hand-built animals (feet planted during stance).
  - `realism.js`: post (bloom, grade, FXAA), horizon (`nile`, `city`, `desert`), grass cover, water, birds, motes, handheld camera, texture sharpening.
  - `grounds.js`: `applyGround(env)` / `buildGround()` build the 5 presets (textures from `assets/ph_tex/`, tints fixed in lessons).
  - `env.expK` / `env.nightK` = `[[t, k], ...]` keyframes: light level per shot / night mix. `kv(keys, t, default)` interpolates any such keyframe list.
- **Adding a hand-built model** (pattern used by the series packs, all at the end of `scene.js`):
  1. Write `function xxThing(p = {}) { const g = new THREE.Group(); ... g.userData.tick = t => {...}; return g; }` using real metres.
  2. Register it: `Object.assign(ASSETS, { xx_thing: xxThing });` then use `obj('id', 'xx_thing', [x,0,z], {...})` in the plan.
  3. Examples to copy:
     - `osOstrich` (ostrich farm): procedural animal – trunk ellipsoid with feather texture, feather-card plumage (`alphaTest .22`),
       Bezier neck that cannot detach from the head, IK legs (`ik2`) with planted feet, run with aerial phase, peck/swallow (bulge down the neck)/kick/boom via keyframes, gizzard window (clip box).
     - `kickScooter` (scooter park): vehicle with deck, stem, wheels rolling by distance, battery tray cutaway, plus `spark_fx`, `breaker_panel`, `charger_post`.
     - `cjPress` (cane juice): machine with crank (`crankK`), rollers, juice stream; the worker's hand follows the knob via `reach` + closed-form crank angle (`cjCrankAngle`); checked with `tools/probe_palms.mjs` (error 0–0.1 m).
     - `goatMesh` / `sheepMesh(...,{goat:true})`: lumpy fleece/hair bodies with vertex-colour shading.
  4. Materials: `MeshStandardMaterial` with procedural canvas textures (see `featherTex`, `osSkinTex`), roughness ≥ .6 for organic things, metals `m:.9`.
  5. Test with `node tools/shot_stills.mjs <plan.json> "t1,t2" runs/<name>/still` before the full render.
- Stickers: `assets/stickers/*.webp` (Microsoft Fluent Emoji, MIT, `assets/stickers/LICENSE.md`), drawn as camera-facing sprites (`onTop:true`).
- SFX pipeline: `pipeline/sfx.py` reads `plan.env.sfxBeds` / `sfxCalls`, beat transitions (`soft_transition` whoom), mixes under the voice, then loudness to -14 LUFS.

Characters / cast: see `docs/CHARACTERS.md`.
