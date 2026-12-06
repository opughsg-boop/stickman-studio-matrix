// "عايز تعمل مزرعة فراخ؟ هات أوضة، وحط فيها فراخ..." (user's own voice, 2026-12-06, 11 lines, ~36 s). Build-it-from-scratch chain:
// a small tunnel-ventilated broiler house (renderer pc_* pack), 9 x 3.2 m, cutaway front, whitewashed block walls, steel back-slope roof.
// 1 empty house, the flock appears  2 summer heat: birds collapse (fire, fever, cross)  3 no sweat (drop + no entry), they pant (beaks open)
// 4 windows swing open but the air hangs still, ammonia haze (cross)  5 two 50-inch exhaust fans spin up, air streaks run pad end -> fan end (check)
// 6 noon: the streaks turn orange, heat shimmer, birds pant again (cross)  7 wet cellulose pads: water trickles, the streaks turn blue (check)
// 8 humid fog, birds pant (drops, cross)  9 wall sensor; green signal dots run along wires to fans and pad pipe (check, cycle)
// 10 the whole house running, camera rises (sparkles, brain)  11 CTA: the Farmer outside the house talks to us, thumbs up.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const PI = Math.PI, R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(29);
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, o = {}) => ({ id, type, pos, params, anim: 'none', dust: false, delay: 0, ...(o.rotY != null ? { rotY: o.rotY } : {}) });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const L = i => W(i, 0);

// house: x -4.5..4.5 (pad end -x, fan end +x), z -1.6 (back wall) .. 1.6 (open front, camera side)
const HW = 9, HD = 3.2, X0 = -HW / 2, X1 = HW / 2, ZB = -HD / 2;
const FLOCK = [-3.8, 3.8, -1.25, 1.2], FANZ = [-.75, .75], SEN = [1.2, 1.45, ZB + .23];
const on = (t, d = 1, a = 0, b = 1) => [[0, a], [t, a], [t + d, b]];
const fanK = [[0, 0], [W(4, 1), 0], [W(4, 1) + 1.4, 7], [W(8, 4), 7], [W(8, 4) + .6, 4.5], [W(8, 6), 4.5], [W(8, 6) + .8, 8], [L(9) + 1, 6.5]];
const airSpeed = [[0, .05], [W(4, 1), .05], [W(4, 1) + 1.4, 1.8], [L(9), 1.8]];
const airA = [[0, 0], [W(3, 2), 0], [W(3, 3) + .4, .35], [W(4, 1), .35], [W(4, 1) + 1, 1]];
const coolK = [[0, .35], [L(5), .35], [W(5, 4), 0], [W(6, 5), 0], [W(6, 9) + .3, 1], [L(7), 1], [W(7, 2), .7], [L(8), .7], [W(8, 6), 1]];
const heatK = [[0, 0], [W(1, 2), 0], [W(1, 2) + .8, 1], [L(3), 1], [W(3, 3), .3], [L(4), 0], [W(5, 2), 0], [W(5, 3) + .6, 1], [W(6, 6), 1], [W(6, 9) + .5, 0]];
const wetK = on(W(6, 3) + .2, 1.2), waterK = [[0, 0], [W(6, 4), 0], [W(6, 4) + .4, 1], [W(8, 4), 1], [W(8, 4) + .4, .2], [W(8, 6), .2], [W(8, 6) + .4, 1]];
const fogK = [[0, 0], [W(7, 1), 0], [W(7, 2) + .6, 1], [W(8, 4), 1], [W(8, 6) + .6, 0]];
const H0 = .42, heightK = [[0, .001], [W(0, 6) - .1, .001], [W(0, 7) + .6, H0]];
const modeK = [[0, 'idle'], [W(1, 3), 'tired'], [W(2, 5), 'pant'], [W(4, 3), 'idle'], [W(5, 4), 'pant'], [W(6, 9), 'idle'], [W(7, 4), 'pant'], [W(8, 5), 'idle'], [L(9) + .6, 'peck']];
const SICK = [3, 11, 19, 27, 35], sickK = [[0, 0], [W(1, 4), 1], [L(2), 1], [L(2) + .05, 0]];

const world = [
  obj('yard', 'coop_floor', [0, 0, 3.0], { w: 11, d: 2.8, yard: true }),
  obj('house', 'pc_house', [0, 0, 0], { w: HW, d: HD, h: 2.4, wins: [-2.6, 0, 2.6], fans: FANZ, openK: on(W(3, 0), .9) }),
  obj('litter', 'br_litter', [0, 0, .05], { w: HW - .4, d: HD - .5, seed: 883 }),
  obj('fanA', 'pc_fan', [X1 - .1, 1.13, FANZ[0]], { side: 1, speedK: fanK }), obj('fanB', 'pc_fan', [X1 - .1, 1.13, FANZ[1]], { side: 1, speedK: fanK.map(([t, v]) => [t + .25, v]) }),
  obj('pad', 'pc_pad', [X0 + .28, .25, .05], { len: 2.4, h: 1.6, wetK, waterK }),
  obj('air', 'pc_air', [0, 0, 0], { x0: X0 + .5, x1: X1 - .4, y: [.35, 1.9], z: [-1.2, 1.1], n: 60, speedK: airSpeed, alphaK: airA, coolK, heatK }),
  obj('smell', 'br_haze', [0, 0, 0], { area: [-3.5, 3.5, -1.1, 1.0], y0: .35, y1: 1.1, n: 16, smellK: [[0, 0], [W(3, 4), 0], [W(3, 5) + .6, 1], [W(4, 3), 1], [W(4, 6), 0]] }),
  obj('fog', 'br_haze', [0, 0, 0], { area: [-3.8, 3.8, -1.2, 1.1], y0: .5, y1: 1.9, n: 18, color: '#e9f1f6', size: .9, opacity: .38, seed: 931, smellK: fogK }),
  obj('sensor', 'pc_sensor', SEN, { rotY: -PI / 2, pos: SEN, activeK: on(W(8, 4), .5),
    wires: [[SEN, [SEN[0], 2.25, SEN[2]], [X1 - .3, 2.25, SEN[2]], [X1 - .3, 1.8, FANZ[0]]], [SEN, [SEN[0], 2.25, SEN[2]], [X0 + .28, 2.25, SEN[2]], [X0 + .28, 1.9, -1.0]]] }),
];
// fields round the house: palms far out, shrubs, grass clumps (kept out of the front corridor)
[[-9, -6, 9.5, 1], [9.5, -5.5, 9, 2], [-11, 2, 8.5, 3]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.9, params: { sway: .01, ph: i } })));
[[-5.6, -1.5, .9, 'nature_pack/Bush_1'], [5.9, -1.8, 1.0, 'nature_pack/Bush_2'], [-5.4, 2.2, .6, 'ph/shrub_02'], [6.2, 2.0, .55, 'ph/shrub_01']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
for (let i = 0, n = 0; i < 600 && n < 30; i++) { const x = -8 + R() * 16, z = -5 + R() * 10.5; if (x > -5.2 && x < 5.2 && z > -2.2 && z < 4.6) continue;
  world.push(glb('gr' + n, ['nature_pack/Grass', 'nature_pack/Grass_2', 'nature_pack/Grass_Short'][n % 3], x, z, .3 + R() * .25, { rotY: R() * 6, params: { sway: .03, ph: n } })); n++; }

const flock = obj('flock', 'br_flock', [0, 0, 0], { n: 40, area: FLOCK, seed: 951, margin: .15, link: 'flock', heightK, modeK, sick: SICK, sickK,
  wanderK: [[0, .1], [W(1, 3), .02], [W(4, 3), .12], [W(5, 4), .03], [W(6, 9), .12], [W(7, 4), .03], [W(8, 5), .12]] });
const F = [3.6, 2.3];   // the Farmer outside the open front, fan end, lines 9-11
const farmer = obj('farmer', 'glb', [F[0], 0, F[1]], { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', handoff: true, ual: ['Idle_Loop', 'Idle_Talking_Loop'] }, { rotY: -PI * .75 });

const beats = [
  // 1 "want a chicken farm? get a room": the empty house, wide; "put chickens in it": the flock appears, camera moves in
  { t: 0, add: [...world, flock], camera: { target: [0, .9, 0], dist: 9.5, elev: .32, az: .12, zoom: 'in' } },
  { t: W(0, 6) - .2, add: [stk('pd1', 'point_down', [0, 1.3, .3], .14, { delay: .6 })], camera: { target: [-.4, .3, .2], dist: 4.6, elev: .5, az: .2, zoom: 'in' } },
  // 2 summer heat: the sun's fire over the roof, birds collapse (fever, cross)
  { t: L(1), remove: ['pd1'], add: [stk('fi2', 'fire', [0, 3.6, -.4], .45, { delay: W(1, 2) - L(1) }), stk('fv2', 'face_fever', [-1.6, .75, .2], .1, { delay: W(1, 4) - L(1) + .3 }), stk('x2', 'cross', [1.2, .9, .3], .14, { delay: W(1, 6) - L(1) })],
    camera: { target: [0, .9, 0], dist: 8.5, elev: .3, az: -.1, zoom: 'out' } },
  // 3 a chicken can't sweat (drop + no entry); it pants to cool down: close on open beaks (lungs)
  { t: L(2), remove: ['fi2', 'fv2', 'x2'], add: [stk('dr3', 'water_drop', [-.6, .8, .6], .08, { delay: W(2, 4) - L(2) }), stk('ne3', 'no_entry', [-.45, .8, .62], .08, { delay: W(2, 4) - L(2) + .3 }),
    stk('lg3', 'lungs', [.2, .75, .6], .08, { delay: W(2, 6) - L(2) + .2, pulse: true })], camera: { target: [-.2, .3, .7], dist: 1.7, elev: .25, az: .15, zoom: 'in' } },
  // 4 open the windows: shutters swing up; but the air hangs still and the smell chokes (haze, sick, cross)
  { t: L(3), remove: ['dr3', 'ne3', 'lg3'], add: [stk('ar4', 'arrow_curve_up', [0, 2.15, -1.2], .14, { delay: .4 })], camera: { target: [0, 1.0, -.6], dist: 6.5, elev: .2, az: .05, zoom: 'out' } },
  { t: W(3, 2) - .1, remove: ['ar4'], add: [stk('sk4', 'face_sick', [.4, 1.2, .5], .1, { delay: W(3, 5) - W(3, 2) + .4 }), stk('x4', 'cross', [-.6, 1.4, .4], .13, { delay: W(3, 6) - W(3, 2) })],
    camera: { target: [0, .6, 0], dist: 4.6, elev: .35, az: -.25, zoom: 'in' } },
  // 5 big fans: the two exhaust fans spin up; air streaks run from the first end of the house to the last (arrow, check)
  { t: L(4), remove: ['sk4', 'x4'], add: [stk('ok5', 'check', [X1 - .3, 2.0, .6], .14, { delay: W(4, 2) - L(4) + .6 })], camera: { target: [X1 - .6, 1.0, 0], dist: 5.0, elev: .18, az: -.6, zoom: 'in' } },
  { t: W(4, 3), remove: ['ok5'], add: [stk('ar5', 'arrow_right', [0, 2.0, .6], .2, { delay: .2 })], camera: { target: [0, .8, 0], dist: 10.5, elev: .32, az: .05, zoom: 'out' } },
  // 6 noon: the fans just spin hot air (orange streaks, shimmer, fire, panting, cross)
  { t: L(5), remove: ['ar5'], add: [stk('fi6', 'fire', [2.2, 3.4, -.6], .35, { delay: W(5, 3) - L(5) }), stk('x6', 'cross', [X1 - .6, 2.0, .5], .14, { delay: W(5, 7) - L(5) })],
    camera: { target: [1.6, .8, 0], dist: 6.4, elev: .26, az: -.35, zoom: 'in' } },
  // 7 wet pads in front of the air: water trickles down the honeycomb, the streaks turn blue (drop, arrow, check)
  { t: L(6), remove: ['fi6', 'x6'], add: [stk('dr7', 'water_drop', [X0 + .5, 2.15, .4], .1, { delay: W(6, 5) - L(6) }), stk('ok7', 'check', [X0 + 1.4, 1.9, .5], .14, { delay: W(6, 10) - L(6) })],
    camera: { target: [X0 + .6, .9, .1], dist: 4.6, elev: .18, az: .6, zoom: 'in' } },
  { t: W(6, 9) - .1, remove: ['dr7'], add: [stk('ar7', 'arrow_right', [X0 + 2.0, 1.7, .5], .16, { delay: .2 })], camera: { target: [-1.4, .8, 0], dist: 6.8, elev: .25, az: .35, zoom: 'out' } },
  // 8 too humid: fog fills the house, birds pant again (drops, cross)
  { t: L(7), remove: ['ok7', 'ar7'], add: [0, 1, 2].map(k => stk('hd8' + k, 'water_drop', [-1 + k * .9, 1.5 + (k % 2) * .25, .4], .08, { delay: W(7, 2) - L(7) + k * .25 })).concat([stk('x8', 'cross', [.2, .9, .7], .12, { delay: W(7, 5) - L(7) })]),
    camera: { target: [0, .6, .3], dist: 3.6, elev: .3, az: .1, zoom: 'in' } },
  // 9 temperature + humidity sensor on the wall, green signals to fans and pad water: they run by themselves (magnifier, cycle, check)
  { t: L(8), remove: ['hd80', 'hd81', 'hd82', 'x8'], add: [farmer, stk('mg9', 'magnifier', [SEN[0] + .3, SEN[1] + .3, SEN[2] + .2], .1, { delay: .5 })], modes: { farmer: { ual: 'Idle_Loop', face: 0 } },
    camera: { target: [SEN[0], 1.3, SEN[2]], dist: 2.6, elev: .12, az: 0, zoom: 'in' } },
  { t: W(8, 4) - .1, remove: ['mg9'], add: [stk('cy9', 'arrows_cycle', [SEN[0], 2.0, SEN[2] + .3], .16, { delay: .3 }), stk('ok9', 'check', [X1 - .5, 2.1, .4], .13, { delay: W(8, 7) - W(8, 4) + .1 })],
    camera: { target: [1.5, 1.1, -.3], dist: 7.5, elev: .2, az: -.12, zoom: 'out' } },
  // 10 the modern farm: everything running, camera rises (brain over the sensor, sparkles)
  { t: L(9), remove: ['cy9', 'ok9'], add: [stk('br10', 'brain', [SEN[0], 2.0, SEN[2] + .3], .16, { delay: W(9, 3) - L(9) }), stk('sp10', 'sparkles', [-1.0, 1.5, .5], .14, { delay: W(9, 4) - L(9) })],
    camera: { target: [0, .8, 0], dist: 10.5, elev: .62, az: .2, zoom: 'out' } },
  // 11 CTA: the Farmer outside the house turns to us and talks; thumbs up
  { t: L(10), remove: ['br10', 'sp10'], add: [stk('tu11', 'thumbs_up', [F[0] + .45, 1.65, F[1] + .1], .14, { delay: .5 })], modes: { farmer: { ual: 'Idle_Talking_Loop', face: 0 } },
    camera: { target: [F[0], 1.15, F[1]], dist: 3.6, elev: .12, az: .35, spin: .25, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'تبريد عنبر الفراخ',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40,
  env: { island: { w: 22, d: 16, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 8, soilTint: [1.0, .94, .86], horizon: 'nile', cover: 'high',
    haze: .5, sunElev: 58, sunAz: 30, turbidity: 2.4, water: '#7f9a8f', waves: 0, foam: false, birds: 2, birdModel: 'Stork', motes: .5, clouds: 10,
    sfxBed: 'chicken', sfxBeds: [{ cat: 'wind', idx: 0, gain: .015 }], sfxCalls: [{ cat: 'water', idx: 0, times: [W(6, 4) + .2], dur: 2.0, gain: .03 }] },
  checks: { clearance: { margin: .03, samples: 5, skip: world.map(o => o.id) } },
  style: { camEase: .6, captionY: .78, exposure: .72, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
