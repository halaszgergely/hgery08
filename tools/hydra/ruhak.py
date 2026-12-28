"""A Hydra karakter ruháinak festése: a ruhatextúra minden pontjához kiszámolja, hol van a testen (3D), és oda „varr”.
   Használat: python3 tools/hydra/ruhak.py MODELLMAPPA KIMENETI_MAPPA   → ruha-X.webp, test-X.webp"""
import sys, io, os, math
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__)); from glb import load
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True); CSAK = sys.argv[3:]
A, ab = load(SRC + '/HairSample_Female.vrm')
CT = {5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
def acc(i):
    a = A['accessors'][i]; v = A['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); n = NC[a['type']]
    return np.frombuffer(bytes(ab[o:o + a['count'] * n * np.dtype(CT[a['componentType']]).itemsize]), CT[a['componentType']]).reshape(-1, n)
def img(i): v = A['bufferViews'][A['images'][i]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(bytes(ab[o:o + v['byteLength']]))).convert('RGBA')
PR = A['meshes'][1]['primitives']; P = acc(PR[0]['attributes']['POSITION']); N = acc(PR[0]['attributes']['NORMAL']); UV = acc(PR[0]['attributes']['TEXCOORD_0'])
def tri(mat): return np.concatenate([acc(p['indices']).ravel() for p in PR if p['material'] == mat]).reshape(-1, 3)
def terkep(T, S):   # minden képponthoz: 3D hely + normál (a szigetek szélén kicsit túlfestve)
    pm = np.full((S, S, 6), np.nan, 'f4'); D = np.concatenate([P, N], 1)
    for t in T:
        q = UV[t] * S; x0, y0 = np.floor(q.min(0)).astype(int) - 2; x1, y1 = np.ceil(q.max(0)).astype(int) + 3; x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, S), min(y1, S)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); (ax, ay), (bx, by), (cx, cy) = q; d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-6: continue
        l0 = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d; l1 = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d; l2 = 1 - l0 - l1; e = 2.2 / max(1, math.sqrt(abs(d)))
        m = (l0 >= -e) & (l1 >= -e) & (l2 >= -e); bent = (l0 >= 0) & (l1 >= 0) & (l2 >= 0); s = pm[y0:y1, x0:x1]; ir = m & (bent | np.isnan(s[..., 0]))
        s[ir] = (l0[..., None] * D[t[0]] + l1[..., None] * D[t[1]] + l2[..., None] * D[t[2]])[ir]
    return pm
S = 2048; SB = 1024
TR = tri(10)
# összefüggő darabok (a masni a derékon külön darab)
par = np.arange(len(P)); kulcs = {}
for i in np.unique(TR): k = tuple(np.round(P[i], 5)); par[i] = kulcs.setdefault(k, i)
def f(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i
for a, b, c_ in TR:
    for x in (b, c_): r, q = f(a), f(x); par[q] = r
cs = {}
for t in TR: cs.setdefault(f(t[0]), []).append(t)
MASNI = []
for r, l in cs.items():
    p = P[np.unique(l)]
    if np.ptp(p[:, 0]) < .16 and p[:, 1].min() > .8 and p[:, 1].max() < 1.12 and p[:, 2].max() < -.05: MASNI += l
print('darabok:', sorted([(len(l), P[np.unique(l)].min(0).round(2).tolist(), P[np.unique(l)].max(0).round(2).tolist()) for l in cs.values()], key=lambda x: -x[0])[:12], 'masni:', len(MASNI))
pm = terkep(TR, S); MM = ~np.isnan(terkep(np.array(MASNI), S)[..., 0]) if MASNI else np.zeros((S, S), bool)
pb = terkep(tri(9), SB)
ok = ~np.isnan(pm[..., 0]); X, Y, Z, NX, NY, NZ = [np.nan_to_num(pm[..., k], nan=9) for k in range(6)]
base = np.asarray(img(17)).astype(float); SH = np.clip(base[..., :3].mean(-1) / 232, .35, 1.12)
XB, YB, ZB = [np.nan_to_num(pb[..., k], nan=9) for k in range(3)]; bb = np.asarray(img(15).resize((SB, SB), Image.LANCZOS)).astype(float); SHB = np.clip(bb[..., :3].mean(-1) / 215, .4, 1.1)
c = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
UJJ = (np.abs(X) > .165) & (Y > 1.12); UX = np.abs(X); ELO = NZ < 0; FRONT = ELO & ~UJJ; DEREK = 1.090; GALLER = Y > 1.352
ANG = np.arctan2(X, -Z)   # a test körüli szög, elöl 0
s1 = lambda v, w=.0016: np.clip(v / w + .5, 0, 1)   # puha él (méterben)
class Ruha:
    def __init__(s, alap): s.o = np.ones((S, S, 3)) * c(alap); s.f = np.zeros((S, S)); s.sh = 1.0; s.a = np.ones((S, S))
    def fest(s, m, szin, feny=0, arny=1):   # m: 0..1 maszk; arny: mennyire látszik rajta a gyűrődés
        m = np.asarray(m, float); s.o = s.o * (1 - m[..., None]) + (c(szin) if isinstance(szin, str) else szin) * m[..., None]; s.f = s.f * (1 - m) + feny * m; return s
    def atmenet(s, m, t, a, b): t = np.clip(t, 0, 1)[..., None]; return s.fest(m, c(a) * (1 - t) + c(b) * t)
    def gomb(s, x, y, r=.0075, szin='#e0b04a', felt=None):
        felt = FRONT if felt is None else felt; d = np.hypot(X - x, Y - y); s.fest(s1(r * 1.18 - d) * felt, '#5a4212'); s.fest(s1(r - d) * felt, szin, .9); s.fest(s1(r * .35 - np.hypot(X - x + r * .3, Y - y - r * .35)) * felt, '#fff6d0', 1); return s
    def csik(s, d, w, szin, felt=1, feny=0): return s.fest(s1(w / 2 - np.abs(d)) * felt, szin, feny)
    def ment(s, nev, q=86):
        k = SH[..., None] * (1 - s.f[..., None] * .55) + s.f[..., None] * .55; o = np.clip(s.o * k, 0, 255); o = np.where(ok[..., None], o, s.o.mean((0, 1)) * .8)
        Image.fromarray(np.dstack([o, 255 * s.a]).astype('u1'), 'RGBA').save(f'{OUT}/ruha-{nev}.webp', 'WEBP', quality=q, method=6)
def cimer(r, x0, y0, R, arany='#e8bf5a', felt=None):   # kitalált Garma-címer: vízcsepp három hidranyakkal
    felt = FRONT if felt is None else felt; u, v = (X - x0) / R, (Y - y0) / R
    r.fest(s1(1 - np.hypot(u, v), .1) * felt, arany, .9); r.fest(s1(.84 - np.hypot(u, v), .1) * felt, '#27406e', .5)
    for k in (-1, 0, 1):
        cx = k * (.12 + .34 * np.clip((v + .5) / 1.0, 0, 1) ** 1.3); r.fest(s1(.1 - np.abs(u - cx), .08) * (v > -.5) * (v < .36 + (k == 0) * .14) * felt, arany, .8)
        r.fest(s1(.17 - np.hypot(u - k * .46, v - .36 - (k == 0) * .14), .08) * felt, arany, .9)
    r.fest(s1(.24 - np.hypot(u, (v + .5) * .9), .08) * felt, '#7fe0ff', .9)
def test(nev, harisnya, csizma=None, szeg=None, teteje=.42):
    a = bb.copy(); hs = np.hypot(np.abs(XB) - .5, 0); kez = (np.abs(XB) > .47); nyak = YB > 1.37; lat = kez | nyak
    m = ~lat; a[..., :3][m] = (c(harisnya) * SHB[..., None])[m]
    if csizma:
        b = m & (YB < teteje) & (YB < 1); a[..., :3][b] = (c(csizma) * np.clip(SHB[..., None], .5, 1.1))[b]
        if szeg: b = m & (np.abs(YB - teteje) < .006); a[..., :3][b] = c(szeg)
        fen = m & (YB < teteje - .02) & (ZB < -.0) & (np.abs(np.abs(XB) - .062) < .008); a[..., :3][fen] = a[..., :3][fen] * .55 + 95
    Image.fromarray(np.clip(np.dstack([a[..., :3], np.full((SB, SB), 255)]), 0, 255).astype('u1'), 'RGBA').save(f'{OUT}/test-{nev}.webp', 'WEBP', quality=86, method=6)
def masnitlan(r): r.a[MM] = 0

def egyenruha(nev, posztó, hajtoka, zsinor, szij, hem, ket=False, veszto=False):
    r = Ruha(posztó); sz = ~UJJ & (Y < DEREK - .02)
    r.atmenet(sz, (DEREK - Y) / .42, posztó, hem)
    r.csik(Y - .668, .016, hajtoka, sz); r.csik(Y - .690, .004, zsinor, sz, .5); r.csik(Y - .646, .004, zsinor, sz, .5)
    fel = FRONT & (Y > DEREK) & (Y < 1.352)
    if ket:   # kétsoros mellrész (plasztron)
        w = .034 + .05 * np.clip((Y - DEREK) / .25, 0, 1); r.fest(s1(w - np.abs(X)) * fel, hajtoka); r.csik(np.abs(X) - w, .005, zsinor, fel, .5)
    else: r.csik(X - .013, .0055, hajtoka, FRONT & (Y < 1.352))
    r.fest(GALLER, hajtoka); r.csik(Y - 1.356, .005, zsinor, 1, .5)
    for k in (-1, 1): m = GALLER & FRONT; r.csik(Y - 1.373, .014, zsinor, s1(.022 - np.abs(X - k * .031)) * m, .7); r.csik(Y - 1.373, .004, hajtoka, s1(.022 - np.abs(X - k * .031)) * m)
    # ujj: visszahajtott mandzsetta
    r.fest(s1(UX - .475) * UJJ, hajtoka); r.csik(UX - .475, .006, zsinor, UJJ, .5); r.csik(UX - .575, .008, zsinor, UJJ, .5)
    # vállpánt
    v = (Y > 1.30) & (NY > .45) & (UX > .075) & (UX < .185); zc = Z - .012; r.fest(s1(.026 - np.abs(zc)) * v, hajtoka); r.fest(s1(.021 - np.abs(zc)) * v, zsinor, .5)
    if not veszto: r.fest(s1(np.abs(np.sin(UX * 420 + np.sign(zc) * zc * 160)) * .004 - .0028) * s1(.021 - np.abs(zc)) * v, posztó)
    # derékszíj, csat, átvető szíj
    t = ~UJJ; ax = (Y - DEREK) - (X + .0) * 1.18 - .118
    r.fest(s1(.0125 - np.abs(ax) / 1.55) * t * (Y > DEREK) * (Y < 1.35) * ((NZ < .25)), szij, .1); r.csik(np.abs(ax) / 1.55 - .0095, .0016, '#c9b98a', t * (Y > DEREK) * (Y < 1.35) * (NZ < .25))
    if ket:
        a2 = (Y - DEREK) + X * 1.18 - .118; r.fest(s1(.0125 - np.abs(a2) / 1.55) * t * (Y > DEREK) * (Y < 1.35) * (NZ < .25), szij, .1)
    r.fest(s1(.021 - np.abs(Y - DEREK)) * t, szij, .15); r.csik(np.abs(Y - DEREK) - .0165, .0018, '#c9b98a', t); cimer(r, 0, DEREK, .026)
    ys = [1.135, 1.175, 1.215, 1.255, 1.295, 1.333]
    for y in ys:
        if ket: w = .034 + .05 * min(1, (y - DEREK) / .25) - .014; r.gomb(-w, y); r.gomb(w, y)
        else: r.gomb(0, y)
    for y in (.99, .935, .88): r.gomb(0, y, .0085) if not ket else (r.gomb(-.035, y), r.gomb(.035, y))
    # zseb és kitüntetés a bal mellen (a viselő balja: −x)
    if not ket:
        for k in (-1, 1): px = np.abs(X - k * .072); py = Y - 1.232; r.csik(np.maximum(px - .030, np.abs(py) - .010), .0028, '#3c4438', FRONT & (Y > 1.1)); 
        r.gomb(-.072, 1.226, .005); r.gomb(.072, 1.226, .005)
    r.fest(s1(.010 - np.abs(X + .078)) * (np.abs(Y - 1.272) < .013) * FRONT, '#2f62b8', .3); r.csik(X + .078, .005, '#f2f4f8', (np.abs(Y - 1.272) < .013) * FRONT, .3); cimer(r, -.078, 1.246, .0135)
    masnitlan(r); r.ment(nev); return r
KELL = lambda n: not CSAK or n in CSAK
if KELL('garma'): egyenruha('garma', '#7d8a78', '#a8242c', '#e3b64c', '#2b211b', '#5d6959'); test('garma', '#22252c', '#17171b', '#6d5a34')
if KELL('disz'): egyenruha('disz', '#23407f', '#b3202b', '#f0c65c', '#f0eee6', '#16285a', ket=True, veszto=True); test('disz', '#eceef4', '#15151a', '#e3b64c')
if KELL('tenger'):
    r = Ruha('#f4fbff'); th = ANG
    def sav(d, h, felt, per):
        for i, (sz, q) in enumerate([('#c9f3ff', 0), ('#7fdcf7', .28), ('#3fa9ea', .52), ('#2a62c9', .76)]):
            e = d - h * q + h * .05 * np.sin(per * th + i * 1.9) + h * .025 * np.sin(2 * per * th + i); r.fest(s1(e) * felt, sz); r.csik(e, .006, '#ffffff', felt, .8)
    sav(.86 - Y, .25, ~UJJ & (Y < 1), 10)
    th = np.arctan2(Y - 1.29, Z) ; sav(UX - .36, .25, UJJ, 5)
    r.fest(s1(.014 - np.abs(Y - DEREK)) * ~UJJ, '#2a62c9'); r.fest(MM, '#2a62c9'); r.fest(GALLER, '#2a62c9'); r.csik(Y - 1.356, .005, '#ffffff', 1, .6)
    u, v = X / .017, (Y - 1.325) / .024; r.fest(s1(1 - np.hypot(u / np.clip(1 - np.clip(v, 0, 1) * .95, .05, 1), np.where(v < 0, v * 1.6, v)), .08) * FRONT, '#38b6ff', .8); r.ment('tenger'); test('tenger', '#eaf6ff', None)
if KELL('ej'):
    r = Ruha('#1b2150'); r.atmenet(~UJJ & (Y < DEREK), (DEREK - Y) / .42, '#1b2150', '#5b3fa8'); r.atmenet(UJJ, (UX - .2) / .4, '#1b2150', '#5b3fa8')
    rng = np.random.default_rng(7); idx = rng.choice(np.flatnonzero(ok & ~MM), 420); 
    for k in idx:
        y, x = divmod(int(k), S); R = rng.choice([1.6, 2.2, 3.4, 9], p=[.45, .3, .19, .06]); w = int(R * 3) + 3; yy, xx = slice(max(0, y - w), y + w), slice(max(0, x - w), x + w); G = np.mgrid[yy, xx][:, :S, :S]
        dy, dx = np.abs(np.mgrid[max(0, y - w):min(S, y + w), max(0, x - w):min(S, x + w)] - np.array([y, x])[:, None, None]).astype(float); m = np.clip(R - np.hypot(dx, dy), 0, 1) if R < 5 else np.clip(1.4 - np.sqrt(dx * dy) * .9 - np.hypot(dx, dy) / (R * 1.5), 0, 1)
        o = r.o[yy, xx]; o[:] = o * (1 - m[..., None]) + c('#fff3c4' if R > 3 else '#dfe6ff') * m[..., None]; r.f[yy, xx] = np.maximum(r.f[yy, xx], m)
    r.csik(Y - .655, .012, '#e8cf86', ~UJJ, .6); r.csik(UX - .575, .010, '#e8cf86', UJJ, .6); r.fest(s1(.012 - np.abs(Y - DEREK)) * ~UJJ, '#e8cf86', .5); r.fest(MM, '#e8cf86', .4); r.fest(GALLER, '#12163a'); r.csik(Y - 1.356, .005, '#e8cf86', 1, .6)
    hold = np.minimum(.021 - np.hypot(X, Y - 1.318), np.hypot(X - .010, Y - 1.324) - .017); r.fest(s1(hold) * FRONT, '#ffe9a8', .9); r.ment('ej'); test('ej', '#14173a', None)
if KELL('unnep'):
    r = Ruha('#c4202f'); r.atmenet(~UJJ & (Y < DEREK), (DEREK - Y) / .42, '#c4202f', '#98121f')
    zaj = np.asarray(Image.fromarray((np.random.default_rng(3).random((512, 512)) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(1.2)).resize((S, S), Image.BICUBIC)).astype(float); zaj = (zaj - zaj.mean()) / zaj.std()
    pr = lambda d, f: r.fest(s1(d + zaj * .0025) * f, '#fffdfa', .75)
    pr(.688 - Y, ~UJJ); pr(UX - .535, UJJ); pr(Y - 1.348, 1); pr(.016 - np.abs(X), FRONT & (Y > DEREK) & (Y < 1.36))
    for k in range(18):   # hópihés sor a szoknyán
        a0 = -math.pi + k * 2 * math.pi / 18; du = np.angle(np.exp(1j * (ANG - a0))) * np.hypot(X, Z); dv = Y - .755; q = np.hypot(du, dv); an = np.arctan2(dv, du); r.fest(s1(.0022 - np.abs(q * np.sin(np.mod(an, math.pi / 3) - math.pi / 6))) * (q < .021) * ~UJJ, '#ffe6e0', .6)
    r.fest(s1(.021 - np.abs(Y - DEREK)) * ~UJJ, '#1c1a1e', .2); r.csik(np.maximum(np.abs(X) - .026, np.abs(Y - DEREK) - .021), .008, '#f0c65c', FRONT, .8)
    for y in (1.14, 1.20, 1.26): r.gomb(0, y, .009, '#f0c65c')
    masnitlan(r); r.ment('unnep'); test('unnep', '#f7f1ec', '#1d1b1f', '#ffffff', .33)
if KELL('locsolo'):
    r = Ruha('#f6f4ec'); far = '#3f6ea8'; sz = ~UJJ & (Y < DEREK + .01); r.fest(sz, far)
    szov = (np.sin(np.mgrid[0:S, 0:S][0] * 1.1 + np.mgrid[0:S, 0:S][1] * 1.1) * .5 + .5) * .12; bib = FRONT & (Y > DEREK) & (np.abs(X) < .074) & (Y < 1.262); r.fest(bib, far)
    hat = ~ELO & ~UJJ & (Y > DEREK) & (np.abs(X) < .06) & (Y < 1.17); r.fest(hat, far); p = (np.abs(np.abs(X) - .058 - np.clip(Y - 1.26, 0, 1) * .12) < .012) & (Y > 1.15) & ~UJJ & ~GALLER; r.fest(p, far); farm = sz | bib | hat | p
    r.o = np.where(farm[..., None], r.o * (1 - szov[..., None]), r.o); var = '#e8a94a'
    sza = lambda d, f: r.csik(np.where(np.mod((X + Y) * 160, 1) < .62, d, 1), .0024, var, f, .3)
    sza(np.abs(X) - .068, bib); sza(Y - 1.255, bib); sza(Y - .650, sz); sza(np.maximum(np.abs(np.abs(X) - .085) - .040, np.abs(Y - .925) - .040), FRONT & sz); sza(np.maximum(np.abs(X) - .036, np.abs(Y - 1.172) - .030), bib)
    u, v = X / .014, (Y - 1.167) / .021; r.fest(s1(1 - np.hypot(u / np.clip(1 - np.clip(v, 0, 1) * .95, .05, 1), np.where(v < 0, v * 1.6, v)), .08) * bib, '#6fd4ff', .8)
    r.fest(s1(.014 - np.abs(Y - DEREK)) * ~UJJ, '#6b4526'); r.csik(np.maximum(np.abs(X) - .018, np.abs(Y - DEREK) - .013), .005, '#e0b04a', FRONT, .8)
    kock = ((np.floor(Y * 70) + np.floor((X + 5) * 70)) % 2 == 0); r.fest(UJJ & kock, '#cfe3f5'); r.fest(GALLER, '#d63c46'); r.fest(s1(UX - .50) * UJJ, '#f6f4ec'); r.csik(UX - .50, .004, '#9fb8d0', UJJ)
    for k in (-1, 1): r.gomb(k * .058, 1.246, .009)
    masnitlan(r); r.ment('locsolo'); test('locsolo', '#5d7fae', '#3d8f5f', '#e9f5d8', .40)
for fn in sorted(os.listdir(OUT)): print(fn, os.path.getsize(f'{OUT}/{fn}') // 1024, 'KB')
