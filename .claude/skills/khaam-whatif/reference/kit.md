# The kit: the plan's shape (`قصص/{العنوان}/plan.json`)

The film is drawn in code (`kit/`): a 2D world in 1920×1080 at 30 fps, flat colours with one warm outline, paper grain,
three or four parallax layers. Everything is deterministic: the same plan gives the same frames on any computer.
`reference/plan-example.json` is a whole plan (the sample film, a time story in Saudi); `reference/plan-example-light.json`
is a second one that is not about time (things go light as a feather, in Egyptian): copy their patterns. Any power
can be told with the kit: § Powers other than time.

## Coordinates
- x: −∞…+∞ along the world (the hero walks along x); y: up is negative. The ground (where feet stand) is y 0.
- A person is about 480 tall (head top near y −480 for an adult, a kid ×0.62).
- The camera: `{x, y, zoom}`; `y −330` puts the ground near the bottom of the frame at zoom 1; zoom 1 shows about
  1920 world units across. A face fills the frame at zoom 2-2.5 with `y` about −380.

## Top level
```json
{ "title": "ماذا لو …؟", "rule": "…", "dialect": "سعودي", "length": "short",
  "hero": {"hoodie": "#D8413A", "hood": "down", "glasses": false, "cap": false},
  "cast": { "mom": {"kind": "abaya", "name": "أمك", "robe": "#26222E", "scarf": "#3D3452"}, … },
  "music": true, "captions": true, "question": "…", "description": "…",
  "thumb": {"shot": 0, "u": 0.35, "words": ["كلمة", "كلمتين"], "side": "right", "yellow": 1, "cam": {"x": 0, "y": -330, "zoom": 1.5}},
  "shots": [ … ] }
```
- `cast` kinds: `man` (shirt), `thobe` (thobe and ghutra; `head: "none"` for a young man without one; `beard: "none"`),
  `elder` (thobe, red checked ghutra, grey beard), `abaya` (abaya and headscarf), `woman` (the same, lighter colours),
  `kid`, `girl`. Colours: `skin`, `hair`, `robe`, `scarf`, `topColor`, `pants`, `shoes`, `scale`.
- `music`: `true` (ElevenLabs track in `صوت/{العنوان}/موسيقى.mp3`, else a soft bed made here), a file path, or `false`.
  `musicDb`: ±dB on top of «15 dB under the voice». `rainDb`: the rain's level (default −6 dB).
- `thumb`: the moment (`shot` + `u` 0-1 of it, or `t`), the 2-3 huge words (white, `yellow` = which word is yellow),
  `side` where the words sit, `cam` to reframe for the thumbnail (the hero's face or the key scene).
- `lead` (seconds of picture before the first word), `tail` (after the last word, default 1).

## Shots and scenes
Each shot is one camera and one or two sentences (`say`). A shot without `"same": true` opens a new scene (a place,
its people, its things, its own world clock). A shot with `"same": true` is a new camera on the scene before it: its
events, actors and props join that world, so a freeze or a falling thing carries across the cut.
```json
{ "beat": "من النهاية", "say": "…", "place": "street", "time": "day", "rain": 1, "seed": 4, "frozen": true,
  "cam": {…}, "actors": [ … ], "props": [ … ], "groups": [ … ], "ev": [ … ], "counter": {…}, "hold": 0.8, "gap": 0 }
```
- `beat`: the beat's name on its first shot (the board and the plan come from it).
- `chapter`: a YouTube chapter's name on its first shot, in the viewer's words and the film's dialect («البطيخة
  الطايرة», «أول ليلة»), never the recipe's labels («من النهاية», «سؤالك»), and never one that gives the twist away.
  Each chapter 10 s or more: the build joins a shorter one to its neighbour and writes none if fewer than three remain.
  Without `chapter` the chapters are the beats.
- `place`: `street`, `livingroom`, `bedroom`, `kitchen`, `bathroom`, `school`, `stairs`, `souq`, `shop`, `mall`, `rooftop`,
  `park`, `desert`. `time`: `day`, `sunset`, `dawn`, `night`. `rain`: 0-1.6. `seed`: the street's buildings and signs
  (the same seed = the same street: use it for the loop back).
- Place options: `sofaX`, `rugX` (living room), `bedX`, `bedBlanket` (bedroom), `mirror: {x, y, w, h}` (bathroom),
  `stall: {x, w, h}` (souq), `cars: false`, `foreground: true` (a near palm passes in front).
- `signs`: the place's shop signs, in the film's dialect. A street picks from the list; the souq: `[the fruit stall,
  the melon stall]` (without it «خضار وفواكه», and «حبحب طازج» in a Gulf film, «بطيخ طازج» in any other); the shop:
  `[its sign]`. Two or three short words each.
- `frozen: true`: the scene opens with time already stopped.
- `hold`: seconds of silence after the shot's last word (the picture plays in it: a fall, a rebuild, steps).
  `gap`: seconds before its first word. The voice is never stretched; silence is added between sentences.

## Actors
```json
{"id": "hero", "x": 1400, "y": 0, "dir": -1, "pose": "idle", "expr": "calm", "scale": 1,
 "outside": true, "gait": "walk", "phase": 1.0, "holdF": true, "blanket": "#E59A4A", "clip": [x, y, w, h], "z": 1}
```
- `id`: `hero` or a cast id. `dir`: 1 faces +x, −1 faces −x.
- `outside`: keeps colour and moves while time stands still (the hero by default; the grandfather in the twist).
- `gait` + `phase`: a frozen passer-by caught mid-step. `holdF`: the front hand holds something up (an umbrella).
- `blanket`: a sleeper's blanket colour. `clip`: draw him only inside a box (a reflection in a mirror).
- `hold`, `carry` and `reachHigh` keep their arms while the legs walk, run or dash (a melon held up on one finger
  stays up). Any other pose swings the arms with the walk and comes back when it ends.
- A `jump` or `bounce` on a sleeper (`sleep`, lying down) lifts him straight up off the bed; `walk` with `y` raises
  him slowly and keeps him there.
- In a close-up, a held thing stays low (`hold`, `carry`): `reach`, `reachHigh` and a raised arm cover the face.
- Poses: `idle`, `stand`, `walk`, `run`, `dash`, `clap`, `clapHigh`, `sleepClap`, `catch`, `reach`, `reachHigh`,
  `point`, `tap`, `carry`, `hold`, `give`, `pour`, `sit`, `sleep`, `laugh`, `shocked`, `think`, `wave`, `jump`,
  `stumble`, `lookUp` (also for looking at his own hair in a mirror), `shrug`.
- Feelings (`expr`): `calm`, `happy`, `delighted`, `laugh`, `shocked`, `surprised`, `worried`, `sad`, `sly`, `sleepy`,
  `asleep`, `determined`, `curious`, `smile`, `warm`.

## Props and groups
```json
{"id": "glass", "kind": "glass", "x": -200, "y": -122, "level": 0.1}
{"id": "dallah", "kind": "dallah", "on": "mom.F", "handOff": [46, 16]}
{"id": "phone", "kind": "phone", "on": "friend.F", "r": 20, "lit": true}
{"id": "melons", "kind": "melon", "x": 820, "rows": 4, "r": 34, "tableH": 132, "w": 420, "seed": 5}   (in "groups")
```
Kinds: `melon`, `dallah`, `glass`, `cup`, `phone`, `ball`, `balloon` (`color`), `alarm` (`hour`, `min`), `umbrella`
(`color`), `card`, `books`, `mosquito`. `on: "who.F"` / `"who.B"` puts it in a hand. `r` is its size for physics;
`bounce` its bounce; `front: true` draws it in front of people.

## Events (`ev`): each one lands on a spoken word
```json
{"word": "تصفّق", "do": "clap", "who": "hero"}
{"word": "حبة#2", "after": 0.9, "do": "dash", "who": "hero", "to": 300}
{"word": "خطوات", "end": true, "after": 0.1, "do": "steps", "n": 3, "every": 0.4}
{"at": 0, "do": "walk", "who": "woman1", "to": 1900}
```
- When: `word` (the first time it is said in the shot; `"word#2"` the second), `end: true` (its end), `after` (±s),
  or `at` (seconds from the shot's start), `u` (0-1 of the shot). A hit (`clap`, `tap`, `drop`, `topple`, `shake`,
  `letgo`) lands about 70 ms before its word, the way an editor cuts. `end: true` is where the word's speech ends. A thing
  that falls, flies or rings at the end of a sentence, right before the clap that freezes it, is given time to be seen:
  the voice waits there until it has played about 0.6 s when the clap lands, so the freeze catches it in the air.
- Time: `clap` (stops time if it runs, starts it if it stands; `pose`: `clapHigh`, `sleepClap`; `then`: the pose after;
  `toggle: false` for a plain clap), `freeze`, `release`, `slowmo` (`rate`, default 0.15), `normal`.
  The freeze drains the colour from the clapping hands outward in about a second; the release brings it back the same way.
- People: `pose` (`pose`, `expr`, `dir`), `expr`, `turn` (`dir`), `walk` / `run` / `dash` (`to` or `by`, `speed`, `y` to
  climb), `place` (`x`, `y`), `jump` (`h`, `dur`, `phase`), `bounce` (`h`, `period`: a kid jumping on a sofa) and `land`,
  `tap` (a fingertip taps a hanging drop: it bursts into spray that hangs, and falls when time runs again), `hair`
  (a first white hair), `glow`.
- Things: `drop` / `letgo` / `throw` (`vx`, `vy`, `spin`: physics from that moment, in world time), `grab` (`who`),
  `give` (`to`), `catch`, `put` (`x`, `y`), `pour` (`prop` the dallah, `into` the glass, `dur`, `level`), `ring`
  (an alarm, `dur`), `lit` (a phone's screen). A thing caught from the air hangs where its fall stopped (about a
  person's chest height under where it fell from, for a phone dropped from a hand): look at that frame (`build.mjs film
  … --from --to` for the span) and send the catcher there, `dash` to stand just behind it and pose `catch` (both
  hands about 100 px in front of the chest), then `grab`; never reach for empty air above it.
- Groups: `topple` (`group`, `side`, `up`, `power`), `rebuild` (`group`, `who`, `dur`, `leave`: indexes left on the
  ground) — the hero puts every piece back while time stands still, bottom row first.
- Camera: `cam` (`to: {x, y, zoom}`, `dur`) inside a shot; `shake` (`amp`, 6 px at most); `lines` (speed lines).
- Sound: `steps` (`n`, `every`), `sfx` (`type`: `clap`, `thud`, `step`, `ring`, `door`, `fall`, `pop`, `splash`,
  `pour`; `g` gain). A clap, a tap, a ring, a pour, falling melons and a dropped, let-go or thrown thing when it
  lands (a thud, lighter for a phone, a card or a glass; none for a balloon or a thing caught first; `"sound": false`
  on its `drop` for none) sound by themselves. Anything else that should be heard gets an `sfx` on its word: a kick, a
  door, a fall that is not a prop's. Never a whoosh on cuts, never ticking under speech.

## Powers other than time
The kit has no special effect per power: a power is told with time, weight and moves it already has. Plan the
biggest moment with these, never with something it cannot draw.
- **Light as a feather, floating:** `throw` the thing up (`vy` −900 to −1,500) and `slowmo` 0.15-0.25 on the same
  word (`after` 0.1-0.2): the world slows, the hero (`outside`) keeps his own speed, the thing drifts down. `normal`
  when it is over.
- **Heavy again:** `normal`, then `letgo` the thing (`vx` 0, `vy` 0): it drops and thuds by itself; a `shake` (4-5)
  on the landing.
- **A person lifted or floating:** `jump` with a big `h` (150-360) and a long `dur` (2-5 s) rises and comes down
  slowly; `bounce` with a small `h` and a long `period` (2-3 s) bobs in the air; `walk` with `y` (and `speed` 1-60)
  rises to a height and stays; `land` brings him down. People stay upright: there is no flying pose.
- **Strong:** `carry` or `reachHigh` with a big thing on the hand (`on: "hero.F"`, `handOff`), and walk with it.
- **Fast:** `dash` (`speed` 900-1,100) in a `slowmo` or a freeze, with `lines`.
- **Appearing somewhere else:** `place` (`x`, `y`) with `glow`, or a cut to another scene.
- **Knowing, hearing, talking to things:** the narrator says it; faces, `think`, `lookUp` and `point` show it.
- **Not in the kit:** cars that move, a car as a prop, flying over roofs, a giant or a tiny hero growing on screen,
  houses or things that walk, water, fire, animals (but the mosquito). A size change is a cut to a scene with the
  actor's `scale`. Write the moment with a melon, a ball, a balloon, books, a phone, a glass, a dallah, a card, an
  alarm or an umbrella instead.

## The camera (`cam` on each shot)
- `{"x", "y", "zoom"}` still; `"move": "push"` (`amt`, a slow push in), `"pull"`, `"pan"` (`to`), `"follow"` (`on`,
  `lead`, `dx`: trails a walker softly, never ahead of him).
- Choose per shot: follow a walk, a slow push for a feeling, a cut for a new thought. Ease everything; never out and
  back; never a speed ramp. Every layer covers the frame at any zoom.

## The counter (top left) and captions (bottom)
- `"counter": {"label": "مرات التوقيف", "value": "٤"}` or a running one:
  `{"label": "عمرك", "from": 0, "run": "frozen", "per": 60, "fmt": "age", "unit": "17"}` (it runs only while time
  stands; `fmt`: `age`, `clock`, `hm`, `int`).
- A counter that would show «٠» shows «صفر» (the Arabic zero alone reads as a dot); a climb's counter can start at «١».
- Captions are on by default: 3-5 words a card, each word lights on its spoken word, inside its box.

## Checks the build does
A 1-fps contact sheet, blank frames, bare edges (the page's magenta sentinel must never show), loudness −14 LUFS, and
every effect's start against the voice's own speech runs (`فحص/مؤثرات.json`).

*English footer: the plan reference of «ماذا لو خام»: coordinates, the top level (hero, cast, music, thumbnail), shots and
scenes (places, time of day, rain, frozen openings, holds), actors and poses, props and groups, events that land on
spoken words (time, people, things, groups, camera, sound), powers other than time told with slow motion, throws,
jumps and weight, the camera per shot, the counter and the captions.*
