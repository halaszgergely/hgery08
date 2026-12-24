"""Traktorok, mopedek és pótkocsik."""
from karosszeria import *
from teher import tartaly, tartfest, alvaz
from szemely import lampafest
JARMU = {}
def alap(X): return np.zeros(X.shape + (3,), np.float32) + SARGA, np.full(X.shape, .28, np.float32), np.full(X.shape, .06, np.float32)
def traktor(id, wb, r0, w0, r1, w1, n0, n1, sz_felni, uj):
    def f(mappa):
        g = Auto(id); g.koszt = .55 if not uj else .3; T = [-wb / 2, wb / 2]; g.kerekek(T, r1, w1, n1, 'traktor', r0=r0, w0=w0, nyt0=n0, szin=sz_felni); a, b = T
        if not uj:   # MTZ-80
            g.kasztni('orr', a - .55, a + 1.42, [(a - .55, 1.42), (a - .4, 1.50), (a + 1.42, 1.57)], [(a - .55, 1.34), (a + 1.22, 1.46)], [(a - .55, .92), (a + 1.22, 1.05)], .30, .27, rr=.07, crown=.02, rc=.05, rh=.02, step=.08); g.dob([0, .74, a + .35], [.36, .5, 1.5], 'dark'); g.dob([0, .78, b - .35], [.5, .62, 1.3], 'dark'); g.dob([0, .62, a - .30], [.42, .34, .5], 'dark'); g.cso([-n0 / 2 + .1, r0, a], [n0 / 2 - .1, r0, a], .07, kind='dark'); g.cso([-n1 / 2, r1, b], [n1 / 2, r1, b], .11, kind='dark', seg=12)
            K = (b - 1.02, b + .30); g.kasztni('fulke', K[0], K[1], 2.50, 1.52, [(K[0], .98), (b - .5, 1.02), (b + .30, 1.55)], .70, .68, rr=.06, crown=.05, rc=.04, rh=.04, step=.08, lag=.02, dud=.0, vall=.01, zf=[(1.5, 0), (2.5, .08)], D=.8); g.dob([0, 2.56, b - .36], [1.52, .09, 1.50], 'paint', name='teto', p=8, e=.4)
            for s in (1, -1): g.cs([[s * n1 / 2, r1 + math.sin(t) * r1 * 1.12, b - math.cos(t) * r1 * 1.12] for t in np.radians(np.linspace(25, 150, 12))], .46, .04, 'paint', name='sarvf', p=6); g.lampa(.34 * 1, 1.24, .085, z=a - .60, jel='elso') if s > 0 else None
            g.cso([.24, 1.5, a + .35], [.24, 2.35, a + .38], .04, kind='dark'); g.cs([[.24, 2.33, a + .38], [.24, 2.42, a + .36], [.24, 2.46, a + .30]], .075, .075, 'dark'); g.cso([-.22, 1.52, a + .1], [-.22, 1.72, a + .1], .07, kind='dark'); g.lampa(.55, 2.42, .06, z=K[0] + .06); g.lampa(.62, 1.60, .1, h=.08, elol=0, kind='pirosl', z=b + .46 if 0 else K[1] + .02, jel='hatso'); g.tukor(K[0] + .1, 2.0, .70, nagy=0); [g.dob([s * .66, .74, b - .9], [.2, .03, .35], 'szurke') for s in (1, -1)]
            abl = [[(K[0] + .10, 1.60), (K[0] + .14, 2.38), (b - .34, 2.40), (b - .34, 1.60)], [(b - .26, 1.64), (b - .26, 2.40), (b + .2, 2.38), (b + .2, 1.68)]]; szv = [[(-.58, 1.62), (-.56, 2.38), (.56, 2.38), (.58, 1.62)]]; aj = [[(K[0] + .05, 1.06), (K[0] + .06, 2.44), (b - .30, 2.44), (b - .30, 1.06)]]; rac = [([(-.22, .98), (-.24, 1.14), (.24, 1.14), (.22, .98)], .04, '#26292c'), ([(-.24, 1.34), (-.24, 1.40), (.24, 1.40), (.24, 1.34)], .03, '#26292c')]; fl = []; fe = [(a + .2, 1.29, .78, 'orr')]
        else:        # Fendt Vario
            g.kasztni('orr', a - .82, a + 1.74, [(a - .82, 1.62), (a - .7, 1.80), (a - .2, 2.02), (a + 1.74, 2.18)], [(a - .82, 1.46), (a - .4, 1.72), (a + 1.35, 1.92)], [(a - .82, 1.02), (a + 1.35, 1.32)], [(a - .82, .36), (a - .5, .44), (a + 1.35, .50)], [(a - .82, .26), (a + 1.35, .40)], rr=.12, crown=.04, rc=.12, rh=.02, step=.09, lag=.08); g.dob([0, 1.0, a + .35], [.5, .75, 1.9], 'dark'); g.dob([0, 1.05, b - .3], [.7, .9, 1.5], 'dark'); g.cso([-n0 / 2 + .15, r0, a], [n0 / 2 - .15, r0, a], .11, kind='dark'); g.cso([-n1 / 2, r1, b], [n1 / 2, r1, b], .15, kind='dark', seg=12); g.dob([0, .78, a - .95], [1.0, .42, .34], 'dark')
            K = (b - 1.30, b + .50); g.kasztni('fulke', K[0], K[1], 3.16, 1.72, [(K[0], 1.35), (b - .7, 1.25), (b + .50, 1.95)], [(K[0], .72), (b - .4, .92), (b + .50, .86)], [(K[0], .74), (b + .50, .84)], rr=.08, crown=.03, rc=.08, rh=.07, step=.09, lag=.03, dud=.0, vall=.01, zf=[(1.7, 0), (3.16, .10)], zh=[(1.9, 0), (3.16, .06)], D=.8); g.dob([0, 3.24, b - .38], [1.92, .16, 2.12], 'paint', name='teto', p=7, e=.45); g.dob([.62, 1.05, b - 1.35], [.45, .75, .9], 'dark', p=5); g.dob([-.62, 1.05, b - 1.35], [.45, .75, .9], 'dark', p=5)
            for s in (1, -1): g.cs([[s * n1 / 2, r1 + math.sin(t) * r1 * 1.1, b - math.cos(t) * r1 * 1.1] for t in np.radians(np.linspace(20, 158, 14))], .72, .06, 'paint', name='sarvf', p=6); g.cs([[s * n0 / 2, r0 + math.sin(t) * r0 * 1.12, a - math.cos(t) * r0 * 1.12] for t in np.radians(np.linspace(40, 160, 10))], .52, .04, 'muanyag', p=6); [g.dob([s * .92, .55 + i * .28, b - 1.35], [.3, .03, .4], 'szurke') for i in range(3)]
            g.cso([.62, 1.6, b - 1.42], [.62, 3.05, b - 1.42], .075, kind='metal', seg=12); [g.lampa(x, 3.24, .13, h=.08, keret='muanyag', z=b - 1.46) for x in (.45, .75)]; g.lampa(.78, 3.24, .13, h=.08, elol=0, keret='muanyag', z=b + .70); g.lampa(.72, 1.98, .2, h=.1, elol=0, kind='pirosl', z=K[1] + .03, jel='hatso'); g.forg('sargal', [(0, .06), (.14, .06), (.17, 0)], -.7, 3.32, b + .4, axis='y', kind='sargal', pan=None, share='cso_sargal'); g.tukor(K[0] + .05, 2.75, .74, nagy=1); g.cs([[0, .82, b + .5], [0, .78, b + 1.0]], .1, .08, 'dark')
            abl = [[(K[0] + .10, 1.62), (K[0] + .18, 3.02), (b - .36, 3.04), (b - .36, 1.62)], [(b - .28, 1.80), (b - .28, 3.04), (b + .36, 3.0), (b + .36, 2.05)]]; szv = [[(-.62, 1.70), (-.64, 3.0), (.64, 3.0), (.62, 1.70)]]; aj = [[(K[0] + .05, 1.42), (K[0] + .1, 3.08), (b - .32, 3.08), (b - .32, 1.42)]]; rac = [([(-.22, 1.10), (-.28, 1.44), (.28, 1.44), (.22, 1.10)], .06, '#26292c')]; fl = [[(.10, 1.50), (.12, 1.62), (.36, 1.62), (.38, 1.46)]]; fe = [(a + .35, 1.68, 1.2, 'orr')]
        g.dob([0, .62 if not uj else .72, b + (.62 if not uj else 1.0)], [.3, .1, .3], 'dark'); [g.cs([[s * .28, r1 * .75, b + .1], [s * .42, .52, b + (.72 if not uj else 1.05)]], .06, .06, 'dark') for s in (1, -1)]
        for p in fl: c = np.mean(p, 0); [g.lampak['elso'].append([s * round(float(c[0]), 3), round(float(c[1]), 3), round(g.vet(c[0], c[1], 'z-', a) - .02, 3), .2, .1]) for s in (1, -1)]
        for z, y, w, n in fe: g.ketoldal(LG, z, y, w, [n], nmin=.4)
        def L(X, Y, Z, NX, NY, NZ, n):
            C, R, M = alap(X); ln = np.zeros(X.shape, np.float32); o = el(np.abs(NX) - .5, .1); fr = el(-NZ - .3, .1)
            def rag(m, c_, ro, me): nonlocal C, R, M; C = szin(C, m, c_); R = R * (1 - m) + ro * m; M = M * (1 - m) + me * m
            if n == 'sarvf': C[:] = ZOLD if uj else SARGA
            elif n == 'teto': C[:] = ZOLD if uj else hx('#eeede6')
            elif n == 'orr':
                y = 1.10 + .06 * (Z - a) if not uj else 1.36 + .12 * (Z - a); rag(el(y - Y), ZOLD, .28, .06); rag(sav(Y, y, y + .03), KEK, .28, .06)
                for pts, st, col in rac: m = polim(X, Y, pts) * fr; f_ = np.abs((Y / st) % 1 - .5) < .24; rag(m, np.where(f_[..., None], hx(col), hx('#0d0f10')), .4, .05)
                gz = sav(Z, a + (.75 if not uj else .95), a + (1.12 if not uj else 1.28)) * sav(Y, y + .08, y + (.30 if not uj else .50)) * o * (np.abs((Y / .035) % 1 - .5) < .26); rag(gz, hx('#17191b'), .5, 0); lampafest(fl, (), X, Y, NX, NZ, np.abs(X), rag)
            elif n == 'fulke':
                rag(np.ones_like(X), hx('#22262a') if uj else SARGA, .4, .05)
                def ab(p, A, B, o_): c_ = np.mean(p, 0); p2 = [tuple(c_ + (np.array(v) - c_) * (1 + .03 / np.maximum(np.abs(np.array(v) - c_), .15))) for v in p]; rag(polim(A, B, p2) * o_, hx('#17191b'), .55, 0); rag(polim(A, B, p) * o_, hx('#0e1a20'), .05, .5)
                for p in szv: ab(p, X, Y, fr); ab([(x * .95, y if y > 2 else y + .25) for x, y in p], X, Y, el(NZ - .3, .1))
                for p in abl: ab(p, Z, Y, o)
                for p in aj: ln = np.maximum(ln, vonalm(Z, Y, p, .006) * o)
            C = szin(C, (1 - sm(Y, .4, 1.4)) * .3 * (R > .1), hx('#6a5f50')); g.ln_ = ln; return C, R, M
        g.testek = [r for r in g.R if r['name'] in ('orr', 'fulke', 'sarvf')]; g.kesz(L, mappa)
    JARMU[id] = f
traktor('belarusz', 2.37, .48, .24, .78, .42, 1.38, 1.55, '#c0281f', 0)
traktor('fendo', 2.98, .74, .46, .98, .66, 1.86, 1.90, '#b01f1f', 1)

# ---- mopedek: 'test', 'villa' (kormányzott rész), k0 / k1 (kerekek)
def moped(id):
    ri = id == 'rigo'
    def f(mappa):
        g = Auto(id); g.koszt = .25; r = .285; zf, zr = -.57, .57; g.node['villa'] = (0, .88, -.40); V = 'villa'; g.kerekR = r; g.nyt = 0; g.teng = [zf, zr]
        for i, z in enumerate((zf, zr)):
            nd = f'k{i}'; g.node[nd] = (0, r, z); th = np.linspace(0, 2 * np.pi, 41)
            g.cs([[0, r + math.sin(t) * (r - .032), z + math.cos(t) * (r - .032)] for t in th], .062, .062, 'gumi', node=nd, seg=10); g.cs([[0, r + math.sin(t) * (r - .066), z + math.cos(t) * (r - .066)] for t in th], .042, .022, 'krom', node=nd, seg=8)
            g.forg('metal', [(-.055, 0), (-.055, .035), (-.03, .062), (.03, .062), (.055, .035), (.055, 0)], 0, r, z, node=nd, axis='x', kind='metal', pan=None, share='cso_metal', seg=16)
            for k in range(20): t = k / 20 * 2 * np.pi; u = t + (.5 if k % 2 else -.5); s = 1 if k % 4 < 2 else -1; g.cso([s * .035, r + math.sin(u) * .05, z + math.cos(u) * .05], [0, r + math.sin(t) * (r - .07), z + math.cos(t) * (r - .07)], .0024, node=nd, kind='krom', seg=4)
            g.kk.append(dict(x=0, y=r, z=z, r=r, w=.062, t=i))
        c = lambda *P, d=.03, k='paint', n='test', nm=None, sm_=1: g.cs(P, d, d, k, node=n, sima=sm_, name=nm)
        # villa, kormány, lámpa, első sárvédő
        for s in (1, -1): c([s * .055, .84, -.41], [s * .055, .60, -.485], [s * .05, r, zf], d=.032, k='krom', n=V, sm_=0); g.cso([s * .055, .62, -.478], [s * .055, .44, -.53], .021, node=V, kind='dark')
        g.dob([0, .84, -.405], [.16, .025, .06], 'metal', node=V); c([0, .84, -.40], [0, 1.02, -.36], d=.03, k='metal', n=V); c([-.34, 1.045, -.325], [-.22, 1.075, -.365], [-.06, 1.02, -.36], [.06, 1.02, -.36], [.22, 1.075, -.365], [.34, 1.045, -.325], d=.022, k='krom', n=V, sm_=2)
        for s in (1, -1): g.cso([s * .25, 1.068, -.355], [s * .355, 1.043, -.32], .017, node=V, kind='gumi', seg=10); c([s * .22, 1.06, -.395], [s * .33, 1.03, -.375], d=.010, k='metal', n=V); c([s * .17, 1.06, -.37], [s * .22, 1.24, -.37], d=.007, k='metal', n=V); g.forg('muanyag', [(-.012, .045), (0, .05), (.01, .045), (.01, 0)], s * .225, 1.27, -.37, node=V, kind='muanyag', pan=None, share='cso_muanyag', seg=16)
        if ri: g.loft('lampahaz', [[-.62, .062, .062, .062, .92], [-.57, .07, .07, .07, .92], [-.48, .05, .05, .05, .92], [-.44, .01, .01, .01, .92]], node=V, pan=None, seg=20)
        else: g.loft('lampahaz', [[-.60, .075, .055, .055, .93, 4], [-.55, .085, .07, .065, .93, 4], [-.46, .07, .06, .05, .94, 3.4], [-.42, .01, .01, .01, .95]], node=V, pan=None, seg=20)
        g.lampa(0, .92 if ri else .93, .058, z=-.615 if ri else -.605, par=0, jel='elso'); [g.R[-q].__setitem__('node', V) for q in (1, 2)]; g.dob([0, 1.0 if ri else 1.005, -.47], [.085, .02, .07], 'dark', node=V)
        g.cs([[0, r + math.sin(t) * (r + .035), zf - math.cos(t) * (r + .035)] for t in np.radians(np.linspace(28, 168, 14))], .10, .012, 'krom' if ri else 'paint', node=V, name=None if ri else 'sarvf', p=3)
        # váz
        W = 'vaz'
        if ri: c([0, .86, -.39], [0, .55, -.22], [0, .34, -.04], [0, .30, .14], d=.042, nm=W, sm_=2); c([0, .80, -.38], [0, .68, .05], [0, .58, .30], d=.034, nm=W, sm_=1); c([0, .32, .10], [0, .74, .28], d=.032, nm=W); g.loft('tank', [[-.34, .02, .02, .02, .80], [-.29, .075, .07, .06, .80, 2.4], [-.10, .10, .085, .075, .775, 2.6], [.06, .08, .06, .055, .73, 2.6], [.13, .02, .02, .02, .70]], pan=None, seg=24); g.forg('krom', [(0, .028), (.02, .028), (.028, 0)], 0, .878, -.18, axis='y', kind='krom', pan=None, share='cso_krom')
        else: c([0, .87, -.39], [0, .60, -.27], [0, .42, -.08], [0, .40, .20], d=.075, nm=W, sm_=2); c([0, .40, .12], [0, .80, .27], d=.036, nm=W); g.loft('burkolat', [[-.12, .02, .02, .02, .46], [-.06, .085, .09, .07, .46, 3], [.14, .10, .13, .09, .47, 3], [.34, .085, .12, .07, .50, 3], [.42, .02, .02, .02, .52]], pan=None, seg=24)
        for s in (1, -1): c([s * .055, .36, .16], [s * .062, .34, .36], [s * .06, r, zr], d=.028, nm=W); c([s * .055, .60 if ri else .70, .27], [s * .065, .62, .42], [s * .062, r, zr], d=.022, nm=W); g.cso([s * .075, .66, .47], [s * .068, .33, .56], .022, kind='krom', seg=10); g.cso([s * .075, .60, .487], [s * .07, .42, .537], .028, kind='dark', seg=10)
        # motor, kipufogó, pedálok, lánc
        g.forg('metal', [(-.085, 0), (-.085, .075), (-.05, .095), (.05, .095), (.085, .075), (.085, 0)], 0, .29, .06, axis='x', kind='metal', pan=None, share='cso_metal', seg=22); [g.dob([0, .345 + i * .017, -.045 - i * .012], [.13, .007, .11], 'metal') for i in range(6)]; g.cso([0, .33, -.03], [0, .45, -.11], .036); g.dob([0, .44, .10], [.09, .08, .12], 'dark', p=4)
        c([.04, .36, -.10], [.07, .24, -.10], [.10, .20, .05], [.105, .215, .22], d=.024, k='krom', sm_=2); g.forg('kipuf', [(.16, .02), (.20, .036), (.56, .040), (.62, .028), (.70, .012), (.70, 0)], .105, .225, 0, kind='krom', pan=None, share='cso_krom', seg=16)
        for s, a in ((1, .7), (-1, .7 + math.pi)): e = [s * .13, .28 + math.sin(a) * -.15, .10 + math.cos(a) * .15]; g.cso([s * .09, .28, .10], [s * .115, .28, .10], .014); c([s * .115, .28, .10], e, d=.014, k='krom', sm_=0); g.dob([s * .175, e[1], e[2]], [.09, .02, .06], 'gumi')
        c([-.075, .31, .10], [-.075, .325, zr], d=.008, k='dark', sm_=0); c([-.075, .24, .10], [-.075, .25, zr], d=.008, k='dark', sm_=0); g.dob([-.09, .285, .33], [.012, .07, .46], 'paint', name='lanc', p=4, e=.4); c([.02, .30, .16], [.13, .13, .22], [.17, .02, .20], d=.014, k='metal')
        # ülés, csomagtartó, hátsó sárvédő, lámpa
        if ri: g.loft('nyereg', [[.13, .02, .02, .02, .80], [.17, .05, .035, .03, .80, 2.4], [.30, .115, .045, .035, .81, 2.6], [.42, .12, .05, .035, .815, 2.8], [.47, .02, .02, .02, .81]], kind='gumi', pan=None, share='cso_gumi', seg=20); g.cso([0, .60, .25], [0, .79, .30], .016, kind='krom')
        else: g.loft('nyereg', [[.06, .02, .02, .02, .80], [.10, .085, .035, .04, .80, 3], [.40, .115, .045, .04, .815, 3.2], [.60, .11, .05, .04, .83, 3.2], [.65, .02, .02, .02, .83]], kind='gumi', pan=None, share='cso_gumi', seg=20)
        z0 = .48 if ri else .66
        for s in (1, -1): c([s * .10, .80, z0 - .02], [s * .10, .80, .96], d=.014, k='krom', sm_=0); c([s * .10, .80, .90], [s * .07, r + .02, zr], d=.012, k='krom', sm_=0)
        for z in np.linspace(z0, .96, 5 if ri else 4): g.cso([-.10, .80, z], [.10, .80, z], .006, kind='krom', seg=6)
        c([-.10, .80, .96], [-.09, .87, 1.0], [.09, .87, 1.0], [.10, .80, .96], d=.012, k='krom', sm_=1); g.cs([[0, r + math.sin(t) * (r + .04), zr - math.cos(t) * (r + .04)] for t in np.radians(np.linspace(35, 178, 16))], .11, .012, 'krom' if ri else 'paint', name=None if ri else 'sarvf', p=3)
        c([0, .80, .93], [0, .66, .89], [0, .46, .885], d=.02, k='dark', sm_=1); g.lampa(0, .60, .055, h=.05, elol=0, kind='pirosl', keret='muanyag', par=0, z=.90, jel='hatso'); im = szoveg('HGW 13' if ri else 'HGW 21', '#15181c', FB, 120); g.rsz = np.ones((120, 200, 4), np.float32); k = cv2.resize(im, (170, 70)); g.rsz[25:95, 15:185, :3] = g.rsz[25:95, 15:185, :3] * (1 - k[..., 3:]) + k[..., :3] * k[..., 3:]; g.dob([0, .49, .905], [.13, .085, .008], 'muanyag'); g.grid('rendszam', 'test', np.array([[[-.06, .528, .912], [-.06, .452, .912]], [[.06, .528, .912], [.06, .452, .912]]]), .3, .18, kind='paint', N=np.tile([0, 0, 1.], (2, 2, 1)), share='rendszam')
        if ri:   # oldalkosár a második ballonnak
            x0, x1, y0, y1, za, zb = .15, .47, .44, .74, .38, .74
            for y in np.linspace(y0, y1, 6): c([x0, y, za], [x1, y, za], [x1, y, zb], [x0, y, zb], [x0, y, za], d=.009 if y < y1 - .01 else .016, k='krom', sm_=0)
            for q in np.linspace(0, 1, 6): x = lerp(x0, x1, q); z = lerp(za, zb, q); [g.cso([x, y0, zz], [x, y1, zz], .004, kind='krom', seg=5) for zz in (za, zb)]; [g.cso([xx, y0, z], [xx, y1, z], .004, kind='krom', seg=5) for xx in (x0, x1)]; g.cso([x, y0, za], [x, y0, zb], .004, kind='krom', seg=5)
            c([.10, .80, .56], [x0, y1, .56], d=.012, k='krom', sm_=0); c([.065, .45, .54], [x0, y0 + .03, .56], d=.012, k='krom', sm_=0)
        g.ketoldal(LG, *((-.12, .775, .17) if ri else (.14, .48, .25)), ['tank' if ri else 'burkolat'], nmin=.3); g.testek = [r for r in g.R if r['node'] == 'test']
        def L(X, Y, Z, NX, NY, NZ, n):
            C, R, M = alap(X)
            if n == 'tank': C = szin(C, el(.745 + .06 * (-Z) - Y), ZOLD)
            elif n == 'burkolat': C = szin(C, el(.41 - Y + .1 * (Z - .1)), ZOLD); C = szin(C, sav(Y, .41 + .1 * (Z - .1), .418 + .1 * (Z - .1)), KEK)
            elif n == 'lampahaz': C[:] = ZOLD
            elif n == 'lanc': C[:] = ZOLD
            return C, R, M
        g.kesz(L, mappa, q=1024)
    JARMU[id] = f
moped('babetto'); moped('rigo')

# ---- tartálypótkocsi (a királycsap az origóban) és lajtok
def potkocsi(mappa):   # 12 m-es nyerges tartálypótkocsi; tz: a tengelycsoport közepe
    g = Auto('potkocsi'); g.koszt = .25; L, tz, r, y0 = 12.0, 7.6, .5, 1.25; g.kerekek([tz - 1.31, tz, tz + 1.31], r, .36, 2.06, 'teher')
    tartaly(g, -.9, L - .9, y0 + .05, 2.48, 2.0, abr=7, jaro=1, csap=0); alvaz(g, -.6, L - .95, y0 - .08, [0, tz - 1.31, tz, tz + 1.31][1:], r, x=.5, h=.3); g.forg('dark', [(-.18, 0), (-.18, .05), (0, .06), (0, .7), (.04, .7), (.04, 0)], 0, y0 - .1, 0, axis='y', kind='dark', pan=None, share='cso_dark', seg=24)
    for s in (1, -1):
        g.dob([s * .82, .62, 1.75], [.12, 1.1, .12], 'szurke'); g.dob([s * .82, .06, 1.75], [.3, .05, .28], 'szurke'); [g.cso([s * 1.2, y, 2.4], [s * 1.2, y, 5.6], .03, kind='acel') for y in (.5, .78)]; [g.cso([s * 1.2, .45, z], [s * 1.2, 1.2, z], .025, kind='acel') for z in (2.5, 4, 5.5)]; g.dob([s * 1.0, .70, 3.1], [.4, .5, .9], 'szurke', p=8)
        for z in np.arange(-.3, L - 1.2, 1.4): g.dob([s * 1.235, 1.12, z], [.02, .05, .1], 'sargal')
    for z in (tz - 1.31, tz, tz + 1.31): g.sarvedo(z, r, 1.03, .42, a0=25, a1=155, ra=1.14)
    z = L - .86; g.dob([0, .62, z - .06], [2.4, .16, .1], 'dark'); g.lampa(1.0, .86, .34, h=.15, elol=0, kind='pirosl', keret='muanyag', z=z, jel='hatso'); g.lampa(.70, .86, .14, h=.13, elol=0, kind='sargal', keret='muanyag', z=z, jel='index'); [g.cso([s * .25, 1.15, z - .35], [s * .25, 1.15, z], .08, kind='piros' if s > 0 else 'kekfem', seg=12) for s in (1, -1)]; g.cs([[1.05, .95, 9.3], [1.08, .8, 7.4 + 3], [1.05, .95, 11]], .12, .12, 'narancs') if 0 else None; g.rendszam('HGW-9T1', None, .84, z1=z); g.ketoldal(LG, 4.9, 2.42, 5.2, ['tartaly'], nmin=.35); g.testek = [r for r in g.R if r['name'] == 'tartaly']
    def Lv(X, Y, Z, NX, NY, NZ, n): C, R, M = alap(X); return tartfest(g, C, R, M, X, Y, Z, NX, NY) if n == 'tartaly' else (C, R, M)
    g.kesz(Lv, mappa)
JARMU['potkocsi'] = potkocsi
def lajt(id, L, tz, teng, r, w, D, H):
    def f(mappa):
        g = Auto(id); g.koszt = .5; y0 = r * 1.5; g.kerekek(teng, r, w, D + .55, 'traktor', szin='#d9dcdd'); g.cs([[0, .55, -.05], [0, .56, .4], [0, y0 + .02, 1.5]], .13, .13, 'dark', sima=1); g.forg('dark', [(-.03, .04), (-.03, .085), (.03, .085), (.03, .04)], 0, .55, -.1, axis='y', kind='dark', pan=None, share='cso_dark'); [g.cs([[s * .06, .56, .35], [s * D * .32, y0, 1.6]], .09, .09, 'dark') for s in (1, -1)]; g.dob([.3, .35, .55], [.09, .7, .09], 'szurke')
        tartaly(g, 1.3, L - .2, y0 + .02, D * 1.06, H, abr=3 if L < 6 else 5, jaro=L > 6, letra=1); alvaz(g, 1.4, L - .3, y0 - .05, [0] + list(teng), r, x=.36, h=.2) if 0 else [g.dob([s * .36, y0 - .02, (L + 1.1) / 2], [.1, .2, L - 1.6], 'dark') for s in (1, -1)]
        for z in teng: g.cso([-(D + .55) / 2, r, z], [(D + .55) / 2, r, z], .07, kind='dark'); g.sarvedo(z, r, (D + .55) / 2, w * 1.12, a0=25, a1=155, ra=1.12, kind='paint', name='sarvf')
        z = L - .12; g.dob([0, .68, z - .08], [D * 1.1, .12, .08], 'dark'); g.lampa(D * .46, .84, .2, h=.12, elol=0, kind='pirosl', keret='muanyag', z=z, jel='hatso'); g.lampa(D * .32, .84, .1, h=.1, elol=0, kind='sargal', keret='muanyag', z=z, jel='index'); g.ketoldal(LG, (1.3 + L - .2) / 2, y0 + H * .62, min(L * .36, 2.7), ['tartaly'], nmin=.35); g.testek = [r_ for r_ in g.R if r_['name'] == 'tartaly']
        def Lv(X, Y, Z, NX, NY, NZ, n):
            C, R, M = alap(X)
            if n == 'tartaly': C, R, M = tartfest(g, C, R, M, X, Y, Z, NX, NY); m = (np.abs(C - hx('#d3d8da')).sum(2) < .02)[..., None]; C = np.where(m, hx('#e9ebe8'), C); M = np.where(m[..., 0], .08, M)
            elif n == 'sarvf': C[:] = ZOLD
            return C, R, M
        g.kesz(Lv, mappa)
    JARMU[id] = f
lajt('lajt', 5.0, 4.4 - 1.0 if 0 else 3.6, [3.6], .5, .34, 1.45, 1.35); lajt('nagylajt', 8.5, 6.0, [5.2, 6.6], .62, .48, 2.0, 1.95)
