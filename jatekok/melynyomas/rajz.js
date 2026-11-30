/* MÉLYNYOMÁS – a kép összeállítása: világ, hajó, víz, részecskék, fénytérkép (szorzás), izzások (összeadás), utómunka. */
import { LOVEG_HELY, FENYSZORO, LENY } from './adat.js?v=202611301031';
import { LOVEG_IV } from './sim.js?v=202611301031';
import { HX0, HY0, HW, HH, epitKulso, epitBelso, rajzGep, rajzNyilasok, rajzLoveg, rajzCsavar, testUt, lampak, rr, folt as foltS, kup as kupS, rajzRakomany } from './rajz-hajo.js?v=202611301031';
import { CS, Vilag, rajzAllomas, rajzAllomasFeny, allomasFenyek, rajzRoncs, rajzLada, rajzLeny, rajzLenyFeny, rajzKint } from './rajz-vilag.js?v=202611301031';
import { rajzEmber, rajzTargy, fejHely, Test } from './rajz-ember.js?v=202611301031';
import { Latas } from './latas.js?v=202611301031';
import { TS } from './szint.js?v=202611301031';
import { Utomunka } from './utomunka.js?v=202611301031';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random, LS = 3, MS = 2;   // MS: a sziklaemlék felbontása (képpont/m)   // a fénytérkép harmad felbontású

export class Rajz {
  constructor(c2, cgl) {
    this.cv = c2; this.c = c2.getContext('2d', { alpha: false }); this.lm = document.createElement('canvas'); this.l = this.lm.getContext('2d', { alpha: false });
    this.post = new Utomunka(cgl); if (this.post.ok) c2.style.display = 'none'; else cgl.style.display = 'none';
    this.lat = new Latas(); this.mem = []; this.test = []; this.kepDb = 0; this.cam = { x: 0, y: 0, z: 40 }; this.P = []; this.vill = []; this.csavar = 0; this.ido = 0; this.ugras = 1; this.W = 0;
  }
  meret(w, h, dpr, sk = 1) {
    let k = Math.min(dpr, 1.5) * sk; if (w * h * k * k > 2.2e6) k = Math.sqrt(2.2e6 / (w * h)); const W = Math.round(w * k), H = Math.round(h * k); if (W === this.W && H === this.H) return;
    this.W = this.cv.width = W; this.H = this.cv.height = H; this.k = W / w; this.lm.width = Math.ceil(W / LS); this.lm.height = Math.ceil(H / LS);
    this.zB = clamp(W / 26, 30 * k, 64 * k); this.zK = Math.max(W / 70, Math.min(W / 40, H / 70)); this.ugras = 1;
  }
  nagyit(sz, pult) { if (pult) this.zK = clamp(this.zK * sz, this.W / 150, this.W / 28); else this.zB = clamp(this.zB * sz, 16 * this.k, 110 * this.k); }
  fej(e) { const T = this.test[e.i]; return T && T.kint === (e.szoba < 0) ? [T.p[0], T.p[1]] : fejHely(e); }
  ujSzint(J) { this.V = new Vilag(J.L, J.szak.taj || 0); this.mem = []; this.test = []; this.P.length = 0; this.vill.length = 0; this.ugras = 1; const pr = clamp(Math.round(this.zB * .9), 30, 64); if (!this.kulso || this.pr !== pr) { this.kulso = epitKulso(pr); this.pr = pr; } this.belso = epitBelso(pr, J); }
  // képernyőpont (CSS képpont) → világ
  vilagba(px, py) { return [(px * this.k - this.ox) / this.cam.z, (py * this.k - this.oy) / this.cam.z]; }

  kamera(J, dt) {
    const e = J.em[J.en], H = J.hajo, cam = this.cam, pult = e.gep === 'lovpult' || (this.bemutato && e.gep === 'navpult'); let tx, ty, tz;      // a periszkópnál kifelé néz; a kormánypultnál a hangradar a szem
    if (pult) { tx = H.x + 12.8 + (this.bemutato ? clamp(H.vx * 4, -12, 12) : 4); ty = H.y + (this.bemutato ? 4.3 : -7); tz = this.zK; }
    else if (e.szoba < 0) { tx = e.x; ty = e.y - .8; tz = this.zB * .75; } else { tx = H.x + e.x; ty = H.y + e.y - 1.15; tz = this.zB; }
    if (this.ugras) { cam.x = tx; cam.y = ty; cam.z = tz; this.ugras = 0; return; }
    const k = Math.min(1, dt * 6); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z *= Math.pow(tz / cam.z, Math.min(1, dt * 4));
  }

  /* ---------- részecskék ---------- */
  ad(k, x, y, vx, vy, T, r, loc, sz) { if (this.P.length < 900) this.P.push({ k, x, y, vx, vy, t: 0, T, r, loc, sz }); }
  villan(x, y, r, col, T, loc) { this.vill.push({ x, y, r, col, t: 0, T, loc }); }
  esemeny(ev, J) {
    const H = J.hajo;
    switch (ev.t) {
      case 'loves': this.villan(ev.x + Math.cos(ev.sz) * 2.6, ev.y + Math.sin(ev.sz) * 2.6, 11, '190,235,255', .14, 0); for (let i = 0; i < 10; i++) this.ad('b', ev.x + Math.cos(ev.sz) * (2.6 + i * .5), ev.y + Math.sin(ev.sz) * (2.6 + i * .5), Math.cos(ev.sz) * 4 + rnd() - .5, Math.sin(ev.sz) * 4, 1.5 + rnd(), .05 + rnd() * .08, 0); break;
      case 'talalat': case 'harap': for (let i = 0; i < 5; i++) this.ad('v', ev.x + rnd() - .5, ev.y + rnd() - .5, rnd() - .5, rnd() - .5, 2.5 + rnd() * 2, .5 + rnd() * .6, 0, 1); if (ev.t === 'talalat') this.villan(ev.x, ev.y, 6, '255,220,180', .1, 0); break;
      case 'elpusztult': break;
      case 'becsap': for (let i = 0; i < 8; i++) this.ad('t', ev.x, ev.y, (rnd() - .5) * 6, (rnd() - .5) * 6, 1.5 + rnd(), .06 + rnd() * .1, 0); for (let i = 0; i < 4; i++) this.ad('v', ev.x + rnd() - .5, ev.y + rnd() - .5, rnd() - .5, rnd() - .5, 3 + rnd() * 2, .6 + rnd(), 0, 0); this.villan(ev.x, ev.y, 5, '255,230,190', .08, 0); break;
      case 'tamadas': for (let i = 0; i < 14; i++) this.ad('b', ev.x + (rnd() - .5) * 2, ev.y + (rnd() - .5) * 2, (rnd() - .5) * 3, -rnd() * 2, 1.5 + rnd() * 2, .05 + rnd() * .12, 0); for (let i = 0; i < 6; i++) this.ad('t', ev.x, ev.y, (rnd() - .5) * 5, (rnd() - .5) * 5, 1.2 + rnd(), .05 + rnd() * .08, 0); break;
      case 'utkozes': for (let i = 0; i < 26; i++) { const p = J.kor[Math.floor(rnd() * J.kor.length)]; this.ad('b', H.x + p[0], H.y + p[1], (rnd() - .5) * 3, -rnd() * 2, 1.5 + rnd() * 2.5, .05 + rnd() * .14, 0); } break;
      case 'szikra': { const y = J.sz[ev.sz].padlo - 1.2; for (let i = 0; i < 16; i++) this.ad('s', ev.x, y, (rnd() - .5) * 7, -rnd() * 5, .4 + rnd() * .6, 0, 1, ev.sz); this.villan(ev.x, y, 4, '190,220,255', .1, 1); break; }
    }
  }
  frissit(J, dt) {
    for (const e of J.em) (this.test[e.i] || (this.test[e.i] = new Test())).lep(J, e, dt, this.ido, this.test);      // a testek: rugós követés vagy rongybaba
    const P = this.P, H = J.hajo, t = this.ido; this.csavar += dt * (J.tolo || 0) * J.tap('hajtomu', 'hajtomu') * 26;
    for (const b of J.lek) { const [x, y] = J.lekHely(b), r = J.sz[b.sz], vizAlatt = y > J.vizY(r) + .05, m = b.m;
      if (vizAlatt) { for (let n = 10 * m * dt; n > rnd(); n--) this.ad('b', x + (rnd() - .5) * .3, y + (rnd() - .5) * .3, (rnd() - .5), -1, 3, .03 + rnd() * .05, 1, b.sz); }
      else for (let n = (30 + 130 * m) * dt; n > rnd(); n--) { const s = 3.5 + rnd() * 4.5 * (.5 + m), sz = (rnd() - .5) * 1.1; let vx, vy; if (b.old === 'b') { vx = s; vy = sz * 2 - 1; } else if (b.old === 'j') { vx = -s; vy = sz * 2 - 1; } else if (b.old === 'f') { vx = sz * 3; vy = s * .6; } else { vx = sz * 3; vy = -s * 1.1; } this.ad('c', x, y, vx, vy, 1.6, .02 + rnd() * .03, 1, b.sz); }
      for (let n = 5 * m * dt; n > rnd(); n--) this.ad('b', H.x + x + (b.old === 'b' ? -.5 : b.old === 'j' ? .5 : 0), H.y + y + (b.old === 'f' ? -.5 : b.old === 'l' ? .5 : 0), (rnd() - .5) * 2, -1, 2 + rnd() * 2, .04 + rnd() * .1, 0); }
    const tol = Math.abs((J.tolo || 0) * J.tap('hajtomu', 'hajtomu')); for (let n = 34 * tol * dt; n > rnd(); n--) this.ad('b', H.x - 2.3, H.y + 4.5 + (rnd() - .5) * 1.4, -Math.sign(J.tolo) * (2 + rnd() * 3) + H.vx, (rnd() - .5) * 1.5, 1.2 + rnd() * 1.6, .03 + rnd() * .09, 0);
    if (J.ballMegy) for (let n = 6 * dt; n > rnd(); n--) this.ad('b', H.x + 6 + rnd() * 11, H.y + 9.7, 0, .5, 2 + rnd(), .04 + rnd() * .08, 0);
    for (const e of J.em) { if (!e.el) continue;
      if (e.szoba < 0) { for (let n = 5 * dt; n > rnd(); n--) { const f = this.fej(e); this.ad('b', f[0], f[1], (rnd() - .5) * .6, -1, 2.5 + rnd() * 2, .03 + rnd() * .06, 0); } continue; }
      const k = e.munkaO; if (e.munka === 1 && k) { const p = k.t === 'lek' ? J.lekHely(k.o) : [k.o.x + (rnd() - .5) * .5, k.o.y - .7 - rnd() * .5]; for (let n = 46 * dt; n > rnd(); n--) this.ad('s', p[0], p[1], (rnd() - .5) * 6, -rnd() * 4 - .5, .25 + rnd() * .5, 0, 1, e.szoba); if (rnd() < dt * 22) this.villan(p[0], p[1], 2.6 + rnd() * 1.6, '170,210,255', .07, 1); }
      if (e.munka === 2 && k) for (let n = 40 * dt; n > rnd(); n--) this.ad('p', e.x + e.arc * .5, e.y - 1.1, e.arc * (4 + rnd() * 3), (rnd() - .5) * 2 + .6, .6 + rnd() * .5, .12 + rnd() * .15, 1, e.szoba); }
    for (const f of J.tuz) for (let n = (4 + 8 * f.m) * dt; n > rnd(); n--) this.ad('f', f.x + (rnd() - .5) * (.6 + f.m), J.sz[f.sz].padlo - .5 - rnd() * f.m, (rnd() - .5) * .5, -1.2, 2.2 + rnd() * 1.5, .25 + rnd() * .3, 1, f.sz);
    for (const c of J.leny) if (c.all !== 'halott' && rnd() < dt * 1.5) this.ad('b', c.x, c.y, 0, -.5, 1.5 + rnd(), .03 + rnd() * .05, 0);
    for (const p of J.lov) this.ad('b', p.x, p.y, (rnd() - .5), (rnd() - .5), .6 + rnd() * .6, .03 + rnd() * .05, 0);
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; let vege = p.t > p.T; const r = p.loc ? J.sz[p.sz] : null;
      switch (p.k) {
        case 'b': p.vy += (-2.8 - p.vy) * dt * 3; p.vx *= 1 - dt * 2; p.x += (p.vx + Math.sin(p.t * 9 + p.r * 60) * .35) * dt; p.y += p.vy * dt; if (r ? (p.y < J.vizY(r) || p.y < r.y) : J.L.s(p.x, p.y) > 0 || J.bent(p.x - H.x, p.y - H.y - .3)) vege = true; break;
        case 'c': p.vy += 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > Math.min(r.padlo, J.vizY(r) + .03) || p.x < r.x || p.x > r.x + r.w || p.y < r.y) vege = true; break;
        case 's': p.vy += 8 * dt; p.vx *= 1 - dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt; if (r && p.y > r.padlo - .1) { p.y = r.padlo - .1; p.vy *= -.35; } break;
        case 'f': p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * .25; if (r && p.y < r.y + .35) { p.y = r.y + .35; p.vx += (p.vx > 0 ? 1 : -1) * dt; } if (r && (p.x < r.x || p.x > r.x + r.w)) vege = true; break;
        case 'p': p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * .5; break;
        case 't': p.vy += 2.5 * dt; p.vx *= 1 - dt; p.vy *= 1 - dt; p.x += p.vx * dt; p.y += p.vy * dt; break;
        case 'v': p.r += dt * .5; p.x += p.vx * dt * .5; p.y += p.vy * dt * .5; break;
      }
      if (vege) { P[i] = P[P.length - 1]; P.pop(); } }
    for (let i = this.vill.length - 1; i >= 0; i--) { const v = this.vill[i]; v.t += dt; if (v.t > v.T) this.vill.splice(i, 1); }
  }
  reszecskek(c, loc) {
    for (const p of this.P) { if (!!p.loc !== !!loc) continue; const a = 1 - p.t / p.T;
      switch (p.k) {
        case 'b': c.strokeStyle = `rgba(190,235,250,${.55 * Math.min(1, a * 3)})`; c.lineWidth = .018; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.stroke(); c.fillStyle = `rgba(230,250,255,${.5 * Math.min(1, a * 3)})`; c.fillRect(p.x - p.r * .5, p.y - p.r * .55, p.r * .4, p.r * .4); break;
        case 'c': c.strokeStyle = `rgba(190,232,250,${.75 * a})`; c.lineWidth = p.r * 2; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); break;
        case 'f': c.fillStyle = `rgba(14,13,12,${.32 * a})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); break;
        case 'p': c.fillStyle = `rgba(235,238,240,${.4 * a})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); break;
        case 't': c.fillStyle = `rgba(52,56,60,${Math.min(1, a * 2)})`; c.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 1.6); break;
        case 'v': c.fillStyle = p.sz ? `rgba(120,16,20,${.3 * a})` : `rgba(120,112,96,${.22 * a})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); break;
      } }
  }

  /* ---------- víz és lékek a hajóban ---------- */
  vizRajz(c, J, t) {
    for (const r of J.sz) { if (r.viz < .02) continue; const tele = r.viz >= r.cap * .995, vy = J.vizY(r); let be = 0; for (const b of J.lek) if (b.sz === r.i) be += b.aram || 0;
      const amp = Math.min(.1, .012 + be * .06 + J.hajo.raz * .1), P = [];
      if (!tele) for (let x = r.x; x <= r.x + r.w + .01; x += .16) P.push([x, clamp(vy + Math.sin(x * 3.1 + t * 2.4) * amp + Math.sin(x * 7.3 - t * 3.7) * amp * .5, r.y, r.padlo)]);
      c.beginPath(); if (tele) c.rect(r.x, r.y, r.w, r.h); else { c.moveTo(r.x, r.padlo); for (const p of P) c.lineTo(p[0], p[1]); c.lineTo(r.x + r.w, r.padlo); c.closePath(); }
      const g = c.createLinearGradient(0, tele ? r.y : vy, 0, r.padlo + .01); g.addColorStop(0, r.ball ? 'rgba(22,76,100,.5)' : 'rgba(50,140,170,.34)'); g.addColorStop(1, r.ball ? 'rgba(6,28,48,.78)' : 'rgba(10,50,86,.6)'); c.fillStyle = g; c.fill();
      if (!tele) { c.strokeStyle = 'rgba(120,205,235,.28)'; c.lineWidth = .14; c.beginPath(); for (const p of P) c.lineTo(p[0], p[1] + .07); c.stroke(); c.strokeStyle = 'rgba(215,245,255,.75)'; c.lineWidth = .035; c.beginPath(); for (const p of P) c.lineTo(p[0], p[1]); c.stroke();
        if (r.padlo - vy > .5) { c.strokeStyle = 'rgba(160,230,250,.09)'; c.lineWidth = .05; for (let k = 0; k < 3; k++) { c.beginPath(); for (let x = r.x; x <= r.x + r.w; x += .2) c.lineTo(x, Math.min(r.padlo, vy + .3 + k * .32 + Math.sin(x * 2.2 + t * 1.6 + k * 2) * .1)); c.stroke(); } } } }
  }
  lekRajz(c, J) {
    for (const b of J.lek) { const [x, y] = J.lekHely(b), s = .16 + b.m * .5, fugg = b.old === 'b' || b.old === 'j', be = b.old === 'b' || b.old === 'f' ? 1 : -1; c.lineJoin = 'round';
      c.strokeStyle = '#05080a'; c.lineWidth = .05 + b.m * .1; c.beginPath(); for (let i = -3; i <= 3; i++) { const a = i / 3 * s, o = (i & 1 ? .07 : -.02) * be + be * .04; fugg ? c.lineTo(x + o, y + a) : c.lineTo(x + a, y + o); } c.stroke();
      c.strokeStyle = 'rgba(150,215,240,.5)'; c.lineWidth = .025; c.beginPath(); for (let i = -3; i <= 3; i++) { const a = i / 3 * s, o = (i & 1 ? .07 : -.02) * be + be * .1; fugg ? c.lineTo(x + o, y + a) : c.lineTo(x + a, y + o); } c.stroke(); }
  }

  /* ---------- fénytérkép: ezzel szorzódik a kép ---------- */
  fenyek(J, t, z, ox, oy) {
    const l = this.l, s = this.lm.width / this.W, H = J.hajo, L = J.L, m = clamp((J.melyseg - 20) / 400, 0, 1), a = .68 - .36 * m, van = J.megsz.vilagitas && J.ell > .15 ? J.ell : 0;
    l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.fillStyle = `rgb(${a * 150 | 0},${a * 215 | 0},${a * 255 | 0})`; l.fillRect(0, 0, this.lm.width, this.lm.height);
    l.setTransform(z * s, 0, 0, z * s, ox * s, oy * s); l.globalCompositeOperation = 'lighter';
    const folt = (x, y, r, col, al) => foltS(l, x, y, r, col, al), kup = (x, y, ir, fel, R, col, al) => kupS(l, x, y, ir, fel, R, col, al);
    const kx = this.cam.x, lat = this.W / z / 2 + 40;
    for (const p of [L.kezd, L.cel]) if (Math.abs(p[0] - kx) < lat) { for (const [fx, fy] of allomasFenyek(p)) kup(fx, fy, Math.PI / 2, .8, 34, '255,238,200', 1); folt(p[0], p[1] - 18, 26, '255,220,170', .4); }
    let db = 0; for (const ch of this.V.lathato) for (const f of ch.feny) if (db++ < 110) folt(f[0], f[1], 2.8 * f[2], f[3], .55);
    for (const c of J.leny) if (c.all !== 'halott') { const D = LENY[c.t]; folt(c.x, c.y, D.r * 2 + 2, c.t === 'fogas' ? '110,230,200' : c.t === 'harcsa' ? '230,170,110' : '170,130,255', .5); }
    for (const p of J.lov) folt(p.x, p.y, 5, '200,240,255', .8);
    if (J.lada.all === 'roncs') folt(J.lada.x, J.lada.y - .4, 5, '255,180,70', Math.sin(t * 4) > 0 ? .7 : .2);
    for (const e of J.em) if (e.el && e.szoba < 0) { const f = this.fej(e); kup(f[0], f[1], e.arc > 0 ? .25 : Math.PI - .25, .55, 18, '215,240,255', 1); folt(f[0], f[1], 3.5, '200,230,255', .6); }
    for (const o of J.kint) if (o.t === 'asvany') { if (o.m > 0) folt(o.x, o.y - .6, 5, '255,205,90', .75); } else folt(o.x, o.y - 3.2, o.m > 0 ? 3 : 9, o.m > 0 ? '255,70,50' : '110,255,160', o.m > 0 ? .5 : Math.sin(t * 5) > 0 ? .9 : .3);
    for (const c of J.leny) if (c.fo && c.all !== 'halott') folt(c.x, c.y, 9, '255,90,60', .5);
    for (const v of this.vill) if (!v.loc) folt(v.x, v.y, v.r, v.col, 1 - v.t / v.T);
    folt(H.x + 12.8, H.y + 4.5, 58, '130,180,212', .4 + .5 * van);
    // a hajó
    l.translate(H.x, H.y);
    if (van) { for (const [fx, fy, ir] of FENYSZORO) kup(fx + .35, fy, ir, .4, 52 * (1 + .3 * J.fejl.lampa), '205,235,255', van); kup(LOVEG_HELY[0], LOVEG_HELY[1], J.loveg.szog, .11, 64, '255,236,200', .8 * van); }
    testUt(l); l.fillStyle = 'rgb(40,48,56)'; l.fill();
    l.globalCompositeOperation = 'source-over';
    for (const r of J.sz) { const f = r.feny, vz = r.viz / r.cap, v = .55 + .2 * Math.sin(t * 3.2), k = 1 - vz * .3; let R, G, B;
      if (r.ball) { R = 34 + 40 * f; G = 46 + 50 * f; B = 56 + 56 * f; } else { R = (176 * f + (60 + 40 * v) * (1 - f)) * k; G = (170 * f + 14 * (1 - f)) * k; B = (160 * f + 13 * (1 - f)) * (k + vz * .25); }
      l.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`; l.fillRect(r.x - .18, r.y - .25, r.w + .36, r.h + .45); }
    l.globalCompositeOperation = 'lighter';
    for (const r of J.sz) { if (r.ball) continue; const f = r.feny; if (f > .03) for (const lx of lampak(r)) folt(lx, r.y + .2, 3.7, '255,238,205', .62 * f); }
    for (const f of J.tuz) { const r = J.sz[f.sz]; folt(f.x, r.padlo - .6, 3.2 + f.m * 3 + Math.sin(t * 17) * .3, '255,150,50', .85); }
    const R = J.gep.reaktor; folt(R.x, R.y - 1.2, 2.6, '90,255,190', .22 + .3 * J.R.ki / 160);
    for (const e of J.em) if (e.el && !e.eszm && e.szoba >= 0) { const r = J.sz[e.szoba]; if (r.feny < .5) { const f = this.fej(e), al = (1 - r.feny * 2); kup(f[0], f[1], e.arc > 0 ? .12 : Math.PI - .12, .6, 9, '225,240,255', al); kup(f[0], f[1], e.arc > 0 ? .12 : Math.PI - .12, .45, 9, '225,240,255', al); folt(f[0], f[1], 2, '215,235,255', .6 * al); } }
    for (const v of this.vill) if (v.loc) folt(v.x, v.y, v.r, v.col, 1 - v.t / v.T);
  }

  /* ---------- izzó részek: a fénytérkép után, összeadással ---------- */
  izzas(c, J, t, vil, hajo) {
    const H = J.hajo, L = J.L, z = this.cam.z, kx = this.cam.x, lat = this.W / z / 2 + 40, van = J.megsz.vilagitas && J.ell > .15 ? J.ell : 0;
    const folt = (x, y, r, col, al) => foltS(c, x, y, r, col, al), kup = (x, y, ir, fel, R, col, al) => kupS(c, x, y, ir, fel, R, col, al);
    vil();
    for (const p of [L.kezd, L.cel]) if (Math.abs(p[0] - kx) < lat) { rajzAllomasFeny(c, p, t); for (const [fx, fy] of allomasFenyek(p)) kup(fx, fy, Math.PI / 2, .75, 30, '255,238,200', .16); }
    let db = 0; for (const ch of this.V.lathato) for (const f of ch.feny) if (db++ < 110) folt(f[0], f[1], .55 * f[2], f[3], .8);
    for (const cr of J.leny) rajzLenyFeny(c, cr, t);
    c.lineCap = 'round'; for (const p of J.lov) { c.strokeStyle = 'rgba(190,240,255,.9)'; c.lineWidth = .13; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); folt(p.x, p.y, 1.3, '200,240,255', .8); }
    if (J.lada.all === 'roncs' && Math.sin(t * 4) > 0) folt(J.lada.x + .25, J.lada.y - .5, .9, '255,180,70', .9);
    for (const o of J.kint) if (o.t === 'asvany') { if (o.m > 0) folt(o.x, o.y - .7, 1.4, '255,215,110', .55 + .2 * Math.sin(t * 3 + o.x)); } else if (o.m > 0 || Math.sin(t * 5) > 0) folt(o.x, o.y - 3.2, .8, o.m > 0 ? '255,70,50' : '110,255,160', .9);
    for (const e of J.em) if (e.el && e.szoba < 0) { const f = this.fej(e); kup(f[0], f[1], e.arc > 0 ? .25 : Math.PI - .25, .5, 16, '215,240,255', .16); folt(f[0] + e.arc * .1, f[1] - .1, .5, '230,245,255', .9); }
    for (const v of this.vill) if (!v.loc) folt(v.x, v.y, v.r * .5, v.col, .7 * (1 - v.t / v.T));
    hajo();
    if (van) { for (const [fx, fy, ir] of FENYSZORO) { kup(fx + .35, fy, ir, .38, 48 * (1 + .3 * J.fejl.lampa), '205,235,255', .2 * van); folt(fx + .4, fy, .8, '225,245,255', .7 * van); } kup(LOVEG_HELY[0], LOVEG_HELY[1], J.loveg.szog, .09, 58, '255,236,200', .12 * van); }
    for (const r of J.sz) { const f = r.feny; if (!r.ball) { for (const lx of lampak(r)) folt(lx, r.y + .08, .75, '255,242,214', .42 * f); if (f < .6) folt(r.x + r.w - .45, r.y + .32, .8, '255,50,36', (1 - f) * (.45 + .35 * Math.sin(t * 3.2))); } }
    const R = J.gep.reaktor, rk = J.R.ki / 160; folt(R.x, R.y - 1.2, 1.5, '90,255,190', .16 + .32 * rk);
    for (const k in J.gep) { const g = J.gep[k], p = g.all >= .15 ? J.ell : 0; if (p < .15) continue; if (g.t === 'nav') { folt(g.x - .28, g.y - 1.2, .55, '80,255,170', .35); folt(g.x + .4, g.y - 1.22, .5, '60,190,230', .25); } else if (g.t === 'allapot') folt(g.x, g.y - 1.48, 1.0, '70,200,240', .22); else if (g.t === 'lovpult') folt(g.x, g.y - 1.19, .6, '255,120,80', .25); else if (g.t === 'eloszto') folt(g.x, g.y - 1.45, .7, '120,255,150', .18); else if (g.t === 'akku') folt(g.x, g.y - .7, .7, '120,255,160', .14); }
    for (const f of J.tuz) { const r = J.sz[f.sz], n = 5 + Math.round(f.m * 7); for (let i = 0; i < n; i++) { const x = f.x + Math.sin(i * 2.3 + t * (3 + i * .7)) * (.25 + f.m * .7), h = (.5 + f.m * 1.5) * (.55 + .45 * Math.sin(t * (9 + i) + i * 1.7)), rx = .22 + f.m * .22; c.save(); c.translate(x, r.padlo - h * .5); c.scale(1, h / (2 * rx)); folt(0, 0, rx, '255,140,40', .5); folt(0, rx * .3, rx * .55, '255,235,150', .55); c.restore(); } }
    c.lineCap = 'round'; for (const p of this.P) if (p.k === 's') { const a = 1 - p.t / p.T; c.strokeStyle = `rgba(255,${190 + 60 * a | 0},${110 + 140 * a | 0},${a})`; c.lineWidth = .028; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); c.stroke(); }
    for (const v of this.vill) if (v.loc) { const a = 1 - v.t / v.T; folt(v.x, v.y, v.r * .35, v.col, a); folt(v.x, v.y, .22, '255,255,255', a); }
    for (const d of J.ajto) { const p = J.sz[d.b].padlo; folt(d.x, p - 2.3, .22, d.zarva ? '255,60,40' : '90,255,140', .6); }
  }

  /* ---------- feliratok a kép fölött ---------- */
  cimkek(c, J, ui) {
    const z = this.cam.z, H = J.hajo, k = this.k, kep = (wx, wy) => [this.ox + wx * z, this.oy + wy * z]; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    for (const e of J.em) { if (!e.el) continue; const kint = e.szoba < 0, f = this.fej(e); if (this.los && (e.i !== J.en && !this.lat.benne(f[0] + (kint ? 0 : H.x), f[1] + (kint ? 0 : H.y) + .3))) continue; const [x, y] = kep(f[0] + (kint ? 0 : H.x), f[1] + (kint ? 0 : H.y) - .42), en = e.i === J.en;
      c.font = `600 ${Math.round(11 * k)}px "Bahnschrift","DIN Condensed","Arial Narrow",sans-serif`; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(e.nev.split(' ')[0], x + k, y + k); c.fillStyle = en ? '#fff' : e.szin; c.globalAlpha = en ? .95 : .75; c.fillText(e.nev.split(' ')[0], x, y); c.globalAlpha = 1;
      if (e.hp < 99 || e.ox < 99) { const w = 30 * k; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - w / 2 - k, y + 3 * k, w + 2 * k, (e.ox < 99 ? 8 : 5) * k); c.fillStyle = e.hp < 35 ? '#ff5040' : '#7dff9a'; c.fillRect(x - w / 2, y + 4 * k, w * e.hp / 100, 3 * k); if (e.ox < 99) { c.fillStyle = '#6ad0ff'; c.fillRect(x - w / 2, y + 7.5 * k, w * e.ox / 100, 2.5 * k); } } }
    c.font = `700 ${Math.round(12 * k)}px "Bahnschrift","DIN Condensed","Arial Narrow",sans-serif`;
    for (const g of (ui && ui.cimkek) || []) { const [x, y] = g.v ? kep(g.x, g.y) : kep(H.x + g.x, H.y + g.y), ww = c.measureText(g.s).width + 16 * k;
      c.fillStyle = 'rgba(8,14,18,.82)'; rr(c, x - ww / 2, y - 16 * k, ww, 21 * k, 4 * k); c.fill(); c.strokeStyle = g.r ? 'rgba(255,182,74,.7)' : 'rgba(120,220,235,.55)'; c.lineWidth = k; c.stroke(); c.fillStyle = g.r ? '#ffe2b0' : '#d8f4f8'; c.fillText(g.s, x, y - k); }
  }

  /* ---------- látómező és emlékezet ---------- */
  szem(J) {   // honnan néz az irányított ember: a fejéből, a periszkópnál a löveg tövéből
    const e = J.em[J.en], H = J.hajo; if (e.gep === 'lovpult') return [LOVEG_HELY[0], LOVEG_HELY[1] - .35, true, LOVEG_IV];      // a periszkóp a löveggel együtt fordul: csak a forgási tartományát látja be, a hajótest takar
    const f = this.fej(e); return e.szoba < 0 ? [f[0] - H.x, f[1] - H.y, true] : [clamp(f[0], J.sz[e.szoba].x + .05, J.sz[e.szoba].x + J.sz[e.szoba].w - .05), f[1], false];
  }
  // amit kint lát, az megmarad a saját emlékképén (emberenként külön vászon, csak ha szükség van rá)
  megjegyez(J) {
    const e = J.em[J.en], L = J.L; let m = this.mem[e.i]; if (!m) { m = this.mem[e.i] = document.createElement('canvas'); m.width = Math.ceil(L.W * TS * MS); m.height = Math.ceil(L.H * TS * MS); }
    const k = m.getContext('2d'); k.save(); k.setTransform(MS, 0, 0, MS, 0, 0); this.lat.ut(k); k.clip();
    for (const ch of this.V.lathato) { if (ch.ures) continue; if (ch.tomor) { k.fillStyle = 'rgb(56,70,80)'; k.fillRect(ch.cx * CS, ch.cy * CS, CS, CS); } else k.drawImage(ch.mem, ch.cx * CS, ch.cy * CS, CS, CS); } k.restore();
  }
  // a látómezőn kívül: fekete, benne halványan a már látott sziklafal és a hajó ismert helyiségei (élő dolgok nélkül)
  emlek(c, J, vil, hajo, t) {
    const e = J.em[J.en], m = this.mem[e.i], L = J.L, pr = this.pr; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, this.W, this.H);
    if (m) { vil(); c.imageSmoothingEnabled = true; c.drawImage(m, 0, 0, L.W * TS, L.H * TS); }
    this.emlekHajo(c, J, hajo, t); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(0,3,7,.74)'; c.fillRect(0, 0, this.W, this.H);
  }
  emlekHajo(c, J, hajo, t) { const pr = this.pr; hajo(); for (const r of J.sz) { const x = r.c * 4.6, y = r.d * 3, w = r.cw * 4.6, h = 3; c.drawImage(this.kulso, (x - HX0) * pr, (y - HY0) * pr, w * pr, h * pr, x, y, w, h); }
    c.drawImage(this.belso, HX0, HY0, HW, HH); for (const k in J.gep) rajzGep(c, J.gep[k], J, t); }

  /* ---------- egy képkocka ---------- */
  kep(J, dt, ui) {
    const c = this.c, W = this.W, Hh = this.H, cam = this.cam, H = J.hajo, L = J.L, t = this.ido += dt, los = this.los = !!ui; this.bemutato = !ui; this.kamera(J, dt);
    const z = cam.z, rz = H.raz, ox = this.ox = W / 2 - cam.x * z + (rnd() - .5) * rz * z * .35, oy = this.oy = Hh / 2 - cam.y * z + (rnd() - .5) * rz * z * .35;
    const vil = () => c.setTransform(z, 0, 0, z, ox, oy), hajo = () => c.setTransform(z, 0, 0, z, ox + H.x * z, oy + H.y * z);
    const x0 = cam.x - W / z / 2 - 1, y0 = cam.y - Hh / z / 2 - 1, x1 = cam.x + W / z / 2 + 1, y1 = cam.y + Hh / z / 2 + 1;
    this.V.elokeszit(x0, y0, x1, y1, [cam.x + (H.vx >= 0 ? 1 : -1) * (W / z / 2 + 20), cam.y]);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (los) { const [ex, ey, kint, iv] = this.szem(J); this.lat.szamol(J, ex, ey, kint, iv); if (this.lat.kintLat && this.kepDb++ % 5 === 0) this.megjegyez(J); this.emlek(c, J, vil, hajo, t); c.save(); vil(); this.lat.ut(c); c.clip(); }
    c.setTransform(1, 0, 0, 1, 0, 0); this.V.hatter(c, cam, z, W, Hh, J.melyseg, t);
    vil(); const lat = W / z / 2 + 40;
    for (const [p, nev] of [[L.kezd, J.szak.tol], [L.cel, J.szak.ig]]) if (Math.abs(p[0] - cam.x) < lat) rajzAllomas(c, p, nev, t);
    if (Math.abs(L.roncs.x - cam.x) < lat) rajzRoncs(c, L.roncs);
    this.V.diszek(c, t, x0, y0, x1, y1); this.V.szikla(c);
    if (J.lada.all === 'roncs') rajzLada(c, J.lada.x, J.lada.y, t);
    for (const o of J.kint) rajzKint(c, o, t);
    for (const cr of J.leny) rajzLeny(c, cr, t);
    for (const e of J.em) if (e.szoba < 0 && this.test[e.i]) rajzEmber(c, e, t, this.test[e.i].p);
    hajo(); rajzCsavar(c, J, t, this.csavar); c.drawImage(this.kulso, HX0, HY0, HW, HH); rajzLoveg(c, J, t); c.drawImage(this.belso, HX0, HY0, HW, HH);
    for (const k in J.gep) rajzGep(c, J.gep[k], J, t);
    if (J.kuld.some(k => k.t === 'szallit')) rajzRakomany(c, J.sz[0], J.rakomany);
    for (const tg of J.targy) rajzTargy(c, tg.t, tg.x, J.sz[tg.szoba].padlo - .32, t);
    const rend = J.em.filter(e => e.szoba >= 0).sort((a, b) => (a.el - b.el) || ((a.i === J.en) - (b.i === J.en))); for (const e of rend) if (this.test[e.i]) rajzEmber(c, e, t, this.test[e.i].p);
    this.vizRajz(c, J, t); rajzNyilasok(c, J, t); this.lekRajz(c, J); this.reszecskek(c, 1);
    vil(); this.reszecskek(c, 0);
    this.fenyek(J, t, z, ox, oy);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(this.lm, 0, 0, W, Hh);
    c.globalCompositeOperation = 'lighter'; this.izzas(c, J, t, vil, hajo); c.globalCompositeOperation = 'source-over';
    if (los) { c.restore(); vil(); c.lineJoin = 'round'; this.lat.ut(c); c.strokeStyle = 'rgba(0,2,5,.5)'; c.lineWidth = .5; c.stroke(); c.strokeStyle = 'rgba(0,2,5,.55)'; c.lineWidth = .18; c.stroke(); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; this.cimkek(c, J, ui);
    if (this.post.ok) { let v = 0; if (J.lek.length || J.tuz.length) v = 1; const e = J.em[J.en]; if (e.hp < 40 || e.ox < 40) v = 1; this.post.rajzol(this.cv, { ido: t, melyseg: J.melyseg, raz: rz, veszely: v }); }
  }
}
