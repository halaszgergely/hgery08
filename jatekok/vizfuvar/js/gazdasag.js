/* Gazdaság: mentés, fuvarpiac (ballonos és tartályos fuvarok), díjazás, tankolás, cégfejlesztések, engedélyek, tuning, javítás.
   Tiszta függvények + a mentés objektum. */
import { GAZD, JARMU, FEJLESZTESEK, ENGEDELYEK, TUNING } from './config.js?v=202612112057';

export const UJ_FEJL = () => ({ garazs: 0, toltes: 0, tartaly: 0, iroda: 0, muhely: 0, kut: 0, reklam: 0 });
export const UJ_MENTES = () => ({ v: 2, penz: GAZD.kezdoPenz, flotta: [], aktiv: null, szin: {}, uzemanyag: {}, fuvarok: 0, legjobb: 0, kiomlott: 0, km: 0, elso: false, hirnev: 50, kezdes: null, set: {}, piac: null, munka: null, dolgozok: [], dolgFuvar: 0,
  fejl: UJ_FEJL(), eng: ['B'], tuning: {}, serules: {}, arany: [], liter: 0 });
/* régebbi mentés kiegészítése: semmi nem vész el, a hiányzó mezők alapértéket kapnak */
export function migral(s) { const u = UJ_MENTES(); s = { ...u, ...s }; s.fejl = { ...UJ_FEJL(), ...(s.fejl || {}) }; s.eng = Array.isArray(s.eng) && s.eng.length ? s.eng : ['B']; if (!s.eng.includes('B')) s.eng.unshift('B');
  for (const k of ['tuning', 'serules', 'szin', 'uzemanyag']) if (!s[k] || typeof s[k] !== 'object') s[k] = {}; if (!Array.isArray(s.arany)) s.arany = []; if (!Array.isArray(s.flotta)) s.flotta = []; s.flotta = s.flotta.filter(f => JARMU[f.id]);
  if (s.aktiv && !JARMU[s.aktiv]) s.aktiv = s.flotta[0]?.id || null; s.v = 2; return s; }
const rnd = Math.random, F = FEJLESZTESEK;
export const szint = (s, k) => Math.min(F[k].szintek.length - 1, s.fejl?.[k] || 0);
export const ballonAr = s => F.toltes.ar[szint(s, 'toltes')];
export const literAr = s => F.tartaly.ar[szint(s, 'tartaly')];
export const toltoSeb = s => F.tartaly.seb[szint(s, 'tartaly')];
export const dijSzorzo = s => F.iroda.dij[szint(s, 'iroda')] * F.reklam.dij[szint(s, 'reklam')];
export const ajanlatSzam = s => F.iroda.ajanlat[szint(s, 'iroda')];
export const maxSofor = s => F.iroda.sofor[szint(s, 'iroda')];
export const garazsHely = s => F.garazs.hely[szint(s, 'garazs')];
export const kapacitas = J => J.tartaly ? { tip: 'tartaly', n: J.tartaly } : { tip: 'ballon', n: J.ballon };
/* üzemanyag egységára (Ft/l vagy Ft/kWh); a telephelyen a saját kút kedvezménye, a villany ott ingyen (napelem) */
export function uzemAr(J, s, telep) { const k = telep ? F.kut.kedv[szint(s, 'kut')] : 1;
  if (J.uzem === 'villany') return telep ? 0 : GAZD.villanyAr; if (J.uzem === 'diesel') return GAZD.dieselAr * k; return (GAZD.benzinAr + (J.keverek ? GAZD.keverekFelar : 0)) * k; }
export const tankolasAr = (J, liter, s, telep) => Math.round(liter * uzemAr(J, s || { fejl: {} }, telep));

/* megvehető-e a jármű: { ok, ok2: indok } */
export function feltetel(J, s) { const f = J.felt || {};
  if (f.arany && (s.arany?.length || 0) < f.arany) return { ok: false, miert: `Titkos jármű – ${s.arany?.length || 0} / ${f.arany} Arany Locsolófej` };
  if (f.fuvar && s.fuvarok < f.fuvar) return { ok: false, miert: `${f.fuvar} teljesített fuvar után (most ${s.fuvarok})` };
  if (J.engedely && !s.eng.includes(J.engedely)) return { ok: false, miert: `${ENGEDELYEK[J.engedely].nev} engedély kell` };
  if (J.kat === 'nyerges' && szint(s, 'garazs') < 2) return { ok: false, miert: 'Kamionbeálló kell (garázs 3. szint)' };
  return { ok: true }; }
export function engedelyFelt(k, s) { const E = ENGEDELYEK[k]; if (s.eng.includes(k)) return { ok: false, megvan: true };
  if (E.kell && !s.eng.includes(E.kell)) return { ok: false, miert: `előbb: ${ENGEDELYEK[E.kell].nev}` }; if (E.felt?.fuvar && s.fuvarok < E.felt.fuvar) return { ok: false, miert: `${E.felt.fuvar} fuvar után` }; return { ok: true }; }
/* tuning: szintek és árak; a hangolt jármű fizikai szorzói */
export const tuningSzint = (s, id, k) => s.tuning?.[id]?.[k] || 0;
export const tuningAr = (J, k, lv) => Math.round(Math.max(6000, (J.ar || 20000) * TUNING[k].ar * (lv + 1)) / 100) * 100;
export function hangolas(s, id) { const t = s.tuning?.[id] || {}; return { ero: 1 + (t.motor || 0) * TUNING.motor.hatas, fek: 1 + (t.fek || 0) * TUNING.fek.hatas, tap: 1 + (t.gumi || 0) * TUNING.gumi.hatas }; }
export const javitasAr = (J, s, ser) => Math.round(Math.max(800, (J.ar || 20000) * .22 * ser) * F.muhely.javit[szint(s, 'muhely')] / 10) * 10;

export function fuvarDij(km, n, hirnev = 50) { return Math.round((GAZD.fuvarAlap + km * GAZD.fuvarKm + n * GAZD.fuvarBallon) * (.85 + hirnev / 333) / 10) * 10; }
export function tartalyDij(km, l, hirnev = 50) { return Math.round((GAZD.tartalyAlap + km * (GAZD.tartalyKm + l * GAZD.tartalyKmL) + l * GAZD.tartalyL) * (.85 + hirnev / 333) / 100) * 100; }
const dist = (a, b) => Math.hypot((a.px ?? a.x) - (b.px ?? b.x), (a.pz ?? a.z) - (b.pz ?? b.z)) * 1.3;   // úthossz becslés: légvonal × 1,3
/* tartályos célok a kapacitás szerint: kert (kis tartály), szántóföld, üzem, falu (nagy szerelvény) */
const TCEL = { kert: [0, 9000, '🌳'], fold: [1500, 99999, '🌾'], ipar: [4000, 99999, '🏭'], falu: [10000, 99999, '🏘️'] };
export const celIkon = t => t === 'iroda' ? '🏢' : t === 'otthon' ? '🏡' : TCEL[t]?.[2] || '📍';
/* fuvarpiac: ajánlatok a jármű rakterének megfelelően; az első fuvar mindig a HGWS iroda */
export function ujPiac(D, save, J) { const T = D.telephely, out = [], cap = kapacitas(J), db = ajanlatSzam(save), sz = dijSzorzo(save);
  if (!save.elso) return [{ id: 'elso', nev: D.hgwsIroda.nev, t: 'iroda', tip: 'ballon', n: 1, px: D.hgwsIroda.px, pz: D.hgwsIroda.pz, x: D.hgwsIroda.x, z: D.hgwsIroda.z, km: Math.round(dist(T, D.hgwsIroda) / 100) / 10, dij: GAZD.elsoFuvar, hatarido: 600, elso: 1 }];
  if (cap.tip === 'tartaly') { const pool = (D.tcelok || []).filter(c => cap.n >= TCEL[c.t][0] && cap.n <= TCEL[c.t][1] * 4 && (c.t !== 'kert' || cap.n <= TCEL.kert[1])).sort(() => rnd() - .5), maxKm = cap.n >= 12000 ? 60 : cap.n >= 5000 ? 30 : 18;
    for (const c of pool) { if (out.length >= db) break; const km = dist(T, c) / 1000; if (km > maxKm || km < .8) continue;
      const l = Math.max(500, Math.round(cap.n * (.45 + rnd() * .55) / 500) * 500);
      out.push({ id: 'f' + Math.floor(rnd() * 1e9), nev: c.nev, t: c.t, tip: 'tartaly', n: l, px: c.px, pz: c.pz, x: c.x, z: c.z, km: Math.round(km * 10) / 10, dij: Math.round(tartalyDij(km, l, save.hirnev) * sz / 100) * 100, hatarido: Math.round(200 + km * 120 + l / 40) }); }
    return out.sort((a, b) => a.km - b.km); }
  const maxBallon = cap.n, pool = D.celok.slice().sort(() => rnd() - .5);
  for (const c of pool) { if (out.length >= db) break; const km = dist(T, c) / 1000; if (maxBallon <= 2 && km > 6) continue;
    const big = maxBallon > 20 && rnd() < .55, n = big ? Math.max(8, Math.round(maxBallon * (.4 + rnd() * .6))) : c.t === 'iroda' ? Math.max(1, Math.min(maxBallon, 1 + Math.floor(rnd() * Math.min(maxBallon, 8)))) : Math.max(1, Math.min(maxBallon, 1 + Math.floor(rnd() * 3)));
    out.push({ id: 'f' + Math.floor(rnd() * 1e9), nev: big ? (c.t === 'iroda' ? 'Irodai nagyrendelés – ' : 'Lakópark – ') + c.nev.split(' – ').pop() : c.nev, t: c.t, tip: 'ballon', n, px: c.px, pz: c.pz, x: c.x, z: c.z, km: Math.round(km * 10) / 10, dij: Math.round(fuvarDij(km, n, save.hirnev) * sz / 10) * 10, hatarido: Math.round(120 + km * 140 + n * 20) }); }
  return out.sort((a, b) => a.km - b.km); }
/* kifizetés lerakáskor: késés és sérülés levonással; a pontszám a legjobb-fuvar listához */
export function elszamol(job, eltelt, serules) { let dij = job.dij, lev = []; if (eltelt > job.hatarido) { const k = Math.round(dij * GAZD.keses); dij -= k; lev.push(['Késés', k]); }
  if (serules > .02) { const k = Math.round(job.dij * GAZD.serules * Math.min(1, serules)); dij -= k; lev.push(['Sérült rakomány / jármű', k]); }
  dij = Math.max(Math.round(job.dij * .15), dij); const pont = Math.round(dij * (eltelt <= job.hatarido ? 1.2 : .8) * (1 - Math.min(.8, serules)));
  return { dij, lev, pont }; }
export function vagyon(save) { return Math.max(0, Math.round(save.penz + save.flotta.reduce((s, f) => s + (JARMU[f.id]?.ar || 0) * .6, 0) + Object.keys(F).reduce((s, k) => { let v = 0; for (let i = 1; i <= szint(save, k); i++) v += F[k].szintek[i][0]; return s + v * .5; }, 0))); }
