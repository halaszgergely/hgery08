/* DEEP PRESSURE – a legénység alakja. A tartást (poz) a mozgásból számoljuk, de nem közvetlenül rajzoljuk ki:
   a test pontjai rugókon követik (ettől laza a járás), eszméletlenül vagy leütve pedig rongybabaként esnek (Test).
   Pontok: 0 fej, 1 váll, 2 csípő, 3 könyök (elöl), 4 kéz (elöl), 5 könyök (hátul), 6 kéz (hátul), 7 térd (elöl), 8 láb (elöl), 9 térd (hátul), 10 láb (hátul). */
import { rr } from './rajz-hajo.js?v=202612041214';
const sot = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${Math.min(255, (n >> 16) * k) | 0},${Math.min(255, ((n >> 8) & 255) * k) | 0},${Math.min(255, (n & 255) * k) | 0})`; };
const HAJ = ['#3a2a1e', '#1c1a1a', '#7a4a26', '#c9b48a'], clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random;
const RUD = [[0, 1, .24], [1, 2, .5], [1, 3, .3], [3, 4, .29], [1, 5, .3], [5, 6, .29], [2, 7, .45], [7, 8, .45], [2, 9, .45], [9, 10, .45]];
const RUGO = [330, 800, 1400, 300, 210, 300, 210, 600, 900, 600, 900], CSILL = [.32, .45, .7, .34, .28, .34, .28, .5, .7, .5, .7];

export function rajzTargy(c, t, x, y, ido) {
  c.save(); c.translate(x, y);
  if (t === 'rud') { c.fillStyle = '#2a3136'; rr(c, -.08, -.42, .16, .84, .04); c.fill(); c.fillStyle = '#6dffb0'; c.fillRect(-.04, -.32, .08, .64); c.fillStyle = '#c9a12c'; c.fillRect(-.09, -.42, .18, .07); c.fillRect(-.09, .35, .18, .07); }
  else if (t === 'loszer') { c.fillStyle = '#56603c'; rr(c, -.3, -.2, .6, .4, .04); c.fill(); c.strokeStyle = '#1a1d12'; c.lineWidth = .04; c.stroke(); c.fillStyle = '#d0a040'; c.fillRect(-.2, -.08, .4, .06); }
  else if (t === 'porolto') { c.fillStyle = '#c0362c'; rr(c, -.1, -.3, .2, .6, .07); c.fill(); c.fillStyle = '#1b1b1b'; c.fillRect(-.05, -.4, .1, .1); c.fillRect(0, -.38, .2, .05); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-.07, -.12, .14, .1); }
  else if (t === 'elsoseg') { c.fillStyle = '#e4e8e4'; rr(c, -.22, -.17, .44, .34, .05); c.fill(); c.fillStyle = '#2e9a5a'; c.fillRect(-.04, -.11, .08, .22); c.fillRect(-.11, -.04, .22, .08); }
  else if (t === 'lada') { c.fillStyle = '#37444c'; rr(c, -.36, -.26, .72, .52, .05); c.fill(); c.strokeStyle = '#0c1114'; c.lineWidth = .04; c.stroke(); c.fillStyle = '#c9a12c'; c.fillRect(-.36, -.05, .72, .1); c.fillStyle = Math.sin(ido * 6) > 0 ? '#ffb040' : '#5a3a10'; c.fillRect(.2, -.2, .08, .08); }
  c.restore();
}

/* a kívánt tartás: a 11 pont helye abban a koordinátában, amelyben az ember maga van (bent a hajóé, kint a világé) */
export function poz(e, t, ki) {
  const f = e.lep * 2.7, lendul = Math.min(1, Math.abs(e.vx) / 2.2), uszik = e.mod === 'uszik', maszik = e.mod === 'maszik', tant = e.tant || 0;
  let le, lh, ke, kh, dol = lendul * .09 + tant * .3 * Math.sin(t * 11 + e.i * 2);
  if (uszik) { const u = Math.sin(t * 5 + e.i); le = [.25 * u, .25 * u - .2]; lh = [-.25 * u, -.25 * u - .2]; const k = t * 2.6 + e.i; ke = [2.5 + Math.sin(k) * .7, 2.7 + Math.sin(k - .6) * .8]; kh = [2.2 + Math.sin(k + 3.1) * .7, 2.4 + Math.sin(k + 2.5) * .8]; if (e.kez === 'lada') { ke = [1.4, 1.9]; kh = [1.3, 1.8]; } dol = 0; }
  else if (maszik) { const u = Math.sin(f * 1.3); le = [.5 + u * .4, -.35 + u * .2]; lh = [.5 - u * .4, -.35 - u * .2]; ke = [2.45 + u * .35, 2.9 + u * .25]; kh = [2.45 - u * .35, 2.9 - u * .25]; dol = 0; }
  else { const s = Math.sin(f) * .62 * lendul, kn = Math.max(0, Math.sin(f + 1.1)) * .75 * lendul, kn2 = Math.max(0, Math.sin(f + 1.1 + Math.PI)) * .75 * lendul; le = [s, s - kn]; lh = [-s, -s - kn2]; ke = [-s * .75 + .08, -s * .75 + .35 + lendul * .2]; kh = [s * .75 - .05, s * .75 + .25 + lendul * .2];
    if (e.munka) { const r = Math.sin(t * 30) * .03; ke = [1.15 + r, 1.5 + r]; kh = [.75, 1.35]; } else if (e.gep) { ke = [.95, 1.5 + Math.sin(t * 3 + e.i) * .06]; kh = [.8, 1.45]; } else if (e.kez === 'lada' || e.kez === 'loszer') { ke = [.5, 1.5]; kh = [.4, 1.45]; } else if (e.kez) ke = [.35, 1.2];
    if (e.huz != null) { kh = [-.75, -.35]; dol += .18; }
    if (tant > .2) { ke = [ke[0] + tant * .7, ke[1] + tant * 1.1]; kh = [kh[0] - tant * .6, kh[1] - tant * .2]; } }
  // helyi pontok (x előre, y lefelé, a talp az origó)
  const P = ki, cs = -.9, vl = -1.38, veg = (i, x, y, a1, l1, a2, l2) => { const x1 = x + Math.sin(a1) * l1, y1 = y + Math.cos(a1) * l1; P[i * 2] = x1; P[i * 2 + 1] = y1; P[i * 2 + 2] = x1 + Math.sin(a2) * l2; P[i * 2 + 3] = y1 + Math.cos(a2) * l2; };
  P[0] = .01; P[1] = -1.62; P[2] = 0; P[3] = vl; P[4] = 0; P[5] = cs; veg(3, .04, vl, ke[0], .3, ke[1], .29); veg(5, -.03, vl, kh[0], .3, kh[1], .29); veg(7, .03, cs, le[0], .45, le[1], .45); veg(9, -.04, cs, lh[0], .45, lh[1], .45);
  if (dol) { const c = Math.cos(dol), s = Math.sin(dol); for (const i of [0, 1, 3, 4, 5, 6]) { const x = P[i * 2], y = P[i * 2 + 1] - cs; P[i * 2] = x * c - y * s; P[i * 2 + 1] = cs + x * s + y * c; } }
  if (uszik) { const d = clamp(-e.vy * .22, -.55, .55), th = 1.12 + d - (Math.abs(e.vy) < .3 && lendul < .3 ? .8 : 0), c = Math.cos(th), s = Math.sin(th), el = e.szoba < 0 ? -.8 : -.5; for (let i = 0; i < 11; i++) { const x = P[i * 2], y = P[i * 2 + 1] + .92; P[i * 2] = x * c - y * s; P[i * 2 + 1] = x * s + y * c + el; } }
  for (let i = 0; i < 11; i++) { P[i * 2] = e.x + e.arc * P[i * 2]; P[i * 2 + 1] += e.y; }
  return P;
}

/* egy ember teste: rugókon követi a tartást, petyhüdten pedig pontokból és rudakból álló rongybaba */
export class Test {
  constructor() { this.p = new Float32Array(22); this.o = new Float32Array(22); this.v = new Float32Array(22); this.c = new Float32Array(22); this.petyh = false; this.kel = 1; this.kint = null; }
  lep(J, e, dt, t, testek) {
    const p = this.p, o = this.o, v = this.v, c = poz(e, t, this.c), kint = e.szoba < 0, petyh = J.petyhudt(e);
    if (this.kint !== kint) { p.set(c); o.set(c); v.fill(0); this.kint = kint; this.petyh = petyh; this.kel = 1; if (petyh) for (let i = 0; i < 22; i++) o[i] = p[i] - (rnd() - .5) * .02; }
    if (!petyh) {
      if (this.petyh) { this.kel = 0; for (let i = 0; i < 22; i++) v[i] = (p[i] - o[i]) / dt; } this.kel = Math.min(1, this.kel + dt / .75); const kk = .05 + .95 * this.kel * this.kel, szilard = this.kel >= 1 && e.mod === 'all';
      for (let i = 0; i < 11; i++) { const x = i * 2, y = x + 1; if (i === 2 && this.kel >= 1 || (szilard && (i === 8 || i === 10))) { p[x] = c[x]; p[y] = c[y]; v[x] = v[y] = 0; continue; }
        const k = RUGO[i] * kk, cs = 2 * CSILL[i] * Math.sqrt(k); v[x] += ((c[x] - p[x]) * k - v[x] * cs) * dt; v[y] += ((c[y] - p[y]) * k - v[y] * cs) * dt; p[x] += v[x] * dt; p[y] += v[y] * dt;
        const dx = p[x] - c[x], dy = p[y] - c[y], d2 = dx * dx + dy * dy; if (d2 > 1 && this.kel >= 1) { p[x] = c[x]; p[y] = c[y]; v[x] = v[y] = 0; } }      // ha nagyon elszakadt (helyiségváltás), visszaugrik
    } else {
      if (!this.petyh) for (let i = 0; i < 11; i++) { o[i * 2] = p[i * 2] - (v[i * 2] + e.vx * (i < 2 ? 1.25 : 1) + (rnd() - .5) * .8) * dt; o[i * 2 + 1] = p[i * 2 + 1] - (v[i * 2 + 1] + (rnd() - .5) * .8) * dt; }
      const g = 9.8 * dt * dt, r = kint ? null : J.sz[e.szoba], vizY = r ? J.vizY(r) : -1e9, H = J.hajo, L = J.L, huzo = J.huzo(e), ht = huzo && testek[huzo.i];
      for (let i = 0; i < 11; i++) { const x = i * 2, y = x + 1, vizben = kint || p[y] > vizY, cs = vizben ? .9 : .988; const vx = (p[x] - o[x]) * cs, vy = (p[y] - o[y]) * cs; o[x] = p[x]; o[y] = p[y]; p[x] += vx; p[y] += vy + (kint ? g * .04 : vizben ? g * .1 : g); }
      // a csípő a szimuláció szerinti helyhez húz; ha vonszolják, a keze a húzó kezében van
      const lebeg = kint || (r && e.y < r.padlo - .25); p[4] += (e.x - p[4]) * (ht ? .06 : .12); if (lebeg) p[5] += (e.y - (kint ? .8 : .45) - p[5]) * .1;
      for (let it = 0; it < 5; it++) {
        if (ht) { p[8] += (ht.p[12] - p[8]) * .7; p[9] += (ht.p[13] - p[9]) * .7; }
        for (const [a, b, l] of RUD) { const dx = p[b * 2] - p[a * 2], dy = p[b * 2 + 1] - p[a * 2 + 1], d = Math.hypot(dx, dy) || 1e-6, k = (d - l) / d * .5; p[a * 2] += dx * k; p[a * 2 + 1] += dy * k; p[b * 2] -= dx * k; p[b * 2 + 1] -= dy * k; }
        { const dx = p[4] - p[0], dy = p[5] - p[1], d = Math.hypot(dx, dy) || 1e-6; if (d < .62) { const k = (d - .62) / d * .5; p[0] += dx * k; p[1] += dy * k; p[4] -= dx * k; p[5] -= dy * k; } }      // a nyak ne csukoljon össze
        for (const [a, b] of [[2, 8], [2, 10]]) { const dx = p[b * 2] - p[a * 2], dy = p[b * 2 + 1] - p[a * 2 + 1], d = Math.hypot(dx, dy) || 1e-6; if (d < .4) { const k = (d - .4) / d * .5; p[a * 2] += dx * k; p[a * 2 + 1] += dy * k; p[b * 2] -= dx * k; p[b * 2 + 1] -= dy * k; } }
        if (r) { const x0 = r.x + .07, x1 = r.x + r.w - .07; for (let i = 0; i < 11; i++) { const x = i * 2, y = x + 1, rad = i === 0 ? .14 : i === 2 || i === 1 ? .13 : .07, pl = r.padlo - .09 - rad; if (p[y] > pl) { p[y] = pl; p[x] = o[x] + (p[x] - o[x]) * .55; } if (p[y] < r.y + rad) p[y] = r.y + rad; if (p[x] < x0) p[x] = x0; else if (p[x] > x1) p[x] = x1; } }
        else for (const i of [0, 2, 8, 10]) { const x = i * 2, y = x + 1; if (L.s(p[x], p[y]) > -.02) { const n = L.n(p[x], p[y]); p[x] += n[0] * .08; p[y] += n[1] * .08; } }
      }
    }
    this.petyh = petyh;
  }
}
// a fej helye a tartásból (ha még nincs test): lámpához, szemhez
export function fejHely(e) { if (e.mod === 'uszik' && e.el && !e.eszm) return [e.x + e.arc * .75, e.y - (e.szoba < 0 ? .8 : .5) - .25]; if (!e.el || e.eszm) return [e.x + e.arc * 1.1, e.y - .2]; return [e.x + e.arc * .05, e.y - 1.62]; }

/* kirajzolás a test pontjaiból */
export function rajzEmber(c, e, t, P) {
  const buvar = e.ruha === 'buvar', el = !!e.el, ruha = el ? (buvar ? '#b97a2e' : e.szin) : '#565b5e', R1 = sot(ruha, .95), R0 = sot(ruha, .55), NAD = el ? (buvar ? '#7a4f1e' : '#2c343c') : '#3a3e41', N0 = el ? (buvar ? '#5a3a16' : '#1c2228') : '#2a2d2f', bor = el ? '#d8b08c' : '#8f8a84';
  const X = i => P[i * 2], Y = i => P[i * 2 + 1], vonal = (a, b, d, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X(a), Y(a)); c.lineTo(X(b), Y(b)); c.lineTo(X(d), Y(d)); c.stroke(); };
  c.lineCap = 'round'; c.lineJoin = 'round'; const tw = buvar ? .23 : .17, sz = Math.atan2(X(1) - X(2), -(Y(1) - Y(2))), hossz = Math.hypot(X(1) - X(2), Y(1) - Y(2));      // a törzs dőlése a függőlegestől
  vonal(1, 5, 6, buvar ? .15 : .11, R0); vonal(2, 9, 10, buvar ? .19 : .15, N0);
  c.save(); c.translate(X(2), Y(2)); c.rotate(sz); c.scale(e.arc, 1);
  if (buvar) { c.fillStyle = '#39434a'; rr(c, -.36, -hossz - .02, .17, .5, .07); c.fill(); c.fillStyle = '#c9a12c'; c.fillRect(-.36, -hossz + .1, .17, .05); }
  const tg = c.createLinearGradient(-tw, 0, tw, 0); tg.addColorStop(0, R0); tg.addColorStop(.6, R1); tg.addColorStop(1, sot(ruha, .8)); c.fillStyle = tg; rr(c, -tw, -hossz - .1, tw * 2, hossz + .16, .09); c.fill();
  c.fillStyle = N0; c.fillRect(-tw, -.06, tw * 2, .07); if (!buvar && el) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(tw - .1, -hossz + .02, .07, .1); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-tw + .02, -hossz + .18, tw * 2 - .04, .03); }
  c.restore();
  vonal(2, 7, 8, buvar ? .19 : .15, NAD); c.fillStyle = '#14181b'; for (const i of [10, 8]) { c.beginPath(); c.ellipse(X(i) + e.arc * .05, Y(i) - .02, .12, .07, 0, 0, 7); c.fill(); }
  // fej: a váll–fej irányba dől
  c.save(); c.translate(X(0), Y(0)); c.rotate(Math.atan2(X(0) - X(1), -(Y(0) - Y(1)))); c.scale(e.arc, 1);
  if (buvar) { c.fillStyle = '#8f6124'; c.beginPath(); c.arc(0, 0, .21, 0, 7); c.fill(); c.strokeStyle = '#3a2710'; c.lineWidth = .035; c.stroke(); c.fillStyle = '#0d1b22'; c.beginPath(); c.ellipse(.07, 0, .12, .13, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(130,220,240,.45)'; c.beginPath(); c.ellipse(.09, -.03, .08, .07, -.4, 0, 7); c.fill(); c.fillStyle = '#d8dcd0'; c.fillRect(.02, -.27, .1, .07); c.fillStyle = '#3a2710'; c.fillRect(-.2, .17, .4, .06); }
  else { c.fillStyle = bor; c.fillRect(-.045, .1, .09, .1); c.beginPath(); c.arc(0, 0, .135, 0, 7); c.fill(); c.fillStyle = HAJ[e.i % 4]; c.beginPath(); c.arc(-.015, -.02, .14, 2.5, 5.9); c.lineTo(.01, -.04); c.closePath(); c.fill();
    if (e.szerep === 'Kapitány') { c.fillStyle = '#1d2a36'; c.beginPath(); c.arc(-.01, -.06, .145, Math.PI, 0); c.fill(); c.fillRect(-.03, -.075, .22, .035); c.fillStyle = '#c9a12c'; c.fillRect(.02, -.13, .05, .04); }
    if (e.i % 4 === 2) { c.fillStyle = HAJ[2]; c.beginPath(); c.ellipse(-.16, .04, .05, .1, .3, 0, 7); c.fill(); }
    c.fillStyle = '#1a1410'; if (el && !e.eszm) c.fillRect(.065, -.02, .028, .028); else c.fillRect(.055, -.005, .045, .012); }
  c.restore();
  vonal(1, 3, 4, buvar ? .15 : .11, R1); c.fillStyle = buvar ? '#3a2710' : bor; c.beginPath(); c.arc(X(4), Y(4), .055, 0, 7); c.fill();
  if (e.munka === 1) { c.fillStyle = '#2a3035'; c.save(); c.translate(X(4), Y(4)); c.scale(e.arc, 1); c.rotate(-.3); rr(c, -.03, -.05, .3, .09, .03); c.fill(); c.fillStyle = '#c9a12c'; c.fillRect(.22, -.03, .1, .05); c.restore(); }
  else if (e.munka === 3) { c.fillStyle = '#2a3035'; c.save(); c.translate(X(4), Y(4)); c.scale(e.arc, 1); rr(c, -.04, -.06, .36, .12, .03); c.fill(); c.fillStyle = '#9aa6ae'; c.fillRect(.3, -.02, .16, .04); c.restore(); }
  else if (e.munka === 2 || e.kez) rajzTargy(c, e.munka === 2 ? 'porolto' : e.kez, X(4) + e.arc * (e.kez === 'lada' || e.kez === 'loszer' ? .12 : .04), Y(4) + (e.kez === 'rud' ? -.1 : 0), t);
}
