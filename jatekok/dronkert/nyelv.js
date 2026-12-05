/* HGWS DRÓNKERT – a drón programnyelve: Python-szerű nyelv értelmezője (tokenizáló, elemző, lépésenkénti végrehajtó).
   DOM nélkül, node-ban is fut. A végrehajtás generátor: minden utasítás „kreditet” fogyaszt, és ha elfogy, a program
   a következő képkockáig vár – így a végtelen ciklus sem fagyasztja le az oldalt, a drón műveletei pedig időbe kerülnek. */

export class Hiba extends Error { constructor(u, sor) { super(u); this.sor = sor; } }
const KULCS = new Set(['if', 'elif', 'else', 'while', 'for', 'in', 'def', 'return', 'break', 'continue', 'pass', 'and', 'or', 'not', 'True', 'False', 'None', 'global', 'import', 'from']);
const JEL3 = ['**=', '//='], JEL2 = ['**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%='], JEL1 = '+-*/%<>=()[]{},:.';

/* ---------- tokenizálás (a behúzásból BE / KI tokenek lesznek) ---------- */
export function tokenek(src) {
  const ki = [], beh = [0]; let zar = 0;
  const sorok = src.replace(/\r/g, '').replace(/\t/g, '    ').split('\n');
  for (let s = 0; s < sorok.length; s++) {
    const sor = sorok[s], n = s + 1; let i = 0;
    if (!zar) {
      while (i < sor.length && sor[i] === ' ') i++;
      if (i >= sor.length || sor[i] === '#') continue;
      if (i > beh[beh.length - 1]) { beh.push(i); ki.push({ t: 'BE', sor: n }); }
      else { while (i < beh[beh.length - 1]) { beh.pop(); ki.push({ t: 'KI', sor: n }); } if (i !== beh[beh.length - 1]) throw new Hiba('Rossz behúzás: nem illik egyik külső szinthez sem.', n); }
    }
    while (i < sor.length) {
      const c = sor[i];
      if (c === ' ') { i++; continue; }
      if (c === '#') break;
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(sor[i + 1] || ''))) { let j = i; while (j < sor.length && /[0-9.]/.test(sor[j])) j++; const v = Number(sor.slice(i, j)); if (isNaN(v)) throw new Hiba('Hibás szám: ' + sor.slice(i, j), n); ki.push({ t: 'szam', v, sor: n }); i = j; continue; }
      if (/[A-Za-z_\u00C0-\u024F]/.test(c)) { let j = i; while (j < sor.length && /[A-Za-z0-9_\u00C0-\u024F]/.test(sor[j])) j++; const w = sor.slice(i, j); ki.push(KULCS.has(w) ? { t: w, sor: n } : { t: 'nev', v: w, sor: n }); i = j; continue; }
      if (c === '"' || c === "'") { let j = i + 1, v = ''; while (j < sor.length && sor[j] !== c) { if (sor[j] === '\\' && j + 1 < sor.length) { j++; v += sor[j] === 'n' ? '\n' : sor[j]; } else v += sor[j]; j++; } if (j >= sor.length) throw new Hiba('Lezáratlan szöveg.', n); ki.push({ t: 'szoveg', v, sor: n }); i = j + 1; continue; }
      const h = sor.slice(i, i + 3), k = sor.slice(i, i + 2);
      const j = JEL3.includes(h) ? h : JEL2.includes(k) ? k : JEL1.includes(c) ? c : null;
      if (!j) throw new Hiba('Ismeretlen jel: ' + c, n);
      if ('([{'.includes(j)) zar++; else if (')]}'.includes(j)) zar = Math.max(0, zar - 1);
      ki.push({ t: j, sor: n }); i += j.length;
    }
    if (!zar) ki.push({ t: 'UJSOR', sor: n });
  }
  const v = sorok.length; while (beh.length > 1) { beh.pop(); ki.push({ t: 'KI', sor: v }); }
  ki.push({ t: 'VEGE', sor: v }); return ki;
}

/* ---------- elemzés: tokenekből szintaxisfa ---------- */
export function elemez(src) {
  const T = tokenek(src); let p = 0;
  const most = () => T[p], ez = t => T[p].t === t, ha = t => ez(t) ? T[p++] : null;
  const kell = (t, mit) => { if (!ez(t)) throw new Hiba(`Itt ${mit || '„' + t + '”'} kellene${ez('UJSOR') || ez('VEGE') ? ', de a sor véget ért' : ez('nev') ? ', nem „' + most().v + '”' : ''}.`, most().sor); return T[p++]; };
  const blokk = () => { kell(':', 'kettőspont'); if (!ha('UJSOR')) return [egyszeru()]; kell('BE', 'behúzott blokk'); const l = []; while (!ez('KI') && !ez('VEGE')) l.push(utasitas()); ha('KI'); if (!l.length) throw new Hiba('Üres blokk (írj bele legalább egy pass-t).', most().sor); return l; };
  function utasitas() {
    const t = most(), sor = t.sor;
    if (ha('if')) { const agak = [[kif(), blokk()]]; let kul = null; while (ha('elif')) agak.push([kif(), blokk()]); if (ha('else')) kul = blokk(); return { t: 'if', agak, kul, sor }; }
    if (ha('while')) return { t: 'while', f: kif(), b: blokk(), sor };
    if (ha('for')) { const v = kell('nev', 'változónév').v; kell('in'); return { t: 'for', v, it: kif(), b: blokk(), sor }; }
    if (ha('def')) { const n = kell('nev', 'függvénynév').v, par = []; kell('('); while (!ez(')')) { par.push(kell('nev', 'paraméternév').v); if (!ha(',')) break; } kell(')'); return { t: 'def', n, par, b: blokk(), sor }; }
    const u = egyszeru(false); return u;
  }
  function egyszeru(sorveg = true) {
    const sor = most().sor; let u;
    if (ha('return')) u = { t: 'return', e: ez('UJSOR') || ez('VEGE') ? null : kif(), sor };
    else if (ha('break')) u = { t: 'break', sor }; else if (ha('continue')) u = { t: 'continue', sor }; else if (ha('pass')) u = { t: 'pass', sor };
    else if (ha('global')) { const l = [kell('nev').v]; while (ha(',')) l.push(kell('nev').v); u = { t: 'global', l, sor }; }
    else if (ha('import')) u = { t: 'import', n: kell('nev', 'fájlnév').v, sor };
    else if (ha('from')) { const n = kell('nev', 'fájlnév').v; kell('import'); kell('*', 'csillag'); u = { t: 'import', n, sor }; }
    else {
      const e = kif(), op = most().t;
      if (op === '=' || ['+=', '-=', '*=', '/=', '%=', '//=', '**='].includes(op)) { p++; if (e.t !== 'nev' && e.t !== 'index') throw new Hiba('Ennek nem lehet értéket adni.', sor); u = { t: 'ertek', cel: e, op: op === '=' ? null : op.slice(0, -1), e: kif(), sor }; }
      else u = { t: 'kif', e, sor };
    }
    if (!ez('VEGE') && !ez('KI')) kell('UJSOR', 'sorvég'); void sorveg; return u;
  }
  const bin = (kov, ops) => () => { let a = kov(); for (;;) { const t = most(); if (!ops.includes(t.t)) return a; p++; a = { t: 'bin', op: t.t, a, b: kov(), sor: t.sor }; } };
  const kif = () => vagy();
  const vagy = () => { let a = es(); while (ez('or')) { const sor = T[p++].sor; a = { t: 'or', a, b: es(), sor }; } return a; };
  const es = () => { let a = nem(); while (ez('and')) { const sor = T[p++].sor; a = { t: 'and', a, b: nem(), sor }; } return a; };
  const nem = () => { if (ez('not')) { const sor = T[p++].sor; return { t: 'not', a: nem(), sor }; } return hasonlit(); };
  const hasonlit = () => { let a = osszeg(); for (;;) { const t = most(); let op = null; if (['==', '!=', '<', '>', '<=', '>='].includes(t.t)) { op = t.t; p++; } else if (t.t === 'in') { op = 'in'; p++; } else if (t.t === 'not' && T[p + 1].t === 'in') { op = 'not in'; p += 2; } else return a; a = { t: 'bin', op, a, b: osszeg(), sor: t.sor }; } };
  const osszeg = bin(() => szorzat(), ['+', '-']);
  const szorzat = bin(() => elojel(), ['*', '/', '//', '%']);
  const elojel = () => { if (ez('-')) { const sor = T[p++].sor; return { t: 'neg', a: elojel(), sor }; } if (ha('+')) return elojel(); return hatvany(); };
  const hatvany = () => { const a = utotag(); if (ez('**')) { const sor = T[p++].sor; return { t: 'bin', op: '**', a, b: elojel(), sor }; } return a; };
  function utotag() {
    let a = atom();
    for (;;) { const t = most();
      if (ha('(')) { const arg = []; while (!ez(')')) { arg.push(kif()); if (!ha(',')) break; } kell(')', 'bezáró zárójel'); a = { t: 'hiv', f: a, arg, sor: t.sor }; }
      else if (ha('[')) { const i = kif(); kell(']', 'bezáró szögletes zárójel'); a = { t: 'index', a, i, sor: t.sor }; }
      else if (ha('.')) a = { t: 'tag', a, n: kell('nev', 'név').v, sor: t.sor };
      else return a; }
  }
  function atom() {
    const t = T[p++], sor = t.sor;
    if (t.t === 'szam' || t.t === 'szoveg') return { t: 'ert', v: t.v, sor };
    if (t.t === 'True') return { t: 'ert', v: true, sor }; if (t.t === 'False') return { t: 'ert', v: false, sor }; if (t.t === 'None') return { t: 'ert', v: null, sor };
    if (t.t === 'nev') return { t: 'nev', n: t.v, sor };
    if (t.t === '(') { const e = kif(); kell(')', 'bezáró zárójel'); return e; }
    if (t.t === '[') { const l = []; while (!ez(']')) { l.push(kif()); if (!ha(',')) break; } kell(']', 'bezáró szögletes zárójel'); return { t: 'lista', l, sor }; }
    if (t.t === '{') { const l = []; while (!ez('}')) { const k = kif(); kell(':'); l.push([k, kif()]); if (!ha(',')) break; } kell('}', 'bezáró kapcsos zárójel'); return { t: 'szotar', l, sor }; }
    p--; throw new Hiba(t.t === 'UJSOR' || t.t === 'VEGE' ? 'A sor túl korán ért véget.' : t.t === 'BE' ? 'Váratlan behúzás.' : `Váratlan „${t.t}”.`, sor);
  }
  const prog = []; while (!ez('VEGE')) { if (ha('UJSOR')) continue; if (ez('BE')) throw new Hiba('Váratlan behúzás.', most().sor); prog.push(utasitas()); }
  return prog;
}

/* ---------- értékek ---------- */
export const igaz = v => !(v === false || v === null || v === 0 || v === '' || (Array.isArray(v) && !v.length) || (v instanceof Map && !v.size));
export function szoveg(v, belul = false) {
  if (v === null) return 'None'; if (v === true) return 'True'; if (v === false) return 'False';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  if (typeof v === 'string') return belul ? "'" + v + "'" : v;
  if (Array.isArray(v)) return '[' + v.map(x => szoveg(x, true)).join(', ') + ']';
  if (v instanceof Map) return '{' + [...v].map(([k, x]) => szoveg(k, true) + ': ' + szoveg(x, true)).join(', ') + '}';
  if (v && v.t === 'k') return v.n; if (v && v.t === 'ns') return v.n; if (v && (v.t === 'fn' || v.t === 'bi')) return '<függvény ' + v.n + '>';
  return String(v);
}
const egyenlo = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => egyenlo(x, b[i])));
const tipus = v => v === null ? 'None' : typeof v === 'number' ? 'szám' : typeof v === 'string' ? 'szöveg' : typeof v === 'boolean' ? 'logikai' : Array.isArray(v) ? 'lista' : v instanceof Map ? 'szótár' : v.t === 'k' ? 'állandó' : 'függvény';
const kulcs = (k, sor) => { if (k !== null && typeof k === 'object' && k.t !== 'k') throw new Hiba('Lista vagy szótár nem lehet szótárkulcs.', sor); return k; };
const BREAK = { j: 'break' }, CONT = { j: 'continue' };

/** Egy futó program. `beepitett`: név → érték vagy { t:'bi', n, f(args, sor), ar: műveleti költség }. */
export class Gep {
  /** opts.fajl(nev) → egy másik programfájl forrása (import); opts.szalVege(id) → egy mellékszál (drón) befejezte. */
  constructor(src, beepitett, ki, opts = {}) {
    this.fa = elemez(src); this.kredit = 0; this.sor = 0; this.melyseg = 0; this.ki = ki || (() => {}); this.opts = opts;
    this.glob = new Map(Object.entries(beepitett)); this.alap = new Set(this.glob.keys()); this.vege = false; this.betoltve = new Set(); this.kovId = 0; this.eredm = new Map();
    this.szalak = [this.ujSzal(this.futtat())]; this.akt = this.szalak[0];
  }
  ujSzal(gen) { return { gen, kredit: 0, sor: 0, melyseg: 0, id: this.kovId++, kesz: false }; }
  get foSor() { return this.szalak[0].sor; }
  /** Új szál: a megadott (paraméter nélküli) függvényt futtatja. A szál azonosítóját adja vissza. */
  indit(f) { const g = this; const sz = this.ujSzal((function* () { const j = yield* g.blokk(f.b, { v: new Map(), g: new Set() }); return j && j.j === 'return' ? j.v : null; })()); this.szalak.push(sz); return sz.id; }
  /** A program saját (nem beépített) globális változói. */
  valtozok() { return [...this.glob].filter(([k, v]) => !this.alap.has(k) && !(v && v.t === 'fn')); }
  /** Minden szál fut, amíg van kreditje (`egy`: pontosan egy utasítás szálanként). Igaz, ha a főprogram véget ért. Hibát dob (Hiba), ha a program hibázik. */
  lep(kredit, egy = false) {
    if (this.vege) return true;
    for (const sz of this.szalak.slice()) {
      if (sz.kesz) continue; sz.kredit = egy ? 1 : Math.min(sz.kredit + kredit, kredit * 3 + 400); if (sz.kredit <= 0) continue;
      this.akt = sz; this.kredit = sz.kredit; this.sor = sz.sor; this.melyseg = sz.melyseg; let r;
      try { r = sz.gen.next(); } finally { sz.kredit = this.kredit; sz.sor = this.sor; sz.melyseg = this.melyseg; }
      if (r.done) { sz.kesz = true; this.eredm.set(sz.id, r.value === undefined ? null : r.value); if (sz.id === 0) { this.vege = true; return true; } if (this.opts.szalVege) this.opts.szalVege(sz.id); }
    }
    this.szalak = this.szalak.filter(sz => !sz.kesz); return false;
  }
  *futtat() { yield* this.blokk(this.fa, { v: this.glob, g: null }); }
  *ar(n) { this.kredit -= n; while (this.kredit <= 0) yield; }
  *blokk(l, k) { for (const u of l) { const j = yield* this.ut(u, k); if (j) return j; } return null; }
  olvas(n, k, sor) { if (k.v.has(n)) return k.v.get(n); if (this.glob.has(n)) return this.glob.get(n); throw new Hiba(`Nincs ilyen név: ${n}`, sor); }
  ir(n, v, k) { if (k.g && k.g.has(n)) this.glob.set(n, v); else k.v.set(n, v); }
  *ut(u, k) {
    this.sor = u.sor; yield* this.ar(1);
    switch (u.t) {
      case 'kif': yield* this.ert(u.e, k); return null;
      case 'ertek': {
        let v = yield* this.ert(u.e, k); const c = u.cel;
        if (c.t === 'nev') { if (u.op) v = this.muvelet(u.op, this.olvas(c.n, k, u.sor), v, u.sor); this.ir(c.n, v, k); }
        else { const a = yield* this.ert(c.a, k), i = yield* this.ert(c.i, k); if (u.op) v = this.muvelet(u.op, this.indexel(a, i, u.sor), v, u.sor);
          if (Array.isArray(a)) a[this.hely(a, i, u.sor)] = v; else if (a instanceof Map) a.set(kulcs(i, u.sor), v); else throw new Hiba(`${tipus(a)} elemének nem lehet értéket adni.`, u.sor); }
        return null; }
      case 'if': for (const [f, b] of u.agak) if (igaz(yield* this.ert(f, k))) return yield* this.blokk(b, k); return u.kul ? yield* this.blokk(u.kul, k) : null;
      case 'while': while (igaz(yield* this.ert(u.f, k))) { const j = yield* this.blokk(u.b, k); if (j === BREAK) break; if (j && j !== CONT) return j; this.sor = u.sor; yield* this.ar(1); } return null;
      case 'for': { const it = yield* this.ert(u.it, k); const l = Array.isArray(it) ? it.slice() : it instanceof Map ? [...it.keys()] : typeof it === 'string' ? [...it] : null; if (!l) throw new Hiba(`${tipus(it)} nem járható be for ciklussal.`, u.sor);
        for (const x of l) { this.ir(u.v, x, k); const j = yield* this.blokk(u.b, k); if (j === BREAK) break; if (j && j !== CONT) return j; this.sor = u.sor; yield* this.ar(1); } return null; }
      case 'def': this.ir(u.n, { t: 'fn', n: u.n, par: u.par, b: u.b }, k); return null;
      case 'return': return { j: 'return', v: u.e ? yield* this.ert(u.e, k) : null };
      case 'break': return BREAK; case 'continue': return CONT; case 'pass': return null;
      case 'global': if (k.g) for (const n of u.l) k.g.add(n); return null;
      case 'import': { if (this.betoltve.has(u.n)) return null; this.betoltve.add(u.n); const src = this.opts.fajl && this.opts.fajl(u.n); if (src == null) throw new Hiba(`Nincs ilyen programfájl: ${u.n}`, u.sor);
        let fa; try { fa = elemez(src); } catch (e) { throw new Hiba(`${u.n}, ${e.sor}. sor: ${e.message}`, u.sor); } const j = yield* this.blokk(fa, { v: this.glob, g: null }); this.sor = u.sor; void j; return null; }
    }
    return null;
  }
  hely(a, i, sor) { if (!Number.isInteger(i)) throw new Hiba('A lista indexe egész szám kell legyen.', sor); const j = i < 0 ? a.length + i : i; if (j < 0 || j >= a.length) throw new Hiba(`A(z) ${i}. index kívül esik a listán (hossza ${a.length}).`, sor); return j; }
  indexel(a, i, sor) {
    if (Array.isArray(a)) return a[this.hely(a, i, sor)];
    if (typeof a === 'string') return a[this.hely(a, i, sor)];
    if (a instanceof Map) { if (!a.has(i)) throw new Hiba(`Nincs ilyen kulcs a szótárban: ${szoveg(i, true)}`, sor); return a.get(i); }
    throw new Hiba(`${tipus(a)} nem indexelhető.`, sor);
  }
  muvelet(op, a, b, sor) {
    const sz = typeof a === 'number' && typeof b === 'number';
    switch (op) {
      case '+': if (sz) return a + b; if (typeof a === 'string' && typeof b === 'string') return a + b; if (Array.isArray(a) && Array.isArray(b)) return a.concat(b); break;
      case '-': if (sz) return a - b; break;
      case '*': if (sz) return a * b; if (Array.isArray(a) && Number.isInteger(b)) { if (a.length * b > 100000) throw new Hiba('Túl nagy lista.', sor); let l = []; for (let i = 0; i < b; i++) l = l.concat(a); return l; } if (typeof a === 'string' && Number.isInteger(b)) return a.repeat(Math.max(0, Math.min(b, 10000))); break;
      case '/': if (sz) { if (b === 0) throw new Hiba('Nullával nem lehet osztani.', sor); return a / b; } break;
      case '//': if (sz) { if (b === 0) throw new Hiba('Nullával nem lehet osztani.', sor); return Math.floor(a / b); } break;
      case '%': if (sz) { if (b === 0) throw new Hiba('Nullával nem lehet osztani.', sor); return a - b * Math.floor(a / b); } break;
      case '**': if (sz) return Math.pow(a, b); break;
      case '==': return egyenlo(a, b); case '!=': return !egyenlo(a, b);
      case '<': case '>': case '<=': case '>=': if (sz || (typeof a === 'string' && typeof b === 'string')) return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b; break;
      case 'in': case 'not in': { let v; if (Array.isArray(b)) v = b.some(x => egyenlo(x, a)); else if (b instanceof Map) v = b.has(a); else if (typeof b === 'string' && typeof a === 'string') v = b.includes(a); else break; return op === 'in' ? v : !v; }
    }
    throw new Hiba(`A(z) ${op} művelet nem értelmezhető: ${tipus(a)} és ${tipus(b)}.`, sor);
  }
  *ert(e, k) {
    switch (e.t) {
      case 'ert': return e.v;
      case 'nev': return this.olvas(e.n, k, e.sor);
      case 'lista': { const l = []; for (const x of e.l) l.push(yield* this.ert(x, k)); return l; }
      case 'szotar': { const m = new Map(); for (const [a, b] of e.l) m.set(kulcs(yield* this.ert(a, k), e.sor), yield* this.ert(b, k)); return m; }
      case 'or': { const a = yield* this.ert(e.a, k); return igaz(a) ? a : yield* this.ert(e.b, k); }
      case 'and': { const a = yield* this.ert(e.a, k); return igaz(a) ? yield* this.ert(e.b, k) : a; }
      case 'not': return !igaz(yield* this.ert(e.a, k));
      case 'neg': { const a = yield* this.ert(e.a, k); if (typeof a !== 'number') throw new Hiba(`${tipus(a)} nem negálható.`, e.sor); return -a; }
      case 'bin': { const a = yield* this.ert(e.a, k), b = yield* this.ert(e.b, k); return this.muvelet(e.op, a, b, e.sor); }
      case 'index': return this.indexel(yield* this.ert(e.a, k), yield* this.ert(e.i, k), e.sor);
      case 'tag': { const a = yield* this.ert(e.a, k); return this.metodus(a, e.n, e.sor); }
      case 'hiv': {
        const f = yield* this.ert(e.f, k), arg = []; for (const x of e.arg) arg.push(yield* this.ert(x, k));
        if (!f || (f.t !== 'fn' && f.t !== 'bi')) throw new Hiba(`${tipus(f)} nem hívható meg.`, e.sor);
        if (f.t === 'bi') { let v = f.f(arg, e.sor, this); this.sor = e.sor; if (f.var) while (v === undefined) { this.kredit = Math.min(this.kredit, 0); yield; v = f.f(arg, e.sor, this); } if (f.ar) yield* this.ar(f.ar()); return v === undefined ? null : v; }
        if (arg.length !== f.par.length) throw new Hiba(`A(z) ${f.n}() ${f.par.length} paramétert vár, ${arg.length} érkezett.`, e.sor);
        if (++this.melyseg > 150) throw new Hiba('Túl mély rekurzió (150 szint).', e.sor);
        const uj = { v: new Map(f.par.map((p, i) => [p, arg[i]])), g: new Set() }, j = yield* this.blokk(f.b, uj); this.melyseg--; this.sor = e.sor;
        return j && j.j === 'return' ? j.v : null;
      }
    }
    throw new Hiba('Ismeretlen kifejezés.', e.sor);
  }
  metodus(a, n, sor) {
    const bi = (f) => ({ t: 'bi', n, f });
    if (a && a.t === 'ns') { if (n in a.m) return a.m[n]; throw new Hiba(`Nincs ilyen: ${a.n}.${n}`, sor); }
    if (Array.isArray(a)) {
      if (n === 'append') return bi(([x]) => { if (a.length > 100000) throw new Hiba('Túl nagy lista.', sor); a.push(x); });
      if (n === 'pop') return bi(([i]) => { if (!a.length) throw new Hiba('Üres listából nem lehet kivenni.', sor); return i === undefined ? a.pop() : a.splice(this.hely(a, i, sor), 1)[0]; });
      if (n === 'insert') return bi(([i, x]) => { a.splice(Math.max(0, Math.min(a.length, i)), 0, x); });
      if (n === 'remove') return bi(([x]) => { const i = a.findIndex(y => egyenlo(x, y)); if (i < 0) throw new Hiba('Nincs ilyen elem a listában.', sor); a.splice(i, 1); });
      if (n === 'index') return bi(([x]) => { const i = a.findIndex(y => egyenlo(x, y)); if (i < 0) throw new Hiba('Nincs ilyen elem a listában.', sor); return i; });
      if (n === 'sort') return bi(() => { a.sort((x, y) => x < y ? -1 : x > y ? 1 : 0); });
      if (n === 'reverse') return bi(() => { a.reverse(); });
      if (n === 'clear') return bi(() => { a.length = 0; });
    } else if (a instanceof Map) {
      if (n === 'keys') return bi(() => [...a.keys()]); if (n === 'values') return bi(() => [...a.values()]);
      if (n === 'get') return bi(([x, d]) => a.has(x) ? a.get(x) : d === undefined ? null : d);
      if (n === 'pop') return bi(([x]) => { const v = a.get(x); a.delete(x); return v === undefined ? null : v; });
    }
    throw new Hiba(`A(z) ${tipus(a)} típusnak nincs „${n}” művelete.`, sor);
  }
}

/** Mely nyelvi elemeket használja a program: [[elem, sor], …] – elem: ciklus | valtozo | operator | fuggveny | lista | szotar | import. */
export function hasznalt(fa) {
  const ki = [], lat = new Set(), jel = (e, sor) => { if (!lat.has(e)) { lat.add(e); ki.push([e, sor]); } };
  const jar = n => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(jar); return; }
    const t = n.t; if (t === 'while' || t === 'for' || t === 'break' || t === 'continue') jel('ciklus', n.sor); else if (t === 'ertek') jel('valtozo', n.sor); else if (t === 'bin' || t === 'and' || t === 'or' || t === 'not' || t === 'neg') jel('operator', n.sor);
    else if (t === 'def' || t === 'return' || t === 'global') jel('fuggveny', n.sor); else if (t === 'lista' || t === 'index') jel('lista', n.sor); else if (t === 'szotar') jel('szotar', n.sor); else if (t === 'import') jel('import', n.sor);
    for (const k in n) if (k !== 't' && k !== 'sor' && typeof n[k] === 'object') jar(n[k]); };
  jar(fa); return ki;
}

/** A nyelv általános beépített függvényei (a kert függvényeit a vilag.js adja hozzá). */
export function alapok(kiir, veletlen = Math.random) {
  const bi = (n, f) => ({ t: 'bi', n, f }), szam = (v, n, sor) => { if (typeof v !== 'number') throw new Hiba(`A(z) ${n}() számot vár.`, sor); return v; };
  return {
    kiir: bi('kiir', a => { kiir(a.map(x => szoveg(x)).join(' ')); }), print: bi('print', a => { kiir(a.map(x => szoveg(x)).join(' ')); }),
    len: bi('len', ([a], sor) => { if (Array.isArray(a) || typeof a === 'string') return a.length; if (a instanceof Map) return a.size; throw new Hiba(`A len() nem értelmezhető erre: ${tipus(a)}.`, sor); }),
    range: bi('range', (a, sor) => { let [k, v, l] = a.length === 1 ? [0, a[0], 1] : [a[0], a[1], a[2] === undefined ? 1 : a[2]]; [k, v, l].forEach(x => szam(x, 'range', sor)); if (!l) throw new Hiba('A range() lépésköze nem lehet 0.', sor); if (Math.abs((v - k) / l) > 100000) throw new Hiba('Túl hosszú range().', sor); const r = []; for (let i = k; l > 0 ? i < v : i > v; i += l) r.push(i); return r; }),
    min: bi('min', (a, sor) => { const l = a.length === 1 && Array.isArray(a[0]) ? a[0] : a; if (!l.length) throw new Hiba('A min() üres listát kapott.', sor); return l.reduce((x, y) => y < x ? y : x); }),
    max: bi('max', (a, sor) => { const l = a.length === 1 && Array.isArray(a[0]) ? a[0] : a; if (!l.length) throw new Hiba('A max() üres listát kapott.', sor); return l.reduce((x, y) => y > x ? y : x); }),
    abs: bi('abs', ([a], sor) => Math.abs(szam(a, 'abs', sor))), int: bi('int', ([a]) => typeof a === 'string' ? Math.trunc(Number(a)) || 0 : Math.trunc(+a || 0)), str: bi('str', ([a]) => szoveg(a)),
    veletlen: bi('veletlen', () => veletlen()), random: bi('random', () => veletlen()), quick_print: bi('quick_print', a => { kiir(a.map(x => szoveg(x)).join(' ')); })
  };
}
