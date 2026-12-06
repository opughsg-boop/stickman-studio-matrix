// "عايز تعمل مزرعة نعام؟ هات نعامة، وحطها في حوش البيت." (user's own voice, 2026-12-06, 17 lines, 55.4 s). Build-it-from-scratch chain on env.ground:'village_road'.
// 1 a male ostrich in a village house yard  2 it runs and knocks the palm-rib fence down (cross)  3 it races a car on the side street and wins
// 4 a 2.2 m galvanised fence with a smooth welded mesh rises (a 1.75 m worker beside it, check)  5 it pecks a shiny nail out of scattered nails + wire and swallows it (bulge runs down the neck, cross)
// 6 no teeth (tooth + cross): its flank opens on the gizzard, stones grind the food, the nail among them  7 the worker sweeps the floor, a tray of small clean gravel (check)
// 8 a heavy foot lands on an egg, it cracks (cross)  9 the worker lowers an egg into a soft sand nest (check)  10 the egg cools blue (hourglass, cross)
// 11 an incubator: the worker sets the egg in, the door shuts, the trays tilt by themselves (check)  12 night: chicks shiver on a wet floor (cross)
// 13 a brooder ring, three red heat lamps, the floor dries, the chicks walk under the lamps (check)  14 an adult kicks: the steel bucket flies (bone, cross)
// 15 races + a sliding gate worked from the worker alley: the worker opens it by a lever and walks the other way, mesh between them (check)
// 16 the modern farm, camera rises (yard, pen, races, shed)  17 CTA: the male booms, the worker waves.
// Step up (#51, Nx rule = 51 is impractical literally; we take the cane_juice weak points + 5 per area):
//  motion  - (1) new procedural ostrich: IK legs with feet planted during stance (no sliding), high-stepping swing, run with an aerial phase + spread wings,
//            (2) Bezier neck that can never detach from the head, (3) peck / swallow (bulge down the neck) / kick (anticipation, thrust, recovery) / boom,
//            (4) egg rides the worker's palms (contact by construction), (5) lever reach follows the moving lever tip (cjReach lk target).
//  camera  - chase camera on the race (fly target), every inside-pen camera kept inside the pen (no mesh in front), the pile/litter shots from above (elev .3-.5).
//  graphics- feather-card plumage (soft barbs), scaled tarsus, two-toed feet, gizzard window (clip box), clear glass (opacity .1), red heat lamps with warm pools.
//  realism - male 2.4 m / female 2.15 m beside a 1.75 m man, 2.2 m fence, 15 cm eggs, 28 cm chicks, 4.4 m sedan, real recorded SFX.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const L = i => W(i), PI = Math.PI;
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0, anim = 'none', delay = 0) => ({ id, type, pos, rotY, params, anim, delay, dust: false });
const fol = (key, field, off) => ({ follow: [key, field, off] });
const K = (t, x, z, y, yaw, pose, gait) => [t, x, y, z, yaw, pose, gait];
const T = { hat: W(0, 4), hosh: W(0, 8), run1: W(1, 2), hit1: W(1, 3), fell1: W(1, 5), fast2: W(2, 5), car2: W(2, 7), strong2: W(2, 11), fence3: W(3, 1), man3: W(3, 5), mesh3: W(3, 6), smooth3: W(3, 7),
  swal4: W(4, 2), shiny4: W(4, 5), nail4: W(4, 6), wire4: W(4, 7), teeth5: W(5, 4), stone5: W(5, 6), grind5: W(5, 7), belly5: W(5, 10), diff5: W(5, 11),
  clean6: W(6, 1), leave6: W(6, 4), grav6: W(6, 6), egg7: W(7, 1), brk7: W(7, 2), legs7: W(7, 4), nest8: W(8, 2), egg8: W(8, 6), down8: W(8, 7), gent8: W(8, 8),
  warm9: W(9, 4), month9: W(9, 7), inc10: W(10, 1), heat10: W(10, 2), turn10: W(10, 4), chick11: W(11, 1), die11: W(11, 3), cold11: W(11, 5), night11: W(11, 6),
  brood12: W(12, 2), lamp12: W(12, 5), floor12: W(12, 6), dry12: W(12, 7), kick13: W(13, 3), kick13b: W(13, 4), brk13: W(13, 6), races14: W(14, 1), gates14: W(14, 2), work14: W(14, 3), face14: W(14, 9),
  farm15: W(15, 1), mod15: W(15, 2), hosh15: W(15, 7), cta: L(16) };

// ---------- layout (road along x at z 7; yard x -9.5..-2.5; pen x -1..11, z -10..0; races z 1.85..4.35; shed x 13..21.5, z -4.6..0.6) ----------
const YD = [-6, -1];                                        // yard holder (fence front at z .5, falling panel x -7..-5)
const PEN = [-1, 11, -10, 0], LIT = [4.5, -3.0], TRAY = [7.5, -4.72], NEST = [3.0, -7.3], INC = [15, -2.6], BRO = [18.5, -2.0], ZL = 2.6;
const CRUSH = [7.06, -6.36];                                  // tuned below with the foot probe (o2's planted left foot)

// ---------- the ostriches ----------
const os = (id, sex, track, o = {}) => obj(id, 'os_ostrich', [0, 0, 0], { sex, link: id, seed: id.length * 7 + id.charCodeAt(1), track, ...o });
const tK = T.kick13 - .05;
const o1 = os('o1', 'm', [
  [0, -6.2, -1.8, 'peck', .3], [1.1, -6.2, -1.8, 'idle'], [3.3, -6.2, -1.8, 'idle'], [4.15, -6.6, -3.0, 'idle'],        // yard: pecks, looks, steps back (run-up)
  [T.hit1, -6.0, .2, 'hiss'], [T.hit1 + .55, -6.0, .2, 'idle'], [6.5, -5.2, 3.6, 'idle'], [7.2, -4.0, 5.9, 'idle'],  // hits the fence, runs out over it
  [10.9, 36, 5.9, 'idle'], [10.92, 8.4, -.7, 'idle'], [11.5, 8.4, -.7, 'idle', -PI / 2], [14.2, 4.8, -.7, 'idle'],                     // race; inside the new fence, walks along it
  [15.4, LIT[0], LIT[1] - 1.0, 'idle'], [15.6, LIT[0], LIT[1] - 1.0, 'peck'], [16.9, LIT[0], LIT[1] - 1.0, 'swallow', 0], [18.3, LIT[0], LIT[1] - 1.0, 'idle', 0],             // pecks a nail, swallows it, gizzard
  [22.5, LIT[0], LIT[1] - 1.0, 'idle'], [23.5, TRAY[0], TRAY[1] - 1.05, 'idle'], [24.5, TRAY[0], TRAY[1] - 1.05, 'peck', 0],          // leaves the sweeping, pecks the gravel
  [25.9, TRAY[0], TRAY[1] - 1.05, 'idle'], [27.6, 2.0, -3.5, 'idle'], [28.5, 2.0, -3.5, 'peck'], [42.6, 2.0, -3.5, 'idle'],              // out of the egg / nest shots
  [43.7, 5.5, -6.0, 'idle', PI / 2], [tK, 5.5, -6.0, 'kick', PI / 2], [tK + 1.3, 5.5, -6.0, 'hiss', PI / 2], [45.6, 5.5, -6.0, 'idle'],  // the kick (strike ~tK + .62)
  [50, 4.5, -6.5, 'peck'], [D + 1, 4.5, -6.5, 'peck']], { swallowK: [[0, -1], [17.0, -1], [17.05, 0], [18.3, 1]], gizK: [[0, 0], [18.4, 0], [19.0, 1], [22.2, 1], [22.5, 0]], grindK: [[0, 0], [T.grind5, 0], [T.belly5 + .5, 1]] });
// female: walks across the eggs (one cracks under her foot), then pecks near the east fence
const o2 = os('o2', 'f', [[0, 5.0, -6.5, 'idle', PI / 2], [25.7, 5.0, -6.5, 'idle', PI / 2], [28.2, 10.0, -6.5, 'idle'], [29, 10.0, -6.5, 'peck'], [D + 1, 10.0, -6.5, 'peck']],
  { showK: [[0, 0], [22.3, 0], [22.35, 1]] });
// race male (in the lane from line 15; booms at the CTA) and a second female for the wide shot
const o3 = os('o3', 'm', [[0, 1.0, ZL, 'idle', PI / 2], [47.9, 1.0, ZL, 'idle'], [49.6, 7.0, ZL, 'idle'], [53.0, 7.0, ZL, 'idle'], [53.2, 7.0, ZL, 'boom', PI / 2], [D + 1, 7.0, ZL, 'boom']], { showK: [[0, 0], [45.2, 0], [45.25, 1]], height: 2.45 });
const o4 = os('o4', 'f', [[0, 1.5, -8.2, 'peck', 2.4], [49.5, 1.5, -8.2, 'peck'], [52, 3.2, -8.8, 'idle'], [D + 1, 3.2, -8.8, 'peck']], { showK: [[0, 0], [43, 0], [43.05, 1]] });

// ---------- props ----------
const yard = obj('yard', 'os_yard', [YD[0], 0, YD[1]], { fx: 3.5, fz: 1.5, hz: -3.2, fall: [-1, 1], fallK: [[0, 0], [T.hit1 - .02, 0], [T.hit1 + .55, 1]] });
const car = obj('car', 'os_car', [0, 0, 8.1], { lin: [7.0, 2, 10.9, 26], showK: [[0, 0], [6.6, 0], [6.65, 1], [11.6, 1], [11.65, 0]] });
const pen = obj('pen', 'os_pen', [0, 0, 0], { box: PEN, fenceK: [[0, 0], [T.fence3 - .1, 0], [T.fence3 + .8, 1]] });
const litter = obj('litter', 'os_litter', [0, 0, 0], { at: LIT, r: .85, n: 30, tray: TRAY, sweep: [3.2, 7.0], cleanK: [[0, 0], [22.6, 0], [24.0, 1]], gravelK: [[0, 0], [T.leave6, 0], [T.grav6 + .3, 1]],
  beakBy: 'o1', beakK: [[0, 0], [16.25, 0], [16.3, 1], [17.0, 1], [17.05, 0]], showK: [[0, 0], [14.4, 0], [14.45, 1]] });
const broom = obj('broom', 'pg_broom', [0, 0, 0], { carryBy: 'w', show: [22.3, 24.3], fwd: .62, stroke: .15, period: 1.0, sweepK: [[22.4, 0], [22.7, 1]] });
const eggA = obj('eggA', 'os_egg', [0, 0, 0], { pos: [CRUSH[0], 0, CRUSH[1]], rotY: .4, crackK: [[0, 0], [26.62, 0], [26.65, .3], [26.75, .6], [27.1, 1]], showK: [[0, 0], [25.0, 0], [25.05, 1], [L(9) + .3, 1], [L(9) + .35, 0]] });
const eggB = obj('eggB', 'os_egg', [0, 0, 0], { pos: [8.7, 0, -7.25], rotY: 1.2, showK: [[0, 0], [25.0, 0], [25.05, 1], [L(9) + .3, 1], [L(9) + .35, 0]] });
const eggC = obj('eggC', 'os_egg', [0, 0, 0], { pos: [7.2, 0, -7.4], rotY: 2.3, showK: [[0, 0], [25.0, 0], [25.05, 1], [L(9) + .3, 1], [L(9) + .35, 0]] });
const nest = obj('nest', 'os_nest', [NEST[0], 0, NEST[1]], { r: .62 }, 0, 'grow');
const egg2 = obj('egg2', 'os_egg', [0, 0, 0], { pos: [NEST[0], .01, NEST[1]], toPos: [NEST[0], .01, NEST[1]], toK: [[0, 1]], rotY: PI / 2, rideBy: 'w', rideK: [[0, 1], [T.egg8 + .05, 1], [T.gent8 + .3, 0]],
  coolK: [[0, 0], [T.warm9 - .1, 0], [T.month9 + .3, 1]], showK: [[0, 0], [25.6, 0], [25.65, 1], [L(10) + .6, 1], [L(10) + .65, 0]] });
const shed = { id: 'shed', type: 'custom', pos: [0, 0, 0], anim: 'grow', delay: 0, dust: false, params: { parts: [
  { shape: 'box', size: [8.9, .12, 5.6], pos: [17.25, 2.95, -2.0], color: '#b9bec1', rough: .5, metal: .6 },
  ...[13, 17.25, 21.5].flatMap(x => [-4.6, .6].map(z => ({ shape: 'cylinder', size: [.06, 2.95, .06], pos: [x, 1.475, z], color: '#8e969a', rough: .4, metal: .7 }))),
  { shape: 'box', size: [8.6, .03, 5.2], pos: [17.25, .015, -2.0], color: '#b4aea3', rough: .9 },
  { shape: 'box', size: [8.6, 2.4, .08], pos: [17.25, 1.2, -4.55], color: '#d9d2c3', rough: .9 }] } };
const inc = obj('inc', 'os_incubator', [INC[0], 0, INC[1]], { turnK: [[0, 0], [T.turn10 - .1, 0], [T.turn10 + .5, 1]], doorK: [[0, 0], [34.5, 0], [35.0, 1], [35.8, 1], [36.3, 0]] });
const egg3 = obj('egg3', 'os_egg', [0, 0, 0], { pos: [INC[0], .9, INC[1] + .3], toPos: [INC[0], .9, INC[1] + .3], toK: [[0, 1]], rotY: PI / 2, rideBy: 'w', rideK: [[0, 1], [35.1, 1], [35.6, 0]], warmK: [[0, 0], [35.6, 0], [36.2, 1]],
  showK: [[0, 0], [33.85, 0], [33.9, 1]] });
const bro = obj('bro', 'os_brooder', [BRO[0], 0, BRO[1]], { r: 1.3, ringK: [[0, 0], [40.3, 0], [40.9, 1]], barK: [[0, 0], [40.85, 0], [40.9, 1]], lampK: [[0, 0], [T.lamp12 - .15, 0], [T.lamp12 + .25, 1]],
  wetK: [[0, 1], [T.floor12 + .1, 1], [T.dry12 + .3, 0]], lamps: [[-.6, 0], [0, .3], [.6, -.15]] });
const chicks = obj('chicks', 'os_chicks', [0, 0, 0], { at: [BRO[0], BRO[1]], n: 11, spread: .75, lamps: [[BRO[0] - .6, BRO[1]], [BRO[0], BRO[1] + .3], [BRO[0] + .6, BRO[1] - .15]],
  shiverK: [[0, 0], [37.3, 0], [37.9, 1], [41.6, 1], [42.4, 0]], huddleK: [[0, 0], [38.3, 0], [39.2, 1], [41.4, 1], [42.0, 0]], warmK: [[0, 0], [41.7, 0], [42.9, 1]] });
const bucket = obj('bucket', 'os_bucket', [6.55, 0, -6.0], { hitT: tK + .6, to: [1.5, .5], showK: [[0, 0], [42.5, 0], [42.55, 1]] });
const races = obj('races', 'os_races', [0, 0, 0], { x: [0, 11], z: ZL, link: 'races', gates: [[4, [[0, 0], [47.2, 0], [47.9, 1]]], [8, [[0, 0]]]], showK: [[0, 0], [45.2, 0], [45.25, 1]] });

// ---------- the worker (Farmer 1.75 m) ----------
const w = { id: 'w', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'w', seed: 5,
  reach: [{ s: 'R', lk: ['races', 'h0'], pt: [4.25, 1.4, 3.4], k: [[0, 0], [46.7, 0], [47.1, 1], [48.0, 1], [48.3, 0]] }],
  track: [K(0, 6.5, .55, 0, 0, 'stand'), K(T.man3, 6.5, .55, 0, 0, 'stand'), K(T.man3 + .4, 6.5, .55, 0, 0, 'handsHips'), K(17.4, 6.5, .55, 0, 0, 'handsHips'),
    K(17.45, 2.6, -3.0, 0, PI / 2, 'holdBoth'), K(22.6, 2.6, -3.0, 0, PI / 2, 'holdBoth'), K(24.0, 6.4, -3.0, 0, PI / 2, 'holdBoth', 'walk'), K(24.3, 6.4, -3.0, 0, PI / 2, 'stand'),
    K(25.5, 1.2, -5.2, 0, null, 'carry', 'walk'), K(25.7, 1.2, -5.2, 0, PI * .8, 'carry'), K(28.8, NEST[0], NEST[1] + .4, 0, null, 'carry', 'walk'), K(29.0, NEST[0], NEST[1] + .4, 0, PI, 'carry'),
    K(29.6, NEST[0], NEST[1] + .4, -.55, PI, 'squatReach'), K(31.0, NEST[0], NEST[1] + .4, -.55, PI, 'squatReach'), K(31.5, NEST[0], NEST[1] + .4, 0, PI, 'stand'),
    K(32.8, 6.5, -5.6, 0, null, 'walk', 'walk'), K(33.8, 6.5, -5.6, 0, PI / 2, 'stand'), K(33.85, 16.0, 2.5, 0, PI, 'carry'), K(35.0, INC[0], INC[1] + .8, 0, null, 'carry', 'walk'), K(35.1, INC[0], INC[1] + .8, 0, PI, 'carry'),
    K(35.7, INC[0], INC[1] + .8, 0, PI, 'stand'), K(36.3, INC[0] + .3, INC[1] + 2.0, 0, null, 'walk', 'walk'), K(36.6, INC[0] + .3, INC[1] + 2.0, 0, .3, 'stand'),
    K(45.0, INC[0] + .3, INC[1] + 2.0, 0, .3, 'stand'), K(45.05, 4.3, ZL + 1.62, 0, PI, 'stand'), K(48.3, 4.3, ZL + 1.62, 0, PI, 'stand'), K(49.8, 1.2, ZL + 1.4, 0, null, 'walk', 'walk'),
    K(50.0, 1.2, ZL + 1.25, 0, -PI / 2, 'stand'), K(50.4, 1.2, ZL + 1.25, 0, -PI / 2, 'stand'), K(52.4, 5.3, ZL + 1.25, 0, null, 'walk', 'walk'), K(52.7, 5.3, ZL + 1.25, 0, 0, 'stand'),
    K(T.cta + .3, 5.3, ZL + 1.25, 0, 0, 'stand'), K(T.cta + .7, 5.3, ZL + 1.25, 0, 0, 'ctaWave'), K(D + 1, 5.3, ZL + 1.25, 0, 0, 'ctaWave')],
  hideK: [[0, 1], [11.6, 1], [11.65, 0], [14.5, 0], [14.55, 1], [22.25, 1], [22.3, 0]] } };

const beats = [
  // 1 want an ostrich farm? bring an ostrich and put it in the house yard
  { t: 0, add: [o1, o2, o3, o4, w, yard, pen, car, litter, eggA, eggB, eggC, egg2, races, bucket, stk('pd1', 'point_down', [-6.2, 2.95, -1.8], .16, { delay: T.hosh - .2 })],
    camera: { target: [-6.0, 1.25, -1.6], dist: 7.2, elev: .32, az: .1, zoom: 'in' } },
  // 2 but it ran... hit the fence and knocked it down (cross)
  { t: L(1), remove: ['pd1'], add: [stk('x2', 'cross', [-4.9, 1.7, .6], .16, { delay: T.fell1 - L(1) + .1, pulse: true })], camera: { target: [-6.0, 1.0, -.4], dist: 7.5, elev: .3, az: .45 } },
  // 3 because it runs faster than a car on a side street, and it is the strongest bird on land: chase camera along the road
  { t: L(2), remove: ['x2'], add: [stk('ar3', 'arrow_right', [0, 0, 0], .2, { delay: T.fast2 - L(2), ...fol('o1', 'head', [0, .5, 0]) }), stk('wow3', 'face_wow', [0, 0, 0], .2, { delay: T.strong2 - L(2), ...fol('o1', 'head', [0, .5, 0]) })],
    camera: { fly: { target: [[-4.5, 1.2, 6.6], [35, 1.2, 6.6]], dist: [10, 10], elev: [.17, .17], az: [-1.95, -1.95], blend: true } } },
  // 4 so you build a fence taller than a man, with a smooth mesh that does not hurt it (check)
  { t: L(3), remove: ['ar3', 'wow3'], add: [stk('ok4', 'check', [6.0, 2.75, .1], .2, { delay: T.smooth3 - L(3) + .2 })], camera: { target: [6.4, 1.25, -.3], dist: 6.2, elev: .1, az: .12 } },
  // 5 but it swallows anything shiny... nails and wire (cross)
  { t: L(4), remove: ['ok4'], add: [stk('x5', 'cross', [LIT[0] + .7, .8, LIT[1]], .1, { delay: T.wire4 - L(4) + .1, pulse: true })], camera: { target: [LIT[0], 1.2, LIT[1] - .45], dist: 4.0, elev: .2, az: 1.4 } },
  // 6 because it has no teeth: it swallows stones that grind the food inside its belly, and it can't tell (gizzard window)
  { t: L(5), remove: ['x5'], add: [stk('th6', 'tooth', [LIT[0] + .35, 2.55, LIT[1] - .6], .09, { delay: T.teeth5 - L(5) }), stk('xt6', 'cross', [LIT[0] + .35, 2.55, LIT[1] - .6], .12, { delay: T.teeth5 - L(5) + .3, pulse: true }),
    stk('cy6', 'arrows_cycle', [LIT[0] + .45, 1.25, LIT[1] - .95], .06, { delay: T.grind5 - L(5) }), stk('pl6', 'point_left', [LIT[0] + .38, 1.03, LIT[1] - .95], .05, { delay: T.diff5 - L(5) })],
    camera: { target: [LIT[0] + .1, 1.05, LIT[1] - .95], dist: 1.8, elev: .2, az: 1.32 } },
  // 7 so you clean the floor every day, and leave it small clean gravel (check)
  { t: L(6), remove: ['th6', 'xt6', 'cy6', 'pl6'], add: [broom, stk('ok7', 'check', [TRAY[0], 1.0, TRAY[1] + .3], .12, { delay: T.grav6 - L(6) + .4 })], camera: { target: [5.6, .45, -3.8], dist: 5.0, elev: .5, az: -1.3 } },
  // 8 but the eggs break under its heavy feet (cross)
  { t: L(7), remove: ['ok7', 'broom'], add: [stk('x8', 'cross', [CRUSH[0], .6, CRUSH[1] - .3], .1, { delay: T.legs7 - L(7), pulse: true })], camera: { target: [CRUSH[0], .4, CRUSH[1]], dist: 2.7, elev: .3, az: PI - .45 } },
  // 9 so you make it a nest of soft sand, and the egg goes down into it gently (check)
  { t: L(8), remove: ['x8'], add: [nest, stk('ok9', 'check', [NEST[0] - .5, 1.0, NEST[1]], .1, { delay: T.gent8 - L(8) + .3 })], camera: { target: [NEST[0], .4, NEST[1] + .15], dist: 2.6, elev: .32, az: 1.87 } },
  // 10 but the egg must stay warm for over a month (it cools blue: hourglass, cross)
  { t: L(9), remove: ['ok9'], add: [stk('hg10', 'hourglass', [NEST[0] + .25, .32, NEST[1] - .05], .05, { delay: T.month9 - L(9) - .2 }), stk('x10', 'cross', [NEST[0] - .25, .32, NEST[1] - .05], .05, { delay: T.month9 - L(9) + .3, pulse: true })],
    camera: { target: [NEST[0], .1, NEST[1]], dist: .95, elev: .38, az: .3, zoom: 'in' } },
  // 11 so you move it to an incubator, steady heat, turning it by itself (check)
  { t: L(10), remove: ['hg10', 'x10'], add: [shed, inc, egg3, stk('fi11', 'fire', [INC[0] - .35, 1.9, INC[1] + .4], .07, { delay: T.heat10 - L(10) }), stk('cy11', 'arrows_cycle', [INC[0] + .7, 1.2, INC[1] + .45], .08, { delay: T.turn10 - L(10) }),
    stk('ok11', 'check', [INC[0] + .35, 1.95, INC[1] + .4], .1, { delay: T.turn10 - L(10) + .6 })], camera: { target: [INC[0] - .1, 1.0, INC[1] + .2], dist: 3.1, elev: .15, az: -.95 } },
  // 12 but the little chicks die from the cold at night (cross)
  { t: L(11), remove: ['fi11', 'cy11', 'ok11'], add: [bro, chicks, stk('fs12', 'face_sick', [BRO[0] - .5, .75, BRO[1] + .2], .07, { delay: T.cold11 - L(11) }), stk('x12', 'cross', [BRO[0] + .5, .75, BRO[1] + .2], .08, { delay: T.night11 - L(11) + .2, pulse: true })],
    camera: { target: [BRO[0], .25, BRO[1]], dist: 2.2, elev: .55, az: 0, zoom: 'in' } },
  // 13 so you make it a warm brooder with lamps and a dry floor (check)
  { t: L(12), remove: ['fs12', 'x12'], add: [stk('ok13', 'check', [BRO[0], 1.7, BRO[1] + .5], .1, { delay: T.dry12 - L(12) + .2 })], camera: { target: [BRO[0], .5, BRO[1]], dist: 3.6, elev: .45, az: .15 } },
  // 14 but the adult ostrich kicks... a kick can break a bone (bucket flies: bone, cross)
  { t: L(13), remove: ['ok13'], add: [stk('bn14', 'bone', [6.3, 1.9, -6.0], .1, { delay: T.brk13 - L(13) }), stk('x14', 'cross', [6.3, 1.9, -6.0], .14, { delay: T.brk13 - L(13) + .35, pulse: true })],
    camera: { target: [6.1, 1.0, -6.0], dist: 4.4, elev: .12, az: .12 } },
  // 15 so you build races and gates: the worker goes in without ever meeting it face to face (check)
  { t: L(14), remove: ['bn14', 'x14'], add: [stk('ok15', 'check', [6.0, 2.9, ZL + .6], .2, { delay: T.face14 - L(14) + .1 })], camera: { target: [4.0, 1.25, ZL + .6], dist: 4.6, elev: .38, az: .5 } },
  // 16 that's the modern farm... that was an ostrich in a house yard: the camera rises over yard, pen, races and the shed
  { t: L(15), remove: ['ok15'], add: [stk('sp16', 'sparkles', [5, 4.5, -3], .5, { delay: T.mod15 - L(15) })],
    camera: { fly: { target: [[4.5, 1.2, -2.5], [5.5, 1.0, -3.5]], dist: [13, 30], elev: [.3, .62], az: [.3, .4], ease: true, blend: true } } },
  // 17 CTA: the male booms in the lane, the worker waves
  { t: L(16), remove: ['sp16'], add: [stk('tu17', 'thumbs_up', [0, 0, 0], .14, { delay: .6, ...fol('w', 'beak', [0, .45, 0]) })], camera: { target: [5.9, 1.5, ZL + .8], dist: 5.4, elev: .42, az: .18, spin: .1 } },
];

const MIN = 1.5; for (let i = beats.length - 1; i > 0; i--) { const end = i + 1 < beats.length ? beats[i + 1].t : D;
  if (end - beats[i].t >= MIN && beats[i].t - beats[i - 1].t >= MIN) continue;
  const a = beats[i - 1], b = beats[i], dt = b.t - a.t, sh = o => ({ ...o, delay: (o.delay || 0) + dt });
  const rm = new Set(b.remove || []); a.add = [...(a.add || []).filter(o => !rm.has(o.id) || o.type !== 'sticker'), ...(b.add || []).map(sh)];
  a.remove = [...(a.remove || []), ...(b.remove || []).filter(id => !(a.add || []).some(o => o.id === id))];
  if (end - b.t > dt) a.camera = b.camera; beats.splice(i, 1); }

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'مزرعة نعام',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'village_road', road: { z: 7, w: 4.5 }, pad: [-12, 24, -11, 4.4], sunElev: 52, sunAz: 30, turbidity: 2.5, motes: 0, clouds: 10, birds: 3, horizon: 'nile',
    nightK: [[0, 0], [36.9, 0], [37.6, 1], [42.6, 1], [43.3, 0]],
    sfxBeds: [{ cat: 'wind', idx: 0, gain: .025 }, { cat: 'bird', idx: 0, gain: .02, end: 36.8, fade: .8 }, { cat: 'motor', idx: 0, gain: .03, start: 6.8, end: 11.2, fade: .5 }],
    sfxCalls: [{ cat: 'horse', idx: 1, gain: .05, dur: 1.4, times: [4.2, 7.4, 9.2] }, { cat: 'hit', idx: 0, gain: .05, dur: 1.0, times: [T.hit1 + .05, tK + .6] },
      { cat: 'chicken', idx: 2, gain: .04, dur: 2.0, times: [37.5, 42.6] }, { cat: 'cow', idx: 0, gain: .035, dur: 1.6, times: [53.3] }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats, min ' + Math.min(...plan.beats.map(b => b.end - b.start)).toFixed(2) + ' s');
