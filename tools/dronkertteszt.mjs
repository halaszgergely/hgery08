// HGWS Drónkert – az értelmező (nyelv.js), a kert (vilag.js) és az oktató példaprogramjainak tesztje böngésző nélkül.
// Futtatás: node tools/dronkertteszt.mjs
import { Gep, alapok, Hiba } from '../jatekok/dronkert/nyelv.js';
import { Vilag } from '../jatekok/dronkert/vilag.js';
import { OKTATO, FOLD } from '../jatekok/dronkert/adat.js';
import { formaz } from '../jatekok/dronkert/formaz.js';
import { javaslatok, FUGGVENY, KULCSSZO, ALLANDO } from '../jatekok/dronkert/kieg.js';
let rossz = 0;
const ures = () => ({ sz: 1, p: null, g: 0, w: 0, e: 0, sz2: 0, tr: 0 }), kert = n => { const w = new Vilag(); w.s.n = n; w.s.m = Array.from({ length: n * n }, ures); for (const f of FOLD) if (f.id !== 'arany') w.s.f[f.id] = 1; return w; };
const var_ = (nev, kap, vart) => { if (kap !== vart) rossz++; console.log(`${kap === vart ? '✓' : '✗'} ${nev}: ${kap}`); };
function fut(src, max = 1e6) { const ki = []; try { const g = new Gep(src, alapok(s => ki.push(s))); let n = 0; while (!g.lep(1000) && n++ < max) ; } catch (e) { ki.push('HIBA ' + (e.sor || '?') + ': ' + e.message); if (!(e instanceof Hiba)) ki.push(e.stack); } return ki.join('|'); }
const T = [
 ['kiir(1+2*3, 7//2, 7%3, 2**10, -3%5, 1/4)', '7 3 1 1024 2 0.25'],
 ['x = 0\nwhile x < 5:\n    x += 1\n    if x == 3:\n        continue\n    kiir(x)\n', '1|2|4|5'],
 ['def fib(n):\n    if n < 2:\n        return n\n    return fib(n-1) + fib(n-2)\nkiir(fib(15))', '610'],
 ['l = [3,1,2]\nl.append(9)\nl.sort()\nkiir(l, len(l), l[-1], 2 in l, 5 not in l)\nfor i in range(3):\n    l[i] *= 2\nkiir(l)', '[1, 2, 3, 9] 4 9 True True|[2, 4, 6, 9]'],
 ['d = {"a": 1}\nd["b"] = 2\nfor k in d:\n    kiir(k, d[k])\nkiir(d.get("c", 7))', 'a 1|b 2|7'],
 ['n = 0\ndef no():\n    global n\n    n += 1\nno()\nno()\nkiir(n)', '2'],
 ['for i in range(10):\n    if i == 2: break\n    kiir(i)\nkiir("vege", not 0, 1 and 2, 0 or "x", None)', '0|1|vege True 2 x None'],
 ['x = [1,\n  2,\n  3]\nkiir(x) # megj', '[1, 2, 3]'],
 ['kiir(y)', 'HIBA 1: Nincs ilyen név: y'],
 ['if True:\nkiir(1)', 'HIBA 2: Itt behúzott blokk kellene, nem „kiir”.'],
 ['x = 1 +', 'HIBA 1: A sor túl korán ért véget.'],
 ['def f():\n    return f()\nf()', 'HIBA 2: Túl mély rekurzió (150 szint).'],
 ['a = [1]\nkiir(a[3])', 'HIBA 2: A(z) 3. index kívül esik a listán (hossza 1).'],
 ['kiir(1/0)', 'HIBA 1: Nullával nem lehet osztani.'],
 ['kiir("a" + 1)', 'HIBA 1: A(z) + művelet nem értelmezhető: szöveg és szám.'],
 ['def f(a, b):\n    return a * b\nkiir(f(2, 3), f(2))', 'HIBA 3: A(z) f() 2 paramétert vár, 1 érkezett.'],
 ['x = 5\nif x > 3 and x < 10:\n    kiir("ok")\nelif x == 0:\n    kiir("0")\nelse:\n    kiir("no")', 'ok'],
];
for (const [s, v] of T) { const r = fut(s); if (r !== v) { rossz++; console.log('ELTÉR:\n' + s + '\n  kapott: ' + r + '\n  várt:   ' + v); } }
// végtelen ciklus nem fagyaszt: 50 lépés után is fut
{ const g = new Gep('while True:\n    pass', alapok(() => {})); let v = false; for (let i = 0; i < 50; i++) v = g.lep(500); if (v !== false) rossz++; console.log((v === false ? '✓' : '✗') + ' a végtelen ciklus nem fagyaszt'); }
console.log(rossz ? rossz + ' eltérés az értelmezőben' : '✓ értelmező');

// a kert szabályai
{ const w = kert(3); for (const m of w.s.m) { m.p = 'Tok'; m.g = 1; } w.dr[0] = { x: 1, y: 1 }; w.arat(); var_('3×3 óriástök → 27 tök', w.s.k.Tok, 27);
  for (const m of w.s.m) { m.p = 'Kaktusz'; m.g = 1; } w.s.m.forEach((m, i) => m.sz2 = (i % 3) + Math.floor(i / 3)); w.arat(); var_('rendezett 9 kaktusz → 81', w.s.k.Kaktusz, 81);
  for (const m of w.s.m) { m.p = 'Kaktusz'; m.g = 1; m.sz2 = 5; } w.s.m[4].sz2 = 9; w.dr[0] = { x: 0, y: 0 }; w.arat(); var_('rendezetlen kaktusz → +1', w.s.k.Kaktusz, 82); }
{ const w = kert(4); w.s.k.Fura = 10; w.itt().p = 'Bokor'; w.itt().g = 1; var_('labirintus nő a bokorból', w.labirintus(), true);
  // minden mező elérhető (körmentes, összefüggő): szélességi bejárás az átjárókon
  const n = 4, lat = new Set([0]), sor = [[0, 0]]; while (sor.length) { const [x, y] = sor.pop(); for (const [ir, ax, ay] of [['Eszak', 0, 1], ['Kelet', 1, 0], ['Del', 0, -1], ['Nyugat', -1, 0]]) if (w.nyitva({ x, y }, ir) && !lat.has((y + ay) * n + x + ax)) { lat.add((y + ay) * n + x + ax); sor.push([x + ax, y + ay]); } }
  var_('a labirintus minden mezője elérhető', lat.size, 16); w.dr[0] = { x: w.s.lab.kx, y: w.s.lab.ky }; w.arat(); var_('kincs → 16 arany', w.s.k.Arany, 16); }
{ const w = new Vilag({ n: 3, m: Array.from({ length: 9 }, () => ({ sz: 0, p: null, g: 0, w: 0, e: 0, sz2: 0 })), dx: 0, dy: 0, k: { Szena: 5 }, f: { bokor: 1 }, ido: 100, akc: 0, kesz: null });
  var_('régi mentés: megmarad a 3×3-as kert', w.s.n + '/' + w.szint('bovites') + '/' + w.szint('ciklus'), '3/1/1'); }
// az oktató minden példaprogramja lefut, és eléri a lecke célját
OKTATO.forEach((l, i) => { if (!l.kod) return;
  const v = new Vilag(null, (() => { let a = 11 + i; return () => (a = (a * 16807) % 2147483647) / 2147483647; })());
  // minden feloldva a lecke előtti állapotig + bőséges készlet
  for (const f of FOLD) if (f.id !== 'arany') v.s.f[f.id] = f.id === 'bovites' ? (i < 3 ? 0 : i < 11 ? 1 : i < 14 ? 3 : 2) : f.id === 'sebesseg' ? 4 : f.szint.length;
  const n = [1, 3, 4, 5, 6, 8, 10][v.s.f.bovites]; v.s.n = n; v.s.m = Array.from({ length: n * n }, () => ({ sz: 0, p: null, g: 0, w: 0, e: 0, sz2: 0, tr: 0 }));
  for (const t in v.s.k) v.s.k[t] = 5000; v.s.k.Viz = 30; v.s.k.Tragya = 20;
  if (i === 9 || i === 10) { // a részletpéldákhoz bejáró keret
    l = { ...l, kod: l.kod + '\nwhile True:\n    for i in range(get_world_size()):\n        for j in range(get_world_size()):\n            if get_ground_type() == Grounds.Grassland and get_pos_x() > 0:\n                till()\n            mezo()\n            move(North)\n        move(East)\n' }; }
  let g, hiba = null, kesz = false, t = 0; try { g = new Gep(l.kod, v.beepitett(() => {}, () => g), null, { szalVege: id => v.dronVege(id) }); } catch (e) { hiba = e; }
  const cel = i === 0 ? (w => g.vege) : i === 9 ? (w => w.s.m.some(m => m.w > 0.2)) : i === 10 ? (w => w.s.k.Fa > 5100) : i <= 8 ? (w => w.s.st.arat >= (i ? 12 : 1)) : l.ok;
  for (; !hiba && t < 30 * 600 && !kesz; t++) { v.lep(1 / 30); try { g.lep(v.sebesseg() / 30); } catch (e) { hiba = e; } v.esem.length = 0; if (cel(v)) kesz = true; if (g.vege && i > 0) break; }
  if (hiba || !kesz) rossz++;
  console.log(`${hiba || !kesz ? '✗' : '✓'} ${i + 1}. ${l.c}${hiba ? ' – HIBA ' + hiba.sor + '. sor: ' + hiba.message : kesz ? ' – ' + Math.round(t / 30) + ' mp' : ' – nem érte el a célt (' + JSON.stringify(v.s.st) + ')'}`);
});

/* kódkiegészítés */
{
  const mind = { szint: () => 1, fajlok: [{ n: 'main', kod: '' }, { n: 'seged', kod: 'def sor_arat(n):\n    pass\n' }], akt: 0 }, semmi = { ...mind, szint: () => 0 };
  const j = (s, k = mind) => { const r = javaslatok(s.replace('|', ''), s.indexOf('|'), k); return r ? r.lista.map(x => x.c).join(',') : ''; };
  const esetek = [['har|', 'harvest'], ['gpx|', 'get_pos_x'], ['Entities.C|', 'Cactus,Carrot'], ['mo|', '', semmi], ['wh|', '', semmi], ['# har|', ''], ['print("har|', ''], ['def ha|', ''],
    ['szamlalo = 1\nsz|', 'szamlalo'], ['seged.|', 'sor_arat'], ['import s|', 'seged'], ['x = 1\nx|', ''], ['if|', ''], ['move(|', 'North,East,South,West'], ['plant(ca|', 'Entities.Cactus,Entities.Carrot,can_move,can_harvest'],
    ['use_item(|', 'Items.Water,Items.Fertilizer,Items.Weird_Substance'], ['print(|', ''], ['a.ap|', 'append']];
  let jo = 0; for (const [be, ki, k] of esetek) { if (j(be, k) === ki) jo++; else { rossz++; console.log(`✗ kiegészítés: ${be} → ${j(be, k)} (várt: ${ki})`); } }
  const ids = new Set(FOLD.map(f => f.id)), w = new Vilag(null).beepitett(() => {});
  for (const n in FUGGVENY) { if (!w[n]) { rossz++; console.log('✗ kiegészítés: nincs ilyen függvény: ' + n); } for (const k of [].concat(FUGGVENY[n][1] || [])) if (!ids.has(k)) { rossz++; console.log('✗ kiegészítés: rossz feloldás: ' + n); } }
  for (const o of [KULCSSZO, ALLANDO]) for (const n in o) if (o[n] && !ids.has(o[n])) { rossz++; console.log('✗ kiegészítés: rossz feloldás: ' + n); }
  console.log(`✓ kódkiegészítés – ${jo}/${esetek.length} eset`);
}

/* kódformázó */
{
  const esetek = [['x=5\ny = -x+ 3*( 2 -1)\n', 'x = 5\ny = -x + 3 * (2 - 1)\n'], ['d={ "a":1,\'b\' :[ -1,2]}', 'd = {"a": 1, \'b\': [-1, 2]}\n'],
    ['def  f( a,b ):\n  #m\n  if a>=b and not(a==b) :\n      return a**2//3   #v\n  else:\n\treturn l[ 0 ]', 'def f(a, b):\n    # m\n    if a >= b and not (a == b):\n        return a ** 2 // 3  # v\n    else:\n        return l[0]\n'],
    ['\n\nwhile True :\n  harvest( )\n\n\n\n  move(North)\n\n\n', 'while True:\n    harvest()\n\n    move(North)\n'], ['x = (1\n', 'x = (1\n'], ['if x:\n      a()\n   b()\n', 'if x:\n      a()\n   b()\n'], ['print("a  b",x ,- y)', 'print("a  b", x, -y)\n']];
  let jo = 0; for (const [be, ki] of esetek) { const k = formaz(be); if (k === ki && formaz(k) === k) jo++; else { rossz++; console.log(`✗ formázó: ${JSON.stringify(be)} → ${JSON.stringify(k)}`); } }
  for (const l of OKTATO) if (l.kod && formaz(l.kod) !== l.kod) { rossz++; console.log('✗ formázó: az oktató példája nem formázott: ' + l.c); }
  console.log(`✓ kódformázó – ${jo}/${esetek.length} eset`);
}

console.log(rossz ? rossz + ' hiba' : '✓ minden rendben'); process.exit(rossz ? 1 : 0);
