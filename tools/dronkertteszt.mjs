// HGWS Drónkert – az értelmező (nyelv.js) és a kert (vilag.js) tesztje böngésző nélkül.  Futtatás: node tools/dronkertteszt.mjs
import { Gep, alapok, Hiba } from '../jatekok/dronkert/nyelv.js';
import { Vilag } from '../jatekok/dronkert/vilag.js';
let rossz = 0;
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
// tök-négyzet és kaktusz-rendezés közvetlenül
{ const w = new Vilag(); w.s.f = { tok: 1, repa: 1, kaktusz: 1 }; for (const m of w.s.m) { m.sz = 1; m.p = 'Tok'; m.g = 1; } w.s.dx = 1; w.s.dy = 1; w.arat(); if (w.s.k.Tok !== 27) rossz++; console.log('3×3 tök → 27:', w.s.k.Tok);
  for (const m of w.s.m) { m.p = 'Kaktusz'; m.g = 1; } w.s.m.forEach((m, i) => m.sz2 = (i % 3) + Math.floor(i / 3)); w.arat(); if (w.s.k.Kaktusz !== 81) rossz++; console.log('rendezett 9 kaktusz → 81:', w.s.k.Kaktusz);
  for (const m of w.s.m) { m.p = 'Kaktusz'; m.g = 1; m.sz2 = 5; } w.s.m[4].sz2 = 9; w.s.dx = 0; w.s.dy = 0; w.arat(); if (w.s.k.Kaktusz !== 82) rossz++; console.log('rendezetlen → +1:', w.s.k.Kaktusz); }
// egy kezdőprogram füvet arat
{ const w = new Vilag(), g = new Gep('while True:\n    if erett():\n        arat()\n    lep(Eszak)\n', w.beepitett(() => {})); for (let i = 0; i < 1800; i++) { w.lep(1 / 30); g.lep(w.sebesseg() / 30); } if (w.s.k.Szena < 5) rossz++; console.log('egy perc fűaratás:', w.s.k.Szena, 'széna'); }
console.log(rossz ? rossz + ' hiba' : '✓ minden rendben'); process.exit(rossz ? 1 : 0);
