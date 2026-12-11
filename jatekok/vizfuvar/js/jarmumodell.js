/* a letöltött járműmodellek (modell/jarmu/*.glb) beállításai – tiszta adat, a Node-tesztek is betöltik
   tartaly: [a tartály eleje (z), a felépítmény magassága (y)] a modell koordinátáiban; fest: a fényezés a modellre kerül; geo: 0 = a fizika a saját méreteit tartja */
import { MERET } from './modellmeret.js?v=202612112120';
export const MODELL = {
  trabo: {}, kispolszki: {}, vartburg: { fest: 1 }, lado: {}, niva: {}, szvift: {}, uaz: {}, tranzit: { fest: 1 }, dali: {},
  ife: { tartaly: [-.95, 1.17] }, zul: { tartaly: [-.7, .94] }, krasz: { tartaly: [0, 1.35] }, kamasz: { tartaly: [-1.8, 1.17] }, aranykamasz: { f: 'kamasz', tartaly: [-1.8, 1.17], arany: 1 },
  unimok: { tartaly: [-.7, .97] }, men: { tartaly: [-1, 1.05] }, ikarosz: {}, volvo: {}, daff: {}, teszla: {}, belarusz: {}, brdm: { geo: 0 }, tank: { geo: 0 } };
/* a modell méreteit a járműadatra írja (tengelytáv, nyomtáv, méret), hogy a fizika és a látvány egyezzen */
export function meretAlkalmaz(lista) {
  for (const J of lista) { const M = MODELL[J.id], m = M && MERET[M.f || J.id]; if (!m) continue; J.modell = { ...M, f: M.f || J.id, m };
    if (M.geo !== 0 && m.tengelyek && m.tengelyek.length >= 2) { const t = m.tengelyek, hatso = t.length > 2 ? (t[1] + t[2]) / 2 : t[1]; J.tengelytav = +(hatso - t[0]).toFixed(3); if (t.length > 2) J.tandem = +(t[2] - t[1]).toFixed(3); else delete J.tandem; if (m.nyomtav) J.nyomtav = m.nyomtav; J.meret = [+(m.szel * .96).toFixed(3), m.mag, m.hossz]; }
    if (!M.fest && !M.arany && J.szinek && J.szinek.length > 1) J.szinek = J.szinek.slice(0, 1); } }
