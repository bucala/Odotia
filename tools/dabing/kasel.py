"""Zvuky z čistej syntézy. „Khe, khe!“ (kašeľ) a „Chrrr… pššš…“ (chrápanie) sa v replike nečítajú, vloží sa namiesto nich zvuk."""
import re
import numpy as np

KHE = re.compile(r'Khe(?:, khe)*!|(?:Chrrr… pššš…\s*)+', re.I)


def one(sr, rnd, k=1.):
    """Jedno kašľanie: výbuch vzduchu, chrapľavé hlasivky a doznievajúci dych, to všetko cez rezonancie úst."""
    n = int(sr * (.24 + .08 * k)); t = np.arange(n) / sr; noise = rnd.standard_normal(n)
    f0 = (215 - 260 * t) * (1 + .05 * np.convolve(rnd.standard_normal(n), np.ones(400) / 20, 'same')); saw = 2 * ((np.cumsum(f0) / sr) % 1) - 1
    voice = saw * np.exp(-((t - .06) / .055) ** 2) * (1 + .6 * np.sign(np.sin(t * 2 * np.pi * 61))); burst = noise * np.exp(-t / .022) * 2.2; breath = noise * (1 - np.exp(-t / .03)) * np.exp(-t / .085)
    x, y = voice * .9 + burst + breath * .8, np.zeros(n); F = np.fft.rfft(x, 2 * n); f = np.fft.rfftfreq(2 * n, 1 / sr)
    H = sum(a / (1 + ((f - c) / b) ** 2) for c, b, a in ((720, 130, 1.), (1350, 190, .75), (2700, 380, .4), (3900, 600, .16))); y = np.fft.irfft(F * H, 2 * n)[:n]
    y *= np.minimum(1, t / .004) * np.minimum(1, (t[-1] - t) / .03); return y / (np.abs(y).max() + 1e-9) * k


def cough(sr, times, seed=1):
    rnd = np.random.default_rng(seed); out = []
    for i in range(times): out += [one(sr, rnd, 1 - .16 * (i % 2)), np.zeros(int(sr * (.09 + .05 * rnd.random())))]
    return np.concatenate(out + [np.zeros(int(sr * .16))]).astype('float32') * .55


def snore(sr, times, seed=3):
    """Chrápanie: nádych rozkmitá mäkké podnebie (nízke pukanie), výdych iba zašumí medzi perami."""
    rnd = np.random.default_rng(seed); out = []
    for i in range(times):
        n = int(sr * 1.25); t = np.arange(n) / sr; f0 = 36 + 9 * np.sin(t * 2.4 + i) + 2 * np.convolve(rnd.standard_normal(n), np.ones(900) / 30, 'same'); ph = (np.cumsum(f0) / sr) % 1
        x = rnd.standard_normal(n) * np.exp(-ph * 5) + (np.exp(-ph * 14) - .07) * 2.2; F = np.fft.rfft(x, 2 * n); f = np.fft.rfftfreq(2 * n, 1 / sr)
        x = np.fft.irfft(F * sum(a / (1 + ((f - c) / b) ** 2) for c, b, a in ((240, 90, 1.), (620, 150, .7), (1250, 260, .3))), 2 * n)[:n] * np.sin(np.pi * np.minimum(1, t / 1.25)) ** .7
        m = int(sr * .95); u = np.arange(m) / sr; F = np.fft.rfft(rnd.standard_normal(m), 2 * m); f = np.fft.rfftfreq(2 * m, 1 / sr)
        y = np.fft.irfft(F * (1 / (1 + ((f - 2700) / 900) ** 2) + .4 / (1 + ((f - 900) / 300) ** 2)), 2 * m)[:m] * np.minimum(1, u / .07) * np.exp(-u / .33); out += [x / np.abs(x).max(), np.zeros(int(sr * .08)), y / np.abs(y).max() * .34, np.zeros(int(sr * .1))]
    return np.concatenate(out).astype('float32') * .6


def speak(text, sr_of, read):
    """Zloží repliku: vety prečíta `read(text)`, kašeľ medzi ne vloží. Vráti zvuk a frekvenciu."""
    parts, pos, seq = [], 0, []
    for m in KHE.finditer(text): seq += [text[pos:m.start()].strip(), m.group(0)]; pos = m.end()
    seq.append(text[pos:].strip()); sr = sr_of
    for s in seq:
        if not s: continue
        if KHE.fullmatch(s): parts.append(('k', s.lower().count('khe')) if 'khe' in s.lower() else ('c', s.lower().count('chrrr')))
        else: w, sr = read(s); parts.append(('w', np.asarray(w, 'float32')))
    return np.concatenate([cough(sr, v, len(text) + i) if k == 'k' else snore(sr, v) if k == 'c' else v for i, (k, v) in enumerate(parts)]), sr
