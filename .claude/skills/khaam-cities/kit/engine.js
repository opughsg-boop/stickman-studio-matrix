/* «مدن خام» — the renderer.
 * One WebGL canvas (1920x1080). The scene is drawn into a multisampled HDR target; then small passes add ambient
 * occlusion (from depth), a bloom for lit windows and floodlights, and one final pass adds height haze, a miniature
 * depth of field, the grade (ACES), a vignette and a fine grain. Nothing reads the clock: a frame is a pure function
 * of the time the film asks for.
 *   Engine.init(canvas, {quality});  Engine.draw(scene, camera, look);  Engine.renderer
 */
(function () {
  "use strict";
  const W = 1920, H = 1080;
  let R, rt, aoRT, aoRT2, b1, b2, b3, b4, quad, pScene, pCam, M = {};

  const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const COMMON = `
    uniform float cn; uniform float cf; uniform vec2 tanFov;
    float lz(float d){ return cn * cf / (cf - d * (cf - cn)); }
    vec3 vpos(sampler2D t, vec2 uv){ float z = lz(texture2D(t, uv).x); return vec3((uv * 2.0 - 1.0) * tanFov * z, -z); }
    float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;

  // ambient occlusion at half size, from depth only
  const FS_AO = `
    uniform sampler2D tDep; uniform vec2 res; uniform float radius; uniform float strength;
    varying vec2 vUv;
    ${COMMON}
    void main(){
      float d0 = texture2D(tDep, vUv).x;
      if (d0 >= 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec3 p = vpos(tDep, vUv);
      vec3 n = normalize(cross(dFdx(p), dFdy(p)));
      float z = -p.z;
      float rw = radius * (0.6 + 0.4 * clamp(z / 400.0, 0.0, 3.0));
      float rpx = clamp(rw / (z * tanFov.y) * res.y * 0.5, 2.5, 42.0);
      float ao = 0.0, a0 = h12(vUv * res) * 6.2831853;
      for (int i = 0; i < 14; i++) {
        float fi = float(i), r = (fi + 0.6) / 14.0, a = a0 + fi * 2.39996323;
        vec2 o = vec2(cos(a), sin(a)) * r * rpx / res;
        vec3 v = vpos(tDep, vUv + o) - p;
        float l = length(v);
        ao += max(0.0, dot(n, v) / (l + 1e-3) - 0.12) * (1.0 - smoothstep(rw * 0.7, rw * 1.6, l));
      }
      gl_FragColor = vec4(vec3(clamp(1.0 - strength * ao / 14.0, 0.0, 1.0)), 1.0);
    }`;
  // a depth-aware blur of the occlusion
  const FS_AOBLUR = `
    uniform sampler2D tAO; uniform sampler2D tDep; uniform vec2 res; uniform vec2 dir;
    varying vec2 vUv;
    ${COMMON}
    void main(){
      float z0 = lz(texture2D(tDep, vUv).x), s = 0.0, w = 0.0;
      for (int i = -3; i <= 3; i++) {
        vec2 uv = vUv + dir * float(i) / res;
        float z = lz(texture2D(tDep, uv).x), k = exp(-float(i * i) / 8.0) * (1.0 - smoothstep(0.0, 0.06, abs(z - z0) / z0));
        s += texture2D(tAO, uv).r * k; w += k;
      }
      gl_FragColor = vec4(vec3(s / max(w, 1e-4)), 1.0);
    }`;
  // bloom: bright parts at quarter size, then blurred twice
  const FS_BRIGHT = `
    uniform sampler2D tCol; uniform vec2 res; uniform float thr; uniform float exposure;
    varying vec2 vUv;
    void main(){
      vec2 o = 0.75 / res; vec3 c = vec3(0.0);
      c += texture2D(tCol, vUv + vec2(-o.x, -o.y)).rgb; c += texture2D(tCol, vUv + vec2(o.x, -o.y)).rgb;
      c += texture2D(tCol, vUv + vec2(-o.x, o.y)).rgb; c += texture2D(tCol, vUv + vec2(o.x, o.y)).rgb;
      c *= 0.25 * exposure;
      float l = max(c.r, max(c.g, c.b)), k = max(0.0, l - thr) / max(l, 1e-4);
      gl_FragColor = vec4(min(c * k, vec3(40.0)), 1.0);
    }`;
  const FS_BLUR = `
    uniform sampler2D tIn; uniform vec2 res; uniform vec2 dir;
    varying vec2 vUv;
    void main(){
      vec3 s = texture2D(tIn, vUv).rgb * 0.2270270;
      s += (texture2D(tIn, vUv + dir * 1.3846154 / res).rgb + texture2D(tIn, vUv - dir * 1.3846154 / res).rgb) * 0.3162162;
      s += (texture2D(tIn, vUv + dir * 3.2307692 / res).rgb + texture2D(tIn, vUv - dir * 3.2307692 / res).rgb) * 0.0702703;
      gl_FragColor = vec4(s, 1.0);
    }`;
  const FS_FINAL = (taps) => `
    uniform sampler2D tCol; uniform sampler2D tDep; uniform sampler2D tAO; uniform sampler2D tB1; uniform sampler2D tB2;
    uniform vec2 res; uniform float focus; uniform float aperK; uniform float maxPx;
    uniform mat4 camW; uniform vec3 camPos;
    uniform vec3 hazeCol; uniform vec3 hazeSun; uniform vec3 sunDir; uniform float hazeDens; uniform float hazeY0; uniform float hazeH; uniform float hazeMax;
    uniform float aoAmt; uniform float bloom1; uniform float bloom2; uniform float exposure;
    uniform vec3 tint; uniform float lift; uniform float sat; uniform float contrast; uniform float vign; uniform float grain; uniform float seed;
    uniform vec3 shadowTint;
    varying vec2 vUv;
    ${COMMON}
    float coc(vec2 uv){ float d = texture2D(tDep, uv).x; if (d >= 0.99999) return 0.0; float z = lz(d); return clamp(abs(1.0 - focus / z) * aperK, 0.0, maxPx); }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    vec3 shade(vec2 uv){
      vec3 c = texture2D(tCol, uv).rgb;
      float d = texture2D(tDep, uv).x;
      c *= mix(1.0, texture2D(tAO, uv).r, aoAmt);
      if (d < 0.99999) {
        vec3 vp = vpos(tDep, uv); vec3 wp = (camW * vec4(vp, 1.0)).xyz;
        float dist = length(vp); vec3 rd = normalize(wp - camPos);
        float hf = exp(-max(wp.y - hazeY0, 0.0) / hazeH);
        float f = min(hazeMax, 1.0 - exp(-dist * hazeDens * (0.3 + 0.7 * hf)));
        vec3 hc = mix(hazeCol, hazeSun, pow(max(dot(rd, sunDir), 0.0), 6.0) * 0.85);
        c = mix(c, hc, f);
      }
      return c;
    }
    void main(){
      vec2 px = 1.0 / res;
      float c0 = coc(vUv);
      vec3 acc = shade(vUv); float ws = 1.0;
      if (c0 > 0.7) {
        for (int i = 1; i < ${taps}; i++) {
          float fi = float(i), r = sqrt(fi / float(${taps})) * c0, a = fi * 2.39996323;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px;
          float w = smoothstep(r - 1.5, r + 0.5, coc(uv));
          acc += shade(uv) * w; ws += w;
        }
      }
      vec3 col = acc / ws;
      col += texture2D(tB1, vUv).rgb * bloom1 + texture2D(tB2, vUv).rgb * bloom2;
      col = aces(col * exposure);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col * shadowTint, col, smoothstep(0.0, 0.45, l));
      col = col * tint + lift;
      l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, sat);
      col = (col - 0.5) * contrast + 0.5;
      vec2 q = (vUv - 0.5) * vec2(1.0, 0.82);
      col *= 1.0 - vign * smoothstep(0.32, 0.86, length(q));
      col += (h12(vUv * res + seed * 61.7) - 0.5) * grain;
      gl_FragColor = linearToOutputTexel(vec4(max(col, 0.0), 1.0));
    }`;

  function target(w, h, o) {
    o = o || {};
    return new THREE.WebGLRenderTarget(w, h, Object.assign({ type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, o));
  }
  function shader(fs, uniforms) {
    return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  }

  function init(canvas, o) {
    o = o || {};
    const draft = o.quality === "draft";
    R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance", stencil: false });
    R.setPixelRatio(1);
    R.setSize(W, H, false);
    R.outputColorSpace = THREE.SRGBColorSpace;
    R.toneMapping = THREE.NoToneMapping;
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    const depth = new THREE.DepthTexture(W, H);
    depth.type = THREE.UnsignedIntType;
    rt = new THREE.WebGLRenderTarget(W, H, { samples: draft ? 0 : 4, type: THREE.HalfFloatType, depthTexture: depth });
    aoRT = target(W / 2, H / 2, { type: THREE.UnsignedByteType }); aoRT2 = target(W / 2, H / 2, { type: THREE.UnsignedByteType });
    b1 = target(W / 4, H / 4); b2 = target(W / 4, H / 4); b3 = target(W / 8, H / 8); b4 = target(W / 8, H / 8);
    const cam = { cn: { value: 1 }, cf: { value: 5000 }, tanFov: { value: new THREE.Vector2(1, 1) } };
    M.ao = shader(FS_AO, Object.assign({ tDep: { value: depth }, res: { value: new THREE.Vector2(W / 2, H / 2) }, radius: { value: 4 }, strength: { value: 1.4 } }, cam));
    M.aob = shader(FS_AOBLUR, Object.assign({ tAO: { value: null }, tDep: { value: depth }, res: { value: new THREE.Vector2(W / 2, H / 2) }, dir: { value: new THREE.Vector2(1, 0) } }, cam));
    M.bright = shader(FS_BRIGHT, { tCol: { value: rt.texture }, res: { value: new THREE.Vector2(W, H) }, thr: { value: 1.0 }, exposure: { value: 1 } });
    M.blur = shader(FS_BLUR, { tIn: { value: null }, res: { value: new THREE.Vector2(W / 4, H / 4) }, dir: { value: new THREE.Vector2(1, 0) } });
    M.final = shader(FS_FINAL(draft ? 12 : 26), Object.assign({
      tCol: { value: rt.texture }, tDep: { value: depth }, tAO: { value: aoRT.texture }, tB1: { value: b1.texture }, tB2: { value: b3.texture },
      res: { value: new THREE.Vector2(W, H) }, focus: { value: 300 }, aperK: { value: 10 }, maxPx: { value: 12 },
      camW: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() },
      hazeCol: { value: new THREE.Color(0.8, 0.75, 0.7) }, hazeSun: { value: new THREE.Color(1, 0.85, 0.7) }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
      hazeDens: { value: 0.0005 }, hazeY0: { value: 0 }, hazeH: { value: 160 }, hazeMax: { value: 0.92 },
      aoAmt: { value: 0.8 }, bloom1: { value: 0.6 }, bloom2: { value: 0.5 }, exposure: { value: 1 },
      tint: { value: new THREE.Color(1, 1, 1) }, lift: { value: 0 }, sat: { value: 1.05 }, contrast: { value: 1.04 }, vign: { value: 0.22 }, grain: { value: 0.018 }, seed: { value: 0 },
      shadowTint: { value: new THREE.Color(0.96, 0.98, 1.04) },
    }, cam));
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), M.final);
    quad.frustumCulled = false;
    pScene = new THREE.Scene();
    pScene.add(quad);
    pCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return R;
  }

  function pass(mat, out) { quad.material = mat; R.setRenderTarget(out); R.render(pScene, pCam); }

  // look: {focus (m), aperK (px of blur when far from focus; 0 = sharp), maxPx, haze {col, sun, dir, dens, y0, h, max},
  //        ao (0..1), aoRadius (m), bloom [b1, b2], thr, exposure, tint [r,g,b], lift, sat, contrast, vign, grain, seed}
  function draw(scene, camera, look) {
    look = look || {};
    const tanY = Math.tan((camera.fov * Math.PI) / 360), tf = new THREE.Vector2(tanY * camera.aspect, tanY);
    for (const m of [M.ao, M.aob, M.final]) { m.uniforms.cn.value = camera.near; m.uniforms.cf.value = camera.far; m.uniforms.tanFov.value.copy(tf); }
    R.setRenderTarget(rt); R.clear(); R.render(scene, camera);
    // occlusion
    const aoAmt = look.ao == null ? 0.8 : look.ao;
    if (aoAmt > 0) {
      M.ao.uniforms.radius.value = look.aoRadius || 4; pass(M.ao, aoRT);
      M.aob.uniforms.tAO.value = aoRT.texture; M.aob.uniforms.dir.value.set(1, 0); pass(M.aob, aoRT2);
      M.aob.uniforms.tAO.value = aoRT2.texture; M.aob.uniforms.dir.value.set(0, 1); pass(M.aob, aoRT);
    }
    // bloom
    const bl = look.bloom || [0.55, 0.45];
    if (bl[0] > 0 || bl[1] > 0) {
      M.bright.uniforms.thr.value = look.thr == null ? 1.0 : look.thr; M.bright.uniforms.exposure.value = look.exposure || 1; pass(M.bright, b1);
      M.blur.uniforms.res.value.set(W / 4, H / 4);
      for (let i = 0; i < 2; i++) { M.blur.uniforms.tIn.value = b1.texture; M.blur.uniforms.dir.value.set(1.4, 0); pass(M.blur, b2); M.blur.uniforms.tIn.value = b2.texture; M.blur.uniforms.dir.value.set(0, 1.4); pass(M.blur, b1); }
      M.blur.uniforms.res.value.set(W / 8, H / 8);
      M.blur.uniforms.tIn.value = b1.texture; M.blur.uniforms.dir.value.set(2.2, 0); pass(M.blur, b4); M.blur.uniforms.tIn.value = b4.texture; M.blur.uniforms.dir.value.set(0, 2.2); pass(M.blur, b3);
      for (let i = 0; i < 1; i++) { M.blur.uniforms.tIn.value = b3.texture; M.blur.uniforms.dir.value.set(2.6, 0); pass(M.blur, b4); M.blur.uniforms.tIn.value = b4.texture; M.blur.uniforms.dir.value.set(0, 2.6); pass(M.blur, b3); }
    }
    const u = M.final.uniforms, hz = look.haze || {};
    camera.updateMatrixWorld();
    u.camW.value.copy(camera.matrixWorld); u.camPos.value.setFromMatrixPosition(camera.matrixWorld);
    u.focus.value = Math.max(0.5, look.focus || 300);
    u.aperK.value = look.aperK == null ? 10 : look.aperK;
    u.maxPx.value = look.maxPx || 12;
    if (hz.col) u.hazeCol.value.copy(hz.col); if (hz.sun) u.hazeSun.value.copy(hz.sun); if (hz.dir) u.sunDir.value.copy(hz.dir);
    u.hazeDens.value = hz.dens == null ? 0.0005 : hz.dens; u.hazeY0.value = hz.y0 || 0; u.hazeH.value = hz.h || 160; u.hazeMax.value = hz.max == null ? 0.92 : hz.max;
    u.aoAmt.value = aoAmt; u.bloom1.value = bl[0]; u.bloom2.value = bl[1];
    u.exposure.value = look.exposure || 1;
    const t = look.tint || [1, 1, 1]; u.tint.value.setRGB(t[0], t[1], t[2]);
    const st = look.shadowTint || [0.96, 0.98, 1.04]; u.shadowTint.value.setRGB(st[0], st[1], st[2]);
    u.lift.value = look.lift || 0; u.sat.value = look.sat == null ? 1.05 : look.sat; u.contrast.value = look.contrast == null ? 1.04 : look.contrast;
    u.vign.value = look.vign == null ? 0.22 : look.vign; u.grain.value = look.grain == null ? 0.018 : look.grain; u.seed.value = look.seed || 0;
    pass(M.final, null);
  }

  window.Engine = { init, draw, get renderer() { return R; }, W, H };
})();
/* English footer: the renderer of the free skill «مدن خام» (three.js WebGL, multisampled HDR target, ambient
 * occlusion from depth, a two-level bloom, and one final pass with height haze, a miniature depth of field, ACES
 * tone mapping, the grade, a vignette and grain); time-driven, no wall clock. */
