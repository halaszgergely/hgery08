# Készítők és források – HGWS: Locsoló Város

- **Játék, kód, város, épületek, textúrák, hangok, zene:** HGWS Studios. Az épületek, az utcabútorok, a teherautók, a busz, a mopedek, a helikopterek, a tank, a vízfegyverek, minden textúra, hangeffekt és rádiódal kódból készül.
- **Emberalakok és animációik, valamint a sportkocsi, a platós és a furgon:** [Quaternius – Zombie Apocalypse Kit](https://quaternius.com/packs/zombieapocalypsekit.html) (2024), **CC0** (közkincs). A négy alak (Shaun, Matt, Sam, Lis) a játékos, a történet szereplői, a vízügyesek és a járókelők alapja.
- **Személyautók (kisautó, szedán, kombi, taxi, járőrautó):** [Quaternius – LowPoly Cars](https://quaternius.itch.io/lowpoly-cars) (2018), **CC0** (közkincs).
- A modellek a `modell/` mappában vannak, átalakítva: a fegyverhálók kikerültek, a textúra helyett csúcsszín van (ezért színezhető át a ruha és a fényezés), az animációk egy fájlba kerültek, a járművek egységes felépítést kaptak. Az átalakító: `tools/varosmodell.py`. Részletek: `modell/LICENC.md`.
- **three.js r170** (MIT-licenc, © 2010–2024 three.js authors): a megjelenítő motor és kiegészítői (EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, GTAOPass, OutputPass, BufferGeometryUtils, SimplexNoise). A licenc: `lib/LICENSE-three.txt`. A fő modul a repóban már meglévő `jatekok/atemelotelep/lib/three.module.min.js`.
- A „GTA” név és a Rockstar Games védjegyei, logói nem szerepelnek a játékban; a város, a cégek és a szereplők kitaláltak.
