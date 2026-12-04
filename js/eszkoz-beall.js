/* HGWS – Online eszközeink admin-beállításai (Kezelés → Eszközök).
   Az alapértékek az eszkozok/lista.js-ben vannak; a meta/eszkozok dokumentum ezeket írja felül eszközönként:
     meta/eszkozok = { j: { <eszköz-id>: { lathato, statusz, zart, elol } }, at, by }
       lathato – 'lista' | 'unlisted' | 'rejtett'
                 unlisted: nincs az Online eszközeink listában, de linkkel elérhető, és az Unlisted oldalon látszik
                 rejtett: sehol nem látszik, és csak admin nyithatja meg
       statusz – a kártya jelvénye ('' | 'uj' | 'beta' | 'hamarosan')
       zart    – true: csak a béta-tesztelők (és az adminok) látják
       elol    – true: a lista elejére kerül
   Csak az alaptól eltérő mezők kerülnek a dokumentumba (mint a js/jatek-beall.js-nél). */
import { ESZKOZOK } from '../eszkozok/lista.js?v=202612050036';

export const MEZOK = ['lathato', 'statusz', 'zart', 'elol'];
const ALAP = new Map(ESZKOZOK.map(e => [e.id, { lathato: e.unl ? 'unlisted' : 'lista', statusz: e.statusz || '', zart: !!e.zart, elol: !!e.elol }]));
const SORREND = new Map(ESZKOZOK.map((e, i) => [e.id, i]));
let FEL = {};
const hallgatok = new Set();

export const alap = id => ALAP.get(id);
export const felulirasok = () => FEL;
export const ertek = id => ({ ...ALAP.get(id), ...(FEL[id] || {}) });
export const figyel = fn => { hallgatok.add(fn); return () => hallgatok.delete(fn); };

export function alkalmaz(j) {
  FEL = j && typeof j === 'object' ? j : {};
  for (const e of ESZKOZOK) {
    const v = ertek(e.id);
    e.unl = v.lathato === 'unlisted';
    e.rejtett = v.lathato === 'rejtett';
    e.statusz = v.statusz || '';
    e.zart = !!v.zart;
    e.elol = !!v.elol;
  }
  ESZKOZOK.sort((a, b) => (b.elol - a.elol) || (SORREND.get(a.id) - SORREND.get(b.id)));
  hallgatok.forEach(fn => { try { fn(); } catch (err) { console.warn(err); } });
}

export function elteres(id, v) {
  const a = ALAP.get(id), o = {};
  for (const k of MEZOK) if (k in v && v[k] !== a[k]) o[k] = v[k];
  return o;
}
