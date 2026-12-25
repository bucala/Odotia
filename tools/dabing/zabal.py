"""Zabalí hotové nahrávky do jedného súboru pre hru.
python zabal.py repliky.json priecinok_s_wav ../../src/assets/voice
Každej postave upraví výšku hlasu, duchom a démonom pridá ozvenu, vyrovná hlasitosť a uloží MP3 (hrá všade vrátane iOS)."""
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf

lines, raw, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
cast = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'obsadenie.json')))
FX = {'echo': ',aecho=0.9:0.75:70|150|260:0.32|0.2|0.12', 'dark': ',bass=g=5:f=130,aecho=0.9:0.8:45|110|190:0.35|0.24|0.15'}
blob, index, total = bytearray(), {}, 0
for l in lines:
    x, sr = sf.read(f"{raw}/{l['k']}.wav", dtype='float32')
    loud = np.where(np.abs(x) > 0.02)[0]
    x = x[max(0, loud[0] - int(sr * .03)):loud[-1] + int(sr * .12)]
    _, pitch, *fx = cast[l['who']]
    with tempfile.TemporaryDirectory() as d:
        sf.write(f'{d}/a.wav', x, sr)
        pad = ',apad=pad_dur=0.45' if fx else ''
        subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{d}/a.wav', '-af', f"asetrate={int(sr * pitch)},aresample=24000,highpass=f=70{pad}{FX[fx[0]] if fx else ''}", '-ac', '1', f'{d}/b.wav'], check=True)
        y, r = sf.read(f'{d}/b.wav', dtype='float32')
        w = np.sqrt(np.convolve(y ** 2, np.ones(1200) / 1200, 'same')); rms = np.sqrt(np.mean(y[w > w.max() * .2] ** 2))
        y = np.tanh(y * (0.13 / rms) * 1.05) * .95
        sf.write(f'{d}/c.wav', y, r)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{d}/c.wav', '-c:a', 'libmp3lame', '-b:a', '32k', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', f'{d}/d.mp3'], check=True)
        b = open(f'{d}/d.mp3', 'rb').read()
    b += b'\0' * (-len(b) % 3)  # násobok 3, aby sa dal vystrihnúť priamo z base64
    index[l['k']] = [len(blob), len(b), round(len(y) / r * 1000)]; blob += b; total += len(y) / r
os.makedirs(out, exist_ok=True)
open(f'{out}/hlasy.bin', 'wb').write(blob)
json.dump(index, open(f'{out}/hlasy.json', 'w'), separators=(',', ':'))
print(len(index), 'replík', round(total / 60, 1), 'min', round(len(blob) / 1e6, 2), 'MB')
