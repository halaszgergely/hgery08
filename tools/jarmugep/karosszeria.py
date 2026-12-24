"""HGWS Vízfuvar – járműkészítő: karosszéria oldalprofilból (tető, övvonal, küszöb, szélességek), kerékívekkel; a festés a legigep/keszlet.py térbeli festője.
Orr −Z, fel +Y, jobb +X; az origó a tengelytáv közepe, a talaj y = 0."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'legigep'))
from keszlet import *
import trimesh
IFB = '/usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf'
LG, EMB = logo(), logo(False)
el = lambda d, w=.006: np.clip(d / w + .5, 0, 1)
sav = lambda v, a, b, w=.006: el(v - a, w) * el(b - v, w)
def szin(C, m, c, a=1.): m = np.clip(m, 0, 1)[..., None] * a; return C * (1 - m) + np.asarray(c, np.float32) * m
def polim(A, B, pts, ppm=220):
    p = np.array(pts, float); o = p.min(0) - .05; s = np.ceil((p.max(0) - o + .05) * ppm).astype(int); im = np.zeros((s[1], s[0]), np.uint8); cv2.fillPoly(im, [np.round((p - o) * ppm * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    k = cv2.GaussianBlur(im, (0, 0), 3.2); im = np.clip((k.astype(np.float32) - 105) * 6, 0, 255).astype(np.uint8)      # lekerekített sarkok
    return cv2.remap(im, ((A - o[0]) * ppm).astype(np.float32), ((B - o[1]) * ppm).astype(np.float32), cv2.INTER_LINEAR, borderValue=0).astype(np.float32) / 255
def vonalm(A, B, pts, w=.005):   # töröttvonal távolságmaszk
    m = np.zeros(A.shape, np.float32)
    for (a, b), (c, d) in zip(pts, pts[1:]): l2 = max((c - a) ** 2 + (d - b) ** 2, 1e-9); t = np.clip(((A - a) * (c - a) + (B - b) * (d - b)) / l2, 0, 1); m = np.maximum(m, np.clip(1.5 - np.hypot(A - a - t * (c - a), B - b - t * (d - b)) / w, 0, 1))
    return m
def uvegfest(rag, m, A, B, p, elol=0):   # üveg: égbolt-tükröződés, mögötte sejthető ülések, kormány
    P = np.array(p, float); a0, b0 = P.min(0); a1, b1 = P.max(0); h = b1 - b0; t = np.clip((B - b0) / h, 0, 1)[..., None]; c = hx('#0d1519') * (1 - t) + hx('#3d5663') * t; s = np.zeros(A.shape, np.float32)
    lek = lambda x, y, w, l: np.clip((1 - np.maximum(np.abs(A - x) / w, np.abs(B - y) / l)) * 8, 0, 1)
    if elol:
        for x in (-.30 * (a1 - a0), .30 * (a1 - a0)) if a0 < 0 < a1 else ((a0 + a1) / 2,): s = np.maximum(s, np.maximum(lek(x, b0 + h * .22, (a1 - a0) * .14, h * .38), lek(x, b0 + h * .72, (a1 - a0) * .07, h * .12)))
        if a0 < 0: x = -.30 * (a1 - a0) if a1 > 0 else (a0 + a1) / 2; d = np.hypot(A - x, (B - b0 - h * .02) * 1.25); s = np.maximum(s, np.clip(1.5 - np.abs(d - h * .36) / (h * .035), 0, 1))
    elif a1 - a0 > .3: w = min(.12, (a1 - a0) * .2); x = a1 - w * 1.5; s = np.maximum(lek(x + (B - b0) * .15, b0 + h * .2, w, h * .42), lek(x + h * .15, b0 + h * .76, w * .6, h * .12))
    c = c * (1 - s[..., None] * .8) + hx('#06090b') * s[..., None] * .8; f = np.clip(1 - np.abs((A - a0) - (B - b0) * .55 - (a1 - a0) * .42) / ((a1 - a0) * .09 + .01), 0, 1) * .16; c = c + hx('#a9c3d0') * f[..., None]; rag(m, c, .05, .2)
class Auto(Gep):
    def __init__(s, nev, **k): super().__init__(nev, k); s.kk = []; s.testek = []; s.lampak = dict(elso=[], hatso=[], index=[])
    # keresztmetszetsor: a paraméterek (z, érték) töröttvonalak
    def kasztni(s, name, z0, z1, top, ov, also, w, wr, ivek=(), zf=None, zh=None, D=1., rr=.1, crown=.03, dud=.035, vall=.03, rc=.09, rh=.09, step=.055, lag=.05, pan=None, dens=1., kerekit=.03, node='test'):
        f = lambda t: (lambda z: np.full_like(np.asarray(z, float), t) if np.isscalar(t) else np.interp(z, [a for a, _ in t], [b for _, b in t]))
        fs = {k: f(v) for k, v in dict(top=top, ov=ov, also=also, w=w, wr=wr, rr=rr, crown=crown).items()}; dz = np.linspace(-2, 2, 17); gw = np.exp(-dz ** 2 / 2); gw /= gw.sum()
        S = lambda k, z: sum(q * fs[k](np.clip(z + d * lag, z0, z1)) for q, d in zip(gw, dz))
        Z = list(np.linspace(z0 + rc, z1 - rh, int((z1 - z0) / step)))
        for zw, r, ra in ivek: Z += list(zw + ra * np.cos(np.linspace(0, np.pi, 15)) * .999) + [zw - ra - .004, zw + ra + .004]
        Z = np.unique(np.round([z for z in Z if z0 + rc <= z <= z1 - rh], 4)); Z = Z[np.concatenate([[True], np.diff(Z) > .003])]
        zfe = f(zf) if zf else lambda y: 0 * np.asarray(y, float); zhe = f(zh) if zh else lambda y: 0 * np.asarray(y, float); sm1 = lambda t: 1 - np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
        def ring(z):
            yt, yo, ya, W, Wr, R, cr = [float(S(k, z)) for k in ('top', 'ov', 'also', 'w', 'wr', 'rr', 'crown')]; yt = max(yt, yo + .012); yb = ya
            for zw, r, ra in ivek:
                if abs(z - zw) < ra: yb = max(yb, r + math.sqrt(ra * ra - (z - zw) ** 2))
            yb = min(yb, yo - .04); h = yo - ya; ym = ya + h * .55; wd = lambda y: W * (1 - dud * ((y - ym) / max(h * .5, .05)) ** 2)
            P = [(0, yb), (W * .5, yb), (wd(yb) - kerekit * 1.6, yb), (wd(yb) - kerekit * .35, yb + kerekit * .3)]; Q = [0, .3, .6, .9]
            for i, t in enumerate(np.linspace(0, 1, 9)): y = lerp(yb + kerekit, yo - .012, t); P.append((wd(y), y)); Q.append(1 + t * .95)
            wo = wd(yo) - vall; R = min(R, (yt - yo) * .9); P.append((wo + vall * .45, yo - .001)); Q.append(2)
            wr_ = min(Wr, wo)
            for t in (0.02, .25, .5, .75, 1): P.append((lerp(wo, wr_, t ** 1.15), lerp(yo + .004, yt - R, t))); Q.append(2.1 + t * .9)
            for t in (.25, .5, .75, 1): a, b, c = (wr_, yt - R), (wr_ - R * .12, yt - R * .02), (max(wr_ - R * 1.7, wr_ * .4), yt); P.append(tuple((1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * np.array(b) + t * t * np.array(c))); Q.append(3 + t)
            xe = P[-1][0]
            for t in (.25, .5, .75, 1): x = xe * (1 - t); P.append((x, yt + cr * (1 - (x / max(xe, 1e-6)) ** 2))); Q.append(4 + t)
            return np.array(P), np.array(Q)
        R_, zz = [], []
        for z in Z: P, Q = ring(z); R_.append(P); zz.append(z)
        def cap(P, zb, irany, r_, f_):   # lekerekített zárófal
            yc = (P[:, 1].min() + P[:, 1].max()) / 2; out = []
            for k in (.2, .45, .7, .9, 1): a = k * np.pi / 2; ins = r_ * (1 - math.cos(a)); q = P.copy(); q[:, 0] = np.maximum(P[:, 0] - ins * (P[:, 0] > .001), 0); q[:, 1] = P[:, 1] + np.sign(yc - P[:, 1]) * np.minimum(ins, np.abs(yc - P[:, 1]) * .8); out.append((q, zb + irany * r_ * math.sin(a)))
            e = out[-1][0]; z = out[-1][1]
            for k in (.8, .55, .3, .0): q = e.copy(); q[:, 0] *= k; q[:, 1] = yc + (e[:, 1] - yc) * k; out.append((q, z))
            return out
        A = cap(R_[0], zz[0], -1, rc, None)[::-1]; B = cap(R_[-1], zz[-1], 1, rh, None); allp = [a for a, _ in A] + R_ + [b for b, _ in B]; allz = [a for _, a in A] + zz + [b for _, b in B]; n = len(allp[0]); G = np.zeros((len(allp), 2 * n - 1, 3))
        for i, (P, z) in enumerate(zip(allp, allz)):
            x = np.concatenate([P[:, 0], -P[::-1][1:, 0]]); y = np.concatenate([P[:, 1], P[::-1][1:, 1]]); G[i, :, 0], G[i, :, 1] = x, y; G[i, :, 2] = z + zfe(y) * sm1((z - z0) / D) - zhe(y) * sm1((z1 - z) / D)
        d = np.linalg.norm(np.diff(G, axis=0), axis=2).max(1); u = np.concatenate([[0], np.cumsum(d + 1e-6)]); dv = np.linalg.norm(np.diff(G, axis=1), axis=2); dv = np.percentile(dv, 90, axis=0) + 1e-5; v = np.concatenate([[0], np.cumsum(dv)])
        r = s.grid(name, node, G, u[-1], v[-1], us=u / u[-1], vs=v / v[-1], kind='paint', pan=pan, dens=dens); q = np.concatenate([Q, Q[::-1][1:]]); r['Q'] = np.tile(q[None], (len(G), 1)); s.testek.append(r); s._ray = None; return r
    def _m(s):
        if s._ray is None:
            T = []
            for r in s.testek: P = r['P']; a, b, c, d = P[:-1, :-1], P[:-1, 1:], P[1:, :-1], P[1:, 1:]; T.append(np.concatenate([np.stack([a, b, c], 2).reshape(-1, 3, 3), np.stack([b, d, c], 2).reshape(-1, 3, 3)]))
            T = np.concatenate(T); T = T[np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) > 1e-9]; s._ray = trimesh.Trimesh(T.reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3), process=False).ray
        return s._ray
    def vet(s, a, b, dir_, alap):   # felület helye: 'z-' elölről, 'z+' hátulról, 'x' oldalról
        o, d = {'z-': ((a, b, -20), (0, 0, 1)), 'z+': ((a, b, 20), (0, 0, -1)), 'x+': ((20, b, a), (-1, 0, 0)), 'y+': ((a, 20, b), (0, -1, 0))}[dir_]; L, _, _ = s._m().intersects_location([o], [d], multiple_hits=False); return float(L[0][{'z': 2, 'x': 0, 'y': 1}[dir_[0]]]) if len(L) else alap
    def cs(s, pts, w, h, kind='krom', node='test', seg=10, sima=0, name=None, p=2.):   # elliptikus keresztmetszetű rúd töröttvonal mentén; w: vízszintes, h: függőleges vastagság
        P = np.array(pts, float)
        if sima:
            for _ in range(sima): Q = [P[0]]; [Q.extend([lerp(a, b, .25), lerp(a, b, .75)]) for a, b in zip(P, P[1:])]; Q.append(P[-1]); P = np.array(Q)
        T = np.gradient(P, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); th = np.linspace(0, 2 * np.pi, seg + 1); R = []; l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
        for i, (q, t) in enumerate(zip(P, T)):
            up = np.array([0, 1., 0]) if abs(t[1]) < .9 else np.array([0, 0, 1.]); a = np.cross(t, up); a /= np.linalg.norm(a); b = np.cross(a, t); sg = lambda v: np.sign(v) * np.abs(v) ** (2 / p); o = np.array([a * sg(math.cos(x)) * w / 2 + b * sg(math.sin(x)) * h / 2 for x in th])
            if i == 0: R.append(np.repeat(q[None], seg + 1, 0))
            R.append(q + o)
            if i == len(P) - 1: R.append(np.repeat(q[None], seg + 1, 0))
        us = np.concatenate([[0], l + .002, [l[-1] + .004]]); return s.grid(name or kind, node, np.array(R), max(l[-1], .05), math.pi * (w + h) / 2, us=us / us[-1], kind='paint' if kind == 'paint' else kind, share=None if kind == 'paint' else f'cso_{kind}')
    def dob(s, c, m, kind='muanyag', node='test', p=9, name=None, e=.12, pan=None):   # lekerekített doboz
        w, h, l = [v / 2 for v in m]; ee = min(w, h, l) * e * 2; return s.loft(name or kind, [[-l, w * .02, h * .02, h * .02, 0, p], [-l + ee * .02, w - ee, h - ee, h - ee, 0, p], [-l + ee, w, h, h, 0, p], [l - ee, w, h, h, 0, p], [l - ee * .02, w - ee, h - ee, h - ee, 0, p], [l, w * .02, h * .02, h * .02, 0, p]], node=node, x=c[0], y=c[1], z=c[2], seg=24, sub=1, kind=kind, pan=pan, share=None if kind == 'paint' else f'cso_{kind}')
    def lampa(s, x, y, r=.08, h=None, elol=1, kind='lencse', keret='krom', z=None, jel=None, par=1, m=None, ki=.0):   # h megadva: szögletes (r: szélesség)
        for sx in ((1, -1) if par else (1,)):
            dr = 'z-' if elol else 'z+'; z_ = s.vet(x, y, dr, 0) if z is None else z; sg = -1 if elol else 1; z_ += sg * ki
            if h is None:
                if keret: s.forg(keret, [(-.05, r * 1.18), (.012, r * 1.16), (.02, r * 1.07), (.012, r * .98)][::1] if sg > 0 else [(.05, r * 1.18), (-.012, r * 1.16), (-.02, r * 1.07), (-.012, r * .98)], sx * x, y, z_, kind=keret, pan=None, share=f'cso_{keret}', seg=22)
                s.forg(kind, [(sg * -.02, r), (sg * .012, r * .98), (sg * .03, r * .7), (sg * .038, r * .35), (sg * .04, 0)], sx * x, y, z_, kind=kind, pan=None, share=f'cso_{kind}', seg=22)
            else:
                if keret: s.dob([sx * x, y, z_], [r + .035, h + .035, .05 + abs(ki)], keret)
                s.dob([sx * x, y, z_ + sg * .012], [r, h, .05], kind, p=7)
            if jel: s.lampak[jel].append([round(sx * x, 3), round(y, 3), round(z_ + sg * (.045 if h is None else .04), 3), round(r * (1.9 if h is None else 1), 3), round(r * 1.9 if h is None else h, 3)])
    def kerekek(s, tengelyek, r, w, nyt, stil='acel', iker=(), r0=None, w0=None, szin='#c0281f', nyt0=None):
        s.kerekR = r; s.nyt = nyt; s.teng = tengelyek
        for i, z in enumerate(tengelyek):
            rr, ww, n = (r0 or r, w0 or w, nyt0 or nyt) if i == 0 else (r, w, nyt)
            for sd in (-1, 1):
                for dx in ((-.54 * ww, .54 * ww) if i in iker else (0,)):
                    nd = f'k{len(s.kk)}'; x = sd * (n / 2 - (dx if dx else 0) * -1); x = sd * n / 2 + dx; s.node[nd] = (x, rr, z); q = s.kerek(x, rr, z, rr, ww, node=nd, felni=dict(acel=.64, krom=.64, alu=.70, teher=.60).get(stil, .575)); q['stil'] = stil; q['szin'] = szin; q['share'] = f'kerek{stil}{rr:.2f}'
                    if stil == 'traktor':
                        for k in range(22):
                            a = k / 22 * 2 * np.pi; b = a + .16
                            for m_ in (1, -1): aa = a + (0 if m_ > 0 else np.pi / 22); s.lap([x + m_ * .02, rr + math.sin(aa) * rr * .985, z + math.cos(aa) * rr * .985], [x + m_ * ww * .47, rr + math.sin(aa - .2) * rr * .97, z + math.cos(aa - .2) * rr * .97], rr * .05, rr * .075, node=nd, kind='gumi')
                    s.kk.append(dict(x=round(float(x), 3), y=round(rr, 3), z=round(float(z), 3), r=round(rr, 3), w=round(ww, 3), t=i))
    def kerekdob(s, zw, r, ra, x0, x1, y0=.2):   # sötét belső kerékdob, hogy ne lehessen átlátni a kerékíveken
        q = s.forg('dark', [(-x1, 0), (-x1, ra * .985), (x1, ra * .985), (x1, 0)], 0, r, zw, axis='x', kind='dark', pan=None, share='cso_dark', seg=26); q['P'][..., 1] = np.maximum(q['P'][..., 1], y0)
    def sarvedo(s, z, r, x, w, a0=8, a1=172, ra=1.16, kind='muanyag', name=None, h=.03):
        for sd in (1, -1): s.cs([[sd * x, r + math.sin(a) * r * ra, z - math.cos(a) * r * ra] for a in np.radians(np.linspace(a0, a1, 15))], w, h, kind, name=name, seg=8, p=6)
    def racsgeo(s, racs):   # valódi, térbeli hűtőrács: lamellák és keret a karosszéria felületén
        KI = {'#c9cdd0': 'krom', '#d6dadc': 'krom', '#8a9196': 'acel', '#b9c0c5': 'acel', '#aab1b6': 'acel', '#6f777c': 'szurke', '#e5b21d': 'sargafem'}
        for pts, st, col in racs:
            kd = KI.get(col, 'muanyag'); P = np.array(pts, float); (x0, y0), (x1, y1) = P.min(0), P.max(0); E = list(zip(P, np.roll(P, -1, 0))); fz = lambda x, y: s.vet(float(x), float(y), 'z-', 0)
            def met(t, ax):   # a sokszög metszéspontjai egy vízszintes / függőleges vonallal
                r = [a[1 - ax] + (b[1 - ax] - a[1 - ax]) * (t - a[ax]) / (b[ax] - a[ax]) for a, b in E if (a[ax] - t) * (b[ax] - t) < 0]; return (min(r), max(r)) if len(r) > 1 else None
            a = abs(st); lo, hi = (y0, y1) if st > 0 else (x0, x1); n = max(1, int(round((hi - lo) / a)))
            for i in range(n):
                t = lo + (i + .5) * (hi - lo) / n + 1e-5; m = met(t, 1 if st > 0 else 0)
                if not m or m[1] - m[0] < .05: continue
                Q = [(x, t) for x in np.linspace(*m, 5)] if st > 0 else [(t, y) for y in np.linspace(*m, 4)]; s.cs([[x, y, fz(x, y) - .010] for x, y in Q], .030 if st > 0 else a * .42, a * .40 if st > 0 else .030, kd, seg=6, p=4)
            K = [tuple(lerp(p, q, t)) for p, q in E for t in (0, .25, .5, .75)]; K.append(K[0]); s.cs([[x, y, fz(x, y) - .006] for x, y in K], .022, .022, 'krom' if kd in ('krom', 'acel') else 'muanyag', seg=6)
    def ivek(s, T, r, d=.022, name='ivl'):   # peremezett kerékív
        for z in T:
            for sd in (1, -1):
                Q = []
                for t in np.linspace(.14, math.pi - .14, 17):
                    zz, y = z + math.cos(t) * (r + d * .45), s.kerekR + math.sin(t) * (r + d * .45); x = s.vet(zz, y, 'x+', 0); Q.append([sd * x, y, zz])
                if min(abs(q[0]) for q in Q) > .3: s.cs(Q, d, d, 'paint', name=name, seg=6)
    def hatlap(s, x, y0, y1, z=None, x1=None):   # sima, illesztett hátfal
        z = s.vet(.2, (y0 + y1) / 2, 'z+', 0) + .012 if z is None else z; P = np.array([[[-x, lerp(y0, y1, t), z], [x, lerp(y0, y1, t), z]] for t in np.linspace(0, 1, 5)]); P[:, 0, 0] = -np.linspace(x, x1 or x, 5); P[:, 1, 0] = -P[:, 0, 0]; s.grid('hatlap', 'test', P, y1 - y0, 2 * x, kind='paint', N=np.tile([0, 0, 1.], (5, 2, 1)))
    def terelo(s, z1, y0, y1, l=.34):   # a fülke síkját folytató oldalterelő
        Y = np.linspace(y0, y1, 9)
        for sd in (1, -1):
            X = np.array([s.vet(z1 - .14, float(y), 'x+', 1.2) for y in Y])
            s.cs([[sd * (x - .016), y, z1 + l / 2 - .07] for x, y in zip(X, Y)], .032, l + .12, 'paint', name='hatlap', seg=24, p=14)
            s.cs([[sd * (x - .015), y, z1 + l] for x, y in zip(X, Y)], .035, .035, 'gumi', seg=6)
    def rendszam(s, t, y0, y1, z0=None, z1=None):
        k = szoveg(t, '#15181c', FB, 160); im = np.ones((200, 900, 4), np.float32); im[..., :3] = hx('#f1f0ea'); im[:, :70, :3] = hx('#2a4fa0'); kk = cv2.resize(k, (int(k.shape[1] * 150 / k.shape[0]), 150)); x = 70 + (830 - kk.shape[1]) // 2; x = max(x, 80); kk = kk[:, :900 - x]; a = kk[..., 3:]; im[25:175, x:x + kk.shape[1], :3] = im[25:175, x:x + kk.shape[1], :3] * (1 - a) + kk[..., :3] * a; im[:8, :, :3] = im[-8:, :, :3] = im[:, :8, :3] = im[:, -8:, :3] = .1
        s.rsz = im
        for y, sg, z in ((y0, -1, z0), (y1, 1, z1)):
            if y is None: continue
            z = s.vet(0, y, 'z-' if sg < 0 else 'z+', 0) + sg * .04 if z is None else z; x = np.array([-.26, .26]) * (-sg); Q = np.array([[[-x[0] * 1, y + .055, z + sg * .02], [-x[0], y - .055, z + sg * .02]], [[-x[1], y + .055, z + sg * .02], [-x[1], y - .055, z + sg * .02]]]); s.grid('rendszam', 'test', Q, .52 * 1.6, .11 * 1.6, kind='paint', N=np.tile([0, 0, float(sg)], (2, 2, 1)), share='rendszam')['kep'] = im
    def tukor(s, z, y, x, nagy=0, kind='muanyag'):
        for sd in (1, -1):
            if nagy: s.cs([[sd * (x - .05), y + .3, z + .05], [sd * (x + .16), y + .28, z - .06], [sd * (x + .16), y - .28, z - .06], [sd * (x - .05), y - .3, z + .05]], .025, .025, 'muanyag'); s.dob([sd * (x + .17), y, z - .06], [.2, .5, .07], kind); s.dob([sd * (x + .17), y, z - .022], [.17, .45, .012], 'krom')
            else: s.cs([[sd * (x - .03), y - .04, z + .02], [sd * (x + .07), y, z]], .03, .03, kind); s.dob([sd * (x + .13), y + .015, z], [.17, .11, .07], kind, p=4, e=.3); s.dob([sd * (x + .13), y + .015, z + .034], [.14, .085, .008], 'krom')
    def kesz(s, liv, mappa, q=2048):
        s.koszt = getattr(s, 'koszt', .35)
        def L(X, Y, Z, NX, NY, NZ, n):
            if n == 'rendszam':
                im = s.rsz; h, w = X.shape; return cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)[..., :3], None, None
            if getattr(s, 'q', None) is not None and s.q.shape != X.shape: s.q = None
            return liv(X, Y, Z, NX, NY, NZ, n)
        tex = fest(s, L, koszt=s.koszt, kopas=.25); P = np.concatenate([r['P'].reshape(-1, 3) for r in s.R]); B = np.concatenate([r['P'].reshape(-1, 3) for r in s.R if r['node'] == 'test']); t = s.teng; mn, mx = P.min(0), P.max(0); kast = np.concatenate([r['P'].reshape(-1, 3) for r in s.testek]) if s.testek else B
        ex = dict(hossz=round(float(mx[2] - mn[2]), 3), szel=round(float(np.ptp(kast[:, 0])), 3), mag=round(float(mx[1]), 3), eleje=round(float(B[:, 2].min()), 3), vege=round(float(B[:, 2].max()), 3), tengelyek=[round(float(a), 3) for a in t], kerekek=s.kk, tengelytav=round(float((t[1] if len(t) == 2 else t[0] if len(t) < 2 else (t[1] + t[2]) / 2) - t[0]), 3), nyomtav=s.nyt, kerekR=s.kerekR, lampak=s.lampak)
        for k in ('hossz', 'mag'): ex[k] = getattr(s, k, ex[k])
        os.makedirs(mappa + '/kis', exist_ok=True); n = glb(s, tex, f'{mappa}/{s.nev}.glb', q=q, extra=ex, maszk=s.maszk); glb(s, tex, f'{mappa}/kis/{s.nev}.glb', q=512, extra=ex, maszk=s.maszk); print(s.nev, 'háromszög', n, 'px/m', round(s.sc), 'KB', os.path.getsize(f'{mappa}/{s.nev}.glb') // 1024, os.path.getsize(f'{mappa}/kis/{s.nev}.glb') // 1024, {k: ex[k] for k in ('hossz', 'szel', 'mag', 'tengelytav')}, flush=True)
