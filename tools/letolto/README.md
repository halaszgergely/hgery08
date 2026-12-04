# HGWS Közösségimédia-letöltő – szerver

A felület: `eszkozok/letolto/` (Online eszközeink → Közösségimédia-letöltő). A letöltést a nyílt forrású
[cobalt](https://github.com/imputnet/cobalt) végzi a saját gépeden. A géped a Cloudflare Tunnelen át `https://letolto.hgery08.hu` címen érhető el,
és ehhez nem kell port-továbbítás vagy fix IP-cím. Minden ingyenes. **Csak akkor működik, amikor a géped (és a Docker) fut.** Amíg nem fut,
a felület kiírja, hogy a szerver nem érhető el.

Támogatott oldalak (a cobalt szerint): YouTube, TikTok, Instagram, X/Twitter, Facebook, Reddit, Twitch-klipek, Pinterest, SoundCloud,
Vimeo, Bluesky, Snapchat, Tumblr, Dailymotion, Bilibili, Streamable, VK, OK, Loom, Rutube, Xiaohongshu – az aktuális listát a felület a szervertől kérdezi le.

## Telepítés (egyszer)

1. **Docker Desktop** telepítése (Windows/Mac) vagy Docker Engine (Linux).

2. **Cloudflare Tunnel létrehozása** – a Cloudflare irányítópulton: *Zero Trust → Networks → Tunnels → Create a tunnel → Cloudflared*.
   - Név: `hgws-letolto`. A telepítési lépéseknél csak a **tokent** másold ki (a `--token` utáni hosszú szöveg).
   - *Public Hostname* hozzáadása: Subdomain `letolto`, Domain `hgery08.hu`, Service: **HTTP** → `cobalt:9000`.

3. **Token beírása**: ebben a mappában másold le a `.env.minta` fájlt `.env` néven, és írd be: `TUNNEL_TOKEN=<a token>`.

4. **Indítás** ebben a mappában:

   ```sh
   docker compose up -d
   ```

5. **Ellenőrzés**: a `https://letolto.hgery08.hu/` címnek JSON-t kell adnia (`{"cobalt":{"version":…`). Ezután az eszköz működik.

A `restart: unless-stopped` miatt a gép újraindítása után magától elindul (ha a Docker is elindul).

## Karbantartás

```sh
docker compose pull && docker compose up -d   # frissítés (a közösségi oldalak gyakran változnak – ha valami nem megy, először ezt)
docker compose logs -f cobalt                 # napló
docker compose down                           # leállítás
```

## YouTube

A YouTube időnként bejelentkezést kér a szerverektől. Ilyenkor a felület „A YouTube most nem engedi…” hibát ír.
Megoldás: a cobalt dokumentációja szerint készíts `cookies.json`-t (egy mellékfiókkal, ne a fő fiókoddal), tedd ebbe a mappába,
és a `docker-compose.yml`-ben vedd ki a `COOKIE_PATH` és a `volumes` sorok elől a `#`-ot. A `cookies.json` és a `.env` a `.gitignore`-ban van – ne kerüljön a repóba.

## Védelem

- A szerver csak a `https://hgery08.hu` oldalról fogad kéréseket (CORS), látogatónként percenként legfeljebb 20-at.
- A fájlok nem tárolódnak a gépeden: a cobalt csak továbbítja (tunnel) őket a látogatónak.
