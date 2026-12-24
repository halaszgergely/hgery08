"""Teherautók, tartálykocsik, nyerges vontatók, busz: fülke + alváz + felépítmény."""
from karosszeria import *
from szemely import lampafest
JARMU = {}
def alvaz(g, z0, z1, y, teng, r, x=.42, h=.24):
    for s in (1, -1): g.dob([s * x, y, (z0 + z1) / 2], [.09, h, z1 - z0], 'dark')
    for z in np.arange(z0 + .5, z1, 1.1): g.dob([0, y, z], [2 * x, .12, .1], 'dark')
    for i, z in enumerate(teng):
        g.cso([-g.nyt / 2 + .1, r, z], [g.nyt / 2 - .1, r, z], .075, kind='dark', seg=10)
        if i: g.forg('dark', [(-.24, 0), (-.2, .13), (0, .19), (.2, .13), (.24, 0)], 0, r, z, kind='dark', pan=None, share='cso_dark', seg=16)
        for s in (1, -1): g.cs([[s * (x + .12), y - .02, z - .6], [s * (x + .12), y - .16, z], [s * (x + .12), y - .02, z + .6]], .09, .06, 'dark', sima=1)
    g.cso([0, y - .05, z0 + .8], [0, r + .05, teng[1]], .045, kind='fem2' if 0 else 'metal')
def uzemtank(g, x, y, z, l, r=.29, kind='acel', szogl=0):
    if szogl: g.dob([x, y, z], [.6, .58, l], kind, p=6, e=.2)
    else: g.forg('uzemtank', [(-l / 2, 0), (-l / 2, r * .9), (-l / 2 + .03, r), (l / 2 - .03, r), (l / 2, r * .9), (l / 2, 0)], x, y, z, kind=kind, pan=None, share='uzemtank'); [g.forg('dark', [(q - .02, r * 1.02), (q + .02, r * 1.02)], x, y, z, kind='dark', pan=None, share='cso_dark') for q in (-l * .3, l * .3)]
def hatul(g, z, W, y=.72, rsz=None):   # hátsó lámpasor, lökhárító
    g.dob([0, y - .12, z - .04], [W * .96, .14, .08], 'dark'); [g.lampa(W * .39, y + .03, .30, h=.13, elol=0, kind='pirosl', keret='muanyag', z=z, jel='hatso'), g.lampa(W * .27, y + .03, .13, h=.12, elol=0, kind='sargal', keret='muanyag', z=z)]
    for s in (1, -1): g.dob([s * (W / 2 - .28), .42, z - .25], [.5, .42, .02], 'gumi')
def tartaly(g, z0, z1, y, W, H, abr=4, jaro=1, letra=1, csap=1):   # y: a tartály alja
    c = y + H / 2; a, b = W / 2, H / 2; p = 2.7; d = .22; K = [[z0, .02, .02, .02, c, p], [z0 + .03, a * .55, b * .55, b * .55, c, p], [z0 + .10, a * .85, b * .85, b * .85, c, p], [z0 + d, a, b, b, c, p], [z1 - d, a, b, b, c, p], [z1 - .10, a * .85, b * .85, b * .85, c, p], [z1 - .03, a * .55, b * .55, b * .55, c, p], [z1, .02, .02, .02, c, p]]
    g.loft('tartaly', K, seg=44, sub=3, pan=None); th = np.linspace(0, 2 * np.pi, 33)
    for z in (z0 + d + .08, z1 - d - .08): g.cs([[a * 1.004 * np.sign(math.cos(t)) * abs(math.cos(t)) ** (2 / p), c + b * 1.004 * np.sign(math.sin(t)) * abs(math.sin(t)) ** (2 / p), z] for t in th], .012, .07, 'acel', seg=6)
    if jaro:
        g.dob([0, y + H + .035, (z0 + z1) / 2], [.55, .03, z1 - z0 - .7], 'szurke')
        for s in (1, -1): g.cs([[s * .30, y + H, z0 + .35], [s * .30, y + H + .2, z0 + .4], [s * .30, y + H + .2, z1 - .4], [s * .30, y + H, z1 - .35]], .025, .025, 'acel')
        for z in np.linspace(z0 + (z1 - z0) * .28, z1 - (z1 - z0) * .28, 2 if z1 - z0 < 5 else 3): g.forg('acel', [(0, .25), (.1, .25), (.12, .28), (.15, .28), (.18, .2), (.18, 0)], 0, y + H - .02, z, axis='y', kind='acel', pan=None, share='cso_acel', seg=20)
    if letra: [g.cs([[s * .2 - W * .22, y - .3, z1 + .06], [s * .2 - W * .22, y + H * .9, z1 + .06], [s * .2 - W * .22, y + H + .12, z1 - .2]], .03, .03, 'acel') for s in (1, -1)]; [g.cso([-W * .22 - .2, q, z1 + .06], [-W * .22 + .2, q, z1 + .06], .014, kind='acel', seg=6) for q in np.arange(y - .2, y + H * .95, .27)]
    if csap: g.cso([W * .18, y + .12, z1 - .05], [W * .18, y + .12, z1 + .16], .08, kind='piros', seg=12); g.forg('kekfem', [(.16, .1), (.2, .1), (.2, 0)], W * .18, y + .12, z1, kind='kekfem', pan=None, share='cso_kekfem', flip=True); g.cso([W * .18, y + .14, z1 + .05], [W * .18, y + .34, z1 + .05], .02)
    for z in np.linspace(z0 + .5, z1 - .5, 3 if z1 - z0 < 6 else 5): g.dob([0, y + .05, z], [1.0, .26, .12], 'dark')
    g.tart = (z0, z1, y, W, H)
def tartfest(g, C, R, M, X, Y, Z, NX, NY):
    z0, z1, y, W, H = g.tart; C[:] = hx('#d3d8da'); R[:] = .24; M[:] = .55; t = (Z - z0) / (z1 - z0); h = y + H * (.24 + .13 * np.sin(t * 6.0 + .5)); f = lambda m, c: (szin(C, m, c), R * (1 - m) + .3 * m, M * (1 - m) + .06 * m)
    C, R, M = f(el(h - Y, .01), ZOLD); C, R, M = f(sav(Y, h, h + .10, .01), SARGA); C, R, M = f(sav(Y, h + .13, h + .18, .01), KEK); return C, R, M
def teher(id, teng, r, gw, nyt, cab, alv, hz, iker=(), felep=None, sarv=1, tk=(), stil='teher', rsz=('HGW-001', .6, .55), extra=None, liv=None, W=2.48, hy=.8, koszt=.4, r0=None, felirat=None, orr=None, elsosarv=0, mag=None, hl=None):
    """cab: dict a fülkéhez (kasztni paraméterek + szvf, ablak, ajto, racs, lampa…)"""
    def f(mappa):
        g = Auto(id); g.koszt = koszt; c = dict(cab); fes = {k: c.pop(k, d) for k, d in dict(szvf=(), ablak=(), ajto=(), racs=(), lampa=(), flampa=(), csik=None, sotet=(), hszf=(), felso=(), tuk=None, lokh=None, szv=None).items()}; ivw = c.pop('iv', 1); ra = r * 1.11
        g.kasztni('test', ivek=[(teng[0], r, ra)] if ivw else [], **c); g.kerekek(teng, r, gw, nyt, stil, iker=iker)
        if ivw: g.kerekdob(teng[0], r, ra, 0, nyt / 2 - gw * .5, y0=.45)
        if orr: o = dict(orr); g.kasztni('orr', **o)
        alvaz(g, alv[0], alv[1], alv[2], teng, r)
        g.racsgeo(fes['racs'])
        if hl: g.hatlap(*hl)
        if ivw: g.ivek((teng[0],), ra, .03)
        if sarv:
            for z in teng[1:]: g.sarvedo(z, r, nyt / 2 - (.0 if not iker else 0), (gw * 2.3 if iker else gw * 1.15), a0=12, a1=168)
        for q in fes['lampa']: q = dict(q); g.lampa(q.pop('x'), q.pop('y'), **q)
        for p in fes['flampa']: cc = np.mean(p, 0); m = np.ptp(p, axis=0); [g.lampak['elso'].append([round(float(s * cc[0]), 3), round(float(cc[1]), 3), round(g.vet(cc[0], cc[1], 'z-', c['z0']) - .02, 3), round(float(m[0]) * .8, 3), round(float(m[1]) * .8, 3)]) for s in (1, -1)]
        for t in tk: uzemtank(g, *t[:5], **(t[5] if len(t) > 5 else {}))
        if fes['tuk']: g.tukor(fes['tuk'][0], fes['tuk'][1], g.vet(fes['tuk'][0], fes['tuk'][1], 'x+', W / 2), nagy=1)
        if fes['lokh']: y, h, kd = fes['lokh'][:3]; ze = g.vet(.2, y, 'z-', c['z0']) if len(fes['lokh']) < 4 else fes['lokh'][3]; bw = W / 2 * .98; g.cs([[-bw, y, ze + .30], [-bw, y, ze + .03], [-bw * .85, y, ze - .07], [bw * .85, y, ze - .07], [bw, y, ze + .03], [bw, y, ze + .30]], .10, h, kd, sima=2, p=6, name='lokhf' if kd == 'paint' else None)
        if felep: felep(g)
        hatul(g, hz, W, hy)
        if rsz: g.rendszam(rsz[0], rsz[1], rsz[2], z1=hz + .02)
        for z, y, bw, *p in (felirat or ()): g.ketoldal(LG, z, y, bw, p or ['tartaly'], nmin=.35)
        if extra: extra(g)
        cz, cy = zip(*(fes['csik'] or [(-9, 0), (9, 0)]))
        def L(X, Y, Z, NX, NY, NZ, n):
            C = np.zeros(X.shape + (3,), np.float32); C[:] = SARGA; R = np.full(X.shape, .28, np.float32); M = np.full(X.shape, .06, np.float32); ln = np.zeros(X.shape, np.float32); a = np.abs(X)
            if n == 'tartaly': return tartfest(g, C, R, M, X, Y, Z, NX, NY)
            if n in ('lokhf', 'sarvf'): C[:] = ZOLD; return C, R, M
            if liv: r_ = liv(C, R, M, X, Y, Z, NX, NY, NZ, n); 
            if liv and r_ is not None: return r_
            if n not in ('test', 'orr', 'hatlap', 'ivl'): return C, R, M
            y = np.interp(Z, cz, cy); C = szin(C, el(y - Y), ZOLD); C = szin(C, sav(Y, y, y + .05), KEK); C = szin(C, sav(Y, y + .05, y + .07), FEHER); o = el(np.abs(NX) - .42, .1); fr = el(-NZ - .3, .1)
            def rag(m, c_, ro, me): nonlocal C, R, M; C = szin(C, m, c_); R = R * (1 - m) + ro * m; M = M * (1 - m) + me * m
            def abl(p, A, B, o_, e=0): c_ = np.mean(p, 0); p2 = [tuple(c_ + (np.array(v) - c_) * (1 + .05 / np.maximum(np.abs(np.array(v) - c_), .15))) for v in p]; rag(polim(A, B, p2) * o_, hx('#17191b'), .55, 0); uvegfest(rag, polim(A, B, p) * o_, A, B, p, e)
            if n in ('test', 'hatlap') or orr:
                for p in fes['sotet']: rag(polim(a, Y, p) * fr, hx('#1b1e21'), .5, .05)
                for rc in fes['racs']: pts, st, col = rc; m = polim(X, Y, pts) * fr; rag(m, hx('#0b0d0e'), .6, 0)
                if n in ('test', 'hatlap'):
                    for p in fes['szvf']: abl(p, X, Y, fr, 1)
                    for p in fes['hszf']: abl(p, X, Y, el(NZ - .3, .1))
                    if fes['szv'] and g.q is not None: z_a, z_b = fes['szv']; rag(sav(Z, z_a - .03, z_b + .03) * np.clip((g.q - 3.2) * 4, 0, 1), hx('#17191b'), .5, 0); uvegfest(rag, sav(Z, z_a, z_b) * np.clip((g.q - 3.4) * 5, 0, 1), X, Y, [(-.95, 1.8), (.95, 3.05)], 1)
                    for p in fes['ablak']: abl(p, Z, Y, o)
                    for p in fes['ajto']: ln = np.maximum(ln, vonalm(Z, Y, p, .007) * o)
                for p in fes['felso']: ln = np.maximum(ln, vonalm(a, Z, p, .007) * el(NY - .35, .1))
                lampafest(fes['flampa'], (), X, Y, NX, NZ, a, rag)
            sar = (1 - sm(Y, .4, 1.1)) * .3; C = szin(C, sar * (R > .1), hx('#6a5f50')); bel = el(-NY - .7, .2) * (Y < 1.6); C = szin(C, bel, hx('#15171a')); g.ln_ = ln; return C, R, M
        if mag: g.mag = mag
        g.kesz(L, mappa)
    JARMU[id] = f
def kapasz(g, z, y0, y1):   # kapaszkodó a fülkeajtó mögött
    for s in (1, -1): x0, x1 = g.vet(z, y0, 'x+', 1.2), g.vet(z, y1, 'x+', 1.2); g.cs([[s * x0, y0, z], [s * (x0 + .05), y0 + .04, z], [s * (x1 + .05), y1 - .04, z], [s * x1, y1, z]], .026, .026, 'muanyag', seg=6)
def kilincsT(g, z, y):
    for s in (1, -1): x = g.vet(z, y, 'x+', 1.2); g.dob([s * (x + .004), y, z], [.02, .07, .22], 'muanyag'); g.dob([s * (x + .022), y + .008, z], [.02, .022, .17], 'dark')
def kulcstarto(g, z, y):   # külső tárolórekesz ajtaja
    for s in (1, -1): x = g.vet(z, y + .2, 'x+', 1.2); g.dob([s * (x - .004), y + .2, z], [.02, .34, .52], 'muanyag'); g.dob([s * (x + .004), y + .2, z], [.02, .30, .48], 'szurke')
def oldalved(g, z0, z1, x=1.14):   # aláfutásgátló korlát
    for s in (1, -1):
        for y in (.55, .82): g.dob([s * x, y, (z0 + z1) / 2], [.03, .10, z1 - z0], 'acel')
        for z in (z0 + .12, z1 - .12): g.cso([s * (x - .02), .5, z], [s * (x - .1), 1.0, z], .025, kind='dark')
def fell(g, z, y0, y1, x, n=2):
    for s in (1, -1):
        for y in np.linspace(y0, y1, n): g.dob([s * x, y, z], [.18, .03, .42], 'szurke')
def napell(g, y, z, W=2.1): g.cs([[-W / 2, y, z + .22], [-W / 2, y + .03, z], [0, y + .05, z - .05], [W / 2, y + .03, z], [W / 2, y, z + .22]], .30, .035, 'muanyag', sima=1, p=5)
def torl(g, y, z, n=3, w=.7):
    for i in range(n): x = (i - (n - 1) / 2) * .72; g.cs([[x + .1, y, z], [x - w * .6, y + .12, z + .02]], .016, .016, 'muanyag', seg=5)
def duda(g, y, z): [(g.forg('krom', [(-.24, .07), (-.2, .045), (.12, .025), (.2, .035), (.24, 0)], s * .32, y, z, kind='krom', pan=None, share='cso_krom', seg=14)) for s in (1, -1)]
def sargav(g, y, z, x=.8): [g.forg('sargal', [(0, .07), (.1, .07), (.13, .04), (.13, 0)], s * x, y, z, axis='y', kind='sargal', pan=None, share='cso_sargal', seg=14) for s in (1, -1)]
KL = lambda x, y, r=.1, **k: dict(x=x, y=y, r=r, jel='elso', **k)
NL = lambda x, y, w, h, **k: dict(x=x, y=y, r=w, h=h, jel='elso', **k)
IX = lambda x, y, w=.12, h=.07, **k: dict(x=x, y=y, r=w, h=h, kind='sargal', keret=None, jel='index', **k)
def nyereg(g, z, y):
    g.forg('dark', [(-.05, 0), (-.05, .5), (0, .52), (.03, .48), (.03, 0)], 0, y, z, axis='y', kind='dark', pan=None, share='cso_dark', seg=28); g.dob([0, y - .02, z + .5], [.5, .06, .5], 'dark'); g.dob([0, y - .12, z], [1.1, .14, .5], 'dark'); [g.cs([[s * .16, y - .02, z - 1.2], [s * .3, y + .3, z - 1.45], [s * .3, y + .12, z - 1.9], [s * .2, y + .55, z - 2.35], [s * .2, y + .75, z - 2.52]], .03, .03, k, sima=2) for s, k in ((1, 'piros'), (-1, 'kekfem'))]
    g.dob([0, y - .02, z - 1.3], [1.3, .03, .8], 'szurke')
# ---- homlokfalas fülke közös alakja
def fulke(z0, z1, H, y0=1.0, yb=.5, W=1.24, r=.5, tz=-1.85, ov=None, zf=None, felso=.12, wf=None, hatra=1.0):
    ov = ov or y0 + .75; return dict(z0=z0, z1=z1, top=H, ov=ov, also=[(z0, yb), (tz + r * 1.11, yb), (tz + r * 1.11 + .02, y0), (z1, y0)], w=[(z0, wf or W * .96), (z0 + .25, W), (z1, W)], wr=[(z0, W * .88), (z1, W * .92)], rr=felso, crown=.05, rc=.10, rh=.05, lag=.03, step=.09, dud=.015, vall=.02, zf=zf, D=1.1)

def x_(g): fell(g, -2.62, .62, .62, 1.12, 1); torl(g, 1.72, g.vet(0, 1.72, 'z-', -3) - .02, 2); kapasz(g, -1.80, 1.2, 1.9); kilincsT(g, -2.05, 1.60); oldalved(g, -.35, 1.05); g.dob([0, 1.0, 1.2], [0, 0, 0]) if 0 else None; duda(g, 2.60, -2.3)
teher('ife', [-1.85, 1.85], .5, .27, 1.86, dict(**fulke(-3.05, -1.25, 2.52, y0=.95, yb=.62, W=1.2, zf=[(.6, .04), (1.0, 0), (1.6, .03), (2.5, .20)], felso=.17), szvf=[[(-1.02, 1.74), (-.95, 2.36), (.95, 2.36), (1.02, 1.74)]], ablak=[[(-2.72, 1.74), (-2.62, 2.32), (-1.95, 2.34), (-1.95, 1.74)], [(-1.78, 1.80), (-1.78, 2.28), (-1.42, 2.28), (-1.42, 1.80)]], hszf=[[(-.6, 1.85), (-.6, 2.25), (.6, 2.25), (.6, 1.85)]],
    ajto=[[(-2.84, 1.68), (-2.84, 1.12), (-2.45, 1.02), (-1.86, 1.02), (-1.86, 2.42), (-2.68, 2.42), (-2.84, 1.68)]], racs=[([(-.66, .98), (-.66, 1.36), (.66, 1.36), (.66, .98)], .045, '#26292c')], lampa=[KL(.86, 1.14, .115), IX(.90, .92)], csik=[(-3.1, .92), (-1.2, .98)], tuk=(-2.75, 1.95), lokh=(.66, .24, 'muanyag')),
    (-2.7, 3.35, .92), 3.4, iker=(1,), felep=lambda g: tartaly(g, -.98, 3.32, 1.12, 2.3, 1.42), tk=[(.92, .72, -.35, .9), (-.95, .72, -.35, .7, .24, dict(kind='dark'))], hl=(1.02, 1.02, 2.36), rsz=('IFE-500', .84, .5), extra=x_, felirat=[(1.1, 1.98, 2.5), (-2.32, 1.28, .75, 'test')], W=2.42)
def x_(g):
    kapasz(g, -2.28, 1.25, 2.0); kilincsT(g, -2.52, 1.66); oldalved(g, .15, .8); fell(g, -3.0, .66, .66, 1.12, 1); torl(g, 1.78, g.vet(0, 1.78, 'z-', -4) - .02, 2); g.cs([[0, 1.8, g.vet(0, 1.8, 'z-', -4) - .004], [0, 2.46, g.vet(0, 2.46, 'z-', -4) - .004]], .04, .02, 'gumi'); duda(g, 2.75, -2.5); sargav(g, 2.70, -2.2); g.cso([1.05, .95, -1.05], [1.05, 1.9, -1.02], .07, kind='dark')
def kamaz(id):
    teher(id, [-2.2, 1.54, 2.86], .51, .28, 2.02, dict(**fulke(-3.55, -1.35, 2.62, y0=1.0, yb=.72, W=1.23, tz=-2.2, zf=[(.7, .03), (1.2, 0), (1.72, .02), (2.62, .16)], felso=.12), szvf=[[(-1.06, 1.80), (-1.02, 2.46), (1.02, 2.46), (1.06, 1.80)]], ablak=[[(-3.2, 1.80), (-3.12, 2.42), (-2.42, 2.42), (-2.42, 1.80)]], hszf=[[(-.6, 1.9), (-.6, 2.35), (.6, 2.35), (.6, 1.9)]],
        ajto=[[(-3.3, 1.72), (-3.3, 1.22), (-2.9, 1.08), (-2.32, 1.08), (-2.32, 2.5), (-3.18, 2.5), (-3.3, 1.72)]], racs=[([(-.92, 1.12), (-.92, 1.52), (.92, 1.52), (.92, 1.12)], .10, '#e5b21d'), ([(-.6, .92), (-.6, 1.04), (.6, 1.04), (.6, .92)], .04, '#26292c')], lampa=[KL(.90, .82, .10, z=-3.66), IX(1.02, 1.62, .1, .1)], csik=[(-3.6, 1.04), (-1.3, 1.10)], tuk=(-3.2, 2.05), lokh=(.80, .30, 'acel', -3.55)),
        (-3.2, 3.85, .98), 3.95, iker=(1, 2), felep=lambda g: tartaly(g, -1.1, 3.88, 1.2, 2.36, 1.5, abr=5), tk=[(.92, .74, -.45, 1.0), (-.95, .74, -.45, .8, .24, dict(kind='dark'))], hl=(1.04, 1.08, 2.44), rsz=('KMZ-532', .60, .5), extra=x_, felirat=[(1.35, 2.08, 2.7), (-2.75, 1.40, .8, 'test')], W=2.48)
kamaz('kamasz')
def x_(g):
    g.terelo(-1.65, 1.08, 2.72, .30); kapasz(g, -2.46, 1.35, 2.2); kilincsT(g, -2.80, 1.73); oldalved(g, .05, 1.2); fell(g, -3.32, .42, .72, 1.16); torl(g, 1.86, g.vet(0, 1.86, 'z-', -4) - .02, 3, .5); napell(g, 2.92, g.vet(0, 2.9, 'z-', -4) - .02); sargav(g, 3.08, -2.6); g.dob([0, 3.12, -3.0], [1.1, .16, .12], 'lencse') if 0 else None; g.dob([1.0, 1.0, -.95], [.5, .7, .5], 'dark')
teher('men', [-2.55, 1.87, 3.23], .52, .30, 2.05, dict(**fulke(-3.98, -1.65, 3.0, y0=1.02, yb=.36, W=1.24, tz=-2.55, zf=[(.4, .10), (.9, .02), (1.3, 0), (1.9, .06), (3.0, .34)], felso=.18), szvf=[[(-1.12, 1.84), (-1.02, 2.72), (1.02, 2.72), (1.12, 1.84)]], ablak=[[(-3.58, 1.86), (-3.36, 2.58), (-2.64, 2.62), (-2.64, 1.86)]],
    ajto=[[(-3.68, 1.78), (-3.68, 1.3), (-3.25, 1.14), (-2.52, 1.14), (-2.52, 2.74), (-3.42, 2.72), (-3.68, 1.78)]], sotet=[[(-.05, .92), (-.05, 1.72), (.86, 1.72), (.72, .92)]], racs=[([(-.74, 1.0), (-.84, 1.42), (.84, 1.42), (.74, 1.0)], .085, '#8a9196'), ([(-.72, .42), (-.72, .60), (.72, .60), (.72, .42)], .05, '#26292c')], flampa=[[(.76, .66), (.76, .90), (1.02, .98), (1.18, .92), (1.16, .66)]], csik=[(-4, .62), (-3.2, .72), (-1.6, 1.12)], tuk=(-3.5, 2.2)),
    (-3.6, 4.2, .98), 4.28, iker=(1, 2), felep=lambda g: tartaly(g, -1.35, 4.2, 1.22, 2.44, 1.72, abr=5), tk=[(.95, .74, -.5, 1.1, .32), (-.95, .74, -.5, 1.0, .3)], hl=(1.04, 1.08, 2.78), rsz=('MEN-440', .52, .5), extra=x_, felirat=[(1.4, 2.24, 3.2), (-3.0, 1.46, .95, 'test')], W=2.5, koszt=.22)
def x_(g):
    for s in (1, -1): g.sarvedo(0, 0, 0, 0) if 0 else None
    g.sarvedo(-1.625, .62, .93, .42, a0=0, a1=165, ra=1.14, kind='muanyag', h=.05); torl(g, 1.92, g.vet(0, 1.92, 'z-', -3) - .02, 2); sargav(g, 2.80, -1.2, .7); g.dob([0, .95, -2.86], [1.3, .28, .16], 'dark'); g.cso([0, .92, -2.95], [0, .92, -3.05], .1, kind='narancs'); g.cso([1.05, 1.05, -.45], [1.05, 2.65, -.42], .06, kind='metal'); fell(g, -.8, .7, 1.0, 1.05)
teher('unimok', [-1.625, 1.625], .62, .38, 1.86, dict(z0=-2.72, z1=-.55, top=[(-2.72, 1.60), (-2.6, 1.70), (-1.95, 1.84), (-1.62, 2.58), (-1.5, 2.68), (-.55, 2.70)], ov=[(-2.72, 1.54), (-1.95, 1.72), (-.55, 1.78)], also=[(-2.72, 1.02), (-1.0, 1.02), (-.55, .98)], w=[(-2.72, .60), (-2.5, .68), (-2.0, .74), (-1.8, 1.02), (-.55, 1.02)], wr=[(-2.72, .5), (-2.0, .62), (-1.62, .88), (-.55, .90)], rr=.10, crown=.04, rc=.08, rh=.05, lag=.04, step=.07, iv=1,
    szvf=[[(-.84, 1.90), (-.78, 2.52), (.78, 2.52), (.84, 1.90)]], ablak=[[(-1.62, 1.86), (-1.46, 2.46), (-.78, 2.48), (-.78, 1.86)]], hszf=[[(-.6, 1.95), (-.6, 2.4), (.6, 2.4), (.6, 1.95)]], ajto=[[(-1.72, 1.74), (-1.72, 1.4), (-1.0, 1.2), (-.68, 1.2), (-.68, 2.58), (-1.5, 2.56), (-1.72, 1.74)]], racs=[([(-.42, 1.14), (-.46, 1.54), (.46, 1.54), (.42, 1.14)], .07, '#26292c')], lampa=[KL(.72, 1.02, .11, z=-2.80), IX(.72, 1.22, .1, .07, z=-2.68)], csik=[(-2.8, 1.18), (-1.6, 1.24), (-.5, 1.4)], tuk=(-1.6, 2.15), lokh=(.95, .24, 'muanyag', -2.72)),
    (-2.6, 2.95, 1.12), 2.98, felep=lambda g: tartaly(g, -.38, 2.95, 1.34, 2.1, 1.25, abr=3), hl=(.86, 1.06, 2.5), rsz=('UNI-435', .78, .55), extra=x_, felirat=[(1.3, 2.02, 2.0), (-1.18, 1.52, .72, 'test')], W=2.15, hy=.95, sarv=1)

# ---- orros teherautók
def sarvlap(g, z0, z1, x, y, w, r, zw, ma=.0, kind='paint', p=3.):   # kiálló első sárvédő
    for s in (1, -1): g.kasztni('sarvf', z0, z1, [(z0, y - .10), (zw - r * .5, y + ma), (zw + r * .5, y + ma), (z1, y - .28)], [(z0, y - .16), (zw - r * .5, y - .08 + ma), (zw + r * .5, y - .08 + ma), (z1, y - .34)], [(z0, y - .36), (zw, y - .36), (z1, y - .50)], w / 2, w / 2 * .9, ivek=[(zw, r, r * 1.15)], rr=.08, crown=.04, rc=.12, rh=.05, step=.09, lag=.09)['P'][..., 0].__iadd__(s * x)
def x_(g):
    sarvlap(g, -2.88, -.95, .92, 1.16, .50, .5, -1.9); fell(g, -.75, .58, .72, 1.05, 1); g.lampa(.90, 1.20, .115, z=-2.94, jel='elso'); g.lampa(1.02, .98, .1, h=.06, kind='sargal', keret=None, z=-2.90, jel='index'); torl(g, 1.72, g.vet(0, 1.74, 'z-', -1.3) - .02, 2, .4); g.cso([-.6, .62, 1.0], [-.6, .62, 1.0], .01) if 0 else None; duda(g, 2.42, -.9)
teher('csepol', [-1.875, 1.875], .52, .26, 1.84, dict(z0=-1.32, z1=.28, top=2.34, ov=1.62, also=.92, w=[(-1.32, .98), (-1.1, 1.06), (.28, 1.06)], wr=[(-1.32, .88), (.28, .92)], rr=.2, crown=.06, rc=.12, rh=.08, lag=.03, step=.08, zf=[(1.6, 0), (2.34, .14)], D=.9, iv=0, szvf=[[(-.86, 1.70), (-.80, 2.18), (-.04, 2.20), (-.04, 1.70)], [(.86, 1.70), (.80, 2.18), (.04, 2.20), (.04, 1.70)]], ablak=[[(-1.02, 1.70), (-.94, 2.16), (-.24, 2.16), (-.24, 1.70)]], hszf=[[(-.5, 1.78), (-.5, 2.12), (.5, 2.12), (.5, 1.78)]],
    ajto=[[(-1.12, 1.6), (-1.12, 1.0), (-.14, 1.0), (-.14, 2.24), (-1.0, 2.24), (-1.12, 1.6)]], racs=[([(-.36, .92), (-.36, 1.50), (.36, 1.50), (.36, .92)], -.062, '#c9cdd0')], csik=[(-3, 1.08), (.4, 1.14)], tuk=(-1.12, 2.0), lokh=(.72, .20, 'acel', -2.98)),
    (-2.9, 3.6, .92), 3.65, iker=(1,), orr=dict(z0=-2.86, z1=-1.2, top=[(-2.86, 1.52), (-2.7, 1.58), (-1.2, 1.70)], ov=[(-2.86, 1.42), (-1.2, 1.56)], also=.86, w=[(-2.86, .44), (-2.6, .50), (-1.2, .70)], wr=[(-2.86, .32), (-1.2, .52)], rr=.12, crown=.05, rc=.08, rh=.02, step=.08), felep=lambda g: tartaly(g, .5, 3.58, 1.12, 2.24, 1.28, abr=3), tk=[(.90, .66, .05, .75)], hl=(.92, 1.0, 2.16), rsz=('CSP-344', .56, .5), extra=x_, felirat=[(2.05, 1.84, 1.95), (-.64, 1.32, .72, 'test')], W=2.36, koszt=.5)
def x_(g):
    sarvlap(g, -2.95, -1.0, .92, 1.18, .56, .5, -1.9, ma=.02); fell(g, -.75, .58, .72, 1.1, 1); torl(g, 1.76, g.vet(0, 1.76, 'z-', -1.3) - .02, 2, .5); g.cso([-1.15, .62, -3.12], [1.15, .62, -3.12], .055, kind='kekfem', seg=10); [g.cso([s * x, .60, -3.14], [s * (x + .12), .48, -3.3], .035, kind='kekfem', r2=.055) for s in (1, -1) for x in (.25, .6, .95)]; [g.cso([s * .7, .62, -3.1], [s * .7, .8, -2.8], .035) for s in (1, -1)]; sargav(g, 2.36, -.5, .6)
teher('zul', [-1.9, 1.9], .5, .27, 1.86, dict(z0=-1.42, z1=.2, top=2.30, ov=1.66, also=.92, w=[(-1.42, 1.0), (-1.15, 1.13), (.2, 1.13)], wr=[(-1.42, .86), (.2, .95)], rr=.24, crown=.06, rc=.2, rh=.08, lag=.03, step=.08, zf=[(1.6, 0), (2.30, .20)], D=.9, iv=0, szvf=[[(-1.02, 1.74), (-.88, 2.16), (.88, 2.16), (1.02, 1.74)]], ablak=[[(-1.02, 1.74), (-.94, 2.12), (-.28, 2.12), (-.28, 1.74)]], hszf=[[(-.55, 1.8), (-.55, 2.1), (.55, 2.1), (.55, 1.8)]],
    ajto=[[(-1.12, 1.64), (-1.12, 1.0), (-.18, 1.0), (-.18, 2.2), (-1.0, 2.2), (-1.12, 1.64)]], racs=[([(-.60, 1.16), (-.60, 1.36), (.60, 1.36), (.60, 1.16)], .05, '#c9cdd0')], lampa=[KL(.74, 1.22, .105, z=-3.02), dict(x=.96, y=1.22, r=.07, kind='sargal', z=-2.98, jel='index')], csik=[(-3, 1.02), (.3, 1.12)], tuk=(-1.12, 2.0), lokh=(.80, .22, 'acel', -3.02)),
    (-2.95, 3.6, .92), 3.65, iker=(1,), orr=dict(z0=-2.98, z1=-1.25, top=[(-2.98, 1.46), (-2.8, 1.56), (-1.25, 1.74)], ov=[(-2.98, 1.38), (-1.25, 1.62)], also=.92, w=[(-2.98, .84), (-2.7, .86), (-1.25, .92)], wr=[(-2.98, .48), (-1.25, .66)], rr=.14, crown=.05, rc=.10, rh=.02, step=.08), felep=lambda g: tartaly(g, .45, 3.58, 1.12, 2.3, 1.32, abr=3), tk=[(.92, .66, .0, .75)], hl=(.96, 1.0, 2.1), rsz=('ZUL-130', .80, .5), extra=x_, felirat=[(2.02, 1.88, 2.0), (-.66, 1.36, .76, 'test')], W=2.42, koszt=.45)
def x_(g):
    for s in (1, -1): g.dob([s * 1.02, 1.52, -2.62], [.62, .05, 1.75], 'paint', name='sarvf', p=12, e=.4); g.dob([s * 1.02, 1.36, -3.48], [.62, .34, .05], 'paint', name='sarvf', p=12); g.cs([[s * 1.02, 1.5, -1.8], [s * 1.02, 1.05, -1.45]], .62, .05, 'paint', name='sarvf', p=6)
    fell(g, -1.35, .75, 1.05, 1.15); g.lampa(1.02, 1.36, .12, z=-3.52, jel='elso'); g.lampa(1.22, 1.56, .1, h=.06, kind='sargal', keret=None, z=-3.45, jel='index'); torl(g, 2.02, g.vet(0, 2.02, 'z-', -1.6) - .02, 2, .4); g.dob([0, .98, -3.62], [1.9, .3, .14], 'dark'); [g.cs([[s * .55, .98, -3.7], [s * .55, .98, -3.84], [s * .42, .98, -3.84]], .05, .05, 'piros') for s in (1, -1)]; g.cso([1.05, 1.1, -.55], [1.05, 2.75, -.52], .075, kind='dark'); g.forg('gumi', [(-.16, .3), (-.18, .5), (0, .62), (.18, .5), (.16, .3)], 0, 1.9, -.42, kind='gumi', pan=None, share='cso_gumi', seg=24)
teher('krasz', [-2.65, 1.95, 3.35], .66, .45, 2.12, dict(z0=-1.72, z1=-.72, top=2.72, ov=1.95, also=1.18, w=[(-1.72, 1.02), (-1.6, 1.08), (-.72, 1.08)], wr=[(-1.72, .95), (-.72, .98)], rr=.10, crown=.04, rc=.05, rh=.04, lag=.02, step=.08, zf=[(1.95, 0), (2.72, .08)], D=.8, iv=0, szvf=[[(-.92, 2.02), (-.88, 2.52), (-.04, 2.52), (-.04, 2.02)], [(.92, 2.02), (.88, 2.52), (.04, 2.52), (.04, 2.02)]], ablak=[[(-1.52, 2.02), (-1.48, 2.52), (-.9, 2.52), (-.9, 2.02)]], hszf=[[(-.5, 2.1), (-.5, 2.45), (.5, 2.45), (.5, 2.1)]],
    ajto=[[(-1.6, 1.26), (-1.6, 2.6), (-.82, 2.6), (-.82, 1.26), (-1.6, 1.26)]], racs=[([(-.46, 1.22), (-.46, 1.88), (.46, 1.88), (.46, 1.22)], -.075, '#26292c')], csik=[(-3.6, 1.44), (-.6, 1.50)], tuk=(-1.55, 2.3)),
    (-3.55, 4.55, 1.12), 4.6, orr=dict(z0=-3.52, z1=-1.66, top=[(-3.52, 1.94), (-1.66, 2.04)], ov=[(-3.52, 1.84), (-1.66, 1.92)], also=1.12, w=[(-3.52, .56), (-1.66, .66)], wr=[(-3.52, .46), (-1.66, .54)], rr=.08, crown=.06, rc=.05, rh=.02, step=.1), felep=lambda g: tartaly(g, .05, 4.52, 1.5, 2.45, 1.42, abr=4), tk=[(1.02, 1.0, -.3, .9, .33), (-1.02, 1.0, -.3, .9, .33)], hl=(.98, 1.24, 2.58), rsz=('KRZ-255', None, .72), extra=x_, felirat=[(2.3, 2.34, 2.5), (-1.2, 1.72, .68, 'test')], W=2.62, hy=1.05, koszt=.6)

# ---- nyerges vontatók
def vont(id, H, zf, szv, abl, racs, fl, sotet=(), csik=None, spoiler=1, yb=.34, W=1.24, kabL=2.25, kiv=None, rsz='HGW-440', tuk=2.25, lam=(), aj=None, felso=.2, koszt=.2, ovs=None, lokh=None, extra2=None, feliry=1.5, tet=None, z0=None):
    tz = -1.85; z0 = z0 or tz - 1.42; z1 = z0 + kabL
    def ex(g):
        nyereg(g, 1.5, 1.24); fell(g, z0 + 1.42 - .52 if 0 else tz - .05, .40, .40, 1.2, 1) if 0 else None; torl(g, szv[0][1] + .04, g.vet(0, szv[0][1] + .04, 'z-', z0) - .02, 3 if szv[0][0] < -1.05 else 2, .5); duda(g, (tet or H) + .10, z0 + .95) if id in ('rabca',) else None; sargav(g, (tet or H) + .06, z0 + .75, .75)
        for s in (1, -1): g.dob([s * 1.12, .72, .45], [.05, .62, 1.55], 'paint', name='kotveny', p=12, e=.3) if spoiler else None
        g.dob([.0, 1.0, 2.85], [.0, .0, .0]) if 0 else None
        kapasz(g, z0 + 1.42, 1.35, tuk); kilincsT(g, z0 + 1.18, 1.80); kulcstarto(g, z1 - .42, 1.12)
        if spoiler: g.terelo(z1, 1.08, H - .42)
        if extra2: extra2(g, z0, z1)
    def lv(C, R, M, X, Y, Z, NX, NY, NZ, n):
        if n == 'kotveny': C[:] = ZOLD; return C, R, M
        if n == 'oldalspoiler': y = np.interp(Z, [z0, z1 + .5], [csik[0][1], csik[-1][1] + .1]); C = szin(C, el(y - Y), ZOLD); return C, R, M
    teher(id, [tz, 1.85], .52, .31, 2.04, dict(**fulke(z0, z1, H, y0=1.0, yb=yb, W=W, r=.52, tz=tz, zf=zf, felso=felso, ov=ovs), szvf=[szv], ablak=[[(z0 + a, b) for a, b in abl]], ajto=[[(z0 + a, b) for a, b in (aj or [(abl[0][0] - .10, abl[0][1] - .08), (abl[0][0] - .10, 1.32), (.75, 1.14), (abl[2][0] + .12, 1.14), (abl[2][0] + .12, abl[2][1] + .12), (abl[1][0] - .06, abl[1][1] + .12), (abl[0][0] - .10, abl[0][1] - .08)])]], racs=racs, flampa=fl, lampa=lam, sotet=sotet, csik=csik, tuk=(z0 + .45, tuk), lokh=lokh),
        (tz - 1.0, 2.7, .98), 2.75, iker=(1,), tk=[(.95, .70, .45, 1.3, .3), (-.95, .70, .45, 1.3, .3)], hl=(1.04, 1.08, H - .22), rsz=(rsz, .52, .5), extra=ex, liv=lv, felirat=[(z0 + .93, feliry - .02, .84, 'test')], W=2.5, koszt=koszt)
vont('rabca', 2.86, [(.5, .02), (1.2, 0), (1.85, .02), (2.86, .20)], [(-1.08, 1.86), (-1.02, 2.62), (1.02, 2.62), (1.08, 1.86)], [(.40, 1.86), (.50, 2.56), (1.18, 2.56), (1.18, 1.86)], [([(-.80, 1.02), (-.80, 1.62), (.80, 1.62), (.80, 1.02)], .10, '#8a9196')], (), csik=[(-3.3, .92), (-1, 1.06)], spoiler=0, yb=.62, lam=[NL(.86, .78, .34, .17, keret='muanyag', z=-3.36), IX(1.10, 1.10, .1, .16)], rsz='RAB-240', felso=.12, koszt=.42, lokh=(.76, .32, 'muanyag', -3.24), tuk=2.15)
def e_(g, z0, z1): napell(g, 2.86, g.vet(0, 2.86, 'z-', z0) - .02); [g.lampa(x, 3.42, .07, keret='krom') for x in (.35, .75)]; [g.cso([s * .92, 1.0, z1 + .16], [s * .92, 3.3, z1 + .16], .065, kind='krom', seg=12) for s in (1, -1)]
vont('szkania', 3.62, [(.35, .10), (.9, .02), (1.4, 0), (1.95, .05), (2.75, .24), (3.62, .75)], [(-1.12, 1.92), (-1.03, 2.74), (1.03, 2.74), (1.12, 1.92)], [(.44, 1.94), (.66, 2.58), (1.30, 2.62), (1.30, 1.94)], [([(-.78, .98), (-.86, 1.78), (.86, 1.78), (.78, .98)], .16, '#b9c0c5'), ([(-.55, .42), (-.55, .58), (.55, .58), (.55, .42)], .05, '#26292c')], [[(.80, .64), (.84, .92), (1.12, 1.00), (1.20, .90), (1.16, .64)]], sotet=[[(-.05, .94), (-.05, 1.84), (.92, 1.84), (.84, .94)]], csik=[(-3.3, .66), (-2.4, .80), (-1, 1.35)], rsz='SZK-730', extra2=e_, feliry=1.52)
def e_(g, z0, z1): napell(g, 2.80, g.vet(0, 2.80, 'z-', z0) - .02); g.cs([[-.78, 1.10, g.vet(-.7, 1.10, 'z-', z0) - .015], [.78, 1.66, g.vet(.7, 1.66, 'z-', z0) - .015]], .03, .035, 'krom')
vont('volvo', 3.58, [(.35, .12), (.9, .03), (1.4, 0), (1.95, .08), (2.75, .34), (3.58, .85)], [(-1.12, 1.88), (-.98, 2.70), (.98, 2.70), (1.12, 1.88)], [(.50, 1.90), (.78, 2.56), (1.34, 2.60), (1.34, 1.90)], [([(-.74, 1.04), (-.80, 1.70), (.80, 1.70), (.74, 1.04)], .055, '#6f777c'), ([(-.62, .42), (-.66, .84), (.66, .84), (.62, .42)], .08, '#26292c')], [[(.84, .70), (.88, 1.02), (1.04, 1.30), (1.17, 1.28), (1.16, .74)]], sotet=[[(-.05, .98), (-.05, 1.76), (.86, 1.76), (.80, .98)]], csik=[(-3.3, .62), (-2.4, .76), (-1, 1.35)], rsz='VLV-540', extra2=e_, feliry=1.52)
def e_(g, z0, z1): napell(g, 2.90, g.vet(0, 2.90, 'z-', z0) - .02); g.cs([[-.80, 1.78, g.vet(.7, 1.78, 'z-', z0) - .015], [.80, 1.78, g.vet(.7, 1.78, 'z-', z0) - .015]], .025, .05, 'krom')
vont('daff', 3.78, [(.35, .08), (.9, .0), (1.5, 0), (2.0, .04), (2.9, .18), (3.78, .55)], [(-1.13, 1.96), (-1.07, 2.82), (1.07, 2.82), (1.13, 1.96)], [(.40, 1.98), (.56, 2.66), (1.28, 2.68), (1.28, 1.98)], [([(-.72, .98), (-.84, 1.70), (.84, 1.70), (.72, .98)], .115, '#aab1b6'), ([(-.6, .42), (-.6, .60), (.6, .60), (.6, .42)], .05, '#26292c')], [[(.76, .68), (.86, .96), (1.16, 1.04), (1.21, .72)]], csik=[(-3.3, .62), (-2.4, .78), (-1, 1.38)], rsz='DAF-530', extra2=e_, feliry=1.54, felso=.16)
def x_(g):
    nyereg(g, 1.7, 1.24); [g.dob([s * 1.2, .72, .55], [.06, .62, 1.75], 'paint', name='kotveny', p=12, e=.3) for s in (1, -1)]; [g.dob([s * 1.0, 2.02, g.vet(1.0, 2.0, 'z-', -3) + .3], [0, 0, 0]) for s in ()]; g.dob([0, 1.12, g.vet(0, 1.12, 'z-', -3.4) - .005], [1.9, .035, .05], 'lencse'); g.dob([0, 1.0, .3], [2.0, .5, 1.2], 'dark')
def lv(C, R, M, X, Y, Z, NX, NY, NZ, n):
    if n == 'kotveny': C[:] = ZOLD; return C, R, M
teher('teszla', [-2.0, 1.45, 2.8], .52, .31, 2.04, dict(z0=-3.55, z1=-.35, top=[(-3.55, 1.36), (-3.45, 1.54), (-3.02, 1.80), (-2.12, 3.02), (-1.65, 3.46), (-1.2, 3.62), (-.35, 3.64)], ov=[(-3.55, 1.26), (-3.05, 1.56), (-2.4, 1.72), (-.35, 1.75)], also=[(-3.55, .36), (-1.4, .34), (-.35, .40)], w=[(-3.55, .98), (-3.35, 1.14), (-2.8, 1.23), (-.35, 1.23)], wr=[(-3.55, .80), (-3.02, .98), (-2.12, .92), (-1.2, 1.02), (-.35, 1.10)], rr=.22, crown=.05, rc=.14, rh=.05, lag=.07, step=.09, dud=.03, ablak=[[(-2.86, 1.78), (-2.20, 2.66), (-1.28, 2.72), (-1.28, 1.78)]], ajto=[[(-1.18, .52), (-1.18, 2.78), (-.45, 2.78), (-.45, .52), (-1.18, .52)]], szv=(-3.0, -2.10), flampa=[[(.60, 1.02), (.66, 1.12), (1.10, 1.18), (1.12, 1.04)]], racs=[([(-.62, .46), (-.56, .62), (.56, .62), (.62, .46)], .05, '#26292c')], csik=[(-3.6, .62), (-2.4, .70), (-1.2, .9), (-.2, 1.9)]),
    (-2.9, 3.35, .98), 3.4, iker=(1, 2), hl=(1.05, 1.05, 3.3), rsz=('TSZ-900', .74, .5), extra=x_, liv=lv, felirat=[(-.82, 2.42, .62, 'test')], W=2.5, koszt=.12)
_t = JARMU['teszla']

# ---- Ikarusz 260: a városi busz, belül víztartályokkal
def busz(mappa):
    g = Auto('ikarosz'); g.koszt = .3; wb = 5.4; r = .5; T = [-2.7, 2.7]; z0, z1 = -5.35, 5.65
    g.kasztni('test', z0, z1, 3.0, 1.30, .42, 1.25, 1.15, ivek=[(z, r, .62) for z in T], zf=[(.4, .06), (.9, 0), (1.4, .02), (2.6, .12), (3.0, .22)], zh=[(1.4, 0), (3.0, .14)], D=1.1, rr=.22, crown=.07, dud=.012, vall=.02, rc=.16, rh=.14, step=.16, lag=.04)
    g.kerekek(T, r, .28, 2.06, 'teher', iker=(1,)); [g.kerekdob(z, r, .62, 0, 1.0 - .28 * (1 if z < 0 else 1.7), y0=.3) for z in T]
    abl = []; aj = [(-4.95, -3.72), (.12, 1.35), (4.25, 5.3)]
    for a, b in ((-3.55, -2.1), (-1.98, -.98), (-.86, 0.0), (1.48, 2.7), (2.82, 4.10)): abl.append((a, b))
    for x, y, r_ in ((.86, .86, .10),): g.lampa(x, y, r_, jel='elso'); g.lampa(.60, .86, .10)
    g.lampa(1.04, .62, .13, h=.07, kind='sargal', keret=None, jel='index'); g.lampa(1.02, .98, .15, h=.42, elol=0, kind='pirosl', keret='muanyag', jel='hatso'); g.lampa(1.02, 1.28, .15, h=.12, elol=0, kind='sargal', keret='muanyag')
    for z_, sg in ((z0, -1), (z1, 1)): ze = g.vet(.2, .55, 'z-' if sg < 0 else 'z+', z_); g.cs([[-1.23, .55, ze - sg * .3], [-1.23, .55, ze - sg * .05], [-1.05, .55, ze + sg * .06], [1.05, .55, ze + sg * .06], [1.23, .55, ze - sg * .05], [1.23, .55, ze - sg * .3]], .08, .2, 'acel', sima=2, p=5)
    torl(g, 1.42, g.vet(0, 1.42, 'z-', z0) - .02, 2, .9); g.tukor(-5.1, 2.05, 1.2, nagy=1); g.rendszam('IKR-260', .72, .72)
    for z in (-2.6, .2, 3.0): g.dob([0, 3.10, z], [.9, .12, .7], 'szurke')
    g.cs([[-1.262, 1.22, -3.5], [-1.262, 1.22, 5.2]], .012, .03, 'krom', seg=6)
    g.forg('dark', [(-.02, 0), (-.02, .16), (.04, .16), (.04, 0)], 1.255, .95, -.55, axis='x', kind='kekfem', pan=None, share='cso_kekfem'); g.matrica(szoveg('260 VÍZJÁRAT', '#f0b91e', FB), 'x+', (-2.8, 2.72), 1.0, ['test']); g.ketoldal(LG, -1.28, 1.06, 1.3, ['test'], nmin=.5)
    tab = szoveg('260  VÍZJÁRAT', '#ffb020', FB)
    def L(X, Y, Z, NX, NY, NZ, n):
        C = np.zeros(X.shape + (3,), np.float32); C[:] = SARGA; R = np.full(X.shape, .28, np.float32); M = np.full(X.shape, .06, np.float32); ln = np.zeros(X.shape, np.float32); a = np.abs(X)
        if n != 'test': return C, R, M
        def rag(m, c_, ro, me): nonlocal C, R, M; C = szin(C, m, c_); R = R * (1 - m) + ro * m; M = M * (1 - m) + me * m
        y = np.interp(Z, [z0, -3, 3, z1], [.74, .66, .70, 1.12]); rag(el(y - Y), ZOLD, .28, .06); rag(sav(Y, y, y + .06), KEK, .28, .06); rag(sav(Y, y + .06, y + .085), FEHER, .28, .06); o = el(np.abs(NX) - .5, .1); fr = el(-NZ - .3, .1); bk = el(NZ - .3, .1)
        def abl_(p, A, B, o_): c_ = np.mean(p, 0); p2 = [tuple(c_ + (np.array(v) - c_) * (1 + .05 / np.maximum(np.abs(np.array(v) - c_), .15))) for v in p]; rag(polim(A, B, p2, 120) * o_, hx('#17191b'), .55, 0); uvegfest(rag, polim(A, B, p, 120) * o_, A, B, p, 0)
        jobb = o * (X > 0); bal = o * (X < 0)
        for a0, b0 in abl: abl_([(a0, 1.38), (a0, 2.42), (b0, 2.42), (b0, 1.38)], Z, Y, o); rag(sav(Y, 2.08, 2.11) * sav(Z, a0, b0) * o, hx('#25292c'), .5, .1)
        for a0, b0 in aj:
            abl_([(a0, 1.38), (a0, 2.42), (b0, 2.42), (b0, 1.38)], Z, Y, bal)
            for k in range(4): w = (b0 - a0) / 4; abl_([(a0 + k * w + .05, .62), (a0 + k * w + .05, 2.38), (a0 + (k + 1) * w - .05, 2.38), (a0 + (k + 1) * w - .05, .62)], Z, Y, jobb)
        abl_([(-1.08, 1.40), (-1.04, 2.50), (-.03, 2.52), (-.03, 1.40)], X, Y, fr); abl_([(1.08, 1.40), (1.04, 2.50), (.03, 2.52), (.03, 1.40)], X, Y, fr); abl_([(-.9, 1.6), (-.88, 2.4), (.88, 2.4), (.9, 1.6)], X, Y, bk)
        rag(polim(X, Y, [(-.72, 2.62), (-.72, 2.86), (.72, 2.86), (.72, 2.62)]) * fr, hx('#0c0d0f'), .2, .1); u = (.5 - X / 1.2); v = .5 - (Y - 2.74) / .17; t = cv2.remap(cv2.resize(tab, (600, 85), interpolation=cv2.INTER_AREA), (u * 600).astype(np.float32), (v * 85).astype(np.float32), cv2.INTER_LINEAR, borderValue=0)[..., 3]; rag(t * fr * (np.abs(u - .5) < .5) * (np.abs(v - .5) < .5), hx('#ffb020'), .4, 0)
        rag(polim(X, Y, [(-.5, 1.02), (-.5, 1.16), (.5, 1.16), (.5, 1.02)]) * fr * (np.abs((Y / .04) % 1 - .5) < .25), hx('#17191b'), .5, 0)
        for z in np.arange(-4.6, 5.4, 1.32): ln = np.maximum(ln, vonalm(Z, Y, [(z, .5), (z, 1.24)], .006) * o)
        for z in np.arange(z0, z1, 1.6): ln = np.maximum(ln, vonalm(Z, X, [(z, -1), (z, 1)], .007) * el(NY - .5, .1))
        sar = (1 - sm(Y, .4, .95)) * .25; C = szin(C, sar * (R > .1), hx('#6a5f50')); C = szin(C, el(-NY - .7, .2) * (Y < 1.2), hx('#15171a')); g.ln_ = ln; return C, R, M
    g.kesz(L, mappa)
JARMU['ikarosz'] = busz

# ---- Robur LO: gömbölyded homlokfalas kisteher dobozos felépítménnyel
def robor():
    def x_(g):
        g.dob([0, 1.98, 1.02], [2.28, 1.90, 3.72], 'paint', name='doboz', p=16, e=.05); torl(g, 1.52, g.vet(0, 1.52, 'z-', -3) - .02, 2, .6)
        [g.grid('doboz', 'test', np.array([[[-1.08, y, z], [1.08, y, z]] for y in np.linspace(1.10, 2.86, 5)]), 1.76, 2.16, kind='paint', N=np.tile([0, 0, n], (5, 2, 1))) for z, n in ((2.888, 1.), (-.848, -1.))]
        for x in (-.55, .55): g.cso([x, 1.2, 2.91], [x, 2.8, 2.91], .018, kind='acel')
        g.ketoldal(LG, 1.05, 2.1, 2.7, ['doboz']); g.matrica(LG, 'z', (0, 0), .01) if 0 else None
    def lv(C, R, M, X, Y, Z, NX, NY, NZ, n):
        if n != 'doboz': return None
        C[:] = hx('#e8e9e4'); y = 1.42 + .16 * np.sin(Z * 1.3 + 1); C = szin(C, el(y - Y, .01), ZOLD); C = szin(C, sav(Y, y, y + .10, .01), SARGA); C = szin(C, sav(Y, y + .13, y + .17, .01), KEK); ln = vonalm(X, Y, [(0, 1.1), (0, 2.9)], .008) * (NZ > .5); g_ = np.maximum(ln, vonalm(np.abs(X), Y, [(1.05, 1.12), (1.05, 2.86), (0, 2.86)], .008) * (NZ > .5)); C = szin(C, g_, hx('#30353a')); return C, R, M
    teher('robor', [-1.515, 1.515], .42, .22, 1.7, dict(z0=-2.75, z1=-.98, top=2.18, ov=1.34, also=[(-2.75, .52), (-1.0, .52), (-.98, .78)], w=[(-2.75, .96), (-2.4, 1.10), (-.98, 1.10)], wr=[(-2.75, .82), (-.98, .94)], rr=.26, crown=.08, rc=.2, rh=.06, lag=.04, step=.08, zf=[(.5, .06), (.9, 0), (1.35, .04), (2.18, .30)], D=1.1, szvf=[[(-.94, 1.46), (-.82, 1.98), (-.03, 2.0), (-.03, 1.46)], [(.94, 1.46), (.82, 1.98), (.03, 2.0), (.03, 1.46)]], ablak=[[(-2.28, 1.46), (-2.16, 1.94), (-1.42, 1.96), (-1.42, 1.46)]], ajto=[[(-2.4, 1.36), (-2.4, .95), (-2.0, .92), (-1.32, .92), (-1.32, 2.04), (-2.24, 2.02), (-2.4, 1.36)]], racs=[([(-.42, .74), (-.36, 1.04), (.36, 1.04), (.42, .74)], .055, '#c9cdd0')], lampa=[KL(.72, .90, .11), IX(.72, .70, .12, .06)], csik=[(-2.8, .96), (-.9, 1.02)], tuk=(-2.2, 1.75), lokh=(.56, .16, 'muanyag')),
        (-2.4, 2.88, .78), 2.92, iker=(1,), tk=[(.85, .58, .0, .7, .24)], hl=(.92, .95, 2.0), rsz=('ROB-300', .60, .5), extra=x_, liv=lv, felirat=[(-1.85, 1.16, .7, 'test')], W=2.3, hy=.78, koszt=.42)
robor()
