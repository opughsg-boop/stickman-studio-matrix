// "عايز تبني مستشفى في قرية؟" (user's own voice, 2026-12-06, 16 lines, 46.6 s). Build-it-from-scratch chain on env.ground:'courtyard'.
// 1 a doctor examines at his house door  2 patients queue in the sun (fever, cross)  3 a waiting hall with chairs and fans (check)
// 4 a cougher beside a small child, the cloud reaches the child (microbe, cross)  5 droplets hang in the air (close-up of the cloud)
// 6 an isolation room with its own door and window, the cougher walks in (check)  7 surgery, the lights cut (gloom, warning)
// 8 a generator starts by itself, lights flicker back (check)  9 medicines and vaccines spoil in the heat (red thermometer, brown vials)
// 10 a medicine fridge, steady cold (check, cycle)  11 a heavy patient lies in the street, no transport (cross)
// 12 an ambulance picks him up and backs into a dedicated emergency entrance (siren, check)  13 a wheelchair bumps on the stairs (cross)
// 14 a ramp beside the stairs, wheelchair and people go in (check)  15 the whole hospital, camera rises  16 CTA: everyone cheers.
// Step up (#48, base cattle_barn / village_school / scooter_park): no haze in close-ups (cough cloud = small sprites, no lens smear),
// hot = clearly red (thermometer column, red glow <= .3), visible shade (hall roof over the seated people), slow readable actions
// (cough has an inhale anticipation, the wheelchair bump rocks and rolls back), courtyard tiles instead of brick-brown pavers.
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
const Bx = (size, pos, color, o = {}) => ({ shape: 'box', size, pos, color, rough: o.rough ?? .85, metal: o.metal || 0, rot: o.rot, opacity: o.opacity, emissive: o.emissive, ei: o.ei });
const Cy = (size, pos, color, o = {}) => ({ shape: 'cylinder', size, pos, color, rough: o.rough ?? .5, metal: o.metal || 0, rot: o.rot });

const T = { doc0: W(0, 6), exam0: W(0, 8), queue1: W(1, 3), sun1: W(1, 7), hall2: W(2, 1), chairs2: W(2, 4), fans2: W(2, 5),
  cough3: W(3, 3), child3: W(3, 6), inf3: W(3, 9), cough4: W(4, 3), spray4: W(4, 5), air4: W(4, 8), room5: W(5, 1), door5: W(5, 5),
  op6: W(6, 3), cut6: W(6, 5), gen7: W(7, 1), run7: W(7, 2), sec7: W(7, 5), med8: W(8, 1), spoil8: W(8, 3), heat8: W(8, 5),
  fr9: W(9, 1), temp9: W(9, 3), steady9: W(9, 4), day9: W(9, 6), sick10: W(10, 2), none10: W(10, 5), amb11: W(11, 1), ent11: W(11, 5), er11: W(11, 8),
  wc12: W(12, 1), stairs12: W(12, 6), ramp13: W(13, 1), all13: W(13, 4), in13: W(13, 5), hosp14: W(14, 1), doc14: W(14, 5), cta: L(15) };

// ---------- layout (camera side +z). FL = .25 m floor plinth for the rooms ----------
const FL = .25, WALL = '#ece3cf', DADO = '#6f9fb0', SLAB = '#c9c3b6';
const wallSet = (x0, x1, z0, z1, H, o = {}) => { const cz = (z0 + z1) / 2, P = [Bx([x1 - x0 + .1, FL, z1 - z0 + .1], [(x0 + x1) / 2, FL / 2, cz], '#d8d4cb', { rough: .55 }),
  Bx([x1 - x0 + .22, H, .2], [(x0 + x1) / 2, H / 2, z0], WALL, { rough: .95 }), Bx([x1 - x0, 1.1, .215], [(x0 + x1) / 2, .55, z0 + .005], DADO, { rough: .7 })];
  if (!o.noL) P.push(Bx([.2, H, z1 - z0], [x0, H / 2, cz], WALL, { rough: .95 }), Bx([.215, 1.1, z1 - z0 - .1], [x0 + .005, .55, cz], DADO, { rough: .7 }));
  if (!o.noR) P.push(Bx([.2, H, z1 - z0], [x1, H / 2, cz], WALL, { rough: .95 }), Bx([.215, 1.1, z1 - z0 - .1], [x1 - .005, .55, cz], DADO, { rough: .7 }));
  P.push(Bx([x1 - x0 + .5, .2, z1 - z0 + .4], [(x0 + x1) / 2, H + .1, cz - .05], SLAB, { rough: .9 })); return P; };
// front wall with openings: holes [[xa, xb, ya, yb]] (door/window), returns wall pieces around them
const frontWall = (x0, x1, z, H, holes, color = WALL) => { const P = [], xs = [x0, ...holes.flatMap(h => [h[0], h[1]]), x1];
  for (let i = 0; i < xs.length; i += 2) if (xs[i + 1] - xs[i] > .01) P.push(Bx([xs[i + 1] - xs[i], H, .2], [(xs[i] + xs[i + 1]) / 2, H / 2, z], color, { rough: .95 }));
  holes.forEach(([a, b, ya, yb]) => { P.push(Bx([b - a, H - yb, .2], [(a + b) / 2, (H + yb) / 2, z], color, { rough: .95 })); if (ya > 0) P.push(Bx([b - a, ya, .2], [(a + b) / 2, ya / 2, z], color, { rough: .95 })); }); return P; };

// 1 the doctor's house: mud-plaster cube 3.5 x 3.5 x 3 m, wooden door, green shutters (front), later opened as the pharmacy corner
const HX0 = -10.5, HX1 = -7.0, HZ0 = -2.0, HZ1 = 1.5, HH = 3.0, HW = '#dcc9a6';
const houseBase = [...wallSet(HX0, HX1, HZ0, HZ1, HH).map(q => q.color === WALL ? { ...q, color: HW } : q.color === DADO ? { ...q, color: '#b89b74' } : q)];
const house = cus('house', [...houseBase, ...frontWall(HX0, HX1, HZ1, HH, [[-9.25, -8.25, 0, 2.15], [-8.0, -7.3, 1.0, 1.95]], HW),
  Bx([1.0, 2.12, .06], [-8.75, 1.06, HZ1 + .02], '#6b4a2f', { rough: .7 }), Cy([.03, .08], [-8.4, 1.05, HZ1 + .08], '#c9a440', { metal: .8, rough: .3, rot: [PI / 2, 0, 0] }),
  Bx([.7, .95, .03], [-7.65, 1.48, HZ1 + .01], '#2c3a40', { rough: .2, metal: .3 }), Bx([.36, 1.0, .05], [-8.2, 1.48, HZ1 + .12], '#3d6b55', { rot: [0, .9, 0] }), Bx([.36, 1.0, .05], [-7.1, 1.48, HZ1 + .12], '#3d6b55', { rot: [0, -.9, 0] }),
  Bx([1.4, .12, .5], [-8.75, .06, HZ1 + .3], '#b8ad9a')], 'none');
const houseOpen = cus('houseOpen', [...houseBase, Bx([.3, HH, .2], [HX0 + .15, HH / 2, HZ1], HW), Bx([.3, HH, .2], [HX1 - .15, HH / 2, HZ1], HW), Bx([HX1 - HX0, .5, .2], [(HX0 + HX1) / 2, HH - .25, HZ1], HW)], 'none');

// 3 waiting hall x -5.5..0.5, z -3..1.5, 3.2 m, open front (cutaway); blue plastic beam seats: row B (front, 4) and row A (back, 6); two ceiling fans
const AX0 = -5.5, AX1 = .5, AZ0 = -3.0, AZ1 = 1.5, AH = 3.2, RB = -.4, RA = -1.9, XB = [-3.8, -3.0, -2.2, -1.4], XA = [-4.6, -3.8, -3.0, -2.2, -1.4, -.6];
const chair = (x, z) => [Bx([.46, .05, .44], [x, FL + .45, z], '#2f6fb0', { rough: .4 }), Bx([.46, .42, .04], [x, FL + .7, z - .24], '#2f6fb0', { rough: .4, rot: [-.1, 0, 0] }),
  ...[-.2, .2].map(dx => Bx([.03, .45, .03], [x + dx, FL + .22, z], '#8f969b', { metal: .8, rough: .3 }))];
const hall = cus('hall', [...wallSet(AX0, AX1, AZ0, AZ1, AH), ...XB.flatMap(x => chair(x, RB)), ...XA.flatMap(x => chair(x, RA)),
  Bx([3.4, .05, .05], [-2.6, FL + .2, RB], '#8f969b', { metal: .8 }), Bx([5.0, .05, .05], [-2.6, FL + .2, RA], '#8f969b', { metal: .8 }),
  ...[[-4.4, AZ0 + .12], [-1.0, AZ0 + .12]].map(([x, z]) => Bx([1.2, .8, .03], [x, 1.9, z], '#9fc7d6', { rough: .1, opacity: .5 }))], 'grow', .15);
const fans = [[-3.6, -1.1], [-1.4, -1.1]].map(([x, z], i) => obj('fan' + i, 'school_fan', [x, AH, z], { r: .6, rod: .6, spin: 7 + i, onK: [[0, 0], [T.fans2 + .1, 0], [T.fans2 + 1.0, 1]] }));

// 6 isolation room x .8..3.8, z -3..0.6, its own door (left, open leaf) and a window (right) in the front wall
const IX0 = .8, IX1 = 3.8, IZ0 = -3.0, IZ1 = .6, IH = 3.0;
const iso = cus('iso', [...wallSet(IX0, IX1, IZ0, IZ1, IH), ...frontWall(IX0, IX1, IZ1, IH, [[.95, 1.85, 0, 2.15 + FL], [2.5, 3.5, 1.0, 2.0]]),
  Bx([.9, 2.1, .05], [1.3, FL + 1.05, IZ1 + .45], '#d9e3e6', { rough: .5, rot: [0, -1.2, 0] }), Bx([1.0, 1.0, .02], [3.0, 1.5, IZ1], '#bfe0ea', { rough: .05, opacity: .35 }),
  Bx([1.04, .05, .24], [3.0, 1.0, IZ1 + .02], '#e8e8e4'), Bx([.04, 1.0, .22], [3.0, 1.5, IZ1], '#e8e8e4'),
  Bx([1.9, .45, .9], [2.6, FL + .22, -2.2], '#e9ecee', { rough: .6 }), Bx([1.9, .12, .9], [2.6, FL + .5, -2.2], '#9cc3d9', { rough: .9 })], 'grow');

// 7 operating room x 5..9, z -3..1, table, lamp, the patient under a green drape; gloom when the power cuts
const OX0 = 5.0, OX1 = 9.0, OZ0 = -3.0, OZ1 = 1.0, OH = 3.2, TBL = [7.0, -1.2], TT = FL + .9;
const or = cus('or', [...wallSet(OX0, OX1, OZ0, OZ1, OH).map(q => q.color === DADO ? { ...q, color: '#5f9f8c' } : q),
  Bx([1.95, .08, .6], [TBL[0], TT - .04, TBL[1]], '#c9ced2', { metal: .6, rough: .3 }), Cy([.16, .8], [TBL[0], FL + .45, TBL[1]], '#8f969b', { metal: .8, rough: .3 }), Bx([.7, .05, .5], [TBL[0], FL + .03, TBL[1]], '#6f767b', { metal: .6 }),
  Bx([1.5, .14, .66], [TBL[0] - .15, TT + .12, TBL[1]], '#3f8f78', { rough: .9 }), Bx([.6, .9, .4], [5.6, FL + .45, -2.6], '#e9ecee', { rough: .5 }), Bx([.5, .02, .35], [5.6, FL + .91, -2.6], '#b8c4c9', { metal: .7 })], 'grow');
const lamp = obj('lamp', 'surg_lamp', [TBL[0], OH, TBL[1]], { onK: [[0, 1], [T.cut6 - .25, 1], [T.cut6 - .2, 0], [T.sec7 - .1, 0], [T.sec7 - .05, 1]], onT: T.sec7 - .05 });
const gloom = obj('gloom', 'gloom_box', [(OX0 + OX1) / 2, FL, (OZ0 + OZ1) / 2 + .1], { size: [OX1 - OX0 - .3, OH - FL - .05, OZ1 - OZ0 + .1], opK: [[0, 0], [T.cut6 - .25, 0], [T.cut6 - .15, 1], [T.sec7 - .1, 1], [T.sec7 + .25, 0]] });
const GEN = [10.4, -2.0];
const gen = obj('gen', 'generator', [GEN[0], 0, GEN[1]], { startK: [[0, 0], [T.run7 + .05, 0], [T.run7 + .4, 1]], startT: T.run7 + .05 }, 0, 'grow');
const genCable = cus('genCable', [Bx([1.0, .04, .06], [9.5, .03, -1.7], '#1a1a1a'), Bx([.06, 2.2, .06], [9.12, 1.1, -1.7], '#1a1a1a'), Bx([.2, .3, .12], [9.12, 2.2, -1.7], '#c9c4ba')], 'grow');

// 9-10 pharmacy corner inside the house: shelf + wall thermometer on the back wall, then the medicine fridge beside it
const SH = [-9.3, -1.6];
const shelf = obj('shelf', 'med_shelf', [SH[0], FL, SH[1]], { thermo: 1.05, heatK: [[0, 0], [T.spoil8 - .2, 0], [T.heat8 + .2, 1], [T.temp9, 1], [T.steady9 + .3, 0]] }, 0, 'grow');
const fridge = obj('fridge', 'med_fridge', [-7.72, FL, -1.55], { onK: [[0, 0], [T.fr9 + .3, 0], [T.fr9 + .7, 1]] }, 0, 'grow');

// 11-14 emergency block x 11.6..15.8, porch .45 m (3 steps), cantilever canopy, glass doors; ramp 1:8 beside the steps (x 11..12.2, z 2.2..5.8)
const EX0 = 11.6, EX1 = 15.8, EZ0 = -4.0, EZ1 = -.5, EH = 3.8, PH = .45, DX = 13.2, STX = [12.5, 13.9];
const er = cus('er', [Bx([EX1 - EX0, EH, EZ1 - EZ0], [(EX0 + EX1) / 2, EH / 2, (EZ0 + EZ1) / 2], WALL, { rough: .95 }), Bx([EX1 - EX0 + .02, 1.1, EZ1 - EZ0 + .02], [(EX0 + EX1) / 2, .55, (EZ0 + EZ1) / 2], DADO, { rough: .7 }),
  Bx([EX1 - EX0 + .4, .2, EZ1 - EZ0 + .4], [(EX0 + EX1) / 2, EH + .1, (EZ0 + EZ1) / 2], SLAB),
  Bx([16.2 - 10.9, PH, 2.7], [(10.9 + 16.2) / 2, PH / 2, (EZ1 + 2.2) / 2], '#cfcac0', { rough: .6 }),
  ...[0, 1, 2].map(k => Bx([STX[1] - STX[0], PH - k * .15, .3], [DX, (PH - k * .15) / 2, 2.2 + k * .3 + .15], '#c4beb2', { rough: .6 })),
  Bx([1.7, 2.3, .06], [DX, PH + 1.15, EZ1 + .02], '#25343d', { rough: .08, metal: .4 }), Bx([.04, 2.3, .07], [DX, PH + 1.15, EZ1 + .04], '#9aa1a6', { metal: .8 }),
  Bx([1.9, .1, .1], [DX, PH + 2.35, EZ1 + .05], '#9aa1a6', { metal: .8 }),
  Bx([16.4 - 11.4, .16, 4.7], [(11.4 + 16.4) / 2, 3.45, EZ1 + 2.35], '#f2f2ef', { rough: .6 }), Bx([16.4 - 11.4, .3, .06], [(11.4 + 16.4) / 2, 3.38, EZ1 + 4.7], '#c3121b', { rough: .5 }),
  Bx([.4, .4, .06], [DX, 2.95, EZ1 + .05], '#ffffff', { emissive: '#ffffff', ei: .2 }), Bx([.12, .3, .07], [DX, 2.95, EZ1 + .07], '#c3121b'), Bx([.3, .12, .07], [DX, 2.95, EZ1 + .07], '#c3121b'),
  Bx([.04, .9, .4], [16.0, .45, 3.0], '#e2b628', { rough: .5 })], 'grow');
const RZ0 = 2.2, RZ1 = 5.8, RX = [11.0, 12.2], RS = Math.atan2(PH, RZ1 - RZ0), RL = Math.hypot(PH, RZ1 - RZ0);
const ramp = cus('ramp', [Bx([RX[1] - RX[0], .08, RL], [(RX[0] + RX[1]) / 2, PH / 2 - .02, (RZ0 + RZ1) / 2], '#bdb8ad', { rough: .7, rot: [RS, 0, 0] }),
  ...RX.flatMap(x => [Cy([.04, RL], [x, PH / 2 + .9, (RZ0 + RZ1) / 2], '#a8aeb3', { metal: .85, rough: .3, rot: [PI / 2 + RS, 0, 0] }),
    ...[0, .5, 1].map(u => Cy([.04, .9], [x, PH * (1 - u) + .45, RZ0 + u * (RZ1 - RZ0)], '#a8aeb3', { metal: .85, rough: .3 }))])], 'grow');

// ---------- people ----------
const sitY = (h, seat = FL + .45) => seat + .08 - .52 * h;
const K = (t, x, z, y, yaw, pose, gait) => [t, x, y, z, yaw, pose, gait];
const QX = [-7.6, -6.8, -6.0, -5.2, -4.4], QZ = 2.7;
const doctor = { id: 'doc', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Suit', height: 1.78, link: 'doc', seed: 3,
  track: [K(0, -9.25, 2.15, 0, 1.16, 'stand'), K(T.exam0 - .5, -9.25, 2.15, 0, 1.16, 'stand'), K(T.exam0 - .1, -9.25, 2.15, 0, 1.16, 'exam'), K(L(1) + 1.6, -9.25, 2.15, 0, 1.16, 'exam'),
    K(L(1) + 2.2, -9.25, 2.15, 0, 1.16, 'stand'), K(T.hall2 - .2, -9.25, 2.15, 0, 1.16, 'stand'), K(T.hall2 + .7, -8.75, 1.75, 0, PI, 'walk', 'walk'),
    // in the operating room (teleported while hidden)
    K(L(6) - .05, -8.75, 1.75, 0, PI, 'stand'), K(L(6), TBL[0], -1.85, FL, 0, 'operate'), K(T.cut6, TBL[0], -1.85, FL, 0, 'operate'), K(T.cut6 + .3, TBL[0], -1.85, FL, 0, 'gasp'),
    K(T.sec7 + .2, TBL[0], -1.85, FL, 0, 'gasp'), K(T.sec7 + .7, TBL[0], -1.85, FL, 0, 'operate'), K(L(14) - .4, TBL[0], -1.85, FL, 0, 'operate'),
    // back at his house door, walks to the hall front for the CTA
    K(L(14) - .35, -8.75, 2.2, 0, .6, 'stand'), K(L(14) + .5, -8.75, 2.2, 0, .6, 'stand'), K(T.cta - .2, -3.4, 2.0, 0, null, 'walk', 'walk'), K(T.cta + .3, -3.4, 2.0, 0, .1, 'stand'),
    K(T.cta + .8, -3.4, 2.0, 0, .1, 'cheer'), K(D + 1, -3.4, 2.0, 0, .1, 'cheer')],
  hideK: [[0, 0], [T.hall2 + .65, 0], [T.hall2 + .7, 1], [L(6) - .02, 1], [L(6), 0], [L(14) - .4, 0], [L(14) - .38, 1], [L(14) - .36, 0]] } };
const nurse = { id: 'nurse', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_women/Worker', height: 1.66, link: 'nurse', seed: 5,
  track: [K(0, 8.3, -1.3, FL, -PI / 2, 'stand'), K(T.cut6 + .1, 8.3, -1.3, FL, -PI / 2, 'stand'), K(T.cut6 + .4, 8.3, -1.3, FL, -PI / 2 + .3, 'recoil'), K(T.sec7 + .3, 8.3, -1.3, FL, -PI / 2 + .3, 'recoil'), K(T.sec7 + .8, 8.3, -1.3, FL, -PI / 2, 'cheer'), K(L(8) + .5, 8.3, -1.3, FL, -PI / 2, 'stand')] } };
const opPat = { id: 'opPat', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Casual', height: 1.7, link: 'opPat', seed: 6,
  track: [K(0, TBL[0] - .88, TBL[1], TT + .03, -PI / 2, 'stand')], pitchK: [[0, -PI / 2]] } };
// queue + waiting patients: [model, height, seed, start x, seat [row z, x]]
const PEOPLE = [['modular_men/Casual2', 1.72, 11, [RA, -3.0]], ['modular_women/Formal', 1.62, 12, [RB, -3.0]], ['modular_men/Casual', 1.12, 13, [RB, -2.2]],
  ['modular_men/Farmer', 1.74, 14, [RB, -1.4]], ['modular_women/Casual', 1.64, 15, [RB, -3.8]], ['modular_men/Worker', 1.76, 16, [RA, -3.8]]];
const COUGH = [T.cough3 + .02, T.cough3 + .8, T.inf3 + .02, T.cough4 + .02, T.spray4 + .05];
const people = PEOPLE.map(([model, h, seed, [sz, sx]], i) => { const sy = sitY(h), tk = [];
  if (i === 0) tk.push(K(0, -8.45, 2.5, 0, -1.98, 'stand'), K(T.sun1, -8.45, 2.5, 0, -1.98, 'stand'));
  else { const qx = QX[i - 1], x0 = 1.5 + (i - 1) * 1.0; tk.push(K(0, x0, QZ, 0, -PI / 2, 'walk'), K(.3, x0, QZ, 0, -PI / 2, 'walk'), K(5.4 + i * .05, qx, QZ, 0, null, 'walk', 'walk'),
    K(5.6 + i * .05, qx, QZ, 0, -PI / 2, 'stand'), K(T.sun1 + i * .06, qx, QZ, 0, -PI / 2, 'stand')); }
  const go = (i === 0 ? T.sun1 + .1 : T.sun1 + .1 + i * .06), row = sz === RA;
  const path = row ? [[-5.0, 1.6, 0], [-5.1, 1.0, FL], [-5.1, -1.3, FL], [sx, -1.3, FL]] : [[sx, 1.7, 0], [sx, 1.1, FL], [sx, sz + .45, FL]];
  let tt = go, px = i === 0 ? -8.45 : QX[i - 1], pz = i === 0 ? 2.5 : QZ;
  path.forEach(([x, z, y]) => { tt += Math.hypot(x - px, z - pz) / 2.0; tk.push(K(tt, x, z, y, null, 'walk', 'walk')); px = x; pz = z; });
  tk.push(K(tt + .2, sx, sz + .45, FL, 0, 'stand'), K(tt + .55, sx, sz + .05, sy, 0, 'sitChair'));
  if (i === 3) { // the cougher: inhale (anticipation) -> cough toward the child, turned left; then leaves for the isolation room
    COUGH.forEach(c => tk.push(K(c - .45, sx, sz + .05, sy, -.35, 'sitChair'), K(c - .18, sx, sz + .05, sy, -.3, 'sitInhale'), K(c + .02, sx, sz + .05, sy, -.45, 'sitCough'), K(c + .4, sx, sz + .05, sy, -.4, 'sitCough')));
    tk.push(K(L(5) - .8, sx, sz + .05, sy, 0, 'sitSick'), K(L(5) - .4, sx, sz + .45, FL, 0, 'stand'), K(L(5) + .1, sx, 1.1, FL, null, 'walk', 'walk'), K(L(5) + .45, sx, 1.9, 0, null, 'walk', 'walk'),
      K(T.door5, 1.35, 1.9, 0, null, 'walk', 'walk'), K(T.door5 + .45, 1.35, 1.0, FL, null, 'walk', 'walk'), K(L(6) + .1, 1.35, -.2, FL, PI, 'walk', 'walk'));
  }
  if (i === 2) tk.push(K(T.inf3 + .3, sx, sz + .05, sy, 0, 'sitChair'), K(T.inf3 + .7, sx, sz + .05, sy, .3, 'sitSick'), K(L(6), sx, sz + .05, sy, .3, 'sitSick'), K(L(6) + .5, sx, sz + .05, sy, 0, 'sitChair'));
  if (i !== 3) tk.push(K(T.cta + .2 + i * .1, sx, sz + .05, sy, 0, 'sitChair'), K(T.cta + .7 + i * .1, sx, sz + .45, FL, 0, 'stand'), K(T.cta + 1.1 + i * .1, sx, sz + .45, FL, 0, 'cheer'), K(D + 1, sx, sz + .45, FL, 0, 'cheer'));
  tk.sort((a, b) => a[0] - b[0]);
  return { id: 'p' + i, type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model, height: h, link: 'p' + i, seed, track: tk, ...(i === 3 ? { hideK: [[0, 0], [L(6) + .1, 0], [L(6) + .15, 1]] } : {}) } };
});
const MOUTH = [-1.45, FL + 1.0, -.2];
const cloud = obj('cloud', 'cough_cloud', [0, 0, 0], { src: MOUTH, dir: [-1, .05, .4], times: COUGH, n: 60, life: 7, seed: 48 });

// 11 the heavy patient lies on a mat in the street; his wife kneels, waves for help
const PAT = [10.2, 10.6];
const mat = cus('mat', [Bx([1.95, .03, .7], [PAT[0] + .85, .015, PAT[1]], '#8a5a3c', { rough: 1 })], 'grow');
const sick = { id: 'sick', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.72, link: 'sick', seed: 21,
  track: [K(0, PAT[0], PAT[1], .06, -PI / 2, 'stand')], pitchK: [[0, -PI / 2]], hideK: [[0, 1], [L(10) - .5, 1], [L(10) - .45, 0], [T.ent11 - .1, 0], [T.ent11 - .05, 1]] } };
const wife = { id: 'wife', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_women/Medieval', height: 1.6, link: 'wife', seed: 22,
  track: [K(0, 11.0, 9.85, -.38, 0, 'kneelLean'), K(T.sick10 + .2, 11.0, 9.85, -.38, 0, 'kneelLean'), K(T.sick10 + .7, 11.0, 9.85, 0, .6, 'stand'),
    K(T.none10 - .1, 11.0, 9.85, 0, 1.1, 'ctaWave'), K(T.amb11 + .4, 11.0, 9.85, 0, 1.3, 'ctaWave'), K(T.amb11 + .9, 11.0, 9.85, 0, 1.2, 'stand')],
  hideK: [[0, 1], [L(10) - .5, 1], [L(10) - .45, 0], [T.ent11 - .1, 0], [T.ent11 - .05, 1]] } };
const AMB = { z: 12.85 };
const amb = obj('amb', 'ambulance', [0, 0, 0], { moveK: [[0, 31, 0, AMB.z, -PI / 2], [L(11) + .1, 31, 0, AMB.z, -PI / 2], [T.amb11 + .7, 12.6, 0, AMB.z, -PI / 2], [T.ent11 + .1, 12.6, 0, AMB.z, -PI / 2],
  [T.er11 + .1, 15.6, 0, 9.9, -.8], [L(12) + .3, 14.9, 0, 6.4, 0]], flashK: [[0, 1], [L(12) + .5, 1], [L(12) + 1.2, .0]], hideK: [[0, 1], [L(11), 1], [L(11) + .05, 0]] });

// 13-14 the wheelchair (wife's mother) and two visitors
const WCH = 1.62, WY = .55 + .08 - .52 * WCH;   // rider track y on the .55 m cushion
const WK = [[0, 9.6, 0, 6.3, PI / 2, 0], [L(12) + .05, 9.6, 0, 6.3, PI / 2, 0], [L(12) + 1.1, 12.6, 0, 5.7, 2.3, 0], [T.stairs12 - .3, 13.2, 0, 4.0, PI, 0], [T.stairs12 - .1, 13.2, 0, 3.5, PI, 0],
  [T.stairs12 + .05, 13.2, 0, 3.47, PI, -.13], [T.stairs12 + .2, 13.2, 0, 3.5, PI, .02], [T.stairs12 + .32, 13.2, 0, 3.47, PI, -.08], [L(13) - .05, 13.2, 0, 3.55, PI, 0],
  [L(13) + .45, 13.2, 0, 4.3, PI, 0], [T.ramp13 + .3, 11.6, 0, 6.5, PI, 0], [T.ramp13 + .5, 11.6, 0, 6.05, PI, -RS], [L(14) + .55, 11.6, PH, RZ0 + .1, PI, -RS], [L(14) + .75, 11.6, PH, RZ0 - .3, PI, 0],
  [L(14) + 1.4, 12.5, PH, .8, 2.6, 0], [L(14) + 2.0, DX, PH, -.25, PI, 0]];
const wHide = [[0, 1], [L(12), 1], [L(12) + .05, 0], [L(14) + 2.0, 0], [L(14) + 2.05, 1]];
const wch = obj('wch', 'wheelchair', [0, 0, 0], { moveK: WK, hideK: wHide, color: '#24476b' });
const rider = { id: 'rider', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_women/Casual', height: WCH, link: 'rider', seed: 31,
  track: WK.map(([t, x, y, z, yaw]) => K(t, x, z, y + WY, yaw, t > T.stairs12 - .2 && t < L(13) ? 'sitPush' : 'sitWheel')),
  pitchK: WK.map(k => [k[0], k[5]]), hideK: wHide } };
const vis = [[12.9, 7.7, 'modular_men/Worker', 1.75, 41, T.ramp13 + .3], [13.55, 8.5, 'modular_women/Formal', 1.63, 42, T.ramp13 + .5]].map(([x, z, model, h, seed, t0], i) => ({
  id: 'v' + i, type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model, height: h, link: 'v' + i, seed,
    track: [K(0, x, z, 0, PI, 'stand'), K(t0, x, z, 0, PI, 'stand'), K(t0 + 1.7, x, 3.3, 0, null, 'walk', 'walk'), K(t0 + 2.3, x, 2.15, PH, null, 'walk', 'walk'), K(t0 + 2.9, DX + (i - .5) * .4, -.2, PH, null, 'walk', 'walk')],
    hideK: [[0, 1], [L(13) - .1, 1], [L(13) - .05, 0], [t0 + 2.9, 0], [t0 + 2.95, 1]] } }));

const sun = obj('sun', 'sun', [-5, 9.5, -9], { r: 1.0 });
const beats = [
  // 1 want a village hospital? a doctor (point down) examines at his own door (stethoscope)
  { t: 0, add: [house, doctor, nurse, opPat, ...people], camera: { target: [-6.8, 1.3, 1.8], dist: 9.5, elev: .16, az: .22, zoom: 'in' } },
  { t: T.doc0 - .15, add: [stk('pd1', 'point_down', [-9.25, 2.3, 2.15], .16, { delay: .1 }), stk('st1', 'stethoscope', [-8.8, 1.75, 2.5], .13, { delay: T.exam0 - T.doc0 + .15 })],
    camera: { target: [-8.8, 1.25, 2.3], dist: 3.9, elev: .08, az: .3 } },
  // 2 the patients queue in the street under the sun (fever, cross)
  { t: L(1), remove: ['pd1', 'st1'], add: [sun, stk('fv2a', 'face_fever', [QX[1], 1.55, QZ], .14, { delay: T.sun1 - L(1) }), stk('fv2b', 'face_fever', [QX[3], 2.0, QZ], .14, { delay: T.sun1 - L(1) + .2 }),
    stk('x2', 'cross', [-6.2, 2.6, QZ], .16, { delay: T.sun1 - L(1) + .5, pulse: true })], camera: { target: [-6.4, 1.2, 2.6], dist: 7.6, elev: .14, az: .32 } },
  // 3 a waiting hall with chairs and fans; everyone walks in and sits in the shade (check)
  { t: L(2), remove: ['fv2a', 'fv2b', 'x2', 'sun'], add: [hall, ...fans, stk('ok3', 'check', [-2.5, AH + .9, -.8], .18, { delay: T.fans2 - L(2) + .3 })],
    camera: { target: [-2.8, 1.3, -.3], dist: 9.0, elev: .14, az: .12, zoom: 'out' } },
  // 4 the cougher sits beside the small child: inhale, cough, the spray reaches the child (microbe, sick face, cross)
  { t: L(3), remove: ['ok3'], add: [cloud, stk('mc4', 'microbe', [-2.2, 1.45, -.15], .09, { delay: T.inf3 - L(3) + .2 }), stk('x4', 'cross', [-1.8, 1.75, -.3], .11, { delay: T.inf3 - L(3) + .55, pulse: true })],
    camera: { target: [-1.85, .95, -.35], dist: 3.5, elev: .08, az: .12, zoom: 'in' } },
  // 5 because a cough throws droplets that hang in the air (close-up of the cloud, ring, microbes inside)
  { t: L(4), remove: ['mc4', 'x4'], add: [stk('rg5', 'circle_ring', [-2.0, 1.2, -.05], .55, { delay: T.spray4 - L(4) + .2 }),
    ...[[-1.9, 1.3, 0], [-2.15, 1.12, .05], [-2.05, 1.25, -.15]].map((p, k) => stk('mc5' + k, 'microbe', p, .06, { delay: T.air4 - L(4) - .2 + k * .15 }))],
    camera: { target: [-1.95, 1.17, -.05], dist: 1.9, elev: .04, az: .06 } },
  // 6 an isolation room of its own (door, window); the cougher walks in (check)
  { t: L(5), remove: ['rg5', 'mc50', 'mc51', 'mc52'], add: [iso, stk('ok6', 'check', [2.3, IH + .8, -1.0], .18, { delay: T.door5 - L(5) + .3 })], camera: { target: [1.6, 1.4, -.5], dist: 7.6, elev: .12, az: .32 } },
  // 7 in the middle of an operation ... the power cuts (dark room, warning, cross)
  { t: L(6), remove: ['ok6', 'cloud'], add: [or, lamp, gloom, stk('wn7', 'warning', [TBL[0] - .6, 2.4, TBL[1] + .3], .14, { delay: T.cut6 - L(6) + .2, pulse: true }),
    stk('x7', 'cross', [TBL[0] + .6, 2.4, TBL[1] + .3], .13, { delay: T.cut6 - L(6) + .45, pulse: true })], camera: { target: [TBL[0], 1.35, TBL[1] + .2], dist: 4.2, elev: .12, az: .05, zoom: 'in' } },
  // 8 a generator starts by itself within seconds; the lamp flickers back (check)
  { t: L(7), remove: ['wn7', 'x7'], add: [gen, genCable, stk('ok8', 'check', [GEN[0], 2.3, GEN[1]], .15, { delay: T.sec7 - L(7) + .2 })],
    camera: { target: [10.2, .85, -1.8], dist: 5.0, elev: .14, az: .5 } },
  // 9 medicines and vaccines spoil in the heat (red thermometer, brown vials, fire, cross)
  { t: L(8), remove: ['ok8', 'house'], add: [houseOpen, shelf, stk('fi9', 'fire', [SH[0] + .3, 2.25, SH[1] + .2], .14, { delay: T.heat8 - L(8), pulse: true }),
    stk('x9', 'cross', [SH[0] - .35, 2.25, SH[1] + .2], .13, { delay: T.heat8 - L(8) + .35, pulse: true })], camera: { target: [SH[0] + .45, 1.15, SH[1]], dist: 2.9, elev: .06, az: .04, zoom: 'in' } },
  // 10 a medicine fridge, steady cold night and day (check, cycle)
  { t: L(9), remove: ['fi9', 'x9'], add: [fridge, stk('ok10', 'check', [-7.72, 2.35, -1.4], .13, { delay: T.steady9 - L(9) }), stk('cy10', 'arrows_cycle', [-8.3, 2.35, -1.4], .12, { delay: T.day9 - L(9) })],
    camera: { target: [-8.05, 1.15, -1.5], dist: 3.4, elev: .06, az: -.22 } },
  // 11 the heavy patient lies in the street, nothing to carry him (sick face, cross)
  { t: L(10), remove: ['ok10', 'cy10'], add: [mat, sick, wife, stk('sk11', 'face_sick', [PAT[0] + 1.4, .8, PAT[1]], .13, { delay: .4 }), stk('x11', 'cross', [PAT[0] + .6, 1.6, PAT[1]], .14, { delay: T.none10 - L(10) + .2, pulse: true })],
    camera: { target: [PAT[0] + .8, .55, PAT[1] + .3], dist: 4.4, elev: .2, az: -.2 } },
  // 12 an ambulance picks him up and backs in under the canopy of a dedicated emergency entrance (check)
  { t: L(11), remove: ['sk11', 'x11'], add: [amb, { ...er, delay: T.ent11 - L(11) - .2 }, stk('ok12', 'check', [DX, 4.3, 1.0], .18, { delay: T.er11 - L(11) + .3 })], camera: { target: [13.4, 1.2, 7.0], dist: 13, elev: .3, az: .06, zoom: 'out' } },
  // 13 a wheelchair can't climb the stairs: the casters bump and it rolls back (cross)
  { t: L(12), remove: ['ok12', 'mat'], add: [wch, rider, stk('x13', 'cross', [DX, 1.7, 3.0], .13, { delay: T.stairs12 - L(12) + .35, pulse: true })], camera: { target: [12.8, .75, 3.9], dist: 3.9, elev: .12, az: -.55, zoom: 'in' } },
  // 14 a ramp beside the stairs; the wheelchair rolls up, everyone goes in (check)
  { t: L(13), remove: ['x13'], add: [ramp, ...vis, stk('ok14', 'check', [11.6, 2.4, 3.2], .15, { delay: T.in13 - L(13) + .2 })], camera: { target: [12.2, .9, 4.2], dist: 7.0, elev: .17, az: -.6 } },
  // 15 the hospital that was once a doctor at his door: camera rises along the whole row
  { t: L(14), remove: ['ok14'], add: [stk('sp15', 'sparkles', [3, 5.2, -1], .3, { delay: .8 })], camera: { target: [2.5, 1.0, -.8], dist: 30, elev: .55, az: .45, zoom: 'out' } },
  // 16 CTA: the doctor walks up to the hall, everyone stands and cheers (thumbs up)
  { t: L(15), remove: ['sp15'], add: [stk('tu16', 'thumbs_up', [0, 0, 0], .15, { delay: .7, ...fol('doc', 'beak', [0, .45, 0]) })], camera: { target: [-3.0, 1.15, .4], dist: 6.4, elev: .1, az: .22, spin: .2 } },
];

const MIN = 1.5; for (let i = beats.length - 1; i > 0; i--) { const end = i + 1 < beats.length ? beats[i + 1].t : D;
  if (end - beats[i].t >= MIN && beats[i].t - beats[i - 1].t >= MIN) continue;
  const a = beats[i - 1], b = beats[i], dt = b.t - a.t, sh = o => ({ ...o, delay: (o.delay || 0) + dt });
  const rm = new Set(b.remove || []); a.add = [...(a.add || []).filter(o => !rm.has(o.id) || o.type !== 'sticker'), ...(b.add || []).map(sh)];
  a.remove = [...(a.remove || []), ...(b.remove || []).filter(id => !(a.add || []).some(o => o.id === id))];
  if (end - b.t > dt) a.camera = b.camera; beats.splice(i, 1); }

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'مستشفى القرية',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'courtyard', wallBand: '#6f9fb0', island: { w: 38, d: 26, depth: 3.2 }, pad: [-12, 17, -9, 9], sunElev: 60, sunAz: 25, turbidity: 2.5, motes: 0, clouds: 10, birds: 2,
    sfxBeds: [{ cat: 'street', idx: 0, gain: .03 }],
    sfxCough: { times: COUGH, gain: .05 }, sfxGen: { start: T.run7 - .5, end: L(8) + .8, gain: .045 }, sfxSiren: { start: L(11) + .1, end: T.er11 + .3, gain: .04 },
    sfxClicks: { times: [T.cut6 - .25], gain: .05 } },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats, min ' + Math.min(...plan.beats.map(b => b.end - b.start)).toFixed(2) + ' s');
