// "ليه الكوز الأحمر اللي بيطلع وسط زرعة الدرة أو وسط الغيط الناس بتنبهر بيه؟" (voice-over 2026-11-28, 10 lines, 49.98 s, one take).
// Real-sky island of Delta farmland at late morning: a maize field on soil ridges (rows along x, 0.75 m apart, 2.1-2.4 m plants, built from
// the plant itself by renderer maize_field), green husked ears everywhere, two yellow ears peeled open beside ONE red ear in the front row;
// a block of a red variety on the right (3 rows x 6 plants, mostly two red ears a plant); an old mud-brick house on the left with ears
// hanging from wooden pegs. New renderer pack "Red maize" (renderer/scene.js): rc cobs (14 rows of glossy instanced kernels, anthocyanin
// red-purple, husk leaves that peel back and dry, silk, a soft red glow), rc_hang (pegs + husk-tied hanging ears), rc_kernel (magnified
// kernel: cream turning red as purple anthocyanin granules pop out), rc_scale (old brass pan balance), and maize_field plants with cobs,
// lodging (leanK) and blight lesions (spots/spotK). No words on screen; every line shows its object or action:
//  1 hook: low and close on the red ear, its husk peels open in the first second showing red kernels, a soft red glow (sparkles);
//    pull out to the yellow-green field around it; amazed face
//  2 the red ear beside the yellow and the green ones (ring on the red, pointers on the others); two passers-by walk along the path,
//    stop, look and point at it (eyes)
//  3 old days at the mud-brick house: the farmer carries the red ear across both palms, hangs it on a peg among dry yellow ears (point
//    down), turns and cheers (love face), close on the red ear hanging among the yellow ones (sparkles)
//  4 the red variety today: the block of red-ear plants (sparkles); close on one ear, a magnified kernel pops up beside it (ring,
//    magnifier), purple anthocyanin granules appear and the kernel turns red
//  5 the kernel turns (granules spread); close on the hero ear glowing (heart organ, check); the old pan balance: the red ear against a
//    heap of kernels, the heap side goes down (production first), the farmer points at it (check)
//  6 ninety days: the sun arcs across the sky three times over the block while the husks open and dry (hourglass); the farmer walks in,
//    snaps an ear off and shows it across his palms; a heap of red grain (wheat) and a heap of chopped green fodder (cow)
//  7 two ears on one plant: the block, then close on a plant with two red ears (rings, check, up arrow)
//  8 wind: the red plant sways but stands like a column (up arrow) while an ordinary plant next to it lodges over (cross / check); blight
//    lesions grow on the ordinary plant and it wilts, a microbe at the red plant is blocked (forbidden), thumbs-up
//  9 the farmer stands relaxed by his seed sack holding his red ear (seedling, laughing face), slow pull-out over the healthy field
//    (thumbs-up, sparkles)
// 10 CTA: he turns to us and waves, the ear in his other hand; thumbs-up; slow arcing pull-out
// Step up vs the last render (cabbage_cold, score 78, n 30; dead beats 6, 8, 10, 12):
//  motion   - (1) every beat has a new action: husks peel, passers-by walk, stop, look and point, the ear is carried, hung, snapped off and
//             shown, the balance swings and settles (damped), the sun arcs, the ordinary plant lodges and wilts; (2) contact by
//             construction: the carried ear rides the midpoint of the palms (palms +-.123 m, ear .22 m), the snapped ear starts exactly at
//             the plant's ear and goes to the right palm (pickReach palm on the ear base); (3) follow-through: hung ears swing on their
//             peg, the balance overshoots and settles, plants keep swaying with leaf-tip flutter in the gusts
//  graphics - (1) new kernel-level ear: 14 straight rows of glossy kernels, profile tapering to the tip, every kernel a slightly different
//             red-purple; (2) husk leaves with veins that fold back from the base and dry to straw; silk tuft; (3) magnified kernel with
//             clear-coat, crown dent and granules; brass balance with chains; blight lesions on the leaves
//  realism  - (1) real sizes: plants 2.1-2.4 m, ear .22 m (.024 m radius) at 46 % of the plant height, second ear lower, rows .75 m apart,
//             farmer 1.75 m, balance 1 m, mud-brick house 2.7 m; (2) real behaviour: second ear below the first, ripening = husks open
//             and dry, lodging = the stalk tips over from the base, blight = tan cigar-shaped lesions; (3) old hung ears are husk-tied
//             and hang tip down
//  sound    - this plan only: field wind bed (.03) and a light bird bed (.02), under the voice
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => (i === 0 && k === 0 ? 0 : S[Math.min(i, S.length - 1)].words[Math.min(k, S[Math.min(i, S.length - 1)].words.length - 1)].start);
const PI = Math.PI, RN = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(41);
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, o = {}) => ({ id, type, pos, params, anim: 'none', dust: false, delay: o.delay || 0, ...(o.rotY != null ? { rotY: o.rotY } : {}) });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });

// ---------- key times (word starts); T.lN = start of spoken line N+1 ----------
const T = { l1: W(1), l2: W(2), l3: W(3), l4: W(4), l5: W(5), l6: W(6), l7: W(7), l8: W(8), l9: W(9),
  zar1: W(0, 6), nas1: W(0, 11), amaz1: W(0, 12), red2: W(1, 6), yel2: W(1, 10), grn2: W(1, 11), any2: W(1, 12), look2: W(1, 15),
  farm3: W(2, 6), hang3: W(2, 7), happy3: W(2, 10), diff3: W(2, 12), var4: W(3, 2), col4: W(3, 5), mat4: W(3, 9), anth4: W(3, 11),
  give5: W(4, 4), ben5: W(4, 9), body5: W(4, 10), but5: W(4, 11), prod5: W(4, 14), harv6: W(5, 2), days6: W(5, 5), grain6: W(5, 9), sil6: W(5, 11),
  two7: W(6, 6), prod7: W(6, 8), more7: W(6, 9), noplant7: W(6, 10), col8: W(7, 2), lodg8: W(7, 5), dis8: W(7, 7), blight8: W(7, 9), wilt8: W(7, 10),
  sow9: W(8, 1), rest9: W(8, 3), back9: W(8, 4), ok9: W(8, 7), like10: W(9, 5) };

// ---------- layout (metres). Island front face at z = 8 (camera side +z); maize rows along x ----------
const ROWS = [-2.25, -1.5, -.75, 0, .75, 1.5, 2.25, 3, 3.75, 4.5, 5.25], ZF = 5.25, Y0 = .1, TILT = .42;
// ear centre (world) of a plant cob: base on the stalk at y0 + yf * H, axis tilted TILT from vertical toward ea = az + PI/2 + side
const cobDir = (az, side = 0) => { const ea = az + PI / 2 + side; return [Math.cos(ea) * Math.sin(TILT), Math.cos(TILT), -Math.sin(ea) * Math.sin(TILT)]; };
const SD = PI / 2, cobAt = (x, z, H, az, yf = .46, side = SD, k = .11) => { const d = cobDir(az, side); return [x + d[0] * k, Y0 + yf * H + d[1] * k, z + d[2] * k]; };
const L1 = [[0, .25], [.2, .25], [1.4, .62]];                                                  // hero ear opens in the first second
const glowH1 = [[0, 0], [.1, 1], [2.3, .9], [3.2, 0], [T.give5 - .1, 0], [T.give5 + .3, .8], [T.body5 + .2, .8], [T.but5 + .1, 0]];
const PEEL_B = [[0, .45], [T.l5 + .15, .45], [T.harv6 + 1.4, .72]], DRY_B = [[0, 0], [T.l5 + .15, 0], [T.harv6 + 1.4, .85]];
const H1 = { x: 0, z: ZF, h: 2.3, seed: 11, lod: 'hi', az: PI / 2, cobs: [{ color: 'red', peelK: L1, glowK: glowH1, side: SD }] };
const front = [H1,
  { x: -1.0, z: ZF, h: 2.25, seed: 23, lod: 'hi', az: PI / 2 + .15, cobs: [{ color: 'yellow', peel: .55, side: SD }] },
  { x: 1.0, z: ZF, h: 2.2, seed: 37, lod: 'hi', az: PI / 2 - .2, cobs: [{ color: 'yellow', peel: .5, side: SD }] },
  { x: -.5, z: ZF, h: 2.15, seed: 41, lod: 'hi', az: PI / 2 },
  { x: .5, z: ZF, h: 2.2, seed: 53, lod: 'hi', az: PI / 2 }];
// red variety block (x 2..4.5, 3 rows): HV = the ear he snaps off (line 6), H2 = two ears in view (line 7), R8 = stands in the wind (line 8)
const HV = { x: 2.5, z: ZF, h: 2.1, az: PI / 2 }, H2 = { x: 3.5, z: ZF, h: 2.2, az: PI / 2 }, R8 = { x: 4.5, z: ZF, h: 2.3, az: PI / 2 }, C4 = { x: 2.0, z: ZF, h: 2.2, az: PI / 2 };
const PICK = T.harv6 + 2.0;                                                                    // the ear leaves the plant (after the ninety days)
const block = [];
for (const z of [ZF, 4.5, 3.75]) for (const x of [2, 2.5, 3, 3.5, 4, 4.5]) {
  const id = z === ZF ? { 2: 'C4', 2.5: 'HV', 3.5: 'H2', 4.5: 'R8' }[x] : null, sp = id ? { C4, HV, H2, R8 }[id] : null;
  const h = sp ? sp.h : 2.1 + RN() * .28, az = sp ? sp.az : PI / 2 + (RN() - .5) * .7, two = id ? true : RN() < .8;
  const up = { color: 'red', peelK: PEEL_B, dryK: DRY_B, side: SD + (id === 'H2' ? .45 : 0), ...(id === 'HV' ? { hideK: [[0, 0], [PICK, 0], [PICK + .01, 1]] } : {}) };
  const lo = { color: 'red', y: .34, peel: .32, dryK: DRY_B, side: SD + (id === 'H2' ? -.9 : 2.1 + RN() * .6) };
  block.push({ x, z, h, az, seed: 100 + block.length * 7, lod: id ? 'hi' : 'lo', cobs: two ? [up, lo] : [up] }); }
const P8 = { x: 5.0, z: ZF, h: 2.15, seed: 61, lod: 'hi', az: PI / 2 + .3, leanK: [[0, 0], [T.lodg8 - .55, 0], [T.lodg8 + .35, 1.05]], spots: 46,
  spotK: [[0, 0], [T.dis8 - .1, 0], [T.wilt8 - .2, 1]], rollK: [[0, 0], [T.wilt8 - .3, 0], [T.wilt8 + .5, .75]] };
const windK = [[0, 1], [T.l7, 1], [T.l7 + .5, 4.5], [T.dis8, 4.5], [T.dis8 + .6, 1.6], [D, 1.2]];
const field = obj('field', 'maize_field', [0, 0, 0], {
  rows: { x0: -5, x1: 5, dx: .5, zs: ROWS, h: 2.25, jit: .08, skip: [[-1.25, 1.25, 5.0, 5.5], [1.75, 5.25, 3.5, 5.5]] },
  plants: [...front, ...block, P8, { x: 5.0, z: 4.5, h: 2.2, seed: 71, lod: 'lo' }, { x: 5.0, z: 3.75, h: 2.25, seed: 73, lod: 'lo' }],
  ridges: ROWS.map(z => [z, -5.2, 5.2]), ridgeH: .1, windK, wind: [1, .3] });
const CH1 = cobAt(H1.x, H1.z, H1.h, H1.az), CC4 = cobAt(C4.x, C4.z, C4.h, C4.az), CH2a = cobAt(H2.x, H2.z, H2.h, H2.az, .46, SD + .45), CH2b = cobAt(H2.x, H2.z, H2.h, H2.az, .34, SD - .9);
const CHV = cobAt(HV.x, HV.z, HV.h, HV.az), GHV = cobAt(HV.x, HV.z, HV.h, HV.az, .46, SD, .04);   // ear centre / grab point near its base
const CY1 = cobAt(-1.0, ZF, 2.25, PI / 2 + .15), CG2 = cobAt(.5, ZF, 2.2, PI / 2, .46, 0, .1);

// ---------- old days (line 3): mud-brick house on the left, front wall facing +x at x = -6.7, pegs with husk-tied ears ----------
const WALLX = -6.7, PEGY = 1.74, PEG_R = 6.72, CL = .22;
const house = obj('house', 'mudhouse', [-8.0, 0, 5.6], { w: 3.0, d: 2.6, h: 2.7, seed: 5 }, { rotY: PI / 2 });
const hang = obj('hang', 'rc_hang', [0, 0, 0], { normal: [1, 0, 0], pegs: [[WALLX, PEGY, 6.97], [WALLX, PEGY, PEG_R]],
  cobs: [{ at: [WALLX + .09, PEGY - .02, 6.99], az: .3 }, { at: [WALLX + .095, PEGY - .05, 6.93], az: 1.2, len: .19 }] });
const PEGC = [WALLX + .09, PEGY - .02 - CL / 2, PEG_R];                                          // red ear centre when hung tip down

// ---------- the farmer ----------
const FW = [WALLX + .37, PEG_R];                                                                // mountUp: palms .27 m ahead at 1.67 m
const FS = [-.42, 7.1];                                                                          // beside the balance
const FH = [GHV[0] - .11, GHV[2] + .40];                                                        // pickReach R palm = (+.11, 1.03, -.40) facing -z
const FE = [-2.1, 6.95];                                                                         // by the seed sack (lines 9-10)
const tWalk3 = T.l2 - .5, tPeg = T.hang3 + .4;
const ftr = [[0, -3.4, 0, 7.5, -1.9, 'cabHold'], [tWalk3, -3.4, 0, 7.5, -1.9, 'cabHold'], [T.hang3 - .4, FW[0], 0, FW[1], null, 'cabHold', 'walk'], [T.hang3 - .15, FW[0], 0, FW[1], -PI / 2, 'cabHold'],
  [T.hang3 + .2, FW[0], 0, FW[1], -PI / 2, 'mountUp'], [tPeg + .1, FW[0], 0, FW[1], -PI / 2, 'mountUp'], [tPeg + .4, FW[0], 0, FW[1], -PI / 2, 'stand'],
  [T.happy3 + .1, FW[0] + .1, 0, FW[1] + .05, .7, 'cheer'], [T.diff3, FW[0] + .1, 0, FW[1] + .05, .7, 'cheer'], [T.diff3 + .35, FW[0] + .1, 0, FW[1] + .05, .7, 'stand'],
  [T.l3 + .1, FW[0] + .1, 0, FW[1] + .05, .7, 'stand'], [T.l3 + .2, FS[0], 0, FS[1], 1.1, 'handsHips'],
  [T.prod5 - .2, FS[0], 0, FS[1], 1.1, 'handsHips'], [T.prod5 + .1, FS[0], 0, FS[1], 1.1, 'rcPoint'], [T.l5 - .55, FS[0], 0, FS[1], 1.1, 'rcPoint'],
  [T.l5 - .5, FS[0], 0, FS[1], 1.1, 'stand'], [T.l5 + .2, 1.0, 0, 7.65, null, 'stand', 'walk'], [T.l5 + 1.3, FH[0], 0, 6.4, null, 'stand', 'walk'], [PICK - .7, FH[0], 0, FH[1], PI, 'stand', 'walk'],
  [PICK - .4, FH[0], 0, FH[1], PI, 'pickReach'], [PICK - .02, FH[0], 0, FH[1], PI, 'pickReach'], [PICK + .25, FH[0], 0, FH[1], PI, 'pickPull'], [PICK + .65, FH[0], 0, FH[1], .35, 'cabHold'],
  [T.l6 + .1, FH[0], 0, FH[1], .35, 'cabHold'], [T.l6 + 1.6, 2.2, 0, 7.3, null, 'cabHold', 'walk'], [T.l6 + 5.0, -1.5, 0, 7.3, null, 'cabHold', 'walk'], [T.l6 + 5.75, FE[0], 0, FE[1], 1.6, 'cabHold', 'walk'],
  [T.l9, FE[0], 0, FE[1], 1.6, 'cabHold'], [T.l9 + .5, FE[0], 0, FE[1], .2, 'cabHold'], [T.l9 + .9, FE[0], 0, FE[1], .2, 'ctaWave'], [D + 1, FE[0], 0, FE[1], .2, 'ctaWave']];
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 6, track: ftr,
  hideK: [[0, 1], [tWalk3 - .03, 1], [tWalk3, 0], [T.l3 + .12, 0], [T.l3 + .13, 1], [T.give5 + .3, 1], [T.give5 + .31, 0]] } };
// two passers-by (line 2): walk along the front path, stop, look at the red ear; one points
const P1 = [-.75, 6.35], P2 = [-1.5, 7.05], yawTo = (p, c) => Math.atan2(c[0] - p[0], c[2] - p[1]);
const walker = (id, model, seed, p, x0, t0, t1, pose) => ({ id, type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model, height: id === 'p2' ? 1.7 : 1.76, link: id, seed,
  track: [[0, x0, 0, p[1], -PI / 2, 'stand'], [t0, x0, 0, p[1], -PI / 2, 'stand'], [t1, p[0], 0, p[1], null, 'stand', 'walk'], [t1 + .3, p[0], 0, p[1], yawTo(p, CH1), 'rcLook'],
    [t1 + .65, p[0], 0, p[1], yawTo(p, CH1), pose], [D + 1, p[0], 0, p[1], yawTo(p, CH1), pose]], hideK: [[0, 1], [t0 - .05, 1], [t0 - .02, 0]] } });
const p1 = walker('p1', 'modular_men/Worker', 8, P1, 3.9, T.l1 + .2, T.look2 - .2, 'rcLook'), p2 = walker('p2', 'modular_men/Casual', 9, P2, 4.7, T.l1, T.look2 - .05, 'rcPoint');

// ---------- the carried ears ----------
const cobOld = obj('cobOld', 'rc_cob', [0, 0, 0], { seed: 1601, color: 'red', husk: 'dry', peel: 1, len: CL, swing: .025,
  carry: [[0, 'hide'], [tWalk3 + .02, 'mid:farmer', 0], [tPeg, [...PEGC, PI, PI / 2], .3]] });
const cobH = obj('cobH', 'rc_cob', [0, 0, 0], { seed: 1603, color: 'red', husk: 'green', peelK: PEEL_B, dryK: DRY_B, len: CL,
  carry: [[0, 'hide'], [PICK, [...CHV, TILT, HV.az + PI / 2 + SD], 0], [PICK + .02, 'R:farmer', .22], [PICK + .45, 'mid:farmer', .3], [T.l9 + .7, 'L:farmer', .35]] });

// ---------- props ----------
const SC = [1.0, 6.75], GH = [3.7, 6.85], SH = [4.55, 7.0], SACK = [-2.85, 6.75];
const scale = obj('scale', 'rc_scale', [SC[0], 0, SC[1]], { tiltK: [[0, -.12], [T.prod5 - .1, -.12], [T.prod5 + .4, .24]] });
const heapG = obj('heapG', 'br_heap', [GH[0], 0, GH[1]], { kind: 'redmaize', r: .3, h: .14, n: 2600, seed: 77 });
const heapS = obj('heapS', 'clover_heap', [SH[0], 0, SH[1]], { r: .3, h: .2, count: 260 });
const sack = obj('sack', 'br_sack', [SACK[0], 0, SACK[1]], { w: .44, d: .26, h: .62 }, { rotY: .4 });
const seeds = obj('seeds', 'br_heap', [SACK[0] + .05, 0, SACK[1] + .32], { kind: 'redmaize', r: .1, h: .04, n: 400, seed: 79 });
const KP = [CC4[0] + .27, CC4[1] + .03, CC4[2] + .12];
const kern = obj('kern', 'rc_kernel', KP, { size: .13, dotsK: [[0, 0], [T.anth4 - .2, 0], [T.l4 + .9, 1]], redK: [[0, 0], [T.anth4, 0], [T.l4 + 1.1, 1]] }, { delay: T.mat4 - T.col4 - .15 });
const sunA = [[0, 1.2, 2.2, 3.4], [.35, 3.2, 3.7, 3.4], [.7, 5.2, 2.2, 3.4]], t6 = T.l5 + .2;
const sun = obj('sun', 'sun_glow', [0, 0, 0], { size: 1.0, showK: [[0, 0], [t6 - .1, 0], [t6 + .15, 1], [t6 + 2.0, 1], [t6 + 2.2, 0]],
  posK: [0, .72, 1.44].flatMap((o, k) => sunA.map(([dt, x, y, z], j) => [t6 + o + dt + (j === 0 && k ? .01 : 0), x, y, z])) });
const breeze = obj('breeze', 'breeze', [4.75, .3, 5.6], { box: [3, 1.8, 1.4], gustK: [[0, 0], [T.l7 + .2, 0], [T.l7 + .7, 1], [T.dis8 + .4, 1], [T.dis8 + 1, 0]], wind: [1, .3] });

// ---------- farm world ----------
const world = [];
[[-9.6, -6.6, 8.5, 1], [8.6, -6.9, 9, 3]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[6.9, 7.2, .7, 'ph/shrub_01'], [-5.9, 2.8, .6, 'ph/shrub_02'], [7.4, 4.0, .35, 'ph/rock_07']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));

// ---------- beats ----------
const a = (v, d) => v.map((x, i) => x + d[i]);
const beats = [
  // 1 hook: low and close on the red ear, its husk opens, a soft glow (sparkles) ...
  { t: 0, add: [farmer, p1, p2, field, house, hang, cobOld, cobH, sun, breeze, ...world, stk('spk1', 'sparkles', a(CH1, [.13, .12, .08]), .1, { delay: .5 })],
    camera: { target: CH1, dist: 1.0, elev: -.04, az: .15, zoom: 'in' } },
  //   ... pull out: the yellow-green field around it
  { t: T.zar1 - .1, remove: ['spk1'], camera: { target: [0, 1.3, 5.0], dist: 4.3, elev: .1, az: -.15, zoom: 'out' } },
  //   ... people are amazed (wow face)
  { t: T.nas1 - .1, add: [stk('wow1', 'face_wow', a(CH1, [.25, .4, .15]), .14, { delay: .4 })], camera: { target: a(CH1, [0, -.05, 0]), dist: 1.6, elev: .05, az: .3, zoom: 'in' } },
  // 2 the red ear beside the yellow and green ones (ring on the red one) ...
  { t: T.l1, remove: ['wow1'], add: [stk('ring2', 'circle_ring', a(CH1, [0, 0, .06]), .17, { delay: T.red2 - T.l1 - .1 })], camera: { target: [-.5, 1.22, 5.3], dist: 1.7, elev: .05, az: -.25, zoom: 'in' } },
  //   ... pointers on the yellow ear and the green husked ear
  { t: T.yel2 - .15, remove: ['ring2'], add: [stk('pd2a', 'point_down', a(CY1, [0, .22, .05]), .09, { delay: .15 }), stk('pd2b', 'point_down', a(CG2, [0, .22, .05]), .09, { delay: T.grn2 - T.yel2 + .1 })],
    camera: { target: [0, 1.22, 5.25], dist: 2.7, elev: .08, az: .1, zoom: 'out' } },
  //   ... two passers-by stop and look (eyes)
  { t: T.any2 - .05, remove: ['pd2a', 'pd2b'], add: [stk('eyes2', 'eyes', [-1.1, 2.05, 6.75], .18, { delay: T.look2 - T.any2 })], camera: { target: [-.5, 1.15, 6.0], dist: 4.4, elev: .12, az: 1.1, zoom: 'out' } },
  // 3 old days: the farmer carries the red ear to the mud-brick house ...
  { t: T.l2, remove: ['eyes2'], camera: { target: [-6.4, 1.2, 6.75], dist: 4.6, elev: .12, az: .8, zoom: 'out' } },
  //   ... hangs it on a peg (point down)
  { t: T.hang3 - .3, remove: ['p1', 'p2'], add: [stk('pd3', 'point_down', [PEGC[0] + .03, PEGC[1] + .3, PEGC[2]], .1, { delay: tPeg - T.hang3 + .5 })], camera: { target: [-6.6, 1.5, 6.7], dist: 2.0, elev: .08, az: .45, zoom: 'in' } },
  //   ... turns and cheers (love face)
  { t: T.happy3 - .1, remove: ['pd3'], add: [stk('love3', 'face_love', [FW[0] + .35, 2.1, FW[1] + .3], .16, { delay: .25 })], camera: { target: [-6.45, 1.3, 6.75], dist: 3.0, elev: .1, az: .6, zoom: 'out' } },
  //   ... close on the red ear among the yellow ones (sparkles)
  { t: T.diff3 - .05, remove: ['love3'], add: [stk('spk3', 'sparkles', [PEGC[0] + .05, PEGC[1] + .12, PEGC[2] - .12], .1, { delay: .6 })], camera: { target: [PEGC[0], PEGC[1], 6.84], dist: 1.0, elev: .05, az: .55, zoom: 'in' } },
  // 4 today: the block of red-ear plants (sparkles) ...
  { t: T.l3, remove: ['spk3'], add: [stk('spk4', 'sparkles', [3.2, 2.6, 5.1], .35, { delay: T.var4 - T.l3 + .3 })], camera: { target: [3.2, 1.3, 4.6], dist: 5.2, elev: .22, az: .35, zoom: 'out' } },
  //   ... close on one ear; a magnified kernel pops up beside it (ring, magnifier); purple granules appear
  { t: T.col4 - .05, remove: ['spk4'], add: [kern, stk('ring4', 'circle_ring', a(KP, [0, 0, .05]), .24, { delay: T.mat4 - T.col4 + .2 }), stk('mag4', 'magnifier', a(CC4, [.13, .17, .1]), .08, { delay: T.mat4 - T.col4 + .2 })],
    camera: { target: [(CC4[0] + KP[0]) / 2, CC4[1] + .02, CC4[2] + .06], dist: 1.15, elev: .05, az: .05, zoom: 'in' } },
  // 5 the kernel turns, the granules spread and it goes red ...
  { t: T.l4, remove: ['ring4', 'mag4'], camera: { target: KP, dist: 1.0, elev: .1, az: -.35, zoom: 'in' } },
  //   ... the hero ear glows (heart organ, check); the balance, heaps and sack come in out of frame
  { t: T.give5 - .15, remove: ['kern'], add: [scale, heapG, heapS, sack, seeds, stk('heart5', 'heart_organ', a(CH1, [.15, .14, .1]), .09, { delay: T.ben5 - T.give5 + .1 }), stk('ok5', 'check', a(CH1, [-.14, .16, .1]), .08, { delay: T.body5 - T.give5 + .1 })],
    camera: { target: CH1, dist: .85, elev: .08, az: -.2, zoom: 'out' } },
  //   ... the balance: red ear against a heap of kernels; the heap side goes down, the farmer points (check)
  { t: T.but5 - .05, remove: ['heart5', 'ok5'], add: [stk('ok5b', 'check', [SC[0] + .42, 1.05, SC[1] + .1], .1, { delay: T.prod5 - T.but5 + .45 })], camera: { target: [.55, .8, 6.9], dist: 2.4, elev: .15, az: .2, zoom: 'out' } },
  // 6 ninety days: the sun arcs three times over the block, husks open and dry (hourglass) ...
  { t: T.l5, remove: ['ok5b'], add: [stk('hg6', 'hourglass', [3.2, 2.75, 5.0], .3, { delay: T.days6 - T.l5 - .5 })], camera: { target: [3.2, 1.7, 4.4], dist: 6.4, elev: .28, az: .08, zoom: 'out' } },
  //   ... the farmer snaps an ear off and shows it
  { t: PICK - .75, remove: ['hg6'], camera: { target: [FH[0] + .06, 1.15, FH[1] - .17], dist: 2.2, elev: .2, az: -1.25, zoom: 'in' } },
  //   ... grain (wheat) or chopped green fodder (cow)
  { t: T.grain6 - .15, add: [stk('wh6', 'wheat', [GH[0], .55, GH[1] + .1], .13, { delay: .2 }), stk('cow6', 'cow', [SH[0], .62, SH[1] + .1], .14, { delay: T.sil6 - T.grain6 + .2 })],
    camera: { target: [(GH[0] + SH[0]) / 2, .25, 6.92], dist: 2.0, elev: .4, az: .15, zoom: 'in' } },
  // 7 most plants carry two ears: the block ...
  { t: T.l6, remove: ['wh6', 'cow6'], camera: { target: [3.2, 1.2, 4.6], dist: 4.6, elev: .15, az: -.25, zoom: 'out' } },
  //   ... close on one plant with two red ears (rings, check)
  { t: T.two7 - .55, add: [stk('r7a', 'circle_ring', a(CH2a, [0, 0, .06]), .17, { delay: .45 }), stk('r7b', 'circle_ring', a(CH2b, [0, 0, .06]), .17, { delay: .6 }), stk('ok7', 'check', [CH2a[0] + .2, CH2a[1] + .18, CH2a[2] + .08], .09, { delay: T.prod7 - T.two7 + .5 })],
    camera: { target: [(CH2a[0] + CH2b[0]) / 2, (CH2a[1] + CH2b[1]) / 2, 5.3], dist: 1.35, elev: .1, az: .2, zoom: 'in' } },
  //   ... more yield (up arrow) from the same plant
  { t: T.more7 - .1, remove: ['r7a', 'r7b'], add: [stk('up7', 'arrow_up', [CH2a[0] + .22, CH2a[1] + .05, CH2a[2] + .1], .1, { delay: .1, pulse: true })], camera: { target: [3.5, 1.15, 5.3], dist: 2.2, elev: .12, az: -.1, zoom: 'out' } },
  // 8 wind: the red plant sways but stands like a column (up arrow) ...
  { t: T.l7, remove: ['ok7', 'up7'], add: [stk('up8', 'arrow_up', [R8.x - .05, 2.6, R8.z + .2], .16, { delay: T.col8 - T.l7 })], camera: { target: [4.75, 1.2, 5.3], dist: 3.6, elev: .08, az: .3, zoom: 'out' } },
  //   ... the ordinary plant next to it lodges over (cross on it, check on the red one)
  { t: T.lodg8 - .65, remove: ['up8'], add: [stk('x8', 'cross', [5.75, 1.45, 5.65], .14, { delay: 1.0, pulse: true }), stk('ok8', 'check', [R8.x - .05, 2.55, R8.z + .2], .14, { delay: 1.2 })],
    camera: { target: [5.5, .95, 5.45], dist: 4.2, elev: .12, az: .1, zoom: 'out' } },
  //   ... blight lesions grow on it and it wilts; a microbe at the red plant is blocked (forbidden); thumbs-up
  { t: T.dis8 - .3, remove: ['x8', 'ok8'], add: [stk('mic8', 'microbe', [R8.x - .1, 1.35, R8.z + .4], .1, { delay: .3 }), stk('no8', 'forbidden', [R8.x - .1, 1.35, R8.z + .43], .15, { delay: T.blight8 - T.dis8 + .3, pulse: true }),
      stk('tu8', 'thumbs_up', [R8.x - .35, 1.8, R8.z + .35], .13, { delay: T.wilt8 - T.dis8 + .3 })],
    camera: { target: [5.2, .95, 5.45], dist: 2.0, elev: .15, az: .45, zoom: 'in' } },
  // 9 the farmer relaxed by his seed sack, holding his red ear (seedling, laughing face) ...
  { t: T.l8, remove: ['mic8', 'no8', 'tu8'], add: [stk('herb9', 'herb', [SACK[0], .92, SACK[1] + .05], .11, { delay: T.sow9 - T.l8 }), stk('laugh9', 'face_laugh', [FE[0] + .25, 2.05, FE[1] + .1], .14, { delay: T.rest9 - T.l8 })],
    camera: { target: [-2.35, 1.0, 6.85], dist: 2.8, elev: .15, az: .9, zoom: 'in' } },
  //   ... slow pull-out over the healthy field (thumbs-up, sparkles)
  { t: T.back9 - .1, remove: ['herb9', 'laugh9'], add: [stk('tu9', 'thumbs_up', [.6, 2.9, 5.4], .45, { delay: T.ok9 - T.back9 }), stk('spk9', 'sparkles', [3.2, 2.7, 5.0], .35, { delay: T.ok9 - T.back9 + .6 })],
    camera: { target: [.5, 1.1, 4.5], dist: 9.0, elev: .32, az: -.35, zoom: 'out' } },
  // 10 CTA: he turns to us and waves; thumbs-up; slow arcing pull-out
  { t: T.l9, remove: ['tu9', 'spk9'], add: [stk('tu10', 'thumbs_up', [FE[0] + .5, 1.7, FE[1] + .2], .2, { delay: T.like10 - T.l9 })],
    camera: { target: [FE[0], 1.15, FE[1]], dist: 3.2, elev: .1, az: .2, spin: .4, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'ليه الكوز الأحمر في غيط الدرة بيبهر الناس',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 22, d: 16, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 8, soilTint: [1.0, .96, .88], horizon: 'nile', cover: 'low', coverTint: 'dry',
    haze: .35, sunElev: 50, sunAz: 25, turbidity: 2.2, water: '#7f9a8f', waves: 0, foam: false, birds: 2, birdModel: 'Stork', motes: .3, clouds: 10,
    sfxBed: 'wind', sfxBeds: [{ cat: 'forest', idx: 5, gain: .02 }] },
  style: { camEase: .6, captionY: .78, exposure: .9, foreground: false, handheld: 1 },
  // private frames (renderer/clearance.js): the field is one object (all plants); people walking in its furrows / on its edge, the ears on
  // its plants, the magnified kernel beside an ear are held by it. Carried ears are held by the farmer; the hung ear by the pegs and wall.
  checks: { clearance: { margin: .03, samples: 5, skip: ['sun', 'breeze', ...world.map(o => o.id)],
    pairs: [{ a: 'farmer', b: 'field', kind: 'held' }, { a: 'p1', b: 'field', kind: 'held' }, { a: 'p2', b: 'field', kind: 'held' }, { a: 'cobH', b: 'field', kind: 'held' }, { a: 'kern', b: 'field', kind: 'held' },
      { a: 'cobH', b: 'farmer', kind: 'held' }, { a: 'cobOld', b: 'farmer', kind: 'held' }, { a: 'cobOld', b: 'hang', kind: 'held' }, { a: 'cobOld', b: 'house', kind: 'held' }, { a: 'hang', b: 'house', kind: 'held' },
      { a: 'farmer', b: 'hang', kind: 'held' }, { a: 'farmer', b: 'house', kind: 'held' }, { a: 'seeds', b: 'sack', kind: 'held' }] } },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
