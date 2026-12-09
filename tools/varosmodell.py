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
#   VAROS_ZOMBI = a Quaternius „Zombie Apocalypse Kit” mappája (benne Characters/glTF, Vehicles/glTF)
#   VAROS_AUTOK = a Quaternius „LowPoly Cars” GLB-fájljainak mappája (Cop, NormalCar1, NormalCar2, SUV, Taxi)
SRC_Q = os.environ.get('VAROS_ZOMBI', 'forras/zombie-apocalypse-kit')
SRC_C = os.environ.get('VAROS_AUTOK', 'forras/lowpoly-cars')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jatekok', 'locsolovaros', 'modell')
os.makedirs(OUT, exist_ok=True)
CTR = {'b': 5120, 'B': 5121, 'h': 5122, 'H': 5123, 'I': 5125, 'f': 5126}
TY = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}

def lin(c):  # sRGB (0..255) -> lineáris 0..1
    c = np.asarray(c, dtype=np.float64) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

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
    def mesh(s, P, N, I, extra=None, name=None):
        at = {'POSITION': s.acc(P.astype('f'), 34962, mm=True), 'NORMAL': s.acc(N.astype('f'), 34962)}
        for k, (v, norm) in (extra or {}).items(): at[k] = s.acc(v, 34962, norm=norm)
        I = I.astype('H' if len(P) < 65536 else 'I')
        m = {'primitives': [{'attributes': at, 'indices': s.acc(I, 34963), 'material': 0}]}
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

# ------------------------------------------------------------------ karakterek
FIX, SKIN, TOP, PANTS, HAIR, HAT, SHOES = range(7)
ROLES = {
    'Matt': {'7c4e26': SKIN, 'af6c1c': TOP, '312515': HAIR, '4e694b': PANTS, '466469': PANTS, '2a2927': {'LEG': SHOES}},
    'Sam': {'4c3a21': HAIR, '7c4e26': SKIN, '504c43': TOP, '2a2927': {'TORSO': PANTS, 'LEG': PANTS}, 'ac741d': HAT, 'af6c1c': PANTS, '333333': {'LEG': SHOES}, '923c12': TOP},
    'Shaun': {'c09264': SKIN, '923c12': HAIR, '466469': {'HEAD': HAT, 'LEG': PANTS, 'TORSO': PANTS}, '4e694b': TOP, 'b5b999': TOP, '5f4009': {'LEG': SHOES}, '946529': SHOES},
    'Lis': {'c09264': SKIN, '225385': HAIR, 'bd8e30': TOP, '466469': PANTS, 'b5b999': PANTS, 'b2b2b2': SHOES, '632125': SHOES},
}
KEEP_ANIM = ['Idle', 'Idle_Gun', 'Walk', 'Walk_Gun', 'Run', 'Run_Gun', 'Jump_Idle', 'Jump_Land', 'Death', 'HitReact', 'Punch', 'Wave', 'Yes', 'No', 'Duck']
WEAPONS = {'Axe', 'Guitar', 'Knife', 'Pistol', 'Rifle', 'Shotgun', 'SMG', 'Spear', 'WoodenBat_Barbed', 'WoodenBat_Saw', 'Revolver'}
def jgroup(n):
    if n in ('Head', 'Neck'): return 'HEAD'
    if 'Leg' in n or 'Foot' in n: return 'LEG'
    if 'Arm' in n or any(k in n for k in ('Index', 'Middle', 'Pinky', 'Thumb', 'Hand')): return 'ARM'
    return 'TORSO'

def character(name, anim=False):
    j, b = load(f'{SRC_Q}/Characters/glTF/Characters_{name}.gltf'); at = atlas_of(j, b); o = Out(); cache = {}; uniq = {}
    def data(arr, mm=False):   # azonos tartalmú tömb csak egyszer kerül a fájlba
        k = (arr.tobytes(), arr.dtype.char, arr.shape)
        if k not in uniq: uniq[k] = o.acc(arr, mm=mm)
        return uniq[k]
    def cp(i, target=None):
        if i not in cache:
            a = j['accessors'][i]; arr = acc(j, b, i); cache[i] = o.acc(arr if arr.shape[1] > 1 else arr[:, 0], target, norm=a.get('normalized', False), mm=('min' in a))
        return cache[i]
    jn = [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]; rules = ROLES[name]; mm = {}
    for i, n in enumerate(j['nodes']):
        n2 = {k: copy.deepcopy(v) for k, v in n.items() if k not in ('mesh',)}
        if 'mesh' in n and n.get('name') not in WEAPONS:
            m = j['meshes'][n['mesh']]; prs = []
            for pr in m['primitives']:
                A = pr['attributes']; U = acc(j, b, A['TEXCOORD_0']); col = sample(at, U); hx = hexs(col); n_ = len(U); rgba = np.ones((n_, 4), dtype='f'); rgba[:, :3] = lin(col)
                if 'JOINTS_0' in A:
                    J = acc(j, b, A['JOINTS_0']); Wt = acc(j, b, A['WEIGHTS_0']); dom = J[np.arange(n_), Wt.argmax(1)]
                    for k in range(n_):
                        r = rules.get(hx[k], FIX)
                        if isinstance(r, dict): r = r.get(jgroup(jn[dom[k]]), FIX)
                        rgba[k, 3] = r / 8
                else: rgba[:, 3] = 0
                at2 = {'POSITION': cp(A['POSITION'], 34962), 'NORMAL': cp(A['NORMAL'], 34962), 'COLOR_0': o.acc(rgba, 34962)}
                for k in ('JOINTS_0', 'WEIGHTS_0'):
                    if k in A: at2[k] = cp(A[k], 34962)
                prs.append({'attributes': at2, 'indices': cp(pr['indices'], 34963), 'material': 0})
            o.j['meshes'].append({'name': m.get('name', n.get('name')), 'primitives': prs}); n2['mesh'] = len(o.j['meshes']) - 1
        elif 'skin' in n2 and 'mesh' not in n: n2.pop('skin')
        o.j['nodes'].append(n2)
    o.j['scenes'] = [{'nodes': j['scenes'][0]['nodes']}]
    sk = copy.deepcopy(j['skins'][0]); sk['inverseBindMatrices'] = cp(sk['inverseBindMatrices']); o.j['skins'] = [sk]
    # animációk: mind a négy alak csontváza és mozgása azonos, ezért csak egy fájlban tároljuk; a nyugalmi pózzal egyező állandó sávok kimaradnak
    if anim:
        o.j['animations'] = []; REST = {'translation': [0, 0, 0], 'rotation': [0, 0, 0, 1], 'scale': [1, 1, 1]}
        for a in j['animations']:
            if a['name'] not in KEEP_ANIM: continue
            ch2 = []; sm2 = []; dur = max(float(acc(j, b, s['input']).max()) for s in a['samplers'])
            for ch in a['channels']:
                s = a['samplers'][ch['sampler']]; inp = acc(j, b, s['input'])[:, 0].astype('f'); out = acc(j, b, s['output']).astype('f'); p = ch['target']['path']
                if np.abs(out - out[0]).max() < 1e-5:
                    rest = np.array(j['nodes'][ch['target']['node']].get(p, REST[p]), dtype='f')
                    if min(np.abs(out[0] - rest).max(), np.abs(out[0] + rest).max() if p == 'rotation' else 9) < 1e-3: continue
                    inp = np.array([0, dur], dtype='f'); out = np.stack([out[0], out[0]])
                sm2.append({'input': data(inp, True), 'output': data(out), 'interpolation': s.get('interpolation', 'LINEAR')}); ch2.append({'sampler': len(sm2) - 1, 'target': copy.deepcopy(ch['target'])})
            o.j['animations'].append({'name': a['name'], 'channels': ch2, 'samplers': sm2})
    return o.save(f'{OUT}/{name.lower()}.glb')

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

def vehicle(src, out, scale, paint_mats=(), paint_cols=(), glass_mats=('Windows',), glass_cols=(), siren_split=None, length=None):
    j, b = load(src); at = atlas_of(j, b); world = node_mats(j)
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
            P = P * np.array([-1, 1, -1]) * scale; Nn = Nn * np.array([-1, 1, -1])      # orr: −Z
            tri = I.reshape(-1, 3)
            if 'wheel' in nm.lower():
                wheels.append((i, P, Nn, C, tri)); continue
            def grp(t):
                v = t[0]
                if mn in ('Headlights',): return 'hl'
                if mn in ('TailLights', 'BrakeLight'): return 'sr' if siren_split and P[v, 1] > siren_split * scale else 'tl'
                if mn == 'BlueLights': return 'sb'
                if mn in glass_mats or hx[v] in glass_cols: return 'glass'
                if mn in paint_mats or hx[v] in paint_cols: return 'paint'
                return 'rest'
            gs = [grp(t) for t in tri]
            for g in sorted(set(gs)):
                sel = tri[[k for k, x in enumerate(gs) if x == g]]; used, inv = np.unique(sel, return_inverse=True); push(g, P[used], Nn[used], C[used], inv.reshape(-1))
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
        ex = {'COLOR_0': (C, False)} if g in ('rest',) else None
        o.j['nodes'].append({'name': g, 'mesh': o.mesh(P, N, I, ex, g)}); root['children'].append(len(o.j['nodes']) - 1)
    wl = []
    for k, (P, N, C, I) in enumerate(sorted(W, key=lambda w: (w[0][:, 2].mean() > 0, w[0][:, 0].mean()))):
        P = P - off; c = (P.min(0) + P.max(0)) / 2; r = float((P[:, 1].max() - P[:, 1].min()) / 2)
        o.j['nodes'].append({'name': f'w{k}', 'translation': [float(x) for x in c], 'mesh': o.mesh(P - c, N, I, {'COLOR_0': (C.astype('f'), False)}, f'w{k}')}); root['children'].append(len(o.j['nodes']) - 1)
        wl.append({'x': round(float(c[0]), 3), 'y': round(float(c[1]), 3), 'z': round(float(c[2]), 3), 'r': round(r, 3), 'front': bool(c[2] < 0)})
    size = (mx_ - mn_); root['extras'] = {'w': round(float(size[0]), 3), 'h': round(float(size[1]), 3), 'l': round(float(size[2]), 3), 'wheels': wl}
    sz = o.save(out); print(os.path.basename(out), sz // 1024, 'KB', root['extras']['w'], root['extras']['h'], root['extras']['l'], 'groups', {g: d['n'] for g, d in G.items()}, 'wheels', [(w['x'], w['z'], w['r']) for w in wl])

if __name__ == '__main__':
    for c in ['Matt', 'Sam', 'Shaun', 'Lis']: print(c, character(c, c == 'Shaun') // 1024, 'KB')
    PM = ('Blue', 'White', 'Yellow', 'LightBlue')
    vehicle(f'{SRC_C}/NormalCar1.glb', f'{OUT}/szedan.glb', 1.0, paint_mats=PM)
    vehicle(f'{SRC_C}/NormalCar2.glb', f'{OUT}/kisauto.glb', 1.08, paint_mats=PM)
    vehicle(f'{SRC_C}/SUV.glb', f'{OUT}/kombi.glb', 1.0, paint_mats=PM)
    vehicle(f'{SRC_C}/Taxi.glb', f'{OUT}/taxi.glb', 1.0, paint_mats=PM)
    vehicle(f'{SRC_C}/Cop.glb', f'{OUT}/jaror.glb', 1.15, paint_mats=PM, siren_split=1.0)
    vehicle(f'{SRC_Q}/Vehicles/glTF/Vehicle_Sports.gltf', f'{OUT}/sport.glb', .8, paint_cols=('daa700',), glass_cols=('353535',))
    vehicle(f'{SRC_Q}/Vehicles/glTF/Vehicle_Pickup.gltf', f'{OUT}/platos.glb', .9, paint_cols=('4e8aac',), glass_cols=('444444',))
    vehicle(f'{SRC_Q}/Vehicles/glTF/Vehicle_Truck.gltf', f'{OUT}/furgon.glb', .8, paint_cols=('939e3e', '757a6a'), glass_cols=('2a2929',))
