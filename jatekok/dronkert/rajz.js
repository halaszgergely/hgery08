/* HGWS DRÓNKERT – a kert rajza (canvas 2D): mezők, növények, a locsolódrón, lebegő feliratok, vízpermet. */
import { TARGY } from './adat.js?v=202612050918';
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const vel = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export class Rajz {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.t = 0; this.px = 0; this.py = 0; this.resz = []; this.lebego = []; this.logo = new Image(); this.logo.src = '../../img/logo.webp'; this.meretez(); }
  meretez() { const cv = this.cv, d = this.dpr = Math.min(2, devicePixelRatio || 1); this.W = cv.clientWidth; this.H = cv.clientHeight; cv.width = Math.round(this.W * d); cv.height = Math.round(this.H * d); }
  /** Látványesemények a világból. */
  esemeny(e, v) {
    const T = this.T || 40, kx = (e.x + 0.5), ky = (e.y + 0.5);
    if (e.t === 'ad') this.lebego.push({ x: kx, y: ky, sz: `+${e.db} ${TARGY[e.targy].i}`, t: 0, nagy: e.db >= 8 });
    if (e.t === 'locsol') for (let i = 0; i < 26; i++) this.resz.push({ x: kx, y: ky, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .5) * 1.6, t: 0, e: .5 + Math.random() * .3, sz: '120,200,255' });
    if (e.t === 'szant' || e.t === 'tep' || e.t === 'ultet') for (let i = 0; i < 8; i++) this.resz.push({ x: kx, y: ky, vx: (Math.random() - .5) * 1.4, vy: Math.random() * 1.2, t: 0, e: .4, sz: e.t === 'ultet' ? '150,220,120' : '150,110,70' });
    if (e.t === 'nagy') for (let i = 0; i < 40; i++) { const a = Math.random() * TAU; this.resz.push({ x: kx, y: ky, vx: Math.cos(a) * 2.5, vy: Math.sin(a) * 2.5, t: 0, e: .8, sz: '255,214,110' }); }
    void T; void v;
  }
  rajzol(v, dt) {
    const c = this.c, d = this.dpr, W = this.W, H = this.H, n = v.n, s = v.s; this.t += dt;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    const T = this.T = Math.floor(Math.min(W - 28, H - 28) / n), ox = (W - T * n) / 2, oy = (H - T * n) / 2, X = x => ox + x * T, Y = y => oy + (n - 1 - y) * T;
    // keret
    c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.roundRect(ox - 6, oy - 2, T * n + 16, T * n + 16, 12); c.fill();
    c.fillStyle = '#2a1c10'; c.beginPath(); c.roundRect(ox - 8, oy - 8, T * n + 16, T * n + 16, 12); c.fill(); c.strokeStyle = '#a8702a'; c.lineWidth = 2; c.stroke();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const m = v.mezo(x, y), px = X(x), py = Y(y), k = (x + y) & 1;
      c.fillStyle = m.sz ? (k ? '#6a4a2f' : '#735133') : (k ? '#3d7a38' : '#458540'); c.fillRect(px, py, T, T);
      if (m.sz) { c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = Math.max(1, T * .03); for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(px + 3, py + T * i / 5); c.lineTo(px + T - 3, py + T * i / 5); c.stroke(); } }
      if (m.w > 0.01) { c.fillStyle = `rgba(18,40,96,${0.4 * m.w})`; c.fillRect(px, py, T, T); }
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.strokeRect(px + .5, py + .5, T - 1, T - 1);
      if (m.p) this.noveny(c, m, px + T / 2, py + T / 2, T, x * 31 + y * 7);
    }
    // drón: simán követi a helyét (átforduláskor ugrik)
    const k = 1 - Math.exp(-dt * 14); if (Math.abs(s.dx - this.px) > 1.5 || Math.abs(s.dy - this.py) > 1.5) { this.px = s.dx; this.py = s.dy; } else { this.px += (s.dx - this.px) * k; this.py += (s.dy - this.py) * k; }
    // részecskék
    for (let i = this.resz.length - 1; i >= 0; i--) { const p = this.resz[i]; p.t += dt; if (p.t > p.e) { this.resz.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; c.fillStyle = `rgba(${p.sz},${1 - p.t / p.e})`; c.beginPath(); c.arc(X(p.x), oy + (n - p.y) * T, Math.max(1.5, T * .035), 0, TAU); c.fill(); }
    this.dron(c, X(this.px) + T / 2, Y(this.py) + T / 2, T, s.k.Energia >= 1);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = this.lebego.length - 1; i >= 0; i--) { const l = this.lebego[i]; l.t += dt; if (l.t > 1.2) { this.lebego.splice(i, 1); continue; } const a = 1 - l.t / 1.2; c.font = `800 ${clamp(T * (l.nagy ? .34 : .24), 12, 30)}px Inter,system-ui,"Segoe UI Emoji",sans-serif`; c.fillStyle = `rgba(0,0,0,${.6 * a})`; c.fillText(l.sz, X(l.x) + 1, oy + (n - l.y) * T - l.t * T * .7 + 1); c.fillStyle = l.nagy ? `rgba(255,226,154,${a})` : `rgba(255,255,255,${a})`; c.fillText(l.sz, X(l.x), oy + (n - l.y) * T - l.t * T * .7); }
  }
  noveny(c, m, x, y, T, mag) {
    const g = clamp(m.g, 0, 1), r = T * (0.16 + 0.26 * g), er = g >= 1;
    c.save(); c.translate(x, y);
    if (m.p === 'Fu') { c.strokeStyle = er ? '#b9e07a' : '#7fc060'; c.lineWidth = Math.max(1.2, T * .035); c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = (vel(mag + i) - .5) * T * .7, b = (vel(mag + i + 9) - .5) * T * .6, h = T * (.08 + .22 * g) * (0.7 + vel(mag + i + 3) * .6); c.beginPath(); c.moveTo(a, b + h * .5); c.quadraticCurveTo(a + Math.sin(this.t * 2 + i) * 2, b, a + (vel(i) - .5) * 6, b - h * .5); c.stroke(); } }
    else if (m.p === 'Bokor') { for (const [a, b, q] of [[-.5, .15, .7], [.5, .15, .7], [0, -.25, .9]]) { c.fillStyle = q > .8 ? '#3f9a45' : '#2f7f3a'; c.beginPath(); c.arc(a * r, b * r, r * q, 0, TAU); c.fill(); } if (er) { c.fillStyle = '#d9483b'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc((vel(mag + i) - .5) * r * 1.6, (vel(mag + i + 5) - .5) * r * 1.2, T * .03, 0, TAU); c.fill(); } } }
    else if (m.p === 'Repa') { c.fillStyle = '#e8862e'; c.beginPath(); c.moveTo(-r * .4, 0); c.lineTo(r * .4, 0); c.lineTo(0, r * 1.1); c.closePath(); c.fill(); c.strokeStyle = '#4fae4a'; c.lineWidth = Math.max(1.5, T * .05); c.lineCap = 'round'; for (const a of [-.6, 0, .6]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * r * 1.1, -Math.cos(a) * r * 1.1); c.stroke(); } }
    else if (m.p === 'Tok') { const sz = m.e ? '#6e5a3c' : '#ee8a22', R = r * (m.e ? .75 : 1.05); c.fillStyle = sz; c.beginPath(); c.ellipse(0, r * .1, R, R * .82, 0, 0, TAU); c.fill(); c.strokeStyle = m.e ? '#4a3c26' : '#b85f12'; c.lineWidth = Math.max(1, T * .025); for (const a of [-.55, 0, .55]) { c.beginPath(); c.ellipse(a * R, r * .1, R * .28, R * .8, 0, 0, TAU); c.stroke(); } c.fillStyle = '#3f7d3a'; c.fillRect(-T * .025, -R * .82, T * .05, R * .3); }
    else if (m.p === 'Napraforgo') { c.strokeStyle = '#3f8f3c'; c.lineWidth = Math.max(2, T * .05); c.beginPath(); c.moveTo(0, r * 1.1); c.lineTo(0, -r * .1); c.stroke(); const R = r * .55; c.fillStyle = '#f6c62d'; for (let i = 0; i < m.sz2; i++) { const a = i / m.sz2 * TAU + this.t * .2; c.beginPath(); c.ellipse(Math.cos(a) * R, -r * .2 + Math.sin(a) * R, R * .5, R * .22, a, 0, TAU); c.fill(); } c.fillStyle = '#6b3f17'; c.beginPath(); c.arc(0, -r * .2, R * .55, 0, TAU); c.fill(); }
    else if (m.p === 'Kaktusz') { const h = r * (0.9 + m.sz2 * .12), w = r * .42; c.fillStyle = '#3c9a5a'; c.beginPath(); c.roundRect(-w / 2, r * 1.0 - h, w, h, w / 2); c.fill(); c.beginPath(); c.roundRect(-w * 1.5, r * .3 - h * .2, w * .6, h * .4, w * .3); c.roundRect(w * .9, r * .5 - h * .35, w * .6, h * .4, w * .3); c.fill(); if (er && T > 34) { c.fillStyle = '#fff'; c.font = `800 ${T * .2}px Inter,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m.sz2, T * .3, -T * .3); } }
    if (er && m.p !== 'Fu') { c.fillStyle = `rgba(255,236,160,${.55 + .35 * Math.sin(this.t * 4 + mag)})`; c.beginPath(); c.arc(-T * .36, -T * .36, T * .045, 0, TAU); c.fill(); }
    c.restore();
  }
  dron(c, x, y, T, gyors) {
    const R = T * .3, leb = Math.sin(this.t * 3) * T * .025, yy = y - T * .16 + leb;
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, y + T * .22, R * .9, R * .35, 0, 0, TAU); c.fill();
    c.strokeStyle = '#2b3442'; c.lineWidth = Math.max(2, T * .05); c.lineCap = 'round';
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + a * R, yy + b * R * .6); c.stroke(); }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.fillStyle = gyors ? 'rgba(255,226,154,.5)' : 'rgba(210,225,245,.4)'; c.beginPath(); c.ellipse(x + a * R, yy + b * R * .6, R * .5, R * .16, this.t * 30 * a, 0, TAU); c.fill(); c.fillStyle = '#10151d'; c.beginPath(); c.arc(x + a * R, yy + b * R * .6, R * .1, 0, TAU); c.fill(); }
    const gr = c.createLinearGradient(x, yy - R * .5, x, yy + R * .5); gr.addColorStop(0, '#22324c'); gr.addColorStop(1, '#0c1322'); c.fillStyle = gr; c.beginPath(); c.roundRect(x - R * .55, yy - R * .42, R * 1.1, R * .84, R * .25); c.fill(); c.strokeStyle = '#e8b656'; c.lineWidth = Math.max(1, T * .02); c.stroke();
    if (this.logo.complete && this.logo.naturalWidth) c.drawImage(this.logo, x - R * .36, yy - R * .36, R * .72, R * .72); else { c.fillStyle = '#e8b656'; c.beginPath(); c.arc(x, yy, R * .2, 0, TAU); c.fill(); }
  }
}
