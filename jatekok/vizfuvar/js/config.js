/* HGWS Vízfuvar – állandók, járművek, gazdaság. Koordináták: a Légi Öntözés országos vetülete (méter; x kelet, z dél, y fel). */
export const GAME = 'vizfuvar';
export const SZIN = { sarga: 0xf2c230, zold: 0x2f9e4f, kek: 0x2aa7d9, feher: 0xf3f1ea, sotet: 0x2a2f36, fem: 0x9aa3ad, krom: 0xd9dde2, piros: 0xd9413a, fekete: 0x15181c, gumi: 0x1b1c1e };
import { TOVABBI, ARANY_HELYEK } from './jarmuadat.js?v=202612112120';
import { meretAlkalmaz } from './jarmumodell.js?v=202612112120';
export { ARANY_HELYEK };
export const BALLON_KG = 20.5;   // egy 20 literes ballon tömege (víz + palack)

/* Járművek. fiz: 'moped' (saját kétkerekű) | 'auto' (raycast kerekes).
   Motor: nyomatékgörbe [ford/perc, Nm], áttételek, főáttétel; fék: maximális fékerő tengelyenként (N); kormány: max. szög (rad) és sebesség (rad/s).
   A gyári színek a korhű választék; az első szín a HGWS fényezés. */
export const JARMUVEK = [
  { id: 'babetto', nev: 'Babettó', tipus: 'Moped', kat: 'moped', engedely: 'B', uzem: 'keverek', tartaly: 0, ag: 'retro', ar: 0, kezdo: 1, fiz: 'moped', tomeg: 46, ballon: 1, tank: 3.5, fogy: 2.0, keverek: 1,
    teljesitmeny: 1300, vmax: 40 / 3.6, leiras: 'Jawa Babetta jellegű kétütemű moped. A csomagtartón egyetlen ballon fér el. Emelkedőn segíts pedálozással!',
    szinek: [['HGWS', 0xf2c230, 0x2f9e4f], ['Piros', 0xb8322b, 0xe9e2d2], ['Kék', 0x2f5f9e, 0xe9e2d2], ['Zöld', 0x3e7a3a, 0xe9e2d2]] },
  { id: 'rigo', nev: 'Rigó-13', tipus: 'Moped', kat: 'moped', engedely: 'B', uzem: 'keverek', tartaly: 0, ag: 'retro', ar: 0, kezdo: 1, fiz: 'moped', tomeg: 52, ballon: 2, tank: 4.5, fogy: 2.2, keverek: 1,
    teljesitmeny: 1200, vmax: 38 / 3.6, leiras: 'Riga jellegű moped kis oldalkosárral: két ballon fér rá. Kicsit lassabb, de stabilabb.',
    szinek: [['HGWS', 0xf2c230, 0x2f9e4f], ['Bordó', 0x7a2430, 0xd8d2c2], ['Világoskék', 0x6fa3c8, 0xd8d2c2], ['Narancs', 0xd9762b, 0xd8d2c2]] },
  { id: 'trabo', nev: 'Trabó 601', tipus: 'Személyautó', kat: 'szemely', engedely: 'B', uzem: 'keverek', tartaly: 0, felt: { fuvar: 1 }, ag: 'retro', ar: 24000, vmax: 100 / 3.6, fiz: 'auto', tomeg: 615, ballon: 12, tank: 24, fogy: 7.2, keverek: 1,
    leiras: 'Trabant jellegű kétütemű kisautó: ballonok a hátsó ülésen és a csomagtartóban. Rugózik a tehertől, gyengén fékez, nincs szervókormány.',
    meret: [1.5, 1.44, 3.56], tengelytav: 2.02, nyomtav: 1.22, kerekR: .28, sulypont: .52,
    motor: { gorbe: [[800, 30], [1500, 42], [2500, 52], [3000, 54], [3800, 50], [4200, 45], [4700, 30]], alap: 850, piros: 4600, gears: [4.08, 2.32, 1.52, 1.103], hatra: 3.83, fo: 4.33, kezi: 1, hajt: 'elso', motorfek: 18 },
    fek: { max: 5200, elso: .62, abs: 0, kezifek: 2400 }, kormany: { max: .58, seb: 1.6, szervo: 0 }, rugo: { frek: 1.25, csill: .32, ut: .2 }, gumi: { mu: .95 }, legellenallas: .5 * 1.2 * .5 * 1.8,
    szinek: [['HGWS', 0xf2c230, 0x2f9e4f], ['Papyrusweiß', 0xe8e2cf, 0xe8e2cf], ['Delfinkék', 0x6f93b5, 0xe8e2cf], ['Tundragrün', 0x7f8f63, 0xe8e2cf], ['Bordó', 0x7a2430, 0xe8e2cf]] },
  ...TOVABBI,
];
meretAlkalmaz(JARMUVEK);   // a letöltött modellek méretei
export const JARMU = Object.fromEntries(JARMUVEK.map(j => [j.id, j]));

/* Gazdaság (Ft) */
export const GAZD = {
  kezdoPenz: 3000,
  ballonAr: 120,              // a telephelyen egy ballon töltése
  benzinAr: 620, keverekFelar: 40,   // Ft/l; a kétüteműhöz olaj is kell a keverékhez
  fuvarAlap: 1400, fuvarKm: 260, fuvarBallon: 520,   // díj: alap + km·tarifa + ballononként
  keses: .35, serules: .5,   // levonások aránya
  elsoFuvar: 2500,
  dieselAr: 640, villanyAr: 95,     // Ft/l, Ft/kWh (a telephelyen a napelemes töltés ingyenes)
  tartalyAlap: 3000, tartalyKm: 300, tartalyKmL: .1, tartalyL: 2.2,   // ömlesztett víz díja: alap + km·(tarifa + liter·szorzó) + liter·díj
};
/* kategóriák és engedélyek */
export const KATEGORIAK = [['moped', 'Mopedek'], ['szemely', 'Személyautók'], ['furgon', 'Furgonok'], ['teher', 'Teherautók'], ['nyerges', 'Nyerges vontatók'], ['kulonleges', 'Mezőgazdasági és különleges'], ['titkos', 'Titkos']];
export const ENGEDELYEK = {
  B: { nev: 'B – személyautó és furgon', ar: 0, alap: 1 },
  T: { nev: 'T – mezőgazdasági vontató', ar: 40000, felt: { fuvar: 10 } },
  C: { nev: 'C – tehergépkocsi', ar: 150000, felt: { fuvar: 18 } },
  CE: { nev: 'C+E – nyerges szerelvény', ar: 450000, felt: { fuvar: 70 }, kell: 'C' },
  K: { nev: 'Katonai jármű forgalomba helyezése', ar: 600000, felt: { fuvar: 55 }, kell: 'C' } };
/* cégfejlesztések: szintenként ár és hatás */
export const FEJLESZTESEK = {
  garazs: { nev: 'Garázs', ikon: '🏗️', leiras: 'Több jármű fér el a telephelyen. A 3. szinttől kamionbeálló is van (nyerges szerelvényekhez).', szintek: [[0, 'Kis garázs', 'legfeljebb 4 jármű'], [40000, 'Bővített garázs', 'legfeljebb 8 jármű'], [180000, 'Csarnok kamionbeállóval', 'legfeljebb 14 jármű, nyerges szerelvények'], [650000, 'Flottatelep', 'legfeljebb 22 jármű'], [2200000, 'Logisztikai központ', 'legfeljebb 40 jármű']], hely: [4, 8, 14, 22, 40] },
  toltes: { nev: 'Ballontöltő', ikon: '🫙', leiras: 'Olcsóbb és gyorsabb ballontöltés.', szintek: [[0, 'Kézi töltés', '120 Ft / ballon'], [25000, 'Töltőpult', '100 Ft / ballon'], [90000, 'Töltősor', '80 Ft / ballon'], [300000, 'Töltőgépsor', '60 Ft / ballon']], ar: [120, 100, 80, 60] },
  tartaly: { nev: 'Tartálytöltő állomás', ikon: '🚰', leiras: 'Ömlesztett víz a tartálykocsiknak. Nélküle nincs tartályos fuvar.', szintek: [[0, 'Nincs', 'tartályos fuvar nem vállalható'], [80000, 'Töltőoszlop', '0,35 Ft / liter'], [250000, 'Nagy töltőállás', '0,25 Ft / liter, gyorsabb'], [700000, 'Saját kút és víztorony', '0,15 Ft / liter, a leggyorsabb']], ar: [0, .35, .25, .15], seb: [0, 400, 800, 1600] },
  iroda: { nev: 'Diszpécseriroda', ikon: '🏢', leiras: 'Több és jobban fizető ajánlat, több sofőr.', szintek: [[0, 'Asztal a garázsban', '6 ajánlat, 3 sofőr'], [60000, 'Iroda', '8 ajánlat, +5 % díj, 6 sofőr'], [250000, 'Diszpécserközpont', '10 ajánlat, +10 % díj, 10 sofőr'], [900000, 'Logisztikai iroda', '12 ajánlat, +15 % díj, 15 sofőr']], ajanlat: [6, 8, 10, 12], dij: [1, 1.05, 1.1, 1.15], sofor: [3, 6, 10, 15] },
  muhely: { nev: 'Műhely', ikon: '🔧', leiras: 'Javítás a telephelyen, a 2. szinttől tuning (motor, fék, gumi).', szintek: [[0, 'Nincs', 'nincs javítás'], [50000, 'Szerelőakna', 'javítás'], [200000, 'Szervizcsarnok', 'javítás, tuning'], [600000, 'Márkaszerviz', 'fél áron javít, tuning']], javit: [0, 1, 1, .5] },
  kut: { nev: 'Üzemanyag és töltő', ikon: '⛽', leiras: 'Saját kút a telephelyen: olcsóbb tankolás, gyors töltő a villanyautóknak.', szintek: [[0, 'Sima kút', 'piaci ár'], [70000, 'Céges kút', '−15 % üzemanyag'], [300000, 'Nagykereskedelmi szerződés', '−30 % üzemanyag']], kedv: [1, .85, .7] },
  reklam: { nev: 'Marketing', ikon: '📣', leiras: 'Ismertebb cég: jobban fizető megrendelők.', szintek: [[0, 'Szájhagyomány', ''], [30000, 'Plakátok', '+5 % díj'], [120000, 'Rádióreklám a Locsoló Infóban', '+10 % díj'], [400000, 'Országos kampány', '+16 % díj']], dij: [1, 1.05, 1.1, 1.16] } };
/* tuning: szintenként az ár (a jármű árához viszonyítva) és a hatás */
export const TUNING = { motor: { nev: 'Motor', szintek: 3, ar: .12, hatas: .1 }, fek: { nev: 'Fék', szintek: 2, ar: .06, hatas: .15 }, gumi: { nev: 'Gumi', szintek: 2, ar: .07, hatas: .05 } };
/* a fizika rögzített időlépése */
export const DT = 1 / 120;
