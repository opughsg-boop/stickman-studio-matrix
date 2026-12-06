// "عايز تعمل محل فول وطعمية؟" (user's own voice, 2026-12-06, 15 lines, 48.0 s). Build-it-from-scratch chain on env.ground:'city' (corner shop).
// 1 a qidra of foul on a handcart, pushed in on the sidewalk  2 dust + flies land on the food (cross)  3 a shop: glass door, window, glass front (check)
// 4 the pan overheats, smoke, the oil catches fire (warning, cross)  5 water thrown on it: steam burst + grease flare to the hood line (cross)
// 6 a hood above the pan, an extinguisher and a fire blanket beside it; the blanket smothers the fire (check)  7 soggy pale oily falafel (cross)
// 8 cutaway: cold oil creeps into the crumb (green turns oily yellow)  9 a thermostat fryer, the gauge needle rises to the green band, golden-brown falafel (check)
// 10 smoke fills the shop, customers cough and walk out (cross)  11 the duct rises above the roof, smoke leaves up there, the shop clears (check)
// 12 morning queue along the sidewalk (cross)  13 the glass over the fryer slides up: a takeaway window; tables inside (check)
// 14 the running shop, the old cart parked beside it, camera rises  15 CTA: the cook comes out and waves, the queue cheers.
// Step up (#49, base village_hospital 77 + cattle_barn 80): key subject in frame from the first frame of every line (the cart starts inside the shot),
// no foreground vehicles (the cart is 1 m high and stays out of the wide shots' foreground), close-ups frame the object large and centred,
// indoor warm ceiling lights (two point lights) against the daylight front, real falafel colours, animated fire blanket (cloth drapes over the pan).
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

const T = { pot0: W(0, 6), cart0: W(0, 10), dust1: W(1, 1), fly1: W(1, 2), shop2: W(2, 1), door2: W(2, 2), win2: W(2, 3), glass2: W(2, 4),
  pan3: W(3, 1), hot3: W(3, 2), fire3: W(3, 5), throw4: W(4, 1), boom4: W(4, 5), hood5: W(5, 3), ext5: W(5, 5), blk5: W(5, 6),
  fal6: W(6, 1), oily6: W(6, 4), oil7: W(7, 3), dough7: W(7, 8), soak7: W(7, 9), fry8: W(8, 1), th8: W(8, 2), hold8: W(8, 3), temp8: W(8, 6),
  smk9: W(9, 1), out9: W(9, 5), duct10: W(10, 2), up10: W(10, 3), roof10: W(10, 4), q11: W(11, 2), end11: W(11, 5),
  win12: W(12, 1), side12: W(12, 5), tab12: W(12, 7), shop13: W(13, 1), pot13: W(13, 5), cta: L(14) };

// ---------- layout: shop front wall at z 0 (x -3..3), interior to -z, floor top .12; sidewalk z 0..2.85, road z 3..10 ----------
const FT = .12, CT = [1.62, .92, -.65];         // floor top, frying spot on the counter top
const CART = { z: 1.55 };
const shop = obj('shop', 'fs_shop', [0, 0, 0], { light: 5, glassK: [[0, 1], [L(3) - .1, 1], [L(3), 0], [L(9) - .1, 0], [L(9), 1]], takeK: [[0, 0], [T.win12 - .1, 0], [T.win12 + .6, 1]] }, 0, 'grow');
const cart = obj('cart', 'fs_cart', [0, 0, CART.z], { xK: [[0, -2.4], [2.7, -.2], [L(13) - 1, -.2], [L(13) - .99, -4.7]], showK: [[0, 1], [L(3) - .05, 1], [L(3), 0], [L(13) - .9, 0], [L(13) - .85, 1]] });
const POT = [.15, 1.35, CART.z];
const PLATES = [[-.25, .92, CART.z - .2], [-.65, .92, CART.z - .18], [-.55, .99, CART.z + .2], [.15, 1.58, CART.z + .05]];
const flies = obj('flies', 'fs_flies', [0, 0, 0], { t0: T.dust1 - .1, n: 14, targets: PLATES, scale: 2.2, dust: 70, dustX: -.2, dustZ: CART.z + .6, showK: [[0, 1], [L(2) + 1.5, 1], [L(2) + 1.55, 0]] });
const pan = obj('pan', 'fs_pan', CT, { heatK: [[0, 0], [T.pan3, 0], [T.fire3 - .2, 1]], fireK: [[0, 0], [T.fire3 - .05, 0], [T.fire3 + .3, .55], [T.boom4 + .5, .55], [T.boom4 + 1.5, .75]],
  flareT: T.boom4 - .55, waterFrom: [0, .45, -.55], wz: 1, blanketT: T.blk5 - .05, blanketFrom: [1.11, .6, -.35], gasOff: T.blk5 + .2,
  showK: [[0, 1], [L(8) - .05, 1], [L(8), 0]] });
const hood = obj('hood', 'fs_hood', [CT[0], 0, CT[2]], { ceil: 3.4, ductLen: 1.7, ductK: [[0, 0], [T.duct10 - .1, 0], [T.roof10 + .15, 1]], exK: [[0, 0], [T.roof10, 0], [T.roof10 + .5, 1]] }, 0, 'grow');
const safety = obj('safety', 'fs_safety', [2.7, FT, -1.6], { blanket: [.6, 1.4, -.03] }, -PI / 2, 'grow');
const plate = obj('plate', 'fs_plate', [1.0, .92, -.55], { soggy: true, n: 6, showK: [[0, 1], [L(7) - .05, 1], [L(7), 0]] }, 0, 'grow');
const cut = obj('cut', 'fs_cut', [1.0, .92 + .12, -.62], { r: .12, t0: T.oil7 - .2, soakK: [[0, 0], [T.dough7, 0], [L(8) - .2, 1]], showK: [[0, 1], [L(8) - .05, 1], [L(8), 0]] }, 0, 'grow');
const fryer = obj('fryer', 'fs_fryer', CT, { needleK: [[0, 0], [T.th8 + .1, 0], [T.hold8 + .7, 1]], hotK: [[0, 0], [T.th8 + .2, 0], [T.hold8 + .5, 1]], cookK: [[0, 0], [T.hold8 + .3, 0], [L(9) - .2, 1]],
  dipK: [[0, 0], [T.th8 + .5, 0], [T.th8 + .9, 1]] }, 0, 'grow');
const smoke = obj('smoke', 'fs_smoke', [0, 0, -.3], { size: [5.4, 3.2, 3.9], n: 42, max: .34, fillK: [[0, 0], [T.smk9 - .2, 0], [T.smk9 + 1.2, 1], [T.duct10 + .3, 1], [L(11) + .5, 0]] });
const tables = obj('tables', 'fs_tables', [0, FT, 0], { at: [[-2.0, -2.5], [-.6, -2.5]] }, 0, 'grow');

// ---------- people ----------
// vendor = cook (Worker 1.74): pushes the cart in (carry pose, palms on the handle grips), then works behind the counter facing the street
const VX = c => c - 1.8;
const cook = { id: 'cook', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Worker', height: 1.74, link: 'cook', seed: 3,
  track: [K(0, VX(-2.4), CART.z, 0, PI / 2, 'carry'), K(2.7, VX(-.2), CART.z, 0, PI / 2, 'carry', 'walk'), K(3.1, VX(-.2), CART.z, 0, PI / 2, 'stand'), K(T.fly1 + .3, VX(-.2), CART.z, 0, PI / 2, 'stand'),
    K(T.fly1 + .7, VX(-.2), CART.z, 0, PI / 2 + .3, 'recoil'), K(L(2) - .1, VX(-.2), CART.z, 0, PI / 2 + .3, 'recoil'), K(L(2) + .4, VX(-.2), CART.z, 0, .4, 'stand'),
    // inside behind the frying counter from line 4
    K(L(3) - .06, VX(-.2), CART.z, 0, .4, 'stand'), K(L(3) - .03, CT[0], -1.35, FT, 0, 'stand'), K(T.fire3, CT[0], -1.35, FT, 0, 'stand'), K(T.fire3 + .3, CT[0], -1.5, FT, 0, 'recoil'),
    K(T.throw4 - .3, CT[0], -1.5, FT, 0, 'recoil'), K(T.throw4 - .05, CT[0], -1.4, FT, 0, 'holdBoth'), K(T.boom4 - .7, CT[0], -1.35, FT, 0, 'holdBoth'), K(T.boom4 - .5, CT[0], -1.3, FT, 0, 'tossFwd'),
    K(T.boom4 - .3, CT[0], -1.65, FT, 0, 'recoil'), K(T.hood5, CT[0], -1.7, FT, 0, 'recoil'), K(T.ext5 - .3, 2.35, -1.25, FT, PI / 2, 'stand', 'walk'), K(T.blk5 - .15, 2.35, -1.2, FT, PI / 2, 'holdBoth'),
    K(T.blk5 + .45, 2.15, -1.25, FT, -.6, 'holdBoth'), K(L(6) - .3, CT[0], -1.35, FT, 0, 'stand', 'walk'), K(T.th8 + .4, CT[0], -1.35, FT, 0, 'stand'), K(T.th8 + .6, CT[0], -1.35, FT, 0, 'point'),
    K(T.hold8 + .6, CT[0], -1.35, FT, 0, 'point'), K(T.hold8 + 1.0, CT[0], -1.35, FT, 0, 'stand'), K(T.out9, CT[0], -1.35, FT, 0, 'stand'), K(T.out9 + .4, CT[0], -1.35, FT, 0, 'standCough'),
    K(L(10) + .2, CT[0], -1.35, FT, 0, 'standCough'), K(L(10) + .6, CT[0], -1.35, FT, 0, 'lookUp'), K(T.roof10 + .6, CT[0], -1.35, FT, 0, 'cheer'), K(L(11) - .1, CT[0], -1.35, FT, 0, 'stand'),
    // walks out through the door for the CTA
    K(L(13) + 1.0, CT[0], -1.35, FT, 0, 'stand'), K(L(13) + 2.0, -.8, -1.5, FT, null, 'walk', 'walk'), K(L(13) + 2.9, -2.1, -.4, FT, null, 'walk', 'walk'), K(L(13) + 3.4, -2.1, .5, 0, null, 'walk', 'walk'),
    K(T.cta + .1, -1.0, 1.1, 0, null, 'walk', 'walk'), K(T.cta + .4, -1.0, 1.1, 0, .15, 'stand'), K(T.cta + .8, -1.0, 1.1, 0, .15, 'ctaWave'), K(D + 1, -1.0, 1.1, 0, .15, 'ctaWave')] } };
// the water bowl in the cook's hands (held .4-.5 m in front of the chest), gone after the throw
const bowl = { id: 'bowl', type: 'custom', pos: [0, 0, 0], params: { parts: [{ shape: 'cylinder', size: [.26, .1, .18], pos: [CT[0], 1.18, -1.0], color: '#9aa3a8', metal: .8, rough: .3 },
  { shape: 'cylinder', size: [.23, .02, .23], pos: [CT[0], 1.22, -1.0], color: '#cfe6f2', rough: .05 }] }, anim: 'none', delay: T.throw4 - L(4) - .05, dust: false };
// customers inside (line 10): cough, walk out of the door; the same three sit at the tables later (line 13)
const CUST = [['modular_men/Casual2', 1.73, 11], ['modular_women/Formal', 1.63, 12], ['modular_men/Farmer', 1.75, 13]];
const SEATS = [[-2.55, -2.5, PI / 2], [-1.45, -2.5, -PI / 2], [-1.15, -2.5, PI / 2]];
const sitY = h => FT + .48 + .08 - .52 * h;
const cust = CUST.map(([model, h, seed], i) => { const x0 = -1.6 + i * .55, z0 = -1.3 - (i % 2) * .4, go = T.out9 - .2 + i * .25, [sx, sz, syaw] = SEATS[i];
  return { id: 'c' + i, type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model, height: h, link: 'c' + i, seed,
    track: [K(0, x0, z0, FT, PI / 2, 'stand'), K(T.smk9 + .8, x0, z0, FT, PI / 2, 'stand'), K(T.smk9 + 1.2 + i * .2, x0, z0, FT, PI / 2 + .4, 'standCough'), K(go, x0, z0, FT, PI / 2 + .4, 'standCough'),
      K(go + .9, -2.1, -.4, FT, null, 'walk', 'walk'), K(go + 1.5, -2.1, .6, 0, null, 'walk', 'walk'), K(go + 3.2, -5.5 - i * .7, 1.5 + i * .3, 0, null, 'walk', 'walk'),
      K(T.tab12 - .2, sx + (syaw > 0 ? -.25 : .25), sz, FT, syaw, 'stand'), K(T.tab12 + .3, sx, sz, sitY(h), syaw, 'sitChair'), K(D + 1, sx, sz, sitY(h), syaw, 'sitChair')],
    hideK: [[0, 1], [L(9) - .05, 1], [L(9), 0], [go + 3.1, 0], [go + 3.2, 1], [T.tab12 - .25, 1], [T.tab12 - .2, 0]] } }; });
const seat4 = { id: 'c3', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_women/Casual', height: 1.62, link: 'c3', seed: 14,
  track: [K(0, -.05, -2.5, sitY(1.62), -PI / 2, 'sitChair')], hideK: [[0, 1], [T.tab12 - .2, 1], [T.tab12 - .15, 0]] } };
// the morning queue: head at the takeaway pane (facing the shop), the rest along the sidewalk toward +x (to the end of the street)
const QM = [['modular_men/Casual', 1.76], ['modular_women/Casual', 1.62], ['modular_men/Suit', 1.8], ['modular_men/Worker', 1.74], ['modular_women/Formal', 1.65], ['modular_men/Farmer', 1.72],
  ['modular_women/Worker', 1.64], ['modular_men/Casual2', 1.7], ['modular_men/Adventurer', 1.77], ['modular_women/Medieval', 1.6], ['modular_men/Casual', 1.73], ['modular_women/Suit', 1.66]];
const slot = k => k === 0 ? [CT[0], .75, PI] : [CT[0] + .55 + k * .82, 1.3, -PI / 2];
const queue = QM.map(([model, h], k) => { const [x, z, yaw] = slot(k), tk = [K(0, x, z, 0, yaw, 'stand'), K(T.end11 - .2 + k * .03, x, z, 0, yaw, 'stand')];
  if (k % 3 === 1) tk.push(K(T.end11 + .2, x, z, 0, yaw, 'handsHips'), K(L(12) - .3, x, z, 0, yaw, 'handsHips'), K(L(12), x, z, 0, yaw, 'stand'));
  if (k === 0) tk.push(K(T.side12 + .1, x, z, 0, yaw, 'stand'), K(T.side12 + .6, x, z, 0, yaw, 'holdBoth'), K(T.side12 + 1.0, x, z, 0, yaw, 'holdBoth'), K(T.side12 + 2.6, -2.8, 1.9, 0, null, 'walk', 'walk'), K(T.side12 + 4.5, -5.5, 2.0, 0, null, 'walk', 'walk'));
  else { const [nx, nz, nyaw] = slot(k - 1), t1 = T.side12 + 1.1 + k * .08; tk.push(K(t1, x, z, 0, yaw, 'stand'), K(t1 + 1.0, nx, nz, 0, null, 'walk', 'walk'), K(t1 + 1.3, nx, nz, 0, nyaw, 'stand')); }
  const last = tk[tk.length - 1], fin = k === 0 ? 'stand' : 'cheer';
  tk.push([T.cta + .5 + k * .05, last[1], last[2], last[3], last[4] ?? -PI / 2, 'stand'], [T.cta + .9 + k * .05, last[1], last[2], last[3], last[4] ?? -PI / 2, fin], [D + 1, last[1], last[2], last[3], last[4] ?? -PI / 2, fin]);
  tk.sort((a, b) => a[0] - b[0]);
  return { id: 'q' + k, type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model, height: h, link: 'q' + k, seed: 30 + k, track: tk,
    hideK: [[0, 1], [L(11) - .05, 1], [L(11), 0], ...(k === 0 ? [[T.side12 + 4.4, 0], [T.side12 + 4.45, 1]] : [])] } }; });

const beats = [
  // 1 want a foul and falafel shop? a qidra of foul on a handcart pushed along the sidewalk (the cart is in the frame from the first frame)
  { t: 0, add: [cart, cook, ...cust, seat4, ...queue, stk('pd1', 'point_down', [POT[0], 1.95, POT[2]], .14, { delay: T.pot0 - .1 })], camera: { target: [-1.7, 1.0, CART.z], dist: 7.4, elev: .14, az: .12, zoom: 'in' } },
  { t: T.cart0 - 1.0, camera: { target: [-.05, 1.2, CART.z], dist: 2.5, elev: .2, az: .1 } },
  // 2 but the dust and the flies land in the food (cross)
  { t: L(1), remove: ['pd1'], add: [flies, stk('x2', 'cross', [-.3, 1.75, CART.z], .12, { delay: T.fly1 - L(1) + .45, pulse: true })], camera: { target: [-.1, 1.12, CART.z], dist: 1.85, elev: .3, az: .05 } },
  // 3 so you take a shop: door, window and glass (check)
  { t: L(2), remove: ['x2'], add: [shop, stk('pd3a', 'point_down', [-2.1, 2.55, .4], .14, { delay: T.door2 - L(2) }), stk('pd3b', 'point_down', [-.4, 2.85, .4], .14, { delay: T.win2 - L(2) }),
    stk('ok3', 'check', [1.6, 3.0, .4], .17, { delay: T.glass2 - L(2) + .1 })], camera: { target: [-.2, 1.7, .2], dist: 9.6, elev: .1, az: .12, zoom: 'out' } },
  // 4 but the pan gets too hot... and the oil catches fire (warning, cross)
  { t: L(3), remove: ['pd3a', 'pd3b', 'ok3', 'flies'], add: [pan, stk('wn4', 'warning', [CT[0] - .45, 1.75, CT[2] + .1], .1, { delay: T.hot3 - L(3) + .2, pulse: true }),
    stk('x4', 'cross', [CT[0] + .45, 1.75, CT[2] + .1], .1, { delay: T.fire3 - L(3) + .25, pulse: true })], camera: { target: [CT[0], 1.25, CT[2]], dist: 2.3, elev: .1, az: -.15, zoom: 'in' } },
  // 5 throw water on it? steam burst + grease flare up to the hood line (cross)
  { t: L(4), remove: ['wn4', 'x4'], add: [bowl, stk('x5', 'cross', [CT[0] + .7, 2.3, CT[2] + .2], .13, { delay: T.boom4 - L(4) + .2, pulse: true })], camera: { target: [CT[0], 1.55, CT[2] - .1], dist: 3.4, elev: .1, az: -.2 } },
  // 6 a hood above the pan, an extinguisher and a fire blanket beside it: the blanket smothers the fire (check)
  { t: L(5), remove: ['x5', 'bowl'], add: [{ ...hood, delay: T.hood5 - L(5) - .2 }, { ...safety, delay: T.ext5 - L(5) - .3 }, stk('ok6', 'check', [CT[0], 2.75, CT[2] + .3], .13, { delay: T.blk5 - L(5) + .7 })],
    camera: { target: [CT[0] + .45, 1.55, CT[2] - .35], dist: 3.6, elev: .1, az: -.3 } },
  // 7 but the falafel comes out full of oil and soft (cross)
  { t: L(6), remove: ['ok6'], add: [{ ...plate, delay: 0 }, stk('x7', 'cross', [1.0, 1.12, -.5], .045, { delay: T.oily6 - L(6) + .1, pulse: true })], camera: { target: [1.0, .97, -.55], dist: .62, elev: .42, az: -.1, zoom: 'in' } },
  // 8 because cold oil soaks into the dough instead of frying it (cutaway, x6)
  { t: L(7), remove: ['x7', 'plate'], add: [{ ...cut, delay: 0 }, stk('x8', 'cross', [1.0 + .2, 1.24, -.55], .05, { delay: T.soak7 - L(7) + .4, pulse: true })], camera: { target: [1.0, 1.06, -.6], dist: 1.05, elev: .06, az: 0 } },
  // 9 a thermostat fryer holds the oil at the right temperature: needle to the green band, lamp on, golden-brown falafel (check)
  { t: L(8), remove: ['x8', 'cut', 'pan'], add: [fryer, stk('ok9', 'check', [CT[0] + .38, 1.32, CT[2] + .3], .06, { delay: T.temp8 - L(8) + .2 })], camera: { target: [CT[0], 1.1, CT[2] + .2], dist: 1.35, elev: .14, az: 0 } },
  // 10 but smoke and smell fill the shop, the customers leave (cross)
  { t: L(9), remove: ['ok9'], add: [smoke, stk('x10', 'cross', [-1.0, 2.9, .4], .16, { delay: T.out9 - L(9) + .3, pulse: true })], camera: { target: [-.4, 1.5, -.6], dist: 7.6, elev: .1, az: .12 } },
  // 11 the hood duct goes up above the roof; the smoke leaves up there, the shop clears (check)
  { t: L(10), remove: ['x10'], add: [stk('ok11', 'check', [CT[0] + .9, 5.4, CT[2]], .2, { delay: T.roof10 - L(10) + .4 })], camera: { target: [1.3, 3.9, -.8], dist: 10, elev: .4, az: .32 } },
  // 12 but in the morning... the queue reaches the end of the street (cross)
  { t: L(11), remove: ['ok11', 'smoke'], add: [stk('x12', 'cross', [9.0, 2.6, 1.3], .22, { delay: T.end11 - L(11) + .1, pulse: true })], camera: { target: [6.0, 1.2, 1.2], dist: 10.5, elev: .15, az: -1.05, zoom: 'out' } },
  // 13 a takeaway window on the sidewalk, and tables inside for those who sit (check)
  { t: L(12), remove: ['x12'], add: [stk('ok13a', 'check', [CT[0], 2.95, .5], .14, { delay: T.side12 - L(12) + .2 }), { ...tables, delay: T.tab12 - L(12) - .45 }, stk('ok13b', 'check', [-1.3, 2.2, -1.2], .14, { delay: T.tab12 - L(12) + .5 })],
    camera: { target: [.2, 1.3, -.6], dist: 7.4, elev: .12, az: -.4 } },
  // 14 the modern shop... that was a qidra on a cart: camera rises; the old cart is parked beside it
  { t: L(13), remove: ['ok13a', 'ok13b'], add: [stk('pd14', 'point_down', [-4.55, 2.0, CART.z], .16, { delay: T.pot13 - L(13) })], camera: { target: [1.5, 1.6, -.5], dist: 21, elev: .42, az: 0, zoom: 'out' } },
  // 15 CTA: the cook comes out and waves, the queue cheers (thumbs up)
  { t: L(14), remove: ['pd14'], add: [stk('tu15', 'thumbs_up', [-1.0, 2.3, 1.1], .15, { delay: .7 })], camera: { target: [-.2, 1.25, 1.0], dist: 6.2, elev: .1, az: .15, spin: .15 } },
];

const MIN = 1.5; for (let i = beats.length - 1; i > 0; i--) { const end = i + 1 < beats.length ? beats[i + 1].t : D;
  if (end - beats[i].t >= MIN && beats[i].t - beats[i - 1].t >= MIN) continue;
  const a = beats[i - 1], b = beats[i], dt = b.t - a.t, sh = o => ({ ...o, delay: (o.delay || 0) + dt });
  const rm = new Set(b.remove || []); a.add = [...(a.add || []).filter(o => !rm.has(o.id) || o.type !== 'sticker'), ...(b.add || []).map(sh)];
  a.remove = [...(a.remove || []), ...(b.remove || []).filter(id => !(a.add || []).some(o => o.id === id))];
  if (end - b.t > dt) a.camera = b.camera; beats.splice(i, 1); }

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'محل فول وطعمية',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { ground: 'city', road: { z: 6.5 }, island: { w: 40, d: 26, depth: 3.2 }, pad: [-9, 16, -8, 2.6], sunElev: 58, expK: [[0, 1], [L(3) - .2, 1], [L(3), .45], [L(9) - .2, .45], [L(9), 1]], sunAz: 25, turbidity: 2.5, motes: 0, clouds: 10, birds: 2,
    sfxBeds: [{ cat: 'street', idx: 0, gain: .03 }],
    sfxFry: [{ start: T.hot3, end: L(5) + 3, gain: .035 }, { start: T.hold8, end: L(9) + 1.5, gain: .035 }],
    sfxFlare: { times: [T.boom4 - .55], gain: .05 }, sfxPuff: { times: [T.blk5 + .4], gain: .045 } },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, kind: 'info', text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats, min ' + Math.min(...plan.beats.map(b => b.end - b.start)).toFixed(2) + ' s');
