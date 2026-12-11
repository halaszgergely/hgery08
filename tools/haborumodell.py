#!/usr/bin/env python3
"""A Locsolóháború modellkészlete: glTF/GLB források → jatekok/locsolohaboru/modell/keszlet.bin

A játék saját, textúra nélküli megjelenítője csúcsszínes háromszögeket rajzol, ezért itt
  - a textúra / anyagszín csúcsszínné válik,
  - a csontvázas modellek mozgása képkockánként „bele van sütve” a csúcsokba (a játék két kocka között átúsztat),
  - minden háló indexelt, 16 bites kvantált koordinátákkal kerül egyetlen fájlba.

Fájl: [u32 fejléchossz][JSON fejléc][adat]. Hálónként: poz int16[kocka·nv·3], szín uint8[nv·4] (rgb + színezhetőség), index uint16/uint32[ni].

Források (mind CC0, lásd jatekok/locsolohaboru/modell/LICENC.md), környezeti változóval:
  HABORU_JAM   a series-ai/jam-ready-assets tükör gyökere (Kenney Blaster / Nature / Survival Kit, Quaternius Ultimate Monsters)
Az emberalakok a Locsoló Város már átalakított modelljeiből jönnek (jatekok/locsolovaros/modell).
"""
import os, sys, json, struct, base64, io, math
import numpy as np
from PIL import Image

ITT = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(ITT)
JAM = os.environ.get('HABORU_JAM', '/home/claude/modellek/jam')
LV = os.path.join(REPO, 'jatekok/locsolovaros/modell')
KI = os.path.join(REPO, 'jatekok/locsolohaboru/modell/keszlet.bin')
BLASTER = JAM + '/kenney-blaster-kit/3D/space-scifi/Models/GLB format/'
NATURE = JAM + '/kenney-nature-kit/3D/nature/Models/GLTF format/'
SURV = JAM + '/kenney-survival-kit/3D/nature/Models/GLB format/'
MONSTER = JAM + '/quaternius-ultimate-monsters/3D/monster/'
RACING = JAM + '/kenney-racing-kit/3D/vehicles-racing/Models/GLTF format/'

# ---------------------------------------------------------------- glTF olvasás
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

class G:
    def __init__(s, p):
        raw = open(p, 'rb').read(); s.dir = os.path.dirname(p); s.bin = None
        if raw[:4] == b'glTF':
            l = struct.unpack('<I', raw[12:16])[0]; s.j = json.loads(raw[20:20 + l]); o = 20 + l
            if o < len(raw): l2 = struct.unpack('<I', raw[o:o + 4])[0]; s.bin = raw[o + 8:o + 8 + l2]
        else: s.j = json.loads(raw)
        s.bufs = []
        for b in s.j.get('buffers', []):
            u = b.get('uri')
            s.bufs.append(s.bin if u is None else base64.b64decode(u.split(',', 1)[1]) if u.startswith('data:') else open(os.path.join(s.dir, u), 'rb').read())
    def view(s, i):
        v = s.j['bufferViews'][i]; o = v.get('byteOffset', 0); return s.bufs[v['buffer']][o:o + v['byteLength']], v.get('byteStride')
    def acc(s, i):
        a = s.j['accessors'][i]; data, stride = s.view(a['bufferView']); dt = CT[a['componentType']]; n = NC[a['type']]; o = a.get('byteOffset', 0); isz = np.dtype(dt).itemsize * n
        if stride and stride != isz: arr = np.stack([np.frombuffer(data, dt, n, o + k * stride) for k in range(a['count'])])
        else: arr = np.frombuffer(data, dt, a['count'] * n, o).reshape(a['count'], n)
        arr = arr.astype(np.float32) if dt != np.float32 and a.get('normalized') else arr
        if a.get('normalized'): arr = arr / {5121: 255., 5123: 65535., 5120: 127., 5122: 32767.}[a['componentType']]
        return arr
    def image(s, i):
        im = s.j['images'][i]
        if 'bufferView' in im: return Image.open(io.BytesIO(s.view(im['bufferView'])[0])).convert('RGB')
        u = im['uri']; return Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1])) if u.startswith('data:') else os.path.join(s.dir, u.replace('%20', ' '))).convert('RGB')

def trs(n):
    if 'matrix' in n: return np.array(n['matrix'], np.float64).reshape(4, 4).T
    return compose(n.get('translation', [0, 0, 0]), n.get('rotation', [0, 0, 0, 1]), n.get('scale', [1, 1, 1]))
def compose(t, q, sc):
    x, y, z, w = q; m = np.eye(4)
    m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(sc)[None, :]
    m[:3, 3] = t; return m
s2l = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

def world_mats(g, local):
    W = [None] * len(g.j['nodes'])
    def walk(i, P):
        W[i] = P @ local[i]
        for c in g.j['nodes'][i].get('children', []): walk(c, W[i])
    for r in g.j['scenes'][g.j.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    return W

def prim_color(g, p, nv):
    """a primitív csúcsszíne lineáris térben: anyagszín × textúra × COLOR_0"""
    col = np.ones((nv, 3)); alpha = np.zeros(nv)
    m = g.j['materials'][p['material']] if 'material' in p else {}; pbr = m.get('pbrMetallicRoughness', {})
    col *= np.array(pbr.get('baseColorFactor', [1, 1, 1, 1])[:3])
    if 'baseColorTexture' in pbr and 'TEXCOORD_0' in p['attributes']:
        im = np.asarray(g.image(g.j['textures'][pbr['baseColorTexture']['index']]['source'])) / 255.; uv = g.acc(p['attributes']['TEXCOORD_0']).astype(np.float64) % 1.0
        px = np.clip((uv[:, 0] * im.shape[1]).astype(int), 0, im.shape[1] - 1); py = np.clip((uv[:, 1] * im.shape[0]).astype(int), 0, im.shape[0] - 1); col *= s2l(im[py, px])
    if 'COLOR_0' in p['attributes']:
        c = g.acc(p['attributes']['COLOR_0']).astype(np.float64); col *= s2l(c[:, :3]) if g.j['accessors'][p['attributes']['COLOR_0']]['componentType'] != 5126 else c[:, :3]
        if c.shape[1] > 3: alpha = c[:, 3]
    return col, alpha, m.get('name', '')

def static_mesh(path):
    """álló modell: minden háló a csomópontok transzformációjával, egy csúcshalmazban"""
    g = G(path); W = world_mats(g, [trs(n) for n in g.j['nodes']]); P, C, I, MN = [], [], [], []; base = 0
    for ni, n in enumerate(g.j['nodes']):
        if 'mesh' not in n or W[ni] is None: continue
        for p in g.j['meshes'][n['mesh']]['primitives']:
            v = g.acc(p['attributes']['POSITION']).astype(np.float64); v = v @ W[ni][:3, :3].T + W[ni][:3, 3]
            idx = g.acc(p['indices']).reshape(-1).astype(np.int64) if 'indices' in p else np.arange(len(v))
            if np.linalg.det(W[ni][:3, :3]) < 0: idx = idx.reshape(-1, 3)[:, ::-1].reshape(-1)
            col, _, mn = prim_color(g, p, len(v)); P.append(v); C.append(col); I.append(idx + base); MN += [mn] * len(v); base += len(v)
    return np.concatenate(P), np.concatenate(C), np.concatenate(I), MN

def sample_anim(g, clip, t):
    """a csomópontok helyi mátrixai a klip t időpontjában (lineáris közelítéssel)"""
    nodes = g.j['nodes']; T = [n.get('translation', [0, 0, 0]) for n in nodes]; R = [n.get('rotation', [0, 0, 0, 1]) for n in nodes]; S = [n.get('scale', [1, 1, 1]) for n in nodes]
    T, R, S = [list(map(np.array, x)) for x in (T, R, S)]
    for ch in clip['channels']:
        sm = clip['samplers'][ch['sampler']]; ti = g.acc(sm['input']).reshape(-1); out = g.acc(sm['output']).astype(np.float64); n = ch['target']['node']; path = ch['target']['path']
        if sm.get('interpolation') == 'CUBICSPLINE': out = out[1::3]
        k = int(np.clip(np.searchsorted(ti, t, 'right') - 1, 0, len(ti) - 1)); k2 = min(k + 1, len(ti) - 1); f = 0 if k2 == k or sm.get('interpolation') == 'STEP' else float((t - ti[k]) / max(1e-9, ti[k2] - ti[k])); f = min(1, max(0, f))
        a, b = out[k], out[k2]
        if path == 'rotation':
            if np.dot(a, b) < 0: b = -b
            v = a + (b - a) * f; R[n] = v / np.linalg.norm(v)
        elif path == 'translation': T[n] = a + (b - a) * f
        elif path == 'scale': S[n] = a + (b - a) * f
    return [trs(nodes[i]) if 'matrix' in nodes[i] else compose(T[i], R[i], S[i]) for i in range(len(nodes))]

def skinned_frames(mesh_path, clips, anim_path=None):
    """csontvázas modell: a megadott klipek képkockái a csúcsokba sütve. clips: [(név, klipnév, kockaszám, ismétlődik)]"""
    g = G(mesh_path); ga = G(anim_path) if anim_path else g
    name2node = {n.get('name'): i for i, n in enumerate(g.j['nodes'])}
    prims = []
    for ni, n in enumerate(g.j['nodes']):
        if 'mesh' in n and 'skin' in n:
            for p in g.j['meshes'][n['mesh']]['primitives']: prims.append((n['skin'], p))
    V, C, A, I, J, Wt, SK = [], [], [], [], [], [], []; base = 0
    for sk, p in prims:
        v = g.acc(p['attributes']['POSITION']).astype(np.float64); col, al, _ = prim_color(g, p, len(v)); idx = g.acc(p['indices']).reshape(-1).astype(np.int64)
        V.append(v); C.append(col); A.append(al); I.append(idx + base); J.append(g.acc(p['attributes']['JOINTS_0']).astype(np.int64)); w = g.acc(p['attributes']['WEIGHTS_0']).astype(np.float64); Wt.append(w / np.maximum(1e-9, w.sum(1, keepdims=True))); SK += [sk] * len(v); base += len(v)
    V, C, A, I, J, Wt, SK = np.concatenate(V), np.concatenate(C), np.concatenate(A), np.concatenate(I), np.concatenate(J), np.concatenate(Wt), np.array(SK)
    skins = g.j['skins']; IBM = [g.acc(s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(np.float64) for s in skins]
    frames, index, joints = [], {}, {}
    def pose(local):
        Wm = world_mats(g, local); out = np.zeros_like(V); Vh = np.concatenate([V, np.ones((len(V), 1))], 1)
        for si, s in enumerate(skins):
            sel = SK == si
            if not sel.any(): continue
            JM = np.stack([Wm[j] @ IBM[si][k] for k, j in enumerate(s['joints'])]); M = np.einsum('vk,vkij->vij', Wt[sel], JM[J[sel]]); out[sel] = np.einsum('vij,vj->vi', M, Vh[sel])[:, :3]
        return out, Wm
    for nev, klip, n, loop in clips:
        index[nev] = [len(frames), n, 1 if loop else 0]; joints[nev] = []
        if klip is None: o, Wm = pose([trs(x) for x in g.j['nodes']]); frames.append(o); joints[nev].append(Wm); continue
        cl = next(a for a in ga.j['animations'] if a['name'] == klip); dur = max(float(ga.acc(s['input']).max()) for s in cl['samplers'])
        if ga is not g:   # a mozgás másik fájlból jön: a csatornákat csomópontnév szerint kötjük át
            cl = dict(cl); cl['channels'] = [dict(c, target=dict(c['target'], node=name2node[ga.j['nodes'][c['target']['node']].get('name')])) for c in cl['channels'] if ga.j['nodes'][c['target']['node']].get('name') in name2node]
            class Mix:   # a mintavételező a klip gyorsítóit a mozgásfájlból, a csomópontokat a hálófájlból veszi
                j = dict(ga.j, nodes=g.j['nodes']); acc = ga.acc
            src = Mix
        else: src = g
        for k in range(n):
            t = dur * (k / n if loop else k / max(1, n - 1)); o, Wm = pose(sample_anim(src, cl, t)); frames.append(o); joints[nev].append(Wm)
    return np.stack(frames), C, A, I, index, joints, name2node

# ---------------------------------------------------------------- közös utómunka
def lum(c): return c @ np.array([.2126, .7152, .0722])
def hsv_shift(col, dh=0, ks=1, kv=1, mask=None):
    import colorsys; out = col.copy()
    for i in range(len(col)):
        if mask is not None and not mask[i]: continue
        r, g_, b = np.clip(col[i] ** (1 / 2.2), 0, 1); h, s, v = colorsys.rgb_to_hsv(r, g_, b); r, g_, b = colorsys.hsv_to_rgb((h + dh) % 1, min(1, s * ks), min(1, v * kv)); out[i] = np.array([r, g_, b]) ** 2.2
    return out
def weld(P, C, T, I):
    """azonos helyű és színű csúcsok összevonása (a normálokat a játék számolja laponként)"""
    key = np.concatenate([np.round(P[0] if P.ndim == 3 else P, 4), np.round(C, 3), T[:, None]], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    return (P[:, first] if P.ndim == 3 else P[first]), C[first], T[first], inv[I]

class Pack:
    def __init__(s): s.head = {}; s.data = bytearray()
    def add(s, name, P, C, T, I, anims=None, extra=None):
        if P.ndim == 2: P = P[None]
        P, C, T, I = weld(P, C, T, I); tri = I.reshape(-1, 3); ok = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2]); I = tri[ok].reshape(-1)
        q = float(np.abs(P).max()) / 32767 or 1; nv = P.shape[1]; srgb = np.clip(C, 0, 1) ** (1 / 2.2)   # a játék megjelenítője sRGB-ben számol, mint a kódból épített elemeknél
        while len(s.data) % 4: s.data.append(0)
        h = {'o': len(s.data), 'nv': nv, 'ni': len(I), 'f': P.shape[0], 'q': q, 'bb': [float(x) for x in (*P.reshape(-1, 3).min(0), *P.reshape(-1, 3).max(0))]}
        if anims: h['a'] = anims
        if extra: h.update(extra)
        s.data += np.round(P / q).astype('<i2').tobytes()
        while len(s.data) % 4: s.data.append(0)
        s.data += np.concatenate([np.round(srgb * 255), np.where(T > .5, 255, 0)[:, None]], 1).astype(np.uint8).tobytes()
        s.data += I.astype('<u2' if nv < 65536 else '<u4').tobytes(); s.head[name] = h
        print(f'{name:14s} {nv:6d} csúcs {len(I) // 3:6d} háromszög {P.shape[0]:3d} kocka  {[round(x, 2) for x in h["bb"]]}')
    def write(s, path):
        os.makedirs(os.path.dirname(path), exist_ok=True); hj = json.dumps(s.head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
        open(path, 'wb').write(struct.pack('<I', len(hj)) + hj + bytes(s.data)); print('→', path, (len(hj) + len(s.data) + 4) // 1024, 'kB')

def fit(P, height=None, length=None, ground=True, center=True, flip=False, axis_len=2):
    """méretre igazítás; flip: fél fordulat a függőleges tengely körül (a játékban az előre −Z)"""
    P = P.copy(); flat = P.reshape(-1, 3)
    if flip: flat[:, 0] *= -1; flat[:, 2] *= -1
    ref = flat if P.ndim == 2 else P[0]; mn, mx = ref.min(0), ref.max(0); k = height / (mx[1] - mn[1]) if height else length / (mx[axis_len] - mn[axis_len]) if length else 1
    if center: flat[:, 0] -= (mn[0] + mx[0]) / 2; flat[:, 2] -= (mn[2] + mx[2]) / 2
    if ground: flat[:, 1] -= mn[1]
    flat *= k; return flat.reshape(P.shape), k

def noveny(nev, fajl, mag):
    """Kenney Nature Kit modell a pályákhoz hangolt színekkel; a visszaadott T a lomb (zöld) csúcsait jelöli"""
    P, C, I, _ = static_mesh(NATURE + fajl + '.glb'); zold = (C[:, 1] > C[:, 0] * 1.1) & (C[:, 2] > C[:, 0] * 1.05)
    C = hsv_shift(C, dh=-.1 if 'kaktusz' not in nev else -.05, ks=.92, kv=.8, mask=zold)
    if nev.startswith('szikla') or nev == 'ko': C[~zold] = (lum(C[~zold])[:, None] ** .8) * np.array([.9, .86, .8])   # a kövek szürkésbarnák
    if nev[:2] in ('fa', 'fe', 'pa', 'to', 'ke', 'ta'): C[~zold] *= np.array([.66, .56, .5])   # a kéreg és a deszka barnább
    P, _ = fit(P, height=mag); return P, C, I, zold.astype(float)

# ---------------------------------------------------------------- a készlet
def main():
    pk = Pack()
    # --- emberalakok: célzó állás + futás (a mozgások a munkás fájljában vannak, a csontváz közös)
    ROLE_SHIRT = 2
    for nev, fajl in [('ember', 'kommandos'), ('ember2', 'kapucnis'), ('ember3', 'munkas')]:
        F, C, A, I, idx, joints, n2n = skinned_frames(f'{LV}/{fajl}.glb', [('all', 'Idle_Gun_Pointing', 1, False), ('fut', 'Run_Shoot', 8, True)], None if fajl == 'munkas' else f'{LV}/munkas.glb')
        role = np.round(A * 255 / 32).astype(int); shirt = role == ROLE_SHIRT; T = shirt.astype(float)
        if shirt.any(): l = lum(C[shirt]); C[shirt] = np.clip(l / max(1e-6, np.percentile(l, 80)), .35, 1.25)[:, None] ** (1 / 1) * np.ones(3)   # a ruha szürkeárnyalat: a játék a játékos színével szorozza
        F, k = fit(F, height=1.8, flip=True, center=False)
        hand = [[(-(Wm[n2n['Wrist.R']][0, 3]) * k, Wm[n2n['Wrist.R']][1, 3] * k, -(Wm[n2n['Wrist.R']][2, 3]) * k) for Wm in joints[a]] for a in ('all', 'fut')]
        pk.add(nev, F, C, T, I, idx, {'kez': [[round(float(x), 3) for x in h] for hh in hand for h in hh]})
    # --- kaktuszok és Szilárd (Quaternius – Ultimate Monsters)
    F, C, A, I, idx, _, _ = skinned_frames(MONSTER + 'Big/glTF/Cactoro.gltf', [('all', 'Idle', 1, False), ('fut', 'Run', 8, True), ('ut', 'Punch', 5, False)])
    F, _ = fit(F, height=2.25, flip=True, center=False); pk.add('kaktusz', F, C, np.zeros(len(C)), I, idx)
    F, C, A, I, idx, _, _ = skinned_frames(MONSTER + 'Blob/glTF/Cactoro.gltf', [('all', 'Idle', 1, False), ('fut', 'Walk', 8, True), ('ut', 'Bite_Front', 5, False)])
    zold = (C[:, 1] > C[:, 0] * 1.15) & (C[:, 1] > C[:, 2] * 1.15); C = hsv_shift(C, dh=-.2, ks=1.15, kv=1.1, mask=zold)   # a köpködő kaktusz narancsos
    F, _ = fit(F, height=1.9, flip=True, center=False); pk.add('kopkodo', F, C, np.zeros(len(C)), I, idx)
    F, C, A, I, idx, _, _ = skinned_frames(MONSTER + 'Flying/glTF/Ghost.gltf', [('all', 'Flying_Idle', 8, True), ('ut', 'Punch', 5, False)])
    feher = lum(C) > .18; sotet = ~feher
    C[sotet] = (lum(C[sotet])[:, None] * 2.2 + .012) * np.array([.62, .44, .30]); C[feher] = np.array([1., .08, .04])   # kiszáradt, sötét csuklyás alak, vörösen izzó szemmel és szájjal
    F, _ = fit(F, height=4.6, flip=True, center=False, ground=False); pk.add('szilard', F, C, feher.astype(float), I, idx)
    # --- vízfegyverek (Kenney – Blaster Kit): az egész fegyver színezhető (az Arany Locsolófej birtokosáé arany)
    for nev, fajl, hossz in [('pisztoly', 'blaster-b', .40), ('shotgun', 'blaster-q', .62), ('puska', 'blaster-e', .98), ('tomlo', 'blaster-g', .66), ('bomba', 'grenade-a', None)]:
        P, C, I, _ = static_mesh(BLASTER + fajl + '.glb')
        if hossz: P, _ = fit(P, length=hossz, ground=False, flip=False); P[:, 1] -= (P[:, 1].min() + P[:, 1].max()) / 2 - .05; P[:, 2] -= .16 * hossz   # a markolat kerül a kézbe, a cső −Z felé néz
        else: P, _ = fit(P, height=.2, ground=False); P[:, 1] -= (P[:, 1].min() + P[:, 1].max()) / 2
        pk.add(nev, P, C, np.ones(len(C)), I)
    for nev, fajl, mag in [('lada', 'crate-medium', 1.0), ('lada2', 'crate-small', .8), ('lada3', 'crate-wide', .8)]:
        P, C, I, _ = static_mesh(BLASTER + fajl + '.glb'); P, _ = fit(P, height=mag); pk.add(nev, P, C, np.zeros(len(C)), I)
    # --- növények, kövek (Kenney – Nature Kit): a kékes zöld füvesebb árnyalatot kap
    for nev, fajl, mag in [('fa1', 'tree_oak', 6.2), ('fa2', 'tree_detailed', 6.4), ('fa3', 'tree_fat', 5.6), ('fa4', 'tree_default', 6.6), ('fenyo', 'tree_pineRoundC', 7), ('palma', 'tree_palmTall', 6),
                           ('bokor', 'plant_bushLarge', 1.1), ('bokor2', 'plant_bushDetailed', 1.0), ('fu', 'grass_large', .55), ('virag1', 'flower_redA', .55), ('virag2', 'flower_yellowA', .5), ('virag3', 'flower_purpleA', .5),
                           ('szikla', 'rock_largeA', 1.1), ('szikla2', 'rock_largeB', 1.6), ('szikla3', 'rock_tallB', 3.2), ('ko', 'rock_smallA', .45), ('kaktuszfa', 'cactus_tall', 3.1), ('kaktuszfa2', 'cactus_short', 2.0),
                           ('farakas', 'log_stack', .9), ('tonk', 'stump_round', .55), ('cserep', 'pot_large', .7), ('kerites', 'fence_planks', 1.1), ('gomba', 'mushroom_redGroup', .45), ('tabla', 'sign', 1.3), ('tok', 'crop_pumpkin', .5), ('sator', 'tent_detailedOpen', 2.2)]:
        P, C, I, T = noveny(nev, fajl, mag); pk.add(nev, P, C, T, I)
    # --- telepi kellékek (Kenney – Survival Kit)
    for nev, fajl, mag in [('hordo', 'barrel', 1.15), ('doboz', 'box', .8), ('doboz2', 'box-large', 1.1), ('vodor', 'bucket', .45), ('satu', 'workbench', 1.0), ('deszka', 'resource-planks', .4)]:
        P, C, I, _ = static_mesh(SURV + fajl + '.glb'); P, _ = fit(P, height=mag); pk.add(nev, P, C, np.zeros(len(C)), I)
    pk.write(KI)
    # --- a HGWS Rally tájkészlete: ugyanazok a növények és kövek (a lomb színezhető: havas, őszi, sivatagi pályákhoz), plusz pályaszéli kellékek (Kenney – Racing Kit)
    rp = Pack()
    for nev, fajl, mag in [('fa1', 'tree_oak', 7.5), ('fa2', 'tree_detailed', 8), ('fa3', 'tree_fat', 7), ('fa4', 'tree_default', 8.5), ('fenyo', 'tree_pineRoundC', 10), ('fenyo2', 'tree_pineTallA_detailed', 12), ('palma', 'tree_palmTall', 7), ('bokor', 'plant_bushLarge', 1.3), ('bokor2', 'plant_bushDetailed', 1.1),
                           ('szikla', 'rock_largeA', 1.4), ('szikla2', 'rock_largeB', 2.2), ('szikla3', 'rock_tallB', 4.5), ('ko', 'rock_smallA', .5), ('kaktuszfa', 'cactus_tall', 3.4), ('farakas', 'log_stack', 1.1), ('kerites', 'fence_planks', 1.1), ('sator', 'tent_detailedOpen', 2.4)]:
        P, C, I, T = noveny(nev, fajl, mag); rp.add(nev, P, C, T, I)
    for nev, fajl, mag in [('kapu', 'overheadRoundColored', 6.5), ('zaszlo', 'flagCheckers', 4.2), ('korlat', 'barrierRed', 1.0), ('korlat2', 'barrierWhite', 1.0), ('lelato', 'grandStand', 5), ('nezosator', 'tentClosed', 3.4), ('torony', 'bannerTowerRed', 7.5), ('boja', 'pylon', .75), ('plakat', 'billboard', 5.5)]:
        P, C, I, _ = static_mesh(RACING + fajl + '.glb'); P, _ = fit(P, height=mag); rp.add(nev, P, C, np.zeros(len(C)), I)
    rp.write(os.path.join(REPO, 'jatekok/rally/modell/taj.bin'))

if __name__ == '__main__': main()
