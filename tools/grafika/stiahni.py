"""Stiahne zdrojové povrchy a modely z Poly Haven (licencia CC0) do pracovného priečinka: python3 stiahni.py <priečinok>"""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
D = sys.argv[1]; C = json.load(open(os.path.join(os.path.dirname(__file__), 'zdroje.json')))
def get(url):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'game-build'}), timeout=90).read()
        except Exception as e:
            if i == 3: raise RuntimeError(f'{url}: {e}')
def save(url, path):
    if os.path.exists(path): return
    os.makedirs(os.path.dirname(path), exist_ok=True); b = get(url); open(path + '.t', 'wb').write(b); os.replace(path + '.t', path)
jobs = []
def files(k): return json.loads(get('https://api.polyhaven.com/files/' + k))
def surf(k):
    f = files(k)
    for m in ('Diffuse', 'nor_gl', 'arm', 'Displacement'):
        if m in f: jobs.append((f[m]['2k']['jpg']['url'], f'{D}/povrchy/{k}/{m}.jpg'))
def model(k):
    f = files(k); g = f['gltf']['2k']['gltf']; jobs.append((g['url'], f'{D}/modely/{k}/m.gltf'))
    for p, v in g['include'].items(): jobs.append((v['url'], f'{D}/modely/{k}/{p}'))
    if 'Alpha' in f: jobs.append((f['Alpha']['2k']['jpg' if 'jpg' in f['Alpha']['2k'] else 'png']['url'], f'{D}/modely/{k}/alpha.jpg'))
def twig(k):
    f = files(k)
    for m, v in f.items():
        if 'twig' in m.lower() and '2k' in v: jobs.append((v['2k'].get('jpg', v['2k'].get('png'))['url'], f'{D}/vetvy/{k}/{m}.jpg'))
with ThreadPoolExecutor(8) as p: list(p.map(surf, sorted({v['id'] for v in C['povrchy'].values()} | set(C['latky'].values())))); list(p.map(model, sorted({v.get("src", k) for k, v in C["modely"].items()} | {"grass_medium_01"}))); list(p.map(twig, C['vetvy']))
with ThreadPoolExecutor(10) as p: list(p.map(lambda j: save(*j), jobs))
print(len(jobs), 'súborov')
