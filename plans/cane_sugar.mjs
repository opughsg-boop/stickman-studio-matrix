// "إزاي قصب السكر بيتحول للسكر اللي في بيتنا؟!" (voice-over 2026-11-30, 10 lines, 45.6 s, one take). A real-sky island: a cane field with a
// cutter (Farmer 1.75 m), a dirt road where a loaded cane truck drives off behind the factory, then an open-air sugar factory on a concrete
// pad in front of a corrugated wall and a brick chimney, left to right in process order: waiting cane stack -> three-roller mill -> clarifier
// -> three evaporator bodies + syrup vat -> vacuum pan -> centrifuge -> bagging hopper (Worker 1.75 m) and a molasses drum + feed trough
// where a cow eats. Every spoken line is shown, never written (no digits, signs or labels); stickers are wordless:
//  1 hook: the cutter's right hand grips one stalk and pulls it toward him (it pivots on its root; ring on the stalk)
//  2 he chops the base with the machete in his left hand (chips fly, the stalk comes free, he lifts it); the loaded truck drives off behind
//    the factory (check on the load)
//  3 the waiting cut stack in the sun: the cut ends go sour-brown and froth (cross on the stack only)
//  4 cane slides along the chute into the nip of three turning rollers (it stops at the nip, never through a roller), bagasse leaves the far
//    side, juice runs off the bottom rollers into the steel trough (point down on the juice, check)
//  5 the clarifier: murky juice steams, a milky lime dose drips in, grey froth rises and the skimmer arm sweeps it into the gutter; the juice
//    turns clear gold (sparkles)
//  6 three tall evaporator bodies steam; their sight glasses go pale -> amber -> golden; thick syrup pours into the vat (arrows cycle)
//  7 the vacuum pan sight window (lit by its lamp): syrup boils, crystals form and glint on the surface (sparkles)
//  8 the centrifuge basket spins up: the massecuite climbs the wall, dark molasses is flung out and drains, the cake turns white (point down
//    on the molasses); white sugar pours from the hopper into the sack the worker holds open, it fills (check)
//  9 molasses pours into a drum; a cow walks up and eats the molasses-soaked feed in the trough (thumbs up)
// 10 CTA: the worker, the full tied sack beside him (his left hand on its neck), picks a cane stalk off the rest and stands it up; thumbs-up;
//    slow pull-out arc
// Step up vs the last render (soap_pot, score 34: 23 small beats, gloves unreadable at phone size):
//  motion   - (1) the pulled stalk pivots on its own root toward the palm and rides the palm after the cut (contact by construction);
//             (2) machinery that moves for a reason: rollers counter-rotate so the nip draws cane in, the centrifuge spins up with a 1.2 s
//             ramp and the molasses only flies once it is fast, the skimmer arm sweeps froth it actually passes; (3) a library cow that walks
//             at a foot-locked pace (path phase solved so it starts and arrives on the beat) then plays its own Eating clip
//  graphics - (1) a new sugar pack: grooved steel rollers, perforated basket, lit sight windows, steel streaks, corrugated wall, brick
//             chimney with smoke; (2) liquids that change state: murky green juice -> clear gold -> amber syrup -> grainy massecuite ->
//             white cake, dark molasses film and streams; (3) instanced cane loads and stacks with cut ends that sour and froth
//  realism  - (1) real sizes: stalks 2.4 m x 2.8 cm with nodes every 17 cm, truck 7.2 m with cane to 3.3 m, rollers 0.9 m x 0.46 m,
//             clarifier 1.3 x 1.5 m, evaporators 3.3 m, pan 1.6 m, basket 1.0 m, 50 kg sack 0.8 m, drum 0.88 m, people 1.75 m, cow 1.45 m;
//             (2) the real order of a cane factory (mill, liming + clarifying, multiple-effect evaporation, vacuum pan, centrifuge, bagging,
//             molasses as feed); (3) 13 bigger shots (not 23), one new action each, subject large in frame; nothing overlaps (layout checked)
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const PI = Math.PI, R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(37);
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params = {}, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const fol = (key, field, off) => ({ follow: [key, field, off] });
const L = i => W(i);

// ---------- key times (word starts); L(n) = start of spoken line n+1 ----------
const T = { cut2: W(1, 1), move2: W(1, 4), sweet2: W(1, 8), because3: W(2, 6), ferm3: W(2, 8), fac4: W(3, 1), juice4: W(3, 7), down4: W(3, 9), heat5: W(4, 5), add5: W(4, 6),
  dirt5: W(4, 10), conc6: W(5, 2), heat6: W(5, 6), syrup6: W(5, 10), vac7: W(6, 4), cryst7: W(6, 7), sep8: W(7, 2), mol8: W(7, 5), cent8: W(7, 8), sugar8: W(7, 9), pack8: W(7, 11),
  odd9: W(8, 0), mol9: W(8, 2), sold9: W(8, 7), anim9: W(8, 9), like10: W(9, 5) };

// ---------- layout (world metres) ----------
const F = [-5.6, 0], YF = -PI / 2;                     // cutter at the field edge, facing the field (-x)
const ROOT = [-5.97, 0, 0];                            // hook stalk root = the right palm of soapBarPick (0, .99, .37) seen from F at yaw -pi/2
const B = [13.9, .55], C = [14.1, 1.0];                // worker: bagging spot (faces -z) and CTA spot (faces +z)
const COW_A = 11.0, COW_Z = 2.6, TROUGH = [12.25, 2.6]; // cow eats with its head 1.25 m ahead of its centre

// ---------- the cutter: track keys [t, x, y, z, yaw|null, pose, gait|null, ease] ----------
const fk = (t, P, y, yaw, pose, gait = null, ease = null) => [t, P[0], y, P[1], yaw, pose, gait, ease];
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 7,
  track: [fk(0, F, 0, YF, 'stand'), fk(.45, F, 0, YF, 'soapBarPick'), fk(.62, F, 0, YF, 'soapBarPick'), fk(1.35, F, 0, YF, 'sgPull'), fk(3.12, F, 0, YF, 'sgPull'),
    fk(3.38, F, -.04, YF, 'sgChopUp'), fk(3.62, F, -.14, YF, 'sgChopDn', null, 'in'), fk(3.9, F, -.14, YF, 'sgChopDn'), fk(4.4, F, 0, YF, 'soapBarShow'), fk(6.0, F, 0, YF, 'soapBarShow'),
    fk(6.45, F, 0, -2.7, 'soapBarPick'), fk(6.8, F, 0, -2.7, 'stand'), fk(D + 1, F, 0, -2.7, 'stand')] } };
// ---------- the factory worker ----------
const worker = { id: 'worker', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Worker', height: 1.75, link: 'worker', seed: 3,
  track: [fk(0, B, 0, PI, 'carry'), fk(36.9, B, 0, PI, 'carry'), fk(37.95, C, 0, 0, 'carry', 'walk'), fk(38.15, C, 0, 0, 'carry'), fk(38.65, C, 0, 0, 'stand'), fk(41.95, C, 0, 0, 'stand'),
    fk(42.3, C, 0, 0, 'soapBarPick'), fk(42.5, C, 0, 0, 'soapBarPick'), fk(42.95, C, 0, 0, 'soapBarShow'), fk(D + 1, C, 0, 0, 'soapBarShow')] } };

// ---------- held and process props (after the people: they read the palms) ----------
const stalk = obj('stalk', 'sg_stalk', [0, 0, 0], { by: 'farmer', link: 'stalk', seed: 1411, cutT: T.cut2, cutAt: [ROOT[0], .06, ROOT[2]],
  keys: [[0, { root: ROOT, d: [.04, 1, .02] }], [.62, { root: ROOT, aim: 'R', blend: .3 }], [T.cut2, { hand: 'R', g: .46, d: [0, 1, -.1], blend: .25 }],
    [6.35, { p: [-5.15, .3, -1.35], d: [1, .03, .06], blend: .45 }]] });
const machete = obj('machete', 'sg_machete', [0, 0, 0], { by: 'farmer', hand: 'L' });
const stalk2 = obj('stalk2', 'sg_stalk', [0, 0, 0], { by: 'worker', link: 'stalk2', seed: 1417, keys: [[0, { root: [C[0], 0, 1.3], d: [0, 1, .1] }], [42.45, { hand: 'R', ground: true, blend: .4 }]] });
const sack = obj('sack', 'sg_sack', [0, 0, 0], { by: 'worker', keys: [[0, 'hold'], [38.3, 'neckL']], fillK: [[0, 0], [35.1, 0], [36.5, 1]], closeT: 37.3 });
const truck = obj('truck', 'sg_truck', [0, 0, 0], { posK: [[0, -14, -4], [T.move2 + .1, -14, -4], [8.3, 3, -4]] });
const fieldPile = obj('pile', 'sg_stack', [-5.0, 0, -1.4], { len: 2.4, w: .5, h: .26, seed: 1425, trashN: 5 });
const stack = obj('stack', 'sg_stack', [-.6, 0, 2.6], { len: 2.4, w: 1.3, h: .75, sourK: [[0, 0], [T.because3, 0], [T.ferm3 + .5, 1]], bubK: [[0, 0], [T.ferm3, 0], [T.ferm3 + .8, 1]] });
const mill = obj('mill', 'sg_mill', [1.6, 0, 0], { feedT: T.fac4, feedV: .22, juiceK: [[0, 0], [13.3, 0], [13.9, 1]], levelK: [[0, 0], [13.6, 0], [16.6, .85]] }, PI);
const clar = obj('clar', 'sg_clar', [3.9, 0, 0], { clearK: [[0, 0], [20.45, 0], [21.4, 1]], steamK: [[0, .3], [T.heat5, .3], [T.heat5 + .6, 1]],
  limeK: [[0, 0], [T.add5, 0], [T.add5 + .15, 1], [20.3, 1], [20.5, 0]], frothK: [[0, 0], [19.75, 0], [20.3, 1]], skimK: [[0, 0], [20.4, 0], [21.5, 1]] });
const evap = obj('evap', 'sg_evap', [6.9, 0, 0], { thickK: [[0, 0], [21.9, 0], [25.2, 1]], steamK: [[0, .7]], pourK: [[0, 0], [24.3, 0], [24.6, 1]], levelK: [[0, .05], [24.4, .05], [26.3, .6]] });
const pan = obj('pan', 'sg_pan', [10, 0, 0], { crystK: [[0, 0], [28.55, 0], [30.1, 1]] });
const centri = obj('centri', 'sg_centri', [12.2, 0, 0], { spinK: [[0, 0], [30.6, 0], [31.8, 14]], fillK: [[0, 1], [30.8, 1], [32.0, 0]],
  molK: [[0, 0], [31.6, 0], [32.2, 1], [34.8, 1], [35.4, .3]], whiteK: [[0, 0], [32.2, 0], [34.4, 1]] });
const bagger = obj('bagger', 'sg_bagger', [B[0], 0, 0], { spoutZ: .25, target: 'sack', streamK: [[0, 0], [35.0, 0], [35.2, 1], [36.4, 1], [36.6, 0]] });
const drum = obj('drum', 'sg_drum', [13.1, 0, 2.5], { pourK: [[0, 0], [36.95, 0], [37.25, 1], [39.6, 1], [39.9, 0]], levelK: [[0, .15], [37.2, .15], [39.8, .75]] });
const trough = obj('trough', 'sg_trough', [TROUGH[0], 0, TROUGH[1]], { len: 1.0, w: .5, h: .32 });
// cow: foot-locked walk (speed .35 sqrt(g h) = 1.334 m/s) whose path phase starts on the beat and arrives as the next beat begins
const COW_H = 1.48, V = .35 * Math.sqrt(9.81 * COW_H), tEat = 38.9, nOdd = (() => { let n = Math.round(tEat / 2); return n % 2 ? n : n + 1; })(), walkDur = tEat / nOdd, segL = V * walkDur;
const cow = { id: 'cow', type: 'glb', pos: [COW_A - segL, 0, COW_Z], anim: 'none', params: { model: 'animals_pack/Cow', height: COW_H, clip: 'Walk', footLock: true, path: [[COW_A - segL, COW_Z], [COW_A, COW_Z]] } };

// ---------- pipes, rest rail, factory wall, pad, field, greenery ----------
const pipe = (id, pts, r = .05) => obj(id, 'sg_pipe', [0, 0, 0], { pts, r });
const world = [obj('pad', 'sg_pad', [7.5, 0, -.2], { w: 16, d: 4.4 }), obj('wall', 'sg_wall', [7.5, 0, -2.25], { len: 15, h: 5.5, chX: 2.5, chimney: 20 }),
  obj('field', 'cane_field', [-8.6, 0, -.5], { w: 4, d: 4, count: 120, h: 2.6, seed: 13 }), fieldPile, stack, truck, mill, clar, evap, pan, centri, bagger, drum, trough,
  obj('rail', 'sg_rail', [C[0], 0, 1.42], { len: .6, h: 1.0 }),
  pipe('p1', [[2.6, .3, 0], [3.27, .3, 0]], .05), pipe('p2', [[4.53, .5, 0], [5.64, .5, 0]], .05), pipe('p3', [[8.62, .3, .1], [9.0, .3, .1], [9.0, .95, .1], [9.23, .95, .1]], .045),
  pipe('p4', [[10.78, .95, 0], [11.75, 1.2, 0]], .06), pipe('p5', [[13.1, 2.6, -2.15], [13.1, 2.6, 2.5], [13.1, 1.3, 2.5]], .045), pipe('p5s', [[13.1, 0, 1.0], [13.1, 2.56, 1.0]], .035),
  pipe('p6', [[12.2, .12, .98], [12.2, .05, 1.35]], .05)];
[[-14, -6.5, 8.5, 1], [17.5, -7.0, 9, 3], [-15.5, 6.0, 8, 2]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-3.2, -3.4, .8, 'ph/shrub_02'], [-12.3, 3.2, .9, 'ph/shrub_01'], [-3.5, 4.5, .6, 'ph/shrub_03'], [5.5, 4.2, .7, 'ph/shrub_01'], [17.3, 3.8, .8, 'ph/shrub_02'], [-1.8, -6.5, .5, 'ph/rock_07']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: m.includes('rock') ? 0 : .015, ph: i * 2 } })));
for (let i = 0, n = 0; i < 600 && n < 30; i++) { const x = -14 + R() * 33, z = 3.6 + R() * 5.4; if (x > 7.6 && x < 13.5 && z < 4.2) continue; if (Math.abs(x - 9.6) < 1.6 && z < 4) continue;
  world.push(glb('gr' + n, ['nature_pack/Grass', 'nature_pack/Grass_2', 'nature_pack/Grass_Short'][n % 3], x, z, .25 + R() * .2, { rotY: R() * 6, params: { sway: .03, ph: n } })); n++; }

// ---------- beats: 13 shots, continuous camera, one new action each (9:16: person 2.5-3.5 m, machine 2-3 m, plant 6-7 m) ----------
const beats = [
  // 1 hook: the hand grips one stalk and pulls it toward him (ring on the stalk)
  { t: 0, add: [farmer, worker, machete, stalk, stalk2, sack, ...world, stk('ring1', 'circle_ring', [ROOT[0], 1.45, ROOT[2]], .5, { delay: .3 })],
    camera: { target: [-5.95, 1.15, 0], dist: 2.7, elev: .1, az: -.3, zoom: 'in' } },
  // 2 cut in the field: the machete chops the base, the stalk comes free and is lifted
  { t: L(1), remove: ['ring1'], camera: { target: [-5.85, .62, .05], dist: 2.1, elev: .22, az: -.15 } },
  //   ... carried fast to the factory: the loaded truck drives off behind the factory wall (check on the load)
  { t: T.move2, add: [stk('ok2', 'check', [0, 0, 0], .45, { delay: T.sweet2 - T.move2, ...fol('truck', 'top', [0, .5, 0]) })], camera: { target: [-2.5, 1.9, -4], dist: 10, elev: .1, az: .5, zoom: 'out' } },
  // 3 it must be crushed the same day: the waiting stack sours and froths in the sun (cross on the stack only)
  { t: L(2), remove: ['ok2'], add: [stk('x3', 'cross', [-.1, 1.05, 2.6], .3, { delay: T.because3 - L(2), pulse: true })], camera: { target: [.25, .42, 2.6], dist: 2.6, elev: .2, az: 1.15, zoom: 'in' } },   // the sour, frothing cut ends face +x
  // 4 the factory crushes it between heavy rollers; the sweet juice runs down (point down on the juice, check)
  { t: L(3), remove: ['x3'], add: [stk('pd4', 'point_down', [1.85, .66, .5], .14, { delay: 15.2 - L(3) }), stk('ok4', 'check', [1.6, 1.8, .15], .18, { delay: T.down4 - L(3) + .05 })],
    camera: { target: [1.6, .9, .35], dist: 2.6, elev: .2, az: .55, zoom: 'in', spin: .15 } },
  // 5 the juice is heated, lime is added, the froth of dirt is skimmed off; clear juice (sparkles)
  { t: L(4), remove: ['pd4', 'ok4'], add: [stk('sp5', 'sparkles', [3.9, 1.45, .2], .2, { delay: 20.9 - L(4) })], camera: { target: [3.9, 1.25, 0], dist: 2.8, elev: .62, az: .3, spin: .2 } },
  // 6 concentrated with heat in the evaporators until thick syrup (arrows cycle on the steam)
  { t: L(5), remove: ['sp5'], add: [stk('cy6', 'arrows_cycle', [6.9, 3.7, .2], .45, { delay: T.heat6 - L(5) })], camera: { target: [7.2, 1.75, 0], dist: 6.4, elev: .12, az: .42 } },
  // 7 boiled in vacuum until sugar crystals form (sparkles)
  { t: L(6), remove: ['cy6'], add: [stk('sp7', 'sparkles', [10, 1.12, .82], .16, { delay: T.cryst7 - L(6) + .2 })], camera: { target: [10, 1.12, .62], dist: 2.3, elev: .16, az: .18, zoom: 'in' } },
  // 8 the centrifuge separates the crystals from the black molasses (point down on the molasses)
  { t: L(7), remove: ['sp7'], add: [stk('pd8', 'point_down', [12.2, .5, .98], .12, { delay: T.mol8 - L(7) })], camera: { target: [12.2, .7, .1], dist: 2.4, elev: .7, az: .3 } },
  //   ... the sugar is dried and bagged: white sugar pours into the sack the worker holds (check)
  { t: T.sugar8, remove: ['pd8'], add: [stk('ok8', 'check', [13.55, 1.3, .25], .14, { delay: T.pack8 - T.sugar8 + .1 })], camera: { target: [13.9, 1.05, .3], dist: 2.5, elev: .15, az: 1.15 } },
  // 9 the strangest thing: the molasses pours into a drum, a cow walks up to the trough
  { t: L(8) + .06, remove: ['ok8'], add: [cow], camera: { target: [11.9, .85, 2.5], dist: 7.2, elev: .16, az: .2 } },
  //   ... sold for animals: the cow eats the molasses feed (thumbs up)
  { t: tEat, modes: { cow: { clip: 'Eating', path: [[COW_A, COW_Z], [COW_A, COW_Z]], face: PI / 2 } }, add: [stk('th9', 'thumbs_up', [11.55, 1.75, 2.6], .3, { delay: T.sold9 - tEat })],
    camera: { target: [11.9, .8, 2.5], dist: 5.2, elev: .18, az: .35, zoom: 'in' } },
  // 10 CTA: the full sack at his side, he stands a cane stalk up; thumbs-up; slow pull-out arc
  { t: L(9), remove: ['th9'], add: [stk('th10', 'thumbs_up', [0, 0, 0], .26, { delay: T.like10 - L(9) - .2, ...fol('worker', 'beak', [-.35, .3, .1]) })],
    camera: { target: [14.2, 1.1, 1.0], dist: 3.3, elev: .22, az: .3, spin: -.4, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'قصب السكر',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 40, d: 20, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 10, soilTint: [1.0, .95, .88], horizon: 'nile', cover: false,
    haze: .4, sunElev: 42, sunAz: 25, turbidity: 2.6, water: '#7f9a8f', waves: 0, foam: false, birds: 2, motes: .25, clouds: 14,
    // sound (this plan only, under the global caps): a quiet wind bed, a low machinery hum in the factory, a truck engine hum, juice, boil, cow
    sfxBeds: [{ cat: 'wind', idx: 0, gain: .025, fade: 1.5 }],
    sfxHum: [{ start: T.move2, end: 8.4, gain: .02 }, { start: 11.6, end: 37.2, gain: .022 }],
    sfxCalls: [{ cat: 'water', idx: 0, times: [13.6], dur: 1.6, gain: .03 }, { cat: 'bubbles', idx: 0, times: [27.4], dur: 2.0, gain: .03 }, { cat: 'cow', idx: 0, times: [40.75], dur: 1.3, gain: .04 }] },
  style: { camEase: .6, captionY: .78, exposure: .9, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats, cow walk ' + walkDur.toFixed(2) + ' s over ' + segL.toFixed(2) + ' m');
