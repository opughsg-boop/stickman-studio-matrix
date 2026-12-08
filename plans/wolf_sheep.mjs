// "إنت متخيل إن حيوان ممكن يخطف خروف من وسط القطيع والراعي واقف؟" (voice-over 2026-12-08, 15 lines, 56.9 s). Copied from plans/fox_coop.mjs.
// Delta village pasture by the road, day and moonlit night: a flock of 8 Egyptian sheep (0.9 m) + a lamb (0.6 m), the shepherd (1.75 m),
// ONE wolf (animals_pack/Wolf, ~0.8 m shoulder), ONE big guard dog (Husky at .75 m) and ONE donkey (1.3 m), each keyframed through the story.
//  1 hook: wolf lurking at the edge, flock grazing, shepherd watching (eyes)   2 open pasture by day, flock grazing (point)
//  3 the wolf charges, the lamb runs, both off frame (cross)                    4 one sheep strays, the wolf waits head-low (eyes)
//  5 dusk: pen built, the flock walks in, the shepherd closes the gate (check)  6 night: the wolf clears the 1.2 m fence (hop arc, cross)
//  7 close on the legs and the jump arc (small ring)                            8 day: the fence raised with wire on top (check)
//  9 night: the wolf circles the pen (circle path)                              10 big guard dog lying among the sheep
//  11 night: dog sniffs, barks (Attack), gallops out of the gate, wolf flees     12 sheep asleep (lie), calm (sleep face)
//  13 twist: a donkey in the pasture (thinking face)                            14 donkey charges, kicks (Attack_Kick), wolf flees (thumbs up)
//  15 CTA: wide slow orbit, horizon mid-frame
// Step up vs fox_coop: motion - hop arc mode for real jumps over a fence, three keyframed animals interacting (dog chase, donkey kick);
// camera - side-on jump framing, chase follows; graphics - wire top on the pen, gate that swings; lighting - env.moon (deep blue moon key +
// blue fill + bright blue sky, no exposure lift), 1 s night ramps inside camera moves; realism - real sizes (wolf .8 m shoulder, sheep .9,
// pen rails 1.15 m, raised fence ~2 m, donkey 1.3 m).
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

// ---------- pen x -2.5..2.5, z -2..2, gate in the front side x .6..1.8 at z 2 ----------
const segs = [[-2.5, -2, 2.5, -2], [-2.5, -2, -2.5, 2], [2.5, -2, 2.5, 2], [-2.5, 2, .6, 2], [1.8, 2, 2.5, 2]];
const fence = obj('fence', 'pen_fence', [0, 0, 0], { segs });
const gate = obj('gate', 'pen_gate', [.6, 0, 2], { w: 1.2, swing: 1.4, openK: [[0, 1], [F(4, .55), 1], [F(4, .8), 0], [L(10) + .3, 0], [L(10) + .9, 1], [L(11) - .2, 1], [L(11) + .6, 0]] });
const wires = segs.map((s, i) => { const w = obj('wr' + i, 'wire_mesh', [0, 1.2, 0], { seg: s, h: .8, showBuried: false }); return w; });
const floor = obj('pfloor', 'pen_floor', [0, 0, 0], { w: 5.4, d: 4.4 });
const world = [];
[[-8.5, -5.5, 8.5, 1], [-7.5, 2.0, 9.5, 2], [7.8, -6, 9, 3], [8.5, 1.0, 8, 1], [-3.5, -8, 9, 2], [4.5, -8.8, 8.5, 3]].forEach(([x, z, h, k], i) =>
  world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-3.6, -3.2, .8, 'ph/shrub_02'], [3.8, -3.4, .8, 'ph/shrub_01'], [-6.4, -2.4, .7, 'ph/shrub_03'], [5.6, -4.6, .65, 'ph/shrub_01']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));

// ---------- sheep: day spots (wider pasture), pen spots ----------
const PEN = [[-1.6, -1.2], [-.5, -1.4], [.6, -1.1], [1.6, -1.3], [-1.4, .2], [-.3, .5], [1.0, .3], [1.7, 1.1]];
const DAY = PEN.map(([x, z]) => [x * 1.35, z * 1.3]);
const STRAY = [4.4, -1.6];
const sheep = PEN.map(([px, pz], i) => { const [dx, dz] = DAY[i], y0 = i * .8;
  const k = [[0, dx, dz, i % 3 ? 'graze' : 'idle', y0], [L(2) - .1, dx, dz, 'graze'], [F(2, .25), dx, dz, 'back'], [F(2, .6), dx, dz, 'scan'], [L(3) - .1, dx, dz, 'idle']];
  if (i === 3) k.push([L(3) + .2, dx, dz, 'idle'], [F(3, .5), STRAY[0], STRAY[1], 'graze'], [L(4) - .05, STRAY[0], STRAY[1], 'graze']);
  else k.push([L(3) + .3, dx, dz, 'graze'], [L(4) - .05, dx, dz, 'graze']);
  k.push([F(4, .1), i === 3 ? STRAY[0] : dx, i === 3 ? STRAY[1] : dz, 'idle'], [F(4, .5), px, pz, 'idle'], [F(4, .55), px, pz, 'scan'], [L(6), px, pz, 'scan'],
    [L(7), px, pz, 'graze'], [L(8), px, pz, 'idle'], [L(8) + .5, px, pz, 'scan'], [L(9), px, pz, 'graze'], [L(10), px, pz, 'watch', null, { look: [3, 5] }],
    [L(11), px, pz, 'idle'], [L(11) + .4 + i * .15, px, pz, 'lie'], [L(12) - .1, px, pz, 'lie'], [L(12), px, pz, 'idle'], [L(12) + .4, px, pz, 'graze'], [D + 1, px, pz, 'graze']);
  return { id: 'sh' + i, type: 'sheep', pos: [0, 0, 0], anim: 'none', params: { height: .9, seed: 2 + i, link: 'sh' + i, track: k } }; });
const LAMB0 = [3.0, 1.6], LAMB1 = [9.5, 6.5];
const lamb = { id: 'lamb', type: 'sheep', pos: [0, 0, 0], anim: 'none', params: { height: .6, seed: 11, link: 'lamb', track: [[0, ...LAMB0, 'graze', 1.2], [F(2, .2), ...LAMB0, 'back'], [F(2, .3), ...LAMB0, 'idle'], [F(2, .85), ...LAMB1, 'idle'], [D + 1, ...LAMB1, 'idle']] } };

// ---------- shepherd (rig track [t, x, y, z, yaw, pose, gait]) ----------
const AWAY = [12, 0, -10];
const at = (t, x, z, yaw, pose, gait) => gait ? [t, x, 0, z, yaw, pose, gait] : [t, x, 0, z, yaw, pose];
const SH = [3.6, 3.4];
const shepK = [at(0, SH[0], SH[1], -2.6, 'stand'), at(L(1) + 1, SH[0], SH[1], -2.6, 'point'), at(L(2) - .1, SH[0], SH[1], -2.6, 'point'), at(L(2), SH[0], SH[1], -2.2, 'stand'),
  at(F(2, .3), SH[0], SH[1], -2.0, 'point'), at(L(3) - .1, SH[0], SH[1], -2.0, 'point'), at(L(3), AWAY[0], AWAY[2], 0, 'stand'), at(L(4) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(4), 1.2, 3.4, PI, 'stand'), at(F(4, .5), 1.2, 3.4, PI, 'stand'), at(F(4, .55), 1.2, 2.55, PI, 'pushGate'), at(F(4, .85), 1.2, 2.55, PI, 'pushGate'), at(L(5) - .1, 1.2, 2.55, PI, 'leanGate'),
  at(L(5), AWAY[0], AWAY[2], 0, 'stand'), at(L(7) - .05, AWAY[0], AWAY[2], 0, 'stand'), at(L(7), 3.2, 1.0, -PI / 2, 'stand'), at(L(7) + 1, 3.2, 1.0, -PI / 2, 'point'), at(L(8) - .1, 3.2, 1.0, -PI / 2, 'point'),
  at(L(8), AWAY[0], AWAY[2], 0, 'stand'), at(L(14) - .05, AWAY[0], AWAY[2], 0, 'stand'), at(L(14), 3.4, 2.8, -.7, 'stand'), at(L(14) + 1.2, 3.4, 2.8, -.7, 'wave'), at(D + 1, 3.4, 2.8, -.7, 'wave')];
const shepherd = { id: 'shep', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, seed: 7, link: 'shep', track: shepK } };

// ---------- the animals: one instance each, keyframed with modes ----------
const OFF = [16, -14];
const wolf = glb('wolf', 'animals_pack/Wolf', 0, 0, .95, { params: { clip: 'Idle', footLock: true, path: [[7, -3.5], [7, -3.5]] } });
const dog = glb('dog', 'animals_pack/Husky', 0, 0, .75, { params: { clip: 'Idle', footLock: true, path: [OFF, OFF] } });
const donkey = glb('donkey', 'animals_pack/Donkey', 0, 0, 1.3, { params: { clip: 'Idle', footLock: true, path: [[-17, 14], [-17, 14]] } });
const still = (x, z, face, clip) => ({ clip, path: [[x, z], [x, z]], face });
const go = (a, b, t0, t1, clip = 'Walk', o = {}) => ({ clip, path: [a, b], pathT0: t0, walkSpeed: Math.hypot(b[0] - a[0], b[1] - a[1]) / (t1 - t0), footLock: true, ...o });
const LURK = [5.4, -2.8], JA = [-4.6, -.4], JB = [-.9, -.2], DOGP = [.15, -.4], GATEO = [1.2, 3.0], DK = [-4.4, 3.6], WK = [-6.6, 4.8];

// ---------- day / night: 1 s ramps centred on the line boundaries (inside the camEase move) ----------
const NV = { 4: .6, 5: 1, 6: 1, 8: 1, 10: 1, 11: 1 };
const nightK = [[0, 0]]; for (let i = 1; i < S.length; i++) { const a = NV[i - 1] || 0, b = NV[i] || 0; if (a === b) continue; nightK.push([L(i) - .5, a], [L(i) + .5, b]); }

const cam = (target, dist, elev, az, o = {}) => ({ target, dist, elev, az, ...o });
const beats = [
  // 1 hook: wolf lurking at the edge, flock grazing, shepherd watching (eyes over the wolf, small)
  { t: 0, add: [floor, ...world, ...sheep, lamb, shepherd, wolf, dog, donkey, stk('eye1', 'eyes', [LURK[0], 1.3, LURK[1]], .16, { delay: .6 })],
    modes: { wolf: still(...LURK, -1.9, 'Idle_2_HeadLow') }, cam: cam([2.4, .5, -1.0], 8.4, .14, .95, { zoom: 'in' }) },
  // 2 open pasture by day, the flock grazing free (point at the flock)
  { t: L(1), remove: ['eye1'], modes: { wolf: still(...OFF, 0, 'Idle') }, add: [stk('pt2', 'point_down', [0, 1.6, 0], .16, { delay: 1.0 })], cam: cam([0, .5, 0], 7.0, .26, .4, { zoom: 'out', spin: .1 }) },
  // 3 the wolf charges, grabs at the lamb that bolts, both run off (cross)
  { t: L(2), remove: ['pt2'], modes: { wolf: go([9.5, -3], [LAMB0[0] + .6, LAMB0[1] - .3], L(2), F(2, .3), 'Gallop') }, cam: cam([4.5, .5, 1.2], 7.2, .16, .9, { zoom: 'in' }) },
  { t: F(2, .3), modes: { wolf: go([LAMB0[0] + .6, LAMB0[1] - .3], [LAMB1[0] + .3, LAMB1[1] - .6], F(2, .3), F(2, .88), 'Gallop') }, add: [stk('x3', 'cross', [5.5, 1.5, 3.8], .18, { delay: .3, pulse: true })],
    cam: cam([5.5, .5, 3.4], 7.4, .16, .7, { zoom: 'out' }) },
  // 4 one sheep strays, the wolf waits head-low (eyes over the stray)
  { t: L(3), remove: ['x3', 'lamb'], modes: { wolf: still(7.6, -4.6, -.9, 'Idle_2_HeadLow') }, add: [stk('eye4', 'eyes', [STRAY[0], 1.35, STRAY[1]], .15, { delay: 1.6 })],
    cam: cam([5.6, .5, -2.6], 6.6, .16, .55, { zoom: 'in' }) },
  // 5 dusk: the pen built, the flock walks in, the shepherd swings the gate shut (check)
  { t: L(4), remove: ['eye4'], modes: { wolf: still(...OFF, 0, 'Idle') }, add: [fence, gate, stk('ok5', 'check', [1.2, 2.1, 2.0], .18, { delay: 2.4 })], cam: cam([.4, .6, .6], 7.4, .24, .95, { zoom: 'out' }) },
  // 6 night: the wolf gallops and clears the side fence (hop arc), lands inside (cross)
  { t: L(5), remove: ['ok5'], modes: { wolf: go([-8.6, -.6], JA, L(5), F(5, .4), 'Gallop') }, cam: cam([-3.4, .6, -.3], 6.4, .12, -.35, { zoom: 'in' }) },
  { t: F(5, .4), modes: { wolf: go(JA, JB, F(5, .4), F(5, .75), 'Gallop', { hop: [F(5, .42), F(5, .68), 1.45] }) }, add: [stk('x6', 'cross', [-1.6, 1.7, -.2], .17, { delay: .6, pulse: true })],
    cam: cam([-3.0, .8, -.3], 6.0, .12, -.35) },
  { t: F(5, .75), modes: { wolf: still(...JB, PI / 2, 'Idle') } },
  // 7 close: the jump replayed side-on, a small ring round the hind legs at take-off
  { t: L(6), remove: ['x6'], modes: { wolf: go([-6.2, -.4], [-2.6, -.3], L(6), F(6, .38), 'Gallop', { speed: .8 }) }, cam: cam([-3.4, .7, -.3], 4.6, .06, -.45, { zoom: 'in' }) },
  { t: F(6, .38), modes: { wolf: go([-2.6, -.3], [.2, -.2], F(6, .38), F(6, .8), 'Gallop', { speed: .7, hop: [F(6, .4), F(6, .72), 1.45] }) },
    add: [stk('ring7', 'circle_ring', [-2.75, .35, -.3], .22, { delay: 0 })], cam: cam([-2.9, .9, -.3], 4.8, .06, -.45) },
  { t: F(6, .8), remove: ['ring7'], modes: { wolf: still(.2, -.2, PI / 2, 'Idle') } },
  // 8 day: the fence raised with wire on top (check)
  { t: L(7), modes: { wolf: still(...OFF, 0, 'Idle') }, add: [...wires, stk('ok8', 'check', [0, 2.6, 2.0], .2, { delay: 2.2 })], cam: cam([0, 1.0, 0], 7.6, .22, .6, { zoom: 'out' }) },
  // 9 night: the wolf circles the pen
  { t: L(8), remove: ['ok8'], modes: { wolf: { clip: 'Walk', circle: [0, 0, 4.0, .32, -L(8) * .32 + 2.2] } }, add: [stk('cyc9', 'arrows_cycle', [0, 3.0, 0], .3, { delay: 1.0 })],
    cam: cam([0, .4, 0], 10.0, .4, .55, { zoom: 'out', spin: .2 }) },
  // 10 the big guard dog lying among the sheep (head low, resting)
  { t: L(9), remove: ['cyc9'], modes: { wolf: still(...OFF, 0, 'Idle'), dog: still(...DOGP, .6, 'Idle_2_HeadLow') }, add: [stk('pt10', 'point_down', [DOGP[0], 1.3, DOGP[1]], .14, { delay: 1.2 })],
    cam: cam([DOGP[0], .4, DOGP[1]], 4.6, .58, .3, { zoom: 'in' }) },
  // 11 night: the wolf comes near, the dog sniffs, barks (Attack), runs out of the gate and chases it off
  { t: L(10), remove: ['pt10'], modes: { wolf: go([7.5, 1.0], [3.8, 3.6], L(10), F(10, .35)), dog: still(...DOGP, .5, 'Idle_2_HeadLow') }, cam: cam([1.8, .5, 2.4], 6.8, .16, .7, { zoom: 'in' }) },
  { t: F(10, .25), modes: { dog: still(...DOGP, .55, 'Attack') }, add: [stk('wow11', 'face_scream', [3.8, 1.5, 3.6], .16, { delay: .4 })] },
  { t: F(10, .42), remove: ['wow11'], modes: { dog: go(DOGP, GATEO, F(10, .42), F(10, .62), 'Gallop'), wolf: go([3.8, 3.6], [10.5, -2.4], F(10, .45), F(10, .45) + 2.6, 'Gallop') },
    cam: cam([4.4, .5, 1.6], 8.0, .18, .75, { zoom: 'out' }) },
  { t: F(10, .62), modes: { dog: go(GATEO, [8.6, .4], F(10, .62), F(10, .62) + 2.2, 'Gallop') } },
  // 12 night: the sheep asleep, the dog back among them (sleep face)
  { t: L(11), modes: { wolf: still(...OFF, 0, 'Idle'), dog: still(...DOGP, .6, 'Idle_2_HeadLow') }, add: [stk('zz12', 'face_sleep', [0, 1.5, 0], .18, { delay: 1.2 })], cam: cam([0, .4, -.2], 5.8, .52, .4, { zoom: 'in' }) },
  // 13 twist (day): a donkey grazing in the pasture beside the pen (thinking face)
  { t: L(12), remove: ['zz12'], modes: { donkey: still(...DK, .9, 'Idle_Headlow') }, add: [stk('th13', 'face_thinking', [DK[0], 2.0, DK[1]], .17, { delay: 1.0 })], cam: cam([DK[0] + .3, .7, DK[1]], 5.0, .12, .8, { zoom: 'in' }) },
  // 14 the wolf creeps in, the donkey charges, turns and kicks (Attack_Kick), the wolf flees (thumbs up)
  { t: L(13), remove: ['th13'], modes: { wolf: go([-10.5, 7.2], WK, L(13), F(13, .3)), donkey: still(...DK, -1.0, 'Idle') }, cam: cam([-5.6, .6, 4.2], 6.4, .14, .5, { zoom: 'out' }) },
  { t: F(13, .3), modes: { wolf: still(...WK, 2.2, 'Idle_2_HeadLow'), donkey: go(DK, [-5.2, 4.1], F(13, .3), F(13, .5), 'Gallop') } },
  { t: F(13, .5), modes: { donkey: still(-5.2, 4.1, 2.1, 'Attack_Kick'), wolf: still(...WK, 2.2, 'Idle_HitReact_Left') } },
  { t: F(13, .72), modes: { wolf: go(WK, [-13, 9.5], F(13, .72), F(13, .72) + 2.2, 'Gallop'), donkey: still(-5.2, 4.1, -1.0, 'Idle') }, add: [stk('thumb14', 'thumbs_up', [-5.2, 2.2, 4.1], .2, { delay: .3 })],
    cam: cam([-6.4, .6, 4.8], 7.0, .14, .45, { zoom: 'out' }) },
  // 15 CTA: wide slow orbit, horizon mid-frame
  { t: L(14), remove: ['thumb14'], modes: { wolf: still(...OFF, 0, 'Idle'), donkey: still(-4.6, 3.4, .8, 'Eating'), dog: still(...DOGP, .6, 'Idle') }, cam: cam([-1, 1.0, 1], 11.0, .1, .5, { spin: .35, zoom: 'out' }) },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'ديب وقطيع غنم',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'village_road', horizon: 'nile', pad: [-9, 9, -9, 6.5], road: { z: 14, w: 4.5 },
    haze: .35, sunElev: 40, sunAz: 30, turbidity: 2.4, birds: 1, motes: 0, clouds: 10, nightK, moon: { key: 3.2, fill: .8, sky: .36 },
    sfxBed: 'wind', sfxBeds: [{ cat: 'ambience', idx: 0, gain: .02 }],
    sfxCalls: [{ cat: 'sheep', idx: 0, times: [L(1) + .6, F(2, .25), L(11) + .5], gain: .045 }, { cat: 'sheep', idx: 1, times: [F(4, .4)], gain: .04 },
      { cat: 'dog', idx: 0, times: [F(10, .27), F(10, .38)], gain: .05 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...(b.cam || beats.slice(0, i).reverse().find(x => x.cam).cam) } })),
};
plan.beats.forEach(b => { delete b.t; delete b.cam; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
