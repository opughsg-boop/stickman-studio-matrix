// "عايز تبني مدرسة في قرية؟" (user's own voice, 2026-12-06, 10 lines). Build-it-from-scratch chain, base pattern plans/cattle_barn.mjs (#45, liked).
// 1 a chalkboard (wordless scribbles) under a tree, kids sitting on the ground  2 rain: kids run, lesson over (cross)
// 3 a real-size classroom (7 x 5.6 m, 3 m walls, slab roof) (check) but dark inside (gloom, eyes, cross)  4 big north windows (back wall), soft light (sparkles, check)
// 5 summer: the room is an oven (sun, fire, fever, kids fan themselves)  6 roof raised to 4.2 m with high vents, hot air rises (arrows up), ceiling fans spin (check)
// 7 no water: four kids walk home (water drop, cross)  8 a 1000 L tank on the roof, a toilet block and a tap basin (drops, check)  9 the school running, camera rises  10 CTA: kids cheer
// Fixes of #45 weak points: key objects framed big in close-ups (board, windows, fans, tank, taps at >= 1/3 frame), kids seen from the board side (faces, not backs),
// no beat under 1.5 s (short beats are merged into the one before, sticker delays kept on time).
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const L = i => W(i);
const PI = Math.PI, R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(46);
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const cus = (id, parts, anim = 'grow', delay = 0) => ({ id, type: 'custom', pos: [0, 0, 0], params: { parts }, anim, delay, dust: false });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: o.anim || 'none' });
const fol = (key, field, off) => ({ follow: [key, field, off] });
const Bx = (size, pos, color, o = {}) => ({ shape: 'box', size, pos, color, rough: o.rough ?? .85, metal: o.metal || 0, rot: o.rot, opacity: o.opacity });
const Cy = (size, pos, color, o = {}) => ({ shape: 'cylinder', size, pos, color, rough: o.rough ?? .5, metal: o.metal || 0, rot: o.rot });

// ---------- layout: room x -3.5..3.5, z -3.6..2.0 (front +z open = cutaway); board on the left facing the kids, turned 18 deg toward the camera ----------
const FL = .25, X0 = -3.5, X1 = 3.5, Z0 = -3.6, Z1 = 2.0, CZ = (Z0 + Z1) / 2, H1 = 3.0, H2 = 4.2;
const BA = 1.25, Bd = [Math.sin(BA), Math.cos(BA)], Bl = [Math.cos(BA), -Math.sin(BA)], BP = [-2.6, -1.2];
const at = (r, s) => [BP[0] + Bd[0] * r + Bl[0] * s, BP[1] + Bd[1] * r + Bl[1] * s];
const T = { board0: W(0, 6), kids0: W(0, 8), tree0: W(0, 10), rain1: W(1, 3), end1: W(1, 5), room2: W(2, 1), roof2: W(2, 3), dark2: W(2, 7), see2: W(2, 10),
  win3: W(3, 1), north3: W(3, 4), light3: W(3, 5), sun3: W(3, 9), sum4: W(4, 2), oven4: W(4, 5), roof5: W(5, 1), hot5: W(5, 3), up5: W(5, 5), fan5: W(5, 6),
  water6: W(6, 2), walk6: W(6, 3), drink6: W(6, 6), wc6: W(6, 9), tank7: W(7, 1), roof7: W(7, 4), wc7: W(7, 5), tap7: W(7, 6), sch8: W(8, 1), stay8: W(8, 3), cta: L(9) };

// ---------- kids: library people scaled to real 8-11 year-old heights (1.22-1.40 m), sitting in two rows facing the board ----------
const KM = ['modular_men/Casual', 'modular_women/Casual', 'modular_men/Casual2', 'modular_women/Medieval', 'modular_men/Beach', 'modular_women/Adventurer', 'modular_men/Farmer', 'modular_women/Formal'];
const SEATS = [[1.7, -1.2], [1.7, -.4], [1.7, .4], [1.7, 1.2], [2.6, -1.2], [2.6, -.4], [2.6, .4], [2.6, 1.2]];
const KY = BA + PI - 2 * PI, WALKERS = [0, 4, 1, 5];   // front-most kids of each row walk out first (no one walks through a row-mate)
const kids = SEATS.map(([r, s], k) => {
  const h = 1.22 + ((k * 37) % 19) / 100, SG = -.45 * h, SY = FL - .45 * h, P = at(r + (k % 2) * .06, s), st = .12 * (s + 1.2) / .8 + (r > 2 ? .1 : 0);
  const K = (t, p, y, yaw, pose, gait) => [t, p[0], y, p[1], yaw, pose, gait];
  const ex = [7.5 + k * .35, 3.2 + (k % 4) * .5];
  const tk = [K(0, P, SG, KY, 'sitFloor'), K(T.kids0 + .2, P, SG, KY, 'sitFloor')];
  // rain: get up (anticipation lean), run out of the front and off to the right
  const g1 = T.rain1 + .15 + st;
  tk.push(K(g1, P, SG, KY, 'sitFloor'), K(g1 + .55, P, 0, KY, 'stand'), K(g1 + 1.4, [P[0], 2.9], 0, null, 'run', 'run'), K(g1 + 3.0, ex, 0, null, 'run', 'run'));
  // back, seated, as the roof closes
  tk.push(K(T.roof2 + .1, ex, 0, null, 'stand'), K(T.roof2 + .2, P, SY, KY, 'sitFloor'));
  // summer: fanning (staggered starts, different rates read as natural)
  tk.push(K(L(4) + .1 + k * .07, P, SY, KY, 'sitFloor'), K(L(4) + .5 + k * .07, P, SY, KY, 'sitFan'), K(T.fan5 + .3, P, SY, KY, 'sitFan'), K(T.fan5 + .9, P, SY, KY, 'sitFloor'));
  const hide = [[0, 0], [g1 + 2.9, 0], [g1 + 3.0, 1], [T.roof2 + .15, 1], [T.roof2 + .2, 0]];
  const w = WALKERS.indexOf(k);
  if (w >= 0) { const g2 = T.walk6 + w * .5, door = [P[0], 2.7], home = [8.2 + w * .4, 3.6 + w * .45], back = w === 0 ? [5.4, .85] : P;
    tk.push(K(g2, P, SY, KY, 'sitFloor'), K(g2 + .6, P, FL, KY, 'stand'), K(g2 + 2.2, door, 0, null, 'walk', 'walk'), K(g2 + 6.4, home, 0, null, 'walk', 'walk'),
      K(T.tank7 - .1, home, 0, null, 'stand'), K(T.tank7, back, w === 0 ? 0 : SY, w === 0 ? PI : KY, w === 0 ? 'stand' : 'sitFloor'));
    hide.push([g2 + 6.2, 0], [g2 + 6.3, 1], [T.tank7 - .05, 1], [T.tank7 + .02, 0]);
    if (w === 0) tk.push(K(T.tap7 - .3, back, 0, PI, 'stand'), K(T.tap7 + .3, back, 0, PI, 'pickReach'), K(L(8) - .2, back, 0, PI, 'pickReach'), K(L(8) + 1.6, P, SY, KY, 'sitFloor', 'walk'));
  }
  // CTA: everyone stands and cheers
  tk.push(K(L(9) + .1 + k * .05, P, SY, KY, 'sitFloor'), K(L(9) + .7 + k * .05, P, FL, KY - .4, 'stand'), K(L(9) + 1.2 + k * .05, P, FL, KY - .4, 'cheer'), K(D + 1, P, FL, KY - .4, 'cheer'));
  tk.sort((a, b) => a[0] - b[0]);
  return { id: 'kid' + k, type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: KM[k], height: h, link: 'kid' + k, seed: 20 + k, track: tk, hideK: hide } };
});
// teacher by the board, points at it; walks off in the rain, comes back with the room
const TP = at(.5, -1.35), TY = BA + .5;
const teacher = { id: 'teacher', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Suit', height: 1.75, link: 'teacher', seed: 9,
  track: [[0, TP[0], 0, TP[1], TY, 'stand'], [T.board0 - .2, TP[0], 0, TP[1], TY, 'stand'], [T.board0 + .3, TP[0], 0, TP[1], BA - PI / 2 - .3, 'point'], [T.tree0, TP[0], 0, TP[1], BA - PI / 2 - .3, 'point'],
    [T.tree0 + .6, TP[0], 0, TP[1], TY, 'stand'], [T.rain1 + .5, TP[0], 0, TP[1], TY, 'stand'], [T.rain1 + 3.5, 6.8, 0, 4.2, null, 'walk', 'walk'],
    [T.roof2 + .1, 6.8, 0, 4.2, null, 'stand'], [T.roof2 + .2, TP[0], FL, TP[1], TY, 'stand'], [L(9) + .3, TP[0], FL, TP[1], TY, 'stand'], [L(9) + .9, TP[0], FL, TP[1], TY + .4, 'cheer'], [D + 1, TP[0], FL, TP[1], TY + .4, 'cheer']],
  hideK: [[0, 0], [T.rain1 + 3.4, 0], [T.rain1 + 3.5, 1], [T.roof2 + .15, 1], [T.roof2 + .2, 0]] } };

// ---------- the chalkboard: green slate 1.8 x 1.1 in a wood frame on two legs, wordless chalk scribbles (a house, a sun, waves) ----------
const bw = (u, v, n = 0) => [BP[0] + Bl[0] * u + Bd[0] * n, v, BP[1] + Bl[1] * u + Bd[1] * n];
const boardParts = [Bx([1.8, 1.1, .05], bw(0, 1.35), '#2f4a3c', { rough: .95, rot: [0, BA, 0] }),
  ...[[0, 1.92, 1.92, .07], [0, .78, 1.92, .07]].map(([u, v, w, hh]) => Bx([w, hh, .07], bw(u, v), '#8a6240', { rough: .8, rot: [0, BA, 0] })),
  ...[-.95, .95].map(u => Bx([.07, 1.95, .07], bw(u, .98), '#8a6240', { rough: .8, rot: [0, BA, 0] })),
  Bx([1.7, .03, .09], bw(0, .82, .06), '#7a5536', { rot: [0, BA, 0] })];
const chalk = (u, v, len, ang) => Bx([len, .016, .006], bw(u, v, .032), '#e9ece6', { rough: 1, rot: [0, BA, ang] });
[[-.45, 1.25, .5, 0], [-.7, 1.25, .5, PI / 2], [-.2, 1.25, .5, PI / 2], [-.58, 1.58, .4, .75], [-.32, 1.58, .4, -.75],            // a house
  [.45, 1.6, .22, 0], [.45, 1.6, .22, PI / 2], [.45, 1.6, .22, PI / 4], [.45, 1.6, .22, -PI / 4],                                 // a sun
  ...[0, 1, 2, 3].map(k => [.15 + k * .17, 1.05, .17, k % 2 ? -.5 : .5])].forEach(a => boardParts.push(chalk(...a)));          // waves
const board = cus('board', boardParts, 'none');
const tree = glb('tree', 'nature_pack/CommonTree_3', -3.3, -2.9, 6.0, { rotY: .4, params: { sway: .012 } });
const cloud = obj('cloud', 'cloud', [0, 5.6, -.6], { w: 9, d: 5, count: 40, color: '#6b7178' });
const rain = obj('rain', 'rain', [0, 0, -.4], { w: 9, d: 6, h: 5.6, count: 360 });
const sun = obj('sun', 'sun', [1.5, 8.2, -6.5], { r: .8 });

// ---------- the classroom: plastered brick walls (cream with a blue-green dado), tiled floor, concrete slab roof ----------
const WALL = '#e7dcc6', DADO = '#7fa89b', SLAB = '#bdb7ab';
const sideWalls = (h) => [X0, X1].flatMap(x => [Bx([.22, h, Z1 - Z0], [x, h / 2, CZ], WALL, { rough: .95 }), Bx([.235, 1.1, Z1 - Z0 - .1], [x, .55, CZ], DADO, { rough: .7 })]);
const backSolid = [Bx([X1 - X0 + .22, H1, .22], [0, H1 / 2, Z0], WALL, { rough: .95 }), Bx([X1 - X0 - .1, 1.1, .235], [0, .55, Z0], DADO, { rough: .7 })];
const room = cus('room', [Bx([X1 - X0 + .1, FL, Z1 - Z0 + .1], [0, FL / 2, CZ], '#cfc6b4', { rough: .7 }), Bx([X1 - X0 + .14, FL - .02, .06], [0, FL / 2 - .01, Z1 + .06], '#a9a294'),
  ...Array.from({ length: 12 }, (_, k) => Bx([.012, .004, Z1 - Z0], [X0 + .3 + k * .58, .062, CZ], '#b3aa97')).map(q => ({ ...q, pos: [q.pos[0], FL + .002, q.pos[2]] })),                     // tile joints
  ...sideWalls(H1), Bx([X1 - X0 + .5, .2, Z1 - Z0 + .5], [0, H1 + .1, CZ], SLAB, { rough: .9 })], 'grow');
const backA = cus('backA', backSolid, 'none');
const gloom = cus('gloom', [Bx([X1 - X0 - .3, H1 - .05, Z1 - Z0 + .2], [0, (H1 - .05) / 2, CZ + .1], '#06080d', { opacity: .62, rough: 1 })], 'none');
// back (north) wall with three big windows 1.5 x 1.5 m, sill .9 m: wall strips, piers, dark green steel frames, see-through glass
const WX = [-2.2, 0, 2.2], WW = 1.5, WS = .9, WT = 2.4;
const backWin = cus('backB', [Bx([X1 - X0 + .22, WS, .22], [0, WS / 2, Z0], WALL, { rough: .95 }), Bx([X1 - X0 + .22, H1 - WT, .22], [0, (H1 + WT) / 2, Z0], WALL, { rough: .95 }),
  Bx([X1 - X0 - .1, WS, .235], [0, WS / 2, Z0], DADO, { rough: .7 }),
  ...[[X0, WX[0] - WW / 2], [WX[0] + WW / 2, WX[1] - WW / 2], [WX[1] + WW / 2, WX[2] - WW / 2], [WX[2] + WW / 2, X1]].map(([a, b]) => Bx([b - a + .11, WT - WS, .22], [(a + b) / 2, (WS + WT) / 2, Z0], WALL, { rough: .95 })),
  ...WX.flatMap(x => [Bx([WW, .06, .26], [x, WS, Z0], '#2f5a46', { metal: .4, rough: .5 }), Bx([WW, .06, .26], [x, WT, Z0], '#2f5a46', { metal: .4, rough: .5 }),
    Bx([.05, WT - WS, .12], [x, (WS + WT) / 2, Z0], '#2f5a46', { metal: .4, rough: .5 }), Bx([WW, .04, .12], [x, (WS + WT) / 2 + .2, Z0], '#2f5a46', { metal: .4, rough: .5 }),
    Bx([WW - .02, WT - WS, .012], [x, (WS + WT) / 2, Z0], '#cfe4ee', { opacity: .22, rough: .05 })])], 'grow');
// raised roof: a wall band 3.0-4.2 m with a row of high vents (hot air out), the slab lifted to 4.2 m
const band = []; [Z0].forEach(z => { for (let k = 0; k < 7; k++) { const x = X0 + .5 + k; band.push(Bx([.6, H2 - H1, .22], [x, (H1 + H2) / 2, z], WALL, { rough: .95 })); } });
[X0, X1].forEach(x => { for (let k = 0; k < 6; k++) band.push(Bx([.22, H2 - H1, .55], [x, (H1 + H2) / 2, Z0 + .3 + k * .95], WALL, { rough: .95 })); });
band.push(...[X0, X1].map(x => Bx([.22, .25, Z1 - Z0], [x, H2 - .125, CZ], WALL)), Bx([X1 - X0, .25, .22], [0, H2 - .125, Z0], WALL));
const roofHi = cus('roofHi', [...band, Bx([X1 - X0 + .5, .2, Z1 - Z0 + .5], [0, H2 + .1, CZ], SLAB, { rough: .9 })], 'grow');
const roomLow = cus('roomLow', [Bx([X1 - X0 + .5, .2, Z1 - Z0 + .5], [0, H1 + .1, CZ], SLAB, { rough: .9 })], 'none');
const fans = [[-1.2, -.6], [1.4, -.6]].map(([x, z], i) => obj('fan' + i, 'school_fan', [x, H2, z], { r: .62, rod: 1.4, spin: 7 + i, onK: [[0, 0], [T.fan5 + .2, 0], [T.fan5 + 1.4, 1]] }));

// ---------- water: a black 1000 L tank on a steel stand on the roof, a down pipe, a two-door toilet block and a tap basin outside ----------
const TK = [2.4, -2.4], TB = H2 + .2;
const tank = cus('tank', [...[[-.45, -.45], [-.45, .45], [.45, -.45], [.45, .45]].map(([a, b]) => Bx([.06, .6, .06], [TK[0] + a, TB + .3, TK[1] + b], '#6c7175', { metal: .6, rough: .4 })),
  Bx([1.1, .06, 1.1], [TK[0], TB + .62, TK[1]], '#6c7175', { metal: .6, rough: .4 }), Cy([1.1, 1.3], [TK[0], TB + 1.3, TK[1]], '#1d1f22', { rough: .45 }),
  Cy([.4, .1], [TK[0], TB + 2.0, TK[1]], '#2a2c30', { rough: .5 }), ...[.35, .7, 1.05].map(y => Cy([1.12, .03], [TK[0], TB + .65 + y, TK[1]], '#2a2c30', { rough: .5 })),
  Cy([.05, TB + .7], [X1 + .2, (TB + .7) / 2, -2.0], '#8f9599', { metal: .6, rough: .4 }), Cy([.05, 1.1], [X1 - .35, TB + .7, -2.0], '#8f9599', { metal: .6, rough: .4, rot: [0, 0, PI / 2] })], 'grow');
const WC = [5.6, -2.0];
const toilets = cus('wc', [Bx([2.4, 2.5, 2.0], [WC[0], 1.25, WC[1]], WALL, { rough: .95 }), Bx([2.42, 1.0, 2.02], [WC[0], .5, WC[1]], DADO, { rough: .7 }),
  Bx([2.7, .14, 2.3], [WC[0], 2.57, WC[1]], SLAB), ...[-.55, .55].flatMap(u => [Bx([.8, 1.95, .06], [WC[0] + u, .98, WC[1] + 1.01], '#3d6b55', { rough: .6 }),
    Cy([.03, .06], [WC[0] + u + .28, 1.0, WC[1] + 1.05], '#cfd3d6', { metal: .8, rough: .3, rot: [PI / 2, 0, 0] }), Bx([.5, .2, .04], [WC[0] + u, 2.25, WC[1] + 1.01], '#2b3036', { rough: .4 })])], 'grow');
const TAP = [5.4, .25];
const taps = cus('taps', [Bx([1.8, .12, .5], [TAP[0], .78, TAP[1]], '#c9c4ba', { rough: .8 }), Bx([1.8, .78, .1], [TAP[0], .39, TAP[1] - .2], '#bdb7ab'), Bx([1.8, .78, .1], [TAP[0], .39, TAP[1] + .2], '#bdb7ab'),
  Bx([1.7, .03, .4], [TAP[0], .84, TAP[1]], '#9aa3a8', { metal: .5, rough: .3 }), Bx([1.9, 1.0, .12], [TAP[0], 1.3, TAP[1] - .3], '#d9d3c6'),
  Cy([.04, 1.8], [TAP[0], 1.45, TAP[1] - .22], '#8f9599', { metal: .6, rough: .4, rot: [0, 0, PI / 2] }),
  ...[-.6, 0, .6].flatMap(u => [Cy([.03, .14], [TAP[0] + u, 1.38, TAP[1] - .16], '#d6dadd', { metal: .9, rough: .2, rot: [PI / 2, 0, 0] }), Cy([.025, .07], [TAP[0] + u, 1.33, TAP[1] - .09], '#d6dadd', { metal: .9, rough: .2 })]),
  Cy([.012, .45], [TAP[0], 1.08, TAP[1] - .09], '#bfe3f2', { rough: .05 })], 'grow');

// ---------- surroundings: palms, bushes, grass, kept out of the camera side (+z) ----------
const world = [];
[[-10, -8, 9.5, 1], [10.5, -7.5, 8.5, 2], [-7, -9.5, 8, 3]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.9, params: { sway: .01, ph: i } })));
[[-5.0, -4.2, 1.0, 'nature_pack/Bush_1'], [8.0, -3.6, 1.0, 'nature_pack/Bush_2'], [-5.4, 2.4, .6, 'ph/shrub_01'], [8.6, .8, .7, 'ph/shrub_02']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
for (let i = 0, n = 0; i < 600 && n < 30; i++) { const x = -10 + R() * 20, z = -6 + R() * 12; if (x > -4.3 && x < 7.3 && z > -4.3 && z < 3.4) continue; if (x > 6 && z > 2 && z < 6) continue;
  world.push(glb('gr' + n, ['nature_pack/Grass', 'nature_pack/Grass_2', 'nature_pack/Grass_Short'][n % 3], x, z, .3 + R() * .25, { rotY: R() * 6, params: { sway: .03, ph: n } })); n++; }

const KC = [-1.0, .55, -.65];   // centre of the seated kids
const beats = [
  // 1 want to build a village school? a board (point down) ... sit the kids under a tree (ring)
  { t: 0, add: [board, tree, teacher, ...kids, ...world], camera: { target: [-1.4, 1.2, -1.0], dist: 9.0, elev: .2, az: .15, zoom: 'in' } },
  { t: T.board0 - .1, add: [stk('pd1', 'point_down', [...bw(0, 2.25)], .2, { delay: .1 })], camera: { target: [-2.1, 1.1, -1.0], dist: 4.0, elev: .1, az: -.1 } },
  { t: T.kids0 - .1, remove: ['pd1'], add: [stk('ok1', 'check', [-1.0, 1.6, -.6], .14, { delay: .5 })], camera: { target: [-1.3, .8, -.8], dist: 4.6, elev: .14, az: -.6, zoom: 'out' } },
  // 2 rain: the kids jump up and run, the lesson is over (cross)
  { t: L(1), remove: ['ok1'], add: [cloud, rain, stk('x2', 'cross', [-2.0, 2.4, -1.0], .18, { delay: T.end1 - L(1) + .2, pulse: true })],
    camera: { target: [.5, 1.3, -.2], dist: 9.5, elev: .16, az: .3, zoom: 'out' } },
  // 3 a room with walls and a roof rises (check) ... but it is dark, the kids can't see the board (gloom, eyes, cross)
  { t: L(2), remove: ['x2'], add: [room, backA, roomLow], camera: { target: [0, 1.6, CZ], dist: 13.0, elev: .2, az: .25 } },
  { t: T.roof2, remove: ['cloud', 'rain', 'tree'], add: [stk('ok3', 'check', [0, H1 + 1.0, CZ], .2, { delay: .4 })], camera: { target: [0, 1.5, CZ], dist: 12.0, elev: .14, az: .12 } },
  { t: T.dark2 - .15, remove: ['ok3'], add: [gloom, stk('ey3', 'eyes', [-.6, 1.5, -.4], .13, { delay: .2 }), stk('x3', 'cross', [...bw(0, 2.2)], .15, { delay: T.see2 - T.dark2 + .4, pulse: true })],
    camera: { target: [-1.6, 1.0, -.9], dist: 4.8, elev: .1, az: -.35, zoom: 'in' } },
  // 4 big windows on the north (back) wall: soft daylight, no direct sun (sparkles, check)
  { t: L(3), remove: ['ey3', 'x3', 'backA'], add: [backWin], camera: { target: [0, 1.5, Z0 + 1], dist: 7.2, elev: .1, az: .12, zoom: 'out' } },
  { t: T.light3 - .1, remove: ['gloom'], add: [stk('sp4', 'sparkles', [0, 1.7, Z0 + .6], .18, { delay: .2 }), stk('ok4', 'check', [...bw(0, 2.2)], .15, { delay: T.sun3 - T.light3 + .3 })],
    camera: { target: [-1.5, 1.0, -1.2], dist: 5.2, elev: .1, az: -.45 } },
  // 5 summer: the class is an oven (sun, fire, fever), the kids fan their faces
  { t: L(4), remove: ['sp4', 'ok4'], add: [sun, stk('fi5', 'fire', [.6, H1 + .9, CZ], .22, { delay: T.oven4 - L(4) + .1, pulse: true }), stk('fv5', 'face_fever', [-.3, 1.55, -.2], .14, { delay: .8 })],
    camera: { target: [-.9, .8, -.5], dist: 4.2, elev: .1, az: -.65, zoom: 'in' } },
  // 6 the roof goes up, hot air rises out of the high vents (arrows up) ... and fans (spin, check)
  { t: L(5), remove: ['fi5', 'fv5', 'roomLow', 'sun'], add: [roofHi, ...[-1.5, .3, 2.1].map((x, k) => stk('au6' + k, 'arrow_up', [x, 2.9, Z0 + .5], .26, { delay: T.up5 - L(5) - .3 + k * .25 }))],
    camera: { target: [0, 2.5, CZ], dist: 9.5, elev: .1, az: .15, zoom: 'out' } },
  { t: T.fan5 - .1, remove: ['au60', 'au61', 'au62'], add: [...fans, stk('ok6', 'check', [.25, 3.6, -1.0], .14, { delay: 1.1 })], camera: { target: [.1, 2.5, -.6], dist: 4.8, elev: .02, az: -.2, zoom: 'in' } },
  // 7 no water: four kids walk home to drink or use the toilet (drop, cross)
  { t: L(6), remove: ['ok6'], add: [stk('wd7', 'water_drop', [-.4, 1.6, .6], .15, { delay: T.water6 - L(6) + .1 }), stk('x7', 'cross', [.4, 1.6, .6], .14, { delay: T.water6 - L(6) + .5 })],
    camera: { target: [2.0, 1.0, .8], dist: 9.5, elev: .18, az: .35 } },
  // 8 a water tank on the roof (drop), toilets and taps (check)
  { t: L(7), remove: ['wd7', 'x7'], add: [tank, stk('wd8', 'water_drop', [TK[0], TB + 2.5, TK[1]], .2, { delay: T.roof7 - L(7) })], camera: { target: [2.6, 4.4, -2.2], dist: 7.5, elev: .3, az: .45 } },
  { t: T.wc7 - .1, remove: ['wd8'], add: [toilets, taps, stk('ok8', 'check', [TAP[0], 2.2, TAP[1]], .14, { delay: .9 })], camera: { target: [5.2, 1.2, -.3], dist: 5.0, elev: .14, az: 1.0, zoom: 'in' } },
  // 9 the finished school: the kids stay; camera rises (sparkles)
  { t: L(8), remove: ['ok8'], add: [stk('sp9', 'sparkles', [0, H2 + 1.0, CZ], .2, { delay: .6 })], camera: { target: [1.0, 1.6, -.9], dist: 15.0, elev: .5, az: .35, zoom: 'out' } },
  // 10 CTA: the kids stand and cheer (thumbs up)
  { t: L(9), remove: ['sp9'], add: [stk('tu10', 'thumbs_up', [0, 0, 0], .15, { delay: .5, ...fol('teacher', 'beak', [0, .5, 0]) })], camera: { target: [-1.3, 1.0, -.7], dist: 5.4, elev: .1, az: -.55, spin: .25 } },
];

// merge any beat shorter than 1.5 s into the one before (keep sticker timings), so every camera hold lasts >= 1.5 s
const MIN = 1.5; for (let i = beats.length - 1; i > 0; i--) { const end = i + 1 < beats.length ? beats[i + 1].t : D;
  if (end - beats[i].t >= MIN && beats[i].t - beats[i - 1].t >= MIN) continue;
  const a = beats[i - 1], b = beats[i], dt = b.t - a.t, sh = o => ({ ...o, delay: (o.delay || 0) + dt, params: o.params?.delay != null ? { ...o.params, delay: o.params.delay + dt } : o.params });
  const rm = new Set(b.remove || []); a.add = [...(a.add || []).filter(o => !rm.has(o.id) || !['sticker'].includes(o.type)), ...(b.add || []).map(sh)];
  a.remove = [...(a.remove || []), ...(b.remove || []).filter(id => !(a.add || []).some(o => o.id === id))]; a.modes = { ...(a.modes || {}), ...(b.modes || {}) };
  if (end - b.t > dt) a.camera = b.camera; beats.splice(i, 1); }

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'مدرسة القرية',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 26, d: 20, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 9, soilTint: [1.02, .96, .86], horizon: 'nile', cover: 'low',
    haze: .45, sunElev: 50, sunAz: 25, turbidity: 2.5, water: '#7f9a8f', waves: 0, foam: false, birds: 3, birdModel: 'Stork', motes: .4, clouds: 12,
    sfxBeds: [{ cat: 'bird', idx: 0, gain: .02 }, { cat: 'rain', idx: 0, gain: .03, start: T.rain1 - .2, end: T.roof2 + .6, fade: .6 }],
    sfxCalls: [{ cat: 'water', idx: 0, times: [T.tap7 + .1], dur: 1.6, gain: .045 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats, min ' + Math.min(...plan.beats.map(b => b.end - b.start)).toFixed(2) + ' s');
