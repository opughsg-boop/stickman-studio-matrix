// "إنت عارف إن فيه بهار بيسموه… الدهب الأحمر؟" (voice-over 2026-12-10, 16 lines, 60.6 s). Copied from plans/cashew.mjs (energetic macro camera).
// No CC0 Crocus sativus model exists (web search 2026-12-10: CGTrader / TurboSquid paid or custom licences), so the flower, field, mound,
// threads, jar, corm cutaway and water test are procedural assets in renderer/scene.js (saffron_crocus, crocus_field, flower_mound, ...).
// Spots: field (origin, rows on dry light-brown soil, dawn mist) with hero flowers on the front row z = 3; picker at z ~ .2;
//   table T (10, 12) with macro props spaced along x; flower mound M (-10, 12) with a tiny jar beside it; corm cutaway block C (-3, 13).
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const PI = Math.PI;
const L = i => i === 0 ? 0 : S[Math.min(i, S.length - 1)].start;
const E = i => i + 1 < S.length ? S[i + 1].start : D;
const F = (i, f) => L(i) + (E(i) - L(i)) * f;
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, o.y || 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .18, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const cam = (target, dist, elev, az, o = {}) => ({ target, dist, elev, az, ...o });
const add = (a, b) => a.map((v, i) => v + b[i]);
// thread tip i of a crocus in local coords (matches safTip in renderer/scene.js)
const tip = (i, cut) => { const a = i * 2.094 + .5, Lt = .03, y0 = (cut ? .012 : .075) + .03; return [Math.cos(a) * (.002 + Lt), y0 - Lt * .05, -Math.sin(a) * (.002 + Lt)]; };
const FH = .13; // flower head centre height (open flower)

// ---------- field + hero flowers (front row z = 3) ----------
const C1 = [0, 0, 3], C4 = [1.3, 0, 3.4], C6 = [-1.3, 0, 3.4], C9 = [2.6, 0, 3], C12 = [-2.6, 0, 3];
const PK = [0, .1], PF = [[.12, .5], [.26, .42], [.05, .62]], BK = [.42, .28];
const holes = [C1, C4, C6, C9, C12].map(c => [c[0], c[2], .32]).concat([[PK[0] + .1, PK[1] + .2, .75], [-1.6, -.6, .6]]);
const field = obj('field', 'crocus_field', [0, 0, 0], { w: 30, d: 22, rowGap: .6, holes, seed: 21, mist: 12 });
const heroes = [obj('c1', 'saffron_crocus', C1, { seed: 3 }, .2), obj('c4', 'saffron_crocus', C4, { seed: 5 }, 0), obj('c6', 'saffron_crocus', C6, { seed: 8 }, .4),
  obj('c9', 'saffron_crocus', C9, { seed: 9 }, -.3), obj('c12', 'saffron_crocus', C12, { seed: 12 }, .1)];
const near = []; [[.35, 3.25], [-.4, 3.3], [.2, 2.7], [-.25, 2.75], [1.6, 3.1], [1.0, 3.6], [-1.0, 3.2], [-1.6, 3.6], [2.3, 3.3], [2.9, 2.8], [-2.3, 3.3], [-2.9, 2.75]].forEach(([x, z], i) => near.push(obj('n' + i, 'saffron_crocus', [x, 0, z], { seed: 30 + i }, i)));
const pf = PF.map(([x, z], i) => obj('pf' + i, 'saffron_crocus', [PK[0] + x, 0, PK[1] + z], { seed: 50 + i, by: 'picker', hand: 'R' }, i));
const basket = obj('basket', 'saffron_basket', [PK[0] + BK[0], 0, PK[1] + BK[1]], {});
const at = (t, x, y, z, yaw, pose) => [t, x, y, z, yaw, pose];
const picker2 = { id: 'picker2', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_women/Casual', height: 1.62, seed: 9, link: 'picker2',
  track: [at(0, -1.6, -.55, -.6, .5, 'squatPickL'), at(D + 1, -1.6, -.55, -.6, .5, 'squatPickL')] } };
const basket2 = obj('basket2', 'saffron_basket', [-1.25, 0, -.35], { fillK: [[0, 60]] });

// ---------- table T ----------
const T = [10, 12], TY = .93, tx = i => T[0] - 1.1 + i * .55;
const table = obj('table', 'work_table', [T[0], 0, T[1]], { w: 3, d: .8 });
const pile1 = obj('pile1', 'saffron_threads', [tx(0), TY, T[1]], { n: 220, r: .055, seed: 4 });
const gold = obj('gold', 'gold_bars', [tx(0) - .17, TY, T[1] - .08], {}, .3);
const jar1 = obj('jar1', 'spice_jar', [tx(1), TY, T[1]], {});
const heapT = obj('heapT', 'flower_mound', [tx(2) - .14, TY, T[1] - .08], { n: 160, r: .2, hr: .09, seed: 33 });
const C10 = [tx(2) + .08, TY, T[1] + .06];
const c10 = obj('c10', 'saffron_crocus', C10, { seed: 14, cut: true });
const tray = obj('tray', 'saffron_threads', [tx(2) + .25, TY, T[1] + .02], { n: 60, r: .045, tray: true, seed: 6 });
const fakeP = obj('fakeP', 'saffron_threads', [tx(3) - .06, TY, T[1]], { n: 90, r: .04, fake: true, seed: 8 });
const realP = obj('realP', 'saffron_threads', [tx(3) + .06, TY, T[1]], { n: 90, r: .04, seed: 9 });
const G1 = [tx(4) - .05, TY, T[1]], G2 = [tx(4) + .05, TY, T[1]];

// ---------- mound M and corm block C ----------
const M = [-10, 12], jar2 = obj('jar2', 'spice_jar', [M[0] + 1.9, 0, M[1] + .5], { seed: 3 });
const mound = obj('mound', 'flower_mound', [M[0], 0, M[1]], { n: 4200, r: 1.5, hr: .95 });
const CB = [-3, 13], corm = obj('corm', 'corm_block', [CB[0], 0, CB[1]], { w: .9, d: .32, h: .34 });

const beats = [];
// 1 hook: macro of red threads on the table, gold bars glint behind (sparkles)
beats.push({ t: 0, add: [field, ...heroes, ...near, ...pf, basket, picker2, basket2, table, pile1, gold, jar1, heapT, c10, tray, fakeP, realP, jar2, mound, corm],
  cam: cam([tx(0) - .03, TY + .03, T[1]], .32, .28, .15, { zoom: 'in' }), add2: [stk('sp1', 'sparkles', [tx(0) - .17, TY + .07, T[1] - .05], .035, { delay: .5 })] });
// 2 the jar on the premium table (sparkles)
beats.push({ t: L(1), remove: ['sp1'], cam: cam([tx(1), TY + .04, T[1]], .4, .18, -.1, { spin: .08 }), add: [stk('sp2', 'sparkles', [tx(1) + .04, TY + .11, T[1] + .01], .03, { delay: .8 })] });
// 3 field at dawn, push to the flower; x-ray: tepals ghost, the threads inside glow
beats.push({ t: L(2), remove: ['sp2'], cam: cam([C1[0], FH, C1[2]], 1.6, .3, .1, { zoom: 'in' }) });
beats.push({ t: F(2, .4), cam: cam([C1[0], FH, C1[2]], .32, .55, .1, { spin: .06 }) });
// 4 three threads lifted one by one (circle_ring around them)
beats.push({ t: L(3), cam: cam([C4[0], FH + .02, C4[2]], .36, .22, 0), add: [stk('rg4', 'circle_ring', [C4[0], FH + .1, C4[2]], .05, { delay: 2.0 })] });
// 5 threads into the jar
beats.push({ t: L(4), remove: ['rg4'], cam: cam([tx(1), TY + .07, T[1]], .4, .35, .2, { zoom: 'in' }) });
// 6 one flower vs a kilo: single flower, question (face_thinking)
beats.push({ t: L(5), cam: cam([C6[0], FH, C6[2]], .5, .2, -.2, { spin: .06 }), add: [stk('th6', 'face_thinking', [C6[0] + .035, FH + .07, C6[2]], .025, { delay: .6 })] });
// 7 pull back: the mound grows enormous next to the tiny jar
beats.push({ t: L(6), remove: ['th6'], cam: cam([M[0] + 1.9, .05, M[1] + .5], .5, .15, .5, { zoom: 'out' }) });
beats.push({ t: F(6, .3), cam: cam([M[0] + .8, .5, M[1] + .3], 4.6, .14, .45, { zoom: 'out' }), add: [stk('rg7', 'circle_ring', [M[0] + 1.9, .05, M[1] + .5], .12, { delay: .6 })] });
// 8 hand picking flower by flower into the basket
beats.push({ t: L(7), remove: ['rg7'], cam: cam([PK[0] + .15, .35, PK[1] + .4], 2.0, .25, .45, { zoom: 'in' }) });
// 9 dawn: the sun climbs, an unpicked flower wilts (sun sweep, no clock)
beats.push({ t: L(8), cam: cam([C9[0], FH - .01, C9[2]], .45, .15, .3, { spin: .05 }) });
// 10 fingers separate the threads at the table
beats.push({ t: L(9), cam: cam([C10[0] + .02, TY + .07, C10[2]], .55, .35, .1, { zoom: 'in' }) });
// 11 only a few weeks a year: field bare -> bloom -> bare (cycle arrows)
beats.push({ t: L(10), cam: cam([0, .3, -2], 9, .32, .1, { spin: .05 }), add: [stk('cy11', 'arrows_cycle', [0, 1.9, -2], .5, { delay: .4 })] });
// 12 twist: no seed pod (cross) — x-ray flower, empty base
beats.push({ t: L(11), remove: ['cy11'], cam: cam([C12[0], FH - .02, C12[2]], .36, .2, -.15, { zoom: 'in' }), add: [stk('x12', 'cross', [C12[0] + .01, .05, C12[2] + .03], .022, { delay: 1.6, pulse: true })] });
// 13 soil cutaway: corm + daughter cormlets, cloned flowers rise above
beats.push({ t: L(12), remove: ['x12'], cam: cam([CB[0], .26, CB[1]], .8, .1, .15, { spin: .05 }), add: [stk('rg13', 'circle_ring', [CB[0], .15, CB[1] + .18], .09, { delay: .8 })] });
// 14 fake dyed threads beside real ones (warning)
beats.push({ t: L(13), remove: ['rg13'], cam: cam([tx(3), TY + .02, T[1]], .46, .4, 0, { zoom: 'in' }), add: [stk('w14', 'warning', [tx(3) - .06, TY + .08, T[1]], .03, { delay: .8, pulse: true })] });
// 15 water test: real gold cloud vs fake red bleed (check / cross)
beats.push({ t: L(14), remove: ['w14'], cam: cam([tx(4), TY + .06, T[1]], .52, .12, 0, { zoom: 'in' }),
  add: [stk('ok15', 'check', [G1[0], TY + .15, T[1]], .025, { delay: 3.2 }), stk('x15', 'cross', [G2[0], TY + .15, T[1]], .025, { delay: 3.4 })] });
// 16 CTA: wide orbit over the field, horizon mid
beats.push({ t: L(15), remove: ['ok15', 'x15'], cam: cam([0, .6, 0], 11, .12, .3, { spin: .2, zoom: 'out' }), add: [stk('tu16', 'thumbs_up', [0, 1.6, 0], .8, { delay: .8 })] });
beats[0].add.push(...beats[0].add2); delete beats[0].add2;

// ---------- timing-dependent params ----------
const set = (id, k, v) => beats[0].add.find(a => a.id === id).params[k] = v;
set('pile1', 'glintK', [[0, 1], [E(0), 1], [E(0) + .5, 0]]); set('gold', 'glintK', [[0, 1], [E(0), 0]]);
set('c1', 'xrayK', [[0, 0], [F(2, .45), 0], [F(2, .7), 1], [E(2), 1], [E(2) + .3, 0]]); set('c1', 'glintK', [[0, 0], [F(2, .6), 0], [F(2, .8), 1], [E(2), 0]]);
set('c4', 'liftAt', [F(3, .1), F(3, .35), F(3, .6)]); set('c4', 'glintK', [[0, 0], [F(3, .1), 1], [E(3), 1], [E(3) + .1, 0]]);
set('jar1', 'fillK', [[0, .85], [L(4), .55], [F(4, .25), .55], [F(4, .75), .85]]); set('jar1', 'dropAt', [F(4, .2), F(4, .45), F(4, .7)]); set('jar1', 'lidK', [[0, 1], [L(4) - .3, 1], [L(4), 0], [E(4) - .3, 0], [E(4), 1]]);
set('mound', 'growK', [[0, 1], [L(6) - .1, 0], [F(6, .25), .05], [E(6) - .2, 1]]);
// 8 picking: three flowers, reach -> pinch -> into the basket
const picks = [F(7, .12), F(7, .42), F(7, .72)], reach = [];
picks.forEach((tp, i) => { const P = [PK[0] + PF[i][0], FH - .02, PK[1] + PF[i][1]]; set('pf' + i, 'pickAt', tp); set('pf' + i, 'dropAt', tp + .55);
  reach.push({ s: 'R', pt: P, k: [[tp - .45, 0], [tp - .05, 1], [tp + .05, 1], [tp + .3, 0]] }, { s: 'R', pt: [PK[0] + BK[0], .22, PK[1] + BK[1]], k: [[tp + .1, 0], [tp + .45, 1], [tp + .58, 1], [tp + .85, 0]] }); });
set('basket', 'fillK', [[0, 40], ...picks.map((tp, i) => [tp + .56, 41 + i])]);
beats[0].add.push({ id: 'picker', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.72, seed: 4, link: 'picker',
  track: [at(0, PK[0], -.55, PK[1], 0, 'squatPickR'), at(D + 1, PK[0], -.55, PK[1], 0, 'squatPickR')], reach } });
set('c9', 'wiltK', [[0, 0], [F(8, .2), 0], [E(8), 1]]);
// 10 the hand pinches thread tips of the cut flower one by one
const hTimes = [F(9, .12), F(9, .5)]; set('c10', 'liftAt', [hTimes[0], hTimes[1]]);
const HF = [-.6, -.62, .2], HU = [-.55, .7, .45], HIDE = [0, -3, 0], hk = (t, P, pose = 'open') => [t, ...P, ...HF, ...HU, pose];
const tipW = (i, lift) => add(add(C10, tip(i, true)), [Math.cos(i * 2.094 + .5) * .02 * lift, .07 * lift, -Math.sin(i * 2.094 + .5) * .02 * lift]);
const H = [hk(0, HIDE), hk(L(9) + .05, HIDE), hk(L(9) + .06, add(tipW(0, 0), [.12, .1, .06])),
  ...hTimes.flatMap((t0, i) => [hk(t0 - .3, add(tipW(i, 0), [.01, .012, .004])), hk(t0, tipW(i, 0), 'pinchT'), hk(t0 + 1.1, tipW(i, 1), 'pinchT'), hk(t0 + 1.3, add(tipW(i, 1), [.02, .02, .01]))]),
  hk(E(9), add(tipW(1, 1), [.15, .12, .08])), hk(E(9) + .01, HIDE)];
beats[0].add.push({ id: 'hand', type: 'gard_hand', pos: [0, 0, 0], anim: 'none', params: { side: 'R', link: 'hand', skin: '#a87458', track: H } });
set('field', 'bloomK', [[0, 1], [L(10) + .2, 1], [F(10, .25), 0], [F(10, .45), 1], [F(10, .7), 1], [F(10, .88), 0], [E(10) + .4, 1]]);
set('c12', 'xrayK', [[0, 0], [F(11, .25), 0], [F(11, .5), 1]]);
set('corm', 'cloneK', [[0, 0], [F(12, .25), 0], [E(12) - .3, 1]]);
const glasses = [obj('g1', 'saffron_glass', G1, { dropAt: L(14) + .2 }), obj('g2', 'saffron_glass', G2, { fake: true, dropAt: L(14) + .2 })];
beats[0].add.push(...glasses);

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'الزعفران',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .01,
  env: { ground: 'farm', island: { w: 200, d: 200, depth: 3.2 }, soil: 'coast_sand_rocks_02', soilRepeat: 24, cover: false, flatTop: true, soilTint: [1.2, 1.0, .82], pad: [-30, 30, -20, 30], haze: .45, sunElev: 5, sunAz: 30, turbidity: 6.5, birds: 3, motes: 0, clouds: 6,
    shadowFollow: true, sunElK: [[0, 5], [L(8), 5], [E(8), 24], [L(12), 30], [D, 36]], sunAzK: [[0, 30], [L(8), 30], [E(8), 42], [D, 48]],
    sfxBed: 'wind', sfxBeds: [{ cat: 'bird', idx: 0, gain: .03 }], sfxCalls: [{ cat: 'bubbles', idx: 0, times: [L(14) + .4], gain: .03 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...(b.cam || beats.slice(0, i).reverse().find(x => x.cam).cam) } })),
};
plan.beats.forEach(b => { delete b.t; delete b.cam; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.map(b => `${b.start.toFixed(2)}-${b.end.toFixed(2)} (${(b.end - b.start).toFixed(2)})`).join(' | '));
