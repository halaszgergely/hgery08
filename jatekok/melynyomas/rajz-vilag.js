/* MÉLYNYOMÁS – a külvilág rajza: víz, sziklafal (előre kiszámolt csempékben), állomások, roncs, élőlények. */
import { TS } from './szint.js?v=202611291433';
import { LENY } from './adat.js?v=202611291433';
import { rr, folt as foltS } from './rajz-hajo.js?v=202611291433';

export const CS = 48, PR = 16, N = CS * PR;                 // egy szikladarab mérete (m), felbontása (képpont/m)
const mkRnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function zajCsempe(seed) {   // 256×256-os, ismételhető zaj
  const R = mkRnd(seed), T = new Float32Array(65536);
  for (const [per, amp] of [[4, .5], [8, .25], [16, .15], [32, .1]]) { const g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = R(); const cs = 256 / per;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const fx = x / cs, fy = y / cs, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
      T[y * 256 + x] += amp * ((g[y0 * per + x0] * (1 - sx) + g[y0 * per + x1] * sx) * (1 - sy) + (g[y1 * per + x0] * (1 - sx) + g[y1 * per + x1] * sx) * sy); } }
  return T;
}
export const szoveg = (c, s, x, y, m, st = '700', igaz = 'left') => { c.save(); c.translate(x, y); c.scale(m / 100, m / 100); c.font = st + ' 100px "Bahnschrift","DIN Condensed","Arial Narrow",sans-serif'; c.textAlign = igaz; c.fillText(s, 0, 0); c.restore(); };

/* a négy szakasz négy tája: a szikla, az üledék, a bevonat, az erek és a növényzet színei, a víz árnyalata */
export const TAJ = [
  { k: [92, 102, 116], k2: [84, 110, 114], u: [158, 132, 94], m: [58, 128, 90], er: [150, 172, 182], erF: 0, n: ['#2f7a4e', '#49a468', '#d9824a', '#c95a7a', '#3f8f6a', '#d8c9a0', '#cfd3c8'], kr: ['#5fb8c9', '#b8ecf2'], fs: '150,255,225', viz: [[16, 74, 92], [5, 30, 44]],
    padlo: ['hinar', 'hinar', 'hinar', 'cso', 'legyezo', 'bimbo', 'tuske'], plafon: ['inda', 'inda', 'tuske', 'bimbo'], fal: ['polc', 'kagylo', 'hinar', 'kristaly'] },
  { k: [120, 98, 86], k2: [100, 86, 94], u: [172, 124, 82], m: [156, 88, 60], er: [228, 152, 72], erF: 0, n: ['#8a5a3a', '#b97a4a', '#e0b060', '#d85a48', '#a06a4a', '#e8d8b0', '#e0d6c4'], kr: ['#d99a3a', '#ffe0a0'], fs: '255,195,115', viz: [[30, 72, 68], [8, 27, 29]],
    padlo: ['cso', 'cso', 'legyezo', 'legyezo', 'tuske', 'kristaly', 'hinar'], plafon: ['tuske', 'tuske', 'inda', 'kagylo'], fal: ['polc', 'polc', 'kagylo', 'kristaly'] },
  { k: [94, 90, 124], k2: [114, 92, 132], u: [132, 122, 154], m: [92, 72, 156], er: [196, 126, 255], erF: 1, n: ['#3f5fae', '#6a8ae0', '#b07ae0', '#e070c0', '#5a6ad0', '#c8c0e8', '#d8d0f0'], kr: ['#9a5cf0', '#e8c8ff'], fs: '205,155,255', viz: [[26, 42, 98], [6, 10, 36]],
    padlo: ['kristaly', 'kristaly', 'bimbo', 'legyezo', 'tuske', 'cso'], plafon: ['kristaly', 'inda', 'tuske', 'bimbo'], fal: ['kristaly', 'polc', 'kagylo'] },
  { k: [72, 74, 88], k2: [58, 60, 74], u: [98, 92, 98], m: [124, 52, 46], er: [255, 112, 52], erF: 1, n: ['#6a2a2a', '#a04038', '#e8e8f0', '#f0f0ff', '#803a3a', '#d0c8c8', '#e0e0e8'], kr: ['#e04a3a', '#ffc0a0'], fs: '255,125,85', viz: [[14, 27, 54], [2, 5, 13]],
    padlo: ['tuske', 'tuske', 'bimbo', 'legyezo', 'kristaly', 'cso'], plafon: ['tuske', 'tuske', 'inda', 'kristaly'], fal: ['kristaly', 'kagylo', 'tuske'] }
];
function sejtCsempe(seed) {   // ismételhető sejtes zaj: a tömbök közti repedés (E) és a tömb saját árnyalata (R)
  const R = mkRnd(seed), G = 8, cs = 256 / G, px = new Float32Array(G * G), py = new Float32Array(G * G), pr = new Float32Array(G * G), E = new Float32Array(65536), Rv = new Float32Array(65536);
  for (let i = 0; i < G * G; i++) { px[i] = R(); py[i] = R(); pr[i] = R(); }
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const gx = Math.floor(x / cs), gy = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9, r1 = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = gx + i, cy = gy + j, k = ((cy + G) % G) * G + (cx + G) % G, dx = (cx + px[k]) * cs - x, dy = (cy + py[k]) * cs - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; r1 = pr[k]; } else if (d < d2) d2 = d; }
    E[y * 256 + x] = (Math.sqrt(d2) - Math.sqrt(d1)) / cs; Rv[y * 256 + x] = r1; }
  return [E, Rv];
}

export class Vilag {
  constructor(L, taj = 0) {
    this.L = L; this.B = TAJ[taj % TAJ.length]; this.ch = new Map(); this.T = zajCsempe(L.seed % 9973 + 5); [this.WE, this.WR] = sejtCsempe(L.seed % 6131 + 11); this.V = new Float32Array((N + 2) * (N + 2)); this.ora = 0; this.lathato = [];
    const R = mkRnd(L.seed % 7919 + 3); this.ho = Array.from({ length: 150 }, () => [R(), R(), .25 + R() * .75, R()]);
    // háttérfal: távoli, sötét sziklaalakok ismételhető csempén
    const f = this.fal = document.createElement('canvas'); f.width = f.height = 512; const fc = f.getContext('2d'), T = this.T, im = fc.createImageData(512, 512), vz = this.B.viz[0];
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const a = T[((y >> 1) << 8) | (x >> 1)], b = T[(((y * 2) & 255) << 8) | ((x * 2) & 255)], e = this.WE[((y & 255) << 8) | (x & 255)], v = a + (b - .5) * .25, i = (y * 512 + x) * 4, k = clamp((v - .47) * 9, 0, 1), s = (.5 + b * .7) * (e < .05 ? .6 : 1); im.data[i] = vz[0] * .6 * s; im.data[i + 1] = vz[1] * .42 * s; im.data[i + 2] = vz[2] * .42 * s; im.data[i + 3] = k * 165; }
    fc.putImageData(im, 0, 0);
  }
  /* egy szikladarab kiszámítása képpontonként: tömbök és repedések, rétegek, erek, felszíni sáv megvilágítással, üledék és bevonat; közben kijelöli a növényzet és a kristályok helyét */
  epit(cx, cy) {
    const L = this.L, D = L.d, LW = L.W, LH = L.H, W1 = LW + 1, V = this.V, S = N + 2, T = this.T, WE = this.WE, WR = this.WR, B = this.B, K = B.k, K2 = B.k2, U = B.u, M = B.m, ER = B.er; let mn = 9, mx = -9;
    for (let j = 0; j < S; j++) { const fy = (cy * CS + (j - .5) / PR) / TS, y0 = Math.floor(fy), ty = fy - y0, sor = j * S;
      for (let i = 0; i < S; i++) { const fx = (cx * CS + (i - .5) / PR) / TS, x0 = Math.floor(fx); let v = 1;
        if (x0 >= 0 && y0 >= 0 && x0 < LW && y0 < LH) { const tx = fx - x0, k = y0 * W1 + x0; v = (D[k] * (1 - tx) + D[k + 1] * tx) * (1 - ty) + (D[k + W1] * (1 - tx) + D[k + W1 + 1] * tx) * ty; }
        V[sor + i] = v; if (v < mn) mn = v; if (v > mx) mx = v; } }
    const ch = { h: this.ora, cx, cy, cv: null, mem: null, tomor: mn > .95, ures: mx < -.01, feny: [], disz: [] }; if (ch.tomor || ch.ures) return ch;
    const cv = ch.cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), im = c.createImageData(N, N), px = im.data;
    for (let j = 0; j < N; j++) { const gy = cy * N + j, wy = cy * CS + j / PR, sor = (j + 1) * S + 1, cyf = gy / 8, cy0 = Math.floor(cyf), cty = cyf - cy0, r0 = (cy0 & 255) << 8, r1 = ((cy0 + 1) & 255) << 8, fr = (gy & 255) << 8, fr2 = ((gy >> 2) & 255) << 8;
      for (let i = 0; i < N; i++) { const v = V[sor + i]; if (v < -.004) continue;
        const gx = cx * N + i, gxd = V[sor + i + 1] - V[sor + i - 1], gyd = V[sor + i + S] - V[sor + i - S], gl = Math.hypot(gxd, gyd) || 1e-6, nx = -gxd / gl, ny = -gyd / gl;
        const fine = T[fr | (gx & 255)], cxf = gx / 8, cx0 = Math.floor(cxf), ctx_ = cxf - cx0, a0 = cx0 & 255, a1 = (cx0 + 1) & 255, co = (T[r0 | a0] * (1 - ctx_) + T[r0 | a1] * ctx_) * (1 - cty) + (T[r1 | a0] * (1 - ctx_) + T[r1 | a1] * ctx_) * cty;
        const ed = WE[fr | (gx & 255)], tomb = WR[fr | (gx & 255)], i2 = fr2 | ((gx >> 2) & 255), ed2 = WE[i2], tomb2 = WR[i2];
        const e = v < .16 ? 1 - v / .16 : 0, lam = Math.max(0, -.3 * nx - .95 * ny), also = Math.max(0, ny), h = ((gx * 73856093) ^ (gy * 19349663)) >>> 0, szem = h % 251 / 251;
        const reteg = Math.sin(wy * 1.9 + co * 12 + tomb2 * 2.5), sav = reteg > .35 ? 1 : 0;
        let br = .33 + co * .2 + (fine - .5) * .3 + (szem - .5) * .12 + (tomb - .5) * .2 + (tomb2 - .5) * .12; br += e * (.18 + .62 * lam - .12 * also) + (sav ? .05 : -.03) * (1 - e * .6);
        if (ed < .075) br *= .5 + ed / .15; if (ed2 < .02) br *= .78; if (v < .035) br *= .5 + v / .07; else if (v < .06 && lam > .25) br += .16 * lam;
        const uled = e * lam * clamp(co * 2.2 - .5, 0, 1), moha = e * clamp((co - .56) * 7, 0, 1) * (1 - lam * .6), er = ed2 > .02 && ed2 < .05 && co + tomb2 * .4 > .72 ? 1 - Math.abs(ed2 - .035) / .015 : 0, s2 = sav * .5 * (1 - uled - moha), s1 = 1 - uled - moha - s2;
        let r = (K[0] * s1 + K2[0] * s2 + U[0] * uled + M[0] * moha) * br, g = (K[1] * s1 + K2[1] * s2 + U[1] * uled + M[1] * moha) * br, b = (K[2] * s1 + K2[2] * s2 + U[2] * uled + M[2] * moha) * br;
        if (er > 0) { const w = er * (B.erF ? .85 : .6); r += (ER[0] * (B.erF ? 1 : .8) - r) * w; g += (ER[1] * (B.erF ? 1 : .8) - g) * w; b += (ER[2] * (B.erF ? 1 : .8) - b) * w; }
        const mely = clamp((v - .24) / .62, 0, 1), m2 = mely * mely * (er > 0 && B.erF ? .55 : 1); r = r * (1 - m2) + 9 * m2; g = g * (1 - m2) + 11 * m2; b = b * (1 - m2) + 14 * m2;
        const k = (j * N + i) * 4; px[k] = r; px[k + 1] = g; px[k + 2] = b; px[k + 3] = clamp(v * 260 + .5, 0, 1) * 255;
        if (v > 0 && v < .014) { const wx = cx * CS + i / PR; if (h % 61 === 0 && ch.disz.length < 130) this.ujDisz(ch, wx, wy, nx, ny, (h >>> 8) % 1000 / 1000, (h >>> 18) % 1000 / 1000); else if (h % 4801 === 0 && ch.feny.length < 40) ch.feny.push([wx + nx * .3, wy + ny * .3, .5 + fine, B.fs]); }
        else if (er > .8 && B.erF && v < .5 && h % 1499 === 0 && ch.feny.length < 40) ch.feny.push([cx * CS + i / PR, wy, .7, ER.join(',')]);
      } }
    c.putImageData(im, 0, 0);
    // emlékkép: kicsinyített, kivilágosított változat – ez marad meg halványan, ha a szikla kikerül a látómezőből
    const mc = ch.mem = document.createElement('canvas'); mc.width = mc.height = CS * 2; const m = mc.getContext('2d'); m.drawImage(cv, 0, 0, CS * 2, CS * 2); m.globalCompositeOperation = 'source-atop'; m.fillStyle = 'rgba(120,150,172,.42)'; m.fillRect(0, 0, CS * 2, CS * 2);
    return ch;
  }
  ujDisz(ch, x, y, nx, ny, h, g) {
    const B = this.B, lista = ny < -.45 ? B.padlo : ny > .45 ? B.plafon : B.fal, t = lista[Math.floor(h * lista.length) % lista.length], d = { t, x, y, a: Math.atan2(nx, -ny), h: (h * 7.31) % 1, g, f: ny > .45 ? 1 : 0 };
    ch.disz.push(d); if (ch.feny.length >= 40) return;
    if (t === 'bimbo') { const l = .5 + d.h * .9; ch.feny.push([x + nx * l, y + ny * l, .55, B.fs]); } else if (t === 'kristaly' && (B.erF || g > .6)) ch.feny.push([x + nx * .6, y + ny * .6, .8, B.erF ? B.er.join(',') : B.fs]);
  }
  // a látható szikladarabok összegyűjtése; képkockánként legfeljebb egy új darab készül
  elokeszit(x0, y0, x1, y1, elore) {
    const a = Math.floor(x0 / CS), b = Math.floor(y0 / CS), a1 = Math.floor(x1 / CS), b1 = Math.floor(y1 / CS); let epult = this.ch.size ? 0 : -99; this.ora++; const Lh = this.lathato; Lh.length = 0; this.hiany = [];
    for (let cy = b; cy <= b1; cy++) for (let cx = a; cx <= a1; cx++) { const k = cx + ',' + cy; let ch = this.ch.get(k);
      if (!ch) { if (epult >= 1) { this.hiany.push(cx, cy); continue; } ch = this.epit(cx, cy); this.ch.set(k, ch); epult++; }
      ch.h = this.ora; Lh.push(ch); }
    if (epult <= 0 && elore) { const cx = Math.floor((elore[0]) / CS), cy = Math.floor(elore[1] / CS), k = cx + ',' + cy; if (!this.ch.has(k)) this.ch.set(k, this.epit(cx, cy)); }
    if (this.ch.size > 30) { let rk = null, rh = 1e18; for (const [k, ch] of this.ch) if (ch.h < rh) { rh = ch.h; rk = k; } this.ch.delete(rk); }
  }
  szikla(c) {
    for (let i = 0; i < this.hiany.length; i += 2) { c.fillStyle = '#090b0e'; c.fillRect(this.hiany[i] * CS, this.hiany[i + 1] * CS, CS, CS); }
    for (const ch of this.lathato) { if (ch.ures) continue; if (ch.tomor) { c.fillStyle = '#090b0e'; c.fillRect(ch.cx * CS - .02, ch.cy * CS - .02, CS + .04, CS + .04); } else c.drawImage(ch.cv, ch.cx * CS, ch.cy * CS, CS + .03, CS + .03); }
  }
  // növényzet, kristályok, cseppkövek: a szikla mögé rajzolva a tövük eltűnik a falban
  diszek(c, t, x0, y0, x1, y1) { const B = this.B; c.lineCap = 'round'; c.lineJoin = 'round'; for (const ch of this.lathato) for (const d of ch.disz) if (d.x > x0 - 6 && d.x < x1 + 6 && d.y > y0 - 6 && d.y < y1 + 6) rajzDisz(c, d, t, B); }
  // víz, távoli fal, fénypászmák, lebegő üledék (képernyő-koordinátában)
  hatter(c, cam, z, W, H, melyseg, t) {
    const m = clamp(melyseg / 420, 0, 1), g = c.createLinearGradient(0, 0, 0, H), [f, a] = this.B.viz, mix = (v, k) => Math.round(v * (1 - m * k));
    g.addColorStop(0, `rgb(${mix(f[0], .8)},${mix(f[1], .78)},${mix(f[2], .74)})`); g.addColorStop(1, `rgb(${mix(a[0], .8)},${mix(a[1], .82)},${mix(a[2], .8)})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const p = c.createPattern(this.fal, 'repeat'), s = z * .09; p.setTransform(new DOMMatrix([s, 0, 0, s, W / 2 - cam.x * z * .55, H / 2 - cam.y * z * .55])); c.globalAlpha = .75 - m * .25; c.fillStyle = p; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    if (melyseg < 260) { c.globalCompositeOperation = 'lighter'; const al = (1 - melyseg / 260) * .07; for (let i = 0; i < 7; i++) { const x = ((i * 377 + 90 - cam.x * z * .3) % (W + 800) + W + 800) % (W + 800) - 400, w = 60 + (i * 53) % 120, sz = Math.sin(t * .2 + i) * 30; const gg = c.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, `rgba(150,230,255,${al})`); gg.addColorStop(1, 'rgba(150,230,255,0)'); c.fillStyle = gg; c.beginPath(); c.moveTo(x, -10); c.lineTo(x + w, -10); c.lineTo(x + w - 260 + sz, H); c.lineTo(x - 300 + sz, H); c.closePath(); c.fill(); } c.globalCompositeOperation = 'source-over'; }
    for (const [u, v, par, h] of this.ho) { const x = (((u * W * 1.3 - cam.x * z * par * .5 + Math.sin(t * .3 + h * 9) * 14) % W) + W) % W, y = (((v * H * 1.3 - cam.y * z * par * .5 + t * 5 * par) % H) + H) % H, r = (.6 + par * 1.5) * z / 40; c.fillStyle = `rgba(190,225,235,${.05 + par * .2})`; c.fillRect(x, y, r, r); }
  }
}
/* egy dísz kirajzolása: az origó a sziklafelszínen van, a „felfelé” (–y) a fal kifelé mutató iránya */
function rajzDisz(c, d, t, B) {
  const n = B.n, h = d.h, g = d.g, leng = Math.sin(t * 1.05 + d.x * .37 + d.y * .21), kd = `rgb(${B.k[0] * .34 | 0},${B.k[1] * .34 | 0},${B.k[2] * .36 | 0})`, kl = `rgb(${B.k[0] * .8 | 0},${B.k[1] * .8 | 0},${B.k[2] * .82 | 0})`;
  c.save(); c.translate(d.x, d.y); c.rotate(d.a);
  switch (d.t) {
    case 'hinar': { const db = 2 + Math.floor(g * 3); for (let k = 0; k < db; k++) { const o = (k - (db - 1) / 2) * .24, l = (1.5 + h * 3.6) * (.65 + ((k * 37 + 3) % 10) / 28), s = Math.sin(t * 1.05 + d.x * .37 + k * 1.3) * l * .1 * (d.f ? -1 : 1);
        c.strokeStyle = n[0]; c.lineWidth = .13; c.beginPath(); c.moveTo(o, .25); c.bezierCurveTo(o + s * .2, -l * .4, o + s * 1.2, -l * .7, o + s * 1.6, -l); c.stroke();
        c.fillStyle = n[1]; for (let j = 1; j <= 4; j++) { const q = j / 5, y = -l * q, x = o + s * 1.6 * q * q, ir = j % 2 ? 1 : -1; c.beginPath(); c.ellipse(x + ir * .17, y - .05, .2, .065, -ir * .55 + s * .2, 0, 7); c.fill(); } } break; }
    case 'cso': { const db = 3 + Math.floor(g * 3); for (let k = 0; k < db; k++) { const x = (k - (db - 1) / 2) * .25 + ((k * 13) % 5 - 2) * .02, m = .35 + ((k * 53 + (h * 97 | 0)) % 10) / 10 * .95, w = .09 + ((k * 7) % 3) * .02; c.fillStyle = n[2]; rr(c, x - w, -m, w * 2, m + .25, .05); c.fill(); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + w * .3, -m + .05, w * .7, m); c.fillStyle = '#0c0e10'; c.beginPath(); c.ellipse(x, -m + .01, w * .75, .04, 0, 0, 7); c.fill(); if (k % 2) { c.strokeStyle = n[3]; c.lineWidth = .025; for (let j = -2; j <= 2; j++) { c.beginPath(); c.moveTo(x, -m); c.lineTo(x + j * .06 + leng * .02, -m - .16 - (j & 1) * .04); c.stroke(); } } } break; }
    case 'legyezo': { const R = .8 + h * 1.15, sz = .78, fd = leng * .05; c.fillStyle = n[3]; c.globalAlpha = .24; c.beginPath(); c.moveTo(0, .15); c.arc(0, 0, R, -Math.PI / 2 - sz + fd, -Math.PI / 2 + sz + fd); c.closePath(); c.fill(); c.globalAlpha = 1; c.strokeStyle = n[3]; c.lineWidth = .05;
      for (let k = -3; k <= 3; k++) { const a = -Math.PI / 2 + k * sz / 3.2 + fd, l = R * (.82 + ((k + 7) * 31 % 10) / 55); c.beginPath(); c.moveTo(0, .15); c.quadraticCurveTo(Math.cos(a) * l * .5 + k * .03, Math.sin(a) * l * .5, Math.cos(a) * l, Math.sin(a) * l); c.stroke(); }
      c.lineWidth = .028; for (const q of [.45, .72]) { c.beginPath(); c.arc(0, 0, R * q, -Math.PI / 2 - sz * .9 + fd, -Math.PI / 2 + sz * .9 + fd); c.stroke(); } break; }
    case 'kristaly': { const db = 3 + Math.floor(g * 2.4); for (let k = 0; k < db; k++) { const a = (k - (db - 1) / 2) * .44 + (h - .5) * .35, l = .55 + ((k * 71 + (g * 97 | 0)) % 10) / 10 * 1.25, w = .13 + l * .09; c.save(); c.rotate(a);
        c.fillStyle = B.kr[0]; c.beginPath(); c.moveTo(-w, .2); c.lineTo(-w * .7, -l * .72); c.lineTo(0, -l); c.lineTo(w * .7, -l * .72); c.lineTo(w, .2); c.closePath(); c.fill();
        c.fillStyle = B.kr[1]; c.globalAlpha = .5; c.beginPath(); c.moveTo(0, .2); c.lineTo(0, -l); c.lineTo(w * .7, -l * .72); c.lineTo(w, .2); c.closePath(); c.fill(); c.globalAlpha = 1; c.restore(); } break; }
    case 'bimbo': { const l = .5 + h * .9, s = leng * .12; c.strokeStyle = n[0]; c.lineWidth = .06; c.beginPath(); c.moveTo(0, .2); c.quadraticCurveTo(s * .3, -l * .6, s, -l); c.stroke(); c.fillStyle = `rgb(${B.fs})`; c.beginPath(); c.arc(s, -l, .13 + g * .09, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(s - .04, -l - .04, .04, 0, 7); c.fill(); break; }
    case 'tuske': { const w = .32 + g * .5, l = (d.f ? 1.1 : .7) + h * (d.f ? 2.8 : 1.9), d0 = (g - .5) * .5; c.fillStyle = kd; c.beginPath(); c.moveTo(-w, .35); c.lineTo(d0, -l); c.lineTo(w, .35); c.closePath(); c.fill(); c.fillStyle = kl; c.globalAlpha = .55; c.beginPath(); c.moveTo(-w * .2, .35); c.lineTo(d0, -l); c.lineTo(-w, .35); c.closePath(); c.fill(); c.globalAlpha = 1;
      if (g > .5) { c.fillStyle = kd; c.beginPath(); c.moveTo(w * .5, .35); c.lineTo(w * 1.3 + d0, -l * .45); c.lineTo(w * 1.9, .35); c.closePath(); c.fill(); } break; }
    case 'inda': { const db = 3 + Math.floor(g * 3); c.lineWidth = .05; for (let k = 0; k < db; k++) { const o = (k - (db - 1) / 2) * .22, l = 1 + ((k * 29 + (h * 97 | 0)) % 10) / 10 * 3.1, s = Math.sin(t * .9 + d.x * .4 + k * 1.7) * l * .09; c.strokeStyle = n[4]; c.beginPath(); c.moveTo(o, .2); c.quadraticCurveTo(o - s * .4, -l * .55, o + s, -l); c.stroke(); c.fillStyle = `rgb(${B.fs})`; c.beginPath(); c.arc(o + s, -l, .055, 0, 7); c.fill(); } break; }
    case 'polc': { const db = 2 + Math.floor(g * 2); for (let k = 0; k < db; k++) { const o = (k - (db - 1) / 2) * .55, w = .26 + ((k * 17 + (h * 97 | 0)) % 10) / 40, m = .2 + h * .16; c.fillStyle = n[5]; c.beginPath(); c.ellipse(o, .05, w, m, 0, Math.PI, Math.PI * 2); c.fill(); c.fillStyle = n[2]; c.globalAlpha = .55; c.beginPath(); c.ellipse(o, .05, w * .7, m * .55, 0, Math.PI, Math.PI * 2); c.fill(); c.globalAlpha = 1; } break; }
    case 'kagylo': { const db = 5 + Math.floor(g * 4); for (let k = 0; k < db; k++) { const o = ((k * 47 + (h * 97 | 0)) % 20 - 10) * .06, r = .06 + (k * 13 % 5) * .015, y = -.02 - (k * 7 % 3) * .05; c.fillStyle = n[6]; c.beginPath(); c.arc(o, y, r, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(o, y, r * .4, 0, 7); c.fill(); } break; }
  }
  c.restore();
}

/* ----- állomás: a járat mennyezetébe horgonyzott telep ----- */
export function rajzAllomas(c, p, nev, t) {
  const x = p[0], y = p[1] - 18, lg = (x0, y0, x1, y1, a, b) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  for (const dx of [-15, -6, 6, 15]) { c.fillStyle = lg(x + dx - .7, 0, x + dx + .7, 0, '#39454d', '#151b20'); c.fillRect(x + dx - .7, y - 34, 1.4, 31); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = .12; for (let k = 0; k < 10; k++) { c.beginPath(); c.moveTo(x + dx - .7, y - 34 + k * 3); c.lineTo(x + dx + .7, y - 31 + k * 3); c.stroke(); } }
  c.fillStyle = '#1a2126'; c.fillRect(x - 15, y - 12, 30, .7); c.fillRect(x - 15, y - 22, 30, .5);
  c.fillStyle = lg(0, y - 5, 0, y + 5, '#5a6a75', '#1d262c'); rr(c, x - 20, y - 5, 40, 10, 2.4); c.fill(); c.strokeStyle = '#0b1014'; c.lineWidth = .3; c.stroke();
  c.save(); rr(c, x - 20, y - 5, 40, 10, 2.4); c.clip(); for (let k = -19; k < 20; k += 2.6) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + k, y - 5, .08, 10); } c.fillStyle = 'rgba(120,56,32,.35)'; c.fillRect(x - 20, y + 3.4, 40, 1.6); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x - 20, y - 4.9, 40, .25); c.restore();
  for (let k = -4; k <= 4; k++) { if (Math.abs(k) < 2) continue; c.fillStyle = '#0b1014'; rr(c, x + k * 3.6 - 1.1, y - .2, 2.2, 1.7, .5); c.fill(); c.fillStyle = (k + 9) % 3 ? '#e6b765' : '#3a4a52'; rr(c, x + k * 3.6 - .9, y, 1.8, 1.3, .4); c.fill(); }
  c.fillStyle = '#10161a'; rr(c, x - 10, y - 3.9, 20, 2.3, .3); c.fill(); c.fillStyle = '#e9d8a6'; szoveg(c, nev.toUpperCase(), x, y - 2.15, 1.5, '700', 'center');
  c.fillStyle = lg(0, y + 5, 0, y + 9, '#3d4a53', '#161d22'); rr(c, x - 7, y + 4.6, 14, 3.6, .8); c.fill(); c.stroke();
  c.fillStyle = '#20282e'; c.fillRect(x - 1.6, y + 8.2, 3.2, 2.6); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#15181b' : '#c9a12c'; c.fillRect(x - 1.8 + i * .6, y + 10.6, .6, .4); }
  c.fillStyle = '#1a2126'; c.fillRect(x - 17, y - 9, .3, 4); c.fillRect(x + 12, y - 11, .25, 6); c.fillRect(x + 11.2, y - 11, 1.8, .3);
  for (const dx of [-13, 0, 13]) { c.fillStyle = '#12181c'; c.beginPath(); c.moveTo(x + dx - .9, y + 5); c.lineTo(x + dx + .9, y + 5); c.lineTo(x + dx + 1.3, y + 6.1); c.lineTo(x + dx - 1.3, y + 6.1); c.closePath(); c.fill(); }
}
export function allomasFenyek(p) { const x = p[0], y = p[1] - 18; return [[x - 13, y + 6.2], [x, y + 11.2], [x + 13, y + 6.2]]; }
export function rajzAllomasFeny(c, p, t) {
  const x = p[0], y = p[1] - 18, folt = (fx, fy, r, col, a) => foltS(c, fx, fy, r, col, a);
  for (const [fx, fy] of allomasFenyek(p)) folt(fx, fy, 2.2, '255,240,200', .7);
  for (let k = -4; k <= 4; k++) if (Math.abs(k) >= 2 && (k + 9) % 3) folt(x + k * 3.6, y + .65, 1.8, '255,190,90', .3);
  const v = Math.sin(t * 3) > .2 ? .9 : .1; folt(x - 19.6, y - 4.4, 1.6, '255,60,40', v); folt(x + 19.6, y - 4.4, 1.6, '255,60,40', v); folt(x - 1.9, y + 10.8, .7, '90,255,140', .7); folt(x + 1.9, y + 10.8, .7, '90,255,140', .7);
}
/* ----- roncs: félig eltemetett hajótest ----- */
export function rajzRoncs(c, ro) {
  c.save(); c.translate(ro.x - 1, ro.y + 6.5); c.rotate(-.2); const g = c.createLinearGradient(0, -3, 0, 3.4); g.addColorStop(0, '#5b4a3c'); g.addColorStop(1, '#17120f'); c.fillStyle = g;
  c.beginPath(); c.moveTo(-9, -.4); c.quadraticCurveTo(-8, -3.1, -2, -3.1); c.lineTo(5.2, -3.1); c.lineTo(6.1, -1.9); c.lineTo(5.3, -.9); c.lineTo(6.6, .2); c.lineTo(5.6, 1.4); c.lineTo(6.2, 3.1); c.lineTo(-3, 3.1); c.quadraticCurveTo(-8.4, 3, -9, -.4); c.closePath(); c.fill(); c.strokeStyle = '#0a0807'; c.lineWidth = .22; c.stroke();
  c.save(); c.clip(); for (let k = -8; k < 6; k += 1.5) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(k, -3.2, .1, 6.4); } c.fillStyle = 'rgba(150,70,34,.32)'; c.fillRect(-9, .6, 16, 2.6); c.fillStyle = '#060809'; c.beginPath(); c.ellipse(-3, -.3, 1.5, 1.1, .2, 0, 7); c.fill(); c.beginPath(); c.ellipse(2.4, .9, .9, .7, 0, 0, 7); c.fill(); c.restore();
  c.fillStyle = '#3b3027'; c.beginPath(); c.moveTo(-4.5, -3.1); c.lineTo(-4, -4.8); c.lineTo(-1.4, -4.6); c.lineTo(-1, -3.1); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#2a211b'; c.fillRect(-2.9, -6.2, .14, 1.5);
  c.fillStyle = 'rgba(230,220,200,.3)'; szoveg(c, 'K-09', -8, 2.4, 1.0); c.restore();
}
export function rajzLada(c, x, y, t) { c.save(); c.translate(x, y - .3); c.rotate(.12); c.fillStyle = '#37444c'; rr(c, -.42, -.3, .84, .6, .06); c.fill(); c.strokeStyle = '#0c1114'; c.lineWidth = .05; c.stroke(); c.fillStyle = '#c9a12c'; c.fillRect(-.42, -.06, .84, .12); c.fillStyle = '#0c1114'; c.fillRect(-.12, -.2, .24, .12); c.restore(); }

/* ----- élőlények ----- */
export function rajzLeny(c, cr, t) {
  const D = LENY[cr.t], halott = cr.all === 'halott', a = Math.atan2(cr.vy, cr.vx || .001), u = Math.sin(cr.fazis * 2.4);
  if (cr.t === 'angolna') return rajzAngolna(c, cr, t, halott);
  c.save(); c.translate(cr.x, cr.y); c.rotate(halott ? a + cr.ido * .1 : a); if (Math.cos(a) < 0 !== halott) c.scale(1, -1); if (cr.fo) c.scale(1.45, 1.45); if (halott) c.globalAlpha = Math.min(1, cr.ido / 2) * .8;
  if (cr.t === 'fogas') {
    c.fillStyle = '#2b5650'; c.beginPath(); c.moveTo(-.5, 0); c.lineTo(-1.0, -.32 + u * .14); c.lineTo(-.84, u * .1); c.lineTo(-1.0, .32 + u * .14); c.closePath(); c.fill();
    const g = c.createLinearGradient(0, -.3, 0, .3); g.addColorStop(0, '#76b3a4'); g.addColorStop(.55, '#3f6f68'); g.addColorStop(1, '#c9d6c8'); c.fillStyle = g; c.beginPath(); c.moveTo(-.6, u * .05); c.quadraticCurveTo(-.1, -.36, .5, -.16); c.lineTo(.72, -.04); c.lineTo(.42, .04); c.lineTo(.7, .2); c.quadraticCurveTo(0, .38, -.6, u * .05); c.closePath(); c.fill(); c.strokeStyle = '#0f1f1f'; c.lineWidth = .035; c.stroke();
    c.fillStyle = '#2b5650'; c.beginPath(); c.moveTo(-.25, -.22); c.lineTo(-.05, -.5); c.lineTo(.2, -.24); c.closePath(); c.fill();
    c.fillStyle = '#f2f4ea'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(.44 + i * .065, -.035); c.lineTo(.47 + i * .065, .05); c.lineTo(.5 + i * .065, -.03); c.fill(); c.beginPath(); c.moveTo(.44 + i * .06, .1); c.lineTo(.47 + i * .06, .03); c.lineTo(.5 + i * .06, .13); c.fill(); }
    c.fillStyle = '#081010'; c.beginPath(); c.arc(.36, -.1, .06, 0, 7); c.fill();
  } else {
    const fk = u * .5; c.fillStyle = '#3a2f24'; c.beginPath(); c.moveTo(-2.2, 0); c.quadraticCurveTo(-3.0, -.4 + fk, -3.7, -1.3 + fk); c.quadraticCurveTo(-3.3, fk * .6, -3.7, 1.3 + fk); c.quadraticCurveTo(-3.0, .4 + fk, -2.2, 0); c.fill();
    c.fillStyle = '#3a2f24'; c.beginPath(); c.moveTo(.6, .8); c.quadraticCurveTo(.1, 1.9 + u * .2, -.9, 1.7 + u * .2); c.quadraticCurveTo(-.2, 1.2, -.2, .8); c.fill();
    const g = c.createLinearGradient(0, -1.2, 0, 1.2); g.addColorStop(0, '#8a7558'); g.addColorStop(.5, '#5c4a36'); g.addColorStop(1, '#b9a98a'); c.fillStyle = g; c.beginPath(); c.moveTo(-2.5, fk * .2); c.bezierCurveTo(-1.4, -1.2, 1.2, -1.45, 2.4, -.7); c.quadraticCurveTo(2.95, -.2, 2.8, .3); c.bezierCurveTo(1.6, 1.3, -1.2, 1.1, -2.5, fk * .2); c.closePath(); c.fill(); c.strokeStyle = '#1a140e'; c.lineWidth = .08; c.stroke();
    for (let i = 0; i < 6; i++) { const px = -1.7 + i * .68, w = .52 + (i < 3 ? i * .05 : (5 - i) * .05); const pg = c.createLinearGradient(px, -1.3, px + .7, -.2); pg.addColorStop(0, '#a8926c'); pg.addColorStop(1, '#4a3c2b'); c.fillStyle = pg; c.beginPath(); c.moveTo(px, -.25); c.quadraticCurveTo(px + .1, -1.0 - w, px + .78, -.9 - w * .5); c.quadraticCurveTo(px + .9, -.5, px + .7, -.15); c.closePath(); c.fill(); c.stroke(); }
    c.strokeStyle = '#1a140e'; c.lineWidth = .1; c.beginPath(); c.moveTo(2.82, .22); c.quadraticCurveTo(2.2, .5, 1.5, .3); c.stroke();
    c.lineWidth = .06; c.strokeStyle = '#6b5a44'; for (let i = 0; i < 4; i++) { const s = i < 2 ? -1 : 1, k = i % 2; c.beginPath(); c.moveTo(2.7, .1 * s); c.bezierCurveTo(3.3, s * (.3 + k * .3) + u * .2, 3.7, s * (.9 + k * .4) - u * .2, 4.0 + k * .3, s * (1.2 + k * .5) + Math.sin(cr.fazis * 1.7 + i) * .3); c.stroke(); }
    c.fillStyle = '#0c0a08'; c.beginPath(); c.arc(2.25, -.3, .15, 0, 7); c.fill();
    if (cr.hp < D.hp) { c.fillStyle = 'rgba(120,20,20,.75)'; for (let i = 0; i < D.hp - cr.hp && i < 6; i++) { c.beginPath(); c.ellipse(-1.2 + i * .62, .15 + (i % 2) * .4, .2, .12, .4, 0, 7); c.fill(); } }
  }
  c.restore();
}
function gerinc(cr) {   // az angolna teste a megtett út mentén, egyenletes közökkel
  const P = [[cr.x, cr.y]], ny = cr.nyom; let ux = cr.x, uy = cr.y, marad = .4;
  for (let i = 1; i < ny.length && P.length < 36; i++) { let dx = ny[i][0] - ux, dy = ny[i][1] - uy, d = Math.hypot(dx, dy); while (d >= marad && P.length < 36) { ux += dx / d * marad; uy += dy / d * marad; P.push([ux, uy]); d -= marad; marad = .4; dx = ny[i][0] - ux; dy = ny[i][1] - uy; } marad -= d; ux = ny[i][0]; uy = ny[i][1]; }
  return P;
}
function rajzAngolna(c, cr, t, halott) {
  const P = gerinc(cr), n = P.length; if (n < 3) return; const B = [], J = []; cr._g = P;
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = (.5 * Math.pow(1 - i / n, .6) + .05) * (i < 2 ? .7 + i * .15 : 1), hl = halott ? 0 : Math.sin(i * .5 - cr.fazis * 2) * .16 * (i / n); P[i] = [P[i][0] + nx * hl, P[i][1] + ny * hl]; B.push([P[i][0] + nx * w, P[i][1] + ny * w]); J.push([P[i][0] - nx * w, P[i][1] - ny * w]); }
  c.save(); if (halott) c.globalAlpha = Math.min(1, cr.ido / 2) * .8; const g = c.createLinearGradient(P[0][0], P[0][1] - 1, P[0][0], P[0][1] + 1); g.addColorStop(0, '#4a3a86'); g.addColorStop(1, '#1c1438'); c.fillStyle = '#2a1f55';
  c.beginPath(); c.moveTo(B[0][0], B[0][1]); for (let i = 1; i < n; i++) c.lineTo(B[i][0], B[i][1]); for (let i = n - 1; i >= 0; i--) c.lineTo(J[i][0], J[i][1]); c.closePath(); c.fill(); c.strokeStyle = '#0d0920'; c.lineWidth = .07; c.stroke();
  c.strokeStyle = 'rgba(120,100,200,.5)'; c.lineWidth = .06; c.beginPath(); for (let i = 1; i < n - 1; i++) c.lineTo((P[i][0] + B[i][0]) / 2, (P[i][1] + B[i][1]) / 2); c.stroke();
  const a = Math.atan2(P[0][1] - P[1][1], P[0][0] - P[1][0]); c.translate(P[0][0], P[0][1]); c.rotate(a); if (Math.cos(a) < 0) c.scale(1, -1);
  c.fillStyle = '#34276a'; c.beginPath(); c.moveTo(-.4, -.5); c.quadraticCurveTo(.5, -.6, 1.2, -.12); c.lineTo(.3, .0); c.lineTo(1.1, .28); c.quadraticCurveTo(.4, .6, -.4, .5); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#efeaff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(.4 + i * .15, -.04 - i * .012); c.lineTo(.46 + i * .15, .1); c.lineTo(.52 + i * .15, -.05 - i * .012); c.fill(); }
  c.restore();
}
// az élőlények világító részei (összeadó rajzolással)
export function rajzLenyFeny(c, cr, t) {
  if (cr.all === 'halott') return; const D = LENY[cr.t], pont = (x, y, r, col, a) => foltS(c, x, y, r, col, a);
  if (cr.t === 'angolna') { const P = cr._g; if (!P) return; for (let i = 1; i < P.length; i += 2) pont(P[i][0], P[i][1], .55, '170,130,255', .25 + .6 * Math.max(0, Math.sin(i * .55 - t * 5))); pont(P[0][0], P[0][1], 1.1, '220,190,255', .7); return; }
  const a = Math.atan2(cr.vy, cr.vx || .001), ca = Math.cos(a), sa = Math.sin(a), f = Math.cos(a) < 0 ? -1 : 1, k = cr.fo ? 1.45 : 1, hely = (lx, ly) => [cr.x + (lx * ca - ly * f * sa) * k, cr.y + (lx * sa + ly * f * ca) * k];
  if (cr.t === 'fogas') { for (let i = 0; i < 4; i++) { const p = hely(-.35 + i * .2, .03); pont(p[0], p[1], .22, '120,255,220', .55); } const p = hely(.36, -.1); pont(p[0], p[1], .3, '200,255,240', .9); }
  else { const p = hely(2.25, -.3); pont(p[0], p[1], .8, '255,180,70', .95); for (let i = 0; i < 6; i++) { const q = hely(-1.4 + i * .68, -.75); pont(q[0], q[1], .4, '255,150,60', .2 + .25 * Math.sin(t * 2 + i)); } }
}

/* ----- küldetéstárgyak a hajón kívül: ásványlelőhely és jeladó ----- */
export function rajzKint(c, o, t) {
  c.save(); c.translate(o.x, o.y + .5);
  if (o.t === 'asvany') { const el = o.m > 0; for (let k = 0; k < 5; k++) { const a = (k - 2) * .42, l = (el ? .7 + (k * 37 % 10) / 10 * .9 : .25 + (k % 2) * .12), w = .17; c.save(); c.rotate(a); c.fillStyle = el ? '#e0a83a' : '#6a5a3a'; c.beginPath(); c.moveTo(-w, .2); c.lineTo(-w * .6, -l * .75); c.lineTo(0, -l); c.lineTo(w * .6, -l * .75); c.lineTo(w, .2); c.closePath(); c.fill(); if (el) { c.fillStyle = 'rgba(255,240,190,.6)'; c.beginPath(); c.moveTo(0, .2); c.lineTo(0, -l); c.lineTo(w * .6, -l * .75); c.lineTo(w, .2); c.closePath(); c.fill(); } c.restore(); } }
  else { const jo = o.m <= 0; c.fillStyle = '#2b343b'; c.beginPath(); c.moveTo(-1.3, .4); c.lineTo(-.25, -1); c.lineTo(.25, -1); c.lineTo(1.3, .4); c.closePath(); c.fill(); c.strokeStyle = '#0c1115'; c.lineWidth = .08; c.stroke(); c.fillStyle = '#4a5861'; c.fillRect(-.14, -3.4, .28, 2.5); c.fillStyle = '#c9a12c'; c.fillRect(-.3, -1.2, .6, .16);
    c.fillStyle = '#20282e'; rr(c, -.5, -2.5, 1, .7, .1); c.fill(); c.fillStyle = jo ? '#5cff8a' : '#3a1a16'; c.fillRect(-.36, -2.36, .72, .16); c.fillStyle = jo ? (Math.sin(t * 5) > 0 ? '#aaffc8' : '#2a6a40') : '#7a2018'; c.beginPath(); c.arc(0, -3.6, .2, 0, 7); c.fill();
    c.strokeStyle = '#4a5861'; c.lineWidth = .06; c.beginPath(); c.moveTo(0, -3.3); c.lineTo(-.9, -2.7); c.moveTo(0, -3.3); c.lineTo(.9, -2.7); c.stroke(); if (!jo && o.m < 1) { c.fillStyle = '#0c1115'; c.fillRect(-.6, -4.2, 1.2, .14); c.fillStyle = '#ffb64a'; c.fillRect(-.6, -4.2, 1.2 * (1 - o.m), .14); } }
  if (o.t === 'asvany' && o.m > 0 && o.m < 1) { c.fillStyle = '#0c1115'; c.fillRect(-.6, -2.1, 1.2, .14); c.fillStyle = '#ffb64a'; c.fillRect(-.6, -2.1, 1.2 * (1 - o.m), .14); }
  c.restore();
}
