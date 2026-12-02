/* «ماذا لو خام» — core: maths, easing, a seeded random, the palette with the freeze tint, the 2D camera with parallax
 * layers, the paper grain and Arabic text helpers. Everything is a pure function of what it is given: nothing reads the
 * wall clock, so any frame can be drawn at any time, in any order, by any worker.
 */
(function () {
  "use strict";
  const W = 1920, H = 1080;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, u) => a + (b - a) * u;
  const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const smoother = (u) => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
  const easeOut = (u) => { u = clamp(u, 0, 1); return 1 - Math.pow(1 - u, 3); };
  const easeIn = (u) => { u = clamp(u, 0, 1); return u * u * u; };
  const easeInOut = (u) => { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const backOut = (u) => { u = clamp(u, 0, 1); const s = 1.5, c = s + 1; return 1 + c * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); };
  const D2R = Math.PI / 180;

  // a small seeded random (mulberry32) and a stable hash, so a seed always draws the same street
  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(...n) { let h = 2166136261 >>> 0; for (const v of n) { h ^= (v * 2654435761) >>> 0; h = Math.imul(h, 16777619) >>> 0; h ^= h >>> 13; } return (h >>> 0) / 4294967296; }

  // ---------- colour: hex -> rgb, the freeze tint (cool blue-grey, lifted blacks), shades ----------
  const cache = new Map();
  function rgb(hex) {
    let h = String(hex).replace("#", ""); if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const toHex = (r, g, b) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
  function frozenOf(hex) {
    const [r, g, b] = rgb(hex), L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const k = 0.55 + 0.45 * L;                       // compress the range: frozen things read as one cold world
    return toHex(255 * (0.13 + 0.62 * L * k + 0.02), 255 * (0.17 + 0.64 * L * k + 0.04), 255 * (0.23 + 0.66 * L * k + 0.07));
  }
  function shade(hex, k) { const [r, g, b] = rgb(hex); return k >= 1 ? toHex(r + (255 - r) * (k - 1), g + (255 - g) * (k - 1), b + (255 - b) * (k - 1)) : toHex(r * k, g * k, b * k); }
  function mix(a, b, u) { const A = rgb(a), B = rgb(b); return toHex(lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)); }
  // the current pass: FZ = 1 draws the world frozen; an "outside" actor sets it to 0 while he is drawn
  // the light of the time of day, then the freeze: C(hex) is what every fill goes through
  const TONES = { night: ["#17203F", 0.5], dusk: ["#3A2E5E", 0.3], sunset: ["#E9844E", 0.16], dawn: ["#F2B48A", 0.1], dim: ["#2A2030", 0.25] };
  const S = { FZ: 0, tone: "" };
  function C(hex) {
    if (!S.FZ && !S.tone) return hex;
    const key = hex + S.tone + S.FZ; let v = cache.get(key);
    if (!v) { v = hex; const t = TONES[S.tone]; if (t) v = mix(v, t[0], t[1]); if (S.FZ) v = frozenOf(v); cache.set(key, v); }
    return v;
  }
  function CA(hex, a) { const [r, g, b] = rgb(C(hex)); return `rgba(${r},${g},${b},${a})`; }
  const INK = "#2B1D16";                              // the warm dark outline of everything

  // ---------- the camera: {x, y, zoom}; a layer of depth d (0 sky ... 1 the actors' plane ... 1.3 foreground) ----------
  // world (wx, wy) of layer d appears at screen 960 + (wx - cam.x*d) * zd, 540 + (wy - cam.y*d) * zd, zd = 1 + (zoom-1)*d
  // cam.y is the world y at the screen's centre: -330 puts the ground (y 0) at screen y 870 at zoom 1.
  const zOf = (cam, d) => 1 + (cam.zoom - 1) * d;
  function layer(ctx, cam, d, scale) {
    const z = zOf(cam, d), sh = cam.shake || [0, 0];
    ctx.setTransform(scale * z, 0, 0, scale * z, scale * (960 + sh[0] * d - cam.x * d * z), scale * (540 + sh[1] * d - cam.y * d * z));
    return { d, z, x0: cam.x * d - 960 / z, x1: cam.x * d + 960 / z, y0: cam.y * d - 540 / z, y1: cam.y * d + 540 / z };
  }
  // where a point of layer d lands on the screen (1920x1080 units), and back
  function toScreen(cam, d, wx, wy) { const z = zOf(cam, d); return [960 + (wx - cam.x * d) * z, 540 + (wy - cam.y * d) * z]; }
  function fromScreen(cam, d, sx, sy) { const z = zOf(cam, d); return [(sx - 960) / z + cam.x * d, (sy - 540) / z + cam.y * d]; }

  // ---------- drawing helpers (fills go through C() so the freeze tints them) ----------
  function path(ctx, pts, close) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); if (close) ctx.closePath(); }
  function rrect(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function fillInk(ctx, fill, lw) { if (fill) { ctx.fillStyle = C(fill); ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = C(INK); ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); } }
  function box(ctx, x, y, w, h, fill, lw, r) { if (r) rrect(ctx, x, y, w, h, r); else { ctx.beginPath(); ctx.rect(x, y, w, h); } fillInk(ctx, fill, lw); }
  function circle(ctx, x, y, r, fill, lw) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fillInk(ctx, fill, lw); }
  function ellipse(ctx, x, y, rx, ry, rot, fill, lw) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); fillInk(ctx, fill, lw); }
  // a limb: one outlined round-capped polyline (outline under, colour over), so a bent knee has no seam
  function limb(ctx, pts, w, fill, lw) {
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = C(INK); ctx.lineWidth = w + 2 * lw; ctx.stroke(); ctx.strokeStyle = C(fill); ctx.lineWidth = w; ctx.stroke();
  }

  // ---------- paper grain: one seeded tile, laid over the frame at low strength ----------
  let grain = null;
  function grainTile() {
    if (grain) return grain;
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), im = g.createImageData(256, 256), R = rng(77);
    for (let i = 0; i < 256 * 256; i++) { const v = 128 + (R() - 0.5) * 70 + (R() - 0.5) * 30; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); grain = c; return c;
  }
  function paper(ctx, scale, strength) {
    const g = grainTile(); ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.globalAlpha = strength == null ? 0.05 : strength; ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = ctx.createPattern(g, "repeat"); ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  // ---------- Arabic text: digits, stripping marks for the screen ----------
  const AR_DIGITS = (s) => String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  const HARAKAT = /[ً-ْٰ]/g;
  const screenText = (s, keepQ) => String(s || "").replace(/\[[^\]]*\]/g, "").replace(HARAKAT, "").replace(keepQ ? /[،؛.,:!…"«»]/g : /[،؛؟.,:!?…"«»]/g, "").replace(/\s+/g, " ").trim();

  window.K = { W, H, clamp, lerp, smooth, smoother, easeOut, easeIn, easeInOut, backOut, D2R, rng, hash, rgb, toHex, shade, mix, C, CA, S, INK,
    layer, toScreen, fromScreen, zOf, path, rrect, fillInk, box, circle, ellipse, limb, paper, AR_DIGITS, screenText, frozenOf };
})();
/* English footer: core helpers of the free skill «ماذا لو خام» (2D canvas engine): easing, seeded random, the palette
 * whose freeze pass tints every fill a cool blue-grey, the parallax camera, outlined shapes and limbs, paper grain. */
