# A `modell/` mappa 3D-modelljei

Minden fájl **CC0 1.0 (közkincs)** licencű forrásból készült: szabadon felhasználható, módosítható és terjeszthető, kereskedelmi célra is, a szerző megnevezése nem kötelező. A szerzőket ettől függetlenül megnevezzük.

| Fájlok | Forrás | Szerző |
|---|---|---|
| `munkas`, `laza`, `kapucnis`, `oltonyos`, `kommandos`, `gazda`, `strandolo`, `punk` | Ultimate Modular Men (2022): Worker, Casual_2, Casual_Hoodie, Suit, Swat, Farmer, Beach, Punk | Quaternius |
| `munkasno`, `lazano`, `ruhasno`, `kosztumosno`, `punkno` | Ultimate Modular Women (2022): Worker, Casual, Formal, Suit, Punk | Quaternius |
| `fa.glb`, `lomb.png` | Ultimate Stylized Nature (2022): MapleTree_1 és a levéltextúrája (zöldre színezve) | Quaternius |
| `kisgep.glb` | Airplane Pack (2017): SmallPlane | Quaternius |
| `kisauto`, `szedan`, `kombi`, `taxi`, `jaror`, `sport2`, `sport3` | LowPoly Cars (2018): NormalCar2, NormalCar1, SUV, Taxi, Cop, SportsCar, SportsCar2 | Quaternius |
| `sport`, `platos`, `furgon` | Zombie Apocalypse Kit (2024): Vehicle_Sports, Vehicle_Pickup, Vehicle_Truck | Quaternius |
| `szedan2`, `ferdehatu`, `terepjaro`, `kupe`, `izomauto`, `izomauto2`, `kabrio`, `limuzin`, `platos2`, `kisbusz`, `mento`, `jaror2`, `busz`, `teherauto`, `tuzolto`, `oriaskereku` | Free Low Poly Vehicles Pack (2022): Sedan, Hatchback, SUV, Sports, Muscle, Muscle 2, Roadster, Limousine, Pickup, Van, Ambulance, Police SUV, Bus, Truck, Firetruck, Monster Truck | Raphael Gonçalves (Rgsdev) |

- Ultimate Stylized Nature: https://quaternius.com/packs/ultimatestylizednature.html
- Ultimate Modular Men: https://quaternius.com/packs/ultimatemodularmen.html
- Ultimate Modular Women: https://quaternius.com/packs/ultimatemodularwomen.html
- LowPoly Cars: https://quaternius.itch.io/lowpoly-cars
- Zombie Apocalypse Kit: https://quaternius.com/packs/zombieapocalypsekit.html
- Free Low Poly Vehicles Pack: https://rgsdev.itch.io/free-low-poly-vehicles-pack
- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/

A fájlokat GitHubon tükrözött példányokból vettük (mindegyik mappában ott volt az eredeti `License.txt`), és a `tools/varosmodell.py` alakította át. Az FBX formátumú autókat előbb a three.js FBXLoader + GLTFExporter párosa alakította GLB-vé.

- **Emberalakok:** a kézbe adott pisztolyháló lekerült (a játék saját vízfegyvereit kapják); a részek egy hálóba kerültek; az anyagok helyett csúcsszín van (sRGB bájt), az alfa csatorna a szerepet jelöli (bőr, felső, nadrág, haj, sapka, cipő), így színezhető át a ruha; a csúcsok hegesztettek, normál nincs (lapos árnyalás). A férfiak és a nők mozgása csoporton belül azonos, ezért az animációk csak a `munkas.glb`-ben és a `munkasno.glb`-ben vannak; a nyugalmi pózzal egyező állandó sávok kimaradtak.
- **Járművek:** egységes felépítés: `paint` (fényezés), `rest`, `glass`, `hl`/`tl` (lámpák), `sb`/`sr` (sziréna), `w0…` (kerekek); az orr −Z felé néz, a talp y = 0; hegesztett csúcsok normál nélkül. Az Rgsdev-autók x irányban 15%-kal keskenyebbek az eredetinél.
