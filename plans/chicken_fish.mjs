// "إنت متخيل إن فيه فلاح بيأكّل السمك بتاعه… ببلاش؟" (voice-over 2026-12-10, 16 lines, 64.4 s). Copied from plans/saffron.mjs (energetic camera).
// Integrated chicken-fish farm (FAO AC526E: broiler house on a slatted platform over the pond, 30-50 birds per 1000 m2; droppings fertilise
// the water -> plankton -> tilapia). New procedural pack in renderer/scene.js (cf_pond, cf_house, cf_drops, cf_school, cf_bubbles, cf_plankton,
// cf_aerator). Pond frame: floor y 0, water y 1.2, house floor y 2.2 over x +-3, z -3.5..1.5; the near side of the pond is a diorama cut at
// z 3 so the fish are seen under water. All spots sit within ~6 m of the house front so camera glides stay short.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const L = i => i === 0 ? 0 : S[Math.min(i, S.length - 1)].start;
const E = i => i + 1 < S.length ? S[i + 1].start : D;
const F = (i, f) => L(i) + (E(i) - L(i)) * f;
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, o.y || 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .18, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });
const cam = (target, dist, elev, az, o = {}) => ({ target, dist, elev, az, ...o });
const WY = 1.2, FY = 2.2, HZ = -1;

// ---------- timing keys ----------
const colorK = [[0, 0], [L(7), 0], [E(7) - .8, 1], [L(11), 1], [E(11) - .4, 2], [L(14), 2], [E(14), 1.5], [D, 1.4]];
const nightK = [[0, 0], [L(12) - .3, 0], [L(12) + .4, 1], [E(12) - .3, 1], [L(13) + .2, .3], [E(13), .25], [L(14), 0], [D, 0]];
const feedK = [[0, .35], [L(3), 1], [E(4), 1], [E(4) + .5, .25], [L(9), 1], [E(9), 1], [E(9) + .5, .25], [D, .25]];
const dungK = [[0, .15], [L(6), 1], [E(6), 1], [E(6) + .5, .25], [L(10), .25], [L(11), .9], [E(11), .9], [L(14), .2], [D, .2]];
const cloudK = [[0, 0], [L(6) + .6, 0], [E(6), 1], [E(7), .6], [D, .5]];
const bubK = [[0, .25], [L(7), .25], [E(7), 1], [L(12), 1], [L(12) + .9, 0], [L(14), 0], [L(14) + 1.5, .6], [D, .6]];
const modeK = [[0, 'swim'], [L(3) + 2, 'feed'], [E(4), 'swim'], [L(9), 'feed'], [E(9), 'swim'], [L(13) - .4, 'gasp'], [L(14) + 1.5, 'calm']];
const eats = [[2.7, 1.45, 2.0, 0], [F(4, .3), 1.0, 1.9, 1], [F(4, .55), 1.9, 1.8, 2], [F(4, .8), 1.3, 2.1, 3], [F(9, .4), 1.6, 2.0, 4], [F(9, .75), 1.1, 1.9, 5]];

const pond = obj('pond', 'cf_pond', [0, 0, 0], { colorK, nightK });
const house = obj('house', 'cf_house', [0, 0, HZ], {});
const drops = obj('drops', 'cf_drops', [0, 0, HZ], { feedK, dungK, cloudK });
const avoid = [[-1.7, -1.1, -1.2, -.6], [1.1, 1.7, -1.2, -.6], [-.3, .3, .6, 1.2], [-1.65, -1.15, .85, 1.35], [1.15, 1.65, .85, 1.35]];
const flockA = obj('flockA', 'br_flock', [0, FY + .025, HZ], { n: 26, area: [-2.75, 2.75, -2.25, 2.25], avoid, seed: 911, modeK: [[0, 'peck']], wanderK: [[0, .35]], eatAt: [0, 0] });
const flockB = obj('flockB', 'br_flock', [0, FY + .025, HZ], { n: 95, area: [-2.75, 2.75, -2.25, 2.25], avoid, seed: 917, r: .12, modeK: [[0, 'idle'], [L(13), 'pant']], wanderK: [[0, .08]] });
const school = obj('school', 'cf_school', [0, 0, 0], { n: 34, box: [-3.4, 3.6, .25, 1.12, .4, 2.3], modeK, eats });
const bubbles = obj('bubbles', 'cf_bubbles', [0, 0, 0], { onK: bubK, area: [-4, 4, .4, 2.8] });
const PL = [1.45, .72, 3.45];
const plank = obj('plank', 'cf_plankton', PL, { r: .3, showK: [[0, 0], [L(8) - .2, 0], [L(8) + .5, 1], [E(8) - .3, 1], [E(8) + .2, 0]] });
const AE = [3.6, WY, 2.0];
const aer = obj('aer', 'cf_aerator', AE, { onAt: L(14) + .3 }, .2), AE2 = 0;
const at = (t, x, y, z, yaw, pose) => [t, x, y, z, yaw, pose];
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.74, seed: 6, link: 'farmer',
  track: [at(0, -6.0, 1.97, HZ, .4, 'stand'), at(L(13), -6.0, 1.97, HZ, .4, 'stand'), at(L(13) + .5, -6.0, 1.97, HZ, .4, 'gasp'), at(L(14), -6.0, 1.97, HZ, .4, 'gasp'), at(L(14) + .5, -6.0, 1.97, HZ, .4, 'stand'), at(D + 1, -6.0, 1.97, HZ, .4, 'stand')] } };
const trees = [[-17, -30, 9], [-12, -33, 8], [-4, -36, 10], [6, -34, 8.5], [14, -31, 9.5], [19, -26, 8], [-20, -20, 8.5], [21, -14, 9]].map(([x, z, h], i) => glb('palm' + i, 'nature_pack/PalmTree_' + (1 + i % 4), x, z, h, { rotY: i }));
const bushes = [[-14, -6], [15, -8], [-15, 2], [16, 1], [-9, -27], [9, -28]].map(([x, z], i) => glb('bush' + i, 'nature_pack/Bush_' + (1 + i % 2), x, z, 1.2));

const beats = [];
// 1 hook: a pellet drops from the slats, a tilapia rises and gulps it (eyes)
beats.push({ t: 0, add: [pond, house, drops, flockA, school, bubbles, plank, farmer, ...trees, ...bushes],
  cam: cam([1.45, WY - .2, 2.0], 1.5, .04, .1, { zoom: 'in' }), add2: [stk('ey1', 'eyes', [1.75, WY + .25, 2.1], .12, { delay: .4 })] });
beats.push({ t: F(0, .7), cam: cam([1.4, WY - .05, 1.9], 2.2, .08, .1, { zoom: 'out' }) });
// 2 wide reveal: house on stilts over the pond
beats.push({ t: L(1), remove: ['ey1'], cam: cam([0, 1.8, -2], 14, .22, .32, { spin: .1, zoom: 'out' }) });
// 3 stilts + slatted floor from below: gaps against the sky
beats.push({ t: L(2), cam: cam([1.3, 1.9, HZ + 2.3], 2.6, -.05, .35, { spin: .06 }) });
beats.push({ t: F(2, .5), cam: cam([.8, FY - .05, HZ + 1.6], 1.6, -.42, .2, { zoom: 'in' }), add: [stk('rg3', 'circle_ring', [.8, FY - .03, HZ + 1.8], .14, { delay: .3 })] });
// 4 chickens pecking, feed spills through the slats into the water
beats.push({ t: L(3), remove: ['rg3'], cam: cam([.4, FY + .3, HZ + .6], 3.6, .28, .15, { zoom: 'in' }) });
beats.push({ t: F(3, .55), cam: cam([.4, 1.65, HZ + 1.6], 2.4, .02, .12, { spin: .05 }), add: [stk('ad4', 'arrow_down', [-.5, 1.75, HZ + 2.4], .14, { delay: .2 })] });
// 5 underwater: the fish catch the pellets
beats.push({ t: L(4), remove: ['ad4'], cam: cam([1.45, .8, 1.9], 2.3, .02, 0, { zoom: 'in' }), add: [stk('yum5', 'face_yum', [2.0, 1.05, 2.2], .1, { delay: 2.4 })] });
// 6 transition: the camera dives from the floor edge under the house
beats.push({ t: L(5), remove: ['yum5'], cam: cam([0, FY + .4, HZ + 1.2], 4.2, .4, -.15, { spin: .06 }) });
beats.push({ t: F(5, .5), cam: cam([1.4, .9, 1.6], 2.6, .0, -.05, { zoom: 'in' }) });
// 7 droppings fall and dissolve into a green cloud
beats.push({ t: L(6), cam: cam([-1.4, 1.15, 1.6], 2.2, .06, -.08, { spin: .05 }), add: [stk('ck7', 'circle_ring', [-1.4, .95, 1.9], .2, { delay: 1.8 })] });
// 8 the water turns green (bloom), wide
beats.push({ t: L(7), remove: ['ck7'], cam: cam([0, 1.1, -3], 11, .28, -.28, { spin: .08 }) });
// 9 macro x-ray: algae cells, copepods, a tilapia fry grazing
beats.push({ t: L(8), cam: cam(PL, 1.6, .05, .08, { zoom: 'in' }) });
// 10 parallel: chickens eat above, fish eat below in one frame (check)
beats.push({ t: L(9), cam: cam([1.4, 1.55, 1.3], 4.8, .0, .03, { spin: .04 }), add: [stk('ok10', 'check', [2.0, 1.65, 2.2], .14, { delay: 2.2 })] });
// 11 warning: too many chickens crowd the house (cross, pulse)
beats.push({ t: L(10), remove: ['ok10', 'flockA'], add: [flockB, stk('x11', 'cross', [.7, FY + 1.0, HZ + 1.6], .22, { delay: 1.2, pulse: true })], cam: cam([0, FY + .3, HZ], 6.2, .14, .2, { zoom: 'in' }) });
// 12 the water goes very dark green
beats.push({ t: L(11), remove: ['x11'], cam: cam([0, .9, 0], 8, .2, -.25, { spin: .06 }), add: [stk('wr12', 'warning', [-1.6, 2.0, 2.2], .2, { delay: 1.0, pulse: true })] });
// 13 night: the bubbles stop, dim blue underwater (arrows down)
beats.push({ t: L(12), remove: ['wr12'], cam: cam([-1.4, .7, 1.8], 2.3, .02, -.03, { zoom: 'in' }), add: [stk('dn13', 'arrow_down', [-1.9, 1.0, 2.2], .14, { delay: .9, pulse: true })] });
// 14 pink dawn: fish gasp at the surface; the farmer on the walkway is worried
beats.push({ t: L(13), remove: ['dn13'], cam: cam([-1.4, WY - .03, 1.8], 2.3, .04, .05, { zoom: 'in' }) });
beats.push({ t: F(13, .55), cam: cam([-5.6, 2.8, HZ], 4.2, .1, .3, { spin: .05 }), add: [stk('sc14', 'face_scream', [-5.6, 4.0, HZ + .2], .16, { delay: .3 })] });
// 15 fewer chickens + the paddle-wheel aerator, calm fish (check)
beats.push({ t: L(14), remove: ['sc14', 'flockB'], add: [flockA, aer], cam: cam([AE[0] - 1.2, 1.7, AE[2] - .8], 7, .2, .3, { spin: .05 }) });
beats.push({ t: F(14, .55), cam: cam([1.5, .75, 1.9], 2.6, .02, .08, { zoom: 'in' }), add: [stk('ok15', 'check', [2.1, 1.0, 2.2], .13, { delay: .5 })] });
// 16 CTA: wide orbit in the golden morning, horizon mid
beats.push({ t: L(15), remove: ['ok15'], cam: cam([0, 1.8, -4], 19, .16, .3, { spin: .2, zoom: 'out' }), add: [stk('tu16', 'thumbs_up', [0, 6.0, -4], 1.3, { delay: .8 })] });
beats[0].add.push(...beats[0].add2); delete beats[0].add2;

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'فراخ فوق السمك',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'farm', island: { w: 220, d: 220, depth: 3.2 }, soil: 'aerial_grass_rock', soilRepeat: 30, cover: false, flatTop: true, soilTint: [.95, 1.05, .85], pad: [-30, 30, -35, 30],
    horizon: 'nile', haze: .4, dawnK: [[0, 0], [L(12) + .2, 0], [L(13), 1], [E(13), 1], [L(14), .55], [L(15), .4], [D, .35]], sunElev: 38, sunAz: 30, turbidity: 6, birds: 4, motes: 0, clouds: 7, nightK,
    shadowFollow: true, sunElK: [[0, 38], [L(12), 38], [L(12) + .4, 2.5], [E(13), 4], [L(14), 9], [L(15), 12], [D, 14]], sunAzK: [[0, 30], [D, 30]],
    sfxBed: 'water', sfxBeds: [{ cat: 'bird', idx: 0, gain: .03 }, { cat: 'chicken', idx: 0, gain: .03 }],
    sfxCalls: [{ cat: 'chicken', idx: 1, times: [L(3) + .3, L(9) + .3, L(10) + .5], gain: .05 }, { cat: 'water', idx: 0, times: [2.6, F(4, .3), F(4, .55)], gain: .04 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...(b.cam || beats.slice(0, i).reverse().find(x => x.cam).cam) } })),
};
plan.beats.forEach(b => { delete b.t; delete b.cam; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.map(b => `${b.start.toFixed(2)}-${b.end.toFixed(2)} (${(b.end - b.start).toFixed(2)})`).join(' | '));
