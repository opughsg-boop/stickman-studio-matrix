// "ليه الماعز بيمشي كل يوم في نفس المسار للمرعى؟!" (voice-over 2026-12-03, 8 lines, 39.9 s, one take). Real-sky Delta farm island in
// bright late-morning sun: a mud-brick farm home in a fenced yard with a hinged gate, a worn 1 m dirt track with hoof prints that winds
// 16 m through green grass to a fenced grazing paddock (entrance gap), a 1 m wooden water trough under a shade tree, rough stony thorn
// ground beside the track, a flock of five goats (0.7 m at the withers) and the farmer (1.75 m) with a 1.4 m stick and a 10 l bucket.
// Every spoken line is shown with things and actions, never words (11 shots, each with a new action):
//  1 hook: low on the track ahead of the flock; the lead goat walks toward the camera on the hoof-printed track, the others file out of
//    the yard gate behind it (ring on the track)
//  2 a brown goat grazing in the grass lifts its head, walks to the track edge, stops, sniffs the prints, steps on and walks on (check)
//  3 wide along the track: the flock files past the stony thorn ground; a kestrel hovers over it; one goat stops, head up, watching it while
//    the two behind wait (eyes) - close: it walks on along the track (point-down on the track)
//  4 at the paddock entrance the farmer, bucket in his left hand, stick in his right, turns and walks ahead; the goats follow him single
//    file through the gap - close on the gap as they file through (check)
//  5 wide in the paddock: two goats drink at the trough (water ripples), the farmer squats and sets the bucket down by it (water drop) -
//    close: a goat grazes the fresh grass beside the track (sparkles)
//  6 close: the farmer leans on his stick by the back fence watching (eyes) while a goat grazes in front of him (point-down on the grass)
//  7 the flock walks home calmly on the same track toward the yard gate; the farmer comes out of the house door to meet them (check)
//  8 CTA: the farmer by the gate with a goat beside him, the others file into the yard; thumbs-up; slow pull-out arcing round
// Step up vs the last render (birdhouse_field, score 80):
//  motion   - (1) new goat build on the two-joint-leg walker; goats walk the curved track through dense waypoints that now chain at a
//             steady pace (walker opt flow: ramps only where a walk starts or stops, no stop-start at every key); (2) stride synced to
//             the walker scale (no foot slide at height .84: the stance hooves stay planted); (3) natural goat acts per beat: graze,
//             sniff the prints, head-up watch, drink at the trough, waiting behind the lookout, a turn on the spot before drinking
//  graphics - (1) goat body: short glossy hair with a strand bump and a darker dorsal stripe, lean deep barrel, angular rump, upright
//             tail, tapered ridged horns, beard, long ears, amber eyes with the horizontal goat pupil, thin legs with split hooves;
//             (2) worn dirt track with hoof prints and ragged grassy edges from the yard gate into the paddock plus a trampled yard
//             patch; (3) green meadow grass beds, weathered pen fences and gate, wooden trough with ripples, shade tree
//  realism  - (1) real sizes: goat 0.7 m at the withers, track 1 m, trough 1.0 x 0.4 x 0.45 m, fence 1.3 m, gate 1.2 m, farmer 1.75 m,
//             stick 1.4 m, 10 l pail; (2) real practice: one fixed track from the yard to the paddock, the herder walks ahead, water and
//             grazing at the end of the track, home through the same gate; (3) real behaviour: goats walk single file and keep to the
//             trodden line, the flock stops behind a lookout that has seen a raptor, goats sniff the trail before stepping on it
//  sound    - this plan only: a field wind bed (.03) and a light bird bed (.025); no goat or bell call exists in the sound library
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => (i === 0 && k === 0 ? 0 : S[Math.min(i, S.length - 1)].words[Math.min(k, S[Math.min(i, S.length - 1)].words.length - 1)].start);
const PI = Math.PI, R = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(57);
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const obj = (id, type, pos, params, rotY = 0) => ({ id, type, pos, rotY, params, anim: 'none', dust: false });

// ---------- key times (word starts); T.lN = start of spoken line N+1 ----------
const T = { l1: W(1), l2: W(2), l3: W(3), l4: W(4), l5: W(5), l6: W(6), l7: W(7),
  road2: W(1, 5), keep2: W(1, 9), danger3: W(2, 7), knows3: W(2, 11), safe3: W(2, 13), farmer4: W(3, 1), lost4: W(3, 9),
  grass5: W(4, 4), water5: W(4, 5), without5: W(4, 6), watch6: W(5, 2), eats6: W(5, 9), comfy7: W(6, 4), safe7: W(6, 7), like8: W(7, 5) };

// ---------- the track: yard -> gate -> through the field -> paddock entrance (x 4.5) -> trough. Uniform Catmull-Rom, sampled ----------
const PTS = [[-7.6, 1.0], [-6.5, 3.0], [-4.0, 2.8], [-1.5, 2.0], [1.0, 1.0], [3.4, .1], [5.4, -.3], [7.4, -.4]];
const CRP = [];
for (let i = 0; i < PTS.length - 1; i++) { const p0 = PTS[Math.max(0, i - 1)], p1 = PTS[i], p2 = PTS[i + 1], p3 = PTS[Math.min(PTS.length - 1, i + 2)];
  for (let k = 0; k < 20; k++) { const u = k / 20, u2 = u * u, u3 = u2 * u, f = (a, b, c, d) => .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
    CRP.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); } }
CRP.push(PTS[PTS.length - 1]);
const CUM = [0]; for (let i = 1; i < CRP.length; i++) CUM.push(CUM[i - 1] + Math.hypot(CRP[i][0] - CRP[i - 1][0], CRP[i][1] - CRP[i - 1][1]));
const SLEN = CUM[CUM.length - 1], S_GATE = CUM[20];
const at = s => { s = Math.max(0, Math.min(SLEN, s)); let i = 1; while (i < CUM.length - 1 && CUM[i] < s) i++; const u = (s - CUM[i - 1]) / Math.max(1e-6, CUM[i] - CUM[i - 1]);
  return [CRP[i - 1][0] + (CRP[i][0] - CRP[i - 1][0]) * u, CRP[i - 1][1] + (CRP[i][1] - CRP[i - 1][1]) * u]; };
const dirAt = s => { const a = at(s - .08), b = at(s + .08), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
const yawAt = s => { const d = dirAt(s); return Math.atan2(d[0], d[1]); };
const side = (s, off) => { const p = at(s), d = dirAt(s); return [p[0] - d[1] * off, p[1] + d[0] * off]; };   // off > 0: the south (+z, camera) side
const r2 = v => Math.round(v * 1000) / 1000;

// ---------- goat track builder (sheep walker keys [t, x, z, act, yaw, opt]; flow: true) ----------
const RAMP = .25;
class Goat {
  constructor(t, x, z, act = 'idle', yaw = null, s = null) { this.k = [[t, x, z, act, yaw]]; this.t = t; this.x = x; this.z = z; this.s = s; }
  last() { return this.k[this.k.length - 1]; }
  // keep doing `act` (from the last key) until time `until`; an optional yaw turns on the spot over that time
  do(act, until, yaw = null, opt) { const L = this.last(); L[3] = act; if (opt) L[5] = opt; if (until > this.t + .01) { this.k.push([r2(until), r2(this.x), r2(this.z), act, yaw, opt]); this.t = until; } return this; }
  // walk along the track to s1 at v m/s, waypoints every ~.8 m (steady pace between them, ramps at the two ends only)
  walkS(s1, v, t0 = this.t) { if (t0 > this.t + .01) this.do(this.last()[3], t0); const s0 = this.s, n = Math.max(1, Math.round(Math.abs(s1 - s0) / .8));
    let t = this.t; const pts = []; for (let j = 1; j <= n; j++) pts.push(at(s0 + (s1 - s0) * j / n));
    let px = this.x, pz = this.z; pts.forEach((p, j) => { const L = Math.hypot(p[0] - px, p[1] - pz), k = n === 1 ? 1 / (1 - RAMP) : (j === 0 || j === n - 1) ? 1 / (1 - RAMP / 2) : 1;
      t += L / v * k; this.k.push([r2(t), r2(p[0]), r2(p[1]), 'idle']); px = p[0]; pz = p[1]; });
    this.t = t; this.x = px; this.z = pz; this.s = s1; return this; }
  // straight walk to (x, z)
  to(x, z, v, t0 = this.t, s = null) { if (t0 > this.t + .01) this.do(this.last()[3], t0); const L = Math.hypot(x - this.x, z - this.z); this.t += L / v / (1 - RAMP);
    this.k.push([r2(this.t), r2(x), r2(z), 'idle']); this.x = x; this.z = z; this.s = s; return this; }
  // off-camera move (the flock is behind the camera while it happens)
  jump(t, x, z, act, yaw, s = null) { this.do(this.last()[3], t); this.k.push([r2(t + .06), r2(x), r2(z), act, yaw]); this.t = t + .06; this.x = x; this.z = z; this.s = s; return this; }
}
const goat = (id, seed, g, coat) => ({ id, type: 'sheep', pos: [0, 0, 0], anim: 'none', params: { goat: true, height: .84, seed, coat, link: id, flow: true, track: [...g.k, [Math.max(D + 1, g.t + 1), r2(g.x), r2(g.z), g.last()[3], g.last()[4]]] } });

// ---------- the flock (five goats, 1.7 m apart in single file). Order out: A, C, D, E; B joins ahead in line 2 ----------
const SP = 1.7, V = .62;
const SJ = S_GATE + 8.55;                                                        // where B joins the track (line 2)
const BJ0 = side(SJ, 1.6), BJ1 = side(SJ, .72), BJ = at(SJ);
const sA0 = S_GATE + 2.55;
const gA = new Goat(0, ...at(sA0), 'idle', yawAt(sA0), sA0);
const gC = new Goat(0, ...at(sA0 - SP), 'idle', yawAt(sA0 - SP), sA0 - SP);
const gD = new Goat(0, ...at(sA0 - 2 * SP), 'idle', yawAt(sA0 - 2 * SP), sA0 - 2 * SP);
const gE = new Goat(0, ...at(.15), 'idle', yawAt(.15), .15);
const gB = new Goat(0, ...BJ0, 'graze', yawAt(SJ) - 2.2);
// line 1: the flock files out along the track
gA.walkS(sA0 + 2.9, V, 0).do('graze', T.road2 + .9);
gC.walkS(sA0 + 2.9 - SP, V, .15).do('graze', T.road2 + 1.1);
gD.walkS(sA0 + 2.9 - 2 * SP, V, .3).do('graze', T.road2 + 1.3);
gE.walkS(sA0 + 2.9 - 3 * SP, V, .5).do('graze', T.road2 + 1.5);
// line 2: B lifts its head, walks to the track edge, stops, sniffs the prints, steps on and walks on ahead of the flock
gB.do('graze', T.l1 + .5).do('idle', T.l1 + 1.0).to(...BJ1, .55).do('sniff', T.road2 + .2).do('sniff', T.keep2 - .55)
  .to(...BJ, .5, T.keep2 - .55, SJ).walkS(SJ + 1.2, V);
// line 3: the flock walks; C sees the kestrel and stops head-up (watch), D and E stop behind it and wait, then all walk on
const sCw = S_GATE + 5.6, LOOK = [-3.0, -.3];
const lead = SJ + 2.4;
gB.walkS(SJ + 1.9, V).do('graze', T.l3 - 1.6).walkS(lead, .55);
gA.walkS(S_GATE + 8.4, V).do('graze', T.safe3 - .2).walkS(lead - SP, .6);
gC.walkS(sCw, V).do('watch', T.knows3 + .1, null, { look: LOOK }).walkS(lead - 2 * SP, .7);
gD.walkS(sCw - SP, V).do('graze', T.knows3 + .45).walkS(lead - 3 * SP, .7);
gE.walkS(sCw - 2 * SP, V).do('graze', T.knows3 + .75).walkS(lead - 4 * SP, .7);
// line 4: the farmer turns and walks ahead from the paddock entrance; the goats follow him single file through the gap
const sF0 = SJ + 4.0, F0 = at(sF0), PEND = at(SLEN), FB = [8.3, -1.35], FF = [7.4, -3.95];
const tF1 = T.l3 + .3, tF2 = tF1 + .3 + Math.hypot(PEND[0] - F0[0], PEND[1] - F0[1]) / .7;
gB.walkS(lead + 2.75, .8, tF1 + .25);
gA.walkS(lead + 2.75 - SP, .8, tF1 + .45);
gC.walkS(lead + 2.75 - 2 * SP, .8, tF1 + .65);
gD.walkS(lead + 2.75 - 3 * SP, .8, tF1 + .85);
gE.walkS(lead + 2.75 - 4 * SP, .8, tF1 + 1.05);
// line 5: B and A turn on the spot and drink at the trough; C grazes the fresh bed inside the gap; D and E graze beside the track;
// F (already in the paddock) moves to the grass by the back fence
const TR = [8.4, -.2], DRB = [7.65, .08], DRA = [7.65, -.52], GC5 = [5.45, .55], GD6 = [7.15, -2.85], GD5 = [3.45, -.85], GE5 = side(S_GATE + 7.7, .95);
const tJ = T.l5 + 2.6;
gB.to(...DRB, .7).do('idle', gB.t + .5, PI / 2).do('dip', tJ, PI / 2);
gA.walkS(SLEN - 1.0, .75).to(...DRA, .7).do('idle', gA.t + .5, PI / 2).do('dip', T.l6 - 1.0, PI / 2).do('graze', D + .5, PI / 2 + .3);
gC.walkS(S_GATE + 11.75, .8).to(...GC5, .6).do('graze', tJ);
gD.walkS(S_GATE + 10.3, .75).to(...GD5, .6).do('graze', tJ);
gE.to(...GE5, .6).do('graze', tJ);
const gF = new Goat(0, 8.55, -3.35, 'graze', -1.2);
gF.do('graze', T.l3 + .4).to(GD6[0] + .5, GD6[1] - .2, .5).to(...GD6, .45).do('idle', gF.t + .7, -PI / 2).do('graze', D + .5, -PI / 2);
// line 6 (while the camera looks at the back fence, the flock is behind it): B, C, D, E move onto the track by the field, facing home
const sR = [S_GATE + 3.6, S_GATE + 5.1, S_GATE + 6.6, S_GATE + 8.1], yH = s => yawAt(s) + PI;
gB.jump(tJ, ...at(sR[0]), 'graze', yH(sR[0]), sR[0]);
gC.jump(tJ, ...at(sR[1]), 'graze', yH(sR[1]), sR[1]);
gD.jump(tJ, ...at(sR[2]), 'graze', yH(sR[2]), sR[2]);
gE.jump(tJ, ...at(sR[3]), 'graze', yH(sR[3]), sR[3]);
// line 7: home along the same track, calm walk; B steps off beside the farmer at the gate, the others file into the yard (line 8)
const GB8 = [-5.0, 3.75], FC = [-5.7, 3.95];
gB.walkS(S_GATE + 1.3, .8, T.l6 + .15).to(...GB8, .7).do('idle', gB.t + .7, .95).do('watch', D + .5, .95, { look: [-2.6, 6.2] });
gC.walkS(.9, .85, T.l6 + .6);
gD.walkS(2.4, .85, T.l6 + .9);
gE.walkS(3.9, .85, T.l6 + 1.2);

// ---------- the farmer (stick in the R hand, bucket in the L hand until it is set down in line 5) ----------
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const yB0 = yawAt(sF0) + PI, yF = yawAt(sF0);
const tSq = Math.max(tF2 + 1.3 + .3, T.l4 + .5), tUp = tSq + 1.35, FV = [8.25, -3.3], tV = tUp + .25 + Math.hypot(FV[0] - FB[0], FV[1] - FB[1]) / 1.05, tFF = tV + Math.hypot(FF[0] - FV[0], FF[1] - FV[1]) / 1.0;   // round the grazing goat's rear
const fk = [[0, F0[0], 0, F0[1], yB0, 'stand'], [T.l3 + .1, F0[0], 0, F0[1], yB0, 'stand'], [tF1, F0[0], 0, F0[1], yF, 'stand'],
  [tF2, PEND[0], 0, PEND[1], null, 'stand', 'walk'], [tF2 + 1.3, FB[0], 0, FB[1], null, 'stand', 'walk'], [tSq - .3, FB[0], 0, FB[1], 0, 'stand'],
  [tSq, FB[0], -.55, FB[1], 0, 'squatHold'], [tUp - .45, FB[0], -.55, FB[1], 0, 'squatHold'], [tUp, FB[0], 0, FB[1], 0, 'stand'],
  [tV, FV[0], 0, FV[1], null, 'stand', 'walk'], [tFF, FF[0], 0, FF[1], null, 'stand', 'walk'], [tFF + .35, FF[0], 0, FF[1], 0, 'stand'], [tFF + .8, FF[0], 0, FF[1], 0, 'leanStick'], [D + 1, FF[0], 0, FF[1], 0, 'leanStick']];
const farmer = { id: 'farmer', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer', seed: 6, track: fk } };
const tDown = tSq + .55;
const bucket = obj('pail', 'water_bucket', [0, 0, 0], { by: 'farmer', hand: 'L', carry: [0, tDown], down: [tDown, FB[0] + .15, FB[1] + .35] });
// staff tip: beside the R foot while standing / walking, ahead of him when leaning on it (staff runs through the palm: contact by construction)
const tipOf = (F, y, pose) => { const [f, rt] = pose === 'leanStick' ? [.42, .12] : pose === 'squatHold' ? [.55, .25] : [.28, .26];
  return [r2(F[0] + Math.sin(y) * f - Math.cos(y) * rt), 0, r2(F[1] + Math.cos(y) * f + Math.sin(y) * rt)]; };
const tipK = (keys) => { let y = keys[0][4]; return keys.map((k, i) => { if (k[4] != null) y = k[4]; else if (i) y = Math.atan2(k[1] - keys[i - 1][1], k[3] - keys[i - 1][3]); return [k[0], ...tipOf([k[1], k[3]], y, k[5])]; }); };
const staff = { id: 'staff', type: 'staff', pos: [0, 0, 0], anim: 'none', params: { carryBy: 'farmer', hand: 'R', len: 1.4, tipK: tipK(fk) } };
// line 7: the same farmer at home - a second rig hidden inside the house until he walks out of the door to meet the flock
const DOOR = [-8.28, 2.8], GATE = [-6.5, 3.0], tOut = T.l6 + .7;
const fk2 = [[0, DOOR[0] - .6, 0, DOOR[1], PI / 2, 'stand'], [tOut, DOOR[0] - .6, 0, DOOR[1], PI / 2, 'stand'], [tOut + 1.9, ...[GATE[0], 0, GATE[1]], null, 'stand', 'walk'],
  [tOut + 3.05, FC[0], 0, FC[1], null, 'stand', 'walk'], [tOut + 3.5, FC[0], 0, FC[1], .75, 'stand'], [tOut + 4.0, FC[0], 0, FC[1], .75, 'leanStick'], [D + 1, FC[0], 0, FC[1], .75, 'leanStick']];
const HIDE2 = [[0, 1], [tOut - .05, 1], [tOut, 0]];
const farmer2 = { id: 'farmer2', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Farmer', height: 1.75, link: 'farmer2', seed: 6, track: fk2, hideK: HIDE2 } };
const staff2 = { id: 'staff2', type: 'staff', pos: [0, 0, 0], anim: 'none', params: { carryBy: 'farmer2', hand: 'R', len: 1.4, hideK: HIDE2, tipK: tipK(fk2) } };

// ---------- farm world ----------
const trackPts = CRP.filter((_, i) => i % 5 === 0 || i === CRP.length - 1).map(p => [r2(p[0]), r2(p[1])]);
const track = obj('track', 'dirt_track', [0, 0, 0], { pts: trackPts, w: 1.0, ruts: false, seed: 157, color: '#a2835e' });
const yardPatch = obj('yardp', 'dirt_track', [0, 0, 0], { pts: [[-8.0, .2], [-7.4, 2.2], [-6.6, 3.2]], w: 2.0, ruts: false, seed: 163, color: '#a48660' });
const house = obj('house', 'mudhouse', [-9.8, 0, 2.2], { w: 3.0, d: 3.0, h: 2.8, seed: 5, color: '#b89870' }, PI / 2);
const yardFence = obj('yfence', 'pen_fence', [0, 0, 0], { segs: [[-6.5, -.8, -6.5, 2.4], [-6.5, 3.6, -6.5, 5.2], [-6.5, 5.2, -12, 5.2], [-12, 5.2, -12, -.8], [-12, -.8, -6.5, -.8]] });
const gate = obj('gate', 'pen_gate', [-6.5, 0, 3.6], { w: 1.2, openK: [[0, 1]], swing: 1.5 }, PI / 2);   // open into the yard, clear of the track
const padFence = obj('pfence', 'pen_fence', [0, 0, 0], { segs: [[4.5, -4.6, 4.5, -.75], [4.5, .75, 4.5, 3.6], [4.5, -4.6, 11, -4.6], [11, -4.6, 11, 3.6], [4.5, 3.6, 11, 3.6]] });
const trough = obj('trough', 'trough', [TR[0], 0, TR[1]], { len: 1.0, w: .4, h: .45, wood: true, seed: 17, drinks: [[T.l4 + 2.0, tJ]], drinkAt: [-.28, -.2] }, PI / 2);
const world = [];
world.push(glb('shade', 'nature_pack/CommonTree_2', 9.7, -2.0, 5.6, { rotY: .6, params: { sway: .006, ph: 1 } }));
world.push(glb('tree2', 'nature_pack/CommonTree_3', -2.8, -6.8, 5.2, { rotY: 2.1, params: { sway: .006, ph: 2 } }));
[[-11.0, -3.8, 8.5, 1], [-8.6, -6.2, 9.5, 2], [5.6, -8.4, 9, 3], [10.4, -7.6, 8, 1], [-13.0, 6.5, 8.5, 2]].forEach(([x, z, h, k], i) =>
  world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-4.8, -1.6, .8, 'ph/shrub_02'], [2.6, -3.4, .8, 'ph/shrub_01'], [-5.5, 6.2, .7, 'ph/shrub_03'], [12.0, 1.0, .7, 'ph/shrub_01'], [1.5, 5.5, .6, 'ph/shrub_02']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));
// rough, stony thorn ground beside the track (the unsafe ground)
const rough = [obj('th1', 'thorn_bush', [-1.0, 0, .25], { kind: 'camel', h: .5, r: .32, seed: 703 }), obj('th2', 'thorn_bush', [-2.7, 0, .75], { kind: 'acacia', h: .72, r: .4, seed: 711 }),
  obj('th3', 'thorn_bush', [.75, 0, -.55], { kind: 'camel', h: .45, r: .3, seed: 719 }),
  glb('rk1', 'ph/rock_07', -1.9, .15, .3, { rotY: .4 }), glb('rk2', 'ph/rock_07', -.2, -.55, .25, { rotY: 2.2 }), glb('rk3', 'ph/rock_07', -3.5, .55, .35, { rotY: 1.2 }), glb('rk4', 'ph/boulder_01', -.7, -1.5, .6, { rotY: .9 })];
// green meadow: grass beds along the track and in the paddock (fresh grazing)
const beds = [[5.45, .55, .45], [5.9, 1.3, .5], [7.15, -2.85, .55], [5.15, 1.85, .5], [6.6, 1.9, .55], [8.6, 1.7, .6], [9.6, .6, .5], [6.0, -1.9, .55], [8.6, -3.4, .5], [5.4, -3.6, .5], [9.8, -.9, .45],
  [-3.0, 3.9, .55], [-.6, 3.2, .6], [1.6, 2.4, .55], [2.23, 2.3, .5], [-4.6, 4.0, .5], [3.0, 1.6, .45], [-2.2, 1.0, .4], [0.2, .4, .35]];
const grass = beds.map(([x, z, r], i) => obj('gb' + i, 'grass_bed', [x, 0, z], { r, r1: r * .75, h: .2, count: Math.round(1000 * r), seed: 40 + i }));
for (let i = 0, n = 0; i < 500 && n < 30; i++) { const x = -11 + R() * 22, z = -6 + R() * 12;
  const nearT = CRP.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.1); if (nearT) continue; if (x < -6.3 && z > -1 && z < 5.4) continue; if (Math.hypot(x - TR[0], z - TR[1]) < 1.2) continue;
  world.push(glb('gr' + n, ['nature_pack/Grass', 'nature_pack/Grass_2', 'nature_pack/Grass_Short'][n % 3], x, z, .25 + R() * .2, { rotY: R() * 6, params: { sway: .03, ph: n } })); n++; }
// the kestrel hovering over the rough ground (line 3 only)
const kes = { kind: 'kestrel', scale: 2.3, male: true, hideAfter: T.l4 + 1.5, keys: [[T.l2 - .3, -9, 5.5, -6], [T.l2 + 1.4, -4.2, 3.0, -1.2], [T.l2 + 1.9, -3.0, 2.5, -.3, 'hover', 1.2],
  [T.l3 - .9, -3.0, 2.5, -.3, 'hover', 1.2], [T.l3, -5.5, 3.6, -3.5], [T.l4 + 1.4, -10, 6, -8]] };
const birds = obj('birds', 'sparrows', [0, 0, 0], { birds: [kes] });

// ---------- goats ----------
const goats = [goat('gA', 4, gA, '#3b302a'), goat('gB', 1, gB, '#6e4a30'), goat('gC', 2, gC, '#94704d'), goat('gD', 3, gD, '#8d8170'), goat('gE', 0, gE, '#2c2522'), goat('gF', 6, gF, '#5a4434')];

// ---------- beats ----------
const P = s => at(s), hd = (g, s, y = .95) => [r2(at(s)[0]), y, r2(at(s)[1])];
const pCw = at(sCw), pTk = at(sCw + 1.0);
const beats = [
  // 1 hook: low on the track ahead of the flock; the lead goat walks toward the camera on the hoof prints (ring on the track)
  { t: 0, kind: 'info', add: [track, yardPatch, house, yardFence, gate, padFence, trough, ...grass, ...rough, ...world, farmer, farmer2, ...goats, birds, bucket, staff, staff2,
      stk('ring1', 'circle_ring', [r2(at(sA0 + 3.3)[0]), .06, r2(at(sA0 + 3.3)[1])], .55, { delay: .3 })],
    camera: { target: [r2(at(sA0 + 2.0)[0]), .45, r2(at(sA0 + 2.0)[1])], dist: 3.2, elev: .12, az: 1.45, zoom: 'in' } },
  // 2 a goat walks from the grass to the track edge, sniffs the prints, steps on and walks on (check)
  { t: T.l1, kind: 'info', remove: ['ring1'], add: [stk('ok2', 'check', [r2(BJ[0] + .2), .95, r2(BJ[1] + .1)], .16, { delay: T.keep2 - T.l1 - .2 })],
    camera: { target: [r2(BJ1[0] + .1), .38, r2(BJ1[1] - .05)], dist: 2.3, elev: .2, az: .55, zoom: 'out' } },
  // 3 wide along the track: the flock files past the stony thorn ground, the kestrel hovers; one goat stops head-up (eyes)
  { t: T.l2, kind: 'info', remove: ['ok2'], add: [stk('eye3', 'eyes', [r2(pCw[0]), 1.15, r2(pCw[1])], .2, { delay: T.danger3 - T.l2 })],
    camera: { target: [-.2, .9, 1.0], dist: 4.2, elev: .14, az: 1.35, zoom: 'out' } },
  //   ... close: it walks on along the trodden track (point-down on the track)
  { t: T.knows3 - .5, kind: 'info', remove: ['eye3'], add: [stk('pt3', 'point_down', [r2(pTk[0]), .32, r2(pTk[1])], .14, { delay: T.safe3 - T.knows3 + .5 })],
    camera: { target: [r2(pCw[0] + .45), .45, r2(pCw[1] - .1)], dist: 3.3, elev: .16, az: .75, zoom: 'in' } },
  // 4 the farmer at the paddock entrance turns and walks ahead with stick and bucket; the goats follow single file
  { t: T.l3, kind: 'info', remove: ['pt3'], camera: { target: [4.6, .9, -.1], dist: 4.8, elev: .14, az: .95, zoom: 'out' } },
  //   ... close on the gap as they file through (check)
  { t: T.lost4 - .4, kind: 'info', add: [stk('ok4', 'check', [4.5, 1.1, -.1], .16, { delay: .4 })],
    camera: { target: [4.5, .45, -.12], dist: 3.1, elev: .13, az: .6, zoom: 'in' } },
  // 5 wide in the paddock: two goats drink at the trough, the farmer squats and sets the bucket down (water drop)
  { t: T.l4, kind: 'info', remove: ['ok4'], add: [stk('wd5', 'water_drop', [TR[0] - .05, .85, TR[1]], .14, { delay: T.water5 - T.l4 })],
    camera: { target: [7.6, .55, -.5], dist: 4.4, elev: .2, az: .55, zoom: 'out' } },
  //   ... close: a goat grazes the fresh grass beside the track (sparkles)
  { t: T.without5 + .3, kind: 'info', remove: ['wd5'], add: [stk('spk5', 'sparkles', [GC5[0] + .25, .45, GC5[1] + .1], .14, { delay: .3 })],
    camera: { target: [GC5[0] + .1, .38, GC5[1] - .05], dist: 3.0, elev: .25, az: .4, zoom: 'in' } },
  // 6 close: the farmer leans on his stick by the back fence watching (eyes); a goat grazes in front (point-down on the grass)
  { t: T.l5, kind: 'info', remove: ['spk5'], add: [stk('eye6', 'eyes', [FF[0] + .3, 1.95, FF[1] + .1], .14, { delay: T.watch6 - T.l5 }),
      stk('pt6', 'point_down', [GD6[0] - .78, .4, GD6[1] + .05], .12, { delay: T.eats6 - T.l5 })],
    camera: { target: [7.3, .85, -3.4], dist: 3.0, elev: .22, az: -.25, zoom: 'out' } },
  // 7 home along the same track to the yard gate; the farmer comes out of the house door (check)
  { t: T.l6, kind: 'info', remove: ['eye6', 'pt6'], add: [stk('ok7', 'check', [GATE[0], 1.75, GATE[1]], .22, { delay: T.safe7 - T.l6 })],
    camera: { target: [-7.0, 1.0, 2.6], dist: 5.0, elev: .12, az: 1.27, zoom: 'in' } },
  // 8 CTA: the farmer by the gate with a goat beside him, the others file into the yard; thumbs-up; slow pull-out arcing round
  { t: T.l7, kind: 'info', remove: ['ok7'], add: [stk('thumb8', 'thumbs_up', [FC[0] + .55, 1.85, FC[1] + .1], .24, { delay: T.like8 - T.l7 - .2 })],
    camera: { target: [-5.4, .85, 3.5], dist: 3.4, elev: .14, az: .55, spin: .45, zoom: 'out' } },
];

const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'ليه الماعز بيمشي كل يوم في نفس المسار للمرعى',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 30, d: 24, depth: 3.2 }, flatTop: true, soil: 'aerial_grass_rock', soilRepeat: 9, soilTint: [.94, 1.04, .84], horizon: 'nile', cover: 'medium',
    haze: .4, sunElev: 44, sunAz: 30, turbidity: 2.4, water: '#7f9a8f', waves: 0, foam: false, birds: 2, birdModel: 'Stork', motes: .25, clouds: 12,
    // sound library (this plan only, at or under the global bed .03 / calls .05)
    sfxBed: 'wind', sfxBeds: [{ cat: 'bird', idx: 0, gain: .025 }] },
  style: { camEase: .6, captionY: .78, exposure: .95, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
