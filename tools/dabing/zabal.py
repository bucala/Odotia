"""Zabalí hotové nahrávky do balíčkov po najviac 260 kB; hra si sťahuje iba tie, ktoré práve treba.
python zabal.py repliky.json priecinok_s_wav ../../src/assets/voice
Každej postave jemne upraví výšku hlasu, duchom a démonom pridá ozvenu, vyrovná hlasitosť a uloží MP3 (hrá všade vrátane iOS)."""
import glob, json, os, subprocess, sys, tempfile
from multiprocessing import Pool
import numpy as np, soundfile as sf

lines, raw, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
cast = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'obsadenie.json')))['postavy']
FX = {'echo': ',aecho=0.9:0.75:70|150|260:0.32|0.2|0.12', 'dark': ',bass=g=5:f=130,aecho=0.9:0.8:45|110|190:0.35|0.24|0.15'}
FX['whisper'] = ',aecho=0.9:0.8:120|260:0.16|0.08'  # šeptá už sám hlas


RATE, BITS, CAP = 32000, '48k', 260_000


def one(l):
    x, sr = sf.read(f"{raw}/{l['k']}.wav", dtype='float32'); x = x.copy()
    loud = np.where(np.abs(x) > 0.012 * max(.3, np.abs(x).max()) / .5)[0]
    x = x[max(0, loud[0] - int(sr * .03)):loud[-1] + int(sr * .12)]
    _, pitch, *fx = cast[l['who']]
    i, o = int(sr * .008), int(sr * .03); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o)
    with tempfile.TemporaryDirectory() as d:
        sf.write(f'{d}/a.wav', x, sr)
        pad = ',apad=pad_dur=0.45' if fx else ''
        # detské a škriatkovské hlasy sú vyššie, tempo sa im však vráti takmer na pôvodné
        slow = f',atempo={pitch ** -.65:.3f}' if pitch > 1.1 else ''
        subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{d}/a.wav', '-af', f"asetrate={int(sr * pitch)},aresample={RATE}{slow},highpass=f=70{pad}{FX[fx[0]] if fx else ''}", '-ac', '1', f'{d}/b.wav'], check=True)
        y, r = sf.read(f'{d}/b.wav', dtype='float32')
        w = np.sqrt(np.convolve(y ** 2, np.ones(1600) / 1600, 'same')); rms = np.sqrt(np.mean(y[w > w.max() * .2] ** 2))
        y = np.tanh(y * (0.13 / rms) * 1.05) * .95
        sf.write(f'{d}/c.wav', y, r)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{d}/c.wav', '-c:a', 'libmp3lame', '-b:a', BITS, '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', f'{d}/d.mp3'], check=True)
        return l['k'], open(f'{d}/d.mp3', 'rb').read(), len(y) / r


if __name__ == '__main__':
    # --pridaj: hotové balíčky ostanú bajt po bajte rovnaké, nové repliky idú do ďalších; hráči tak nesťahujú celý dabing znova
    add = '--pridaj' in sys.argv; old = json.load(open(f'{out}/hlasy.json')) if add else {}; live = {l['k'] for l in lines}; old = {k: v for k, v in old.items() if k in live}
    with Pool(4) as pool: done = pool.map(one, [l for l in lines if l['k'] not in old], 8)
    # repliky idú v poradí príbehu, takže jeden rozhovor leží v jednom alebo dvoch balíčkoch
    keep = [bytearray(open(f, 'rb').read()) for f in sorted(glob.glob(f'{out}/hlasy/[0-9][0-9][0-9].bin'))] if add else []
    packs, index, total = [*keep, bytearray()], old, sum(v[3] for v in old.values()) / 1000
    for k, b, sec in done:
        if len(packs[-1]) + len(b) > CAP: packs.append(bytearray())
        index[k] = [len(packs) - 1, len(packs[-1]), len(b), round(sec * 1000)]; packs[-1] += b; total += sec
    os.makedirs(f'{out}/hlasy', exist_ok=True)
    for f in glob.glob(f'{out}/hlasy/[0-9][0-9][0-9].bin'): os.remove(f)
    for i, p in enumerate(packs): open(f'{out}/hlasy/{i:03d}.bin', 'wb').write(p)
    json.dump(index, open(f'{out}/hlasy.json', 'w'), separators=(',', ':'))
    print(len(index), 'replík', round(total / 60, 1), 'min', len(packs), 'balíčkov', round(sum(map(len, packs)) / 1e6, 2), 'MB')
