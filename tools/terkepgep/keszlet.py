"""Épület- és utcabútor-készlet: dobozok, hengerek, hasábok, forgástestek egyetlen hálóba gyűjtve.
Csúcsonként: szín (árnyékolással, sugárkövetett környezeti árnyék), felület-uv (m-ben mérve, a csempe méretével osztva) és felületfajta (_FAJ).
Fajták: 0–11 a felulet.jpg csempéi, 12 sima festék, 13 fém, 14 króm, 15 üveg, 16 lámpatest (éjjel világít), 17 matt sötét, 18 fa, 20+ n: a homlokzat n. cellája (uv 0–1)."""
import numpy as np, json, struct, math, trimesh, os
CS = {0: 3., 1: 2.56, 2: 2.6, 3: 3.2, 4: 3., 5: 3., 6: 2., 7: 2.4, 8: 2.5, 9: 2., 10: 3., 11: 4., 18: 1.6}
hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
class Ep:
    def __init__(s): s.P, s.N, s.C, s.U, s.F, s.T = [], [], [], [], [], []; s.n = 0; s.tr = np.eye(4)
    def be(s, P, N, U, T, faj, col):
        P = np.asarray(P, float); N = np.asarray(N, float); R = s.tr[:3, :3]; s.P.append(P @ R.T + s.tr[:3, 3]); s.N.append(N @ R.T); s.U.append(np.asarray(U, float)); s.C.append(np.tile(hx(col) if isinstance(col, str) else np.asarray(col), (len(P), 1))); s.F.append(np.full(len(P), faj, float)); s.T.append(np.asarray(T) + s.n); s.n += len(P)
    def hol(s, x=0, y=0, z=0, ry=0): c, q = math.cos(ry), math.sin(ry); s.tr = np.array([[c, 0, q, x], [0, 1, 0, y], [-q, 0, c, z], [0, 0, 0, 1.]]); return s
    def lap(s, o, a, b, faj, col, sub=1.2, uv=None):   # téglalap: o sarok, a és b élvektor; normál a×b
        o, a, b = [np.asarray(v, float) for v in (o, a, b)]; la, lb = np.linalg.norm(a), np.linalg.norm(b)
        if la < 1e-6 or lb < 1e-6: return
        na, nb = max(1, int(math.ceil(la / sub))), max(1, int(math.ceil(lb / sub))); n = np.cross(a, b); n /= np.linalg.norm(n); i, j = np.meshgrid(np.linspace(0, 1, na + 1), np.linspace(0, 1, nb + 1), indexing='ij'); P = o + i[..., None] * a + j[..., None] * b; W = P
        if faj >= 20: U = np.stack([i, 1 - j], -1) if uv is None else np.stack([i * uv[0], 1 - j * uv[1]], -1)
        else:
            k = CS.get(int(faj), 2.); U = np.stack([W[..., 2] if abs(n[0]) > .7 else W[..., 0], (W[..., 2] if abs(n[1]) > .7 else -W[..., 1])], -1) / k
            if faj == 18 and lb > la or faj == 8 and uv == 'fekvo': U = U[..., ::-1]
        g = np.arange((na + 1) * (nb + 1)).reshape(na + 1, nb + 1); T = np.concatenate([np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 3)]); s.be(P.reshape(-1, 3), np.tile(n, (P.size // 3, 1)), U.reshape(-1, 2), T, faj, col)
    def d(s, c, m, faj, col, ry=0., al=0, sub=1.2, uv=None, kihagy=''):   # doboz: c = középpont (al=1: az alja), m = méretek; kihagy: x X y Y z Z oldalak
        c = np.array(c, float); m = np.array(m, float); 
        if al: c[1] += m[1] / 2
        h = m / 2; co, si = math.cos(ry), math.sin(ry); ex, ey, ez = np.array([co, 0, -si]), np.array([0, 1., 0]), np.array([si, 0, co]); X, Y, Z = ex * m[0], ey * m[1], ez * m[2]; K = lambda i, j, k: c + ex * h[0] * i + ey * h[1] * j + ez * h[2] * k
        for nev, o, a, b in (('X', K(1, -1, 1), -Z, Y), ('x', K(-1, -1, -1), Z, Y), ('Z', K(-1, -1, 1), X, Y), ('z', K(1, -1, -1), -X, Y), ('Y', K(-1, 1, 1), X, -Z), ('y', K(-1, -1, -1), X, Z)):
            if nev not in kihagy: s.lap(o, a, b, faj, col, sub, uv)
    def cs(s, a, b, r, faj, col, n=8, r2=None, veg=1):   # rúd / kúp
        a, b = np.array(a, float), np.array(b, float); r2 = r if r2 is None else r2; D = b - a; L = np.linalg.norm(D); D /= L; u = np.cross(D, [0, 1, 0] if abs(D[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(D, u); th = np.linspace(0, 2 * np.pi, n + 1); rad = np.cos(th)[:, None] * u + np.sin(th)[:, None] * v; m = max(1, int(L / 2.5)); P, N, U = [], [], []
        for q in range(m + 1): t = q / m; rr = r + (r2 - r) * t; P.append(a + D * L * t + rad * rr); N.append(rad); U.append(np.stack([th * max(r, r2) / 2, np.full(n + 1, t * L / 2)], -1))
        g = np.arange((m + 1) * (n + 1)).reshape(m + 1, n + 1); T = np.concatenate([np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 3)]); s.be(np.concatenate(P), np.concatenate(N), np.concatenate(U), T, faj, col)
        if veg:
            for p, rr, nn in ((a, r, -D), (b, r2, D)):
                if rr < .015: continue
                Q = np.vstack([p, p + rad[:-1] * rr]); k = np.arange(n); t = np.stack([0 * k, 1 + k, 1 + (k + 1) % n], 1); t = t if np.dot(np.cross(Q[1] - Q[0], Q[2] - Q[0]), nn) > 0 else t[:, ::-1]; s.be(Q, np.tile(nn, (n + 1, 1)), np.zeros((n + 1, 2)), t, faj, col)
    def ut(s, pts, r, faj, col, n=7):
        for a, b in zip(pts, pts[1:]): s.cs(a, b, r, faj, col, n, veg=0)
    def forg(s, prof, c, faj, col, n=20):   # forgástest az y tengely körül; prof: [(r, y)] alulról felfelé
        pr = np.array(prof, float); th = np.linspace(0, 2 * np.pi, n + 1); P = np.stack([pr[:, 0][:, None] * np.cos(th), np.repeat(pr[:, 1][:, None], n + 1, 1), -pr[:, 0][:, None] * np.sin(th)], -1) + np.array(c, float); d = np.gradient(pr, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); N = np.stack([d[:, 1][:, None] * np.cos(th), np.repeat(-d[:, 0][:, None], n + 1, 1), -d[:, 1][:, None] * np.sin(th)], -1); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))]); U = np.stack(np.meshgrid(l / 3, th * pr[:, 0].max() / 3, indexing='ij')[::-1], -1); m = len(pr); g = np.arange(m * (n + 1)).reshape(m, n + 1); T = np.concatenate([np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 3)]); s.be(P.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), T, faj, col)
    def poli(s, pts, z0, z1, faj, col, vegfaj=None, vegcol=None):   # x-y síkú konvex sokszög (óramutatóval ellentétes) kihúzva z0→z1
        p = np.array(pts, float); n = len(p)
        for z, sg in ((z1, 1), (z0, -1)): Q = np.column_stack([p, np.full(n, z)]); f = vegfaj if vegfaj is not None else faj; k = np.arange(1, n - 1); t = np.stack([0 * k, k, k + 1], 1); s.be(Q, np.tile([0, 0, sg], (n, 1)), np.column_stack([p[:, 0], -p[:, 1]]) / CS.get(f, 2.), t if sg > 0 else t[:, ::-1], f, vegcol or col)
        for a, b in zip(p, np.roll(p, -1, 0)): s.lap([a[0], a[1], z1], [0, 0, z0 - z1], [b[0] - a[0], b[1] - a[1], 0], faj, col) if 0 else s.lap([a[0], a[1], z0], [b[0] - a[0], b[1] - a[1], 0], [0, 0, z1 - z0], faj, col)
    # ---- összetett elemek
    def ablak(s, x, y, z, w, h, ry=0, n=2, keret='#e9e8e4', v=.06, uveg='#ffffff', m=.10, parkany=1):   # valódi mélységű ablak a +z síkon (y: alja)
        t = s.tr; s.tr = t @ Ep().hol(x, y, z, ry).tr; s.d([0, h / 2, .02], [w, h, .02], 15, uveg, kihagy='xXyYz', sub=9)
        for a, b, q, r in ((0, v / 2, w, v), (0, h - v / 2, w, v)): s.d([a, b, .045], [q, r, m], 12, keret, sub=9, kihagy='z')
        for i in range(n + 1): s.d([-w / 2 + v / 2 + i * (w - v) / n, h / 2, .045], [v, h, m], 12, keret, sub=9, kihagy='z')
        if parkany: s.d([0, -.03, .10], [w + .16, .05, .24], 12, '#b9b7b1', sub=9)
        s.tr = t
    def lampa(s, x, y, z, ry=0): t = s.tr; s.tr = t @ Ep().hol(x, y, z, ry).tr; s.d([0, 0, .12], [.34, .12, .24], 12, '#3b4046', sub=9); s.d([0, -.07, .14], [.28, .02, .16], 16, '#fff2d8', sub=9); s.tr = t
    def mentes(s, ki, ao=1, tav=3.5, erő=.85, talaj=1):
        P, N, C, U, F, T = [np.concatenate(a) for a in (s.P, s.N, s.C, s.U, s.F, s.T)]
        if ao:
            V, t = P, T
            if talaj: b = np.abs(P).max() * 4 + 5; V = np.vstack([P, [[-b, -.01, -b], [b, -.01, -b], [b, -.01, b], [-b, -.01, b]]]); k = len(P); t = np.vstack([T, [[k, k + 2, k + 1], [k, k + 3, k + 2]]])
            R = trimesh.Trimesh(V, t, process=False).ray; K = 56; i = np.arange(K) + .5; ph = i * 2.39996; cz = np.sqrt(1 - i / K); sz = np.sqrt(i / K); up = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); A = np.cross(up, N); A /= np.maximum(np.linalg.norm(A, axis=1, keepdims=True), 1e-9); B = np.cross(N, A); S = np.zeros(len(P)); org = P + N * .02
            for q in range(K):
                D = A * (sz[q] * math.cos(ph[q])) + B * (sz[q] * math.sin(ph[q])) + N * cz[q]; h = R.intersects_first(org, D); m = h >= 0
                if m.any(): f0 = V[t[h[m]][:, 0]]; nn = np.cross(V[t[h[m]][:, 1]] - f0, V[t[h[m]][:, 2]] - f0); de = (D[m] * nn).sum(1); ds = np.abs(((f0 - org[m]) * nn).sum(1) / np.where(np.abs(de) < 1e-12, 1e-12, de)); S[m] += np.clip(1 - ds / tav, 0, 1) * (ds > .16)
            C = C * (1 - erő * np.clip(S / K, 0, .72))[:, None]
        q = (np.clip(C, 0, 1) * 65535 + .5).astype(np.uint16); J = dict(asset=dict(version='2.0', generator='HGWS terkepgep'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name=os.path.basename(ki)[:-4])], materials=[dict(name='terkep')], buffers=[], bufferViews=[], accessors=[]); Bf = bytearray()
        def acc(a, ct, ty, tg=34962, norm=False, mm=False):
            while len(Bf) % 4: Bf.append(0)
            b = a.tobytes(); J['bufferViews'].append(dict(buffer=0, byteOffset=len(Bf), byteLength=len(b), target=tg)); Bf.extend(b); d = dict(bufferView=len(J['bufferViews']) - 1, componentType=ct, count=len(a), type=ty)
            if norm: d['normalized'] = True
            if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
            J['accessors'].append(d); return len(J['accessors']) - 1
        n8 = np.zeros((len(N), 4), np.int8); n8[:, :3] = np.round(N * 127); q4 = np.concatenate([q, np.full((len(q), 1), 65535, np.uint16)], 1)
        at = dict(POSITION=acc(P.astype(np.float32), 5126, 'VEC3', mm=True), NORMAL=acc(N.astype(np.float32), 5126, 'VEC3'), COLOR_0=acc(q4, 5123, 'VEC4', norm=True), TEXCOORD_0=acc(U.astype(np.float32), 5126, 'VEC2'), _FAJ=acc(F.astype(np.float32).reshape(-1), 5126, 'SCALAR')); ix = acc(T.astype(np.uint32).reshape(-1) if len(P) > 65535 else T.astype(np.uint16).reshape(-1), 5125 if len(P) > 65535 else 5123, 'SCALAR', 34963)
        J['meshes'] = [dict(primitives=[dict(attributes=at, indices=ix, material=0)])]
        while len(Bf) % 4: Bf.append(0)
        J['buffers'] = [dict(byteLength=len(Bf))]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(ki, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(Bf)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(Bf), 0x4E4942) + bytes(Bf)); print(os.path.basename(ki), len(T), 'háromszög', os.path.getsize(ki) // 1024, 'KB', np.round(P.min(0), 2), np.round(P.max(0), 2), flush=True)
