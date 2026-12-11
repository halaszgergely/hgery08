/* HGWS RALLY – adatok: felületek, kategóriák, autók (valós műszaki adatok alapján, kitalált nevekkel), szakaszok, bajnokságok. */
export const FELULET = {
  aszfalt: { nev: 'aszfalt', mu: 1.05, B: 16, C: 1.28, crr: .013, por: 0 },
  murva: { nev: 'murva', mu: .76, B: 7.5, C: 1.15, crr: .024, por: 1 },
  ho: { nev: 'hó', mu: .46, B: 5.5, C: 1.1, crr: .032, por: .8 },
  sar: { nev: 'sár', mu: .56, B: 6, C: 1.12, crr: .05, por: .5 },
  mellett: { nev: 'útszél', mu: .5, B: 6, C: 1.12, crr: .09, por: .7 } };
export const OSZTALYOK = [
  { id: 'kelet', nev: 'Keleti klasszikusok', rovid: 'KELET', ev: '1975–1985', szorzo: .7 },
  { id: 'gr4', nev: '4-es csoport', rovid: 'GR.4', ev: '1974–1981', szorzo: .85 },
  { id: 'grb', nev: 'B-csoport', rovid: 'GR.B', ev: '1983–1986', szorzo: 1.15 },
  { id: 'gra', nev: 'A-csoport', rovid: 'GR.A', ev: '1987–1996', szorzo: 1 },
  { id: 'rally2', nev: 'Rally2', rovid: 'R2', ev: '2019–', szorzo: 1 },
  { id: 'wrc', nev: 'Rally1 / WRC', rovid: 'WRC', ev: '2022–', szorzo: 1.1 } ];
/* tomeg: menetkész tömeg (kg, a személyzet nélkül); kw, nm: csúcsteljesítmény és -nyomaték; ford: [nyomatékcsúcs, teljesítménycsúcs, leszabályozás] 1/perc;
   hajtas: awd / rwd / fwd; elol: az összkerekesnél az első tengely nyomatékrésze; suly: az első tengely terhelése; vmax km/h; fok: fokozatok; tap: gumi- és futóműszorzó;
   turbo: a töltés felépülésének ideje (s, 0 = szívómotor); L: tengelytáv (m); cda: légellenállás (m²); lesz: leszorítóerő-tényező; modell: karosszéria a Locsoló Város készletéből */
const A = (id, oszt, nev, ev, tomeg, kw, nm, ford, hajtas, elol, suly, vmax, fok, tap, turbo, L, cda, lesz, modell, meret, szin, leiras) => ({ id, oszt, nev, ev, tomeg, kw, nm, ford, hajtas, elol, suly, vmax, fok, tap, turbo, L, cda, lesz, modell, meret, szin, leiras });
export const AUTOK = [
  A('trabo', 'kelet', 'Trabó 601 RS', 1975, 600, 48, 78, [4200, 5800, 6500], 'fwd', 1, .6, 140, 4, .9, 0, 2.02, .62, 0, 'kisauto', .86, [0x7fb7d8, 0xf2f2ee], 'Kétütemű, elsőkerekes, pille könnyű. Lassú, de kanyarban nem kell lassítani.'),
  A('lado', 'kelet', 'Ladó VFTS', 1982, 920, 118, 165, [5500, 7000, 7800], 'rwd', 0, .53, 180, 5, .95, 0, 2.42, .68, 0, 'ferdehatu', .93, [0xd9382e, 0xf2c230], 'A keleti blokk rallylegendája: hátsókerekes, farolós, hálás.'),
  A('skodi', 'kelet', 'Skodi 130 RS', 1975, 720, 103, 140, [6200, 7500, 8500], 'rwd', 0, .42, 190, 5, .95, 0, 2.4, .6, 0, 'szedan', .9, [0xf2f2ee, 0x1f74ff], 'A „Kelet Porschéja”: farmotor, könnyű orr, élénk far.'),
  A('sztratosz', 'gr4', 'Lancsa Sztrátosz HF', 1974, 980, 206, 270, [5500, 7800, 8500], 'rwd', 0, .4, 225, 5, 1, 0, 2.18, .58, 0, 'kupe', .88, [0xf2f2ee, 0x2f8f3f], 'Rövid tengelytáv, középmotor: villámgyorsan fordul, és ugyanolyan gyorsan megpördül.'),
  A('eszkort', 'gr4', 'Fordó Eszkort RS1800', 1975, 1000, 184, 240, [6000, 8000, 9000], 'rwd', 0, .52, 200, 5, 1, 0, 2.4, .65, 0, 'szedan2', .9, [0xf2f2ee, 0x1f4fbf], 'Kiszámítható hátsókerekes, hosszú, szép farolásokhoz.'),
  A('kvattro', 'grb', 'Audó Kvattró S1 E2', 1985, 1090, 350, 480, [5500, 7500, 8500], 'awd', .5, .58, 220, 6, 1.05, .55, 2.22, .75, .25, 'izomauto', .92, [0xf2f2ee, 0xf2c230], 'Öthengeres turbó, összkerék, hatalmas szárnyak. Nagy turbólyuk, utána robban.'),
  A('pezso', 'grb', 'Pezsó 205 T16 E2', 1985, 910, 335, 490, [5000, 8000, 8600], 'awd', .34, .44, 220, 5, 1.08, .5, 2.54, .7, .2, 'ferdehatu', .9, [0xf2f2ee, 0x1f74ff], 'Középmotoros összkerekes: a B-csoport legkiegyensúlyozottabb gépe.'),
  A('l037', 'grb', 'Lancsa 037 Evo2', 1984, 960, 239, 300, [5000, 8000, 8600], 'rwd', 0, .42, 220, 5, 1.05, .15, 2.44, .62, .1, 'sport', .95, [0xf2f2ee, 0xc81e1e], 'Az utolsó hátsókerekes világbajnok. Aszfalton kés, murván tánc.'),
  A('delta4', 'grb', 'Lancsa Delta S4', 1985, 890, 353, 490, [5000, 8000, 8800], 'awd', .35, .47, 225, 5, 1.08, .25, 2.44, .68, .2, 'izomauto2', .9, [0xf2f2ee, 0x7a1fbf], 'Kompresszor és turbó egyszerre: azonnal húz, és soha nem hagyja abba.'),
  A('integrale', 'gra', 'Lancsa Delta Integrálé', 1992, 1120, 221, 420, [3500, 6500, 7200], 'awd', .47, .6, 215, 6, 1.1, .35, 2.48, .66, .05, 'ferdehatu', .95, [0xc81e1e, 0xf2f2ee], 'Hatszoros gyártói világbajnok: stabil, erős, megbocsátó.'),
  A('impreza', 'gra', 'Szubaró Impreza 555', 1995, 1200, 221, 470, [4000, 5500, 7000], 'awd', .5, .57, 215, 6, 1.12, .35, 2.52, .66, .08, 'szedan2', .95, [0x1f3fa8, 0xf2c230], 'Boxermotor, kék fényezés, arany felnik. Murván van otthon.'),
  A('celika', 'gra', 'Tojota Celika GT-Four', 1994, 1200, 221, 430, [4000, 5600, 7000], 'awd', .5, .58, 215, 6, 1.1, .35, 2.54, .64, .08, 'kupe', .98, [0xf2f2ee, 0xc81e1e], 'Hosszú orr, nagy tapadás – gyors szakaszokra való.'),
  A('fabia', 'rally2', 'Skodi Fábia Rally2', 2022, 1230, 214, 430, [4500, 6000, 7500], 'awd', .5, .56, 200, 5, 1.2, .2, 2.59, .7, .15, 'ferdehatu', .98, [0x2f8f3f, 0xf2f2ee], 'A mai mezőny igáslova: pontos, gyors, alig hibázik.'),
  A('i20', 'rally2', 'Hjundáj i20 N Rally2', 2022, 1230, 214, 430, [4500, 6000, 7500], 'awd', .5, .57, 200, 5, 1.2, .2, 2.58, .7, .15, 'kisauto', .98, [0x7fc8f0, 0xd9382e], 'Rövid, fürge, szűk szakaszokon verhetetlen.'),
  A('jarisz', 'wrc', 'Tojota Jarisz Rally1', 2022, 1260, 300, 500, [4000, 6000, 8000], 'awd', .5, .55, 205, 5, 1.3, .15, 2.63, .9, .6, 'sport2', .98, [0xf2f2ee, 0xc81e1e], 'Csővázas, hibrid, szárnyakkal teli: a csúcskategória.'),
  A('puma', 'wrc', 'Fordó Puma Rally1', 2022, 1260, 300, 500, [4000, 6000, 8000], 'awd', .5, .56, 205, 5, 1.3, .15, 2.6, .9, .6, 'sport3', .98, [0x5a2fbf, 0x39d0ff], 'Ugyanaz a recept, harapósabb elejével.'),
  A('raketa', 'wrc', 'HGWS Locsolórakéta', 2026, 1100, 380, 560, [4500, 7000, 8500], 'awd', .45, .52, 230, 6, 1.32, .1, 2.6, .85, .7, 'sport3', 1, [0x2f8f3f, 0xf2c230], 'A HGWS saját prototípusa. Kitalált gép – és nagyon gyors.') ];
export const AUTO = Object.fromEntries(AUTOK.map(a => [a.id, a]));
/* szakaszok: a „valós” típusúak nyomvonala és domborzata a palyak/*.json-ból jön (OpenStreetMap + domborzatmodell); a kitaláltakat a mag (seed) generálja */
export const SZAKASZOK = [
  { id: 'telephely', nev: 'HGWS Tesztpálya', hely: 'Miskolc, telephely', km: 2.8, tipus: 'kitalalt', felulet: 'aszfalt', tema: 'mezo', ido: 'nappal', mag: 11, hossz: 2600, hw: 4.2, kanyar: [25, 90], egyenes: [40, 160], hajtu: .12, domb: 6 },
  { id: 'locsolovolgy', nev: 'Locsolóvölgy', hely: 'erdei murva', km: 4.5, tipus: 'kitalalt', felulet: 'murva', tema: 'erdo', ido: 'nappal', mag: 23, hossz: 4300, hw: 3.6, kanyar: [35, 160], egyenes: [50, 240], hajtu: .06, domb: 26, ugrato: 3 },
  { id: 'mecsek', nev: 'Mecsek: Orfű – Abaliget', hely: 'valós nyomvonal', km: 4.1, tipus: 'valos', felulet: 'aszfalt', tema: 'erdo', ido: 'alkony', hw: 3.5 },
  { id: 'sarret', nev: 'Sárrét', hely: 'esős földutak', km: 3.8, tipus: 'kitalalt', felulet: 'sar', tema: 'mezo', ido: 'kod', mag: 41, hossz: 3600, hw: 3.8, kanyar: [30, 140], egyenes: [60, 260], hajtu: .05, domb: 8, ugrato: 1 },
  { id: 'repashuta', nev: 'Bükk: Répáshuta – Bükkszentkereszt', hely: 'valós nyomvonal', km: 6.2, tipus: 'valos', felulet: 'murva', tema: 'erdo', ido: 'nappal', hw: 3.4 },
  { id: 'szilard', nev: 'Szilárd-kanyon', hely: 'kiszáradt folyómeder', km: 5.3, tipus: 'kitalalt', felulet: 'murva', tema: 'sivatag', ido: 'nappal', mag: 57, hossz: 5200, hw: 4.2, kanyar: [45, 240], egyenes: [80, 420], hajtu: .03, domb: 34, ugrato: 5 },
  { id: 'jegmezo', nev: 'Jégmező', hely: 'havas fenyves', km: 4.1, tipus: 'kitalalt', felulet: 'ho', tema: 'ho', ido: 'nappal', mag: 73, hossz: 3900, hw: 3.8, kanyar: [35, 170], egyenes: [50, 260], hajtu: .05, domb: 18, ugrato: 2 },
  { id: 'matra', nev: 'Mátra: Mátraháza – Parádsasvár', hely: 'valós nyomvonal', km: 6.5, tipus: 'valos', felulet: 'aszfalt', tema: 'hegy', ido: 'nappal', hw: 3.6 } ];
export const SZAKASZ = Object.fromEntries(SZAKASZOK.map(s => [s.id, s]));
export const BAJNOKSAGOK = [
  { id: 'kelet', nev: 'Keleti Kupa', oszt: 'kelet', szakaszok: ['telephely', 'mecsek', 'locsolovolgy'] },
  { id: 'gr4', nev: 'Klasszikus Trófea', oszt: 'gr4', szakaszok: ['mecsek', 'sarret', 'matra'] },
  { id: 'grb', nev: 'B-csoport Legendák', oszt: 'grb', szakaszok: ['locsolovolgy', 'repashuta', 'szilard', 'matra'] },
  { id: 'gra', nev: 'A-csoport Bajnokság', oszt: 'gra', szakaszok: ['repashuta', 'jegmezo', 'mecsek', 'sarret'] },
  { id: 'rally2', nev: 'Rally2 Kupa', oszt: 'rally2', szakaszok: ['locsolovolgy', 'matra', 'jegmezo', 'szilard'] },
  { id: 'wrc', nev: 'HGWS Világkupa', oszt: 'wrc', szakaszok: ['telephely', 'locsolovolgy', 'mecsek', 'sarret', 'repashuta', 'szilard', 'jegmezo', 'matra'] } ];
export const PONTOK = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const BOTNEVEK = ['Csap Csaba', 'Zuhany Zoli', 'Slag Sanyi', 'Párás Pista', 'Tócsa Tomi', 'Murva Miki', 'Kardán Karcsi', 'Itiner Ilka', 'Féktáv Feri'];
export const GAME = 'rally';
