/* HGWS DRÓNKERT – a kert szimulációja és a drónok beépített függvényei. DOM nélkül, node-ban is fut. Az állapot (this.s) sima JSON. */
import { Hiba, alapok } from './nyelv.js?v=202612051100';
import { TARGY, NOVENY, MERETEK, DRONOK, FOLD, CELOK } from './adat.js?v=202612051100';

const IRANY = { Eszak: [0, 1, 1], Kelet: [1, 0, 2], Del: [0, -1, 4], Nyugat: [-1, 0, 8] }, SZEMBEN = { 1: 4, 2: 8, 4: 1, 8: 2 };
/* állandók: egy belső kulcshoz egy objektum, így Entities.Carrot == Items.Carrot == Repa */
const KONST = {}, K = (k, n) => KONST[k] || (KONST[k] = { t: 'k', n, k });
const ns = (n, m) => ({ t: 'ns', n, m });
const ENT = ns('Entities', { ...Object.fromEntries(Object.entries(NOVENY).map(([k, d]) => [d.a, K(k, 'Entities.' + d.a)])), Dead_Pumpkin: K('Szaraz', 'Entities.Dead_Pumpkin'), Hedge: K('Soveny', 'Entities.Hedge'), Treasure: K('Kincs', 'Entities.Treasure') });
const ITM = ns('Items', Object.fromEntries(Object.entries(TARGY).map(([k, d]) => [d.a, K(k, 'Items.' + d.a)])));
const GRD = ns('Grounds', { Grassland: K('Gyep', 'Grounds.Grassland'), Soil: K('Szantas', 'Grounds.Soil') });
const UNL = ns('Unlocks', Object.fromEntries(FOLD.map(f => [f.a, K('f:' + f.id, 'Unlocks.' + f.a)])));
const DIR = { North: K('Eszak', 'North'), East: K('Kelet', 'East'), South: K('Del', 'South'), West: K('Nyugat', 'West') };
export const AKCIO = 200;                       // egy drónművelet ára kreditben (egy sima utasítás 1 kredit)
const ures = () => ({ sz: 0, p: null, g: 0, w: 0, e: 0, sz2: 0, tr: 0 });   // sz: szántott-e, p: növény, g: érés 0..1, w: nedvesség, e: elszáradt, sz2: szirom / kaktuszméret, tr: trágyázott
const NYELV = ['ciklus', 'erzekelo', 'operator', 'valtozo', 'fuggveny', 'lista', 'szotar'];

export class Vilag {
  constructor(allapot, veletlen = Math.random) {
    this.rnd = veletlen;
    const s = this.s = allapot || { n: 1, m: [ures()], dx: 0, dy: 0, k: {}, f: {}, ido: 0, akc: 0, kesz: null, v2: 1 };
    if (!s.v2) { s.v2 = 1; for (const id of NYELV) s.f[id] = 1; s.f.bovites = (s.f.bovites || 0) + 1; s.f.bokor = s.f.bokor || 0; }      // korábbi mentés: a nyelvi elemek megvannak
    for (const t in TARGY) s.k[t] = s.k[t] || 0; s.st = s.st || { arat: 0, tok: 0, nap: 0, kincs: 0, kaktusz: 0, dron: 1 }; s.cel = s.cel || {}; s.lab = s.lab || null;
    this.dr = [{ x: s.dx, y: s.dy }]; this.ai = 0;   // drónok (a 0. a fődrón); ai: melyik drón lép éppen
    this.esem = [];                                  // látvány- és hangesemények a felületnek
  }
  get n() { return this.s.n; }
  get d() { return this.dr[this.ai] || this.dr[0]; }
  mezo(x, y) { return this.s.m[y * this.s.n + x]; }
  itt() { const d = this.d; return this.mezo(d.x, d.y); }
  szint(id) { return this.s.f[id] || 0; }
  /** A drónok sebessége: kredit / másodperc. */
  sebesseg() { return 330 * Math.pow(1.5, this.szint('sebesseg')) * (this.s.k.Energia >= 1 ? 2 : 1); }
  tartaly() { return this.szint('viz') * 12; }
  tragyaMax() { return this.szint('tragya') * 10; }
  maxDron() { return DRONOK[this.szint('dronok')]; }
  dronDb() { return this.dr.filter(Boolean).length; }
  erett(m) { return !!m.p && m.g >= 1 && !m.e; }
  /** A program leállt vagy újraindult: csak a fődrón marad. */
  dronTorles() { this.dr.length = 1; this.ai = 0; }
  dronVege(id) { if (id > 0) this.dr[id] = null; }

  /** Az idő múlása: növekedés, száradás, a tartályok töltése. */
  lep(dt) {
    const s = this.s, n = s.n; s.ido += dt; s.dx = this.dr[0].x; s.dy = this.dr[0].y;
    if (this.szint('viz')) s.k.Viz = Math.min(this.tartaly(), s.k.Viz + dt * 0.4 * this.szint('viz'));
    if (this.szint('tragya')) s.k.Tragya = Math.min(this.tragyaMax(), s.k.Tragya + dt * 0.12 * this.szint('tragya'));
    if (s.lab) return;
    for (let i = 0; i < s.m.length; i++) { const m = s.m[i];
      if (m.w > 0) m.w = Math.max(0, m.w - dt * 0.012);
      if (!m.p) { if (!m.sz) { m.p = 'Fu'; m.g = 0; } continue; }           // a gyepen magától nő a fű
      if (m.g >= 1) continue;
      let seb = 1 + 4 * m.w;
      if (m.p === 'Fat') { const x = i % n, y = (i - x) / n; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < n && b < n && this.mezo(a, b).p === 'Fat') seb /= 2; }
      m.g += dt / NOVENY[m.p].ido * seb;
      if (m.g >= 1) this.megerik(m);
    }
  }
  megerik(m) { m.g = 1; if (m.p === 'Tok' && this.rnd() < 0.2) m.e = 1; }
  ad(t, db, x, y) { this.s.k[t] += db; this.esem.push({ t: 'ad', targy: t, db, x, y }); }
  /** A teljesült célok ellenőrzése; az újonnan teljesültek szövegét adja vissza. */
  celok() { const ki = []; for (const [id, sz, f] of CELOK) if (!this.s.cel[id] && f(this)) { this.s.cel[id] = 1; ki.push(sz); } return ki; }

  /* ---------- a drón műveletei ---------- */
  nyitva(d, ir) { const s = this.s, [ax, ay, bit] = IRANY[ir]; if (!s.lab) return true; const x = d.x + ax, y = d.y + ay; return x >= 0 && y >= 0 && x < s.n && y < s.n && !!(s.lab.ny[d.y * s.n + d.x] & bit); }
  mozog(ir) { const s = this.s, d = this.d, [ax, ay] = IRANY[ir]; if (!this.nyitva(d, ir)) return false; d.x = (d.x + ax + s.n) % s.n; d.y = (d.y + ay + s.n) % s.n; this.esem.push({ t: 'lep' }); return true; }
  /** Az (x, y)-ból elérhető, feltételnek megfelelő összefüggő mezők. */
  folt(x, y, jo) { const n = this.n, lat = new Set([y * n + x]), sor = [[x, y]], ki = []; while (sor.length) { const [a, b] = sor.pop(); ki.push([a, b]); for (const [i, j] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (i >= 0 && j >= 0 && i < n && j < n && !lat.has(j * n + i) && jo(this.mezo(i, j))) { lat.add(j * n + i); sor.push([i, j]); } } return ki; }
  arat() {
    const s = this.s, d = this.d, m = this.itt(), x = d.x, y = d.y;
    if (s.lab) { const kincs = s.lab.kx === x && s.lab.ky === y; s.lab = null; if (kincs) { this.ad('Arany', s.n * s.n, x, y); s.st.kincs++; this.esem.push({ t: 'nagy', x, y }); } else this.esem.push({ t: 'tep', x, y }); return kincs; }
    if (!m.p) return false;
    const p = m.p, torol = q => { if (q.tr && this.erett(q)) this.s.k.Fura += 1; q.p = null; q.g = 0; q.e = 0; q.sz2 = 0; q.tr = 0; };
    if (!this.erett(m)) { m.g = 0; torol(m); this.esem.push({ t: 'tep', x, y }); return false; }
    s.st.arat++;
    if (p === 'Tok') {                                         // hézagtalan négyzet: oldal³
      const f = this.folt(x, y, q => q.p === 'Tok' && this.erett(q)), xs = f.map(c => c[0]), ys = f.map(c => c[1]), k = Math.max(...xs) - Math.min(...xs) + 1;
      const negyzet = k === Math.max(...ys) - Math.min(...ys) + 1 && f.length === k * k;
      for (const [a, b] of f) torol(this.mezo(a, b)); this.ad('Tok', negyzet ? k * k * k : f.length, x, y); if (negyzet && k > 1) { s.st.tok = Math.max(s.st.tok, k); this.esem.push({ t: 'nagy', x, y }); } return true;
    }
    if (p === 'Napraforgo') {
      const er = s.m.filter(q => q.p === 'Napraforgo' && this.erett(q)), max = Math.max(...er.map(q => q.sz2));
      const db = er.length >= 10 && m.sz2 === max ? 8 : 1; torol(m); this.ad('Energia', db, x, y); if (db > 1) { s.st.nap++; this.esem.push({ t: 'nagy', x, y }); } return true;
    }
    if (p === 'Kaktusz') {                                     // rendezett összefüggő folt: darab²
      const n = this.n, kak = q => q.p === 'Kaktusz' && this.erett(q), f = this.folt(x, y, kak);
      const rend = f.every(([a, b]) => { const v = this.mezo(a, b).sz2; return !(a + 1 < n && kak(this.mezo(a + 1, b)) && this.mezo(a + 1, b).sz2 < v) && !(b + 1 < n && kak(this.mezo(a, b + 1)) && this.mezo(a, b + 1).sz2 < v); });
      if (rend && f.length > 1) { for (const [a, b] of f) torol(this.mezo(a, b)); this.ad('Kaktusz', f.length * f.length, x, y); s.st.kaktusz = Math.max(s.st.kaktusz, f.length); this.esem.push({ t: 'nagy', x, y }); } else { torol(m); this.ad('Kaktusz', 1, x, y); }
      return true;
    }
    const [t, db] = NOVENY[p].ad; torol(m); this.ad(t, db, x, y); return true;
  }
  ultet(p, sor) {
    const s = this.s, d = NOVENY[p], m = this.itt(); if (!d) throw new Hiba('Ezt nem lehet elültetni.', sor);
    if (d.kell && !this.szint(d.kell)) throw new Hiba(`${d.n}: még nincs feloldva.`, sor);
    if (s.lab) return false;
    if (m.p && !(m.p === 'Fu' && p !== 'Fu') && !m.e) return false;
    if (d.szant && !m.sz) return false;
    if (d.ar) { for (const t in d.ar) if (s.k[t] < d.ar[t]) return false; for (const t in d.ar) s.k[t] -= d.ar[t]; }
    m.p = p; m.g = 0; m.e = 0; m.tr = 0; m.sz2 = p === 'Napraforgo' ? 7 + Math.floor(this.rnd() * 9) : p === 'Kaktusz' ? Math.floor(this.rnd() * 10) : 0;
    this.esem.push({ t: 'ultet', x: this.d.x, y: this.d.y }); return true;
  }
  szant() { if (this.s.lab) return false; const m = this.itt(); m.sz = m.sz ? 0 : 1; m.p = null; m.g = 0; m.e = 0; m.tr = 0; this.esem.push({ t: 'szant', x: this.d.x, y: this.d.y }); return true; }
  locsol() { const s = this.s, m = this.itt(); if (s.k.Viz < 1) return false; s.k.Viz -= 1; m.w = Math.min(1, m.w + 0.5); this.esem.push({ t: 'locsol', x: this.d.x, y: this.d.y }); return true; }
  tragyaz() { const s = this.s, m = this.itt(); if (s.k.Tragya < 1 || !m.p || m.g >= 1 || s.lab) return false; s.k.Tragya -= 1; m.tr = 1; this.megerik(m); this.esem.push({ t: 'ultet', x: this.d.x, y: this.d.y }); return true; }
  /** Sövénylabirintus a teljes kerten (mélységi bejárással vájt, körmentes), benne egy kincs. */
  labirintus() {
    const s = this.s, n = s.n, m = this.itt(); if (s.lab || m.p !== 'Bokor' || s.k.Fura < n) return false; s.k.Fura -= n;
    const ny = new Array(n * n).fill(0), lat = new Set([0]), verem = [[0, 0]];
    while (verem.length) { const [x, y] = verem[verem.length - 1], l = Object.values(IRANY).map(([a, b, bit]) => [x + a, y + b, bit]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !lat.has(b * n + a));
      if (!l.length) { verem.pop(); continue; } const [a, b, bit] = l[Math.floor(this.rnd() * l.length)]; ny[y * n + x] |= bit; ny[b * n + a] |= SZEMBEN[bit]; lat.add(b * n + a); verem.push([a, b]); }
    for (const q of s.m) { q.p = null; q.g = 0; q.e = 0; q.tr = 0; }
    let kx, ky; do { kx = Math.floor(this.rnd() * n); ky = Math.floor(this.rnd() * n); } while (n > 1 && kx === this.d.x && ky === this.d.y);
    s.lab = { ny, kx, ky }; this.esem.push({ t: 'nagy', x: this.d.x, y: this.d.y }); return true;
  }
  csere(ir) { const s = this.s, d = this.d, [ax, ay] = IRANY[ir], x = d.x + ax, y = d.y + ay, a = this.itt(); if (x < 0 || y < 0 || x >= s.n || y >= s.n) return false; const b = this.mezo(x, y); if (a.p !== 'Kaktusz' || b.p !== 'Kaktusz') return false;
    for (const k of ['g', 'sz2', 'tr']) { const t = a[k]; a[k] = b[k]; b[k] = t; } this.esem.push({ t: 'csere', x: d.x, y: d.y }); return true; }

  /* ---------- feloldások ---------- */
  ar(id) { const d = FOLD.find(f => f.id === id); return d && d.szint[this.szint(id)] || null; }
  veheto(id) { const d = FOLD.find(f => f.id === id), a = this.ar(id); return !!a && (!d.kell || !!this.szint(d.kell)) && Object.keys(a).every(t => this.s.k[t] >= a[t]); }
  vesz(id) {
    if (!this.veheto(id)) return false; const s = this.s, a = this.ar(id); for (const t in a) s.k[t] -= a[t]; s.f[id] = this.szint(id) + 1;
    if (id === 'bovites') { const uj = MERETEK[s.f.bovites], m = Array.from({ length: uj * uj }, ures); for (let y = 0; y < s.n; y++) for (let x = 0; x < s.n; x++) m[y * uj + x] = s.m[y * s.n + x]; s.m = m; s.n = uj; s.lab = null; }
    if (id === 'arany' && s.kesz == null) s.kesz = s.ido;
    this.esem.push({ t: 'fold', id }); return true;
  }
  /** Pontszám a ranglistára: minél hamarabb készül el az Arany Locsolófej, annál több. */
  pont() { return this.s.kesz == null ? 0 : Math.max(1, 100000 - Math.round(this.s.kesz)); }

  /** A program számára látható nevek. `gep()`: a futó program (a drónindításhoz). */
  beepitett(kiir, gep = () => null) {
    const v = this, s = () => this.s, bi = (n, f, ar) => ({ t: 'bi', n, f, ar: ar ? () => AKCIO : null });
    const all = (a, n, sor, jok) => { if (!a || a.t !== 'k' || !jok(a.k)) throw new Hiba(`A(z) ${n}() nem ilyen értéket vár.`, sor); return a.k; };
    const kell = (id, n, sor) => { if (!v.szint(id)) throw new Hiba(`A(z) ${n}() még nincs feloldva (${FOLD.find(f => f.id === id).n}).`, sor); };
    const akcio = f => (a, sor, g) => { v.ai = g && g.akt ? g.akt.id : 0; const r = f(a, sor, g); const k = s(); if (k.k.Energia >= 1 && ++k.akc % 25 === 0) k.k.Energia -= 1; return r; };
    const les = f => (a, sor, g) => { v.ai = g && g.akt ? g.akt.id : 0; return f(a, sor, g); };
    const erz = (n, f) => bi(n, les((a, sor) => { kell('erzekelo', n, sor); return f(a, sor); }));
    const irany = (i, n, sor) => all(i, n, sor, k => k in IRANY);
    const F = {
      move: bi('move', akcio(([i], sor) => { kell('bovites', 'move', sor); return v.mozog(irany(i, 'move', sor)); }), 1),
      harvest: bi('harvest', akcio(() => v.arat()), 1),
      plant: bi('plant', akcio(([p], sor) => { kell('bokor', 'plant', sor); return v.ultet(all(p, 'plant', sor, k => k in NOVENY), sor); }), 1),
      till: bi('till', akcio((a, sor) => { kell('repa', 'till', sor); return v.szant(); }), 1),
      use_item: bi('use_item', akcio(([t], sor) => { const k = all(t, 'use_item', sor, k => k === 'Viz' || k === 'Tragya' || k === 'Fura'); if (k === 'Viz') { kell('viz', 'use_item', sor); return v.locsol(); } if (k === 'Tragya') { kell('tragya', 'use_item', sor); return v.tragyaz(); } kell('labirintus', 'use_item', sor); return v.labirintus(); }), 1),
      swap: bi('swap', akcio(([i], sor) => { kell('kaktusz', 'swap', sor); return v.csere(irany(i, 'swap', sor)); }), 1),
      do_a_flip: bi('do_a_flip', akcio(() => { v.esem.push({ t: 'bukfenc', i: v.ai }); return null; }), 1),
      can_harvest: bi('can_harvest', les(() => !s().lab && v.erett(v.itt()))),
      can_move: bi('can_move', les(([i], sor) => v.nyitva(v.d, irany(i, 'can_move', sor)))),
      get_entity_type: erz('get_entity_type', () => { const m = v.itt(), l = s().lab; if (l) return l.kx === v.d.x && l.ky === v.d.y ? ENT.m.Treasure : ENT.m.Hedge; return !m.p ? null : m.e ? ENT.m.Dead_Pumpkin : KONST[m.p]; }),
      get_ground_type: erz('get_ground_type', () => v.itt().sz ? GRD.m.Soil : GRD.m.Grassland),
      get_pos_x: erz('get_pos_x', () => v.d.x), get_pos_y: erz('get_pos_y', () => v.d.y), get_world_size: erz('get_world_size', () => s().n),
      num_items: erz('num_items', ([t], sor) => Math.floor(s().k[all(t, 'num_items', sor, k => k in TARGY)])),
      get_time: erz('get_time', () => Math.floor(s().ido * 10) / 10),
      get_water: bi('get_water', les(() => Math.round(v.itt().w * 100) / 100)),
      measure: bi('measure', les(([i], sor) => { const l = s().lab; if (l) return [l.kx, l.ky]; let m = v.itt(); if (i !== undefined) { const [ax, ay] = IRANY[irany(i, 'measure', sor)], x = v.d.x + ax, y = v.d.y + ay; if (x < 0 || y < 0 || x >= s().n || y >= s().n) return null; m = v.mezo(x, y); } return m.p === 'Napraforgo' || m.p === 'Kaktusz' ? m.sz2 : null; })),
      spawn_drone: bi('spawn_drone', les(([f], sor, g) => { kell('dronok', 'spawn_drone', sor); if (!f || f.t !== 'fn' || f.par.length) throw new Hiba('A spawn_drone() paraméter nélküli saját függvényt vár.', sor); if (!g || v.dronDb() >= v.maxDron()) return null; const id = g.indit(f); v.dr[id] = { x: v.d.x, y: v.d.y }; s().st.dron = Math.max(s().st.dron, v.dronDb()); return id; })),
      num_drones: bi('num_drones', () => v.dronDb()), max_drones: bi('max_drones', () => v.maxDron()),
      has_finished: bi('has_finished', ([id], sor, g) => !g || g.eredm.has(id)),
      unlock: bi('unlock', ([u], sor) => v.vesz(all(u, 'unlock', sor, k => k.startsWith('f:')).slice(2))),
      num_unlocked: bi('num_unlocked', ([u], sor) => v.szint(all(u, 'num_unlocked', sor, k => k.startsWith('f:')).slice(2))),
      get_cost: bi('get_cost', ([u], sor) => { const a = v.ar(all(u, 'get_cost', sor, k => k.startsWith('f:')).slice(2)); return a ? new Map(Object.entries(a).map(([t, db]) => [KONST[t], db])) : null; })
    };
    // wait_for: megvárja a drónt, és visszaadja a függvénye eredményét (közben a többi szál fut)
    F.wait_for = { t: 'bi', n: 'wait_for', f: ([id], sor, g) => (g && g.eredm.has(id) ? g.eredm.get(id) : undefined), var: 1 };
    // a korábbi magyar nevek is működnek
    const regi = { lep: F.move, arat: F.harvest, ultet: F.plant, szant: F.till, csere: F.swap, erett: F.can_harvest, mi_van_itt: F.get_entity_type, talaj: F.get_ground_type, x: F.get_pos_x, y: F.get_pos_y, meret: F.get_world_size, keszlet: F.num_items, vizszint: F.get_water, ido: F.get_time,
      locsol: bi('locsol', akcio((a, sor) => { kell('viz', 'locsol', sor); return v.locsol(); }), 1), szirom: F.measure, meres: F.measure,
      Eszak: DIR.North, Del: DIR.South, Kelet: DIR.East, Nyugat: DIR.West, Gyep: GRD.m.Grassland, Szantas: GRD.m.Soil, Szaraz: ENT.m.Dead_Pumpkin };
    for (const k in NOVENY) regi[k] = KONST[k]; for (const k in TARGY) regi[k] = KONST[k];
    return { ...alapok(kiir, this.rnd), ...regi, ...F, ...DIR, Entities: ENT, Items: ITM, Grounds: GRD, Unlocks: UNL };
  }
}
