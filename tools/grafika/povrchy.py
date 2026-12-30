"""Zabalí povrchy do hry: python3 povrchy.py <priečinok so zdrojmi>
Z každého povrchu vzniknú tri obrázky vo webp: _c farba, _n sklony (OpenGL), _d (R zatienenie, G drsnosť, B výška), v 512, 1024 a 2048 px (najvyššie pre ultra). S prepínačom --dopln vyrobí iba súbory, ktoré ešte chýbajú."""
import json, os, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, label
H = os.path.dirname(os.path.abspath(__file__)); S = sys.argv[1]; OUT = os.path.join(H, '../../src/assets/povrch'); C = json.load(open(f'{H}/zdroje.json'))
# Priemerné farby, na ktoré boli ladené odtiene stavieb v hre (lineárne).
TON = {"stone":[.1912,.1674,.1412],"wood":[.1035,.0453,.0157],"plaster":[.4797,.4036,.2832],"roof":[.0783,.0239,.012],"slate":[.0336,.042,.0621],"cobble":[.1659,.1377,.1074],"grass":[.0505,.0595,.0099],"dirt":[.1192,.0698,.0319],"trail":[.125,.094,.06],"rock":[.1754,.1487,.1253],"snow":[.6209,.6714,.7514],"basalt":[.0382,.026,.0325],"bark":[.075,.045,.028],"sand":[.52,.345,.175],"sandstone":[.50,.375,.235]}
NEW = '--dopln' in sys.argv; skip = lambda f: NEW and os.path.exists(f)
lin = lambda a: (a / 255.0) ** 2.2
srgb = lambda a: (np.clip(a, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)
img = lambda p, m='RGB': np.asarray(Image.open(p).convert(m)).astype(np.float32)
def put(a, name, sizes, q):
    im = Image.fromarray(a)
    for n in sizes:
        if not skip(f'{OUT}/{name}_{n}.webp'): (im if im.width == n else im.resize((n, n), Image.LANCZOS)).save(f'{OUT}/{name}_{n}.webp', quality=q, method=6)
def surf(k):
    d = f"{S}/povrchy/{C['povrchy'][k]['id']}"; c = lin(img(d + '/Diffuse.jpg')); n = c.shape[0]; t = np.array(TON[k], np.float32)
    lum = c.mean(2); big = gaussian_filter(lum, n / 7, mode='wrap'); c = c * ((lum.mean() / big) ** .75)[..., None]                     # veľké škvrny by prezradili opakovanie
    c = c * (t / c.reshape(-1, 3).mean(0)) ** .9; c = c * (t.mean() / c.mean()); s = [512, 1024, 2048]
    put(srgb(c), k + '_c', s, 80); put(img(d + '/nor_gl.jpg').astype(np.uint8), k + '_n', s, 86)
    h = img(d + '/Displacement.jpg', 'L') if os.path.exists(d + '/Displacement.jpg') else lum * 255; lo, hi = np.percentile(h, [1, 99]); a = img(d + '/arm.jpg'); a[..., 2] = np.clip((h - lo) / max(1, hi - lo), 0, 1) * 255
    put(a.astype(np.uint8), k + '_d', s, 80); return k
def fill(rgb, a):
    """Farba okrajov sa rozleje do priehľadna, aby listy nemali tmavý lem."""
    i = distance_transform_edt(a < .5, return_distances=False, return_indices=True); return rgb[i[0], i[1]]
def crop(L, x0, y0, x1, y1): n = L[0].shape[0]; b = [int(v * n) for v in (x0, y0, x1, y1)]; return [m[b[1]:b[3], b[0]:b[2]] for m in L]
def whole(L):
    """Nechá iba najväčší súvislý trs, bez útržkov susedných listov."""
    m, k = label(L[1] > 60); n = np.bincount(m.ravel()); n[0] = 0; return [L[0], np.where(m == n.argmax(), L[1], 0), L[2]]
def save(name, rgb, a, nor, sizes, gain=None):
    im = Image.fromarray(np.dstack([rgb, a]).astype(np.uint8), 'RGBA'); nm = Image.fromarray(nor.astype(np.uint8))
    for n in sizes:
        if skip(f'{OUT}/{name}_n_{n}.webp'): continue
        im.resize((n, n), Image.LANCZOS).save(f'{OUT}/{name}_c_{n}.webp', quality=82, method=6, exact=True, alpha_quality=80); nm.resize((n, n), Image.LANCZOS).save(f'{OUT}/{name}_n_{n}.webp', quality=82, method=6)
def branch():
    """Vetva ihličnanu zložená zo skutočných smrekových vetvičiek pozdĺž stonky."""
    d = f'{S}/vetvy/fir_tree_01/'; L = [img(d + 'twig_diff.jpg'), img(d + 'twig_alpha.jpg', 'L'), img(d + 'twig_nor_gl.jpg')]; N = 2048
    box = [(.31, .40, .65, .78), (.63, .45, .96, .84), (.18, .04, .44, .32), (.65, .03, .95, .38), (.49, .25, .64, .41)]; T = [crop(L, *b) for b in box]
    C0, A0, N0 = np.zeros((N, N, 3), np.float32), np.zeros((N, N), np.float32), np.full((N, N, 3), (128, 128, 255), np.float32); r = np.random.default_rng(5)
    def stamp(t, x, y, ang, h, k):
        c, a, n = t; w = int(h * c.shape[1] / c.shape[0]); R = int(np.hypot(w, h)) + 4; W = 2 * R
        def rot(m, bg): cv = Image.new('RGB' if m.ndim == 3 else 'L', (W, W), bg); cv.paste(Image.fromarray(m.astype(np.uint8)).resize((w, h), Image.LANCZOS), (R - w // 2, R - h)); return np.asarray(cv.rotate(-ang, Image.BICUBIC, center=(R, R))).astype(np.float32)
        c, a, n = rot(fill(c, a / 255), (70, 90, 50)), rot(a, 0) / 255, rot(n, (128, 128, 255)); q = np.radians(ang); nx, ny = n[..., 0] - 128, n[..., 1] - 128; n = np.dstack([nx * np.cos(q) + ny * np.sin(q) + 128, -nx * np.sin(q) + ny * np.cos(q) + 128, n[..., 2]])
        X, Y = int(x) - R, int(y) - R; x0, y0, x1, y1 = max(0, X), max(0, Y), min(N, X + W), min(N, Y + W); s = (slice(y0 - Y, y1 - Y), slice(x0 - X, x1 - X)); D = (slice(y0, y1), slice(x0, x1)); m = np.clip(a[s] * 1.3, 0, 1)[..., None]
        C0[D] = C0[D] * (1 - m) + c[s] * k * m; N0[D] = N0[D] * (1 - m) + n[s] * m; A0[D] = np.maximum(A0[D], m[..., 0])
    for i in range(15):                                          # spodné vetvičky prvé, vrchné ich prekryjú
        t = i / 14; y = N * (.93 - t * .80)
        for s in (1, -1): stamp(T[int(r.integers(0, 4))], N * .5, y, s * (62 - t * 28 + r.uniform(-7, 7)), int(N * (.50 - t * .30) * r.uniform(.88, 1.08)), .72 + t * .35 + r.uniform(-.06, .06))
    for y in np.linspace(.98, .30, 9): stamp(T[int(r.integers(0, 2))], N * .5, N * y, r.uniform(-9, 9), int(N * .30), 1.0)
    yy = np.arange(N)
    for y in range(int(N * .12), N): w = 3 + 13 * (y / N) ** 1.5; x0, x1 = int(N / 2 - w), int(N / 2 + w); sh = 1 - np.abs(np.linspace(-1, 1, x1 - x0)) * .6; C0[y, x0:x1] = np.outer(sh, (62, 46, 32)); A0[y, x0:x1] = 1
    a = A0; rgb = lin(fill(C0, a)); m = rgb[a > .5].mean(0); rgb = srgb(rgb * (np.array([.030, .052, .020]) / m) ** .8); save('vetva', rgb, a * 255, fill(N0, a), [512, 1024, 2048])
def grass():
    """Trs trávy z fotografie; dva veľké trsy cez seba na šírku karty."""
    d = f'{S}/modely/grass_medium_01/'; L = [img(d + 'textures/grass_medium_01_diff_2k.jpg'), img(d + 'alpha.jpg', 'L'), img(d + 'textures/grass_medium_01_nor_gl_2k.jpg')]
    T = [crop(L, *b) for b in [(.20, .745, .48, .872), (.58, .75, .82, .848), (.25, .88, .49, .978), (.575, .87, .80, .978), (.02, .865, .20, .978)]]; T = [whole(t) for t in T]; W, Hh = 1024, 1024; C0, A0, N0 = np.zeros((Hh, W, 3), np.float32), np.zeros((Hh, W), np.float32), np.full((Hh, W, 3), (128, 128, 255), np.float32); r = np.random.default_rng(3)
    for i, (x, w, h) in enumerate([(.0, .62, .96), (.42, .58, .88), (.15, .66, .74), (.0, .5, .58), (.5, .5, .6), (.24, .52, .46)]):
        c, a, n = T[i % 5]; sz = (int(w * W), int(h * Hh)); f = lambda m: np.asarray(Image.fromarray(m.astype(np.uint8)).resize(sz, Image.LANCZOS)).astype(np.float32); c, a, n = f(fill(c, a / 255)), f(a) / 255, f(n); D = (slice(Hh - sz[1], Hh), slice(int(x * W), int(x * W) + sz[0])); m = np.clip(a * 1.25, 0, 1)[..., None]; C0[D] = C0[D] * (1 - m) + c * (.8 + i * .06) * m; N0[D] = N0[D] * (1 - m) + n * m; A0[D] = np.maximum(A0[D], m[..., 0])
    A0[:6] = 0; A0[:, :4] = 0; A0[:, -4:] = 0; rgb = lin(fill(C0, A0)); g = np.linspace(1.15, .35, Hh)[:, None, None]; m = rgb[A0 > .5].mean(0); rgb = srgb(rgb * (np.array([.085, .105, .028]) / m) ** .8 * g); save('trava', rgb, A0 * 255, fill(N0, A0), [512, 1024])
def steel():
    """Kovaná platňa: plytké stopy kladiva, zrno, jamky a jemné škrabance. Všetko nadväzuje cez okraj."""
    r = np.random.default_rng(21); G = lambda s: (lambda m: m / m.std())(gaussian_filter(r.standard_normal((512, 512)), s, mode='wrap')); h = G(26) * 9 + G(9) * 5 + G(1.1) * 4; pit = G(2.2); h -= np.clip(pit - 2.1, 0, 1) * 46
    im = np.zeros((512, 512)); 
    for _ in range(420):
        x, y, a, n, k = r.uniform(0, 512), r.uniform(0, 512), r.normal(.5, .5) if r.random() < .7 else r.uniform(0, 3.14), int(r.uniform(12, 110)), r.uniform(6, 26); t = np.arange(n * 2) / 2; im[(y + np.sin(a) * t).astype(int) % 512, (x + np.cos(a) * t).astype(int) % 512] = k * np.sin(np.linspace(0, 3.14, n * 2))
    h = np.clip(150 + h - gaussian_filter(im, .55, mode='wrap') * 1.6, 0, 255); return np.dstack([h, np.clip(128 + G(14) * 30, 0, 255), h])
def fur():
    """Srsť: husté pramene v smere nadol, zvlnené a pozliepané do chumáčov."""
    r = np.random.default_rng(8); N = 512; Y, X = np.mgrid[0:N, 0:N].astype(np.float32); w = gaussian_filter(r.standard_normal((N, N)), 34, mode='wrap'); w = w / w.std() * 9; base = r.standard_normal((N, N)); s = np.zeros((N, N))
    for sg, k in ((.7, 1), (1.6, 1.3), (4, 1.2)): q = gaussian_filter(base, (sg * 14, sg), mode='wrap'); s += q / q.std() * k
    s = s[Y.astype(int), (X + w).astype(int) % N]; s = s / s.std(); h = np.clip(128 + s * 44, 0, 255); return np.dstack([h, h, h])
OWN = {'steel': steel, 'fur': fur}
def cloths():
    """Detail výstroje postáv: 6 vrstiev 512 px pod sebou; R výška, G jemné škvrny."""
    out = []
    for k in ('cloth', 'leather', 'steel', 'fur', 'wood', 'wool'):
        d = f"{S}/povrchy/{C['latky'][k]}"; h = img(d + '/Displacement.jpg', 'L') if os.path.exists(d + '/Displacement.jpg') else img(d + '/Diffuse.jpg', 'L'); l = img(d + '/Diffuse.jpg', 'L')
        def norm(m): m = np.asarray(Image.fromarray(np.clip(m, 0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)).astype(np.float32); m = m - gaussian_filter(m, 60, mode='wrap'); return np.clip(128 + m / (m.std() * 3 + 1e-3) * 127, 0, 255) # celý obrázok, výrez by nenadväzoval
        if k in OWN: out.append(OWN[k]()); continue
        H1, L1 = norm(h), norm(l); out.append(np.dstack([H1 * .6 + L1 * .4, L1, H1]))
    Image.fromarray(np.vstack(out).astype(np.uint8)).save(f'{OUT}/latky.webp', quality=88, method=6)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    only = [a for a in sys.argv[2:] if a != '--dopln']
    with ProcessPoolExecutor(4) as p: J = [p.submit(surf, k) for k in TON if not only or k in only] + [p.submit(f) for f in (branch, grass, cloths) if not only or f.__name__ in only]; [j.result() for j in J]
    print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'kB')
