"""A Légi Öntözés gépei a valódi típusok méreteiből, HGWS-festésben.  python3 gepek.py <kimeneti mappa> [gép…]"""
import sys, os
from keszlet import *
IFB = '/usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf'
GEP = {}
def gep(f): GEP[f.__name__] = f; return f
def mez(X): return np.zeros(X.shape + (3,), np.float32)
def szin(C, m, c, a=1.): m = np.clip(m, 0, 1)[..., None] * a; return C * (1 - m) + c * m
el = lambda d, w=.012: np.clip(d / w + .5, 0, 1)         # éles, élsimított határ: d > 0 → 1
def sav(v, a, b, w=.012): return el(v - a, w) * el(b - v, w)
def ablak(X, Y, Z, NX, sor, w, h, y, r=.35):           # ablaksor: sor = z értékek
    m = np.zeros(X.shape, np.float32)
    for z in sor: q = (np.abs((Z - z) / (w / 2)) ** 3 + np.abs((Y - y) / (h / 2)) ** 3); m = np.maximum(m, np.clip((1.12 - q) * 6, 0, 1))
    return m * (np.abs(NX) > .45)
def uveg(C, R, M, m, fel=None):
    m = np.clip(m, 0, 1); C = szin(C, m, hx('#0d1b23')); return C, R * (1 - m) + .06 * m, M * (1 - m) + .5 * m
def polim(A, Bb, pts, ppm=60, soft=1):                 # sokszög maszk két koordinátában
    p = np.array(pts, float); o = p.min(0) - .2; s = np.ceil((p.max(0) - o + .2) * ppm).astype(int); im = np.zeros((s[1], s[0]), np.uint8); cv2.fillPoly(im, [np.round((p - o) * ppm * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return cv2.remap(im, ((A - o[0]) * ppm).astype(np.float32), ((Bb - o[1]) * ppm).astype(np.float32), cv2.INTER_LINEAR, borderValue=0).astype(np.float32) / 255
def lajstrom(g, t, z, y, w, parts=None, sz='#1a1e22', **k): g.ketoldal(szoveg(t, sz, FB), z, y, w, parts, **k)
LG, LGF = logo(), logo(sz='#ffffff', alj='#f0b91e')
EMB = logo(False)

@gep
def permetezo():   # Air Tractor AT-502B: 10,1 m hosszú, 15,85 m fesztáv, PT6A turbina, háromlapátos légcsavar
    g = Gep('permetezo', dict(eye=[0, 1.42, .1], len=10.2))
    g.loft('torzs', [[-4.35, .22, .22, .24, .26], [-4.1, .34, .36, .42, .24, 2.3], [-3.2, .42, .46, .52, .25, 2.5], [-2.3, .5, .6, .6, .27, 2.7], [-1.2, .55, .72, .66, .3, 3], [-.2, .55, .74, .68, .3, 3], [1.1, .5, .66, .6, .32, 2.8], [2.6, .33, .47, .4, .42, 2.5], [4.2, .17, .3, .22, .56, 2.3], [5.2, .07, .16, .1, .66]], sub=4, pan=(.75, .7))
    g.loft('fulke', [[-.75, .02, .02, .02, .9], [-.35, .42, .62, .1, .92, 2.8], [.15, .47, .78, .1, .95, 3], [.75, .46, .76, .1, .95, 3], [1.25, .36, .5, .1, .92, 2.6], [1.9, .1, .1, .05, .86]], pan=None)
    st = [[.3, -.2, -1.75, 1.83, .15], [4., .02, -1.72, 1.8, .14], [7.75, .26, -1.62, 1.7, .12]]; g.szarnypar('szarny', st, camb=.03)
    g.fekszarny(st, .7, 4.4)
    g.szarnypar('vizszintes', [[0, .62, 3.95, 1.25, .1], [2.6, .66, 4.12, 1.0, .09]], pan=(.9, .4)); g.szarny('fuggo', [[0, .55, 3.35, 1.75, .1], [0, 1.2, 3.85, 1.35, .1], [0, 2.15, 4.35, .95, .09]], camb=0, pan=(.7, .4))
    for s in (1, -1):
        g.cso([s * .3, .45, 3.9], [s * 1.35, .64, 4.4], .025); g.cso([s * .36, .42, -3.35], [s * .6, .36, -2.95], .1, kind='fuvo', seg=12); g.cso([s * .6, .36, -2.95], [s * .68, .33, -2.45], .1, kind='fuvo', seg=12, r2=.085)
        g.lap([s * .28, -.3, -1.75], [s * 1.32, -1.2, -1.85], .2, .05, node='gear', kind='feherfem'); g.kerek(s * 1.45, -1.28, -1.85, .37, .24); g.cso([s * 1.28, -1.24, -1.85], [s * 1.5, -1.28, -1.85], .045, node='gear')
    g.node['gear'] = (0, -.3, -1.8); g.cso([0, .45, 4.75], [0, .12, 4.95], .035, node='gear'); g.kerek(0, .05, 5.0, .14, .1)
    g.loft('beomlo', [[-4.28, .16, .1, .12, -.2, 2.6], [-3.9, .2, .1, .14, -.24, 2.8], [-3.2, .16, .1, .1, -.27, 2.6], [-2.6, .05, .05, .04, -.25]], pan=None); g.lap([0, -.2, -4.285], [0, -.34, -4.285], .02, .26, kind='beles')
    g.loft('szivattyu', [[-1.2, .05, .05, .05, -.55], [-1.0, .12, .12, .12, -.55], [-.7, .12, .12, .12, -.55], [-.5, .04, .04, .04, -.55]], kind='metal'); g.lap([0, -.35, -.9], [0, -.5, -.9], .12, .04)
    for a in range(5): q = a / 5 * 2 * np.pi; g.lap([0, -.55, -1.22], [math.cos(q) * .22, -.55 + math.sin(q) * .22, -1.22], .015, .05)
    g.szoro(6.4, -.42, .28, .6, .03); [g.lap([s * x, -.12, -.2], [s * x, -.4, .26], .05, .02) for s in (1, -1) for x in (1.6, 3.4, 5.4)]
    g.legcsavar(0, .27, -4.4, 1.35, 3, .24, (.24, .55)); g.cso([.0, 1.68, .9], [0, 1.95, 1.0], .012)
    g.ketoldal(LG, 2.15, .47, 1.75, ['torzs']); lajstrom(g, 'HA-GWS', 3.75, .57, .62, ['torzs']); g.matrica(EMB, 'x+', (4.7, 1.55), .62, ['fuggo']); g.matrica(EMB, 'x-', (4.7, 1.55), .62, ['fuggo'])
    g.matrica(szoveg('HGWS', '#15181c', IFB), 'y+', (-4.9, -.85), 2.6, ['szarny_B']); g.matrica(szoveg('HGWS', '#ffffff', IFB), 'y-', (4.9, -.85), 2.6, ['szarny_J'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .3, np.float32); M = np.full(X.shape, .05, np.float32)
        if n in ('torzs', 'beomlo'):
            y = -.02 + .28 * sm(Z, -4.3, -2.2) * (1 - sm(Z, .8, 4.)) + .55 * sm(Z, 2.0, 4.8); C = szin(C, el(y - Y), ZOLD); C = szin(C, sav(Y, y, y + .07), KEK); C = szin(C, sav(Y, y + .07, y + .1), FEHER)
            C = szin(C, el(-3.98 - Z), ZOLD); g_ = el(Y - .74) * el(-.35 - Z) * el(Z + 4.1); C = szin(C, g_, hx('#1b1f22')); R = np.where(g_ > .5, .75, R)
        elif n == 'fulke':
            C[:] = SARGA; w = el(Y - 1.0) * (1 - el(.035 - np.abs(Z - .1)) * 1) * (1 - el(.03 - np.abs(Z - .8))) * (1 - el(.03 - np.abs(np.abs(X) - .3)) * el(.1 - Z)) * el(1.45 - Z) * el(1.66 - Y); C, R, M = uveg(C, R, M, w)
        elif n.startswith(('szarny_', 'flap')):
            a = np.abs(X); C = szin(C, el(a - 6.7), ZOLD); C = szin(C, sav(a, 6.5, 6.7), KEK); C = szin(C, sav(a, 6.42, 6.5), FEHER); C = szin(C, el(-NY) * el(6.42 - a), ZOLD) if 0 else C; C = szin(C, el(NY - .2) * el(.95 - a) * el(.0 - Z), hx('#25292c')); R = np.where((NY > .2) & (a < .95) & (Z < 0), .8, R)
        elif n == 'szarnyveg': C[:] = ZOLD
        elif n == 'fuggo': C[:] = ZOLD; q = Y - (1.0 + .35 * (Z - 4.2)); C = szin(C, sav(q, -.2, -.06), SARGA); C = szin(C, el(-.26 - q), SARGA)
        elif n.startswith('viz'): C = szin(C, el(np.abs(X) - 2.0), ZOLD); C = szin(C, sav(np.abs(X), 1.92, 2.0), FEHER)
        elif n == 'orrkup': C[:] = ZOLD
        return C, R, M
    return g, liv

@gep
def ancsa():       # Antonov An-2: 12,4 m, felső szárny 18,18 m, alsó 14,24 m, ASz-62IR kilenchengeres csillagmotor
    g = Gep('ancsa', dict(eye=[-.35, 1.85, -2.95], len=12.6))
    g.forg('burkolat', [(-5.72, .52), (-5.82, .64), (-5.78, .76), (-5.6, .83), (-5.2, .87), (-4.7, .87), (-4.35, .82)], 0, .5, pan=(.6, .6), seg=32); g.forg('burk_be', [(-5.72, .52), (-5.5, .6), (-5.3, .62), (-5.2, .3), (-5.15, 0)], 0, .5, kind='beles', flip=True)
    for i in range(9): a = i / 9 * 2 * np.pi; g.cso([math.cos(a) * .22, .5 + math.sin(a) * .22, -5.45], [math.cos(a) * .58, .5 + math.sin(a) * .58, -5.45], .1, seg=8)
    g.forg('reduktor', [(-5.95, 0), (-5.95, .16), (-5.7, .24), (-5.4, .27), (-5.3, .27)], 0, .5, kind='metal', pan=None)
    g.loft('torzs', [[-4.5, .72, .74, .74, .5, 2.2], [-4.1, .78, .86, .86, .52, 2.7], [-3.3, .84, 1.05, .98, .55, 3.6], [-2.2, .86, 1.12, 1.02, .57, 4.5], [.6, .86, 1.1, 1.0, .58, 4.5], [2.4, .7, .92, .82, .68, 3.8], [4.4, .44, .66, .52, .88, 3.2], [6.0, .2, .4, .26, 1.08, 2.6], [6.55, .08, .2, .1, 1.18]], sub=4, pan=(.8, .75))
    g.loft('fulke', [[-4.0, .1, .1, .1, 1.35], [-3.72, .74, .42, .1, 1.42, 3], [-3.35, .92, .72, .1, 1.45, 4], [-2.5, .92, .78, .1, 1.45, 4.5], [-2.1, .84, .6, .1, 1.45, 3.5], [-1.6, .5, .2, .1, 1.5]], pan=None)
    fel = [[0, 2.42, -3.35, 2.4, .13], [6.6, 2.55, -3.35, 2.4, .13], [8.95, 2.62, -3.3, 2.3, .12]]; al = [[.6, -.32, -3.0, 2.0, .13], [6.95, .0, -3.0, 2.0, .12]]; g.szarnypar('felso', fel, camb=.04, pan=(1.5, .5)); g.szarnypar('also', al, camb=.03, pan=(1.5, .5)); g.fekszarny(fel, .6, 5.); g.fekszarny(al, 1.0, 5.8)
    g.szarnypar('vizszintes', [[0, 1.2, 4.75, 1.95, .1], [3.5, 1.24, 5.05, 1.55, .09]], pan=(.9, .5)); g.szarny('fuggo', [[0, 1.0, 3.9, 2.6, .1], [0, 1.9, 4.4, 2.15, .1], [0, 3.3, 5.0, 1.55, .09]], camb=0, pan=(.8, .5), tip=1.3)
    for s in (1, -1):
        g.lap([s * 5.15, -.02, -2.15], [s * 5.15, 2.48, -2.35], .95, .11, kind='paint', name='tam')
        for z0, z1 in ((-2.7, -2.7), (-1.6, -1.7)): g.cso([s * .9, 2.3, z0], [s * 5.1, -.0, z1], .013); g.cso([s * .9, -.3, z0], [s * 5.1, 2.45, z1], .013)
        g.cso([s * .35, .9, 5.3], [s * 1.9, 1.2, 5.6], .04); g.cso([s * .62, -.4, -3.7], [s * 1.62, -1.35, -3.35], .085, node='gear', kind='feherfem', seg=10); g.cso([s * .65, -.4, -2.5], [s * 1.6, -1.35, -3.3], .06, node='gear', kind='feherfem'); g.cso([s * 1.45, -.18, -3.2], [s * 1.62, -1.35, -3.3], .065, node='gear', kind='feherfem', seg=10); g.kerek(s * 1.72, -1.42, -3.3, .42, .28)
    g.node['gear'] = (0, -.3, -3.2); g.cso([0, .7, 5.7], [0, .12, 6.05], .05, node='gear'); g.kerek(0, .06, 6.1, .22, .16)
    g.cso([.62, .0, -4.55], [.98, -.18, -4.1], .13, kind='fuvo', seg=12); g.loft('olaj', [[-4.95, .02, .02, .02, -.36], [-4.8, .22, .12, .16, -.38], [-4.1, .22, .12, .14, -.42], [-3.6, .05, .05, .03, -.4]], pan=None)
    g.szoro(6.6, -.62, -.85, .75, .035); [g.lap([s * x, -.25, -1.3], [s * x, -.6, -.87], .05, .02) for s in (1, -1) for x in (1.6, 3.6, 5.8)]; g.cso([0, 2.6, -1.3], [0, 3.25, 5.4], .008)
    g.legcsavar(0, .5, -5.98, 1.8, 4, .3, (.17, .28), spk='metal')
    g.ketoldal(LG, 1.4, .92, 2.5, ['torzs']); lajstrom(g, 'HA-ONT', 3.9, 1.02, 1.0, ['torzs']); g.matrica(EMB, 'x+', (5.6, 2.35), .95, ['fuggo']); g.matrica(EMB, 'x-', (5.6, 2.35), .95, ['fuggo']); g.ketoldal(szoveg('ANCSA', '#ffffff', IFB), -3.55, -.12, .85, ['torzs'])
    g.matrica(szoveg('HGWS', '#15181c', IFB), 'y+', (5.6, -2.3), 3.4, ['felso_J']); g.matrica(szoveg('HGWS', '#15181c', IFB), 'y+', (-5.6, -2.3), 3.4, ['felso_B']); g.matrica(szoveg('HGWS', '#ffffff', IFB), 'y-', (4., -2.05), 2.8, ['also'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .36, np.float32); M = np.full(X.shape, .05, np.float32); a = np.abs(X)
        if n in ('torzs', 'olaj'):
            y = .02 + 1.05 * sm(Z, 1.6, 6.); C = szin(C, el(y - Y), ZOLD); C = szin(C, sav(Y, y, y + .13), KEK); C = szin(C, sav(Y, y + .13, y + .18), FEHER)
            C, R, M = uveg(C, R, M, ablak(X, Y, Z, NX, [-1.35, -.55, .25, 1.05] if 0 else [-1.5, -.75], .4, .4, 1.18)); q = np.maximum(np.abs(Z - .35) / .72, np.abs(Y - .62) / .78) * (np.abs(NX) > .5) * (X < 0); C = szin(C, sav(q, .97, 1.) * (X < 0), hx('#30353a'))
        elif n == 'burkolat': C[:] = ZOLD; C = szin(C, el(Z + 4.62), SARGA); C = szin(C, sav(Z, -4.72, -4.62), FEHER)
        elif n == 'fulke':
            w = el(Y - 1.5) * el(2.1 - Y) * el(-2.2 - Z); p = np.minimum(np.abs(np.abs(X) - .3), np.minimum(np.abs(Z + 3.3), np.abs(Z + 2.75))); fr = np.where(Z < -3.4, np.abs(np.abs(X) - .3), np.minimum(np.abs(Z + 3.3), np.abs(Z + 2.72))); C, R, M = uveg(C, R, M, w * el(fr - .028))
        elif n.startswith(('felso', 'also', 'flap')): L = np.where(Y > 1.5, 8.0, 6.1); C = szin(C, el(a - L), ZOLD); C = szin(C, sav(a, L - .22, L), KEK); C = szin(C, sav(a, L - .3, L - .22), FEHER)
        elif n == 'tam': C[:] = ZOLD
        elif n == 'fuggo': C[:] = ZOLD; q = Y - (1.55 + .3 * (Z - 5)); C = szin(C, el(-q), SARGA); C = szin(C, sav(q, 0, .13), KEK); C = szin(C, sav(q, .13, .18), FEHER); C = szin(C, el(.02 - np.abs(Z - 5.75 - .1 * (Y - 1))) , hx('#1b3a25'))
        elif n.startswith('viz'): C = szin(C, el(a - 2.7), ZOLD); C = szin(C, sav(a, 2.6, 2.7), FEHER)
        return C, R, M
    return g, liv

@gep
def vadasz():      # JAS 39 Gripen: 14,1 m, 8,4 m fesztáv, kacsaszárny + delta; fegyverzet nélkül
    g = Gep('vadasz', dict(eye=[0, 1.0, -3.55], len=14.1))
    g.loft('torzs', [[-6.55, .03, .03, .03, .03], [-6.1, .17, .17, .16, .04], [-5.4, .33, .34, .31, .07], [-4.5, .47, .5, .42, .1], [-3.4, .56, .62, .5, .12, 2.2], [-2.3, .62, .66, .56, .12, 2.3], [-1.2, .78, .72, .62, .1, 2.7], [.6, .92, .72, .66, .08, 2.9], [2.6, .9, .68, .64, .08, 2.7], [4.4, .74, .62, .6, .08, 2.4], [5.6, .56, .54, .54, .08], [6.2, .5, .5, .5, .08]], sub=4, pan=(.8, .6), seg=36)
    g.cso([0, .03, -6.5], [0, .02, -7.45], .028, r2=.008)
    g.loft('kabin', [[-4.75, .03, .03, .03, .55], [-4.3, .3, .3, .05, .58, 2.1], [-3.7, .39, .52, .05, .6, 2.1], [-3.0, .4, .6, .05, .62, 2.1], [-2.3, .36, .48, .05, .66, 2.1], [-1.4, .24, .28, .05, .7], [.2, .12, .14, .05, .72], [1.6, .03, .03, .03, .72]], pan=None)
    for s in (1, -1):
        g.loft(f'szivo_{"J" if s > 0 else "B"}', [[-2.15, .24, .44, .42, .1, 4], [-1.7, .27, .46, .44, .1, 3.6], [-.4, .3, .46, .44, .08, 3], [1.4, .26, .4, .4, .08, 2.6], [3.2, .08, .2, .2, .08]], x=s * .78, pan=(.8, .5)); g.loft('beomlo', [[-2.16, .2, .4, .38, .1, 4], [-1.9, .18, .36, .34, .1, 4], [-1.85, .01, .01, .01, .1]], x=s * .78, kind='beles')
    st = [[.7, -.12, -1.0, 5.55, .045], [2.4, -.16, 1.55, 3.05, .045], [4.05, -.2, 3.3, 1.35, .045]]; g.szarnypar('szarny', st, camb=0, pan=(.9, .5), tip=.5); g.fekszarny(st, 1.1, 3.8, f0=.86)
    g.szarnypar('kacsa', [[.62, .42, -2.5, 1.55, .05], [1.9, .56, -1.62, .7, .045]], camb=0, pan=(.7, .4)); g.szarny('fuggo', [[0, .62, 2.1, 3.4, .06], [0, 1.6, 3.35, 2.35, .055], [0, 3.05, 4.95, 1.05, .05]], camb=0, pan=(.7, .45), tip=.6)
    for s in (1, -1): g.lap([s * 3.97, -.2, 3.1], [s * 3.97, -.2, 4.75], .09, .09, name='sin', kind='szurke')
    g.forg('fuvocso', [(6.15, .5), (6.5, .49), (6.95, .43), (7.05, .41)], 0, .08, kind='fuvo', pan=None); g.forg('fuvo_be', [(7.05, .4), (6.6, .38), (6.3, .36), (6.28, 0)], 0, .08, kind='beles', flip=True)
    g.loft('hasuszony', [[2.6, .02, .02, .02, -.6], [3.2, .12, .1, .12, -.62], [5.2, .12, .1, .1, -.58], [5.8, .02, .02, .02, -.5]], pan=None)
    g.cso([0, -.4, -4.0], [0, -1.35, -3.85], .055, node='gear', kind='feherfem'); [g.kerek(s * .13, -1.4, -3.85, .2, .13) for s in (1, -1)]; g.cso([0, -.8, -3.93], [0, -.45, -3.2], .03, node='gear', kind='feherfem'); g.lap([.0, -.45, -4.4], [0, -.95, -4.35], .5, .02, node='gear', kind='feherfem')
    for s in (1, -1): g.cso([s * .75, -.45, 1.35], [s * 1.2, -1.25, 1.45], .07, node='gear', kind='feherfem'); g.kerek(s * 1.3, -1.3, 1.45, .3, .2); g.cso([s * .8, -.45, .7], [s * 1.12, -1.05, 1.4], .035, node='gear', kind='feherfem'); g.lap([s * 1.05, -.5, 1.1], [s * 1.42, -.95, 1.15], .7, .02, node='gear', kind='feherfem')
    g.node['gear'] = (0, -.4, 0); g.meta['burner'] = [0, .08, 7.05, .36, 3.4]
    for i in np.arange(-3.6, 3.7, 1.2): g.meta['spray'].append([round(float(i), 2), -.35, 4.5])
    g.ketoldal(LGF, .95, .12, 1.75, ['szivo', 'torzs']); g.ketoldal(szoveg('39', '#15181c', FI), -4.95, .1, .42, ['torzs']); g.ketoldal(EMB, 4.55, 1.75, .85, ['fuggo']); g.matrica(szoveg('HGWS', '#ffffff', IFB), 'y+', (-2.0, 2.2), 1.7, ['szarny_B'], rot=0); g.matrica(EMB, 'y+', (2.0, 2.2), .95, ['szarny_J'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); G1, G2 = hx('#5d666c'), hx('#8b9499'); C[:] = G2; C = szin(C, sm(NY, -.15, .25) if n != 'fuggo' else 0 * X, G1); R = np.full(X.shape, .42, np.float32); M = np.full(X.shape, .12, np.float32); a = np.abs(X)
        def csik(C, q): C = szin(C, el(q), ZOLD); C = szin(C, sav(q, -.16, 0), SARGA); return szin(C, sav(q, -.24, -.18), KEK)
        if n == 'torzs' or n.startswith('szivo') or n == 'hasuszony': C = szin(C, el(-5.35 - Z), hx('#33393e')); C = csik(C, Z - 3.3 - Y * .9); C = szin(C, el(Y - .55) * el(-4.6 - Z) * el(Z + 5.35), hx('#1c2023')); C = szin(C, el(5.45 - Z) * 0 + el(Z - 5.6), hx('#4a4642')); M = np.where(Z > 5.6, .8, M)
        elif n == 'kabin': C = szin(C, el(Z + 1.4) * 0 + 0, ZOLD); w = el(-2.28 - Z) * el(Y - .66); C, R, M = uveg(C, R, M, w * el(np.abs(Z + 4.0 - (Y - .7) * .45) - .035)); C = szin(C, 0 * X, SARGA)
        elif n.startswith(('szarny', 'flap')): C = csik(C, (a - 2.9) + (Z - 3.2) * .55 - .15); 
        elif n.startswith('kacsa'): C = szin(C, el(a - 1.35), SARGA); C = szin(C, el(a - 1.5), ZOLD)
        elif n == 'fuggo': C[:] = ZOLD; q = Y - 2.62 - (Z - 5) * .12; C = szin(C, el(q), SARGA); C = szin(C, sav(q, -.12, -.05), KEK); q = Y - .95 - (Z - 4) * .3; C = szin(C, el(-q), SARGA); C = szin(C, el(-q - .1), G2)
        return C, R, M
    return g, liv

@gep
def concorde():    # Concorde: 61,7 m, 25,6 m fesztáv, ogivális delta, lehajtható orr, négy Olympus két ikergondolában
    g = Gep('concorde', dict(eye=[0, 1.75, -24.2], len=61.7)); g.koszt = .5
    g.loft('torzs', [[-24, 1.2, 1.2, 1.2, .1], [-22, 1.34, 1.38, 1.36, .14], [-17, 1.44, 1.6, 1.46, .18], [8, 1.44, 1.6, 1.46, .18], [16, 1.32, 1.45, 1.25, .3], [23, .85, 1.0, .75, .65], [28, .34, .45, .28, 1.02], [30.6, .03, .04, .03, 1.2]], sub=5, pan=(2.6, 1.1), seg=36)
    g.node['nose'] = (0, .1, -24); g.meta['nose'] = 1; g.loft('orr', [[-31.2, .02, .02, .02, -.35], [-30.2, .2, .2, .2, -.28], [-28.2, .58, .56, .56, -.12], [-26, .94, .94, .94, .02], [-24, 1.2, 1.2, 1.2, .1]], node='nose', pan=(1.2, 1), sub=5, seg=36); g.cso([0, -.35, -31.1], [0, -.38, -33.], .05, node='nose', r2=.01)
    g.loft('szelvedo', [[-25.6, .1, .05, .1, .88], [-24.6, .62, .34, .1, 1.02, 2.4], [-23.6, .86, .52, .1, 1.1, 2.6], [-22.4, .9, .52, .1, 1.12, 2.6], [-20.6, .6, .3, .1, 1.2], [-18.6, .2, .06, .1, 1.5]], pan=None)
    st = []
    for x in (.9, 1.8, 2.8, 4.0, 5.2, 6.4, 7.6, 9.0, 10.4, 11.6, 12.5, 12.8): q = x / 12.8; le = -18.5 + 24.5 * q ** .62 + 11.5 * q ** 4.5; te = 23.4 - 1.6 * q; st.append([x, -.95 - .25 * q, le, te - le, .03])
    g.szarnypar('szarny', st, camb=.004, nseg=1, tip=.3, pan=(1.8, 1.2)); g.fekszarny(st, 2.9, 11.8, f0=.94)
    g.szarny('fuggo', [[0, 1.2, 14.2, 13.2, .035], [0, 3.2, 17.8, 10.2, .035], [0, 6.5, 21.6, 7., .035], [0, 11.4, 26.6, 2.7, .035]], camb=0, pan=(1.5, 1.2), tip=.5)
    for s in (1, -1):
        g.loft(f'gondola_{"J" if s > 0 else "B"}', [[9.6, 1.32, .78, .82, 0, 7], [11, 1.4, .86, .92, 0, 7], [19, 1.4, .86, .92, 0, 7], [22.6, 1.3, .74, .8, 0, 6]], x=s * 4.9, y=-2.2, pan=(1.5, 1.)); g.loft('gondbe', [[9.59, 1.24, .7, .74, 0, 7], [11.2, 1.2, .66, .7, 0, 7], [11.3, .01, .01, .01, 0]], x=s * 4.9, y=-2.2, kind='beles'); g.lap([s * 4.9, -1.5, 9.65], [s * 4.9, -2.95, 9.65], .1, .12, kind='metal')
        for k in (-.68, .68): g.forg('fuvocso', [(22.4, .66), (23.6, .64), (24.6, .54)], s * 4.9 + k, -2.2, kind='fuvo', pan=None, share='fuvocso'); g.forg('fuvobe', [(24.6, .52), (23.6, .5), (23.5, 0)], s * 4.9 + k, -2.2, kind='beles', share='fuvobe', flip=True)
        g.cso([s * 3.6, -1.6, 4.5], [s * 3.9, -4.5, 5], .2, node='gear', kind='feherfem', seg=12); g.cso([s * 3.6, -1.4, 2.2], [s * 3.9, -3.2, 4.8], .1, node='gear', kind='feherfem')
        for dx in (-.42, .42):
            for z in (4.2, 5.9): g.kerek(s * 3.9 + dx, -4.7, z, .6, .42)
        g.cso([s * 3.9, -4.7, 4.2], [s * 3.9, -4.7, 5.9], .11, node='gear', kind='feherfem')
    g.node['gear'] = (0, -1.2, 0); g.cso([0, -1.2, -15.6], [0, -4.8, -15.9], .16, node='gear', kind='feherfem', seg=12); g.cso([0, -1.2, -13.8], [0, -3.2, -15.8], .08, node='gear', kind='feherfem'); [g.kerek(s * .36, -4.9, -15.9, .4, .3) for s in (1, -1)]
    g.meta['spray'] = [[round(i * 12, 2), -1.4, 21.5] for i in np.arange(-1, 1.01, .4).tolist()]
    g.ketoldal(szoveg('HGWS', '#1f7d3c', IFB), -16.2, .9, 0.01) if 0 else None; g.ketoldal(LG, -16.6, -.0, 5.2, ['torzs']); lajstrom(g, 'HA-SST', 18.2, .15, 2.2, ['torzs']); g.ketoldal(EMB, 25.6, 5.6, 3.5, ['fuggo']); g.matrica(szoveg('HGWS', '#1f7d3c', IFB), 'y+', (-6.4, 13.5), 5.6, ['szarny_B']); g.matrica(szoveg('HGWS', '#1f7d3c', IFB), 'y-', (8.2, 15.), 4.4, ['szarny_J'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = FEHER; R = np.full(X.shape, .26, np.float32); M = np.full(X.shape, .04, np.float32); a = np.abs(X)
        if n in ('torzs', 'orr', 'szelvedo'):
            y = -.75 - .9 * sm(-Z, 20, 29) + 2.6 * sm(Z, 9, 26); C = szin(C, el(y - Y, .03), ZOLD); C = szin(C, sav(Y, y, y + .16, .03), SARGA); C = szin(C, sav(Y, y + .22, y + .30, .03), KEK)
            if n == 'torzs': C, R, M = uveg(C, R, M, ablak(X, Y, Z, NX, [z for z in np.arange(-18.5, 13.5, .55) if min(abs(z + 14.8), abs(z - 1.6), abs(z - 11.4)) > .7], .2, .26, .95))
            if n == 'szelvedo': w = el(Y - 1.12) * el(-22.3 - Z) * el(np.abs(a - .02) - .03) * el(np.abs(Z + 23.7) - .05) * el(np.abs(a - .42) - .04 * (Z < -23.7)); C, R, M = uveg(C, R, M, w * (Z > -25.3))
            for z in (-20.6, -14.8, 1.6, 11.4): q = np.maximum(np.abs(Z - z) / .42, np.abs(Y - .55) / .85); C = szin(C, sav(q, .93, 1., .05) * (np.abs(NX) > .5) * (n == 'torzs'), hx('#6d7478'))
        elif n == 'fuggo': C[:] = ZOLD; q = (Y - 2.2) - (Z - 17) * .42; C = szin(C, el(-q - .9, .03), FEHER); C = szin(C, sav(q, -.9, -.2, .03), SARGA); C = szin(C, sav(q, 0, .3, .03), KEK)
        elif n.startswith(('szarny', 'flap')): te = Z - (6 + 13.5 * (a / 12.8) ** 1.); C = szin(C, el(a - 11.2, .03), ZOLD); C = szin(C, sav(a, 10.8, 11.2, .03), SARGA); C = szin(C, sav(a, 10.5, 10.65, .03), KEK)
        elif n.startswith('gondola'): C[:] = hx('#d4d8d9'); C = szin(C, el(10.4 - Z, .03), hx('#7d8589')); C = szin(C, sav(Z, 10.5, 10.9, .03), SARGA)
        return C, R, M
    return g, liv

@gep
def jumbo():       # Boeing 747-400: 70,7 m, 64,4 m fesztáv, púpos felső fedélzet, szárnyvéglapok, négy hajtómű
    g = Gep('jumbo', dict(eye=[0, 4.75, -31.4], len=70.7)); g.koszt = .45
    g.loft('torzs', [[-35.3, .05, .05, .05, -.75], [-34.8, 1.0, 1.05, .95, -.65], [-33.6, 1.95, 2.3, 1.8, -.4, 2.05], [-32, 2.6, 3.9, 2.45, -.2, 2.1], [-30, 3.0, 4.85, 2.95, -.05, 2.1], [-27, 3.23, 5.05, 3.22, 0, 2.1], [-20, 3.25, 5.05, 3.25, 0, 2.1], [-15, 3.25, 4.7, 3.25, 0, 2.1], [-10.5, 3.25, 3.45, 3.25, 0, 2], [-8, 3.25, 3.25, 3.25, 0], [15, 3.25, 3.25, 3.25, 0], [21, 2.95, 3.1, 2.6, .12], [27, 1.95, 2.35, 1.35, .75], [32, .8, 1.15, .5, 1.5], [34.6, .28, .4, .2, 1.95], [35.3, .05, .08, .05, 2.05]], sub=5, seg=40, pan=(2.8, 1.5))
    g.loft('has', [[-15.5, .3, .1, .2, -2.95], [-12, 2.6, .5, .85, -2.9, 2.6], [-6, 3.4, .9, 1.05, -2.8, 3], [3, 3.3, .8, 1., -2.8, 3], [8, 1.8, .3, .6, -2.8, 2.6], [11, .2, .1, .1, -3.0]], pan=(2.6, 1.6))
    st = [[2.4, -2.0, -15.6, 17.2, .13], [12., -.75, -7.3, 9.9, .11], [22, .55, 1.4, 6.9, .1], [31.2, 1.9, 9.4, 4.0, .09]]; g.szarnypar('szarny', st, camb=.018, tip=.2, pan=(2.6, 1.2)); g.fekszarny(st, 3.8, 10.2, f0=.8); g.fekszarny(st, 13.6, 20.5, f0=.79)
    for s in (1, -1):
        g.szarny('veglap_' + ('J' if s > 0 else 'B'), [[31.1, 1.9, 9.9, 3.4, .06], [31.7, 2.9, 11.2, 2.4, .06], [32.3, 3.9, 12.6, 1.3, .06]], s, camb=0, pan=(1.5, 1), tip=.4)
        for k, (ex, ez, ey) in enumerate(((11.7, -13.6, -3.0), (20.9, -5.7, -1.75))):
            nm = f'gondola{k}_{"J" if s > 0 else "B"}'; g.forg(nm, [(1.3, 1.02), (.3, 1.08), (0, 1.17), (.04, 1.27), (.35, 1.36), (1.4, 1.42), (2.8, 1.36), (3.7, 1.2), (4.3, 1.07)], s * ex, ey, ez, pan=(1.2, 1.1), seg=28, share=f'gondola{k}'); g.forg('gondbe', [(.3, 1.06), (1.25, 1.02), (1.3, .35), (1.3, 0)], s * ex, ey, ez, kind='beles', share='gondbe', flip=True); g.forg('fuvokup', [(.75, 0), (.85, .16), (1.1, .3), (1.3, .36)], s * ex, ey, ez, kind='metal', pan=None, share='fuvokup')
            for b in range(16): a = b / 16 * 2 * np.pi; g.lap([s * ex + math.cos(a) * .3, ey + math.sin(a) * .3, ez + 1.22], [s * ex + math.cos(a) * 1.0, ey + math.sin(a) * 1.0, ez + 1.22], .16, .24, kind='metal')
            g.forg('mag', [(3.9, 1.0), (4.3, .92), (5.4, .72), (5.9, .6)], s * ex, ey, ez, kind='fuvo', pan=None, share='mag'); g.forg('magkup', [(5.7, .5), (6.2, .36), (7.0, 0)], s * ex, ey, ez, kind='fuvo', pan=None, share='magkup'); g.forg('magbe', [(5.9, .58), (5.7, .5)], s * ex, ey, ez, kind='beles', share='magbe')
            wy = np.interp(ex, [2.4, 12, 22, 31.2], [-2, -.75, .55, 1.9]); g.lap([s * ex, ey + 1.1, ez + 3.6], [s * ex, wy - .42, ez + 6.9], 2.9, .32, kind='paint', name='pilon')
    g.szarnypar('vizszintes', [[.8, 1.35, 24.6, 8.0, .09], [11.0, 2.6, 32.6, 2.3, .08]], camb=0, pan=(2, 1.2), tip=.4); g.szarny('fuggo', [[0, 2.4, 17.8, 14.6, .08], [0, 5.0, 22.6, 11.0, .08], [0, 13.6, 30.8, 4.2, .08]], camb=0, pan=(2, 1.4), tip=.3)
    g.node['gear'] = (0, -3.1, 0); F = 'feherfem'; g.cso([0, -3, -27.6], [0, -5.6, -27.8], .17, node='gear', kind=F, seg=12); [g.kerek(s * .45, -5.85, -27.8, .62, .42) for s in (1, -1)]
    for s in (1, -1):
        for x, z in ((1.9, 2.6), (5.4, -1.2)):
            g.cso([s * (x if x < 3 else 4.3), -2.6, z], [s * x, -5.7, z], .22, node='gear', kind=F, seg=12); g.cso([s * x, -5.8, z - .8], [s * x, -5.8, z + .8], .14, node='gear', kind=F)
            for dx in (-.55, .55):
                for dz in (-.75, .75): g.kerek(s * x + dx, -5.82, z + dz, .65, .46)
    g.meta['spray'] = [[round(i * 28, 2), round(-.9 + abs(i) * 2.2, 2), round(3 + abs(i) * 9, 2)] for i in np.arange(-1, 1.01, .25).tolist()]
    g.ketoldal(LG, -21.2, 2.18, 7.6, ['torzs']); lajstrom(g, 'HA-747', 20.2, 1.55, 2.9, ['torzs']); g.ketoldal(EMB, 30.4, 8.2, 5.6, ['fuggo']); g.matrica(szoveg('HGWS', '#1f7d3c', IFB), 'y+', (-15.5, -1.2), 8.5, ['szarny_B'], rot=-33); g.matrica(szoveg('HA-747', '#1a1e22', FB), 'y-', (16, -1.0), 8, ['szarny_J'], rot=-33)
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = FEHER; R = np.full(X.shape, .25, np.float32); M = np.full(X.shape, .04, np.float32); a = np.abs(X)
        if n in ('torzs', 'has'):
            y = -2.35 + 6.4 * sm(Z, 8, 31); C = szin(C, el(y - Y, .04), ZOLD); C = szin(C, sav(Y, y, y + .42, .04), SARGA); C = szin(C, sav(Y, y + .56, y + .78, .04), KEK)
            if n == 'torzs':
                aj = [-29.6, -22.6, -9.2, 4.4, 17.6]; C, R, M = uveg(C, R, M, ablak(X, Y, Z, NX, [z for z in np.arange(-31, 24, .62) if min(abs(z - q) for q in aj) > .85], .3, .42, .75)); C, R, M = uveg(C, R, M, ablak(X, Y, Z, NX, [z for z in np.arange(-28.6, -13.4, .62) if abs(z + 21.2) > .85], .3, .4, 3.55))
                for z, yy in [(q, .45) for q in aj] + [(-21.2, 3.3)]: q = np.maximum(np.abs(Z - z) / .55, np.abs(Y - yy) / 1.0); C = szin(C, sav(q, .93, 1., .05) * (np.abs(NX) > .45), hx('#697176'))
                w = el(Y - 3.18 - (Z + 32) * .06, .03) * el(3.95 + (Z + 32) * .12 - Y, .03) * el(-30.4 - Z, .03); fr = np.minimum.reduce([a, np.abs(a - .95), np.abs(a - 1.75) + 9 * (Z > -31.9), np.abs(Z + 31.35) + 9 * (a < 1.7)]); C, R, M = uveg(C, R, M, w * el(fr - .05, .03))
        elif n == 'fuggo': C[:] = ZOLD; q = (Y - 4.6) - (Z - 22) * .5; C = szin(C, el(-q - 1.3, .04), FEHER); C = szin(C, sav(q, -1.3, 0, .04), SARGA); C = szin(C, sav(q, .4, .9, .04), KEK)
        elif n.startswith('veglap'): C[:] = ZOLD; C = szin(C, el(Y - 3.4, .03), SARGA)
        elif n.startswith(('szarny', 'flap')): C[:] = hx('#b9bfc2'); C = szin(C, el(NY - .2) * el(a - 27.5, .03), ZOLD); C = szin(C, el(NY - .2) * sav(a, 26.9, 27.5, .03), SARGA); R = R * 0 + .32; M = M * 0 + .25
        elif n.startswith('gondola'): z0 = -13.6 if n[7] == '0' else -5.7; C[:] = ZOLD; C = szin(C, el(z0 + .32 - Z, .02), hx('#c9cdd0')); M = np.where(Z < z0 + .32, .85, M); C = szin(C, sav(Z, z0 + .42, z0 + .75, .02), SARGA); C = szin(C, el(Z - z0 - 3.55, .02), hx('#a7adb0'))
        elif n.startswith('viz'): C[:] = hx('#c6cbcd')
        return C, R, M
    return g, liv

@gep
def herkules():    # Lockheed C-130H Hercules: 29,8 m, 40,4 m fesztáv, négy T56 turbólégcsavar, hátsó rámpa
    g = Gep('herkules', dict(eye=[-.5, 1.6, -11.9], len=29.8))
    g.loft('torzs', [[-14.5, .04, .04, .04, -.75], [-14.2, .6, .6, .55, -.7], [-13.3, 1.15, 1.2, 1.05, -.5, 2.1], [-12.3, 1.62, 2.15, 1.5, -.25, 2.2], [-10.8, 2.0, 2.45, 1.95, -.05, 2.2], [-9, 2.12, 2.3, 2.12, 0, 2.2], [4.2, 2.12, 2.3, 2.12, 0, 2.3], [7, 2.0, 2.15, 1.35, .15, 2.4], [10, 1.45, 1.75, .55, .55, 2.4], [13, .7, 1.1, .3, 1.15, 2.2], [15.0, .2, .35, .1, 1.75], [15.3, .02, .03, .02, 1.85]], sub=5, seg=36, pan=(1.6, .9))
    for s in (1, -1): g.loft(f'futogondola_{"J" if s > 0 else "B"}', [[-4.8, .02, .02, .02, -1.3], [-3.9, .42, .55, .7, -1.25, 2.4], [-2.6, .62, .75, .85, -1.25, 2.8], [2.0, .62, .75, .85, -1.25, 2.8], [3.4, .35, .45, .5, -1.2, 2.4], [4.4, .02, .02, .02, -1.1]], x=s * 1.95, pan=(1.2, .8))
    st = [[0, 2.25, -5.55, 4.95, .16], [8., 2.4, -5.5, 4.85, .15], [19.7, 2.75, -4.45, 2.5, .12]]; g.szarnypar('szarny', st, camb=.03, pan=(1.7, .9), tip=.7); g.fekszarny(st, 2.4, 11.6, f0=.76)
    for s in (1, -1):
        for x in (5.05, 10.15):
            y = 2.2 + x * .012; nm = f'gondola_{x:.0f}_{"J" if s > 0 else "B"}'; g.loft(nm, [[-9.0, .4, .42, .42, 0], [-8.6, .55, .56, .62, -.06], [-7.2, .62, .6, .78, -.1, 2.3], [-5.0, .6, .55, .74, -.12, 2.3], [-2.6, .42, .4, .5, -.15], [-1.3, .2, .2, .2, -.15]], x=s * x, y=y, pan=(.9, .7), share=f'gond{s}'); g.loft('gondbe', [[-9.02, .3, .16, .2, -.36, 2.6], [-8.7, .26, .13, .16, -.36, 2.6], [-8.65, .01, .01, .01, -.36]], x=s * x, y=y, kind='beles', share='gondbe'); g.forg('kipuf', [(-1.6, .26), (-1.0, .24)], s * x, y - .12, kind='fuvo', pan=None, share='kipuf'); g.forg('kipufbe', [(-1.0, .22), (-1.3, .2), (-1.31, 0)], s * x, y - .12, kind='beles', share='kipufbe', flip=True)
            g.legcsavar(s * x, y, -9.05, 2.06, 4, .5, (.4, .75))
        g.loft(f'pottartaly_{"J" if s > 0 else "B"}', [[-6.6, .02, .02, .02, 0], [-5.8, .32, .32, .32, 0], [-4.6, .42, .42, .42, 0], [-1.4, .42, .42, .42, 0], [0, .28, .28, .28, 0], [.8, .02, .02, .02, 0]], x=s * 7.6, y=1.35, pan=(1.2, .8)); g.lap([s * 7.6, 1.65, -3.4], [s * 7.6, 2.25, -3.4], 1.6, .14, kind='paint', name='pilon')
    g.szarnypar('vizszintes', [[0, 2.0, 11.0, 4.3, .11], [7.9, 2.1, 12.3, 2.3, .1]], pan=(1.4, .8), tip=.8); g.szarny('fuggo', [[0, 1.8, 6.6, 8.4, .08], [0, 3.2, 9.2, 6.0, .1], [0, 8.9, 12.2, 2.9, .1]], camb=0, pan=(1.4, .9), tip=.7)
    g.node['ramp'] = (0, -1.35, 5.4); g.meta['ramp'] = 1; g.loft('rampa', [[5.4, 1.45, .08, .1, -1.72, 5], [7.4, 1.4, .08, .1, -1.12, 5], [9.6, 1.05, .08, .1, -.12, 5]], node='ramp', pan=(1, .8))
    g.node['gear'] = (0, -1.4, 0); g.cso([0, -1.4, -10.9], [0, -3.0, -11.], .1, node='gear', kind='feherfem', seg=10); [g.kerek(s * .28, -3.15, -11, .46, .3) for s in (1, -1)]
    for s in (1, -1):
        for z in (-1.7, .1): g.cso([s * 2.05, -1.6, z], [s * 2.05, -2.9, z], .12, node='gear', kind='feherfem', seg=10); g.kerek(s * 2.05, -2.92, z, .69, .5)
    g.meta['spray'] = [[round(i * 1.2, 2), -1.5, 8.8] for i in np.arange(-1, 1.01, .5).tolist()]; g.cso([0, 2.3, -9], [0, 5.2, 10.2], .012); g.loft('antenna', [[-8.0, .02, .02, .02, 2.35], [-7.6, .28, .22, .1, 2.35], [-6.9, .28, .2, .1, 2.35], [-6.4, .02, .02, .02, 2.35]], kind='szurke')
    g.ketoldal(LG, -7.6, .35, 3.9, ['torzs']); lajstrom(g, 'HA-130', 7.6, .95, 1.9, ['torzs']); g.ketoldal(EMB, 13.0, 6.1, 2.7, ['fuggo']); g.matrica(szoveg('HGWS', '#15181c', IFB), 'y+', (-14.3, -3.35), 5.2, ['szarny_B']); g.matrica(szoveg('HGWS', '#15181c', IFB), 'y-', (14.3, -3.35), 5.2, ['szarny_J']); g.ketoldal(szoveg('ÖNTÖZŐ VÍZ 15 000 L', '#ffffff', FB), -1, -1.25, 2.6, ['futogondola'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .36, np.float32); M = np.full(X.shape, .05, np.float32); a = np.abs(X)
        if n in ('torzs', 'rampa'):
            y = -1.0 + 2.6 * sm(Z, 5, 14); C = szin(C, el(y - Y, .02), ZOLD); C = szin(C, sav(Y, y, y + .24, .02), KEK); C = szin(C, sav(Y, y + .24, y + .33, .02), FEHER); C = szin(C, el(-13.35 - Z, .02), hx('#1c2023'))
            w = el(Y - 1.02 - .0 * Z, .02) * el(1.98 + (Z + 12) * .22 - Y, .02) * el(-10.6 - Z, .02); fr = np.minimum.reduce([a, np.abs(a - .62), np.abs(a - 1.22) + 9 * (Z > -12), np.abs(Z + 11.75) + 9 * (a < 1.3), np.abs(Z + 11.15) + 9 * (a < 1.3)]); C, R, M = uveg(C, R, M, w * el(fr - .04, .02)); w = sav(Y, .3, .78, .02) * sav(Z, -12.1, -11.3, .02) * (np.abs(NX) > .3) * el(np.abs(Z + 11.7) - .03); C, R, M = uveg(C, R, M, w)
            C, R, M = uveg(C, R, M, ablak(X, Y, Z, NX, [-4.6, -.6, 3.4], .42, .42, .75)); q = np.maximum(np.abs(Z + 9.6) / .42, np.abs(Y + .45) / .85); C = szin(C, sav(q, .93, 1., .04) * (np.abs(NX) > .5) * (X < 0), hx('#30353a')); q = np.maximum(np.abs(Z - 5.) / .45, np.abs(Y + .1) / .95); C = szin(C, sav(q, .93, 1., .04) * (np.abs(NX) > .5), hx('#30353a'))
        elif n.startswith('futog'): C[:] = ZOLD
        elif n.startswith('gond'): C[:] = ZOLD; C = szin(C, el(-8.55 - Z, .02), SARGA); C = szin(C, sav(Z, -8.55, -8.4, .02), KEK); C = szin(C, el(Z + 3.6, .3) * .6, hx('#2c2c2a'))
        elif n == 'orrkup': C[:] = SARGA
        elif n.startswith('pott'): C[:] = KEK; C = szin(C, sav(Z, -4.9, -4.6, .02), FEHER); C = szin(C, sav(Z, -1.6, -1.3, .02), FEHER)
        elif n.startswith(('szarny', 'flap')): C = szin(C, el(a - 17.8, .02), ZOLD); C = szin(C, sav(a, 17.3, 17.8, .02), KEK); C = szin(C, sav(a, 17.12, 17.3, .02), FEHER)
        elif n == 'fuggo': C[:] = ZOLD; q = (Y - 3.6) - (Z - 11) * .45; C = szin(C, el(-q, .02), SARGA); C = szin(C, sav(q, 0, .35, .02), KEK); C = szin(C, sav(q, .35, .5, .02), FEHER)
        elif n.startswith('viz'): C = szin(C, el(a - 6.4, .02), ZOLD); C = szin(C, sav(a, 6.2, 6.4, .02), FEHER)
        return C, R, M
    return g, liv

@gep
def ketelt():      # Canadair CL-415: 19,8 m, 28,6 m fesztáv, lépcsős hajótest, keresztfarok, szárnyvégi úszók
    g = Gep('ketelt', dict(eye=[-.45, 2.05, -6.7], len=19.8, float=1))
    g.loft('torzs', [[-9.4, .03, .03, .03, .1], [-9.1, .5, .5, .55, .05, 2.2], [-8.2, .98, .92, 1.15, .12, 2.4], [-7.0, 1.24, 1.5, 1.45, .3, 2.6], [-5.6, 1.3, 1.62, 1.55, .38, 3], [-1, 1.3, 1.62, 1.55, .38, 3.2], [1.2, 1.26, 1.58, 1.5, .4, 3.2], [1.35, 1.25, 1.57, 1.28, .41, 3.2], [4, 1.02, 1.35, .85, .62, 2.8], [7, .55, .95, .42, 1.05, 2.5], [9.4, .2, .5, .16, 1.5], [10.1, .03, .06, .03, 1.75]], sub=4, seg=36, pan=(1.1, .8))
    g.loft('fulke', [[-7.6, .1, .05, .1, 1.35], [-7.0, .95, .62, .1, 1.45, 2.8], [-6.2, 1.15, .82, .1, 1.5, 3], [-5.0, 1.12, .72, .1, 1.5, 3], [-3.9, .7, .4, .1, 1.7, 2.6], [-3.2, .3, .2, .1, 1.8]], pan=None)
    for s in (1, -1): g.loft(f'gerinc_{"J" if s > 0 else "B"}', [[-8.6, .02, .02, .02, -.62], [-7.4, .16, .06, .14, -.72, 3], [1.2, .16, .06, .16, -.78, 3], [1.34, .02, .02, .02, -.78]], x=s * 1.14, pan=None)
    g.loft('szarnytorzs', [[-5.0, .2, .1, .1, 2.0], [-4.2, .95, .5, .2, 2.1, 3], [-.6, .95, .48, .2, 2.1, 3], [.6, .2, .1, .1, 1.95]], pan=(1, .8))
    st = [[0, 2.62, -4.15, 3.65, .17], [13.2, 2.78, -4.05, 3.5, .15]]; g.szarnypar('szarny', st, camb=.03, pan=(1.5, .8), tip=.5); g.fekszarny(st, 1.6, 9.0, f0=.76)
    for s in (1, -1):
        nm = f'gondola_{"J" if s > 0 else "B"}'; g.loft(nm, [[-7.0, .4, .42, .42, 0], [-6.6, .56, .56, .62, -.02], [-5.2, .64, .6, .72, -.05, 2.3], [-3.2, .62, .58, .68, -.05, 2.3], [-.9, .42, .36, .44, -.05], [.5, .12, .1, .12, 0]], x=s * 4.75, y=2.5, pan=(.8, .6)); g.loft('gondbe', [[-7.02, .3, .14, .18, -.38, 2.6], [-6.7, .26, .11, .14, -.38, 2.6], [-6.65, .01, .01, .01, -.38]], x=s * 4.75, y=2.5, kind='beles', share='gondbe'); g.cso([s * 5.25, 2.45, -4.6], [s * 5.55, 2.4, -4.0], .14, kind='fuvo', seg=12); g.legcsavar(s * 4.75, 2.5, -7.05, 1.98, 4, .42, (.36, .7))
        g.loft(f'uszo_{"J" if s > 0 else "B"}', [[-1.55, .02, .02, .02, .05], [-1.1, .2, .2, .24, .02], [-.2, .3, .24, .36, 0, 2.4], [.7, .26, .2, .24, .04], [1.6, .02, .02, .02, .1]], x=s * 12.3, y=1.15, z=-2.4, pan=None); g.lap([s * 12.3, 1.3, -2.5], [s * 12.4, 2.7, -2.5], .8, .1, kind='paint', name='uszotart')
        for z in (7.9,): g.szarny('segedfuggo_' + ('J' if s > 0 else 'B'), [[2.55, 3.0, 7.5, 1.3, .08], [2.55, 5.0, 7.9, 1.1, .08]], s, camb=0, pan=(1, .6))
    g.szarny('fuggo', [[0, 1.7, 5.4, 4.6, .1], [0, 3.4, 6.6, 3.6, .1], [0, 6.35, 7.9, 2.5, .1]], camb=0, pan=(1, .7), tip=.8); g.szarnypar('vizszintes', [[0, 3.95, 7.2, 2.5, .11], [5.3, 3.95, 7.45, 2.1, .1]], pan=(1.2, .6))
    g.node['gear'] = (0, -.4, 0); g.cso([0, -.8, -6.6], [0, -1.75, -6.7], .08, node='gear', kind='feherfem', seg=10); [g.kerek(s * .22, -1.8, -6.7, .34, .22) for s in (1, -1)]
    for s in (1, -1): g.cso([s * 1.25, .1, .3], [s * 1.75, -1.35, .4], .09, node='gear', kind='feherfem', seg=10); g.cso([s * 1.25, -.5, .3], [s * 1.75, -1.35, .4], .06, node='gear', kind='feherfem'); g.kerek(s * 1.95, -1.55, .4, .58, .34)
    g.meta['spray'] = [[round(i * 1.0, 2), -1.3, -1.2] for i in np.arange(-1, 1.01, .5).tolist()]
    g.ketoldal(LG, -2.2, .72, 3.1, ['torzs']); lajstrom(g, 'HA-VIZ', 4.9, .98, 1.5, ['torzs']); g.ketoldal(szoveg('415', '#ffffff', FI), 8.75, 5.45, 1.05, ['fuggo']); g.ketoldal(EMB, 7.4, 2.75, 1.15, ['fuggo']); g.matrica(szoveg('HGWS', '#15181c', IFB), 'y+', (-9.5, -2.7), 4.2, ['szarny_B']); g.matrica(szoveg('HGWS', '#15181c', IFB), 'y-', (9.3, -2.7), 4., ['szarny_J'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .32, np.float32); M = np.full(X.shape, .05, np.float32); a = np.abs(X)
        if n in ('torzs',) or n.startswith('gerinc'):
            y = -.52 + 1.9 * sm(Z, 3.4, 9.6); C = szin(C, el(y - Y, .02), ZOLD); C = szin(C, sav(Y, y, y + .16, .02), KEK); C = szin(C, sav(Y, y + .16, y + .23, .02), FEHER); C = szin(C, el(Y - .55) * el(-7.4 - Z), hx('#25292c')); C, R, M = uveg(C, R, M, ablak(X, Y, Z, NX, [2.0, 3.0], .42, .42, 1.0)); q = np.maximum(np.abs(Z + 4.9) / .42, np.abs(Y - .75) / .72); C = szin(C, sav(q, .92, 1., .04) * (np.abs(NX) > .5) * (X < 0), hx('#30353a'))
        elif n == 'fulke': w = el(Y - 1.58, .02) * el(-4.7 - Z, .02) * el(2.18 - Y, .02); fr = np.minimum.reduce([a, np.abs(a - .55) + 9 * (Z > -6.6), np.abs(Z + 6.45) + 9 * (a < .6), np.abs(Z + 5.6) + 9 * (a < .6)]); C, R, M = uveg(C, R, M, w * el(fr - .035, .02))
        elif n.startswith('gond'): C[:] = ZOLD; C = szin(C, el(-6.6 - Z, .02), SARGA); C = szin(C, sav(Z, -6.6, -6.48, .02), KEK); C = szin(C, el(Z + 2.6, .4) * .5, hx('#2c2c2a'))
        elif n == 'orrkup': C[:] = SARGA
        elif n.startswith('uszo'): C[:] = ZOLD
        elif n.startswith(('szarny_', 'flap')): C = szin(C, el(a - 12.0, .02), ZOLD); C = szin(C, sav(a, 11.7, 12.0, .02), KEK); C = szin(C, sav(a, 11.58, 11.7, .02), FEHER)
        elif n == 'fuggo': C[:] = ZOLD; q = (Y - 2.0) - (Z - 7) * .3; C = szin(C, el(-q, .02), SARGA); C = szin(C, sav(q, 0, .2, .02), KEK)
        elif n.startswith('seged'): C[:] = ZOLD
        elif n.startswith('viz'): C = szin(C, el(a - 4.4, .02), ZOLD)
        return C, R, M
    return g, liv

@gep
def hidro():       # Cessna 172 úszótalpakon: 8,3 m, 11 m fesztáv, merevített felsőszárny
    g = Gep('hidro', dict(eye=[-.3, 1.1, -1.1], len=8.3, float=1, noGear=1))
    g.loft('torzs', [[-3.78, .3, .28, .3, .3, 2.4], [-3.6, .46, .4, .44, .32, 2.7], [-2.9, .52, .48, .52, .34, 3], [-2.1, .55, .52, .56, .36, 3.2], [-1.5, .56, .55, .57, .37, 3.4], [.3, .55, .56, .55, .38, 3.4], [1.4, .42, .5, .42, .44, 3], [2.8, .24, .36, .22, .58, 2.6], [4.2, .08, .2, .08, .78], [4.35, .02, .04, .02, .8]], sub=4, pan=(.6, .6))
    g.loft('fulke', [[-2.15, .1, .03, .1, .84], [-1.75, .47, .3, .1, .86, 3], [-1.3, .53, .52, .1, .86, 3.6], [-.1, .53, .54, .1, .86, 3.8], [.6, .46, .46, .1, .86, 3.4], [1.5, .2, .12, .1, .88, 2.6], [1.9, .04, .02, .04, .86]], pan=None)
    st = [[0, 1.38, -1.5, 1.63, .13], [2.6, 1.42, -1.5, 1.63, .13], [5.35, 1.52, -1.28, 1.13, .12]]; g.szarnypar('szarny', st, camb=.03, pan=(.8, .4)); g.fekszarny(st, .75, 2.75, f0=.72)
    g.szarnypar('vizszintes', [[0, .82, 3.25, 1.3, .1], [1.72, .84, 3.55, .8, .09]], pan=(.6, .4)); g.szarny('fuggo', [[0, .9, 2.2, 1.95, .07], [0, 1.25, 2.95, 1.35, .09], [0, 2.4, 3.78, .8, .09]], camb=0, pan=(.5, .4), tip=.6); g.szarny('hasuszony', [[0, .62, 3.0, 1.15, .06], [0, .2, 3.35, .75, .06]], camb=0, pan=None)
    for s in (1, -1):
        g.lap([s * .54, -.05, -.85], [s * 2.7, 1.34, -.95], .16, .05, kind='paint', name='tam')
        g.loft(f'uszo_{"J" if s > 0 else "B"}', [[-3.6, .03, .03, .03, .22], [-3.3, .2, .16, .2, .16, 2.4], [-2.4, .31, .2, .38, .05, 2.8], [-1.0, .34, .2, .46, 0, 3], [.42, .33, .2, .44, 0, 3], [.48, .33, .2, .3, 0, 3], [2.0, .24, .17, .2, .04, 2.8], [3.4, .1, .1, .08, .12, 2.4], [3.6, .02, .02, .02, .14]], x=s * 1.15, y=-1.32, pan=(.6, .5)); g.lap([s * 1.15, -1.3, 3.5], [s * 1.15, -1.72, 3.62], .22, .03)
        for z0, z1 in ((-1.9, -1.8), (.35, .5)): g.cso([s * .5, -.1, z0], [s * 1.15, -1.15, z1], .035)
        g.cso([s * .5, -.1, -1.9], [s * 1.15, -1.15, .5], .022)
    for z in (-1.8, .5): g.cso([-1.15, -1.15, z], [1.15, -1.15, z], .035)
    g.loft('beomlo', [[-3.72, .02, .02, .02, .4], [-3.6, .2, .1, .1, .4]], x=0, kind='beles') if 0 else None
    for s in (1, -1): g.lap([s * .3, .42, -3.72], [s * .3, .28, -3.76], .03, .26, kind='beles')
    g.szoro(4.2, 1.18, -.15, .7, .022, .62); g.cso([.3, -.2, -3.1], [.32, -.42, -2.95], .04, kind='fuvo'); g.legcsavar(0, .32, -3.86, .97, 2, .17, (.17, .33))
    g.ketoldal(LG, 1.55, .5, 1.35, ['torzs']); lajstrom(g, 'HA-TAV', 2.95, .62, .6, ['torzs']); g.ketoldal(EMB, 3.85, 1.75, .46, ['fuggo']); g.matrica(szoveg('HGWS', '#15181c', IFB), 'y+', (-3.6, -.75), 1.9, ['szarny_B']); g.matrica(szoveg('HGWS', '#15181c', IFB), 'y-', (3.6, -.8), 1.7, ['szarny_J'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .28, np.float32); M = np.full(X.shape, .04, np.float32); a = np.abs(X)
        if n == 'torzs':
            y = .1 + .1 * sm(-Z, 1, 3.6) + .62 * sm(Z, 1.0, 4.2); C = szin(C, el(y - Y), ZOLD); C = szin(C, sav(Y, y, y + .06), KEK); C = szin(C, sav(Y, y + .06, y + .09), FEHER); q = np.maximum(np.abs(Z + .75) / .5, np.abs(Y - .42) / .52); C = szin(C, sav(q, .96, 1.) * (np.abs(NX) > .5) * el(.88 - Y), hx('#54491d')); C = szin(C, el(Y - .72) * el(-2.0 - Z), hx('#23282b'))
        elif n == 'fulke': w = el(Y - .93) * el(1.3 - Y) * el(1.35 - Z); fr = np.minimum.reduce([np.abs(Z + 1.42 - (Y - .9) * .5) + 0, np.abs(Z + .28), np.abs(Z - .62 + 0 * Y)]); fr = np.where(Z < -1.5, np.minimum(fr, 9), fr); C, R, M = uveg(C, R, M, w * el(fr - .055))
        elif n.startswith(('szarny', 'flap')): C = szin(C, el(a - 4.7), ZOLD); C = szin(C, sav(a, 4.58, 4.7), KEK); C = szin(C, sav(a, 4.53, 4.58), FEHER)
        elif n == 'fuggo': C[:] = ZOLD; q = (Y - 1.2) - (Z - 3.4) * .3; C = szin(C, el(-q), SARGA); C = szin(C, sav(q, 0, .07), KEK)
        elif n.startswith('viz'): C = szin(C, el(a - 1.4), ZOLD)
        elif n.startswith('uszo'): C[:] = hx('#e4e6e3'); C = szin(C, el(-1.3 - Y), KEK); C = szin(C, el(NY - .7) * el(.13 - np.abs(a - 1.15)) * sav(Z, -2.6, 1.9), hx('#2c3134'))
        elif n == 'orrkup' or n == 'hasuszony': C[:] = ZOLD
        return C, R, M
    return g, liv

@gep
def vitorlazo():   # Schleicher ASK 21: 8,35 m, 17 m fesztáv, T-farok, kétüléses kabin
    g = Gep('vitorlazo', dict(eye=[0, .72, -2.4], len=8.4)); g.koszt = .25; g.kopas = 0
    g.loft('torzs', [[-3.7, .02, .02, .02, .22], [-3.55, .14, .14, .14, .23], [-3.1, .27, .25, .27, .26], [-2.3, .35, .34, .37, .3], [-1.3, .36, .4, .4, .33], [-.2, .32, .38, .34, .36], [.7, .2, .25, .2, .42], [1.6, .14, .16, .13, .47], [3.6, .1, .12, .1, .53], [4.4, .05, .1, .06, .56], [4.62, .01, .02, .01, .57]], sub=4, pan=(1.6, 1.2))
    g.loft('kabin', [[-3.3, .03, .02, .05, .46], [-2.9, .22, .2, .05, .5], [-2.3, .31, .38, .05, .54], [-1.5, .32, .44, .05, .58], [-.8, .27, .32, .05, .62], [-.2, .1, .08, .05, .7]], pan=None)
    st = [[0, .58, -1.35, 1.5, .16], [2.5, .7, -1.33, 1.28, .16], [6., .87, -1.22, .95, .14], [8.45, 1.0, -1.02, .5, .13]]; g.szarnypar('szarny', st, camb=.035, pan=(2.2, .5), nseg=2, tip=.6)
    g.szarny('fuggo', [[0, .5, 3.35, 1.3, .1], [0, 1.0, 3.62, 1.02, .1], [0, 1.72, 3.86, .8, .1]], camb=0, pan=None, tip=.1); g.szarnypar('vizszintes', [[0, 1.76, 3.75, .72, .1], [1.52, 1.76, 3.92, .42, .1]], pan=None)
    g.node['gear'] = (0, .1, -.9); g.kerek(0, -.1, -.75, .2, .13); g.kerek(0, -.02, -2.75, .11, .08); g.kerek(0, .42, 4.35, .09, .06); g.lap([0, .1, -.75], [0, -.05, -.75], .5, .1, name='kerekhaz', kind='paint', node='gear')
    g.loft('viztartaly', [[-.6, .02, .02, .02, -.02], [-.4, .12, .05, .07, -.03], [.3, .12, .05, .07, .02], [.6, .02, .02, .02, .08]], kind='kekfem'); g.meta['spray'] = [[0, -.15, .5]]; g.cso([0, .2, -3.7], [0, .2, -3.95], .006)
    g.ketoldal(LG, .72, .43, .95, ['torzs'], nmin=.1); lajstrom(g, 'HA-4821', 2.5, .5, .9, ['torzs'], nmin=.1); g.ketoldal(EMB, 4.15, 1.2, .5, ['fuggo']); g.matrica(szoveg('HA-4821', '#1f7d3c', FB), 'y-', (4.6, -.8), 2.9, ['szarny_J']); g.matrica(szoveg('HGWS', '#1f7d3c', IFB), 'y+', (-5.0, -.82), 1.6, ['szarny_B'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = hx('#f3f3ef'); R = np.full(X.shape, .17, np.float32); M = np.full(X.shape, .02, np.float32); a = np.abs(X)
        if n in ('torzs', 'kerekhaz'): y = .06 + .1 * sm(-Z, 1.5, 3.6) + .38 * sm(Z, .2, 3.8); C = szin(C, el(y - Y), ZOLD); C = szin(C, sav(Y, y, y + .035), SARGA); C = szin(C, sav(Y, y + .05, y + .068), KEK); C = szin(C, el(-3.42 - Z), SARGA)
        elif n == 'kabin': w = el(Y - .545 - .03 * (Z + 2)) * el(-.62 - Z) * el(np.abs(Z + 1.78) - .03); C, R, M = uveg(C, R, M, w)
        elif n.startswith('szarny'): C = szin(C, el(a - 7.3), ZOLD); C = szin(C, sav(a, 7.1, 7.3), SARGA); C = szin(C, sav(a, 7.0, 7.05), KEK)
        elif n == 'fuggo': C[:] = ZOLD; q = (Y - .8) - (Z - 4) * .2; C = szin(C, el(-q), hx('#f3f3ef')); C = szin(C, sav(q, 0, .07), SARGA)
        elif n.startswith('viz'): C = szin(C, el(a - 1.2), SARGA)
        return C, R, M
    return g, liv

@gep
def kopter():      # Airbus/Aérospatiale AS350 Écureuil: 10,9 m, 10,7 m rotor, háromlapátos főrotor, csúszótalp
    g = Gep('kopter', dict(eye=[.35, 1.0, -1.55], len=10.9, hook=[0, -.75, 0]))
    g.loft('torzs', [[-2.62, .04, .04, .04, .0], [-2.45, .36, .34, .3, .02, 2.2], [-2.0, .7, .72, .52, .12, 2.4], [-1.4, .88, 1.05, .68, .2, 2.6], [-.6, .94, 1.2, .74, .24, 2.9], [.3, .94, 1.2, .74, .24, 2.9], [1.1, .8, 1.02, .6, .36, 2.7], [1.9, .46, .62, .34, .68, 2.4], [2.6, .25, .3, .22, .9], [4.4, .17, .2, .17, .97], [6.2, .11, .13, .11, 1.03], [6.75, .02, .03, .02, 1.05]], sub=4, seg=36, pan=(.8, .6))
    g.loft('burkolat', [[-1.1, .1, .04, .1, 1.4], [-.6, .4, .24, .1, 1.42, 2.8], [.3, .46, .4, .1, 1.42, 3], [1.4, .42, .36, .1, 1.35, 2.8], [2.1, .28, .2, .1, 1.2], [2.5, .06, .05, .06, 1.1]], pan=(.6, .5)); g.forg('kipuf', [(1.9, .16), (2.55, .15)], 0, 1.42, kind='fuvo', pan=None); g.forg('kipufbe', [(2.55, .14), (2.2, .12), (2.19, 0)], 0, 1.42, kind='beles', flip=True); [g.lap([s * .4, 1.62, -.25], [s * .4, 1.62, .35], .04, .22, kind='beles') for s in (1, -1)]
    g.cso([0, 1.7, 0], [0, 2.3, 0], .09, seg=10); g.forg('tarcsa', [(1.86, 0), (1.86, .3), (1.92, .3), (1.92, 0)], 0, 0, axis='y', kind='metal', pan=None); g.rotor(0, 2.32, 0, 5.35, 3, .35); [g.cso([math.cos(a) * .22, 1.92, math.sin(a) * .22], [math.cos(a) * .26, 2.28, math.sin(a) * .26], .018) for a in (0, 2.09, 4.19)]
    g.rotor(-.3, 1.32, 6.35, .93, 2, .2, name='tail', tail=1, hub=1.6); g.cso([0, 1.05, 6.35], [-.3, 1.32, 6.35], .05)
    g.szarny('fuggo', [[0, 1.0, 5.75, .95, .12], [0, 2.05, 6.6, .55, .12]], camb=0, pan=None, tip=.5); g.szarny('fuggo_a', [[0, 1.0, 5.9, .7, .12], [0, .15, 6.35, .5, .12]], camb=0, pan=None, tip=.5); g.szarnypar('vizszintes', [[0, 1.0, 4.75, .5, .12], [1.26, 1.0, 4.75, .5, .12]], pan=None, tip=.3); g.cso([0, .2, 6.6], [0, -.02, 6.95], .02)
    g.node['gear'] = (0, -.45, 0)
    for s in (1, -1):
        g.cso([s * 1.08, -1.12, -1.75], [s * 1.08, -1.12, 1.6], .045, node='gear', kind='szurke', seg=10); g.cso([s * 1.08, -1.12, -1.75], [s * 1.06, -.86, -2.15], .042, node='gear', kind='szurke'); g.cso([s * 1.06, -.98, -.9], [s * .5, -.5, -.9], .045, node='gear', kind='szurke'); g.cso([s * 1.06, -1.1, .9], [s * .5, -.42, .9], .045, node='gear', kind='szurke'); g.cso([s * 1.06, -1.1, -.9], [s * 1.06, -.96, -.9], .045, node='gear', kind='szurke'); g.lap([s * 1.02, -.72, -1.0], [s * 1.02, -.72, .4], .03, .22, node='gear', kind='dark')
    g.meta['bucket'] = 1; g.meta['spray'] = [[round(i * 1.0, 2), -.7, -.2] for i in np.arange(-1, 1.01, .5).tolist()]; g.cso([0, -.45, 0], [0, -.72, 0], .03, kind='narancs')
    g.ketoldal(LG, .86, .42, 1.0, ['torzs']); lajstrom(g, 'HA-HGW', 3.9, .97, 1.15, ['torzs'], sz='#ffffff', nmin=.1); g.ketoldal(EMB, 6.38, 1.52, .42, ['fuggo'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .24, np.float32); M = np.full(X.shape, .05, np.float32); a = np.abs(X)
        if n == 'torzs':
            y = -.12 + .5 * (Z + 1) * 0 + 1.9 * sm(Z, .6, 2.7); C = szin(C, el(y - Y), ZOLD); C = szin(C, sav(Y, y, y + .08), KEK); C = szin(C, sav(Y, y + .08, y + .115), FEHER)
            # szélvédő, orrüveg, ajtóablakok
            el_ = el(-1.28 - Z - (Y - .5) * -.32) * el(Y - .26) * el(1.32 - Y) * el(a - .045); C, R, M = uveg(C, R, M, el_ * el(np.abs(NZ) - .2)); C, R, M = uveg(C, R, M, el(-1.75 - Z) * sav(Y, -.3, .12) * sav(a, .1, .62) * (NY < .2)); o = el(np.abs(NX) - .55)
            C, R, M = uveg(C, R, M, polim(Z, Y, [(-1.52, .32), (-.62, .32), (-.62, 1.16), (-1.12, 1.16)]) * o); C, R, M = uveg(C, R, M, polim(Z, Y, [(-.52, .38), (.3, .38), (.3, 1.16), (-.52, 1.16)]) * o)
            for z0, z1 in ((-1.6, -.57), (-.57, .38)): q = np.maximum(np.abs(Z - (z0 + z1) / 2) / ((z1 - z0) / 2), np.abs(Y - .42) / .84); C = szin(C, sav(q, .965, 1.) * o * (R > .1), hx('#5b4c17'))
        elif n == 'burkolat': C[:] = ZOLD
        elif n.startswith('fuggo'): C[:] = ZOLD; C = szin(C, el(Y - 1.85), SARGA)
        elif n.startswith('viz'): C = szin(C, el(a - 1.05), hx('#c8402f'))
        return C, R, M
    return g, liv

@gep
def kamov():       # Kamov Ka-26: 7,75 m törzs, 13 m koaxiális rotor, két csillagmotor-gondola, ikerfarok, négykerekes futó, vegyszertartály
    g = Gep('kamov', dict(eye=[.4, 1.2, -2.1], len=7.75))
    g.loft('kabin', [[-2.95, .1, .12, .1, .5], [-2.8, .52, .55, .42, .5, 2.6], [-2.35, .82, .9, .68, .52, 3], [-1.5, .92, 1.02, .8, .56, 3.6], [-.5, .92, 1.02, .8, .56, 4], [-.15, .9, 1.0, .78, .56, 4], [-.1, .01, .01, .01, .56]], sub=4, seg=36, pan=(.6, .55))
    g.loft('hatso', [[-1.9, .1, .04, .1, 1.5], [-1.4, .5, .3, .1, 1.52, 3], [-.2, .62, .42, .2, 1.52, 3.4], [.5, .56, .34, .3, 1.48, 3], [1.1, .3, .15, .25, 1.4], [1.4, .02, .02, .02, 1.35]], pan=(.6, .5))
    g.loft('tartaly', [[.0, .3, .2, .2, .1, 3], [.12, .62, .56, .56, .1, 3.2], [1.45, .62, .56, .56, .1, 3.2], [1.6, .3, .2, .2, .1, 3]], pan=(.8, .8)); g.lap([-.55, .72, .2], [.55, .72, .2], .12, .08); g.lap([-.55, .72, 1.3], [.55, .72, 1.3], .12, .08)
    for s in (1, -1):
        g.lap([s * .5, 1.35, -.65], [s * 1.55, 1.2, -.65], 1.0, .16, kind='paint', name='csonk'); nm = f'gondola_{"J" if s > 0 else "B"}'; g.loft(nm, [[-1.85, .4, .4, .4, 0], [-1.78, .5, .5, .5, 0], [-1.3, .56, .56, .56, 0], [-.5, .55, .55, .55, 0], [.3, .38, .38, .4, -.02], [1.0, .16, .16, .18, -.04], [1.2, .02, .02, .02, -.04]], x=s * 1.78, y=1.18, pan=(.5, .5)); g.forg('gondbe', [(-1.84, .4), (-1.65, .38), (-1.6, .16), (-1.7, 0)], s * 1.78, 1.18, kind='beles', share='gondbe', flip=True); g.forg('agykup', [(-1.95, 0), (-1.88, .1), (-1.7, .15)], s * 1.78, 1.18, kind='metal', pan=None, share='agykup')
        for i in range(9): a = i / 9 * 2 * np.pi; g.cso([s * 1.78 + math.cos(a) * .15, 1.18 + math.sin(a) * .15, -1.72], [s * 1.78 + math.cos(a) * .36, 1.18 + math.sin(a) * .36, -1.72], .05, seg=6)
        g.cso([s * 1.62, .85, -.4], [s * 1.75, .6, .1], .06, kind='fuvo'); g.cso([s * .72, 1.35, .2], [s * 1.05, 1.18, 4.75], .1, r2=.06, kind='sargafem', seg=10)
        g.szarny('fuggo_' + ('J' if s > 0 else 'B'), [[1.5, .35, 4.05, .95, .1], [1.42, 1.2, 4.2, .9, .1], [1.34, 1.95, 4.45, .65, .1]], s, camb=0, pan=(.6, .4), tip=.4)
        for x, z, r_ in ((1.18, -1.95, .24), (1.45, .95, .36)): g.cso([s * .7, .0 if z < 0 else .75, z * .8], [s * x, -.62 if r_ > .3 else -.7, z], .045, node='gear', kind='sargafem', seg=8); g.cso([s * .7, -.15 if z < 0 else 1.0, z * .5], [s * x, -.62 if r_ > .3 else -.7, z], .035, node='gear', kind='sargafem'); g.kerek(s * x, -.98 + r_, z, r_, r_ * .5) if r_ > .3 else g.kerek(s * x, -.98 + r_, z, r_, .14)
    g.szarny('vizszintes', [[-1.42, 1.16, 4.35, .7, .12], [1.42, 1.16, 4.35, .7, .12]], 1, camb=0, pan=(.7, .4), tip=0); g.node['gear'] = (0, .1, 0)
    g.cso([0, 1.8, -.65], [0, 3.2, -.65], .085, seg=12); g.forg('toke', [(1.85, .34), (2.0, .3), (2.1, .14)], 0, 0, -.65, axis='y', kind='metal', pan=None); g.rotor(0, 2.32, -.65, 6.5, 3, .28); g.rotor(0, 3.2, -.65, 6.5, 3, .28, rev=1); g.forg('tarcsa', [(2.58, 0), (2.58, .24), (2.64, .24), (2.64, 0)], 0, 0, -.65, axis='y', kind='metal', pan=None)
    g.szoro(5.4, -.38, 1.7, .6, .028); [g.cso([s * .5, -.2, 1.0], [s * 2.8, -.38, 1.7], .018) for s in (1, -1)]; [g.cso([s * 1.0, 1.15, 3.6], [s * 3.4, -.36, 1.72], .01) for s in (1, -1)]
    g.ketoldal(LG, -.72, .2, 1.05, ['kabin']); lajstrom(g, 'HA-MNK', 4.55, .82, .62, ['fuggo'], sz='#ffffff'); g.ketoldal(EMB, .78, .1, .8, ['tartaly']); g.matrica(szoveg('26', '#15181c', FI), 'y+', (0, -.7), .01) if 0 else None
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .32, np.float32); M = np.full(X.shape, .05, np.float32); a = np.abs(X)
        if n == 'kabin':
            y = -.12; C = szin(C, el(y - Y), ZOLD); C = szin(C, sav(Y, y, y + .06), KEK); C = szin(C, sav(Y, y + .06, y + .09), FEHER); o = el(np.abs(NX) - .5)
            C, R, M = uveg(C, R, M, el(-2.2 - Z) * sav(Y, .5, 1.32) * el(np.abs(a - .3) - .025) * (a < .8) * el(np.abs(NZ) - .2)); C, R, M = uveg(C, R, M, el(-2.45 - Z) * sav(Y, .08, .42) * sav(a, .06, .56) * el(np.abs(NZ) - .3)); C, R, M = uveg(C, R, M, polim(Z, Y, [(-2.32, .48), (-1.42, .48), (-1.42, 1.34), (-2.08, 1.34)]) * o); C, R, M = uveg(C, R, M, polim(Z, Y, [(-1.32, .56), (-.42, .56), (-.42, 1.3), (-1.32, 1.3)]) * o)
            q = np.maximum(np.abs(Z + 1.85) / .5, np.abs(Y - .55) / .88); C = szin(C, sav(q, .965, 1.) * o * (R > .1), hx('#5b4c17'))
        elif n == 'hatso': C[:] = ZOLD
        elif n == 'tartaly': C[:] = hx('#dfe3e4'); C = szin(C, el(.06 - np.abs(Z - .35)), KEK); C = szin(C, el(.06 - np.abs(Z - 1.22)), KEK)
        elif n.startswith('gondola'): C[:] = ZOLD; C = szin(C, el(-1.55 - Z), SARGA); C = szin(C, sav(Z, -1.55, -1.48), FEHER)
        elif n.startswith('fuggo'): C[:] = ZOLD; C = szin(C, el(Y - 1.55), SARGA); C = szin(C, sav(Y, 1.48, 1.55), KEK)
        elif n == 'vizszintes': pass
        return C, R, M
    return g, liv

@gep
def chinook():     # Boeing CH-47 Chinook: 15,5 m törzs, két 18,3 m-es háromlapátos rotor, hátsó rámpa
    g = Gep('chinook', dict(eye=[.5, 1.75, -6.6], len=15.5, hook=[0, -1.2, 0]))
    g.loft('torzs', [[-7.75, .06, .06, .06, -.15], [-7.55, .62, .55, .5, -.12, 2.5], [-6.9, 1.2, 1.5, .95, .08, 2.8], [-6.0, 1.42, 2.15, 1.2, .2, 3.2], [-4.6, 1.5, 2.2, 1.3, .25, 4], [3.8, 1.5, 2.2, 1.3, .25, 4], [5.6, 1.46, 2.1, .7, .35, 3.8], [7.2, 1.32, 1.65, .1, .75, 3.6], [7.7, 1.1, 1.2, .05, 1.05, 3.4], [7.74, .01, .01, .01, 1.05]], sub=4, seg=40, pan=(1.1, .75))
    for s in (1, -1):
        g.loft(f'uzemanyag_{"J" if s > 0 else "B"}', [[-4.4, .02, .02, .02, -.25], [-3.9, .3, .4, .42, -.28, 2.6], [-3.2, .42, .55, .6, -.3, 3], [3.2, .42, .55, .6, -.3, 3], [4.6, .3, .4, .42, -.22, 2.6], [5.4, .02, .02, .02, -.1]], x=s * 1.6, pan=(1.2, .7))
        nm = f'hajtomu_{"J" if s > 0 else "B"}'; g.loft(nm, [[3.35, .38, .38, .38, 0], [3.6, .5, .5, .5, 0], [4.6, .52, .52, .54, 0], [5.6, .44, .44, .46, 0], [6.2, .36, .36, .36, 0]], x=s * 1.72, y=2.62, pan=(.7, .6)); g.forg('hajtbe', [(3.36, .37), (3.7, .33), (3.75, .1), (3.6, 0)], s * 1.72, 2.62, kind='beles', share='hajtbe', flip=True); g.forg('kipuf', [(6.1, .34), (6.95, .4)], s * 1.72, 2.62, kind='fuvo', pan=None, share='kipuf'); g.forg('kipufbe', [(6.95, .38), (6.3, .3), (6.29, 0)], s * 1.72, 2.62, kind='beles', share='kipufbe', flip=True); g.lap([s * .7, 2.7, 4.7], [s * 1.4, 2.65, 4.7], .9, .16, kind='paint', name='hajttart')
    g.loft('elsopilon', [[-7.0, .1, .05, .1, 1.7], [-6.4, .6, .62, .3, 2.0, 2.6], [-5.6, .72, 1.05, .3, 2.1, 2.8], [-4.6, .62, .85, .3, 2.2, 2.6], [-3.4, .4, .4, .2, 2.35], [-2.6, .28, .24, .1, 2.4]], pan=(.9, .6)); g.loft('gerinc', [[-3.2, .3, .2, .1, 2.42, 3], [4.2, .3, .2, .1, 2.42, 3]], pan=(1.4, .8))
    g.loft('hatsopilon', [[3.4, .1, .1, .2, 2.4], [3.9, .42, 1.1, .3, 2.5, 2.4], [4.8, .62, 2.2, .4, 2.5, 2.6], [6.0, .66, 2.42, .6, 2.5, 2.6], [7.2, .52, 2.3, .9, 2.45, 2.4], [8.0, .2, 1.9, .4, 2.4, 2.2], [8.15, .02, 1.6, .2, 2.4]], pan=(.9, .7), sub=5)
    g.cso([0, 3.0, -5.6], [0, 3.55, -5.6], .16, seg=12); g.cso([0, 4.8, 6.3], [0, 5.35, 6.3], .16, seg=12); g.rotor(0, 3.55, -5.6, 9.14, 3, .7); g.rotor(0, 5.35, 6.3, 9.14, 3, .7, rev=1)
    g.node['ramp'] = (0, -.9, 5.2) if 0 else (0, 0, 0); g.node.pop('ramp'); g.node['gear'] = (0, -.5, 0)
    for s in (1, -1): g.cso([s * 1.3, -.6, -4.6], [s * 1.55, -1.35, -4.6], .1, node='gear', kind='feherfem', seg=10); [g.kerek(s * 1.55 + d, -1.45, -4.6, .38, .22) for d in (-.17, .17)]; g.cso([s * 1.5, -.4, 3.4], [s * 1.75, -1.35, 3.7], .1, node='gear', kind='feherfem', seg=10); g.kerek(s * 1.78, -1.45, 3.7, .38, .26)
    g.meta['bucket'] = 1; g.meta['spray'] = [[round(i * 1.3, 2), -1.1, 0] for i in np.arange(-1, 1.01, .5).tolist()]; g.cso([0, -1.0, 0], [0, -1.25, 0], .06, kind='narancs')
    g.ketoldal(LG, -.6, 1.05, 4.0, ['torzs']); lajstrom(g, 'HA-CHN', 4.7, 1.35, 1.4, ['torzs']); g.ketoldal(EMB, 6.2, 3.55, 1.45, ['hatsopilon'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .38, np.float32); M = np.full(X.shape, .05, np.float32); a = np.abs(X)
        if n == 'torzs':
            y = -.02 + 1.2 * sm(Z, 4., 7.6); C = szin(C, el(y - Y, .02), ZOLD); C = szin(C, sav(Y, y, y + .14, .02), KEK); C = szin(C, sav(Y, y + .14, y + .2, .02), FEHER); o = el(np.abs(NX) - .5)
            w = el(-6.35 - Z, .02) * sav(Y, .62, 1.75, .02) * el(a - .04) * el(np.abs(a - .72) - .035); C, R, M = uveg(C, R, M, w * el(np.abs(NZ) - .22)); C, R, M = uveg(C, R, M, polim(Z, Y, [(-6.55, .68), (-5.5, .68), (-5.5, 1.72), (-6.2, 1.72)]) * o); C, R, M = uveg(C, R, M, el(-6.9 - Z, .02) * sav(Y, -.35, .32, .02) * sav(a, .15, .85, .02) * el(np.abs(NZ) - .2))
            for z in (-3.7, -2.2, .9, 2.4, 3.6): q = np.hypot(Z - z, Y - 1.62 + 9 * 0); C, R, M = uveg(C, R, M, el(.2 - q) * o * (1 if z not in (-2.2,) else 1)) if z in (-3.7, 2.4) else (C, R, M)
            q = np.maximum(np.abs(Z + 4.75) / .48, np.abs(Y - .75) / .92); C = szin(C, sav(q, .94, 1., .03) * o * (X > 0), hx('#5b4c17')); q = np.maximum(a / 1.2, np.abs(Y - .8) / 1.1); C = szin(C, el(Z - 6.9, .02) * sav(q, .95, 1., .03), hx('#2c3134'))
        elif n.startswith('uzem'): C[:] = ZOLD
        elif n in ('elsopilon', 'gerinc', 'hatsopilon'): C[:] = ZOLD; q = Y - (2.75 + .0 * Z); C = szin(C, sav(q, -.1, .1, .02) * (n == 'hatsopilon'), SARGA); C = szin(C, el(Y - 4.35, .02) * (n == 'hatsopilon'), SARGA)
        elif n.startswith('hajt'): C[:] = SARGA; C = szin(C, el(Z - 5.4, .2) * .5, hx('#2c2c2a'))
        return C, R, M
    return g, liv

@gep
def giro():        # Magni M16: tandem nyitott gondola, tolólégcsavar, kétlapátos szabadon forgó rotor
    g = Gep('giro', dict(eye=[0, 1.1, -.75], len=5.1))
    g.loft('gondola', [[-2.1, .02, .02, .02, .28], [-1.95, .2, .16, .16, .28], [-1.5, .33, .28, .3, .3, 2.4], [-.9, .38, .3, .38, .32, 2.8], [.3, .38, .28, .38, .32, 2.8], [.75, .28, .22, .3, .34, 2.4], [1.0, .06, .06, .06, .35]], pan=(.6, .5))
    for z, y in ((-.85, .56), (.15, .58)):
        g.loft('szelvedo', [[z - .42, .03, .02, .03, y - .03], [z - .28, .24, .16, .05, y, 2.4], [z - .02, .31, .42, .05, y, 2.4], [z + .0, .3, .42, .05, y, 2.4], [z + .015, .01, .01, .01, y + .2]], kind='uveg', pan=None)
        g.loft('ules', [[z + .3, .2, .1, .05, y - .02, 4], [z + .42, .21, .42, .05, y, 4], [z + .52, .19, .46, .05, y, 4], [z + .56, .02, .02, .02, y]], kind='ules', pan=None)
    g.loft('motor', [[.7, .1, .1, .1, .6], [.85, .3, .24, .22, .62, 3], [1.35, .3, .24, .22, .62, 3], [1.5, .12, .12, .12, .62]], kind='dark'); [g.cso([s * .3, .62, z], [s * .42, .62, z], .08) for s in (1, -1) for z in (.95, 1.22)]; g.cso([.25, .5, 1.3], [.34, .2, 1.65], .05, kind='fuvo'); g.lap([-.32, .95, .95], [.32, .95, .95], .05, .22, kind='szurke')
    F = 'kekfem'; g.cso([0, .02, -.2], [0, .02, 3.05], .045, kind=F, seg=10); g.lap([0, .4, .62], [0, 2.4, .42], .12, .06, kind=F); g.cso([0, .05, 1.4], [0, 1.9, .5], .025, kind=F); g.cso([-.3, .3, .7], [0, 1.8, .5], .02, kind=F); g.cso([.3, .3, .7], [0, 1.8, .5], .02, kind=F); g.cso([0, 2.35, .42], [0, 2.62, .4], .05)
    g.szarny('fuggo', [[0, .0, 2.5, .95, .1], [0, 1.3, 2.75, .7, .1]], camb=0, pan=None, tip=.8); g.szarnypar('vizszintes', [[0, .05, 2.55, .7, .1], [.82, .1, 2.6, .6, .1]], pan=None, tip=.1); [g.szarny('oldalfuggo_' + ('J' if s > 0 else 'B'), [[.84, -.18, 2.6, .62, .09], [.86, .75, 2.8, .45, .09]], s, camb=0, pan=None, tip=.6) for s in (1, -1)]
    g.legcsavar(0, .62, 1.62, .86, 3, .15, (.09, .16), hatra=1); g.rotor(0, 2.64, .4, 4.1, 2, .22, szin='#e9b51f')
    g.node['gear'] = (0, .1, 0)
    for s in (1, -1): g.lap([s * .25, .12, .3], [s * .92, -.5, .35], .16, .045, node='gear', kind='feherfem'); g.kerek(s * .98, -.52, .35, .24, .14); g.loft('sarhanyo', [[.02, .02, .02, .02, -.45], [.1, .1, .24, .02, -.5, 3], [.6, .1, .22, .02, -.5, 3], [.75, .02, .02, .02, -.45]], node='gear', x=s * .98, pan=None, share='sarhanyo')
    g.cso([0, .1, -1.5], [0, -.45, -1.62], .035, node='gear', kind='feherfem'); g.kerek(0, -.55, -1.65, .2, .12)
    g.loft('tartaly', [[-.5, .02, .02, .02, -.14], [-.35, .2, .1, .1, -.14, 3], [.3, .2, .1, .1, -.14, 3], [.45, .02, .02, .02, -.14]], kind='kekfem'); g.szoro(1.0, -.2, .55, .4, .018)
    g.ketoldal(LG, -.45, .33, .82, ['gondola']); g.ketoldal(EMB, 3.1, .75, .42, ['fuggo'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .22, np.float32); M = np.full(X.shape, .04, np.float32)
        if n == 'gondola':
            y = .12 + .15 * sm(-Z, .5, 2.1) + .2 * sm(Z, 0, .9); C = szin(C, el(y - Y), ZOLD); C = szin(C, sav(Y, y, y + .035), KEK); C = szin(C, sav(Y, y + .035, y + .052), FEHER)
            for z in (-.62, .38): q = ((Z - z) / .36) ** 4 + (X / .27) ** 4; m = el(1 - q, .1) * (NY > .3); C = szin(C, m, hx('#17191b')); R = np.where(m > .5, .9, R)
        elif n in ('fuggo',) or n.startswith('oldalf'): C[:] = ZOLD; C = szin(C, el(Y - (1.1 if n == 'fuggo' else .55)), SARGA)
        elif n.startswith('viz'): C[:] = KEK
        elif n in ('sarhanyo', 'orrkup'): C[:] = ZOLD
        return C, R, M
    return g, liv

@gep
def dron():        # DJI Agras-jellegű mezőgazdasági drón: hat kar, tartály, centrifugál-szórófejek
    g = Gep('dron', dict(eye=[0, .2, -.9], len=2.6, noNav=1)); g.koszt = .6
    g.loft('test', [[-.62, .02, .02, .02, .1], [-.55, .22, .1, .08, .1, 3], [-.38, .3, .16, .1, .1, 4], [.35, .3, .16, .1, .1, 4], [.52, .24, .12, .08, .1, 3], [.58, .02, .02, .02, .1]], pan=(.3, .25)); g.loft('tartaly', [[-.34, .02, .02, .02, -.18], [-.28, .22, .16, .2, -.18, 3.4], [.34, .22, .16, .2, -.18, 3.4], [.4, .02, .02, .02, -.18]], pan=None); g.loft('akku', [[-.12, .02, .02, .02, .24], [-.1, .13, .09, .05, .26, 5], [.3, .13, .09, .05, .26, 5], [.32, .02, .02, .02, .24]], kind='dark')
    g.forg('radar', [(-.62, 0), (-.62, .07), (-.55, .09), (-.5, .06)], 0, -.02, kind='dark', pan=None); g.forg('lencse', [(-.66, 0), (-.655, .035), (-.6, .045)], 0, .12, kind='uveg', pan=None); g.cso([0, -.34, -.15], [0, -.38, -.15], .06, kind='kekfem')
    for i in range(6):
        a = i / 6 * 2 * np.pi + np.pi / 6; x, z = math.sin(a) * 1.25, math.cos(a) * 1.25; g.cso([x * .2, .1, z * .2], [x * .36, .12, z * .36], .042, kind='metal', seg=10); g.cso([x * .34, .12, z * .34], [x, .16, z], .03, kind='dark', seg=10); g.forg('motor', [(.1, 0), (.1, .075), (.17, .085), (.24, .085), (.27, .05), (.29, 0)], x, 0, z, axis='y', kind='metal', pan=None, share='motor'); g.forg('gallér', [(.165, .087), (.2, .089), (.215, .087)], x, 0, z, axis='y', kind='narancs' if z > 0 else 'kekfem', pan=None)
        g.rotor(x, .31, z, .55, 2, .085, rev=i % 2, hub=1.5, szin='#1b1d1f')
        if i in (0, 2, 3, 5): g.cso([x * .9, .12, z * .9], [x * .9, -.24, z * .9], .012); g.forg('szorofej', [(-.3, 0), (-.3, .055), (-.27, .06), (-.24, .025), (-.2, 0)], x * .9, 0, z * .9, axis='y', kind='kekfem', pan=None, share='szorofej'); g.meta['spray'].append([round(x * .9, 2), -.32, round(z * .9, 2)])
    g.node['gear'] = (0, -.05, 0)
    for s in (1, -1): [g.cso([s * .22, .0, z], [s * .46, -.52, z * 1.2], .02, node='gear', kind='dark') for z in (-.28, .28)]; g.cso([s * .46, -.54, -.58], [s * .46, -.54, .58], .022, node='gear', kind='dark')
    g.ketoldal(LG, 0, .12, .42, ['test']); g.ketoldal(szoveg('40 L', '#ffffff', FI), .05, -.18, .2, ['tartaly']); g.matrica(EMB, 'y+', (0, -.24), .24, ['test'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = SARGA; R = np.full(X.shape, .4, np.float32); M = np.full(X.shape, .03, np.float32)
        if n == 'test': C = szin(C, el(.06 - Y, .004), ZOLD); C = szin(C, el(-.46 - Z, .004), hx('#202427'))
        elif n == 'tartaly': C[:] = hx('#2a9ad0'); C = szin(C, el(.02 - np.abs(np.abs(Z) - .2), .004), hx('#1b6f99'))
        return C, R, M
    return g, liv

@gep
def leghajo():     # Zeppelin NT arányai: 70 m hosszú burok, három vezérsík, elfordítható légcsavarok, gondola
    g = Gep('leghajo', dict(eye=[0, -7.5, -14.2], len=70, hook=[0, -9.2, 0])); g.koszt = .3; g.kopas = 0
    k = []
    for t in np.linspace(0, 1, 17): z = -35 + 70 * t; r = 7.3 * max(0, (1 - abs((t - .4) / (.4 if t < .4 else .6)) ** (2.3 if t < .4 else 1.9))) ** (.56 if t < .4 else .74); k.append([z, max(r, .02), max(r, .02), max(r, .02), 0])
    g.loft('burok', k, seg=64, sub=3, pan=(3.8, 3.6)); g.forg('orrkup', [(-35.3, 0), (-35.2, .35), (-34.9, .7), (-34.55, 1.3)], pan=None, kind='metal')
    g.loft('gondola', [[-16, .04, .04, .04, -7.9], [-15.4, .75, .6, .6, -7.85, 2.4], [-14, 1.12, .95, .98, -7.8, 2.8], [-12, 1.15, 1.0, 1.05, -7.75, 3], [-6.5, 1.15, 1.0, 1.05, -7.75, 3], [-4.6, .7, .7, .7, -7.45, 2.6], [-3.6, .05, .05, .05, -7.1]], sub=4, pan=(1.3, .8), seg=32)
    for s in (1, -1):
        g.szarny('fuggo_' + ('J' if s > 0 else 'B'), [[3.2, -1.9, 17.5, 9, .06], [6.3, -4.2, 20.6, 7.0, .06], [9.3, -6.5, 23.4, 4.6, .06]], s, camb=0, pan=(1.6, 1.4), tip=.5)
        g.lap([s * 5.0, -2.6, -6.2], [s * 8.6, -3.0, -6.2], 1.1, .2, kind='paint', name='kar'); g.loft(f'motor_{"J" if s > 0 else "B"}', [[-8.0, .2, .2, .2, 0], [-7.5, .52, .5, .5, 0], [-6.0, .58, .55, .55, 0], [-4.6, .3, .3, .3, 0], [-4.2, .03, .03, .03, 0]], x=s * 8.9, y=-3.0, pan=(.9, .7)); g.legcsavar(s * 8.9, -3.0, -8.05, 1.4, 3, .24, (.2, .4)); g.cso([s * 5.6, -4.2, -6.2], [s * 8.5, -3.2, -6.2], .06)
    g.szarny('fuggo_F', [[0, 3.6, 17.5, 9, .06], [0, 7.4, 20.6, 7.0, .06], [0, 11., 23.4, 4.6, .06]], camb=0, pan=(1.6, 1.4), tip=.5); g.forg('farmotor', [(32.4, 1.3), (34.2, .7), (35.6, .45)], pan=None); g.legcsavar(0, 0, 35.7, 1.3, 3, .22, (.2, .35), hatra=1)
    g.node['gear'] = (0, -8.4, 0); g.cso([0, -8.6, -9.5], [0, -9.5, -9.4], .1, node='gear', kind='feherfem'); [g.kerek(s * .3, -9.55, -9.4, .42, .26) for s in (1, -1)]; g.cso([0, -7.4, 26], [0, -7.4, 26.1], .02) if 0 else None
    g.lap([-7.5, -8.65, -4.9], [7.5, -8.65, -4.9], .5, .16, kind='kekfem'); [g.cso([s * .8, -8.0, -5.2], [s * 5, -8.6, -4.9], .05) for s in (1, -1)]; [g.cso([s * 7.2, -8.6, -4.9], [s * 5.4, -4.6, -4.9], .03) for s in (1, -1)]; g.meta['spray'] = [[round(i * 7, 2), -8.8, -4.9] for i in np.arange(-1, 1.01, .4).tolist()]
    g.ketoldal(LG, -7.5, .5, 27, ['burok']); g.ketoldal(EMB, 24.2, 8.0, 3.2, ['fuggo_F']); lajstrom(g, 'HA-LEG', 15.8, -1.2, 5, ['burok']); g.ketoldal(szoveg('HGWS LÉGIÖNTÖZÉS', '#1f7d3c', IFB), -9.2, -8.35, 3.8, ['gondola'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = FEHER; R = np.full(X.shape, .42, np.float32); M = np.full(X.shape, .03, np.float32); a = np.abs(X)
        if n == 'burok': y = -3.6 + 1.2 * np.sin(Z * .09 - .6) + 7.0 * sm(Z, 8, 32); C = szin(C, el(y - Y, .06), ZOLD); C = szin(C, sav(Y, y, y + .8, .06), SARGA); C = szin(C, sav(Y, y + 1.05, y + 1.35, .06), KEK); C = szin(C, el(-31.8 - Z, .06), SARGA)
        elif n == 'gondola': w = sav(Y, -7.72, -7.12, .02) * el(-5.6 - Z, .02) * el(np.where(Z < -14.6, np.abs(a - .28), np.abs(((Z + 14.6) / 1.12) % 1 - .5 + .5 * 0) * 1.12 + 0) - .06, .02); w = sav(Y, -7.72, -7.05, .02) * el(-5.6 - Z, .02) * np.where(Z < -14.55, el(np.abs(a - .3) - .04, .02), el(.5 - np.abs(((Z + 14.4) / 1.15) % 1 - .5) * 1.15 , .02)); C, R, M = uveg(C, R, M, w)
        elif n.startswith('fuggo'): C[:] = ZOLD; q = np.hypot(X, Y); C = szin(C, el(q - 9.6, .04), SARGA); C = szin(C, sav(q, 9.1, 9.4, .04), KEK)
        elif n.startswith(('motor', 'farm')): C[:] = SARGA
        return C, R, M
    return g, liv

@gep
def zero():        # Mitsubishi A6M Zero: 9,06 m, 12 m fesztáv, Sakae csillagmotor; Zero saját fekete–arany festése, fegyverzet nélkül
    g = Gep('zero', dict(eye=[0, 1.22, -.75], len=9.1)); AR = hx('#d6a441'); FK = hx('#16181b')
    g.forg('burkolat', [(-3.55, .38), (-3.68, .48), (-3.66, .56), (-3.5, .62), (-3.1, .66), (-2.6, .66), (-2.3, .63)], 0, .28, pan=(.5, .5), seg=32); g.forg('burkbe', [(-3.55, .37), (-3.2, .5), (-3.1, .5), (-3.05, .2), (-3.05, 0)], 0, .28, kind='beles', flip=True)
    for i in range(14): a = i / 14 * 2 * np.pi; r1 = .4 if i % 2 else .42; g.cso([math.cos(a) * .15, .28 + math.sin(a) * .15, -3.28 + (i % 2) * .15], [math.cos(a) * r1, .28 + math.sin(a) * r1, -3.28 + (i % 2) * .15], .055, seg=6)
    g.loft('torzs', [[-2.4, .56, .58, .56, .28, 2.05], [-1.4, .56, .62, .58, .3, 2.1], [-.2, .53, .6, .55, .33, 2.1], [1.2, .42, .5, .42, .4], [2.8, .25, .36, .25, .5], [4.3, .11, .2, .12, .6], [5.2, .03, .05, .03, .66], [5.35, .005, .005, .005, .67]], sub=5, pan=(.6, .5))
    g.loft('kabin', [[-1.85, .03, .02, .05, .82], [-1.5, .27, .22, .05, .85, 2.3], [-1.05, .33, .46, .05, .86, 2.4], [.2, .33, .47, .05, .87, 2.4], [1.0, .27, .34, .05, .85, 2.3], [1.7, .12, .12, .05, .82], [2.0, .02, .02, .02, .82]], pan=None)
    st = [[0, -.12, -1.75, 2.45, .14], [2., .02, -1.65, 2.15, .13], [4.3, .22, -1.42, 1.55, .11], [5.85, .36, -1.2, 1.0, .09]]; g.szarnypar('szarny', st, camb=.025, pan=(.8, .45), tip=1.6); g.fekszarny(st, .7, 2.5, f0=.78)
    g.szarnypar('vizszintes', [[0, .62, 3.75, 1.1, .09], [2.2, .66, 4.05, .62, .08]], pan=(.6, .4), tip=1.2); g.szarny('fuggo', [[0, .6, 3.1, 2.0, .07], [0, 1.0, 3.75, 1.35, .09], [0, 1.95, 4.35, .72, .09]], camb=0, pan=(.5, .4), tip=1.3)
    g.node['gear'] = (0, -.15, -1.2)
    for s in (1, -1): g.cso([s * 1.65, -.1, -1.2], [s * 1.62, -1.12, -1.45], .055, node='gear', kind='feherfem', seg=10); g.kerek(s * 1.55, -1.18, -1.47, .31, .16); g.lap([s * 1.74, -.15, -1.25], [s * 1.72, -.95, -1.42], .42, .02, node='gear', kind='arany')
    g.cso([0, .4, 4.55], [0, .05, 4.75], .035, node='gear'); g.kerek(0, -.02, 4.78, .1, .07); g.loft('olajhuto', [[-2.75, .1, .06, .08, -.42, 2.6], [-2.4, .13, .08, .1, -.42, 2.8], [-1.9, .04, .03, .03, -.38]], pan=None); g.cso([0, 1.28, .55], [0, 1.75, .75], .015); g.cso([0, 1.72, .75], [0, 1.95, 4.75], .006); [g.cso([s * .5, -.1, -2.5], [s * .56, -.14, -2.1], .06, kind='fuvo') for s in (1, -1)]; g.cso([-4.6, .2, -1.35], [-4.6, .18, -1.85], .015)
    g.szoro(5.0, -.36, .55, .7, .022, .6); g.legcsavar(0, .28, -3.62, 1.45, 3, .24, (.19, .5), szin='fekete', hegy='#d6a441')
    g.ketoldal(szoveg('ZERO', '#d6a441', IFB), 1.95, .5, 1.35, ['torzs']); g.ketoldal(logo(sz='#d6a441', alj='#d6a441'), -.45 if 0 else 3.2, .55, .62, ['torzs']); g.matrica(szoveg('ZERO', '#16181b', IFB), 'y+', (-3.6, -.75), 2.2, ['szarny_B']); g.matrica(szoveg('0', '#16181b', IFB), 'y+', (3.7, -.75), .75, ['szarny_J']); g.matrica(szoveg('HGWS', '#16181b', IFB), 'y-', (3.6, -.75), 2.0, ['szarny_J']); g.ketoldal(szoveg('0', '#16181b', IFB), 4.3, 1.42, .34, ['fuggo'])
    def liv(X, Y, Z, NX, NY, NZ, n):
        C = mez(X); C[:] = FK; R = np.full(X.shape, .22, np.float32); M = np.full(X.shape, .25, np.float32); a = np.abs(X); ar = lambda C, R, M, m: (szin(C, m, AR), R * (1 - m) + .27 * m, M * (1 - m) + .75 * m)
        if n == 'burkolat': C, R, M = ar(C, R, M, el(-3.42 - Z) + 0 * X); C, R, M = ar(C, R, M, sav(Z, -2.46, -2.36))
        elif n == 'torzs': y = .12 + .5 * sm(Z, 0, 4.6); C, R, M = ar(C, R, M, sav(Y, y, y + .05)); C, R, M = ar(C, R, M, sav(Y, y - .1, y - .08))
        elif n == 'kabin': C, R, M = ar(C, R, M, np.ones_like(X)); fr = np.minimum.reduce([np.abs(Z + 1.18), np.abs(Z + .55), np.abs(Z), np.abs(Z - .55), np.abs(Z - 1.1), np.abs(a - .0) * 0 + np.where(Z < -1.18, np.abs(a - .14), 9), np.where(Z > -1.18, np.abs(Y - 1.12), 9)]); C, R, M = uveg(C, R, M, el(Y - .9) * el(fr - .02) * el(1.55 - Z))
        elif n.startswith(('szarny', 'flap')): C, R, M = ar(C, R, M, np.ones_like(X)); m = el(a - 5.15) + el(.95 - a); C = szin(C, m, FK); M = np.where(m > .5, .25, M); C = szin(C, sav(a, 4.95, 5.05), FK)
        elif n == 'fuggo': m = el(Y - 1.18 - (Z - 4) * .2); C, R, M = ar(C, R, M, m * el(1.72 - Y))
        elif n.startswith('viz'): C, R, M = ar(C, R, M, el(a - .5) * el(1.75 - a))
        elif n == 'orrkup': C, R, M = ar(C, R, M, np.ones_like(X))
        return C, R, M
    return g, liv
if __name__ == '__main__':
    ki = sys.argv[1]; os.makedirs(ki, exist_ok=True); nevek = sys.argv[2:] or list(GEP); adat = {}
    aj = os.path.join(ki, 'adat.json'); adat = json.load(open(aj)) if os.path.exists(aj) else {}
    for n in nevek:
        import time; t0 = time.time(); g, liv = GEP[n](); q = 2048; tex = fest(g, liv, koszt=getattr(g, 'koszt', 1.), kopas=getattr(g, 'kopas', 1.)); tri = glb(g, tex, f'{ki}/{n}.glb', q=q)
        also = min(r['P'][..., 1].min() for r in g.R if not r['node'].startswith(('prop', 'rotor'))); m = dict(g.meta); m['gearH'] = round(-float(also), 3); m['len'] = m.get('len') or 10; m['gear'] = 'gear' in g.node; adat[n] = m; json.dump(adat, open(aj, 'w'), indent=0)
        P = np.concatenate([r['P'].reshape(-1, 3) for r in g.R]); print(n, 'háromszög', tri, 'px/m', round(g.sc), 'KB', os.path.getsize(f'{ki}/{n}.glb') // 1024, 'méret', np.ptp(P, 0).round(1), 'gearH', m['gearH'], round(time.time() - t0, 1), 's', flush=True)
