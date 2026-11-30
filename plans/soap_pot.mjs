// "إزاي الصابون البلدي بيتعمل من زيت وصودا في حلة؟!" (voice-over 2026-11-30, 8 lines, 33.4 s, one take). A village courtyard on a real-sky
// island: lime-washed mud-brick walls behind, packed-earth soil, a cast-iron gas ring with a 0.52 m aluminium pot (hilla) of golden oil,
// a plank table (clear bottle of caustic solution, a clear jug of water, yellow rubber gloves), a low bench with a wooden mould in the
// sun, and a drying rack of cured bars. Every spoken line is shown, never written (no digits, signs or labels):
//  1 hook: steaming pot, golden oil, blue gas flames (ring on the pot); pull out to the table and the closed bottle
//  2 the oil shimmering from above; the closed bottle (cross, this beat only) beside the jug of water (water drop); the cured bars (check)
//  3 the farmer turns to the table, pulls on yellow gloves (each glove slides on, the other hand at the cuff; check); takes the cap off
//    and pours the bottle slowly into the jug (check); the solution fumes
//  4 the flames rise under the pot (fire); he pours the jug into the hot oil (milky cloud spreads, ripples); sets the jug down, takes the
//    paddle and stirs slowly (arrows cycle) - both hands on the paddle, the blade inside the pot
//  5 the mixture thickens from cloudy to cream paste (ridges and trails behind the paddle, bubbles slow down; sparkles on the gloss)
//  6 he lays the paddle down, lifts the pot by both handles, tips it over the far rim: paste pours into the mould (point down); the
//    mould rests in the sun, the gloss goes matte as two day-shadows pass
//  7 time-lapse on a fresh bar on the rack: three day-shadows pass, it firms and pales, water drops on it shrink and wisp away (eyes,
//    check, water drop)
//  8 CTA: he lifts a finished bar off the rack and shows it; thumbs-up; slow pull-out arc
// Step up vs the last render (gas_station, score 20; lesson: fewer, clearer close shots, no dead beats):
//  motion   - (1) two-handed stirring: the paddle axis runs through BOTH palms (contact by construction) while the torso and arms circle
//             (stir sway), the blade tip stays inside the pot wall; (2) gloves slide on from the fingertips with the other palm at the
//             cuff; (3) pot lift, carry and a forward tip pour with the pot riding both palms, a paste stream and a filling mould
//  graphics - (1) a contents surface that changes state (golden oil -> milky cloud -> cream paste with ridges, slower bigger bubbles,
//             swirl trails turning with the paddle); (2) a gas ring with blue jets, hose and cylinder; clear bottle and jug with visible
//             liquid levels and streams; (3) a rack of soft-edged bars and a hero bar that firms, pales and loses its water drops
//  realism  - (1) real sizes: pot 0.52 m x 0.34 m on a 0.22 m ring, paddle 1.0 m, bottle 0.27 m (1 L), jug 0.2 m (2 L), mould
//             0.3 x 0.2 x 0.1 m, bars 10 x 6.5 x 4.5 cm on edge, table 0.75 m, bench 0.5 m, rack 1.32 m, walls 2.3 m, farmer 1.75 m;
//             (2) real practice: gloves before the caustic, cap off only to pour, solution into water slowly (it fumes), the pot heated
//             first, the solution added then a slow stir to trace, bars cured on edge with gaps; (3) 15 shots, each one action, cameras
//             3/4-side or front so the farmer's back never fills the frame; no prop passes through another (probe-checked)
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const PI = Math.PI, R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(23);
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const fol = (key, field, off) => ({ follow: [key, field, off] });
const L = i => W(i);

// ---------- key times (word starts) ----------
const T = { zeit1: W(0, 5), soda1: W(0, 6), oil2: W(1, 3), soda2: W(1, 6), water2: W(1, 9), soap2: W(1, 10), soapW2: W(1, 11), danger3: W(2, 3), hand3: W(2, 5), glove3: W(2, 7),
  water3: W(2, 8), care3: W(2, 10), heat4: W(3, 2), add4: W(3, 6), stir4: W(3, 9), thick5: W(4, 1), slow5: W(4, 2), paste5: W(4, 8), pour6: W(5, 1), mould6: W(5, 3),
  rest6: W(5, 4), set6: W(5, 6), odd7: W(6, 1), soap7: W(6, 2), days7: W(6, 5), better7: W(6, 8), water7: W(6, 10), evap7: W(6, 11), like8: W(7, 5) };

// ---------- layout (world metres; every soap prop is added at [0,0,0] and placed by its own params) ----------
const A = [-.55, 0];                                  // the farmer's work spot: faces +x to the pot, -x to the table, -z to the bench
const YP = PI / 2, YT = -PI / 2, YB = PI;             // yaw to the pot / table / bench
const TBL = [-1.125, 0], JUG = [-.94, .75, -.15, -PI / 2], BOT = [-.93, .75, -.32, 0], CAPR = [-1.02, .765, -.38];
const PAD_T = [-1.08, .78, .45, PI / 2];               // paddle lying on the table along -z (clear of jug and bottle)
const BEN = [-.55, -.9], RACK = [1.45, -1.0], D8 = [1.05, -.53], HERO = [1.583, .985, -.91];   // hero = shelf 2 front bar at local x .133; pick = local x -.4
const POT = [0, .4, 0];

// ---------- the farmer: track keys [t, x, y, z, yaw|null, pose, gait|null] ----------
const fk = (t, P, y, yaw, pose, gait) => [t, P[0], y, P[1], yaw, pose, gait];
const g1 = L(2) + 1.32, g2 = g1 + .75;               // glove R slides on g1..g1+.45, glove L g2..g2+.45
const bp = g2 + .55;                                  // bottle pick
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 5, stirHz: .5,
  gloves: { color: '#d9ad16', R: [[0, 0], [g1, 0], [g1 + .45, 1]], L: [[0, 0], [g2, 0], [g2 + .45, 1]] },
  track: [fk(0, A, 0, YP, 'stand'), fk(T.soda2 - .2, A, 0, YP, 'stand'),
    fk(L(2) + .1, A, 0, YT, 'stand'), fk(L(2) + .9, A, 0, YT, 'stand'),                                                     // 3 turns to the table, looks at the bottle
    fk(g1 - .4, A, 0, YT, 'soapGloveR'), fk(g1 + .5, A, 0, YT, 'soapGloveR'), fk(g2, A, 0, YT, 'soapGloveL'), fk(g2 + .5, A, 0, YT, 'soapGloveL'),
    fk(bp + .25, A, 0, YT, 'soapBottlePick'), fk(bp + .4, A, 0, YT, 'soapBottlePick'), fk(bp + .75, A, 0, YT, 'soapBottlePour'), fk(L(3) + .05, A, 0, YT, 'soapBottlePour'),
    fk(L(3) + .4, A, 0, YT, 'soapBottlePick'), fk(L(3) + .55, A, 0, YT, 'soapBottlePick'),                                    // bottle back on the table
    fk(L(3) + .9, A, 0, YT, 'soapJugPick'), fk(L(3) + 1.1, A, 0, YT, 'soapJugPick'),                                       // picks up the jug
    fk(13.95, A, 0, YP, 'soapJugPour'),                                                                                       // turns to the pot with it
    fk(15.25, A, 0, YP, 'soapJugPour'), fk(15.55, A, 0, YT, 'soapJugPick'), fk(15.75, A, 0, YT, 'soapJugPick'),              // jug back on the table
    fk(16.1, A, 0, YP, 'soapStir'), fk(20.7, A, 0, YP, 'soapStir'),                                                           // 4-5 stirs
    fk(21.05, A, 0, YT, 'soapJugPick'), fk(21.25, A, 0, YT, 'soapJugPick'),                                                     // 6 lays the paddle on the table
    fk(21.5, A, -.3, YP, 'soapGrab'), fk(21.65, A, -.3, YP, 'soapGrab'), fk(21.95, A, 0, YP, 'soapCarry'),                    // grabs and lifts the pot
    fk(22.25, A, 0, YB, 'soapCarry'), fk(22.5, A, 0, YB, 'soapPourFwd'), fk(23.15, A, 0, YB, 'soapPourFwd'), fk(23.4, A, 0, YB, 'soapCarry'),
    fk(23.75, A, 0, YP, 'soapCarry'), fk(24.05, A, -.3, YP, 'soapGrab'), fk(24.3, A, -.3, YP, 'soapGrab'),                     // pot back on the stove
    fk(24.65, A, 0, YP, 'stand'), fk(26.9, A, 0, YP, 'stand'),
    fk(27.6, [-.42, .62], 0, null, 'stand', 'walk'), fk(28.55, [.78, .62], 0, null, 'stand', 'walk'), fk(29.45, D8, 0, YB, 'stand', 'walk'),     // walks to the rack
    fk(29.85, D8, 0, YB, 'soapBarPick'), fk(30.1, D8, 0, YB, 'soapBarPick'), fk(30.4, D8, 0, YB, 'stand'), fk(30.85, D8, 0, 0, 'soapBarShow'), fk(D + 1, D8, 0, 0, 'soapBarShow')] } };

// ---------- props (after the farmer: they ride his palms) ----------
const stove = obj('stove', 'soap_stove', [0, 0, 0], { cyl: [.6, -.72], flameK: [[0, 1], [T.heat4, 1], [T.heat4 + .5, 1.35], [L(4), 1.35], [L(5), 1.1]] });
const potK = { stateK: [[0, 0], [14.7, 0], [15.6, .32], [L(4) + .2, .34], [T.paste5 - .1, 1]], levelK: [[0, .14], [14.7, .14], [15.4, .19], [22.7, .19], [23.05, .07]],
  cloudK: [[0, 0], [14.7, 0], [15.5, .7], [16.6, 1]], bubK: [[0, .45], [T.heat4, .45], [T.heat4 + .6, 1], [L(4), .9], [21.3, .6], [22.6, 0]],
  steamK: [[0, .55], [T.heat4 + .5, .8], [16.6, .8], [17.2, .45], [22.6, .45], [24, .3]], stirK: [[0, 0], [16.1, 0], [16.4, 1], [20.8, 1], [21, 0]] };
const pot = obj('pot', 'soap_pot', [0, 0, 0], { ...potK, by: 'farmer', at: [[0, 'stove'], [21.6, 'hands'], [24.2, 'stove']], tiltK: [[0, 0], [22.5, 0], [22.8, .7], [23.05, .7], [23.35, 0]],
  pourK: [[0, 0], [22.65, 0], [22.72, 1], [23.0, 1], [23.1, 0]] });
const paddle = obj('paddle', 'soap_paddle', [0, 0, 0], { by: 'farmer', at: [[0, 'lean'], [16.0, 'hands'], [21.1, PAD_T]], coatK: [[0, 0], [16.2, 0], [17.5, .5], [20.5, 1]] });
const jug = obj('jug', 'soap_jug', [0, 0, 0], { by: 'farmer', link: 'jug', at: [[0, JUG], [L(3) + 1.0, 'R'], [15.6, JUG]], levelK: [[0, .55], [bp + 1.05, .55], [L(3) - .3, .72], [14.6, .72], [15.2, .04]],
  pourK: [[0, 0], [14.35, 0], [14.8, 1], [15.0, 1], [15.25, 0]], warmK: [[0, 0], [11.8, 0], [12.4, 1], [14.3, 1], [14.6, 0]] });
const bottle = obj('bottle', 'soap_bottle', [0, 0, 0], { by: 'farmer', target: 'jug', at: [[0, BOT], [bp + .2, 'R'], [L(3) + .45, BOT]], capOffK: [[0, 0], [bp + .45, 0], [bp + .46, 1]],
  capRest: CAPR, pourK: [[0, 0], [bp + .75, 0], [bp + 1.1, 1], [L(3) - .35, 1], [L(3) - .1, 0]], levelK: [[0, .8], [bp + 1.05, .8], [L(3) - .35, .32]] });
const table = obj('table', 'soap_table', [TBL[0], 0, TBL[1]], { w: .55, d: .95, h: .75, gloves: [[.05, .28, .4], [.17, .32, -.3]], glovesOff: [g1, g2], cloth: [-.17, -.3] });
const bench = obj('bench', 'soap_table', [BEN[0], 0, BEN[1]], { w: .8, d: .45, h: .5, shelf: false, tint: '#7d5f40' });
const mould = obj('mould', 'soap_mould', [BEN[0], 0, -.86], { base: .5, fillK: [[0, 0], [22.7, 0], [23.1, 1]], setK: [[0, 0], [23.4, 0], [24.4, 1]], sweepK: [[0, 0], [23.5, 0], [24.5, 2]] });
const rack = obj('rack', 'soap_rack', [RACK[0], 0, RACK[1]], { by: 'farmer', hero: [2, .133], pick: [2, -.4], hardenK: [[0, 0], [26.3, 0], [29.2, 1]], dropK: [[0, 1], [27.0, 1], [29.4, 0]],
  evapK: [[0, 0], [27.0, 0], [27.4, 1], [29.0, 1], [29.6, 0]], sweepK: [[0, 0], [26.2, 0], [28.4, 3]], pickAt: [[0, 'shelf'], [30.0, 'R']] });

// ---------- the courtyard around it ----------
const world = [obj('yard', 'soap_yard', [-.2, 0, -2.25], { len: 6.4, h: 2.3, side: 3.4 }), stove, table, bench, rack];
[[-7.5, -7.5, 8.5], [8.0, -6.8, 8]].forEach(([x, z, h], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${1 + i}`, x, z, h, { rotY: i * 1.9, params: { sway: .01, ph: i } })));
[[-3.0, -2.0, .9, 'nature_pack/Bush_1'], [3.3, -2.1, 1.0, 'nature_pack/Bush_2'], [2.6, 1.6, .6, 'ph/shrub_02'], [-2.6, 2.2, .55, 'ph/shrub_01'], [2.4, -1.8, .75, 'ph/Barrel_01']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: m.includes('Barrel') ? 0 : .015, ph: i * 2 } })));
for (let i = 0, n = 0; i < 400 && n < 26; i++) { const x = -6 + R() * 12, z = 2.0 + R() * 4.0; world.push(glb('gr' + n, ['nature_pack/Grass', 'nature_pack/Grass_2', 'nature_pack/Grass_Short'][n % 3], x, z, .25 + R() * .2, { rotY: R() * 6, params: { sway: .03, ph: n } })); n++; }

// ---------- beats (continuous camera; one action each; 9:16 framing: pot + flames 1.2-1.5 m, hands 1.0 m, bar .5 m, person 3-4 m) ----------
const beats = [
  // 1 hook: steaming pot of golden oil on the blue flames (ring on the pot)
  { t: 0, add: [farmer, pot, paddle, jug, bottle, mould, ...world, stk('ring1', 'circle_ring', [0, .57, 0], .42, { delay: .25 })],
    camera: { target: [0, .42, .02], dist: 1.5, elev: .62, az: .35, zoom: 'in' } },
  //   ... oil and soda: pull out to the table, the closed bottle and the jug beside the pot
  { t: T.soda1, remove: ['ring1'], camera: { target: [-.5, .65, -.1], dist: 3.2, elev: .28, az: .55 } },
  // 2 the oil from above (shimmer, small bubbles)
  { t: L(1), camera: { target: [0, .36, 0], dist: 1.0, elev: 1.15, az: .45 } },
  //   ... caustic soda: the closed bottle (cross, this beat only)
  //   ... in water: the jug of water beside it (water drop, delayed to the word)
  { t: T.soda2, add: [stk('x2', 'cross', [BOT[0], 1.13, BOT[2]], .13, { delay: .1, pulse: true }), stk('wd2', 'water_drop', [JUG[0], 1.07, JUG[2]], .1, { delay: T.water2 - T.soda2 })],
    camera: { target: [-.935, .9, -.24], dist: 1.05, elev: .22, az: -1.15 } },
  //   ... and turns into soap: the cured bars on the rack (check)
  { t: T.soap2, remove: ['x2', 'wd2'], add: [stk('ok2', 'check', [RACK[0], 1.5, RACK[1] + .2], .15, { delay: T.soapW2 - T.soap2 })], camera: { target: [RACK[0], .95, RACK[1]], dist: 1.9, elev: .18, az: .12 } },
  // 3 but the soda is dangerous: the farmer turns to the table and looks at the bottle
  { t: L(2), remove: ['ok2'], camera: { target: [-.8, 1.0, -.1], dist: 2.6, elev: .2, az: -.85 } },
  //   ... the hand must be in a glove: both gloves slide on (check)
  { t: T.hand3, add: [stk('ok3', 'check', [-.95, 1.32, .05], .13, { delay: T.glove3 - T.hand3 + .1 })], camera: { target: [-.88, 1.02, -.05], dist: 1.05, elev: .14, az: -1.05 } },
  //   ... water added with care: cap off, slow pour of the bottle into the jug (check)
  { t: T.water3, remove: ['ok3'], add: [stk('ok3b', 'check', [-.98, 1.3, -.02], .12, { delay: T.care3 - T.water3 })], camera: { target: [-.94, 1.0, -.16], dist: 1.3, elev: .14, az: -1.3 } },
  // 4 the farmer heats the oil: the flames rise under the pot (fire)
  { t: L(3), remove: ['ok3b'], add: [stk('fire4', 'fire', [.3, .3, .22], .12, { delay: T.heat4 - L(3) })], camera: { target: [0, .3, .05], dist: 1.45, elev: .1, az: .55 } },
  //   ... then adds the solution: the jug pours into the hot oil, a milky cloud spreads
  { t: T.add4, remove: ['fire4'], camera: { target: [-.05, .5, 0], dist: 1.55, elev: .5, az: .95 } },
  //   ... and stirs slowly (arrows cycle)
  { t: T.stir4, add: [stk('cyc4', 'arrows_cycle', [.2, .9, .12], .18, { delay: .45 })], camera: { target: [-.25, .78, 0], dist: 2.4, elev: .22, az: 1.0 } },
  // 5 the mixture thickens little by little: close from above, the paddle trails in the cream
  { t: L(4), remove: ['cyc4'], camera: { target: [0, .42, 0], dist: .9, elev: 1.0, az: .65 } },
  //   ... (the camera arcs while it thickens)
  { t: T.slow5, camera: { target: [0, .43, 0], dist: .8, elev: .85, az: 1.35 } },
  //   ... like a soft dough: low glancing look at the glossy paste (sparkles)
  { t: T.paste5, add: [stk('sp5', 'sparkles', [.08, .55, .1], .12, { delay: .25 })], camera: { target: [0, .45, 0], dist: .8, elev: .7, az: 1.8 } },
  // 6 then it is poured into a mould: he lays the paddle down, lifts the pot
  { t: L(5), remove: ['sp5'], camera: { target: [-.4, .8, -.35], dist: 2.8, elev: .3, az: .8 } },
  //   ... tips it: the paste pours into the mould (point down after the pour)
  { t: T.pour6 + .5, camera: { target: [-.55, .68, -.8], dist: 1.5, elev: .32, az: 1.3 } },
  //   ... and stays a while to set and dry: the mould in the sun, gloss going matte, day shadows pass
  { t: T.set6 - .15, add: [stk('pd6', 'point_down', [BEN[0], .78, -.86], .1, { delay: .1 })], camera: { target: [BEN[0], .6, -.86], dist: .82, elev: .55, az: 3.0 } },
  // 7 the strangest thing: a fresh bar on the rack (eyes)
  { t: L(6), remove: ['pd6'], add: [stk('eye7', 'eyes', [HERO[0] - .035, 1.065, HERO[2] + .03], .06, { delay: T.odd7 - L(6) + .1 })], camera: { target: [HERO[0], HERO[1] - .03, HERO[2]], dist: .55, elev: .25, az: .15 } },
  //   ... soap that sits more days: three day-shadows pass, it firms and pales
  { t: T.soap7, remove: ['eye7'], camera: { target: [HERO[0], HERO[1] - .03, HERO[2]], dist: .5, elev: .32, az: -.3, spin: .25 } },
  //   ... gets better (check)
  { t: T.better7, add: [stk('ok7', 'check', [HERO[0] + .03, 1.06, HERO[2] + .03], .055, { delay: .1 })], camera: { target: [HERO[0], HERO[1] - .03, HERO[2]], dist: .46, elev: .22, az: .3 } },
  //   ... because the water evaporates from it: the drops shrink and wisp away (water drop)
  { t: T.water7, remove: ['ok7'], add: [stk('wd7', 'water_drop', [HERO[0] + .03, 1.055, HERO[2] + .03], .05, { delay: .05 })], camera: { target: [HERO[0], HERO[1] - .02, HERO[2]], dist: .42, elev: .38, az: .05 } },
  // 8 CTA: he lifts a finished bar off the rack and shows it; thumbs-up; slow pull-out arc
  { t: L(7), remove: ['wd7'], camera: { target: [1.2, 1.05, -.75], dist: 2.4, elev: .14, az: .25 } },
  { t: T.like8 - .5, add: [stk('th8', 'thumbs_up', [0, 0, 0], .2, { delay: .5, ...fol('farmer', 'R', [.02, .2, 0]) })], camera: { target: [.9, 1.0, -.55], dist: 3.6, elev: .2, az: -.2, spin: .4, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'الصابون البلدي',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 16, d: 14, depth: 3.0 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 8, soilTint: [1.0, .94, .86], horizon: 'nile', cover: 'low',
    haze: .45, sunElev: 42, sunAz: 20, turbidity: 2.6, water: '#7f9a8f', waves: 0, foam: false, birds: 2, motes: .3, clouds: 12,
    // sound (this plan only, under the global caps): a quiet wind bed, a soft gas-ring rush, pours and the simmer
    sfxBeds: [{ cat: 'wind', idx: 0, gain: .025, fade: 1.5 }],
    sfxHiss: [{ start: 0, end: D, gain: .02, level: [[0, .8], [12.6, .8], [13.2, 1], [21, 1], [22, .8]] }],
    sfxCalls: [{ cat: 'water', idx: 0, times: [11.3, 14.45], dur: 1.0, gain: .035 }, { cat: 'bubbles', idx: 0, times: [16.3, 19.0], dur: 2.0, gain: .035 }] },
  style: { camEase: .6, captionY: .78, exposure: .86, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
