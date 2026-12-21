<!-- markdownlint-disable MD013 -->
# HGWS Pixelvászon – szerver (Cloudflare Worker + Durable Object)

A felület: `eszkozok/pixelvaszon/` (Online eszközeink → Pixelvászon). Ez a mappa a mögötte futó szerver.

Az egész vászon egyetlen **Durable Object**-ben él (SQLite-tal), ami WebSocketen tartja a kapcsolatot minden nézővel.
A kapcsolatok **hibernálhatók**: ha épp senki nem rak le pixelt, az objektum alszik, és nem fogyaszt időt – így az ingyenes Workers-csomag is elég.

| Fájl | Mi ez |
|---|---|
| `worker.js` | a Worker és a `Vaszon` Durable Object: élő vászon, cooldown, mentések, admin |
| `wrangler.toml` | beállítások: útvonal, Durable Object, méret, cooldown, mentési gyakoriság |

## Működés röviden

- **Vászon**: alapból 256 × 256, 32 színes paletta (`SZELES`, `MAGAS` a `wrangler.toml`-ban, legfeljebb 1024 × 1024).
- **Ki rakhat le pixelt**: csak bejelentkezett, megerősített e-mail-címes HGWS-fiók. A vendég és a bejelentkezés nélküli látogató csak nézheti a vásznat. A felület a Firebase ID-tokent küldi el, a szerver a Google nyilvános kulcsaival ellenőrzi.
- **Cooldown**: egy pixel / 3 másodperc (COOLDOWN_MP) / **fiók** – a szerver ellenőrzi. Közös hálózaton (iskola, Logiscool) mindenkinek saját várakozása van.
  Aki az Admin panelen belépett, annál nincs várakozás (a vászon a WebSocketen is azonosítja magát a jelszóval).
- **Élő frissítés**: minden lerakott pixel azonnal megy mindenkinek; a fejlécben az online nézők száma.
- **Időzített mentés**: 10 percenként (ha változott a vászon), a legutóbbi 144 mentés (= 1 nap) marad meg.
- **Moderálás**: kapcsolatonként legfeljebb 20 üzenet / 10 mp (felette a szerver bontja), tiltólista **fiók** szerint (az IP-címet senki nem tiltja, így egy közös hálózaton nem bűnhődik más).
- **Admin** (a felületen az **Admin** gomb, jelszóval): „Ki tette le?” egy pixelre koppintva (a lerakó neve + fiók letiltása), terület törlése téglalappal,
  mentések listája és visszaállítás (előtte a mostani állapot is mentésre kerül), tiltások feloldása.

## Állapot

**Automatikus telepítés (Workers Builds)** – a `hgws-pixelvaszon` Worker a GitHub repóhoz van kötve: a `main` ágra érkező minden commit,
amely ezt a mappát (`tools/cf-pixelvaszon`) érinti, magától lefuttatja az `npx wrangler deploy`-t (Durable Object, útvonal, beállítások).
A titkokat (`ADMIN_JELSZO`, `SO`) a Cloudflare irányítópulton kell megadni: hgws-pixelvaszon → Settings → Variables and Secrets.

## Telepítés kézzel (ha nincs GitHub-kapcsolat)

Kell hozzá Node.js. Minden parancs ebben a mappában (`tools/cf-pixelvaszon`) fut.

1. **Belépés**

   ```sh
   npx wrangler login
   ```

2. **Titkok** (mindkettő bekér egy értéket)

   ```sh
   npx wrangler secret put ADMIN_JELSZO
   npx wrangler secret put SO
   ```

   - `ADMIN_JELSZO`: ezzel lépsz be a Pixelvászon **Admin** paneljén.
   - `SO`: bármilyen hosszú véletlen szöveg – ezzel lesz az IP-címekből hash (már csak a hibás admin-jelszavas próbálkozások korlátozásához).

3. **Feltöltés**

   ```sh
   npx wrangler deploy
   ```

   Az első feltöltés létrehozza a Durable Objectet is (a `[[migrations]]` szakasz alapján) – adatbázist nem kell külön létrehozni.

4. **Ellenőrzés**: a `https://hgery08.hu/pixel-api/info` címnek JSON-t kell adnia (`{"w":256,"h":256,…}`). Ezután a Pixelvászon eszköz működik.

> A `hgery08.hu` DNS-rekordjának **proxyzottnak** (narancs felhő) kell lennie, különben a Worker-útvonal nem kapja meg a kéréseket.
> A WebSocket a Cloudflare-en alapból engedélyezett (Network → WebSockets).

## Beállítások módosítása

A `wrangler.toml` `[vars]` szakaszában (`SZELES`, `MAGAS`, `COOLDOWN_MP`, `MENTES_PERC`), utána `npx wrangler deploy`.
Ha a vászon méretét **csökkented**, a kilógó pixelek elvesznek; növelésnél a régi kép a bal felső sarokban marad.

## Hasznos parancsok

```sh
npx wrangler tail     # élő napló
```
