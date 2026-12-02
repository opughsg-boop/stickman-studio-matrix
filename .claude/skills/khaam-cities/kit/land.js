/* «مدن خام» — the land: terrain from the plan's words, the sky, the sun and the light of each era.
 *   Land.init(scene, spec)        builds the terrain (valley | plain | coast | river), the water and the sky
 *   Land.height(x, z)             the ground height at a point (metres)
 *   Land.slope(x, z)              the ground slope there (rise over run)
 *   Land.light(a, b, k)           blends two light presets (names or objects) and applies them; returns the blend
 *   Land.LIGHTS                   golden | morning | noon | afternoon | sunset | blue | night
 * Coordinates: metres, x to the east, -z to the north, y up; the anchor sits at (0, 0).
 */
(function () {
  "use strict";
  const T = THREE;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ss = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const lerp = (a, b, k) => a + (b - a) * k;
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- value noise ----------
  let PERM;
  function seedNoise(seed) { const r = rng(seed * 7 + 3); PERM = new Uint8Array(512); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  function grad(h, x, y) { const g = h & 7, u = g < 4 ? x : y, v = g < 4 ? y : x; return ((g & 1) ? -u : u) + ((g & 2) ? -2 * v : 2 * v); }
  function noise(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y), a = PERM[X] + Y, b = PERM[X + 1] + Y;
    return lerp(lerp(grad(PERM[a], x, y), grad(PERM[b], x - 1, y), u), lerp(grad(PERM[a + 1], x, y - 1), grad(PERM[b + 1], x - 1, y - 1), u), v) * 0.35;
  }
  function fbm(x, y, o) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < (o || 5); i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
  function ridged(x, y, o) { let s = 0, a = 0.5, f = 1, w = 1; for (let i = 0; i < (o || 5); i++) { let n = 1 - Math.abs(noise(x * f, y * f) * 2.2); n = n * n * w; w = clamp(n * 1.6, 0, 1); s += a * n; f *= 2.1; a *= 0.5; } return s; }

  // ---------- the terrain ----------
  let S = null;   // the spec, filled with defaults
  function height(x, z) {
    if (!S) return 0;
    const d = Math.hypot(x, z);
    let h = 0;
    // a gentle tilt of the floor (a valley rises toward its head)
    if (S.tilt) { const a = (S.tilt[0] * Math.PI) / 180; h += (x * Math.sin(a) - z * Math.cos(a)) * S.tilt[1]; }
    h += fbm(x / 420 + 11, z / 420 - 7, 3) * S.floorNoise;
    // named peaks: a ridged mountain with a soft foot
    for (const p of S.peaks) {
      const a = ((p.rot || 0) * Math.PI) / 180, dx = x - p.at[0], dz = z - p.at[1];
      const u = (dx * Math.cos(a) - dz * Math.sin(a)) / (p.r || 200), v = (dx * Math.sin(a) + dz * Math.cos(a)) / (p.rz || p.r || 200);
      const q = u * u + v * v; if (q > 4.5) continue;
      const body = Math.exp(-q * 1.35), rough = 0.55 + 0.75 * ridged(x / 170 + p.at[0] * 0.01, z / 170 + p.at[1] * 0.01, 5);
      h += (p.h || 120) * body * (p.smooth ? 1 : rough) * (p.smooth ? 1 : 0.95);
    }
    // the ranges around the horizon
    if (S.ranges) {
      const R0 = S.ranges.r0, R1 = S.ranges.r1, m = ss(R0, R1, d);
      if (m > 0) h += m * (S.ranges.h[0] + (S.ranges.h[1] - S.ranges.h[0]) * (0.5 + fbm(x / 900 + 3, z / 900 + 9, 3))) * (0.6 + 0.6 * ridged(x / 380, z / 380, 5));
    }
    // keep the anchor's ground flat
    const flat = S.flat || 0;
    if (flat > 0) { const k = ss(flat * 0.75, flat * 1.45, d); h = h * k; }
    // the sea or the river: the ground drops under the water
    if (S.sea) { const a = (S.sea.dir * Math.PI) / 180, s = x * Math.sin(a) - z * Math.cos(a) - S.sea.at; if (s > -60) h = Math.min(h, lerp(h, -12, ss(-60, 40, s))); }
    if (S.river) { const r = riverDist(x, z); h = Math.min(h, lerp(-6, h, ss(S.river.w * 0.5, S.river.w * 0.5 + 40, r))); }
    return h;
  }
  function riverDist(x, z) {
    const P = S.river.path; let best = 1e9;
    for (let i = 0; i + 1 < P.length; i++) {
      const ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1], vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1;
      const t = clamp(((x - ax) * vx + (z - az) * vz) / L, 0, 1), dx = x - ax - vx * t, dz = z - az - vz * t; best = Math.min(best, Math.hypot(dx, dz));
    }
    return best;
  }
  const slope = (x, z) => { const e = 3; return Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e); };

  function terrainMesh(spec) {
    const half = spec.size / 2, N = spec.segs, A = 0.33;
    const warp = (s) => half * (A * s + (1 - A) * s * s * s);
    const pos = new Float32Array((N + 1) * (N + 1) * 3), col = new Float32Array((N + 1) * (N + 1) * 3), uv = new Float32Array((N + 1) * (N + 1) * 2);
    const sand = new T.Color(spec.colors.floor), rockA = new T.Color(spec.colors.rock), rockB = new T.Color(spec.colors.rock2), dust = new T.Color(spec.colors.dust), c = new T.Color();
    let k = 0;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++, k++) {
      const x = warp(i / N * 2 - 1), z = warp(j / N * 2 - 1), y = height(x, z);
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      uv[k * 2] = x / 46; uv[k * 2 + 1] = z / 46;
      const sl = slope(x, z), n = fbm(x / 60, z / 60, 3), rocky = ss(0.07, 0.24, sl + n * 0.22) * ss(1.5, 9, y + 3);
      c.copy(rockA).lerp(rockB, clamp(0.5 + n * 1.8, 0, 1));
      c.lerp(dust, ss(0.32, 0.08, sl) * 0.28);
      const f = sand.clone().multiplyScalar(0.94 + n * 0.25);
      c.lerp(f, 1 - rocky);
      if (S.sea || S.river) { const wet = ss(1.5, -2.5, y); c.lerp(new T.Color(spec.colors.wet), wet); }
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const idx = new Uint32Array(N * N * 6); k = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1; idx[k++] = a; idx[k++] = d; idx[k++] = b; idx[k++] = b; idx[k++] = d; idx[k++] = e; }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
    const bump = noiseTexture(512, 17);
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, bumpMap: bump, bumpScale: 2.2 });
    // the ground takes the buildings' shadows but casts none: a coarse mountain's shadow comes out saw-toothed, and its slopes
    // already turn away from the sun on their own
    const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = !!(S.mountainShadows); mesh.frustumCulled = false;
    return mesh;
  }
  // a tileable value-noise texture (octaves of wrapped random grids)
  function noiseTexture(n, seed) {
    const c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"), img = x.createImageData(n, n), r = rng(seed);
    const out = new Float32Array(n * n); let amp = 0.5, sum = 0;
    for (let cells = 8; cells <= n / 2; cells *= 2) {
      const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r();
      for (let j = 0; j < n; j++) {
        const y = (j / n) * cells, y0 = Math.floor(y), v = y - y0, sv = v * v * (3 - 2 * v), ya = (y0 % cells) * cells, yb = ((y0 + 1) % cells) * cells;
        for (let i = 0; i < n; i++) {
          const xx = (i / n) * cells, x0 = Math.floor(xx), u = xx - x0, su = u * u * (3 - 2 * u), xa = x0 % cells, xb = (x0 + 1) % cells;
          out[j * n + i] += amp * lerp(lerp(g[ya + xa], g[ya + xb], su), lerp(g[yb + xa], g[yb + xb], su), sv);
        }
      }
      sum += amp; amp *= 0.55;
    }
    for (let i = 0; i < n * n; i++) { const b = Math.round(clamp(out[i] / sum, 0, 1) * 255); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }

  // ---------- the sky ----------
  const SKY_VS = "varying vec3 vDir; void main(){ vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }";
  const SKY_FS = `
    uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sunCol; uniform vec3 sunDir; uniform float sunSize; uniform float glow;
    uniform float stars; uniform float clouds; uniform vec3 cloudCol; uniform float drift;
    varying vec3 vDir;
    float h13(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = h13(vec3(i, 1.0)), b = h13(vec3(i + vec2(1.0, 0.0), 1.0)), c = h13(vec3(i + vec2(0.0, 1.0), 1.0)), d = h13(vec3(i + vec2(1.0, 1.0), 1.0)); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
    float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p *= 2.07; a *= 0.5; } return s; }
    void main(){
      vec3 d = normalize(vDir);
      float y = d.y;
      vec3 c = mix(horizon, zenith, pow(clamp(y, 0.0, 1.0), 0.55));
      c = mix(c, ground, smoothstep(0.0, -0.08, y));
      float s = max(dot(d, sunDir), 0.0);
      c += sunCol * (pow(s, 7.0) * 0.35 + pow(s, 48.0) * 0.6) * glow;
      c += sunCol * smoothstep(1.0 - sunSize, 1.0 - sunSize * 0.6, s) * 6.0;
      if (clouds > 0.0 && y > 0.0) {
        vec2 p = d.xz / (y + 0.12) * 1.6 + vec2(drift, drift * 0.3);
        float n = fbm(p), m = smoothstep(0.52, 0.78, n) * clouds * smoothstep(0.0, 0.12, y);
        vec3 cc = cloudCol * (0.85 + 0.3 * fbm(p * 2.0 + 4.0)) + sunCol * pow(s, 5.0) * 0.5;
        c = mix(c, cc, m);
      }
      if (stars > 0.0 && y > 0.0) {
        vec3 q = floor(d * 380.0); float h = h13(q);
        c += vec3(0.85, 0.9, 1.0) * step(0.9975, h) * stars * smoothstep(0.02, 0.25, y) * (0.5 + 0.5 * h13(q + 7.0));
      }
      gl_FragColor = vec4(c, 1.0);
    }`;
  let sky, sun, hemi, scene0;

  // ---------- light presets ----------
  // az: degrees from north toward east; el: degrees above the horizon. Colours are sRGB hex.
  const LIGHTS = {
    golden: { az: 104, el: 25, sun: "#ffd6ae", si: 4.5, sky: "#adc2dc", gnd: "#7a6a5a", hi: 0.74, zenith: "#5f88bf", horizon: "#ead6c2", sgnd: "#b0a08e", glow: 0.75,
      haze: "#d9ccbd", hazeSun: "#f5dcc0", dens: 0.00011, exposure: 1.02, tint: [1.01, 1.0, 0.98], lift: 0.0, sat: 1.03, contrast: 1.07, lit: 0, flood: 0, stars: 0, clouds: 0.55, cloud: "#f6e2cf", shadowTint: [0.93, 0.97, 1.08] },
    morning: { az: 118, el: 26, sun: "#ffdcb4", si: 4.7, sky: "#b3c8e4", gnd: "#7c6a56", hi: 0.8, zenith: "#5b8cca", horizon: "#e9d6c0", sgnd: "#b8a089", glow: 0.7,
      haze: "#d9cbb9", hazeSun: "#ffe0bc", dens: 0.00013, exposure: 1.02, tint: [1.01, 1.0, 0.97], lift: 0.0, sat: 1.1, contrast: 1.08, lit: 0, flood: 0, stars: 0, clouds: 0.45, cloud: "#f7ece2", shadowTint: [0.94, 0.97, 1.06] },
    noon: { az: 168, el: 64, sun: "#fff1de", si: 4.6, sky: "#c4d6ec", gnd: "#8e7b64", hi: 0.86, zenith: "#4f86cc", horizon: "#e6e2da", sgnd: "#c2b29e", glow: 0.45,
      haze: "#ddd3c3", hazeSun: "#fff1dd", dens: 0.00011, exposure: 0.92, tint: [1.01, 1.0, 0.98], lift: 0.0, sat: 1.13, contrast: 1.12, lit: 0, flood: 0, stars: 0, clouds: 0.35, cloud: "#ffffff", shadowTint: [0.95, 0.98, 1.05] },
    afternoon: { az: 238, el: 32, sun: "#ffe2bd", si: 4.7, sky: "#b6c8df", gnd: "#7e6b57", hi: 0.78, zenith: "#5a86c0", horizon: "#ecd7bd", sgnd: "#b9a088", glow: 0.75,
      haze: "#dccab3", hazeSun: "#ffd9a8", dens: 0.00014, exposure: 0.98, tint: [1.02, 1.0, 0.96], lift: 0.0, sat: 1.1, contrast: 1.08, lit: 0, flood: 0, stars: 0, clouds: 0.45, cloud: "#f6e6d4", shadowTint: [0.93, 0.97, 1.07] },
    // a calm, natural sunset: warm gold low light, a peach horizon and a dusky blue sky (11-30: the old one read as a red filter)
    sunset: { az: 252, el: 9, sun: "#ffb47e", si: 4.0, sky: "#9fadc9", gnd: "#5d4b40", hi: 0.66, zenith: "#4d6196", horizon: "#f0b48a", sgnd: "#97796a", glow: 1.1,
      haze: "#c8a691", hazeSun: "#ffbb85", dens: 0.00016, exposure: 1.03, tint: [1.02, 0.99, 0.95], lift: 0.0, sat: 1.02, contrast: 1.06, lit: 0.25, flood: 0.2, stars: 0, clouds: 0.55, cloud: "#ebbd9f", shadowTint: [0.92, 0.95, 1.1] },
    blue: { az: 262, el: -3, sun: "#7f93c9", si: 0.55, sky: "#5d73a8", gnd: "#2c2c38", hi: 0.75, zenith: "#1e2c55", horizon: "#7d87b0", sgnd: "#3a3a4c", glow: 0.55,
      haze: "#53618c", hazeSun: "#a37f8a", dens: 0.00024, exposure: 1.12, tint: [0.98, 1.0, 1.05], lift: 0.004, sat: 1.06, contrast: 1.04, lit: 0.7, flood: 0.75, stars: 0.25, clouds: 0.3, cloud: "#6f7aa2", shadowTint: [0.95, 0.98, 1.06] },
    night: { az: 205, el: 38, sun: "#a3b6ea", si: 0.5, sky: "#3a4a78", gnd: "#1f1f2a", hi: 0.5, zenith: "#0a1330", horizon: "#33466f", sgnd: "#161722", glow: 0.2,
      haze: "#1f2a48", hazeSun: "#2a3658", dens: 0.00018, exposure: 1.32, tint: [0.98, 1.0, 1.06], lift: 0.008, sat: 1.08, contrast: 1.05, lit: 0.85, flood: 1.0, stars: 1.0, clouds: 0.15, cloud: "#28324f", shadowTint: [0.96, 0.98, 1.05] },
  };
  const COLOR_KEYS = ["sun", "sky", "gnd", "zenith", "horizon", "sgnd", "haze", "hazeSun", "cloud"];
  function preset(p) { return typeof p === "string" ? LIGHTS[p] || LIGHTS.morning : Object.assign({}, LIGHTS[p.base || "morning"], p); }
  function blend(a, b, k) {
    a = preset(a); b = preset(b);
    const o = {};
    for (const key of Object.keys(a)) {
      const x = a[key], y = b[key] == null ? x : b[key];
      if (COLOR_KEYS.includes(key)) o[key] = new T.Color(x).lerp(new T.Color(y), k);
      else if (Array.isArray(x)) o[key] = x.map((v, i) => lerp(v, y[i], k));
      else if (typeof x === "number") o[key] = key === "az" ? x + (((y - x + 540) % 360) - 180) * k : lerp(x, y, k);
      else o[key] = k < 0.5 ? x : y;
    }
    return o;
  }
  function dirOf(az, el) { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); }

  function light(a, b, k) {
    const L = blend(a, b == null ? a : b, k || 0);
    const sd = dirOf(L.az, Math.max(L.el, -2)), ld = L.el < 2 ? dirOf(L.az, 8) : sd;   // below the horizon the light comes from the glow
    sun.color.copy(L.sun); sun.intensity = L.si * (L.el < 0 ? 0.6 : 1);
    sun.userData.dir = ld.clone();
    hemi.color.copy(L.sky); hemi.groundColor.copy(L.gnd); hemi.intensity = L.hi;
    const u = sky.material.uniforms;
    u.zenith.value.copy(L.zenith); u.horizon.value.copy(L.horizon); u.ground.value.copy(L.sgnd); u.sunCol.value.copy(L.sun).multiplyScalar(L.el < 0 ? 0.4 : 1);
    u.sunDir.value.copy(sd); u.glow.value = L.glow; u.stars.value = L.stars; u.clouds.value = L.clouds; u.cloudCol.value.copy(L.cloud);
    u.sunSize.value = L.el > 1 ? 0.0012 : 0;
    L.dir = ld; L.skyDir = sd;
    return L;
  }

  function init(scene, spec) {
    scene0 = scene;
    S = Object.assign({ kind: "valley", seed: 7, size: 5200, segs: 360, flat: 220, floorNoise: 6, peaks: [], ranges: { r0: 1000, r1: 1900, h: [180, 420] },
      colors: { floor: "#cdb28a", rock: "#5a4a3e", rock2: "#7b6655", dust: "#a48e76", wet: "#6f6656" } }, spec || {});
    S.colors = Object.assign({ floor: "#cdb28a", rock: "#5a4a3e", rock2: "#7b6655", dust: "#a48e76", wet: "#6f6656" }, (spec || {}).colors || {});
    if (S.kind === "plain" && !(spec || {}).ranges) S.ranges = { r0: 1600, r1: 2400, h: [60, 160] };
    seedNoise(S.seed);
    const ground = terrainMesh(S); ground.name = "terrain"; scene.add(ground);
    if (S.sea || S.river) {
      const wm = new T.MeshStandardMaterial({ color: new T.Color(S.waterColor || "#2f6f86"), roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.94 });
      const w = new T.Mesh(new T.PlaneGeometry(S.size * 1.2, S.size * 1.2), wm); w.rotation.x = -Math.PI / 2; w.position.y = -1.2; w.receiveShadow = true; w.name = "water"; scene.add(w);
    }
    sky = new T.Mesh(new T.SphereGeometry(9000, 48, 24), new T.ShaderMaterial({
      vertexShader: SKY_VS, fragmentShader: SKY_FS, side: T.BackSide, depthWrite: false,
      uniforms: { zenith: { value: new T.Color() }, horizon: { value: new T.Color() }, ground: { value: new T.Color() }, sunCol: { value: new T.Color() }, sunDir: { value: new T.Vector3(0, 1, 0) },
        sunSize: { value: 0.001 }, glow: { value: 1 }, stars: { value: 0 }, clouds: { value: 0.4 }, cloudCol: { value: new T.Color(1, 1, 1) }, drift: { value: 0 } },
    }));
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    sun = new T.DirectionalLight(0xffffff, 3);
    sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6; sun.shadow.radius = 2;
    sun.userData.dir = new T.Vector3(0, 1, 0);
    scene.add(sun); scene.add(sun.target);
    hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.6); scene.add(hemi);
    return ground;
  }
  // keep the sun's shadow box around what the camera sees
  function follow(target, extent, camPos) {
    const d = sun.userData.dir, D = 2600;
    sky.position.copy(camPos);
    sun.position.copy(target).addScaledVector(d, D); sun.target.position.copy(target); sun.target.updateMatrixWorld();
    const c = sun.shadow.camera, e = Math.max(120, extent);
    if (Math.abs(c.right - e) > 0.5 || c.far !== D * 2) { c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = 10; c.far = D * 2; c.updateProjectionMatrix(); }
  }
  function drift(x) { sky.material.uniforms.drift.value = x; }

  window.Land = { init, height, slope, light, follow, drift, LIGHTS, blend, dirOf, rng, fbm, noiseTexture, get sun() { return sun; }, get sky() { return sky; }, get spec() { return S; } };
})();
/* English footer: the land kit of «مدن خام»: terrain generated from the plan's words (a valley between named peaks,
 * a plain, a coast or a river; ridged noise, a flat anchor ground, distant ranges), the sky shader (gradient, sun,
 * clouds, stars), the sun and sky light, and seven light presets blended era by era. */
