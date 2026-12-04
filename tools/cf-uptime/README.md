<!-- markdownlint-disable MD013 -->
# HGWS elérhetőség-figyelő (uptime) – Cloudflare Worker + Durable Object + cron

A felület: **Kezelés → Statisztika → Elérhetőség** (csak adminoknak). Ez a mappa a mögötte futó szerver.

| Fájl | Mi ez |
|---|---|
| `worker.js` | a Worker (útvonal + ötperces időzítő) és a `Figyelo` Durable Object (SQLite): mérések, statisztika, figyelt címek |
| `wrangler.toml` | beállítások: útvonal (`/uptime-api/*`), cron (`*/5 * * * *`), Durable Object |

## Működés

- **Ötpercenként** (Cloudflare cron) lekéri az összes figyelt címet, 15 mp időkorláttal, és eltárolja a válaszkódot, a válaszidőt és a hibát.
- Egy cím akkor „elérhető”, ha a válaszkód legfeljebb `maxKod` (alapból 399), és – ha meg van adva – a válaszban szerepel a **kulcsszó**.
- 31 napig őrzi a méréseket. Ebből számolja: rendelkezésre állás 24 óra / 7 nap / 30 nap, átlagos válaszidő, 24 órás sávdiagram (félórás oszlopok), kiesések.
- Alapból figyelt címek: főoldal, hgery08.hu átirányítás, Pixelvászon szerver, Linkrövidítő szerver, Firestore. A Kezelés oldalon bővíthető (legfeljebb 25).

| Végpont | Mit csinál |
|---|---|
| `GET /uptime-api/allapot` | állapot és statisztika (bárki olvashatja – csak elérhetőségi adat) |
| `POST /uptime-api/futtat` | ellenőrzés most (`Authorization: Bearer <ADMIN_JELSZO>`) |
| `POST /uptime-api/celok` | új cím: `{ nev, url, maxKod?, kulcsszo? }` (admin) |
| `PATCH /uptime-api/celok/<id>` | `{ aktiv }` – szüneteltetés / folytatás (admin) |
| `DELETE /uptime-api/celok/<id>` | cím törlése (admin) |

## Telepítés

### Workers Builds (GitHub-ról, mint a Pixelvászonnál)

1. Cloudflare irányítópult → **Workers & Pages → Create → Import a repository** → `halaszgergely/hgery08`.
2. Project name: `hgws-uptime` · Root directory: `tools/cf-uptime` · Deploy command: `npx wrangler deploy` · Build watch paths: `tools/cf-uptime/*`.
3. Az első build létrehozza a Workert, a Durable Objectet, az útvonalat és az ötperces időzítőt.
4. **Settings → Variables and Secrets** → `ADMIN_JELSZO` (Secret) – ezt kell megadni a Kezelés oldalon a „Figyelt címek” gombnál.

### Kézzel

```sh
cd tools/cf-uptime
npx wrangler login
npx wrangler secret put ADMIN_JELSZO
npx wrangler deploy
```

Ellenőrzés: a `https://hgery08.hu/uptime-api/allapot` JSON-t ad; az első mérés legkésőbb 5 perc múlva jelenik meg (vagy „Ellenőrzés most”).
