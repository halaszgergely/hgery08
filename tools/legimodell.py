#!/usr/bin/env python3
"""Légi Öntözés – a valódi (CC0) gépmodellek átalakítása a játék formátumára.
Források (lásd jatekok/legiontozes/modell/LICENC.md): Quaternius – Airplane Pack (Commercial Airplane, Military Airplane),
kazuma – Helicopter (poly.pizza). A kimenet: méteres lépték, orr −Z, fel +Y, az origó a törzs közepén;
részek: body (csúcsszín: HGWS-festés a háromszög helye szerint), glass (üveg), a helikopternél a rotorok helye az extras-ban
(a forgó részeket a játék rajzolja). Használat: LEGI_FORRAS=<mappa> python3 tools/legimodell.py"""
import os, sys, numpy as np
ITT = os.path.dirname(os.path.abspath(__file__))
g = {'__file__': os.path.join(ITT, 'varosmodell.py'), '__name__': 'varosmodell'}
exec(compile(open(g['__file__']).read().split("if __name__ == '__main__':")[0], 'varosmodell', 'exec'), g)
load, acc, node_mats, Out = g['load'], g['acc'], g['node_mats'], g['Out']
SRC = os.environ.get('LEGI_FORRAS', 'forras/legi'); OUT = os.path.join(ITT, '..', 'jatekok', 'legiontozes', 'modell'); os.makedirs(OUT, exist_ok=True)
hexc = lambda h: np.array([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]) ** 2.2
SARGA, ZOLD, KEK, FEHER, SOTET, FEM, PIROS = map(hexc, (0xf2c230, 0x2f9e4f, 0x2aa7d9, 0xf3f1ea, 0x2a2f36, 0x9aa3ad, 0xd9413a))

def tris(src):
    j, b = load(src); world = node_mats(j); T = []
    for i, n in enumerate(j['nodes']):
        if 'mesh' not in n: continue
        M = world(i)
        for pr in j['meshes'][n['mesh']]['primitives']:
            P = acc(j, b, pr['attributes']['POSITION']).astype(float) @ M[:3, :3].T + M[:3, 3]
            I = acc(j, b, pr['indices'])[:, 0].astype(np.int64) if 'indices' in pr else np.arange(len(P))
            T.append((j['materials'][pr.get('material', 0)].get('name', ''), P[I].reshape(-1, 3, 3)))
    return T

def gep(src, out, hossz, szerep, fest, heli=False, y_kozep=.5):
    T = tris(src); allP = np.vstack([t.reshape(-1, 3) for _, t in T]); mn, mx = allP.min(0), allP.max(0)
    # tájolás: a hossztengely a nagyobbik vízszintes kiterjedésű, ha az a törzsé (a szárnyfesztáv x); az orr az üveg felé esik, utasszállítónál a függőleges vezérsíkkal ellentétes vég
    uv = np.vstack([t.reshape(-1, 3) for m, t in T if szerep.get(m) == 'glass']); c = (mn + mx) / 2
    if heli or szerep.get('_orr') == 'uveg': orr = np.sign(uv[:, 2].mean() - c[2])
    else: orr = -np.sign(allP[allP[:, 1] > mx[1] - (mx[1] - mn[1]) * .12][:, 2].mean() - c[2])
    k = hossz / (mx[2] - mn[2]); f = np.array([-orr, 1, -orr]) * k if orr > 0 else np.array([1, 1, 1]) * k      # az orr −Z felé (180°-os forgatás, ha kell)
    off = np.array([c[0], mn[1] + (mx[1] - mn[1]) * y_kozep, c[2]])
    G = {}; ex = {}
    for m, t in T:
        s = szerep.get(m, 'body'); P = (t - off) * f
        if orr > 0: P = P[:, ::1]      # a 180°-os forgatás megtartja a körüljárást
        if s == 'rotor':   # a forgó részeket a játék rajzolja: csak a helyüket és a sugarukat jegyezzük fel
            # összefüggő darabok: a legnagyobb kiterjedésű a főrotor (az agy a súlypontja), a farok végén lévő kicsi a farokrotor
            par = {}; key = lambda p: tuple(np.round(p, 3))
            def find(a):
                while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
                return a
            for tri in P:
                ks = [key(q) for q in tri]
                for q in ks[1:]: par[find(q)] = find(ks[0])
            comp = {}
            for tri in P: comp.setdefault(find(key(tri[0])), []).append(tri)
            K = sorted((np.array(v).reshape(-1, 3) for v in comp.values()), key=lambda Q: -(Q[:, 0].max() - Q[:, 0].min()) - (Q[:, 2].max() - Q[:, 2].min()))
            for Q in K: print('   rotor-darab', len(Q) // 3, np.round(Q.min(0), 2), np.round(Q.max(0), 2))
            F = K[0]; hub = [(F[:, 0].min() + F[:, 0].max()) / 2 * 0, float(F[:, 1].max()), float(np.median(F[np.abs(F[:, 0]) < .25][:, 2]))]
            ex['rotor'] = [round(v, 3) for v in hub]; ex['rotorR'] = round(float(np.hypot(F[:, 0], F[:, 2] - hub[2]).max()), 3)
            far = [Q for Q in K[1:] if Q[:, 2].mean() > 2]
            if far: Q = max(far, key=lambda Q: Q[:, 2].mean()); ex['tail'] = [round(float(v), 3) for v in (Q.min(0) + Q.max(0)) / 2]; ex['tailR'] = round(float(max(Q[:, 1].max() - Q[:, 1].min(), Q[:, 2].max() - Q[:, 2].min()) / 2), 3)
            continue
        cen = P.mean(1); C = np.array([fest(s, m, p) for p in cen]) if s != 'glass' else np.tile(hexc(0x0e2430), (len(P), 1))
        d = G.setdefault(s if s == 'glass' else 'body', {'P': [], 'C': []}); d['P'].append(P.reshape(-1, 3)); d['C'].append(np.repeat(C, 3, axis=0))
    o = Out(); root = {'name': 'gep', 'children': []}; o.j['nodes'].append(root); o.j['scenes'][0]['nodes'] = [0]
    for s in sorted(G):
        P = np.vstack(G[s]['P']); C = np.vstack(G[s]['C']); o.j['nodes'].append({'name': s, 'mesh': o.mesh(P, np.arange(len(P)), C, s)}); root['children'].append(len(o.j['nodes']) - 1)
    A = np.vstack([np.vstack(d['P']) for d in G.values()]); ex.update({'min': [round(float(v), 3) for v in A.min(0)], 'max': [round(float(v), 3) for v in A.max(0)]}); root['extras'] = ex
    print(os.path.basename(out), o.save(out) // 1024, 'KB', ex, {s: len(np.vstack(d['P'])) // 3 for s, d in G.items()})

if __name__ == '__main__':
    # utasszállító: fehér törzs, zöld has, sárga vezérsík és hajtóművek (a forrás anyagai: .010 törzs, .026 alsó sáv, .013 kiemelés, .011 ablak)
    gep(f'{SRC}/Commercial Airplane.glb', f'{OUT}/utasszallito.glb', 70.7, {'Material.011': 'glass', 'Material.026': 'has', 'Material.013': 'jel'},
        lambda s, m, p: ZOLD if s == 'has' else SARGA if s == 'jel' else FEHER, y_kozep=.38)
    # vadászgép: szürke, sárga orrsáv helyett zöld élek, sötét orrkúp
    gep(f'{SRC}/Military Airplane.glb', f'{OUT}/vadasz.glb', 14.1, {'Window': 'glass', 'WingSide': 'jel', '_orr': 'uveg'},
        lambda s, m, p: SARGA if s == 'jel' else SOTET if p[2] < -5.6 else hexc(0x8c959c) if p[1] > -.15 else hexc(0xa3abb1), y_kozep=.3)
    # helikopter: sárga test, zöld has, a rotorokat a játék rajzolja
    gep(f'{SRC}/heli_kazuma_cc0.glb', f'{OUT}/helikopter.glb', 10.9, {'Material.004': 'glass', 'Material.002': 'rotor', 'Material.003': 'jel'},
        lambda s, m, p: ZOLD if s == 'jel' or p[1] < -.55 else SARGA, heli=True, y_kozep=.42)
