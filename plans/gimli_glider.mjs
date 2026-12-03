// "Gimli Glider" (Air Canada 143, 1983): a 767 runs out of fuel after a kg/lb mix-up and lands on an old runway.
// Real-scale airliner (assets/models/airliner_767.glb, user-made, 1 unit = 1 m). Six beats = six script lines (aligned timings).
// No on-screen words except the spoken captions.
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const at = i => (i === 0 ? 0 : S[Math.min(i, S.length - 1)].start);

const PLANE = 'models/airliner_767';
const plane = (id, pos, more = {}) => ({ id, type: 'glb', pos, rotY: Math.PI / 2, params: { model: PLANE, height: 15.1, ...(more.params || {}) }, anim: 'fade', dust: false, ...more });
const runway = { id: 'runway', type: 'custom', pos: [0, 0, 0], params: { parts: [
  { shape: 'box', size: [160, .05, 30], pos: [0, .025, 0], color: '#3a3d40' },
  { shape: 'box', size: [150, .06, .6], pos: [0, .03, 0], color: '#f2f2f2' } ] }, anim: 'grow', dust: false };
const grass = { id: 'grass', type: 'custom', pos: [0, 0, 0], params: { parts: [{ shape: 'box', size: [600, .1, 400], pos: [0, -.05, 0], color: '#5f7d32' }] }, anim: 'grow', dust: false };

const beats = [
  // 1. hook: the 767 cruises at 41,000 ft over Canada, both engines flame out (flight, low sun)
  { t: at(0), kind: 'intro', add: [plane('jet1', [0, 220, -60])],
    camera: { preset: 'low', target: [0, 220, 0], dist: 160, elev: .15, az: .6, zoom: 'in' } },
  // 2. the cause: fuel quantity is in kg, the number is read as lb (close on the fuel gauge area)
  { t: at(1), kind: 'problem', remove: ['jet1'], add: [plane('jet2', [0, 220, -60])],
    camera: { preset: 'close', target: [0, 220, -60], dist: 60, elev: .1, az: .35, zoom: 'out' } },
  // 3. pilots work out the distance to the nearest airport: the aircraft glides, time runs out
  { t: at(2), kind: 'problem', remove: ['jet2'], add: [plane('jet3', [0, 120, -60])],
    camera: { preset: 'orbit', target: [0, 120, 0], dist: 160, elev: .2, az: -.4, zoom: 'out' } },
  // 4. the old runway at Gimli, with a few people watching
  { t: at(3), kind: 'solution', remove: ['jet3'], add: [grass, runway,
      plane('jet4', [-90, 30, 0])],
    camera: { preset: 'hero', target: [-30, 8, 0], dist: 120, elev: .08, az: 1.5, zoom: 'in' } },
  // 5. touchdown: nose gear collapses on landing, the aircraft stops on the runway
  { t: at(4), kind: 'solution', remove: ['jet4'], add: [grass, runway,
      plane('jet5', [0, 0, 0])],
    camera: { preset: 'low', target: [0, 6, 0], dist: 45, elev: .05, az: 1.5, zoom: 'out' } },
  // 6. lesson: units must be checked twice before the aircraft flies (wide pull-out)
  { t: at(5), kind: 'info', remove: ['jet5'], add: [grass, runway, plane('jet6', [0, 0, 0])],
    camera: { preset: 'orbit', target: [0, 6, 0], dist: 120, elev: .15, az: 1.2, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'Gimli Glider 1983',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], env: { sky: 'kloofendal_48d_partly_cloudy_puresky' }, style: { camEase: .6, captionY: .78 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1));
console.log(plan.beats.length + ' beats, duration ' + D);
