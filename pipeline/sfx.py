#!/usr/bin/env python3
"""Synthesize a sound-effects track synced to plan.json and mix it under the voice (ducked).
Usage: sfx.py PLAN.json VOICE OUT_MIX.wav"""
import json, sys, subprocess, os
import numpy as np

SR = 48000
plan_f, voice, out = sys.argv[1:4]
plan = json.load(open(plan_f, encoding='utf-8'))
D = plan['duration']
rng = np.random.default_rng(7)
IMPACT_T = .42

def env(n, a=.005, r=.2):
    t = np.arange(n) / SR; e = np.minimum(1, t / a) * np.exp(-t / r); return e
def noise(n): return rng.standard_normal(n)
def lp(x, k):  # one-pole low-pass, k in (0,1)
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x): acc += k * (v - acc); y[i] = acc
    return y
def soft_transition(d=.5):
    """Soft low 'whoom' (user rejected the hissy 'tsh tsh' noise whoosh): pitch-glide sine + heavily filtered air."""
    n = int(SR * d); t = np.arange(n) / SR; k = t / d
    f = 220 - 120 * k                                   # gentle downward glide
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * .8 + np.sin(4 * np.pi * np.cumsum(f) / SR) * .15
    air = lp(lp(noise(n), .02), .05) * 3                # very dark, no hiss
    return (tone + air) * np.sin(np.pi * k) ** 2
def whoosh(d=.45):
    n = int(SR * d); t = np.arange(n) / n; x = noise(n)
    cut = .02 + .25 * np.sin(np.pi * t) ** 2; y = np.empty(n); acc = 0.0
    for i in range(n): acc += cut[i] * (x[i] - acc); y[i] = acc
    return y * np.sin(np.pi * t) ** 1.5 * 2.2
def thud(metal=False):
    n = int(SR * (.6 if metal else .35)); t = np.arange(n) / SR
    if metal:
        y = sum(np.sin(2 * np.pi * f * t) * a for f, a in [(523, .5), (1187, .35), (2210, .2), (3301, .12)]) * np.exp(-t / .18)
        return y + lp(noise(n), .3) * env(n, .001, .02) * .8
    body = np.sin(2 * np.pi * (95 + 60 * np.exp(-t / .03)) * t) * np.exp(-t / .09)
    knock = lp(noise(n), .25) * env(n, .001, .025)
    return body * 1.1 + knock * 1.2
def ding():
    n = int(SR * .9); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * t) * a for f, a in [(1318.5, .6), (1975.5, .35), (2637, .15)]) * np.exp(-t / .28) * env(n, .003, 10)
def buzz():
    n = int(SR * .38); t = np.arange(n) / SR; f = 140
    saw = 2 * ((t * f) % 1) - 1; saw2 = 2 * ((t * f * 1.06) % 1) - 1
    return lp((saw + saw2) * .5, .2) * np.minimum(1, t / .01) * np.minimum(1, (t[-1] - t) / .05) * 1.6
def pop():
    n = int(SR * .12); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (400 + 900 * t / t[-1]) * t) * np.exp(-t / .04)
def sizzle(d):
    n = int(SR * d); x = noise(n) - lp(noise(n), .3)
    crack = (rng.random(n) > .9993) * rng.standard_normal(n) * 4
    return (x * .35 + crack) * np.minimum(1, np.arange(n) / (SR * .3)) * np.minimum(1, (n - np.arange(n)) / (SR * .3))
def bee_bed(d, level):
    n = int(SR * d); t = np.arange(n) / SR; y = np.zeros(n)
    for k in range(6):
        f = 210 + k * 23 + 8 * np.sin(2 * np.pi * (.3 + k * .07) * t + k)
        ph = 2 * np.pi * np.cumsum(f) / SR; y += np.sign(np.sin(ph)) * (.5 + .5 * np.sin(2 * np.pi * (1.3 + k * .4) * t + k))
    return lp(y / 6, .08) * level

track = np.zeros(int(SR * (D + 1)))
def put(sig, at, gain):
    i = int(max(0, at) * SR); j = min(len(track), i + len(sig)); track[i:j] += sig[:j - i] * gain

beats = plan.get('beats') or [{'start': x['start'], 'end': x['end'], 'kind': 'solution' if x.get('flash') else '', 'add': [], 'effects': []} for x in plan['shots']]
for i, b in enumerate(beats):
    if i: put(soft_transition(), b['start'] - .22, .16)
    if b.get('kind') == 'solution': put(ding(), b['start'] + .05, .30)
    if b.get('kind') == 'problem': put(buzz(), b['start'] + .05, .22)
    if 'heat' in (b.get('effects') or []): put(sizzle(b['end'] - b['start']), b['start'], .25)
    for a in b.get('add', []):
        sp = b['start'] + a.get('delay', 0); anim = a.get('anim', 'drop')
        metal = a['type'] in ('excluder', 'lid')
        if anim == 'drop' and a.get('dust', True) is not False: put(thud(metal), sp + IMPACT_T, .55 if not metal else .35)
        elif anim in ('grow', 'rise', 'drop'): put(pop(), sp + .05, .18)
# bee ambience across the beats where bees exist, louder when "messy"
bees_from = next((b['start'] for b in beats if any(a['type'] == 'bees' for a in b.get('add', []))), None)
if bees_from is not None:
    mode = None
    for b in beats:
        mode = (b.get('modes') or {}).get('bees', mode)
        if b['start'] < bees_from: continue
        lvl = .07 if (mode or {}).get('mode') == 'messy' else .035
        seg = bee_bed(b['end'] - b['start'] + .05, lvl); put(seg, b['start'], 1)

# ---- sound library (assets/fetch_sfx.sh -> assets/sfx/<category>/*.mp3, Mixkit License). Kept very quiet under the voice.
# plan.env.sfxBed = category for a looping environment bed (gain BED_G); plan.env.sfxCalls = [{cat, times:[s..], gain}] for animal calls.
import glob
BED_G, CALL_G = .03, .05
def lib_clip(cat, idx=0):
    files = sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sfx', cat, '*.mp3')))
    if not files: print('sfx library: no files for', cat); return None
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', files[idx % len(files)], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    x = np.frombuffer(raw, dtype='<f4').astype(np.float64)
    return x / (np.max(np.abs(x)) + 1e-9) if x.size else None
env_cfg = plan.get('env') or {}
if env_cfg.get('sfxBed'):
    bed = lib_clip(env_cfg['sfxBed'], 0)
    if bed is not None:
        reps = int(np.ceil((D + 1) * SR / len(bed))) + 1
        loop = np.tile(bed, reps)[:int((D + 1) * SR)]
        fade = int(SR * .6); loop[:fade] *= np.linspace(0, 1, fade); loop[-fade:] *= np.linspace(1, 0, fade)
        put(loop, 0, BED_G)
# extra quiet beds for one plan only: env.sfxBeds = [{cat, idx, gain}] (each gain stays at or under BED_G)
for c in env_cfg.get('sfxBeds') or []:
    bed = lib_clip(c['cat'], c.get('idx', 0))
    if bed is None: continue
    reps = int(np.ceil((D + 1) * SR / len(bed))) + 1
    loop = np.tile(bed, reps)[:int((D + 1) * SR)]
    fade = int(SR * .6); loop[:fade] *= np.linspace(0, 1, fade); loop[-fade:] *= np.linspace(1, 0, fade)
    # optional window (seconds): the bed fades in after `start` and out before `end` (rain that stops, birds that arrive)
    if c.get('start') or c.get('end'):
        tt = np.arange(len(loop)) / SR; s0, s1, fw = c.get('start', 0), c.get('end', D + 1), c.get('fade', 1.0)
        loop *= np.clip((tt - s0) / fw + (1 if not c.get('start') else 0), 0, 1) * np.clip((s1 - tt) / fw, 0, 1)
    put(loop, 0, min(BED_G, c.get('gain', BED_G)))
for c in env_cfg.get('sfxCalls') or []:
    clip = lib_clip(c['cat'], c.get('idx', 0))
    if clip is None: continue
    if c.get('skip'): clip = clip[int(c['skip'] * SR):]                       # start inside a long clip
    if c.get('dur'):                                                           # trim a long call, with a short fade-out
        clip = clip[:int(c['dur'] * SR)].copy(); fo = min(len(clip), int(SR * .25)); clip[-fo:] *= np.linspace(1, 0, fo)
    for t in c.get('times', []): put(clip, t, min(CALL_G, c.get('gain', CALL_G)))
# electric pump hum (one plan only: env.sfxHum = [{start, end, gain}]): a soft low 100/150 Hz motor hum with slow wobble and
# 0.6 s fades, low-passed by construction (pure low partials), capped at the bed level
for c in env_cfg.get('sfxHum') or []:
    s0, s1 = float(c['start']), float(c['end']); n = int(max(0, s1 - s0) * SR)
    if n <= 0: continue
    tt = np.arange(n) / SR; w = 1 + .04 * np.sin(2 * np.pi * .7 * tt)
    hum = .6 * np.sin(2 * np.pi * 100 * tt * w) + .3 * np.sin(2 * np.pi * 150 * tt) + .12 * np.sin(2 * np.pi * 50 * tt)
    f = min(n // 2, int(SR * .6)); env_ = np.ones(n); env_[:f] = np.linspace(0, 1, f); env_[-f:] = np.linspace(1, 0, f)
    hum = hum * env_ / (np.max(np.abs(hum)) + 1e-9)
    put(hum, s0, min(BED_G, c.get('gain', BED_G)))
# gas ring (one plan only: env.sfxHiss = [{start, end, gain, level:[[t, k], ..]}]): a soft, dark burner rush: white noise through a
# one-pole low-pass (~700 Hz) with a slow flicker, 0.8 s fades, capped at the bed level (it sits under the voice like the wind bed)
for c in env_cfg.get('sfxHiss') or []:
    s0, s1 = float(c['start']), float(c['end']); n = int(max(0, s1 - s0) * SR)
    if n <= 0: continue
    rs = np.random.RandomState(1301); x = rs.randn(n); a = np.exp(-2 * np.pi * 700 / SR); y = np.zeros(n); acc = 0.0
    for i in range(n): acc = a * acc + (1 - a) * x[i]; y[i] = acc
    tt = np.arange(n) / SR; y *= 1 + .12 * np.sin(2 * np.pi * 3.1 * tt) + .06 * np.sin(2 * np.pi * 7.3 * tt + 1)
    if c.get('level'): y *= np.interp(tt + s0, [k[0] for k in c['level']], [k[1] for k in c['level']])
    f = min(n // 2, int(SR * .8)); env_ = np.ones(n); env_[:f] = np.linspace(0, 1, f); env_[-f:] = np.linspace(1, 0, f)
    y = y * env_ / (np.max(np.abs(y)) + 1e-9)
    put(y, s0, min(BED_G, c.get('gain', BED_G)))
# hand sickle through clover stems (one plan only: env.sfxCuts = {times, gain}): a dark low swish plus a few fibrous snaps,
# all low-passed, so it never turns into the rejected hissy whoosh
def sickle_cut():
    n = int(SR * .26); t = np.arange(n) / SR
    sw = lp(lp(noise(n), .06), .1) * np.sin(np.pi * np.clip(t / .16, 0, 1)) ** 2 * 2.2
    snaps = np.zeros(n)
    for k in range(5):
        i = int(SR * (.07 + .022 * k + rng.uniform(0, .008))); m = int(SR * .012)
        snaps[i:i + m] += lp(noise(m), .35) * np.exp(-np.arange(m) / (SR * .003)) * (1 - .12 * k)
    y = sw + lp(snaps, .45) * 1.3
    return y / (np.max(np.abs(y)) + 1e-9)
cuts_cfg = env_cfg.get('sfxCuts') or {}
for t in cuts_cfg.get('times', []): put(sickle_cut(), t - .05, min(CALL_G, cuts_cfg.get('gain', CALL_G)))

# electric short (one plan only: env.sfxZaps = {times, gain}): a dark crackle burst (low-passed noise pops, no hiss) + a 100 Hz buzz tail
def zap():
    n = int(SR * .45); y = np.zeros(n)
    for k in range(14):
        i = int(SR * rng.uniform(0, .25)); m = int(SR * .01)
        if i + m < n: y[i:i + m] += lp(noise(m), .3) * np.exp(-np.arange(m) / (SR * .002)) * rng.uniform(.5, 1)
    tt = np.arange(n) / SR; y += .35 * np.sign(np.sin(2 * np.pi * 100 * tt)) * np.exp(-tt / .12)
    y = lp(y, .35); return y / (np.max(np.abs(y)) + 1e-9)
# breaker trip (env.sfxClicks = {times, gain}): a short hard plastic clack, two transients 18 ms apart, low-passed
def clack():
    n = int(SR * .08); y = np.zeros(n)
    for i0, a in [(0, 1), (int(SR * .018), .6)]:
        m = int(SR * .006); y[i0:i0 + m] += lp(noise(m), .5) * np.exp(-np.arange(m) / (SR * .0012)) * a
    return y / (np.max(np.abs(y)) + 1e-9)
zc = env_cfg.get('sfxZaps') or {}
for t in zc.get('times', []): put(zap(), t, min(CALL_G, zc.get('gain', CALL_G)))
cc = env_cfg.get('sfxClicks') or {}
for t in cc.get('times', []): put(clack(), t, min(CALL_G, cc.get('gain', CALL_G)))
# village hospital (env.sfxCough = {times, gain}; env.sfxGen = {start, end, gain}; env.sfxSiren = {start, end, gain}); all low-passed, capped at call/bed levels
def cough():
    n = int(SR * .55); y = np.zeros(n); t = np.arange(n) / SR
    for t0, a in [(0, 1), (.2, .7)]:
        i0 = int(SR * t0); m = int(SR * .22); tt = np.arange(m) / SR
        b = lp(lp(noise(m), .25), .3) * (1 - np.exp(-tt / .006)) * np.exp(-tt / .07) * a
        b += .3 * np.sin(2 * np.pi * 140 * tt) * np.exp(-tt / .05) * a
        y[i0:i0 + m] += b[:len(y[i0:i0 + m])]
    return y / (np.max(np.abs(y)) + 1e-9)
for t in (env_cfg.get('sfxCough') or {}).get('times', []): put(cough(), t - .03, min(CALL_G, (env_cfg.get('sfxCough') or {}).get('gain', CALL_G)))
gc = env_cfg.get('sfxGen')
if gc:
    s0, s1 = float(gc['start']), float(gc['end']); n = int(max(0, s1 - s0) * SR); tt = np.arange(n) / SR
    crank = np.sign(np.sin(2 * np.pi * (9 + 6 * np.clip(tt / .7, 0, 1)) * tt)) * (tt < .8) * .5
    rpm = 12 + 13 * np.clip((tt - .6) / .5, 0, 1); ph = 2 * np.pi * np.cumsum(rpm) / SR
    eng = (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph) + .15 * lp(noise(n), .05)) * np.clip((tt - .55) / .3, 0, 1)
    y = lp(crank + eng, .2); f = min(n // 2, int(SR * .5)); y[-f:] *= np.linspace(1, 0, f)
    put(y / (np.max(np.abs(y)) + 1e-9), s0, min(CALL_G, gc.get('gain', CALL_G)))
sc_ = env_cfg.get('sfxSiren')
if sc_:
    s0, s1 = float(sc_['start']), float(sc_['end']); n = int(max(0, s1 - s0) * SR); tt = np.arange(n) / SR
    fq = np.where((tt % 1.2) < .6, 660, 880); ph = 2 * np.pi * np.cumsum(fq) / SR
    y = lp(np.sin(ph) + .25 * np.sin(2 * ph), .15) * np.clip(tt / .4, 0, 1) * np.clip((s1 - s0 - tt) / .6, 0, 1)
    put(y / (np.max(np.abs(y)) + 1e-9), s0, min(CALL_G, sc_.get('gain', CALL_G)))
# falafel shop (env.sfxFry = [{start, end, gain}] low-passed oil sizzle bed; env.sfxFlare = {times, gain}: water splash + low "whoomph" of a grease flare;
# env.sfxPuff = {times, gain}: short soft extinguisher/blanket puff). All low-passed (no hiss), capped at bed/call levels.
for c in env_cfg.get('sfxFry') or []:
    n = int(max(0, c['end'] - c['start']) * SR)
    if n > SR * .2:
        y = lp(sizzle(n / SR), .35); y = y / (np.max(np.abs(y)) + 1e-9); put(y, c['start'], min(BED_G * 1.5, c.get('gain', BED_G)))
def flare():
    n = int(SR * 1.6); t = np.arange(n) / SR
    sp = lp(noise(n), .3) * np.exp(-t / .12) * .6
    body = lp(lp(noise(n), .05), .08) * (1 - np.exp(-np.maximum(0, t - .12) / .05)) * np.exp(-np.maximum(0, t - .12) / .5) * (t > .12)
    body += .5 * np.sin(2 * np.pi * (70 - 25 * np.clip(t, 0, 1)) * t) * np.exp(-t / .5) * (t > .12)
    y = sp + body * 1.6; return y / (np.max(np.abs(y)) + 1e-9)
def puff():
    n = int(SR * .5); t = np.arange(n) / SR; y = lp(lp(noise(n), .15), .2) * (1 - np.exp(-t / .01)) * np.exp(-t / .15); return y / (np.max(np.abs(y)) + 1e-9)
fc = env_cfg.get('sfxFlare') or {}
for t in fc.get('times', []): put(flare(), t, min(CALL_G, fc.get('gain', CALL_G)))
pc = env_cfg.get('sfxPuff') or {}
for t in pc.get('times', []): put(puff(), t, min(CALL_G, pc.get('gain', CALL_G)))
track = np.tanh(track * 1.2) / 1.2
tmp = out + '.sfx.wav'
pcm = (np.clip(track, -1, 1) * 32767).astype('<i2')
import wave
w = wave.open(tmp, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
# duck SFX under the voice, then mix (loudness is normalised later in render)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', voice, '-i', tmp, '-filter_complex',
    '[0:a]aresample=48000,aformat=channel_layouts=mono,asplit=2[v][sc];'
    '[1:a][sc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=250[duck];'
    '[v][duck]amix=inputs=2:weights=1 0.5:normalize=0:duration=first[m]', '-map', '[m]', '-ar', '48000', out], check=True)
os.remove(tmp)
print('sfx mixed ->', out)
