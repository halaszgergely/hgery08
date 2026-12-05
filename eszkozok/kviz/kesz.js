// HGWS Kvíz és szavazás – kész kvízek és szavazások. Egy kattintással indíthatók, vagy átmásolhatók a sajátok közé szerkesztésre.
// Alak: { id, ikon, cim, mod: 'kviz' | 'szav', ido, k: [{ q, o: [válaszok], h: helyes index (szavazásnál -1), t: mp }] }
const K = (q, o, h, t = 20) => ({ q, o, h, t });
const S = (q, o, t = 30) => ({ q, o, h: -1, t });

export const KESZ = [
  /* ---------- HGWS ---------- */
  { id: 'hgws-arcade', ikon: '🎮', cim: 'HGWS Arcade', mod: 'kviz', ido: 20, k: [
    K('Melyik játékban kell programozni a locsolódrónt, hogy arasson, ültessen és locsoljon?', ['Zero Chip', 'HGWS Drónkert', 'Formagyár', 'Kohóvár'], 1),
    K('Hány kilométeres valódi vasúthálózaton fuvarozhatsz a Derail Hungaryben?', ['Kb. 1 400', 'Kb. 7 000', 'Kb. 14 000', 'Kb. 40 000'], 2),
    K('Mennyi HGWS-dollárral indulsz a HGWS Tőzsdében?', ['10 000', '100 000', '1 000 000', '10 000 000'], 2),
    K('Melyik városban játszódik a HGWS Vízfuvar?', ['Debrecen', 'Miskolc', 'Győr', 'Szeged'], 1),
    K('Mit kell csinálni az Anyahajtóban?', ['Csavart behajtani a falba', 'Anyát hajtani egy végtelen menetes száron', 'Szivattyút indítani', 'Kábelt húzni'], 1),
    K('Hány küldetés van a Zero Chipben, a tranzisztortól a processzorig?', ['21', '41', '61', '101'], 2),
    K('Melyik bolygó tengerében merül a Deep Pressure tengeralattjárója?', ['Calyth', 'Ázottföld', 'Erekir', 'Serpulo'], 0),
    K('Hány térképen lehet területet foglalni a HGWS Locsolófrontban?', ['7', '13', '19', '25'], 2),
    K('Mi a célod a Víztorony című játékban?', ['Megtölteni a tornyot vízzel', 'Felmászni a tetejére az Arany Locsolófejért', 'Lebontani a tornyot', 'Megvédeni a tornyot a zombiktól'], 1),
    K('Melyik játékban kell gőzgéppel tartani a nyomást és tölteni a víztornyot?', ['Nyomásmester', 'Ólomtél', 'HGWS Gőzszivattyú-telep', 'Az Átemelőtelep'], 2)] },

  { id: 'hgws-szilard', ikon: '🌵', cim: 'Szikkadt Szilárd nyomában', mod: 'kviz', ido: 20, k: [
    K('Ki a HGWS örök ellenfele, aki kiszárítaná a kerteket?', ['Szikkadt Szilárd', 'Nedves Norbert', 'Párás Pál', 'Locsoló Laci'], 0),
    K('Mit lehet látni Szikkadt Szilárd csuklyája alatt?', ['Egy napszemüveget', 'Csak sötétséget és két vörös szemet', 'Egy kaktuszt', 'Semmit, mert nincs csuklyája'], 1),
    K('Mi a címe a HGWS mozifilmjének, amelyből kalandjáték is készült?', ['A Szikkadt Korona', 'Az Arany Locsolófej', 'Az Aszály Istene', 'A Nagy Locsolás'], 1),
    K('Hogy hívják Szilárdot az Aszálytúlélő végső harcában?', ['A Szárazúr', 'Szikkadt Szilárd, az aszály istene', 'Kaktuszkirály', 'Homokféreg'], 1),
    K('Hogy hívják a varázslók csoportját, akik az Aszálytúlélő próbáit adják?', ['Vízügyi Tanács', 'Száraz Rend', 'Locsolók Céhe', 'Csőmesterek'], 0),
    K('Mi a Zero Quest alcíme?', ['Az Arany Locsolófej', 'A Szikkadt Korona', 'Az Ázott Föld', 'A Vízügyi Tanács'], 1),
    K('Hogy hívják a kiszáradt vidéket, ahol a Zero Quest játszódik?', ['Szárazföld', 'Ázottföld', 'Kaktuszvölgy', 'Porhon'], 1),
    K('Hány Szárazúr van a Zero Questben?', ['Négy', 'Hat', 'Nyolc', 'Tizenkettő'], 2),
    K('Hány befejezése van a Zero Questnek?', ['Egy', 'Három', 'Öt', 'Hét'], 2),
    K('Melyik játékban kell megmenteni a hervadó virágokat, mielőtt Szilárd kiszárítja a kertet?', ['Locsoló Mester', 'Csepp Futam', 'Cseppugró', 'Water Blast'], 0)] },

  { id: 'hgws-eszkozok', ikon: '🧰', cim: 'Online eszközeink', mod: 'kviz', ido: 20, k: [
    K('Milyen három választ adhat a „Locsoljak ma?” eszköz?', ['Igen, nem, talán', 'Igen, nem, majd este', 'Most, holnap, soha', 'Reggel, délben, este'], 1),
    K('Milyen gyakran tehet le egy pixelt egy tag a Pixelvásznon?', ['Másodpercenként', 'Fél percenként', 'Óránként', 'Naponta egyszer'], 1),
    K('Hogyan kezdődnek a HGWS rövid linkjei?', ['hgery08.hu/r/', 'hgery08.hu/x/', 'hgws.hu/l/', 'hgery08.hu/go/'], 1),
    K('Hogy hívják a HGWS saját mesterséges intelligenciáját?', ['Hydra AI', 'Zero AI', 'Locsoló GPT', 'Szilárd AI'], 0),
    K('Hány tengelyes robotkart szimulál a RoboSim?', ['3', '4', '6', '8'], 2),
    K('Melyik eszköz paródia, amelyben tömör arany és RGB locsolófejet lehet összeállítani?', ['Öntözési kalkulátor', 'Locsolófej-konfigurátor', 'Elektromos kalkulátor', 'Hibaüzenet-generátor'], 1),
    K('Melyik eszköz készít Windows XP stílusú hibaablakokat?', ['Fejlesztői eszközök', 'Kódjátszótér', 'Hibaüzenet-generátor', 'HGWS Ügyfélszolgálat'], 2),
    K('Hányadik a sorban a hívó a HGWS Ügyfélszolgálat leírása szerint?', ['1.', '3.', '10.', '99.'], 1),
    K('Melyik eszközzel lehet létradiagramot szerkeszteni időzítőkkel és számlálókkal?', ['PLC-szimulátor', 'RoboSim', 'Elektromos kalkulátor', 'Útvonaltervező'], 0),
    K('Mit csinál a Feliratozó?', ['Feliratot fordít PDF-ből', 'Beszédfelismeréssel magyar feliratot készít a videóhoz', 'Videót tömörít', 'GIF-et készít'], 1)] },

  { id: 'hgws-alap', ikon: '💧', cim: 'Mennyire ismered a HGWS-t?', mod: 'kviz', ido: 20, k: [
    K('Mit jelent a HGWS rövidítés?', ['Halász Gergely Watering Solutions', 'Hungarian Garden Water Systems', 'Hidraulikus Gépek Webshop', 'Home Garden Weather Station'], 0),
    K('Mi a HGWS weboldalának címe?', ['hgws.hu', 'hgery08.hu', 'halaszgergely.hu', 'locsolas.hu'], 1),
    K('Melyik városból indul a HGWS bázisa a Légi Öntözésben?', ['Budapest', 'Debrecen', 'Miskolc', 'Győr'], 2),
    K('Melyik városból indítható a titkos rakéta a Légi Öntözésben?', ['Győr', 'Szeged', 'Pécs', 'Miskolc'], 0),
    K('Ki támogatja a ZeroSites-jelvényes Arcade-játékokat?', ['A Zerosites', 'A HGWS Studios', 'A Vízügyi Tanács', 'Szikkadt Szilárd'], 0),
    K('Mi a HGWS filmes ága?', ['HGWS Pictures', 'HGWS Studios', 'HGWS Films', 'HGWS Media'], 1),
    K('Melyik oldalon találod azokat a játékokat, amelyeken a HGWS már nem dolgozik?', ['Arcade', 'Unlisted', 'Filmtár', 'Ötletek'], 1),
    K('Mit kell csinálni a Water Blastban?', ['Víztömbökkel teli sorokat és oszlopokat kirakni', 'Vízágyúval lőni', 'Csöveket fektetni', 'Hajóval versenyezni'], 0),
    K('Melyik HGWS-játékban vannak Trabanttól tankig mindenféle járművek?', ['HGWS Vízfuvar', 'Drift Király', 'HGWS: Locsoló Város', 'Derail Hungary'], 2),
    K('Melyik eszközzel nézhettek együtt, szinkronban videót csevegéssel?', ['Közös nézés', 'Fájlküldő', 'Videószerkesztő', 'Kvíz és szavazás'], 0)] },

  { id: 'hgws-szavazas', ikon: '🗳️', cim: 'HGWS-szavazás', mod: 'szav', ido: 30, k: [
    S('Melyik a kedvenc HGWS-játékod?', ['Kohóvár', 'Cable Horror', 'Aszálytúlélő', 'Derail Hungary', 'HGWS Drónkert', 'Water Blast']),
    S('Milyen új játékot szeretnél a HGWS Arcade-ba?', ['Stratégia', 'Verseny', 'Logikai', 'Többjátékos', 'Horror']),
    S('Melyik Online eszközt használod a legtöbbet?', ['Hydra AI', 'Videószerkesztő', 'Fájlküldő', 'Pixelvászon', 'Még egyiket sem']),
    S('Miről szóljon a következő HGWS-film?', ['Szikkadt Szilárd visszatér', 'Az Arany Locsolófej 2', 'A Vízügyi Tanács titka', 'Valami teljesen új'])] },

  { id: 'foldrajz', ikon: '🗺️', cim: 'Magyarország földrajza', mod: 'kviz', ido: 20, k: [
    K('Melyik Magyarország legmagasabb pontja?', ['Galyatető', 'Kékes', 'Dobogókő', 'Írott-kő'], 1),
    K('Melyik folyónak a leghosszabb a magyarországi szakasza?', ['Duna', 'Dráva', 'Tisza', 'Rába'], 2),
    K('Hány megyéje van Magyarországnak?', ['17', '19', '20', '23'], 1),
    K('Hány országgal határos Magyarország?', ['5', '6', '7', '8'], 2),
    K('Mi Borsod-Abaúj-Zemplén vármegye székhelye?', ['Miskolc', 'Eger', 'Nyíregyháza', 'Ózd'], 0),
    K('Melyik Magyarország második legnépesebb városa?', ['Szeged', 'Pécs', 'Győr', 'Debrecen'], 3),
    K('Melyik tavon osztozik Magyarország Ausztriával?', ['Velencei-tó', 'Fertő tó', 'Tisza-tó', 'Hévízi-tó'], 1),
    K('Melyik volt az első magyar nemzeti park (1973)?', ['Hortobágyi', 'Bükki', 'Kiskunsági', 'Aggteleki'], 0),
    K('Melyik a legnagyobb, fürdésre alkalmas természetes termáltó Európában?', ['Balaton', 'Hévízi-tó', 'Tapolcai-tavasbarlang', 'Miskolctapolca'], 1),
    K('Melyik hegységben van az Aggteleki-cseppkőbarlang?', ['Mátra', 'Bükk', 'Gömör–Tornai-karszt', 'Zemplén'], 2)] },

  { id: 'tortenelem', ikon: '🏰', cim: 'Magyar történelem', mod: 'kviz', ido: 20, k: [
    K('Mikor volt a honfoglalás (a Kárpát-medence elfoglalása)?', ['Kb. 895', '1000', '1241', '955'], 0),
    K('Melyik évben koronázták királlyá Szent Istvánt?', ['896', '1000', '1038', '1222'], 1),
    K('Melyik évben volt a mohácsi csata?', ['1456', '1514', '1526', '1541'], 2),
    K('Kinek a ragadványneve volt „az Igazságos”?', ['IV. Béla', 'Mátyás király', 'Károly Róbert', 'Könyves Kálmán'], 1),
    K('Ki írta a Nemzeti dalt?', ['Arany János', 'Vörösmarty Mihály', 'Petőfi Sándor', 'Kossuth Lajos'], 2),
    K('Melyik évben volt a kiegyezés?', ['1849', '1867', '1896', '1918'], 1),
    K('Melyik évben írták alá a trianoni békeszerződést?', ['1918', '1919', '1920', '1945'], 2),
    K('Melyik napon tört ki az 1956-os forradalom?', ['Március 15.', 'Augusztus 20.', 'Október 6.', 'Október 23.'], 3),
    K('Melyik évben egyesült Pest, Buda és Óbuda Budapestté?', ['1848', '1867', '1873', '1896'], 2),
    K('Melyik évben lett Magyarország az Európai Unió tagja?', ['1999', '2004', '2007', '2010'], 1)] },

  { id: 'tudomany', ikon: '🔬', cim: 'Tudomány és természet', mod: 'kviz', ido: 20, k: [
    K('Hány fokon forr a víz tengerszinten?', ['90 °C', '100 °C', '110 °C', '120 °C'], 1),
    K('Mi a víz kémiai képlete?', ['CO₂', 'H₂O₂', 'H₂O', 'O₂'], 2),
    K('Melyik a Naprendszer legnagyobb bolygója?', ['Szaturnusz', 'Jupiter', 'Neptunusz', 'Föld'], 1),
    K('Melyik bolygót hívják „vörös bolygónak”?', ['Vénusz', 'Merkúr', 'Mars', 'Jupiter'], 2),
    K('Melyik a Naprendszer legkisebb bolygója?', ['Merkúr', 'Mars', 'Vénusz', 'Plútó'], 0),
    K('Hány csontja van egy felnőtt embernek?', ['156', '206', '256', '306'], 1),
    K('Melyik elem vegyjele az Au?', ['Ezüst', 'Alumínium', 'Arany', 'Argon'], 2),
    K('Kb. mekkora a fény sebessége vákuumban?', ['300 km/s', '30 000 km/s', '300 000 km/s', '3 000 000 km/s'], 2),
    K('Melyik gázt veszik fel a növények a fotoszintézishez?', ['Oxigén', 'Nitrogén', 'Szén-dioxid', 'Hidrogén'], 2),
    K('Melyik magyar tudós kapott Nobel-díjat a C-vitaminnal kapcsolatos kutatásaiért?', ['Szent-Györgyi Albert', 'Neumann János', 'Semmelweis Ignác', 'Teller Ede'], 0)] },

  { id: 'informatika', ikon: '💻', cim: 'Informatika', mod: 'kviz', ido: 20, k: [
    K('Hány bitből áll egy bájt?', ['4', '8', '16', '32'], 1),
    K('Mit jelent a RAM rövidítés?', ['Read Access Memory', 'Random Access Memory', 'Rapid Action Module', 'Run All Memory'], 1),
    K('Mennyi az 1010 kettes számrendszerbeli szám tízes számrendszerben?', ['8', '10', '12', '1010'], 1),
    K('Hány bájt egy kibibájt (KiB)?', ['1000', '1012', '1024', '2048'], 2),
    K('Mit jelent a 404-es HTTP-hibakód?', ['A szerver túlterhelt', 'Nincs jogosultság', 'Az oldal nem található', 'Átirányítás'], 2),
    K('Ki írta az első Linux-kernelt?', ['Bill Gates', 'Linus Torvalds', 'Steve Jobs', 'Guido van Rossum'], 1),
    K('Ki alkotta meg a Python programozási nyelvet?', ['Guido van Rossum', 'Dennis Ritchie', 'James Gosling', 'Bjarne Stroustrup'], 0),
    K('Mire való a Ctrl + Z billentyűkombináció?', ['Mentés', 'Másolás', 'Visszavonás', 'Kivágás'], 2),
    K('Melyik NEM programozási nyelv?', ['JavaScript', 'Photoshop', 'C++', 'Rust'], 1),
    K('Melyik magyar származású tudós nevéhez fűződik a mai számítógépek felépítésének elve?', ['Kemény János', 'Neumann János', 'Kármán Tódor', 'Bolyai János'], 1)] },

  { id: 'sport', ikon: '⚽', cim: 'Sport', mod: 'kviz', ido: 20, k: [
    K('Hány játékos van egy labdarúgócsapatból egyszerre a pályán?', ['9', '10', '11', '12'], 2),
    K('Milyen eredménnyel győzte le az Aranycsapat Angliát a Wembley-ben 1953-ban?', ['3:2', '4:2', '6:3', '7:1'], 2),
    K('Ki volt az Aranycsapat csapatkapitánya?', ['Puskás Ferenc', 'Albert Flórián', 'Kocsis Sándor', 'Grosics Gyula'], 0),
    K('Hány karika van az olimpiai zászlón?', ['4', '5', '6', '7'], 1),
    K('Milyen hosszú a maratoni futás?', ['40 km', '42,195 km', '45 km', '50 km'], 1),
    K('Hány játékos van egy kosárlabdacsapatból egyszerre a pályán?', ['5', '6', '7', '11'], 0),
    K('Melyik sportágban nyert olimpiai aranyakat Egerszegi Krisztina?', ['Kajak-kenu', 'Torna', 'Úszás', 'Vívás'], 2),
    K('Kinek a beceneve az „Iron Lady”?', ['Hosszú Katinka', 'Kozák Danuta', 'Jakabos Zsuzsanna', 'Csák Ibolya'], 0),
    K('Hányszoros olimpiai bajnok a magyar férfi vízilabda-válogatott?', ['5', '7', '9', '11'], 2),
    K('Melyik sportág kifejezése a „bréklabda”?', ['Röplabda', 'Tenisz', 'Golf', 'Kézilabda'], 1)] },

  { id: 'muveltseg', ikon: '🎓', cim: 'Általános műveltség', mod: 'kviz', ido: 20, k: [
    K('Ki festette a Mona Lisát?', ['Michelangelo', 'Raffaello', 'Leonardo da Vinci', 'Botticelli'], 2),
    K('Ki írta a Himnusz szövegét?', ['Vörösmarty Mihály', 'Kölcsey Ferenc', 'Petőfi Sándor', 'Arany János'], 1),
    K('Ki zenésítette meg a Himnuszt?', ['Liszt Ferenc', 'Kodály Zoltán', 'Erkel Ferenc', 'Bartók Béla'], 2),
    K('Melyik a Föld legnagyobb óceánja?', ['Atlanti-óceán', 'Indiai-óceán', 'Csendes-óceán', 'Jeges-tenger'], 2),
    K('Melyik a legnagyobb területű ország?', ['Kanada', 'Kína', 'USA', 'Oroszország'], 3),
    K('Mi Japán fővárosa?', ['Kiotó', 'Oszaka', 'Tokió', 'Szöul'], 2),
    K('Hány perc van egy napban?', ['1240', '1440', '1640', '2400'], 1),
    K('Melyik magyar író kapott irodalmi Nobel-díjat 2002-ben?', ['Kertész Imre', 'Márai Sándor', 'Esterházy Péter', 'Krasznahorkai László'], 0),
    K('Ki találta fel a bűvös kockát?', ['Rubik Ernő', 'Bíró László', 'Jedlik Ányos', 'Puskás Tivadar'], 0),
    K('Ki festette a Siralomházat?', ['Szinyei Merse Pál', 'Munkácsy Mihály', 'Csontváry Kosztka Tivadar', 'Rippl-Rónai József'], 1)] },

  { id: 'angol', ikon: '🇬🇧', cim: 'Angol szókincs és nyelvtan', mod: 'kviz', ido: 15, k: [
    K('Mit jelent: „Wednesday”?', ['Kedd', 'Szerda', 'Csütörtök', 'Péntek'], 1),
    K('Mi a „go” ige múlt ideje?', ['goed', 'gone', 'went', 'goes'], 2),
    K('Mi a „mouse” többes száma?', ['mouses', 'mice', 'mouse', 'meese'], 1),
    K('Melyik a helyes? „I ___ a student.”', ['is', 'are', 'am', 'be'], 2),
    K('Melyik a helyes? „She ___ to school every day.”', ['go', 'goes', 'going', 'gone'], 1),
    K('Mi a „cheap” ellentéte?', ['expensive', 'small', 'poor', 'easy'], 0),
    K('Hogy mondják angolul: locsolókanna?', ['water bottle', 'watering can', 'garden hose', 'sprinkler'], 1),
    K('Mit jelent: „lightning”?', ['Világítás', 'Villám', 'Mennydörgés', 'Vihar'], 1),
    K('Melyik a helyes? „There ___ two apples on the table.”', ['is', 'are', 'be', 'am'], 1),
    K('Mi a „good” középfoka?', ['gooder', 'more good', 'better', 'best'], 2)] },

  { id: 'fejszamolas', ikon: '🧮', cim: 'Fejszámolás', mod: 'kviz', ido: 15, k: [
    K('7 × 8 = ?', ['54', '56', '58', '64'], 1, 10),
    K('Mennyi 200-nak a 15%-a?', ['15', '20', '30', '35'], 2),
    K('√144 = ?', ['11', '12', '14', '16'], 1, 10),
    K('2¹⁰ = ?', ['512', '1000', '1024', '2048'], 2),
    K('Mennyi tizedes törtként az 1/4?', ['0,14', '0,25', '0,4', '0,75'], 1, 10),
    K('3³ = ?', ['9', '18', '27', '33'], 2, 10),
    K('Mennyi egy háromszög belső szögeinek összege?', ['90°', '180°', '270°', '360°'], 1),
    K('Melyik prímszám?', ['15', '21', '17', '27'], 2),
    K('0,5 + 0,25 = ?', ['0,30', '0,55', '0,75', '1,25'], 2, 10),
    K('Egy 60 km/h-val haladó autó mennyi idő alatt tesz meg 45 km-t?', ['30 perc', '40 perc', '45 perc', '50 perc'], 2)] },

  { id: 'karacsony', ikon: '🎄', cim: 'Karácsonyi kvíz', mod: 'kviz', ido: 20, k: [
    K('Melyik napon van a Mikulás?', ['December 1.', 'December 6.', 'December 13.', 'December 24.'], 1),
    K('Hány gyertya van az adventi koszorún?', ['3', '4', '5', '7'], 1),
    K('Milyen nyelven írták eredetileg a „Csendes éj” című dalt?', ['Angol', 'Latin', 'Német', 'Magyar'], 2),
    K('Melyik napon van Luca napja?', ['December 6.', 'December 13.', 'December 21.', 'December 26.'], 1),
    K('Milyen színű Rudolf, a rénszarvas orra?', ['Fekete', 'Piros', 'Arany', 'Kék'], 1),
    K('Melyik ország Lappföldjén van a hagyomány szerint a Mikulás otthona?', ['Norvégia', 'Svédország', 'Finnország', 'Izland'], 2),
    K('Melyik a bejgli két klasszikus tölteléke?', ['Alma és túró', 'Mák és dió', 'Lekvár és csoki', 'Gesztenye és meggy'], 1),
    K('Melyik édesség jellegzetesen magyar karácsonyfadísz?', ['Mézeskalács', 'Szaloncukor', 'Cukorpálca', 'Marcipán'], 1),
    K('Mikor van vízkereszt, amikor hagyományosan leszedik a karácsonyfát?', ['December 31.', 'Január 1.', 'Január 6.', 'Február 2.'], 2),
    K('Melyik hal a hagyományos magyar karácsonyi halászlé fő alapanyaga?', ['Pisztráng', 'Ponty', 'Lazac', 'Tőkehal'], 1)] },

  { id: 'locsolas', ikon: '💧', cim: 'Locsolás és kert', mod: 'kviz', ido: 20, k: [
    K('Mikor a legjobb locsolni nyáron?', ['Délben', 'Kora reggel', 'Délután 3-kor', 'Mindegy'], 1),
    K('Miért jó a csepegtető öntözés?', ['Gyorsabban nőnek tőle a gyomok', 'A vizet közvetlenül a gyökérhez juttatja, kevesebb vész el', 'Hűti a leveleket', 'Nem kell hozzá víz'], 1),
    K('Mire jó a mulcsozás?', ['Csökkenti a talaj párolgását', 'Növeli a gyomosodást', 'Savanyítja az esővizet', 'Elűzi a madarakat'], 0),
    K('Hogy hívják a föld alatti esővízgyűjtő tartályt?', ['Ciszterna', 'Akna', 'Kút', 'Zsilip'], 0),
    K('Melyik növény bírja legjobban a szárazságot?', ['Páfrány', 'Hortenzia', 'Levendula', 'Rizs'], 2),
    K('Melyik NEM öntözési mód?', ['Csepegtető', 'Esőztető', 'Mikroszórófejes', 'Szárazfutásos'], 3),
    K('Mit mér a tenziométer a kertben?', ['A szél erejét', 'A talaj nedvességét', 'A napsütés idejét', 'A víz keménységét'], 1),
    K('Miért nem jó esténként sűrűn a leveleket locsolni?', ['Mert éjjel nő a víz ára', 'Mert a nedves lombon könnyebben elszaporodnak a gombás betegségek', 'Mert a víz megfagy', 'Mert a gyökér éjjel alszik'], 1),
    K('Melyik napon locsolkodnak a népszokás szerint?', ['Húsvéthétfő', 'Pünkösd', 'Szilveszter', 'Nagypéntek'], 0),
    K('Mi a feladata a mágnesszelepnek egy automata öntözőrendszerben?', ['Méri az esőt', 'Vezérlésre nyitja és zárja a víz útját', 'Szűri a vizet', 'Növeli a víznyomást'], 1)] },

  { id: 'osztalyprogram', ikon: '🎉', cim: 'Közös program', mod: 'szav', ido: 30, k: [
    S('Mit csináljunk legközelebb együtt?', ['Mozi', 'Kirándulás', 'Bowling', 'Társasjáték-est', 'Sütögetés']),
    S('Melyik nap lenne a legjobb?', ['Péntek délután', 'Szombat', 'Vasárnap', 'Hétköznap este']),
    S('Mennyit költenél rá fejenként?', ['Semmit', 'Max. 2000 Ft', 'Max. 5000 Ft', 'Több is mehet'])] },

  { id: 'karacsonyibuli', ikon: '🎁', cim: 'Karácsonyi buli', mod: 'szav', ido: 30, k: [
    S('Legyen ajándékcsere (titkos Mikulás)?', ['Igen', 'Nem']),
    S('Mennyi legyen az ajándék értékhatára?', ['1000 Ft', '2000 Ft', '3000 Ft', '5000 Ft']),
    S('Mi legyen a kaja?', ['Pizza', 'Mindenki hoz valamit', 'Szendvicsek', 'Sütemények']),
    S('Milyen zene szóljon?', ['Karácsonyi dalok', 'Slágerek', 'Mindenki választhat egyet', 'Nem kell zene'])] },

  { id: 'visszajelzes', ikon: '📝', cim: 'Gyors visszajelzés', mod: 'szav', ido: 30, k: [
    S('Mennyire tetszett összességében?', ['Nagyon', 'Tetszett', 'Közepes', 'Nem igazán']),
    S('Mennyire volt érthető?', ['Teljesen', 'Nagyrészt', 'Részben', 'Nem volt az']),
    S('Milyen volt a tempó?', ['Túl lassú', 'Pont jó', 'Túl gyors']),
    S('Részt vennél még hasonlón?', ['Igen', 'Talán', 'Nem'])] }
];
