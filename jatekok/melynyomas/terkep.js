/* DEEP PRESSURE – a hadjárat térképe: állomások hálója, a köztük vezető járatok, küldetésajánlatok, hajófejlesztések.
   A térkép a mentésben csak maggal és a jelenlegi hellyel szerepel; maga a háló a magból mindig ugyanúgy épül fel. */
const mkRnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export const TIPUS = {
  orhely: { n: 'Outpost', jel: 'O', ar: 1.1, fejl: ['szivattyu', 'lampa'], kuld: ['szallit', 'roncs', 'raj', 'jelado'] },
  banya: { n: 'Mining Colony', jel: 'M', ar: 1, fejl: ['test', 'szivattyu', 'hajtomu'], kuld: ['asvany', 'asvany', 'szallit', 'jelado'] },
  kutato: { n: 'Research Station', jel: 'R', ar: 1, fejl: ['szonar', 'reaktor', 'akku', 'lampa'], kuld: ['roncs', 'roncs', 'asvany', 'jelado'] },
  katonai: { n: 'Military Base', jel: 'B', ar: .85, fejl: ['loveg', 'test', 'hajtomu'], kuld: ['vadasz', 'vadasz', 'raj', 'raj'] },
  lakohely: { n: 'Habitat', jel: 'H', ar: .9, fejl: ['test', 'szivattyu', 'hajtomu', 'akku', 'reaktor', 'loveg', 'szonar', 'lampa'], kuld: ['szallit', 'szallit', 'vadasz', 'roncs'] }
};
export const FEJL = {
  test: { n: 'Hull Plating', l: '+60 m crush depth, smaller breaches' }, szivattyu: { n: 'Pump Array', l: 'faster bilge and ballast pumps' }, hajtomu: { n: 'Engine Tuning', l: '+15% thrust' }, akku: { n: 'Battery Bank', l: '+50% capacity' },
  reaktor: { n: 'Fuel Efficiency', l: 'rods last 20% longer' }, loveg: { n: 'Gun Loader', l: '+30% fire rate' }, szonar: { n: 'Sonar Amplifier', l: '+40 m range' }, lampa: { n: 'Searchlights', l: '+30% beam range' }
};
export const FEJL_AR = [350, 700, 1200];
export const KULD = {   // küldetésfajták: cím, alapdíj
  szallit: { n: 'Cargo', dij: 220 }, roncs: { n: 'Salvage', dij: 380 }, vadasz: { n: 'Hunt', dij: 430 }, raj: { n: 'Cull', dij: 300 }, asvany: { n: 'Survey', dij: 360 }, jelado: { n: 'Repair', dij: 340 }
};
export const KULD_MAX = 2;
const ELO = ['Bracken', 'Corvin', 'Thren', 'Vey', 'Ash', 'Cinder', 'Hollow', 'Kelp', 'Mourn', 'Pale', 'Rime', 'Salt', 'Tarn', 'Umber', 'Wick', 'Gloam', 'Brine', 'Drift', 'Sable', 'Fathom', 'Lantern', 'Morrow'];
const UTO = { orhely: ['Gate', 'Post', 'Watch', 'Hold'], banya: ['Dig', 'Shaft', 'Lode', 'Quarry'], kutato: ['Lab', 'Array', 'Station'], katonai: ['Bastion', 'Garrison', 'Redoubt'], lakohely: ['Haven', 'Dome', 'Reach', 'Shoal'] };
const RAKOMANY = ['reactor parts', 'medical supplies', 'pump seals', 'kelp flour', 'drill heads', 'sealed mail'];

export function terkepEpit(seed) {
  const R = mkRnd((seed % 2147483000) + 17), OSZ = 8, SOR = [1, 2, 3, 3, 3, 3, 2, 1], MELY = [80, 140, 200, 260, 320, 380, 440, 520], cs = [], el = [], nev = ELO.slice();
  for (let i = nev.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [nev[i], nev[j]] = [nev[j], nev[i]]; }
  for (let o = 0; o < OSZ; o++) for (let k = 0; k < SOR[o]; k++) { const s = SOR[o] === 1 ? .5 : k / (SOR[o] - 1), id = cs.length, r = R(), tip = o === 0 ? 'orhely' : o === OSZ - 1 ? 'lakohely' : r < .26 ? 'orhely' : r < .5 ? 'banya' : r < .7 ? 'kutato' : r < .88 ? 'katonai' : 'lakohely', u = UTO[tip];
    cs.push({ id, o, s, x: 70 + o * 123 + (SOR[o] === 1 ? 0 : (R() - .5) * 56), y: 78 + s * 290 + (SOR[o] === 1 ? 0 : (R() - .5) * 46), m: MELY[o] + (o && o < OSZ - 1 ? Math.round((R() - .5) * 30) : 0), tip, n: o === 0 ? 'Harrow Gate' : o === OSZ - 1 ? 'Marrow Deep' : nev[id % nev.length] + ' ' + u[Math.floor(R() * u.length)] }); }
  const ad = (a, b) => { if (a !== b && !el.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))) el.push({ a, b, seed: 1000 + Math.floor(R() * 1e6), hossz: Math.round(540 + (cs[a].o + cs[b].o) / 2 * 42 + R() * 90) }); };
  const oszlop = o => cs.filter(c => c.o === o), kozel = (c, L) => L.reduce((b, d) => Math.abs(d.s - c.s) < Math.abs(b.s - c.s) ? d : b, L[0]);
  for (let o = 0; o < OSZ - 1; o++) { const A = oszlop(o), B = oszlop(o + 1); for (const a of A) ad(a.id, kozel(a, B).id); for (const b of B) ad(kozel(b, A).id, b.id); for (const a of A) for (const b of B) if (Math.abs(a.s - b.s) <= .55 && R() < .3) ad(a.id, b.id); }
  for (let o = 1; o < OSZ - 1; o++) { const A = oszlop(o); for (let k = 0; k + 1 < A.length; k++) if (R() < .4) ad(A[k].id, A[k + 1].id); }
  return { cs, el, veg: cs.length - 1 };
}
export const szomszedok = (T, id) => T.el.filter(e => e.a === id || e.b === id).map(e => ({ el: e, cs: T.cs[e.a === id ? e.b : e.a] }));
const nehezseg = (a, b) => Math.max(a.o, b.o) + (a.o === b.o ? .5 : 0);

/* egy út pályaleírása: a mélyebb állomás felé lejt; ha a cél a sekélyebb, a pálya tükrözve épül (a hajó mindig jobbra halad) */
export function jaratKeszit(A, igId) {
  const T = terkepEpit(A.terkep.seed), a = T.cs[A.terkep.hely], b = T.cs[igId], e = T.el.find(e => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id)); if (!e) return null;
  const d = nehezseg(a, b), R = mkRnd(e.seed + (A.jaratok || 0) * 7919 + 3), kul = Math.abs(b.m - a.m), n = 1 + Math.round(d * .6), keszlet = d < 1.5 ? ['fogas', 'fogas'] : d < 2 ? ['fogas', 'fogas', 'angolna'] : d < 4 ? ['fogas', 'angolna', 'harcsa'] : ['fogas', 'angolna', 'harcsa', 'angolna', 'fogas', 'harcsa'], leny = [];
  for (let i = 0; i < n; i++) leny.push([keszlet[Math.floor(R() * keszlet.length)], clamp((i + 1) / (n + 1) + (R() - .5) * .08, .12, .92)]);
  return { tolId: a.id, igId: b.id, tol: a.n, ig: b.n, melyseg: Math.min(a.m, b.m) - 50, hossz: e.hossz, esel: Math.max(0, (kul / .85 - 10) / 2), tukor: b.m < a.m, seed: e.seed, leny, dij: Math.round((80 + d * 30) / 10) * 10, taj: Math.min(3, Math.floor(Math.max(a.o, b.o) / 2)), nehez: d, mely: [Math.min(a.m, b.m), Math.max(a.m, b.m)] };
}
/* az induló állomás ajánlatai egy adott útra; látogatásonként mások */
export function ajanlatok(A, igId) {
  const T = terkepEpit(A.terkep.seed), a = T.cs[A.terkep.hely], b = T.cs[igId], e = T.el.find(e => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id)); if (!e) return [];
  const R = mkRnd(e.seed + (A.jaratok || 0) * 104729 + a.id * 31 + 7), d = nehezseg(a, b), lista = TIPUS[a.tip].kuld.slice(), ki = [];
  while (ki.length < 3 && lista.length) { const t = lista.splice(Math.floor(R() * lista.length), 1)[0]; if (ki.some(k => k.t === t)) continue; const dij = Math.round(KULD[t].dij * (1 + d * .18) * (.9 + R() * .25) / 10) * 10;
    const cim = t === 'szallit' ? 'Cargo: ' + RAKOMANY[Math.floor(R() * RAKOMANY.length)] + ' to ' + b.n : t === 'roncs' ? 'Salvage: data core of the wreck K-' + String(10 + Math.floor(R() * 80)) : t === 'vadasz' ? 'Hunt: the ironmaw matriarch' : t === 'raj' ? 'Cull: skirr swarms on the route' : t === 'asvany' ? 'Survey: drill 3 mineral samples' : 'Repair: the relay beacon';
    ki.push({ t, cim, dij, ...(t === 'raj' ? { kell: 10 } : t === 'asvany' ? { kell: 3 } : {}) }); }
  return ki;
}
/* az állás kiegészítése: új mezők régi mentésekhez is */
export function kiegeszit(A) {
  if (!A.terkep) { const T = terkepEpit(A.seed || 1), o = Math.min(6, (A.szakasz || 0) * 2), c = T.cs.find(c => c.o === o); A.terkep = { seed: A.seed || 1, hely: c.id, latott: T.cs.filter(d => d.o < o && d.s <= .5).map(d => d.id).concat(c.id) }; }
  A.fejl = { test: 0, szivattyu: 0, hajtomu: 0, akku: 0, reaktor: 0, loveg: 0, szonar: 0, lampa: 0, ...(A.fejl || {}) }; A.kuldetes = A.kuldetes || []; A.jaratok = A.jaratok ?? (A.szakasz || 0);
  if (!A.jarat) { const T = terkepEpit(A.terkep.seed), sz = szomszedok(T, A.terkep.hely).sort((p, q) => q.cs.o - p.cs.o)[0]; A.jarat = jaratKeszit(A, sz.cs.id); }
  return A;
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
