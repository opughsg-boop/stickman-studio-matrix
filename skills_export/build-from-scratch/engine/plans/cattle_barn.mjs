// "عايز تعمل حظيرة مواشي؟ هات بقرة، واربطها في شجرة." (user's own voice, 2026-12-06, 11 lines, ~36 s). Build-it-from-scratch chain:
// 1 a Holstein tied to a tree  2 sun burns it (fire, cross), rain soaks it (cloud + rain, drops, cross)
// 3 a real-size steel barn rises (6.4 x 4 m, 3.6 m eaves, gable roof) (check); the floor turns to mud, the cow slips and gets sick (cross)
// 4 sloped concrete floor + a front drain channel with a grate, muck in the channel (arrows down the slope and along it, check)
// 5 she drinks little (a near-empty bucket), the milk pail low (arrow down, cross)  6 >100 L a day: five 20-litre jerrycans pop in one by one
// 7 a concrete trough with a float valve on the supply pipe, she drinks (cycle, check)  8 hand milking takes hours (farmer squats, squirts, hourglass)
// 9 a milking machine: four teat cups, a claw and a stainless bucket unit with a pulsator; a calf comes in (face_love = like a calf, check)
// 10 the modern barn running, camera rises (sparkles)  11 CTA: the farmer with the pail, thumbs up.
// Base pattern: plans/poultry_cooling.mjs (#44) + the dairy rig of plans/dairy_cow.mjs (cow walker, udder, pail, milker poses).
// Step up (#45, Nx rule): motion - slip with a sideways slide and recovery, head-low sickness with back sag, drinking and eating reaches;
// graphics - galvanised steel barn, grated drain, stainless machine; realism - barn at real size (eaves 3.6 m, not scaled down), 20 L cans.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const PI = Math.PI, R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(45);
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const cus = (id, parts, anim = 'grow', delay = 0) => ({ id, type: 'custom', pos: [0, 0, 0], params: { parts }, anim, delay, dust: false });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: o.anim || 'none' });
const fol = (key, field, off) => ({ follow: [key, field, off] });
const L = i => W(i);
const Bx = (size, pos, color, o = {}) => ({ shape: 'box', size, pos, color, rough: o.rough ?? .8, metal: o.metal || 0, rot: o.rot });
const Cy = (size, pos, color, o = {}) => ({ shape: 'cylinder', size, pos, color, rough: o.rough ?? .5, metal: o.metal || 0, rot: o.rot });

// ---------- layout (metres). Cow stands at (0, -.7) facing +x (head at x ~1.3); camera side is +z ----------
const COWH = 1.48, YAW = PI / 2, SX = 0, SZ = -.7;
const TRO = [1.25, -1.33], DRINK = [1.0, .6, -1.27];
const P2 = [-.58, -.55], MILK = [-.6, -.12], FS = [.95, .95];
const BX = 3.2, BZ0 = -2.7, BZ1 = 1.4, BCZ = (BZ0 + BZ1) / 2, EAVE = 3.6, PITCH = .26;
const T = { sun1: W(1, 1), rain1: W(1, 3), roof2: W(2, 2), mud2: W(2, 4), slip2: W(2, 8), sick2: W(2, 9), floor3: W(3, 1), drain3: W(3, 4), muck3: W(3, 6),
  drink4: W(4, 2), milk4: W(4, 4), less4: W(4, 5), cow5: W(5, 3), more5: W(5, 7), day5: W(5, 12), trough6: W(6, 1), float6: W(6, 3), fill6: W(6, 4),
  hand7: W(7, 1), hours7: W(7, 4), mach8: W(8, 1), suck8: W(8, 3), calf8: W(8, 6), barn9: W(9, 1), happy9: W(9, 4), cta: L(10) };

// ---------- actors ----------
const COW = { model: 'animals_pack/Cow', ground: 'flat', dust: 0 };
const slipT = T.slip2;
const cow = { id: 'cow', type: 'buffalo', pos: [0, 0, 0], anim: 'none', params: { ...COW, height: COWH, noUdder: true, link: 'cow', clip: 'Idle', seed: 4, offset: .7,
  sagK: [[0, 0], [T.sick2, 0], [T.sick2 + 1, .7], [L(3) + .6, .7], [L(3) + 1.6, 0], [L(4), 0], [T.drink4 + .3, .35], [L(6), .35], [L(6) + 1, 0]], sagDepth: .06,
  // slip: the hind end slides out sideways (.22 m), drops a little, then she scrambles back to the stall spot
  track: [[0, SX, SZ, 0, YAW], [slipT, SX, SZ, 0, YAW], [slipT + .35, SX - .12, SZ + .22, -.06, YAW - .18], [slipT + .6, SX - .1, SZ + .18, -.08, YAW - .12],
    [slipT + 1.4, SX, SZ, 0, YAW], [D + 1, SX, SZ, 0, YAW]] } };
const udder = obj('udder', 'dairy_udder', [0, 0, 0], { cow: 'cow', pail: 'pail', milkTeats: [1, 3], off: [0, .03, .3],
  fillK: [[0, 1.0], [L(4), 1.0], [L(4) + 1, .88], [L(6), .88], [L(6) + 1.2, 1.05]],
  milkK: [[0, 0], [T.hand7 + .9, 0], [T.hand7 + 1.0, 1], [L(8) - .1, 1], [L(8), 0]] });
const fk = (t, P, y, yaw, pose, gait) => [t, P[0], y, P[1], yaw, pose, gait];
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 5,
  hideK: [[0, 1], [L(7) - .05, 1], [L(7), 0]],
  track: [fk(0, [2.6, 1.9], 0, null, 'bucketWalk'), fk(L(7), [2.6, 1.9], 0, null, 'bucketWalk'), fk(L(7) + .9, [-.2, .9], 0, null, 'bucketWalk', 'walk'),
    fk(T.hand7 + .2, MILK, 0, PI, 'bucketWalk', 'walk'), fk(T.hand7 + .4, MILK, -.3, PI, 'setDown'), fk(T.hand7 + .7, MILK, -.3, PI, 'setDown'),
    fk(T.hand7 + .95, MILK, -.55, PI, 'milkSquat'), fk(L(8) - .2, MILK, -.55, PI, 'milkSquat'), fk(L(8), MILK, -.55, PI, 'squatPickR'), fk(L(8) + .25, MILK, -.55, PI, 'squatPickR'),
    fk(L(8) + .55, MILK, 0, PI, 'bucketWalk'), fk(L(8) + 1.4, FS, 0, null, 'bucketWalk', 'walk'), fk(L(8) + 1.8, FS, 0, -.5, 'bucketWalk'), fk(D + 1, FS, 0, -.5, 'bucketWalk')] } };
const pail = obj('pail', 'milk_pail', [0, 0, 0], { by: 'farmer', link: 'pail', showK: [[0, 1]],
  at: [[0, [-2.0, .5]], [L(7), 'R'], [T.hand7 + .5, P2], [L(8) + .1, 'R']],
  fillK: [[0, .12], [T.hand7 + 1, .12], [L(8), .7], [D, .9]], foamK: [[0, 0], [T.hand7 + 1.1, 0], [T.hand7 + 1.5, 1], [D, .6]] });
const CALF = { ...COW, noUdder: true, shapeScale: [.9, 1, .85], clip: 'Walk', dust: 0 };
const calf = { id: 'calf', type: 'buffalo', pos: [0, 0, 0], anim: 'none', params: { ...CALF, height: .85, link: 'calf', seed: 11, offset: 1.3,
  track: [[0, -4.6, 1.2, 0, PI / 2], [T.calf8 - 1.2, -4.6, 1.2, 0, PI / 2], [T.calf8 + .6, -2.3, .55, 0, PI / 2 - .25], [D + 1, -2.3, .55, 0, PI / 2 - .25]] } };

// ---------- the open yard: the tree the cow is tied to, the rope, sun and storm ----------
const tree = glb('tree', 'nature_pack/CommonTree_1', 2.55, -.75, 5.2, { rotY: .6, params: { sway: .01 } });
const rope = cus('rope', [Cy([.024, 1.05], [1.86, 1.02, -.72], '#b79b6a', { rough: .95, rot: [0, 0, PI / 2] }), Cy([.06, .05, .06], [2.4, 1.0, -.74], '#a68a58', { rough: .95 })], 'none');
const sun = obj('sun', 'sun', [-1.5, 7.2, -7], { r: .7 });
const cloud = obj('cloud', 'cloud', [0, 5.4, -.7], { w: 7, d: 4, count: 36, color: '#6f757d' });
const rain = obj('rain', 'rain', [0, 0, -.7], { w: 7, d: 5, h: 5.4, count: 320 });

// ---------- the barn: galvanised steel columns on footings, eave beams, rafters, a gable roof of corrugated sheets, a low block back wall ----------
const STEEL = '#aeb3b6', SHEET = '#c3c8cb';
const barnParts = (() => { const P = [], cols = [-BX, 0, BX];
  cols.forEach(x => [BZ0, BZ1].forEach(z => { if (x === 0 && z === BZ1) return; P.push(Bx([.35, .12, .35], [x, .06, z], '#9c9a94', { rough: .95 })); P.push(Bx([.14, EAVE, .14], [x, EAVE / 2, z], STEEL, { metal: .6, rough: .45 })); }));
  [BZ0, BZ1].forEach(z => P.push(Bx([2 * BX + .3, .2, .12], [0, EAVE - .1, z], STEEL, { metal: .6, rough: .45 })));
  const tn = Math.tan(PITCH), half = (BZ1 - BZ0) / 2, ov = .45, Ls = (half + ov) / Math.cos(PITCH), yR = EAVE + half * tn;
  cols.forEach(x => [-1, 1].forEach(s => P.push(Bx([.1, .16, half / Math.cos(PITCH)], [x, EAVE + half * tn / 2, BCZ + s * half / 2], STEEL, { metal: .6, rough: .45, rot: [s * PITCH, 0, 0] }))));
  const n = 16; [-1, 1].forEach(s => { for (let k = 0; k < n; k++) { const w = (2 * BX + .8) / n, x = -BX - .4 + w * (k + .5);
    P.push(Bx([w - .015, .03, Ls], [x, yR - (half + ov) * tn / 2 + .1, BCZ + s * (half + ov) / 2], k % 2 ? SHEET : '#bcc1c4', { metal: .7, rough: .35, rot: [s * PITCH, 0, 0] })); } });
  P.push(Bx([2 * BX + .9, .08, .14], [0, yR + .12, BCZ], STEEL, { metal: .6, rough: .4 }));                                   // ridge cap
  P.push(Bx([2 * BX, 1.2, .2], [0, .6, BZ0 - .05], '#d9d6cf', { rough: .9 }));                                                // block back wall
  for (let k = 0; k < 9; k++) P.push(Bx([2 * BX, .012, .205], [0, .1 + k * .133, BZ0 - .05], '#c4c0b7', { rough: .95 }));      // mortar courses
  return P; })();
const barn = cus('barn', barnParts, 'grow');
// mud: wet dark mud sheet, glossy puddles, hoof-churned lumps
const mudParts = [Bx([6.0, .02, 3.8], [0, .01, BCZ], '#5a4330', { rough: .55 })];
for (let i = 0; i < 26; i++) { const x = -2.8 + R() * 5.6, z = BZ0 + .2 + R() * 3.6, r = .25 + R() * .55;
  mudParts.push(Cy([r, .012, r], [x, .024, z], i % 3 ? '#3e2e21' : '#6b6152', { rough: i % 3 ? .3 : .06, metal: i % 3 ? 0 : .15 })); }
const mud = cus('mud', mudParts, 'grow');
// concrete floor sloped toward the front drain; grated channel along the front edge with muck in it; a curb at the back
const SL = .025, floorParts = [Bx([6.2, .04, 3.6], [0, .045, BCZ - .1], '#bdb9b0', { rough: .9, rot: [SL, 0, 0] }),
  Bx([6.2, .04, .34], [0, .006, BZ1 - .25], '#4a3a2a', { rough: .3 }),                                                        // channel bottom: muck
  Bx([6.2, .07, .05], [0, .035, BZ1 - .43], '#a9a59c', { rough: .9 }), Bx([6.2, .07, .05], [0, .035, BZ1 - .07], '#a9a59c', { rough: .9 })];
for (let k = 0; k < 31; k++) floorParts.push(Bx([.025, .015, .34], [-3.0 + k * .2, .07, BZ1 - .25], '#6d7174', { metal: .7, rough: .4 }));
for (let k = 0; k < 14; k++) floorParts.push(Bx([.02, .004, 3.4], [-2.9 + k * .45, .07, BCZ - .1], '#aaa69d', { rough: .95, rot: [SL, 0, 0] }));   // broom grooves
const floor = cus('floor', floorParts, 'grow');
// near-empty old bucket by her head (drinks little)
const bucket = glb('bucket', 'ph/wooden_bucket_01', 1.55, .05, .32, { anim: 'grow' });
// 5 x 20 L jerrycans = 100 L, popping in one by one in a row in front of her
const cans = [0, 1, 2, 3, 4].map(k => ({ ...glb('can' + k, 'ph/metal_jerrycan', -1.0 + k * .45, .55, .47, { rotY: PI / 2, anim: 'grow' }), delay: k * .25 }));
// concrete trough + float valve: supply pipe from the back wall, valve body at the trough end, arm and float ball on the water
const trough = obj('trough', 'trough', [TRO[0], 0, TRO[1]], { len: 1.0, w: .45, h: .65, drinkAt: [DRINK[0] - TRO[0], DRINK[2] - TRO[1]], drinks: [[T.float6, T.hand7 - .3]] });
const PIPE = '#8f9599', fv = cus('fvalve', [Cy([.04, 1.2], [1.68, .9, -2.05], PIPE, { metal: .7, rough: .4, rot: [PI / 2, 0, 0] }), Cy([.04, .3], [1.68, .76, -1.45], PIPE, { metal: .7, rough: .4 }),
  Bx([.09, .08, .09], [1.68, .6, -1.4], '#d1a23a', { metal: .8, rough: .3 }), Cy([.012, .25], [1.56, .57, -1.38], '#cfd3d6', { metal: .8, rough: .3, rot: [0, 0, PI / 2] }),
  { shape: 'sphere', size: [.13, .12, .13], pos: [1.41, .57, -1.36], color: '#e8722a', rough: .35 }]);
// milking machine: four teat cups on the teats, short milk tubes into the claw, a long tube to a stainless bucket unit with a black pulsator
const SS = '#cfd3d7', mach = cus('mach', [
  ...[[-.49, -.63], [-.49, -.77], [-.67, -.63], [-.67, -.77]].flatMap(([x, z]) => [Cy([.05, .15, .045], [x, .5, z], SS, { metal: .85, rough: .25 }), Cy([.035, .02], [x, .585, z], '#2b2b2b', { rough: .6 }),
    Cy([.016, .11], [x, .38, z], '#d8dfe6', { rough: .2 })]),
  { shape: 'sphere', size: [.13, .07, .13], pos: [-.58, .32, -.7], color: SS, metal: .85, rough: .25 },
  Cy([.022, .62], [-.59, .36, -.4], '#e6ecef', { rough: .2, rot: [PI / 2 - .2, 0, 0] }),
  Cy([.36, .44], [-.62, .22, -.05], SS, { metal: .85, rough: .22 }), Cy([.37, .03], [-.62, .455, -.05], '#b9bec2', { metal: .85, rough: .3 }),
  Bx([.09, .07, .07], [-.62, .5, -.05], '#1f1f1f', { rough: .5 }), Cy([.018, .14], [-.48, .52, -.05], '#202020', { rough: .5, rot: [0, 0, PI / 2] })]);

// ---------- surroundings (kept out of the camera corridor at +z) ----------
const world = [];
[[-10, -8, 9.5, 1], [10.5, -7.5, 8.5, 2]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.9, params: { sway: .01, ph: i } })));
[[-4.6, -3.4, 1.0, 'nature_pack/Bush_1'], [4.8, -3.3, 1.0, 'nature_pack/Bush_2'], [5.3, 2.2, .7, 'ph/shrub_02'], [-5.0, 2.4, .6, 'ph/shrub_01']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
for (let i = 0, n = 0; i < 500 && n < 30; i++) { const x = -8 + R() * 16, z = -5 + R() * 11; if (x > -4.2 && x < 4.2 && z > -3.4 && z < 3.4) continue;
  world.push(glb('gr' + n, ['nature_pack/Grass', 'nature_pack/Grass_2', 'nature_pack/Grass_Short'][n % 3], x, z, .3 + R() * .25, { rotY: R() * 6, params: { sway: .03, ph: n } })); n++; }

const C0 = { clip: 'Idle', rk: 0, lick: 0, drink: 0, swish: .35, flies: .2, dur: .6 };
const cm = o => ({ ...C0, ...o });

// camera: whole barn ~13 m, cow ~7 m, udder ~2.4 m
const beats = [
  // 1 want a barn? get a cow (point down), tie her to a tree (rope ring)
  { t: 0, add: [cow, udder, pail, farmer, tree, rope, ...world], modes: { cow: cm({ swish: .45 }) }, camera: { target: [1.0, 1.3, -.7], dist: 9.5, elev: .22, az: .2, zoom: 'in' } },
  { t: W(0, 5) - .1, add: [stk('pd1', 'point_down', [0, 2.0, -.7], .22, { delay: .1 })], camera: { target: [.6, 1.0, -.7], dist: 6.6, elev: .16, az: .3 } },
  { t: W(0, 6), remove: ['pd1'], add: [stk('ring1', 'circle_ring', [1.86, 1.02, -.6], .32, { delay: .2 })], camera: { target: [1.7, 1.05, -.7], dist: 3.2, elev: .12, az: .35, zoom: 'in' } },
  // 2 the sun burns her (sun, fire, cross) ... the rain soaks her (cloud, rain, drops, cross)
  { t: L(1), remove: ['ring1'], add: [sun, stk('fi2', 'fire', [-.2, 1.85, -.7], .26, { delay: T.sun1 - L(1) + .2, pulse: true }), stk('fv2', 'face_fever', [1.4, 1.75, -.6], .14, { delay: T.sun1 - L(1) + .5 })],
    modes: { cow: cm({ clip: 'Idle_Headlow', swish: .9, flies: .6, dur: .8 }) }, camera: { target: [0, 1.6, -.7], dist: 8.0, elev: .1, az: -.15, zoom: 'out' } },
  { t: T.rain1 - .1, remove: ['sun', 'fi2', 'fv2'], add: [cloud, rain, ...[0, 1, 2].map(k => stk('wd2' + k, 'water_drop', [-.8 + k * .8, 1.9 + (k % 2) * .2, -.6], .1, { delay: .3 + k * .2 })),
    stk('x2', 'cross', [1.3, 1.9, -.6], .16, { delay: W(1, 4) - T.rain1 + .3 })], modes: { cow: cm({ clip: 'Idle_Headlow', swish: .2, flies: 0, dur: .8 }) },
    camera: { target: [0, 1.5, -.7], dist: 8.6, elev: .2, az: .25 } },
  // 3 build her a roof: the steel barn rises over her (check) ... the floor turns to mud, she slips, gets sick
  { t: L(2), remove: ['wd20', 'wd21', 'wd22', 'x2'], add: [], modes: { cow: cm({ swish: .4 }) }, camera: { target: [0, 2.0, BCZ], dist: 14.0, elev: .2, az: .3, zoom: 'out' } },
  { t: T.roof2 - .1, remove: ['cloud', 'rain', 'tree', 'rope'], add: [barn, stk('ok3', 'check', [0, EAVE + 1.4, BCZ], .2, { delay: .9 })], camera: { target: [0, 2.0, BCZ], dist: 13.0, elev: .16, az: .15 } },
  { t: T.mud2 - .1, remove: ['ok3'], add: [mud], camera: { target: [0, .5, -.3], dist: 6.2, elev: .35, az: -.2, zoom: 'in' } },
  { t: slipT - .1, add: [stk('x3', 'cross', [0, 2.0, -.5], .18, { delay: .5, pulse: true })], modes: { cow: cm({ clip: 'Idle_HitReact_Left', swish: 1, flies: .3, dur: .3 }) },
    camera: { target: [0, .8, -.6], dist: 5.6, elev: .15, az: .1 } },
  { t: T.sick2, remove: ['x3'], add: [stk('sk3', 'face_sick', [1.4, 1.7, -.5], .14, { delay: .1 }), stk('mb3', 'microbe', [-.3, .35, -.1], .1, { delay: .4 })],
    modes: { cow: cm({ clip: 'Idle_Headlow', swish: .1, flies: 0, dur: 1 }) }, camera: { target: [.4, .9, -.6], dist: 5.2, elev: .12, az: .35 } },
  // 4 a sloped concrete floor (arrow down the slope) with a drain channel (arrow along it) that carries the muck away (check)
  { t: L(3), remove: ['sk3', 'mb3', 'mud'], add: [floor, stk('ad4', 'arrow_down', [-1.8, .5, .2], .14, { delay: T.floor3 - L(3) + .5 })], modes: { cow: cm({ swish: .4 }) },
    camera: { target: [0, .4, -.4], dist: 7.6, elev: .5, az: .15, zoom: 'out' } },
  { t: T.drain3 - .1, remove: ['ad4'], add: [stk('ar4', 'arrow_right', [-.5, .35, BZ1 - .25], .16, { delay: .2 }), stk('ok4', 'check', [1.2, 1.0, BZ1 - .1], .14, { delay: T.muck3 - T.drain3 + .2 })],
    camera: { target: [0, .1, BZ1 - .3], dist: 3.0, elev: .55, az: -.25, zoom: 'in' } },
  // 5 she drinks little (near-empty bucket, cross) ... and the milk drops (low pail, arrow down)
  { t: L(4), remove: ['ar4', 'ok4'], add: [bucket, stk('x5', 'cross', [1.75, .75, .1], .12, { delay: T.drink4 - L(4) + .5 })],
    modes: { cow: cm({ clip: 'Idle_Headlow', swish: .2 }) }, camera: { target: [1.2, .7, -.3], dist: 3.6, elev: .2, az: .45 } },
  { t: T.milk4 - .1, remove: ['x5'], add: [stk('ad5', 'arrow_down', [-1.75, .55, .5], .13, { delay: T.less4 - T.milk4 })], camera: { target: [-2.0, .2, .5], dist: 2.2, elev: .45, az: .2 } },
  // 6 because a milking cow can drink over a hundred litres a day: five 20 L cans pop in (water drop, sparkles)
  { t: L(5), remove: ['ad5', 'bucket'], add: [stk('wd6', 'water_drop', [0, 1.9, -.5], .16, { delay: T.cow5 - L(5) })], modes: { cow: cm({ swish: .4 }) },
    camera: { target: [0, .9, -.4], dist: 7.2, elev: .15, az: .05 } },
  { t: T.more5 - .2, remove: ['wd6'], add: [...cans, stk('wd6b', 'water_drop', [.0, 1.05, .55], .14, { delay: 1.4, pulse: true })], camera: { target: [-.1, .4, .4], dist: 4.6, elev: .28, az: -.1, zoom: 'out' } },
  // 7 a trough with a float: it fills itself whenever it empties (cycle, check); she drinks
  { t: L(6), remove: ['wd6b', ...cans.map(c => c.id)], add: [trough, fv, stk('pd7', 'point_down', [1.41, .9, -1.36], .1, { delay: T.float6 - L(6) + .1 })],
    modes: { cow: cm({ lickAt: DRINK, rk: 1, drink: 1, dur: .8 }) }, camera: { target: [1.3, .65, -1.4], dist: 2.8, elev: .32, az: 1.0, zoom: 'in' } },
  { t: T.fill6, remove: ['pd7'], add: [stk('cy7', 'arrows_cycle', [1.5, 1.1, -1.35], .14, { delay: .1 }), stk('ok7', 'check', [.9, 1.2, -1.3], .13, { delay: W(6, 7) - T.fill6 })],
    camera: { target: [1.2, .75, -1.2], dist: 3.6, elev: .25, az: .7 } },
  // 8 hand milking takes hours: the farmer squats at her flank, squirts into the pail (hourglass, alarm clock, cross)
  { t: L(7), remove: ['cy7', 'ok7'], modes: { cow: cm({ swish: .4 }) }, camera: { target: [-.3, .8, -.2], dist: 5.6, elev: .15, az: .3 } },
  { t: T.hand7 + .4, add: [stk('hg8', 'hourglass', [-.6, 1.55, -.1], .14, { delay: T.hours7 - T.hand7 - .3 }), stk('ac8', 'alarm_clock', [.1, 1.55, -.1], .13, { delay: T.hours7 - T.hand7 }),
    stk('x8', 'cross', [-1.3, 1.3, -.1], .13, { delay: T.hours7 - T.hand7 + .5 })], camera: { target: [-.55, .55, -.4], dist: 2.8, elev: .15, az: -.95, zoom: 'in' } },
  // 9 a milking machine: teat cups, claw, bucket unit; gentle pulsing suction (cycle) like a calf (the calf comes in, face_love, check)
  { t: L(8), remove: ['hg8', 'ac8', 'x8'], add: [calf], modes: { calf: cm({ clip: 'Walk', swish: .7 }) }, camera: { target: [-.3, .8, -.3], dist: 5.4, elev: .14, az: .2 } },
  { t: Math.max(T.mach8, L(8) + 1.1), add: [mach, stk('cy9', 'arrows_cycle', [-.58, .25, -.25], .1, { delay: T.suck8 - Math.max(T.mach8, L(8) + 1.1) + .2, pulse: true })],
    camera: { target: [-.6, .45, -.45], dist: 2.4, elev: .14, az: -1.0, zoom: 'in' } },
  { t: T.calf8 - .1, remove: ['cy9'], add: [stk('fl9', 'face_love', [-2.2, 1.35, .55], .14, { delay: .5 }), stk('ok9', 'check', [-.6, 1.25, -.2], .13, { delay: 1.0 })],
    modes: { calf: cm({ clip: 'Idle', swish: 1 }) }, camera: { target: [-1.2, .7, -.2], dist: 5.0, elev: .14, az: .15, zoom: 'out' } },
  // 10 the modern barn, the cow is happy: camera rises (sparkles, face_love)
  { t: L(9), remove: ['fl9', 'ok9'], add: [stk('sp10', 'sparkles', [-1.5, 2.2, -.5], .18, { delay: T.barn9 - L(9) + .2 }), stk('lv10', 'face_love', [1.4, 1.9, -.6], .16, { delay: T.happy9 - L(9) })],
    modes: { cow: cm({ clip: 'Eating', swish: .5 }) }, camera: { target: [0, 1.4, BCZ], dist: 13.5, elev: .55, az: .25, zoom: 'out' } },
  // 11 CTA: the farmer with the full pail turns to us; thumbs up
  { t: L(10), remove: ['sp10', 'lv10'], add: [stk('tu11', 'thumbs_up', [0, 0, 0], .16, { delay: .4, ...fol('farmer', 'beak', [0, .45, 0]) })],
    camera: { target: [FS[0], 1.15, FS[1]], dist: 4.2, elev: .12, az: .3, spin: .3, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'حظيرة المواشي',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 24, d: 20, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 9, soilTint: [1.0, .95, .88], horizon: 'nile', cover: 'high',
    haze: .45, sunElev: 48, sunAz: 25, turbidity: 2.5, water: '#7f9a8f', waves: 0, foam: false, birds: 2, birdModel: 'Stork', motes: .4, clouds: 12,
    sfxBeds: [{ cat: 'wind', idx: 0, gain: .015 }, { cat: 'rain', idx: 0, gain: .03, start: T.rain1 - .2, end: T.roof2 + .6, fade: .6 }],
    sfxCalls: [{ cat: 'cow', idx: 0, times: [1.2, T.sick2 + .3], gain: .05 }, { cat: 'cow', idx: 2, times: [T.calf8 + .4, L(9) + .8], gain: .045 },
      { cat: 'water', idx: 0, times: [T.fill6 + .1], dur: 1.6, gain: .04 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
