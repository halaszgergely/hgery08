# A Locsolóháború modellkészlete (`keszlet.bin`)

Minden felhasznált modell **közkincs (CC0 1.0)**: szabadon felhasználható, módosítható és terjeszthető, a szerző megnevezése nem kötelező. A szerzőket ettől függetlenül megnevezzük.

| Mi a játékban | Forrás | Szerző |
|---|---|---|
| Játékosok (kommandós, kapucnis, munkás) és a mozgásuk | Ultimate Modular Men (2022) – a Locsoló Város már átalakított modelljeiből (`jatekok/locsolovaros/modell`) | [Quaternius](https://quaternius.com) |
| Kaktusz, Köpködő kaktusz, Szikkadt Szilárd | Ultimate Monsters: Cactoro (Big és Blob), Ghost (Flying) – Szilárd átszínezve | [Quaternius](https://quaternius.com) |
| Vízfegyverek, vízibomba, ládák | Blaster Kit: blaster-b, -q, -e, -g, grenade-a, crate-* | [Kenney](https://kenney.nl) |
| Fák, bokrok, virágok, kövek, kaktuszok, sátor, farakás | Nature Kit | [Kenney](https://kenney.nl) |
| Hordó, dobozok, vödör, satupad, deszkák | Survival Kit | [Kenney](https://kenney.nl) |

- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
- A fájlok a GitHubon tükrözött `series-ai/jam-ready-assets` gyűjteményből származnak, amely készletenként a licencet is tartalmazza.

Átalakítás: `tools/haborumodell.py`. A játék saját, textúra nélküli megjelenítőjéhez a textúra és az anyagszín csúcsszínné válik, a csontvázas modellek mozgása képkockánként a csúcsokba sül (a játék két kocka között átúsztat), a zöldek és a kéreg árnyalata a pályákhoz igazodik. Ha a fájl nem töltődik be – vagy az URL-ben `?rajzolt` áll –, a játék a régi, kódból rajzolt alakokkal és tárgyakkal fut.
