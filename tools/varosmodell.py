#!/usr/bin/env python3
import json,base64,struct,numpy as np
CT={5120:('b',1),5121:('B',1),5122:('h',2),5123:('H',2),5125:('I',4),5126:('f',4)}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read()
    if b[:4]==b'glTF':
        l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); o=20+l; bufs=[]
        if o<len(b): l2=struct.unpack('<I',b[o:o+4])[0]; bufs=[b[o+8:o+8+l2]]
        return j,bufs
    j=json.loads(b); return j,[base64.b64decode(x['uri'].split(',',1)[1]) for x in j['buffers']]
def acc(j,bufs,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; f,s=CT[a['componentType']]; n=NC[a['type']]
    off=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride',0); raw=bufs[bv['buffer']]
    if st and st!=s*n:
        out=np.zeros((a['count'],n),dtype=np.dtype(f))
        for k in range(a['count']): out[k]=np.frombuffer(raw,dtype=np.dtype('<'+f),count=n,offset=off+k*st)
        return out
    return np.frombuffer(raw,dtype=np.dtype('<'+f),count=a['count']*n,offset=off).reshape(a['count'],n).copy()
def image(j,bufs,i):
    im=j['images'][i]
    if 'uri' in im: return base64.b64decode(im['uri'].split(',',1)[1])
    bv=j['bufferViews'][im['bufferView']]; o=bv.get('byteOffset',0); return bufs[bv['buffer']][o:o+bv['byteLength']]

# --- Locsoló Város: a letöltött CC0-modellek átalakítása a játék formátumára ---
#  - karakterek: fegyverhálók nélkül, textúra helyett csúcsszín (alfa = szerep: bőr, felső, nadrág, haj, sapka, cipő)
#  - járművek: egységes felépítés (paint/rest/glass/hl/tl/[sb/sr] + w0..w3 kerék), orr −Z, talp y=0
import sys, json, struct, io, os, copy, math
from PIL import Image

# Használat: python3 tools/varosmodell.py [kimeneti mappa]   (kell hozzá: numpy, Pillow)
#   VAROS_FERFIAK, VAROS_NOK = a Quaternius „Ultimate Modular Men”, illetve „Ultimate Modular Women” mappája
#   VAROS_ZOMBI = a Quaternius „Zombie Apocalypse Kit” mappája (benne Vehicles/glTF)
#   VAROS_AUTOK = a Quaternius „LowPoly Cars” GLB-fájljainak mappája (Cop, NormalCar1, NormalCar2, SUV, Taxi)
SRC_Q = os.environ.get('VAROS_ZOMBI', 'forras/zombie-apocalypse-kit')
SRC_M = os.environ.get('VAROS_FERFIAK', 'forras/ultimate-modular-men')
SRC_W = os.environ.get('VAROS_NOK', 'forras/ultimate-modular-women')
SRC_C = os.environ.get('VAROS_AUTOK', 'forras/lowpoly-cars')
SRC_N = os.environ.get('VAROS_TERMESZET', 'forras/ultimate-stylized-nature')
SRC_K = os.environ.get('VAROS_KONV', 'forras/konvertalt')   # FBX-ből GLB-vé alakított autók: Quaternius SportsCar/SportsCar2 és az Rgsdev „Free Low Poly Vehicles Pack”
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jatekok', 'locsolovaros', 'modell')
os.makedirs(OUT, exist_ok=True)
CTR = {'b': 5120, 'B': 5121, 'h': 5122, 'H': 5123, 'I': 5125, 'f': 5126}
TY = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}

def lin(c):  # sRGB (0..255) -> lineáris 0..1
    c = np.asarray(c, dtype=np.float64) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

def srgb8(c):
    c = np.clip(np.asarray(c, dtype=np.float64), 0, 1); return np.round(np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055) * 255).astype(np.int64)

class Out:
    def __init__(s): s.bin = bytearray(); s.j = {'asset': {'version': '2.0', 'generator': 'HGWS mk.py'}, 'bufferViews': [], 'accessors': [], 'meshes': [], 'nodes': [], 'scenes': [{'nodes': []}], 'scene': 0, 'materials': [{'name': 'alap', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .8}}]}
    def view(s, data, target=None):
        while len(s.bin) % 4: s.bin.append(0)
        v = {'buffer': 0, 'byteOffset': len(s.bin), 'byteLength': len(data)}
        if target: v['target'] = target
        s.bin += data; s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, arr, target=None, norm=False, mm=False):
        arr = np.ascontiguousarray(arr); n = 1 if arr.ndim == 1 else arr.shape[1]
        a = {'bufferView': s.view(arr.astype(arr.dtype.newbyteorder('<')).tobytes(), target), 'componentType': CTR[arr.dtype.char], 'count': int(arr.shape[0]), 'type': TY[n]}
        if norm: a['normalized'] = True
        if mm: a['min'] = [float(x) for x in np.atleast_1d(arr.min(0))]; a['max'] = [float(x) for x in np.atleast_1d(arr.max(0))]
        s.j['accessors'].append(a); return len(s.j['accessors']) - 1
    def mesh(s, P, I, C=None, name=None):   # hegesztett háló normálok nélkül (lapos árnyalás a játékban); C: lineáris szín → sRGB bájt
        rows = np.round(np.asarray(P, dtype=np.float64) * 20000).astype(np.int64)
        if C is not None: rows = np.hstack([rows, srgb8(C), np.full((len(rows), 1), 255, dtype=np.int64)])
        u, inv = np.unique(rows, axis=0, return_inverse=True); t3 = inv.reshape(-1)[np.asarray(I)].reshape(-1, 3); t3 = t3[(t3[:, 0] != t3[:, 1]) & (t3[:, 1] != t3[:, 2]) & (t3[:, 0] != t3[:, 2])]
        at = {'POSITION': s.acc((u[:, :3] / 20000).astype('f'), 34962, mm=True)}
        if C is not None: at['COLOR_0'] = s.acc(u[:, 3:7].astype('B'), 34962, norm=True)
        m = {'primitives': [{'attributes': at, 'indices': s.acc(t3.reshape(-1).astype('H' if len(u) < 65536 else 'I'), 34963), 'material': 0}]}
        if name: m['name'] = name
        s.j['meshes'].append(m); return len(s.j['meshes']) - 1
    def save(s, path):
        while len(s.bin) % 4: s.bin.append(0)
        s.j['buffers'] = [{'byteLength': len(s.bin)}]
        js = json.dumps(s.j, separators=(',', ':')).encode()
        while len(js) % 4: js += b' '
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(s.bin))); f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js); f.write(struct.pack('<II', len(s.bin), 0x004E4942)); f.write(s.bin)
        return os.path.getsize(path)

def atlas_of(j, b): return np.array(Image.open(io.BytesIO(image(j, b, 0))).convert('RGB')) if j.get('images') else None
def sample(at, U):
    H, Wd = at.shape[:2]; return at[np.clip((U[:, 1] % 1 * H).astype(int), 0, H - 1), np.clip((U[:, 0] % 1 * Wd).astype(int), 0, Wd - 1)]
def hexs(col): return ['%02x%02x%02x' % tuple(int(x) for x in c) for c in col]

# ------------------------------------------------------------------ emberalakok (Quaternius – Ultimate Modular Men / Women)
# Egy alak = egy összevont, hegesztett háló normálok nélkül (lapos árnyalás a játékban), csúcsszín sRGB bájtokban, alfa = szerep × 32.
FIX, SKIN, TOP, PANTS, HAIR, HAT, SHOES = range(7)
KEEP_ANIM = ['Idle', 'Idle_Neutral', 'Idle_Gun_Pointing', 'Walk', 'Run', 'Run_Shoot', 'Death', 'HitRecieve', 'Punch_Right', 'Wave', 'Interact']
HEAD_FIX = {'Eye', 'Earrings', 'Visor', 'Black', 'Swat', 'Swat_Black', 'Red_Dark'}
def jgroup(n):
    if n in ('Head', 'Neck'): return 'H'
    if 'Foot' in n or n.startswith('PT'): return 'F'
    if 'Leg' in n: return 'L'
    if 'Arm' in n or 'Wrist' in n or any(k in n for k in ('Index', 'Middle', 'Pinky', 'Thumb', 'Ring')): return 'A'
    return 'T'

def character(src, out, anim=False, hat=(), egyben=False):
    j, b = load(src); o = Out(); uniq = {}
    def data(arr, mm=False):   # azonos tartalmú tömb csak egyszer kerül a fájlba
        k = (arr.tobytes(), arr.dtype.char, arr.shape)
        if k not in uniq: uniq[k] = o.acc(arr, mm=mm)
        return uniq[k]
    jn = [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]; prims = []
    for n in j['nodes']:
        if 'mesh' not in n or n.get('name') == 'Pistol': continue
        for pr in j['meshes'][n['mesh']]['primitives']:
            A = pr['attributes']; P = acc(j, b, A['POSITION']).astype(np.float64); J = acc(j, b, A['JOINTS_0']).astype(np.int64); Wt = acc(j, b, A['WEIGHTS_0']).astype(np.float64)
            I = acc(j, b, pr['indices'])[:, 0].astype(np.int64) if 'indices' in pr else np.arange(len(P)); m = j['materials'][pr['material']]; dom = J[np.arange(len(P)), Wt.argmax(1)]
            g = {}; 
            for k in dom: g[jgroup(jn[k])] = g.get(jgroup(jn[k]), 0) + 1
            prims.append({'P': P, 'J': J, 'W': Wt, 'I': I, 'name': m.get('name', ''), 'col': m['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1])[:3], 'g': max(g, key=g.get), 'n': len(P)})
    # szerepek: bőr és haj név szerint, a felső / nadrág / cipő testtáj szerint (tájanként a legnagyobb felület kapja a szerepet)
    for p in prims:
        nm = p['name']; p['role'] = FIX
        if nm.startswith('Skin'): p['role'] = SKIN
        elif p['g'] == 'H': p['role'] = HAT if nm in hat else FIX if nm in HEAD_FIX or (nm == 'Brown' and p['n'] <= 48) else HAIR
        elif p['g'] == 'F': p['role'] = SHOES
    for grp, role in (('T', TOP), ('A', TOP), ('L', PANTS)):
        c = [p for p in prims if p['g'] == grp and p['role'] == FIX and not (grp == 'A' and any(q['role'] == TOP for q in prims))]
        if c: max(c, key=lambda p: p['n'])['role'] = role
    if egyben:   # egyrészes ruha: az alja a felsővel együtt színeződik
        for p in prims:
            if p['role'] == PANTS: p['role'] = TOP
    # hegesztés: azonos hely + csontsúly + szín egy csúcs
    rows = []; tris = []; base = 0
    for p in prims:
        w = np.round(p['W'] / p['W'].sum(1, keepdims=True) * 255).astype(np.int64); w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1); jj = np.where(w > 0, p['J'], 0)
        c = np.tile(np.append(srgb8(p['col']), p['role'] * 32), (p['n'], 1))
        rows.append(np.hstack([np.round(p['P'] * 20000).astype(np.int64), jj, w, c])); tris.append(p['I'] + base); base += p['n']
    rows = np.vstack(rows); tris = np.concatenate(tris); u, inv = np.unique(rows, axis=0, return_inverse=True); inv = inv.reshape(-1); t3 = inv[tris].reshape(-1, 3)
    t3 = t3[(t3[:, 0] != t3[:, 1]) & (t3[:, 1] != t3[:, 2]) & (t3[:, 0] != t3[:, 2])]
    at = {'POSITION': o.acc((u[:, :3] / 20000).astype('f'), 34962, mm=True), 'JOINTS_0': o.acc(u[:, 3:7].astype('B'), 34962), 'WEIGHTS_0': o.acc(u[:, 7:11].astype('B'), 34962, norm=True), 'COLOR_0': o.acc(u[:, 11:15].astype('B'), 34962, norm=True)}
    o.j['meshes'].append({'name': 'test', 'primitives': [{'attributes': at, 'indices': o.acc(t3.reshape(-1).astype('H'), 34963), 'material': 0}]})
    first = True
    for n in j['nodes']:
        n2 = {k: copy.deepcopy(v) for k, v in n.items() if k not in ('mesh', 'skin')}
        if 'mesh' in n and n.get('name') != 'Pistol' and first: n2['mesh'] = 0; n2['skin'] = 0; n2['name'] = 'test'; first = False
        o.j['nodes'].append(n2)
    o.j['scenes'] = [{'nodes': j['scenes'][0]['nodes']}]
    sk = copy.deepcopy(j['skins'][0]); sk['inverseBindMatrices'] = o.acc(acc(j, b, sk['inverseBindMatrices']).astype('f')); o.j['skins'] = [sk]
    # animációk: a férfiaké és a nőké csoporton belül azonos, ezért csoportonként egy fájlban vannak; a nyugalmi pózzal egyező állandó sávok kimaradnak
    if anim:
        o.j['animations'] = []; REST = {'translation': [0, 0, 0], 'rotation': [0, 0, 0, 1], 'scale': [1, 1, 1]}
        for a in j['animations']:
            if a['name'] not in KEEP_ANIM: continue
            ch2 = []; sm2 = []; dur = max(float(acc(j, b, s['input']).max()) for s in a['samplers'])
            for ch in a['channels']:
                s = a['samplers'][ch['sampler']]; inp = acc(j, b, s['input'])[:, 0].astype('f'); outp = acc(j, b, s['output']).astype('f'); pth = ch['target']['path']
                if np.abs(outp - outp[0]).max() < 1e-5:
                    rest = np.array(j['nodes'][ch['target']['node']].get(pth, REST[pth]), dtype='f')
                    if min(np.abs(outp[0] - rest).max(), np.abs(outp[0] + rest).max() if pth == 'rotation' else 9) < 1e-3: continue
                    inp = np.array([0, dur], dtype='f'); outp = np.stack([outp[0], outp[0]])
                sm2.append({'input': data(inp, True), 'output': data(outp), 'interpolation': s.get('interpolation', 'LINEAR')}); ch2.append({'sampler': len(sm2) - 1, 'target': copy.deepcopy(ch['target'])})
            o.j['animations'].append({'name': a['name'], 'channels': ch2, 'samplers': sm2})
    sz = o.save(out); print(os.path.basename(out), sz // 1024, 'KB', 'csúcs', len(u), 'háromszög', len(t3), {p['name'] + '/' + p['g']: 'fix bőr felső nadrág haj sapka cipő'.split()[p['role']] for p in prims if p['role'] not in (FIX,)})

# ------------------------------------------------------------------ járművek
def node_mats(j):
    N = j['nodes']; par = {}
    for i, n in enumerate(N):
        for c in n.get('children', []): par[c] = i
    def loc(n):
        if 'matrix' in n: return np.array(n['matrix'], dtype=float).reshape(4, 4).T
        t = n.get('translation', [0, 0, 0]); q = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1]); x, y, z, w = q
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t; return M
    def world(i):
        M = loc(N[i])
        while i in par: i = par[i]; M = loc(N[i]) @ M
        return M
    return world

def vehicle(src, out, scale, paint_mats=(), paint_cols=(), glass_mats=('Windows', 'windows'), glass_cols=(), siren_split=None, zup=False):
    j, b = load(src); at = atlas_of(j, b); world = node_mats(j); scale = np.array(scale if isinstance(scale, (tuple, list)) else [scale] * 3, dtype=float)
    if paint_mats == 'auto':   # a legnagyobb felületű „body …” anyag a fényezés (a fekete és a fehér csak akkor, ha nincs más)
        cnt = {}
        for n in j['nodes']:
            if 'mesh' in n and 'wheel' not in n.get('name', '').lower():
                for pr in j['meshes'][n['mesh']]['primitives']:
                    m = j['materials'][pr.get('material', 0)].get('name', ''); cnt[m] = cnt.get(m, 0) + (j['accessors'][pr['indices']]['count'] if 'indices' in pr else 0)
        c = [m for m in cnt if m.startswith('body ') and m not in ('body black', 'body white')] or [m for m in cnt if m.startswith('body ')]; paint_mats = (max(c, key=cnt.get),)
    G = {}   # csoport -> listák
    def push(g, P, N, C, I):
        d = G.setdefault(g, {'P': [], 'N': [], 'C': [], 'I': [], 'n': 0}); d['P'].append(P); d['N'].append(N); d['C'].append(C); d['I'].append(I + d['n']); d['n'] += len(P)
    wheels = []
    for i, n in enumerate(j['nodes']):
        if 'mesh' not in n: continue
        M = world(i); R = M[:3, :3]; nm = n.get('name', '')
        for pr in j['meshes'][n['mesh']]['primitives']:
            A = pr['attributes']; P = acc(j, b, A['POSITION']).astype(float) @ R.T + M[:3, 3]; Nn = acc(j, b, A['NORMAL']).astype(float) @ np.linalg.inv(R); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
            I = acc(j, b, pr['indices'])[:, 0].astype(np.int64) if 'indices' in pr else np.arange(len(P))
            mat = j['materials'][pr.get('material', 0)]; mn = mat.get('name', ''); pbr = mat.get('pbrMetallicRoughness', {})
            if 'baseColorTexture' in pbr and 'TEXCOORD_0' in A: col8 = sample(at, acc(j, b, A['TEXCOORD_0'])); C = lin(col8); hx = hexs(col8)
            else: C = np.tile(np.array(pbr.get('baseColorFactor', [1, 1, 1, 1])[:3], dtype=float), (len(P), 1)); hx = [''] * len(P)
            if zup: P = P[:, [0, 2, 1]] * np.array([1, 1, -1])      # Z-fel forrás → Y-fel
            P = P * np.array([-1, 1, -1]) * scale
            tri = I.reshape(-1, 3)
            if 'wheel' in nm.lower():
                wheels.append((i, P, Nn, C, tri)); continue
            def grp(t):
                v = t[0]
                if mn in ('Headlights', 'headlights'): return 'hl'
                if mn in ('TailLights', 'BrakeLight', 'rear lights'): return 'sr' if siren_split and P[v, 1] > siren_split * scale[1] else 'tl'
                if mn in ('BlueLights', 'flashers siren blue'): return 'sb'
                if mn == 'flashers siren red': return 'sr'
                if mn in glass_mats or hx[v] in glass_cols: return 'glass'
                if mn in paint_mats or hx[v] in paint_cols: return 'paint'
                return 'rest'
            gs = [grp(t) for t in tri]
            for g in sorted(set(gs)):
                sel = tri[[k for k, x in enumerate(gs) if x == g]]; used, inv = np.unique(sel, return_inverse=True); push(g, P[used], Nn[used], C[used], inv.reshape(-1))
    # az orr a fényszórók felé van: ha a forrás fordítva áll, megfordítjuk (−Z legyen az orr)
    if 'hl' in G and 'tl' in G and np.concatenate(G['hl']['P'])[:, 2].mean() > np.concatenate(G['tl']['P'])[:, 2].mean():
        fl = np.array([-1, 1, -1])
        for d in G.values(): d['P'] = [P * fl for P in d['P']]
        wheels = [(ni, P * fl, Nn, C, tri) for ni, P, Nn, C, tri in wheels]
    # kerekek: a közös hátsó hálót x előjele szerint kettévágjuk
    W = []; byn = {}
    for ni, P, Nn, C, tri in wheels:   # egy csomópont több anyaga (gumi, felni) egy kerék
        d = byn.setdefault(ni, [[], [], [], [], 0]); d[0].append(P); d[1].append(Nn); d[2].append(C); d[3].append(tri + d[4]); d[4] += len(P)
    for nm, P, Nn, C, tri in [(k, np.concatenate(d[0]), np.concatenate(d[1]), np.concatenate(d[2]), np.concatenate(d[3])) for k, d in byn.items()]:
        cx = P[tri].mean(1)[:, 0]; parts = [tri] if (cx > 0).all() or (cx < 0).all() else [tri[cx < 0], tri[cx > 0]]
        for t in parts:
            used, inv = np.unique(t, return_inverse=True); W.append([P[used], Nn[used], C[used], inv.reshape(-1)])
    allP = np.concatenate([np.concatenate(d['P']) for d in G.values()] + [w[0] for w in W]); mn_, mx_ = allP.min(0), allP.max(0)
    off = np.array([(mn_[0] + mx_[0]) / 2, mn_[1], (mn_[2] + mx_[2]) / 2])
    o = Out(); root = {'name': os.path.basename(out)[:-4], 'children': []}; o.j['nodes'].append(root); o.j['scenes'][0]['nodes'] = [0]
    for g, d in G.items():
        P = np.concatenate(d['P']) - off; N = np.concatenate(d['N']); C = np.concatenate(d['C']).astype('f'); I = np.concatenate(d['I'])
        o.j['nodes'].append({'name': g, 'mesh': o.mesh(P, I, C if g == 'rest' else None, g)}); root['children'].append(len(o.j['nodes']) - 1)
    wl = []
    for k, (P, N, C, I) in enumerate(sorted(W, key=lambda w: (w[0][:, 2].mean() > 0, w[0][:, 0].mean()))):
        P = P - off; c = (P.min(0) + P.max(0)) / 2; r = float((P[:, 1].max() - P[:, 1].min()) / 2)
        o.j['nodes'].append({'name': f'w{k}', 'translation': [float(x) for x in c], 'mesh': o.mesh(P - c, I, C, f'w{k}')}); root['children'].append(len(o.j['nodes']) - 1)
        wl.append({'x': round(float(c[0]), 3), 'y': round(float(c[1]), 3), 'z': round(float(c[2]), 3), 'r': round(r, 3), 'front': bool(c[2] < 0)})
    size = (mx_ - mn_); root['extras'] = {'w': round(float(size[0]), 3), 'h': round(float(size[1]), 3), 'l': round(float(size[2]), 3), 'wheels': wl}
    sz = o.save(out); print(os.path.basename(out), sz // 1024, 'KB', root['extras']['w'], root['extras']['h'], root['extras']['l'], 'groups', {g: d['n'] for g, d in G.items()}, 'wheels', [(w['x'], w['z'], w['r']) for w in wl])

# ------------------------------------------------------------------ kisrepülő (Quaternius – Airplane Pack, SmallPlane)
# Részek anyag szerint: Body → paint (a játék fényezi), Bottom → rest (világosszürke), Windows → glass, a légcsavar külön csomópont (prop), hogy foroghasson.
def plane(src, out, scale=1.25):
    j, b = load(src); world = node_mats(j); G = {}
    for i, n in enumerate(j['nodes']):
        if 'mesh' not in n: continue
        M = world(i)
        for pr in j['meshes'][n['mesh']]['primitives']:
            P = (acc(j, b, pr['attributes']['POSITION']).astype(float) @ M[:3, :3].T + M[:3, 3]) * np.array([-1, 1, -1]) * scale     # az orr −Z felé
            I = acc(j, b, pr['indices'])[:, 0].astype(np.int64) if 'indices' in pr else np.arange(len(P))
            I = I.reshape(-1, 3)[:, [0, 1, 2]].reshape(-1)
            mn = j['materials'][pr.get('material', 0)].get('name', ''); g = {'Body': 'paint', 'Bottom': 'rest', 'Windows': 'glass'}.get(mn, 'prop')
            d = G.setdefault(g, {'P': [], 'I': [], 'n': 0}); d['P'].append(P); d['I'].append(I + d['n']); d['n'] += len(P)
    allP = np.vstack([np.vstack(d['P']) for d in G.values()]); off = np.array([0, allP[:, 1].min(), (allP[:, 2].min() + allP[:, 2].max()) / 2])
    o = Out(); root = {'name': 'gep', 'children': []}; o.j['nodes'].append(root); o.j['scenes'][0]['nodes'] = [0]; ex = {}
    for g in sorted(G):
        P = np.vstack(G[g]['P']) - off; I = np.concatenate(G[g]['I']); nd = {'name': g}
        if g == 'prop': c = (P.min(0) + P.max(0)) / 2; P = P - c; nd['translation'] = [float(x) for x in c]; ex['prop'] = [round(float(x), 3) for x in c]
        C = np.tile(np.array({'rest': [.62, .64, .66], 'prop': [.03, .03, .035], 'glass': [.02, .03, .05]}.get(g, [1, 1, 1])), (len(P), 1))
        nd['mesh'] = o.mesh(P, I, C, g); o.j['nodes'].append(nd); root['children'].append(len(o.j['nodes']) - 1)
    size = allP.max(0) - allP.min(0); ex.update({'w': round(float(size[0]), 3), 'h': round(float(size[1]), 3), 'l': round(float(size[2]), 3)}); root['extras'] = ex
    print(os.path.basename(out), o.save(out) // 1024, 'KB', ex, {g: d['n'] for g, d in G.items()})

# ------------------------------------------------------------------ fa (Quaternius – Ultimate Stylized Nature)
# A törzs csúcsszínt kap (a 20 MB-os kéregtextúra helyett), a lomb a levéltextúrát használja (zöldre színezve, 512 px).
def tree(src, tex, out, out_tex, height=7.2):
    j, b = load(src); o = Out(); root = {'name': 'fa', 'children': []}; o.j['nodes'].append(root); o.j['scenes'][0]['nodes'] = [0]; parts = {}
    for n in j['nodes']:
        if 'mesh' not in n: continue
        for pr in j['meshes'][n['mesh']]['primitives']:
            A = pr['attributes']; k = 'lomb' if 'Leaves' in j['materials'][pr['material']]['name'] else 'torzs'; d = parts.setdefault(k, {'P': [], 'N': [], 'U': [], 'I': [], 'n': 0})
            P = acc(j, b, A['POSITION']); d['P'].append(P); d['N'].append(acc(j, b, A['NORMAL'])); d['U'].append(acc(j, b, A['TEXCOORD_0'])); d['I'].append(acc(j, b, pr['indices'])[:, 0].astype(np.int64) + d['n']); d['n'] += len(P)
    allP = np.concatenate([np.concatenate(d['P']) for d in parts.values()]); s = height / (allP[:, 1].max() - allP[:, 1].min()); tr = np.concatenate(parts['torzs']['P']); c = np.array([tr[tr[:, 1] < .3][:, 0].mean(), allP[:, 1].min(), tr[tr[:, 1] < .3][:, 2].mean()])
    for k, d in parts.items():
        P = ((np.concatenate(d['P']) - c) * s).astype('f'); N = np.concatenate(d['N']).astype('f'); I = np.concatenate(d['I'])
        at = {'POSITION': o.acc(P, 34962, mm=True), 'NORMAL': o.acc(N, 34962)}
        if k == 'lomb': at['TEXCOORD_0'] = o.acc(np.concatenate(d['U']).astype('f'), 34962)
        else: at['COLOR_0'] = o.acc(np.tile(np.array([[92, 66, 46, 255]], dtype='B'), (len(P), 1)) , 34962, norm=True)
        o.j['meshes'].append({'name': k, 'primitives': [{'attributes': at, 'indices': o.acc(I.astype('H' if len(P) < 65536 else 'I'), 34963), 'material': 0}]}); o.j['nodes'].append({'name': k, 'mesh': len(o.j['meshes']) - 1}); root['children'].append(len(o.j['nodes']) - 1)
    im = np.asarray(Image.open(tex).convert('RGBA').resize((512, 512), Image.LANCZOS)).astype(np.float64); lum = (im[..., :3] * [.3, .59, .11]).sum(-1, keepdims=True) / 255
    rgb = np.clip(lum * 1.55 * np.array([92, 150, 62]), 0, 255); Image.fromarray(np.dstack([rgb, im[..., 3:]]).astype('uint8'), 'RGBA').save(out_tex, optimize=True)
    print(os.path.basename(out), o.save(out) // 1024, 'KB', {k: d['n'] for k, d in parts.items()}, os.path.basename(out_tex), os.path.getsize(out_tex) // 1024, 'KB')

if __name__ == '__main__':
    plane(os.environ.get('VAROS_REPULO', 'forras/quaternius-airplane/SmallPlane.glb'), f'{OUT}/kisgep.glb')
    tree(f'{SRC_N}/glTF/MapleTree_1.gltf', f'{SRC_N}/Textures/MapleTree_Leaves.png', f'{OUT}/fa.glb', f'{OUT}/lomb.png')
    M, Wn = SRC_M, SRC_W
    for src, name, an, hat, *egy in [(f'{M}/Worker.gltf', 'munkas', True, ('Worker_Yellow',)), (f'{M}/Individual Characters/glTF/Casual_2.gltf', 'laza', False, ()), (f'{M}/Individual Characters/glTF/Casual_Hoodie.gltf', 'kapucnis', False, ()),
            (f'{M}/Individual Characters/glTF/Suit.gltf', 'oltonyos', False, ()), (f'{M}/Individual Characters/glTF/Swat.gltf', 'kommandos', False, ()), (f'{M}/Individual Characters/glTF/Farmer.gltf', 'gazda', False, ('Beige', 'Red')),
            (f'{M}/Individual Characters/glTF/Beach.gltf', 'strandolo', False, ()), (f'{M}/Individual Characters/glTF/Punk.gltf', 'punk', False, ()),
            (f'{Wn}/Individual Characters/glTF/Worker.gltf', 'munkasno', True, ('Worker_Yellow',)), (f'{Wn}/Individual Characters/glTF/Casual.gltf', 'lazano', False, ()), (f'{Wn}/Individual Characters/glTF/Formal.gltf', 'ruhasno', False, (), True),
            (f'{Wn}/Individual Characters/glTF/Suit.gltf', 'kosztumosno', False, ()), (f'{Wn}/Individual Characters/glTF/Punk.gltf', 'punkno', False, ())]:
        character(src, f'{OUT}/{name}.glb', an, hat, bool(egy))
    PM = ('Blue', 'White', 'Yellow', 'LightBlue', 'Orange')
    vehicle(f'{SRC_C}/NormalCar1.glb', f'{OUT}/szedan.glb', 1.0, paint_mats=PM)
    vehicle(f'{SRC_C}/NormalCar2.glb', f'{OUT}/kisauto.glb', 1.08, paint_mats=PM)
    vehicle(f'{SRC_C}/SUV.glb', f'{OUT}/kombi.glb', 1.0, paint_mats=PM)
    vehicle(f'{SRC_C}/Taxi.glb', f'{OUT}/taxi.glb', 1.0, paint_mats=PM)
    vehicle(f'{SRC_C}/Cop.glb', f'{OUT}/jaror.glb', 1.15, paint_mats=PM, siren_split=1.0)
    vehicle(f'{SRC_Q}/Vehicles/glTF/Vehicle_Sports.gltf', f'{OUT}/sport.glb', .8, paint_cols=('daa700',), glass_cols=('353535',))
    vehicle(f'{SRC_Q}/Vehicles/glTF/Vehicle_Pickup.gltf', f'{OUT}/platos.glb', .9, paint_cols=('4e8aac',), glass_cols=('444444',))
    vehicle(f'{SRC_Q}/Vehicles/glTF/Vehicle_Truck.gltf', f'{OUT}/furgon.glb', .8, paint_cols=('939e3e', '757a6a'), glass_cols=('2a2929',))
    # FBX-ből a three.js FBXLoader + GLTFExporter párosával GLB-vé alakított források (a modellek centiméterben vannak, és szélesek: x irányban kicsit keskenyítünk)
    K = SRC_K; S = (.0068, .008, .008)
    vehicle(f'{K}/Q_SportsCar.glb', f'{OUT}/sport2.glb', .0105, paint_mats=PM, zup=True)
    vehicle(f'{K}/Q_SportsCar2.glb', f'{OUT}/sport3.glb', .0105, paint_mats=PM, zup=True)
    for src, name, sc, pm in [('Sedan', 'szedan2', S, 'auto'), ('Hatchback', 'ferdehatu', S, 'auto'), ('SUV', 'terepjaro', S, 'auto'), ('Sports', 'kupe', S, 'auto'), ('Muscle', 'izomauto', S, 'auto'), ('Muscle_2', 'izomauto2', S, ('body dark blue',)),
            ('Roadster', 'kabrio', S, 'auto'), ('Limousine', 'limuzin', S, ('body black',)), ('Pickup', 'platos2', S, 'auto'), ('Van', 'kisbusz', S, 'auto'), ('Ambulance', 'mento', (.0072, .0085, .0085), ('body white',)),
            ('Police_SUV', 'jaror2', S, ('body white',)), ('Bus', 'busz', (.0066, .008, .008), 'auto'), ('Truck', 'teherauto', (.0078, .0098, .0115), 'auto'), ('Firetruck', 'tuzolto', (.0074, .0082, .0082), 'auto'), ('Monster_Truck', 'oriaskereku', (.0072, .008, .008), 'auto')]:
        vehicle(f'{K}/{src}.glb', f'{OUT}/{name}.glb', sc, paint_mats=pm)
