"""Ikony hry z nápisu v hlavnom menu: celý nápis na plochu telefónu, začiatočné O na kartu prehliadača.
Spustenie: python3 tools/bake_icon.py (potrebuje Pillow)."""
import math, random
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

logo = Image.open('src/assets/ui/logo.webp').convert('RGBA')
N = 1024


def shadow(im, blur, k):
    a = im.getchannel('A').filter(ImageFilter.GaussianBlur(blur)).point(lambda v: min(255, int(v * k)))
    out = Image.new('RGBA', im.size, (4, 5, 12, 0)); out.putalpha(a); return out


def back():
    """Západ slnka za hradom: jemná kresba z niekoľkých plôch, aby na malej ikone vynikol nápis."""
    M = N * 2; mix = lambda a, b, t: tuple(round(p + (q - p) * t) for p, q in zip(a, b)); sky = [(0, (38, 30, 74)), (.26, (104, 52, 104)), (.46, (206, 92, 92)), (.62, (250, 164, 96)), (.74, (255, 214, 142)), (1, (255, 226, 160))]
    col = Image.new('RGB', (1, M)); 
    for y in range(M): t = y / M; k = next(i for i in range(1, len(sky)) if t <= sky[i][0]); a, b = sky[k - 1], sky[k]; col.putpixel((0, y), mix(a[1], b[1], (t - a[0]) / (b[0] - a[0])))
    im = col.resize((M, M)); X, Y = lambda v: v * M, lambda v: v * M
    def glow(x, y, r, c, blur, k=1): m = Image.new('L', (M // 4, M // 4)); ImageDraw.Draw(m).ellipse([(x - r) * M / 4, (y - r) * M / 4, (x + r) * M / 4, (y + r) * M / 4], fill=int(255 * k)); im.paste(Image.new('RGB', (M, M), c), (0, 0), m.filter(ImageFilter.GaussianBlur(blur * M / 4)).resize((M, M), Image.BICUBIC))
    glow(.5, .47, .30, (255, 178, 112), .10, .8); glow(.5, .47, .135, (255, 238, 196), .006); r = random.Random(4)
    for x, y, w, h in [(.16, .17, .20, .010), (.27, .195, .15, .007), (.80, .13, .22, .009), (.70, .158, .13, .006), (.88, .30, .16, .008), (.10, .33, .15, .007)]: glow_box = Image.new('L', (M, M)); ImageDraw.Draw(glow_box).ellipse([X(x - w), Y(y - h), X(x + w), Y(y + h)], fill=120); im.paste(Image.new('RGB', (M, M), (255, 190, 150)), (0, 0), glow_box.filter(ImageFilter.GaussianBlur(M * .004)))
    def ridge(base, amp, c, sd, n):
        q = random.Random(sd); P = [q.uniform(0, 6.28) for _ in range(n)]; f = lambda x: base - amp * sum((1 - abs(math.sin(x * 3.1 * 1.9 ** i + P[i]))) * .52 ** i for i in range(n)); pts = [(X(i / 240), Y(f(i / 240) + abs(i / 240 - .5) * -.10)) for i in range(241)]; ImageDraw.Draw(im).polygon(pts + [(M, M), (0, M)], fill=c)
    ridge(.66, .15, (196, 104, 112), 5, 5); ridge(.74, .15, (142, 72, 104), 11, 5)
    d = ImageDraw.Draw(im); C, L = (62, 36, 74), (255, 204, 120); R = lambda x0, y0, x1, y1, c=C: d.rectangle([X(x0), Y(y0), X(x1), Y(y1)], fill=c)
    def tower(x, w, top, cone, win=1):
        R(x - w, top, x + w, .80); R(x - w * 1.25, top, x + w * 1.25, top + .022)
        if cone: d.polygon([(X(x - w * 1.45), Y(top)), (X(x + w * 1.45), Y(top)), (X(x), Y(top - cone))], fill=(48, 28, 64)); d.line([(X(x), Y(top - cone)), (X(x), Y(top - cone - .022))], fill=(48, 28, 64), width=4); d.polygon([(X(x), Y(top - cone - .022)), (X(x + .026), Y(top - cone - .014)), (X(x), Y(top - cone - .006))], fill=(206, 74, 78))
        else: [R(x - w * 1.25 + i * w * .56, top - .016, x - w * 1.25 + i * w * .56 + w * .3, top) for i in range(5)]
        if win: d.rounded_rectangle([X(x - .006), Y(top + .05), X(x + .006), Y(top + .078)], M * .006, fill=L)
    def wall(x0, x1, y): R(x0, y, x1, .80); [R(x0 + i * .02, y - .013, x0 + i * .02 + .011, y) for i in range(int((x1 - x0) / .02))]
    tower(.5, .040, .215, .125); tower(.415, .027, .30, .095); tower(.585, .027, .285, .10); wall(.40, .60, .335); wall(.34, .66, .40); tower(.335, .030, .355, .10); tower(.665, .030, .37, .095); wall(.22, .78, .49); tower(.215, .034, .45, 0); tower(.785, .034, .45, 0)
    ridge(.92, .13, (44, 27, 60), 23, 5); ridge(1.02, .13, (26, 19, 42), 31, 5)
    im = im.resize((N, N), Image.LANCZOS); band = Image.new('L', (1, N)); band.putdata([int(150 * max(0, 1 - abs(y / N - .66) / .30) ** .8) for y in range(N)]); im.paste(Image.new('RGB', (N, N), (22, 16, 38)), (0, 0), band.resize((N, N))); return im.convert('RGBA')


def put(bg, art, w, y=0.5):
    art = art.resize((w, round(art.height * w / art.width)), Image.LANCZOS); pad = Image.new('RGBA', bg.size); pad.alpha_composite(art, ((N - w) // 2, round(N * y - art.height / 2)))
    bg.alpha_composite(shadow(pad, 14, 1.6)); bg.alpha_composite(pad); return bg


word = put(back(), logo.crop((40, 0, 1830, 684)), 960, 0.68)
for s in (512, 192, 180):
    word.convert('RGB').resize((s, s), Image.LANCZOS).save(f'public/ikona-{s}.png', optimize=True)

# O: bez časti písmena D, ktorá mu zasahuje do výrezu
o = logo.crop((40, 105, 520, 565)); m = Image.new('L', o.size, 0); ImageDraw.Draw(m).ellipse((-30, -40, 484, 470), fill=255)
o.putalpha(Image.composite(o.getchannel('A'), Image.new('L', o.size, 0), m))
face = Image.new('RGBA', (N, N)); ImageDraw.Draw(face).rounded_rectangle((0, 0, N - 1, N - 1), 200, fill='#171c2b')
put(face, o, 960).resize((48, 48), Image.LANCZOS).save('public/ikona-48.png', optimize=True)
