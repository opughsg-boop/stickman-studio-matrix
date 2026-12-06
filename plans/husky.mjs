// "إنت متخيل إن كلب الهاسكي ده ممكن يعيش مربوط في سلسلة جنب الباب؟" (voice-over 2026-12-06, 16 lines, 60.1 s).
// Real-sky Delta village: a mud-brick house by a dirt road, a husky (0.6 m at the shoulder, Quaternius Husky with its own clips),
// the owner (1.75 m), a stranger and a vet. Every line shows a new action/object (wordless stickers only):
//  1 husky chained by the door (steel chain from a wall stake to its collar)      2 owner crouches and ties it (hands at the collar)
//  3 a stranger walks up, the husky lunges (Attack) - cross                       4 vision: galloping on a snow field pulling a sled
//  5 wooden dog house + big fenced run, husky trots in it - check                 6 summer: heat haze, husky head-low panting - fever face
//  7 snow cue: husky in falling snow, ring on the thick coat                      8 shade cloth, cool tiles, water bowl - check
//  9 morning: empty run, dug hole under the fence - eyes                          10 digging at the fence, then the jump over (Jump_ToIdle)
//  11 tall wire fence with 0.5 m buried apron, owner at the trench - check        12 husky lying sick - sick face
//  13 vet with syringe + owner with cleaning bucket - check                       14 healthy husky galloping happily in the run
//  15 twist: stranger at the gate, husky walks up and greets him - love face      16 CTA: wide slow orbit, thumbs-up
// Step up vs goat_path: motion - real husky clips per beat (Idle, Attack, Gallop, Walk, Eating=digging, Jump_ToIdle, head-low pant,
// footLock speed by size); graphics - new chain, kennel, sled, snow (falling flakes), wire apron, tile props; realism - real sizes
// (husky .6 m shoulder, kennel .95x1.15 m, run 6x5 m, fence 1.8 m + .5 m buried, sled 1.8 m) and real husky care practice.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const PI = Math.PI;
const L = i => i === 0 ? 0 : S[Math.min(i, S.length - 1)].start;                           // start of line i (0-based)
const F = (i, f) => { const s = S[Math.min(i, S.length - 1)], a = i === 0 ? 0 : s.start; return a + (s.end - a) * f; };
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const HK = 'animals_pack/Husky', HH = .78;                                                  // bbox height incl. head ~ .78 m -> .6 m at the shoulder
const dog = (id, x, z, yaw, clip, extra = {}) => glb(id, HK, x, z, HH, { rotY: yaw, params: { clip, footLock: true, ...extra } });

// ---------- layout ----------
// house front wall z = -1.5 (door at x = 0); road along z = 4.5; the run east of the house: x 3..9, z -3..2 (gate gap at x 3, z -.3..+.7)
const STAKE = [.9, .35, -1.45], DOG1 = [1.55, -.55], Y1 = .75;
const NECK = [r(DOG1[0] + Math.sin(Y1) * .3), .5, r(DOG1[1] + Math.cos(Y1) * .3)];
function r(v) { return Math.round(v * 1000) / 1000; }

// ---------- people (rig track: [t, x, y, z, yaw, pose, gait]) ----------
const tTie1 = L(1) + .9;
const OW_TIE = [NECK[0] + .05, NECK[1] + .55];                                                // owner crouched .55 m in front of the collar
const ownerK = [[0, OW_TIE[0] - .9, 0, OW_TIE[1] + .2, PI / 2, 'stand'], [L(1) + .05, OW_TIE[0] - .9, 0, OW_TIE[1] + .2, PI / 2, 'stand'],
  [tTie1, OW_TIE[0], 0, OW_TIE[1], null, 'stand', 'walk'], [tTie1 + .25, OW_TIE[0], 0, OW_TIE[1], PI, 'stand'], [tTie1 + .7, OW_TIE[0], -.45, OW_TIE[1], PI, 'pet'],
  [L(2) - .2, OW_TIE[0], -.45, OW_TIE[1], PI, 'pet'], [L(2) + .4, OW_TIE[0], 0, OW_TIE[1], PI, 'stand'], [L(2) + 1.8, -.3, 0, .2, null, 'stand', 'walk'], [L(2) + 2.2, -.3, 0, .2, PI * .3, 'stand'],
  // line 5: at the new run, beside the kennel, pointing at it
  [L(4), 5.2, 0, -1.4, -PI / 2, 'stand'], [L(4) + .8, 5.2, 0, -1.4, PI * .75, 'point'], [L(5) - .2, 5.2, 0, -1.4, PI * .75, 'point'],
  // line 8: squats by the bowl under the shade (set it down)
  [L(7), 5.0, 0, 1.15, PI / 2, 'stand'], [L(7) + .6, 5.0, -.45, 1.15, PI / 2, 'squatHold'], [L(8) - .3, 5.0, -.45, 1.15, PI / 2, 'squatHold'],
  // line 9: morning, standing at the empty run, looking
  [L(8), 4.2, 0, 3.2, PI * .85, 'stand'], [L(8) + 1.5, 4.2, 0, 3.2, PI * .85, 'point'], [L(9) - .2, 4.2, 0, 3.2, PI * .85, 'point'],
  // line 11: crouched at the trench by the new tall fence
  [L(10), 6.4, 0, 2.75, PI, 'stand'], [L(10) + .7, 6.4, -.4, 2.75, PI, 'digDn'], [L(10) + 1.5, 6.4, -.4, 2.75, PI, 'digUp'], [L(10) + 2.3, 6.4, -.4, 2.75, PI, 'digDn'], [L(11) - .2, 6.4, -.4, 2.75, PI, 'digUp'],
  // line 13: carries the cleaning bucket into the run
  [L(12), 3.6, 0, -1.8, PI / 2, 'stand'], [L(12) + 2.2, 5.4, 0, -1.8, null, 'stand', 'walk'], [L(12) + 2.6, 5.4, 0, -1.8, PI / 2, 'stand'], [L(13) - .2, 5.4, 0, -1.8, PI / 2, 'stand'],
  // line 15-16: by the gate watching his "guard dog" greet the stranger
  [L(14), 2.2, 0, 1.4, PI * .6, 'stand'], [L(14) + 1.5, 2.2, 0, 1.4, PI * .6, 'point'], [L(15), 2.2, 0, 1.4, PI * .6, 'stand'], [D + 1, 2.2, 0, 1.4, PI * .6, 'wave']];
const owner = { id: 'owner', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, seed: 3, link: 'owner', track: ownerK } };
// stranger: line 3 walks up the road toward the chained dog, stops, steps back; line 15 comes to the run gate and the husky greets him
const STR3 = [3.3, .95], STR15 = [1.9, .2];
const strK = [[0, 9, 0, 4.6, -PI / 2, 'stand'], [L(2), 7.5, 0, 4.4, -PI / 2, 'stand'], [L(2) + 2.6, STR3[0], 0, STR3[1], null, 'stand', 'walk'], [L(2) + 3.0, STR3[0], 0, STR3[1], -2.2, 'stand'],
  [L(2) + 3.5, STR3[0] + .5, 0, STR3[1] + .6, -2.2, 'stand', 'walk'], [L(3) - .1, STR3[0] + .5, 0, STR3[1] + .6, -2.2, 'stand'],
  [L(3), 10, 0, 6, 0, 'stand'], [L(14) - 2.2, 10, 0, 6, 0, 'stand'], [L(14), 6.0, 0, 4.4, -PI / 2, 'stand', 'walk'], [L(14) + 2.0, STR15[0], 0, STR15[1], null, 'stand', 'walk'],
  [L(14) + 2.4, STR15[0], 0, STR15[1], PI / 2, 'stand'], [F(14, .55), STR15[0], -.45, STR15[1], PI / 2, 'pet'], [D + 1, STR15[0], -.45, STR15[1], PI / 2, 'pet']];
const stranger = { id: 'stranger', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Casual', height: 1.72, seed: 8, track: strK } };
const VET = [6.55, -1.55];
const vet = { id: 'vet', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_women/Worker', height: 1.65, seed: 5,
  track: [[0, VET[0], -.45, VET[1], -PI / 2, 'squatHold'], [D + 1, VET[0], -.45, VET[1], -PI / 2, 'squatHold']] } };
const bucket = obj('bucket', 'water_bucket', [0, 0, 0], { by: 'owner', hand: 'L', carry: [L(12), L(12) + 2.7], down: [L(12) + 2.7, 5.6, -1.45] });

// ---------- world ----------
const house = obj('house', 'mudhouse', [0, 0, -3.0], { w: 3.4, d: 3.0, h: 2.8, seed: 5, color: '#b89870' });
const road = obj('road', 'dirt_track', [0, 0, 0], { pts: [[-13, 4.6], [-4, 4.4], [4, 4.5], [13, 4.6]], w: 2.4, ruts: true, seed: 11, color: '#a2835e' });
const yard = obj('yard', 'dirt_track', [0, 0, 0], { pts: [[0, -1.2], [.6, 1.5], [1.2, 4.2]], w: 2.2, ruts: false, seed: 19, color: '#a48660' });
const chain = obj('chain', 'dog_chain', [0, 0, 0], { from: STAKE, to: NECK, sag: .16 });
const RUN = [[3, -3, 9, -3], [9, -3, 9, 2], [9, 2, 3, 2], [3, 2, 3, .7], [3, -.3, 3, -3]];
const runFence = obj('runf', 'pen_fence', [0, 0, 0], { segs: RUN.filter((_, i) => i !== 2) });
const runFront = obj('runff', 'pen_fence', [0, 0, 0], { segs: [RUN[2]] });
const kennel = obj('kennel', 'dog_house', [7.7, 0, -2.2], { w: .95, d: 1.15, h: .75 }, -.35);
const snow = obj('snow', 'snow_patch', [-8, 0, -6.5], { r: 4.2, flakes: 180 });
const SLP = [[-11.4, -6.5], [-4.4, -6.5]], SLV = 3.2;
const sled = obj('sled', 'dog_sled', [0, 0, 0], { path: SLP, walkSpeed: SLV, line: 1.6 });
const haze = obj('haze', 'heat_haze', [6, 0, -.6], { w: 3, d: 2.5, count: 16 });
const shade = obj('shade', 'shade_net', [6.0, 0, .9], { w: 2.2, d: 1.8, h: 1.9 });
const tiles = obj('tiles', 'tile_pad', [6.0, 0, .9], { w: 1.8, d: 1.5 });
const bowl = obj('bowl', 'water_tray', [5.3, 0, 1.4], { r: .18 });
const hole = obj('hole', 'dug_hole', [6.2, 0, 2.25], { w: .6, d: .45 });
const wire = obj('wire', 'wire_mesh', [0, 0, 0], { seg: [3, 2, 9, 2], h: 1.8, bury: .5 });
const world = [];
[[-13.5, -2.5, 8.5, 1], [-9, 1.5, 9.5, 2], [11.5, -5.5, 9, 3], [12, 1.5, 8, 1], [-3.5, 8, 8.5, 2], [6, 8.5, 9, 3]].forEach(([x, z, h, k], i) =>
  world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-2.6, -1.3, .8, 'ph/shrub_02'], [10.4, -1.0, .8, 'ph/shrub_01'], [-5.5, 6.2, .7, 'ph/shrub_03'], [1.8, -2.4, .6, 'ph/shrub_01'], [-1.6, 2.3, .55, 'ph/shrub_02']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
world.push(glb('tree1', 'nature_pack/CommonTree_2', 11.0, -3.5, 5.4, { rotY: .6, params: { sway: .006, ph: 1 } }));

// ---------- huskies: one dog, one instance per place (the previous one is removed as the next appears) ----------
const pathT = (a, b, v, t0) => { // ping-pong path phase-locked so the dog starts at `a` at time t0 (glb: u = t * v / len)
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ps = v / len, n = Math.max(1, Math.round(t0 * ps / 2)) * 2; return { path: [a, b], walkSpeed: n / t0 * len }; };
const h1 = dog('h1', DOG1[0], DOG1[1], Y1, 'Idle');
const h2 = dog('h2', 0, 0, 0, 'Gallop', pathT(SLP[0], SLP[1], SLV, L(3)));
sled.params.walkSpeed = h2.params.walkSpeed;
const h3 = dog('h3', 0, 0, 0, 'Walk', pathT([4.0, -1.1], [7.0, -.6], .95, L(4)));
const h4 = dog('h4', 6.2, -.7, -.5, 'Idle_2_HeadLow', { lie: 1 });
const h5 = dog('h5', -7.6, -6.3, .9, 'Idle');
const h6 = dog('h6', 6.15, .85, 1.1, 'Idle_2_HeadLow', { lie: 1 });
const h7 = dog('h7', 6.2, 1.75, 0, 'Eating');
const h8 = dog('h8', 6.4, 3.0, 0, 'Jump_ToIdle');
const h9 = dog('h9', 7.2, -1.2, -.8, 'Idle_2_HeadLow', { lie: 1 });
const h10 = dog('h10', 0, 0, 0, 'Gallop', pathT([3.8, -.9], [8.2, .9], 3.0, L(13)));
const h11 = dog('h11', 0, 0, 0, 'Walk', pathT([6.0, .6], [2.6, .25], .95, L(14)));

// ---------- beats ----------
const cam = (target, dist, elev, az, o = {}) => ({ target, dist, elev, az, ...o });
const beats = [
  // 1 hook: low on the husky chained by the door; ring on the chain
  { t: 0, add: [house, road, yard, ...world, runFence, runFront, owner, stranger, chain, h1, snow, stk('ring1', 'circle_ring', [r((STAKE[0] + NECK[0]) / 2), .22, r((STAKE[2] + NECK[2]) / 2)], .35, { delay: .4 })],
    cam: cam([1.3, .45, -.8], 2.6, .12, .55, { zoom: 'in' }) },
  // 2 the owner walks up, crouches and ties the chain to the collar
  { t: L(1), remove: ['ring1'], modes: { h1: { clip: 'Idle_2_HeadLow' } }, add: [stk('pt2', 'point_down', [NECK[0], .85, NECK[2]], .14, { delay: 1.6 })],
    cam: cam([1.4, .7, -.3], 3.2, .16, -.35, { zoom: 'out' }) },
  // 3 a stranger walks up, the husky lunges at him (cross)
  { t: L(2), remove: ['pt2'], modes: { h1: { clip: 'Idle' } }, cam: cam([2.3, .7, .1], 4.2, .14, -.25, { zoom: 'out' }) },
  { t: L(2) + 2.4, modes: { h1: { clip: 'Attack', face: Y1 + .2 } }, add: [stk('x3', 'cross', [2.6, 1.3, .3], .2, { delay: .2, pulse: true })],
    cam: cam([2.2, .6, .0], 3.3, .12, -.1, { zoom: 'in' }) },
  // 4 vision: galloping across a snow field pulling a sled
  { t: L(3), remove: ['x3', 'h1', 'chain'], add: [h2, sled], cam: cam([-7.8, .5, -6.4], 6.0, .14, .15, { zoom: 'out' }) },
  // 5 the new run: wooden kennel, big fence, the husky trots inside (check)
  { t: L(4), remove: ['h2', 'sled'], add: [kennel, h3, stk('ok5', 'check', [7.7, 1.55, -2.2], .2, { delay: 1.2 })], cam: cam([6.3, .6, -1.3], 3.2, .25, .1, { zoom: 'out' }) },
  // 6 summer: heat haze over the run, the husky stands head-low panting (fever face)
  { t: L(5), remove: ['ok5', 'h3'], add: [h4, haze, stk('fev6', 'face_fever', [6.2, 1.35, -.7], .2, { delay: .8 })], cam: cam([6.2, .35, -.7], 2.4, .16, .45, { zoom: 'in' }) },
  // 7 why: the thick double coat is made for snow (husky in falling snow, ring on its coat)
  { t: L(6), remove: ['fev6', 'h4', 'haze'], add: [h5, stk('ring7', 'circle_ring', [-7.6, .5, -6.3], .32, { delay: .8 })], cam: cam([-7.6, .45, -6.3], 2.4, .12, .5, { zoom: 'in' }) },
  // 8 shade cloth, cool tiles, water: the husky lies cool on the tiles (check + water drop)
  { t: L(7), remove: ['ring7', 'h5'], add: [shade, tiles, bowl, h6, stk('wd8', 'water_drop', [5.3, .55, 1.4], .12, { delay: .9 }), stk('ok8', 'check', [6.0, 2.25, .9], .2, { delay: 2.2 })],
    cam: cam([5.9, .5, .9], 3.0, .22, PI - .4, { zoom: 'out' }) },
  // 9 morning: the run is empty, a dug hole under the fence (eyes)
  { t: L(8), remove: ['wd8', 'ok8', 'h6'], add: [hole, stk('eye9', 'eyes', [6.2, .55, 2.3], .16, { delay: .8 })], cam: cam([6.2, .4, 2.0], 3.2, .2, PI - .3, { zoom: 'in' }) },
  // 10 digging at the fence, then outside: the jump over
  { t: L(9), remove: ['eye9'], add: [h7], cam: cam([6.2, .35, 1.9], 2.4, .16, PI - .5, { zoom: 'in' }) },
  { t: F(9, .5), remove: ['h7'], add: [h8, stk('up10', 'arrow_curve_up', [6.4, 1.6, 2.2], .2, { delay: .1 })], cam: cam([6.3, .7, 2.6], 3.4, .14, .45, { zoom: 'out' }) },
  // 11 tall wire fence with a buried apron, the owner at the trench (check)
  { t: L(10), remove: ['up10', 'h8', 'runff', 'hole'], add: [wire, stk('ring11', 'circle_ring', [7.4, .05, 2.0], .4, { delay: 1.5 }), stk('ok11', 'check', [5.2, 2.2, 2.0], .2, { delay: 2.6 })],
    cam: cam([6.4, .7, 2.2], 4.6, .1, .5, { zoom: 'out' }) },
  // 12 months later the husky is sick, lying by its kennel (sick face)
  { t: L(11), remove: ['ring11', 'ok11', 'shade', 'tiles', 'bowl'], add: [h9, stk('sick12', 'face_sick', [7.2, .85, -1.2], .18, { delay: .6 })], cam: cam([7.1, .35, -1.3], 2.5, .2, .3, { zoom: 'in' }) },
  // 13 the vet with a syringe and the owner with the cleaning bucket (syringe + check)
  { t: L(12), remove: ['sick12'], add: [vet, bucket, stk('syr13', 'syringe', [6.85, 1.2, -1.45], .16, { delay: .5 }), stk('ok13', 'check', [5.4, 2.2, -1.8], .2, { delay: 2.8 })],
    cam: cam([6.4, .6, -1.5], 3.0, .18, .45, { zoom: 'out' }) },
  // 14 now calm and healthy: galloping happily in the run (laugh face)
  { t: L(13), remove: ['syr13', 'ok13', 'h9', 'vet', 'bucket'], add: [h10, stk('ok14', 'face_laugh', [6.0, 1.7, -.1], .2, { delay: 1.0 })], cam: cam([6.0, .5, 0], 4.5, .35, PI - .2, { zoom: 'out' }) },
  // 15 twist: a stranger at the gate - the husky walks up and greets him like its owner (love face)
  { t: L(14), remove: ['ok14', 'h10'], add: [h11, stk('love15', 'face_love', [2.4, 1.25, .35], .2, { delay: 2.8 })], cam: cam([2.4, .6, .3], 3.4, .14, -.6, { zoom: 'in' }) },
  { t: F(14, .55), modes: { h11: { clip: 'Idle_2', path: [[2.6, .25], [2.6, .25]], face: -PI / 2 } }, cam: cam([2.3, .55, .25], 2.6, .12, -.75, { zoom: 'in' }) },
  // 16 CTA: wide slow orbit over the house and the run, thumbs-up
  { t: L(15), remove: ['love15'], add: [stk('thumb16', 'thumbs_up', [2.6, 2.1, .3], .26, { delay: .8 })], cam: cam([4.0, .9, -.3], 11.0, .45, .3, { spin: .5, zoom: 'out' }) },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'كلب الهاسكي مربوط في سلسلة جنب الباب',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 32, d: 26, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 9, soilTint: [1.02, .98, .86], horizon: 'nile', cover: 'medium',
    haze: .4, sunElev: 44, sunAz: 30, turbidity: 2.4, water: '#7f9a8f', waves: 0, foam: false, birds: 2, birdModel: 'Stork', motes: .25, clouds: 12,
    sfxBed: 'wind', sfxBeds: [{ cat: 'bird', idx: 0, gain: .025 }],
    sfxCalls: [{ cat: 'dog', idx: 0, times: [L(2) + 2.5], gain: .05 }, { cat: 'dog', idx: 1, times: [L(3) + .4, L(13) + 1.0], gain: .04 }, { cat: 'dog', idx: 2, times: [F(14, .6)], gain: .04 }] },
  style: { camEase: .6, captionY: .78, exposure: .95, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.cam } })),
};
plan.beats.forEach(b => { delete b.t; delete b.cam; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
