// "ليه الفلاح بيزرع الريحان جنب الطماطم بالذات؟!" (voice-over 2026-11-28, 8 lines, 38.0 s, one take). Real-sky island of Delta farmland in
// bright late-morning sun: a moist silt bed with a staked tomato row (plants 1.0-1.15 m, 1.1 m apart, canes behind them) and sweet basil
// planted between the tomatoes and round the row, a black drip line along the plant feet, a lone tomato 2 m off to the left with no basil.
// Each line is shown by things and actions, never by words, and each beat adds a new action; the plants are BIG in frame (lessons from
// sheep_thorns, cabbage_cold, strawberry_flowers, tomato_stake):
//  1 hook: the tomato with the basil beside it, the first green scent wisps curling up (ring round the pair)
//  2 the scent swirls rise strong from the basil (point-down on it); whiteflies fly in at the tomato, hesitate in the swirls and turn
//    back up and away, again and again (check)
//  3 the lone tomato far from any basil: whiteflies fly in and settle on its leaves, green aphids appear on it (cross, this beat only);
//    back at the pair, the wisps reach the tomato leaves across the short gap (arrow from the tomato to the basil)
//  4 the farmer walks in behind the row with a basil seedling in his palm, squats, sets it into the gap between two tomatoes and presses
//    the soil; the wide view shows basil all round the row; he picks up the watering can and waters the seedling and the tomato foot
//    (water drop, check)
//  5 full sun: the seedling grows, the drip line starts dripping and wet rings spread at every emitter; a ladybug walks the drip pipe
//    (sparkles on the leaves)
//  6 he squats at a basil plant, pinches two tips into a small basket, lifts a bunch and winds raffia round it (thumbs-up on the bunch)
//  7 wide: tomatoes ripen on the row, a crate of tomatoes and a crate of basil bunches side by side; he walks over with his bunch and
//    takes a tomato from the crate (ring round the two crops)
//  8 CTA: he stands holding the tomato and the basil bunch; thumbs-up; slow pull-out arcing round
// Step up vs the last render (sheep_thorns, score 76):
//  motion   - (1) whiteflies with beating wings on real flight paths that approach, hover-hesitate and turn back in the scent, and others that
//             settle and make small hops; aphids crawl; (2) basil is a live plant: every node bends with the wind (stronger at the top),
//             leaves flutter on their petioles, the seedling unfolds its upper pairs as it grows; (3) contact by construction: seedling,
//             picked tips, the bunch, the can and the tomato all ride the probe-tuned palms (new poses basilPick / basilDrop, error < 6 mm)
//  graphics - (1) new procedural sweet basil: 4-sided square stem, decussate opposite pairs, ovate cupped glossy leaves (clearcoat, pale
//             midrib, curved veins), side shoots, folded top bud, white flower spikes; (2) scent wisps: tapered curling tubes with puffs
//             travelling up them, faded at both ends; (3) drip line with emitters, forming and falling drops, spreading wet rings; slatted
//             crates of tomatoes and of tied bunches, raffia winding on, a 7-spot ladybug
//  realism  - (1) real sizes: tomato 1.0-1.15 m, fruit 5.8-7 cm, basil 0.34 m with 4-7 cm leaves, seedling with 3 cm leaves, whitefly
//             1.6 mm body / 3 mm wings, aphid 2 mm, ladybug 7 mm, farmer 1.75 m, crate 0.5 x 0.35 x 0.24 m, can 7 l; (2) real practice:
//             basil 0.55 m from the tomato, between plants and round the row, watered at the foot, drip irrigation; pinching the top
//             tips, a raffia-tied bunch; (3) real behaviour: pests settle on the tomato with no basil near and hesitate in the scent
//             near the basil (shown as a tendency, not a wall: line 3 says it is not guaranteed)
//  sound    - this plan only: a field wind bed (.03) plus a light bird bed (.02), no calls, all ducked under the voice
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
  smell2: W(1, 4), bugs2: W(1, 9), less2: W(1, 13), near2: W(1, 19), notSure3: W(2, 3), close3: W(2, 11), reach3: W(2, 16),
  plant4: W(3, 2), around4: W(3, 7), water4: W(3, 11), sun5: W(4, 2), water5: W(4, 3), comfy5: W(4, 6), pick6: W(5, 7), sold6: W(5, 9),
  two7: W(6, 4), like8: W(7, 5) };

// ---------- layout (metres). Island front face at z = 8; the camera works from +z ----------
const RZ = 5.75, STK = [0, -.1];                                   // tomato row line; canes behind the plants (foliage toward the camera)
const TOM = [[-1.1, 51, 1.05], [0, 57, 1.12], [1.1, 53, 1.08]];   // [x, seed, h]
const TF = [-3.1, RZ];                                            // the lone tomato, 2 m from any basil
const B1 = [.55, 5.8], SD = [-.55, 5.8];                          // hero basil between T1 and T2; the seedling spot between TA and T1
const BAS = [[-1.1, 6.35, 61, .3], [1.1, 6.4, 63, .33], [1.65, 5.8, 65, .3], [-1.65, 5.8, 67, .31]];   // basil round the row
const TC = [-.5, 7.0], BC = [.25, 7.0];                           // tomato crate, basil crate
const ripe = [[0, .55], [T.l6 + .1, .55], [T.two7 + .6, .88]];
const tomatoes = TOM.flatMap(([x, sd, h], i) => [
  obj('tom' + i, 'tomato_plant', [x, 0, RZ], { reg: i === 1 ? 't1' : undefined, seed: sd, h, stake: STK, upK: [[0, 1]], ripeK: ripe.map(([t, v]) => [t, v + i * .05]), wind: [1, .2],
    growK: [[0, 1], [T.l4 + .2, 1], [T.l5 - .4, 1.05]], gustK: [[0, .15]], ties: [{ y: .42, k: [[0, 1]] }, { y: .85, k: [[0, 1]] }] }),
  obj('cane' + i, 'tomato_stake', [x + STK[0], 0, RZ + STK[1]], {})]);
const tomFar = [obj('tomF', 'tomato_plant', [TF[0], 0, TF[1]], { reg: 'tf', seed: 59, h: 1.05, stake: STK, upK: [[0, 1]], ripeK: [[0, .5]], wind: [1, .2], gustK: [[0, .15]], ties: [{ y: .42, k: [[0, 1]] }, { y: .85, k: [[0, 1]] }] }),
  obj('caneF', 'tomato_stake', [TF[0] + STK[0], 0, TF[1] + STK[1]], {})];

// ---------- the farmer ----------
const at = (F, y = 0) => [F[0], y, F[1]];
// line 4: walks in behind the row with the seedling in his right palm, squats facing +z (squatReach R palm (-.048, .156, .404)), sets it
// in and presses the soil; reaches the can on the soil (basilDrop R (-.361, .241, .083)), stands, steps left and pours (pickReach R
// (-.104, 1.032, .40)); sets the can down and walks off left
const Fpl = [SD[0] + .048, SD[1] - .404], CAN0 = [Fpl[0] - .361, Fpl[1] + .083];
const Fpour = [-.616, 5.42], CAN1 = [Fpour[0] - .361, Fpour[1] + .083];
const TP = T.plant4 + .7;                                         // the seedling is set into the soil
const trk = [[16.0, -2.3, 0, 5.25, PI / 2, 'stand'], [17.3, ...at(Fpl), null, 'stand', 'walk'], [17.45, ...at(Fpl), 0, 'stand'], [17.85, ...at(Fpl, -.55), 0, 'squatReach'],
  ...[0, 1, 2].map(k => [TP + .3 + k * .28, ...at(Fpl, k % 2 ? -.55 : -.575), 0, 'squatReach']),
  [T.around4 - .2, ...at(Fpl, -.55), 0, 'basilDrop'], [T.around4 + .05, ...at(Fpl, -.55), 0, 'basilDrop'], [T.around4 + .5, ...at(Fpl), 0, 'stand'],
  [T.water4 - 1.0, ...at(Fpour), 0, 'pickReach', 'walk'], [T.l4 + .1, ...at(Fpour), 0, 'pickReach'], [T.l4 + .4, ...at(Fpour, -.55), 0, 'basilDrop'], [T.l4 + .6, ...at(Fpour, -.55), 0, 'basilDrop'],
  [T.l4 + .95, ...at(Fpour), 0, 'stand'], [T.l4 + 2.0, -2.4, 0, 5.2, null, 'stand', 'walk']];
// line 6: squats at basil B3 facing +x (yaw pi/2: R palm world = (+.357, .268, +.084) in basilPick), pinches two tips into the basket
// (basilDrop R world (+.083, .241, +.361)), lifts a bunch out, stands and ties it (tieHigh R world (+.318, .978, +.042))
const B3 = BAS[1], F6 = [B3[0] - .357, B3[1] - .084], BSK = [F6[0] + .083, F6[1] + .361];
const p1 = T.l5 + .35, p2 = p1 + 1.05, lift = p2 + 1.0;
trk.push([T.l5 - .3, ...at(F6, -.55), PI / 2, 'basilDrop'], [p1, ...at(F6, -.55), PI / 2, 'basilPick'], [p1 + .3, ...at(F6, -.55), PI / 2, 'basilPick'], [p1 + .7, ...at(F6, -.55), PI / 2, 'basilDrop'],
  [p2, ...at(F6, -.55), PI / 2, 'basilPick'], [p2 + .3, ...at(F6, -.55), PI / 2, 'basilPick'], [p2 + .7, ...at(F6, -.55), PI / 2, 'basilDrop'], [lift, ...at(F6, -.55), PI / 2, 'basilDrop'],
  [lift + .5, ...at(F6), PI / 2, 'tieHigh'], [T.l6 + .1, ...at(F6), PI / 2, 'tieHigh']);
// line 7: walks to the tomato crate, squats facing +z (cabLower L (.123, .457, .364)) and takes a tomato; line 8: stands holding both
// (cabHold L (.123, 1.064, .293), R (-.123, 1.064, .293))
const Fc = [TC[0], TC[1] - .36];
trk.push([T.two7 - .5, ...at(Fc), null, 'stand', 'walk'], [T.two7 - .3, ...at(Fc), 0, 'stand'], [T.two7 + .25, ...at(Fc, -.55), 0, 'cabLower'], [T.l7 - .15, ...at(Fc, -.55), 0, 'cabLower'],
  [T.l7 + .5, ...at(Fc), 0, 'cabHold'], [D + 1, ...at(Fc), 0, 'cabHold']);
trk.sort((a, b) => a[0] - b[0]);
const HIDE = [[0, 1], [15.95, 1], [16.0, 0], [T.l4 + 1.95, 0], [T.l4 + 2.0, 1], [T.l5 - .35, 1], [T.l5 - .3, 0]];
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 4, track: trk, hideK: HIDE } };

// ---------- basil ----------
const growS = [[0, .22], [T.l4 + .3, .22], [T.l5 - .5, .62]];
const basil = [
  obj('b1', 'basil_plant', [B1[0], 0, B1[1]], { reg: 'b1', seed: 7, h: .34, flowers: true, wind: [1, .2], gustK: [[0, .1]] }),
  obj('sd', 'basil_plant', [SD[0], 0, SD[1]], { seed: 11, h: .3, wind: [1, .2], growK: growS, plantIn: { t0: 16.0, t1: TP, by: 'farmer', hand: 'R' } }),
  ...BAS.map(([x, z, sd, h], i) => obj('b' + (i + 2), 'basil_plant', [x, 0, z], { seed: sd, h, flowers: i % 2 === 0, wind: [1, .2], gustK: [[0, .1]],
    picks: i === 1 ? [{ t0: p1 + .05, t1: p1 + .72, by: 'farmer', hand: 'R' }, { t0: p2 + .05, t1: p2 + .72, by: 'farmer', hand: 'R' }] : undefined }))];
// scent: strong from the hero basil, drifting toward the tomato; faint from the others
const scentK = [[0, .35], [T.l1 - .1, .35], [T.smell2 - .3, 1], [T.l2 - .2, 1], [T.l2 + .3, .35], [T.close3 - .5, .35], [T.close3, 1], [T.l3 + .2, 1], [T.l3 + .7, .3], [D, .3]];
const scent = [obj('sc1', 'basil_scent', [B1[0], .1, B1[1]], { seed: 9, n: 8, r: .09, h: .58, drift: [-.32, .02], showK: scentK }),
  ...BAS.slice(0, 2).map(([x, z], i) => obj('sc' + (i + 2), 'basil_scent', [x, .08, z], { seed: 20 + i, n: 4, r: .07, h: .4, drift: [0, 0], thick: .8, showK: [[0, .25]] }))];

// ---------- pests (whiteflies 1.6 mm body / 3 mm wings, aphids 2 mm) ----------
const T1L = [[.15, .55, 5.88], [.2, .7, 5.92], [.12, .82, 5.98], [.25, .62, 6.02], [.18, .46, 5.82], [.1, .68, 5.78], [.22, .9, 5.9], [.28, .5, 5.95]];
const pests = [
  obj('flyR', 'pest_flies', [0, 0, 0], { kind: 'white', n: 22, from: [1.15, .98, 5.5], spread: [.4, .25, .35], targets: T1L, mode: 'repel', t0: T.bugs2 - .5, t1: T.l2 + .3, seed: 13 }),
  obj('flyL', 'pest_flies', [0, 0, 0], { kind: 'white', n: 20, from: [TF[0] + .55, 1.05, TF[1] - .3], spread: [.4, .3, .4], reg: 'tf', mode: 'land', t0: T.l2 - .2, stagger: 1.8, seed: 17 }),
  obj('aph', 'pest_flies', [0, 0, 0], { kind: 'aphid', n: 16, reg: 'tf', appearK: [[0, 0], [T.l2 + .6, 0], [T.close3, 16]], t0: T.l2, seed: 19 }),
  obj('lady', 'tomato_bug', [0, 0, 0], { kind: 'ladybug', path: [[T.water5 - .3, .2, .0175, 5.885], [T.comfy5 + .3, .4, .0175, 5.885], [T.l5 + .2, .5, .0175, 5.882]], hideAt: T.l5 + .5 })];

// ---------- props ----------
const can = obj('can', 'ol_can', [0, 0, 0], { carryBy: 'farmer', hand: 'R', show: [T.around4 + .05, T.l4 + .55], restK: [[0, CAN0[0], CAN0[1], .4], [T.l4 + .55, CAN1[0], CAN1[1], .8]],
  pourK: [[T.water4 - .6, 0], [T.water4 - .2, 1], [T.l4 - .25, 1], [T.l4 + .05, 0]], aimK: [[T.water4 - .4, SD[0], .01, SD[1] + .02], [T.water4 + .3, SD[0], .01, SD[1] + .02], [T.l4 - .3, -.25, .01, 5.8]] });
const drip = obj('drip', 'drip_line', [0, 0, 0], { pts: [[-1.95, 5.89], [-.55, 5.885], [.55, 5.885], [1.95, 5.89]], every: .275, flowK: [[0, 0], [T.water5 - .2, 0], [T.water5 + .2, 1], [T.l5, 1], [T.l5 + .3, 0]], wetK: [[0, 0], [T.water5, 0], [T.comfy5 + .3, 1], [D, .7]] });
const basket = obj('basket', 'tomato_basket', [BSK[0], 0, BSK[1]], { kind: 'basil', n0: 3, fillK: [[0, 3], [p1 + .72, 4], [p2 + .72, 5], [lift + .1, 4]] });
const bunch = obj('bunch', 'basil_bunch', [0, 0, 0], { by: 'farmer', hand: 'R', showK: [[0, 0], [lift + .08, 1]], tieK: [[0, 0], [lift + .9, 0], [T.sold6 + .1, 1]], seed: 23 });
const tomH = obj('tomH', 'bt_held', [0, 0, 0], { by: 'farmer', hand: 'L', showK: [[0, 0], [T.two7 + .3, 1]] });
const crates = [obj('crT', 'bt_crate', [TC[0], 0, TC[1]], { kind: 'tomato', nK: [[0, 24], [T.two7 + .3, 23]] }), obj('crB', 'bt_crate', [BC[0], 0, BC[1]], { kind: 'basil', n: 4 })];
const sun = obj('sun', 'sun_glow', [-.6, 1.9, 4.4], { size: 1.1, showK: [[0, 0], [T.l4 + .1, 0], [T.sun5, 1], [T.l5 - .5, 1], [T.l5, 0]] });
const bed = obj('bed', 'clover_bed', [-.8, 0, 5.95], { w: 6.4, d: 2.5, ridges: 'lrb' });

// ---------- farm world ----------
const world = [];
[[-9.5, -6.5, 8.5, 1], [7.8, -7.2, 9, 3]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-4.8, 7.0, .8, 'ph/shrub_02'], [4.4, 6.0, .8, 'ph/shrub_01'], [3.6, 3.4, .35, 'ph/rock_07'], [-6.6, 3.6, .5, 'ph/shrub_03']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));

// sticker spots (world)
const BUN = [F6[0] + .318, .978, F6[1] + .042];
const beats = [
  // 1 hook: the tomato and the basil beside it, the first scent wisps (ring round the pair)
  { t: 0, kind: 'info', add: [bed, drip, ...tomatoes, ...tomFar, ...basil, ...scent, ...pests, can, basket, bunch, tomH, ...crates, sun, farmer, ...world,
      stk('ring1', 'circle_ring', [.22, .45, 5.85], .95, { delay: .2 })],
    camera: { target: [.2, .52, 5.8], dist: 2.35, elev: .2, az: .12, zoom: 'in' } },
  // 2 the strong scent rises from the basil (point-down on it) ...
  { t: T.l1, kind: 'info', remove: ['ring1'], add: [stk('pt2', 'point_down', [B1[0], .5, B1[1] + .04], .1, { delay: T.smell2 - T.l1 })],
    camera: { target: [B1[0] - .08, .36, B1[1]], dist: 1.05, elev: .22, az: .2, zoom: 'in' } },
  //   ... whiteflies fly in at the tomato ...
  { t: T.bugs2 - .4, kind: 'info', remove: ['pt2'],
    camera: { target: [.38, .66, 5.85], dist: 1.0, elev: .14, az: .3, zoom: 'in' } },
  //   ... and turn back in the swirls, again and again (check)
  { t: T.less2 - .2, kind: 'info', add: [stk('ok2', 'check', [.05, .98, 5.95], .11, { delay: T.near2 - T.less2 - .2 })],
    camera: { target: [.3, .6, 5.82], dist: 1.6, elev: .16, az: .1, zoom: 'out' } },
  // 3 the lone tomato with no basil near: flies settle, aphids appear (cross) ...
  { t: T.l2, kind: 'info', remove: ['ok2'], add: [stk('x3', 'cross', [TF[0] + .28, 1.12, TF[1] + .2], .13, { delay: T.notSure3 - T.l2 + .2, pulse: true })],
    camera: { target: [TF[0] + .05, .7, TF[1] + .05], dist: 1.25, elev: .14, az: .25, zoom: 'in' } },
  //   ... back at the pair: the wisps reach the tomato across the short gap (arrow from the tomato to the basil)
  { t: T.close3 - .45, kind: 'info', remove: ['x3'], add: [stk('ar3', 'arrow_right', [.26, .3, 5.95], .12, { delay: T.close3 - (T.close3 - .45) + .2 })],
    camera: { target: [.26, .42, 5.8], dist: 1.65, elev: .26, az: -.1, zoom: 'out' } },
  // 4 the farmer walks in with the seedling, squats and sets it into the gap ...
  { t: T.l3, kind: 'info', remove: ['ar3'],
    camera: { target: [SD[0] + .05, .45, SD[1] - .15], dist: 2.1, elev: .3, az: .1, zoom: 'in' } },
  //   ... close on the palm and the seedling going in, the soil pressed
  { t: TP - .4, kind: 'info',
    camera: { target: [SD[0], .14, SD[1] - .05], dist: 1.0, elev: .5, az: .15, zoom: 'in' } },
  //   ... wide: basil between the tomatoes and round the row; he reaches the can and stands
  { t: T.around4 - .3, kind: 'info',
    camera: { target: [-.25, .35, 5.95], dist: 3.7, elev: .62, az: .22, zoom: 'out' } },
  //   ... he waters the seedling and the tomato foot (water drop, check)
  { t: T.water4 - .7, kind: 'info', add: [stk('wd4', 'water_drop', [-.42, .5, 5.95], .1, { delay: .55 }), stk('ok4', 'check', [-.15, .55, 5.95], .1, { delay: T.l4 - .35 - (T.water4 - .7) })],
    camera: { target: [-.5, .42, 5.72], dist: 1.75, elev: .26, az: .28, zoom: 'in' } },
  // 5 full sun: both grow, the drip line starts, wet rings spread ...
  { t: T.l4, kind: 'info', remove: ['wd4', 'ok4'],
    camera: { target: [0, .5, 5.8], dist: 2.8, elev: .22, az: .18, zoom: 'out' } },
  //   ... close on the dripping emitters under the basil, a ladybug walks the pipe (sparkles on the leaves)
  { t: T.water5 + .5, kind: 'info', add: [stk('spk5', 'sparkles', [B1[0] + .05, .38, B1[1] + .08], .09, { delay: T.comfy5 - T.water5 - .5 })],
    camera: { target: [.4, .14, 5.86], dist: .95, elev: .32, az: .15, zoom: 'in' } },
  // 6 he pinches basil tips into a small basket ...
  { t: T.l5, kind: 'info', remove: ['spk5'],
    camera: { target: [F6[0] + .2, .3, F6[1] + .15], dist: 1.6, elev: .26, az: .35, zoom: 'in' } },
  //   ... stands, the raffia winds round the bunch (thumbs-up on the bunch)
  { t: lift + .3, kind: 'info', add: [stk('tu6', 'thumbs_up', [BUN[0], BUN[1] + .33, BUN[2] + .05], .12, { delay: T.sold6 - lift - .4 })],
    camera: { target: [BUN[0] - .05, BUN[1] - .05, BUN[2]], dist: 1.25, elev: .08, az: .85, zoom: 'out' } },
  // 7 wide: ripening tomatoes, the two crates side by side; he takes a tomato (ring round the two crops)
  { t: T.l6, kind: 'info', remove: ['tu6'], add: [stk('ring7', 'circle_ring', [(TC[0] + BC[0]) / 2, .22, TC[1]], 1.0, { delay: T.two7 - T.l6 })],
    camera: { target: [-.1, .45, 6.3], dist: 3.7, elev: .3, az: .12, zoom: 'out' } },
  // 8 CTA: holding the tomato and the basil bunch; thumbs-up; slow pull-out arcing round
  { t: T.l7, kind: 'info', remove: ['ring7'], add: [stk('thumb8', 'thumbs_up', [Fc[0] + .42, 1.6, Fc[1] + .2], .2, { delay: T.like8 - T.l7 - .2 })],
    camera: { target: [Fc[0] + .05, .95, Fc[1] + .15], dist: 2.6, elev: .14, az: .2, spin: .45, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'ليه الفلاح بيزرع الريحان جنب الطماطم',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 22, d: 16, depth: 3.2 }, flatTop: true, soil: 'aerial_grass_rock', soilRepeat: 8, soilTint: [1.0, .97, .9], horizon: 'nile', cover: 'high',
    haze: .4, sunElev: 46, sunAz: 25, turbidity: 2.4, water: '#7f9a8f', waves: 0, foam: false, birds: 3, birdModel: 'Stork', motes: .35, clouds: 12,
    // sound library (this plan only, at or under the global bed .03 / calls .05)
    sfxBed: 'wind', sfxBeds: [{ cat: 'forest', idx: 5, gain: .02 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
