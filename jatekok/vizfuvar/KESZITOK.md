# HGWS Vízfuvar – készítők, források, licencek

## Térkép és domborzat
- Úthálózat, épületek, vizek, helynevek: © OpenStreetMap-közreműködők, ODbL – a Holtváros vármegyei térképeiből (`jatekok/holtvaros/terkep`).
- Domborzat: Viewfinder Panoramas 3" (J. de Ferranti) – `jatekok/legiontozes/dem`; a határon túl AWS Terrain Tiles (Mapzen; SRTM, GMTED és mások).
- A fuvarcélok, a telephely és a benzinkutak helye: `tools/vizfuvar_celok.py` számolja az OSM-adatokból (`adat/celok.json`); a tartályos célok (kertek, szántóföldek, üzemek, falvak): `tools/vizfuvar_tcelok.py` (`adat/tcelok.json`).

## 3D modellek
- **Motoros figura:** [Quaternius – Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularmen.html) (Worker), **CC0** – a Locsoló Város modellkészletéből (`jatekok/locsolovaros/modell`), ülő pózban.
- **A térkép modelljei** (`modell/terkep/*.glb`: telephely, benzinkút, lámpák, villanyoszlopok, buszmegállók, padok, kukák, táblák, fák, bokrok) és **felületei** (`assets/terkep`: aszfalt, járda, fű, vakolat, tégla, cserép, ablakok, lombok): a játék saját modelljei és textúrái, a `tools/terkepgep` készíti őket. Ha nem töltődnek be, egyszerű, rajzolt változat látszik.
- **A járművek és a pótkocsik** (`modell/flotta/*.glb`): a játék saját modelljei, a `tools/jarmugep` készíti őket (geometria, festés, árnyékolás, színmaszk), valódi típusok arányai után, HGWS-festésben. A betöltésükig, illetve hiba esetén a kódból épített változat látszik (`js/jarmuvek.js`, `js/jarmuvek2.js`). Kivétel a BRDM-Úszó és az Öntözőtank, lásd lent.
- A ballon saját, kódból épített modell.
- Az Arany Locsolófejek helye: Miskolc és környéke nevezetes pontjai (`js/jarmuadat.js`).
- `?rajzolt` paraméterrel minden a kódból épített változatban jelenik meg.

## Letöltött járműmodellek (`modell/jarmu/*.glb`)
Minden modell **CC BY 4.0** licencű (szabadon felhasználható, a szerző feltüntetésével), forrás: Sketchfab. A játékhoz a `tools/glbjarmu.py` alakította át őket: méretezés, tájolás, a kerekek külön forgatható részként, kisebb textúrák.
A Vízfuvar ezek közül a BRDM-Úszót és az Öntözőtankot használja, a Trabó és a Lado a rallyban fut.
- **Trabó 601 (rally):** [Trabant lowpoly](https://sketchfab.com/3d-models/302a341602134d248cdb93ec149ad6ec) – Bessarabian Femboy ([@vjuhandkx](https://sketchfab.com/vjuhandkx))
- **Ladó VFTS (rally):** [Old Car - VAZ 2107](https://sketchfab.com/3d-models/91270dab9d1a47c7ba7ffaaf8c8b0beb) – Arkady Gribachev ([@prephonat](https://sketchfab.com/prephonat))
- **BRDM-Úszó:** [BRDM-2](https://sketchfab.com/3d-models/4f455fa62f3149259d4c4a9a155f747a) – 42manako ([@42manako](https://sketchfab.com/42manako))
- **HGWS Öntözőtank:** [T-55AM](https://sketchfab.com/3d-models/0f8969708cc34b3caf9e45b7113e0e68) – 42manako ([@42manako](https://sketchfab.com/42manako))

## Rádió
Az állomáslista: `radio/allomasok.json`. Ha egy állomásnak van `stream` címe, a forrásállomás élő adása szól, a nevével és honlapjával feltüntetve.
Üres `stream` esetén a játék saját, a böngészőben generált zenét játszik az állomás stílusában (jogvédett felvétel nélkül).
A Locsoló Info műsora (hírek, reklámok, Csöpi bácsi meséi) saját, kitalált szöveg; felolvasás a böngésző magyar beszédhangjával.

## Utcakép
A fák, a parkoló autók és az utcabútorok (`js/utcakep.js`) saját modellek; a parkoló autók a játék járműveinek egyszerűsített, felirat nélküli változatai (`modell/terkep/kocsi_*.glb`). Az utak, a házak és a gyep a közös `legiontozes/js/osm.js` és `terep.js` rajzolójából jönnek, a Vízfuvar saját felületeivel.

## Hangok
Motor, duda, index, víz, csattanás: Web Audióval, a böngészőben előállítva.

Minden cég és szereplő kitalált, a járműnevek paródiák. A letöltött modelleken a szerzőik által készített eredeti feliratok és matricák is látszanak.
