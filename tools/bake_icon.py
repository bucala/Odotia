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

# O: iba samotné písmeno na priehľadnom pozadí, na svetlej aj tmavej lište kariet
o = cut('pismeno', 0, 0, 1, 1); n = o.width; K = 2
ring = Image.new('L', (n * K, n * K), 0); d = ImageDraw.Draw(ring); T = lambda *p: [tuple(v * n * K for v in q) for q in p]
d.ellipse(T((.143, .148), (.857, .851)), fill=255); d.ellipse(T((.312, .207), (.688, .79)), fill=0)
for k in (0, 1):  # hroty s drahokamom: po stranách, hore a dole
    X, Y = (lambda v: 1 - v if k else v), (lambda v: 1 - v if k else v)
    d.polygon(T((X(.107), .502), (X(.15), .455), (X(.29), .455), (X(.342), .502), (X(.29), .55), (X(.15), .55)), fill=255)
    d.polygon(T((.5, Y(.064)), (.535, Y(.112)), (.565, Y(.13)), (.612, Y(.15)), (.6, Y(.18)), (.54, Y(.19)), (.5, Y(.242)), (.46, Y(.19)), (.4, Y(.18)), (.388, Y(.15)), (.435, Y(.13)), (.465, Y(.112))), fill=255)
face = ImageEnhance.Brightness(o).enhance(1.3).convert('RGBA'); face.putalpha(ring.resize(o.size, L)); face = face.crop(tuple(round(v * n) for v in (.06, .06, .94, .94)))
face = face.convert('RGBa').resize((48, 48), L).convert('RGBA'); a = face.getchannel('A'); face = face.convert('RGB').filter(ImageFilter.UnsharpMask(.8, 80, 1)).convert('RGBA'); face.putalpha(a)
face.save('public/ikona-48.png', optimize=True)
