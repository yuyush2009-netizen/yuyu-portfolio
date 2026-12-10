"""Sound for «يومك في رمضان» (180 s, 48 kHz stereo): synthesised SFX + original music.

Everything is generated here — no samples, no third-party audio — so the soundtrack is free to use.
Cue times come from story.json (the same file the picture reads), so hits land on picture.

  python3 tools/sfx.py
    → audio/ramadan_sfx_stereo48k.wav     (effects only)
    → audio/ramadan_music_stereo48k.wav   (music only: oud-style plucks in maqam Hijaz on D, darbuka maqsum, riq, pad)
    → audio/ramadan_mix_stereo48k.wav     (final mix, ≈ -16 LUFS, peaks ≤ -1.5 dBFS)
    → audio/sfx_cues.txt
  (+ a .flac copy of each stem; the .wav files are git-ignored)
If a voice-over is recorded later, lay it over the music + sfx stems and pull the music down ~6 dB under speech.
"""
import json, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, lfilter

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = json.load(open(os.path.join(ROOT, 'story.json'), encoding='utf-8'))
DUR = float(S['duration'])
N = int(SR * DUR)
rng = np.random.default_rng(1447)
cues = []


def T(d):
    return np.arange(int(d * SR)) / SR


def sos_f(kind, f, order=4):
    return butter(order, f, btype=kind, fs=SR, output='sos')


def bp(x, lo, hi, o=4): return sosfilt(sos_f('band', [lo, hi], o), x)
def lp(x, f, o=4): return sosfilt(sos_f('low', f, o), x)
def hp(x, f, o=4): return sosfilt(sos_f('high', f, o), x)
def db(v): return 10 ** (v / 20)
def noise(d): return rng.standard_normal(int(d * SR))


def expd(d, tau):
    return np.exp(-T(d) / tau)


def env(d, a=0.005, r=0.05):
    n = int(d * SR); e = np.ones(n); na = max(1, int(a * SR)); nr = max(1, min(n - na, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[n - nr:] *= np.linspace(1, 0, nr); return e


def sweep(f0, f1, d, curve='exp'):
    t = T(d); k = t / d
    f = f0 * (f1 / f0) ** k if curve == 'exp' else f0 + (f1 - f0) * k
    return 2 * np.pi * np.cumsum(f) / SR


def bell(f, d, partials=((1, 1, 1), (2.76, 0.5, 0.6), (5.4, 0.25, 0.35), (8.9, 0.12, 0.2)), tau=0.6):
    t = T(d); out = np.zeros_like(t)
    for m, a, tk in partials:
        out += a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / (tau * tk))
    return out * env(d, 0.002, 0.05)


def nrm(x, peak=1.0):
    m = np.abs(x).max(); return x * (peak / m) if m > 0 else x


class Bus:
    def __init__(self):
        self.L = np.zeros(N); self.R = np.zeros(N)

    def add(self, sig, t0, g=0.0, pan=0.0, name=None):
        i = int(round(t0 * SR))
        if i >= N or i + len(sig) <= 0:
            return
        if i < 0:
            sig = sig[-i:]; i = 0
        s = sig[: N - i] * db(g); a = (pan + 1) * np.pi / 4
        self.L[i:i + len(s)] += s * np.cos(a); self.R[i:i + len(s)] += s * np.sin(a)
        if name: cues.append((t0, name))


# ════════════════════════════ SFX LIBRARY ════════════════════════════
def tick(f=3200, d=0.05):
    return nrm(bp(noise(d), f * 0.6, f * 1.6, 2) * expd(d, 0.006) + 0.6 * np.sin(2 * np.pi * f * 0.5 * T(d)) * expd(d, 0.01))


def s_clockfast(d):
    out = np.zeros(int((d + 0.2) * SR)); t = 0.0; k = 0
    while t < d:
        iv = 0.26 * (1 - t / d) ** 1.6 + 0.035
        tk = tick(2600 if k % 2 else 3400) * (0.6 + 0.4 * t / d)
        i = int(t * SR); out[i:i + len(tk)] += tk[: len(out) - i]; t += iv; k += 1
    return out * 0.7


def s_steps(d):
    out = np.zeros(int((d + 0.3) * SR))
    for k, t in enumerate(np.arange(0, d, 0.24)):
        st = 0.9 * np.sin(sweep(140, 70, 0.12)) * expd(0.12, 0.03) + 0.35 * lp(noise(0.12), 900) * expd(0.12, 0.02)
        i = int(t * SR); out[i:i + len(st)] += st * (0.8 + 0.2 * (k % 2))
    return out


def s_slump():  # cartoon "womp womp"
    out = np.zeros(int(1.4 * SR))
    for k, (f0, f1, t0, d) in enumerate([(392, 370, 0.0, 0.3), (311, 294, 0.34, 0.3), (262, 220, 0.68, 0.7)]):
        t = T(d); vib = 1 + 0.012 * np.sin(2 * np.pi * 6 * t) * (t / d)
        ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(t)) * vib) / SR
        tone = sum(np.sin(ph * h) / h ** 1.1 for h in range(1, 9))
        tone = lp(tone, 1800, 2) * env(d, 0.03, 0.12)
        i = int(t0 * SR); out[i:i + len(tone)] += tone
    return nrm(out) * 0.8


def s_whoosh(d=0.7, f0=300, f1=3000, flutter=0.0):
    n = noise(d); t = T(d); k = t / d
    shape = np.sin(np.pi * np.clip(k, 0, 1)) ** 1.6
    lo = bp(n, f0, f0 * 3, 2); hi = bp(n, f1 * 0.5, min(f1 * 1.5, 18000), 2)
    x = lo * (1 - k) + hi * k
    if flutter: x *= 1 + 0.5 * np.sin(2 * np.pi * flutter * t)
    return nrm(x * shape)


HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19]


def hz(deg, base=293.66):
    o, i = divmod(deg, 7); return base * 2 ** ((HIJAZ[i] + 12 * o) / 12)


def s_shimmer(d=1.6):
    out = np.zeros(int((d + 1.2) * SR))
    for k in range(12):
        b = bell(hz(7 + k % 8, 293.66) * 1.0, 1.2, tau=0.5) * (0.5 + 0.5 * (1 - k / 12))
        i = int(k * d / 12 * SR); out[i:i + len(b)] += b
    return nrm(out) * 0.8


def s_poof():
    d = 0.55; return nrm(lp(noise(d), 1400, 2) * expd(d, 0.09) + 0.8 * np.sin(sweep(160, 60, d)) * expd(d, 0.08))


def s_sparkle():
    out = np.zeros(int(1.2 * SR))
    for k in range(7):
        b = bell(2600 + rng.random() * 3500, 0.5, tau=0.25); i = int((k * 0.06 + rng.random() * 0.03) * SR); out[i:i + len(b)] += b * (1 - k / 9)
    return nrm(out) * 0.6


def s_wheel():
    out = np.zeros(int(1.6 * SR)); t = 0.0; iv = 0.03
    while t < 1.2:
        c = tick(1800, 0.03) * 0.6; i = int(t * SR); out[i:i + len(c)] += c; t += iv; iv *= 1.07
    w = s_whoosh(0.6, 200, 2000) * 0.5; out[:len(w)] += w
    return out


def s_alarm(d):
    t = T(d); ham = (np.sin(2 * np.pi * 22 * t) > 0).astype(float)
    ham = lp(ham, 300, 1)
    tone = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(2350, 1), (3120, 0.7), (4700, 0.4), (6100, 0.25)])
    x = tone * (0.35 + 0.65 * ham) * env(d, 0.01, 0.15)
    return nrm(x) * 0.75


def s_plate():
    d = 0.5; return nrm(bell(1750, d, ((1, 1, 1), (2.43, 0.6, 0.5), (3.9, 0.4, 0.3), (5.7, 0.2, 0.2)), 0.18) + 0.3 * bp(noise(d), 2000, 7000) * expd(d, 0.008)) * 0.6


def s_ding():
    return nrm(bell(1318.5, 1.6, tau=0.7) + 0.5 * bell(1975.5, 1.6, tau=0.5)) * 0.7


def s_clink():
    d = 0.9; return nrm(bell(3150, d, ((1, 1, 1), (1.62, 0.7, 0.8), (2.3, 0.4, 0.5), (3.1, 0.2, 0.3)), 0.35)) * 0.55


def s_card():
    d = 0.18; return nrm(bp(noise(d), 1200, 5000, 2) * expd(d, 0.03) + 0.5 * np.sin(sweep(500, 900, d)) * expd(d, 0.04)) * 0.7


def s_droop():
    d = 0.9; t = T(d); ph = sweep(900, 260, d); x = np.sin(ph + 0.4 * np.sin(2 * np.pi * 7 * t)) * env(d, 0.02, 0.2)
    return x * 0.55


def s_splash():
    d = 0.9; base = lp(noise(d), 3000, 2) * expd(d, 0.18)
    out = base.copy()
    for k in range(9):
        b = np.sin(sweep(700 + rng.random() * 900, 1800 + rng.random() * 1500, 0.05)) * expd(0.05, 0.012)
        i = int((0.05 + rng.random() * 0.5) * SR); out[i:i + len(b)] += b * 0.6
    return nrm(out) * 0.8


def s_window():
    d = 0.7; t = T(d)
    creak = bp(np.sign(np.sin(2 * np.pi * np.cumsum(180 + 60 * np.sin(2 * np.pi * 3 * t)) / SR)), 300, 1800, 2) * env(d, 0.05, 0.2) * 0.35
    out = np.zeros(int(2.2 * SR)); out[:len(creak)] += creak
    for k, t0 in enumerate([0.7, 0.95, 1.45]):   # dawn birds
        dd = 0.16; tt = T(dd); ph = sweep(3200, 4600 if k % 2 else 2600, dd)
        ch = np.sin(ph + 2 * np.sin(2 * np.pi * 38 * tt)) * env(dd, 0.01, 0.06)
        i = int(t0 * SR); out[i:i + len(ch)] += ch * 0.45
    return out


def s_zzz(d):
    t = T(d); breath = np.clip(np.sin(2 * np.pi * 0.38 * t), 0, 1) ** 2
    snore = bp(noise(d), 120, 700, 2) * (1 + 0.6 * np.sin(2 * np.pi * 42 * t)) * breath
    return nrm(snore * env(d, 0.4, 0.8)) * 0.35


def s_bar():
    d = 0.35; return np.sin(sweep(420, 840, d)) * env(d, 0.01, 0.12) * 0.5 + 0.3 * bell(840, d, tau=0.2)


def s_buzzer():
    d = 0.55; t = T(d); x = np.sign(np.sin(2 * np.pi * 110 * t)) + np.sign(np.sin(2 * np.pi * 116.5 * t))
    return lp(x, 2500, 2) * env(d, 0.01, 0.06) * 0.35


def s_timer(d):
    out = np.zeros(int((d + 0.2) * SR))
    for k, t in enumerate(np.arange(0, d, 0.125)):
        c = tick(4200 if k % 2 else 3600, 0.03) * 0.45; i = int(t * SR); out[i:i + len(c)] += c
    return out


def s_timerbell():
    return s_alarm(0.9) * 0.9


def s_phonebuzz(d):
    t = T(d); gate = ((t % 0.3) < 0.2).astype(float); gate = lp(gate, 60, 1)
    x = (np.sin(2 * np.pi * 172 * t) + 0.4 * np.sin(2 * np.pi * 344 * t)) * gate
    x += 0.3 * bp(noise(d), 2000, 4000) * gate * 0.3
    return nrm(x * env(d, 0.01, 0.05)) * 0.5


def s_drawer():
    d = 0.45; slide = bp(noise(d), 300, 1500, 2) * np.linspace(0.3, 1, int(d * SR)) * 0.5
    th = 0.9 * np.sin(sweep(120, 70, 0.2)) * expd(0.2, 0.05) + 0.4 * lp(noise(0.2), 700) * expd(0.2, 0.02)
    out = np.zeros(int(0.8 * SR)); out[:len(slide)] += slide; i = int(d * SR); out[i:i + len(th)] += th
    return nrm(out) * 0.8


def s_page():
    d = 0.4; t = T(d); x = bp(noise(d), 1500, 7000, 2) * np.sin(np.pi * t / d) ** 2 * (1 + 0.5 * np.sin(2 * np.pi * 30 * t))
    return nrm(x) * 0.45


def s_cannon():
    d = 3.2; boom = np.sin(sweep(70, 32, d)) * expd(d, 0.5)
    body = lp(noise(d), 600, 2) * expd(d, 0.35) + 0.6 * lp(noise(d), 180, 2) * expd(d, 1.0)
    crack = bp(noise(0.08), 800, 5000, 2) * expd(0.08, 0.015)
    out = boom * 1.0 + body * 0.9; out[:len(crack)] += crack * 1.2
    echo = np.zeros_like(out); k = int(0.33 * SR); echo[k:] = lp(out[:-k], 400, 2) * 0.35
    return nrm(out + echo)


def s_pop():
    d = 0.12; return np.sin(sweep(320, 980, d)) * expd(d, 0.03)


def s_inflate():
    d = 1.4; t = T(d); ph = sweep(170, 620, d)
    x = (np.sin(ph) + 0.3 * np.sin(2 * ph)) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t) ** 2) + 0.3 * bp(noise(d), 500, 2500, 2)
    return nrm(x * env(d, 0.1, 0.08)) * 0.5


def s_boing():
    d = 0.9; t = T(d); f = 260 * (1 - 0.45 * t / d) * (1 + 0.18 * np.sin(2 * np.pi * 16 * t) * np.exp(-t * 3))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * expd(d, 0.3) * 0.7


def s_tv():
    c = tick(1500, 0.04); st = bp(noise(0.3), 1500, 9000, 2) * expd(0.3, 0.1) * 0.35
    out = np.zeros(int(1.0 * SR)); out[:len(c)] += c; out[int(0.04 * SR):int(0.04 * SR) + len(st)] += st
    ch = bell(1046.5, 0.6, tau=0.3) * 0.5; i = int(0.3 * SR); out[i:i + len(ch)] += ch
    return out


def s_scribble(d):
    t = T(d); strokes = np.abs(np.sin(2 * np.pi * 5.5 * t + 1.5 * np.sin(2 * np.pi * 1.3 * t))) ** 1.5
    return nrm(bp(noise(d), 2200, 6500, 2) * strokes * env(d, 0.05, 0.1)) * 0.35


def s_check():
    return bell(1568, 0.5, tau=0.25) * 0.5 + bell(2093, 0.5, tau=0.2) * 0.35


def s_swish():
    return s_whoosh(1.0, 250, 2600, flutter=17) * 0.8


SFX = {
    'clockfast': (lambda d: s_clockfast(d), -10, 0.35), 'steps': (lambda d: s_steps(d), -13, 0.55), 'slump': (lambda d: s_slump(), -12, 0),
    'whoosh': (lambda d: s_whoosh(0.9, 250, 3500), -11, 0), 'shimmer': (lambda d: s_shimmer(), -15, 0), 'poof': (lambda d: s_poof(), -9, 0),
    'sparkle': (lambda d: s_sparkle(), -15, 0), 'wheel': (lambda d: s_wheel(), -11, -0.2), 'alarm': (lambda d: s_alarm(d), -15, 0),
    'plate': (lambda d: s_plate(), -12, 0), 'ding': (lambda d: s_ding(), -13, 0.2), 'clink': (lambda d: s_clink(), -12, 0.25),
    'card': (lambda d: s_card(), -11, 0.5), 'droop': (lambda d: s_droop(), -13, 0.1), 'splash': (lambda d: s_splash(), -9, 0.1),
    'window': (lambda d: s_window(), -10, -0.5), 'zzz': (lambda d: s_zzz(d), -14, -0.3), 'bar': (lambda d: s_bar(), -12, -0.4),
    'buzzer': (lambda d: s_buzzer(), -12, 0.4), 'timer': (lambda d: s_timer(d), -13, 0.5), 'timerbell': (lambda d: s_timerbell(), -16, 0.5),
    'phonebuzz': (lambda d: s_phonebuzz(d), -9, 0.3), 'drawer': (lambda d: s_drawer(), -9, 0.3), 'page': (lambda d: s_page(), -9, 0.1),
    'cannon': (lambda d: s_cannon(), -4, 0), 'pop': (lambda d: s_pop(), -12, -0.2), 'inflate': (lambda d: s_inflate(), -11, -0.2),
    'boing': (lambda d: s_boing(), -9, -0.2), 'tv': (lambda d: s_tv(), -12, 0.5), 'scribble': (lambda d: s_scribble(d), -9, 0.5),
    'check': (lambda d: s_check(), -12, 0.4),
}

fx = Bus()
for ev in S['sfx']:
    f, g, pan = SFX[ev['type']]
    fx.add(f(ev.get('dur', 1.0)), ev['t'], g, pan, ev['type'])
# fabric wipes into each section (covered at scene start)
for sc in S['scenes']:
    if sc.get('section'):
        fx.add(s_swish(), sc['t0'] - 0.55, -10, 0, 'swish')
# a soft pop for every speech bubble
WHO_PAN = {'Y': -0.1, 'M': 0.2, 'N': -0.35}
for ln in S['lines']:
    fx.add(s_pop(), ln['t'], -20, WHO_PAN[ln['who']], 'bubble')

# ════════════════════════════ MUSIC ════════════════════════════
BPM = 100.0
BEAT = 60 / BPM; BAR = 4 * BEAT; E8 = BEAT / 2


def oud(f, d=1.2, vel=1.0):
    """plucked oud-like tone: decaying harmonics + pick noise"""
    t = T(d); x = np.zeros_like(t)
    for h in range(1, 13):
        a = (1 / h ** 1.15) * (0.6 if h % 2 == 0 else 1.0)
        x += a * np.sin(2 * np.pi * f * h * (1 + 0.0004 * h) * t) * np.exp(-t * (2.2 + h * 0.9))
    pick = bp(noise(0.03), 1500, 6000, 2) * expd(0.03, 0.004) * 0.25
    x[:len(pick)] += pick
    return x * env(d, 0.002, 0.15) * vel


def doum():
    d = 0.45; return 1.0 * np.sin(sweep(105, 62, d)) * expd(d, 0.13) + 0.25 * lp(noise(d), 500, 2) * expd(d, 0.04)


def tek(v=1.0):
    d = 0.12; return v * (bp(noise(d), 1800, 7000, 2) * expd(d, 0.018) * 0.8 + 0.5 * np.sin(2 * np.pi * 820 * T(d)) * expd(d, 0.012))


def riq():
    d = 0.18; t = T(d); x = sum(np.sin(2 * np.pi * f * t) for f in (5200, 6900, 8300, 9600)) * expd(d, 0.05)
    return (hp(noise(d), 6000, 2) * expd(d, 0.04) + 0.3 * x) * 0.5


def pad(t0, d, degs, g=1.0):
    t = T(d); x = np.zeros_like(t)
    for dg in degs:
        f = hz(dg, 146.83)
        for det in (-0.12, 0.0, 0.11):
            ph = 2 * np.pi * f * 2 ** (det / 12) * t
            x += (np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph)) / 3
    x *= (0.8 + 0.2 * np.sin(2 * np.pi * 0.17 * t)) * env(d, 1.2, 1.5) * g
    return lp(x, 1600, 2)


P = {
    1: [0, -1, 1, 2, 3, -1, 2, 1], 2: [4, -1, 3, 2, 1, -1, 0, -1], 3: [2, 3, 4, 5, 4, -1, 3, 2], 4: [1, -1, 0, -1, 0, -1, -1, -1],
    5: [4, 5, 6, 7, 6, 5, 4, -1], 6: [7, -1, 6, 5, 4, 3, 2, 1], 7: [0, -1, -1, -1, 4, -1, -1, -1], 8: [3, -1, -1, -1, 1, -1, 0, -1],
}
PHRASE_A = [1, 2, 3, 4]; PHRASE_B = [5, 6, 3, 4]; SOFT = [7, 8, 7, 4]


def arrangement(t):
    """(melody, drums, riq, pad, phrase-set) levels for the bar starting at t"""
    if t < 12:   return (0.35, 0.0, 0.0, 0.8, SOFT)      # hook: tense, sparse
    if t < 19:   return (0.9, 0.6, 0.6, 1.0, PHRASE_B)   # title flourish
    if t < 31:   return (0.6, 0.5, 0.0, 0.8, PHRASE_A)
    if t < 72:   return (0.6, 0.65, 0.3, 0.7, PHRASE_A if int(t / BAR / 4) % 2 == 0 else PHRASE_B)
    if t < 85:   return (0.45, 0.0, 0.0, 0.9, SOFT)      # sleep: lullaby
    if t < 123:  return (0.6, 0.65, 0.3, 0.7, PHRASE_A if int(t / BAR / 4) % 2 == 0 else PHRASE_B)
    if t < 140:  return (0.85, 0.95, 0.9, 0.7, PHRASE_B if int(t / BAR / 4) % 2 == 0 else PHRASE_A)  # iftar: festive
    if t < 158:  return (0.5, 0.45, 0.0, 0.8, PHRASE_A)  # night: calmer
    if t < 170:  return (0.7, 0.7, 0.5, 0.8, PHRASE_A if int(t / BAR / 4) % 2 == 0 else PHRASE_B)
    return (0.9, 0.9, 0.9, 1.0, PHRASE_B)


mus = Bus()
END = 178.2  # final chord
nbars = int(END / BAR)
MAQSUM = [('D', 1.0), ('T', 0.8), (None, 0), ('T', 0.7), ('D', 0.9), (None, 0), ('T', 0.8), ('k', 0.4)]
for b in range(nbars):
    t0 = b * BAR
    mel, drm, rq, pd, phr = arrangement(t0)
    # pad, one chord per two bars
    if b % 2 == 0:
        chord = [0, 4, 7] if (b // 2) % 4 != 3 else [3, 5, 7]
        mus.add(pad(t0, BAR * 2 + 1.5, chord), t0, -24 + 20 * np.log10(max(pd, 1e-3)), 0)
        mus.add(oud(hz(0, 73.42), 2.5, 0.7), t0, -14 + 20 * np.log10(max(mel, 0.05)), -0.1)  # bass D
    # melody
    pat = P[phr[b % 4]]
    for i, dg in enumerate(pat):
        if dg < 0 or mel <= 0: continue
        tt = t0 + i * E8 + (0.012 if i % 2 else 0)
        mus.add(oud(hz(dg), 1.0, 0.85 + 0.15 * (i % 2 == 0)), tt, -10 + 20 * np.log10(mel), 0.15)
        if phr is PHRASE_B and i % 4 == 0:  # octave doubling for lift
            mus.add(oud(hz(dg + 7), 0.8, 0.5), tt, -16 + 20 * np.log10(mel), -0.25)
    # darbuka
    if drm > 0:
        for i, (k, v) in enumerate(MAQSUM):
            if not k: continue
            tt = t0 + i * E8
            s = doum() if k == 'D' else tek(1.0 if k == 'T' else 0.5)
            mus.add(s, tt, -9 + 20 * np.log10(drm * v), 0.05 if k == 'D' else 0.25)
    if rq > 0:
        for i in range(8):
            mus.add(riq(), t0 + i * E8 + 0.005, -17 + 20 * np.log10(rq) - (4 if i % 2 else 0), -0.3)
    # lullaby bells during the sleep scene
    if 72 <= t0 < 85:
        for i, dg in enumerate([7, -1, 4, -1, 5, -1, 4, 2]):
            if dg >= 0: mus.add(bell(hz(dg) * 2, 1.4, tau=0.5) * 0.6, t0 + i * E8, -18, 0.3)
# final chord + roll
tf = nbars * BAR
for k, dg in enumerate([0, 4, 7, 9, 11]):
    mus.add(oud(hz(dg), 4.0, 0.9), tf + k * 0.06, -9, -0.3 + k * 0.15)
mus.add(pad(tf, 5.0, [0, 4, 7]), tf, -18, 0)
mus.add(doum() * 1.2, tf, -6, 0)
mus.add(s_shimmer(1.2), tf + 0.1, -18, 0)

# duck the music a little under dialogue bubbles (keeps the room for a future voice-over)
duck = np.ones(N)
for ln in S['lines']:
    a = int(ln['t'] * SR); b = int(min(DUR, ln['t'] + 0.3 + len(ln['text'].split()) * 0.33) * SR)
    duck[a:b] = np.minimum(duck[a:b], db(-3))
duck = lfilter([1 - np.exp(-1 / (0.15 * SR))], [1, -np.exp(-1 / (0.15 * SR))], duck)
# sleep scene: hush, iftar cannon: drop music for the boom
for (a, b2, g) in [(123.7, 125.2, -14)]:
    i, j = int(a * SR), int(b2 * SR); duck[i:j] *= db(g)
duck = lfilter([1 - np.exp(-1 / (0.05 * SR))], [1, -np.exp(-1 / (0.05 * SR))], duck)
mus.L *= duck; mus.R *= duck


# ════════════════════════════ MASTER ════════════════════════════
def k_weight(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x))


def lufs(st):
    y = np.stack([k_weight(st[:, 0]), k_weight(st[:, 1])], 1)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    ms = np.array([np.mean(y[i:i + blk] ** 2, 0).sum() for i in range(0, len(y) - blk, hop)])
    l = -0.691 + 10 * np.log10(ms + 1e-12)
    g = ms[l > -70]; rel = -0.691 + 10 * np.log10(g.mean()) - 10
    g2 = ms[(l > -70) & (l > rel)]
    return -0.691 + 10 * np.log10(g2.mean())


def limit(st, ceil_db=-1.5):
    look = int(0.002 * SR); rel = np.exp(-1 / (0.1 * SR))
    pk = np.abs(st).max(1); pk = np.concatenate([pk[look:], np.zeros(look)])
    # peak-hold over the look-ahead window, then smooth release
    from scipy.ndimage import maximum_filter1d
    pk = maximum_filter1d(pk, size=2 * look + 1)
    ceil = db(ceil_db)
    g = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
    g = -lfilter([1 - rel], [1, -rel], -g)  # rough release smoothing…
    g = np.minimum(g, np.minimum(1.0, ceil / np.maximum(pk, 1e-9)))  # …never above the instantaneous need
    return np.clip(st * g[:, None], -ceil, ceil)


def stereo(bus):
    st = np.stack([bus.L, bus.R], 1); st = np.stack([hp(st[:, 0], 25, 2), hp(st[:, 1], 25, 2)], 1)
    return st


fxs, mss = stereo(fx), stereo(mus)
fade = np.ones(N); nf = int(1.0 * SR); fade[-nf:] = np.linspace(1, 0, nf) ** 2
fxs *= fade[:, None]; mss *= fade[:, None]
# balance: music sits ~5 dB under the effects
fxs *= db(-16 - lufs(fxs) - 1.5)
mss *= db(-16 - lufs(mss) - 6.5)
mix = fxs + mss
mix *= db(-16 - lufs(mix))
mix = limit(mix, -1.5)


def write(path, st):
    with wave.open(path, 'wb') as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes((np.clip(st, -1, 1) * 32767).astype('<i2').tobytes())


os.makedirs(os.path.join(ROOT, 'audio'), exist_ok=True)
pk = lambda x: 20 * np.log10(np.abs(x).max() + 1e-12)
write(os.path.join(ROOT, 'audio', 'ramadan_sfx_stereo48k.wav'), limit(fxs, -1.5))
write(os.path.join(ROOT, 'audio', 'ramadan_music_stereo48k.wav'), limit(mss, -1.5))
write(os.path.join(ROOT, 'audio', 'ramadan_mix_stereo48k.wav'), mix)
with open(os.path.join(ROOT, 'audio', 'sfx_cues.txt'), 'w', encoding='utf-8') as f:
    f.write('يومك في رمضان — sound cue list (seconds)\n')
    for tc, name in sorted(cues):
        if name != 'bubble': f.write(f'{tc:7.2f}  {name}\n')
# lossless FLAC copies (what the repo keeps; the WAVs are rebuilt by this script and git-ignored)
import subprocess
for nm in ('sfx', 'music', 'mix'):
    w = os.path.join(ROOT, 'audio', f'ramadan_{nm}_stereo48k.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'flac', '-compression_level', '8', w[:-4] + '.flac'], check=True)
print(f'mix: {lufs(mix):.1f} LUFS, peak {pk(mix):.1f} dBFS | sfx {lufs(fxs):.1f} | music {lufs(mss):.1f}')
