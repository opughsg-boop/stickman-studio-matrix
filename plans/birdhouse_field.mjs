// "ليه الفلاح بيعمل بيوت للطيور وسط الحقل بالذات؟!" (voice-over 2026-12-03, 8 lines, 41.6 s, one take). Real-sky island of Delta wheat
// in bright late-morning sun: drilled wheat strips (3 lines 15 cm apart, 0.7 m strip pitch, 0.95 m tall) with paths between them and a
// 1 m tramline, a busy road 4 m beyond the far headland, two 2.15 m wooden posts each with a 15 x 15 x 20 cm nest box (3 cm round hole).
// Every spoken line is shown with things and actions, never words (12 shots, each with a new action):
//  1 hook: low under the nest box on post A in mid-field; a sparrow sweeps in and lands on the roof (ring round the box)
//  2 wide: a kestrel hovers over the field while sparrows fly across; close: aphids on a wheat stem (point-down), a caterpillar on a
//    chewed blade, a sparrow lands, takes it and swallows (check); pull out: the farmer squats at the path end, the sparrow hops to him
//  3 the two sparrows circle out over the far field toward the road, see the traffic (cross on the road, this beat only), turn back and
//    land side by side on box A in the foreground
//  4 the farmer walks up the tramline with a box and a hammer, climbs his stool at post B, sets the box on the top and nails it (4 blows,
//    nail heads appear); the bucket of mud, straw and wood offcuts and a drying mud cup nest at the stool foot; close on the box (check)
//  5 he steps down, pulls post B out and walks it 4.2 m along the tramline away from the road, plants it with the hole facing the quiet
//    field; the sparrow on box A watches (eyes) and flies over to the new box
//  6 low at the field edge: the sparrow loops fast over the heads and takes two moths in flight; the knapsack sprayer stands unused on the
//    grass, dusty, with a cobweb (cross on the sprayer, this beat only)
//  7 wide: the wheat turns gold, sparrows on both boxes and pecking in the paths (ring round the healthy crop, sparkles on the grain)
//  8 CTA: the farmer by post B, the sparrow flies down onto his shoulder; thumbs-up; slow pull-out arcing round
// Step up vs the last render (mozzarella, score 80):
//  motion   - (1) sparrow flight on Catmull-Rom curves through the keys with banking into turns, and real perch landings (flare, legs
//             forward, touchdown squash) on box roofs and a shoulder, not only on the ground; (2) a hovering kestrel (fast 11 Hz beats,
//             fanned tail, body tilted up, head still) and moths taken in flight; (3) the post rides the farmer's palm while he pulls,
//             carries and plants it, the box rides his hands and the hammer head lands on the nails (palm-probe-fitted poses, 4 blows
//             that accelerate into the hit) - contact by construction, no sliding hands
//  graphics - (1) new instanced wheat field (9k tillers) with two-rank spikes, awns, arching blades and darker stem bases, swayed in the
//             vertex shader so the gust runs across the field, and a green-to-gold ripening; (2) a hero tiller with 16 spikelets, nodes,
//             ribbed blades, a chewed blade, an aphid colony with cornicles and legs, a segmented caterpillar with prolegs and a stripe;
//             (3) weathered post and plank nest box with grain, an entrance hole with a dark interior, nail heads, a galvanized mud
//             bucket, a mud-pellet cup nest, a dusty knapsack sprayer with a cobweb, a kestrel plumage (rufous spotted back, grey head)
//  realism  - (1) real sizes: wheat 0.95 m with 8 cm spikes, rows 15 cm in 0.7 m strips with paths and a tramline, sparrow 15 cm,
//             kestrel 34 cm, nest box 15 x 15 x 20 cm with a 3 cm hole (house-sparrow size), post 2.15 m, stool 0.5 m, farmer 1.75 m;
//             (2) real practice: the box faces away from the road toward the quiet field, mounted above crop height, built from
//             wood offcuts or mud and straw; (3) real behaviour: sparrows glean caterpillars at the stem base and hawk moths in flight,
//             kestrels hover-hunt over fields, the road traffic keeps birds off the near side
//  sound    - this plan only: a field wind bed (.03), a light bird-song bed (.025), a faint traffic bed only while line 3 shows the road
//             (.02) and a few chirps at the landings (.04), all ducked under the voice
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => (i === 0 && k === 0 ? 0 : S[Math.min(i, S.length - 1)].words[Math.min(k, S[Math.min(i, S.length - 1)].words.length - 1)].start);
const PI = Math.PI;
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });

// ---------- key times (word starts); T.lN = start of spoken line N+1 ----------
const T = { l1: W(1), l2: W(2), l3: W(3), l4: W(4), l5: W(5), l6: W(6), l7: W(7),
  raptor2: W(1, 1), small2: W(1, 2), eat2: W(1, 4), bugs2: W(1, 5), harm2: W(1, 8), farmer2: W(1, 9), near2: W(1, 13),
  nest3: W(2, 3), any3: W(2, 5), look3: W(2, 8), safe3: W(2, 12),
  wood4: W(3, 6), mud4: W(3, 8), put4: W(3, 9), pole4: W(3, 11), mid4: W(3, 14),
  road5: W(4, 4), birds5: W(4, 7), safe5: W(4, 12), spray6: W(5, 10), crop7: W(6, 4), better7: W(6, 5), cost7: W(6, 6), like8: W(7, 5) };

// ---------- layout (metres). Island front face at z = 15; the camera mostly works from +z; the road is at -z ----------
const FX0 = -5.25, FX1 = 5.25, FZ0 = -5, FZ1 = 8.5, PITCH = .7;            // strip centres -5.25 .. 5.25; paths half-way between
const TRAM = 1.75;                                                            // the strip at x 1.75 is left out: a 1 m tramline
const HP = 2.15, ROOF = HP + .238;                                            // post height, the top of the box roof (a bird's feet)
const PA = [-1.4, 2.0], P1 = [1.75, -3.4], P2 = [1.75, .8];                   // post A (mid-field), post B before and after the move
const ROAD_Z = -15;                                                           // far beyond the headland (preview: at -9.5 the cars filled the frame)
const HS = [-.27, 6.0];                                                       // the hero stalks (edge line of the strip at x -.35)
const field = obj('field', 'bh_wheat', [0, 0, 0], { x0: FX0, x1: FX1, z0: FZ0, z1: FZ1, pitch: PITCH, h: .95, dens: 14, seed: 931, skip: [TRAM],
  clear: [[...PA, .25], [...HS, .2], [.12, 6.45, .3], [.12, 6.9, .32]],   /* a clear sight line from the path to the hero stalks */ ripeK: [[0, 0], [T.l6 + .1, 0], [T.l6 + 1.4, 1]] });
const ripe = [[0, 0], [T.l6 + .1, 0], [T.l6 + 1.4, 1]];
const heroes = [[-.2, 5.88, .9, 1], [-.2, 6.0, .92, 2], [-.2, 6.13, .88, 3], [-.34, 5.94, .9, 4], [-.35, 6.08, .93, 5]].map(([x, z, h, s], i) =>
  obj('hs' + i, 'bh_stalk', [x, 0, z], { x, z, h, seed: s, az: i * 1.3, tilt: .2 + i * .04, aphids: i === 1 ? 46 : 0, aphidY: [.5, .7], chewed: i === 0, ripeK: ripe }));

// ---------- the farmer ----------
const at = (F, y = 0) => [F[0], y, F[1]];
// line 2: squats at the path end watching the sparrow come close
const F2w = [.9, 9.1];                                                        // on the headland, clear of the crop
// line 4: walks up the tramline (box swinging in the L hand, hammer in the R), climbs the stool at post B facing -z, raises the box
// (bhBoxUp palms (+-.14, 1.71, .24) -> the box centre .25 in front at stool .5 + 1.75 = 2.25 m), 4 blows (bhHamHit R palm (-.18,
// 1.76, .14)), hammer to the belt
const STOOL = [P1[0] - .25, P1[1]], SH = .5;                               // he stands on it facing +x (yaw pi/2)
const HITS = [18.1, 18.75, 19.4, 20.05].map(h => h + (T.l3 - 16.46));
const trk = [[0, ...at(F2w), PI, 'stand'], [T.farmer2 + .4, ...at(F2w), PI, 'stand'], [T.near2 - .7, ...at(F2w, -.55), PI, 'squatHold'], [T.l2 + .1, ...at(F2w, -.55), PI, 'squatHold'],
  [T.l2 + .15, 2.0, 0, 1.2, PI, 'stand'], [11.5, 2.0, 0, 1.2, PI, 'stand'], [15.3, STOOL[0] - .05, 0, STOOL[1] + .45, null, 'stand', 'walk'], [15.75, STOOL[0], SH, STOOL[1], PI / 2, 'stand'],
  [T.l3 - .1, STOOL[0], SH, STOOL[1], PI / 2, 'bhBoxUp'], [T.l3 + 1.3, STOOL[0], SH, STOOL[1], PI / 2, 'bhBoxUp']];
HITS.forEach(h => trk.push([h - .32, STOOL[0], SH, STOOL[1], PI / 2, 'bhHamUp'], [h, STOOL[0], SH, STOOL[1], PI / 2, 'bhHamHit', null, 'in']));
const tBelt = HITS[3] + .45;
// line 5: presses the box (bhBoxUp), steps down off the stool, walks round the post's near side to its +x side, faces it, bends and grips
// it (bhPull R palm (-.172, 1.209, .499) at yaw -pi/2 -> world (-.499, -.172)), pulls it, turns and walks it up the tramline (bhCarry R palm
// (-.269, 1.04, .26) at yaw 0), plants it (bhPlant R palm (-.228, 1.08, .38) -> P2), lets go and steps beside it facing the camera.
// The stool stays on the post's -x side, so the swinging post never passes through it.
const Fpull = [P1[0] + .499, P1[1] + .172], F2p = [P2[0] + .228, P2[1] - .379], Fend = [2.12, 1.08];
const H0 = 22.8, H1 = 27.15;                                                  // the post is in his palm between H0 and H1
trk.push([tBelt, STOOL[0], SH, STOOL[1], PI / 2, 'bhBoxUp'], [tBelt + .45, STOOL[0], SH, STOOL[1], PI / 2, 'stand'], [21.1, STOOL[0], SH, STOOL[1], PI / 2, 'stand'],
  [21.55, STOOL[0] - .08, 0, STOOL[1] + .45, 0, 'stand'], [22.25, Fpull[0], 0, Fpull[1] + .12, null, 'stand', 'walk'], [22.45, ...at(Fpull), -PI / 2, 'stand'],
  [22.75, ...at(Fpull), -PI / 2, 'bhPull'], [H0 + .1, ...at(Fpull), -PI / 2, 'bhPull'], [H0 + .45, ...at(Fpull), -PI / 2, 'bhCarry'], [H0 + 1.0, 2.05, 0, -2.75, null, 'bhCarry', 'walk'],
  [H1 - .45, ...at(F2p), 0, 'bhCarry', 'walk'], [H1 - .1, ...at(F2p), 0, 'bhPlant'], [H1 + .15, ...at(F2p), 0, 'bhPlant'], [H1 + .7, ...at(F2p), 0, 'stand'],
  [H1 + 1.3, ...at(Fend), 0, 'stand', 'walk'], [T.like8 - .4, ...at(Fend), 0, 'stand'], [T.like8, ...at(Fend), 0, 'ctaHold'], [D + 1, ...at(Fend), 0, 'ctaHold']);
trk.sort((a, b) => a[0] - b[0]);
const HIDE = [[0, 0], [T.l2 + .05, 0], [T.l2 + .1, 1], [11.45, 1], [11.5, 0]];   // 1 = hidden (behind the line-3 camera)
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 6, track: trk, hideK: HIDE } };

// ---------- posts, boxes, tools ----------
const postA = obj('postA', 'bh_pole', [0, 0, 0], { h: HP, plant: [[0, ...PA, 0]] });
const postB = obj('postB', 'bh_pole', [0, 0, 0], { h: HP, plant: [[0, ...P1, 0], [H1, ...P2, 0]], hold: { by: 'farmer', hand: 'R', t0: H0, t1: H1, grip: .85, yawOff: 0 },
  boxCarry: { by: 'farmer', t0: 11.5, t1: T.l3 + 1.25, mixK: [[0, 0], [15.4, 0], [15.9, .5]], off: [0, -.1, 0] }, hitK: HITS });
const stool = obj('stool', 'bh_stool', [STOOL[0], 0, STOOL[1]], { h: SH });
const BUCK = [2.15, -3.85];
const bucket = obj('bucket', 'bh_bucket', [BUCK[0], 0, BUCK[1]], { nest: true, nestOff: [-.3, 0, -.3] });
const NAIL = [P1[0] - .07, HP + .23, P1[1] + .07];                          // the roof nail on his right-hand side (R palm at the blow (1.64, 2.26, -3.22))
const aim = []; HITS.forEach(h => aim.push([h - .4, 1.35, 2.5, -3.05], [h - .12, 1.5, 2.45, -3.2], [h, ...NAIL], [h + .12, NAIL[0], NAIL[1] + .02, NAIL[2]]));
const hammer = obj('hammer', 'bh_hammer', [0, 0, 0], { by: 'farmer', hand: 'R', aimK: aim, beltT: tBelt, hideK: [[0, 1], [11.45, 1], [11.5, 0]] });
const SPR = [-.12, 9.0];
const sprayer = obj('spray', 'bh_sprayer', [SPR[0], 0, SPR[1]], {}, .5);
const road = obj('road', 'far_road', [0, 0, ROAD_Z], { len: 34, w: 6 });

// ---------- insects ----------
const cat = obj('cat', 'bh_cat', [0, 0, 0], { pts: [[-.2, .05, 6.0 + .006], [-.199, .09, 6.0 + .006], [-.198, .13, 6.0 + .006]], progK: [[0, .03], [T.eat2 + .7, .07]],
  grab: { by: 'sB', t: T.eat2 + .78, gone: T.harm2 + .25 }, len: .03 });
const beetle = obj('beetle', 'tomato_bug', [0, 0, 0], { kind: 'beetle', path: [[0, -.334, .26, 5.946], [6, -.334, .33, 5.946], [12, -.334, .4, 5.946]] });
const moths = obj('moths', 'bh_moths', [0, 0, 0], { moths: [{ path: [[27.4, -.5, 1.18, 6.4], [29.3, -.3, 1.15, 6.6]], catch: { by: 'sA', t: 29.3 } },
  { path: [[27.4, .6, 1.25, 7.1], [29.95, .1, 1.3, 7.3]], catch: { by: 'sA', t: 29.95 } }] });

// ---------- birds: sparrows (15 cm) and a kestrel (x2.3 = 34 cm). keys [t, x, y|null, z, act, yaw]; a y key the bird then stays on is a perch ----------
const RA = (dx = 0, dz = 0) => [PA[0] + dx, ROOF, PA[1] + dz], RB = (dx = 0, dz = 0) => [P2[0] + dx, ROOF, P2[1] + dz];
const SHO = [Fend[0] - .165, 1.475, Fend[1] + .0];                           // his right shoulder (yaw 0)
const TB = T.eat2 + .2;                                                       // sB lands by the stalks
const sA = { link: 'sA', male: true, hideBefore: false, keys: [
  [0, 1.2, 3.0, 4.2, 'idle'], [.45, 0, 2.75, 2.95, 'idle'], [.95, ...RA(), 'look', -.4], [2.2, ...RA(), 'look', .3], [3.4, ...RA(), 'preen', .3], [6.5, ...RA(), 'look', -.2],
  [10.9, ...RA(), 'look', PI], [11.3, -.6, 3.0, .5], [11.8, .8, 3.6, -1.5], [12.4, .6, 4.0, -4.0], [13.0, -1.0, 4.1, -5.5], [13.6, -2.6, 3.9, -4.2], [14.1, -2.0, 3.6, -2.0], [14.6, -1.6, 3.0, 0],
  [15.05, ...RA(-.06, 0), 'look', 0], [T.birds5 - .3, ...RA(-.06, 0), 'look', 1.9], [27.3, ...RA(-.06, 0), 'look', 1.9], [27.65, .2, 2.9, 1.4], [28.05, ...RB(), 'look', 0],
  [28.45, ...RB(), 'look', 0], [28.8, 1.2, 1.9, 2.5], [29.1, .3, 1.4, 5.3], [29.3, -.3, 1.2, 6.55], [29.6, -.9, 1.3, 7.0], [29.95, .1, 1.35, 7.3], [30.3, 1.0, 1.7, 5.8], [30.7, 1.6, 2.6, 2.2],
  [31.05, ...RB(), 'look', .4], [33.5, ...RB(), 'preen', .4], [36.5, ...RB(), 'look', .2], [37.7, ...RB(), 'look', .2], [37.95, 1.9, 2.2, 1.0], [38.3, ...SHO, 'look', .3], [D + 1, ...SHO, 'look', -.2]] };
const sB = { link: 'sB', male: false, keys: [
  [3.7, 1.0, 4.0, -4.0, 'idle'], [4.6, .6, 3.0, .5], [5.5, .2, 1.6, 4.0], [TB, .02, null, 6.0, 'look', -PI / 2], [TB + .35, -.12, null, 6.0, 'look', -PI / 2], [T.eat2 + .6, -.12, null, 6.0, 'peck', -PI / 2],
  [T.eat2 + .8, -.12, null, 6.0, 'hold', -PI / 2], [T.harm2 + .3, -.12, null, 6.0, 'look', 0], [T.farmer2 + .6, .02, null, 6.6, 'look', 0], [T.near2 - .9, .02, null, 7.9, 'look', 0], [T.near2 - .3, .7, null, 8.55, 'look', 0], [T.near2 + .3, .7, null, 8.55, 'peck', 0],
  [10.95, .7, null, 8.55, 'look', PI], [11.4, .6, 1.5, 5.6], [11.9, 1.6, 3.0, 2.5], [12.5, 1.6, 3.8, -1.0], [13.2, .3, 4.3, -4.6], [13.8, -1.8, 4.2, -5.0], [14.3, -2.7, 3.7, -2.6], [14.9, -2.1, 3.1, -.3],
  [15.4, ...RA(.06, 0), 'look', 0], [20, ...RA(.06, 0), 'preen', .2], [24, ...RA(.06, 0), 'look', -.3], [D + 1, ...RA(.06, 0), 'look', .3]] };
const kes = { kind: 'kestrel', scale: 2.3, male: true, hideAfter: 10, keys: [[3.5, 8, 6.5, -3], [4.4, 2.6, 4.7, -1.2], [4.75, 1.5, 4.5, -1.0, 'hover', -.6], [6.4, 1.5, 4.5, -1.0, 'hover', -.6], [7.2, -1.5, 4.0, -3.5], [9.5, -8, 5.5, -6]] };
// sparrows pecking and hopping in the paths (wide shots)
const gb = [[-2.1, 4.6], [.7, 1.4], [-3.5, 3.2], [3.5, 4.4], [-.7, 2.9]].map(([x, z], i) => { const keys = [[0, x, null, z, 'look', i * 1.3]]; let t = .5 + i * .37, yw = i * 1.3, dz = 0;
  while (t < D) { const c = (Math.sin(i * 7 + t * 3.1) + 1) / 2; if (c < .45) keys.push([t, x, null, z + dz, 'peck', yw]); else if (c < .7) { yw += .9 * (c - .57) * 6; keys.push([t, x, null, z + dz, 'look', yw]); }
    else { dz = dz ? 0 : .08; keys.push([t, x, null, z + dz, 'idle', dz ? 0 : PI]); } t += 1.1 + c * 1.2; } return { male: i % 2 === 0, keys }; });
const sC = { male: true, hideAfter: 7.5, keys: [[3.8, -3.0, 3.5, -5.0], [5.0, -.2, 3.0, -1.0], [6.2, 3.0, 2.5, 3.0], [7.4, 6.0, 2.8, 6.0]] };
const birds = obj('birds', 'sparrows', [0, 0, 0], { birds: [sA, sB, kes, sC, ...gb] });

// ---------- farm world ----------
const world = [];
[[-12.5, -17.5, 8.5, 1], [-8.5, -17.8, 9.5, 2], [7.5, -17.6, 9, 3], [12.0, -17.0, 8, 1]].forEach(([x, z, h, k], i) =>
  world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-6.6, 6.2, .8, 'ph/shrub_02'], [6.6, 5.4, .8, 'ph/shrub_01'], [6.3, -2.4, .35, 'ph/rock_07'], [-6.8, -1.6, .6, 'ph/shrub_03'], [-3.5, -7.2, .7, 'ph/shrub_01'], [4.2, -7.0, .6, 'ph/shrub_02']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));

const BOXA = [PA[0], HP + .1, PA[1]], BOXB1 = [P1[0], HP + .1, P1[1]];
const beats = [
  // 1 hook: low under box A in mid-field; a sparrow sweeps in and lands on the roof (ring round the box)
  { t: 0, kind: 'info', add: [field, ...heroes, road, farmer, birds, postA, postB, hammer, stool, bucket, sprayer, cat, beetle, moths, ...world,   // LINK writers (farmer, birds) before their readers
      stk('ring1', 'circle_ring', [BOXA[0], BOXA[1] + .02, BOXA[2] + .05], .5, { delay: .25 })],
    camera: { target: [PA[0] + .05, HP + .12, PA[1]], dist: 1.55, elev: .05, az: .42, zoom: 'out' } },
  // 2 wide: a kestrel hovers over the field, sparrows fly across
  { t: T.l1, kind: 'info', remove: ['ring1'],
    camera: { target: [0, 2.4, 1.2], dist: 6.4, elev: .06, az: .22, zoom: 'out' } },
  //   ... close: aphids up the stem (point-down), a caterpillar on the chewed blade; a sparrow lands, takes it and swallows (check)
  { t: T.eat2 - .35, kind: 'info', add: [stk('pt2', 'point_down', [-.2, .73, 6.01], .06, { delay: T.bugs2 - T.eat2 + .35 }), stk('ok2', 'check', [.05, .36, 6.02], .08, { delay: T.harm2 - T.eat2 + .7 })],
    camera: { target: [-.16, .3, 6.0], dist: .85, elev: .12, az: .3, zoom: 'in' } },
  //   ... pull out: the farmer squats at the path end, the sparrow hops close to him
  { t: T.farmer2 - .1, kind: 'info', remove: ['pt2', 'ok2'],
    camera: { target: [.8, .55, 8.7], dist: 2.6, elev: .16, az: .75, zoom: 'out' } },
  // 3 two sparrows circle out toward the road, see the traffic (cross on the road), turn back and land on box A in the foreground
  { t: T.l2, kind: 'info', add: [stk('x3', 'cross', [-.4, 1.4, ROAD_Z], 1.1, { delay: T.any3 - T.l2, pulse: true })],
    camera: { target: [-1.2, 2.5, -4.0], dist: 7.4, elev: .04, az: 0, zoom: 'out' } },
  // 4 the farmer at the stool on post B: box up, four blows; the bucket of mud, straw and wood and a mud nest at the stool foot
  { t: T.l3, kind: 'info', remove: ['x3'],
    camera: { target: [P1[0] - .1, 1.45, P1[1] + .1], dist: 4.2, elev: .1, az: .5, zoom: 'in' } },
  //   ... close on the nailed box, the hole and the nail heads (check)
  { t: HITS[2] - .5, kind: 'info', add: [stk('ok4', 'check', [BOXB1[0] + .22, BOXB1[1] + .2, BOXB1[2] + .05], .1, { delay: T.mid4 - (HITS[2] - .5) - .3 })],
    camera: { target: [P1[0], HP + .08, P1[1] + .05], dist: 1.45, elev: .1, az: 1.15, zoom: 'in' } },   // from the side opposite the farmer
  // 5 he steps down, pulls post B and walks it away from the road ...
  { t: T.l4, kind: 'info', remove: ['ok4'],
    camera: { target: [P1[0] + .3, 1.15, P1[1] + .8], dist: 4.4, elev: .12, az: 1.2, zoom: 'out' } },
  //   ... plants it facing the quiet field; the sparrow on box A watches (eyes) and flies over to the new box
  { t: 24.6, kind: 'info', add: [stk('eye5', 'eyes', [PA[0] - .06, ROOF + .17, PA[1]], .09, { delay: T.birds5 - 24.6 })],
    camera: { target: [P2[0] - .3, 1.45, P2[1] + .2], dist: 5.6, elev: .14, az: -1.12, zoom: 'in' } },
  // 6 low at the field edge: the sparrow takes two moths in flight; the sprayer stands unused, dusty (cross on it, this beat only)
  { t: T.l5, kind: 'info', remove: ['eye5'], add: [stk('x6', 'cross', [SPR[0], .62, SPR[1]], .14, { delay: T.spray6 - T.l5, pulse: true })],
    camera: { target: [0, .8, 7.0], dist: 3.9, elev: .06, az: .03, zoom: 'in' } },
  // 7 wide: the wheat turns gold, sparrows on both boxes and in the paths (ring round the crop, sparkles on the grain)
  { t: T.l6, kind: 'info', remove: ['x6'], add: [stk('ring7', 'circle_ring', [.2, 1.0, 4.4], 1.8, { delay: T.crop7 - T.l6 }), stk('spk7', 'sparkles', [-.5, 1.15, 4.9], .32, { delay: T.better7 - T.l6 })],
    camera: { target: [.2, 1.0, 1.8], dist: 8.2, elev: .28, az: -.15, zoom: 'out' } },
  // 8 CTA: the farmer by post B, the sparrow on his shoulder; thumbs-up; slow pull-out arcing round
  { t: T.l7, kind: 'info', remove: ['ring7', 'spk7'], add: [stk('thumb8', 'thumbs_up', [Fend[0] + .45, 1.75, Fend[1] + .2], .22, { delay: T.like8 - T.l7 - .2 })],
    camera: { target: [Fend[0] - .2, 1.35, Fend[1]], dist: 2.9, elev: .1, az: .25, spin: .45, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'ليه الفلاح بيعمل بيوت للطيور وسط الحقل',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 36, d: 38, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 10, soilTint: [1.08, 1.02, .92], horizon: 'nile', cover: 'medium',
    haze: .4, sunElev: 48, sunAz: 25, turbidity: 2.4, water: '#7f9a8f', waves: 0, foam: false, birds: 2, birdModel: 'Stork', motes: .3, clouds: 14,
    // sound library (this plan only, at or under the global bed .03 / calls .05)
    sfxBed: 'wind', sfxBeds: [{ cat: 'bird', idx: 0, gain: .025 }, { cat: 'street', idx: 0, gain: .02, start: T.l2, end: T.l3, fade: 1.0 }],
    sfxCalls: [{ cat: 'bird', idx: 2, gain: .04, times: [.9, 15.1, 28.0, 38.3] }] },
  style: { camEase: .6, captionY: .78, exposure: .93, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
