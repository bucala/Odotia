#!/usr/bin/env python3
"""Vykuje logo a diely rozhrania: kresba tvarov -> výškový reliéf -> nasvietená oceľ, zlato, kameň a drahokamy.
Použitie: python3 tools/bake_ui.py src/assets/ui [názov…]   (treba numpy, scipy, pillow)"""
import re, sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

def flat(d):
    out, cur, p, st = [], [], (0, 0), (0, 0)
    for c, a in re.findall(r'([MLHVCQZ])([^MLHVCQZ]*)', d):
        n = [float(x) for x in re.findall(r'-?\d*\.?\d+', a)]
        if c == 'M': cur = [(n[0], n[1])]; out.append(cur); p = st = cur[0]; n = n[2:]; c = 'L'
        if c == 'L':
            for i in range(0, len(n), 2): p = (n[i], n[i + 1]); cur.append(p)
        elif c == 'H': p = (n[0], p[1]); cur.append(p)
        elif c == 'V': p = (p[0], n[0]); cur.append(p)
        elif c in 'CQ':
            k = 6 if c == 'C' else 4
            for i in range(0, len(n), k):
                q = [p] + [(n[i + j], n[i + j + 1]) for j in range(0, k, 2)]
                for t in np.linspace(0, 1, 40)[1:]:
                    w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3] if k == 6 else [(1 - t) ** 2, 2 * t * (1 - t), t * t]
                    cur.append((sum(a * b[0] for a, b in zip(w, q)), sum(a * b[1] for a, b in zip(w, q))))
                p = q[-1]
        elif c == 'Z': cur.append(st)
    return out
def ell(x, y, a, b): k = .5523; return f'M{x+a},{y} C{x+a},{y+b*k} {x+a*k},{y+b} {x},{y+b} C{x-a*k},{y+b} {x-a},{y+b*k} {x-a},{y} C{x-a},{y-b*k} {x-a*k},{y-b} {x},{y-b} C{x+a*k},{y-b} {x+a},{y-b*k} {x+a},{y} Z'
def star(x, y, w, h, q=.2): return f'M{x-w},{y} Q{x-w*q},{y-h*q} {x},{y-h} Q{x+w*q},{y-h*q} {x+w},{y} Q{x+w*q},{y+h*q} {x},{y+h} Q{x-w*q},{y+h*q} {x-w},{y} Z'
def rho(x, y, w, h): return f'M{x-w},{y} L{x},{y-h} L{x+w},{y} L{x},{y+h} Z'
def cut(x, y, w, h, c): return f'M{x+c},{y} L{x+w-c},{y} L{x+w},{y+c} L{x+w},{y+h-c} L{x+w-c},{y+h} L{x+c},{y+h} L{x},{y+h-c} L{x},{y+c} Z'
def spiral(x, y, r, a0, turns=1.6, d=1): return 'M' + ' L'.join(f'{x+np.cos(a0+d*t*6.283*turns)*r*(1-t)**.8:.2f},{y+np.sin(a0+d*t*6.283*turns)*r*(1-t)**.8:.2f}' for t in np.linspace(0, .93, 40))

rng = np.random.default_rng(7)
def noise(shape, cell, oct=4):
    out, amp, tot = np.zeros(shape, np.float32), 1., 0.
    for _ in range(oct):
        g = rng.random((int(shape[0] / cell) + 4, int(shape[1] / cell) + 4)).astype(np.float32); z = nd.zoom(g, cell, order=1 if cell > 40 else 3)[:shape[0], :shape[1]]
        out += z * amp; tot += amp; amp *= .55; cell = max(2, cell / 2)
        if cell <= 2: break
    return out / tot

class Forge:
    def __init__(s, x0, y0, w, h, k): s.o, s.k, s.H, s.W = (x0, y0), k, int(h * k), int(w * k); s.rgb = np.zeros((s.H, s.W, 3), np.float32); s.a = np.zeros((s.H, s.W), np.float32); s.n1 = noise((s.H, s.W), 34 * k / 2); s.n2 = noise((s.H, s.W), 7 * k / 2, 3); s.br = nd.gaussian_filter(rng.random((s.H, s.W)).astype(np.float32), (0.5, 9 * k / 2)); s.br = (s.br - s.br.mean()) / s.br.std()
    def mask(s, fills=(), strokes=()):
        """fills: cesty (párne/nepárne vyplnenie), strokes: (cesta, hrúbka, koncová hrúbka)."""
        im = np.zeros((s.H, s.W), bool); T = lambda p: ((p[0] - s.o[0]) * s.k, (p[1] - s.o[1]) * s.k)
        for d in fills:
            m = np.zeros_like(im)
            for poly in flat(d): i = Image.new('1', (s.W, s.H)); ImageDraw.Draw(i).polygon([T(p) for p in poly], fill=1); m ^= np.array(i)
            im |= m
        for d, w, *e in strokes:
            i = Image.new('1', (s.W, s.H)); D = ImageDraw.Draw(i); e = e[0] if e else w
            for poly in flat(d):
                L = np.cumsum([0] + [np.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(poly, poly[1:])]); tot = L[-1] or 1; n = int(tot * s.k / 1.2) + 2; t = np.linspace(0, tot, n); xs, ys = np.interp(t, L, [p[0] for p in poly]), np.interp(t, L, [p[1] for p in poly])
                for x, y, q in zip(xs, ys, t / tot): r = (w + (e - w) * q) * s.k / 2; X, Y = T((x, y)); D.ellipse([X - r, Y - r, X + r, Y + r], fill=1)
            im |= np.array(i)
        return im
    def grow(s, m, u): return nd.distance_transform_edt(~m) <= u * s.k
    def dist(s, m): return nd.distance_transform_edt(m).astype(np.float32) / s.k
    def light(s, h, bump=1.):
        g = nd.gaussian_filter(h * s.k, .7); gy, gx = np.gradient(g); gx *= bump; gy *= bump; l = np.sqrt(gx * gx + gy * gy + 1); return -gx / l, -gy / l, 1 / l
    def put(s, m, c, shadow=0, off=3):
        a = nd.gaussian_filter(m.astype(np.float32), .6)
        if shadow: q = nd.shift(nd.gaussian_filter(m.astype(np.float32), off * s.k * .8), (off * s.k, off * s.k * .35), order=1) * shadow; s.rgb *= (1 - q)[..., None]; s.a = np.maximum(s.a, np.clip(q * .8, 0, 1))
        s.rgb = s.rgb * (1 - a[..., None]) + c * a[..., None]; s.a = np.maximum(s.a, a)
    def env(s, nx, ny, nz, tint, dark, hi, warm):
        # odraz: studená obloha hore, tmavý pás obzoru, teplý odlesk zdola
        ry, rx = -2 * nz * ny, -2 * nz * nx; up = np.clip(ry * -1, -1, 1) * -1; L = np.clip(-nx * .45 - ny * .66 + nz * .6, 0, 1); sky = np.clip(.5 + .5 * up, 0, 1); band = np.exp(-((up + .18) / .2) ** 2); f = .16 + .75 * sky ** 1.6 + .5 * L ** 2 - .16 * band
        sp = np.clip(-nx * .36 - ny * .56 + nz * .74, 0, 1) ** 42; lo = np.clip(nx * .3 + ny * .8, 0, 1) ** 2
        return (np.array(dark) * (1 - f)[..., None] + np.array(tint) * f[..., None]) + np.array(hi) * sp[..., None] * .9 + np.array(warm) * lo[..., None] * .3
    def steel(s, m, bevel=12, engrave=None, tone=(.62, .70, .80), dark=(.05, .065, .10), shadow=0, flat=.0, bump=1.):
        d = s.dist(m); h = bevel * .62 * (1 - (1 - np.clip(d / bevel, 0, 1)) ** 1.25) + .5 * np.clip(d - bevel, 0, 9) * .18; h += (s.n1 - .5) * .9 + (s.n2 - .5) * .22
        if engrave is not None: e = nd.gaussian_filter(engrave.astype(np.float32), .5 * s.k); h -= e * 1.9
        n = s.light(h, bump); c = s.env(*n, tone, dark, (1, 1, 1), (.75, .48, .24)); c *= (1 + s.br * .045 + (s.n2 - .5) * .16)[..., None]; c *= (.55 + .45 * np.clip(d / 3.2, 0, 1))[..., None]; w = np.clip((s.n1 - .56) * 4, 0, 1)[..., None]; c = c * (1 - w * .28) + np.array([.23, .15, .10]) * w * .16
        if engrave is not None: c *= (1 - e * .42)[..., None]
        s.put(m, c, shadow); return s
    def gold(s, m, r=3.6, shadow=.75, tone=(.98, .74, .44), off=3, dull=1.):
        d = s.dist(m); q = np.clip(d / r, 0, 1); h = r * np.sqrt(np.clip(1 - (1 - q) ** 2, 0, 1)) + (s.n2 - .5) * .28; n = s.light(h); c = s.env(*n, np.array(tone) * dull, (.10, .05, .025), (1, .92, .72), (.9, .42, .16)); c *= (.72 + .5 * s.n1 + .3 * (s.n2 - .5))[..., None]; c *= (.5 + .5 * np.clip(d / 1.6, 0, 1))[..., None]; s.put(m, c, shadow, off); return s
    def gem(s, x, y, w, h, hue=(.10, .52, 1.), glow=.5):
        Y, X = np.mgrid[0:s.H, 0:s.W]; u = (X / s.k + s.o[0] - x) / w; v = (Y / s.k + s.o[1] - y) / h; l = np.abs(u) + np.abs(v); m = l < 1; f = np.where(v < 0, np.where(u < 0, 1.25, .8), np.where(u < 0, .5, .3)); t = l < .52; f = np.where(t, .95 - .55 * v - .3 * u, f); hue = np.array(hue); c = hue * f[..., None] * .95 + np.array([.55, .85, 1.]) * (np.clip(f - .75, 0, 1) ** 1.2)[..., None] * .9; c += np.exp(-(((u + .16) / .13) ** 2 + ((v + .24) / .1) ** 2))[..., None] * 1.1; c += np.exp(-(((u - .15) / .3) ** 2 + ((v - .42) / .22) ** 2))[..., None] * hue * .9; e = np.abs(l - .52) < .035; c[e] = c[e] * .6 + .35 * hue + .1; c[(l > .93) & m] *= .45
        if glow: g = np.exp(-np.clip(l, 0, 9) ** 2 * .55) * glow; s.rgb += hue * g[..., None] * .55
        a = nd.gaussian_filter(m.astype(np.float32), .6); s.rgb = s.rgb * (1 - a[..., None]) + c * a[..., None]; s.a = np.maximum(s.a, a); return s
    def stone(s, m, soft=0, base=(.115, .135, .165), warm=None):
        P = rng.random((46, 2)) * [s.W, s.H]; Y, X = np.mgrid[0:s.H:2, 0:s.W:2]; wob = (s.n1[::2, ::2] - .5) * 60 * s.k / 2; D = np.sort(np.stack([np.hypot(X + wob - p[0], (Y + wob - p[1]) * 1.15) for p in P]), 0)[:2]; cr = nd.zoom((D[1] - D[0]).astype(np.float32), 2, order=1)[:s.H, :s.W] / s.k; cr = np.pad(cr, ((0, s.H - cr.shape[0]), (0, s.W - cr.shape[1])), mode='edge'); line = np.exp(-(cr / 1.3) ** 2) * (s.n1 > .42)
        d = s.dist(m); h = (s.n1 - .5) * 7 + (s.n2 - .5) * .9 - line * 2.4 + 4 * np.clip(d / 5, 0, 1); n = s.light(h, 1.); c = s.env(*n, np.array(base) * 1.9, np.array(base) * .3, (.4, .45, .55), (.3, .16, .08)); c *= (1 - line * .6)[..., None]
        if warm is not None: c = c + warm
        if soft: a = np.clip(d / soft, 0, 1) ** .8; s.rgb = s.rgb * (1 - a[..., None]) + c * a[..., None]; s.a = np.maximum(s.a, a)
        else: s.put(m, c)
        return s
    def aura(s, d, w, color, power=.5):
        m = s.mask((), [(d, w, w * .3)]).astype(np.float32); g = nd.gaussian_filter(m, w * s.k * .5) * 1.1 + nd.gaussian_filter(m, w * s.k * 3) * 1.4; g = np.clip(g * power * (.35 + 1.1 * s.n1), 0, 1); s.rgb = s.rgb * (1 - g[..., None] * .5) + np.array(color) * g[..., None]; s.a = np.maximum(s.a, np.clip(g, 0, 1)); return s
    def save(s, path, scale, q=90):
        a = np.clip(s.a, 0, 1); c = np.clip(s.rgb, 0, None); c = np.where(c < .8, c, .8 + .2 * np.tanh((c - .8) / .35)); c = np.clip(c, 0, 1) ** (1 / 1.12); im = Image.fromarray((np.dstack([c, a]) * 255 + .5).astype(np.uint8), 'RGBA').convert('RGBa').resize((round(s.W * scale), round(s.H * scale)), Image.LANCZOS).convert('RGBA'); im.save(path, quality=q, alpha_quality=92, method=6); print(path, im.size, os.path.getsize(path) // 1024, 'kB')

# ---- logo ---------------------------------------------------------------------
O1 = 'M183,64 C258,60 311,122 311,196 C311,274 254,332 180,332 C108,332 52,276 52,200 C52,132 98,78 152,58 C166,53 178,49 188,44 C176,60 160,72 146,84 C122,104 108,146 108,196 C108,262 140,314 186,314 C230,314 256,262 256,196 C256,128 232,84 196,82 C176,81 164,94 166,108 C168,120 184,120 186,108 C194,122 180,136 164,132 C146,128 142,104 152,88 C160,74 170,66 183,64 Z'
D = 'M313,101 H405 C462,101 497,145 497,199 C497,253 462,297 405,297 H313 V288 L332,277 V121 L313,110 Z M371,122 V276 H396 C440,274 459,243 459,199 C459,155 440,123 396,122 Z'
O2 = ell(607, 199, 97, 101) + ' ' + ell(607, 199, 60, 85)
TT = 'M707,98 H866 L861,153 L851,153 C847,132 836,122 814,121 H805 V276 L824,288 V297 H747 V288 L766,276 V121 H757 C736,122 726,132 722,153 L712,153 Z'
II = 'M873,98 H948 V107 L931,119 V276 L948,288 V297 H873 V288 L891,276 V119 L873,107 Z'
A1 = 'M1002,68 H1080 L1079,80 L1165,307 L1188,318 V329 H1087 V318 L1111,307 L1036,92 L1002,79 Z'
A2 = 'M1046,98 L1061,142 L1010,277 L1026,288 V297 H953 V288 L974,277 Z'
A3 = 'M1004,234 C1030,224 1062,226 1084,210 L1100,222 C1082,234 1068,240 1057,256 C1046,242 1030,240 1000,248 Z'
def rail(y, up, x0, x1, cx=606):
    s = -1 if up else 1; Y = lambda v: y + s * v
    bar = f'M{x0},{Y(8)} L{x0+30},{Y(0)} H{x1-30} L{x1},{Y(9)} L{x1-17},{Y(-13)} H{x0+17} Z'
    st = []
    for k in (-1, 1):
        X = lambda v: cx + k * v
        st += [(f'M{X(190)},{Y(2)} C{X(150)},{Y(2)} {X(112)},{Y(14)} {X(84)},{Y(28)} C{X(56)},{Y(42)} {X(24)},{Y(34)} {X(26)},{Y(13)} C{X(28)},{Y(-3)} {X(54)},{Y(-3)} {X(54)},{Y(13)} C{X(54)},{Y(22)} {X(44)},{Y(23)} {X(42)},{Y(16)}', 5, 9), (f'M{X(180)},{Y(22)} C{X(168)},{Y(8)} {X(150)},{Y(4)} {X(120)},{Y(12)}', 2, 8), (f'M{X(110)},{Y(4)} C{X(92)},{Y(20)} {X(78)},{Y(22)} {X(64)},{Y(20)}', 3, 7)]
    return bar, st
def logo(out):
    f = Forge(-22, -36, 1246, 456, 3)
    for d, w, c, p in [('M20,330 C-10,200 60,60 200,40 C300,26 380,40 420,10', 5, (1, .48, .12), .55), ('M60,376 C200,400 300,350 330,250 C350,180 260,120 170,150', 3, (1, .55, .2), .45), ('M-5,250 C40,380 200,390 300,372', 4, (1, .42, .1), .6), ('M1210,120 C1230,260 1130,390 960,372', 5, (.55, .3, 1), .6), ('M820,20 C940,-30 1100,20 1160,90 C1210,150 1190,230 1120,280', 4, (.6, .36, 1), .55), ('M1050,20 C1160,60 1230,180 1170,300', 2.5, (.45, .5, 1), .45)]: f.aura(d, w, c, p)
    Y, X = np.mgrid[0:f.H, 0:f.W]; X = X / f.k + f.o[0]; Y = Y / f.k + f.o[1]; g = lambda x, y, r: np.exp(-(((X - x) / r) ** 2 + ((Y - y) / (r * .7)) ** 2)); warm = g(150, 220, 120)[..., None] * np.array([.20, .085, .03]) + g(620, 200, 200)[..., None] * np.array([.02, .045, .09]) + g(1020, 200, 120)[..., None] * np.array([.08, .035, .13])
    f.stone(f.mask(['M120,96 L268,70 L1000,66 L1100,120 L1120,300 L1010,330 L250,332 L120,310 Z']), soft=14, warm=warm)
    for up, y, a, b in ((True, 67, 268, 986), (False, 327, 258, 1032)):
        bar, st = rail(y, up, a, b); f.gold(f.mask([bar]), 7, .8, (.62, .49, .34)); f.gold(f.mask((), st), 4.4, .7, (.78, .60, .40), 2)
        cy = 32 if up else 362; f.gold(f.mask([star(606, cy, 36, 52, .26)]), 8, .8, (.80, .60, .38)); f.gem(606, cy, 17, 25)
    # kompas uprostred druhého O
    f.gold(f.mask([rho(607, 197, 19, 26) + ' ' + rho(607, 197, 11.5, 16.5), star(607, 160, 6, 24, .2), star(607, 234, 6, 24, .2), star(607, 197, 6, 8, .4)], [('M578,178 C586,176 592,180 596,186', 2, 5), ('M636,178 C628,176 622,180 618,186', 2, 5), ('M578,216 C586,218 592,214 596,208', 2, 5), ('M636,216 C628,218 622,214 618,208', 2, 5)]), 3, .8, (.92, .72, .46), 2)
    scroll = lambda x, y, k, j: [(spiral(x, y, 11, 1.57 * j, 1.5, k * j), 2.2, 1.6), (f'M{x+k*2},{y+j*11} C{x+k*15},{y+j*20} {x+k*3},{y+j*34} {x-k*5},{y+j*47}', 2, 1), (f'M{x-k*4},{y+j*14} C{x-k*12},{y+j*20} {x-k*12},{y+j*28} {x-k*6},{y+j*32}', 1.6, 1)]
    eng = f.mask((), scroll(80, 155, 1, -1) + scroll(80, 233, 1, 1) + scroll(284, 156, -1, -1) + scroll(284, 234, -1, 1) + [('M1062,112 C1078,122 1066,138 1080,150 C1092,160 1080,172 1094,184', 2, 1.4), (spiral(1071, 132, 7, 0, 1.4), 1.8, 1), (spiral(1086, 168, 7, 3, 1.4, -1), 1.8, 1), ('M1122,240 C1138,250 1124,266 1140,278 C1150,286 1142,296 1152,304', 2, 1.4), (spiral(1131, 262, 7, 0, 1.4), 1.8, 1), (spiral(1144, 290, 6, 3, 1.4, -1), 1.8, 1)])
    stars = [(67, 193, 60, 35, 17, 11), (283, 194, 42, 34, 15, 12), (351, 197, 24, 26, 9.5, 13.5), (478, 197, 26, 25, 9, 12.5), (530, 197, 26, 25, 9, 12.5), (685, 197, 26, 25, 9, 12.5), (785, 198, 27, 26, 9.5, 13.5), (911, 197, 27, 26, 9.5, 13.5), (1111, 213, 52, 33, 15, 11.5)]
    for grp in ([D, O2, TT, II], [O1], [A2, A3], [A1]):
        m = f.mask(grp); f.gold(f.grow(m, 5.6), 4.2, .85, (.93, .66, .40), 4); f.steel(m, 11 if grp[0] != D else 10, eng if grp[0] in (O1, A1) else None)
    for x, y, w, h, a, b in stars: f.gold(f.mask([star(x, y, w, h, .24)]), 5, .6, (.92, .68, .42), 2); f.steel(f.mask([star(x, y, w * .74, h * .74, .27)]), 5, tone=(.5, .56, .64)); f.gold(f.mask([rho(x, y, a + 3.4, b + 4.2)]), 3, .5, (.95, .72, .45), 1); f.gem(x, y, a, b)
    f.save(f'{out}/logo.webp', .5, 88)

# ---- diely rozhrania ------------------------------------------------------------
def frame9(out):  # rám panelu, 9 dielov
    f = Forge(0, 0, 240, 240, 4); f.gold(f.mask([cut(5, 5, 230, 230, 14) + ' ' + cut(21, 21, 198, 198, 9)]), 3, .7, (.86, .64, .40)); f.steel(f.mask([cut(8.5, 8.5, 223, 223, 13) + ' ' + cut(17.5, 17.5, 205, 205, 9.5)]), 4.5, tone=(.52, .58, .68))
    for x in (23, 217):
        for y in (23, 217):
            kx, ky = (1 if x < 99 else -1), (1 if y < 99 else -1); f.gold(f.mask([star(x, y, 22, 22, .3)], [(f'M{x+kx*14},{y} C{x+kx*32},{y+ky*2} {x+kx*40},{y+ky*14} {x+kx*30},{y+ky*17} C{x+kx*23},{y+ky*18} {x+kx*22},{y+ky*10} {x+kx*28},{y+ky*9}', 5, 2.4), (f'M{x},{y+ky*14} C{x+kx*2},{y+ky*32} {x+kx*14},{y+ky*40} {x+kx*17},{y+ky*30} C{x+kx*18},{y+ky*23} {x+kx*10},{y+ky*22} {x+kx*9},{y+ky*28}', 5, 2.4)]), 3.4, .7, (.9, .68, .42), 2); f.gem(x, y, 7.5, 10)
    f.save(f'{out}/frame.webp', .5)
def buttons(out):
    for name, tone, dk in (('btn', (.30, .35, .43), (.035, .045, .07)), ('btn-main', (.20, .42, .78), (.02, .05, .13)), ('btn-hot', (.34, .60, 1.), (.03, .09, .22))):
        f = Forge(0, 0, 360, 84, 4); sh = 'M24,8 H336 L354,42 L336,76 H24 L6,42 Z'; f.gold(f.mask([sh]), 4, .6, (.90, .67, .41)); f.steel(f.mask(['M27,13 H333 L348,42 L333,71 H27 L12,42 Z']), 8, tone=tone, dark=dk); f.gold(f.mask(['M35,20 H325 L336,42 L325,64 H35 L24,42 Z M36,21.6 L25.6,42 L36,62.4 H324 L334.4,42 L324,21.6 Z']), 1.2, 0, (.8, .62, .4))
        for x in (17, 343): f.gold(f.mask([star(x, 42, 17, 21, .28)]), 4, .6, (.92, .69, .43), 2); f.gem(x, 42, 6.5, 9.5)
        f.save(f'{out}/{name}.webp', .5)
def slots(out):
    for name, big in (('slot', 0), ('slot-super', 1)):
        f = Forge(0, 0, 128, 128, 5); f.gold(f.mask([cut(8, 8, 112, 112, 15) + ' ' + cut(22, 22, 84, 84, 9)]), 4, .7, (.98, .72, .40) if big else (.80, .60, .39)); f.steel(f.mask([cut(12, 12, 104, 104, 13) + ' ' + cut(18.5, 18.5, 91, 91, 10)]), 3.4, tone=(.95, .74, .42) if big else (.52, .59, .70), dark=(.2, .1, .04) if big else (.05, .065, .1))
        for x, y in ((64, 14), (64, 114), (14, 64), (114, 64)) if big else ((64, 14), (64, 114)): f.gold(f.mask([star(x, y, 13 if y != 64 else 13, 13, .3)]), 3, .6, (.95, .7, .43), 2); f.gem(x, y, 5.2, 6.6, (1., .45, .08) if big else (.1, .52, 1.))
        f.save(f'{out}/{name}.webp', .3)
def ring(out):
    f = Forge(0, 0, 360, 360, 3); c = lambda r: ell(180, 180, r, r); f.gold(f.mask([c(166) + ' ' + c(142)]), 4.5, .7, (.86, .64, .40)); f.steel(f.mask([c(161.5) + ' ' + c(147)]), 6, f.mask((), [(f'M{180+np.cos(a)*158},{180+np.sin(a)*158} L{180+np.cos(a)*151},{180+np.sin(a)*151}', 1.6) for a in np.linspace(0, 6.283, 72, False)]), (.52, .59, .70))
    for x, y, w, h in ((180, 24, 26, 24), (180, 336, 26, 24), (24, 180, 24, 26), (336, 180, 24, 26)): f.gold(f.mask([star(x, y, w, h, .27)]), 5, .7, (.92, .69, .43), 2); f.gem(x, y, 9, 11)
    f.save(f'{out}/ring.webp', .3333)
def portrait(out):
    f = Forge(0, 0, 200, 200, 4); f.gold(f.mask([cut(10, 10, 180, 180, 24) + ' ' + cut(28, 28, 144, 144, 15)]), 4.4, .7, (.90, .67, .41)); f.steel(f.mask([cut(14.5, 14.5, 171, 171, 22) + ' ' + cut(23.5, 23.5, 153, 153, 17)]), 4.6, tone=(.55, .62, .72))
    for x, y in ((100, 19), (19, 100), (181, 100)): f.gold(f.mask([star(x, y, 19, 19, .3)]), 4, .7, (.92, .69, .43), 2); f.gem(x, y, 7, 9)
    f.gold(f.mask([star(100, 176, 38, 26, .5)]), 5, .8, (.95, .7, .43)); f.steel(f.mask([star(100, 176, 30, 20, .5)]), 5, tone=(.14, .28, .52), dark=(.02, .04, .1)); f.save(f'{out}/portrait.webp', .3)
def bar(out):
    f = Forge(0, 0, 300, 40, 4); o = 'M12,5 H288 L297,20 L288,35 H12 L3,20 Z'; i = 'M15,11 V29 H285 V11 Z'; f.gold(f.mask([o + ' ' + i]), 3, .5, (.84, .63, .40)); f.steel(f.mask(['M13,7.4 H287 L294,20 L287,32.6 H13 L6,20 Z M13.6,9.6 V30.4 H286.4 V9.6 Z']), 1.4, tone=(.6, .66, .76)); f.gem(9, 20, 3.6, 5.6); f.gem(291, 20, 3.6, 5.6); f.save(f'{out}/bar.webp', .5)
def rails(out):
    f = Forge(216, -24, 780, 112, 3); b, st = rail(67, True, 230, 982); f.gold(f.mask([b]), 7, .7, (.72, .55, .37)); f.gold(f.mask((), st), 4.4, .7, (.86, .65, .42), 2); f.gold(f.mask([star(606, 32, 36, 50, .26)]), 8, .8, (.88, .66, .42)); f.gem(606, 32, 17, 24); f.save(f'{out}/rail.webp', .3333)
def gem(out):
    f = Forge(0, 0, 48, 64, 8); f.gold(f.mask([rho(24, 32, 19, 27)]), 4, .6, (.95, .72, .44), 2); f.gem(24, 32, 13, 19); f.save(f'{out}/gem.webp', .25)
def stone(out):
    f = Forge(0, 0, 320, 320, 2); f.stone(np.ones((f.H, f.W), bool), base=(.085, .10, .13)); c = f.rgb; n = 128; N = 512; w = np.linspace(0, 1, n)
    c = c.copy(); c[:n] = c[:n] * w[:, None, None] + c[N:N + n] * (1 - w)[:, None, None]; c = c[:N]; c[:, :n] = c[:, :n] * w[None, :, None] + c[:, N:N + n] * (1 - w)[None, :, None]; c = c[:, :N]
    Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(f'{out}/stone.webp', quality=74, method=6); print('stone', os.path.getsize(f'{out}/stone.webp') // 1024, 'kB')
ALL = dict(logo=logo, frame9=frame9, buttons=buttons, slots=slots, ring=ring, portrait=portrait, bar=bar, rails=rails, gem=gem, stone=stone)
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2:] or ALL: ALL[n](sys.argv[1])
