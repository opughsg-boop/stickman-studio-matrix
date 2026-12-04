// "الجبنة القريش من اللبن" - home kitchen, step by step, semi-realistic primitives at real sizes.
// Method from search: heat milk to ~85 C, add acid (lemon) gently, let curds set, drain through cheesecloth,
// reheat the whey to ~85 C with a little acid and the ricotta curds float up. Wordless scene, 2-word captions.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = S.flatMap(s => s.words);
let cur = 0;
const wordAt = key => { for (let i = cur; i < W.length; i++) if (W[i].w.includes(key)) { cur = i + 1; return W[i].start; } return null; };
const T = { hook: 0 };
['لتر', 'عشر', 'بروتين', 'حامض', 'يتكتل', 'يهدى', 'شاش', 'الشرش', 'القريش', 'ريكوتا', 'لايك'].forEach(k => { T[k] = wordAt(k) ?? D * .5; });

// ---- kitchen: wall tiles, oak counter, black stove, real sizes (counter 0.9 m, pot 0.28 m wide)
const TOP = .9;
const kitchen = { id: 'kitchen', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'box', size: [5, 2.8, .08], pos: [0, 1.4, -.9], color: '#e8dcc4' },            // wall, painted/tiled
  { shape: 'box', size: [5, .9, .06], pos: [0, .45, -.87], color: '#e6dfcf' },            // splashback band
  { shape: 'box', size: [2.2, TOP - .06, .6], pos: [0, (TOP - .06) / 2, -.3], color: '#7a5a3a' }, // oak base cabinet
  { shape: 'box', size: [2.3, .04, .66], pos: [0, TOP - .02, -.3], color: '#c9a77a' },        // worktop
  { shape: 'box', size: [.6, .02, .6], pos: [0, TOP + .01, -.3], color: '#1b1b1b' },          // hob glass
  { shape: 'cylinder', size: [.18, .01, .18], pos: [0, TOP + .02, -.3], color: '#2b2b2b' }] }, anim: 'grow', dust: false };
const pot = { id: 'pot', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.28, .18, .28], pos: [0, TOP + .1, -.3], color: '#b9c0c9' },   // stainless pot
  { shape: 'cylinder', size: [.27, .01, .27], pos: [0, TOP + .17, -.3], color: '#f5f1e6' },  // milk surface
  { shape: 'box', size: [.03, .02, .14], pos: [.2, TOP + .17, -.3], color: '#2f2a24' }] }, anim: 'grow', dust: false }; // handle
const thermo = { id: 'thermo', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.012, .22, .012], pos: [.06, TOP + .27, -.3], color: '#d8d8d8' }] }, anim: 'grow', dust: false };
const carton = { id: 'carton', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'box', size: [.09, .2, .07], pos: [-.9, TOP + .1, -.1], color: '#f6f6f2' },
  { shape: 'box', size: [.091, .07, .071], pos: [-.9, TOP + .165, -.1], color: '#3d7bd1' }] }, anim: 'grow', dust: false };
const board = { id: 'board', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'box', size: [.34, .02, .22], pos: [.7, TOP + .03, -.1], color: '#b98a54' }] }, anim: 'grow', dust: false };
// real scanned lemon (Poly Haven, CC0) at real size
const lemon = (id, x, z) => ({ id, type: 'glb', pos: [x, TOP + .04, z], params: { model: 'ph/lemon', height: .07 }, anim: 'grow', dust: false });
const bowl = { id: 'bowl', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.24, .12, .24], pos: [.75, TOP + .06, .15], color: '#f1efe9' }] }, anim: 'grow', dust: false };
const colander = { id: 'colander', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.24, .1, .24], pos: [.75, TOP + .16, .15], color: '#aeb6bf' }] }, anim: 'grow', dust: false };
const cloth = { id: 'cloth', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'box', size: [.36, .004, .36], pos: [.75, TOP + .22, .15], color: '#f7f5ee' }] }, anim: 'fade', dust: false };
const curds = (id, n, c, r, y) => ({ id, type: 'custom', pos: [0, 0, 0], params: { parts: Array.from({ length: n }, (_, i) => {
  const a = i * 2.4, rr = r * ((i % 3) + 1) / 3;
  return { shape: 'sphere', size: [.035 + (i % 2) * .012, .03, .035], pos: [c[0] + Math.cos(a) * rr, y, c[2] + Math.sin(a) * rr], color: '#fffaf0' }; }) }, anim: 'grow', dust: false });
const whey = { id: 'whey', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.02, .3, .02], pos: [.75, TOP + .5, .15], color: '#eee39a' }] }, anim: 'fade', dust: false };
const ball = { id: 'ball', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'sphere', size: [.13, .12, .13], pos: [.75, TOP + .3, .15], color: '#fffdf5' }] }, anim: 'grow', dust: false };
const pot2 = { id: 'pot2', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.22, .14, .22], pos: [-.25, TOP + .08, -.3], color: '#b9c0c9' },
  { shape: 'cylinder', size: [.21, .01, .21], pos: [-.25, TOP + .14, -.3], color: '#eee39a' }] }, anim: 'grow', dust: false };
// burner glow: a small orange ring under the pot (the 'heat' type washed the whole frame red)
const heat = { id: 'heat', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.2, .012, .2], pos: [-.25, TOP + .02, -.3], color: '#ff6a1a' }] }, anim: 'fade', dust: false };
const flakes = { id: 'flakes', type: 'particles', pos: [-.25, TOP + .18, -.3], params: { count: 40, area: [.22, .06, .22], color: '#fffdf5', glow: .15, size: .018 }, anim: 'fade', dust: false };
const sticker = (id, name, pos, size = .3) => ({ id, type: 'sticker', pos, params: { name, size, bob: .02 }, anim: 'grow', dust: false });
const base = [kitchen, pot, thermo, carton, board, bowl, colander];
const cam = (target, dist, elev, az, zoom = 'in') => ({ preset: 'hero', target, dist, elev, az, zoom });

const beats = [
  // hook: the kitchen - stove, milk carton, pot
  { t: T.hook, kind: 'intro', add: [...base], camera: cam([0, 1.1, -.3], 3.6, .25, .35) },
  // one litre: pour the milk into the pot
  { t: T['لتر'], kind: 'info', add: [{ id: 'milk_pour', type: 'custom', pos: [0, 0, 0], params: { parts: [{ shape: 'cylinder', size: [.025, .25, .025], pos: [-.6, TOP + .3, -.2], color: '#f7f5ee' }] }, anim: 'fade', dust: false }, sticker('s_pour', 'point_down', [-.6, TOP + .6, -.2], .25)],
    camera: cam([-.3, 1.1, -.2], 2.4, .3, .45) },
  // about 85 C: thermometer in the milk, alarm clock for timing
  { t: T['عشر'], kind: 'info', remove: ['milk_pour', 's_pour'], add: [sticker('s_clock', 'alarm_clock', [.45, 1.3, -.2], .28)], camera: cam([0, 1.1, -.3], 2.4, .28, .15) },
  // protein: the milk turns soft; casein in the milk
  { t: T['بروتين'], kind: 'info', add: [{ id: 'casein', type: 'particles', pos: [0, TOP + .19, -.3], params: { count: 60, area: [.2, .02, .2], color: '#ffffff', glow: .2, size: .012 }, anim: 'fade', dust: false }],
    remove: ['s_clock'], camera: cam([0, 1.1, -.3], 1.8, .4, .5) },
  // acid: lemon juice, cut lemon on the board
  { t: T['حامض'], kind: 'solution', remove: ['casein'], add: [lemon('lemon_a', .62, -.02), lemon('lemon_b', .78, -.02), sticker('s_lemon', 'point_down', [.7, 1.2, -.1], .25)],
    camera: cam([.5, 1.1, -.1], 2.2, .35, .6) },
  // curds separate: soft white clumps in the pot
  { t: T['يتكتل'], kind: 'solution', remove: ['lemon_a', 'lemon_b', 's_lemon'], add: [curds('curds', 12, [0, TOP + .17, -.3], .09, TOP + .19), sticker('s_ok', 'check', [0, 1.3, -.3], .28)],
    camera: cam([0, 1.1, -.3], 2.0, .35, .35) },
  // rest off the heat
  { t: T['يهدى'], kind: 'tip', remove: ['s_ok'], add: [sticker('s_wait', 'hourglass', [.45, 1.3, -.3], .28)], camera: cam([0, 1.1, -.3], 3.2, .3, -.2, 'out') },
  // colander over the bowl, cloth on top
  { t: T['شاش'], kind: 'info', remove: ['s_wait'], add: [cloth, sticker('s_cloth', 'circle_ring', [.75, TOP + .45, .15], .45)], camera: cam([.6, 1.1, .1], 2.4, .32, .2) },
  // whey drains through, pale yellow stream into the bowl
  { t: T['الشرش'], kind: 'solution', remove: ['s_cloth'], add: [whey, sticker('s_whey', 'point_down', [.75, 1.3, .15], .25)], camera: cam([.6, 1.1, .1], 2.2, .3, .25) },
  // curd gathered in the cloth into a soft ball
  { t: T['القريش'], kind: 'info', remove: ['whey', 's_whey', 'curds', 'pot', 'colander'], add: [ball, sticker('s_curd', 'circle_ring', [.75, TOP + .4, .15], .3)], camera: cam([.75, 1.1, .15], 1.8, .4, .4) },
  // ricotta: reheat the whey, flakes float up
  { t: T['ريكوتا'], kind: 'solution', remove: ['ball', 's_curd', 'bowl', 'cloth'], add: [pot2, heat, flakes, sticker('s_heat', 'fire', [-.25, 1.3, -.3], .28)], camera: cam([-.2, 1.1, -.3], 2.6, .32, .45) },
  // like and follow: thumbs up, wide orbit
  { t: T['لايك'], kind: 'cta', remove: ['heat', 's_heat', 'flakes'], add: [sticker('s_like', 'thumbs_up', [0, 1.7, -.3], .4)], camera: { preset: 'orbit', target: [0, 1.1, -.3], dist: 4.2, elev: .3, az: .3, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'الجبنة القريش من اللبن - مطبخ',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], env: { soil: 'brown_mud_leaves_01', soilRepeat: 2, sunElev: 26, sunAz: 60 }, style: { camEase: .6, captionY: .78, exposure: 1.12 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = W.filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.length + ' beats', JSON.stringify(T));
