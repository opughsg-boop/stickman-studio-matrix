// "الجبنة القريش من اللبن" - kitchen-farm diorama, one visual per key word. Wordless 3D scene, 2-word captions.
// Beats start on the spoken word (looked up in the aligned transcript); no on-screen words except captions.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = S.flatMap(s => s.words);
// first spoken word that contains `key`, searching forward from the previous match
let cur = 0;
const wordAt = key => { for (let i = cur; i < W.length; i++) if (W[i].w.includes(key)) { cur = i + 1; return W[i].start; } return null; };
const T = { hook: 0 };
const keys = ['لتر', 'عشر', 'بروتين', 'حامض', 'يتكتل', 'يهدى', 'شاش', 'الشرش', 'القريش', 'ريكوتا', 'لايك'];
keys.forEach(k => { T[k] = wordAt(k) ?? D * .5; });

// ---- props (real sizes: pot ~0.5 m wide, counter ~0.9 m high)
const TOP = .9; // counter top height
const counter = { id: 'counter', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'box', size: [2.6, TOP, 1.2], pos: [0, TOP / 2, 0], color: '#8b5a2b' },
  { shape: 'box', size: [2.7, .06, 1.3], pos: [0, TOP + .03, 0], color: '#d8c3a0' }] }, anim: 'grow', dust: false };
const pot = { id: 'pot', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.5, .3, .5], pos: [0, TOP + .15, 0], color: '#c9ced6' },
  { shape: 'sphere', size: [.5, .05, .5], pos: [0, TOP + .3, 0], color: '#c9ced6' }] }, anim: 'grow', dust: false };
const milk = { id: 'milk', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.46, .02, .46], pos: [0, TOP + .22, 0], color: '#f5f1e6' }] }, anim: 'grow', dust: false };
const cow = { id: 'cow', type: 'glb', pos: [-2.8, 0, -1.6], params: { model: 'animals_pack/Cow', height: 1.4, clip: 'Idle' }, rotY: .7, anim: 'grow', dust: false };
const farmer = { id: 'farmer', type: 'glb', pos: [1.9, 0, -1.1], params: { model: 'modular_men/Farmer', height: 1.75 }, anim: 'grow', dust: false };
const sticker = (id, name, pos, size = .45, extra = {}) => ({ id, type: 'sticker', pos, params: { name, size, bob: .03, ...extra }, anim: 'grow', dust: false });
const curds = (id, n, c, r, y) => ({ id, type: 'custom', pos: [0, 0, 0], params: { parts: Array.from({ length: n }, (_, i) => {
  const a = i * 2.4; const rr = r * (i % 3) / 2;
  return { shape: 'sphere', size: [.1 + (i % 2) * .03, .1, .1], pos: [c[0] + Math.cos(a) * rr, y, c[2] + Math.sin(a) * rr], color: '#fffaf0' }; }) }, anim: 'grow', dust: false });
const bowl = { id: 'bowl', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.46, .22, .46], pos: [1.0, TOP + .11, .35], color: '#e9e2d2' },
  { shape: 'cylinder', size: [.52, .01, .52], pos: [1.0, TOP + .24, .35], color: '#f8f6f0' }] }, anim: 'grow', dust: false };
const cloth = { id: 'cloth', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.5, .01, .5], pos: [1.0, TOP + .27, .35], color: '#fbfaf5' }] }, anim: 'fade', dust: false };
const whey = { id: 'whey', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.035, .5, .035], pos: [.35, TOP + .6, .3], color: '#eee7a0' }] }, anim: 'fade', dust: false };
const lemon = { id: 'lemon', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'sphere', size: [.16, .13, .16], pos: [-.7, TOP + .3, .4], color: '#ffd23f' }] }, anim: 'grow', dust: false };
const pot2 = { id: 'pot2', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'cylinder', size: [.38, .22, .38], pos: [-1.1, TOP + .11, .4], color: '#c9ced6' },
  { shape: 'cylinder', size: [.34, .02, .34], pos: [-1.1, TOP + .21, .4], color: '#eee7a0' }] }, anim: 'grow', dust: false };
const heat = { id: 'heat', type: 'heat', pos: [-1.1, TOP, .4], params: { w: .6, h: .3, d: .6, color: '#ff7a1a' }, anim: 'fade', dust: false };
const flakes = { id: 'flakes', type: 'particles', pos: [-1.1, TOP + .5, .4], params: { count: 40, area: [.5, .4, .5], color: '#fffdf5', glow: .2, size: .025 }, anim: 'fade', dust: false };
const base = [counter, pot, milk, cow, farmer];
const cam = (target, dist, elev, az, zoom = 'in') => ({ preset: 'hero', target, dist, elev, az, zoom });

const beats = [
  // hook: farm cow, farmer, a pot of milk on the counter
  { t: T.hook, kind: 'intro', add: [...base], camera: cam([-.4, 1.1, 0], 8, .3, .45, 'in') },
  // one litre of milk: pot up close, arrow at the milk
  { t: T['لتر'], kind: 'info', add: [sticker('s_pot', 'point_down', [0, TOP + 1.0, 0], .5)], camera: cam([0, 1.1, 0], 3.2, .32, .25) },
  // ten minutes: the alarm clock appears by the pot
  { t: T['عشر'], kind: 'info', add: [sticker('s_clock', 'alarm_clock', [1.0, 1.7, 0], .5)], remove: ['s_pot'], camera: cam([.4, 1.4, 0], 4.5, .3, -.2) },
  // protein: glowing particles in the milk
  { t: T['بروتين'], kind: 'info', remove: ['s_clock'], add: [{ id: 'casein', type: 'particles', pos: [0, TOP + .3, 0], params: { count: 90, area: [.4, .12, .4], color: '#ffffff', glow: .35, size: .02 }, anim: 'fade', dust: false }, sticker('s_bio', 'eyes', [0, 1.9, 0], .42)],
    camera: cam([0, 1.1, 0], 2.6, .45, .6) },
  // lemon juice: lemon in, sour acid
  { t: T['حامض'], kind: 'solution', add: [lemon, sticker('s_lemon', 'point_down', [-.7, 1.6, .4], .4)], remove: ['casein', 's_bio'], camera: cam([-.3, 1.1, .2], 3.4, .35, .8) },
  // the curds clump together in the pot
  { t: T['يتكتل'], kind: 'solution', remove: ['lemon', 's_lemon', 'milk'], add: [curds('curds', 14, [0, 0, 0], .18, TOP + .3), sticker('s_ok', 'check', [0, 1.9, 0], .45)], camera: cam([0, 1.2, 0], 3.2, .4, .35) },
  // let it rest: calm pot, hourglass
  { t: T['يهدى'], kind: 'tip', remove: ['s_ok'], add: [sticker('s_wait', 'hourglass', [1.0, 1.9, .3], .45)], camera: cam([0, 1.2, 0], 5.5, .3, -.4, 'out') },
  // cheesecloth over the bowl
  { t: T['شاش'], kind: 'info', remove: ['s_wait'], add: [bowl, cloth, sticker('s_cloth', 'circle_ring', [1.0, TOP + .5, .35], .7)], camera: cam([.5, 1.1, .3], 3.6, .32, .2) },
  // whey drains out, pale yellow stream
  { t: T['الشرش'], kind: 'solution', add: [whey, sticker('s_whey', 'point_down', [.35, 1.9, .3], .4)], remove: ['s_cloth'], camera: cam([.6, 1.1, .3], 3.2, .3, .15) },
  // curd stays in the cloth: round ball, ring around it
  { t: T['القريش'], kind: 'info', remove: ['whey', 's_whey', 'curds', 'pot'], add: [curds('curd_ball', 8, [1.0, 0, .35], .1, TOP + .32), sticker('s_curd', 'circle_ring', [1.0, TOP + .6, .35], .6)],
    camera: cam([1.0, 1.1, .35], 2.6, .4, .4) },
  // ricotta from the whey: second pot heats, flakes rise
  { t: T['ريكوتا'], kind: 'solution', add: [pot2, heat, flakes, sticker('s_heat', 'fire', [-1.1, 1.7, .4], .45)], remove: ['curd_ball', 's_curd', 'bowl', 'cloth'], camera: cam([-.5, 1.1, .3], 4.2, .32, .5) },
  // like and follow: thumbs up, wide orbit
  { t: T['لايك'], kind: 'cta', remove: ['heat', 's_heat', 'flakes'], add: [sticker('s_like', 'thumbs_up', [0, 2.2, 0], .75)], camera: { preset: 'orbit', target: [0, 1.2, 0], dist: 9, elev: .3, az: .3, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'الجبنة القريش من اللبن',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], env: { soil: 'brown_mud_leaves_01', soilRepeat: 2 }, style: { camEase: .6, captionY: .78 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = W.filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.length + ' beats', JSON.stringify(T));
