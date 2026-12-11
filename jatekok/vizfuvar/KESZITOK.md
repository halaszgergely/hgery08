# HGWS Vízfuvar – készítők, források, licencek

## Térkép és domborzat
- Úthálózat, épületek, vizek, helynevek: © OpenStreetMap-közreműködők, ODbL – a Holtváros vármegyei térképeiből (`jatekok/holtvaros/terkep`).
- Domborzat: Viewfinder Panoramas 3" (J. de Ferranti) – `jatekok/legiontozes/dem`; a határon túl AWS Terrain Tiles (Mapzen; SRTM, GMTED és mások).
- A fuvarcélok, a telephely és a benzinkutak helye: `tools/vizfuvar_celok.py` számolja az OSM-adatokból (`adat/celok.json`); a tartályos célok (kertek, szántóföldek, üzemek, falvak): `tools/vizfuvar_tcelok.py` (`adat/tcelok.json`).

## 3D modellek
- **Motoros figura:** [Quaternius – Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularmen.html) (Worker), **CC0** – a Locsoló Város modellkészletéből (`jatekok/locsolovaros/modell`), ülő pózban.
- **A telephely épületei** (iroda, garázs, szivattyúház, tartály): [Kenney – City Kit Industrial](https://kenney.nl/assets/city-kit-industrial), **CC0** – `assets/modell/`.
- A 33 jármű (mopedek, személyautók, furgonok, teherautók, busz, nyerges vontatók, traktorok, kétéltű, tank), a pótkocsik, a ballon, a víztorony, a töltőállások és a benzinkút a játék saját, kódból épített modelljei (`js/jarmuvek.js`, `js/jarmuvek2.js`).
- Az Arany Locsolófejek helye: Miskolc és környéke nevezetes pontjai (`js/jarmuadat.js`).
- `?rajzolt` paraméterrel minden a kódból épített változatban jelenik meg.

## Letöltött járműmodellek (`modell/jarmu/*.glb`)
Minden modell **CC BY 4.0** licencű (szabadon felhasználható, a szerző feltüntetésével), forrás: Sketchfab. A játékhoz a `tools/glbjarmu.py` alakította át őket: méretezés, tájolás, a kerekek külön forgatható részként, kisebb textúrák; a teherautókról a platót, illetve a dobozt levágtuk, és a játék saját tartályfelépítménye került a helyére. A `?rajzolt` paraméterrel a kódból épített változat jelenik meg.
A modelleken nem szereplő járművek (Babettó, Rigó, Skodó, Opál Asztra, Barkasz, Robor, Csepöl, Rábca, Szkánia, Fendó, HGWS e-Furgon) kódból épülnek.
- **Trabó 601:** [Trabant lowpoly](https://sketchfab.com/3d-models/302a341602134d248cdb93ec149ad6ec) – Bessarabian Femboy ([@vjuhandkx](https://sketchfab.com/vjuhandkx))
- **Kispolszki 126:** [polish Fiat 126 P](https://sketchfab.com/3d-models/bc580a56b6ea421bb89431915bdb40ed) – bamber z prl ([@bamber.z.prl.2_jp_13_2_7.](https://sketchfab.com/bamber.z.prl.2_jp_13_2_7.))
- **Vartburg 353:** [Wartburg 311 Camping](https://sketchfab.com/3d-models/fab298c5be5d419eba528317c03ee131) – grupogreen ([@grupogreen](https://sketchfab.com/grupogreen))
- **Lado 2107 (és a rallyban a Ladó VFTS):** [Old Car - VAZ 2107](https://sketchfab.com/3d-models/91270dab9d1a47c7ba7ffaaf8c8b0beb) – Arkady Gribachev ([@prephonat](https://sketchfab.com/prephonat))
- **Lado Niva:** [Lada Niva](https://sketchfab.com/3d-models/26ebf5872bce4ff4ad2baee41882d6b2) – Greg McKechnie ([@mckechniegreg6](https://sketchfab.com/mckechniegreg6))
- **Szuzuki Szvift:** [Suzuki Swift](https://sketchfab.com/3d-models/0c95b53e58f348b4b6f13735707c611e) – r34maxpro ([@unitygtt34](https://sketchfab.com/unitygtt34))
- **UÁZ Buhanka:** [Uaz 452](https://sketchfab.com/3d-models/4f45aa2e9180437b9687b3d567069ca9) – Sergey Egelsky ([@egelsky](https://sketchfab.com/egelsky))
- **Fórd Tranzit:** [Ford Transit](https://sketchfab.com/3d-models/946d0b4c7ba040479b83cc5ebeaa7d68) – Nieve5677 ([@niev](https://sketchfab.com/niev))
- **Ivekó Dáli:** [Iveco Daily Van 2014](https://sketchfab.com/3d-models/30003fba5b074d6eb7bc74fd5e1e7d19) – Max ([@Max-7215](https://sketchfab.com/Max-7215))
- **IFE W50:** [ifa w50](https://sketchfab.com/3d-models/42ccea9f916b4a8bb2328fc39b547cf7) – nguyenson06 ([@nguyenson06](https://sketchfab.com/nguyenson06))
- **Zül-130:** [Zil 130](https://sketchfab.com/3d-models/f0eb399e57a249a7b7dd4058c64cf7b5) – javanilga ([@javanilga](https://sketchfab.com/javanilga))
- **Krász 255:** [low-poly KrAZ-255](https://sketchfab.com/3d-models/52e286e0d6274866a4a46ec975623806) – D_U ([@DU1701](https://sketchfab.com/DU1701))
- **Kamasz 5320 és Arany Kamasz:** [Kamaz 5330](https://sketchfab.com/3d-models/e86a62f4b8c84e03b2c6e32c51474bc7) – Brout ([@davidbroutian](https://sketchfab.com/davidbroutian))
- **Unimók:** [Unimog Truck](https://sketchfab.com/3d-models/72caf995b6064890b7bc62371cc79f36) – Levi Giovani ([@levigiovani](https://sketchfab.com/levigiovani))
- **MEN TGZ:** [FTRC MAN TGS-E](https://sketchfab.com/3d-models/614f34c4e3e441b5b1233aba3bf65e5a) – Kevin Love SketchFab ([@Tyler_Kevin](https://sketchfab.com/Tyler_Kevin))
- **Ikarosz 260:** [USSR bus Ikarus from Everlasting Summer](https://sketchfab.com/3d-models/e4b9623fbe7e4cf2b32587f1440903c0) – EnotoButerbrodo ([@EnotoButerbrodo](https://sketchfab.com/EnotoButerbrodo))
- **Volvó FH:** [Caminhão de Corrida Volvo Fh](https://sketchfab.com/3d-models/285843882ec442eb803616a85e213eb8) – LuizZed36 ([@LuizZed36](https://sketchfab.com/LuizZed36))
- **Daff XF:** [2016 DAF XF - Play With Games](https://sketchfab.com/3d-models/b57cc7f008234ba188e482aaea43ad3a) – Villanueva-Jonatan-32621 ([@vj32621](https://sketchfab.com/vj32621))
- **Teszla Szemi:** [Tesla Semi](https://sketchfab.com/3d-models/39ffc7c746184e0c9ebd5bbcd0b405dd) – Oleksii Rozumnyi ([@Oleksii.Rozumnyi](https://sketchfab.com/Oleksii.Rozumnyi))
- **Bélarusz MTZ-80:** [MTZ-80_ Lowpoly](https://sketchfab.com/3d-models/6c1da5c5d3aa424cb5ac35d4833af047) – Vebis_V_stolb_GT ([@Vebis_V_stolb_GT](https://sketchfab.com/Vebis_V_stolb_GT))
- **BRDM-Úszó:** [BRDM-2](https://sketchfab.com/3d-models/4f455fa62f3149259d4c4a9a155f747a) – 42manako ([@42manako](https://sketchfab.com/42manako))
- **HGWS Öntözőtank:** [T-55AM](https://sketchfab.com/3d-models/0f8969708cc34b3caf9e45b7113e0e68) – 42manako ([@42manako](https://sketchfab.com/42manako))

## Rádió
Az állomáslista: `radio/allomasok.json`. Ha egy állomásnak van `stream` címe, a forrásállomás élő adása szól, a nevével és honlapjával feltüntetve.
Üres `stream` esetén a játék saját, a böngészőben generált zenét játszik az állomás stílusában (jogvédett felvétel nélkül).
A Locsoló Info műsora (hírek, reklámok, Csöpi bácsi meséi) saját, kitalált szöveg; felolvasás a böngésző magyar beszédhangjával.

## Utcakép
A fasorok és a parkoló autók (`js/utcakep.js`) a Locsoló Város modelljeiből épülnek: fa – Quaternius, Ultimate Stylized Nature (CC0); autók – Rgsdev, Free Low Poly Vehicles Pack és Quaternius (részletek: `jatekok/locsolovaros/CREDITS.md`). A gyep közeli részletei a közös terepárnyalóból jönnek (`legiontozes/js/terep.js`).

## Hangok
Motor, duda, index, víz, csattanás: Web Audióval, a böngészőben előállítva.

Minden cég és szereplő kitalált, a járműnevek paródiák. A letöltött modelleken a szerzőik által készített eredeti feliratok és matricák is látszanak.
