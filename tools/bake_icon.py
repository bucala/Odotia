"""Ikony hry z nápisu v hlavnom menu: celý nápis na plochu telefónu, začiatočné O na kartu prehliadača.
Spustenie: python3 tools/bake_icon.py (potrebuje Pillow)."""
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

logo = Image.open('src/assets/ui/logo.webp').convert('RGBA')
N = 1024


def shadow(im, blur, k):
    a = im.getchannel('A').filter(ImageFilter.GaussianBlur(blur)).point(lambda v: min(255, int(v * k)))
    out = Image.new('RGBA', im.size, (4, 5, 12, 0)); out.putalpha(a); return out


def back():
    """Hrad z hry, stmavený tak, aby nápis vynikol."""
    im = Image.open('docs/obrazky/hrad.jpg').convert('RGB'); h = round(im.height * 0.62); x = (im.width - h) // 2
    im = ImageEnhance.Brightness(im.crop((x, 0, x + h, h)).resize((N, N), Image.LANCZOS)).enhance(0.62)
    band = Image.new('L', (1, N)); band.putdata([int(200 * max(0, 1 - abs(y / N - 0.56) / 0.34) ** 0.7) for y in range(N)])
    im.paste(Image.new('RGB', (N, N), '#10131b'), (0, 0), band.resize((N, N))); return im.convert('RGBA')


def put(bg, art, w, y=0.5):
    art = art.resize((w, round(art.height * w / art.width)), Image.LANCZOS); pad = Image.new('RGBA', bg.size); pad.alpha_composite(art, ((N - w) // 2, round(N * y - art.height / 2)))
    bg.alpha_composite(shadow(pad, 14, 1.6)); bg.alpha_composite(pad); return bg


word = put(back(), logo.crop((40, 0, 1830, 684)), 950, 0.56)
for s in (512, 192, 180):
    word.convert('RGB').resize((s, s), Image.LANCZOS).save(f'public/ikona-{s}.png', optimize=True)

# O: bez časti písmena D, ktorá mu zasahuje do výrezu
o = logo.crop((40, 105, 520, 565)); m = Image.new('L', o.size, 0); ImageDraw.Draw(m).ellipse((-30, -40, 484, 470), fill=255)
o.putalpha(Image.composite(o.getchannel('A'), Image.new('L', o.size, 0), m))
face = Image.new('RGBA', (N, N)); ImageDraw.Draw(face).rounded_rectangle((0, 0, N - 1, N - 1), 200, fill='#171c2b')
put(face, o, 960).resize((48, 48), Image.LANCZOS).save('public/ikona-48.png', optimize=True)
