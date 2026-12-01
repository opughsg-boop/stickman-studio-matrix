#!/usr/bin/env node
/* «مدن خام» — the build. Turns a plan (مدن/<title>/plan.json) into a storyboard, a film, a thumbnail and a delivery.
 *   node build.mjs board  <plan.json>                  -> storyboard sheet: one rendered still per era (before the voice)
 *   node build.mjs stills <plan.json> --times a,b,c [--out dir] [--words f] [--clean]   -> full-size PNG frames at those times
 *                                                       (--clean: the picture alone, without the counter and the era card;
 *                                                        once the voice exists, at the film's own times)
 *   node build.mjs film   <plan.json> [--words f] [--audio f] [--draft] [--start s --end e]
 *        aligns the voice's words to the plan's eras (with "voice": "none", the eras keep a calm narrator's pace and
 *        nobody speaks), renders 1920x1080 30 fps (HyperFrames, 2 workers), makes the sound (1.1 "light", the default:
 *        one soft low bloom as each era renews; "full": 1.0's wind, stone and timber, wings and swell; "none"), lays
 *        the music under it (plan.music, or صوت/<title>/موسيقى.mp3 from voice.mjs music; it dips while the narrator
 *        speaks), mixes to -14 LUFS, then writes جاهز/<title>/: the MP4, صورة مصغرة.jpg, العنوان.txt, الوصف.txt (with
 *        the chapters) and فحص/ (a 1-fps sheet and a report: length, blank frames, loudness, render minutes)
 *   node build.mjs thumb  <plan.json>                  -> the thumbnail only («زمان» beside «اليوم»)
 *   node build.mjs clip   <plan.json> --start s --end e [--out f.mp4]  -> a short test clip before the voice (paced at
 *        a calm narrator's speed, the sound bed only): to judge the look and the motion before spending on the voice
 * Run it from the project folder (the one with مدن and جاهز). Prints one JSON line per step.
 */
import os from "node:os";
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
if (!["board", "film", "thumb", "stills", "clip"].includes(cmd) || !planFile) die("usage: build.mjs board|film|thumb|stills|clip <plan.json> [--words f] [--audio f]");
const P = JSON.parse(fs.readFileSync(planFile, "utf8"));
const title = (P.title || path.basename(path.dirname(planFile))).trim();
const safe = (s) => s.replace(/[\\/:*?"<>|؟]/g, "").trim();
const work = path.join(proj, ".cities", safe(title));
fs.mkdirSync(work, { recursive: true });
const run = (exe, a, o = {}) => {
  const eo = { cwd: o.cwd || work, encoding: "utf8", env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: "1", HYPERFRAMES_SKIP_SKILLS: "1" }, maxBuffer: 1 << 28, timeout: o.timeout || 3600000 };
  const r = o.shell ? spawnSync([exe, ...a].join(" "), { ...eo, shell: true }) : spawnSync(exe, a, eo);
  if (r.status !== 0 && !o.soft) die(`${exe} failed: ${(r.stderr || r.stdout || "").slice(-700)}`);
  return r;
};
const AR = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);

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
// the voice keeps the plan's lead: its first word comes `lead` seconds into the film (the take's own silence counts),
// and the narration is delayed by the same amount (LEADPAD), so the first consonant never sits on the file's first frame
let LEADPAD = 0;
function voiced(S, V, lead) {
  const T = timeWords(S, V), f = T.length ? T[0].t0 : 0;
  LEADPAD = +Math.max(0, lead - f).toFixed(3);
  return LEADPAD ? T.map((o) => ({ ...o, t0: o.t0 + LEADPAD, t1: o.t1 + LEADPAD })) : T;
}
function leadAudio(audio) {
  if (!(LEADPAD > 0.005)) return audio;
  run("ffmpeg", ["-v", "error", "-y", "-i", audio, "-af", `adelay=delays=${Math.round(LEADPAD * 1000)}:all=1`, "-ar", "44100", "-ac", "2", "narration-lead.wav"]);
  return path.join(work, "narration-lead.wav");
}
function timeWords(S, V) {
  const pair = align(S, V), out = S.map((s, i) => (pair[i] >= 0 ? { t0: V[pair[i]].t0, t1: V[pair[i]].t1 } : null));
  for (let i = 0; i < out.length; i++) if (!out[i]) {
    let a = i - 1; while (a >= 0 && !out[a]) a--; let b = i + 1; while (b < out.length && !out[b]) b++;
    const ta = a >= 0 ? out[a].t1 : 0, tb = b < out.length ? out[b].t0 : ta + 0.4 * (b - a), slot = Math.max(0.05, (tb - ta) / (b - a - 1));
    out[i] = { t0: ta + slot * (i - a - 1), t1: ta + slot * (i - a - 1) + slot * 0.9, filled: true };
  }
  return out;
}
// before the voice: a calm documentary pace, about 2.1 words a second, a breath at each sentence
function estimateWords(S, lead) {
  let t = lead; return S.map((s) => { const d = 0.2 + 0.06 * s.n.length, o = { t0: t, t1: t + d }; t += d + 0.07 + (s.end ? 0.42 : 0); return o; });
}

// «أبطأ»: `gap` seconds of silence before each era's first word. The words after each cut move later by the gaps
// before them, and the film's audio gets the same silences cut in (between two words, never inside one).
let GAPCUTS = null;
function withGap(times) {
  const gap = +(P.gap || 0);
  if (!(gap > 0)) return times;
  return (S, lead) => {
    const T = times(S, lead), cuts = [];
    for (let i = 1; i < S.length; i++) if (S[i].era !== S[i - 1].era) cuts.push(+((T[i - 1].t1 + T[i].t0) / 2).toFixed(3));
    GAPCUTS = cuts;
    return T.map((o) => { const sh = cuts.filter((c) => c <= o.t0).length * gap; return { ...o, t0: o.t0 + sh, t1: o.t1 + sh }; });
  };
}
function gapAudio(audio) {
  if (!GAPCUTS || !GAPCUTS.length || !(+P.gap > 0)) return audio;
  const ms = Math.round(+P.gap * 1000), pts = [0, ...GAPCUTS];
  let fc = "";
  pts.forEach((c, j) => { const e = j + 1 < pts.length ? pts[j + 1] : null; fc += `[0]atrim=start=${c}${e != null ? `:end=${e}` : ""},asetpts=PTS-STARTPTS${j > 0 ? `,adelay=delays=${ms}:all=1` : ""}[s${j}];`; });
  fc += pts.map((_, j) => `[s${j}]`).join("") + `concat=n=${pts.length}:v=0:a=1[o]`;
  run("ffmpeg", ["-v", "error", "-y", "-i", audio, "-filter_complex", fc, "-map", "[o]", "-ar", "44100", "-ac", "2", "narration-gap.wav"]);
  say({ ok: true, step: "gap", seconds: +P.gap, cuts: GAPCUTS.length });
  return path.join(work, "narration-gap.wav");
}

// ---------- the film data ----------
function buildFilm(times) {
  const eras = P.eras || [], S = [], first = [];
  eras.forEach((e, k) => { first[k] = S.length; for (const t of toks(e.say)) S.push({ ...t, era: k }); });
  const lead = P.lead == null ? 1.6 : P.lead;
  const T = times(S, lead);
  const words = S.map((s, i) => ({ w: s.w, t0: +T[i].t0.toFixed(3), t1: +T[i].t1.toFixed(3), era: s.era }));
  const lastEnd = words.length ? words[words.length - 1].t1 : 6, dur = +(lastEnd + (P.tail != null ? P.tail : 2.2)).toFixed(3);
  const F = { fps: P.fps || 30, quality: flag("draft") ? "draft" : (P.quality || "final"), dur, land: P.land || {}, anchor: P.anchor || { type: "none", at: [0, 0] }, view: P.view || {},
    keep: P.keep || [], look: P.look || {}, tawaf: P.tawaf || null, dustColor: P.dustColor, spin: P.spin || null, words, eras: [] };
  const eraLead = P.eraLead == null ? 0.55 : P.eraLead;
  eras.forEach((e, k) => {
    const x = JSON.parse(JSON.stringify(e)); delete x.say;
    x.t0 = k === 0 ? 0 : Math.max(F.eras[k - 1].t0 + 2, +((words[first[k]] ? words[first[k]].t0 : F.eras[k - 1].t0 + 6) - eraLead).toFixed(3));
    F.eras.push(x);
  });
  F.eras.forEach((e, k) => { e.t1 = k + 1 < F.eras.length ? F.eras[k + 1].t0 : dur; });
  return { F, S, first };
}

// ---------- the page project ----------
function project(dir, F) {
  fs.mkdirSync(path.join(dir, "assets", "kit"), { recursive: true }); fs.mkdirSync(path.join(dir, "assets", "fonts"), { recursive: true });
  for (const f of fs.readdirSync(path.join(SKILL, "kit"))) if (f.endsWith(".js")) fs.copyFileSync(path.join(SKILL, "kit", f), path.join(dir, "assets", "kit", f));
  for (const f of ["Kufam.ttf", "Amiri-Bold.ttf"]) fs.copyFileSync(path.join(SKILL, "fonts", f), path.join(dir, "assets", "fonts", f));
  fs.writeFileSync(path.join(dir, "assets", "film-data.js"), "window.FILM = " + JSON.stringify(F) + ";\n");
  const dur = F.thumb ? 1 / (F.fps || 30) : F.board ? F.board.length / (F.fps || 30) : F.dur;
  fs.writeFileSync(path.join(dir, "index.html"), fs.readFileSync(path.join(SKILL, "kit", "index.html"), "utf8").replace("__DURATION__", dur.toFixed(3)).replace("__AUDIO__", ""));
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "khaam-cities-film", private: true, type: "module" }));
  fs.writeFileSync(path.join(dir, "hyperframes.json"), JSON.stringify({ entry: "index.html" }));
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ id: "khaam-cities-film", name: "khaam-cities-film" }));
}
// HyperFrames 0.8.225 sometimes captures the page a few pixels low: a flat dark strip (the page colour) along the top.
// topBand measures it (the smallest strip over a few frames, at most 40 px); unband cuts it and scales back.
function topBand(file, times) {
  let k = 99;
  for (const t of times) {
    const g = spawnSync("ffmpeg", ["-v", "error", "-ss", Number(t).toFixed(2), "-i", file, "-frames:v", "1", "-vf", "format=gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 26 });
    const b = g.stdout, W2 = 1920; if (!b || b.length < W2 * 1080) return 0;
    let n = 0;
    for (let y = 0; y < 40; y++) { let mx = 0; for (let x = 0; x < W2; x += 2) { const v = b[y * W2 + x]; if (v > mx) mx = v; } if (mx <= 22) n = y + 1; else break; }
    k = Math.min(k, n);
  }
  return k === 99 ? 0 : k;
}
const unband = (k) => (k > 0 ? `crop=1920:${1080 - k}:0:${k},scale=-2:1080:flags=lanczos,crop=1920:1080,setsar=1` : "null");
function render(dir, out, o = {}) {
  const t = Date.now();
  if (flag("dry")) { say({ ok: true, step: "dry", project: dir }); process.exit(0); }
  const target = path.join(dir, out);
  if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true });
  const cores = os.cpus().length;
  const workers = o.workers || Math.max(1, cores - 1);   // all cores but one (4 cores → 3 workers)
  const a = ["--yes", HF, "render", "--workers", String(workers), "--output", out];
  if (o.png) a.push("--format", "png-sequence");
  if (o.start != null) a.push("--start", String(o.start)); if (o.end != null) a.push("--end", String(o.end));
  run("npx", a, { cwd: dir, shell: win, timeout: 12 * 3600000 });   // a long film on a slow PC can take hours
  if (!fs.existsSync(target)) die("render made no file");
  return (Date.now() - t) / 1000;
}

// ---------- sound, made here (no samples). plan.fx: "light" (1.1, the default): one soft low bloom as each era
// renews, nothing else; "full" (1.0): wind, stone and timber, pigeons' wings, a deep swell; "none". An era's `sound`
// can still ask for knocks, a sink, wings (`wings: true`) or a swell. The music is laid in later (mixTo) ----------
const SR = 44100;
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function biquad(x, type, f0, q) {
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const f = typeof f0 === "function" ? f0(i / SR) : f0, w = (2 * Math.PI * Math.min(f, SR * 0.45)) / SR, al = Math.sin(w) / (2 * q), cs = Math.cos(w);
    let b0, b1, b2; if (type === "lp") { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; } else if (type === "hp") { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al, v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
const noise = (n, r) => { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = r() * 2 - 1; return y; };
function smoothRand(r, n, step) { const k = Math.ceil(n / step) + 2, p = Array.from({ length: k }, () => r()); return (i) => { const u = i / step, a = Math.floor(u), f = u - a, s = f * f * (3 - 2 * f); return p[a] + (p[a + 1] - p[a]) * s; }; }
function wind(dur, F, seed) {
  const n = Math.ceil(dur * SR), r = rng(seed), L = new Float32Array(n), R = new Float32Array(n);
  const g1 = smoothRand(r, n, SR * 2.6), g2 = smoothRand(r, n, SR * 1.1);
  // the valley's wind is strong in the early eras and gives way to a soft city air in the modern ones
  const lvl = (t) => { let i = 0; for (let k = 0; k < F.eras.length; k++) if (t >= F.eras[k].t0) i = k; const e = F.eras[i]; return e.wind == null ? 1 : e.wind; };
  for (const [ch, s] of [[L, 3], [R, 7]]) {
    const w = noise(n, rng(seed + s)), bp = biquad(w, "bp", (t) => 380 + 520 * g1(t * SR) + 260 * g2(t * SR), 0.7), lp = biquad(noise(n, rng(seed + s + 11)), "lp", 140, 0.7);
    for (let i = 0; i < n; i++) { const t = i / SR, env = 0.45 + 0.55 * g1(i) * (0.6 + 0.4 * g2(i)); ch[i] = (bp[i] * 0.55 + lp[i] * 0.5) * env * lvl(t); }
  }
  return [L, R];
}
function knock(kind, r) {
  const len = kind === "sink" ? 0.75 : 0.22, n = Math.round(len * SR), y = new Float32Array(n), nz = noise(n, r);
  if (kind === "stone") { const f = 90 + r() * 50, b = biquad(nz, "bp", 700 + r() * 500, 1.1); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.05) * 0.8 + b[i] * Math.exp(-t / 0.025) * 1.4; } }
  else if (kind === "timber") { const f = 560 + r() * 320, b = biquad(nz, "bp", 1900 + r() * 900, 2); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.06) * 0.35 + b[i] * Math.exp(-t / 0.018) * 1.2; } }
  else { const b = biquad(nz, "lp", 520, 0.8); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = b[i] * Math.min(1, t / 0.04) * Math.exp(-t / 0.28) * 1.6; } }
  return y;
}
function wings(len, r) {
  const n = Math.round(len * SR), y = new Float32Array(n), b = biquad(noise(n, r), "bp", 1500, 0.6), rate = 11 + r() * 6;
  for (let i = 0; i < n; i++) { const t = i / SR, am = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * rate * t + r() * 0.02), 2.2), env = Math.min(1, t / 0.12) * Math.min(1, (len - t) / 0.5); y[i] = b[i] * am * env * 1.3; }
  return y;
}
function swell(len, r) {
  const n = Math.round(len * SR), y = new Float32Array(n), lp = biquad(biquad(noise(n, r), "lp", 110, 0.7), "lp", 140, 0.7);
  for (let i = 0; i < n; i++) { const t = i / SR, u = t / len, env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.25)), 1.6) * (u < 0.8 ? 1 : Math.max(0, 1 - (u - 0.8) / 0.2)); y[i] = (lp[i] * 2.2 + Math.sin(2 * Math.PI * 41 * t) * 0.32 + Math.sin(2 * Math.PI * 55 * t + 1) * 0.2) * env; }
  return y;
}
function sound(F) {
  const mode = P.fx || "light", full = mode === "full", n = Math.ceil(F.dur * SR), L = new Float32Array(n), R = new Float32Array(n), r = rng(17), ev = [];
  if (mode === "none") return { L, R, ev };
  // no effect starts inside a spoken word, so its consonants stay clean. A knock keeps 250 ms clear before a word and
  // 50 ms after it: it moves to just before that gap when the pause has room, else past the word; knocks that would
  // land on one another are dropped. A long effect (the wings' flutter, the deep sink) starts at least 70 ms before a
  // word and dips about 16 dB while the narrator speaks. Only the deep swell sits under the words at full level.
  // (Checking a film with Whisper: after the silent lead it hears the first word «قبل» as «طبل» even on the voice
  // alone, with no effects at all; the same take without the lead is heard right. That is Whisper, not the mix.)
  const busy = (t, pre, post) => F.words.findIndex((w) => t > w.t0 - pre && t < w.t1 + post);
  const quiet = new Float32Array(n).fill(1);
  for (const w of F.words) { const a = Math.max(0, Math.round((w.t0 - 0.07) * SR)), b = Math.min(n, Math.round((w.t1 + 0.04) * SR)); for (let i = a; i < b; i++) quiet[i] = 0.15; }
  { let q = 1; for (let i = 0; i < n; i++) { q += (quiet[i] - q) * (quiet[i] < q ? 0.004 : 0.0006); quiet[i] = q; } }
  const clearOf = (t, pre, post) => {
    for (let k = 0; k < 80; k++) {
      const i = busy(t, pre, post); if (i < 0) return t;
      const w = F.words[i], prev = i > 0 ? F.words[i - 1].t1 : -1;
      if (w.t0 - pre - 0.02 > prev + post) return w.t0 - pre - 0.02;
      t = w.t1 + post;
    }
    return null;
  };
  const hits = [];
  const put = (x, t, g, pan, under) => {
    if (!under) { const short = x.length < SR * 0.3, c = short ? clearOf(t, 0.25, 0.05) : clearOf(t, 0.07, 0.02); if (c == null) return; t = c; if (short) { if (hits.some((h) => Math.abs(h - t) < 0.07)) return; hits.push(t); } }
    const s0 = Math.round(t * SR), long = !under && x.length >= SR * 0.3; const gl = g * Math.cos((pan + 1) * Math.PI / 4), gr = g * Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < x.length && s0 + i < n; i++) { if (s0 + i < 0) continue; const q = long ? quiet[s0 + i] : 1; L[s0 + i] += x[i] * gl * q; R[s0 + i] += x[i] * gr * q; } };
  F.eras.forEach((e, k) => {
    const S = e.sound || {}, modern = (e.m || 0) > 1900;
    // what rises: a run of soft knocks following the wave from the anchor outwards
    const nk = S.knocks == null ? (full ? 12 : 0) : S.knocks;
    for (let j = 0; j < nk; j++) { const t = e.t0 + 0.35 + (j / nk) * 2.3 + r() * 0.12, kind = modern ? "stone" : r() < 0.35 ? "timber" : "stone"; const x = knock(kind, r); put(x, t, (modern ? 0.16 : 0.22) * (0.6 + 0.4 * r()), r() * 1.6 - 0.8); ev.push({ t: +t.toFixed(2), type: kind }); }
    if (k > 0 && (full ? S.sink !== false : S.sink === true)) { put(knock("sink", r), e.t0 + 0.05, 0.3, -0.3); put(knock("sink", r), e.t0 + 0.35, 0.24, 0.4); ev.push({ t: +e.t0.toFixed(2), type: "sink" }); }
    if (e.pigeons && (full || S.wings === true)) { const t0 = e.t0 + (e.pigeons.from || 0.6) * (e.t1 - e.t0) * 0.1; for (let j = 0; j < 3; j++) put(wings(1.6, r), t0 - 0.1 + j * 0.12, 0.2, j - 1); const fly = e.pigeons.fly || 6.5; for (let j = 0; j < 2; j++) put(wings(1.3, r), t0 + fly - 1.0 + j * 0.15, 0.15, 0.5 - j); ev.push({ t: +t0.toFixed(2), type: "wings" }); }
    if (S.swell) { const at = e.t0 + (S.swell.at || 0), len = S.swell.len || 7; put(swell(len, r), at, S.swell.g || 0.85, 0, true); ev.push({ t: +at.toFixed(2), type: "swell" }); }
    // 1.1 light: as the city renews, one soft low bloom that peaks about a second into the new era (under the voice)
    else if (!full && k > 0 && S.bloom !== false) { const at = Math.max(0, e.t0 - 0.6); put(swell(4.5, r), at, 0.3, 0, true); ev.push({ t: +at.toFixed(2), type: "bloom" }); }
  });
  // 1.0's wind («full» only) sits under the voice: a gentle duck while the narrator speaks
  if (full) {
    const [WL, WR] = wind(F.dur, F, 5), duck = new Float32Array(n).fill(1);
    for (const w of F.words) { const a = Math.round((w.t0 - 0.08) * SR), b = Math.round((w.t1 + 0.12) * SR); for (let i = Math.max(0, a); i < Math.min(n, b); i++) duck[i] = 0.62; }
    let d = 1; for (let i = 0; i < n; i++) { d += (duck[i] - d) * (duck[i] < d ? 0.0008 : 0.00012); WL[i] *= d; WR[i] *= d; }
    for (let i = 0; i < n; i++) { L[i] += WL[i] * 0.16; R[i] += WR[i] * 0.16; }
  }
  return { L, R, ev };
}
function writeWav2(file, L, R) {
  const n = L.length, b = Buffer.alloc(44 + n * 4); b.write("RIFF", 0); b.writeUInt32LE(36 + n * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
  fs.writeFileSync(file, b);
}
function loudness(file) { const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { soft: true }); const s = r.stderr || ""; const I = s.match(/I:\s+(-?[\d.]+) LUFS/g); const P2 = s.match(/Peak:\s+(-?[\d.]+) dBFS/g); return { I: I ? parseFloat(I[I.length - 1].split(/\s+/)[1]) : null, peak: P2 ? parseFloat(P2[P2.length - 1].split(/\s+/)[1]) : null }; }

// ---------- the music (1.1) ----------
// plan.music: a file in the project («صوت/…mp3»), or {file, db: dB up or down from the default level}. Without it the
// film takes صوت/<title>/موسيقى.mp3 when voice.mjs music made one. "music": false keeps the film without music.
function musicFile() {
  if (P.music === false) return null;
  const m = P.music && (typeof P.music === "string" ? P.music : P.music.file);
  const f = m ? path.resolve(proj, m) : path.join(proj, "صوت", safe(title), "موسيقى.mp3");
  if (fs.existsSync(f)) return f;
  if (m) die(`music file not found: ${m}`);
  return null;
}
function silence(sec, name) { run("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `anullsrc=r=${SR}:cl=stereo`, "-t", sec.toFixed(3), name]); return path.join(work, name); }
// the mix: the voice (or silence), the effects at fxDb, and the music. Under a narrator the music sits about 12 LU below
// him and dips while he speaks; with no narrator it carries the film. It fades in over 1.5 s and out over the last 3.5 s.
function mixTo(out, F, voice, fxFile, spoken) {
  const fxDb = P.fxDb != null ? P.fxDb : -3, mus = musicFile(), ins = ["-i", voice, "-i", fxFile];
  const V = `[0]aresample=${SR},aformat=channel_layouts=stereo,apad`;
  let graph = `${V}[v];[1]volume=${fxDb}dB[s];[v][s]amix=inputs=2:normalize=0:duration=longest[o]`;
  if (mus) {
    const Lm = loudness(mus).I, Lv = spoken ? loudness(voice).I : null, off = +((P.music && P.music.db) || 0);
    const mg = (Lv != null ? Lv - 12 : -16) + off - (Lm != null ? Lm : -16), fo = Math.max(0, F.dur - 3.5);
    const M = `[2]aresample=${SR},aformat=channel_layouts=stereo,atrim=0:${F.dur.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=1.5,afade=t=out:st=${fo.toFixed(3)}:d=3.5,volume=${mg.toFixed(2)}dB`;
    ins.push("-stream_loop", "-1", "-i", mus);   // a track shorter than the film loops
    graph = spoken
      ? `${V},asplit=2[v][k];[1]volume=${fxDb}dB[s];${M}[m0];[m0][k]sidechaincompress=threshold=0.03:ratio=3:attack=40:release=700[m];[v][s][m]amix=inputs=3:normalize=0:duration=longest[o]`
      : `${V}[v];[1]volume=${fxDb}dB[s];${M}[m];[v][s][m]amix=inputs=3:normalize=0:duration=longest[o]`;
  }
  run("ffmpeg", ["-v", "error", "-y", ...ins, "-filter_complex", graph, "-map", "[o]", "-t", String(F.dur), "-ar", String(SR), out]);
  return mus;
}

// ---------- the steps ----------
function voiceWords() {
  const own = path.join(proj, "صوت", safe(title), "words.json");
  const wf = opt("words") ? path.resolve(opt("words")) : fs.existsSync(own) ? own : null;
  if (!wf || !fs.existsSync(wf)) return null;
  const W = JSON.parse(fs.readFileSync(wf, "utf8"));
  return { wf, W, V: W.words.map((w) => ({ ...w, n: norm(w.w) })).filter((w) => w.n) };
}
function filmData() {
  // stills follow the film's own voice once it exists (the same times as the film); the board and a test clip come before it
  // "voice": "none" (no narrator): the eras keep the calm pace of their sentences and nobody speaks
  const vw = P.voice === "none" ? null : cmd === "film" || cmd === "stills" ? voiceWords() : opt("words") ? voiceWords() : null;
  if (cmd === "film" && !vw && P.voice !== "none") die("no words yet: make the voice first (voice.mjs say, or listen.mjs for your own recording), or set \"voice\": \"none\" for a film with no narrator");
  return { ...buildFilm(withGap(vw ? (S, lead) => voiced(S, vw.V, lead) : estimateWords)), vw };
}
// the moment of an era that stands for it: after its rise, still near the anchor view
const eraMoment = (e, u) => +(e.t0 + Math.min(e.t1 - e.t0 - 0.2, Math.max(3.2, (e.t1 - e.t0) * (u == null ? 0.42 : u)))).toFixed(3);
function makeBoard() {
  const { F } = filmData(), pick = (P.board && P.board.length ? P.board : F.eras.map((_, i) => i)).filter((i) => i < F.eras.length).slice(0, 12);
  F.board = pick.map((i, n) => { const e = F.eras[i]; return { t: e.boardT != null ? e.boardT : eraMoment(e, e.boardU), label: `${AR(n + 1)}   ${e.hLabel || AR(e.h) + " هـ"}  ·  ${e.title || ""}` }; });
  const dir = path.join(work, "board"); fs.rmSync(dir, { recursive: true, force: true }); project(dir, F);
  const sec = render(dir, "board.mp4");
  const cols = 3, rows = Math.ceil(pick.length / cols), outDir = path.dirname(planFile), sheet = path.join(outDir, "لوحة القصة.jpg");
  const bk = topBand(path.join(dir, "board.mp4"), [0]);
  run("ffmpeg", ["-v", "error", "-y", "-i", "board.mp4", "-vf", `${unband(bk)},scale=640:360,tile=${cols}x${rows}:padding=12:margin=12:color=0x1a1512`, "-frames:v", "1", "-q:v", "3", sheet], { cwd: dir });
  say({ ok: true, step: "board", stills: pick.length, sheet: path.relative(proj, sheet), seconds: Math.round(sec) });
}
function makeStills() {
  const { F } = filmData(), times = String(opt("times", "")).split(",").filter(Boolean).map(Number);
  if (!times.length) die("give --times a,b,c (seconds)");
  F.board = times.map((t) => ({ t }));
  if (flag("clean")) F.noText = true;   // the picture alone: no counter, no era card
  if (flag("dry")) { say({ ok: true, step: "dry", dur: F.dur, eras: F.eras.map((e) => [e.t0, e.t1]) }); process.exit(0); }
  const dir = path.join(work, "stills"); fs.rmSync(dir, { recursive: true, force: true }); project(dir, F);
  const sec = render(dir, "frames", { png: true, workers: 1 });
  const outDir = path.resolve(opt("out", path.join(path.dirname(planFile), "صور")));
  fs.mkdirSync(outDir, { recursive: true });
  const pngs = fs.readdirSync(path.join(dir, "frames")).filter((f) => f.endsWith(".png")).sort();
  const names = [];
  pngs.slice(0, times.length).forEach((f, i) => { const d = Math.round(times[i] * 10), nm = `${Math.floor(d / 600)}-${String(Math.floor(d / 10) % 60).padStart(2, "0")}.${d % 10}.png`; fs.copyFileSync(path.join(dir, "frames", f), path.join(outDir, nm)); names.push(nm); });
  say({ ok: true, step: "stills", frames: names, folder: outDir, seconds: Math.round(sec), dur: F.dur, eras: F.eras.map((e) => [e.t0, e.t1]) });
}
function makeThumb(F, outFile) {
  const T = P.thumb || {}, G = JSON.parse(JSON.stringify(F)), a = F.eras[T.left != null ? T.left : 0], b = F.eras[T.right != null ? T.right : F.eras.length - 1];
  G.thumb = { left: T.leftT != null ? T.leftT : eraMoment(a, T.leftU == null ? 0.5 : T.leftU), right: T.rightT != null ? T.rightT : eraMoment(b, T.rightU == null ? 0.5 : T.rightU), labels: T.labels || ["زمان", "اليوم"], title: T.title || null, crop: T.crop };
  const dir = path.join(work, "thumb"); fs.rmSync(dir, { recursive: true, force: true }); project(dir, G);
  render(dir, "thumb.mp4", { workers: 1 });
  const k = topBand(path.join(dir, "thumb.mp4"), [0]);
  run("ffmpeg", ["-v", "error", "-y", "-i", "thumb.mp4", "-vf", unband(k), "-frames:v", "1", "-q:v", "2", outFile], { cwd: dir });
}
function makeClip() {
  const { F } = filmData(), st = +opt("start", 0), en = Math.min(F.dur, +opt("end", st + 10));
  if (!(en > st)) die("give --start and --end inside the film (seconds)");
  const dir = path.join(work, "clip"); fs.rmSync(dir, { recursive: true, force: true }); project(dir, F);
  const rsec = render(dir, "clip.mp4", { start: st, end: en });
  const snd = sound({ ...F, words: [] }); writeWav2(path.join(work, "clip-fx.wav"), snd.L, snd.R);
  mixTo(path.join(work, "clip-mix.wav"), F, silence(F.dur, "clip-voice.wav"), "clip-fx.wav", false);   // the music too, if there is one
  run("ffmpeg", ["-v", "error", "-y", "-ss", String(st), "-t", String(en - st), "-i", "clip-mix.wav", "-ar", "48000", "clip-a.wav"]);
  const L1 = loudness(path.join(work, "clip-a.wav")), g = Math.min(12, -20 - (L1.I || -30));   // a light bed alone is not pushed up
  const out = path.resolve(opt("out", path.join(path.dirname(planFile), "تجربة.mp4")));
  const vk = topBand(path.join(dir, "clip.mp4"), [0.5, (en - st) / 2]);
  const vcodec = vk > 0 ? ["-vf", unband(vk), "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p"] : ["-c:v", "copy"];
  run("ffmpeg", ["-v", "error", "-y", "-i", path.join(dir, "clip.mp4"), "-i", "clip-a.wav", "-map", "0:v", "-map", "1:a", ...vcodec, "-af", `volume=${g.toFixed(2)}dB,alimiter=limit=0.84:level=0`, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", out]);
  say({ ok: true, step: "clip", file: out, from: st, to: en, band: vk, render_seconds: Math.round(rsec), eras: F.eras.map((e) => [e.t0, e.t1]) });
}
function makeFilm() {
  const T0 = Date.now();
  const { F, S, vw } = filmData(), spoken = P.voice !== "none";
  const audio = spoken ? gapAudio(leadAudio(opt("audio") ? path.resolve(opt("audio")) : path.join(path.dirname(vw.wf), vw.W.source || "narration.mp3"))) : silence(F.dur, "narration-none.wav");
  fs.writeFileSync(path.join(work, "film.json"), JSON.stringify(F, null, 1));
  say({ ok: true, step: "aligned", voice: spoken ? "narrator" : "none", words: spoken ? F.words.length : 0, eras: F.eras.length, seconds: F.dur, filled: spoken ? S.length - vw.V.length : 0 });
  const dir = path.join(work, "film"); fs.rmSync(dir, { recursive: true, force: true }); project(dir, F);
  const st = opt("start"), en = opt("end");
  const rsec = render(dir, "video.mp4", { start: st, end: en });
  say({ ok: true, step: "rendered", seconds: Math.round(rsec) });
  // sound
  const snd = sound(spoken ? F : { ...F, words: [] });
  writeWav2(path.join(work, "fx.wav"), snd.L, snd.R);
  const mus = mixTo(path.join(work, "mix.wav"), F, audio, "fx.wav", spoken);
  // one gain to -14 LUFS and a limiter; a film with no narrator and no music stays quiet (the gain stops at +18 dB)
  const L1 = loudness(path.join(work, "mix.wav")); let gain = Math.min(18, -14 - (L1.I || -20)), L2 = null;
  for (let pass = 0; pass < 3; pass++) {
    run("ffmpeg", ["-v", "error", "-y", "-i", "mix.wav", "-af", `volume=${gain.toFixed(2)}dB,alimiter=limit=0.84:attack=5:release=60:level=0`, "-ar", "48000", "final.wav"]);
    L2 = loudness(path.join(work, "final.wav")); if (L2.I == null || Math.abs(L2.I + 14) <= 0.25 || gain >= 18) break; gain = Math.min(18, gain + (-14 - L2.I));
  }
  // deliver
  const out = path.join(proj, "جاهز", safe(title)); fs.mkdirSync(path.join(out, "فحص"), { recursive: true });
  const mp4 = path.join(out, safe(title) + ".mp4");
  const vk = topBand(path.join(dir, "video.mp4"), [F.dur * 0.2, F.dur * 0.5, F.dur * 0.8]);
  const aIn = st != null ? ["-ss", String(st), "-t", String((en != null ? +en : F.dur) - +st)] : [];
  const vcodec = vk > 0 ? ["-vf", unband(vk), "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-r", String(F.fps || 30)] : ["-c:v", "copy"];
  run("ffmpeg", ["-v", "error", "-y", "-i", path.join(dir, "video.mp4"), ...aIn, "-i", "final.wav", "-map", "0:v", "-map", "1:a", ...vcodec, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", mp4]);
  if (vk > 0) say({ ok: true, step: "band", px: vk, note: "the render came out a few pixels low; cut and scaled back" });
  makeThumb(F, path.join(out, "صورة مصغرة.jpg"));
  // title, description and chapters: one per era, except that YouTube drops every chapter when one lasts under 10 s,
  // so an era that would make a chapter shorter than that joins its neighbour's chapter (only in short films)
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const chs = [];
  F.eras.forEach((e, i) => {
    const name = `${e.chapter || e.title || ""}${e.m ? ` (${AR(e.m)} م)` : ""}`, t = i === 0 ? 0 : Math.floor(e.t0), last = chs[chs.length - 1];
    if (last && t - last.t < 10) last.names.push(name); else chs.push({ t, names: [name] });
  });
  while (chs.length > 1 && Math.floor(F.dur) - chs[chs.length - 1].t < 10) { const z = chs.pop(); chs[chs.length - 1].names.push(...z.names); }
  const chapters = chs.map((c) => `${mmss(c.t)} ${c.names.join("، ")}`).join("\n");
  fs.writeFileSync(path.join(out, "العنوان.txt"), (P.postTitle || title) + "\n");
  fs.writeFileSync(path.join(out, "الوصف.txt"), (P.description || title) + "\n\n" + "الفصول:\n" + chapters + "\n");
  // checks: a 1-fps sheet, blank frames, length, loudness
  const n = Math.ceil(F.dur), cols = 10, rows = Math.ceil(n / cols), sheet = path.join(out, "فحص", "ورقة كل ثانية.jpg");
  run("ffmpeg", ["-v", "error", "-y", "-i", mp4, "-vf", `fps=1,scale=320:180,tile=${cols}x${rows}:padding=6:margin=6:color=0x222222`, "-frames:v", "1", "-q:v", "3", sheet]);
  const bd = run("ffmpeg", ["-hide_banner", "-nostats", "-i", mp4, "-vf", "blackdetect=d=0.05:pix_th=0.04", "-an", "-f", "null", "-"], { soft: true });
  const blanks = ((bd.stderr || "").match(/black_start:[\d.]+/g) || []).length;
  const edge_band = topBand(mp4, [F.dur * 0.25, F.dur * 0.5, F.dur * 0.75]);
  const pr = run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=width,height,r_frame_rate", "-of", "json", mp4]); const info = JSON.parse(pr.stdout);
  const v = info.streams.find((s) => s.width);
  const report = { title, seconds: +(+info.format.duration).toFixed(2), size: `${v.width}x${v.height}`, fps: v.r_frame_rate, blank_frames: blanks, edge_band, lufs: L2.I, peak_dbfs: L2.peak, voice: spoken ? "narrator" : "none", music: mus ? path.relative(proj, mus) : null, fx: P.fx || "light", spin: P.spin || null, words: spoken ? F.words.length : 0, eras: F.eras.map((e) => ({ t0: e.t0, year: e.m, title: e.title })), effects: snd.ev.length, render_seconds: Math.round(rsec), build_minutes: +((Date.now() - T0) / 60000).toFixed(1) };
  fs.writeFileSync(path.join(out, "فحص", "تقرير.json"), JSON.stringify(report, null, 1));
  say({ ok: true, step: "delivered", folder: path.relative(proj, out), ...report });
}

if (cmd === "board") makeBoard();
else if (cmd === "stills") makeStills();
else if (cmd === "film") makeFilm();
else if (cmd === "clip") makeClip();
else if (cmd === "thumb") { const f = fs.existsSync(path.join(work, "film.json")) ? JSON.parse(fs.readFileSync(path.join(work, "film.json"), "utf8")) : filmData().F; const out = path.join(proj, "جاهز", safe(title)); fs.mkdirSync(out, { recursive: true }); makeThumb(f, path.join(out, "صورة مصغرة.jpg")); say({ ok: true, step: "thumb", file: path.relative(proj, path.join(out, "صورة مصغرة.jpg")) }); }
/* English footer: the build of «مدن خام» — storyboard (one rendered still per era), stills, the film (the voice's
 * words aligned to the plan's eras, or no narrator at a calm pace; rendered with HyperFrames at 1920x1080 30 fps with 2
 * workers under the slow 1.1 turn; the light sound (a soft bloom as each era renews) or 1.0's full bed of wind, knocks,
 * wings and a swell; the music under the voice, dipping while it speaks; mixed to -14 LUFS with one gain and a limiter),
 * the thumbnail («زمان» beside «اليوم»), title, description with chapters, and the checks. */
