// Procedural quadruped gait for the user-supplied lion (assets/user_models/lion.glb: rigged, no clips).
// The rig (Root > Pelvis > Spine > Chest > Neck > Head; Shoulder/UpperArm/Forearm/FrontPaw; Thigh/Shin/Hock/HindPaw; Tail_1..3)
// is not the Quaternius Wolf rig, so clips cannot be retargeted by name. Instead every bone is rotated about MODEL-space axes
// (X = lateral, Y = up, Z = length; the lion faces -Z in its own file), converted to each bone's local frame once at rest.
// Clip names match the Wolf so plans swap the model only: Idle, Idle_2, Idle_2_HeadLow (crouch/stalk), Idle_Headlow, Walk, Gallop,
// Trot, Stalk, Attack, Jump_ToIdle, Freeze, Back. Cycle rate = ground speed / stride, so the planted paws do not slide.
import * as THREE from 'three';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = k => k * k * (3 - 2 * k);
// stride (m per full cycle), duty (stance share), leg phases [LH, RH, LF, RF], spine flex, bob (m), head bob
const GAITS = {
  Walk: { S: 1.55, duty: .62, ph: [0, .5, .25, .75], flex: .03, bob: .018, head: .05 },
  Stalk: { S: 1.0, duty: .7, ph: [0, .5, .25, .75], flex: .02, bob: .008, head: .02 },
  Back: { S: 1.0, duty: .65, ph: [0, .5, .25, .75], flex: .02, bob: .01, head: .03 },
  Trot: { S: 2.4, duty: .5, ph: [0, .5, .5, 0], flex: .05, bob: .035, head: .06 },
  Gallop: { S: 4.4, duty: .38, ph: [0, .1, .52, .62], flex: .2, bob: .09, head: .12 },
};
const POSE = { Idle: 'stand', Idle_2: 'alert', Freeze: 'alert', Idle_2_HeadLow: 'crouch', Idle_Headlow: 'graze', Attack: 'attack', Jump_ToIdle: 'stand' };

export function lionRig(o) {
  const B = {}, q = new THREE.Quaternion(), qi = new THREE.Quaternion();
  o.updateMatrixWorld(true); const rootQ = new THREE.Quaternion(); o.getWorldQuaternion(rootQ); const rootI = rootQ.clone().invert();
  o.traverse(b => { if (!b.isBone) return; b.updateMatrixWorld(true);
    b.getWorldQuaternion(q); q.premultiply(rootI); qi.copy(q).invert(); // bone rest orientation in model space
    B[b.name] = { b, rest: b.quaternion.clone(), ax: [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)].map(v => v.applyQuaternion(qi).normalize()) }; });
  return B;
}
// rotate a bone about model-space axes (x pitch, y yaw, z roll), radians
const tq = new THREE.Quaternion();
function rot(B, n, x = 0, y = 0, z = 0) { const e = B[n]; if (!e) return; e.b.quaternion.copy(e.rest);
  if (x) e.b.quaternion.multiply(tq.setFromAxisAngle(e.ax[0], x)); if (y) e.b.quaternion.multiply(tq.setFromAxisAngle(e.ax[1], y)); if (z) e.b.quaternion.multiply(tq.setFromAxisAngle(e.ax[2], z)); }

// one leg: phase u in [0,1): stance 0..duty (paw planted, sweeps back), swing duty..1 (lifts, folds, swings forward)
function leg(u, duty, A) { if (u < duty) { const k = u / duty; return { sw: A * (1 - 2 * k), lift: 0 }; }
  const k = (u - duty) / (1 - duty); return { sw: A * (-1 + 2 * sm(k)), lift: Math.sin(Math.PI * k) }; }

// pose the lion. st = { clip, v (m/s ground speed), t (s), age (s in this beat), scale (model units -> m) }; returns body drop (m)
export function lionPose(B, st) {
  const { clip = 'Idle', v = 0, t = 0, age = 9 } = st, G = GAITS[clip] || (v > .05 ? GAITS.Walk : null);
  const breathe = Math.sin(t * TAU * .32) * .012, tail = Math.sin(t * 1.3) * .25 + Math.sin(t * .47) * .12;
  let pose = POSE[clip] || 'stand';
  const p = { thigh: [0, 0, 0, 0], knee: [0, 0, 0, 0], foot: [0, 0, 0, 0], spine: breathe, chest: -breathe * .6, neck: 0, head: 0, headY: Math.sin(t * .37) * .12, tailX: .25, tailY: tail, drop: 0, jaw: 0 };
  if (G) { // locomotion
    const f = Math.max(.15, Math.abs(v)) / G.S * (clip === 'Back' ? -1 : 1), cyc = t * f, Lleg = .82;
    const A = Math.min(.62, Math.asin(clamp(G.S * G.duty / (2 * Lleg) * .5 + .02, 0, .95)));
    G.ph.forEach((ph, i) => { const u = ((cyc + ph) % 1 + 1) % 1, l = leg(u, G.duty, A); const hind = i < 2;
      p.thigh[i] = l.sw; p.knee[i] = l.lift * (hind ? .55 : .35) * (clip === 'Gallop' ? 1.5 : 1); p.foot[i] = l.lift * (hind ? .7 : 1.2) * (clip === 'Gallop' ? 1.4 : 1); });
    const c2 = Math.sin(cyc * TAU * 2), c1 = Math.sin(cyc * TAU);
    p.spine += (clip === 'Gallop' ? c1 : c2 * .3) * G.flex; p.chest -= (clip === 'Gallop' ? c1 : c2 * .3) * G.flex * .7;
    p.neck = -c2 * G.head * .6; p.head = c2 * G.head; p.headY = Math.sin(cyc * TAU) * .04; p.drop = (1 - Math.abs(c2)) * G.bob - G.bob * .5;
    p.tailX = clip === 'Gallop' ? .7 : .3; p.tailY = Math.sin(cyc * TAU) * .2 + tail * .4;
    if (clip === 'Stalk' || clip === 'Back') pose = 'crouch';
  }
  // static/whole-body poses, blended in over .4 s from the beat start
  const k = sm(clamp(age / .45));
  if (pose === 'crouch') { const c = .32 * k; for (let i = 0; i < 4; i++) { const hind = i < 2; p.thigh[i] += hind ? -c * .4 : c * .5; p.knee[i] += hind ? c * 1.6 : -c * 1.5; p.foot[i] += hind ? -c * 1.2 : c * .9; }
    p.drop -= .19 * k; p.neck -= .35 * k; p.head += .4 * k; p.tailX = .1; p.tailY *= .4; }
  if (pose === 'alert') { p.neck += .25 * k; p.head -= .15 * k; p.headY *= .2; p.tailX = .35; p.tailY = Math.sin(t * 4) * .06; }
  if (pose === 'graze') { p.neck -= .7 * k; p.head += .3 * k; }
  if (pose === 'attack') { const a = Math.sin(clamp(age / .9) * Math.PI); p.thigh[2] += .9 * a; p.thigh[3] += .7 * a; p.foot[2] += .6 * a; p.spine += .25 * a; p.neck += .2 * a; p.jaw = .5 * a; p.drop += .1 * a; }
  // apply. Legs: + swing = paw forward (model -Z)
  const sgn = -1; // lion file faces -Z: + rotation about X moves a hanging paw toward -Z
  [['Thigh_L', 'Shin_L', 'Hock_L'], ['Thigh_R', 'Shin_R', 'Hock_R'], ['UpperArm_L', 'Forearm_L', 'FrontPaw_L'], ['UpperArm_R', 'Forearm_R', 'FrontPaw_R']].forEach(([a, b, c], i) => {
    const hind = i < 2; rot(B, a, sgn * -p.thigh[i] * (hind ? 1 : .8)); rot(B, b, sgn * (hind ? p.knee[i] : -p.knee[i])); rot(B, c, sgn * (hind ? -p.foot[i] : p.foot[i])); });
  rot(B, 'Spine', p.spine); rot(B, 'Chest', p.chest); rot(B, 'Neck', p.neck, p.headY * .5); rot(B, 'Head', p.head, p.headY * .5); rot(B, 'Jaw', p.jaw);
  rot(B, 'Tail_1', p.tailX, p.tailY); rot(B, 'Tail_2', -.25, p.tailY * 1.3); rot(B, 'Tail_3', -.2, p.tailY * 1.6);
  return p.drop;
}

// The supplied file has a skeleton but its meshes are NOT bound to it (no JOINTS/WEIGHTS). autoSkin binds every mesh once at load:
// each vertex takes the 3 nearest bone segments (bone -> its child), weights ~ 1/d^4, then the mesh becomes a SkinnedMesh on that skeleton.
export function autoSkin(root) {
  root.updateMatrixWorld(true); const bones = []; root.traverse(b => { if (b.isBone) bones.push(b); }); if (!bones.length) return;
  const meshes = []; root.traverse(m => { if (m.isMesh && !m.isSkinnedMesh) meshes.push(m); }); if (!meshes.length) return;
  const rig = bones[0].parent && !bones[0].parent.isBone ? bones[0].parent : root; // Lion_Rig
  const rigInv = rig.matrixWorld.clone().invert(), P = b => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(rigInv);
  const used = bones.filter(b => b.name !== 'Root'), segs = used.map(b => { const a = P(b), kid = b.children.find(c => c.isBone);
    let e = kid ? P(kid) : null; if (!e) { const pa = b.parent?.isBone ? P(b.parent) : a.clone().add(new THREE.Vector3(0, .1, 0)); e = a.clone().add(a.clone().sub(pa).multiplyScalar(.6)); }
    return { a, e, i: bones.indexOf(b), tail: /^Tail/.test(b.name) }; });
  const skel = new THREE.Skeleton(bones), ab = new THREE.Vector3(), ap = new THREE.Vector3(), v = new THREE.Vector3();
  const dist = (s, p) => { ab.subVectors(s.e, s.a); ap.subVectors(p, s.a); const k = clamp(ap.dot(ab) / Math.max(1e-6, ab.lengthSq())); return p.distanceTo(v.copy(s.a).addScaledVector(ab, k)); };
  for (const m of meshes) {
    const geo = m.geometry.clone(); geo.applyMatrix4(rigInv.clone().multiply(m.matrixWorld)); const pos = geo.attributes.position, n = pos.count;
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = new THREE.Vector3(), tailMesh = /Tail/.test(m.name);
    for (let i = 0; i < n; i++) { p.fromBufferAttribute(pos, i);
      const d = segs.map(s => [s.tail && !tailMesh && p.z < 1.0 ? 1e3 : dist(s, p), s.i]).sort((x, y) => x[0] - y[0]).slice(0, 3);
      let tot = 0; const w = d.map(([dd]) => { const x = 1 / Math.pow(dd + .02, 4); tot += x; return x; });
      for (let j = 0; j < 3; j++) { si[i * 4 + j] = d[j][1]; sw[i * 4 + j] = w[j] / tot; } }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    const sm = new THREE.SkinnedMesh(geo, m.material); sm.name = m.name; rig.add(sm); sm.updateMatrixWorld(true); sm.bind(skel, sm.matrixWorld); m.parent.remove(m); }
}
