/* a járműmodellek (saját flotta: modell/flotta/*.glb, letöltött: modell/jarmu/*.glb) beállításai – tiszta adat, a Node-tesztek is betöltik
   tartaly: [a tartály eleje (z), a felépítmény magassága (y)] a modell koordinátáiban; fest: a fényezés a modellre kerül; geo: 0 = a fizika a saját méreteit tartja */
import { MERET } from './modellmeret.js?v=202612251335';
const U = o => ({ d: 'flotta', uj: 1, ...o });   // saját készítésű, textúrázott flotta (tools/jarmugep): a színváltás a festésmaszkkal
/* a fizika nyomtávja, ahol a korábbi modellé szélesebb volt: így a borulékonyság nem változik (a látható kerék a modell helyén marad) */
const NYOM = { trabo: 1.33, lado: 1.42, ife: 2.08, krasz: 2.61, kamasz: 2.48, men: 2.19, dali: 1.92, volvo: 2.35, daff: 2.1 };
/* a vezető szeme, ahol a tartály vagy a doboz magasabb a fülkénél, és a tetővonalból számolt hely téves lenne */
const SZEM = { krasz: [-.43, 2.4, -1.05], robor: [-.44, 1.86, -1.95], zul: [-.48, 1.99, -.62] };
export const MODELL = {
  babetto: U({ geo: 0, moped: 1 }), rigo: U({ geo: 0, moped: 1 }),
  ...Object.fromEntries('trabo kispolszki vartburg lado niva skodo szvift asztra barkasz uaz robor tranzit dali efurgon csepol ife zul krasz kamasz unimok men ikarosz rabca szkania volvo daff belarusz fendo'.split(' ').map(k => [k, U({ ...(NYOM[k] && { nyom: NYOM[k] }), ...(SZEM[k] && { szem: SZEM[k] }) })])),
  aranykamasz: U({ f: 'kamasz', arany: 1, nyom: 2.48 }), teszla: U({ szem: [0, 2.35, -1.75], kozep: 1, nyom: 2.29 }),
  brdm: { geo: 0, szem: [-.39, 2.99, -.3] }, tank: { geo: 0, szem: [-.3, 3.17, .16] } };
/* fülkestílus járművenként (a fülke.js-hez) */
export const FULKE = { trabo: 'retro', kispolszki: 'retro', vartburg: 'retro', lado: 'retro', niva: 'retro', uaz: 'retro', skodo: 'retro', barkasz: 'retro', szvift: 'modern', asztra: 'modern', tranzit: 'modern', dali: 'modern', efurgon: 'modern', men: 'modern', volvo: 'modern', daff: 'modern', szkania: 'modern', teszla: 'modern', fendo: 'modern', robor: 'teher', ife: 'teher', zul: 'teher', krasz: 'teher', kamasz: 'teher', aranykamasz: 'teher', unimok: 'teher', csepol: 'teher', rabca: 'teher', ikarosz: 'teher', belarusz: 'teher', tank: 'harci', brdm: 'harci' };
/* a vezető szeme a modellben: kézi beállítás, vagy a tetővonalból számolt hely (teherautón legfeljebb 2,7 m, buszon 2,3 m magasan) */
export function modellSzem(J) { const M = J.modell; if (!M) return null; if (M.szem) return { E: M.szem, W: (M.m.fulke ? M.m.fulke[3] : M.m.szel * .9) };
  const f = M.m.fulke; if (!f || M.moped) return null; const kocsi = M.m.mag < 2.1, busz = M.m.hossz > 9; return { E: [f[0], kocsi ? f[1] : Math.min(f[1], busz ? 2.3 : 2.7), f[2]], W: f[3] }; }
/* a modell méreteit a járműadatra írja (tengelytáv, nyomtáv, méret), hogy a fizika és a látvány egyezzen */
export function meretAlkalmaz(lista) {
  for (const J of lista) { const M = MODELL[J.id], m = M && MERET[M.f || J.id]; if (!m) continue; J.modell = { ...M, f: M.f || J.id, m };
    if (M.geo !== 0 && m.tengelyek && m.tengelyek.length >= 2) { const t = m.tengelyek, hatso = t.length > 2 ? (t[1] + t[2]) / 2 : t[1]; J.tengelytav = +(hatso - t[0]).toFixed(3); if (t.length > 2) J.tandem = +(t[2] - t[1]).toFixed(3); else delete J.tandem; if (M.nyom || m.nyomtav) J.nyomtav = M.nyom || m.nyomtav; J.meret = [+(m.szel * .96).toFixed(3), m.mag, m.hossz]; }
    if (!M.fest && !M.arany && !M.uj && J.szinek && J.szinek.length > 1) J.szinek = J.szinek.slice(0, 1); } }
