/* Többszálú futás a Hydra oldalon: a GitHub Pages nem tud COOP / COEP fejlécet küldeni, ezért ez a service worker teszi rá
   a Hydra oldal válaszaira („cross-origin isolated” mód → SharedArrayBuffer → a wllama több processzorszálon fut).
   COEP: credentialless – a más oldalról jövő képek, a Firebase és a CDN így is betöltődnek. Hatóköre csak /eszkozok/hydra/. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'ki') self.registration.unregister(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.cache === 'only-if-cached' && r.mode !== 'same-origin') return;
  if (new URL(r.url).origin !== self.location.origin) return;   // csak a saját fájljainkra tesszük rá a fejléceket
  e.respondWith((async () => {
    const res = await fetch(r).catch(() => null);
    if (!res || res.status === 0) return res || Response.error();
    const h = new Headers(res.headers);
    h.set('Cross-Origin-Embedder-Policy', 'credentialless');
    h.set('Cross-Origin-Opener-Policy', 'same-origin');
    h.set('Cross-Origin-Resource-Policy', 'same-origin');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  })());
});
