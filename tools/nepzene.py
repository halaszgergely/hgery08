#!/usr/bin/env python3
"""Locsoló Város – magyar népdalok népi zenekari hangszerelésben (a Mulatós Rádió számai).

A dallamok hagyományos magyar népdalok (közkincs); a lejegyzésük ABC-kottából jön (github.com/elek/abc).
A hangszerelést (akkordok, bőgő, kontra, cimbalom, prímás) ez a program készíti, a hangokat a FluidR3_GM
hangmintáiból keveri (github.com/gleitz/midi-js-soundfonts, CC BY 3.0). A kimenet a jatekok/locsolovaros/zene mappába kerül.

Használat:  NEPZENE_ABC=<elek/abc mappa> NEPZENE_SF=<midi-js-soundfonts/FluidR3_GM> python3 tools/nepzene.py [slug …]
Kell hozzá: numpy, ffmpeg."""
import os, re, sys, subprocess, numpy as np

ITT = os.path.dirname(os.path.abspath(__file__))
ABC = os.environ.get('NEPZENE_ABC', 'forras/abc'); SF = os.environ.get('NEPZENE_SF', 'forras/FluidR3_GM')
OUT = os.environ.get('NEPZENE_KI') or os.path.join(ITT, '..', 'jatekok', 'locsolovaros', 'zene'); SR = 44100

# ------------------------------------------------------------------ ABC-olvasó
SHARPS = 'FCGDAEB'; MAJ = {'C': 0, 'G': 1, 'D': 2, 'A': 3, 'E': 4, 'B': 5, 'F#': 6, 'C#': 7, 'F': -1, 'Bb': -2, 'Eb': -3, 'Ab': -4, 'Db': -5, 'Gb': -6}
MODE = {'': 0, 'maj': 0, 'ion': 0, 'm': -3, 'min': -3, 'aeo': -3, 'dor': -2, 'mix': -1, 'phr': -4, 'lyd': 1}
def keysig(k):
    m = re.match(r'\s*([A-G][#b]?)\s*([A-Za-z]*)', k); n = MAJ[m.group(1)] + MODE.get(m.group(2).lower()[:3], 0); acc = {}
    for i in range(abs(n)): acc[SHARPS[i] if n > 0 else SHARPS[::-1][i]] = 1 if n > 0 else -1
    return acc
SEMI = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def frac(s, d=1.0):
    if not s: return d
    m = re.match(r'(\d*)(/*)(\d*)', s); a = int(m.group(1)) if m.group(1) else 1
    if m.group(2): return a / (int(m.group(3)) if m.group(3) else 2 ** len(m.group(2)))
    return float(a)

def tune(fajl, cim):
    """→ (hangok [(kezdet, hossz, midi)], ütemhossz negyedben, ütemhatárok); az idő negyedhangban."""
    txt = open(os.path.join(ABC, fajl), encoding='utf-8').read(); blk = None
    for b in re.split(r'\n(?=X:)|\n\s*\n', txt):
        t = re.search(r'^T:\s*(.+)$', b, re.M)
        if t and t.group(1).strip().lower().startswith(cim.lower()): blk = b; break
    assert blk, 'nincs ilyen dal: ' + cim
    M, L, K, body = (4, 4), None, 'C', []
    for ln in blk.split('\n'):
        ln = ln.split('%')[0]
        if re.match(r'^[A-Za-z]:', ln):
            f, v = ln[0], ln[2:].strip()
            if f == 'M': M = (4, 4) if v.startswith('C') else tuple(int(x) for x in re.match(r'(\d+)/(\d+)', v).groups())
            elif f == 'L': L = frac(v.replace('1/', '/'), 1) if '/' in v else 1.0
            elif f == 'K': K = v
            continue
        body.append(ln)
    if L is None: L = 1 / 16 if M[0] / M[1] < .75 else 1 / 8
    unit = L * 4; sig = keysig(K); s = ' '.join(body); s = re.sub(r'"[^"]*"|\{[^}]*\}|![^!]*!|\[[A-Za-z]:[^\]]*\]', '', s)
    out, bars, t, acc, i, trip, tie, brk = [], [0.0], 0.0, {}, 0, 0, False, 0
    tok = re.compile(r"(\(\d)|([_^=]*)([A-Ga-gzx])([,']*)(\d*/*\d*)|([<>]+)|(-)|(\|\]|\|\||:\||\|:|\|)|(.)", re.S)
    for m in tok.finditer(s):
        if m.group(1): trip = int(m.group(1)[1]); continue
        if m.group(3):
            a, n, o, d = m.group(2), m.group(3), m.group(4), frac(m.group(5)) * unit
            if trip: d *= 2 / 3; trip -= 1
            if brk: d *= brk; brk = 0
            if n in 'zx': out.append([t, d, None]); t += d; tie = False; continue
            base = n.upper(); octv = (5 if n.islower() else 4) + o.count("'") - o.count(',')
            if a: acc[(base, octv)] = (a.count('^') - a.count('_')) if '=' not in a else 0
            al = acc.get((base, octv), sig.get(base, 0)); p = 12 * (octv + 1) + SEMI[base] + al
            if tie and out and out[-1][2] == p: out[-1][1] += d
            else: out.append([t, d, p])
            t += d; tie = False
        elif m.group(6):
            g = m.group(6); k = len(g); f = {1: (1.5, .5), 2: (1.75, .25)}[min(k, 2)]
            if g[0] == '<': f = f[::-1]
            if out: t -= out[-1][1]; out[-1][1] *= f[0]; t += out[-1][1]
            brk = f[1]
        elif m.group(7): tie = True
        elif m.group(8): acc = {}; (bars.append(t) if t > bars[-1] + 1e-6 else None)
    if t > bars[-1] + 1e-6: bars.append(t)
    return [tuple(x) for x in out], M[0] * 4 / M[1], bars

# ------------------------------------------------------------------ összhang
def harmonize(notes, bars, meter):
    """Ütemenként (4/4-ben félütemenként) egy akkord: [(kezdet, vég, alaphang (0–11), 'M' | 'm')]."""
    last = [n for n in notes if n[2] is not None][-1][2] % 12; pcs = {}
    for a, d, p in notes:
        if p is not None: pcs[p % 12] = pcs.get(p % 12, 0) + d
    minor = pcs.get((last + 3) % 12, 0) >= pcs.get((last + 4) % 12, 0)
    cand = [(0, 'm', .25), (5, 'm', .05), (7, 'M', .12), (3, 'M', .02), (10, 'M', 0), (8, 'M', -.05)] if minor else [(0, 'M', .25), (5, 'M', .08), (7, 'M', .12), (9, 'm', -.05), (2, 'm', -.1)]
    seg = []
    for b0, b1 in zip(bars, bars[1:]):
        n = 2 if b1 - b0 >= 3.5 else 1
        for k in range(n): seg.append((b0 + (b1 - b0) * k / n, b0 + (b1 - b0) * (k + 1) / n))
    ch = []
    for s0, s1 in seg:
        best = None
        for r, q, pri in cand:
            tones = {(last + r) % 12: 1.0, (last + r + (4 if q == 'M' else 3)) % 12: .9, (last + r + 7) % 12: 1.0}; sc = pri
            for a, d, p in notes:
                if p is None: continue
                o = min(a + d, s1) - max(a, s0)
                if o <= 0: continue
                w = o * (1.6 if abs(a - s0) < 1e-6 else 1); sc += w * tones.get(p % 12, -.7)
            if best is None or sc > best[0]: best = (sc, (last + r) % 12, q)
        ch.append([s0, s1, best[1], best[2]])
    ch[-1][2], ch[-1][3] = last, 'm' if minor else 'M'
    # zárlat: a záró tonika előtti szakasz domináns, ha a dallam ott a domináns hangjain jár (és nincs benne a tonika terce vagy a szubtonika)
    k = len(ch) - 1
    while k > 0 and ch[k - 1][2] == last and not any(p is not None and a < ch[k - 1][1] - 1e-6 and a + d > ch[k - 1][0] + 1e-6 and p % 12 != last for a, d, p in notes): k -= 1
    if k > 0:
        s0, s1 = ch[k - 1][0], ch[k - 1][1]; jo = rossz = 0.0
        for a, d, p in notes:
            o = min(a + d, s1) - max(a, s0)
            if p is None or o <= 0: continue
            if (p - last) % 12 in (7, 2, 11, 5): jo += o
            else: rossz += o
        if jo > rossz * 1.5: ch[k - 1][2], ch[k - 1][3] = (last + 7) % 12, 'M'
    return [tuple(c) for c in ch], last, minor

# ------------------------------------------------------------------ hangminták és keverés
NEV = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']; CACHE = {}
def minta(hangszer, p):
    k = (hangszer, p)
    if k not in CACHE:
        f = os.path.join(SF, f'{hangszer}-mp3', f'{NEV[p % 12]}{p // 12 - 1}.mp3')
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
        CACHE[k] = np.frombuffer(raw, dtype=np.float32).copy()
    return CACHE[k]

class Mix:
    def __init__(s, mp): s.L = np.zeros(int(mp * SR) + SR * 4, dtype=np.float32); s.R = np.zeros_like(s.L); s.rng = np.random.default_rng(7)
    def note(s, hangszer, p, t, d, g=1.0, pan=0.0, att=.004, rel=.07, emb=1.0):
        x = minta(hangszer, int(p)); n = min(len(x), int((d + rel) * SR));
        if n < 64: return
        y = x[:n].copy() * g * (1 + s.rng.uniform(-.08, .08)); a = max(1, int(att * SR)); y[:a] *= np.linspace(0, 1, a); r = min(n, int(rel * SR)); y[-r:] *= np.linspace(1, 0, r)
        i = max(0, int((t + s.rng.uniform(-.006, .006) * emb) * SR)); s.L[i:i + n] += y * np.sqrt(.5 * (1 - pan)); s.R[i:i + n] += y * np.sqrt(.5 * (1 + pan))
    def out(s, mp):
        n = int(mp * SR); L, R = s.L[:n + SR * 2], s.R[:n + SR * 2]
        # terem: exponenciálisan lecsengő zaj mint visszhang-válasz
        rng = np.random.default_rng(3); ir = rng.standard_normal(int(SR * 1.1)).astype(np.float32) * np.exp(-np.linspace(0, 6.5, int(SR * 1.1))).astype(np.float32); ir[:int(SR * .012)] = 0
        def rev(x):   # a visszhangba 250 Hz alatt nem megy jel (nem zúg a bőgő)
            N = 1 << int(np.ceil(np.log2(len(x) + len(ir)))); X = np.fft.rfft(x, N); X[:int(250 * N / SR)] = 0; return np.fft.irfft(X * np.fft.rfft(ir, N), N)[:len(x)].astype(np.float32)
        wL, wR = rev(L * .7 + R * .3), rev(R * .7 + L * .3); k = .2 * np.sqrt((L ** 2).mean() + (R ** 2).mean()) / max(1e-9, np.sqrt((wL ** 2).mean() + (wR ** 2).mean()))   # a terem a száraz jel alatt 14 dB-lel
        L2, R2 = L + k * wL, R + k * wR; pk = max(np.abs(L2).max(), np.abs(R2).max(), 1e-6)
        return np.stack([L2, R2], 1) / pk * .9

def render(slug, fajl, cim, bpm, stilus='csardas', emel=0, versszak=0):
    notes, meter, bars = tune(fajl, cim); chords, tonic, minor = harmonize(notes, bars, meter); hossz = bars[-1]
    mel = [p for a, d, p in notes if p is not None]; kozep = (min(mel) + max(mel)) / 2; okt = 12 * round((76 - kozep - emel) / 12)   # a prímás a′–a″ táján játszik
    spb0 = 60 / bpm; teljes = 0; terv = []   # (kezdő idő mp-ben, másodperc/negyed, szerep)
    versszak = max(3, min(9, round(128 / (hossz * spb0))))      # nagyjából két perc
    szerepek = ['bevezeto'] + [['prim', 'klarinet', 'harmonika', 'egyutt'][i % 4] for i in range(versszak - 1)] + ['egyutt']
    for i, sz in enumerate(szerepek):
        spb = spb0 * (1 if i < len(szerepek) - 1 or stilus == 'lassu' else .88)      # az utolsó versszak frissebb
        h = bars[-1] - bars[max(0, len(bars) - 3)] if sz == 'bevezeto' else hossz; terv.append((teljes, spb, sz, hossz - h)); teljes += h * spb
    mix = Mix(teljes + 3); T = emel
    for t0, spb, sz, kezd in terv:
        tt = lambda b: t0 + (b - kezd) * spb
        # dallam
        for a, d, p in notes:
            if p is None or a < kezd - 1e-6: continue
            dd = d * spb * (.96 if d * spb > .25 else .9)
            if sz in ('prim', 'egyutt', 'bevezeto'): mix.note('violin', p + okt + T, tt(a), dd, .78 if sz != 'bevezeto' else .6, -.22, att=.012, rel=.09)
            if sz in ('klarinet', 'egyutt'): mix.note('clarinet', p + okt + T - 12, tt(a), dd, .46 if sz == 'klarinet' else .26, .3, att=.01, rel=.08)
            if sz == 'harmonika': mix.note('accordion', p + okt + T, tt(a), dd, .8, .1, att=.008, rel=.08); mix.note('accordion', p + okt + T - 12, tt(a), dd, .45, .1, att=.008, rel=.08)
            if sz == 'klarinet' and d >= 1: mix.note('violin', p + okt + T - 12, tt(a), dd, .22, -.3, att=.05, rel=.15)
        # kíséret
        for s0, s1, r, q in chords:
            if s0 < kezd - 1e-6: continue
            r = (r + T) % 12; harm = 4 if q == 'M' else 3; b = 36 + r if 36 + r >= 40 else 48 + r; n = max(1, round(s1 - s0)); lep = (s1 - s0) / n
            for k in range(n):
                bt = s0 + k * lep
                if stilus == 'lassu':
                    if k % 2 == 0: mix.note('contrabass', b if k % 4 == 0 else b + 7 - (12 if b + 7 > 50 else 0), tt(bt), lep * spb * 1.9, .7, 0, att=.03, rel=.2)
                    for j, v in enumerate([r + 55 if r + 55 <= 64 else r + 43, r + 55 + harm if r + 55 + harm <= 67 else r + 43 + harm]): mix.note('viola', v, tt(bt), lep * spb * .95, .2 if k % 2 == 0 else .15, -.45 + j * .15, att=.06, rel=.18)
                    for j in range(4): mix.note('dulcimer', 60 + r + [0, harm, 7, 12][(k + j) % 4] - (12 if r > 6 else 0), tt(bt + j * lep / 4), lep * spb * .6, .42, .5, emb=2)
                else:   # esztam: bőgő a negyedre, kontra a negyed felére, cimbalom nyolcadokban bontva
                    mix.note('acoustic_bass', (b if k % 2 == 0 else b + 7 - (12 if b + 7 > 50 else 0)), tt(bt), lep * spb * .8, .56, .05, rel=.1)
                    mix.note('contrabass', b if k % 2 == 0 else b + 7 - (12 if b + 7 > 50 else 0), tt(bt), lep * spb * .55, .3, .05, att=.015, rel=.08)
                    for j, v in enumerate([r + 55 if r + 55 <= 64 else r + 43, r + 55 + harm if r + 55 + harm <= 67 else r + 43 + harm, r + 62 if r + 62 <= 71 else r + 50]): mix.note('viola', v, tt(bt + lep / 2), lep * spb * .3, .26, -.5 + j * .2, att=.008, rel=.06)
                    for j in range(2): mix.note('dulcimer', 60 + r + [0, 7, harm, 12][(2 * k + j) % 4] - (12 if r > 6 else 0), tt(bt + j * lep / 2), lep * spb * .5, .5, .55, emb=2)
    # záróakkord: kitartott tonika cimbalompergéssel
    veg = teljes; r = (tonic + T) % 12; harm = 3 if minor else 4
    for v, g in [(36 + r if 36 + r >= 40 else 48 + r, .6)]: mix.note('contrabass', v, veg, 1.6, g, 0, att=.02, rel=.5)
    for j, v in enumerate([55 + r, 55 + r + harm, 62 + r]): mix.note('viola', v if v <= 71 else v - 12, veg, 1.6, .25, -.4 + j * .2, att=.03, rel=.5)
    for j in range(10): mix.note('dulcimer', 60 + r + [0, harm, 7, 12][j % 4], veg + j * .07, .8, .5 * (1 - j / 14), .5)
    pcm = mix.out(teljes + 2.2); wav = f'/tmp/nepzene-{slug}.f32'; pcm.astype('<f4').tofile(wav); mp3 = os.path.join(OUT, slug + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', wav, '-map_metadata', '-1', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '96k', mp3], check=True); os.remove(wav)
    print(f'{slug}: {cim} | {teljes + 2.2:.0f} mp | {os.path.getsize(mp3) // 1024} KB | hangnem: {NEV[(tonic + T) % 12]}{"m" if minor else ""} | akkordok: ' + ' '.join(NEV[(r + T) % 12] + ('m' if q == 'm' else '') for _, _, r, q in chords))

DALOK = [   # (fájlnév a zene/ mappában, ABC-fájl, cím eleje, tempó (negyed/perc), stílus, transzponálás, versszakok)
    ('tavaszi-szel', 'tiszan-innen-dunan-tul.abc', 'Tavaszi szél vizet áraszt', 96, 'csardas', 0, 4),
    ('hull-a-szilva', 'tiszan-innen-dunan-tul.abc', 'Hull a szilva a fáról', 120, 'csardas', 0, 5),
    ('szeles-a-balaton', 'tiszan-innen-dunan-tul.abc', 'Széles a balaton', 116, 'csardas', 0, 4),
    ('a-horgosi-csarda', 'tiszan-innen-dunan-tul.abc', 'A horgosi csárda', 138, 'csardas', 0, 4),
    ('kocsmarosne', 'tiszan-innen-dunan-tul.abc', 'Kocsmárosné', 126, 'csardas', 0, 4),
    ('osszel-erik', 'tiszan-innen-dunan-tul.abc', 'Ősszel érik', 112, 'csardas', 0, 4),
    ('hazasodik-a-tucsok', 'tiszan-innen-dunan-tul.abc', 'Házasodik a tücsök', 132, 'csardas', 0, 5),
    ('megrakjak-a-tuzet', 'tiszan-innen-dunan-tul.abc', 'Megrakják a tüzet', 66, 'lassu', 0, 3),
    ('sarga-csikom', 'nefelejcs.abc', 'Sárga csikóm', 132, 'csardas', 0, 4),
    ('a-vig-egri-kaszarnyanak', 'tiszan-innen-dunan-tul.abc', 'A víg egri kaszárnyának', 120, 'csardas', 0, 4),
]
if __name__ == '__main__':
    for d in DALOK:
        if len(sys.argv) < 2 or d[0] in sys.argv[1:]: render(*d)
