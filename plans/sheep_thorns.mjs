// "إزاي الخروف بيأكل الشوك من غير ما يتجرح؟!" (voice-over 2026-11-28, 8 lines, 35.0 s, one take). Real-sky dry pasture island: a camel-thorn
// bush (Alhagi, 0.6 m, spines 1-3 cm) the sheep browses, a harsh acacia-type bush (0.8 m, paired white thorns 2.5-5 cm and one 7 cm thorn at
// mouth height), sun-cured dry grass tufts, a patch of fresh green grass, a low hay rack of dry hay, a small light thorny weed, and a
// shepherd (1.75 m) with a 1.4 m wooden staff. The sheep is BIG in frame in every close beat (lessons: cabbage_cold, strawberry_flowers,
// sheep_circle distances), and every beat adds a new visible action:
//  1 hook: close on the mouth chewing a thorny twig that sticks out of the cheek teeth and is drawn in (ring on the mouth)
//  2 the twig goes in; a window opens on the near cheek: the thick, rough, pale-pink lining with backward cone papillae and three thorns
//    lying on the tips without cutting in (point-down on the lining)
//  3 front close on the muzzle: the split upper lip parts and closes (cycle arrows), then plucks one soft leaf from between the spines
//    and draws it in, leaving the thorns (check)
//  4 the sheep turns round and walks to the harsh bush, sniffs toward a long sharp thorn at mouth height (cross on the thorn, pulsing),
//    bleats and steps backwards out of reach
//  5 wide: the shepherd leans on his staff watching (eyes), then walks in between the sheep and the bush and touches its neck with the
//    staff tip; the sheep turns away from the bush (check on the fix)
//  6 it grazes the fresh green grass (sparkles on the grass), walks to the hay rack and pulls dry hay over the board; the small thorny
//    weed beside it is left alone
//  7 it turns to the camera and opens its mouth in bright light: clean lower incisors, healthy pink tongue and dental pad (thumbs-up)
//  8 CTA: the shepherd leans on his staff beside the sheep in the pasture; thumbs-up; slow pull-out arcing round
// Step up vs the last render (cabbage_cold, score 78):
//  motion   - (1) new browse act: lips work in a prehensile twitch, small strip tugs, sideways chew, sniff twitches; (2) a real back-step: the
//             sheep keeps facing the thorn while its legs walk in reverse (stance hooves stay planted); (3) jaw-mounted twig that rides
//             the chewing and is drawn in, a leaf plucked by the lips then swallowed, a staff that runs through the palm (contact by construction)
//  graphics - (1) sheep mouth detail: philtrum split lip that parts, dental pad, 8 procumbent lower incisors, tongue, dark mouth inside;
//             (2) cheek window with a wet clear-coated keratinised lining, 120 cone papillae and a cut-edge ring; (3) procedural thorn
//             bushes (instanced stems, spines and leaves / fronds, each stem sways on its own) and dry hay in the rack
//  realism  - (1) real plants and sizes: camel thorn 0.6 m with 1-3 cm spines, acacia-type 0.8 m with paired 2.5-5 cm stipular thorns,
//             hay rack lip at 0.51 m for a 0.9 m sheep; (2) real anatomy: sheep have no upper incisors (dental pad), oral papillae point
//             toward the throat, the upper lip is split; (3) dry sun-cured pasture tufts with one fresh green patch, bright natural sun
//  sound    - this plan only: a field wind bed (.03), a light bird bed (.02), one sheep bleat (.05) in line 4
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => (i === 0 && k === 0 ? 0 : S[Math.min(i, S.length - 1)].words[Math.min(k, S[Math.min(i, S.length - 1)].words.length - 1)].start);
const PI = Math.PI, R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(31);
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });

// ---------- key times (word starts); T.lN = start of spoken line N+1 ----------
const T = { l1: W(1), l2: W(2), l3: W(3), l4: W(4), l5: W(5), l6: W(6), l7: W(7),
  inside2: W(1, 6), thick2: W(1, 8), split3: W(2, 3), choose3: W(2, 5), soft3: W(2, 8), leave3: W(2, 11), there4: W(3, 5), sharp4: W(3, 7), hurt4: W(3, 10),
  watch5: W(4, 2), away5: W(4, 6), harsh5: W(4, 12), fresh6: W(5, 3), hay6: W(5, 4), thorn6: W(5, 7), healthy7: W(6, 4), mouth7: W(6, 5), end7: W(6, 7), like8: W(7, 5) };

// ---------- layout (metres; camera mostly from +z). Sheep 0.9 m: browse nose = .845 m ahead, .42 m high ----------
const CT = [-.2, -.6], AC = [2.9, -.6], GB = [.8, 1.5], RK = [-.6, 1.4], WD = [-.25, .85];
const P1 = [1.0, -.6], P4 = [1.3, -.6], P4b = [.85, -.6], P6 = [.9, .9], P6b = [.32, 1.4], P7 = [.55, 2.05];
const NOSE1 = [P1[0] - .845, .42, P1[1]], LEAF = [NOSE1[0] - .02, .43, NOSE1[2] + .03], CHEEK = [.26, .5, -.53];
const THORN = [2.19, .44, -.6];                                               // hero thorn tip (base 2.29, 7 cm), nose stops at 2.156

// ---------- the sheep (hero, with mouth detail and the cheek window on its +z side) ----------
const L3 = PI / 2 - .02;
const sheep = { id: 'sA', type: 'sheep', pos: [0, 0, 0], anim: 'none', params: { height: .9, seed: 1, link: 'sA', mouth: true, cutSide: 1,
  cutK: [[0, 0], [T.inside2 - .25, 0], [T.inside2 + .3, 1], [T.l2 - .35, 1], [T.l2 + .05, 0]],
  lipK: [[0, 0], [T.l2 + .2, 0], [T.split3 - .15, 1], [T.split3 + .5, .25], [T.split3 + .8, 1], [T.choose3 - .1, .3], [T.soft3 - .3, .3], [T.soft3 - .1, 1], [T.soft3 + .35, .2], [T.l3, 0],
    [T.healthy7 - .3, 0], [T.healthy7 + .2, .7], [T.end7 + .5, .7], [T.end7 + .9, 0]],
  mouthK: [[0, 0], [T.healthy7 - .3, 0], [T.healthy7 + .2, 1], [T.end7 + .5, 1], [T.end7 + .9, 0]],
  track: [
    [0, ...P1, 'browse', -PI / 2, { nP: 0, hP: .45 }],                                                  // 1-3 at the camel thorn
    [T.l3, ...P1, 'idle'], [T.l3 + .9, ...P1, 'idle', L3],                                                // 4 turns round (head sweeps away from the bush)
    [T.there4 + .05, ...P4, 'browse', null, { nP: .05, hP: .4, sniff: true, sway: .04 }],                  //   walks to the harsh bush, sniffs at the long thorn
    [T.hurt4, ...P4, 'idle'], [T.hurt4 + 1.0, ...P4b, 'idle', null, { back: true }],                     //   steps backwards out of reach
    [T.l4 - .2, ...P4b, 'graze'], [T.away5 - .2, ...P4b, 'idle'],                                         // 5 grazes the dry tufts, then curious again
    [T.away5 + .55, ...P4, 'browse', null, { nP: .12, hP: .5, sway: .05 }],
    [T.away5 + 1.85, ...P4, 'idle'], [T.l5 + .7, ...P6, 'idle'],                                           //   turned away by the staff, walks to the fresh grass
    [T.l5 + 1.0, ...P6, 'graze', 0], [T.hay6 + .3, ...P6, 'idle'],                                          // 6 grazes fresh grass
    [T.hay6 + 1.3, ...P6b, 'idle'], [T.hay6 + 1.6, ...P6b, 'browse', -PI / 2, { nP: .45, hP: .45, sway: .05 }],   //   then pulls dry hay over the rack board
    [T.l6 + .05, ...P6b, 'idle'], [T.l6 + .85, ...P7, 'idle'], [Math.max(T.l6 + 1.05, T.healthy7 - .3), ...P7, 'watch', 0, { look: [P7[0], 5] }],   // 7 turns to the camera
    [T.l6 + 3.6, ...P7, 'watch', 0, { look: [P7[0], 5] }], [D + 1, ...P7, 'idle', 0]] } };
// things in its mouth (listed after the sheep so its jaw and head frames are published first)
const twig = { id: 'twig', type: 'mouth_item', pos: [0, 0, 0], anim: 'none', params: { kind: 'twig', link: 'sA', side: 1, lenK: [[0, 1], [T.l1 - .6, .78], [T.l1 + .2, .72], [T.inside2 - .1, 0]] } };
const leaf = { id: 'leaf', type: 'mouth_item', pos: [0, 0, 0], anim: 'none', params: { kind: 'leaf', link: 'sA', from: LEAF, t0: T.soft3 - .1, t1: T.soft3 + 1.3 } };

// ---------- the shepherd and his staff ----------
const F0 = [3.9, 3.2], F1 = [2.75, 1.75], F2 = [2.35, .25], F3 = [1.55, 2.6];
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const Y1 = yawTo(F1, P4b), Y2 = yawTo(F2, [1.95, -.42]), Y3 = yawTo(F3, P6b);
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 5,
  hideK: [[0, 1], [T.l3 + .3, 1], [T.l3 + .35, 0]], track: [
    [0, F0[0], 0, F0[1], Y1, 'stand'], [T.l3 + .4, F0[0], 0, F0[1], null, 'walk'], [T.l3 + 2.7, F1[0], 0, F1[1], null, 'walk', 'walk'],
    [T.l3 + 3.0, F1[0], 0, F1[1], Y1, 'stand'], [T.l3 + 3.5, F1[0], 0, F1[1], Y1, 'leanStick'], [T.away5 - .3, F1[0], 0, F1[1], Y1, 'leanStick'], [T.away5 - .1, F1[0], 0, F1[1], null, 'walk'],
    [T.away5 + 1.0, F2[0], 0, F2[1], null, 'walk', 'walk'], [T.away5 + 1.15, F2[0], 0, F2[1], Y2, 'guideStick'], [T.away5 + 2.1, F2[0], 0, F2[1], Y2, 'guideStick'],
    [T.away5 + 2.5, F2[0], 0, F2[1], Y2, 'leanStick'], [T.hay6, F2[0], 0, F2[1], Y2, 'leanStick'], [T.hay6 + .2, F2[0], 0, F2[1], null, 'walk'],
    [T.hay6 + 2.4, F3[0], 0, F3[1], null, 'walk', 'walk'], [T.hay6 + 2.7, F3[0], 0, F3[1], Y3, 'stand'], [T.hay6 + 3.1, F3[0], 0, F3[1], Y3, 'leanStick'],
    [T.l7 + .3, F3[0], 0, F3[1], Y3, 'leanStick'], [T.l7 + 1.0, F3[0], 0, F3[1], .1, 'leanStick'], [D + 1, F3[0], 0, F3[1], .1, 'leanStick']] } };
const ahead = (F, y, f = .42, rt = .12) => [F[0] + Math.sin(y) * f - Math.cos(y) * rt, 0, F[1] + Math.cos(y) * f + Math.sin(y) * rt];
const NECK = [1.95, .58, -.42];
const staff = { id: 'staff', type: 'staff', pos: [0, 0, 0], anim: 'none', params: { carryBy: 'farmer', hand: 'R', len: 1.4, hideK: [[0, 1], [T.l3 + .3, 1], [T.l3 + .35, 0]], tipK: [
  [0, ...ahead(F0, Y1)], [T.l3 + .4, ...ahead(F0, Y1)], [T.l3 + 2.7, ...ahead(F1, Y1)], [T.away5 - .1, ...ahead(F1, Y1)], [T.away5 + 1.0, ...ahead(F2, Y2, .5)],
  [T.away5 + 1.3, 2.02, .66, -.3], [T.away5 + 1.5, ...NECK], [T.away5 + 1.7, 1.99, .61, -.38], [T.away5 + 1.9, ...NECK], [T.away5 + 2.4, ...ahead(F2, Y2)],
  [T.hay6 + .2, ...ahead(F2, Y2)], [T.hay6 + 2.4, ...ahead(F3, Y3)], [T.l7 + .3, ...ahead(F3, Y3)], [T.l7 + 1.0, ...ahead(F3, .1)], [D + 1, ...ahead(F3, .1)]] } };

// ---------- pasture ----------
const ct = obj('ct', 'thorn_bush', [CT[0], 0, CT[1]], { kind: 'camel', h: .62, r: .36, seed: 701 });
const ac = obj('ac', 'thorn_bush', [AC[0], 0, AC[1]], { kind: 'acacia', h: .82, r: .42, seed: 709, hero: [THORN[0] + .1 - AC[0], THORN[1], 0], heroDir: [-1, 0, 0] });
const weed = obj('weed', 'thorn_bush', [WD[0], 0, WD[1]], { kind: 'camel', h: .26, r: .15, seed: 713 });
const fresh = obj('fresh', 'grass_bed', [GB[0], 0, GB[1]], { r: .55, r1: .4, h: .2, count: 1000 });
const rack = obj('rack', 'hay_rack', [RK[0], 0, RK[1]], { w: 1.0, d: .5, dry: true, s: .65, top: 1.35, seed: 627 }, PI / 2);
const dry = [[1.6, -.55, .35], [-1.3, -1.9, .7], [2.2, -1.9, .6], [-1.9, .5, .6], [3.4, 1.0, .5], [-.7, 2.95, .7], [.6, -1.7, .45], [3.6, -1.4, .45]].map(([x, z, r], i) =>
  obj('dry' + i, 'grass_bed', [x, 0, z], { r, r1: r * .7, h: .22, count: Math.round(900 * r), dry: true }));
const world = [];
[[-9.0, -6.5, 8.5, 1], [7.6, -7.2, 9, 3]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-4.2, -2.6, .8, 'ph/shrub_02'], [4.8, -2.8, .8, 'ph/shrub_01'], [4.0, 2.7, .35, 'ph/rock_07'], [-4.6, 2.4, .5, 'ph/shrub_03']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
for (let i = 0, n = 0; i < 400 && n < 26; i++) { const x = -6.5 + R() * 13, z = -5.5 + R() * 11;
  if (x > -1.6 && x < 4.4 && z > -2.4 && z < 3.6) continue; if (Math.abs(x) < 3 && z > 3) continue;
  world.push(glb('gr' + n, ['nature_pack/Grass', 'nature_pack/Grass_2', 'nature_pack/Grass_Short'][n % 3], x, z, .25 + R() * .2, { rotY: R() * 6, params: { sway: .03, ph: n } })); n++; }

// ---------- beats ----------
const beats = [
  // 1 hook: close on the mouth chewing a thorny twig (ring on the mouth)
  { t: 0, kind: 'info', add: [ct, ac, weed, fresh, rack, ...dry, ...world, sheep, farmer, staff, twig, leaf, stk('ring1', 'circle_ring', [NOSE1[0] + .02, NOSE1[1] - .01, NOSE1[2] + .03], .12, { delay: .2 })],
    camera: { target: [NOSE1[0] + .06, NOSE1[1] + .01, NOSE1[2]], dist: .95, elev: .2, az: -.45, zoom: 'in' } },
  // 2 the twig goes in; the cheek window opens on the thick rough lining (point-down on the lining)
  { t: T.l1, kind: 'info', remove: ['ring1'], add: [stk('pt2', 'point_down', [CHEEK[0], CHEEK[1] + .06, CHEEK[2] + .03], .07, { delay: T.thick2 - T.l1 })],
    camera: { target: CHEEK, dist: .7, elev: .12, az: .05, zoom: 'in' } },
  // 3 front close on the split upper lip parting (cycle arrows) ...
  { t: T.l2, kind: 'info', remove: ['pt2'], add: [stk('cyc3', 'arrows_cycle', [NOSE1[0] + .02, NOSE1[1] + .09, NOSE1[2] + .08], .06, { delay: .3 })],
    camera: { target: [NOSE1[0] + .02, NOSE1[1] - .02, NOSE1[2]], dist: .8, elev: .1, az: -.4, zoom: 'out' } },
  //   ... it plucks one soft leaf from between the spines and leaves the thorns (check)
  { t: T.choose3, kind: 'info', remove: ['cyc3'], add: [stk('ok3', 'check', [NOSE1[0] - .02, NOSE1[1] + .09, NOSE1[2] + .06], .045, { delay: T.leave3 - T.choose3 })],
    camera: { target: [NOSE1[0] - .03, NOSE1[1], NOSE1[2] + .01], dist: .9, elev: .2, az: -.15, zoom: 'in' } },
  // 4 the sheep turns round and walks to the harsh bush ...
  { t: T.l3, kind: 'info', remove: ['ok3'], camera: { target: [1.75, .45, -.6], dist: 4.5, elev: .2, az: .12, zoom: 'out' } },
  //   ... sniffs toward the long sharp thorn (cross on the thorn, this beat only) ...
  { t: T.there4, kind: 'info', add: [stk('x4', 'cross', [THORN[0] + .04, THORN[1] + .06, THORN[2] + .03], .05, { delay: T.sharp4 - T.there4, pulse: true })],
    camera: { target: [THORN[0] - .02, THORN[1], THORN[2]], dist: .85, elev: .1, az: .1, zoom: 'in' } },
  //   ... bleats and steps backwards out of reach
  { t: T.hurt4, kind: 'info', remove: ['x4'], camera: { target: [1.65, .45, -.6], dist: 2.6, elev: .15, az: .2, zoom: 'out' } },
  // 5 wide: the shepherd leans on his staff watching the sheep (eyes) ...
  { t: T.l4, kind: 'info', add: [stk('eyes5', 'eyes', [F1[0], 2.0, F1[1]], .2, { delay: T.watch5 - T.l4 })],
    camera: { target: [1.85, .7, .5], dist: 6.0, elev: .2, az: .3, zoom: 'in' } },
  //   ... walks in and turns it away from the harsh bush with the staff tip (check on the fix)
  { t: T.away5, kind: 'info', remove: ['eyes5'], add: [stk('ok5', 'check', [1.2, 1.05, -.35], .14, { delay: 2.0 })],
    camera: { target: [1.8, .62, -.2], dist: 3.2, elev: .18, az: -.35, zoom: 'out' } },
  // 6 it grazes the fresh green grass (sparkles on the grass) ...
  { t: T.l5, kind: 'info', remove: ['ok5'], add: [stk('spk6', 'sparkles', [GB[0] - .1, .32, GB[1] - .05], .1, { delay: T.fresh6 - T.l5 })],
    camera: { target: [.85, .32, 1.15], dist: 2.3, elev: .32, az: .4, zoom: 'in' } },
  //   ... then pulls dry hay over the rack board ...
  { t: T.hay6, kind: 'info', remove: ['spk6'], camera: { target: [-.15, .5, 1.4], dist: 2.1, elev: .2, az: -.45, zoom: 'out' } },
  //   ... the small thorny weed beside it is left alone (sparkles on the hay)
  { t: T.thorn6, kind: 'info', add: [stk('spk6b', 'sparkles', [-.45, .68, 1.4], .08, { delay: .3 })],
    camera: { target: [-.25, .42, 1.15], dist: 1.5, elev: .28, az: .2, zoom: 'in' } },
  // 7 it turns to the camera and opens its mouth: clean incisors, pink tongue (thumbs-up)
  { t: T.l6, kind: 'info', remove: ['spk6b'], camera: { target: [P7[0], .6, P7[1] + .55], dist: 1.0, elev: .1, az: .1, zoom: 'out' } },
  { t: T.healthy7 - .4, kind: 'info', add: [stk('tu7', 'thumbs_up', [P7[0] + .1, .79, P7[1] + .72], .055, { delay: T.mouth7 - T.healthy7 + .4 })],
    camera: { target: [P7[0], .6, P7[1] + .7], dist: .8, elev: .12, az: 0, zoom: 'in' } },
  // 8 CTA: the shepherd by the sheep in the pasture; thumbs-up; slow pull-out arcing round
  { t: T.l7, kind: 'info', remove: ['tu7'], add: [stk('thumb8', 'thumbs_up', [1.05, 1.6, 2.35], .25, { delay: T.like8 - T.l7 })],
    camera: { target: [1.05, .75, 2.25], dist: 3.3, elev: .15, az: .25, spin: .5, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'إزاي الخروف بيأكل الشوك من غير ما يتجرح',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 16, d: 14, depth: 3.2 }, flatTop: true, soil: 'aerial_grass_rock', soilRepeat: 7, soilTint: [1.0, .92, .76], horizon: 'nile', cover: 'low', coverTint: 'dry',
    haze: .45, sunElev: 40, sunAz: 30, turbidity: 2.6, water: '#7f9a8f', waves: 0, foam: false, birds: 3, birdModel: 'Stork', motes: .3, clouds: 12,
    // sound library (this plan only, at or under the global bed .03 / calls .05)
    sfxBed: 'wind', sfxBeds: [{ cat: 'forest', idx: 5, gain: .02 }], sfxCalls: [{ cat: 'sheep', idx: 0, times: [T.hurt4 + .05], gain: .05, dur: 1.4 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
