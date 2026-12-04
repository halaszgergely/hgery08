/* MÉLYNYOMÁS – szimuláció (DOM nélkül, node-ban is fut). Méter, másodperc, kW.
   A hajón belül minden a hajó helyi koordinátájában van; a hajón kívül világkoordinátában. */
import { CW, DH, SZOBAK, AJTOK, LETRAK, KULSO_NYILAS, TEST, LOVEG_HELY, GEPEK, FOGYASZTAS, REAKTOR_MAX, LEGENYSEG, LENY, SZAKASZ, ROPPANAS } from './adat.js?v=202612042341';
import { Szint } from './szint.js?v=202612042341';
import { kiegeszit } from './terkep.js?v=202612042341';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sgn = Math.sign, rnd = Math.random;
export const MAGAS = 1.75;                      // egy ember magassága
const AJTO_M = 2.1, SEB = 3.2, MASZ = 2.3, USZ = 2.0, KINT_USZ = 2.7;
export const BALL_SEM = 0.5;                    // ennyire telt ballasztnál lebeg a hajó
export const LOVEG_IV = [Math.PI - .45, Math.PI + .9];   // a löveg forgási tartománya: kezdőszög és ív (lefelé nem fordul); a periszkóp is ennyit lát

export function ujAllas() {
  return kiegeszit({ v: 1, szakasz: 0, penz: 300, seed: Math.floor(Math.random() * 1e6), keszlet: { rud: 2, loszer: 2, porolto: 1, elsoseg: 2, buvar: 2, lada: 0 }, gep: {}, rud: [100, 100], akku: 2400, loszer: 8,
    legeny: LEGENYSEG.map(l => ({ ...l, hp: 100, el: 1 })), olt: 0, lada: 0 });
}

export class Jatek {
  constructor(allas) {
    this.A = kiegeszit(allas || ujAllas()); const A = this.A, F = this.fejl = A.fejl; this.esem = []; this.ido = 0; this.vege = null; this.roppanas = ROPPANAS + 60 * F.test; this.szonarTav = 120 + 40 * F.szonar;
    // helyiségek
    this.sz = SZOBAK.map((s, i) => ({ i, id: s.id, n: s.n, c: s.c, d: s.d, cw: s.w, ball: !!s.ball, x: s.c * CW + .18, y: s.d * DH + .25, w: s.w * CW - .36, h: DH - .45, viz: 0, o2: 1, feny: 1 }));
    for (const r of this.sz) { r.padlo = r.y + r.h; r.cap = r.w * r.h; }
    const idx = id => this.sz.findIndex(r => r.id === id), van = (c, d) => this.sz.some(r => r.d === d && c >= r.c && c < r.c + r.cw);
    for (const r of this.sz) { r.kulso = { b: !van(r.c - 1, r.d), j: !van(r.c + r.cw, r.d), f: [], l: [] }; for (let c = r.c; c < r.c + r.cw; c++) { if (!van(c, r.d - 1)) r.kulso.f.push(c); if (!van(c, r.d + 1)) r.kulso.l.push(c); } }
    this.ajto = AJTOK.map(([a, b, z]) => { const A_ = this.sz[idx(a)], B = this.sz[idx(b)]; return { a: A_.i, b: B.i, x: B.c * CW, ny: 0, zarva: !!z, zart: !!z, t: 0 }; });
    this.letra = LETRAK.map(([f, a, x, zs]) => ({ f: idx(f), a: idx(a), x, ny: 0, zarva: false, zs: !!zs, t: 0 }));
    this.kulsoNy = { sz: idx(KULSO_NYILAS.szoba), x: KULSO_NYILAS.x, ny: 0 }; this.zsilip = 'szaraz';
    this.gep = {}; for (const g of GEPEK) { const r = this.sz[idx(g.sz)]; this.gep[g.id] = { ...g, szoba: r.i, x: r.x + g.x, y: r.padlo, all: A.gep[g.id] ?? 1 }; }
    this.R = { ki: 40, cel: 40, auto: 1, rud: [...A.rud], ho: 40, tul: 0 }; this.akku = { t: A.akku, max: 3000 * (1 + .5 * F.akku) }; if (this.akku.t > this.akku.max) this.akku.t = this.akku.max;
    this.megsz = { hajtomu: 1, szivattyu: 1, oxigen: 1, vilagitas: 1, loveg: 1, szonar: 1 };
    this.nav = { vx: 0, vy: 0, auto: 0, ui: 0, dokk: 0, bint: 0 }; this.loveg = { szog: -Math.PI / 2, toltes: 1, loszer: A.loszer, cel: null, tuz: 0 };
    this.lek = []; this.tuz = []; this.targy = []; this.leny = []; this.lov = []; this.ell = 1; this.terheles = 0;
    this.kor = this.korvonal();
    // legénység
    const hid = this.sz[idx('hid')], hely = [[hid.i, hid.x + 6.4], [idx('reaktor'), this.sz[idx('reaktor')].x + 3.2], [idx('legeny'), this.sz[idx('legeny')].x + 1.6], [idx('loveg'), this.sz[idx('loveg')].x + 1.6]];
    this.em = A.legeny.map((l, i) => ({ i, nev: l.nev, szerep: l.szerep, szin: l.szin, hp: l.hp, el: l.el, ox: 100, szoba: hely[i][0], x: hely[i][1], y: this.sz[hely[i][0]].padlo, vx: 0, vy: 0, mod: 'all', arc: 1, kez: null, ruha: null, tank: 0,
      parancs: { 'Gépész': 'reaktor', 'Szerelő': 'javit', 'Lövész': 'loveg' }[l.szerep] || 'var', gep: null, lep: 0, munka: 0, be: { x: 0, y: 0, munka: 0, targy: 0 }, ut: null }));
    this.en = 0; this.be = { x: 0, y: 0, munka: 0, targy: 0, cx: 0, cy: 0, tuz: 0 };
    this.hajo = { x: 0, y: 0, vx: 0, vy: 0, raz: 0, utk: 0 };
    this.ujSzakasz();
  }

  ujSzakasz() {
    const A = this.A, S = this.szak = A.jarat, L = this.L = new Szint(S, S.seed); this.hajo.x = L.kezd[0] - 12; this.hajo.y = L.kezd[1] - 4.6; this.hajo.vx = this.hajo.vy = 0; this.utI = 0;
    for (const r of this.sz) if (r.ball) r.viz = r.cap * BALL_SEM;
    // az elfogadott küldetések alakítják a pályát: roncs adattárolóval, lelőhelyek, jeladó, vezérpéldány, rajok
    this.kuld = (A.kuldetes || []).map(k => ({ ...k, kesz: false, bukott: false, db: 0 })); const van = t => this.kuld.some(k => k.t === t), utX = f => L.ut[Math.floor(f * (L.ut.length - 1))];
    const felszin = f => { const p = utX(f); let y = p[1]; while (y < L.H * 2 - 4 && L.s(p[0], y) < -.03) y += .4; return [p[0], y - .6]; };
    this.lada = { all: van('roncs') ? 'roncs' : 'nincs', x: L.roncs.x, y: L.roncs.y }; this.kint = []; this.rakomany = 1;
    if (van('asvany')) for (const f of [.3, .52, .74]) { const [x, y] = felszin(f); this.kint.push({ t: 'asvany', x, y, m: 1 }); }
    if (van('jelado')) { const [x, y] = felszin(.56); this.kint.push({ t: 'jelado', x, y, m: 1 }); }
    if (van('vadasz')) L.lenyek.push({ t: 'harcsa', x: utX(.6)[0], kesz: 0, fo: 1 });
    if (van('raj')) for (const f of [.24, .47, .72]) L.lenyek.push({ t: 'fogas', x: utX(f)[0], kesz: 0 });
  }
  get melyseg() { return this.L.melyseg + this.hajo.y + 4.5; }
  ev(t, o = {}) { this.esem.push({ t, ...o }); }

  /* ---------- geometria ---------- */
  korvonal() { const P = []; for (let i = 0; i < TEST.length; i++) { const a = TEST[i], b = TEST[(i + 1) % TEST.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 1.1); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return P; }
  bent(lx, ly) { let c = false; for (let i = 0, j = TEST.length - 1; i < TEST.length; j = i++) { const a = TEST[i], b = TEST[j]; if ((a[1] > ly) !== (b[1] > ly) && lx < (b[0] - a[0]) * (ly - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  szint_(r) { return r.viz / r.w; }                                   // vízmagasság a padlótól
  vizY(r) { return r.padlo - r.viz / r.w; }                           // a vízfelszín helyi y-ja
  lekHely(b) { const r = this.sz[b.sz]; return b.old === 'b' ? [r.x, r.y + b.p * r.h] : b.old === 'j' ? [r.x + r.w, r.y + b.p * r.h] : b.old === 'f' ? [r.x + b.p * r.w, r.y] : [r.x + b.p * r.w, r.padlo]; }
  // lék a hajó egy helyi pontjához legközelebbi külső falon
  lekPontnal(lx, ly, m) {
    m *= 1 - .15 * this.fejl.test; let best = null, bd = 1e9; for (const r of this.sz) { if (r.ball) continue; const K = r.kulso, jel = [];   // a ballaszttartály kettős falú, nem lékel
      if (K.b) jel.push(['b', r.x, clamp(ly, r.y + .3, r.padlo - .3)]); if (K.j) jel.push(['j', r.x + r.w, clamp(ly, r.y + .3, r.padlo - .3)]);
      for (const c of K.f) jel.push(['f', clamp(lx, Math.max(r.x + .3, c * CW + .3), Math.min(r.x + r.w - .3, (c + 1) * CW - .3)), r.y]);
      for (const c of K.l) jel.push(['l', clamp(lx, Math.max(r.x + .3, c * CW + .3), Math.min(r.x + r.w - .3, (c + 1) * CW - .3)), r.padlo]);
      for (const [o, x, y] of jel) { const d = Math.hypot(x - lx, y - ly); if (d < bd) { bd = d; best = { sz: r.i, old: o, p: o === 'b' || o === 'j' ? (y - r.y) / r.h : (x - r.x) / r.w }; } } }
    if (!best) return null; const regi = this.lek.find(b => b.sz === best.sz && b.old === best.old && Math.abs(b.p - best.p) < .22);
    if (regi) { regi.m = Math.min(1, regi.m + m); return regi; } best.m = Math.min(1, m); this.lek.push(best); this.ev('lek', { sz: best.sz }); return best;
  }

  /* ---------- fő lépés ---------- */
  step(dt) {
    if (this.vege) return; this.ido += dt;
    for (const e of this.em) { if (e.fekszik > 0) e.fekszik -= dt; e.tant = Math.max(0, (e.tant || 0) - dt * 1.4); const petyh = this.petyhudt(e);
      if (e.huz != null) { const o = this.em[e.huz]; if (petyh || (o.el && !o.eszm) || (e.i !== this.en && e.parancs !== 'kovet')) e.huz = null; }
      if (petyh) { const b = e.be; b.x = b.y = b.munka = b.targy = 0; e.gep = null; e.munka = 0; this.testMozog(e, dt); continue; }
      if (e.i === this.en) this.jatekosBe(e); else this.bot(e, dt); this.mozog(e, dt); this.cselekszik(e, dt); }
    this.nyilasok(dt); this.aram(dt); this.viz(dt); this.tuzek(dt); this.elet(dt); this.hajoMozog(dt); this.lenyek(dt); this.lovedekek(dt); this.kuldetes(dt);
    if (!this.em.some(e => e.el)) this.vege = 'vesztes';
  }
  jatekosBe(e) { const b = this.be; e.be.x = e.gep === 'navpult' ? 0 : b.x; e.be.y = e.gep === 'navpult' ? 0 : b.y; e.be.munka = b.munka; e.be.targy = b.targy; if ((b.x || b.y) && e.gep && e.gep !== 'navpult' && e.gep !== 'lovpult') e.gep = null;
    if (e.gep === 'navpult') { this.nav.vx = b.x; this.nav.vy = b.y; if (b.x || b.y) this.nav.auto = 0; } }

  /* ---------- rongybaba-állapot: eszméletlen, halott vagy épp ledöntötte valami ---------- */
  petyhudt(e) { return !e.el || !!e.eszm || e.fekszik > 0; }
  leut(e, ido) { if (!e.el || e.eszm) return; if (!(e.fekszik > 0)) this.ev('eses', { i: e.i }); e.fekszik = Math.max(e.fekszik || 0, ido); e.gep = null; }
  huzo(e) { return this.em.find(o => o.huz === e.i && !this.petyhudt(o)); }
  // kit lehetne megfogni: a legközelebbi eszméletlen vagy halott társ
  vonszolhato(e) { let b = null, bd = 1.7; for (const o of this.em) { if (o === e || (o.el && !o.eszm)) continue; if (e.szoba < 0 ? o.szoba >= 0 : o.szoba !== e.szoba) continue; const d = Math.hypot(o.x - e.x, (o.y - e.y) * (e.szoba < 0 ? 1 : .35)); if (d < bd) { bd = d; b = o; } } return b; }
  megfog(i = this.en) { const e = this.em[i]; if (this.petyhudt(e) || e.mod === 'maszik') return; if (e.huz != null) { e.huz = null; return; } const o = this.vonszolhato(e); if (o) { e.huz = o.i; e.gep = null; this.ev('felvesz'); } }
  // a petyhüdt test csúszik, esik, a vízben a felszín alatt lebeg, a nyitott ajtón átsodródik; ha húzzák, a húzóját követi
  testMozog(e, dt) {
    const d = this.huzo(e); if (e.mod === 'maszik') { e.mod = 'all'; const L = e.letraO; if (L && e.y > this.sz[L.f].padlo + .05) e.szoba = L.a; }
    if (d) { if (d.szoba < 0) { e.szoba = -1; const k = Math.min(1, dt * 7); e.x += (d.x - d.arc * .9 - e.x) * k; e.y += (d.y - e.y) * k; e.vx = d.vx; e.vy = d.vy; e.mod = 'uszik'; return; }
      if (e.szoba < 0) { e.x = d.x; e.y = d.y; } e.szoba = d.szoba; const r = this.sz[e.szoba], k = Math.min(1, dt * 8); e.x += (clamp(d.x - d.arc * .75, r.x + .3, r.x + r.w - .3) - e.x) * k;
      e.y += ((d.mod === 'maszik' ? Math.min(r.padlo, d.y + .55) : d.mod === 'uszik' ? d.y : r.padlo) - e.y) * k; e.vx = d.vx; e.vy = 0; e.mod = this.szint_(r) > 1.15 ? 'uszik' : 'all'; return; }
    if (e.szoba < 0) return this.kintMozog(e, dt);
    const r = this.sz[e.szoba], viz = this.szint_(r), vizben = viz > 1.0; e.mod = vizben ? 'uszik' : 'all';
    e.vx *= 1 - Math.min(1, dt * (vizben ? 1.2 : viz > .3 ? 2 : 3.5)); let nx = e.x + e.vx * dt; const bal = r.x + .35, jobb = r.x + r.w - .35;
    if (nx < bal) { const a = this.ajto.find(a => a.b === r.i); if (a && a.ny > .7) { if (nx < a.x) e.szoba = a.a; } else { nx = bal; e.vx *= -.2; } }
    if (nx > jobb) { const a = this.ajto.find(a => a.a === r.i); if (a && a.ny > .7) { if (nx > a.x) e.szoba = a.b; } else { nx = jobb; e.vx *= -.2; } }
    e.x = nx; const cel = vizben ? Math.max(r.y + 1.1, this.vizY(r) + .8) : r.padlo;
    if (e.y < cel - .02) { e.vy = Math.min(e.vy + (vizben ? 1.5 : 9) * dt, vizben ? .8 : 12); e.y = Math.min(cel, e.y + e.vy * dt); } else { e.vy = 0; e.y += (cel - e.y) * Math.min(1, dt * 1.5); } e.y = Math.min(e.y, r.padlo);
  }

  /* ---------- mozgás ---------- */
  ajtoKozott(a, b) { return this.ajto.find(d => (d.a === a && d.b === b) || (d.a === b && d.b === a)); }
  mozog(e, dt) {
    const H = this.hajo, b = e.be; if (e.eszm) { b.x = b.y = 0; }
    if (e.szoba < 0) return this.kintMozog(e, dt);
    const r = this.sz[e.szoba], viz = this.szint_(r); if (e.gep && (b.x || b.y)) e.gep = null;
    if (b.x) e.arc = sgn(b.x);
    if (e.mod === 'maszik') {
      const L = e.letraO, F = this.sz[L.f], Al = this.sz[L.a], yH = F.padlo; e.x += (L.x - e.x) * Math.min(1, dt * 12); e.vy = b.y * MASZ * (viz > 1 ? .7 : 1) * (e.huz != null ? .55 : 1); let ny = e.y + e.vy * dt;
      if (L.ny < .7) { L.kell = 1; if (e.szoba === L.a) ny = Math.max(ny, yH + MAGAS + .25); else ny = Math.min(ny, yH); }        // zárt nyílás: nem lehet átbújni
      e.y = clamp(ny, F.padlo, Al.padlo); e.szoba = e.y < yH + .9 ? L.f : L.a; e.lep += Math.abs(e.vy) * dt;
      if (e.y <= F.padlo + .001 && (b.y < 0 || b.x)) { e.mod = 'all'; e.y = F.padlo; e.szoba = L.f; } else if (e.y >= Al.padlo - .001) { e.mod = 'all'; e.y = Al.padlo; e.szoba = L.a; }
      else if (b.x && e.szoba === L.a && Al.padlo - e.y < .5) { e.mod = 'all'; e.y = Al.padlo; }
      return;
    }
    // létrára lépés
    if (b.y && !e.gep) for (const L of this.letra) { if (Math.abs(e.x - L.x) > .6) continue; if (b.y < 0 && e.szoba === L.a && (e.mod === 'all' || e.y < r.padlo + .01)) { e.mod = 'maszik'; e.letraO = L; return; } if (b.y > 0 && e.szoba === L.f && r.padlo - e.y < .2) { e.mod = 'maszik'; e.letraO = L; L.kell = 1; return; } }
    const uszik = viz > 1.15 && (e.mod === 'uszik' || viz > 1.3); e.mod = uszik ? 'uszik' : 'all';
    const seb = (uszik ? USZ : SEB * (viz > .4 ? .65 : 1) * (e.kez === 'lada' ? .8 : 1)) * (e.huz != null ? .6 : 1); e.vx += (b.x * seb - e.vx) * Math.min(1, dt * (uszik ? 4 : 14)); let nx = e.x + e.vx * dt;
    if (uszik) { e.vy += (b.y * USZ - e.vy) * Math.min(1, dt * 4); e.y = clamp(e.y + e.vy * dt, Math.max(r.y + MAGAS * .6, this.vizY(r) + .55), r.padlo);
      if (e.szoba === this.kulsoNy.sz && this.kulsoNy.ny > .7 && Math.abs(e.x - this.kulsoNy.x) < .7 && e.y >= r.padlo - .05 && b.y > 0) { e.szoba = -1; e.x = H.x + this.kulsoNy.x; e.y = H.y + r.padlo + 1.2; e.vx = H.vx; e.vy = H.vy + 1; e.mod = 'uszik'; return; } }
    else { e.y = Math.min(r.padlo, e.y + 6 * dt); e.vy = 0; }
    // falak és ajtók
    const bal = r.x + .35, jobb = r.x + r.w - .35, atmehet = d => d && d.ny > .7 && (!uszik || e.y > r.padlo - AJTO_M + MAGAS * .5 - .2);
    if (nx < bal) { const d = this.ajto.find(d => this.sz[d.b] === r), sz = d ? this.sz[d.a] : null; if (d && Math.abs(e.y - r.padlo) < AJTO_M && !d.zarva) d.kell = 1; if (atmehet(d)) { if (nx < d.x) { e.szoba = sz.i; e.y = Math.min(e.y, sz.padlo); } } else nx = bal; }
    if (nx > jobb) { const d = this.ajto.find(d => this.sz[d.a] === r), sz = d ? this.sz[d.b] : null; if (d && Math.abs(e.y - r.padlo) < AJTO_M && !d.zarva) d.kell = 1; if (atmehet(d)) { if (nx > d.x) { e.szoba = sz.i; e.y = Math.min(e.y, sz.padlo); } } else nx = jobb; }
    e.x = nx; e.lep += Math.abs(e.vx) * dt;
  }
  kintMozog(e, dt) {
    const H = this.hajo, L = this.L, b = e.be; e.mod = 'uszik'; if (b.x) e.arc = sgn(b.x);
    const ksz = KINT_USZ * (e.huz != null ? .7 : 1); e.vx += (b.x * ksz - e.vx) * Math.min(1, dt * 2.5); e.vy += (b.y * ksz + .15 - e.vy) * Math.min(1, dt * 2.5); e.x += e.vx * dt; e.y += e.vy * dt; e.lep += Math.hypot(e.vx, e.vy) * dt;
    for (let k = 0; k < 2; k++) { const s = L.s(e.x, e.y - .8); if (s > -.04) { const n = L.n(e.x, e.y - .8); e.x += n[0] * .25; e.y += n[1] * .25; const vn = e.vx * n[0] + e.vy * n[1]; if (vn < 0) { e.vx -= vn * n[0]; e.vy -= vn * n[1]; } } }
    // a hajótest: csak a nyitott zsilipen át lehet bejutni
    const lx = e.x - H.x, ly = e.y - .8 - H.y, r = this.sz[this.kulsoNy.sz];
    if (this.kulsoNy.ny > .7 && Math.abs(lx - this.kulsoNy.x) < .8 && ly < r.padlo + .9 && ly > r.padlo - .6 && b.y < 0) { e.szoba = r.i; e.x = this.kulsoNy.x; e.y = r.padlo - .1; e.vx = e.vy = 0; return; }
    if (this.bent(lx, ly)) { let bd = 1e9, bn = [0, 1]; for (let i = 0; i < TEST.length; i++) { const a = TEST[i], c = TEST[(i + 1) % TEST.length], ex = c[0] - a[0], ey = c[1] - a[1], t = clamp(((lx - a[0]) * ex + (ly - a[1]) * ey) / (ex * ex + ey * ey), 0, 1), px = a[0] + ex * t, py = a[1] + ey * t, d = Math.hypot(px - lx, py - ly); if (d < bd) { bd = d; const l = Math.hypot(ex, ey); bn = [ey / l, -ex / l, px, py]; } }
      e.x = H.x + bn[2] + bn[0] * .1; e.y = H.y + bn[3] + bn[1] * .1 + .8; e.vx = H.vx; e.vy = H.vy; }
  }

  /* ---------- cselekvések: javítás, oltás, tárgyak ---------- */
  // a legközelebbi teendő az ember hatókörében
  kozelben(e) {
    if (e.szoba < 0) return null; let best = null, bd = 1e9; const nez = (t, o, x, tav) => { const d = Math.abs(x - e.x); if (d < tav && d < bd) { bd = d; best = { t, o }; } };
    for (const f of this.tuz) if (f.sz === e.szoba) nez('tuz', f, f.x, 2.2);
    if (best) return best;
    for (const b of this.lek) if (b.sz === e.szoba) nez('lek', b, this.lekHely(b)[0], 1.7);
    if (best) return best;
    for (const k in this.gep) { const g = this.gep[k]; if (g.szoba === e.szoba && g.all < .999) nez('gep', g, g.x, 1.3); }
    return best;
  }
  gepKozel(e) { let best = null, bd = 1.2; for (const k in this.gep) { const g = this.gep[k]; if (g.szoba !== e.szoba) continue; const d = Math.abs(g.x - e.x); if (d < bd) { bd = d; best = g; } } return best; }
  cselekszik(e, dt) {
    e.munka = 0; const b = e.be;
    if (e.szoba < 0) {   // kint: mintavétel a lelőhelyen, a jeladó javítása
      if (b.munka && !e.eszm) for (const o of this.kint) if (o.m > 0 && Math.hypot(o.x - e.x, o.y - (e.y - .8)) < 2.8) { e.munka = 3; e.munkaO = o; o.m -= dt / (o.t === 'jelado' ? 6 : 3.5); if (o.m <= 0) { o.m = 0; this.ev(o.t === 'jelado' ? 'berak' : 'felvesz'); const k = this.kuld.find(k => k.t === o.t); if (k) k.db++; } break; }
      return; }
    if (e.eszm || e.mod === 'maszik') return;
    if (b.munka) { const k = this.kozelben(e), gy = e.szerep === 'Szerelő' ? 1.6 : e.szerep === 'Gépész' ? 1.25 : 1;
      if (k) { e.gep = null; e.munka = k.t === 'tuz' ? 2 : 1; e.munkaO = k; const x = k.t === 'lek' ? this.lekHely(k.o)[0] : k.o.x; if (Math.abs(x - e.x) > .2) e.arc = sgn(x - e.x);
        if (k.t === 'lek') { k.o.m -= dt * .05 * gy; if (k.o.m <= 0) { this.lek.splice(this.lek.indexOf(k.o), 1); this.ev('hegesztve'); } }
        else if (k.t === 'gep') k.o.all = Math.min(1, k.o.all + dt * .1 * gy);
        else { k.o.m -= dt * (e.kez === 'porolto' ? .5 : .12); if (k.o.m <= 0) this.tuz.splice(this.tuz.indexOf(k.o), 1); } } }
    if (b.targy && e.kez === 'elsoseg') { const t = this.em.filter(o => o.el && o.szoba === e.szoba && Math.abs(o.x - e.x) < 1.5).sort((a, c) => a.hp - c.hp)[0]; if (t && t.hp < 100) { t.hp = Math.min(100, t.hp + 60); t.eszm = 0; e.kez = null; this.ev('gyogy'); } }
  }
  // E: berendezés használata / tárgy felvétele / behelyezése
  hasznal(i = this.en) {
    const e = this.em[i]; if (this.petyhudt(e)) return null; if (e.gep) { e.gep = null; return null; }
    if (e.szoba < 0) { if (this.lada.all === 'roncs' && !e.kez && Math.hypot(e.x - this.lada.x, e.y - this.lada.y) < 2.2) { e.kez = 'lada'; this.lada.all = 'kezben'; this.ev('felvesz'); } return null; }
    const t = this.targy.find(t => t.szoba === e.szoba && Math.abs(t.x - e.x) < 1); const g = this.gepKozel(e);
    if (g && e.kez) { if (g.t === 'reaktor' && e.kez === 'rud') { const j = this.R.rud[0] <= this.R.rud[1] ? 0 : 1; if (this.R.rud[j] < 50) { this.R.rud[j] = 100; e.kez = null; this.ev('berak'); return null; } }
      if (g.t === 'lovpult' && e.kez === 'loszer' && this.loveg.loszer <= 8) { this.loveg.loszer += 8; e.kez = null; this.ev('berak'); return null; }
      if (g.t === 'szekreny') { if (e.kez === 'lada') { this.A.lada++; this.lada.all = 'kesz'; } else this.A.keszlet[e.kez]++; e.kez = null; this.ev('berak'); return null; } }
    if (!g && t && !e.kez) { e.kez = t.t; this.targy.splice(this.targy.indexOf(t), 1); this.ev('felvesz'); return null; }
    if (g) { if (g.all < .15 && g.el) { this.ev('hibas', { n: g.n }); return null; } e.gep = g.id; e.vx = 0; return g; }
    return null;
  }
  ledob(i = this.en) { const e = this.em[i]; if (!e.kez || e.szoba < 0) return; this.targy.push({ t: e.kez, szoba: e.szoba, x: e.x + e.arc * .4 }); if (e.kez === 'lada') this.lada.all = 'padlon'; e.kez = null; }
  kivesz(t, i = this.en) { const e = this.em[i], K = this.A.keszlet; if (K[t] <= 0) return; if (t === 'buvar') { if (e.ruha) return; e.ruha = 'buvar'; e.tank = 300; K.buvar--; return; } if (e.kez) return; e.kez = t; K[t]--; }
  ruhaLe(i = this.en) { const e = this.em[i]; if (e.ruha && e.szoba >= 0) { e.ruha = null; this.A.keszlet.buvar++; } }
  zsilipez(mit) { const r = this.sz[this.kulsoNy.sz], be = this.letra.find(L => L.zs);
    if (mit === 'elaraszt' && this.zsilip === 'szaraz') { be.zarva = true; this.zsilip = 'araszt'; } else if (mit === 'urit' && (this.zsilip === 'nyitva' || this.zsilip === 'araszt')) this.zsilip = 'urit'; }

  /* ---------- ajtók, nyílások ---------- */
  nyilasok(dt) {
    for (const d of this.ajto) { if (!d.zarva) for (const e of this.em) if (e.el && e.i !== this.en && (e.szoba === d.a || e.szoba === d.b) && Math.abs(e.x - d.x) < .9 && e.ut && e.ut.ajto === d) d.kell = 1;
      if (d.kell && !d.zarva) { if (d.t <= 0 && d.ny < .1) this.ev('ajto'); d.t = .9; } d.kell = 0; d.t -= dt; d.ny = clamp(d.ny + (d.t > 0 && !d.zarva ? 1 : -1) * dt * 4, 0, 1); }
    for (const L of this.letra) { if (L.kell && !L.zarva) L.t = 1.2; L.kell = 0; for (const e of this.em) if (e.el && e.mod === 'maszik' && e.letraO === L && !L.zarva) L.t = Math.max(L.t, .6); L.t -= dt; L.ny = clamp(L.ny + (L.t > 0 && !L.zarva ? 1 : -1) * dt * 4, 0, 1); }
    // zsilip
    const r = this.sz[this.kulsoNy.sz], K = this.kulsoNy, be = this.letra.find(L => L.zs);
    if (this.zsilip === 'araszt') { if (be.ny < .05) { r.viz = Math.min(r.cap, r.viz + 5 * dt); if (r.viz >= r.cap * .98) { K.ny = Math.min(1, K.ny + dt * 2); if (K.ny >= 1) this.zsilip = 'nyitva'; } } }
    else if (this.zsilip === 'urit') { K.ny = Math.max(0, K.ny - dt * 2); if (K.ny <= 0) { const p = this.tap('szivattyu', 'fenek'); r.viz = Math.max(0, r.viz - 2.6 * (1 + .35 * this.fejl.szivattyu) * dt * p); this.zsFogy = p > 0 ? 1 : 0; if (r.viz <= .01) { this.zsilip = 'szaraz'; be.zarva = false; this.zsFogy = 0; } } }
    else this.zsFogy = 0;
    if (this.zsilip === 'nyitva') r.viz = r.cap;
  }

  /* ---------- áram ---------- */
  // egy berendezés tényleges tápja (0..1): ellátottság · megszakító · állapot
  tap(megsz, gid) { const g = gid ? this.gep[gid] : null; if (!this.megsz[megsz]) return 0; if (g && g.all < .15) return 0; return this.ell * (g ? .35 + .65 * g.all : 1); }
  aram(dt) {
    const R = this.R, F = FOGYASZTAS, M = this.megsz, G = this.gep, el = G.eloszto.all >= .15;
    // igények
    const hajt = M.hajtomu && G.hajtomu.all >= .15 ? Math.min(1, Math.hypot(this.tolo || 0, 0)) * F.hajtomu : 0;
    const fen = M.szivattyu && G.fenek.all >= .15 && (this.fenekKell || this.zsFogy) ? F.fenek : 0, ball = M.szivattyu ? (this.ballMegy || 0) * F.ballsz : 0;
    const L = this.terheles = hajt + fen + ball + (M.oxigen && G.oxigen.all >= .15 ? F.oxigen : 0) + (M.vilagitas ? F.vilagitas : 0) + (M.szonar ? F.szonar : 0) + (M.loveg && this.loveg.toltes < 1 ? F.loveg : 0) + 4;
    // reaktor
    const rudak = R.rud.filter(v => v > 0).length, kezelo = this.em.some(e => e.el && !e.eszm && e.parancs === 'reaktor' && e.i !== this.en && e.szoba === G.reaktor.szoba), autoOk = R.auto && (G.reaktor.all >= .4 || kezelo);
    const max = REAKTOR_MAX * (rudak === 2 ? 1 : rudak === 1 ? .6 : 0) * (.3 + .7 * G.reaktor.all); this.R.autoOk = autoOk;
    if (autoOk) R.cel = L * 1.04 + (this.akku.t < this.akku.max * .95 ? 18 : 0);
    const cel = Math.min(max, R.cel); R.ki += clamp(cel - R.ki, -30 * dt, 30 * dt); if (R.ki < 0) R.ki = 0;
    const fogy = R.ki / REAKTOR_MAX * .26 * (1 - .2 * this.fejl.reaktor) * dt; for (let i = 0; i < 2; i++) if (R.rud[i] > 0) R.rud[i] = Math.max(0, R.rud[i] - fogy / Math.max(1, rudak));
    R.ho += ((20 + R.ki / REAKTOR_MAX * 62 + (1 - G.reaktor.all) * 45 + (R.ki > L * 1.5 + 25 ? 25 : 0)) - R.ho) * Math.min(1, dt * .4);
    if (R.ho > 100) { G.reaktor.all = Math.max(0, G.reaktor.all - .02 * dt); if (rnd() < dt * .08) this.gyullad(G.reaktor.szoba, G.reaktor.x); }
    // ellátás: reaktor + akkumulátor
    let ell = 0; if (el) { let van = R.ki; const hiany = L - van; if (hiany > 0 && this.akku.t > 0 && G.akku.all >= .15) { const a = Math.min(hiany, 70, this.akku.t / dt); van += a; this.akku.t -= a * dt; } else if (hiany < 0 && G.akku.all >= .15) this.akku.t = Math.min(this.akku.max, this.akku.t + Math.min(-hiany, 30) * dt); ell = L > 0 ? clamp(van / L, 0, 1) : 1; }
    this.ell = ell;
    // túlfeszültség: a reaktor sokkal többet ad, mint amennyi fogy
    if (R.ki > L * 1.5 + 25 && el) { R.tul += dt; if (R.tul > 3) { G.eloszto.all = Math.max(0, G.eloszto.all - .06 * dt); if (rnd() < dt * .5) this.ev('szikra', { sz: G.eloszto.szoba, x: G.eloszto.x }); if (rnd() < dt * .05) this.gyullad(G.eloszto.szoba, G.eloszto.x); } } else R.tul = Math.max(0, R.tul - dt);
    // világítás helyiségenként
    const fe = ell * (M.vilagitas ? 1 : 0); for (const r of this.sz) r.feny += ((r.ball ? fe * .35 : fe) - r.feny) * Math.min(1, dt * 5);
    // elektromos berendezések a víz alatt tönkremennek
    for (const k in G) { const g = G[k]; if (g.el && this.szint_(this.sz[g.szoba]) > 1.0 && !this.sz[g.szoba].ball && g.t !== 'fenek') g.all = Math.max(0, g.all - .018 * dt); }
    // löveg töltése, oxigén
    if (this.loveg.toltes < 1) this.loveg.toltes = Math.min(1, this.loveg.toltes + dt / 1.3 * (1 + .3 * this.fejl.loveg) * this.tap('loveg', 'lovpult'));
    const ox = this.tap('oxigen', 'oxigen');
    for (const r of this.sz) { if (r.ball) continue; const leg = Math.max(.5, r.cap - r.viz); let fo = 0; for (const e of this.em) if (e.el && e.szoba === r.i && !e.ruha) fo++; r.o2 = clamp(r.o2 + (ox * .035 - fo * .11 / leg) * dt, 0, 1); }
  }
  gyullad(sz, x) { if (this.tuz.some(f => f.sz === sz && Math.abs(f.x - x) < 1.2) || this.szint_(this.sz[sz]) > .5) return; this.tuz.push({ sz, x, m: .25 }); this.ev('tuz', { sz }); }

  /* ---------- víz ---------- */
  viz(dt) {
    const mely = Math.max(10, this.melyseg), S = this.sz;
    for (const b of this.lek) { const r = S[b.sz]; b.aram = b.m * 1.5 * Math.sqrt(mely / 100) * (r.viz >= r.cap ? .15 : 1); r.viz += b.aram * dt;
      if ((b.old === 'b' || b.old === 'j') && b.m > .3) { const [lx, ly] = this.lekHely(b), ir = b.old === 'b' ? 1 : -1; if (ly < this.vizY(r)) for (const e of this.em) { if (e.szoba !== r.i) continue; const t = ir * (e.x - lx); if (t < 0 || t > 2.4 || Math.abs(e.y - .9 - ly) > 1.3) continue; e.vx += ir * b.m * 10 * dt; if (e.el && !e.munka && b.m > .6 && rnd() < dt * .8) this.leut(e, .6 + rnd() * .5); } } }
    // ajtók: kiegyenlítődik a szint
    for (const d of this.ajto) { if (d.ny < .1) continue; const A = S[d.a], B = S[d.b], hA = this.szint_(A) + (A.padlo - B.padlo), hB = this.szint_(B), dif = hA - hB; if (Math.abs(dif) < .005) continue;
      const q = clamp(dif * 4.5 * d.ny * dt, -Math.abs(dif) * A.w * B.w / (A.w + B.w), Math.abs(dif) * A.w * B.w / (A.w + B.w)); const v = q > 0 ? Math.min(q, A.viz) : -Math.min(-q, B.viz); A.viz -= v; B.viz += v;
      const f = v / dt; if (Math.abs(f) > 1.2) { const ir = f > 0 ? 1 : -1, cel = f > 0 ? B : A; for (const e of this.em) { if (e.szoba !== cel.i || Math.abs(e.x - d.x) > 2.6 || cel.padlo - e.y > 1.2) continue; e.vx += ir * Math.min(5, Math.abs(f)) * 2.5 * dt; if (e.el && Math.abs(f) > 2.5 && rnd() < dt * 2.5) this.leut(e, .7 + rnd() * .5); } } }
    // nyílások: a víz lefolyik; ha lent megtelt, felfelé nyomul
    for (const L of this.letra) { if (L.ny < .1) continue; const F = S[L.f], A = S[L.a]; if (F.viz > 0 && A.viz < A.cap) { const v = Math.min(F.viz, 3.5 * L.ny * dt * (.4 + this.szint_(F)), A.cap - A.viz); F.viz -= v; A.viz += v; } if (A.viz > A.cap) { const v = A.viz - A.cap; A.viz = A.cap; F.viz += v; } }
    // túltelt helyiség: nyitott ajtón át a szomszédba, különben megáll a beáramlás
    for (const r of S) if (r.viz > r.cap) { let t = r.viz - r.cap; r.viz = r.cap; for (const d of this.ajto) { if (d.ny < .1 || (d.a !== r.i && d.b !== r.i)) continue; const o = S[d.a === r.i ? d.b : d.a], v = Math.min(t, o.cap - o.viz); o.viz += v; t -= v; } }
    // fenékszivattyú: a lakott helyiségekből (a ballaszt és a nyitott zsilip nem)
    const p = this.tap('szivattyu', 'fenek'); let ossz = 0; for (const r of S) if (!r.ball && !(r.i === this.kulsoNy.sz && this.zsilip !== 'szaraz')) ossz += r.viz; this.fenekKell = ossz > .05;
    if (ossz > 0 && p > 0) { const el = Math.min(ossz, .75 * (1 + .35 * this.fejl.szivattyu) * p * dt); for (const r of S) if (!r.ball && !(r.i === this.kulsoNy.sz && this.zsilip !== 'szaraz')) r.viz -= el * r.viz / ossz; }
    for (const r of S) if (r.viz < 0) r.viz = 0;
    // ballaszt: a navigáció a kívánt függőleges sebességhez tölt vagy ürít
    const N = this.nav, H = this.hajo, kiv = N.celVy ?? 0; N.bint = clamp(N.bint + (kiv - H.vy) * .5 * dt, -.6, .6); const celT = clamp(BALL_SEM + (kiv - H.vy) * .35 + N.bint, .03, .97); let megy = 0;
    for (const id of ['hbsz', 'ebsz']) { const g = this.gep[id], r = S[g.szoba], pp = this.tap('szivattyu', id), kul = celT * r.cap - r.viz; if (Math.abs(kul) > .05 && pp > 0) { r.viz = clamp(r.viz + clamp(kul, -2.4 * (1 + .25 * this.fejl.szivattyu) * pp * dt, 2.4 * (1 + .25 * this.fejl.szivattyu) * pp * dt), 0, r.cap); megy++; } }
    this.ballMegy = megy;
  }
  // a semlegeshez képest mennyivel több víz van a hajóban (m²): ettől süllyed
  tobblet() { let t = 0; for (const r of this.sz) t += r.ball ? r.viz - r.cap * BALL_SEM : r.viz * (r.i === this.kulsoNy.sz && this.zsilip !== 'szaraz' ? .35 : 1); return t; }

  tuzek(dt) {
    for (let i = this.tuz.length - 1; i >= 0; i--) { const f = this.tuz[i], r = this.sz[f.sz]; if (this.szint_(r) > .7 || r.o2 < .12) f.m -= dt * .5; else f.m = Math.min(1, f.m + dt * .035); r.o2 = Math.max(0, r.o2 - f.m * .02 * dt);
      for (const k in this.gep) { const g = this.gep[k]; if (g.szoba === f.sz && Math.abs(g.x - f.x) < 1.6) g.all = Math.max(0, g.all - f.m * .03 * dt); }
      for (const e of this.em) if (e.el && e.szoba === f.sz && Math.abs(e.x - f.x) < 1.1 + f.m) e.hp -= f.m * 9 * dt;
      if (f.m > .7 && rnd() < dt * .03) this.gyullad(f.sz, clamp(f.x + (rnd() - .5) * 4, r.x + .6, r.x + r.w - .6)); if (f.m <= 0) this.tuz.splice(i, 1); }
  }

  /* ---------- életjelek ---------- */
  elet(dt) {
    for (const e of this.em) { if (!e.el) continue; let levego;
      if (e.szoba < 0) { levego = false; if (!e.ruha) e.hp -= (6 + this.melyseg / 25) * dt; else if (this.melyseg > this.roppanas + 20) e.hp -= 5 * dt; }
      else { const r = this.sz[e.szoba], fejY = e.y - (e.mod === 'uszik' ? .5 : MAGAS - .15); levego = fejY < this.vizY(r) - .02 && r.o2 > .22; }
      if (e.ruha) { if (!levego) { e.tank -= dt; if (e.tank <= 0) { e.tank = 0; e.ox -= 100 / 30 * dt; } else e.ox = Math.min(100, e.ox + 30 * dt); } else { e.ox = Math.min(100, e.ox + 30 * dt); if (e.szoba >= 0) e.tank = Math.min(300, e.tank + 6 * dt); } }
      else if (levego) e.ox = Math.min(100, e.ox + 28 * dt); else e.ox -= 100 / 38 * dt;
      if (e.ox <= 0) { e.ox = 0; e.hp -= 9 * dt; e.eszm = 1; } else if (e.eszm && e.ox > 30 && e.hp > 15) e.eszm = 0;
      if (e.hp < 100 && e.hp > 0 && levego && !e.eszm) e.hp = Math.min(100, e.hp + .25 * dt);
      if (e.hp <= 0) { e.hp = 0; e.el = 0; e.gep = null; if (e.kez === 'lada') { this.lada.all = e.szoba < 0 ? 'roncs' : 'padlon'; if (e.szoba < 0) { this.lada.x = e.x; this.lada.y = e.y; } else this.targy.push({ t: 'lada', szoba: e.szoba, x: e.x }); e.kez = null; } this.ev('halal', { nev: e.nev });
        if (e.i === this.en) { const m = this.em.find(o => o.el && !o.eszm) || this.em.find(o => o.el); if (m) this.en = m.i; } } }
  }

  /* ---------- a hajó mozgása ---------- */
  hajoMozog(dt) {
    const H = this.hajo, N = this.nav, L = this.L;
    // robotkormány: a járat középvonalát követi
    let kx = N.vx, ky = N.vy; this.utI = L.utIndex(H.x + 12.8, H.y + 4.5, this.utI);
    if (N.auto) {   // a cél felé annyit süllyed vagy emelkedik, amennyit az előrehaladás megkíván, és visszahúz a középvonalra
      const cx = H.x + 12.8, cy = H.y + 4.5, c = L.ut[Math.min(L.ut.length - 1, this.utI + 10)], kozel = L.ut[this.utI], hiba = kozel[1] - cy, dx = Math.max(8, c[0] - cx), veg = Math.hypot(L.cel[0] - cx, L.cel[1] - cy);
      const s = veg < 26 ? 0 : veg < 80 ? .35 : .75 * clamp(1 - (Math.abs(hiba) - 3) / 8, .3, 1); kx = s; ky = clamp((Math.max(0, H.vx) * (c[1] - cy) / dx + hiba * .14) / 2.6, -1, 1); if (veg < 26) ky = clamp((L.cel[1] - cy) / 6, -1, 1); }
    if (this.gep.navpult.all < .15 || this.ell < .15) { kx = 0; ky = 0; }      // áram vagy pult nélkül nincs kormányzás
    const pe = this.tap('hajtomu', 'hajtomu'); this.tolo = kx; N.celVy = ky * 2.6;
    H.vx += (1.7 * (1 + .15 * this.fejl.hajtomu) * kx * pe - .12 * H.vx - .03 * H.vx * Math.abs(H.vx)) * dt; H.vy += (.25 * this.tobblet() - .5 * H.vy - .15 * H.vy * Math.abs(H.vy)) * dt;
    H.x += H.vx * dt; H.y += H.vy * dt; H.raz = Math.max(0, H.raz - dt * 2.5); H.utk = Math.max(0, H.utk - dt);
    // ütközés a sziklával: kitolás a felszín normálisa mentén
    for (let it = 0; it < 3; it++) { let px = 0, py = 0, n = 0, mely = 0, hx = 0, hy = 0; for (const p of this.kor) { const s = L.s(H.x + p[0], H.y + p[1]); if (s > 0) { const nn = L.n(H.x + p[0], H.y + p[1]); px += nn[0]; py += nn[1]; n++; if (s > mely) { mely = s; hx = p[0]; hy = p[1]; } } }
      if (!n) break; const l = Math.hypot(px, py) || 1, nx = px / l, ny = py / l, vn = H.vx * nx + H.vy * ny; H.x += nx * Math.min(.6, mely * 12); H.y += ny * Math.min(.6, mely * 12);
      if (vn < 0) { const rug = -vn > 1.1 ? 1.25 : 1; H.vx -= rug * vn * nx; H.vy -= rug * vn * ny; if (-vn > 1.1 && H.utk <= 0) { H.utk = .6; H.raz = Math.min(1, -vn * .35); this.lekPontnal(hx, hy, Math.min(.7, (-vn - .8) * .22)); this.ev('utkozes', { e: -vn }); for (const e of this.em) if (e.szoba >= 0) { e.vx += rug * vn * nx * .8; if (!e.el) continue; if (-vn > 2.2) { e.hp -= (-vn - 2) * 4; this.leut(e, .7 + rnd() * 1.3); } else e.tant = 1; } } } }
    // a kintiek a hajóval együtt sodródnak, ha kapaszkodnak? – nem: a hajón kívül mindenki maga úszik
    // roppanási mélység
    if (this.melyseg > this.roppanas) { this.ropT = (this.ropT || 0) + dt * (1 + (this.melyseg - this.roppanas) / 30); if (this.ropT > 6) { this.ropT = 0; const p = this.kor[Math.floor(rnd() * this.kor.length)]; this.lekPontnal(p[0], p[1], .15 + rnd() * .2); this.ev('nyomas'); } if (this.melyseg > this.roppanas + 70) this.vege = 'roppanas'; }
  }

  /* ---------- élőlények ---------- */
  lenyek(dt) {
    const H = this.hajo, L = this.L, kx = H.x + 12.8, ky = H.y + 4.5;
    for (const t of L.lenyek) if (!t.kesz && kx + 70 > t.x) { t.kesz = 1; const D = LENY[t.t], n = t.t === 'fogas' ? 6 : 1, i = L.utIndex(t.x + 55, ky, this.utI), p = L.ut[Math.min(L.ut.length - 1, i)];
      for (let k = 0; k < n; k++) this.leny.push({ t: t.t, fo: t.fo ? 1 : 0, x: p[0] + (rnd() - .5) * 8, y: p[1] + (rnd() - .5) * 10, vx: 0, vy: 0, hp: t.fo ? Math.round(D.hp * 2.4) : D.hp, all: 'kozelit', ido: 2 + rnd() * 4, szog: rnd() * 6.28, fazis: rnd() * 6, nyom: [] }); this.ev('leny', { l: t.t }); }
    for (let i = this.leny.length - 1; i >= 0; i--) { const c = this.leny[i], D = LENY[c.t]; c.ido -= dt; c.fazis += dt * (2 + Math.hypot(c.vx, c.vy) * .5);
      if (c.all === 'halott') { c.vy += (-.6 - c.vy) * dt; c.vx *= 1 - dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.ido < 0) this.leny.splice(i, 1); continue; }
      let cx, cy, seb = D.seb; const buvar = this.em.find(e => e.el && e.szoba < 0 && Math.hypot(e.x - c.x, e.y - c.y) < 16);
      if (buvar) { cx = buvar.x; cy = buvar.y - .8; if (Math.hypot(cx - c.x, cy - c.y) < D.r + .6 && c.ido < 0) { buvar.hp -= D.kar; c.ido = 1.1; this.ev('harap', { x: c.x, y: c.y }); } }
      else if (c.all === 'kozelit') { c.szog += dt * .5; cx = kx + Math.cos(c.szog) * 24; cy = ky + Math.sin(c.szog) * 12 - 3; seb *= .7; if (c.ido < 0) { c.all = 'tamad'; const p = this.kor[Math.floor(rnd() * this.kor.length)]; c.p = p; c.ido = 7; } }
      else if (c.all === 'tamad') { cx = H.x + c.p[0]; cy = H.y + c.p[1]; seb *= 1.35; const d = Math.hypot(cx - c.x, cy - c.y);
        if (d < D.r * .6 + .7 || this.bent(c.x - H.x, c.y - H.y)) { if (c.t !== 'fogas' || rnd() < .5) this.lekPontnal(c.p[0], c.p[1], D.harap * (c.fo ? 1.3 : 1) * (.7 + rnd() * .6)); H.raz = Math.max(H.raz, D.r * .28); if (c.t === 'harcsa') { H.vx += c.vx * .12; H.vy += c.vy * .12; } { let hr = null, hd = 1e9; for (const r of this.sz) { const dd = Math.hypot(r.x + r.w / 2 - c.p[0], r.y + r.h / 2 - c.p[1]); if (dd < hd) { hd = dd; hr = r; } } for (const e of this.em) if (e.el && e.szoba >= 0) { if (e.szoba === hr.i) { e.vx += (e.x > c.p[0] ? 1 : -1) * D.r * 1.2; if (c.t === 'harcsa' && (c.fo || rnd() < .6)) this.leut(e, .5 + rnd()); else e.tant = 1; } else e.tant = Math.max(e.tant || 0, D.r * .3); } }
          this.ev('tamadas', { l: c.t, x: c.x, y: c.y }); c.all = 'tavol'; c.ido = 2.5 + rnd() * 2; c.vx *= -.6; c.vy *= -.6; } else if (c.ido < 0) { c.all = 'kozelit'; c.ido = 3; } }
      else { cx = c.x + (c.x - kx); cy = c.y + (c.y - ky); if (c.ido < 0) { c.all = 'kozelit'; c.ido = 2 + rnd() * 5; } }
      let dx = cx - c.x, dy = cy - c.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const s = L.s(c.x + c.vx * .6, c.y + c.vy * .6); if (s > -.12) { const n = L.n(c.x, c.y); dx += n[0] * 1.6; dy += n[1] * 1.6; }
      c.vx += (dx * seb - c.vx) * Math.min(1, dt * 1.8); c.vy += (dy * seb - c.vy) * Math.min(1, dt * 1.8); c.x += c.vx * dt; c.y += c.vy * dt;
      if (L.s(c.x, c.y) > 0) { const n = L.n(c.x, c.y); c.x += n[0] * .5; c.y += n[1] * .5; }
      if (c.t === 'angolna') { c.nyom.unshift([c.x, c.y]); if (c.nyom.length > 70) c.nyom.pop(); }
    }
    // a löveg kezelése: a játékos az egérrel céloz, a lövész magától
    const T = this.loveg, tx = H.x + LOVEG_HELY[0], ty = H.y + LOVEG_HELY[1], jatekos = this.em[this.en].gep === 'lovpult', lovesz = this.em.some(e => e.el && !e.eszm && e.i !== this.en && e.parancs === 'loveg' && e.szoba === this.gep.lovpult.szoba && Math.abs(e.x - this.gep.lovpult.x) < 1.5);
    let cel = null, tuz = false;
    if (jatekos) { cel = Math.atan2(this.be.cy - ty, this.be.cx - tx); tuz = this.be.tuz; }
    else if (lovesz) { let b = null, bd = 55; for (const c of this.leny) { if (c.all === 'halott') continue; const d = Math.hypot(c.x - tx, c.y - ty), a = Math.atan2(c.y - ty, c.x - tx); if (d < bd && (a < .45 || a > Math.PI - .45)) { bd = d; b = c; } }
      if (b) { const t = bd / 70; cel = Math.atan2(b.y + b.vy * t - H.vy * t - ty, b.x + b.vx * t - H.vx * t - tx); tuz = Math.abs(sgnSzog(cel - T.szog)) < .06; } }
    if (cel != null) { if (cel > .45 && cel < Math.PI - .45) cel = cel < Math.PI / 2 ? .45 : Math.PI - .45; T.szog += clamp(sgnSzog(cel - T.szog), -2.2 * dt, 2.2 * dt); }
    if (tuz && T.toltes >= 1 && T.loszer > 0 && this.tap('loveg', 'lovpult') > 0) { T.toltes = 0; T.loszer--; this.lov.push({ x: tx + Math.cos(T.szog) * 1.8, y: ty + Math.sin(T.szog) * 1.8, vx: Math.cos(T.szog) * 70 + H.vx, vy: Math.sin(T.szog) * 70 + H.vy, t: 1.6 }); this.ev('loves', { x: tx, y: ty, sz: T.szog }); }
  }
  lovedekek(dt) {
    for (let i = this.lov.length - 1; i >= 0; i--) { const p = this.lov[i]; p.t -= dt; let vege = p.t < 0;
      for (let k = 0; k < 3 && !vege; k++) { p.x += p.vx * dt / 3; p.y += p.vy * dt / 3; if (this.L.s(p.x, p.y) > 0) { vege = true; this.ev('becsap', { x: p.x, y: p.y }); break; }
        for (const c of this.leny) if (c.all !== 'halott' && Math.hypot(c.x - p.x, c.y - p.y) < LENY[c.t].r * (c.fo ? 1.4 : 1) + .5) { c.hp--; vege = true; this.ev('talalat', { x: p.x, y: p.y }); c.vx += p.vx * .03; c.vy += p.vy * .03; if (c.all === 'tamad') { c.all = 'tavol'; c.ido = 2; }
          if (c.hp <= 0) { c.all = 'halott'; c.ido = 7; this.A.olt++; for (const k of this.kuld) { if (k.t === 'vadasz' && c.fo) k.db = 1; if (k.t === 'raj' && c.t === 'fogas') k.db++; } this.ev('elpusztult', { l: c.t, fo: c.fo }); } break; } }
      if (vege) this.lov.splice(i, 1); }
  }

  /* ---------- küldetés ---------- */
  kuldetes(dt) { const H = this.hajo, L = this.L, d = Math.hypot(L.cel[0] - (H.x + 12.8), L.cel[1] - (H.y + 4.5)); this.nav.tav = d; this.nav.dokk = d < 34 && Math.hypot(H.vx, H.vy) < 1.6 ? 1 : 0;
    for (const k of this.kuld) { if (k.bukott) continue;
      if (k.t === 'szallit') { if (this.szint_(this.sz[0]) > .8) { this.rakomany -= dt / 20; if (this.rakomany <= 0) { k.bukott = true; this.ev('kuldetes', { cim: k.cim, bukott: 1 }); } } continue; }      // a rakomány a raktárban áll: ha sokáig vízben van, odavész
      const kesz = k.t === 'roncs' ? this.lada.all === 'kesz' : k.t === 'jelado' ? k.db >= 1 : k.t === 'vadasz' ? k.db >= 1 : k.db >= k.kell; if (kesz && !k.kesz) { k.kesz = true; this.ev('kuldetes', { cim: k.cim }); } } }
  // egy küldetés állása a kijelzőhöz
  kuldAll(k) { return k.bukott ? '✕' : k.kesz ? '✓' : k.t === 'szallit' ? Math.round(this.rakomany * 100) + '%' : k.kell ? k.db + '/' + k.kell : k.t === 'roncs' && this.lada.all !== 'roncs' && this.lada.all !== 'nincs' ? '…' : ''; }
  dokkol() { if (!this.nav.dokk || this.em.some(e => e.el && e.szoba < 0)) return false; this.vege = 'dokk'; return true; }
  // a szakasz elszámolása és az állás frissítése a következő szakaszhoz
  elszamol() {
    const A = this.A, S = this.szak, tetel = [['Courier pay: ' + S.ig, S.dij]]; for (const k of this.kuld) { if (k.t === 'szallit') k.kesz = !k.bukott; tetel.push([(k.kesz ? '' : 'Failed – ') + k.cim, k.kesz ? k.dij : 0]); }
    A.penz += tetel.reduce((s, t) => s + t[1], 0); for (const k in this.gep) A.gep[k] = this.gep[k].all; A.rud = [...this.R.rud]; A.akku = this.akku.t; A.loszer = this.loveg.loszer;
    for (const e of this.em) { const l = A.legeny[e.i]; l.hp = e.el ? Math.max(40, e.hp) : 0; l.el = e.el; if (e.ruha) A.keszlet.buvar++; if (e.kez && e.kez !== 'lada') A.keszlet[e.kez]++; }
    for (const t of this.targy) if (t.t !== 'lada') A.keszlet[t.t]++;
    A.szakasz++; A.jaratok = (A.jaratok || 0) + 1; A.terkep.hely = S.igId; if (!A.terkep.latott.includes(S.igId)) A.terkep.latott.push(S.igId); A.kuldetes = []; A.jarat = null; return tetel;
  }

  /* ---------- a társak ---------- */
  // következő lépés a cél helyiség felé: ajtó vagy létra (szélességi keresés)
  utvonal(tol, ig) {
    if (tol === ig) return null; const elo = new Map([[tol, null]]), sor = [tol];
    while (sor.length) { const a = sor.shift(); if (a === ig) break; for (const d of this.ajto) { if (d.zarva) continue; const o = d.a === a ? d.b : d.b === a ? d.a : -1; if (o >= 0 && !elo.has(o)) { elo.set(o, { a, ajto: d }); sor.push(o); } } for (const L of this.letra) { if (L.zarva) continue; const o = L.f === a ? L.a : L.a === a ? L.f : -1; if (o >= 0 && !elo.has(o)) { elo.set(o, { a, letra: L }); sor.push(o); } } }
    if (!elo.has(ig)) return undefined; let c = ig, lep = null; while (elo.get(c)) { lep = { ...elo.get(c), ig: c }; c = elo.get(c).a; } return lep;
  }
  // a társ odamegy (szoba, x); true, ha megérkezett
  megy(e, szoba, x, tav = .5) {
    const b = e.be; b.x = b.y = 0; e.ut = null; if (e.szoba < 0) return false;
    if (e.mod === 'maszik') { const L = e.letraO, lep = this.utvonal(e.szoba, szoba); b.y = lep && lep.letra === L ? (lep.ig === L.a ? 1 : -1) : e.szoba === L.a ? 1 : -1; return false; }
    if (e.szoba === szoba) { const d = x - e.x; if (Math.abs(d) <= tav) return true; b.x = sgn(d); if (e.mod === 'uszik') b.y = 1; return false; }
    const lep = this.utvonal(e.szoba, szoba); if (!lep) return false; e.ut = lep;
    if (lep.ajto) { b.x = sgn(lep.ajto.x - e.x) || 1; if (Math.abs(lep.ajto.x - e.x) < .5) b.x = this.sz[lep.ig].x > this.sz[e.szoba].x ? 1 : -1; if (e.mod === 'uszik') b.y = 1; }
    else { const L = lep.letra, d = L.x - e.x; if (Math.abs(d) > .25) { b.x = sgn(d); if (e.mod === 'uszik') b.y = 1; } else b.y = lep.ig === L.a ? 1 : -1; }
    return false;
  }
  bot(e, dt) {
    const b = e.be; b.x = b.y = b.munka = b.targy = 0; if (e.eszm || e.szoba < 0) return; const G = this.gep, K = this.A.keszlet, sajat = this.sz[e.szoba];
    if (e.ox > 85) e.merul = 1; else if (e.ox < 50) e.merul = 0;      // teli tüdővel elárasztott helyiségbe is bemegy javítani
    // menekülés a levegőtlen helyről
    if (e.ox < 45 && !e.ruha) { let cel = null, bd = 99; for (const r of this.sz) { if (r.ball || this.szint_(r) > .9 || r.o2 < .4) continue; const d = Math.abs(r.c - sajat.c) + Math.abs(r.d - sajat.d) * 2; if (d < bd && this.utvonal(e.szoba, r.i) !== undefined) { bd = d; cel = r; } } if (cel) { this.megy(e, cel.i, cel.x + cel.w / 2, 1); return; } }
    const hoz = (t, g) => { if (e.kez === t) { if (this.megy(e, g.szoba, g.x, .7)) this.hasznal(e.i); return true; } if (!e.kez && K[t] > 0) { if (this.megy(e, G.szekreny.szoba, G.szekreny.x, .7)) this.kivesz(t, e.i); return true; } return false; };
    const P = e.parancs;
    if (P === 'kovet') { const j = this.em[this.en]; if (j.szoba >= 0) this.megy(e, j.szoba, j.x - j.arc * 1.4, 1); return; }
    if (P === 'var') return;
    // javítanivaló: tűz, lék, hibás gép – a legközelebbi elérhető
    const teendo = (csak) => { let best = null, bp = -1e9; const pont = (t, o, szoba, x, suly) => { if (csak && !csak(t, o)) return; const r = this.sz[szoba]; if (r.ball || (this.szint_(r) > 2.2 && !e.ruha && !e.merul)) return; if (this.utvonal(e.szoba, szoba) === undefined) return; const p = suly - (Math.abs(r.c - sajat.c) + Math.abs(r.d - sajat.d) * 2) * .25 - (szoba === e.szoba ? 0 : .3); if (p > bp) { bp = p; best = { t, o, szoba, x }; } };
      for (const f of this.tuz) pont('tuz', f, f.sz, f.x - 1.2, 5 + f.m); for (const l of this.lek) pont('lek', l, l.sz, clamp(this.lekHely(l)[0], this.sz[l.sz].x + .5, this.sz[l.sz].x + this.sz[l.sz].w - .5), 3 + l.m * 3); for (const k in G) if (G[k].all < .75) pont('gep', G[k], G[k].szoba, G[k].x, 2 + (1 - G[k].all) * 2 + (k === 'eloszto' || k === 'reaktor' ? 1.5 : 0)); return best; };
    if (P === 'javit') { const t = teendo(); if (t) { if (this.megy(e, t.szoba, t.x, t.t === 'tuz' ? 1.6 : .9)) b.munka = 1; } else this.megy(e, G.eloszto.szoba, G.eloszto.x + 1.2, 1.5); return; }
    if (P === 'reaktor') { if (this.R.rud[0] + this.R.rud[1] < 60 && (e.kez === 'rud' || K.rud > 0) && hoz('rud', G.reaktor)) return; const t = teendo((t, o) => t === 'gep' && (o.id === 'reaktor' || o.id === 'eloszto' || o.id === 'akku') || (t !== 'gep' && o.sz === G.reaktor.szoba));
      const m = t || (this.lek.length || this.tuz.length ? teendo((t) => t !== 'gep') : null);      // ha a reaktor rendben, segít a lékeknél és a tűznél
      if (m) { if (this.megy(e, m.szoba, m.x, m.t === 'tuz' ? 1.6 : .9)) b.munka = 1; } else this.megy(e, G.reaktor.szoba, G.reaktor.x + 1.1, .4); return; }
    if (P === 'loveg') { if (this.loveg.loszer === 0 && (e.kez === 'loszer' || K.loszer > 0) && hoz('loszer', G.lovpult)) return; if (this.megy(e, G.lovpult.szoba, G.lovpult.x + .5, .4)) e.arc = -1; }
  }
}
function sgnSzog(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
