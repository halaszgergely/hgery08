/* HGWS DRÓNKERT – adatok: növények, tárgyak, feloldások, kézikönyv, kezdőprogram. */

export const TARGY = {
  Szena: { n: 'Széna', i: '🌾' }, Fa: { n: 'Fa', i: '🪵' }, Repa: { n: 'Répa', i: '🥕' }, Tok: { n: 'Tök', i: '🎃' },
  Energia: { n: 'Energia', i: '⚡' }, Kaktusz: { n: 'Kaktusz', i: '🌵' }, Viz: { n: 'Víz', i: '💧' }
};
/* ido: érési idő másodpercben víz nélkül; szant: szántott föld kell; ar: az ültetés költsége; ad: [tárgy, darab] aratáskor */
export const NOVENY = {
  Fu: { n: 'Fű', ido: 3, ad: ['Szena', 1] },
  Bokor: { n: 'Bokor', ido: 6, ad: ['Fa', 3], kell: 'bokor' },
  Repa: { n: 'Répa', ido: 7, szant: 1, ar: { Szena: 1, Fa: 1 }, ad: ['Repa', 3], kell: 'repa' },
  Tok: { n: 'Tök', ido: 5, szant: 1, ar: { Repa: 2 }, ad: ['Tok', 1], kell: 'tok' },
  Napraforgo: { n: 'Napraforgó', ido: 6, szant: 1, ar: { Repa: 1 }, ad: ['Energia', 1], kell: 'napraforgo' },
  Kaktusz: { n: 'Kaktusz', ido: 3, szant: 1, ar: { Tok: 3 }, ad: ['Kaktusz', 1], kell: 'kaktusz' }
};
export const MERETEK = [3, 4, 5, 6, 8, 10];
/* Feloldások: szintenként egy ár. `kell`: melyik másik feloldás után érhető el. */
export const FOLD = [
  { id: 'sebesseg', n: 'Gyorsabb drón', l: 'Minden szint másfélszer gyorsabbá teszi a drónt.', szint: [{ Szena: 20 }, { Fa: 50 }, { Repa: 150 }, { Tok: 400 }, { Kaktusz: 800 }] },
  { id: 'bovites', n: 'Nagyobb kert', l: 'A kert oldala: 3 → 4 → 5 → 6 → 8 → 10 mező.', szint: [{ Szena: 40 }, { Szena: 80, Fa: 80 }, { Repa: 200 }, { Tok: 1500 }, { Kaktusz: 2000, Energia: 200 }] },
  { id: 'bokor', n: 'Bokor', l: 'ultet(Bokor): a bokor fát ad.', szint: [{ Szena: 30 }] },
  { id: 'repa', n: 'Szántás és répa', l: 'szant() feltöri a gyepet, a szántásba ultet(Repa) megy. Egy répa 1 szénába és 1 fába kerül.', kell: 'bokor', szint: [{ Fa: 60 }] },
  { id: 'viz', n: 'Víztartály és locsolás', l: 'locsol(): a nedves földben akár ötször gyorsabban nő minden. A tartály magától telik; a további szintek nagyobb tartályt adnak.', kell: 'repa', szint: [{ Repa: 60 }, { Repa: 400 }, { Tok: 2000 }] },
  { id: 'tok', n: 'Tök', l: 'Éréskor minden ötödik tök elszárad. Ha az érett tökök hézagtalan négyzetet alkotnak, egyetlen aratás oldal³ tököt ad.', kell: 'repa', szint: [{ Repa: 300 }] },
  { id: 'napraforgo', n: 'Napraforgó', l: 'Energiát ad, amitől a drón kétszer gyorsabb. Ha legalább 10 érett napraforgó áll, a legtöbb szirmú nyolcszoros energiát ad.', kell: 'tok', szint: [{ Tok: 500 }] },
  { id: 'kaktusz', n: 'Kaktusz', l: 'Minden kaktusznak mérete van (0–9). Ha az összefüggő érett kaktuszok keletre és északra növekvő rendben állnak, egy aratás darab² kaktuszt ad. Rendezni a csere() tud.', kell: 'napraforgo', szint: [{ Tok: 2000, Energia: 100 }] },
  { id: 'arany', n: 'Arany Locsolófej', l: 'A HGWS legendás locsolófeje. Aki megszerzi, annak a ranglistára kerül az ideje.', kell: 'kaktusz', szint: [{ Kaktusz: 10000, Tok: 10000, Energia: 500 }] }
];
/* Kézikönyv: [név, leírás, melyik feloldás kell hozzá] */
export const KONYV = [
  ['lep(irany)', 'A drón egy mezőt lép. Irányok: Eszak, Del, Kelet, Nyugat. A kert szélén átfordul a túloldalra.'],
  ['arat()', 'Learatja a mezőt. Az éretlen növény elvész. True, ha termett valami.'],
  ['erett()', 'True, ha a drón alatti növény érett.'],
  ['mi_van_itt()', 'A mező növénye (Fu, Bokor, Repa…), Szaraz az elszáradt tökre, None az üres mezőre.'],
  ['x(), y(), meret()', 'A drón helye (0-tól, a bal alsó sarok a 0, 0) és a kert oldalának hossza.'],
  ['keszlet(targy)', 'Mennyi van belőle: Szena, Fa, Repa, Tok, Energia, Kaktusz, Viz.'],
  ['ido()', 'A játék kezdete óta eltelt másodpercek.'],
  ['kiir(...)', 'Kiírja az értékeket a konzolra.'],
  ['ultet(noveny)', 'Elülteti a növényt, ha a mező üres és van rá készlet. True, ha sikerült.', 'bokor'],
  ['szant()', 'Gyepből szántást, szántásból gyepet csinál. A mezőn álló növény elvész.', 'repa'],
  ['talaj()', 'A mező talaja: Gyep vagy Szantas.', 'repa'],
  ['locsol()', 'Egy adag vízzel megöntözi a mezőt. True, ha volt víz a tartályban.', 'viz'],
  ['vizszint()', 'A mező nedvessége 0 és 1 között.', 'viz'],
  ['szirom()', 'A drón alatti napraforgó szirmainak száma (7–15), különben None.', 'napraforgo'],
  ['meres(), meres(irany)', 'A drón alatti vagy a szomszédos kaktusz mérete (0–9), különben None.', 'kaktusz'],
  ['csere(irany)', 'Megcseréli a drón alatti és a szomszédos mező kaktuszát. True, ha sikerült.', 'kaktusz'],
  ['A nyelv', 'if / elif / else, while, for x in lista, def, return, break, continue, global; listák ([1, 2], append, pop, sort), szótárak ({kulcs: érték}); len, range, min, max, abs, int, str, veletlen().']
];
export const KEZDO = `# A drón a kert bal alsó sarkából indul.
# Ctrl+Enter: futtatás / leállítás
while True:
    if erett():
        arat()
    lep(Eszak)
`;
