"""Vypočíta vzdialenú krajinu okolo kráľovstva a uloží ju ako panorámu pre oblohu (src/assets/krajina.jpg).

Terén vznikne z hrebeňového šumu, ktorý potom vymodeluje dážď (kvapková erózia). Kamera stojí uprostred a dookola
sa premietne do pásu. Do obrázka nejdú farby, ale vlastnosti povrchu, aby hra vedela krajinu nasvietiť podľa oblasti:
  horná polovica: R sklon doprava, G sklon nahor, B zatienenie (pod 0,12 je voda)
  dolná polovica: R vzdialenosť, G zem alebo obloha, B povrch (0 les, 0,25 lúka, 0,5 skala, 1 sneh)
Spustenie: python krajina.py ../../src/assets/krajina.jpg   (numpy, scipy, numba, Pillow; asi minúta)
"""
import sys
import numpy as np
from numba import njit, prange
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image

N, KM = 1536, 24000.0          # mriežka a šírka krajiny v metroch
W, H = 8192, 1024              # dvojnásobok výsledku, potom sa zmenší
LO, HI = -0.14, 0.44           # tangens uhla spodku a vrchu pásu
OKO = 150.0
rng = np.random.default_rng(12)

def sum_(n, f, seed):
    """Hladký šum s frekvenciou f na celú mapu."""
    k = int(np.ceil(f)) + 4; g = np.random.default_rng(seed).random((k, k)); q = np.linspace(0, f, n); i = q.astype(int); t = q - i; t = t * t * t * (t * (t * 6 - 15) + 10)
    a = g[i][:, i] * (1 - t) + g[i][:, i + 1] * t; b = g[i + 1][:, i] * (1 - t) + g[i + 1][:, i + 1] * t; return a * (1 - t[:, None]) + b * t[:, None]

def fbm(n, f, seed, okt, hreben=False, h=0.5):
    out, a, s, vaha = np.zeros((n, n)), 1.0, 0.0, 1.0
    for o in range(okt):
        v = sum_(n, f, seed + o * 17)
        if hreben: v = (1 - np.abs(v * 2 - 1)) ** 2; out += v * a * vaha; vaha = np.clip(v * 1.6, 0, 1)
        else: out += v * a
        s += a; a *= h; f *= 2.03
    return out / s

@njit(cache=True)
def dazd(h, kvapky, kroky, seed):
    """Kvapková erózia: voda steká, odnáša zem zo svahov a ukladá ju v údoliach."""
    np.random.seed(seed); n = h.shape[0]
    for _ in range(kvapky):
        x = np.random.random() * (n - 3) + 1; y = np.random.random() * (n - 3) + 1; dx = dy = 0.0; v, w, s = 1.0, 1.0, 0.0
        for _ in range(kroky):
            i, j = int(y), int(x); u, t = x - j, y - i; a, b, c, d = h[i, j], h[i, j + 1], h[i + 1, j], h[i + 1, j + 1]
            gx = (b - a) * (1 - t) + (d - c) * t; gy = (c - a) * (1 - u) + (d - b) * u; z = a * (1 - u) * (1 - t) + b * u * (1 - t) + c * (1 - u) * t + d * u * t
            dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92; l = (dx * dx + dy * dy) ** 0.5
            if l < 1e-9: break
            dx /= l; dy /= l; x += dx; y += dy
            if x < 1 or y < 1 or x > n - 3 or y > n - 3: break
            i2, j2 = int(y), int(x); u2, t2 = x - j2, y - i2; z2 = h[i2, j2] * (1 - u2) * (1 - t2) + h[i2, j2 + 1] * u2 * (1 - t2) + h[i2 + 1, j2] * (1 - u2) * t2 + h[i2 + 1, j2 + 1] * u2 * t2; e = z2 - z
            cap = max(-e, 0.01) * v * w * 5.0
            if s > cap or e > 0:
                q = min(e, s) if e > 0 else (s - cap) * 0.3; s -= q; k = 1.0
            else:
                q = -min((cap - s) * 0.3, -e); s -= q; k = 1.0
            h[i, j] += q * (1 - u) * (1 - t) * k; h[i, j + 1] += q * u * (1 - t) * k; h[i + 1, j] += q * (1 - u) * t * k; h[i + 1, j + 1] += q * u * t * k
            v = max(0.0, v * v - e * 0.12) ** 0.5; w *= 0.985
            if w < 0.02: break

@njit(cache=True)
def vz(a, y, x):
    n = a.shape[0]; x = min(max(x, 0.0), n - 1.001); y = min(max(y, 0.0), n - 1.001); i, j = int(y), int(x); u, t = x - j, y - i
    return (a[i, j] * (1 - u) + a[i, j + 1] * u) * (1 - t) + (a[i + 1, j] * (1 - u) + a[i + 1, j + 1] * u) * t

@njit(parallel=True, cache=True)
def pohlad(h, nx, ny, ao, mat, voda, W, H, bunka, lo, hi, oko):
    """Každý stĺpec obrázka je jeden smer: ide sa od kamery von a kreslí sa iba to, čo trčí nad bližším terénom."""
    out = np.zeros((H, W, 6), np.float32); n = h.shape[0]
    for c in prange(W):
        a = (c + 0.5) / W * 2 * np.pi - np.pi; ca, sa = np.cos(a), np.sin(a); r = 420.0; top = 0
        while r < n * bunka * 0.5 - 2 * bunka and top < H:
            x = n / 2 + ca * r / bunka; y = n / 2 + sa * r / bunka; z = vz(h, y, x); e = (z - oko) / r; p = int((e - lo) / (hi - lo) * H)
            if p > top:
                X, Y = vz(nx, y, x), vz(ny, y, x); l = (X * X + Y * Y + 1) ** 0.5; tn = (-sa * X + ca * Y) / l; up = 1 / l; A = vz(ao, y, x); M = vz(mat, y, x); V = vz(voda, y, x) > 0.5
                for q in range(top, min(p, H)): out[q, c, 0] = 0.0 if V else tn; out[q, c, 1] = 1.0 if V else up; out[q, c, 2] = 0.0 if V else A; out[q, c, 3] = r; out[q, c, 4] = 1.0; out[q, c, 5] = M
                top = p
            r += max(1.2, r * 0.00055)
        for q in range(top, H):
            if top > 0:
                for k in (0, 1, 2, 3, 5): out[q, c, k] = out[top - 1, c, k]
    return out

def hrad(o, a, veze, D, sirka):
    """Malý hrad na hrebeni: `veze` sú [posun, polšírka, výška, špica] v metroch, `D` vzdialenosť."""
    k = W / (2 * np.pi) / D; kv = H / (HI - LO) / D; c0 = int((a + np.pi) / (2 * np.pi) * W); okno = range(int(c0 - sirka * k), int(c0 + sirka * k) + 1); spod = min(np.count_nonzero(o[:, c % W, 4]) for c in okno)
    for p, w, v, s in veze:
        for c in range(int(c0 + (p - w) * k), int(c0 + (p + w) * k) + 1):
            u = (c - c0) / k - p; t = u / w; vys = v + (s * (1 - abs(t)) if s else (0 if int(abs(u) / 5) % 2 else 5))
            for q in range(max(0, spod - 12), min(H, int(spod + vys * kv))):
                strecha = s and q > spod + v * kv; o[q, c % W] = (t * (0.9 if not strecha else 0.7), 0.12 if not strecha else 0.5, 0.75 if not strecha else 0.45, D, 1.0, 0.56 if not strecha else 0.44)

def main(kam):
    g = np.linspace(-1, 1, N) * KM / 2; X, Y = np.meshgrid(g, g); X = X + (fbm(N, 7, 5, 4) - .5) * 2600; Y = Y + (fbm(N, 7, 55, 4) - .5) * 2600; R = np.hypot(X, Y); A = np.arctan2(Y, X)
    hreb = fbm(N, 9, 101, 7, True, 0.52); hreb = hreb / hreb.max(); obal = np.clip((R - 2300) / 3600, 0, 1); obal = obal * obal * (3 - 2 * obal) * (1 - 0.25 * np.clip((R - 8000) / 4000, 0, 1))
    smer = 0.62 + 0.38 * np.sin(A * 3 + 1.1) * 0.6 + 0.38 * np.sin(A * 5 + 4.0) * 0.4 + (fbm(N, 5, 77, 3) - .5) * 0.9
    predh = np.clip((R - 900) / 1700, 0, 1); h = 30 + (fbm(N, 26, 9, 5) - .42) * 420 * predh * (0.4 + 0.6 * np.clip(smer, 0, 1)) + hreb ** 1.35 * 2350 * obal * np.clip(smer, 0.22, 1.25)
    m = h / (KM / N); m = m.copy(); dazd(m, 1300000, 90, 3); h = (gaussian_filter(m, 1.0) * 0.75 + gaussian_filter(m, 3.0) * 0.25) * (KM / N)
    n2 = N * 2; b = KM / n2; h = zoom(h, 2, order=3)[:n2, :n2]; gy, gx = np.gradient(h, b); sk = np.hypot(gx, gy); skala = np.clip((sk - 0.45) / 0.5, 0, 1); drob = fbm(n2, 420, 300, 4, True) - 0.4
    h += drob * 30 * skala + (fbm(n2, 900, 400, 2) - .5) * 5; hladina = 26.0; voda = gaussian_filter((h < hladina).astype(np.float32), 1.2) > 0.5; h = np.where(voda, hladina, np.maximum(h, hladina)); gy, gx = np.gradient(h, b); sk = np.hypot(gx, gy)
    ao = np.zeros_like(h)
    for s, w in ((2, .25), (8, .35), (30, .4)): d = (h - gaussian_filter(h, s)) / (s * b); ao += w * np.clip(0.62 + d * 1.5, 0.05, 1)
    ao = np.clip(ao, 0.2, 1); sum1, sum2 = fbm(n2, 60, 500, 4), fbm(n2, 700, 600, 2)
    les = np.clip((760 + (sum1 - .5) * 900 - h) / 160, 0, 1) * np.clip((0.95 - sk) / 0.25, 0, 1); lucny = np.clip((sum1 - 0.5) * 9, 0, 1) * np.clip((420 - h) / 200, 0, 1) * np.clip((0.35 - sk) / 0.15, 0, 1)
    sneh = np.clip((h - 800 - (sum1 - .5) * 700) / 300, 0, 1) * np.clip((1.55 + (drob * 1.3) + np.clip((h - 1100) / 900, 0, 1) * 0.7 - gaussian_filter(sk, 1.2)) / 0.4, 0, 1); mat = 0.5 + 0.5 * sneh; mat = np.where(les > 0, mat * (1 - les) + 0.0 * les, mat); mat = mat * (1 - lucny) + 0.27 * lucny
    strom = les * (1 - lucny); ex, ey = np.gradient(sum2, b); nx = (-gx - ey * 26 * strom).astype(np.float32); ny = (-gy - ex * 26 * strom).astype(np.float32); ao = ao * (1 - strom * 0.45 * (1 - np.clip(sum2 * 1.5, 0, 1)))
    o = pohlad(h.astype(np.float32), nx, ny, ao.astype(np.float32), mat.astype(np.float32), voda.astype(np.float32), W, H, b, LO, HI, OKO)
    hrad(o, 2.05, [(-60, 9, 44, 30), (-34, 26, 26, 0), (0, 14, 74, 46), (34, 26, 24, 0), (58, 10, 52, 34)], 2300, 74); hrad(o, -0.62, [(-26, 8, 40, 26), (0, 26, 22, 0), (24, 9, 56, 36)], 2900, 40); hrad(o, -2.5, [(0, 9, 48, 26)], 1900, 12); hrad(o, 0.7, [(0, 8, 42, 0), (15, 12, 16, 9)], 2200, 24)
    o = o[::-1].reshape(H // 2, 2, W // 2, 2, 6).mean((1, 3)); dal = np.clip(np.log(np.maximum(o[..., 3], 420) / 420) / np.log(12000 / 420), 0, 1)
    zem = o[..., 4:5]; o2 = np.where(zem > .5, o, [0, .6, .6, 0, 0, .7]); dal = np.where(zem[..., 0] > 0, dal, .8)  # obloha má jednu hodnotu, aby bol obrázok menší
    o[..., :3] = np.where(zem > 0, o[..., :3], o2[..., :3]); o[..., 5] = np.where(zem[..., 0] > 0, o[..., 5], .7)
    hore = np.stack([o[..., 0] * .5 + .5, o[..., 1], o[..., 2]], -1); dole = np.stack([dal, o[..., 4], o[..., 5]], -1); im = (np.clip(np.concatenate([hore, dole]), 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(im).save(kam, quality=80, subsampling=0, optimize=True, progressive=True); print(im.shape, 'pokrytie', o[..., 4].mean())

main(sys.argv[1])
