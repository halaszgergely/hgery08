/* a letöltött járműmodellek (modell/jarmu/*.glb) beállításai – tiszta adat, a Node-tesztek is betöltik
   tartaly: [a tartály eleje (z), a felépítmény magassága (y)] a modell koordinátáiban; fest: a fényezés a modellre kerül; geo: 0 = a fizika a saját méreteit tartja */
import { MERET } from './modellmeret.js?v=202612121122';
export const MODELL = {
  trabo: {}, kispolszki: {}, vartburg: { fest: 1 }, lado: {}, niva: {}, szvift: {}, uaz: {}, tranzit: { fest: 1 }, dali: {},
  ife: { tartaly: [-.95, 1.17] }, zul: { tartaly: [-.7, .94] }, krasz: { tartaly: [0, 1.35] }, kamasz: { tartaly: [-1.8, 1.17] }, aranykamasz: { f: 'kamasz', tartaly: [-1.8, 1.17], arany: 1 },
  unimok: { tartaly: [-.7, .97] }, men: { tartaly: [-1, 1.05] }, ikarosz: {}, volvo: {}, daff: {}, teszla: { szem: [0, 2.75, -1.75], kozep: 1 }, belarusz: {}, brdm: { geo: 0, szem: [-.39, 2.99, -.3] }, tank: { geo: 0, szem: [-.3, 3.17, .16] } };
/* fülkestílus járművenként (a fülke.js-hez) */
export const FULKE = { trabo: 'retro', kispolszki: 'retro', vartburg: 'retro', lado: 'retro', niva: 'retro', uaz: 'retro', skodo: 'retro', barkasz: 'retro', szvift: 'modern', asztra: 'modern', tranzit: 'modern', dali: 'modern', efurgon: 'modern', men: 'modern', volvo: 'modern', daff: 'modern', szkania: 'modern', teszla: 'modern', fendo: 'modern', robor: 'teher', ife: 'teher', zul: 'teher', krasz: 'teher', kamasz: 'teher', aranykamasz: 'teher', unimok: 'teher', csepol: 'teher', rabca: 'teher', ikarosz: 'teher', belarusz: 'teher', tank: 'harci', brdm: 'harci' };
/* a vezető szeme a modellben: kézi beállítás, vagy a tetővonalból számolt hely (teherautón legfeljebb 2,7 m, buszon 2,3 m magasan) */
export function modellSzem(J) { const M = J.modell; if (!M) return null; if (M.szem) return { E: M.szem, W: (M.m.fulke ? M.m.fulke[3] : M.m.szel * .9) };
  const f = M.m.fulke; if (!f) return null; const kocsi = M.m.mag < 2.1, busz = M.m.hossz > 9; return { E: [f[0], kocsi ? f[1] : Math.min(f[1], busz ? 2.3 : 2.7), f[2]], W: f[3] }; }
/* a modell méreteit a járműadatra írja (tengelytáv, nyomtáv, méret), hogy a fizika és a látvány egyezzen */
export function meretAlkalmaz(lista) {
  for (const J of lista) { const M = MODELL[J.id], m = M && MERET[M.f || J.id]; if (!m) continue; J.modell = { ...M, f: M.f || J.id, m };
    if (M.geo !== 0 && m.tengelyek && m.tengelyek.length >= 2) { const t = m.tengelyek, hatso = t.length > 2 ? (t[1] + t[2]) / 2 : t[1]; J.tengelytav = +(hatso - t[0]).toFixed(3); if (t.length > 2) J.tandem = +(t[2] - t[1]).toFixed(3); else delete J.tandem; if (m.nyomtav) J.nyomtav = m.nyomtav; J.meret = [+(m.szel * .96).toFixed(3), m.mag, m.hossz]; }
    if (!M.fest && !M.arany && J.szinek && J.szinek.length > 1) J.szinek = J.szinek.slice(0, 1); } }
