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
     statusz  – '' | 'uj' | 'beta' | 'hamarosan'   (a 'hamarosan' kártya nem kattintható, mappa sem kell hozzá)
     link     – csak ha nem az eszkozok/<id>/index.html az eszköz (másik fájl vagy teljes https:// cím)
     ujlap    – true: új böngészőfülön nyílik, nem az oldalba ágyazva (külső címnél mindig így nyílik) */
export const ESZKOZOK = [
  { id: 'hydra', cim: 'Hydra AI', rovid: 'A HGWS saját mesterséges intelligenciája. Kérdezz tőle bármit – locsolás, PLC, élet.', ikon: 'droplet', szin: '#3aa7ff', statusz: 'uj' },
  { id: 'videoszerkeszto', cim: 'Videószerkesztő', rovid: 'Több sávos vágás, feliratozás, áttűnés és tömörítés megadott fájlméretre – közvetlenül a böngészőben.', ikon: 'film', szin: '#e8b656', statusz: 'uj' },
  { id: 'gifkeszito', cim: 'GIF-készítő', rovid: 'Videókból GIF, egyszerre több fájlból is – vágás, méret, sebesség, oda-vissza. Minden a böngészőben fut.', ikon: 'clapperboard', szin: '#ff8ad8', statusz: 'uj' },
  { id: 'fajlkuldo', cim: 'Fájlküldő', rovid: 'Fájlok közvetlenül egyik böngészőből a másikba – link vagy QR-kód, kétoldali elfogadás, ellenőrzőkód.', ikon: 'send', szin: '#5ee08a', statusz: 'uj' },
  { id: 'robosim', cim: 'RoboSim', rovid: 'Hattengelyes robotkar szimulátora: mozgatás, pontok betanítása, programírás és futtatás 3D-ben, .LS exporttal és importtal.', ikon: 'wrench', szin: '#2d6cdf', statusz: 'uj' },
  { id: 'letolto', cim: 'Közösségimédia-letöltő', rovid: 'Videók és képek mentése a közösségi oldalakról.', ikon: 'download', szin: '#6cc6ff', statusz: 'hamarosan' }
];
