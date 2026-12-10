// "البيضة اللي في التلاجة دي… عمرها ما كانت هتبقى كتكوت!" (voice-over 2026-12-10, 16 lines, 48.5 s). Copied from plans/chicken_fish.mjs
// (energetic camera like plans/cashew.mjs: push-ins, macro close-ups, short glides between compact spots).
// New procedural egg pack in renderer/scene.js (eg_fridge, eg_hen rooster/ghost/x-ray, eg_inside, eg_disc, eg_embryo, eg_clutch, eg_stack,
// eg_moon, eg_bowl, eg_fried, eg_layers). Numbers are shown as objects only: 25 h = the egg travelling the whole oviduct, 300 eggs = a tall
// stack of trays, 21 days = the embryo sequence inside the candled egg, 37.5 degrees = the warm glow under the broody hen.
// Spots (all within ~6 m): village yard + mud coop with nest boxes at the origin; outdoor kitchen corner (lime wall, table, fridge) at
// x 2-5.5; ground nest of the broody hen at (-1.3, 1.0); open layer shed at x -6.5.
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

// ---------- yard + coop (layout from plans/hen_laying.mjs) ----------
const NB = .25, NH = .40, NX = -.45, NZ = -.09, BOX0 = NX - .18, FLOOR = NB + .03, HY = FLOOR;
const EGG = [BOX0, FLOOR + .035, NZ + .06];
const R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(29), r3 = v => Math.round(v * 1000) / 1000;
const world = [
  obj('yard', 'coop_floor', [.4, 0, 1.15], { w: 5.2, d: 2.9, yard: true }),
  obj('coop', 'hen_coop', [0, 0, -3.0], { w: 3.5, t: .25, h: 2.1, zb: -2.7, zf: -.3 }, PI),
  obj('nests', 'nest_row', [NX, 0, NZ], { n: 2, bench: NB, h: NH, eggBox: 1, eggsK: [[0, 1]] }),
];
[[-3.4, -6.5, 9], [3.8, -7.5, 10.5], [-1.2, -9, 8], [7.6, -6.5, 9.5], [-12.5, 3.5, 8.5], [8.5, 4.5, 9]].forEach(([x, z, h], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${1 + i % 3}`, x, z, h, { rotY: i * 1.9, params: { sway: .01, ph: i } })));
[[-2.4, -.1, .9, 'nature_pack/Bush_1'], [6.2, 2.2, .8, 'ph/shrub_02'], [-2.7, 2.9, .7, 'ph/shrub_01'], [1.2, 4.2, .6, 'ph/shrub_01'], [-2.2, 3.6, .35, 'ph/rock_07']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
for (let i = 0, n = 0; i < 600 && n < 30; i++) { const x = -3 + R() * 10, z = -1 + R() * 7;
  if (x > -2.3 && x < 5.8 && z > -.8 && z < 2.7) continue; if (Math.abs(x) < 2.2 && z < -.2) continue;
  world.push(glb('gr' + n, ['nature_pack/Grass', 'nature_pack/Grass_2', 'nature_pack/Grass_Short'][n % 3], r3(x), r3(z), r3(.3 + R() * .25), { rotY: R() * 6, params: { sway: .03, ph: n } })); n++; }

// ---------- kitchen corner: lime wall, table (top .93), fridge ----------
const TY = .93, TZ = 1.0, FR = [5.05, 0, .62];
world.push(obj('kwall', 'eg_wall', [3.6, 0, .12], { w: 3.8, h: 2.3, t: .25 }));
world.push(obj('table', 'work_table', [3.15, 0, TZ], { w: 2.5, d: .7 }));
const fridge = obj('fridge', 'eg_fridge', FR, { heroOut: 7, openK: [[0, .15], [1.1, 1], [3.0, 1], [3.6, 0], [30.0, 0], [30.7, 1], [E(10) - .2, 1], [E(10) + .5, 0]] });
const HERO = [FR[0], .9 + .015 + .028, FR[2] + .08 + .031];   // egg i=2, j=1 in the holder
// ---------- hens ----------
const BRN = { pal: ['#8c4a22', '#e0a15e', '#3b1d0c'], legC: '#d6a93c', skin: '#cf4a3c' };
const henTrack = [[0, .15, 1.05, 'peck', .6], [2.4, .15, 1.05, 'idle'], [4.2, .15, 1.05, 'peck'], [5.3, -.2, .9, 'idle'], [5.9, -.63, .62, 'idle', PI],
  [6.5, BOX0, NZ + .02, 'idle', null, HY], [6.9, BOX0, NZ - .01, 'idle', 0, HY], [7.2, BOX0, NZ - .01, 'brood', 0, HY], [8.0, BOX0, NZ - .01, 'brood', 0, HY],
  [8.2, BOX0, NZ + .02, 'idle', 0, HY], [8.75, BOX0 + .05, .5, 'idle', null, 0], [9.6, BOX0 + .05, .55, 'idle', -.6, 0], [11.4, -.5, .9, 'peck'], [D, -.5, .9, 'peck']];
const hen = obj('hen', 'eg_hen', [0, 0, 0], { height: .42, seed: 4, link: 'hen', look: BRN, track: henTrack });
const laid = obj('laid', 'lay_egg', [0, 0, 0], { show: [7.95, D], path: [[0, EGG]], color: '#c08458', wetK: [[7.9, 1], [10, .6]] });
const ghostR = obj('ghostR', 'eg_hen', [0, 0, 0], { height: .55, seed: 12, rooster: true, ghost: true, track: [[0, .75, 1.3, 'idle', -1.3], [D, .75, 1.3, 'idle']] });
const roost = obj('roost', 'eg_hen', [0, 0, 0], { height: .55, seed: 12, rooster: true, link: 'roost', look: { pal: ['#7a2a12', '#e0882a', '#121a16'], hackle: '#e39a35', legC: '#d6a93c', skin: '#cf4a3c' },
  track: [[0, 9, -9, 'idle', 0], [L(6) - .9, 9, -9, 'idle'], [L(6) - .85, -1.8, 1.85, 'idle', 1.3], [L(6) + 1.1, .35, 1.3, 'idle'], [L(6) + 2.6, .35, 1.3, 'peck'], [D, .35, 1.3, 'peck']] });
const XH = [1.0, 1.75];
const xhen = obj('xhen', 'eg_hen', [0, 0, 0], { height: .42, seed: 6, look: BRN, track: [[0, XH[0], XH[1], 'peck', -PI / 2], [L(4) - .6, XH[0], XH[1], 'idle'], [E(4) + .3, XH[0], XH[1], 'peck'], [D, XH[0], XH[1], 'peck']],
  xrayK: [[L(4), 0], [L(4) + .5, 1], [E(4) - .3, 1], [E(4) + .2, 0]], eggK: [[L(4) + .4, 0], [E(4) - .35, 1]] });
const hen3 = obj('hen3', 'eg_hen', [0, 0, 0], { height: .41, seed: 9, look: { pal: ['#a3562b', '#f0b878', '#4a2410'], legC: '#d6a93c', skin: '#cf4a3c' }, track: [[0, 1.9, 2.0, 'peck', 2.4], [12, 1.7, 2.3, 'peck'], [D, 1.7, 2.3, 'peck']] });
const BN = [-1.3, 0, 1.05];
const clutch = obj('clutch', 'eg_clutch', BN, { n: 5, warmK: [[L(9) - .2, 0], [L(9) + .6, 1], [E(9), 1], [E(9) + .5, 0]] });
const brood = obj('brood', 'eg_hen', [0, 0, 0], { height: .42, seed: 11, look: BRN, track: [[0, BN[0], BN[2] - .02, 'brood', .3], [D, BN[0], BN[2] - .02, 'brood', .3]] });
const EMB = [BN[0] + .05, 0, BN[2] + .21];
const emb = obj('emb', 'eg_embryo', EMB, { color: '#d9a878', shellK: [[0, 1], [F(9, .22), 1], [F(9, .3), .22], [F(9, .86), .22], [F(9, .9), 1]],
  glowK: [[F(9, .22), 0], [F(9, .3), 1], [F(9, .86), 1], [F(9, .92), 0]], vesK: [[F(9, .3), 0], [F(9, .45), 1]], embK: [[F(9, .45), 0], [F(9, .6), 1]],
  chickK: [[F(9, .58), 0], [F(9, .76), 1]], hatchK: [[F(9, .78), 0], [E(9) - .15, 1]], fluffK: [[E(9) - .45, 0], [E(9) + .8, 1]] });
// fridge egg (fertilized, development frozen)
const FE = [FR[0] + .17, .5 + .003, FR[2] + .14];
const embF = obj('embF', 'eg_embryo', FE, { color: EGB(), shellK: [[0, .28]], glowK: [[0, 0]], vesK: [[L(10), 1], [F(10, .55), 1], [F(10, .8), .25]], frostK: [[F(10, .3), 0], [F(10, .7), 1]] });
function EGB() { return '#c08458'; }
// ---------- table props (x along the table) ----------
const tx = { stack: 2.1, disc: 2.62, lone: 3.0, bowl: 3.35, cut: 3.7, pan: 4.15 };
const stack = obj('stack', 'eg_stack', [tx.stack, TY, TZ], { n: 12, stackK: [[0, 0], ...Array.from({ length: 12 }, (_, i) => [F(5, .06) + i * .22, i + 1])] });
const discF = obj('discF', 'eg_disc', [tx.disc, TY, TZ - .006], { kind: 'fert' }), discP = obj('discP', 'eg_disc', [tx.disc, TY, TZ + .106], { kind: 'plain' });
const lone = obj('lone', 'eg_embryo', [tx.lone, TY, TZ + .05], { color: '#c08458', shellK: [[0, 1]] });
const bowl = obj('bowl', 'eg_bowl', [tx.bowl, TY, TZ + .05], { crackK: [[0, 0], [F(12, .1), 0], [F(12, .55), 1]] });
const stand = obj('stand', 'glass_block', [tx.cut, TY, TZ + .05], {});
const cut = obj('cut', 'eg_inside', [tx.cut, TY + .042, TZ + .05], { kind: 'fert', rockK: [[L(13), 0], [F(13, .25), .55], [F(13, .5), -.55], [F(13, .75), .45], [E(13), 0]] });
const fried = obj('fried', 'eg_fried', [tx.pan, TY + .075, TZ - .05], { pan: true, cookK: [[0, 0], [F(14, .05), 0], [F(14, .7), 1]] }, -PI / 2);
// ---------- sky clock (one egg a day) ----------
const TRAY = [0, .35, 2.4];
const d0 = L(3) + .2, d1 = E(3) - .2, dayK = [[0, .5], [d0, .3], [d1, 3.3], [D, 3.3 + (D - d1) * .002]], dayT = d => d0 + (d - .3) / 3 * (d1 - d0);
const sun = obj('sun', 'sky_sun', [TRAY[0], 0, TRAY[2]], { dayK, z: -30, r: 1.1, peakS: 5.5, spanS: 4.5, seasonK: [[0, 0]], sumK: [[0, 0]], sumOp: [[0, 0]], winK: [[0, 0]], winOp: [[0, 0]] }, PI);
const moon = obj('moon', 'eg_moon', [TRAY[0], 0, TRAY[2]], { dayK, z: -30, r: .8, peak: 5.5, span: 4.5 }, PI);
const crate = glb('crate', 'ph/wooden_crate_01', TRAY[0], TRAY[2], .35, { rotY: .05 });
const tray = obj('tray', 'egg_tray', [TRAY[0], .35, TRAY[2]], { fill: [12, 13, 7, 17], eggsK: [[0, 0], [dayT(.55), 1], [dayT(1.55), 2], [dayT(2.55), 3]] });
const nightK = [[0, 0], ...[0, 1, 2].flatMap(k => [[dayT(k + .7), 0], [dayT(k + .85), .8], [dayT(k + 1.15), .8], [dayT(k + 1.3), 0]]), [D, 0]];
// ---------- layer shed ----------
const SH = [-6.5, 0, -1.2];
const shed = obj('shed', 'eg_layers', SH, { len: 6, cages: 6, speed: .14 });

const beats = [];
// 1 hook: the fridge opens, egg holder, push into one egg (eyes)
beats.push({ t: 0, add: [...world, fridge, hen, laid, ghostR, roost, xhen, hen3, clutch, brood, emb, embF, stack, discF, discP, lone, bowl, stand, cut, fried, sun, moon, crate, tray, shed],
  cam: cam([FR[0], 1.05, FR[2] + .2], 2.0, .08, -.15, { zoom: 'in' }) });
beats.push({ t: 1.1, cam: cam(HERO, .32, .1, -.05, { zoom: 'in' }), add: [stk('ey1', 'eyes', [HERO[0] - .05, HERO[1] + .07, HERO[2] + .02], .035, { delay: .3 })] });
// 2 the hen alone; the rooster's place is an empty dark silhouette with a cross
beats.push({ t: L(1), remove: ['ey1'], cam: cam([.45, .3, 1.15], 2.6, .16, .25, { spin: .05 }), add: [stk('x2', 'cross', [.75, .78, 1.3], .14, { delay: 1.0, pulse: true })] });
// 3 she lays in the nest box: sits, stands, the egg is there (check)
beats.push({ t: L(2), remove: ['x2', 'ghostR'], cam: cam([BOX0, .45, NZ], 1.5, .12, .12, { zoom: 'in' }) });
beats.push({ t: F(2, .5), cam: cam([BOX0, .3, NZ + .05], .75, .5, .1, { zoom: 'in' }), add: [stk('ok3', 'check', [BOX0 + .09, .42, NZ + .1], .05, { delay: .5 })] });
// 4 sun and moon run whole days over the tray, an egg drops in each day
beats.push({ t: L(3), remove: ['ok3'], cam: cam([TRAY[0], .75, TRAY[2]], 1.5, .05, PI, { spin: .03 }) });
// 5 x-ray hen: the egg travels the oviduct, white, membranes, shell
beats.push({ t: L(4), cam: cam([XH[0] - .08, .2, XH[1]], 1.2, .08, 0, { zoom: 'in' }) });
beats.push({ t: F(4, .55), cam: cam([XH[0] + .06, .18, XH[1]], .85, .05, -.1, { zoom: 'in' }) });
// 6 a year: the trays stack up high on the table
beats.push({ t: L(5), remove: ['tray', 'crate'], cam: cam([tx.stack, TY + .35, TZ], 1.6, .15, .2, { zoom: 'out' }) });
beats.push({ t: F(5, .6), cam: cam([tx.stack, TY + .45, TZ], 2.1, .1, .1, { spin: .04 }) });
// 7 the rooster walks in (thinking face)
beats.push({ t: L(6), cam: cam([.35, .35, 1.3], 2.0, .1, -.25, { spin: .04 }), add: [stk('th7', 'face_thinking', [.35, .9, 1.3], .13, { delay: .5 })] });
// 8 germinal discs: fertilized bullseye (ring) vs plain dot
beats.push({ t: L(7), remove: ['th7'], cam: cam([tx.disc, TY + .012, TZ + .05], .3, .95, 0, { zoom: 'in' }), add: [stk('rg8', 'circle_ring', [tx.disc, TY + .018, TZ - .006], .02, { delay: .9 })] });
// 9 the fertilized egg alone on the table does nothing (sleep)
beats.push({ t: L(8), remove: ['rg8'], cam: cam([tx.lone, TY + .04, TZ + .05], .45, .2, -.1, { spin: .05 }), add: [stk('zz9', 'face_sleep', [tx.lone + .05, TY + .11, TZ + .05], .04, { delay: .5 })] });
// 10 the broody hen sits, warm glow; the egg goes see-through: veins, embryo, chick, hatch
beats.push({ t: L(9), remove: ['zz9'], cam: cam([BN[0], .2, BN[2]], 1.3, .2, .2, { zoom: 'in' }) });
beats.push({ t: F(9, .26), cam: cam([EMB[0], .035, EMB[2]], .3, .12, .05, { zoom: 'in' }) });
beats.push({ t: F(9, .8), cam: cam([EMB[0] + .02, .04, EMB[2]], .36, .15, .1, { zoom: 'out' }), add: [stk('sp10', 'sparkles', [EMB[0] + .06, .1, EMB[2]], .04, { delay: .6 })] });
// 11 into the fridge: blue frost, the veins fade (cross)
beats.push({ t: L(10), remove: ['sp10'], cam: cam([FE[0], FE[1] + .04, FE[2]], .55, .12, -.1, { zoom: 'in' }) });
beats.push({ t: F(10, .45), cam: cam([FE[0], FE[1] + .035, FE[2]], .24, .1, -.05, { zoom: 'in' }), add: [stk('x11', 'cross', [FE[0] - .01, FE[1] + .095, FE[2]], .03, { delay: .8, pulse: true })] });
// 12 the layer shed: hens only, eggs roll along the belt (check)
beats.push({ t: L(11), remove: ['x11'], cam: cam([SH[0] - 1.5, .85, SH[2] + .6], 2.6, .12, .35, { spin: .05 }) });
beats.push({ t: F(11, .5), cam: cam([SH[0] + .8, .75, SH[2] + .6], 1.9, .1, .3, { zoom: 'in' }), add: [stk('ok12', 'check', [SH[0] + .9, 1.75, SH[2] + .7], .14, { delay: .4 })] });
// 13 twist: the egg cracks into the glass bowl, white strings on the yolk (eyes)
beats.push({ t: L(12), remove: ['ok12'], cam: cam([tx.bowl, TY + .05, TZ + .05], .5, .55, .05, { zoom: 'in' }) });
beats.push({ t: F(12, .6), cam: cam([tx.bowl, TY + .02, TZ + .05], .26, .75, .1, { zoom: 'in' }), add: [stk('ey13', 'eyes', [tx.bowl + .06, TY + .06, TZ + .02], .03, { delay: .3 })] });
// 14 cutaway: the chalazae ropes hold the yolk centred while the egg rocks (ring)
beats.push({ t: L(13), remove: ['ey13'], cam: cam([tx.cut, TY + .042, TZ + .05], .25, .12, 0, { zoom: 'in' }), add: [stk('rg14', 'circle_ring', [tx.cut + .018, TY + .03, TZ + .0515], .018, { delay: 1.0 })] });
// 15 the pan: two eggs, same white, same yolk (check)
beats.push({ t: L(14), remove: ['rg14'], cam: cam([tx.pan, TY + .08, TZ - .05], .7, .6, .05, { zoom: 'in' }) });
beats.push({ t: F(14, .55), cam: cam([tx.pan, TY + .08, TZ - .05], .5, .7, .15, { spin: .04 }), add: [stk('ok15', 'check', [tx.pan + .13, TY + .12, TZ + .06], .045, { delay: .4 })] });
// 16 CTA: wide orbit of the farm in morning light, horizon mid
beats.push({ t: L(15), remove: ['ok15'], cam: cam([.5, 1.0, .5], 11, .12, .35, { spin: .18, zoom: 'out' }), add: [stk('tu16', 'thumbs_up', [.5, 3.2, .5], .9, { delay: .8 })] });

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'بيضة من غير ديك',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .01,
  env: { ground: 'farm', island: { w: 40, d: 40, depth: 3.2 }, flatTop: true, soil: 'brown_mud_leaves_01', soilRepeat: 10, soilTint: [1.0, .94, .86], cover: false, pad: [-14, 14, -14, 14],
    horizon: 'nile', haze: .35, sunElev: 40, sunAz: 35, turbidity: 5, birds: 4, motes: 0, clouds: 6, nightK, shadowFollow: true,
    sunElK: [[0, 40], [L(15), 40], [D, 28]], sunAzK: [[0, 35], [L(8), 35], [E(8), 70], [L(9), 35], [D, 35]],
    sfxBed: 'chicken', sfxBeds: [{ cat: 'bird', idx: 0, gain: .02 }],
    sfxCalls: [{ cat: 'chicken', idx: 1, times: [L(1) + .4, 8.1, L(6) + .4], gain: .05 }, { cat: 'chicken', idx: 2, times: [8.6], gain: .05 }, { cat: 'bird', idx: 1, times: [E(9) - .3], gain: .04 }],
    sfxFry: [{ start: L(14) + .2, end: E(14) + .3, gain: .045 }] },
  style: { camEase: .55, captionY: .78, exposure: .95, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', kind: 'info', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...(b.cam || beats.slice(0, i).reverse().find(x => x.cam).cam) } })),
};
plan.beats.forEach(b => { delete b.t; delete b.cam; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.map(b => `${b.start.toFixed(2)}-${b.end.toFixed(2)} (${(b.end - b.start).toFixed(2)})`).join(' | '));
