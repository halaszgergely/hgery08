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
      CREATE INDEX IF NOT EXISTS meres_ts ON meres (ts);
      CREATE TABLE IF NOT EXISTS napi (cel INTEGER NOT NULL, nap INTEGER NOT NULL, n INTEGER NOT NULL, j INTEGER NOT NULL, PRIMARY KEY (cel, nap));
      CREATE TABLE IF NOT EXISTS kieses (id INTEGER PRIMARY KEY AUTOINCREMENT, cel INTEGER NOT NULL, kezd INTEGER NOT NULL, vege INTEGER, hiba TEXT NOT NULL DEFAULT '');
      CREATE TABLE IF NOT EXISTS beall (k TEXT PRIMARY KEY, v TEXT);`);
    // Olvasástakarékos tárolás (a Durable Objects ingyenes kerete napi 5 millió beolvasott sor): a nyers mérésekből csak 2 nap marad,
    // a 7 és 30 napos arány a napi összesítőből (napi), a kiesések listája a kieses táblából jön. Egyszeri átállás a régi adatokból:
    if (!this.sql.exec(`SELECT v FROM beall WHERE k = 'v2'`).toArray().length) {
      this.sql.exec('INSERT OR REPLACE INTO napi (cel, nap, n, j) SELECT cel, CAST(ts / 86400000 AS INTEGER), COUNT(*), SUM(ok) FROM meres GROUP BY 1, 2');
      const ny = new Map();
      for (const r of this.sql.exec('SELECT cel, ts, ok, hiba FROM meres ORDER BY cel, ts')) {
        const n = ny.get(r.cel);
        if (!r.ok && !n) ny.set(r.cel, { kezd: r.ts, hiba: r.hiba });
        else if (r.ok && n) { this.sql.exec('INSERT INTO kieses (cel, kezd, vege, hiba) VALUES (?, ?, ?, ?)', r.cel, n.kezd, r.ts, n.hiba); ny.delete(r.cel); }
      }
      ny.forEach((n, cel) => this.sql.exec('INSERT INTO kieses (cel, kezd, vege, hiba) VALUES (?, ?, NULL, ?)', cel, n.kezd, n.hiba));
      this.sql.exec('DELETE FROM meres WHERE ts < ?', Date.now() - 2 * NAP);
      this.sql.exec(`INSERT INTO beall (k, v) VALUES ('v2', '1')`);
    }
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
      this.gyors = null;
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
      if (mm && m === 'DELETE') { this.sql.exec('DELETE FROM celok WHERE id = ?', +mm[1]); this.sql.exec('DELETE FROM meres WHERE cel = ?', +mm[1]); this.sql.exec('DELETE FROM napi WHERE cel = ?', +mm[1]); this.sql.exec('DELETE FROM kieses WHERE cel = ?', +mm[1]); this.gyors = null; return json({ ok: true }); }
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
    const nap = Math.floor(ts / NAP), nyitott = new Map(this.sql.exec('SELECT cel, id FROM kieses WHERE vege IS NULL').toArray().map(r => [r.cel, r.id]));
    for (const [cel, ok, kod, ms, hiba] of ered) {
      this.sql.exec('INSERT INTO meres (cel, ts, ok, kod, ms, hiba) VALUES (?, ?, ?, ?, ?, ?)', cel, ts, ok, kod, ms, hiba);
      this.sql.exec('INSERT INTO napi (cel, nap, n, j) VALUES (?, ?, 1, ?) ON CONFLICT(cel, nap) DO UPDATE SET n = n + 1, j = j + excluded.j', cel, nap, ok);
      if (!ok && !nyitott.has(cel)) this.sql.exec('INSERT INTO kieses (cel, kezd, vege, hiba) VALUES (?, ?, NULL, ?)', cel, ts, hiba);
      else if (ok && nyitott.has(cel)) this.sql.exec('UPDATE kieses SET vege = ? WHERE id = ?', ts, nyitott.get(cel));
    }
    // takarítás: a ts-index miatt csak a lejárt sorokat olvassa (régen minden futás az egész táblát végigolvasta)
    this.sql.exec('DELETE FROM meres WHERE ts < ?', ts - 2 * NAP);
    if (new Date(ts).getUTCHours() === 3 && new Date(ts).getUTCMinutes() < 5) {
      this.sql.exec('DELETE FROM napi WHERE nap < ?', nap - 32);
      this.sql.exec('DELETE FROM kieses WHERE vege IS NOT NULL AND vege < ?', ts - 31 * NAP);
    }
    this.sql.exec(`INSERT INTO beall (k, v) VALUES ('utolso', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v`, String(ts));
    this.gyors = null;
  }
  allapot() {
    const most = Date.now();
    if (this.gyors && most - this.gyors.most < 30000) return this.gyors;   // fél percig a memóriából
    const celok = this.sql.exec('SELECT * FROM celok ORDER BY id').toArray(), SAV = 48, LEP = NAP / SAV, ma = Math.floor(most / NAP);
    // 7 és 30 nap: a napi összesítőből (naptári napokra kerekítve)
    const hosszu = new Map();
    for (const r of this.sql.exec('SELECT cel, nap, n, j FROM napi WHERE nap >= ?', ma - 30)) {
      const h = hosszu.get(r.cel) || hosszu.set(r.cel, { n7: 0, j7: 0, n30: 0, j30: 0 }).get(r.cel);
      h.n30 += r.n; h.j30 += r.j; if (r.nap >= ma - 7) { h.n7 += r.n; h.j7 += r.j; }
    }
    const ki = celok.map(c => {
      // az utolsó 24 óra nyers mérései egyetlen lekérdezéssel: sávdiagram, 24 órás arány, átlagos válaszidő, legutóbbi mérés
      const sav = Array(SAV).fill(null), sn = Array(SAV).fill(0), sj = Array(SAV).fill(0); let n = 0, j = 0, ms = 0, utolso = null;
      for (const r of this.sql.exec('SELECT ts, ok, kod, ms, hiba FROM meres WHERE cel = ? AND ts >= ? ORDER BY ts', c.id, most - NAP)) {
        n++; j += r.ok; ms += r.ms; utolso = r;
        const b = Math.floor((r.ts - (most - NAP)) / LEP); if (b >= 0 && b < SAV) { sn[b]++; sj[b] += r.ok; }
      }
      for (let b = 0; b < SAV; b++) if (sn[b]) sav[b] = Math.round(sj[b] / sn[b] * 1000) / 1000;
      if (!utolso) utolso = this.sql.exec('SELECT ts, ok, kod, ms, hiba FROM meres WHERE cel = ? ORDER BY ts DESC LIMIT 1', c.id).toArray()[0] || null;
      const h = hosszu.get(c.id);
      return { id: c.id, nev: c.nev, url: c.url, maxKod: c.max_kod, kulcsszo: c.kulcsszo, aktiv: !!c.aktiv, most: utolso, u24: n ? j / n : null, ms24: n ? Math.round(ms / n) : null,
        u7: h?.n7 ? h.j7 / h.n7 : null, u30: h?.n30 ? h.j30 / h.n30 : null, sav };
    });
    // kiesések: az elmúlt 30 nap legutóbbi 30 eseménye
    const esem = this.sql.exec('SELECT cel, kezd, vege, hiba FROM kieses WHERE kezd >= ? ORDER BY id DESC LIMIT 60', most - 30 * NAP).toArray().sort((a, b) => b.kezd - a.kezd);
    const ut = this.sql.exec(`SELECT v FROM beall WHERE k = 'utolso'`).toArray()[0];
    return this.gyors = { celok: ki, esemenyek: esem.slice(0, 30), utolso: ut ? +ut.v : null, most };
  }
}
