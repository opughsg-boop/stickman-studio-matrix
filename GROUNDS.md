# Ground presets (renderer/grounds.js)

Each plan picks the ground that fits its story: `env: { ground: 'city' }`. No `ground` = `farm` (old behaviour, old plans render unchanged).

| preset | for | what it builds |
|---|---|---|
| `farm` | fields, animals, crops | old soil island + grass cover (unchanged) |
| `city` | new Egyptian city stories | interlock sidewalks to the horizon, 7 m asphalt road (2 x 3.5 m lanes, dashed centre, edge lines, zebra), 18 cm curbs painted black/white (`env.curb:'yellow'` for yellow/black), 9 m galvanised lamps every 15 m, trees in pits with whitewashed trunks, manholes, drain grates, 4-6 floor plastered blocks with balconies, shutters, AC units and roof tanks, `city` skyline horizon |
| `village_road` | rural non-farm stories | packed dirt island, 4.5 m gravel road with tyre ruts, canal (turaa) between raised earth banks with reeds, utility poles, mud-brick houses behind, fields to the `nile` horizon |
| `courtyard` | schools, hospitals, markets | 60 cm grey floor tiles, 2.6 m plastered perimeter wall with painted band (`env.wallBand`), round planters with trees, drain line, building behind |
| `savanna` | African / dry-season grazing (cow_eyes) | warm-tinted `aerial_grass_rock` plain running to a `desert` horizon (no sea); set `cover:true, coverTint:'dry'` for dry golden grass |
| `concrete_lot` | factories, workshops, parking | worn concrete with 5 m saw-cut joints, oil stains, yellow/black bollards, chain-link fence, flood masts, ribbed steel shed, `desert` horizon |

Knobs: `env.pad = [x0, x1, z0, z1]` hero area kept flat and empty (default `[-6, 6, -6, 3]`); `env.road = { z, w, zebra }`; `env.blockZ` (city block row); `env.groundSeed`.
Every preset sets `flatTop:true`, `cover:false` (no grass through floors), `waves:0`, and replaces the open water by a flush textured ground that runs to the horizon. Any env key the plan sets itself wins.
Textures: Poly Haven CC0, fetched by `python3 assets/fetch_polyhaven.py`. No text anywhere (STYLE LOCK). Still test: `node tools/grounds_test.mjs [preset]` -> `runs/grounds_test/sheet.jpg`.
Weak points: facades are textured boxes (fine as backdrop, not for close-ups); the island edge shows as a material change where the yard meets the outer ground (courtyard); concrete reads a little blue-grey under the sky light.
