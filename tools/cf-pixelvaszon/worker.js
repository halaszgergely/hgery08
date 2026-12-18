// HGWS Pixelvászon – Cloudflare Worker + Durable Object (SQLite, WebSocket-hibernálás). Útvonalak a hgery08.hu-n:
//   GET  /pixel-api/ws                    WebSocket (élő vászon)
//   GET  /pixel-api/info                  { w, h, paletta, cooldown } – a felület ezzel nézi meg, él-e a szerver
//   /pixel-api/admin/…                    admin (Authorization: Bearer <ADMIN_JELSZO>):
//      GET  pixel?x=&y=                    ki tette le (fiók: név + uid) és mikor
//      POST torol { x, y, w, h }           terület törlése (fehérre)
//      GET  mentesek                       időzített mentések listája
//      POST visszaallit { id }             vászon visszaállítása egy mentésre
//      POST mentes                         azonnali mentés
//      GET  tiltasok · POST tilt { k, nev, ok } · POST felold { k }   – letiltott fiókok (k = 'u:<uid>')
// Pixelt csak bejelentkezett, megerősített e-mailes HGWS-fiók rakhat le (Firebase ID-token, a szerver ellenőrzi az aláírást);
// vendég és bejelentkezés nélküli látogató csak nézheti a vásznat. A tiltás és a várakozás is fiókra szól, nem IP-re.
// WebSocket-üzenetek – kliens → szerver: { t:'auth', token, nev } · { t:'p', x, y, c } · { t:'admin', jelszo } (admin: azonnali lerakás) · { t:'admin', ki:true }
//   szerver → kliens: { t:'init', w, h, paletta, cooldown } majd a vászon bináris üzenetként (w*h bájt, palettaindexek)
//                     { t:'auth', ok, vendeg?, kov, tiltott, m? } – a bejelentkezés eredménye
//                     { t:'p', x, y, c } · { t:'r', x, y, w, h } + bináris (terület) · { t:'n', n } online · { t:'cd', kov } · { t:'hiba', m } · { t:'admin', ok }
// Felület: eszkozok/pixelvaszon/ · telepítés: README.md
import { DurableObject } from 'cloudflare:workers';

const PALETTA = ['#ffffff', '#e4e4e4', '#a0a0a0', '#5c5c5c', '#222222', '#000000', '#6d001a', '#be0039', '#ff4500', '#ffa800', '#ffd635', '#fff8b8',
  '#00a368', '#00cc78', '#7eed56', '#00756f', '#009eaa', '#00ccc0', '#2450a4', '#3690ea', '#51e9f4', '#493ac1', '#6a5cff', '#94b3ff',
  '#811e9f', '#b44ac0', '#e4abff', '#de107f', '#ff3881', '#ff99aa', '#6d482f', '#9c6926'];

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith('/pixel-api/')) return json({ hiba: 'Nincs ilyen végpont' }, 404);
    const stub = env.VASZON.get(env.VASZON.idFromName('fo'));
    return stub.fetch(req);
  }
};

// ---- Firebase ID-token ellenőrzése (RS256, a Google nyilvános kulcsaival) ----
let KULCSOK = null, KULCS_T = 0;
async function kulcsok(friss) {
  if (KULCSOK && !friss && Date.now() - KULCS_T < 3600e3) return KULCSOK;
  const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'); KULCSOK = (await r.json()).keys || []; KULCS_T = Date.now(); return KULCSOK;
}
const b64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function tokenEllenoriz(tok, projekt) {
  try {
    const [h, p, sig] = String(tok || '').split('.'); if (!sig) return null;
    const fej = JSON.parse(new TextDecoder().decode(b64u(h))), adat = JSON.parse(new TextDecoder().decode(b64u(p)));
    if (fej.alg !== 'RS256') return null;
    let jwk = (await kulcsok()).find(k => k.kid === fej.kid); if (!jwk) jwk = (await kulcsok(true)).find(k => k.kid === fej.kid); if (!jwk) return null;
    const kulcs = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', kulcs, b64u(sig), new TextEncoder().encode(h + '.' + p)))) return null;
    const most = Date.now() / 1000;
    if (adat.aud !== projekt || adat.iss !== 'https://securetoken.google.com/' + projekt || !adat.sub || adat.exp < most - 30 || adat.iat > most + 300) return null;
    return adat;
  } catch { return null; }
}

async function hash(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join(''); }
async function egyenlo(a, b) { const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)))));
  const p = new Uint8Array(x), q = new Uint8Array(y); let d = 0; for (let i = 0; i < p.length; i++) d |= p[i] ^ q[i]; return d === 0; }

export class Vaszon extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.W = Math.max(16, Math.min(1024, +env.SZELES || 256)); this.H = Math.max(16, Math.min(1024, +env.MAGAS || 256));
    const cd = Number(env.COOLDOWN_MP);   // 0 = azonnal rakható (nincs várakozás)
    this.CD = (env.COOLDOWN_MP == null || env.COOLDOWN_MP === '' || !Number.isFinite(cd) ? 30 : Math.max(0, cd)) * 1000;
    this.MAX_UZENET = this.CD ? 20 : 100;   // üzenet-rate limit / 10 mp / kapcsolat
    this.MENTES_PERC = Math.max(1, +env.MENTES_PERC || 10);
    this.sql = ctx.storage.sql;
    this.uzenetek = new Map();   // socket → [időablak kezdete, darab] – üzenet-rate limit (hibernáláskor elveszhet, nem gond)
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(`CREATE TABLE IF NOT EXISTS pixel (i INTEGER PRIMARY KEY, c INTEGER NOT NULL, k TEXT, a TEXT, t INTEGER);
        CREATE TABLE IF NOT EXISTS varakozas (k TEXT PRIMARY KEY, t INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS tiltas (k TEXT PRIMARY KEY, ok TEXT, t INTEGER);
        CREATE TABLE IF NOT EXISTS fiok (k TEXT PRIMARY KEY, nev TEXT, t INTEGER);
        CREATE TABLE IF NOT EXISTS mentes (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, w INTEGER, h INTEGER, adat BLOB NOT NULL);
        CREATE TABLE IF NOT EXISTS allapot (k TEXT PRIMARY KEY, v TEXT);`);
      // ha a vászon mérete megváltozott (wrangler.toml), a régi kép a bal felső sarokban marad
      const regi = [...this.sql.exec("SELECT v FROM allapot WHERE k = 'meret'")][0], most = this.W + 'x' + this.H;
      if (regi && regi.v !== most) {
        const [rw] = regi.v.split('x').map(Number), sorok = [...this.sql.exec('SELECT i, c, k, a, t FROM pixel')];
        this.sql.exec('DELETE FROM pixel');
        for (const r of sorok) { const x = r.i % rw, y = Math.floor(r.i / rw); if (x < this.W && y < this.H) this.sql.exec('INSERT INTO pixel (i, c, k, a, t) VALUES (?, ?, ?, ?, ?)', y * this.W + x, r.c, r.k, r.a, r.t); }
      }
      this.sql.exec("INSERT INTO allapot (k, v) VALUES ('meret', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", most);
      this.sql.exec('CREATE INDEX IF NOT EXISTS pixel_t ON pixel (t)');
      // A vászon betöltése olvasástakarékosan (a Durable Objects ingyenes kerete napi 5 millió beolvasott sor, az objektum pedig
      // minden ébredéskor újratölt): a legutóbbi mentés képe egyetlen sor, erre jönnek rá az azóta lerakott pixelek.
      // Régen minden ébredés az egész pixel táblát végigolvasta. Törlés és visszaállítás után ezért azonnal új mentés készül.
      this.v = new Uint8Array(this.W * this.H);
      const m = [...this.sql.exec('SELECT t, w, h, adat FROM mentes ORDER BY id DESC LIMIT 1')][0];
      const uj = [...this.sql.exec("SELECT v FROM allapot WHERE k = 'betoltes'")][0]?.v === '2';   // az átállás utáni első indulás még a teljes táblából tölt
      this.sql.exec("INSERT INTO allapot (k, v) VALUES ('betoltes', '2') ON CONFLICT(k) DO UPDATE SET v = '2'");
      if (uj && m && m.w === this.W && m.h === this.H && m.adat.byteLength === this.v.length && (!regi || regi.v === most)) {
        this.v.set(new Uint8Array(m.adat));
        for (const r of this.sql.exec('SELECT i, c FROM pixel WHERE t >= ?', m.t)) if (r.i < this.v.length) this.v[r.i] = r.c;
      } else {
        for (const r of this.sql.exec('SELECT i, c FROM pixel')) if (r.i < this.v.length) this.v[r.i] = r.c;
        this.mentes();
      }
      try { this.sql.exec('ALTER TABLE tiltas ADD COLUMN nev TEXT'); } catch {}
      // a régi, IP-alapú tiltások és várakozások megszűnnek: mostantól csak fiókra szól a tiltás
      this.sql.exec("DELETE FROM tiltas WHERE k NOT LIKE 'u:%'"); this.sql.exec("DELETE FROM varakozas WHERE k NOT LIKE 'u:%' AND k NOT LIKE 'admin:%'");
      this.tiltott = new Set([...this.sql.exec('SELECT k FROM tiltas')].map(r => r.k));
      if (!(await ctx.storage.getAlarm())) await ctx.storage.setAlarm(Date.now() + this.MENTES_PERC * 60000);
    });
  }

  async fetch(req) {
    const u = new URL(req.url), p = u.pathname.slice('/pixel-api/'.length);
    const ip = req.headers.get('cf-connecting-ip') || '0.0.0.0', ipk = await hash((this.env.SO || '') + ip);   // csak a jelszópróbálkozások korlátozásához
    if (p === 'ws') {
      if (req.headers.get('upgrade') !== 'websocket') return json({ hiba: 'WebSocket kell' }, 426);
      const pair = new WebSocketPair(), [kliens, szerver] = Object.values(pair);
      this.ctx.acceptWebSocket(szerver);
      szerver.serializeAttachment({ ipk });
      szerver.send(JSON.stringify({ t: 'init', w: this.W, h: this.H, paletta: PALETTA, cooldown: this.CD / 1000 }));
      szerver.send(this.v);
      this.online();
      return new Response(null, { status: 101, webSocket: kliens });
    }
    if (p === 'info') return json({ w: this.W, h: this.H, paletta: PALETTA, cooldown: this.CD / 1000, online: this.ctx.getWebSockets().length });
    if (p.startsWith('admin/')) return this.admin(req, p.slice(6), ipk);
    return json({ hiba: 'Nincs ilyen végpont' }, 404);
  }

  kovetkezo(k) { const r = [...this.sql.exec('SELECT t FROM varakozas WHERE k = ?', k)][0]; return r ? Math.max(0, r.t + this.CD - Date.now()) : 0; }
  mind(uzenet) { for (const ws of this.ctx.getWebSockets()) { try { ws.send(uzenet); } catch {} } }
  online() { this.mind(JSON.stringify({ t: 'n', n: this.ctx.getWebSockets().length })); }

  async webSocketMessage(ws, msg) {
    // üzenet-rate limit: legfeljebb MAX_UZENET üzenet / 10 mp / kapcsolat (várakozás nélkül több)
    const most = Date.now(), r = this.uzenetek.get(ws) || [most, 0];
    if (most - r[0] > 10000) { r[0] = most; r[1] = 0; } r[1]++; this.uzenetek.set(ws, r);
    if (r[1] > ((ws.deserializeAttachment() || {}).admin ? 100 : this.MAX_UZENET)) { try { ws.close(1008, 'Túl sok üzenet'); } catch {} return; }
    if (typeof msg !== 'string' || msg.length > 5000 || (msg.length > 400 && !msg.startsWith('{"t":"auth"'))) return;   // a bejelentkező üzenet (ID-token) hosszabb
    let m; try { m = JSON.parse(msg); } catch { return; }
    const att = ws.deserializeAttachment() || {}, k = att.k;
    if (m.t === 'auth') {   // bejelentkezés: csak megerősített e-mailes, nem vendég fiók rakhat le pixelt
      const a = await tokenEllenoriz(m.token, this.env.FIREBASE_PROJEKT || 'hgws-7629e');
      if (!a) { ws.serializeAttachment({ ipk: att.ipk, admin: att.admin }); return ws.send(JSON.stringify({ t: 'auth', ok: false, m: 'Nem sikerült azonosítani a fiókodat – töltsd újra az oldalt' })); }
      const vendeg = a.firebase?.sign_in_provider === 'anonymous' || !a.email_verified;
      if (vendeg) { ws.serializeAttachment({ ipk: att.ipk, admin: att.admin }); return ws.send(JSON.stringify({ t: 'auth', ok: false, vendeg: true })); }
      const kk = 'u:' + a.sub, nev = String(m.nev || a.name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40) || 'Névtelen';
      ws.serializeAttachment({ ...att, k: kk, nev });
      this.sql.exec('INSERT INTO fiok (k, nev, t) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET nev = excluded.nev, t = excluded.t', kk, nev, Date.now());
      return ws.send(JSON.stringify({ t: 'auth', ok: true, kov: this.kovetkezo(kk), tiltott: this.tiltott.has(kk) }));
    }
    if (m.t === 'admin') {   // admin-belépés ezen a kapcsolaton: nincs várakozás
      if (m.ki) { ws.serializeAttachment({ ...att, admin: false }); return ws.send(JSON.stringify({ t: 'admin', ok: false })); }
      const ok = !!this.env.ADMIN_JELSZO && await egyenlo(String(m.jelszo || ''), this.env.ADMIN_JELSZO);
      if (!ok && this.rosszJelszo(att.ipk)) return ws.send(JSON.stringify({ t: 'admin', ok: false, m: 'Túl sok próbálkozás – várj 10 percet' }));
      ws.serializeAttachment({ ...att, admin: ok });
      return ws.send(JSON.stringify({ t: 'admin', ok }));
    }
    if (m.t !== 'p') return;
    const admin = !!att.admin;
    if (!k && !admin) return ws.send(JSON.stringify({ t: 'belep' }));
    if (!admin && this.tiltott.has(k)) return ws.send(JSON.stringify({ t: 'hiba', m: 'Le vagy tiltva a vászonról.' }));
    const x = m.x | 0, y = m.y | 0, c = m.c | 0;
    if (x < 0 || y < 0 || x >= this.W || y >= this.H || c < 0 || c >= PALETTA.length || !Number.isInteger(m.x) || !Number.isInteger(m.y)) return;
    if (this.CD && !admin) {
      const kov = this.kovetkezo(k);
      if (kov > 0) return ws.send(JSON.stringify({ t: 'cd', kov }));
      this.sql.exec('INSERT INTO varakozas (k, t) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET t = excluded.t', k, most);
    }
    const i = y * this.W + x;
    if (this.v[i] !== c) {
      this.v[i] = c;
      this.sql.exec('INSERT INTO pixel (i, c, k, a, t) VALUES (?, ?, ?, ?, ?) ON CONFLICT(i) DO UPDATE SET c = excluded.c, k = excluded.k, a = excluded.a, t = excluded.t', i, c, k || 'admin', k ? att.nev : 'Admin', Date.now());   // nem az üzenet elején mért idő: a betöltés a mentés utáni pixeleket az idejük alapján találja meg
      this.sql.exec("INSERT INTO allapot (k, v) VALUES ('valtozott', '1') ON CONFLICT(k) DO UPDATE SET v = '1'");
      this.mind(JSON.stringify({ t: 'p', x, y, c }));
    }
    if (this.CD && !admin) ws.send(JSON.stringify({ t: 'cd', kov: this.CD }));
  }
  webSocketClose(ws) { this.uzenetek.delete(ws); try { ws.close(); } catch {} this.online(); }
  webSocketError(ws) { this.uzenetek.delete(ws); this.online(); }

  // időzített mentés (snapshot), ha változott a vászon; a legutóbbi 144 marad meg
  async alarm() {
    const v = [...this.sql.exec("SELECT v FROM allapot WHERE k = 'valtozott'")][0];
    if (v && v.v === '1') this.mentes();
    this.sql.exec("DELETE FROM varakozas WHERE t < ? AND k NOT LIKE 'admin:%'", Date.now() - this.CD * 2);
    this.sql.exec("DELETE FROM varakozas WHERE t < ? AND k LIKE 'admin:%'", Date.now() - 3600000);
    await this.ctx.storage.setAlarm(Date.now() + this.MENTES_PERC * 60000);
  }
  mentes() {
    this.sql.exec('INSERT INTO mentes (t, w, h, adat) VALUES (?, ?, ?, ?)', Date.now(), this.W, this.H, this.v.buffer.slice(0));
    this.sql.exec('DELETE FROM mentes WHERE id <= (SELECT id FROM mentes ORDER BY id DESC LIMIT 1 OFFSET 144)');
    this.sql.exec("INSERT INTO allapot (k, v) VALUES ('valtozott', '0') ON CONFLICT(k) DO UPDATE SET v = '0'");
  }
  // egy terület újrarajzolása mindenkinél
  terulet(x, y, w, h) {
    const d = new Uint8Array(w * h); for (let j = 0; j < h; j++) d.set(this.v.subarray((y + j) * this.W + x, (y + j) * this.W + x + w), j * w);
    this.mind(JSON.stringify({ t: 'r', x, y, w, h })); this.mind(d);
  }

  // hibás admin-jelszó rögzítése; true = túl sok próbálkozás (10 perces ablakban legfeljebb 20)
  rosszJelszo(k) {
    const kk = 'admin:' + k, r = [...this.sql.exec('SELECT t FROM varakozas WHERE k = ?', kk)][0], most = Date.now();
    const [kezd, db] = r ? [Math.floor(r.t / 1000) * 1000, r.t % 1000] : [most, 0];
    if (most - kezd < 600000 && db >= 20) return true;
    const uj = most - kezd < 600000 ? kezd + db + 1 : Math.floor(most / 1000) * 1000 + 1;
    this.sql.exec('INSERT INTO varakozas (k, t) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET t = excluded.t', kk, uj);
    return false;
  }

  async admin(req, ut, ipk) {
    if (!this.env.ADMIN_JELSZO) return json({ hiba: 'Az admin jelszó nincs beállítva (wrangler secret put ADMIN_JELSZO)' }, 503);
    const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!(await egyenlo(tok, this.env.ADMIN_JELSZO))) {
      if (this.rosszJelszo(ipk)) return json({ hiba: 'Túl sok próbálkozás – várj 10 percet' }, 429);
      return json({ hiba: 'Hibás jelszó' }, 401);
    }
    const u = new URL(req.url), body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    if (ut === 'pixel') { const x = +u.searchParams.get('x'), y = +u.searchParams.get('y'); const r = [...this.sql.exec('SELECT c, k, a, t FROM pixel WHERE i = ?', y * this.W + x)][0];
      return json(r ? { ...r, fiok: /^u:/.test(r.k || ''), tiltott: this.tiltott.has(r.k) } : { c: this.v[y * this.W + x] || 0 }); }
    if (ut === 'torol' && req.method === 'POST') {
      const x = Math.max(0, body.x | 0), y = Math.max(0, body.y | 0), w = Math.min(this.W - x, body.w | 0), h = Math.min(this.H - y, body.h | 0);
      if (w <= 0 || h <= 0) return json({ hiba: 'Üres terület' }, 400);
      for (let j = 0; j < h; j++) { this.v.fill(0, (y + j) * this.W + x, (y + j) * this.W + x + w); this.sql.exec('DELETE FROM pixel WHERE i >= ? AND i < ?', (y + j) * this.W + x, (y + j) * this.W + x + w); }
      this.mentes();   // a betöltés a legutóbbi mentésből indul, ezért a törlésnek azonnal benne kell lennie
      this.terulet(x, y, w, h); return json({ ok: true });
    }
    if (ut === 'mentesek') return json({ mentesek: [...this.sql.exec('SELECT id, t, w, h FROM mentes ORDER BY id DESC')] });
    if (ut === 'mentes' && req.method === 'POST') { this.mentes(); return json({ ok: true }); }
    if (ut === 'visszaallit' && req.method === 'POST') {
      const r = [...this.sql.exec('SELECT w, h, adat FROM mentes WHERE id = ?', body.id | 0)][0]; if (!r) return json({ hiba: 'Nincs ilyen mentés' }, 404);
      const a = new Uint8Array(r.adat); this.mentes();   // visszaállítás előtt a mostani állapot is mentésbe kerül
      this.v.fill(0); for (let y = 0; y < Math.min(r.h, this.H); y++) for (let x = 0; x < Math.min(r.w, this.W); x++) this.v[y * this.W + x] = a[y * r.w + x];
      this.sql.exec('DELETE FROM pixel');
      for (let i = 0; i < this.v.length; i++) if (this.v[i]) this.sql.exec('INSERT INTO pixel (i, c) VALUES (?, ?)', i, this.v[i]);
      this.mentes();   // a betöltés a legutóbbi mentésből indul
      this.terulet(0, 0, this.W, this.H); return json({ ok: true });
    }
    if (ut === 'tiltasok') return json({ tiltasok: [...this.sql.exec('SELECT t1.k, t1.ok, t1.t, COALESCE(t1.nev, f.nev) AS nev FROM tiltas t1 LEFT JOIN fiok f ON f.k = t1.k ORDER BY t1.t DESC')] });
    if (ut === 'tilt' && req.method === 'POST') { const kk = String(body.k || '').slice(0, 80); if (!/^u:[\w-]{6,}$/.test(kk)) return json({ hiba: 'Csak fiókot lehet letiltani' }, 400);
      const nev = String(body.nev || [...this.sql.exec('SELECT nev FROM fiok WHERE k = ?', kk)][0]?.nev || '').slice(0, 40);
      this.sql.exec('INSERT INTO tiltas (k, ok, t, nev) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET ok = excluded.ok, nev = excluded.nev', kk, String(body.ok || '').slice(0, 200), Date.now(), nev); this.tiltott.add(kk);
      for (const ws of this.ctx.getWebSockets()) if ((ws.deserializeAttachment() || {}).k === kk) try { ws.send(JSON.stringify({ t: 'hiba', m: 'Le vagy tiltva a vászonról.' })); } catch {}
      return json({ ok: true }); }
    if (ut === 'felold' && req.method === 'POST') { this.sql.exec('DELETE FROM tiltas WHERE k = ?', String(body.k || '')); this.tiltott.delete(String(body.k || '')); return json({ ok: true }); }
    return json({ hiba: 'Nincs ilyen végpont' }, 404);
  }
}
