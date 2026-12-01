/* «مدن خام» — the building kit. Every building is a set of parts drawn with instancing (thousands of houses in a
 * few draw calls). An item rises out of the ground at its time (a stagger from the anchor outwards, with a little dust)
 * and sinks away when history replaces it. The frame is a pure function of time: Kit.update(t) sets every part.
 *   Kit.init(scene)                 the shared materials (windows by night, floodlights)
 *   Kit.make(def, era, ctx)         one plan entry -> items (house districts, walls, arcades, domes, minarets, towers...)
 *   Kit.finalize()                  clears and removals, then the instanced pools
 *   Kit.update(t)                   rise / sink every item for the time t
 *   Kit.U                           shared uniforms: lit (windows), flood (floodlights), lamp colour
 *   Kit.dust                        puffs [{x, y, z, t, s}] for the film's dust
 */
(function () {
  "use strict";
  const T = THREE;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rng = (seed) => Land.rng(seed);
  const H = (x, z) => Land.height(x, z);
  const U = { lit: { value: 0 }, flood: { value: 0 }, floodCol: { value: new T.Color(1.0, 0.93, 0.82) }, lamp: { value: new T.Color(1.0, 0.72, 0.4) }, time: { value: 0 } };
  let scene;
  const items = [], byId = {}, POOLS = {}, MATS = {}, dust = [];
  let removals = [];

  // ---------- geometry ----------
  const unitBox = () => { const g = new T.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; };
  const hemi = () => new T.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const cyl = (seg, top) => { const g = new T.CylinderGeometry(top == null ? 1 : top, 1, 1, seg || 18, 1, false); g.translate(0, 0.5, 0); return g; };
  const cone = (seg) => { const g = new T.ConeGeometry(1, 1, seg || 16, 1, false); g.translate(0, 0.5, 0); return g; };
  function archPanel(pointed) {
    // a wall panel 1 wide (x -0.5..0.5), 1 high (y 0..1), 1 deep (z -0.5..0.5) with an arch opening from the floor
    const s = new T.Shape(), hw = 0.33, sp = pointed ? 0.5 : 0.56;
    s.moveTo(-0.5, 0); s.lineTo(-hw, 0); s.lineTo(-hw, sp);
    if (pointed) { s.quadraticCurveTo(-hw, sp + hw * 0.95, 0, sp + hw * 1.32); s.quadraticCurveTo(hw, sp + hw * 0.95, hw, sp); }
    else s.absarc(0, sp, hw, Math.PI, 0, true);
    s.lineTo(hw, 0); s.lineTo(0.5, 0); s.lineTo(0.5, 1); s.lineTo(-0.5, 1); s.lineTo(-0.5, 0);
    const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -0.5); return g;
  }
  function palmGeo() {
    // a date palm 10 m tall: a leaning trunk and twelve fronds (vertex colours)
    const parts = [], col = [];
    const trunk = new T.CylinderGeometry(0.2, 0.3, 9.4, 7, 6); trunk.translate(0, 4.7, 0);
    const tp = trunk.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); tp.setX(i, tp.getX(i) + Math.pow(y / 9.4, 2) * 0.9); }
    parts.push(trunk); col.push(new T.Color("#7a5a3c"));
    for (let f = 0; f < 12; f++) {
      const a = (f / 12) * Math.PI * 2 + (f % 2) * 0.2, L = 3.6 + (f % 3) * 0.5, g = new T.PlaneGeometry(L, 0.75, 6, 1);
      g.translate(L / 2, 0, 0);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = x / L; p.setY(i, p.getY(i) * (1 - u * 0.75)); p.setZ(i, -Math.pow(u, 1.7) * 2.1 + u * 0.7); }
      g.rotateX(-Math.PI / 2 + 0.3); g.rotateY(a); g.translate(0.9, 9.3, 0);
      parts.push(g); col.push(new T.Color(f % 3 ? "#5f7a3a" : "#6f8a45"));
    }
    const merged = mergeGeos(parts, col);
    return merged;
  }
  // a parapet: a square frame of four thin walls (unit size, open in the middle)
  function rimGeo() {
    const t = 0.05, gs = [];
    for (const [x, z, w, d] of [[0, -0.5 + t / 2, 1, t], [0, 0.5 - t / 2, 1, t], [-0.5 + t / 2, 0, t, 1 - 2 * t], [0.5 - t / 2, 0, t, 1 - 2 * t]]) { const g = new T.BoxGeometry(w, 1, d); g.translate(x, 0.5, z); gs.push(g); }
    return mergeGeos(gs, gs.map(() => new T.Color(1, 1, 1)));
  }
  function birdless() { return new T.BoxGeometry(1, 1, 1); }
  function mergeGeos(geos, cols) {
    let n = 0; for (const g of geos) n += (g.index ? g.toNonIndexed() : g).attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
    geos.forEach((g0, k) => {
      const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals();
      const p = g.attributes.position, q = g.attributes.normal, c = cols[k];
      for (let i = 0; i < p.count; i++, o++) { pos[o * 3] = p.getX(i); pos[o * 3 + 1] = p.getY(i); pos[o * 3 + 2] = p.getZ(i); nor[o * 3] = q.getX(i); nor[o * 3 + 1] = q.getY(i); nor[o * 3 + 2] = q.getZ(i); col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b; }
    });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3));
    return g;
  }

  // ---------- materials: windows, rawashin slats, floodlights at night ----------
  const HASH = "float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n";
  const DECL_V = "attribute vec3 aSize; attribute vec4 aInfo; varying vec3 vLoc; varying vec3 vNrmL; varying vec3 vSz; varying vec4 vInf;\n";
  const DECL_F = "uniform float uLit; uniform float uFlood; uniform vec3 uFloodCol; uniform vec3 uLamp; varying vec3 vLoc; varying vec3 vNrmL; varying vec3 vSz; varying vec4 vInf; float kWin; float kLit; vec3 kWinCol;\n";
  const WALL = `
    kWin = 0.0; kLit = 0.0; kWinCol = vec3(0.05, 0.045, 0.042);
    {
      float style = floor(vInf.x + 0.5), seed = vInf.y;
      vec3 m = vLoc * vSz;
      if (vNrmL.y > 0.5) {
        float ex = (0.5 - abs(vLoc.x)) * vSz.x, ez = (0.5 - abs(vLoc.z)) * vSz.z, e = min(ex, ez);
        float rim = 1.0 - step(style == 2.0 ? 0.7 : 0.4, e);
        float rt = style == 2.0 ? 0.78 : style == 4.0 ? 0.97 : style == 1.0 ? 0.88 : 0.93;
        diffuseColor.rgb *= mix(rt, 1.06, rim);
        if (style == 2.0) { vec2 g = floor(vec2(ex, ez) / 4.0); diffuseColor.rgb *= 0.94 + 0.08 * h21(g + seed); }
      } else if (vNrmL.y > -0.5) {
        vec2 fc; float fw, fid;
        if (abs(vNrmL.x) > 0.5) { fc = vec2(m.z * sign(vNrmL.x), m.y); fw = vSz.z; fid = 1.0 + sign(vNrmL.x); }
        else { fc = vec2(-m.x * sign(vNrmL.z), m.y); fw = vSz.x; fid = 5.0 + sign(vNrmL.z); }
        float Ht = vSz.y, gx = fc.x + fw * 0.5, base = vInf.w < 0.0 ? 0.0 : 0.0;
        if (style == 1.0 || style == 3.0) {
          float fh = style == 3.0 ? 3.3 : 3.0;
          float fl = floor(fc.y / fh), vy = fc.y - fl * fh;
          float n = max(1.0, floor(fw / 3.1)), cw = fw / n, cx = floor(gx / cw), ux = gx - (cx + 0.5) * cw;
          float r = h21(vec2(cx * 1.7 + fid * 13.1, fl * 3.3 + seed * 41.0));
          float ww = style == 3.0 ? 0.42 : 0.4, wh = style == 3.0 ? 0.62 : 0.48;
          float inW = step(abs(ux), ww) * step(abs(vy - 1.8), wh) * step(r, style == 3.0 ? 0.6 : 0.8) * step(fc.y, Ht - 0.8);
          float door = step(fl, 0.0) * step(abs(ux), 0.55) * step(vy, 2.1) * step(abs(cx - floor(n * 0.5)), 0.1) * step(h21(vec2(fid, seed * 7.0)), 0.45);
          kWin = max(inW, door);
          kLit = inW * step(h21(vec2(cx + fid * 3.0, fl + seed * 17.0)), 0.5);
          diffuseColor.rgb *= mix(0.84, 1.0, smoothstep(0.0, 1.6, fc.y)) * (0.96 + 0.06 * h21(vec2(floor(fc.x * 0.8), floor(fc.y * 0.8)) + seed));
          diffuseColor.rgb *= 1.0 - 0.1 * step(Ht - 0.55, fc.y);
        } else if (style == 2.0) {
          float fh = 3.4, fl = floor(fc.y / fh), vy = fc.y - fl * fh;
          float cw = 2.6, cx = floor(gx / cw), ux = mod(gx, cw) - cw * 0.5;
          float top = floor((Ht - 1.2) / fh);
          float inW = step(abs(ux), 0.72) * step(0.7, vy) * step(vy, 2.6) * step(fl, top - 1.0) * step(gx, fw - 0.7) * step(0.7, gx);
          float r = h21(vec2(floor(cx / 3.0) + fid * 31.0, fl + seed * 7.0));   // lit in runs of three rooms: calmer from far
          kWin = inW;
          kWinCol = mix(vec3(0.07, 0.09, 0.12), vec3(0.2, 0.25, 0.31), h21(vec2(cx * 0.3 + seed, fl * 0.7)));
          // at night about half the rooms are lit, each a little brighter or dimmer than the next
          kLit = inW * step(r, vInf.z * 0.6) * (0.55 + 0.45 * h21(vec2(floor(cx / 3.0) * 2.1 + seed, fl * 1.3 + fid)));
          diffuseColor.rgb *= 1.0 - 0.08 * step(abs(vy - 0.2), 0.2);
        } else if (style == 4.0) {
          float rows = max(1.0, floor((Ht - 1.2) / 8.5)), fh = (Ht - 1.2) / rows;
          float fl = floor(fc.y / fh), vy = fc.y - fl * fh;
          float n = max(1.0, floor(fw / 6.5)), cw = fw / n, cx = floor(gx / cw), ux = gx - (cx + 0.5) * cw;
          float aw = cw * 0.29, top = fh * 0.6;
          float ins = vy < top ? step(abs(ux), aw) : step(length(vec2(ux, vy - top)), aw);
          ins *= step(0.6, vy) * step(fl, rows - 1.0) * step(fc.y, Ht - 1.2);
          kWin = ins; kWinCol = vec3(0.17, 0.15, 0.135); kLit = ins;
          diffuseColor.rgb *= 1.0 - 0.13 * step(abs(vy - fh + 0.3), 0.16);
          diffuseColor.rgb *= 1.0 - 0.1 * step(Ht - 1.0, fc.y);
        } else if (style == 5.0) {
          float n = max(1.0, floor(fw / 3.6)), cw = fw / n, cx = floor(gx / cw), ux = gx - (cx + 0.5) * cw;
          float shop = step(abs(ux), cw * 0.36) * step(fc.y, 2.4);
          float up = step(abs(ux), 0.35) * step(abs(fc.y - 4.6), 0.4) * step(h21(vec2(cx, seed)), 0.6);
          kWin = max(shop, up); kLit = shop;
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, kWinCol, kWin);
      }
    }`;
  const WOOD = `
    {
      float sl = abs(vNrmL.x) > 0.5 ? vLoc.z * vSz.z : vLoc.x * vSz.x;
      diffuseColor.rgb *= mix(0.74, 1.0, step(0.38, fract(sl / 0.15)));
      diffuseColor.rgb *= 1.0 - 0.28 * step(fract(vLoc.y * vSz.y / 0.75), 0.14);
      diffuseColor.rgb *= 1.0 - 0.2 * step(0.92, vLoc.y);
    }`;
  const PLAIN = "diffuseColor.rgb *= mix(0.9, 1.0, smoothstep(0.0, 0.2, vLoc.y));";
  const EMIT = {
    wall: "totalEmissiveRadiance += kLit * kWin * uLamp * uLit * 1.9 + kLit * kWin * step(3.5, vInf.x) * step(vInf.x, 4.5) * uFloodCol * uFlood * 1.8 + diffuseColor.rgb * uFloodCol * uFlood * max(vInf.w, 0.0) * 0.5;",
    wood: "totalEmissiveRadiance += diffuseColor.rgb * uFloodCol * uFlood * max(vInf.w, 0.0) * 0.7;",
    plain: "totalEmissiveRadiance += diffuseColor.rgb * uFloodCol * uFlood * max(vInf.w, 0.0) * 0.5;",
    lamp: "totalEmissiveRadiance += uLamp * uLit * 9.0 * max(vInf.w, 0.3);",
    glow: "totalEmissiveRadiance += diffuseColor.rgb * (uFlood * 3.2 * max(vInf.w, 0.0) + 0.0);",
  };
  function inject(mat, kind) {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uLit: U.lit, uFlood: U.flood, uFloodCol: U.floodCol, uLamp: U.lamp });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + DECL_V)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLoc = position; vNrmL = normal; vSz = aSize; vInf = aInfo;");
      const col = kind === "wall" ? WALL : kind === "wood" ? WOOD : kind === "lamp" || kind === "glow" ? "" : PLAIN;
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + DECL_F + HASH)
        .replace("#include <color_fragment>", "#include <color_fragment>\n" + col)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + (EMIT[kind] || EMIT.plain));
    };
    mat.customProgramCacheKey = () => "khaam-cities-" + kind;
    return mat;
  }
  function makeMats() {
    MATS.wall = inject(new T.MeshStandardMaterial({ roughness: 0.9, metalness: 0 }), "wall");
    MATS.plain = inject(new T.MeshStandardMaterial({ roughness: 0.82, metalness: 0 }), "plain");
    MATS.dome = inject(new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0.02 }), "plain");
    MATS.wood = inject(new T.MeshStandardMaterial({ roughness: 0.78, metalness: 0 }), "wood");
    MATS.gold = inject(new T.MeshStandardMaterial({ roughness: 0.3, metalness: 0.55, emissive: new T.Color("#2a1a04") }), "plain");
    MATS.palm = inject(new T.MeshStandardMaterial({ roughness: 0.9, metalness: 0, vertexColors: true, side: T.DoubleSide }), "plain");
    MATS.lamp = inject(new T.MeshStandardMaterial({ roughness: 1, metalness: 0, color: new T.Color("#3a3530") }), "lamp");
    MATS.glow = inject(new T.MeshStandardMaterial({ roughness: 0.5, metalness: 0 }), "glow");
  }
  const POOL_DEF = {
    box: [unitBox, "wall"], slab: [unitBox, "plain"], wood: [unitBox, "wood"], arch: [() => archPanel(false), "plain"], parch: [() => archPanel(true), "plain"],
    rim: [rimGeo, "plain"], dome: [hemi, "dome"], cyl: [() => cyl(18), "plain"], oct: [() => cyl(8), "plain"], taper: [() => cyl(8, 0.72), "plain"], cone: [() => cone(16), "dome"], cone8: [() => cone(8), "plain"],
    gold: [unitBox, "gold"], goldc: [() => cone(12), "gold"], golds: [() => new T.SphereGeometry(1, 12, 8), "gold"],
    palm: [palmGeo, "palm"], lamp: [() => new T.SphereGeometry(1, 8, 6), "lamp"], disc: [() => { const g = new T.CircleGeometry(1, 40); g.rotateY(Math.PI / 2); return g; }, "glow"],
    ring: [() => { const g = new T.RingGeometry(0.86, 1, 48); g.rotateY(Math.PI / 2); return g; }, "glow"],
  };

  // ---------- items and parts ----------
  const tm = new T.Matrix4(), tq = new T.Quaternion(), tv = new T.Vector3(), ts = new T.Vector3(), YA = new T.Vector3(0, 1, 0);
  function L(x, y, z, sx, sy, sz, ry) { tq.setFromAxisAngle(YA, ry || 0); return new T.Matrix4().compose(new T.Vector3(x, y, z), tq.clone(), new T.Vector3(sx, sy, sz)); }
  function item(o) {
    const it = Object.assign({ parts: [], meshes: [], t0: 0, d0: 0.6, t1: Infinity, d1: 0.55, k: -1, x: 0, y: 0, z: 0, rot: 0, era: 0, dust: 0 }, o);
    items.push(it); if (it.id) (byId[it.id] = byId[it.id] || []).push(it);
    return it;
  }
  // part: pool, local matrix, colour, size (metres, for windows), info [style, seed, lit fraction, flood]
  function part(it, pool, m, color, size, info) { it.parts.push({ pool, m, c: new T.Color(color || "#ffffff"), s: size || [1, 1, 1], f: info || [0, 0, 0, 0] }); }
  const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
  const jit = (r, a, b) => a + (b - a) * r();

  // ---------- areas and keep-out zones ----------
  function inRect(R, x, z, m) { m = m || 0; return x >= R[0] - m && x <= R[2] + m && z >= R[1] - m && z <= R[3] + m; }
  function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) c = !c; } return c; }
  function segDist(P, x, z) { let best = 1e9; for (let i = 0; i + 1 < P.length; i++) { const ax = P[i][0], az = P[i][1], vx = P[i + 1][0] - ax, vz = P[i + 1][1] - az, l2 = vx * vx + vz * vz || 1, t = clamp(((x - ax) * vx + (z - az) * vz) / l2, 0, 1); best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return best; }
  function inArea(A, x, z, m) {
    if (!A) return true; m = m || 0;
    if (A.rect) return inRect(A.rect, x, z, m);
    if (A.ring) { const c = A.center || [0, 0], d = Math.hypot(x - c[0], z - c[1]); return d >= A.ring[0] - m && d <= A.ring[1] + m; }
    if (A.circle) return Math.hypot(x - A.circle[0], z - A.circle[1]) <= A.circle[2] + m;
    if (A.poly) return inPoly(A.poly, x, z);
    if (A.path) return segDist(A.path, x, z) <= (A.w || 20) / 2 + m;
    if (A.any) return A.any.some((a) => inArea(a, x, z, m));
    return true;
  }
  let KEEP = [];   // keep-out zones that no district may build in (plan: "keep"), each with an era range
  function kept(x, z, era, m) { for (const k of KEEP) if (era >= (k.from || 0) && era <= (k.to == null ? 99 : k.to) && inArea(k, x, z, m || 0)) return true; return false; }

  // a spatial grid of standing items, to clear what history replaced and to fill only empty ground
  const CELL = 24; let GRID = new Map();
  const gkey = (x, z) => Math.floor(x / CELL) + "," + Math.floor(z / CELL);
  function gadd(it) { const k = gkey(it.x, it.z); if (!GRID.has(k)) GRID.set(k, []); GRID.get(k).push(it); }
  function near(x, z, r) { const out = [], c0 = Math.floor((x - r) / CELL), c1 = Math.floor((x + r) / CELL), d0 = Math.floor((z - r) / CELL), d1 = Math.floor((z + r) / CELL); for (let i = c0; i <= c1; i++) for (let j = d0; j <= d1; j++) { const a = GRID.get(i + "," + j); if (a) out.push(...a); } return out; }
  function occupied(x, z, r, era) { for (const it of near(x, z, r + 14)) { if (it.era >= era || it.t1 !== Infinity || it.floor) continue; if (Math.abs(it.x - x) < (it.r || 4) + r && Math.abs(it.z - z) < (it.r || 4) + r) return true; } return false; }

  // ---------- timing: a stagger from the anchor outwards ----------
  function stagger(ctx, x, z, spread) {
    const d = Math.hypot(x - ctx.ax, z - ctx.az), u = clamp((d - ctx.dmin) / Math.max(1, ctx.dmax - ctx.dmin), 0, 1);
    return ctx.t + 0.25 + u * (spread == null ? ctx.spread : spread);
  }

  // ---------- builders ----------
  const STYLE = {
    mud: { w: [6, 10], d: [6, 10], f: [1, 2], fh: 3.0, win: 1, colors: ["#a58a6e", "#b09379", "#987f66", "#bb9e82", "#ae9074"] },
    stone: { w: [6, 10], d: [6, 10], f: [1, 2], fh: 3.0, win: 1, colors: ["#a8927a", "#b59d82", "#9c8670", "#c0a98d", "#ad9479", "#93806c", "#bfae96"] },
    hejazi: { w: [7, 11], d: [8, 12], f: [3, 5], fh: 3.3, win: 3, colors: ["#e6ddcc", "#ddd2bf", "#d4c6af", "#ece4d6", "#c9b9a0", "#d9cbb4"], wood: ["#7a4b27", "#6b4224", "#8a5a33", "#5e3b20", "#74512f"] },
    courtyard: { w: [12, 18], d: [12, 18], f: [1, 2], fh: 3.2, win: 1, colors: ["#c9ad86", "#bfa17a", "#d2b892", "#b99a74"] },
    modern: { w: [14, 24], d: [14, 22], f: [4, 10], fh: 3.4, win: 2, colors: ["#d8d2c8", "#cfc6b8", "#e4ddd2", "#bdb5aa", "#c9bba6", "#d1c9bd"] },
    towers: { w: [22, 38], d: [22, 34], f: [14, 40], fh: 3.4, win: 2, colors: ["#d9d4cc", "#c8c2b8", "#b7b2ab", "#e0dbd3", "#cfc8bc"] },
    villas: { w: [12, 18], d: [12, 18], f: [2, 3], fh: 3.4, win: 2, colors: ["#e7e0d4", "#ddd4c5", "#efe9df"] },
  };
  // colour families a district can mix (`tones: {mud: 0.6, stone: 0.3, white: 0.1}`)
  const TONES = {
    mud: ["#a58a6e", "#b09379", "#987f66", "#bb9e82"],
    stone: ["#9b9081", "#a69a88", "#8d8375", "#b0a594"],
    white: ["#e2dacb", "#d8cebd", "#e9e2d5", "#cfc4b1"],
    sand: ["#c9b08c", "#bfa47f", "#d2bb98"],
  };
  function toneColor(r, tones) {
    if (Array.isArray(tones)) return pick(r, tones);
    let tot = 0; for (const k in tones) tot += tones[k];
    let u = r() * tot; for (const k in tones) { u -= tones[k]; if (u <= 0) return pick(r, TONES[k] || TONES.mud); }
    return pick(r, TONES.mud);
  }
  function house(ctx, x, z, w, d, rot, st, r, o) {
    o = o || {};
    const S = STYLE[st] || STYLE.mud, floors = Math.round(jit(r, (o.floors || S.f)[0], (o.floors || S.f)[1] + 0.999) - 0.5) || 1;
    const c = Math.cos(rot), s = Math.sin(rot), hs = [];
    for (const [px, pz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) hs.push(H(x + px * c + pz * s, z - px * s + pz * c));
    const lo = Math.min(...hs), hi = Math.max(...hs), y = lo - 1.2, h = floors * S.fh + 0.7 + (hi - lo) + 1.2;
    const it = item({ id: o.id, kind: "house", era: ctx.era, x, z, y, rot, r: Math.max(w, d) / 2, t0: stagger(ctx, x, z) + r() * 0.18, d0: 0.5 + r() * 0.2, dust: 1, clearMine: !!o.clear, st });
    const color = o.color || (o.tones ? toneColor(r, o.tones) : pick(r, S.colors)), lit = S.win === 2 ? 0.55 + r() * 0.3 : 0.5;
    if (st === "courtyard") {
      const t = 3.6;
      part(it, "box", L(0, 0, -d / 2 + t / 2, w, h, t), color, [w, h, t], [1, r() * 99, lit, 0]);
      part(it, "box", L(0, 0, d / 2 - t / 2, w, h, t), color, [w, h, t], [1, r() * 99, lit, 0]);
      part(it, "box", L(-w / 2 + t / 2, 0, 0, t, h, d - 2 * t), color, [t, h, d - 2 * t], [1, r() * 99, lit, 0]);
      part(it, "box", L(w / 2 - t / 2, 0, 0, t, h, d - 2 * t), color, [t, h, d - 2 * t], [1, r() * 99, lit, 0]);
    } else part(it, "box", L(0, 0, 0, w, h, d), color, [w, h, d], [S.win, r() * 99, lit, 0]);
    const top = h;
    // a parapet round the flat roof: a low rim a shade lighter than the walls
    if (st === "mud" || st === "stone" || st === "hejazi" || st === "courtyard") {
      const pc = new T.Color(color).multiplyScalar(st === "hejazi" ? 1.03 : 1.07).getHexString();
      if (st === "courtyard") { /* its four wings carry their own rim */ }
      else part(it, "rim", L(0, top - 0.05, 0, w + 0.06, st === "hejazi" ? 1.0 : 0.8, d + 0.06), "#" + pc, [w, 0.8, d], [0, 0, 0, 0]);
    }
    if ((st === "mud" || st === "stone") && r() < 0.42) { const rw = w * jit(r, 0.35, 0.5), rd = d * jit(r, 0.35, 0.5); part(it, "box", L(jit(r, -1, 1) * (w - rw) * 0.4, top - 0.2, jit(r, -1, 1) * (d - rd) * 0.4, rw, 2.6, rd), color, [rw, 2.6, rd], [1, r() * 99, lit, 0]); }
    if (st === "hejazi") {
      const wood = pick(r, S.wood), faces = r() < 0.5 ? [0] : [0, r() < 0.5 ? 1 : 3];
      for (const f of faces) {
        const along = f === 0 || f === 2 ? w : d, n = Math.max(1, Math.floor(along / 4.2));
        for (let fl = 1; fl < floors; fl++) {
          if (r() < 0.15) continue;
          const tall = r() < 0.3 && fl + 1 < floors ? 2 : 1;
          for (let k = 0; k < n; k++) {
            if (r() < 0.22) continue;
            const ww = jit(r, 1.9, 3.0), hh = S.fh * tall - 0.6, u = (k + 0.5) / n * along - along / 2, yy = (hi - lo) + 1.2 + fl * S.fh + 0.25, dep = 0.75;
            const off = (f === 0 || f === 2 ? d : w) / 2 + dep / 2 - 0.05, sg = f < 2 ? 1 : -1;
            if (f === 0 || f === 2) part(it, "wood", L(u, yy, sg * off, ww, hh, dep), wood, [ww, hh, dep], [0, r() * 99, 0, 0]);
            else part(it, "wood", L(sg * off, yy, u, dep, hh, ww), wood, [dep, hh, ww], [0, r() * 99, 0, 0]);
          }
          if (tall === 2) fl++;
        }
      }
    }
    if (st === "modern" && r() < 0.5) part(it, "slab", L(jit(r, -0.3, 0.3) * w, top, jit(r, -0.3, 0.3) * d, 2.4, 1.6, 2.4), "#bab4aa", [2.4, 1.6, 2.4], [0, 0, 0, 0]);
    if (st === "towers") {
      if (r() < 0.6) { const sw = w * 0.7, sd = d * 0.7, sh = jit(r, 6, 16); part(it, "box", L(0, top - 0.4, 0, sw, sh, sd), color, [sw, sh, sd], [2, r() * 99, lit, 0]); }
      it.d0 = 1.0 + r() * 0.5;
    }
    gadd(it);
    return it;
  }

  function district(def, ctx) {
    const r = rng(def.seed || 1), st = def.style || "mud", S = STYLE[st] || STYLE.mud, lot = def.lot || S.w, depth = def.depth || S.d;
    const lane = def.lane == null ? (st === "modern" || st === "towers" ? 14 : 3.2) : def.lane, dens = def.density == null ? 0.85 : def.density;
    const maxSlope = def.maxSlope == null ? 0.5 : def.maxSlope, maxH = def.maxHeight == null ? 60 : def.maxHeight, A = def.area || { ring: [30, 400] };
    const out = [];
    const tryLot = (x, z, w, d, rot) => {
      if (!inArea(A, x, z)) return;
      if (kept(x, z, ctx.era, Math.max(w, d) * 0.45)) return;
      if (def.avoid && inArea(def.avoid, x, z, Math.max(w, d) * 0.45)) return;
      if (r() > dens) return;
      const h0 = H(x, z); if (h0 > maxH || Land.slope(x, z) > maxSlope) return;
      if (def.fill && occupied(x, z, Math.max(w, d) * 0.45, ctx.era)) return;
      out.push(house(ctx, x, z, w, d, rot, st, r, { floors: def.floors, clear: def.clear, color: def.color, tones: def.tones || def.colors }));
    };
    if ((def.layout || "radial") === "radial") {
      const c = A.center || [0, 0], r0 = A.ring ? A.ring[0] : 30, r1 = A.ring ? A.ring[1] : 600, spokes = def.spokes || 11;
      const phi = []; for (let s = 0; s < spokes; s++) phi.push((s / spokes) * Math.PI * 2 + r() * 0.3);
      // rings of houses that wander a little, narrow lanes, crooked alleys toward the anchor
      const drift = phi.map(() => (r() - 0.5) * 0.12);
      for (let rr = r0 + lane * 0.6, ring = 0; rr < r1; ring++) {
        const dd = jit(r, depth[0], depth[1]), rc0 = rr + dd / 2;
        for (let a = r() * 0.3; a < Math.PI * 2;) {
          const w = jit(r, lot[0], lot[1]), wob = Math.sin(a * 3 + ring * 1.7) * 2.2 + Math.sin(a * 7.3 + ring) * 1.1, rc = rc0 + wob + jit(r, -1.2, 1.2);
          const da = (w + jit(r, 0.2, 1.4)) / rc, am = a + da / 2;
          let blocked = false; phi.forEach((p, k) => { const pp = p + drift[k] * ring + Math.sin(ring * 0.9 + k) * 0.03; const q = Math.abs(((am - pp + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (q * rc < (def.alley || 3.6)) blocked = true; });
          if (!blocked) { const x = c[0] + Math.cos(am) * rc, z = c[1] - Math.sin(am) * rc; tryLot(x, z, w, dd * jit(r, 0.8, 1.0), am + Math.PI / 2 + jit(r, -0.09, 0.09)); }
          a += da;
        }
        rr += dd + (ring % 4 === 3 ? lane * 1.3 : jit(r, 0.4, 1.4));
      }
    } else {
      // a grid of blocks with streets, turned by `angle`
      const ang = ((def.angle || 0) * Math.PI) / 180, ca = Math.cos(ang), sa = Math.sin(ang), B = def.block || (st === "towers" ? 70 : st === "modern" ? 56 : 30);
      const ext = def.extent || 1200, c = A.center || (A.rect ? [(A.rect[0] + A.rect[2]) / 2, (A.rect[1] + A.rect[3]) / 2] : [0, 0]);
      for (let gx = -ext; gx < ext; gx += B + lane) for (let gz = -ext; gz < ext; gz += B + lane) {
        const lw = jit(r, lot[0], lot[1]), ld = jit(r, depth[0], depth[1]);
        for (let u = 0; u + lw <= B; u += lw + 0.8) for (let v = 0; v + ld <= B; v += ld + 0.8) {
          const lx = gx + u + lw / 2, lz = gz + v + ld / 2, x = c[0] + lx * ca - lz * sa, z = c[1] + lx * sa + lz * ca;
          tryLot(x + jit(r, -0.5, 0.5), z + jit(r, -0.5, 0.5), lw, ld, -ang + jit(r, -0.03, 0.03));
        }
      }
    }
    return out;
  }

  function wall(def, ctx) {
    const pts = def.rect ? [[def.rect[0], def.rect[1]], [def.rect[2], def.rect[1]], [def.rect[2], def.rect[3]], [def.rect[0], def.rect[3]], [def.rect[0], def.rect[1]]] : def.path;
    const h = def.h || 2.2, t = def.t || 0.9, color = def.color || "#b89c7c", gates = def.gates == null ? 3 : def.gates, gw = def.gateWidth || 4, seg = def.seg || 6, r = rng(def.seed || 5), out = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / seg)), rot = Math.atan2(-(bz - az), bx - ax);
      const gateAt = []; for (let g = 0; g < gates; g++) gateAt.push((g + 1) / (gates + 1));
      for (let k = 0; k < n; k++) {
        const u0 = k / n, u1 = (k + 1) / n, um = (u0 + u1) / 2;
        if (gateAt.some((g) => Math.abs(g - um) * len < gw / 2)) continue;
        const x = ax + (bx - ax) * um, z = az + (bz - az) * um, y = H(x, z) - 0.5, l = len / n + 0.05;
        const it = item({ id: def.id, kind: "wall", era: ctx.era, x, z, y, rot, r: l / 2, t0: stagger(ctx, x, z) + r() * 0.1, d0: 0.55, dust: 0.6, keep: def.keep });
        part(it, "slab", L(0, 0, 0, l, h + 0.5, t), color, [l, h + 0.5, t], [0, 0, 0, def.glow || 0]);
        if (def.crenel) for (let q = -l / 2 + 0.6; q < l / 2 - 0.3; q += 1.4) part(it, "slab", L(q, h + 0.5, 0, 0.6, 0.7, t * 0.8), color, [0.6, 0.7, t], [0, 0, 0, def.glow || 0]);
        gadd(it); out.push(it);
      }
    }
    if (def.clear) addClear(out, def.rect ? { rect: def.rect } : { path: def.path, w: t + 2 }, ctx);
    return out;
  }

  // an arcade (riwaq) between an outer and an inner rectangle: a roof on arches, flat or domed, bay by bay
  function arcade(def, ctx) {
    const O = def.outer, I = def.inner, b = def.bay || 6, h = def.h || 9, col = def.color || "#cbbda8", dcol = def.domeColor || "#d9d4cb", r = rng(def.seed || 9), out = [];
    const nx = Math.max(1, Math.round((O[2] - O[0]) / b)), nz = Math.max(1, Math.round((O[3] - O[1]) / b)), bx = (O[2] - O[0]) / nx, bz = (O[3] - O[1]) / nz;
    const inside = (x, z) => x > I[0] && x < I[2] && z > I[1] && z < I[3];
    const pool = def.arches === "round" ? "arch" : "parch", glow = def.glow == null ? 1 : def.glow;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const cx = O[0] + (i + 0.5) * bx, cz = O[1] + (j + 0.5) * bz;
      if (inside(cx, cz)) continue;
      const it = item({ id: def.id, kind: "arcade", era: ctx.era, x: cx, z: cz, y: 0, r: Math.max(bx, bz) / 2, t0: stagger(ctx, cx, cz) + r() * 0.08, d0: 0.65, dust: 0.8, keep: def.keep });
      part(it, "slab", L(0, h - 1.1, 0, bx + 0.04, 1.1, bz + 0.04), col, [bx, 1.1, bz], [0, 0, 0, glow]);
      // arches on the sides that face the court (and the next row inwards)
      const faces = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [fx, fz] of faces) {
        const nxp = cx + fx * bx, nzp = cz + fz * bz;
        const toCourt = inside(nxp, nzp), toRow = !inside(nxp, nzp) && nxp > O[0] && nxp < O[2] && nzp > O[1] && nzp < O[3] && def.rows !== 1;
        if (!toCourt && !(toRow && ((fx !== 0 && inside(cx + fx * bx * 2, cz)) || (fz !== 0 && inside(cx, cz + fz * bz * 2))))) continue;
        const along = fx !== 0 ? bz : bx, th = 0.9;
        if (fx !== 0) part(it, pool, L(fx * (bx / 2 - th / 2), 0, 0, along + 0.02, h - 1.1, th, Math.PI / 2), col, [along, h - 1.1, th], [0, 0, 0, glow]);
        else part(it, pool, L(0, 0, fz * (bz / 2 - th / 2), along + 0.02, h - 1.1, th), col, [along, h - 1.1, th], [0, 0, 0, glow]);
      }
      if (def.roof === "domes") {
        // a small dome over every bay: a square drum, a low dome (never a ball), a thin finial
        const sq = Math.min(bx, bz), rd = sq * 0.34, dh = 0.95;
        part(it, "slab", L(0, h, 0, sq * 0.78, dh, sq * 0.78), col, [sq * 0.78, dh, sq * 0.78], [0, 0, 0, glow]);
        part(it, "dome", L(0, h + dh, 0, rd, rd * 0.6, rd), dcol, [1, 1, 1], [0, 0, 0, glow]);
        part(it, "cyl", L(0, h + dh + rd * 0.6 - 0.05, 0, 0.1, 1.1, 0.1), def.finialColor || "#8f897c", [1, 1, 1], [0, 0, 0, glow * 0.4]);
      }
      if (def.crenel) {
        // merlons along the court edge of the roof
        for (const [fx, fz] of faces) {
          if (!inside(cx + fx * bx, cz + fz * bz)) continue;
          const along = fx !== 0 ? bz : bx;
          for (let q = -along / 2 + 0.7; q < along / 2; q += 1.5) {
            if (fx !== 0) part(it, "slab", L(fx * (bx / 2 - 0.3), h, q, 0.5, 0.8, 0.7), col, [0.5, 0.8, 0.7], [0, 0, 0, glow]);
            else part(it, "slab", L(q, h, fz * (bz / 2 - 0.3), 0.7, 0.8, 0.5), col, [0.7, 0.8, 0.5], [0, 0, 0, glow]);
          }
        }
      }
      // the outer wall where the bay touches the outer rectangle
      if (i === 0) part(it, "slab", L(-bx / 2 + 0.5, 0, 0, 1.0, h, bz + 0.05), def.wallColor || col, [1, h, bz], [0, 0, 0, glow]);
      if (i === nx - 1) part(it, "slab", L(bx / 2 - 0.5, 0, 0, 1.0, h, bz + 0.05), def.wallColor || col, [1, h, bz], [0, 0, 0, glow]);
      if (j === 0) part(it, "slab", L(0, 0, -bz / 2 + 0.5, bx + 0.05, h, 1.0), def.wallColor || col, [bx, h, 1], [0, 0, 0, glow]);
      if (j === nz - 1) part(it, "slab", L(0, 0, bz / 2 - 0.5, bx + 0.05, h, 1.0), def.wallColor || col, [bx, h, 1], [0, 0, 0, glow]);
      gadd(it); out.push(it);
    }
    if (def.clear) addClear(out, { rect: O }, ctx);
    return out;
  }

  // a big building: a solid block or a ring (outer minus inner), with arched or windowed faces
  function building(def, ctx) {
    const O = def.outer || def.rect, I = def.inner, h = def.h || 20, col = def.color || "#d3cabb", style = def.facade === "windows" ? 2 : def.facade === "plain" ? 0 : def.facade === "souq" ? 5 : 4;
    const seg = def.seg || 30, r = rng(def.seed || 3), out = [], glow = def.glow == null ? (style === 4 ? 1 : 0) : def.glow;
    const add = (x0, z0, x1, z1) => {
      const w = x1 - x0, d = z1 - z0; if (w < 1 || d < 1) return;
      const nx = Math.max(1, Math.round(w / seg)), nz = Math.max(1, Math.round(d / seg)), sw = w / nx, sd = d / nz;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const cx = x0 + (i + 0.5) * sw, cz = z0 + (j + 0.5) * sd, y = Math.min(H(cx, cz), 0) - 0.5;
        const it = item({ id: def.id, kind: "building", era: ctx.era, x: cx, z: cz, y, r: Math.max(sw, sd) / 2, t0: stagger(ctx, cx, cz) + r() * 0.1, d0: def.slow || 0.9, dust: 1, keep: def.keep });
        part(it, "box", L(0, 0, 0, sw + 0.05, h + 0.5, sd + 0.05), col, [sw, h + 0.5, sd], [style, r() * 99, def.lit == null ? 0.7 : def.lit, glow]);
        if (def.roofDomes) { const n = Math.floor(sw / 12), m = Math.floor(sd / 12); for (let a = 0; a < n; a++) for (let c = 0; c < m; c++) { const rd = 3.2; part(it, "dome", L(-sw / 2 + (a + 0.5) * sw / n, h + 0.5, -sd / 2 + (c + 0.5) * sd / m, rd, rd * 0.9, rd), def.domeColor || "#e2ddd4", [1, 1, 1], [0, 0, 0, glow]); } }
        if (def.parapet !== false) part(it, "slab", L(0, h + 0.5, 0, sw + 0.4, 0.9, sd + 0.4), def.trim || col, [sw, 0.9, sd], [0, 0, 0, glow]);
        gadd(it); out.push(it);
      }
    };
    if (I) { add(O[0], O[1], O[2], I[1]); add(O[0], I[3], O[2], O[3]); add(O[0], I[1], I[0], I[3]); add(I[2], I[1], O[2], I[3]); }
    else add(O[0], O[1], O[2], O[3]);
    if (def.clear) addClear(out, { rect: O }, ctx, I ? { rect: I } : null);
    return out;
  }

  function minaret(def, ctx) {
    const [x, z] = def.at, st = def.style || "ottoman", h = def.h || (st === "saudi" ? 89 : st === "ottoman" ? 46 : 30), col = def.color || (st === "saudi" ? "#d9d3c8" : "#cfc3b0"), y = H(x, z) - 0.3;
    const it = item({ id: def.id, kind: "minaret", era: ctx.era, x, z, y, r: 4, t0: (def.at0 != null ? def.at0 : stagger(ctx, x, z)) + 0.1, d0: def.slow || 1.4, dust: 1, keep: def.keep });
    const g = def.glow == null ? 1 : def.glow, lead = def.capColor || "#7d878e";
    if (st === "abbasid") {
      part(it, "slab", L(0, 0, 0, 4.4, h * 0.78, 4.4), col, [4.4, h * 0.78, 4.4], [0, 0, 0, g]);
      part(it, "slab", L(0, h * 0.78, 0, 5.6, 0.6, 5.6), col, [5.6, 0.6, 5.6], [0, 0, 0, g]);
      part(it, "slab", L(0, h * 0.78 + 0.6, 0, 3.2, h * 0.16, 3.2), col, [3.2, h * 0.16, 3.2], [0, 0, 0, g]);
      part(it, "dome", L(0, h * 0.94 + 0.6, 0, 1.7, 1.9, 1.7), col, [1, 1, 1], [0, 0, 0, g]);
    } else if (st === "ottoman") {
      // a cream stone pencil: a square base, a round shaft, two balconies, a pointed lead-grey cap
      const oc = def.color || "#ddd2be", cap = def.capColor || "#a3a8a8";
      part(it, "slab", L(0, 0, 0, 5.4, 8, 5.4), oc, [5.4, 8, 5.4], [0, 0, 0, g]);
      part(it, "oct", L(0, 8, 0, 3.0, 2.2, 3.0), oc, [1, 1, 1], [0, 0, 0, g]);
      part(it, "cyl", L(0, 10.2, 0, 2.3, h * 0.74 - 10.2, 2.3), oc, [1, 1, 1], [0, 0, 0, g]);
      for (const k of [0.5, 0.7]) {
        part(it, "cone8", L(0, h * k - 1.1, 0, 2.3, 1.1, 2.3), "#cbbfa9", [1, 1, 1], [0, 0, 0, g * 0.5]);
        part(it, "cyl", L(0, h * k, 0, 3.25, 0.55, 3.25), oc, [1, 1, 1], [0, 0, 0, g]);
        part(it, "cyl", L(0, h * k + 0.55, 0, 3.15, 0.85, 3.15), "#e4dacb", [1, 1, 1], [0, 0, 0, g * 0.7]);
      }
      part(it, "cyl", L(0, h * 0.74, 0, 1.85, h * 0.1, 1.85), oc, [1, 1, 1], [0, 0, 0, g]);
      part(it, "cone", L(0, h * 0.84, 0, 2.15, h * 0.16, 2.15), cap, [1, 1, 1], [0, 0, 0, g * 0.5]);
      part(it, "goldc", L(0, h, 0, 0.2, 1.6, 0.2), "#cfa64e", [1, 1, 1], [0, 0, 0, 0]);
    } else if (st === "mamluk") {
      part(it, "slab", L(0, 0, 0, 5, h * 0.4, 5), col, [5, h * 0.4, 5], [0, 0, 0, g]);
      part(it, "oct", L(0, h * 0.4, 0, 2.3, h * 0.3, 2.3), col, [1, 1, 1], [0, 0, 0, g]);
      part(it, "cyl", L(0, h * 0.7, 0, 3.0, 0.6, 3.0), col, [1, 1, 1], [0, 0, 0, g]);
      part(it, "cyl", L(0, h * 0.7 + 0.6, 0, 1.6, h * 0.16, 1.6), col, [1, 1, 1], [0, 0, 0, g]);
      part(it, "dome", L(0, h * 0.86 + 0.6, 0, 1.7, 2.6, 1.7), col, [1, 1, 1], [0, 0, 0, g]);
    } else {
      // a modern great-mosque minaret: square base, octagonal shaft, two balconies, a lantern, a small dome and a spire
      part(it, "slab", L(0, 0, 0, 9, h * 0.2, 9), col, [9, h * 0.2, 9], [0, 0, 0, g]);
      part(it, "oct", L(0, h * 0.2, 0, 3.9, h * 0.42, 3.9), col, [1, 1, 1], [0, 0, 0, g]);
      for (const k of [0.44, 0.62]) part(it, "oct", L(0, h * k, 0, 5.1, 1.6, 5.1), def.trim || "#bfb5a6", [1, 1, 1], [0, 0, 0, g * 1.2]);
      part(it, "oct", L(0, h * 0.62 + 1.6, 0, 3.0, h * 0.18, 3.0), col, [1, 1, 1], [0, 0, 0, g]);
      part(it, "taper", L(0, h * 0.8 + 1.6, 0, 3.2, h * 0.07, 3.2), "#e8e1d4", [1, 1, 1], [0, 0, 0, g * 1.6]);
      part(it, "dome", L(0, h * 0.87 + 1.6, 0, 2.5, 3.0, 2.5), "#d6cfc2", [1, 1, 1], [0, 0, 0, g]);
      part(it, "goldc", L(0, h * 0.87 + 4.4, 0, 0.55, h * 0.1, 0.55), "#d4a849", [1, 1, 1], [0, 0, 0, 0.6]);
    }
    gadd(it);
    return [it];
  }

  function dome(def, ctx) {
    const [x, z] = def.at, rr = def.r || 4, y = (def.y || 0) + H(x, z), col = def.color || "#e0dbd2";
    const it = item({ id: def.id, kind: "dome", era: ctx.era, x, z, y, r: rr, t0: stagger(ctx, x, z) + 0.2, d0: 0.8, dust: 0.6, keep: def.keep });
    if (def.base !== false) part(it, "slab", L(0, 0, 0, rr * 2.3, def.baseH || rr * 1.1, rr * 2.3), def.baseColor || col, [rr * 2.3, rr * 1.1, rr * 2.3], [0, 0, 0, def.glow || 1]);
    const by = def.base !== false ? def.baseH || rr * 1.1 : 0;
    part(it, "cyl", L(0, by, 0, rr, rr * 0.35, rr), col, [1, 1, 1], [0, 0, 0, def.glow || 1]);
    part(it, "dome", L(0, by + rr * 0.35, 0, rr, rr * 0.95, rr), def.domeColor || col, [1, 1, 1], [0, 0, 0, def.glow || 1]);
    if (def.finial !== false) part(it, "goldc", L(0, by + rr * 1.28, 0, 0.12 * rr, 0.5 * rr, 0.12 * rr), "#d4a849", [1, 1, 1], [0, 0, 0, 0]);
    gadd(it);
    return [it];
  }
  // a small open pavilion (four columns, a roof, a little dome)
  function pavilion(def, ctx) {
    const [x, z] = def.at, s = def.size || 4, h = def.h || 4.5, col = def.color || "#e3ddd0";
    const it = item({ id: def.id, kind: "pavilion", era: ctx.era, x, z, y: 0, rot: ((def.rot || 0) * Math.PI) / 180, r: s, t0: stagger(ctx, x, z) + 0.3, d0: 0.7, dust: 0.5 });
    // four square piers on a low step, a deep roof with a cornice, a small dome on a drum: solid, not a table
    part(it, "slab", L(0, 0, 0, s + 1.2, 0.35, s + 1.2), col, [s + 1.2, 0.35, s + 1.2], [0, 0, 0, 1]);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(it, "slab", L(a * s / 2, 0.3, b * s / 2, 0.75, h - 0.3, 0.75), col, [0.75, h, 0.75], [0, 0, 0, 1]);
    part(it, "slab", L(0, h, 0, s + 0.9, 1.0, s + 0.9), col, [s, 1, s], [0, 0, 0, 1]);
    part(it, "slab", L(0, h + 1.0, 0, s + 1.3, 0.25, s + 1.3), def.trim || "#cfc6b6", [s, 0.25, s], [0, 0, 0, 1]);
    part(it, "cyl", L(0, h + 1.25, 0, s * 0.3, 0.6, s * 0.3), col, [1, 1, 1], [0, 0, 0, 1]);
    part(it, "dome", L(0, h + 1.85, 0, s * 0.3, s * 0.34, s * 0.3), def.domeColor || col, [1, 1, 1], [0, 0, 0, 1]);
    part(it, "goldc", L(0, h + 1.85 + s * 0.33, 0, 0.08, 0.6, 0.08), "#d4a849", [1, 1, 1], [0, 0, 0, 0]);
    gadd(it); return [it];
  }
  function palms(def, ctx) {
    const r = rng(def.seed || 13), out = [], A = def.area || { circle: [0, 0, 80] };
    let tries = 0;
    while (out.length < (def.n || 12) && tries++ < (def.n || 12) * 40) {
      let x, z;
      if (A.rect) { x = jit(r, A.rect[0], A.rect[2]); z = jit(r, A.rect[1], A.rect[3]); }
      else if (A.circle) { const a = r() * 6.283, d = Math.sqrt(r()) * A.circle[2]; x = A.circle[0] + Math.cos(a) * d; z = A.circle[1] + Math.sin(a) * d; }
      else if (A.ring) { const a = r() * 6.283, d = jit(r, A.ring[0], A.ring[1]), c = A.center || [0, 0]; x = c[0] + Math.cos(a) * d; z = c[1] + Math.sin(a) * d; }
      else if (A.path) { const P = A.path, i = Math.floor(r() * (P.length - 1)), u = r(); x = P[i][0] + (P[i + 1][0] - P[i][0]) * u + jit(r, -1, 1) * (A.w || 20) / 2; z = P[i][1] + (P[i + 1][1] - P[i][1]) * u + jit(r, -1, 1) * (A.w || 20) / 2; }
      else break;
      if (!inArea(A, x, z) || kept(x, z, ctx.era, 1) || Land.slope(x, z) > 0.4) continue;
      if (occupied(x, z, 2, ctx.era + 1)) continue;
      const s = jit(r, 0.75, 1.2), it = item({ id: def.id, kind: "palm", era: ctx.era, x, z, y: H(x, z) - 0.2, rot: r() * 6.283, r: 2, t0: stagger(ctx, x, z) + r() * 0.4, d0: 0.9, dust: 0.2 });
      part(it, "palm", L(0, 0, 0, s, s, s), "#ffffff", [1, 1, 1], [0, 0, 0, 0]); gadd(it); out.push(it);
    }
    return out;
  }
  function well(def, ctx) {
    const [x, z] = def.at, it = item({ id: def.id, kind: "well", era: ctx.era, x, z, y: H(x, z), r: 2, t0: stagger(ctx, x, z) + 0.3, d0: 0.6, dust: 0.4, keep: def.keep });
    part(it, "cyl", L(0, 0, 0, 1.4, 0.9, 1.4), def.color || "#8d7d6c", [1, 1, 1], [0, 0, 0, 0.5]);
    part(it, "cyl", L(0, 0.02, 0, 1.0, 0.92, 1.0), "#1d1915", [1, 1, 1], [0, 0, 0, 0]);
    part(it, "slab", L(-1.2, 0.9, 0, 0.16, 1.9, 0.16), "#6b4a2e", [1, 1, 1], [0, 0, 0, 0]); part(it, "slab", L(1.2, 0.9, 0, 0.16, 1.9, 0.16), "#6b4a2e", [1, 1, 1], [0, 0, 0, 0]);
    part(it, "slab", L(0, 2.7, 0, 2.6, 0.16, 0.16), "#6b4a2e", [1, 1, 1], [0, 0, 0, 0]);
    gadd(it); return [it];
  }
  // a souq street: shops on both sides of a path, with cloth awnings
  function souq(def, ctx) {
    const P = def.path, w = def.w || 8, r = rng(def.seed || 21), out = [], col = def.colors || STYLE.mud.colors, cloth = ["#c7a27a", "#b9846a", "#d6c29e", "#a8916f"];
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, rot = Math.atan2(-uz, ux);
      for (let s = 2; s < len; s += 4.4) for (const side of [-1, 1]) {
        const x = ax + ux * s - uz * side * (w / 2 + 3), z = az + uz * s + ux * side * (w / 2 + 3);
        if (kept(x, z, ctx.era, 2)) continue;
        const hh = jit(r, 4.6, 6.4), it = item({ id: def.id, kind: "shop", era: ctx.era, x, z, y: H(x, z) - 0.6, rot, r: 2.5, t0: stagger(ctx, x, z) + r() * 0.15, d0: 0.5, dust: 0.6 });
        part(it, "box", L(0, 0, 0, 4.2, hh, 5.6), pick(r, col), [4.2, hh, 5.6], [5, r() * 99, 0.6, 0]);
        part(it, "slab", L(0, 3.2, -side * 3.3, 4.2, 0.12, 1.6), pick(r, cloth), [4.2, 0.12, 1.6], [0, 0, 0, 0]);
        gadd(it); out.push(it);
      }
    }
    return out;
  }
  // a cluster of towers in an area
  function cluster(def, ctx) {
    const r = rng(def.seed || 31), out = [], A = def.area, n = def.n || 30, hr = def.floors || [16, 40], sz = def.size || [24, 40];
    let tries = 0;
    while (out.length < n && tries++ < n * 60) {
      let x, z;
      if (A.rect) { x = jit(r, A.rect[0], A.rect[2]); z = jit(r, A.rect[1], A.rect[3]); }
      else { const c = A.center || [0, 0], a = r() * 6.283, d = jit(r, A.ring ? A.ring[0] : 0, A.ring ? A.ring[1] : (A.circle ? A.circle[2] : 300)); x = c[0] + Math.cos(a) * d; z = c[1] + Math.sin(a) * d; }
      const w = jit(r, sz[0], sz[1]), d = jit(r, sz[0], sz[1]) * jit(r, 0.75, 1.1);
      if (!inArea(A, x, z) || kept(x, z, ctx.era, Math.max(w, d) * 0.5) || (def.avoid && inArea(def.avoid, x, z, Math.max(w, d) * 0.5))) continue;
      if (Land.slope(x, z) > (def.maxSlope || 0.35) || H(x, z) > (def.maxHeight || 80)) continue;
      if (out.some((o) => Math.abs(o.x - x) < (o.r + Math.max(w, d) / 2 + 6) && Math.abs(o.z - z) < (o.r + Math.max(w, d) / 2 + 6))) continue;
      const rot = def.angle != null ? (-def.angle * Math.PI) / 180 : r() * 0.3 - 0.15;
      out.push(house(ctx, x, z, w, d, rot, "towers", r, { floors: hr, clear: def.clear !== false, color: def.color }));
    }
    return out;
  }
  // free parts for any landmark the kit has no word for: [{shape: box|cyl|oct|cone|dome|arch|gold, at: [x, y, z], size: [w, h, d], color, rot, style}]
  function parts(def, ctx) {
    const [x, z] = def.at || [0, 0], y = (def.y || 0) + H(x, z);
    const it = item({ id: def.id, kind: "parts", era: ctx.era, x, z, y, rot: ((def.rot || 0) * Math.PI) / 180, r: def.r || 10, t0: (def.at0 != null ? def.at0 : stagger(ctx, x, z)) + 0.1, d0: def.slow || 1.2, dust: 1, keep: def.keep });
    const map = { rim: "rim", box: "box", slab: "slab", cyl: "cyl", oct: "oct", cone: "cone", dome: "dome", arch: "arch", parch: "parch", gold: "gold", goldc: "goldc", wood: "wood", taper: "taper", ring: "ring", disc: "disc", lamp: "lamp", sphere: "golds" };
    for (const p of def.parts || []) {
      const at = p.at || [0, 0, 0], s = p.size || [4, 4, 4], pool = map[p.shape] || "slab", radial = ["cyl", "oct", "cone", "dome", "goldc", "taper", "golds", "ring", "disc", "lamp"].includes(pool);
      part(it, pool, L(at[0], at[1], at[2], radial ? s[0] / 2 : s[0], s[1], radial ? (s[2] || s[0]) / 2 : s[2], ((p.rot || 0) * Math.PI) / 180), p.color || "#d8d0c4", radial ? [1, 1, 1] : s, [p.style || 0, p.seed || 1, p.lit == null ? 0.7 : p.lit, p.glow || 0]);
    }
    gadd(it); return [it];
  }
  // a fort: walls with merlons and round corner towers
  function fort(def, ctx) {
    const R = def.rect, h = def.h || 9, col = def.color || "#b99b78", out = [];
    out.push(...wall({ id: def.id, rect: R, h, t: 2.2, gates: 1, gateWidth: 5, color: col, crenel: true, seed: 3 }, ctx));
    for (const [x, z] of [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]]) out.push(...parts({ id: def.id, at: [x, z], r: 5, parts: [{ shape: "cyl", at: [0, 0, 0], size: [7, h + 4, 7], color: col }, { shape: "cyl", at: [0, h + 4, 0], size: [7.6, 1.2, 7.6], color: col }] }, ctx));
    return out;
  }
  // the great clock tower over a podium with six towers (lit at night: clock faces, crown, strips)
  function clocktower(def, ctx) {
    const [x, z] = def.at, y = H(x, z) - 1, col = def.color || "#d9d3c8", out = [], t = def.at0 != null ? def.at0 : stagger(ctx, x, z);
    const pod = item({ id: def.id, kind: "tower", era: ctx.era, x, z, y, r: 120, t0: t, d0: 1.6, dust: 1, keep: true });
    part(pod, "box", L(0, 0, 0, 250, 72, 170), col, [250, 72, 170], [2, 3, 0.75, 0.2]); gadd(pod); out.push(pod);
    const tw = [[-92, -48, 232], [92, -48, 240], [-92, 48, 226], [92, 48, 236], [-38, 66, 250], [38, 66, 246]];
    tw.forEach(([dx, dz, hh], i) => {
      const it = item({ id: def.id, kind: "tower", era: ctx.era, x: x + dx, z: z + dz, y, r: 22, t0: t + 0.5 + i * 0.12, d0: 2.0, dust: 0.5, keep: true });
      part(it, "box", L(0, 0, 0, 40, hh, 40), col, [40, hh, 40], [2, 11 + i, 0.8, 0]);
      part(it, "box", L(0, hh, 0, 32, 14, 32), col, [32, 14, 32], [2, 21 + i, 0.8, 0.3]);
      part(it, "taper", L(0, hh + 14, 0, 15, 22, 15), "#e9e3d8", [1, 1, 1], [0, 0, 0, 0.6]);
      part(it, "goldc", L(0, hh + 36, 0, 1.6, 14, 1.6), "#d4a849", [1, 1, 1], [0, 0, 0, 0.3]);
      gadd(it); out.push(it);
    });
    const it = item({ id: def.id, kind: "tower", era: ctx.era, x, z, y, r: 40, t0: t + 1.0, d0: 3.2, dust: 0.6, keep: true });
    // a stepped shaft: three tiers, each set back on a lit ledge
    part(it, "box", L(0, 0, 0, 86, 214, 86), col, [86, 214, 86], [2, 41, 0.85, 0]);
    part(it, "slab", L(0, 214, 0, 90, 3, 90), "#e6e0d4", [90, 3, 90], [0, 0, 0, 0.6]);
    part(it, "box", L(0, 217, 0, 76, 106, 76), col, [76, 106, 76], [2, 42, 0.85, 0]);
    part(it, "slab", L(0, 323, 0, 80, 3, 80), "#e6e0d4", [80, 3, 80], [0, 0, 0, 0.6]);
    part(it, "box", L(0, 326, 0, 68, 52, 68), col, [68, 52, 68], [2, 43, 0.85, 0.15]);
    // the clock: four great faces, white with a green rim, lit at night
    part(it, "slab", L(0, 378, 0, 64, 76, 64), "#e4dfd3", [64, 76, 64], [0, 0, 0, 0.4]);
    for (const [fx, fz, ry] of [[1, 0, 0], [-1, 0, Math.PI], [0, 1, -Math.PI / 2], [0, -1, Math.PI / 2]]) {
      part(it, "disc", L(fx * 32.3, 416, fz * 32.3, 25, 25, 25, ry), "#eef5ee", [1, 1, 1], [0, 0, 0, 0.55]);
      part(it, "ring", L(fx * 32.4, 416, fz * 32.4, 27.5, 27.5, 27.5, ry), "#41c56f", [1, 1, 1], [0, 0, 0, 1.0]);
    }
    // the crown: a lantern that narrows in three steps to the gold spire and its crescent
    part(it, "slab", L(0, 454, 0, 50, 4, 50), "#e6e0d4", [50, 4, 50], [0, 0, 0, 0.6]);
    part(it, "taper", L(0, 458, 0, 23, 44, 23), "#ebe6da", [1, 1, 1], [0, 0, 0, 0.75]);
    part(it, "taper", L(0, 502, 0, 15.5, 38, 15.5), "#eee9de", [1, 1, 1], [0, 0, 0, 0.85]);
    part(it, "taper", L(0, 540, 0, 10.2, 22, 10.2), "#ebe5d8", [1, 1, 1], [0, 0, 0, 0.85]);
    part(it, "goldc", L(0, 562, 0, 6.6, 22, 6.6), "#e0b65a", [1, 1, 1], [0, 0, 0, 0.8]);
    part(it, "cyl", L(0, 583, 0, 0.8, 5, 0.8), "#e0b65a", [1, 1, 1], [0, 0, 0, 0.6]);
    part(it, "ring", L(0, 596, 0, 8.5, 8.5, 8.5, 0), "#e8c062", [1, 1, 1], [0, 0, 0, 0.9]);
    gadd(it); out.push(it);
    it.glowCrown = true;
    if (def.clear !== false) addClear(out, { rect: [x - 140, z - 100, x + 140, z + 100] }, ctx);
    return out;
  }
  // road lamps along a path (lit at night)
  function lamps(def, ctx) {
    const P = def.path, every = def.every || 26, out = [], r = rng(def.seed || 41);
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      for (let s = every / 2; s < len; s += every) for (const side of [-1, 1]) {
        const x = ax + ux * s - uz * side * (def.w || 20) / 2, z = az + uz * s + ux * side * (def.w || 20) / 2;
        const it = item({ id: def.id, kind: "lamp", era: ctx.era, x, z, y: H(x, z), r: 1, t0: stagger(ctx, x, z) + r() * 0.2, d0: 0.4 });
        part(it, "slab", L(0, 0, 0, 0.25, 8, 0.25), "#59544d", [1, 1, 1], [0, 0, 0, 0]);
        part(it, "lamp", L(0, 8.1, 0, 0.55, 0.45, 0.55), "#ffffff", [1, 1, 1], [0, 0, 0, 1]);
        out.push(it);
      }
    }
    return out;
  }

  // ---------- floors and roads: flat meshes that grow out from the anchor ----------
  // the floors are lifted a little per era (real height and a depth offset in units, never a slope factor: a factor grows
  // with the view's slant and, far away, pulls a floor metres toward the camera over the tawaf and the Kaaba's base)
  function flatMesh(geo, color, o) {
    const n = geo.attributes.position.count, sz = new Float32Array(n * 3).fill(1), inf = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) inf[i * 4 + 3] = o.glow || 0;
    geo.setAttribute("aSize", new T.BufferAttribute(sz, 3)); geo.setAttribute("aInfo", new T.BufferAttribute(inf, 4));
    const m = inject(new T.MeshStandardMaterial({ color: new T.Color(color), roughness: o.rough == null ? 0.9 : o.rough, metalness: 0, polygonOffset: true, polygonOffsetFactor: o.factor == null ? 0 : o.factor, polygonOffsetUnits: -2 - (o.layer || 0) * 3 }), "plain");
    if (o.map) { m.map = o.map; }
    m.side = T.DoubleSide;
    const mesh = new T.Mesh(geo, m); mesh.receiveShadow = true; mesh.frustumCulled = false;
    return mesh;
  }
  function shapeOf(def) {
    const s = new T.Shape();
    if (def.circle) s.absarc(def.circle[0], -def.circle[1], def.circle[2], 0, Math.PI * 2, false);
    else if (def.ellipse) s.absellipse(def.ellipse[0], -def.ellipse[1], def.ellipse[2], def.ellipse[3], 0, Math.PI * 2, false, 0);
    else if (def.rect) { const R = def.rect; s.moveTo(R[0], -R[1]); s.lineTo(R[2], -R[1]); s.lineTo(R[2], -R[3]); s.lineTo(R[0], -R[3]); s.lineTo(R[0], -R[1]); }
    else if (def.poly) { def.poly.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]))); }
    if (def.hole) { const h = new T.Path(), R = def.hole; if (R.length === 3) h.absarc(R[0], -R[1], R[2], 0, Math.PI * 2, true); else { h.moveTo(R[0], -R[1]); h.lineTo(R[0], -R[3]); h.lineTo(R[2], -R[3]); h.lineTo(R[2], -R[1]); h.lineTo(R[0], -R[1]); } s.holes.push(h); }
    return s;
  }
  const FLOOR = { sand: ["#d6bf98", 0.95], gravel: ["#cbbda6", 0.92], stone: ["#bfae96", 0.85], marble: ["#e2ddd3", 0.46], white: ["#ece9e2", 0.42], asphalt: ["#4b4845", 0.9], green: ["#7d8f55", 0.95], tile: ["#d8cdbb", 0.6] };
  const FLOORN = {};
  function floor(def, ctx) {
    // floors of one era lie in build order: each next one a little higher, so two never share a depth
    const fk = (FLOORN[ctx.era] = (FLOORN[ctx.era] || 0) + 1) - 1, layer = def.layer == null ? ctx.era + Math.min(0.9, fk * 0.15) : def.layer;
    const geo = new T.ShapeGeometry(shapeOf(def), 48); geo.rotateX(-Math.PI / 2);
    const [color, rough] = FLOOR[def.material || "marble"] || FLOOR.marble;
    const c = def.center || (def.circle ? [def.circle[0], def.circle[1]] : def.rect ? [(def.rect[0] + def.rect[2]) / 2, (def.rect[1] + def.rect[3]) / 2] : [0, 0]);
    geo.translate(-c[0], 0, -c[1]);
    const mesh = flatMesh(geo, def.color || color, { rough: def.rough == null ? rough : def.rough, layer, glow: def.glow == null ? (def.material === "marble" ? 0.55 : def.material === "white" ? 0.28 : 0) : def.glow });
    mesh.position.set(c[0], (def.y || 0) + 0.06 + 0.012 * layer, c[1]);
    scene.add(mesh);
    const it = item({ id: def.id, kind: "floor", floor: true, era: ctx.era, x: c[0], z: c[1], y: 0, r: 1, t0: ctx.t + (def.delay || 0.1), d0: def.slow || 1.3, keep: def.keep });
    it.meshes.push(mesh); it.grow = "radial";
    // a floor with a hole clears only its own paving: what stands in the hole stays
    if (def.clear) addClear([it], def, ctx, def.hole ? (def.hole.length === 3 ? { circle: def.hole } : { rect: def.hole }) : null);
    return [it];
  }
  function road(def, ctx) {
    const P = def.path, w = def.w || 18, pos = [], s = [], idx = []; let acc = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      if (i) acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      for (const sd of [-1, 1]) { const x = P[i][0] + nx * sd * w / 2, z = P[i][1] + nz * sd * w / 2; pos.push(x, H(x, z) + 0.35, z); s.push(acc); }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const total = acc, sa = new Float32Array(s.map((v) => v / total)); g.setAttribute("aS", new T.BufferAttribute(sa, 1));
    const mesh = flatMesh(g, def.color || "#4a4744", { rough: 0.9, layer: 6, factor: -1 }); mesh.material.side = T.DoubleSide;
    const rev = { value: 0 }; mesh.material.userData.rev = rev;
    const prev = mesh.material.onBeforeCompile;
    mesh.material.onBeforeCompile = (sh) => { prev(sh); sh.uniforms.uRev = rev; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aS; varying float vS;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvS = aS;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uRev; varying float vS;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vS > uRev) discard;"); };
    mesh.material.customProgramCacheKey = () => "khaam-cities-road";
    scene.add(mesh);
    const it = item({ id: def.id, kind: "road", floor: true, era: ctx.era, x: P[0][0], z: P[0][1], y: 0, r: 1, t0: ctx.t + (def.delay || 0.3), d0: def.slow || 2.2, keep: def.keep });
    it.meshes.push(mesh); it.grow = "reveal"; it.rev = rev;
    if (def.lamps) lamps({ id: def.id, path: P, w: w + 2, every: def.lamps === true ? 28 : def.lamps }, ctx);
    return [it];
  }

  // ---------- clears and removals ----------
  const CLEARS = [];
  function addClear(newItems, area, ctx, hole) { CLEARS.push({ items: newItems, area, hole, era: ctx.era, t: ctx.t }); }
  function make(def, era, ctx) {
    const c = Object.assign({ era }, ctx);
    const f = { district, wall, arcade, building, minaret, dome, pavilion, palms, well, souq, cluster, parts, fort, clocktower, floor, road, lamps }[def.kind];
    if (!f) { console.warn("unknown kind", def.kind); return []; }
    const out = f(def, c) || [];
    if (def.on != null && c.wordAt) { const tw = c.wordAt(def.on); if (tw != null) { const d0 = Math.min(...out.map((o) => o.t0)); for (const o of out) o.t0 = tw + (o.t0 - d0); } }
    if (def.delay && def.kind !== "floor" && def.kind !== "road") for (const o of out) o.t0 += def.delay;
    if (def.keep) for (const o of out) o.keep = true;
    return out;
  }
  function remove(ids, ctx) { removals.push({ ids, ctx }); }

  function finalize() {
    // removals named in the plan: they sink in a wave from the anchor at the era's start
    for (const { ids, ctx } of removals) for (const id of ids) {
      const pre = id.endsWith("*") ? id.slice(0, -1) : null;
      const list = pre ? items.filter((o) => o.id && o.id.startsWith(pre)) : byId[id] || [];
      for (const o of list) if (o.era < ctx.era && o.t1 === Infinity) { o.t1 = stagger(ctx, o.x, o.z, ctx.spread * 0.6) - 0.15; o.d1 = 0.5; }
    }
    // what a new building stands on sinks just before its own part rises; the rest of its ground with the first part
    for (const C of CLEARS) {
      if (!C.items.length) continue;
      const tMin = Math.min(...C.items.map((q) => q.t0)), mark = new Map();
      for (const N of C.items) for (const o of near(N.x, N.z, (N.r || 6) + 14)) {
        if (Math.abs(o.x - N.x) < (N.r || 4) + (o.r || 4) && Math.abs(o.z - N.z) < (N.r || 4) + (o.r || 4)) { const v = mark.get(o); if (v == null || N.t0 < v) mark.set(o, N.t0); }
      }
      for (const o of items) {
        if (o.era >= C.era || o.keep || o.floor || o.t1 !== Infinity) continue;
        if (!inArea(C.area, o.x, o.z, 1) || (C.hole && inArea(C.hole, o.x, o.z, -1))) continue;
        o.t1 = (mark.has(o) ? mark.get(o) : tMin) - 0.5; o.d1 = 0.45;
      }
    }
    // houses with `clear`: each one replaces what stood on its own lot
    for (const N of items) if (N.clearMine) for (const o of near(N.x, N.z, (N.r || 6) + 16)) {
      if (o.era >= N.era || o.keep || o.t1 !== Infinity || o.floor) continue;
      if (Math.abs(o.x - N.x) < (N.r || 4) + (o.r || 4) - 1 && Math.abs(o.z - N.z) < (N.r || 4) + (o.r || 4) - 1) { o.t1 = N.t0 - 0.45; o.d1 = 0.42; }
    }
    // the pools
    const counts = {}; for (const it of items) for (const p of it.parts) counts[p.pool] = (counts[p.pool] || 0) + 1;
    for (const [name, n] of Object.entries(counts)) {
      const [g, mk] = POOL_DEF[name], geo = g(), mat = name === "palm" ? MATS.palm : name.startsWith("gold") ? MATS.gold : name === "lamp" ? MATS.lamp : (name === "disc" || name === "ring") ? MATS.glow : MATS[mk];
      const mesh = new T.InstancedMesh(geo, mat, n); mesh.castShadow = !(name === "lamp" || name === "disc" || name === "ring"); mesh.receiveShadow = true; mesh.frustumCulled = false;
      const sz = new Float32Array(n * 3), inf = new Float32Array(n * 4);
      geo.setAttribute("aSize", new T.InstancedBufferAttribute(sz, 3)); geo.setAttribute("aInfo", new T.InstancedBufferAttribute(inf, 4));
      POOLS[name] = { mesh, n: 0, sz, inf, dirty: true };
      scene.add(mesh);
    }
    const zero = new T.Matrix4().makeScale(0, 0, 0);
    for (const it of items) for (const p of it.parts) {
      const P = POOLS[p.pool]; p.i = P.n++;
      P.mesh.setColorAt(p.i, p.c); P.sz.set(p.s, p.i * 3); P.inf.set(p.f, p.i * 4); P.mesh.setMatrixAt(p.i, zero);
    }
    for (const P of Object.values(POOLS)) { P.mesh.instanceColor.needsUpdate = true; P.mesh.geometry.attributes.aSize.needsUpdate = true; P.mesh.geometry.attributes.aInfo.needsUpdate = true; }
    // dust puffs where houses rise and sink
    for (const it of items) if (it.dust) { dust.push({ x: it.x, z: it.z, y: H(it.x, it.z), t: it.t0, s: (it.r || 4) * it.dust }); if (it.t1 !== Infinity) dust.push({ x: it.x, z: it.z, y: H(it.x, it.z), t: it.t1, s: (it.r || 4) * it.dust * 1.2 }); }
    dust.sort((a, b) => a.t - b.t);
    return { items: items.length, parts: Object.fromEntries(Object.entries(POOLS).map(([k, v]) => [k, v.n])) };
  }

  // ---------- the frame ----------
  const back = (u) => { const s = 1.1; return u <= 0 ? 0 : u >= 1 ? 1 : 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); };
  function kAt(it, t) {
    let a = back(clamp((t - it.t0) / it.d0, 0, 1));
    if (t > it.t1) { const u = clamp((t - it.t1) / it.d1, 0, 1); a *= 1 - u * u * (3 - 2 * u); }
    return a <= 0.001 ? 0 : Math.round(a * 2000) / 2000;
  }
  const B = new T.Matrix4(), PM = new T.Matrix4(), zeroM = new T.Matrix4().makeScale(0, 0, 0);
  function update(t) {
    for (const it of items) {
      const k = kAt(it, t);
      if (k === it.k) continue;
      it.k = k;
      if (it.meshes.length) {
        for (const m of it.meshes) {
          m.visible = k > 0;
          if (it.grow === "reveal") it.rev.value = Math.min(1, k * 1.02);
          else { const s = Math.max(0.001, Math.min(1, k)); m.scale.set(s, 1, s); }
        }
      }
      if (!it.parts.length) continue;
      if (k <= 0) { for (const p of it.parts) { POOLS[p.pool].mesh.setMatrixAt(p.i, zeroM); POOLS[p.pool].dirty = true; } continue; }
      tq.setFromAxisAngle(YA, it.rot || 0);
      B.compose(tv.set(it.x, it.y, it.z), tq, ts.set(1, k, 1));
      for (const p of it.parts) { PM.multiplyMatrices(B, p.m); POOLS[p.pool].mesh.setMatrixAt(p.i, PM); POOLS[p.pool].dirty = true; }
    }
    for (const P of Object.values(POOLS)) if (P.dirty) { P.mesh.instanceMatrix.needsUpdate = true; P.dirty = false; }
  }

  function init(sc) { scene = sc; makeMats(); }
  function keep(list) { KEEP = list || []; }

  window.Kit = { init, make, remove, finalize, update, keep, U, items, byId, dust, inArea, STYLE, FLOOR, L, part, item };
})();
/* English footer: the building kit of «مدن خام»: instanced parts (houses with windows by day and lit at night, Hejazi
 * rawashin, arcades with round or pointed arches and flat or domed roofs, walls with gates, big mosque buildings,
 * minarets in four styles, domes, pavilions, palms, wells, a souq, tower clusters, a fort, the great clock tower,
 * free parts for any landmark), floors and roads that grow, and the timing: a stagger from the anchor outwards, with
 * what history replaced sinking away first. */
