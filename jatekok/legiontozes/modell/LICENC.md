# A `modell/` mappa gépmodelljei

Minden modell és textúra **saját készítésű**, külső forrásból származó elemet nem tartalmaz. A formák a valódi típusok nyilvános méretei és arányai alapján készültek, HGWS-festésben, fegyverzet nélkül.

| Fájl | Gép a játékban | Mintája |
|---|---|---|
| `permetezo.glb` | HGWS Permetező | Air Tractor AT-502 |
| `ancsa.glb` | HGWS Ancsa | Antonov An-2 |
| `vadasz.glb` | HGWS Vadászöntöző | JAS 39 Gripen |
| `f14.glb` | HGWS F-14 Vízimacska | F-14 Tomcat |
| `concorde.glb` | HGWS Szuperszonikus Locsoló | Concorde |
| `jumbo.glb` | HGWS 747 Öntöző Óriás | Boeing 747-400 |
| `herkules.glb` | HGWS Teherszállító Öntöző | C-130 Hercules |
| `ketelt.glb` | HGWS Kétéltű | Canadair CL-415 |
| `hidro.glb` | HGWS Hidroplán | Cessna 172 úszótalpon |
| `vitorlazo.glb` | HGWS Vitorlázó Locsoló | Schleicher ASK 21 |
| `kopter.glb` | HGWS Locsolókopter | AS350 Écureuil |
| `kamov.glb` | HGWS Ka-26 „Kamov” | Kamov Ka-26 |
| `chinook.glb` | HGWS Duplarotoros Vízhordó | CH-47 Chinook |
| `giro.glb` | HGWS Autogiró | Magni M16 |
| `dron.glb` | HGWS Locsolódrón | DJI Agras |
| `leghajo.glb` | HGWS Öntözőléghajó | Zeppelin NT |
| `zero.glb` | Zero különgépe | Mitsubishi A6M Zero |

Előállítás: `python3 tools/legigep/gepek.py <kimeneti mappa> [gép…]` (numpy, opencv, trimesh, embreex, Pillow); a gépek adatai a kimeneti mappa `adat.json`-jából kerülnek a `js/gepadat.js`-be. Az F-14 külön készült, a többinél részletesebb modellből.

Letölteni csak a kiválasztott és a közelben parkoló gépek modelljét kell. Ha egy fájl nem érhető el, a kódból épített tartalékmodell jelenik meg.

A repülőterek földi járművei a Locsoló Város autómodelljei (lásd `jatekok/locsolovaros/CREDITS.md`). Elhelyezés: `js/eloter.js`.
