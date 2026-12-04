/* MÉLYNYOMÁS – a tengeralattjáró rajza. Minden méterben készül (a rajzvászon léptéke 1 egység = 1 m). */
import { CW, DH, TEST, LOVEG_HELY, FENYSZORO } from './adat.js?v=202612041214';

export const HX0 = -3.2, HY0 = -3.2, HW = 33, HH = 15.2;        // az előre megrajzolt rétegek helyi kerete (m)
const mkRnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
export function testUt(c) { const n = TEST.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.beginPath(); const s = m(TEST[n - 1], TEST[0]); c.moveTo(s[0], s[1]); for (let i = 0; i < n; i++) { const q = m(TEST[i], TEST[(i + 1) % n]); c.quadraticCurveTo(TEST[i][0], TEST[i][1], q[0], q[1]); } c.closePath(); }
const vaszon = pr => { const cv = document.createElement('canvas'); cv.width = Math.ceil(HW * pr); cv.height = Math.ceil(HH * pr); const c = cv.getContext('2d'); c.setTransform(pr, 0, 0, pr, -HX0 * pr, -HY0 * pr); return [cv, c]; };
const lg = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };

/* ----- külső hajótest: szegecselt acéllemezek, rozsda, orr, tatúszó, torony ----- */
export function epitKulso(pr) {
  const [cv, c] = vaszon(pr), R = mkRnd(4711);
  // torony és antennák a test mögött
  c.fillStyle = lg(c, 0, -2.6, 0, -.4, [[0, '#3d4b56'], [1, '#27323a']]); c.beginPath(); c.moveTo(9.6, -.5); c.lineTo(10.4, -2.2); c.lineTo(14.4, -2.2); c.lineTo(15.6, -.5); c.closePath(); c.fill(); c.strokeStyle = '#10161b'; c.lineWidth = .1; c.stroke();
  c.fillStyle = '#1a2228'; c.fillRect(11.2, -3.1, .08, .95); c.fillRect(12.6, -2.75, .06, .6); c.fillRect(13.3, -2.5, .22, .32);
  // tatúszók és hajócsavar-tengely
  c.fillStyle = '#26313a'; c.beginPath(); c.moveTo(.2, 3.1); c.lineTo(-1.9, 1.7); c.lineTo(-2.1, 2.9); c.lineTo(-.9, 3.6); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(.2, 6.1); c.lineTo(-1.9, 7.5); c.lineTo(-2.1, 6.3); c.lineTo(-.9, 5.5); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#1b2329'; rr(c, -1.9, 4.25, 1.4, .5, .2); c.fill();
  testUt(c); c.fillStyle = lg(c, 0, -.6, 0, 9.6, [[0, '#566773'], [.3, '#3a4853'], [.7, '#27323b'], [1, '#161d23']]); c.fill();
  c.save(); testUt(c); c.clip();
  c.fillStyle = lg(c, 0, 6.4, 0, 9.7, [[0, 'rgba(126,52,38,.72)'], [1, 'rgba(62,24,20,.85)']]); c.fillRect(-3, 6.55, 34, 4); c.fillStyle = 'rgba(214,220,222,.5)'; c.fillRect(-3, 6.48, 34, .07);
  // lemezek és szegecsek
  let x = -1.4; while (x < 27.5) { const w = 1.5 + R() * .9; c.fillStyle = R() < .5 ? `rgba(255,255,255,${R() * .05})` : `rgba(0,0,0,${R() * .1})`; c.fillRect(x, -1, w, 11); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, -1, .035, 11); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + .035, -1, .03, 11);
    for (let y = -.4; y < 9.6; y += .34) { c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(x + .14, y, .04, 0, 7); c.fill(); c.fillStyle = 'rgba(210,225,235,.22)'; c.beginPath(); c.arc(x + .13, y - .012, .018, 0, 7); c.fill(); } x += w; }
  for (const y of [2.55, 6.62]) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-3, y, 34, .04); c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(-3, y + .04, 34, .03); }
  for (let i = 0; i < 46; i++) { const rx = -1 + R() * 28, ry = -.5 + R() * 8, l = .5 + R() * 2.2, w = .06 + R() * .22; c.fillStyle = lg(c, 0, ry, 0, ry + l, [[0, `rgba(134,74,34,${.2 + R() * .3})`], [1, 'rgba(134,74,34,0)']]); c.fillRect(rx, ry, w, l); }
  for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .05})`; c.fillRect(-2 + R() * 30, -1 + R() * 11, .05 + R() * .2, .03 + R() * .08); }
  // orr: hangradar-kupola és felirat
  const og = c.createRadialGradient(24.6, 4.0, .1, 24.9, 4.5, 1.5); og.addColorStop(0, '#3f5562'); og.addColorStop(1, '#141c22'); c.fillStyle = og; c.beginPath(); c.arc(24.9, 4.5, 1.25, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = .05; c.stroke();
  c.strokeStyle = 'rgba(160,210,230,.18)'; c.beginPath(); c.arc(24.9, 4.5, .9, 3.6, 5.2); c.stroke();
  c.restore();
  testUt(c); c.lineWidth = .3; c.strokeStyle = '#0c1115'; c.stroke(); c.lineWidth = .08; c.strokeStyle = lg(c, 0, -.6, 0, 9.6, [[0, 'rgba(210,232,245,.55)'], [.5, 'rgba(120,150,170,.15)'], [1, 'rgba(0,0,0,.5)']]); c.stroke();
  // lövegtalp, fényszóróházak
  c.fillStyle = '#222c33'; rr(c, LOVEG_HELY[0] - 1.1, -.85, 2.2, .45, .15); c.fill(); c.strokeStyle = '#0c1115'; c.lineWidth = .06; c.stroke();
  for (const [fx, fy] of FENYSZORO) { c.fillStyle = '#1a2228'; rr(c, fx - .25, fy - .22, .6, .44, .12); c.fill(); }
  c.font = '700 .62px "Bahnschrift","Arial Narrow",sans-serif'; c.fillStyle = 'rgba(225,232,236,.6)'; c.fillText('K-17', 22.72, 6.33); c.font = '600 .3px "Bahnschrift","Arial Narrow",sans-serif'; c.fillStyle = 'rgba(225,232,236,.38)'; c.fillText('PILGRIM', -.35, 6.3);
  return cv;
}

/* ----- belső: helyiségek fala, padló, csövek, berendezési tárgyak, létrák, ajtókeretek ----- */
const SZIN = { hid: ['#33414c', '#1f2a33'], raktar: ['#3a433c', '#232a25'], loveg: ['#3d3f45', '#24262b'], gephaz: ['#463a31', '#2a221d'], reaktor: ['#3f4636', '#252a20'], elektro: ['#38404a', '#21272e'], legeny: ['#4a4238', '#2c2721'], orr: ['#35464a', '#20292c'], hball: ['#28323a', '#141a1f'], zsilip: ['#474433', '#28261c'], eball: ['#28323a', '#141a1f'] };
export function epitBelso(pr, J) {
  const [cv, c] = vaszon(pr), R = mkRnd(99);
  for (const r of J.sz) { const [s1, s2] = SZIN[r.id]; c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
    c.fillStyle = lg(c, 0, r.y, 0, r.padlo, [[0, s1], [1, s2]]); c.fillRect(r.x, r.y, r.w, r.h);
    for (let x = r.x + .2; x < r.x + r.w; x += 1.06) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, r.y, .03, r.h); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x + .03, r.y, .025, r.h); }
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(r.x, r.padlo - .95, r.w, .95); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(r.x, r.padlo - .98, r.w, .03);
    for (let i = 0; i < 160 * r.cw; i++) { c.fillStyle = `rgba(${R() < .6 ? '0,0,0' : '255,255,255'},${R() * .045})`; c.fillRect(r.x + R() * r.w, r.y + R() * r.h, .04 + R() * .25, .02 + R() * .07); }
    for (let i = 0; i < 5 * r.cw; i++) { const gx = r.x + R() * r.w, l = .3 + R() * .9; c.fillStyle = lg(c, 0, r.padlo - .95, 0, r.padlo - .95 + l, [[0, 'rgba(0,0,0,.22)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(gx, r.padlo - .95, .05 + R() * .1, l); }
    if (!r.ball) {   // csövek és kábelek a mennyezet alatt
      const cs = (y, rad, col) => { c.fillStyle = col; c.fillRect(r.x, y - rad, r.w, rad * 2); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(r.x, y - rad * .7, r.w, rad * .35); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(r.x, y + rad * .5, r.w, rad * .5); for (let x = r.x + .7; x < r.x + r.w; x += 1.6) { c.fillStyle = '#1a1e22'; c.fillRect(x, y - rad - .03, .1, rad * 2 + .06); } };
      cs(r.y + .16, .07, '#7a5138'); cs(r.y + .36, .05, '#476474'); c.strokeStyle = 'rgba(15,17,20,.8)'; c.lineWidth = .035; c.beginPath(); for (let x = r.x; x < r.x + r.w; x += .2) c.lineTo(x, r.y + .52 + Math.sin(x * 2.3) * .035); c.stroke();
      c.font = '700 .2px "Bahnschrift","Arial Narrow",sans-serif'; c.fillStyle = 'rgba(235,240,240,.2)'; c.fillText(r.n.toUpperCase(), r.x + .25, r.y + .86);
    }
    butor(c, r, R);
    // belső árnyék a széleken
    c.fillStyle = lg(c, 0, r.y, 0, r.y + .5, [[0, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(r.x, r.y, r.w, .5); c.fillStyle = lg(c, r.x, 0, r.x + .4, 0, [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(r.x, r.y, .4, r.h); c.fillStyle = lg(c, r.x + r.w, 0, r.x + r.w - .4, 0, [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(r.x + r.w - .4, r.y, .4, r.h);
    // padlórács
    c.fillStyle = lg(c, 0, r.padlo - .09, 0, r.padlo, [[0, '#59636b'], [1, '#2a3036']]); c.fillRect(r.x, r.padlo - .09, r.w, .09); c.fillStyle = 'rgba(0,0,0,.45)'; for (let x = r.x; x < r.x + r.w; x += .12) c.fillRect(x, r.padlo - .075, .05, .05);
    c.fillStyle = lg(c, 0, r.padlo - .45, 0, r.padlo - .09, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.35)']]); c.fillRect(r.x, r.padlo - .45, r.w, .36);
    c.restore();
    // lámpatestek
    for (const lx of lampak(r)) { c.fillStyle = '#1c2126'; rr(c, lx - .3, r.y - .02, .6, .1, .03); c.fill(); }
  }
  // ajtókeretek
  for (const d of J.ajto) { const p = J.sz[d.b].padlo; c.fillStyle = '#0b0f12'; c.fillRect(d.x - .2, p - 2.12, .4, 2.12); c.fillStyle = d.zart ? '#6d3a2c' : '#b08a2a'; c.fillRect(d.x - .24, p - 2.2, .48, .08); c.fillRect(d.x - .24, p - 2.2, .05, 2.2); c.fillRect(d.x + .19, p - 2.2, .05, 2.2); }
  // nyílások a födémben és létrák
  for (const L of J.letra) { const F = J.sz[L.f], A = J.sz[L.a]; c.fillStyle = '#0b0f12'; c.fillRect(L.x - .48, F.padlo - .01, .96, A.y - F.padlo + .02); c.fillStyle = '#b08a2a'; c.fillRect(L.x - .54, F.padlo - .06, .06, .08); c.fillRect(L.x + .48, F.padlo - .06, .06, .08);
    c.fillStyle = '#8b959c'; c.fillRect(L.x - .3, F.padlo - 1.0, .055, A.padlo - F.padlo + 1.0); c.fillRect(L.x + .245, F.padlo - 1.0, .055, A.padlo - F.padlo + 1.0); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(L.x - .255, F.padlo - 1.0, .015, A.padlo - F.padlo + 1.0); c.fillRect(L.x + .29, F.padlo - 1.0, .015, A.padlo - F.padlo + 1.0);
    for (let y = F.padlo - .7; y < A.padlo - .1; y += .3) { c.fillStyle = '#a3adb3'; c.fillRect(L.x - .27, y, .54, .045); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(L.x - .27, y + .045, .54, .02); } }
  // a zsilip külső nyílásának kerete
  const z = J.sz[J.kulsoNy.sz]; c.fillStyle = '#0b0f12'; c.fillRect(J.kulsoNy.x - .6, z.padlo - .01, 1.2, .62); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#15181b' : '#c9a12c'; c.fillRect(J.kulsoNy.x - .8 + i * .2, z.padlo - .09, .2, .08); }
  return cv;
}
export const lampak = r => r.cw > 1 ? [r.x + r.w * .2, r.x + r.w * .5, r.x + r.w * .8] : r.id === 'raktar' ? [r.x + r.w * .72] : r.id === 'elektro' ? [r.x + r.w * .52] : r.id === 'loveg' || r.id === 'orr' ? [r.x + r.w * .3] : [r.x + r.w * .5];
function butor(c, r, R) {
  const p = r.padlo, csik = (x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#c9a12c'; c.fillRect(x, y, w, h); c.fillStyle = '#16181a'; for (let k = -2; k < w / .12 + 4; k += 2) { c.beginPath(); c.moveTo(x + k * .12, y + h); c.lineTo(x + (k + 1) * .12, y + h); c.lineTo(x + (k + 2) * .12 + h * .0, y); c.lineTo(x + (k + 1) * .12, y); c.closePath(); c.fill(); } c.restore(); };
  if (r.id === 'legeny') { for (const by of [p - .55, p - 1.5]) { c.fillStyle = '#2b3036'; c.fillRect(r.x + 2.25, by - .08, 1.9, .08); c.fillStyle = '#7d8a7a'; rr(c, r.x + 2.3, by - .26, 1.8, .18, .06); c.fill(); c.fillStyle = '#c9cbc2'; rr(c, r.x + 3.6, by - .34, .45, .14, .05); c.fill(); } c.fillStyle = '#2b3036'; c.fillRect(r.x + 2.22, p - 2.0, .06, 2.0); c.fillRect(r.x + 4.12, p - 2.0, .06, 2.0); }
  if (r.id === 'raktar') { for (let k = 0; k < 2; k++) { const y = p - .1 - k * .62; c.fillStyle = k ? '#5a4a33' : '#3d5247'; rr(c, r.x + .2, y - .55, .62, .55, .03); c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = .03; c.stroke(); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(r.x + .26, y - .5, .5, .04); } }
  if (r.id === 'hid') { c.fillStyle = '#20282e'; rr(c, r.x + 3.6, p - .82, 1.5, .1, .03); c.fill(); c.fillRect(r.x + 3.7, p - .74, .08, .74); c.fillRect(r.x + 4.92, p - .74, .08, .74); c.fillStyle = 'rgba(190,220,210,.25)'; c.fillRect(r.x + 3.8, p - .86, .7, .03);
    for (const wx of [r.x + .6, r.x + 7.6]) { c.fillStyle = '#0a1016'; rr(c, wx, r.y + .75, .9, .62, .31); c.fill(); c.strokeStyle = '#59636b'; c.lineWidth = .06; c.stroke(); c.fillStyle = 'rgba(60,140,170,.25)'; rr(c, wx + .06, r.y + .81, .78, .5, .25); c.fill(); } }
  if (r.id === 'zsilip') { csik(r.x, p - 1.08, r.w, .12); c.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 2; k++) rr(c, r.x + 2.3 + k * .55, p - 1.95, .42, .8, .1), c.fill(); }
  if (r.id === 'reaktor') { csik(r.x, p - .2, r.w, .1); c.fillStyle = '#c9a12c'; c.beginPath(); c.arc(r.x + .75, r.y + 1.25, .22, 0, 7); c.fill(); c.fillStyle = '#16181a'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(r.x + .75, r.y + 1.25); c.arc(r.x + .75, r.y + 1.25, .18, k * 2.094 - .5, k * 2.094 + .5); c.closePath(); c.fill(); } }
  if (r.id === 'gephaz') { c.fillStyle = '#1d2226'; c.fillRect(r.x, p - .62, 1.0, .16); c.fillStyle = '#3b4248'; c.fillRect(r.x, p - .6, 1.0, .05); }
  if (r.ball) { for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(110,60,30,${.12 + R() * .15})`; c.fillRect(r.x + R() * r.w, r.y + R() * r.h, .3 + R() * .8, .1 + R() * .4); } c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = .05; for (let x = r.x + .8; x < r.x + r.w; x += 1.3) { c.beginPath(); c.moveTo(x, r.y); c.lineTo(x, p); c.stroke(); } }
}

/* ----- berendezések (minden képkockán): a talppont a padlón, x a közepük ----- */
export function rajzGep(c, g, J, t) {
  const x = g.x, y = g.y, ok = g.all >= .15, tap = ok ? J.ell : 0, led = (lx, ly, col, on = 1) => { c.fillStyle = on ? col : '#1b1f22'; c.beginPath(); c.arc(lx, ly, .04, 0, 7); c.fill(); };
  const doboz = (bx, by, w, h, col, r = .05) => { c.fillStyle = lg(c, bx, by, bx + w, by + h, [[0, col], [1, '#12161a']]); rr(c, bx, by, w, h, r); c.fill(); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = .03; c.stroke(); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(bx + r, by + .02, w - 2 * r, .03); };
  switch (g.t) {
    case 'reaktor': { const k = J.R.ki / 160; doboz(x - .85, y - .28, 1.7, .28, '#3a4046'); doboz(x - .62, y - 2.1, 1.24, 1.84, '#59646b', .3);
      const gl = c.createRadialGradient(x, y - 1.2, .05, x, y - 1.2, .5); gl.addColorStop(0, `rgba(${200 + k * 55 | 0},255,${230 - k * 60 | 0},${.5 + k * .5})`); gl.addColorStop(1, `rgba(20,${120 + k * 90 | 0},110,${.5 + .4 * k})`); c.fillStyle = '#0b1114'; rr(c, x - .36, y - 1.7, .72, 1.0, .12); c.fill(); c.fillStyle = gl; rr(c, x - .3, y - 1.64, .6, .88, .1); c.fill();
      for (let i = 0; i < 2; i++) { c.fillStyle = '#10161a'; c.fillRect(x - .2 + i * .26, y - 1.6, .14, .8); c.fillStyle = `rgba(160,255,220,${.3 + .7 * J.R.rud[i] / 100})`; c.fillRect(x - .18 + i * .26, y - 1.6 + .8 * (1 - J.R.rud[i] / 100), .1, .8 * J.R.rud[i] / 100); }
      c.fillStyle = '#6b757c'; c.fillRect(x + .62, y - 1.75, .5, .1); c.fillRect(x + 1.02, y - 2.4, .1, .7); c.fillRect(x - 1.1, y - .95, .5, .1);
      doboz(x - 1.25, y - 1.2, .42, .9, '#30373d'); led(x - 1.14, y - 1.06, J.R.ho > 95 ? '#ff4030' : '#5cff8a', ok); led(x - 1.0, y - 1.06, '#ffc247', J.R.auto && ok); c.fillStyle = '#0d1418'; c.fillRect(x - 1.18, y - .92, .28, .2); c.fillStyle = `rgba(90,240,200,${.4 + .5 * k})`; c.fillRect(x - 1.16, y - .76 - .16 * Math.min(1, J.R.ho / 110), .24, .03); break; }
    case 'hajtomu': { const f = (J.tolo || 0) * tap, a = t * (4 + Math.abs(f) * 30); doboz(x - 1.0, y - 1.35, 2.0, 1.35, '#4b4640', .08); for (let i = 0; i < 4; i++) { const py = y - 1.35 - .12 - Math.max(0, Math.sin(a + i * 1.57)) * .12 * (Math.abs(f) > .02 ? 1 : 0); doboz(x - .8 + i * .42, py, .32, .3, '#6a6660', .04); }
      c.fillStyle = '#1b1f22'; c.beginPath(); c.arc(x - .55, y - .62, .42, 0, 7); c.fill(); c.strokeStyle = '#8a9198'; c.lineWidth = .06; c.beginPath(); c.arc(x - .55, y - .62, .34, 0, 7); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - .55, y - .62); c.lineTo(x - .55 + Math.cos(a * .7 + i * 2.09) * .32, y - .62 + Math.sin(a * .7 + i * 2.09) * .32); c.stroke(); }
      c.fillStyle = '#30363b'; c.fillRect(x - 1.5, y - .7, .55, .16); led(x + .55, y - 1.05, '#5cff8a', tap > .2); led(x + .7, y - 1.05, '#ff4030', !ok); c.fillStyle = '#0d1418'; c.fillRect(x + .35, y - .85, .5, .3); c.fillStyle = '#e0b040'; c.fillRect(x + .38, y - .58 - .24 * Math.abs(f), .44, .03); break; }
    case 'eloszto': { doboz(x - .55, y - 1.85, 1.1, 1.85, '#4a535b'); c.fillStyle = '#0e1317'; c.fillRect(x - .42, y - 1.68, .84, .5); const M = J.megsz; Object.keys(M).forEach((k, i) => { const lx = x - .34 + (i % 3) * .34, ly = y - 1.56 + Math.floor(i / 3) * .24; led(lx, ly, M[k] ? '#5cff8a' : '#ff4030', ok); });
      for (let i = 0; i < 6; i++) { c.fillStyle = '#20262b'; c.fillRect(x - .42 + (i % 3) * .3, y - 1.05 + Math.floor(i / 3) * .42, .22, .32); c.fillStyle = '#c9ced2'; const be = Object.values(M)[i]; c.fillRect(x - .37 + (i % 3) * .3, y - 1.0 + Math.floor(i / 3) * .42 + (be ? 0 : .14), .12, .12); }
      c.fillStyle = '#c9a12c'; c.beginPath(); c.moveTo(x, y - .2); c.lineTo(x - .1, y - .04); c.lineTo(x + .1, y - .04); c.closePath(); c.fill(); break; }
    case 'akku': { doboz(x - .55, y - 1.25, 1.1, 1.25, '#3d4a44'); const k = J.akku.t / J.akku.max; for (let i = 0; i < 3; i++) { c.fillStyle = '#12181a'; c.fillRect(x - .44 + i * .32, y - 1.1, .24, .8); const n = 5; for (let j = 0; j < n; j++) { c.fillStyle = j / n < k && ok ? (k < .25 ? '#ff7a40' : '#7dffa0') : '#1d2427'; c.fillRect(x - .41 + i * .32, y - .4 - j * .15, .18, .1); } } break; }
    case 'fenek': case 'ballsz': { const megy = g.t === 'fenek' ? (J.fenekKell || J.zsFogy) && tap > .1 : J.ballMegy && tap > .1, a = megy ? t * 14 : 0; doboz(x - .55, y - .7, 1.1, .7, '#3c4c58', .1); c.fillStyle = '#20282e'; c.beginPath(); c.arc(x - .1, y - .38, .27, 0, 7); c.fill(); c.strokeStyle = '#9aa6ae'; c.lineWidth = .05; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - .1, y - .38); c.lineTo(x - .1 + Math.cos(a + i * 1.57) * .22, y - .38 + Math.sin(a + i * 1.57) * .22); c.stroke(); }
      c.fillStyle = '#5a6a74'; c.fillRect(x + .3, y - 1.5, .14, .85); c.fillRect(x + .3, y - 1.5, .5, .14); led(x + .38, y - .2, megy ? '#5cff8a' : '#ffc247', ok); break; }
    case 'zsilipv': { doboz(x - .32, y - 1.6, .64, .8, '#4a4a3c'); const z = J.zsilip; c.fillStyle = z === 'szaraz' ? '#5cff8a' : '#1d3a26'; rr(c, x - .22, y - 1.5, .2, .2, .05); c.fill(); c.fillStyle = z !== 'szaraz' ? (Math.sin(t * 8) > 0 ? '#ff5040' : '#7a2018') : '#3a1a16'; rr(c, x + .02, y - 1.5, .2, .2, .05); c.fill(); c.fillStyle = '#0d1418'; c.fillRect(x - .22, y - 1.2, .44, .28); break; }
    case 'orvosi': { doboz(x - .42, y - 1.85, .84, 1.0, '#d5d9d6'); c.fillStyle = '#2e9a5a'; c.fillRect(x - .06, y - 1.62, .12, .5); c.fillRect(x - .25, y - 1.43, .5, .12); break; }
    case 'oxigen': { doboz(x - .8, y - .35, 1.6, .35, '#39434a'); for (let i = 0; i < 3; i++) { c.fillStyle = lg(c, x - .65 + i * .45, 0, x - .3 + i * .45, 0, [[0, '#3e8a5c'], [.4, '#7fd09a'], [1, '#1f4a30']]); rr(c, x - .68 + i * .45, y - 1.75, .36, 1.42, .16); c.fill(); c.fillStyle = '#20282e'; c.fillRect(x - .56 + i * .45, y - 1.86, .12, .12); }
      const a = tap > .1 ? t * 9 : 0; c.fillStyle = '#12181b'; c.beginPath(); c.arc(x + .98, y - 1.3, .26, 0, 7); c.fill(); c.strokeStyle = '#8f9aa1'; c.lineWidth = .05; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + .98, y - 1.3); c.lineTo(x + .98 + Math.cos(a + i * 2.09) * .22, y - 1.3 + Math.sin(a + i * 2.09) * .22); c.stroke(); } led(x + .98, y - .9, '#5cff8a', tap > .1); break; }
    case 'szekreny': { for (let i = 0; i < 3; i++) { doboz(x - .9 + i * .6, y - 1.95, .58, 1.95, i === 1 ? '#56624e' : '#4c5746', .03); c.fillStyle = 'rgba(0,0,0,.45)'; for (let k = 0; k < 4; k++) c.fillRect(x - .8 + i * .6, y - 1.8 + k * .07, .38, .03); c.fillStyle = '#b9bfc2'; c.fillRect(x - .42 + i * .6, y - 1.05, .05, .2); } break; }
    case 'nav': { doboz(x - .95, y - .95, 1.9, .95, '#3a444d', .08); c.fillStyle = '#2a3238'; c.beginPath(); c.moveTo(x - .95, y - .95); c.lineTo(x - .8, y - 1.5); c.lineTo(x + .8, y - 1.5); c.lineTo(x + .95, y - .95); c.closePath(); c.fill();
      c.fillStyle = '#04100c'; c.beginPath(); c.arc(x - .28, y - 1.2, .25, 0, 7); c.fill(); if (tap > .15) { c.strokeStyle = `rgba(80,255,170,${.75 * tap})`; c.lineWidth = .02; c.beginPath(); c.arc(x - .28, y - 1.2, .22, 0, 7); c.stroke(); c.beginPath(); c.arc(x - .28, y - 1.2, .11, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x - .28, y - 1.2); c.lineTo(x - .28 + Math.cos(t * 2.4) * .22, y - 1.2 + Math.sin(t * 2.4) * .22); c.stroke(); c.fillStyle = `rgba(60,190,230,${.6 * tap})`; c.fillRect(x + .15, y - 1.38, .5, .32); }
      led(x - .7, y - .75, '#5cff8a', tap > .15); led(x - .55, y - .75, '#ffc247', J.nav.auto && tap > .15); c.fillStyle = '#15191c'; c.beginPath(); c.arc(x + .45, y - .8, .16, 0, 7); c.fill(); c.strokeStyle = '#9aa2a8'; c.lineWidth = .04; c.beginPath(); c.arc(x + .45, y - .8, .16, 0, 7); c.stroke(); break; }
    case 'allapot': { doboz(x - .7, y - 1.95, 1.4, .95, '#2c343b'); c.fillStyle = '#061016'; c.fillRect(x - .62, y - 1.88, 1.24, .8); if (tap > .15) { const sx = 1.1 / 23, sy = .68 / 9; for (const r of J.sz) { const v = r.viz / r.cap; c.fillStyle = `rgba(${J.lek.some(l => l.sz === r.i) ? '255,90,70' : '70,210,240'},${.25 + .5 * tap})`; c.fillRect(x - .56 + r.c * 4.6 * sx, y - 1.83 + r.d * 3 * sy, r.cw * 4.6 * sx - .02, 3 * sy - .02); c.fillStyle = 'rgba(30,90,200,.9)'; c.fillRect(x - .56 + r.c * 4.6 * sx, y - 1.83 + (r.d * 3 + 3 * (1 - v)) * sy, r.cw * 4.6 * sx - .02, 3 * v * sy - .02 * v); } }
      c.fillStyle = '#20262b'; c.fillRect(x - .08, y - 1.0, .16, 1.0); break; }
    case 'lovpult': { doboz(x - .6, y - .9, 1.2, .9, '#41454d', .08); c.fillStyle = '#04100c'; c.fillRect(x - .45, y - 1.45, .9, .52); c.strokeStyle = '#59626a'; c.lineWidth = .05; c.strokeRect(x - .45, y - 1.45, .9, .52); if (tap > .15) { c.strokeStyle = `rgba(255,120,80,${.8 * tap})`; c.lineWidth = .02; c.beginPath(); c.arc(x, y - 1.19, .14, 0, 7); c.moveTo(x - .22, y - 1.19); c.lineTo(x + .22, y - 1.19); c.moveTo(x, y - 1.4); c.lineTo(x, y - .98); c.stroke(); }
      c.fillStyle = '#5a646c'; c.fillRect(x + .68, y - 2.55, .16, 2.55); led(x - .4, y - .7, J.loveg.toltes >= 1 ? '#5cff8a' : '#ffc247', tap > .15); led(x - .25, y - .7, '#ff4030', J.loveg.loszer === 0); for (let i = 0; i < Math.min(8, J.loveg.loszer); i++) { c.fillStyle = '#d0a040'; c.fillRect(x - .05 + i * .07, y - .76, .04, .14); } break; }
  }
  if (g.all < .6) { c.fillStyle = `rgba(10,8,6,${(.6 - g.all) * .9})`; c.beginPath(); c.arc(x + .2, y - .9, .5, 0, 7); c.fill(); c.strokeStyle = `rgba(0,0,0,${(.6 - g.all)})`; c.lineWidth = .03; c.beginPath(); c.moveTo(x - .3, y - 1.3); c.lineTo(x, y - .9); c.lineTo(x - .15, y - .6); c.lineTo(x + .25, y - .3); c.stroke(); }
}

/* ----- ajtók, nyílásfedelek, löveg, hajócsavar ----- */
export function rajzNyilasok(c, J, t) {
  for (const d of J.ajto) { const p = J.sz[d.b].padlo, h = 2.12 * (1 - d.ny); if (h > .02) { c.fillStyle = lg(c, d.x - .14, 0, d.x + .14, 0, [[0, '#6c7780'], [.5, '#8d98a0'], [1, '#4a545c']]); c.fillRect(d.x - .14, p - 2.12, .28, h); c.fillStyle = '#c9a12c'; c.fillRect(d.x - .14, p - 2.12 + h - .16, .28, .08); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(d.x - .14, p - 2.12 + h - .02, .28, .02);
      if (h > 1) { c.fillStyle = '#0c1418'; rr(c, d.x - .08, p - 1.7, .16, .3, .05); c.fill(); c.fillStyle = 'rgba(90,170,200,.35)'; rr(c, d.x - .06, p - 1.68, .12, .26, .04); c.fill(); } }
    c.fillStyle = d.zarva ? '#ff4030' : '#5cff8a'; c.beginPath(); c.arc(d.x, p - 2.3, .045, 0, 7); c.fill(); }
  for (const L of J.letra) { const F = J.sz[L.f], w = .96 * (1 - L.ny); if (w > .02) { c.fillStyle = lg(c, 0, F.padlo - .02, 0, F.padlo + .12, [[0, '#8d98a0'], [1, '#4a545c']]); c.fillRect(L.x - .48, F.padlo - .03, w, .13); c.fillStyle = '#c9a12c'; c.fillRect(L.x - .48 + w - .08, F.padlo - .03, .08, .13); } if (L.zarva) { c.fillStyle = '#ff4030'; c.beginPath(); c.arc(L.x + .62, F.padlo - .12, .045, 0, 7); c.fill(); } }
  const z = J.sz[J.kulsoNy.sz], K = J.kulsoNy, w = 1.2 * (1 - K.ny); if (w > .02) { c.fillStyle = lg(c, 0, z.padlo + .25, 0, z.padlo + .6, [[0, '#7c8790'], [1, '#353d44']]); c.fillRect(K.x - .6, z.padlo + .3, w, .3); c.fillStyle = '#c9a12c'; c.fillRect(K.x - .6, z.padlo + .3, w, .05); }
}
export function rajzLoveg(c, J, t) {
  const T = J.loveg, [x, y] = LOVEG_HELY, vissza = (1 - T.toltes) > .8 ? ((1 - T.toltes) - .8) * 2.5 : 0;
  c.save(); c.translate(x, y); c.rotate(T.szog); c.fillStyle = lg(c, 0, -.16, 0, .16, [[0, '#7b868e'], [1, '#2b333a']]); rr(c, .2 - vissza, -.13, 2.3, .26, .06); c.fill(); c.strokeStyle = '#0d1216'; c.lineWidth = .04; c.stroke(); c.fillStyle = '#20272c'; c.fillRect(2.2 - vissza, -.17, .34, .34);
  c.fillStyle = `rgba(120,220,255,${.25 + .6 * T.toltes})`; c.fillRect(.5 - vissza, -.05, 1.3 * T.toltes, .1); c.restore();
  const dg = c.createRadialGradient(x - .2, y - .25, .05, x, y, .75); dg.addColorStop(0, '#75828b'); dg.addColorStop(1, '#232b31'); c.fillStyle = dg; c.beginPath(); c.arc(x, y, .62, Math.PI, 0); c.lineTo(x + .7, y + .12); c.lineTo(x - .7, y + .12); c.closePath(); c.fill(); c.strokeStyle = '#0d1216'; c.lineWidth = .06; c.stroke();
}
export function rajzCsavar(c, J, t, fazis) {
  const x = -2.05, y = 4.5; c.fillStyle = '#20282e'; c.beginPath(); c.ellipse(x, y, .18, .22, 0, 0, 7); c.fill();
  for (let i = 0; i < 3; i++) { const s = Math.sin(fazis + i * 2.094), h = 1.25 * s; c.fillStyle = s > 0 ? '#8b7a4a' : '#5c5030'; c.beginPath(); c.ellipse(x - .04, y + h / 2, .12 + .06 * Math.abs(Math.cos(fazis + i * 2.094)), Math.abs(h) / 2 + .01, 0, 0, 7); c.fill(); }
}

/* ----- előre kiszámolt fényfolt és fénykúp: gyors és lágy szélű ----- */
const SPR = {};
export function folt(c, x, y, r, col, al) {
  let s = SPR[col]; if (!s) { s = SPR[col] = document.createElement('canvas'); s.width = s.height = 64; const k = s.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(.5, `rgba(${col},.42)`); g.addColorStop(1, `rgba(${col},0)`); k.fillStyle = g; k.fillRect(0, 0, 64, 64); }
  if (al <= .004) return; c.globalAlpha = al > 1 ? 1 : al; c.drawImage(s, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
}
export function kup(c, x, y, ir, fel, R, col, al) {   // csúcs: (x, y), irány: ir, félszög: fel, hossz: R
  const kulcs = 'k' + col; let s = SPR[kulcs]; if (!s) { s = SPR[kulcs] = document.createElement('canvas'); s.width = 128; s.height = 128; const k = s.getContext('2d'), im = k.createImageData(128, 128), [r, g, b] = col.split(',').map(Number);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = (i + .5) / 128, v = Math.abs(j + .5 - 64) / (64 * u), q = v >= 1 ? 0 : 1 - v * v * (3 - 2 * v), I = q * Math.pow(1 - u, 1.4) * (.55 + .45 * q) * Math.min(1, u * 14), n = (j * 128 + i) * 4; im.data[n] = r; im.data[n + 1] = g; im.data[n + 2] = b; im.data[n + 3] = I * 255; }
    k.putImageData(im, 0, 0); }
  if (al <= .004) return; const h = R * Math.tan(fel); c.save(); c.translate(x, y); c.rotate(ir); c.globalAlpha = al > 1 ? 1 : al; c.drawImage(s, 0, -h, R, h * 2); c.restore(); c.globalAlpha = 1;
}

// szállítmány a raktárban (küldetés): három leszíjazott láda
export function rajzRakomany(c, r, ep) { const p = r.padlo - .09; for (let k = 0; k < 3; k++) { const x = r.x + .95 + (k % 2) * .78 + (k === 2 ? -.39 : 0), y = p - (k === 2 ? .62 : 0); c.fillStyle = ep > 0 ? '#7a6238' : '#3a3428'; rr(c, x, y - .6, .72, .6, .04); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = .03; c.stroke(); c.fillStyle = ep > 0 ? '#c9a12c' : '#5a5030'; c.fillRect(x + .12, y - .6, .08, .6); c.fillRect(x + .52, y - .6, .08, .6); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + .04, y - .56, .64, .04); } }
