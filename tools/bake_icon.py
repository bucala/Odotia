"""Ikony hry z dvoch obrázkov v tools/ikona: celý nápis na plochu telefónu, písmeno O na kartu prehliadača.
Spustenie: python3 tools/bake_icon.py (potrebuje Pillow)."""
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

L = Image.LANCZOS


def cut(file, x0, y0, x1, y1):
    """Výrez v pomerných súradniciach (0 až 1)."""
    im = Image.open(f'tools/ikona/{file}.webp').convert('RGB'); n = im.width
    return im.crop(tuple(round(v * n) for v in (x0, y0, x1, y1)))


word = cut('napis', .035, .055, .955, .975)
for s in (512, 192, 180):
    word.resize((s, s), L).filter(ImageFilter.UnsharpMask(1, 60, 2)).save(f'public/ikona-{s}.png', optimize=True)

# O: okolie stmavne, aby sa písmeno na karte veľkosti nechta nestratilo
o = cut('pismeno', .098, .098, .902, .902); n = o.width
ring = Image.new('L', o.size, 0); d = ImageDraw.Draw(ring)
d.ellipse([n * .05, n * .07, n * .95, n * .93], fill=255); d.ellipse([n * .25, n * .16, n * .75, n * .84], fill=0)
for x, y in ((.5, .08), (.5, .92), (.12, .5), (.88, .5)): d.polygon([(n * (x - .12), n * y), (n * x, n * (y - .12)), (n * (x + .12), n * y), (n * x, n * (y + .12))], fill=255)
ring = ring.filter(ImageFilter.GaussianBlur(n * .012))
face = Image.composite(ImageEnhance.Brightness(o).enhance(1.3), ImageEnhance.Brightness(o).enhance(.5), ring).resize((48, 48), L).filter(ImageFilter.UnsharpMask(.8, 80, 1)).convert('RGBA')
edge = Image.new('L', (384, 384), 0); ImageDraw.Draw(edge).rounded_rectangle((0, 0, 383, 383), 72, fill=255); face.putalpha(edge.resize((48, 48), L))
face.save('public/ikona-48.png', optimize=True)
