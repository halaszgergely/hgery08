# HGWS – Halász Gergely Watering Solutions

Statikus oldal (GitHub Pages + Cloudflare), háttér: Firebase (`hgws-7629e`).

## Mappaszerkezet

| Hely | Mi van benne |
|---|---|
| `index.html`, `app.html`, `belepes.html`, `admin.html` | a közösségi oldal belépési pontjai |
| `arcade.html` | a HGWS Arcade játékfuttatója (az oldal iframe-ben tölti be: `arcade.html#play=<id>`). Csak a játékablak van benne – a lista a `js/arcade-lista.js`, az adatai a `js/arcade-manifest.js` |
| `404.html`, `offline.html`, `sw.js`, `manifest.webmanifest` | hibaoldal, offline oldal, telepíthető alkalmazás |
| `css/`, `img/` | stílusok, ikonok, logók, matricák |
| `js/` | a közösségi oldal moduljai (chat, profil, admin, Firebase…) |
| `js/bo-data.js`, `js/bo.js`, `js/bo-ui.js`, `css/bo.css` | Öntöző Birodalom Online (`#/birodalom`): adatok + szimuláció, Firestore-műveletek, felület |
| `jatekok/` | az Arcade játékai, mindegyik a saját mappájában |
| `jatekok/arcade/` | az Arcade közös kerete (`mag.js`) és a játéklista, ranglista (`arcade.js`) |
| `jatekok/muszak/` | **HGWS Éjszakai Műszak**: ügyességpróbás reflexjáték (a Dead by Daylight próbáinak mintájára) – `logika.js`: nehézség, próbák, ítélet; `jatek.js`: rajz, hang, menet. Teszt: `node tools/muszakteszt.mjs` |
| `jatekok/rally/` | **HGWS Rally**: 3D rally (`js/adat.js` – felületek, 17 autó hat kategóriában, szakaszok, bajnokságok; `js/palya.js` – nyomvonal, magasság, itiner, tájelemek, sebességprofil; `js/fizika.js` – kétnyomú autómodell csúszási szöggel, terhelésáthelyeződéssel, nyomatékgörbével, turbóval, a gépi versenyző; `js/vilag.js` – Three.js látvány: terep, útszalag, példányosított táj a `modell/taj.bin`-ből, autók a Locsoló Város modelljeiből; `js/hang.js`; `fo.js` – menük, futam, bajnokság, online a `js/net.js`-en). A valós szakaszokat (`palyak/*.json`) a `tools/rallypalya.mjs` vágja ki a repó út- és domborzatadataiból, a tájmodelleket a `tools/haborumodell.py` csomagolja. Teszt: `node tools/rallyteszt.mjs`. |
| `jatekok/sakk/` | **HGWS Sakk**: teljes szabályú sakk 3D táblán (`sakk.js` – 0x88-as tábla, lépésgenerálás, magyar jelölés, gépi ellenfél: alfa-béta nyugalmi kereséssel és állástáblával, négy szint; `szal.js` – a keresés munkaszála; `fo.js` – Three.js tábla és bábuk, 2D nézet, óra, hang, hálózat: a gazda vezeti a partit a `js/net.js`-en). Teszt: `node tools/sakkteszt.mjs` (perft, mattkeresés, szintek). |
| `jatekok/licit/` | **HGWS Licit**: árverés-draft játék bot ellen és online (`jatek.js` – szabályok, döntő, botok: a kezdő ökölszabállyal, a profi és a mester a licitjátékok küszöbelméletéből számolt egyensúlyi árral licitál; `fo.js` – menü, megjelenítés, hang, hálózat: gazda-hiteles a `js/net.js`-en, a vendég csak a lépéseit küldi; ha valaki kilép, bot fejezi be helyette). Teszt: `node tools/licitteszt.mjs`. |
| `jatekok/locsolohaboru/` | **Locsolóháború**: belső nézetű vízicsata botok ellen és online, saját kis WebGL-megjelenítővel (`motor.js`: csúcsszínes hálók, napfény árnyéktérképpel, égbolt, köd). A játékosok, a kaktuszok, a fegyverek és a pályák díszei a `modell/keszlet.bin` készletből jönnek (`modell.js` tölti be; előállítás: `python3 tools/haborumodell.py`, források és licenc: `modell/LICENC.md`); `?rajzolt` mellett minden kódból rajzolt marad. |
| `jatekok/locsololiga/` | **HGWS Locsolóliga**: 3D autós foci (Rocket League-szerű) botok ellen és online (`sim.js` – aréna, labda, autók, botok, pillanatkép; `rajz.js` – Three.js megjelenítés; `fo.js` – menü, bemenet, hang, hálózat: gazda-hiteles WebRTC a `js/net.js`-en, a kliens előre lejátssza a saját bemenetét). A Three.js-t az `atemelotelep/lib`-ből tölti. Teszt: `node tools/locsololigateszt.mjs` Az autók a Locsoló Város modelljei (`locsolovaros/src/models.js`: `loadCars`, `makeCar`); `?rajzolt` mellett a kódból rajzolt kocsi marad. |
| `jatekok/dronkert/` | **HGWS Drónkert**: programozós kertjáték (`nyelv.js` – Python-szerű nyelv értelmezője; `vilag.js` – a kert szimulációja és a drón függvényei; `rajz.js` – canvas; `fo.js` – szerkesztő, főciklus, mentés; `kieg.js` – kódkiegészítés; `formaz.js` – kódformázó; `adat.js` – növények, feloldások, célok, kézikönyv, oktató). A drón függvényei az eredeti játék angol neveit követik (`harvest()`, `move(North)`, `plant(Entities.Carrot)`…). Mentés: `hgws-dronkert-v1`. Teszt: `node tools/dronkertteszt.mjs` |
| `jatekok/gozszivattyu/` | **HGWS Gőzszivattyú-telep**: gőzgépes szivattyútelep-szimulátor (`index.html`, `ui.css`; `fo.js` – indítás, főciklus, bemenet, felület, mentés; `sim.js` – fizika és gazdaság DOM nélkül, fix lépésközzel, determinisztikusan; `rajz.js` – canvas-rajz; `hang.js` – Web Audio; `adat.js` – állandók, szerződések, fejlesztések). Mentés: `hgws-gozszivattyu-v1`, hang: `hgws-gozszivattyu-hang`. Szimulációs teszt: `node tools/gozszivattyuteszt.mjs` |
| `jatekok/locsolofront/` | **HGWS Locsolófront**: valós idejű területfoglaló stratégia (OpenFront / FrontWars stílusú, saját kód). `sim.js` – determinisztikus szimuláció DOM nélkül (terület, támadás, hajók, épületek, bombák, szövetség, botok), a `szal.js` Web Workerben futtatja; `jatek.js` – rajz, bevitel, felület; `kliens.js` – menük, térképválasztó, egyjátékos időzítő, váróterem és lockstep-hálózat a `js/net.js` fölött (a gazda adja a köröket, 50 körönként hash-ellenőrzés, eltérésnél teljes állapot megy, gazdaváltáskor a hiányzó körök a társaktól jönnek); `terkepek.js` – a 19 térkép adatai; `terkepek/*.png` – térképek, `terkepek/nevek.json` – magyar települések (botnevek, kezdőpontok), `terkepek/cimkek.json` – város- és folyónevek (mind a `python3 tools/locsolofront_terkep.py` készíti: Natural Earth + a repó domborzati és OSM-adatai); `hang.js` – generatív zene és effektek; `nyelv.js` – angol fordítás (a játék saját szótára, `T()` + DOM-fordító; konzolban `__lfMissing()` mutatja a lefordítatlan szövegeket). Nemzetek valódi országként is (név + zászló: `terkepek/orszagok.json`, `zaszlo.png` – flag-icons, MIT, lásd `zaszlo-LICENSE.txt`), 5 perces szövetségek meghosszabbítással, futó nyilvános meccsbe az első 3 percben be lehet lépni. FrontWars-szerű kinézet: domborzati árnyékolás (`terkepek/<id>-m.png` magasságtérkép), sok kis passzív **törzs** (bot-ország) a nemzetek (okos botok) mellett, FrontWars-szerű alsó sáv és panelek. Bevezető (5 lépés), visszajátszás (az utolsó meccs helyben, régebbi fájlból), online statisztika és Élő-szerű pontszám (`lfstats`), jelentés a moderátoroknak (a `suspects` gyűjteménybe, „jel:” okkal). Party (privát, barátoknak / linkkel) és nyilvános szoba („Gyors játék – bárkivel”, `rooms` `pub: true`, legfeljebb 16 fő). Szimulációs teszt: `node tools/locsolofrontteszt.mjs [térkép] [körök] [botok]`, többjátékos próba egy gépen: `index.html?local&uid=a&name=Anna` két lapon |
| `jatekok/holtvaros/terkep/` | a Holtváros térképei vármegyénként (OpenStreetMap-ból generálva) és a nyers OSM-kivonat 4 részben |
| `tools/cf-turn/` | **TURN-hitelesítő** (Cloudflare Worker, `hgery08.hu/turn-api/*`): rövid életű Cloudflare Realtime TURN-hozzáférés a WebRTC-s többjátékos játékoknak. **Még nincs telepítve** (kártya kellene hozzá) – addig csak STUN megy, a `js/net.js` `TURN_API` kapcsolója `false`. Telepítés: [`tools/cf-turn/README.md`](tools/cf-turn/README.md) |
| `eszkozok/` | **Online eszközeink** (`#/eszkozok`): az eszközök listája (`lista.js`) és az eszközök mappái – leírás: [`eszkozok/README.md`](eszkozok/README.md) |
| `eszkozok/hydra/` | **Hydra „AI”** (`#/eszkozok/hydra`): a látogatók chatbotnak hiszik. Két modell választható a beviteli doboz alján. **Hydra 8 Ultra**: a válasz a vezérlőpultról jön. A vezérlőpult **AI menüjében** (bal lent) a **főkapcsoló** dönti el, ki válaszol: **„Mi válaszolunk”** – kézzel a tulaj / Zero, a látogató addig „gondolkodást” lát (nincs csatlakozási hiba); **„Az AI válaszol”** – automatán a gépen futó modell (helyi Ollama; a gépen fusson a `node tools/hydra-hid.mjs` közvetítő, az AI menüben legyen bekapcsolva a „Modell ezen a gépen”, a lap maradjon nyitva). A főkapcsoló közös (`meta/hydra.mod`), a tulaj és Zero ugyanazt látja; külön menüpontja is van a **Kezelés → Hydra AI** oldalon (állapottal: fut-e a modell, van-e valaki a vezérlőpultnál, hány megválaszolatlan beszélgetés van, mit lát a látogató). AI módban, ha a modell sehol nem fut, a látogató „Csatlakozási hiba” üzenetet kap. **Hydra 8 Csepp**: a látogató böngészőjében fut, a szerverre semmi nem megy – erős gépen az EuroLLM 1.7B (wllama, első alkalommal ~1 GB letöltés a Hugging Face-ről), telefonon / gyenge gépen egy ELIZA-szerű kulcsszavas válaszoló; a kettő közti váltás rejtett. Tulajként ugyanitt a vezérlőpult jön elő (`#lato`: látogatói előnézet, `?demo`: Firebase nélküli előnézet, `?demo&owner`: vezérlőpult, `?kis=modell` / `?kis=eliza`: a Csepp kényszerítése). Helyi előnézet: `node tools/hydra-teszt-szerver.mjs`. Adatok: `hydra/{uid}`, `hydra/{uid}/msgs`, `meta/hydra` (`ai`/`aiAt`: megy-e az automata válasz, `mod`: a főkapcsoló – a `firestore.rules` változását közzé kell tenni). Szabályteszt: `node tools/hydrateszt.mjs` (emulátorral, mint a többi) |
| `oldalak/` | önálló oldalak (Ma miért igyál?, vizsgagyakorló) |
| `adat/` | kezdő adatok (filmlista) |
| `zene/` | feltöltött mp3-ak (az admin innen listázza) |
| `tools/` | segédszkriptek: verziózás, matricák, térképadat, szabályteszt |
| `firestore.rules` | adatbázis-szabályok – módosítás után a Firebase Console-ban is közzé kell tenni |
| `js/i18n.js`, `js/i18n/en.js` | nyelvválasztás (magyar / angol) – lásd lent |
| `js/beallitasok.js`, `css/beallitasok.css` | a Beállítások oldal (`#/beallitasok/<szakasz>`), vendégként is elérhető |
| `js/tema.js`, `js/tema-karacsony.js`, `css/tema-karacsony.css` | szezonális téma (karácsony) – lásd lent |
| `js/premier.js` | élő premier (`#/premier/<film>`): várószoba visszaszámlálással, vezérlő zárral, csak visszatekerés + szinkron gomb, csevegés, nézők; a film a vége után 24 órával (vagy a megadott időpontban) kerül a filmtárba |

## Minden módosítás után

```
python3 tools/verzio.py
```

Ez frissíti a `?v=` verziót a CSS/JS hivatkozások mögött, hogy a böngésző ne a régi fájlt adja.

## Öntöző Birodalom Online

Közös, régiókra osztott világ (`#/birodalom`). A telek a kliensen szimulálódik (`js/bo-data.js`), a Firestore csak az eredményt tárolja:
`bo/{szezon}` (világ), `bo/{szezon}/players|regions|deals|coops|votes`, `bohall/{szezon}`. A szezon az UTC naptári hónap.

- A `firestore.rules` „Öntöző Birodalom Online” szakaszának számai (korlátok, árak, élek) a `js/bo-data.js` táblázataival egyeznek – együtt kell módosítani.
- Szabályteszt: `firebase emulators:exec --only firestore --project demo-hgws "node tools/birodalomteszt.mjs"`
- Szezonzáráskor a „Vízmester” nevű taget kapják a legjobbak, ha létezik ilyen tag (Kezelés → Tagek).

## Nyelv (magyar / angol)

A felület magyarul készül. Angol nyelvnél a `js/i18n.js` a képernyőn megjelenő szövegeket a `js/i18n/en.js` szótár alapján cseréli le (szövegek, `title`, `placeholder`, `aria-label`, `alt`), és figyeli az oldal változásait is – az új nézetekhez nem kell külön kód.

- **Új szöveg fordítása:** a magyar szöveg pontosan úgy, ahogy a képernyőn megjelenik → angol pár a `js/i18n/en.js`-ben. A változó részek helyére `{0}`, `{1}` kerül: `'Még {0} perc': '{0} min left'`.
- **Kódból:** `import { t } from './i18n.js'` → `t('Mentés')`, `t('Még {0} perc', { 0: n })`.
- **Nem fordítódik:** a felhasználói tartalom (üzenetek `.mt`, hozzászólások `.ct`, ötletválaszok `.irt`, bemutatkozás), a játékok belseje (`jatekok/`), a kezelőfelület egy része, a jogi oldalak (`oldalak/`), a játéknevek. Bármelyik elem kizárható a `translate="no"` vagy `data-noi18n` attribútummal.
- **A nyelv forrása:** belépve a `users/{uid}.lang` mező (minden eszközön), vendégként a `localStorage.hgws_lang`; alapból magyar.
- **Lefedettség:** `node tools/i18nteszt.mjs` (részletesen: `-v`). A böngésző konzoljában: `HGWS_I18N.missing()` – az adott oldalon lefordítatlan szövegek.
- A számok és dátumok formátuma a `globalThis.HG_LOC`-ot követi (`hu-HU` / `en-GB`).

## Ünnepi téma (karácsony)

Automatikusan **december 1. és január 6.** között aktív. Kikapcsolva semmit nem tölt be (sem CSS-t, sem JS-t).

- **Felhasználó:** Beállítások → Nyelv és megjelenés → Ünnepi téma (Automatikus / Be / Ki), Hóesés, Ünnepi animációk. Vendégként is működik.
- **Admin (az egész oldalra):** Kezelés → Ünnepi téma (`meta/tema` → `{ mod: 'auto' | 'be' | 'ki' }`). A felhasználó „Ki” beállítása mindig győz.
- **Előnézet:** `?tema=karacsony`, kikapcsolás: `?tema=ki` (csak az adott munkamenetre).
- Minden animáció leáll film, játék, premier és közös nézés alatt, rejtett lapon, és ha a gépen mozgáscsökkentés van beállítva. Easter egg: gépeld be, hogy `hohoho`.
- **Extrák** (`js/tema-extra.js`): repülő szán a főoldal egén, karácsonyfa a jobb alsó sarokban, kikukucskáló hóember, hold és sarki fény, havas logó, sapka a csengőn, kattintásra hópelyhek, december 31-én visszaszámláló és tűzijáték éjfélkor. Konzolból kipróbálható: `HGWS_TEMA.szan()`, `.hoember()`, `.tuzijatek(10)`.
- **Új szezonális téma** (pl. húsvét): egy új bejegyzés a `js/tema.js` `TEMAK` listájában (időszak + saját CSS/JS), a kapcsolók és a beállítások maguktól működnek.

## Firestore-szabályok – közzététel

A `rooms` szabály bővült a HGWS Sakkal és a HGWS Rallyval (`sakk`, `rally` játék, nyilvános szobák a gyors meccshez) – közzététel nélkül az online részük nem tud szobát nyitni.

A `rooms` szabály bővült a HGWS Licittel (`licit` játék, nyilvános szobák a gyors meccshez) – közzététel nélkül az online része nem tud szobát nyitni.

A `rooms` szabály bővült a HGWS Locsolóligával (`locsololiga` játék, nyilvános szobák a gyors meccshez) – közzététel nélkül a játék online része nem tud szobát nyitni.

A `rooms` szabály bővült a HGWS Locsolófront nyilvános szobáival, és új az `lfstats` (Locsolófront-statisztika és pontszám) (`pub` mező, `locsolofront` játék, legfeljebb 16 fő; nyilvános szobát bárki listázhat és beléphet, ha van hely) – ezt is közzé kell tenni. Szabályteszt: `firebase emulators:exec --only firestore --project demo-hgws "node tools/szobateszt.mjs"`.


A `firestore.rules` változott (`users/{uid}.lang`, `meta/tema`): a Firebase Console → Firestore → Rules alatt is közzé kell tenni. Szabályteszt: `firebase emulators:exec --only firestore --project demo-hgws "node tools/nyelvteszt.mjs"`.

## Arcade-ellenőrzés

`node tools/arcadeteszt.mjs` – minden, a listán (`js/arcade-manifest.js`) szereplő játék indítható-e az `arcade.html`-ben, és van-e bejegyzése a ranglistához (`js/browse.js`). Az Unlisted játékokat a manifest `unl: true` mezője jelöli (máshol nem kell felvenni).
