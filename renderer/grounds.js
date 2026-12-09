// Ground presets (GROUNDS.md): each plan picks the ground that fits its story with env.ground.
//   env: { ground: 'city' | 'village_road' | 'courtyard' | 'concrete_lot' | 'farm' (default, old behaviour) }
//   env.pad = [x0, x1, z0, z1]: the hero area that stays flat and empty (default [-6, 6, -6, 3])
//   env.road = { z, w }  (city / village_road: road centre line z and width, metres)
// Real sizes: lane 3.5 m, curb 0.18 m high x 0.3 m, sidewalk 3 m+, street lamp 9 m, zebra bars 0.5 m wide x 3 m,
// Egyptian blocks 4-6 floors x 3.1 m. No words anywhere (STYLE LOCK): facades, lamps and markings carry no text.
// Textures: Poly Haven CC0 (assets/fetch_polyhaven.py -> assets/ph_tex/<id>/diff|nor|rough.jpg).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// tile = metres covered by one texture repeat (keeps pavers / tiles at real size on any island)
export const GROUNDS = {
  farm: null,
  city: { soil: 'interlocking_concrete_pavers', tile: 2.2, soilTint: [.68, .78, .9], outer: 'interlocking_concrete_pavers', horizon: 'city', haze: .5, birds: 0 },
  village_road: { soil: 'dirt', tile: 4, soilTint: [1.08, .98, .84], outer: 'aerial_grass_rock', outerTile: 8, outerTint: [1, 1.02, .9], horizon: 'nile', haze: .45 },
  courtyard: { soil: 'large_grey_tiles', tile: 2.4, soilTint: [1.08, 1.04, .98], outer: 'concrete_floor_worn_001', outerTint: [1.7, 1.6, 1.42], horizon: 'city', haze: .5, birds: 2 },
  savanna: { soil: 'aerial_grass_rock', tile: 9, soilTint: [1.2, 1.04, .74], outer: 'aerial_grass_rock', outerTile: 12, outerTint: [1.22, 1.05, .72], horizon: 'desert', haze: .4, birds: 1 }, // cow_eyes: Okavango dry-grass plain to the horizon (no sea)
  concrete_lot: { soil: 'concrete_floor_worn_001', tile: 4, soilTint: [1.7, 1.6, 1.42], outer: 'concrete_floor_worn_001', horizon: 'desert', haze: .5, birds: 0 },
};

// fill in a preset's defaults; anything the plan sets itself wins. Mutates and returns env.
export function applyGround(env = {}) {
  const G = GROUNDS[env.ground]; if (!G) return env;
  const I = env.island || (env.island = { w: 26, d: 22, depth: 3.2 });
  const d = { flatTop: true, cover: false, waves: 0, foam: false, soil: G.soil, soilTint: G.soilTint, horizon: G.horizon, haze: G.haze,
    soilRepeat: Math.round(I.w / G.tile), motes: .3 };
  if (G.birds !== undefined) d.birds = G.birds;
  for (const k in d) if (env[k] === undefined) env[k] = d[k];
  return env;
}

const L = new THREE.TextureLoader(), cache = {};
async function tex(id, rep, tint) {
  const out = {};
  for (const k of ['diff', 'nor', 'rough']) { try {
    const t = (cache[id + k] ||= await L.loadAsync(`/assets/ph_tex/${id}/${k}.jpg`)).clone(); t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); if (k === 'diff') t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; out[k] = t; } catch {} }
  const m = new THREE.MeshStandardMaterial({ map: out.diff, normalMap: out.nor, roughnessMap: out.rough, roughness: 1 });
  if (tint) m.color.setRGB(...tint); return m;
}
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const M = (c, r = .8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const inPad = (x, z, P, m = .5) => x > P[0] - m && x < P[1] + m && z > P[2] - m && z < P[3] + m;

// ---- shared props (real sizes) ----
function streetLamp(r) { // galvanised 9 m pole, single curved arm, flat LED head (typical new-city lamp)
  const g = new THREE.Group(), steel = M('#9aa0a4', .45, .6);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .6, 12), M('#7d8286', .6, .4)); base.position.y = .3; g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .11, 9, 12), steel); pole.position.y = 4.5; g.add(pole);
  const arm = new THREE.Mesh(new THREE.TorusGeometry(.9, .04, 6, 16, Math.PI / 2), steel); arm.position.set(.9, 9, 0); arm.rotation.z = Math.PI / 2; g.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.75, .1, .3), M('#5e6366', .5, .5)); head.position.set(1.95, 9.9, 0); g.add(head);
  const lens = new THREE.Mesh(new THREE.BoxGeometry(.6, .02, .22), M('#e8ecef', .2)); lens.position.set(1.95, 9.84, 0); g.add(lens);
  return shadow(g);
}
let treeGLB = null;
async function streetTree(r, h = 4.5) { // ficus-like street tree (Quaternius CommonTree), whitewashed trunk base like Egyptian streets
  if (treeGLB === null) try { treeGLB = (await new GLTFLoader().loadAsync('/assets/lib/nature_pack/CommonTree_3.glb')).scene; } catch { treeGLB = false; }
  const g = new THREE.Group();
  if (treeGLB) { const t = treeGLB.clone(true), b = new THREE.Box3().setFromObject(t), s = h / (b.max.y - b.min.y); t.scale.setScalar(s * (.9 + r() * .2)); t.rotation.y = r() * 6; g.add(t); }
  const wash = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, .9, 10), M('#eeeae0', .9)); wash.position.y = .45; g.add(wash);
  return shadow(g);
}
function treePit(x, z, grp) { // 1.2 m square pit, concrete edge, dark soil
  const e = new THREE.Mesh(new THREE.BoxGeometry(1.3, .08, 1.3), M('#b9b4aa', .9)); e.position.set(x, .04, z);
  const s = new THREE.Mesh(new THREE.BoxGeometry(1.1, .082, 1.1), M('#4a3a2a', 1)); s.position.set(x, .042, z); e.receiveShadow = s.receiveShadow = true; grp.add(e, s);
}
function manhole(x, z, grp, y = .006) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d');
  k.fillStyle = '#3a3836'; k.beginPath(); k.arc(64, 64, 63, 0, 7); k.fill(); k.strokeStyle = '#55524e'; k.lineWidth = 3;
  for (let i = 1; i < 6; i++) { k.beginPath(); k.arc(64, 64, i * 11, 0, 7); k.stroke(); } for (let a = 0; a < 8; a++) { k.beginPath(); k.moveTo(64, 64); k.lineTo(64 + Math.cos(a * .785) * 60, 64 + Math.sin(a * .785) * 60); k.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CircleGeometry(.36, 28), new THREE.MeshStandardMaterial({ map: t, roughness: .55, metalness: .5, transparent: true }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; grp.add(m);
}
function grate(x, z, grp, y = .007) { // curbside drain grate, 0.9 x 0.45 m
  const g = new THREE.Group(); g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(.9, .01, .45), M('#2a2826', .6, .5))));
  for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.04, .014, .4), M('#4c4844', .5, .6)); b.position.x = -.38 + i * .108; g.add(b); }
  g.position.set(x, y, z); grp.add(g);
}
// facade texture: plastered Egyptian apartment block, floors of windows with shutters, no text
function facadeTex(w, floors, base, r) {
  const ppm = 24, c = document.createElement('canvas'); c.width = Math.round(w * ppm); c.height = Math.round(floors * 3.1 * ppm + 1.2 * ppm); const k = c.getContext('2d');
  k.fillStyle = base; k.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 1400; i++) { k.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .05})`; k.fillRect(r() * c.width, r() * c.height, 2 + r() * 14, 2 + r() * 14); } // plaster blotches
  const g = k.createLinearGradient(0, c.height * .7, 0, c.height); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(70,55,40,.25)'); k.fillStyle = g; k.fillRect(0, 0, c.width, c.height); // dust at the base
  const bays = Math.max(2, Math.round(w / 3.2)), bw = c.width / bays, fh = 3.1 * ppm, sh = ['#7a5a3a', '#556b4f', '#8a8478', '#6e4b33'][Math.floor(r() * 4)];
  for (let f = 0; f < floors; f++) { const y0 = c.height - (f + 1) * fh - 1.2 * ppm * (f === 0 ? 0 : 0);
    k.fillStyle = 'rgba(0,0,0,.09)'; k.fillRect(0, y0 + fh - 4, c.width, 4); // floor slab line
    for (let b = 0; b < bays; b++) { const ww = bw * .45, wh = fh * .5, x = b * bw + (bw - ww) / 2, y = y0 + fh * .22;
      if (f === 0 && b % 3 === 1) { k.fillStyle = '#4a4540'; k.fillRect(x - ww * .2, y0 + fh * .2, ww * 1.4, fh * .8); continue; } // shop shutter
      k.fillStyle = '#e9e4da'; k.fillRect(x - 3, y - 3, ww + 6, wh + 6);
      const open = r(); k.fillStyle = open < .45 ? sh : '#2e3a42'; k.fillRect(x, y, ww, wh);
      if (open < .45) { k.fillStyle = 'rgba(0,0,0,.25)'; for (let s = 0; s < wh; s += 4) k.fillRect(x, y + s, ww, 1); } else { k.fillStyle = 'rgba(160,190,210,.25)'; k.fillRect(x, y, ww * .5, wh); k.fillStyle = '#d8d2c6'; k.fillRect(x + ww / 2 - 1, y, 2, wh); }
      if (r() < .35) { k.fillStyle = '#d7d7d2'; k.fillRect(x + ww + 4, y + 4, ww * .45, wh * .32); } } } // AC unit
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function block(w, d, floors, base, r) {
  const g = new THREE.Group(), H = floors * 3.1 + .4, t = facadeTex(w, floors, base, r), side = facadeTex(d, floors, base, r);
  const plain = M(base, .95), roof = M('#a69b8a', 1);
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), [new THREE.MeshStandardMaterial({ map: side, roughness: .95 }), new THREE.MeshStandardMaterial({ map: side, roughness: .95 }), roof, plain, new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), plain]);
  b.position.y = H / 2; g.add(b);
  const par = new THREE.Mesh(new THREE.BoxGeometry(w, 1, .2), M(base, .95)); par.position.set(0, H + .5, d / 2 - .1); g.add(par); // roof parapet
  for (let f = 1; f < floors; f++) for (let x = -w / 2 + 2; x < w / 2 - 1.5; x += 6.4) if (r() < .7) { // balconies with rails
    const s = new THREE.Mesh(new THREE.BoxGeometry(2.6, .14, .9), M('#cfc8ba', .9)); s.position.set(x + 1.3, f * 3.1, d / 2 + .45); g.add(s);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.6, .9, .05), M(r() < .5 ? '#3b3b3b' : '#e2dccf', .7, .3)); rail.position.set(x + 1.3, f * 3.1 + .52, d / 2 + .88); g.add(rail); }
  if (r() < .6) { const tank = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1.2, 14), M(r() < .5 ? '#202020' : '#d8cfb5', .7)); tank.position.set(w / 4, H + .6, 0); g.add(tank); } // roof water tank
  return shadow(g);
}
function curbRow(x0, x1, z, grp, cols, w = .3, h = .18, seg = 1) { // painted curb: alternating segments
  const n = Math.ceil((x1 - x0) / seg), geo = new THREE.BoxGeometry(seg - .02, h, w);
  cols.forEach((c, ci) => { const im = new THREE.InstancedMesh(geo, M(c, .85), Math.ceil(n / cols.length)), m4 = new THREE.Matrix4(); let j = 0;
    for (let i = ci; i < n; i += cols.length) { m4.makeTranslation(x0 + (i + .5) * seg, h / 2, z); im.setMatrixAt(j++, m4); } im.count = j; im.castShadow = im.receiveShadow = true; grp.add(im); });
}
function strip(x0, x1, z0, z1, mat, y, grp) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; grp.add(m); return m; }
const paint = (op = .92) => new THREE.MeshStandardMaterial({ color: '#f2f0ea', roughness: .7, transparent: true, opacity: op, polygonOffset: true, polygonOffsetFactor: -2 });

// ---- preset builders ----
async function city(grp, env, I, P, r) {
  const R = env.road || {}, rw = R.w ?? 7, rz = R.z ?? I.d / 2 - 1.2 - rw / 2, X = 160; // road along x, in front of the pad (toward the camera)
  const asphalt = await tex('asphalt_02', [2 * X / 4, rw / 4], [.78, .78, .8]);
  strip(-X, X, rz - rw / 2, rz + rw / 2, asphalt, .012, grp);
  const pm = paint();
  for (let x = -X; x < X; x += 9) strip(x, x + 3, rz - .06, rz + .06, pm, .016, grp); // dashed centre line (3 m dash, 6 m gap)
  strip(-X, X, rz - rw / 2 + .3, rz - rw / 2 + .42, pm, .016, grp); strip(-X, X, rz + rw / 2 - .42, rz + rw / 2 - .3, pm, .016, grp); // edge lines
  const zx = R.zebra ?? (P[1] + 3); for (let z = rz - rw / 2 + .5; z < rz + rw / 2 - .5; z += 1) strip(zx - 1.5, zx + 1.5, z, z + .5, pm, .017, grp); // zebra crossing
  const cols = env.curb === 'yellow' ? ['#e8c23a', '#1d1d1d'] : ['#f1efe9', '#1d1d1d'];
  curbRow(-X, X, rz - rw / 2 - .15, grp, cols); curbRow(-X, X, rz + rw / 2 + .15, grp, cols);
  const ring = await tex('interlocking_concrete_pavers', [2 * X / 2.2, 1], [.68, .78, .9]); strip(-X, X, rz + rw / 2 + .3, rz + rw / 2 + 3.3, ring, .004, grp); // far sidewalk (camera side)
  for (let x = -X; x < X; x += 23) { manhole(x + r() * 6, rz + (r() - .5) * 2, grp, .02); grate(x + 11, rz - rw / 2 + .5, grp, .02); }
  // lamps and trees on the pad-side sidewalk, a row of lamps across the road too
  const lz = rz - rw / 2 - .7;
  for (let x = -60; x <= 60; x += 15) { if (inPad(x, lz, P, 1.5)) continue; const l = streetLamp(r); l.position.set(x, 0, lz); l.rotation.y = Math.PI / 2 * -1; grp.add(l); }
  for (let x = -52.5; x <= 60; x += 15) { const l = streetLamp(r); l.position.set(x, 0, rz + rw / 2 + .8); l.rotation.y = Math.PI / 2; grp.add(l); }
  for (let x = -67.5; x <= 67.5; x += 15) { const tz = rz - rw / 2 - 1.4; if (inPad(x, tz, P, 1.5)) continue; treePit(x, tz, grp); const t = await streetTree(r); t.position.set(x, .08, tz); grp.add(t); }
  // apartment blocks behind the pad (and across the road, beyond the far sidewalk)
  const bz = (env.blockZ ?? (P[2] - 4)), bases = ['#d8c3a0', '#cdb08a', '#e2d3b6', '#c79f7a', '#d9c9a9', '#bfa98c'];
  for (let x = -70; x < 70;) { const w = 12 + r() * 8, d = 12, f = 4 + Math.floor(r() * 3), b = block(w, d, f, bases[Math.floor(r() * bases.length)], r);
    b.position.set(x + w / 2, 0, bz - d / 2); grp.add(b); x += w + .4 + (r() < .2 ? 6 : 0); }
  const fz = rz + rw / 2 + 3.3 + 7; // across the road: out of the usual camera corridor, so only far left/right
  for (let x = -70; x < 70;) { const w = 12 + r() * 8, f = 4 + Math.floor(r() * 3); if (Math.abs(x + w / 2) > 22) { const b = block(w, 12, f, bases[Math.floor(r() * bases.length)], r); b.position.set(x + w / 2, 0, fz + 6); b.rotation.y = Math.PI; grp.add(b); } x += w + .4; }
}
async function villageRoad(grp, env, I, P, r) {
  const R = env.road || {}, rw = R.w ?? 4.5, rz = R.z ?? I.d / 2 - 1 - rw / 2, X = 160;
  const gravel = await tex('gravel_road', [2 * X / 3, rw / 3], [1.02, .95, .84]);
  strip(-X, X, rz - rw / 2, rz + rw / 2, gravel, .01, grp);
  for (const o of [-.8, .8]) strip(-X, X, rz + o - .12, rz + o + .12, new THREE.MeshStandardMaterial({ color: '#7a6a55', roughness: 1, transparent: true, opacity: .35, polygonOffset: true, polygonOffsetFactor: -2 }), .013, grp);
  // canal on the far side of the road (camera side): low earth bank, sunken water (turaa), reeds
  const cz = rz + rw / 2 + 4.2, cw = 5, bankM = await tex('dirt', [2 * X / 4, 1], [.95, .86, .72]);
  const bank = (z0, s) => { const sh = new THREE.Shape(), pts = [[0, -.1], [.9, .45], [1.9, .45], [3.4, 0], [3.4, -.1]];
    sh.moveTo(-s * pts[0][0], pts[0][1]); for (const [u, y] of pts.slice(1)) sh.lineTo(-s * u, y);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 2 * X, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-X, 0, z0);
    const m = new THREE.Mesh(g, bankM); m.receiveShadow = m.castShadow = true; grp.add(m); };
  bank(cz - cw / 2, -1); bank(cz + cw / 2, 1);
  const wm = new THREE.MeshStandardMaterial({ color: '#4f5e40', roughness: .12, metalness: .2 });
  strip(-X, X, cz - cw / 2 - .3, cz + cw / 2 + .3, wm, .05, grp);
  const reed = new THREE.ConeGeometry(.02, 1, 3); reed.translate(0, .5, 0); const im = new THREE.InstancedMesh(reed, M('#6f7f3a', .9), 4000), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 4000; i++) { const side = i % 2 ? 1 : -1, x = (r() - .5) * 120, z = cz + side * (cw / 2 - .1 + r() * .5), h = .6 + r() * 1.1;
    m4.compose(new THREE.Vector3(x, .03, z), q.setFromEuler(e.set((r() - .5) * .4, 0, (r() - .5) * .4)), new THREE.Vector3(1, h, 1)); im.setMatrixAt(i, m4); }
  im.castShadow = true; grp.add(im);
  // a few palms and low mud-brick walls behind the pad, utility poles along the road
  const pole = () => { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.CylinderGeometry(.1, .13, 8, 8), M('#8f8a82', .9)); p.position.y = 4; g.add(p);
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.4, .08, .08), M('#6d6a66', .8)); c.position.y = 7.6; g.add(c); return shadow(g); };
  for (let x = -60; x <= 60; x += 30) { const p = pole(); p.position.set(x, 0, rz - rw / 2 - .6); if (!inPad(x, rz - rw / 2 - .6, P, 1)) grp.add(p); }
  const walls = ['#b58d63', '#c9a87a', '#d6c09a'];
  for (let x = -60; x < 60; x += 9 + r() * 6) { const bx = x, bz = P[2] - 5 - r() * 3; if (Math.abs(bx) < 14) continue; const h = 3 + r() * 3, w = 5 + r() * 4;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), M(walls[Math.floor(r() * 3)], 1)); b.position.set(bx, h / 2, bz - 3); grp.add(shadow(b)); }
}
async function courtyard(grp, env, I, P, r) {
  // perimeter wall 2.6 m: plastered, painted lower band (Egyptian school / hospital yard), gate gap at the front
  const hw = I.w / 2, hd = I.d / 2, H = 2.6, plaster = M('#e7dcc6', .95), band = M(env.wallBand || '#b98c5a', .9), cap = M('#cfc4ae', .9);
  const wall = (x0, z0, x1, z1) => { const L2 = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), g = new THREE.Group();
    const w = new THREE.Mesh(new THREE.BoxGeometry(L2, H, .25), plaster); w.position.y = H / 2; const b = new THREE.Mesh(new THREE.BoxGeometry(L2 + .01, 1.1, .26), band); b.position.y = .55;
    const c = new THREE.Mesh(new THREE.BoxGeometry(L2 + .1, .1, .35), cap); c.position.y = H + .05; g.add(w, b, c); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = -a; grp.add(shadow(g)); };
  wall(-hw + .3, -hd + .3, hw - .3, -hd + .3); wall(-hw + .3, -hd + .3, -hw + .3, hd - 4); wall(hw - .3, -hd + .3, hw - .3, hd - 4);
  // round planters with trees (whitewashed trunks), 1.6 m dia, against the side walls
  for (const [x, z] of [[-hw + 2.2, -hd + 3], [hw - 2.2, -hd + 3], [-hw + 2.2, 2], [hw - 2.2, 2]]) { if (inPad(x, z, P, 1.2)) continue;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, .45, 24), M('#d9d2c2', .9)); p.position.set(x, .225, z);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(.72, .72, .46, 24), M('#5a4632', 1)); s.position.set(x, .23, z); grp.add(shadow(p), s);
    const t = await streetTree(r, 4.2); t.position.set(x, .45, z); grp.add(t); }
  // drainage grate line along the back wall, a building behind the wall
  for (let x = -hw + 2; x < hw - 2; x += 1) grate(x, -hd + .9, grp, .006);
  const b = block(I.w + 10, 12, 3, '#e0cfae', r); b.position.set(0, 0, -hd - 7); grp.add(b);
}
async function concreteLot(grp, env, I, P, r) {
  // saw-cut joints every 5 m, oil stains, yellow/black bollards, chain-link fence on posts, floodlight masts
  const hw = I.w / 2, hd = I.d / 2, jm = new THREE.MeshStandardMaterial({ color: '#3d3b38', roughness: 1, transparent: true, opacity: .55, polygonOffset: true, polygonOffsetFactor: -2 });
  for (let x = -60; x <= 60; x += 5) strip(x - .015, x + .015, -60, 60, jm, .003, grp);
  for (let z = -60; z <= 60; z += 5) strip(-60, 60, z - .015, z + .015, jm, .003, grp);
  const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), gr = k.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(25,22,18,.55)'); gr.addColorStop(1, 'rgba(25,22,18,0)'); k.fillStyle = gr; k.fillRect(0, 0, 64, 64);
  const sm = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, roughness: .4 });
  for (let i = 0; i < 26; i++) { const x = (r() - .5) * 40, z = (r() - .5) * 30; if (inPad(x, z, P)) continue; const s = .5 + r() * 1.4; strip(x - s, x + s, z - s * .7, z + s * .7, sm, .005, grp); }
  const fz = -hd + .4, post = M('#8c9296', .5, .6), mesh = document.createElement('canvas'); mesh.width = mesh.height = 64; const mk = mesh.getContext('2d'); mk.strokeStyle = '#b8bec2'; mk.lineWidth = 2;
  for (let i = -64; i < 128; i += 8) { mk.beginPath(); mk.moveTo(i, 0); mk.lineTo(i + 64, 64); mk.stroke(); mk.beginPath(); mk.moveTo(i + 64, 0); mk.lineTo(i, 64); mk.stroke(); }
  const mt = new THREE.CanvasTexture(mesh); mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.repeat.set(I.w * 2 + 40, 4);
  const fence = new THREE.Mesh(new THREE.PlaneGeometry(I.w + 20, 2.2), new THREE.MeshStandardMaterial({ map: mt, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .5, roughness: .5 })); fence.position.set(0, 1.1, fz); grp.add(fence);
  for (let x = -hw - 10; x <= hw + 10; x += 2.5) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.3, 8), post); p.position.set(x, 1.15, fz); grp.add(shadow(p)); }
  for (const x of [-hw + 2, hw - 2]) for (let z = -hd + 3; z < hd - 2; z += 3.5) { if (inPad(x, z, P, 1)) continue;
    const b = new THREE.Group(); b.add(new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .9, 14), M('#e2b628', .6))); for (const y of [-.2, .2]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.082, .082, .12, 14), M('#1c1c1c', .6)); s.position.y = y; b.add(s); }
    b.position.set(x, .45, z); grp.add(shadow(b)); }
  for (const x of [-hw - 4, hw + 4]) { const l = streetLamp(r); l.scale.setScalar(1.2); l.position.set(x, 0, fz + 1.5); l.rotation.y = x < 0 ? 0 : Math.PI; grp.add(l); }
  const rc = document.createElement('canvas'); rc.width = 64; rc.height = 8; const rk = rc.getContext('2d'); rk.fillStyle = '#b4b8ba'; rk.fillRect(0, 0, 64, 8); for (let i = 0; i < 64; i += 8) { rk.fillStyle = '#8e9396'; rk.fillRect(i, 0, 2, 8); rk.fillStyle = '#d2d5d6'; rk.fillRect(i + 3, 0, 1, 8); }
  const rt = new THREE.CanvasTexture(rc); rt.wrapS = THREE.RepeatWrapping; rt.repeat.set((I.w + 16) / 1.6, 1); rt.colorSpace = THREE.SRGBColorSpace; const ribs = new THREE.MeshStandardMaterial({ map: rt, roughness: .55, metalness: .35 });
  const shed = new THREE.Mesh(new THREE.BoxGeometry(I.w + 16, 8, 14), [ribs, ribs, M('#9ea2a4', .6, .4), M('#999', 1), ribs, M('#999', 1)]); shed.position.set(0, 4, -hd - 10); grp.add(shadow(shed)); // steel factory shed behind
}

// replace the open water by a flush, textured ground running to the horizon, then dress the preset
export async function buildGround(scene, env, I, water) {
  const G = GROUNDS[env.ground]; if (!G) return null;
  const P = env.pad || [-6, 6, -6, 3], r = rng(env.groundSeed || 7), grp = new THREE.Group(); grp.name = 'ground_' + env.ground;
  if (water) { water.material = await tex(G.outer, [2000 / (G.outerTile || G.tile), 2000 / (G.outerTile || G.tile)], G.outerTint || G.soilTint); water.position.y = -.03; water.receiveShadow = true; }
  await ({ city, village_road: villageRoad, courtyard, concrete_lot: concreteLot, savanna: () => {} })[env.ground](grp, env, I, P, r);
  scene.add(grp); return grp;
}
