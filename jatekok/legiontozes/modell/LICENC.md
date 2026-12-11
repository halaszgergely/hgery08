# A `modell/` mappa gépmodelljei

Minden modell **közkincs (CC0 1.0)**: szabadon felhasználható, módosítható és terjeszthető, a szerző megnevezése nem kötelező. A szerzőket ettől függetlenül megnevezzük.

| Fájl | Gép a játékban | Forrás | Szerző |
|---|---|---|---|
| `../../locsolovaros/modell/kisgep.glb` | HGWS Permetező | Airplane Pack (2017): SmallPlane | Quaternius |
| `utasszallito.glb` | HGWS 747 Öntöző Óriás | Airplane Pack (2017): Commercial Airplane | Quaternius |
| `vadasz.glb` | HGWS Vadászöntöző | Airplane Pack (2017): Military Airplane | Quaternius |
| `helikopter.glb` | HGWS Locsolókopter | „Helicopter” – https://poly.pizza/m/EQJ2MECUbx | kazuma |
| `an2.glb` | HGWS Ancsa | „an-2 airplane lowpoly” – OpenGameArt.org, saját textúrával | OpenGameArt-közreműködő |

- Quaternius: https://quaternius.com (CC0 1.0)
- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/

A fájlok GitHubon tükrözött példányokból származnak (`preetanshmgohil-sketch/open-world-3d`, `alexbieber/GTA-mini`, `anshaneja5/skyline-run`), a licencet a tükrök forrásjegyzéke rögzíti.
Átalakítás: `tools/legimodell.py` (méteres lépték, orr −Z, a textúra nélküli modelleken csúcsszínnel festett HGWS-színek, hegesztett, normálok nélküli hálók; a forgó légcsavart és rotort a játék rajzolja). Az An–2 a three.js FBXLoader + GLTFExporter párosával lett GLB.

A többi gép (Concorde, Herkules, kétfedelű, hidroplán, vitorlázó, Kamov, Chinook, giroplán, drón, léghajó és társaik) a játék saját, kódból épített modellje: ezekhez nem találtunk szabadon felhasználható modellt.

A repülőterek előterén parkoló gépek a fenti modellek és a játék saját gépei; a földi járművek (tartálykocsi, tűzoltó, furgon, platós) a Locsoló Város autómodelljei (Rgsdev – Free Low Poly Vehicles Pack, Quaternius; lásd `jatekok/locsolovaros/CREDITS.md`). Elhelyezés: `js/eloter.js`.
