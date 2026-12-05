/* HGWS DRÓNKERT – adatok: növények, tárgyak, feloldások, célok, kézikönyv, kezdőprogram. */

/* tárgyak: a: angol név a programban (Items.Hay) */
export const TARGY = {
  Szena: { n: 'Széna', i: '🌾', a: 'Hay' }, Fa: { n: 'Fa', i: '🌳', a: 'Wood' }, Repa: { n: 'Répa', i: '🥕', a: 'Carrot' }, Tok: { n: 'Tök', i: '🎃', a: 'Pumpkin' },
  Energia: { n: 'Energia', i: '⚡', a: 'Power' }, Kaktusz: { n: 'Kaktusz', i: '🌵', a: 'Cactus' }, Fura: { n: 'Fura anyag', i: '🧪', a: 'Weird_Substance' }, Arany: { n: 'Arany', i: '💰', a: 'Gold' },
  Viz: { n: 'Víz', i: '💧', a: 'Water' }, Tragya: { n: 'Trágya', i: '💩', a: 'Fertilizer' }
};
/* növények: a: angol név (Entities.Carrot); ido: érési idő mp-ben víz nélkül; szant: szántott föld kell; ar: az ültetés költsége; ad: [tárgy, darab] */
export const NOVENY = {
  Fu: { n: 'Fű', a: 'Grass', ido: 3, ad: ['Szena', 1] },
  Bokor: { n: 'Bokor', a: 'Bush', ido: 6, ad: ['Fa', 3], kell: 'bokor' },
  Fat: { n: 'Fa', a: 'Tree', ido: 7, ad: ['Fa', 8], kell: 'fa' },
  Repa: { n: 'Répa', a: 'Carrot', ido: 7, szant: 1, ar: { Szena: 1, Fa: 1 }, ad: ['Repa', 3], kell: 'repa' },
  Tok: { n: 'Tök', a: 'Pumpkin', ido: 5, szant: 1, ar: { Repa: 2 }, ad: ['Tok', 1], kell: 'tok' },
  Napraforgo: { n: 'Napraforgó', a: 'Sunflower', ido: 6, szant: 1, ar: { Repa: 1 }, ad: ['Energia', 1], kell: 'napraforgo' },
  Kaktusz: { n: 'Kaktusz', a: 'Cactus', ido: 3, szant: 1, ar: { Tok: 3 }, ad: ['Kaktusz', 1], kell: 'kaktusz' }
};
export const MERETEK = [1, 3, 4, 5, 6, 8, 10];
export const DRONOK = [1, 2, 4, 8];
/* Feloldások: a: angol név (Unlocks.Loops); szintenként egy ár; kell: melyik feloldás után érhető el. */
export const FOLD = [
  { id: 'ciklus', a: 'Loops', n: 'Ciklusok', l: 'while és for: a program magától ismétel.', szint: [{ Szena: 5 }] },
  { id: 'sebesseg', a: 'Speed', n: 'Gyorsabb drón', l: 'Minden szint másfélszer gyorsabbá teszi a drónt.', szint: [{ Szena: 20 }, { Fa: 50 }, { Repa: 150 }, { Tok: 400 }, { Kaktusz: 800 }] },
  { id: 'bovites', a: 'Expand', n: 'Nagyobb kert', l: 'A kert oldala: 1 → 3 → 4 → 5 → 6 → 8 → 10 mező, és jön a move().', kell: 'ciklus', szint: [{ Szena: 10 }, { Szena: 40 }, { Szena: 80, Fa: 80 }, { Repa: 200 }, { Tok: 1500 }, { Kaktusz: 2000, Energia: 200 }] },
  { id: 'bokor', a: 'Plant', n: 'Ültetés', l: 'plant(Entities.Bush): a bokor fát ad.', kell: 'ciklus', szint: [{ Szena: 25 }] },
  { id: 'erzekelo', a: 'Senses', n: 'Érzékelők', l: 'get_pos_x(), get_pos_y(), get_world_size(), get_entity_type(), get_ground_type(), num_items().', kell: 'ciklus', szint: [{ Szena: 40 }] },
  { id: 'operator', a: 'Operators', n: 'Műveletek', l: 'Számolás és összehasonlítás: + - * / // % **, == != < >, and, or, not.', kell: 'erzekelo', szint: [{ Szena: 60 }] },
  { id: 'valtozo', a: 'Variables', n: 'Változók', l: 'Értékadás: x = 5, x += 1.', kell: 'operator', szint: [{ Fa: 30 }] },
  { id: 'repa', a: 'Carrots', n: 'Szántás és répa', l: 'till() feltöri a gyepet, a szántásba plant(Entities.Carrot) megy. Egy répa 1 szénába és 1 fába kerül.', kell: 'bokor', szint: [{ Fa: 60 }] },
  { id: 'fuggveny', a: 'Functions', n: 'Függvények', l: 'def, return, global – és import a többi programfájlból.', kell: 'valtozo', szint: [{ Repa: 40 }] },
  { id: 'viz', a: 'Watering', n: 'Víztartály és locsolás', l: 'use_item(Items.Water): a nedves földben akár ötször gyorsabban nő minden. A tartály magától telik; a további szintek nagyobb tartályt adnak.', kell: 'repa', szint: [{ Repa: 60 }, { Repa: 400 }, { Tok: 2000 }] },
  { id: 'fa', a: 'Trees', n: 'Fák', l: 'plant(Entities.Tree): sok fát ad, de minden szomszédos fa megfelezi a növekedését – sakktáblában ültesd.', kell: 'repa', szint: [{ Repa: 80 }] },
  { id: 'lista', a: 'Lists', n: 'Listák', l: '[1, 2, 3], indexelés, append, pop, len, range.', kell: 'fuggveny', szint: [{ Repa: 150 }] },
  { id: 'tok', a: 'Pumpkins', n: 'Tök', l: 'Éréskor minden ötödik tök elszárad. Ha az érett tökök hézagtalan négyzetet alkotnak, óriástökké nőnek össze: egyetlen aratás oldal³ tököt ad.', kell: 'repa', szint: [{ Repa: 300 }] },
  { id: 'napraforgo', a: 'Sunflowers', n: 'Napraforgó', l: 'Energiát ad, amitől a drón kétszer gyorsabb. Ha legalább 10 érett napraforgó áll, a legtöbb szirmú (measure()) nyolcszoros energiát ad.', kell: 'tok', szint: [{ Tok: 500 }] },
  { id: 'tragya', a: 'Fertilizer', n: 'Trágya', l: 'use_item(Items.Fertilizer) azonnal megérleli a növényt. A trágyázott növény aratáskor fura anyagot is ad.', kell: 'tok', szint: [{ Tok: 600 }, { Tok: 3000 }] },
  { id: 'szotar', a: 'Dictionaries', n: 'Szótárak', l: '{kulcs: érték}, d[kulcs], keys, get.', kell: 'lista', szint: [{ Tok: 800 }] },
  { id: 'labirintus', a: 'Mazes', n: 'Labirintus', l: 'use_item(Items.Weird_Substance) egy bokron sövénylabirintust növeszt (kertoldalnyi fura anyagba kerül). A kincs helyét a measure() adja meg; ha a drón learatja, kertméret² arany a jutalom.', kell: 'tragya', szint: [{ Fura: 40 }] },
  { id: 'kaktusz', a: 'Cactus', n: 'Kaktusz', l: 'Minden kaktusznak mérete van (0–9, measure()). Ha az összefüggő érett kaktuszok keletre és északra növekvő rendben állnak, egy aratás darab² kaktuszt ad. Rendezni a swap() tud.', kell: 'napraforgo', szint: [{ Tok: 2000, Energia: 100 }] },
  { id: 'dronok', a: 'Megafarm', n: 'Több drón', l: 'spawn_drone(fuggveny): új drón indul a megadott függvénnyel. Egyszerre 2 → 4 → 8 drón dolgozhat.', kell: 'labirintus', szint: [{ Arany: 200 }, { Arany: 1500 }, { Arany: 8000 }] },
  { id: 'arany', a: 'Golden_Sprinkler', n: 'Arany Locsolófej', l: 'A HGWS legendás locsolófeje. Aki megszerzi, annak a ranglistára kerül az ideje.', kell: 'kaktusz', szint: [{ Kaktusz: 10000, Tok: 10000, Arany: 3000 }] }
];
export const NYELVI = { ciklus: 'a ciklusokat', valtozo: 'a változókat', operator: 'a műveleteket', fuggveny: 'a függvényeket', lista: 'a listákat', szotar: 'a szótárakat', import: 'a függvényeket' };
/* Célok: [azonosító, szöveg, teljesült-e(v)] */
export const CELOK = [
  ['elso', 'Első szüret', v => v.s.st.arat >= 1],
  ['szena', '100 széna a raktárban', v => v.s.k.Szena >= 100],
  ['mind', 'Az egész kert szántva', v => v.s.m.every(m => m.sz)],
  ['repa', '200 répa a raktárban', v => v.s.k.Repa >= 200],
  ['tok3', '3×3-as óriástök', v => v.s.st.tok >= 3],
  ['tok6', '6×6-os óriástök', v => v.s.st.tok >= 6],
  ['nap', 'Nyolcszoros napraforgó', v => v.s.st.nap >= 1],
  ['kincs', 'Kincs a labirintusból', v => v.s.st.kincs >= 1],
  ['kincs10', 'Tíz kincs', v => v.s.st.kincs >= 10],
  ['kaktusz', '16 kaktusz egy aratással rendezve', v => v.s.st.kaktusz >= 16],
  ['kaktusz100', 'Rendezett 10×10-es kaktuszmező', v => v.s.st.kaktusz >= 100],
  ['dron', 'Négy drón egyszerre a levegőben', v => v.s.st.dron >= 4],
  ['arany', 'Arany Locsolófej', v => v.s.kesz != null]
];
/* Kézikönyv: [név, leírás, melyik feloldás kell hozzá] */
export const KONYV = [
  ['harvest()', 'Learatja a mezőt. Az éretlen növény elvész. True, ha termett valami.'],
  ['can_harvest()', 'True, ha a drón alatti növény érett.'],
  ['if / elif / else', 'Elágazás: if can_harvest(): … A blokkot behúzás jelöli.'],
  ['print(...)', 'Kiírja az értékeket a konzolra.'],
  ['while / for', 'while feltétel: … ismétel, amíg igaz. for i in range(5): … ötször fut. break kilép, continue a következő körre ugrik.', 'ciklus'],
  ['move(irany)', 'A drón egy mezőt lép: North, East, South, West. A kert szélén átfordul a túloldalra. False, ha fal állja útját.', 'bovites'],
  ['plant(noveny)', 'Elülteti a növényt, ha a mező üres és van rá készlet: Entities.Bush, Entities.Carrot… True, ha sikerült.', 'bokor'],
  ['get_pos_x(), get_pos_y(), get_world_size()', 'A drón helye (a bal alsó sarok a 0, 0) és a kert oldalának hossza.', 'erzekelo'],
  ['get_entity_type(), get_ground_type()', 'A mező növénye (Entities.Grass…, üresen None) és talaja (Grounds.Grassland vagy Grounds.Soil).', 'erzekelo'],
  ['num_items(targy)', 'Mennyi van belőle: Items.Hay, Items.Wood, Items.Carrot, Items.Pumpkin, Items.Power, Items.Cactus, Items.Gold…', 'erzekelo'],
  ['get_time()', 'A játék kezdete óta eltelt másodpercek.', 'erzekelo'],
  ['till()', 'Gyepből szántást, szántásból gyepet csinál. A mezőn álló növény elvész.', 'repa'],
  ['def nev(a, b): …', 'Saját függvény; return ad vissza értéket. Másik fájl függvényei: import fajlnev.', 'fuggveny'],
  ['use_item(Items.Water)', 'Egy adag vízzel megöntözi a mezőt. get_water(): a mező nedvessége 0 és 1 között.', 'viz'],
  ['use_item(Items.Fertilizer)', 'Azonnal megérleli a drón alatti növényt.', 'tragya'],
  ['measure(), measure(irany)', 'Napraforgón a szirmok száma (7–15), kaktuszon a méret (0–9), labirintusban a kincs helye: [x, y].', 'napraforgo'],
  ['swap(irany)', 'Megcseréli a drón alatti és a szomszédos mező kaktuszát. True, ha sikerült.', 'kaktusz'],
  ['use_item(Items.Weird_Substance)', 'Bokron állva labirintust növeszt. can_move(irany): van-e arra átjáró. A kincsen harvest() adja az aranyat.', 'labirintus'],
  ['spawn_drone(fuggveny)', 'Új drónt indít a megadott függvénnyel a mostani helyről; a drón azonosítóját adja, vagy None-t, ha nincs szabad drón. num_drones(), max_drones(), has_finished(d), wait_for(d): megvárja és visszaadja az eredményét.', 'dronok'],
  ['unlock(Unlocks.Speed)', 'Programból is feloldhatsz: get_cost(Unlocks.X) az árat adja szótárként, num_unlocked(Unlocks.X) a szintet.', 'szotar'],
  ['Beépítettek', 'len, range, min, max, abs, int, str, random(); lista: append, pop, insert, remove, sort; szótár: keys, values, get.', 'lista']
];
export const KEZDO = `harvest()
`;

/* Oktató: leckék sorban. sz: szöveg, kod: beilleszthető példa, ok(v): mikor teljesül. */
export const OKTATO = [
  { c: 'Az első aratás', sz: 'A kertészt leváltották: mostantól a HGWS locsolódrónja dolgozik, te pedig megírod a programját. A drón alatt fű nő. A harvest() learatja – nyomd meg a Futtatás gombot (vagy Ctrl+Enter).', kod: 'harvest()\n', ok: v => v.s.st.arat >= 1 },
  { c: 'Az első feloldás', sz: 'A fű pár másodperc alatt visszanő. Futtasd újra, amíg össze nem gyűlik 5 széna, aztán a Feloldások lapon vedd meg a Ciklusokat.', ok: v => v.szint('ciklus') > 0 },
  { c: 'Ciklus és feltétel', sz: 'A while True: örökké ismétli a behúzott sorokat. Az éretlen fű aratása semmit nem ad, ezért előbb kérdezd meg: can_harvest(). Gyűjts 10 szénát, és vedd meg a Nagyobb kertet.', kod: 'while True:\n    if can_harvest():\n        harvest()\n', ok: v => v.szint('bovites') > 0 },
  { c: 'Mozgás', sz: 'A kert 3×3-as lett, a drón pedig tud lépni: move(North), East, South, West. A szélén átfordul a túloldalra. A for i in range(3): háromszor ismétel – így egy oszlop, aztán egy lépés keletre. Gyűjts szénát a Gyorsabb drónra és az Ültetésre.', kod: 'while True:\n    for i in range(3):\n        if can_harvest():\n            harvest()\n        move(North)\n    move(East)\n', ok: v => v.szint('bokor') > 0 },
  { c: 'Ültetés', sz: 'A plant(Entities.Bush) bokrot ültet, a bokor fát ad. Az aratás után rögtön ültess újat. Közben a széna is kell: az if / else felváltva dönthet – de ahhoz, hogy a drón tudja, hol jár, kellenek az Érzékelők és a Műveletek.', kod: 'while True:\n    for i in range(3):\n        if can_harvest():\n            harvest()\n            plant(Entities.Bush)\n        move(North)\n    move(East)\n', ok: v => v.szint('operator') > 0 },
  { c: 'Érzékelők és műveletek', sz: 'get_pos_x(), get_pos_y(): hol a drón. get_world_size(): mekkora a kert – így a program nagyobb kertben is jó marad. A % a maradék: a páros oszlopokba bokor kerül, a többin fű marad. Vedd meg a Változókat.', kod: 'while True:\n    for i in range(get_world_size()):\n        if can_harvest():\n            harvest()\n            if get_pos_x() % 2 == 0:\n                plant(Entities.Bush)\n        move(North)\n    move(East)\n', ok: v => v.szint('valtozo') > 0 },
  { c: 'Változók', sz: 'Az érték eltehető: n = get_world_size(). A num_items(Items.Wood) megmondja, miből mennyi van – ültess abból, amiből kevesebb. Következik a Szántás és répa.', kod: 'n = get_world_size()\nwhile True:\n    for i in range(n):\n        if can_harvest():\n            harvest()\n            if num_items(Items.Wood) < num_items(Items.Hay):\n                plant(Entities.Bush)\n        move(North)\n    move(East)\n', ok: v => v.szint('repa') > 0 },
  { c: 'Szántás és répa', sz: 'A répa csak szántásban nő: a till() feltöri a gyepet (még egyszer hívva visszagyepesít). Egy répa 1 szénába és 1 fába kerül, ezért a kert egy része maradjon fű és bokor. Gyűjts 40 répát a Függvényekre.', kod: 'n = get_world_size()\nwhile True:\n    for i in range(n):\n        if can_harvest():\n            harvest()\n        if get_pos_x() == 0:\n            if get_ground_type() == Grounds.Grassland:\n                till()\n            plant(Entities.Carrot)\n        elif get_pos_x() == 1:\n            plant(Entities.Bush)\n        move(North)\n    move(East)\n', ok: v => v.szint('fuggveny') > 0 },
  { c: 'Függvények', sz: 'A def nevet ad egy kódrészletnek, amit aztán akárhányszor meghívhatsz. A bejar(f) minden mezőn lefuttatja a kapott függvényt – ezt a mintát ezentúl mindenhol használhatod. A fájlok fölötti + új programfájlt nyit, amit az import behúz. Vedd meg a Víztartályt.', kod: 'def bejar(f):\n    for i in range(get_world_size()):\n        for j in range(get_world_size()):\n            f()\n            move(North)\n        move(East)\n\ndef mezo():\n    if can_harvest():\n        harvest()\n    if get_ground_type() == Grounds.Soil:\n        plant(Entities.Carrot)\n    elif get_pos_x() % 2 == 0:\n        plant(Entities.Bush)\n\nwhile True:\n    bejar(mezo)\n', ok: v => v.szint('viz') > 0 },
  { c: 'Locsolás', sz: 'A use_item(Items.Water) megöntözi a mezőt: a nedves földben akár ötször gyorsabban nő minden. A tartály magától telik, de véges – a get_water() megmondja, mennyire nedves a föld, így csak oda locsolsz, ahol kell. Következnek a Fák.', kod: 'def mezo():\n    if can_harvest():\n        harvest()\n    if get_ground_type() == Grounds.Soil:\n        plant(Entities.Carrot)\n        if get_water() < 0.3:\n            use_item(Items.Water)\n', ok: v => v.szint('fa') > 0 },
  { c: 'Fák', sz: 'A fa sokkal több fát ad, mint a bokor, de minden szomszédos fa megfelezi a növekedését. Sakktáblában ültetve nincs szomszédja: (x + y) % 2 == 0. Vedd meg a Listákat és a Tököt.', kod: 'def mezo():\n    if can_harvest():\n        harvest()\n    if (get_pos_x() + get_pos_y()) % 2 == 0:\n        plant(Entities.Tree)\n', ok: v => v.szint('tok') > 0 },
  { c: 'Óriástök', sz: 'Éréskor minden ötödik tök elszárad (Entities.Dead_Pumpkin) – ezeket újra kell ültetni. Ha a szántott kertben minden tök érett, óriástökké nőnek össze, és egyetlen harvest() oldal³ tököt ad. A program addig járja a kertet, amíg van pótolnivaló, és csak utána arat. Cél: egy 3×3-as óriástök.', kod: 'def bejar(f):\n    for i in range(get_world_size()):\n        for j in range(get_world_size()):\n            f()\n            move(North)\n        move(East)\n\nhiany = 0\ndef tok():\n    global hiany\n    if get_ground_type() == Grounds.Grassland:\n        till()\n    if not can_harvest():\n        hiany += 1\n        if get_entity_type() != Entities.Pumpkin:\n            plant(Entities.Pumpkin)\n            use_item(Items.Water)\n\nwhile True:\n    hiany = 0\n    bejar(tok)\n    if hiany == 0:\n        harvest()\n', ok: v => v.s.st.tok >= 3 },
  { c: 'Napraforgó és energia', sz: 'A napraforgó energiát ad, amitől a drón kétszer gyorsabb. A measure() megszámolja a szirmokat (7–15). Ha legalább 10 érett napraforgó áll, a legtöbb szirmú nyolcszoros energiát ad – tehát mindig a legnagyobbat arasd. Ehhez egy listába gyűjtjük a szirmokat. Cél: egy nyolcszoros aratás.', kod: 'def bejar(f):\n    for i in range(get_world_size()):\n        for j in range(get_world_size()):\n            f()\n            move(North)\n        move(East)\n\nszirmok = []\ndef ultet():\n    if get_ground_type() == Grounds.Grassland:\n        till()\n    if get_entity_type() != Entities.Sunflower:\n        harvest()\n        plant(Entities.Sunflower)\n        use_item(Items.Water)\n    szirmok.append(measure())\n\ndef arat():\n    if can_harvest() and measure() == max(szirmok):\n        harvest()\n        szirmok.remove(max(szirmok))\n\nwhile True:\n    szirmok = []\n    bejar(ultet)\n    while len(szirmok) >= 10:\n        bejar(arat)\n', ok: v => v.s.st.nap >= 1 },
  { c: 'Trágya és labirintus', sz: 'A use_item(Items.Fertilizer) azonnal megérleli a növényt, és a trágyázott növény aratáskor fura anyagot ad. Ha bokron állva használod a fura anyagot, az egész kertet sövénylabirintus növi be, benne egy kinccsel. A can_move(irany) megmondja, van-e átjáró; a jobbkéz-szabály (mindig a jobb oldali falat követni) biztosan elvezet a kincshez. Cél: egy kincs.', kod: 'iranyok = [North, East, South, West]\n\ndef labirintus():\n    harvest()\n    plant(Entities.Bush)\n    while not can_harvest():\n        use_item(Items.Fertilizer)\n    if not use_item(Items.Weird_Substance):\n        return False\n    i = 0\n    while get_entity_type() != Entities.Treasure:\n        jobb = (i + 1) % 4\n        if can_move(iranyok[jobb]):\n            i = jobb\n        while not can_move(iranyok[i]):\n            i = (i + 3) % 4\n        move(iranyok[i])\n    harvest()\n    return True\n\nwhile True:\n    labirintus()\n', ok: v => v.s.st.kincs >= 1 },
  { c: 'Kaktuszrendezés', sz: 'Minden kaktusznak mérete van (measure(): 0–9). Ha az érett kaktuszok keletre és északra is növekvő rendben állnak, egy aratás darab² kaktuszt ad. A swap(irany) megcseréli a szomszéddal. Buborékrendezés: előbb minden sor, aztán minden oszlop. Cél: 16 kaktusz egy aratással.', kod: 'n = get_world_size()\n\ndef sor(irany, vissza):\n    volt = True\n    while volt:\n        volt = False\n        for i in range(n - 1):\n            if measure() > measure(irany):\n                swap(irany)\n                volt = True\n            move(irany)\n        for i in range(n - 1):\n            move(vissza)\n\nwhile True:\n    for i in range(n):\n        for j in range(n):\n            if get_ground_type() == Grounds.Grassland:\n                till()\n            harvest()\n            plant(Entities.Cactus)\n            move(North)\n        move(East)\n    for i in range(n):\n        sor(East, West)\n        move(North)\n    for i in range(n):\n        sor(North, South)\n        move(East)\n    while not can_harvest():\n        pass\n    harvest()\n', ok: v => v.s.st.kaktusz >= 16 },
  { c: 'Több drón', sz: 'Az aranyból megvehető a Több drón. A spawn_drone(fuggveny) új drónt indít a mostani helyről a megadott függvénnyel; ha nincs szabad drón, None-t ad – ilyenkor a fődrón maga végzi el a munkát. Így minden oszlopon másik drón dolgozik.', kod: 'def oszlop():\n    for i in range(get_world_size()):\n        if can_harvest():\n            harvest()\n        move(North)\n\nwhile True:\n    for i in range(get_world_size()):\n        if not spawn_drone(oszlop):\n            oszlop()\n        move(East)\n', ok: v => v.s.st.dron >= 2 },
  { c: 'Az Arany Locsolófej', sz: 'Innen a tiéd a kert. Rakd össze a tanultakat: tök, kaktusz és arany kell a HGWS legendás locsolófejéhez. A ranglista azt méri, milyen gyorsan szerzed meg – az Újrakezdés gombbal bármikor nekifuthatsz újra, a programjaid megmaradnak.', ok: v => v.s.kesz != null }
];
