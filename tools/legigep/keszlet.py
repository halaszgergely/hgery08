"""HGWS Légi Öntözés – gépkészítő készlet: valódi méretekből épített felületek, 3D-ben festett textúraatlasz, GLB.
Tengelyek: orr −Z, fel +Y, jobb +X, méter. Minden felület rács (nu×nv), saját téglalap alakú szigettel az atlaszban;
a festés a szigetek képpontjainak térbeli helyéből számol, ezért nincs varrat és torzulás."""
import numpy as np, cv2, math, json, struct, io, zlib
import trimesh
from PIL import Image, ImageDraw, ImageFont
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
SARGA, ZOLD, KEK, FEHER, SOTET = hx('#f0b91e'), hx('#1f7d3c'), hx('#1f97cf'), hx('#eeede6'), hx('#23282d')
MZOLD = hx('#14572a')
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'; FI = '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-BoldOblique.ttf'
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lerp = lambda a, b, t: a + (b - a) * t
def af(n=10):  # NACA 00xx fél profil, belépőélnél sűrítve
    u = (1 - np.cos(np.linspace(0, np.pi, n))) / 2; return u, (.2969 * np.sqrt(u) - .126 * u - .3516 * u ** 2 + .2843 * u ** 3 - .1036 * u ** 4) / .1003 / 2
class Gep:
    def __init__(s, nev, meta=None): s.nev = nev; s.R = []; s.node = {'test': (0, 0, 0)}; s.meta = dict(prop=[], rotor=[], tail=None, flap=[], spray=[], **(meta or {})); s.dec = []; s.seed = zlib.crc32(nev.encode()) % 9999
    def grid(s, name, node, P, su, sv, us=None, vs=None, kind='paint', pan=None, share=None, dens=1., flip=False, smooth=True, N=None):
        P = np.asarray(P, np.float64); nu, nv = P.shape[:2]
        us = np.linspace(0, 1, nu) if us is None else np.asarray(us, float); vs = np.linspace(0, 1, nv) if vs is None else np.asarray(vs, float)
        if N is None:
            a = np.gradient(P, axis=0); b = np.gradient(P, axis=1)
            if np.allclose(P[:, 0], P[:, -1], atol=1e-6): d = (P[:, 1] - P[:, -2]) / 2; b[:, 0] = d; b[:, -1] = d
            N = np.cross(a, b); l = np.linalg.norm(N, axis=-1, keepdims=True); bad = l[..., 0] < 1e-10; N = N / np.maximum(l, 1e-12)
            if bad.any():  # csúcsba futó gyűrűk: a szomszédos gyűrű átlagnormálja
                for i in range(nu):
                    if bad[i].all():
                        j = i + 1 if i < nu / 2 else i - 1; m = N[j].mean(0); m = m / max(np.linalg.norm(m), 1e-9); N[i] = m
                N[np.isnan(N)] = 0
        if flip: N = -N
        q = P.reshape(-1, 3); w = np.linalg.norm(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)), axis=-1).reshape(-1, 1)   # kifelé mutató normál (a belső csatornáké befelé)
        if (((q - (q * w).sum(0) / max(w.sum(), 1e-9)) * N.reshape(-1, 3)) * w).sum() * (-1 if kind == 'beles' else 1) < 0: N = -N
        s.R.append(dict(name=name, node=node, P=P, N=N, su=su, sv=sv, us=us, vs=vs, kind=kind, pan=pan, share=share, dens=dens, flip=flip)); return s.R[-1]
    # ---- törzs: keresztmetszet-állomások [z, félszélesség, felső, alsó, közép y, kitevő]
    def loft(s, name, keys, node='test', seg=32, sub=4, x=0, y=0, z=0, kind='paint', pan=(1.2, .8), share=None, dens=1., mir=False, zv=None):
        K = np.array([(list(k) + [None] * 6)[:6] for k in keys], object)
        for k in K: k[3] = k[2] if k[3] is None else k[3]; k[4] = 0 if k[4] is None else k[4]; k[5] = 2 if k[5] is None else k[5]
        K = K.astype(float); S = []
        for i in range(len(K) - 1):
            a, b, c, d = K[max(0, i - 1)], K[i], K[i + 1], K[min(len(K) - 1, i + 2)]; h = c[0] - b[0]
            m0 = (c - a) / max(c[0] - a[0], 1e-6); m1 = (d - b) / max(d[0] - b[0], 1e-6)  # nem egyenletes Hermite: nincs túllendülés
            sl = (c - b) / max(h, 1e-6)
            for m in (m0, m1):
                w = (np.sign(m) != np.sign(sl)); m[w] = 0; g = np.abs(m) > 3 * np.abs(sl); m[g] = 3 * sl[g]
            for q in range(sub):
                t = q / sub; h00, h10, h01, h11 = 2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, -2 * t ** 3 + 3 * t * t, t ** 3 - t * t; r = h00 * b + h10 * h * m0 + h01 * c + h11 * h * m1; r[0] = b[0] + h * t; S.append(r)
        S.append(K[-1]); S = np.array(S)
        th = np.linspace(0, 2 * np.pi, seg + 1) - np.pi / 2; c, sn = np.cos(th), np.sin(th); P = np.zeros((len(S), seg + 1, 3))
        for i, q in enumerate(S):
            e = 2 / q[5]; P[i, :, 0] = q[1] * np.sign(c) * np.abs(c) ** e; P[i, :, 1] = q[4] + np.where(sn >= 0, q[2], q[3]) * np.sign(sn) * np.abs(sn) ** e; P[i, :, 2] = q[0]
        if mir: P[..., 0] *= -1
        P += [x, y, z]; ring = np.linalg.norm(np.diff(P, axis=1), axis=2).sum(1).max(); L = np.linalg.norm(np.diff(P[:, seg // 4], axis=0), axis=1); L = np.concatenate([[0], np.cumsum(np.maximum(L, np.diff(S[:, 0]) + 1e-6))])
        return s.grid(name, node, P, L[-1], ring, us=L / L[-1], kind=kind, pan=pan, share=share, dens=dens, flip=not mir)
    # ---- szárny / vezérsík: állomások [x, y, zBelépő, húr, relatív vastagság]; f0…f1: a húr része (féklap)
    def szarny(s, name, st, side=1, node='test', kind='paint', pan=(1.6, .5), tip=1, nseg=3, camb=.02, fuv=0, f0=0., f1=1., share=None, dens=1., infl=0., nc=11):
        st = np.array(st, float); Q = []
        for a, b in zip(st, st[1:]):
            for q in range(nseg): Q.append(lerp(a, b, q / nseg))
        Q.append(st[-1])
        if tip:  # lekerekített szárnyvég
            d = st[-1] - st[-2]; D = np.linalg.norm(d[:2]); r = min(st[-1][3] * .28 * tip, D * .5); e = Q.pop(); dn = d / D
            for k in np.linspace(0, 1, 6): w = math.sqrt(max(0, 1 - k * k)); q = e + dn * (k - 1) * r; c = q[3]; q = q.copy(); q[3] = c * (.35 + .65 * w); q[2] += (c - q[3]) * .45; q[4] = q[4] * max(w, .03) * c / q[3]; Q.append(q)
        Q = np.array(Q); u, t = af(nc); U = np.concatenate([u[::-1], u[1:]]); T = np.concatenate([t[::-1], -t[1:]]); 
        if f0 > 0:
            w = np.linspace(1, f0, 5); T = np.interp(np.concatenate([w, w[::-1]]), u, t); T[5:] *= -1; U = np.concatenate([w, w[::-1]]); T *= 1 + infl
        P = np.zeros((len(Q), len(U), 3)); C = camb * 4 * U * (1 - U)
        g = np.gradient(Q[:, :2], axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True)
        for i, q in enumerate(Q): o = (C + T * q[4]) * q[3]; P[i, :, 0] = q[0] - g[i, 1] * o; P[i, :, 1] = q[1] + g[i, 0] * o; P[i, :, 2] = q[2] + U * q[3]
        if side < 0: P[..., 0] *= -1
        sp = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q[:, :3], axis=0), axis=1))]); vs = np.concatenate([(1 - U[:len(U) // 2 + 1]) / 2, .5 + U[len(U) // 2 + 1:] / 2]) if f0 == 0 else np.linspace(0, 1, len(U))
        ch = Q[:, 3].max() * (f1 - f0); r = s.grid(name, node, P, max(sp[-1], .01), ch * 2.05, us=sp / sp[-1], vs=vs, kind=kind, pan=pan, share=share, dens=dens, flip=side > 0); r['wing'] = 1
        if f0 > 0: r['closed'] = 1
        return r
    def szarnypar(s, name, st, **k): return s.szarny(name + '_J', st, 1, **k), s.szarny(name + '_B', st, -1, **k)
    def fekszarny(s, st, x0, x1, f0=.74, node0='flap', **k):  # a szárny állomásaiból kivágott féklap, a saját belépőélén fordul
        st = np.array(st, float); iv = lambda x: np.array([np.interp(x, st[:, 0], st[:, j]) for j in range(5)]); a, b = iv(x0), iv(x1)
        for sd in (1, -1):
            n = f'{node0}_{len(s.meta["flap"])}'; m = (a + b) / 2; s.node[n] = (sd * m[0], m[1], m[2] + m[3] * f0); s.meta['flap'].append(n); s.szarny(n, [a, b], sd, node=n, tip=0, f0=f0, infl=.05, pan=(1.2, 1.), **k)
    # ---- forgástest: profil [(z, r)]; tengely 'z' | 'y' | 'x'
    def forg(s, name, prof, x=0, y=0, z=0, node='test', seg=24, axis='z', kind='paint', pan=(.9, .8), share=None, dens=1., flip=False, sy=1.):
        pr = np.array(prof, float); th = np.linspace(0, 2 * np.pi, seg + 1) - np.pi / 2; P = np.zeros((len(pr), seg + 1, 3)); A = pr[:, 0][:, None]; X = pr[:, 1][:, None] * np.cos(th); Y = pr[:, 1][:, None] * np.sin(th) * sy
        if axis == 'z': P[..., 0], P[..., 1], P[..., 2] = X, Y, A
        elif axis == 'y': P[..., 0], P[..., 2], P[..., 1] = X, -Y, A
        else: P[..., 1], P[..., 2], P[..., 0] = X, Y, A
        P += [x, y, z]; l = np.concatenate([[0], np.cumsum(np.hypot(np.diff(pr[:, 0]), np.diff(pr[:, 1])) + 1e-6)])
        dr = np.sign(pr[-1, 0] - pr[0, 0]) or 1; return s.grid(name, node, P, l[-1], 2 * np.pi * pr[:, 1].max(), us=l / l[-1], kind=kind, pan=pan, share=share, dens=dens, flip=not flip)
    def cso(s, a, b, r, node='test', kind='metal', seg=8, r2=None, share=None):
        a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L; u = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); th = np.linspace(0, 2 * np.pi, seg + 1); r2 = r if r2 is None else r2
        R = [(0, 0), (0, r), (1, r2), (1, 0)]; P = np.array([[a + d * L * t + (u * math.cos(q) + v * math.sin(q)) * rr for q in th] for t, rr in R]); N = np.array([[(-d if i == 0 else d if i == 3 else u * math.cos(q) + v * math.sin(q)) for q in th] for i in range(4)])
        k = kind if kind in ('metal', 'dark', 'fem2') else kind; return s.grid(k, node, P, max(L, .05), 2 * np.pi * max(r, r2), us=[0, .02, .98, 1], kind=kind, pan=None, share=share or f'cso_{kind}', dens=1, N=N, flip=False)
    def lap(s, a, b, w, h, node='test', kind='metal', name='lap', p=6, share=None):  # áramvonalas / szögletes rúd két pont között (w: hosszirány)
        a, b = np.array(a, float), np.array(b, float); th = np.linspace(0, 2 * np.pi, 13); c, sn = np.cos(th), np.sin(th); d = (b - a) / np.linalg.norm(b - a); f = np.array([0, 0, 1.]) if abs(d[2]) < .95 else np.array([0, 1., 0]); f -= d * (f @ d); f /= np.linalg.norm(f); g = np.cross(d, f)
        P = np.array([[q + f * (c[i] * w / 2 * k) + g * (sn[i] * h / 2 * k) for i in range(13)] for q, k in ((a, 0), (a, 1), (b, 1), (b, 0))]); L = np.linalg.norm(b - a); return s.grid(name, node, P, L, 2 * (w + h), us=[0, .01, .99, 1], kind=kind, pan=None, share=share or (f'cso_{kind}' if kind != 'paint' else None), flip=False)
    def kerek(s, x, y, z, r, w=None, node='gear', felni=.575):   # felni: a felni sugara a kerékéhez képest
        w = w or r * .55; h = [(.5, 0), (.42, .18), (.30, felni - .075), (.46, felni), (.5, (1.9 * felni + 1.15) / 3), (.4, .93), (.16, 1)]; p = [(-a * w, b * r) for a, b in h] + [(a * w, b * r) for a, b in h[::-1]]
        q = s.forg('kerek', p, x, y, z, node=node, axis='x', kind='kerek', seg=20, share='kerek', dens=min(3, .5 / r)); q['rr'] = r; q['felni'] = felni; return q
    def legcsavar(s, x, y, z, r, n=3, ch=.16, sp=(.22, .5), szin='dark', hegy='#f0b91e', name=None, spk='paint', hatra=0):
        nd = name or f'prop_{len(s.meta["prop"])}'; s.node[nd] = (x, y, z); s.meta['prop'].append(dict(n=nd, r=r, hatra=hatra)); dz = -1 if not hatra else 1
        if sp: R, L = sp; s.forg('orrkup', [(-dz * -.12 * L, 0), (.12 * L * dz * -1, R * .98), (0, R), (dz * L * .35, R * .9), (dz * L * .7, R * .6), (dz * L * .92, R * .27), (dz * L, 0)][::(1 if dz > 0 else 1)], x, y, z, node=nd, kind=spk, pan=None, share='orrkup', flip=dz < 0)
        s._lapat(nd, (x, y, z), r, n, ch, 'z', szin, hegy, -1 if hatra else 1)
    def _lapat(s, nd, c, r, n, ch, ax, szin, hegy, irany=1, r0=.05, cs=.75, tw=1.):
        K = [0.06, .14, .25, .4, .6, .8, .93, .985, 1.]; W = [.35, .55, .95, 1.05, 1., .86, .68, .42, .08] if ax == 'z' else [.35, .4, .9, 1, 1, 1, 1, .85, .3]; u, t = af(6); U = np.concatenate([u[::-1], u[1:]]) - .4; T = np.concatenate([t[::-1], -t[1:]])
        for i in range(n):
            a0 = i / n * 2 * np.pi; P = np.zeros((len(K), len(U), 3))
            for j, (k, w) in enumerate(zip(K, W)):
                be = (math.radians(lerp(58, 18, k ** .6)) * cs if ax == 'z' else math.radians(8 - 6 * k)) * irany; c_ = ch * w; X = U * c_; Yt = T * c_ * (.35 if k < .2 else .13 if ax == 'z' else .12) * (2.2 if k < .2 else 1)
                p, q = X * math.cos(be) - Yt * math.sin(be), X * math.sin(be) + Yt * math.cos(be)
                rr = r * k
                if ax == 'z': loc = np.stack([p, np.full_like(p, rr), q], -1); ca, sa = math.cos(a0), math.sin(a0); P[j] = np.stack([loc[:, 0] * ca - loc[:, 1] * sa, loc[:, 0] * sa + loc[:, 1] * ca, loc[:, 2]], -1)
                else: loc = np.stack([np.full_like(p, rr), q - (0 if r < 2 else r * .012 * (1 - k) * 0), p], -1); ca, sa = math.cos(a0), math.sin(a0); P[j] = np.stack([loc[:, 0] * ca + loc[:, 2] * sa, loc[:, 1], -loc[:, 0] * sa + loc[:, 2] * ca], -1)
            q_ = s.grid('lapat', nd, P + np.array(c), r, ch * 2.2, us=K, kind='lapat', share=f'lapat_{ax}_{r:.2f}', flip=(ax != 'z')); q_['hegy'] = hegy; q_['rr'] = r; q_['szin'] = szin
    def rotor(s, x, y, z, r, n=3, ch=.35, name=None, rev=0, tail=0, szin='#2b2f33', hub=1):
        nd = name or f'rotor_{len(s.meta["rotor"])}'; s.node[nd] = (x, y, z)
        if tail: s.meta['tail'] = dict(n=nd, r=r)
        else: s.meta['rotor'].append(dict(n=nd, r=r, rev=rev))
        s._lapat(nd, (x, y, z), r, n, ch, 'y', szin, '#f0b91e'); R = max(.05, r * .035 * hub)
        s.forg('agy', [(-R * .9, 0), (-R * .9, R), (R * .3, R * 1.05), (R * .8, R * .6), (R, 0)], x, y, z, node=nd, axis='y', kind='metal', pan=None, share='agy')
        for i in range(n): a = i / n * 2 * np.pi; s.cso([x, y, z], [x + math.cos(a) * r * .16, y, z - math.sin(a) * r * .16], R * .33, node=nd)
        if tail:   # farokrotor: az X tengely körül forog
            for q in s.R:
                if q['node'] == nd:
                    for k in ('P', 'N'): A = q[k] - (np.array([x, y, z]) if k == 'P' else 0); A = np.stack([-A[..., 1], A[..., 0], A[..., 2]], -1); q[k] = A + (np.array([x, y, z]) if k == 'P' else 0)
    def szoro(s, w, y, z, lep=.9, r=.035, x0=0, tart=None):
        for sd in ((1, -1) if x0 else (0,)):
            a, b = (x0 * sd, w * sd) if x0 else (-w, w); s.cso([a, y, z], [b, y, z], r, kind='kekfem', seg=7)
        for x in np.arange(-w, w + .01, lep):
            if abs(x) < x0: continue
            s.cso([x, y - r * .5, z + .02], [x, y - .16, z + .05], .016, kind='metal', seg=5); s.meta['spray'].append([round(float(x), 2), round(y - .2, 2), z + .05])
    # ---- matricák: sík 'x+','x-','y+','y-'
    def matrica(s, im, sik, c, w, parts=None, rot=0, h=None, nmin=.25): s.dec.append(dict(im=im, sik=sik, c=c, w=w, parts=parts, rot=rot, nmin=nmin))
    def ketoldal(s, im, z, y, w, parts=None, rot=0, **k):
        s.matrica(im, 'x+', (z, y), w, parts, rot, **k); s.matrica(im, 'x-', (z, y), w, parts, -rot, **k)
def szoveg(t, szin='#ffffff', font=FB, px=200, korv=None, kw=0):
    f = ImageFont.truetype(font, px); b = f.getbbox(t, stroke_width=kw); im = Image.new('RGBA', (b[2] - b[0] + 12, b[3] - b[1] + 12), tuple(int(szin[i:i + 2], 16) for i in (1, 3, 5)) + (0,)) if not korv else Image.new('RGBA', (b[2] - b[0] + 12, b[3] - b[1] + 12), tuple(int(korv[i:i + 2], 16) for i in (1, 3, 5)) + (0,))
    ImageDraw.Draw(im).text((6 - b[0], 6 - b[1]), t, fill=szin, font=f, stroke_width=kw, stroke_fill=korv); return np.asarray(im).astype(np.float32) / 255
def logo(szoveges=True, sz='#15181c', csepp='#ffffff', kor='#1f97cf', alj='#1f7d3c'):  # HGWS-embléma: kék korong fehér cseppel, felirat, zöld aláhúzás
    k = 4; w, h = ((900, 270) if szoveges else (270, 270)); im = Image.new('RGBA', (w * k // 2, h * k // 2), (255, 255, 255, 0)); D = ImageDraw.Draw(im); q = k / 2; D.ellipse([10 * q, 10 * q, 260 * q, 260 * q], fill=kor); D.ellipse([10 * q, 10 * q, 260 * q, 260 * q], outline='#ffffff', width=int(9 * q)); cx = 135
    p = [(cx + math.copysign(1, a) * 0, 0) for a in ()]; pts = []
    for i in range(61): t = i / 60 * 2 * math.pi; r = 62; X = math.sin(t) * r * math.sin(t / 2) ** 1.3; Y = -math.cos(t) * r * 1.25; pts.append(((cx + X) * q, (145 + Y) * q))
    D.polygon(pts, fill=csepp); D.arc([(cx - 34) * q, 130 * q, (cx + 34) * q, 200 * q], 30, 100, fill=kor, width=int(9 * q))
    if szoveges:
        f = ImageFont.truetype(FI, int(200 * q)); D.text((285 * q, 5 * q), 'HGWS', fill=sz, font=f); D.polygon([(296 * q, 222 * q), (880 * q, 222 * q), (868 * q, 250 * q), (289 * q, 250 * q)], fill=alj)
    a = np.asarray(im).astype(np.float32) / 255; return a
def noise(h, w, sx, sy, rs):
    q = max(1, int(min(sx, sy) / 2.5)); a = rs.randn(max(4, h // q + 2), max(4, w // q + 2)).astype(np.float32); a = cv2.GaussianBlur(a, (0, 0), sigmaX=max(sx / q, .5), sigmaY=max(sy / q, .5)); a = (a - a.mean()) / (a.std() + 1e-6); return cv2.resize(a, (w, h), interpolation=cv2.INTER_CUBIC)
SIMA = dict(metal=('#9aa1a7', .35, .85), dark=('#16181b', .7, .1), kekfem=('#2a7fa8', .4, .3), sargafem=('#dba81c', .4, .1), gumi=('#1a1b1c', .9, 0), beles=('#0c0d0f', .9, 0), fuvo=('#55504a', .42, .9), feherfem=('#dcdedb', .4, .1), ules=('#3b3f36', .85, 0), narancs=('#e0702a', .5, .1), piros=('#b8322a', .4, .1), arany=('#d9a93c', .3, .75), fekete=('#101214', .35, .1), szurke=('#7e868c', .5, .2), uszo=('#c9cdd0', .35, .5), lencse=('#dde5ea', .08, .45), pirosl=('#a01418', .14, .15), sargal=('#e0861a', .18, .1), krom=('#d3d7da', .13, .95), muanyag=('#1d1f21', .62, .03), acel=('#b9bec2', .28, .8), fa=('#7a5a36', .8, 0))
def arny_maszk(c, q):   # mennyire a q szín árnyalata (világosságtól függetlenül), hogy a koszos, árnyékos rész is átfesthető legyen
    q = np.asarray(q, np.float32); s = (c * q).sum(2) / (q * q).sum(); return np.clip(1.7 - np.abs(c / np.maximum(s, .05)[..., None] - q).sum(2) / .25, 0, 1) * np.clip((s - .18) * 6, 0, 1)
def fest(g, liv, SS=4096, koszt=1., kopas=1.):
    """szigetek elhelyezése és festése; liv(X, Y, Z, NX, NY, NZ, nev) → (szín, érdesség|None, fém|None)"""
    rs = np.random.RandomState(g.seed); isl = {}
    for r in g.R:
        k = r['share'] or f'#{id(r)}'
        if k not in isl: isl[k] = dict(r=r, su=r['su'], sv=r['sv'], dens=r['dens'])
        elif not str(k).startswith('kerek'): isl[k]['su'] = max(isl[k]['su'], r['su']); isl[k]['sv'] = max(isl[k]['sv'], r['sv'])
        r['isl'] = isl[k]
    L = list(isl.values()); G = 5
    def pack(sc):
        B = []
        for q in L: w, h = q['su'] * q['dens'] * sc, q['sv'] * q['dens'] * sc; q['rot'] = 0; kis = q['r']['kind'] != 'paint'; w, h = (min(w, 520), min(h, 260)) if kis and q['r']['kind'] not in ('lapat', 'uveg') else (w, h); w, h = int(max(w, 24)), int(max(h, 24)); B.append((h, w, q))
        B.sort(key=lambda t: -t[0]); sh = []; Y = 0
        for h, w, q in B:
            if w + 2 * G > SS: return False
            for S in sh:
                if S[2] + w + 2 * G <= SS and h + 2 * G <= S[1]: q['at'] = (S[2] + G, S[0] + G, w, h); S[2] += w + 2 * G; break
                # oszlopon belüli további sorok
                ok = False
                for c in S[3]:
                    if w + 2 * G <= c[1] and c[3] + h + 2 * G <= S[0] + S[1]: q['at'] = (c[0] + G, c[3] + G, w, h); c[3] += h + 2 * G; ok = True; break
                if ok: break
            else:
                if Y + h + 2 * G > SS: return False
                sh.append([Y, h + 2 * G, w + 2 * G, []]); q['at'] = (G, Y + G, w, h); Y += h + 2 * G; continue
            S = next(S for S in sh if S[0] <= q['at'][1] < S[0] + S[1])
            if h + 2 * G < S[1] * .8 and not any(c[0] <= q['at'][0] - G < c[0] + c[1] for c in S[3]): S[3].append([q['at'][0] - G, w + 2 * G, 0, q['at'][1] + h + G])
        return True
    lo, hi = .2, 4000.
    for _ in range(34):
        m = math.sqrt(lo * hi); lo, hi = (m, hi) if pack(m) else (lo, m)
    pack(lo); g.sc = lo
    col = np.zeros((SS, SS, 3), np.uint8); orm = np.zeros((SS, SS, 3), np.uint8); nrm = np.zeros((SS, SS, 3), np.uint8); nrm[:] = (128, 128, 255); msk = np.zeros((SS, SS, 3), np.uint8)
    # környezeti árnyék forrása: az álló részek
    T = []
    for r in g.R:
        if r['node'].startswith(('prop', 'rotor', 'tail')): continue
        P = r['P']; a, b, c, d = P[:-1, :-1], P[:-1, 1:], P[1:, :-1], P[1:, 1:]; T.append(np.concatenate([np.stack([a, b, c], 2).reshape(-1, 3, 3), np.stack([b, d, c], 2).reshape(-1, 3, 3)]))
    T = np.concatenate(T); al = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); T = T[al > 1e-9]; occ = trimesh.Trimesh(T.reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3), process=False); meret = np.ptp(occ.vertices, 0).max(); RI = occ.ray
    hd = np.random.RandomState(4).randn(40, 3); hd /= np.linalg.norm(hd, axis=1, keepdims=True)
    for q in L:
        r = q['r']; x0, y0, w, h = q['at']; W, H = w + 2 * G, h + 2 * G; u = np.clip((np.arange(W) - G + .5) / w, 0, 1); v = np.clip((np.arange(H) - G + .5) / h, 0, 1)
        fi = np.interp(u, r['us'], np.arange(len(r['us']))).astype(np.float32); fj = np.interp(v, r['vs'], np.arange(len(r['vs']))).astype(np.float32)
        mk = None; samp = lambda A, a=fi, b=fj: cv2.remap(A.astype(np.float32).transpose(1, 0, 2), np.tile(a[None], (len(b), 1)), np.tile(b[:, None], (1, len(a))), cv2.INTER_LINEAR)
        X = samp(r['P']); N = samp(r['N']); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-6); K = r['kind']; ppm = w / q['su']
        n1, n2, n3 = noise(H, W, 70, 70, rs), noise(H, W, 14, 14, rs), noise(H, W, 2.2, 2.2, rs)
        s_, t_ = u * q['su'], v * q['sv']; ln = np.zeros((H, W), np.float32); fs_ = np.zeros((H, W), np.float32); ton = np.zeros((H, W), np.float32); vek = None
        if K in ('paint', 'uveg'):
            if 'Q' in r: g.q = samp(np.repeat(r['Q'][..., None], 3, -1))[..., 0]
            c, ro, me = liv(X[..., 0], X[..., 1], X[..., 2], N[..., 0], N[..., 1], N[..., 2], r['name']) if K == 'paint' else (None, None, None)
            if K == 'uveg': c = np.empty((H, W, 3), np.float32); c[:] = hx('#0d1a21'); c *= (1 + .5 * np.clip(N[..., 1:2], 0, 1)); ro = np.full((H, W), .07, np.float32); me = np.full((H, W), .55, np.float32)
            if K == 'paint' and getattr(g, 'ln_', None) is not None: ln = np.maximum(ln, g.ln_.astype(np.float32)); g.ln_ = None
            c = np.array(c, np.float32); mk = np.stack([arny_maszk(c, q_) for q_ in (SARGA, ZOLD)] + [np.zeros((H, W), np.float32)], -1); ro = np.full((H, W), .36, np.float32) if ro is None else ro.astype(np.float32); me = np.full((H, W), .06, np.float32) if me is None else me.astype(np.float32)
            # matricák
            for d in g.dec:
                if d['parts'] and not any(r['name'].startswith(p) for p in d['parts']): continue
                sk = d['sik']; a = d['im']; ww = d['w']; hh = ww * a.shape[0] / a.shape[1]; c1, c2 = d['c']
                if sk[0] == 'x': sg = 1 if sk[1] == '+' else -1; U_ = -(X[..., 2] - c1) * sg; V_ = -(X[..., 1] - c2); m = N[..., 0] * sg > d['nmin']
                else: sg = 1 if sk[1] == '+' else -1; U_ = (X[..., 0] - c1) * sg; V_ = X[..., 2] - c2; m = N[..., 1] * sg > d['nmin']
                if d['rot']: ca, sa = math.cos(math.radians(d['rot'])), math.sin(math.radians(d['rot'])); U_, V_ = U_ * ca + V_ * sa, -U_ * sa + V_ * ca
                U_ = U_ / ww + .5; V_ = V_ / hh + .5; m &= (U_ > 0) & (U_ < 1) & (V_ > 0) & (V_ < 1)
                if not m.any(): continue
                f = max(1, int(a.shape[1] / (ww * ppm) * .8)); aa = cv2.resize(a, (max(2, a.shape[1] // f), max(2, a.shape[0] // f)), interpolation=cv2.INTER_AREA) if f > 1 else a
                o = cv2.remap(aa, (U_ * aa.shape[1] - .5).astype(np.float32), (V_ * aa.shape[0] - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); al = (o[..., 3] * m)[..., None]; c = c * (1 - al) + o[..., :3] * al; fk = al[..., 0] * np.clip(1.6 - o[..., :3].sum(2) / .3, 0, 1) * np.clip(mk[..., 0] + mk[..., 1], 0, 1); mk = mk * (1 - al); mk[..., 2] += fk; ro = ro * (1 - al[..., 0]) + .32 * al[..., 0]
            uv_ = ro < .1  # üveg: a festésben megadott ablakok
            if r['pan'] and K == 'paint':
                du, dv = r['pan']; px = lambda s0, t0: (int(round(s0 / q['su'] * w)) + G, int(round(t0 / q['sv'] * h)) + G); wing = 'wing' in r
                def cel(a, b, a1, b1):
                    p, p1 = px(a, b), px(a1, b1); ton[p[1]:p1[1], p[0]:p1[0]] = rs.normal(0, .016) + (rs.choice([-.035, .04]) if rs.rand() < .1 else 0); cv2.rectangle(ln, p, p1, float(rs.uniform(.6, 1)), 2)
                    if rs.rand() < .55 and min(p1[0] - p[0], p1[1] - p[1]) > 26:
                        for xx in range(p[0] + 7, p1[0] - 5, 11): fs_[p[1] + 6:p[1] + 8, xx:xx + 2] = 1; fs_[p1[1] - 7:p1[1] - 5, xx:xx + 2] = 1
                        for yy in range(p[1] + 14, p1[1] - 12, 11): fs_[yy:yy + 2, p[0] + 6:p[0] + 8] = 1; fs_[yy:yy + 2, p1[0] - 7:p1[0] - 5] = 1
                    if rs.rand() < .12 and min(p1[0] - p[0], p1[1] - p[1]) > 46:
                        cx, cy = (p[0] + p1[0]) // 2, (p[1] + p1[1]) // 2; a_, b_ = int((p1[0] - p[0]) * .28), int((p1[1] - p[1]) * .24); cv2.rectangle(ln, (cx - a_, cy - b_), (cx + a_, cy + b_), .8, 2)
                S0 = np.arange(0, q['su'], du); S0 = np.append(S0, q['su']) if q['su'] - S0[-1] > du * .4 else np.append(S0[:-1], q['su'])
                T0 = np.array([0, .1, .26, .5, .74, .87, 1]) * q['sv'] if wing else np.linspace(0, q['sv'], max(2, int(round(q['sv'] / dv))) + 1)
                if wing: T0 = np.array([0, .13, .30, .435, .565, .70, .87, 1]) * q['sv'] if q['sv'] / 2 > dv * 2 else np.array([0, .14, .43, .57, .86, 1]) * q['sv']
                for i, (a, a1) in enumerate(zip(S0, S0[1:])):
                    for b, b1 in zip(T0, T0[1:]):
                        rr = rs.rand()
                        if rr < .2 and not wing: m_ = (b + b1) / 2; cel(a, b, a1, m_); cel(a, m_, a1, b1)
                        elif rr < .4: m_ = lerp(a, a1, rs.choice([.35, .5, .65])); cel(a, b, m_, b1); cel(m_, b, a1, b1)
                        else: cel(a, b, a1, b1)
                sf = 1 - uv_.astype(np.float32); ln *= sf; fs_ *= sf; ton *= sf
            nu = ~uv_
            c = c * (1 + (ton + n1 * .012 + n2 * .008 + n3 * .006) * nu)[..., None]
            if K == 'paint':
                l_ = cv2.GaussianBlur(ln, (0, 0), .7); gr = cv2.GaussianBlur(ln, (0, 0), 6); c *= (1 - np.clip(gr, 0, 1) * .16 * koszt * np.clip(1 + n2 * .5, .2, 2))[..., None]; c = c * (1 - (l_ * .5)[..., None]) + hx('#22272b') * (l_ * .5)[..., None]; c = c * (1 - (fs_ * .30)[..., None])
                # menetszél irányú csíkok
                ax = 1 if 'wing' in r else 0; sd = (rs.rand(H, W) > .9988).astype(np.float32) * np.clip(gr * 2.2 + .12, 0, 1); n_ = int(min(260, (H if ax else W) * .3)) | 1; ke = np.exp(-np.arange(n_) / (n_ * .3)).astype(np.float32); st = np.zeros((H, W), np.float32)
                if ax:  # felső felület: v csökken hátrafelé; alsó: nő
                    k2 = np.concatenate([np.zeros(n_ - 1, np.float32), ke]); up = cv2.filter2D(sd, -1, k2[:, None], borderType=0); dn = cv2.filter2D(sd, -1, k2[::-1][:, None], borderType=0); mid = H // 2; st[:mid] = up[:mid]; st[mid:] = dn[mid:]
                else: st = cv2.filter2D(sd, -1, np.concatenate([ke[::-1], np.zeros(n_ - 1, np.float32)])[None], borderType=0)
                st = np.clip(cv2.GaussianBlur(st, (0, 0), .9) * 1.6, 0, 1) * nu * .5 * koszt; c = c * (1 - st[..., None]) + hx('#4a4338') * st[..., None]
                al_ = np.clip(-N[..., 1], 0, 1) * np.clip(.35 + n1 * .3, 0, 1) * .16 * koszt * nu; c = c * (1 - al_[..., None]) + hx('#5a5144') * al_[..., None]
                ch = sm(n3 * .55 + n2 * .5 + np.clip(gr, 0, 1) * 1.1, 2.55, 2.9) * nu * kopas; c = c * (1 - .7 * ch[..., None]) + hx('#b4b8ba') * .7 * ch[..., None]; me += ch * .5; ro = np.where(nu, np.clip(ro + n2 * .02 + n1 * .02 + st * .25 + l_ * .15, .2, .95), ro)
        elif K == 'kerek':
            rr = np.hypot(X[..., 1] - g_c(r)[1], X[..., 2] - g_c(r)[2]) / r['rr']; f_ = r.get('felni', .575); rr = np.where(rr < f_, rr * .575 / f_, .575 + (rr - f_) * .425 / (1 - f_)); an = np.arctan2(X[..., 1] - g_c(r)[1], X[..., 2] - g_c(r)[2]); ty = sm(rr, .56, .59); stil = r.get('stil'); hub = np.empty((H, W, 3), np.float32); hub[:] = hx({'acel': '#b9bcba', 'alu': '#c9cdd0', 'teher': '#c4c7c5', 'krom': '#d9dcdd', 'traktor': r.get('szin', '#c33')}.get(stil, '#c3c7c5')); hub *= (1 - .45 * sm(rr, .3, .55))[..., None]
            if stil == 'alu': sp = np.abs(((an / (2 * np.pi) * 5) % 1) - .5); hole = (rr > .16) & (rr < .53) & (sp < .5 - .055 / np.maximum(rr, .1))
            elif stil == 'teher': hole = (np.abs(rr - .43) < .05) & (np.abs(((an / (2 * np.pi) * 10) % 1) - .5) < .24); b_ = np.hypot(rr - .27, (((an / (2 * np.pi) * 10) % 1) - .5) * 2 * np.pi / 10 * .27) < .02; hub[b_] = hx('#55595b'); hub[rr < .17] = hx('#8b9093')
            elif stil in ('acel', 'krom'): hole = (np.abs(rr - .45) < .035) & (np.abs(((an / (2 * np.pi) * 12) % 1) - .5) < .2); hub[(rr > .3) & (rr < .33)] *= .6; hub[(rr > .515) & (rr < .53)] *= .7; dt = rr < (.27 if stil == 'krom' else .15); hub[dt] = hx('#e6eaec' if stil == 'krom' else '#33373a')
            elif stil == 'traktor': hole = np.zeros_like(rr, bool); b_ = np.hypot(rr - .3, (((an / (2 * np.pi) * 8) % 1) - .5) * 2 * np.pi / 8 * .3) < .022; hub[b_] = hx('#8f9496'); hub[(rr > .4) & (rr < .42)] *= .6
            else: hole = (np.abs(rr - .38) < .06) & (np.abs((an / (2 * np.pi) * 7) % 1 - .5) < .25)
            hub[hole] = .05; tr = np.empty((H, W, 3), np.float32); tr[:] = hx('#1e1f20'); tr *= (1 + n2 * .1 + .4 * np.exp(-((rr - .78) / .02) ** 2) - .4 * ((np.abs(((u * 40) % 1) - .5) < .12)[None] * (rr > .97)))[..., None]
            c = hub * (1 - ty[..., None]) + tr * ty[..., None]; ro = .45 + .45 * ty; me = .4 * (1 - ty)
        elif K == 'lapat':
            c = np.empty((H, W, 3), np.float32); c[:] = hx(SIMA[r['szin']][0]) if r['szin'] in SIMA else hx(r['szin']); c[:, u > .92] = hx(r['hegy']); c[:, (u > .84) & (u < .88)] = hx('#e8e6df') if r['rr'] < 3 else c[:, (u > .84) & (u < .88)]
            e = np.exp(-(np.abs(v - .5) / .04) ** 2)[:, None] * (u > .3); c = c * (1 - .5 * e[..., None]) + .55 * .5 * e[..., None]; c *= (1 + n2 * .04 + n3 * .02)[..., None]; ro = np.full((H, W), .42, np.float32); me = .1 + .5 * e
        else:
            f = SIMA[K]; c = np.empty((H, W, 3), np.float32); c[:] = hx(f[0]); c *= ((.74 + .30 * sm(u, .30, .75))[None, :] * (1 + .10 * np.sign(np.sin(v * 2 * np.pi * 26)))[:, None])[..., None] if K == 'lencse' else 1; c *= (1 + n2 * .05 + n3 * .03 - np.clip(n1, 0, 2) * .05)[..., None]; ro = np.clip(np.full((H, W), f[1], np.float32) + n2 * .04, .05, 1); me = np.full((H, W), f[2], np.float32)
            if K == 'fuvo': c *= (1 - .25 * (np.abs((v * 14) % 1 - .5) > .46))[:, None, None]; c = c * (1 - .4 * u[None, :, None]) + hx('#2a2624') * .4 * u[None, :, None]
        # környezeti árnyék
        if not r['node'].startswith(('prop', 'rotor', 'tail')) and w * h > 900 and not (r['share'] or '').startswith(('cso', 'kerek', 'agy', 'rendsz')):
            a, b = min(W, max(8, int(q['su'] / meret * 150) + 6)), min(H, max(8, int(q['sv'] / meret * 150) + 6)); fa = np.interp((np.arange(a) + .5) / a * W - .5, np.arange(W), fi).astype(np.float32); fb = np.interp((np.arange(b) + .5) / b * H - .5, np.arange(H), fj).astype(np.float32)
            Pp = samp(r['P'], fa, fb).reshape(-1, 3); Nn = samp(r['N'], fa, fb).reshape(-1, 3); Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-6); D = meret * .11; o = np.zeros(len(Pp)); wt = np.zeros(len(Pp))
            for d in hd:
                k_ = Nn @ d; dd = np.sign(k_)[:, None] * d; dd = np.where(np.abs(k_)[:, None] < 1e-6, d, dd); og = Pp + Nn * meret * .0025; hit = RI.intersects_first(og, dd); ok = hit >= 0; t = np.full(len(Pp), D)
                if ok.any(): f0 = occ.triangles[hit[ok]][:, 0]; nn = occ.face_normals[hit[ok]]; de = (dd[ok] * nn).sum(1); t[ok] = np.abs(((f0 - og[ok]) * nn).sum(1) / np.where(np.abs(de) < 1e-9, 1e-9, de))
                o += np.abs(k_) * np.clip(t / D, 0, 1) ** .55; wt += np.abs(k_)
            ao = cv2.resize(cv2.GaussianBlur((o / np.maximum(wt, 1e-6)).reshape(b, a).astype(np.float32), (0, 0), .8), (W, H), interpolation=cv2.INTER_CUBIC); ao = np.clip(ao, .15, 1)
        else: ao = np.ones((H, W), np.float32)
        c = c * (.42 + .58 * ao)[..., None]
        hm = -cv2.GaussianBlur(ln, (0, 0), .8) * 1. - fs_ * .5 + n2 * .035; dx = cv2.Sobel(hm.astype(np.float32), cv2.CV_32F, 1, 0, ksize=3) / 4; dy = cv2.Sobel(hm.astype(np.float32), cv2.CV_32F, 0, 1, ksize=3) / 4; nn = np.stack([-dx, dy, np.ones_like(dx)], -1); nn /= np.linalg.norm(nn, axis=2, keepdims=True)
        g8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); sl = (slice(y0 - G, y0 + h + G), slice(x0 - G, x0 + w + G)); col[sl] = g8(c); orm[sl] = g8(np.stack([ao, np.broadcast_to(ro, ao.shape), np.broadcast_to(me, ao.shape)], -1)); nrm[sl] = g8(nn * .5 + .5)
        if mk is not None: msk[sl] = g8(mk)
    g.maszk = msk; return col, orm, nrm
def g_c(r): return r['P'].reshape(-1, 3).min(0) / 2 + r['P'].reshape(-1, 3).max(0) / 2
def glb(g, tex, ki, SS=4096, q=2048, extra=None, maszk=None):
    J = dict(asset=dict(version='2.0', generator='HGWS legigep'), scene=0, scenes=[dict(nodes=[0])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)]); B = bytearray()
    def bv(b, t=None):
        while len(B) % 4: B.append(0)
        o = len(B); B.extend(b); J['bufferViews'].append(dict(buffer=0, byteOffset=o, byteLength=len(b), **({'target': t} if t else {}))); return len(J['bufferViews']) - 1
    def acc(a, ty, ct, t, mm=0):
        d = dict(bufferView=bv(np.ascontiguousarray(a).tobytes(), t), componentType=ct, count=len(a), type=ty)
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        J['accessors'].append(d); return len(J['accessors']) - 1
    for a, sz, ql in ((tex[0], q, 88), (tex[1], q // 2, 84), (tex[2], q // 2 if q < 3000 else 2048, 86)):
        by = io.BytesIO(); Image.fromarray(cv2.resize(a, (sz, sz), interpolation=cv2.INTER_AREA)).save(by, 'JPEG', quality=ql, subsampling=0 if ql == 88 else 2); J['images'].append(dict(mimeType='image/jpeg', bufferView=bv(by.getvalue()))); J['textures'].append(dict(sampler=0, source=len(J['images']) - 1))
    if maszk is not None: by = io.BytesIO(); Image.fromarray(cv2.resize(maszk, (min(q, 1024),) * 2, interpolation=cv2.INTER_AREA)).save(by, 'JPEG', quality=80); J['images'].append(dict(mimeType='image/jpeg', bufferView=bv(by.getvalue()))); J['textures'].append(dict(sampler=0, source=3))
    J['materials'].append(dict(name='festek', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=1)), normalTexture=dict(index=2), occlusionTexture=dict(index=1), **({'emissiveTexture': dict(index=3)} if maszk is not None else {})))
    J['nodes'].append(dict(name=g.nev, children=[], **({'extras': extra} if extra else {}))); tot = 0
    for nd, pv in g.node.items():
        V, N, U, I = [], [], [], []; n0 = 0
        for r in g.R:
            if r['node'] != nd: continue
            P = r['P']; nu, nv = P.shape[:2]; x0, y0, w, h = r['isl']['at']; uu, vv = np.meshgrid(r['us'], r['vs'], indexing='ij'); V.append(P.reshape(-1, 3) - pv); N.append(r['N'].reshape(-1, 3)); U.append(np.stack([(x0 + uu * w) / SS, (y0 + vv * h) / SS], -1).reshape(-1, 2))
            i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); a = (i * nv + j).ravel(); b, c, d = a + 1, a + nv, a + nv + 1; F = np.concatenate([np.stack([a, c, b], 1), np.stack([b, c, d], 1)]); p = P.reshape(-1, 3); fn = np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-10; F, fn = F[ok], fn[ok]
            if (fn * r['N'].reshape(-1, 3)[F].sum(1)).sum() < 0: F = F[:, ::-1]
            I.append(F + n0); n0 += len(p)
        if not V: J['nodes'].append(dict(name=nd, translation=list(map(float, pv)))); J['nodes'][0]['children'].append(len(J['nodes']) - 1); continue
        V, N, U, I = np.concatenate(V).astype(np.float32), np.concatenate(N).astype(np.float32), np.concatenate(U).astype(np.float32), np.concatenate(I); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); N[np.linalg.norm(N, axis=1) < .5] = (0, 1, 0); tot += len(I); big = len(V) > 65535
        J['meshes'].append(dict(name=nd, primitives=[dict(attributes=dict(POSITION=acc(V, 'VEC3', 5126, 34962, 1), NORMAL=acc(N, 'VEC3', 5126, 34962), TEXCOORD_0=acc(U, 'VEC2', 5126, 34962)), indices=acc(I.reshape(-1).astype(np.uint32 if big else np.uint16), 'SCALAR', 5125 if big else 5123, 34963), material=0)])); J['nodes'].append(dict(name=nd, mesh=len(J['meshes']) - 1, translation=list(map(float, pv)))); J['nodes'][0]['children'].append(len(J['nodes']) - 1)
    while len(B) % 4: B.append(0)
    J['buffers'] = [dict(byteLength=len(B))]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); open(ki, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x4E4942) + bytes(B)); return tot
