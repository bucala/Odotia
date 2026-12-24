"""Pripraví ľudské postavy pre Odotiu z CC0 dát MakeHuman (npm balík ara3d-data).
Použitie: python3 -I tools/bake_humans.py <ara3d-data/assets> src/assets/humans
Výstup: humans.bin (tvary, kosti, výrazy) + textúry pleti, vlasov a obočia. Pri bežnom builde netreba spúšťať."""
import gzip, json, struct, sys, os, io
import numpy as np
from PIL import Image
A, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

def load(f):
    b = gzip.decompress(open(os.path.join(A, f), 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); r = {}
    dt = lambda a: np.dtype(a['type'].replace('Array', '').lower())
    o = 8 + n
    for a in h['arrays']: r[a['name']] = np.frombuffer(b, dt(a), a['length'], o + a['offset'])
    return h['meta'], r

M, B = load('base.pack'); TM, TT = load('targets.pack')
BASE = B['positions'].reshape(-1, 3).astype(float); NB = 13380
JV = M['joints']; BONES = {b['name']: b for b in M['bones']}; NAMES = [b['name'] for b in M['bones']]
def target(name):
    s, n, k = TM['targets'][name]; idx = np.cumsum(TT['idx'][s:s + n].astype(np.int64))
    d = np.zeros_like(BASE)
    if not n: return d
    for c, ax in enumerate('xyz'):
        v = (TT[ax + 'lo'][s:s + n].astype(np.int32) | (TT[ax + 'hi'][s:s + n].astype(np.int32) << 8)).astype(np.uint16).astype(np.int16)
        d[idx, c] = np.cumsum(v.astype(np.int64)).astype(np.int16) * k
    return d

def shape(g='male', age=0.0, muscle=0.5, weight=0.5, race=None, ideal=0.6, extra=()):
    P = BASE.copy(); ages = {'young': 1 - age, 'old': age}; race = race or {'caucasian': 1}
    mu = {'minmuscle': max(0, 1 - 2 * muscle), 'averagemuscle': 1 - abs(2 * muscle - 1), 'maxmuscle': max(0, 2 * muscle - 1)}
    we = {'minweight': max(0, 1 - 2 * weight), 'averageweight': 1 - abs(2 * weight - 1), 'maxweight': max(0, 2 * weight - 1)}
    def add(n, w):
        if abs(w) < 1e-4: return
        if n in TM['targets']: P.__iadd__(target(n) * w)
    for a, wa in ages.items():
        for r, wr in race.items(): add(f'macrodetails/{r}-{g}-{a}', wa * wr)
        for m, wm in mu.items():
            for w, ww in we.items():
                add(f'macrodetails/universal-{g}-{a}-{m}-{w}', wa * wm * ww); add(f'macrodetails/proportions/{g}-{a}-{m}-{w}-idealproportions', wa * wm * ww * ideal)
    for n, w in extra:
        for s in (('l-', 'r-') if n.split('/')[1].startswith('*') else ('',)):
            q = n.replace('*', s) if s else n; assert q in TM['targets'], q; P += target(q) * w
    return P

def rot_between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def axis_rot(ax, t):
    ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def half(R):  # polovica rotácie
    w, v = np.linalg.eig(R); ax = np.real(v[:, np.argmin(abs(w - 1))]); t = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)); H = axis_rot(ax, t); 
    if np.abs(H - R).sum() > np.abs(H.T - R).sum(): t = -t
    return axis_rot(ax, t / 2)
def aff(L, src, dst): m = np.eye(4); m[:3, :3] = L; m[:3, 3] = dst - L @ src; return m

MINE = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR']
def my_bone(n):
    s = n[-1] if n.endswith(('.L', '.R')) else ''; q = n.split('.')[0]
    if q in ('root', 'pelvis', 'spine05'): return 'hips'
    if q in ('spine04', 'spine03'): return 'spine'
    if q in ('spine02', 'spine01', 'breast'): return 'chest'
    if q.startswith('neck'): return 'neck'
    if q in ('clavicle', 'shoulder01'): return 'clav' + s
    if q.startswith('upperarm'): return 'arm' + s
    if q.startswith('lowerarm'): return 'fore' + s
    if q.startswith(('wrist', 'finger', 'metacarpal')): return 'hand' + s
    if q.startswith('upperleg'): return 'leg' + s
    if q.startswith('lowerleg'): return 'shin' + s
    if q.startswith(('foot', 'toe')): return 'foot' + s
    return 'head'
W_FULL = np.zeros((len(BASE), len(NAMES)), np.float32)
for i in range(len(BASE)): s, e = B['wOff'][i], B['wOff'][i + 1]; W_FULL[i, B['wBone'][s:e]] = B['wVal'][s:e]
W_FULL /= np.maximum(W_FULL.sum(1, keepdims=True), 1e-9)
W_MINE = np.zeros((len(BASE), len(MINE)), np.float32)
for k, n in enumerate(NAMES): W_MINE[:, MINE.index(my_bone(n))] += W_FULL[:, k]

def fit(P, s0=0.105, head=0.1, neckz=0.0, grip=('L', 'R')):
    """Prenesie tvar do kostry hry (ruky pozdĺž tela) a zovrie prsty."""
    J = lambda n: P[JV[n]].mean(0); H = lambda n: J(BONES[n]['head']); X = {}
    leg, nk = H('upperleg01.L')[1], H('neck01')[1]; ky = 0.58 / (nk - leg); sx = np.clip(0.2 / H('upperarm01.L')[0], 0.09, 0.125)
    torso = aff(np.diag([sx * 0.4 + s0 * 0.6, ky, s0]), np.array([0, leg, H('spine03')[2]]), np.array([0, 0.92, 0.0]))
    for n in NAMES: X[n] = torso
    hd = aff(np.eye(3) * head, np.array([0, 0, 0.0]), np.zeros(3)); chin = P[(B['regions'] == 0)][:, 1].max() * head; hd[1, 3] = 1.797 - chin; hd[2, 3] = 0.012 - head * (P[B['regions'] == 0][:, 2].max() + P[B['regions'] == 0][:, 2].min()) / 2 + 0.004
    for n in NAMES:
        if my_bone(n) == 'head': X[n] = hd
    a, b = torso @ np.append(H('neck01'), 1), hd @ np.append(H('head'), 1)
    for i, n in enumerate(['neck01', 'neck02', 'neck03']): X[n] = aff(np.eye(3) * head, H(n), (a + (b - a) * [0, 0.36, 0.72][i])[:3])
    for S, sg in (('.L', 1), ('.R', -1)):
        sh, el, wr = H('upperarm01' + S), H('lowerarm01' + S), H('wrist' + S); T = [np.array([sg * 0.2, 1.435, 0]), np.array([sg * 0.225, 1.16, 0]), np.array([sg * 0.236, 0.905, 0.01])]
        def seg(p0, p1, q0, q1, R=None):
            R = rot_between(p1 - p0, q1 - q0) if R is None else R; d = (p1 - p0) / np.linalg.norm(p1 - p0); k = np.linalg.norm(q1 - q0) / np.linalg.norm(p1 - p0); return aff(R @ (s0 * np.eye(3) + (k - s0) * np.outer(d, d)), p0, q0), R
        up, _ = seg(sh, el, T[0], T[1]); fo, Rf = seg(el, wr, T[1], T[2]); X['upperarm01' + S] = X['upperarm02' + S] = up; X['lowerarm01' + S] = fo
        d = H('finger3-1' + S) - wr; d /= np.linalg.norm(d); t = H('finger5-1' + S) - H('finger2-1' + S); t -= d * (t @ d); t /= np.linalg.norm(t); F = np.stack([d, t, np.cross(d, t)], 1)
        D, Tt = np.array([0, -1.0, 0]), np.array([0, 0, -1.0]); G = np.stack([D, Tt, np.cross(D, Tt)], 1); Rh = G @ F.T; hs = 0.099 if s0 < 0.1 else 0.104; hand = aff(Rh * hs, wr, T[2])
        dn = (wr - el) / np.linalg.norm(wr - el); k = np.linalg.norm(T[2] - T[1]) / np.linalg.norm(wr - el); Rm = Rf @ half(Rf.T @ Rh); mid = el * 0.4 + wr * 0.6; X['lowerarm02' + S] = aff(Rm @ (s0 * np.eye(3) + (k - s0) * np.outer(dn, dn)) , mid, (fo @ np.append(mid, 1))[:3])
        for n in NAMES:
            if my_bone(n) == 'hand' + S[1]: X[n] = hand
        cl = [70, 88, 55] if S[1] in grip else [22, 30, 18]
        for f in range(2, 6):
            par = hand
            for j in range(3):
                n = f'finger{f}-{j + 1}{S}'; q = np.eye(4); R = axis_rot(t, np.radians(cl[j] + (f - 2) * 3) * -sg); p = H(n); q[:3, :3] = R; q[:3, 3] = p - R @ p; par = par @ q; X[n] = par
        par = hand; c = 1 if S[1] in grip else 0.35; nrm = np.cross(d, t) * sg
        for j, (r1, r2) in enumerate([(35, 25), (25, 0), (30, 0)]):
            n = f'finger1-{j + 1}{S}'; p = H(n); td = (J(BONES[n]['tail']) - p); inward = -nrm if False else nrm
            R = axis_rot(np.cross(td, inward), np.radians(r1 * c)) @ axis_rot(d, np.radians(r2 * c) * sg); q = np.eye(4); q[:3, :3] = R; q[:3, 3] = p - R @ p; par = par @ q; X[n] = par
        hp, kn, an = H('upperleg01' + S), H('lowerleg01' + S), H('foot' + S); L = [np.array([sg * 0.1, 0.92, 0]), np.array([sg * 0.105, 0.5, 0.005]), np.array([sg * 0.105, 0.09, -0.005])]
        X['upperleg01' + S] = X['upperleg02' + S] = seg(hp, kn, L[0], L[1])[0]; X['lowerleg01' + S] = X['lowerleg02' + S] = seg(kn, an, L[1], L[2])[0]
        for n in NAMES:
            if my_bone(n) == 'foot' + S[1]: X[n] = aff(np.eye(3) * 0.108, an, L[2])
    MX = np.stack([X[n] for n in NAMES]); hom = np.concatenate([P, np.ones((len(P), 1))], 1)
    return np.einsum('vb,bij,vj->vi', W_FULL, MX[:, :3], hom), hd

# ---- topológia ------------------------------------------------------------
fv = B['faceVerts'].reshape(-1, 4); fu = B['faceUVs'].reshape(-1, 4); UV = B['uvs'].reshape(-1, 2); R = B['regions'].astype(int)
def region_face(f): return [R[i] for i in f]
ymax = BASE[:, 1]
keep = [k for k in range(len(fv)) if max(fv[k]) < NB and (all(R[i] in (0, 1, 6, 5) for i in fv[k]) or all(R[i] in (0, 1, 2, 4) and ymax[i] > 4.6 and abs(BASE[i, 0]) < 1.5 for i in fv[k]))]
# atlas pleti: hlava vľavo, ruky a hruď vpravo
def atlas_uv(u, v):
    x, y = u * 2048, (1 - v) * 2048
    if x > 1290 and 330 < y < 1770: return (x - 1290) / 758 * 540 / 1024, (y - 340) / 1420
    if y > 1620: return (545 + (x % 790) / 790 * 475) / 1024, ((0 if x < 790 else 215) + (y - 1620) / 420 * 210) / 1024
    return (545 + np.clip(x / 1560, 0, 1) * 475) / 1024, (440 + np.clip(y / 1100, 0, 1) * 560) / 1024
vmap = {}; HI = []; HIUV = []; tris = []
for k in keep:
    q = []
    for i, u in zip(fv[k], fu[k]):
        key = (int(i), int(u))
        if key not in vmap: vmap[key] = len(HI); HI.append(int(i)); HIUV.append(atlas_uv(*UV[u]))
        q.append(vmap[key])
    tris += [(q[0], q[1], q[2])] + ([(q[0], q[2], q[3])] if q[2] != q[3] else [])
HI = np.array(HI)
def atlas_tex(name, out):
    im = Image.open(os.path.join(A, 'textures', name)).convert('RGB'); a = Image.new('RGB', (1024, 1024))
    a.paste(im.crop((1290, 340, 2048, 1760)).resize((540, 1024), 3), (0, 0)); a.paste(im.crop((0, 1620, 790, 2040)).resize((475, 210), 3), (545, 0)); a.paste(im.crop((790, 1620, 1580, 2040)).resize((475, 210), 3), (545, 215)); a.paste(im.crop((0, 0, 1560, 1100)).resize((475, 560), 3), (545, 440)); a.save(os.path.join(OUT, out), quality=84, method=6)

def proxy(f):
    m, q = load('proxies/' + f + '.pack'); q = dict(q); q['refs'] = q['refs'].reshape(-1, 3); q['weights'] = q['weights'].reshape(-1, 3); q['offsets'] = q['offsets'].reshape(-1, 3); q['m'] = m; return q
def place(q, P): sc = [abs(P[a, i] - P[b, i]) / d for i, (a, b, d) in enumerate(q['m']['scale'])]; return (P[q['refs']] * q['weights'][..., None]).sum(1) + q['offsets'] * np.array(sc)
def topo(q):
    vm, vi, uv, tr, o = {}, [], [], [], 0; U = q['uvs'].reshape(-1, 2); four = len(q['faceVerts']) == 4 * len(q['faceSizes'])
    for n in q['faceSizes']:
        fc = []
        for j in range(n):
            key = (int(q['faceVerts'][o + j]), int(q['faceUVs'][o + j]))
            if key not in vm: vm[key] = len(vi); vi.append(key[0]); uv.append(U[key[1]])
            fc.append(vm[key])
        o += 4 if four else n; tr += [(fc[0], fc[j], fc[j + 1]) for j in range(1, n - 1)]
    return np.array(vi), np.array(uv), np.array(tr)
# telo pre odevy: hrubá sieť raz zjemnená (Catmull–Clark)
LOW = proxy('body_proxy741'); F = LOW['faceVerts'].reshape(-1, 4); n0 = LOW['m']['vertexCount']; edges = {}; 
for i, f in enumerate(F):
    for j in range(4): edges.setdefault(tuple(sorted((int(f[j]), int(f[(j + 1) % 4])))), []).append(i)
E = list(edges); eid = {e: n0 + len(F) + i for i, e in enumerate(E)}; nl = n0 + len(F) + len(E); SM = np.zeros((nl, n0), np.float32)
for i, f in enumerate(F): SM[n0 + i, f] = 0.25
for e in E:
    r = SM[eid[e]]; fs = edges[e]
    if len(fs) == 2: r[list(e)] += 0.25; r += (SM[n0 + fs[0]] + SM[n0 + fs[1]]) / 4
    else: r[list(e)] += 0.5
ve = [[] for _ in range(n0)]; vf = [[] for _ in range(n0)]
for e in E: ve[e[0]].append(e); ve[e[1]].append(e)
for i, f in enumerate(F):
    for v in f: vf[v].append(i)
for v in range(n0):
    bd = [e for e in ve[v] if len(edges[e]) == 1]
    if bd or not ve[v]: SM[v, v] = 1; continue
    n = len(ve[v]); q = sum(SM[n0 + i] for i in vf[v]) / len(vf[v]); r = np.zeros(n0, np.float32)
    for e in ve[v]: r[list(e)] += 0.5 / n
    SM[v] = (q + 2 * r) / n; SM[v, v] += (n - 3) / n
low_tr = []
for i, f in enumerate(F):
    for j in range(4):
        a, b, c, d = int(f[j]), eid[tuple(sorted((int(f[j]), int(f[(j + 1) % 4]))))], n0 + i, eid[tuple(sorted((int(f[j]), int(f[j - 1]))))]; low_tr += [(a, b, c), (a, c, d)]
WL0 = (W_MINE[LOW['refs']] * LOW['weights'][..., None]).sum(1); WL = SM @ WL0; RL = np.array([np.bincount(R[LOW['refs'][v]] % 10, minlength=10).argmax() for v in range(n0)]); RLs = np.array([RL[np.argmax(SM[i])] for i in range(nl)])

OUTB = io.BytesIO(); IDX = {}
def put(name, arr):
    while OUTB.tell() % 4: OUTB.write(b'\0')
    IDX[name] = [OUTB.tell(), arr.size, arr.dtype.name]; OUTB.write(arr.tobytes())
q16 = lambda P: np.clip(np.round(P / 2.2 * 32767), -32767, 32767).astype(np.int16)
def top4(W):
    W = np.maximum(W, 0); i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); return i.astype(np.uint8), np.round(w * 255).astype(np.uint8)
put('hi.uv', (np.array(HIUV) * 65535).clip(0, 65535).astype(np.uint16)); put('hi.idx', np.array(tris, np.uint16)); i4, w4 = top4(W_MINE[HI]); put('hi.si', i4); put('hi.sw', w4); put('hi.reg', R[HI].astype(np.uint8)); _, weld = np.unique(HI, return_inverse=True); put('hi.weld', weld.astype(np.uint16))
put('low.idx', np.array(low_tr, np.uint16)); i4, w4 = top4(WL); put('low.si', i4); put('low.sw', w4); put('low.reg', RLs.astype(np.uint8))
E0 = 'expression/units/caucasian/'
MORPH = {'blink': [('eye-left-closure', 1), ('eye-right-closure', 1)], 'open': [('mouth-open', 1)], 'smile': [('mouth-corner-puller', 1)], 'angry': [('eyebrows-left-down', 1), ('eyebrows-right-down', 1), ('mouth-compression', .5), ('nose-left-elevation', .5), ('nose-right-elevation', .5)], 'brow': [('eyebrows-left-up', 1), ('eyebrows-right-up', 1)]}
morphs = {}
for k, l in MORPH.items(): d = sum(target(E0 + n) * w for n, w in l) * 0.1; morphs[k] = d; put('morph.' + k, np.round(d[HI] * 20000).clip(-32767, 32767).astype(np.int16))

X = lambda n, w: (n, w)
face_m = [X('chin/chin-width-incr', .35), X('head/head-square', .3), X('eyebrows/eyebrows-trans-down', .5), X('forehead/forehead-nubian-incr', .2), X('neck/neck-scale-horiz-incr', .3)]
CH = {
 'belle': dict(g='female', age=0.13, muscle=0.4, weight=0.42, ideal=1, s0=0.093, hair='hair_culturalibre_hair_01', brow='eyebrows_eyebrow011', extra=[X('head/head-oval', .6), X('chin/chin-width-decr', .35), X('chin/chin-bones-decr', .3), X('mouth/mouth-upperlip-volume-incr', .4), X('mouth/mouth-lowerlip-volume-incr', .35), X('mouth/mouth-upperlip-height-incr', .35), X('mouth/mouth-cupidsbow-incr', .4), X('mouth/mouth-angles-up', .6), X('mouth/mouth-scale-horiz-decr', .2), X('nose/nose-scale-horiz-decr', .35), X('nose/nose-point-up', .2), X('nose/nose-width3-decr', .4), X('nose/nose-hump-decr', .35), X('nose/nose-volume-decr', .3), X('eyes/*eye-scale-incr', .34), X('eyes/*eye-corner2-up', .4), X('eyes/*eye-height2-incr', .15), X('eyebrows/eyebrows-trans-up', .5), X('eyebrows/eyebrows-angle-up', .35), X('eyebrows/eyebrows-trans-backward', .5), X('cheek/*cheek-bones-incr', .6), X('forehead/forehead-nubian-decr', .2), X('neck/neck-scale-horiz-decr', .45), X('neck/neck-scale-vert-incr', .2), X('torso/torso-scale-horiz-decr', .25), X('hip/hip-scale-horiz-incr', .4), X('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness', .45)]),
 'mestanka': dict(g='female', age=0.18, weight=0.55, ideal=.5, s0=0.1, hair='hair_long01', brow='eyebrows_eyebrow004', extra=[X('head/head-round', .5), X('nose/nose-scale-horiz-incr', .2)]),
 'neala': dict(g='female', age=0.0, muscle=0.4, weight=0.3, ideal=1, s0=0.097, hair='hair_long01', brow='eyebrows_eyebrow011', extra=[X('head/head-diamond', .5), X('eyes/*eye-scale-incr', .35), X('ears/*ear-shape-pointed', 1), X('ears/*ear-scale-vert-incr', .4)]),
 'zora': dict(g='female', age=0.3, muscle=0.75, weight=0.42, race={'african': .45, 'caucasian': .55}, ideal=.8, s0=0.101, hair='hair_braid01', brow='eyebrows_eyebrow002', extra=[X('cheek/*cheek-bones-incr', .5), X('chin/chin-width-incr', .2)]),
 'agata': dict(g='female', age=0.8, weight=0.68, ideal=.2, s0=0.104, hair='hair_elvs_reverse_french_braid_bun', brow='eyebrows_eyebrow005', extra=[X('head/head-round', .5), X('neck/neck-double-incr', .4)]),
 'mussuh': dict(age=0.72, muscle=0.62, weight=0.46, ideal=.6, hair='hair_long01', brow='eyebrows_eyebrow009', extra=[X('head/head-rectangular', .5), X('cheek/*cheek-volume-decr', .5), X('cheek/*cheek-bones-incr', .6), X('nose/nose-hump-incr', .35), X('nose/nose-scale-vert-incr', .3), X('eyebrows/eyebrows-trans-down', .7), X('eyes/*eye-bag-incr', .5), X('forehead/forehead-scale-vert-incr', .3)]),
 'oldrich': dict(age=0.95, weight=0.62, ideal=.2, hair='hair_short04', brow='eyebrows_eyebrow008', extra=[X('head/head-round', .4), X('nose/nose-volume-incr', .5)]),
 'kovac': dict(age=0.42, muscle=0.95, weight=0.66, ideal=.4, s0=0.11, hair='hair_short02', brow='eyebrows_eyebrow012', extra=face_m + [X('nose/nose-width2-incr', .5), X('head/head-square', .3)]),
 'mestan': dict(age=0.25, weight=0.5, ideal=.4, hair='hair_short03', brow='eyebrows_eyebrow001', extra=[X('head/head-oval', .3), X('nose/nose-scale-vert-incr', .3)]),
 'povstalec': dict(age=0.12, muscle=0.7, weight=0.45, ideal=.8, hair='hair_short01', brow='eyebrows_eyebrow003', extra=face_m),
 'vojak': dict(age=0.22, muscle=0.8, weight=0.5, ideal=.8, brow='eyebrows_eyebrow001', extra=face_m + [X('nose/nose-hump-incr', .4)]),
 'vargo': dict(age=0.45, muscle=0.95, weight=0.58, ideal=.7, s0=0.11, hair='hair_short04', brow='eyebrows_eyebrow012', extra=face_m + [X('head/head-square', .5), X('nose/nose-compression-compress', .4), X('chin/chin-prominent-incr', .4)]),
 'smilenus': dict(age=0.5, muscle=0.7, weight=0.42, ideal=.8, hair='hair_long01', brow='eyebrows_eyebrow007', extra=[X('head/head-triangular', .4), X('cheek/*cheek-bones-incr', .8), X('cheek/*cheek-volume-decr', .8), X('nose/nose-hump-incr', .6), X('nose/nose-point-down', .4), X('eyebrows/eyebrows-angle-down', .8), X('chin/chin-prominent-incr', .5), X('mouth/mouth-angles-down', .4)]),
 'bistusk': dict(age=0.75, muscle=0.7, weight=0.3, ideal=.7, brow='eyebrows_eyebrow012', extra=[X('head/head-triangular', .9), X('cheek/*cheek-bones-incr', 1), X('cheek/*cheek-volume-decr', 1), X('nose/nose-hump-incr', .8), X('nose/nose-point-down', .8), X('nose/nose-scale-vert-incr', .6), X('eyebrows/eyebrows-angle-down', 1), X('eyebrows/eyebrows-trans-forward', .8), X('chin/chin-prominent-incr', 1), X('ears/*ear-shape-pointed', 1), X('ears/*ear-scale-vert-incr', 1), X('ears/*ear-wing-incr', .5)]),
 'obor': dict(age=0.55, muscle=1, weight=0.7, ideal=.1, s0=0.122, head=0.102, hair='hair_long01', brow='eyebrows_eyebrow012', extra=[X('head/head-square', 1), X('chin/chin-width-incr', 1), X('chin/chin-prominent-incr', 1), X('eyebrows/eyebrows-trans-forward', 1), X('eyebrows/eyebrows-trans-down', 1), X('nose/nose-width2-incr', 1), X('nose/nose-volume-incr', 1), X('nose/nose-compression-compress', .6), X('forehead/forehead-trans-backward', .6), X('neck/neck-scale-horiz-incr', 1), X('cheek/*cheek-bones-incr', 1)]),
}
lash = proxy('eyelashes_eyelashes01'); lt = topo(lash); eyep = proxy('eyes_low-poly'); et = topo(eyep)
HAIRS = sorted({c['hair'] for c in CH.values() if c.get('hair')}); BROWS = sorted({c['brow'] for c in CH.values()}); hp = {h: proxy(h) for h in HAIRS}; ht = {h: topo(hp[h]) for h in HAIRS}; bp = {h: proxy(h) for h in BROWS}; bt = {h: topo(bp[h]) for h in BROWS}
EYES = ['blue', 'green', 'brown', 'grey']
# atlas 4×4 po 512 px: 0–8 vlasy, 9–11 obočie a riasy (po 8), 12 pramene fúzov, 13 oči (4)
cell = lambda k, uv, sx=1.0, sy=1.0, ox=0.0, oy=0.0: np.stack([(k % 4 + ox + (0.004 + uv[:, 0].clip(0, 1) * 0.992) * sx) / 4, (k // 4 + oy + (0.004 + (1 - uv[:, 1].clip(0, 1)) * 0.992) * sy) / 4], 1)
small = {n: (9 + i // 8, i % 8) for i, n in enumerate(BROWS + ['eyelashes_eyelashes01'])}
scell = lambda n, uv: cell(small[n][0], uv, .5, .25, (small[n][1] % 2) * .5, (small[n][1] // 2) * .25)
u16 = lambda a: (a * 65535).clip(0, 65535).astype(np.uint16)
def bake(id):
    c = dict(CH[id]); hair, brow = c.pop('hair', None), c.pop('brow'); s0, hs = c.pop('s0', 0.106), c.pop('head', 0.1); c['extra'] = [e for e in c['extra'] if e[1]]
    P = shape(**c); Q, hd = fit(P, s0, hs, grip=('R',)); to = lambda V: V @ hd[:3, :3].T + hd[:3, 3]; o = {}
    o['hi'] = q16(Q[HI]); o['low'] = q16(SM @ (Q[LOW['refs']] * LOW['weights'][..., None]).sum(1)); ey = place(eyep, P); l = ey[ey[:, 0] > 0]; ce = (l.max(0) + l.min(0)) / 2; rad = np.median(np.linalg.norm(l - ce, axis=1))
    o['eyes'] = q16(to(ey)[et[0]]); o['lash'] = q16(to(place(lash, P))[lt[0]]); o['brow'] = q16(to(place(bp[brow], P))[bt[brow][0]])
    if hair: o['hair'] = q16(to(place(hp[hair], P))[ht[hair][0]])
    return id, o, {'eye': [round(float(v), 5) for v in to(ce)], 'r': round(float(rad * hs), 5), 'hair': hair, 'brow': brow}

def atlas():
    at = Image.new('RGBA', (2048, 2048)); T = lambda n: Image.open(os.path.join(A, 'textures', n)).convert('RGBA')
    def bleed(im):  # farba pod priehľadnými okrajmi, aby mipmapy netmavli
        a = np.asarray(im).astype(float); m = a[..., 3:] > 20; c = (a[..., :3] * m).sum((0, 1)) / max(1, m.sum()); a[..., :3] = np.where(m, a[..., :3], c); return Image.fromarray(a.astype(np.uint8), 'RGBA')
    for i, h in enumerate(HAIRS): at.paste(bleed(T(h + '_dye.png').resize((512, 512), 3)), (i % 4 * 512, i // 4 * 512))
    for n, (k, j) in small.items():
        im = T(n + '.png').resize((256, 128), 3); a = np.asarray(im).copy(); a[..., :3] = 235; at.paste(Image.fromarray(a, 'RGBA'), (k % 4 * 512 + j % 2 * 256, k // 4 * 512 + j // 2 * 128))
    r = np.random.default_rng(4); st = np.zeros((512, 512, 4)); st[..., :3] = 120; yy = np.arange(512)
    for lane in range(4):
        for i in range(70):
            x0 = lane * 128 + 64 + r.normal() * 22; x1 = lane * 128 + 64 + (x0 - lane * 128 - 64) * r.uniform(.1, .7); ln = int(512 * r.uniform(.55, 1)); w = r.uniform(1.2, 3.2); v = r.uniform(130, 255); ph = r.uniform(0, 6); am = r.uniform(1, 7)
            for y in range(ln):
                t = y / ln; x = x0 + (x1 - x0) * t ** 1.5 + np.sin(t * 7 + ph) * am * t; hw = w * (1 - t) ** .5 + .4; a, b = int(max(lane * 128 + 2, x - hw)), int(min(lane * 128 + 126, x + hw + 1)); st[y, a:b, :3] = v * (.75 + .25 * np.sin(y * .06 + ph)); st[y, a:b, 3] = 255
    at.paste(Image.fromarray(st.astype(np.uint8), 'RGBA'), (0, 1536))
    for i, e in enumerate(EYES): at.paste(Image.alpha_composite(Image.new('RGBA', (256, 256), (170, 165, 160, 255)), T('eyes_' + e + '.png').resize((256, 256), 3)), (512 + i % 2 * 256, 1536 + i // 2 * 256))
    at.save(os.path.join(OUT, 'hair.webp'), quality=82, method=4, alpha_quality=80)
def skin(a): atlas_tex(*a)

if __name__ == '__main__':
    from multiprocessing import get_context
    with get_context('fork').Pool(4) as pool:
        jobs = [pool.apply_async(atlas)] + [pool.apply_async(skin, ((s + '.jpg', o + '.webp'),)) for s, o in [('skin_young_caucasian_female', 'skin_f'), ('skin_young_caucasian_male', 'skin_m'), ('skin_middleage_caucasian_male', 'skin_mm'), ('skin_old_caucasian_male', 'skin_mo'), ('skin_old_caucasian_female', 'skin_fo')]]
        res = pool.map(bake, list(CH), chunksize=1); [j.get() for j in jobs]
    info = {}
    for h in HAIRS: put(h + '.uv', u16(cell(HAIRS.index(h), ht[h][1]))); put(h + '.idx', ht[h][2].astype(np.uint16))
    for h in BROWS: put(h + '.uv', u16(scell(h, bt[h][1]))); put(h + '.idx', bt[h][2].astype(np.uint16))
    put('lash.uv', u16(scell('eyelashes_eyelashes01', lt[1]))); put('lash.idx', lt[2].astype(np.uint16)); put('eyes.uv', u16(cell(13, et[1], .5, .5))); put('eyes.idx', et[2].astype(np.uint16))
    put('lash.blink', np.round((morphs['blink'][lash['refs'][lt[0]]] * lash['weights'][lt[0]][..., None]).sum(1) * 20000).astype(np.int16))
    for id, o, inf in res: info[id] = inf; [put(id + '.' + k, v) for k, v in o.items()]
    h = json.dumps({'bones': MINE, 'index': IDX, 'chars': info}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    open(os.path.join(OUT, 'humans.bin'), 'wb').write(gzip.compress(struct.pack('<I', len(h)) + h + OUTB.getvalue(), 9)); print('hi', len(HI), len(tris), 'low', nl, len(low_tr))
