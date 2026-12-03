/* «ماذا لو خام» — the places, by parameters. An ordinary Arab city drawn flat with the same warm outline: one flat shade
 * per colour (gradients only in skies), Arabic signs drawn as text, three to four parallax layers, and every layer
 * drawn across whatever the camera sees, so the four edges of the frame are always covered.
 *   Places.back(ctx, cam, sh, scale)   sky, far, mid, the ground and what stands behind the people
 *   Places.front(ctx, cam, sh, scale)  what passes in front of them
 *   Places.LIST                        the names a plan can use
 * sh: {place, time: day|sunset|night|dawn, rain, seed, signs:[...], stall:{x}, mirror:{x,y,w,h}, room:{...}}
 */
(function () {
  "use strict";
  const { C, CA, S, INK, shade, mix, clamp, lerp, hash, rng, layer, box, rrect, circle, ellipse, fillInk, path } = window.K;
  const LW = 5;
  const LIST = ["street", "livingroom", "bedroom", "kitchen", "bathroom", "school", "stairs", "souq", "shop", "mall", "rooftop", "park", "desert"];
  const SIGNS = ["بقالة الحي", "مخبز الحارة", "صيدلية", "حلويات الفرح", "خياط", "قهوة", "مغسلة", "جوالات", "عطور", "مطعم", "خضار وفواكه", "مكتبة", "حلاق", "ملابس"];
  const AWN = [["#D8443A", "#F5EBDD"], ["#2F8F6E", "#F5EBDD"], ["#E7A43A", "#F5EBDD"], ["#3C6EB4", "#F5EBDD"], ["#8C4FA0", "#F5EBDD"]];
  const WALLS = ["#E8D3B0", "#D9B98C", "#EADFCB", "#C98F6B", "#B7C4BE", "#E4C79A", "#D6A57A", "#F0E4CC"];

  function sign(ctx, x, y, w, h, text, bg, fg) {
    box(ctx, x, y, w, h, bg, LW * 0.8, 10);
    ctx.save(); ctx.fillStyle = C(fg); ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    let fs = h * 0.56; ctx.font = `700 ${fs}px Kufam`; while (ctx.measureText(text).width > w * 0.84 && fs > 10) { fs -= 2; ctx.font = `700 ${fs}px Kufam`; }
    ctx.fillText(text, x + w / 2, y + h * 0.54); ctx.restore();
  }

  // ---------- skies (layer 0: the screen itself) ----------
  function sky(ctx, cam, sh, scale, indoor) {
    const r = layer(ctx, cam, 0, scale), t = sh.time || "day";
    const g = ctx.createLinearGradient(0, -540, 0, 540);
    const stops = sh.rain ? (t === "night" ? ["#1A2238", "#2E3A55", "#4A5470"] : ["#8D98A8", "#B5B9BE", "#D8CFC0"])
      : t === "night" ? ["#0F1834", "#1F2C55", "#3A4473"] : t === "sunset" ? ["#5B4A8C", "#E0698A", "#F7B062"] : t === "dawn" ? ["#7C8FC0", "#E9B9A4", "#F7DCB0"] : ["#5FA8DA", "#9ED0EC", "#DDEFF2"];
    const save = S.tone; S.tone = "";
    g.addColorStop(0, C(stops[0])); g.addColorStop(0.6, C(stops[1])); g.addColorStop(1, C(stops[2]));
    ctx.fillStyle = g; ctx.fillRect(r.x0 - 10, r.y0 - 10, r.x1 - r.x0 + 20, r.y1 - r.y0 + 20);
    if (t === "night" && !sh.rain) { const R = rng(9); for (let i = 0; i < 60; i++) { const x = -960 + R() * 1920, y = -540 + R() * 520; ctx.fillStyle = CA("#FFF6D8", 0.4 + R() * 0.5); ctx.fillRect(x, y, 3, 3); } circle(ctx, 560, -360, 46, "#F6EFD6", 0); }
    if (t === "day" && !sh.rain) { ctx.globalAlpha = 0.9; circle(ctx, -620, -380, 60, "#FFF3C4", 0); ctx.globalAlpha = 1; }
    S.tone = save;
    // clouds, slowly
    const cl = layer(ctx, cam, 0.06, scale), drift = (sh.wt || 0) * 6;
    for (let i = Math.floor((cl.x0 - 600) / 700); i <= Math.floor((cl.x1 + 600) / 700); i++) {
      const h = hash(i, sh.seed || 1, 3); if (h < 0.35) continue;
      const x = i * 700 + h * 300 + drift, y = -330 - h * 120 + (sh.rain ? 40 : 0), s = 0.7 + h * 0.6;
      const c = sh.rain ? "#A7AEB7" : t === "night" ? "#36406A" : t === "sunset" ? "#F2A2A0" : "#F6F8FA";
      ctx.globalAlpha = sh.rain ? 0.9 : 0.85;
      for (const [dx, dy, rr] of [[0, 0, 60], [55, 10, 48], [-55, 12, 44], [100, 22, 34], [-96, 24, 30]]) circle(ctx, x + dx * s, y + dy * s, rr * s, c, 0);
      ctx.globalAlpha = 1;
    }
  }

  // ---------- the street ----------
  function building(ctx, x, w, hgt, k, sh, night, base) {
    const R = rng(Math.floor(k * 1e6) + 7), wall = WALLS[Math.floor(R() * WALLS.length)], dk = shade(wall, 0.82);
    box(ctx, x, -hgt, w, hgt + base, wall, LW);
    // parapet and a water tank on the roof
    box(ctx, x - 6, -hgt - 16, w + 12, 18, shade(wall, 0.9), LW);
    if (R() < 0.6) { const tx = x + 20 + R() * (w - 90); box(ctx, tx, -hgt - 62, 56, 46, "#E6E2DA", LW, 8); box(ctx, tx + 10, -hgt - 74, 36, 14, "#C9C3B8", LW * 0.8, 4); }
    // floors of windows
    const floors = Math.max(1, Math.floor((hgt - 170) / 120)), cols = Math.max(1, Math.floor(w / 110));
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const wx = x + (w / cols) * c + (w / cols - 62) / 2, wy = -hgt + 50 + f * 120;
      if (R() < 0.15) continue;
      const lit = night && R() < 0.6;
      box(ctx, wx, wy, 62, 74, lit ? "#FFD98A" : "#7FA7C2", LW * 0.8, 4);
      ctx.beginPath(); ctx.moveTo(wx + 31, wy); ctx.lineTo(wx + 31, wy + 74); ctx.lineWidth = 3; ctx.strokeStyle = C(INK); ctx.stroke();
      if (R() < 0.35) { box(ctx, wx - 8, wy + 66, 78, 12, dk, LW * 0.7); }                  // a sill
      if (R() < 0.25) { box(ctx, wx + 66, wy + 30, 34, 26, "#D8D6D0", LW * 0.7, 3); }       // an AC unit
    }
    // the shop at street level: a shutter or a glass front, an awning and its sign
    const sw = Math.min(w - 30, 300), sx = x + (w - sw) / 2, aw = AWN[Math.floor(R() * AWN.length)];
    box(ctx, sx, -150, sw, 150, night ? "#FFCF7A" : "#6E8FA3", LW);
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(sx + (sw / 4) * i, -150); ctx.lineTo(sx + (sw / 4) * i, 0); ctx.lineWidth = 3; ctx.strokeStyle = C(INK); ctx.stroke(); }
    // awning stripes
    ctx.save(); ctx.beginPath(); ctx.moveTo(sx - 16, -176); ctx.lineTo(sx + sw + 16, -176); ctx.lineTo(sx + sw + 4, -134); ctx.lineTo(sx - 4, -134); ctx.closePath(); ctx.clip();
    for (let i = 0; i < 12; i++) { ctx.fillStyle = C(i % 2 ? aw[1] : aw[0]); ctx.fillRect(sx - 16 + i * (sw + 32) / 12, -180, (sw + 32) / 12 + 1, 50); }
    ctx.restore(); ctx.beginPath(); ctx.moveTo(sx - 16, -176); ctx.lineTo(sx + sw + 16, -176); ctx.lineTo(sx + sw + 4, -134); ctx.lineTo(sx - 4, -134); ctx.closePath(); fillInk(ctx, null, LW);
    const text = (sh.signs && sh.signs.length ? sh.signs : SIGNS)[Math.floor(k * 977) % (sh.signs && sh.signs.length ? sh.signs.length : SIGNS.length)];
    sign(ctx, sx + 10, -240, sw - 20, 56, text, night ? "#2C3550" : "#F7F2E6", aw[0]);
  }
  function street(ctx, cam, sh, scale) {
    const night = sh.time === "night", seed = sh.seed || 1;
    sky(ctx, cam, sh, scale);
    // far skyline
    let r = layer(ctx, cam, 0.22, scale);
    const far = sh.rain ? "#A9AEB4" : night ? "#2A3460" : sh.time === "sunset" ? "#C98A8E" : "#B8C9D3";
    for (let i = Math.floor((r.x0 - 300) / 160); i <= Math.floor((r.x1 + 300) / 160); i++) {
      const h = hash(i, seed, 11), w = 120 + h * 90, hg = 120 + hash(i, seed, 12) * 230;
      box(ctx, i * 160, -hg, w, hg + 600, far, 0);
      if (hash(i, seed, 13) > 0.7) box(ctx, i * 160 + w * 0.3, -hg - 50, 26, 50, far, 0);
      if (night) for (let j = 0; j < 4; j++) if (hash(i, j, 5) > 0.55) { ctx.fillStyle = C("#E8C77A"); ctx.fillRect(i * 160 + 18 + j * 24, -hg + 30 + (j % 2) * 40, 10, 14); }
    }
    ctx.fillStyle = C(shade(far, 0.92)); ctx.fillRect(r.x0 - 10, 0, r.x1 - r.x0 + 20, r.y1 + 10);
    // across the street (mid): buildings with shops, then the road down to the near sidewalk
    r = layer(ctx, cam, 0.55, scale);
    const SL = 430;
    for (let i = Math.floor((r.x0 - SL) / SL); i <= Math.floor(r.x1 / SL); i++) {
      const h = hash(i, seed, 21), w = SL - 20 - h * 30, hg = 360 + Math.floor(hash(i, seed, 22) * 3) * 120;
      building(ctx, i * SL + 10, w, hg, hash(i, seed, 23), sh, night, 0);
    }
    ctx.fillStyle = C("#B9B1A3"); ctx.fillRect(r.x0 - 10, 0, r.x1 - r.x0 + 20, 26);               // far sidewalk
    ctx.beginPath(); ctx.moveTo(r.x0 - 10, 26); ctx.lineTo(r.x1 + 10, 26); ctx.lineWidth = LW; ctx.strokeStyle = C(INK); ctx.stroke();
    ctx.fillStyle = C(sh.rain ? "#59606B" : "#6F737A"); ctx.fillRect(r.x0 - 10, 28, r.x1 - r.x0 + 20, r.y1 + 600);   // the road
    for (let x = Math.floor(r.x0 / 220) * 220; x < r.x1 + 220; x += 220) { ctx.fillStyle = C("#E9E4D6"); ctx.fillRect(x, 150, 110, 12); }
    // parked cars on the near side of the road (a layer of their own, behind the people)
    r = layer(ctx, cam, 0.8, scale);
    if (sh.cars !== false) for (let i = Math.floor((r.x0 - 1100) / 1100); i <= Math.floor((r.x1 + 1100) / 1100); i++) {
      const h = hash(i, seed, 31); if (h < 0.5) continue; ctx.save(); ctx.translate(i * 1100 + h * 300, -12); ctx.scale(0.8, 0.8); car(ctx, 0, 0, hash(i, seed, 32)); ctx.restore();
    }
    // the near layer: the sidewalk the people walk on
    r = layer(ctx, cam, 1, scale);
    ctx.fillStyle = C("#CDBFA8"); ctx.fillRect(r.x0 - 10, -34, r.x1 - r.x0 + 20, r.y1 + 600);
    ctx.fillStyle = C("#B9AA92"); ctx.fillRect(r.x0 - 10, -34, r.x1 - r.x0 + 20, 14);
    ctx.beginPath(); ctx.moveTo(r.x0 - 10, -34); ctx.lineTo(r.x1 + 10, -34); ctx.lineWidth = LW; ctx.strokeStyle = C(INK); ctx.stroke();
    for (let x = Math.floor(r.x0 / 150) * 150; x < r.x1 + 150; x += 150) { ctx.beginPath(); ctx.moveTo(x, -20); ctx.lineTo(x - 40, 300); ctx.lineWidth = 2.5; ctx.strokeStyle = C("#B3A58E"); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(r.x0 - 10, 60); ctx.lineTo(r.x1 + 10, 60); ctx.lineWidth = 2.5; ctx.strokeStyle = C("#B3A58E"); ctx.stroke();
    if (sh.rain) for (let i = Math.floor((r.x0 - 500) / 500); i <= Math.floor((r.x1 + 500) / 500); i++) {
      const h = hash(i, seed, 41); if (h < 0.3) continue; puddle(ctx, i * 500 + h * 200, 34 + h * 50, 90 + h * 70, sh);
    }
    // lamp posts and palms along the curb
    for (let i = Math.floor((r.x0 - 700) / 700); i <= Math.floor((r.x1 + 700) / 700); i++) {
      const h = hash(i, seed, 51); const x = i * 700 + 120 + h * 200;
      if (h > 0.55) palm(ctx, x, -30, 1); else lamp(ctx, x, -30, night);
    }
  }
  function car(ctx, x, y, h) {
    const col = ["#C9453B", "#3E6FA8", "#E9E5DC", "#5E6B73", "#2F7D63"][Math.floor(h * 5)];
    ctx.save(); ctx.translate(x, y);
    rrect(ctx, -150, -60, 300, 64, 22); fillInk(ctx, col, LW);
    ctx.beginPath(); ctx.moveTo(-96, -58); ctx.quadraticCurveTo(-70, -112, -10, -112); ctx.lineTo(60, -112); ctx.quadraticCurveTo(100, -106, 116, -58); ctx.closePath(); fillInk(ctx, col, LW);
    ctx.beginPath(); ctx.moveTo(-80, -60); ctx.quadraticCurveTo(-62, -98, -14, -98); ctx.lineTo(18, -98); ctx.lineTo(18, -60); ctx.closePath(); fillInk(ctx, "#9CC0D6", LW * 0.7);
    ctx.beginPath(); ctx.moveTo(30, -60); ctx.lineTo(30, -98); ctx.lineTo(58, -98); ctx.quadraticCurveTo(90, -94, 100, -60); ctx.closePath(); fillInk(ctx, "#9CC0D6", LW * 0.7);
    for (const wx of [-92, 96]) { circle(ctx, wx, 4, 30, "#2A2628", LW); circle(ctx, wx, 4, 13, "#B8B4AC", LW * 0.6); }
    ctx.restore();
  }
  function puddle(ctx, x, y, w, sh) {
    // a flat, uneven puddle that mirrors the sky: two soft lobes and a light streak, no hard rim
    ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.1, 0, 0, Math.PI * 2); ctx.ellipse(x + w * 0.55, y + 4, w * 0.5, w * 0.07, 0, 0, Math.PI * 2);
    ctx.fillStyle = C("#A7B3BE"); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - w * 0.5, y - 1); ctx.lineTo(x + w * 0.3, y - 3); ctx.lineWidth = 4; ctx.strokeStyle = C("#D3DCE3"); ctx.lineCap = "round"; ctx.stroke();
  }
  function lamp(ctx, x, y, night) {
    box(ctx, x - 7, y - 400, 14, 400, "#4D5560", LW * 0.8);
    ctx.beginPath(); ctx.moveTo(x, y - 396); ctx.quadraticCurveTo(x + 10, y - 440, x + 70, y - 436); ctx.lineWidth = 12 + LW; ctx.strokeStyle = C(INK); ctx.stroke(); ctx.lineWidth = 12; ctx.strokeStyle = C("#4D5560"); ctx.stroke();
    rrect(ctx, x + 50, y - 446, 56, 22, 8); fillInk(ctx, night ? "#FFE3A0" : "#E7E1D2", LW * 0.8);
    if (night) { const g = ctx.createRadialGradient(x + 78, y - 420, 4, x + 78, y - 420, 160); g.addColorStop(0, CA("#FFE3A0", 0.45)); g.addColorStop(1, CA("#FFE3A0", 0)); ctx.fillStyle = g; ctx.fillRect(x - 100, y - 600, 360, 360); }
    box(ctx, x - 16, y - 10, 32, 14, "#3C434C", LW * 0.7, 4);
  }
  function palm(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    box(ctx, -46, -40, 92, 46, "#B98A5E", LW, 6);
    ctx.beginPath(); ctx.moveTo(-12, -40); ctx.quadraticCurveTo(-24, -230, 8, -420); ctx.lineTo(26, -420); ctx.quadraticCurveTo(0, -230, 14, -40); ctx.closePath(); fillInk(ctx, "#9A6B42", LW);
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-14, -90 - i * 36); ctx.lineTo(16, -100 - i * 36); ctx.lineWidth = 3; ctx.strokeStyle = C("#7A5232"); ctx.stroke(); }
    for (const a of [-2.6, -2.0, -1.4, -0.9, -0.3, 0.3, -3.1]) {
      ctx.save(); ctx.translate(16, -424); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(90, -46, 190, 20); ctx.quadraticCurveTo(96, -6, 0, 12); ctx.closePath(); fillInk(ctx, "#4E9A58", LW * 0.9);
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- rooms ----------
  function room(ctx, cam, sh, scale, o) {
    // the wall (layer 0.85) and the floor (layer 1), both across the whole view
    let r = layer(ctx, cam, 0.85, scale);
    ctx.fillStyle = C(o.wall); ctx.fillRect(r.x0 - 10, r.y0 - 10, r.x1 - r.x0 + 20, r.y1 - r.y0 + 20);
    if (o.wall2) { ctx.fillStyle = C(o.wall2); ctx.fillRect(r.x0 - 10, -170, r.x1 - r.x0 + 20, 200); ctx.beginPath(); ctx.moveTo(r.x0 - 10, -170); ctx.lineTo(r.x1 + 10, -170); ctx.lineWidth = 4; ctx.strokeStyle = C(shade(o.wall2, 0.78)); ctx.stroke(); }
    if (o.tiles) { ctx.strokeStyle = C(shade(o.wall, 0.86)); ctx.lineWidth = 3; for (let x = Math.floor(r.x0 / 70) * 70; x < r.x1; x += 70) { ctx.beginPath(); ctx.moveTo(x, r.y0); ctx.lineTo(x, 40); ctx.stroke(); } for (let y = Math.floor(r.y0 / 70) * 70; y < 40; y += 70) { ctx.beginPath(); ctx.moveTo(r.x0, y); ctx.lineTo(r.x1, y); ctx.stroke(); } }
    if (o.backWall) o.backWall(ctx, r);
    r = layer(ctx, cam, 1, scale);
    ctx.fillStyle = C(o.floor); ctx.fillRect(r.x0 - 10, -40, r.x1 - r.x0 + 20, r.y1 + 600);
    box(ctx, r.x0 - 10, -54, r.x1 - r.x0 + 20, 16, o.skirt || shade(o.wall, 0.75), 0);
    ctx.beginPath(); ctx.moveTo(r.x0 - 10, -40); ctx.lineTo(r.x1 + 10, -40); ctx.lineWidth = LW; ctx.strokeStyle = C(INK); ctx.stroke();
    if (o.boards) { ctx.strokeStyle = C(shade(o.floor, 0.86)); ctx.lineWidth = 3; for (let y = 0; y < 400; y += 46) { ctx.beginPath(); ctx.moveTo(r.x0 - 10, y); ctx.lineTo(r.x1 + 10, y); ctx.stroke(); } }
    if (o.rug) { const [x, w, c] = o.rug; ellipse(ctx, x, 40, w, 52, 0, c, LW * 0.8); ellipse(ctx, x, 40, w * 0.8, 38, 0, shade(c, 1.18), 0); ellipse(ctx, x, 40, w * 0.5, 22, 0, c, 0); }
    if (o.furniture) o.furniture(ctx, r);
  }
  function windowFrame(ctx, x, y, w, h, sh, night, curtains) {
    const sky = night ? "#1E2B55" : sh.time === "dawn" ? "#F1C9A0" : sh.time === "sunset" ? "#E58A6A" : "#9ED0EC";
    box(ctx, x - 10, y - 10, w + 20, h + 20, "#F1EADC", LW);
    box(ctx, x, y, w, h, sky, LW * 0.8);
    if (night) { circle(ctx, x + w * 0.7, y + h * 0.3, 18, "#F6EFD6", 0); for (let i = 0; i < 5; i++) { const R = hash(i, 3); ctx.fillStyle = C("#E6C27A"); ctx.fillRect(x + 10 + R * (w - 30), y + h * 0.65 + hash(i, 4) * 30, 8, 10); } box(ctx, x, y + h * 0.62, w, h * 0.38, "#2C3560", 0); }
    else { box(ctx, x, y + h * 0.66, w * 0.4, h * 0.34, "#C9B79A", 0); box(ctx, x + w * 0.45, y + h * 0.5, w * 0.3, h * 0.5, "#D9C8A8", 0); }
    // a sliding window: two panes side by side (a bar across as well would draw a cross)
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.lineWidth = 5; ctx.strokeStyle = C("#F1EADC"); ctx.stroke();
    if (curtains) for (const [cx, s] of [[x - 24, 1], [x + w + 24, -1]]) { ctx.beginPath(); ctx.moveTo(cx - 22 * s, y - 24); ctx.lineTo(cx + 40 * s, y - 24); ctx.quadraticCurveTo(cx + 14 * s, y + h * 0.5, cx + 30 * s, y + h + 30); ctx.lineTo(cx - 22 * s, y + h + 30); ctx.closePath(); fillInk(ctx, curtains, LW); }
  }
  const ROOMS = {
    livingroom: (sh) => ({ wall: "#E6CFA8", wall2: "#CFA47A", floor: "#B98A62", boards: true, rug: [sh.rugX != null ? sh.rugX : 120, 330, "#B8433C"],
      backWall: (ctx) => { const night = sh.time === "night"; windowFrame(ctx, -560, -560, 260, 300, sh, night, "#7F4B6E"); box(ctx, 260, -560, 230, 160, "#F1EADC", LW); box(ctx, 274, -546, 202, 132, "#8CB7A6", LW * 0.6); ctx.beginPath(); ctx.moveTo(274, -440); ctx.quadraticCurveTo(340, -520, 390, -470); ctx.quadraticCurveTo(430, -430, 476, -480); ctx.lineTo(476, -414); ctx.lineTo(274, -414); ctx.closePath(); fillInk(ctx, "#5E8E6C", 0);
        // a wall lamp's warm pool
        circle(ctx, -140, -470, 22, "#FFE2A4", LW * 0.8); const g = ctx.createRadialGradient(-140, -470, 10, -140, -470, 240); g.addColorStop(0, CA("#FFE2A4", 0.35)); g.addColorStop(1, CA("#FFE2A4", 0)); ctx.fillStyle = g; ctx.fillRect(-400, -720, 520, 520); },
      furniture: (ctx) => { sofa(ctx, sh.sofaX != null ? sh.sofaX : 260, "#3F72A6"); box(ctx, -330, -120, 190, 82, "#9A6A44", LW, 8); box(ctx, -312, -38, 16, 40, "#7C5232", LW * 0.7); box(ctx, -174, -38, 16, 40, "#7C5232", LW * 0.7); } }),
    bedroom: (sh) => ({ wall: "#BFD3D6", wall2: "#9EB8BD", floor: "#C9A57E", boards: true,
      backWall: (ctx) => { windowFrame(ctx, 300, -600, 300, 330, sh, sh.time === "night", "#E9B54A"); box(ctx, -620, -520, 200, 120, "#F1EADC", LW); box(ctx, -606, -506, 172, 92, "#E9A06A", 0); },
      furniture: (ctx) => { bed(ctx, sh.bedX != null ? sh.bedX : -60); box(ctx, 250, -160, 130, 122, "#B07C50", LW, 6); box(ctx, 262, -110, 106, 10, "#8E5E38", 0); box(ctx, -700, -470, 230, 432, "#9C6E4A", LW, 8); ctx.beginPath(); ctx.moveTo(-585, -460); ctx.lineTo(-585, -48); ctx.lineWidth = 4; ctx.strokeStyle = C(INK); ctx.stroke(); } }),
    kitchen: (sh) => ({ wall: "#EFE6D2", tiles: true, floor: "#B5ADA2",
      furniture: (ctx) => { for (let i = -3; i < 3; i++) { box(ctx, i * 180, -300, 176, 260, "#5E9A86", LW, 6); circle(ctx, i * 180 + 150, -170, 7, "#E9E2D2", 3); box(ctx, i * 180, -600, 176, 170, "#5E9A86", LW, 6); } box(ctx, -560, -316, 1080, 22, "#E9E2D2", LW); box(ctx, 560, -620, 220, 580, "#E7E7E2", LW, 12); ctx.beginPath(); ctx.moveTo(560, -380); ctx.lineTo(780, -380); ctx.lineWidth = 4; ctx.strokeStyle = C(INK); ctx.stroke(); } }),
    bathroom: (sh) => ({ wall: "#D7E6EA", tiles: true, floor: "#9FB2B8",
      furniture: (ctx) => { const m = sh.mirror || { x: -200, y: -720, w: 400, h: 480 }; box(ctx, m.x - 18, m.y - 18, m.w + 36, m.h + 36, "#C99A5E", LW, 26); box(ctx, m.x, m.y, m.w, m.h, "#BFD7DF", LW * 0.8, 16);
        box(ctx, m.x + m.w / 2 - 170, -200, 340, 60, "#F4F2EC", LW, 18); box(ctx, m.x + m.w / 2 - 110, -140, 220, 100, "#F4F2EC", LW, 10); box(ctx, m.x + m.w / 2 - 10, -236, 20, 40, "#BFC4C8", LW * 0.7, 4); } }),
  };
  function sofa(ctx, x, col) {
    ctx.save(); ctx.translate(x, 0);
    box(ctx, -300, -260, 600, 150, shade(col, 0.88), LW, 30);
    box(ctx, -300, -150, 600, 110, col, LW, 18);
    box(ctx, -340, -200, 80, 170, shade(col, 0.92), LW, 26); box(ctx, 260, -200, 80, 170, shade(col, 0.92), LW, 26);
    for (const cx of [-160, 0, 160]) { box(ctx, cx - 70, -240, 140, 100, shade(col, 1.12), LW * 0.8, 24); }
    box(ctx, -290, -40, 22, 34, "#5A3B26", LW * 0.7); box(ctx, 268, -40, 22, 34, "#5A3B26", LW * 0.7);
    ctx.restore();
  }
  function bed(ctx, x) {
    ctx.save(); ctx.translate(x, 0);
    box(ctx, -330, -330, 40, 300, "#8E5E38", LW, 10);
    box(ctx, -330, -150, 640, 110, "#A06C44", LW, 10);
    box(ctx, -300, -196, 600, 56, "#F2EEE4", LW, 14);
    box(ctx, 290, -230, 40, 200, "#8E5E38", LW, 10);
    ctx.restore();
  }
  function blanket(ctx, x, col) {                     // drawn in front of a sleeper
    ctx.save(); ctx.translate(x, 0);
    ctx.beginPath(); ctx.moveTo(-170, -194); ctx.quadraticCurveTo(-120, -262, 40, -250); ctx.quadraticCurveTo(220, -246, 300, -200); ctx.lineTo(310, -120); ctx.lineTo(-180, -120); ctx.closePath(); fillInk(ctx, col || "#E59A4A", LW);
    ctx.beginPath(); ctx.moveTo(-60, -240); ctx.lineTo(-40, -126); ctx.moveTo(120, -248); ctx.lineTo(140, -126); ctx.lineWidth = 3.5; ctx.strokeStyle = C(shade(col || "#E59A4A", 0.8)); ctx.stroke();
    box(ctx, -296, -236, 130, 56, "#FFFFFF", LW, 20);
    ctx.restore();
  }

  // ---------- the school corridor with its stairs ----------
  function school(ctx, cam, sh, scale) {
    room(ctx, cam, sh, scale, { wall: "#EDE3C9", wall2: "#7FA88F", floor: "#C2B8A6",
      backWall: (ctx, r) => { for (let i = Math.floor((r.x0 - 600) / 600); i <= Math.floor(r.x1 / 600); i++) { const x = i * 600; box(ctx, x + 40, -400, 170, 360, "#A9774B", LW, 6); circle(ctx, x + 190, -220, 8, "#E8D9B0", 3); sign(ctx, x + 60, -470, 130, 46, "فصل " + "١٢٣٤٥٦٧٨٩"[((i % 9) + 9) % 9], "#F7F2E6", "#3C6E5A"); box(ctx, x + 300, -460, 220, 150, "#D9B98C", LW, 6); for (let k = 0; k < 4; k++) box(ctx, x + 316 + k * 50, -444 + (k % 2) * 30, 40, 50, ["#F2C14E", "#E57B5F", "#7FB0D9", "#F4F1EA"][k], 3, 3); } } });
    if (sh.stairs) {
      const r = layer(ctx, cam, 1, scale), x0 = sh.stairs.x || 200, n = 7, sw = 70, sh2 = 56;
      for (let i = 0; i < n; i++) box(ctx, x0 + i * sw, -40 - (i + 1) * sh2, 640 - i * sw, sh2, i % 2 ? "#D8CDB8" : "#CFC3AC", LW * 0.8);
      box(ctx, x0 + n * sw, -40 - n * sh2 - 8, 800, 14, "#BFB39C", LW * 0.8);
      ctx.beginPath(); ctx.moveTo(x0 - 10, -150); ctx.lineTo(x0 + n * sw - 10, -150 - n * sh2); ctx.lineTo(x0 + n * sw + 700, -150 - n * sh2); ctx.lineWidth = 10 + LW; ctx.strokeStyle = C(INK); ctx.stroke(); ctx.lineWidth = 10; ctx.strokeStyle = C("#5B7F9A"); ctx.stroke();
      for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * sw - 10, -150 - i * sh2); ctx.lineTo(x0 + i * sw - 10, -40 - i * sh2); ctx.lineWidth = 5; ctx.strokeStyle = C("#5B7F9A"); ctx.stroke(); }
    }
  }
  // ---------- the souq ----------
  function souq(ctx, cam, sh, scale) {
    const night = sh.time === "night", seed = sh.seed || 3;
    sky(ctx, cam, sh, scale);
    let r = layer(ctx, cam, 0.5, scale);
    // old stone arcades behind the stalls
    ctx.fillStyle = C("#D8B88A"); ctx.fillRect(r.x0 - 10, -560, r.x1 - r.x0 + 20, 600);
    ctx.beginPath(); ctx.moveTo(r.x0 - 10, -560); ctx.lineTo(r.x1 + 10, -560); ctx.lineWidth = LW; ctx.strokeStyle = C(INK); ctx.stroke();
    for (let i = Math.floor((r.x0 - 260) / 260); i <= Math.floor(r.x1 / 260); i++) {
      const x = i * 260 + 40; ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, -300); ctx.quadraticCurveTo(x + 90, -430, x + 180, -300); ctx.lineTo(x + 180, 40); ctx.closePath(); fillInk(ctx, night ? "#5E4A3A" : "#9C7A55", LW);
      for (let k = 0; k < 6; k++) { const lx = x + 90 + Math.sin(k * 1.7 + i) * 60, ly = -280 + k * 36; circle(ctx, lx, ly, 7, k % 2 ? "#F2C14E" : "#E57B5F", 2); }
    }
    ctx.fillStyle = C("#B79A74"); ctx.fillRect(r.x0 - 10, 40, r.x1 - r.x0 + 20, r.y1 + 600);
    // string lights across the near layer
    r = layer(ctx, cam, 1, scale);
    ctx.fillStyle = C("#CDB894"); ctx.fillRect(r.x0 - 10, -30, r.x1 - r.x0 + 20, r.y1 + 600);
    ctx.beginPath(); ctx.moveTo(r.x0 - 10, -30); ctx.lineTo(r.x1 + 10, -30); ctx.lineWidth = LW; ctx.strokeStyle = C(INK); ctx.stroke();
    for (let x = Math.floor(r.x0 / 120) * 120; x < r.x1 + 120; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 60, 300); ctx.lineWidth = 2.5; ctx.strokeStyle = C("#B9A47E"); ctx.stroke(); }
    for (let i = Math.floor((r.x0 - 900) / 900); i <= Math.floor((r.x1 + 900) / 900); i++) {
      const x = i * 900; if (sh.stall && Math.abs(x + 450 - sh.stall.x) < 700) continue;
      stall(ctx, x + 450, hash(i, seed, 61), sh);
    }
    if (sh.stall) melonStall(ctx, sh.stall.x, sh);
    // a string of lights over everything
    const ly = -720;
    ctx.beginPath(); for (let x = Math.floor(r.x0 / 400) * 400 - 400; x < r.x1 + 400; x += 400) { ctx.moveTo(x, ly); ctx.quadraticCurveTo(x + 200, ly + 70, x + 400, ly); } ctx.lineWidth = 3; ctx.strokeStyle = C(INK); ctx.stroke();
    for (let x = Math.floor(r.x0 / 400) * 400 - 400; x < r.x1 + 400; x += 400) for (let k = 1; k < 8; k++) { const u = k / 8, yy = ly + 70 * 2 * u * (1 - u) * 1; circle(ctx, x + 400 * u, yy + 8, 7, ["#F6D77A", "#F29A6B", "#9FD2E8"][k % 3], 2); }
  }
  function stall(ctx, x, h, sh) {
    const aw = AWN[Math.floor(h * AWN.length)];
    ctx.save(); ctx.translate(x, 0);
    box(ctx, -230, -420, 12, 420, "#7A5536", LW * 0.7); box(ctx, 218, -420, 12, 420, "#7A5536", LW * 0.7);
    ctx.save(); ctx.beginPath(); ctx.moveTo(-260, -470); ctx.lineTo(260, -470); ctx.lineTo(240, -400); ctx.lineTo(-240, -400); ctx.closePath(); ctx.clip();
    for (let i = 0; i < 10; i++) { ctx.fillStyle = C(i % 2 ? aw[1] : aw[0]); ctx.fillRect(-260 + i * 52, -480, 53, 90); } ctx.restore();
    ctx.beginPath(); ctx.moveTo(-260, -470); ctx.lineTo(260, -470); ctx.lineTo(240, -400); ctx.lineTo(-240, -400); ctx.closePath(); fillInk(ctx, null, LW);
    box(ctx, -220, -130, 440, 24, "#9A6A44", LW, 4); box(ctx, -200, -106, 400, 66, "#B07C50", LW, 4);
    const fruits = [["#F08A2C", 18], ["#F2CF3A", 16], ["#D8433A", 17], ["#7DB34A", 16]][Math.floor(h * 4)];
    for (let k = 0; k < 3; k++) { box(ctx, -200 + k * 140, -190, 120, 60, "#C9935E", LW * 0.8, 4); for (let j = 0; j < 7; j++) circle(ctx, -186 + k * 140 + (j % 4) * 30 + (j > 3 ? 15 : 0), -196 - (j > 3 ? 22 : 0), fruits[1], fruits[0], 3); }
    sign(ctx, -150, -380, 300, 54, (sh.signs && sh.signs[0]) || "خضار وفواكه", "#F7F2E6", aw[0]);
    ctx.restore();
  }
  function melonStall(ctx, x, sh) {                  // the table the melon pyramid stands on (the melons are props)
    const t = sh.stall, w = t.w || 420;
    ctx.save(); ctx.translate(x, 0);
    box(ctx, -w / 2 - 40, -500, 14, 470, "#7A5536", LW * 0.8); box(ctx, w / 2 + 26, -500, 14, 470, "#7A5536", LW * 0.8);
    ctx.save(); ctx.beginPath(); ctx.moveTo(-w / 2 - 80, -560); ctx.lineTo(w / 2 + 80, -560); ctx.lineTo(w / 2 + 60, -480); ctx.lineTo(-w / 2 - 60, -480); ctx.closePath(); ctx.clip();
    for (let i = 0; i < 14; i++) { ctx.fillStyle = C(i % 2 ? "#F5EBDD" : "#2F8F6E"); ctx.fillRect(-w / 2 - 80 + i * ((w + 160) / 14), -570, (w + 160) / 14 + 1, 100); } ctx.restore();
    ctx.beginPath(); ctx.moveTo(-w / 2 - 80, -560); ctx.lineTo(w / 2 + 80, -560); ctx.lineTo(w / 2 + 60, -480); ctx.lineTo(-w / 2 - 60, -480); ctx.closePath(); fillInk(ctx, null, LW);
    // the melon stall: the plan's second sign, else the word of the film's dialect (حبحب in the Gulf, بطيخ elsewhere)
    sign(ctx, -150, -470, 300, 54, (sh.signs && sh.signs[1]) || (window.FILM && window.FILM.melonSign) || "حبحب طازج", "#F7F2E6", "#2F8F6E");
    box(ctx, -w / 2 - 10, -(t.h || 110) - 22, w + 20, 22, "#9A6A44", LW, 4);
    box(ctx, -w / 2 + 6, -(t.h || 110), 22, (t.h || 110) - 30, "#7A5536", LW * 0.8); box(ctx, w / 2 - 28, -(t.h || 110), 22, (t.h || 110) - 30, "#7A5536", LW * 0.8);
    ctx.restore();
  }

  // ---------- shop, mall, rooftop, park, desert ----------
  function shop(ctx, cam, sh, scale) {
    room(ctx, cam, sh, scale, { wall: "#F1E7D2", floor: "#C9C2B6",
      backWall: (ctx, r) => { for (let i = Math.floor((r.x0 - 420) / 420); i <= Math.floor(r.x1 / 420); i++) { const x = i * 420; box(ctx, x + 20, -620, 380, 580, "#C9A27A", LW, 6); for (let s = 0; s < 4; s++) { box(ctx, x + 20, -600 + s * 140, 380, 16, "#A97F57", LW * 0.7); for (let k = 0; k < 6; k++) box(ctx, x + 36 + k * 60, -680 + s * 140 + 60, 48, 60 + (hash(i, s, k) * 20 | 0) - 20, ["#E2574C", "#F2C14E", "#4E91C9", "#7DB34A", "#F4F1EA", "#E58F4A"][Math.floor(hash(i, k, s) * 6)], 3, 4); } } sign(ctx, -200, -700, 400, 60, (sh.signs && sh.signs[0]) || "بقالة الحي", "#2F8F6E", "#F7F2E6"); } });
  }
  function mall(ctx, cam, sh, scale) {
    room(ctx, cam, sh, scale, { wall: "#E9E6E0", floor: "#D7D3CC",
      backWall: (ctx, r) => { for (let i = Math.floor((r.x0 - 520) / 520); i <= Math.floor(r.x1 / 520); i++) { const x = i * 520, h = hash(i, 7); box(ctx, x + 20, -560, 480, 520, "#BFD6E0", LW, 4); for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + 20 + k * 160, -560); ctx.lineTo(x + 20 + k * 160, -40); ctx.lineWidth = 4; ctx.strokeStyle = C(INK); ctx.stroke(); } sign(ctx, x + 90, -640, 340, 58, SIGNS[Math.floor(h * SIGNS.length)], "#F7F2E6", AWN[Math.floor(h * 5)][0]); box(ctx, x + 60, -200, 110, 160, "#F2C14E", 3, 6); box(ctx, x + 330, -240, 120, 200, "#E57B5F", 3, 6); } } });
  }
  function rooftop(ctx, cam, sh, scale) {
    sky(ctx, cam, sh, scale);
    let r = layer(ctx, cam, 0.25, scale); const night = sh.time === "night";
    for (let i = Math.floor((r.x0 - 300) / 170); i <= Math.floor((r.x1 + 300) / 170); i++) { const hg = 60 + hash(i, 5) * 200; box(ctx, i * 170, -hg + 120, 150, hg + 600, night ? "#2A3460" : "#C7B8A2", 0); if (night) for (let j = 0; j < 3; j++) { ctx.fillStyle = C("#E8C77A"); ctx.fillRect(i * 170 + 20 + j * 40, -hg + 150, 12, 16); } }
    r = layer(ctx, cam, 1, scale);
    ctx.fillStyle = C("#D9CDB8"); ctx.fillRect(r.x0 - 10, -40, r.x1 - r.x0 + 20, r.y1 + 600);
    box(ctx, r.x0 - 10, -150, r.x1 - r.x0 + 20, 110, "#E6D9C2", LW);
    for (let i = Math.floor((r.x0 - 900) / 900); i <= Math.floor((r.x1 + 900) / 900); i++) { const x = i * 900 + 300; box(ctx, x, -330, 160, 180, "#EDEAE4", LW, 14); box(ctx, x + 30, -350, 100, 22, "#CFC8BC", LW * 0.8, 6); }
  }
  function park(ctx, cam, sh, scale) {
    sky(ctx, cam, sh, scale);
    let r = layer(ctx, cam, 0.35, scale);
    for (let i = Math.floor((r.x0 - 300) / 260); i <= Math.floor((r.x1 + 300) / 260); i++) { const h = hash(i, 8); circle(ctx, i * 260, -120 - h * 60, 110 + h * 50, "#6FA86A", 0); }
    ctx.fillStyle = C("#7DB36E"); ctx.fillRect(r.x0 - 10, -60, r.x1 - r.x0 + 20, r.y1 + 600);
    r = layer(ctx, cam, 1, scale);
    ctx.fillStyle = C("#8CC274"); ctx.fillRect(r.x0 - 10, -40, r.x1 - r.x0 + 20, r.y1 + 600);
    ctx.beginPath(); ctx.moveTo(r.x0 - 10, -40); ctx.lineTo(r.x1 + 10, -40); ctx.lineWidth = LW; ctx.strokeStyle = C(INK); ctx.stroke();
    ctx.fillStyle = C("#E2CFA6"); ctx.fillRect(r.x0 - 10, -10, r.x1 - r.x0 + 20, 120);
    for (let i = Math.floor((r.x0 - 800) / 800); i <= Math.floor((r.x1 + 800) / 800); i++) { const x = i * 800 + 200; tree(ctx, x, -40); box(ctx, x + 220, -110, 200, 22, "#A06C44", LW, 6); box(ctx, x + 236, -88, 14, 50, "#6D4A30", LW * 0.7); box(ctx, x + 390, -88, 14, 50, "#6D4A30", LW * 0.7); }
  }
  function tree(ctx, x, y) { box(ctx, x - 16, y - 260, 32, 260, "#8A5E3B", LW); for (const [dx, dy, rr] of [[0, -330, 120], [-90, -280, 80], [90, -280, 84], [0, -420, 80]]) circle(ctx, x + dx, y + dy, rr, "#5E9E58", LW); }
  function desert(ctx, cam, sh, scale) {
    sky(ctx, cam, sh, scale);
    for (const [d, c, amp, base] of [[0.2, "#E9B97F", 60, 40], [0.5, "#E2A868", 80, 10], [1, "#D9965A", 50, -40]]) {
      const r = layer(ctx, cam, d, scale); ctx.beginPath(); ctx.moveTo(r.x0 - 10, r.y1 + 600);
      for (let x = r.x0 - 10; x <= r.x1 + 20; x += 20) ctx.lineTo(x, base - amp * (Math.sin(x / 300 + d * 7) * 0.6 + Math.sin(x / 130 + d) * 0.25));
      ctx.lineTo(r.x1 + 20, r.y1 + 600); ctx.closePath(); fillInk(ctx, c, LW);
    }
  }

  // ---------- dispatch ----------
  function back(ctx, cam, sh, scale) {
    const p = sh.place || "street";
    const tone = sh.time === "night" ? (sh.indoor || ROOMS[p] ? "dim" : "night") : sh.time === "sunset" ? "sunset" : sh.time === "dawn" ? "dawn" : "";
    S.tone = tone;
    if (p === "street") street(ctx, cam, sh, scale);
    else if (ROOMS[p]) room(ctx, cam, sh, scale, ROOMS[p](sh));
    else if (p === "school" || p === "stairs") school(ctx, cam, Object.assign(Object.create(sh), { stairs: sh.stairs || (p === "stairs" ? { x: 160 } : null) }), scale);
    else if (p === "souq") souq(ctx, cam, sh, scale);
    else if (p === "shop") shop(ctx, cam, sh, scale);
    else if (p === "mall") mall(ctx, cam, sh, scale);
    else if (p === "rooftop") rooftop(ctx, cam, sh, scale);
    else if (p === "park") park(ctx, cam, sh, scale);
    else if (p === "desert") desert(ctx, cam, sh, scale);
    else street(ctx, cam, sh, scale);
    layer(ctx, cam, 1, scale);
  }
  function front(ctx, cam, sh, scale) {
    const p = sh.place || "street";
    if (p === "bedroom") { layer(ctx, cam, 1, scale); if (sh.bedBlanket) blanket(ctx, sh.bedX != null ? sh.bedX : -60, sh.blanketColor); }
    if (p === "street" && sh.foreground) {
      // a near palm passing in front, only when the plan asks for it (it can hide a face)
      const r = layer(ctx, cam, 1.35, scale);
      for (let i = Math.floor((r.x0 - 2600) / 2600); i <= Math.floor((r.x1 + 2600) / 2600); i++) { const h = hash(i, sh.seed || 1, 71); if (h < 0.5) continue; palm(ctx, i * 2600 + h * 600, 80, 1.3); }
    }
    layer(ctx, cam, 1, scale);
  }
  window.Places = { back, front, LIST, sign, ROOMS, blanket };
})();
/* English footer: the places of «ماذا لو خام» by parameters (street, living room, bedroom, kitchen, bathroom, school with
 * stairs, souq with a melon stall, shop, mall, rooftop, park, desert; day, sunset, dawn, night; rain), flat with one
 * warm outline, Arabic signs as text, parallax layers drawn across the whole view so no edge is ever bare. */
