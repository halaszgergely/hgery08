/* HGWS Vízfuvar – a flotta további járművei (a Babettó, a Rigó-13 és a Trabó 601 a config.js-ben).
   A műszaki adatok a valódi minták nyilvános adatait követik (tömeg, teljesítmény, nyomaték, végsebesség, fokozatok); a nevek kitalált paródiák.
   kat: szemely | furgon | teher | nyerges | kulonleges | titkos · engedely: B | C | CE | T | K (katonai)
   ballon: ennyi 20 literes ballon fér el · tartaly: ömlesztett víz literben (pótkocsis járműnél a pótkocsié)
   felt: { fuvar } – ennyi teljesített fuvar után vehető meg · uzem: benzin | diesel | keverek | villany */

const TAU = Math.PI * 2;
/* nyomatékgörbe a csúcsadatokból: nm @ nmF, kw @ kwF, leszabályozás piros-nál */
function gorbe(nm, nmF, kw, kwF, alap, piros, villany) {
  const Tp = kw * 1000 / (kwF * TAU / 60);
  if (villany) { const alapF = kw * 1000 / nm * 60 / TAU, out = [[0, nm], [alapF, nm]]; for (const f of [1.5, 2.2, 3.2, 4.5]) if (alapF * f < piros) out.push([alapF * f, kw * 1000 / (alapF * f * TAU / 60)]); out.push([piros, kw * 1000 / (piros * TAU / 60) * .9]); return out; }   /* villanymotor: állandó nyomaték, aztán állandó teljesítmény */
  return [[alap * .9, nm * .62], [(alap + nmF) / 2, nm * .86], [nmF, nm], [(nmF + kwF) / 2, Math.max(Tp, (nm + Tp) / 2)], [kwF, Tp], [piros, Tp * .86], [piros * 1.06, Tp * .45]]; }
/* motor és váltó: a legfelső fokozat a végsebességet adja a leszabályozás közelében, a többi mértani sorban */
function motor(o, r, vmax) { const n = o.n || 5, top = (o.piros * .96 / 60 * TAU) * r / (vmax / 3.6), spread = o.spread || 3.6, gears = [];
  for (let i = 0; i < n; i++) gears.push(+(top * spread ** ((n - 1 - i) / Math.max(1, n - 1))).toFixed(3));
  return { gorbe: gorbe(o.nm, o.nmF, o.kw, o.kwF, o.alap || 800, o.piros, o.villany), alap: o.villany ? 250 : (o.alap || 800), piros: o.piros, gears, hatra: +(gears[0] * 1.05).toFixed(3), fo: 1, kezi: 1, hajt: o.hajt || 'hatso', motorfek: o.motorfek ?? Math.round(o.nm * .12), villany: o.villany ? 1 : 0 }; }

/* egy jármű: alapértékek + egyedi adatok */
function J(o) {
  const m = o.tomeg + (o.tartaly && !o.potkocsi ? o.tartaly * .12 : 0), r = o.kerekR, kat = o.kat;
  const nehez = kat === 'teher' || kat === 'nyerges' || o.forma === 'busz';
  return {
    fiz: 'auto', ag: 'retro', ballon: 0, tartaly: 0, keverek: o.uzem === 'keverek' ? 1 : 0, ...o,
    motor: motor(o.m, r, o.vmax), vmax: o.vmax / 3.6,
    fek: { max: Math.round((o.tomeg + (o.tartaly || o.ballon * 20.5) * (o.potkocsi ? .25 : 1)) * 9.81 * (o.fekK || .62)), elso: o.fekElso || (nehez ? .55 : .62), abs: o.ag === 'modern' ? 1 : 0, kezifek: Math.round(m * 9.81 * .35) },
    kormany: { max: o.kormMax || (nehez ? .62 : .58), seb: o.kormSeb || (nehez ? 1.05 : o.ag === 'modern' ? 2.2 : 1.6), szervo: o.ag === 'modern' || nehez ? 1 : 0 },
    rugo: { frek: o.rugoF || (nehez ? 1.45 : 1.3), csill: o.csill || (nehez ? .38 : .32), ut: o.rugoUt || (nehez ? .24 : .2) },
    gumi: { mu: o.mu || (o.ag === 'modern' ? 1.05 : .95) },
    legellenallas: .5 * 1.2 * (o.cd || .42) * o.meret[0] * o.meret[1] * .85 };
}
const HGWS = ['HGWS', 0xf2c230, 0x2f9e4f];

export const TOVABBI = [
  /* ---------------- személyautók ---------------- */
  J({ id: 'kispolszki', nev: 'Kispolszki 126', tipus: 'Személyautó', kat: 'szemely', engedely: 'B', ar: 19000, felt: { fuvar: 3 }, uzem: 'benzin', tomeg: 580, ballon: 8, tank: 21, fogy: 5.8, vmax: 105,
    leiras: 'A „kispolszki”: hátsó motoros törpe, 24 lóerővel. Kevés fér bele, de mindenhol elfér, és alig fogyaszt.',
    meret: [1.38, 1.34, 3.05], tengelytav: 1.84, nyomtav: 1.14, kerekR: .27, sulypont: .48, cd: .43,
    m: { nm: 39, nmF: 3400, kw: 17.6, kwF: 5000, alap: 850, piros: 5400, n: 4, spread: 3.8 }, forma: 'kispolszki',
    szinek: [HGWS, ['Piros', 0xb8322b, 0xe9e2d2], ['Krém', 0xe6dcc0, 0xe6dcc0], ['Égszínkék', 0x7eaed2, 0xe9e2d2], ['Pisztácia', 0xa6c27a, 0xe9e2d2]] }),
  J({ id: 'vartburg', nev: 'Vartburg 353', tipus: 'Személyautó', kat: 'szemely', engedely: 'B', ar: 38000, felt: { fuvar: 6 }, uzem: 'keverek', tomeg: 920, ballon: 16, tank: 44, fogy: 9.5, vmax: 130,
    leiras: 'Háromhengeres kétütemű, nagy csomagtartós szedán. Füstöl, pöfög, de sokat elbír.',
    meret: [1.64, 1.42, 4.22], tengelytav: 2.45, nyomtav: 1.3, kerekR: .3, sulypont: .52, cd: .45, hajt: 'elso',
    m: { nm: 98, nmF: 3000, kw: 37, kwF: 4250, alap: 800, piros: 4600, n: 4, spread: 3.6, hajt: 'elso' }, forma: 'szedan', fp: { orr: .9, far: .95, uvegH: .42, szogletes: 5.5, csik: 0 },
    szinek: [HGWS, ['Kőszürke', 0x9a9c98, 0xe9e2d2], ['Mustár', 0xc9a13a, 0xe9e2d2], ['Tengerkék', 0x2e5f8a, 0xe9e2d2], ['Pirosas barna', 0x8a3b2a, 0xe9e2d2]] }),
  J({ id: 'lado', nev: 'Lado 2107', tipus: 'Személyautó', kat: 'szemely', engedely: 'B', ar: 52000, felt: { fuvar: 10 }, uzem: 'benzin', tomeg: 1030, ballon: 16, tank: 39, fogy: 9, vmax: 150,
    leiras: 'Hátsókerekes, krómos orrú, szögletes szedán – a nagypapa büszkesége. Elnyűhetetlen, csak a fékek fáradnak.',
    meret: [1.62, 1.44, 4.13], tengelytav: 2.42, nyomtav: 1.36, kerekR: .29, sulypont: .52, cd: .48,
    m: { nm: 104, nmF: 3400, kw: 53, kwF: 5600, alap: 800, piros: 6000, n: 5, spread: 3.7 }, forma: 'szedan', fp: { orr: 1, far: .9, uvegH: .4, szogletes: 7, krom: 1 },
    szinek: [HGWS, ['Fehér', 0xeeeae0, 0xeeeae0], ['Vajszín', 0xe2d29a, 0xe2d29a], ['Cseresznye', 0x8a1f2b, 0xe9e2d2], ['Szürkéskék', 0x5f7388, 0xe9e2d2]] }),
  J({ id: 'niva', nev: 'Lado Niva', tipus: 'Terepjáró', kat: 'szemely', engedely: 'B', ar: 68000, felt: { fuvar: 14 }, uzem: 'benzin', tomeg: 1210, ballon: 14, tank: 42, fogy: 11, vmax: 137,
    leiras: 'Állandó összkerékhajtás, rövid túlnyúlások. Földúton, mezőn, havon is odaér a ballonokkal.',
    meret: [1.68, 1.64, 3.74], tengelytav: 2.2, nyomtav: 1.43, kerekR: .34, sulypont: .62, cd: .52, mu: 1, rugoUt: .26,
    m: { nm: 127, nmF: 4000, kw: 59, kwF: 5400, alap: 800, piros: 5800, n: 5, spread: 4.4, hajt: 'ossz' }, forma: 'niva', terep: 1,
    szinek: [HGWS, ['Khaki', 0x7a7a55, 0x7a7a55], ['Narancs', 0xd2702c, 0xe9e2d2], ['Fehér', 0xeeeae0, 0xeeeae0], ['Mélyzöld', 0x2f4a32, 0xe9e2d2]] }),
  J({ id: 'skodo', nev: 'Skodó 120', tipus: 'Személyautó', kat: 'szemely', engedely: 'B', ar: 45000, felt: { fuvar: 8 }, uzem: 'benzin', tomeg: 875, ballon: 12, tank: 37, fogy: 8.2, vmax: 140,
    leiras: 'Hátul a motor, elöl a csomagtartó: a ballonok az orrba és a hátsó ülésre kerülnek. Csúszós úton fürge a fara.',
    meret: [1.6, 1.4, 4.16], tengelytav: 2.4, nyomtav: 1.28, kerekR: .29, sulypont: .5, cd: .45, fekElso: .55,
    m: { nm: 85, nmF: 3250, kw: 43, kwF: 5200, alap: 800, piros: 5800, n: 4, spread: 3.6 }, forma: 'szedan', fp: { orr: .95, far: 1.05, uvegH: .41, szogletes: 6, farmotor: 1 },
    szinek: [HGWS, ['Okker', 0xc98c2a, 0xe9e2d2], ['Fehér', 0xeeeae0, 0xeeeae0], ['Királykék', 0x2b4b9a, 0xe9e2d2], ['Mohazöld', 0x55703a, 0xe9e2d2]] }),
  J({ id: 'szvift', nev: 'Szuzuki Szvift', tipus: 'Személyautó', kat: 'szemely', ag: 'modern', engedely: 'B', ar: 120000, felt: { fuvar: 25 }, uzem: 'benzin', tomeg: 890, ballon: 14, tank: 37, fogy: 5.6, vmax: 180,
    leiras: 'Modern kisautó ABS-szel és szervókormánnyal: könnyű, fürge, takarékos. Városban verhetetlen.',
    meret: [1.73, 1.5, 3.85], tengelytav: 2.45, nyomtav: 1.5, kerekR: .3, sulypont: .52, cd: .33,
    m: { nm: 120, nmF: 4400, kw: 66, kwF: 6000, alap: 750, piros: 6500, n: 5, spread: 3.5, hajt: 'elso' }, forma: 'ferde', fp: { modern: 1 },
    szinek: [HGWS, ['Sportsárga', 0xf2d22e, 0x15181c], ['Gyöngyfehér', 0xf2f1ec, 0x15181c], ['Lángvörös', 0xc41f2a, 0x15181c], ['Grafit', 0x3d4148, 0x15181c]] }),
  J({ id: 'asztra', nev: 'Opál Asztra Kombi', tipus: 'Kombi', kat: 'szemely', ag: 'modern', engedely: 'B', ar: 180000, felt: { fuvar: 35 }, uzem: 'diesel', tomeg: 1350, ballon: 26, tank: 52, fogy: 5.2, vmax: 200,
    leiras: 'Dízel kombi hatalmas csomagtérrel és nyomatékos motorral. A családi ballonszállító.',
    meret: [1.81, 1.5, 4.7], tengelytav: 2.68, nyomtav: 1.55, kerekR: .32, sulypont: .55, cd: .32,
    m: { nm: 300, nmF: 1750, kw: 81, kwF: 3800, alap: 800, piros: 4600, n: 6, spread: 4.2, hajt: 'elso' }, forma: 'kombi', fp: { modern: 1 },
    szinek: [HGWS, ['Ezüst', 0xb8bcc2, 0x15181c], ['Fekete', 0x16181c, 0x15181c], ['Óceánkék', 0x1e4a7a, 0x15181c], ['Fehér', 0xf0efea, 0x15181c]] }),

  /* ---------------- furgonok, kisteherautók ---------------- */
  J({ id: 'barkasz', nev: 'Barkasz B1000', tipus: 'Kisbusz', kat: 'furgon', engedely: 'B', ar: 85000, felt: { fuvar: 12 }, uzem: 'keverek', tomeg: 1150, ballon: 40, tank: 47, fogy: 12, vmax: 100,
    leiras: 'Elsőkerekes, kétütemű dobozos kisbusz: tolóajtó mögött 40 ballon fér el. Lassú, de bírja.',
    meret: [1.82, 1.94, 4.4], tengelytav: 2.4, nyomtav: 1.4, kerekR: .32, sulypont: .72, cd: .52, rugoF: 1.35,
    m: { nm: 93, nmF: 3000, kw: 33, kwF: 4000, alap: 800, piros: 4500, n: 4, spread: 4.2, hajt: 'elso' }, forma: 'barkasz',
    szinek: [HGWS, ['Krém–kék', 0xe2d8b8, 0x3f6aa0], ['Postasárga', 0xe8b923, 0xe8b923], ['Mentő', 0xeeeae0, 0xc0282a], ['Világoskék', 0x8bb3d4, 0xeeeae0]] }),
  J({ id: 'uaz', nev: 'UÁZ Buhanka', tipus: 'Terepjáró furgon', kat: 'furgon', engedely: 'B', ar: 110000, felt: { fuvar: 18 }, uzem: 'benzin', tomeg: 1800, ballon: 36, tank: 56, fogy: 16, vmax: 115,
    leiras: 'A „cipó”: összkerekes, magas hasú furgon. Ahol a többi elakad, ott indul el igazán.',
    meret: [1.94, 2.06, 4.36], tengelytav: 2.3, nyomtav: 1.45, kerekR: .38, sulypont: .82, cd: .55, mu: 1, rugoUt: .28,
    m: { nm: 166, nmF: 2400, kw: 56, kwF: 4000, alap: 750, piros: 4400, n: 4, spread: 5, hajt: 'ossz' }, forma: 'uaz', terep: 1,
    szinek: [HGWS, ['Katonazöld', 0x55603d, 0x55603d], ['Szürke–fehér', 0xd8d6cc, 0x8a8c88], ['Narancs', 0xd2702c, 0xeeeae0], ['Égkék', 0x5f8fb8, 0xeeeae0]] }),
  J({ id: 'robor', nev: 'Robor LO', tipus: 'Kisteherautó', kat: 'furgon', engedely: 'C', ar: 160000, felt: { fuvar: 22 }, uzem: 'diesel', tomeg: 3400, ballon: 90, tank: 80, fogy: 17, vmax: 80,
    leiras: 'Dobozos felépítményes kisteher, homlokfalas fülkével. Egy egész raktárnyi ballont elvisz.',
    meret: [2.38, 2.95, 5.76], tengelytav: 3.03, nyomtav: 1.7, kerekR: .45, sulypont: 1, cd: .7,
    m: { nm: 230, nmF: 1600, kw: 55, kwF: 2800, alap: 650, piros: 3000, n: 5, spread: 6 }, forma: 'robor',
    szinek: [HGWS, ['Szürkéskék', 0x5f7388, 0xc9c6b8], ['Narancs', 0xd2702c, 0xc9c6b8], ['Zöld', 0x3e6a3a, 0xc9c6b8], ['Piros', 0xa42a24, 0xc9c6b8]] }),
  J({ id: 'tranzit', nev: 'Fórd Tranzit', tipus: 'Furgon', kat: 'furgon', ag: 'modern', engedely: 'B', ar: 240000, felt: { fuvar: 30 }, uzem: 'diesel', tomeg: 2100, ballon: 80, tank: 80, fogy: 9, vmax: 160,
    leiras: 'Modern, magas tetős furgon: gyors, kényelmes, rengeteg ballon fér bele.',
    meret: [2.06, 2.5, 5.53], tengelytav: 3.3, nyomtav: 1.72, kerekR: .35, sulypont: .85, cd: .38,
    m: { nm: 385, nmF: 1750, kw: 96, kwF: 3500, alap: 750, piros: 4200, n: 6, spread: 5 }, forma: 'furgon', fp: { orr: .95, teto: 2.5 },
    szinek: [HGWS, ['Fehér', 0xf2f1ec, 0x2a2e33], ['Ezüst', 0xb8bcc2, 0x2a2e33], ['Kék', 0x1f4fa0, 0x2a2e33], ['Fekete', 0x16181c, 0x2a2e33]] }),
  J({ id: 'dali', nev: 'Ivekó Dáli', tipus: 'Kisteherautó', kat: 'furgon', ag: 'modern', engedely: 'B', ar: 320000, felt: { fuvar: 40 }, uzem: 'diesel', tomeg: 2800, ballon: 120, tank: 90, fogy: 11, vmax: 150,
    leiras: 'Létraalvázas, hátsókerekes nagy furgon. Tele rakva is húz – 120 ballon egyszerre.',
    meret: [2.2, 2.75, 6.1], tengelytav: 3.75, nyomtav: 1.75, kerekR: .37, sulypont: .95, cd: .42,
    m: { nm: 430, nmF: 1500, kw: 132, kwF: 3500, alap: 700, piros: 3900, n: 8, spread: 5.5 }, forma: 'furgon', fp: { orr: 1.05, teto: 2.75, duplagumi: 1 },
    szinek: [HGWS, ['Fehér', 0xf2f1ec, 0x2a2e33], ['Iveco-kék', 0x1c3c7a, 0x2a2e33], ['Piros', 0xb51f22, 0x2a2e33], ['Antracit', 0x3a3e44, 0x2a2e33]] }),
  J({ id: 'efurgon', nev: 'HGWS e-Furgon', tipus: 'Elektromos furgon', kat: 'furgon', ag: 'modern', engedely: 'B', ar: 450000, felt: { fuvar: 55 }, uzem: 'villany', tomeg: 2600, ballon: 100, tank: 75, fogy: 26, vmax: 130,
    leiras: 'A HGWS saját elektromos furgonja: csendes, azonnal húz, és a telephelyen ingyen napelemes áramot tankol.',
    meret: [2.1, 2.6, 5.9], tengelytav: 3.6, nyomtav: 1.74, kerekR: .36, sulypont: .8, cd: .33,
    m: { nm: 400, nmF: 4000, kw: 150, kwF: 4000, piros: 12000, n: 1, villany: 1, motorfek: 160 }, forma: 'furgon', fp: { orr: .85, teto: 2.6, villany: 1 },
    szinek: [HGWS, ['Jégfehér', 0xf4f6f6, 0x2aa7d9], ['Víztiszta', 0x2aa7d9, 0xf4f6f6], ['Lomb', 0x2f9e4f, 0xf4f6f6], ['Éjfekete', 0x15181c, 0x2aa7d9]] }),

  /* ---------------- tartálykocsik, teherautók ---------------- */
  J({ id: 'csepol', nev: 'Csepöl D-344', tipus: 'Tartálykocsi', kat: 'teher', engedely: 'C', ar: 220000, felt: { fuvar: 20 }, uzem: 'diesel', tomeg: 4800, tartaly: 4000, tank: 120, fogy: 24, vmax: 70,
    leiras: 'Orros, hátsókerekes magyar teherautó tartállyal. A ballon helyett itt már ömlesztve megy a víz.',
    meret: [2.4, 2.55, 6.6], tengelytav: 3.8, nyomtav: 1.8, kerekR: .48, sulypont: 1.05, cd: .8,
    m: { nm: 280, nmF: 1400, kw: 63, kwF: 2400, alap: 600, piros: 2600, n: 5, spread: 7 }, forma: 'orros', fp: { orr: 1.6, kerekiv: 1, felep: 'tartaly' },
    szinek: [HGWS, ['Csepel-kék', 0x3f6aa0, 0xc9c6b8], ['Piros', 0xa42a24, 0xc9c6b8], ['Szürke', 0x8a8c88, 0xc9c6b8], ['Zöld', 0x4f6a3a, 0xc9c6b8]] }),
  J({ id: 'ife', nev: 'IFE W50', tipus: 'Tartálykocsi', kat: 'teher', engedely: 'C', ar: 300000, felt: { fuvar: 28 }, uzem: 'diesel', tomeg: 6100, tartaly: 5000, tank: 150, fogy: 26, vmax: 90,
    leiras: 'Homlokfalas, kerek lámpás keletnémet teherautó. Nagy hasmagasság, jól bírja a földutakat is.',
    meret: [2.5, 2.9, 7.1], tengelytav: 3.7, nyomtav: 1.83, kerekR: .5, sulypont: 1.1, cd: .8,
    m: { nm: 380, nmF: 1400, kw: 92, kwF: 2300, alap: 600, piros: 2500, n: 5, spread: 7 }, forma: 'homlok', fp: { fulke: 'ifa', felep: 'tartaly' },
    szinek: [HGWS, ['Zöld', 0x4a6a3a, 0x8c8a82], ['Piros', 0xa42a24, 0x8c8a82], ['Sárga', 0xd9b02a, 0x8c8a82], ['Kék', 0x2e5a8a, 0x8c8a82]] }),
  J({ id: 'zul', nev: 'Zül-130 Locsolóautó', tipus: 'Locsolóautó', kat: 'teher', engedely: 'C', ar: 380000, felt: { fuvar: 35 }, uzem: 'benzin', tomeg: 4300, tartaly: 6000, tank: 170, fogy: 34, vmax: 90,
    leiras: 'V8-as benzines utcamosó, elöl szórócsővel. Lefejtéskor szélesen locsol – a HGWS kedvence.',
    meret: [2.5, 2.4, 6.7], tengelytav: 3.8, nyomtav: 1.8, kerekR: .48, sulypont: 1.05, cd: .8,
    m: { nm: 402, nmF: 2000, kw: 110, kwF: 3200, alap: 600, piros: 3400, n: 5, spread: 7 }, forma: 'orros', fp: { orr: 1.75, zil: 1, felep: 'tartaly', locsolo: 1 },
    szinek: [HGWS, ['Narancs', 0xe07020, 0xd8d6cc], ['Égkék', 0x5f8fb8, 0xd8d6cc], ['Zöld', 0x3e6a3a, 0xd8d6cc], ['Fehér', 0xeeeae0, 0x5f8fb8]] }),
  J({ id: 'krasz', nev: 'Krász 255', tipus: 'Terepjáró tartálykocsi', kat: 'teher', engedely: 'C', ar: 820000, felt: { fuvar: 75 }, uzem: 'diesel', tomeg: 11900, tartaly: 9000, tank: 330, fogy: 42, vmax: 71,
    leiras: 'Hatkerék-hajtású, orros szovjet óriás V8-as dízellel. Lassú és szomjas, de sárban, havon, szántón is átviszi a 9000 litert.',
    meret: [2.75, 2.94, 8.65], tengelytav: 5.3, nyomtav: 2.16, kerekR: .66, sulypont: 1.2, cd: .9, tandem: 1.4, mu: 1.12, rugoUt: .3,
    m: { nm: 882, nmF: 1500, kw: 176, kwF: 2100, alap: 600, piros: 2250, n: 10, spread: 9, hajt: 'ossz' }, forma: 'orros', fp: { orr: 1.9, felep: 'tartaly', kraz: 1 }, terep: 1,
    szinek: [HGWS, ['Katonazöld', 0x55603d, 0x55603d], ['Kék', 0x2e5a8a, 0xd8d6cc], ['Narancs', 0xe07020, 0xd8d6cc]] }),
  J({ id: 'kamasz', nev: 'Kamasz 5320', tipus: 'Tartálykocsi', kat: 'teher', engedely: 'C', ar: 600000, felt: { fuvar: 50 }, uzem: 'diesel', tomeg: 7100, tartaly: 8000, tank: 250, fogy: 33, vmax: 85,
    leiras: 'V8-as dízel, három tengely, billenőfülke. A keleti utak ura – 8000 liter vízzel.',
    meret: [2.5, 3.1, 7.6], tengelytav: 4.4, nyomtav: 1.95, kerekR: .52, sulypont: 1.15, cd: .85, tandem: 1.32,
    m: { nm: 637, nmF: 1500, kw: 154, kwF: 2600, alap: 600, piros: 2700, n: 10, spread: 8 }, forma: 'homlok', fp: { fulke: 'kamaz', felep: 'tartaly' },
    szinek: [HGWS, ['Kamaz-kék', 0x2b5a9a, 0xd8d6cc], ['Narancs', 0xe07020, 0xd8d6cc], ['Katonazöld', 0x55603d, 0x55603d], ['Piros', 0xb51f22, 0xd8d6cc]] }),
  J({ id: 'unimok', nev: 'Unimók', tipus: 'Terepjáró teherautó', kat: 'teher', ag: 'modern', engedely: 'C', ar: 900000, felt: { fuvar: 70 }, uzem: 'diesel', tomeg: 7500, tartaly: 3000, tank: 200, fogy: 28, vmax: 90,
    leiras: 'Portáltengelyes, összkerekes csodaszerkezet. Szántóföldre, hegyre, patakon át is elviszi a tartályt.',
    meret: [2.3, 2.9, 5.9], tengelytav: 3.25, nyomtav: 1.86, kerekR: .6, sulypont: 1.05, cd: .8, mu: 1.12, rugoUt: .32,
    m: { nm: 900, nmF: 1300, kw: 170, kwF: 2200, alap: 650, piros: 2400, n: 8, spread: 9, hajt: 'ossz' }, forma: 'unimog', fp: { felep: 'tartaly' }, terep: 1,
    szinek: [HGWS, ['Unimog-sárga', 0xf0b818, 0x2a2e33], ['Fehér', 0xf2f1ec, 0x2a2e33], ['Narancs', 0xe46c1c, 0x2a2e33], ['Erdőzöld', 0x2f4a32, 0x2a2e33]] }),
  J({ id: 'men', nev: 'MEN TGZ', tipus: 'Tartálykocsi', kat: 'teher', ag: 'modern', engedely: 'C', ar: 1400000, felt: { fuvar: 90 }, uzem: 'diesel', tomeg: 9800, tartaly: 12000, tank: 300, fogy: 34, vmax: 90,
    leiras: 'Modern háromtengelyes tartálykocsi automata váltóval, ABS-szel. Nagy, kényelmes, megbízható.',
    meret: [2.55, 3.35, 9.2], tengelytav: 5.1, nyomtav: 2.04, kerekR: .54, sulypont: 1.2, cd: .75, tandem: 1.36,
    m: { nm: 2100, nmF: 1100, kw: 324, kwF: 1800, alap: 600, piros: 2100, n: 12, spread: 12 }, forma: 'homlok', fp: { fulke: 'modern', felep: 'tartaly' },
    szinek: [HGWS, ['Fehér', 0xf2f1ec, 0x2a2e33], ['Ezüst', 0xb8bcc2, 0x2a2e33], ['Piros', 0xb51f22, 0x2a2e33], ['Sötétkék', 0x1c2c5a, 0x2a2e33]] }),
  J({ id: 'ikarosz', nev: 'Ikarosz 260 Víztartályos', tipus: 'Átalakított busz', kat: 'teher', engedely: 'C', ar: 700000, felt: { fuvar: 60 }, uzem: 'diesel', tomeg: 9500, tartaly: 7000, tank: 250, fogy: 32, vmax: 75,
    leiras: 'Kiszolgált városi busz, az ülések helyén víztartályokkal. Hosszú, lomha, de ikonikus.',
    meret: [2.5, 3.0, 11], tengelytav: 5.4, nyomtav: 2.06, kerekR: .5, sulypont: 1.1, cd: .7, kormMax: .64,
    m: { nm: 667, nmF: 1400, kw: 141, kwF: 2200, alap: 600, piros: 2400, n: 5, spread: 6 }, forma: 'busz',
    szinek: [['HGWS', 0xf2c230, 0x2f9e4f], ['BKV-piros', 0xc8281f, 0xeeeae0], ['Volán-sárga', 0xe8a923, 0xeeeae0], ['Kék', 0x3a6aa8, 0xeeeae0]] }),

  /* ---------------- nyerges vontatók (tartálypótkocsival) ---------------- */
  J({ id: 'rabca', nev: 'Rábca H', tipus: 'Nyerges vontató', kat: 'nyerges', engedely: 'CE', ar: 1200000, felt: { fuvar: 80 }, uzem: 'diesel', tomeg: 7800, tartaly: 22000, tank: 400, fogy: 36, vmax: 85,
    leiras: 'Győri vontató a kilencvenes évekből, 22 000 literes tartálypótkocsival. Kemény rugózás, nagy kormány.',
    meret: [2.5, 3.2, 6.1], tengelytav: 3.7, nyomtav: 2.0, kerekR: .53, sulypont: 1.15, cd: .85,
    m: { nm: 1500, nmF: 1200, kw: 240, kwF: 1900, alap: 600, piros: 2100, n: 12, spread: 11 }, forma: 'vontato', fp: { fulke: 'raba' },
    potkocsi: { tip: 'tartaly', L: 7.4, hossz: 11.5, tomeg: 6500, tengely: 3 },
    szinek: [HGWS, ['Rába-piros', 0xb51f22, 0xd8d6cc], ['Fehér', 0xeeeae0, 0x3a3e44], ['Kék', 0x2e5a8a, 0xd8d6cc], ['Zöld', 0x3e6a3a, 0xd8d6cc]] }),
  J({ id: 'szkania', nev: 'Szkánia R', tipus: 'Nyerges vontató', kat: 'nyerges', ag: 'modern', engedely: 'CE', ar: 2200000, felt: { fuvar: 110 }, uzem: 'diesel', tomeg: 8300, tartaly: 26000, tank: 600, fogy: 31, vmax: 90,
    leiras: 'A svéd király: V8-as hang, magas fülke, 26 000 liter rozsdamentes tartályban.',
    meret: [2.5, 3.9, 6.2], tengelytav: 3.7, nyomtav: 2.04, kerekR: .54, sulypont: 1.2, cd: .65,
    m: { nm: 2550, nmF: 1100, kw: 368, kwF: 1800, alap: 550, piros: 2000, n: 12, spread: 12 }, forma: 'vontato', fp: { fulke: 'scania' },
    potkocsi: { tip: 'tartaly', L: 7.6, hossz: 12, tomeg: 6800, tengely: 3 },
    szinek: [HGWS, ['Fekete', 0x16181c, 0xd8d6cc], ['Gyöngyház', 0xf2f1ec, 0x2a2e33], ['Királykék', 0x1f3f8a, 0xd8d6cc], ['Bordó', 0x6a1a24, 0xd8d6cc]] }),
  J({ id: 'volvo', nev: 'Volvó FH', tipus: 'Nyerges vontató', kat: 'nyerges', ag: 'modern', engedely: 'CE', ar: 2600000, felt: { fuvar: 130 }, uzem: 'diesel', tomeg: 8500, tartaly: 28000, tank: 700, fogy: 30, vmax: 90,
    leiras: 'Biztonság és kényelem: széles fülke, csendes motor, 28 000 literes pótkocsi.',
    meret: [2.5, 3.85, 6.1], tengelytav: 3.7, nyomtav: 2.04, kerekR: .54, sulypont: 1.2, cd: .63,
    m: { nm: 2600, nmF: 1000, kw: 397, kwF: 1700, alap: 550, piros: 1950, n: 12, spread: 12 }, forma: 'vontato', fp: { fulke: 'volvo' },
    potkocsi: { tip: 'tartaly', L: 7.6, hossz: 12.5, tomeg: 6900, tengely: 3 },
    szinek: [HGWS, ['Ezüst', 0xb8bcc2, 0x2a2e33], ['Mélykék', 0x1c2c5a, 0xd8d6cc], ['Fehér', 0xf2f1ec, 0x2a2e33], ['Narancs', 0xe46c1c, 0x2a2e33]] }),
  J({ id: 'daff', nev: 'Daff XF', tipus: 'Nyerges vontató', kat: 'nyerges', ag: 'modern', engedely: 'CE', ar: 2900000, felt: { fuvar: 150 }, uzem: 'diesel', tomeg: 8400, tartaly: 30000, tank: 700, fogy: 29, vmax: 90,
    leiras: 'Óriási fülke, a legnagyobb pótkocsi: 30 000 liter egy fordulóval. A hosszú távok bajnoka.',
    meret: [2.5, 4.0, 6.0], tengelytav: 3.6, nyomtav: 2.04, kerekR: .54, sulypont: 1.2, cd: .64,
    m: { nm: 2600, nmF: 1000, kw: 390, kwF: 1650, alap: 550, piros: 1950, n: 12, spread: 12 }, forma: 'vontato', fp: { fulke: 'daf' },
    potkocsi: { tip: 'tartaly', L: 7.8, hossz: 13, tomeg: 7100, tengely: 3 },
    szinek: [HGWS, ['Fehér', 0xf2f1ec, 0x2a2e33], ['Piros', 0xb51f22, 0xd8d6cc], ['Sötétszürke', 0x3a3e44, 0xd8d6cc], ['Sárga', 0xf2c230, 0x2a2e33]] }),
  J({ id: 'teszla', nev: 'Teszla Szemi', tipus: 'Elektromos vontató', kat: 'nyerges', ag: 'modern', engedely: 'CE', ar: 4500000, felt: { fuvar: 200 }, uzem: 'villany', tomeg: 10000, tartaly: 30000, tank: 900, fogy: 120, vmax: 105,
    leiras: 'Három villanymotor, középen ülő sofőr, elképesztő gyorsulás tele tartállyal is. A jövő vízszállítója.',
    meret: [2.5, 3.9, 6.4], tengelytav: 4.0, nyomtav: 2.04, kerekR: .54, sulypont: 1.1, cd: .45,
    m: { nm: 7000, nmF: 3000, kw: 800, kwF: 3000, piros: 9000, n: 1, villany: 1, motorfek: 2500 }, forma: 'vontato', fp: { fulke: 'tesla' },
    potkocsi: { tip: 'tartaly', L: 7.8, hossz: 13, tomeg: 7100, tengely: 3 },
    szinek: [HGWS, ['Fehér', 0xf4f6f6, 0x15181c], ['Fekete', 0x16181c, 0x15181c], ['Ezüst', 0xb8bcc2, 0x15181c], ['Piros', 0xb51f22, 0x15181c]] }),

  /* ---------------- mezőgazdasági és különleges ---------------- */
  J({ id: 'belarusz', nev: 'Bélarusz MTZ-80 + lajt', tipus: 'Traktor', kat: 'kulonleges', engedely: 'T', ar: 150000, felt: { fuvar: 15 }, uzem: 'diesel', tomeg: 3200, tartaly: 4000, tank: 130, fogy: 30, vmax: 34,
    leiras: 'A magyar mezők igáslova, egytengelyes 4000 literes lajttal. Lassú, de a szántóföldre is betalál.',
    meret: [1.97, 2.8, 3.85], tengelytav: 2.37, nyomtav: 1.6, kerekR: .74, sulypont: .95, cd: 1, mu: 1.05, rugoF: 1.8, csill: .45, rugoUt: .16, kormMax: .7, kormSeb: 1.3,
    m: { nm: 300, nmF: 1500, kw: 59, kwF: 2200, alap: 650, piros: 2300, n: 9, spread: 4.2 }, forma: 'traktor', fp: { mtz: 1, elsoR: .48 },
    potkocsi: { tip: 'lajt', L: 4.4, hossz: 5, tomeg: 1300, tengely: 1 }, terep: 1,
    szinek: [['MTZ-piros', 0xc0281f, 0xeeeae0], ['HGWS', 0xf2c230, 0x2f9e4f], ['Kék', 0x2e5a8a, 0xeeeae0], ['Zöld', 0x3e6a3a, 0xeeeae0]] }),
  J({ id: 'fendo', nev: 'Fendó Vario + nagy lajt', tipus: 'Traktor', kat: 'kulonleges', ag: 'modern', engedely: 'T', ar: 1800000, felt: { fuvar: 100 }, uzem: 'diesel', tomeg: 8500, tartaly: 16000, tank: 500, fogy: 38, vmax: 50,
    leiras: 'Fokozatmentes váltós csúcstraktor, rugózott fülkével és tandemtengelyes 16 000 literes lajttal.',
    meret: [2.55, 3.4, 5.4], tengelytav: 2.98, nyomtav: 2.0, kerekR: .95, sulypont: 1.05, cd: 1, mu: 1.12, rugoF: 1.6, kormMax: .66,
    m: { nm: 1100, nmF: 1450, kw: 220, kwF: 1900, alap: 650, piros: 2100, n: 12, spread: 5, hajt: 'ossz' }, forma: 'traktor', fp: { elsoR: .74 },
    potkocsi: { tip: 'lajt', L: 6.8, hossz: 8.5, tomeg: 4800, tengely: 2 }, terep: 1,
    szinek: [['Fendt-zöld', 0x2f7a3a, 0x9aa3ad], ['HGWS', 0xf2c230, 0x2f9e4f], ['Bordó', 0x7a1a24, 0x9aa3ad], ['Ezüst', 0xb8bcc2, 0x2f7a3a]] }),
  J({ id: 'brdm', nev: 'BRDM-Úszó', tipus: 'Kétéltű páncélautó', kat: 'kulonleges', engedely: 'K', ar: 900000, felt: { fuvar: 60 }, uzem: 'benzin', tomeg: 7000, tartaly: 2000, tank: 290, fogy: 32, vmax: 95,
    leiras: 'Leszerelt kétéltű felderítő, a páncélteknőben tartállyal. Tavon, folyón át is átúszik – a hátsó vízsugárral.',
    meret: [2.35, 2.3, 5.75], tengelytav: 3.1, nyomtav: 1.84, kerekR: .55, sulypont: 1.0, cd: .9, mu: 1.05, rugoUt: .28,
    m: { nm: 255, nmF: 2000, kw: 66, kwF: 3400, alap: 600, piros: 3600, n: 5, spread: 6, hajt: 'ossz' }, forma: 'brdm', keteltu: 1, terep: 1,
    szinek: [['Katonazöld', 0x4d5a36, 0x4d5a36], ['HGWS', 0xf2c230, 0x2f9e4f], ['Sivatagi', 0xb8a070, 0xb8a070], ['Téli', 0xdcdcd4, 0x8a8c88]] }),
  J({ id: 'tank', lanc: 1, nev: 'HGWS Öntözőtank', tipus: 'Lánctalpas öntöző', kat: 'kulonleges', engedely: 'K', ar: 6000000, felt: { fuvar: 180 }, uzem: 'diesel', tomeg: 36000, tartaly: 9000, tank: 960, fogy: 180, vmax: 50,
    leiras: 'Leszerelt harckocsi, a lövegtorony helyén nagynyomású vízágyúval. Mindenhol átmegy, és messzire locsol.',
    meret: [3.27, 2.35, 6.45], tengelytav: 3.9, nyomtav: 2.64, kerekR: .42, sulypont: .95, cd: 1.1, mu: 1.35, rugoF: 1.7, csill: .5, kormMax: .72, kormSeb: 1.2, fekK: .8,
    m: { nm: 2250, nmF: 1300, kw: 427, kwF: 2000, alap: 600, piros: 2150, n: 5, spread: 7, hajt: 'ossz' }, forma: 'tank', vizagyu: 1, terep: 1,
    szinek: [['Katonazöld', 0x4d5a36, 0x4d5a36], ['HGWS', 0xf2c230, 0x2f9e4f], ['Téli', 0xdcdcd4, 0x8a8c88], ['Víztiszta', 0x2aa7d9, 0xf4f6f6]] }),

  /* ---------------- titkos ---------------- */
  J({ id: 'aranykamasz', nev: 'Arany Kamasz', tipus: '???', kat: 'titkos', engedely: 'C', ar: 0, felt: { arany: 7 }, uzem: 'diesel', tomeg: 7000, tartaly: 15000, tank: 400, fogy: 28, vmax: 120,
    leiras: 'Színaranyból öntött legenda. Csak az kaphatja meg, aki megtalálta mind a hét Arany Locsolófejet.',
    meret: [2.5, 3.1, 7.6], tengelytav: 4.4, nyomtav: 1.95, kerekR: .52, sulypont: 1.1, cd: .75, tandem: 1.32, mu: 1.1,
    m: { nm: 2200, nmF: 1200, kw: 450, kwF: 2100, alap: 600, piros: 2400, n: 10, spread: 8, hajt: 'ossz' }, forma: 'homlok', fp: { fulke: 'kamaz', felep: 'tartaly', arany: 1 },
    szinek: [['Színarany', 0xffc93c, 0xffc93c], ['Rózsaarany', 0xf0a07a, 0xf0a07a], ['Fehérarany', 0xe8e4d8, 0xffc93c]] }),
];

/* az Arany Locsolófejek helye (hosszúság, szélesség): Miskolc és környéke nevezetes pontjai */
export const ARANY_HELYEK = [
  ['Diósgyőri vár', 20.6862, 48.0963], ['Avasi kilátó', 20.7908, 48.0969], ['Miskolctapolca, Barlangfürdő', 20.7483, 48.0616], ['Lillafüred, Palotaszálló', 20.6229, 48.1029],
  ['Bükkszentkereszt', 20.6323, 48.0676], ['Mályi', 20.8291, 48.0167], ['Felsőzsolca', 20.8594, 48.1047]];
