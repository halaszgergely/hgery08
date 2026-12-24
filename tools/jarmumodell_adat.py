#!/usr/bin/env python3
"""A játékokba másolt járműmodellek (GLB) méreteiből JS-táblázat: python3 tools/jarmumodell_adat.py <mappa> <kimenet.js>"""
import sys, os, json, struct
import numpy as np
mappa, ki = sys.argv[1], sys.argv[2]; T = {}   # több mappa vesszővel: a későbbi felülírja a korábbit
def fulke(j, B, ex):
    """a vezető szeme a karosszéria tetővonalából: a tető eleje (ahol a felülnézeti magasság eléri a tetőt) mögött, a tető alatt, bal oldalt"""
    n = next((n for n in j['nodes'] if n.get('name') == 'test'), None)
    if not n: return None
    P = []
    for pr in j['meshes'][n['mesh']]['primitives']:
        a = j['accessors'][pr['attributes']['POSITION']]; bv = j['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        P.append(np.frombuffer(B, dtype='<f4', count=a['count'] * 3, offset=o).reshape(-1, 3))
    P = np.concatenate(P); z0, z1 = P[:, 2].min(), P[:, 2].max(); L = z1 - z0; H = P[:, 1].max()
    nb = max(20, int(L / .05)); idx = np.clip(((P[:, 2] - z0) / L * nb).astype(int), 0, nb - 1); top = np.full(nb, -1.0); np.maximum.at(top, idx, P[:, 1])
    for i in range(1, nb): top[i] = top[i] if top[i] > 0 else top[i - 1]
    # a tető: a jármű első felének legmagasabb része (teherautón a fülke, buszon az egész), autón az egész
    elso = top[: nb // 2] if L > 5.5 else top; Ht = float(np.percentile(elso[elso > 0], 97)); i0 = int(np.argmax(top >= Ht - .07)); zr = z0 + i0 * L / nb
    busz = L > 9; auto = H < 2.1; ey = Ht - (.2 if auto else .32); ez = zr + (1.0 if busz else .48 if auto else .55)
    sz = P[(P[:, 2] > ez - .3) & (P[:, 2] < ez + .3) & (P[:, 1] > ey - .6) & (P[:, 1] < ey)]; W = float(np.ptp(sz[:, 0])) if len(sz) > 10 else ex.get('szel', 1.8) * .9
    return [round(-W * .22, 3), round(ey, 3), round(float(ez), 3), round(W, 3), round(float(zr), 3)]


for mp, f in [(m, f) for m in mappa.split(',') for f in sorted(os.listdir(m))]:
    if not f.endswith('.glb'): continue
    b = open(os.path.join(mp, f), 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l])
    ex = j['nodes'][0].get('extras', {}); T[f[:-4]] = {k: ex[k] for k in ('hossz', 'szel', 'mag', 'eleje', 'vege', 'tengelyek', 'kerekek', 'tengelytav', 'nyomtav', 'kerekR', 'torol', 'lampak') if k in ex}
    if ex.get('hossz', 0) > 2 and f[:-4] not in ('potkocsi', 'lajt', 'nagylajt'): T[f[:-4]]['fulke'] = fulke(j, b[20 + l + 8:], ex)
open(ki, 'w').write('/* a járműmodellek (modell/…/*.glb) mért adatai – a tools/jarmumodell_adat.py készíti, kézzel ne írd át */\nexport const MERET = ' + json.dumps(T, separators=(',', ':'), ensure_ascii=False) + ';\n')
print(len(T), 'modell →', ki)
