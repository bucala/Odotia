"""Rozstrihá nahovorené bloky na repliky podľa časov slov z ElevenLabs.
python strih.py repliky.json bloky.json priecinok_s_mp3 priecinok_na_wav

Postup: repliky jedného hlasu sa nahovoria spolu v bloku do 900 znakov (každá replika je samostatný odsek, pred ňou môže byť pokyn v hranatých zátvorkách). Pri dlhších blokoch ElevenLabs časy slov neposiela.
bloky.json: {"id": {"voice": "id hlasu", "prompt": "text bloku", "words": [{"text", "start", "end", "type"}]}}, nahrávka je id.mp3.
Vypíše repliky, ktorým nahrávka chýba alebo majú podozrivú dĺžku. Potom nasleduje zabal.py."""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf

RAW, SR = re.compile(r'\[[^\]]*\]\s*'), 44100
lines, blocks, src, out = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4]
cast = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'obsadenie.json')))
plain = lambda t: ' '.join(re.sub(r'[Kk]he(, khe)*!', '', RAW.sub('', t)).split())  # „Khe, khe!“ nahrá pokyn [coughs hard], v zadaní bloku preto chýba
want = {}
for l in lines: want.setdefault((cast['hlasy'][cast['postavy'][l['who']][0]], plain(l['text'])), []).append(l['k'])


def spoken(words):
    """Slová bez pokynov v hranatých zátvorkách."""
    tag = False
    for w in words:
        t = w['text']; tag = tag or t.startswith('[')
        if not tag and w.get('type', 'word') == 'word' and t.strip(): yield w
        if t.endswith(']'): tag = False


def quiet(x, lo, hi):
    """Stred najdlhšieho ticha medzi dvomi časmi, inak najtichšie miesto."""
    h = SR // 100; e = np.sqrt(np.add.reduceat(x ** 2, np.arange(0, len(x), h)) / h); a, b = int(lo * 100), max(int(lo * 100) + 1, int(hi * 100)); s = e[a:b] < max(.004, np.percentile(e, 90) * .05)
    best, run = (0, None), 0
    for i, v in enumerate([*s, False]):
        if v: run += 1; continue
        if run > best[0]: best = (run, a + i - run / 2)
        run = 0
    return int((best[1] if best[1] is not None else a + int(np.argmin(e[a:b]))) * h)


os.makedirs(out, exist_ok=True); have = set()
for g, b in blocks.items():
    text = [t for t in b['prompt'].split('\n\n') if RAW.sub('', t).strip()]; words = [w for w in b.get('words') or [] if w.get('type', 'word') == 'word' and w['text'].strip()]; at, i = [], 0
    if [w['text'] for w in words] != b['prompt'].split(): text = [RAW.sub('', t).strip() for t in text]; words = list(spoken(words))  # časy bez pokynov; inak patrí kašeľ či smiech z pokynu k replike
    for t in text:
        n = len(t.split()); part = words[i:i + n]; i += n
        if [w['text'] for w in part] != t.split(): print('NESEDIA SLOVÁ', g, t[:60]); at = None; break
        at.append((part[0]['start'], part[-1]['end']))
    if not at: continue
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{src}/{g}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4')
    cut = [0, *(quiet(x, p[1] - .15, q[0] + .12) for p, q in zip(at, at[1:])), len(x)]
    for t, a, z in zip(text, cut, cut[1:]):
        for k in want.get((b['voice'], plain(t)), []):
            sf.write(f'{out}/{k}.wav', x[a:z], SR); have.add(k); c = len(plain(t)) / max(.1, (z - a) / SR)
            if not 5 < c < 24: print(f'PODOZRIVÉ {c:.1f} znakov za sekundu', k, t[:80])
for l in lines:
    if l['k'] not in have and not os.path.exists(f"{out}/{l['k']}.wav"): print('CHÝBA', l['who'], l['text'])
print('hotové', len(have), 'z', len(lines))
