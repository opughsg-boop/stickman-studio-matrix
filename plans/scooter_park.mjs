// "عايز تعمل موقف سكوترات كهربا؟" (user's own voice, 2026-12-06, 11 lines, 38.7 s). Build-it-from-scratch chain on the new city ground
// (env.ground:'city': asphalt, painted curb, interlock sidewalk). Base pattern plans/cattle_barn.mjs + plans/village_school.mjs.
// 1 kick scooters thrown on the sidewalk  2 a pedestrian trips, kicks one, falls on another; both break (cross)
// 3 painted bays beside the curb; the good scooters stand up and glide into their bays, new ones drop in (check)
// 4 sun: batteries glow hot under the decks, heat shimmer (hourglass, arrow down, cross)  5 cutaway: the deck lid clears, 30 cells swell and glow red
// 6 a shade canopy, the heat fades (check)  7 charging from a bare taped joint: sparks, smoke (warning, cross)
// 8 a breaker panel + neat charger posts; a fault, the breaker snaps down by itself (check)  9 fire? extinguisher + sand bucket by every charger (check)
// 10 the station running, chargers pulse green, camera rises  11 CTA: the pedestrian walks the clear sidewalk and cheers.
// Step up (#47): close-ups frame the key object big and centred (battery, cells, joint, panel, extinguisher at dist 1-1.8 m);
// motion: trip with forward pitch + knee fall + get-up, scooters stand up and glide into bays; graphics: emissive battery/cells/LEDs, spark sprites + flash light.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const L = i => W(i);
const PI = Math.PI;
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0, anim = 'none', delay = 0) => ({ id, type, pos, rotY, params, anim, delay, dust: false });
const cus = (id, parts, anim = 'grow', delay = 0) => ({ id, type: 'custom', pos: [0, 0, 0], params: { parts }, anim, delay, dust: false });
const fol = (key, field, off) => ({ follow: [key, field, off] });
const Bx = (size, pos, color, o = {}) => ({ shape: 'box', size, pos, color, rough: o.rough ?? .8, metal: o.metal || 0, rot: o.rot });
const Cy = (size, pos, color, o = {}) => ({ shape: 'cylinder', size, pos, color, rough: o.rough ?? .5, metal: o.metal || 0, rot: o.rot });
const Sp = (size, pos, color, o = {}) => ({ shape: 'sphere', size, pos, color, rough: o.rough ?? .4, metal: o.metal || 0 });

const T = { bring0: W(0, 5), throw0: W(0, 7), walk1: W(1, 1), trip1: W(1, 2), brk1: W(1, 5), bay2: W(2, 2), each2: W(2, 6), slot2: W(2, 9),
  sun3: W(3, 1), heat3: W(3, 2), bat3: W(3, 3), life3: W(3, 4), less3: W(3, 7), why4: W(4, 1), heat4: W(4, 3), spoil4: W(4, 4), in4: W(4, 7),
  roof5: W(5, 1), stand5: W(5, 3), shade5: W(5, 5), chg6: W(6, 1), bare6: W(6, 3), short6: W(6, 5), zap6: W(6, 6), pan7: W(7, 1), brk7: W(7, 4), cut7: W(7, 5), self7: W(7, 6), hap7: W(7, 9),
  fire8: W(8, 2), ext8: W(8, 4), sand8: W(8, 5), each8: W(8, 8), st9: W(9, 1), chg9: W(9, 4), rest9: W(9, 6), cta: L(10) };

// ---------- layout: curb at z 2.65 (road beyond, camera side); 5 diagonal bays (60 deg) along the curb, fronts toward the buildings ----------
const BZ = 1.15, BXS = [-2.4, -1.2, 0, 1.2, 2.4], YAW = 2.09, F = [Math.cos(YAW), -Math.sin(YAW)];     // F = scooter forward on the ground (x, z)
const fw = (c, d) => [BXS[c] + F[0] * d, BZ + F[1] * d];
const COLS = ['#2fa3a0', '#e0782a', '#7bb83a', '#2f7fd1', '#d64b4b'];
// thrown spots (lying, random yaws) on the sidewalk: A is kicked, B gets fallen on (both break); C, D, E stand up later
const PZ = .45;                                     // pedestrian walk line
const LY = { A: [-1.05, .6, .3], B: [.05, .75, 2.5], C: [.8, -.6, 1.2], D: [-1.9, -.5, 4.2], E: [1.6, .2, 5.6] };
const hot = [[0, 0], [T.heat3, 0], [T.bat3 + .4, 1], [T.roof5 + .6, 1], [T.shade5 + .4, 0]];
const scoot = (id, k, o = {}) => obj(id, 'kick_scooter', [0, 0, 0], { color: COLS[k % 5], seed: k, ...o });
const thrown = Object.entries(LY).map(([n, [x, z, y]], k) => ({ ...scoot('sc' + n, k, { fallK: [[0, 1]], moveK: [[0, x, z, y]], ...(n === 'A' ? { kickT: T.trip1 + .02, breakT: T.trip1 + .5 } : n === 'B' ? { breakT: T.trip1 + .95 } : {}) }),
  anim: 'none', delay: (T.throw0 - T.bring0 + .1) + k * .16, dust: false }));
// C, D, E: stand up and glide to bays 2, 0, 4 (C is the hero, bay 2 in the middle); new scooters drop into bays 1, 3
const glide = { C: 2, D: 0, E: 4 }, parkOrder = [T.each2 - .2, T.each2 + .15, T.each2 + .5];
const parked = Object.entries(glide).map(([n, b], i) => { const [x, z, y] = LY[n], t0 = parkOrder[i];
  return scoot('p' + n, Object.keys(LY).indexOf(n), { fallK: [[0, 1], [t0, 1], [t0 + .6, 0]], moveK: [[0, x, z, y], [t0 + .3, x, z, y], [t0 + 1.4, BXS[b], BZ, YAW]],
    heatK: hot, ...(n === 'C' ? { cutK: [[0, 0], [L(4) + .1, 0], [L(4) + .7, 1], [T.roof5, 1], [T.roof5 + .6, 0]], cellHotK: [[0, 0], [T.heat4, 0], [T.spoil4 + .5, 1], [T.roof5, 1], [T.roof5 + .6, 0]] } : {}),
    chargeK: n === 'D' ? [[0, 0], [T.bare6 - .3, 0], [T.bare6, 1], [T.short6, 1], [T.short6 + .1, 0], [L(9), 0], [T.st9, 1]] : [[0, 0], [L(9), 0], [T.st9 + .2 + i * .15, 1]] }); });
const fresh = [1, 3].map((b, i) => ({ ...scoot('scN' + b, b, { moveK: [[0, BXS[b], BZ, YAW]], heatK: hot, chargeK: [[0, 0], [L(9), 0], [T.st9 + .5 + i * .2, 1]] }), anim: 'grow', delay: T.slot2 - L(2) - .5 + i * .2, dust: false }));

// ---------- painted bays: white lines on the pavers, a pale green fill ----------
const bayParts = [];
BXS.forEach((x) => { const R = [0, YAW, 0], c = [x, BZ];
  const at = (u, v, y) => [c[0] + F[0] * u + (-F[1]) * v, y, c[1] + F[1] * u + F[0] * v];   // u along the scooter, v across
  bayParts.push(Bx([1.55, .006, .07], at(0, .44, .012), '#f2f0ea', { rot: R, rough: .7 }), Bx([1.55, .006, .07], at(0, -.44, .012), '#f2f0ea', { rot: R, rough: .7 }),
    Bx([.07, .006, .95], at(-.78, 0, .012), '#f2f0ea', { rot: R, rough: .7 }), Bx([1.45, .004, .8], at(0, 0, .009), '#6f9a7a', { rot: R, rough: .9 })); });
const bays = cus('bays', bayParts, 'grow');

// ---------- canopy: galvanised posts on the building side, cantilevered white roof 7.2 x 3.4 m at 2.7 m (shade falls on the bays at a high midday sun) ----------
const CY = 2.7, CZ0 = -.75, CZ1 = 2.55;
const canopy = cus('canopy', [...[-3.3, 0, 3.3].flatMap(x => [Bx([.12, CY, .12], [x, CY / 2, -.55], '#7d848b', { metal: .7, rough: .35 }),
    Bx([.12, .12, CZ1 - CZ0], [x, CY - .1, (CZ0 + CZ1) / 2], '#7d848b', { metal: .7, rough: .35 }), Bx([.3, .02, .3], [x, .01, -.55], '#6b7176', { metal: .6 })]),
  Bx([7.3, .06, CZ1 - CZ0 + .1], [0, CY + .02, (CZ0 + CZ1) / 2], '#eef0f0', { rough: .6, rot: [-.04, 0, 0] }), Bx([7.3, .12, .08], [0, CY - .02, CZ1], '#d9dcdd', { rough: .5 })], 'grow');

// ---------- bare extension lead (from a socket box on a stake) to scooter D in bay 0 ----------
const DP = fw(0, .33), SOCK = [-4.7, 1.7];
const bare = obj('bare', 'bare_cable', [0, 0, 0], { from: [SOCK[0], .85, SOCK[1]], to: [DP[0], .16, DP[1] + .09], joint: .5 }, 0, 'grow');
const sock = cus('sock', [Bx([.06, .95, .06], [SOCK[0], .47, SOCK[1] - .05], '#6b5640', { rough: .95 }), Bx([.14, .18, .08], [SOCK[0], .9, SOCK[1]], '#d9d6cf', { rough: .7 })], 'grow');
const JT = [SOCK[0] + (DP[0] - SOCK[0]) * .5, .03, SOCK[1] + (DP[1] + .09 - SOCK[1]) * .5];
const spark6 = obj('spark6', 'spark_fx', JT, { times: [T.short6 - .05, T.zap6 - .05, T.zap6 + .35], light: 16, y0: .03 });

// ---------- panel, chargers, safety kit ----------
const PAN = [-4.1, -.35];
const panel = obj('panel', 'breaker_panel', [PAN[0], 0, PAN[1]], { y: 1.0, tripT: T.self7 + .12 }, .35, 'grow');
const spark7 = obj('spark7', 'spark_fx', [PAN[0] + .05, 1.12, PAN[1] + .12], { times: [T.self7 - .05], light: 6, y0: 1.12 }, 0);
const duct = cus('duct', [Bx([3.0 + 2.4 + .3, .05, .14], [(-4.1 + 1.9) / 2 - .5, .025, -.18], '#8a8d90', { rough: .7 })], 'grow');
const CH = BXS.map((_, c) => fw(c, .95)), CHY = Math.atan2(-F[0], -F[1]);
const chargers = CH.map(([x, z], c) => obj('ch' + c, 'charger_post', [x, 0, z], { to: [0, .16, .62], seed: c, chargeK: [[0, 0], [L(9), 0], [T.st9 + .2 + c * .12, 1]] }, CHY, 'grow', c * .12));
const kit = (c) => { const [x, z] = CH[c], ex = [x + .32, z - .12], bk = [x - .3, z - .05];
  return [cus('ext' + c, [Bx([.22, .03, .2], [ex[0], .015, ex[1]], '#3a3d40', { metal: .5 }), Cy([.15, .44], [ex[0], .25, ex[1]], '#c41f1a', { rough: .3 }), Sp([.15, .1, .15], [ex[0], .47, ex[1]], '#c41f1a', { rough: .3 }),
      Cy([.035, .07], [ex[0], .53, ex[1]], '#2a2a2a', { metal: .6 }), Bx([.12, .015, .03], [ex[0] + .02, .58, ex[1]], '#222'), Bx([.1, .012, .03], [ex[0] + .03, .555, ex[1]], '#9ea3a8', { metal: .8 }),
      Cy([.018, .32], [ex[0] - .09, .38, ex[1] + .02], '#151515', { rot: [0, 0, .25] }), Cy([.03, .06], [ex[0] - .12, .21, ex[1] + .02], '#151515'),
      Sp([.035], [ex[0] + .06, .5, ex[1] + .07], '#e9e9e6', { rough: .2 })], 'grow', .15 + c * .1),
    cus('bkt' + c, [Cy([.32, .26, .24], [bk[0], .13, bk[1]], '#c41f1a', { rough: .45 }), Cy([.3, .02], [bk[0], .245, bk[1]], '#d8bf8c', { rough: 1 }), Cy([.33, .03], [bk[0], .255, bk[1]], '#a8180f', { rough: .4 }),
      { shape: 'cone', size: [.12, .05], pos: [bk[0], .27, bk[1]], color: '#cfb37e', rough: 1 }], 'grow', T.sand8 - T.ext8 + .15 + c * .1)]; };
const kits = BXS.flatMap((_, c) => kit(c));

// ---------- the pedestrian (library man): walks the sidewalk, trips on scooter A, falls on B, gets up; later walks the clear sidewalk and cheers ----------
const pk = (t, x, z, yaw, pose, gait, y = 0) => [t, x, y, z, yaw, pose, gait];
const ped = { id: 'ped', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Casual', height: 1.76, link: 'ped', seed: 7,
  pitchK: [[0, 0], [T.trip1, 0], [T.trip1 + .25, .55], [T.trip1 + .5, .3], [T.trip1 + 1.7, .2], [T.trip1 + 2.1, 0]],
  track: [pk(0, -6.2, PZ, null, 'walk'), pk(.6, -6.2, PZ, PI / 2, 'stand'), pk(T.trip1 - .05, -1.45, PZ, null, 'walk', 'walk'),
    pk(T.trip1 + .25, -1.05, PZ + .05, PI / 2, 'gasp', null, -.05), pk(T.trip1 + .55, -.55, PZ + .1, PI / 2, 'kneelLean', null, -.42), pk(T.trip1 + 1.6, -.55, PZ + .1, PI / 2, 'kneelLean', null, -.42),
    pk(T.trip1 + 2.2, -.7, PZ - .1, PI / 2 + .5, 'stand'), pk(L(2) - .2, -.7, PZ - .1, PI / 2 + .6, 'recoil'), pk(L(2) + .3, -.7, PZ - .1, PI, 'stand'),
    pk(T.bay2 + 2.2, -1.2, -1.5, null, 'walk', 'walk'), pk(T.each2 + 1.6, -6.5, -1.5, null, 'walk', 'walk'),
    pk(L(9) + .1, -6.5, -1.4, PI / 2, 'stand'), pk(T.cta - .2, -.2, -1.4, null, 'walk', 'walk'), pk(T.cta + .3, -.2, -1.4, .3, 'stand'), pk(T.cta + .8, -.2, -1.4, .3, 'cheer'), pk(D + 1, -.2, -1.4, .3, 'cheer')],
  hideK: [[0, 0], [T.each2 + 1.5, 0], [T.each2 + 1.55, 1], [L(9), 1], [L(9) + .05, 0]] } };

// ---------- the sun and its heat ----------
const sun = obj('sun', 'sun', [3.2, 9.0, -9.5], { r: 1.0 });
const haze = obj('haze', 'heat_haze', [0, 0, BZ], { w: 6, d: 1.2, count: 16, opacity: .22 });

const HC = [BXS[2], .2, BZ];       // hero battery centre
const beats = [
  // 1 want a scooter park? bring scooters (point down) ... throw them on the sidewalk
  { t: 0, add: [ped], camera: { target: [-.5, 1.1, .3], dist: 10.5, elev: .22, az: .2, zoom: 'in' } },
  { t: T.bring0 - .1, add: [...thrown, stk('pd1', 'point_down', [0, 1.4, .5], .2, { delay: .1 })], camera: { target: [-.2, .4, .5], dist: 6.2, elev: .32, az: .1 } },
  // 2 people trip on them (the man falls), the scooters break (cross)
  { t: L(1), remove: ['pd1'], add: [stk('x2', 'cross', [-.4, 1.5, .6], .18, { delay: T.brk1 - L(1) + .1, pulse: true })], camera: { target: [-.7, .55, .6], dist: 4.4, elev: .14, az: .25 } },
  // 3 painted bays beside the curb; each scooter in its slot (check)
  { t: L(2), remove: ['x2', 'scA', 'scB', 'scC', 'scD', 'scE'], add: [bays, ...parked, ...fresh, stk('ok3', 'check', [0, 1.6, BZ], .18, { delay: T.slot2 - L(2) + .2 })],
    camera: { target: [0, .5, BZ - .2], dist: 7.2, elev: .38, az: .05 } },
  // 4 the sun heats the batteries (glow, shimmer); the battery lives less (hourglass, arrow down, cross)
  { t: L(3), remove: ['ok3'], add: [sun, haze], camera: { target: [0, 1.0, BZ - .3], dist: 7.0, elev: .1, az: .1, zoom: 'out' } },
  { t: T.bat3 - .1, add: [stk('hg4', 'hourglass', [HC[0] - .25, .62, HC[2] + .15], .09, { delay: T.life3 - T.bat3 + .2 }), stk('ad4', 'arrow_down', [HC[0] + .2, .62, HC[2] + .15], .09, { delay: T.less3 - T.bat3 }),
    stk('x4', 'cross', [HC[0], .85, HC[2] + .1], .09, { delay: T.less3 - T.bat3 + .4, pulse: true })], camera: { target: [HC[0], .3, HC[2]], dist: 1.9, elev: .2, az: .25, zoom: 'in' } },
  // 5 why: heat spoils the battery inside (the deck opens, cells swell and glow)
  { t: L(4), remove: ['hg4', 'ad4', 'x4', 'haze'], add: [stk('fi5', 'fire', [HC[0], .42, HC[2] + .05], .07, { delay: T.spoil4 - L(4) + .2, pulse: true })], camera: { target: [HC[0] + F[0] * -.04, .15, HC[2] + F[1] * -.04], dist: 1.3, elev: .8, az: .52 } },
  // 6 a shade canopy, the scooters stand in the shade (check)
  { t: L(5), remove: ['fi5'], add: [canopy, stk('ok6', 'check', [0, 3.3, BZ], .2, { delay: T.shade5 - L(5) + .2 })], camera: { target: [0, 1.3, BZ - .4], dist: 8.6, elev: .2, az: .12, zoom: 'out' } },
  // 7 charging from a bare cable: short circuit (sparks, warning, cross)
  { t: L(6), remove: ['ok6'], add: [sock, bare, spark6, stk('wn7', 'warning', [JT[0], .55, JT[2]], .1, { delay: T.short6 - L(6) + .2, pulse: true })],
    camera: { target: [JT[0], .12, JT[2]], dist: 1.5, elev: .45, az: .15, zoom: 'in' } },
  // 8 a panel with a breaker + proper chargers; a fault -> the breaker trips by itself (check)
  { t: L(7), remove: ['wn7', 'bare', 'sock', 'spark6'], add: [panel, duct, ...chargers], camera: { target: [-2.2, .9, .2], dist: 5.6, elev: .16, az: .2 } },
  { t: T.brk7 - .3, add: [spark7, stk('ok8', 'check', [PAN[0] + .45, 1.75, PAN[1] + .1], .1, { delay: T.hap7 - T.brk7 + .5 })], camera: { target: [PAN[0], 1.33, PAN[1]], dist: 1.45, elev: .05, az: .3, zoom: 'in' } },
  // 9 if it catches fire? an extinguisher and a sand bucket by every charger (check)
  { t: L(8), remove: ['ok8', 'spark7'], add: [stk('fi9', 'fire', [CH[2][0], 1.45, CH[2][1]], .12, { delay: T.fire8 - L(8), pulse: true }), stk('q9', 'question', [CH[2][0] + .3, 1.5, CH[2][1]], .1, { delay: T.fire8 - L(8) + .2 })],
    camera: { target: [CH[2][0], .9, CH[2][1]], dist: 3.6, elev: .14, az: PI + .45 } },
  { t: T.ext8 - .15, remove: ['fi9', 'q9'], add: [...kits, stk('ok9', 'check', [CH[2][0], 1.0, CH[2][1] + .2], .09, { delay: T.each8 - T.ext8 + .3 })],
    camera: { target: [CH[2][0], .38, CH[2][1] - .08], dist: 2.2, elev: .22, az: PI + .4 } },
  // 10 the modern park: every charger pulses green, camera rises (sparkles)
  { t: L(9), remove: ['ok9'], add: [stk('sp10', 'sparkles', [0, 3.4, BZ], .22, { delay: .6 })], camera: { target: [-.4, 1.0, .4], dist: 11.5, elev: .5, az: .15, zoom: 'out' } },
  // 11 CTA: the man cheers on the clear sidewalk (thumbs up)
  { t: L(10), remove: ['sp10'], add: [stk('tu11', 'thumbs_up', [0, 0, 0], .14, { delay: .7, ...fol('ped', 'beak', [0, .45, 0]) })], camera: { target: [-.2, 1.1, -1.2], dist: 4.6, elev: .1, az: PI + .3, spin: .2 } },
];

const MIN = 1.5; for (let i = beats.length - 1; i > 0; i--) { const end = i + 1 < beats.length ? beats[i + 1].t : D;
  if (end - beats[i].t >= MIN && beats[i].t - beats[i - 1].t >= MIN) continue;
  const a = beats[i - 1], b = beats[i], dt = b.t - a.t, sh = o => ({ ...o, delay: (o.delay || 0) + dt });
  const rm = new Set(b.remove || []); a.add = [...(a.add || []).filter(o => !rm.has(o.id) || o.type !== 'sticker'), ...(b.add || []).map(sh)];
  a.remove = [...(a.remove || []), ...(b.remove || []).filter(id => !(a.add || []).some(o => o.id === id))];
  if (end - b.t > dt) a.camera = b.camera; beats.splice(i, 1); }

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'موقف سكوترات كهربا',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'city', island: { w: 26, d: 22, depth: 3.2 }, pad: [-6, 6, -6, 3], sunElev: 68, sunAz: 25, turbidity: 2.5, motes: 0, clouds: 10, birds: 2,
    sfxBeds: [{ cat: 'street', idx: 0, gain: .03 }],
    sfxZaps: { times: [T.short6 - .05, T.zap6 - .05, T.zap6 + .35, T.self7 - .05], gain: .05 }, sfxClicks: { times: [T.self7 + .12], gain: .05 } },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats, min ' + Math.min(...plan.beats.map(b => b.end - b.start)).toFixed(2) + ' s');
