// HGWS Éjszakai Műszak – az ügyességpróbák szabályainak ellenőrzése: node tools/muszakteszt.mjs
import { nehezseg, ujProba, itel, lekeste, zonaEleje, FAJTAK } from '../jatekok/muszak/logika.js';
let rossz = 0; const ok = (f, t) => { console.log((f ? '✓ ' : '✗ ') + t); if (!f) rossz++; };
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
{ let jo = true; for (let i = 1; i < 40; i++) { const a = nehezseg(i), b = nehezseg(i + 1); if (b.T > a.T || b.zl > a.zl || b.gl > a.gl || b.koz[0] > a.koz[0] || a.gl >= a.zl || a.koz[0] >= a.koz[1]) jo = false; } ok(jo, 'a nehézség szintről szintre nő, a határok értelmesek'); }
ok(nehezseg(1).fajtak.length === 0 && nehezseg(7).fajtak.length === FAJTAK.length, 'a különleges próbák fokozatosan jönnek be');
{ let jo = true, latott = new Set(); for (let sz = 1; sz <= 30; sz++) for (let i = 0; i < 400; i++) { const p = ujProba(sz, rnd); Object.keys(p.m).forEach(k => latott.add(k));
    for (const m2 of p.z2 >= 0 ? [false, true] : [false]) { let min = 9, max = -9; for (let t = 0; t < p.T; t += .004) { const z = zonaEleje(p, t, m2); min = Math.min(min, z); max = Math.max(max, z + p.zl); }
      if (min * p.T < .17 || max > .97) jo = false; }                                   // van idő reagálni, és a zóna a körön belül marad
    if (p.z2 >= 0 && p.z2 < p.zs + p.zl + .15) jo = false; if (Math.abs(p.x) > .31 || Math.abs(p.y) > .23) jo = false; }
  ok(jo && latott.size === FAJTAK.length, 'minden próba teljesíthető (reakcióidő, zóna a körön belül, a dupla zónák nem érnek össze)'); }
{ const p = ujProba(1, rnd), t0 = p.zs * p.T; ok(itel(p, t0 + .001) === 'nagy' && itel(p, t0 + (p.gl + .01) * p.T) === 'jo' && itel(p, t0 - .02) === 'rossz' && itel(p, t0 + (p.zl + .01) * p.T) === 'rossz', 'ítélet: tökéletes, jó, korai, kései');
  ok(!lekeste(p, t0 + p.zl * p.T) && lekeste(p, t0 + (p.zl + .05) * p.T), 'a túlfutott tű hibának számít'); }
console.log(rossz ? rossz + ' hiba' : 'Minden rendben.'); process.exit(rossz ? 1 : 0);
