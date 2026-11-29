/* MÉLYNYOMÁS – a külvilág rajza: víz, sziklafal (előre kiszámolt csempékben), állomások, roncs, élőlények. */
import { TS } from './szint.js?v=202611291137';
import { LENY } from './adat.js?v=202611291137';
import { rr, folt as foltS } from './rajz-hajo.js?v=202611291137';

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

export class Vilag {
  constructor(L) {
    this.L = L; this.ch = new Map(); this.T = zajCsempe(L.seed % 9973 + 5); this.V = new Float32Array((N + 2) * (N + 2)); this.ora = 0;
    const R = mkRnd(L.seed % 7919 + 3); this.ho = Array.from({ length: 150 }, () => [R(), R(), .25 + R() * .75, R()]);
    // háttérfal: távoli, sötét sziklaalakok ismételhető csempén
    const f = this.fal = document.createElement('canvas'); f.width = f.height = 512; const fc = f.getContext('2d'), T = this.T, im = fc.createImageData(512, 512);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const a = T[((y >> 1) << 8) | (x >> 1)], b = T[(((y * 2) & 255) << 8) | ((x * 2) & 255)], v = a + (b - .5) * .25, i = (y * 512 + x) * 4, k = clamp((v - .47) * 9, 0, 1); im.data[i] = 9 + b * 14; im.data[i + 1] = 22 + b * 22; im.data[i + 2] = 30 + b * 26; im.data[i + 3] = k * 150; }
    fc.putImageData(im, 0, 0);
  }
  /* egy szikladarab kiszámítása képpontonként: sűrűség → felszíni sáv, megvilágítás, rétegek, üledék, moha */
  epit(cx, cy) {
    const L = this.L, D = L.d, LW = L.W, LH = L.H, W1 = LW + 1, V = this.V, S = N + 2, T = this.T; let mn = 9, mx = -9;
    for (let j = 0; j < S; j++) { const fy = (cy * CS + (j - .5) / PR) / TS, y0 = Math.floor(fy), ty = fy - y0, sor = j * S;
      for (let i = 0; i < S; i++) { const fx = (cx * CS + (i - .5) / PR) / TS, x0 = Math.floor(fx); let v = 1;
        if (x0 >= 0 && y0 >= 0 && x0 < LW && y0 < LH) { const tx = fx - x0, k = y0 * W1 + x0; v = (D[k] * (1 - tx) + D[k + 1] * tx) * (1 - ty) + (D[k + W1] * (1 - tx) + D[k + W1 + 1] * tx) * ty; }
        V[sor + i] = v; if (v < mn) mn = v; if (v > mx) mx = v; } }
    const ch = { h: this.ora, cv: null, tomor: mn > .95, ures: mx < -.01, feny: [] }; if (ch.tomor || ch.ures) return ch;
    const cv = ch.cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), im = c.createImageData(N, N), px = im.data;
    for (let j = 0; j < N; j++) { const gy = cy * N + j, wy = cy * CS + j / PR, sor = (j + 1) * S + 1, cyf = gy / 8, cy0 = Math.floor(cyf), cty = cyf - cy0, r0 = (cy0 & 255) << 8, r1 = ((cy0 + 1) & 255) << 8, fr = (gy & 255) << 8;
      for (let i = 0; i < N; i++) { const v = V[sor + i]; if (v < -.004) continue;
        const gx = cx * N + i, gxd = V[sor + i + 1] - V[sor + i - 1], gyd = V[sor + i + S] - V[sor + i - S], gl = Math.hypot(gxd, gyd) || 1e-6, nx = -gxd / gl, ny = -gyd / gl;
        const fine = T[fr | (gx & 255)], cxf = gx / 8, cx0 = Math.floor(cxf), ctx_ = cxf - cx0, a0 = cx0 & 255, a1 = (cx0 + 1) & 255, co = (T[r0 | a0] * (1 - ctx_) + T[r0 | a1] * ctx_) * (1 - cty) + (T[r1 | a0] * (1 - ctx_) + T[r1 | a1] * ctx_) * cty;
        const e = v < .16 ? 1 - v / .16 : 0, lam = Math.max(0, -.3 * nx - .95 * ny), also = Math.max(0, ny);
        const szem = (((gx * 73856093) ^ (gy * 19349663)) >>> 0) % 251 / 251, reteg = Math.sin(wy * 2.1 + co * 11 + fine * 2.5), god = fine < .36 ? (.36 - fine) * 3.2 : 0;
        let br = .36 + co * .26 + (fine - .5) * .5 + (szem - .5) * .13 - god; br += e * (.18 + .62 * lam - .12 * also) + (reteg > .55 ? .07 : reteg < -.7 ? -.06 : 0) * (1 - e * .6);
        if (v < .035) br *= .5 + v / .07;
        const uled = e * lam * clamp(co * 2.2 - .5, 0, 1), moha = e * clamp((co - .56) * 7, 0, 1) * (1 - lam * .6);
        let r = (92 + 66 * uled - 34 * moha) * br, g = (102 + 30 * uled + 26 * moha) * br, b = (116 - 22 * uled - 22 * moha) * br;
        const mely = clamp((v - .22) / .6, 0, 1), m2 = mely * mely; r = r * (1 - m2) + 9 * m2; g = g * (1 - m2) + 11 * m2; b = b * (1 - m2) + 14 * m2;
        const k = (j * N + i) * 4; px[k] = r; px[k + 1] = g; px[k + 2] = b; px[k + 3] = clamp(v * 260 + .5, 0, 1) * 255;
        if (v > .004 && v < .03 && ((gx * 7349 + gy * 9151) % 6007) === 0 && ch.feny.length < 16) ch.feny.push([cx * CS + i / PR + nx * .3, wy + ny * .3, .5 + fine]);
      } }
    c.putImageData(im, 0, 0); return ch;
  }
  // a látható szikladarabok kirajzolása (világkoordinátás vásznon); képkockánként legfeljebb egy új darab készül
  szikla(c, x0, y0, x1, y1, elore) {
    const a = Math.floor(x0 / CS), b = Math.floor(y0 / CS), a1 = Math.floor(x1 / CS), b1 = Math.floor(y1 / CS); let epult = this.ch.size ? 0 : -99; this.ora++; this.lathato = [];
    for (let cy = b; cy <= b1; cy++) for (let cx = a; cx <= a1; cx++) { const k = cx + ',' + cy; let ch = this.ch.get(k);
      if (!ch) { if (epult >= 1) { c.fillStyle = '#090b0e'; c.fillRect(cx * CS, cy * CS, CS, CS); continue; } ch = this.epit(cx, cy); this.ch.set(k, ch); epult++; }
      ch.h = this.ora; if (ch.ures) continue; if (ch.tomor) { c.fillStyle = '#090b0e'; c.fillRect(cx * CS - .02, cy * CS - .02, CS + .04, CS + .04); continue; }
      c.drawImage(ch.cv, cx * CS, cy * CS, CS + .03, CS + .03); this.lathato.push(ch); }
    if (epult <= 0 && elore) { const cx = Math.floor((elore[0]) / CS), cy = Math.floor(elore[1] / CS), k = cx + ',' + cy; if (!this.ch.has(k)) this.ch.set(k, this.epit(cx, cy)); }
    if (this.ch.size > 26) { let rk = null, rh = 1e18; for (const [k, ch] of this.ch) if (ch.h < rh) { rh = ch.h; rk = k; } this.ch.delete(rk); }
  }
  // víz, távoli fal, fénypászmák, lebegő üledék (képernyő-koordinátában)
  hatter(c, cam, z, W, H, melyseg, t) {
    const m = clamp(melyseg / 420, 0, 1), g = c.createLinearGradient(0, 0, 0, H), mix = (a, b) => Math.round(a + (b - a) * m);
    g.addColorStop(0, `rgb(${mix(16, 3)},${mix(74, 16)},${mix(92, 24)})`); g.addColorStop(1, `rgb(${mix(5, 1)},${mix(30, 5)},${mix(44, 9)})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const p = c.createPattern(this.fal, 'repeat'), s = z * .09; p.setTransform(new DOMMatrix([s, 0, 0, s, W / 2 - cam.x * z * .55, H / 2 - cam.y * z * .55])); c.globalAlpha = .75 - m * .25; c.fillStyle = p; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    if (melyseg < 260) { c.globalCompositeOperation = 'lighter'; const a = (1 - melyseg / 260) * .07; for (let i = 0; i < 7; i++) { const x = ((i * 377 + 90 - cam.x * z * .3) % (W + 800) + W + 800) % (W + 800) - 400, w = 60 + (i * 53) % 120, sz = Math.sin(t * .2 + i) * 30; const gg = c.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, `rgba(150,230,255,${a})`); gg.addColorStop(1, 'rgba(150,230,255,0)'); c.fillStyle = gg; c.beginPath(); c.moveTo(x, -10); c.lineTo(x + w, -10); c.lineTo(x + w - 260 + sz, H); c.lineTo(x - 300 + sz, H); c.closePath(); c.fill(); } c.globalCompositeOperation = 'source-over'; }
    for (const [u, v, par, h] of this.ho) { const x = (((u * W * 1.3 - cam.x * z * par * .5 + Math.sin(t * .3 + h * 9) * 14) % W) + W) % W, y = (((v * H * 1.3 - cam.y * z * par * .5 + t * 5 * par) % H) + H) % H, r = (.6 + par * 1.5) * z / 40; c.fillStyle = `rgba(190,225,235,${.05 + par * .2})`; c.fillRect(x, y, r, r); }
  }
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
  c.save(); c.translate(cr.x, cr.y); c.rotate(halott ? a + cr.ido * .1 : a); if (Math.cos(a) < 0 !== halott) c.scale(1, -1); if (halott) c.globalAlpha = Math.min(1, cr.ido / 2) * .8;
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
  const a = Math.atan2(cr.vy, cr.vx || .001), ca = Math.cos(a), sa = Math.sin(a), f = Math.cos(a) < 0 ? -1 : 1, hely = (lx, ly) => [cr.x + lx * ca - ly * f * sa, cr.y + lx * sa + ly * f * ca];
  if (cr.t === 'fogas') { for (let i = 0; i < 4; i++) { const p = hely(-.35 + i * .2, .03); pont(p[0], p[1], .22, '120,255,220', .55); } const p = hely(.36, -.1); pont(p[0], p[1], .3, '200,255,240', .9); }
  else { const p = hely(2.25, -.3); pont(p[0], p[1], .8, '255,180,70', .95); for (let i = 0; i < 6; i++) { const q = hely(-1.4 + i * .68, -.75); pont(q[0], q[1], .4, '255,150,60', .2 + .25 * Math.sin(t * 2 + i)); } }
}
