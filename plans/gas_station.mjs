// "بنيت بنزينة بنفسك!" (voice-over 2026-11-29, 22 lines, 105.4 s, one take). How a fuel station works, built step by step.
// Real-sky cutaway island (env.notch: a pit open at the top and the front face, so the ground shows in section with a water table):
// a pit dug with a shovel, a steel tank that rusts, a fiberglass double-wall tank (2.5 m x 1.2 m, top 1 m down) with a leak sensor between
// the walls, a submersible pump on a riser to dispenser A (1.6 m), a branch to dispenser B with shear valves under the slab, a vapour
// return pipe, a level probe (rod + float) wired to a screen in the office, a fill pipe and a vapour pipe for an 8 m tanker, a 4.5 m
// sedan with a cutaway filler neck, a canopy with lights, extinguishers and a blank pylon. One attendant (1.75 m) does the work.
// Every spoken line is shown, never written (no digits, signs or labels):
//  1 he digs a pit, pours fuel in from a jerrycan, dips a bucket and pours it into the car that drives up; ring on the pit
//  2 section: the fuel seeps down through the soil layers and reaches the blue water table; cross on the water
//  3 the pit is dug deeper, a steel tank comes down on a crane chain (arrow down), he shovels the soil back over it
//  4 the soil is cut away: rust spreads over the steel, a hole opens and fuel drips out; cross on the hole
//  5 the steel tank goes up, a fiberglass double-wall tank comes down and opens in section; the sensor between the walls lights (check);
//    a drop runs down the gap, the sensor flashes red and the beacon alarm flashes (warning)
//  6 fuel fills the tank, the slab is poured, dispensers and office rise; ring round the tank and a thinking face
//  7 the submersible pump goes down into the tank, the riser grows up to dispenser A, fuel beads climb it; arrows cycle; pump hum
//  8 the dispenser door opens on the meter, he puts the nozzle in the car, the dial spins with the flow, the panel bars grow; sparkles
//  9 he walks off and looks away, the car opens in section, the neck fills and fuel spills to the ground; cross on the puddle
// 10 close on the nozzle in the neck: the small hole at the tip (point down), fuel covers it, the nozzle snaps shut (check)
// 11 the nozzle clicks shut a second time; thumbs up
// 12 vapour rises from the filler into his face, he leans away; eyes on him
// 13 the vapour is sucked into the nozzle, runs back down the hose and the return pipe into the tank; arrows cycle twice
// 14 the car drives into dispenser B, it tips and fuel fountains from its base; cross on the fountain
// 15 section: the shear valve under B snaps shut and the fountain dies; check
// 16 the car backs out and leaves, B is set upright; he lowers a probe rod into the tank and the float rides the fuel; eyes on the float
// 17 the level drops and the float follows, a pulse runs along the cable to the office screen, which lights a level gauge; point down
// 18 the tanker drives in, the fill pipe and hose connect, fuel pours down, vapour escapes from the cap; arrows cycle
// 19 a second (vapour) pipe and hose connect, fuel goes down while vapour beads go back up to the tanker; check
// 20 a tray of liquid fuel: nothing burns at the liquid (point down), a flame burns only in the vapour above it (fire)
// 21 dusk: the canopy rises and its lights come on, extinguishers pop beside each dispenser (check), the pylon lights up
// 22 CTA: he stands by dispenser A holding the nozzle up; thumbs up; slow pull-out arc
// Step up vs the last renders (mint_cabbage 52, basil_tomato 70; best recent 78):
//  motion   - (1) linked mechanisms instead of keyed props: the shovel, jerrycan, bucket, nozzle and probe rod ride the attendant's palms
//             (palm probe, nozzle grip within 0.06 m), the hose is rebuilt every frame on a sag curve from the dispenser to the nozzle;
//             (2) the dial and panel bars are driven by the integrated flow, so they speed up, coast and stop with the trigger; the float
//             follows the real fuel level as it falls (pumping) and rises (tanker); (3) the car and tanker move on eased paths with wheel
//             spin from the distance driven (reverse included), the tank swings in on a chain, dispenser B tips on impact, valve overshoots
//  graphics - (1) a layered soil-section texture (topsoil with roots, clay with iron mottles, a gravel lens, damp fringe) with a moving
//             blue water table and a seep plume that spreads into an oily sheen; (2) clip-plane cutaways: a stepped double-wall window in the
//             fiberglass tank (inner and outer wall visible, sensor in the gap, fuel with a flat surface) and a window in the car body over
//             the filler neck; (3) flows drawn as glowing beads (amber fuel, pale blue vapour, a cable pulse), vapour wisps, a fuel fountain
//             with mist, a vapour flame with real light, night canopy lights
//  realism  - (1) real sizes: tank 2.5 x 1.2 m with its top 1 m down on a gravel bed, dispensers 1.6 m, car 4.5 m (filler 0.85 m high
//             behind the rear wheel), tanker 8 m, attendant 1.75 m, canopy 4.6 m clear; (2) real station layout: submersible pump at the
//             tank bottom, riser through a manway, shear valves under the dispenser, separate fill drop tube, vapour return and vent
//             connections, probe rod through a cap, fiberglass tank ribs and dished ends; (3) nothing overlaps: the car stops against B, the
//             tanker parks clear of the office and the dispensers, the attendant's paths go round the island
//  sound    - wind bed .02 + street bed .02, pump hum .03 in lines 7-8 only (global caps unchanged, no new levels)
import fs from 'fs';
import { buildCaptions } from '../pipeline/plan.mjs';
const [trf, out] = process.argv.slice(2);
const tr = JSON.parse(fs.readFileSync(trf, 'utf8')), S = tr.segments, D = tr.duration;
const W = (i, k = 0) => { const s = S[Math.min(i, S.length - 1)]; return i === 0 && k === 0 ? 0 : s.words[Math.min(k, s.words.length - 1)].start; };
const PI = Math.PI;
const stk = (id, name, pos, size = .3, o = {}) => ({ id, type: 'sticker', pos, params: { name, size, onTop: true, ...o }, anim: 'none', delay: o.delay || 0, dust: false });
const glb = (id, model, x, z, h, o = {}) => ({ id, type: 'glb', pos: [x, o.y || 0, z], rotY: o.rotY ?? 0, params: { model, height: h, ...o.params }, anim: 'none' });
const fol = (field, off) => ({ follow: ['gs', field, off] });
const L = Array.from({ length: 22 }, (_, i) => W(i));   // L[n] = start of spoken line n+1

// ---------- fixed places (world, metres) ----------
const CY = -1.6;                                    // tank centre height (top 1.0 m down)
const DIG = [-2.45, 6.2], SQ = [-2.15, 5.7], CAR1 = [-2.53, 5.40], STN = [-2.01, 5.14], HOLS = [-.71, 5.02], AWAY = [-3.0, 5.65], SAFE = [-2.7, 5.1],
  PROBE = [-.24, 6.45], OFF = [-5.15, 1.85], OWN = [-1.6, 6.66];
const at = (P, y = 0) => [P[0], y, P[1]];

// ---------- key times ----------
const t = {
  pour1: W(0, 5), buck1: W(0, 8), car1: W(0, 10),
  seep2: W(1, 4), water2: W(1, 9),
  lower3: W(2, 2), fill3: W(2, 8),
  rust4: W(3, 2), hole4: W(3, 5),
  fg5: W(4, 3), walls5: W(4, 5), sens5: W(4, 7), drop5: W(4, 10), alarm5: W(4, 14),
  q6: W(5, 2),
  pump7: W(6, 3), suck7: W(6, 5), pipe7: W(6, 8), disp7: W(6, 10),
  meter8: W(7, 3), litre8: W(7, 6),
  att9: W(8, 1), full9: W(8, 6), spill9: W(8, 8),
  hole10: W(9, 6), cover10: W(9, 11), shut10: W(9, 13),
  auto11: W(10, 3),
  vap12: W(11, 2), face12: W(11, 8),
  suck13: W(12, 2), back13: W(12, 7), tank13: W(12, 8),
  hit14: W(13, 3), break14: W(13, 6), fount14: W(13, 8),
  valve15: W(14, 5), shut15: W(14, 6),
  tank16: W(15, 7),
  float17: W(16, 3), level17: W(16, 5), read17: W(16, 8), screen17: W(16, 9),
  tanker18: W(17, 2), fuel18: W(17, 6), vap18: W(17, 8),
  open19: W(18, 3), hose19: W(18, 7), down19: W(18, 9), back19: W(18, 12),
  liquid20: W(19, 3), burn20: W(19, 7), vapour20: W(19, 9),
  roof21: W(20, 2), night21: W(20, 5), ext21: W(20, 6), each21: W(20, 9), price21: W(20, 12),
  me22: W(21, 4) };

// ---------- attendant (rig person, Worker 1.75 m): dig, jerrycan, bucket, nozzle, rod; props ride his palms ----------
const dig = (t0, t1) => { const k = []; for (let x = t0, i = 0; x < t1; x += .38, i++) k.push([x, ...at(DIG), PI / 2, i % 2 ? 'digDn' : 'digUp']); return k; };
const trk = [
  ...dig(0, 1.5), [1.55, ...at(DIG), PI / 2, 'stand'], [1.75, ...at(DIG), PI / 2, 'pourHigh'], [2.85, ...at(DIG), PI / 2, 'pourHigh'], [3.0, ...at(DIG), PI / 2, 'bucketWalk'],
  [3.4, ...at(SQ), PI / 2, 'bucketWalk', 'walk'], [3.6, ...at(SQ, -.6), PI / 2, 'squatReach'], [3.95, ...at(SQ, -.6), PI / 2, 'squatReach'], [4.25, ...at(SQ), PI / 2, 'bucketWalk'],
  [4.75, ...at(CAR1), PI, 'bucketWalk', 'walk'], [4.9, ...at(CAR1), PI, 'pourTip'], [6.3, ...at(CAR1), PI, 'pourTip'], [6.6, ...at(CAR1), PI, 'stand'],
  [7.4, -2.35, 0, 6.35, PI / 2, 'stand', 'walk'], [7.7, -2.35, 0, 6.35, PI / 2, 'rcLook'], [10.9, -2.35, 0, 6.35, PI / 2, 'rcLook'], [11.0, ...at(DIG), PI / 2, 'digUp'],
  ...dig(11.05, 12.0), [12.05, ...at(DIG), PI / 2, 'stand'], [12.5, ...at(DIG), PI / 2, 'rcLook'], [13.9, ...at(DIG), PI / 2, 'rcLook'], ...dig(14.0, 15.2),
  [15.3, ...at(DIG), PI / 2, 'stand'], [16.0, ...at(DIG), PI / 2, 'rcLook'], [t.hole4 + .1, ...at(DIG), PI / 2, 'rcPoint'], [18.4, ...at(DIG), PI / 2, 'rcPoint'], [18.8, ...at(DIG), PI / 2, 'stand'],
  [21.0, ...at(DIG), PI / 2, 'rcLook'], [t.alarm5, ...at(DIG), PI / 2, 'rcLook'], [t.alarm5 + .3, ...at(DIG), PI / 2, 'gasp'], [25.3, ...at(DIG), PI / 2, 'gasp'], [25.7, ...at(DIG), PI / 2, 'stand'],
  [26.4, ...at(DIG), PI / 2, 'stand'], [27.0, -2.25, 0, 5.6, null, 'stand', 'walk'], [27.6, ...at(STN), PI, 'stand', 'walk'], [28.2, ...at(STN), PI, 'rcLook'], [33.2, ...at(STN), PI, 'rcLook'],
  // line 8: lift the nozzle from the holster (back face of A), back to the car, nozzle in, squeeze
  [33.9, ...at(HOLS), 0, 'stand', 'walk'], [34.1, ...at(HOLS), 0, 'rodHi'], [34.35, ...at(HOLS), 0, 'rodHi'], [34.95, ...at(STN), PI, 'nozF1', 'walk'], [37.5, ...at(STN), PI, 'nozF1'],
  // line 9: walks off and looks away while it fills
  [38.3, ...at(AWAY), .9, 'stand', 'walk'], [38.6, ...at(AWAY), .9, 'gaze'], [41.6, ...at(AWAY), .9, 'gaze'],
  // line 10-13: back at the grip
  [42.5, ...at(STN), PI, 'stand', 'walk'], [42.8, ...at(STN), PI, 'nozF1'], [t.face12 - .1, ...at(STN), PI, 'nozF1'], [t.face12 + .25, ...at(STN), PI, 'nozRecoil'], [53.9, ...at(STN), PI, 'nozRecoil'],
  [54.3, ...at(STN), PI, 'nozF1'], [58.8, ...at(STN), PI, 'nozF1'],
  // line 14: hangs the nozzle up, steps clear; the car hits B
  [59.3, ...at(HOLS), 0, 'rodHi', 'walk'], [59.6, ...at(HOLS), 0, 'rodHi'], [60.2, ...at(SAFE), PI / 2, 'stand', 'walk'], [t.break14, ...at(SAFE), PI / 2, 'gasp'], [63.0, ...at(SAFE), PI / 2, 'gasp'],
  [63.5, ...at(SAFE), PI / 2, 'rcLook'], [67.4, ...at(SAFE), PI / 2, 'rcLook'],
  // line 16: round the island to the probe cap on the front strip; lowers the rod and lets it go
  [68.0, -2.25, 0, 6.55, null, 'stand', 'walk'], [68.6, ...at(PROBE), PI, 'stand', 'walk'], [68.85, ...at(PROBE), PI, 'rodHi'], [69.2, ...at(PROBE), PI, 'rodHi'], [70.0, ...at(PROBE), PI, 'rodLo', null, 'sync'],
  [70.4, ...at(PROBE), PI, 'stand'], [71.0, ...at(PROBE), PI, 'rcLook'], [74.3, ...at(PROBE), PI, 'rcLook'],
  // line 17-20: walks along the cable to the office window and watches the gauge there
  [75.2, -2.3, 0, 6.6, null, 'stand', 'walk'], [76.9, ...at(OFF), -PI / 2 - .35, 'stand', 'walk'], [77.3, ...at(OFF), -PI / 2 - .35, 'rcLook'], [95.9, ...at(OFF), -PI / 2 - .35, 'rcLook'],
  // line 21: back across the empty yard, nozzle from the holster, round the curb to the front of A
  [97.6, -3.0, 0, 4.6, null, 'stand', 'walk'], [98.9, ...at(HOLS), 0, 'stand', 'walk'], [99.1, ...at(HOLS), 0, 'rodHi'], [99.4, ...at(HOLS), 0, 'rodHi'], [100.0, -2.15, 0, 5.35, null, 'stand', 'walk'],
  [100.8, -2.15, 0, 6.5, null, 'stand', 'walk'], [101.3, ...at(OWN), 0, 'stand', 'walk'], [101.6, ...at(OWN), 0, 'nozUp'], [D + 1, ...at(OWN), 0, 'nozUp']];
const att = { id: 'att', type: 'rig_person', pos: [0, 0, 0], anim: 'none', params: { model: 'modular_men/Worker', height: 1.75, link: 'att', seed: 3, track: trk } };

// ---------- the station (one linked asset; keys are absolute times) ----------
const flowOn = (a, b) => [[a, 0], [a + .3, 1], [b, 1], [b + .3, 0]];
const gs = { id: 'gs', type: 'gas_station', pos: [0, 0, 0], anim: 'none', dust: false, params: { seed: 7, by: 'att', dur: D + 1, islandW: 20, islandDepth: 4.4,
  // pit: dug, deepened, backfilled, cut back; pool of fuel and its seep
  fillTop: [[0, 0], [.4, -.12], [.8, -.3], [1.2, -.48], [1.5, -.6], [11.0, -.6], [11.4, -1.3], [11.7, -1.9], [12.0, -2.45], [14.0, -2.45], [14.4, -1.6], [14.8, -.8], [15.2, 0]],
  fillHi: [[0, 1]], fillFront: [[0, 6.995], [L[3], 6.995], [L[3] + .8, 5.25]],
  moundK: [[0, .15], [1.5, .7], [11.0, .7], [12.0, 1.0], [14.0, 1.0], [15.2, .1], [15.6, 0]],
  poolK: [[0, 0], [2.0, 0], [2.3, 1], [11.0, 1], [11.5, 0]], poolY: [[0, -.6], [2.0, -.6], [2.9, -.18], [t.seep2, -.18], [10.6, -.45]],
  seepK: [[0, 0], [t.seep2, 0], [10.4, 1]], sheenK: [[0, 0], [10.1, 0], [11.0, 1]], cleanK: [[0, 0], [11.0, 0], [11.9, 1]],
  shovelK: [[0, 1], [1.55, 1], [1.56, 0], [11.0, 0], [11.01, 1], [12.0, 1], [12.01, 0], [13.95, 0], [13.96, 1], [15.2, 1], [15.21, 0]], digAt: [-1.45, 0, 6.2],
  jerryK: [[0, 0], [1.6, 0], [1.61, 1], [2.95, 1], [2.96, 0]], jerryPour: [[1.8, 0], [2.05, 1], [2.75, 1], [2.95, 0]],
  bucketK: [[0, 0], [3.0, 0], [3.01, 1], [6.5, 1], [6.51, 0]], bucketFull: [[0, 0], [3.85, 0], [3.86, 1], [6.0, 1], [6.01, 0]], bucketPour: [[4.9, 0], [5.25, 1], [6.1, 1], [6.4, 0]],
  // steel tank: lowered on the chain, rusts, holes, leaks, lifted out
  steelY: [[0, 9], [12.0, 9], [12.01, 2.6], [13.6, CY], [L[4] + .1, CY], [19.5, 2.6], [19.51, 9]],
  rustK: [[0, 0], [t.rust4, 0], [17.0, .95]], holeK: [[0, 0], [t.hole4, 0], [t.hole4 + .35, 1]], leakK: [[0, 0], [t.hole4 + .3, 0], [18.6, 1], [L[4] + .2, 1], [19.0, 0]],
  // fiberglass tank, windows, sensor, drop, alarm, fuel
  fgY: [[0, 9], [19.55, 9], [19.56, 2.6], [20.55, CY]], cutK: [[0, 0], [t.walls5, 0], [t.walls5 + .6, 1]],
  sensorK: [[0, 0], [t.sens5, 0], [t.sens5 + .3, 1]], dropK: [[0, 0], [t.drop5 - .1, 0], [t.drop5 + .9, 1]], alarmK: [[0, 0], [t.alarm5 - .1, 0], [t.alarm5, 1], [25.2, 1], [25.5, 0]],
  beaconK: [[0, 0], [t.sens5, 0], [t.sens5 + .4, 1], [26.0, 1], [26.4, 0]],
  fuelK: [[0, 0], [L[5], 0], [26.6, .7], [72.6, .7], [74.4, .45], [79.9, .45], [89.8, .92]],
  // forecourt
  slabK: [[0, 0], [L[5] + .1, 0], [26.3, 1]], standK: [[0, 0], [26.2, 0], [27.2, 1]], officeK: [[0, 0], [26.6, 0], [27.3, 1]],
  // pump, riser, branch, flow, meter
  pumpK: [[0, 0], [28.2, 0], [29.9, 1]], riserK: [[0, 0], [30.4, 0], [32.6, 1]], branchK: [[0, 0], [32.0, 0], [32.9, 1]], beadA: [[0, 0], [30.6, 0], [32.9, 1]],
  flowA: [...flowOn(30.5, 33.0), ...flowOn(35.15, 46.6).slice(0, 3), [46.85, 0], ...flowOn(48.55, 49.35).slice(0, 3), [49.55, 0], ...flowOn(50.3, 58.8)],
  doorK: [[0, 0], [33.5, 0], [34.3, 1], [41.5, 1], [42.2, 0]],
  // nozzle: holster -> palm -> filler ... back to holster; trigger; clicks
  nozzle: [[0, 'H'], [34.25, 'R', .3], [34.95, 'F', .4], [59.0, 'R', .35], [59.55, 'H', .3], [99.25, 'R', .3]],
  trigK: [[0, 0], [35.1, 0], [35.25, 1], [46.6, 1], [46.68, 0], [48.5, 0], [48.6, 1], [49.35, 1], [49.42, 0], [50.25, 0], [50.4, 1], [58.75, 1], [58.85, 0]], clickT: [46.6, 49.35],
  fuelDoor: [[0, 0], [4.5, 0], [4.8, 1], [6.6, 1], [6.9, 0], [34.4, 0], [34.7, 1], [59.0, 1], [59.4, 0]],
  // car: arrives, moves up, hits B, backs out and leaves; cutaway neck, overflow, puddle
  carVis: [[0, 0], [2.2, 1], [71.2, 1], [71.21, 0]],
  carK: [[2.2, -11, 3.75, 0], [4.5, -.75, 3.75, 0], [27.0, -.75, 3.75, 0], [28.0, .05, 3.75, 0], [59.6, .05, 3.75, 0], [60.4, .85, 4.13, -.27], [67.5, .85, 4.13, -.27], [68.4, -.1, 3.75, 0], [68.6, -.1, 3.75, 0], [71.0, 12.5, 3.75, 0]],
  carCutK: [[0, 0], [38.6, 0], [39.2, 1], [50.1, 1], [50.6, 0]], neckK: [[0, 0], [38.8, 0], [40.0, 1], [41.9, 1], [42.4, 0], [45.0, 0], [46.0, .86], [48.3, .86], [48.6, .62], [49.3, .86], [50.1, .86], [50.5, 0]],
  overK: [[0, 0], [40.0, 0], [40.3, 1], [41.7, 1], [41.9, 0]], puddleK: [[0, 0], [40.2, 0], [41.7, 1], [42.2, 1], [42.8, 0]],
  // vapour at the filler, sucked back, return pipe
  vapK: [[0, 0], [51.3, 0], [51.9, 1], [53.8, 1], [54.3, 0]], suckK: [[0, 0], [54.8, 0], [55.3, 1], [58.6, 1], [58.9, 0]], vretK: [[0, 0], [54.6, 0], [55.6, 1]], vapFlow: [[0, 0], [55.2, 0], [57.8, 1], [58.6, 1], [58.9, 0]],
  // crash, fountain, shear valve
  tiltB: [[0, 0], [60.38, 0], [60.7, .28], [67.5, .28], [68.3, 0]], fountK: [[0, 0], [61.4, 0], [61.8, 1], [65.3, 1], [65.8, 0]], puddleBK: [[0, 0], [61.8, 0], [64.0, 1], [67.6, 1], [68.4, 0]],
  valveB: [[0, 0], [t.shut15 - .1, 0], [t.shut15 + .1, 1], [68.2, 1], [68.6, 0]], valveT: t.shut15 - .1,
  // probe rod and float, cable, screen
  rodMode: [[0, 0], [68.84, 0], [68.85, 1], [70.0, 1], [70.01, 2]], rodY: [[70.0, .99], [70.6, .25]], rodCap: [[0, 0], [70.55, 0], [70.6, 1]],
  cableK: [[0, 0], [70.6, 0], [70.9, 1]], pulseK: [[0, 0], [74.6, 0], [74.8, 1], [76.6, 1], [76.9, 0]], pulseT: 74.7, screenK: [[0, 0], [75.6, 0], [76.1, 1]],
  // tanker: drives in, fill pipe + hose, vapour pipe + hose, leaves
  tankVis: [[0, 0], [77.1, 1]], tankK: [[77.1, 12.5], [79.2, -2.6], [90.6, -2.6], [93.8, -17]], tankZ: 3.6,
  fillPK: [[0, 0], [78.6, 0], [79.3, 1]], hose1K: [[0, 0], [79.2, 0], [79.8, 1], [90.0, 1], [90.5, 0]], fillFlow: [[0, 0], [79.8, 0], [80.1, 1], [89.9, 1], [90.2, 0]],
  ventK: [[0, 0], [80.9, 0], [81.3, 1], [84.6, 1], [85.3, 0]], vapPK: [[0, 0], [83.4, 0], [84.5, 1]], hose2K: [[0, 0], [85.0, 0], [86.2, 1], [90.0, 1], [90.5, 0]],
  vapRet: [[0, 0], [86.4, 0], [86.9, 1], [89.9, 1], [90.2, 0]],
  // demo tray, flame
  demoK: [[0, 0], [90.3, 0], [90.8, 1], [95.9, 1], [96.4, 0]], demoVap: [[0, 0], [91.0, 0], [91.6, 1], [95.8, 1], [96.2, 0]], flameK: [[0, 0], [t.burn20, 0], [t.burn20 + .25, 1], [95.6, 1], [95.9, 0]],
  // canopy, lights, extinguishers, pylon
  canopyK: [[0, 0], [96.6, 0], [97.9, 1]], lightK: [[0, 0], [t.night21 - .1, 0], [t.night21 + .3, 1]], extK: [[0, 0], [t.ext21, 0], [t.ext21 + .5, 1]],
  pylonK: [[0, 0], [100.2, 0], [100.8, 1]], pylonLit: [[0, 0], [100.9, 0], [101.6, 1]] } };

// ---------- world: a few desert shrubs and palms well clear of the yard ----------
const world = [];
[[-8.6, -5.5, 8.5, 1], [8.4, -5.2, 9, 3]].forEach(([x, z, h, k], i) => world.push(glb('palm' + i, `nature_pack/PalmTree_${k}`, x, z, h, { rotY: i * 1.7, params: { sway: .008, ph: i } })));
[[-8.9, 4.6, .5, 'ph/shrub_02'], [7.6, 3.2, .55, 'ph/shrub_01'], [8.6, 6.1, .3, 'ph/rock_07'], [-9.0, 6.3, .35, 'ph/weed_plant_02'], [6.8, -2.6, .6, 'ph/shrub_03'], [-3.6, -4.8, .45, 'ph/shrub_01']].forEach(([x, z, h, m], i) =>
  world.push(glb('bush' + i, m, x, z, h, { rotY: i * 1.3, params: { sway: .015, ph: i * 2 } })));

// ---------- beats (one camera move each, continuous; section shots from the front, |az| < .6) ----------
const beats = [
  // 1 hook: pit dug, fuel poured in, bucket to the car; ring on the pit
  { t: 0, kind: 'info', add: [att, gs, ...world, stk('ring1', 'circle_ring', [0, 0, 0], .9, { delay: .5, ...fol('pit', [-.2, .15, .6]) })], camera: { target: [-1.7, .45, 5.9], dist: 5.6, elev: .26, az: .5, zoom: 'in' } },
  { t: 2.7, kind: 'info', remove: ['ring1'], camera: { target: [-2.3, .65, 5.0], dist: 4.8, elev: .2, az: .3, zoom: 'in' } },
  { t: 5.1, kind: 'info', camera: { target: [-1.5, .3, 5.3], dist: 7.2, elev: .28, az: .22, zoom: 'out' } },
  // 2 section: the seep reaches the water table; cross on the water
  { t: L[1], kind: 'info', add: [stk('x2', 'cross', [0, 0, 0], .42, { delay: t.water2 - L[1], pulse: true, ...fol('water', [.9, .3, .1]) })], camera: { target: [0, -1.65, 6.6], dist: 7.4, elev: .03, az: .12, zoom: 'out' } },
  // 3 deeper pit, steel tank on the chain (arrow down), backfill
  { t: L[2], kind: 'info', remove: ['x2'], add: [stk('dn3', 'arrow_down', [0, 0, 0], .36, { delay: t.lower3 - L[2] + .2, ...fol('tank', [1.6, 1.0, 0]) })], camera: { target: [-.4, -.5, 6.3], dist: 7.6, elev: .12, az: .28, zoom: 'in' } },
  { t: 13.9, kind: 'info', remove: ['dn3'], camera: { target: [-1.2, -.4, 6.0], dist: 6.0, elev: .2, az: .48, zoom: 'in' } },
  // 4 cut back: rust, hole, leak; cross on the hole
  { t: L[3], kind: 'info', add: [stk('x4', 'cross', [0, 0, 0], .3, { delay: t.hole4 - L[3] + .3, pulse: true, ...fol('hole', [.3, .3, .2]) })], camera: { target: [0, -1.5, 6.6], dist: 4.8, elev: .05, az: .2, zoom: 'in' } },
  // 5 swap to fiberglass, double wall, sensor (check), drop, alarm (warning)
  { t: L[4], kind: 'info', remove: ['x4'], camera: { target: [0, -.35, 6.4], dist: 7.2, elev: .1, az: .16, zoom: 'out' } },
  { t: 20.5, kind: 'info', add: [stk('ok5', 'check', [0, 0, 0], .2, { delay: t.sens5 - 20.5 + .3, ...fol('gap', [.25, -.12, .15]) })], camera: { target: [-.1, -1.65, 6.6], dist: 4.3, elev: .06, az: .25, zoom: 'in' } },
  { t: 23.7, kind: 'info', remove: ['ok5'], add: [stk('warn5', 'warning', [0, 0, 0], .32, { delay: t.alarm5 - 23.7 + .05, pulse: true, ...fol('beacon', [.35, .35, 0]) })], camera: { target: [-1.3, -.6, 6.6], dist: 5.4, elev: .1, az: .3, zoom: 'out' } },
  // 6 fuel in, slab, dispensers, office; ring round the tank + thinking face
  { t: L[5], kind: 'info', remove: ['warn5'], add: [stk('ring6', 'circle_ring', [0, 0, 0], 2.0, { delay: .3, ...fol('tank', [0, 0, .2]) }), stk('think6', 'face_thinking', [0, 0, 0], .45, { delay: t.q6 - L[5] + .2, ...fol('dispA', [-.6, .5, 0]) })],
    camera: { target: [0, -.25, 6.1], dist: 8.6, elev: .12, az: .3, zoom: 'out' } },
  // 7 pump down, riser up, fuel beads; arrows cycle
  { t: L[6], kind: 'info', remove: ['ring6', 'think6'], camera: { target: [-.75, -1.45, 6.4], dist: 3.9, elev: .05, az: .3, zoom: 'in' } },
  { t: 30.4, kind: 'info', add: [stk('cyc7', 'arrows_cycle', [0, 0, 0], .34, { delay: t.suck7 - 30.4 + .5, ...fol('riser', [.45, .2, .1]) })], camera: { target: [-.75, -.25, 6.3], dist: 5.8, elev: .05, az: .35, zoom: 'out' } },
  // 8 door opens on the meter, nozzle into the car, dial spins; sparkles
  { t: L[7], kind: 'info', remove: ['cyc7'], camera: { target: [-.9, .95, 6.0], dist: 4.6, elev: .16, az: .45, zoom: 'in' } },
  { t: 35.0, kind: 'info', add: [stk('spk8', 'sparkles', [0, 0, 0], .2, { delay: t.litre8 - 35.0, ...fol('meter', [.2, .15, .1]) })], camera: { target: [-.75, .65, 6.15], dist: 3.0, elev: .14, az: .3, zoom: 'in' } },
  // 9 he walks off, the neck fills, it spills; cross on the puddle
  { t: L[8], kind: 'info', remove: ['spk8'], camera: { target: [-2.0, .8, 4.9], dist: 5.0, elev: .25, az: -.5, zoom: 'out' } },
  { t: 40.0, kind: 'info', add: [stk('x9', 'cross', [0, 0, 0], .26, { delay: t.spill9 - 40.0 + .1, pulse: true, ...fol('puddle', [0, .3, 0]) })], camera: { target: [-1.75, .5, 4.85], dist: 3.3, elev: .36, az: -.35, zoom: 'in' } },
  // 10 the nozzle in the neck: the small hole (point down), fuel covers it, snap shut (check)
  { t: L[9], kind: 'info', remove: ['x9'], add: [stk('pt10', 'point_down', [0, 0, 0], .1, { delay: t.hole10 - L[9], ...fol('hole2', [0, .1, .02]) })], camera: { target: [-1.76, .83, 4.64], dist: 1.6, elev: .45, az: .55, zoom: 'in' } },
  { t: 46.3, kind: 'info', remove: ['pt10'], add: [stk('ok10', 'check', [0, 0, 0], .12, { delay: t.shut10 - 46.3 + .1, ...fol('tip', [.12, .14, .05]) })], camera: { target: [-1.78, .86, 4.68], dist: 1.7, elev: .42, az: .4, zoom: 'out' } },
  // 11 clicks shut again; thumbs up
  { t: L[10], kind: 'info', remove: ['ok10'], add: [stk('th11', 'thumbs_up', [0, 0, 0], .16, { delay: t.auto11 - L[10], ...fol('grip', [.15, .2, .1]) })], camera: { target: [-1.8, .92, 4.75], dist: 1.9, elev: .4, az: .75, zoom: 'in' } },
  // 12 vapour into his face; eyes on him
  { t: L[11], kind: 'info', remove: ['th11'], add: [{ ...stk('eye12', 'eyes', [0, 0, 0], .2, { delay: t.vap12 - L[11] + .4 }), params: { name: 'eyes', size: .2, onTop: true, follow: ['att', 'beak', [.05, .32, 0]] } }],
    camera: { target: [-1.95, 1.15, 4.95], dist: 3.2, elev: .16, az: .9, zoom: 'out' } },
  // 13 vapour sucked back into the nozzle, down the hose and the return pipe into the tank; arrows cycle twice
  { t: L[12], kind: 'info', remove: ['eye12'], add: [stk('cyc13', 'arrows_cycle', [0, 0, 0], .16, { delay: t.suck13 - L[12] + .3, ...fol('tip', [.1, .22, .05]) })], camera: { target: [-1.76, .88, 4.7], dist: 2.1, elev: .4, az: .6, zoom: 'in' } },
  { t: 56.6, kind: 'info', remove: ['cyc13'], add: [stk('cyc13b', 'arrows_cycle', [0, 0, 0], .32, { delay: t.tank13 - 56.6, ...fol('vpipe', [.4, -.1, .1]) })], camera: { target: [-.6, -.45, 6.3], dist: 5.8, elev: .08, az: .3, zoom: 'out' } },
  // 14 the car hits B, it tips, the fountain; cross on the fountain
  { t: L[13], kind: 'info', remove: ['cyc13b'], camera: { target: [.6, .8, 5.0], dist: 8.6, elev: .3, az: .45, zoom: 'out' } },
  { t: 61.4, kind: 'info', add: [stk('x14', 'cross', [0, 0, 0], .36, { delay: t.fount14 - 61.4, pulse: true, ...fol('fountain', [.6, .3, 0]) })], camera: { target: [1.5, 1.3, 6.0], dist: 5.2, elev: .15, az: .35, zoom: 'in' } },
  // 15 section: the shear valve snaps shut, the fountain dies; check
  { t: L[14], kind: 'info', remove: ['x14'], add: [stk('ok15', 'check', [0, 0, 0], .2, { delay: t.shut15 - L[14] + .3, ...fol('valveB', [.3, .15, .1]) })], camera: { target: [1.4, -.15, 6.4], dist: 3.7, elev: .08, az: .25, zoom: 'in' } },
  { t: 65.9, kind: 'info', camera: { target: [1.3, .6, 6.0], dist: 5.6, elev: .12, az: .3, zoom: 'out' } },
  // 16 car leaves, B upright; the rod goes in, the float rides the fuel; eyes on the float
  { t: L[15], kind: 'info', remove: ['ok15'], camera: { target: [-.3, .7, 6.0], dist: 6.4, elev: .16, az: -.35, zoom: 'out' } },
  { t: 69.3, kind: 'info', add: [stk('eye16', 'eyes', [0, 0, 0], .22, { delay: t.tank16 - 69.3 + .5, ...fol('float', [.35, .12, .1]) })], camera: { target: [0, -.95, 6.4], dist: 4.8, elev: .05, az: .3, zoom: 'in' } },
  // 17 level drops, float follows, pulse to the office screen; point down on the screen
  { t: L[16], kind: 'info', remove: ['eye16'], camera: { target: [0, -1.4, 6.45], dist: 3.9, elev: .05, az: .2, zoom: 'in' } },
  { t: 74.4, kind: 'info', camera: { target: [-3.3, .4, 4.6], dist: 9.5, elev: .5, az: -.2, zoom: 'out' } },
  { t: 75.7, kind: 'info', add: [stk('pt17', 'point_down', [0, 0, 0], .16, { delay: t.screen17 - 75.7, ...fol('screen', [0, .32, .15]) })], camera: { target: [-6.9, 1.2, 1.7], dist: 3.1, elev: .1, az: .12, zoom: 'in' } },
  // 18 the tanker arrives, fill pipe and hose, fuel goes down, vapour escapes; arrows cycle
  { t: L[17], kind: 'info', remove: ['pt17'], camera: { target: [.4, .9, 4.8], dist: 8.4, elev: .24, az: .75, zoom: 'out' } },
  { t: 79.3, kind: 'info', add: [stk('cyc18', 'arrows_cycle', [0, 0, 0], .32, { delay: t.fuel18 - 79.3, ...fol('fillCap', [.45, -.9, .1]) })], camera: { target: [.5, -.55, 6.0], dist: 5.6, elev: .1, az: .45, zoom: 'in' } },
  // 19 vapour pipe and hose back to the tanker; check
  { t: L[18], kind: 'info', remove: ['cyc18'], camera: { target: [.7, -.1, 5.8], dist: 6.2, elev: .14, az: .55, zoom: 'out' } },
  { t: 86.6, kind: 'info', add: [stk('ok19', 'check', [0, 0, 0], .26, { delay: t.back19 - 86.6 + .2, ...fol('ventCap', [.35, .45, .1]) })], camera: { target: [.6, -.55, 6.1], dist: 4.5, elev: .1, az: .4, zoom: 'in' } },
  // 20 the liquid does not burn (point down), the vapour does (fire)
  { t: L[19], kind: 'info', remove: ['ok19'], add: [stk('pt20', 'point_down', [0, 0, 0], .12, { delay: t.liquid20 - L[19], ...fol('demo', [0, .16, 0]) }), stk('fire20', 'fire', [0, 0, 0], .16, { delay: t.vapour20 - L[19], ...fol('flame', [.32, .2, 0]) })],
    camera: { target: [3.05, .22, 6.62], dist: 2.3, elev: .32, az: .3, zoom: 'in' } },
  // 21 dusk: canopy, lights, extinguishers (check), pylon
  { t: L[20], kind: 'info', remove: ['pt20', 'fire20'], camera: { target: [.4, 2.0, 5.2], dist: 13.5, elev: .12, az: .35, zoom: 'out' } },
  { t: 98.6, kind: 'info', add: [stk('ok21', 'check', [0, 0, 0], .26, { delay: t.each21 - 98.6, ...fol('extA', [0, .45, .1]) })], camera: { target: [.3, .8, 5.9], dist: 5.8, elev: .15, az: .2, zoom: 'in' } },
  { t: 100.3, kind: 'info', remove: ['ok21'], camera: { target: [2.6, 2.2, 5.8], dist: 8.4, elev: .1, az: .3, zoom: 'out' } },
  // 22 CTA: he holds the nozzle up by dispenser A; thumbs up; slow pull-out arc
  { t: L[21], kind: 'info', add: [{ ...stk('th22', 'thumbs_up', [0, 0, 0], .3, { delay: t.me22 - L[21] }), params: { name: 'thumbs_up', size: .3, onTop: true, follow: ['att', 'beak', [.45, .35, 0]] } }],
    camera: { target: [-1.4, 1.2, 6.5], dist: 3.4, elev: .12, az: .15, spin: .5, zoom: 'out' } },
];

const nightK = [[0, 0], [97.0, 0], [98.4, .55]];
const plan = {
  version: 2, planner: 'directed', duration: D, language: 'ar', prompt: 'بنيت بنزينة بنفسك',
  captions: S.flatMap((seg, si) => buildCaptions({ segments: [seg] }, 2).map(c => ({ ...c, end: Math.min(c.end + .25, si + 1 < S.length ? S[si + 1].start : D) }))),
  fades: [], fov: 40, near: .02,
  env: { island: { w: 20, d: 14, depth: 4.4 }, notch: { x0: -2, x1: 2, y0: -2.6, z0: 4.8 }, flatTop: true, soil: 'coast_sand_rocks_02', soilRepeat: 6, soilTint: [1.05, 1.0, .92], horizon: 'nile', cover: false,
    haze: .35, sunElev: 42, sunAz: 25, turbidity: 2.6, water: '#7f9a8f', waves: 0, foam: false, birds: 1, motes: .2, clouds: 14, nightK,
    // sound library (this plan only, at or under the global bed .03 / calls .05)
    sfxBeds: [{ cat: 'wind', idx: 0, gain: .02, fade: 1.5 }, { cat: 'street', idx: 0, gain: .02, fade: 1.5 }],
    sfxHum: [{ start: L[6], end: L[8], gain: .03 }] },
  style: { camEase: .6, captionY: .78, exposure: 1.0, foreground: false, handheld: 1 },
  beats: beats.map((b, i) => ({ start: b.t, end: i + 1 < beats.length ? beats[i + 1].t : D, text: '', remove: [], modes: {}, effects: [], add: [], ...b, camera: { punch: false, ...b.camera } })),
};
plan.beats.forEach(b => { delete b.t; b.text = S.flatMap(s => s.words).filter(x => x.start >= b.start - .01 && x.start < b.end - .01).map(x => x.w).join(' '); });
fs.writeFileSync(out, JSON.stringify(plan, null, 1)); console.log(plan.beats.length + ' beats');
