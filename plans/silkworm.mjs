// "ليه دودة القز بتلف نفسها في خيط حرير" - silkworm, cocoon, moth (procedural pack). No on-screen words.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const at = (i) => (i === 0 ? 0 : S[Math.min(i, S.length - 1)].words[0].start);
const leaf = { id: 'leaf', type: 'custom', pos: [0, 0, 0], params: { parts: [{ shape: 'box', size: [1.4, .03, .9], pos: [0, .9, 0], color: '#3f7a2e' }] }, dust: false };
const worm = (id, pos, extra = {}) => ({ id, type: 'sw_worm', pos, params: { len: .9, ...extra }, anim: 'grow', dust: false });
const cocoon = (id, pos, p = {}) => ({ id, type: 'sw_cocoon', pos, params: p, anim: 'grow', dust: false });
const moth = (id, pos, p = {}) => ({ id, type: 'sw_moth', pos, params: p, anim: 'grow', dust: false });
const beats = [
  // hook: worm on a leaf, silk thread coming out
  { t: 0, kind: 'intro', add: [leaf, worm('w0', [0, .92, 0], { len: 1.0 })], camera: { preset: 'close', target: [0, .9, 0], dist: 3.4, elev: .3, az: .4, zoom: 'in' } },
  // the worm makes a sticky liquid that hardens into silk
  { t: at(1), kind: 'problem', remove: ['w0'], add: [leaf, worm('w1', [0, .92, 0], { len: 1.0 })], camera: { preset: 'close', target: [0, 1, 0], dist: 2.6, elev: .18, az: -.3, zoom: 'in' } },
  // it wraps itself in silk, the cocoon forms
  { t: at(2), kind: 'solution', remove: ['w1', 'leaf'], add: [cocoon('c0', [0, 0, 0], { r: .28 }), worm('w2', [.1, .9, .1], { len: .6 })], camera: { preset: 'hero', target: [0, .6, 0], dist: 4.2, elev: .25, az: .5, zoom: 'in' } },
  // the cocoon shelters it from heat, rain, enemies
  { t: at(3), kind: 'info', remove: ['w2'], add: [cocoon('c1', [0, 0, 0], { r: .3 })], camera: { preset: 'orbit', target: [0, .5, 0], dist: 4.6, elev: .3, az: .2, zoom: 'out' } },
  // inside it turns into a moth step by step
  { t: at(4), kind: 'info', remove: ['c1'], add: [cocoon('c2', [0, 0, 0], { r: .3 }), moth('m0', [.4, .9, 0], { s: .4 })], camera: { preset: 'close', target: [0, .5, 0], dist: 3.2, elev: .2, az: -.5, zoom: 'in' } },
  // mistake: opening the cocoon early, the moth is not ready
  { t: at(5), kind: 'problem', remove: ['c2'], add: [cocoon('c3', [0, 0, 0], { r: .3 }), moth('m1', [.5, .9, 0], { s: .4 })], camera: { preset: 'low', target: [0, .3, 0], dist: 3, elev: .08, az: .3, zoom: 'out' } },
  // right: let it come out alone
  { t: at(6), kind: 'solution', remove: ['c3'], add: [moth('m2', [.4, 1.1, 0], { s: .9 })], camera: { preset: 'hero', target: [0, 1, 0], dist: 4.2, elev: .25, az: .4, zoom: 'in' } },
  // twist: one thread of a single cocoon can run hundreds of meters
  { t: at(7), kind: 'tip', remove: ['m2'], add: [cocoon('c4', [-.6, 0, 0], { r: .28 }), cocoon('c5', [.6, 0, 0], { r: .28 })], camera: { preset: 'orbit', target: [0, .5, 0], dist: 5, elev: .3, az: .35, zoom: 'out' } },
  // the silk thread becomes soft cloth
  { t: at(8), kind: 'info', remove: ['c4', 'c5'], add: [cocoon('c6', [0, 0, 0], { r: .32 })], camera: { preset: 'close', target: [0, .5, 0], dist: 3, elev: .22, az: -.2, zoom: 'in' } },
  // CTA: wide orbit pull-out
  { t: at(9), kind: 'info', remove: ['c6'], camera: { preset: 'orbit', target: [0, 1.5, 0], dist: 15, elev: .38, az: .2, zoom: 'out' } },
];
const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'دودة القز والشرنقة',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], env: { sky: 'kloofendal_48d_partly_cloudy_puresky', soil: 'brown_mud_leaves_01', soilRepeat: 2 }, style: { camEase: .6, captionY: .78 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.length + ' beats');
