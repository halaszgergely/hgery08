"""A Vízfuvar térképének felületi textúrái (csempézhető, saját készítésű) és a homlokzat-cellák.
python3 felulet.py <kimeneti mappa>
felulet.jpg: 4×3 csempe (512 px), átlagos világosságuk ~0,5 (sRGB 188): a játék a saját alapszínével szorozza (×2), így a színek változatosak maradnak.
homlokzat.jpg / homlokzat_m.jpg: 4×4 cella (512 px) és maszk (0: színezhető fal, 128: keret, 255: üveg)."""
import numpy as np, cv2, sys, os
ki = sys.argv[1]; os.makedirs(ki, exist_ok=True); S = 512; rs = np.random.RandomState(7)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
def zaj(f0, b=1.6, ani=(1, 1), k=0):   # csempézhető, 1/f^b spektrumú zaj, 0 átlag, 1 szórás
    r = np.random.RandomState(rs.randint(1 << 30)); F = np.fft.rfft2(r.randn(S, S)); fy = np.fft.fftfreq(S)[:, None] * S * ani[1]; fx = np.fft.rfftfreq(S)[None] * S * ani[0]; f = np.hypot(fx, fy); w = 1 / np.maximum(f, f0) ** b * (f > 0)
    n = np.fft.irfft2(F * w, (S, S)); return ((n - n.mean()) / n.std()).astype(np.float32)
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bl = lambda a, s: cv2.GaussianBlur(np.pad(a, 32, mode='wrap'), (0, 0), s)[32:-32, 32:-32]
def relief(h, e=1.):   # fény balról-fentről: domborzatból árnyalás
    return (np.roll(h, 1, 1) - np.roll(h, -1, 1) + np.roll(h, 1, 0) - np.roll(h, -1, 0)) * e
def szorpont(n, r0, r1, cb):   # csempézhető szórt kavicsok: magasság és egyedi világosság
    H = np.zeros((S, S), np.float32); C = np.zeros((S, S), np.float32)
    for _ in range(n):
        x, y, r = rs.rand() * S, rs.rand() * S, rs.uniform(r0, r1); v = rs.uniform(-1, 1); R = int(r + 2); a = rs.rand() * 3.14; el = rs.uniform(.6, 1); ix, iy = np.arange(int(x) - R, int(x) + R + 1), np.arange(int(y) - R, int(y) + R + 1); X, Y = np.meshgrid(ix - x, iy - y); u = X * np.cos(a) + Y * np.sin(a); w = -X * np.sin(a) + Y * np.cos(a); d = 1 - (u / r) ** 2 - (w / (r * el)) ** 2; m = d > 0; gy, gx = np.meshgrid(iy % S, ix % S, indexing='ij'); h = np.sqrt(np.maximum(d, 0)) * r; o = H[gy, gx]; t = m & (h > o); o[t] = h[t]; H[gy, gx] = o; c = C[gy, gx]; c[t] = v; C[gy, gx] = c
    return H, C
def kesz(L, tint=None, atl=.5):   # L: lineáris világosság; tint: (S,S,3) szorzó → sRGB, adott átlaggal
    c = np.repeat(L[..., None], 3, 2) if tint is None else L[..., None] * tint; c = c / c.mean() * atl; return (np.clip(c, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)
T = []
# 0 aszfalt: apró zúzalék, kopott foltok, hajszálrepedések
H, C = szorpont(15000, 1.0, 3.0, 0); L = .42 + C * .10 + relief(bl(H, .7), .05) + zaj(3, 1.7) * .035; rep = np.abs(zaj(4, 1.9)); rep = sm(rep, .018, .0) * sm(zaj(2, 2), .1, .8); L *= 1 - rep * .45; T.append(kesz(np.clip(L, .06, 1), np.stack([1 + C * .02, 1 + 0 * C, 1 - C * .03], -1)))
# 1 járda: 40×40-es betonlapok (6×6 lap a csempén)
n = 6; u, v = xx / S * n, yy / S * n; fu, fv = np.abs(u % 1 - .5), np.abs(v % 1 - .5); fuga = sm(np.maximum(fu, fv), .47, .487); lap = rs.uniform(-1, 1, (n, n))[(v.astype(int)) % n, (u.astype(int)) % n]; H, C = szorpont(5000, .8, 1.8, 0); L = .5 + lap * .05 + C * .03 + zaj(4, 1.7) * .05 + zaj(40, .9) * .02; L += relief(-bl(fuga, 1.2), .25); L *= 1 - fuga * .55; T.append(kesz(np.clip(L, .05, 1), np.stack([1 + lap * .015, np.ones_like(L), 1 - lap * .02 - fuga * .08], -1)))
# 2 fű: sok ezer szál, sötét tőrészekkel
g = np.zeros((S * 2, S * 2, 3), np.float32); g[:] = (.10, .13, .05)
def szalak(g, N, l0, l1, val):
    P = g.shape[0]
    for _ in range(N):
        x, y = rs.rand(2) * P; a = rs.rand() * 6.28; l = rs.uniform(l0, l1); b = a + rs.uniform(-.6, .6); p1 = (x + np.cos(a) * l * .5, y + np.sin(a) * l * .5); p2 = (p1[0] + np.cos(b) * l * .5, p1[1] + np.sin(b) * l * .5); k = val(rs); q = np.array([(x, y), p1, p2])
        for dx in (-P, 0, P):
            for dy in (-P, 0, P):
                w = q + (dx, dy)
                if w.max() < 0 or w[:, 0].min() > P or w[:, 1].min() > P: continue
                cv2.polylines(g, [np.round(w * 16).astype(np.int32)], False, k, 2 if l > 26 else 1, cv2.LINE_AA, 4)
def fuszin(r): t = r.rand(); k = r.uniform(.45, 1.15); c = np.array([.33, .46, .17]) * (1 - t) + np.array([.46, .52, .25]) * t; c = c if r.rand() > .10 else np.array([.62, .56, .34]); return tuple(float(v) for v in c * k)
szalak(g, 26000, 14, 40, fuszin); g = cv2.resize(g, (S, S), interpolation=cv2.INTER_AREA); g *= (1 + zaj(2, 2) * .10)[..., None]; g = np.clip(g, 0, 1); T.append(kesz(g.mean(2), g / g.mean(2, keepdims=True)))
# 3 föld: rögös szántó, szalmatörmelék
H, C = szorpont(4200, 2, 9, 0); L = .40 + relief(bl(H, 1), .06) + C * .05 + zaj(3, 1.7) * .08 + zaj(40, 1.) * .03; g = np.repeat(np.clip(L, .05, 1)[..., None], 3, 2); szalak(g, 900, 8, 26, lambda r: tuple([float(r.uniform(.6, .8))] * 3)); T.append(kesz(g.mean(2), np.stack([1.04 + C * .02, np.ones_like(L), .94 - C * .03], -1)))
# 4 vakolat: finom szemcse, lefolyások, foltok
L = .5 + zaj(60, .7) * .024 + zaj(3, 1.8) * .014 + zaj(3, 1.5, (6, .6)) * .014 + relief(bl(zaj(70, .4), .8), .03); T.append(kesz(np.clip(L, .1, 1)))
# 5 beton: zsaluminta, légbuborék, rozsdás csík
H, C = szorpont(260, .8, 2.6, 0); L = .5 + zaj(3, 1.8) * .05 + zaj(4, 1.4, (8, .5)) * .03 + zaj(70, .6) * .012 - (H > 0) * .14; T.append(kesz(np.clip(L, .08, 1), np.stack([np.ones_like(L), np.ones_like(L), np.ones_like(L) * .97], -1)))
# 6 tégla: 16 sor, fél eltolás
sor, osz = 16, 8; v = yy / S * sor; r_ = v.astype(int); u = xx / S * osz + (r_ % 2) * .5; fu = np.minimum(u % 1, 1 - u % 1) * S / osz; fv = np.minimum(v % 1, 1 - v % 1) * S / sor; m = sm(np.minimum(fu, fv), 1.4, 2.8); tg = rs.uniform(-1, 1, (sor, osz))[r_ % sor, u.astype(int) % osz]; L = (.44 + tg * .10 + zaj(30, .9) * .03 + zaj(3, 1.7) * .03); hab = .68 + zaj(50, .8) * .04; R = relief(bl(m, 1), .22); L2 = hab * (1 - m) + (L + R) * m; tn = np.stack([1.32 * m + (1 - m), .86 * m + (1 - m), .72 * m + .95 * (1 - m)], -1); T.append(kesz(np.clip(L2, .05, 1), tn))
# 7 cserép: hódfarkú / hullámos sorok (12 sor × 12 oszlop), v lefelé nő a tetőn
sor, osz = 12, 12; v = yy / S * sor; r_ = v.astype(int); fv = v % 1; u = xx / S * osz + (r_ % 2) * .5; fu = u % 1; ku = rs.uniform(-1, 1, (sor, osz + 1))[r_ % sor, u.astype(int) % osz]; ives = np.sin(fu * np.pi); al = fv - (.80 + .14 * ives); arny = sm(al, -.02, .05); L = .52 + ku * .09 + ives * .07 + (1 - np.abs(fu - .5) * 2) * .03 + zaj(20, 1.1) * .03 + zaj(3, 1.7) * .05; L += np.exp(-((al + .04) / .025) ** 2) * .10; L *= 1 - arny * .62; L *= .82 + .18 * sm(fv, .0, .22); L *= 1 - sm(np.abs(fu - .5), .46, .5) * .35 * (1 - arny); T.append(kesz(np.clip(L, .04, 1), np.stack([1 + ku * .05, np.ones_like(L), 1 - ku * .06], -1)))
# 8 trapézlemez: függőleges bordák (10 borda), csavarok, kosz
u = xx / S * 10; f = u % 1; prof = sm(f, .08, .2) - sm(f, .55, .67); L = .5 + relief(np.repeat(prof[:1], S, 0), .30) + prof * .05 + zaj(3, 1.6, (8, .4)) * .025; cs = (np.abs(f - .82) * S / 10 < 2.2) & ((yy % 128 - 64) ** 2 < 5); L[cs] = .3; T.append(kesz(np.clip(L, .06, 1)))
# 9 kavics / zúzottkő
H, C = szorpont(2600, 5, 13, 0); L = .46 + C * .13 + relief(bl(H, .8), .05); L *= .35 + .65 * sm(H, 0, 4); T.append(kesz(np.clip(L, .03, 1), np.stack([1 + C * .04, np.ones_like(L), .97 - C * .05], -1)))
# 10 avar, erdőtalaj
g = np.zeros((S, S, 3), np.float32); g[:] = (.16, .13, .08)
for _ in range(17000):
    x, y = rs.rand(2) * S; a = rs.rand() * 180; w = rs.uniform(3, 9); k = rs.uniform(.5, 1.2); c = np.array([[.42, .29, .15], [.33, .25, .14], [.27, .31, .13], [.50, .38, .20]][rs.randint(4)]) * k
    for dx in (-S, 0, S):
        for dy in (-S, 0, S):
            if -12 < x + dx < S + 12 and -12 < y + dy < S + 12: cv2.ellipse(g, ((x + dx, y + dy), (w, w * .55), a), tuple(float(q) for q in c), -1, cv2.LINE_AA)
g *= (1 + relief(bl(g.mean(2), .7), 1.2))[..., None]; g = np.clip(g, .01, 1); T.append(kesz(g.mean(2), g / g.mean(2, keepdims=True)))
# 11 bitumenes lapostető: lemezsávok, foltok, tócsanyomok
L = .46 + zaj(60, .6) * .035 + zaj(3, 1.8) * .06; s4 = yy / S * 4; f = np.minimum(s4 % 1, 1 - s4 % 1) * 128; L -= np.exp(-(f / 2.5) ** 2) * .14; toc = sm(np.abs(zaj(2, 2.2) - .4), .10, .0); L -= toc * .05; T.append(kesz(np.clip(L, .05, 1)))
A = np.zeros((3 * S, 4 * S, 3), np.uint8)
for i, t in enumerate(T): A[i // 4 * S:(i // 4 + 1) * S, i % 4 * S:(i % 4 + 1) * S] = t
cv2.imwrite(ki + '/felulet.jpg', A[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 86])

# ==== homlokzat-cellák ====  y lefelé; a cella teljes emeletmagasság; háttér: semleges fal (~0,5 lin), maszk 0
F = 512
def vak(k=4, er=1.): return np.repeat((np.clip(.5 + (T[k].astype(np.float32).mean(2) / 255 - .73) * .9 * er, 0, 1))[..., None], 3, 2)
class Cella:
    def __init__(s, k=4, er=1.): s.c = vak(k, er).copy(); s.m = np.zeros((F, F), np.float32)
    def d(s, x0, y0, x1, y1, col, m=.5, a=1.):   # téglalap (törtkoordináta), lin szín
        X0, Y0, X1, Y1 = [int(round(v * F)) for v in (x0, y0, x1, y1)]; X0, Y0 = max(X0, 0), max(Y0, 0); r = s.c[Y0:Y1, X0:X1]; r[:] = r * (1 - a) + np.asarray(col, np.float32) * a
        if m is not None: s.m[Y0:Y1, X0:X1] = m
    def arny(s, x0, y0, x1, y1, e=.5, bl_=7, dx=5, dy=9):   # vetett árnyék a falon a téglalap körül (jobbra-le)
        M = np.zeros((F, F), np.float32); M[max(0, int(y0 * F) + dy):int(y1 * F) + dy, max(0, int(x0 * F) + dx):int(x1 * F) + dx] = 1; M = cv2.GaussianBlur(M, (0, 0), bl_); s.c *= (1 - M * e)[..., None]
    def uveg(s, x0, y0, x1, y1, fug=0, red=0., seed=0, meleg=0):   # üveg: égbolt- és szemközti ház tükröződés, függöny, redőny
        r = np.random.RandomState(seed); X0, Y0, X1, Y1 = [int(round(v * F)) for v in (x0, y0, x1, y1)]; h, w = Y1 - Y0, X1 - X0; t = np.linspace(0, 1, h)[:, None]; g = np.zeros((h, w, 3), np.float32); top, bot = np.array([.21, .27, .33]), np.array([.045, .053, .06]); hz = .52 + .10 * np.sin(np.linspace(0, 5, w) + seed) + .05 * np.sin(np.linspace(0, 13, w) + seed * 2); k = sm(t, hz[None] + .03, hz[None] - .03); g = bot * (1 - k[..., None]) + top * k[..., None] * (1.1 - .4 * t[..., None])
        g += (np.exp(-((np.arange(w)[None] - w * .3 + t * h * .5) / (w * .07)) ** 2) * .05)[..., None]
        if fug:   # hajtott függöny két oldalt vagy teljes
            u = np.arange(w) / w; red_ = .55 + .45 * np.cos(u * 2 * np.pi * (9 + r.randint(5)) + np.sin(u * 9)); c = np.array([[.62, .60, .55], [.55, .50, .40], [.58, .62, .64], [.60, .44, .36]][r.randint(4)]); a = np.ones(w) if fug == 2 else np.maximum(sm(u, .30, .24), sm(u, .70, .76)); a = a * (.50 if fug == 2 else .85); g = g * (1 - a[None, :, None]) + (c * (.35 + .5 * red_[None, :, None]) * (1 - .25 * t[..., None])) * a[None, :, None]
        g *= (.55 + .45 * sm(np.arange(h)[:, None], 0, h * .16))[..., None] * (.75 + .25 * sm(np.arange(w)[None], 0, w * .08))[..., None]; s.c[Y0:Y1, X0:X1] = g; s.m[Y0:Y1, X0:X1] = 1
        if red > 0: rh = int(h * red); l = (np.arange(rh) % 13) / 13; s.c[Y0:Y0 + rh, X0:X1] = (np.array([.56, .54, .49]) * (.62 + .38 * l)[:, None])[:, None]; s.m[Y0:Y0 + rh, X0:X1] = .5; s.c[Y0 + rh:Y0 + rh + 8, X0:X1] *= .5
    def ablak(s, x0, y0, x1, y1, n=2, kc=(.72, .71, .68), v=.020, fug=0, red=0., seed=0, par=1, kiv=.012, felso=0):   # tokos ablak: beugró káva, tok, szárnyak, párkány
        s.d(x0 - kiv, y0 - kiv, x1 + kiv, y1 + kiv, (.24, .235, .22)); s.d(x0 - kiv, y0 - kiv, x1 + kiv, y0 + .012, (.12, .12, .115)); s.d(x0, y0, x1, y1, kc); w = (x1 - x0 - v * (n + 1)) / n
        for i in range(n):
            a = x0 + v + i * (w + v); yf = y0 + v
            if felso: s.uveg(a, y0 + v, a + w, y0 + felso, 0, 0, seed + i); yf = y0 + felso + v * .8
            s.uveg(a, yf, a + w, y1 - v, fug, red if not felso else 0, seed + i); s.d(a - .003, yf, a, y1 - v, np.array(kc) * .45); s.d(a, y1 - v, a + w, y1 - v + .004, np.array(kc) * 1.25)
        if par: s.arny(x0 - .03, y1 + .008, x1 + .03, y1 + .034, .55, 5, 2, 8); s.d(x0 - .03, y1 + .006, x1 + .03, y1 + .030, (.60, .59, .57)); s.d(x0 - .03, y1 + .026, x1 + .03, y1 + .034, (.25, .25, .24))
    def korlat(s, y0, y1, x0=0., x1=1., n=22, c=(.30, .31, .32)):
        for i in range(n): x = x0 + (i + .5) / n * (x1 - x0); s.d(x - .004, y0, x + .004, y1, c)
        s.d(x0, y0 - .008, x1, y0 + .012, np.array(c) * 1.3); s.d(x0, y1 - .012, x1, y1, c)
    def folyas(s, x, y, l, w=.02, e=.25): M = np.zeros((F, F), np.float32); M[int(y * F):int((y + l) * F), int((x - w) * F):int((x + w) * F)] = np.linspace(1, 0, int((y + l) * F) - int(y * F))[:, None]; s.c *= (1 - cv2.GaussianBlur(M, (0, 0), 4) * e)[..., None]
Z = []
def panelfal(): q = Cella(5, 1.); [q.d(a, 0, b, 1, (.20, .20, .19), 0, .8) for a, b in ((0, .008), (.992, 1))]; q.d(0, 0, 1, .010, (.20, .20, .19), 0, .8); q.d(0, .012, 1, .02, (.62, .62, .6), 0, .5); q.d(0, .985, 1, 1, (.3, .3, .29), 0, .5); return q
for v_ in range(3): q = panelfal(); q.ablak(.17, .20, .83, .71, 3 if v_ == 1 else 2, (.74, .73, .70) if v_ != 2 else (.36, .24, .15), .020, [1, 2, 0][v_], [0, .0, .42][v_], 10 + v_ * 5); q.folyas(.16, .74, .24); q.folyas(.84, .74, .24); Z.append(q)
q = panelfal(); q.d(.0, .06, 1, .98, (.10, .10, .10)); q.d(.04, .06, .96, .60, (.30, .30, .29)); q.ablak(.10, .12, .52, .60, 2, seed=31, fug=1, par=0); q.ablak(.60, .10, .86, .96, 1, seed=33, fug=1, par=0); q.arny(0, .0, 1, .10, .7, 18, 0, 10); q.d(0, .60, 1, .97, (.52, .50, .45), 0); q.c[int(.60 * F):int(.97 * F)] *= (.80 + .2 * ((np.arange(F) // 21) % 2))[None, :, None]; q.d(0, .585, 1, .612, (.5, .5, .49)); q.arny(0, .60, 1, .97, .0); Z.append(q)   # 3: loggia
for v_ in range(3): q = Cella(4, 1.3); q.d(0, .0, 1, .014, (.62, .61, .59), 0, .6); q.d(0, .014, 1, .022, (.3, .3, .29), 0, .5); q.ablak(*[(.20, .20, .80, .73), (.12, .20, .88, .73), (.28, .20, .72, .73)][v_], [2, 3, 2][v_], [(.76, .75, .72), (.70, .70, .69), (.30, .19, .12)][v_], .018, [1, 0, 2][v_], [0, .30, 0][v_], 40 + v_ * 4, 1, .014, .0); Z.append(q)   # 4-6: vakolt tömbház
for v_ in range(2):   # 7-8: régi polgári: stukkókeret, szemöldökpárkány, magas ablak
    q = Cella(4, 1.4); x0, x1 = (.27, .73); q.arny(x0 - .07, .11, x1 + .07, .82, .35); q.d(x0 - .06, .13, x1 + .06, .82, (.66, .64, .59), 0); q.d(x0 - .10, .085, x1 + .10, .125, (.70, .68, .63), 0); q.d(x0 - .10, .125, x1 + .10, .137, (.22, .21, .20), 0); q.d(x0 - .06, .13, x0 - .045, .82, (.35, .34, .31), 0, .6); q.ablak(x0, .17, x1, .79, 2, (.62, .58, .48) if v_ else (.33, .22, .14), .020, 1, 0, 60 + v_ * 4, 1, .008, .17)
    if v_: q.d(x0 - .02, .86, x1 + .02, .95, (.60, .58, .53), 0); q.d(x0, .875, x1, .935, (.40, .39, .36), 0)
    q.d(0, .975, 1, .988, (.66, .64, .59), 0); q.d(0, .988, 1, 1, (.28, .27, .25), 0); Z.append(q)
def polc(q, x0, y0, x1, y1, seed):   # kirakati áruk
    r = np.random.RandomState(seed)
    for y in np.linspace(y0, y1, 4)[1:]:
        x = x0
        while x < x1 - .02: w = r.uniform(.015, .05); h = r.uniform(.04, .11); c = np.array([[.5, .12, .08], [.08, .2, .4], [.5, .4, .08], [.1, .32, .12], [.5, .5, .48], [.3, .12, .3]][r.randint(6)]) * r.uniform(.4, .9); q.d(x, y - h, min(x + w, x1), y, c, 1); x += w + r.uniform(0, .015)
        q.d(x0, y, x1, y + .008, (.3, .3, .3), 1)
for v_ in range(2):   # 9-10: üzlet kirakat, cégtábla
    q = Cella(4); q.d(.02, .06, .98, .22, [(.05, .22, .10), (.16, .19, .22)][v_]); q.d(.02, .20, .98, .225, (.08, .08, .08)); szin = (.85, .84, .80)
    im = (q.c * 255).astype(np.uint8).copy(); cv2.putText(im, ['ABC', ''][v_], (int([.33, .29][v_] * F), int(.185 * F)), cv2.FONT_HERSHEY_DUPLEX, 2.0, (225, 222, 212), 5, cv2.LINE_AA); q.c = im.astype(np.float32) / 255; q.d(.04, .25, .96, .90, (.35, .36, .37)); q.uveg(.06, .27, .49, .88, 0, 0, 80 + v_); q.uveg(.51, .27, .94, .88, 0, 0, 90 + v_); polc(q, .08, .42, .47, .86, 5 + v_); polc(q, .53, .42, .92, .86, 15 + v_); k = q.c[int(.27 * F):int(.88 * F)]; k *= .8; q.d(.02, .90, .98, 1, (.28, .28, .27)); Z.append(q)
q = Cella(4); q.d(.18, .10, .82, 1, (.16, .16, .155)); q.d(.22, .13, .78, 1, (.24, .15, .09)); q.uveg(.25, .16, .48, .86, 0, 0, 99); q.uveg(.52, .16, .75, .86, 0, 0, 98); q.d(.48, .13, .52, 1, (.28, .18, .11)); q.d(.455, .50, .475, .62, (.6, .6, .58)); q.d(.10, .03, .90, .09, (.45, .45, .44)); q.d(.10, .085, .90, .10, (.12, .12, .12)); q.arny(.10, .03, .90, .10, .5, 12, 0, 14); q.d(.86, .40, .93, .56, (.5, .5, .5)); [q.d(.87, .42 + i * .025, .92, .43 + i * .025, (.2, .2, .2)) for i in range(5)]; Z.append(q)   # 11: lépcsőházi kapu
for v_ in range(3):   # 12-14: családi ház ablakai
    q = Cella(4, 1.5); a = [(.26, .24, .74, .70), (.30, .24, .70, .70), (.36, .26, .64, .66)][v_]; kc = [(.34, .20, .11), (.76, .75, .72), (.34, .20, .11)][v_]; q.d(a[0] - .045, a[1] - .05, a[2] + .045, a[3] + .05, (.70, .68, .63), 0, .8); q.ablak(*a, [2, 2, 1][v_], kc, .022, [1, 2, 1][v_], [0, .38, 0][v_], 120 + v_ * 3)
    if v_ == 0:
        for sx in (a[0] - .16, a[2] + .03): q.arny(sx, a[1], sx + .13, a[3], .4, 5, 3, 5); q.d(sx, a[1] - .01, sx + .13, a[3] + .01, (.26, .15, .08)); [q.d(sx + .015, y, sx + .115, y + .012, (.13, .07, .04)) for y in np.arange(a[1] + .02, a[3] - .02, .026)]
    Z.append(q)
q = Cella(4, 1.5); q.d(.30, .20, .70, 1, (.60, .58, .54)); q.d(.335, .235, .665, .99, (.27, .15, .08)); [q.d(x, y, x + .12, y + h, (.17, .09, .045)) for x in (.36, .52) for y, h in ((.56, .17), (.77, .18))]; q.uveg(.36, .27, .48, .52, 1, 0, 140); q.uveg(.52, .27, .64, .52, 1, 0, 141); q.d(.615, .60, .64, .66, (.62, .58, .42)); q.d(.76, .36, .81, .44, (.75, .73, .68)); q.arny(.28, .18, .72, .22, .4, 8, 0, 8); Z.append(q)   # 15: bejárati ajtó
A = np.zeros((4 * F, 4 * F, 3), np.uint8); Mk = np.zeros((4 * F, 4 * F), np.uint8)
for i, q in enumerate(Z): sl = (slice(i // 4 * F, (i // 4 + 1) * F), slice(i % 4 * F, (i % 4 + 1) * F)); A[sl] = (np.clip(q.c, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8); Mk[sl] = (q.m * 255).astype(np.uint8)
cv2.imwrite(ki + '/homlokzat.jpg', A[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 86]); cv2.imwrite(ki + '/homlokzat_m.png', cv2.resize(Mk, (1024, 1024), interpolation=cv2.INTER_AREA))
print({f: os.path.getsize(ki + '/' + f) // 1024 for f in os.listdir(ki)})
