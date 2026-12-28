"""Zabalí nahrané zvuky (kroky, zvieratá, prostredie) do jedného súboru pre hru.
python zvuky.py priecinok_s_nahravkami ../../src/assets/zvuk
Nahrávky vznikli v ElevenLabs (Sound Effects); v zvuky.json je pri každom zvuku, z ktorého súboru a odkiaľ pokiaľ sa vystrihne."""
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf

raw, out = sys.argv[1], sys.argv[2]
new = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None  # iba tieto zvuky sa pridajú na koniec balíka, ostatné ostanú, ako sú
plan = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zvuky.json')))
SR = 32000


def load(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{raw}/{f}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'float32').copy()


def loud(x, w=1600):
    return np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same').max())


def mp3(x, flt, rate):
    with tempfile.TemporaryDirectory() as d:
        sf.write(f'{d}/a.wav', x, SR, subtype='FLOAT')
        subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{d}/a.wav', '-af', flt, '-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', f'{d}/b.mp3'], check=True)
        b = open(f'{d}/b.mp3', 'rb').read()
    return b + b'\0' * (-len(b) % 3)


blob, index = bytearray(), {'zvuky': {}, 'slucky': {}}
if new:
    blob, index = bytearray(open(f'{out}/zvuky.bin', 'rb').read()), json.load(open(f'{out}/zvuky.json')); assert not new & (set(index['zvuky']) | set(index['slucky'])), 'zvuk už v balíku je'
    plan = {k: {n: v for n, v in plan[k].items() if n in new} for k in ('zvuky', 'slucky')}
for name, p in plan['zvuky'].items():
    step = name.startswith('step') or name == 'kopyto'
    for f, a, b in p['z']:
        # kroky: krátky nábeh a orezané výšky, aby neklopali; ostatné nechajú doznieť
        x = load(f); x = x[max(0, int((a - .02) * SR)):int((b + (.06 if step else .15)) * SR)].copy()
        i, o = int(SR * (.008 if step else .012)), min(len(x) // 3, int(SR * (.05 if step else .12))); x[:i] *= np.linspace(0, 1, i) ** 2; x[-o:] *= np.linspace(1, 0, o) ** 2
        x *= p['v'] / loud(x); x = np.tanh(x * 1.0) if np.abs(x).max() > .95 else x
        m = mp3(x, f"highpass=f={p.get('od', 60)},lowpass=f={p.get('do', 10500)}", '40k')
        index['zvuky'].setdefault(name, []).append([len(blob), len(m), round(len(x) / SR * 1000)]); blob += m
for name, p in plan['slucky'].items():
    x = load(p['z']); x = x * (p['v'] / np.sqrt(np.mean(x ** 2))); x = np.tanh(x / .8) * .8
    m = mp3(x, f"highpass=f={p.get('od', 40)},lowpass=f={p.get('do', 9000)}", '40k'); index['slucky'][name] = [len(blob), len(m), round(len(x) / SR * 1000)]; blob += m
os.makedirs(out, exist_ok=True); open(f'{out}/zvuky.bin', 'wb').write(blob); json.dump(index, open(f'{out}/zvuky.json', 'w'), separators=(',', ':'))
print(sum(map(len, index['zvuky'].values())), 'zvukov,', len(index['slucky']), 'slučiek,', round(len(blob) / 1e6, 2), 'MB')
