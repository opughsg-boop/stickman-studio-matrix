// "إزاي الحليب بيتحول لجبنة موتزاريلا؟!" (voice-over 2026-12-01, 8 lines, 32.0 s, one take). A village courtyard on a real-sky island:
// lime-washed walls, a cast-iron gas ring with a 0.5 m stainless pot of milk (side whey tap, bucket under it), a plank work table (glass of
// starter, amber rennet bottle, long curd knife, wooden paddle, a 0.4 m bowl of hot water, a steel tray of finished balls). Every spoken line is
// shown, never written (no digits, signs or labels); stickers are wordless:
//  1 hook: the milk steams on blue flames, the flames rise, a foam ring forms at the wall (ring on the milk)
//  2 heated: low look at the flames; the farmer takes the starter glass and pours it in (cream cloud spreads, sparkles), then stirs gently
//    with the paddle (both hands on it)
//  3 the knob turns, the flame drops; from above the milk splits into flecks and whey (cross, this beat only), then calms
//  4 he drips rennet from the amber bottle (drops, ripples); the milk sets into a wobbly curd with a whey ring at the wall (check)
//  5 he cuts the curd with the long knife (handle in his palm, blade inside the wall): 2 cm lines appear where the blade passes, both ways,
//    into cubes; the cuts fill with yellow-green whey, the tap opens and whey runs into the bucket (point down)
//  6 at the bowl of hot water he pulls the curd with both hands, it hangs into the water, he folds and stretches it (arrows cycle)
//  7 close-up: the curd stretches upward between his hands, smooth, white and glossy (sparkles)
//  8 CTA: he folds it into a ball, turns to us and holds it up on his palm (thumbs up); slow pull-out arc
// Step up vs the last render (cane_sugar, score 93; lesson: the hook beat must add a new action):
//  motion   - (1) palm-probe-fitted poses for every grab (knife strokes, stretch, dip, fold, show; errors under 8 mm) and a knife whose tip follows
//             the cut schedule while its handle stays in the palm; (2) a curd that keeps its volume: it thins and necks when pulled, sags into
//             the hot water, thickens when folded and closes into a ball; (3) liquids with weight: rennet drops fall at g and ring the surface,
//             the set curd jiggles and settles, whey arcs from the tap into the bucket
//  graphics - (1) a milk surface that changes state (skin swirls + foam ring -> flecks and whey cracks -> glossy set gel with a whey ring ->
//             2 cm cut grid with rounded cube faces -> whey-filled grooves); (2) brushed stainless pot, bowl and tray with heat tint, brass tap,
//             amber dropper bottle, glass starter cup; (3) curd material that goes from lumpy matte to stretched glossy fibres
//  realism  - (1) real sizes: pot 0.5 m x 0.34 m, glass 0.1 m, bottle 0.095 m, knife 0.5 m blade, bowl 0.4 m, bucket 0.24 m, balls 0.1-0.13 m,
//             table 0.75 m, farmer 1.75 m; (2) the real order: warm milk, starter, temperature held (flame down), rennet, clean set, cut,
//             whey drained, stretched in hot water, shaped; (3) 12 bigger shots (not 23), one new action each; no prop passes into another
//             (layout checked: knife, cups, paddle, bowl and tray each keep their own space)
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const PI = Math.PI, R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(41);
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params = {}, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const fol = (key, field, off) => ({ follow: [key, field, off] });
const L = i => W(i);

// ---------- key times (word starts); L(n) = start of spoken line n+1 ----------
const T = { heat2: W(1, 1), add2: W(1, 5), bact2: W(1, 9), acid2: W(1, 12), ctrl3: W(2, 3), if3: W(2, 7), split3: W(2, 10), add4: W(3, 2), enz4: W(3, 5),
  clot4: W(3, 8), cut5: W(4, 1), cube5: W(4, 2), whey5: W(4, 4), pull6: W(5, 6), soft6: W(5, 11), str7: W(6, 4), white7: W(6, 6), like8: W(7, 5) };

// ---------- layout (world metres): pot on the ring at the origin; the farmer works at A (pot to +x, table to -x) and A2 (the bowl) ----------
const A = [-.55, 0], A2 = [-.55, .15], YP = PI / 2, YT = -PI / 2, YK = -PI / 2 - .3;       // YK: turned toward the knife on the table
const CUP = [-.92, .75, -.32, 0], DROP = [-.86, .75, -.15, 0], KNIFE = [-.82, .775, -.415, PI], PAD = [-.87, .765, .4, PI];
const BOWL = [-1.15, .75, .15], TRAY = [-1.4, .75, -.15], TBL = [-1.2, 0];

// ---------- the farmer: track keys [t, x, y, z, yaw|null, pose, gait|null] ----------
const fk = (t, P, yaw, pose, gait = null) => [t, P[0], 0, P[1], yaw, pose, gait];
const strokes = [[17.85, 18.15, 'z', -.1, false, .13], [18.27, 18.57, 'z', .03, true, .1], [18.69, 18.99, 'z', .15, false, .1],
  [19.12, 19.42, 'x', -.1, false, .13], [19.52, 19.82, 'x', .03, false, .1], [19.92, 20.22, 'x', .15, false, .1]];
const strokeKeys = strokes.flatMap(([t0, t1, ax], i) => ax === 'z' ? [fk(t0, A, YP, i % 2 ? 'mozCutB' : 'mozCutA'), fk(t1, A, YP, i % 2 ? 'mozCutA' : 'mozCutB')] : [fk(t0, A, YP, 'mozPullF'), fk(t1, A, YP, 'mozPullN')]);
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 9, stirHz: .45,
  track: [fk(0, A, YP, 'stand'), fk(3.9, A, YP, 'stand'),
    fk(4.3, A, YT, 'stand'), fk(4.55, A, YT, 'soapBottlePick'), fk(4.7, A, YT, 'soapBottlePick'),                    // 2 takes the starter glass
    fk(5.05, A, YP, 'soapJugPour'), fk(5.95, A, YP, 'soapJugPour'),                                                  //   pours it in
    fk(6.2, A, YT, 'soapBottlePick'), fk(6.35, A, YT, 'soapBottlePick'), fk(6.55, A, YT, 'mozPadL'),                //   glass back, takes the paddle
    fk(6.95, A, YP, 'soapStir'), fk(8.0, A, YP, 'soapStir'), fk(8.3, A, YT, 'mozPadL'), fk(8.5, A, YT, 'mozPadL'),    //   stirs, lays it down
    fk(8.85, A, YP, 'stand'), fk(13.3, A, YP, 'stand'),
    fk(13.55, A, YT, 'soapJugPick'), fk(13.75, A, YT, 'soapJugPick'), fk(14.15, A, YP, 'soapJugPour'), fk(15.15, A, YP, 'soapJugPour'),   // 4 rennet
    fk(15.4, A, YT, 'soapJugPick'), fk(15.55, A, YT, 'soapJugPick'), fk(15.9, A, YP, 'stand'), fk(17.05, A, YP, 'stand'),
    fk(17.22, A, YK, 'soapBottlePick'), fk(17.36, A, YK, 'soapBottlePick'), fk(17.5, A, YK, 'soapBarShow'),         // 5 takes the knife, lifts it
    fk(17.68, A, YP, 'soapBarShow'), fk(17.8, A, YP, 'mozCutA'),                                                     //   turns with it held high
    ...strokeKeys, fk(20.42, A, YP, 'soapBarShow'), fk(20.6, A, YK, 'soapBarShow'),                                   //   lifts it out, turns
    fk(20.75, A, YK, 'soapBottlePick'), fk(20.9, A, YK, 'soapBottlePick'), fk(21.0, A, YT, 'stand'),                  //   knife back on the table
    fk(21.3, A2, YT, 'stand', 'walk'), fk(21.5, A2, YT, 'mozDip'), fk(22.0, A2, YT, 'mozDip'),                        // 6 hands into the hot water
    fk(22.6, A2, YT, 'mozApart'), fk(23.05, A2, YT, 'mozDip'), fk(23.5, A2, YT, 'mozApart'), fk(23.95, A2, YT, 'mozTog'),
    fk(24.35, A2, YT, 'mozDip'), fk(24.8, A2, YT, 'mozApart'),
    fk(25.3, A2, YT, 'mozTog'), fk(25.95, A2, YT, 'mozVert'), fk(26.5, A2, YT, 'mozTog'), fk(27.1, A2, YT, 'mozVert'), fk(27.9, A2, YT, 'mozVert'),  // 7
    fk(28.5, A2, YT, 'mozTog'), fk(29.0, A2, YT, 'mozTog'), fk(29.5, A2, 0, 'mozTog'), fk(29.85, A2, 0, 'mozShow'), fk(D + 1, A2, 0, 'mozShow')] } };   // 8

// ---------- props (after the farmer: they read his palms; the bowl before the curd) ----------
const stove = obj('stove', 'soap_stove', [0, 0, 0], { cyl: [.6, -.72], flameK: [[0, .9], [.4, .9], [1.2, 1.3], [T.ctrl3, 1.3], [T.ctrl3 + .55, .5], [L(3), .55]], knobK: [[0, 0], [T.ctrl3 - .2, 0], [T.ctrl3 + .35, -1.2]] });
const pot = obj('pot', 'moz_pot', [0, 0, 0], { tapA: .95, setT: 16.2, levelK: [[0, .22]], steamK: [[0, .45], [1.4, .8], [T.ctrl3 + .6, .55]], foamK: [[0, 0], [.5, 0], [2.2, .8], [5.0, .8], [5.6, .3], [8.6, 0]],
  cloudK: [[0, 0], [5.2, 0], [5.5, .25], [7.6, 1], [8.4, .6], [9.2, 0]], cloudAt: [-.1, 0], crackK: [[0, 0], [T.if3 - .05, 0], [T.split3 + .25, 1], [12.75, 1], [13.35, 0]],
  setK: [[0, 0], [15.25, 0], [16.6, 1]], strokes, wheyK: [[0, 0], [19.25, 0], [20.7, 1]], tapK: [[0, 0], [T.whey5 + .05, 0], [T.whey5 + .25, 1], [21.4, 1], [21.6, 0]],
  bucketK: [[0, .04], [19.55, .04], [21.5, .55]] });
const cup = obj('cup', 'moz_cup', [0, 0, 0], { kind: 'cup', by: 'farmer', link: 'cup', at: [[0, CUP], [4.6, 'R'], [6.25, CUP]], pourK: [[0, 0], [5.1, 0], [5.35, 1], [5.8, 1], [6.0, 0]],
  levelK: [[0, .7], [5.35, .7], [5.85, .06]] });
const dropper = obj('dropper', 'moz_cup', [0, 0, 0], { kind: 'dropper', by: 'farmer', link: 'drop', at: [[0, DROP], [13.65, 'R'], [15.45, DROP]], pourK: [[0, 0], [14.25, 0], [14.45, 1], [15.05, 1], [15.2, 0]],
  levelK: [[0, .75], [14.45, .75], [15.1, .55]] });
const knife = obj('knife', 'moz_knife', [0, 0, 0], { by: 'farmer', at: [[0, KNIFE], [17.28, 'R'], [20.8, KNIFE]] });
const paddle = obj('paddle', 'soap_paddle', [0, 0, 0], { by: 'farmer', at: [[0, PAD], [6.6, 'hands'], [8.35, PAD]] });
const bowl = obj('bowl', 'moz_bowl', [0, 0, 0], { at: BOWL, steamK: [[0, .6], [21, .9]] });
const curd = obj('curd', 'moz_curd', [0, 0, 0], { by: 'farmer', at: [[0, 'bowl'], [21.55, 'hands'], [28.55, 'ball'], [29.45, 'R']], smoothK: [[0, 0], [21.6, 0], [24.9, .85], [27.2, 1]] });
const tray = obj('tray', 'moz_tray', [TRAY[0], TRAY[1], TRAY[2]], {});
const table = obj('table', 'soap_table', [TBL[0], 0, TBL[1]], { w: .8, d: 1.1, h: .75 });

// ---------- courtyard ----------
const world = [obj('yard', 'soap_yard', [-.2, 0, -2.25], { len: 6.4, h: 2.3, side: 3.4 }), stove, table, tray];
[[-7.5, -7.5, 8.5], [8.0, -6.8, 8]].forEach(([x, z, h], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${1 + i}`, x, z, h, { rotY: i * 1.9, params: { sway: .01, ph: i } })));
[[-3.0, -2.0, .9, 'nature_pack/Bush_1'], [3.3, -2.1, 1.0, 'nature_pack/Bush_2'], [2.6, 1.6, .6, 'ph/shrub_02'], [-2.6, 2.2, .55, 'ph/shrub_01']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
for (let n = 0; n < 24; n++) { const x = -6 + R() * 12, z = 2.0 + R() * 4.0; world.push(glb('gr' + n, ['nature_pack/Grass', 'nature_pack/Grass_2', 'nature_pack/Grass_Short'][n % 3], x, z, .25 + R() * .2, { rotY: R() * 6, params: { sway: .03, ph: n } })); }

// ---------- beats: 12 shots, continuous camera, one new action each (9:16: pot 1.2-1.5 m, hands 0.9-1.2 m, person 2-3.5 m) ----------
const beats = [
  // 1 hook: steaming milk on rising blue flames, a foam ring forms (ring on the milk)
  { t: 0, add: [farmer, pot, cup, dropper, knife, paddle, bowl, curd, ...world, stk('ring1', 'circle_ring', [0, .455, 0], .4, { delay: .2 })],
    camera: { target: [0, .42, .02], dist: 1.45, elev: .6, az: .45, zoom: 'in' } },
  // 2 the milk is heated: low look at the flames, then he takes the starter glass and pours it in
  { t: L(1), remove: ['ring1'], camera: { target: [0, .3, .05], dist: 1.35, elev: .16, az: .9 } },
  //   ... beneficial bacteria: the cream cloud spreads (sparkles); he stirs gently with the paddle
  { t: T.add2 + .15, add: [stk('sp2', 'sparkles', [-.05, .5, .02], .12, { delay: T.bact2 - T.add2 - .15 })], camera: { target: [-.14, .58, 0], dist: 1.45, elev: .6, az: .65 } },
  // 3 the heat must be controlled: the knob turns, the flame drops
  { t: L(2), remove: ['sp2'], camera: { target: [.12, .14, .03], dist: 1.0, elev: .22, az: 1.3, zoom: 'in' } },
  //   ... if it rises the milk splits: from above, flecks and whey cracks (cross, this beat only)
  { t: T.if3 - .3, add: [stk('x3', 'cross', [0, .56, 0], .1, { delay: T.split3 - T.if3 + .3, pulse: true })], camera: { target: [0, .44, 0], dist: .95, elev: 1.05, az: .4 } },
  // 4 he adds the rennet: the amber bottle, drops falling and ringing the surface
  { t: L(3), remove: ['x3'], camera: { target: [-.15, .62, 0], dist: 1.25, elev: .35, az: 1.05 } },
  //   ... an enzyme that sets the milk in minutes: low glancing look, the gel wobbles, whey ring at the wall (check)
  { t: T.enz4, add: [stk('ok4', 'check', [0, .56, 0], .1, { delay: T.clot4 - T.enz4 + .1 })], camera: { target: [0, .45, 0], dist: 1.0, elev: .75, az: 1.0 } },
  // 5 the curd is cut into cubes: the long knife draws lines both ways
  { t: L(4), remove: ['ok4'], camera: { target: [-.05, .62, 0], dist: 1.35, elev: .6, az: 1.1 } },
  //   ... and the whey runs out: the tap opens into the bucket (point down)
  { t: T.whey5 - .3, add: [stk('pd5', 'point_down', [0, 0, 0], .08, { delay: .45, ...fol('moz', 'stream', [0, .11, 0]) })], camera: { target: [.24, .34, .18], dist: 1.2, elev: .3, az: 1.0 } },
  // 6 the mass goes into hot water and he stretches it by hand (arrows cycle)
  { t: L(5), remove: ['pd5'], add: [stk('cy6', 'arrows_cycle', [-1.0, 1.22, .15], .13, { delay: T.pull6 - L(5) + .1 })], camera: { target: [-1.0, .95, .15], dist: 1.8, elev: .15, az: -1.0 } },
  // 7 close-up: it stretches upward, smooth white and glossy (sparkles)
  { t: L(6), remove: ['cy6'], add: [stk('sp7', 'sparkles', [0, 0, 0], .07, { delay: T.white7 - L(6), ...fol('moz', 'curd', [-.05, .06, .03]) })], camera: { target: [-.95, 1.05, .15], dist: .9, elev: .1, az: -1.35 } },
  // 8 CTA: he folds it into a ball, turns to us and holds it up; thumbs-up; slow pull-out arc
  { t: L(7), remove: ['sp7'], add: [stk('th8', 'thumbs_up', [0, 0, 0], .16, { delay: T.like8 - L(7) - .15, ...fol('farmer', 'R', [-.2, .1, .05]) })],
    camera: { target: [-.62, 1.12, .3], dist: 2.4, elev: .14, az: .12, spin: .35, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'جبنة موتزاريلا',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 16, d: 14, depth: 3.0 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 8, soilTint: [1.0, .94, .86], horizon: 'nile', cover: 'low',
    haze: .45, sunElev: 42, sunAz: 20, turbidity: 2.6, water: '#7f9a8f', waves: 0, foam: false, birds: 2, motes: .3, clouds: 12,
    // sound (this plan only, under the global caps): a quiet courtyard bed, the soft gas-ring rush (lower when the flame is turned down), pours, whey, hot water
    sfxBeds: [{ cat: 'wind', idx: 0, gain: .02, fade: 1.5 }],
    sfxHiss: [{ start: 0, end: D, gain: .02, level: [[0, .85], [1.2, 1], [T.ctrl3, 1], [T.ctrl3 + .6, .55], [21, .5]] }],
    sfxCalls: [{ cat: 'water', idx: 0, times: [5.3, 19.6], dur: 1.2, gain: .03 }, { cat: 'bubbles', idx: 0, times: [21.6], dur: 1.6, gain: .03 }] },
  style: { camEase: .6, captionY: .78, exposure: .86, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
