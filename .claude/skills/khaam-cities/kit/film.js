/* «مدن خام» — the film: one place, and time moving. Turns the built plan (window.FILM) into one frame for a time.
 * Eras start on their words; at each era's start the camera stands at the anchor view, what history replaced sinks,
 * the new era rises from the anchor outwards, the light changes, the year counter rolls and an era card shows.
 *   Film.mount(glCanvas, capCanvas);  Film.renderAt(t);  Film.overlay(entry);  Film.thumb(spec)
 */
(function () {
  "use strict";
  const T = THREE;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ss = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const AR = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  let F, scene, cam, glCv, capCv, cap, A, keys = [], dustPts, tawaf, birds, carPts, anchorObj = null, eraLights = [];

  // ---------- the Kaaba: drawn simply and with care (black, the gold band, the door, the Hijr) ----------
  function kaaba(at) {
    const g = new T.Group(); g.position.set(at[0], Land.height(at[0], at[1]), at[1]); g.rotation.y = ((F.anchor.rot || 0) * Math.PI) / 180;
    const black = new T.MeshStandardMaterial({ color: new T.Color("#0c0c0e"), roughness: 0.58, metalness: 0.05 });
    const gold = new T.MeshStandardMaterial({ color: new T.Color("#d9b14f"), roughness: 0.42, metalness: 0.25, emissive: new T.Color("#4a3410") });
    const marble = new T.MeshStandardMaterial({ color: new T.Color("#ebe7df"), roughness: 0.4, metalness: 0 });
    const X = 10.2, Z = 12.6, Y = 13.1;
    const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    add(new T.BoxGeometry(X + 0.9, 0.45, Z + 0.9), marble, 0, 0.22, 0);               // the marble base (shadharwan)
    add(new T.BoxGeometry(X, Y, Z), black, 0, Y / 2 + 0.44, 0);
    add(new T.BoxGeometry(X + 0.08, 0.95, Z + 0.08), gold, 0, 9.05, 0);                // the gold band
    add(new T.BoxGeometry(X + 0.1, 0.12, Z + 0.1), gold, 0, 8.52, 0); add(new T.BoxGeometry(X + 0.1, 0.12, Z + 0.1), gold, 0, 9.58, 0);
    add(new T.BoxGeometry(0.22, 3.1, 1.9), gold, X / 2 + 0.06, 2.65 + 1.55, 3.4);     // the door on the east face
    add(new T.BoxGeometry(0.12, 1.3, 0.9), new T.MeshStandardMaterial({ color: "#b9b9b6", roughness: 0.35, metalness: 0.7 }), X / 2 + 0.04, 1.55, Z / 2 - 0.3);   // the Black Stone's frame
    // the Hijr: a low white wall in a half circle on the north side
    const s = new T.Shape(), c = -Z / 2 - 2.3, ri = 4.4, ro = 5.8;
    s.absarc(0, 0, ro, 0, Math.PI, false); s.lineTo(-ri, 0); s.absarc(0, 0, ri, Math.PI, 0, true); s.lineTo(ro, 0);
    const hg = new T.ExtrudeGeometry(s, { depth: 1.35, bevelEnabled: false, curveSegments: 28 }); hg.rotateX(Math.PI / 2); hg.translate(0, 1.35, c);
    const hj = new T.Mesh(hg, marble); hj.castShadow = true; hj.receiveShadow = true; g.add(hj);
    hj.scale.z = -1; hj.position.z = 2 * c;
    // the Maqam: a small gold enclosure in front of the door
    add(new T.CylinderGeometry(1.05, 1.15, 0.35, 20), marble, X / 2 + 11, 0.18, 2.2);
    add(new T.CylinderGeometry(0.72, 0.72, 1.9, 16), gold, X / 2 + 11, 1.3, 2.2);
    add(new T.SphereGeometry(0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold, X / 2 + 11, 2.25, 2.2);
    scene.add(g);
    g.userData.top = Y;
    return g;
  }

  // ---------- the camera: keyframes around the anchor, a smooth spline through them ----------
  // a pose: {b: bearing (deg, 0 = from the north), d: horizontal distance, h: height, tx, ty, tz (the target), fov}
  function poseA(o) {
    const V = F.view || {}, tg = V.target || [0, 8, 0];
    return Object.assign({ b: V.bearing == null ? 20 : V.bearing, d: V.dist || 330, h: V.height || 150, tx: tg[0], ty: tg[1], tz: tg[2], fov: V.fov || 32 }, o || {});
  }
  function poseFrom(posXYZ, tgt, fov) {
    const dx = posXYZ[0] - tgt[0], dz = posXYZ[2] - tgt[2];
    return { b: (Math.atan2(dx, -dz) * 180) / Math.PI, d: Math.hypot(dx, dz), h: posXYZ[1], tx: tgt[0], ty: tgt[1], tz: tgt[2], fov: fov || 34 };
  }
  // an era's camera is one move, or (long films) a list of beats that share the era (`share`, 1 each by default):
  // the first beat starts from the anchor view, the next ones carry on from where the last one ended
  function eraKeys(e, i) {
    const C0 = e.cam || {};
    if (!Array.isArray(C0)) return moveKeys(e.t0, e.t1, C0, false);
    const w = C0.map((c) => c.share || 1), W = w.reduce((x, y) => x + y, 0) || 1, k = []; let u = 0;
    C0.forEach((c, j) => { const a0 = e.t0 + (u / W) * (e.t1 - e.t0); u += w[j]; k.push(...moveKeys(a0, e.t0 + (u / W) * (e.t1 - e.t0), c, j > 0)); });
    return k;
  }
  function moveKeys(t0, t1, C, cont) {
    const D = t1 - t0, a = poseA(), mv = C.move || (F.spin ? "still" : "anchor"), k = [];
    const at = (u, p) => k.push({ t: t0 + u * D, p: Object.assign({}, a, p) });
    const hold = C.hold == null ? (cont ? 0.08 : 0.3) : C.hold;
    if (mv === "intro") {
      at(0, { b: a.b + (C.turn || -14), d: a.d * (C.far || 2.6), h: a.h * (C.up || 3.4), ty: a.ty + 30 });
      at(C.land || 0.72, {});
      return k;
    }
    if (!cont) at(0, {});
    if (mv === "still") return k;   // 1.1: the view holds; the film's `spin` turns it, so nothing snaps back between eras
    if (mv === "anchor") { at(0.92, { d: a.d * 0.93, b: a.b + (C.turn || 4) }); return k; }
    if (!cont) at(hold, { b: a.b + (C.turn0 || 1.5) });
    const E = C.end || (mv === "glide" ? 0.82 : 0.74);   // when the move settles (after it, the camera flows back toward the next era's anchor view)
    if (mv === "orbit") { const deg = C.deg || 30; at(hold + (E - hold) * 0.5, { b: a.b + deg * 0.5, d: a.d * (C.dist || 0.92) }); at(E, { b: a.b + deg, d: a.d * (C.dist || 0.9) }); }
    else if (mv === "push") { at(E, { d: a.d * (C.dist || 0.55), h: a.h * (C.lift || 0.55), b: a.b + (C.turn || 8), ty: a.ty - 2 }); }
    else if (mv === "crane") { at(E, { d: a.d * (C.dist || 1.7), h: a.h * (C.up || 2.4), b: a.b + (C.turn || -6), tx: a.tx + (C.tx || 0), tz: a.tz + (C.tz || 0), ty: a.ty + (C.ty || 0), fov: C.fov || a.fov }); }
    else if (mv === "close") {
      const on = C.on || [0, 10, 0], d = C.dist || 70, h = C.h || 36, b = C.bearing == null ? a.b : C.bearing;
      at(hold + 0.18, { b, d: d * 1.4, h: h * 1.25, tx: on[0], ty: on[1], tz: on[2], fov: C.fov || 30 });
      at(E, { b: b + (C.deg || 18), d, h, tx: on[0], ty: on[1], tz: on[2], fov: C.fov || 30 });
    } else if (mv === "glide") {
      const P = C.path || [[-60, -120], [40, -60]], h = C.h || 12, look = C.look || [0, 12, 0];
      // heights are above the ground under the camera, so the glide clears the roofs wherever it starts
      const p0 = poseFrom([P[0][0], Land.height(P[0][0], P[0][1]) + h, P[0][1]], look, C.fov || 40), p1 = poseFrom([P[1][0], Land.height(P[1][0], P[1][1]) + h * (C.rise || 1.2), P[1][1]], look, C.fov || 40);
      at(hold + 0.14, p0); at(E, p1);
    } else if (mv === "reveal") {
      at(0.55, { d: a.d * (C.mid || 1.6), h: a.h * (C.midUp || 1.5), b: a.b + (C.turn || -10) * 0.5, tx: a.tx + (C.tx || 0) * 0.5, ty: a.ty + (C.ty || 0) * 0.5, tz: a.tz + (C.tz || 0) * 0.5 });
      at(1.0, { d: a.d * (C.dist || 3.2), h: a.h * (C.up || 2.3), b: a.b + (C.turn || -10), tx: a.tx + (C.tx || 0), ty: a.ty + (C.ty || 0), tz: a.tz + (C.tz || 0), fov: C.fov || a.fov });
    }
    return k;
  }
  function buildKeys() {
    keys = [];
    F.eras.forEach((e, i) => { for (const k of eraKeys(e, i)) { if (keys.length && k.t <= keys[keys.length - 1].t + 0.05) keys[keys.length - 1] = k; else keys.push(k); } });
    const last = keys[keys.length - 1];
    if (last.t < F.dur) keys.push({ t: F.dur + 0.5, p: Object.assign({}, last.p) });
  }
  const PK = ["b", "d", "h", "tx", "ty", "tz", "fov"];
  function poseAt(t) {
    let i = 0; while (i + 1 < keys.length - 1 && t >= keys[i + 1].t) i++;
    const k1 = keys[i], k2 = keys[Math.min(keys.length - 1, i + 1)], k0 = keys[Math.max(0, i - 1)], k3 = keys[Math.min(keys.length - 1, i + 2)];
    const u = clamp((t - k1.t) / Math.max(0.01, k2.t - k1.t), 0, 1), s = u * u * (3 - 2 * u) * 0.55 + u * 0.45;
    const o = {};
    for (const key of PK) {
      const p0 = k0.p[key], p1 = k1.p[key], p2 = k2.p[key], p3 = k3.p[key];
      // Catmull-Rom with tension 0.5 on the eased parameter; tangents scaled by segment length
      const m1 = (p2 - p0) * 0.5 * ((k2.t - k1.t) / Math.max(0.01, k2.t - k0.t)) * (k0 === k1 ? 0 : 1), m2 = (p3 - p1) * 0.5 * ((k2.t - k1.t) / Math.max(0.01, k3.t - k1.t)) * (k3 === k2 ? 0 : 1);
      const s2 = s * s, s3 = s2 * s;
      o[key] = (2 * s3 - 3 * s2 + 1) * p1 + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * p2 + (s3 - s2) * m2;
    }
    return F.spin ? spinPose(o, t) : o;
  }
  // 1.1 «spin»: the whole view turns slowly around the anchor from above, through the film, never rushing and never
  // snapping back. `spin` is degrees a second (+ clockwise seen from above, − the other way), or {rate, ease}, or
  // {sway: degrees to each side, period: seconds} to turn right and left. It eases in over the first `ease` seconds (3)
  // and out over the last ones, so the film starts and ends on a calm frame.
  function spinAngle(t) {
    const S = F.spin, D = F.dur, e = Math.min(D / 2, Math.max(0.5, (S && S.ease) || 3)), u = clamp(t, 0, D);
    const R = (x) => x * x * x - (x * x * x * x) / 2;   // the integral of smoothstep: the speed rises and falls smoothly
    const g = u <= e ? e * R(u / e) : u >= D - e ? D - e - e * R((D - u) / e) : e / 2 + (u - e);   // eased seconds
    if (S && S.sway) return S.sway * Math.sin((2 * Math.PI * g) / (S.period || 48));
    return (typeof S === "number" ? S : +((S && S.rate) || 0)) * g;
  }
  function spinPose(o, t) {
    const s = spinAngle(t); if (!s) return o;
    const A = (F.anchor && F.anchor.at) || [0, 0], r = (s * Math.PI) / 180, c = Math.cos(r), n = Math.sin(r);
    const dx = o.tx - A[0], dz = o.tz - A[1];   // the target turns around the anchor with the camera: the anchor keeps its place in the frame
    o.tx = A[0] + dx * c - dz * n; o.tz = A[1] + dx * n + dz * c; o.b += s;
    return o;
  }
  function placeCam(t) {
    const p = poseAt(t), b = (p.b * Math.PI) / 180;
    cam.position.set(p.tx + Math.sin(b) * p.d, Math.max(p.h, Land.height(p.tx + Math.sin(b) * p.d, p.tz - Math.cos(b) * p.d) + 6), p.tz - Math.cos(b) * p.d);
    cam.fov = p.fov; cam.near = clamp(Math.hypot(p.d, p.h) * 0.01, 0.5, 6); cam.far = 12000; cam.updateProjectionMatrix();
    cam.lookAt(p.tx, p.ty, p.tz);
    return p;
  }

  // ---------- particles: dust, the tawaf, cars at night ----------
  function soft() {
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.45, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }
  const PT_VS = `attribute float aSize; attribute float aAlpha; attribute vec3 aCol; varying float vA; varying vec3 vC; uniform float uScale; uniform float uMinPx;
    void main(){ vA = aAlpha; vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); float px = aSize * uScale / max(1.0, -mv.z); gl_PointSize = max(px, uMinPx); gl_Position = projectionMatrix * mv; }`;
  const PT_FS = `uniform sampler2D tex; uniform vec3 uTint; varying float vA; varying vec3 vC; void main(){ vec4 c = texture2D(tex, gl_PointCoord); gl_FragColor = vec4(vC * uTint, c.a * vA); }`;
  function points(n, blending) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aSize", new T.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute("aAlpha", new T.BufferAttribute(new Float32Array(n), 1)); g.setAttribute("aCol", new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const m = new T.ShaderMaterial({ vertexShader: PT_VS, fragmentShader: PT_FS, transparent: true, depthWrite: false, blending: blending || T.NormalBlending, uniforms: { tex: { value: soft() }, uScale: { value: 1080 / (2 * Math.tan((34 * Math.PI) / 360)) }, uMinPx: { value: 0 }, uTint: { value: new T.Color(1, 1, 1) } } });
    const p = new T.Points(g, m); p.frustumCulled = false; g.setDrawRange(0, 0); scene.add(p);
    return p;
  }
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function updateDust(t, L) {
    const D = Kit.dust, P = dustPts.geometry.attributes, max = P.aSize.count;
    let lo = 0, hi = D.length; while (lo < hi) { const m = (lo + hi) >> 1; if (D[m].t < t - 1.8) lo = m + 1; else hi = m; }
    let n = 0;
    const col = new T.Color(F.dustColor || "#b49a7c").multiply(new T.Color(1, 1, 1).lerp(L.sun, 0.35)).multiplyScalar(L.el < 0 ? 0.25 : 0.9);
    for (let i = lo; i < D.length && D[i].t <= t && n < max - 3; i++) {
      const d = D[i], age = t - d.t; if (age < 0 || age > 1.8) continue;
      for (let k = 0; k < 3 && n < max; k++, n++) {
        const a = hash(i * 3 + k) * 6.283, sp = 0.6 + hash(i * 7 + k) * 0.8, r = d.s * (0.3 + age * 0.9 * sp);
        P.position.setXYZ(n, d.x + Math.cos(a) * r * 0.6, d.y + 0.6 + age * 2.2 * sp + k * 0.8, d.z + Math.sin(a) * r * 0.6);
        P.aSize.setX(n, d.s * (1.6 + age * 2.4)); P.aAlpha.setX(n, 0.34 * Math.min(1, age / 0.12) * Math.pow(1 - age / 1.8, 1.6));
        P.aCol.setXYZ(n, col.r, col.g, col.b);
      }
    }
    dustPts.geometry.setDrawRange(0, n); P.position.needsUpdate = P.aSize.needsUpdate = P.aAlpha.needsUpdate = P.aCol.needsUpdate = true;
  }
  // the tawaf: tiny white particles turning slowly around the anchor, against the clock seen from above (abstract, never figures)
  function makeTawaf() {
    const n = 8000, p = points(n, T.NormalBlending), A2 = p.geometry.attributes;
    p.material.uniforms.uMinPx.value = 2.0;   // seen from far, the crowd still reads as a white swirl
    for (let i = 0; i < n; i++) { A2.aSize.setX(i, 0.36 + hash(i + 3) * 0.2); A2.aCol.setXYZ(i, 1, 1, 1); }
    p.userData.n = n; return p;
  }
  function updateTawaf(t, era, L) {
    const W = F.tawaf; if (!W) { tawaf.geometry.setDrawRange(0, 0); return; }
    let r0 = 0, r1 = 0, on = 0;
    for (const e of F.eras) if (t >= e.t0 - 0.5 && e.tawaf) { r0 = e.tawaf.r0 || 9.5; r1 = e.tawaf.r1 || 26; on = clamp((t - e.t0 + 0.5) / 2.5, 0, 1) * (e.tawaf.density || 1); }
    if (on <= 0) { tawaf.geometry.setDrawRange(0, 0); return; }
    const P = tawaf.geometry.attributes, n = Math.round(tawaf.userData.n * Math.min(1, on)), c = F.anchor.at || [0, 0], y0 = Land.height(c[0], c[1]);
    const glow = L.flood > 0.3 ? 1.45 : 1.08;
    for (let i = 0; i < n; i++) {
      const q = Math.pow(hash(i * 1.7), 0.8), r = r0 + (r1 - r0) * q, w = (W.speed || 0.55) / Math.sqrt(r), a = hash(i * 9.1) * 6.283 + w * t;
      // a rectangle-ish loop around the box near it, a circle further out
      P.position.setXYZ(i, c[0] + Math.cos(a) * r, y0 + 0.5 + hash(i * 3.3) * 0.3, c[1] - Math.sin(a) * r);
      // a few grey among the white: on white marble the crowd reads as a moving texture, not a flat white ring
      const g = hash(i * 5.3) < 0.28 ? glow * 0.58 : glow;
      P.aAlpha.setX(i, 0.95); P.aCol.setXYZ(i, g, g, g * 0.98);
    }
    tawaf.geometry.setDrawRange(0, n); P.position.needsUpdate = P.aAlpha.needsUpdate = P.aCol.needsUpdate = true;
  }
  // the pigeons: a small flock that circles and lands
  function makeBirds() {
    const g = new T.BufferGeometry(), v = [0, 0, -0.18, 0.05, 0, 0.12, -0.05, 0, 0.12, 0, 0.02, -0.05, 0.33, 0.0, 0.02, 0.0, 0.0, 0.1, 0, 0.02, -0.05, -0.33, 0.0, 0.02, 0.0, 0.0, 0.1];
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    const m = new T.MeshStandardMaterial({ color: new T.Color("#9aa0a8"), roughness: 0.8, side: T.DoubleSide });
    const n = 46, mesh = new T.InstancedMesh(g, m, n), ph = new Float32Array(n), fl = new Float32Array(n);
    g.setAttribute("aPh", new T.InstancedBufferAttribute(ph, 1)); g.setAttribute("aFl", new T.InstancedBufferAttribute(fl, 1));
    const ut = { value: 0 };
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = ut; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aPh; attribute float aFl; uniform float uT;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat fw = sin(uT * 34.0 + aPh * 6.283) * aFl; transformed.y += abs(transformed.x) * fw * 1.3;"); };
    mesh.castShadow = true; mesh.frustumCulled = false; mesh.userData = { ut, ph, fl, n }; scene.add(mesh);
    for (let i = 0; i < n; i++) { ph[i] = hash(i * 5.1); mesh.setColorAt(i, new T.Color(hash(i) < 0.2 ? "#d8d8d4" : "#8f959c")); }
    return mesh;
  }
  const BM = new T.Matrix4(), BQ = new T.Quaternion(), BE = new T.Euler(), BS = new T.Vector3(1.4, 1.4, 1.4);
  function updateBirds(t, era) {
    const ud = birds.userData, n = ud.n; ud.ut.value = t;
    const e = F.eras[era], B = e && e.pigeons; if (!B) { birds.visible = false; return; }
    birds.visible = true;
    const c = B.at || [22, 18], land = B.land || c, h = B.h || 26, R = B.r || 34, t0 = e.t0 + (B.from || 0.6) * (e.t1 - e.t0) * 0.1, fly = B.fly || 6.5;
    for (let i = 0; i < n; i++) {
      const lt = t - t0 - hash(i * 2.3) * 0.5, off = [(hash(i * 3.1) - 0.5) * 7, (hash(i * 4.7) - 0.5) * 4, (hash(i * 6.9) - 0.5) * 7];
      let x, y, z, yaw, flap;
      const gx = land[0] + (hash(i * 8.3) - 0.5) * 16, gz = land[1] + (hash(i * 9.7) - 0.5) * 12, gy = Land.height(gx, gz) + 0.15;
      if (lt < 0 || lt > fly) {
        // on the ground: wings folded, a little pecking
        x = gx; z = gz; y = gy; yaw = hash(i * 11.1) * 6.283 + Math.sin(t * 0.7 + i) * 0.4; flap = 0;
      } else {
        const u = lt / fly, up = Math.sin(Math.PI * clamp(u * 1.15, 0, 1)), a = (B.dir || 1) * (u * 6.283 * (B.laps || 1.15)) + hash(i) * 0.4;
        const cx = c[0] + Math.cos(a) * R, cz = c[1] - Math.sin(a) * R;
        const k0 = ss(u / 0.18), k1 = ss((u - 0.82) / 0.18);
        x = lerp(lerp(gx, cx + off[0], k0), gx, k1); z = lerp(lerp(gz, cz + off[2], k0), gz, k1); y = gy + (h + off[1]) * up;
        yaw = a + ((B.dir || 1) > 0 ? 0 : Math.PI); flap = 0.8 + 0.2 * Math.sin(lt * 3 + i);
      }
      BE.set(0, yaw, 0); BQ.setFromEuler(BE); BM.compose(new T.Vector3(x, y, z), BQ, BS); birds.setMatrixAt(i, BM); ud.fl[i] = flap;
    }
    birds.instanceMatrix.needsUpdate = true; birds.geometry.attributes.aFl.needsUpdate = true;
  }
  // cars at night: light streams along the roads (white one way, red the other)
  function makeCars() { const p = points(2400, T.AdditiveBlending); return p; }
  function updateCars(t, L) {
    const R = (F.roads || []).filter((r) => t > r.t0 + 1.5); if (!R.length || L.lit < 0.2) { carPts.geometry.setDrawRange(0, 0); return; }
    const P = carPts.geometry.attributes; let n = 0;
    for (let ri = 0; ri < R.length; ri++) {
      const r = R[ri], path = r.path, segs = []; let tot = 0;
      for (let i = 0; i + 1 < path.length; i++) { const l = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); segs.push(l); tot += l; }
      const count = Math.min(220, Math.round(tot / 9));
      for (let k = 0; k < count && n < 2390; k++, n++) {
        const dirn = k % 2 ? 1 : -1, s0 = hash(ri * 100 + k) * tot, s = (((s0 + dirn * t * (11 + hash(k) * 5)) % tot) + tot) % tot;
        let acc = 0, i = 0; while (i < segs.length - 1 && acc + segs[i] < s) { acc += segs[i]; i++; }
        const u = (s - acc) / segs[i], ax = path[i][0], az = path[i][1], bx = path[i + 1][0], bz = path[i + 1][1], nx = -(bz - az) / segs[i], nz = (bx - ax) / segs[i], side = dirn * (r.w || 18) * 0.22;
        const x = ax + (bx - ax) * u + nx * side, z = az + (bz - az) * u + nz * side;
        P.position.setXYZ(n, x, Land.height(x, z) + 1.0, z); P.aSize.setX(n, 2.2); P.aAlpha.setX(n, L.lit * 0.9);
        if (dirn > 0) P.aCol.setXYZ(n, 1.6, 1.45, 1.2); else P.aCol.setXYZ(n, 1.6, 0.25, 0.15);
      }
    }
    carPts.geometry.setDrawRange(0, n); P.position.needsUpdate = P.aSize.needsUpdate = P.aAlpha.needsUpdate = P.aCol.needsUpdate = true;
  }

  // ---------- mount ----------
  function mount(gl, capCanvas) {
    F = window.FILM; glCv = gl; capCv = capCanvas; cap = capCanvas.getContext("2d");
    Engine.init(gl, { quality: F.quality });
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(32, 1920 / 1080, 1, 12000);
    Land.init(scene, F.land);
    Kit.init(scene);
    Kit.keep(F.keep || []);
    const ax = (F.anchor && F.anchor.at) || [0, 0];
    if (F.anchor && F.anchor.type === "kaaba") anchorObj = kaaba(ax);
    const wordAt = (w) => { if (!F.words) return null; const n = (s) => String(s).replace(/[ً-ْٰـ]/g, "").replace(/[إأآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه"); for (const x of F.words) if (n(x.w).includes(n(w))) return x.t0; return null; };
    F.roads = [];
    F.eras.forEach((e, i) => {
      // the era's stagger: the nearest item rises first, the farthest about `spread` seconds later
      const ctx = { t: e.t0, ax: ax[0], az: ax[1], dmin: e.reachFrom || 0, dmax: e.reach || 900, spread: e.spread || 2.4, wordAt: (w) => { const words = (F.words || []).filter((x) => x.t0 >= e.t0 - 0.5 && x.t0 <= e.t1 + 0.5); const n = (s) => String(s).replace(/[ً-ْٰـ]/g, ""); for (const x of words) if (n(x.w).includes(n(w))) return x.t0; return wordAt(w); } };
      if (e.remove && e.remove.length) Kit.remove(e.remove, Object.assign({ era: i }, ctx));
      for (const d of e.build || []) { Kit.make(d, i, ctx); if (d.kind === "road") F.roads.push({ path: d.path, w: d.w, t0: e.t0 + (d.delay || 0.3) }); }
    });
    const info = Kit.finalize();
    window.__cityInfo = info;
    dustPts = points(3600); tawaf = makeTawaf(); birds = makeBirds(); carPts = makeCars();
    buildKeys();
  }

  function eraAt(t) { let i = 0; for (let k = 0; k < F.eras.length; k++) if (t >= F.eras[k].t0 - 1e-6) i = k; return i; }
  function lightAt(t, i) {
    const e = F.eras[i], prev = i > 0 ? F.eras[i - 1] : e, LT = e.lightTime || 2.2;
    const lp = e.lightFrom || prev.light, k = i > 0 || e.lightFrom ? ss((t - e.t0 + 0.3) / LT) : 1;
    // an era may move its light as it goes (`lightTo`): the time of day passes
    if (e.lightTo) { const u = ss((t - e.t0 - LT) / Math.max(0.5, e.t1 - e.t0 - LT)); if (t > e.t0 + LT) return Land.light(e.light, e.lightTo, u); }
    return Land.light(lp, e.light, k);
  }

  function renderAt(t) {
    if (!F) return;
    const i = eraAt(t), e = F.eras[i], L = lightAt(t, i);
    Kit.U.lit.value = L.lit; Kit.U.flood.value = L.flood;
    Kit.update(t);
    updateDust(t, L); updateTawaf(t, i, L); updateBirds(t, i); updateCars(t, L);
    Land.drift(t * 0.004);
    const p = placeCam(t), tgt = new T.Vector3(p.tx, p.ty, p.tz), dist = cam.position.distanceTo(tgt);
    Land.follow(tgt, Math.max(160, dist * 1.05), cam.position);
    const ptScale = 1080 / (2 * Math.tan((cam.fov * Math.PI) / 360));
    for (const q of [dustPts, tawaf, carPts]) q.material.uniforms.uScale.value = ptScale;
    const V = F.look || {};
    Engine.draw(scene, cam, {
      focus: dist, aperK: (V.dof == null ? 1 : V.dof) * (e.cam && e.cam.dof != null ? e.cam.dof : 9), maxPx: 12,
      haze: { col: L.haze, sun: L.hazeSun, dir: L.skyDir, dens: L.dens * (V.haze == null ? 1 : V.haze), y0: 0, h: 130, max: 0.82 },
      ao: V.ao == null ? 0.85 : V.ao, aoRadius: 3.5, bloom: L.flood > 0.2 ? [0.5, 0.42] : [0.35, 0.25], thr: L.flood > 0.2 ? 1.0 : 1.4,
      exposure: L.exposure, tint: L.tint, lift: L.lift, sat: L.sat, contrast: L.contrast, shadowTint: L.shadowTint, vign: 0.24, grain: 0.016, seed: (t * 30) % 97,
    });
    overlayYear(t, i);
  }

  // ---------- the year counter and the era card ----------
  function fit(c, text, font, size, maxW) { let s = size; c.font = font.replace("SIZE", s); while (c.measureText(text).width > maxW && s > 20) { s -= 2; c.font = font.replace("SIZE", s); } return s; }
  function overlayYear(t, i) {
    const c = cap; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1920, 1080);
    if (F.noText) return;
    const e = F.eras[i], prev = i > 0 ? F.eras[i - 1] : null;
    // `counterAt`: the counter lands that many seconds into the era (the first era: once the town is up)
    const c0 = e.counterAt || 0, ca = c0 ? ss((t - e.t0 - c0) / 0.6) : 1, dy = (1 - ca) * -16;
    if (ca <= 0) return;
    c.globalAlpha = ca;
    // the counter rolls from the year before to this era's year
    const roll = prev ? ss((t - e.t0 + 0.25) / 1.3) : 1;
    // Hijri large and Gregorian small; a place with no Hijri years shows the Gregorian alone (BC as «قبل الميلاد»)
    const hy = e.h != null ? Math.round(lerp(prev && prev.h != null ? prev.h : e.h, e.h, roll)) : null;
    const gy = e.m != null ? Math.round(lerp(prev && prev.m != null ? prev.m : e.m, e.m, roll)) : null;
    const yM = (y) => (y < 0 ? AR(-y) + " قبل الميلاد" : AR(y) + " م");
    const g = c.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, "rgba(10,8,6,0.42)"); g.addColorStop(1, "rgba(10,8,6,0)"); c.fillStyle = g; c.fillRect(0, 0, 1920, 260);
    c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.shadowColor = "rgba(0,0,0,0.55)"; c.shadowBlur = 18; c.shadowOffsetY = 3;
    const big = e.hLabel || (hy != null ? AR(hy) + " هـ" : gy != null ? yM(gy) : "");
    c.font = '800 96px "Kufam"'; c.fillStyle = "#ffffff"; c.fillText(big, 960, 126 + dy);
    const small = e.mLabel || (hy != null && gy != null ? yM(gy) : "");
    c.font = '600 40px "Kufam"'; c.fillStyle = "rgba(255,255,255,0.86)"; c.fillText(small, 960, 182 + dy);
    // the era card: the era's short title under a thin gold line, on each change
    const age = t - e.t0 - c0, a = clamp((age - 0.3) / 0.45, 0, 1) * (1 - clamp((age - (e.cardHold || 4.2)) / 0.6, 0, 1));
    if (a > 0 && e.title) {
      c.globalAlpha = a * ca; c.shadowBlur = 0; c.shadowOffsetY = 0;
      const lw = 140 * ss(a); c.fillStyle = "#d9b25e"; c.fillRect(960 - lw / 2, 204, lw, 3);
      const s = fit(c, e.title, '700 SIZEpx "Amiri"', 50, 1300);
      c.font = `700 ${s}px "Amiri"`; const tw = c.measureText(e.title).width, padX = 34, bh = 70, by = 222 + (1 - ss(a)) * 10;
      c.fillStyle = "rgba(12,10,8,0.46)"; c.beginPath(); c.roundRect(960 - tw / 2 - padX, by, tw + padX * 2, bh, 35); c.fill();
      c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 8; c.fillStyle = "#fff8ea"; c.textBaseline = "middle"; c.fillText(e.title, 960, by + bh / 2 + 4);
    }
    c.globalAlpha = 1; c.shadowBlur = 0; c.shadowOffsetY = 0;
  }

  // storyboard labels and stills: drawn over a rendered frame in place of the counter
  function overlay(en) {
    const c = cap;
    if (en.label) {
      c.shadowBlur = 0; c.fillStyle = "rgba(14,11,9,0.78)"; c.beginPath(); c.roundRect(60, 930, 1800, 110, 30); c.fill();
      const s = fit(c, en.label, '700 SIZEpx "Amiri"', 54, 1700); c.font = `700 ${s}px "Amiri"`; c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ffffff"; c.fillText(en.label, 960, 988);
    }
  }
  // the thumbnail: «زمان» beside «اليوم», each half a frame of the film itself
  function thumb(spec) {
    const off = document.createElement("canvas"); off.width = 1920; off.height = 1080; const o = off.getContext("2d");
    const sides = [[spec.left, 0], [spec.right, 960]];
    for (const [tt, x0] of sides) { F.noText = true; renderAt(tt); F.noText = false; o.drawImage(glCv, (spec.crop || 480), 0, 960, 1080, x0, 0, 960, 1080); }
    const c = cap; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1920, 1080); c.drawImage(off, 0, 0);
    c.fillStyle = "#ffffff"; c.fillRect(957, 0, 6, 1080);
    const labels = spec.labels || ["زمان", "اليوم"];
    c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "middle";
    // RTL reading: the past on the right? No: the eye reads the picture left to right as then and now, labels follow the pictures
    // Amiri, not Kufam: Kufam's heavy final «ن» reads as «ر» with a dot («زمار»), Amiri's never does (11-30)
    [[labels[0], 480], [labels[1], 1440]].forEach(([w, x]) => {
      c.save(); c.font = '700 190px "Amiri"'; c.lineJoin = "round";
      c.shadowColor = "rgba(0,0,0,0.75)"; c.shadowBlur = 24; c.shadowOffsetY = 4;
      c.lineWidth = 16; c.strokeStyle = "rgba(10,8,6,0.85)"; c.strokeText(w, x, 150);
      c.shadowColor = "transparent"; c.fillStyle = w === labels[1] ? "#ffd56a" : "#ffffff"; c.fillText(w, x, 150); c.restore();
    });
    if (spec.title) { const s = fit(c, spec.title, '900 SIZEpx "Kufam"', 92, 1700); c.font = `900 ${s}px "Kufam"`; c.lineWidth = 20; c.strokeStyle = "rgba(10,8,6,0.85)"; c.strokeText(spec.title, 960, 960); c.fillStyle = "#ffffff"; c.fillText(spec.title, 960, 960); }
    glCv.style.visibility = "hidden";
  }

  window.Film = { mount, renderAt, overlay, thumb, get scene() { return scene; }, get camera() { return cam; }, poseAt, eraAt };
})();
/* English footer: the film runtime of «مدن خام»: the anchor (the Kaaba drawn simply and with care, or any landmark),
 * the eras built from the plan and timed on their words, the camera (1.1: `spin` turns the whole view slowly around the
 * anchor through the film, eras `still`; 1.0's moves return to the anchor view at each era's start: intro, anchor,
 * orbit, push, crane, close, glide, reveal), dust where houses rise, the tawaf as tiny white
 * particles, a flock of pigeons, car lights at night, the year counter (Hijri large, Gregorian small) and the era card. */
