/* «ماذا لو خام» — props and a small deterministic 2D physics.
 *   Props.draw(ctx, kind, x, y, angle, o)   melon, dallah, glass, phone, ball, balloon, alarm, card, books, mosquito, cup
 *   Physics.run({bodies, segs, from, to, events})  -> a track; Physics.at(track, worldTime) -> [{x,y,a,vx,vy}] per body
 * The physics: fixed step 1/240 s, gravity 2350 px/s² (a grown man is about 425 px, 1.75 m), circles against circles
 * and line segments, restitution, friction and rolling, sleeping bodies; seeded and run once per shot at page load,
 * so every frame samples the same motion.
 */
(function () {
  "use strict";
  const { C, CA, INK, shade, clamp, lerp, D2R, rrect, box, circle, ellipse, fillInk } = window.K;
  const LW = 5;

  function draw(ctx, kind, x, y, a, o) {
    o = o || {};
    ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); const s = o.scale || 1; if (s !== 1) ctx.scale(s, s);
    const f = KINDS[kind]; if (f) f(ctx, o);
    ctx.restore();
  }
  const KINDS = {
    melon(ctx) {
      ellipse(ctx, 0, 0, 37, 33, 0, "#3E8E3E", LW);
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 37, 33, 0, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = C("#22602A"); ctx.lineWidth = 6; ctx.lineCap = "round";
      for (const k of [-24, -8, 8, 24]) { ctx.beginPath(); ctx.moveTo(k * 0.7, -34); ctx.bezierCurveTo(k * 1.25 + 4, -12, k * 1.25 - 4, 12, k * 0.7, 34); ctx.stroke(); }
      ctx.restore();
      ellipse(ctx, -12, -14, 11, 6, -0.5, "#7CC46A", 0);
      ctx.beginPath(); ctx.ellipse(0, 0, 37, 33, 0, 0, Math.PI * 2); ctx.lineWidth = LW; ctx.strokeStyle = C(INK); ctx.stroke();
    },
    dallah(ctx, o) {
      const gold = o.color || "#D6A23E", dk = shade(gold, 0.78);
      // handle, body, neck, lid with its finial, then the long beak-like spout pointing right
      ctx.beginPath(); ctx.moveTo(-34, -40); ctx.quadraticCurveTo(-70, -10, -36, 30); ctx.lineWidth = 9 + LW; ctx.strokeStyle = C(INK); ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = C(dk); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, -6); ctx.quadraticCurveTo(48, -16, 62, -56); ctx.lineTo(74, -60); ctx.quadraticCurveTo(56, -2, 26, 18); ctx.closePath(); fillInk(ctx, gold, LW * 0.8);
      ctx.beginPath(); ctx.moveTo(-30, 40); ctx.quadraticCurveTo(-44, 4, -22, -18); ctx.lineTo(-16, -46); ctx.lineTo(16, -46); ctx.lineTo(22, -18); ctx.quadraticCurveTo(44, 4, 30, 40); ctx.closePath(); fillInk(ctx, gold, LW);
      ctx.beginPath(); ctx.moveTo(-34, 40); ctx.lineTo(34, 40); ctx.lineTo(28, 50); ctx.lineTo(-28, 50); ctx.closePath(); fillInk(ctx, dk, LW * 0.8);
      ctx.beginPath(); ctx.moveTo(-20, -46); ctx.quadraticCurveTo(0, -74, 20, -46); ctx.closePath(); fillInk(ctx, gold, LW * 0.8);
      circle(ctx, 0, -76, 6, dk, LW * 0.6);
      ctx.beginPath(); ctx.moveTo(-22, 6); ctx.lineTo(22, 6); ctx.lineWidth = 3; ctx.strokeStyle = C(dk); ctx.stroke();
      ellipse(ctx, -12, -8, 4, 12, 0.2, "#F3D48A", 0);
    },
    glass(ctx, o) {                                   // a small tea glass (بيالة) with its level of tea
      const lvl = clamp(o.level == null ? 0.7 : o.level, 0, 1);
      ctx.beginPath(); ctx.moveTo(-16, -38); ctx.quadraticCurveTo(-10, -16, -14, 0); ctx.lineTo(14, 0); ctx.quadraticCurveTo(10, -16, 16, -38); ctx.closePath();
      ctx.fillStyle = CA("#EAF4F6", 0.7); ctx.fill();
      if (lvl > 0) { ctx.save(); ctx.clip(); ctx.fillStyle = C("#B5531E"); ctx.fillRect(-20, -38 * lvl, 40, 40); ctx.fillStyle = C("#D9792F"); ctx.fillRect(-20, -38 * lvl, 40, 5); ctx.restore(); }
      ctx.beginPath(); ctx.moveTo(-16, -38); ctx.quadraticCurveTo(-10, -16, -14, 0); ctx.lineTo(14, 0); ctx.quadraticCurveTo(10, -16, 16, -38); ctx.lineWidth = LW * 0.8; ctx.strokeStyle = C(INK); ctx.lineJoin = "round"; ctx.stroke();
      ellipse(ctx, 0, 2, 22, 5, 0, "#E9E2D2", LW * 0.7);
      ctx.beginPath(); ctx.moveTo(-9, -32); ctx.lineTo(-7, -10); ctx.lineWidth = 3; ctx.strokeStyle = CA("#FFFFFF", 0.8); ctx.stroke();
    },
    cup(ctx) { box(ctx, -16, -34, 32, 34, "#F4F1EA", LW * 0.8, 5); ctx.beginPath(); ctx.arc(18, -18, 9, -1.4, 1.4); ctx.lineWidth = 5; ctx.strokeStyle = C(INK); ctx.stroke(); },
    phone(ctx, o) {
      box(ctx, -18, -34, 36, 68, o.color || "#2E3440", LW * 0.8, 8);
      box(ctx, -13, -28, 26, 52, o.lit ? "#9FD3F2" : "#3F5A73", 0, 4);
      if (o.lit) { box(ctx, -9, -22, 18, 8, "#FFFFFF", 0, 2); box(ctx, -9, -10, 12, 6, "#E5F4FB", 0, 2); }
      ellipse(ctx, -6, -18, 3, 10, 0.3, "#FFFFFF", 0);
    },
    ball(ctx) {
      circle(ctx, 0, 0, 28, "#F7F4EC", LW);
      ctx.fillStyle = C(INK); ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); } ctx.closePath(); ctx.fill();
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); ctx.lineWidth = 3; ctx.strokeStyle = C(INK); ctx.stroke(); }
    },
    balloon(ctx, o) {
      const c = o.color || "#E8473F";
      ellipse(ctx, 0, -60, 44, 54, 0, c, LW);
      ellipse(ctx, -16, -80, 9, 15, 0.4, shade(c, 1.45), 0);
      ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(7, -6); ctx.lineTo(0, 4); ctx.closePath(); fillInk(ctx, c, LW * 0.6);
    },
    alarm(ctx, o) {
      const c = o.color || "#D8413A", ring = o.ring || 0, sh = ring ? Math.sin(ring * 90) * 0.12 : 0;
      ctx.rotate(sh);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 30, -62, 18, Math.PI, 0); ctx.closePath(); fillInk(ctx, c, LW * 0.8); }
      box(ctx, -5, -78, 10, 14, "#9AA0A6", LW * 0.6, 3);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 26, 30); ctx.lineTo(s * 34, 44); ctx.lineWidth = 6 + LW; ctx.strokeStyle = C(INK); ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = C(c); ctx.stroke(); }
      circle(ctx, 0, -6, 46, c, LW); circle(ctx, 0, -6, 36, "#FBF6EA", LW * 0.7);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(Math.sin(a) * 29, -6 - Math.cos(a) * 29); ctx.lineTo(Math.sin(a) * 33, -6 - Math.cos(a) * 33); ctx.lineWidth = i % 3 ? 2 : 4; ctx.strokeStyle = C(INK); ctx.stroke(); }
      const hr = o.hour == null ? 6 : o.hour, mn = o.min == null ? 0 : o.min, ha = ((hr % 12) + mn / 60) * Math.PI / 6, ma = mn * Math.PI / 30;
      ctx.lineCap = "round"; ctx.strokeStyle = C(INK);
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(Math.sin(ha) * 18, -6 - Math.cos(ha) * 18); ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(Math.sin(ma) * 27, -6 - Math.cos(ma) * 27); ctx.lineWidth = 3.5; ctx.stroke();
      circle(ctx, 0, -6, 4, INK, 0);
      if (ring) { ctx.lineWidth = 4; ctx.strokeStyle = C(INK); for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.arc(0, -40, 70 + k * 16, s > 0 ? -0.9 : Math.PI + 0.5, s > 0 ? -0.5 : Math.PI + 0.9); ctx.stroke(); } }
    },
    umbrella(ctx, o) {                                // held at the bottom of its shaft (the hand), open above
      const c = o.color || "#2E3D63", dk = shade(c, 0.78);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -262); ctx.lineWidth = 6 + LW; ctx.strokeStyle = C(INK); ctx.lineCap = "round"; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = C("#7A7F86"); ctx.stroke();
      ctx.beginPath(); ctx.arc(-11, 6, 11, 0, Math.PI); ctx.lineWidth = 7 + LW; ctx.strokeStyle = C(INK); ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = C("#5A3B26"); ctx.stroke();
      const top = -372, rim = -250, W2 = 176, pts = [-W2, -W2 / 2, 0, W2 / 2, W2];
      ctx.beginPath(); ctx.moveTo(-W2, rim); ctx.quadraticCurveTo(-W2 * 0.9, top + 30, 0, top); ctx.quadraticCurveTo(W2 * 0.9, top + 30, W2, rim);
      for (let i = pts.length - 1; i > 0; i--) ctx.quadraticCurveTo((pts[i] + pts[i - 1]) / 2, rim - 26, pts[i - 1], rim);
      ctx.closePath(); fillInk(ctx, c, LW);
      ctx.strokeStyle = C(dk); ctx.lineWidth = 3.5; for (const x of pts.slice(1, -1)) { ctx.beginPath(); ctx.moveTo(0, top + 4); ctx.quadraticCurveTo(x * 0.6, top + 40, x, rim - 2); ctx.stroke(); }
      circle(ctx, 0, top - 6, 6, dk, LW * 0.6);
    },
    card(ctx, o) { box(ctx, -34, -22, 68, 44, o.color || "#2F6FB5", LW * 0.8, 6); box(ctx, -24, -10, 14, 10, "#E9C46A", 0, 2); box(ctx, -24, 6, 44, 5, "#DCE8F4", 0, 2); },
    books(ctx) { const cs = ["#C9453B", "#2F6FB5", "#E9B44C"]; cs.forEach((c, i) => box(ctx, -50 + i * 4, -26 - i * 26, 100 - i * 8, 26, c, LW * 0.8, 4)); },
    mosquito(ctx, o) {
      const flap = o.flap == null ? 0 : o.flap;
      ctx.lineCap = "round";
      // wings: blurred while it flies (two faint positions), sharp when time stands still
      const wings = flap ? [Math.sin(flap) * 0.6, Math.sin(flap + 1.4) * 0.6] : [0.3];
      for (const w of wings) for (const s of [-1, 1]) { ctx.save(); ctx.rotate(s * (0.5 + w)); ctx.beginPath(); ctx.ellipse(0, -14, 5, 13, 0, 0, Math.PI * 2); ctx.fillStyle = CA("#DDE8F0", flap ? 0.45 : 0.85); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = CA(INK, flap ? 0.4 : 0.9); ctx.stroke(); ctx.restore(); }
      ellipse(ctx, 0, 0, 14, 4.5, 0, "#3A2E2A", 0); circle(ctx, 13, -1, 4, "#3A2E2A", 0);
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(27, 3); ctx.lineWidth = 1.6; ctx.strokeStyle = C(INK); ctx.stroke();
      for (const k of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(k, 3); ctx.lineTo(k - 4, 14); ctx.lineWidth = 1.4; ctx.stroke(); }
    },
  };

  // ---------- physics ----------
  const G = 2350, DT = 1 / 240;
  function closest(px, py, s) { const dx = s[2] - s[0], dy = s[3] - s[1], L2 = dx * dx + dy * dy || 1, u = clamp(((px - s[0]) * dx + (py - s[1]) * dy) / L2, 0, 1); return [s[0] + dx * u, s[1] + dy * u]; }
  function run(spec) {
    const B = spec.bodies.map((b) => Object.assign({ vx: 0, vy: 0, a: 0, w: 0, m: 1, e: 0.3, mu: 0.4, buoy: 0, drag: 0, sleep: false, fixed: false, idle: 0 }, b));
    let segs = (spec.segs || []).map((s) => s.slice());
    const ground = spec.ground == null ? 0 : spec.ground, from = spec.from || 0, to = spec.to || 10, n = Math.ceil((to - from) / DT) + 1;
    const ev = (spec.events || []).slice().sort((p, q) => p.w - q.w); let ei = 0;
    const T = new Float32Array(n * B.length * 5);
    for (let k = 0; k < n; k++) {
      const w = from + k * DT;
      while (ei < ev.length && ev[ei].w <= w) {
        const e = ev[ei++];
        if (e.type === "push") for (const id of [].concat(e.id)) { const b = B[id]; if (!b) continue; b.sleep = false; b.vx += e.vx || 0; b.vy += e.vy || 0; b.w += e.w || 0; }
        if (e.type === "wake") for (const b of B) b.sleep = false;
        if (e.type === "unseg") segs = segs.filter((s, i) => !(e.tags || []).includes(s[4]));
        if (e.type === "free") for (const id of [].concat(e.id)) if (B[id]) { B[id].fixed = false; B[id].sleep = false; }
      }
      // integrate
      for (const b of B) {
        if (b.fixed || b.sleep) continue;
        b.vy += G * (1 - b.buoy) * DT; if (b.buoy > 1) b.vy -= 0;
        if (b.drag) { b.vx *= 1 - b.drag * DT; b.vy *= 1 - b.drag * DT; }
        if (b.wind) b.vx += b.wind * DT;
        b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT;
      }
      // contacts, a few passes
      for (let it = 0; it < 6; it++) {
        for (const b of B) {
          if (b.fixed || b.sleep) continue;
          // the ground
          if (b.y + b.r > ground) contact(b, null, 0, -1, b.y + b.r - ground);
          for (const s of segs) { const c = closest(b.x, b.y, s), dx = b.x - c[0], dy = b.y - c[1], d = Math.hypot(dx, dy); if (d < b.r && d > 1e-6) contact(b, null, dx / d, dy / d, b.r - d); }
        }
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
          const p = B[i], q = B[j]; if ((p.fixed || p.sleep) && (q.fixed || q.sleep)) continue;
          const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), r = p.r + q.r; if (d >= r || d < 1e-6) continue;
          const nx = dx / d, ny = dy / d, pen = r - d;
          const ip = p.fixed || p.sleep ? 0 : 1 / p.m, iq = q.fixed || q.sleep ? 0 : 1 / q.m; if (ip + iq === 0) continue;
          if (q.sleep && !q.fixed && Math.hypot(p.vx, p.vy) > 60) { q.sleep = false; } if (p.sleep && !p.fixed && Math.hypot(q.vx, q.vy) > 60) { p.sleep = false; }
          const cor = pen * 0.6 / (ip + iq); p.x -= nx * cor * ip; p.y -= ny * cor * ip; q.x += nx * cor * iq; q.y += ny * cor * iq;
          const rvx = q.vx - p.vx, rvy = q.vy - p.vy, vn = rvx * nx + rvy * ny; if (vn > 0) continue;
          const e = Math.min(p.e, q.e), j2 = -(1 + e) * vn / (ip + iq);
          p.vx -= j2 * nx * ip; p.vy -= j2 * ny * ip; q.vx += j2 * nx * iq; q.vy += j2 * ny * iq;
          const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, jt = clamp(-vt / (ip + iq), -j2 * 0.3, j2 * 0.3);
          p.vx -= jt * tx * ip; p.vy -= jt * ty * ip; q.vx += jt * tx * iq; q.vy += jt * ty * iq;
        }
      }
      for (const b of B) {
        if (b.fixed) continue;
        const sp = Math.hypot(b.vx, b.vy);
        if (!b.sleep) { if (sp < 8 && b.onGround) { b.idle += DT; if (b.idle > 0.25) { b.sleep = true; b.vx = b.vy = b.w = 0; } } else b.idle = 0; }
        b.onGround = false;
      }
      const o = k * B.length * 5; B.forEach((b, i) => { T[o + i * 5] = b.x; T[o + i * 5 + 1] = b.y; T[o + i * 5 + 2] = b.a; T[o + i * 5 + 3] = b.vx; T[o + i * 5 + 4] = b.vy; });
    }
    return { T, n, m: B.length, from, to };
    function contact(b, _o, nx, ny, pen) {
      b.x += nx * pen; b.y += ny * pen;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        const bounce = -vn > 120 ? b.e : 0;
        b.vx -= (1 + bounce) * vn * nx; b.vy -= (1 + bounce) * vn * ny;
        // friction along the surface, and rolling: the spin follows the speed along it
        const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty, dv = clamp(-vt, -b.mu * (-vn) * 0.6, b.mu * (-vn) * 0.6);
        b.vx += dv * tx * 0.5; b.vy += dv * ty * 0.5;
      }
      if (ny < -0.5) { b.onGround = true; b.vx *= 1 - 1.2 * DT; b.w = lerp(b.w, (b.vx) / b.r, 0.25); }
    }
  }
  function at(tr, w) {
    const f = clamp((w - tr.from) / DT, 0, tr.n - 1), k = Math.floor(f), u = f - k, k2 = Math.min(tr.n - 1, k + 1), out = [];
    for (let i = 0; i < tr.m; i++) { const a = (k * tr.m + i) * 5, b = (k2 * tr.m + i) * 5; out.push({ x: lerp(tr.T[a], tr.T[b], u), y: lerp(tr.T[a + 1], tr.T[b + 1], u), a: lerp(tr.T[a + 2], tr.T[b + 2], u), vx: tr.T[a + 3], vy: tr.T[a + 4] }); }
    return out;
  }
  // the melon pyramid on a table: slots (4-3-2-1 rows), the table's top and its two rims
  function pyramid(cx, topY, r, rows) {
    rows = rows || 4; const slots = [], dy = 2 * r * Math.sin(Math.PI / 3);
    for (let row = 0; row < rows; row++) { const n = rows - row; for (let i = 0; i < n; i++) slots.push([cx + (i - (n - 1) / 2) * 2 * r, topY - r - row * dy]); }
    return slots;
  }
  window.Props = { draw, KINDS };
  window.Physics = { run, at, pyramid, G, DT };
})();
/* English footer: props of «ماذا لو خام» drawn flat with the shared outline (melon, dallah, tea glass, phone, ball,
 * balloon, alarm clock, card, books, mosquito) and a deterministic 2D physics (fixed 1/240 s step, gravity, bounce,
 * friction, rolling, sleeping, circles and segments) sampled by world time. */
