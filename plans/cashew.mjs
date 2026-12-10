// "إنت عمرك شفت شجرة الكاجو؟" (voice-over 2026-12-10, 16 lines, 53.3 s). Copied from plans/cow_eyes.mjs.
// Energetic "weird fact" short: livelier camera (push-ins, macro close-ups, reveals; camEase .5, still continuous).
// No CC0 cashew model exists (web search 2026-12-10: paid CGTrader/RenderHub only), so the cashew tree, apple, nut, kernel and the
// x-ray / cutaway views are procedural assets in renderer/scene.js (cashew_tree, cashew_fruit, kernel_pile, roast_pan, cashew_cracker...).
// Spots (far apart, the camera glides between them; env.shadowFollow keeps shadows sharp at each):
//   orchard: hero cashew tree at the origin + 6 trees behind; hero fruit on a twig at the crown's lower edge (H)
//   bench: long table at z = 6 with macro props spaced 0.6 m along x; market stall (-8, 9); roast fire (-7, -4); cracker table (8, 3)
//   Brazil beach at x = 60; West-Africa plantation rows at z = -40.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const PI = Math.PI;
const L = i => i === 0 ? 0 : S[Math.min(i, S.length - 1)].start;
const E = i => i + 1 < S.length ? S[i + 1].start : D;
const F = (i, f) => L(i) + (E(i) - L(i)) * f;
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, o.y || 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .18, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const cam = (target, dist, elev, az, o = {}) => ({ target, dist, elev, az, ...o });
const at = (t, x, z, yaw, pose, gait) => gait ? [t, x, 0, z, yaw, pose, gait] : [t, x, 0, z, yaw, pose];

// ---------- orchard ----------
const world = [obj('tree0', 'cashew_tree', [0, 0, 0], { h: 7, w: 4.2, seed: 3 })];
[[-9, -9], [0, -11], [9, -9], [-10, 4], [11, 3], [-5, -19], [6, -20]].forEach(([x, z], i) => world.push(obj('tr' + i, 'cashew_tree', [x, 0, z], { h: 6 + (i % 3) * .7, w: 3.6 + (i % 2) * .5, seed: 11 + i, dense: .6, fruits: 24 }, i)));
const tufts = []; for (let i = 0; i < 26; i++) { const a = i * 2.39, d = 5 + (i % 9) * .9; tufts.push(glb('tuft' + i, i % 3 ? 'nature_pack/Grass' : 'ph/grass_medium_01', Math.cos(a) * d, Math.sin(a) * d, .4, { rotY: i, params: { sway: .03, ph: i } })); }
const HF = [2.45, 2.25, 2.35]; // hero fruit (hangs at the crown's lower edge, facing the camera side)
const heroFruit = obj('hf', 'cashew_fruit', HF, { L: .09, variant: 'red', twig: true, nutXrayK: [[0, 0]] }, .6);

// ---------- bench (macro props at table height 0.93) ----------
const TY = .93, BZ = 6, bx = i => -2.4 + i * .65;
const bench = obj('bench', 'work_table', [0, 0, BZ], { w: 6, d: .8 });
const fr3 = obj('fr3', 'cashew_fruit', [bx(0), TY + .045, BZ], { L: .09, variant: 'red', spin: .9, still: true, lie: false }); // turning apple
const pep = obj('pep', 'bell_pepper', [bx(0) + .14, TY, BZ], { h: .095, spin: -.5 });
const board4 = glb('board4', 'ph/wooden_cutting_board', bx(1), BZ, .03, { y: TY - .01, params: { width: .4 } });
const fr4 = obj('fr4', 'cashew_fruit', [bx(1), TY + .06, BZ], { L: .09, variant: 'orange', still: true, lie: true });
const board6 = glb('board6', 'ph/wooden_cutting_board', bx(3), BZ, .03, { y: TY - .01, rotY: .4, params: { width: .4 } });
const fr6 = obj('fr6', 'cashew_fruit', [bx(3), TY + .045, BZ], { L: .09, variant: 'red', still: true, lie: true });
const trio = [-.075, 0, .075].map((dx, i) => obj('tri' + i, 'cashew_fruit', [bx(4) + dx, TY + .3, BZ], { L: .085, variant: ['yellow', 'red', 'orange'][i], twig: true, seed: 20 + i }));
const nut9 = obj('nut9', 'cashew_fruit', [bx(5), TY + .03, BZ], { noApple: true, L: .2, still: true, rotY0: 0 }); // nut 7 cm-scaled hero section (L .2 -> nut 7.2 cm? kept 3 cm below)
const skin = obj('skin', 'skin_patch', [bx(6), TY + .04, BZ], {});
const ivy = obj('ivy', 'poison_leaf', [bx(7), TY, BZ], {});
const twig10 = obj('tw10', 'cashew_fruit', [bx(7) - .16, TY + .3, BZ], { L: .085, variant: 'yellow', twig: true });
const bowl = obj('bowl', 'kernel_pile', [bx(8), TY, BZ], { bowl: true, n: 140, r: .1 });
const heap = obj('heap', 'kernel_pile', [bx(8) + .3, TY, BZ - .05], { n: 160, r: .13, seed: 9 });

// ---------- market stall without cashew apples ----------
const MK = [-8, 9];
const stall = [glb('stall', 'medieval_village_pack/MarketStand_1', ...MK, 2.6, { rotY: 0 }),
  ...[['ph/food_apple_01', -.7], ['ph/bananas', -.2], ['ph/lemon', .3], ['ph/yellow_onion', .8]].map(([m, dx], i) => glb('mk' + i, 'ph/wicker_basket_01', MK[0] + dx, MK[1] + .35, .22, { y: .95 })),
  ...[['ph/food_apple_01', -.7, .08], ['ph/bananas', -.2, .2], ['ph/lemon', .3, .07], ['ph/yellow_onion', .8, .08]].flatMap(([m, dx, h], i) => [0, 1, 2].map(j => glb(`mf${i}_${j}`, m, MK[0] + dx + (j - 1) * .07, MK[1] + .35 + (j % 2) * .05, h, { y: 1.12, rotY: j })))];

// ---------- roasting and cracking ----------
const RO = [-7, -4];
const fire = glb('pit', 'ph/stone_fire_pit', ...RO, .35, { params: { width: 1.2 } }), pan = obj('pan', 'roast_pan', [RO[0], 0, RO[1]], { r: .45 });
const CR = [8, 3], CRT = { x: CR[0], z: CR[1] };
const cracks = []; // filled once line 12 timing is known
const roaster = { id: 'roaster', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Worker', height: 1.74, seed: 6, link: 'roaster',
  track: [at(0, RO[0] - .95, RO[1] + .2, PI / 2 - .2, 'stand'), at(D + 1, RO[0] - .95, RO[1] + .2, PI / 2 - .2, 'stand')],
  reach: [{ s: 'R', pt: [RO[0] - .35, .72, RO[1] + .1], k: [[0, 1], [D + 1, 1]] }] } };
const spoon = obj('spoon', 'palm_tool', [0, 0, 0], { kind: 'brush', carryBy: 'roaster', hand: 'R', showK: [[0, 1]], rx: 1.9 });

// ---------- worker holding a shell (line 8) beside the cracker table ----------
const holder = { id: 'holder', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_women/Worker', height: 1.66, seed: 2, link: 'holder',
  track: [at(0, CR[0] - 1.6, CR[1] + .9, .3, 'stand'), at(D + 1, CR[0] - 1.6, CR[1] + .9, .3, 'stand')],
  reach: [{ s: 'R', pt: [CR[0] - 1.42, 1.18, CR[1] + 1.3], k: [[0, 1], [D + 1, 1]] }] } };
const HAND = [CR[0] - 1.36, 1.2, CR[1] + 1.36], hand8 = obj('hand8', 'open_hand', HAND, { seed: 3 }, -.5);
const shellHand = obj('shellH', 'cashew_fruit', [HAND[0], HAND[1] + .026, HAND[2]], { noApple: true, L: .085, still: true }); // raw nut (3 cm) resting on the gloved palm

// ---------- Brazil beach (x = 60) and West-Africa plantation (z = -40) ----------
const BR = [60, 0];
const beach = [obj('beach', 'beach_patch', [BR[0], 0, BR[1] - 4], { w: 46, d: 26 }), obj('btree', 'cashew_tree', [BR[0], 0, BR[1] + 1], { h: 6.5, w: 4, seed: 41 }),
  ...[[-8, -1, 8], [7, -.5, 9], [-13, 2, 7.5], [12, 2.5, 8]].map(([dx, dz, h], i) => glb('palm' + i, `nature_pack/PalmTree_${1 + i % 4}`, BR[0] + dx, BR[1] + dz, h, { rotY: i * 1.7, params: { sway: .01, ph: i } }))];
const PL = [-45, -4], plant = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) plant.push(obj(`pt${r}_${c}`, 'cashew_tree', [PL[0] - 13 + c * 8.7 + (r % 2) * 2, 0, PL[1] - 6 - r * 9], { h: 6 + ((r + c) % 3) * .6, w: 3.6, seed: 60 + r * 4 + c, dense: .5, fruits: 18 }, r + c));
const sacks = [[-1.6, -1.2], [-1, -1.4], [-1.3, -.6], [1.5, -1.1]].map(([dx, dz], i) => glb('sack' + i, i === 2 ? 'medieval_village_pack/Bags' : 'medieval_village_pack/Bag', PL[0] + dx, PL[1] + dz, .7, { rotY: i }));
const PW = [[-2.4, -.4, .5, 'modular_men/Farmer', 'stand'], [2.6, .2, -.6, 'modular_women/Worker', 'look'], [.2, -3.4, 0, 'modular_men/Worker', 'stand']];

const beats = []; // built after timing
// 1 hook: wide orchard, push from the field into the tree, then onto one fruit (eyes)
beats.push({ t: 0, add: [...world, ...tufts, heroFruit, bench, fr3, pep, board4, fr4, board6, fr6, ...trio, nut9, skin, ivy, twig10, bowl, heap, ...stall, fire, pan, roaster, spoon, hand8, shellHand, ...beach, ...plant, ...sacks,
  ...PW.map(([dx, dz, y, m, pose], i) => ({ id: 'pw' + i, type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: m, height: 1.7, seed: 30 + i, link: 'pw' + i, track: [at(0, PL[0] + dx, PL[1] + dz, y, pose), at(D + 1, PL[0] + dx, PL[1] + dz, y, pose)] } }))],
  cam: cam([0, 3.2, 0], 15, .08, .75, { zoom: 'in' }) });
beats.push({ t: F(0, .45), cam: cam([HF[0], HF[1] - .02, HF[2]], .55, -.12, .85), add: [stk('ey1', 'eyes', [HF[0] + .06, HF[1] + .1, HF[2] + .05], .035, { delay: .5 })] });
// 2 macro: the nut hangs OUTSIDE, under the apple (point_down above... pointing at the nut)
beats.push({ t: L(1), remove: ['ey1'], cam: cam([HF[0], HF[1] - .035, HF[2]], .3, -.1, .7, { spin: .05 }), add: [stk('pd2', 'point_down', [HF[0] + .03, HF[1] + .01, HF[2] + .07], .025, { delay: 1.0 })] });
// 3 apple turns beside a bell pepper (red/yellow gradient vs pepper)
beats.push({ t: L(2), remove: ['pd2'], cam: cam([bx(0) + .07, TY + .055, BZ], .75, .14, .05, { zoom: 'in' }) });
// 4 sliced apple, juicy flesh, drips
beats.push({ t: L(3), cam: cam([bx(1), TY + .07, BZ], .38, .25, -.1, { zoom: 'in' }) });
// 5 market stall, no cashew apples (cross)
beats.push({ t: L(4), cam: cam([MK[0], 1.05, MK[1]], 6.2, .2, PI / 2, { zoom: 'in' }), add: [stk('x5', 'cross', [MK[0] + .6, 1.6, MK[1] + .1], .14, { delay: 1.2, pulse: true })] });
// 6 time-lapse: the picked apple shrivels and browns in a day; the sun sweeps (env.sunAzK) (hourglass)
beats.push({ t: L(5), remove: ['x5'], cam: cam([bx(3), TY + .04, BZ], .45, .3, .25, { spin: .12 }), add: [stk('hg6', 'hourglass', [bx(3) + .08, TY + .14, BZ + .02], .03, { delay: .4 })] });
// 7 one apple = one nut: x-ray reveal on three fruits (circle_ring on the middle nut)
beats.push({ t: L(6), remove: ['hg6'], cam: cam([bx(4), TY + .3, BZ], .6, .06, .05, { zoom: 'in' }), add: [stk('rg7', 'circle_ring', [bx(4), TY + .294, BZ + .02], .028, { delay: 1.2 })] });
// 8 a shell in a worker's palm, the question (face_thinking)
beats.push({ t: L(7), remove: ['rg7'], cam: cam([HAND[0], HAND[1] + .025, HAND[2]], .4, .7, -.5, { zoom: 'in' }), add: [stk('th8', 'face_thinking', [HAND[0] + .04, HAND[1] + .1, HAND[2] - .02], .025, { delay: .8 })] });
// 9 cutaway: shell sectioned, oil honeycomb, oil oozes (warning); then the drop on the skin reddens it (fire)
beats.push({ t: L(8), remove: ['th8'], cam: cam([bx(5), TY + .03, BZ], .3, .15, 0, { zoom: 'in' }), add: [stk('w9', 'warning', [bx(5) + .06, TY + .1, BZ + .02], .025, { delay: 1.4, pulse: true })] });
beats.push({ t: F(8, .6), remove: ['w9'], cam: cam([bx(6), TY + .05, BZ], .5, .18, .3), add: [stk('f9', 'fire', [bx(6) + .07, TY + .14, BZ], .035, { delay: .5, pulse: true })] });
// 10 same family: poison-ivy-like sprig beside a cashew twig (subtle warning)
beats.push({ t: L(9), remove: ['f9'], cam: cam([bx(7) - .08, TY + .18, BZ], .6, .1, .1, { spin: .06 }), add: [stk('w10', 'warning', [bx(7) + .05, TY + .3, BZ], .03, { delay: 1.0 })] });
// 11 roasting: nuts tumbling in the pan over the fire, smoke (check)
beats.push({ t: L(10), remove: ['w10'], cam: cam([RO[0], .7, RO[1]], 1.9, .38, .3, { zoom: 'in' }), add: [stk('ok11', 'check', [RO[0] + .3, 1.45, RO[1]], .1, { delay: 1.8 })] });
// 12 the worker cracks shells one by one on the hand cracker, kernels pile up
beats.push({ t: L(11), remove: ['ok11'], cam: cam([CR[0], 1.15, CR[1] - .3], 2.0, .3, .4, { zoom: 'in' }) });
// 13 premium bowl and heap of kernels (sparkles)
beats.push({ t: L(12), cam: cam([bx(8) + .15, TY + .05, BZ], .6, .3, -.15, { spin: .1 }), add: [stk('sp13', 'sparkles', [bx(8) + .02, TY + .16, BZ], .04, { delay: .6 })] });
// 14 Brazil: tropical coast with a cashew tree among palms (reveal)
beats.push({ t: L(13), remove: ['sp13'], cam: cam([BR[0], 2.6, BR[1]], 13, .1, .35, { zoom: 'out', spin: .05 }) });
// 15 Côte d'Ivoire plantation: workers with sacks among cashew rows
beats.push({ t: L(14), cam: cam([PL[0], 1.4, PL[1] - 2], 8.5, .14, .15, { zoom: 'in', spin: .05 }) });
// 16 CTA: wide orbit of the plantation
beats.push({ t: L(15), add: [stk('th16', 'thumbs_up', [PL[0], 3.4, PL[1] - 3], .3, { delay: .8 })], cam: cam([PL[0], 2.4, PL[1] - 6], 16, .18, .5, { spin: .25, zoom: 'out' }) });

// timing-dependent params
const set = (id, k, v) => beats[0].add.find(a => a.id === id).params[k] = v;
set('fr4', 'sliceK', [[0, 0], [F(3, .15), 0], [F(3, .45), 1]]);
set('fr6', 'witherK', [[0, 0], [L(5) + .3, 0], [E(5) - .2, 1]]);
trio.forEach((t, i) => { set('tri' + i, 'xrayK', [[0, 0], [F(6, .1 + i * .08), 0], [F(6, .35 + i * .08), 1]]); set('tri' + i, 'nutXrayK', [[0, 0], [F(6, .4), 0], [F(6, .6), 1]]); });
set('nut9', 'L', .2); set('nut9', 'cutK', [[0, 0], [F(8, .08), 0], [F(8, .35), 1]]); set('nut9', 'oozeK', [[0, 0], [F(8, .3), 0], [F(8, .45), 1]]);
set('skin', 'dropAt', F(8, .7)); set('skin', 'redK', [[0, 0], [F(8, .72), 0], [E(8), 1]]);
const n12 = 4; for (let i = 0; i < n12; i++) cracks.push(F(11, .15 + i * .2));
beats[0].add.push(obj('cracker', 'cashew_cracker', [CR[0], 0, CR[1]], { cracks }),
  { id: 'cworker', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Worker', height: 1.74, seed: 8, link: 'cworker',
    track: [at(0, CR[0] + .2, CR[1] - .75, 0, 'stand'), at(D + 1, CR[0] + .2, CR[1] - .75, 0, 'stand')],
    reach: [{ s: 'R', pt: [CR[0] + .25, 1.1, CR[1]], k: [[0, 1], [D + 1, 1]] }, { s: 'L', pt: [CR[0] + .03, 1.0, CR[1] + .02], k: [[0, 1], [D + 1, 1]] }] } });
set('hf', 'nutXrayK', [[0, 0]]);

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'الكاجو',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .01,
  env: { ground: 'farm', island: { w: 150, d: 130, depth: 3.2 }, soil: 'forrest_ground_01', soilRepeat: 24, cover: true, pad: [-24, 84, -62, 16], haze: .3, sunElev: 52, sunAz: 30, turbidity: 3.0, birds: 2, motes: 0, clouds: 7,
    shadowFollow: true, sunAzK: [[0, 30], [L(5), 30], [E(5) - .2, 300], [E(5), 30]], sunElK: [[0, 52], [L(5), 52], [F(5, .5), 70], [E(5) - .2, 25], [E(5), 52]],
    sfxBed: 'wind', sfxBeds: [{ cat: 'bird', idx: 0, gain: .02 }, { cat: 'waves', idx: 0, gain: .025, from: L(13), to: L(14) }],
    sfxCalls: [{ cat: 'ambience', idx: 2, times: [L(10) + .3], gain: .03 }] },
  style: { camEase: .5, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...(b.cam || beats.slice(0, i).reverse().find(x => x.cam).cam) } })),
};
plan.beats.forEach(b => { delete b.t; delete b.cam; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.map(b => `${b.start.toFixed(2)}-${b.end.toFixed(2)} (${(b.end - b.start).toFixed(2)})`).join(' | '));
