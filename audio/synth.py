# Banana Barrage — original soundtrack, composed and rendered offline.
# Three seamless loops (base game, Jaynanas, Banana Banger) built from synthesized instruments:
# steel pan lead, marimba, Karplus-Strong ukulele, plucked bass, warm pad, conga/shaker/kick/rim kit,
# with a convolution reverb and a gentle master limiter.
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
import subprocess, sys, os

SR = 44100
rng = np.random.default_rng(7)
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)

def env_exp(n, tau, attack=0.003):
    t = np.arange(n) / SR
    a = np.minimum(1, t / max(attack, 1e-4))
    return a * np.exp(-t / tau)

def lp(x, f, order=2):
    return sosfilt(butter(order, min(f, SR * 0.45), 'low', fs=SR, output='sos'), x)

def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)

def bp(x, f1, f2, order=2):
    return sosfilt(butter(order, [f1, f2], 'band', fs=SR, output='sos'), x)

# ---------------- instruments (each returns a mono numpy array) ----------------
def steelpan(m, dur, vel=1.0):
    f = mtof(m); n = int(SR * (dur + 0.9)); t = np.arange(n) / SR
    bend = 1 + 0.006 * np.exp(-t / 0.02)                      # tiny pitch drop as the mallet lands
    ph = 2 * np.pi * f * np.cumsum(bend) / SR
    vib = 1 + 0.003 * np.sin(2 * np.pi * 5.5 * t) * (1 - np.exp(-t / 0.3))
    y = (np.sin(ph * vib) * env_exp(n, 0.55) + 0.45 * np.sin(2.005 * ph) * env_exp(n, 0.28)
         + 0.22 * np.sin(3.01 * ph) * env_exp(n, 0.14) + 0.08 * np.sin(4.2 * ph) * env_exp(n, 0.06))
    click = lp(rng.standard_normal(n) * env_exp(n, 0.004), 3500) * 0.25
    y = (y + click) * vel
    rel = np.ones(n); cut = int(SR * dur)                     # let notes ring a little past their length
    if cut < n: rel[cut:] = np.exp(-np.arange(n - cut) / (SR * 0.18))
    return y * rel

def marimba(m, dur, vel=1.0):
    f = mtof(m); n = int(SR * (dur + 0.6)); t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * f * t) * env_exp(n, 0.42, 0.002) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * env_exp(n, 0.07, 0.001)
         + 0.08 * np.sin(2 * np.pi * f * 9.2 * t) * env_exp(n, 0.02, 0.001))
    return lp(y, 5000) * vel

def ks_pluck(m, dur, vel=1.0, bright=0.6, decay=0.996):
    f = mtof(m); n = int(SR * (dur + 0.3)); N = max(2, int(round(SR / f)))
    x = np.zeros(n); burst = rng.uniform(-1, 1, N); burst = lp(burst, 2000 + 6000 * bright)
    x[:N] = burst
    a = np.zeros(N + 2); a[0] = 1; a[N] = -decay / 2; a[N + 1] = -decay / 2
    y = lfilter([1], a, x)
    rel = np.ones(n); cut = int(SR * dur)
    if cut < n: rel[cut:] = np.exp(-np.arange(n - cut) / (SR * 0.03))
    return y * rel * vel

def bass(m, dur, vel=1.0):
    f = mtof(m); n = int(SR * (dur + 0.15)); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    y = np.tanh(1.6 * y) * env_exp(n, 0.5, 0.004)
    rel = np.ones(n); cut = int(SR * dur)
    if cut < n: rel[cut:] = np.exp(-np.arange(n - cut) / (SR * 0.04))
    return lp(y * rel, 900) * vel

def pad(ms, dur, vel=1.0):
    n = int(SR * (dur + 0.6)); t = np.arange(n) / SR; y = np.zeros(n)
    for m in ms:
        for d in (-0.08, 0.0, 0.08):
            f = mtof(m) * 2 ** (d / 12); ph = rng.uniform(0, 1)
            y += 2 * ((f * t + ph) % 1) - 1
    y = lp(y, 1400, 4)
    a = np.minimum(1, t / 0.35); r = np.ones(n); cut = int(SR * dur)
    r[cut:] = np.exp(-np.arange(n - cut) / (SR * 0.25))
    return y * a * r * vel / (len(ms) * 3)

def brass(ms, dur, vel=1.0):
    n = int(SR * (dur + 0.2)); t = np.arange(n) / SR; y = np.zeros(n)
    for m in ms:
        for d in (-0.06, 0.06):
            f = mtof(m) * 2 ** (d / 12); y += 2 * ((f * t) % 1) - 1
    cutoff = 800 + 3200 * np.exp(-t / 0.12)
    y = sum(lp(y * ((t >= s) & (t < s + 0.05)), c) for s, c in [(0, 0)] ) if False else y
    y = lp(y, 2600, 2) * (np.minimum(1, t / 0.015) * np.exp(-t / 0.45))
    r = np.ones(n); cut = int(SR * dur); r[cut:] = np.exp(-np.arange(n - cut) / (SR * 0.06))
    return y * r * vel / (len(ms) * 2)

def kick(vel=1.0):
    n = int(SR * 0.45); t = np.arange(n) / SR
    f = 45 + 85 * np.exp(-t / 0.035); ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * env_exp(n, 0.16, 0.001) + 0.3 * lp(rng.standard_normal(n), 4000) * env_exp(n, 0.004)
    return np.tanh(1.5 * y) * vel

def rim(vel=1.0):
    n = int(SR * 0.12)
    y = bp(rng.standard_normal(n), 1800, 6000) * env_exp(n, 0.025, 0.0005) + 0.6 * np.sin(2 * np.pi * 820 * np.arange(n) / SR) * env_exp(n, 0.012)
    return y * vel

def clap(vel=1.0):
    n = int(SR * 0.25); y = np.zeros(n)
    for k, d in enumerate((0, 0.009, 0.018, 0.028)):
        s = int(SR * d); m = n - s
        y[s:] += bp(rng.standard_normal(m), 900, 4500) * env_exp(m, 0.012 if k < 3 else 0.08, 0.0005)
    return y * vel

def shaker(vel=1.0):
    n = int(SR * 0.08)
    return hp(rng.standard_normal(n), 6000, 4) * env_exp(n, 0.018, 0.006) * vel

def conga(m, vel=1.0):
    n = int(SR * 0.35); t = np.arange(n) / SR
    f = mtof(m) * (1 + 0.25 * np.exp(-t / 0.01)); ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * env_exp(n, 0.11, 0.001) + 0.25 * bp(rng.standard_normal(n), 600, 3000) * env_exp(n, 0.008)
    return y * vel

def tom(m, vel=1.0):
    n = int(SR * 0.5); t = np.arange(n) / SR
    f = mtof(m) * (1 + 0.5 * np.exp(-t / 0.03)); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.tanh(1.4 * np.sin(ph) * env_exp(n, 0.22, 0.001)) * vel

# ---------------- composition ----------------
# 16 bars in F major. A: F F Bb C | Dm Bb Gm/C F   B: Bb C Am Dm | Gm C F C7
CH = {'F': [53, 57, 60], 'Bb': [58, 62, 65], 'C': [55, 60, 64], 'Dm': [50, 53, 57], 'Gm': [55, 58, 62], 'Am': [57, 60, 64], 'C7': [55, 58, 64]}
ROOT = {'F': 41, 'Bb': 46, 'C': 36, 'Dm': 38, 'Gm': 43, 'Am': 45, 'C7': 36}
BARS = [['F'], ['F'], ['Bb'], ['C'], ['Dm'], ['Bb'], ['Gm', 'C'], ['F'], ['Bb'], ['C'], ['Am'], ['Dm'], ['Gm'], ['C'], ['F'], ['C7']]
MEL = [  # (beat, length, midi) per bar
    [(0, .75, 72), (.75, .25, 69), (1, .5, 72), (1.5, 1, 77), (2.5, .5, 76), (3, 1, 72)],
    [(0, .5, 69), (.5, .5, 72), (1, .5, 74), (1.5, .5, 72), (2, 1.5, 69), (3.5, .5, 67)],
    [(0, .75, 65), (.75, .25, 67), (1, .5, 70), (1.5, 1, 74), (2.5, .5, 72), (3, .5, 70), (3.5, .5, 69)],
    [(0, .5, 67), (.5, .5, 70), (1, 1.5, 72), (2.5, .5, 76), (3, 1, 79)],
    [(0, .75, 77), (.75, .25, 76), (1, .5, 74), (1.5, 1, 69), (2.5, .5, 74), (3, 1, 77)],
    [(0, .5, 74), (.5, .5, 77), (1, .5, 77), (1.5, .5, 74), (2, 1.5, 70), (3.5, .5, 72)],
    [(0, .5, 74), (.5, .5, 70), (1, 1, 67), (2, .5, 76), (2.5, .5, 74), (3, .5, 72), (3.5, .5, 70)],
    [(0, .75, 69), (.75, .25, 67), (1, 1.5, 65), (3, .25, 72), (3.25, .25, 74), (3.5, .5, 76)],
    [(0, 1, 77), (1, .5, 74), (1.5, .5, 77), (2, 1, 79), (3, .5, 77), (3.5, .5, 74)],
    [(0, .75, 76), (.75, .25, 72), (1, .5, 67), (1.5, .5, 72), (2, 1.5, 76), (3.5, .5, 77)],
    [(0, .5, 76), (.5, .5, 72), (1, 1, 69), (2, .5, 72), (2.5, .5, 76), (3, 1, 81)],
    [(0, .75, 77), (.75, .25, 76), (1, 1, 74), (2, .5, 69), (2.5, .5, 74), (3, .5, 77), (3.5, .5, 81)],
    [(0, .5, 79), (.5, .5, 77), (1, .5, 74), (1.5, .5, 70), (2, 1, 67), (3, .5, 70), (3.5, .5, 74)],
    [(0, .5, 72), (.5, .5, 76), (1, 1, 79), (2, .5, 76), (2.5, .5, 72), (3, 1, 70)],
    [(0, .5, 69), (.5, .5, 72), (1, 1.5, 77), (2.5, .25, 76), (2.75, .25, 77), (3, 1, 81)],
    [(0, .5, 79), (.5, .5, 76), (1, .5, 72), (1.5, .5, 70), (2, 1, 67), (3, .5, 64), (3.5, .5, 67)],
]

def render(bpm, transpose, energy, name):
    beat = 60 / bpm; L_beats = 64; L = int(round(SR * beat * L_beats))
    cycles = 3; total = L * cycles + SR * 4
    bus = {k: np.zeros(total) for k in ('lead', 'mar', 'uke', 'bass', 'pad', 'drum', 'perc', 'brass')}
    pan = {'lead': 0.1, 'mar': -0.35, 'uke': 0.4, 'bass': 0.0, 'pad': 0.0, 'drum': 0.0, 'perc': -0.2, 'brass': 0.2}
    def put(b, sig, t_beats, cyc):
        s = int(round(SR * (t_beats * beat))) + cyc * L + int(rng.normal(0, SR * 0.003))
        s = max(0, s); e = min(total, s + len(sig)); bus[b][s:e] += sig[:e - s]
    sw = lambda x: x + (0.12 * 0.25 if abs((x * 4) % 2 - 1) < 1e-6 else 0)   # light 16th swing
    for cyc in range(cycles):
        for bi, chords in enumerate(BARS):
            b0 = bi * 4
            # chords split evenly across the bar
            for ci, cname in enumerate(chords):
                cl = 4 / len(chords); cs = b0 + ci * cl
                notes = [n + transpose for n in CH[cname]]
                put('pad', pad([n + 12 for n in notes], cl * beat, 0.9), cs, cyc)
                # ukulele skank on the offbeats
                for k in range(int(cl * 2)):
                    t0 = cs + k * 0.5 + 0.5 * (k % 2 == 0)
                    if t0 >= cs + cl: continue
                    for si, n in enumerate(sorted(notes) + [notes[0] + 12]):
                        put('uke', ks_pluck(n + 12, 0.16, 0.5 + 0.1 * rng.random(), 0.5), sw(t0) + si * 0.012 / beat, cyc)
                # bass groove
                r = ROOT[cname] + transpose
                pat = [(0, .75, 0), (.75, .25, 0), (1.5, .5, 7), (2, .75, 0), (3, .5, 12), (3.5, .5, 7)]
                for (bt, ln, iv) in pat:
                    if bt < cl: put('bass', bass(r + iv, ln * beat * 0.95, 0.9 if bt in (0, 2) else 0.7), cs + bt, cyc)
                # marimba broken chords
                arp = sorted(notes) + [notes[0] + 12]
                mpat = [1, 0, 1, 1, 0, 1, 1, 0] if energy < 2 else [1, 1, 1, 1, 1, 1, 1, 1]
                for k in range(int(cl * 2)):
                    if mpat[k % 8]: put('mar', marimba(arp[k % 4] + 12, 0.25 * beat * 2, 0.55 + 0.15 * (k % 2 == 0)), sw(cs + k * 0.5), cyc)
                if energy >= 2:
                    put('brass', brass([n + 12 for n in notes], 0.4 * beat, 0.9), cs, cyc)
                    put('brass', brass([n + 12 for n in notes], 0.25 * beat, 0.7), cs + 1.5, cyc)
            # lead melody (steel pan); in high energy a marimba doubles it an octave up
            for (bt, ln, m) in MEL[bi]:
                v = 0.8 + 0.2 * rng.random()
                put('lead', steelpan(m + transpose, ln * beat, v), sw(b0 + bt), cyc)
                if energy >= 1 and bi >= 8: put('mar', marimba(m + transpose + 12, ln * beat, 0.35), sw(b0 + bt), cyc)
            # drums
            for q in range(16):
                bt = b0 + q * 0.25
                acc = 1.0 if q % 4 == 2 else 0.55 if q % 2 else 0.4
                put('perc', shaker(acc * (1.1 if energy else 0.9)), sw(bt), cyc)
            kicks = [0, 1, 2, 3] if energy >= 1 else [0, 1.5, 2]
            for k in kicks: put('drum', kick(1.0 if k in (0, 2) else 0.8), b0 + k, cyc)
            for k in (1, 3): put('drum', rim(0.8) if energy == 0 else clap(0.9), b0 + k, cyc)
            for bt, m in [(0.75, 50), (1.5, 57), (2.75, 50), (3.25, 57), (3.75, 57)]:
                put('perc', conga(m, 0.7), sw(b0 + bt), cyc)
            if energy >= 2 and bi % 4 == 3:
                for k, m in enumerate([50, 47, 43, 40]): put('drum', tom(m, 0.8), b0 + 3 + k * 0.25, cyc)
    # balance buses by loudness, then mix to stereo with reverb
    target = {'lead': -17, 'mar': -24, 'uke': -26, 'bass': -20, 'pad': -29, 'drum': -19, 'perc': -24, 'brass': -21}
    def rms_db(x): r = np.sqrt(np.mean(x[L:2 * L] ** 2)) + 1e-12; return 20 * np.log10(r)
    left = np.zeros(total); right = np.zeros(total); revL = np.zeros(total); revR = np.zeros(total)
    send = {'lead': .32, 'mar': .3, 'uke': .2, 'bass': .03, 'pad': .4, 'drum': .08, 'perc': .15, 'brass': .25}
    for k, x in bus.items():
        if not np.any(x): continue
        g = 10 ** ((target[k] - rms_db(x)) / 20); x = x * g
        p = pan[k]; gl = np.cos((p + 1) * np.pi / 4); gr = np.sin((p + 1) * np.pi / 4)
        left += x * gl; right += x * gr; revL += x * send[k] * gl; revR += x * send[k] * gr
    # delay on the lead (dotted eighth, ping-pong)
    d = int(SR * beat * 0.75); lead = bus['lead'] * 10 ** ((target['lead'] - rms_db(bus['lead'])) / 20)
    for i, (a, side) in enumerate([(0.28, 1), (0.16, 0), (0.09, 1)]):
        sh = d * (i + 1); dl = np.zeros(total); dl[sh:] = lp(lead, 3500)[:total - sh] * a
        if side: right += dl
        else: left += dl
    n_ir = int(SR * 2.2); t = np.arange(n_ir) / SR
    irL = rng.standard_normal(n_ir) * np.exp(-t / 0.42); irR = rng.standard_normal(n_ir) * np.exp(-t / 0.42)
    irL = lp(hp(irL, 200), 6000); irR = lp(hp(irR, 200), 6000)
    irL /= np.sqrt(np.sum(irL ** 2)); irR /= np.sqrt(np.sum(irR ** 2))
    left += fftconvolve(revL, irL)[:total] * 0.9; right += fftconvolve(revR, irR)[:total] * 0.9
    # take the middle cycle: tails from the previous cycle are included, so the loop is seamless
    seg = np.stack([left[L:2 * L], right[L:2 * L]], axis=1)
    seg = hp(seg.T, 30).T
    peak = np.max(np.abs(seg)); seg = seg / peak * 1.6
    seg = np.tanh(seg) / np.tanh(1.6) * 0.89                  # gentle limiter, peak about -1 dBFS
    pre = int(SR * 0.5)
    out = np.concatenate([seg[-pre:], seg, seg[:pre]])        # pre/post roll so any decoder offset still loops cleanly
    pcm = (np.clip(out, -1, 1) * 32767).astype('<i2').tobytes()
    raw = f'/tmp/{name}.raw'
    with open(raw, 'wb') as fh: fh.write(pcm)
    os.makedirs('out', exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', raw, '-codec:a', 'libmp3lame', '-b:a', '160k', f'out/{name}.mp3'], check=True)
    rms = 20 * np.log10(np.sqrt(np.mean(seg ** 2)))
    print(name, f'{L / SR:.3f}s loop', f'rms {rms:.1f} dBFS', os.path.getsize(f'out/{name}.mp3'), 'bytes')
    return L / SR

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    lens = {}
    lens['base'] = render(100, 0, 0, 'music_base')
    lens['bonus'] = render(114, 2, 1, 'music_bonus')
    lens['banger'] = render(122, 4, 2, 'music_banger')
    import json; json.dump({k: {'loopStart': 0.5, 'loopEnd': 0.5 + v} for k, v in lens.items()}, open('out/music.json', 'w'), indent=1)
