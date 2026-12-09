// HGWS Licit – a játéklogika ellenőrzése: node tools/licitteszt.mjs
import { ujJatek, lep, tovabb, botLep, minLicit, lap, KASSZA, HELYEK } from '../jatekok/licit/jatek.js';
let hiba = 0; const baj = (t) => { console.log('✗', t); hiba++; };
function meccs(seed, szintek) { const S = ujJatek(seed, ['A', 'B'], szintek); let n = 0;
  while (S.fazis !== 'donto' && n++ < 5000) { if (S.fazis === 'elkelt') { tovabb(S); continue; } const i = S.akt.soron, l = botLep(S, i); if (!lep(S, i, l)) { baj(`érvénytelen botlépés seed=${seed} ${JSON.stringify(l)}`); break; } }
  if (S.fazis !== 'donto') baj('nem ért véget: ' + seed);
  for (const J of S.j) if (J.penz < 0 || J.penz > KASSZA) baj('rossz kassza: ' + J.penz);
  const kolt = S.naplo.reduce((s, x) => s + x.ar, 0); if (kolt + S.j[0].penz + S.j[1].penz !== 2 * KASSZA) baj('a pénz nem stimmel: ' + seed);
  if (S.naplo.length !== 14) baj('nem 14 tétel: ' + S.naplo.length);
  return S; }
// 1) szabályok: érvénytelen lépések elutasítva
{ const S = ujJatek(7, ['A', 'B']); const i = S.akt.soron, m = minLicit(S, i);
  if (lep(S, 1 - i, { t: 'passz' })) baj('nem a soron lévő léphetett');
  if (lep(S, i, { t: 'licit', v: m - 1 })) baj('a minimum alatti licit átment');
  if (lep(S, i, { t: 'licit', v: KASSZA + 1 })) baj('a kasszánál nagyobb licit átment');
  if (!lep(S, i, { t: 'licit', v: m })) baj('érvényes licit elutasítva');
  if (lep(S, 1 - i, { t: 'licit', v: m })) baj('emelés nélküli licit átment');
  if (!lep(S, 1 - i, { t: 'passz' })) baj('passz elutasítva'); if (S.fazis !== 'elkelt' || S.akt.nyert !== i || S.j[i].penz !== KASSZA - m) baj('a tétel nem a licitálóé lett');
  tovabb(S); if (S.i !== 1 || S.fazis !== 'licit') baj('nem lépett a következő tételre');
  lep(S, S.akt.soron, { t: 'passz' }); lep(S, S.akt.soron, { t: 'passz' }); if (S.akt.nyert !== -1) baj('két passz után is elkelt'); }
// 2) bot–bot meccsek: végigmennek, a pénz megmarad, az erősebb szint többet nyer, a kezdés sorrendje nem dönt
const sor = (a, b, N) => { let w = 0, d = 0; for (let s = 1; s <= N; s++) { const S = meccs(s, s % 2 ? [a, b] : [b, a]), ai = s % 2 ? 0 : 1; if (S.veg.gy === ai) w++; else if (S.veg.gy < 0) d++; } return [w, N - w - d, d]; };
const mk = sor(2, 0, 400), mp = sor(2, 1, 400), pk = sor(1, 0, 400);
console.log(`mester–kezdő ${mk[0]}:${mk[1]} · mester–profi ${mp[0]}:${mp[1]} · profi–kezdő ${pk[0]}:${pk[1]}`);
if (mk[0] < mk[1] * 3) baj('a mester nem elég erős a kezdőhöz képest'); if (mp[0] <= mp[1]) baj('a mester nem erősebb a profinál'); if (pk[0] <= pk[1]) baj('a profi nem erősebb a kezdőnél');
let t = [0, 0]; for (let s = 1; s <= 400; s++) { const S = meccs(s + 5000, [1, 1]); if (S.veg.gy >= 0) t[S.veg.gy]++; }
console.log(`profi–profi (első : második hely) ${t[0]} : ${t[1]}`); if (Math.abs(t[0] - t[1]) > 90) baj('a kezdés sorrendje túl sokat számít');
console.log(hiba ? `\n${hiba} hiba` : '✓ a licit logikája rendben'); process.exit(hiba ? 1 : 0);
