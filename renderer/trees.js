// Automatic tree look upgrade (2026-12-09): Quaternius low-poly trees (nature_pack / simple_nature_pack) get
//  - bark: Poly Haven CC0 bark (diff + normal + rough, 1k; assets/fetch_polyhaven.py -> assets/ph_tex/<id>/) sampled
//    triplanar in world space (the models have no UVs); procedural noise bark when the files are missing
//  - foliage: per-cluster hue/value jitter, darker interior (fake AO by height and distance from the crown centre),
//    back-lit translucency toward the sun, a noise-displaced silhouette that breaks the smooth blobs, and crown sway
//    (trunk stiff, crown bends, each tree out of phase)
// On by default; a plan opts out with env.treeLook:'flat'. Cost: one extra texture fetch set per bark pixel, a few ALU per leaf pixel.
import * as THREE from 'three';

export const TREE_RX = /(CommonTree|BirchTree|PineTree|Willow|PalmTree|Bush|(^|\/)Tree\d)/;
const BARK_FOR = m => /Pine/.test(m) ? 'pine_bark' : /Willow/.test(m) ? 'bark_willow' : 'bark_brown_02';
const LEAF_RX = /green|leaves|leaf|foliage|autumn|orange|yellow|red|snow/i, BARK_RX = /wood|tree|trunk|bark|brown/i;
const BARK = {}; let procBark = null;
export const treeTime = { value: 0 };

function procBarkTex() { // fallback: vertical fibrous noise
  if (procBark) return procBark; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), im = x.createImageData(256, 256);
  const col = new Float32Array(256).map(() => Math.random());
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const k = (j * 256 + i) * 4, n = .55 + .35 * col[(i + ((Math.sin(j * .05 + i * .02) * 6) | 0) + 256) % 256] + .1 * Math.random(); im.data[k] = 120 * n; im.data[k + 1] = 92 * n; im.data[k + 2] = 70 * n; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return procBark = { diff: t };
}
export async function loadTreeLook(models) {
  const L = new THREE.TextureLoader(), ids = new Set(models.filter(m => TREE_RX.test(m)).map(BARK_FOR));
  for (const id of ids) { if (BARK[id]) continue; const rs = {};
    for (const k of ['diff', 'nor', 'rough']) { try { const t = await L.loadAsync(`/assets/ph_tex/${id}/${k}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (k === 'diff') t.colorSpace = THREE.SRGBColorSpace; rs[k] = t; } catch {} }
    BARK[id] = rs.diff ? rs : procBarkTex(); }
}

const hash = `float th(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float tn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(th(i), th(i+vec3(1,0,0)), f.x), mix(th(i+vec3(0,1,0)), th(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(th(i+vec3(0,0,1)), th(i+vec3(1,0,1)), f.x), mix(th(i+vec3(0,1,1)), th(i+vec3(1,1,1)), f.x), f.y), f.z); }`;

function barkMat(mt, set, tint, white) {
  const m = mt.clone(); m.roughness = .92; m.metalness = 0;
  m.onBeforeCompile = sh => {
    sh.uniforms.bD = { value: set.diff }; sh.uniforms.bR = { value: set.rough || set.diff }; sh.uniforms.bN = { value: set.nor || null };
    sh.uniforms.bWhite = { value: white ? 1 : 0 }; sh.uniforms.bTint = { value: tint };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBW; varying vec3 vBN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvBW = (modelMatrix * vec4(transformed,1.)).xyz; vBN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBW; varying vec3 vBN; uniform sampler2D bD, bR; uniform float bWhite, bTint;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 bw = abs(normalize(vBN)); vec2 ua = vec2(vBW.z, vBW.y * .55) * 1.3, ub = vec2(vBW.x, vBW.y * .55) * 1.3; float wa = bw.x / (bw.x + bw.z + 1e-3);
  vec3 bc = mix(texture2D(bD, ub).rgb, texture2D(bD, ua).rgb, wa);
  float lum = dot(bc, vec3(.33));
  diffuseColor.rgb = bWhite > .5 ? diffuseColor.rgb * mix(.55, 1.15, smoothstep(.15, .5, lum)) : bc * bTint * vec3(1.02, .92, .8);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n  roughnessFactor = clamp(.7 + .3 * mix(texture2D(bR, ub).g, texture2D(bR, ua).g, wa), .6, 1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n  { float h0 = dot(texture2D(bD, ua).rgb, vec3(.33)); normal = normalize(normal + vec3(dFdx(h0), dFdy(h0), 0.) * 6.); }`);
  };
  m.customProgramCacheKey = () => 'treeBark' + (white ? 1 : 0); return m;
}

function leafMat(mt, U) {
  const m = mt.clone(); m.roughness = .78; m.metalness = 0;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${hash}\nuniform vec3 lC; uniform float lR, lPh, lAmp, lH0; uniform float tT; varying vec3 vLO; varying float vLAO;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec3 d = transformed - lC; float r = length(d) + 1e-4;
    float n = tn(transformed / lR * 3.2) - .5; transformed += d / r * n * lR * .16;      // break the smooth blob outline
    float hk = clamp((transformed.y - lH0) / (lR * 2.2), 0., 1.);
    transformed.x += lAmp * hk * hk * (sin(tT * 1.3 + lPh) + .35 * sin(tT * 3.1 + lPh * 2.3 + transformed.y));
    transformed.z += lAmp * .6 * hk * hk * sin(tT * 1.1 + lPh * 1.7);
    vLO = transformed / lR; vLAO = clamp(.45 + .55 * (r / lR) * .9 + .25 * (transformed.y - lC.y) / lR, .35, 1.15); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${hash}\nuniform float lHue; uniform vec3 lSun; varying vec3 vLO; varying float vLAO;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float c = th(floor(vLO * 2.4)), f = tn(vLO * 9.);
    vec3 col = diffuseColor.rgb; col *= vec3(1. + (c - .5) * .22 + lHue, 1. + (c - .5) * .12, 1. - (c - .5) * .1 - lHue * .6);
    col *= (.78 + .4 * f) * vLAO; diffuseColor.rgb = col; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 vd = normalize(vViewPosition); float bl = pow(max(dot(vd, normalize((viewMatrix * vec4(lSun, 0.)).xyz)), 0.), 3.);
    float rim = pow(1. - abs(dot(normalize(vNormal), vd)), 2.);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(.9, 1.1, .45) * (.35 * bl + .12 * rim); }`);
  };
  m.customProgramCacheKey = () => 'treeLeaf'; return m;
}

// o = the cloned model (scaled), model = library name, seed = per instance phase
export function upgradeTree(o, model, seed = 0, sunDir = new THREE.Vector3(-.4, .7, -.6)) {
  if (!TREE_RX.test(model)) return false;
  const set = BARK[BARK_FOR(model)] || procBarkTex(), rnd = th => (Math.sin(seed * 12.9898 + th * 78.233) * 43758.5453) % 1;
  const U = { tT: treeTime, lPh: { value: seed * 2.399 }, lHue: { value: Math.abs(rnd(1)) * .12 - .06 }, lSun: { value: sunDir.clone().normalize() },
    lAmp: { value: 0 }, lC: { value: new THREE.Vector3() }, lR: { value: 1 }, lH0: { value: 0 } };
  o.traverse(m => { if (!m.isMesh) return;
    const mats = [].concat(m.material), leafy = mats.some(mt => LEAF_RX.test(mt.name) || /green/i.test(mt.name));
    let LU = null;
    if (leafy) { m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
      const r = Math.max(sz.x, sz.z) * .5 || 1; LU = { ...U, lC: { value: c }, lR: { value: r }, lH0: { value: bb.min.y }, lAmp: { value: sz.y * .012 } }; }
    const out = mats.map(mt => {
      if (LEAF_RX.test(mt.name) || (/green/i.test(mt.name))) return leafMat(mt, LU || U);
      if (/white/i.test(mt.name)) return barkMat(mt, set, 1, true);
      if (BARK_RX.test(mt.name) && !/black/i.test(mt.name)) return barkMat(mt, set, /Palm/.test(model) ? 1.15 : .95, false);
      return mt; });
    m.material = out.length === 1 ? out[0] : out; });
  return true;
}
