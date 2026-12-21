/* HGWS – Online eszközeink: az eszközök listája. Az oldalon a bal menü „Online eszközeink” füle (#/eszkozok) ezt mutatja.

   ÚJ ESZKÖZ FELVÉTELE
     1. Másold le az eszkozok/minta mappát az eszköz nevére: eszkozok/<id>/  (az index.html az eszköz maga)
     2. Vegyél fel egy bejegyzést az ESZKOZOK tömbbe (a sorrend a megjelenés sorrendje)
     3. Futtasd: python3 tools/verzio.py

   Mezők:
     id       – az eszköz azonosítója = a mappa neve; az eszköz a #/eszkozok/<id> címen nyílik meg
     cim      – a kártya címe
     rovid    – egy-két mondat a kártyára
     ikon     – ikon neve a css/icons.css-ből „ic-” nélkül (pl. 'film', 'download', 'wrench')
     szin     – a kártya színe (#rrggbb)
     statusz  – '' | 'uj' | 'frissitve' | 'beta' | 'hamarosan'   (az 'uj' és a 'frissitve' egy hét után magától lekerül)
     hozzaadva – 'ÉÉÉÉ-HH-NN': ettől számít az egy hét az 'uj' jelvénynél   (a 'hamarosan' kártya nem kattintható, mappa sem kell hozzá)
     link     – csak ha nem az eszkozok/<id>/index.html az eszköz (másik fájl vagy teljes https:// cím)
     ujlap    – true: új böngészőfülön nyílik, nem az oldalba ágyazva (külső címnél mindig így nyílik)
     unl      – true: alapból Unlisted (nincs a listában, linkkel és az Unlisted oldalon érhető el)

   A láthatóságot, a jelvényt, a „csak béta” és az „előre” beállítást az adminok a Kezelés → Eszközök oldalon
   felülírhatják (Firestore meta/eszkozok, js/eszkoz-beall.js) – ez a fájl csak az alapértéket adja. */
export const ESZKOZOK = [
  { id: 'hydra', cim: 'Hydra AI', rovid: 'A HGWS saját mesterséges intelligenciája. Kérdezz tőle bármit – locsolás, PLC, élet.', ikon: 'droplet', szin: '#3aa7ff', statusz: 'uj', hozzaadva: '2026-12-02' },
  { id: 'videoszerkeszto', cim: 'Videószerkesztő', rovid: 'Több sávos vágás, feliratozás, áttűnés és tömörítés megadott fájlméretre – közvetlenül a böngészőben.', ikon: 'film', szin: '#e8b656', statusz: 'uj', hozzaadva: '2026-12-02' },
  { id: 'gifkeszito', cim: 'GIF-készítő', rovid: 'Videókból vagy képekből GIF, egyszerre több fájlból is – vágás, méret, sebesség, oda-vissza. Minden a böngészőben fut.', ikon: 'clapperboard', szin: '#ff8ad8', statusz: 'uj', hozzaadva: '2026-12-03' },
  { id: 'fajlkuldo', cim: 'Fájlküldő', rovid: 'Fájlok közvetlenül egyik böngészőből a másikba – link vagy QR-kód, kétoldali elfogadás, ellenőrzőkód.', ikon: 'send', szin: '#5ee08a', statusz: 'uj', hozzaadva: '2026-12-02' },
  { id: 'feliratozo', cim: 'Feliratozó', rovid: 'Automatikus magyar felirat a videóhoz: beszédfelismerés a böngészőben, szerkesztés idővonalon, fordítás angolra, SRT/VTT és beégetés.', ikon: 'languages', szin: '#ffd35a', statusz: 'uj', hozzaadva: '2026-12-05' },
  { id: 'kozosnezes', cim: 'Közös nézés', rovid: 'YouTube-videó, videólink vagy saját fájl együtt, szinkronban – csevegéssel, kóddal vagy linkkel csatlakozva.', ikon: 'popcorn', szin: '#ff7a6e', statusz: 'beta', hozzaadva: '2026-12-05' },
  { id: 'kviz', cim: 'Kvíz és szavazás', rovid: 'Élő kvíz vagy szavazás kivetítőre: a játékosok kóddal vagy QR-kóddal csatlakoznak a telefonjukról.', ikon: 'trophy', szin: '#c79bff', statusz: 'beta', hozzaadva: '2026-12-05' },
  { id: 'utvonal', cim: 'Útvonaltervező', rovid: 'Több megálló a térképen, a legjobb sorrend, táv, idő, üzemanyag és költség, nyomtatható menetlevél, GPX.', ikon: 'globe', szin: '#4dd6c7', statusz: 'uj', hozzaadva: '2026-12-05' },
  { id: 'plc', cim: 'PLC-szimulátor', rovid: 'Létradiagram-szerkesztő időzítőkkel és számlálókkal, élő áramfolyással és szimulált folyamatokkal (tartály, öntözés, lámpa, motor).', ikon: 'gauge', szin: '#5ee08a', statusz: 'uj', hozzaadva: '2026-12-05' },
  { id: 'villany', cim: 'Elektromos kalkulátor', rovid: 'Keresztmetszet, feszültségesés, motoráram, Ohm-törvény, ellenállás-színkód, soros/párhuzamos, LED-előtét, RC/LC.', ikon: 'zap', szin: '#ffb000', statusz: 'uj', hozzaadva: '2026-12-05' },
  { id: 'modellnezo', cim: '3D-modellnéző', rovid: 'GLB, GLTF, OBJ, STL, PLY, FBX és 3MF megnyitása, méretek és mérés, animációk, átméretezés, export más formátumba.', ikon: 'maximize', szin: '#6cc6ff', statusz: 'uj', hozzaadva: '2026-12-05' },
  { id: 'kodjatszoter', cim: 'Kódjátszótér', rovid: 'HTML, CSS és JavaScript élő előnézettel és konzollal – mentett projektek, sablonok, megosztható link.', ikon: 'file-pen', szin: '#ff8ad8', statusz: 'uj', hozzaadva: '2026-12-05' },
  { id: 'robosim', cim: 'RoboSim', rovid: 'Hattengelyes robotkar szimulátora: mozgatás, pontok betanítása, programírás és futtatás 3D-ben, .LS exporttal és importtal.', ikon: 'wrench', szin: '#2d6cdf', statusz: 'uj', hozzaadva: '2026-12-02' },
  { id: 'kalkulator', cim: 'Öntözési kalkulátor', rovid: 'Mennyi víz kell a kertednek? Kertméret, növény, talaj és a helyi időjárás (párolgás, eső) alapján – liter/hét, gyakoriság, futási idő.', ikon: 'droplets', szin: '#3aa7ff', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'locsoljakma', cim: 'Locsoljak ma?', rovid: 'Egyetlen kérdés, egyetlen válasz: IGEN, NEM vagy MAJD ESTE – a tegnapi, mai és várható eső, a hőség és a szél alapján.', ikon: 'sprout', szin: '#5ee08a', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'qrkod', cim: 'QR-kód generátor', rovid: 'Szöveg, link, Wi-Fi, névjegy, e-mail vagy telefonszám QR-kódban – színek, logó, PNG és SVG. Minden a böngészőben fut.', ikon: 'hash', szin: '#c6b6ff', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'jelszo', cim: 'Jelszógenerátor', rovid: 'Erős jelszavak és magyar jelmondatok, entrópia és feltörési idő kijelzéssel. Semmit nem ment el.', ikon: 'key-round', szin: '#ff8a3d', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'keptomorito', cim: 'Képtömörítő', rovid: 'Több kép egyszerre: JPEG, WebP vagy PNG, átméretezés, EXIF törlése, előtte/utána csúszka, ZIP letöltés – szerver nélkül.', ikon: 'minimize', szin: '#f0a35e', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'fejleszto', cim: 'Fejlesztői eszközök', rovid: 'JSON formázó és validáló fanézettel, Base64, URL-kódolás, JWT dekódoló és SHA hash – egy helyen.', ikon: 'command', szin: '#7cc4ff', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'elszamolo', cim: 'Közös kiadás-elszámoló', rovid: 'Ki fizetett, ki tartozik? Csoportok, kiadások, egyenlegek és a lehető legkevesebb utalás – linkkel megosztható.', ikon: 'users', szin: '#5ee0c8', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'linkrovidito', cim: 'Linkrövidítő', rovid: 'Rövid hgery08.hu/x/… linkek saját kóddal, QR-kóddal és kattintás-statisztikával.', ikon: 'link', szin: '#6cc6ff', statusz: 'beta', hozzaadva: '2026-12-04' },
  { id: 'pixelvaszon', cim: 'Pixelvászon', rovid: 'Közös vászon, ahová bárki letehet egy pixelt pár másodpercenként – és mindenki élőben látja.', ikon: 'palette', szin: '#e45cff', statusz: 'beta', hozzaadva: '2026-12-04' },
  { id: 'konfigurator', cim: 'Locsolófej-konfigurátor', rovid: 'Állítsd össze álmaid locsolófejét: tömör arany, RGB, turbó mód, AI-vezérlés. Lízing is van. (Paródia.)', ikon: 'sparkles', szin: '#ffd35a', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'ugyfelszolgalat', cim: 'HGWS Ügyfélszolgálat', rovid: 'Hívja ügyfélszolgálatunkat! Ön a 3. a sorban. Hívása fontos számunkra.', ikon: 'headphones', szin: '#ff7a6e', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'hibauzenet', cim: 'Hibaüzenet-generátor', rovid: 'Windows XP, 7, 10 és 11 stílusú hibaablakok, PNG letöltéssel és trollmóddal.', ikon: 'triangle-alert', szin: '#ffb000', statusz: 'uj', hozzaadva: '2026-12-04' },
  { id: 'letolto', cim: 'Közösségimédia-letöltő', rovid: 'Videók és képek mentése a közösségi oldalakról.', ikon: 'download', szin: '#6cc6ff', statusz: 'hamarosan' }
];
