# HGWS TURN-hitelesítő – Cloudflare Worker

A többjátékos játékok (`js/net.js`: HGWS Locsolófront, Vízágyú.io, Locsolóháború, Kohóvár) közvetlen WebRTC-kapcsolattal mennek.
Néhány hálózaton (mobilnet, céges / iskolai wifi, szigorú router) a közvetlen kapcsolat nem jön létre – ilyenkor egy TURN-szerver
továbbítja a forgalmat. Ez a Worker rövid életű (2 órás) hozzáférést ad a Cloudflare Realtime TURN-hez; a `js/net.js` a lap
betöltésekor magától lekéri a `/turn-api/ice` címről. Ha a Worker nincs telepítve, minden úgy működik, mint eddig (csak STUN).

Költség: a Cloudflare Realtime havonta 1000 GB-ig ingyenes (TURN és SFU együtt), utána 0,05 $/GB. A játékok kis adatmennyiséggel
mennek (a Locsolófront csak a parancsokat küldi), és a TURN csak akkor dolgozik, ha a közvetlen kapcsolat nem jön létre.

## Állapot

**Nincs telepítve (2026. december 4.)** – a Cloudflare Realtime aktiválása bankkártyát kér, ezért egyelőre csak STUN megy. A `js/net.js`-ben a `TURN_API = false` kapcsolja ki a lekérést; telepítés után `true`-ra kell állítani.

## Telepítés (egyszer)

1. **TURN-kulcs:** Cloudflare irányítópult → Realtime → TURN Server → *Create* (név: `hgws`). Jegyezd fel a **Turn Token ID**-t és az **API Token**-t.
2. **Belépés és titkok** (ebben a mappában):

   ```sh
   npx wrangler login
   npx wrangler secret put TURN_KEY_ID      # a Turn Token ID
   npx wrangler secret put TURN_KEY_TOKEN   # az API Token
   npx wrangler secret put SO               # tetszőleges hosszú véletlen szöveg
   ```
3. **Telepítés:** `npx wrangler deploy`
4. **Próba:** a böngészőben a `https://hgery08.hu` oldalon a konzolba: `fetch('/turn-api/ice').then(r => r.json()).then(console.log)` – `iceServers` listát kell kapni.

A Worker csak a hgery08.hu-ról érkező kéréseket szolgálja ki, és IP-címenként óránként legfeljebb 40-et.
