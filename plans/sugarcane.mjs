// "لو اشتريت حتة أرض وزرعتها كلها قصب" - sugar-cane field to sugar factory. Uses the cane pack (field, cut stalk, truck) + Farmer/Worker. No on-screen words.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const at = (i) => (i === 0 ? 0 : S[Math.min(i, S.length - 1)].words[0].start);
const glb = (id, model, pos, height, extra = {}, more = {}) => ({ id, type: 'glb', pos, params: { model, height, ...extra }, anim: 'grow', ...more });
const FW = 7.5, FD = 5.5, FZ = -.9;
const field = (id, extra = {}, more = {}) => ({ id, type: 'cane_field', pos: [0, 0, FZ], params: { w: FW, d: FD, count: 150, h: 2.6, ...extra }, anim: 'rise', dust: false, ...more });
const road = { id: 'road', type: 'custom', pos: [0, 0, 0], params: { parts: [{ shape: 'box', size: [11, .04, 1.6], pos: [0, .02, 3.6], color: '#8a7552' }] }, dust: false };
// simple sugar factory: a long hall and a tall chimney at the back right
const factory = { id: 'factory', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'box', size: [4.2, 2.2, 2.4], pos: [5.2, 1.1, -5.2], color: '#b9b2a4' },
  { shape: 'box', size: [.5, 4.2, .5], pos: [6.9, 2.1, -6.2], color: '#8e877b' }] }, anim: 'grow', dust: false };

const beats = [
  // hook: green cane field, farmer at the edge, a cut stalk and a factory behind it
  { t: 0, kind: 'intro', add: [field('cane'), road, factory, glb('farmer', 'modular_men/Farmer', [-4.4, 0, 2.4], 1.75, {}, { delay: .3 })],
    camera: { preset: 'hero', target: [-.5, 2.6, 0], dist: 14, elev: .32, az: .35, zoom: 'in' } },
  // the cane is pressed: a cut stalk and the juice inside it
  { t: at(1), kind: 'info', remove: ['cane'], add: [field('bare', { leaves: false, dry: false }, { anim: 'fade' }),
    { id: 'stalk', type: 'cane_cut', pos: [.6, 0, 2.6], params: { h: 3, r: .45 }, anim: 'grow' }],
    camera: { preset: 'close', target: [.6, 2.6, 2.6], dist: 5.5, elev: .4, az: .2, zoom: 'out' } },
  // the field needs water and fertiliser all season
  { t: at(2), kind: 'problem', remove: ['stalk', 'bare'], add: [field('grow', { count: 150, h: 2.6 }, { anim: 'fade' }),
    glb('w1', 'modular_men/Worker', [2, 0, 1.8], 1.75)],
    camera: { preset: 'hero', target: [0, 2, 0], dist: 12, elev: .28, az: .55, zoom: 'in' } },
  // harvest must happen in time: workers cut the ripe cane
  { t: at(3), kind: 'solution', remove: ['grow'], add: [field('ripe', { count: 150, h: 2.6 }, { anim: 'fade' }),
    glb('w2', 'modular_men/Worker', [1.5, 0, 1.6], 1.75), glb('w3', 'modular_men/Farmer', [2.6, 0, .4], 1.75, {}, { delay: .25 })],
    camera: { preset: 'hero', target: [0, 1.6, 1.2], dist: 11, elev: .33, az: .15, zoom: 'in' } },
  // mistake: cutting too early, the field stays green and thin
  { t: at(4), kind: 'problem', remove: ['ripe', 'w2', 'w3', 'w1'], add: [field('early', { count: 60, h: 1.6 }, { anim: 'fade' })],
    camera: { preset: 'low', target: [.5, .6, 1.4], dist: 6, elev: .14, az: .25, zoom: 'out' } },
  // right: cut at the right time and haul the same day
  { t: at(5), kind: 'solution', remove: ['early'], add: [field('cut', { count: 70, h: 2.4 }, { anim: 'fade' }),
    { id: 'truck1', type: 'truck', pos: [0, 0, 0], params: { path: [[-8, 3.6], [-1.2, 3.6]], travel: 2.4 }, anim: 'fade', dust: false },
    glb('w4', 'modular_men/Worker', [1.5, 0, 1.6], 1.75)],
    modes: { clock: { speed: 8 } }, camera: { preset: 'hero', target: [0, 1, 2.2], dist: 11, elev: .35, az: .15, zoom: 'in' } },
  // the truck reaches the factory, the juice becomes sugar
  { t: at(6), kind: 'info', remove: ['clock', 'cut'], add: [{ id: 'truck2', type: 'truck', pos: [0, 0, 0], params: { path: [[-1.2, 3.6], [4.2, 3.6]], travel: 3 }, anim: 'fade', dust: false },
    { id: 'steam', type: 'smoke', pos: [6.9, 4.2, -6.2], params: { h: 5, w: .8, scale: .6, color: '#e9e5dc', opacity: .45, drift: 1.5 }, anim: 'fade', dust: false }],
    camera: { preset: 'hero', target: [3, 1.6, -3], dist: 12, elev: .3, az: -.4, zoom: 'out' } },
  // twist: every part is used, nothing is wasted
  { t: at(7), kind: 'tip', remove: ['truck1', 'truck2', 'steam'], add: [field('small', { w: 3.2, d: 2.4, count: 60, h: 2.4 }, { pos: [-2.2, 0, -3.2], params: { w: 3.2, d: 2.4, count: 60, h: 2.4 } })],
    camera: { preset: 'hero', target: [0, 2, -1.5], dist: 13, elev: .3, az: -.35, zoom: 'out' } },
  // the small field: a start for a sweet project
  { t: at(8), kind: 'info', remove: ['small'], add: [field('smallB', { w: 3.2, d: 2.4, count: 60, h: 2.4 }, { pos: [-2.2, 0, -3.2], params: { w: 3.2, d: 2.4, count: 60, h: 2.4 } })],
    camera: { preset: 'orbit', target: [0, 1.5, 0], dist: 14, elev: .36, az: .25, zoom: 'out' } },
  // CTA: wide orbit pull-out
  { t: at(9), kind: 'info', remove: ['smallB'], camera: { preset: 'orbit', target: [0, 1.5, 0], dist: 15, elev: .38, az: .2, zoom: 'out' } },
];
const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'مصنع السكر من حقل القصب',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], env: { sky: 'kloofendal_48d_partly_cloudy_puresky', soil: 'brown_mud_leaves_01', soilRepeat: 2 }, style: { camEase: .6, captionY: .78 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.length + ' beats');
