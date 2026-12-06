# Diorama Studio: instructions for Claude

The user speaks Egyptian Arabic and is not technical. Reply in short, simple Egyptian Arabic. Never ask them to run commands.
Read `STYLE_GUIDE.md` first (complete approved style). **The hyper-realistic look in its section 2b is LOCKED.** A real sky is the engine default, and objects use real models, real sizes and natural motion. Start new diorama plans from `plans/cane.mjs`. Full history and context: `HANDOFF.md`. Style guides: `STYLE_ZD.md` (cine, the current main style) and `STYLE.md` (diorama).

## Every-video improvement rule (user request 2026-11-16)
- Each new video must improve by 1x in each of three areas, and the plan or final message names what was improved in each:
  1. **Motion:** natural weight, easing, follow-through, believable animal and people movement, no sliding feet.
  2. **Graphics:** better materials, lighting and detail than the last video.
  3. **Realism:** closer to real objects, sizes and places.
- **Contact:** hands, feet and bodies must touch the object they hold, lean on or climb. Check contact points (0.2-0.4 m tolerance at most) in every beat that has a grab or a hold.
- Background sounds (SFX, ambience) stay quiet under the voice: SFX mix weight 0.5 and bee ambience .035/.07 in `pipeline/sfx.py`. Never raise them again without being asked.

## Learn from mistakes (required)
- Before planning any video, read `memory/visual_lessons.md` and check the plan against it.
- After any preview or final video, if something looks wrong (sky, ground, animals, framing, scale), add one entry to `memory/visual_lessons.md` with the mistake, the fix and a source, and commit it.
- When a sky, ground or model is needed, search the web for how the real thing looks first, then build it.

## Setup (fresh container, ~1 min, run once)
```bash
npm install
pip install faster-whisper yt-dlp
ln -sfn "$(npm root -g)/playwright" node_modules/playwright
```
Chromium, Playwright and ffmpeg are preinstalled in the cloud container. Do not reinstall them.

## Standard job: the user sends a voice-over (WAV/MP3) and its script
1. Save the script exactly as given, one line per spoken sentence, to `runs/<name>/script.txt`.
2. Write `stories/<name>.json`: the `hero` plus one entry per script line, choosing templates from `plans/lib.mjs`.
   - Available shots: sky, close, orbit, react, people, walk, found, object, route, vanish, dive, transform, twist, far, science, flock, museum, cta.
   - Use `split` to put several shots inside one long line. `stories/spear.json` is the reference example.
   - If a story needs a new kind of shot, add a template to `plans/lib.mjs` rather than writing a one-off plan.
3. Run one command (the audio may be in the uploads folder):
   ```bash
   node run.mjs --audio <file> --script runs/<name>/script.txt --story stories/<name>.json --lang ar --out runs/<name>
   ```
   It transcribes, aligns the script automatically (`pipeline/align.py`), plans, previews, adds SFX, renders 1080x1920 at 30 fps, runs the self-review, and updates `memory/`.
   It takes ~12 min for 45 s on the cloud CPU. Run it in the background and wait with a single long check.
4. Send `runs/<name>/final.mp4` with SendUserFile. Summarise the score in 3 or 4 lines.
5. Commit the story and the memory changes, then push to branch `diorama-studio` of `opughsg-boop/stickman-studio-matrix`.

## Subagent for routine chores
Delegate mechanical work to the **`routine-runner`** subagent (`.claude/agents/routine-runner.md`, model Haiku = cheap). That covers setup installs, running or waiting for a render, git commit/push, making the zip and checking logs.
Keep creative work in the main conversation: scripts, plans and shot choices, visual review.

## Saving the user's daily usage (important)
- Look at at most ONE preview sheet per video (`sheet_preview.jpg`, 180 px tiles), and only when changing templates or assets. A story built only from existing templates can go straight to the full render.
- Do not Read big files or images you do not need. Use `tail`/`grep` on logs. Avoid long tool outputs.
- One video per conversation. When the conversation gets long, tell the user to start a new one; this file and `HANDOFF.md` carry the context.
- Script writing for the user: follow the formula in `STYLE_ZD.md` (hook → "ده بسبب" → "بس" → "فـ" → twist ending → follow CTA). About 40 s, at most 110 words. Write it ready to paste into Google AI Studio TTS, with a style line on top.

## Faster rendering
Realism v2 is automatic (`renderer/realism.js`): 630x1120 CPU render, bloom, colour grade, horizon, grass, waves, birds, motes and handheld camera. It is about 1.46x the old render time. Its knobs are in `STYLE_GUIDE.md` 2b; use `env.horizon:'nile'` for Egyptian countryside stories.
`--gpu` renders at full 1080x1920 on a machine with a graphics card (the user's PC, via Remote Control). Workers default to CPU cores minus 1.

## STYLE LOCK (user decisions, never change without the user asking)
- No words on screen except the spoken captions: no signs, labels, counters, pins or button text. The engines enforce this unless a plan sets `style.allowText: true`. Only wordless icons are allowed (✓ ✗ arrows).
- Transition sound: the soft low "whoom" (`soft_transition` in `pipeline/sfx.py`). The hissy noise whoosh ("تش تش") was rejected.
- Hyper-realism: 3D sky (default `sky3d`: 3D atmosphere dome + 3D clouds, sky-matched light, sun behind the camera), natural colours, real models at real sizes (Renderpeople scanned people, smooth matte animals), everything alive. Photo HDRI sky only if asked; blueprint room only with `env.sky:false`.
- Diorama: continuous camera (`camEase` 0.6, no punch cuts), 2-word Arabic captions per spoken line, ✓/✗ icons on fix/problem beats.
- Pointers are 3D emoji stickers, not plain arrows (user decision 2026-11-14): `type:'sticker'` with a name from `assets/stickers/catalog.json` (point_down/right, arrow_*, circle_ring around a part, check/cross, faces, microbe, organs, animals). Pop-in with overshoot, gentle bob, `pulse:true` for warnings. MIT, Microsoft Fluent Emoji (`assets/stickers/LICENSE.md`). Never use stickers that contain letters or digits.
- Anatomy shots: open a window in the animal's flank (`cutBox` + `cutOpen` on the glb) and place organs in their real places (`plans/rumen_window.mjs`); the camera stays outside.

## Extra tools (installed once, already in package.json and the skills folder; do not reinstall)
- **HyperFrames** (`hyperframes`, HeyGen): HTML-to-video. Use it for titles, overlays, transitions and 2D motion graphics. Its skills are in `.claude/skills/hyperframes*`. Run it with `npx hyperframes ...`.
- **Remotion** (`remotion`, `@remotion/cli`, `@remotion/renderer`, `@remotion/bundler`): React-to-video. Its headless browser is fetched with `npx remotion browser ensure`.
- **yt-dlp**: downloads reference videos and audio. Use `yt-dlp --js-runtimes node URL` (YouTube needs a JS runtime).
- **Whisper**: we use `faster-whisper`, which runs the same OpenAI Whisper models faster. The original `openai/whisper` package was NOT installed on purpose: it would add about 2 GB of PyTorch for the same job.
- **animation-principles** (dylantarre, MIT): Disney's 12 animation principles. 17 skills are active in `.claude/skills/anim-*`: the 12 principle masters, 3d-spatial, video-motion-graphics, timing-calibration, attention-management and excitement-energy. Apply them when building props and motion: anticipation before drops, squash & stretch on landings, follow-through, arcs, slow-in/out. The other 127 skills are reference only, in `tools/animation-principles/skills`. Activate one by copying it into `.claude/skills` only when needed: each active skill costs context in every session.
- **khaam-stickman** (`.claude/skills/khaam-stickman`): «ستيكمان خام» 9:16 shorts, flat 2D characters in a 3D toon world, rendered by HyperFrames. Folders أفكار/شخصيات/جاهز are made by `node .claude/skills/khaam-stickman/scripts/install.mjs` (all deps are present in the cloud container).
- **Ground presets** (`GROUNDS.md`): pick the ground per story with `env.ground`: `farm` (default), `city` (Egyptian street), `village_road` (dirt road + canal), `courtyard` (school/hospital/market), `concrete_lot` (factory/workshop/parking); keep the hero in `env.pad`.
- Respect the STYLE LOCK in every tool: no on-screen words except the spoken captions.

## Ready-made 3D library (semi-realistic animals, people, trees, crops)
- Run `bash assets/fetch_library.sh` once per fresh container (~46 MB, CC0 Quaternius packs). The models are not stored in git.
- Model names and animation clips are listed in `assets/lib/catalog.json`.
- **animals_pack:** Cow, Bull, Horse, Horse_White, Donkey, Alpaca, Deer, Stag, Fox, Wolf, Husky, ShibaInu. Clips: Idle, Walk, Gallop, Eating, Idle_Headlow, Attack_Kick, Death, and more.
- **modular_men / modular_women:** Farmer, Worker, Casual, Suit and others. These are static; the engine lowers the arms from the T-pose automatically, and `wave:true` adds a gesture.
- **nature_pack (150) / simple_nature_pack:** trees, bushes, rocks, grass.
- **crops_pack (102):** crops by growth stage.
- **fish_pack:** swimming fish, shark, dolphin, whale.
- **medieval_village_pack:** barrels, carts, wells, bags, fences.
- Use it in a diorama plan:
  ```
  { id:'cow', type:'glb', pos:[x,0,z], params:{ model:'animals_pack/Cow', height:1.4, clip:'Eating', path:[[x1,z1],[x2,z2]], pathSpeed:.25 } }
  ```
  Change the clip or path per beat with `modes: { cow: { clip:'Walk', path:[...] } }`.
- Prefer these models over hand-built primitive animals and trees for a more realistic look. `runs/libtest/plan.json` is a working example.
- **Realistic layer (Poly Haven, CC0):** run `python3 assets/fetch_polyhaven.py` once per container (~130 MB, not stored in git).
  - Models: realistic grass, shrubs, flowers, ferns, moss, rocks, boulders, stumps, fruit and vegetables, a barrel, tools, a chain-link fence, a wooden pier, a fire pit. Use them as `model:'ph/<id>'`; the ids are in `MODELS` inside the script.
  - Realistic island soil: set `env: { soil:'brown_mud_leaves_01' }` (others: `forrest_ground_01`, `aerial_grass_rock`, `coast_sand_rocks_02`) with `soilRepeat: 2`.
  - Best look: Quaternius animals and trees + Poly Haven ground cover, rocks and props + real soil. Example: `runs/realtest/plan.json`.
  - Huge scanned trees (64-914 MB) are excluded: they are too heavy for CPU rendering.

## Cartoon short style (LOCKED by the user)
For 2D cartoon shorts with the hero and coworker cast and real sound effects, follow `cartoon/STYLE_CARTOON.md`. Lessons from each video are in `cartoon/LESSONS.md`. Sounds and credits: `cartoon/sfx/`, `cartoon/CREDITS.md`.

## Model routing (subagents)
- `routine-runner` (Haiku): installs, fetching assets, running a given command, waiting for renders, log checks, git add/commit/push. No judgment or taste.
- `graphics-designer` (Opus 5.5): plans, scenes, camera and motion, story and script structure, visual review. Anything creative or complex.
- The main session hands work to these two agents; it does not do the heavy creative work itself.

## Glossy toy look (user-approved 2026-11-14, sneeze video)
- The user approved the glossy "toy" reference look: on-screen counter badges (e.g. "0.03 mm", "100 MPH") and top captions with cyan underlined key words are allowed for this look only.
- Set `style.allowText:true` in that plan. Other styles keep the no-words lock.
- Engine: `plans/sneeze_ref.mjs` + `renderer/cine_ref.js`. The sample covers lines 1-4 only.

## Lola & Chico style (locked 2026-11-16)
For the "Lola & Chico" page (US English, farming and animals), follow `memory/lola_chico_style.md`.

## Scoring and self-improvement (required, added 2026-11-16)
- After every finished video, give it a score out of 100 with a short breakdown: motion, camera, graphics, lighting, realism, captions, audio. Be honest, and say which points were lost and why.
- Save each score as one line in `memory/scores.jsonl` (`run`, `n`, `score`, `breakdown`, `mistakes`, `fixes`). Mistakes also go into `memory/lessons.json` (or `memory/visual_lessons.md` for visual ones).
- **Multiplier:** video #1 gets a 1x improvement pass. Video #N gets an Nx pass: N concrete improvements each in motion, camera, graphics, lighting and realism. Video #2 is 2x, #3 is 3x, and so on. Count N from the lines in `memory/scores.jsonl`.
- Before planning any video, read `memory/lessons.json`, `memory/visual_lessons.md` and the last few score lines. Never repeat a logged mistake.
- For a new shape, prop or look, search the web for a real reference or review first, then apply it.
- The same rules apply to the educational channel `وسّع مخك`, using the skill `.claude/skills/wasa3-mokhak-shorts` (its own fact-check and lessons rules).

## Imported knowledge (one place)
- `.claude/skills/wasa3-mokhak-shorts/`: the "وسّع مخك" educational shorts skill and kit, with its lessons memory.
- `imports/poultry-feed-v2/`: the poultry-feed video handoff (style notes, script, plan, GRAPHICS.md, project code for reference). Its final MP4 and voice file are not in git.
- `imports/style-locked-x3/`: older copies of files that also exist in the repo (CLAUDE.md, memory, critic/render code). Kept for reference only. The repo files above are the active ones.
- Note: the poultry handoff's "numerical readings on measurement graphics" conflicts with the STYLE LOCK (no counters). The STYLE LOCK wins unless the user asks otherwise.

## User decisions 2026-11-24 (apply from the next video on)
- **Sound first:** every new video adds sound effects (animal calls, sea and environment beds) through the sound library (`assets/fetch_sfx.sh`), kept low under the voice (bed .03, calls .05).
- **Natural animal movement:** each animal uses its own natural moves (clips from the library, not generic ones); check each animal's motion against a real reference before the render.
- **No overlap:** every animal and object sits inside its own frame; no animal or object may pass into another. Check this in the preview.
- **Graphics for every spoken thing:** each thing that is said gets a clear graphic of it on screen (wordless).
- **Full scenes:** no dead beats; each shot has new action, so the scene stays busy.
- **Motion capture (freemocap):** not available from this repo scope; use the library clips unless the user supplies recorded footage.
