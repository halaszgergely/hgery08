# Online eszközeink

A HGWS oldal bal oldali menüjének **„Online eszközeink”** füle. Cím: `hgery08.hu/#/eszkozok`

![A lista](kepek/lista.png)

Egy eszköz megnyitva (`#/eszkozok/<id>`) – az oldalon belül, keretben fut, fölötte a vissza gomb és a cím:

![Egy megnyitott eszköz](kepek/eszkoz.png)

## Mi hol van

| Hely | Mi van benne |
|---|---|
| `eszkozok/lista.js` | **az eszközök listája** – ebből épül fel a fül; ide kell felvenni az új eszközt |
| `eszkozok/<id>/` | egy eszköz saját mappája, benne az `index.html` (és ami még kell neki) |
| `eszkozok/minta/` | üres minta eszköz, ezt érdemes lemásolni |
| `eszkozok/kozos.css`, `kozos.js` | közös alapstílus és segédek (üzenet a lap alján, másolás, localStorage, letöltés) – az új eszközök ezt használják |
| `eszkozok/idojaras.js` | közös Open-Meteo segéd (városkereső, saját helyzet) – Öntözési kalkulátor, Locsoljak ma? |
| `tools/cf-linkrovidito/` | a Linkrövidítő szervere (Cloudflare Worker + D1) – telepítés: a mappa README-je |
| `eszkozok/lib/three-addons/` | a three.js r170 példamoduljai (betöltők, exportálók, OrbitControls) változatlanul – a 3D-modellnéző használja, import mappal |
| `eszkozok/kviz/`, `eszkozok/kozosnezes/` | Firestore-t használnak (`kvizek/…`, `nezes/…` a `firestore.rules`-ban); helyi teszt: `index.html?local=1` localhoston, több lapon |
| `tools/cf-uptime/` | az elérhetőség-figyelő szervere (Cloudflare Worker + cron) a Kezelés → Statisztika oldalhoz – telepítés: a mappa README-je |
| `tools/cf-pixelvaszon/` | a Pixelvászon szervere (Cloudflare Worker + Durable Object) – telepítés: a mappa README-je |
| `tools/eszkozteszt.mjs` | böngészős füstteszt az eszközökhöz (Playwright): `node tools/eszkozteszt.mjs` |
| `js/eszkoz-beall.js` | a Kezelés → Eszközök felülírásai (Firestore `meta/eszkozok`): lista / Unlisted / rejtett, jelvény, csak béta, előre |
| `js/eszkozok.js` | a fül felülete: a kártyák és a megnyitott eszköz kerete |
| `css/browse.css` vége | a kártyák stílusa („Online eszközeink” szakasz) |
| `index.html` | a menüpont a bal oldali sávban (`data-nav="eszkozok"`) |
| `js/app.js` | a `#/eszkozok` útvonal |

## Új eszköz hozzáadása

1. Másold le az `eszkozok/minta` mappát az eszköz nevére, pl. `eszkozok/videoszerkeszto/`. Az `index.html` lesz maga az eszköz; tehetsz mellé saját CSS- és JS-fájlokat.
2. Az `eszkozok/lista.js`-ben vegyél fel egy sort az `ESZKOZOK` tömbbe (vagy írd át a meglévő „hamarosan” sort):

   ```js
   { id: 'videoszerkeszto', cim: 'Videószerkesztő', rovid: 'Vágás, feliratozás és exportálás közvetlenül a böngészőben.', ikon: 'film', szin: '#e8b656', statusz: 'uj' },
   ```

3. Futtasd: `python3 tools/verzio.py`, majd mehet a commit.

### A lista mezői

| Mező | Jelentés |
|---|---|
| `id` | az eszköz azonosítója = a mappa neve; a címe `#/eszkozok/<id>` lesz |
| `cim` | a kártya címe |
| `rovid` | egy-két mondat a kártyára |
| `ikon` | ikon neve a `css/icons.css`-ből, „ic-” nélkül (pl. `film`, `download`, `wrench`) |
| `szin` | a kártya színe (`#rrggbb`) |
| `statusz` | `''`, `'uj'`, `'beta'` vagy `'hamarosan'` – a kártya jelvénye. A `'hamarosan'` kártya nem kattintható, és mappa sem kell hozzá. |
| `link` | csak ha nem az `eszkozok/<id>/index.html` az eszköz: másik fájl vagy teljes `https://` cím |
| `ujlap` | `true`: új böngészőfülön nyílik, nem az oldalba ágyazva. Külső (`https://`) cím mindig új fülön nyílik. |

Az eszköz kaphat al-címet is: a `#/eszkozok/<id>/<bármi>` cím az eszköz `index.html`-jét `#<bármi>` hash-sel nyitja meg (így működnek pl. a Fájlküldő megosztható linkjei).

A kártyák a listában megadott sorrendben jelennek meg. Eszköz eltávolítása: a sor törlése a listából (és a mappa törlése).
