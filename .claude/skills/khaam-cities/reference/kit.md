# The kit: the plan's shape, the land, the buildings, the camera, the light

A film is one file, `مدن/{العنوان}/plan.json`. `plan-makkah.json` is a full one (the sample film, built with 1.0):
copy its shapes, but not its eras' `cam`, `sound` and `wind`. Version 1.1 sets the camera and the sound at the top of
the plan (§ The camera, § The sound).
Units are metres. x runs east, z runs south (north is −z), y is up. The anchor stands at `anchor.at` (usually [0, 0]).

## The top of the plan
```
title, postTitle (the YouTube title), description (the first lines of the YouTube description)
length: "short" | "long"        lead: seconds before the first word (1.7; the voice is delayed to it, so the film
     opens on the land and the first word never sits on frame 0)   tail: seconds after the last (2.4)
gap: seconds of silence added before each era's first word («أبطأ» adds 0.8)   eraLead: an era starts this long
     before its first word (0.55)
land, anchor, view, keep, tawaf (sacred anchors only), eras, thumb, board, look, fxDb (the effects' level, −3)
spin (1.1: the slow turn, § The camera)   voice ("none": no narrator)   music   fx ("light" | "full" | "none")
```

## The land (`land`)
`kind`: "valley" (a flat floor between mountains), "plain", "coast" (with `sea: {dir: degrees the sea lies toward,
at: metres from the anchor}`), "river" (with `river: {path: [[x, z], …], w: width}`).
`flat`: the radius of flat ground around the anchor (keep it larger than the city's old core). `floorNoise` and `tilt`
give the floor a little life. `tilt: [bearing, slope]`: the floor rises toward that bearing (0 = north, 90 = east) by
`slope` metres per metre, and falls as much on the other side. On river or coast land, tilt floods its low side: the
floor drops under the water line (Makkah's [8, 0.016] put a lake over Cairo's Fustat). Leave it out there, or keep
it tiny and look for water where the city stands on the board. `peaks`: named mountains `{name, at: [x, z], h, r, rz, rot, smooth}`;
`ranges: {r0, r1, h: [low, high]}` the mountains on the horizon. `colors: {floor, rock, rock2, dust, wet}`;
`waterColor`. Write the terrain from words: Makkah is a narrow valley of dark granite with the named mountains around
the Haram; Jeddah is a coast; Baghdad a river; Riyadh a plain with a wadi.

## The anchor and the view
`anchor: {type: "kaaba" | "none", at: [x, z], name}`. Any other anchor (a mosque, a fort, a tower) is built in the
first era with `keep: true` (it never sinks) and drawn with the kit below.
`view: {bearing, dist, height, target: [x, y, z], fov}`: the anchor view. Every era starts here (the same place, time
moves).
- `target` is the point the camera looks at, and the camera stands `dist` metres from it (horizontally) at `height`
  metres.
- Bearing 0 = the camera stands north of the target looking south. A positive bearing turns the camera clockwise seen
  from above (90 = east of it, looking west), and a negative one turns it toward the west.
- `fov` is the vertical angle in degrees (the frame is 16:9, so it is wider across).
- Put the target beyond the anchor, low, so the anchor sits in the lower middle of the frame, below the counter (the
  counter and era card take the top 300 px of 1080). The farther beyond it the target sits, the lower the anchor
  drops:
  - Makkah's 28 m beyond (`dist` 330, `height` 150) puts the Kaaba just below the middle;
  - Cairo's 100 m beyond (below) puts Al-Azhar lower, with the Citadel in view behind;
  - 200 m or more drops the anchor out of the bottom of the frame.
- What worked on Cairo (anchor Al-Azhar, the Citadel behind): `target` [17, 8, 98] (about 100 m beyond the anchor,
  low), `bearing` −10, `dist` 360, `height` 125, `fov` 32.
`keep`: ground kept free of houses: `{rect: [x0, z0, x1, z1] | circle: [x, z, r] | path: [[x, z], …], w, from: era, to: era}`.

## An era
```
{ h, m, title (the era card, short, no harakat), chapter (optional YouTube chapter name; an era under 10 s joins its
  neighbour's chapter, since YouTube drops every chapter when one lasts under 10 s), say (the narration, فصحى),
  light, lightTo (the light moves during the era), cam, build: [...], remove: ["id", "prefix*"],
  spread (seconds from the nearest to the farthest rise, 2.4), reach (metres; 900), reachFrom (metres: where the wave
  starts, e.g. the edge of the court, so the city starts changing while the counter rolls), cardHold (4.2),
  counterAt (the first era: seconds before the counter lands, once the town has risen from the bare valley),
  tawaf: {r0, r1, density}, pigeons: {at, land, h, r, from, fly, dir}, sound: {knocks, sink, wings, bloom, swell: {at, len, g}},
  boardT or boardU (the storyboard still: a time, or a fraction of the era), wind }
```
Every build item has `kind` and a unique `id`. Common fields: `delay` (seconds after the era starts), `on: "word"`
(it starts rising when the narrator says that word), `keep: true` (never sinks), `clear: true` (the houses under it
sink first), `slow` (rise time), `color`, `seed`.

## The building kit (`build`)
- `district`: houses. `style`: "mud" (Najdi mud, flat roofs, small windows), "stone" (Hejazi and Levantine stone,
  flat roofs), "hejazi" (3-5 floors, white, wooden rawashin on the faces), "courtyard" (a house around a court),
  "modern" (4-10 floors, windows), "villas", "towers". `layout`: "radial" (rings around the anchor, crooked alleys:
  old towns) or "grid" (`angle`, `block`, `extent`: new towns). `area: {ring: [r0, r1], center} | {rect} | {circle}`,
  `density` 0-1, `floors: [min, max]`, `spokes` (alleys toward the anchor), `alley`, `lot`, `depth`, `lane`,
  `maxSlope`, `maxHeight`, `avoid` (an area), `fill: true` (only where nothing stands), `tones` (colour families mixed
  house by house: `{"mud": 0.6, "stone": 0.3, "white": 0.1}`, also `sand`; 3-4 tones per era read as a real town).
  Flat roofs get a parapet; mud and stone houses get roof rooms and rows of small windows, hejazi houses rawashin.
- The city grows era by era: every era adds a ring at the edge (`fill: true`, a larger `area`) and the new houses
  replace the old ones in a wave from the anchor outward (`clear: true`, `spread` 5-7, `reachFrom`).
- `wall`: `rect` or `path`, `h`, `t` (thickness), `gates`, `gateWidth`, `crenel: true`.
- `fort`: `rect`, `h`: a walled fort with round corner towers.
- `arcade`: a covered arcade around a court. `outer`, `inner` (rects), `bay`, `h`, `arches`: "round" | "pointed",
  `roof`: "flat" | "domes" (a small dome over every bay), `crenel`, `rows: 1` (one row), `color`, `domeColor`.
- `building`: a big mosque or public building around a court or as a block. `outer` + `inner`, or `rect`; `h`;
  `facade`: "arches" (rows of arches, lit inside at night), "windows", "plain", "souq"; `roofDomes: true`;
  `parapet`, `trim`, `seg`.
- `minaret`: `at`, `h`, `style`: "abbasid" (square), "mamluk" (square, octagon, lantern), "ottoman" (thin pencil
  with balconies and a lead cone), "saudi" (tall, octagonal, two balconies, a lantern and a gold crescent finial).
- `dome`: `at`, `r`, `base`, `baseH`, `finial`, `domeColor`.
- `pavilion`: a small open kiosk with a dome (`at`, `size`, `rot`).
- `palms`: `area`, `n`. `well`: `at`. `souq`: shops with awnings along a `path`, `w`.
- `cluster`: towers scattered in an `area`, `n`, `floors: [min, max]`, `size`.
- `clocktower`: the great clock tower over a podium with six towers (`at`), lit clock faces at night.
- `floor`: a paved ground: `circle | rect | ellipse | poly`, `hole`, `material`: sand, gravel, stone, marble,
  white, asphalt, green, tile.
- `road`: `path`, `w`, `lamps: true` (street lights, cars at night).
- `parts`: anything else, from shapes: `{at, parts: [{shape: box|slab|rim|cyl|oct|cone|dome|arch|parch|taper|ring|gold,
  at: [x, y, z], size: [w, h, d], color, rot}]}`. Use it for a landmark the kit has no word for (a gate, a bridge, a
  lighthouse, a palace tower, a big old house like Dar al-Nadwa); keep it simple and true in proportion. `rim` is a
  parapet round a flat roof; `box` takes `style: 1` for rows of small windows.

## The camera
**1.1, for every new film: the camera turns.** `spin` at the top of the plan turns the whole view slowly around the
anchor from above, through the whole film, and the city changes under it.
- `"spin": 3` is degrees a second: + turns clockwise seen from above, − the other way. `{"rate": 3, "ease": 3}` sets how
  many seconds the turn takes to start and to settle at the end (3). `{"sway": 30, "period": 40}` turns right and left
  instead: 30° to each side, one full swing in 40 s.
- The eras carry no `cam`: they hold (`still`), and the spin turns them, so nothing snaps back between eras. The first
  era keeps `"cam": {"move": "intro"}` (from high and far down to the anchor view).
- A short film: 2-3° a second (half a turn to three quarters over 90 s). A long film: 0.5-1°.
- The turn goes round the anchor, so the anchor keeps its place in the frame. In a narrow valley a mountain can come
  between the camera and the anchor: check the board, then lower `spin`, turn the other way, use `sway`, or raise
  `view.height`.

**1.0's moves (`cam`):** the sample film's camera. Use them only when the user asks for such a move in words. Every
era starts at the anchor view, then makes one move (`end`: when it settles, 0.84 of the era):
- `intro` (the first era): from high and far (`far`, `up`, `turn`) down to the anchor view at `land` (0.62).
- `orbit`: `deg` around the anchor, `dist` (× the anchor distance).
- `push`: closer and lower: `dist`, `lift`, `turn`.
- `crane`: up and back, a wide reveal: `dist`, `up`, `turn`, `tx`, `ty`, `tz`, `fov`.
- `close`: to a detail: `on: [x, y, z]`, `dist`, `h`, `bearing`, `deg`, `fov`, `dof` (a shallower focus: 9-12).
- `glide`: low over the roofs: `path: [[x, z], [x, z]]`, `h`, `rise`, `look: [x, y, z]`, `fov`.
- `reveal` (the last era): the widest pull back: `mid`, `midUp`, `dist`, `up`, `turn`, `tx`, `ty`, `tz`, `fov`.
Check a wide move with the stills: a tall tower whose top leaves the frame, the anchor under the counter, or the frame's
edge cutting the anchor → change `ty`, `turn` or `fov`.

## Long films (8-12 min)
In 1.1 the camera keeps turning slowly (`spin` 0.5-1). Use `on: "word"` to raise each building as the narrator names
it. Split the build of a long era into small groups with `delay` so something rises every 10-15 seconds. With 1.0's
moves (only when the user asks), `cam` becomes a list of beats that share the era (`share`, 1 each):
`[{move: "orbit", deg: 30}, {move: "glide", …}, {move: "close", …}, {move: "crane", …}]`. The first beat starts at the
anchor view; the next ones carry on from where the last one ended.

## The sound (1.1)
- `fx`: "light" (the default) is one soft low bloom as each era renews, and nothing else: no wind bed, no knocks.
  `sound.bloom: false` leaves an era without it. "full" is 1.0's sound: wind in the valley, stone and timber as each era
  rises, pigeons' wings, a deep swell. "none" is no effects. In "light", an era's `sound` can still ask for `knocks` (a
  number), `sink: true`, `wings: true` or a `swell`. `fxDb` sets the effects' level (−3).
- `music`: the file under the film (`"صوت/…mp3"`), or `{"file": "…", "db": 3}` to lift it 3 dB (−3 lowers it), or
  `false` for none. Without `music`, the build takes `صوت/{العنوان}/موسيقى.mp3` when `voice.mjs music` made one. Under
  a narrator the music sits about 12 LU below him and dips while he speaks; with no narrator it carries the film. It
  fades in over 1.5 s and out over the last 3.5 s; a track shorter than the film loops.
- `voice`: "none" makes a film with no narrator. The eras keep the pace of their `say` sentences (still written: they
  set each era's length and go into the description), and nobody speaks.

## The light (`light`)
`golden` (low warm sun, long shadows) · `morning` · `noon` (short shadows, white) · `afternoon` · `sunset` (orange,
lights coming on) · `blue` (the blue hour: lit windows, floodlights) · `night` (lit windows, floodlit holy places,
street lights, cars). `lightTo` moves the light inside an era (`"light": "sunset", "lightTo": "blue"`).
- Each era hands over from the previous era's `light`, not from its `lightTo`. So after an era with `lightTo`, the next
  one jumps back toward the old base light: it flashes.
- To carry a light on into the next era, give that era `lightFrom` (the light it starts from, usually the previous
  era's `lightTo`) and `lightTime` (the seconds the hand-over takes, 2.2 by default). For example, after
  `"light": "afternoon", "lightTo": "sunset"`, the next era gets `"light": "blue", "lightFrom": "sunset",
  "lightTime": 3.0`. `plan-makkah.json` uses the same pair on 2012, for a slow three-second hand-over from
  sunset to the blue hour.

A custom light: `{"base": "noon", "sat": 1.1, …}`. The look: `look: {dof: 1, haze: 1, ao: 0.85}` (× the defaults).

## Thumbnail and storyboard
`thumb: {left: era, right: era, leftU, rightU (a fraction of each era) or leftT, rightT (seconds), labels: ["زمان",
"اليوم"], crop}`: two halves of the film's own frames
side by side, «زمان» beside «اليوم». `board: [era indexes]` (up to nine stills, one per era by default).

*English footer: the plan's shape for «مدن خام»: the land from words, the anchor and its view, the era fields, the
building kit (districts in seven styles, walls, forts, arcades, buildings, four minaret styles, domes, palms, wells,
souqs, towers, the clock tower, floors, roads, free parts), the camera (1.1's slow turn around the anchor; 1.0's moves
and beats only on request), long films, the sound (1.1's light effects, the music, a film with no narrator), the
lights, the thumbnail and the storyboard.*
