"""Obrázky jedného modelu: obrazky.py <farba.jpg> <priehľadnosť|-> <cieľ bez prípony>"""
import os, sys
from PIL import Image
c, a, out = sys.argv[1:]
C = Image.open(c).convert('RGB'); N = Image.open(c.replace('_diff_', '_nor_gl_')).convert('RGB'); P = lambda k: c.replace('_diff_', f'_{k}_')
if os.path.exists(P('arm')): D = Image.open(P('arm')).convert('RGB')
else: G = lambda k, v: Image.open(P(k)).convert('L') if os.path.exists(P(k)) else Image.new('L', C.size, v); D = Image.merge('RGB', (G('ao', 255), G('rough' if os.path.exists(P('rough')) else 'roughness', 200), G('metal', 0)))
if a != '-': C.putalpha(Image.open(a).convert('L').resize(C.size))
for n in (512, 1024, 2048):
    for im, k, q in ((C, 'c', 80), (N, 'n', 82), (D, 'd', 76)):
        if (k == 'd' and n == 1024) or os.path.exists(f'{out}_{k}_{n}.webp') or n > im.width: continue # hotové obrázky neprepisuje; na nové ich treba najprv zmazať
        (im if im.width == n else im.resize((n, n), Image.LANCZOS)).save(f'{out}_{k}_{n}.webp', quality=q, method=6, exact=True)
