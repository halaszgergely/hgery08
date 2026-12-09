# A `modell/` mappa 3D-modelljei

Minden fájl **CC0 1.0 (közkincs)** licencű forrásból készült: szabadon felhasználható, módosítható és terjeszthető, a szerző megnevezése nem kötelező. A szerzőt ettől függetlenül megnevezzük.

| Fájl | Forrás | Szerző | Licenc |
|---|---|---|---|
| `shaun.glb`, `matt.glb`, `sam.glb`, `lis.glb` | Zombie Apocalypse Kit (2024): `Characters_Shaun`, `_Matt`, `_Sam`, `_Lis` | Quaternius | CC0 |
| `sport.glb`, `platos.glb`, `furgon.glb` | Zombie Apocalypse Kit (2024): `Vehicle_Sports`, `Vehicle_Pickup`, `Vehicle_Truck` | Quaternius | CC0 |
| `kisauto.glb`, `szedan.glb`, `kombi.glb`, `taxi.glb`, `jaror.glb` | LowPoly Cars (2018): `NormalCar2`, `NormalCar1`, `SUV`, `Taxi`, `Cop` | Quaternius | CC0 |

- Zombie Apocalypse Kit: https://quaternius.com/packs/zombieapocalypsekit.html
- LowPoly Cars: https://quaternius.itch.io/lowpoly-cars
- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/

A fájlokat a GitHubon tükrözött példányokból vettük (`series-ai/jam-ready-assets`, illetve `purham01/ISS-simulacija-auta`), és a `tools/varosmodell.py` alakította át:

- az alakokról lekerültek a kézbe adott fegyverhálók (a játék saját vízfegyvereit kapják);
- a közös színpaletta-textúra helyett csúcsszín van, a csúcsszín alfa csatornája a szerepet jelöli (bőr, felső, nadrág, haj, sapka, cipő), így színezhető át a ruha;
- a négy alak csontváza és mozgása azonos, ezért az animációk csak a `shaun.glb`-ben vannak; a nyugalmi pózzal egyező állandó sávok kimaradtak;
- a járművek egységes felépítést kaptak: `paint` (fényezés), `rest`, `glass`, `hl`/`tl` (lámpák), `sb`/`sr` (sziréna), `w0…w3` (kerekek); az orr −Z felé néz, a talp y = 0.
