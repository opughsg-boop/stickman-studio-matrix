# The kit: what a plan can call

A plan is `أفكار/{العنوان}/plan.json`. The build turns it into the film; you never write times: each shot's `say` is a
phrase of the script, and the shot starts on the phrase's first spoken word. A full example is
`reference/plan-example.json`: the plan of the sample film «ليش سيارتك تقطّر ماي», exactly as it was built (51 shots,
three people, two cars, a can, the drip, paper inserts, a custom cover). Copy its shapes.

## The plan
```json
{
 "title": "ليش سيارتك تقطّر ماي",            // the film's name (the folder in أفكار and جاهز)
 "caption": "…", "postTitle": "…",             // the post's caption and title (short, no hashtags)
 "cover": {"shot": 0, "u": 0.6, "lines": ["ليش سيارتك", "تقطر ماي؟"], "red": 1},   // or a staged cover: see below
 "bed": "light",                               // a light music bed under the voice, or "none"
 "bedStops": ["وهنا"],                         // the bed stops for a second on these words (a twist)
 "cast": {"fahad": {…look…}},                  // also saved as شخصيات/{الاسم}.json
 "props": [{"id": "car1", "type": "car", "place": "street", "at": "car", "opts": {"color": "#2f7fa8"}}],
 "drip": {"car": "car1", "r0": 0.9, "every": 0.55},   // a dripping car and its puddle (radius in metres)
 "board": [0, 4, 9, 13, 20, 26, 31, 38, 47],    // the shots on the storyboard (6-9)
 "shots": [ {"say": "في عز الظهر،", …shot…} ]
}
```

## A shot
- `say`: the phrase (2-5 words, about 1-1.5 s). The phrases joined are the whole script.
- `place`: `street`, `workshop`, `room`, `souq`, `desert`, `sea`, `classroom`, `blank`. Kept from the shot before if left out.
- `time`: `dawn`, `noon`, `afternoon`, `sunset`, `night`. `timeTo` + `timeLapse: true`: the light moves to `timeTo`
  during the shot (time passing).
- `cam`: `on` (a person id, a prop id, an anchor name, or `[x, y, z]`), `size` (`face`, `close`, `medium`, `wide`,
  `vwide`, `detail`, `macro`), `height` (`eye`, `low`, `ground`, `high`, `top`), `angle` (degrees around the subject:
  0 = from the road side, + = to the right), `move` (`push`, `pull`, `still`, `left`, `right`, `up`, `down`, `orbit`,
  `crash`, `shake`), `dist` (× the size's distance), `y` / `lift` (look height), `fov`, `dof` (× blur), `roll`.
- `people`: `[{id, at, to, w0, w1, face, pose, turn, look, talk, hold, sweat, jump, dx, dz}]`. `at`/`to` are anchors,
  prop ids or `[x, z]`; `to` walks there between `w0` and `w1` (0-1 of the shot). `look`: `cam`, `up`, `down`, `l`, `r`
  or another person's id. Only the people listed are in the shot.
- `marks`: `[{type, on, word, at, size, dy, side}]`, a sticker that pops in on the spoken `word` (or at `at`, 0-1 of the
  shot): `!` `?` `sweat` `drop` `sparkle` `arrow` `ring` `check` `x` `zzz` `heart` `idea` `money` `anger` `snow` `sun`.
  On a person, `dy` and `side` move it around the head. On a prop (`"on": "car2"`) or a point (`"on": [x, y, z]`),
  `y` sets its height and `dx` / `dz` move it in metres (`"dx": -0.85` took a «?» off a street sign behind the car).
- `set`: per-shot prop changes: `{"can1": {"sweat": {"word": "تعرق"}}}` (the can starts to sweat on that word),
  `{"car2": {"move": [-9, 0], "w1": 0.7}}` (the car pulls up during the shot), `hide`, `at`, `dx`, `dz`, `rot`.
- `drip`: `true` (the puddle shows), or `{"to": 1.3, "word": "تنزف", "dur": 1.0}` (the puddle grows on that word).
- `insert`: a paper insert instead of the world:
  - `{"kind": "car-ac", "step": 1-4}`: the car's air-conditioner in section (1 the cold part, 2 the warm humid air,
    3 the drops, 4 the pipe and the puddle); `"blocked": true, "step": 5` the blocked pipe and the wet floor.
    Labels: `coldLabel`, `airLabel`, `dropLabel`, `pipeLabel`, `blockLabel`.
  - `{"kind": "cards", "cards": [{"icon": "drop", "word": "هوا رطب", "drip": true, "mark": "check"}], "title": "…"}`
    (one or two cards; icons: house city palm mosque tent well drop car sun flag can snow).
  - `{"kind": "map", "places": [{"icon": "city", "name": "…", "x": 0.2, "y": 0.3}], "route": [[0.2, 0.3], [0.7, 0.6]], "river": […], "ring": 1}`.
- `sfx`: extra sounds `[{"type": "door", "at": 0.4}]` (`pop` `tick` `drip` `whoosh` `swish` `door` `ding` `boing` `cash`).
  Marks, cuts into inserts, crash moves, drips and cars pulling up already make their own sounds.

## Places and their anchors
- `street` (a Riyadh street: houses, shops with Arabic signs, palms, lamps, a street sign): `car`, `car-front`,
  `car-side`, `car-back`, `car-pipe`, `sidewalk`, `gate`, `road`, `buyer-car`, `buyer-side`, `sign`.
- `workshop` (a car workshop with the sign «ورشة أبو سعد»): `door`, `inside`, `car`, `car-side`, `yard`, `sign`, `tires`, `lift`.
- `room`: `center`, `sofa`, `window`, `door`, `table`. `souq`: `center`, `stall`, `sign`. `desert`: `center`, `tent`,
  `far`. `sea` (water and a dhow): `shore`, `dhow`, `sand`. `classroom`: `board`, `center`, `desk`.

- `farm` (an Egyptian countryside farm: a fenced goat pen, a shade shed, hay bales, a water trough, mud-brick houses,
  palms and green fields): `center`, `pen`, `gate`, `out`, `shed`, `trough`, `hay`, `house`, `road`.
- `goat` prop (Zaraibi look, long floppy ears): opts `color`, `color2` (head and legs), `kid`, `horns`, `beard`, `seed`.
  Per shot in `set`: `bleat: {"at"|"word", "voice": thin|hoarse|long|mid|low, "dur"}` (head up, mouth opens, a bleat
  sound), `graze: true`, `chew: true`; `move` makes it walk. Paper icons added: `goat`, `wave`, `dna`.

## Props
`{"id", "type", "place", "at", "y", "dx", "dz", "rot", "scale", "hide", "from", "opts"}`: `at` is an anchor, a
prop id or `[x, z]`; `y` lifts it (the can on a car's bonnet: `"y": 0.99`); `rot` turns it in degrees; `scale` sizes
it; `from` is the shot index where it first appears (a car that arrives later); `hide: true` keeps it out.
Per shot, `set` changes any of these (and `move: [dx, dz]` with `w0`/`w1` slides it in during the shot).
The types and their `opts` (sizes in metres):
- `car`: `color`, `kind` (`sedan`, `suv`), `plate` (Arabic letters and digits), `len`, `wid`.
- `can`: `color` (plain, never a brand), `k` (size, 1.7 by default). Sweats with `set` → `sweat`.
- `sign`: `text`, `sub` (a second line), `w`, `h`, `bg`, `fg`, `border`, `post` (the post's height, or `false`).
- `table`: `w`, `d`, `h`, `color`. `chair`: `color`. `tent`: `color`, `w`, `d`. `barrel`: `color`. `tires`: `n`.
- `box`: `w`, `h`, `d`, `color` (a loaf of bread, a parcel, a brick). `cylinder`: `r`, `h`, `color` (a cup, a pot).
  `ball`: `r`, `color` (a fruit, a ball).
- `palm`: `h`, `seed`, `lean`. `lamp`: `h`. `puddle`: `r`, `color`. `house`: `w`, `h`, `d`, `color`, `trim`, `gate`.
  `shops`: `w`, `signs` (Arabic shop names, never real companies). `toolbox`, `ac`, `dhow`.

## Framing notes
- `detail` and `macro` frame one prop whole, whatever its size (the camera never comes closer than the prop fits).
  For a person's face use `face`; for a hand or a small prop on a table, `detail` on the prop.
- A sticker left at its default size fits the frame (smaller in `detail` and `macro`). A `size` you set is used as is.
- Two people in a `medium` shot stand about 1-1.4 m apart; if one is cut by the edge, raise `cam.dist` to 1.15-1.3.

## A staged cover
Instead of a moment of the film, `cover` can stage its own picture: `{"cam": {…}, "people": [{…}], "marks": [{…}],
"puddle": 1.5, "hide": ["car2"], "time": "noon", "lines": ["ليش سيارتك", "تقطر ماي؟"], "red": 1, "y": 330}`. The
title (`lines`, the `red` line in yellow) sits at `y`; keep the hero and the title inside the 3:4 crop (y 240-1680).

## The cast (one rig for everyone)
`{"skin", "wear" (thobe coverall shirt abaya robe), "color", "color2", "head" (shemagh ghutra cap turban kufi hijab hair
none), "headColor", "beard" (none stubble short full goatee), "beardColor", "moustache", "glasses" (none sun round),
"build" (slim normal wide), "size", "age"}`. A shemagh is drawn without an igal.
- Faces: neutral smile happy laugh smug proud shock scared sweat worry sad cry angry think sleep wink relief confused.
- Poses: stand walk run point shock panic wipe think cross hips shrug wave cheer hold offer phone cry facepalm look.
- In the hand (`hold`): can phone beads wrench money key paper cup.

*English footer: the plan schema of «ستيكمان خام» (shots by phrase, places and anchors, camera, cast rig, faces, poses,
marks, prop changes, the drip, paper inserts, sounds) for Claude writing a plan.*
