# Recurring cast and model usage (build-it-from-scratch series)

All people are `type:'rig_person'` (bone-rigged Quaternius modular models, CC0, fetched by `assets/fetch_library.sh`).
Give each a `link:'<name>'` so stickers and held props can follow its head/palms, and a `seed` for small idle variation.

| role | model | height | used in |
|---|---|---|---|
| farmer / worker (main hero, "الراجل") | `modular_men/Farmer` | 1.72-1.75 m | poultry_cooling, cattle_barn, ostrich_farm (`w`), hospital patient (`sick`), slip victim |
| cook / shop worker | `modular_men/Worker` | 1.74 m | falafel_shop, cane_juice_shop (`cook`, cranks the press via `reach` IK) |
| second cook | `modular_men/Casual2` | 1.72 m | falafel_shop |
| customers / pedestrians | `modular_men/Casual` | 1.70-1.76 m | cane_juice queue, scooter_park street |
| teacher / doctor | `modular_men/Suit` | 1.75-1.78 m | village_school (`teacher`), village_hospital (`doc`) |
| nurse | `modular_women/Worker` | 1.66 m | village_hospital |
| wife / village woman | `modular_women/Medieval` | 1.60 m | village_hospital |
| woman customer / rider | `modular_women/Casual` | 1.60-1.62 m | scooter_park (`rider`), queues |
| close-up static real person | `people_rp/rp_posed_00178_29` (Renderpeople scan, `type:'glb'`) | 1.75 m | only for static close shots |

Known issues
- **Kids:** there is no child model. Scaling an adult down (height 1.1-1.3 m) keeps adult proportions (small head, long legs): it reads as a tiny adult
  (hospital lesson). Keep kids seated / in groups / at mid distance, faces seen from the front (village_school used az -.6 from the board side).
  A better fix is a bigger head scale + shorter legs on the rig.
- Quaternius people are semi-stylised; keep them at mid distance, use hands/pose to sell the action. Poses: `RIG_POSES` in `renderer/scene.js`.
- Contact: check palms with `tools/probe_palms.mjs` whenever someone holds, cranks or presses something.

Animals
- Library (`animals_pack`, matte + smoothed automatically): Cow, Bull, Horse, Horse_White, Donkey, Alpaca, Deer, Stag, Fox, Wolf, Husky, ShibaInu.
  Use real clips per animal (`Eating`, `Walk`, `Idle_Headlow`, `Gallop`, `Attack_Kick`...); cattle_barn used `animals_pack/Cow`, height 1.4, clip `Eating`.
- Chickens / broilers (poultry_cooling): procedural flock assets in `scene.js`.
- **Custom ostrich** (`os_ostrich`, ostrich_farm): procedural, male 2.4 m black/white, female 2.15 m grey-brown, IK legs, Bezier neck,
  peck/swallow/kick/boom; chicks `os_chicks` (~28 cm; still read too spiky - next: buff down with dark back stripes).
- **Custom goat** (`goatMesh`, `sheepMesh(..., {goat:true})`): made for the goat story (khaam-stickman kit and diorama `goat_path`).
- Fish, insects: `fish_pack`, insect builders in scene.js.

Vehicles / machines built by hand (real sizes): `kick_scooter` (scooter_park), `os_car` sedan 4.4 m, ambulance / wheelchair / generator (village_hospital),
`cj_press` cane press (cane_juice_shop), falafel cart + fryer (falafel_shop), incubator / brooder (ostrich_farm), milking machine (cattle_barn), fans/pads (poultry_cooling).
