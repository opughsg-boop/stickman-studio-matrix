// "ليه الفلاح بيزرع النعناع جنب الكرنب بالذات؟!" (voice-over 2026-11-29, 8 lines, 35.0 s, one take). Real-sky island of Delta farmland in
// bright late-morning sun: a flat tilled bed with a row of five cabbages (0.22 m heads, 0.55 m apart), two cabbage rows behind, and spearmint
// clumps planted in a row 0.45 m in front of the cabbages, in the gaps between them, and at both row ends; a lone cabbage 2 m from any
// mint on the left; a terracotta pot of mint apart on the right; two slatted crates on the front path. Every spoken line is shown by things
// and actions, never by words; each beat adds a new action and keeps the subject big in frame (lessons basil_tomato, cabbage_cold):
//  1 hook: the cabbage row with the mint beside it, faint scent wisps, a white butterfly fluttering behind (ring round the pair)
//  2 the scent rises strong from the mint (point-down on it); a small white butterfly flies in at the cabbage, hesitates in the wisps and
//    turns back, a second one does the same from the other side, then the first tries again and leaves (check)
//  3 the lone cabbage far from any mint: a butterfly lands on the head, curls its abdomen and lays a cluster of small yellow eggs (cross,
//    this beat only); back at the pair the wisps grow and drift over the cabbage leaves (arrow from the mint to the cabbage)
//  4 the farmer walks in with a mint cutting in his palm, squats in front of the row, sets it into the gap between two cabbages and presses
//    the soil; wide view of mint round and between the cabbages; he lifts the can and waters the cutting and the cabbage foot (water drop,
//    check)
//  5 a mint runner creeps over the soil toward a cabbage, rooting at its nodes (point-down on it); the potted mint sits apart; the snips
//    close on the runner, the cut-off piece wilts away from the cabbage
//  6 he squats at a mint clump, pinches two tips into a basket, lifts a bunch and winds the raffia on (thumbs-up on the bunch)
//  7 wide: a crate of cabbage heads and a crate of mint bunches side by side; he walks over and lifts a head (ring round the two crops)
//  8 CTA: he stands holding the cabbage and the mint bunch; thumbs-up; slow pull-out arcing round
// Step up vs the last render (basil_tomato, score 70):
//  motion   - (1) a real butterfly flight: Catmull-Rom paths in time, ~8 Hz wing beats with the body bobbing against them, yaw follows the
//             velocity, perched wings close over the back and open slowly, the abdomen curls to lay; (2) the runner creeps out in real time
//             with an upturned leafy tip, nodes root and put up leaf pairs behind it, the snipped piece slides off and wilts; (3) mint is a
//             clump of 5 leaning stems that each sway on their own phase, the farmer's seedling, can, tips, bunch and head ride probe-tuned palms
//  graphics - (1) new mint leaf: ovate-lanceolate, 40-row mesh with forward-pointing serration, rugose (wrinkled) relief, sunken-vein
//             texture, matte sheen of fine hairs; (2) Pieris wing textures (grey-black apex, a spot, grey dusting at the base, cream hindwing),
//             club antennae; bottle-shaped yellow eggs; (3) terracotta flowerpot with a rim lip and soil, minty scent wisps, raffia mint bunches
//  realism  - (1) real sizes: cabbage head 0.22 m, rosette ~0.6 m, row spacing 0.55 m, mint 0.3-0.34 m with 3-6 cm leaves on square stems,
//             runner 3 mm, butterfly 5 cm span (real small white 4.5-6.5 cm), eggs 1.4 mm, pot 0.15 m, farmer 1.75 m; (2) real practice:
//             mint 0.45-0.55 m from the cabbage (scent must reach it), a pot or trimmed runners to stop it choking the bed, watered together,
//             sold fresh in tied bunches; (3) real behaviour shown as a tendency, not a wall (line 3 says not guaranteed): butterflies
//             hesitate near the mint, one lays freely on the lone cabbage
//  sound    - this plan only: a field wind bed (.03) plus a light bird bed (.02), no calls, all ducked under the voice
import fs from 'fs';
import * as THREE from 'three';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => (i === 0 && k === 0 ? 0 : S[Math.min(i, S.length - 1)].words[Math.min(k, S[Math.min(i, S.length - 1)].words.length - 1)].start);
const PI = Math.PI;
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const add = (a, b) => a.map((v, i) => v + b[i]), nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, sc = (v, k) => v.map(x => x * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---------- key times (word starts); T.lN = start of spoken line N+1 ----------
const T = { l1: W(1), l2: W(2), l3: W(3), l4: W(4), l5: W(5), l6: W(6), l7: W(7),
  smell2: W(1, 3), fly2: W(1, 8), eggs2: W(1, 12), less2: W(1, 17), near2: W(1, 20), notSure3: W(2, 3), close3: W(2, 11), reach3: W(2, 16),
  plant4: W(3, 2), row4: W(3, 5), betw4: W(3, 9), water4: W(3, 11), spread5: W(4, 2), fast5: W(4, 3), pot5: W(4, 7), trim5: W(4, 9), choke5: W(4, 13),
  pick6: W(5, 6), sold6: W(5, 7), two7: W(6, 4), like8: W(7, 5) };

// ---------- layout (metres). Island front face at z = 8; flat bed, soil y = 0; the camera works from +z ----------
const RZ = 5.75, CABX = [-1.1, -.55, 0, .55, 1.1], R = .11;                 // the cabbage row
const MZ = 6.2, MINTX = [-1.375, -.825, .275, .825, 1.375];                // the mint row in front, in the gaps (seedling goes at -.275)
const SD = [-.275, MZ], M1 = [.275, MZ], M3 = [.825, MZ], ML = [-1.375, MZ], H1 = [.55, RZ];
const TF = [-3.7, RZ], PT = [2.2, 6.45];                                    // the lone cabbage (2.05 m from the nearest mint), the mint pot
const HC = [H1[0], .075 + R * .9, H1[1]], TFC = [TF[0], .075 + R * .9, TF[1]];
const CR = [.35, 7.5], MC = [-.45, 7.5], TOP = [CR[0], .30, CR[1]];           // cabbage crate, mint crate, the crate's top slot

// ---------- cabbages ----------
const cabs = CABX.map((x, i) => obj('c' + i, 'cab_plant', [x, 0, RZ], { seed: 3 + i * 4, R, leafL: .3, clearAz: 0 }));
const cabFar = obj('cF', 'cab_plant', [TF[0], 0, TF[1]], { seed: 41, R, leafL: .3, clearAz: 0 });
const field = obj('field', 'cab_field', [0, 0, 0], { rows: CABX.map(x => [x, 4.65, 5.2, .55]), y: 0, seed: 7, leafL: .3 });
const hc = obj('hc', 'cab_plant', [0, 0, 0], { seed: 29, R, headOnly: true, carry: [[0, TOP, 0], [T.l7 - .15, 'mid:farmer', .3]] });

// ---------- the farmer ----------
const at = (F, y = 0) => [F[0], y, F[1]];
// line 4: walks in with the cutting in his right palm, squats in front of the row facing -z (squatReach R palm local (-.048, .156, .404)
// -> world (+.048, .156, -.404) at yaw pi), sets it in and presses the soil; reaches the can on the soil (basilDrop R world (+.361, .241,
// -.083)), stands and pours over the cutting (pickReach R world (+.104, 1.032, -.40)), squats and sets the can back down
const Fpl = [SD[0] - .048, SD[1] + .404], CAN0 = [Fpl[0] + .361, Fpl[1] - .083];
const TP = T.plant4 + .95;                                                   // the cutting is set into the soil
const trk = [[T.l3 - .05, -1.6, 0, 6.95, PI / 2, 'stand'], [T.l3 + 1.0, ...at(Fpl), null, 'stand', 'walk'], [T.l3 + 1.15, ...at(Fpl), PI, 'stand'], [T.l3 + 1.5, ...at(Fpl, -.55), PI, 'squatReach'],
  [TP, ...at(Fpl, -.55), PI, 'squatReach'], ...[0, 1, 2].map(k => [TP + .3 + k * .26, ...at(Fpl, k % 2 ? -.55 : -.575), PI, 'squatReach']),
  [T.betw4 - .05, ...at(Fpl, -.55), PI, 'basilDrop'], [T.betw4 + .2, ...at(Fpl, -.55), PI, 'basilDrop'], [T.water4 - .3, ...at(Fpl), PI, 'pickReach'],
  [T.l4 - .45, ...at(Fpl), PI, 'pickReach'], [T.l4 - .1, ...at(Fpl, -.55), PI, 'basilDrop'], [T.l4 + .1, ...at(Fpl, -.55), PI, 'basilDrop']];
// line 6: squats at mint ML facing -z (basilPick R world (+.084, .268, -.357)), pinches two tips into the basket (basilDrop R world
// (+.361, .241, -.083)), lifts a bunch out, stands and ties it (tieHigh R world (+.042, .978, -.318))
const F6 = [ML[0] - .084, ML[1] + .357], BSK = [F6[0] + .361, F6[1] - .083];
const p1 = T.l5 + .3, p2 = p1 + .95, lift = p2 + .9;
trk.push([T.l5 - .3, ...at(F6, -.55), PI, 'basilDrop'], [p1, ...at(F6, -.55), PI, 'basilPick'], [p1 + .3, ...at(F6, -.55), PI, 'basilPick'], [p1 + .65, ...at(F6, -.55), PI, 'basilDrop'],
  [p2, ...at(F6, -.55), PI, 'basilPick'], [p2 + .3, ...at(F6, -.55), PI, 'basilPick'], [p2 + .65, ...at(F6, -.55), PI, 'basilDrop'], [lift, ...at(F6, -.55), PI, 'basilDrop'],
  [lift + .45, ...at(F6), PI, 'tieHigh'], [T.l6 - .05, ...at(F6), PI, 'tieHigh']);
// line 7: steps back clear of the basket, walks to the cabbage crate, squats facing +z (cabLower palms mid (0, .46, .36)) and lifts the
// top head; line 8: stands holding it between his palms (cabHold), the mint bunch pinched in the right hand
const Fc = [CR[0], CR[1] - .36];
trk.push([T.l6 + .4, F6[0], 0, 6.95, null, 'stand', 'walk'], [T.two7 - .45, ...at(Fc), null, 'stand', 'walk'], [T.two7 - .3, ...at(Fc), 0, 'stand'], [T.two7 + .15, ...at(Fc, -.55), 0, 'cabLower'],
  [T.l7 - .15, ...at(Fc, -.55), 0, 'cabLower'], [T.l7 + .5, ...at(Fc), 0, 'cabHold'], [D + 1, ...at(Fc), 0, 'cabHold']);
trk.sort((a, b) => a[0] - b[0]);
const HIDE = [[0, 1], [T.l3 - .1, 1], [T.l3 - .05, 0], [T.l4 + .1, 0], [T.l4 + .15, 1], [T.l5 - .35, 1], [T.l5 - .3, 0]];   // 1 = hidden
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 6, track: trk, hideK: HIDE } };

// ---------- mint ----------
const mint = [
  ...MINTX.map((x, i) => obj('m' + i, 'mint_plant', [x, 0, MZ], { seed: 11 + i * 3, h: [.31, .33, .34, .3, .32][i], n: 5, wind: [1, .2], gustK: [[0, .1]],
    reg: i === 2 ? 'm1' : undefined, picks: i === 0 ? [{ t0: p1 + .05, t1: p1 + .62, by: 'farmer', hand: 'R' }, { t0: p2 + .05, t1: p2 + .62, by: 'farmer', hand: 'R' }] : undefined })),
  ...[[-1.65, RZ], [1.65, RZ], [-1.65, 5.2], [1.65, 5.2]].map(([x, z], i) => obj('me' + i, 'mint_plant', [x, 0, z], { seed: 40 + i, h: .3, n: 4, wind: [1, .2], gustK: [[0, .1]] })),
  obj('sd', 'mint_plant', [SD[0], 0, SD[1]], { seed: 9, young: true, h: .12, wind: [1, .2], growK: [[0, .45], [T.l4, .45], [T.l4 + 1.5, .6]], plantIn: { t0: T.l3 - .05, t1: TP, by: 'farmer', hand: 'R' } }),
  obj('mp', 'mint_plant', [PT[0], .128, PT[1]], { seed: 31, h: .26, n: 4, wind: [1, .2], gustK: [[0, .1]] })];
const pot = obj('pot', 'mc_pot', [PT[0], 0, PT[1]], { h: .15 });
// scent: strong from the hero mint drifting over the cabbage, faint from the others
const scentK = [[0, .35], [T.l1 - .1, .35], [T.smell2 - .3, 1], [T.l2 - .2, 1], [T.l2 + .3, .35], [T.close3 - .5, .35], [T.close3, 1], [T.l3 + .2, 1], [T.l3 + .7, .3], [D, .3]];
const scent = [obj('sc1', 'basil_scent', [M1[0], .1, M1[1]], { seed: 9, n: 8, r: .08, h: .55, drift: [.26, -.36], color: '#c6f5d4', showK: scentK }),
  ...[MINTX[1], MINTX[3]].map((x, i) => obj('sc' + (i + 2), 'basil_scent', [x, .08, MZ], { seed: 20 + i, n: 4, r: .07, h: .4, drift: [0, -.1], thick: .8, color: '#c6f5d4', showK: [[0, .25]] }))];

// ---------- the runner (line 5): from clump M3 over the soil toward cabbage c4, arching over a clod where it is snipped ----------
const RUN = [[.05, .004, -.012], [.11, .007, -.03], [.165, .02, -.048], [.22, .012, -.066], [.29, .004, -.09], [.36, .004, -.115]];
const cutU = .4, tCut = T.trim5 + .1;
const rcv = new THREE.CatmullRomCurve3(RUN.map(v => new THREE.Vector3(...v))), rp = rcv.getPointAt(cutU), rtn = rcv.getTangentAt(cutU);
const CUTP = [M3[0] + rp.x, rp.y, M3[1] + rp.z];
const runner = obj('run', 'mint_runner', [M3[0], 0, M3[1]], { pts: RUN, growK: [[0, .06], [T.l4 + .1, .06], [T.spread5 + .2, .7], [T.fast5 + .5, 1]], cutU, cutT: tCut });
// the gardener's hand with bypass snips (close beat): jaw blades across the runner, back of the hand along it (as strawberry_flowers)
const HOFF = [0, -3, 0], hk = (t, P, F, U, pose = 'open') => [t, ...P, ...F, ...U, pose];
const RD = nrm([rtn.x, 0, rtn.z]), rot = v => [v[0] * RD[0] - v[2] * RD[2], v[1], v[0] * RD[2] + v[2] * RD[0]];   // strawberry frame (runner along +x) turned onto this runner
const SU = nrm(rot([.92, -.36, .18])), SF = (f => nrm(add(f, sc(SU, -dot(f, SU)))))(nrm(rot([0, -.75, -.66])));
const HT = [hk(0, HOFF, SF, SU, 'grip'), hk(T.trim5 - .7, HOFF, SF, SU, 'grip'), hk(T.trim5 - .69, add(CUTP, [.05, .25, .2]), SF, SU, 'grip'), hk(tCut - .35, add(CUTP, [0, .012, .004]), SF, SU, 'grip'),
  hk(tCut - .1, add(CUTP, [0, .002, 0]), SF, SU, 'grip'), hk(tCut + .15, add(CUTP, [0, .002, 0]), SF, SU, 'grip'), hk(tCut + .7, add(CUTP, [.04, .26, .16]), SF, SU, 'grip'), hk(tCut + .71, HOFF, SF, SU, 'grip')];
const hand = { id: 'hand', type: 'gard_hand', pos: [0, 0, 0], anim: 'none', params: { side: 'R', link: 'hand', skin: '#94624a', track: HT,
  snipsK: [[0, 0], [T.trim5 - .72, 0], [T.trim5 - .71, 1]], snipOpenK: [[tCut - .6, 0], [tCut - .3, 1], [tCut - .02, 1], [tCut + .06, 0], [tCut + .4, 0], [tCut + .6, .5]] } };

// ---------- butterflies (small white, 5 cm span) and eggs ----------
const bf1 = obj('bf1', 'mc_butterfly', [0, 0, 0], { seed: 1, span: .05, t1: 11.2, yaw0: -1.5, path: [[0, 1.9, .95, 5.2], [1.5, 1.5, .8, 5.0], [3.0, 1.75, .72, 5.4], [4.5, 1.4, .6, 5.75],
  [T.fly2 - .1, .98, .44, 5.88], [T.fly2 + .5, .74, .35, 5.9], [T.fly2 + .9, .8, .38, 5.86], [T.fly2 + 1.5, 1.05, .55, 5.7], [T.fly2 + 2.3, 1.5, .8, 5.35],
  [T.less2 + .1, 1.15, .5, 5.85], [T.near2 - .1, .82, .37, 5.92], [T.near2 + .3, .9, .42, 5.88], [T.near2 + 1.0, 1.4, .75, 5.5], [11.2, 2.3, 1.0, 5.0]] });
const bf3 = obj('bf3', 'mc_butterfly', [0, 0, 0], { seed: 3, span: .048, t0: 3.6, t1: 9.6, yaw0: 1.2, path: [[3.6, -.9, .85, 5.0], [5.0, -.2, .6, 5.45], [T.eggs2 - .1, .3, .38, 5.78],
  [T.eggs2 + .4, .36, .36, 5.84], [T.eggs2 + .9, .2, .45, 5.72], [T.eggs2 + 1.7, -.4, .7, 5.3], [9.6, -1.2, .95, 4.9]] });
const EN = nrm([.15, .75, .64]), E = add(TFC, sc(EN, R * .98)), PER = add(E, [0, .004, 0]);
const tL0 = T.l2 + 1.4, tL1 = T.close3 - .25;                              // perched window on the lone cabbage
const bf2 = obj('bf2', 'mc_butterfly', [0, 0, 0], { seed: 2, span: .05, t0: T.l2 - .6, t1: T.l3 + .6, yaw0: -2.0, path: [[T.l2 - .6, -2.8, .85, 6.4], [T.l2 + .3, -3.2, .55, 6.15], [tL0 - .5, -3.55, .32, 5.98],
  [tL0 - .1, ...add(PER, [.004, .008, .006])], [tL0, ...PER], [tL1, ...PER], [tL1 + .1, ...add(PER, [.004, .012, .004])], [tL1 + .8, -3.25, .6, 5.5], [T.l3 + .6, -2.6, 1.0, 5.0]],
  landK: [[0, 0], [tL0 - .1, 0], [tL0 + .1, 1], [tL1, 1], [tL1 + .1, 0]], layK: [[0, 0], [tL0 + .3, 0], [tL0 + .6, 1], [tL1 - .3, 1], [tL1 - .1, 0]] });
const eggPts = Array.from({ length: 12 }, (_, i) => { const a = i * 2.4, rr = .0012 + .0011 * Math.sqrt(i); const t1 = nrm([EN[1], -EN[0], 0]), t2 = [EN[1] * t1[2] - EN[2] * t1[1], EN[2] * t1[0] - EN[0] * t1[2], EN[0] * t1[1] - EN[1] * t1[0]];
  const q = add(add(add(TFC, [.006, -.002, .004]), sc(t1, Math.cos(a) * rr)), sc(t2, Math.sin(a) * rr)), n = nrm(q.map((v, k) => v - TFC[k])); return [...add(TFC, sc(n, R * .98)), ...n]; });
const eggs = obj('eggs', 'mc_eggs', [0, 0, 0], { pts: eggPts, h: .0014, r: .00052, appearK: [[0, 0], ...eggPts.map((_, i) => [tL0 + .7 + i * .12, i + 1])] });

// ---------- props ----------
const can = obj('can', 'ol_can', [0, 0, 0], { carryBy: 'farmer', hand: 'R', show: [T.betw4 + .2, T.l4 - .1], restK: [[0, CAN0[0], CAN0[1], -.4]],
  pourK: [[T.water4 - .1, 0], [T.water4 + .25, 1], [T.l4 - .6, 1], [T.l4 - .4, 0]], aimK: [[T.water4, SD[0], .01, SD[1] - .02], [T.water4 + .3, SD[0], .01, SD[1] - .02], [T.l4 - .55, -.08, .01, 5.86]] });
const basket = obj('basket', 'tomato_basket', [BSK[0], 0, BSK[1]], { kind: 'mint', n0: 3, fillK: [[0, 3], [p1 + .62, 4], [p2 + .62, 5], [lift + .1, 4]] });
const bunch = obj('bunch', 'basil_bunch', [0, 0, 0], { mint: true, by: 'farmer', hand: 'R', off: [-.03, 0, 0], lean: .3, showK: [[0, 0], [lift + .08, 1]], tieK: [[0, 0], [lift + .55, 0], [T.l6 - .1, 1]], seed: 23 });
const crates = [obj('crC', 'cab_crate', [CR[0], 0, CR[1]], { n: 5 }), obj('crM', 'bt_crate', [MC[0], 0, MC[1]], { kind: 'mint', n: 4 })];
const bed = obj('bed', 'clover_bed', [-.6, 0, 5.8], { w: 7.4, d: 2.6, ridges: 'lrb' });

// ---------- farm world ----------
const world = [];
[[-10.5, -6.5, 8.5, 1], [8.8, -7.2, 9, 3]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-5.2, 7.0, .8, 'ph/shrub_02'], [4.6, 6.2, .8, 'ph/shrub_01'], [3.8, 3.4, .35, 'ph/rock_07'], [-6.8, 3.6, .5, 'ph/shrub_03']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));

// sticker spots (world)
const BUN = [F6[0] + .042 - .03, .978, F6[1] - .318];
const PAIR = [(H1[0] + M1[0]) / 2, .2, (H1[1] + M1[1]) / 2];
const beats = [
  // 1 hook: the cabbage and the mint beside it, faint wisps, a butterfly behind (ring round the pair)
  { t: 0, kind: 'info', add: [bed, ...cabs, cabFar, field, hc, ...mint, pot, ...scent, runner, hand, bf1, bf2, bf3, eggs, can, basket, bunch, ...crates, farmer, ...world,
      stk('ring1', 'circle_ring', PAIR, .85, { delay: .2 })],
    camera: { target: [PAIR[0], .2, PAIR[2]], dist: 1.75, elev: .3, az: .12, zoom: 'in' } },
  // 2 the strong minty scent rises (point-down on the mint) ...
  { t: T.l1, kind: 'info', remove: ['ring1'], add: [stk('pt2', 'point_down', [M1[0], .48, M1[1] + .03], .1, { delay: T.smell2 - T.l1 })],
    camera: { target: [M1[0] + .08, .26, M1[1] - .05], dist: 1.05, elev: .2, az: .15, zoom: 'in' } },
  //   ... a white butterfly flies in at the cabbage, hesitates in the wisps and turns back; a second one from the left ...
  { t: T.fly2 - .5, kind: 'info', remove: ['pt2'],
    camera: { target: [.6, .32, 5.86], dist: 1.25, elev: .15, az: .22, zoom: 'in' } },
  //   ... wider: the first tries again and leaves (check)
  { t: T.less2 - .2, kind: 'info', add: [stk('ok2', 'check', [.42, .7, 5.95], .11, { delay: T.near2 - T.less2 })],
    camera: { target: [.55, .34, 5.85], dist: 1.75, elev: .18, az: .05, zoom: 'out' } },
  // 3 the lone cabbage with no mint near: a butterfly lands and lays small yellow eggs (cross, this beat only) ...
  { t: T.l2, kind: 'info', remove: ['ok2'], add: [stk('x3', 'cross', [TF[0] + .17, .38, TF[1] + .1], .1, { delay: T.notSure3 - T.l2 + .3, pulse: true })],
    camera: { target: [TFC[0] + .01, TFC[1] + .05, TFC[2] + .02], dist: .62, elev: .42, az: .3, zoom: 'in' } },
  //   ... back at the pair: the wisps drift over the cabbage across the short gap (arrow from the mint to the cabbage)
  { t: T.close3 - .45, kind: 'info', remove: ['x3'], add: [stk('ar3', 'arrow_right', [(M1[0] + H1[0]) / 2, .3, 6.0], .11, { delay: .65 })],
    camera: { target: [PAIR[0], .26, PAIR[2]], dist: 1.6, elev: .26, az: -.1, zoom: 'out' } },
  // 4 the farmer walks in with the cutting, squats in front of the row (shot from his right side) ...
  { t: T.l3, kind: 'info', remove: ['ar3'],
    camera: { target: [SD[0] - .2, .42, SD[1] + .25], dist: 2.5, elev: .28, az: .95, zoom: 'in' } },
  //   ... close on the palm and the cutting going in, the soil pressed
  { t: TP - .5, kind: 'info',
    camera: { target: [SD[0], .1, SD[1]], dist: 1.05, elev: .5, az: .95, zoom: 'in' } },
  //   ... wide: mint round and between the cabbages; he reaches the can
  { t: TP + .75, kind: 'info',
    camera: { target: [0, .25, 5.85], dist: 3.6, elev: .62, az: .25, zoom: 'out' } },
  //   ... he waters the cutting and the cabbage foot (water drop, check)
  { t: T.water4 - .3, kind: 'info', add: [stk('wd4', 'water_drop', [SD[0] + .05, .45, SD[1] - .05], .1, { delay: .45 }), stk('ok4', 'check', [SD[0] + .3, .5, SD[1] - .1], .1, { delay: T.l4 - .4 - (T.water4 - .3) })],
    camera: { target: [SD[0] + .05, .42, SD[1] + .1], dist: 2.0, elev: .24, az: 1.0, zoom: 'in' } },
  // 5 a runner creeps over the soil toward the cabbage, rooting at the nodes (point-down on it) ...
  { t: T.l4, kind: 'info', remove: ['wd4', 'ok4'], add: [stk('pt5', 'point_down', [CUTP[0] + .06, .13, CUTP[2] - .02], .07, { delay: T.spread5 - T.l4 })],
    camera: { target: [M3[0] + .2, .04, M3[1] - .08], dist: .85, elev: .5, az: .25, zoom: 'in' } },
  //   ... the potted mint sits apart from the bed rows
  { t: T.pot5 - 1.0, kind: 'info', remove: ['pt5'],
    camera: { target: [PT[0] - .25, .2, PT[1] - .1], dist: 1.35, elev: .3, az: .35, zoom: 'out' } },
  //   ... the snips close on the runner; the cut-off piece slides off and wilts
  { t: T.trim5 - .75, kind: 'info',
    camera: { target: [CUTP[0] + .02, .04, CUTP[2]], dist: .6, elev: .55, az: .3, zoom: 'in' } },
  //   ... pull out: the cabbage free of the runner, the pot apart
  { t: T.choke5 - .1, kind: 'info',
    camera: { target: [1.45, .15, 6.1], dist: 1.9, elev: .35, az: .15, zoom: 'out' } },
  // 6 he pinches mint tips into a basket (shot from his right side) ...
  { t: T.l5, kind: 'info',
    camera: { target: [F6[0] + .2, .3, F6[1] - .15], dist: 1.6, elev: .26, az: 1.05, zoom: 'in' } },
  //   ... stands, the raffia winds round the bunch (thumbs-up on the bunch)
  { t: lift + .25, kind: 'info', add: [stk('tu6', 'thumbs_up', [BUN[0] + .05, BUN[1] + .3, BUN[2] + .05], .12, { delay: Math.max(.1, T.sold6 - lift - .25) })],
    camera: { target: [BUN[0], BUN[1] - .05, BUN[2] + .05], dist: 1.3, elev: .08, az: 1.0, zoom: 'out' } },
  // 7 wide: the two crates side by side; he walks over and lifts a head (ring round the two crops)
  { t: T.l6, kind: 'info', remove: ['tu6'], add: [stk('ring7', 'circle_ring', [(CR[0] + MC[0]) / 2, .22, CR[1]], 1.15, { delay: T.two7 - T.l6 })],
    camera: { target: [-.05, .45, 7.1], dist: 3.5, elev: .3, az: .12, zoom: 'out' } },
  // 8 CTA: holding the cabbage and the mint bunch; thumbs-up; slow pull-out arcing round
  { t: T.l7, kind: 'info', remove: ['ring7'], add: [stk('thumb8', 'thumbs_up', [Fc[0] + .42, 1.6, Fc[1] + .2], .2, { delay: T.like8 - T.l7 - .2 })],
    camera: { target: [Fc[0] + .05, .95, Fc[1] + .15], dist: 2.6, elev: .14, az: .2, spin: .45, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'ليه الفلاح بيزرع النعناع جنب الكرنب',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 22, d: 16, depth: 3.2 }, flatTop: true, soil: 'aerial_grass_rock', soilRepeat: 8, soilTint: [1.0, .97, .9], horizon: 'nile', cover: 'high',
    haze: .4, sunElev: 46, sunAz: 25, turbidity: 2.4, water: '#7f9a8f', waves: 0, foam: false, birds: 3, birdModel: 'Stork', motes: .35, clouds: 12,
    // sound library (this plan only, at or under the global bed .03 / calls .05)
    sfxBed: 'wind', sfxBeds: [{ cat: 'forest', idx: 5, gain: .02 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
