/* MÉLYNYOMÁS – a legénység rajza: csontokból felépített, mozgás közben számolt alakok (méterben). */
import { rr } from './rajz-hajo.js?v=202611291137';
const sot = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${Math.min(255, (n >> 16) * k) | 0},${Math.min(255, ((n >> 8) & 255) * k) | 0},${Math.min(255, (n & 255) * k) | 0})`; };
const HAJ = ['#3a2a1e', '#1c1a1a', '#7a4a26', '#c9b48a'];
function vegtag(c, x, y, a1, l1, a2, l2, w, col) {   // szögek a függőlegestől, előre pozitív
  const x1 = x + Math.sin(a1) * l1, y1 = y + Math.cos(a1) * l1, x2 = x1 + Math.sin(a2) * l2, y2 = y1 + Math.cos(a2) * l2;
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke(); return [x2, y2];
}
export function rajzTargy(c, t, x, y, ido) {
  c.save(); c.translate(x, y);
  if (t === 'rud') { c.fillStyle = '#2a3136'; rr(c, -.08, -.42, .16, .84, .04); c.fill(); c.fillStyle = '#6dffb0'; c.fillRect(-.04, -.32, .08, .64); c.fillStyle = '#c9a12c'; c.fillRect(-.09, -.42, .18, .07); c.fillRect(-.09, .35, .18, .07); }
  else if (t === 'loszer') { c.fillStyle = '#56603c'; rr(c, -.3, -.2, .6, .4, .04); c.fill(); c.strokeStyle = '#1a1d12'; c.lineWidth = .04; c.stroke(); c.fillStyle = '#d0a040'; c.fillRect(-.2, -.08, .4, .06); }
  else if (t === 'porolto') { c.fillStyle = '#c0362c'; rr(c, -.1, -.3, .2, .6, .07); c.fill(); c.fillStyle = '#1b1b1b'; c.fillRect(-.05, -.4, .1, .1); c.fillRect(0, -.38, .2, .05); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-.07, -.12, .14, .1); }
  else if (t === 'elsoseg') { c.fillStyle = '#e4e8e4'; rr(c, -.22, -.17, .44, .34, .05); c.fill(); c.fillStyle = '#2e9a5a'; c.fillRect(-.04, -.11, .08, .22); c.fillRect(-.11, -.04, .22, .08); }
  else if (t === 'lada') { c.fillStyle = '#37444c'; rr(c, -.36, -.26, .72, .52, .05); c.fill(); c.strokeStyle = '#0c1114'; c.lineWidth = .04; c.stroke(); c.fillStyle = '#c9a12c'; c.fillRect(-.36, -.05, .72, .1); c.fillStyle = Math.sin(ido * 6) > 0 ? '#ffb040' : '#5a3a10'; c.fillRect(.2, -.2, .08, .08); }
  c.restore();
}
/* az alak a talppontjához képest készül; uszás közben a test közepe körül fordul el */
export function rajzEmber(c, e, t) {
  const buvar = e.ruha === 'buvar', el = !!e.el, fekszik = !el || e.eszm, f = e.lep * 2.7, lendul = Math.min(1, Math.abs(e.vx) / 2.2), uszik = e.mod === 'uszik' && !fekszik, maszik = e.mod === 'maszik' && !fekszik;
  const ruha = el ? (buvar ? '#b97a2e' : e.szin) : '#565b5e', R1 = sot(ruha.startsWith('#') ? ruha : '#b97a2e', .95), R0 = sot(ruha, .55), NAD = el ? (buvar ? '#7a4f1e' : '#2c343c') : '#3a3e41', N0 = el ? (buvar ? '#5a3a16' : '#1c2228') : '#2a2d2f', bor = el ? '#d8b08c' : '#8f8a84';
  c.save(); c.scale(e.arc, 1); c.lineCap = 'round'; c.lineJoin = 'round';
  if (fekszik) { c.translate(-.5, -.14); c.rotate(-1.5); c.translate(0, .1); }
  else if (uszik) { const d = clamp(-e.vy * .22, -.55, .55); c.translate(0, e.szoba < 0 ? -.8 : -.5); c.rotate(1.12 + d - Math.min(.5, .5 - lendul * .5) * (Math.abs(e.vy) < .3 && lendul < .3 ? 1.6 : 0)); c.translate(0, .92); }
  // tartás: [comb, lábszár] elöl–hátul, [felkar, alkar] elöl–hátul
  let le = [0, 0], lh = [0, 0], ke = [.12, .25], kh = [-.1, .05];
  if (fekszik) { le = [.2, .1]; lh = [-.1, -.2]; ke = [.6, .9]; kh = [-.4, -.2]; }
  else if (uszik) { const u = Math.sin(t * 5 + e.i); le = [.25 * u, .25 * u - .2]; lh = [-.25 * u, -.25 * u - .2]; const k = t * 2.6 + e.i; ke = [2.5 + Math.sin(k) * .7, 2.7 + Math.sin(k - .6) * .8]; kh = [2.2 + Math.sin(k + 3.1) * .7, 2.4 + Math.sin(k + 2.5) * .8]; if (e.kez === 'lada') { ke = [1.4, 1.9]; kh = [1.3, 1.8]; } }
  else if (maszik) { const u = Math.sin(f * 1.3); le = [.5 + u * .4, -.35 + u * .2]; lh = [.5 - u * .4, -.35 - u * .2]; ke = [2.45 + u * .35, 2.9 + u * .25]; kh = [2.45 - u * .35, 2.9 - u * .25]; }
  else { const s = Math.sin(f) * .62 * lendul, kn = Math.max(0, Math.sin(f + 1.1)) * .75 * lendul, kn2 = Math.max(0, Math.sin(f + 1.1 + Math.PI)) * .75 * lendul; le = [s, s - kn]; lh = [-s, -s - kn2]; ke = [-s * .75 + .08, -s * .75 + .35 + lendul * .2]; kh = [s * .75 - .05, s * .75 + .25 + lendul * .2];
    if (e.munka) { const r = Math.sin(t * 30) * .03; ke = [1.15 + r, 1.5 + r]; kh = [.75, 1.35]; } else if (e.gep) { ke = [.95, 1.5 + Math.sin(t * 3 + e.i) * .06]; kh = [.8, 1.45]; } else if (e.kez === 'lada' || e.kez === 'loszer') { ke = [.5, 1.5]; kh = [.4, 1.45]; } else if (e.kez) ke = [.35, 1.2]; }
  const cs = -.9, vl = -1.42, tw = buvar ? .23 : .17;
  // hátsó kar és láb
  vegtag(c, -.03, vl + .04, kh[0], .3, kh[1], .29, buvar ? .15 : .11, R0); vegtag(c, -.04, cs, lh[0], .45, lh[1], .45, buvar ? .19 : .15, N0);
  if (buvar) { c.fillStyle = '#39434a'; rr(c, -.36, vl - .02, .17, .5, .07); c.fill(); c.fillStyle = '#c9a12c'; c.fillRect(-.36, vl + .1, .17, .05); }
  // törzs
  const tg = c.createLinearGradient(-tw, 0, tw, 0); tg.addColorStop(0, R0); tg.addColorStop(.6, R1); tg.addColorStop(1, sot(ruha, .8)); c.fillStyle = tg; rr(c, -tw, vl - .06, tw * 2, .62, .09); c.fill();
  c.fillStyle = N0; c.fillRect(-tw, cs - .1, tw * 2, .07); if (!buvar && el) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(tw - .1, vl + .06, .07, .1); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-tw + .02, vl + .22, tw * 2 - .04, .03); }
  // elülső láb, bakancs
  const l1 = vegtag(c, .03, cs, le[0], .45, le[1], .45, buvar ? .19 : .15, NAD), l2 = [-.04 + Math.sin(lh[0]) * .45 + Math.sin(lh[1]) * .45, cs + Math.cos(lh[0]) * .45 + Math.cos(lh[1]) * .45];
  c.fillStyle = '#14181b'; for (const p of [l2, l1]) { c.beginPath(); c.ellipse(p[0] + .05, p[1] - .02, .12, .07, 0, 0, 7); c.fill(); }
  // fej
  const fy = vl - .2;
  if (buvar) { c.fillStyle = '#8f6124'; c.beginPath(); c.arc(0, fy, .21, 0, 7); c.fill(); c.strokeStyle = '#3a2710'; c.lineWidth = .035; c.stroke(); c.fillStyle = '#0d1b22'; c.beginPath(); c.ellipse(.07, fy, .12, .13, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(130,220,240,.45)'; c.beginPath(); c.ellipse(.09, fy - .03, .08, .07, -.4, 0, 7); c.fill(); c.fillStyle = '#d8dcd0'; c.fillRect(.02, fy - .27, .1, .07); c.fillStyle = '#3a2710'; c.fillRect(-.2, fy + .17, .4, .06); }
  else { c.fillStyle = bor; c.fillRect(-.045, vl - .1, .09, .08); c.beginPath(); c.arc(.01, fy, .135, 0, 7); c.fill(); c.fillStyle = HAJ[e.i % 4]; c.beginPath(); c.arc(-.005, fy - .02, .14, 2.5, 5.9); c.lineTo(.02, fy - .04); c.closePath(); c.fill();
    if (e.szerep === 'Kapitány') { c.fillStyle = '#1d2a36'; c.beginPath(); c.arc(0, fy - .06, .145, Math.PI, 0); c.fill(); c.fillRect(-.02, fy - .075, .22, .035); c.fillStyle = '#c9a12c'; c.fillRect(.03, fy - .13, .05, .04); }
    if (e.i % 4 === 2) { c.fillStyle = HAJ[2]; c.beginPath(); c.ellipse(-.15, fy + .04, .05, .1, .3, 0, 7); c.fill(); }
    c.fillStyle = '#1a1410'; c.fillRect(.075, fy - .02, .028, .028); }
  // elülső kar, kézben tartott tárgy
  const k = vegtag(c, .04, vl + .05, ke[0], .3, ke[1], .29, buvar ? .15 : .11, R1); c.fillStyle = buvar ? '#3a2710' : bor; c.beginPath(); c.arc(k[0], k[1], .055, 0, 7); c.fill();
  if (e.munka === 1) { c.fillStyle = '#2a3035'; c.save(); c.translate(k[0], k[1]); c.rotate(-.3); rr(c, -.03, -.05, .3, .09, .03); c.fill(); c.fillStyle = '#c9a12c'; c.fillRect(.22, -.03, .1, .05); c.restore(); }
  else if (e.munka === 2 || e.kez) rajzTargy(c, e.munka === 2 ? 'porolto' : e.kez, k[0] + (e.kez === 'lada' || e.kez === 'loszer' ? .12 : .04), k[1] + (e.kez === 'rud' ? -.1 : 0), t);
  c.restore();
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// a fej helye (lámpához, buborékhoz) az ember saját koordinátájában
export function fejHely(e) { if (e.mod === 'uszik' && e.el && !e.eszm) return [e.x + e.arc * .75, e.y - (e.szoba < 0 ? .8 : .5) - .25]; if (!e.el || e.eszm) return [e.x + e.arc * 1.1, e.y - .2]; return [e.x + e.arc * .05, e.y - 1.62]; }
