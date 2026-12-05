/* HGWS DRÓNKERT – a kert szimulációja és a drón beépített függvényei. DOM nélkül, node-ban is fut. Az állapot (this.s) sima JSON. */
import { Hiba, alapok } from './nyelv.js?v=202612050918';
import { TARGY, NOVENY, MERETEK, FOLD } from './adat.js?v=202612050918';

const K = n => ({ t: 'k', n });
export const ALLANDO = Object.fromEntries(['Eszak', 'Del', 'Kelet', 'Nyugat', 'Gyep', 'Szantas', 'Szaraz', ...Object.keys(NOVENY), ...Object.keys(TARGY)].map(n => [n, K(n)]));
const IRANY = { Eszak: [0, 1], Del: [0, -1], Kelet: [1, 0], Nyugat: [-1, 0] };
export const AKCIO = 200;                       // egy drónművelet ára kreditben (egy sima utasítás 1 kredit)
const ures = () => ({ sz: 0, p: null, g: 0, w: 0, e: 0, sz2: 0 });   // sz: szántott-e, p: növény, g: érés 0..1, w: nedvesség, e: elszáradt, sz2: szirom / kaktuszméret

export class Vilag {
  constructor(allapot, veletlen = Math.random) {
    this.rnd = veletlen;
    this.s = allapot || { n: 3, m: Array.from({ length: 9 }, ures), dx: 0, dy: 0, k: { Szena: 0, Fa: 0, Repa: 0, Tok: 0, Energia: 0, Kaktusz: 0, Viz: 0 }, f: {}, ido: 0, akc: 0, kesz: null };
    this.esem = [];                              // látvány- és hangesemények a felületnek
  }
  get n() { return this.s.n; }
  mezo(x, y) { return this.s.m[y * this.s.n + x]; }
  itt() { return this.mezo(this.s.dx, this.s.dy); }
  szint(id) { return this.s.f[id] || 0; }
  /** A drón sebessége: kredit / másodperc. */
  sebesseg() { return 330 * Math.pow(1.5, this.szint('sebesseg')) * (this.s.k.Energia >= 1 ? 2 : 1); }
  tartaly() { return this.szint('viz') * 12; }
  erett(m) { return !!m.p && m.g >= 1 && !m.e; }

  /** Az idő múlása: növekedés, száradás, a tartály töltése. */
  lep(dt) {
    const s = this.s; s.ido += dt;
    if (this.szint('viz')) s.k.Viz = Math.min(this.tartaly(), s.k.Viz + dt * 0.4 * this.szint('viz'));
    for (const m of s.m) {
      if (m.w > 0) m.w = Math.max(0, m.w - dt * 0.012);
      if (!m.p) { if (!m.sz) { m.p = 'Fu'; m.g = 0; } continue; }           // a gyepen magától nő a fű
      if (m.g >= 1) continue;
      m.g += dt / NOVENY[m.p].ido * (1 + 4 * m.w);
      if (m.g >= 1) { m.g = 1; if (m.p === 'Tok' && this.rnd() < 0.2) m.e = 1; }
    }
  }
  ad(t, db, x, y) { this.s.k[t] += db; this.esem.push({ t: 'ad', targy: t, db, x, y }); }

  /* ---------- a drón műveletei ---------- */
  mozog(ir) { const s = this.s, d = IRANY[ir]; s.dx = (s.dx + d[0] + s.n) % s.n; s.dy = (s.dy + d[1] + s.n) % s.n; this.esem.push({ t: 'lep' }); return true; }
  /** Az (x, y)-ból elérhető, feltételnek megfelelő összefüggő mezők. */
  folt(x, y, jo) { const n = this.n, lat = new Set([y * n + x]), sor = [[x, y]], ki = []; while (sor.length) { const [a, b] = sor.pop(); ki.push([a, b]); for (const [i, j] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (i >= 0 && j >= 0 && i < n && j < n && !lat.has(j * n + i) && jo(this.mezo(i, j))) { lat.add(j * n + i); sor.push([i, j]); } } return ki; }
  arat() {
    const s = this.s, m = this.itt(), x = s.dx, y = s.dy; if (!m.p) return false;
    const p = m.p, torol = q => { q.p = null; q.g = 0; q.e = 0; q.sz2 = 0; };
    if (!this.erett(m)) { torol(m); this.esem.push({ t: 'tep', x, y }); return false; }
    if (p === 'Tok') {                                         // hézagtalan négyzet: oldal³
      const f = this.folt(x, y, q => q.p === 'Tok' && this.erett(q)), xs = f.map(c => c[0]), ys = f.map(c => c[1]), k = Math.max(...xs) - Math.min(...xs) + 1;
      const negyzet = k === Math.max(...ys) - Math.min(...ys) + 1 && f.length === k * k;
      for (const [a, b] of f) torol(this.mezo(a, b)); this.ad('Tok', negyzet ? k * k * k : f.length, x, y); if (negyzet && k > 1) this.esem.push({ t: 'nagy', x, y }); return true;
    }
    if (p === 'Napraforgo') {
      const er = s.m.filter(q => q.p === 'Napraforgo' && this.erett(q)), max = Math.max(...er.map(q => q.sz2));
      const db = er.length >= 10 && m.sz2 === max ? 8 : 1; torol(m); this.ad('Energia', db, x, y); if (db > 1) this.esem.push({ t: 'nagy', x, y }); return true;
    }
    if (p === 'Kaktusz') {                                     // rendezett összefüggő folt: darab²
      const n = this.n, kak = q => q.p === 'Kaktusz' && this.erett(q), f = this.folt(x, y, kak);
      const rend = f.every(([a, b]) => { const v = this.mezo(a, b).sz2; return !(a + 1 < n && kak(this.mezo(a + 1, b)) && this.mezo(a + 1, b).sz2 < v) && !(b + 1 < n && kak(this.mezo(a, b + 1)) && this.mezo(a, b + 1).sz2 < v); });
      if (rend && f.length > 1) { for (const [a, b] of f) torol(this.mezo(a, b)); this.ad('Kaktusz', f.length * f.length, x, y); this.esem.push({ t: 'nagy', x, y }); } else { torol(m); this.ad('Kaktusz', 1, x, y); }
      return true;
    }
    const [t, db] = NOVENY[p].ad; torol(m); this.ad(t, db, x, y); return true;
  }
  ultet(p, sor) {
    const s = this.s, d = NOVENY[p], m = this.itt(); if (!d) throw new Hiba('Ezt nem lehet elültetni.', sor);
    if (d.kell && !this.szint(d.kell)) throw new Hiba(`${d.n}: még nincs feloldva.`, sor);
    if (m.p && !(m.p === 'Fu' && p !== 'Fu') && !m.e) return false;
    if (d.szant && !m.sz) return false;
    if (d.ar) { for (const t in d.ar) if (s.k[t] < d.ar[t]) return false; for (const t in d.ar) s.k[t] -= d.ar[t]; }
    m.p = p; m.g = 0; m.e = 0; m.sz2 = p === 'Napraforgo' ? 7 + Math.floor(this.rnd() * 9) : p === 'Kaktusz' ? Math.floor(this.rnd() * 10) : 0;
    this.esem.push({ t: 'ultet', x: s.dx, y: s.dy }); return true;
  }
  szant() { const m = this.itt(); m.sz = m.sz ? 0 : 1; m.p = null; m.g = 0; m.e = 0; this.esem.push({ t: 'szant', x: this.s.dx, y: this.s.dy }); return true; }
  locsol() { const s = this.s, m = this.itt(); if (s.k.Viz < 1) return false; s.k.Viz -= 1; m.w = Math.min(1, m.w + 0.5); this.esem.push({ t: 'locsol', x: s.dx, y: s.dy }); return true; }
  csere(ir) { const s = this.s, d = IRANY[ir], x = s.dx + d[0], y = s.dy + d[1], a = this.itt(); if (x < 0 || y < 0 || x >= s.n || y >= s.n) return false; const b = this.mezo(x, y); if (a.p !== 'Kaktusz' || b.p !== 'Kaktusz') return false;
    for (const k of ['g', 'sz2']) { const t = a[k]; a[k] = b[k]; b[k] = t; } this.esem.push({ t: 'csere', x: s.dx, y: s.dy }); return true; }

  /* ---------- feloldások ---------- */
  ar(id) { const d = FOLD.find(f => f.id === id); return d && d.szint[this.szint(id)] || null; }
  veheto(id) { const d = FOLD.find(f => f.id === id), a = this.ar(id); return !!a && (!d.kell || !!this.szint(d.kell)) && Object.keys(a).every(t => this.s.k[t] >= a[t]); }
  vesz(id) {
    if (!this.veheto(id)) return false; const s = this.s, a = this.ar(id); for (const t in a) s.k[t] -= a[t]; s.f[id] = this.szint(id) + 1;
    if (id === 'bovites') { const uj = MERETEK[s.f.bovites], m = Array.from({ length: uj * uj }, ures); for (let y = 0; y < s.n; y++) for (let x = 0; x < s.n; x++) m[y * uj + x] = s.m[y * s.n + x]; s.m = m; s.n = uj; }
    if (id === 'arany' && s.kesz == null) s.kesz = s.ido;
    this.esem.push({ t: 'fold', id }); return true;
  }
  /** Pontszám a ranglistára: minél hamarabb készül el az Arany Locsolófej, annál több. */
  pont() { return this.s.kesz == null ? 0 : Math.max(1, 100000 - Math.round(this.s.kesz)); }

  /** A program számára látható nevek: állandók és függvények. */
  beepitett(kiir) {
    const v = this, s = () => this.s, bi = (n, f, ar) => ({ t: 'bi', n, f, ar: ar ? () => AKCIO : null });
    const all = (a, n, sor, jok) => { if (!a || a.t !== 'k' || !jok(a.n)) throw new Hiba(`A(z) ${n}() nem ilyen értéket vár.`, sor); return a.n; };
    const kell = (id, n, sor) => { if (!v.szint(id)) throw new Hiba(`A(z) ${n}() még nincs feloldva.`, sor); };
    const akcio = f => (a, sor) => { const r = f(a, sor); const k = s(); if (k.k.Energia >= 1 && ++k.akc % 25 === 0) k.k.Energia -= 1; return r; };
    return { ...alapok(kiir, this.rnd), ...ALLANDO,
      lep: bi('lep', akcio(([i], sor) => v.mozog(all(i, 'lep', sor, n => n in IRANY))), 1),
      arat: bi('arat', akcio(() => v.arat()), 1),
      ultet: bi('ultet', akcio(([p], sor) => v.ultet(all(p, 'ultet', sor, n => n in NOVENY), sor)), 1),
      szant: bi('szant', akcio((a, sor) => { kell('repa', 'szant', sor); return v.szant(); }), 1),
      locsol: bi('locsol', akcio((a, sor) => { kell('viz', 'locsol', sor); return v.locsol(); }), 1),
      csere: bi('csere', akcio(([i], sor) => { kell('kaktusz', 'csere', sor); return v.csere(all(i, 'csere', sor, n => n in IRANY)); }), 1),
      erett: bi('erett', () => v.erett(v.itt())),
      mi_van_itt: bi('mi_van_itt', () => { const m = v.itt(); return !m.p ? null : m.e ? ALLANDO.Szaraz : ALLANDO[m.p]; }),
      talaj: bi('talaj', () => v.itt().sz ? ALLANDO.Szantas : ALLANDO.Gyep),
      x: bi('x', () => s().dx), y: bi('y', () => s().dy), meret: bi('meret', () => s().n),
      keszlet: bi('keszlet', ([t], sor) => Math.floor(s().k[all(t, 'keszlet', sor, n => n in TARGY)])),
      vizszint: bi('vizszint', () => Math.round(v.itt().w * 100) / 100),
      szirom: bi('szirom', () => { const m = v.itt(); return m.p === 'Napraforgo' ? m.sz2 : null; }),
      meres: bi('meres', ([i], sor) => { let m = v.itt(); if (i !== undefined) { const d = IRANY[all(i, 'meres', sor, n => n in IRANY)], x = s().dx + d[0], y = s().dy + d[1]; if (x < 0 || y < 0 || x >= s().n || y >= s().n) return null; m = v.mezo(x, y); } return m.p === 'Kaktusz' ? m.sz2 : null; }),
      ido: bi('ido', () => Math.floor(s().ido * 10) / 10)
    };
  }
}
