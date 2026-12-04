// HGWS Gőzszivattyú-telep – a szimuláció (jatekok/gozszivattyu/sim.js) ellenőrzése böngésző nélkül.
// Fizikai józansági próbák, determinizmus, mentés-visszatöltés, és a kampány végigjátszása egy robotfűtővel.
// Futtatás:  node tools/gozszivattyuteszt.mjs
import { Sim, psat } from '../jatekok/gozszivattyu/sim.js';
import { LEPES, ORA_MP, SZERZ, FEJL } from '../jatekok/gozszivattyu/adat.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
let hiba = 0;
const proba = (nev, ok, adat = '') => { console.log(`${ok ? '✓' : '✗'} ${nev}${adat ? ' – ' + adat : ''}`); if (!ok) hiba++; };

/** Robotfűtő: tartja a tüzet, a nyomást, a vízszintet és a torony szintjét. */
function robot(sim) {
  const s = sim.s, m = sim.m, db = sim.db;
  if (s.izzo < 3) { if (s.nyers < 100 * db) sim.lapat(true); else sim.begyujt(true); } else if (s.nyers + s.izzo < 190 * db) sim.lapat(true);
  if (m.salak > 0.5) sim.raz(true);
  s.csapp = clamp(0.15 + s.gGep / (2300 * db) * 0.85 + (7.6 - m.p) * 0.7, 0, 1);
  if (!s.tapAuto) s.tap = clamp((0.55 - m.szint) * 4, 0, 1);
  let q = m.igeny + (0.8 - m.toronyAr) * 500; if (m.toronyAr > 0.97) q = 0;
  let n = clamp(q / (sim.szivV * 57), 0, 100); if (n < 14) n = 0;
  if (s.ken < 0.25) { if (m.n > 1) n = Math.min(n, 35); if (m.n <= 40) sim.olajoz(); }
  if (s.karb) n = 0;
  if (s.fejl.regulator) { s.regCel = Math.max(30, n); s.goz = n ? 1 : 0; }
  else s.goz = n === 0 ? Math.max(0, s.goz - 0.02) : clamp(s.goz + (n - m.n) * 0.0012 + (m.n < 1 && m.p > 4.6 ? 0.01 : 0), 0, 1);
  const uton = s.rend.reduce((a, r) => a + r.kg, 0), hely = sim.bunkerMax - s.bunker - uton; if (hely >= 1000) sim.rendel(Math.min(3000, hely));
  s.lefuv = (s.t % 6) < 0.25 && m.szint > 0.4;
  if (s.beragadt) sim.utoget();
  if (!s.karb && m.toronyAr > 0.7 && s.ora < 5) { if (s.kop.tom > 0.6) sim.karbantart('tomites'); else if (s.kop.csap > 0.6) sim.karbantart('csapagy'); }
}
/** `orak` játékóra futtatása; `kez(sim, i)` minden lépés előtt, a robot minden 12. lépésben (ha kell). */
function fut(sim, orak, kez, kellRobot = true) { const N = Math.round(orak * ORA_MP / LEPES); for (let i = 0; i < N && !sim.s.vege; i++) { if (kellRobot && i % 12 === 0) robot(sim); kez?.(sim, i); sim.step(); } return sim; }
const futes = (sm, i) => { const s = sm.s; if (i % 12 === 0) { if (s.izzo < 3 && s.nyers >= 120) sm.begyujt(true); else if (s.nyers + s.izzo < 220) sm.lapat(true); s.csapp = 1; if (sm.m.salak > 0.5) sm.raz(true); } };

// 1. gőztábla
proba('telített gőz nyomása', Math.abs(psat(100) - 1.013) < 0.03 && Math.abs(psat(180) - 10.03) < 0.2, `100 °C: ${psat(100).toFixed(2)} bar, 180 °C: ${psat(180).toFixed(2)} bar`);
// 2. felfűtés langyos kazánból: percek, nem másodpercek
{ const sim = new Sim({ szerz: 0 }); let t6 = 0; fut(sim, 6, (sm, i) => { futes(sm, i); if (!t6 && sm.m.p >= 6) t6 = sm.s.t; }, false);
  proba('felfűtés 6 barra', t6 > 0.9 && t6 < 3, `${t6.toFixed(2)} játékóra = ${(t6 * ORA_MP).toFixed(0)} mp 1× sebességen`); }
// 3. a biztonsági szelep megfogja a nyomást
{ const sim = new Sim({ szerz: 1 }); let pmax = 0; fut(sim, 3, (sm, i) => { futes(sm, i); sm.s.tap = clamp((0.55 - sm.m.szint) * 4, 0, 1); sm.s.eleg = 100; pmax = Math.max(pmax, sm.m.p); }, false);
  proba('biztonsági szelep', pmax >= 9 && pmax < 9.4 && !sim.s.vege, `legnagyobb nyomás ${pmax.toFixed(2)} bar`); }
// 4. beragadt szelep teljes tűzzel: robbanás
{ const sim = new Sim({ szerz: 1 }); sim.s.beragadt = true; fut(sim, 6, (sm, i) => { futes(sm, i); sm.s.tap = clamp((0.55 - sm.m.szint) * 4, 0, 1); sm.s.eleg = 100; }, false);
  proba('beragadt szelep → robbanás', sim.s.vege?.ok === 'robbanas', `${sim.s.t.toFixed(2)} óra múlva`); }
// 5. táplálás nélkül kiég a tűzcső
{ const sim = new Sim({ szerz: 1 }); let kiegett = false; fut(sim, 10, (sm, i) => { futes(sm, i); sm.s.tap = 0; sm.s.eleg = 100; if (sm.s.zar > 0) kiegett = true; }, false);
  proba('kevés víz → kiég a tűzcső', kiegett); }
// 6. túltöltött kazán: vízütés rongálja a dugattyút
{ const sim = new Sim({ szerz: 1 }); fut(sim, 1.5, sm => { const s = sm.s; s.T = 172; s.viz = 11400; s.goz = 0.5; s.eleg = 100; }, false);
  proba('sok víz → vízütés', sim.s.kop.dug > 0.3, `dugattyú sérülése ${(sim.s.kop.dug * 100).toFixed(0)}%`); }
// 7. hideg tápvíz visszaveszi a nyomást
{ const sim = new Sim({ szerz: 1 }); sim.s.T = 175; sim.meres(); const p0 = sim.m.p; fut(sim, 0.4, sm => { sm.s.tap = 1; sm.s.eleg = 100; }, false);
  proba('a hideg tápvíz csökkenti a nyomást', sim.m.p < p0 - 0.8, `${p0.toFixed(1)} → ${sim.m.p.toFixed(1)} bar`); }
// 8. determinizmus és mentés
{ const a = fut(new Sim({ szerz: 2 }), 30), b = fut(new Sim({ szerz: 2 }), 30);
  proba('azonos bemenetre azonos lefutás', JSON.stringify(a.ment()) === JSON.stringify(b.ment()));
  const c = fut(new Sim({ szerz: 2 }), 12), d = new Sim({ allapot: c.ment() }); fut(c, 10, null, false); fut(d, 10, null, false);
  proba('mentés és visszatöltés után azonos folytatás', JSON.stringify(c.ment()) === JSON.stringify(d.ment())); }
// 9. a kampány végigjátszható (a robot minden szerződés előtt a tervezett fejlesztéseket veszi meg)
{ const terv = { 1: ['telefon'], 2: ['tapauto', 'regulator'], 3: ['bunker', 'elomelegito', 'torony2'], 4: ['kondenzator', 'futo', 'szigeteles'], 5: ['kazan2', 'henger'] };
  let penz, fejl = {};
  SZERZ.forEach((z, i) => {
    for (const id of terv[i] || []) { const d = FEJL.find(x => x.id === id); if (penz >= d.ar) { penz -= d.ar; fejl[id] = 1; } }
    const sim = fut(new Sim({ szerz: i, fejl, penz }), z.napok * 24 + 1), s = sim.s;
    proba(`${i + 1}. szerződés (${z.n})`, s.vege?.ok === 'siker', `${Math.round(s.stat.szall)} m³, hiány ${Math.round(s.stat.hiany)} perc, kassza ${Math.round(s.penz)} K`);
    penz = s.penz; fejl = { ...s.fejl };
  }); }

console.log(hiba ? `\n${hiba} hiba` : '\n✓ a szimuláció rendben');
process.exit(hiba ? 1 : 0);
