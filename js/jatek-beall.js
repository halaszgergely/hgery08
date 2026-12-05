/* HGWS Arcade – a játékok admin-beállításai (Kezelés → Játékok).
   Az alapértékek az arcade-manifest.js-ben vannak; a meta/jatekok dokumentum ezeket írja felül játékonként:
     meta/jatekok = { j: { <játék-id>: { lathato, kat, zs, zart, statusz, kiemelt } }, at, by }
       lathato – 'arcade' | 'unlisted' | 'rejtett' (rejtett: sehol nincs a listákban, és csak admin indíthatja)
       kat     – kategória kulcsa (KATEGORIAK)
       zs      – true/false: ZeroSites-jelvény
       zart    – true/false: csak a béta-tesztelők látják
       statusz – a kártya jelvénye; az 'uj' és a 'frissitve' egy hétig él (tol: 'ÉÉÉÉ-HH-NN', amikor beállították) ('uj' | 'frissitve' | 'online' | 'beta' | 'closedbeta' | 'demo' | '')
       kiemelt – 0 | 1 | 2
   Csak az alaptól eltérő mezők kerülnek a dokumentumba, így a manifest későbbi módosításai is érvényesek maradnak. */
import { JATEKOK } from './arcade-manifest.js?v=202612051556';

export const MEZOK = ['lathato', 'kat', 'zs', 'zart', 'statusz', 'kiemelt'];
const ALAP = new Map(JATEKOK.map(g => [g.id, { lathato: g.unl ? 'unlisted' : 'arcade', kat: g.kat || '', zs: g.keszito === 'zerosites', zart: !!g.zart, statusz: g.statusz || '', kiemelt: g.kiemelt || 0, keszito: g.keszito || '' }]));
// az 'uj' és a 'frissitve' jelvény egy hétig él: a kezdete a felülírás tol mezője (amikor az adminban beállították), különben a hozzaadva dátum
export const IDEIGLENES = new Set(['uj', 'frissitve']);
const HET = 7 * 864e5;
export const lejar = (statusz, tol) => IDEIGLENES.has(statusz) && tol ? Date.parse(tol) + HET : 0;
const elo = (statusz, tol) => { const l = lejar(statusz, tol); return !l || Date.now() < l; };
const DATUM = new Map(JATEKOK.map(x => [x.id, x.hozzaadva || '']));
let FEL = {};
const hallgatok = new Set();

export const alap = id => ALAP.get(id);
export const felulirasok = () => FEL;
// a tényleges beállítás: a lejárt ideiglenes jelvény helyett üres; tol: a jelvény kezdete
export function ertek(id) {
  const v = { ...ALAP.get(id), ...(FEL[id] || {}) };
  v.tol = IDEIGLENES.has(v.statusz) ? (v.tol || DATUM.get(id) || '') : '';
  if (!elo(v.statusz, v.tol)) { v.statusz = ''; v.tol = ''; }
  return v;
}
export const figyel = fn => { hallgatok.add(fn); return () => hallgatok.delete(fn); };
export const rejtett = id => (FEL[id] || {}).lathato === 'rejtett';

// a felülírások ráírása a JATEKOK objektumaira (a listaoldal és a böngésző ezeket olvassa)
export function alkalmaz(j) {
  FEL = j && typeof j === 'object' ? j : {};
  for (const g of JATEKOK) {
    const a = ALAP.get(g.id), v = ertek(g.id);
    g.unl = v.lathato === 'unlisted';
    g.rejtett = v.lathato === 'rejtett';
    g.kat = v.kat || a.kat;
    g.keszito = v.zs ? 'zerosites' : (a.keszito === 'zerosites' ? '' : a.keszito);
    g.zart = !!v.zart;
    g.statusz = v.statusz || '';
    g.kiemelt = +v.kiemelt || 0;
  }
  hallgatok.forEach(fn => { try { fn(); } catch (e) { console.warn(e); } });
}

// egy játék beállításából az alaptól eltérő rész (ez kerül a dokumentumba); üres objektum: minden az alap szerint
export function elteres(id, v) {
  const a = ALAP.get(id), o = {};
  for (const k of MEZOK) if (k in v && v[k] !== a[k]) o[k] = v[k];
  // az adminban (újra) beállított ideiglenes jelvény a saját kezdetével kerül el, akkor is, ha az alap is ugyanez
  if (IDEIGLENES.has(v.statusz) && v.tol && v.tol !== DATUM.get(id)) { o.statusz = v.statusz; o.tol = v.tol; }
  return o;
}
