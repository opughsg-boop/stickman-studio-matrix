#!/usr/bin/env node
/* «ستيكمان خام» — the user's own recording: times every word on the device with Whisper (HyperFrames' whisper.cpp),
 * so the build can cut the shots and the one-word captions on the user's own voice. Nothing leaves the computer.
 *   node listen.mjs "<recording>" [--model medium]   -> صوت/narration.<ext> (a copy) + صوت/words.json
 *   node listen.mjs "<recording>" --transcript "<captions.srt|.vtt|.json>"   (captions the user already has: imported)
 * The first Whisper run downloads whisper.cpp and the model (medium is about 1.5 GB) once.
 * The build then matches these words to the plan's script, so a word Whisper hears a little wrong still lands right.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const HF = "hyperframes@0.8.225";
const args = process.argv.slice(2), src = args[0] && path.resolve(args[0]);
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
// each film keeps its own take in صوت/{العنوان}/ (--film "{العنوان}")
const proj = path.resolve(opt("project", process.cwd())), VD = path.join(proj, "صوت", ...(opt("film") ? [opt("film").replace(/[\\/:*?"<>|]/g, "").trim()] : []));
const say = (o) => console.log(JSON.stringify(o));
if (!src || !fs.existsSync(src)) { say({ ok: false, error: "no recording: put it in the صوت folder and pass its path" }); process.exit(1); }
fs.mkdirSync(VD, { recursive: true });
const ext = path.extname(src).toLowerCase() || ".wav", copy = path.join(VD, "narration" + ext);
if (path.resolve(src) !== copy) fs.copyFileSync(src, copy);
// --transcript <file>: captions the user already has for this recording (.srt, .vtt or .json, e.g. from a phone editor)
// are imported instead of transcribed; otherwise whisper.cpp hears the recording (16 kHz mono WAV reads best)
const tr = opt("transcript") && path.resolve(opt("transcript")), wav = path.join(VD, ".listen.wav");
if (!tr) spawnSync("ffmpeg", ["-v", "error", "-y", "-i", copy, "-ac", "1", "-ar", "16000", wav]);
const out = path.join(VD, "transcript.json"); try { fs.rmSync(out); } catch {}   // HyperFrames writes the words here
const win = process.platform === "win32", q = (s) => (win ? `"${s}"` : s);
const targs = ["--yes", HF, "transcribe", tr ? q(tr) : ".listen.wav", "--dir", q(VD), "--json",
  ...(tr ? [] : ["--engine", "whisper", "--model", opt("model", "medium"), "--language", "ar"])];
const eo = { cwd: VD, encoding: "utf8", maxBuffer: 1 << 28, timeout: 3600000, env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: "1", HYPERFRAMES_SKIP_SKILLS: "1" } };
const r = win ? spawnSync(["npx", ...targs].join(" "), { ...eo, shell: true }) : spawnSync("npx", targs, eo);
if (r.status !== 0) { say({ ok: false, error: (r.stderr || r.stdout || "").slice(-500) }); process.exit(1); }
// stdout is a one-line summary ({"ok":true,"wordCount":…,"transcriptPath":…}); the words are in transcriptPath
let S = null; for (const l of (r.stdout || "").split(/\r?\n/).reverse()) { const s = l.trim(); if (s.startsWith("{")) { try { S = JSON.parse(s); break; } catch {} } }
const tp = S && S.transcriptPath ? path.resolve(VD, S.transcriptPath) : out;
let J = null; try { J = JSON.parse(fs.readFileSync(tp, "utf8")); } catch { J = S; }
if (!J) { say({ ok: false, error: "could not read the transcript" }); process.exit(1); }
// accept the shapes a transcript can come in: a flat list of {text,start,end}, words[], or segments[].words[]
const flat = []; const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") { const w = o.word ?? o.text, a = o.start ?? o.t0 ?? o.from, b = o.end ?? o.t1 ?? o.to; if (typeof w === "string" && typeof a === "number" && typeof b === "number" && !o.words) flat.push({ w: w.trim(), t0: a, t1: b }); else Object.values(o).forEach(walk); } };
walk(J);
if (flat.length && Math.max(...flat.map((w) => w.t1)) > 7200) flat.forEach((w) => { w.t0 /= 1000; w.t1 /= 1000; });   // milliseconds
const words = flat.filter((w) => w.w).sort((a, b) => a.t0 - b.t0).map((w) => ({ w: w.w, t0: +w.t0.toFixed(3), t1: +w.t1.toFixed(3) }));
fs.writeFileSync(path.join(VD, "words.json"), JSON.stringify({ source: path.basename(copy), engine: tr ? "imported " + path.basename(tr) : "whisper.cpp " + opt("model", "medium"), words }, null, 1));
try { fs.rmSync(wav); } catch {}
say({ ok: words.length > 0, words: words.length, seconds: words.length ? words[words.length - 1].t1 : 0, file: path.relative(proj, path.join(VD, "words.json")) });
/* English footer: the own-voice route of «ستيكمان خام»: copies the user's recording into صوت, transcribes it on the
 * device with Whisper through HyperFrames (Arabic, medium model by default) and writes the word timings the build uses. */
