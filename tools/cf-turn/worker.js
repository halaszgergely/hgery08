// HGWS TURN-hitelesítő – Cloudflare Worker.
// A böngészős többjátékos játékok (js/net.js) innen kérnek rövid életű TURN-hozzáférést a Cloudflare Realtime TURN-hez,
// így azok a játékosok is össze tudnak kapcsolódni, akiknél a közvetlen WebRTC-kapcsolat nem jön létre (mobilnet, céges / iskolai hálózat).
// A TURN-kulcs titok, csak itt, a Workerben van: TURN_KEY_ID és TURN_KEY_TOKEN (wrangler secret put …).
//   GET /turn-api/ice  →  { iceServers: [...] }   (2 órás érvényesség)

const ENGEDETT = ['https://hgery08.hu', 'https://www.hgery08.hu'];
const KORLAT = 40;            // ugyanarról az IP-ről legfeljebb ennyi kérés óránként (Worker-példányonként – durva védelem)
const szamlalo = new Map();

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '', ref = req.headers.get('Referer') || '';
    const cors = { 'Access-Control-Allow-Origin': ENGEDETT.includes(origin) ? origin : ENGEDETT[0], 'Vary': 'Origin', 'Cache-Control': 'no-store' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'Access-Control-Allow-Methods': 'GET' } });
    if (url.pathname !== '/turn-api/ice' || req.method !== 'GET') return new Response('Nincs ilyen', { status: 404, headers: cors });
    // csak a saját oldalunkról (a böngésző ugyanarról a domainről küldi, Origin nélkül is van Referer)
    if (!(ENGEDETT.includes(origin) || ENGEDETT.some(o => ref.startsWith(o + '/')))) return new Response('Tiltott', { status: 403, headers: cors });
    const ip = req.headers.get('CF-Connecting-IP') || '?', ora = Math.floor(Date.now() / 36e5), k = ip + '|' + ora, n = (szamlalo.get(k) || 0) + 1;
    szamlalo.set(k, n); if (szamlalo.size > 5000) szamlalo.clear();
    if (n > KORLAT) return new Response('Túl sok kérés', { status: 429, headers: cors });
    if (!env.TURN_KEY_ID || !env.TURN_KEY_TOKEN) return new Response('Nincs beállítva', { status: 503, headers: cors });
    // az IP-cím hash-e azonosítóként: a Cloudflare-statisztikában látszik, ha valaki visszaél vele
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + (env.SO || ''))))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + env.TURN_KEY_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 7200, customIdentifier: h }) });
    if (!r.ok) return new Response('TURN hiba', { status: 502, headers: cors });
    const j = await r.json();
    // az 53-as port böngészőből általában tiltott – kiszűrjük, hogy ne várjon rá feleslegesen a kapcsolódás
    const ice = (j.iceServers || []).map(s => ({ ...s, urls: [].concat(s.urls).filter(u => !/:53(\?|$)/.test(u)) })).filter(s => s.urls.length);
    return Response.json({ iceServers: ice }, { headers: cors });
  }
};
