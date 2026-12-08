// "إنت متخيل إن حصان ممكن يكسر الحيطة برجله وهو واقف مكانه؟" (voice-over 2026-12-08, 15 lines, 53.5 s). Copied from plans/wolf_sheep.mjs.
// Village road by the Nile, daytime only: an open-front 3.6 x 3.6 m wooden box stall (new asset horse_stall: front open, no wall or rail
// between the camera and the horse), a paddock field beside it, ONE horse (animals_pack/Horse, 1.6 m at the withers), ONE goat
// (sheep walker goat:true, 0.7 m) and the owner (1.75 m), each keyframed through the whole story.
//  1 hook: the horse kicks the left wall (Attack_Kick), the loose plank shakes, dust puffs   2 the owner swings the door shut, horse inside
//  3 low on the legs: kicks again, flinches, limps (cross)    4 memory: the horse gallops free across the open field (sparkles)
//  5 smooth wood lining grows panel by panel (check)          6 bored horse, head low over the door, outside view (sleep face)
//  7 paddock fenced, the door opens, the horse gallops out (check)    8 close: the horse crib-bites the door top board, notches + chips (cross)
//  9 grazing in the field (herb)                              10 hay net + hay pile + red ball toy, the horse eats the hay (check)
//  11 alone: paces, stops, neighs at the door (eyes)          12 the owner walks up, the goat hidden right behind him (question)
//  13 tease: hold on the door, it starts to open (wow)        14 reveal: the goat walks in, the horse lowers its head, the goat lies by it (love)
//  15 CTA: wide slow orbit, horizon mid-frame (thumbs up)
// Fixes from wolf_sheep/fox_coop (score 68): subjects framed by camera targets on the subject itself (hook = stall interior, line 4 = horse on a
// path along the view axis), first frame is the scene (no fade), stickers removed at the end of their action, no fence rails in foreground
// (paddock fence only on the far sides, stall front open), every beat >= 1.2 s, consecutive beats alternate inside/outside/field views.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const PI = Math.PI;
const L = i => i === 0 ? 0 : S[Math.min(i, S.length - 1)].start;
const E = i => i + 1 < S.length ? S[i + 1].start : D;
const F = (i, f) => L(i) + (E(i) - L(i)) * f;
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });

// ---------- kicks: Attack_Kick runs on the global clock (1.0 s loop); hooves hit the wall at ~.45 s into each loop ----------
const kickTimes = (a, b) => { const k = []; for (let t = Math.ceil(a - .45) + .45; t < b; t += 1) if (t >= a) k.push(+t.toFixed(2)); return k; };
const KICK1 = [.3, L(1) - .2], KICK3 = [L(2) + .1, F(2, .48)];
const doorK = [[0, 0], [L(1) - .3, 0], [L(1) - .05, 1], [F(1, .25), 1], [F(1, .7), 0], [L(6) - .5, 0], [L(6) - .05, 1], [E(6) - .3, 1], [E(6) + .1, 0], [F(12, .5), 0], [F(12, .95), 1], [D + 1, 1]];
const stall = obj('stall', 'horse_stall', [0, 0, 0], { kicks: [...kickTimes(...KICK1), ...kickTimes(...KICK3)], kickZ: -.3, openK: doorK,
  padK: [[0, 0], [F(4, .12), 0], [F(4, .7), 1], [D + 1, 1]], biteK: [[0, 0], [F(7, .1), 0], [F(7, .9), 1], [D + 1, 1]], toyK: [[0, 0], [L(9) + .3, 0], [L(9) + .35, 1], [D + 1, 1]] });
const hay = obj('hay', 'hay_pile', [-1.3, 0, -.25], { r: .45, h: .28, count: 700 });
const PAD_SEGS = [[3.5, -8], [13.5, -8]], PAD2 = [[13.5, -8], [13.5, 3]], PAD3 = [[3.5, -8], [3.5, -2.2]];
const paddock = obj('paddock', 'pen_fence', [0, 0, 0], { segs: [[...PAD_SEGS[0], ...PAD_SEGS[1]], [...PAD2[0], ...PAD2[1]], [...PAD3[0], ...PAD3[1]]] });
const world = [];
[[-7.5, -6.5, 8.5, 1], [-8, 3.0, 9.5, 2], [16, -10, 9, 3], [-3.5, -9, 9, 2], [6, -12, 8.5, 1], [11, -12.5, 9.5, 4], [17, 1, 8, 2]].forEach(([x, z, h, k], i) =>
  world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-3.2, -3.0, .8, 'ph/shrub_02'], [-4.6, 1.2, .7, 'ph/shrub_03'], [14.5, -4, .8, 'ph/shrub_01']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
// grass tufts in the field (the horse grazes them in line 9)
const tufts = []; for (let i = 0; i < 22; i++) { const a = i * 2.39, d = 1 + (i % 7) * .75; tufts.push(glb('tuft' + i, i % 3 ? 'nature_pack/Grass' : 'nature_pack/Grass_2', 8 + Math.cos(a) * d, -2.6 + Math.sin(a) * d * .8, .35, { rotY: i, params: { sway: .03, ph: i } })); }

// ---------- owner (rig track [t, x, y, z, yaw, pose, gait]) ----------
const AWAY = [14, 0, 12];
const at = (t, x, z, yaw, pose, gait) => gait ? [t, x, 0, z, yaw, pose, gait] : [t, x, 0, z, yaw, pose];
const own = [at(0, AWAY[0], AWAY[2], 0, 'stand'), at(L(1) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(1), 3.1, 1.85, PI, 'stand'), at(F(1, .25), 3.1, 1.85, PI, 'pushGate'), at(F(1, .7), 2.3, 1.0, -2.5, 'pushGate', 'walk'), at(E(1) - .1, 2.3, 1.0, -2.5, 'leanGate'),
  at(L(2), AWAY[0], AWAY[2], 0, 'stand'), at(L(6) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(6), 3.5, 2.5, -2.4, 'stand'), at(F(6, .3), 3.5, 2.5, -2.0, 'point'), at(E(6) - .1, 3.5, 2.5, -2.0, 'point'),
  at(L(7), AWAY[0], AWAY[2], 0, 'stand'), at(L(11) - .05, AWAY[0], AWAY[2], 0, 'stand'),
  at(L(11), 4.6, -2.6, -.5, 'stand'), at(F(11, .9), 3.3, -.2, -.5, 'stand', 'walk'), at(E(11) - .1, 3.3, -.2, -.5, 'stand'),
  at(L(12), 2.6, 2.0, -2.6, 'stand'), at(F(12, .5), 2.6, 2.0, -2.6, 'pushGate'), at(E(12) - .1, 2.6, 2.0, -2.6, 'pushGate'),
  at(L(13), 3.3, 2.1, -2.0, 'stand'), at(E(13) - .1, 3.3, 2.1, -2.0, 'stand'),
  at(L(14), 3.6, 2.6, -.6, 'stand'), at(L(14) + 1, 3.6, 2.6, -.6, 'wave'), at(D + 1, 3.6, 2.6, -.6, 'wave')];
const owner = { id: 'owner', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, seed: 9, link: 'owner', track: own } };

// ---------- goat (sheep walker keys [t, x, z, act, yaw]); hidden far away until line 12 ----------
const GH = [-30, -30];
const gk = [[0, ...GH, 'idle', 0], [L(11) - .1, ...GH, 'idle', 0], [L(11) - .04, 5.08, -3.48, 'idle', -.5], [F(11, .9), 3.78, -1.08, 'idle', -.5], [E(11) - .1, 3.78, -1.08, 'idle', -.5],
  [L(12), 2.8, -1.4, 'idle', 0], [E(12) - .1, 2.8, -1.4, 'graze', 0], [E(12) - .04, 3.4, .8, 'idle', -PI / 2], [F(13, .35), 1.2, .8, 'idle', -PI / 2],
  [F(13, .5), .55, .45, 'idle', -1.6], [F(13, .62), .55, .45, 'sniff', -1.6], [F(13, .75), .55, .45, 'lie', -1.6], [D + 1, .55, .45, 'lie', -1.6]];
const goat = { id: 'goat', type: 'sheep', pos: [0, 0, 0], anim: 'none', params: { goat: true, height: .84, seed: 5, coat: '#ece4d4', link: 'goat', flow: true, track: gk } };

// ---------- the horse: one instance, modes per beat ----------
const horse = glb('horse', 'animals_pack/Horse', 0, 0, 1.95, { params: { clip: 'Attack_Kick', footLock: true, path: [[-.35, -.3], [-.35, -.3]] } });
const still = (x, z, face, clip, o = {}) => ({ clip, path: [[x, z], [x, z]], face, ...o });
const go = (a, b, t0, t1, clip = 'Walk', o = {}) => ({ clip, path: [a, b], pathT0: t0, walkSpeed: Math.hypot(b[0] - a[0], b[1] - a[1]) / (t1 - t0), footLock: true, ...o });
const IN = [-.35, -.3], DOOR = [.6, .8], GA = [5.0, -7.2], GB = [8.5, -.9], OUT0 = [.6, 1.1], OUT1 = [9.6, -3.2], GRAZE = [8, -2.2], HAYP = [-.1, -.25], CALM = [-.6, -.75];

const cam = (target, dist, elev, az, o = {}) => ({ target, dist, elev, az, ...o });
const beats = [
  // 1 hook: inside the open stall, the horse side-on kicks the left wall, the loose plank shakes, dust
  { t: 0, add: [stall, ...world, ...tufts, owner, goat, horse], modes: { horse: still(...IN, PI / 2, 'Attack_Kick') }, cam: cam([-.35, .95, -.3], 7.3, .1, .08, { zoom: 'in' }) },
  // 2 outside right: the owner swings the half-door shut, the horse inside
  { t: L(1), modes: { horse: still(-.1, -.1, PI / 2, 'Idle_2') }, cam: cam([2.0, 1.0, .7], 6.0, .14, 1.1, { zoom: 'out' }) },
  // 3 low on the legs: kicks again, flinches, limps (cross on the hind leg)
  { t: L(2), modes: { horse: still(...IN, PI / 2, 'Attack_Kick') }, cam: cam([-.8, .55, -.3], 4.4, .06, -.25, { zoom: 'in' }) },
  { t: F(2, .5), modes: { horse: go(IN, [.3, -.15], F(2, .5), E(2) - .05, 'Walk', { speed: .5 }) }, add: [stk('x3', 'cross', [-.75, .75, .05], .17, { delay: .2, pulse: true })] },
  // 4 memory: the horse gallops across the open field toward the camera
  { t: L(3), remove: ['x3'], modes: { horse: go(GA, GB, L(3), E(3) - .05, 'Gallop', { speed: .8 }) }, add: [stk('sp4', 'sparkles', [7.4, 2.4, -3.4], .2, { delay: .8 })],
    cam: cam([7.3, .95, -3.0], 7.4, .1, .5, { zoom: 'in' }) },
  // 5 inside from front-left: smooth wood lining grows panel by panel (check)
  { t: L(4), remove: ['sp4'], modes: { horse: still(...DOOR, PI / 2, 'Idle') }, add: [stk('ok5', 'check', [-1.0, 1.85, -1.4], .18, { delay: 2.0 })], cam: cam([-.8, .85, -.8], 6.4, .24, .22, { zoom: 'out' }) },
  // 6 outside right, close: bored horse, head low over the door, weaving (sleep face)
  { t: L(5), remove: ['ok5'], modes: { horse: still(.62, .8, PI / 2, 'Idle_Headlow') }, add: [stk('bo6', 'face_sleep', [2.1, 2.25, .8], .15, { delay: 1.0 })], cam: cam([1.8, 1.3, .8], 4.4, .3, 1.3, { zoom: 'in' }) },
  // 7 wide: paddock fenced, door open, the horse gallops out into it (check)
  { t: L(6), remove: ['bo6'], add: [paddock, stk('ok7', 'check', [8.4, 2.6, -2.6], .2, { delay: 1.9 })], modes: { horse: go(OUT0, OUT1, L(6), E(6) - .05, 'Gallop', { speed: .9 }) }, cam: cam([5.0, .9, -1.2], 11.5, .2, .75, { zoom: 'out' }) },
  // 8 close outside: crib-biting the door top board, notches appear, chips fall (cross)
  { t: L(7), remove: ['ok7'], modes: { horse: still(.66, .8, PI / 2, 'Idle_Headlow') }, add: [stk('x8', 'cross', [2.0, 1.75, .3], .14, { delay: 1.2, pulse: true })], cam: cam([1.85, 1.2, .8], 2.8, .14, 1.0, { zoom: 'in' }) },
  // 9 field: grazing the grass (herb)
  { t: L(8), remove: ['x8'], modes: { horse: still(...GRAZE, -1.3, 'Eating') }, add: [stk('hb9', 'herb', [7.0, .9, -1.9], .15, { delay: 1.4 })], cam: cam([7.7, .7, -2.2], 5.6, .12, .3, { zoom: 'out' }) },
  // 10 inside front: hay net, hay pile, red ball toy; the horse eats the hay (check)
  { t: L(9), remove: ['hb9'], add: [hay, stk('ok10', 'check', [-1.0, 2.15, -.6], .17, { delay: 1.8 })], modes: { horse: still(...HAYP, -PI / 2, 'Eating') }, cam: cam([-.5, 1.0, -.2], 6.2, .18, .2, { zoom: 'in' }) },
  // 11 wide outside: alone, paces, stops at the door, head up, neighs (eyes)
  { t: L(10), remove: ['ok10'], modes: { horse: go([-.4, .15], [.55, .15], L(10), F(10, .45), 'Walk') }, cam: cam([.3, 1.2, 0], 8.4, .16, .62, { zoom: 'out', spin: .08 }) },
  { t: F(10, .45), modes: { horse: still(.55, .15, PI / 2, 'Idle_2', { speed: 1.3 }) }, add: [stk('ey11', 'eyes', [1.6, 2.45, .15], .15, { delay: .2 })] },
  // 12 from inside the stall over the right wall: the owner walks up, the companion hidden behind the 1.6 m planks (question)
  { t: L(11), remove: ['ey11'], modes: { horse: still(-.3, -1.15, PI / 2, 'Idle') }, add: [stk('q12', 'question', [3.3, 2.2, -.2], .15, { delay: 1.8 })], cam: cam([3.3, 1.25, -.2], 4.6, .08, -.5) },
  // 13 tease: hold on the door from outside, it starts to open (wow)
  { t: L(12), remove: ['q12'], modes: { horse: still(.55, .8, PI / 2, 'Idle') }, add: [stk('w13', 'face_wow', [1.85, 2.3, .2], .15, { delay: 1.2 })], cam: cam([1.85, 1.0, .8], 4.4, .12, 1.45, { zoom: 'in' }) },
  // 14 reveal inside front: the goat walks in, the horse lowers its head to it, the goat lies beside it (love)
  { t: L(13), remove: ['w13'], modes: { horse: still(...CALM, .5, 'Idle_Headlow') }, cam: cam([.4, .8, .1], 5.6, .16, .45, { zoom: 'in' }) },
  { t: F(13, .62), add: [stk('lv14', 'face_love', [.1, 1.9, -.1], .17, { delay: .2 })] },
  // 15 CTA: wide slow orbit, horizon mid-frame
  { t: L(14), remove: ['lv14'], modes: { horse: still(...CALM, .5, 'Idle') }, add: [stk('th15', 'thumbs_up', [3.6, 2.5, 2.6], .2, { delay: .8 })], cam: cam([1.5, 1.2, -.5], 12.5, .06, .55, { spin: .3, zoom: 'out' }) },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'حصان ومعزة',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'village_road', horizon: 'nile', pad: [-6, 14, -9, 4], road: { z: 14, w: 4.5 },
    haze: .3, sunElev: 42, sunAz: 30, turbidity: 2.4, birds: 1, motes: 0, clouds: 10,
    sfxBed: 'wind', sfxBeds: [{ cat: 'ambience', idx: 0, gain: .02 }],
    sfxCalls: [{ cat: 'horse', idx: 3, times: [F(10, .5), L(0) + .2], gain: .05 }, { cat: 'horse', idx: 4, times: [F(2, .52)], gain: .045 },
      { cat: 'horse', idx: 5, times: [L(3) + .1, L(6) + .1], dur: 2.4, gain: .04 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...(b.cam || beats.slice(0, i).reverse().find(x => x.cam).cam) } })),
};
plan.beats.forEach(b => { delete b.t; delete b.cam; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.map(b => `${b.start.toFixed(2)}-${b.end.toFixed(2)} (${(b.end - b.start).toFixed(2)})`).join(' | '));
