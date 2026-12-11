"""HGWS Vízfuvar: a tartályos fuvarok céljai (kertek, szántóföldek, üzemek, falvak ivóvize) a Holtváros OSM-adataiból, a telephely körül 45 km-en belül.
Kimenet: jatekok/vizfuvar/adat/tcelok.json – országos méterkoordináták (x kelet, z dél). A celok.json-t (ballonos célok, telephely) nem módosítja."""
import json, struct, math, random, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KX = 111320 * math.cos(math.radians(47.2)); KY = 111190
P = lambda lon, lat: ((lon - 16) * KX, (48.65 - lat) * KY)
M = json.load(open(R + '/jatekok/vasut/taj.json'))['m']
CID = 'borsod-abauj-zemplen'; ax, sx, ay = M[CID][:3]
b = open(R + f'/jatekok/holtvaros/terkep/{CID}.bin', 'rb').read(); h = open(R + f'/jatekok/holtvaros/terkep/{CID}.haz', 'rb').read()
TXN, TYN = struct.unpack_from('<HH', b, 4)
jd = json.load(open(R + f'/jatekok/holtvaros/terkep/{CID}.json'))
C0 = P(20.7800, 48.1030); RAD = 46000
x0, x1, z0, z1 = C0[0] - RAD, C0[0] + RAD, C0[1] - RAD, C0[1] + RAD
lx0, lx1, ly0, ly1 = (x0 - ax) / sx, (x1 - ax) / sx, z0 - ay, z1 - ay
blds, roads = [], []
for tx in range(max(0, int(lx0 // 2048) - 1), min(TXN - 1, int(lx1 // 2048)) + 1):
    for ty in range(max(0, int(ly0 // 2048) - 1), min(TYN - 1, int(ly1 // 2048)) + 1):
        t = tx * TYN + ty; bx, by = tx * 2048, ty * 2048
        off, nr, pb = struct.unpack_from('<III', h, 8 + 12 * t)
        if off:
            for i in range(nr):
                xx, yy, w, d, a, hh = struct.unpack_from('<HHBBBB', h, off + i * 8)
                blds.append((ax + (bx + xx / 32) * sx, ay + by + yy / 32, hh, w * d / 4.0, w / 2, d / 2))
            o = off + nr * 8; end = o + pb
            while o < end:
                xx, yy, n, hh = struct.unpack_from('<HHBB', h, o); o += 6
                pts = [struct.unpack_from('<hh', h, o + k * 4) for k in range(n)]; o += n * 4
                ar = abs(sum(pts[k][0] * pts[(k + 1) % n][1] - pts[(k + 1) % n][0] * pts[k][1] for k in range(n))) / 2 / 16
                rr = max(math.hypot(p[0], p[1]) for p in pts) / 4 if pts else 5
                blds.append((ax + (bx + xx / 32) * sx, ay + by + yy / 32, hh, ar, rr, rr))
        off, nn, _, ne = struct.unpack_from('<IHHI', b, 8 + 12 * t)
        if not off: continue
        nodes = [struct.unpack_from('<HH', b, off + i * 4) for i in range(nn)]
        for i in range(ne):
            a_, b_, c_, f = struct.unpack_from('<HHBB', b, off + nn * 4 + i * 6)
            if c_ != 4 or f & 16: continue
            p1, p2 = nodes[a_], nodes[b_]
            roads.append((ax + (bx + p1[0] / 32) * sx, ay + by + p1[1] / 32, ax + (bx + p2[0] / 32) * sx, ay + by + p2[1] / 32, f & 7, f))
blds = [q for q in blds if x0 <= q[0] <= x1 and z0 <= q[1] <= z1]
print('épület', len(blds), 'útszakasz', len(roads))
# térbeli rács a gyors kereséshez
G = 100
def grid(items, key):
    d = {}
    for it in items:
        k = key(it); d.setdefault((int(k[0] // G), int(k[1] // G)), []).append(it)
    return d
BG = grid(blds, lambda q: q[:2]); RG = grid(roads, lambda r: ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2))
def near(d, x, z, r):
    out = []
    for i in range(int((x - r) // G), int((x + r) // G) + 1):
        for j in range(int((z - r) // G), int((z + r) // G) + 1): out += d.get((i, j), [])
    return out
def segdist(px, pz, r):
    dx, dz = r[2] - r[0], r[3] - r[1]; L = dx * dx + dz * dz or 1; t = max(0, min(1, ((px - r[0]) * dx + (pz - r[1]) * dz) / L))
    qx, qz = r[0] + dx * t, r[1] + dz * t; return math.hypot(px - qx, pz - qz), qx, qz
def nearest_road(x, z, rmax=120, mincls=0):
    best = None
    for r in near(RG, x, z, rmax):
        if r[4] < mincls: continue
        d, qx, qz = segdist(x, z, r)
        if not best or d < best[0]: best = (d, qx, qz, r)
    return best
labels = [(ax + l[0] * sx, ay + l[1], l[2]) for l in jd['labels']] + [(ax + t[1] * sx, ay + t[2], t[0]) for t in jd['towns']]
def place(x, z):
    return min(labels, key=lambda l: (l[0] - x) ** 2 + (l[1] - z) ** 2)[2]
def pip(x, z, ring):
    ins = False; n = len(ring) // 2
    for i in range(n):
        x1, z1, x2, z2 = ring[2 * i], ring[2 * i + 1], ring[2 * ((i + 1) % n)], ring[2 * ((i + 1) % n) + 1]
        if (z1 > z) != (z2 > z) and x < x1 + (z - z1) * (x2 - x1) / (z2 - z1): ins = not ins
    return ins
polys = []
for k, rings in jd['green']:
    for r in rings: polys.append([v for i, v in enumerate(r) for v in [(ax + v * sx) if i % 2 == 0 else (ay + v)]][:0] or [(ax + r[i] * sx) if i % 2 == 0 else (ay + r[i]) for i in range(len(r))])
for rings in jd['wpoly']:
    for r in rings[:1]: polys.append([(ax + r[i] * sx) if i % 2 == 0 else (ay + r[i]) for i in range(len(r))])
polys = [p for p in polys if min(p[0::2]) < x1 and max(p[0::2]) > x0 and min(p[1::2]) < z1 and max(p[1::2]) > z0]
PB = [(min(p[0::2]), min(p[1::2]), max(p[0::2]), max(p[1::2]), p) for p in polys]
def ingreen(x, z, m=40):
    return any(b[0] - m <= x <= b[2] + m and b[1] - m <= z <= b[3] + m and any(pip(x + dx, z + dz, b[4]) for dx, dz in ((0, 0), (m, 0), (-m, 0), (0, m), (0, -m))) for b in PB)
base = json.load(open(R + '/jatekok/vizfuvar/adat/celok.json'))['telephely']; bx_, bz_ = base['x'], base['z']
random.seed(11)
def roadside(x, z, rmax=80, mincls=0):
    nr = nearest_road(x, z, rmax, mincls)
    if not nr: return None
    dx, dz = x - nr[1], z - nr[2]; L = math.hypot(dx, dz) or 1
    return (round(nr[1] + dx / L * min(3.5, L), 1), round(nr[2] + dz / L * min(3.5, L), 1))
def tavol(x, z): return math.hypot(x - bx_, z - bz_)
out = []
def kivalaszt(cand, t, nev, n, dmin, dmax, mind):
    random.shuffle(cand); db = 0
    for q in cand:
        x, z = q[0], q[1]; d = tavol(x, z)
        if not dmin <= d <= dmax or any(o['t'] == t and math.hypot(o['x'] - x, o['z'] - z) < mind for o in out): continue
        p = roadside(x, z)
        if not p: continue
        out.append({'t': t, 'x': round(x, 1), 'z': round(z, 1), 'px': p[0], 'pz': p[1], 'nev': nev + ' – ' + place(x, z)}); db += 1
        if db >= n: break
    print(t, db)
kivalaszt([q for q in blds if 3 <= q[2] <= 8 and 150 <= q[3] <= 420], 'kert', 'Kertlocsolás', 30, 1500, 12000, 450)
kivalaszt([q for q in blds if q[3] >= 1500 and q[2] <= 18], 'ipar', 'Üzem', 26, 1500, 30000, 700)
# szántóföld: mellékút vagy földút mentén, 150 m-en belül nincs épület, nem erdő
cand = []
for r in roads:
    if r[4] > 2: continue
    mx, mz = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2; d = tavol(mx, mz)
    if not 3000 <= d <= 30000: continue
    dx, dz = r[2] - r[0], r[3] - r[1]; L = math.hypot(dx, dz) or 1
    x, z = mx - dz / L * 40, mz + dx / L * 40
    if any(math.hypot(q[0] - x, q[1] - z) < 150 for q in near(BG, x, z, 200)) or ingreen(x, z, 30): continue
    cand.append((x, z))
kivalaszt(cand, 'fold', 'Szántóföld', 40, 3000, 30000, 900)
# falvak és kisvárosok ivóvize: a település közepéhez legközelebbi út
tw = [(ax + t[1] * sx, ay + t[2], t[0]) for t in jd['towns']]
random.shuffle(tw); db = 0
for x, z, n in tw:
    d = tavol(x, z)
    if not 6000 <= d <= 45000 or n == 'Miskolc': continue
    p = roadside(x, z, 400, 1)
    if not p: continue
    out.append({'t': 'falu', 'x': round(x, 1), 'z': round(z, 1), 'px': p[0], 'pz': p[1], 'nev': 'Ivóvíz-ellátás – ' + n}); db += 1
    if db >= 30: break
print('falu', db)
json.dump({'tcelok': out}, open(R + '/jatekok/vizfuvar/adat/tcelok.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('összesen', len(out))
