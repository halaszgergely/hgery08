// HGWS elérhetőség-figyelő (uptime) – Cloudflare Worker + Durable Object (SQLite) + időzítő (cron).
// Ötpercenként végignézi a figyelt címeket, eltárolja a válaszkódot és az időt, és a Kezelés → Statisztika oldalnak adja:
//   GET    /uptime-api/allapot          → állapot, rendelkezésre állás (24 ó / 7 nap / 30 nap), sávdiagram, kiesések
//   POST   /uptime-api/futtat           → ellenőrzés most (Authorization: Bearer <ADMIN_JELSZO>)
//   POST   /uptime-api/celok            { nev, url, maxKod?, kulcsszo? } → új figyelt cím (admin)
//   DELETE /uptime-api/celok/<id>       → figyelt cím törlése (admin)
//   PATCH  /uptime-api/celok/<id>       { aktiv } → szüneteltetés / folytatás (admin)
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith('/uptime-api/')) return new Response('Nincs ilyen végpont', { status: 404 });
    return figyelo(env).fetch(req);
  },
  async scheduled(_, env, ctx) { ctx.waitUntil(figyelo(env).fetch('https://belso/uptime-api/futtat', { method: 'POST', headers: { 'x-hgws-cron': env.CRON_KULCS || 'cron' } })); }
};
const figyelo = env => env.FIGYELO.get(env.FIGYELO.idFromName('hgws'));
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const ALAP = [
  ['Főoldal', 'https://www.hgery08.hu/', 399, 'HGWS'],
  ['Átirányítás (hgery08.hu)', 'https://hgery08.hu/', 399, ''],
  ['Pixelvászon szerver', 'https://www.hgery08.hu/pixel-api/info', 399, ''],
  ['Linkrövidítő szerver', 'https://www.hgery08.hu/x-api/stat/hgws-uptime', 499, ''],
  ['Firebase (Firestore)', 'https://firestore.googleapis.com/', 499, '']
];
const NAP = 86400000;

export class Figyelo {
  constructor(state, env) {
    this.env = env; this.sql = state.storage.sql; this.rossz = new Map();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS celok (id INTEGER PRIMARY KEY AUTOINCREMENT, nev TEXT NOT NULL, url TEXT NOT NULL, max_kod INTEGER NOT NULL DEFAULT 399, kulcsszo TEXT NOT NULL DEFAULT '', aktiv INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS meres (cel INTEGER NOT NULL, ts INTEGER NOT NULL, ok INTEGER NOT NULL, kod INTEGER NOT NULL, ms INTEGER NOT NULL, hiba TEXT NOT NULL DEFAULT '');
      CREATE INDEX IF NOT EXISTS meres_cel_ts ON meres (cel, ts);
      CREATE TABLE IF NOT EXISTS beall (k TEXT PRIMARY KEY, v TEXT);`);
    if (!this.sql.exec(`SELECT v FROM beall WHERE k = 'alap'`).toArray().length) {
      for (const [n, u, m, k] of ALAP) this.sql.exec('INSERT INTO celok (nev, url, max_kod, kulcsszo) VALUES (?, ?, ?, ?)', n, u, m, k);
      this.sql.exec(`INSERT INTO beall (k, v) VALUES ('alap', '1')`);
    }
  }
  admin(req) {
    if (req.headers.get('x-hgws-cron') && req.headers.get('x-hgws-cron') === (this.env.CRON_KULCS || 'cron') && new URL(req.url).hostname === 'belso') return true;
    const ip = req.headers.get('cf-connecting-ip') || '?', r = this.rossz.get(ip) || [0, 0], most = Date.now();
    if (r[1] > most && r[0] >= 10) return null;
    const ok = !!this.env.ADMIN_JELSZO && (req.headers.get('authorization') || '') === 'Bearer ' + this.env.ADMIN_JELSZO;
    if (!ok) this.rossz.set(ip, [r[1] > most ? r[0] + 1 : 1, r[1] > most ? r[1] : most + 600000]);
    return ok;
  }
  async fetch(req) {
    const u = new URL(req.url), p = u.pathname.replace(/^\/uptime-api\//, ''), m = req.method;
    try {
      if (m === 'GET' && p === 'allapot') return json(this.allapot());
      if (m === 'OPTIONS') return new Response(null, { status: 204 });
      const a = this.admin(req); if (a === null) return json({ hiba: 'Túl sok hibás próbálkozás – próbáld újra 10 perc múlva' }, 429); if (!a) return json({ hiba: 'Hibás jelszó' }, 401);
      if (m === 'POST' && p === 'futtat') { await this.futtat(); return json({ ok: true }); }
      if (m === 'POST' && p === 'celok') {
        const b = await req.json().catch(() => ({})); let url; try { url = new URL(String(b.url || '')); } catch { return json({ hiba: 'Érvénytelen cím' }, 400); }
        if (!/^https?:$/.test(url.protocol)) return json({ hiba: 'Csak http(s) cím figyelhető' }, 400);
        if (this.sql.exec('SELECT COUNT(*) AS n FROM celok').one().n >= 25) return json({ hiba: 'Legfeljebb 25 cím figyelhető' }, 400);
        const nev = String(b.nev || url.hostname).slice(0, 60), max = Math.min(599, Math.max(199, +b.maxKod || 399)), kulcs = String(b.kulcsszo || '').slice(0, 80);
        this.sql.exec('INSERT INTO celok (nev, url, max_kod, kulcsszo) VALUES (?, ?, ?, ?)', nev, url.href, max, kulcs);
        await this.futtat(); return json({ ok: true });
      }
      const mm = p.match(/^celok\/(\d+)$/);
      if (mm && m === 'DELETE') { this.sql.exec('DELETE FROM celok WHERE id = ?', +mm[1]); this.sql.exec('DELETE FROM meres WHERE cel = ?', +mm[1]); return json({ ok: true }); }
      if (mm && m === 'PATCH') { const b = await req.json().catch(() => ({})); this.sql.exec('UPDATE celok SET aktiv = ? WHERE id = ?', b.aktiv ? 1 : 0, +mm[1]); return json({ ok: true }); }
      return json({ hiba: 'Nincs ilyen végpont' }, 404);
    } catch (e) { return json({ hiba: 'Szerverhiba: ' + (e?.message || e) }, 500); }
  }
  async futtat() {
    const celok = this.sql.exec('SELECT * FROM celok WHERE aktiv = 1').toArray(), ts = Date.now();
    const ered = await Promise.all(celok.map(async c => {
      const t0 = Date.now(), ac = new AbortController(), id = setTimeout(() => ac.abort(), 15000);
      try {
        const r = await fetch(c.url, { signal: ac.signal, redirect: 'follow', headers: { 'user-agent': 'HGWS-uptime/1.0 (+https://hgery08.hu)', 'cache-control': 'no-cache' }, cf: { cacheTtl: 0 } });
        let ok = r.status <= c.max_kod, hiba = ok ? '' : 'HTTP ' + r.status;
        if (ok && c.kulcsszo) { const sz = await r.text(); if (!sz.includes(c.kulcsszo)) { ok = false; hiba = 'Hiányzik a kulcsszó: ' + c.kulcsszo; } } else await r.body?.cancel();
        return [c.id, ok ? 1 : 0, r.status, Date.now() - t0, hiba];
      } catch (e) { return [c.id, 0, 0, Date.now() - t0, e.name === 'AbortError' ? 'Időtúllépés (15 s)' : String(e.message || e).slice(0, 120)]; }
      finally { clearTimeout(id); }
    }));
    for (const [cel, ok, kod, ms, hiba] of ered) this.sql.exec('INSERT INTO meres (cel, ts, ok, kod, ms, hiba) VALUES (?, ?, ?, ?, ?, ?)', cel, ts, ok, kod, ms, hiba);
    this.sql.exec('DELETE FROM meres WHERE ts < ?', ts - 31 * NAP);
    this.sql.exec(`INSERT INTO beall (k, v) VALUES ('utolso', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v`, String(ts));
  }
  allapot() {
    const most = Date.now(), celok = this.sql.exec('SELECT * FROM celok ORDER BY id').toArray(), SAV = 48, LEP = NAP / SAV;
    const ki = celok.map(c => {
      const arany = d => { const r = this.sql.exec('SELECT COUNT(*) AS n, SUM(ok) AS j, AVG(ms) AS ms FROM meres WHERE cel = ? AND ts >= ?', c.id, most - d).one(); return { u: r.n ? r.j / r.n : null, ms: r.ms ? Math.round(r.ms) : null, n: r.n }; };
      const utolso = this.sql.exec('SELECT ts, ok, kod, ms, hiba FROM meres WHERE cel = ? ORDER BY ts DESC LIMIT 1', c.id).toArray()[0] || null;
      const sav = Array(SAV).fill(null);
      for (const r of this.sql.exec('SELECT CAST((ts - ?) / ? AS INTEGER) AS b, COUNT(*) AS n, SUM(ok) AS j FROM meres WHERE cel = ? AND ts >= ? GROUP BY b', most - NAP, LEP, c.id, most - NAP))
        if (r.b >= 0 && r.b < SAV) sav[r.b] = Math.round(r.j / r.n * 1000) / 1000;
      const h24 = arany(NAP);
      return { id: c.id, nev: c.nev, url: c.url, maxKod: c.max_kod, kulcsszo: c.kulcsszo, aktiv: !!c.aktiv, most: utolso, u24: h24.u, ms24: h24.ms, u7: arany(7 * NAP).u, u30: arany(30 * NAP).u, sav };
    });
    // kiesések: az egymást követő hibás mérésekből (az elmúlt 30 nap legutóbbi 30 eseménye)
    const esem = []; const nyitott = new Map();
    for (const r of this.sql.exec('SELECT cel, ts, ok, hiba FROM meres WHERE ts >= ? ORDER BY cel, ts', most - 30 * NAP)) {
      const n = nyitott.get(r.cel);
      if (!r.ok && !n) nyitott.set(r.cel, { cel: r.cel, kezd: r.ts, vege: null, hiba: r.hiba });
      else if (r.ok && n) { n.vege = r.ts; esem.push(n); nyitott.delete(r.cel); }
    }
    nyitott.forEach(n => esem.push(n));
    esem.sort((a, b) => b.kezd - a.kezd);
    const ut = this.sql.exec(`SELECT v FROM beall WHERE k = 'utolso'`).toArray()[0];
    return { celok: ki, esemenyek: esem.slice(0, 30), utolso: ut ? +ut.v : null, most };
  }
}
