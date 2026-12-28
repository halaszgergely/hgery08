"""A Hydra catgirl-karakterének összerakása két CC0-s VRoid-mintamodellből (madjin/vrm-samples: vroid/beta).
   Alap: HairSample_Female (test, fehér ruha, macskafül) + Sendagaya_Shino hosszú haja, vízkék színekkel.
   Használat: python3 tools/hydra/karakter.py MODELLMAPPA KIMENET.vrm"""
import sys, io, struct, copy, math, os
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__)); from glb import load, save
SRC, OUT = sys.argv[1], sys.argv[2]
A, ab = load(SRC + '/HairSample_Female.vrm'); S, sb = load(SRC + '/Sendagaya_Shino.vrm')
CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or n * dt.itemsize
    if st == n * dt.itemsize: return np.frombuffer(bytes(b[o:o + a['count'] * st]), dt).reshape(a['count'], n)
    return np.stack([np.frombuffer(bytes(b[o + k * st:o + k * st + n * dt.itemsize]), dt) for k in range(a['count'])])
def img(j, b, i):
    v = j['bufferViews'][j['images'][i]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(bytes(b[o:o + v['byteLength']])))
out = bytearray(); BV, AC = [], []
def view(d):
    out.extend(b'\0' * (-len(out) % 4)); BV.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d)}); out.extend(d); return len(BV) - 1
def put(x, typ, ct=None):
    x = np.ascontiguousarray(x); ct = ct or {'f4': 5126, 'u2': 5123, 'u4': 5125, 'u1': 5121}[x.dtype.str[1:]]; a = {'bufferView': view(x.tobytes()), 'componentType': ct, 'count': len(x), 'type': typ}
    if typ == 'VEC3': a['min'] = x.min(0).tolist(); a['max'] = x.max(0).tolist()
    AC.append(a); return len(AC) - 1
TY = lambda j, i: j['accessors'][i]['type']

# ---------- csontok: Shino hajcsontjai az új fej alá ----------
def wpos(j):
    P = {}
    def go(i, p): q = p + np.array(j['nodes'][i].get('translation', [0, 0, 0])); P[i] = q; [go(c, q) for c in j['nodes'][i].get('children', [])]
    for r in j['scenes'][0]['nodes']: go(r, np.zeros(3))
    return P
nid = lambda j, n: next(i for i, x in enumerate(j['nodes']) if x.get('name') == n)
aH, sH = nid(A, 'J_Bip_C_Head'), nid(S, 'J_Bip_C_Head'); d = wpos(A)[aH] - wpos(S)[sH]
mapN = {}
def masol(i):
    n = copy.deepcopy(S['nodes'][i]); ch = n.pop('children', []); A['nodes'].append(n); k = len(A['nodes']) - 1; mapN[i] = k
    c = [masol(x) for x in ch]
    if c: n['children'] = c
    return k
for c in S['nodes'][sH]['children']:
    if S['nodes'][c]['name'].startswith('HairJoint'): A['nodes'][aH]['children'].append(masol(c))

# ---------- hálók újraírása: egy anyag = egy rajzolás, csak a használt csúcsok ----------
def ujhalo(j, b, mi, szuro=lambda k, p: True, eltol=None, jmap=None, matmap=lambda m: m):
    m = j['meshes'][mi]; cs = {}
    for k, p in enumerate(m['primitives']):
        if szuro(k, p): cs.setdefault(p['material'], []).append(acc(j, b, p['indices']).ravel().astype('u4'))
    p0 = m['primitives'][0]; uniq = np.unique(np.concatenate([x for l in cs.values() for x in l])); re = np.zeros(j['accessors'][p0['attributes']['POSITION']]['count'], 'u4'); re[uniq] = np.arange(len(uniq))
    at = {}
    for nev, i in p0['attributes'].items():
        if nev == 'TANGENT': continue
        x = acc(j, b, i)[uniq]
        if nev == 'POSITION' and eltol is not None: x = (x + eltol).astype('<f4')
        if nev == 'JOINTS_0' and jmap is not None: x = jmap[x.astype(int)].astype('<u2')
        at[nev] = put(x, TY(j, i))
    tg = [{'POSITION': put(acc(j, b, t['POSITION'])[uniq], 'VEC3')} for t in p0.get('targets', [])]
    ki = []
    for mat, l in cs.items():
        q = {'attributes': at, 'indices': put(re[np.concatenate(l)].astype('<u2' if len(uniq) < 65535 else '<u4').reshape(-1, 1), 'SCALAR'), 'material': matmap(mat), 'mode': 4}
        if tg: q['targets'] = tg
        if p0.get('extras'): q['extras'] = p0['extras']
        ki.append(q)
    r = {'name': m['name'], 'primitives': ki}
    if m.get('extras'): r['extras'] = m['extras']
    return r
# a fül: az a hat darab, ami a fülcsontokhoz (a fejtetőn, kétoldalt) tartozik
hp = A['meshes'][2]['primitives']; pos = acc(A, ab, hp[0]['attributes']['POSITION'])
FUL = [k for k, p in enumerate(hp) if k < 6]
skin = lambda j, b, i: acc(j, b, j['skins'][i]['inverseBindMatrices'])
SKA = [skin(A, ab, i) for i in range(3)]; aj = A['skins'][A['nodes'][122]['skin']]['joints']
sskin = S['skins'][S['nodes'][151]['skin']]
M0, M1, M2 = ujhalo(A, ab, 0), ujhalo(A, ab, 1), ujhalo(A, ab, 2, lambda k, p: k in FUL)
nA = len(A['materials'])
SM = {14: nA, 15: nA + 1, 16: nA + 2}
# Shino bőrének csontjai: név szerint az alapmodell csontjai, a hajcsontok a másolatok; az inverz kötés a fej eltolásával igazítva
ujj, ibm = [], []
M = S['skins'][S['nodes'][151]['skin']]; sib = acc(S, sb, M['inverseBindMatrices']).copy(); WA = wpos(A)
for k, n in enumerate(M['joints']):
    t = mapN.get(n)
    if t is None: t = next((i for i, x in enumerate(A['nodes']) if x.get('name') == S['nodes'][n]['name']), aH)
    ujj.append(t); I = np.eye(4, dtype='<f4'); I[3, :3] = -WA[t]; ibm.append(I.ravel())
used = np.unique(np.concatenate([acc(S, sb, S['meshes'][2]['primitives'][0]['attributes']['JOINTS_0'])[:].ravel()])).astype(int)
jm = np.zeros(len(ujj), int); jm[used] = np.arange(len(used))
M3 = ujhalo(S, sb, 2, eltol=d, jmap=jm, matmap=lambda m: SM[m]); M3['name'] = 'Haj'
A['meshes'] = [M0, M1, M2, M3]
for i, sk in enumerate(A['skins']): sk['inverseBindMatrices'] = put(SKA[i], 'MAT4')
A['skins'].append({'joints': [ujj[k] for k in used], 'inverseBindMatrices': put(np.array([ibm[k] for k in used], '<f4'), 'MAT4'), 'skeleton': A['skins'][2].get('skeleton', 2)})
A['nodes'].append({'name': 'Haj', 'mesh': 3, 'skin': 3, 'translation': [0, 0, 0]}); hajN = len(A['nodes']) - 1; A['scenes'][0]['nodes'].append(hajN)

# ---------- textúrák ----------
c = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def ramp(t, st): t = np.clip(t, 0, 1); xs = [s[0] for s in st]; return np.stack([np.interp(t, xs, [c(s[1])[k] for s in st]) for k in range(3)], -1)
arr = lambda im: np.asarray(im.convert('RGBA')).astype(float)
mk = lambda a: Image.fromarray(np.clip(a, 0, 255).astype('u1'), 'RGBA')
HAJ = [(0, '#8fe9ff'), (.35, '#5cc9f5'), (.7, '#3a86e0'), (1, '#3b4fc4')]
def haj(im, v0=0, v1=1, lo=.62, er=.5):   # szürke szálmintából: függőleges színátmenet, a szálak árnyékával
    a = arr(im); L = a[..., :3].mean(-1); m = L[a[..., 3] > 128]; p, q = np.percentile(m, 3), np.percentile(m, 98); t = np.clip((L - p) / max(1, q - p), 0, 1)
    y = np.linspace(v0, v1, a.shape[0])[:, None] * np.ones(a.shape[1]); a[..., :3] = ramp(y, HAJ) * (lo + (1.12 - lo) * t ** er)[..., None]; return mk(a)
def iris(im):   # tengerkék → türkiz szem
    a = arr(im); L = a[..., :3].max(-1) / 255; H = a.shape[0]; ys = np.where(a[..., 3].max(1) > 40)[0]; y = (np.arange(H) - ys[0]) / (ys[-1] - ys[0]); y = np.clip(y, 0, 1)[:, None] * np.ones(a.shape[1])
    a[..., :3] = ramp(np.clip(L * .55 + y * .5, 0, 1), [(0, '#06142e'), (.3, '#0b3a86'), (.6, '#1496e0'), (.85, '#5ff0ea'), (1, '#e6fff4')]); return mk(a)
def ruha(im):   # fehér ruha: a szoknya alján és az ujjakon hullámos, lefelé mélyülő kék
    a = arr(im); H, W = a.shape[:2]; k = H / 2048; Y, X = np.mgrid[0:H, 0:W] / k; o = a[..., :3].copy(); arny = o.mean(-1, keepdims=True) / 235
    def sav(y0, y1, mask, hull, per):
        for i, (sz, f) in enumerate([('#c9f3ff', 0), ('#7fdcf7', .28), ('#3fa9ea', .52), ('#2a62c9', .76)]):
            h = y0 + (y1 - y0) * f + hull * np.sin(X / 2048 * 2 * math.pi * per + i * 1.9) + hull * .45 * np.sin(X / 2048 * 2 * math.pi * per * 2 + i)
            al = np.clip((Y - h) / 2, 0, 1) * mask; hab = np.clip(1 - np.abs(Y - h) / 4.5, 0, 1) * mask
            o[:] = o * (1 - al[..., None]) + c(sz) * np.clip(arny, .55, 1.08) * al[..., None]; o[:] = o * (1 - hab[..., None] * .9) + 255 * hab[..., None] * .9
    sav(1430, 1975, (Y > 1090).astype(float), 26, 9)
    sav(700, 1050, ((Y < 1055) & ((X < 505) | (X > 1540))).astype(float), 16, 12)
    ov = ((Y > 1050) & (Y < 1092)).astype(float)[..., None]; o[:] = o * (1 - ov) + c('#2a62c9') * np.clip(arny, .55, 1.1) * ov
    a[..., :3] = o; return mk(a)
def test(im):   # az alapmodellben zárt, sötét kezeslábas (a ruhák saját testtextúrát adnak)
    a = arr(im); H, W = a.shape[:2]; k = H / 2048; Y, X = np.mgrid[0:H, 0:W] / k; L = a[..., :3].mean(-1, keepdims=True) / 215
    a[..., :3] = c('#24356e') * L; return mk(a)
def cipo(im): a = arr(im); L = a[..., :3].mean(-1, keepdims=True) / 235; a[..., :3] = c('#3f7fe0') * L; return mk(a)
def rozsa(im): a = arr(im); L = a[..., :3].mean(-1, keepdims=True) / 225; a[..., :3] = c('#ffb9d2') * L; return mk(a)
def fulkulso(im): return haj(im, 0, .35)
def szemold(im): a = arr(im); a[..., :3] = c('#3f8fd8') * (.6 + .4 * a[..., :3].mean(-1, keepdims=True) / 255); return mk(a)
def matrica(im, m=1): return im
FEST = {9: iris, 17: ruha, 15: test, 18: cipo, 19: fulkulso, 23: rozsa, 8: szemold}
MERET = {15: 256, 17: 256, 16: 512, 11: 1024, 12: 512, 4: 512, 0: 512}
IM, TX = [], []
def kep(im, nev, meret=None, q=90, veszt=True):
    if meret and max(im.size) > meret: im = im.resize((im.width * meret // max(im.size), im.height * meret // max(im.size)), Image.LANCZOS)
    f = io.BytesIO(); im.save(f, 'WEBP', quality=q, method=6, lossless=not veszt, exact=True); IM.append({'name': nev, 'mimeType': 'image/webp', 'bufferView': view(f.getvalue())}); TX.append({'source': len(IM) - 1, 'sampler': 0}); return len(TX) - 1
V = A['extensions']['VRM']; SV = S['extensions']['VRM']; tA, tS = {}, {}
def ta(i):
    if i not in tA: im = img(A, ab, A['textures'][i]['source']); im = FEST[i](im) if i in FEST else im; tA[i] = kep(im, A['images'][i]['name'], MERET.get(i), 88, im.width > 64)
    return tA[i]
def ts(i):
    if i not in tS:
        im = img(S, sb, S['textures'][i]['source']); im = {22: lambda x: haj(x, -.05, .5), 25: haj, 28: lambda x: x}.get(i, lambda x: x)(im); tS[i] = kep(im, 'S_' + S['images'][i]['name'], {23: 512}.get(i), 88, im.width > 64)
    return tS[i]
MP = V['materialProperties'] + [copy.deepcopy(SV['materialProperties'][k]) for k in (14, 15, 16)]; GM = A['materials'] + [copy.deepcopy(S['materials'][k]) for k in (14, 15, 16)]
def szin(mp, fo, arnyek): mp['vectorProperties']['_Color'] = fo + [1]; mp['vectorProperties']['_ShadeColor'] = arnyek + [1]
hasznalt = {p['material'] for m in A['meshes'] for p in m['primitives']}
for i, mp in enumerate(MP):
    if i in hasznalt: mp['textureProperties'] = {k: (ta if i < nA else ts)(t) for k, t in mp['textureProperties'].items()}
    n = mp['name']
    if 'HAIR' in n: szin(mp, [1, 1, 1], [.62, .66, .92]); mp['vectorProperties']['_OutlineColor'] = [.1, .18, .45, 1]; mp['vectorProperties']['_EmissionColor'] = [.16, .2, .24, 1]
    if 'CLOTH' in n: mp['vectorProperties']['_ShadeColor'] = [.72, .78, .95, 1]
    if 'FaceBrow' in n: szin(mp, [1, 1, 1], [.9, .9, 1])
    g = GM[i]; f = i if i < nA else None
    pb = g.get('pbrMetallicRoughness', {})
    for h, k in ((pb, 'baseColorTexture'), (g, 'normalTexture'), (g, 'emissiveTexture'), (g, 'occlusionTexture')):
        if k in h:
            if i in hasznalt: h[k]['index'] = (ta if i < nA else ts)(h[k]['index'])
            else: h.pop(k)
    if 'HAIR' in n: pb['baseColorFactor'] = [1, 1, 1, 1]
A['materials'] = GM; V['materialProperties'] = MP
A['images'] = IM; A['textures'] = TX; A['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]
# ---------- rugózó csontok: a régi haj (a fül kivételével) ki, Shino haja be ----------
sa = V['secondaryAnimation']; nev = lambda i: A['nodes'][i].get('name', '')
sa['boneGroups'] = [g for g in sa['boneGroups'] if g.get('comment') != 'Bust' and not any(nev(b).startswith('HairJoint') for b in g['bones'])]
for g in sa['boneGroups']: g['center'] = -1
cg = list(range(len(sa['colliderGroups'])))
for g in SV['secondaryAnimation']['boneGroups']:
    b = [mapN[x] for x in g['bones'] if x in mapN]
    if b: sa['boneGroups'].append({**g, 'bones': b, 'center': -1, 'stiffiness': .55, 'gravityPower': .06, 'dragForce': .4, 'colliderGroups': cg})
for i, n in {26: 'Ful_R', 37: 'Ful_L'}.items(): A['nodes'][i]['name'] = n
V['meta'].update(title='Hydra (HGWS)', author='HGWS – VRoid CC0-mintákból', version='1', licenseName='CC0'); V['meta'].pop('texture', None)
A['accessors'] = AC; A['bufferViews'] = BV; A['buffers'] = [{'byteLength': len(out) + (-len(out) % 4)}]
save(OUT, A, out); print(OUT, os.path.getsize(OUT) // 1024, 'KB', 'fül:', [(k, hp[k]['material']) for k in FUL], 'eltolás', d.round(3))
