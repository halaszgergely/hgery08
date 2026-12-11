# HGWS Vízfuvar – készítők, források, licencek

## Térkép és domborzat
- Úthálózat, épületek, vizek, helynevek: © OpenStreetMap-közreműködők, ODbL – a Holtváros vármegyei térképeiből (`jatekok/holtvaros/terkep`).
- Domborzat: Viewfinder Panoramas 3" (J. de Ferranti) – `jatekok/legiontozes/dem`; a határon túl AWS Terrain Tiles (Mapzen; SRTM, GMTED és mások).
- A fuvarcélok, a telephely és a benzinkutak helye: `tools/vizfuvar_celok.py` számolja az OSM-adatokból (`adat/celok.json`).

## 3D modellek
- **Motoros figura:** [Quaternius – Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularmen.html) (Worker), **CC0** – a Locsoló Város modellkészletéből (`jatekok/locsolovaros/modell`), ülő pózban.
- **A telephely épületei** (iroda, garázs, szivattyúház, tartály): [Kenney – City Kit Industrial](https://kenney.nl/assets/city-kit-industrial), **CC0** – `assets/modell/`.
- A járművek (Babettó, Rigó-13, Trabó 601), a ballon, a víztorony, a töltőállás és a benzinkút a játék saját, kódból épített modelljei: mopedhez és belső teres kisautóhoz nem találtunk szabadon felhasználható modellt.
- `?rajzolt` paraméterrel minden a kódból épített változatban jelenik meg.

## Rádió
Az állomáslista: `radio/allomasok.json`. Ha egy állomásnak van `stream` címe, a forrásállomás élő adása szól, a nevével és honlapjával feltüntetve.
Üres `stream` esetén a játék saját, a böngészőben generált zenét játszik az állomás stílusában (jogvédett felvétel nélkül).
A Locsoló Info műsora (hírek, reklámok, Csöpi bácsi meséi) saját, kitalált szöveg; felolvasás a böngésző magyar beszédhangjával.

## Utcakép
A fasorok és a parkoló autók (`js/utcakep.js`) a Locsoló Város modelljeiből épülnek: fa – Quaternius, Ultimate Stylized Nature (CC0); autók – Rgsdev, Free Low Poly Vehicles Pack és Quaternius (részletek: `jatekok/locsolovaros/CREDITS.md`). A gyep közeli részletei a közös terepárnyalóból jönnek (`legiontozes/js/terep.js`).

## Hangok
Motor, duda, index, víz, csattanás: Web Audióval, a böngészőben előállítva.

Minden jármű, cég és szereplő kitalált; a valódi járművekre csak a formájuk és a hangulatuk utal, márkanév és logó nélkül.
