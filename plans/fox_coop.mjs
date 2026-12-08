// "إنت متخيل إن حيوان واحد ممكن يخلّص على عشّة فراخ كاملة في ليلة واحدة؟" (voice-over 2026-12-08, 15 lines, 54.4 s).
// Delta village road at day and moonlit night: a 3 x 2 m brick coop (brick_coop) with a 3 x 2.2 m wire run in front, 7-8 hens (0.4 m),
// the farmer (1.75 m) and ONE red fox (animals_pack/Fox, ~0.4 m at the shoulder) keyframed through the whole story (no per-beat copies).
//  1 night hook: fox eyes outside the open coop, hens dozing        2 day: farmer by the open coop, hens pecking in the yard
//  3 morning: farmer points at a gap, loose feathers (cross)         4 night: fox sniffing the air from the road (eyes)
//  5 wire run built, sides + roof (check)                            6 fox digs under the front wire and gets in (cross)
//  7 tunnel close-up, clods flying                                   8 heavy stones ring + buried wire apron, farmer squats (check)
//  9 fox circles the coop all night (circle path)                    10 motion flood light mounted by the farmer
//  11 the light flicks on, the fox startles and gallops off          12 hens asleep on the perch, calm (sleep face)
//  13 twist: fox with an egg and meat, not eating (thinking face)    14 it digs, buries, covers and walks off (eyes)
//  15 CTA: wide slow orbit, horizon mid-frame, thumbs-up
// Step up vs husky: motion - one continuous fox (pathT0 exact-arrival paths, circle mode, clip per beat: Idle_2_HeadLow sniff,
// Eating=dig, Gallop flee); camera - night beats lit by the moon and a real spotlight, CTA horizon mid; graphics - new wire roof, flood
// light with flicker + cone + pool, dirt clods, feathers, perch, food cache; lighting - nightK moonlight ramps; realism - real sizes
// (fox .4 m shoulder, hen .4, coop 3x2 m, run 2.2 m deep, 1.8 m mesh, .5 m apron, stones .3 m, light post 2.4 m).
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const PI = Math.PI;
const L = i => i === 0 ? 0 : S[Math.min(i, S.length - 1)].start;
const F = (i, f) => { const s = S[Math.min(i, S.length - 1)], a = i === 0 ? 0 : s.start; return a + (s.end - a) * f; };
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });

// ---------- layout: coop x -1.5..1.5, z -1..1 (door x .55..1.15 at z 1); run x -1.5..1.5, z 1..3.2 ----------
const RUNB = [-1.5, 1.5, 1.0, 3.2];
const coop = obj('coop', 'brick_coop', [0, 0, 0], { link: 'coop', stringK: [[0, 1]], baseK: [[0, 3]], slabK: [[0, 1]], courseK: [[0, 23]], perchK: [[0, 1]], litterK: [[0, 1]],
  roofK: [[0, 1]], meshK: [[0, 1]], lowK: [[0, 1]], doorAt: 0, openK: [[0, 1]], digK: [[0, 0]], apronK: [[0, 0]] });
const sides = [[-1.5, 1.05, -1.5, 3.2], [1.5, 1.05, 1.5, 3.2], [-1.5, 3.2, 1.5, 3.2]];
const wireA = sides.map((s, i) => obj('wa' + i, 'wire_mesh', [0, 0, 0], { seg: s, h: 1.8, showBuried: false }));
const wireB = sides.map((s, i) => obj('wb' + i, 'wire_mesh', [0, 0, 0], { seg: s, h: 1.8, bury: .5 }));
const roof = obj('wroof', 'wire_roof', [0, 0, 0], { box: [-1.5, 1.5, 1.05, 3.2], h: 1.8 });
const stones = []; { let n = 0; const ring = [[-1.78, 1.2, -1.78, 3.45], [-1.78, 3.48, 1.78, 3.48], [1.78, 3.45, 1.78, 1.2]];
  for (const [x0, z0, x1, z1] of ring) { const len = Math.hypot(x1 - x0, z1 - z0), k = Math.round(len / .42);
    for (let i = 0; i <= k; i++) { const u = i / k; stones.push(glb('st' + n, n % 3 ? 'ph/stone_01' : 'ph/rock_07', x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, .26 + (n % 4) * .03, { rotY: n * 1.9 })); n++; } } }
const hole = obj('hole', 'dug_hole', [-.4, 0, 3.32], { w: .5, d: .42 });
const spray = (id, x, z, yaw, onK) => obj(id, 'dirt_spray', [x, 0, z], { yaw, onK });
const feath = obj('feath', 'feathers', [.25, 0, 2.05], { r: .3, n: 10 });
const perch = obj('perch', 'run_perch', [0, 0, 2.1], { len: 2.4, h: .6 });
const LIGHT = [-2.1, 3.75];
const light = obj('mlight', 'motion_light', [LIGHT[0], 0, LIGHT[1]], { h: 2.4, aim: .75, onK: [[0, 0], [F(10, .3), 0], [F(10, .3) + .05, 1], [L(11) - .3, 1], [L(11) + .2, 0]] });
const CACHE = [-5.2, -3.6];
const cache = obj('cache', 'food_cache', [CACHE[0], 0, CACHE[1]], { buryK: [[F(13, .25), 0], [F(13, .55), 1]], coverK: [[F(13, .5), 0], [F(13, .75), 1]] });
const world = [];
[[-8.5, -4.5, 8.5, 1], [-7, 2.5, 9.5, 2], [7.5, -5, 9, 3], [8.5, 1.5, 8, 1], [-4, -8, 9, 2], [4.5, -8.5, 8.5, 3]].forEach(([x, z, h, k], i) =>
  world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-3.2, -1.6, .8, 'ph/shrub_02'], [3.4, -1.4, .8, 'ph/shrub_01'], [-6.6, -2.8, .7, 'ph/shrub_03'], [-4.0, -4.6, .65, 'ph/shrub_01'], [4.4, 1.0, .55, 'ph/shrub_02']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));

// ---------- hens (0.4 m): yard spots inside the later run, perch spots for line 12 ----------
const HS = [[-1.0, 1.5], [-.4, 1.9], [.2, 1.45], [-1.1, 2.6], [-.3, 2.8], [.9, 1.8], [1.0, 2.6], [.3, 2.05]];
const PS = [-1.0, -.7, -.4, -.1, .2, .5, .8];
const hens = HS.map(([x, z], i) => { const y0 = i * .9;
  const k = [[0, x, z, 'rest', y0], [L(1) - .1, x, z, 'rest', y0], [L(1) + .4, x, z, 'peck', y0], [L(2) - .1, x + .15, z - .1, 'peck'], [L(2), x + .15, z - .1, 'idle'],
    [L(3) - .1, x + .15, z - .1, 'idle'], [L(3), x, z, 'rest'], [L(4), x, z, 'idle'], [L(4) + 1, x, z, 'peck'], [L(5) - .1, x - .1, z + .1, 'peck'], [L(5), x - .1, z + .1, 'idle'],
    [L(7), x - .1, z + .1, 'idle'], [L(7) + 1, x - .1, z + .1, 'peck'], [L(8) - .1, x - .1, z + .1, 'peck'], [L(8), x - .1, z + .1, 'idle'], [L(9), x - .1, z + .1, 'peck'], [L(10) - .1, x - .1, z + .1, 'idle'], [L(10), x - .1, z + .1, 'idle']];
  if (i < 7) { const px = PS[i]; k.push([L(11) - .2, px, 2.1 + (i % 2 ? .25 : -.25), 'idle'], [L(11) + .35, px, 2.1, 'rest', 0, .6], [D + 1, px, 2.1, 'rest', 0, .6]); }
  return { id: 'hen' + i, type: 'hen', pos: [0, 0, 0], anim: 'none', params: { height: .4, seed: 3 + i, link: 'hen' + i, track: k } }; });

// ---------- farmer (rig track: [t, x, y, z, yaw, pose, gait]) ----------
const AWAY = [11, 0, -9];
const at = (t, x, z, yaw, pose, gait) => gait ? [t, x, 0, z, yaw, pose, gait] : [t, x, pose === 'squatHold' ? -.45 : 0, z, yaw, pose];
const farmerK = [at(0, ...[AWAY[0], AWAY[2]], 0, 'stand'), at(L(1) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(1), 2.2, 1.7, -PI / 2, 'stand'), at(L(1) + 1.2, 2.2, 1.7, -PI / 2, 'point'), at(L(2) - .1, 2.2, 1.7, -PI / 2, 'point'),
  at(L(2), 2.05, 2.15, -PI / 2, 'stand'), at(L(2) + 1.0, 2.05, 2.15, -PI / 2 - .2, 'point'), at(L(3) - .1, 2.05, 2.15, -PI / 2 - .2, 'point'),
  at(L(3), AWAY[0], AWAY[2], 0, 'stand'), at(L(4) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(4), 2.2, 3.9, -2.4, 'stand'), at(L(4) + 1.4, 2.2, 3.9, -2.4, 'point'), at(L(5) - .1, 2.2, 3.9, -2.4, 'point'),
  at(L(5), AWAY[0], AWAY[2], 0, 'stand'), at(L(7) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(7), 2.25, 2.3, -PI / 2, 'stand'), at(L(7) + .6, 2.25, 2.3, -PI / 2, 'squatHold'), at(L(8) - .1, 2.25, 2.3, -PI / 2, 'squatHold'),
  at(L(8), AWAY[0], AWAY[2], 0, 'stand'), at(L(9) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(9), LIGHT[0] + .05, LIGHT[1] + .45, PI, 'stand'), at(L(9) + .5, LIGHT[0] + .05, LIGHT[1] + .45, PI, 'mountUp'), at(L(10) - .1, LIGHT[0] + .05, LIGHT[1] + .45, PI, 'mountUp'),
  at(L(10), AWAY[0], AWAY[2], 0, 'stand'), at(L(14) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(14), 2.3, 1.4, -.6, 'stand'), at(L(14) + 1.2, 2.3, 1.4, -.6, 'wave'), at(D + 1, 2.3, 1.4, -.6, 'wave')];
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, seed: 5, link: 'farmer', track: farmerK } };

// ---------- the fox: one instance, keyframed with modes ----------
const FH = .5;
const fox = glb('fox', 'animals_pack/Fox', 0, 0, FH, { params: { clip: 'Idle', footLock: true, path: [[2.9, 3.9], [2.9, 3.9]] } });
const still = (x, z, face, clip) => ({ clip, path: [[x, z], [x, z]], face });
const go = (a, b, t0, t1, clip = 'Walk') => ({ clip, path: [a, b], pathT0: t0, walkSpeed: Math.hypot(b[0] - a[0], b[1] - a[1]) / (t1 - t0), footLock: true });
const DIG = [-.4, 3.6], IN = [-.2, 2.55];

// ---------- day / night ----------
const NIGHT = [0, 3, 5, 6, 8, 10, 11];
const nightK = []; for (let i = 0; i < S.length; i++) { const v = NIGHT.includes(i) ? .85 : 0, t = L(i); if (i) nightK.push([t - .25, nightK[nightK.length - 1][1]]); nightK.push([t + .25 * (i > 0), v]); }

const cam = (target, dist, elev, az, o = {}) => ({ target, dist, elev, az, ...o });
const beats = [
  // 1 hook (night): the fox watches the open coop, hens dozing in the yard (eyes)
  { t: 0, add: [coop, ...world, ...hens, farmer, fox, stk('eye1', 'eyes', [2.9, .85, 3.9], .16, { delay: .5 })], modes: { fox: still(2.9, 3.9, -2.3, 'Idle_2_HeadLow') },
    cam: cam([1.6, .4, 2.9], 4.8, .14, 1.0, { zoom: 'in' }) },
  // 2 day: the farmer by the open coop, hens pecking free (no wire)
  { t: L(1), remove: ['eye1'], modes: { fox: still(14, -12, 0, 'Idle') }, add: [stk('pt2', 'point_down', [.85, 2.3, 1.05], .16, { delay: 1.0 })], cam: cam([.6, .7, 1.8], 5.2, .2, .55, { zoom: 'out' }) },
  // 3 morning: one hen missing, loose feathers where she slept (cross)
  { t: L(2), remove: ['pt2', 'hen7'], add: [feath, stk('ring3', 'circle_ring', [.25, .05, 2.05], .45, { delay: .6 }), stk('x3', 'cross', [.25, .75, 2.05], .16, { delay: 1.6, pulse: true })],
    cam: cam([.4, .4, 2.1], 3.0, .3, .7, { zoom: 'in' }) },
  // 4 night: the fox on the road sniffing the air, nose up toward the coop (eyes on the coop)
  { t: L(3), remove: ['ring3', 'x3', 'feath'], modes: { fox: go([4.6, 6.4], [3.0, 4.6], L(3), F(3, .55)) }, add: [stk('eye4', 'eyes', [.2, .9, 2.0], .16, { delay: 1.5 })],
    cam: cam([2.6, .4, 4.2], 3.4, .12, 1.1, { zoom: 'out' }) },
  { t: F(3, .55), modes: { fox: still(3.0, 4.6, -2.4, 'Idle_2_HeadLow') }, cam: cam([2.6, .35, 4.0], 2.8, .1, 1.25, { zoom: 'in' }) },
  // 5 day: wire run built, sides and roof (check)
  { t: L(4), remove: ['eye4'], modes: { fox: still(14, -12, 0, 'Idle') }, add: [...wireA, roof, stk('ok5', 'check', [0, 2.2, 2.1], .2, { delay: 1.8 })], cam: cam([0, .9, 2.1], 6.0, .28, .5, { zoom: 'out' }) },
  // 6 night: the fox digs under the front wire, then is inside (hole + cross)
  { t: L(5), remove: ['ok5'], modes: { fox: still(DIG[0], DIG[1], PI, 'Eating') }, add: [hole, spray('sp6', DIG[0], DIG[1] + .25, 0, [[0, 1]])], cam: cam([-.4, .35, 3.4], 2.8, .2, .3, { zoom: 'in' }) },
  { t: F(5, .6), remove: ['sp6'], modes: { fox: go(DIG, IN, F(5, .6), F(5, .9)) }, add: [stk('x6', 'cross', [-.2, 1.0, 2.6], .18, { delay: .3, pulse: true })], cam: cam([-.3, .4, 2.6], 3.6, .25, -.3, { zoom: 'out' }) },
  // 7 tunnel close-up: fast digging, clods flying (ring on the hole)
  { t: L(6), remove: ['x6'], modes: { fox: still(DIG[0], DIG[1], PI, 'Eating') }, add: [spray('sp7', DIG[0], DIG[1] + .25, 0, [[0, 1]]), stk('ring7', 'circle_ring', [-.4, .05, 3.3], .4, { delay: .8 })],
    cam: cam([-.4, .2, 3.45], 1.8, .12, -.9, { zoom: 'in' }) },
  // 8 day: heavy stones round the run and the wire buried 0.5 m (apron), farmer squats setting a stone (check)
  { t: L(7), remove: ['sp7', 'ring7', 'hole', ...wireA.map(o => o.id)], modes: { fox: still(14, -12, 0, 'Idle') }, add: [...wireB, ...stones, stk('ring8', 'circle_ring', [1.78, .1, 2.3], .5, { delay: 1.0 }), stk('ok8', 'check', [1.9, 1.8, 2.3], .2, { delay: 2.6 })],
    cam: cam([1.2, .4, 2.4], 4.0, .2, 1.05, { zoom: 'out' }) },
  // 9 night: the fox circles the coop and the run
  { t: L(8), remove: ['ring8', 'ok8'], modes: { fox: { clip: 'Walk', circle: [0, 1.2, 3.1, .27, -L(8) * .27 + 1.0] } }, add: [stk('cyc9', 'arrows_cycle', [0, 2.6, 1.5], .3, { delay: 1.0 })],
    cam: cam([0, .4, 1.4], 8.0, .42, .6, { zoom: 'out', spin: .25 }) },
  // 10 day: the farmer mounts a motion flood light by the run (point at the sensor)
  { t: L(9), remove: ['cyc9'], modes: { fox: still(14, -12, 0, 'Idle') }, add: [light, stk('pt10', 'point_down', [LIGHT[0], 2.85, LIGHT[1] + .25], .14, { delay: 1.2 })], cam: cam([LIGHT[0], 1.5, LIGHT[1]], 3.6, .08, .8, { zoom: 'in' }) },
  // 11 night: the fox creeps in, the light flicks on, it startles and gallops away
  { t: L(10), remove: ['pt10'], modes: { fox: go([1.6, 7.2], [.2, 5.0], L(10), F(10, .3)) }, cam: cam([-.4, .5, 4.6], 4.6, .16, .55, { zoom: 'in' }) },
  { t: F(10, .3), modes: { fox: still(.2, 5.0, -2.6, 'Jump_ToIdle') }, add: [stk('wow11', 'face_scream', [.2, 1.0, 5.0], .18, { delay: .1 })], cam: cam([-.2, .5, 4.8], 4.4, .16, .6, { zoom: 'out' }) },
  { t: F(10, .5), remove: ['wow11'], modes: { fox: go([.2, 5.0], [5.5, 9.5], F(10, .5), F(10, .5) + 2.0, 'Gallop') }, cam: cam([1.4, .5, 5.8], 5.4, .16, .5, { zoom: 'out' }) },
  // 12 night: hens asleep on the perch inside the safe run (sleep face)
  { t: L(11), modes: { fox: still(14, -12, 0, 'Idle') }, add: [perch, stk('zz12', 'face_sleep', [-.1, 1.25, 2.1], .18, { delay: 1.0 })], cam: cam([-.1, .65, 2.1], 3.4, .14, -.35, { zoom: 'in' }) },
  // 13 twist (day): the fox with an egg and meat, sniffs and does not eat (thinking face)
  { t: L(12), remove: ['zz12'], modes: { fox: still(CACHE[0] + .45, CACHE[1] + .15, -1.9, 'Idle_2_HeadLow') }, add: [cache, stk('th13', 'face_thinking', [CACHE[0] + .45, .95, CACHE[1] + .15], .17, { delay: 1.0 })],
    cam: cam([CACHE[0] + .2, .25, CACHE[1] + .1], 2.7, .14, .9, { zoom: 'in' }) },
  // 14 it digs, buries it, covers it and trots off (eyes on the mound)
  { t: L(13), remove: ['th13'], modes: { fox: still(CACHE[0] + .45, CACHE[1] + .15, -1.9, 'Eating') }, add: [spray('sp14', CACHE[0] + .75, CACHE[1] + .25, 1.2, [[F(13, .55), 1], [F(13, .56), 0]])],
    cam: cam([CACHE[0] + .2, .25, CACHE[1] + .1], 2.9, .2, 1.2, { zoom: 'out' }) },
  { t: F(13, .75), remove: ['sp14'], modes: { fox: go([CACHE[0] + .45, CACHE[1] + .15], [CACHE[0] + 2.6, CACHE[1] - 2.0], F(13, .75), L(14) + .2) }, add: [stk('eye14', 'eyes', [CACHE[0], .5, CACHE[1]], .14, { delay: .2 })],
    cam: cam([CACHE[0] + .4, .3, CACHE[1]], 3.0, .2, 1.0, { zoom: 'out' }) },
  // 15 CTA: wide slow orbit, horizon mid-frame, farmer waves, thumbs-up
  { t: L(14), remove: ['eye14'], modes: { fox: still(14, -12, 0, 'Idle') }, add: [stk('thumb15', 'thumbs_up', [0, 2.7, 1.5], .28, { delay: .8 })], cam: cam([0, 1.0, 1.5], 9.0, .12, .5, { spin: .4, zoom: 'out' }) },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'تعلب وعشة فراخ',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'village_road', horizon: 'nile', pad: [-8, 8, -9, 6], road: { z: 8.5, w: 4.5 },
    expK: nightK.map(([t, v]) => [t, 1 + .9 * v]), haze: .35, sunElev: 40, sunAz: 30, turbidity: 2.4, birds: 1, motes: 0, clouds: 10, nightK,
    sfxBed: 'wind', sfxBeds: [{ cat: 'ambience', idx: 0, gain: .02 }],
    sfxCalls: [{ cat: 'chicken', idx: 0, times: [L(1) + .5, L(4) + .8], gain: .045 }, { cat: 'chicken', idx: 1, times: [F(5, .7), F(10, .35)], gain: .045 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.cam } })),
};
plan.beats.forEach(b => { delete b.t; delete b.cam; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
