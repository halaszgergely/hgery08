# HGWS Rally – készítők, források, licencek

## Szakaszok
- **Valós nyomvonalak** (Mátra: Mátraháza – Parádsasvár, Mecsek: Orfű – Abaliget, Bükk: Répáshuta – Bükkszentkereszt): az út vonala © OpenStreetMap-közreműködők, ODbL; a domborzat Viewfinder Panoramas 3" (J. de Ferranti). Mindkettő a repó meglévő térképadataiból származik (`jatekok/holtvaros/terkep`, `jatekok/legiontozes/dem`); a kivágást a `tools/rallypalya.mjs` végzi (`palyak/*.json`).
  Az út szélessége, burkolata, a növényzet és a nézőpontok a játék kedvéért készültek, nem a valóságot követik.
- A többi szakasz (HGWS Tesztpálya, Locsolóvölgy, Sárrét, Szilárd-kanyon, Jégmező) kitalált, kódból generált.

## 3D modellek
- **Autók** (`modell/auto/*.glb`; a Trabó és a Ladó a Vízfuvar modelljét használja, lásd `jatekok/vizfuvar/KESZITOK.md`). Minden modell **CC BY 4.0** licencű (szabadon felhasználható, a szerző feltüntetésével), forrás: Sketchfab. A játékhoz a `tools/glbjarmu.py` alakította át őket: méretezés, tájolás, a kerekek külön forgatható részként, kisebb textúrák; a teherautókról a platót, illetve a dobozt levágtuk, és a játék saját tartályfelépítménye került a helyére. A `?rajzolt` paraméterrel a kódból épített változat jelenik meg.
- **Skodi 130 RS:** [Skoda 110 RS Coupe lowpoly](https://sketchfab.com/3d-models/5ce352a9608c4e1594b300fc17dd7989) – fishermans garage ([@fishermans](https://sketchfab.com/fishermans))
- **Lancsa Sztrátosz, Fordó Eszkort, Pezsó 205 T16, Lancsa Delta S4, HGWS Locsolórakéta (Ford RS200 karosszéria):** [1965-2002 Rally Cars](https://sketchfab.com/3d-models/2146acc1e3de409baf46d03a070d0526) – DisneyCars ([@supercarmodels](https://sketchfab.com/supercarmodels))
- **Audó Kvattró S1:** [Audi Quattro S1](https://sketchfab.com/3d-models/402697365eaa41a68a543b71d0e0bfa8) – TonyWony ([@TonyWony](https://sketchfab.com/TonyWony))
- **Lancsa 037:** [83' Lancia Rallye 037 (Martini Livery)](https://sketchfab.com/3d-models/97629bcffa3442e08e094e93093d3676) – ashminggu ([@ashminggu](https://sketchfab.com/ashminggu))
- **Lancsa Delta Integrálé:** [FREE Lancia Delta HF Integrale evo 2](https://sketchfab.com/3d-models/85614131e0dc4613a948472aaa935fc7) – TARANTULA ([@begemot.988888](https://sketchfab.com/begemot.988888))
- **Szubaró Impreza:** [98' Subaru Impreza 22B STi](https://sketchfab.com/3d-models/5a134fe54c3140b093c0660e63f0880e) – ashminggu ([@ashminggu](https://sketchfab.com/ashminggu))
- **Tojota Celika GT-Four:** [Toyota Celica GT-Four (ST205)](https://sketchfab.com/3d-models/61dd3dc3c803421f9006102571ce3ffa) – Mona x Supercars ([@Car2022](https://sketchfab.com/Car2022))
- **Skodi Fábia:** [Skoda Fabia RS WRC](https://sketchfab.com/3d-models/faf858b3ae324e398c15db62bfe015d5) – vecarz ([@heynic](https://sketchfab.com/heynic))
- **Hjundáj i20:** [2013 hyundai i20 wrc](https://sketchfab.com/3d-models/ebed05a17ac14cbdbd8f921864e68f2b) – amogusstrikesback2 ([@amogusstrikesback2](https://sketchfab.com/amogusstrikesback2))
- **Tojota Jarisz:** [Toyota GR Yaris Rally WRC](https://sketchfab.com/3d-models/1c2ce5ff548f4ab49d72183d1e0f2afe) – vecarz ([@heynic](https://sketchfab.com/heynic))
- **Fordó Puma:** [2021 Ford Puma Rally1](https://sketchfab.com/3d-models/b66d0653ceec4a9dbe9e51ef6e0153ce) – kevin (ケビン) ([@sohyalebret](https://sketchfab.com/sohyalebret))
- **Tartalék autók** (`?rajzolt`, vagy ha egy modell nem töltődik be): a Locsoló Város járműkészletéből (`jatekok/locsolovaros/modell`) – Rgsdev: Free Low Poly Vehicles Pack és Quaternius (részletek: `jatekok/locsolovaros/CREDITS.md`), a játék saját szárnyaival, lámpasoraival, sárfogóival és rajtszámaival.
- **Táj** (`modell/taj.bin`): fák, bokrok, sziklák, kaktuszok, sátor, farakás – [Kenney – Nature Kit](https://kenney.nl/assets/nature-kit); rajt- és célkapu, zászlók, korlátok, lelátó, torony, sátrak – [Kenney – Racing Kit](https://kenney.nl/assets/racing-kit). Mindkettő **CC0 1.0** (közkincs). Átalakítás: `tools/haborumodell.py`.

## Autók adatai
A tömeg, a teljesítmény, a nyomaték, a hajtás és a fokozatszám a korszak ismert rallyautóinak nyilvános műszaki adatait követi. A nevek kitalált paródiák. A karosszériák a fenti szerzők szabadon felhasználható modelljei; rajtuk a szerzők által megrajzolt eredeti festések és matricák látszanak.

## Hangok
Motor, turbó, gördülés, csikorgás, ütközés: Web Audióval, a böngészőben előállítva. A navigátor az itinert a böngésző magyar beszédhangjával olvassa fel (ha van ilyen).
