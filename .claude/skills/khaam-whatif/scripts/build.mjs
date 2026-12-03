#!/usr/bin/env node
/* «ماذا لو خام» — the build. Turns a plan (قصص/<title>/plan.json) into a storyboard, a film, a thumbnail and a delivery.
 *   node build.mjs board  <plan.json>                    -> لوحة القصة.jpg: the hero and the cast, the places, one still per beat
 *   node build.mjs film   <plan.json> [--draft] [--from s --to s] [--workers 2] [--no-voice]
 *        the voice's words timed on the voice's own envelope, gaps for the picture, 1920x1080 30 fps (HyperFrames),
 *        music muffled in each freeze, a few scene sounds kept out of the words, -14 LUFS, then جاهز/<title>/:
 *        the MP4, صورة مصغرة.jpg, العنوان.txt, الوصف.txt (chapters), سؤال التعليقات.txt and فحص/
 *   node build.mjs thumb  <plan.json>                    -> the thumbnail only (from a 2560x1440 render)
 *   node build.mjs stills <plan.json> --times 1.5,8.2 [--size 2560x1440] [--out dir] [--names a,b] [--plain]
 *   node build.mjs time   <plan.json>                    -> the film's length and each shot's time, no render
 * Run it from the project folder (the one with قصص، جاهز، صوت). Prints one JSON line per step.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import vm from "node:vm";
import os from "node:os";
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
if (!["board", "film", "thumb", "stills", "time"].includes(cmd) || !planFile) die("usage: build.mjs board|film|thumb|stills|time <plan.json>");
const P = JSON.parse(fs.readFileSync(planFile, "utf8"));
const title = (P.title || path.basename(path.dirname(planFile))).trim();
const safe = (s) => s.replace(/[\\/:*?"<>|؟?]/g, "").replace(/\s+/g, " ").trim();
const work = path.join(proj, ".whatif", safe(title));
fs.mkdirSync(work, { recursive: true });
// a folder removed file by file, never with fs.rmSync: on Node 23+ a busy file there can crash the process instead of throwing
function rmrf(p) {
  let st; try { st = fs.lstatSync(p); } catch { return; }
  if (st.isDirectory()) { for (const n of fs.readdirSync(p)) rmrf(path.join(p, n)); for (let i = 0; i < 5; i++) { try { fs.rmdirSync(p); return; } catch { const t = Date.now() + 200; while (Date.now() < t); } } }
  else for (let i = 0; i < 5; i++) { try { fs.unlinkSync(p); return; } catch { const t = Date.now() + 200; while (Date.now() < t); } }
}
const run = (exe, a, o = {}) => {
  const eo = { cwd: o.cwd || work, encoding: "utf8", env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: "1", HYPERFRAMES_SKIP_SKILLS: "1", ...(o.env || {}) }, maxBuffer: 1 << 28, timeout: o.timeout || 7200000 };
  const r = o.shell ? spawnSync([exe, ...a].join(" "), { ...eo, shell: true }) : spawnSync(exe, a, eo);
  if (r.status !== 0 && !o.soft) die(`${exe} failed: ${(r.stderr || r.stdout || "").slice(-800)}`);
  return r;
};

// ---------- words ----------
const HARAKAT = /[\u064B-\u0652\u0670\u0640]/g;
const strip = (s) => String(s || "").replace(/\[[^\]]*\]/g, " ").replace(HARAKAT, "").replace(/[،؛؟.,:;!?"«»()\[\]…\-–—]/g, "").trim();
const norm = (s) => strip(s).replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, "");
const toks = (s) => String(s || "").replace(/\[[^\]]*\]/g, " ").split(/\s+/).map((w) => ({ w: strip(w), n: norm(w), end: /[.!؟?…]$/.test(w), comma: /[،,؛:]$/.test(w), q: /[؟?]$/.test(w) })).filter((x) => x.n);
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
  for (let i = 0; i < out.length; i++) if (!out[i]) {
    let a = i - 1; while (a >= 0 && !out[a]) a--; let b = i + 1; while (b < out.length && !out[b]) b++;
    const ta = a >= 0 ? out[a].t1 : 0, tb = b < out.length ? out[b].t0 : ta + 0.4 * (b - a), slot = Math.max(0.05, (tb - ta) / (b - a - 1));
    out[i] = { t0: ta + slot * (i - a - 1), t1: ta + slot * (i - a - 1) + slot * 0.9, filled: true };
  }
  return out;
}
function estimateWords(S) {                                 // before the voice: about 2.2 words a second, with the plan's gaps and holds
  let t = 0.3 + (P.lead || 0), prev = -1; return S.map((s, i) => {
    if (s.shot !== prev) { if (prev >= 0 && P.shots[prev].hold) t += P.shots[prev].hold; if (P.shots[s.shot].gap && s.shot > 0) t += P.shots[s.shot].gap; prev = s.shot; }
    const d = 0.16 + 0.045 * s.n.length, o = { t0: t, t1: t + d }; t += d + 0.06 + (s.end ? 0.3 : s.comma ? 0.14 : 0); return o; });
}
const planGaps = () => Object.fromEntries((P.shots || []).map((s, k) => [k, s.gap || 0]).filter(([k, g]) => g && +k > 0));

// ---------- the voice's own envelope: speech runs, and word starts snapped onto them ----------
const SR = 44100;
function pcmOf(file) { const r = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(SR), "-f", "s16le", "-"], { maxBuffer: 1 << 30 }); if (r.status !== 0) die("could not read " + file); const b = r.stdout, n = b.length >> 1, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = b.readInt16LE(i * 2) / 32768; return x; }
// (the hop in seconds is the hop in samples over the rate: 221 samples is 5.011 ms, and calling it 5 ms drifted the
// words 0.3 s off by the end of a 2-minute film)
function envelope(x) { const hop = Math.round(SR * 0.005), win = Math.round(SR * 0.01), e = []; for (let s = 0; s + win < x.length; s += hop) { let a = 0; for (let i = 0; i < win; i++) a += x[s + i] * x[s + i]; e.push(10 * Math.log10(a / win + 1e-12)); } return { e, hop: hop / SR }; }
function runsOf(env, on = -42, bridge = 0.03) {
  const R = []; let s = -1;
  for (let i = 0; i < env.e.length; i++) { const v = env.e[i] > on; if (v && s < 0) s = i; if (!v && s >= 0) { let j = i; while (j < env.e.length && env.e[j] <= on && (j - i) * env.hop < bridge) j++; if (j < env.e.length && env.e[j] > on && (j - i) * env.hop < bridge) { i = j; continue; } R.push([s * env.hop, i * env.hop]); s = -1; } }
  if (s >= 0) R.push([s * env.hop, env.e.length * env.hop]); return R;
}
function snapWords(words, runs) {
  // a word whose aligned start sits within 0.15 s of a speech run's start takes the run's start (the envelope wins)
  for (const w of words) { let best = null; for (const [a] of runs) { const d = Math.abs(a - w.t0); if (d < 0.15 && (!best || d < best.d)) best = { a, d }; } if (best) w.t0 = +best.a.toFixed(3); }
  return words;
}

// ---------- the film data ----------
const DIG = (s) => String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
function buildFilm(times, gaps) {
  const shots = P.shots || [], S = [], first = [];
  shots.forEach((sh, k) => { first[k] = S.length; for (const t of toks(sh.say)) S.push({ ...t, shot: k }); });
  const T = times(S);
  const words = S.map((s, i) => ({ w: s.w, t0: +T[i].t0.toFixed(3), t1: +T[i].t1.toFixed(3), end: s.end, comma: s.comma, q: s.q, shot: s.shot }));
  const lastEnd = words.length ? words[words.length - 1].t1 : 1, dur = +(lastEnd + (P.tail != null ? P.tail : 1.0)).toFixed(3);
  const F = { fps: 30, W: 1920, H: 1080, dur, hero: P.hero || {}, cast: P.cast || {}, captions: P.captions !== false, shots: [], cards: [], signText: (P.signs || []).join(" "), melonSign: /سعود|خليج|حجاز|كويت|إمارات|امارات|قطر|بحرين|عمان/.test(P.dialect || "سعودي") ? "حبحب طازج" : "بطيخ طازج" };
  // shots start just before their first word (a gap before a shot belongs to it: the picture plays in it)
  shots.forEach((sh, k) => {
    const w0 = words[first[k]];
    const t0 = k === 0 ? 0 : Math.max(F.shots[k - 1].t0 + 0.4, +((w0 ? w0.t0 : 0) - 0.12 - (gaps && gaps[k] ? gaps[k] : 0)).toFixed(3));
    F.shots.push({ t0 });
  });
  F.shots.forEach((s, k) => { s.t1 = k + 1 < F.shots.length ? F.shots[k + 1].t0 : dur; });
  const wordAt = (k, spec) => {
    // "تصفّق" (first in the shot), "تصفّق#2" (second time it is said in the shot)
    let [w, nth] = String(spec).split("#"); nth = +(nth || 1); const n = norm(w); let c = 0;
    for (let i = first[k]; i < S.length && S[i].shot === k; i++) if (S[i].n === n || S[i].n.startsWith(n) || n.startsWith(S[i].n) && S[i].n.length > 2) { c++; if (c === nth) return words[i]; }
    return null;
  };
  const HIT = new Set(["clap", "tap", "drop", "topple", "shake", "letgo"]);
  shots.forEach((sh, k) => {
    const out = F.shots[k], s = JSON.parse(JSON.stringify(sh)); delete s.say; delete s.beat; delete s.gap;
    Object.assign(out, s, { beat: sh.beat || null });
    out.seed = s.seed != null ? s.seed : k + 1;
    out.ev = (s.ev || []).map((e) => {
      let t = out.t0;
      if (e.word) { const w = wordAt(k, e.word); if (!w) say({ ok: true, warn: `shot ${k + 1}: the word «${e.word}» is not in its text; the event goes to the shot's start` }); else t = (e.end ? w.t1 : w.t0) - (HIT.has(e.do) && !e.end ? 0.07 : 0); }
      else if (e.at != null) t = out.t0 + e.at;
      else if (e.u != null) t = out.t0 + e.u * (out.t1 - out.t0);
      if (e.after) t += e.after;
      const o = Object.assign({}, e, { t: +t.toFixed(3) }); delete o.word; delete o.at; delete o.u; delete o.after; return o;
    });
    for (const p of out.props || []) { if (p.fromWord) { const w = wordAt(k, p.fromWord); p.from = w ? w.t0 : out.t0; delete p.fromWord; } }
    if (out.counter) { const c = out.counter; if (c.word) { const w = wordAt(k, c.word); c.t0 = w ? w.t0 : out.t0; delete c.word; } }
  });
  // scenes: a shot with "same": true is a new camera on the previous shot's world (its events join that world)
  const SHOT_KEYS = new Set(["t0", "t1", "cam", "counter", "beat", "same", "hold", "gap", "thumbCam"]);
  const scenes = [];
  F.shots = F.shots.map((s, k) => {
    const shot = { t0: s.t0, t1: s.t1, cam: s.cam || {}, counter: s.counter || null, beat: s.beat };
    if (k > 0 && (P.shots[k].same)) { const sc = scenes[scenes.length - 1]; sc.ev.push(...(s.ev || [])); sc.t1 = s.t1; for (const a of s.actors || []) if (!sc.actors.find((x) => x.id === a.id)) sc.actors.push(a); for (const p of s.props || []) if (!sc.props.find((x) => x.id === p.id)) sc.props.push(p); }
    else { const sc = {}; for (const [key, v] of Object.entries(s)) if (!SHOT_KEYS.has(key)) sc[key] = v; sc.t0 = s.t0; sc.t1 = s.t1; sc.ev = s.ev || []; sc.actors = s.actors || []; sc.props = s.props || []; scenes.push(sc); }
    shot.scene = scenes.length - 1; return shot;
  });
  F.scenes = scenes;
  // captions: 3-5 words a card, broken at sentence ends and commas, each word on its spoken word
  const cards = []; let cur = [];
  const push = () => { if (cur.length) { cards.push(cur); cur = []; } };
  words.forEach((w, i) => {
    cur.push(w);
    const n = cur.length, next = words[i + 1], longGap = next && next.t0 - w.t1 > 0.45, newShot = next && next.shot !== w.shot && F.scenes[F.shots[next.shot].scene].place !== F.scenes[F.shots[w.shot].scene].place;
    if (w.end || longGap || newShot || n >= 5 || (n >= 3 && w.comma) || (n >= 4 && next && next.comma === false && i + 2 < words.length && words[i + 2].end)) push();
  });
  push();
  // a lone last word joins the card before it
  for (let i = cards.length - 1; i > 0; i--) if (cards[i].length === 1 && cards[i - 1].length < 5 && !cards[i - 1][cards[i - 1].length - 1].end) { cards[i - 1].push(...cards[i]); cards.splice(i, 1); }
  F.cards = cards.map((c, i) => {
    const t0 = c[0].t0 - 0.05, nx = cards[i + 1], last = c[c.length - 1];
    const t1 = nx ? Math.min(nx[0].t0 - 0.05, last.t1 + 0.9) : Math.min(dur, last.t1 + 1.2);
    return { t0: +t0.toFixed(3), t1: +t1.toFixed(3), words: c.map((w) => ({ w: w.w, t0: w.t0, t1: w.t1 })) };   // on screen: no harakat, no punctuation
  });
  return { F, S, words, first };
}
function beatsOf(F) {
  const out = []; let last = null;
  F.shots.forEach((s, k) => { if (s.beat && s.beat !== last) { out.push({ name: s.beat, t: s.t0, shot: k }); last = s.beat; } });
  return out;
}
// YouTube chapters: the shots' `chapter` names (a viewer's words), else the beats; the first starts at 0:00, one under
// 10 s joins its neighbour (YouTube drops them all for one short chapter), and fewer than three are not written
function chaptersOf(F) {
  const named = (P.shots || []).some((s) => s.chapter), ch = [];
  F.shots.forEach((s, k) => { const n = named ? (P.shots[k] || {}).chapter : s.beat; if (n && (!ch.length || ch[ch.length - 1].name !== n)) ch.push({ name: n, t: s.t0 }); });
  if (!ch.length) return [];
  ch[0].t = 0;
  const len = (i) => (i + 1 < ch.length ? ch[i + 1].t : F.dur) - ch[i].t;
  for (let i = ch.findIndex((_, j) => len(j) < 10); i >= 0 && ch.length > 1; i = ch.findIndex((_, j) => len(j) < 10)) {
    if (i === 0) { const keep = len(0) >= len(1) ? ch[0].name : ch[1].name; ch.splice(1, 1); ch[0].name = keep; }
    else ch.splice(i, 1);
  }
  return ch.length >= 3 ? ch : [];
}

// ---------- the page project ----------
function project(dir, F, size) {
  fs.mkdirSync(path.join(dir, "assets", "kit"), { recursive: true }); fs.mkdirSync(path.join(dir, "assets", "fonts"), { recursive: true });
  for (const f of fs.readdirSync(path.join(SKILL, "kit"))) if (f.endsWith(".js")) fs.copyFileSync(path.join(SKILL, "kit", f), path.join(dir, "assets", "kit", f));
  for (const f of ["BalooBhaijaan2.ttf", "Kufam.ttf", "Lalezar-Regular.ttf"]) fs.copyFileSync(path.join(SKILL, "fonts", f), path.join(dir, "assets", "fonts", f));
  const [W, H] = size || [1920, 1080]; F.W = W; F.H = H;
  fs.writeFileSync(path.join(dir, "assets", "film-data.js"), "window.FILM = " + JSON.stringify(F) + ";\n");
  const dur = F.board ? F.board.length / (F.fps || 30) : F.dur;
  fs.writeFileSync(path.join(dir, "index.html"), fs.readFileSync(path.join(SKILL, "kit", "index.html"), "utf8").replace(/__W__/g, String(W)).replace(/__H__/g, String(H)).replace("__DURATION__", dur.toFixed(3)));
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "khaam-whatif-film", private: true, type: "module" }));
  fs.writeFileSync(path.join(dir, "hyperframes.json"), JSON.stringify({ entry: "index.html" }));
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ id: "khaam-whatif-film", name: "khaam-whatif-film" }));
}
// HyperFrames 0.8.225 sometimes captures a page a few pixels low: a strip of the page's sentinel colour (#ff00fe) on top.
function topBand(file, times, W, H) {
  let k = 99;
  for (const t of times) {
    const g = spawnSync("ffmpeg", ["-v", "error", "-ss", Number(t).toFixed(2), "-i", file, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 28 });
    const b = g.stdout; if (!b || b.length < W * H * 3) return 0;
    let n = 0;
    for (let y = 0; y < 40; y++) { let mag = 0; for (let x = 0; x < W; x += 4) { const o = (y * W + x) * 3; if (b[o] > 200 && b[o + 1] < 60 && b[o + 2] > 200) mag++; } if (mag > W / 4 * 0.9) n = y + 1; else break; }
    k = Math.min(k, n);
  }
  return k === 99 ? 0 : k;
}
const unband = (k, W, H) => (k > 0 ? `crop=${W}:${H - k}:0:${k},scale=${W}:${H}:flags=lanczos,setsar=1` : "null");
function render(dir, out, workers, sec) {
  const t = Date.now();
  rmrf(path.join(dir, out));
  // one worker by default: it streams the frames into the encoder (almost no disk) and was as fast as two on the test
  // PC; two workers (--workers 2) keep every frame on disk, about 35 MB a second of film
  let n = +(workers || opt("workers", "1"));
  // the render's temporary files stay in the film's own work folder (and go with it), never in the shared temp
  const tmp = path.join(work, "tmp"); fs.mkdirSync(tmp, { recursive: true });
  const go = (w, soft) => { const r = run("npx", ["--yes", HF, "render", "--workers", String(w), "--output", out], { cwd: dir, shell: win, soft, env: { TMP: tmp, TEMP: tmp, TMPDIR: tmp } }); rmrf(tmp); fs.mkdirSync(tmp, { recursive: true }); return r; };
  if (sec) {
    let free = null; try { const s = fs.statfsSync(work); free = s.bavail * s.bsize / 1e9; } catch {}
    const two = (35 * sec + 1000) / 1000, one = (1.5 * sec + 600) / 1000;   // the film, its sound and the checks, with room to spare
    if (free != null && n > 1 && free < two) { say({ ok: true, warn: `only ${free.toFixed(1)} GB free (two workers need about ${two.toFixed(1)} GB): rendering with one worker` }); n = 1; }
    if (free != null && free < one) die(`disk_full: only ${free.toFixed(1)} GB free on the disk, the film needs about ${one.toFixed(1)} GB: free some space and build again`);
  }
  const r = go(n, n > 1);
  // two workers that fail (short of disk space, a worker lost) render again with one, which never fills the disk
  if (r.status !== 0) { say({ ok: true, warn: "two workers failed: rendering again with one worker" }); rmrf(path.join(dir, out)); go(1, false); }
  if (!fs.existsSync(path.join(dir, out))) die("render made no file");
  return (Date.now() - t) / 1000;
}
// stills: a short film whose frame n shows board entry n, then each frame saved as a PNG
function stillsOf(F, entries, size, outDir, names) {
  const G = JSON.parse(JSON.stringify(F)); G.board = entries;
  const dir = path.join(work, "stills-" + Date.now()); project(dir, G, size);
  const sec = render(dir, "stills.mp4", 1);
  fs.mkdirSync(outDir, { recursive: true });
  const [W, H] = size; const k = topBand(path.join(dir, "stills.mp4"), [0], W, H);
  // lossless frames: decode each frame index exactly
  const files = [];
  entries.forEach((e, i) => {
    const f = path.join(outDir, (names && names[i] ? names[i] : `still-${String(i + 1).padStart(2, "0")}`) + ".png");
    run("ffmpeg", ["-v", "error", "-y", "-i", "stills.mp4", "-vf", `select=eq(n\\,${i}),${unband(k, W, H)}`, "-vsync", "0", "-frames:v", "1", f], { cwd: dir });
    files.push(f);
  });
  rmrf(dir);
  return { files, seconds: sec };
}

// ---------- sound: effects made here, the music muffled in each freeze ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function biquad(x, type, f0, q) {
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const f = typeof f0 === "function" ? f0(i / SR) : f0, w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, al = Math.sin(w) / (2 * q), cw = Math.cos(w);
    let b0, b1, b2; if (type === "lp") { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2; } else if (type === "hp") { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2; } else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al, a1 = -2 * cw, a2 = 1 - al, v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
function sfx(type, seed = 1) {
  const R = rng(seed), N = (s) => Math.round(s * SR), out = (len) => new Float32Array(N(len));
  if (type === "clap") {                                   // two palms: a bright crack and a short room
    const y = out(0.5); const n = Float32Array.from({ length: y.length }, () => R() * 2 - 1);
    const b = biquad(n, "bp", 1400, 0.9), h = biquad(n, "hp", 2500, 0.7);
    for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = (b[i] * 1.6 + h[i] * 0.6) * (Math.exp(-t / 0.012) + 0.18 * Math.exp(-t / 0.09)) * Math.min(1, t / 0.0006); }
    return y;
  }
  if (type === "thud") {                                   // a heavy melon on the ground
    const y = out(0.4); const n = biquad(Float32Array.from({ length: y.length }, () => R() * 2 - 1), "lp", 420, 0.8);
    for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = (Math.sin(2 * Math.PI * (88 - 30 * t) * t) * 0.9 + n[i] * 1.4) * Math.exp(-t / 0.07) * Math.min(1, t / 0.002); }
    return y;
  }
  if (type === "step") { const y = out(0.18); const n = biquad(Float32Array.from({ length: y.length }, () => R() * 2 - 1), "bp", 700, 1.2); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = (n[i] * 1.2 + Math.sin(2 * Math.PI * 110 * t) * 0.4) * Math.exp(-t / 0.035) * Math.min(1, t / 0.002); } return y; }
  if (type === "ring") { const y = out(1.2); for (let i = 0; i < y.length; i++) { const t = i / SR, g = (Math.floor(t * 18) % 2) ? 1 : 0.5; y[i] = (Math.sin(2 * Math.PI * 2350 * t) + 0.6 * Math.sin(2 * Math.PI * 3100 * t)) * g * 0.22 * Math.min(1, t / 0.01) * Math.min(1, (1.2 - t) / 0.1); } return y; }
  if (type === "door") { const y = out(0.5); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = Math.sin(2 * Math.PI * (62 - 20 * t) * t) * Math.exp(-t / 0.09) * 0.9; } return y; }
  if (type === "fall") { const y = out(0.5); const n = biquad(Float32Array.from({ length: y.length }, () => R() * 2 - 1), "lp", 900, 0.7); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = (n[i] * 1.6 + Math.sin(2 * Math.PI * 70 * t) * 0.6) * Math.exp(-t / 0.1) * Math.min(1, t / 0.003); } return y; }
  if (type === "pop") { const y = out(0.12); for (let i = 0; i < y.length; i++) { const t = i / SR, f = 700 + 900 * Math.min(1, t / 0.05); y[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.035) * 0.6; } return y; }
  if (type === "splash") { const y = out(0.35); const n = biquad(Float32Array.from({ length: y.length }, () => R() * 2 - 1), "hp", 3000, 0.7); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = n[i] * Math.exp(-t / 0.05) * 0.8 * Math.min(1, t / 0.002); } return y; }
  if (type === "pour") { const y = out(2.0); const n = biquad(Float32Array.from({ length: y.length }, () => R() * 2 - 1), "bp", (t) => 900 + 500 * Math.min(1, t / 2), 2.5); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] = n[i] * 0.5 * Math.min(1, t / 0.25) * Math.min(1, (2 - t) / 0.3); } return y; }
  return out(0.01);
}
// rain: smooth filtered noise (no ticks under the words), its level follows the world's speed in each rainy shot
function rainBed(F, clockAt) {
  const n = Math.ceil(F.dur * SR), R = rng(99), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = R() * 2 - 1;
  const y = biquad(biquad(x, "lp", 4000, 0.6), "hp", 380, 0.6), g = new Float32Array(n);   // soft: a gentle hiss, no sharp top
  for (const s of F.scenes) { const d = s.rain === true ? 1 : +s.rain || 0; if (!d) continue; const a = Math.round(s.t0 * SR), b = Math.min(n, Math.round(s.t1 * SR)); for (let i = a; i < b; i += 64) { const t = i / SR, k = Math.pow(clockAt(s, t), 1.5) * (0.55 + 0.45 * d); for (let j = i; j < Math.min(b, i + 64); j++) g[j] = k; } }
  // smooth the gain (40 ms), so a cut between two rainy shots never clicks
  const out = new Float32Array(n); let s = 0; const a = 1 - Math.exp(-1 / (0.04 * SR)); for (let i = 0; i < n; i++) { s += (g[i] - s) * a; out[i] = y[i] * s * 0.5; }
  return out;
}
// the light bed made here when there is no music file (the fallback): soft plucks over a slow chord
function bed(dur) {
  const y = new Float32Array(Math.ceil(dur * SR)), beat = 60 / 92, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], pat = [0, 2, 1, 2, 0, 1, 2, 1];
  for (let b = 0; b * beat * 0.5 < dur; b++) {
    const t0 = b * beat * 0.5, ch = prog[Math.floor(b / 8) % 4], f = hz(ch[pat[b % 8]] + 12), s0 = Math.round(t0 * SR);
    for (let i = 0; i < SR * 0.5 && s0 + i < y.length; i++) { const t = i / SR; y[s0 + i] += (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t)) * Math.exp(-t / 0.22) * Math.min(1, t / 0.02) * 0.14; }
    if (b % 8 === 0) { const fr = hz(ch[0] - 12), len = 8 * beat * 0.5; for (let i = 0; i < len * SR && s0 + i < y.length; i++) { const t = i / SR; y[s0 + i] += Math.sin(2 * Math.PI * fr * t) * Math.min(1, t / 0.4) * Math.min(1, (len - t) / 0.3) * 0.1; } }
  }
  return y;
}
function writeWav(file, x) {
  const b = Buffer.alloc(44 + x.length * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, b);
}
function loudness(file) { const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { soft: true }); const s = r.stderr || ""; const I = s.match(/I:\s+(-?[\d.]+) LUFS/g); const P2 = s.match(/Peak:\s+(-?[\d.]+) dBFS/g); return { I: I ? parseFloat(I[I.length - 1].split(/\s+/)[1]) : null, peak: P2 ? parseFloat(P2[P2.length - 1].split(/\s+/)[1]) : null }; }

// a copy of the page's world clock (film.js clockOf), so the sound follows the same freezes
function clocks(F) {
  for (const s of F.scenes) {
    const keys = [[s.t0, s.frozen ? 0 : 1]]; let rate = s.frozen ? 0 : 1, still = !!s.frozen;
    for (const e of (s.ev || []).slice().sort((a, b) => a.t - b.t)) {
      let to = null, d = 0;
      if (e.do === "freeze" || (e.do === "clap" && e.toggle !== false && !still)) { to = 0; d = 0.35; still = true; }
      else if (e.do === "release" || (e.do === "clap" && e.toggle !== false && still)) { to = 1; d = 0.3; still = false; }
      else if (e.do === "slowmo") { to = e.rate == null ? 0.15 : e.rate; d = 0.4; } else if (e.do === "normal") { to = 1; d = 0.4; }
      if (to == null) continue; keys.push([e.t, rate], [e.t + d, to]); rate = to;
    }
    keys.push([s.t1 + 5, rate]); keys.sort((a, b) => a[0] - b[0]); s._keys = keys;
  }
  return (s, t) => { const k = s._keys; if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (t - k[i - 1][0]) / Math.max(1e-6, k[i][0] - k[i - 1][0]); return k[k.length - 1][1]; };
}
function shotAtT(F, t) { for (let i = 0; i < F.scenes.length; i++) if (t < F.scenes[i].t1 || i === F.scenes.length - 1) return F.scenes[i]; }
// melon impacts from a quick copy of the page's physics are not needed here: the plan names its thuds (sfx events)
// the film's own physics, run here (the kit's files in a sandbox, no page): where each dropped thing lands
function landingsOf(F) {
  try {
    const ctx = { console, Math, JSON }; ctx.window = ctx; vm.createContext(ctx);
    for (const f of ["core.js", "people.js", "places.js", "props.js", "film.js"]) vm.runInContext(fs.readFileSync(path.join(SKILL, "kit", f), "utf8"), ctx, { filename: f });
    return ctx.Film.landings(JSON.parse(JSON.stringify(F)));
  } catch (e) { say({ ok: true, warn: "no landing sounds this time: " + e.message }); return []; }
}
function soundEvents(F, clockAt, lands = []) {
  const ev = [], add = (t, type, g = 1, hit = false, why = "") => { if (t >= 0 && t < F.dur) ev.push({ t: +t.toFixed(3), type, g, hit, why }); };
  // a thing that falls and lands makes a thud (lighter for a phone, a card or a glass), unless the plan already has one there
  const own = F.scenes.flatMap((s) => (s.ev || []).filter((e) => e.do === "sfx" && /thud|fall/.test(e.type)).map((e) => e.t));
  for (const l of lands) if (!own.some((t) => Math.abs(t - l.t) < 0.3)) add(l.t, "thud", +(Math.min(0.9, Math.max(0.35, l.v / 1600)) * (/phone|card|glass/.test(l.kind || "") ? 0.6 : 1)).toFixed(2), false, "lands");
  for (const s of F.scenes) for (const e of s.ev || []) {
    if (e.do === "clap" && e.sound !== false) add(e.t, "clap", e.soft ? 0.25 : 1, true, "clap");
    if (e.do === "tap") add(e.t, "splash", e.soft ? 0.15 : 0.5, true, "tap");
    if (e.do === "ring") add(e.t, "ring", 0.5, false, "ring");
    if (e.do === "steps") { const n = e.n || 3, per = e.every || 0.42; for (let i = 0; i < n; i++) add(e.t + i * per, "step", 0.7, false, "steps"); }
    if (e.do === "sfx") add(e.t, e.type, e.g || 1, !!e.hit, "sfx");
    if (e.do === "pour" && e.sound !== false) add(e.t + 0.25, "pour", 0.35, false, "pour");
    if (e.do === "topple" && e.sound !== false) for (const k of e.thuds || [0.45, 0.62, 0.8, 0.95, 1.1]) add(e.t + k, "thud", 0.9, false, "melons");
  }
  return ev.sort((a, b) => a.t - b.t);
}
// keep every effect's start out of the words: a hit stays (it lands about 70 ms before its word); anything else that
// would start inside a word moves to the nearest pause within 0.35 s, or is left out (and said in the report)
const LOW = new Set(["thud", "door", "fall", "pour"]);
function schedule(ev, runs) {
  const inRun = (t) => runs.find(([a, b]) => t > a - 0.02 && t < b + 0.01);
  const kept = [], moved = [], dropped = [];
  for (const e of ev) {
    const r = inRun(e.t);
    if (!r || e.hit) { kept.push(e); continue; }
    const before = r[0] - 0.03, after = r[1] + 0.02, cand = [before, after].filter((x) => Math.abs(x - e.t) <= 0.35 && !inRun(x)).sort((p, q) => Math.abs(p - e.t) - Math.abs(q - e.t));
    // a low thump (a melon, a door, a fall) or a pour that fades in can stay on its picture inside a word: it has almost
    // nothing in 1-5 kHz, where the words are heard, and no sharp start
    if (cand.length) { moved.push({ ...e, from: e.t, t: +cand[0].toFixed(3) }); kept.push({ ...e, t: +cand[0].toFixed(3) }); } else if (LOW.has(e.type)) kept.push({ ...e, low: true, g: +(e.g * 0.5).toFixed(3) }); else dropped.push(e);
  }
  return { kept: kept.sort((a, b) => a.t - b.t), moved, dropped };
}

// ---------- board, thumbnail, stills ----------
function shotTime(F, spec) {
  if (typeof spec === "number") return spec;
  const k = spec.shot != null ? spec.shot : 0, s = F.shots[Math.min(F.shots.length - 1, k)];
  return s.t0 + (s.t1 - s.t0) * (spec.u != null ? spec.u : 0.5) + (spec.after || 0);
}
function makeBoard() {
  const { F } = buildFilm(estimateWords, planGaps()), beats = beatsOf(F);
  const picks = P.board && P.board.length ? P.board.map((b) => (typeof b === "number" ? { shot: b } : b)) : (beats.length ? beats.map((b) => ({ shot: b.shot, label: b.name })) : F.shots.map((s, k) => ({ shot: k })));
  const castRow = [{ id: "hero", label: (P.heroName || "أنت"), pose: "idle", expr: "calm" }, ...Object.entries(P.cast || {}).slice(0, 5).map(([id, c]) => ({ id, label: c.name || ({ man: "رجل", thobe: "رجل", elder: "شايب", abaya: "امرأة", woman: "امرأة", kid: "ولد", girl: "بنت" }[c.kind] || ""), pose: "idle", expr: "calm" }))];
  const places = []; const seen = new Set(); F.shots.forEach((s, k) => { const sc = F.scenes[s.scene], key = sc.place + "|" + (sc.time || "day") + "|" + (sc.rain ? 1 : 0); if (!seen.has(key) && places.length < 5) { seen.add(key); places.push(k); } });
  const entries = [{ lineup: castRow, title: "الشخصيات", zoom: castRow.length > 4 ? 0.9 : 1 }];
  for (const k of places) entries.push({ t: F.shots[k].t0 + 0.05, empty: true, label: placeName(F.scenes[F.shots[k].scene]) });
  picks.slice(0, 12).forEach((p, i) => entries.push({ t: shotTime(F, { shot: p.shot, u: p.u != null ? p.u : 0.55 }), label: DIG(i + 1) + "  " + (p.label || (F.shots[p.shot].beat || "")), captions: false }));
  const { files, seconds } = stillsOf(F, entries, [1280, 720], path.join(work, "board"), null);
  const cols = 3, rows = Math.ceil(files.length / cols), sheet = path.join(path.dirname(planFile), "لوحة القصة.jpg");
  const inputs = files.flatMap((f) => ["-i", f]), lay = files.map((_, i) => `${(i % cols) * 640 + 14 * (i % cols + 1)}_${Math.floor(i / cols) * 360 + 14 * (Math.floor(i / cols) + 1)}`).join("|");
  const fc = files.map((_, i) => `[${i}]scale=640:360[s${i}]`).join(";") + ";" + files.map((_, i) => `[s${i}]`).join("") + `xstack=inputs=${files.length}:layout=${lay}:fill=0x2a1d17[o]`;
  run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", fc, "-map", "[o]", "-q:v", "3", sheet]);
  say({ ok: true, step: "board", stills: files.length, beats: picks.length, sheet: path.relative(proj, sheet), seconds: Math.round(seconds) });
}
function placeName(s) { const n = { street: "الشارع", livingroom: "الصالة", bedroom: "غرفة النوم", kitchen: "المطبخ", bathroom: "الحمام", school: "المدرسة", stairs: "الدرج", souq: "السوق", shop: "البقالة", mall: "المول", rooftop: "السطح", park: "الحديقة", desert: "البر" }[s.place] || s.place; const t = { night: "بالليل", sunset: "المغرب", dawn: "الفجر" }[s.time] || ""; return (n + (t ? " " + t : "") + (s.rain ? " مطر" : "")).trim(); }
function thumbEntry(F, th) { return { t: shotTime(F, th), cam: th.cam, words: th.words || [], side: th.side || "right", yellow: th.yellow, size: th.size, y: th.y, captions: false, counter: false }; }
function makeThumb(F, outFile) {
  const th = P.thumb || { shot: 0, u: 0.5, words: [strip(title).split(" ").slice(-2).join(" ")] };
  const { files } = stillsOf(F, [thumbEntry(F, th)], [2560, 1440], path.join(work, "thumb"), ["thumb-2560"]);
  run("ffmpeg", ["-v", "error", "-y", "-i", files[0], "-vf", "scale=1280:720:flags=lanczos", "-q:v", "2", outFile]);
  return files[0];
}

// ---------- the voice: words, gaps for the picture ----------
function voiceTimes() {
  const own = path.join(proj, "صوت", safe(title), "words.json");
  const wf = opt("words") ? path.resolve(opt("words")) : own;
  if (!fs.existsSync(wf)) return null;
  const W = JSON.parse(fs.readFileSync(wf, "utf8")), V = W.words.map((w) => ({ ...w, n: norm(w.w) })).filter((w) => w.n);
  const audio = opt("audio") ? path.resolve(opt("audio")) : path.join(path.dirname(wf), W.source || "narration.mp3");
  return { V, audio };
}
function voiceTrack(V, audio, S, first) {
  // the voice as PCM, its envelope, the words snapped onto it, then the plan's gaps inserted in the pauses
  let x = pcmOf(audio); const env = envelope(x); let runs = runsOf(env);
  let T = timeWords(S, V).map((o) => ({ ...o })); snapWords(T, runs);
  // the voice's own peaks tamed first: a narration's plosives and laughs can peak 20 dB over its loudness, and -14 LUFS
  // with the true peak under -1 dBTP leaves room for about 13; a fast limiter on the voice alone takes them down to that,
  // so the final limiter barely works and the words are never squashed
  fs.mkdirSync(work, { recursive: true }); writeWav(path.join(work, "voice-raw.wav"), x);
  const L0 = loudness(path.join(work, "voice-raw.wav")).I, ceil = L0 == null ? 1 : Math.min(1, Math.max(0.0625, Math.pow(10, (L0 + 11.5) / 20)));
  run("ffmpeg", ["-v", "error", "-y", "-i", "voice-raw.wav", "-af", `alimiter=limit=${ceil.toFixed(4)}:attack=2:release=50:level=0`, "-ar", String(SR), "voice-comp.wav"]);
  x = pcmOf(path.join(work, "voice-comp.wav"));
  // the ear of the in-word check: 100 Hz-8 kHz, over -50 dBFS at the level the mix will give the voice (about -14 LUFS),
  // so breaths and word tails count as speech; 2 dB more careful than the check itself
  const Lraw = loudness(path.join(work, "voice-comp.wav")).I, lift = Lraw == null ? 0 : -14 - Lraw;
  // (a dip shorter than 80 ms, like the closure before a «ط» or a «ت», is inside its word, not a pause)
  const benv = envelope(biquad(biquad(x, "hp", 100, 0.707), "lp", 8000, 0.707)); let sruns = runsOf(benv, -52 - lift, 0.08);
  // the body of the speech (within about 20 dB of a word's peak, the way the in-word check hears a word): where a word ends
  let lruns = runsOf(benv, -40 - lift, 0.08);
  const gaps = {}, inserts = [];
  // a clap or a tap lands about 70 ms before its word: it needs a breath of silence there, or its start falls inside
  // the word before. Where the narrator ran the two words together, a short pause goes in at the quietest point.
  const wordIdx = (k, spec) => { let [w, nth] = String(spec).split("#"); nth = +(nth || 1); const n = norm(w); let c = 0; for (let i = first[k]; i < S.length && S[i].shot === k; i++) if (S[i].n === n || S[i].n.startsWith(n) || n.startsWith(S[i].n) && S[i].n.length > 2) { c++; if (c === nth) return i; } return null; };
  const breathed = new Set();
  // a thing that falls, flies or rings at the end of a sentence, right before the clap that freezes it, needs time to be
  // seen: without it the world stops before the phone has left the hand. The voice waits there until the action has
  // played about 0.6 s when the clap lands (a sentence end is a natural place for that pause).
  const ACT = new Set(["drop", "throw", "letgo", "topple", "ring", "shake", "spill", "pour"]);
  (P.shots || []).forEach((sh, k) => {
    for (const c of sh.ev || []) {
      if (c.do !== "clap" || c.sound === false || !c.word || c.end || Math.abs(c.after || 0) > 0.15) continue;
      const ic = wordIdx(k, c.word); if (ic == null || ic === 0 || breathed.has(ic) || !T[ic] || !T[ic - 1]) continue;
      // the action: an event at the end of the word just before the clap, in this shot or (same world) the shot before
      const pool = [...(sh.ev || []).map((e) => [e, k]), ...(sh.same && k > 0 ? (P.shots[k - 1].ev || []).map((e) => [e, k - 1]) : [])];
      const act = pool.find(([e, kk]) => ACT.has(e.do) && e.word && e.end && wordIdx(kk, e.word) === ic - 1);
      if (!act) continue;
      const w = T[ic], r = sruns.filter(([a]) => a >= w.t0 - 0.2 && a <= w.t0 + 0.15).sort((p, q) => Math.abs(p[0] - w.t0) - Math.abs(q[0] - w.t0))[0];
      if (!r) continue;
      const sEnd = Math.max(T[ic - 1].t0 + 0.05, ...sruns.filter(([, b]) => b <= r[0]).map(([, b]) => b));
      const tE = sEnd + (act[0].after || 0), need = 0.6 - (r[0] - 0.07 - tE);
      // the word before ends where its speech ends (an aligner can stretch it into the next word)
      if (T[ic - 1].t1 > sEnd) T[ic - 1].t1 = +sEnd.toFixed(4);
      if (need < 0.03) continue;
      const at = r[0] - sEnd > 0.04 ? (sEnd + r[0]) / 2 : sEnd + 0.01;
      inserts.push([+at.toFixed(4), +need.toFixed(3)]); breathed.add(ic);
      if (w.t0 < at) w.t0 = +(at + 0.001).toFixed(4); if (w.t1 <= w.t0) w.t1 = +(w.t0 + 0.12).toFixed(4);
    }
  });
  (P.shots || []).forEach((sh, k) => {
    for (const e of sh.ev || []) {
      if (!((e.do === "clap" && e.sound !== false) || e.do === "tap") || !e.word || e.end || Math.abs(e.after || 0) > 0.15) continue;
      const i = wordIdx(k, e.word); if (i == null || i === 0 || breathed.has(i) || !T[i] || !T[i - 1]) continue;
      if (i === first[k] && (sh.gap || (P.shots[k - 1] || {}).hold)) continue;   // a gap or a hold is already there
      breathed.add(i);
      const w = T[i], hop = benv.hop;
      // the word's real onset: a speech run starting near its aligned start (an aligner can be 0.15 s early or late),
      // and the silence before it
      const r = sruns.filter(([a]) => a >= w.t0 - 0.2 && a <= w.t0 + 0.15).sort((p, q) => Math.abs(p[0] - w.t0) - Math.abs(q[0] - w.t0))[0];
      const prevEnd = r ? Math.max(0, ...sruns.filter(([, b]) => b <= r[0]).map(([, b]) => b)) : null;
      const room = r ? r[0] - prevEnd : 0;
      if (room >= 0.13) continue;
      let at;
      if (r && room > 0) at = (prevEnd + r[0]) / 2;
      else { let best = Infinity; for (let s = Math.max(T[i - 1].t0 + 0.05, w.t0 - 0.2); s <= w.t0 + 0.15; s += hop) { const v = benv.e[Math.round(s / hop)] ?? 0; if (v < best) { best = v; at = s; } } if (at == null) at = w.t0 - 0.02; }
      inserts.push([+at.toFixed(4), +(0.17 - Math.max(0, room)).toFixed(3)]);
      // the pause sits between the two words, whatever the aligner said: the hit's word starts after it
      if (w.t0 < at) w.t0 = +(at + 0.001).toFixed(4); if (w.t1 <= w.t0) w.t1 = +(w.t0 + 0.12).toFixed(4); if (T[i - 1].t1 > at) T[i - 1].t1 = +at.toFixed(4);
    }
  });
  (P.shots || []).forEach((sh, k) => {
    // gap: silence before this shot's first word, played by this shot; hold: silence after its last word, played by it
    const i = first[k];
    if (sh.gap && k > 0 && i != null && T[i] && T[i - 1]) { inserts.push([(T[i - 1].t1 + T[i].t0) / 2, sh.gap]); gaps[k] = sh.gap; }
    const j = first[k + 1];
    if (sh.hold && j != null && T[j] && T[j - 1]) inserts.push([(T[j - 1].t1 + T[j].t0) / 2, sh.hold]);
    if (sh.hold && j == null) inserts.push([T[T.length - 1].t1 + 0.05, sh.hold]);
  });
  if (P.lead) inserts.push([0, P.lead]);
  inserts.sort((a, b) => a[0] - b[0]);
  if (inserts.length) {
    const parts = []; let last = 0;
    // 4 ms fades on both sides of each pause, so a pause cut between two joined words never clicks
    const F4 = Math.round(0.004 * SR);
    for (const [at, g] of inserts) { const s = Math.round(at * SR), seg = Float32Array.from(x.subarray(Math.round(last * SR), s)); for (let i = 0; i < Math.min(F4, seg.length); i++) seg[seg.length - 1 - i] *= i / F4; parts.push(seg, new Float32Array(Math.round(g * SR))); last = at; }
    parts.push(x.subarray(Math.round(last * SR))); const n = parts.reduce((s, p) => s + p.length, 0), y = new Float32Array(n); let o = 0;
    parts.forEach((p, k) => { y.set(p, o); if (k > 0 && k % 2 === 0) for (let i = 0; i < Math.min(F4, p.length); i++) y[o + i] *= i / F4; o += p.length; }); x = y;
    const shift = (t) => { let s = 0; for (const [at, g] of inserts) if (t >= at) s += g; return t + s; };
    T = T.map((o) => ({ ...o, t0: shift(o.t0), t1: shift(o.t1) })); runs = runs.map(([a, b]) => [shift(a), shift(b)]);
    sruns = sruns.map(([a, b]) => [shift(a), shift(b)]);
    // a run cut by a pause becomes two runs
    const split = (rs) => rs.flatMap(([a, b]) => { const cut = inserts.map(([at, g]) => [shift(at) - g, shift(at)]).filter(([p, q]) => p > a && q < b); if (!cut.length) return [[a, b]]; const out = []; let s0 = a; for (const [p, q] of cut) { out.push([s0, p]); s0 = q; } out.push([s0, b]); return out; });
    sruns = split(sruns); lruns = split(lruns.map(([a, b]) => [shift(a), shift(b)]));
  }
  // a hit's word starts where its speech really starts (after a pause that went in, the run's start is the word's)
  for (const i of breathed) { const w = T[i]; let best = null; for (const [a] of sruns) { const d = a - w.t0; if (Math.abs(d) < 0.16 && (best == null || Math.abs(d) < Math.abs(best))) best = d; } if (best != null && w.t0 + best < w.t1 - 0.05) { w.t0 = +(w.t0 + best).toFixed(3); } }
  // a word never runs into the next one (an event "at the end of" a word happens before the next word starts)
  for (let i = 0; i + 1 < T.length; i++) if (T[i].t1 > T[i + 1].t0 - 0.01) T[i].t1 = +Math.max(T[i].t0 + 0.05, T[i + 1].t0 - 0.01).toFixed(3);
  // and it ends where its speech ends: an aligner stretches the last word of a sentence over the pause after it
  for (const w of T) { const rs = lruns.filter(([a, b]) => b > w.t0 && a < w.t1); if (!rs.length) continue; const end = Math.max(...rs.map(([, b]) => b)); if (end < w.t1 - 0.1) w.t1 = +Math.max(w.t0 + 0.1, end + 0.03).toFixed(3); }
  return { x, T, runs, sruns, gaps };
}

function makeFilm() {
  const T0 = Date.now();
  const vt = flag("no-voice") ? null : voiceTimes();
  if (!vt && !flag("no-voice")) die("no words yet: make the voice first (voice.mjs say, or listen.mjs for your own recording), or build with --no-voice for a silent test");
  let vx = null, runs = [], gaps = {};
  const { F, S, words } = buildFilm((S0) => {
    if (!vt) { gaps = planGaps(); return estimateWords(S0); }
    const firstIdx = []; let n = 0; (P.shots || []).forEach((sh, k) => { firstIdx[k] = n; n += toks(sh.say).length; });
    const r = voiceTrack(vt.V, vt.audio, S0, firstIdx); vx = r.x; runs = r.sruns; gaps = r.gaps; return r.T;
  }, null);
  // re-time the shots with the gaps (a gap before a shot belongs to it)
  if (Object.keys(gaps).length) {
    const again = buildFilm(() => words.map((w) => ({ t0: w.t0, t1: w.t1 })), gaps); Object.assign(F, again.F);
  }
  // a clap or a tap whose start would still fall inside speech moves to just before that speech (picture and sound
  // together, 0.35 s at most); one that cannot is played softly (a cue that must stay in a word: its attack well under it)
  // (an attack needs 20 ms clear of speech before it and 10 ms after: the check hears a 10 ms window)
  const nearRun = (t) => runs.find(([a, b]) => t > a - 0.02 && t < b + 0.01);
  for (const sc of F.scenes) for (const e of sc.ev || []) {
    if (!((e.do === "clap" && e.sound !== false) || e.do === "tap")) continue;
    if (!nearRun(e.t)) continue;
    // nearest clean moment: up to 0.35 s earlier, or up to 0.15 s later (where the aligner put the word a little early)
    let c = null; for (let d = 0.01; d <= 0.35 + 1e-9; d += 0.01) { if (!nearRun(e.t - d)) { c = e.t - d; break; } if (d <= 0.15 + 1e-9 && !nearRun(e.t + d)) { c = e.t + d; break; } }
    if (c != null) { e.movedFrom = e.t; e.t = +c.toFixed(3); } else e.soft = true;
  }
  const from = +opt("from", "0"), to = opt("to") ? +opt("to") : F.dur;
  fs.writeFileSync(path.join(work, "film.json"), JSON.stringify(F, null, 1));
  say({ ok: true, step: "timed", words: F.cards.reduce((s, c) => s + c.words.length, 0), shots: F.shots.length, cards: F.cards.length, seconds: F.dur });
  // the picture
  const G = JSON.parse(JSON.stringify(F)); if (from > 0 || to < F.dur) { G.board = []; for (let t = from; t < to - 1e-6; t += 1 / 30) G.board.push({ t: +t.toFixed(4), plain: true }); }
  // the same picture as the last build (a change only to the sound: the music, a level) is not rendered again
  const dir = path.join(work, "film");
  const key = createHash("sha1").update(JSON.stringify(G)).update(fs.readdirSync(path.join(SKILL, "kit")).sort().map((f) => fs.readFileSync(path.join(SKILL, "kit", f), "utf8")).join("\n")).digest("hex");
  let rsec = 0;
  if (fs.existsSync(path.join(dir, "video.mp4")) && fs.existsSync(path.join(dir, "render.key")) && fs.readFileSync(path.join(dir, "render.key"), "utf8") === key && !flag("render")) say({ ok: true, step: "picture unchanged, render skipped" });
  else { rmrf(dir); project(dir, G, [1920, 1080]); rsec = render(dir, "video.mp4", null, to - from); fs.writeFileSync(path.join(dir, "render.key"), key); }
  say({ ok: true, step: "rendered", seconds: Math.round(rsec), frames: Math.round((to - from) * 30) });
  // the sound: effects (out of the words), rain, music muffled in freezes, the voice
  const clockAt = clocks(F), len = Math.ceil(F.dur * SR);
  // a word counts as speech from its first to its last caption moment too (the in-word check reads the same timeline),
  // joined with the speech heard on the voice
  const spans = [...runs, ...F.cards.flatMap((c) => c.words).map((w) => [w.t0, w.t1])].sort((p, q) => p[0] - q[0]), merged = [];
  for (const [a, b] of spans) { const m = merged[merged.length - 1]; if (m && a <= m[1]) m[1] = Math.max(m[1], b); else merged.push([a, b]); }
  const sch = schedule(soundEvents(F, clockAt, landingsOf(F)), merged);
  // a sound of the world (a ring, a pour) stops with the world: it follows the clock and goes silent in a freeze
  const WORLD = new Set(["ring", "pour"]);
  const fx = new Float32Array(len); sch.kept.forEach((e, n) => { const x = sfx(e.type, 11 + n); const s0 = Math.round(e.t * SR); let k = 1;
    for (let i = 0; i < x.length && s0 + i < len; i++) { if (WORLD.has(e.type) && i % 64 === 0) { const tt = (s0 + i) / SR; k = Math.pow(clockAt(shotAtT(F, tt), tt), 1.5); } fx[s0 + i] += x[i] * e.g * k; } });
  const rb = rainBed(F, (s, t) => clockAt(s, t)); for (let i = 0; i < len; i++) fx[i] += rb[i] * (P.rainDb != null ? Math.pow(10, P.rainDb / 20) : 0.35);
  writeWav(path.join(work, "stem-fx.wav"), fx);
  const voice = new Float32Array(len); if (vx) voice.set(vx.subarray(0, Math.min(len, vx.length)));
  writeWav(path.join(work, "stem-voice.wav"), voice);
  // music: the user's file or ElevenLabs' track in صوت/<title>/موسيقى.mp3, or the bed made here; low-passed while frozen
  let music = null, musicFrom = "none";
  if (P.music !== false) {
    const mf = typeof P.music === "string" ? path.resolve(proj, P.music) : path.join(proj, "صوت", safe(title), "موسيقى.mp3");
    if (fs.existsSync(mf)) { music = pcmOf(mf); musicFrom = path.relative(proj, mf); } else { music = bed(F.dur + 1); musicFrom = "bed"; }
    const m = new Float32Array(len); m.set(music.subarray(0, Math.min(len, music.length)));
    const frozenAt = (t) => { const s = shotAtT(F, t); return 1 - clockAt(s, t); };
    const lp = biquad(m, "lp", (t) => 18000 * Math.pow(500 / 18000, Math.pow(frozenAt(t), 0.7)), 0.707);
    // fades in, and out at the film's end or at the track's own end if it is shorter (never a sudden stop)
    const mEnd = Math.min(F.dur, music.length / SR);
    for (let i = 0; i < len; i++) { const t = i / SR, f = Math.min(1, t / 1.2, (F.dur - t) / 1.8, (mEnd - t) / 1.8); lp[i] *= Math.max(0, f) * (1 - 0.25 * frozenAt(t)); }
    music = lp; writeWav(path.join(work, "stem-music.wav"), music);
  }
  // levels: the music about 15 dB under the voice, the effects under it too, then one gain and a limiter to -14 LUFS
  const Lv = vx ? loudness(path.join(work, "stem-voice.wav")).I : -20, Lm = music ? loudness(path.join(work, "stem-music.wav")).I : null;
  const musicDb = music && Lm != null ? (Lv - 15 + (P.musicDb || 0)) - Lm : 0, fxDb = P.fxDb != null ? P.fxDb : -6;
  const inputs = ["-i", "stem-voice.wav", "-i", "stem-fx.wav"].concat(music ? ["-i", "stem-music.wav"] : []);
  const graph = `[0]anull[v];[1]volume=${fxDb}dB[s]` + (music ? `;[2]volume=${musicDb.toFixed(2)}dB[m];[v][s][m]amix=inputs=3:normalize=0:duration=longest[o]` : `;[v][s]amix=inputs=2:normalize=0:duration=longest[o]`);
  run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", graph, "-map", "[o]", "-t", String(F.dur), "-ar", String(SR), "mix.wav"]);
  // resampled before the limiter (a resample after it brings the peaks back), up to 6 passes to land on -14 LUFS with
  // the true peak at -1 dBTP or under; a lower ceiling only if the peak still pokes over
  // (the limiter works four times oversampled, so the peaks between samples stay under the ceiling too)
  const L1 = loudness(path.join(work, "mix.wav")); let gain = -14 - (L1.I || -20), L2 = null;
  for (const lim of [0.84, 0.79, 0.74]) {
    for (let pass = 0; pass < 6; pass++) {
      run("ffmpeg", ["-v", "error", "-y", "-i", "mix.wav", "-af", `aresample=192000,volume=${gain.toFixed(2)}dB,alimiter=limit=${lim}:attack=4:release=60:level=0,aresample=48000`, "final.wav"]);
      L2 = loudness(path.join(work, "final.wav")); if (L2.I == null || Math.abs(L2.I + 14) <= 0.25) break; gain += -14 - L2.I;
    }
    if (L2.peak == null || L2.peak <= -1) break;
  }
  // stems at the final levels, for the in-word check
  run("ffmpeg", ["-v", "error", "-y", "-i", "stem-fx.wav", "-af", `volume=${(fxDb + gain).toFixed(2)}dB`, "stem-fx-mix.wav"]);
  run("ffmpeg", ["-v", "error", "-y", "-i", "stem-voice.wav", "-af", `volume=${gain.toFixed(2)}dB`, "stem-voice-mix.wav"]);
  // deliver
  const out = path.join(proj, "جاهز", safe(title)); fs.mkdirSync(path.join(out, "فحص"), { recursive: true });
  const partial = from > 0 || to < F.dur, mp4 = path.join(out, safe(title) + (partial ? ` (تجربة ${Math.round(from)}-${Math.round(to)})` : "") + ".mp4");
  const vk = topBand(path.join(dir, "video.mp4"), [Math.min(1, (to - from) * 0.2), (to - from) * 0.5, (to - from) * 0.8], 1920, 1080);
  const vcodec = vk > 0 ? ["-vf", unband(vk, 1920, 1080), "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-r", "30"] : ["-c:v", "copy"];
  const aIn = partial ? ["-ss", String(from), "-t", String(to - from), "-i", "final.wav"] : ["-i", "final.wav"];
  run("ffmpeg", ["-v", "error", "-y", "-i", path.join(dir, "video.mp4"), ...aIn, "-map", "0:v", "-map", "1:a", ...vcodec, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", mp4]);
  let thumb = null;
  if (!partial && !flag("no-thumb")) { const th = path.join(out, "صورة مصغرة.jpg"); makeThumb(F, th); thumb = path.relative(proj, th); }
  const chapters = chaptersOf(F), mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const question = P.question || "";
  fs.writeFileSync(path.join(out, "العنوان.txt"), title + "\n");
  fs.writeFileSync(path.join(out, "الوصف.txt"), [P.description || title, ...(chapters.length ? ["", "⏱️ الفصول:", ...chapters.map((b) => `${mmss(b.t)} ${b.name}`)] : []), "", question].join("\n").trim() + "\n");
  fs.writeFileSync(path.join(out, "سؤال التعليقات.txt"), question + "\n");
  // checks: a 1-fps sheet, blank frames, the frame's edges, loudness, effects against the words
  const n = Math.ceil(to - from), cols = 10, rows = Math.ceil(n / cols), sheet = path.join(out, "فحص", "ورقة كل ثانية.jpg");
  run("ffmpeg", ["-v", "error", "-y", "-i", mp4, "-vf", `fps=1,scale=320:180,tile=${cols}x${rows}:padding=6:margin=6:color=0x222222`, "-frames:v", "1", "-q:v", "3", sheet]);
  const bd = run("ffmpeg", ["-hide_banner", "-nostats", "-i", mp4, "-vf", "blackdetect=d=0.05:pix_th=0.06", "-an", "-f", "null", "-"], { soft: true });
  const blanks = ((bd.stderr || "").match(/black_start:[\d.]+/g) || []).length;
  const edges = edgeCheck(mp4, to - from);
  const pr = run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=width,height,r_frame_rate", "-of", "json", mp4]); const info = JSON.parse(pr.stdout);
  const v = info.streams.find((s) => s.width);
  const report = { title, seconds: +(+info.format.duration).toFixed(2), size: `${v.width}x${v.height}`, fps: v.r_frame_rate, blank_frames: blanks, edge_band: vk, bare_edges: edges, lufs: L2.I, peak_dbfs: L2.peak,
    words: words.length, shots: F.shots.length, cards: F.cards.length, music: musicFrom, effects: sch.kept.length, effects_moved: sch.moved.length, effects_left_out: sch.dropped.map((e) => `${e.type} ${e.t}`),
    effects_in_words: sch.kept.filter((e) => e.g >= 0.3 && !e.low && runs.some(([a, b]) => e.t > a + 0.005 && e.t < b - 0.005)).length,
    hits_moved: F.scenes.reduce((n, s) => n + (s.ev || []).filter((e) => e.movedFrom != null).length, 0), hits_soft: F.scenes.reduce((n, s) => n + (s.ev || []).filter((e) => e.soft).length, 0), render_seconds: Math.round(rsec), build_minutes: +((Date.now() - T0) / 60000).toFixed(1) };
  fs.writeFileSync(path.join(out, "فحص", "تقرير.json"), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(out, "فحص", "مؤثرات.json"), JSON.stringify({ kept: sch.kept, moved: sch.moved, dropped: sch.dropped, runs: runs.map(([a, b]) => [+a.toFixed(3), +b.toFixed(3)]) }, null, 1));
  say({ ok: true, step: "delivered", folder: path.relative(proj, out), thumb, ...report });
}
function edgeCheck(mp4, dur) {
  // the page is cleared with #ff00fe before each frame: any of it left on the frame's four edges is a bare edge
  let bad = 0;
  for (const t of [0.2, dur * 0.25, dur * 0.5, dur * 0.75, Math.max(0, dur - 0.3)]) {
    const g = spawnSync("ffmpeg", ["-v", "error", "-ss", t.toFixed(2), "-i", mp4, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 28 });
    const b = g.stdout; if (!b || b.length < 1920 * 1080 * 3) continue;
    const px = (x, y) => { const o = (y * 1920 + x) * 3; return b[o] > 200 && b[o + 1] < 70 && b[o + 2] > 200; };
    for (let x = 0; x < 1920; x += 8) { if (px(x, 2)) bad++; if (px(x, 1077)) bad++; } for (let y = 0; y < 1080; y += 8) { if (px(2, y)) bad++; if (px(1917, y)) bad++; }
  }
  return bad;
}

if (cmd === "board") makeBoard();
else if (cmd === "film") makeFilm();
else if (cmd === "time") {
  const vt = voiceTimes(); let F;
  if (vt && !flag("estimate")) { let gaps = {}, words; const r0 = buildFilm((S0) => { const fi = []; let n = 0; (P.shots || []).forEach((sh, k) => { fi[k] = n; n += toks(sh.say).length; }); const r = voiceTrack(vt.V, vt.audio, S0, fi); gaps = r.gaps; return r.T; }, null); words = r0.words; F = r0.F; if (Object.keys(gaps).length) F = buildFilm(() => words.map((w) => ({ t0: w.t0, t1: w.t1 })), gaps).F; }
  else F = buildFilm(estimateWords, planGaps()).F;
  fs.writeFileSync(path.join(work, "film-plan.json"), JSON.stringify(F, null, 1));
  say({ ok: true, seconds: F.dur, voice: !!vt, shots: F.shots.map((s, k) => ({ k, t0: s.t0, t1: s.t1, beat: s.beat, place: s.place })), cards: F.cards.length });
}
else {
  const f = path.join(work, "film.json"), F = fs.existsSync(f) && !flag("plan") ? JSON.parse(fs.readFileSync(f, "utf8")) : buildFilm(estimateWords, planGaps()).F;
  if (cmd === "thumb") { const out = path.join(proj, "جاهز", safe(title)); fs.mkdirSync(out, { recursive: true }); makeThumb(F, path.join(out, "صورة مصغرة.jpg")); say({ ok: true, step: "thumb", file: path.relative(proj, path.join(out, "صورة مصغرة.jpg")) }); }
  else if (cmd === "stills") {
    const size = (opt("size", "1920x1080")).split("x").map(Number), names = opt("names") ? opt("names").split(",") : null;
    const entries = opt("times").split(",").map((x, i) => {
      const t = +x; const e = flag("plain") ? { t, plain: true } : { t, captions: flag("captions"), counter: flag("counter") };
      if (opt("words") && i === 0) Object.assign(e, { words: opt("words").split("|"), side: opt("side", "right") });
      return e;
    });
    const r = stillsOf(F, entries, size, path.resolve(opt("out", path.join(proj, "جاهز", safe(title), "صور"))), names);
    say({ ok: true, step: "stills", files: r.files.map((f) => path.relative(proj, f)), seconds: Math.round(r.seconds) });
  }
}
/* English footer: the build of «ماذا لو خام» — storyboard (cast, places, one still per beat), film (the voice's words
 * timed on its own envelope, gaps for the picture, rendered with HyperFrames at 1920x1080 30 fps, scene sounds kept out
 * of the words, rain following the world's clock, music muffled in each freeze, -14 LUFS), thumbnail from a 2560x1440
 * render with the punchline in huge outlined words, title, description with chapters, the pinned question, checks. */
