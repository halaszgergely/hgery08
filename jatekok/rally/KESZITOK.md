# HGWS Rally – készítők, források, licencek

## Szakaszok
- **Valós nyomvonalak** (Mátra: Mátraháza – Parádsasvár, Mecsek: Orfű – Abaliget, Bükk: Répáshuta – Bükkszentkereszt): az út vonala © OpenStreetMap-közreműködők, ODbL; a domborzat Viewfinder Panoramas 3" (J. de Ferranti). Mindkettő a repó meglévő térképadataiból származik (`jatekok/holtvaros/terkep`, `jatekok/legiontozes/dem`); a kivágást a `tools/rallypalya.mjs` végzi (`palyak/*.json`).
  Az út szélessége, burkolata, a növényzet és a nézőpontok a játék kedvéért készültek, nem a valóságot követik.
- A többi szakasz (HGWS Tesztpálya, Locsolóvölgy, Sárrét, Szilárd-kanyon, Jégmező) kitalált, kódból generált.

## 3D modellek
- **Autók:** a Locsoló Város járműkészletéből (`jatekok/locsolovaros/modell`) – Rgsdev: Free Low Poly Vehicles Pack és Quaternius (részletek: `jatekok/locsolovaros/CREDITS.md`). A szárnyak, lámpasorok, sárfogók, rajtszámok a játék saját, kódból épített kiegészítői.
- **Táj** (`modell/taj.bin`): fák, bokrok, sziklák, kaktuszok, sátor, farakás – [Kenney – Nature Kit](https://kenney.nl/assets/nature-kit); rajt- és célkapu, zászlók, korlátok, lelátó, torony, sátrak – [Kenney – Racing Kit](https://kenney.nl/assets/racing-kit). Mindkettő **CC0 1.0** (közkincs). Átalakítás: `tools/haborumodell.py`.

## Autók adatai
A tömeg, a teljesítmény, a nyomaték, a hajtás és a fokozatszám a korszak ismert rallyautóinak nyilvános műszaki adatait követi. Minden név kitalált paródia, márkajelzés és logó nincs a játékban; a karosszériák általános, szabadon felhasználható modellek, nem a valódi autók másai.

## Hangok
Motor, turbó, gördülés, csikorgás, ütközés: Web Audióval, a böngészőben előállítva. A navigátor az itinert a böngésző magyar beszédhangjával olvassa fel (ha van ilyen).
