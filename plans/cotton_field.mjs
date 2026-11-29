// "لو اشتريت بذور قطن... ليه القطن بيتقرض ورقه بسرعة في أول الصيف؟" (voice-over 2026-11-29, 9 lines, 46.44 s, user recording).
// Real-sky island of Delta farmland: a cotton field on soil ridges (rows along x, 0.7 m apart, plants ~0.4 m apart, 0.9-1.15 m tall),
// built by the new renderer pack "Cotton" (renderer/scene.js, opt-in): ct_field (conical bushes, reddish lower stems, palmate 3-5 lobed
// leaves 11-14 cm wide on petioles in a 3/8 spiral, zig-zag fruiting branches, green bolls / cream flowers early in the season, open bolls
// with brown carpels and white lint locks at harvest; per-plant or field keys for leaf loss, chewing, droop, regrowth, boll size and
// opening), ct_leaf (hero leaf: chew damage stages, flip to show the underside, lift by the farmer's palm, a cotton leafworm on it) and
// ct_sprayer (16 L knapsack sprayer on the farmer's back, lance, mist). No words on screen; every line shows its object or action:
//  1 hook: close on open white bolls with the seed sack beside the rows, moving in (point down on the sack); pull out over the white
//    field (sparkles); drip lines water the rows (water drop); a leafworm chewing on a leaf (ring); the hook plant's bolls shrink (hourglass,
//    arrow down)
//  2 early summer (bolls turn green, cream flowers): top view of a leaf whose ragged holes grow (question)
//  3 a breeze turns the leaf up: the leafworm eating on the soft underside (ring); the leaf drops back and hides it (eyes)
//  4 a plant loses its leaves and droops, a tuft of new leaves pushes out at the top (hourglass), its green bolls stay small (arrow down)
//  5 wrong: the farmer waits, hands on hips, while the whole field gets chewed and thins (hourglass, cross); he sprays at noon under a
//    harsh sun and the mist drifts up and away in the heat (cross)
//  6 right: he walks the row while the sun crosses twice (cycle arrows), lifts a leaf, turns it over and looks under it (magnifier),
//    picks off the small leafworm (check)
//  7 drip lines water the rows evenly, the drooping plants stand up (water drop, thumbs-up); the calm field (check)
//  8 harvest: the bolls open white across the field in a wave (sparkles); close on full bolls (sparkles)
//  9 CTA: the farmer turns to us and waves; thumbs-up; slow arcing pull-out
// Step up vs the last preview (basil_tomato, n 33, dead beats 2, 6, 7, 8, 10, 12):
//  motion   - (1) every beat has a new action (bolls shrink, holes grow, a leaf flips up and back, leaves drop and regrow, the field thins
//             in a wave, mist rises and drifts, a leaf is lifted and turned, a worm is picked off, plants stand up after water, bolls open in a
//             wave); (2) contact by construction: the lifted leaf tip rides the R palm (petiole flexes up to 5 cm), the picked worm rides the palm,
//             the lance rides the palm and the tank rides the chest/neck bones; (3) a peristaltic crawl wave and a chewing head on the worm
//  graphics - (1) palmate cotton leaves with 5 main veins, a paler underside with raised veins, damage stages with dry brown hole rims and
//             pale skeletonised windows; (2) open bolls: 4 brown carpels + 4 fibrous lint locks; pointed green bolls; cream flowers;
//             (3) segmented leafworm with a pale yellow side stripe, dark dorsal marks, clear-coat skin, legs and eyes
//  realism  - (1) real sizes: plants 0.9-1.15 m, leaves 11-14 cm, bolls 3.4 cm, open bolls ~5 cm, worm 3 cm grown / 1.6 cm young, rows
//             0.7 m on ridges, knapsack 16 L; (2) real behaviour: leafworms feed under the leaf, damaged plants push new leaves and set
//             small bolls, noon spray drifts up in the heat; (3) early-summer field with flowers and green bolls, harvest with open bolls
//  sound    - field wind bed (.03) and a light bird bed (.02), under the voice
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => (i === 0 && k === 0 ? 0 : S[Math.min(i, S.length - 1)].words[Math.min(k, S[Math.min(i, S.length - 1)].words.length - 1)].start);
const PI = Math.PI;
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, o = {}) => ({ id, type, pos, params, anim: 'none', dust: false, delay: o.delay || 0, ...(o.rotY != null ? { rotY: o.rotY } : {}) });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const a = (v, d) => v.map((x, i) => x + d[i]);

// ---------- key times (word starts); T.lN = start of spoken line N+1 ----------
const T = { l1: W(1), l2: W(2), l3: W(3), l4: W(4), l5: W(5), l6: W(6), l7: W(7), l8: W(8),
  seed1: W(0, 2), field1: W(0, 6), qtn1: W(0, 8), ri1: W(0, 14), worm1: W(0, 16), dud1: W(0, 17), late1: W(0, 19), less1: W(0, 21),
  chew2: W(1, 2), summer2: W(1, 6), come3: W(2, 1), eat3: W(2, 5), see3: W(2, 10),
  chew4: W(3, 3), plant4: W(3, 4), push4: W(3, 5), comp4: W(3, 8), prod4: W(3, 9), less4: W(3, 10),
  wait5: W(4, 2), field5: W(4, 5), chewd5: W(4, 8), spray5: W(4, 10), heat5: W(4, 13), end5: W(4, 14),
  follow6: W(5, 2), days6: W(5, 5), see6: W(5, 6), under6: W(5, 9), deal6: W(5, 10), early6: W(5, 13),
  strong7: W(6, 4), resist7: W(6, 5), field7: W(6, 7), crop8: W(7, 7), good8: W(7, 9), like9: W(8, 5) };

// ---------- layout (metres). Island front face at z = 8 (camera side +z); cotton rows along x on soil ridges ----------
const ZF = 5.6, RH = .09, ROWS = Array.from({ length: 13 }, (_, i) => +(ZF - i * .7).toFixed(2));
const leafAt = (pos, yaw, el, size = .13, pet = .07, pel = .8) => { const s = size / .81, E = [pos[0] + Math.sin(yaw) * Math.cos(pel) * pet, pos[1] + Math.sin(pel) * pet, pos[2] + Math.cos(yaw) * Math.cos(pel) * pet];
  const Dd = [Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)], at = k => E.map((v, i) => v + Dd[i] * k * s); return { E, mid: at(.27), tip: at(.59) }; };
// hero plants in the front row: HB hook (open bolls, leafC with a grown worm on top), HL (leafA, lines 2-3), HI (leafB, line 6), L4 (line 4) + N4
const HB = { x: -1.2, z: ZF, h: 1.08, seed: 11, lod: 'hi', straight: true, sway: .4 }, HL = { x: 0, z: ZF, h: .98, seed: 23, lod: 'hi', straight: true, sway: .3 };
const HI = { x: 1.2, z: ZF, h: 1.1, seed: 37, lod: 'hi', straight: true, sway: .3 }, L4 = { x: 2.4, z: ZF, h: 1.02, seed: 41, lod: 'hi' }, N4 = { x: 2.0, z: ZF, h: 1.06, seed: 53, lod: 'hi' };
const bollK = [[0, 1], [T.l1 + .03, 1], [T.l1 + .33, 0], [T.crop8 - 1.6, 0], [T.crop8 + .9, 1]];
HB.bollK = bollK; HB.bollS = [[0, 1], [T.less1 - .2, 1], [T.less1 + .6, .5], [T.l1 - .05, .5], [T.l1 + .05, 1]];
const droopF = [[0, 0], [T.l6 - .6, 0], [T.l6 - .1, .55], [T.strong7 - .7, .55], [T.strong7 + .4, 0]];
L4.leafK = [[0, 1], [T.chew4 - .2, 1], [T.chew4 + .6, .28], [T.l5 - .05, .28], [T.l5 + .1, 1]];
L4.chewK = [[0, 0], [T.chew4 - .6, 0], [T.chew4, 1], [T.l5 - .05, 1], [T.l5 + .1, 0]];
L4.droopK = [[0, 0], [T.plant4 - .1, 0], [T.push4 + .4, .75], [T.l5 - .05, .75], [T.l5 + .1, 0], ...droopF.slice(1)];
L4.sproutK = [[0, 0], [T.push4 + .1, 0], [T.comp4 + .3, 1], [T.l5 - .05, 1], [T.l5 + .1, 0]];
L4.bollS = [[0, 1], [T.prod4 - .3, 1], [T.less4 + .2, .45], [T.l5 - .05, .45], [T.l5 + .1, 1]];
N4.bollS = [[0, 1], [T.prod4 - .3, 1], [T.less4 + .2, 1.15], [T.l5 - .05, 1.15], [T.l5 + .1, 1]];
const front = [HB, HL, HI, L4, N4]; for (const x of [-1.6, -.8, -.4, .4, .8, 1.6, 2.8]) front.push({ x, z: ZF, h: .95 + ((x * 7.3) % .15 + .15) % .15, seed: 200 + Math.round(x * 10), lod: 'lo' });
const field = obj('field', 'ct_field', [0, 0, 0], {
  plants: front, rows: { x0: -5.2, x1: 5.2, dx: .4, zs: ROWS, h: 1.0, jit: .06, skip: [[-1.75, 3.0, ZF - .2, ZF + .2]] },
  ridges: ROWS.map(z => [z, -5.4, 5.4]), ridgeH: RH, wind: [1, .25], lag: .09,
  bollK, flowerK: [[0, 0], [T.l1 + .15, 0], [T.l1 + .55, 1], [T.crop8 - 1.9, 1], [T.crop8 - 1.3, 0]],
  chewK: [[0, 0], [T.wait5 - .1, 0], [T.chewd5 - .1, 1], [T.l5 - .1, 1], [T.l5 + .1, 0]],
  leafK: [[0, 1], [T.wait5 + .2, 1], [T.chewd5 + .2, .62], [T.l5 - .1, .62], [T.l5 + .1, 1]], droopK: droopF });

// ---------- hero leaves ----------
const yawC = .4, LC = [HB.x + .003, RH + .7, ZF + .007], gC = leafAt(LC, yawC, .15);
const leafC = obj('leafC', 'ct_leaf', LC, { size: .13, yaw: yawC, el: .15, seed: 3, chewK: [[0, .3]], hideK: [[0, 0], [T.l1, 0], [T.l1 + .01, 1]],
  cat: { x: .1, z: .22, yaw: -.6, len: .03, side: 'top', crawlK: [[0, .6], [T.worm1 + .3, .6], [T.worm1 + .6, 0]], chewK: [[0, 0], [T.worm1 + .4, 0], [T.worm1 + .8, 1]],
    posK: [[0, .06, .1], [T.worm1 + .5, .12, .25]] } });
const LA = [HL.x + .003, RH + .74, ZF + .008], gA = leafAt(LA, 0, .12), gAf = leafAt(LA, 0, 1.28);
const flipA = [[0, 0], [T.l2 + .1, 0], [T.come3 + .1, 1], [T.see3 - .15, 1], [T.see3 + .45, 0]];
const leafA = obj('leafA', 'ct_leaf', LA, { size: .13, yaw: 0, el: .12, seed: 5, flipK: flipA, chewK: [[0, 0], [T.chew2 - .1, 0], [T.summer2, .55], [T.l2, .55], [T.see3, .95]],
  cat: { x: .12, z: .3, yaw: 2.4, len: .03, side: 'under', crawlK: [[0, 0], [T.l2, 0], [T.come3, .8], [T.eat3 - .2, .8], [T.eat3 + .1, .15]], chewK: [[0, 0], [T.eat3 - .1, 0], [T.eat3 + .2, 1]],
    posK: [[0, .02, .12], [T.come3 - .3, .02, .12], [T.eat3, .12, .3]] } });
const FI = [HI.x - .11, 6.137], LB = [HI.x, RH + .82, ZF + .008], gB = leafAt(LB, 0, .1);
const tLift0 = T.see6 + .45, tLift1 = T.deal6 - .1, tPick0 = T.deal6 + .05, tPick1 = T.early6 + .1;
const leafB = obj('leafB', 'ct_leaf', LB, { size: .13, yaw: 0, el: .1, seed: 7, chewK: [[0, .3]], lift: { by: 'farmer', hand: 'R', t0: tLift0, t1: tLift1 },
  cat: { x: .06, z: .26, yaw: .8, len: .016, side: 'under', crawlK: [[0, .5]], chewK: [[0, .6]], pick: { by: 'farmer', hand: 'R', t0: tPick0, t1: tPick1 } } });

// ---------- the farmer (lines 5-9) ----------
const FW = [-1.2, 6.35], FE = [-2.9, 6.85], FX = [3.6, 6.3];
const ftr = [[0, FW[0], 0, FW[1], 2.6, 'handsHips'], [T.spray5 - .8, FW[0], 0, FW[1], 2.6, 'handsHips'], [T.spray5 - .45, FW[0], 0, FW[1], PI, 'ctSpray'],
  [T.l5 - .05, FW[0], 0, FW[1], PI, 'ctSpray'], [T.l5 + .15, FW[0], 0, FW[1], PI / 2, 'stand'], [T.see6 + .2, FI[0], 0, FI[1], null, 'stand', 'walk'],
  [tLift0 - .1, FI[0], 0, FI[1], PI, 'pickReach'], [tPick0 + .1, FI[0], 0, FI[1], PI, 'pickReach'], [tPick0 + .45, FI[0], 0, FI[1], PI, 'pickPull'], [T.l6 - .15, FI[0], 0, FI[1], PI, 'pickPull'],
  [T.l6 + .15, FI[0], 0, FI[1], PI / 2, 'stand'], [T.l6 + 2.0, FX[0], 0, FX[1], null, 'stand', 'walk'], [T.l6 + 2.1, FE[0], 0, FE[1], 2.6, 'rcLook'],
  [T.l8 + .05, FE[0], 0, FE[1], 2.6, 'rcLook'], [T.l8 + .45, FE[0], 0, FE[1], .25, 'stand'], [T.l8 + .8, FE[0], 0, FE[1], .25, 'ctaWave'], [D + 1, FE[0], 0, FE[1], .25, 'ctaWave']];
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 6, backpack: true, track: ftr,
  hideK: [[0, 1], [T.l4 - .3, 1], [T.l4 - .28, 0], [T.l6 + 2.03, 0], [T.l6 + 2.04, 1], [T.l6 + 2.11, 1], [T.l6 + 2.12, 0]] } };
const sprayer = obj('sprayer', 'ct_sprayer', [0, 0, 0], { by: 'farmer', hand: 'R', showK: [[0, 0], [T.l4 - .3, 0], [T.l4 - .28, 1], [T.l6 + .75, 1], [T.l6 + .76, 0]],
  holsterK: [[0, 0], [T.l5 - .05, 0], [T.l5 + .3, 1]], sprayK: [[0, 0], [T.spray5 - .05, 0], [T.spray5 + .25, 1], [T.l5 - .25, 1], [T.l5 - .05, 0]] });

// ---------- props ----------
const SACK = [-2.0, 6.95];
const sack = obj('sack', 'br_sack', [SACK[0], 0, SACK[1]], { w: .44, d: .26, h: .62 }, { rotY: .35 });
const seeds = obj('seeds', 'br_heap', [SACK[0] + .38, 0, SACK[1] + .12], { kind: 'cottonseed', r: .11, h: .045, n: 420, seed: 81 });
const DZ = [ZF, ZF - .7, ZF - 1.4], flowK = [[0, 0], [T.ri1 - .2, 0], [T.ri1 + .1, 1], [T.worm1 + .2, 1], [T.worm1 + .5, 0], [T.l6 - .2, 0], [T.l6 + .15, 1], [D, 1]];
const wetK = [[0, 0], [T.ri1, 0], [T.worm1 + .3, .5], [T.l6 + .1, .5], [T.strong7 + .8, 1]];
const drips = DZ.map((z, i) => obj('drip' + i, 'drip_line', [0, .075, 0], { pts: [[-2.0, z + .07], [3.4, z + .07]], every: .4, flowK, wetK }));
// noon sun over the spray (line 5); the sun crossing twice over the walk (line 6)
const sun5 = obj('sun5', 'sun_glow', [-4.0, 2.6, 4.9], { size: 1.3, showK: [[0, 0], [T.spray5 - .2, 0], [T.spray5 + .2, 1], [T.l5 - .1, 1], [T.l5 + .1, 0]] });
const C6 = [-3.5, 2.2, 3.7], R6 = [.65, 0, -.76], arc = (t0, t1) => [[t0, ...a(C6, [-1.5 * R6[0], -.6, -1.5 * R6[2]])], [(t0 + t1) / 2, ...a(C6, [0, .5, 0])], [t1, ...a(C6, [1.5 * R6[0], -.6, 1.5 * R6[2]])]];
const t6a = T.follow6 - .1, t6b = T.days6 + .55;
const sun6 = obj('sun6', 'sun_glow', [0, 0, 0], { size: .9, showK: [[0, 0], [t6a - .1, 0], [t6a + .05, 1], [t6b + 1.25, 1], [t6b + 1.4, 0]], posK: [...arc(t6a, t6a + 1.2), ...arc(t6b, t6b + 1.25).map((q, i) => i ? q : [q[0] + .01, ...q.slice(1)])] });

// ---------- farm world ----------
const world = [];
[[-9.6, -6.6, 8.5, 1], [8.6, -6.9, 9, 3]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[6.9, 7.2, .7, 'ph/shrub_01'], [-6.2, 7.4, .6, 'ph/shrub_02'], [7.4, 4.0, .35, 'ph/rock_07']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));

// ---------- beats ----------
const beats = [
  // 1 hook: close on open white bolls with the seed sack beside the rows, moving in (point down on the sack) ...
  { t: 0, add: [field, leafC, leafA, leafB, farmer, sprayer, sack, seeds, ...drips, sun5, sun6, ...world, stk('pd1', 'point_down', [SACK[0], .9, SACK[1]], .1, { delay: T.seed1 })],
    camera: { target: [-1.4, .66, 5.95], dist: 2.3, elev: .12, az: -.18, zoom: 'in' } },
  //   ... a whole cotton field (sparkles)
  { t: T.field1 - .2, remove: ['pd1'], add: [stk('spk1', 'sparkles', [0, 1.7, 3.2], .45, { delay: .4 })], camera: { target: [0, .5, 2.8], dist: 8.5, elev: .4, az: .1, zoom: 'out' } },
  //   ... regular irrigation: drip lines water the rows (water drop)
  { t: T.ri1 - .2, remove: ['spk1'], add: [stk('wd1', 'water_drop', [-.35, .5, ZF + .1], .09, { delay: .3 })], camera: { target: [-.6, .3, 5.0], dist: 2.4, elev: .35, az: -.6, zoom: 'in' } },
  //   ... worm control: a leafworm chewing a leaf (ring)
  { t: T.worm1 - .2, remove: ['wd1'], add: [stk('ring1', 'circle_ring', a(gC.mid, [.01, .02, .02]), .07, { delay: T.dud1 - T.worm1 + .3 })], camera: { target: gC.mid, dist: .55, elev: .65, az: .35, zoom: 'in' } },
  //   ... if control is late (hourglass) the crop drops: the bolls shrink (arrow down)
  { t: T.late1 - .3, remove: ['ring1'], add: [stk('hg1', 'hourglass', [HB.x + .45, 1.2, ZF + .15], .14, { delay: .4 }), stk('ad1', 'arrow_down', [HB.x - .38, .9, ZF + .15], .12, { delay: T.less1 - T.late1 + .5, pulse: true })],
    camera: { target: [HB.x, .62, ZF], dist: 2.3, elev: .12, az: .1, zoom: 'out' } },
  // 2 early summer (green bolls, flowers): top view of a leaf, ragged holes grow (question)
  { t: T.l1, remove: ['hg1', 'ad1'], add: [stk('q2', 'question', a(gA.mid, [.08, .09, 0]), .06, { delay: .2 })], camera: { target: gA.mid, dist: .55, elev: .8, az: .12, zoom: 'in' } },
  // 3 a breeze turns the leaf up: the leafworm eating on the underside (ring) ...
  { t: T.l2, remove: ['q2'], add: [stk('ring3', 'circle_ring', a(gAf.mid, [.02, .0, .025]), .07, { delay: T.come3 - T.l2 + .5 })], camera: { target: a(gAf.mid, [0, -.01, 0]), dist: .5, elev: .06, az: .12, zoom: 'in' } },
  //   ... the leaf drops back and hides it (eyes)
  { t: T.see3 - .3, remove: ['ring3'], add: [stk('eyes3', 'eyes', a(gA.mid, [.0, .1, .05]), .07, { delay: .3 })], camera: { target: a(gA.mid, [0, .01, 0]), dist: .7, elev: .3, az: .1, zoom: 'out' } },
  // 4 a plant loses its leaves and droops ...
  { t: T.l3, remove: ['eyes3'], camera: { target: [2.2, .6, ZF], dist: 2.2, elev: .12, az: .15, zoom: 'out' } },
  //   ... a tuft of new leaves at the top: energy to make up (hourglass)
  { t: T.push4 - .2, add: [stk('hg4', 'hourglass', [L4.x + .3, 1.3, ZF + .1], .12, { delay: .3 })], camera: { target: [L4.x, .9, ZF], dist: 1.3, elev: .2, az: .2, zoom: 'in' } },
  //   ... its green bolls stay small beside the healthy plant (arrow down)
  { t: T.prod4 - .3, remove: ['hg4'], add: [stk('ad4', 'arrow_down', [L4.x + .25, .85, ZF + .15], .1, { delay: T.less4 - T.prod4 + .4, pulse: true })], camera: { target: [2.2, .55, ZF + .05], dist: 1.6, elev: .1, az: -.1, zoom: 'out' } },
  // 5 wrong: he waits, hands on hips, while the whole field is chewed (hourglass, cross) ...
  { t: T.l4, remove: ['ad4'], add: [stk('hg5', 'hourglass', [FW[0] - .1, 2.1, FW[1]], .16, { delay: T.wait5 - T.l4 }), stk('x5', 'cross', [-.2, 1.5, 5.0], .2, { delay: T.chewd5 - T.l4 + .1, pulse: true })],
    camera: { target: [-.6, .8, 5.5], dist: 5.0, elev: .25, az: .55, zoom: 'out' } },
  //   ... he sprays at noon under a harsh sun; the mist drifts up and away (cross)
  { t: T.spray5 - .5, remove: ['hg5', 'x5'], add: [stk('x5b', 'cross', [FW[0] + .1, 1.55, 5.7], .14, { delay: T.end5 - T.spray5 + .5, pulse: true })], camera: { target: [FW[0] + .1, 1.0, 5.85], dist: 4.0, elev: .14, az: .95, zoom: 'in' } },
  // 6 right: he walks the row while the sun crosses twice (cycle arrows) ...
  { t: T.l5, remove: ['x5b'], add: [stk('cyc6', 'arrows_cycle', [0, 2.05, 6.2], .2, { delay: T.days6 - T.l5 - .2 })], camera: { target: [-.6, 1.0, 6.2], dist: 4.2, elev: .15, az: .85, zoom: 'out' } },
  //   ... lifts a leaf, turns it over, looks under it (magnifier), picks off the small worm (check)
  { t: T.see6 - .1, remove: ['cyc6'], add: [stk('mag6', 'magnifier', a(gB.tip, [.12, .16, 0]), .07, { delay: T.under6 - T.see6 + .2 }), stk('ok6', 'check', a(gB.tip, [.17, .22, .05]), .08, { delay: T.early6 - T.see6 + .1 })],
    camera: { target: a(gB.tip, [0, .05, -.02]), dist: 1.7, elev: .45, az: 1.45, zoom: 'in' } },
  // 7 drip lines water the rows evenly (water drop) ...
  { t: T.l6, remove: ['mag6', 'ok6'], add: [stk('wd7', 'water_drop', [-.35, .5, ZF + .1], .09, { delay: .3 })], camera: { target: [-.6, .3, 5.0], dist: 2.4, elev: .35, az: -.6, zoom: 'in' } },
  //   ... the drooping plants stand up strong (thumbs-up)
  { t: T.strong7 - .6, remove: ['wd7'], add: [stk('tu7', 'thumbs_up', [.25, 1.35, 5.5], .14, { delay: T.resist7 - T.strong7 + .5 })], camera: { target: [-.4, .6, 5.3], dist: 3.0, elev: .18, az: -.3, zoom: 'out' } },
  //   ... the calm field (check)
  { t: T.field7 - .1, remove: ['tu7'], add: [stk('ok7', 'check', [0, 1.7, 3.5], .3, { delay: .5 })], camera: { target: [0, .5, 3.0], dist: 8.0, elev: .35, az: -.15, zoom: 'out' } },
  // 8 harvest: bolls open white across the field in a wave (sparkles) ...
  { t: T.l7, remove: ['ok7'], add: [stk('spk8', 'sparkles', [.5, 1.6, 3.0], .45, { delay: T.crop8 - T.l7 + .6 })], camera: { target: [.5, .4, 2.6], dist: 9.0, elev: .5, az: .25, zoom: 'out' } },
  //   ... close on full bolls (sparkles)
  { t: T.good8 - .2, remove: ['spk8'], add: [stk('spk8b', 'sparkles', [HB.x + .25, 1.05, ZF + .2], .12, { delay: .3 })], camera: { target: [HB.x, .65, ZF + .02], dist: 1.25, elev: .1, az: .3, zoom: 'in' } },
  // 9 CTA: he turns to us and waves; thumbs-up; slow arcing pull-out
  { t: T.l8, remove: ['spk8b'], add: [stk('tu9', 'thumbs_up', [FE[0] + .45, 1.75, FE[1] + .2], .2, { delay: T.like9 - T.l8 })], camera: { target: [FE[0], 1.1, FE[1]], dist: 3.0, elev: .1, az: .25, spin: .4, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'ليه القطن بيتقرض ورقه بسرعة في أول الصيف',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 22, d: 16, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 8, soilTint: [1.0, .96, .88], horizon: 'nile', cover: 'low',
    haze: .35, sunElev: 50, sunAz: 25, turbidity: 2.2, water: '#7f9a8f', waves: 0, foam: false, birds: 2, birdModel: 'Stork', motes: .3, clouds: 10,
    sfxBed: 'wind', sfxBeds: [{ cat: 'forest', idx: 5, gain: .02 }] },
  style: { camEase: .6, captionY: .78, exposure: .9, foreground: false, handheld: 1 },
  // private frames (renderer/clearance.js): the field is one object (all plants). The farmer works in its furrows and edge, the hero leaves
  // grow on its plants, the drip lines lie on its ridges; the sprayer rides the farmer; the lifted leaf is held by his palm.
  checks: { clearance: { margin: .03, samples: 5, skip: ['sun5', 'sun6', ...world.map(o => o.id)],
    pairs: [{ a: 'farmer', b: 'field', kind: 'held' }, { a: 'leafA', b: 'field', kind: 'held' }, { a: 'leafB', b: 'field', kind: 'held' }, { a: 'leafC', b: 'field', kind: 'held' },
      ...drips.map(o => ({ a: o.id, b: 'field', kind: 'held' })), { a: 'sprayer', b: 'farmer', kind: 'held' }, { a: 'sprayer', b: 'field', kind: 'held' }, { a: 'leafB', b: 'farmer', kind: 'held' },
      { a: 'seeds', b: 'sack', kind: 'held' }] } },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
