# HGWS Linkrövidítő – szerver (Cloudflare Worker + D1)

A felület: `eszkozok/linkrovidito/` (Online eszközeink → Linkrövidítő). Ez a mappa a mögötte futó szerver.
A rövid linkek formája: `https://hgery08.hu/x/<kód>`.

| Fájl | Mi ez |
|---|---|
| `worker.js` | a Worker: átirányítás, rövidítés, statisztika, admin |
| `schema.sql` | a D1 (SQLite) adatbázis táblái |
| `wrangler.toml` | beállítások: útvonalak, adatbázis, változók |

Az oldal maga marad a GitHub Pages-en – a Cloudflare csak a `hgery08.hu/x/*` és `hgery08.hu/x-api/*` kéréseket adja a Workernek.
Mindkettő ingyenes kereten belül fut (Workers: napi 100 000 kérés · D1: napi 5 millió olvasott és 100 000 írt sor).

## Állapot

**Telepítve (2026. december 4.)** – a `hgery08@gmail.com` Cloudflare-fiókon: `hgws-linkrovidito` Worker, `hgws-linkek` D1 adatbázis (DB kötés),
útvonalak `hgery08.hu/x/*`, `hgery08.hu/x-api/*` és ugyanezek `www.`-vel (a lap a www-re irányít), titkok: `ADMIN_JELSZO`, `SO`. A kódot a Cloudflare irányítópult szerkesztőjében töltöttük fel;
módosítás után ott (Edit code) vagy `npx wrangler deploy`-jal frissíthető.

## Telepítés (egyszer)

Kell hozzá Node.js. Minden parancs ebben a mappában (`tools/cf-linkrovidito`) fut.

1. **Belépés a Cloudflare-be**

   ```sh
   npx wrangler login
   ```

   Megnyílik a böngésző – azzal a fiókkal lépj be, amelyiken a `hgery08.hu` zóna van.

2. **Adatbázis létrehozása**

   ```sh
   npx wrangler d1 create hgws-linkek
   ```

   A kiírt `database_id` értéket másold be a `wrangler.toml`-ba az `IDE_JON_A_D1_AZONOSITO` helyére.

3. **Táblák létrehozása**

   ```sh
   npx wrangler d1 execute hgws-linkek --remote --file=schema.sql
   ```

4. **Titkok beállítása** (mindkettő bekér egy értéket)

   ```sh
   npx wrangler secret put ADMIN_JELSZO
   npx wrangler secret put SO
   ```

   - `ADMIN_JELSZO`: ezzel lépsz be a Linkrövidítő **Admin** fülén.
   - `SO`: bármilyen hosszú véletlen szöveg (pl. egy jelszógenerátorból) – ezzel lesz az IP-címekből hash, így IP-cím nem kerül az adatbázisba.

5. **Feltöltés**

   ```sh
   npx wrangler deploy
   ```

6. **Ellenőrzés**: nyisd meg a `https://hgery08.hu/x/proba` címet – a „Ez a rövid link nem létezik” oldalnak kell megjelennie. Ezután a Linkrövidítő eszköz működik.

> Ha a deploy útvonal-hibát ír: a Cloudflare irányítópulton a `hgery08.hu` DNS-rekordjának **proxyzottnak** (narancs felhő) kell lennie – enélkül a Worker-útvonalak nem kapják meg a kéréseket.

## Frissítés

A `worker.js` módosítása után: `npx wrangler deploy`. Az adatbázis megmarad.

## Védelem

- Csak `http://` és `https://` cél; helyi hálózati cím, jelszót tartalmazó cím és rövid link újrarövidítése tiltva; legfeljebb 2048 karakter.
- Létrehozás: legfeljebb 10 link / 10 perc / IP-cím (`korlat` tábla).
- Admin: hibás jelszóval legfeljebb 20 próbálkozás / 10 perc / IP; a jelszó-összehasonlítás időzítés-független.
- A kattintásokat napra, országra (Cloudflare `request.cf.country`) és hivatkozó domainre összevonva számolja; botokat (link-előnézetek) nem számol.

## Hasznos parancsok

```sh
npx wrangler d1 execute hgws-linkek --remote --command "SELECT * FROM linkek ORDER BY letrehozva DESC LIMIT 20"
npx wrangler tail          # élő napló
```
