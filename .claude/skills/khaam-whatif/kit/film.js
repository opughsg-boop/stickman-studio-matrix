/* «ماذا لو خام» — the film: one frame is a pure function of the time asked for.
 *   Film.mount(canvas)    once, after the fonts are ready (precomputes every shot's world clock and physics)
 *   Film.renderAt(t)      draws the frame at film time t (or a storyboard / thumbnail entry when FILM.board is set)
 * Each shot keeps a world clock: rate 1, eased to 0 on a freeze (0.35 s), back to 1 on a release (0.3 s), 0.15 in
 * slow motion. Rain, the cast, props and physics run on world time; the hero and whoever walks "outside" run on film
 * time and keep their colour. A freeze drains the world to blue-grey from the clap point outward (two passes of the
 * same frame through a growing soft mask); a release brings the colour back from the same point.
 */
(function () {
  "use strict";
  const K = window.K, { C, CA, S, INK, clamp, lerp, smooth, smoother, easeOut, easeInOut, backOut, hash, rng, layer, toScreen, fromScreen, rrect, circle, ellipse, box } = K;
  let F, cv, ctx, bufA, bufB, scale = 1, CW = 1920, CH = 1080;
  const FREEZE_IN = 0.35, FREEZE_OUT = 0.3, WAVE = 0.95;

  // ---------- the world clock of a shot: piecewise-linear rate, integrated exactly ----------
  function clockOf(sh) {
    const keys = [[sh.t0, sh.frozen ? 0 : 1]];
    let rate = sh.frozen ? 0 : 1, still = !!sh.frozen;   // still: time stands (a slow motion is not a freeze)
    for (const e of sh.ev) {
      let to = null, dur = 0;
      if (e.do === "freeze" || (e.do === "clap" && e.toggle !== false && !still)) { to = 0; dur = FREEZE_IN; still = true; }
      else if (e.do === "release" || (e.do === "clap" && e.toggle !== false && still)) { to = 1; dur = FREEZE_OUT; still = false; }
      else if (e.do === "slowmo") { to = e.rate == null ? 0.15 : e.rate; dur = 0.4; }
      else if (e.do === "normal") { to = 1; dur = 0.4; }
      if (to == null) continue;
      if (e.do === "clap") e._toggle = to === 0 ? "freeze" : "release";
      keys.push([e.t, rate], [e.t + dur, to]); rate = to;
    }
    keys.push([sh.t1 + 5, rate]);
    keys.sort((a, b) => a[0] - b[0]);
    // cumulative world time at each key
    const W = [0]; for (let i = 1; i < keys.length; i++) W.push(W[i - 1] + (keys[i][0] - keys[i - 1][0]) * (keys[i][1] + keys[i - 1][1]) / 2);
    return {
      keys, W,
      rate(t) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const u = (t - keys[i - 1][0]) / Math.max(1e-6, keys[i][0] - keys[i - 1][0]); return lerp(keys[i - 1][1], keys[i][1], u); } return keys[keys.length - 1][1]; },
      w(t) { if (t <= keys[0][0]) return (t - keys[0][0]) * keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const dt = t - keys[i - 1][0], r0 = keys[i - 1][1], r1 = keys[i][1], L = Math.max(1e-6, keys[i][0] - keys[i - 1][0]); return W[i - 1] + r0 * dt + (r1 - r0) * dt * dt / (2 * L); } return W[W.length - 1]; },
    };
  }

  // ---------- actors: replay their events up to the asked time ----------
  const CYCLE = { walk: 360, run: 560, dash: 760 }, SPEED = { walk: 230, run: 620, dash: 1100 };
  function lookFor(id, a) {
    if (id === "hero") return Object.assign({}, People.HERO, F.hero || {}, a.look || {});
    const c = (F.cast || {})[a.cast || id] || {}; return Object.assign({}, c, a.look || {});
  }
  function prepActor(sh, a) {
    const A = { id: a.id, a, look: lookFor(a.id, a), outside: a.outside != null ? !!a.outside : a.id === "hero" };
    const evs = [];
    for (const e of sh.ev) {
      if (e.who !== a.id) continue;
      if (e.do === "clap") { const cp = e.pose || "clap", op = People.POSES[cp + "Open"] ? cp + "Open" : "clapOpen"; evs.push({ t: e.t - 0.3, do: "pose", pose: op }, { t: e.t - 0.1, do: "pose", pose: cp }, { t: e.t + (e.hold || 0.55), do: "pose", pose: e.then || "idle", expr: e.expr }); continue; }
      if (e.do === "tap") { evs.push({ t: e.t - 0.25, do: "pose", pose: "tap" }, { t: e.t + 0.6, do: "pose", pose: e.then || "idle" }); continue; }
      evs.push(e);
    }
    evs.sort((p, q) => p.t - q.t); A.evs = evs; return A;
  }
  function actorState(sh, A, t) {
    const clock = sh.clock, own = (x) => (A.outside ? x : clock.w(x) + sh.t0), tc = own(t);
    const a = A.a, st = { id: A.id, x: a.x || 0, y: a.y || 0, dir: a.dir || 1, pose: a.pose || "idle", prev: a.pose || "idle", u: 1, expr: a.expr || null, t: tc, scale: a.scale, phase: a.phase || 0, gait: a.gait || null, gw: a.gait ? 1 : 0, vx: 0, turn: 1, air: a.air || 0 };
    let poseT = -1e9, turnT = -1e9, walk = null, base = st.y, hop = null, hairT = null;
    for (const e of A.evs) {
      const te = own(e.t); if (te > tc + 1e-9) break;
      if (e.do === "pose") { st.prev = st.pose; st.pose = e.pose; poseT = te; if (e.expr) st.expr = e.expr; if (e.dir) { if (e.dir !== st.dir) turnT = te; st.dir = e.dir; } }
      else if (e.do === "expr") st.expr = e.expr;
      else if (e.do === "turn" || e.do === "look") { if (e.dir && e.dir !== st.dir) { st.dir = e.dir; turnT = te; } }
      else if (e.do === "walk" || e.do === "run" || e.do === "dash") {
        const x0 = walk ? walkX(walk, te).x : st.x, gait = e.do, sp = e.speed || SPEED[gait], dist = (e.to != null ? e.to : x0 + (e.by || 300)) - x0;
        walk = { x0, d: dist, ts: te, sp, gait, T: Math.abs(dist) / sp + 0.35 }; const nd = Math.sign(dist) || st.dir; if (nd !== st.dir) { st.dir = nd; turnT = te; }
        if (e.y != null) { walk.y0 = st.y; walk.y1 = e.y; }
      }
      else if (e.do === "place") { st.x = e.x != null ? e.x : st.x; st.y = e.y != null ? e.y : st.y; walk = null; }
      else if (e.do === "bounce") hop = { ts: te, h: e.h || 120, per: e.period || 0.7, end: null };
      else if (e.do === "land") { if (hop) { const k = Math.ceil((te - hop.ts) / hop.per); hop.end = hop.ts + k * hop.per; } }
      else if (e.do === "jump") hop = { ts: te, h: e.h || 140, per: e.dur || 0.6, ph: e.phase || 0, end: te + (e.dur || 0.6) * (1 - (e.phase || 0)) };
      else if (e.do === "hair") hairT = te;
    }
    if (walk) {
      const p = walkX(walk, tc); st.x = p.x; st.vx = p.v * Math.sign(walk.d); st.phase = (a.phase || 0) + p.s / CYCLE[walk.gait] * Math.PI * 2;
      const done = tc - walk.ts > walk.T - 0.05; st.gait = walk.gait; st.gw = a.gait ? 1 : clamp(Math.min((tc - walk.ts) / 0.18, (walk.ts + walk.T - tc) / 0.22), 0, 1);
      if (walk.y1 != null) st.y = lerp(walk.y0, walk.y1, smooth((tc - walk.ts) / walk.T));
      if (done) { st.gait = null; st.gw = 0; }
    }
    if (hop) {
      const dt = tc - hop.ts + (hop.ph || 0) * hop.per, endT = hop.end != null ? hop.end - hop.ts + (hop.ph || 0) * hop.per : 1e9;
      if (dt >= 0 && dt < endT) { const ph = (dt % hop.per) / hop.per; st.air = hop.h * Math.sin(Math.PI * ph); if (st.pose === "idle" || st.pose === "stand") { st.prev = "jump"; st.pose = "jump"; poseT = -1e9; } }
      else if (dt >= endT && dt < endT + 0.25) { const u = (dt - endT) / 0.25; st.air = -10 * Math.sin(Math.PI * u); }
    }
    st.u = clamp((tc - poseT) / 0.3, 0, 1);
    const tu = (tc - turnT) / 0.2; st.turn = tu < 1 ? -Math.cos(Math.PI * smooth(Math.max(0, tu))) : 1;
    // blinks: seeded per person, never during a strong feeling's first moment
    const per = 2.6 + hash(A.id.length, A.id.charCodeAt(0), 5) * 2.2, ph = (tc + hash(A.id.charCodeAt(0), 9) * per) % per;
    st.blink = ph < 0.13 && st.pose !== "sleep";
    if (hairT != null) st.whiteHair = clamp((tc - hairT) / 0.4, 0, 1);
    // the strings trail the body: a kick when the pose changes
    st.kick = 14 * Math.exp(-(tc - poseT) * 5) * Math.sin((tc - poseT) * 16);
    if (!A.outside && sh.clock.rate(t) < 0.02) { st.blink = false; st.kick = 0; }
    st.outside = A.outside; if (a.holdF) st.holdF = true; if (a.blanket) st.blanket = a.blanket;
    return st;
  }
  function walkX(w, tc) {
    // constant speed with eased start and stop (no speed ramp in the middle)
    const D = Math.abs(w.d), sp = w.sp, ta = 0.18, T = D / sp + ta, dt = clamp(tc - w.ts, 0, T);
    let s; if (dt < ta) s = sp * dt * dt / (2 * ta); else if (dt > T - ta) { const r = T - dt; s = D - sp * r * r / (2 * ta); } else s = sp * ta / 2 + sp * (dt - ta);
    s = clamp(s, 0, D); const v = dt < ta ? sp * dt / ta : dt > T - ta ? sp * (T - dt) / ta : sp;
    return { x: w.x0 + Math.sign(w.d) * s, s, v };
  }

  // ---------- props: on a hand, resting, falling (physics), floating, or part of a group ----------
  function prepShot(sh) {
    sh.ev = (sh.ev || []).slice().sort((p, q) => p.t - q.t);
    sh.clock = clockOf(sh);
    sh.A = (sh.actors || []).map((a) => prepActor(sh, a));
    sh.byId = {}; for (const A of sh.A) sh.byId[A.id] = A;
    // freeze transitions (screen point of the clap)
    sh.waves = [];
    for (const e of sh.ev) {
      const kind = e.do === "freeze" ? "in" : e.do === "release" ? "out" : e._toggle === "freeze" ? "in" : e._toggle === "release" ? "out" : null;
      if (!kind) continue;
      sh.waves.push({ t: e.t, kind, at: e.at || e.who || "hero", pt: e.pt });
    }
    sh.trackOf = {};
    // physics: each dropped or let-go prop gets its own run from that moment, in world time
    const wEnd = sh.clock.w(sh.t1 + 1) + 1;
    for (const p of sh.props || []) {
      const evs = sh.ev.filter((e) => e.prop === p.id);
      for (const e of evs) {
        if (e.do !== "drop" && e.do !== "letgo" && e.do !== "throw") continue;
        const w0 = sh.clock.w(e.t), pos = propPos(sh, p, e.t - 1e-4, true);
        const body = { x: pos.x, y: pos.y, r: p.r || 24, vx: e.vx || 0, vy: e.vy || 0, w: e.spin || 0, e: p.bounce != null ? p.bounce : 0.35, m: 1, buoy: p.kind === "balloon" ? 1.09 : 0, drag: p.kind === "balloon" ? 1.2 : 0.05, wind: p.kind === "balloon" ? 40 : 0 };
        e._track = Physics.run({ bodies: [body], segs: p.segs || [], from: w0, to: wEnd, ground: p.ground != null ? p.ground : 0 });
      }
    }
    // groups: the melon pyramid (topple, freeze, rebuild by the hero, release)
    for (const g of sh.groups || []) {
      const r = g.r || 34, topY = -(g.tableH || 132), slots = Physics.pyramid(g.x, topY, r, g.rows || 4), hw = (g.w || 420) / 2;
      const segs = [[g.x - hw - 10, topY, g.x + hw + 10, topY, "table"], [g.x - hw - 2, topY - 30, g.x - hw - 2, topY, "rimL"], [g.x + hw + 2, topY - 30, g.x + hw + 2, topY, "rimR"]];
      // a stall's front legs and the side board, so melons fall past the table, not through it
      const bodies = slots.map(([x, y], i) => ({ x, y, r, m: 1.2, e: 0.22, mu: 0.6, sleep: true }));
      const top = sh.ev.find((e) => e.do === "topple" && e.group === g.id), reb = sh.ev.find((e) => e.do === "rebuild" && e.group === g.id);
      const events = [];
      if (top) {
        const w = sh.clock.w(top.t), R = rng(g.seed || 5);
        events.push({ w, type: "unseg", tags: [top.side === "left" ? "rimL" : "rimR"] }, { w, type: "wake" });
        const dir = top.side === "left" ? -1 : 1;
        slots.forEach((s, i) => { const row = s[1] < topY - r - 1 ? 1 : 0; events.push({ w: w + 0.001, type: "push", id: i, vx: dir * (row ? 260 + R() * 220 : 120 + R() * 100) * (top.power || 1), vy: -(row ? 120 + R() * 160 : 0) * (top.up || 1) - (row ? 0 : 60 * (top.up || 1) - 60) }); });
      }
      const wf = reb ? sh.clock.w(reb.t) : wEnd;
      const tr1 = Physics.run({ bodies, segs, from: 0, to: reb ? wf + 0.01 : wEnd, events });
      g._tr1 = tr1; g._slots = slots; g._reb = reb; g._segs = segs;
      if (reb) {
        const at = Physics.at(tr1, wf), leave = reb.leave || [];
        const b2 = at.map((s, i) => leave.includes(i) ? { x: s.x, y: s.y, vx: s.vx, vy: s.vy, a: s.a, r, m: 1.2, e: 0.28, mu: 0.6 } : { x: slots[i][0], y: slots[i][1], r, m: 1.2, e: 0.2, fixed: true });
        g._tr2 = Physics.run({ bodies: b2, segs: segs.filter((s) => s[4] !== (top && top.side === "left" ? "rimL" : "rimR")), from: wf, to: wEnd });
        g._wf = wf; g._frozenAt = at;
      }
    }
    // the tap targets: one drop placed at the finger
    sh.taps = sh.ev.filter((e) => e.do === "tap");
  }
  function handOf(sh, who, t, which) { const A = sh.byId[who]; if (!A) return null; const st = actorState(sh, A, t); const h = People.hands(A.look, st); return which === "B" ? h.B : which === "head" ? h.head : which === "chest" ? h.chest : which === "mid" ? [(h.F[0] + h.B[0]) / 2, (h.F[1] + h.B[1]) / 2] : h.F; }
  function propPos(sh, p, t, noPhys) {
    // replay this prop's events up to t
    let mode = { m: "rest", x: p.x || 0, y: p.y || 0, a: p.a || 0 };
    if (p.on) { const [who, hand] = p.on.split("."); mode = { m: "hand", who, hand: hand || "F" }; }
    let trackE = null, grabT = null, from = null;
    for (const e of sh.ev) {
      if (e.prop !== p.id || e.t > t) continue;
      if ((e.do === "drop" || e.do === "letgo" || e.do === "throw") && !noPhys) { trackE = e; mode = { m: "phys" }; }
      else if (e.do === "grab" || e.do === "give" || e.do === "catch") { from = propPos(sh, p, e.t - 1e-4, noPhys); mode = { m: "hand", who: e.do === "give" ? e.to : e.who, hand: e.hand || "F" }; grabT = e.t; trackE = null; }
      else if (e.do === "put") { mode = { m: "rest", x: e.x, y: e.y, a: 0 }; }
    }
    if (mode.m === "phys" && trackE && trackE._track) { const s = Physics.at(trackE._track, sh.clock.w(t))[0]; return { x: s.x, y: s.y, a: s.a, vx: s.vx, vy: s.vy, free: true }; }
    if (mode.m === "hand") {
      const h = handOf(sh, mode.who, t, mode.hand) || [0, 0], off = p.handOff || [0, 0], dir = (actorState(sh, sh.byId[mode.who], t).dir || 1);
      let pos = { x: h[0] + off[0] * dir, y: h[1] + off[1], a: (p.handA || 0) * dir, dir };
      if (grabT != null && from) { const u = smooth((t - grabT) / 0.28); pos = { x: lerp(from.x, pos.x, u), y: lerp(from.y, pos.y, u), a: lerp(from.a || 0, pos.a, u), dir }; }
      return pos;
    }
    return mode;
  }

  // ---------- the camera ----------
  function camAt(sh, t) {
    const c = sh.cam || {}, base = { x: c.x != null ? c.x : 0, y: c.y != null ? c.y : -330, zoom: c.zoom || 1 };
    let cam = Object.assign({}, base);
    const u = smoother((t - sh.t0) / Math.max(0.5, sh.t1 - sh.t0));
    const mv = c.move || "still";
    if (mv === "push") cam.zoom = base.zoom * (1 + (c.amt || 0.12) * u);
    if (mv === "pull") cam.zoom = base.zoom * (1 + (c.amt || 0.12) * (1 - u));
    if ((mv === "pan" || mv === "push" || mv === "pull") && c.to) { cam.x = lerp(base.x, c.to.x != null ? c.to.x : base.x, u); cam.y = lerp(base.y, c.to.y != null ? c.to.y : base.y, u); if (c.to.zoom) cam.zoom = lerp(base.zoom, c.to.zoom, u); }
    if (mv === "follow" && c.on && sh.byId[c.on]) {
      // a box average of where he was over the last 0.7 s: the camera trails him softly, never ahead, never jerky
      let s = 0; const n = 8; for (let i = 0; i < n; i++) s += actorState(sh, sh.byId[c.on], t - 0.7 * i / (n - 1)).x;
      cam.x = s / n + (c.lead || 0) + (c.dx || 0);
      if (c.amt) cam.zoom = base.zoom * (1 + c.amt * u);
    }
    // explicit camera moves on words
    for (const e of sh.ev) if (e.do === "cam" && t >= e.t && e.t >= sh.t0 - 1e-6 && e.t < sh.t1) {
      const k = smoother((t - e.t) / (e.dur || 1.2)), to = e.to || {};
      const from = Object.assign({}, cam);
      if (to.x != null) cam.x = lerp(from.x, to.x, k); if (to.y != null) cam.y = lerp(from.y, to.y, k); if (to.zoom != null) cam.zoom = lerp(from.zoom, to.zoom, k);
    }
    // a soft impact: 6 px at most, gone in half a second
    let sx = 0, sy = 0;
    for (const e of sh.ev) if (e.do === "shake" && t >= e.t && t < e.t + 0.6) { const k = Math.exp(-(t - e.t) * 7) * Math.min(6, e.amp || 5); sx += k * Math.sin((t - e.t) * 70); sy += k * Math.cos((t - e.t) * 53); }
    cam.shake = [sx, sy];
    return cam;
  }

  // ---------- rain: drops in three depths, streaks while falling, beads when time stands still ----------
  function rain(ctx, cam, sh, t, w, rate, which) {
    const dens = sh.rain === true ? 1 : +sh.rain || 0; if (!dens) return;
    // far, middle (behind the people) and near (in front of them, big and soft). While time runs the rain is calm:
    // about half of the drops, thin, slow and faint; every drop shows as a hanging bead only in a freeze
    const L = which === "back" ? [[0.5, 60, 0.9, 3], [0.85, 40, 1.25, 3]] : [[1.3, 12, 2.3, 2]];
    // the near drops pass in front of the people, but never over a face: a bead hanging on an eye reads as a broken eye
    const faces = which === "back" ? [] : (sh.A || []).map((A) => { const h = !A.a.hidden && handOf(sh, A.id, t, "head"); if (!h) return null; const [fx, fy] = toScreen(cam, 1, h[0], h[1]); return [fx, fy, 84 * cam.zoom * (A.a.scale || 1)]; }).filter(Boolean);
    for (const [d, n0, s, m] of L) {
      // each drop's column is fixed in the world, so drops never slide when the camera moves or pushes in
      const r = layer(ctx, cam, d, scale), span = 1600, Y0 = -1350, cell = 1920 / (n0 * dens) * 0.72, v = 600 * (0.8 + 0.4 * d);
      for (let c = Math.floor((r.x0 - 40) / cell); c <= Math.ceil((r.x1 + 40) / cell); c++) for (let j = 0; j < m; j++) {
        const R1 = hash(c, d * 100 | 0, (sh.seed || 1) + j * 31), R2 = hash(c, 7 + j * 13, d * 100 | 0);
        const sx = c * cell + R1 * cell, sy = Y0 + (((R2 * span + v * w) % span) + span) % span;
        if (sy < r.y0 - 40 || sy > r.y1 + 40) continue;
        if (faces.length) { const [px, py] = toScreen(cam, d, sx, sy); if (faces.some(([fx, fy, fr]) => (px - fx) ** 2 + (py - fy) ** 2 < fr * fr)) continue; }
        const len = Math.max(0, v * 0.04 * rate) * s, calm = hash(c, 41 + j * 7, d * 100 | 0) < 0.5;
        if (len > 3 && calm) { ctx.beginPath(); ctx.moveTo(sx - len * 0.05, sy - len); ctx.lineTo(sx, sy); ctx.lineWidth = 1.5 * s; ctx.strokeStyle = CA("#E4EDF5", d > 1 ? 0.26 : 0.42); ctx.lineCap = "round"; ctx.stroke(); }
        if (rate < 0.6) {
          // a hanging drop: a short bead with a faint trail above it, a dark rim and a bright point
          const a = (1 - rate / 0.6) * (d > 1 ? 0.8 : 1), rx = 3.6 * s, ry = 6 * s;
          ctx.globalAlpha = a;
          ctx.beginPath(); ctx.moveTo(sx, sy - ry * 3.2); ctx.lineTo(sx, sy - ry); ctx.lineWidth = rx * 0.7; ctx.strokeStyle = "rgba(225,238,250,0.35)"; ctx.lineCap = "round"; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(sx, sy - ry * 1.7); ctx.quadraticCurveTo(sx + rx * 1.25, sy - ry * 0.1, sx, sy + ry); ctx.quadraticCurveTo(sx - rx * 1.25, sy - ry * 0.1, sx, sy - ry * 1.7); ctx.closePath();
          ctx.fillStyle = "rgba(226,240,252,0.9)"; ctx.fill(); ctx.lineWidth = Math.max(1, 1.1 * s); ctx.strokeStyle = "rgba(70,92,120,0.75)"; ctx.stroke();
          ctx.beginPath(); ctx.arc(sx - rx * 0.35, sy - ry * 0.05, rx * 0.36, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,1)"; ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      // splashes on the ground in the near layers: little crowns, held still in a freeze
      if (d >= 0.85) {
        const rr = layer(ctx, cam, 1, scale);
        for (let i = 0; i < 16 * dens; i++) {
          if (rate > 0.6 && hash(i, 29) < 0.5) continue;   // calm rain: half the splashes while time runs
          const per = 0.5 + hash(i, 3) * 0.4, ph = ((w + hash(i, 5) * per) % per) / per; if (ph > 0.3) continue;
          const x = rr.x0 + hash(i, 11, Math.floor((w + hash(i, 5) * per) / per)) * (rr.x1 - rr.x0), y = -6 + hash(i, 17) * 90, k = ph / 0.3;
          ctx.strokeStyle = CA("#E3EDF5", 0.7 * (1 - k)); ctx.lineWidth = 2.5;
          for (const a of [-0.9, -0.3, 0.3, 0.9]) { ctx.beginPath(); ctx.moveTo(x + a * 6 * k, y); ctx.lineTo(x + a * 18 * (0.4 + k), y - 16 * Math.sin(Math.PI * Math.min(1, k * 1.4)) - 2); ctx.stroke(); }
        }
      }
    }
  }
  // the tapped drop: a big bead at the fingertip, then a burst of spray that hangs
  function taps(ctx, cam, sh, t) {
    layer(ctx, cam, 1, scale);
    for (const e of sh.taps || []) {
      if (!e._pt) { const h = handOf(sh, e.who || "hero", e.t, "F"), d = actorState(sh, sh.byId[e.who || "hero"], e.t).dir || 1; e._pt = [h[0] + 26 * d, h[1] - 2]; }
      const [x, y] = e._pt;
      if (t < e.t) { ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.quadraticCurveTo(x + 16, y, x, y + 15); ctx.quadraticCurveTo(x - 16, y, x, y - 24); ctx.fillStyle = CA("#EAF4FB", 0.92); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = CA("#5F7489", 0.8); ctx.stroke(); circle(ctx, x - 4, y - 3, 4, "#FFFFFF", 0); continue; }
      const k = easeOut((t - e.t) / 0.22), wd = Math.max(0, sh.clock.w(t) - sh.clock.w(e.t) - 0.02), fall = 1175 * wd * wd, fade = clamp(1 - wd / 0.7, 0, 1); if (fade <= 0) continue; ctx.globalAlpha = fade;
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + hash(i, 3) * 0.5, dd = (20 + hash(i, 9) * 70) * k, rr = 2.5 + hash(i, 4) * 4.5, px = x + Math.cos(a) * dd, py = y + Math.sin(a) * dd * 0.8 + fall * (0.8 + 0.4 * hash(i, 6)); ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fillStyle = CA("#EAF4FB", 0.95); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = CA("#5F7489", 0.75); ctx.stroke(); circle(ctx, px - rr * 0.3, py - rr * 0.3, Math.max(1, rr * 0.35), "#FFFFFF", 0); }
      if (t - e.t < 0.3) { ctx.beginPath(); ctx.arc(x, y, 10 + 40 * k, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; ctx.stroke(); } ctx.globalAlpha = 1;
    }
  }

  // ---------- the scene of a shot at film time t, frozen or not ----------
  function drawScene(c, sh, t, frozenPass) {
    const cam = camAt(sh, t), w = sh.clock.w(t), rate = sh.clock.rate(t);
    S.FZ = frozenPass ? 1 : 0;
    c.setTransform(scale, 0, 0, scale, 0, 0); c.fillStyle = "#FF00FE"; c.fillRect(0, 0, 1920, 1080);   // a sentinel the edge check looks for
    Places.back(c, cam, Object.assign(Object.create(sh), { wt: w }), scale);
    rain(c, cam, sh, t, w, rate, "back");
    layer(c, cam, 1, scale);
    // props behind people, the people (by depth), props in front
    const states = sh.A.map((A) => ({ A, st: actorState(sh, A, t) }));
    const zz = (A) => (A.a.z != null ? A.a.z : A.id === "hero" ? 1 : 0); states.sort((p, q) => zz(p.A) - zz(q.A));
    drawProps(c, cam, sh, t, w, rate, "back");
    for (const { A, st } of states) {
      if (A.a.hidden) continue;
      const keep = A.outside || (A.a.keepColor);
      if (keep) S.FZ = 0;
      if (A.a.glow || sh.ev.some((e) => e.do === "glow" && e.who === A.id && t >= e.t && t < e.t + (e.dur || 1))) glowAt(c, st);
      if (A.a.clip) {
        // a reflection: drawn inside the mirror's glass, then a few soft streaks of light over it, near the edges so
        // they never cross the face or the hair
        const [x, y, w2, h2] = A.a.clip; c.save(); K.rrect(c, x, y, w2, h2, 16); c.clip(); People.draw(c, A.look, st);
        c.globalAlpha = 0.22; c.fillStyle = "#FFFFFF"; for (const [a, b] of [[0.04, 46], [0.18, 20], [0.93, 34]]) { c.beginPath(); c.moveTo(x + w2 * a, y); c.lineTo(x + w2 * a + b, y); c.lineTo(x + w2 * a + b - h2 * 0.4, y + h2); c.lineTo(x + w2 * a - h2 * 0.4, y + h2); c.closePath(); c.fill(); }
        c.restore();
      } else People.draw(c, A.look, st);
      S.FZ = frozenPass ? 1 : 0;
    }
    drawProps(c, cam, sh, t, w, rate, "front");
    groups(c, cam, sh, t, w);
    taps(c, cam, sh, t);
    Places.front(c, cam, sh, scale);
    rain(c, cam, sh, t, w, rate, "front");
    lines(c, sh, t);
    S.FZ = 0; S.tone = "";
    return cam;
  }
  function glowAt(c, st) { const g = c.createRadialGradient(st.x, (st.y || 0) - 220, 20, st.x, (st.y || 0) - 220, 300); g.addColorStop(0, "rgba(255,236,170,0.35)"); g.addColorStop(1, "rgba(255,236,170,0)"); c.fillStyle = g; c.fillRect(st.x - 320, (st.y || 0) - 540, 640, 640); }
  function lines(c, sh, t) {
    for (const e of sh.ev) if (e.do === "lines" && t >= e.t && t < e.t + (e.dur || 0.8)) {
      const k = (t - e.t) / (e.dur || 0.8), a = Math.sin(Math.PI * k) * 0.55; c.setTransform(scale, 0, 0, scale, 0, 0);
      for (let i = 0; i < 26; i++) { const y = hash(i, 3) * 1080, x = ((hash(i, 5) * 1920 - t * 2600 * (e.dir || -1)) % 2200 + 2200) % 2200 - 140, L = 120 + hash(i, 7) * 260; c.beginPath(); c.moveTo(x, y); c.lineTo(x + L, y); c.lineWidth = 3 + hash(i, 9) * 4; c.strokeStyle = `rgba(255,255,255,${a})`; c.stroke(); }
    }
  }
  function drawProps(c, cam, sh, t, w, rate, pass) {
    for (const p of sh.props || []) {
      if (!!(p.front != null ? p.front : p.kind === "mosquito") !== (pass === "front")) continue;
      const evs = sh.ev.filter((e) => e.prop === p.id);
      if (p.from != null && t < p.from) continue; if (p.until != null && t >= p.until) continue;
      if (p.kind === "mosquito") { const keep = rate < 0.05; const x = p.x + 30 * Math.sin(w * 1.7) + 12 * Math.sin(w * 4.1), y = p.y + 14 * Math.sin(w * 2.3); Props.draw(c, "mosquito", x, y, 0.08 * Math.sin(w * 3), { flap: keep ? 0 : w * 90 }); continue; }
      const pos = propPos(sh, p, t);
      const o = Object.assign({}, p);
      // a ring lasts in world time, so a freeze holds the clock mid-shake with its ring lines hanging
      if (p.kind === "alarm") { const re = evs.find((e) => e.do === "ring" && t >= e.t && w - sh.clock.w(e.t) < (e.dur || 1.5)); o.ring = re ? w - sh.clock.w(re.t) + 0.01 : 0; }
      if (p.kind === "glass") { const pe = sh.ev.find((e) => e.do === "pour" && e.into === p.id); if (pe) { const w0 = sh.clock.w(pe.t), w1 = w0 + (pe.dur || 2.4); o.level = lerp(p.level || 0.05, pe.level || 0.75, smooth((w - w0) / (w1 - w0))); } }
      if (p.kind === "phone" && evs.some((e) => e.do === "lit" && t >= e.t)) o.lit = true;
      let a = pos.a || 0;
      if (p.kind === "dallah") { const pe = sh.ev.find((e) => e.do === "pour" && e.prop === p.id); if (pe) { const w0 = sh.clock.w(pe.t), w1 = w0 + (pe.dur || 2.4); a = lerp(0, 0.62, smooth((w - w0) / 0.4)) * (w < w1 ? 1 : 1 - smooth((w - w1) / 0.5)); a *= pos.dir || 1; } }
      if (p.kind === "balloon") balloonString(c, sh, p, pos, t, w);
      c.save(); if ((pos.dir || 1) < 0 && p.kind !== "balloon") { c.translate(pos.x, pos.y); c.scale(-1, 1); Props.draw(c, p.kind, 0, 0, -a, o); } else Props.draw(c, p.kind, pos.x, pos.y, a, o); c.restore();
      if (p.kind === "dallah") pour(c, sh, p, pos, a, t, w, rate);
    }
  }
  function balloonString(c, sh, p, pos, t, w) {
    // a balloon on a hand floats above it; let go, its string trails below it
    if (!pos.free) { pos.x += 10 * Math.sin(w * 1.3); pos.y -= 150; }
    const end = pos.free ? [pos.x - 6 + 8 * Math.sin(w * 3), pos.y + 150] : [pos.x - 10 * Math.sin(w * 1.3), pos.y + 150];
    c.beginPath(); c.moveTo(pos.x, pos.y + 4); c.bezierCurveTo(pos.x + 14, pos.y + 50, end[0] - 14, end[1] - 60, end[0], end[1]); c.lineWidth = 2.5; c.strokeStyle = C(INK); c.stroke();
  }
  function pour(c, sh, p, pos, a, t, w, rate) {
    const pe = sh.ev.find((e) => e.do === "pour" && e.prop === p.id); if (!pe) return;
    const g = (sh.props || []).find((q) => q.id === pe.into); if (!g) return;
    const w0 = sh.clock.w(pe.t) + 0.25, w1 = sh.clock.w(pe.t) + (pe.dur || 2.4); if (w < w0) return;
    const gp = propPos(sh, g, t), dir = pos.dir || 1;
    const sx = pos.x + dir * (72 * Math.cos(a * dir) + 60 * Math.sin(a * dir)), sy = pos.y + (-60 * Math.cos(a * dir) + 72 * Math.sin(a * dir));
    const ex = gp.x, ey = gp.y - 34;
    const grow = clamp((w - w0) / 0.22, 0, 1), cut = w > w1 ? clamp((w - w1) / 0.3, 0, 1) : 0;
    // the stream: a falling arc from the spout to the glass (control point lifted on the spout side)
    const P = (u) => { const mx = lerp(sx, ex, 0.35), my = Math.min(sy, ey) - 50; const x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex, y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ey; return [x, y]; };
    const u0 = cut, u1 = grow;
    if (u1 <= u0) return;
    const N = 30;
    for (const [lw, col] of [[15, INK], [10, "#B5531E"], [3.5, "#F2A060"]]) {
      c.beginPath(); for (let i = 0; i <= N; i++) { const u = lerp(u0, u1, i / N), q = P(u), wob = rate > 0.05 ? Math.sin(u * 20 - w * 30) * 1.2 : 0; if (i) c.lineTo(q[0] + wob, q[1]); else c.moveTo(q[0] + wob, q[1]); }
      c.lineWidth = lw; c.lineCap = "round"; c.strokeStyle = C(col); c.stroke();
    }
    // droplets near the glass, held in the air when time stands still
    for (let i = 0; i < 5; i++) { const u = clamp(u1 - 0.04 - i * 0.03, u0, 1), q = P(u); circle(c, q[0] + (i - 2) * 6, q[1] + 10 + i * 4, 3.2, "#C8642A", 1.5); }
  }
  function groups(c, cam, sh, t, w) {
    for (const g of sh.groups || []) {
      let pts;
      if (!g._reb || w < g._wf - 1e-6 || (g._reb && t < g._reb.t)) pts = Physics.at(g._tr1, Math.min(w, g._wf || 1e9));
      else {
        const re = g._reb, frozen = g._frozenAt, leave = re.leave || [], n = frozen.length, dur = re.dur || 2.4;
        // in the freeze: each melon flies back to its slot in turn (the hero carries them, in his own time)
        if (t < re.t + dur || sh.clock.rate(t) < 0.02) {
          const order = frozen.map((s, i) => i).filter((i) => !leave.includes(i)).sort((p, q) => g._slots[p][1] - g._slots[q][1] || 0).reverse();
          pts = frozen.map((s) => ({ x: s.x, y: s.y, a: s.a }));
          order.forEach((i, k) => { const t0 = re.t + (k / order.length) * dur * 0.92, u = smooth((t - t0) / (dur / order.length * 1.4)); const s = frozen[i], d = g._slots[i]; const arc = Math.sin(Math.PI * u) * 60; pts[i] = { x: lerp(s.x, d[0], u), y: lerp(s.y, d[1], u) - arc, a: lerp(s.a, 0, u) }; });
        } else pts = Physics.at(g._tr2, w);
      }
      for (const s of pts) Props.draw(c, g.kind || "melon", s.x, s.y, s.a, {});
    }
  }

  // ---------- the freeze composite ----------
  function waveState(sh, t, cam) {
    let state = sh.frozen ? 1 : 0, cur = null;
    for (const wv of sh.waves) { if (wv.t > t) break; cur = wv; }
    if (!cur) return { frozen: state };
    const k = (t - cur.t) / WAVE;
    if (k >= 1) return { frozen: cur.kind === "in" ? 1 : 0 };
    // the clap point on the screen
    let pt = cur.pt;
    if (!pt) { const who = typeof cur.at === "string" ? cur.at : "hero"; const h = handOf(sh, who, cur.t, "mid") || [0, -250]; pt = toScreen(cam, 1, h[0], h[1]); }
    return { frozen: cur.kind === "in" ? 0 : 1, wave: { kind: cur.kind, x: pt[0], y: pt[1], k } };
  }
  function composite(sh, t) {
    const cam0 = camAt(sh, t), ws = waveState(sh, t, cam0);
    if (!ws.wave) { drawScene(ctx, sh, t, ws.frozen === 1); if (ws.frozen === 1) coldVeil(ctx, 1); return; }
    const a = bufA.getContext("2d"), b = bufB.getContext("2d");
    drawScene(a, sh, t, false); drawScene(b, sh, t, true); coldVeil(b, 1);
    const { x, y, k, kind } = ws.wave, R = Math.pow(k, 1.1) * 2350 + 10, soft = 110;
    // the frozen pass inside the circle (a freeze) or outside it (a release)
    const top = kind === "in" ? b : a, under = kind === "in" ? bufA : bufB, over = kind === "in" ? bufB : bufA;
    const m = top; m.save(); m.setTransform(scale, 0, 0, scale, 0, 0); m.globalCompositeOperation = "destination-in";
    const g = m.createRadialGradient(x, y, Math.max(0, R - soft), x, y, R + soft); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
    m.fillStyle = g; m.fillRect(0, 0, 1920, 1080); m.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(under, 0, 0); ctx.drawImage(over, 0, 0);
    // the wave front: a thin bright ring
    ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.lineWidth = 10; ctx.strokeStyle = `rgba(235,245,255,${0.45 * (1 - k)})`; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - k)})`; ctx.stroke(); ctx.restore();
    // the clap's own small flash at the hands
    if (k < 0.3) { ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); const f = 1 - k / 0.3; const g2 = ctx.createRadialGradient(x, y, 2, x, y, 120); g2.addColorStop(0, `rgba(255,255,255,${0.75 * f})`); g2.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g2; ctx.fillRect(x - 130, y - 130, 260, 260); ctx.restore(); }
  }
  function coldVeil(c, k) {                            // a cool edge in the frozen world
    c.save(); c.setTransform(scale, 0, 0, scale, 0, 0);
    const g = c.createRadialGradient(960, 540, 420, 960, 540, 1150); g.addColorStop(0, "rgba(30,48,72,0)"); g.addColorStop(1, `rgba(30,48,72,${0.32 * k})`);
    c.fillStyle = g; c.fillRect(0, 0, 1920, 1080); c.restore();
  }

  // ---------- captions and the counter (never tinted) ----------
  const CAP = { font: '800 56px "Baloo Bhaijaan 2"', y: 992, padX: 34, padY: 12, gap: 16 };
  function captions(t) {
    if (F.captions === false || !F.cards) return;
    const card = F.cards.find((c) => t >= c.t0 && t < c.t1); if (!card) return;
    ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.font = CAP.font; ctx.direction = "rtl"; ctx.textBaseline = "middle"; ctx.textAlign = "right";
    const ws = card.words.map((w) => ({ ...w, wd: ctx.measureText(w.w).width })), sp = CAP.gap, total = ws.reduce((s, w) => s + w.wd, 0) + sp * (ws.length - 1);
    const bw = total + CAP.padX * 2, bh = 82, bx = 960 - bw / 2;
    // the caption never covers a face or a thing in flight: when one would sit under it during the card, the whole card
    // goes to the top (decided once per card, so a line never jumps while it is read)
    if (card._y == null) {
      const under = (y) => { let n = 0; for (let i = 0; i <= 6; i++) {
        const tt = lerp(card.t0, Math.max(card.t0, card.t1 - 0.02), i / 6), sh = shotAt(tt); if (!sh) continue;
        const cam = camAt(sh, tt), z = cam.zoom, hit = (sx, sy, r) => sy + r > y - bh / 2 - 8 && sy - r < y + bh / 2 + 8 && sx + r > bx - 8 && sx - r < bx + bw + 8;
        for (const A of sh.A || []) { const h = handOf(sh, A.id, tt, "head"); if (h) { const [sx, sy] = toScreen(cam, 1, h[0], h[1]); if (hit(sx, sy, 72 * z * (A.a.scale || 1))) n++; } }
        for (const p of sh.props || []) { const q = propPos(sh, p, tt); if (q && q.free) { const [sx, sy] = toScreen(cam, 1, q.x, q.y); if (hit(sx, sy, (p.r || 30) * z + 10)) n++; } }
      } return n; };
      const top = 92, nb = under(CAP.y);
      const cnt = (shotAt(card.t0) || {}).counter;
      card._y = nb && under(top) < nb && (!cnt || bx > 600) ? top : CAP.y;
    }
    const cy = card._y, by = cy - bh / 2;
    const k = clamp((t - card.t0) / 0.12, 0, 1);
    ctx.globalAlpha = k; rrect(ctx, bx, by, bw, bh, 22); ctx.fillStyle = "rgba(20,15,13,0.7)"; ctx.fill();
    let x = bx + bw - CAP.padX;
    for (const w of ws) {
      const on = t >= w.t0 - 0.02, cur = on && (t < w.t1 + 0.05 || w === ws[ws.length - 1]) && t >= w.t0 - 0.02;
      ctx.lineWidth = 7; ctx.strokeStyle = "rgba(20,15,13,0.9)"; ctx.lineJoin = "round";
      ctx.globalAlpha = k * (on ? 1 : 0.42);
      ctx.strokeText(w.w, x, cy + 2); ctx.fillStyle = cur ? "#FFD447" : "#FFFFFF"; ctx.fillText(w.w, x, cy + 2);
      x -= w.wd + sp;
    }
    ctx.restore();
  }
  function counter(sh, t) {
    const c = sh.counter; if (!c) return;
    let val = c.value != null ? String(c.value) : "";
    if (c.from != null) {
      const t0 = c.t0 != null ? c.t0 : sh.t0, t1 = c.t1 != null ? c.t1 : sh.t1;
      let v;
      if (c.run === "frozen") { // it runs only while the world stands still
        let acc = 0; const n = 60; for (let i = 0; i < n; i++) { const tt = lerp(t0, Math.min(t, t1), (i + 0.5) / n); acc += (1 - sh.clock.rate(tt)) * (Math.min(t, t1) - t0) / n; } v = c.from + acc * (c.per || 1);
      } else v = lerp(c.from, c.to, smoother((t - t0) / Math.max(0.1, t1 - t0)));
      val = fmt(v, c.fmt, c.unit);
    }
    if (val === "٠" || val === "0") val = "صفر";          // a lone Arabic zero reads as a dot
    const appear = clamp((t - sh.t0) / 0.25, 0, 1);
    ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.globalAlpha = appear; ctx.direction = "rtl"; ctx.textBaseline = "middle";
    ctx.font = '700 30px "Baloo Bhaijaan 2"'; const lw = ctx.measureText(c.label || "").width; ctx.font = '800 46px "Baloo Bhaijaan 2"'; const vw = ctx.measureText(val).width;
    const pad = 24, gap = 18, wdt = pad * 2 + lw + gap + vw, y = 40, h = 74;
    // top-left, or top-right when a face would be under it in this shot (decided once per shot)
    if (sh._cntX == null) {
      let n = 0; for (let i = 0; i <= 6; i++) { const tt = lerp(sh.t0, sh.t1 - 0.02, i / 6), cam = camAt(sh, tt), z = cam.zoom;
        for (const A of sh.A || []) { const hh = handOf(sh, A.id, tt, "head"); if (!hh) continue; const [sx, sy] = toScreen(cam, 1, hh[0], hh[1]), r = 72 * z * (A.a.scale || 1); if (sy - r < y + h + 8 && sx - r < 44 + 520) n++; } }
      sh._cntX = n ? 1920 - 44 - 520 : 44;
    }
    const x = sh._cntX > 44 ? 1920 - 44 - wdt : 44;
    rrect(ctx, x, y, wdt, h, 20); ctx.fillStyle = "rgba(20,15,13,0.72)"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.stroke();
    ctx.textAlign = "right"; ctx.font = '700 30px "Baloo Bhaijaan 2"'; ctx.fillStyle = "#F3EDE2"; ctx.fillText(c.label || "", x + wdt - pad, y + h / 2 + 2);
    ctx.font = '800 46px "Baloo Bhaijaan 2"'; ctx.fillStyle = "#FFD447"; ctx.fillText(val, x + wdt - pad - lw - gap, y + h / 2 + 3);
    ctx.restore();
  }
  function fmt(v, f, unit) {
    if (f === "clock") { const m = Math.floor(v / 60), s = Math.floor(v % 60); return K.AR_DIGITS(`${m}:${String(s).padStart(2, "0")}`); }
    if (f === "hm") { const h = Math.floor(v), m = Math.floor((v - h) * 60); return K.AR_DIGITS(`${h}:${String(m).padStart(2, "0")}`); }
    if (f === "age") { const base = (unit && +unit) || 17, days = Math.floor(v), y = base + Math.floor(days / 365), d = days % 365; return K.AR_DIGITS(d ? `${y} سنة و${d} يوم` : `${y} سنة`); }
    return K.AR_DIGITS(String(Math.round(v))) + (unit ? " " + unit : "");
  }

  // ---------- storyboard, thumbnails and the look sheet ----------
  function boardEntry(e) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (e.lineup) return lineup(e);
    const sh = shotAt(e.t); let saved = null, keep = null;
    if (e.cam && sh) { saved = sh.cam; sh.cam = Object.assign({}, sh.cam, e.cam, { move: "still" }); }
    if (e.empty && sh) { keep = [sh.A, sh.props, sh.groups, sh.taps]; sh.A = []; sh.props = []; sh.groups = []; sh.taps = []; }
    if (sh) composite(sh, e.t); if (saved) sh.cam = saved;
    if (keep) { [sh.A, sh.props, sh.groups, sh.taps] = keep; }
    if (e.paper !== false) K.paper(ctx, scale, 0.05);
    if (e.captions) captions(e.t);
    if (e.counter && sh) counter(sh, e.t);
    if (e.words) thumbWords(e);
    if (e.label) { ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.font = '800 46px "Baloo Bhaijaan 2"'; ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "middle"; const w = ctx.measureText(e.label).width; rrect(ctx, 1880 - w - 40, 30, w + 40, 72, 18); ctx.fillStyle = "rgba(20,15,13,0.78)"; ctx.fill(); ctx.fillStyle = "#FFFFFF"; ctx.fillText(e.label, 1860, 68); ctx.restore(); }
  }
  function thumbWords(e) {
    ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.direction = "rtl"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    const side = e.side || "right", cx = side === "right" ? 1430 : side === "left" ? 490 : 960;
    const lines = e.words, n = lines.length, size = e.size || 230, gapY = size * 0.98;
    lines.forEach((ln, i) => {
      const s = (typeof ln === "object" ? ln.size : null) || size, text = typeof ln === "object" ? ln.t : ln, col = (typeof ln === "object" && ln.c) || (i === (e.yellow == null ? 1 : e.yellow) ? "#FFD23A" : "#FFFFFF");
      ctx.font = `${s}px Lalezar`; let fs = s; while (ctx.measureText(text).width > 860 && fs > 60) { fs -= 8; ctx.font = `${fs}px Lalezar`; }
      const y = (e.y || 540) + (i - (n - 1) / 2) * gapY;
      ctx.textAlign = "center"; ctx.lineWidth = fs * 0.2; ctx.strokeStyle = "#1A0F0C"; ctx.strokeText(text, cx, y); ctx.lineWidth = fs * 0.08; ctx.strokeStyle = "#1A0F0C";
      ctx.fillStyle = col; ctx.fillText(text, cx, y);
    });
    ctx.restore();
  }
  function lineup(e) {
    // a row of people on a plain warm backdrop, each with a label: the cast sheet and the hero's A/B look sheet
    ctx.setTransform(scale, 0, 0, scale, 0, 0); S.FZ = 0; S.tone = "";
    const g = ctx.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, "#F3E6CF"); g.addColorStop(1, "#E4CFAE"); ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
    ctx.fillStyle = "#D2B48C"; ctx.fillRect(0, 840, 1920, 240); ctx.beginPath(); ctx.moveTo(0, 840); ctx.lineTo(1920, 840); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    const L = e.lineup, n = L.length, gap = 1920 / n, zs = e.zoom || 1;
    L.forEach((p, i) => {
      const x = gap * (i + 0.5), look = p.id === "hero" ? Object.assign({}, People.HERO, F.hero || {}, p.look || {}) : Object.assign({}, (F.cast || {})[p.id] || {}, p.look || {});
      ctx.save(); ctx.translate(x, 840); ctx.scale(zs, zs);
      People.draw(ctx, look, { id: p.id || "x" + i, x: 0, y: 0, dir: p.dir || 1, pose: p.pose || "idle", prev: p.pose || "idle", u: 1, expr: p.expr || "calm", t: 1, phase: 0, turn: 1 });
      ctx.restore();
      if (p.label) { ctx.save(); ctx.font = '800 40px "Baloo Bhaijaan 2"'; ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = INK; ctx.fillText(p.label, x, 960); ctx.restore(); }
    });
    if (e.title) { ctx.save(); ctx.font = '800 54px "Baloo Bhaijaan 2"'; ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.fillStyle = INK; ctx.fillText(e.title, 960, 80); ctx.restore(); }
  }

  // ---------- frames ----------
  // a shot is a camera on a scene: it sees the scene's world (actors, props, events, clock) through its own prototype
  let SH = [];
  function shotAt(t) { const s = SH; for (let i = 0; i < s.length; i++) if (t < s[i].t1 || i === s.length - 1) return s[i]; return s[s.length - 1]; }
  function renderAt(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sh = shotAt(t);
    composite(sh, t);
    K.paper(ctx, scale, 0.05);
    counter(sh, t);
    captions(t);
  }
  function mount(canvas) {
    F = window.FILM; cv = canvas; CW = F.W || 1920; CH = F.H || 1080; scale = CW / 1920;
    cv.width = CW; cv.height = CH; ctx = cv.getContext("2d");
    bufA = document.createElement("canvas"); bufB = document.createElement("canvas"); bufA.width = bufB.width = CW; bufA.height = bufB.height = CH;
    const scenes = F.scenes || F.shots.map((s) => s);
    for (const sc of scenes) prepShot(sc);
    SH = F.scenes ? F.shots.map((s) => Object.assign(Object.create(scenes[s.scene]), s)) : scenes;
  }
  function entry(i) { return F.board[i]; }
  // where each dropped, let-go or thrown thing (not a balloon) first hits the ground or a shelf, in film time: the
  // build gives it a thud there (a thing caught, given or put down before it lands makes none)
  function landings(film) {
    F = film; const out = [], scenes = film.scenes || film.shots;
    for (const sc of scenes) {
      prepShot(sc);
      for (const p of sc.props || []) {
        if (p.kind === "balloon") continue;
        for (const e of sc.ev) {
          if (e.prop !== p.id || !e._track || e.sound === false) continue;
          const tr = e._track, next = sc.ev.find((x) => x !== e && x.prop === p.id && x.t > e.t && /^(grab|give|catch|put|drop|letgo|throw)$/.test(x.do));
          let hit = null;
          for (let k = 1; k < tr.n; k++) { const v0 = tr.T[(k - 1) * tr.m * 5 + 4], v1 = tr.T[k * tr.m * 5 + 4]; if (v0 > 260 && v1 < v0 * 0.5) { hit = { w: tr.from + k * Physics.DT, v: v0 }; break; } }
          if (!hit) continue;
          const end = Math.min(sc.t1, next ? next.t : Infinity); let t = e.t;
          while (t < end && sc.clock.w(t) < hit.w) t += 1 / 240;
          if (t >= end) continue;
          out.push({ t: +t.toFixed(3), prop: p.id, kind: p.kind, v: Math.round(hit.v) });
        }
      }
    }
    return out;
  }
  window.Film = { mount, renderAt, boardEntry, entry, shotAt, camAt, actorState, handOf, waveState, landings };
})();
/* English footer: the film runtime of «ماذا لو خام»: per-shot world clocks (freeze, release, slow motion), actors replayed
 * from their events (walks, poses, claps, taps, jumps), props on hands, at rest, falling or floating with physics, the
 * melon pyramid that topples, hangs and is rebuilt, the freeze drawn as two passes through a growing mask with a ring
 * at its front, rain as streaks or hanging beads, a counter top-left, captions at the bottom inside their box. */
