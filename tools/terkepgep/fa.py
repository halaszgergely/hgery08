"""python3 fa.py <modell mappa> <textúra mappa> – fák és bokor: törzs + ágak + levélcsomó-lapok, közös lombtextúrával (2×2 csempe: lombos ág, nyírág, fenyőág, kéreg)."""
import sys, math, numpy as np, cv2, os, json, struct
from keszlet import Ep, hx
S = 512
def lomb(fajta, rs):   # egy levélcsomó átlátszó háttéren (BGR float + alfa)
    c = np.zeros((S, S, 3), np.float32); a = np.zeros((S, S), np.float32); szin = {0: ((.20, .34, .09), (.36, .50, .16)), 1: ((.30, .42, .14), (.48, .56, .22)), 2: ((.06, .14, .07), (.13, .25, .12))}[fajta]
    def raj(pts, col, sh=4): p = np.round(np.array(pts) * 16).astype(np.int32); cv2.fillPoly(c, [p], col, cv2.LINE_AA, 4); cv2.fillPoly(a, [p], 1., cv2.LINE_AA, 4)
    def level(x, y, an, l, w, k):
        t = np.linspace(0, 1, 7); wd = np.sin(np.pi * t ** (.75 if fajta == 0 else .9)) * w; ca, sa = math.cos(an), math.sin(an); L = [(x + ca * l * q - sa * d, y + sa * l * q + ca * d) for q, d in zip(t, wd)]; R = [(x + ca * l * q + sa * d, y + sa * l * q - ca * d) for q, d in zip(t, wd)]; m = rs.rand(); col = tuple(float(v) for v in (np.array(szin[0]) * (1 - m) + np.array(szin[1]) * m) * k)
        raj(L + R[::-1], col); raj([(x, y)] + R[1:-1] + [L[-1]], tuple(v * .80 for v in col))
    if fajta < 2:
        N = 460 if fajta == 0 else 700; P = []
        for _ in range(N): r = math.sqrt(rs.rand()) * .43 * S * (1 + .12 * math.sin(rs.rand() * 20)); t = rs.rand() * 6.283; P.append((S / 2 + r * math.cos(t), S / 2 + r * math.sin(t) * .92))
        for _ in range(16): t = rs.rand() * 6.28; cv2.line(c, (S // 2, S // 2), (int(S / 2 + math.cos(t) * S * .36), int(S / 2 + math.sin(t) * S * .36)), (.13, .09, .05), 3, cv2.LINE_AA); cv2.line(a, (S // 2, S // 2), (int(S / 2 + math.cos(t) * S * .36), int(S / 2 + math.sin(t) * S * .36)), 1., 3, cv2.LINE_AA)
        for i, (x, y) in enumerate(P): an = math.atan2(y - S / 2, x - S / 2) + rs.normal(0, .8); l = rs.uniform(30, 48) if fajta == 0 else rs.uniform(18, 28); level(x, y, an, l, l * (.36 if fajta == 0 else .30), .45 + .65 * i / N)
    else:   # lucfenyő ága: gerinc a bal szélen kezdődik, két oldalt tűs hajtások
        for j in range(3):
            for sg in (-1, 1):
                for x0 in np.arange(16, S - 60, 24):
                    L = (S - x0) * .42 * rs.uniform(.75, 1.05); an = sg * rs.uniform(.75, 1.05); x1, y1 = x0 + math.cos(an) * L, S / 2 + math.sin(an) * L
                    for q in np.linspace(.02, 1, max(4, int(L / 5))):
                        px, py = x0 + (x1 - x0) * q, S / 2 + (y1 - S / 2) * q
                        for s2 in (-1, 1): b = an + s2 * rs.uniform(.5, .9); l = rs.uniform(12, 20) * (1.1 - .4 * q); k = rs.uniform(.6, 1.2) * (.55 + .25 * j); col = tuple(float(v) for v in np.array(szin[rs.randint(2)]) * k); p, r = (int(px * 16), int(py * 16)), (int((px + math.cos(b) * l) * 16), int((py + math.sin(b) * l) * 16)); cv2.line(c, p, r, col, 2, cv2.LINE_AA, 4); cv2.line(a, p, r, 1., 2, cv2.LINE_AA, 4)
        cv2.line(c, (0, S // 2), (S - 40, S // 2), (.16, .11, .07), 6, cv2.LINE_AA); cv2.line(a, (0, S // 2), (S - 40, S // 2), 1., 6, cv2.LINE_AA)
    a[:3] = a[-3:] = 0; a[:, -3:] = 0
    if fajta < 2: a[:, :3] = 0
    m = a > .5; at = c[m].mean(0); f = c.copy(); f[~m] = at   # a háttér a lomb átlagszíne: a kicsinyített szintek széle nem sötétedik
    for r in (3, 7, 15): b = cv2.blur(np.where(m[..., None], c, 0), (r, r)); w = cv2.blur(m.astype(np.float32), (r, r)); k = (~m) & (w > .02); f[k] = (b / np.maximum(w, 1e-4)[..., None])[k] if r == 15 else f[k]
    return f, a
def kereg(rs):
    y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S; F = np.fft.rfft2(rs.randn(S, S)); fy = np.abs(np.fft.fftfreq(S))[:, None] * S * 5; fx = np.fft.rfftfreq(S)[None] * S; n = np.fft.irfft2(F / np.maximum(np.hypot(fx, fy), 6) ** 1.3 * (fx + fy > 0), (S, S)); n = n / n.std(); v = np.clip(.5 + .22 * n - .5 * (np.abs(n) < .10), .1, 1.2)[..., None]; barna = np.array([.27, .21, .15]) * v; c = barna.astype(np.float32); h = S // 2
    ny = np.fft.irfft2(np.fft.rfft2(rs.randn(S, S)) / np.maximum(np.hypot(fx * 4, fy / 5), 5) ** 1.2, (S, S)); ny = ny / ny.std(); c[:, h:] = np.array([.74, .72, .67]) * (1 - .8 * np.clip((ny[:, h:, None] - 1.1) * 2.5, 0, 1)) * (1 + .04 * n[:, h:, None]); return c, np.ones((S, S), np.float32)   # bal fele barna kéreg, jobb fele nyír
class Fa(Ep):
    def rud(s, a, b, r, r2, nyir=0, n=6):   # kéregfelületű ág
        i = len(s.P); s.cs(a, b, r, 0, '#ffffff', n, r2, veg=0); U = s.U[i]; u = U[:, 0] / max(U[:, 0].max(), 1e-6); s.U[i] = np.stack([.5 + (.02 + .21 * u + (.25 if nyir else 0)), 1 - .5 * np.mod(U[:, 1] * .35, .96)], -1)
    def level(s, c, m, fajta, rs, koz, sug, ir=None, k=1., all_=0):   # lombkártya: gömbszerű normállal, belül sötétebb
        c = np.array(c, float); n = rs.normal(size=3); n /= np.linalg.norm(n)
        if ir is None: u = np.cross(n, [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(u, n); o = c - (u + v) * m / 2; P = [o, o + u * m, o + (u + v) * m, o + v * m]
        else: u = np.array(ir, float); L = np.linalg.norm(u); u /= L; v = np.cross(u, [0, 1, 0]); v /= np.linalg.norm(v); v = np.cross(v, u) if all_ else v; w = m; P = [c - v * w / 2, c + u * L - v * w / 2, c + u * L + v * w / 2, c + v * w / 2]
        P = np.array(P); d = P - koz; N = d / sug; N[:, 1] += .35; N /= np.linalg.norm(N, axis=1, keepdims=True); t = np.clip(np.linalg.norm((P.mean(0) - koz) / sug), 0, 1); f = (.42 + .58 * t ** 1.4) * (.80 + .20 * np.clip((c[1] - koz[1]) / sug[1] + .5, 0, 1)) * rs.uniform(.86, 1.12) * k; x0, y0 = [(0, 0), (.5, 0), (0, .5)][fajta]; e = .004; U = [[x0 + e, y0 + .5 - e], [x0 + .5 - e, y0 + .5 - e], [x0 + .5 - e, y0 + e], [x0 + e, y0 + e]]; s.be(P, N, U, [[0, 1, 2], [0, 2, 3]], 1, [min(f, 1)] * 3)
    def ki(s, ut):   # egyszerű GLB: helyzet, normál, uv, szín
        P, N, C, U, T = [np.concatenate(a) for a in (s.P, s.N, s.C, s.U, s.T)]; J = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], bufferViews=[], accessors=[], materials=[dict(name='lomb', doubleSided=True)]); B = bytearray()
        def acc(a, ct, ty, mm=0, nz=0, tg=34962): J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=a.nbytes, target=tg)); B.extend(a.tobytes()); B.extend(b'\0' * (-len(B) % 4)); d = dict(bufferView=len(J['bufferViews']) - 1, componentType=ct, count=len(a), type=ty); (d.update(min=a.min(0).tolist(), max=a.max(0).tolist()) if mm else 0); (d.update(normalized=True) if nz else 0); J['accessors'].append(d); return len(J['accessors']) - 1
        c8 = np.concatenate([(np.clip(C, 0, 1) * 255).astype(np.uint8), np.full((len(C), 1), 255, np.uint8)], 1); at = dict(POSITION=acc(P.astype(np.float32), 5126, 'VEC3', 1), NORMAL=acc(N.astype(np.float32), 5126, 'VEC3'), TEXCOORD_0=acc(U.astype(np.float32), 5126, 'VEC2'), COLOR_0=acc(c8, 5121, 'VEC4', 0, 1)); J['meshes'] = [dict(primitives=[dict(attributes=at, indices=acc(T.astype(np.uint16).reshape(-1), 5123, 'SCALAR', tg=34963), material=0)])]; J['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4)
        open(ut, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x4E4942) + bytes(B)); print(os.path.basename(ut), len(T), 'háromszög', os.path.getsize(ut) // 1024, 'KB', np.round(P.max(0), 1))
def lombos(H, R, fajta, seed, kartya, m, torzs=.24, nyir=0, lapos=.85, korona=.38):   # H magasság, R koronasugár
    rs = np.random.RandomState(seed); g = Fa(); koz = np.array([0, H * (korona + (1 - korona) / 2), 0]); sug = np.array([R, H * (1 - korona) / 2, R]) * .95; p = np.zeros(3); tr = [p]
    for i in range(1, 5): p = np.array([rs.normal(0, .10) * i * .6, H * .72 * i / 4, rs.normal(0, .10) * i * .6]); tr.append(p)
    rr = [torzs * (1 - .19 * i) for i in range(5)]; g.rud([0, -.4, 0], tr[0] + [0, .02, 0], torzs * 1.35, torzs * 1.12, nyir, 8); [g.rud(a, b, r0 * (1.12 if i == 0 else 1), r1, nyir, 7) for i, (a, b, r0, r1) in enumerate(zip(tr, tr[1:], rr, rr[1:]))]; hegy = []
    for i in range(9): t = .42 + .55 * i / 9; b0 = np.array([np.interp(t * 4, range(5), [q[k] for q in tr]) for k in range(3)]); an = i * 2.4 + rs.uniform(-.3, .3); l = R * rs.uniform(.62, .85); e = b0 + np.array([math.cos(an) * l, l * rs.uniform(.45, .9), math.sin(an) * l]); mid = (b0 + e) / 2 + [0, -.12, 0]; r = torzs * .34 * (1.2 - t * .6); g.rud(b0, mid, r, r * .7, nyir, 5); g.rud(mid, e, r * .7, r * .25, nyir, 4); hegy += [mid, e]
    for i in range(kartya):
        if i < len(hegy): c = hegy[i]
        else: d = rs.normal(size=3); d /= np.linalg.norm(d); c = koz + d * sug * rs.uniform(.45, 1.0) ** .5 * .92 * np.array([1, lapos + .1, 1])
        c = np.array(c); c[1] = max(c[1], H * korona * .92); g.level(c, m * rs.uniform(.8, 1.2), fajta, rs, koz, sug)
    return g
def fenyo(H, R, seed):
    rs = np.random.RandomState(seed); g = Fa(); g.rud([0, -.4, 0], [0, H * .5, 0], .20, .11, 0, 7); g.rud([0, H * .5, 0], [0, H, 0], .11, .02, 0, 5); koz = np.array([0, H * .45, 0]); sug = np.array([R, H * .55, R]); n = 19
    for i in range(n):
        t = i / (n - 1); y = H * (.10 + .84 * t); L = R * (1 - t) ** .85 + .28; k = 7 if t < .6 else 5
        for q in range(k): an = q / k * 6.283 + i * 1.1 + rs.uniform(-.2, .2); ir = [math.cos(an) * L, -L * (.42 - .34 * t), math.sin(an) * L]; g.level([0, y, 0], L * .95, 2, rs, koz, sug, ir, 1.5); g.level([0, y - .1, 0], min(L * .8, 1.7), 2, rs, koz, sug, ir, 1.35, 1)
    g.level([0, H * .93, 0], .5, 2, rs, koz, sug, [.05, H * .085, .02], 1.4); return g
def bokor(seed): rs = np.random.RandomState(seed); g = Fa(); koz = np.array([0, .55, 0]); sug = np.array([1.0, .75, 1.0]); [g.level(koz + (lambda d: d / np.linalg.norm(d))(rs.normal(size=3)) * sug * .62 * [1, .8, 1], rs.uniform(.8, 1.1), 0, rs, koz, sug, None, .9) for _ in range(26)]; return g
if __name__ == '__main__':
    mo, tx = sys.argv[1:3]; rs = np.random.RandomState(3); A = np.zeros((2 * S, 2 * S, 4), np.uint8)
    for i in range(4): c, a = lomb(i, rs) if i < 3 else kereg(rs); sl = (slice(i // 2 * S, (i // 2 + 1) * S), slice(i % 2 * S, (i % 2 + 1) * S)); A[sl] = np.dstack([(np.clip(c, 0, 1) ** (1 / 2.2) * 255)[..., ::-1], np.clip(a, 0, 1) * 255]).astype(np.uint8)
    cv2.imwrite(tx + '/lomb.webp', A, [cv2.IMWRITE_WEBP_QUALITY, 88])
    for n, g in dict(fa_hars=lombos(9.0, 3.3, 0, 1, 118, 2.3), fa_juhar=lombos(11.5, 3.9, 0, 5, 140, 2.6, .30, korona=.34), fa_nyir=lombos(10.5, 2.3, 1, 9, 112, 1.9, .15, 1, korona=.30), fa_fenyo=fenyo(12.5, 2.7, 4), bokor=bokor(2)).items(): g.ki(f'{mo}/{n}.glb')
    print(os.path.getsize(tx + '/lomb.webp') // 1024, 'KB lomb.webp')
