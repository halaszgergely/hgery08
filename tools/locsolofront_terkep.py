#!/usr/bin/env python3
"""HGWS Locsolófront – a térképek elkészítése.

Kimenet: jatekok/locsolofront/terkepek/<id>.png  – 8 bites szürke PNG, egy képpont = egy mező:
  0 semmi (külföld, a térképen kívül)   1 víz (hajózható)   2 síkság   3 domb   4 hegy   5 folyó (gyalog átkelhető, lassú)
A térképek listáját és adatait (név, méret, botnevek) a jatekok/locsolofront/terkepek.js tartalmazza – új térképnél ott is fel kell venni.

Források:
  Natural Earth (public domain) – szárazföld, tavak, folyók, hegyvonulatok. Letöltés (a szkript nem tölti le magától):
    for f in ne_50m_land ne_10m_land ne_10m_lakes ne_10m_rivers_lake_centerlines ne_10m_geography_regions_polys; do
      curl -o /tmp/ne/$f.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/$f.geojson; done
  adat/dem/*.zip – Viewfinder Panoramas 3"-es domborzat (44–52° É, 12–24° K), a magyar térképekhez
  jatekok/vasut/taj_osztaly.png – az ország víz / külföld rácsa 250 m-en (tools/vasut_taj.py)
  jatekok/holtvaros/terkep/*.json – megyehatár és vízfelületek (OpenStreetMap, ODbL)

Futtatás:  python3 tools/locsolofront_terkep.py [id …]      (numpy, scipy, PIL kell; csak a megadott térképeket készíti el, ha van id)
Új valós térkép: egy új bejegyzés a TERKEPEK listában (befoglaló téglalap + méret), meg a terkepek.js-ben."""
import os, sys, json, math, glob, zipfile
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'jatekok', 'locsolofront', 'terkepek')
NE = os.environ.get('NE_DIR', '/tmp/ne')
VOID, WATER, PLAIN, HILL, MTN, RIVER = 0, 1, 2, 3, 4, 5

# ---------------- segédek ----------------
_cache = {}
def ne(name):
    if name not in _cache:
        p = os.path.join(NE, name + '.geojson')
        if not os.path.exists(p): sys.exit('Hiányzik: ' + p + ' (lásd a fájl elején a letöltést)')
        _cache[name] = json.load(open(p, encoding='utf-8'))['features']
    return _cache[name]

def rings(geom):
    t, c = geom['type'], geom['coordinates']
    if t == 'Polygon': return [c]
    if t == 'MultiPolygon': return c
    return []

def lines(geom):
    t, c = geom['type'], geom['coordinates']
    if t == 'LineString': return [c]
    if t == 'MultiLineString': return c
    return []

def fbm(w, h, seed, oct=5, base=0.012):
    """egyszerű érték-zaj, több oktávval (0..1)"""
    rng = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp, tot, f = 1.0, 0.0, base
    for _ in range(oct):
        gw, gh = max(2, int(w * f) + 2), max(2, int(h * f) + 2)
        g = rng.random((gh, gw)).astype(np.float32)
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        out += np.asarray(img, np.float32) / 255 * amp; tot += amp; amp *= .5; f *= 2
    return out / tot

class Geo:
    """földrajzi (lon/lat) téglalap → rács, a középső szélesség szerint torzított síkvetülettel"""
    def __init__(s, lon0, lon1, lat0, lat1, w, h):
        s.lon0, s.lon1, s.lat0, s.lat1, s.w, s.h = lon0, lon1, lat0, lat1, w, h
    def px(s, lon, lat): return ((lon - s.lon0) / (s.lon1 - s.lon0) * s.w, (s.lat1 - lat) / (s.lat1 - s.lat0) * s.h)
    def lonlat(s):
        xs = s.lon0 + (np.arange(s.w) + .5) / s.w * (s.lon1 - s.lon0); ys = s.lat1 - (np.arange(s.h) + .5) / s.h * (s.lat1 - s.lat0)
        return np.meshgrid(xs, ys)

def raster_polys(geo, feats, ss=2, filt=None, wrap=False):
    """sokszögek kitöltése (lyukakkal), ss-szeres túlmintavétellel, majd átlag > .5"""
    W, H = geo.w * ss, geo.h * ss; im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    bb = (geo.lon0 - 5, geo.lon1 + 5, geo.lat0 - 5, geo.lat1 + 5)
    for f in feats:
        if filt and not filt(f): continue
        for poly in rings(f['geometry']):
            ext = poly[0]; xs = [p[0] for p in ext]; ys = [p[1] for p in ext]
            if max(xs) < bb[0] or min(xs) > bb[1] or max(ys) < bb[2] or min(ys) > bb[3]: continue
            for k, ring in enumerate(poly):
                pts = [(x * ss, y * ss) for x, y in (geo.px(p[0], p[1]) for p in ring)]
                if len(pts) >= 3: d.polygon(pts, fill=0 if k else 255)
    a = np.asarray(im, np.float32) / 255
    if ss > 1: a = a.reshape(geo.h, ss, geo.w, ss).mean((1, 3))
    return a > .5

def raster_lines(geo, feats, filt, width=1):
    im = Image.new('L', (geo.w, geo.h), 0); d = ImageDraw.Draw(im)
    for f in feats:
        if not filt(f): continue
        for ln in lines(f['geometry']):
            pts = [geo.px(p[0], p[1]) for p in ln]
            if len(pts) >= 2: d.line(pts, fill=255, width=width)
    return np.asarray(im) > 0

# ---------------- domborzat (a magyar térképekhez) ----------------
DEM = None
def dem_load():
    """44–52° É, 12–24° K mozaik 4-szeres ritkítással (≈360 m)"""
    global DEM
    if DEM is not None: return DEM
    N, K = 1200, 4; LAT0, LAT1, LON0, LON1 = 44, 52, 12, 24
    mos = np.full(((LAT1 - LAT0) * N // K, (LON1 - LON0) * N // K), np.nan, np.float32)
    for zp in glob.glob(os.path.join(ROOT, 'adat', 'dem', '*.zip')):
        with zipfile.ZipFile(zp) as zf:
            for nm in zf.namelist():
                b = os.path.basename(nm)
                if not b.endswith('.hgt'): continue
                la, lo = int(b[1:3]), int(b[4:7])
                if not (LAT0 <= la < LAT1 and LON0 <= lo < LON1): continue
                a = np.frombuffer(zf.read(nm), '>i2').reshape(1201, 1201)[:1200, :1200].astype(np.float32)
                a[a < -1000] = np.nan; a = a.reshape(300, K, 300, K); a = np.nanmean(a, (1, 3))
                r0 = (LAT1 - 1 - la) * 300; c0 = (lo - LON0) * 300; mos[r0:r0 + 300, c0:c0 + 300] = a
    DEM = (mos, LAT0, LAT1, LON0, LON1); return DEM

TILES = {}
def dem_tile(la, lo):
    if (la, lo) in TILES: return TILES[(la, lo)]
    a = None; nm = ('N%02dE%03d.hgt' % (la, lo))
    for zp in glob.glob(os.path.join(ROOT, 'adat', 'dem', '*.zip')):
        with zipfile.ZipFile(zp) as zf:
            for n in zf.namelist():
                if os.path.basename(n) == nm: a = np.frombuffer(zf.read(n), '>i2').reshape(1201, 1201).astype(np.float32); a[a < -1000] = np.nan
    TILES[(la, lo)] = a; return a
def dem_fine(lon, lat):
    """teljes felbontású (3\" ≈ 90 m) domborzat, csempénként betöltve – a kis (Budapest, Balaton, Borsod) térképekhez"""
    out = np.full(lon.shape, np.nan, np.float32); LA = np.floor(lat).astype(int); LO = np.floor(lon).astype(int)
    for la, lo in set(zip(LA.ravel().tolist(), LO.ravel().tolist())):
        a = dem_tile(la, lo); m = (LA == la) & (LO == lo)
        if a is None: continue
        r = np.clip(((la + 1 - lat[m]) * 1200).round().astype(int), 0, 1200); c = np.clip(((lon[m] - lo) * 1200).round().astype(int), 0, 1200)
        out[m] = a[r, c]
    return out

def dem_at(lon, lat, fine=False):
    if fine:
        z = dem_fine(lon, lat); ok = ~np.isnan(z)
        if ok.any(): z2 = nd.gaussian_filter(np.where(ok, z, np.nanmean(z)), .8); z = np.where(ok, z2, np.nan)
        return z
    mos, LAT0, LAT1, LON0, LON1 = dem_load(); h, w = mos.shape
    x = (lon - LON0) / (LON1 - LON0) * w; y = (LAT1 - lat) / (LAT1 - LAT0) * h
    ok = (x >= 0) & (x < w - 1) & (y >= 0) & (y < h - 1)
    out = np.full(lon.shape, np.nan, np.float32)
    xi, yi = np.clip(x.astype(int), 0, w - 1), np.clip(y.astype(int), 0, h - 1)
    out[ok] = mos[yi[ok], xi[ok]]; return out

def terrain_from_height(land, z, hill=200, mtn=550):
    t = np.where(land, PLAIN, WATER).astype(np.uint8)
    t[land & (z >= hill)] = HILL; t[land & (z >= mtn)] = MTN; return t

# ---------------- valós (Natural Earth) térképek ----------------
def real_map(lon0, lon1, lat0, lat1, w, h, land_name='ne_50m_land', rivers=0, seed=1, use_dem=False, extra_mtn=(), ne_mtn=True):
    geo = Geo(lon0, lon1, lat0, lat1, w, h); global PROJ, LASTGEO; PROJ = geo.px; LASTGEO = geo
    land = raster_polys(geo, ne(land_name), ss=2)
    lakes = raster_polys(geo, ne('ne_10m_lakes'), ss=2, filt=lambda f: (f['properties'].get('scalerank') or 0) <= (6 if w * h < 900000 else 3))
    land &= ~lakes
    regs = ne('ne_10m_geography_regions_polys')
    cla = lambda f: f['properties'].get('FEATURECLA') or f['properties'].get('featurecla') or ''
    mtn = raster_polys(geo, regs, ss=1, filt=lambda f: cla(f) == 'Range/mtn') if ne_mtn else np.zeros((h, w), bool)
    plat = raster_polys(geo, regs, ss=1, filt=lambda f: cla(f) in ('Plateau', 'Foothills'))
    n = fbm(w, h, seed); xmtn = np.zeros((h, w), bool); xhill = np.zeros((h, w), bool)
    for ln, wd in extra_mtn:
        g = {'geometry': {'type': 'LineString', 'coordinates': ln}}
        dist = nd.distance_transform_edt(~raster_lines(geo, [g], lambda f: 1, 1)); n2 = fbm(w, h, seed + 50, 4, .07); n2 = (n2 - n2.min()) / (n2.max() - n2.min())
        e = np.clip(1 - dist / (wd * 2.5), 0, 1) * .75 + n2 * .6           # gerinc + zaj → hegy / domb
        xmtn |= e > 1.0; xhill |= e > .62
    # a hegyvonulat belseje hegy, a széle és a zajos sávja domb
    core = nd.binary_erosion(mtn, iterations=max(1, w // 500)) | (mtn & (n > .55))
    hill = (nd.binary_dilation(mtn, iterations=max(2, w // 300)) | plat | (n > .66)) & ~core
    t = np.where(land, PLAIN, WATER).astype(np.uint8); t[land & hill] = HILL; t[land & core] = MTN
    t[land & xhill & (t == PLAIN)] = HILL; t[land & xmtn] = MTN
    if use_dem:
        X, Y = geo.lonlat(); z = dem_at(X, Y); ok = ~np.isnan(z)
        zt = terrain_from_height(land, np.nan_to_num(z), 250, 800); t[ok & land] = zt[ok & land]
        t[~ok & land & (t == PLAIN) & (fbm(w, h, seed + 60, 5, .03) > .6)] = HILL     # a domborzati adaton kívül zajos dombság, hogy ne legyen éles határ
    if rivers:
        rv = raster_lines(geo, ne('ne_10m_rivers_lake_centerlines'), lambda f: (f['properties'].get('scalerank') or 99) <= rivers and f['properties'].get('featurecla', '').startswith('River'), 1)
        t[land & rv & (t != MTN)] = RIVER
    return clean(t)

def clean(t):
    """apró, 1–2 mezős szigetek és tócsák eltüntetése (zavaróak a játékban)"""
    land = t >= PLAIN; lab, n = nd.label(land); sz = nd.sum(land, lab, range(1, n + 1))
    small = np.isin(lab, np.nonzero(sz < 6)[0] + 1); t[small] = WATER
    wat = t == WATER; lab, n = nd.label(wat); sz = nd.sum(wat, lab, range(1, n + 1))
    small = np.isin(lab, np.nonzero(sz < 4)[0] + 1); t[small] = RIVER
    return t

# ---------------- magyar térképek (országos 250 m-es rács) ----------------
TAJ = None
LASTBOX = None
PROJ = None
LASTGEO = None
LASTZ = None   # a térkép valódi domborzata méterben (ahol van), a magasságtérképhez
def taj():
    global TAJ
    if TAJ is None:
        cls = np.asarray(Image.open(os.path.join(ROOT, 'jatekok', 'vasut', 'taj_osztaly.png'))) // 50
        meta = json.load(open(os.path.join(ROOT, 'jatekok', 'vasut', 'taj.json'), encoding='utf-8'))
        TAJ = (cls, meta)
    return TAJ
KXN, KYN, LONC, LATC = 111320 * math.cos(math.radians(47.2)), 111190, 16.0, 48.65
def nat_to_ll(X, Y): return LONC + X / KXN, LATC - Y / KYN

def hu_map(x0, y0, x1, y1, w, h, mask_fn=None, lake_min=60, river_rank=9, river_m=500, fine=False):
    """nemzeti méterkoordinátás téglalap (x0..x1, y0..y1) → w×h rács"""
    global LASTBOX; LASTBOX = (x0, y0, x1, y1)
    cls, meta = taj(); R = meta['R']
    xs = x0 + (np.arange(w) + .5) / w * (x1 - x0); ys = y0 + (np.arange(h) + .5) / h * (y1 - y0); X, Y = np.meshgrid(xs, ys)
    ci = np.clip((X / R).astype(int), 0, cls.shape[1] - 1); cj = np.clip((Y / R).astype(int), 0, cls.shape[0] - 1)
    inside = (X >= 0) & (Y >= 0) & (X < cls.shape[1] * R) & (Y < cls.shape[0] * R)
    c = np.where(inside, cls[cj, ci], 4)
    # a víz finomítása: a 250 m-es rácsból elmosással simább part
    wat = (c == 3).astype(np.float32); sc = (x1 - x0) / w / R
    if sc < .9: wat = nd.gaussian_filter(wat, .6 / sc); wat = wat > .45
    else: wat = nd.maximum_filter(wat, 2) > 0 if sc > 1.5 else wat > .5
    lon, lat = nat_to_ll(X, Y); z = np.nan_to_num(dem_at(lon, lat, fine), nan=100); global LASTZ; LASTZ = z
    global PROJ; PROJ = lambda lo, la: (((lo - LONC) * KXN - x0) / (x1 - x0) * w, ((LATC - la) * KYN - y0) / (y1 - y0) * h)
    t = terrain_from_height(np.ones_like(wat), z)                    # a víz helyére előbb szárazföld, a tavak és folyók alább
    # vékony víz = folyó (átkelhető), a vastagabb tavak maradnak víz
    thick = nd.binary_opening(wat, iterations=2); lab, n = nd.label(thick); sz = nd.sum(thick, lab, range(1, n + 1))
    lake = np.isin(lab, np.nonzero(sz >= lake_min)[0] + 1); lake = nd.binary_dilation(lake, iterations=2) & wat
    # folyók a Natural Earth vonalaiból (a 250 m-es rácson a Duna is csak 1–2 mező, szaggatott)
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im); mpp = (x1 - x0) / w
    for f in ne('ne_10m_rivers_lake_centerlines'):
        pr = f['properties']
        if (pr.get('scalerank') or 99) > river_rank or not (pr.get('featurecla') or '').startswith('River'): continue
        for ln in lines(f['geometry']):
            pts = [(((p[0] - LONC) * KXN - x0) / mpp, ((LATC - p[1]) * KYN - y0) / mpp) for p in ln]
            if len(pts) > 1: d.line(pts, fill=255, width=max(1, int(river_m / mpp)))
    riv = (np.asarray(im) > 0) & ~lake
    t[riv & (t != MTN)] = RIVER; t[lake] = WATER
    foreign = c == 4
    if mask_fn is not None: foreign = ~mask_fn(X, Y)
    t[foreign] = VOID
    return t

def county_mask(mid):
    _, meta = taj(); js = json.load(open(os.path.join(ROOT, 'jatekok', 'holtvaros', 'terkep', mid + '.json'), encoding='utf-8'))
    ax, sx, ay = meta['m'][mid][:3]
    def f(X, Y):
        x0, x1, y0, y1 = X.min(), X.max(), Y.min(), Y.max(); h, w = X.shape
        im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im)
        for ring in js['outl']:
            pts = [((ax + ring[i] * sx - x0) / (x1 - x0) * (w - 1), (ay + ring[i + 1] - y0) / (y1 - y0) * (h - 1)) for i in range(0, len(ring), 2)]
            if len(pts) > 2: d.polygon(pts, fill=255)
        return np.asarray(im) > 0
    return f, js, (ax, sx, ay)

def county_box(mid, pad=4000):
    f, js, (ax, sx, ay) = county_mask(mid); xs = []; ys = []
    for ring in js['outl']: xs += ring[0::2]; ys += ring[1::2]
    return ax + min(xs) * sx - pad, ay + min(ys) - pad, ax + max(xs) * sx + pad, ay + max(ys) + pad

def budapest(w=900, h=820):
    _, meta = taj(); js = json.load(open(os.path.join(ROOT, 'jatekok', 'holtvaros', 'terkep', 'pest.json'), encoding='utf-8'))
    ax, sx, ay = meta['m']['pest'][:3]; cx, cy = js['cap'][1], js['cap'][2]
    half_w, half_h = 15500, 15500 * h / w; X0, Y0 = cx - half_w, cy - half_h; S = 2   # helyi méter
    im = Image.new('L', (w * S, h * S), 0); d = ImageDraw.Draw(im)
    P = lambda x, y: ((x - X0) / (2 * half_w) * w * S, (y - Y0) / (2 * half_h) * h * S)
    for poly in js['wpoly']:
        for k, ring in enumerate(poly):
            pts = [P(ring[i], ring[i + 1]) for i in range(0, len(ring), 2)]
            if len(pts) > 2: d.polygon(pts, fill=0 if k else 255)
    wat = np.asarray(im, np.float32).reshape(h, S, w, S).mean((1, 3)) / 255 > .5
    # vízvonalak: a szélesség méterben (a Duna ≈ 280 m) – a széles hajózható víz, a keskeny patak folyóként átkelhető
    mpp = 2 * half_w / w; big_im = Image.new('L', (w * S, h * S), 0); bd = ImageDraw.Draw(big_im); sm = Image.new('L', (w, h), 0); sd = ImageDraw.Draw(sm)
    for wd, ln in js['water']:
        pts = [P(ln[i], ln[i + 1]) for i in range(0, len(ln), 2)]
        if len(pts) < 2: continue
        if wd >= 70: bd.line(pts, fill=255, width=max(2, int(wd / mpp * S)))
        elif wd >= 14: sd.line([(a / S, b / S) for a, b in pts], fill=255, width=1)
    wat |= np.asarray(big_im, np.float32).reshape(h, S, w, S).mean((1, 3)) / 255 > .5
    stream = np.asarray(sm) > 0
    xs = X0 + (np.arange(w) + .5) / w * 2 * half_w; ys = Y0 + (np.arange(h) + .5) / h * 2 * half_h; X, Y = np.meshgrid(xs, ys)
    lon, lat = nat_to_ll(ax + X * sx, ay + Y); z = np.nan_to_num(dem_at(lon, lat, True), nan=110); global LASTZ; LASTZ = z
    global PROJ; PROJ = lambda lo, la: ((((lo - LONC) * KXN - ax) / sx - X0) / (2 * half_w) * w, ((LATC - la) * KYN - ay - Y0) / (2 * half_h) * h)
    t = terrain_from_height(~wat, z, 200, 400)
    # a Duna hajózható, a kis tavak és patakok folyóként átkelhetők
    lab, n = nd.label(wat); sz = nd.sum(wat, lab, range(1, n + 1)); big = np.isin(lab, np.nonzero(sz >= 400)[0] + 1)
    t[wat & ~big] = RIVER; t[stream & ~wat] = RIVER
    return t, (X0, Y0, 2 * half_w, 2 * half_h, js)
BP = {}

# ---------------- fantáziatérképek ----------------
def locsolofej(w=860, h=640):
    """aranylocsolófej alakú szigetcsoport: kerek rózsa lyukakkal, nyél, szórófej-szigetek"""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); n = fbm(w, h, 7, 5, .02)
    cx, cy, R = w * .58, h * .5, h * .33
    d = np.hypot(xx - cx, yy - cy); land = d < R * (1 + (n - .5) * .25)
    for k in range(12):                              # a rózsa lyukai (tavak)
        a = k / 12 * 2 * math.pi; r = R * (.55 if k % 2 else .3)
        land &= np.hypot(xx - (cx + math.cos(a) * r), yy - (cy + math.sin(a) * r)) > R * .07
    land &= d > R * .1
    # nyél: a rózsa bal oldalából ívesen kifelé
    for i in range(400):
        u = i / 399; px = cx - R * .9 - u * w * .42; py = cy + math.sin(u * 3.0) * h * .12 - u * h * .1; rr = h * (.055 - u * .02)
        land |= np.hypot(xx - px, yy - py) < rr * (1 + (n - .5) * .5)
    # permetcseppek: kis szigetek a rózsa előtt
    rng = np.random.default_rng(11)
    for _ in range(26):
        a = rng.uniform(-1.1, 1.1); r = R * rng.uniform(1.25, 1.75); rr = rng.uniform(.012, .035) * h
        land |= np.hypot(xx - (cx + math.cos(a) * r), yy - (cy + math.sin(a) * r)) < rr * (1 + (n - .5))
    t = np.where(land, PLAIN, WATER).astype(np.uint8)
    ring = land & (np.abs(d - R * .78) < R * .05); t[ring] = HILL
    t[land & (n > .68)] = HILL; t[land & (d < R * .2) & (d > R * .1)] = MTN
    return clean(t)

def kontinens(w=1200, h=880):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); n = fbm(w, h, 21, 6, .006); n2 = fbm(w, h, 22, 5, .02)
    e = n - (np.hypot((xx - w / 2) / (w * .5), (yy - h / 2) / (h * .5)) ** 2) * .5 + .2
    land = e > .5; t = np.where(land, PLAIN, WATER).astype(np.uint8)
    t[land & (e > .64)] = HILL; t[land & (e > .72) & (n2 > .45)] = MTN
    # folyók: a hegyekből a part felé lefelé haladó vonalak
    rng = np.random.default_rng(5); hgt = nd.gaussian_filter(e, 3)
    peaks = np.argwhere(t == MTN); rng.shuffle(peaks)
    for py, px in peaks[:18]:
        y, x = int(py), int(px)
        for _ in range(900):
            if t[y, x] == WATER: break
            if t[y, x] != MTN: t[y, x] = RIVER
            best = None
            for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                yy2, xx2 = y + dy, x + dx
                if 0 <= yy2 < h and 0 <= xx2 < w and (best is None or hgt[yy2, xx2] < hgt[best]): best = (yy2, xx2)
            if hgt[best] >= hgt[y, x]: hgt[y, x] += .002; continue
            y, x = best
    # két belső tó
    for cx, cy, r in ((w * .42, h * .45, 28), (w * .63, h * .58, 20)):
        t[(np.hypot(xx - cx, yy - cy) < r * (1 + (n2 - .5))) & land] = WATER
    return clean(t)

def kraterek(w, h, seed, n_cr, water=False, canyon=None):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); n = fbm(w, h, seed, 5, .015)
    t = np.full((h, w), PLAIN, np.uint8); t[n > .64] = HILL
    rng = np.random.default_rng(seed)
    for _ in range(n_cr):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h); r = rng.uniform(6, 60) * (w / 1000) * (1 + rng.random() ** 4 * 2)
        d = np.hypot(xx - cx, yy - cy); t[np.abs(d - r) < max(1.2, r * .08)] = MTN; t[(d < r * .85) & (t == MTN)] = PLAIN
        t[(np.abs(d - r * 1.2) < r * .15) & (t == PLAIN)] = HILL
    if canyon:                                        # Valles Marineris-szerű kanyon: mély, csak lassan járható
        for i in range(2000):
            u = i / 1999; x = canyon[0] + u * (canyon[2] - canyon[0]); y = canyon[1] + math.sin(u * 7) * 18 + u * (canyon[3] - canyon[1])
            t[(np.hypot(xx - x, yy - y) < 7 + 5 * math.sin(u * 11) ** 2)] = RIVER
    return t

def hold(w=640, h=640):
    t = kraterek(w, h, 31, 55); yy, xx = np.mgrid[0:h, 0:w]; d = np.hypot(xx - w / 2, yy - h / 2)
    t[d > w * .48] = VOID; return t

# ---------------- térképlista ----------------
TERKEPEK = {
    'vilag':        lambda: real_map(-180, 180, -58, 80, 2400, 920, 'ne_10m_land', rivers=3, seed=1),
    'europa':       lambda: real_map(-25, 45, 34, 72, 1000, 880, 'ne_10m_land', rivers=3, seed=2, use_dem=True),
    'eszakamerika': lambda: real_map(-170, -50, 7, 75, 1100, 880, rivers=3, seed=3),
    'delamerika':   lambda: real_map(-95, -30, -57, 15, 720, 880, rivers=3, seed=4),
    'afrika':       lambda: real_map(-20, 55, -36, 38, 900, 900, rivers=3, seed=5),
    'azsia':        lambda: real_map(25, 150, -11, 78, 1150, 1070, rivers=2, seed=6),
    'oceania':      lambda: real_map(110, 180, -48, 2, 1000, 760, 'ne_10m_land', rivers=3, seed=7),
    'mediterran':   lambda: real_map(-10, 42, 29, 48, 1100, 510, 'ne_10m_land', rivers=4, seed=8, use_dem=True),
    'brit':         lambda: real_map(-11, 2.5, 49.8, 59, 600, 695, 'ne_10m_land', rivers=6, seed=9),
    'japan':        lambda: real_map(128, 146, 30, 46, 620, 700, 'ne_10m_land', rivers=6, seed=10),
    'karpat':       lambda: real_map(15.5, 27, 43.8, 49.8, 1000, 765, 'ne_10m_land', rivers=5, seed=12, use_dem=True, ne_mtn=False,
                                     extra_mtn=[([[23.9, 48.2], [24.6, 47.9], [25.2, 47.6], [25.6, 47.2], [25.9, 46.6], [26.2, 46.1], [26.0, 45.7], [25.4, 45.45], [24.5, 45.5], [23.6, 45.35]], 16)]),
    'magyarorszag': None,   # a téglalap az adatból jön (main)
    'borsod':       lambda: (lambda b: hu_map(b[0], b[1], b[2], b[3], int((b[2] - b[0]) / 170), int((b[3] - b[1]) / 170), county_mask('borsod-abauj-zemplen')[0], fine=True))(county_box('borsod-abauj-zemplen')),
    'balaton':      None,   # a téglalap az adatból jön (main)
    'budapest':     lambda: BP.setdefault('r', budapest())[0],
    'locsolofej':   locsolofej,
    'szivattyu':    kontinens,
    'mars':         lambda: kraterek(1100, 550, 41, 80, canyon=(250, 260, 820, 300)),
    'hold':         hold,
}

def balaton_box():
    """a Balaton befoglaló téglalapja a 250 m-es rácsból (a legnagyobb tó a Dunántúl közepén)"""
    cls, meta = taj(); R = meta['R']; wat = cls == 3; lab, n = nd.label(wat); sz = nd.sum(wat, lab, range(1, n + 1))
    # a Balaton: a legnagyobb vízfolt a 46.6–47.1° É, 17.2–18.2° K tartományban
    best, bi = 0, 0
    for i in range(1, n + 1):
        if sz[i - 1] < 500: continue
        ys, xs = np.nonzero(lab == i); lo, la = nat_to_ll(xs.mean() * R, ys.mean() * R)
        if 17.2 < lo < 18.3 and 46.6 < la < 47.1 and sz[i - 1] > best: best, bi = sz[i - 1], i
    ys, xs = np.nonzero(lab == bi); return xs.min() * R, ys.min() * R, xs.max() * R, ys.max() * R

FOLYO_HU = {'Danube': 'Duna', 'Tisza': 'Tisza', 'Tisa': 'Tisza', 'Donau': 'Duna', 'Sio': 'Sió', 'Soroksari Duna': 'Ráckevei-Duna', 'Ialomita': 'Ialomița', 'Mur': 'Mura', 'Kizilirmak': 'Kızılırmak', 'Dnipro': 'Dnyeper', 'Lower Tunguska': 'Alsó-Tunguszka', 'Drava': 'Dráva', 'Drau': 'Dráva', 'Sava': 'Száva', 'Mures': 'Maros', 'Mureș': 'Maros', 'Raba': 'Rába', 'Rába': 'Rába', 'Sajo': 'Sajó', 'Sajó': 'Sajó', 'Hornad': 'Hernád',
  'Hernád': 'Hernád', 'Bodrog': 'Bodrog', 'Zagyva': 'Zagyva', 'Koros': 'Körös', 'Olt': 'Olt', 'Siret': 'Szeret', 'Prut': 'Prut', 'Vah': 'Vág', 'Váh': 'Vág', 'Hron': 'Garam', 'Morava': 'Morva', 'Rhine': 'Rajna', 'Rhein': 'Rajna',
  'Elbe': 'Elba', 'Oder': 'Odera', 'Vistula': 'Visztula', 'Wisla': 'Visztula', 'Dnieper': 'Dnyeper', 'Dniester': 'Dnyeszter', 'Don': 'Don', 'Volga': 'Volga', 'Loire': 'Loire', 'Seine': 'Szajna', 'Rhone': 'Rhône', 'Rhône': 'Rhône',
  'Po': 'Pó', 'Ebro': 'Ebro', 'Tagus': 'Tejo', 'Thames': 'Temze', 'Nile': 'Nílus', 'Niger': 'Niger', 'Congo': 'Kongó', 'Zambezi': 'Zambézi', 'Amazon': 'Amazonas', 'Amazonas': 'Amazonas', 'Mississippi': 'Mississippi', 'Missouri': 'Missouri',
  'Yangtze': 'Jangce', 'Chang Jiang': 'Jangce', 'Huang': 'Sárga-folyó', 'Huang He': 'Sárga-folyó', 'Mekong': 'Mekong', 'Ganges': 'Gangesz', 'Indus': 'Indus', 'Euphrates': 'Eufrátesz', 'Tigris': 'Tigris', 'Ob': 'Ob', 'Yenisey': 'Jenyiszej',
  'Lena': 'Léna', 'Amur': 'Amur', 'Parana': 'Paraná', 'Paraná': 'Paraná', 'Orinoco': 'Orinoco', 'Yukon': 'Yukon', 'Murray': 'Murray', 'Darling': 'Darling', 'St. Lawrence': 'Szent Lőrinc', 'Colorado': 'Colorado', 'Rio Grande': 'Rio Grande'}
def cimkek(k, t, proj, ne_towns):
    h, w = t.shape; out = {'v': [], 'f': []}
    if ne_towns:   # városok: a Natural Earth lakott helyei, magyar névvel, népesség szerint
        L = []
        for f in ne('ne_10m_populated_places'):
            pr = f['properties']; lo, la = f['geometry']['coordinates'][:2]; x, y = proj(lo, la)
            if 0 <= x < w and 0 <= y < h and t[int(y), int(x)] >= PLAIN: L.append([pr.get('NAME_HU') or pr['NAME'], int(x), int(y), pr.get('POP_MAX') or 0])
        L.sort(key=lambda r: -r[3]); out['v'] = [r[:3] for r in L[:90]]
    # folyók: a térképen lévő leghosszabb szakasz közepén, a folyásiránnyal együtt
    best = {}
    for f in ne('ne_10m_rivers_lake_centerlines'):
        nm = f['properties'].get('name') or ''; nm = FOLYO_HU.get(nm, nm if ne_towns or k in ('karpat',) else '')
        if not nm or '?' in nm: continue
        for ln in lines(f['geometry']):
            P = [proj(p[0], p[1]) for p in ln]; P = [(x, y) for x, y in P if 0 <= x < w and 0 <= y < h]
            if len(P) < 4: continue
            L = sum(math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) for i in range(len(P) - 1))
            if L < (30 if w * h < 700000 else 60) or (nm in best and best[nm][0] >= L): continue
            m = P[len(P) // 2]; a = P[max(0, len(P) // 2 - 2)]; b = P[min(len(P) - 1, len(P) // 2 + 2)]
            ang = math.atan2(b[1] - a[1], b[0] - a[0]); ang = ang - math.pi if ang > math.pi / 2 else ang + math.pi if ang < -math.pi / 2 else ang
            best[nm] = (L, [nm, int(m[0]), int(m[1]), round(ang, 2)])
    out['f'] = [v[1] for v in sorted(best.values(), key=lambda v: -v[0])[:25]]
    # kisebb magyar folyók (a Natural Earthben nincsenek benne): kézzel megadott pont, csak a magyar térképeken
    if not ne_towns:
        for nm, lo, la in HU_FOLYO:
            x, y = proj(lo, la)
            if 0 <= x < w and 0 <= y < h and t[int(y), int(x)] != VOID and nm not in [r[0] for r in out['f']]: out['f'].append([nm, int(x), int(y), 0])
    return out
HU_FOLYO = [('Sajó', 20.72, 48.17), ('Hernád', 21.15, 48.30), ('Bodrog', 21.57, 48.30), ('Tisza', 21.30, 48.05), ('Zagyva', 19.86, 47.60), ('Rába', 17.25, 47.50),
  ('Körös', 20.55, 46.82), ('Zala', 17.15, 46.85), ('Sió', 18.20, 46.83), ('Kapos', 18.0, 46.40), ('Ipoly', 19.05, 48.05), ('Bódva', 20.75, 48.40)]

def magassag(t, z, seed=3):
    """0–255-ös magasságtérkép a domborzati árnyékoláshoz. Szárazföld: valódi domborzat, ahol van, különben a mezőtípusból,
    a parttól mért távolságból és zajból becsült; víz: a parttól mért távolság (a sekély víz világosabb)."""
    h, w = t.shape; land = t >= PLAIN; wat = t == WATER
    d = np.minimum(nd.distance_transform_edt(land), 60); n = fbm(w, h, seed + 99, 6, .02); n = (n - n.min()) / max(1e-6, n.max() - n.min())
    base = np.choose(np.clip(t, 0, 5).astype(int), [0, 0, .12, .4, .62, .08]).astype(np.float32)
    hb = nd.gaussian_filter(base, max(2.5, w / 260))
    r = fbm(w, h, seed + 7, 5, .04); r = (r - r.min()) / max(1e-6, r.max() - r.min()); r = 1 - np.abs(2 * r - 1)       # gerincszerű zaj
    mt = nd.gaussian_filter((t == MTN).astype(np.float32), 3); hl_ = nd.gaussian_filter((t == HILL).astype(np.float32), 2)
    syn = hb + mt * .32 * r + hl_ * .1 * r + (n - .5) * .08 + .08 * np.sqrt(d / 60)
    if z is not None:
        zz = np.asarray(z, np.float32); ok = ~np.isnan(zz) & land
        zn = np.sqrt(np.clip((np.nan_to_num(zz) - 70) / 1700, 0, 1)) * .95 + (n - .5) * .05
        syn = np.where(ok, nd.gaussian_filter(zn, .7), syn)
    hl = np.clip(syn, 0, 1) * 255
    dw = np.minimum(nd.distance_transform_edt(wat), 31) * 8
    out = np.where(land, hl, np.where(wat, dw, 0))
    return out.astype(np.uint8)

def main():
    os.makedirs(OUT, exist_ok=True); want = sys.argv[1:] or list(TERKEPEK)
    # az országos és a balatoni térkép téglalapja az adatból
    cls, meta = taj(); R = meta['R']
    hu = np.argwhere(cls != 4); y0, x0 = hu.min(0) * R - 6000; y1, x1 = hu.max(0) * R + 6000
    TERKEPEK['magyarorszag'] = lambda: hu_map(x0, y0, x1, y1, 1100, int(1100 * (y1 - y0) / (x1 - x0)), lake_min=60, river_m=700)
    bx0, by0, bx1, by1 = balaton_box(); pad = 9000; bw = bx1 - bx0 + 2 * pad
    TERKEPEK['balaton'] = lambda: hu_map(bx0 - pad, by0 - pad * 2.2, bx1 + pad, by1 + pad * 2.2, 900, int(900 * (by1 - by0 + pad * 4.4) / bw), lake_min=300, fine=True)
    nevp = os.path.join(OUT, 'nevek.json'); nevek = json.load(open(nevp, encoding='utf-8')) if os.path.exists(nevp) else {}
    ckp = os.path.join(OUT, 'cimkek.json'); okp = os.path.join(OUT, 'orszagok.json')
    for k in want:
        global LASTBOX, PROJ, LASTGEO, LASTZ; LASTBOX = None; PROJ = None; LASTGEO = None; LASTZ = None
        t = TERKEPEK[k](); h, w = t.shape
        # magyar térképek: a rajta lévő települések (a botok nevéhez és a kezdőpontokhoz), népesség szerint
        if LASTBOX:
            lx0, ly0, lx1, ly1 = LASTBOX; L = []
            for nm, X, Y, pop in meta['tw']:
                if pop < 0: continue
                px, py = int((X - lx0) / (lx1 - lx0) * w), int((Y - ly0) / (ly1 - ly0) * h)
                if 0 <= px < w and 0 <= py < h and t[py, px] >= PLAIN: L.append([nm, px, py, pop])
            L.sort(key=lambda r: -r[3]); nevek[k] = [r[:3] for r in L[:120]]
            # Sajóörös mindig legyen rajta a borsodi térképen
            if k == 'borsod' and not any(r[0] == 'Sajóörös' for r in nevek[k]):
                for nm, X, Y, pop in meta['tw']:
                    if nm == 'Sajóörös': nevek[k].insert(5, [nm, int((X - lx0) / (lx1 - lx0) * w), int((Y - ly0) / (ly1 - ly0) * h)])
        if k == 'budapest':
            X0, Y0, BW, BH, js = BP['r'][1]; L = []
            for x, y, nm, sz in js['labels']:
                px, py = int((x - X0) / BW * w), int((y - Y0) / BH * h)
                if 0 <= px < w and 0 <= py < h and t[py, px] >= PLAIN and nm not in [r[0] for r in L]: L.append([nm, px, py])
            nevek[k] = L[:120]
        json.dump(nevek, open(nevp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        # címkék: városok (a nem magyar valós térképeken a Natural Earth magyar neveivel) és folyók
        # országok (a „valódi országok” nemzetekhez): név, ISO-kód (zászló), a címkepont helye, népesség
        if LASTGEO is not None and not LASTBOX:
            ok_ = json.load(open(okp, encoding='utf-8')) if os.path.exists(okp) else {}; L = []
            for f in ne('ne_50m_admin_0_countries'):
                pr = f['properties']; iso = pr.get('ISO_A2_EH') or pr.get('ISO_A2') or ''; x, y = LASTGEO.px(pr['LABEL_X'], pr['LABEL_Y'])
                if len(iso) != 2 or iso == '-9' or not (0 <= x < w and 0 <= y < h): continue
                # a címkepont legyen szárazföldön; ha nem, a közelében keresünk
                xi, yi = int(x), int(y); fx = None
                for r in range(0, 12):
                    for dy in range(-r, r + 1):
                        for dx in range(-r, r + 1):
                            X, Y = xi + dx, yi + dy
                            if 0 <= X < w and 0 <= Y < h and t[Y, X] >= PLAIN: fx = (X, Y); break
                        if fx: break
                    if fx: break
                if fx: L.append([pr.get('NAME_HU') or pr.get('NAME'), iso.lower(), fx[0], fx[1], int(pr.get('POP_EST') or 0)])
            L.sort(key=lambda r: -r[4])
            # kis térképen kevés az ország: a tartományok / megyék is jönnek (az országuk zászlajával)
            if len(L) < 15:
                for f in ne('ne_10m_admin_1_states_provinces'):
                    pr = f['properties']; iso = (pr.get('iso_a2') or '').lower(); x, y = LASTGEO.px(pr['longitude'], pr['latitude'])
                    if len(iso) != 2 or not (0 <= x < w and 0 <= y < h) or t[int(y), int(x)] < PLAIN: continue
                    L.append([pr.get('name_hu') or pr.get('name'), iso, int(x), int(y), 0])
            ok_[k] = [r[:4] for r in L[:120]]
            json.dump(ok_, open(okp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        if PROJ is not None:
            ck = json.load(open(ckp, encoding='utf-8')) if os.path.exists(ckp) else {}
            ck[k] = cimkek(k, t, PROJ, LASTGEO is not None and not LASTBOX and k != 'budapest')
            json.dump(ck, open(ckp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        Image.fromarray(t.astype(np.uint8), 'L').save(os.path.join(OUT, k + '.png'), optimize=True)
        Image.fromarray(magassag(t, LASTZ), 'L').save(os.path.join(OUT, k + '-m.png'), optimize=True)
        cnt = np.bincount(t.ravel(), minlength=6)
        print(f'{k:14s} {w}×{h}  szárazföld {int(cnt[2:].sum()):>8d}  víz {int(cnt[1]):>8d}  hegy {int(cnt[4]):>7d}  folyó {int(cnt[5]):>6d}')

if __name__ == '__main__': main()
