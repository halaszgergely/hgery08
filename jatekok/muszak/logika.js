/* HGWS ÉJSZAKAI MŰSZAK – az ügyességpróbák szabályai (megjelenítés nélkül; teszt: tools/muszakteszt.mjs).
   A tű útját 0..1 között mérjük (egy teljes kör); a zóna ezen az úton van: [zs, zs + zl], az eleje (gl hosszan) a „tökéletes” rész. */
export const FAJTAK = ['ford', 'vandor', 'mozgo', 'dupla', 'nema', 'vihar'];
export const NEV = { ford: 'Fordított', vandor: 'Vándorló', mozgo: 'Mozgó zóna', dupla: 'Dupla', nema: 'Néma', vihar: 'Vihar' };
/* a szint (hányadik szivattyú) nehézsége */
export function nehezseg(sz) { const k = sz - 1;
  return { T: Math.max(.6, 1.15 * Math.pow(.955, k)),                 // egy kör ideje (mp)
    zl: Math.max(.052, .14 * Math.pow(.94, k)), gl: Math.max(.013, .03 * Math.pow(.95, k)),
    koz: [Math.max(.9, 2.6 - .15 * k), Math.max(2, 5.5 - .3 * k)],  // két próba között eltelő idő (mp)
    javit: 100 / Math.min(34, 17 + 2 * k),                            // javítás sebessége (%/mp)
    fajtak: FAJTAK.filter((_, i) => sz >= i + 2), kulonleges: Math.min(.75, .16 * k), ketto: sz >= 9 ? .3 : 0 }; }
/* egy új próba; rnd: 0..1 véletlen */
export function ujProba(sz, rnd = Math.random, lanc = 0) { const n = nehezseg(sz), m = {};
  if (lanc) m.vihar = 1; else if (n.fajtak.length && rnd() < n.kulonleges) { m[n.fajtak[Math.floor(rnd() * n.fajtak.length)]] = 1; if (rnd() < n.ketto) m[n.fajtak[Math.floor(rnd() * n.fajtak.length)]] = 1; }
  const p = { T: n.T * (m.vihar ? .8 : 1), zl: n.zl, gl: n.gl, dir: m.ford ? -1 : 1, m, x: 0, y: 0, amp: m.mozgo ? .05 : 0, om: 5 + rnd() * 3, lanc: m.vihar ? (lanc || 4) : 0, z2: -1 };
  const also = Math.max(.32, .2 / p.T + p.amp + .01);                 // legalább 0,2 mp jusson a reagálásra
  p.zs = also + rnd() * Math.max(0, (m.dupla ? .56 : .84) - also - p.zl - p.amp);
  if (m.dupla) p.z2 = Math.min(.9 - p.zl, p.zs + p.zl + .2 + rnd() * .12);
  if (m.vandor) { p.x = (rnd() - .5) * .6; p.y = (rnd() - .5) * .44; }
  return p; }
/* a zóna eleje t mp-nél (a mozgó zóna ide-oda leng) */
export const zonaEleje = (p, t, masodik) => (masodik ? p.z2 : p.zs) + (p.amp ? p.amp * Math.sin(t * p.om) : 0);
/* gombnyomás t mp-nél: 'nagy' | 'jo' | 'rossz' */
export function itel(p, t, masodik) { const u = t / p.T, z = zonaEleje(p, t, masodik); return u >= z && u <= z + p.gl ? 'nagy' : u > z && u <= z + p.zl ? 'jo' : 'rossz'; }
/* lekéste-e (a tű túlment a zónán) */
export const lekeste = (p, t, masodik) => t / p.T > zonaEleje(p, t, masodik) + p.zl + .035;
