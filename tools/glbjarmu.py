#!/usr/bin/env python3
"""Letöltött (Sketchfab, CC BY) járműmodellek átalakítása a játékokhoz (Vízfuvar, Rally).

    python3 tools/glbjarmu.py <bemenet.glb> <kimenet.glb> [--hossz 4.1] [--fordit] [--forgat 90] [--tex 1024] [--max 120000] [--kerek-nev wheel,tire]

- a csomópontok transzformációit alkalmazza, Y fent, az orr −Z felé, a talaj y = 0
- a kerekeket megkeresi (összefüggő, közel kör alakú, a talajon álló részek), tengelyenként csoportosítja, és külön csomópontba teszi őket (k0, k1, …),
  a középpontjuk a kerék tengelye; a test egy „test” csomópont anyagonként összevont hálókkal
- a textúrákat legfeljebb --tex pixelesre kicsinyíti (JPEG, átlátszósággal PNG)
- ha túl sok a háromszög, rácsos csúcsösszevonással ritkít (--max)
- a kimenet extras-ában: hossz, szélesség, magasság, tengelytáv, nyomtáv, kerékméret, kerékhelyek
"""
import sys, json, struct, io, argparse, math
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

CT = {5120: ('i1', 1), 5121: ('u1', 1), 5122: ('i2', 2), 5123: ('u2', 2), 5125: ('u4', 4), 5126: ('f4', 4)}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def load(p):
    b = open(p, 'rb').read(); assert b[:4] == b'glTF', 'csak GLB'
    l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); o = 20 + l; bin_ = b''
    if o < len(b): l2 = struct.unpack('<I', b[o:o + 4])[0]; bin_ = b[o + 8:o + 8 + l2]
    return j, bin_
def acc(j, B, i):
    a = j['accessors'][i]; f, s = CT[a['componentType']]; n = NC[a['type']]
    if 'bufferView' not in a: return np.zeros((a['count'], n), dtype=f)
    bv = j['bufferViews'][a['bufferView']]; off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0)
    if st and st != s * n:
        raw = np.frombuffer(B, dtype=np.uint8, count=st * (a['count'] - 1) + s * n, offset=off)
        idx = (np.arange(a['count'])[:, None] * st + np.arange(s * n)[None, :]).ravel()
        out = raw[idx].view(np.dtype('<' + f)).reshape(a['count'], n).astype(np.float64 if f == 'f4' else f)
    else: out = np.frombuffer(B, dtype=np.dtype('<' + f), count=a['count'] * n, offset=off).reshape(a['count'], n).copy()
    if a.get('normalized') and f != 'f4': out = out.astype(np.float64) / {'i1': 127, 'u1': 255, 'i2': 32767, 'u2': 65535}[f]
    return out
def node_matrix(n):
    if 'matrix' in n: return np.array(n['matrix'], dtype=float).reshape(4, 4).T
    T = np.eye(4); T[:3, 3] = n.get('translation', [0, 0, 0]); x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    S = np.diag(n.get('scale', [1, 1, 1]) + [1]); M = np.eye(4); M[:3, :3] = R; return T @ M @ S
def image_bytes(j, B, i):
    im = j['images'][i]; bv = j['bufferViews'][im['bufferView']]; o = bv.get('byteOffset', 0); return B[o:o + bv['byteLength']]

def csoportosit(kerekdarab):
    kd_ = sorted(kerekdarab, key=lambda k: -k[3]); kerekek = []
    for kd in kd_:
        for kk in kerekek:
            if np.linalg.norm((kd[2] - kk['c'])[[1, 2]]) < kk['r'] * .5 and abs(kd[2][0] - kk['c'][0]) < kk['r'] * .9: kk['d'].append(kd); break
        else:
            if kd[3] > .2: kerekek.append({'c': kd[2], 'r': kd[3], 'w': kd[4], 'd': [kd]})
    kerekek = [k for k in kerekek if k['c'][1] < k['r'] * 1.7]
    if kerekek: alja = min(k['c'][1] - k['r'] for k in kerekek); kerekek = [k for k in kerekek if k['c'][1] - k['r'] < alja + max(.08, k['r'] * .35)]   # csak a talajon álló kerekek (a pótkerék nem)
    tengelyek = []
    for k in sorted(kerekek, key=lambda k: k['c'][2]):
        for t in tengelyek:
            if abs(t['z'] - k['c'][2]) < k['r'] * .6: t['k'].append(k); t['z'] = np.mean([q['c'][2] for q in t['k']]); break
        else: tengelyek.append({'z': k['c'][2], 'k': [k]})
    tengelyek = [t for t in tengelyek if any(q['c'][0] < 0 for q in t['k']) and any(q['c'][0] > 0 for q in t['k'])]
    return kerekek, tengelyek

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('be'); ap.add_argument('ki'); ap.add_argument('--hossz', type=float, default=0); ap.add_argument('--fordit', action='store_true'); ap.add_argument('--forgat', type=float, default=0)
    ap.add_argument('--tex', type=int, default=1024); ap.add_argument('--max', type=int, default=120000); ap.add_argument('--kihagy', default=''); ap.add_argument('--csak', default=''); ap.add_argument('--kerek-nev', default='wheel,tire,tyre,rim,kolo,koleso,rueda,rad_')
    ap.add_argument('--nincs-kerek', action='store_true'); ap.add_argument('--doboz', default=''); ap.add_argument('--torol', default=''); ap.add_argument('--torony', default=''); ap.add_argument('--kerekhely', default=''); ap.add_argument('--tengelyek', type=int, default=0)
    A = ap.parse_args(); j, B = load(A.be)
    kihagy = [s for s in A.kihagy.lower().split(',') if s]; csak = [s for s in A.csak.lower().split(',') if s]; knev = [s for s in A.kerek_nev.lower().split(',') if s]
    # --- bejárás: világkoordinátás primitívek
    prims = []
    def walk(ni, M, nev):
        n = j['nodes'][ni]; M = M @ node_matrix(n); nm = (nev + '/' + n.get('name', '')).lower()
        if 'mesh' in n and not any(k in nm for k in kihagy) and (not csak or any(k in nm for k in csak)):
            for pr in j['meshes'][n['mesh']]['primitives']:
                if pr.get('mode', 4) != 4: continue
                at = pr['attributes']; P = acc(j, B, at['POSITION']).astype(float); P = P @ M[:3, :3].T + M[:3, 3]
                N = acc(j, B, at['NORMAL']).astype(float) @ np.linalg.inv(M[:3, :3]) if 'NORMAL' in at else None
                if N is not None: N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
                UV = acc(j, B, at['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in at else None
                I = acc(j, B, pr['indices']).ravel().astype(np.int64) if 'indices' in pr else np.arange(len(P))
                if np.linalg.det(M[:3, :3]) < 0: I = I.reshape(-1, 3)[:, ::-1].ravel()
                prims.append({'P': P, 'N': N, 'UV': UV, 'I': I.reshape(-1, 3), 'm': pr.get('material', -1), 'nev': nm})
        for c in n.get('children', []): walk(c, M, nm)
    sc = j['scenes'][j.get('scene', 0)]
    for r in sc['nodes']: walk(r, np.eye(4), '')
    if A.doboz:   # csak a dobozba eső háromszögek (eredeti koordináták): x1,x2,y1,y2,z1,z2
        d = [float(v) for v in A.doboz.split(',')]
        for p in prims:
            C = p['P'][p['I']].mean(1); m = (C[:, 0] >= d[0]) & (C[:, 0] <= d[1]) & (C[:, 1] >= d[2]) & (C[:, 1] <= d[3]) & (C[:, 2] >= d[4]) & (C[:, 2] <= d[5]); p['I'] = p['I'][m]
        prims = [p for p in prims if len(p['I'])]
        for p in prims:   # csak a megmaradt csúcsok (különben a határoló doboz a teljes jelenet marad)
            u, inv = np.unique(p['I'], return_inverse=True); p['P'] = p['P'][u]; p['I'] = inv.reshape(-1, 3)
            if p['N'] is not None: p['N'] = p['N'][u]
            if p['UV'] is not None: p['UV'] = p['UV'][u]
    allP = np.concatenate([p['P'] for p in prims]); mn, mx = allP.min(0), allP.max(0); ext = mx - mn
    # --- tájolás: Y fent (ha a Z a legkisebb kiterjedés és a Y nagy, Z-fel forrás), a hossz a Z tengelyen
    R = np.eye(3)
    if ext[2] < ext[1] * .7 and ext[1] > ext[0] * .9: R = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]) @ R   # Z-fel → Y-fel
    e2 = np.abs(R) @ ext
    if e2[0] > e2[2]: R = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]]) @ R   # hossz az X-en → Z-re
    if A.forgat: a = math.radians(A.forgat); R = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]) @ R
    if A.fordit: R = np.diag([-1, 1, -1]) @ R
    for p in prims:
        p['P'] = p['P'] @ R.T
        if p['N'] is not None: p['N'] = p['N'] @ R.T
    allP = np.concatenate([p['P'] for p in prims]); mn, mx = allP.min(0), allP.max(0)
    s = A.hossz / (mx[2] - mn[2]) if A.hossz else 1.0
    c0 = np.array([(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2])
    for p in prims: p['P'] = (p['P'] - c0) * s
    L = (mx[2] - mn[2]) * s; H = (mx[1] - mn[1]) * s; W = (mx[0] - mn[0]) * s; L0 = L
    # --- kerekek: összefüggő részek, kör alakú oldalnézet, a talaj közelében
    kerekdarab = []   # (prim index, háromszög-maszk, középpont, sugár, szélesség)
    darabok = []      # minden összefüggő rész: (pi, maszk, lo, hi)
    if not A.nincs_kerek:
        for pi, p in enumerate(prims):
            P, T = p['P'], p['I']; q = np.round(P / 1e-4).astype(np.int64); _, weld = np.unique(q, axis=0, return_inverse=True); weld = weld.ravel()
            tw = weld[T]; n = weld.max() + 1
            rows = np.concatenate([tw[:, 0], tw[:, 1]]); cols = np.concatenate([tw[:, 1], tw[:, 2]])
            g = coo_matrix((np.ones(len(rows)), (rows, cols)), shape=(n, n)); nc, lab = connected_components(g, directed=False); tl = lab[tw[:, 0]]
            nevben = any(k in p['nev'] for k in knev)
            order = np.argsort(tl, kind='stable'); hat = np.searchsorted(tl[order], np.arange(nc + 1))
            for c in range(nc):
                idx = order[hat[c]:hat[c + 1]]
                if not len(idx): continue
                m = np.zeros(len(T), bool); m[idx] = True
                V = P[np.unique(T[idx])]; lo, hi = V.min(0), V.max(0); d = hi - lo; darabok.append((pi, m, lo, hi))
                if d[1] < .18 or d[1] > 2.4: continue
                kerekszeru = abs(d[1] - d[2]) / max(d[1], d[2]) < .18 and d[0] < d[1] * .9 and lo[1] < d[1] * .25 + .05
                if kerekszeru or (nevben and lo[1] < .2 and d[1] > .25): kerekdarab.append((pi, m, (lo + hi) / 2, d[1] / 2, d[0]))
        # második kör: kis darabokból összerakott kerekek (blokkos, alacsony poligonú modellek)
        if len(csoportosit(kerekdarab)[1]) < 2:
            kis = [i for i, (pi, m, lo, hi) in enumerate(darabok) if (hi - lo).max() < 1.3 and lo[1] < 1.6 and hi[1] < 2.6]
            par = list(range(len(darabok)))
            def gy(i):
                while par[i] != i: par[i] = par[par[i]]; i = par[i]
                return i
            eps = .015 * max(1.0, L0)
            K = np.array([[*darabok[i][2], *darabok[i][3]] for i in kis]) if kis else np.zeros((0, 6))
            for a_, i in enumerate(kis):
                if not len(K): break
                o = (K[:, 0] <= K[a_, 3] + eps) & (K[:, 3] >= K[a_, 0] - eps) & (K[:, 1] <= K[a_, 4] + eps) & (K[:, 4] >= K[a_, 1] - eps) & (K[:, 2] <= K[a_, 5] + eps) & (K[:, 5] >= K[a_, 2] - eps)
                for b_ in np.nonzero(o)[0]: ra, rb = gy(i), gy(kis[b_]); par[ra] = rb
            csop = {}
            for i in kis: csop.setdefault(gy(i), []).append(i)
            for tag in csop.values():
                lo = np.min([darabok[i][2] for i in tag], 0); hi = np.max([darabok[i][3] for i in tag], 0); d = hi - lo
                if d[1] < .25 or d[1] > 2.4 or abs(d[1] - d[2]) / max(d[1], d[2]) > .2 or d[0] > d[1] * .9 or lo[1] > d[1] * .3 + .05: continue
                for i in tag: pi, m, _, _ = darabok[i]; kerekdarab.append((pi, m, (lo + hi) / 2, d[1] / 2 if i == tag[0] else d[1] / 2 * .99, d[0]))
    kerekek, tengelyek = csoportosit(kerekdarab)
    talaj = min([q['c'][1] - q['r'] for t in tengelyek for q in t['k']], default=0.0)
    for p in prims: p['P'][:, 1] -= talaj
    for t in tengelyek:
        for q in t['k']: q['c'] = q['c'] - np.array([0, talaj, 0])
    kezi = [float(v) for v in A.kerekhely.split(',')] if A.kerekhely and not tengelyek else None   # első z, hátsó z (a doboz közepétől, orr −z), nyomtáv, sugár
    if kezi:
        allP = np.concatenate([p['P'] for p in prims]); talaj = allP[:, 1].min()
        for p in prims: p['P'][:, 1] -= talaj
    zf = tengelyek[0]['z'] if tengelyek else (kezi[0] if kezi else -L / 3); zh = np.mean([t['z'] for t in tengelyek[1:]]) if len(tengelyek) > 1 else (kezi[1] if kezi else L / 3)
    dz = (zf + zh) / 2
    for p in prims: p['P'][:, 2] -= dz
    for t in tengelyek:
        t['z'] -= dz
        for q in t['k']: q['c'] = q['c'] - np.array([0, 0, dz])
    # --- kimenet: test anyagonként + kerekek
    used_mask = {}
    for ti, t in enumerate(tengelyek):
        for q in t['k']:
            for kd in q['d']: used_mask.setdefault(kd[0], np.zeros(len(prims[kd[0]]['I']), bool)); used_mask[kd[0]] |= kd[1]
    out = {'asset': {'version': '2.0', 'generator': 'hgws glbjarmu'}, 'scenes': [{'nodes': [0]}], 'scene': 0, 'nodes': [{'name': 'jarmu', 'children': []}], 'meshes': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'accessors': [], 'bufferViews': [], 'buffers': []}
    BIN = bytearray()
    def view(data, target=None):
        while len(BIN) % 4: BIN.append(0)
        o = len(BIN); BIN.extend(data); v = {'buffer': 0, 'byteOffset': o, 'byteLength': len(data)}
        if target: v['target'] = target
        out['bufferViews'].append(v); return len(out['bufferViews']) - 1
    def accessor(arr, typ, ct, target=None, minmax=False):
        a = {'bufferView': view(arr.tobytes(), target), 'componentType': ct, 'count': len(arr), 'type': typ}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        out['accessors'].append(a); return len(out['accessors']) - 1
    texmap = {}; HASZNALT = set()
    def tex(ti):
        if ti in texmap: return texmap[ti]
        src = j['textures'][ti].get('source')
        if src is None: texmap[ti] = None; return None
        im = Image.open(io.BytesIO(image_bytes(j, B, src))); alpha = im.mode in ('RGBA', 'LA', 'P') and im.convert('RGBA').getextrema()[3][0] < 250
        im = im.convert('RGBA' if alpha else 'RGB'); k = min(1, A.tex / max(im.size))
        if k < 1: im = im.resize((max(1, int(im.size[0] * k)), max(1, int(im.size[1] * k))), Image.LANCZOS)
        bb = io.BytesIO(); im.save(bb, 'PNG' if alpha else 'JPEG', **({} if alpha else {'quality': 84}))
        out['images'].append({'bufferView': view(bb.getvalue()), 'mimeType': 'image/png' if alpha else 'image/jpeg'}); out['textures'].append({'source': len(out['images']) - 1, 'sampler': 0}); texmap[ti] = len(out['textures']) - 1; return texmap[ti]
    matmap = {}
    def mat(mi):
        if mi in matmap: return matmap[mi]
        if mi < 0: out['materials'].append({'pbrMetallicRoughness': {'baseColorFactor': [.6, .6, .6, 1], 'metallicFactor': 0, 'roughnessFactor': .7}})
        else:
            m = j['materials'][mi]; pb = dict(m.get('pbrMetallicRoughness', {})); nm = {'name': m.get('name', ''), 'pbrMetallicRoughness': {}}
            for k in ('baseColorFactor', 'metallicFactor', 'roughnessFactor'):
                if k in pb: nm['pbrMetallicRoughness'][k] = pb[k]
            def ti(o):
                r = {'index': tex(o['index'])}
                if 'KHR_texture_transform' in o.get('extensions', {}): r['extensions'] = {'KHR_texture_transform': o['extensions']['KHR_texture_transform']}; HASZNALT.add('KHR_texture_transform')
                if 'scale' in o: r['scale'] = o['scale']
                return r
            for k in ('baseColorTexture', 'metallicRoughnessTexture'):
                if k in pb and tex(pb[k]['index']) is not None: nm['pbrMetallicRoughness'][k] = ti(pb[k])
            for k in ('normalTexture', 'emissiveTexture', 'occlusionTexture'):
                if k in m and tex(m[k]['index']) is not None: nm[k] = ti(m[k])
            for k in ('emissiveFactor', 'alphaMode', 'alphaCutoff', 'doubleSided'):
                if k in m: nm[k] = m[k]
            ext = m.get('extensions', {})
            if 'KHR_materials_pbrSpecularGlossiness' in ext:   # régi exportok: a diffúz szín a fő szín
                sg = ext['KHR_materials_pbrSpecularGlossiness']; nm['pbrMetallicRoughness']['baseColorFactor'] = sg.get('diffuseFactor', [1, 1, 1, 1]); nm['pbrMetallicRoughness']['metallicFactor'] = 0; nm['pbrMetallicRoughness']['roughnessFactor'] = 1 - sg.get('glossinessFactor', .5)
                if 'diffuseTexture' in sg and tex(sg['diffuseTexture']['index']) is not None: nm['pbrMetallicRoughness']['baseColorTexture'] = {'index': tex(sg['diffuseTexture']['index'])}
            out['materials'].append(nm)
        matmap[mi] = len(out['materials']) - 1; return matmap[mi]
    def mesh_from(parts, ritkit=1.0):
        # parts: lista (prim, tri-maszk); anyagonként összevonva
        by = {}
        for p, m in parts:
            if not m.any(): continue
            by.setdefault(p['m'], []).append((p, m))
        prs = []
        for mi, lst in by.items():
            Ps, Ns, Us, Is, off = [], [], [], [], 0; vanUV = all(p['UV'] is not None for p, _ in lst)
            for p, m in lst:
                T = p['I'][m]; u, inv = np.unique(T, return_inverse=True); P = p['P'][u]
                N = p['N'][u] if p['N'] is not None else None
                if N is None:   # lapnormálok
                    N = np.zeros_like(P); TT = inv.reshape(-1, 3); fn = np.cross(P[TT[:, 1]] - P[TT[:, 0]], P[TT[:, 2]] - P[TT[:, 0]])
                    for k in range(3): np.add.at(N, TT[:, k], fn)
                    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
                Ps.append(P); Ns.append(N); Us.append(p['UV'][u] if vanUV else None); Is.append(inv.reshape(-1, 3) + off); off += len(P)
            P = np.concatenate(Ps).astype('f4'); N = np.concatenate(Ns).astype('f4'); I = np.concatenate(Is)
            UV = np.concatenate(Us).astype('f4') if vanUV else None
            if ritkit < 1 and len(I) > 200:   # rácsos csúcsösszevonás: a cellaméretet felezéssel keressük, hogy a háromszögszám a célhoz közel legyen
                cel = max(12, int(len(I) * ritkit))
                def osszevon(cell):
                    key = np.floor(P / cell).astype(np.int64); _, rep, inv2 = np.unique(key, axis=0, return_index=True, return_inverse=True); inv2 = inv2.ravel()
                    I2 = inv2[I]; ok = (I2[:, 0] != I2[:, 1]) & (I2[:, 1] != I2[:, 2]) & (I2[:, 0] != I2[:, 2]); I2 = I2[ok]
                    return rep, I2
                lo_, hi_ = 1e-4, float(np.ptp(P, axis=0).max()) / 3 + 1e-3; best = None
                for _ in range(22):
                    mid = (lo_ * hi_) ** .5; rep, I2 = osszevon(mid)
                    if len(I2) > cel: lo_ = mid
                    else: hi_ = mid; best = (rep, I2)
                    if best and abs(len(best[1]) - cel) < cel * .08: break
                if best and len(best[1]) >= 4: rep, I2 = best; P, N, I = P[rep], N[rep], I2; UV = UV[rep] if UV is not None else None
            at = {'POSITION': accessor(P, 'VEC3', 5126, 34962, True), 'NORMAL': accessor(N, 'VEC3', 5126, 34962)}
            if UV is not None: at['TEXCOORD_0'] = accessor(UV, 'VEC2', 5126, 34962)
            idx = I.astype('u4' if len(P) > 65535 else 'u2').ravel(); prs.append({'attributes': at, 'indices': accessor(idx, 'SCALAR', 5125 if len(P) > 65535 else 5123, 34963), 'material': mat(mi)})
        if not prs: return None
        out['meshes'].append({'primitives': prs}); return len(out['meshes']) - 1
    ossz = sum(len(p['I']) for p in prims); ritkit = min(1.0, A.max / max(1, ossz))
    def torolt(p):   # rakfelület levágása (kész koordinátákban: z1,z2,y1 → a z1..z2 sávban y1 fölött)
        if not A.torol: return np.zeros(len(p['I']), bool)
        z1, z2, y1 = [float(v) for v in A.torol.split(',')]; C = p['P'][p['I']].mean(1); return (C[:, 2] > z1) & (C[:, 2] < z2) & (C[:, 1] > y1)
    def toronyba(p):   # lövegtorony: a z1..z2 sávban y0 fölötti háromszögek külön, forgatható csomópontba (forgáspont: px, y0, pz)
        if not A.torony: return np.zeros(len(p['I']), bool)
        y0, z1, z2, px, pz = [float(v) for v in A.torony.split(',')]; C = p['P'][p['I']].mean(1); return (C[:, 1] > y0) & (C[:, 2] > z1) & (C[:, 2] < z2)
    test = [(p, ~used_mask.get(i, np.zeros(len(p['I']), bool)) & ~torolt(p) & ~toronyba(p)) for i, p in enumerate(prims)]
    mi = mesh_from(test, ritkit)
    if mi is not None: out['nodes'].append({'name': 'test', 'mesh': mi}); out['nodes'][0]['children'].append(len(out['nodes']) - 1)
    if A.torony:
        y0, z1, z2, px, pz = [float(v) for v in A.torony.split(',')]; piv = np.array([px, y0, pz]); tp = []
        for i, p in enumerate(prims):
            m = toronyba(p) & ~used_mask.get(i, np.zeros(len(p['I']), bool))
            if m.any(): q = dict(p); q['P'] = p['P'] - piv; tp.append((q, m))
        mi = mesh_from(tp, ritkit)
        if mi is not None: out['nodes'].append({'name': 'torony', 'mesh': mi, 'translation': [float(v) for v in piv]}); out['nodes'][0]['children'].append(len(out['nodes']) - 1)
    kl = []
    for ti, t in enumerate(tengelyek):
        for q in sorted(t['k'], key=lambda q: q['c'][0]):
            c = q['c'].copy(); parts = []
            for kd in q['d']:
                p = prims[kd[0]]; pp = dict(p); pp['P'] = p['P'] - c; parts.append((pp, kd[1]))
            mi = mesh_from(parts, min(1.0, ritkit * 1.5))
            if mi is None: continue
            out['nodes'].append({'name': 'k%d' % len(kl), 'mesh': mi, 'translation': [float(x) for x in c]}); out['nodes'][0]['children'].append(len(out['nodes']) - 1)
            kl.append({'x': round(float(c[0]), 3), 'y': round(float(c[1]), 3), 'z': round(float(c[2]), 3), 'r': round(float(q['r']), 3), 'w': round(float(q['w']), 3), 't': ti})
    if kezi:   # a kerekek a testbe vannak sütve: csak a helyüket adjuk meg (a játék rak rájuk kereket)
        for ti, z in enumerate([kezi[0] - dz, kezi[1] - dz]):
            for x in (-kezi[2] / 2, kezi[2] / 2): kl.append({'x': round(x, 3), 'y': round(kezi[3], 3), 'z': round(z, 3), 'r': round(kezi[3], 3), 'w': round(kezi[3] * .7, 3), 't': ti, 'csak': 1})
        tengelyek = [{'z': kezi[0] - dz, 'k': []}, {'z': kezi[1] - dz, 'k': []}]
    allP = np.concatenate([p['P'][p['I'][m].ravel()] for p, m in test if m.any()] + [p['P'][p['I'][used_mask[i]].ravel()] for i, p in enumerate(prims) if i in used_mask]); mn, mx = allP.min(0), allP.max(0)
    ex = {'hossz': round(float(mx[2] - mn[2]), 3), 'szel': round(float(mx[0] - mn[0]), 3), 'mag': round(float(mx[1] - mn[1]), 3), 'eleje': round(float(mn[2]), 3), 'vege': round(float(mx[2]), 3),
          'tengelyek': [round(float(t['z']), 3) for t in tengelyek], 'kerekek': kl, **({'torol': [float(v) for v in A.torol.split(',')]} if A.torol else {})}
    if len(tengelyek) >= 2: ex['tengelytav'] = round(float(np.mean([t['z'] for t in tengelyek[1:]]) - tengelyek[0]['z']), 3)
    if kl: ex['nyomtav'] = round(float(np.mean([abs(k['x']) for k in kl if k['t'] == 0]) * 2), 3); ex['kerekR'] = round(float(np.mean([k['r'] for k in kl])), 3)
    out['nodes'][0]['extras'] = ex
    if HASZNALT: out['extensionsUsed'] = sorted(HASZNALT)
    for k in ('textures', 'images', 'samplers', 'materials'):
        if not out[k]: del out[k]
    while len(BIN) % 4: BIN.append(0)
    out['buffers'] = [{'byteLength': len(BIN)}]
    js = json.dumps(out, separators=(',', ':')).encode();
    while len(js) % 4: js += b' '
    with open(A.ki, 'wb') as f:
        f.write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(BIN))); f.write(struct.pack('<I', len(js)) + b'JSON' + js); f.write(struct.pack('<I', len(BIN)) + b'BIN\x00' + bytes(BIN))
    print(json.dumps({'ki': A.ki, 'kB': (len(js) + len(BIN)) // 1024, 'haromszog': ossz, 'ritkit': round(ritkit, 2), 'tengelyek': len(tengelyek), 'kerekek': len(kl), **{k: v for k, v in ex.items() if k != 'kerekek'}}, ensure_ascii=False))

if __name__ == '__main__': main()
