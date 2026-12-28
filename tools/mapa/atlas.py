"""Rozreže dva hárky kreslených motívov (5 × 5, priehľadné pozadie) na atlasy pre mapu.
Použitie: python3 tools/mapa/atlas.py kraj.png znaky.png   Vyrobí src/assets/ui/mapa-*.webp a src/data/mapa/motivy.json."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

MENA = {'kraj': 'duby dub smreky smrek zasnezene mrtvy trstie dom chalupa rad kostol kovacna veza hrad zrucanina mlyn farma tabor kolova majak skala stit kopec lod jaskyna'.split(),
        'znaky': 'gadin mussuh belle pirri kral kon jednorozec drak netopier sova liska husi zajac jelen vlk obor zaba clnok had bosorka kometa mesiac ruzica kvety stuha'.split()}
SIRKA = {'kraj': 1200, 'znaky': 1000}; von = {}; tu = os.path.join(os.path.dirname(__file__), '..', '..', 'src')
for subor, meno in zip(sys.argv[1:3], MENA):
    im = Image.open(subor).convert('RGBA'); a = np.asarray(im)[:, :, 3] > 12; lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=3)); C = im.width / 5; diely = {}
    for i, (st, sl) in enumerate(zip(ndimage.center_of_mass(a, lab, range(1, n + 1)), ndimage.find_objects(lab)), 1):
        k = (min(4, int(st[0] // C)), min(4, int(st[1] // C))); diely.setdefault(k, []).append(i)
    kusy = []
    for (r, s), ids in sorted(diely.items()):
        m = np.isin(lab, ids) & a; ys, xs = np.where(m)
        if len(ys) < 400: continue
        box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); d = np.asarray(im).copy(); d[~m] = 0; kusy.append((MENA[meno][r * 5 + s], Image.fromarray(d).crop(box)))
    k = SIRKA[meno] / im.width; kusy = [(n, p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS)) for n, p in kusy]
    W = SIRKA[meno]; x = y = h = 0; miesto = []
    for n, p in sorted(kusy, key=lambda q: -q[1].height):
        if x + p.width > W: x, y, h = 0, y + h + 2, 0
        miesto.append((n, p, x, y)); x += p.width + 2; h = max(h, p.height)
    out = Image.new('RGBA', (W, y + h)); von[meno] = {}
    for n, p, x, y in miesto: out.paste(p, (x, y)); von[meno][n] = [x, y, p.width, p.height]
    f = os.path.join(tu, 'assets', 'ui', f'mapa-{meno}.webp'); out.save(f, quality=74, method=6); print(meno, len(miesto), out.size, os.path.getsize(f))
os.makedirs(os.path.join(tu, 'data', 'mapa'), exist_ok=True); json.dump(von, open(os.path.join(tu, 'data', 'mapa', 'motivy.json'), 'w'), separators=(',', ':'))
