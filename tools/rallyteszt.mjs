// HGWS Rally – a pálya- és fizikalogika ellenőrzése: minden szakasz felépül, a gépi versenyzők célba érnek, a kategóriák sorrendje hihető. Futtatás: node tools/rallyteszt.mjs
import { readFileSync } from 'node:fs';
import { AUTOK, AUTO, SZAKASZOK, OSZTALYOK, BAJNOKSAGOK } from '../jatekok/rally/js/adat.js';
import { epitPalya, sebessegProfil, alapido } from '../jatekok/rally/js/palya.js';
import { ujAuto, lepes, botVezet, visszahelyez, nyomatek } from '../jatekok/rally/js/fizika.js';
let hiba = 0; const ok = (f, s) => { if (!f) { hiba++; console.error('✗ ' + s); } else console.log('✓ ' + s); };
const palyak = {}; for (const d of SZAKASZOK) palyak[d.id] = epitPalya(d, d.tipus === 'valos' ? JSON.parse(readFileSync(new URL(`../jatekok/rally/palyak/${d.id}.json`, import.meta.url))) : null);
for (const d of SZAKASZOK) { const P = palyak[d.id]; let rossz = 0, kmax = 0; for (let i = 0; i < P.N; i++) { if (!isFinite(P.Y[i]) || !isFinite(P.K[i])) rossz++; kmax = Math.max(kmax, Math.abs(P.K[i])); }
  ok(!rossz && P.hossz > 1500 && kmax < 1 / 6, `${d.nev}: ${(P.hossz / 1000).toFixed(2)} km, legszűkebb ív ${(1 / kmax).toFixed(0)} m, szint ${Math.min(...P.Y).toFixed(0)}…${Math.max(...P.Y).toFixed(0)} m, ${P.targyak.length} tájelem, ${P.jegyzet.length} itinerjel`); }
ok(BAJNOKSAGOK.every(b => b.szakaszok.every(s => palyak[s]) && AUTOK.some(a => a.oszt === b.oszt)) && OSZTALYOK.every(o => AUTOK.some(a => a.oszt === o.id)), 'bajnokságok és kategóriák rendben');
function fut(P, A, ugy = .94) { const c = ujAuto(A, P), prof = sebessegProfil(P, A, 1), be = { kormany: 0, gaz: 0, fek: 0, kezi: 0 }; c.rajt = true; let t = 0, vissza = 0, vmax = 0, lev = 0; const dt = 1 / 120;
  while (!c.kesz && t < 900) { botVezet(c, P, prof, be, ugy); lepes(c, be, P, dt); t += dt; vmax = Math.max(vmax, c.seb); if (c.lev) lev += dt; if (!isFinite(c.x + c.u + c.yaw)) return { hiba: 'NaN' }; if (c.allT > 2.5 || Math.abs(c.pd) > 40) { visszahelyez(c, P); vissza++; } }
  return { ido: c.ido + c.buntetes, vissza, vmax: vmax * 3.6, lev, kesz: c.kesz }; }
const ido = {}; for (const id of ['telephely', 'locsolovolgy', 'matra', 'jegmezo']) for (const a of ['trabo', 'lado', 'sztratosz', 'kvattro', 'l037', 'impreza', 'fabia', 'jarisz']) { const r = fut(palyak[id], AUTO[a]); ido[id + a] = r; if (!r.kesz || r.hiba) ok(false, `${id} / ${a}: nem ért célba ${JSON.stringify(r)}`); }
for (const id of ['telephely', 'locsolovolgy', 'matra', 'jegmezo']) { const P = palyak[id], s = a => { const r = ido[id + a]; return `${a} ${Math.floor(r.ido / 60)}:${(r.ido % 60).toFixed(1).padStart(4, '0')}${r.vissza ? ' (' + r.vissza + ' visszahelyezés)' : ''}`; }; console.log(`  ${P.def.nev} – ${['trabo', 'lado', 'sztratosz', 'kvattro', 'l037', 'impreza', 'fabia', 'jarisz'].map(s).join(' · ')}`); }
ok(['telephely', 'locsolovolgy', 'matra'].every(id => ido[id + 'trabo'].ido > ido[id + 'lado'].ido && ido[id + 'lado'].ido > ido[id + 'kvattro'].ido && ido[id + 'kvattro'].ido > ido[id + 'jarisz'].ido * .97), 'kategóriák sorrendje száraz úton: Trabó < Ladó < Kvattró ≲ Rally1');
ok(ido.jegmezokvattro.ido < ido.jegmezolado.ido && ido.jegmezokvattro.ido < ido.jegmezol037.ido, 'havon az összkerekes veri a hátsókerekest');
ok(Object.values(ido).every(r => r.vissza <= 1), 'a gépi versenyzők legfeljebb egyszer térnek le szakaszonként');
{ const r = ido.locsolovolgykvattro, P = palyak.locsolovolgy, atl = (P.cel - P.kezd) * 2.5 / r.ido * 3.6; ok(atl > 70 && atl < 150 && r.vmax < 235, `Kvattró a Locsolóvölgyben: átlag ${atl.toFixed(0)} km/h, csúcs ${r.vmax.toFixed(0)} km/h, levegőben ${r.lev.toFixed(1)} s`); }
{ const A = AUTO.kvattro, P = palyak.telephely, c = ujAuto(A, P); c.rajt = true; let t = 0; const be = { kormany: 0, gaz: 1, fek: 0, kezi: 0 }; while (c.u < 27.78 && t < 20) { lepes(c, be, P, 1 / 120); t += 1 / 120; be.kormany = -c.pd * .05; } ok(t > 2.2 && t < 5, `Kvattró 0–100 km/h aszfalton: ${t.toFixed(1)} s (a valódi kb. 3,1 s)`);
  const T = AUTO.trabo, d = ujAuto(T, P); d.rajt = true; t = 0; while (d.u < 22.2 && t < 40) { lepes(d, be, P, 1 / 120); t += 1 / 120; be.kormany = -d.pd * .05; } ok(t > 7 && t < 20, `Trabó 0–80 km/h: ${t.toFixed(1)} s`); ok(Math.abs(nyomatek(A, A.ford[1]) * A.ford[1] * Math.PI / 30 / 1000 - A.kw) < 2, 'a nyomatékgörbe a megadott csúcsteljesítményt adja'); }
console.log(hiba ? `\n${hiba} hiba` : '\n✓ a rally logikája rendben'); process.exit(hiba ? 1 : 0);
