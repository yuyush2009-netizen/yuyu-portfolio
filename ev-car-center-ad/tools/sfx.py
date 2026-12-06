"""Synthesised sound design for the EV Car Center reel (56.0 s, 48 kHz stereo, no music, no voice).

Every event is placed on the same timeline constants as ad.js, so hits land on picture.
Run:  python3 tools/sfx.py   →  audio/ev_sfx_stereo48k.wav  (+ audio/sfx_cues.txt)
The mix sits around -21 LUFS with peaks below -3 dBFS, leaving room for the voice-over.
"""
import numpy as np, wave, os
from scipy.signal import butter, sosfilt

import sys
SR = 48000
MASTER_GAIN_DB = float(sys.argv[1]) if len(sys.argv) > 1 else 0.0
DUR = 56.0
N = int(SR * DUR)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(20261206)
L = np.zeros(N); R = np.zeros(N)
cues = []


def t_axis(d):
    return np.arange(int(d * SR)) / SR


def bp(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)


def lp(x, f, order=4):
    return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)


def hp(x, f, order=4):
    return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)


def db(v):
    return 10 ** (v / 20)


def place(sig, t0, gain_db=0.0, pan=0.0, name=None):
    """add mono signal at t0 (s); pan -1..1 (equal-power)"""
    i = int(round(t0 * SR))
    if i >= N:
        return
    s = sig[: N - i] * db(gain_db)
    a = (pan + 1) * np.pi / 4
    L[i:i + len(s)] += s * np.cos(a)
    R[i:i + len(s)] += s * np.sin(a)
    if name:
        cues.append((t0, name))


def env_ar(n, a, r):
    """attack/release envelope in samples"""
    e = np.ones(n)
    a = max(1, int(a)); r = max(1, int(r))
    e[:a] = np.linspace(0, 1, a)
    e[-r:] *= np.linspace(1, 0, r)
    return e


def metal(partials, decays, dur, click=0.0, seed=1):
    t = t_axis(dur)
    g = np.random.default_rng(seed)
    out = np.zeros_like(t)
    for f, d in zip(partials, decays):
        out += np.sin(2 * np.pi * f * t + g.uniform(0, 6.28)) * np.exp(-t / d) / len(partials) * 2.2
    if click:
        n = int(0.0025 * SR)
        nz = g.standard_normal(n) * np.linspace(1, 0, n)
        out[:n] += hp(nz, 2500) * click
    return out * env_ar(len(t), 8, 200)


def whoosh(dur, f0, f1, peak=0.55, seed=3):
    t = t_axis(dur)
    nz = np.random.default_rng(seed).standard_normal(len(t))
    out = np.zeros_like(t)
    steps = 24
    for k in range(steps):            # piecewise band sweep
        a, b = int(k * len(t) / steps), int((k + 1) * len(t) / steps)
        fc = f0 * (f1 / f0) ** (k / (steps - 1))
        seg = bp(nz[max(0, a - 2000):b], fc * 0.6, min(fc * 1.6, SR / 2 - 100), 2)[-(b - a):]
        out[a:b] = seg
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    pk = int(peak * len(t))
    shape[:pk] = np.sin(np.linspace(0, np.pi / 2, pk)) ** 2
    shape[pk:] = np.cos(np.linspace(0, np.pi / 2, len(t) - pk)) ** 2
    return out * shape / (np.abs(out).max() + 1e-9)


# ---------------------------------------------------------------- 00:00 bearing spin → tick
T_TICK = 1.2


def omega(t):
    return np.where(t < T_TICK, 9.0, 0.35 + 3.2 * np.exp(-(t - T_TICK) / 0.9))


t = t_axis(6.2)
w = omega(t) / 9.0
phase = 2 * np.pi * np.cumsum(38.0 * w) / SR             # ball-pass ripple
whine_ph = 2 * np.pi * np.cumsum(1180.0 * (0.45 + 0.55 * w)) / SR
nz = rng.standard_normal(len(t))
hiss = bp(nz, 1800, 7000, 2) * (0.55 + 0.45 * np.sin(phase)) * (w ** 1.2)
whine = (np.sin(whine_ph) * 0.35 + np.sin(2 * whine_ph) * 0.12 + np.sin(3.02 * whine_ph) * 0.05) * (w ** 1.5)
rumble = lp(rng.standard_normal(len(t)), 220) * 0.8 * w
spin = hiss * 0.9 + whine * 0.5 + rumble
spin *= env_ar(len(t), 0.004 * SR, 1.6 * SR)
# the tick interrupts: a short dip right at the hit
dip = np.ones(len(t)); i0 = int(T_TICK * SR)
dip[i0:i0 + int(0.12 * SR)] = np.linspace(0.15, 1, int(0.12 * SR))
place(spin * dip, 0.0, -25, 0.05, 'bearing spin (fast) → slowing after tick')
tick = metal([3150, 4870, 6630, 8920, 11800], [0.045, 0.03, 0.022, 0.016, 0.01], 0.25, click=0.9, seed=11)
place(tick, T_TICK, -12, 0.0, 'METAL TICK (headline in)')
# tiny high glint as the lime reflection catches the inner race
gl = metal([5280, 7930], [0.35, 0.22], 0.9, seed=5) * env_ar(int(0.9 * SR), 0.12 * SR, 0.5 * SR)
place(gl, 1.55, -30, -0.3, 'lime glint shimmer')

# ---------------------------------------------------------------- room tone under everything until the end card
amb_len = 49.2
tt = t_axis(amb_len)
brown = np.cumsum(rng.standard_normal(len(tt))); brown = hp(brown, 25, 2); brown /= np.abs(brown).max()
room = lp(brown, 400) * 0.9 + lp(hp(rng.standard_normal(len(tt)), 300), 1200) * 0.05
room *= env_ar(len(tt), 0.5 * SR, 0.8 * SR)
place(room, 0.0, -34, 0.0, 'room tone bed')

# ---------------------------------------------------------------- 00:06 reveal
place(whoosh(2.4, 180, 900, 0.35, seed=21), 5.95, -21, -0.2, 'pull-back air')


def eInOut(k):
    k = np.clip(k, 0, 1)
    return np.where(k < 0.5, 4 * k ** 3, 1 - (-2 * k + 2) ** 3 / 2)


ts = t_axis(4.6) + 6.9
pos = eInOut((ts - 7.0) / 4.2)
vel = np.abs(np.gradient(pos)) * SR
vel /= vel.max() + 1e-9
slide = bp(rng.standard_normal(len(ts)), 1400, 4200, 2) * vel
slide += np.sin(2 * np.pi * np.cumsum(320 + 180 * vel) / SR) * 0.08 * vel
place(slide, 6.9, -22, 0.1, 'bearing slides forward on the shaft')
# short bearing spin as focus lands on it
ts = t_axis(1.5); ww = np.exp(-ts / 0.45)
burst = bp(rng.standard_normal(len(ts)), 2000, 6500, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(26 * ww) / SR)) * ww
burst += np.sin(2 * np.pi * np.cumsum(900 + 500 * ww) / SR) * 0.25 * ww
burst *= env_ar(len(ts), 0.01 * SR, 0.3 * SR)
place(burst, 9.55, -24, 0.05, 'short bearing spin (focus lands)')
place(metal([2210, 3380, 4710], [0.05, 0.035, 0.02], 0.2, click=0.4, seed=12), 11.2, -20, 0.1, 'bearing settles (soft tick)')
place(whoosh(1.9, 120, 600, 0.85, seed=22), 13.2, -19, 0.0, 'pull-back into match cut')
th = t_axis(0.6)
thump = np.sin(2 * np.pi * (58 * th - 20 * th ** 2)) * np.exp(-th / 0.13)
place(thump, 15.0, -18, 0.0, 'MATCH CUT thump (housing → workshop)')

# ---------------------------------------------------------------- 00:15 workshop
tw = t_axis(8.2)
hum = (np.sin(2 * np.pi * 100 * tw) + 0.5 * np.sin(2 * np.pi * 150 * tw) + 0.2 * np.sin(2 * np.pi * 300 * tw)) * 0.12
shop = lp(np.cumsum(rng.standard_normal(len(tw))), 600); shop = hp(shop, 40, 2); shop /= np.abs(shop).max()
shop = shop * 0.6 + hum + bp(rng.standard_normal(len(tw)), 500, 2500, 2) * 0.05
shop *= env_ar(len(tw), 0.25 * SR, 0.6 * SR)
place(shop, 15.0, -24, 0.0, 'workshop ambience')
for tc, pan, f in [(16.4, -0.6, 1.0), (18.9, 0.5, 0.8), (21.2, -0.3, 1.15)]:   # distant tool clinks
    c = metal([620 * f, 1480 * f, 2350 * f, 3920 * f], [0.18, 0.12, 0.08, 0.05], 0.7, click=0.2, seed=int(tc * 10))
    c = c + np.concatenate([np.zeros(int(0.023 * SR)), c[:-int(0.023 * SR)]]) * 0.35   # small room slap
    place(lp(c, 5000), tc, -27, pan, 'distant workshop clink')
place(whoosh(0.9, 500, 4000, 0.7, seed=23), 22.35, -20, 0.3, 'light streak whoosh')

# ---------------------------------------------------------------- 00:23 battery diagnostics
tb = t_axis(10.2)
drone = (np.sin(2 * np.pi * 55 * tb) * 0.5 + np.sin(2 * np.pi * 110.4 * tb) * 0.22 + lp(rng.standard_normal(len(tb)), 300) * 0.15)
drone *= (0.8 + 0.2 * np.sin(2 * np.pi * 0.25 * tb))
drone *= env_ar(len(tb), 0.6 * SR, 1.2 * SR)
place(drone, 23.0, -25, 0.0, 'battery low drone')
sweep_ph = 2 * np.pi * np.cumsum(np.linspace(220, 1760, int(0.5 * SR))) / SR
pu = np.sin(sweep_ph) * np.linspace(0, 1, len(sweep_ph)) ** 2 * np.exp(-np.linspace(0, 3, len(sweep_ph)))
place(lp(pu, 6000), 23.05, -22, 0.0, 'power-up sweep')
# electronic pulses as the inspection line crosses each module row
rows = [6.4, 3.2, 0.0, -3.2, -6.4]
tg = np.linspace(23.6, 31.6, 8001)
zline = 8.6 + (-8.6 - 8.6) * eInOut((tg - 23.6) / 8.0)
for zr in rows:
    tc = tg[np.argmin(np.abs(zline - zr))]
    tp = t_axis(0.5)
    pulse = np.sin(2 * np.pi * 72 * tp) * np.exp(-tp / 0.09) * 0.9
    pulse += np.sin(2 * np.pi * 1760 * tp) * np.exp(-tp / 0.05) * 0.35 + np.sin(2 * np.pi * 2640 * tp) * np.exp(-tp / 0.03) * 0.15
    place(lp(pulse * env_ar(len(tp), 40, 0.1 * SR), 7000), float(tc), -19, 0.0, f'battery pulse (row z={zr})')
# faint scanning shimmer while the blade travels
ts_ = t_axis(8.6)
sh = bp(rng.standard_normal(len(ts_)), 5000, 9000, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 6 * ts_)) * env_ar(len(ts_), 0.5 * SR, 1.0 * SR)
place(sh, 23.4, -36, 0.0, 'scan shimmer')

# ---------------------------------------------------------------- 00:33 before the purchase
place(whoosh(1.4, 300, 1500, 0.2, seed=24), 32.9, -22, -0.2, 'cut whoosh → car reveal')
place(whoosh(3.6, 120, 380, 0.5, seed=25), 33.2, -29, 0.0, 'slow pull-back air')

# ---------------------------------------------------------------- 00:42 workshop identity
place(whoosh(0.9, 500, 4000, 0.7, seed=26), 41.35, -20, -0.3, 'light streak whoosh')
place(thump * 0.8, 42.0, -21, 0.0, 'cut thump')
tw2 = t_axis(7.0)
shop2 = lp(np.cumsum(rng.standard_normal(len(tw2))), 500); shop2 = hp(shop2, 40, 2); shop2 /= np.abs(shop2).max()
shop2 = (shop2 * 0.6 + (np.sin(2 * np.pi * 100 * tw2) * 0.1)) * env_ar(len(tw2), 0.3 * SR, 0.6 * SR)
place(shop2, 42.0, -26, 0.0, 'workshop ambience (light)')

# ---------------------------------------------------------------- 00:49 end card
place(whoosh(0.8, 400, 3000, 0.75, seed=27), 48.3, -21, 0.0, 'whoosh to end card')
ta = t_axis(1.7)
arc = np.sin(2 * np.pi * np.cumsum(np.linspace(420, 1680, len(ta))) / SR) * 0.3
arc += bp(rng.standard_normal(len(ta)), 3000, 9000, 2) * 0.5 * np.linspace(0.2, 1, len(ta))
arc *= np.sin(np.linspace(0, np.pi, len(ta))) ** 1.5
place(arc, 49.0, -24, 0.0, 'lime arc sweep')
tlo = t_axis(2.5)
bloom = (np.sin(2 * np.pi * 110 * tlo) + 0.5 * np.sin(2 * np.pi * 165 * tlo) + 0.3 * np.sin(2 * np.pi * 220.5 * tlo)) * np.exp(-tlo / 0.9) * env_ar(len(tlo), 0.08 * SR, 0.4 * SR)
place(bloom, 50.35, -29, 0.0, 'logo resolve bloom')
soft_click = metal([2480, 3820, 5210, 7040], [0.06, 0.04, 0.03, 0.02], 0.3, click=0.35, seed=31)
place(lp(soft_click, 9000), 51.0, -19, 0.0, 'SOFT METALLIC CLICK (end card locks)')

# ---------------------------------------------------------------- master
mix = np.stack([L, R], 1)
mix = hp(mix.T, 22, 2).T
fade = np.ones(N); nf = int(0.25 * SR); fade[-nf:] = np.linspace(1, 0, nf)
mix *= fade[:, None]
# loudness: bring the whole stem up, then a smooth peak limiter (2 ms look-ahead, 120 ms release)
mix *= db(MASTER_GAIN_DB)
look = int(0.002 * SR); rel = np.exp(-1 / (0.12 * SR))
pk = np.abs(mix).max(1)
pk = np.concatenate([pk[look:], np.zeros(look)])
env = np.empty(N); e = 0.0
for i in range(N):                     # peak-hold follower
    v = pk[i]
    e = v if v > e else e * rel + v * (1 - rel)
    env[i] = e
ceil = db(-2.0)
gain = np.minimum(1.0, ceil / np.maximum(env, 1e-9))
mix *= gain[:, None]
mix = np.clip(mix, -ceil, ceil)
os.makedirs(os.path.join(ROOT, 'audio'), exist_ok=True)
out = os.path.join(ROOT, 'audio', 'ev_sfx_stereo48k.wav')
with wave.open(out, 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
with open(os.path.join(ROOT, 'audio', 'sfx_cues.txt'), 'w') as f:
    f.write('EV Car Center reel — sound-design cue list (time in seconds)\n')
    for tc, name in sorted(cues):
        f.write(f'{tc:6.2f}  {name}\n')
print('wrote', out)
