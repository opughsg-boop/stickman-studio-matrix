// "عايز تعمل محل عصير قصب؟" (user's own voice, 2026-12-06, 19 lines, 65.7 s). Build-it-from-scratch chain on env.ground:'city' (corner shop, base falafel_shop).
// 1 a man squeezes a cane stalk between both hands  2 no drop (cross), the cane falls  3 cutaway: juice beads locked in dry fibres, steel plates crush the section
// 4 a stainless roller press, he turns the flywheel crank (left palm drives the gear angle) and feeds the cane, juice runs into a glass mug (check)
// 5 two mugs later his arm is done, a queue forms on the sidewalk (cross)  6 a motor + V-belt: the gears turn by themselves (check)
// 7 the juice comes out warm and goes dark (cross)  8 side by side: a cut apple browns like the juice  9 pressed over ice, a customer drinks at once (check)
// 10 the cane bundle outside: dust + flies (cross)  11 a glass display case closes around it (check)  12 bagasse piles knee-high in front of the press (cross)
// 13 the strips fly into a blue barrel; outside a cow eats bagasse beside two sacks (check)  14 sticky juice floor, a customer slips (anticipation, hold) (cross)
// 15 glossy tiles, a drain, the floor washed to the drain with a squeegee (check)  16 summer: the queue runs down the street (4x the first queue) (cross)
// 17 the pane over the presses slides up (sidewalk window) and a second press arrives (check)  18 the modern shop, camera rises  19 CTA: the presser waves.
// Step up (#50, base falafel 76 + cattle_barn 80):
//  motion  - (1) the press gear angle is solved from the presser's left palm every frame (crank contact by construction), (2) the fed cane runs from the right palm
//            into the roller nip, (3) held cane rides both palms then falls with gravity, (4) mugs ride the customer's palm and tip to the lips, (5) the slip has
//            anticipation (lean in), a slide + backward pitch and a held flail before recovery; queue members walk to their new slots.
//  camera  - payoff objects framed big: press close-ups at 1.3-1.9 m, mug/apple at .6-.8 m, fibre cutaway at .9 m; the "bigger" queue is 20 people (5 before).
//  graphics- stainless press with 40-tooth flywheel gear, pinion, grooved rollers, motor + belt; green-yellow frothy juice that darkens; glossy tiles + drain.
//  realism - real sizes (press table .79 m, rollers 6 cm, 2.3-2.6 m canes, .3 l mugs, knee-high .5 m pile), library people, cow (animals_pack), real SFX (Mixkit).
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const L = i => W(i);
const PI = Math.PI;
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0, anim = 'none', delay = 0) => ({ id, type, pos, rotY, params, anim, delay, dust: false });
const K = (t, x, z, y, yaw, pose, gait) => [t, x, y, z, yaw, pose, gait];

const T = { hat0: W(0, 5), sq0: W(0, 8), hurt1: W(1, 2), drop1: W(1, 5), fib2: W(2, 6), pr2: W(2, 9), brk2: W(2, 11), press3: W(3, 1), crank3: W(3, 3),
  cups4: W(4, 2), arm4: W(4, 3), tired4: W(4, 4), q4: W(4, 5), mot5: W(5, 1), gear5: W(5, 2), warm6: W(6, 3), dark6: W(6, 5), ox7: W(7, 8), apple7: W(7, 10),
  ice8: W(8, 2), cust8: W(8, 3), drink8: W(8, 4), cane9: W(9, 1), fly9: W(9, 4), dust9: W(9, 5), case10: W(10, 2), clean10: W(10, 4),
  bag11: W(11, 1), full11: W(11, 4), knee11: W(11, 7), bin12: W(12, 2), feed12: W(12, 4), fuel12: W(12, 7), floor13: W(13, 1), stick13: W(13, 2), slip13: W(13, 6),
  tile14: W(14, 1), drain14: W(14, 3), wash14: W(14, 4), sum15: W(15, 1), q15: W(15, 3), st15: W(15, 5), win16: W(16, 1), two16: W(16, 4),
  mod17: W(17, 2), cane17: W(17, 5), cta: L(18) };

// ---------- layout: shop front wall at z 0 (x -3..3), interior to -z, floor top .12; sidewalk z 0..2.85; road z 3..10 ----------
const FT = .12, PA = [1.2, FT, -.95], PB = [2.15, FT, -.95];            // press A / B (origin on the floor, front +z)
const SPOUT = [PA[0] + .12, FT + .81, PA[2] + .2];                          // mug spot under the spout
const W0 = [1.04, -1.56];                                                   // presser's spot behind press A (left palm on the crank)
const BAR = [-.55, 1.5], BH = .75;                                                    // barrel on the sidewalk (empty mug, then the fibre cutaway)
const glassIn = [[0, 1], [L(3) - .1, 1], [L(3), 0], [L(9) - .1, 0], [L(9), 1], [L(11) - .1, 1], [L(11), 0], [L(15) - .1, 0], [L(15), 1]];
const shop = obj('shop', 'fs_shop', [0, 0, 0], { light: 5, noCounter: true, wall: '#e8dcc0', glassK: glassIn, takeK: [[0, 0], [T.win16 - .1, 0], [T.win16 + .7, 1]] });
const floor = obj('floor', 'cj_floor', [0, 0, 0], { stickyK: [[0, 0], [T.floor13 - .1, 0], [T.stick13 + .4, 1], [T.tile14 + .3, 1], [T.tile14 + .6, 0]],
  tileK: [[0, 0], [T.tile14 - .1, 0], [T.tile14 + .6, 1]], drainK: [[0, 0], [T.drain14 - .1, 0], [T.drain14, 1]], washK: [[0, 0], [T.wash14 - .1, 0], [L(15) - .1, 1]], drain: [-.2, -1.6] });
const CRK = [[0, 0], [T.crank3 - .3, 0], [T.crank3 + .2, 1], [T.tired4 - .5, 1], [T.tired4, 0]];                // crank speed 0..1 (gear angle = its integral)
const pressA = obj('pressA', 'cj_press', PA, { link: 'pA', caneBy: 'cook', caneHand: 'L', crankK: CRK, crankHz: .85,
  showK: [[0, 0], [T.press3 - .45, 0], [T.press3 - .4, 1]],
  feedK: [[0, 0], [T.crank3, 0], [T.crank3 + .05, 1], [T.tired4 - .1, 1], [T.tired4, 0], [T.gear5 - .3, 0], [T.gear5 - .25, 1], [L(6) + .4, 1], [L(6) + .45, 0], [L(8), 0], [L(8) + .05, 1], [T.ice8 + .6, 1], [T.ice8 + .65, 0],
    [L(16) + 1.2, 0], [L(16) + 1.25, 1]],
  flowK: [[0, 0], [T.crank3 + .3, 0], [T.crank3 + .6, 1], [T.tired4 - .2, 1], [T.tired4 + .1, 0], [T.gear5 + .1, 0], [T.gear5 + .3, 1], [L(6) + .3, 1], [L(6) + .5, 0], [T.ice8 - .2, 0], [T.ice8, 1], [T.ice8 + .5, 1], [T.ice8 + .7, 0],
    [L(16) + 1.3, 0], [L(16) + 1.5, 1]],
  motorK: [[0, 0], [T.mot5 - .1, 0], [T.mot5 + .5, 1]], motorT: T.gear5 - .25, hz: .9, chromeK: [[0, 0], [L(16), 0], [L(16) + 1, 1]] });
const pressB = obj('pressB', 'cj_press', PB, { motorK: [[0, 1]], motorT: T.two16, hz: .9, caneBy: 'cook2', caneHand: 'L', feedK: [[0, 0], [T.two16 + .6, 0], [T.two16 + .65, 1]],
  flowK: [[0, 0], [T.two16 + .7, 0], [T.two16 + 1, 1]], showK: [[0, 0], [T.two16 - .15, 0], [T.two16 - .1, 1]] }, 0, 'grow');
// mugs: A (hand-crank, two cups), C (warm, darkens; apple beside), D (over ice, the customer drinks), B2/B3 two full mugs on the table
const mug = (id, pos, o) => obj(id, 'cj_mug', [0, 0, 0], { pos, ...o });
const mugE = mug('mugE', [BAR[0], BH, BAR[1]], { fillK: [[0, 0]], showK: [[0, 0], [T.hurt1, 0], [T.hurt1 + .05, 1], [L(2) + .4, 1], [L(2) + .45, 0]] });
const mugA = mug('mugA', SPOUT, { fillK: [[0, 0], [T.crank3 + .6, 0], [T.cups4, 1]], showK: [[0, 0], [T.press3 - .45, 0], [T.press3 - .4, 1], [T.mot5 - .05, 1], [T.mot5, 0]] });
const mugB2 = mug('mugB2', [PA[0] - .08, FT + .81, PA[2] + .17], { showK: [[0, 0], [T.cups4 - .1, 0], [T.cups4 - .05, 1], [T.mot5 - .05, 1], [T.mot5, 0]] });
const mugB3 = mug('mugB3', [PA[0] - .12, FT + .81, PA[2] + .14], { showK: [[0, 0], [T.cups4 + .2, 0], [T.cups4 + .25, 1], [T.mot5 - .05, 1], [T.mot5, 0]] });
const mugC = mug('mugC', SPOUT, { fillK: [[0, 0], [T.gear5 + .3, 0], [L(6) + .4, 1]], darkK: [[0, 0], [T.dark6 - .3, 0], [L(7), .45], [T.ox7, .55], [L(8) - .2, .9]],
  showK: [[0, 0], [T.mot5, 0], [T.mot5 + .05, 1], [L(8) - .1, 1], [L(8) - .05, 0]] });
const mugD = mug('mugD', SPOUT, { fillK: [[0, 0], [T.ice8, 0], [T.ice8 + .7, 1]], iceK: [[0, 0], [L(8) - .05, 0], [L(8), 1]], rideBy: 'cust', hand: 'R', rotY: -PI / 2,
  rideK: [[0, 0], [T.cust8 - .1, 0], [T.cust8 + .25, 1]], tiltK: [[0, 0], [T.drink8 - .1, 0], [T.drink8 + .3, .55], [L(9) - .2, .55], [L(9), 0]],
  showK: [[0, 0], [L(8) - .05, 0], [L(8), 1], [L(9) + .3, 1], [L(9) + .35, 0]] });
const apple = obj('apple', 'cj_apple', [PA[0] - .12, FT + .83, PA[2] + .14], { darkK: [[0, 0], [T.ox7 - .2, 0], [L(8) - .3, 1]], showK: [[0, 0], [L(7) - .05, 0], [L(7), 1], [L(8) - .1, 1], [L(8) - .05, 0]] });
const board = { id: 'board', type: 'glb', pos: [PA[0] - .12, FT + .81, PA[2] + .14], rotY: 0, anim: 'none', delay: 0, dust: false, params: { model: 'ph/wooden_cutting_board', height: .02 } };
const held = obj('held', 'cj_held', [0, 0, 0], { by: 'cook', len: .95, dropT: T.hurt1 + .1, showK: [[0, 0], [T.hat0 + .35, 0], [T.hat0 + .4, 1], [L(3) - .2, 1], [L(3) - .15, 0]] });
const barrel = { id: 'barrel', type: 'glb', pos: [BAR[0], 0, BAR[1]], rotY: 0, anim: 'none', delay: 0, dust: false, params: { model: 'ph/wooden_crate_01', height: BH } };
const fibre = obj('fibre', 'cj_fibre', [BAR[0], BH, BAR[1]], { r: .15, plateK: [[0, 0], [T.fib2, 0], [T.fib2 + .05, 1]], pressK: [[0, 0], [T.pr2 - .1, 0], [T.brk2 + .3, 1]],
  showK: [[0, 0], [L(2) + .4, 0], [L(2) + .45, 1], [L(3) + .3, 1], [L(3) + .35, 0]] });
const canes = obj('canes', 'cj_canes', [-.4, 0, 0], { dustK: [[0, 0], [T.cane9, 0], [T.dust9 + .3, 1], [T.clean10, 1], [T.clean10 + .5, 0]], caseK: [[0, 0], [T.case10 - .1, 0], [T.case10 + .6, 1]] });
const flies = obj('flies', 'fs_flies', [0, 0, 0], { t0: T.fly9 - .7, n: 16, targets: [[-.6, 1.2, .3], [-.3, 1.5, .3], [0, 1.0, .32], [-.15, 1.75, .28], [.2, 1.35, .3]], scale: 2.4, dust: 70, dustX: -.4, dustZ: .9,
  showK: [[0, 1], [T.case10 + .4, 1], [T.case10 + .45, 0]] });
const pile = obj('pile', 'cj_pile', [0, 0, 0], { at: [PA[0] - .05, -.5], rad: .62, squash: .65, n: 170, bin: [-.55, -.75], feed: [-4.5, 1.7],
  pileK: [[0, 0], [T.bag11 - .2, 0], [T.knee11, 1]], binK: [[0, 0], [T.bin12 - .5, 0], [T.bin12 + .8, 1]], binShowK: [[0, 0], [L(12) - .05, 0], [L(12), 1]], feedK: [[0, 0], [L(12) - .05, 0], [L(12), 1]] });
const cow = { id: 'cow', type: 'glb', pos: [-5.75, 0, 1.75], rotY: PI / 2, anim: 'none', delay: 0, dust: false, params: { model: 'animals_pack/Cow', height: 1.4, clip: 'Eating' } };
const sqg = obj('sqg', 'cj_squeegee', [0, 0, 0], { by: 'cook', floor: FT, showK: [[0, 0], [T.wash14 - .45, 0], [T.wash14 - .4, 1], [L(15) - .1, 1], [L(15) - .05, 0]] });

// ---------- people ----------
// presser (Worker 1.74): squeezes the cane on the sidewalk, then works the press from behind (left palm on the crank knob, right palm feeding the cane)
const [wx, wz] = W0;
const cook = { id: 'cook', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Worker', height: 1.74, link: 'cook', seed: 3, crankAmp: [0, 0, 0],
  reach: [{ s: 'R', k: [[0, 0], [T.crank3 - .35, 0], [T.crank3 - .05, 1], [T.tired4 - .2, 1], [T.tired4 + .15, 0]], crank: { pos: PA, K: CRK, hz: .85 } }],
  track: [K(0, -1.3, 1.55, 0, 0, 'stand'), K(T.hat0, -1.3, 1.55, 0, 0, 'stand'), K(T.hat0 + .4, -1.3, 1.55, 0, 0, 'holdBoth'), K(T.sq0 - .1, -1.3, 1.55, 0, 0, 'holdBoth'), K(T.sq0 + .3, -1.3, 1.55, 0, 0, 'squeeze'),
    K(T.hurt1, -1.3, 1.55, 0, 0, 'squeeze'), K(T.hurt1 + .3, -1.3, 1.55, 0, 0, 'tired'), K(L(2), -1.3, 1.55, 0, 0, 'tired'), K(L(2) + .5, -1.3, 1.55, 0, -.6, 'look'), K(L(3) - .3, -1.3, 1.55, 0, -.6, 'look'),
    // behind press A (inside) from line 4
    K(L(3) - .27, wx, wz, FT, 0, 'stand'), K(T.crank3 - .4, wx, wz, FT, 0, 'stand'), K(T.crank3 - .1, wx, wz, FT, 0, 'crankR'), K(T.tired4 - .15, wx, wz, FT, 0, 'crankR'), K(T.tired4 + .25, wx, wz, FT, 0, 'tired'),
    K(L(5) + .2, wx, wz, FT, 0, 'tired'), K(T.gear5 - .4, wx, wz, FT, 0, 'feedL'), K(L(6) + .3, wx, wz, FT, 0, 'feedL'), K(L(6) + .7, wx, wz, FT, 0, 'stand'), K(L(8) - .2, wx, wz, FT, 0, 'stand'), K(L(8) + .1, wx, wz, FT, 0, 'feedL'),
    K(T.ice8 + .6, wx, wz, FT, 0, 'feedL'), K(T.ice8 + .9, wx, wz, FT, 0, 'stand'),
    // line 12: steps beside the pile (knee-high comparison), line 15: washes the floor to the drain with a squeegee
    K(L(11) + .1, wx, wz, FT, 0, 'stand'), K(L(11) + 1.0, .45, -1.1, FT, null, 'walk', 'walk'), K(L(11) + 1.3, .45, -1.1, FT, PI / 2 + .3, 'look'), K(L(12) + .6, .45, -1.1, FT, PI / 2 + .3, 'look'),
    K(T.bin12 + .9, .45, -1.1, FT, PI / 2 + .3, 'cheer'), K(L(13) - .3, .45, -1.1, FT, PI / 2 + .3, 'stand'), K(L(13), .45, -1.1, FT, PI / 2 + .3, 'stand'), K(L(13) + .9, 1.0, -2.2, FT, null, 'walk', 'walk'),
    K(L(13) + 1.2, 1.0, -2.2, FT, -2.4, 'stand'), K(T.slip13 + .3, 1.0, -2.2, FT, -2.4, 'gasp'), K(L(14), 1.0, -2.2, FT, -2.4, 'stand'), K(T.wash14 - .8, -1.6, -3.0, FT, null, 'walk', 'walk'),
    K(T.wash14 - .4, -1.6, -3.0, FT, .55, 'holdBoth'), K(L(15) - .3, -.7, -2.35, FT, .55, 'holdBoth', 'walk'), K(L(15), -.7, -2.35, FT, .55, 'stand'),
    // back at press A for the window, waves at the end
    K(L(15) + .6, wx, wz, FT, 0, 'stand'), K(L(16) + 1.0, wx, wz, FT, 0, 'stand'), K(L(16) + 1.2, wx, wz, FT, 0, 'feedL'), K(T.cta - .2, wx, wz, FT, 0, 'feedL'),
    K(T.cta + .3, wx, wz, FT, 0, 'stand'), K(T.cta + .7, wx, wz, FT, 0, 'ctaWave'), K(D + 1, wx, wz, FT, 0, 'ctaWave')] } };
const cook2 = { id: 'cook2', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Casual2', height: 1.72, link: 'cook2', seed: 5,
  track: [K(0, PB[0] + .16, wz, FT, 0, 'stand'), K(T.two16 + .3, PB[0] + .16, wz, FT, 0, 'stand'), K(T.two16 + .6, PB[0] + .16, wz, FT, 0, 'feedL'), K(T.cta + .4, PB[0] + .16, wz, FT, 0, 'feedL'),
    K(T.cta + .8, PB[0] + .16, wz, FT, 0, 'ctaWave'), K(D + 1, PB[0] + .16, wz, FT, 0, 'ctaWave')], hideK: [[0, 1], [T.two16 - .1, 1], [T.two16 - .05, 0]] } };
// the ice-mug customer (inside, left of the press): takes the mug from the spout and drinks
const CX = PA[0] + .52, CZ = PA[2] + .3;
const cust = { id: 'cust', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Casual', height: 1.76, link: 'cust', seed: 9,
  reach: [{ s: 'R', k: [[0, 0], [T.cust8 - .4, 0], [T.cust8 - .05, 1], [T.cust8 + .3, 1], [T.cust8 + .6, 0]], pt: [SPOUT[0] - .02, SPOUT[1] + .07, SPOUT[2]] },
    { s: 'R', k: [[0, 0], [T.drink8 - .4, 0], [T.drink8 + .1, 1], [L(9) - .3, 1], [L(9), 0]], pt: [CX - .13, 1.6, CZ] }],
  track: [K(0, CX, CZ, FT, -PI / 2, 'stand'), K(T.cust8 - .35, CX, CZ, FT, -PI / 2, 'stand'), K(T.cust8 + .1, CX, CZ, FT, -PI / 2, 'holdUp'), K(T.drink8 - .15, CX, CZ, FT, -PI / 2, 'holdUp'),
    K(T.drink8 + .25, CX, CZ, FT, -PI / 2, 'drink'), K(L(9) - .2, CX, CZ, FT, -PI / 2, 'drink'), K(L(9) + .1, CX, CZ, FT, -PI / 2, 'cheer'), K(D + 1, CX, CZ, FT, -PI / 2, 'cheer')],
  hideK: [[0, 1], [L(8) - .05, 1], [L(8), 0], [L(9) + .3, 0], [L(9) + .35, 1]] } };
// the slipping customer (line 14): walks in by the door, leans in (anticipation), slides and pitches back with arms up, holds, recovers
const tS = T.slip13;
const slip = { id: 'slip', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'slip', seed: 13,
  track: [K(0, -2.1, 1.3, 0, PI, 'stand'), K(L(13) - .3, -2.1, 1.3, 0, PI, 'stand'), K(L(13) + .6, -2.1, .3, 0, null, 'walk', 'walk'), K(L(13) + 1.4, -2.1, -.6, FT, null, 'walk', 'walk'),
    K(tS - .6, -1.0, -1.35, FT, null, 'walk', 'walk'), K(tS - .35, -1.0, -1.35, FT, 2.1, 'stand'), K(tS - .05, -1.0, -1.35, FT, 2.1, 'look'), K(tS + .25, -.78, -1.47, FT, 2.1, 'cheer'),
    K(tS + .85, -.78, -1.47, FT, 2.1, 'cheer'), K(tS + 1.3, -.78, -1.47, FT, 2.1, 'recoil'), K(tS + 1.8, -.78, -1.47, FT, 2.1, 'stand'), K(L(14) + 1.2, -2.1, -.5, FT, null, 'walk', 'walk'), K(L(14) + 2.2, -2.1, 1.0, 0, null, 'walk', 'walk')],
  pitchK: [[0, 0], [tS - .3, 0], [tS - .05, .09], [tS + .25, -.42], [tS + .85, -.38], [tS + 1.4, -.05], [tS + 1.8, 0]],
  hideK: [[0, 1], [L(13) - .3, 1], [L(13) - .25, 0], [L(14) + 2.1, 0], [L(14) + 2.2, 1]] } };
// the queue: 5 people at line 5 (to the door), 20 in summer (line 16) along the whole sidewalk; at line 17 the heads move to the two window spots
const QM = [['modular_men/Casual', 1.76], ['modular_women/Casual', 1.62], ['modular_men/Suit', 1.8], ['modular_men/Worker', 1.74], ['modular_women/Formal', 1.65], ['modular_men/Farmer', 1.72],
  ['modular_women/Worker', 1.64], ['modular_men/Casual2', 1.7], ['modular_men/Adventurer', 1.77], ['modular_women/Medieval', 1.6], ['modular_men/Casual', 1.73], ['modular_women/Suit', 1.66],
  ['modular_men/Suit', 1.78], ['modular_women/Casual', 1.6], ['modular_men/Worker', 1.71], ['modular_men/Farmer', 1.74], ['modular_women/Formal', 1.63], ['modular_men/Casual2', 1.75],
  ['modular_women/Worker', 1.62], ['modular_men/Adventurer', 1.76]];
const slot = k => k === 0 ? [-2.1, .75, PI] : [-1.75 + k * .82, 1.35, -PI / 2];
const queue = QM.map(([model, h], k) => { const [x, z, yaw] = slot(k), tk = [K(0, x, z, 0, yaw, 'stand')];
  if (k % 4 === 2) tk.push(K(T.st15 + .1, x, z, 0, yaw, 'stand'), K(T.st15 + .5, x, z, 0, yaw, 'handsHips'), K(L(16) - .2, x, z, 0, yaw, 'handsHips'), K(L(16) + .1, x, z, 0, yaw, 'stand'));
  if (k < 2) { const wx2 = k === 0 ? PA[0] - .12 : PB[0] - .12, t1 = T.win16 + .5 + k * .3; tk.push(K(t1, x, z, 0, yaw, 'stand'), K(t1 + 2.4, wx2, .7, 0, null, 'walk', 'walk'), K(t1 + 2.7, wx2, .7, 0, PI, 'stand')); }
  else { const [nx, nz, nyaw] = slot(k - 2), t1 = T.win16 + 1.2 + k * .06; tk.push(K(t1, x, z, 0, yaw, 'stand'), K(t1 + 1.5, nx, nz, 0, null, 'walk', 'walk'), K(t1 + 1.8, nx, nz, 0, k === 2 || k === 3 ? -PI / 2 : nyaw, 'stand')); }
  const last = tk[tk.length - 1]; tk.push([T.cta + .5 + k * .04, last[1], last[2], last[3], last[4] ?? -PI / 2, 'stand'], [T.cta + .9 + k * .04, last[1], last[2], last[3], last[4] ?? -PI / 2, k < 2 ? 'stand' : 'cheer'], [D + 1, last[1], last[2], last[3], last[4] ?? -PI / 2, k < 2 ? 'stand' : 'cheer']);
  tk.sort((a, b) => a[0] - b[0]);
  const on1 = T.q4 - .1 + k * .12, hk = k < 5 ? [[0, 1], [on1, 1], [on1 + .05, 0], [L(5) + .4, 0], [L(5) + .45, 1], [T.q15 - .3 + k * .02, 1], [T.q15 - .25 + k * .02, 0]] : [[0, 1], [T.q15 - .3 + k * .02, 1], [T.q15 - .25 + k * .02, 0]];
  return { id: 'q' + k, type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model, height: h, link: 'q' + k, seed: 30 + k, track: tk, hideK: hk } }; });

const beats = [
  // 1 want a cane-juice shop? take a stalk and squeeze it with your hands (hands big in frame)
  { t: 0, add: [cook, cust, slip, cook2, ...queue, shop, floor, canes, barrel, held, mugE, pile, cow, stk('pd1', 'point_down', [-1.3, 1.55, 1.95], .1, { delay: T.hat0 + .3 })],
    camera: { target: [-1.25, 1.2, 1.7], dist: 3.6, elev: .12, az: .25, zoom: 'in' } },
  { t: T.sq0 - .5, remove: ['pd1'], camera: { target: [-1.3, 1.1, 1.85], dist: 1.25, elev: .12, az: .12 } },
  // 2 your hands hurt... and not one drop (cross over the empty mug)
  { t: L(1), add: [stk('x2', 'cross', [BAR[0], 1.3, BAR[1]], .07, { delay: T.drop1 - L(1), pulse: true }), stk('fs2', 'face_sick', [-1.3, 2.0, 1.6], .08, { delay: T.hurt1 - L(1) + .2 })],
    camera: { target: [-.95, 1.0, 1.6], dist: 2.1, elev: .2, az: .2 } },
  // 3 because the juice is locked in dry fibres and needs strong pressure to break them (cutaway on the barrel)
  { t: L(2), remove: ['x2', 'fs2'], add: [fibre, stk('wd3', 'water_drop', [BAR[0] + .3, 1.35, BAR[1] + .1], .06, { delay: T.brk2 - L(2) })], camera: { target: [BAR[0], 1.08, BAR[1]], dist: .95, elev: .22, az: .05, zoom: 'in' } },
  // 4 so you get a press with an arm and turn it by hand (check)
  { t: L(3), remove: ['wd3'], add: [pressA, mugA, stk('ok4', 'check', [PA[0] - .1, 1.75, PA[2]], .09, { delay: T.crank3 - L(3) + .6 })], camera: { target: [PA[0] - .1, 1.05, PA[2] - .1], dist: 1.9, elev: .14, az: -1.2 } },
  // 5 after two mugs... your arm is done, and the queue grows (cross)
  { t: L(4), remove: ['ok4'], add: [mugB2, mugB3, stk('fs5', 'face_sick', [wx + .1, 2.05, wz], .1, { delay: T.tired4 - L(4) + .1 })], camera: { target: [PA[0] - .2, 1.15, PA[2] - .3], dist: 2.1, elev: .1, az: -1.0 } },
  { t: T.q4 - .2, remove: ['fs5'], add: [stk('x5', 'cross', [0, 2.6, 1.3], .16, { delay: L(5) - T.q4 - .4, pulse: true })], camera: { target: [-.6, 1.3, .2], dist: 7.2, elev: .12, az: .2, zoom: 'out' } },
  // 6 so you fit a motor, and the gears turn by themselves (check)
  { t: L(5), remove: ['x5'], add: [stk('ok6', 'check', [PA[0] - .4, 1.62, PA[2] - .1], .07, { delay: T.gear5 - L(5) + .8 })], camera: { target: [PA[0] - .3, .8, PA[2] - .2], dist: 1.65, elev: .15, az: -1.35, zoom: 'in' } },
  // 7 but the juice comes out warm and its colour darkens fast (cross)
  { t: L(6), remove: ['ok6', 'mugA', 'mugB2', 'mugB3'], add: [mugC, stk('fi7', 'fire', [SPOUT[0] + .1, 1.13, SPOUT[2] + .02], .035, { delay: T.warm6 - L(6) }), stk('x7', 'cross', [SPOUT[0] - .1, 1.13, SPOUT[2] + .02], .035, { delay: T.dark6 - L(6) + .3, pulse: true })],
    camera: { target: [SPOUT[0], 1.0, SPOUT[2]], dist: .6, elev: .15, az: -.8 } },
  // 8 because left in the air the juice oxidises, like a cut apple (apple halves browning beside the mug)
  { t: L(7), remove: ['fi7', 'x7'], add: [board, apple, stk('ar8', 'arrows_cycle', [SPOUT[0] - .05, 1.18, SPOUT[2] + .15], .035, { delay: T.apple7 - L(7) })], camera: { target: [PA[0], .98, PA[2] + .17], dist: .8, elev: .3, az: -.6 } },
  // 9 so you press it over ice and the customer drinks at once (check)
  { t: L(8), remove: ['ar8', 'mugC', 'apple', 'board'], add: [mugD, stk('ok9', 'check', [CX - .1, 2.05, CZ + .25], .07, { delay: T.drink8 - L(8) + .4 }), stk('yum9', 'face_yum', [CX - .1, 2.05, CZ - .1], .07, { delay: T.drink8 - L(8) + .6 })],
    camera: { target: [PA[0] + .25, 1.2, CZ - .05], dist: 2.1, elev: .1, az: -1.25 } },
  // 10 but the cane is dumped outside, flies and dust on it (cross)
  { t: L(9), remove: ['ok9', 'yum9', 'mugD'], add: [flies, stk('x10', 'cross', [.25, 2.0, .45], .12, { delay: T.dust9 - L(9) + .3, pulse: true })], camera: { target: [-.4, 1.35, .35], dist: 3.0, elev: .1, az: .15, zoom: 'out' } },
  // 11 so you put it in a glass display case, clean in front of the customer (check)
  { t: L(10), remove: ['x10'], add: [stk('ok11', 'check', [.4, 2.3, .55], .12, { delay: T.clean10 - L(10) + .2 })], camera: { target: [-.4, 1.45, .4], dist: 3.6, elev: .12, az: -.2 } },
  // 12 but the pressed cane leftovers fill the shop up to the knee (cross)
  { t: L(11), remove: ['ok11', 'flies'], add: [stk('x12', 'cross', [PA[0] - .05, .85, -.4], .07, { delay: T.knee11 - L(11) + .1, pulse: true })], camera: { target: [PA[0] - .1, .45, -.5], dist: 2.3, elev: .2, az: -1.45, zoom: 'in' } },
  // 13 so you collect it in a bin and sell it as cattle feed or fuel (check): the barrel fills, then the cow outside eats it
  { t: L(12), remove: ['x12'], add: [stk('ok13', 'check', [-.55, 1.35, -.75], .07, { delay: T.bin12 - L(12) + .9 })], camera: { target: [.2, .6, -.7], dist: 2.6, elev: .22, az: -2.2 } },
  { t: T.feed12 - .5, remove: ['ok13'], add: [stk('cw13', 'cow_face', [-5.0, 2.2, 1.75], .14, { delay: .7 }), stk('ok13b', 'check', [-4.2, 1.6, 1.75], .12, { delay: T.fuel12 - T.feed12 + .7 })], camera: { target: [-4.9, .9, 1.7], dist: 4.2, elev: .14, az: .45 } },
  // 14 but the floor gets sticky with juice, and the customer slips (cross)
  { t: L(13), remove: ['cw13', 'ok13b'], add: [stk('x14', 'cross', [-.55, 2.25, -1.45], .1, { delay: tS - L(13) + .3, pulse: true })], camera: { target: [-1.0, .95, -1.3], dist: 2.8, elev: .12, az: 2.5 } },
  // 15 so you lay a tiled floor, a drain, and wash it every night (check)
  { t: L(14), remove: ['x14'], add: [sqg, stk('ok15', 'check', [-.2, .75, -1.6], .08, { delay: T.wash14 - L(14) + .7 })], camera: { target: [-.6, .35, -1.9], dist: 3.3, elev: .55, az: 2.4 } },
  // 16 but summer came... the queue reaches the next street (cross): 20 people, four times line 5
  { t: L(15), remove: ['ok15', 'sqg'], add: [stk('x16', 'cross', [14.0, 2.4, 1.35], .3, { delay: T.st15 - L(15) + .3, pulse: true })], camera: { target: [6.5, 1.0, 1.3], dist: 15, elev: .3, az: -1.15, zoom: 'out' } },
  // 17 so you open a window on the sidewalk, and two presses instead of one (check)
  { t: L(16), remove: ['x16'], add: [pressB, stk('ok17', 'check', [1.65, 2.95, .4], .14, { delay: T.two16 - L(16) + .8 })], camera: { target: [1.65, 1.3, -.4], dist: 4.6, elev: .1, az: .1 } },
  // 18 that's the modern shop... that was one stalk in your hand: camera rises; the first stalk still lies on the sidewalk
  { t: L(17), remove: ['ok17'], add: [stk('pd18', 'point_down', [-1.3, .45, 1.6], .14, { delay: T.cane17 - L(17) - .2 })], camera: { target: [1.5, 1.2, .5], dist: 17, elev: .5, az: -.25, zoom: 'out' } },
  // 19 CTA: the pressers wave from the window, the queue cheers
  { t: L(18), remove: ['pd18'], add: [stk('tu19', 'thumbs_up', [1.65, 2.35, .3], .14, { delay: .7 })], camera: { target: [1.6, 1.4, .2], dist: 5.4, elev: .1, az: .12, spin: .12 } },
];

const MIN = 1.5; for (let i = beats.length - 1; i > 0; i--) { const end = i + 1 < beats.length ? beats[i + 1].t : D;
  if (end - beats[i].t >= MIN && beats[i].t - beats[i - 1].t >= MIN) continue;
  const a = beats[i - 1], b = beats[i], dt = b.t - a.t, sh = o => ({ ...o, delay: (o.delay || 0) + dt });
  const rm = new Set(b.remove || []); a.add = [...(a.add || []).filter(o => !rm.has(o.id) || o.type !== 'sticker'), ...(b.add || []).map(sh)];
  a.remove = [...(a.remove || []), ...(b.remove || []).filter(id => !(a.add || []).some(o => o.id === id))];
  if (end - b.t > dt) a.camera = b.camera; beats.splice(i, 1); }

// indoor exposure: interior shots (camera looks through the hidden glass) at .5, street shots at 1
const IN = [[L(3), T.q4 - .2], [L(5), L(9)], [L(11), T.feed12 - .5], [L(13), L(15)]], expK = [[0, 1]];
IN.forEach(([a, b]) => expK.push([a - .2, 1], [a, .5], [b - .2, .5], [b, 1]));
const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'محل عصير قصب',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'city', road: { z: 6.5 }, island: { w: 44, d: 26, depth: 3.2 }, pad: [-9, 18, -8, 2.6], sunElev: 58, expK, sunAz: 25, turbidity: 2.5, motes: 0, clouds: 10, birds: 2,
    sfxBeds: [{ cat: 'street', idx: 0, gain: .03 }, { cat: 'motor', idx: 0, gain: .03, start: T.gear5 - .3, end: L(7), fade: .5 }, { cat: 'motor', idx: 0, gain: .025, start: L(8), end: L(9) + .5, fade: .4 },
      { cat: 'motor', idx: 0, gain: .03, start: L(16) + 1.2, end: D, fade: .6 }],
    sfxCalls: [{ cat: 'fly', idx: 0, gain: .04, times: [T.fly9 - .4, T.fly9 + .9, T.dust9 + .4] }, { cat: 'drink', idx: 1, gain: .05, times: [T.ice8 - .2] },
      { cat: 'drink', idx: 0, gain: .04, dur: 1.6, times: [T.crank3 + .5, T.ice8 + .1] }, { cat: 'drink', idx: 2, gain: .05, times: [T.drink8 + .25] },
      { cat: 'cow', idx: 2, gain: .05, dur: 1.8, times: [T.feed12 + .3] }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats, min ' + Math.min(...plan.beats.map(b => b.end - b.start)).toFixed(2) + ' s');
