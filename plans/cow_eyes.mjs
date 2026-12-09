// "إنت متخيل إن رسمة عينين على ضهر بقرة ممكن تنقذ حياتها من الأسد؟" (voice-over 2026-12-09, 15 lines, 60.8 s). Copied from plans/horse_goat.mjs.
// Okavango (Botswana) cattle post: dry golden grass pasture at the edge of an acacia-like woodland, daytime. Cast, each keyframed through the story:
// ONE hero cow (animals_pack/Cow 1.4 m) with painted rump eyes (new glb param `eyes`), 5 herd cows, the herder (Farmer), the scientist
// (Adventurer outfit, paint tin + brush = new palm_tool kinds 'pot'/'brush'), and ONE lion: the user-supplied model user_models/lion
// (1.3 m tall, ~2.7 m long), auto-skinned and animated by the procedural gait in renderer/lion_gait.js (Wolf clip names kept).
// v2 fixes: lion moved off the rump sight line in lines 1 and 4, closer camera on line 6, line 13 has the herd walking in, the
// scientist and herder walking the fence (days passing) instead of a still spin.
//  1 hook: rump with painted eyes, the lion crouched behind in the grass     2 herd grazing by the woodland, herder walks behind
//  3 lion bursts from the trees, cows scatter (cross; stops 4 m short)        4 lion crouched watching a cow's back (eyes)
//  5 herder builds the fence side by side (check)                            6 lion circles the fence, slips in through the far gap (cross)
//  7 lion paces outside the fence, patient                                   8 scientist walks in with paint tin and brush (thinking)
//  9 scientist paints the two eyes on the rump (brush on the rump)           10 lion stalks from behind, sees the eyes, freezes
//  11 lion turns, slinks back into the grass (thumbs up)                     12 ambush idea: lion crouched vs cow facing it (small ring)
//  13 days pass: high spin over the herd, eyes appear on every cow (cycle)   14 painted herd grazing safe (check)   15 CTA wide orbit
// Fixes from horse_goat (76): no start fade (renderer style.fadeIn opt-in), gallop/lion wides <= 8 m, stickers near subject centre,
// az jumps between beats kept small, the painting scientist stands beside the rump line, not in front of the eyes.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const PI = Math.PI;
const L = i => i === 0 ? 0 : S[Math.min(i, S.length - 1)].start;
const E = i => i + 1 < S.length ? S[i + 1].start : D;
const F = (i, f) => L(i) + (E(i) - L(i)) * f;
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .18, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const still = (x, z, face, clip, o = {}) => ({ clip, path: [[x, z], [x, z]], face, ...o });
const go = (a, b, t0, t1, clip = 'Walk', o = {}) => ({ clip, path: [a, b], pathT0: t0, walkSpeed: Math.hypot(b[0] - a[0], b[1] - a[1]) / (t1 - t0), footLock: true, ...o });
const cam = (target, dist, elev, az, o = {}) => ({ target, dist, elev, az, ...o });

// ---------- woodland (acacia-like: wide flattened crowns) + bushes, along z = -11 .. -17 ----------
const world = [];
[[-9, -12, 6], [-4.5, -14, 7], [0.5, -12.5, 6.5], [5, -14.5, 7], [9.5, -12, 6], [-13, -15, 7], [13, -15.5, 6.5], [-1.5, -17.5, 7.5], [7, -18, 7], [-7.5, -18.5, 7]].forEach(([x, z, h], i) =>
  world.push(glb('tree' + i, `nature_pack/CommonTree_${1 + i % 5}`, x, z, h, { rotY: i * 1.9, params: { scaleXYZ: [1.7, .8, 1.7], sway: .006, ph: i } })));
[[-6, -10, 1.2], [3, -10.5, 1.1], [7.5, -9.5, 1.0], [-2.5, -10.2, .9], [11, -9, 1.1], [-10.5, -8.8, 1]].forEach(([x, z, h], i) =>
  world.push(glb('bush' + i, i % 2 ? 'nature_pack/Bush_1' : 'ph/shrub_02', x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
const tufts = []; for (let i = 0; i < 30; i++) { const a = i * 2.39, d = 1.5 + (i % 9) * .9; tufts.push(glb('tuft' + i, i % 3 ? 'nature_pack/Grass' : 'nature_pack/Grass_2', Math.cos(a) * d, -3 + Math.sin(a) * d * .9, .5, { rotY: i, params: { sway: .03, ph: i } })); }

// ---------- fence (built in line 5): 4 sides, the north side has a 1.6 m gap (the lion slips in there) ----------
const FS = [[-4, 4.2, 4, 4.2], [4, 4.2, 4, -4], [-4, -4, -4, 4.2], [-4, -4, -.8, -4], [.8, -4, 4, -4]];
const fence = FS.map((s, i) => obj('fence' + i, 'pen_fence', [0, 0, 0], { segs: [s] }));

// ---------- cows: hero cow keyframed through the story; painted eyes keyed by eyes.k ----------
const HC = [0, .4], RUMP_Z = HC[1] - 1.13;
const eyesHero = [[0, 1], [L(1) - .05, 1], [L(1), 0], [F(8, .25), 0], [F(8, .8), 1], [D + 1, 1]];
const cowM = { model: 'animals_pack/Cow' };
const hero = glb('hero', cowM.model, ...HC, 1.4, { params: { clip: 'Eating', footLock: true, path: [HC, HC], eyes: { k: eyesHero, y: .74, size: .2, sep: .11, rz: 1.0 } } });
const HERD = [[-2.4, 1.2, .6], [2.5, .1, -.5], [1.3, 2.9, 2.6], [-1.2, 3.1, -2.2], [2.6, -2.4, 1.2]];
const herd = HERD.map(([x, z, f], i) => glb('cow' + i, cowM.model, x, z, 1.35 + (i % 3) * .04, { params: { clip: 'Eating', offset: i * .37, footLock: true, path: [[x, z], [x, z]],
  eyes: { k: [[0, 0], [F(12, .15 + i * .14), 0], [F(12, .25 + i * .14), 1], [D + 1, 1]], y: .74, size: .19, sep: .11, rz: 1.0 } } }));
const IN = ([x, z]) => { const d = Math.hypot(x, z), k = Math.max(0, d - .9) / d; return [x * k, z * k]; }; // 0.9 m toward the centre (line 13 walk-in)
const herdStill = (face, moved) => Object.fromEntries(HERD.map(([x, z, f], i) => { const [X, Z] = moved ? IN([x, z]) : [x, z]; return ['cow' + i, still(X, Z, moved ? Math.atan2(-x, -z) : face == null ? f : face + (i - 2) * .15, i % 2 ? 'Eating' : 'Idle_Headlow')]; }));
const herdWalkIn = () => Object.fromEntries(HERD.map(([x, z], i) => ['cow' + i, go([x, z], IN([x, z]), L(12) + .3 + i * .25, E(12) - .4, 'Walk', { speed: .8 })]));
const herdScatter = () => Object.fromEntries(HERD.map(([x, z], i) => ['cow' + i, go([x, z], [x * 1.6 + (i - 2) * .8, z + 7], L(2) + .5 + i * .1, E(2), 'Gallop', { speed: .9 })]));

// ---------- the lion (user-supplied model, procedural gait) ----------
const lion = glb('lion', 'user_models/lion', -2.2, -5, 1.3, { params: { clip: 'Idle_2_HeadLow', footLock: true, path: [[-2.2, -5], [-2.2, -5]] } });
const LH = [-40, -40]; // parked out of view
const lionTo = (a, b, t0, t1, clip, o) => go(a, b, t0, t1, clip, o);

// ---------- people ----------
const at = (t, x, z, yaw, pose, gait) => gait ? [t, x, 0, z, yaw, pose, gait] : [t, x, 0, z, yaw, pose];
const AWAY = [30, 0, 30];
const hd = [at(0, ...[AWAY[0], AWAY[2]], 0, 'stand'), at(L(1) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(1), 4.2, 3.4, -2.2, 'stand'), at(E(1) - .1, 1.6, 5.0, -1.7, 'stand', 'walk'),
  at(L(2), AWAY[0], AWAY[2], 0, 'stand'), at(L(4) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(4), -3.4, 4.9, PI / 2, 'pull'), at(F(4, .45), 2.6, 4.9, PI / 2, 'pull', 'walk'), at(F(4, .7), 4.8, 2.2, PI, 'pull', 'walk'), at(E(4) - .1, 4.8, -1.5, PI, 'pull', 'walk'),
  at(L(5), AWAY[0], AWAY[2], 0, 'stand'), at(L(13) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(12), 4.6, 5.2, PI, 'stand'), at(E(12) - .2, 4.6, 1.5, PI, 'stand', 'walk'),
  at(L(13), 4.6, 1.5, -1.6, 'stand'), at(E(13) - .1, 4.6, 1.5, -1.6, 'look'),
  at(L(14), 4.6, 1.5, -1.6, 'stand'), at(L(14) + 1, 4.6, 1.5, -1.6, 'wave'), at(D + 1, 4.6, 1.5, -1.6, 'wave')];
const herder = { id: 'herder', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, seed: 9, link: 'herder', track: hd } };
// scientist paints from the right side of the rump (x +.45), facing -x a little so the eyes stay visible to the camera
const EYE_L = [-.11, 1.04, RUMP_Z], EYE_R = [.11, 1.04, RUMP_Z], SCI = [.72, RUMP_Z - .3];
const sc = [at(0, AWAY[0], AWAY[2] + 4, 0, 'stand'), at(L(7) - .05, AWAY[0], AWAY[2] + 4, 0, 'stand'),
  at(L(7), 3.2, -3.3, -.9, 'stand'), at(E(7) - .1, 1.5, -2.0, -.9, 'stand', 'walk'),
  at(L(8), ...SCI, -1.17, 'stand'), at(E(8) - .1, ...SCI, -1.17, 'stand'),
  at(L(9), AWAY[0], AWAY[2] + 4, 0, 'stand'), at(L(12) - .05, AWAY[0], AWAY[2] + 4, 0, 'stand'),
  at(L(12), 5.4, -3.6, 0, 'stand'), at(E(12) - .2, 5.4, .2, 0, 'stand', 'walk'),
  at(L(13), 5.4, .2, -1.6, 'stand'), at(D + 1, 5.4, .2, -1.6, 'look')];
const paintK = (a, b) => [[0, 0], [a - .25, 0], [a, 1], [b, 1], [b + .25, 0], [D + 1, 0]];
const scientist = { id: 'sci', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Adventurer', height: 1.72, seed: 4, link: 'sci', track: sc,
  reach: [{ s: 'R', pt: EYE_L, k: paintK(F(8, .22), F(8, .5)) }, { s: 'R', pt: EYE_R, k: paintK(F(8, .55), F(8, .85)) }] } };
const sciOn = [[0, 0], [L(7) - .05, 0], [L(7), 1], [E(8) - .05, 1], [E(8), 0], [L(12) - .05, 0], [L(12), 1], [E(12) - .05, 1], [E(12), 0], [D + 1, 0]];
const brush = obj('brush', 'palm_tool', [0, 0, 0], { kind: 'brush', carryBy: 'sci', hand: 'R', showK: sciOn, rx: 1.2 });
const pot = obj('pot', 'palm_tool', [0, 0, 0], { kind: 'pot', carryBy: 'sci', hand: 'L', showK: sciOn });

const lionHide = still(...LH, 0, 'Idle');
const beats = [
  // 1 hook: low behind-right of the hero cow, painted eyes on the rump, the lion crouched in the grass behind
  { t: 0, add: [...world, ...tufts, hero, ...herd, lion, herder, scientist, brush, pot], modes: { ...herdStill(), hero: still(...HC, 0, 'Eating'), lion: still(-1.6, -5.0, .36, 'Idle_2_HeadLow') },
    cam: cam([-.6, .8, -2.6], 7.5, .12, PI + .2, { zoom: 'in' }) },
  // 2 herd grazing by the woodland, the herder walks behind them
  { t: L(1), modes: { lion: lionHide }, cam: cam([0, 1.1, .5], 9.5, .16, .35, { zoom: 'out', spin: .05 }) },
  // 3 the lion bursts out of the trees, the cows scatter; the lion stops 4 m short (no contact)
  { t: L(2), modes: { lion: lionTo([-1.5, -11], [-.6, -4.2], L(2), F(2, .75), 'Gallop', { speed: 1 }), ...herdScatter(), hero: go(HC, [.4, 6], L(2) + .4, E(2), 'Gallop', { speed: .9 }) },
    add: [stk('x3', 'cross', [-.8, 1.9, -4.6], .18, { delay: 1.4, pulse: true })], cam: cam([-.5, 1.0, -3.5], 7.8, .14, .45, { zoom: 'in' }) },
  { t: F(2, .75), modes: { lion: still(-.6, -4.2, 0, 'Idle_2') } },
  // 4 the lion crouched in the grass, watching a cow's back (over the lion's shoulder)
  { t: L(3), remove: ['x3'], modes: { ...herdStill(), hero: still(...HC, 0, 'Eating'), lion: still(-.8, -4.6, .2, 'Idle_2_HeadLow') },
    add: [stk('ey4', 'eyes', [-.8, 1.55, -4.5], .12, { delay: .6 })], cam: cam([-.6, .8, -2.6], 7.0, .1, PI - .15, { zoom: 'in' }) },
  // 5 the herder builds the fence around the pasture, side by side (check)
  { t: L(4), remove: ['ey4'], modes: { lion: lionHide }, add: [fence[0], stk('ok5', 'check', [0, 2.6, .5], .17, { delay: 2.4 })], cam: cam([0, .9, .5], 10.5, .32, .55, { zoom: 'out' }) },
  { t: F(4, .3), add: [fence[1]] }, { t: F(4, .55), add: [fence[2]] }, { t: F(4, .75), add: [fence[3], fence[4]] },
  // 6 the lion circles the fence and slips in through the far gap (cross)
  { t: L(5), remove: ['ok5'], modes: { lion: { clip: 'Walk', circle: [0, 0, 6.0, -.5, 1.2], speed: 1 } }, cam: cam([0, .6, -2], 11.5, .48, .4, { spin: .06 }) },
  { t: F(5, .72), modes: { lion: lionTo([0, -6.2], [0, -2.8], F(5, .72), E(5), 'Walk') }, add: [stk('x6', 'cross', [0, 1.9, -3.0], .17, { delay: .3, pulse: true })] },
  // 7 the patient lion paces back and forth outside the north fence (side view)
  { t: L(6), remove: ['x6'], modes: { lion: { clip: 'Walk', path: [[-1.8, -6], [1.8, -6]], pathT0: L(6), walkSpeed: 1.2, footLock: true } }, cam: cam([0, .8, -6], 8, .12, PI - .25, { zoom: 'in', spin: .04 }) },
  // 8 the scientist walks in with the paint tin and brush (thinking)
  { t: L(7), modes: { lion: lionHide }, add: [stk('th8', 'face_thinking', [2.6, 2.25, -2.2], .15, { delay: 1.2 })], cam: cam([1.8, 1.1, -2.0], 2.8, .1, .9, { zoom: 'out' }) },
  // 9 close: the scientist paints the two eyes on the rump, brush on the hide
  { t: L(8), remove: ['th8'], cam: cam([.3, 1.05, RUMP_Z - .1], 3.6, .08, PI + .3, { zoom: 'in' }) },
  // 10 the lion stalks in from behind, sees the eyes, freezes
  { t: L(9), modes: { lion: lionTo([-2.5, -8.5], [-.3, -4.3], L(9), F(9, .65), 'Walk', { speed: .7 }) }, cam: cam([-.28, .9, -2.65], 7.5, .1, PI - .42, { zoom: 'out' }) },
  { t: F(9, .65), modes: { lion: still(-.3, -4.3, 0, 'Idle_2', { speed: .2 }) }, add: [stk('wow10', 'face_wow', [-.3, 1.9, -4.3], .14, { delay: .1 })] },
  // 11 the lion turns and slinks back into the grass (thumbs up)
  { t: L(10), remove: ['wow10'], modes: { lion: lionTo([-.3, -4.3], [-2.6, -11], L(10) + .2, E(10), 'Walk', { speed: .9 }) },
    add: [stk('ok11', 'thumbs_up', [-.2, 2.3, -2.5], .17, { delay: 1.6 })], cam: cam([-.6, 1.0, -3.5], 7.6, .16, .6, { zoom: 'in' }) },
  // 12 ambush idea: the lion crouched in the grass, a cow turned to face it (small ring on the cow's eyes)
  { t: L(11), remove: ['ok11'], modes: { hero: still(...HC, PI, 'Idle'), lion: still(.1, -3.4, 0, 'Idle_2_HeadLow') },
    add: [stk('rg12', 'circle_ring', [0, 1.3, -.8], .15, { delay: .8 })], cam: cam([0, .8, -1.6], 10, .1, 2.07, { zoom: 'out' }) },
  // 13 days pass: high slow spin over the herd, eyes appear on every cow one by one (cycle arrows)
  { t: L(12), remove: ['rg12'], modes: { hero: still(...HC, 0, 'Eating'), lion: lionHide, ...herdWalkIn() }, add: [stk('cy13', 'arrows_cycle', [0, 2.9, .3], .2, { delay: .4 })], cam: cam([.8, .6, .5], 10, .5, 1.6, { spin: .3 }) },
  // 14 the painted herd grazing safe, seen from behind (rumps with eyes) (check)
  { t: L(13), remove: ['cy13'], modes: herdStill(0, true), add: [stk('ok14', 'check', [0, 2.5, .5], .18, { delay: 1.2 })], cam: cam([0, 1.0, .6], 8.0, .3, PI - .3, { zoom: 'in' }) },
  // 15 CTA: wide slow orbit, horizon mid-frame
  { t: L(14), remove: ['ok14'], add: [stk('th15', 'thumbs_up', [0, 2.8, .5], .2, { delay: .8 })], cam: cam([0, 1.2, 0], 12.5, .06, .3, { spin: .3, zoom: 'out' }) },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'عيون على ضهر البقرة',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'savanna', cover: true, coverTint: 'dry', pad: [-14, 14, -19, 10],
    haze: .35, sunElev: 48, sunAz: 30, turbidity: 3.2, birds: 1, motes: 0, clouds: 6,
    sfxBed: 'wind', sfxBeds: [{ cat: 'bird', idx: 0, gain: .02 }],
    sfxCalls: [{ cat: 'cow', idx: 0, times: [L(1) + .6, L(13) + .8], gain: .05 }, { cat: 'cow', idx: 3, times: [L(2) + .8], gain: .045 }, { cat: 'cow', idx: 5, times: [F(12, .5)], gain: .04 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...(b.cam || beats.slice(0, i).reverse().find(x => x.cam).cam) } })),
};
plan.beats.forEach(b => { delete b.t; delete b.cam; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.map(b => `${b.start.toFixed(2)}-${b.end.toFixed(2)} (${(b.end - b.start).toFixed(2)})`).join(' | '));
