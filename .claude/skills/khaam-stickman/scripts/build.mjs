#!/usr/bin/env node
/* «ستيكمان خام» — the build. Turns a plan (أفكار/<title>/plan.json) into a storyboard, a film, a cover and a delivery.
 *   node build.mjs board <plan.json>                     -> storyboard sheet of the plan's chosen shots (before the voice)
 *   node build.mjs film  <plan.json> [--words <words.json>] [--audio <voice>] [--draft]
 *        aligns the voice's words to the plan's shots, renders 1080x1920 30 fps (HyperFrames, 2 workers), makes the
 *        effects and the light bed, mixes to -14 LUFS, then writes جاهز/<title>/: the MP4, غلاف.jpg, العنوان.txt,
 *        الكابشن.txt and فحص/ (a 1-fps sheet and a report: length, blank frames, loudness)
 *   node build.mjs cover <plan.json>                     -> the cover only
 * Run it from the project folder (the one with أفكار، شخصيات، جاهز). Prints one JSON line per step.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HF = "hyperframes@0.8.225";
const args = process.argv.slice(2), cmd = args[0], planFile = args[1] && path.resolve(args[1]);
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const flag = (k) => args.includes("--" + k);
const proj = path.resolve(opt("project", process.cwd()));
const win = process.platform === "win32";
const say = (o) => console.log(JSON.stringify(o));
const die = (m) => { say({ ok: false, error: m }); process.exit(1); };
if (!["board", "film", "cover"].includes(cmd) || !planFile) die("usage: build.mjs board|film|cover <plan.json> [--words f] [--audio f]");
const P = JSON.parse(fs.readFileSync(planFile, "utf8"));
const title = (P.title || path.basename(path.dirname(planFile))).trim();
const safe = (s) => s.replace(/[\\/:*?"<>|]/g, "").trim();
const work = path.join(proj, ".stickman", safe(title));
fs.mkdirSync(work, { recursive: true });
const run = (exe, a, o = {}) => {
  const eo = { cwd: o.cwd || work, encoding: "utf8", env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: "1", HYPERFRAMES_SKIP_SKILLS: "1" }, maxBuffer: 1 << 28, timeout: o.timeout || 3600000 };
  const r = o.shell ? spawnSync([exe, ...a].join(" "), { ...eo, shell: true }) : spawnSync(exe, a, eo);   // npx on Windows: one command line, no spaces in our args
  if (r.status !== 0 && !o.soft) die(`${exe} failed: ${(r.stderr || r.stdout || "").slice(-600)}`);
  return r;
};

// ---------- words ----------
const HARAKAT = /[\u064B-\u0652\u0670\u0640]/g;
const strip = (s) => String(s || "").replace(/\[[^\]]*\]/g, " ").replace(HARAKAT, "").replace(/[،؛؟.,:;!?"«»()\[\]…\-–—]/g, "").trim();
const norm = (s) => strip(s).replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, "");
const toks = (s) => String(s || "").replace(/\[[^\]]*\]/g, " ").split(/\s+/).map((w) => ({ w: strip(w), n: norm(w), end: /[،؛؟.,:!?…]$/.test(w) })).filter((x) => x.n);
function dice(a, b) { if (a === b) return 1; if (a.length < 2 || b.length < 2) return 0; const g = (s) => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); } return m; }; const A = g(a), B = g(b); let x = 0; for (const [k, v] of A) x += Math.min(v, B.get(k) || 0); return (2 * x) / (a.length + b.length - 2); }
function align(S, V) {
  const n = S.length, m = V.length, G = 0.8, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), B = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  for (let i = 1; i <= n; i++) { D[i][0] = i * G; B[i][0] = 1; } for (let j = 1; j <= m; j++) { D[0][j] = j * G; B[0][j] = 2; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const s = S[i - 1].n === V[j - 1].n ? 1 : (S[i - 1].n.includes(V[j - 1].n) || V[j - 1].n.includes(S[i - 1].n)) ? 0.75 : dice(S[i - 1].n, V[j - 1].n);
    const a = D[i - 1][j - 1] + (1 - s), b = D[i - 1][j] + G, c = D[i][j - 1] + G;
    if (a <= b && a <= c) { D[i][j] = a; B[i][j] = 0; } else if (b <= c) { D[i][j] = b; B[i][j] = 1; } else { D[i][j] = c; B[i][j] = 2; }
  }
  const pair = new Array(n).fill(-1); let i = n, j = m;
  while (i > 0 || j > 0) { const b = B[i][j]; if (i > 0 && j > 0 && b === 0) { pair[i - 1] = j - 1; i--; j--; } else if (i > 0 && (j === 0 || b === 1)) i--; else j--; }
  return pair;
}
function timeWords(S, V) {
  const pair = align(S, V), out = S.map((s, i) => (pair[i] >= 0 ? { t0: V[pair[i]].t0, t1: V[pair[i]].t1 } : null));
  for (let i = 0; i < out.length; i++) if (!out[i]) {               // a word the voice did not match: share the gap
    let a = i - 1; while (a >= 0 && !out[a]) a--; let b = i + 1; while (b < out.length && !out[b]) b++;
    const ta = a >= 0 ? out[a].t1 : 0, tb = b < out.length ? out[b].t0 : ta + 0.4 * (b - a), slot = Math.max(0.05, (tb - ta) / (b - a - 1));
    out[i] = { t0: ta + slot * (i - a - 1), t1: ta + slot * (i - a - 1) + slot * 0.9, filled: true };
  }
  return out;
}
function estimateWords(S) {                                         // before the voice: about 2.45 words a second
  let t = 0.15; return S.map((s) => { const d = 0.16 + 0.055 * s.n.length, o = { t0: t, t1: t + d }; t += d + 0.06 + (s.end ? 0.14 : 0); return o; });
}

// ---------- the film data ----------
function buildFilm(times) {
  const shots = P.shots || [], S = [], first = [];
  shots.forEach((sh, k) => { first[k] = S.length; for (const t of toks(sh.say)) S.push({ ...t, shot: k }); });
  const T = times(S);
  const words = S.map((s, i) => ({ w: s.w, t0: +T[i].t0.toFixed(3), t1: +T[i].t1.toFixed(3) }));
  const lastEnd = words.length ? words[words.length - 1].t1 : 1, dur = +(lastEnd + (P.tail != null ? P.tail : 0.9)).toFixed(3);
  const lead = 0.05, F = { fps: P.fps || 30, quality: flag("draft") ? "draft" : (P.quality || "final"), dur, cast: P.cast || {}, props: JSON.parse(JSON.stringify(P.props || [])), words, shots: [], signText: P.signText || "" };
  let place = "street", time = "noon", t0prev = 0;
  const wordAt = (k, w, fallback) => { const n = norm(w); for (let i = first[k]; i < S.length && S[i].shot === k; i++) if (S[i].n === n || S[i].n.includes(n)) return words[i].t0; for (let i = 0; i < S.length; i++) if (S[i].n === n) return words[i].t0; return fallback; };
  const grow = []; let r = P.drip && P.drip.r0 != null ? P.drip.r0 : 0.8;
  shots.forEach((sh, k) => {
    const s = JSON.parse(JSON.stringify(sh)); delete s.say;
    s.t0 = k === 0 ? 0 : Math.max(t0prev + 0.25, +(words[first[k]] ? words[first[k]].t0 - lead : t0prev + 0.5).toFixed(3));
    t0prev = s.t0;
    if (!s.insert) { s.place = s.place || place; s.time = s.time || time; place = s.place; time = s.timeLapse && s.timeTo ? s.timeTo : s.time; }
    for (const m of s.marks || []) if (m.word) { m.atT = wordAt(k, m.word, s.t0); delete m.word; }
    for (const ov of Object.values(s.set || {})) if (ov.bleat) { const b = typeof ov.bleat === "object" ? ov.bleat : {}; const from = b.word ? wordAt(k, b.word, s.t0) : s.t0 + (b.at || 0.1) * (s.t1 - s.t0); ov.bleat = { from, dur: b.dur || 0.8, voice: b.voice || "mid" }; }
    for (const ov of Object.values(s.set || {})) if (ov.sweat && typeof ov.sweat === "object" && ov.sweat.word) { ov.sweat = { from: wordAt(k, ov.sweat.word, s.t0), dur: ov.sweat.dur || 0.8 }; }
    if (s.drip && typeof s.drip === "object") { const ts = s.drip.word ? wordAt(k, s.drip.word, s.t0) : s.t0; grow.push([ts, r], [ts + (s.drip.dur || 1.0), s.drip.to]); r = s.drip.to; s.drip = true; }
    F.shots.push(s);
  });
  F.shots.forEach((s, k) => { s.t1 = k + 1 < F.shots.length ? F.shots[k + 1].t0 : dur; });
  for (const p of F.props) if (p.from != null) { p.fromT = F.shots[Math.min(F.shots.length - 1, p.from)].t0; delete p.from; }
  if (P.drip) F.drip = { car: P.drip.car, every: P.drip.every || 0.6, always: P.drip.always !== false, grow: grow.length ? [[0, P.drip.r0 != null ? P.drip.r0 : 0.8], ...grow] : [[0, r]] };
  return { F, S, first };
}

// ---------- the page project ----------
function project(dir, F) {
  fs.mkdirSync(path.join(dir, "assets", "kit"), { recursive: true }); fs.mkdirSync(path.join(dir, "assets", "fonts"), { recursive: true });
  for (const f of fs.readdirSync(path.join(SKILL, "kit"))) if (f.endsWith(".js")) fs.copyFileSync(path.join(SKILL, "kit", f), path.join(dir, "assets", "kit", f));
  for (const f of ["BalooBhaijaan2.ttf", "Kufam.ttf"]) fs.copyFileSync(path.join(SKILL, "fonts", f), path.join(dir, "assets", "fonts", f));
  fs.writeFileSync(path.join(dir, "assets", "film-data.js"), "window.FILM = " + JSON.stringify(F) + ";\n");
  const dur = F.board ? F.board.length / (F.fps || 30) : F.dur;
  fs.writeFileSync(path.join(dir, "index.html"), fs.readFileSync(path.join(SKILL, "kit", "index.html"), "utf8").replace("__DURATION__", dur.toFixed(3)).replace("__AUDIO__", ""));
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "khaam-stickman-film", private: true, type: "module" }));
  fs.writeFileSync(path.join(dir, "hyperframes.json"), JSON.stringify({ entry: "index.html" }));
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ id: "khaam-stickman-film", name: "khaam-stickman-film" }));
}
// HyperFrames 0.8.225 sometimes captures the page a few pixels low: a flat dark strip (the page colour) along the top
// of every frame. topBand measures it on frames of a video (the smallest strip of them, at most 40 px); unband cuts it
// off and scales the picture back to 1080x1920 (under 1 %, not visible).
function topBand(file, times) {
  let k = 99;
  for (const t of times) {
    const g = spawnSync("ffmpeg", ["-v", "error", "-ss", Number(t).toFixed(2), "-i", file, "-frames:v", "1", "-vf", "format=gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 26 });
    const b = g.stdout, W2 = 1080; if (!b || b.length < W2 * 1920) return 0;
    let n = 0;
    // a row of the strip is dark across the whole width (its last rows blend a little with the picture)
    for (let y = 0; y < 40; y++) { let mx = 0; for (let x = 0; x < W2; x += 2) { const v = b[y * W2 + x]; if (v > mx) mx = v; } if (mx <= 30) n = y + 1; else break; }
    k = Math.min(k, n);
  }
  return k === 99 ? 0 : k;
}
const unband = (k) => (k > 0 ? `crop=1080:${1920 - k}:0:${k},scale=-2:1920:flags=lanczos,crop=1080:1920,setsar=1` : "null");
function render(dir, out) {
  const t = Date.now();
  if (fs.existsSync(path.join(dir, out))) fs.rmSync(path.join(dir, out));
  run("npx", ["--yes", HF, "render", "--workers", "2", "--output", out], { cwd: dir, shell: win });
  if (!fs.existsSync(path.join(dir, out))) die("render made no file");
  return (Date.now() - t) / 1000;
}

// ---------- sound: effects and a light bed, made here (no samples, no downloads) ----------
const SR = 44100;
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function bandpass(x, f0, q) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const f = typeof f0 === "function" ? f0(i / SR) : f0, w = 2 * Math.PI * f / SR, al = Math.sin(w) / (2 * q), b0 = al, a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al; const v = (b0 * x[i] - b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
function sfx(type, seed = 1) {
  const R = rng(seed), N = (s) => Math.round(s * SR), out = (len) => new Float32Array(N(len));
  if (type === "pop") { const y = out(0.12); for (let i = 0; i < y.length; i++) { const t = i / SR, f = 700 + 900 * Math.min(1, t / 0.05); y[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.035) * Math.min(1, t / 0.002) * 0.8; } return y; }
  if (type === "tick") { const y = out(0.05); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = Math.sin(2 * Math.PI * 2100 * t) * Math.exp(-t / 0.01) * 0.5; } return y; }
  if (type === "drip") { const y = out(0.16); for (let i = 0; i < y.length; i++) { const t = i / SR, f = 520 * Math.pow(3.2, Math.min(1, t / 0.03)); y[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.04) * Math.min(1, t / 0.001) * 0.7; } return y; }
  if (type === "whoosh" || type === "swish") {
    const L = type === "whoosh" ? 0.42 : 0.3, n = out(L); for (let i = 0; i < n.length; i++) n[i] = R() * 2 - 1;
    const y = bandpass(n, (t) => 350 + 2600 * Math.sin(Math.PI * Math.min(1, t / L)) ** 2, 1.2);
    for (let i = 0; i < y.length; i++) { const t = i / SR, e = Math.sin(Math.PI * Math.min(1, t / L)) ** 1.6; y[i] *= e * (type === "whoosh" ? 1.1 : 0.7); } return y;
  }
  if (type === "door") {
    const y = out(0.5); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = Math.sin(2 * Math.PI * (62 - 20 * t) * t) * Math.exp(-t / 0.09) * 0.9; }
    const k = bandpass(Float32Array.from({ length: N(0.05) }, () => R() * 2 - 1), 2400, 2); const o = N(0.035);
    for (let i = 0; i < k.length; i++) y[o + i] += k[i] * Math.exp(-i / SR / 0.012) * 1.2;
    const th = bandpass(Float32Array.from({ length: N(0.25) }, () => R() * 2 - 1), 180, 0.7); for (let i = 0; i < th.length; i++) y[i] += th[i] * Math.exp(-i / SR / 0.06) * 1.6; return y;
  }
  if (type === "ding") { const y = out(0.6); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = (Math.sin(2 * Math.PI * 1318.5 * t) + 0.5 * Math.sin(2 * Math.PI * 1975.5 * t)) * Math.exp(-t / 0.16) * Math.min(1, t / 0.003) * 0.45; } return y; }
  if (type === "boing") { const y = out(0.35); for (let i = 0; i < y.length; i++) { const t = i / SR, f = 180 + 120 * Math.sin(2 * Math.PI * 9 * t) * Math.exp(-t / 0.12); y[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.1) * 0.7; } return y; }
  if (type === "cash") { const y = out(0.4); for (const [f, d] of [[2637, 0], [3136, 0.06]]) for (let i = N(d); i < y.length; i++) { const t = i / SR - d; y[i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.08) * 0.35; } return y; }
  if (type.startsWith("baa_")) {                                       // a goat's bleat: buzzy voiced source, vibrato, vowel formants
    const v = { thin: [520, 1.0, 0.55, 7.5, 0.02], hoarse: [230, 0.9, 0.6, 5, 0.25], long: [360, 1.3, 0.95, 6.5, 0.05], mid: [340, 0.9, 0.6, 7, 0.06], low: [260, 1.0, 0.7, 6, 0.08] }[type.slice(4)] || [340, 0.9, 0.6, 7, 0.06];
    const [f0, len0, L, vib, noise] = v, y = out(L); let ph = 0;
    for (let i = 0; i < y.length; i++) { const t = i / SR, f = f0 * (1 + 0.08 * Math.sin(2 * Math.PI * vib * t) + 0.06 * Math.sin(Math.PI * t / L)) * len0; ph += f / SR; const saw = 2 * (ph % 1) - 1; y[i] = saw * 0.6 + (R() * 2 - 1) * noise; }
    let z = bandpass(y, 900, 1.6), z2 = bandpass(y, 2400, 2.2);
    for (let i = 0; i < y.length; i++) { const t = i / SR, e = Math.min(1, t / 0.04) * Math.min(1, (L - t) / 0.12) * (0.75 + 0.25 * Math.sin(2 * Math.PI * vib * 0.5 * t)); y[i] = (z[i] * 1.3 + z2[i] * 0.7) * e * 0.9; }
    return y;
  }
  return out(0.01);
}
function bed(dur, stops) {
  const y = new Float32Array(Math.ceil(dur * SR)), bpm = 100, beat = 60 / bpm;
  const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const pat = [0, 2, 1, 2, 0, 1, 2, 1];
  for (let b = 0; b * beat * 0.5 < dur; b++) {
    const t0 = b * beat * 0.5, ch = prog[Math.floor(b / 8) % 4], note = ch[pat[b % 8]] + 12, f = hz(note), s0 = Math.round(t0 * SR);
    for (let i = 0; i < SR * 0.5 && s0 + i < y.length; i++) { const t = i / SR; y[s0 + i] += (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t)) * Math.exp(-t / 0.22) * Math.min(1, t / 0.006) * 0.16; }
    if (b % 8 === 0) { const fr = hz(ch[0] - 12), len = 8 * beat * 0.5; for (let i = 0; i < len * SR && s0 + i < y.length; i++) { const t = i / SR; y[s0 + i] += Math.sin(2 * Math.PI * fr * t) * Math.min(1, t / 0.4) * Math.min(1, (len - t) / 0.3) * 0.1; } }
  }
  for (const [a, b] of stops || []) for (let i = Math.max(0, Math.round(a * SR)); i < Math.min(y.length, Math.round(b * SR)); i++) { const t = i / SR, g = Math.min(1, (t - a) / 0.04, (b - t) / 0.25); y[i] *= 1 - Math.max(0, Math.min(1, g)); }
  return y;
}
function writeWav(file, x) {
  const b = Buffer.alloc(44 + x.length * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, b);
}
function soundEvents(F) {                                           // what makes a sound, from the film itself
  const ev = [], add = (t, type, g = 1) => { if (t >= 0 && t < F.dur) ev.push({ t: +t.toFixed(3), type, g }); };
  F.shots.forEach((s, k) => {
    const prev = F.shots[k - 1];
    if (s.insert && (!prev || !prev.insert)) add(s.t0 - 0.12, "swish", 0.8);
    if (prev && prev.insert && !s.insert) add(s.t0 - 0.12, "swish", 0.6);
    if (s.cam && s.cam.move === "crash") add(s.t0 - 0.08, "whoosh", 0.9);
    for (const m of s.marks || []) { const at = m.atT != null ? m.atT : s.t0 + (m.at || 0) * (m.at <= 1 ? (s.t1 - s.t0) : 1); add(at, m.type === "check" ? "ding" : m.type === "money" ? "cash" : m.type === "sweat" || m.type === "drop" ? "tick" : m.type === "?" ? "boing" : "pop", 0.8); }
    for (const ov of Object.values(s.set || {})) if (ov.bleat && ov.bleat.from != null) add(ov.bleat.from, "baa_" + ov.bleat.voice, 0.55);
    for (const [id, ov] of Object.entries(s.set || {})) if (ov.move) add(s.t0 + (ov.w1 || 0.7) * (s.t1 - s.t0) + 0.05, "door", 0.9);
    for (const e of s.sfx || []) add(e.atT != null ? e.atT : s.t0 + (e.at || 0), e.type, e.g || 1);
    if (s.drip && F.drip) { const per = F.drip.every || 0.6; for (let t = Math.ceil(s.t0 / per) * per; t < s.t1; t += per) add(t + per * 0.35, "drip", 0.55); }
  });
  return ev.sort((a, b) => a.t - b.t);
}
function loudness(file) { const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { soft: true }); const s = r.stderr || ""; const I = s.match(/I:\s+(-?[\d.]+) LUFS/g); const P2 = s.match(/Peak:\s+(-?[\d.]+) dBFS/g); return { I: I ? parseFloat(I[I.length - 1].split(/\s+/)[1]) : null, peak: P2 ? parseFloat(P2[P2.length - 1].split(/\s+/)[1]) : null }; }

// ---------- board, cover, film ----------
function makeBoard() {
  const { F } = buildFilm(estimateWords), pick = (P.board && P.board.length ? P.board : [0, 3, 6, 10, 14, 18, 22, 26, 30]).filter((i) => i < F.shots.length).slice(0, 9);
  F.board = pick.map((i, n) => ({ t: F.shots[i].t0 + (F.shots[i].t1 - F.shots[i].t0) * 0.6, label: `${String(n + 1).replace(/\d/g, (x) => "٠١٢٣٤٥٦٧٨٩"[x])}  ${strip(P.shots[i].say)}` }));
  const dir = path.join(work, "board"); fs.rmSync(dir, { recursive: true, force: true }); project(dir, F);
  const sec = render(dir, "board.mp4");
  const cols = 3, rows = Math.ceil(pick.length / cols), outDir = path.dirname(planFile), sheet = path.join(outDir, "لوحة القصة.jpg");
  const bk = topBand(path.join(dir, "board.mp4"), [0]);
  run("ffmpeg", ["-v", "error", "-y", "-i", "board.mp4", "-vf", `${unband(bk)},scale=360:640,tile=${cols}x${rows}:padding=14:margin=14:color=0x2a1d17`, "-frames:v", "1", "-q:v", "3", sheet], { cwd: dir });
  say({ ok: true, step: "board", stills: pick.length, sheet: path.relative(proj, sheet), seconds: Math.round(sec) });
}
function makeCover(F, outFile) {
  // a designed cover: its own shot (cam, people, marks) when the plan gives one, else a moment of a film shot
  const c = P.cover || {}, G = JSON.parse(JSON.stringify(F)), lines = c.lines || [title];
  let t;
  if (c.cam) {
    G.shots = [{ t0: 0, t1: 1, place: c.place || "street", time: c.time || "noon", cam: c.cam, people: c.people || [], marks: c.marks || [], set: c.set || {}, drip: true }];
    G.words = []; G.dur = 1; t = 0.75; if (G.drip) G.drip.grow = [[0, c.puddle || 1.4]];
    for (const p of G.props) delete p.fromT; for (const id of c.hide || []) { const p = G.props.find((x) => x.id === id); if (p) p.hide = true; }
  } else { const s = F.shots[c.shot != null ? c.shot : 0]; t = c.t != null ? c.t : s.t0 + (s.t1 - s.t0) * (c.u != null ? c.u : 0.6); }
  G.board = [{ t, cover: { lines, red: c.red != null ? c.red : null, y: c.y, size: c.size } }];
  G.signText = (G.signText || "") + " " + lines.join(" ");
  const dir = path.join(work, "cover"); fs.rmSync(dir, { recursive: true, force: true }); project(dir, G);
  render(dir, "cover.mp4");
  const ck = topBand(path.join(dir, "cover.mp4"), [0]);
  run("ffmpeg", ["-v", "error", "-y", "-i", "cover.mp4", "-vf", unband(ck), "-frames:v", "1", "-q:v", "2", outFile], { cwd: dir });
}
function makeFilm() {
  const T0 = Date.now();
  // the film's own take (صوت/{العنوان}/, written with --film) comes first; صوت/words.json is the one-film layout
  const own = path.join(proj, "صوت", safe(title), "words.json");
  const wf = opt("words") ? path.resolve(opt("words")) : fs.existsSync(own) ? own : path.join(proj, "صوت", "words.json");
  if (!fs.existsSync(wf)) die("no words yet: make the voice first (voice.mjs say, or listen.mjs for your own recording)");
  const W = JSON.parse(fs.readFileSync(wf, "utf8")), V = W.words.map((w) => ({ ...w, n: norm(w.w) })).filter((w) => w.n);
  const audio = opt("audio") ? path.resolve(opt("audio")) : path.join(path.dirname(wf), W.source || "narration.mp3");
  const { F, S } = buildFilm((S) => timeWords(S, V));
  if (P.bed !== "none") F.bedStops = (P.bedStops || []).map((w) => { const n = norm(w), i = S.findIndex((s) => s.n === n); return i >= 0 ? [F.words[i].t0 - 0.05, F.words[i].t0 + 1.1] : null; }).filter(Boolean);
  fs.writeFileSync(path.join(work, "film.json"), JSON.stringify(F, null, 1));
  say({ ok: true, step: "aligned", words: F.words.length, shots: F.shots.length, seconds: F.dur, filled: S.length - V.length });
  const dir = path.join(work, "film"); fs.rmSync(dir, { recursive: true, force: true }); project(dir, F);
  const rsec = render(dir, "video.mp4");
  say({ ok: true, step: "rendered", seconds: Math.round(rsec) });
  // sound
  const ev = soundEvents(F), fx = new Float32Array(Math.ceil(F.dur * SR)), cache = {};
  ev.forEach((e, n) => { const k = e.type; const x = cache[k + (n % 3)] || (cache[k + (n % 3)] = sfx(k, 11 + (n % 3))); const s0 = Math.round(e.t * SR); for (let i = 0; i < x.length && s0 + i < fx.length; i++) fx[s0 + i] += x[i] * e.g; });
  writeWav(path.join(work, "sfx.wav"), fx);
  const hasBed = P.bed !== "none"; if (hasBed) writeWav(path.join(work, "bed.wav"), bed(F.dur, F.bedStops));
  const inputs = ["-i", audio, "-i", "sfx.wav"].concat(hasBed ? ["-i", "bed.wav"] : []);
  const fxDb = P.fxDb != null ? P.fxDb : -9, bedDb = P.bedDb != null ? P.bedDb : -21;
  const graph = `[0]aresample=${SR},aformat=channel_layouts=mono,apad[v];[1]volume=${fxDb}dB[s]` + (hasBed ? `;[2]volume=${bedDb}dB[b];[v][s][b]amix=inputs=3:normalize=0:duration=longest[m]` : `;[v][s]amix=inputs=2:normalize=0:duration=longest[m]`);
  run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", graph, "-map", "[m]", "-t", String(F.dur), "-ar", String(SR), "mix.wav"]);
  // one gain and a limiter (no dynamic loudnorm); a second pass corrects what the limiter took away
  const L1 = loudness(path.join(work, "mix.wav")); let gain = -14 - (L1.I || -20), L2 = null;
  for (let pass = 0; pass < 3; pass++) {
    run("ffmpeg", ["-v", "error", "-y", "-i", "mix.wav", "-af", `volume=${gain.toFixed(2)}dB,alimiter=limit=0.84:attack=5:release=60:level=0`, "-ar", "48000", "final.wav"]);
    L2 = loudness(path.join(work, "final.wav")); if (L2.I == null || Math.abs(L2.I + 14) <= 0.25) break; gain += -14 - L2.I;
  }
  // deliver
  const out = path.join(proj, "جاهز", safe(title)); fs.mkdirSync(path.join(out, "فحص"), { recursive: true });
  const mp4 = path.join(out, safe(title) + ".mp4");
  const vk = topBand(path.join(dir, "video.mp4"), [F.dur * 0.2, F.dur * 0.5, F.dur * 0.8]);
  const vcodec = vk > 0 ? ["-vf", unband(vk), "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", "-r", String(F.fps || 30)] : ["-c:v", "copy"];
  run("ffmpeg", ["-v", "error", "-y", "-i", path.join(dir, "video.mp4"), "-i", "final.wav", "-map", "0:v", "-map", "1:a", ...vcodec, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", mp4]);
  if (vk > 0) say({ ok: true, step: "band", px: vk, note: "the render came out a few pixels low; cut and scaled back" });
  makeCover(F, path.join(out, "غلاف.jpg"));
  fs.writeFileSync(path.join(out, "العنوان.txt"), (P.postTitle || title) + "\n");
  fs.writeFileSync(path.join(out, "الكابشن.txt"), (P.caption || title) + "\n");
  // checks: a 1-fps sheet to look at, blank frames, length, loudness
  const n = Math.ceil(F.dur), cols = 10, rows = Math.ceil(n / cols), sheet = path.join(out, "فحص", "ورقة كل ثانية.jpg");
  run("ffmpeg", ["-v", "error", "-y", "-i", mp4, "-vf", `fps=1,scale=216:384,tile=${cols}x${rows}:padding=6:margin=6:color=0x222222`, "-frames:v", "1", "-q:v", "3", sheet]);
  const bd = run("ffmpeg", ["-hide_banner", "-nostats", "-i", mp4, "-vf", "blackdetect=d=0.05:pix_th=0.06", "-an", "-f", "null", "-"], { soft: true });
  const blanks = ((bd.stderr || "").match(/black_start:[\d.]+/g) || []).length;
  // a flat dark strip along the top (the page captured a few pixels low) is not a blank frame: check it is gone
  const edge_band = topBand(mp4, [F.dur * 0.25, F.dur * 0.5, F.dur * 0.75]);
  const pr = run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=width,height,r_frame_rate", "-of", "json", mp4]); const info = JSON.parse(pr.stdout);
  const v = info.streams.find((s) => s.width), report = { title, seconds: +(+info.format.duration).toFixed(2), size: `${v.width}x${v.height}`, fps: v.r_frame_rate, blank_frames: blanks, edge_band, lufs: L2.I, peak_dbfs: L2.peak, words: F.words.length, shots: F.shots.length, effects: ev.length, render_seconds: Math.round(rsec), build_minutes: +((Date.now() - T0) / 60000).toFixed(1) };
  fs.writeFileSync(path.join(out, "فحص", "تقرير.json"), JSON.stringify(report, null, 1));
  say({ ok: true, step: "delivered", folder: path.relative(proj, out), ...report });
}

if (cmd === "board") makeBoard();
else if (cmd === "film") makeFilm();
else if (cmd === "cover") { const f = JSON.parse(fs.readFileSync(path.join(work, "film.json"), "utf8")); const out = path.join(proj, "جاهز", safe(title)); fs.mkdirSync(out, { recursive: true }); makeCover(f, path.join(out, "غلاف.jpg")); say({ ok: true, step: "cover" }); }
/* English footer: the build of «ستيكمان خام» — storyboard (6-9 rendered stills from the plan), film (the voice's words
 * aligned to the plan's shots, rendered with HyperFrames at 1080x1920 30 fps with 2 workers, effects and a light bed
 * synthesized here, mixed to -14 LUFS with one gain and a limiter), cover, title and caption into جاهز, and the checks. */
