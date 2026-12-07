// HGWS Locsolófront – szimuláció (DOM nélkül, Web Workerben és Node-ban is fut).
// Determinisztikus: csak egész műveletek, + − × ÷ és Math.sqrt / floor (ezek minden böngészőben bitre azonosak), saját PRNG,
// nincs Math.random és Date. Minden kliens ugyanazt a parancssort kapja körönként (lockstep), így ugyanaz az állapot jön ki.
// Mezőtípusok: 0 semmi, 1 víz, 2 síkság, 3 domb, 4 hegy, 5 folyó.

export const TPS = 10;                 // kör / másodperc
export const WIN_PCT = 72;             // a szárazföld ennyi százaléka kell a győzelemhez
const VOID = 0, WATER = 1, PLAIN = 2, HILL = 3, MTN = 4, RIVER = 5;
const TMUL = [0, 0, 1, 1.6, 2.6, 2];          // terep: hódítási költség-szorzó
const TDEL = [0, 0, 0, 3, 6, 4];              // terep: késleltetés a frontvonalban

// épületek és fegyverek (gyorsbillentyű 1–0)
export const EPULET = [
  { k: 'varos',  n: 'Vízmű',            ikon: '🏙️', ar: 125000, skala: 1, max: 5, le: 'Max. létszám +25 000' },
  { k: 'gyar',   n: 'Szivattyútelep',   ikon: '🏭', ar: 125000, skala: 1, max: 5, le: 'Arany +40/kör' },
  { k: 'kikoto', n: 'Kikötő',           ikon: '⚓', ar: 125000, skala: 1, max: 5, le: 'Kereskedőhajókat küld más kikötőkbe (arany mindkét félnek)', part: 1 },
  { k: 'vedo',   n: 'Védőtorony',       ikon: '🛡️', ar: 50000,  skala: .5, max: 9, le: 'A közelben 2,5× nehezebb támadni' },
  { k: 'silo',   n: 'Rakétasiló',       ikon: '🚀', ar: 1000000, skala: 1, max: 9, le: 'Bombák indítása' },
  { k: 'pajzs',  n: 'Esőpajzs',         ikon: '☂️', ar: 1500000, skala: 1, max: 9, le: 'Lelövi a bombákat a körzetében (70 mező)', hat: 70 },
  { k: 'hajo',   n: 'Öntözőhajó',       ikon: '🚢', ar: 250000, skala: .5, max: 9, le: 'Járőrözik a kikötőd körül: elsüllyeszti a támadó hajókat, elfogja az ellenség kereskedőhajóit', viz: 1 },
  { k: 'atom',   n: 'Árvízbomba',       ikon: '💣', ar: 750000, bomba: 1, r: 14, le: 'Kis körzetet áraszt el' },
  { k: 'hidro',  n: 'Szökőár-bomba',    ikon: '🌊', ar: 5000000, bomba: 1, r: 38, le: 'Nagy körzetet áraszt el' },
  { k: 'mirv',   n: 'Nagy Özönvíz',     ikon: '☔', ar: 25000000, bomba: 1, r: 12, db: 14, le: '14 töltet az ellenfél egész területére' }
];
export const EP = Object.fromEntries(EPULET.map((e, i) => [e.k, { ...e, i }]));
export const MAXP = 600, ALLY_T = 3000;   // legfeljebb ennyi játékos (törzsekkel együtt); a szövetség hossza körökben (5 perc)
const VEDO_R = 15, PAJZS_R = EPULET.find(e => e.k === 'pajzs').hat, HAJO_R = 12, HAJO_LAT = 26, KIKOTO_R = 30, EPULET_TAV = 4, KER_T = 300, ISZAP_T = 1200, HAB_T = 1200;

/* ---------- PRNG (mulberry32; az állapota .s-ben, hogy menthető legyen) ---------- */
function rng(s) { const f = () => { s = (s + 0x6D2B79F5) | 0; f.s = s; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0); }; f.s = s; return f; }

/* ---------- kupac a frontvonalhoz (prioritás, mező) ---------- */
class Heap {
  constructor(n = 64) { this.p = new Int32Array(n); this.c = new Int32Array(n); this.n = 0; }
  push(pr, c) { if (this.n === this.p.length) { const p = new Int32Array(this.n * 2), cc = new Int32Array(this.n * 2); p.set(this.p); cc.set(this.c); this.p = p; this.c = cc; }
    let i = this.n++; const P = this.p, C = this.c;
    while (i > 0) { const j = (i - 1) >> 1; if (P[j] <= pr) break; P[i] = P[j]; C[i] = C[j]; i = j; } P[i] = pr; C[i] = c; }
  pop() { const P = this.p, C = this.c, top = C[0], n = --this.n; if (n <= 0) { this.n = 0; return top; } const pr = P[n], c = C[n]; let i = 0;
    for (;;) { let j = 2 * i + 1; if (j >= n) break; if (j + 1 < n && P[j + 1] < P[j]) j++; if (P[j] >= pr) break; P[i] = P[j]; C[i] = C[j]; i = j; }
    P[i] = pr; C[i] = c; return top; }
  peek() { return this.c[0]; }
}

/* ---------- a játék ---------- */
export class Sim {
  /* map: { w, h, ter: Uint8Array }   cfg: { seed, players: [{ name, uid, human, color, team, x?, y? }], diff, teams, bombs, gold, spawnTicks, names } */
  constructor(map, cfg) {
    this.W = map.w; this.H = map.h; this.N = this.W * this.H; this.ter = map.ter; this.cfg = cfg;
    this.own = new Uint16Array(this.N); this.uAt = new Int32Array(this.N);
    this.mark = new Uint32Array(this.N); this.prev = new Int32Array(this.N); this.gen = 0;
    this.shore = new Uint8Array(this.N); let land = 0;
    for (let c = 0; c < this.N; c++) { const t = this.ter[c]; if (t >= PLAIN) { land++; for (const d of this.nb(c)) if (this.ter[d] === WATER) { this.shore[c] = 1; break; } } }
    this.land = land; this.tick = 0; this.r = rng(cfg.seed | 0 || 1); this.seq = 1;
    this.P = [null]; this.A = []; this.B = []; this.U = []; this.M = []; this.T = []; this.mud = []; this.war = {}; this.routes = {}; this.ch = []; this.ev = []; this.over = null;
    cfg.players.forEach((s, i) => this.P.push(this.newPlayer(s, i)));
    this.spawnEnd = cfg.spawnTicks | 0;   // 0: addig tart, amíg minden ember le nem rakta a bázisát
    this.phase = 'spawn';
    // a botok rögtön lerakják a bázisukat
    for (const p of this.P) if (p && p.bot) this.autoSpawn(p);
  }

  newPlayer(s, i) {
    return { id: i + 1, name: s.name, uid: s.uid || '', human: !!s.human, bot: !s.human, tribe: !!s.tribe, color: s.color != null ? s.color | 0 : i, team: s.team | 0, flag: s.flag || '',
      diff: s.diff != null ? s.diff : (this.cfg.diff | 0), alive: true, spawned: false, troops: 0, gold: this.cfg.gold | 0, tiles: 0, x0: 1e9, y0: 1e9, x1: -1, y1: -1,
      cnt: { varos: 0, gyar: 0, kikoto: 0, vedo: 0, silo: 0, pajzs: 0, hajo: 0 }, allies: [], allyT: {}, ren: [], req: [], emb: [], mark: 0, markT: 0, traitor: 0, rel: new Int8Array(MAXP + 2), maxPct: 0, kills: 0, trade: 0,
      think: 5 + (i * 7) % 23, nbc: null, nbt: 0, sx: s.x, sy: s.y, place: 0, deadAt: 0 };
  }
  /* --- segédek --- */
  nb(c) { const x = c % this.W, o = []; if (x > 0) o.push(c - 1); if (x < this.W - 1) o.push(c + 1); if (c >= this.W) o.push(c - this.W); if (c < this.N - this.W) o.push(c + this.W); return o; }
  rnd(n) { return this.r() % n; }
  isLand(c) { return this.ter[c] >= PLAIN; }
  allied(a, b) { if (!a || !b || a === b) return a === b && a > 0; const A = this.P[a], B = this.P[b]; return (this.cfg.teams > 1 && !A.tribe && !B.tribe && A.team === B.team) || A.allies.includes(b); }
  maxT(p) { return (p.tribe ? 6000 : 1500) + p.tiles * 25 + p.cnt.varos * 25000; }
  price(p, k) { const e = EP[k]; if (e.bomba) return e.ar; const n = p.cnt[k] || 0; return Math.floor(e.ar * Math.min(e.max, 1 + n * e.skala)); }
  pct(p) { return p.tiles * 100 / this.land; }
  event(e) { this.ev.push(e); }
  relAdd(p, q, d) { if (!p || !q || p === q) return; const P = this.P[p]; P.rel[q] = Math.max(-100, Math.min(100, P.rel[q] + d)); }

  setOwn(c, p) {
    const o = this.own[c]; if (o === p) return; this.own[c] = p; this.ch.push(c);
    if (o) { const O = this.P[o]; O.tiles--; }
    if (p) { const P = this.P[p]; P.tiles++; const x = c % this.W, y = (c - x) / this.W; if (x < P.x0) P.x0 = x; if (x > P.x1) P.x1 = x; if (y < P.y0) P.y0 = y; if (y > P.y1) P.y1 = y; }
    const u = this.uAt[c]; if (u) { const U = this.U.find(q => q.id === u); if (U && U.k !== 'hajo') { if (p) this.unitOwner(U, p); else this.unitKill(U); } }
  }
  unitOwner(U, p) { const o = this.P[U.p]; if (o) o.cnt[U.k]--; U.p = p; this.P[p].cnt[U.k]++; }
  unitKill(U) { const i = this.U.indexOf(U); if (i < 0) return; this.U.splice(i, 1); const o = this.P[U.p]; if (o) o.cnt[U.k]--; if (this.uAt[U.c] === U.id) this.uAt[U.c] = 0; }

  /* --- bázis lerakása --- */
  canSpawn(c) { if (!this.isLand(c) || this.own[c]) return false; const x = c % this.W, y = (c / this.W) | 0;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= this.W || Y >= this.H) continue; const o = this.own[Y * this.W + X]; if (o) return false; } return true; }
  spawn(p, c) {
    if (!this.canSpawn(c)) return false;
    if (p.spawned) { for (let i = 0; i < this.N; i++) if (this.own[i] === p.id) this.setOwn(i, 0); p.x0 = p.y0 = 1e9; p.x1 = p.y1 = -1; }
    const x = c % this.W, y = (c / this.W) | 0;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { if (dx * dx + dy * dy > 17) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= this.W || Y >= this.H) continue; const d = Y * this.W + X; if (this.isLand(d) && !this.own[d]) this.setOwn(d, p.id); }
    p.spawned = true; p.troops = 2500; p.place = c; return true;
  }
  autoSpawn(p) {
    if (p.sx != null) { const c = p.sy * this.W + p.sx; for (let k = 0; k < 40; k++) { const d = this.near(c, k * 2); if (d >= 0 && this.spawn(p, d)) return; } }
    for (let k = 0; k < 4000; k++) { const c = this.rnd(this.N); if (this.spawn(p, c)) return; }
  }
  near(c, r) { if (!r) return c; const x = c % this.W + this.rnd(2 * r + 1) - r, y = ((c / this.W) | 0) + this.rnd(2 * r + 1) - r; return x < 0 || y < 0 || x >= this.W || y >= this.H ? -1 : y * this.W + x; }

  /* ================= körök ================= */
  step(cmds = []) {
    this.tick++; this.ch.length = 0; this.ev.length = 0;
    for (const m of cmds) { try { this.cmd(m); } catch (e) { /* hibás parancs: kihagyjuk */ } }
    if (this.phase === 'spawn') {
      const hum = this.P.filter(p => p && p.human && p.alive);
      const done = this.spawnEnd ? this.tick >= this.spawnEnd : hum.length > 0 && hum.every(p => p.spawned);
      if (done) { for (const p of this.P) if (p && !p.spawned) this.autoSpawn(p); this.phase = 'play'; this.t0 = this.tick; this.event({ k: 'start' }); }
      return;
    }
    if (this.over) return;
    for (const p of this.P) if (p && p.alive) this.income(p);
    for (let i = 0; i < this.A.length; i++) if (!this.attackStep(this.A[i])) { const a = this.A[i]; this.A.splice(i--, 1); if (this.P[a.p].alive) this.P[a.p].troops += a.troops; }
    this.boats(); this.missiles(); this.ships(); this.trade();
    if (this.mud.length && this.tick % 20 === 0) this.mud = this.mud.filter(m => m.until > this.tick);
    for (const p of this.P) if (p && p.alive && p.bot && this.tick >= p.think) { if (p.tribe) { this.tribeAi(p); p.think = this.tick + 50 + this.rnd(40); } else { this.ai(p); p.think = this.tick + [30, 15, 8][p.diff] + this.rnd(6); } }
    if (this.tick % 10 === 0) { this.relax(); this.allyTimers(); }
    this.deaths();
  }

  income(p) {
    const mx = this.maxT(p), t = p.troops;
    if (t < mx) p.troops = t + (12 + t * .006 + Math.sqrt(p.tiles) * .4) * (1 - t / mx);
    else p.troops = t - (t - mx) * .01;
    let g = 5 + p.tiles * .06 + p.cnt.gyar * 40;
    g += p.cnt.kikoto * 5;   // a kikötő fő bevétele a kereskedőhajókból jön (trade())
    p.gold += g; if (this.pct(p) > p.maxPct) p.maxPct = this.pct(p);
  }
  relax() { for (const p of this.P) if (p && p.bot) for (let i = 1; i < p.rel.length; i++) { if (p.rel[i] > 0) p.rel[i]--; else if (p.rel[i] < 0) p.rel[i]++; } }

  /* ================= parancsok ================= */
  cmd(m) {
    // csatlakozás futó meccshez (a gazda adja ki, p: 0): az első 3 percben új ember lép be, véletlen szabad helyre
    if (m.t === 'join') { if (this.over || this.P.length > MAXP || this.P.some(q => q && q.uid && q.uid === m.uid) || (this.phase === 'play' && this.tick - (this.t0 || 0) > 1800)) return;
      const q = this.newPlayer({ name: String(m.name || 'Játékos').slice(0, 24), uid: String(m.uid || ''), human: true, team: m.team | 0, color: this.P.length - 1 }, this.P.length - 1); this.P.push(q);
      if (this.phase === 'play') this.autoSpawn(q); this.event({ k: 'join', p: q.id }); return; }
    const p = this.P[m.p]; if (!p) return;
    switch (m.t) {
      case 'spawn': if (this.phase === 'spawn' && p.alive) this.spawn(p, m.c | 0); return;
      case 'ai': p.bot = !!m.on; if (!m.on) p.human = true; return;
      case 'leave': p.bot = true; return;
    }
    if (!p.alive || this.phase !== 'play' || this.over) return;
    switch (m.t) {
      case 'atk': return this.attackCmd(p, m.c | 0, Math.max(1, Math.min(100, m.r | 0)));
      case 'ret': { const a = this.A.find(a => a.id === m.a && a.p === p.id); if (a) { p.troops += a.troops * .75; a.troops = 0; this.A.splice(this.A.indexOf(a), 1); } return; }
      case 'build': return this.build(p, m.k, m.c | 0);
      case 'ally': return this.allyReq(p, m.o | 0);
      case 'unally': return this.unally(p, m.o | 0);
      case 'donate': return this.donate(p, m.o | 0, m.g ? 'g' : 't', Math.max(1, Math.min(100, m.r | 0)));
      case 'emb': { const o = m.o | 0; if (!this.P[o] || o === p.id) return; if (p.emb.includes(o)) p.emb = p.emb.filter(x => x !== o); else { p.emb.push(o); this.relAdd(o, p.id, -15); } this.event({ k: 'emb', a: p.id, b: o, on: p.emb.includes(o) }); return; }
      case 'mark': { const o = m.o | 0; if (o && (!this.P[o] || this.allied(p.id, o))) return; p.mark = o; p.markT = this.tick + 600; this.event({ k: 'mark', p: p.id, o }); return; }
    }
  }

  /* ================= támadás ================= */
  attackCmd(p, c, ratio) {
    if (c < 0 || c >= this.N || !this.isLand(c)) return;
    const tgt = this.own[c]; if (tgt === p.id || this.allied(p.id, tgt)) return;
    const troops = Math.floor(p.troops * ratio / 100); if (troops < 1) return;
    if (tgt) this.hostile(p.id, tgt);
    if (this.landAttack(p, tgt, troops)) { this.relAdd(tgt, p.id, -12); return; }
    this.boatAttack(p, c, troops);
  }
  landAttack(p, tgt, troops) {
    // ha már folyik támadás ugyanoda: összevonjuk
    let a = this.A.find(a => a.p === p.id && a.tgt === tgt);
    if (a) { a.troops += troops; p.troops -= troops; this.frontier(a); return true; }
    a = { id: this.seq++, p: p.id, tgt, troops, h: new Heap(), born: this.tick, ox: 0, oy: 0 }; this.origin(a, -1);
    if (!this.frontier(a)) return false;
    p.troops -= troops;
    // ellentámadás: a két szembe menő támadás először egymást őrli fel
    const opp = this.A.find(b => b.p === tgt && b.tgt === p.id);
    if (opp) { const m = Math.min(opp.troops, a.troops); opp.troops -= m; a.troops -= m; }
    this.A.push(a); this.event({ k: 'atk', p: p.id, o: tgt, n: Math.round(troops) }); return true;
  }
  /* a frontvonal: a célpont azon mezői, amelyek a támadó területével szomszédosak (a támadó befoglaló téglalapjában keresve) */
  frontier(a) {
    const P = this.P[a.p], W = this.W, own = this.own; let n = 0;
    const x0 = Math.max(0, P.x0 - 1), x1 = Math.min(W - 1, P.x1 + 1), y0 = Math.max(0, P.y0 - 1), y1 = Math.min(this.H - 1, P.y1 + 1);
    const g = ++this.gen;
    for (let y = y0; y <= y1; y++) for (let x = x0, c = y * W + x0; x <= x1; x++, c++) {
      if (own[c] !== a.tgt || !this.isLand(c) || this.mark[c] === g) continue;
      if ((x > 0 && own[c - 1] === a.p) || (x < W - 1 && own[c + 1] === a.p) || (c >= W && own[c - W] === a.p) || (c < this.N - W && own[c + W] === a.p)) { this.mark[c] = g; this.push(a, c); n++; }
    }
    return n > 0;
  }
  hostile(a, b) { const k = a < b ? a + ',' + b : b + ',' + a; this.war[k] = this.tick + HAB_T; }
  atWar(a, b) { if (!a || !b || a === b || this.allied(a, b)) return false; const k = a < b ? a + ',' + b : b + ',' + a, A = this.P[a], B = this.P[b];
    return (this.war[k] || 0) > this.tick || A.emb.includes(b) || B.emb.includes(a); }
  /* frontvonal-prioritás: a támadás kiindulópontjától mért távolság (így kerek, nem rombusz alakú a terjeszkedés), zaj a szakadozott
     szélhez, a nehéz terep később kerül sorra */
  push(a, c) {
    const dx = c % this.W - a.ox, dy = ((c / this.W) | 0) - a.oy;
    a.h.push(Math.floor(Math.sqrt(dx * dx + dy * dy) * 8) + (this.r() & 63) + TDEL[this.ter[c]] * 12, c);
  }
  origin(a, c) { const P = this.P[a.p]; if (c >= 0) { a.ox = c % this.W; a.oy = (c / this.W) | 0; } else { a.ox = (P.x0 + P.x1) >> 1; a.oy = (P.y0 + P.y1) >> 1; } }
  inMud(c) { if (!this.mud.length) return false; const x = c % this.W, y = (c / this.W) | 0; for (const m of this.mud) if ((x - m.x) ** 2 + (y - m.y) ** 2 <= m.r * m.r) return true; return false; }
  cellCost(a, c) {
    const t = TMUL[this.ter[c]] * (this.inMud(c) ? 2 : 1);
    if (!a.tgt) return 3 * t;
    const D = this.P[a.tgt], dens = D.troops / Math.max(1, D.tiles); let m = 1;
    if (D.cnt.vedo) { const x = c % this.W, y = (c / this.W) | 0; for (const u of this.U) if (u.k === 'vedo' && u.p === D.id) { const dx = u.c % this.W - x, dy = ((u.c / this.W) | 0) - y; if (dx * dx + dy * dy <= VEDO_R * VEDO_R) { m = 2.5; break; } } }
    if (D.traitor > this.tick) m *= .5;
    if (D.tribe) m *= 1.8;   // a törzsek szívósan védekeznek: lassabban fogynak el, hosszabb a meccs eleje
    return (6 + dens) * t * m;
  }
  attackStep(a) {
    const P = this.P[a.p]; if (!P.alive) return false;
    if (a.tgt && (!this.P[a.tgt].alive || this.allied(a.p, a.tgt))) return false;
    let budget = 2 + Math.sqrt(a.troops) / 3, took = 0;
    while (budget > 0 && a.h.n > 0) {
      const c = a.h.peek();
      if (this.own[c] !== a.tgt) { a.h.pop(); continue; }
      let ok = false; for (const d of this.nb(c)) if (this.own[d] === a.p) { ok = true; break; } if (!ok) { a.h.pop(); continue; }
      const cost = this.cellCost(a, c); if (a.troops < cost) return false;
      a.h.pop(); a.troops -= cost; budget -= TMUL[this.ter[c]];
      if (a.tgt) { const D = this.P[a.tgt]; D.troops = Math.max(0, D.troops - D.troops / Math.max(1, D.tiles) * .9); }
      this.setOwn(c, a.p); took++;
      for (const d of this.nb(c)) if (this.own[d] === a.tgt && this.isLand(d)) this.push(a, d);
    }
    if (a.h.n === 0) { if (!this.frontier(a)) return false; }
    return a.troops >= 1;
  }

  /* ================= hajók ================= */
  boatAttack(p, c, troops) {
    if (this.B.filter(b => b.p === p.id).length >= 3) return;
    const tgt = this.own[c], land = this.landing(c, tgt); if (land < 0) return;
    const path = this.waterPath(land, p.id); if (!path) return;
    p.troops -= troops; this.B.push({ id: this.seq++, p: p.id, tgt, troops, path, i: 0, land, c: path[0] });
    this.event({ k: 'boat', p: p.id, o: tgt, n: Math.round(troops) }); this.relAdd(tgt, p.id, -10);
  }
  landing(c, tgt) {   // a kattintáshoz legközelebbi part menti mező, amely a célponté
    const W = this.W, x = c % W, y = (c / W) | 0;
    for (let r = 0; r <= 40; r++) { let best = -1, bd = 1e9;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= this.H) continue;
        const d = Y * W + X; if (this.shore[d] && this.own[d] === tgt && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = d; } }
      if (best >= 0) return best; }
    return -1;
  }
  waterPath(land, pid) {   // szélességi keresés a vízen a partraszállási ponttól a támadó partjáig
    const g = ++this.gen, Q = [], W = this.W, own = this.own;
    for (const d of this.nb(land)) if (this.ter[d] === WATER) { this.mark[d] = g; this.prev[d] = -1; Q.push(d); }
    for (let qi = 0; qi < Q.length && qi < 900000; qi++) {
      const c = Q[qi], x = c % W;
      if ((x > 0 && own[c - 1] === pid) || (x < W - 1 && own[c + 1] === pid) || (c >= W && own[c - W] === pid) || (c < this.N - W && own[c + W] === pid)) {
        const out = []; for (let k = c; k >= 0; k = this.prev[k]) out.push(k); return Int32Array.from(out);
      }
      for (const d of this.nb(c)) if (this.ter[d] === WATER && this.mark[d] !== g) { this.mark[d] = g; this.prev[d] = c; Q.push(d); }
    }
    return null;
  }
  boats() {
    for (let i = 0; i < this.B.length; i++) {
      const b = this.B[i], P = this.P[b.p]; if (!P.alive) { this.B.splice(i--, 1); continue; }
      b.i = Math.min(b.path.length - 1, b.i + 3); b.c = b.path[b.i];
      if (b.i < b.path.length - 1) continue;
      this.B.splice(i--, 1);
      const o = this.own[b.land];
      if (o === b.p) { P.troops += b.troops; continue; }
      if (this.allied(b.p, o)) { P.troops += b.troops; continue; }
      const cost = o ? (6 + this.P[o].troops / Math.max(1, this.P[o].tiles)) * 2 : 3;
      if (b.troops <= cost) { this.event({ k: 'boatlost', p: b.p }); continue; }
      b.troops -= cost; this.setOwn(b.land, b.p);
      const a = { id: this.seq++, p: b.p, tgt: o, troops: b.troops, h: new Heap(), born: this.tick, ox: 0, oy: 0 }; this.origin(a, b.land);
      for (const d of this.nb(b.land)) if (this.own[d] === o && this.isLand(d)) this.push(a, d);
      const ex = this.A.find(x => x.p === b.p && x.tgt === o); if (ex) { ex.troops += a.troops; for (const d of this.nb(b.land)) if (this.own[d] === o && this.isLand(d)) this.push(ex, d); } else this.A.push(a);
    }
  }

  /* ================= épületek ================= */
  canBuild(p, k, c) {
    const e = EP[k]; if (!e || e.bomba || c < 0 || c >= this.N) return false;
    if (p.gold < this.price(p, k)) return false;
    const W = this.W, x = c % W, y = (c / W) | 0;
    if (e.viz) { // hajó: vízen, a saját kikötő közelében
      if (this.ter[c] !== WATER || this.uAt[c]) return false;
      return this.U.some(u => u.k === 'kikoto' && u.p === p.id && (u.c % W - x) ** 2 + (((u.c / W) | 0) - y) ** 2 <= KIKOTO_R * KIKOTO_R);
    }
    if (this.own[c] !== p.id || !this.isLand(c)) return false;
    if (e.part && !this.shore[c]) return false;
    for (let dy = -EPULET_TAV; dy <= EPULET_TAV; dy++) for (let dx = -EPULET_TAV; dx <= EPULET_TAV; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < this.H && this.uAt[Y * W + X]) return false; }
    return true;
  }
  build(p, k, c) {
    const e = EP[k]; if (!e) return;
    if (e.bomba) return this.launch(p, k, c);
    if (!this.canBuild(p, k, c)) return;
    p.gold -= this.price(p, k); const U = { id: this.seq++, k, p: p.id, c, hp: k === 'hajo' ? 1000 : 0, cd: 0, home: c, tx: -1, kt: k === 'kikoto' ? this.tick + 60 + this.rnd(KER_T) : 0 }; this.U.push(U); if (k !== 'hajo') this.uAt[c] = U.id; p.cnt[k]++;
    this.event({ k: 'build', p: p.id, b: k, c });
  }

  /* ================= bombák ================= */
  launch(p, k, c) {
    const e = EP[k]; if (!e || !p.cnt.silo || p.gold < e.ar || c < 0 || c >= this.N) return;
    const o = this.own[c]; if (o && this.allied(p.id, o)) return;
    const W = this.W, x = c % W, y = (c / W) | 0; let best = null, bd = 1e18;
    for (const u of this.U) if (u.k === 'silo' && u.p === p.id && u.cd <= this.tick) { const d = (u.c % W - x) ** 2 + (((u.c / W) | 0) - y) ** 2; if (d < bd) { bd = d; best = u; } }
    if (!best) return;
    p.gold -= e.ar; best.cd = this.tick + 50;
    const targets = [];
    if (k === 'mirv') { // a célpont teljes területére szórva
      const vic = o; const cells = [];
      if (vic) { const V = this.P[vic]; for (let k2 = 0; k2 < 4000 && cells.length < e.db; k2++) { const X = V.x0 + this.rnd(V.x1 - V.x0 + 1), Y = V.y0 + this.rnd(V.y1 - V.y0 + 1), d = Y * W + X; if (this.own[d] === vic) cells.push(d); } }
      while (cells.length < e.db) cells.push(this.near(c, 30) >= 0 ? this.near(c, 30) : c);
      targets.push(...cells);
    } else targets.push(c);
    for (const t of targets) this.M.push({ id: this.seq++, p: p.id, k, from: best.c, to: t, t0: this.tick, t1: this.tick + 30 + Math.floor(Math.sqrt((best.c % W - t % W) ** 2 + (((best.c / W) | 0) - ((t / W) | 0)) ** 2) / 6), r: e.r });
    if (o) { this.hostile(p.id, o); this.relAdd(o, p.id, -100); for (const q of this.P) if (q && q.bot && q.id !== p.id) this.relAdd(q.id, p.id, -15); }
    this.event({ k: 'nuke', p: p.id, o, b: k, c });
  }
  missiles() {
    const W = this.W;
    for (let i = 0; i < this.M.length; i++) {
      const m = this.M[i];
      // esőpajzs: a célpont közelében lévő pajzsok az út utolsó harmadában próbálkoznak
      if (this.tick >= m.t1 - 10 && !m.tried) { m.tried = 1;
        const x = m.to % W, y = (m.to / W) | 0;
        for (const u of this.U) if (u.k === 'pajzs' && u.cd <= this.tick && !this.allied(u.p, m.p) && (u.c % W - x) ** 2 + (((u.c / W) | 0) - y) ** 2 <= PAJZS_R * PAJZS_R) {
          u.cd = this.tick + 30; const ch = m.k === 'atom' ? 80 : m.k === 'hidro' ? 55 : 30;
          if (this.rnd(100) < ch) { this.M.splice(i--, 1); this.event({ k: 'intercept', c: m.to, p: u.p }); m.dead = 1; break; } }
        if (m.dead) continue;
      }
      if (this.tick < m.t1) continue;
      this.M.splice(i--, 1); this.boom(m);
    }
  }
  boom(m) {
    const W = this.W, x = m.to % W, y = (m.to / W) | 0, R = m.r, lost = {};
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= this.H) continue; const d2 = dx * dx + dy * dy; if (d2 > R * R) continue;
      const c = Y * W + X, o = this.own[c];
      const u = this.uAt[c]; if (u) { const U = this.U.find(q => q.id === u); if (U) this.unitKill(U); }
      if (!o) continue; if (d2 > R * R * .64 && (this.r() & 1)) continue;
      lost[o] = (lost[o] || 0) + 1; this.setOwn(c, 0);
    }
    for (const o in lost) { const P = this.P[o]; P.troops -= P.troops * Math.min(1, lost[o] / Math.max(1, P.tiles + lost[o])) * 1.5; if (P.troops < 0) P.troops = 0; }
    for (const s of this.B) if (Math.abs(s.c % W - x) <= R && Math.abs(((s.c / W) | 0) - y) <= R) s.troops = 0;
    for (const v of [...this.U]) if (v.k === 'hajo' && (v.c % W - x) ** 2 + (((v.c / W) | 0) - y) ** 2 <= R * R) this.unitKill(v);
    this.T = this.T.filter(t => (t.c % W - x) ** 2 + (((t.c / W) | 0) - y) ** 2 > R * R);
    this.mud.push({ x, y, r: Math.ceil(R * 1.25), until: this.tick + ISZAP_T });
    for (const o in lost) this.hostile(m.p, +o);
    this.event({ k: 'boom', c: m.to, r: R, b: m.k, p: m.p });
  }

  /* ================= öntözőhajók: járőr a kikötő körül, üldözés, elfogás ================= */
  waterStep(c, tx) {   // egy lépés vízen a cél felé (mohó, 8 irányból a legközelebbi vízmező)
    const W = this.W, x = c % W, y = (c / W) | 0, gx = tx % W, gy = (tx / W) | 0; let best = c, bd = (x - gx) ** 2 + (y - gy) ** 2;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if ((!dx && !dy) || X < 0 || Y < 0 || X >= W || Y >= this.H) continue; const d = Y * W + X; if (this.ter[d] !== 1) continue; const dd = (X - gx) ** 2 + (Y - gy) ** 2; if (dd < bd) { bd = dd; best = d; } }
    return best;
  }
  ships() {
    const W = this.W, d2 = (a, b) => (a % W - b % W) ** 2 + (((a / W) | 0) - ((b / W) | 0)) ** 2;
    for (const u of this.U) {
      if (u.k !== 'hajo') continue;
      // célpont: a legközelebbi ellenséges szállítóhajó, kereskedőhajó vagy hadihajó a látótávolságon belül
      let tgt = -1, bd = HAJO_LAT * HAJO_LAT;
      for (const b of this.B) if (b.p !== u.p && !this.allied(u.p, b.p)) { const d = d2(b.c, u.c); if (d < bd) { bd = d; tgt = b.c; } }
      for (const t of this.T) if (t.p !== u.p && this.atWar(u.p, t.p)) { const d = d2(t.c, u.c); if (d < bd) { bd = d; tgt = t.c; } }
      for (const v of this.U) if (v.k === 'hajo' && v.p !== u.p && this.atWar(u.p, v.p)) { const d = d2(v.c, u.c); if (d < bd) { bd = d; tgt = v.c; } }
      if (tgt < 0 && (u.tx < 0 || u.c === u.tx || this.tick % 60 === u.id % 60)) {   // járőrözés a kikötő körül
        for (let k = 0; k < 12; k++) { const c = this.near(u.home, 22); if (c >= 0 && this.ter[c] === 1) { u.tx = c; break; } } }
      const go = tgt >= 0 ? tgt : u.tx;
      if (go >= 0 && this.tick % 2 === 0) { const n = this.waterStep(u.c, go); if (n === u.c && tgt < 0) u.tx = -1; u.c = n; }
      // támadás a hatótávon belül
      for (const b of this.B) if (b.p !== u.p && !this.allied(u.p, b.p) && d2(b.c, u.c) <= HAJO_R * HAJO_R) { b.sunk = 1; }
      for (const t of this.T) if (t.p !== u.p && this.atWar(u.p, t.p) && d2(t.c, u.c) <= HAJO_R * HAJO_R && !t.got) { t.got = u.p; }
      if (u.cd > this.tick) continue;
      for (const v of this.U) if (v.k === 'hajo' && v.p !== u.p && this.atWar(u.p, v.p) && d2(v.c, u.c) <= HAJO_R * HAJO_R) { v.hp -= 120; u.cd = this.tick + 5; break; }
    }
    for (let i = 0; i < this.B.length; i++) if (this.B[i].sunk) { this.event({ k: 'sunk', p: this.B[i].p, c: this.B[i].c }); this.B.splice(i--, 1); }
    for (const v of [...this.U]) if (v.k === 'hajo' && v.hp <= 0) { this.unitKill(v); this.event({ k: 'sunk', p: v.p, c: v.c }); }
  }

  /* ================= kereskedelem: kereskedőhajók két játékos kikötője között ================= */
  route(a, b) {   // vízi útvonal két kikötő között (gyorsítótárazva)
    const key = a.id + '-' + b.id; if (key in this.routes) return this.routes[key];
    const st = this.nb(a.c).find(d => this.ter[d] === 1), en = this.nb(b.c).find(d => this.ter[d] === 1); let path = null;
    if (st != null && en != null) {
      const g = ++this.gen, Q = [st]; this.mark[st] = g; this.prev[st] = -1;
      for (let qi = 0; qi < Q.length && qi < 400000; qi++) { const c = Q[qi]; if (c === en) { const o = []; for (let k = c; k >= 0; k = this.prev[k]) o.push(k); o.reverse(); path = o.length <= 2500 ? Int32Array.from(o) : null; break; }
        for (const d of this.nb(c)) if (this.ter[d] === 1 && this.mark[d] !== g) { this.mark[d] = g; this.prev[d] = c; Q.push(d); } }
    }
    const keys = Object.keys(this.routes); if (keys.length > 300) delete this.routes[keys[0]];
    return (this.routes[key] = path);
  }
  trade() {
    for (const u of this.U) {
      if (u.k !== 'kikoto' || u.kt > this.tick) continue; u.kt = this.tick + KER_T + this.rnd(60);
      if (this.T.filter(t => t.from === u.id).length >= 2) continue;
      const P = this.P[u.p], cand = this.U.filter(v => v.k === 'kikoto' && v.p !== u.p && this.P[v.p].alive && !P.emb.includes(v.p) && !this.P[v.p].emb.includes(u.p));
      if (!cand.length) continue;
      const v = cand[this.rnd(cand.length)], path = this.route(u, v); if (!path || path.length < 8) continue;
      this.T.push({ id: this.seq++, p: u.p, q: v.p, from: u.id, to: v.id, path: Array.from(path), i: 0, c: path[0], gold: 4000 + path.length * 25 });
    }
    for (let i = 0; i < this.T.length; i++) {
      const t = this.T[i];
      if (t.got) { const G = this.P[t.got]; G.gold += t.gold; this.event({ k: 'capture', p: t.got, o: t.p, g: t.gold, c: t.c }); this.T.splice(i--, 1); continue; }
      if (!this.P[t.p].alive || !this.U.some(v => v.id === t.to)) { this.T.splice(i--, 1); continue; }
      t.i = Math.min(t.path.length - 1, t.i + 2); t.c = t.path[t.i];
      if (t.i < t.path.length - 1) continue;
      this.T.splice(i--, 1); const A = this.P[t.p], B = this.P[t.q];
      if (A.alive) { A.gold += t.gold; A.trade += t.gold; } if (B.alive) { B.gold += t.gold; B.trade += t.gold; }
      this.event({ k: 'trade', a: t.p, b: t.q, g: t.gold });
    }
  }

  /* ================= diplomácia ================= */
  allyReq(p, o) {
    const O = this.P[o]; if (!O || !O.alive || o === p.id || O.tribe || p.tribe) return;
    if (p.allies.includes(o)) { // meghosszabbítás: ha mindketten kérik, újabb 5 perc
      if (O.ren.includes(p.id)) { O.ren = O.ren.filter(x => x !== p.id); p.ren = p.ren.filter(x => x !== o); p.allyT[o] = O.allyT[p.id] = this.tick + ALLY_T; this.event({ k: 'allyrenew', a: p.id, b: o }); }
      else if (!p.ren.includes(o)) { p.ren.push(o); this.event({ k: 'allyrenreq', a: p.id, b: o }); }
      return; }
    if (this.allied(p.id, o)) return;
    if (O.req.includes(p.id)) { O.req = O.req.filter(x => x !== p.id); p.req = p.req.filter(x => x !== o); p.allies.push(o); O.allies.push(p.id); p.allyT[o] = O.allyT[p.id] = this.tick + ALLY_T;
      this.relAdd(o, p.id, 30); this.relAdd(p.id, o, 30); this.event({ k: 'ally', a: p.id, b: o }); return; }
    if (!p.req.includes(o)) { p.req.push(o); this.event({ k: 'allyreq', a: p.id, b: o }); }
  }
  unally(p, o) {
    const O = this.P[o]; if (!O || !p.allies.includes(o)) { p.req = p.req.filter(x => x !== o); return; }
    p.allies = p.allies.filter(x => x !== o); O.allies = O.allies.filter(x => x !== p.id); delete p.allyT[o]; delete O.allyT[p.id]; p.ren = p.ren.filter(x => x !== o); O.ren = O.ren.filter(x => x !== p.id); p.traitor = this.tick + 300;
    for (const q of this.P) if (q && q.bot && q !== p) this.relAdd(q.id, p.id, q.id === o ? -80 : -25);
    this.event({ k: 'unally', a: p.id, b: o });
  }
  /* a szövetségek lejárnak (5 perc), előtte 30 mp-cel figyelmeztetés; a botok meghosszabbítják, ha jóban vannak */
  allyTimers() {
    for (const p of this.P) { if (!p || !p.alive) continue;
      for (const o of p.allies.slice()) { const t = p.allyT[o]; if (t == null || o < p.id) continue; const O = this.P[o];
        if (t <= this.tick) { p.allies = p.allies.filter(x => x !== o); O.allies = O.allies.filter(x => x !== p.id); delete p.allyT[o]; delete O.allyT[p.id]; p.ren = p.ren.filter(x => x !== o); O.ren = O.ren.filter(x => x !== p.id); this.event({ k: 'allyend', a: p.id, b: o }); continue; }
        if (t - this.tick <= 300 && t - this.tick > 290) this.event({ k: 'allywarn', a: p.id, b: o });
        for (const [X, Y] of [[p, O], [O, p]]) if (X.bot && t - this.tick <= 300 && !X.ren.includes(Y.id) && X.rel[Y.id] >= 0 && !(Y.tiles > this.land * .4)) this.allyReq(X, Y.id); } }
  }
  donate(p, o, what, r) {
    const O = this.P[o]; if (!O || !O.alive || !this.allied(p.id, o)) return;
    if (what === 't') { const n = Math.floor(p.troops * r / 100); p.troops -= n; O.troops += n; this.event({ k: 'donate', a: p.id, b: o, t: n }); }
    else { const n = Math.floor(p.gold * r / 100); p.gold -= n; O.gold += n; this.event({ k: 'donate', a: p.id, b: o, g: n }); }
    this.relAdd(o, p.id, 20);
  }

  /* ================= kiesés, győzelem ================= */
  deaths() {
    for (const p of this.P) if (p && p.alive && p.spawned && p.tiles === 0) {
      p.alive = false; p.deadAt = this.tick; p.troops = 0;
      const killer = this.A.filter(a => a.tgt === p.id).map(a => a.p)[0]; if (killer) this.P[killer].kills++;
      for (const u of [...this.U]) if (u.p === p.id) this.unitKill(u);
      this.A = this.A.filter(a => a.p !== p.id); this.B = this.B.filter(b => b.p !== p.id); this.T = this.T.filter(t => t.p !== p.id && t.q !== p.id);
      for (const q of this.P) if (q) { q.allies = q.allies.filter(x => x !== p.id); q.req = q.req.filter(x => x !== p.id); q.emb = q.emb.filter(x => x !== p.id); q.ren = q.ren.filter(x => x !== p.id); delete q.allyT[p.id]; }
      this.event({ k: 'dead', p: p.id, by: killer || 0, tribe: p.tribe });
    }
    if (this.tick % 5) return;
    // győzelem: egy játékos (vagy csapat) a szárazföld WIN_PCT százalékán, vagy már csak egy maradt
    const alive = this.P.filter(p => p && p.alive);
    if (this.cfg.teams > 1) {
      const T = {}; for (const p of alive) if (!p.tribe) T[p.team] = (T[p.team] || 0) + p.tiles;
      const teams = Object.keys(T); let win = null;
      for (const t of teams) if (T[t] * 100 >= this.land * WIN_PCT) win = +t;
      if (teams.length === 1) win = +teams[0];
      if (win != null) { this.over = { team: win, tick: this.tick }; this.event({ k: 'win', team: win }); }
    } else {
      let win = null; for (const p of alive) if (p.tiles * 100 >= this.land * WIN_PCT) win = p.id;
      const real = alive.filter(p => !p.tribe); if (real.length === 1 && this.P.some(p => p && !p.tribe && p !== real[0])) win = real[0].id;   // az utolsó ember / nemzet (a törzsek nem számítanak)
      if (win != null) { this.over = { p: win, tick: this.tick }; this.event({ k: 'win', p: win }); }
    }
  }

  /* ================= botok ================= */
  /* a szomszédok felmérése: kivel és mennyi határon érintkezik, van-e semleges szomszéd (a befoglaló téglalapban, 3 mp-enként) */
  survey(p) {
    if (p.nbc && this.tick - p.nbt < 30) return p.nbc;
    const W = this.W, own = this.own, cnt = {}, at = {}; let neutral = 0, nCell = -1, shore = 0, shoreCell = -1;
    const x0 = Math.max(0, p.x0 - 1), x1 = Math.min(W - 1, p.x1 + 1), y0 = Math.max(0, p.y0 - 1), y1 = Math.min(this.H - 1, p.y1 + 1);
    const step = (x1 - x0) * (y1 - y0) > 250000 ? 2 : 1;
    for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) { const c = y * W + x; if (own[c] !== p.id) continue;
      if (this.shore[c]) { shore++; if (shoreCell < 0 || this.rnd(shore) === 0) shoreCell = c; }
      for (const d of this.nb(c)) { const o = own[d]; if (o === p.id || !this.isLand(d)) continue; if (!o) { neutral++; if (this.rnd(neutral) === 0) nCell = d; } else { cnt[o] = (cnt[o] || 0) + 1; at[o] = d; } } }
    p.nbc = { cnt, at, neutral, nCell, shore, shoreCell }; p.nbt = this.tick; return p.nbc;
  }
  /* törzs (passzív bot): csak a közvetlen semleges környezetébe terjeszkedik egy kicsit, nem támad, nem épít, nem szövetkezik */
  tribeAi(p) {
    for (const q of this.P) if (q && q.req.includes(p.id)) q.req = q.req.filter(x => x !== p.id);
    if (p.tiles > 900 || p.troops < this.maxT(p) * .5) return;
    const S = this.survey(p); if (S.neutral > 0 && S.nCell >= 0 && this.rnd(3) === 0) this.attackCmd(p, S.nCell, 25);
  }
  leader() { let L = null; for (const q of this.P) if (q && q.alive && (!L || q.tiles > L.tiles)) L = q; return L; }
  ai(p) {
    const D = p.diff, S = this.survey(p), mx = this.maxT(p), ratio = [30, 40, 55][D], L = this.leader();
    // szövetségi kérések elbírálása (a vezetővel óvatosabbak)
    for (const q of this.P) if (q && q.alive && q.req.includes(p.id)) {
      const big = q.tiles > this.land * .3;
      const ok = p.rel[q.id] >= 0 && q.traitor <= this.tick && !big && q.tiles < p.tiles * (D === 2 ? 1.5 : 3) && this.rnd(100) < 70;
      if (ok) this.allyReq(p, q.id); else if (this.rnd(100) < 30) q.req = q.req.filter(x => x !== p.id);
    }
    // a túl nagyra nőtt szövetségest a nehéz bot elhagyja
    if (D === 2 && L && L !== p && p.allies.includes(L.id) && L.tiles > this.land * .4 && this.rnd(100) < 10) this.unally(p, L.id);
    // segítség a bajban lévő szövetségesnek
    for (const a of p.allies) { const A = this.P[a]; if (A.alive && A.troops < this.maxT(A) * .15 && p.troops > mx * .5 && this.rnd(100) < 10) this.donate(p, a, 't', 20); }
    // embargó a gyűlölt ellenfelekre
    if (D >= 1 && this.rnd(100) < 10) for (const q of this.P) if (q && q.alive && q !== p && p.rel[q.id] < -50 && !p.emb.includes(q.id) && !this.allied(p.id, q.id)) { p.emb.push(q.id); break; }
    // a vesztésre álló támadás visszavonása
    for (const a of this.A) if (a.p === p.id && a.tgt) { const T = this.P[a.tgt]; if (a.troops < (6 + T.troops / Math.max(1, T.tiles)) * 4 && T.troops > p.troops * 1.5 && this.rnd(100) < 50) { p.troops += a.troops * .75; a.troops = 0; } }
    this.aiBuild(p, S, L);
    // 1. semleges terület – a botok korán, mohón terjeszkednek
    if (S.neutral > 0 && S.nCell >= 0) { if (p.troops > Math.min(mx * [.35, .25, .2][D], [10000, 8000, 6000][D])) this.attackCmd(p, S.nCell, ratio + 10); return; }
    if (p.troops < mx * [.6, .45, .32][D]) return;
    // 2. a szövetséges / csapattárs által megjelölt célpont, ha szomszéd
    for (const q of this.P) if (q && q !== p && q.alive && q.markT > this.tick && q.mark && this.allied(p.id, q.id) && S.cnt[q.mark] && !this.allied(p.id, q.mark) && p.troops > this.P[q.mark].troops * .6) return this.attackCmd(p, S.at[q.mark], ratio);
    // 3. összefogás a vezető ellen: ha a vezető már nagy és szomszéd, őt támadják
    if (L && L !== p && L.tiles > this.land * .22 && S.cnt[L.id] && !this.allied(p.id, L.id) && p.troops > L.troops / Math.max(1, L.tiles) * S.cnt[L.id] * 6 && this.rnd(100) < [20, 45, 70][D]) return this.attackCmd(p, S.at[L.id], ratio);
    // 4. a leggyengébb nem szövetséges szomszéd
    let best = 0, bs = -1e9;
    for (const o in S.cnt) { const O = this.P[o]; if (!O.alive || this.allied(p.id, +o)) continue;
      const ratioT = p.troops / Math.max(1, O.troops), sc = ratioT * 10 - p.rel[o] / 10 + (O.traitor > this.tick ? 8 : 0) + (O.human && D === 2 ? 2 : 0) + S.cnt[o] / 50;
      if (sc > bs) { bs = sc; best = +o; } }
    if (best && p.troops > this.P[best].troops * [1.8, 1.25, 1.0][D]) return this.attackCmd(p, S.at[best], ratio);
    if (best && !p.req.includes(best) && this.P[best].tiles > p.tiles * 2 && this.P[best].tiles < this.land * .3 && this.rnd(100) < 5) this.allyReq(p, best);
    // 5. hajóval: a legközelebbi semleges vagy gyengébb part (szigetek), több mintából választva
    if (S.shore && this.rnd(100) < 30 && this.B.filter(b => b.p === p.id).length < 2) {
      const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2; let pick = -1, pd = 1e18;
      for (let k = 0; k < 80; k++) { const c = this.rnd(this.N); if (!this.shore[c]) continue; const o = this.own[c]; if (o === p.id || this.allied(p.id, o)) continue;
        if (o && this.P[o].troops > p.troops * .6) continue; const d = (c % this.W - cx) ** 2 + (((c / this.W) | 0) - cy) ** 2 * (o ? 1.5 : 1); if (d < pd) { pd = d; pick = c; } }
      if (pick >= 0) return this.attackCmd(p, pick, Math.min(60, ratio + 10));
    }
  }
  aiBuild(p, S, L) {
    const D = p.diff, can = k => p.gold >= this.price(p, k);
    const spot = (part) => { for (let k = 0; k < 30; k++) { const X = p.x0 + this.rnd(p.x1 - p.x0 + 1), Y = p.y0 + this.rnd(p.y1 - p.y0 + 1), c = Y * this.W + X; if (this.own[c] === p.id && (!part || this.shore[c])) return c; } return -1; };
    const tryB = (k, part) => { const c = spot(part); if (c >= 0 && this.canBuild(p, k, c)) { this.build(p, k, c); return true; } return false; };
    if (D === 2 && p.cnt.silo) { // bomba: a vezetőre (ha nem mi vagyunk) vagy a legutáltabbra, a vízműveire célozva
      let t = 0, w = 0; for (const q of this.P) if (q && q.alive && q !== p && !this.allied(p.id, q.id)) { const v = -p.rel[q.id] + q.tiles / 200 + (q === L && q.tiles > this.land * .25 ? 60 : 0); if (v > w) { w = v; t = q.id; } }
      if (t && w > 25) { const T = this.P[t]; const k = can('mirv') && T.tiles > this.land * .3 ? 'mirv' : can('hidro') && T.tiles > 3000 ? 'hidro' : can('atom') ? 'atom' : null;
        if (k) { const cities = this.U.filter(u => u.p === t && (u.k === 'varos' || u.k === 'silo' || u.k === 'gyar'));
          if (cities.length) return this.launch(p, k, cities[this.rnd(cities.length)].c);
          for (let i = 0; i < 30; i++) { const X = T.x0 + this.rnd(T.x1 - T.x0 + 1), Y = T.y0 + this.rnd(T.y1 - T.y0 + 1), c = Y * this.W + X; if (this.own[c] === t) return this.launch(p, k, c); } } }
    }
    if (D === 2 && p.tiles > this.land / 25 && !p.cnt.silo) { if (can('silo')) tryB('silo'); if (p.gold < this.price(p, 'silo') * 1.2 && p.troops < this.maxT(p) * .95) return; }   // spórol a silóra
    if (p.troops > this.maxT(p) * .8 && can('varos') && tryB('varos')) return;
    if (can('gyar') && p.cnt.gyar <= p.cnt.varos && tryB('gyar')) return;
    if (S.shore && p.cnt.kikoto < 1 + (p.tiles > this.land / 20 ? 1 : 0) && can('kikoto') && tryB('kikoto', 1)) return;
    if (can('varos') && this.rnd(3) === 0 && tryB('varos')) return;
    // védőtorony a legerősebb ellenséges szomszéd felé
    if (D >= 1 && p.cnt.vedo < 2 + D * 2 && can('vedo') && this.rnd(3) === 0) { let o = 0, ot = 0; for (const q in S.cnt) if (!this.allied(p.id, +q) && this.P[q].troops > ot) { ot = this.P[q].troops; o = +q; }
      if (o && ot > p.troops * .7) { const c = S.at[o]; for (let r = 1; r < 6; r++) for (const d of [c - r, c + r, c - r * this.W, c + r * this.W]) if (d >= 0 && d < this.N && this.own[d] === p.id && this.canBuild(p, 'vedo', d)) return this.build(p, 'vedo', d); } }
    // öntözőhajó, ha ellenséges hajók járnak a közelben
    if (D >= 1 && p.cnt.kikoto && p.cnt.hajo < D && can('hajo') && this.B.some(b => !this.allied(b.p, p.id) && b.p !== p.id)) { const port = this.U.find(u => u.k === 'kikoto' && u.p === p.id);
      if (port) for (let k = 0; k < 20; k++) { const c = this.near(port.c, 8); if (c >= 0 && this.canBuild(p, 'hajo', c)) return this.build(p, 'hajo', c); } }
    if (D >= 1 && !p.cnt.pajzs && this.P.some(q => q && q.alive && q !== p && q.cnt.silo) && can('pajzs') && tryB('pajzs')) return;
  }

  /* ================= állapot: kivonat a felületnek, hash, mentés ================= */
  summary() {
    return this.P.slice(1).map(p => ({ id: p.id, name: p.name, color: p.color, team: p.team, human: p.human, bot: p.bot, tribe: p.tribe, alive: p.alive, spawned: p.spawned,
      troops: Math.floor(p.troops), max: this.maxT(p), gold: Math.floor(p.gold), tiles: p.tiles, cnt: p.cnt, allies: p.allies.slice(), req: p.req.slice(), traitor: p.traitor > this.tick, kills: p.kills, maxPct: p.maxPct, uid: p.uid, diff: p.diff, emb: p.emb.slice(), mark: p.markT > this.tick ? p.mark : 0, trade: p.trade, flag: p.flag, ren: p.ren.slice(), allyT: Object.fromEntries(Object.entries(p.allyT).map(([k, v]) => [k, v - this.tick])) }));
  }
  units() {
    return { U: this.U.map(u => [u.id, EP[u.k].i, u.p, u.c]), B: this.B.map(b => [b.id, b.p, b.c, Math.floor(b.troops), b.land]),
      M: this.M.map(m => [m.id, EP[m.k].i, m.p, m.from, m.to, m.t0, m.t1]), A: this.A.map(a => [a.id, a.p, a.tgt, Math.floor(a.troops)]),
      T: this.T.map(t => [t.id, t.p, t.c]), D: this.mud.map(m => [m.x, m.y, m.r, m.until]) };
  }
  hash() {
    let h = 2166136261 >>> 0; const o = this.own;
    for (let i = 0; i < o.length; i += 1) h = Math.imul(h ^ o[i], 16777619) >>> 0;
    for (const p of this.P) if (p) h = Math.imul(h ^ (Math.floor(p.troops) & 0xffffff) ^ (Math.floor(p.gold) & 0xffff) << 8, 16777619) >>> 0;
    for (const u of this.U) h = Math.imul(h ^ u.c ^ u.id << 3, 16777619) >>> 0; for (const t of this.T) h = Math.imul(h ^ t.c, 16777619) >>> 0;
    return h >>> 0;
  }
  /* teljes állapot (újracsatlakozáshoz, deszinkron-javításhoz) – a térkép nem kell bele, az a kliensnél megvan */
  save() {
    const heap = h => ({ p: Array.from(h.p.subarray(0, h.n)), c: Array.from(h.c.subarray(0, h.n)) });
    return {
      tick: this.tick, phase: this.phase, spawnEnd: this.spawnEnd, seq: this.seq, rs: this.r.s, over: this.over, t0: this.t0,
      own: rle(this.own),
      P: this.P.slice(1).map(p => ({ ...p, rel: Array.from(p.rel), cnt: { ...p.cnt }, allies: p.allies.slice(), req: p.req.slice(), emb: p.emb.slice(), ren: p.ren.slice(), allyT: { ...p.allyT } })),
      T: this.T.map(t => ({ ...t, path: t.path.slice() })), mud: this.mud.map(m => ({ ...m })), war: { ...this.war },
      A: this.A.map(a => ({ ...a, h: heap(a.h) })), B: this.B.map(b => ({ ...b, path: Array.from(b.path) })), U: this.U.map(u => ({ ...u })), M: this.M.map(m => ({ ...m }))
    };
  }
  load(s) {
    this.tick = s.tick; this.phase = s.phase; this.spawnEnd = s.spawnEnd; this.seq = s.seq; this.over = s.over; this.t0 = s.t0;
    this.own = unrle(s.own, this.N); this.r = rng(s.rs);
    this.P = [null, ...s.P.map(p => ({ ...p, rel: Int8Array.from(p.rel) }))];
    this.A = s.A.map(a => { const h = new Heap(Math.max(64, a.h.c.length)); h.p.set(a.h.p); h.c.set(a.h.c); h.n = a.h.c.length; return { ...a, h }; });
    this.B = s.B.map(b => ({ ...b, path: Int32Array.from(b.path) })); this.U = s.U.map(u => ({ ...u })); this.M = s.M.map(m => ({ ...m })); this.T = (s.T || []).map(t => ({ ...t, path: t.path.slice() })); this.mud = (s.mud || []).map(m => ({ ...m })); this.war = { ...(s.war || {}) }; this.routes = {};
    this.uAt.fill(0); for (const u of this.U) if (u.k !== 'hajo') this.uAt[u.c] = u.id;
  }
}

/* futáshossz-kódolás a tulajdonos-tömbhöz: [érték, hossz, érték, hossz, …] */
export function rle(a) { const o = []; let i = 0; while (i < a.length) { const v = a[i]; let j = i + 1; while (j < a.length && a[j] === v) j++; o.push(v, j - i); i = j; } return o; }
export function unrle(o, n) { const a = new Uint16Array(n); let k = 0; for (let i = 0; i < o.length; i += 2) { a.fill(o[i], k, k + o[i + 1]); k += o[i + 1]; } return a; }

