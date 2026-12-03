#!/usr/bin/env node
/* «ماذا لو خام» — the voice: a narrator designed for the user in ElevenLabs (Voice Design, then Eleven v4 with word
 * timings), and light music from ElevenLabs Music. The user's own recording goes through listen.mjs instead.
 * The key is read from ELEVENLABS_API_KEY or from the small file «مفتاح الصوت.txt» in the project folder; it is never
 * printed, logged or copied.
 *
 *   node voice.mjs key                                  -> is there a key? (makes the key file if it is missing)
 *   node voice.mjs design --desc "<English description>" --text-file <preview text, Arabic, 100-1000 chars>
 *   node voice.mjs save --round <n> --pick <1-3> --name "<voice name>"
 *   node voice.mjs say --film "{العنوان}" --text-file <tts text> [--seed 7] [--name narration]   (Eleven v4, timestamps)
 *   node voice.mjs tighten --film "{العنوان}" [--max 0.25 --keep 0.18 | --faster]   (shorter pauses, only inside silence)
 *   node voice.mjs music --film "{العنوان}" --seconds <the film's length + 2> [--prompt "<English: mood, instruments, tempo>"]
 *        (light music under the story, instrumental, one request; the Music API needs a paid ElevenLabs plan.
 *         It lands in صوت/{العنوان}/موسيقى.mp3, where build.mjs finds it; an earlier track is kept)
 *   node voice.mjs credits                              -> what this project spent (from صوت/credits.json)
 *   node voice.mjs balance                              -> the account's characters used and left this month
 * Everything lands in the project's «صوت» folder; every paid request goes into «صوت/credits.json».
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const API = "https://api.elevenlabs.io";
const args = process.argv.slice(2), cmd = args[0];
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const proj = path.resolve(opt("project", process.cwd()));
const VD = path.join(proj, "صوت");
// the same folder name the build uses: the title without characters a file name cannot hold (and without «؟»)
const safe = (s) => s.replace(/[\\/:*?"<>|؟?]/g, "").replace(/\s+/g, " ").trim();
const TD = opt("film") ? path.join(VD, safe(opt("film"))) : VD;
const KEYFILE = path.join(proj, "مفتاح الصوت.txt");
const out = (o) => console.log(JSON.stringify(o, null, 1));
const die = (msg) => { out({ ok: false, error: msg }); process.exit(1); };

function readKey() {
  const env = (process.env.ELEVENLABS_API_KEY || "").trim();
  if (env) return { key: env, from: "env" };
  if (fs.existsSync(KEYFILE)) {
    const line = fs.readFileSync(KEYFILE, "utf8").split(/\r?\n/).map((s) => s.trim())
      .find((s) => s && !s.startsWith("#") && !/[؀-ۿ]/.test(s) && /^[A-Za-z0-9_\-]{20,}$/.test(s));
    if (line) return { key: line, from: "file" };
  }
  return null;
}
function ledger() { const p = path.join(VD, "credits.json"); return { p, d: fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : { requests: [] } }; }
function note(what, chars, cost, why) {
  const L = ledger(); L.d.requests.push({ what, characters: chars, cost: cost == null && why ? null : Number(cost) || chars, ...(why ? { note: why } : {}), utc: new Date().toISOString() });
  L.d.spent = L.d.requests.reduce((a, r) => a + (r.cost || 0), 0); L.d.unknown = L.d.requests.filter((r) => r.cost == null).length; fs.mkdirSync(VD, { recursive: true }); fs.writeFileSync(L.p, JSON.stringify(L.d, null, 1));
  return L.d.spent;
}
async function call(p, body) {
  const k = readKey(); if (!k) die("no-key");
  const r = await fetch(API + p, { method: "POST", headers: { "xi-api-key": k.key, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const txt = await r.text();
  if (!r.ok) die(`HTTP ${r.status}: ${txt.slice(0, 400)}`);
  return { data: JSON.parse(txt), cost: r.headers.get("character-cost") || r.headers.get("x-character-count"), rid: r.headers.get("request-id") };
}

// pitch (median F0 of voiced frames) and speech span of an audio file, through ffmpeg: helps pick the narrator
export function measure(file) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
  if (r.status !== 0) return null;
  const b = r.stdout, n = b.length >> 1, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = b.readInt16LE(i * 2) / 32768;
  const FR = 640, HOP = 320, f0 = []; let first = -1, last = -1;
  for (let s = 0; s + FR < n; s += HOP) {
    let e = 0; for (let i = 0; i < FR; i++) e += x[s + i] * x[s + i]; e = Math.sqrt(e / FR);
    if (e > 0.02) { if (first < 0) first = s; last = s + FR; }
    if (e < 0.03) continue;
    let best = 0, lag = 0; for (let L = 64; L <= 228; L++) { let c = 0, a = 0, d = 0; for (let i = 0; i < FR - L; i++) { c += x[s + i] * x[s + i + L]; a += x[s + i] * x[s + i]; d += x[s + i + L] * x[s + i + L]; } const v = c / Math.sqrt(a * d + 1e-9); if (v > best) { best = v; lag = L; } }
    if (best > 0.6) f0.push(16000 / lag);
  }
  f0.sort((p, q) => p - q);
  return { hz: f0.length ? Math.round(f0[f0.length >> 1]) : null, speech: first >= 0 ? +((last - first) / 16000).toFixed(2) : 0 };
}

// words from ElevenLabs' character alignment: tags in [brackets] are dropped, harakat kept in "raw", stripped in "w"
export function wordsFromAlignment(al) {
  const ch = al.characters, t0 = al.character_start_times_seconds, t1 = al.character_end_times_seconds, W = [];
  let cur = null, inTag = false;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (c === "[") { inTag = true; if (cur) { W.push(cur); cur = null; } continue; }
    if (inTag) { if (c === "]") inTag = false; continue; }
    if (/\s/.test(c)) { if (cur) { W.push(cur); cur = null; } continue; }
    if (!cur) cur = { raw: "", t0: t0[i], t1: t1[i] };
    cur.raw += c; cur.t1 = t1[i];
  }
  if (cur) W.push(cur);
  const strip = (s) => s.replace(/[ً-ْٰـ]/g, "").replace(/[،؛؟.,:;!?"«»()\[\]…\-–—]/g, "");
  return W.map((w) => ({ w: strip(w.raw), raw: w.raw, t0: +w.t0.toFixed(3), t1: +w.t1.toFixed(3) })).filter((w) => w.w);
}

const run = {
  async key() {
    const k = readKey();
    if (!k && !fs.existsSync(KEYFILE)) fs.writeFileSync(KEYFILE, "# الصق مفتاح ElevenLabs في السطر اللي تحت هذا، واحفظ الملف (لا تكتبه في المحادثة)\n\n");
    out({ ok: !!k, key: k ? "found" : "missing", from: k ? k.from : null, file: path.basename(KEYFILE) });
  },
  async design() {
    const desc = opt("desc"), tf = opt("text-file"); if (!desc || !tf) die("need --desc and --text-file");
    const text = fs.readFileSync(tf, "utf8").trim();
    if (text.length < 100 || text.length > 1000) die(`preview text must be 100-1000 characters (now ${text.length})`);
    fs.mkdirSync(VD, { recursive: true });
    let n = 1; while (fs.existsSync(path.join(VD, `تصميم ${n}`))) n++;
    const dir = path.join(VD, `تصميم ${n}`);
    const body = { voice_description: desc, model_id: opt("model", "eleven_multilingual_ttv_v2"), text, auto_generate_text: false, loudness: 0.5, guidance_scale: 5 };
    const { data, cost, rid } = await call("/v1/text-to-voice/design?output_format=mp3_44100_128", body);
    fs.mkdirSync(dir);
    const nw = text.replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter(Boolean).length;
    const previews = data.previews.map((p, i) => {
      const f = path.join(dir, `صوت ${i + 1}.mp3`); fs.writeFileSync(f, Buffer.from(p.audio_base_64, "base64"));
      const m = measure(f) || {};
      return { pick: i + 1, file: path.relative(proj, f), generated_voice_id: p.generated_voice_id, seconds: p.duration_secs, hz: m.hz, wps: m.speech ? +(nw / m.speech).toFixed(2) : null };
    });
    fs.writeFileSync(path.join(dir, "design.json"), JSON.stringify({ request: body, request_id: rid, previews }, null, 1));
    const spent = note(`design ${n}`, text.length, cost);
    // a young male storyteller: a male pitch (90-165 Hz), and among those the pace closest to 2.2 words a second
    const fit = previews.filter((p) => p.hz && p.hz >= 90 && p.hz <= 165).sort((a, b) => Math.abs((a.wps || 9) - 2.2) - Math.abs((b.wps || 9) - 2.2));
    out({ ok: true, round: n, previews: previews.map((p) => ({ pick: p.pick, file: p.file, seconds: p.seconds, hz: p.hz, wps: p.wps })), suggest: fit.length ? fit[0].pick : 1, cost: Number(cost) || text.length, spent });
  },
  async save() {
    const n = opt("round", "1"), pick = +opt("pick", "1"), name = opt("name", "راوي ماذا لو");
    const d = JSON.parse(fs.readFileSync(path.join(VD, `تصميم ${n}`, "design.json"), "utf8"));
    const p = d.previews.find((x) => x.pick === pick); if (!p) die("no such pick");
    const { data } = await call("/v1/text-to-voice", { voice_name: name, voice_description: d.request.voice_description.slice(0, 1000), generated_voice_id: p.generated_voice_id });
    const rec = { voice_id: data.voice_id, name, round: +n, pick, model: "eleven_v4", saved_utc: new Date().toISOString() };
    fs.writeFileSync(path.join(VD, "voice.json"), JSON.stringify(rec, null, 1));
    out({ ok: true, voice: name, saved: "صوت/voice.json" });
  },
  async say() {
    const tf = opt("text-file"); if (!tf) die("need --text-file");
    const vj = path.join(VD, "voice.json"); const voice = opt("voice") || (fs.existsSync(vj) ? JSON.parse(fs.readFileSync(vj, "utf8")).voice_id : null);
    if (!voice) die("no voice yet: design and save one first");
    const text = fs.readFileSync(tf, "utf8").trim(), seed = +opt("seed", "7"), name = opt("name", "narration");
    const body = { text, model_id: "eleven_v4", seed, voice_settings: { stability: +opt("stability", "0.5"), similarity_boost: 0.75 } };
    const { data, cost, rid } = await call(`/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_192`, body);
    fs.mkdirSync(TD, { recursive: true });
    const mp3 = path.join(TD, `${name}.mp3`); fs.writeFileSync(mp3, Buffer.from(data.audio_base64, "base64"));
    const al = data.alignment || data.normalized_alignment, words = wordsFromAlignment(al);
    fs.writeFileSync(path.join(TD, `${name}.json`), JSON.stringify({ model_id: "eleven_v4", seed, voice_settings: body.voice_settings, request_id: rid, text, alignment: al }, null, 1));
    fs.writeFileSync(path.join(TD, "words.json"), JSON.stringify({ source: path.basename(mp3), words }, null, 1));
    try { fs.unlinkSync(path.join(TD, "words-raw.json")); } catch {}   // a new take: the next tighten starts from it
    const spent = note(`say ${name} s${seed}`, text.length, cost), end = words.length ? words[words.length - 1].t1 : 0;
    out({ ok: true, file: path.relative(proj, mp3), words: words.length, seconds: +end.toFixed(2), wps: +(words.length / Math.max(0.1, end - words[0].t0)).toFixed(2), cost: Number(cost) || text.length, spent });
  },
  // light music under the story. One request, never retried by itself (a failed request may still have been billed).
  // The prompt names a mood, instruments and a tempo, never an artist, a song or lyrics.
  async music() {
    const sec = +opt("seconds", "0"); if (!(sec >= 10 && sec <= 300)) die("give --seconds 10-300 (the film's length plus 2)");
    const prompt = opt("prompt", "light whimsical storybook underscore, soft pizzicato strings, celesta and a warm felt piano, curious and wondering, a gentle steady pulse, no drums, no vocals, about 92 BPM");
    const k = readKey(); if (!k) die("no-key");
    // Music sends no character-cost header: its cost is read off the account's counter before and after (an upper
    // bound, if something else used the account in the same minute)
    const used = async () => { try { const s = await fetch(API + "/v1/user/subscription", { headers: { "xi-api-key": k.key } }); return s.ok ? (await s.json()).character_count : null; } catch { return null; } };
    const before = await used();
    const body = { prompt, music_length_ms: Math.round(sec * 1000), model_id: opt("model", "music_v2_5"), force_instrumental: true };
    const r = await fetch(API + "/v1/music?output_format=mp3_44100_128", { method: "POST", headers: { "xi-api-key": k.key, "Content-Type": "application/json", Accept: "audio/mpeg" }, body: JSON.stringify(body) });
    if (!r.ok) { const txt = (await r.text()).slice(0, 300); out({ ok: false, error: "music", status: r.status, plan: [401, 402, 403].includes(r.status), detail: txt }); process.exit(1); }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 20000) die("the music came back empty");
    fs.mkdirSync(TD, { recursive: true });
    const f = path.join(TD, "موسيقى.mp3");
    if (fs.existsSync(f)) fs.renameSync(f, path.join(TD, `موسيقى ${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.mp3`));   // keep the earlier track
    fs.writeFileSync(f, buf);
    fs.writeFileSync(path.join(TD, "موسيقى.json"), JSON.stringify({ model_id: body.model_id, prompt, seconds: sec, request_id: r.headers.get("request-id"), utc: new Date().toISOString() }, null, 1));
    // the counter can lag a few seconds behind the request: read it again before calling the cost unknown (never 0)
    let after = await used();
    if (before != null && after != null && after <= before) { await new Promise((ok) => setTimeout(ok, 5000)); after = await used(); }
    const c = r.headers.get("character-cost") || (before != null && after != null && after > before ? after - before : null);
    const spent = note(`music ${sec}s`, 0, c, c == null ? "the cost was not reported: the account's usage page has it" : undefined);
    out({ ok: true, file: path.relative(proj, f), seconds: sec, cost: c == null ? null : Number(c), spent, ...(c == null ? { cost_unknown: true } : {}) });
  },
  async credits() { const L = ledger(); out({ ok: true, spent: L.d.spent || 0, requests: L.d.requests.length, unknown: L.d.requests.filter((r) => r.cost == null).length }); },
  async balance() {
    const k = readKey(); if (!k) die("no-key");
    const r = await fetch(API + "/v1/user/subscription", { headers: { "xi-api-key": k.key } });
    if (!r.ok) die(`HTTP ${r.status}`);
    const d = await r.json();
    out({ ok: true, used: d.character_count, limit: d.character_limit, left: d.character_limit - d.character_count, tier: d.tier });
  },
  // shorter pauses, never a faster voice: cuts only inside silence (under -38 dB), so every word keeps its own speed
  async tighten() {
    let maxS = +opt("max", "0.25"), keep = +opt("keep", "0.18");
    const lead = +opt("lead", "0.08"), faster = args.includes("--faster");
    const LADDER = [[0.25, 0.18], [0.2, 0.12], [0.15, 0.1], [0.12, 0.08], [0.1, 0.07]];
    const wf = path.join(TD, "words.json"), rf = path.join(TD, "words-raw.json");
    if (!fs.existsSync(wf)) die("no take yet: voice.mjs say first");
    if (!fs.existsSync(rf)) {
      const cur = JSON.parse(fs.readFileSync(wf, "utf8")), aj = cur.from ? path.join(TD, cur.from.replace(/\.[^.]+$/, "") + ".json") : null;
      if (aj && fs.existsSync(aj)) fs.writeFileSync(rf, JSON.stringify({ source: cur.from, words: wordsFromAlignment(JSON.parse(fs.readFileSync(aj, "utf8")).alignment) }, null, 1));
      else if (!cur.from) fs.copyFileSync(wf, rf);
      else die("the raw take's timings are missing: voice it again (voice.mjs say)");
    }
    const W = JSON.parse(fs.readFileSync(rf, "utf8")), src = path.join(TD, W.source), cur = JSON.parse(fs.readFileSync(wf, "utf8"));
    const sd = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", src, "-af", `silencedetect=noise=-38dB:d=${faster ? Math.min(0.07, lead) : Math.min(maxS, keep, lead)}`, "-f", "null", "-"], { encoding: "utf8" });
    const S = []; let st = null;
    for (const ln of (sd.stderr || "").split(/\r?\n/)) { let m = ln.match(/silence_start: (-?[\d.]+)/); if (m) st = Math.max(0, +m[1]); m = ln.match(/silence_end: ([\d.]+)/); if (m && st != null) { S.push([st, +m[1]]); st = null; } }
    const dec = spawnSync("ffmpeg", ["-v", "error", "-i", src, "-ac", "1", "-ar", "44100", "-f", "s16le", "-"], { maxBuffer: 1 << 30 });
    const pcm = dec.stdout, SR = 44100, N = pcm.length >> 1, end = N / SR;
    if (st != null) S.push([st, end]);
    const plan = (mx, kp) => {
      const c = [];
      for (const [a, b] of S) {
        const d = b - a;
        if (a < 0.02) { if (d > lead) c.push([0, d - lead]); }
        else if (b > end - 0.02) { if (d > 0.3) c.push([a + 0.3, end]); }
        else if (d > mx) { const m = (a + b) / 2; c.push([m - (d - kp) / 2, m + (d - kp) / 2]); }
      }
      return c;
    };
    const gone = (c) => c.reduce((s, [a, b]) => s + b - a, 0);
    let cuts = plan(maxS, keep), before = null, pct = null;
    if (faster) {
      before = cur.tightened && cur.from === W.source ? end - cur.tightened.removed : end;
      for (const [mx, kp] of LADDER) { maxS = mx; keep = kp; cuts = plan(mx, kp); pct = (before - (end - gone(cuts))) / before; if (pct >= 0.06) break; }
    }
    const segs = []; let t = 0; for (const [a, b] of cuts) { if (a > t) segs.push([t, a]); t = b; } if (t < end) segs.push([t, end]);
    const parts = segs.map(([a, b]) => pcm.subarray(Math.round(a * SR) * 2, Math.round(b * SR) * 2)), len = parts.reduce((s, p) => s + p.length, 0);
    const hd = Buffer.alloc(44); hd.write("RIFF", 0); hd.writeUInt32LE(36 + len, 4); hd.write("WAVEfmt ", 8); hd.writeUInt32LE(16, 16); hd.writeUInt16LE(1, 20); hd.writeUInt16LE(1, 22); hd.writeUInt32LE(SR, 24); hd.writeUInt32LE(SR * 2, 28); hd.writeUInt16LE(2, 32); hd.writeUInt16LE(16, 34); hd.write("data", 36); hd.writeUInt32LE(len, 40);
    const name = path.basename(W.source).replace(/\.[^.]+$/, "") + "-tight.wav";
    fs.writeFileSync(path.join(TD, name), Buffer.concat([hd, ...parts]));
    const remap = (x) => { let s = 0; for (const [a, b] of cuts) { if (x >= b) s += b - a; else if (x > a) s += x - a; } return +(x - s).toFixed(3); };
    const words = W.words.map((w) => ({ ...w, t0: remap(w.t0), t1: remap(w.t1) }));
    fs.writeFileSync(wf, JSON.stringify({ source: name, from: W.source, tightened: { max: maxS, keep, cuts: cuts.length, removed: +cuts.reduce((s, [a, b]) => s + b - a, 0).toFixed(2) }, words }, null, 1));
    out({ ok: true, file: path.relative(proj, path.join(TD, name)), cuts: cuts.length, removed: +cuts.reduce((s, [a, b]) => s + b - a, 0).toFixed(2), seconds: +(len / 2 / SR).toFixed(2), wps: +(words.length / (len / 2 / SR)).toFixed(2), ...(faster ? { before: +before.toFixed(2), shorter_pct: +(pct * 100).toFixed(1), max: maxS, keep, enough: pct >= 0.05 } : {}) });
  },
};
if (!run[cmd]) die("commands: key | design | save | say | tighten | music | credits | balance");
run[cmd]().catch((e) => die(String(e && e.message || e)));
/* English footer: the voice step of «ماذا لو خام» — designs a narrator with ElevenLabs Voice Design, saves it, voices the
 * story on Eleven v4 with character timestamps and writes the word timings the build uses; light background music from
 * ElevenLabs Music; the key stays in the environment or the small key file and is never printed. */
