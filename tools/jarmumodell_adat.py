#!/usr/bin/env python3
"""A játékokba másolt járműmodellek (GLB) méreteiből JS-táblázat: python3 tools/jarmumodell_adat.py <mappa> <kimenet.js>"""
import sys, os, json, struct
mappa, ki = sys.argv[1], sys.argv[2]; T = {}
for f in sorted(os.listdir(mappa)):
    if not f.endswith('.glb'): continue
    b = open(os.path.join(mappa, f), 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l])
    ex = j['nodes'][0].get('extras', {}); T[f[:-4]] = {k: ex[k] for k in ('hossz', 'szel', 'mag', 'eleje', 'vege', 'tengelyek', 'kerekek', 'tengelytav', 'nyomtav', 'kerekR', 'torol') if k in ex}
open(ki, 'w').write('/* a járműmodellek (modell/…/*.glb) mért adatai – a tools/jarmumodell_adat.py készíti, kézzel ne írd át */\nexport const MERET = ' + json.dumps(T, separators=(',', ':'), ensure_ascii=False) + ';\n')
print(len(T), 'modell →', ki)
