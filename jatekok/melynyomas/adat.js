/* MÉLYNYOMÁS – adatok. Mértékegységek: méter, másodperc, kW. A hajó helyi koordinátái: x jobbra (orr), y lefelé. */
export const CW = 4.6, DH = 3.0;                    // egy rekesz szélessége, egy szint magassága
// a „Kecsege” osztályú tengeralattjáró helyiségei (c: oszlop, d: szint, w: oszlopok száma)
export const SZOBAK = [
  { id: 'raktar', n: 'Raktár', c: 1, d: 0, w: 1 },
  { id: 'hid', n: 'Parancsnoki híd', c: 2, d: 0, w: 2 },
  { id: 'loveg', n: 'Lövegterem', c: 4, d: 0, w: 1 },
  { id: 'gephaz', n: 'Gépház', c: 0, d: 1, w: 1 },
  { id: 'reaktor', n: 'Reaktorterem', c: 1, d: 1, w: 1 },
  { id: 'elektro', n: 'Elosztó', c: 2, d: 1, w: 1 },
  { id: 'legeny', n: 'Legénységi szállás', c: 3, d: 1, w: 1 },
  { id: 'orr', n: 'Orrkamra', c: 4, d: 1, w: 1 },
  { id: 'hball', n: 'Hátsó ballaszt', c: 1, d: 2, w: 1, ball: 1 },
  { id: 'zsilip', n: 'Zsilip', c: 2, d: 2, w: 1 },
  { id: 'eball', n: 'Elülső ballaszt', c: 3, d: 2, w: 1, ball: 1 }
];
// ajtók: két szomszédos helyiség között (zart: karbantartó ajtó, alapból zárva)
export const AJTOK = [['raktar', 'hid'], ['hid', 'loveg'], ['gephaz', 'reaktor'], ['reaktor', 'elektro'], ['elektro', 'legeny'], ['legeny', 'orr'], ['hball', 'zsilip', 1], ['zsilip', 'eball', 1]];
// létrák / fedélzeti nyílások: [felső, alsó, x (a hajó helyi koordinátájában)]
export const LETRAK = [['raktar', 'reaktor', 6.3], ['hid', 'elektro', 10.5], ['loveg', 'orr', 21.6], ['elektro', 'zsilip', 12.6, 1]];
export const KULSO_NYILAS = { szoba: 'zsilip', x: 11.2 };       // a zsilip alsó, külső nyílása
// a hajótest körvonala (óramutató szerint) – ütközéshez és rajzhoz
export const TEST = [[4.0, -0.55], [22.0, -0.55], [24.4, 1.4], [26.6, 4.5], [24.6, 6.5], [19.0, 6.75], [18.5, 9.55], [4.5, 9.55], [3.9, 6.75], [-0.5, 6.5], [-1.0, 4.5], [-0.6, 2.9], [3.4, 2.5]];
export const LOVEG_HELY = [20.7, -0.9];
export const FENYSZORO = [[24.6, 2.4, -0.15], [24.2, 6.2, 0.45]];   // külső fényszórók: x, y, irány (rad)
// berendezések: sz = helyiség, x = távolság a helyiség bal szélétől (m)
export const GEPEK = [
  { id: 'hajtomu', t: 'hajtomu', n: 'Hajtómű', sz: 'gephaz', x: 1.3, el: 1 },
  { id: 'fenek', t: 'fenek', n: 'Fenékszivattyú', sz: 'gephaz', x: 3.3, el: 1 },
  { id: 'reaktor', t: 'reaktor', n: 'Reaktor', sz: 'reaktor', x: 2.9, el: 1 },
  { id: 'eloszto', t: 'eloszto', n: 'Főelosztó', sz: 'elektro', x: 2.15, el: 1 },
  { id: 'akku', t: 'akku', n: 'Akkumulátor', sz: 'legeny', x: 1.0, el: 1 },
  { id: 'zsilipv', t: 'zsilipv', n: 'Zsilipvezérlő', sz: 'zsilip', x: 0.8 },
  { id: 'orvosi', t: 'orvosi', n: 'Orvosi szekrény', sz: 'legeny', x: 3.2 },
  { id: 'oxigen', t: 'oxigen', n: 'Oxigéngenerátor', sz: 'orr', x: 1.3, el: 1 },
  { id: 'szekreny', t: 'szekreny', n: 'Felszerelés', sz: 'raktar', x: 3.0 },
  { id: 'navpult', t: 'nav', n: 'Navigációs pult', sz: 'hid', x: 6.3, el: 1 },
  { id: 'allapot', t: 'allapot', n: 'Állapotkijelző', sz: 'hid', x: 2.6, el: 1 },
  { id: 'lovpult', t: 'lovpult', n: 'Lövegpult', sz: 'loveg', x: 1.0, el: 1 },
  { id: 'hbsz', t: 'ballsz', n: 'Ballasztszivattyú', sz: 'hball', x: 2.2, el: 1 },
  { id: 'ebsz', t: 'ballsz', n: 'Ballasztszivattyú', sz: 'eball', x: 2.2, el: 1 }
];
export const FOGYASZTAS = { hajtomu: 60, fenek: 22, ballsz: 9, oxigen: 14, vilagitas: 8, szonar: 10, loveg: 18, zsilip: 15 };   // kW teljes terhelésen
export const REAKTOR_MAX = 160;
export const TARGY = { rud: 'Fűtőrúd', loszer: 'Lőszerláda', porolto: 'Poroltó', elsoseg: 'Elsősegélycsomag', buvar: 'Búvárruha', lada: 'Adattároló' };
export const AR = { rud: 120, loszer: 60, elsoseg: 40, porolto: 50, buvar: 200 };
export const LEGENYSEG = [
  { nev: 'Váradi Bori', szerep: 'Kapitány', szin: '#c8a24a' },
  { nev: 'Sipos Máté', szerep: 'Gépész', szin: '#d0623a' },
  { nev: 'Kun Lilla', szerep: 'Szerelő', szin: '#4a9ad0' },
  { nev: 'Bakos Áron', szerep: 'Lövész', szin: '#7fae5a' }
];
export const PARANCS = { kovet: 'Kövess', javit: 'Javítás', reaktor: 'Reaktor', loveg: 'Löveg', var: 'Itt várj' };
// élőlények: r = méret (m), hp, seb = sebesség, harap = lékméret találatonként, kar = sebzés búvárra
export const LENY = {
  fogas: { n: 'Fogasraj', r: 0.7, hp: 1, seb: 9, harap: 0.08, kar: 6, szin: '#7fd6c2' },
  harcsa: { n: 'Páncélos harcsa', r: 2.6, hp: 9, seb: 6.5, harap: 0.38, kar: 30, szin: '#c9a06a' },
  angolna: { n: 'Mélységi angolna', r: 1.1, hp: 5, seb: 8, harap: 0.2, kar: 18, szin: '#9a7cff', hossz: 14 }
};
// a hadjárat szakaszai: mélység a pálya tetején (m), a pálya hossza (csempe), találkozások
export const SZAKASZ = [
  { tol: 'Győri-kapu', ig: 'Bakony-zátony', melyseg: 40, hossz: 620, esel: 60, leny: [['fogas', .3], ['fogas', .62]], dij: 400 },
  { tol: 'Bakony-zátony', ig: 'Budai romok', melyseg: 100, hossz: 720, esel: 80, leny: [['fogas', .2], ['angolna', .45], ['harcsa', .7]], dij: 550 },
  { tol: 'Budai romok', ig: 'Szolnoki-hasadék', melyseg: 170, hossz: 800, esel: 95, leny: [['angolna', .18], ['fogas', .35], ['harcsa', .55], ['angolna', .78]], dij: 700 },
  { tol: 'Szolnoki-hasadék', ig: 'Szegedi-mély', melyseg: 240, hossz: 880, esel: 100, leny: [['harcsa', .15], ['angolna', .3], ['fogas', .45], ['harcsa', .62], ['angolna', .8], ['harcsa', .9]], dij: 1000 }
];
export const ROPPANAS = 480;      // e mélység alatt a hajótest magától is megreped
