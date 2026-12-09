/* HGWS DRÓNKERT – kódkiegészítés: mit ajánl a szerkesztő a kurzornál. Csak szöveggel dolgozik, a felületet a fo.js rajzolja. */
import { NOVENY, TARGY, FOLD } from './adat.js?v=202612091938';

/* beépített függvények: [paraméterek, melyik feloldás kell hozzá (tömbnél bármelyik)] */
export const FUGGVENY = {
  harvest: [''], can_harvest: [''], print: ['ertek'], quick_print: ['ertek'], do_a_flip: [''],
  move: ['irany', 'bovites'], can_move: ['irany', 'bovites'], plant: ['noveny', 'bokor'], till: ['', 'repa'],
  use_item: ['targy', ['viz', 'tragya', 'labirintus']], get_water: ['', 'viz'], swap: ['irany', 'kaktusz'], measure: ['', 'napraforgo'],
  get_entity_type: ['', 'erzekelo'], get_ground_type: ['', 'erzekelo'], get_pos_x: ['', 'erzekelo'], get_pos_y: ['', 'erzekelo'],
  get_world_size: ['', 'erzekelo'], num_items: ['targy', 'erzekelo'], get_time: ['', 'erzekelo'],
  range: ['n', 'ciklus'], len: ['lista', 'lista'], min: ['a, b', 'operator'], max: ['a, b', 'operator'], abs: ['x', 'operator'],
  int: ['x', 'operator'], str: ['x', 'operator'], random: ['', 'operator'],
  spawn_drone: ['fuggveny', 'dronok'], num_drones: ['', 'dronok'], max_drones: ['', 'dronok'], has_finished: ['dron', 'dronok'], wait_for: ['dron', 'dronok'],
  unlock: ['feloldas', 'szotar'], num_unlocked: ['feloldas', 'szotar'], get_cost: ['feloldas', 'szotar']
};
export const KULCSSZO = { if: 0, elif: 0, else: 0, pass: 0, and: 0, or: 0, not: 0, True: 0, False: 0, None: 0,
  while: 'ciklus', for: 'ciklus', in: 'ciklus', break: 'ciklus', continue: 'ciklus',
  def: 'fuggveny', return: 'fuggveny', global: 'fuggveny', import: 'fuggveny', from: 'fuggveny' };
export const ALLANDO = { North: 'bovites', East: 'bovites', South: 'bovites', West: 'bovites' };
const NEVTER = {
  Entities: ['bokor', () => [...Object.values(NOVENY).map(d => [d.a, d.kell]), ['Dead_Pumpkin', 'tok'], ['Hedge', 'labirintus'], ['Treasure', 'labirintus']]],
  Items: ['erzekelo', () => Object.values(TARGY).map(d => [d.a])],
  Grounds: ['erzekelo', () => [['Grassland'], ['Soil']]],
  Unlocks: ['szotar', () => FOLD.map(f => [f.a])]
};
/* mit vár a függvény zárójelében: ezek kerülnek előre, és a nyitó zárójel után maguktól felugranak */
const ITT = {
  irany: v => Object.keys(ALLANDO).filter(n => v(ALLANDO[n])),
  noveny: v => NEVTER.Entities[1]().filter(([n, k]) => v(k) && NOVENY_A.has(n)).map(([n]) => 'Entities.' + n),
  targy: (v, f) => f === 'use_item' ? [['Water', 'viz'], ['Fertilizer', 'tragya'], ['Weird_Substance', 'labirintus']].filter(([, k]) => v(k)).map(([n]) => 'Items.' + n) : Object.values(TARGY).map(d => 'Items.' + d.a),
  feloldas: v => FOLD.map(f => 'Unlocks.' + f.a)
};
const NOVENY_A = new Set(Object.values(NOVENY).map(d => d.a));
/* a kurzort körülvevő, még nyitott függvényhívás neve a sorban */
function hivas(sor) { let m = 0; for (let i = sor.length - 1; i >= 0; i--) { const c = sor[i]; if (c === ')') m++; else if (c === '(') { if (m) m--; else { const n = /([A-Za-z_]\w*)\s*$/.exec(sor.slice(0, i)); return n ? n[1] : null; } } } return null; }
const METODUS = { lista: [['append', 'x'], ['pop', ''], ['insert', 'i, x'], ['remove', 'x'], ['index', 'x'], ['sort', ''], ['reverse', ''], ['clear', '']], szotar: [['keys', ''], ['values', ''], ['get', 'kulcs']] };
/* kész szerkezetek: a | a kurzor helye */
const MINTA = [['while True:', 'while True:', 'ciklus'], ['for i in range', 'for i in range(|):', 'ciklus']];
const NEV = /[A-Za-z_À-ɏ][\wÀ-ɏ]*/g;

/* megjegyzésben vagy idézőjelben áll-e a sor vége */
function szovegben(sor) { let q = ''; for (const c of sor) { if (q) { if (c === q) q = ''; } else if (c === '#') return true; else if (c === '"' || c === "'") q = c; } return !!q; }
const tisztit = t => t.replace(/#[^\n]*|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?/g, m => ' '.repeat(m.length));
function defek(kod) { const ki = []; for (const m of tisztit(kod).matchAll(new RegExp(`\\bdef\\s+(${NEV.source})\\s*\\(([^)\\n]*)\\)`, 'g'))) ki.push([m[1], m[2].trim()]); return ki; }

/* illeszkedés: elöl egyezik (0: betűre, 1: kis-nagybetűtől függetlenül), vagy a betűk sorban megvannak benne (2+) */
function illik(mit, nev) {
  if (!mit) return { p: 0, h: [] };
  const a = mit.toLowerCase(), b = nev.toLowerCase();
  if (b.startsWith(a)) return { p: nev.startsWith(mit) ? 0 : 1, h: [...a].map((_, i) => i) };
  if (a[0] !== b[0]) return null;
  const h = []; let j = 0;
  for (let i = 0; i < a.length; i++) { const szo = b.indexOf('_' + a[i], Math.max(0, j - 1)); j = i && szo >= 0 ? szo + 1 : b.indexOf(a[i], j); if (j < 0) return null; h.push(j++); }
  return { p: 2 + (h[h.length - 1] - a.length) / 100, h };
}

/* t: a kód, kur: kurzor, kor: { szint(id), fajlok: [{n, kod}], akt }, mind: Ctrl+Szóköz (üres előtagra is ajánl) → { tol, lista } vagy null */
export function javaslatok(t, kur, kor, mind = false) {
  const sk = t.lastIndexOf('\n', kur - 1) + 1, sor = t.slice(sk, kur);
  if (szovegben(sor)) return null;
  const m = new RegExp(`(?:(${NEV.source})\\s*\\.\\s*)?(${NEV.source})?$`).exec(sor), obj = m[1], elo = m[2] || '', eleje = sor.slice(0, sor.length - elo.length);
  const van = k => !k || (Array.isArray(k) ? k.some(x => kor.szint(x)) : kor.szint(k) > 0);
  const masok = kor.fajlok.filter((_, i) => i !== kor.akt), zarojel = t[kur] === '(';
  const fn = (n, p, d) => ({ c: n, t: 'f', d: d || `(${p})`, be: zarojel ? n : n + '()', kur: zarojel ? n.length : n.length + (p ? 1 : 2) });
  let jel = [], elore = [];
  if (obj) {
    if (/\d$/.test(sor.slice(0, m.index))) return null;
    const f = masok.find(x => x.n === obj);
    if (NEVTER[obj]) { if (van(NEVTER[obj][0])) jel = NEVTER[obj][1]().filter(([, k]) => van(k)).map(([n]) => ({ c: n, t: 'c', be: n })); }
    else if (f) jel = defek(f.kod).map(([n, p]) => fn(n, p));
    else { if (van('lista')) jel.push(...METODUS.lista.map(([n, p]) => fn(n, p))); if (van('szotar')) jel.push(...METODUS.szotar.map(([n, p]) => fn(n, p))); }
  } else {
    const hv = hivas(eleje), tipus = hv && FUGGVENY[hv] && van(FUGGVENY[hv][1]) && ITT[FUGGVENY[hv][0]] ? FUGGVENY[hv][0] : null;
    if (tipus && (elo || /[(,]\s*$/.test(eleje))) elore = ITT[tipus](van, hv).map(n => ({ c: n, t: 'c', be: n, elore: 1 }));
    if (!elo && !mind && !elore.length) return null;
    if (!elo && !mind) { return { tol: kur, lista: elore.map(j => ({ ...j, h: [] })) }; }
    if (/[\d.]$/.test(eleje) || /\b(def|for|global)\s+$/.test(eleje)) return null;
    if (/\b(import|from)\s+$/.test(eleje)) jel = masok.map(f => ({ c: f.n, t: 'm', be: f.n }));
    else {
      const tiszta = tisztit(t), sajat = new Map();
      for (const [n, p] of defek(t)) sajat.set(n, fn(n, p));
      for (const im of tiszta.matchAll(new RegExp(`\\bfrom\\s+(${NEV.source})\\s+import`, 'g'))) { const f = masok.find(x => x.n === im[1]); if (f) for (const [n, p] of defek(f.kod)) if (!sajat.has(n)) sajat.set(n, fn(n, p)); }
      for (const im of tiszta.matchAll(new RegExp(`(?:^|\\n)\\s*import\\s+(${NEV.source})`, 'g'))) if (masok.some(x => x.n === im[1])) sajat.set(im[1], { c: im[1], t: 'm', be: im[1] + '.' });
      for (const v of tiszta.matchAll(NEV)) { const n = v[0]; if (v.index + n.length === kur && v.index === kur - elo.length) continue; if (tiszta[v.index - 1] === '.' || n in KULCSSZO || n in FUGGVENY || n in ALLANDO || n in NEVTER || sajat.has(n)) continue; sajat.set(n, { c: n, t: 'v', be: n }); }
      jel = [...elore, ...sajat.values()];
      for (const n in FUGGVENY) if (van(FUGGVENY[n][1]) && !sajat.has(n)) jel.push(fn(n, FUGGVENY[n][0]));
      for (const n in ALLANDO) if (van(ALLANDO[n])) jel.push({ c: n, t: 'c', be: n });
      for (const n in NEVTER) if (van(NEVTER[n][0])) jel.push({ c: n, t: 'c', be: n + '.' });
      for (const n in KULCSSZO) if (van(KULCSSZO[n])) jel.push({ c: n, t: 'k', be: n });
      for (const [c, be, k] of MINTA) if (van(k)) jel.push({ c, t: 's', be: be.replace('|', ''), kur: be.includes('|') ? be.indexOf('|') : be.length });
    }
    // amit már végigírt, és nincs mit hozzátenni, arra nem ugrik fel semmi (az Enter maradjon sortörés)
    if (!mind && jel.some(j => j.c === elo && j.be === elo)) return null;
  }
  const lista = [];
  for (const j of jel) {
    let i = illik(elo, j.c); const pont = j.c.indexOf('.') + 1;
    if (!i && j.elore && pont) { i = illik(elo, j.c.slice(pont)); if (i) i.h = i.h.map(x => x + pont); }
    if (i) lista.push({ ...j, h: i.h, p: j.elore ? i.p - 3 : i.p });
  }
  if (!lista.length) return null;
  if (elo) lista.sort((a, b) => a.p - b.p || (a.t === 's') - (b.t === 's') || a.c.length - b.c.length || (a.c < b.c ? -1 : 1));
  return { tol: kur - elo.length, lista: lista.slice(0, 40) };
}
