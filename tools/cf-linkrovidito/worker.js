// HGWS linkrövidítő – Cloudflare Worker (D1). Útvonalak a hgery08.hu-n:
//   GET    /x/<kód>                    → 302 átirányítás a célra (+ kattintás számlálása)
//   POST   /x-api/rovidit              { url, kod? } → { kod, rovid, url }
//   GET    /x-api/stat/<kód>           → statisztika (bárki, aki ismeri a kódot)
//   GET    /x-api/admin/linkek         → összes link (Authorization: Bearer <ADMIN_JELSZO>)
//   DELETE /x-api/admin/linkek/<kód>   → link törlése (admin)
// Felület: eszkozok/linkrovidito/ · telepítés: README.md
const KOD_RE = /^[A-Za-z0-9_-]{3,32}$/;
const FOGLALT = new Set(['api', 'admin', 'stat', 'x', 'x-api', 'hgws', 'login', 'www']);
const ABC = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // összetéveszthető betűk nélkül
const KORLAT = { db: 10, ablak: 600 };        // legfeljebb 10 új link / 10 perc / IP
const ADMIN_KORLAT = { db: 20, ablak: 600 };  // hibás jelszó-próbálkozások / 10 perc / IP

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname;
    try {
      if (p.startsWith('/x/')) return await atiranyit(decodeURIComponent(p.slice(3)).replace(/\/+$/, ''), req, env, ctx);
      if (p === '/x-api/rovidit' && req.method === 'POST') return await rovidit(req, env);
      if (p.startsWith('/x-api/stat/') && req.method === 'GET') return await stat(decodeURIComponent(p.slice(12)), env);
      if (p.startsWith('/x-api/admin/')) return await admin(req, env, p.slice(13));
      if (req.method === 'OPTIONS') return new Response(null, { status: 204 });
      return json({ hiba: 'Nincs ilyen végpont' }, 404);
    } catch (e) { return json({ hiba: 'Szerverhiba' }, 500); }
  }
};

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const ip = req => req.headers.get('cf-connecting-ip') || '0.0.0.0';
async function hash(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); }

async function korlat(env, kulcs, { db, ablak }) {
  const most = Math.floor(Date.now() / 1000);
  const r = await env.DB.prepare(`INSERT INTO korlat (kulcs, db, lejar) VALUES (?1, 1, ?2)
    ON CONFLICT(kulcs) DO UPDATE SET db = CASE WHEN lejar < ?3 THEN 1 ELSE db + 1 END, lejar = CASE WHEN lejar < ?3 THEN ?2 ELSE lejar END
    RETURNING db`).bind(kulcs, most + ablak, most).first();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM korlat WHERE lejar < ?1').bind(most).run();   // időnként takarítás
  return r.db <= db;
}

function ellenoriz(nyers, env) {
  let u; try { u = new URL(String(nyers || '').trim()); } catch { return 'Érvénytelen webcím'; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return 'Csak http:// és https:// cím rövidíthető';
  if (u.href.length > 2048) return 'Túl hosszú webcím (legfeljebb 2048 karakter)';
  if (u.username || u.password) return 'Felhasználónevet/jelszót tartalmazó cím nem rövidíthető';
  const oldal = new URL(env.OLDAL || 'https://hgery08.hu').hostname;
  if ((u.hostname === oldal || u.hostname === 'www.' + oldal) && /^\/x(-api)?\//.test(u.pathname)) return 'Rövid linket nem lehet újra rövidíteni';
  if (/^(localhost|127\.|10\.|192\.168\.|0\.|\[)/.test(u.hostname) || u.hostname.endsWith('.local')) return 'Helyi hálózati cím nem rövidíthető';
  return u.href;
}
function veletlenKod(n = 6) { const b = crypto.getRandomValues(new Uint8Array(n * 2)); let s = ''; for (const x of b) { if (x < 256 - 256 % ABC.length) s += ABC[x % ABC.length]; if (s.length === n) break; } return s.length === n ? s : veletlenKod(n); }

async function rovidit(req, env) {
  let be; try { be = await req.json(); } catch { return json({ hiba: 'Hibás kérés' }, 400); }
  const url = ellenoriz(be.url, env); if (!/^https?:/.test(url)) return json({ hiba: url }, 400);
  const ih = await hash((env.SO || '') + ip(req));
  if (!(await korlat(env, 'r:' + ih, KORLAT))) return json({ hiba: 'Túl sok link rövid idő alatt – próbáld újra pár perc múlva' }, 429);
  let kod = String(be.kod || '').trim();
  if (kod) {
    if (!KOD_RE.test(kod)) return json({ hiba: 'A saját kód 3–32 karakter lehet: betű, szám, - és _' }, 400);
    if (FOGLALT.has(kod.toLowerCase())) return json({ hiba: 'Ez a kód foglalt' }, 409);
    const r = await env.DB.prepare('INSERT OR IGNORE INTO linkek (kod, url, letrehozva, ip) VALUES (?1, ?2, ?3, ?4)').bind(kod, url, Date.now(), ih).run();
    if (!r.meta.changes) return json({ hiba: 'Ez a kód már foglalt' }, 409);
  } else {
    for (let i = 0; ; i++) { kod = veletlenKod(i < 5 ? 6 : 8);
      const r = await env.DB.prepare('INSERT OR IGNORE INTO linkek (kod, url, letrehozva, ip) VALUES (?1, ?2, ?3, ?4)').bind(kod, url, Date.now(), ih).run();
      if (r.meta.changes) break; if (i > 10) return json({ hiba: 'Nem sikerült szabad kódot találni' }, 500); }
  }
  return json({ kod, url, rovid: (env.OLDAL || 'https://hgery08.hu') + '/x/' + kod });
}

async function atiranyit(kod, req, env, ctx) {
  const l = KOD_RE.test(kod) ? await env.DB.prepare('SELECT url FROM linkek WHERE kod = ?1').bind(kod).first() : null;
  if (!l) return new Response(nincs(env), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  const nap = new Date().toISOString().slice(0, 10), orszag = (req.cf && req.cf.country) || '??';
  let forras = ''; try { const r = req.headers.get('referer'); if (r) forras = new URL(r).hostname.slice(0, 120); } catch {}
  const bot = /bot|crawl|spider|preview|facebookexternalhit|slackbot|discordbot|whatsapp|telegram/i.test(req.headers.get('user-agent') || '');
  if (!bot && req.method === 'GET') ctx.waitUntil(env.DB.prepare(`INSERT INTO kattintasok (kod, nap, orszag, forras, db) VALUES (?1, ?2, ?3, ?4, 1)
    ON CONFLICT(kod, nap, orszag, forras) DO UPDATE SET db = db + 1`).bind(kod, nap, orszag, forras).run());
  return new Response(null, { status: 302, headers: { location: l.url, 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer-when-downgrade' } });
}
const nincs = env => `<!doctype html><html lang="hu"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nincs ilyen link · HGWS</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#080d18;color:#f4efe2;font:16px system-ui,sans-serif;text-align:center;padding:20px">
<div><div style="font-size:3rem">💧🔗</div><h1 style="color:#ffe29a">Ez a rövid link nem létezik</h1><p style="color:#8d97ad">Lehet, hogy elírták, vagy törölték.</p>
<p><a style="color:#e8b656" href="${env.OLDAL || 'https://hgery08.hu'}/#/eszkozok/linkrovidito">HGWS Linkrövidítő</a></p></div></body></html>`;

async function stat(kod, env) {
  if (!KOD_RE.test(kod)) return json({ hiba: 'Nincs ilyen link' }, 404);
  const l = await env.DB.prepare('SELECT kod, url, letrehozva FROM linkek WHERE kod = ?1').bind(kod).first();
  if (!l) return json({ hiba: 'Nincs ilyen link' }, 404);
  const [napok, orszagok, forrasok] = await env.DB.batch([
    env.DB.prepare('SELECT nap, SUM(db) AS db FROM kattintasok WHERE kod = ?1 GROUP BY nap ORDER BY nap').bind(kod),
    env.DB.prepare('SELECT orszag, SUM(db) AS db FROM kattintasok WHERE kod = ?1 GROUP BY orszag ORDER BY db DESC LIMIT 30').bind(kod),
    env.DB.prepare("SELECT forras, SUM(db) AS db FROM kattintasok WHERE kod = ?1 GROUP BY forras ORDER BY db DESC LIMIT 30").bind(kod)
  ]);
  const osszes = napok.results.reduce((a, x) => a + x.db, 0);
  return json({ ...l, osszes, napok: napok.results, orszagok: orszagok.results, forrasok: forrasok.results });
}

async function egyenlo(a, b) {   // időzítés-független összehasonlítás
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)))));
  const p = new Uint8Array(x), q = new Uint8Array(y); let d = 0; for (let i = 0; i < p.length; i++) d |= p[i] ^ q[i]; return d === 0;
}
async function admin(req, env, ut) {
  if (!env.ADMIN_JELSZO) return json({ hiba: 'Az admin jelszó nincs beállítva (wrangler secret put ADMIN_JELSZO)' }, 503);
  const ih = await hash((env.SO || '') + ip(req));
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!(await egyenlo(tok, env.ADMIN_JELSZO))) {
    if (!(await korlat(env, 'a:' + ih, ADMIN_KORLAT))) return json({ hiba: 'Túl sok próbálkozás – várj 10 percet' }, 429);
    return json({ hiba: 'Hibás jelszó' }, 401);
  }
  if (ut === 'linkek' && req.method === 'GET') {
    const r = await env.DB.prepare(`SELECT l.kod, l.url, l.letrehozva, COALESCE(SUM(k.db), 0) AS osszes FROM linkek l LEFT JOIN kattintasok k ON k.kod = l.kod
      GROUP BY l.kod ORDER BY l.letrehozva DESC LIMIT 1000`).all();
    return json({ linkek: r.results });
  }
  if (ut.startsWith('linkek/') && req.method === 'DELETE') {
    const kod = decodeURIComponent(ut.slice(7));
    await env.DB.batch([env.DB.prepare('DELETE FROM linkek WHERE kod = ?1').bind(kod), env.DB.prepare('DELETE FROM kattintasok WHERE kod = ?1').bind(kod)]);
    return json({ ok: true });
  }
  return json({ hiba: 'Nincs ilyen végpont' }, 404);
}
