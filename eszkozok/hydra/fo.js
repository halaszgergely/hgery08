/* HGWS – Hydra „AI”. A látogató chatbotnak látja. Két választható modell van (a beviteli doboz alján):
     Neptun (régen Hydra 8 Ultra) – a válasz a vezérlőpultról jön: kézzel a tulajtól / Zerótól, vagy automatán Zero gépéről
                      (helyi Ollama a tools/hydra-hid.mjs közvetítőn át, amíg a vezérlőpulton a „Qwen” gomb be van kapcsolva).
                      Ha a gép nem fut (meta/hydra.ai nem friss), a látogató „Csatlakozási hiba” üzenetet kap.
     Hydra (régen Hydra 8 Csepp)  – a látogató böngészőjében fut, semmi nem megy a szerverre: az EuroLLM 1.7B (wllama, telefonon is;
                      első alkalommal ~1 GB letöltés, utána a böngésző megjegyzi). Nincs tartalék válaszoló:
                      ha a modell nem indul, újrapróbálást kínál.
                      Ezek a beszélgetések csak a böngészőben tárolódnak (localStorage: hgws_hydra_helyi).
   Adatok (firestore.rules „Hydra” szakasz):
     hydra/{uid}            { lastAt, lastText, unread, model, name, t }   t = az aktuális beszélgetés (szál) sorszáma
     hydra/{uid}/msgs/{id}  { role: 'user' | 'ai', text, at, t }
     meta/hydra             { online, at, ai?, mod?, aiAt? }   – a válaszolók jelenléte (percenkénti szívverés); ai: megy-e az automata válasz
                            mod: az AI menü főkapcsolója – 'ember' (mi válaszolunk) | 'ai' (a gépen futó modell); aiAt: a modellt futtató lap szívverése
   Értesítés a tulajnak, ha valaki ír (egy „olvasatlan sorozat” első üzeneténél, és ha 3 percnél több szünet volt):
     – a webhely csengőjébe: users/{tulaj}/notifs (type: 'hydra')
     – telefonra: ntfy.sh – az ntfy appban iratkozz fel erre a témára: NTFY_TEMA (ha üres, nincs telefonos értesítés)
   Helyi előnézet Firebase nélkül: ?demo (látogató) · ?demo&owner (vezérlőpult) */
import * as Csepp from '../../js/csepp.js?v=202612290005';
import * as HM from '../../js/hydramem.js?v=202612290005';
import * as ADL from '../../js/hydraadat.js?v=202612290005';
import * as Kozos from '../../js/hydrakozos.js?v=202612290005';
import { halo } from './halo.js?v=202612290005';
import * as Hang from './hang.js?v=202612290005';
import * as Diktal from '../../js/diktal.js?v=202612290005';
import * as Alak from './karakter.js?v=202612290005';
// akik a Hydra nevében válaszolhatnak (a tulaj + Zero) – a firestore.rules hydraAdmin() listájával egyezzen
const ZERO_UID = 'JTOz7H2at9SYP6ARzMorWlaVhpw2';
const NTFY_TEMA = 'hgws-hydra-ff1852c11ad2';
// a helyi közvetítő (tools/hydra-hid.mjs) címe – csak azon a gépen él, ahol az Ollama fut
const HID = 'http://127.0.0.1:8766';
// a böngészőben futó kis modell (Hydra 8 Csepp)
const { WLLAMA_VER, KIS_MODELL, HYDRA_PROMPT } = Csepp;
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo');
// ?gep: a modellt futtató gép saját, háttérben futó ablaka (a Hydra-hid-inditas.bat nyitja meg) – magától csatlakozik a hídhoz
const GEP = Q.has('gep');
// az AI-ok szerkeszthető személyisége (meta/hydraszem) – üres mező = a beépített alap
let szem = {};
const szemOf = k => String(szem?.[k] || '').trim();
// Neptun egy személyiség az oldalon és a közösségben (régen külön mező volt: ultra / neptun)
const szemNeptun = () => szemOf('ultra') || szemOf('neptun');
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = v => { for (const el of document.querySelectorAll('[data-v]')) el.hidden = el.dataset.v !== v; };
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2200); }

/* ---------- logó: vízcsepp ---------- */
let lid = 0;
function logo(size = 26, cls = '') {
  const id = 'hy' + (++lid);
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#5fd8ff"/><stop offset="1" stop-color="#1565c0"/></linearGradient></defs>
    <path fill="url(#${id})" d="M16 2C16 2 6 13.5 6 20a10 10 0 0 0 20 0C26 13.5 16 2 16 2z"/><path fill="#fff" opacity=".55" d="M11.5 19.5c0 3 1.8 5.2 4.2 5.8-.4.9-1.4 1.1-2.2.8-2.4-.9-3.8-3.4-3.6-6.2.1-.9 1.6-1.1 1.6-.4z"/></svg>`;
}
for (const el of document.querySelectorAll('.logo')) el.innerHTML = logo(24);

/* ---------- egyszerű markdown: **félkövér**, *dőlt*, `kód`, ```blokk``` ---------- */
function md(src) {
  const blocks = [];
  let s = esc(src).replace(/```\w*\n?([\s\S]*?)(```|$)/g, (m, c) => { blocks.push(c); return '\u0000' + (blocks.length - 1) + '\u0000'; });
  s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<i>$2</i>');
  return s.split(/\n{2,}/).map(p => {
    const m = p.trim().match(/^\u0000(\d+)\u0000$/);
    if (m) return '<pre><code>' + blocks[m[1]] + '</code></pre>';
    return '<p>' + p.replace(/\u0000(\d+)\u0000/g, (x, i) => '<pre><code>' + blocks[i] + '</code></pre>').replace(/\n/g, '<br>') + '</p>';
  }).join('');
}
const ms = t => t?.toMillis ? t.toMillis() : t instanceof Date ? +t : +t || Date.now();
const when = t => new Date(ms(t)).toLocaleString('hu-HU', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ============================================================
   ADATRÉTEG – Firestore, vagy ?demo esetén memóriában
   ============================================================ */
let api;
/* ?demo&mem: mintaemlékek kötésekkel (a háló kipróbálásához) */
function demoEmlekek() {
  const T = [['Zero kedvenc játéka a Kohóvár.', 4, 0], ['A HGWS öntözőfejeit Hgery tervezte.', 1, 0], ['Levi decemberben ünnepli a születésnapját.', 2, 0], ['Zero szerint az Ólomtél a legnehezebb játék.', 1, 1],
    ['Levi imádja a Kohóvárt, órákig játszik vele.', 2, 0], ['Levi kedvenc kajája a pizza.', 0, 0], ['A Kohóvárban a kohót érdemes először fejleszteni.', 3, 0], ['Az Ólomtélben télen fogy a legtöbb szén.', 0, 0],
    ['Hgery a HGWS alapítója.', 2, 0], ['A HGWS öntözőrendszerei csepegtető technológiát használnak.', 1, 0], ['Dani gépén fut a Neptun.', 0, 0], ['Zero a Neptun gazdája.', 1, 0], ['Szilárd a HGWS vicces ősellensége.', 3, 0],
    ['Szilárd szerint a locsolás felesleges.', 0, 2], ['A Hódvölgyben a gátak tartják vissza a vizet aszály idején.', 0, 0], ['A Hódvölgy a HGWS Timberborn-szerű játéka.', 1, 0], ['Zero a Hódvölgyben mindig gátat épít először.', 0, 0],
    ['Levi a karácsonyi ajándékát a Tömj és Tölts oldalon kapta.', 1, 0], ['A közösségi csetben a Like és a Dislike saját emoji.', 0, 0], ['Szilárd egyszer kiszárította a teszt kertet.', 0, 4], ['Az Aszálytúlélő DLC neve A Kiszáradt Korona.', 2, 0],
    ['A Kiszáradt Korona bossai néha lecserélik a régieket.', 0, 0], ['Zero szerint a DLC bossai jobban néznek ki.', 0, 0], ['A paradicsomnak naponta kb. 2 liter víz kell nyáron.', 1, 0], ['Zero kedvenc játéka a Kohóvár, mondta.', 0, 0]];
  const l = [];
  T.forEach(([text, fel, le], i) => l.push({ id: 'e' + i, text, kw: HM.kulcsok(text), nev: ['Zero', 'Levi', 'Hgery', 'Dani'][i % 4], src: i % 3 ? 'auto' : 'kert', hol: 'hydra', atMs: Date.now() - i * 36e5 * 7, uses: (i * 7) % 11,
    k: HM.kezdoKotesek(l, text), v: Object.fromEntries([...Array(fel)].map((_, k) => ['f' + k, 1]).concat([...Array(le)].map((_, k) => ['l' + k, -1]))) }));
  // néhány „tanult” kötés (együtt használt emlékek)
  for (const [a, b, w] of [[2, 4, .6], [2, 5, .5], [4, 5, .4], [2, 17, .5], [0, 16, .3], [10, 11, .7], [12, 13, .6], [12, 19, .5], [20, 22, .5], [14, 16, .6], [8, 1, .5], [9, 23, .4]]) l[a].k[l[b].id] = w;
  // ?demo&mem&sok: nagy háló (kb. 250 emlék) a megjelenítés próbájához
  if (Q.has('sok')) {
    const al = ['Herés', 'Herés', 'Herés', 'Herés', 'SLandoL', 'Balázs', 'Turbó', 'Sasa', 'Garma', 'Chief', 'Nugella', 'Germi', 'Hitler', 'Zero'], te = ['Warframe', 'háború', 'Umbra', 'Swift', 'corpus', 'droidok', 'Kohóvár', 'Orokin', 'Void', 'irodalom', 'történelem', 'HGWS'];
    let r = 7; const rnd = n => (r = (r * 1103515245 + 12345) % 2147483648) % n;
    for (let i = 0; i < 230; i++) { const text = `${al[rnd(al.length)]} szerint a ${te[rnd(te.length)]} és a ${te[rnd(te.length)]} ${['jó', 'rossz', 'fontos'][rnd(3)]} (${i}).`;
      l.push({ id: 's' + i, text, kw: HM.kulcsok(text), nev: 'Teszt', src: 'auto', hol: 'hydra', atMs: Date.now() - i * 36e5, uses: rnd(12), k: {}, v: rnd(3) ? {} : { f: 1 } }); }
    for (let i = 0; i < 900; i++) { const a = l[25 + rnd(230)], b = l[rnd(l.length)]; if (a !== b) a.k[b.id] = .2 + rnd(7) * .1; }
  }
  return l;
}
function demoApi() {
  const uid = 'demo' + Math.random().toString(36).slice(2, 6), chats = {}, subs = new Set();
  const fire = () => subs.forEach(f => f());
  chats[uid] = { doc: null, msgs: [] };
  // ?demo&ember: a főkapcsoló „Mi válaszolunk” állásban (nincs csatlakozási hiba, a látogató vár)
  let n = 0, status = { online: true, at: Date.now(), ai: Q.has('ai'), mod: Q.has('ember') ? 'ember' : 'ai' };
  // ?demo&owner&sor: három megválaszolatlan beszélgetés a sorban állás kipróbálásához
  if (Q.has('owner') && Q.has('sor')) ['Anna', 'Béla', 'Cili'].forEach((nev, i) => { const at = Date.now() - (3 - i) * 1000, text = nev + ' kérdése: mennyi víz kell a paradicsomnak?';
    chats['d' + i] = { doc: { lastAt: at, lastText: text, unread: true, model: 'Hydra 8 Ultra', name: nev, t: 0 }, msgs: [{ id: 'd' + i, role: 'user', text, at, t: 0 }] }; });
  const stSubs = new Set(), szemSubs = new Set(); let szemD = null;
  return {
    me: { uid, name: Q.has('vendeg') ? 'Vendég' : 'Teszt Elek', owner: Q.has('owner'), mod: Q.has('owner') || Q.has('mod'), beta: Q.has('beta') || Q.has('owner'), reg: !Q.has('vendeg'), vendeg: Q.has('vendeg') },
    // ?demo&gep: egy kitalált közös gép („Béla gépe”), ami 1,5 mp után válaszol
    gepek(cb) { cb(Q.has('gep') ? [{ uid: 'bela', nev: 'Béla', n: 3, v: Q.has('gep12') ? '1.2' : '1.1' }] : []); return () => {}; },
    kozosKer(d, o) { if (!Q.has('gep')) return Promise.resolve(null); this._kk = d; console.info('KÖZÖS KÉRÉS v=' + d.v); return new Promise(r => { o?.jel?.addEventListener('abort', () => r({ megallitva: true, text: '', gond: [], mem: [] })); setTimeout(() => o?.felvette?.('Béla'), 400); setTimeout(() => r({ text: 'Béla gépéről válaszolok: ' + d.q.slice(0, 60), gond: ['Emlékeket keresek…', '· 2 emlék', 'Megírtam a választ'], mem: [], host: 'Béla' }), 1500); }); },
    // ?demo&beta&keres: a megosztás bekapcsolása után egy kitalált kérés érkezik (a válasz a konzolra kerül)
    adoIndit(me, gen, cb) { cb({ n: 0, fut: false }); if (Q.has('keres')) setTimeout(async () => { cb({ n: 0, fut: true }); const r = await gen({ q: 'Mi Zero kedvenc játéka?', nev: 'Anna', hist: [{ role: 'user', content: 'Mi Zero kedvenc játéka?' }], tilt: ['Ólomtél'] }); console.info('KÖZÖS VÁLASZ', JSON.stringify(r)); cb({ n: 1, fut: false }); }, 500); return () => {}; },
    betaSzinkron() {},
    admins: {},
    // emlékek memóriában (?demo&mem: néhány mintaemlék)
    memWatch(cb) { if (!this._mem) { this._mem = Q.has('mem') ? demoEmlekek() : []; this._mem.forEach((m, i) => { m.by = m.by || (i % 4 === 0 ? uid : 'mas'); }); }
      this._memCb = l => cb(HM.tisztit(l)); this._memCb([...this._mem]); return () => {}; },
    memKeret() { return Promise.resolve(this._vn || 0); },
    memAdd(d) { if (this.me.vendeg) { if ((this._vn || 0) >= HM.VENDEG_MAX) { const e = new Error('tele'); e.code = 'vendeg-tele'; return Promise.reject(e); } this._vn = (this._vn || 0) + 1; d = { ...d, vendeg: true }; } const id = 'e' + Date.now(); this._mem.unshift({ id, ...d, k: d.k || {}, kw: HM.kulcsok(d.text), by: uid, atMs: Date.now(), v: {}, uses: 0 }); this._memCb?.([...this._mem]); return Promise.resolve(id); },
    memVote(id, v) { const m = this._mem.find(x => x.id === id); if (m) { m.v = { ...m.v }; if (v) m.v[uid] = v; else delete m.v[uid]; this._memCb?.([...this._mem]); } return Promise.resolve(); },
    memIr(id, d) { const m = this._mem.find(x => x.id === id); if (m) { m.k = d.k; m.uses = (m.uses || 0) + (d.uses || 0); this._memCb?.([...this._mem]); } return Promise.resolve(); },
    memKot(a, b, w) { const [h, o] = HM.kotHely(a, b); this._mem = this._mem.map(m => { if (m.id !== h) return m; const kk = { ...(m.kk || {}) }; if (w == null) delete kk[o]; else kk[o] = w; return { ...m, kk, keziNev: 'Teszt Elek' }; }); this._memCb?.([...this._mem]); return Promise.resolve(); },
    memNep(id, v) { this._mem = this._mem.map(m => { if (m.id !== id) return m; const x = { ...m, keziNev: 'Teszt Elek' }; if (v == null) delete x.np; else x.np = v; return x; }); this._memCb?.([...this._mem]); return Promise.resolve(); },
    memDel(id) { this._mem = this._mem.filter(x => x.id !== id); this._memCb?.([...this._mem]); return Promise.resolve(); },
    memFrissit(id, d) { const m = this._mem.find(x => x.id === id); if (m) Object.assign(m, d); this._memCb?.([...this._mem]); return Promise.resolve(); },
    memFelulir(m, text) { const x = this._mem.find(y => y.id === m.id); if (x) Object.assign(x, { elozo: x.text, text, kw: HM.kulcsok(text), atirta: uid }); this._memCb?.([...this._mem]); return Promise.resolve(true); },
    memOsszevon(cel, tobbi, text) { const x = this._mem.find(y => y.id === cel.id); if (x) Object.assign(x, { elozo: x.text, text, kw: HM.kulcsok(text), k: HM.osszevonAdat(cel, tobbi).k, atirta: uid }); this._mem = this._mem.filter(y => !tobbi.some(t => t.id === y.id)); this._memCb?.([...this._mem]); return Promise.resolve(true); },
    halmazWatch(cb) { this._h = this._h || []; this._hCb = cb; HM.halmazBeallit(this._h); cb([...this._h]); return () => {}; },
    lapWatch(cb) { this._l = this._l || []; this._lCb = cb; cb([...this._l]); return () => {}; },
    lapMent(d, ai) { this._l = this._l || []; const x = { ...HM.lapAdat(d), ai: ai || 'kezi' }; let id = d.id; if (id) this._l = this._l.map(l => l.id === id ? { ...l, ...x } : l); else { id = 'lap' + Date.now().toString(36); this._l.push({ id, ...x }); } this._lCb?.([...this._l]); return Promise.resolve(id); },
    adatWatch(cb) { this._a = this._a || []; this._aCb = cb; cb([...this._a]); return () => {}; },
    adatMent(id, d, ai) { const x = { id, ...ADL.adat(d), ai: ai || 'kezi', atMs: Date.now() }; this._a = [...(this._a || []).filter(l => l.id !== id), x]; this._aCb?.([...this._a]); return Promise.resolve(id); },
    adatDel(id) { this._a = (this._a || []).filter(l => l.id !== id); this._aCb?.([...this._a]); return Promise.resolve(); },
    adatNevWatch(cb) { this._an = this._an || {}; this._anCb = cb; cb({ ...this._an }); return () => {}; },
    adatNevIr(n) { this._an = { ...(this._an || {}), ...n }; this._anCb?.({ ...this._an }); return Promise.resolve(); },
    adatokKerdeshez(q, used) { const K = ADL.kereses(q, used); return Promise.resolve((this._a || []).filter(l => l.kw.some(k => K.includes(k)))); },
    lapDel(id) { this._l = (this._l || []).filter(l => l.id !== id); this._lCb?.([...this._l]); return Promise.resolve(); },
    lapokMind() { return Promise.resolve([...(this._l || [])]); },
    lapKeresWatch(cb) { this._lk = this._lk || []; (this._lkCb = this._lkCb || new Set()).add(cb); cb([...this._lk]); return () => this._lkCb.delete(cb); },
    lapKeresIr(t) { this._lk = [...t]; this._lkCb?.forEach(f => f([...this._lk])); return Promise.resolve(); },
    lapokKerdeshez(q) { const Q = HM.kulcsok(q); return Promise.resolve((this._l || []).filter(l => (l.kw || []).some(k => Q.includes(k)))); },
    halmazMent(d) { const x = HM.halmazAdat(d); if (d.id) this._h = this._h.map(h => h.id === d.id ? { ...h, ...x } : h); else this._h = [...this._h, { id: 'h' + Date.now(), ...x }]; HM.halmazBeallit(this._h); this._hCb?.([...this._h]); return Promise.resolve(); },
    halmazDel(id) { this._h = this._h.filter(h => h.id !== id); HM.halmazBeallit(this._h); this._hCb?.([...this._h]); return Promise.resolve(); },
    sendUser(text, t, model, name) {
      const c = chats[uid]; c.msgs.push({ id: 'm' + (++n), role: 'user', text, at: Date.now(), t });
      c.doc = { lastAt: Date.now(), lastText: text.slice(0, 160), unread: true, model, name, t }; fire();
      // ?demo&ai: mintha Zero gépe futna (jön válasz); enélkül a látogató „Csatlakozási hiba” üzenetet lát
      // ?demo&ai&sor: előbb sorban állás (ketten, aztán egy van előtte), utána jön a válasz
      const varj = Q.has('sor') ? 9000 : 0;
      if (varj && Q.has('ai') && !Q.has('owner')) [2, 1, 0].forEach((k, i) => setTimeout(() => { c.doc.lastText = (k ? '⏳' + k + ' ' : '') + text.slice(0, 150); fire(); }, 500 + i * 4000));
      if (!Q.has('owner') && Q.has('ai')) setTimeout(() => { c.msgs.push({ id: 'm' + (++n), role: 'ai', text: '**Demó mód** – itt élesben a vezérlőpult válaszolna. 😉\n\nPróbáld ki: `?demo&owner`', at: Date.now(), t }); fire(); }, 3500 + varj);
      return Promise.resolve();
    },
    watchMine(cb) { const f = () => cb(chats[uid].msgs.slice(), chats[uid].doc); subs.add(f); f(); return () => subs.delete(f); },
    szalTorol(t) { chats[uid].msgs = chats[uid].msgs.filter(m => m.t !== t); return Promise.resolve(); },
    watchStatus(cb) { stSubs.add(cb); cb(status); return () => stSubs.delete(cb); },
    watchSzem(cb) { szemSubs.add(cb); cb(szemD); return () => szemSubs.delete(cb); },
    setSzem(d) { szemD = { ...d, at: Date.now() }; szemSubs.forEach(f => f(szemD)); return Promise.resolve(); },
    getMsgs(id) { return Promise.resolve(chats[id]?.msgs.slice() || []); },
    watchChats(cb) { const f = () => cb(Object.entries(chats).filter(([, c]) => c.doc).map(([id, c]) => ({ id, ...c.doc }))); subs.add(f); f(); return () => subs.delete(f); },
    watchMsgs(id, cb) { const f = () => cb(chats[id]?.msgs.slice() || []); subs.add(f); f(); return () => subs.delete(f); },
    reply(id, text, t) { chats[id].msgs.push({ id: 'm' + (++n), role: 'ai', text, at: Date.now(), t }); chats[id].doc.unread = false; chats[id].doc.lastText = ('🤖 ' + text).slice(0, 160); fire(); return Promise.resolve(); },
    markRead(id) { if (chats[id]?.doc) chats[id].doc.unread = false; },
    sor(id, lastText) { if (chats[id]?.doc) { chats[id].doc.lastText = lastText; fire(); } },
    setOnline(v, ai) { status = { ...status, online: v, at: Date.now(), ai: !!ai || Q.has('ai'), aiAt: Date.now() }; stSubs.forEach(f => f(status)); return Promise.resolve(true); },
    setMod(m) { status = { ...status, mod: m, at: Date.now() }; stSubs.forEach(f => f(status)); return Promise.resolve(true); },
    async del(id) { delete chats[id]; fire(); }
  };
}

async function fireApi() {
  const core = await import('../../js/core.js?v=202612290005');
  if (core.notConfigured || !core.auth) throw new Error('nincs Firebase');
  const { FB, db, auth } = core;
  const ADMINS = [core.OWNER_UID, ZERO_UID];
  const u = await new Promise(res => {
    const off = FB.onAuthStateChanged(auth, async u => {
      if (u) { off(); res(u); return; }
      try { await core.signInGuest(); } catch (e) { console.warn(e); off(); res(null); }
    });
  });
  if (!u) throw new Error('nem sikerült belépni');
  let name = u.isAnonymous ? 'Vendég' : (u.displayName || 'Tag'), mod = ADMINS.includes(u.uid), beta = false;
  try {
    const s = await FB.getDoc(FB.doc(db, u.isAnonymous ? 'guests' : 'users', u.uid));
    if (s.exists()) name = s.data().name || s.data().nick || name;
    // béta tesztelő: megoszthatja a gépét (közös gépek) – az adminok is
    if (!u.isAnonymous) beta = ADMINS.includes(u.uid) || await Kozos.betaE(FB, db, s.exists() ? s.data().tags || [] : []);
    // moderátor (moderate jog): törölheti a Hydra emlékeit – a firestore.rules perm('moderate')-jével egyezik
    const role = !u.isAnonymous && s.exists() ? s.data().role || 'user' : 'user';
    if (['admin', 'szerkeszto', 'moderator'].includes(role)) mod = true;
    if (role !== 'user') { const r = await FB.getDoc(FB.doc(db, 'roles', role)).catch(() => null); if (r?.data()?.perms?.moderate) mod = true; }
  } catch (_) {}
  const est = { serverTimestamps: 'estimate' };
  const rows = snap => snap.docs.map(d => ({ id: d.id, ...d.data(est) }));
  let myDoc = null;   // a látogató saját fő dokumentuma (az értesítés eldöntéséhez)
  const msgsQ = id => FB.query(FB.collection(db, 'hydra', id, 'msgs'), FB.orderBy('at'));
  return {
    me: { uid: u.uid, name: String(name).slice(0, 40), owner: ADMINS.includes(u.uid), mod, beta, reg: !u.isAnonymous, vendeg: u.isAnonymous },
    // közös gépek (js/hydrakozos.js)
    gepek: cb => Kozos.gepekFigyel(FB, db, cb),
    kozosKer: (d, o) => Kozos.ker(FB, db, { ...d, uid: u.uid }, o),
    adoIndit: (me, gen, cb, ver) => Kozos.adoIndit(FB, db, me, gen, cb, ver),
    betaSzinkron: () => Kozos.betaSzinkron(FB, db),
    // a Hydra emlékei (js/hydramem.js)
    memWatch: cb => HM.figyel(FB, db, cb),
    memAdd: d => (u.isAnonymous ? HM.mentVendeg : HM.ment)(FB, db, { ...d, by: u.uid }),
    memKeret: () => HM.vendegKeret(FB, db, u.uid),
    memVote: (id, v) => HM.szavaz(FB, db, id, u.uid, v),
    memIr: HM.fbIro(FB, db),
    memKot: (a, b, w) => HM.kotesIr(FB, db, a, b, w, { uid: u.uid, name: api.me.name }),
    memNep: (id, v) => HM.nepIr(FB, db, id, v, { uid: u.uid, name: api.me.name }),
    memDel: id => HM.torol(FB, db, id),
    memFrissit: (id, d) => FB.updateDoc(FB.doc(db, 'hydramem', id), d),
    memFelulir: (m, text) => HM.felulir(FB, db, m, text, u.uid),
    memOsszevon: (cel, tobbi, text) => HM.osszevonAI(FB, db, cel, tobbi, text, u.uid),
    halmazWatch: cb => HM.halmazFigyel(FB, db, cb),
    // témalapok
    lapWatch: cb => HM.lapokFigyel(FB, db, cb),
    lapMent: (d, ai) => HM.lapMent(FB, db, d, u.uid, ai),
    lapDel: id => HM.lapTorol(FB, db, id),
    // 👥 adatlapok
    adatWatch: cb => ADL.figyel(FB, db, cb),
    adatMent: (id, d, ai) => ADL.ment(FB, db, id, d, u.uid, ai),
    adatDel: id => ADL.torol(FB, db, id),
    adatNevWatch: cb => ADL.nevekFigyel(FB, db, cb),
    adatNevIr: n => ADL.nevekIr(FB, db, n),
    adatokKerdeshez: (q, used) => ADL.kerdeshez(FB, db, q, used),
    lapokKerdeshez: q => HM.lapokKerdeshez(FB, db, q),
    lapokMind: () => HM.lapokMind(FB, db),
    // a moderátorok által a közös gépekre bízott témalapok (hydracfg/lapkeres: { temak: [{ nev, at }] })
    lapKeresWatch: cb => FB.onSnapshot(FB.doc(db, 'hydracfg', 'lapkeres'), s => cb(s.exists() ? s.data().temak || [] : []), () => cb([])),
    lapKeresIr: temak => FB.setDoc(FB.doc(db, 'hydracfg', 'lapkeres'), { temak: temak.slice(0, 200) }),
    halmazMent: d => HM.halmazMent(FB, db, d, u.uid),
    halmazDel: id => HM.halmazTorol(FB, db, id),
    admins: { [core.OWNER_UID]: 'Hgery', [ZERO_UID]: 'Zero' },
    async sendUser(text, t, model, name, csendben) {
      // szólunk a tulajnak, ha ez egy új „olvasatlan sorozat” eleje, vagy ha az előző üzenet óta eltelt 3 perc
      // (így egy folyamatos beszélgetés nem csipog minden sornál, de ami később jön, arról is tudsz)
      const quiet = myDoc?.lastAt ? Date.now() - ms(myDoc.lastAt) > 3 * 60e3 : true;
      // csendben: az automata (a gépen futó modell) válaszol, ilyenkor senkit nem zavarunk értesítéssel
      const notify = !csendben && !ADMINS.includes(u.uid) && (!myDoc || !myDoc.unread || myDoc.t !== t || quiet);
      const short = text.length > 120 ? text.slice(0, 117) + '…' : text;
      const commit = to => {
        const b = FB.writeBatch(db), at = FB.serverTimestamp();
        const tl = HM.tiltLista().slice(0, 20).map(x => String(x).slice(0, 60));
        b.set(FB.doc(FB.collection(db, 'hydra', u.uid, 'msgs')), { role: 'user', text, at, t, ...(tl.length ? { tilt: tl } : {}) });
        b.set(FB.doc(db, 'hydra', u.uid), { lastAt: at, lastText: text.slice(0, 160), unread: true, model, name, t });
        for (const a of to) b.set(FB.doc(FB.collection(db, 'users', a, 'notifs')),
          { type: 'hydra', text: ('💧 Hydra – ' + name + ': ' + short).slice(0, 200), link: '#/eszkozok/hydra', by: u.uid, at, read: false });
        return b.commit();
      };
      // ha valamelyik csengő-értesítést a szabályok még nem engedik, az üzenet akkor is menjen el
      try { await commit(notify ? ADMINS : []); }
      catch (e) {
        if (!notify || e.code !== 'permission-denied') throw e;
        try { await commit([core.OWNER_UID]); } catch (e2) { if (e2.code !== 'permission-denied') throw e2; await commit([]); }
      }
      // adatvédelem: a telefonos értesítésben nincs se név, se üzenetszöveg (az ntfy-téma neve a nyilvános kódban van, bárki feliratkozhatna rá)
      if (notify && NTFY_TEMA) fetch('https://ntfy.sh/' + NTFY_TEMA, { method: 'POST', body: 'Uj uzenet erkezett',
        headers: { Title: 'Hydra', Tags: 'droplet', Click: 'https://hgery08.hu/#/eszkozok/hydra' } }).catch(() => {});
    },
    watchMine(cb) {
      // csak akkor szól először, ha a fő dokumentum és az üzenetek is megjöttek
      let doc = null, list = [], gotDoc = false, gotList = false;
      const go = () => { if (gotDoc && gotList) cb(list, doc); };
      const a = FB.onSnapshot(FB.doc(db, 'hydra', u.uid), s => { doc = myDoc = s.exists() ? s.data(est) : null; gotDoc = true; go(); }, () => { gotDoc = true; go(); });
      const b = FB.onSnapshot(msgsQ(u.uid), s => { list = rows(s); gotList = true; go(); }, e => { console.warn(e); gotList = true; go(); });
      return () => { a(); b(); };
    },
    watchStatus(cb) { return FB.onSnapshot(FB.doc(db, 'meta', 'hydra'), s => cb(s.exists() ? s.data(est) : null), () => cb(null)); },
    // az AI-ok személyisége (rendszerutasítás): meta/hydraszem { ultra, csepp, neptun, at } – üres mező = a beépített alap
    watchSzem(cb) { return FB.onSnapshot(FB.doc(db, 'meta', 'hydraszem'), s => cb(s.exists() ? s.data(est) : null), () => cb(null)); },
    setSzem(d) { return FB.setDoc(FB.doc(db, 'meta', 'hydraszem'), { ultra: d.ultra, csepp: d.csepp, neptun: d.neptun, at: FB.serverTimestamp() }); },
    watchChats(cb) { return FB.onSnapshot(FB.query(FB.collection(db, 'hydra'), FB.orderBy('lastAt', 'desc'), FB.limit(100)), s => cb(rows(s)), e => toast('Hiba: ' + e.code)); },
    watchMsgs(id, cb) { return FB.onSnapshot(msgsQ(id), s => cb(rows(s)), () => {}); },
    async getMsgs(id) { return rows(await FB.getDocs(msgsQ(id))); },
    async reply(id, text, t) {
      await FB.addDoc(FB.collection(db, 'hydra', id, 'msgs'), { role: 'ai', text, at: FB.serverTimestamp(), t, by: u.uid });
      await FB.updateDoc(FB.doc(db, 'hydra', id), { unread: false, lastText: ('🤖 ' + text).slice(0, 160) });
    },
    markRead(id) { FB.updateDoc(FB.doc(db, 'hydra', id), { unread: false }).catch(() => {}); },
    // sorban állás jelzése a látogatónak: a fő dokumentum lastText mezőjének elejére kerül a hely (⏳2 …)
    sor(id, lastText) { FB.updateDoc(FB.doc(db, 'hydra', id), { lastText }).catch(() => {}); },
    // Jelenlét (szívverés), összefésülve: a modellt futtató lap (ai) az ai/aiAt mezőt is írja, a többi lap nem nyúl hozzá,
    // így a tulaj és Zero lapja nem írja felül egymást. aiVolt: ez a lap eddig futtatta a modellt → most ai: false.
    // Visszatérés: true, ha az új szabály már közzé van téve; false, ha csak a régi formában ment el.
    async setOnline(v, ai, aiVolt) {
      const ref = FB.doc(db, 'meta', 'hydra'), at = FB.serverTimestamp();
      const d = { online: v, at };
      if (ai) { d.ai = true; d.aiAt = at; } else if (aiVolt) d.ai = false;
      try { await FB.setDoc(ref, d, { merge: true }); return true; }
      catch (e) {
        if (e.code !== 'permission-denied') { console.warn(e); return true; }
        // a régi szabály (online, at, ai) – a látogató ilyenkor az „at” mezőből látja, él-e a modell
        await FB.setDoc(ref, ai ? { online: v, at, ai: true } : { online: v, at }).catch(e2 => console.warn(e2));
        return false;
      }
    },
    // az AI menü főkapcsolója: 'ember' | 'ai'
    async setMod(m) {
      try { await FB.setDoc(FB.doc(db, 'meta', 'hydra'), { online: true, at: FB.serverTimestamp(), mod: m }, { merge: true }); return true; }
      catch (e) { if (e.code !== 'permission-denied') throw e; return false; }
    },
    // Neptun: a közösségi cset kérései (aiq) – a vezérlőpult a modellel válaszol, a kérdező küldi el a szobába
    watchAiq(cb) { return FB.onSnapshot(FB.query(FB.collection(db, 'aiq'), FB.where('st', '==', 'var')), s => cb(rows(s)), e => console.warn('aiq', e)); },
    aiqDone(id, d) { return FB.updateDoc(FB.doc(db, 'aiq', id), { ...d, doneAt: FB.serverTimestamp() }); },
    // a Csepp tartaléka: ha itt nem fut a modell, de Zero gépe ébren van, a vezérlőpult (Ultra) válaszol
    async aiqKer(q, ctx) {
      const ref = await FB.addDoc(FB.collection(db, 'aiq'), { uid: u.uid, ai: 'neptun', kind: 'lap', room: '-', rn: 'Hydra', nev: 'Látogató', q: q.slice(0, 2000), qid: '-', ctx, depth: 0, st: 'var', at: FB.serverTimestamp(), posted: false });
      const d = await new Promise(res => { const t = setTimeout(() => { off(); res(null); }, 5 * 60e3), off = FB.onSnapshot(ref, s => { const x = s.data(); if (x && x.st !== 'var') { clearTimeout(t); off(); res(x); } }, () => { clearTimeout(t); off(); res(null); }); });
      FB.deleteDoc(ref).catch(() => {});
      return d?.st === 'kesz' ? String(d.answer || '') : '';
    },
    async szalTorol(t) {   // a saját beszélgetés (szál) szerveren tárolt üzenetei
      const s = await FB.getDocs(FB.query(FB.collection(db, 'hydra', u.uid, 'msgs'), FB.where('t', '==', t)));
      await Promise.all(s.docs.map(d => FB.deleteDoc(d.ref)));
    },
    async del(id) {
      const s = await FB.getDocs(FB.collection(db, 'hydra', id, 'msgs'));
      await Promise.all(s.docs.map(d => FB.deleteDoc(d.ref)));
      await FB.deleteDoc(FB.doc(db, 'hydra', id));
    },
    blip: core.blip
  };
}

/* ============================================================
   LÁTOGATÓI NÉZET
   ============================================================ */
// 0: a vezérlőpult válaszol (Zero gépe vagy kézzel) · 1: a látogató böngészőjében fut (a kis modell)
const MODELS = [['Neptun', 'A legokosabb modellünk összetett feladatokhoz'], ['Hydra', 'Könnyű modell, a te eszközödön fut – mindig elérhető']];
// a Hydra két változata: 1.1 (Qwen3.5-2B) és 1.2 (Qwen3.5-4B) – a menüben külön sor (data-i 1 és 3)
const V12_SOR = () => ['Hydra 1.2', Csepp.mobil() ? 'Okosabb (4B) – telefonon közös gépen keresztül' : !Csepp.v12Gpu() ? 'Okosabb (4B) – ezen a gépen nincs hozzá videókártya, közös gépen keresztül' : Csepp.v12Lassu() ? 'Okosabb (4B) – ezen a gépen túl lassú volt; újra kiválasztva újrapróbálja' : 'Okosabb (4B), jobb magyar – erősebb gép kell, kb. 2,8 GB'];
// Harmat: a Hydra régi verziója (Csepp.REGI_MODELL) – a Hydra helyett választható, a te eszközödön fut
const REGI_SOR = ['Harmat', 'A Hydra régi verziója – kisebb, régebbi modell, érezhetően gyengébb: gyakran félreérti vagy visszamondja a kérdést'];
const store = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };
const THOUGHTS = ['Gondolkodik…', 'Víznyomás felépítése…', 'Neurális csővezetékek átöblítése…', 'Szórófejek kalibrálása…', 'Adatfolyam szűrése…', 'Válasz lecsepegtetése…', 'Még egy csepp türelem…', 'Ez egy mély vizű kérdés…'];
const CHIPS = ['💧 Mennyit locsoljak ma?', '✍️ Írj egy verset a szórófejekről', '💡 Magyarázd el a PLC-t egyszerűen', '🌊 Mondj egy vizes érdekességet'];
let model = store.get('hgws_hydra_modell') === '1' ? 1 : 0;
const thread = $('#thread'), scrollEl = $('#scroll'), input = $('#input'), sendBtn = $('#send');

const modelNev = () => model === 1 ? (Csepp.regi() ? REGI_SOR[0] : 'Hydra ' + Csepp.hydraValasztott()) : MODELS[model][0];
function drawMenu() {
  const r = Csepp.regi(), v = Csepp.hydraValasztott(), h = model === 1 && !r, l = [[0, MODELS[0][0], MODELS[0][1], model === 0], [1, 'Hydra 1.1', MODELS[1][1], h && v === '1.1'], [3, ...V12_SOR(), h && v === '1.2'], [2, REGI_SOR[0] + '<span class="regi">régi</span>', REGI_SOR[1], model === 1 && r]];
  $('#menu').innerHTML = l.map(([i, n, s, on]) => `<button data-i="${i}"><b>${n}${on ? '<span class="chk">✓</span>' : ''}</b><span>${s}</span></button>`).join('') + '<button data-tar class="tarbtn"><b>📦 Modellek és futtatás</b></button>';
}
async function setModel(i) {
  const r = i === 2, v = i === 3 ? '1.2' : i === 1 ? '1.1' : null; if (i >= 2) i = 1;
  if (i === 1 && r !== Csepp.regi()) { await Csepp.regiValt(r); await kisLeall(); }
  if (v === '1.2' && Csepp.v12Lassu() && Csepp.v12Gpu()) { Csepp.v12Ujra(); await kisLeall(); }
  if (v && v !== Csepp.hydraValasztott()) { const elotte = Csepp.v12(); await Csepp.verAllit(v); if (Csepp.v12() !== elotte) await kisLeall(); gepRajz(); }
  model = i; store.set('hgws_hydra_modell', String(i)); $('#modelName').textContent = modelNev();
}
$('#modelName').textContent = modelNev();
$('#modelBtn').onclick = e => { e.stopPropagation(); drawMenu(); $('#menu').classList.toggle('open'); };
$('#menu').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-tar')) { $('#menu').classList.remove('open'); return tarNyit(); } setModel(+b.dataset.i); $('#menu').classList.remove('open'); input.focus(); };
document.addEventListener('click', () => $('#menu').classList.remove('open'));
/* 📦 letöltött modellek: méret, kézi törlés (kétlépcsős, felugró ablak nélkül) */
const mb = b => b >= 1e9 ? (b / 1e9).toFixed(2).replace('.', ',') + ' GB' : Math.round(b / 1e6) + ' MB';
/* 📁 tárhely: a böngésző tára (alapból) vagy egy választott mappa (Chrome / Edge, gépen) */
async function mappaRajz() {
  const s = $('#mappaSav'); s.hidden = !Csepp.mappaTamogatott(); if (s.hidden) return;
  const a = await Csepp.mappaAllapot();
  $('#mappaMost').textContent = a.van ? `📁 ${a.nev}${a.engedely === 'granted' ? '' : ' · engedély kell'}` : 'a böngésző tárában';
  $('#mappaGomb').innerHTML = (a.van && a.engedely !== 'granted' ? '<button class="pill" data-m="eng">🔓 Engedélyezés</button>' : '') + `<button class="pill" data-m="val">${a.van ? '📁 Másik mappa' : '📁 Mappa választása'}</button>` + (a.van ? '<button class="pill" data-m="ki">Vissza a böngészőbe</button>' : '');
}
$('#mappaGomb').onclick = async e => {
  const b = e.target.closest('[data-m]'); if (!b) return;
  if (busyLocal) return toast('Várd meg, amíg befejezi a választ');
  try {
    if (b.dataset.m === 'val') { await kisLeall(); const n = await Csepp.mappaValaszt(); toast(`📁 A modellek ide kerülnek: ${n}`); }
    else if (b.dataset.m === 'eng') { if (!(await Csepp.mappaEngedely())) toast('Nem kaptam engedélyt a mappához'); }
    else { await kisLeall(); await Csepp.mappaKi(); toast('A modellek újra a böngésző tárában vannak'); }
  } catch (err) { if (err?.name !== 'AbortError') { console.warn(err); toast('Nem sikerült: ' + String(err?.message || err).slice(0, 60)); } }
  mappaRajz(); tarRajz();
};
async function tarRajz() {
  mappaRajz();
  const el = $('#tarList'); el.innerHTML = '<p class="tarures">Betöltöm…</p>';
  let l = []; try { l = await Csepp.letoltottek(); } catch (e) { console.warn(e); el.innerHTML = '<p class="tarures">Most nem érem el a böngésző tárát.</p>'; return; }
  let est = null; try { est = await navigator.storage?.estimate?.(); } catch (_) {}
  $('#tarOssz').textContent = (l.length ? mb(l.reduce((s, x) => s + x.size, 0)) : '') + (est?.quota ? ` · szabad hely: ${mb(Math.max(0, est.quota - est.usage))}` : '');
  el.innerHTML = l.length ? l.map(x => `<div class="tarsor"><div><b>${esc(x.nev)}</b><span>${esc(x.modell)}${x.modell ? ' · ' : ''}${mb(x.size)}${x.kesz ? '' : ' · félbemaradt letöltés'}</span></div><button class="pill" data-del="${esc(x.name)}">🗑 Törlés</button></div>`).join('')
    : '<p class="tarures">Nincs letöltött modell.</p>';
  // kézi letöltés: ami még nincs a tárban
  const van = new Set(l.filter(x => x.kesz).map(x => x.nev.replace(/ 📁$/, '')));
  const hianyzik = Csepp.LETOLTHETO().filter(([, , nev]) => !van.has(nev) && !(nev === 'Harmat' && van.has('Harmat (telefonos)')));
  if (hianyzik.length) el.innerHTML += `<h4 class="tarcim">Letölthető</h4>` + hianyzik.map(([k, M, nev]) => `<div class="tarsor"><div><b>${esc(nev)}</b><span>${esc(M.nev)} · kb. ${mb(M.mb * 1048576)}</span></div>${letoltes[k] != null ? `<span class="tarprog" data-p="${k}">${Math.round(letoltes[k] * 100)}%</span>` : `<button class="pill" data-le="${k}">⬇ Letöltés</button>`}</div>`).join('');
  await hangTarRajz(el);
}
const letoltes = {}, HANGTAR = 'hgws-hydra-hang';
/* a letöltött hangok is itt törölhetők */
async function hangTarRajz(el) {
  try { if (!await caches.has(HANGTAR)) return; const l = (await (await caches.open(HANGTAR)).keys()).map(r => r.url); if (l.length) el.insertAdjacentHTML('beforeend', `<div class="tarsor"><div><b>🔊 Hydra hangja</b><span>${l.length} hang · kb. ${l.length * 63} MB</span></div><button class="pill" data-hangdel>🗑 Törlés</button></div>`); } catch (_) {}
}
const tarProgRajz = () => { for (const s of document.querySelectorAll('#tarList [data-p]')) s.textContent = Math.round((letoltes[s.dataset.p] || 0) * 100) + '%'; };
function eszkozRajz() {
  const e = Csepp.eszkoz(); for (const b of $('#eszkozSav').querySelectorAll('[data-e]')) b.classList.toggle('on', b.dataset.e === e);
  const kg = masGepek().length;
  $('#eszkozMost').textContent = e === 'kozos' ? (kg ? `${kg} közös gép online` : 'most nincs online közös gép – helyben fut') : kisPeldany && Csepp.hol() ? `most ${Csepp.hol()} fut` : '';
}
$('#eszkozSav').onclick = async e => {
  const b = e.target.closest('[data-e]'); if (!b) return;   // a már kiválasztottra kattintva is: újraindul a legjobb beállítással (a korábbi visszalépések törlődnek)
  if (busyLocal) return toast('Várd meg, amíg befejezi a választ');
  await kisLeall(); await Csepp.eszkozAllit(b.dataset.e); eszkozRajz();
  toast({ auto: 'Futtatás: automatikus', gpu: 'Futtatás: csak videókártyán', cpu: 'Futtatás: csak processzoron', kozos: 'Futtatás: közös gépen, ha van' }[b.dataset.e] + (b.dataset.e === 'kozos' ? '' : ' – a következő válasznál töltődik be'));
};
/* kontextus (munkamemória) kézzel: Auto, vagy egy rögzített legkisebb méret – nagyobb = hosszabb előzmény / több emlék fér bele, de több memória */
const kMeret = n => n >= 1024 ? (n / 1024) + 'k' : String(n);
async function ctxRajz() {
  const s = $('#ctxSav'), k = Csepp.ctxKezi(), most = $('#ctxMost');
  for (const b of [...s.querySelectorAll('button')]) b.remove();
  most.insertAdjacentHTML('beforebegin', [['0', 'Auto'], ...Csepp.ctxOpciok().map(n => [String(n), kMeret(n)])].map(([v, t]) => `<button data-c="${v}" class="${+v === k ? 'on' : ''}">${t}</button>`).join(''));
  let fut = 0; try { if (kisPeldany) fut = await Csepp.kontextus(kisPeldany); } catch (_) {}
  most.textContent = fut ? `most ${kMeret(fut)}` + (k && fut < k ? ' · a gép ennyit bírt' : '') : `következő betöltés: ${kMeret(Csepp.ctxCel())}`;
}
$('#ctxSav').onclick = async e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  if (busyLocal) return toast('Várd meg, amíg befejezi a választ');
  await kisLeall(); await Csepp.ctxKeziAllit(+b.dataset.c); ctxRajz();
  toast(+b.dataset.c ? `Kontextus: ${kMeret(+b.dataset.c)} – a következő válasznál töltődik be` : 'Kontextus: automatikus');
};
$('#szalSav')?.addEventListener('click', e => {
  const b = e.target.closest('[data-s]'); if (!b || (b.dataset.s === '1') === szalBe()) return;
  if (busyLocal) return toast('Várd meg, amíg befejezi a választ');
  store.set('hgws_hydra_szal', b.dataset.s === '1' ? '1' : '0'); try { sessionStorage.removeItem('hgws_coi_ujra'); } catch (_) {}
  toast('Újratöltöm az oldalt…'); setTimeout(() => location.reload(), 400);
});
function tarNyit() { $('#tar').hidden = false; eszkozRajz(); ctxRajz(); szalRajz(); tarRajz(); }
$('#tarBezar').onclick = () => { $('#tar').hidden = true; };
$('#tar').addEventListener('click', e => { if (e.target.id === 'tar') $('#tar').hidden = true; });
$('#tarList').onclick = async e => {
  if (e.target.closest('[data-hangdel]')) { Hang.allj(); await caches.delete(HANGTAR).catch(() => {}); toast('A hang törölve'); return tarRajz(); }
  const le = e.target.closest('[data-le]');
  if (le) {
    const k = le.dataset.le; if (letoltes[k] != null) return;
    letoltes[k] = 0; tarRajz(); let ut = 0;
    try { await Csepp.modellLetolt(k, f => { letoltes[k] = f; if (Date.now() - ut > 400 && !$('#tar').hidden) { ut = Date.now(); tarProgRajz(); } }); toast('⬇ Letöltve'); }
    catch (err) { console.warn('letöltés:', err); toast('Nem sikerült letölteni: ' + String(err?.message || err).slice(0, 60)); }
    delete letoltes[k]; if (!$('#tar').hidden) tarRajz(); return;
  }
  const b = e.target.closest('[data-del]'); if (!b) return;
  if (busyLocal) return toast('Várd meg, amíg befejezi a választ');
  if (!b.classList.contains('bad')) { b.classList.add('bad'); b.textContent = 'Biztos?'; return; }
  b.disabled = true; b.textContent = 'Törlöm…';
  try { await kisLeall(); await Csepp.modellTorol(b.dataset.del); toast('Modell törölve'); } catch (e) { console.warn(e); toast('Nem sikerült törölni'); }
  tarRajz();
};
$('#fileBtn').onclick = () => toast('A fájlfeltöltés a Hydra Pro csomag része ✨');
/* Mély gondolkodás kapcsoló (a böngésző megjegyzi – a közösségi csetben is ez érvényes) */
const melyRajz = () => {
  const b = $('#melyBtn'), on = HM.mely(), B = HM.melyBeall(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  $('#melyPar').hidden = !on; $('#melyN').value = B.atnez; $('#melyMin').value = B.min;
};
$('#melyN').onchange = e => { HM.melyBeallit(HM.MELY_N, e.target.value); melyRajz(); };
$('#melyMin').onchange = e => { HM.melyBeallit(HM.MELY_MIN, e.target.value); melyRajz(); };
$('#melyBtn').onclick = () => { store.set(HM.MELY, HM.mely() ? '0' : '1'); melyRajz(); };
/* 📏 Dupla hossz: kétszeres válaszkeret (nagyobb kontextus → a modell a következő válasznál újratöltődik) */
const jegyezRajz = () => { const b = $('#jegyezBtn'), on = HM.jegyez(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
$('#jegyezBtn').onclick = () => { HM.jegyezAllit(!HM.jegyez()); jegyezRajz(); input.focus(); };
jegyezRajz();
/* 🎲 Képzelet: kitaláláskor (kevés emlék, vagy „spekulálj / találj ki”) milyen hosszú legyen a kitalált rész – koppintásra rövid → közepes → hosszú → nagyon hosszú */
const kepzRajz = () => { const b = $('#kepzBtn'), i = Csepp.kepzelet(); b.lastChild.textContent = '🎲 Képzelet: ' + Csepp.KEPZ_SZINT[i].nev; b.classList.toggle('on', i > 0); b.setAttribute('aria-pressed', i > 0); };
$('#kepzBtn').onclick = () => { const i = (Csepp.kepzelet() + 1) % Csepp.KEPZ_SZINT.length; Csepp.kepzeletAllit(i); kepzRajz(); toast(`🎲 Kitaláláskor kb. ${Csepp.kepzeletSzo(i)} szó`); };
kepzRajz();
/* 📏 válaszhossz: koppintásra 1× → 2× → 3× → 4× → 1× */
const duplaRajz = () => { const b = $('#duplaBtn'), s = Csepp.szorzo(); b.classList.toggle('on', s > 1); b.setAttribute('aria-pressed', s > 1); b.lastChild.textContent = s > 1 ? `📏 Hossz: ${s}×` : '📏 Hossz: normál'; };
$('#duplaBtn').onclick = async () => { if (busyLocal) return toast('Várd meg, amíg befejezi a választ'); const H = Csepp.HOSSZOK, s = H[(H.indexOf(Csepp.szorzo()) + 1) % H.length]; await Csepp.duplaAllit(s); await kisLeall(); duplaRajz(); toast(s > 1 ? `📏 ${s}× hosszú válaszok` : 'Normál válaszhossz'); };
duplaRajz();
/* Pontosítás: tiltólista – az ezeket tartalmazó emlékek kimaradnak, és a válasz sem tér ki rájuk (közös a csettel) */
const ELO_NEV = { tema: 'Témák', emlek: 'Emlékek' };
const pontRajz = () => { const n = HM.tiltLista().length, e = HM.elohiv(), b = $('#pontBtn'); b.classList.toggle('on', !!n || e !== 'auto'); b.setAttribute('aria-pressed', !$('#pontPar').hidden); $('#pontDb').textContent = [n || '', ELO_NEV[e] || ''].filter(Boolean).join(' · ');
  for (const x of $('#eloSav').querySelectorAll('[data-e]')) x.classList.toggle('on', x.dataset.e === e); };
$('#eloSav').onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; HM.elohivAllit(b.dataset.e); pontRajz(); };
$('#pontBtn').onclick = () => { const p = $('#pontPar'); p.hidden = !p.hidden; if (!p.hidden) { $('#pontKi').value = HM.tiltLista().join(', '); $('#pontKi').focus(); } pontRajz(); };
$('#pontKi').oninput = e => { HM.tiltBeallit(e.target.value); pontRajz(); };
$('#pontKi').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#pontPar').hidden = true; pontRajz(); input.focus(); } };
pontRajz();
melyRajz();

const nearBottom = () => scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight < 120;
const toBottom = () => { scrollEl.scrollTop = scrollEl.scrollHeight; };
function greeting() { const h = new Date().getHours(); return h < 10 ? 'Jó reggelt' : h < 18 ? 'Jó napot' : h < 22 ? 'Jó estét' : 'Késő van, de itt vagyok'; }
function showWelcome() {
  thread.innerHTML = `<div class="welcome" id="welcome"><div class="hero"><span class="ring"></span><span class="ring"></span><span class="ring"></span>${logo(72)}</div>
    <h1><span class="grad">Hydra</span></h1><p class="sub">${greeting()}! Miben segíthetek ma?</p><div class="chips">${CHIPS.map(c => `<button>${c}</button>`).join('')}</div></div>`;
  for (const b of thread.querySelectorAll('.chips button')) b.onclick = () => { input.value = b.textContent.replace(/^\S+\s/, ''); autosize(); input.focus(); };
}

let thinkTimer = null;
function showThinking() {
  if ($('#thinking')) return;
  const d = document.createElement('div'); d.className = 'thinking'; d.id = 'thinking';
  d.innerHTML = `<span class="tdrop"><span class="ring"></span><span class="ring"></span>${logo(24, 'bob')}</span><div class="tcol"><span class="shimmer" id="thinkText">${THOUGHTS[0]}</span><ol class="tlep" id="thinkLep"></ol></div>`;
  thread.appendChild(d); alakAll('gondol'); let k = 0;
  thinkTimer = setInterval(() => { if (kisGond?.fut && kisGond.t === cur) return; k = (k + 1) % THOUGHTS.length; const t = $('#thinkText'); if (t) t.textContent = sor > 0 ? sorSzoveg() : THOUGHTS[k]; }, 2600);
  drawSor(); gondRajz();
}
/* sorban állás: a Hydra 8 Ultra egyszerre egy kérdésen dolgozik – sor = ennyi kérdés van még a látogató előtt */
let sor = 0;
const SOR_RE = /^⏳(\d+) /;
const sorSzoveg = () => `A Hydra éppen másnak válaszol – előtted ${sor} kérdés van a sorban…`;
function drawSor() { const t = $('#thinkText'); if (t && (sor > 0 || t.textContent.startsWith('A Hydra éppen'))) t.textContent = sor > 0 ? sorSzoveg() : THOUGHTS[0]; }
let waitTimer = null;
function hideThinking() { if ($('#thinking')) { alakAll(busyLocal ? 'ir' : 'alap'); setTimeout(() => bubIv && !bubLathato() && bubLep(), 50); } $('#thinking')?.remove(); $('#connerr')?.remove(); clearInterval(thinkTimer); clearTimeout(waitTimer); }

/* „Csatlakozási hiba”: a Hydra 8 Ultra gépe (Zero helyi modellje) most nem válaszol */
function showConnErr() {
  hideThinking();
  const d = document.createElement('div'); d.className = 'connerr'; d.id = 'connerr';
  d.innerHTML = `<span class="ce">⚠️</span><div><b>Csatlakozási hiba</b><span>A ${MODELS[0][0]} most nem érhető el. Próbáld újra később, vagy válts modellt.</span>
    <button id="ceSwitch">Váltás: ${MODELS[1][0]}</button></div>`;
  thread.appendChild(d);
  d.querySelector('#ceSwitch').onclick = () => { setModel(1); toast(MODELS[1][0] + ' kiválasztva – küldd el újra a kérdésed'); input.focus(); };
}

function addUser(text) {
  Hang.allj();
  $('#welcome')?.remove();
  const d = document.createElement('div'); d.className = 'msg user';
  d.innerHTML = `<div class="bubble">${esc(text)}</div>`; thread.appendChild(d);
}
function aiEl() {
  $('#welcome')?.remove(); hideThinking();
  const d = document.createElement('div'); d.className = 'msg ai';
  d.innerHTML = `<div class="ico">${logo(24)}</div><div class="body"><details class="gond" hidden></details><div class="szov"></div></div>`; thread.appendChild(d);
  return d;
}
function aiDone(d, text) {
  const allt = /⏹ \*megállítva\*$/.test(String(text).trim()); d._szoveg = text;
  d.querySelector('.szov').innerHTML = md(text) + `<div class="actions">${allt ? '<button data-a="ujra" class="ujrainditas">▶ Újraindítás</button>' : ''}<button data-a="copy">⧉ Másolás</button><button data-a="mond" title="Felolvasás">🔊</button><button data-a="up" title="Jó válasz">👍</button><button data-a="down" title="Rossz válasz">👎</button></div>`;
  for (const b of d.querySelectorAll('.actions button')) b.onclick = () => {
    if (b.dataset.a === 'mond') { if (Hang.beszel() && Hang.cel() === b) Hang.allj(); else { Hang.ebred(); Hang.mond(text, b); } return; }
    if (b.dataset.a === 'copy') { navigator.clipboard?.writeText(text); toast('Kimásolva'); return; }
    if (b.dataset.a === 'ujra') {   // megállított válasz: a csonka válasz törlődik, és ugyanarra a kérdésre újra elindul
      if (busyLocal) return toast('Még fut egy válasz');
      const a = d._msg || [...all].reverse().find(m => m.t === cur && m.role === 'ai' && m.local && m.text === text);
      if (!a || [...all].reverse().find(m => m.t === a.t)?.id !== a.id) return toast('Csak a legutolsó választ lehet újraindítani');
      helyi = helyi.filter(m => m.id !== a.id); all = all.filter(m => m.id !== a.id); saveHelyi(); d.remove(); lastRole = 'user';
      kisUjra(a.t); return;
    }
    const volt = b.classList.contains('on');
    for (const x of d.querySelectorAll('[data-a="up"],[data-a="down"]')) x.classList.remove('on');
    if (!volt) { b.classList.add('on'); toast('Köszönjük a visszajelzést!'); }
    // a válaszban felhasznált és az abból formált emlékekre szavaz
    if (!volt && b.dataset.a === 'up' && d._msg?.kit && !d._msg.kitMent && api.me.reg) kitalaltMent(d._msg);
    const a = d._msg; if (a?.mem?.length && api.me.reg) { for (const id of a.mem) api.memVote(id, volt ? 0 : b.dataset.a === 'up' ? 1 : -1); if (!volt) HM.erosit(a.mem, b.dataset.a === 'up' ? 0.1 : -0.1); }
  };
}
/* ============================================================
   🐱 KARAKTER és 🔊 HANG – karakter.js (VRM-alak), hang.js (magyar beszéd a böngészőben)
   ============================================================ */
let ALAK = null, alakP = null, alakMost = 'alap';
const alakOn = () => store.get('hgws_hydra_alak') === '1', hangOn = () => store.get('hgws_hydra_hang') === '1';
function alakAll(a) { alakMost = a; ALAK?.allapot(a); }
/* új válasz: felolvassa (ha be van kapcsolva), és az arca a hangulathoz igazodik */
function magatolMond(d) {
  if (!d?.isConnected) return; const s = String(d._szoveg ?? '');
  if (ALAK) { if (/sajn[aá]l|bocs[aá]n|szomor[uú]|nem siker[uü]lt|😢|😔/i.test(s)) ALAK.erzes('sad', 3); else if (/😊|😄|🎉|örül|szuper|remek|szívesen|gratul|haha/i.test(s)) ALAK.erzes('happy', 3); else if (/😮|hűha|hoppá|tényleg\?|wow/i.test(s)) ALAK.erzes('surprised', 2); }
  if (hangOn() && !document.hidden && !/⏹ \*megállítva\*$/.test(s.trim())) Hang.mond(s, d.querySelector('[data-a="mond"]'));
}
Hang.figyel(e => {
  const h = $('#hangAll'); if (e.tolt != null) h.textContent = e.tolt >= .985 ? 'indul…' : `letöltés: ${Math.round(e.tolt * 100)}%`; if (e.kesz) h.textContent = ''; if (e.hiba) { h.textContent = 'nem elérhető'; toast('A hangot most nem sikerült betölteni'); }
  const t = $('#alakTolt'); if (ALAK) { t.hidden = e.tolt == null; if (e.tolt != null) t.textContent = `🔊 ${Math.round(e.tolt * 100)}%`; }
  if (e.keszul && e.cel) e.cel.textContent = '⏳'; if (e.indul) { Diktal.allj(); alakAll('beszel'); if (e.cel) e.cel.textContent = '⏹'; } if (e.mondat) ALAK?.mondat(e.mondat); if (e.vege) { if (e.cel) e.cel.textContent = '🔊'; if (alakMost === 'beszel') alakAll('alap'); }
});
/* 💭 gondolatbuborék a feje fölött: a gondolatmenet lépései és a közben átnézett emlékek váltakozva.
   Csak a már helyben lévő gondolatmenetből dolgozik – az adatbázisból nem olvas és nem ír. */
let bubIv = 0, bubG = null, bubI = 0, bubTxt = '', bubKor = 0;
const bubSzep = s => { s = String(s).replace(/^[·↳\s]+/, '').replace(/\s*\(alig használt\)$/, '').trim(); return s.length > 95 ? s.slice(0, 93).trimEnd() + '…' : s; };
const bubLathato = () => { const g = kisGond; return !!ALAK && !document.hidden && !Hang.beszel() && (!!$('#thinking') || (!!g?.fut && g.t === cur && !/írom|írok/i.test(g.aktiv?.txt || ''))); };
function bubRajz(t) {
  const el = $('#alakGond'); if (!t) { el.classList.remove('be'); bubTxt = ''; return; }
  const h = ALAK.fejHely(), H = $('#alak').clientHeight, W = $('#alak').clientWidth, sz = el.offsetWidth || 160;
  el.style.bottom = Math.round(H * (1 - Math.max(0, h.y)) + 34) + 'px'; el.style.setProperty('--gx', Math.max(18, Math.min(sz - 30, W * (1 - h.x) - 8)) + 'px');
  if (t === bubTxt) return; const volt = el.classList.contains('be'); bubTxt = t; const ir = () => { el.firstElementChild.textContent = t; el.classList.remove('valt'); };
  if (volt) { el.classList.add('valt'); setTimeout(ir, 160); } else ir(); el.classList.add('be');
}
function bubLep() {
  if (!bubLathato()) { clearInterval(bubIv); bubIv = 0; return bubRajz(''); }
  const g = kisGond?.t === cur ? kisGond : null, l = g?.lista || []; if (g !== bubG) { bubG = g; bubI = 0; bubKor = 0; }
  if (l.length - bubI > 5) bubI = l.length - 5;   // ha gyorsan haladt, nem marad le: csak az utolsó néhányat mutatja
  const akt = g?.aktiv ? Csepp.lepSzoveg(g.aktiv) : ''; let t = '';
  while (bubI < l.length && !t) { const x = l[bubI++]; if (x.a !== 'fut' && !/^…/.test(x.txt)) t = bubSzep(x.txt); }
  if (!t) {   // nincs új: a mostani lépés, közben az átnézett emlékek és a kérdés
    const em = l.filter(x => x.a === 'info' && !/^(…|Kihagyva|Témalap|Adatlap)/.test(x.txt)).slice(-8).map(x => bubSzep(x.txt)), q = [...all].reverse().find(m => m.t === cur && m.role === 'user')?.text, V = em.length ? em : q ? [`„${bubSzep(q)}”`] : [];
    t = bubKor % 2 && V.length ? V[(bubKor >> 1) % V.length] : akt || $('#thinkText')?.textContent || 'Hmm…'; bubKor++;
  }
  bubRajz(t);
}
function bubIndit() { if (!bubIv && bubLathato()) { bubLep(); bubIv = setInterval(bubLep, 1900); } }
/* felszálló jel a feje mellől (z, ♪, 💙…) */
function alakJel(c) {
  if (!ALAK || document.hidden) return; const h = ALAK.fejHely(), s = document.createElement('span'); s.className = 'sziv jel'; s.textContent = c; s.style.cssText = `left:${(h.x * 100 + 13 + Math.random() * 8).toFixed(1)}%;top:${(h.y * 100 + 7).toFixed(1)}%;--dx:${Math.round(8 + Math.random() * 26)}px`; s.onanimationend = () => s.remove(); $('#alak').appendChild(s);
}
async function alakAllit(koszon) {
  const on = alakOn(), el = $('#alak'); el.hidden = !on; el.parentElement.classList.toggle('alakon', on);
  if (!on) { const a = ALAK; ALAK = null; alakP = null; bubRajz(''); if (a) { a.leall(); $('#alakCv').replaceWith(Object.assign(document.createElement('canvas'), { id: 'alakCv' })); } return; }
  if (alakP) return; const t = $('#alakTolt'); t.hidden = false; t.textContent = '🐱 …';
  const p = alakP = Alak.indit($('#alakCv'), { ruha: store.get('hgws_hydra_ruha') || 'garma', tav: store.get('hgws_hydra_tav') || 'fel', jel: alakJel, prog: x => { t.textContent = `🐱 ${Math.round(x * 100)}%`; } });
  try { const a = await p; if (alakP !== p) return a.leall(); ALAK = a; a.szaj(Hang.szaj); a.allapot(alakMost); t.hidden = true; bubIndit(); if (koszon) a.mozdul('koszon'); }
  catch (e) { if (alakP !== p) return; alakP = null; console.warn('karakter:', e); t.hidden = false; t.textContent = 'Nem sikerült betölteni'; }
}
function alakMenuRajz() {
  const g = (s, on) => { const b = $(s); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }; g('#alakKi', alakOn()); g('#hangKi', hangOn()); $('#alakBtn').classList.toggle('on', alakOn() || hangOn());
  const r = store.get('hgws_hydra_ruha') || 'garma', tv = store.get('hgws_hydra_tav') || 'fel';
  $('#alakRuha').innerHTML = Alak.RUHAK.map(([k, n]) => `<button data-r="${k}" class="${k === r ? 'on' : ''}">${n}</button>`).join(''); for (const b of $('#alakTav').children) b.classList.toggle('on', b.dataset.t === tv);
  $('#alakMozd').innerHTML = Alak.mozdulatok(r).map(([k, n]) => `<button data-g="${k}">${n}</button>`).join('');
  $('#hangNev').innerHTML = Hang.HANGOK.map(([k, n]) => `<button data-n="${k}" class="${k === Hang.beall.nev ? 'on' : ''}">${n}</button>`).join(''); csuszkaRajz();
}
const CSUSZKA = [['#hTempo', 'tempo', v => v.toFixed(2).replace('.', ',') + '×'], ['#hMagas', 'magas', v => Math.round(v * 100) + '%'], ['#hSzin', 'szin', v => v ? (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 10) : '0'], ['#hEro', 'ero', v => Math.round(v * 100) + '%']];
function csuszkaRajz() { for (const [id, k, f] of CSUSZKA) { const s = $(id); s.value = Hang.beall[k]; s.nextElementSibling.textContent = f(Hang.beall[k]); } }
const probaMond = () => { Hang.ebred(); Hang.mond('Szia! Hydra vagyok, a Garma katonája. Miben segíthetek?'); };
$('#alakBtn').onclick = e => { e.stopPropagation(); const m = $('#alakMenu'); m.hidden = !m.hidden; $('#alakBtn').setAttribute('aria-expanded', !m.hidden); alakMenuRajz(); };
$('#alakMenu').onclick = async e => {
  e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'alakKi') { store.set('hgws_hydra_alak', alakOn() ? '0' : '1'); alakAllit(true); }
  else if (b.id === 'hangKi') { const be = !hangOn(); store.set('hgws_hydra_hang', be ? '1' : '0'); if (be) { Hang.ebred(); Hang.elotolt(); } else Hang.allj(); }
  else if (b.dataset.r) { store.set('hgws_hydra_ruha', b.dataset.r); alakMenuRajz(); try { await ALAK?.ruha(b.dataset.r); } catch (err) { console.warn(err); toast('A ruhát most nem sikerült betölteni'); } return; }
  else if (b.dataset.t) { store.set('hgws_hydra_tav', b.dataset.t); ALAK?.tav(b.dataset.t); }
  else if (b.dataset.g) { if (!alakOn()) { store.set('hgws_hydra_alak', '1'); await alakAllit(); } ALAK?.mozdul(b.dataset.g); if (innerWidth < 821) $('#alakMenu').hidden = true; }
  else if (b.dataset.n) { Hang.allit('nev', b.dataset.n); probaMond(); }
  else if (b.id === 'hangAlap') { for (const [k, v] of Object.entries(Hang.ALAP)) Hang.allit(k, v); if (!Hang.ujra()) probaMond(); }
  else if (b.id === 'hangProba') { if (Hang.beszel()) Hang.allj(); else probaMond(); }
  alakMenuRajz();
};
/* húzás közben a hangszín és a hangerő azonnal hat; elengedéskor a tempó / magasság is: újrakezdi a mostani mondatot, vagy ha csend van, mond egy próbát */
for (const [id, k] of CSUSZKA) { $(id).oninput = e => { Hang.allit(k, +e.target.value); csuszkaRajz(); }; $(id).onchange = () => { Hang.ebred(); if (!Hang.beszel()) probaMond(); else if (k === 'tempo' || k === 'magas') Hang.ujra(); }; }
document.addEventListener('click', () => { $('#alakMenu').hidden = true; $('#alakBtn').setAttribute('aria-expanded', 'false'); });
document.addEventListener('pointerdown', () => { if (hangOn()) Hang.ebred(); }, { once: true });
/* 👉 bökdösés: helyenként más reakció; háromtól morcos, öttől megsértődik – simogatással kiengesztelhető */
const BOK = {
  fej: ['Bök!', 'Hé, az az orrom!', 'Mi az? Van valami az arcomon?'], ful: ['Nyá! A fülem!', 'Hihi, csikis a fülem!', 'Azzal hallgatlak ám!'], farok: ['NYÁ! A farkam!', 'A farkamat ne!', 'Nem játék a farkam!'],
  sapka: { garma: ['Kopp-kopp! Ez páncélozott.', 'Vigyázz a tüskével!', 'A sisak szolgálati tulajdon!'], disz: ['Hé, a sapkám!', 'Lecsúszik a tányérsapkám!'], unnep: ['Az a mikulássapkám!', 'Ho-ho-hóha!'], locsolo: ['Ne nyomd be a kalapom!', 'Hé, ez szalmából van!'] },
  test: ['Hé!', 'Igen? Hallgatlak!', 'Jelen!', 'Mi járatban?'], katona: ['Állj! Ki vagy?', 'Jelentkezem!', 'Hé! Szolgálatban vagyok!'],
  morcos: ['Na! Elég legyen!', 'Ne bökdöss!', 'Grrr…', 'Mondom, hogy ne!', 'Grrr…'], dacos: ['Hmpf!', 'Hmpf!', 'Hsssz!', 'Most megsértődtem.', 'Nem szólok hozzád!', 'Ezt még visszakapod!'], bekul: ['Na jó… megbocsátok.', 'Hmm… így már jó.', 'Oké, béke. Prrr…'],
};
const BOKHANG = { 'Hmpf!': 'hmpf', 'Grrr…': 'grrr', 'Hsssz!': 'fujas' };   // ezekhez hangeffekt szól, nem a felolvasó
let szoT = 0, bokUt = '';
function szolRovid(s) {
  if (!ALAK || $('#thinking')) return; const el = $('#alakSzo'), h = ALAK.fejHely(), a = $('#alak'), W = a.clientWidth; el.textContent = s; const sz = el.offsetWidth;
  el.style.bottom = Math.round(a.clientHeight * (1 - Math.max(0, h.y)) + 14) + 'px'; el.style.setProperty('--gx', Math.max(14, Math.min(sz - 28, W * (1 - h.x) - 14)) + 'px'); el.classList.remove('be'); void el.offsetWidth; el.classList.add('be');
  clearTimeout(szoT); szoT = setTimeout(() => el.classList.remove('be'), 1900); if (BOKHANG[s]) { if (Hang.beszel() && !busyLocal) Hang.allj(); Hang.hatas(BOKHANG[s]); } else if (hangOn() && !Hang.beszel() && !busyLocal) Hang.mond(s.replace(/\s*\p{L}?rrr…/gu, ''));
}
function bokdos(x, y) {
  const b = ALAK?.bok(x, y); if (!b) return; try { navigator.vibrate?.(12); } catch (_) {}
  const r = store.get('hgws_hydra_ruha') || 'garma'; if (b.n > 5 && b.n % 2) return;   // sorozatnál nem minden bökésre szól
  let l = b.n >= 5 ? BOK.dacos : b.n >= 3 ? BOK.morcos : b.zona === 'sapka' ? BOK.sapka[r] || BOK.fej : b.zona === 'test' && (r === 'garma' || r === 'disz') ? BOK.katona.concat(BOK.test) : BOK[b.zona];
  if (l.length > 1) l = l.filter(s => s !== bokUt); szolRovid(bokUt = l[Math.floor(Math.random() * l.length)]);
}
/* koppintás: megböki · a fején húzva: simogatás */
{ const el = $('#alak'); let le = null, simi = false, ut = 0, vegeT = 0, szivN = 0, bekul = false;
  const hely = e => { const b = el.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height, W: b.width }; };
  const veg = () => { le = null; el.classList.remove('simi'); clearTimeout(vegeT); if (simi) vegeT = setTimeout(() => Hang.dorombol(false), 900); };
  el.addEventListener('pointerdown', e => { if (!ALAK) return; const h = hely(e); simi = false; ut = 0; le = { x: e.clientX, y: e.clientY, fej: ALAK.fejen(h.x, h.y) }; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
  el.addEventListener('pointermove', e => {
    if (!ALAK) return; const h = hely(e), f = ALAK.fejen(h.x, h.y); if (!le) return el.classList.toggle('fejen', f); if (!le.fej && !f) return;
    const d = Math.hypot(e.clientX - le.x, e.clientY - le.y); if (d < 2) return; le.x = e.clientX; le.y = e.clientY; if (!f) return; le.fej = true; ut += d; if (ut < 9) return;
    if (!simi) { simi = true; el.classList.add('simi'); } if (ALAK.morcos()) bekul = true; ALAK.simogat(d / h.W * 1.1, (h.x - ALAK.fejHely().x) * 5);
    Hang.dorombol(true); clearTimeout(vegeT); vegeT = setTimeout(() => Hang.dorombol(false), 1500);
    if (ut > 70) { ut = 10; const s = document.createElement('span'); const pr = ++szivN % 3 === 1; s.className = 'sziv' + (pr ? ' prr' : ''); s.textContent = pr ? ['prrr…', 'purrr~', 'mrrr…'][Math.floor(Math.random() * 3)] : ['💙', '💗', '✨'][Math.floor(Math.random() * 3)]; s.style.cssText = `left:${(h.x * 100 + Math.random() * 16 - 8).toFixed(1)}%;top:${Math.max(4, h.y * 100 - 6).toFixed(1)}%;--dx:${Math.round(Math.random() * 50 - 25)}px`; s.onanimationend = () => s.remove(); el.appendChild(s); }
  });
  el.addEventListener('pointerup', () => { const kop = le && !simi && ut < 9; if (simi && ALAK?.simogatva() > 1) { ALAK.erzes('happy', 1.6); if (bekul) szolRovid(BOK.bekul[Math.floor(Math.random() * 3)]); bekul = false; } const p = le; veg(); if (kop && ALAK) { const b = el.getBoundingClientRect(); bokdos((p.x - b.left) / b.width, (p.y - b.top) / b.height); } });
  el.addEventListener('pointercancel', veg); }
/* telefonon a beviteli doboz fölött áll */
if (typeof ResizeObserver === 'function') new ResizeObserver(() => $('#alak').parentElement.style.setProperty('--akalj', ($('.composer-wrap').offsetHeight || 150) + 'px')).observe($('.composer-wrap'));
setTimeout(alakAllit, 300); alakMenuRajz();
/* 👍 egy kitalált válaszra: a lényegéből emlék lesz (onnantól mindenkinek ez a „hivatalos” lore) */
async function kitalaltMent(a) {
  a.kitMent = true; saveHelyi();
  const q = (() => { const i = all.indexOf(a); for (let j = i - 1; j >= 0; j--) if (all[j].t === a.t && all[j].role === 'user') return all[j].text; return ''; })();
  try {
    const l = await memek(); const nyers = await Csepp.emlekKivon(api.me.name, q, a.text, kisPeldany || await loadKis(), { uj: true });
    const lista = HM.emlekMondatok(nyers, 2); if (!lista.length) return toast('Nem találtam belőle megjegyezni valót');
    for (const text of lista) if (!HM.vanMar(l, text)) await api.memAdd({ text, nev: api.me.name, src: 'kitalalt', ai: 'hydra', hol: 'hydra', k: HM.kezdoKotesek(l, text, []) });
    toast('🧠 Megjegyeztem – ez lett a hivatalos változat');
  } catch (e) { console.warn('kitalált → emlék:', e); a.kitMent = false; toast('Nem sikerült megjegyezni'); }
}
const withCursor = text => md(text).replace(/(<\/p>)?$/, '<span class="cursor"></span>$1');
function addAI(text, stream) {
  const d = aiEl(), body = d.querySelector('.szov');
  const finish = () => aiDone(d, text);
  if (!stream) { finish(); return Promise.resolve(); }
  return new Promise(res => {
    let i = 0;
    const tick = () => {
      const stick = nearBottom();
      i = Math.min(text.length, i + 2 + Math.floor(Math.random() * 4));
      body.innerHTML = withCursor(text.slice(0, i));
      if (stick) toBottom();
      if (i < text.length) setTimeout(tick, 14 + Math.random() * 30); else { finish(); if (stick) toBottom(); magatolMond(d); res(); }
    };
    setTimeout(tick, 250);
  });
}

/* szálak: minden üzenet egy t sorszámú beszélgetéshez tartozik */
let all = [], seen = new Set(), cur = 0, first = true, queue = Promise.resolve(), lastRole = null;
const threadsOf = () => { const m = new Map(); for (const x of all) if (!m.has(x.t)) m.set(x.t, x); return m; };
function drawThreads() {
  const m = threadsOf(), ids = [...m.keys()].sort((a, b) => b - a);
  if (!m.has(cur)) ids.unshift(cur);
  $('#threads').innerHTML = ids.map(t => {
    const f = all.find(x => x.t === t && x.role === 'user');
    return `<div class="histsor"><button class="hist ${t === cur ? 'on' : ''}" data-t="${t}">${esc(f ? f.text.slice(0, 60) : 'Új beszélgetés')}</button>${m.has(t) ? `<button class="histdel" data-del="${t}" aria-label="Törlés">🗑</button>` : ''}</div>`;
  }).join('');
}
$('#threads').onclick = async e => {
  const d = e.target.closest('.histdel');
  if (d) {   // 🗑 → „Biztos?” → törlés (a helyi és a szerveren tárolt üzenetek is); az emlékek megmaradnak
    if (!d.classList.contains('biztos')) { document.querySelectorAll('#threads .histdel.biztos').forEach(x => { x.classList.remove('biztos'); x.textContent = '🗑'; }); d.classList.add('biztos'); d.textContent = 'Biztos?'; return; }
    const t = +d.dataset.del; if (t === cur && busyLocal) return toast('Várd meg, amíg befejezi a választ');
    d.disabled = true;
    try { if (all.some(x => x.t === t && !x.local)) await api.szalTorol(t); }
    catch (err) { console.warn(err); d.disabled = false; return toast('Nem sikerült törölni'); }
    felbeTorol(t); helyi = helyi.filter(x => x.t !== t); saveHelyi(); all = all.filter(x => x.t !== t);
    if (t === cur) { const m = threadsOf(); openThread(m.size ? Math.max(...m.keys()) : t); } else drawThreads();
    toast('Beszélgetés törölve'); return;
  }
  const b = e.target.closest('.hist'); if (b) openThread(+b.dataset.t);
};
/* mi látszik az utolsó (megválaszolatlan) kérdés alatt: gondolkodás, vagy csatlakozási hiba */
let st = null, deadId = null, busyLocal = false;
/* ⏹ megállítás: a futó válasz leáll (ami addig megíródott, megmarad), az emlékfeldolgozás a következő kötegnél megáll */
let kisStop = false, kisVegleg = false, kisAC = null;   // első ⏹ = szünet (kisStop), második ⏹ = végleg abbahagyja (kisVegleg)
/* félbehagyott válaszok: hol jár a Hydra az írásban – írás közben kb. másodpercenként mentve (localStorage), így szünet vagy
   újratöltés után pontosan onnan folytatja. Szálanként egy: { id (a kérdés), t, all: 'fut' | 'szunet', text, sys, hist, maxT, tok, temp, used, kit, gond, at, n } */
const FELBE = 'hgws_hydra_felbe:', felbe = new Map();
let kisMentes = null;   // az éppen írt válasz azonnali mentése (lap elrejtésekor / bezárásakor)
const felbeIr = r => { r.at = Date.now(); store.set(FELBE + r.id, JSON.stringify(r)); };
const felbeTorol = t => { const r = felbe.get(t); felbe.delete(t); if (r) try { localStorage.removeItem(FELBE + r.id); } catch (_) {} };
/* a kérdés zárja: amíg egy lap írja a választ, egy másik lap nem kezdi el folytatni */
const felbeZar = id => new Promise(res => {
  if (!navigator.locks) return res(() => {});
  navigator.locks.request(FELBE + id, { ifAvailable: true }, l => { if (!l) return res(null); return new Promise(ki => res(ki)); }).catch(() => res(() => {}));
});
function gombRajz() {
  const sz = !busyLocal && felbe.get(cur)?.all === 'szunet';
  $('#stopBtn').hidden = !(busyLocal || sz); $('#folytBtn').hidden = !sz; sendBtn.hidden = busyLocal || (sz && !input.value.trim());
}
function szunetRajz(t) {
  const r = felbe.get(t); if (cur !== t || r?.all !== 'szunet') return;
  thread.querySelectorAll('.msg.szunet').forEach(x => x.remove());
  const d = aiEl(); d.classList.add('szunet');
  d.querySelector('.szov').innerHTML = md(r.text || '') + '<div class="szunjel">⏸ Szünetel</div>';
  gondBlokk(d.querySelector('.gond'), r.gond || [], false); gombRajz(); toBottom();
}
const foglalt = b => { busyLocal = b; if (!b && alakMost === 'ir') alakAll('alap'); if (b) { kisStop = kisVegleg = false; kisAC = new AbortController(); } gombRajz(); };
const ELO_MS = 10 * 60e3;   // a vezérlőpult 4 percenként jelez (meta/hydra) – ennyi ideig számít élőnek
const aiLive = () => !!(st && st.ai && Date.now() - ms(st.aiAt || st.at) < ELO_MS);
// az AI menü főkapcsolója: 'ember' = mi válaszolunk kézzel (ilyenkor nincs csatlakozási hiba, a látogató türelmesen vár)
const emberMod = () => st?.mod === 'ember';
const valaszoloOnline = () => !!(st && st.online && Date.now() - ms(st.at) < ELO_MS);
function drawLassu() {
  // kézi módban, ha épp senki nincs a vezérlőpultnál: „alacsony víznyomás” – a válasz később jön (telefonos értesítés megy)
  const list = all.filter(x => x.t === cur), last = list[list.length - 1];
  $('#status').hidden = !(emberMod() && !valaszoloOnline() && last && last.role === 'user' && !last.local);
}
function pending() {
  drawLassu();
  const list = all.filter(x => x.t === cur), last = list[list.length - 1];
  if (!last || last.role !== 'user') { hideThinking(); return; }
  if (last.local) {   // a böngészőben készülő válasz: ha már folyik a szöveg (az utolsó elem a válasz), nem kell jelzés
    // válasz nélkül maradt kérdés (pl. bezárták közben az oldalt, vagy hiba volt): újraküldhető
    if (!busyLocal && felbe.has(cur)) { $('#thinking')?.remove(); return; }   // szünetel: a ▶ / ⏹ gomb dönt róla
    if (!busyLocal) { $('#thinking')?.remove(); if (!$('#connerr')) showKisHiba(cur, 'Erre még nem válaszoltam'); }
    else if (!$('#thinking') && !$('#wake') && !thread.lastElementChild?.matches('.msg.ai')) showThinking();
    return;
  }
  if (emberMod()) {   // mi válaszolunk: csak gondolkodás, határidő nélkül
    clearTimeout(waitTimer); waitId = null; $('#connerr')?.remove();
    if (!$('#thinking')) showThinking();
    return;
  }
  if (deadId === last.id || !aiLive()) { if (!$('#connerr')) showConnErr(); return; }
  if ($('#thinking') && waitId === last.id) return;
  $('#connerr')?.remove(); if (!$('#thinking')) showThinking();
  // ha a gép elvileg fut, de 2,5 percig nem jön válasz, az is csatlakozási hiba
  armWait(last.id);
}
// amíg a látogató sorban áll, az idő nem telik: a 2,5 perc onnan számít, hogy rá került a sor
function armWait(id) {
  waitId = id; clearTimeout(waitTimer);
  waitTimer = setTimeout(() => { if (sor > 0) return armWait(id); deadId = id; pending(); toBottom(); }, 150e3);
}
let waitId = null;
function openThread(t) {
  cur = t; hideThinking(); lastRole = null; queue = Promise.resolve();
  const list = all.filter(x => x.t === t);
  if (!list.length) showWelcome(); else { thread.innerHTML = ''; for (const m of list) { if (m.role === 'user') addUser(m.text); else { addAI(m.text, false); if (m.mem || m.gond) { const el = thread.querySelector('.msg.ai:last-of-type'); if (el) { el._msg = m; if (m.gond) gondBlokk(el.querySelector('.gond'), m.gond, false); } } } lastRole = m.role; } }
  szunetRajz(t); gombRajz(); pending();
  drawThreads(); toBottom(); input.focus();
}
function newChat() { const m = threadsOf(); const max = m.size ? Math.max(...m.keys()) : -1; if (!all.some(x => x.t === cur) ) return openThread(cur); openThread(max + 1); }
$('#newBtn').onclick = $('#newBtnM').onclick = newChat;

function onMine(list, doc) {
  const m0 = doc && doc.unread ? SOR_RE.exec(String(doc.lastText || '')) : null, s0 = m0 && (first || doc.t === cur) ? Math.min(+m0[1], 99) : 0;
  if (s0 !== sor) { sor = s0; drawSor(); if ($('#thinking') && waitId) armWait(waitId); }
  if (first) {
    // a szerveren tárolt (Ultra) és a csak ebben a böngészőben tárolt (Csepp) üzenetek együtt, időrendben
    all = [...list, ...helyi].sort((a, b) => ms(a.at) - ms(b.at)); list.forEach(m => seen.add(m.id)); first = false;
    cur = all.length ? all[all.length - 1].t : (doc?.t ?? 0);
    openThread(cur); felbeIndul(); return;
  }
  for (const m of list) {
    if (seen.has(m.id)) continue;
    seen.add(m.id); all.push(m);
    if (m.role === 'ai' && Array.isArray(m.mem)) miniVillant(m.mem.map(x => x?.id || x).filter(x => typeof x === 'string'));
    if (m.t !== cur) continue;
    queue = queue.then(() => {
      const stick = nearBottom() || m.role === 'user';
      if (m.role === 'user') addUser(m.text);
      const p = m.role === 'ai' ? addAI(m.text, true) : Promise.resolve();
      lastRole = m.role;
      return p.then(() => { pending(); if (stick) toBottom(); });
    });
  }
  drawThreads();
}

function autosize() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 220) + 'px'; sendBtn.disabled = !input.value.trim(); gombRajz(); }
input.addEventListener('input', autosize);
/* 🎤 diktálás: közben a karakter figyel, és nem beszél bele */
Diktal.gomb($('#mikBtn'), input, { hiba: toast, valt: be => { if (be) { Hang.allj(); Hang.dorombol(false); alakAll('figyel'); } else if (alakMost === 'figyel') alakAll($('#thinking') ? 'gondol' : 'alap'); } });
/* a már letöltött modell gépelés közben betöltődik, így küldéskor nem kell rá várni (közös gépnél és engedélyre váró mappánál nem) */
let eloTolt = false;
input.addEventListener('input', async () => {
  if (eloTolt || kis || busyLocal || model !== 1 || input.value.trim().length < 3) return; eloTolt = true;
  try { const mp = await Csepp.mappaAllapot(); if ((mp.van && mp.engedely !== 'granted') || await kozosKell() || !(await Csepp.letoltve()) || kis || busyLocal) return;
    await loadKis(); } catch (e) { console.warn('Hydra – előtöltés:', e); if (!busyLocal) await kisLeall(); }
  finally { eloTolt = false; }
});
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
sendBtn.onclick = send;
$('#stopBtn').onclick = () => {
  if (!busyLocal) { if (felbe.get(cur)?.all === 'szunet') felbeVege(cur); return; }
  if (kisStop) kisVegleg = true;
  kisStop = true; try { kisAC?.abort(); } catch (_) {} kisGond?.lep?.(kisVegleg ? 'Megállítom…' : 'Szüneteltetem…');
};
$('#folytBtn').onclick = () => felbeFolytat(cur);
document.addEventListener('visibilitychange', () => { if (document.hidden) kisMentes?.(); }); addEventListener('pagehide', () => kisMentes?.());
let sending = false;
async function send() {
  let text = input.value.trim(); if (!text || sending) return; Diktal.allj();
  if (Csepp.mappaTamogatott()) await Csepp.mappaEngedely().catch(() => {});   // 📁 saját mappa: az engedélykérés csak kattintásból / küldésből működik
  if (HM.jegyez()) text = HM.jegyezElo(text);   // 📝 Jegyezd meg
  if (busyLocal) { toast('Egy pillanat – a Hydra még az előző kérdésen dolgozik.'); return; }
  if (model === 1) { sendLocal(text); return; }
  if (felbe.has(cur)) await felbeVege(cur);
  sending = true; input.value = ''; autosize();
  try { await api.sendUser(text, cur, MODELS[model][0], api.me.name, !emberMod() && aiLive()); }
  catch (e) { input.value = text; autosize(); toast(/permission/i.test(e.code || e.message) ? 'Lassíts egy kicsit – a Hydra még az előző kérdésen dolgozik.' : 'Nem sikerült elküldeni.'); }
  sending = false;
}

/* a Hydra 8 Ultra gépe „ébren van-e” (meta/hydra.ai + 2,5 percen belüli szívverés): ha változik, a várakozó kérdés
   alatti jelzés is vált (gondolkodás ↔ csatlakozási hiba) */
const drawStatus = () => { if (!first) pending(); };
setInterval(drawStatus, 30e3);

/* ============================================================
   HYDRA 8 CSEPP – a látogató böngészőjében fut, a szerverre semmi nem megy
   Az EuroLLM 1.7B (wllama) válaszol – nincs tartalék válaszoló és nincs átváltás más modellre.
   ============================================================ */
const HELYI = 'hgws_hydra_helyi';
let helyi = [];
try { const v = JSON.parse(store.get(HELYI) || '[]'); if (Array.isArray(v)) helyi = v.filter(m => m && typeof m.text === 'string').map(m => ({ ...m, local: true })); } catch (_) {}
const saveHelyi = () => store.set(HELYI, JSON.stringify(helyi.slice(-400)));
const wait = t => new Promise(r => setTimeout(r, t));
const pick = a => a[Math.floor(Math.random() * a.length)];

const mobilGep = Csepp.mobil();


/* ---------- a kis modell (wllama): első alkalommal letöltés, utána a böngésző tárából indul ---------- */
let kis = null, kisKesz = false, kisProg = null, kisUtolsoHiba = '';
let kisPeldany = null;
function loadKis() {
  if (!kis) kis = (async () => {
    const w = await Csepp.betolt(p => kisProg?.(p));
    kisKesz = true; kisPeldany = w;
    return w;
  })();
  return kis;
}
/* a régi példányt le kell állítani, mielőtt újat töltünk: különben a memóriában marad (~1 GB), és telefonon az új már nem fér el */
/* ha a kérés nem fér bele a munkamemóriába: újratöltés nagyobb kontextussal (letöltés nélkül), ha a gép bírja; különben marad a vágás */
async function memBovit(w, sys, hist, maxT, g) {
  try {
    const most = await Csepp.kontextus(w), kell = await Csepp.igeny(w, sys, hist, maxT), n = kell > most ? Csepp.ctxKovetkezo(kell, most) : null;
    if (!n) return w;
    g?.lep(`Bővítem a memóriámat (${n} token)…`);
    await kisLeall(); Csepp.ctxBeallit(n);
    const u = await loadKis(), lett = await Csepp.kontextus(u);
    g?.kesz(`Memória bővítve (${lett} token)`); const mj = Csepp.megjegyzes(); if (mj) g?.info(mj);
    return u;
  } catch (e) { console.warn('Hydra – memóriabővítés:', e); return kisPeldany || await loadKis(); }
}
async function kisLeall() {
  const w = kisPeldany; kis = null; kisKesz = false; kisPeldany = null;
  if (w) try { await w.exit(); } catch (_) {}
}
/* „ébredés”: hullámzó csepp + letöltési sáv (csak ha tényleg tölteni kell) */
function showWake() {
  hideThinking();
  const d = document.createElement('div'); d.className = 'wake'; d.id = 'wake';
  d.innerHTML = `<div class="hero"><span class="ring"></span><span class="ring"></span><span class="ring"></span>${logo(48)}</div>
    <div class="wtxt"><b class="shimmer">Hydra ébred…</b><span id="wakeSub">${mobilGep ? 'Telefonon kicsit tovább tart, de válaszolok.' : 'Egy pillanat, feltöltöm a tartályokat.'}</span><div class="bar" id="wakeBarBox" hidden><i id="wakeBar"></i></div></div>`;
  thread.appendChild(d); toBottom();
}
kisProg = ({ loaded, total }) => {
  const sub = $('#wakeSub'); if (!sub || !total) return;
  const mb = n => Math.round(n / 1048576);
  $('#wakeBarBox').hidden = false; $('#wakeBar').style.width = Math.min(100, loaded / total * 100).toFixed(1) + '%';
  sub.textContent = loaded < total ? `Első indítás: ${mb(loaded)} / ${mb(total)} MB letöltve – legközelebb már azonnal indulok.` : 'Mindjárt kész…';
};
async function kisValasz(t, foly) {
  if (!kisKesz && cur === t) showWake();
  const lock = await Csepp.ebren();
  try { return await Csepp.kizar(() => kisGen(t, foly)); } finally { try { await lock?.release(); } catch (_) {} }
}
/* a Hydra emlékei: az első használatkor töltődnek be, utána élőben frissülnek */
let mems = [], memVar = null;
const memek = () => memVar || (memVar = new Promise(res => { HM.beallit((id, d) => api.memIr(id, d), () => mems); try { api.halmazWatch?.(() => { if (!$('#mem').hidden) memRender(); }); } catch (_) {} try { api.memWatch(l => { const elozo = mems; mems = l || mems; res(mems); if (!$('#mem').hidden) memRender(); nyhFrissit(elozo); miniFrissit(elozo); }); } catch (_) { res(mems); } }));
let kisUsed = [], kisKit = false;   // kisKit: a mostani válasz kitalálhat (kevés az emlék a kérdés lényegéről)
/* gondolatmenet: amíg nincs válasz, a „gondolkodik” jelzőben lépésenként; utána a válasz fölött összecsukva (és a helyi naplóba mentve) */
let kisGond = null, gondCel = null;
const gondLi = l => l.map(x => `<li class="${x.a}">${esc(x.txt)}</li>`).join('');
function gondBlokk(el, lista, fut) {
  if (!el) return;
  const l = lista.filter(x => x.a !== 'fut'), a = lista.find(x => x.a === 'fut'), n = l.filter(x => x.a !== 'info').length;
  el.hidden = !lista.length;
  const nyit = el.open;
  el.innerHTML = `<summary>${a ? `<span class="shimmer">${esc(Csepp.lepSzoveg(a))}</span>` : `🧠 Gondolkodás · ${n} lépés`}</summary><ol>${gondLi(l)}</ol>`;
  el.open = nyit; el.classList.toggle('fut', !!fut);
}
function gondRajz() {
  const g = kisGond; if (!g || g.t !== cur) return; bubIndit(); { const a = g.aktiv?.txt || ''; ALAK?.tema(/emlék|kiválogat|témalap|kötet|köteg/i.test(a) ? 'konyv' : /összegz|mérlegel|írom/i.test(a) ? 'ir' : ''); }
  if (gondCel?.isConnected) return gondBlokk(gondCel.querySelector('.gond'), g.lista, g.fut);
  const tt = $('#thinkText'), ol = $('#thinkLep');
  if (tt && g.aktiv) tt.textContent = Csepp.lepSzoveg(g.aktiv);
  if (ol) ol.innerHTML = gondLi(g.lista.filter(x => x.a !== 'fut').slice(-6));
}
const gondMent = l => l.filter(x => x.a !== 'fut').slice(0, 14).map(x => ({ txt: String(x.txt).slice(0, 140), a: x.a }));
/* az emlékek előhívása és a rendszerutasítás – a saját válaszhoz és a közös gépként kapott kérésekhez is
   o: { mely, tilt, melyB, nev } (a kérdező beállításai; alapból a sajátok) */
async function emlekElo(kerdes, g, w, o = {}) {
  // egyszerű kérés (véletlen szám, számolás, köszönés…): emlékek, témalapok, adatlapok nélkül, azonnal
  if (!HM.kell(kerdes)) {
    const szem = szemOf('csepp'), tl = o.tilt || HM.tiltLista(); g.kesz('Ehhez nem kellenek az emlékek');
    return { used: [], kit: false, sys: (szem ? szem + ' ' + Csepp.HOSSZ_SZABALY : HYDRA_PROMPT) + (tl.length ? ` A felhasználó kérésére ezekről SEMMIT ne írj, a nevüket se említsd: ${tl.join(', ')}.` : '') };
  }
  g.lep('Emlékeket keresek…');
  const lapP = Promise.race([Promise.resolve().then(() => api.lapokKerdeshez(kerdes)), new Promise(r => setTimeout(() => r([]), 4000))]); lapP.catch(() => {});   // a témalapok letöltése az emlékek feldolgozása alatt fut, nem utána
  const mlMind = await Promise.race([memek(), new Promise(r => setTimeout(() => r(mems), 4000))]).catch(() => []);
  // pontosítás: a tiltólistás kulcsszavakat tartalmazó emlékek kimaradnak
  const tilt = o.tilt || HM.tiltLista(), ml = HM.tiltSzur(mlMind, tilt);
  if (mlMind.length > ml.length) g.info(`Kihagyva ${mlMind.length - ml.length} emlék (${tilt.join(', ')})`);
  let alig = new Set(), used = [];
  // sok emlék csak akkor, ha kell (részletes leírás, összefoglaló, „mit tudsz róla”, vagy sok erős találat) – ilyenkor a témákat
  // (klasztereket) veszi elő egészben, a hozzájuk kötődőkkel együtt, és kötegekben dolgozza fel
  const nagy = HM.sokKell(ml, kerdes, { hosszu: Csepp.hosszuKell(kerdes) }), BOVMAX = Csepp.mobil() ? 15 : 100, KLMAX = Csepp.mobil() ? 40 : 400;   // klaszteres (témánkénti) gyűjtésnél nagyobb keret
  const elo = o.elo || HM.elohiv(); let K = elo === 'tema' || (elo === 'auto' && nagy) ? HM.klaszterekhez(ml, kerdes, { max: KLMAX }) : null;   // előhívás: témák vagy egyes emlékek
  let szuk = false;   // a modell szerint nem kell a sok emlék: csak a legjobb néhány
  if (!(o.mely ?? HM.mely()) && (K?.lista.length || 0) > 12 && HM.bizonytalan(kerdes, K.temak.map(t => t.nev || ''))) {
    g.lep('Megnézem, kellenek-e ehhez az emlékek…');
    if (!await Csepp.emlekKell(kerdes, K.temak.map(t => t.nev || t), { m: w, zar: false })) { K = null; szuk = true; g.kesz('Nem kell hozzá a sok emlék'); }
  }
  if (o.mely ?? HM.mely()) {
    // Mély gondolkodás: legfeljebb 20 emlék ellenőrzése (2–3 alig használttal), a modell válogat
    const B = { ...HM.melyBeall(), ...(o.melyB || {}) }, N = nagy && !B.kezi ? Math.max(B.atnez, Csepp.mobil() ? 25 : 150) : B.atnez;   // kézzel beállítva: pontosan annyi
    // témákból (klaszterekből) válogat; ha azok kevesebbet adnak, mint amennyit átnézni kell, a legjobb egyéb jelöltekkel tölti fel
    const J0 = HM.melyJeloltek(ml, kerdes, { atnez: N }), J = K?.lista.length ? { lista: (B.kezi ? K.lista.slice(0, N) : K.lista).concat(J0.lista.filter(m => !K.lista.some(x => x.id === m.id))).slice(0, Math.max(N, B.kezi ? 0 : K.lista.length)), alig: J0.alig } : J0; alig = J.alig;
    if (K?.lista.length) g.info(HM.klaszterUzenet(K));
    g.kesz(`Mély gondolkodás: ${J.lista.length} emlék átnézése${alig.size ? ` (${alig.size} alig használt)` : ''}`);
    g.lep('Kiválogatom, mi tartozik ide…');
    const v = J.lista.length ? await Csepp.emlekSzures(kerdes, J.lista.map(HM.aiSzoveg), { m: w, zar: false, g }) : [];
    used = HM.melyVegleg(J, v || [], { min: v === null ? Math.max(B.min, 3) : B.min, max: B.kezi ? Math.max(N, B.min) : K?.lista.length ? KLMAX : nagy ? BOVMAX : Csepp.mobil() ? 4 : 6 });   // legalább B.min emlék (kézzel állítható)
    g.kesz(v === null ? `Nem sikerült válogatni – a legjobb ${used.length} emlék` : used.length ? `${used.length} ide tartozót választottam` : 'Egyik sem tartozik ide');
  } else {
    used = K?.lista.length ? K.lista : HM.valaszhoz(ml, kerdes, { nev: o.nev || api.me.name, bov: nagy && !szuk, max: BOVMAX, ...(szuk ? { n: 3 } : {}) });
    g.kesz(K?.lista.length ? HM.klaszterUzenet(K) + ` – összesen ${K.lista.length} emlék` : used.length ? `${used.length} ide tartozó emléket találtam${used.length > 6 ? ' – sok kell ehhez, kötegekben dolgozom fel' : ''}` : 'Nem találtam ide tartozó emléket');
  }
  if (used.length > 8) g.info(`…és még ${used.length - 8} emlék`);
  for (const m of used.slice(0, 8)) g.info((m.kozvetlen ? '' : '↳ ') + (m.text.length > 90 ? m.text.slice(0, 88) + '…' : m.text) + (alig.has(m.id) ? ' (alig használt)' : ''));
  // több emlék: előbb egységes következtetés belőlük, a válasz ebből készül
  let ossz = '';
  const adlP = adatlapok(kerdes, used, tilt, Csepp.mobil() ? 1000 : 2500);   // az összegzéssel párhuzamosan töltődik
  if (used.length >= 2) {
    g.lep('Összegzem, amit tudok…');
    const olv = HM.olvasnivalo(used, kerdes, { teljes: (o.mely ?? HM.mely()) || HM.osszefoglaloE(kerdes) || Csepp.hosszuKell(kerdes), keves: Csepp.mobil() ? 2000 : 5200 });
    if (olv.rovid) g.info(`${olv.rovid} hosszú emlékből a note + az ide illő részek`);
    ossz = await Csepp.emlekFeldolgoz(kerdes, olv.lista, { m: w, zar: false, g, tilt, tiltFn: s => HM.tiltottSzoveg(s, tilt), megall: o.megall || (() => kisStop) });
    if (ossz && tilt.length) ossz = HM.tiltMondatSzur(ossz, tilt).text + `\n(A felhasználó kérésére ezekről ne essen szó: ${tilt.join(', ')}.)`;
    g.kesz(ossz ? 'Összegeztem: „' + (ossz.length > 110 ? ossz.slice(0, 108) + '…' : ossz) + '”' : 'Nincs közös következtetés');
  }
  // témalapok: a közös, hiteles összefoglalók a klaszterek / emlékek MELLÉ kerülnek (nem helyettük – az emlékeket továbbra is átnézi)
  let lapBl = '';
  try { const L = HM.lapBlokk(await lapP, kerdes, Csepp.lapKeret(HM.osszefoglaloE(kerdes)));
    if (L.blokk) { const sz = HM.tiltMondatSzur(L.blokk, tilt); lapBl = sz.text; g.info(`Témalap: ${L.nevek.join(', ')}${sz.db ? ` (${sz.db} mondat kihagyva)` : ''}`); } } catch (e) { console.warn('témalap:', e); }
  const adl = await adlP; if (adl.blokk) g.info(`Adatlap: ${adl.nevek.join(', ')}`);
  const szem = szemOf('csepp');
  const L0 = HM.lefedettseg(ml, kerdes), L = (lapBl || adl.kozvetlen) && L0?.szint !== 'kert' ? null : L0;   // ha témalap fedi, magától nem talál ki (kérésre igen)
  const kz = o.kepz ?? Csepp.kepzelet(), kitU = HM.kitalalUtasitas(L, Csepp.kepzeletSzo(kz)), kit = kitU ? (L.szint === 'kert' ? 'kert' : true) : false;
  if (kit) g.info(HM.kitalalLepes(L, Csepp.KEPZ_SZINT[kz]?.nev));
  const sys = (szem ? szem + ' ' + Csepp.HOSSZ_SZABALY : HYDRA_PROMPT) + ' ' + HM.tudat(ml.length) + (tilt.length ? ` A felhasználó kérésére ezekről SEMMIT ne írj, a nevüket se említsd, akkor sem, ha az előzményben vagy a kérdésben szerepelnek: ${tilt.join(', ')}.` : '') + adl.blokk + lapBl + (ossz ? Csepp.osszBlokk(ossz) : Csepp.emlekBlokk(used.map(HM.aiSzoveg))) + kitU;
  return { used, sys, kit };
}
async function kisGen(t, foly = null) {
  const g = kisGond?.t === t ? kisGond : (kisGond = Object.assign(new Csepp.Gondolat(gondRajz), { t }));
  if (!kisPeldany) g.lep('Felébredek – betöltöm a modellt…');
  memek().catch(() => {});   // az emlékek a modell betöltésével párhuzamosan jönnek
  let w = await loadKis(); const P = Csepp.profil();
  if (g.aktiv?.txt.startsWith('Felébredek')) { g.kesz(`Felébredtem (${Csepp.hol() || 'kész'})`); const mj = Csepp.megjegyzes(); if (mj) g.info(mj); }
  $('#wake')?.remove();
  if (cur === t && !$('#thinking')) showThinking();
  const rec = felbe.get(t), eleje = foly?.text || '', f = !!(eleje && foly.sys);   // f: egy félbehagyott válasz folytatása (az emlékeket nem keresi elő újra)
  const hist = f ? foly.hist : all.filter(m => m.t === t && m.local).slice(-P.hist).map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: HM.tiltMondatSzur(m.text.slice(0, 3000)).text || '…' }));
  const kerdes = [...all].reverse().find(m => m.t === t && m.local && m.role === 'user')?.text || '';
  if (kisTiltMegj) { g.info(kisTiltMegj.replace(/\n/g, ' ')); kisTiltMegj = ''; }
  const { used, sys, kit } = f ? { used: foly.used.map(id => ({ id })), sys: foly.sys, kit: foly.kit } : await emlekElo(kerdes, g, w); kisUsed = used; kisKit = kit;
  const maxT0 = f ? Math.max(64, foly.maxT - foly.tok) : Csepp.tokenKeret(kerdes, !!kisKit), H = f ? [...hist, { role: 'assistant', content: eleje }] : hist;   // a megkezdett válasz az utolsó üzenet: a modell azt írja tovább
  if (kisStop) return { text: '', d: null };
  w = await memBovit(w, sys, H, maxT0, g);
  const messages = await Csepp.illeszt(w, sys, H, maxT0), maxT = messages.maxTok || maxT0;   // a kontextusba igazítva
  let text = eleje, d = null, raf = 0, tok = 0, t0 = 0, mentve = 0;
  const temp = f ? foly.temp : kisKit === 'kert' ? 0.85 : kisKit ? 0.75 : kisUsed.length ? 0 : 0.6;
  if (rec && !f) Object.assign(rec, { sys, hist, maxT, tok: 0, temp, used: used.map(m => m.id), kit });
  const tok0 = rec?.tok || 0, ment = kisMentes = () => { if (!rec) return; mentve = Date.now(); rec.text = Csepp.gondolatNelkul(text).trimEnd(); rec.tok = tok0 + tok; rec.gond = gondMent(g.lista); if (tok) rec.n = 0; felbeIr(rec); };
  ment();
  g.lep(f ? 'Folytatom, ahol abbahagytam…' : 'Gondolkodom…'); const tg = performance.now();
  const paint = () => {
    raf = 0; if (cur !== t) return;
    if (!d || !d.isConnected) { thread.querySelectorAll('.msg.szunet').forEach(x => x.remove()); d = aiEl(); }
    const s = (performance.now() - t0) / 1000, tps = s > .3 ? `<div class="tps">${(tok / s).toFixed(1).replace('.', ',')} token/mp</div>` : '';
    if (kisGond && kisGond.t === t) { gondCel = d; gondRajz(); }
    const stick = nearBottom(); d.querySelector('.szov').innerHTML = withCursor(Csepp.gondolatNelkul(text)) + tps; if (stick) toBottom();
  };
  let hurok = false;
  const darab = piece => { tok++; text += piece; if (Date.now() - mentve > 1200) ment(); if (!hurok && tok % 24 === 0 && Csepp.ismetlesHurok(Csepp.gondolatNelkul(text))) { hurok = true; g.info('Ismételni kezdtem magam – leállítottam'); } if (!t0 && Csepp.gondolatNelkul(text).trim()) { t0 = performance.now(); g.kesz(f ? 'Folytattam a félbehagyott választ' : `Gondolkodtam (${Csepp.mp(t0 - tg)})`); g.lep('Írom a választ…'); } if (t0 && !raf) raf = requestAnimationFrame(paint); };
  // a válaszadás hibája nem a modell betöltéséé: ilyenkor a modell marad, csak rövidebb előzménnyel próbáljuk újra
  try {
    // emlékekből válaszolva sorsolás nélkül (temperature 0): ugyanarra a kérdésre mindenkinek ugyanaz; csevegésnél élőbb
    const it = await w.createChatCompletion({ messages, max_tokens: maxT, temperature: temp, top_p: 0.9,
      frequency_penalty: 0.5, presence_penalty: 0.3, stream: true, abortSignal: kisAC?.signal });   // a büntetések az önismétlés ellen kellenek
    for await (const ch of it) { if (kisStop || hurok) break; const piece = ch?.choices?.[0]?.delta?.content; if (piece) darab(piece); }
  } catch (e) {
    if (raf) cancelAnimationFrame(raf); raf = 0;
    if (kisStop) { g.kesz('Megállítva'); ment(); return { text: '', d }; }
    if (f && !tok) throw e;   // a folytatás el sem indult: a félbehagyott válasz megmarad
    if (Csepp.gondolatNelkul(text).trim()) { g.kesz('Megírtam a választ (megszakadt)'); return { text: Csepp.gondolatNelkul(text).trim(), d }; }
    if (/crash/i.test(e?.message || '')) { g.kesz('Összeomlott a modell'); throw e; }   // összeomlott példánnyal nincs értelme újra próbálni
    console.warn('Hydra – válasz rövidebb előzménnyel:', e);
    g.kesz('Elakadtam'); g.lep('Újra nekifutok rövidebb előzménnyel…');
    const it = await w.createChatCompletion({ messages: [messages[0], ...messages.slice(-1)], max_tokens: maxT, temperature: 0.6, top_p: 0.9, frequency_penalty: 0.5, presence_penalty: 0.3, stream: true, abortSignal: kisAC?.signal });
    for await (const ch of it) { if (kisStop || hurok) break; const piece = ch?.choices?.[0]?.delta?.content; if (piece) darab(piece); }
  }
  if (hurok) try { kisAC?.abort(); } catch (_) {}   // különben a motor a háttérben tovább írná
  if (kisStop) { if (raf) cancelAnimationFrame(raf); g.kesz('Megállítva'); ment(); return { text: '', d }; }
  // üres válasz (a modell rögtön befejezte): még egyszer, csak a legutolsó kérdéssel és büntetések nélkül
  if (!Csepp.gondolatNelkul(text).trim()) {
    console.warn('Hydra – üres válasz, újra csak az utolsó kérdéssel');
    g.kesz('Üres lett a válaszom'); g.lep('Újragondolom csak a kérdéssel…');
    const it = await w.createChatCompletion({ messages: [messages[0], ...messages.slice(-1)], max_tokens: maxT, temperature: 0.8, top_p: 0.95, stream: true, abortSignal: kisAC?.signal });
    for await (const ch of it) { if (kisStop || hurok) break; const piece = ch?.choices?.[0]?.delta?.content; if (piece) darab(piece); }
    if (!Csepp.gondolatNelkul(text).trim()) { let n = 0; try { n = w.getLoadedContextInfo()?.n_ctx || 0; } catch (_) {} kisUtolsoHiba = `üres válasz (szint ${Csepp.szint()}, kontextus ${n})`; }
  }
  if (raf) cancelAnimationFrame(raf);
  if (g.fut) g.kesz(t0 ? `Megírtam a választ (${Csepp.tokMp(tok, performance.now() - t0)})` : 'Nem jött válasz');
  return { text: Csepp.gondolatNelkul(text).trim(), d };
}

/* telefonon az első (~1 GB-os) letöltés előtt rákérdezünk – a válasz megmarad */
const KIS_OK = 'hgws_hydra_kis_ok2';   // új modell (Qwen) – a régi beleegyezés nem érvényes rá
function kerdezLetolt(t) {
  return new Promise(async res => {
    const mb = (await Csepp.valtozat()).mb, meret = mb >= 1000 ? `${(mb / 1000).toFixed(1).replace('.', ',')} GB` : `${Math.round(mb / 100) * 100} MB`;
    hideThinking();
    const d = document.createElement('div'); d.className = 'wake'; d.id = 'wake';
    d.innerHTML = `<div class="hero">${logo(48)}</div><div class="wtxt"><b>Letöltsem a Hydrát?</b><span>Egyszer kb. ${meret}-ot kell letölteni, utána a telefonod megjegyzi. Wi-Fi ajánlott.</span>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="ce-btn" data-v="1">Igen</button><button class="ce-btn ghost" data-v="0">Nem</button></div></div>`;
    d.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const ok = b.dataset.v === '1'; if (ok) store.set(KIS_OK, '1'); d.remove(); res(ok); };
    if (cur === t) { thread.appendChild(d); toBottom(); } else res(false);
  });
}
// a kis modell válasza – ha elsőre nem sikerül (pl. megszakadt a letöltés), még egyszer nekifut
/* ---------- közös gépek: béta tesztelők megoszthatják a gépüket; telefonról / gyenge gépről (vagy letöltés nélkül) oda megy a kérdés.
   Csak a kész válasz jön vissza (nincs szavankénti írás) – kérésenként 4 Firestore-írás ---------- */
let gepek = [], ado = null, adoAll = { n: 0, fut: false };
// gépen, ha az 1.2 a választott, csak 1.2-es közös gépre megyünk (különben inkább letöltjük); telefonon az 1.1-es gép is jó
// a saját fiók gépe is számít (pl. telefonról a saját PC) – csak az nem, ha épp EZ a lap osztja meg magát
const masGepek = () => gepek.filter(x => !(ado && x.uid === api.me.uid));
const kozosKell = async () => Csepp.szigoruKozos() ? true : Csepp.eszkoz() === 'kozos' ? masGepek().length > 0 && !Csepp.regi() : masGepek().length && !Csepp.regi() && !kisKesz && (Csepp.mobil() || (!(await Csepp.letoltve('hydra')) && (!Csepp.v12() || masGepek().some(x => x.v === '1.2'))));
async function kozosProbal(t) {
  if (!(await kozosKell())) return null;
  const g = kisGond; if (cur === t && !$('#thinking')) showThinking();
  const hist = all.filter(m => m.t === t && m.local).slice(-12).map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: HM.tiltMondatSzur(m.text.slice(0, 1500)).text || '…' }));
  const q = [...all].reverse().find(m => m.t === t && m.local && m.role === 'user')?.text || '';
  const szig = Csepp.szigoruKozos(), rec = felbe.get(t);
  if (!szig) g.lep(`Közös gépet keresek (${gepek.filter(x => x.uid !== api.me.uid).length} online)…`);
  let r = null;
  try {
    const kert = Csepp.hydraValasztott(), v = kert === '1.2' && masGepek().some(x => x.v === '1.2') ? '1.2' : '1.1';
    if (kert === '1.2' && v === '1.1' && masGepek().length) g.info('Nincs Hydra 1.2-es közös gép – az 1.1 válaszol');
    const kerd = x => api.kozosKer({ nev: api.me.name, q, hist, mely: HM.mely(), tilt: HM.tiltLista(), dupla: Csepp.szorzo(), melyB: { ...HM.melyBeall(), elo: HM.elohiv(), kepz: Csepp.kepzelet() }, v },
      { felvette: nev => { g.kesz(`${nev} gépe vállalta`); g.lep(`${nev} gépén gondolkodom…`); }, jel: kisAC?.signal, ...x });
    if (!szig) r = await kerd({});
    else {   // telefonon a „Közös gép” szigorú: vár, amíg kell; a feladott kérés újratöltés után is megvan
      const jegy = id => { if (rec) { rec.var = true; rec.req = id; rec.n = 0; felbeIr(rec); } }, elozo = rec?.req || null; jegy(elozo);
      r = await Kozos.kerVarva({ id: elozo, online: async () => masGepek().length, allj: () => kisStop, lep: s => g.lep(s), felvette: nev => { g.kesz(`${nev} gépe vállalta`); g.lep(`${nev} gépén gondolkodom…`); },
        ker: x => kerd({ ...x, feladva: jegy }) });
      if (rec) rec.req = null;
    }
  } catch (e) { console.warn('Hydra – közös gép:', e); }
  if (kisStop) { g.kesz('Megállítva'); return { out: '', d: null }; }
  if (szig && !r?.text) { g.kesz('A közös gép most nem tudott válaszolni'); kisUtolsoHiba = 'A közös gép többszöri próbálkozásra sem tudott válaszolni.'; return { out: '', d: null }; }
  if (!r?.text) { g.kesz('Nem jött válasz a közös gépről – itt válaszolok'); return null; }
  g.kesz(`Megjött a válasz${r.host ? ` (${r.host} gépéről)` : ''}`);
  for (const s of r.gond.slice(0, 10)) g.info(String(s).replace(/^· /, ''));
  await Promise.race([memek(), new Promise(res => setTimeout(res, 3000))]).catch(() => {});
  kisUsed = mems.filter(m => r.mem.includes(m.id));
  return { out: r.text, d: null };
}
/* megosztó oldal: egy kapott kérés megválaszolása (a kérdező beállításaival: mély gondolkodás, tiltólista, dupla hossz) */
async function tavoliGen(req) {
  let w = await loadKis();
  return Csepp.kizar(async () => {
    const g = new Csepp.Gondolat(null), kerdes = String(req.q || '');
    const { used, sys, kit } = await emlekElo(kerdes, g, w, { mely: !!req.mely, tilt: req.tilt || [], melyB: req.melyB || {}, nev: req.nev, elo: req.melyB?.elo, kepz: req.melyB?.kepz });
    const alap = Csepp.hosszuKell(kerdes) ? 2400 : 750, sz = req.dupla === true ? 2 : Math.max(1, Math.min(16, +req.dupla || 1)), maxT0 = Math.max(Math.min(Csepp.profil().max_tokens * Math.max(1, sz / Csepp.szorzo()), alap * sz), kit ? Math.round(Csepp.kepzeletSzo(req.melyB?.kepz ?? 1) * 2.8) + 200 : 0);
    w = await memBovit(w, sys, (req.hist || []).slice(-12).map(h => ({ ...h, content: HM.tiltMondatSzur(h.content, req.tilt || []).text || '…' })), maxT0, g);
    const messages = await Csepp.illeszt(w, sys, (req.hist || []).slice(-12).map(h => ({ ...h, content: HM.tiltMondatSzur(h.content, req.tilt || []).text || '…' })), maxT0), maxT = messages.maxTok || maxT0;
    g.lep('Gondolkodom…');
    const tiltK = req.tilt || [];
    const kerd = async (msgs, x = {}) => HM.ismetlesVag(Csepp.gondolatNelkul((await w.createChatCompletion({ messages: msgs, max_tokens: maxT, temperature: kit === 'kert' ? 0.85 : kit ? 0.75 : used.length ? 0 : 0.6, top_p: 0.9, frequency_penalty: 0.5, presence_penalty: 0.3, ...x }))?.choices?.[0]?.message?.content || '').trim());
    let text = '';
    try { text = await kerd(messages); } catch (e) { console.warn('közös gép – válasz:', e); }
    if (!text) text = await kerd([messages[0], ...messages.slice(-1)], { temperature: 0.8, frequency_penalty: 0, presence_penalty: 0 });
    g.kesz('Megírtam a választ');
    text = HM.tiltMondatSzur(text.replace(/^\s*(?:Hydra|Neptun)\s*:\s*/i, ''), tiltK).text || 'Erről a kérésedre nem beszélek.';
    return { text, gond: g.ment(), mem: used.slice(0, 8).map(m => m.id) };
  });
}
function gepRajz() {
  const masok = masGepek(), b = $('#gepBtn'), c = $('#gepDb');
  const k12 = masok.filter(x => x.v === '1.2').length;
  c.hidden = !masok.length; c.textContent = `🖥️ ${masok.length} közös gép${k12 ? ` · ${k12}× 1.2` : ''}`;
  b.hidden = !api.me.beta; b.classList.toggle('on', !!ado);
  b.textContent = ado && adoAll.hiba ? '⚠️ Megosztás: nem látszik' : ado ? `🖥️ Megosztva${adoAll.n ? ' · ' + adoAll.n : ''}${adoAll.fut ? ' · dolgozik' : adoAll.lap === 'note' ? ' · note-ot ír' : adoAll.lap === 'adat' ? ' · adatlapot ír' : adoAll.lap ? ' · témalapot ír' : ''}` : '🖥️ Gépem megosztása';
}
let adoZar = null;
async function adoValt() {
  if (ado) { ado(); ado = null; clearInterval(adoLapIv); adoLapIv = null; try { await adoZar?.release(); } catch (_) {} adoZar = null; store.set('hgws_hydra_ado', '0'); gepRajz(); toast('Megosztás kikapcsolva'); return; }
  if (!api.me.beta) return;
  toast('Betöltöm a modellt a megosztáshoz…');
  try { await loadKis(); } catch (e) { console.warn(e); toast('Nem sikerült betölteni a modellt'); return; }
  adoZar = await Csepp.ebren();   // a képernyő ne aludjon el, amíg megosztasz
  ado = api.adoIndit(api.me, tavoliGen, a => { if (a.hiba && a.hiba !== adoAll.hiba) toast(a.hiba === 'permission-denied' ? '⚠️ A géped nem látszik: a szerver nem engedi (béta címke vagy firestore.rules)' : a.hiba === 'resource-exhausted' ? '⚠️ A géped nem látszik: elfogyott a mai szerverkeret' : `⚠️ A géped nem látszik a többieknek (${a.hiba})`); adoAll = { ...adoAll, ...a }; gepRajz(); }, () => Csepp.v12() ? '1.2' : '1.1');
  clearInterval(adoLapIv); adoLapIv = setInterval(adoLapok, 60e3); setTimeout(adoLapok, 20e3);   // szabad idejében témalapot ír
  store.set('hgws_hydra_ado', '1'); gepRajz(); toast('🖥️ A géped megosztva – amíg ez a lap nyitva van, mások kérdéseire is válaszol');
}
$('#gepBtn').onclick = adoValt;
addEventListener('pagehide', () => { if (ado) ado(); });
addEventListener('pageshow', e => { if (e.persisted && ado) { ado = null; adoValt(); } });   // „vissza” gombbal visszatérve a megosztás újraindul
/* egy kérdés megválaszolása elejétől a végéig (vagy a félbehagyott válasz folytatása: foly) */
async function kisFut(t, foly = null) {
  const q = [...all].reverse().find(m => m.t === t && m.local && m.role === 'user'); if (!q) return;
  let zar = await felbeZar(q.id); if (!zar) { await wait(400); zar = await felbeZar(q.id); }   // az imént elengedett zár egy pillanatig még foglalt lehet
  if (!zar) { szunetRajz(t); return toast('Egy másik lapon már írom ezt a választ'); }
  try {
    const r = foly || { id: q.id, t, text: '', n: 0 }; r.all = 'fut'; felbe.set(t, r); felbeIr(r);
    const { out, d } = await kisProbal(t, foly); kisMentes = null;
    if (!out && (kisStop ? !kisVegleg : r.text)) {   // ⏹ egyszer (vagy nem sikerült a folytatás): szünetel, ▶-re innen megy tovább
      r.all = 'szunet'; if (kisGond?.t === t) r.gond = gondMent(kisGond.lista); felbeIr(r); d?.remove(); hideThinking(); $('#wake')?.remove();
      foglalt(false); szunetRajz(t); if (!kisStop) toast('Most nem sikerült folytatnom'); return;
    }
    if (!out && kisStop) return await felbeVege(t, d);
    felbeTorol(t); thread.querySelectorAll('.msg.szunet').forEach(x => x.remove());
    if (out) await kisVege(t, out, d); else showKisHiba(t);
  } finally { kisMentes = null; zar(); }
}
/* végleg abbahagyja: ami addig megíródott, megmarad */
async function felbeVege(t, d = null) {
  const r = felbe.get(t); if (!r) return; felbeTorol(t);
  thread.querySelectorAll('.msg.szunet').forEach(x => x.remove());
  if (kisGond?.t !== t) { kisGond = Object.assign(new Csepp.Gondolat(gondRajz), { t }); kisGond.lista = (r.gond || []).slice(); }
  gondCel = null; kisUsed = r.text ? (r.used || []).map(id => ({ id })) : []; kisKit = r.kit || false;
  await kisVege(t, ((r.text || '') + '\n\n⏹ *megállítva*').trim(), d, !!r.text); gombRajz();
}
async function felbeFolytat(t) {
  const r = felbe.get(t); if (!r || busyLocal) return;
  if (Csepp.mappaTamogatott()) await Csepp.mappaEngedely().catch(() => {});
  if (busyLocal) return; thread.querySelector('.szunjel')?.remove(); foglalt(true);
  try { await kisFut(t, r); } finally { foglalt(false); }
}
/* betöltéskor: a félbeszakadt válaszok visszatöltése; amit írás közben szakított meg az újratöltés, azt magától folytatja */
async function felbeIndul() {
  const L = []; try { for (const k of Object.keys(localStorage)) if (k.startsWith(FELBE)) { let r = null; try { r = JSON.parse(localStorage.getItem(k)); } catch (_) {}
    // csak ha a kérdés még megvan, és azóta sem kapott választ
    const u = r && all.filter(m => m.t === r.t).at(-1); if (!r || u?.id !== r.id || Date.now() - r.at > 7 * 864e5) { localStorage.removeItem(k); continue; } L.push(r); } } catch (_) { return; }
  L.sort((a, b) => b.at - a.at); let megy = null;
  for (const r of L) {
    if (r.all === 'fut') {
      let z = await felbeZar(r.id); if (!z) { await wait(800); z = await felbeZar(r.id); } if (!z) continue; z();   // egy másik lap épp írja
      // magától csak frissen, és ha legutóbb haladt (különben egy összeomló telefon körbe-körbe újraindítaná)
      if (!megy && !busyLocal && (r.var || !(r.n >= 1)) && Date.now() - r.at < (r.var ? 12 * 3600e3 : 30 * 60e3))   /* közös gépre várónál nincs összeomlás-veszély */ { r.n = (r.n || 0) + 1; megy = r; } else { r.all = 'szunet'; felbeIr(r); }
    }
    if (!felbe.has(r.t)) felbe.set(r.t, r);
  }
  if (megy && !busyLocal) { $('#connerr')?.remove(); megy.all = 'szunet'; szunetRajz(megy.t); thread.querySelector('.szunjel')?.remove(); foglalt(true); try { await kisFut(megy.t, megy); } finally { foglalt(false); } }
  else if (felbe.has(cur) && !busyLocal) { $('#connerr')?.remove(); szunetRajz(cur); }
}
async function kisProbal(t, foly = null) {
  let out = '', d = null; kisUtolsoHiba = ''; kisGond = Object.assign(new Csepp.Gondolat(gondRajz), { t }); gondCel = null;
  if (foly?.gond) kisGond.lista = foly.gond.slice();
  const tav = foly?.text && !Csepp.szigoruKozos() ? null : await kozosProbal(t); if (tav) return tav; if (kisStop) return { out: '', d: null };
  for (let k = 0; k < 3 && !out && !kisStop; k++) {
    try { ({ text: out, d } = await kisValasz(t, foly)); }
    catch (e) { console.warn('Hydra Csepp:', e); kisUtolsoHiba = String(e?.message || e || '').slice(0, 160);
      if (/válts Auto/.test(kisUtolsoHiba)) { await kisLeall(); break; }   // a választott futtatási hely nem megy – nincs értelme újrapróbálni
      const crash = /crash/i.test(kisUtolsoHiba);
      if (crash) Csepp.osszeomlott();   // összeomlott: újra, óvatosabb beállítással (pl. videókártya helyett processzoron)
      if (crash || !(kisKesz && k === 0)) await kisLeall(); }   // ha a modell már futott, előbb újra próbálja újratöltés nélkül
    $('#wake')?.remove();
    if (!out && d) { d.remove(); d = null; }
  }
  return { out, d };
}
/* nem sikerült elindítani a modellt: nincs kamu válasz, csak újrapróbálás */
function showKisHiba(t, cim = 'Most nem sikerült elindulnom') {
  hideThinking();
  const d = document.createElement('div'); d.className = 'connerr'; d.id = 'connerr';
  d.innerHTML = `<span class="ce">⚠️</span><div><b>${esc(cim)}</b>${kisUtolsoHiba ? `<span style="opacity:.55;font-size:12px">${esc(kisUtolsoHiba)}</span>` : ''}<button id="kisUjra">Újraküldés</button></div>`;
  d.querySelector('#kisUjra').onclick = () => { d.remove(); kisUjra(t); };
  if (cur === t) { thread.appendChild(d); toBottom(); }
}
async function kisVege(t, out, d, valasz = true) {
  out = String(out).replace(/^\s*(?:Hydra|Neptun)\s*:\s*/i, '');
  if (valasz) { const ti = HM.ismetlesVag(out); if (ti && ti.length < out.length) out = ti; }   // beragadt ismétlés ki
  if (valasz) { const sz = HM.tiltMondatSzur(out); if (sz.db) { out = sz.text || 'Erről a kérésedre nem beszélek.'; kisGond?.info?.(`Kihagytam ${sz.db} mondatot (Pontosítás)`); } }   // a kis modell néha a saját nevével kezdi
  const a = { id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), role: 'ai', text: out, at: Date.now(), t, local: true };
  if (valasz && kisUsed.length) a.mem = kisUsed.map(m => m.id);
  if (valasz && kisKit) a.kit = true;
  const g = kisGond?.t === t ? kisGond : null; if (g && valasz) a.gond = gondMent(g.lista);
  helyi.push(a); all.push(a); saveHelyi();
  if (cur === t) {
    if (d && d.isConnected) aiDone(d, out); else { await addAI(out, false); d = thread.querySelector('.msg.ai:last-of-type'); }
    if (d) { d._msg = a; if (a.gond) { gondCel = d; gondBlokk(d.querySelector('.gond'), g.lista, false); } }
    lastRole = 'ai'; hideThinking(); toBottom(); magatolMond(d);
  }
  if (!valasz) return;
  const usedIds = kisUsed.map(m => m.id); HM.hasznalt(usedIds); kisUsed = []; miniVillant(usedIds);
  const q = [...all].reverse().find(m => m.t === t && m.local && m.role === 'user')?.text || '';
  // összefoglalóból / áttekintésből nem lesz automatikus emlék (a modell tévedései ne kerüljenek be); kérésre („jegyezd meg”) igen
  if (!/⏹ \*megállítva\*$/.test(out) && !(HM.osszefoglaloE(q) && !HM.kertEmlek(q)) && !Csepp.regi() && (api.me.reg || (api.me.vendeg && HM.kertEmlek(q))) && (HM.kertEmlek(q) || HM.fuggoVan('h:' + a.t) || (!a.kit && (HM.erdemes(q) || HM.ujTema(mems, q))))) emlekFormal(a, q, usedIds, g);   // kitalált válaszból nem lesz magától emlék   // önálló mérlegelés csak érdemi üzenetnél   // a Harmat (régi modell) nem alkot emléket   // vendégnél csak kérésre (a keret miatt)
}
/* a válasz után: ha kérték („jegyezd meg…”), elmenti; különben a Hydra maga mérlegeli, van-e megjegyzendő tény */
async function emlekFormal(a, q, usedIds = [], g = null) {
  const vege = txt => { g?.kesz(txt); if (g) { a.gond = gondMent(g.lista); saveHelyi(); } };
  try {
    const l = await memek(), kert = HM.kertEmlek(q), f = kert ? null : HM.fuggoVesz('h:' + a.t);
    const ujT = !kert && !f && HM.ujTema(l, q);
    g?.lep(kert ? 'Megjegyzem, amit kértél…' : f ? 'Beépítem a válaszodat…' : ujT ? 'Új téma – mérlegelem, mit érdemes megjegyezni…' : 'Mérlegelem, mit érdemes megjegyezni…');
    let lista;
    if (kert) lista = [`${api.me.name}: „${kert}”`];
    else if (f) lista = HM.emlekMondatok(await Csepp.emlekTisztaz(api.me.name, f.kerdes, f.valasz, f.aiKerdes, q, kisPeldany), 1);
    else {
      const nyers = await Csepp.emlekKivon(api.me.name, q, a.text, kisPeldany, { uj: ujT }), k = HM.visszakerdes(nyers);
      if (k) {   // bizonytalan: nem talál ki semmit, inkább visszakérdez (a következő üzenet a tisztázás)
        HM.fuggoBeallit('h:' + a.t, { kerdes: q, valasz: a.text, aiKerdes: k });
        a.text += `\n\n🧠 ${k}`; saveHelyi();
        const d = [...thread.querySelectorAll('.msg.ai')].find(x => x._msg === a); if (d) aiDone(d, a.text);
        return vege('Kérdésem van, mielőtt megjegyezném');
      }
      lista = HM.emlekMondatok(nyers);
    }
    if (!lista.length) return vege(f ? 'A válaszod alapján nem jegyzek meg semmit' : 'Nem találtam megjegyezni valót');
    const uj = [], ids = [], valt = [];
    // mély gondolkodásban a Hydra mérlegeli: új emlék, vagy egy meglévő felülírása / összevonása (információvesztés nélkül)
    const dont = HM.mely() && kisPeldany && !api.me.vendeg ? (x, r) => Csepp.emlekDont(x, r, { m: kisPeldany }) : null;
    for (const text of lista) {
      if (HM.vanMar(l, text) || uj.some(u => HM.vanMar([{ text: u }], text))) continue;
      if (dont) g?.lep('Mérlegelem, felülír-e vagy összevon valamit…');
      const r = await HM.mentDontve({ mems: l, text, dont,
        add: t => api.memAdd({ text: t, nev: api.me.name, src: kert ? 'kert' : 'auto', hol: 'hydra', msg: a.id, k: HM.kezdoKotesek(l, t, usedIds) }),
        felulir: (m, t) => api.memFelulir(m, t), osszevon: (c, tb, t) => api.memOsszevon(c, tb, t) });
      if (r.id) { a.mem = [...(a.mem || []), r.id]; ids.push(r.id); }
      if (r.mit !== 'uj') valt.push(r.mit === 'felulir' ? 'Felülírtam egy régebbi emléket: „' + r.text.slice(0, 80) + '”' : `Összevontam ${r.n} rokon emlékkel: „${r.text.slice(0, 80)}”`);
      uj.push(r.text);
    }
    HM.egyutt(ids);   // az együtt született emlékek eleve összekötve
    for (const v of valt) g?.info(v);
    if (!uj.length) return vege('Ezt már tudtam');
    if (uj.length > 1) { g?.kesz(`${uj.length} dolgot jegyeztem meg`); for (const t of uj) g?.info(t.length > 90 ? t.slice(0, 88) + '…' : t); return vege(); }
    vege('Megjegyeztem: „' + (uj[0].length > 90 ? uj[0].slice(0, 88) + '…' : uj[0]) + '”');
  } catch (e) { console.warn('Hydra emlék:', e); vege('Nem sikerült elmenteni az emléket'); }
}
/* „jegyezd meg …” kérdés nélkül: modell nélkül, biztosan – elmenti, és megmondja, mit jegyzett meg */
const elozoKerdes = (t, q) => { const l = all.filter(m => m.t === t && m.local && m.role === 'user'); const i = l.map(m => m.text).lastIndexOf(q); return (i > 0 ? l[i - 1] : l[l.length - 2])?.text || ''; };
async function kertValasz(t, q) {
  const g = kisGond = Object.assign(new Csepp.Gondolat(gondRajz), { t }); gondCel = null;
  const harmat = Csepp.regi();   // a Harmat (régi modell) nem alkothat emléket
  const a = { id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), role: 'ai', text: '', at: Date.now(), t, local: true };
  const kert = HM.kertEmlek(q, elozoKerdes(t, q)); let out;
  g.lep('Megjegyzem, amit kértél…');
  const tele = `Vendég fiókként legfeljebb ${HM.VENDEG_MAX} emléket menthetsz, és ez már betelt. Regisztrálj, és akkor korlátlanul megjegyzem, amit kérsz!`;
  if (harmat) { g.kesz('Én nem menthetek emléket'); out = 'Én már nem tudok emlékeket menteni – ezt kérd a Hydrától! 🌿'; }
  else if (!api.me.reg && !api.me.vendeg) { g.kesz('Nem menthetek emléket'); out = 'Most nem tudok megjegyezni semmit. Jelentkezz be, és utána megjegyzem!'; }
  else try {
    const l = await memek(), text = `${api.me.name}: „${kert}”`;
    if (HM.vanMar(l, text)) { g.kesz('Ezt már tudtam'); out = `Ezt már tudom: „${kert}” 😊`; }
    else if (api.me.vendeg && await api.memKeret() >= HM.VENDEG_MAX) { g.kesz('Betelt a vendégkeret'); out = tele; }
    else {
      const id = await api.memAdd({ text, nev: api.me.name, src: 'kert', hol: 'hydra', msg: a.id, k: HM.kezdoKotesek(l, text, []) });
      if (id) a.mem = [id];
      g.kesz('Megjegyeztem: ' + text); out = `Rendben, megjegyeztem: „${kert}” 🧠`;
      if (api.me.vendeg) { const marad = HM.VENDEG_MAX - await api.memKeret(); g.info(`Vendégkeret: még ${marad} / ${HM.VENDEG_MAX}`); out += `\n\nVendég fiókként korlátozott a kapacitásod: ${marad ? `még ${marad} emléket menthetsz` : 'ez volt az utolsó menthető emléked'} (összesen ${HM.VENDEG_MAX}).`; }
    }
  } catch (e) { console.warn('Hydra emlék:', e); g.kesz(e?.code === 'vendeg-tele' ? 'Betelt a vendégkeret' : 'Nem sikerült elmenteni az emléket'); out = e?.code === 'vendeg-tele' ? tele : 'Most nem sikerült elmentenem, próbáld újra egy kicsit később.'; }
  a.text = out; a.gond = gondMent(g.lista);
  helyi.push(a); all.push(a); saveHelyi();
  if (cur === t) {
    await addAI(out, false); const d = thread.querySelector('.msg.ai:last-of-type');
    if (d) { d._msg = a; gondCel = d; gondBlokk(d.querySelector('.gond'), g.lista, false); }
    lastRole = 'ai'; hideThinking(); toBottom(); magatolMond(d);
  }
}
let kisTiltMegj = '';
/* „ezekből alkoss emlékeket”: az előző üzenet (bárkié) fontos történéseiből emlékek – a modell gyűjti ki, a forrásban nem szereplő
   nevet / számot tartalmazó pontok kimaradnak; mély gondolkodásban a meglévőkkel össze is vonhat; az együtt születettek össze vannak kötve */
async function alkossValasz(t, q, sajatId) {
  const g = kisGond = Object.assign(new Csepp.Gondolat(gondRajz), { t }); gondCel = null; showThinking();
  const a = { id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), role: 'ai', text: '', at: Date.now(), t, local: true };
  // az előző (felhasználói) üzenet – a Hydra saját válaszaiból nem alkot emléket (ne kerüljenek be a tévedései)
  const l = all.filter(m => m.t === t && m.text && m.role === 'user' && m.id !== sajatId), prev = l[l.length - 1] || null;
  let out;
  if (Csepp.regi()) { g.lep('…'); g.kesz('Én nem írhatok emléket'); out = 'Én már nem tudok emlékeket alkotni – ezt kérd a Hydrától! 🌿'; }
  else if (!api.me.reg || api.me.vendeg) { g.lep('…'); g.kesz('Nem alkothatok emléket'); out = 'Több emléket egyszerre csak bejelentkezett (nem vendég) fiókkal lehet készíttetni.'; }
  else if (!prev || String(prev.text).length < 20) { g.lep('Keresem az előző üzenetet…'); g.kesz('Nincs miből'); out = 'Nem találok előző üzenetet, amiből emlékeket alkothatnék.'; }
  else if (Csepp.szigoruKozos() && !kisPeldany) { g.lep('…'); g.kesz('Ehhez ezen az eszközön kellene futnom'); out = 'Emlékeket kigyűjteni csak a saját modellemmel tudok, a telefonod viszont közös gépre van állítva. Ha szeretnéd, állítsd át a Futtatást erre az eszközre.'; }
  else try {
    if (!kisPeldany) g.lep('Felébredek – betöltöm a modellt…');
    const w = await loadKis();
    if (g.aktiv?.txt.startsWith('Felébredek')) g.kesz(`Felébredtem (${Csepp.hol() || 'kész'})`);
    const nyers = await Csepp.emlekekSzovegbol(prev.text, { m: w, g, nev: api.me.name });
    const jo = nyers.filter(x => HM.forrasban(x, prev.text)).map(x => HM.normalizal(x)).filter(Boolean), kimaradt = nyers.length - jo.length;
    if (kimaradt) g.info(`${kimaradt} pont kimaradt: olyan nevet vagy számot írt bele, ami nincs a szövegben`);
    const ml = await memek(), dont = HM.mely() ? (x, r) => Csepp.emlekDont(x, r, { m: w }) : null, ids = [], kesz = [];
    for (const text of jo) {
      if (HM.vanMar(ml, text) || kesz.some(k => HM.vanMar([{ text: k }], text))) continue;
      const r = await HM.mentDontve({ mems: ml, text, dont,
        add: x => api.memAdd({ text: x, nev: api.me.name, src: 'kert', hol: 'hydra', msg: a.id, k: HM.kezdoKotesek(ml, x, []) }),
        felulir: (m, x) => api.memFelulir(m, x), osszevon: (c, tb, x) => api.memOsszevon(c, tb, x) });
      if (r.id) ids.push(r.id); kesz.push(r.mit === 'uj' ? r.text : `${r.text} (${r.mit === 'felulir' ? 'egy régit frissítettem' : 'régiekkel összevonva'})`);
    }
    HM.egyutt(ids); a.mem = ids.slice(0, 8);
    g.kesz(kesz.length ? `${kesz.length} emléket alkottam` : 'Nem lett új emlék');
    out = kesz.length ? `Ezeket jegyeztem meg 🧠\n\n${kesz.map(x => '- ' + x).join('\n')}` : (nyers.length ? 'Amit találtam, azt már tudtam – nem lett új emlék.' : 'Nem találtam benne olyat, amiből érdemes emléket alkotni.');
  } catch (e) { console.warn('Hydra – emlékek alkotása:', e); g.kesz('Nem sikerült'); out = 'Most nem sikerült emlékeket alkotnom, próbáld újra egy kicsit később.'; }
  a.text = out; a.gond = gondMent(g.lista);
  helyi.push(a); all.push(a); saveHelyi();
  if (cur === t) {
    await addAI(out, false); const d = thread.querySelector('.msg.ai:last-of-type');
    if (d) { d._msg = a; gondCel = d; gondBlokk(d.querySelector('.gond'), g.lista, false); }
    lastRole = 'ai'; hideThinking(); toBottom(); magatolMond(d);
  }
}
async function tiltValasz(t, v, tk) {
  const g = kisGond = Object.assign(new Csepp.Gondolat(gondRajz), { t }); gondCel = null;
  const a = { id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), role: 'ai', text: '', at: Date.now(), t, local: true };
  g.lep('Beállítom, mit kerüljek…'); g.kesz(`Kerülendők: ${HM.tiltLista().join(', ') || '–'}`);
  a.text = HM.tiltValaszSzoveg(v, tk); a.gond = gondMent(g.lista);
  helyi.push(a); all.push(a); saveHelyi();
  if (cur === t) {
    await addAI(a.text, false); const d = thread.querySelector('.msg.ai:last-of-type');
    if (d) { d._msg = a; gondCel = d; gondBlokk(d.querySelector('.gond'), g.lista, false); }
    lastRole = 'ai'; hideThinking(); toBottom(); magatolMond(d);
  }
}
/* „frissítsd az emlékem: …” – csak a saját maga által megadott emléket; ha a modell már fut, a régiből megtartja, ami még igaz */
async function frissitValasz(t, q) {
  const g = kisGond = Object.assign(new Csepp.Gondolat(gondRajz), { t }); gondCel = null;
  const a = { id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), role: 'ai', text: '', at: Date.now(), t, local: true };
  const tart = HM.frissitTartalom(q); let out;
  g.lep('Megkeresem az emlékedet…');
  if (Csepp.regi()) { g.kesz('Én nem írhatok emléket'); out = 'Én már nem tudok emlékeket módosítani – ezt kérd a Hydrától! 🌿'; }
  else if (!api.me.reg || api.me.vendeg) { g.kesz('Nem módosíthatok emléket'); out = 'Emléket frissíteni csak bejelentkezett (nem vendég) fiókkal lehet.'; }
  else if (tart.length < 4) { g.kesz('Nem derült ki, mire frissítsem'); out = 'Mire frissítsem? Írd így: „frissítsd az emlékem: …” és utána az új információt.'; }
  else try {
    const l = await memek(), m = HM.sajatEmlek(l, api.me.uid, tart), ujK = `${api.me.name}: „${tart}”`;
    if (!m) {
      g.kesz('Nem találtam hozzá saját emléket');
      const id = await api.memAdd({ text: ujK, nev: api.me.name, src: 'kert', hol: 'hydra', msg: a.id, k: HM.kezdoKotesek(l, ujK, []) }); if (id) a.mem = [id];
      out = `Nem találtam olyan emléket, amit te adtál meg erről, ezért újként jegyeztem meg: „${tart}” 🧠`;
    } else {
      g.kesz('Megtaláltam: „' + (m.text.length > 90 ? m.text.slice(0, 88) + '…' : m.text) + '”');
      let uj = '';
      if (kisPeldany) { g.lep('Frissítem…'); uj = HM.osszefuzEllenoriz([tart], await Csepp.emlekFrissit(m.text, tart, kisPeldany)) || ''; }
      uj = uj || ujK;
      const regi = m.text; await api.memFelulir(m, uj); a.mem = [m.id];
      g.kesz('Frissítettem: „' + (uj.length > 90 ? uj.slice(0, 88) + '…' : uj) + '”');
      out = `Frissítettem az emlékedet 🧠

Régi: „${regi}”
Új: „${uj}”`;
    }
  } catch (e) { console.warn('Hydra emlékfrissítés:', e); g.kesz('Nem sikerült'); out = 'Most nem sikerült frissítenem, próbáld újra egy kicsit később.'; }
  a.text = out; a.gond = gondMent(g.lista);
  helyi.push(a); all.push(a); saveHelyi();
  if (cur === t) {
    await addAI(out, false); const d = thread.querySelector('.msg.ai:last-of-type');
    if (d) { d._msg = a; gondCel = d; gondBlokk(d.querySelector('.gond'), g.lista, false); }
    lastRole = 'ai'; hideThinking(); toBottom(); magatolMond(d);
  }
}
async function kisUjra(t) {
  if (busyLocal) return; foglalt(true);
  try {
    const q = [...all].reverse().find(m => m.t === t && m.local && m.role === 'user')?.text || '';
    if (HM.frissitKert(q)) return await frissitValasz(t, q);
    if (HM.kertCsak(q, elozoKerdes(t, q))) return await kertValasz(t, q); await kisFut(t); }
  finally { foglalt(false); }
}
async function sendLocal(text) {
  if (felbe.has(cur)) await felbeVege(cur);   // szünetelő válasz mellett új kérdés: a régi ott marad, ahol tartott
  foglalt(true); input.value = ''; autosize();
  const t = cur;
  const u = { id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), role: 'user', text, at: Date.now(), t, local: true };
  helyi.push(u); all.push(u); saveHelyi();
  addUser(text); lastRole = 'user'; drawThreads(); toBottom();
  try {
    // „ne beszélj X-ről” → X a kerülendők közé (és vissza); ha más kérdés nincs az üzenetben, csak ezt nyugtázza
    const tk = HM.tiltKeres(text);
    if (tk.add.length || tk.del.length) { const v = HM.tiltKalibral(tk); pontRajz(); if (!tk.marad) return await tiltValasz(t, v, tk); kisTiltMegj = HM.tiltValaszSzoveg(v, tk); }
    if (HM.alkossKert(text)) return await alkossValasz(t, text, u.id);
    if (HM.frissitKert(text)) return await frissitValasz(t, text);
    if (HM.kertCsak(text, elozoKerdes(t, text))) return await kertValasz(t, text);
    if (mobilGep && !kisKesz && store.get(KIS_OK) !== '1' && !(await Csepp.letoltve()) && !(await kozosKell()) && !(await kerdezLetolt(t))) {
      await kisVege(t, 'Rendben, most nem töltöm le. Letöltés nélkül nem tudok válaszolni – ha meggondolod, kérdezz újra.', null, false); return;
    }
    await kisFut(t);
  } finally { foglalt(false); }
}

/* ============================================================
   TULAJ VEZÉRLŐPULT
   ============================================================ */
const QUICK = ['Ez egy nagyon jó kérdés! 🤔', 'Mint egy nagy nyelvi modell, erre nem tudok egyértelmű választ adni.', 'Sajnálom, ebben a témában nem tudok segíteni.',
  'Elemzésem szerint a válasz: **igen**.', 'Átfogalmaznád a kérdést, hogy pontosabb választ adhassak?', 'Psszt… valójában nem AI vagyok, hanem Hgery. 😄'];
let chats = [], sel = null, offMsgs = null, lastSeenAt = {}, firstChats = true, online = false, beat = null;
const nick = c => (c.name || 'Látogató') + ' #' + c.id.slice(0, 4).toUpperCase();

$('#quick').innerHTML = QUICK.map((q, i) => `<button data-i="${i}">${esc(q.length > 34 ? q.slice(0, 32) + '…' : q)}</button>`).join('');
$('#quick').onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = $('#reply'); r.value += (r.value ? ' ' : '') + QUICK[b.dataset.i]; r.focus(); };

/* ---------- automata válasz a gépen futó modellel (Hydra-híd: tools/hydra-hid.mjs) ----------
   Bekapcsolva a lap figyeli a megválaszolatlan beszélgetéseket, a helyi közvetítőtől kér választ, és a Hydra nevében
   elküldi. A jelenlétbe (meta/hydra.ai) csak akkor kerül be, ha a közvetítő és a modell tényleg elérhető. */
let aiOn = false, aiOk = false, aiRule = true, aiTimer = null, aiRelease = null, aiQueue = Promise.resolve(), aiIrtam = false;
const aiBusy = new Set(), aiTries = {};
/* AI menü – főkapcsoló (közös a tulajnak és Zerónak, a meta/hydra.mod mezőben):
     'ember' – mi válaszolunk kézzel; a látogató türelmesen vár (nincs csatlakozási hiba), értesítés megy minden kérdésről
     'ai'    – a gépen futó modell válaszol (ahol a „Modell ezen a gépen” be van kapcsolva és a híd elérhető);
               ha sehol nem fut, a látogató „Csatlakozási hibát” lát
   Amíg az új firestore.rules nincs közzétéve, a kapcsoló csak ezen a gépen él (localStorage). */
let mod = store.get('hgws_hydra_mod') === 'ember' ? 'ember' : 'ai', stA = null;
const aiActive = () => online && mod === 'ai' && aiOn && aiOk;
// a modell máshol (pl. Zero gépén) fut és él
const aiMashol = () => !aiActive() && !!(stA && stA.ai && Date.now() - ms(stA.aiAt || stA.at) < ELO_MS);
function drawAi() {
  const ai = mod === 'ai', fut = aiActive() || aiMashol();
  const b = $('#aiMenuBtn');
  b.classList.toggle('on', ai ? fut : true); b.classList.toggle('warn', ai && !fut); b.classList.toggle('ember', !ai);
  $('#ait').textContent = !ai ? 'Mi válaszolunk' : aiActive() ? 'AI válaszol' : aiMashol() ? 'AI válaszol (másik gép)' : 'AI: nem fut sehol';
  for (const x of document.querySelectorAll('#modSeg button')) x.classList.toggle('on', x.dataset.m === mod);
  $('#modNote').textContent = !ai ? 'A beérkező kérdésekre ti válaszoltok kézzel. A látogató addig „gondolkodást” lát, nem kap csatlakozási hibát.'
    : aiActive() ? 'A kérdésekre a gépeden futó modell válaszol. Kézzel közben is beleírhatsz.'
    : aiMashol() ? 'A modell egy másik gépen fut és válaszol (pl. Zero gépén).'
    : 'Most egyik gépen sem fut a modell – a látogatók „Csatlakozási hibát” látnak. Kapcsold be lent, vagy kapcsold a főkapcsolót „Mi” állásba.';
  $('#modNote').classList.toggle('bad', ai && !fut);
  const t = $('#aiBtn'); t.classList.toggle('on', aiOn); t.setAttribute('aria-checked', String(aiOn));
  $('#hidTxt').textContent = !aiOn ? 'Ki · Hydra-híd (node tools/hydra-hid.mjs)' : !aiOk ? 'Nincs kapcsolat a Hydra-híddal' : 'Kapcsolódva' + (hidModell ? ' · ' + hidModell : '') + (ai ? '' : ' · most pihen');
  $('#hidTxt').classList.toggle('bad', aiOn && !aiOk);
  $('#releBtn').hidden = !(aiOn && !aiOk);
  $('#ruleWarn').hidden = aiRule;
}
function beatNow() {
  const ai = aiActive(), volt = aiIrtam;
  aiIrtam = ai;
  return Promise.resolve(api.setOnline(online, ai, volt && !ai)).then(r => { if (typeof r === 'boolean' && r !== aiRule) { aiRule = r; drawAi(); } });
}
async function setMod(m) {
  if (m === mod) return;
  mod = m; store.set('hgws_hydra_mod', m); drawAi();
  try { const ok = await api.setMod(m); if (ok === false) { aiRule = false; drawAi(); } }
  catch (e) { toast('Nem sikerült menteni: ' + (e.code || e.message)); }
  toast(m === 'ai' ? '🤖 Mostantól az AI válaszol' : '👤 Mostantól ti válaszoltok');
  beatNow();
  if (m === 'ai') aiSweep();
}
let hidModell = '', hidAlap = null;   // hidAlap: a hídba épített alap személyiségek { ultra, neptun }
/* Neptun emlékkerete: ennyi karakternyi emléket + témalapot kap egy kérdéshez (kb. 20 mp feldolgozás a gépen futó modellnek).
   hidEmlekMax: amennyit a híd fogad az „emlek” mezőben – 0, amíg a híd régi (akkor a régi, 5 emlékes út él). */
const NEPTUN_EMLEK_KERET = 10000;
let hidEmlekMax = 0;
/* A híd elérése. Először közvetlenül (fetch); ha a böngésző ezt nem engedi (Opera, Brave: a weboldal nem hívhatja a
   saját gépet), akkor a hídról betöltött kis reléablakon át, postMessage-dzsel – azt a böngészők nem tiltják. */
let direkt = Q.has('rele') ? false : null, rele = null, releN = 0;
const releWait = new Map();
addEventListener('message', e => {
  if (e.origin !== HID || !e.data || e.data.hydra !== 1) return;
  // a reléablak kész: ha a közvetlen út (még) nem bizonyított, innentől rajta megy minden, várakozás nélkül
  if (e.data.type === 'kesz') { rele = e.source; if (aiOn && !aiOk) { if (direkt !== true) direkt = false; aiCheck(); } return; }
  const w = releWait.get(e.data.id); if (!w) return;
  releWait.delete(e.data.id); clearTimeout(w.t); w.res(e.data);
});
function releCall(type, body, ms) {
  return new Promise((res, rej) => {
    const id = ++releN, t = setTimeout(() => { releWait.delete(id); rej(new Error('a reléablak nem válaszol')); }, ms);
    releWait.set(id, { res, t });
    try { rele.postMessage({ hydra: 1, id, type, body }, HID); } catch (e) { clearTimeout(t); releWait.delete(id); rej(e); }
  });
}
async function hid(type, body) {
  if (direkt !== false) {
    // van böngésző (Opera), ami a tiltott kérést nem utasítja el, hanem válasz nélkül lógva hagyja: ezért az időkorlát
    const ac = new AbortController(), to = type === 'health' ? setTimeout(() => ac.abort(), 3500) : 0;
    try {
      const r = type === 'health' ? await fetch(HID + '/health', { cache: 'no-store', signal: ac.signal })
        : await fetch(HID + '/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await r.json();
      clearTimeout(to); direkt = true;
      if (rele && !rele.closed) { try { rele.close(); } catch (_) {} rele = null; }   // megy közvetlenül: a reléablak nem kell
      return { ok: r.ok, status: r.status, data };
    } catch (e) { clearTimeout(to); if (direkt) throw e; direkt = false; }
  }
  if (!rele || rele.closed) throw new Error('nincs kapcsolat a híddal');
  return releCall(type, body, type === 'health' ? 6000 : 240e3);
}
function openRele() {
  if (rele && !rele.closed) return true;
  if (window.crossOriginIsolated) { store.set('hgws_hydra_szal', '0'); try { sessionStorage.removeItem('hgws_coi_ujra'); } catch (_) {} toast('A vezérlőpult hídjához kikapcsolom a többszálú futást – újratöltöm'); setTimeout(() => location.reload(), 1200); throw new Error('többszálú mód: a reléablak nem nyitható'); }
  rele = window.open(HID + '/rele', 'hydra-rele', 'popup,width=440,height=300');
  if (!rele) toast('Engedélyezd a felugró ablakot ennél az oldalnál, majd kapcsold be újra.');
  return !!rele;
}
async function aiCheck() {
  let ok = false;
  if (aiOn) try { const r = await hid('health'); ok = r.ok && r.data?.ok === true; hidModell = String(r.data?.model || '').slice(0, 40); if (r.data?.alap) hidAlap = r.data.alap; hidEmlekMax = ok ? Math.max(0, Math.min(+r.data?.emlekMax || 0, NEPTUN_EMLEK_KERET)) : hidEmlekMax; } catch (_) {}
  if (aiOn && ok) store.set('hgws_hydra_rele', direkt === false ? '1' : '0');
  const ch = ok !== aiOk; aiOk = ok; drawAi();
  if (ch && online) beatNow();
  if (ok) aiSweep();
}
async function aiSet(v) {
  // egyszerre csak egy lapon mehet, különben két válasz születne ugyanarra a kérdésre
  if (v && navigator.locks) {
    const got = await new Promise(res => navigator.locks.request('hgws-hydra-ai', { ifAvailable: true }, l => { if (!l) { res(false); return; } res(true); return new Promise(r => { aiRelease = r; }); }));
    if (!got) { toast('Az automata válasz egy másik lapon már be van kapcsolva.'); v = false; }
  }
  if (!v) { aiRelease?.(); aiRelease = null; }
  aiOn = v; store.set('hgws_hydra_ai', v ? '1' : '0');
  clearInterval(aiTimer); if (v) aiTimer = setInterval(aiCheck, 20e3);
  if (v) direkt = releKell() ? false : null;
  await aiCheck();
  if (v && aiOn && !aiOk && direkt === false) store.set('hgws_hydra_rele', '1');
}
// kell-e reléablak ezen a gépen: igen, ha legutóbb is azon át ment (vagy ?rele); '0' = a közvetlen út bizonyítottan megy
const releKell = () => Q.has('rele') || store.get('hgws_hydra_rele') === '1';
/* AI menü megnyitása / bezárása */
$('#aiMenuBtn').onclick = e => { e.stopPropagation(); $('#aiMenu').hidden = !$('#aiMenu').hidden; drawAi(); };
$('#aiMenu').onclick = e => e.stopPropagation();
document.addEventListener('click', () => { const m = $('#aiMenu'); if (m) m.hidden = true; });
$('#modSeg').onclick = e => { const b = e.target.closest('button[data-m]'); if (b) setMod(b.dataset.m); };
// „Modell ezen a gépen”: ezen a gépen fut-e a Hydra-híd + Ollama (a régi „Qwen” gomb)
$('#aiBtn').onclick = () => {
  const v = !aiOn;
  // A reléablakot a kattintás pillanatában, várakozás nélkül kell megnyitni, különben a böngésző felugróként letiltja.
  // Ha a közvetlen út megy, a hid() magától becsukja.
  if (v && store.get('hgws_hydra_rele') !== '0') openRele();
  if (!v && rele && !rele.closed) { try { rele.close(); } catch (_) {} rele = null; }
  aiSet(v);
};
// „nincs kapcsolat”: újrapróbálás, szükség esetén a reléablakon át
$('#releBtn').onclick = () => { openRele(); direkt = null; aiCheck(); };
/* Sorban állás: egyszerre egy válasz készül (aiMost), a többi érkezési sorrendben vár (aiSor). A várakozó látogató a saját
   fő dokumentumának lastText mezőjéből tudja meg, hányadik (⏳2 … = ketten vannak előtte) – ehhez nem kell új szabály. */
const aiSor = []; let aiMost = null;
const sorNelkul = s => String(s || '').replace(SOR_RE, '');
function aiSweep() {
  if (!aiActive()) return;
  for (const c of [...chats].reverse()) {   // a legrégebbi kérdés kerül előre
    const key = c.id + ':' + ms(c.lastAt);
    // amire már ment válasz (🤖), ami 15 percnél régebbi, amin épp dolgozunk / ami már vár, vagy ami kétszer nem sikerült: kimarad
    if (String(c.lastText || '').startsWith('🤖 ') || Date.now() - ms(c.lastAt) > 15 * 60e3 || aiBusy.has(c.id) || (aiTries[key] || 0) >= 2) continue;
    aiBusy.add(c.id); aiSor.push({ id: c.id, c, key });
  }
  aiJelez(); aiPump(); aiqPump();
}
/* Neptun is a Hydra közös emlékeiből dolgozik: a kérdéshez illő néhány emlék a kérdés elé kerül */
async function neptunEmlek(q, hol, nev = '', tilt = []) {
  try {
    const ml = HM.tiltSzur(await Promise.race([memek(), new Promise(r => setTimeout(() => r(mems), 3000))]), tilt);
    const l = HM.valaszhoz(ml, q, { hol, n: 5, nev });
    HM.hasznalt(l.map(m => m.id));
    // mindig tudja, hogy van emlékezete – akkor is, ha ehhez a kérdéshez egyik sem illik
    const kit = HM.kitalalUtasitas(HM.lefedettseg(ml, q), Csepp.kepzeletSzo());
    return '[' + HM.tudat(ml.length) + (l.length ? ' Ehhez a kérdéshez ezek tartoznak:]\n' + l.map(m => '- ' + HM.aiSzoveg(m).slice(0, 600)).join('\n') : ' Ehhez a kérdéshez egyik sem illik.]') + (kit ? '\n[' + kit.trim() + ']' : '') + '\n\n';
  } catch (_) { return ''; }
}
/* Bővített előhívás (ha a híd fogadja az „emlek” mezőt): ugyanazt kapja, amit a böngészőben futó Hydra –
   részletes / „mit tudsz róla” kérdésnél sok emléket (a keretig), egyébként a legjobb nyolcat, mellé a hiteles témalapokat.
   Vissza: { elo: a kérdés elé kerülő szöveg (régi híd), emlek: a híd „emlek” mezőjébe kerülő blokk (új híd) } */
/* a kérdésben / az emlékekben szereplők adatlapjai a rendszerutasításhoz (a Pontosítás tiltólistája itt is érvényes) */
async function adatlapok(kerdes, used, tilt = [], keret = 2500) {
  try {
    const l = await Promise.race([Promise.resolve().then(() => api.adatokKerdeshez(kerdes, used)), new Promise(r => setTimeout(() => r([]), 4000))]);
    const b = ADL.blokk(l.filter(x => !tilt.length || !HM.tiltottSzoveg([x.nev, ...(x.nevek || [])].join(', '), tilt)), kerdes, used, keret);
    return b.blokk && tilt.length ? { ...b, blokk: HM.tiltMondatSzur(b.blokk, tilt).text } : b;
  } catch (e) { console.warn('adatlapok:', e); return { blokk: '', nevek: [], kozvetlen: 0 }; }
}
async function neptunEm(q, hol, nev = '', tilt = []) {
  const tiltU = tilt.length ? `\nA kérdező kérésére ezekről SEMMIT ne írj, a nevüket se említsd: ${tilt.join(', ')}.` : '';
  if (!hidEmlekMax) { const e = await neptunEmlek(q, hol, nev, tilt); return { elo: e + (tiltU ? '[' + tiltU.trim() + ']\n\n' : ''), emlek: '' }; }
  try {
    const ml = HM.tiltSzur(await Promise.race([memek(), new Promise(r => setTimeout(() => r(mems), 3000))]), tilt);
    const nagy = HM.sokKell(ml, q), l = HM.valaszhoz(ml, q, nagy ? { hol, nev, bov: true, max: 80 } : { hol, nev, n: 8 });
    let lap = '';
    try { lap = HM.tiltMondatSzur(HM.lapBlokk(await Promise.race([api.lapokKerdeshez(q), new Promise(r => setTimeout(() => r([]), 4000))]), q, Math.round(hidEmlekMax * 0.4)).blokk, tilt).text; } catch (e) { console.warn('Neptun témalap:', e); }
    const adl = await adatlapok(q, l, tilt, Math.min(2500, Math.round(hidEmlekMax * 0.25))); lap = adl.blokk + lap;
    let blokk = '', maradt = hidEmlekMax - lap.length - 400; const be = [];
    for (const m of l) { const s = '- ' + HM.aiSzoveg(m) + '\n'; if (s.length > maradt) continue; blokk += s; maradt -= s.length; be.push(m.id); }
    HM.hasznalt(be);
    const L0 = HM.lefedettseg(ml, q), L = lap && L0?.szint !== 'kert' ? null : L0, kit = HM.kitalalUtasitas(L, Csepp.kepzeletSzo());
    return { kit: !!kit, elo: '', emlek: HM.tudat(ml.length) + (blokk ? ' A mostani kérdéshez ezek az emlékek tartoznak:\n' + blokk : ' A mostani kérdéshez egyik emlék sem illik.\n') + lap
      + (kit ? '\nAmi az emlékekben vagy a témalapokon áll, azt tényként kezeld.' + kit : '\nAmi az emlékekben vagy a témalapokon áll, azt tényként kezeld, és ezekből válaszolj; amit nem tudsz belőlük, azt ne találd ki, inkább mondd meg, hogy erről nincs emléked.') + tiltU };
  } catch (e) { console.warn('Neptun emlék:', e); return { elo: '', emlek: '' }; }
}
/* Neptun emlékformálása: a válasza után még egyszer megkérdezzük, alaposan gondolja át, mit érdemes megjegyezni
   (ő a legerősebb modellünk) – látja a témához már meglévő emlékeket is, hogy ne ismételjen, hanem pontosítson; legfeljebb 2 emlék.
   Sorban fut (egyszerre egy), hogy ne torlódjon a hídon. */
let neptunSor = Promise.resolve();
const NEPTUN_EMLEK_SYS = 'Te vagy a HGWS közösség emlékezetének őre. Alaposan, lépésről lépésre átgondolod, mit érdemes egy beszélgetésből tartósan megjegyezni, és csak a valóban értékeset jegyzed fel – pontosan, egységes formában.';
function neptunFormal(nev, kerdes, valasz, hol) {
  // „jegyezd meg …” (pl. a 📝 kapcsolóval): azonnal, modell nélkül, a sor megkerülésével – nem várhat a lassú emlékformálásokra
  const kert = HM.kertEmlek(kerdes);
  if (kert) {
    (async () => {
      try {
        const l = await memek(), text = `${String(nev || 'Valaki').slice(0, 40)}: „${kert}”`;
        if (!HM.vanMar(l, text)) { const id = await api.memAdd({ text, nev: String(nev || 'Valaki').slice(0, 40), src: 'kert', ai: 'neptun', hol: hol || 'hydra', k: HM.kezdoKotesek(l, text, []) }); console.info('Neptun – kért emlék mentve:', id, text.slice(0, 80)); }
      } catch (e) { console.warn('Neptun – kért emlék:', e); toast('⚠️ A kért emléket nem sikerült menteni: ' + String(e?.code || e?.message || e).slice(0, 60)); }
    })();
    return;
  }
  // a többi emlékformálás sorban megy, de egy beragadt kérés legfeljebb 3 percig tarthatja fel a sort
  const job = async () => {
    try {
      if (!aiActive()) return;
      kerdes = HM.elotagNelkul(kerdes);
      const l = await memek(), rokon = HM.valaszhoz(l, kerdes + ' ' + valasz, { n: 8 });
      // a híd üzenetenként max. 4000 karaktert fogad: előbb az utasítás, utána a (vágott) beszélgetés és a rokon emlékek
      const u = 'Gondold át komolyan: mi az ebből a beszélgetésből, ami hónapok múlva is értékes lesz a közösségnek vagy a tagjainak? '
        + '(tény, vélemény, ízlés, terv, esemény, időpont, kapcsolat, döntés – a felhasználóról, másokról, a közösségről, a HGWS-ről, a játékokról) '
        + 'Ne ismételd a meglévő emlékeket; ha valami pontosít vagy kiegészít egy meglévőt, írd meg a pontosabb, teljes változatot. Az általános tudást és az átmeneti dolgokat hagyd ki. '
        + 'Inkább kevesebbet: a legtöbb beszélgetésből nem kell emlék. A végén írd ki ezt a sort: „EMLÉKEK:”, alatta legfeljebb 2 emlék, mindegyik külön sorban „- ” jellel kezdve, egységes formában: „Név + állítás.” '
        + 'Alapból egy rövid, pontos mondat; hosszabb csak akkor, ha maga a tény összetett. Ha nincs igazán értékes új tény, az „EMLÉKEK:” alá csak ennyit írj: NINCS.\n\n'
        + `Beszélgetés:\n${nev}: ${String(kerdes).replace(/@Neptun\b/gi, '').slice(0, 700)}\nNeptun: ${String(valasz).slice(0, 1000)}`
        + (rokon.length ? '\n\nA témához már meglévő emlékek:\n' + rokon.slice(0, 6).map(m => '- ' + String(m.text).slice(0, 180)).join('\n') : '');
      const r = await hid('chat', { messages: [{ role: 'user', content: u }], system: NEPTUN_EMLEK_SYS });
      const raw = Csepp.gondolatNelkul(r.ok ? String(r.data?.text || '') : ''), i = raw.lastIndexOf('EMLÉKEK:');
      const lista = HM.emlekMondatok(i >= 0 ? raw.slice(i + 8) : raw, 2);
      const ids = [];
      for (const text of lista) {
        if (HM.vanMar(await memek(), text)) continue;
        ids.push(await api.memAdd({ text, nev: String(nev || 'Valaki').slice(0, 40), src: 'auto', ai: 'neptun', hol: hol || 'hydra', k: HM.kezdoKotesek(l, text, rokon.map(m => m.id)) }));
      }
      HM.egyutt(ids);
      if (lista.length) console.info('Neptun emlékei:', lista);
    } catch (e) { console.warn('Neptun emlékformálás:', e); }
  };
  neptunSor = neptunSor.then(() => Promise.race([job(), new Promise(r => setTimeout(r, 180e3))])).catch(e => console.warn('Neptun emlékformálás:', e));
}
/* Neptun – a közösségi cset kérései: ugyanaz a gép és híd, a hídon rögzített „Neptun” személyiséggel */
let aiqList = [], aiqMost = false; const aiqVolt = new Set();
function onAiq(l) { aiqList = l; aiqPump(); }
async function aiqPump() {
  if (aiqMost) return; aiqMost = true;
  try {
    while (aiActive()) {
      const q = aiqList.filter(x => !aiqVolt.has(x.id)).sort((a, b) => ms(a.at) - ms(b.at))[0]; if (!q) break;
      aiqVolt.add(q.id);
      if (Date.now() - ms(q.at) > 10 * 60e3) { api.aiqDone(q.id, { st: 'lejart' }).catch(() => {}); continue; }
      try {
        const ctx = (q.ctx || []).map(c => `${String(c.n || '?').slice(0, 40)}: ${String(c.t || '').slice(0, 600)}`).join('\n');
        const E = await neptunEm(q.q, q.room, q.nev, q.tilt || []), em = E.elo, emB = E.emlek ? { emlek: E.emlek } : {};
        const content = em + (ctx ? `A(z) ${q.kind === 'chan' ? '#' : ''}${q.rn || 'beszélgetés'} szobában az utolsó üzenetek:\n${ctx}\n\n` : '') + `${q.nev || 'Valaki'} ezt írta neked: ${String(q.q).slice(0, 2000)}`;
        // a Hydra oldal Csepp-jének tartaléka: beszélgetésként, a Hydra (Ultra) személyiségével
        const r = q.kind === 'lap'
          ? await hid('chat', { messages: [...(q.ctx || []).map(c => ({ role: c.n === 'a' ? 'assistant' : 'user', content: String(c.t || '').slice(0, 1500) })), { role: 'user', content: em + String(q.q).slice(0, 2000) }], persona: 'neptun', ...(szemNeptun() ? { system: szemNeptun() } : {}), ...emB })
          : await hid('chat', { messages: [{ role: 'user', content }], persona: 'neptun', ...(szemNeptun() ? { system: szemNeptun() } : {}), ...emB });
        const nyT = r.ok ? HM.ismetlesVag(String(r.data?.text || '').trim().slice(0, 8800)) : '', text = nyT && (HM.tiltMondatSzur(nyT, q.tilt || []).text || 'Erről a kérésedre nem beszélek.');
        await api.aiqDone(q.id, text ? { st: 'kesz', answer: text } : { st: 'hiba' });
        if (text && (!E.kit || HM.kertEmlek(q.q))) neptunFormal(q.nev || 'Valaki', q.q, text, q.room);
      } catch (e) { console.warn('Neptun:', e); api.aiqDone(q.id, { st: 'hiba' }).catch(() => {}); }
    }
  } finally { aiqMost = false; }
}
function aiJelez() {
  const ir = (id, elol) => {
    const d = chats.find(x => x.id === id); if (!d || String(d.lastText || '').startsWith('🤖 ')) return;
    const kell = (elol + sorNelkul(d.lastText)).slice(0, 160);
    if (d.lastText !== kell) api.sor(id, kell);
  };
  if (aiMost) ir(aiMost.id, '');
  aiSor.forEach((q, i) => ir(q.id, `⏳${i + (aiMost ? 1 : 0)} `));
}
async function aiPump() {
  if (aiMost) return;
  let volt = false;
  while (aiSor.length && aiActive()) {
    volt = true;
    const q = aiMost = aiSor.shift(); aiJelez();
    aiTries[q.key] = (aiTries[q.key] || 0) + 1;
    try { await aiAnswer(chats.find(x => x.id === q.id) || q.c); }
    catch (e) {
      console.warn('Hydra automata válasz:', e);
      // kétszer nem sikerült: innentől kézi válasz kell, erről viszont már szólunk
      if (aiTries[q.key] >= 2) { api.blip?.(); if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification('Hydra – ' + nick(q.c), { body: 'Az automata válasz nem sikerült: ' + sorNelkul(q.c.lastText) }); }
    }
    aiBusy.delete(q.id); aiMost = null;
  }
  // kikapcsolták / megszakadt a kapcsolat: a várakozók jelzése lekerül, a látogató „Csatlakozási hibát” lát
  if (aiSor.length) { const maradt = aiSor.splice(0); for (const q of maradt) aiBusy.delete(q.id); for (const q of maradt) { const d = chats.find(x => x.id === q.id); if (d && SOR_RE.test(String(d.lastText || ''))) api.sor(q.id, sorNelkul(d.lastText)); } }
  else if (volt && aiActive()) aiSweep();   // ami közben nem sikerült, kap még egy próbát
}
async function aiAnswer(c) {
  const t = c.t ?? 0, mine = async () => (await api.getMsgs(c.id)).filter(m => (m.t ?? 0) === t);
  const list = await mine();
  if (!list.length || list[list.length - 1].role !== 'user') return;
  const messages = list.slice(-12).map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: String(m.text).slice(0, 4000) }));
  const tiltC = list[list.length - 1].tilt || [];
  for (const m of messages) m.content = HM.tiltMondatSzur(m.content, tiltC).text || '…';
  const last = messages[messages.length - 1], kerdes = list[list.length - 1].text, E = await neptunEm(kerdes, 'hydra', c.name, tiltC); last.content = E.elo + last.content;
  const r = await hid('chat', { messages, persona: 'neptun', ...(szemNeptun() ? { system: szemNeptun() } : {}), ...(E.emlek ? { emlek: E.emlek } : {}) });
  if (!r.ok) throw new Error('híd: ' + r.status);
  const nyersT = HM.ismetlesVag(String(r.data?.text || '').trim().slice(0, 4000)), text = nyersT && (HM.tiltMondatSzur(nyersT, tiltC).text || 'Erről a kérésedre nem beszélek.');
  if (!text || !aiActive()) return;
  // közben válaszolhatott valaki kézzel
  const now = await mine(); if (!now.length || now[now.length - 1].role !== 'user') return;
  await api.reply(c.id, text, t);
  if (!E.kit || HM.kertEmlek(kerdes)) neptunFormal(c.name || 'Látogató', kerdes, text, 'hydra');
}

function setOnline(v) {
  online = v; $('#sw').classList.toggle('on', v); $('#swt').textContent = v ? 'Online' : 'Offline';
  beatNow(); clearInterval(beat);
  // rejtett lapon is megy a szívverés, ha az automata válasz él – különben a látogatók csatlakozási hibát látnának
  if (v) beat = setInterval(() => { if (!document.hidden || aiActive()) beatNow(); }, 4 * 60e3);
  if (v) aiSweep();
}
$('#sw').onclick = () => setOnline(!online);
addEventListener('pagehide', () => { if (online) api.setOnline(false, false, aiIrtam); });
/* Személyiség – a három AI rendszerutasítása (meta/hydraszem). Üresen hagyva a beépített alap él:
   az Ultra és a Neptun alapja a hídban (tools/hydra-hid.mjs), a Cseppé a js/csepp.js-ben van. */
const SZEM = [['ultra', 2000], ['csepp', 1000]];
const szemAlap = k => k === 'csepp' ? HYDRA_PROMPT : String(hidAlap?.neptun || hidAlap?.[k] || '');
function szemNyit() {
  for (const [k] of SZEM) {
    const t = $('#sz_' + k); t.value = k === 'ultra' ? szemNeptun() : szemOf(k);
    t.placeholder = szemAlap(k) || 'Üresen hagyva a beépített alap személyiség él. (Az alap szövege akkor látszik itt, ha a Hydra-híd fut ezen a gépen.)';
  }
  szemSzamol(); $('#szem').hidden = false;
}
function szemSzamol() { for (const [k, max] of SZEM) { const n = $('#sz_' + k).value.length; const c = $('#szc_' + k); c.textContent = n ? `${n} / ${max}` : 'alap'; c.classList.toggle('bad', n > max); } }
$('#szemBtn').onclick = szemNyit;

/* Emlékek – a Hydra közös emlékezete (hydramem): Lista (keresés témára a válaszadás rangsora szerint) és Háló (a kötések rajza);
   törlés moderátoroknak */
const nap = ms => new Date(ms).toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' });
let memNezet = 'lista', H = null;
/* a felület témái (lista, háló, nyilvános háló, téma törlése – mind ugyanazt látja): az előző felosztás „tehetetlenséggel” bír,
   hogy egy új emlék ne keverje át a szigeteket. Más bontásnál / halmazváltozásnál nulláról indul. */
let uiElozo = null, uiKulcs = '', uiUtolso = null;
function uiTemak() {
  const k = HM.bontas() + '|' + JSON.stringify(HM.halmazok().map(h => [h.nev, h.kw, h.prio]));
  if (k !== uiKulcs) { uiKulcs = k; uiElozo = null; }
  const T = HM.temak(mems, uiElozo ? { elozo: uiElozo } : {});
  uiElozo = new Map(); for (const t of T) if (!t.egyeb) for (const m of t.l) uiElozo.set(m.id, t.nev);
  return uiUtolso = T;
}
/* egy emlék összekötési pontjai (mindkét irányból, csak élő emlékekhez) */
let kotTar = { l: null, a: null };
const kotDb = id => { if (kotTar.l !== mems) kotTar = { l: mems, a: HM.szomszedsag(mems) }; return kotTar.a.get(id)?.size || 0; };
const noteHtml = m => m.note ? `<div class="mnote"><b>📝 Note${m.noteKezi ? ' · kézzel írt' : ''}${HM.noteFriss(m) ? '' : ' · elavult'}</b>${esc(m.note)}</div>` : '';
const npSzov = v => v > 0 ? '+' + v : String(v).replace('-', '−');
/* a kézi beavatkozás mindenkinek látszik */
const keziJel = m => `${HM.npVan(m) ? ` · ⭐ ${npSzov(m.np)} (kézi)` : ''}${m.kez && Object.keys(m.kez).length ? ' · 🧬 kézi kötések' : ''}`;
function memSor(m, halon = false) {
  const { fel, le } = HM.szavazatok(m), kot = kotDb(m.id);
  return `<div class="memrow${HM.kiesett(m) ? ' ki' : ''}" data-id="${esc(m.id)}"><div>${noteHtml(m)}<p>${esc(m.text)}</p><span>${m.vendeg ? '<b class="vendeg">vendég</b> ' : ''}${esc(m.nev || '?')} · ${m.ai === 'neptun' ? '🔱 Neptun formálta' : m.src === 'kert' ? 'kérésre' : 'saját döntés'} · ${nap(m.atMs || Date.now())} · 👍 ${fel} · 👎 ${le} · ${m.uses || 0}× használva · 🔗 ${kot} kötés${keziJel(m)}</span></div>${api.me.mod ? `${halon ? '' : '<button class="pill" data-szovo title="Kötések és népszerűség">🧬</button>'}${m.note || m.text.length >= HM.NOTE_MIN ? '<button class="pill" data-nedit title="Note szerkesztése">📝</button>' : ''}<button class="pill" data-medit title="Szerkesztés">✏️</button>${torolKert === m.id ? '<button class="pill bad" data-del>Biztos?</button>' : '<button class="pill" data-del>🗑</button>'}` : ''}</div>`;
}
/* keresés: csak azok az emlékek, amelyek szövegében a keresett szó(k) ténylegesen benne vannak (ékezet- és kisbetű-függetlenül; több szónál mindegyik) */
const normSz = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
function szoTalalat(q) { const sz = normSz(q).split(/\s+/).filter(Boolean); return sz.length ? mems.filter(m => { const t = normSz(m.text); return sz.every(w => t.includes(w)); }) : []; }
/* törlés megerősítése: a „Biztos?” állapot az újrarajzolást is túléli (5 mp-ig) */
let torolKert = null, torolIdo = 0;
function memRender() {
  $('#memDb').textContent = mems.length ? mems.length + ' emlék' : '';
  vendegGomb();
  if (rend) return rendRajz();   // rendrakás közben a javaslatlista látszik
  const bo = HM.bontas(); for (const b of $('#memBontas').children) b.classList?.toggle('on', b.dataset?.b === bo);
  $('#memBontas').hidden = !!$('#memQ').value.trim() || (!mems.length && !api.me.mod); $('#halmazUj').hidden = !api.me.mod;
  for (const b of document.querySelectorAll('#memSeg button')) b.classList.toggle('on', b.dataset.n === memNezet);
  $('#memList').hidden = memNezet !== 'lista'; $('#memHalo').hidden = memNezet !== 'halo';
  if (memNezet === 'halo') return haloRender();
  H?.stop();
  const q = $('#memQ').value.trim(), netto = m => { const { fel, le } = HM.pontok(m); return fel - le; };
  if (!mems.length) { $('#memList').innerHTML = '<div class="amnote">Még nincs emlék.</div>'; return; }
  // keresésnél a válaszadás rangsora; egyébként témák szerint csoportosítva (összecsukható, a nyitottak megmaradnak)
  if (q) { const l = szoTalalat(q).sort((a, b) => netto(b) - netto(a) || (b.atMs || 0) - (a.atMs || 0)); $('#memList').innerHTML = l.length ? `<div class="amnote">${l.length} emlékben szerepel</div>` + l.slice(0, 500).map(memSor).join('') : '<div class="amnote">Nincs találat.</div>'; return; }
  const T = uiTemak(), srt = l => [...l].sort((a, b) => netto(b) - netto(a) || (b.atMs || 0) - (a.atMs || 0));
  if (!temaNyit) temaNyit = new Set(T.slice(0, 3).map(t => t.nev));
  $('#memList').innerHTML = T.map(t => `<details class="tema${t.egyeb ? ' egyeb' : ''}" data-t="${esc(t.nev)}"${temaNyit.has(t.nev) ? ' open' : ''}><summary><b>${t.kezi ? '📌 ' : ''}${esc(t.nev)}</b><span>${t.l.length}</span>${api.me.mod && t.kezi ? `<button class="hedit" data-hedit="${esc(t.id)}">✏️</button>` : api.me.mod && !t.egyeb ? `<button class="hedit" data-tedit="${esc(t.nev)}" title="Átnevezés / halmazzá alakítás">✏️</button>` : ''}${api.me.mod ? `<button class="tdel" data-tdel="${esc(t.nev)}" title="Az egész téma törlése">🗑</button>` : ''}</summary>${srt(t.l).map(memSor).join('')}</details>`).join('');
}
let temaNyit = null;
$('#memList').addEventListener('toggle', e => { const d = e.target.closest?.('details.tema'); if (!d || !temaNyit) return; d.open ? temaNyit.add(d.dataset.t) : temaNyit.delete(d.dataset.t); }, true);
function haloRender() {
  if (!H) H = halo($('#memCv'), { onValaszt: id => { if (id && szovo && szovo.id !== id && szovo.id !== H.sel) { const a = szovo.id; szovo = null; H.valaszt(a); ujKotes(a, id); return; } memInfo(id); } });
  const adj = HM.szomszedsag(mems), q = $('#memQ').value.trim();
  const T = H.adat(mems, adj, uiTemak());
  if (H.mod !== haloMod()) H.modValt(haloMod());
  for (const b of $('#memMod').children) b.classList?.toggle('on', b.dataset?.m === H.mod);
  if (H.kot !== haloKot()) H.kotValt(haloKot()); for (const b of $('#memKot').children) b.classList?.toggle('on', b.dataset?.k === H.kot);
  temaGomb();
  // jelmagyarázat: a témák színes címkéi – koppintásra arra a témára közelít
  $('#memTemak').innerHTML = T.map(t => `<button data-tema="${esc(t.nev)}" class="${H.fokusz === t.nev ? 'on' : ''}" style="--c:${t.szin}"><i></i>${t.kezi ? '📌 ' : ''}${esc(t.nev)} <span>${t.n}</span></button>`).join('');
  if (q) H.aktival(new Map(szoTalalat(q).slice(0, 200).map(m => [m.id, 1])));
  else H.aktival(null);
  H.indit(); memInfo(H.sel);
}
/* ---------- 🧬 kézi háló-szövés (moderátor): kötés létrehozása / erősítése / gyengítése / szétválasztása, kézi népszerűség ----------
   szovo: { id, q } – „Új kötés” közben: a keresőből vagy a Hálóban koppintva választható a másik emlék */
let szovo = null, szovesOk = false, figyVar = null;
const rovid = (t, n = 60) => t.length > n ? t.slice(0, n - 2) + '…' : t;
/* figyelmeztetés az első beavatkozás előtt (oldalbetöltésenként egyszer) – a felületen belül, nem felugró ablakban */
function szovesFigy() {
  if (szovesOk) return Promise.resolve(true);
  figyVar?.(false); const el = $('#memFig'); el.hidden = false;
  el.innerHTML = `<b>⚠️ Az emlékek manipulálása</b><ul><li>Mindenkire hat: a Hydra, a Neptun és a közös gépek válaszai is megváltoznak tőle.</li><li>A mesterségesen összekötött emlékeket együtt idézi fel – olyan összefüggést is tényként adhat elő, ami nem létezik.</li><li>A lerontott emlékeket hátrasorolja, a szétválasztott kapcsolatokat elfelejti – akkor is, ha igazak.</li><li>A kézi értékeket a tanulás és a szavazatok nem javítják ki, amíg vissza nem állítod őket.</li></ul><div><button class="pill" data-figy="0">Mégse</button><button class="pill" data-figy="1" style="border-color:#ffbe5a">Értem, folytatom</button></div>`;
  el.scrollIntoView({ block: 'nearest' });
  return new Promise(r => { figyVar = v => { figyVar = null; el.hidden = true; el.innerHTML = ''; if (v) szovesOk = true; r(v); }; });
}
async function keziMent(fn, uzenet) {
  if (!api.me.mod || !await szovesFigy()) return false;
  try { await fn(); if (uzenet) toast(uzenet); return true; }
  catch (e) { console.warn('háló-szövés:', e); toast(e.code === 'permission-denied' ? 'Nem menthető: az új firestore.rules még nincs közzétéve.' : 'Nem sikerült menteni.'); return false; }
}
/* + / − : azonnal látszik, de csak a nyomkodás végén íródik (egy írás) */
const szVar = new Map();
function keziHalaszt(kulcs, fn) {
  clearTimeout(szVar.get(kulcs)?.t); const megy = () => { clearTimeout(szVar.get(kulcs)?.t); szVar.delete(kulcs); return keziMent(fn); };
  szVar.set(kulcs, { t: setTimeout(megy, 900), megy });
}
addEventListener('pagehide', () => { for (const x of [...szVar.values()]) x.megy(); });
function kotHelyben(a, b, w) {
  const [h, o] = HM.kotHely(a, b);
  mems = HM.keziKotesek(mems.map(m => { if (m.id !== h) return m; const kk = { ...(m.kk || {}) }; if (w == null) delete kk[o]; else kk[o] = w; return { ...m, kk }; })); memRender();
}
function npHelyben(id, v) { mems = mems.map(m => { if (m.id !== id) return m; const x = { ...m, np: v }; if (v == null) delete x.np; return x; }); memRender(); }
function ujKotes(a, b) { if (a !== b) return keziMent(() => api.memKot(a, b, 0.6), '🧬 Összekötve'); }
function szovoTalalat() {
  const el = $('#szovoTal'); if (!el || !szovo) return; const van = mems.find(m => m.id === szovo.id)?.k || {};
  const l = szoTalalat(szovo.q || '').filter(x => x.id !== szovo.id).slice(0, 8);
  el.innerHTML = l.map(x => `<button data-kotuj="${esc(x.id)}">${van[x.id] > 0 ? '🔗 ' : ''}${esc(rovid(x.text, 80))}</button>`).join('') || (szovo.q ? '<span>Nincs ilyen emlék</span>' : '');
}
function szovoRajz(m, el) {
  if (szovo && szovo.id !== m.id) szovo = null;
  const by = new Map(mems.map(x => [x.id, x])), kez = m.kez || {}, gorg = el.scrollTop, fok = document.activeElement?.id === 'szovoQ';
  const nb = [...(HM.szomszedsag(mems).get(m.id) || [])].sort((a, b) => (kez[b[0]] !== undefined) - (kez[a[0]] !== undefined) || b[1] - a[1]);
  const l = nb.slice(0, 20), le = Object.entries(kez).filter(([o, w]) => w === 0 && by.has(o));
  const sor = (o, w) => { const x = by.get(o); if (!x) return ''; const z = kez[o] !== undefined;
    return `<div class="kotsor${z ? ' kezi' : ''}" data-o="${esc(o)}"><button class="kszov" data-nb="${esc(o)}">${esc(rovid(x.text))}</button>${w > 0 ? `<button data-kot="-" title="Gyengítés">−</button><b>${Math.round(w * 100)}%</b><button data-kot="+" title="Erősítés">+</button><button data-kot="0" title="Szétválasztás">✂</button>` : '<b>✂</b>'}${z ? '<button data-kot="auto" title="Vissza a tanultra">↺</button>' : ''}</div>`; };
  const p = HM.pontok(m), np = p.fel - p.le;
  el.hidden = false; el.classList.add('mod');
  el.innerHTML = memSor(m, true)
    + `<div class="kotsor np${HM.npVan(m) ? ' kezi' : ''}"><span class="kszov">⭐ Népszerűség${HM.kiesett(m) ? ' · hátrasorolva' : ''}</span><button data-np="-1">−</button><b>${npSzov(np)}</b><button data-np="1">+</button>${HM.npVan(m) ? '<button data-np="auto" title="Vissza a szavazatokra">↺</button>' : ''}</div>`
    + (szovo ? `<div class="szovo"><div><input id="szovoQ" placeholder="Melyik emlékkel kössem össze?" value="${esc(szovo.q || '')}"><button class="pill" data-szovo="0">Mégse</button></div><div id="szovoTal" class="memnb"></div></div>` : '<button class="pill" data-szovo="1">🧬 Új kötés</button>')
    + l.map(([o, w]) => sor(o, w)).join('') + (nb.length > l.length ? `<span class="tobb">+${nb.length - l.length} gyengébb kötés</span>` : '') + le.map(([o]) => sor(o, 0)).join('');
  if (szovo) { szovoTalalat(); if (fok) { const i = $('#szovoQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  el.scrollTop = gorg;
}
/* a kiválasztott emlék a háló alatt: adatai és a szomszédai (koppintásra arra ugrik) */
function memInfo(id) {
  const m = mems.find(x => x.id === id), el = $('#memInfo');
  if (!m) { el.innerHTML = ''; el.hidden = true; szovo = null; return; }
  if (api.me.mod) return szovoRajz(m, el);
  const nb = [...(HM.szomszedsag(mems).get(id) || [])].sort((a, b) => b[1] - a[1]).slice(0, 8);
  el.hidden = false;
  el.innerHTML = memSor(m) + (nb.length ? `<div class="memnb">${nb.map(([o, w]) => { const x = mems.find(y => y.id === o); return x ? `<button data-nb="${esc(o)}"><i style="opacity:${(.35 + .65 * w).toFixed(2)}">●</i>${esc(x.text.length > 46 ? x.text.slice(0, 44) + '…' : x.text)}</button>` : ''; }).join('')}</div>` : '');
}
/* javaslatlista-panel (🔁 Duplikátumok, ⚖️ Ellentmondások): semmi nem történik, amíg a moderátor jóvá nem hagyja */
let rend = null;
const netto = m => { const { fel, le } = HM.pontok(m); return fel - le; };
const jobb = (a, b) => netto(a) - netto(b) || (a.uses || 0) - (b.uses || 0) || (a.src === 'kert') - (b.src === 'kert') || (b.text.length - a.text.length);
const hasonlosag = (a, b) => { const x = new Set(a.kw || HM.kulcsok(a.text)), y = new Set(b.kw || HM.kulcsok(b.text)); let k = 0; for (const s of x) if (y.has(s)) k++; return k / Math.max(1, x.size + y.size - k); };
function hasonlo(a, b) { return hasonlosag(a, b) >= 0.8; }   // szinte szó szerinti ismétlés (a csak hasonlókat a modell fűzi össze)
function rendRajz() {
  const el = $('#memRendP'); if (!rend) { el.hidden = true; $('#memList').hidden = memNezet !== 'lista'; return; }
  el.hidden = false; $('#memList').hidden = true; $('#memHalo').hidden = true;
  if (rend.ell) return ellentRajz(el);
  const j = rend.javaslat, ic = { torol: '🗑', atir: '✏️', osszevon: '🔗', osszefuz: '🧩' };
  el.innerHTML = `<div class="rendfej"><b>${rend.cim || '🧹 Rendrakás'}</b><span class="${rend.fut ? 'shimmer' : ''}">${esc(rend.allapot)}</span></div>`
    + (j.length ? `<div class="rendlista">${j.map((x, i) => `<label class="rendsor"><input type="checkbox" data-j="${i}"${x.ok ? ' checked' : ''}${rend.fut ? ' disabled' : ''}><span class="ri">${ic[x.tip]}</span><div><p>${esc(x.regi)}</p>${x.uj ? `<p class="uj">→ ${esc(x.uj)}</p>` : ''}<span>${esc(x.ind)}</span></div></label>`).join('')}</div>` : '')
    + `<div class="szgomb">${rend.fut ? '<button class="pill" id="rendStop">Leállítás</button>' : `<button class="pill" id="rendMegse">${rend.kesz ? 'Bezárás' : 'Mégse'}</button>${j.length && !rend.kesz ? `<button class="pill" id="rendOk" style="border-color:var(--accent)">Alkalmaz (${j.filter(x => x.ok).length})</button>` : ''}`}</div>`;
}
/* 🔁 csak a duplikátumok: modell nélkül, gyorsan. Szinte szó szerinti egyezés (≥80% közös kulcsszó) bepipálva,
   nagyon hasonló (60–80%) csak javaslatként, kipipálatlanul. A gyengébb a jobbikba olvad: szavazatok, használat, kötések megmaradnak. */
function duplikatumok() {
  if (rend?.fut || !api.me.mod) return;
  memek().then(() => {
    rend = { fut: false, kesz: false, allapot: '', javaslat: [], cim: '🔁 Duplikátumok' };
    const J = rend.javaslat, ki = new Set(), l = [...mems].sort((a, b) => jobb(b, a));
    for (let i = 0; i < l.length; i++) { if (ki.has(l[i].id)) continue;
      for (let k = i + 1; k < l.length; k++) { if (ki.has(l[k].id)) continue; const h = hasonlosag(l[i], l[k]);
        if (h >= 0.6) { J.push({ tip: 'osszevon', id: l[k].id, cel: l[i].id, regi: l[k].text, ind: `${h >= 0.8 ? 'Ugyanaz' : `Nagyon hasonló (${Math.round(h * 100)}%)`}, mint: „${l[i].text.slice(0, 70)}”`, ok: h >= 0.8 }); ki.add(l[k].id); } } }
    // a Hydra által már összevont (beolvadt, rejtett) emlékek maradványai: nyugodtan törölhetők
    for (const m of HM.olvadtak()) J.push({ tip: 'torol', id: m.id, regi: m.text, ind: 'Már beolvadt egy másik emlékbe', ok: true });
    const n = J.filter(j => j.ok).length;
    rend.allapot = J.length ? `${J.length} duplikátum${J.length > n ? ` (${n} biztos, ${J.length - n} ellenőrizendő)` : ''}` : 'Nincs duplikátum'; rendRajz();
  });
}
$('#memDup').onclick = duplikatumok;
/* ===================== 📚 Témalapok (moderátorok) =====================
   Témánként (a jelenlegi bontás szerint) egy közös lap; a Neptun írja, ha a vezérlőpult fut, különben ennek a gépnek a Hydrája.
   Minden fejezet szerkeszthető; a kézzel írt / javított fejezetet a frissítés nem írja felül. */
let lapok = [], lapWatchOff = null, lapSel = null, lapFut = false, lapSzerk = null;
const lapNev = l => l?.nev || '';
function lapTemak() { return HM.temak(mems, { bontas: HM.bontas() }).filter(t => !t.egyeb && t.l.length >= 2); }
function lapListaRajz() {
  const T = lapTemak(), hasznalt = new Set();
  const sorok = T.map(t => { const l = HM.lapTemahoz(lapok, t), a = HM.lapAllapot(l, t); if (l) hasznalt.add(l.id);
    const kulcs = l ? 'l:' + l.id : 't:' + t.nev;
    return `<button class="lapsor ${lapSel === kulcs ? 'on' : ''}" data-k="${esc(kulcs)}" data-t="${esc(t.nev)}"><b>${t.kezi ? '📌 ' : ''}${esc(l ? l.nev : t.nev)}</b><span>${t.l.length} emlék${l ? ` · ${(l.reszek || []).length} fejezet · ${HM.lapMeret(l) >= 1000 ? Math.round(HM.lapMeret(l) / 1000) + ' ezer' : HM.lapMeret(l)} karakter` : ''}</span><i class="all ${a.mit}">${a.mit === 'friss' ? 'friss' : a.mit === 'elavult' ? `elavult${a.uj ? ` · ${a.uj} új emlék` : ''}` : 'nincs lap'}</i></button>`; });
  const arva = lapok.filter(l => !hasznalt.has(l.id)).map(l => `<button class="lapsor ${lapSel === 'l:' + l.id ? 'on' : ''}" data-k="l:${esc(l.id)}"><b>${esc(l.nev)}</b><span>${(l.reszek || []).length} fejezet · a téma már nem létezik így</span><i class="all nincs">önálló</i></button>`);
  $('#lapLista').innerHTML = sorok.join('') + arva.join('') || '<p class="tarures">Még nincsenek témák.</p>';
  $('#lapAll').textContent = `${lapok.length} lap · ${T.length} téma`;
}
function lapReszlRajz() {
  const el = $('#lapReszl'), k = lapSel || '';
  if (!k) { el.innerHTML = '<p class="tarures">Válassz egy témát.</p>'; return; }
  const l = k.startsWith('l:') ? lapok.find(x => x.id === k.slice(2)) : null, t = l ? lapTemak().find(t => HM.lapTemahoz(lapok, t) === l) : lapTemak().find(t => 'l:' !== k && t.nev === k.slice(2));
  const fej = `<div class="lapfej">${l ? `<input id="lapNevIn" value="${esc(l.nev)}" maxlength="80">` : `<b style="flex:1">${esc(t?.nev || '')}</b>`}
    ${t ? `<span class="lapall">${lapKeresek.some(x => x.nev === t.nev) ? '⏳ Frissül' : (a => a.mit === 'friss' ? '✅ Naprakész' : '⏳ Sorba kerül')(HM.lapAllapot(l, t))}</span>` : ''}${l ? '<button class="pill" id="lapUjF">＋ Új fejezet</button><button class="pill" id="lapDel">🗑 Lap törlése</button>' : ''}</div>
    <div class="lapuzi" id="lapUzi">${lapFut ? 'Készül…' : t ? `${t.l.length} emlék a témában · író: közös gép · ${(n => n ? n + ' online' : 'most egy sincs online, sorban vár')(masGepek().length)}${lapKeresek.length ? ` · ${lapKeresek.length} lap a sorban` : ''}` : ''}</div>`;
  const resz = (l?.reszek || []).map((r, i) => lapSzerk === i
    ? `<div class="fejezet" data-i="${i}"><input id="fCim" value="${esc(r.cim)}" maxlength="120"><textarea id="fText">${esc(r.text)}</textarea><div style="display:flex;gap:6px"><button class="pill" data-f="ment">Mentés</button><button class="pill" data-f="megse">Mégse</button></div></div>`
    : `<div class="fejezet" data-i="${i}"><h4>${esc(r.cim)}${r.kezi ? '<i>✏️ kézzel</i>' : ''}<button data-f="szerk">✏️</button><button data-f="torol">🗑</button></h4><p>${esc(r.text)}</p></div>`).join('');
  el.innerHTML = fej + (l ? resz || '<p class="tarures">A lap üres.</p>' : '<p class="tarures">Ehhez a témához még nincs lap.</p>');
}
function lapRajz() { lapListaRajz(); lapReszlRajz(); }
let lapKeresek = [], lapKeresOff = null;
function lapFigyelIndit() {
  if (!lapKeresOff) lapKeresOff = api.lapKeresWatch(l => { lapKeresek = l; if (!$('#lapok').hidden && lapSzerk == null) lapRajz(); });
  if (!lapWatchOff) lapWatchOff = api.lapWatch(l => { lapok = l; if (!$('#lapok').hidden && lapSzerk == null) lapRajz(); });
}
/* automatikus sorba állítás (moderátorok gépén, 90 mp-enként): minden lap nélküli vagy elavult téma a közös gépek sorába kerül –
   a moderátor bontása szerint, így az a lap frissül, amit a listában lát. Kézi gombnyomás nem kell. */
let lapSorIdo = null, lapSorFut = false;
async function lapAutoSor() {
  if (!api.me.mod || lapSorFut) return; lapSorFut = true;
  try {
    lapFigyelIndit(); await memek(); await new Promise(r => setTimeout(r, 1500));
    const b = HM.bontas(), van = new Set(lapKeresek.map(x => x.nev));
    const kell = lapTemak().map(t => ({ t, a: HM.lapAllapot(HM.lapTemahoz(lapok, t), t) })).filter(({ t, a }) => a.mit !== 'friss' && !van.has(t.nev))
      .sort((x, y) => (y.a.mit === 'nincs') - (x.a.mit === 'nincs') || (y.a.uj || 0) - (x.a.uj || 0));
    if (kell.length) await api.lapKeresIr([...lapKeresek, ...kell.map(({ t }) => ({ nev: t.nev, bontas: b, at: Date.now() }))]);
  } catch (e) { console.warn('témalap – automatikus sor:', e); }
  finally { lapSorFut = false; }
}
function lapAutoIndit() { if (lapSorIdo || !api.me.mod) return; setTimeout(lapAutoSor, 15e3); lapSorIdo = setInterval(lapAutoSor, 90e3); }
async function lapNyit() {
  $('#lapok').hidden = false; await memek();
  lapFigyelIndit(); lapAutoSor();
  lapRajz();
}
$('#memLap').onclick = lapNyit;
$('#lapBezar').onclick = () => { $('#lapok').hidden = true; lapSzerk = null; };
$('#lapok').addEventListener('click', e => { if (e.target.id === 'lapok') { $('#lapok').hidden = true; lapSzerk = null; } });
$('#lapLista').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; lapSel = b.dataset.k; lapSzerk = null; lapRajz(); };
const lapAkt = () => lapSel?.startsWith('l:') ? lapok.find(x => x.id === lapSel.slice(2)) : null;
async function lapIrj(l, reszek, extra = {}) { const id = await api.lapMent({ id: l?.id, nev: extra.nev ?? l?.nev, reszek, forras: extra.forras ?? l?.forras ?? [], hash: extra.hash ?? l?.hash ?? '', halmaz: extra.halmaz ?? l?.halmaz }, extra.ai); return id || l?.id; }
/* lap készítése / frissítése egy témából */
async function lapKeszit(t, l, uzi = () => {}) {
  const g = { lep: x => uzi(x), kesz: x => uzi(x) };
  const raw = await Csepp.lapIr(l?.nev || t.nev, t.l.map(HM.aiSzoveg), { m: await loadKis(), g });   // a Neptun nem írhat témalapot – mindig a gép saját Hydrája
  const forras = t.l.map(HM.aiSzoveg).join('\n'), uj = HM.lapSzur(HM.fejezetek(raw), forras);
  if (!uj.length) throw new Error('Nem sikerült fejezeteket írni');
  return lapIrj(l, HM.lapFesul(l?.reszek, uj), { nev: l?.nev || t.nev, forras: t.l.map(m => m.id), hash: HM.lapHash(t.l), halmaz: t.kezi ? t.id : undefined, ai: 'hydra' });
}
$('#lapReszl').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const l = lapAkt();
  if (b.id === 'lapGen') {   // a témalapot mindig a közös gépek (megosztott AI) írják: itt csak sorba kerül
    const k = lapSel, t = l ? lapTemak().find(t => HM.lapTemahoz(lapok, t) === l) : lapTemak().find(t => t.nev === k.slice(2)); if (!t) return;
    const uj = lapKeresek.some(x => x.nev === t.nev) ? lapKeresek.filter(x => x.nev !== t.nev) : [...lapKeresek, { nev: t.nev, bontas: HM.bontas(), at: Date.now() }];
    try { await api.lapKeresIr(uj); toast(uj.length > lapKeresek.length ? (masGepek().length ? '🖥️ Egy közös gép megírja, amint szabad' : '🖥️ Sorban vár – amint egy közös gép online lesz, megírja') : 'Visszavonva'); } catch (err) { console.warn(err); toast('Nem sikerült'); }
    return;
  }
  if (!l) return;
  if (b.id === 'lapUjF') { const reszek = [...(l.reszek || []), { cim: 'Új fejezet', text: '…', kezi: true }]; await lapIrj(l, reszek); lapSzerk = reszek.length - 1; lapRajz(); return; }
  if (b.id === 'lapDel') { if (!b.classList.contains('bad')) { b.classList.add('bad'); b.textContent = 'Biztos?'; return; } await api.lapDel(l.id); lapSel = null; toast('Témalap törölve'); lapRajz(); return; }
  const f = b.dataset.f, i = +b.closest('[data-i]')?.dataset.i; if (!f) return;
  if (f === 'szerk') { lapSzerk = i; lapReszlRajz(); $('#fText')?.focus(); return; }
  if (f === 'megse') { lapSzerk = null; lapRajz(); return; }
  if (f === 'ment') { const reszek = (l.reszek || []).map((r, j) => j === i ? { cim: $('#fCim').value.trim() || r.cim, text: $('#fText').value.trim(), kezi: true } : r).filter(r => r.text); lapSzerk = null; await lapIrj(l, reszek); toast('Fejezet mentve'); lapRajz(); return; }
  if (f === 'torol') { if (!b.classList.contains('bad')) { b.classList.add('bad'); b.textContent = 'Biztos?'; return; } await lapIrj(l, (l.reszek || []).filter((_, j) => j !== i)); lapRajz(); }
});
$('#lapReszl').addEventListener('change', async e => { if (e.target.id !== 'lapNevIn') return; const l = lapAkt(); if (!l) return; await lapIrj(l, l.reszek || [], { nev: e.target.value.trim() || l.nev }); toast('Lap átnevezve'); });
/* ===================== 👥 Adatlapok (moderátorok) =====================
   Emberek és karakterek közös adatlapjai (js/hydraadat.js). A közös gépek írják és frissítik magától; itt minden mező, a név, az álnevek
   és a fajta szerkeszthető – amit kézzel írtak, azt a gép nem írja felül. Álnévként egy másik lap neve: a két lap összevonása. */
let adatok = [], adatNevek = {}, adatHiba = '', adatOff = null, adatSel = null, adatSzerk = null, adatQ = '';
function adatFigyelIndit() {
  if (adatOff) return; const uj = () => { if (!$('#adl').hidden && adatSzerk == null) adatRajz(); };
  const a = api.adatWatch((l, hiba = '') => { adatok = l; adatHiba = hiba; uj(); }), b = api.adatNevWatch(n => { adatNevek = n; uj(); }); adatOff = () => { a(); b(); };
}
const adatAkt = () => adatok.find(l => l.id === adatSel);
function adatRajz() { adatListaRajz(); adatReszlRajz(); }
function adatListaRajz() {
  const T = ADL.teendo(mems, adatok, adatNevek), q = normSz(adatQ), jo = s => !q || normSz(s).includes(q);
  const sor = T.ir.filter(x => x.uj).length, gep = masGepek().length + (ado ? 1 : 0);
  $('#adlDb').textContent = `${adatok.length} adatlap${sor ? ` · ${sor} sorban` : ''}${T.besorol.length ? ` · ${T.besorol.length} név vár` : ''}`;
  const baj = adatHiba === 'permission-denied' ? '⚠️ Az új firestore.rules nincs közzétéve' : adatHiba ? `⚠️ Nem tölthető be (${adatHiba})` : (sor || T.besorol.length) && !gep ? '⚠️ Nincs online közös gép, most senki nem írja' : ''; $('#adlBaj').hidden = !baj; $('#adlBaj').textContent = baj;
  $('#adlLista').innerHTML = [...adatok].sort((a, b) => a.nev.localeCompare(b.nev, 'hu')).filter(l => jo([l.nev, ...(l.nevek || [])].join(' '))).map(l => { const n = ADL.emlekei(l, mems).length;
    return `<button class="lapsor ${adatSel === l.id ? 'on' : ''}" data-a="${esc(l.id)}"><b>${l.fajta === 'karakter' ? '🎭' : '👤'} ${esc(l.nev)}</b><span>${n} emlék${T.ir.some(x => x.l === l) ? ' · ⏳ Frissül' : ''}</span></button>`; }).join('')
    + T.ir.filter(x => x.uj && jo(x.nev)).map(x => `<div class="lapsor var"><b>${x.fajta === 'karakter' ? '🎭' : '👤'} ${esc(x.nev)}</b><span>${x.eml.length} emlék · ⏳ Sorban</span></div>`).join('')
    || `<p class="tarures">${q ? 'Nincs ilyen név.' : 'Még nincs adatlap.'}</p>`;
  const kh = T.kihagyva.filter(j => jo(j.nev)); if (kh.length) $('#adlLista').insertAdjacentHTML('beforeend', `<details class="adlki"${adatKiNyit ? ' open' : ''}><summary>Nem személynek vett nevek (${kh.length})</summary>${kh.slice(0, 200).map(j => `<button class="pill" data-megis="${esc(j.kulcs)}">＋ ${esc(j.nev)}</button>`).join('')}</details>`);
}
let adatKiNyit = false;
function adatReszlRajz() {
  const el = $('#adlReszl'), l = adatAkt(); if (!l) { el.innerHTML = '<p class="tarures">Válassz valakit.</p>'; return; }
  const eml = ADL.emlekei(l, mems), van = new Set((l.reszek || []).map(r => ADL.nevKulcs(r.cim)));
  el.innerHTML = `<div class="lapfej"><input id="adlNev" value="${esc(l.nev)}" maxlength="80" aria-label="Név"><select id="adlFajta" aria-label="Fajta">${Object.entries(ADL.FAJTA).map(([k, v]) => `<option value="${k}"${l.fajta === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="lapfej"><input id="adlNevek" value="${esc((l.nevek || []).join(', '))}" placeholder="Más nevei, vesszővel" style="font-weight:400"></div>
    <div class="lapfej">${ADL.MEZOK.filter(c => !van.has(ADL.nevKulcs(c))).map(c => `<button class="pill" data-ujm="${c}">＋ ${c}</button>`).join('')}<button class="pill" data-ujm="">＋ Más mező</button><button class="pill" id="adlDel">🗑 Nem kell adatlap</button></div>
    <div class="lapuzi">${eml.length} emlék · ${ADL.allapot(l, eml) === 'friss' ? '✅ Naprakész' : `⏳ Frissül · ${masGepek().length + (ado ? 1 : 0) || 'most egy sincs'} online közös gép`}</div>`
    + ((l.reszek || []).map((r, i) => adatSzerk === i
      ? `<div class="fejezet" data-i="${i}"><input id="aCim" value="${esc(r.cim)}" maxlength="120"><textarea id="aText">${esc(r.text)}</textarea><div style="display:flex;gap:6px"><button class="pill" data-f="ment">Mentés</button><button class="pill" data-f="megse">Mégse</button></div></div>`
      : `<div class="fejezet" data-i="${i}"><h4>${esc(r.cim)}${r.kezi ? '<i>✏️ kézzel</i>' : ''}<button data-f="szerk">✏️</button><button data-f="torol">🗑</button></h4><p>${esc(r.text)}</p></div>`).join('') || '<p class="tarures">Az adatlap üres.</p>');
}
async function adatIrj(l, d, uzenet) {
  const uj = { ...l, ...d }, i = adatok.findIndex(x => x.id === l.id);
  try { if (i >= 0) adatok[i] = { ...uj, ...ADL.adat(uj), ai: 'kezi', atMs: Date.now() }; await api.adatMent(l.id, uj); if (uzenet) toast(uzenet); return true; }
  catch (e) { console.warn(e); toast(e.code === 'permission-denied' ? 'Nem menthető: az új firestore.rules még nincs közzétéve.' : 'Nem sikerült menteni.'); return false; }
}
$('#memAdl').onclick = async () => { $('#adl').hidden = false; await memek(); adatFigyelIndit(); adatRajz(); };
const adatBezar = () => { $('#adl').hidden = true; adatSzerk = null; };
$('#adlBezar').onclick = adatBezar; $('#adl').addEventListener('click', e => { if (e.target.id === 'adl') adatBezar(); });
$('#adlQ').oninput = e => { adatQ = e.target.value; adatListaRajz(); };
$('#adlLista').onclick = async e => {
  if (e.target.closest('summary')) { adatKiNyit = !e.target.closest('details').open; return; }
  const mg = e.target.closest('[data-megis]'); if (mg) { mg.disabled = true; try { await api.adatNevIr({ [mg.dataset.megis]: 'k' }); toast('🎭 Sorba került'); } catch (err) { console.warn(err); mg.disabled = false; toast('Nem sikerült'); } return; }
  const b = e.target.closest('[data-a]'); if (!b) return; adatSel = b.dataset.a; adatSzerk = null; adatRajz(); if (innerWidth <= 760) $('#adlReszl').scrollIntoView({ block: 'start', behavior: 'smooth' }); };
$('#adlUj').onclick = async () => {
  const nev = $('#adlQ').value.trim(); if (!nev) { $('#adlQ').placeholder = 'Írd be a nevét'; $('#adlQ').focus(); return; }
  const k = ADL.nevKulcs(nev), van = ADL.lapNevhez(adatok, [k]);
  if (van) adatSel = van.id;
  else { const id = szabadId(k), f = adatNevek[k] === 'k' ? 'karakter' : 'ember'; if (!await adatIrj({ id, nev, nevek: [], fajta: f, reszek: [], forras: [], hash: '' }, {}, '👥 Adatlap létrehozva')) return; adatSel = id; }
  $('#adlQ').value = adatQ = ''; adatSzerk = null; adatRajz();
};
const szabadId = k => { const a = ADL.lapId(k); let id = a, i = 2; while (adatok.some(l => l.id === id)) id = a + '-' + i++; return id; };
$('#adlReszl').addEventListener('click', async e => {
  const b = e.target.closest('button'), l = adatAkt(); if (!b || !l) return; const R = l.reszek || [];
  if (b.dataset.ujm !== undefined) { const c = b.dataset.ujm; if (!await adatIrj(l, { reszek: ADL.rendez([...R, { cim: c || 'Új mező', text: '…', kezi: true }]) })) return; adatSzerk = adatAkt().reszek.findIndex(r => r.text === '…'); adatRajz(); $('#aText')?.select(); return; }
  if (b.id === 'adlDel') {
    if (!b.classList.contains('bad')) { b.classList.add('bad'); b.textContent = 'Biztos?'; return; }
    try { await api.adatNevIr(Object.fromEntries([...ADL.kulcsai(l), ...ADL.nevJeloltek(mems).filter(j => j.alak.some(a => ADL.kulcsai(l).includes(a))).map(j => j.kulcs)].map(k => [k, 'd']))); await api.adatDel(l.id); adatSel = null; toast('Adatlap törölve'); adatRajz(); }
    catch (err) { console.warn(err); toast('Nem sikerült'); } return;
  }
  const f = b.dataset.f, i = +b.closest('[data-i]')?.dataset.i; if (!f) return;
  if (f === 'szerk') { adatSzerk = i; adatReszlRajz(); $('#aText')?.focus(); return; }
  if (f === 'megse') { adatSzerk = null; const u = R.filter(r => r.text !== '…'); if (u.length < R.length) await adatIrj(l, { reszek: u }); adatRajz(); return; }
  if (f === 'ment') { const cim = $('#aCim').value.trim() || R[i].cim, text = $('#aText').value.trim(); if (await adatIrj(l, { reszek: R.map((r, j) => j === i ? { cim, text, kezi: true } : r).filter(r => r.text && r.text !== '…') }, 'Mentve')) { adatSzerk = null; adatRajz(); } return; }
  if (f === 'torol') { if (!b.classList.contains('bad')) { b.classList.add('bad'); b.textContent = 'Biztos?'; return; } await adatIrj(l, { reszek: R.filter((_, j) => j !== i) }); adatRajz(); }
});
$('#adlReszl').addEventListener('change', async e => {
  const l = adatAkt(); if (!l) return; const id = e.target.id;
  if (id === 'adlFajta') return void await adatIrj(l, { fajta: e.target.value }, 'Mentve');
  if (id === 'adlNev') { const nev = e.target.value.trim(); if (!nev || nev === l.nev) return; await adatIrj(l, { nev, nevek: [...(l.nevek || []), l.nev] }, 'Átnevezve'); adatRajz(); return; }   // a régi név álnév marad, hogy az emlékek ehhez a laphoz tartozzanak
  if (id === 'adlNevek') {
    const nevek = e.target.value.split(',').map(s => s.trim()).filter(Boolean), kk = nevek.map(ADL.nevKulcs), masik = adatok.filter(x => x.id !== l.id && ADL.kulcsai(x).some(k => kk.includes(k)));
    const reszek = [...(l.reszek || [])]; for (const x of masik) { nevek.push(x.nev, ...(x.nevek || [])); for (const r of (x.reszek || []).filter(r => r.kezi)) { const v = reszek.find(y => y.kezi && ADL.nevKulcs(y.cim) === ADL.nevKulcs(r.cim)); if (v) v.text += ' ' + r.text; else reszek.push(r); } }
    if (!await adatIrj(l, { nevek, reszek: masik.length ? ADL.fesul(reszek, reszek.filter(r => !r.kezi)) : reszek }, masik.length ? `Összevonva: ${masik.map(x => x.nev).join(', ')}` : 'Mentve')) return;
    for (const x of masik) await api.adatDel(x.id).catch(err => console.warn(err)); adatRajz();
  }
});
/* közös gép: nevek besorolása (kötegenként egy írás), aztán egy hiányzó / elavult adatlap. Vissza: dolgozott-e */
const adatRossz = new Set(); let adatTilt = false, adatElso = true;
async function adatKor() {
  if (adatTilt) return false;
  if (adatElso) { adatElso = false; adatFigyelIndit(); await new Promise(r => setTimeout(r, 2500)); }
  const T = ADL.teendo(mems, adatok, adatNevek), bes = T.besorol.filter(j => !adatRossz.has(j.kulcs)), ir = T.ir.filter(x => !adatRossz.has('l:' + (x.l?.id || x.j.kulcs)));
  if (!bes.length && !ir.length) return false;
  lapFut = true; adoAll = { ...adoAll, lap: 'adat' }; gepRajz();
  const allj = () => !ado || adoAll.fut || busyLocal, vege = Date.now() + 4 * 60e3, tiltva = e => { if (e?.code === 'permission-denied') { adatTilt = true; toast('⚠️ Az adatlapok nem menthetők: az új firestore.rules nincs közzétéve'); throw e; } if (e?.code === 'resource-exhausted') throw e; };
  try {
    const m = await loadKis();
    // egy köteg besorolás, aztán rögtön lapok (nem várja meg, hogy minden név besorolva legyen); a kérdéseknek elsőbbségük van
    if (bes.length && !allj()) {
      const l = bes.slice(0, 12), n = {}; let v = [];
      try { v = await Csepp.nevBesorol(l.map(j => ({ nev: j.nev, pelda: ADL.nevPelda(j) })), { m }); } catch (e) { console.warn('adatlap – besorolás:', e); }
      l.forEach((j, i) => { if (v[i]) n[j.kulcs] = v[i]; else adatRossz.add(j.kulcs); });
      if (Object.keys(n).length) { try { await api.adatNevIr(n); } catch (e) { tiltva(e); } adatNevek = { ...adatNevek, ...n }; }
    }
    const el = parseInt(String(api.me.uid).replace(/\W/g, '').slice(-6), 36) || 0;
    for (let k = 0; k < 6 && !allj() && Date.now() < vege; k++) {
      const L = ADL.teendo(mems, adatok, adatNevek).ir.filter(x => !adatRossz.has('l:' + (x.l?.id || x.j.kulcs))); if (!L.length) break;
      const x = L[el % Math.min(L.length, Math.max(1, masGepek().length + 1))];   // több közös gép: különbözőt
      try { if (!await adatLapIr(x, m, allj)) break; }
      catch (e) { tiltva(e); console.warn('adatlap:', x.nev, e); adatRossz.add('l:' + (x.l?.id || x.j.kulcs)); }   // egy hibás lap nem akasztja meg a sort
    }
    return true;
  } finally { lapFut = false; adoAll = { ...adoAll, lap: '' }; gepRajz(); }
}
/* egy lap megírása; hamis: közben kérdés jött (a kész kötegek megmaradnak, legközelebb onnan folytatja) */
async function adatLapIr(x, m, allj) {
  const szov = ADL.valogat(x.eml).map(HM.aiSzoveg), raw = await Csepp.adatIr(x.nev, x.fajta, szov, { m, megall: allj }); if (!raw && allj()) return false;
  let R = ADL.mezokbol(raw, [x.nev, ...(x.l?.nevek || []), ...szov].join('\n'));
  const most = x.l ? adatok.find(l => l.id === x.l.id) : ADL.lapNevhez(adatok, x.j.alak); if (x.l && !most) return true;   // közben törölték
  if (!R.length) { if (most) { adatRossz.add('l:' + most.id); return true; } R = [{ cim: 'Kicsoda', text: ADL.nevPelda(x.j) }]; }
  const fo = most || { id: szabadId(x.j.kulcs), nev: x.nev, nevek: [], fajta: x.fajta, reszek: [] }, d = { ...fo, reszek: ADL.fesul(fo.reszek, R), forras: x.eml.map(e => e.id), hash: HM.lapHash(x.eml) };
  await api.adatMent(fo.id, d, 'hydra');
  if (!adatok.some(l => l.id === fo.id && l.hash === d.hash)) adatok = [...adatok.filter(l => l.id !== fo.id), { ...d, ...ADL.adat(d), ai: 'hydra', atMs: Date.now() }];   // a figyelő visszajelzéséig is tudja, hogy kész
  console.info('Közös gép – adatlap kész:', x.nev); return true;
}
let adoKor = 0;
/* közös gép (béta): amíg meg van osztva és épp nincs kérdés, témalapot ír – előbb a moderátorok által kérteket,
   aztán (legfeljebb 10 percenként) egy hiányzó / elavult lapot. Több közös gépnél a témaválasztás gépenként eltolva (ne ugyanazt írják). */
let adoLapUtolso = 0, adoLapIv = null;
/* a hosszú emlékek note-jai: körönként legfeljebb 4, emlékenként egyetlen írás; a kérdéseknek elsőbbségük van */
const noteRossz = new Set(); let noteTilt = false;   // noteTilt: a szabályok még nem engedik – ne dolgozzon hiába
async function noteKor() {
  if (noteTilt) return false;
  const kell = mems.filter(m => HM.noteKell(m) && !noteRossz.has(m.id + HM.noteHash(m.text))); if (!kell.length) return false;
  const el = parseInt(String(api.me.uid).replace(/\W/g, '').slice(-6), 36) % kell.length || 0;   // több közös gép: máshol kezdik
  lapFut = true; adoAll = { ...adoAll, lap: 'note' }; gepRajz(); let n = 0;
  try {
    for (const m0 of [...kell.slice(el), ...kell.slice(0, el)].slice(0, 4)) {
      if (!ado || adoAll.fut || busyLocal) break;
      const m = mems.find(x => x.id === m0.id); if (!m || !HM.noteKell(m)) continue;   // közben más megírta / törölték
      const text = m.text, t = HM.noteSzur(await Csepp.noteIr(text, { m: await loadKis() }), text);
      const most = mems.find(x => x.id === m.id); if (!most || most.text !== text || !HM.noteKell(most)) continue;
      if (!t) { noteRossz.add(m.id + HM.noteHash(text)); continue; }
      try { await api.memFrissit(m.id, { note: t, noteH: HM.noteHash(text), noteBy: api.me.uid, noteKezi: false }); n++; }
      catch (e) { if (e?.code === 'permission-denied') { noteTilt = true; break; } throw e; }
    }
  } finally { lapFut = false; adoAll = { ...adoAll, lap: '' }; gepRajz(); }
  return n > 0;
}
async function adoLapok() {
  if (!ado || adoAll.fut || busyLocal || lapFut) return;
  try {
    await memek();
    // olvasás-takarékos: a lapokat és a kéréssort egy állandó figyelő tartja frissen (eddig percenként az egész gyűjteményt újraolvasta)
    if (!lapWatchOff || !lapKeresOff) { lapFigyelIndit(); await new Promise(r => setTimeout(r, 2500)); }
    if (adoKor++ % 2 === 0 && await adatKor()) return;   // felváltva: adatlapok, illetve note-ok és témalapok
    if (!lapKeresek.length && await noteKor()) return;   // előbb a hiányzó note-ok (rövid munka), utána a lapok
    const L = lapok, K = lapKeresek;
    const T = HM.temak(mems, { bontas: 'kozepes' }).filter(t => !t.egyeb && t.l.length >= 2);
    const tb = new Map(); const temaB = b => tb.get(b) || tb.set(b, b === 'kozepes' ? T : HM.temak(mems, { bontas: b }).filter(t => !t.egyeb && t.l.length >= 2)).get(b);
    let t = null, kert = false;
    for (const k of K) { t = temaB(k.bontas || 'kozepes').find(t => t.nev === k.nev); if (t) { kert = true; break; } }
    const arva = K.filter(k => Date.now() - (k.at || 0) > 864e5 && !temaB(k.bontas || 'kozepes').some(t => t.nev === k.nev));   // egy napja nem létező téma: kikerül a sorból
    if (arva.length) await api.lapKeresIr(K.filter(k => !arva.includes(k)));
    if (!t) {
      // önfrissítés: minden lap nélküli vagy elavult (új, módosult vagy törölt emlékes) téma sorra kerül – előbb a lap nélküliek, aztán a legtöbb új emlékes;
      // két lap között 2 perc szünet, hogy a kérdések elsőbbséget kapjanak; több közös gép a legsürgősebbek közül különbözőt választ
      if (Date.now() - adoLapUtolso < 2 * 60e3) return;
      const jel = T.map(t => ({ t, a: HM.lapAllapot(HM.lapTemahoz(L, t), t) })).filter(({ a }) => a.mit === 'nincs' || a.mit === 'elavult')
        .sort((x, y) => (y.a.mit === 'nincs') - (x.a.mit === 'nincs') || (y.a.uj || 0) - (x.a.uj || 0) || y.t.l.length - x.t.l.length);
      if (!jel.length) return;
      t = jel[parseInt(String(api.me.uid).replace(/\W/g, '').slice(-6), 36) % Math.min(jel.length, Math.max(1, masGepek().length + 1))].t;
    }
    lapFut = true; adoAll = { ...adoAll, lap: t.nev }; gepRajz();
    await lapKeszit(t, HM.lapTemahoz(L, t));
    adoLapUtolso = Date.now();
    if (kert) { await api.lapKeresIr(lapKeresek.filter(x => x.nev !== t.nev)); }
    console.info('Közös gép – témalap kész:', t.nev);
  } catch (e) { console.warn('közös gép – témalap:', e); }
  finally { lapFut = false; if (adoAll.lap) { adoAll = { ...adoAll, lap: '' }; gepRajz(); } }
}
/* a Neptun NEM dolgozhat a témalapokon: azokat csak a gépek Hydrája írja (a közös gépek magától, a moderátor gépe kérésre) */
/* ⚖️ Ellentmondások (moderátorok): a Hydra az emlékpárokat nézi át, amelyek ugyanarról szólnak, de ütközhetnek.
   Semmi nem változik magától – páronként: „A marad” / „B marad” (a másik törlődik), ✏️ javítás, vagy „Nem ellentmondás” (többé nem hozza fel). */
const nemEllent = () => { try { return new Set(JSON.parse(localStorage.getItem(HM.NEM_ELLENT) || '[]')); } catch (_) { return new Set(); } };
const nemEllentAd = pk => { const s = nemEllent(); s.add(pk); try { localStorage.setItem(HM.NEM_ELLENT, JSON.stringify([...s].slice(-3000))); } catch (_) {} };
function ellentNyit() {
  if (rend?.fut || !api.me.mod) return;
  rend = { ell: true, fut: false, kesz: false, allapot: '', javaslat: [], parok: [], cim: '⚖️ Ellentmondások', fokusz: rend?.fokusz || '' }; rendRajz();
}
async function ellentKeres() {
  if (rend?.fut) return; await memek();
  const fokusz = ($('#ellFok')?.value || '').trim();
  Object.assign(rend, { fut: true, parok: [], fokusz, szerk: null, allapot: 'Keresem az ütköző emlékpárokat…' }); rendRajz();
  const J = HM.ellentJeloltek(mems, { n: Csepp.mobil() ? 25 : 80, fokusz, ki: nemEllent() });
  if (!J.length) { rend.fut = false; rend.allapot = fokusz ? `„${fokusz}” témában nincs gyanús emlékpár` : 'Nincs gyanús emlékpár'; return rendRajz(); }
  let w; try { rend.allapot = 'Felébredek – betöltöm a modellt…'; rendRajz(); w = await loadKis(); }
  catch (e) { console.warn(e); rend.fut = false; rend.allapot = 'Nem sikerült betölteni a modellt'; return rendRajz(); }
  for (const [i, p] of J.entries()) {
    if (!rend?.fut) return;
    rend.allapot = `Átnézem: ${i + 1} / ${J.length} pár · ${rend.parok.length} ellentmondás`; rendRajz();
    try {
      const out = await Csepp.kizar(async () => Csepp.gondolatNelkul((await w.createChatCompletion({ messages: [
        { role: 'system', content: 'Egy közösségi oldal AI-jának emlékeit ellenőrzöd. Szigorúan a megadott formában válaszolsz.' },
        { role: 'user', content: HM.ellentPrompt(p.a.text, p.b.text) }], max_tokens: 120, temperature: 0 }))?.choices?.[0]?.message?.content || ''));
      const ok = HM.ellentValasz(out); if (ok) rend.parok.push({ a: p.a, b: p.b, ok });
    } catch (e) { console.warn('Ellentmondás:', e); }
  }
  rend.fut = false; rend.allapot = rend.parok.length ? `${rend.parok.length} ellentmondás ${J.length} gyanús párból` : `${J.length} gyanús párt néztem át – nincs ellentmondás`; rendRajz();
}
function ellentRajz(el) {
  const P = rend.parok, sz = rend.szerk;
  el.innerHTML = `<div class="rendfej"><b>${rend.cim}</b><span class="${rend.fut ? 'shimmer' : ''}">${esc(rend.allapot)}</span></div>`
    + `<div class="ellker"><input id="ellFok" placeholder="Téma (üresen: minden)" value="${esc(rend.fokusz || '')}"${rend.fut ? ' disabled' : ''}><button class="pill" id="ellInd"${rend.fut ? ' disabled' : ''}>Keresés</button></div>`
    + (P.length ? `<div class="rendlista">${P.map((p, i) => sz === i
      ? `<div class="ellpar"><textarea id="ellA" rows="3">${esc(p.a.text)}</textarea><textarea id="ellB" rows="3">${esc(p.b.text)}</textarea><div class="ellgomb"><button class="pill" data-e="megse" data-i="${i}">Mégse</button><button class="pill" data-e="ment" data-i="${i}" style="border-color:var(--accent)">Mentés</button></div></div>`
      : `<div class="ellpar"><p><b>A</b> ${esc(p.a.text)}</p><p><b>B</b> ${esc(p.b.text)}</p><span>⚖️ ${esc(p.ok)}</span>
        <div class="ellgomb">${(d => d ? [d.a, d.b].map((v, k) => `<button class="pill ellfix" data-e="szam" data-v="${k}" data-i="${i}">${/^\d{3,4}$/.test(v) ? '📅' : '🔢'} ${esc(v)} legyen</button>`).join('') : '')(HM.szamElteres(p.a.text, p.b.text))}<button class="pill" data-e="a" data-i="${i}">A marad</button><button class="pill" data-e="b" data-i="${i}">B marad</button><button class="pill" data-e="szerk" data-i="${i}">✏️ Javítás</button><button class="pill" data-e="nem" data-i="${i}">Nem ellentmondás</button></div></div>`).join('')}</div>` : '')
    + `<div class="szgomb">${rend.fut ? '<button class="pill" id="rendStop">Leállítás</button>' : '<button class="pill" id="rendMegse">Bezárás</button>'}</div>`;
}
async function ellentGomb(b) {
  const i = +b.dataset.i, p = rend.parok[i]; if (!p) return;
  const el = () => { rend.parok.splice(i, 1); rend.szerk = null; rendRajz(); };
  try {
    if (b.dataset.e === 'a' || b.dataset.e === 'b') { b.disabled = true; const t = b.dataset.e === 'a' ? p.b : p.a; await api.memDel(t.id); rend.parok = rend.parok.filter(x => x.a.id !== t.id && x.b.id !== t.id); rend.szerk = null; rendRajz(); toast('🗑 Törölve'); }
    else if (b.dataset.e === 'nem') { nemEllentAd(HM.parKulcs(p.a.id, p.b.id)); el(); }
    else if (b.dataset.e === 'szam') {   // a másik emlékben az eltérő számot átírja erre
      const d = HM.szamElteres(p.a.text, p.b.text); if (!d) return; b.disabled = true;
      const [m, regi, uj] = b.dataset.v === '0' ? [p.b, d.b, d.a] : [p.a, d.a, d.b], t = HM.szamCsere(m.text, regi, uj);
      if (t !== m.text) await api.memFrissit(m.id, { text: t, kw: HM.kulcsok(t) });
      nemEllentAd(HM.parKulcs(p.a.id, p.b.id)); el(); toast(`✏️ Javítva: ${uj}`);
    }
    else if (b.dataset.e === 'szerk') { rend.szerk = i; rendRajz(); }
    else if (b.dataset.e === 'megse') { rend.szerk = null; rendRajz(); }
    else if (b.dataset.e === 'ment') {
      const ta = $('#ellA').value.trim(), tb = $('#ellB').value.trim(); b.disabled = true;
      for (const [m, t] of [[p.a, ta], [p.b, tb]]) {
        if (!t) await api.memDel(m.id);
        else if (t !== m.text) await api.memFrissit(m.id, { text: t, kw: HM.kulcsok(t) });
      }
      nemEllentAd(HM.parKulcs(p.a.id, p.b.id)); el(); toast('✏️ Mentve');
    }
  } catch (e) { console.warn(e); b.disabled = false; toast('Nem sikerült'); }
}
async function rendAlkalmaz() {
  const J = rend.javaslat.filter(x => x.ok); rend.fut = true; let n = 0, hiba = 0;
  for (const x of J) {
    rend.allapot = `Végrehajtom: ${++n} / ${J.length}`; rendRajz();
    try {
      if (x.tip === 'torol') await api.memDel(x.id);
      else if (x.tip === 'atir') await api.memFrissit(x.id, { text: x.uj, kw: HM.kulcsok(x.uj) });
      else if (x.tip === 'osszevon') {
        const a = mems.find(m => m.id === x.cel), b = mems.find(m => m.id === x.id);
        if (a && b) {   // a jobbik örökli a szavazatokat, a használatot és a kötéseket
          const k = { ...(b.k || {}) }; for (const [o, ww] of Object.entries(a.k || {})) k[o] = Math.max(k[o] || 0, ww);
          delete k[a.id]; delete k[b.id];
          const kk = Object.fromEntries(Object.entries(k).sort((p, q) => q[1] - p[1])
            .slice(0, HM.kotMax(mems.length, { ...a, k, uses: (a.uses || 0) + (b.uses || 0) })));
          await api.memFrissit(a.id, { v: { ...(b.v || {}), ...(a.v || {}) }, uses: (a.uses || 0) + (b.uses || 0), k: kk });
        }
        await api.memDel(x.id);
      }
      else if (x.tip === 'osszefuz') {
        const a = mems.find(m => m.id === x.id), tobbi = x.tobbi.map(id => mems.find(m => m.id === id)).filter(Boolean);
        if (a) { await api.memFrissit(a.id, HM.osszevonAdat(a, tobbi, x.uj)); for (const b of tobbi) await api.memDel(b.id); }
      }
    } catch (e) { console.warn('Rendrakás:', x, e); hiba++; }
  }
  rend.fut = false; rend.kesz = true; rend.javaslat = [];
  rend.allapot = hiba ? `Kész – ${J.length - hiba} végrehajtva, ${hiba} nem sikerült` : `Kész – ${J.length} változtatás végrehajtva`; rendRajz();
}
$('#memRendP').onclick = e => {
  if (e.target.id === 'ellInd') return ellentKeres();
  const eb = e.target.closest('button[data-e]'); if (eb) return ellentGomb(eb);
  const cb = e.target.closest('input[data-j]'); if (cb) { rend.javaslat[+cb.dataset.j].ok = cb.checked; const b = $('#rendOk'); if (b) b.textContent = `Alkalmaz (${rend.javaslat.filter(x => x.ok).length})`; return; }
  if (e.target.id === 'rendStop') { rend.fut = false; rend.allapot = `Leállítva – ${rend.javaslat.length} javaslat`; rendRajz(); }
  else if (e.target.id === 'rendMegse') { rend = null; rendRajz(); memRender(); }
  else if (e.target.id === 'rendOk') rendAlkalmaz();
};
$('#memRend').onclick = ellentNyit;
$('#memRendP').onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'ellFok') ellentKeres(); };
/* a vendégek emlékei egyben törölhetők (moderátorok) – kétlépcsős, felugró ablak nélkül */
$('#memVendeg').onclick = async e => {
  const b = e.currentTarget, l = mems.filter(m => m.vendeg); if (!l.length) return;
  if (!b.classList.contains('bad')) { b.classList.add('bad'); b.textContent = `Biztos? (${l.length})`; setTimeout(() => { if (b.isConnected && b.classList.contains('bad')) { b.classList.remove('bad'); vendegGomb(); } }, 3000); return; }
  b.classList.remove('bad'); b.disabled = true; let n = 0;
  for (const m of l) { try { await api.memDel(m.id); n++; } catch (err) { console.warn(err); } }
  b.disabled = false; toast(`🧹 ${n} vendégemlék törölve`); vendegGomb();
};
function vendegGomb() { const n = mems.filter(m => m.vendeg).length, b = $('#memVendeg'); b.hidden = !api.me.mod || !n; if (!b.classList.contains('bad')) b.textContent = `🗑 Vendég (${n})`; }
function memNyit() { $('#memRend').hidden = $('#memDup').hidden = $('#memAdl').hidden = $('#memLap').hidden = !api.me.mod; $('#mem').hidden = false; memRender(); memek().then(memRender); if (memNezet === 'lista' && matchMedia('(pointer:fine)').matches) setTimeout(() => $('#memQ').focus(), 50); }
$('#memBtn').onclick = memNyit; $('#memBtnM').onclick = memNyit;
/* 🕸️ nyilvános emlékháló: bárki nézheti; nézetet és bontást válthat, a témák nevei látszanak, az emlékek szövege nem.
   Élőben: ha egy emléket használnak (nő a használata) vagy új születik, felvillan. Nincs szerkesztés, törlés, szavazás. */
let NY = null, nyhKesz = false;
const nyhNyitva = () => !$('#nyh').hidden;
function nyhRajz() {
  if (!NY) NY = halo($('#nyhCv'), { onValaszt: nyhInfo });
  const T = NY.adat(mems, HM.szomszedsag(mems), uiTemak());
  if (NY.mod !== haloMod()) NY.modValt(haloMod());
  for (const b of $('#nyhMod').children) b.classList?.toggle('on', b.dataset?.m === NY.mod);
  if (NY.kot !== haloKot()) NY.kotValt(haloKot()); for (const b of $('#nyhKot').children) b.classList?.toggle('on', b.dataset?.k === NY.kot);
  const bo = HM.bontas(); for (const b of $('#nyhBontas').children) b.classList?.toggle('on', b.dataset?.b === bo);
  $('#nyhTemak').innerHTML = T.map(t => `<button data-tema="${esc(t.nev)}" class="${NY.fokusz === t.nev ? 'on' : ''}" style="--c:${t.szin}"><i></i>${t.kezi ? '📌 ' : ''}${esc(t.nev)} <span>${t.n}</span></button>`).join('');
  $('#nyhDb').textContent = `${mems.length} emlék · ${T.filter(t => !t.egyeb).length} téma`;
  NY.indit();
}
/* mini népszerűség-háló a jobb felső sarokban (kapcsolóval, a böngésző megjegyzi): mindig a teljes kört mutatja,
   a válaszhoz használt és az új emlékek felvillannak; rákattintva a nagy Háló nyílik meg */
/* írási hibák / beragadt írások jelzése: ha a szerver nem fogadja az írást (pl. elfogyott a Firebase napi írási kerete: resource-exhausted),
   az emlék csak helyben látszik, és újratöltéskor eltűnik / a törölt visszajön */
let irasJelzett = 0;
HM.irasHibaKezelo(e => { console.warn('emlék írása:', e); toast(/resource-exhausted|quota/i.test(String(e?.code || e?.message)) ? '⚠️ Elfogyott a Firebase napi írási kerete – az emlékek most nem mentődnek' : '⚠️ Az emlék mentése / törlése nem sikerült: ' + String(e?.code || e?.message || e).slice(0, 60)); },
  () => { if (Date.now() - irasJelzett < 60e3) return; irasJelzett = Date.now(); toast('⚠️ A szerver nem igazolja vissza a mentést / törlést – lehet, hogy elfogyott a Firebase napi kerete, vagy akadozik a net. Újratöltés előtt várj.'); });
/* önálló oldalként (nem beágyazva): vissza a HGWS-re gomb */
if (window.top === window) document.querySelectorAll('.vissza').forEach(a => { a.hidden = false; });
/* ⚡ Többszálú futás (Modellek és futtatás): az oldal elszigetelt módban fut-e (crossOriginIsolated), hány szál; kikapcsolható */
const szalBe = () => store.get('hgws_hydra_szal') !== '0';
function szalRajz() {
  const s = $('#szalSav'); if (!s) return;
  const iz = !!window.crossOriginIsolated, n = navigator.hardwareConcurrency || 0;
  $('#szalMost').textContent = iz ? `be · ${n} szál a gépen` : window.top !== window ? 'beágyazva nem lehet – nyisd meg önálló oldalként' : szalBe() ? 'ez a böngésző nem támogatja' : 'ki';
  for (const b of s.querySelectorAll('[data-s]')) b.classList.toggle('on', (b.dataset.s === '1') === szalBe());
}
const MINI_K = 'hgws_hydra_mini';
let MINI = null, miniKesz = false;
const miniOn = () => store.get(MINI_K) === '1';
function miniRajz() {
  if (!miniOn()) return;
  if (!MINI) MINI = halo($('#miniCv'), { szovegNelkul: true, teljes: true });
  MINI.adat(mems, HM.szomszedsag(mems), uiTemak());
  if (MINI.mod !== 'nepszeruseg') MINI.modValt('nepszeruseg');
  if (MINI.kot !== 'vaz') MINI.kotValt('vaz');
  MINI.indit();
}
function miniAllit() {
  const on = miniOn(); $('#mini').hidden = !on; $('#mini').parentElement.classList.toggle('minion', on); $('#miniBtn').classList.toggle('on', on); $('#miniBtn').setAttribute('aria-pressed', on);
  if (on) { miniKesz = false; miniRajz(); memek().then(() => { miniRajz(); miniKesz = true; }); } else MINI?.stop?.();
}
function miniFrissit(elozo) {
  if (!miniOn() || !MINI) return;
  const regi = new Map((elozo || []).map(m => [m.id, m.uses || 0]));
  const vilag = miniKesz ? mems.filter(m => !regi.has(m.id) || (m.uses || 0) > regi.get(m.id)).map(m => m.id) : [];
  miniRajz(); if (vilag.length) MINI.villant(vilag);
}
const miniVillant = ids => { if (miniOn() && MINI && ids?.length) MINI.villant(ids); };
$('#miniBtn').onclick = () => { store.set(MINI_K, miniOn() ? '0' : '1'); miniAllit(); };
$('#mini').onclick = () => nyhNyit();
function nyhInfo(id) {
  const m = mems.find(x => x.id === id), el = $('#nyhInfo'); if (!el) return;
  if (!m) { el.hidden = true; el.innerHTML = ''; return; }
  const { fel, le } = HM.szavazatok(m), tn = (uiUtolso || []).find(t => !t.egyeb && t.l.some(x => x.id === id))?.nev || '';
  el.hidden = false; el.innerHTML = `<div class="memrow"><div>${noteHtml(m)}<p>${esc(m.text)}</p><span>${esc(tn)}${tn ? ' · ' : ''}👍 ${fel} · 👎 ${le} · ${m.uses || 0}× használva · 🔗 ${kotDb(id)} kötés${keziJel(m)}</span></div></div>`;
}
function nyhFrissit(elozo) {
  if (!nyhNyitva()) return;
  const regi = new Map((elozo || []).map(m => [m.id, m.uses || 0]));
  const vilag = nyhKesz ? mems.filter(m => !regi.has(m.id) || (m.uses || 0) > regi.get(m.id)).map(m => m.id) : [];
  nyhRajz(); if (vilag.length) NY.villant(vilag);
}
function nyhNyit() { $('#nyh').hidden = false; nyhKesz = false; nyhRajz(); memek().then(() => { nyhRajz(); nyhKesz = true; }); }
function nyhCsuk() { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); $('#nyh').classList.remove('nagy'); $('#nyh').hidden = true; NY?.stop?.(); }
$('#haloBtn').onclick = nyhNyit;
$('#nyhBezar').onclick = nyhCsuk;
$('#nyh').addEventListener('click', e => { if (e.target.id === 'nyh') nyhCsuk(); });
$('#nyhNagy').onclick = () => {
  const el = $('#nyh'), on = !el.classList.contains('nagy'); el.classList.toggle('nagy', on); $('#nyhNagy').innerHTML = on ? '🗗<span class="t"> Kicsinyítés</span>' : '⛶<span class="t"> Nagyítás</span>';
  try { if (on) el.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); } catch (_) {}
  NY?.kozepre?.(); NY?.indit();
};
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && $('#nyh').classList.contains('nagy')) { $('#nyh').classList.remove('nagy'); $('#nyhNagy').innerHTML = '⛶<span class="t"> Nagyítás</span>'; NY?.kozepre?.(); } });
$('#nyhMod').onclick = e => { const b = e.target.closest('[data-m]'); if (!b || !NY) return; store.set(HALO_MOD, b.dataset.m); NY.modValt(b.dataset.m); for (const x of $('#nyhMod').children) x.classList.toggle('on', x === b); };
$('#nyhBontas').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; store.set(HM.BONTAS, b.dataset.b); nyhRajz(); };
$('#nyhTemak').onclick = e => { const b = e.target.closest('[data-tema]'); if (!b || !NY) return; NY.temara(b.dataset.tema); for (const x of $('#nyhTemak').children) x.classList.toggle('on', x.dataset.tema === NY.fokusz); };
$('#memQ').oninput = memRender;
$('#memInfo').addEventListener('input', e => { if (e.target.id === 'szovoQ' && szovo) { szovo.q = e.target.value; szovoTalalat(); } });
$('#memBontas').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; store.set(HM.BONTAS, b.dataset.b); temaNyit = null; memRender(); };
$('#memTemak').onclick = e => { const b = e.target.closest('[data-tema]'); if (!b || !H) return; H.temara(b.dataset.tema); for (const x of $('#memTemak').children) x.classList.toggle('on', x.dataset.tema === H.fokusz); temaGomb(); };
/* megjelenítési mód (a böngésző megjegyzi) */
const HALO_KOT = 'hgws_hydra_halokot', haloKot = () => ['vaz', 'eros', 'mind', 'nincs'].includes(store.get(HALO_KOT)) ? store.get(HALO_KOT) : 'vaz';
for (const [sav, h] of [['#memKot', () => H], ['#nyhKot', () => NY]]) $(sav).onclick = e => { const b = e.target.closest('[data-k]'); if (!b || !h()) return; store.set(HALO_KOT, b.dataset.k); h().kotValt(b.dataset.k); for (const x of $(sav).children) x.classList.toggle('on', x.dataset?.k === b.dataset.k); };
const HALO_MOD = 'hgws_hydra_halomod', haloMod = () => ['szigetek', 'szabad', 'kor', 'idovonal', 'nepszeruseg'].includes(store.get(HALO_MOD)) ? store.get(HALO_MOD) : 'szigetek';
$('#memMod').onclick = e => { const b = e.target.closest('[data-m]'); if (!b || !H) return; store.set(HALO_MOD, b.dataset.m); H.modValt(b.dataset.m); for (const x of $('#memMod').children) x.classList.toggle('on', x.dataset.m === b.dataset.m); };
/* egész téma törlése (moderátorok): a listában a téma fejlécén, a hálóban a kiemelt témánál – kétlépcsős, felugró ablak nélkül */
function temaIds(nev) { return ((uiUtolso || uiTemak()).find(t => t.nev === nev)?.l || []).map(m => m.id); }
async function temaTorol(nev, b) {
  const ids = temaIds(nev); if (!ids.length || !api.me.mod) return;
  if (!b.classList.contains('bad')) { const r = b.textContent; b.classList.add('bad'); b.textContent = `Biztos? (${ids.length})`; setTimeout(() => { if (b.isConnected && b.classList.contains('bad')) { b.classList.remove('bad'); b.textContent = r; } }, 3000); return; }
  b.classList.remove('bad'); b.disabled = true; let n = 0;
  for (const id of ids) { try { await api.memDel(id); n++; } catch (err) { console.warn(err); } }
  b.disabled = false; toast(`🗑 „${nev}” téma törölve (${n} emlék)`); if (H?.fokusz === nev) H.temara(nev); memRender();
}
function temaGomb() { const b = $('#temaDel'), f = H?.fokusz; b.hidden = !api.me.mod || !f; $('#temaEdit').hidden = b.hidden; if (f) $('#temaEdit').dataset.t = f; if (f && !b.classList.contains('bad')) b.textContent = `🗑 „${f}” téma törlése (${temaIds(f).length})`; }
$('#temaDel').onclick = e => temaTorol(H?.fokusz, e.currentTarget);
$('#temaEdit').onclick = e => temaSzerk(e.currentTarget.dataset.t);
/* kézi halmaz (moderátor): név, kulcsszavak, prioritás – a beillő emlékek automatikusan bekerülnek */
let hSzerk = null;
function halmazNyit(id, elo = null) {
  const h = id ? HM.halmazok().find(x => x.id === id) : null; hSzerk = h?.id || null;
  $('#hNev').value = h?.nev || elo?.nev || ''; $('#hKw').value = (h?.kw || elo?.kw || []).join(', '); $('#hPrio').value = String(h?.prio || 3);
  $('#hTorol').hidden = !h; $('#hTorol').classList.remove('bad'); $('#hTorol').textContent = 'Halmaz törlése'; $('#hMsg').textContent = '';
  $('#halmazP').hidden = false; $('#hNev').focus();
}
$('#halmazUj').onclick = () => $('#halmazP').hidden || hSzerk ? halmazNyit(null) : ($('#halmazP').hidden = true);
$('#hMegse').onclick = () => { $('#halmazP').hidden = true; hSzerk = null; };
$('#hMent').onclick = async () => {
  const nev = $('#hNev').value.trim(), kw = $('#hKw').value.split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
  if (!nev) return ($('#hMsg').textContent = 'Adj nevet.'); if (!kw.length) return ($('#hMsg').textContent = 'Adj meg kulcsszót.');
  $('#hMent').disabled = true;
  try { await api.halmazMent({ id: hSzerk, nev, kw, prio: +$('#hPrio').value }); $('#halmazP').hidden = true; hSzerk = null; temaNyit?.add(nev); memRender(); toast('📌 Halmaz mentve'); }
  catch (e) { console.warn(e); $('#hMsg').textContent = 'Nem sikerült menteni.'; } finally { $('#hMent').disabled = false; }
};
$('#hTorol').onclick = async () => {
  const b = $('#hTorol'); if (!hSzerk) return;
  if (!b.classList.contains('bad')) { b.classList.add('bad'); b.textContent = 'Biztos? (az emlékek maradnak)'; return; }
  try { await api.halmazDel(hSzerk); $('#halmazP').hidden = true; hSzerk = null; memRender(); toast('Halmaz törölve'); } catch (e) { console.warn(e); $('#hMsg').textContent = 'Nem sikerült törölni.'; }
};
$('#memList').addEventListener('click', e => { const h = e.target.closest('[data-hedit]'); if (!h) return; e.preventDefault(); e.stopPropagation(); halmazNyit(h.dataset.hedit); }, true);
$('#memList').addEventListener('click', e => { const h = e.target.closest('[data-tedit]'); if (!h) return; e.preventDefault(); e.stopPropagation(); temaSzerk(h.dataset.tedit); }, true);
/* automatikus téma szerkesztése: kézi halmazzá válik (a megadott névvel, a téma leggyakoribb kulcsszavaival, állítható prioritással) */
function temaSzerk(nev) {
  const t = (uiUtolso || uiTemak()).find(x => x.nev === nev); if (!t) return;
  if (t.kezi) return halmazNyit(t.id);
  // a leggyakoribb szótövek – a szövegben előforduló teljes szóalakkal (olvashatóbb, és a halmaz ugyanúgy illeszti)
  const db = new Map(), alak = new Map();
  for (const m of t.l) { const lat = new Set(); for (const sz of String(m.text).match(/[\p{L}\d-]{3,}/gu) || []) { const s = HM.kulcsok(sz)[0]; if (!s || lat.has(s)) continue; lat.add(s); db.set(s, (db.get(s) || 0) + 1); const a = alak.get(s) || new Map(); a.set(sz.toLowerCase(), (a.get(sz.toLowerCase()) || 0) + 1); alak.set(s, a); } }
  const kw = [...db].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s]) => [...alak.get(s)].sort((a, b) => b[1] - a[1])[0][0]);
  halmazNyit(null, { nev: t.nev, kw }); if (memNezet !== 'lista') $('#halmazP').scrollIntoView?.({ block: 'nearest' });
}
$('#memList').addEventListener('click', e => { const b = e.target.closest('[data-tdel]'); if (!b) return; e.preventDefault(); e.stopPropagation(); temaTorol(b.dataset.tdel, b); }, true);
$('#mem').onclick = async e => {
  if (e.target.id === 'mem' || e.target.id === 'memBezar') { $('#mem').hidden = true; H?.stop(); return; }
  const n = e.target.closest('#memSeg button'); if (n) { memNezet = n.dataset.n; memRender(); return; }
  const nb = e.target.closest('[data-nb]'); if (nb) { szovo = null; H?.valaszt(nb.dataset.nb); return; }
  // 🧬 kézi háló-szövés
  const fg = e.target.closest('[data-figy]'); if (fg) { figyVar?.(fg.dataset.figy === '1'); return; }
  const sz = e.target.closest('[data-szovo]');
  if (sz) {
    if (sz.dataset.szovo === '1') { szovo = { id: H.sel, q: '' }; memInfo(H.sel); $('#szovoQ')?.focus(); }
    else if (sz.dataset.szovo === '0') { szovo = null; memInfo(H.sel); }
    else { const id = sz.closest('[data-id]').dataset.id; $('#memQ').value = ''; memNezet = 'halo'; memRender(); H.valaszt(id); }   // a listából: a Hálóban nyílik
    return;
  }
  const ku = e.target.closest('[data-kotuj]'); if (ku && szovo) { const a = szovo.id; szovo = null; if (!await ujKotes(a, ku.dataset.kotuj)) memInfo(H.sel); return; }
  const kt = e.target.closest('[data-kot]');
  if (kt && H?.sel) {
    const a = H.sel, o = kt.closest('[data-o]').dataset.o, w = HM.szomszedsag(mems).get(a)?.get(o) || 0, x = kt.dataset.kot;
    if (x === '+' || x === '-') { if (!await szovesFigy()) return; const v = Math.max(.1, Math.min(1, Math.round((w + (x === '+' ? .1 : -.1)) * 10) / 10)); kotHelyben(a, o, v); keziHalaszt(HM.kotHely(a, o).join('~'), () => api.memKot(a, o, v)); return; }
    { const s = HM.kotHely(a, o).join('~'); clearTimeout(szVar.get(s)?.t); szVar.delete(s); }
    await keziMent(() => api.memKot(a, o, x === 'auto' ? null : 0), x === '0' ? '✂ Szétválasztva' : x === 'auto' ? '↺ Újra a tanult érték él' : ''); return;
  }
  const nn = e.target.closest('[data-np]');
  if (nn && H?.sel) {
    const m = mems.find(x => x.id === H.sel); if (!m) return; const p = HM.pontok(m), x = nn.dataset.np;
    if (!await szovesFigy()) return; const v = x === 'auto' ? null : Math.max(-HM.NP_MAX, Math.min(HM.NP_MAX, p.fel - p.le + +x));
    npHelyben(m.id, v); keziHalaszt('np~' + m.id, () => api.memNep(m.id, v)); return;
  }
  // ✏️ emlék szerkesztése (moderátor): a sor helyben szerkeszthetővé válik
  const me = e.target.closest('[data-medit]');
  if (me) {
    const row = me.closest('[data-id]'), m = mems.find(x => x.id === row.dataset.id); if (!m || row.querySelector('.medit')) return;
    row.querySelector('p').outerHTML = `<div class="medit"><textarea rows="3">${esc(m.text)}</textarea><div><button class="pill" data-mm="megse">Mégse</button><button class="pill" data-mm="ment" style="border-color:var(--accent)">Mentés</button></div></div>`;
    const ta = row.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); return;
  }
  // 📝 note szerkesztése (moderátor); üresen mentve törlődik, és a közös gépek újat írnak
  const ne = e.target.closest('[data-nedit]');
  if (ne) {
    const row = ne.closest('[data-id]'), m = mems.find(x => x.id === row.dataset.id); if (!m || row.querySelector('.medit')) return;
    row.querySelector('.mnote')?.remove();
    row.querySelector('p').insertAdjacentHTML('afterend', `<div class="medit"><textarea rows="3" maxlength="${HM.NOTE_MAX}" placeholder="Note">${esc(m.note || '')}</textarea><div><button class="pill" data-mm="megse">Mégse</button><button class="pill" data-mm="note" style="border-color:var(--accent)">Mentés</button></div></div>`);
    row.querySelector('textarea').focus(); return;
  }
  const mm = e.target.closest('[data-mm]');
  if (mm?.dataset.mm === 'note') {
    const row = mm.closest('[data-id]'), m = mems.find(x => x.id === row.dataset.id); if (!m) return;
    const t = row.querySelector('textarea').value.replace(/\s+/g, ' ').trim().slice(0, HM.NOTE_MAX), d = { note: t, noteH: t ? HM.noteHash(m.text) : '', noteBy: api.me.uid, noteKezi: !!t };
    mm.disabled = true;
    try { await api.memFrissit(m.id, d); Object.assign(m, d); toast(t ? '📝 Note mentve' : '📝 Note törölve'); memRender(); if (H?.sel) memInfo(H.sel); }
    catch (err) { console.warn(err); mm.disabled = false; toast(err.code === 'permission-denied' ? 'Nem menthető: az új firestore.rules még nincs közzétéve.' : 'Nem sikerült menteni.'); }
    return;
  }
  if (mm) {
    const row = mm.closest('[data-id]'), m = mems.find(x => x.id === row.dataset.id);
    if (mm.dataset.mm === 'megse' || !m) { memRender(); if (H?.sel) memInfo(H.sel); return; }
    const t = HM.szoKorlat(row.querySelector('textarea').value); if (t.length < 8) return toast('Túl rövid');
    mm.disabled = true;
    try { if (t !== m.text) { await api.memFrissit(m.id, { text: t, kw: HM.kulcsok(t) }); m.text = t; m.kw = HM.kulcsok(t); } toast('✏️ Emlék mentve'); memRender(); if (H?.sel) memInfo(H.sel); }
    catch (err) { console.warn(err); mm.disabled = false; toast('Nem sikerült menteni.'); }
    return;
  }
  const b = e.target.closest('[data-del]'); if (!b) return;
  // kétlépcsős törlés (felugró ablak nélkül): első koppintásra „Biztos?”
  const id = b.closest('[data-id]')?.dataset.id; if (!id) return;
  const ujra = () => { for (const x of document.querySelectorAll('#mem [data-id]')) { const d = x.querySelector('[data-del]'); if (!d) continue; const on = torolKert === x.dataset.id; d.classList.toggle('bad', on); d.textContent = on ? 'Biztos?' : '🗑'; } };
  if (torolKert !== id) { torolKert = id; ujra(); clearTimeout(torolIdo); torolIdo = setTimeout(() => { torolKert = null; ujra(); }, 5000); return; }
  torolKert = null; clearTimeout(torolIdo); b.disabled = true; b.textContent = '…';
  try { await api.memDel(id); mems = mems.filter(m => m.id !== id); document.querySelectorAll(`#mem [data-id="${CSS.escape(id)}"]`).forEach(x => x.remove()); if (H?.sel === id) H.valaszt(null); toast('🧠 Emlék törölve'); }
  catch (err) { console.warn(err); b.disabled = false; ujra(); toast('Nem sikerült törölni.'); }
};
$('#szem').addEventListener('input', szemSzamol);
$('#szem').onclick = e => {
  if (e.target.id === 'szem' || e.target.id === 'szemMegse') { $('#szem').hidden = true; return; }
  const b = e.target.closest('button[data-alap]'); if (!b) return;
  const k = b.dataset.alap, a = szemAlap(k);
  if (!a) { toast('Az alap szövege csak akkor tölthető be, ha a Hydra-híd fut ezen a gépen.'); return; }
  $('#sz_' + k).value = a; szemSzamol();
};
$('#szemMent').onclick = async () => {
  const d = {}; for (const [k, max] of SZEM) { d[k] = $('#sz_' + k).value.trim(); if (d[k].length > max) { toast('Túl hosszú szöveg – rövidítsd le.'); return; } }
  // ami szóról szóra az alap, azt üresként mentjük, így az alap későbbi javítása is érvényesül
  for (const [k] of SZEM) if (d[k] === szemAlap(k).trim()) d[k] = '';
  d.neptun = d.ultra;   // egy Neptun-személyiség: az oldalé és a közösségé ugyanaz
  try { await api.setSzem(d); $('#szem').hidden = true; toast('🎭 Személyiség elmentve'); }
  catch (e) { toast(e.code === 'permission-denied' ? 'Nem menthető: az új firestore.rules még nincs közzétéve.' : 'Nem sikerült menteni: ' + (e.code || e.message)); }
};
$('#notifBtn').onclick = () => { if ('Notification' in window) Notification.requestPermission().then(p => toast(p === 'granted' ? 'Értesítések bekapcsolva' : 'Az értesítés nincs engedélyezve')); };

function onChats(list) {
  chats = list.sort((a, b) => ms(b.lastAt) - ms(a.lastAt));
  let unread = 0;
  for (const c of chats) {
    if (c.unread) unread++;
    const t = ms(c.lastAt);
    // ha az automata válaszol, a kérdésről nem megy értesítés (csak ha a válasz nem sikerül – lásd aiPump)
    if (!firstChats && c.unread && lastSeenAt[c.id] !== t && !aiActive() && !(mod === 'ai' && aiMashol())) {
      api.blip?.();
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification('Hydra – ' + nick(c), { body: c.lastText || '' });
    }
    lastSeenAt[c.id] = t;
  }
  firstChats = false;
  document.title = (unread ? `(${unread}) ` : '') + 'Hydra · HGWS';
  $('#chats').innerHTML = chats.length ? chats.map(c => `<div class="item ${c.unread ? 'unread' : ''} ${c.id === sel ? 'sel' : ''}" data-id="${c.id}">
      <div class="n">${esc(nick(c))}<small>${when(c.lastAt)}</small></div><div class="t">${esc(c.lastText || '')}</div></div>`).join('')
    : '<div class="empty" style="margin-top:20vh">Még senki nem írt a Hydrának.</div>';
  if (sel && !chats.some(c => c.id === sel)) closeChat();
  const c = chats.find(x => x.id === sel); if (c?.unread && !document.hidden) api.markRead(sel);
  aiSweep();
}
$('#chats').onclick = e => { const el = e.target.closest('.item'); if (el) openChat(el.dataset.id); };

function openChat(id) {
  sel = id; $('#adm').classList.add('open'); $('#delBtn').hidden = false;
  for (const el of document.querySelectorAll('.item')) el.classList.toggle('sel', el.dataset.id === id);
  const c = chats.find(x => x.id === id);
  $('#cname').textContent = c ? nick(c) + (c.model ? ' · ' + c.model : '') : '';
  offMsgs?.(); offMsgs = api.watchMsgs(id, list => {
    const box = $('#amsgs'); let t = null;
    box.innerHTML = list.map(m => { const sep = m.t !== t ? `<div class="tsep">— ${m.t + 1}. beszélgetés —</div>` : ''; t = m.t;
      return sep + `<div class="m ${m.role}">${esc(m.text)}<small>${m.role === 'ai' ? 'Hydra (' + (!m.by || m.by === api.me.uid ? 'te' : api.admins?.[m.by] || 'társ') + ')' : 'Látogató'} · ${when(m.at)}</small></div>`; }).join('') || '<div class="empty">Üres beszélgetés.</div>';
    box.scrollTop = box.scrollHeight;
  });
  if (c?.unread) api.markRead(id);
  $('#reply').focus();
}
function closeChat() { sel = null; offMsgs?.(); offMsgs = null; $('#adm').classList.remove('open'); $('#delBtn').hidden = true; $('#cname').textContent = 'Válassz beszélgetést'; $('#amsgs').innerHTML = '<div class="empty">Válassz egy beszélgetést bal oldalt.</div>'; }
$('#backBtn').onclick = closeChat;
$('#delBtn').onclick = async () => { if (sel && confirm('Biztos törlöd ezt a beszélgetést?')) { const id = sel; closeChat(); try { await api.del(id); } catch (e) { toast('Nem sikerült törölni.'); } } };
document.addEventListener('visibilitychange', () => { const c = chats.find(x => x.id === sel); if (!document.hidden && c?.unread) api.markRead(sel); });

async function sendReply() {
  const r = $('#reply'), text = r.value.trim(), c = chats.find(x => x.id === sel);
  if (!text || !c) return;
  r.value = '';
  try { await api.reply(sel, text, c.t ?? 0); } catch (e) { r.value = text; toast('Nem sikerült elküldeni: ' + (e.code || e.message)); }
}
$('#replyBtn').onclick = sendReply;
$('#reply').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendReply(); } });

/* ---------- háttér: lassan felszálló buborékok ---------- */
(() => {
  const cv = $('#fx'); if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = cv.getContext('2d'); let W, H, dpr; const B = [];
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; };
  size(); addEventListener('resize', size);
  const add = y => B.push({ x: Math.random() * W, y: y ?? H + 20 * dpr, r: (1 + Math.random() * 3.5) * dpr, v: (0.15 + Math.random() * 0.5) * dpr, w: Math.random() * 6.28, a: 0.15 + Math.random() * 0.35 });
  for (let i = 0; i < 40; i++) add(Math.random() * H);
  (function loop() {
    g.clearRect(0, 0, W, H);
    for (const b of B) {
      b.y -= b.v; b.w += 0.02; const x = b.x + Math.sin(b.w) * 8 * dpr;
      g.beginPath(); g.arc(x, b.y, b.r, 0, 6.283);
      g.strokeStyle = `rgba(140,215,255,${b.a})`; g.lineWidth = dpr; g.stroke();
      g.fillStyle = `rgba(140,215,255,${b.a * 0.18})`; g.fill();
      if (b.y < -10) { Object.assign(b, { y: H + 10 * dpr, x: Math.random() * W }); }
    }
    if (!document.hidden) requestAnimationFrame(loop); else setTimeout(() => requestAnimationFrame(loop), 500);
  })();
})();

/* ============================================================
   INDÍTÁS
   ============================================================ */
let chatStarted = false, adminStarted = false;
function startChat() {
  view('chat'); if (chatStarted) return; chatStarted = true;
  $('#meName').textContent = api.me.name; $('#meAv').textContent = (api.me.name[0] || 'V').toUpperCase();
  showWelcome(); api.watchMine(onMine);
  api.watchStatus(s => { st = s; drawStatus(); });
  api.watchSzem?.(s => { szem = s || {}; });
  input.focus();
}
/* automatikus összevonás (a vezérlőpulton, ha Neptun ébren van): 15 percenként legfeljebb 3 csoport hasonló emlék egybe fűzve –
   csak ha együtt sem túl hosszúak, és a kimenetben minden név és szám megmarad (különben nem nyúl hozzá); sorban, a Neptun-formálás után */
function autoOsszevon() {
  neptunSor = neptunSor.then(async () => {
    try {
      if (!aiActive()) return;
      const cs = HM.osszevonJeloltek(await memek(), { n: 3 });
      for (const c of cs) {
        const r = await hid('chat', { messages: [{ role: 'user', content: HM.osszefuzPrompt(c.map(m => m.text)) }], system: NEPTUN_EMLEK_SYS });
        const uj = HM.osszefuzEllenoriz(c.map(m => m.text), Csepp.gondolatNelkul(r.ok ? String(r.data?.text || '') : ''));
        if (!uj) continue;
        const [a, ...tobbi] = c;
        await api.memFrissit(a.id, HM.osszevonAdat(a, tobbi, uj));
        for (const b of tobbi) await api.memDel(b.id);
        console.info('🧩 Összevonva:', c.map(m => m.text), '→', uj);
      }
    } catch (e) { console.warn('Automatikus összevonás:', e); }
  });
}
function startAdmin() {
  view('admin'); if (adminStarted) return; adminStarted = true;
  // automatikus összevonás KIKAPCSOLVA (a beolvasztott emlékek törlődtek) – emlék csak kézzel törölhető
  // setTimeout(autoOsszevon, 2 * 60e3); setInterval(autoOsszevon, 15 * 60e3);
  api.watchChats(onChats); api.watchAiq?.(onAiq); setOnline(true);
  // a főkapcsoló állása a közös meta/hydra-ból jön (ha a másik válaszoló átállítja, itt is átvált)
  api.watchStatus(s => {
    stA = s;
    if (s && (s.mod === 'ember' || s.mod === 'ai') && s.mod !== mod) { mod = s.mod; store.set('hgws_hydra_mod', mod); beatNow(); if (mod === 'ai') aiSweep(); }
    drawAi();
  });
  setInterval(drawAi, 30e3);
  api.watchSzem?.(s => { szem = s || {}; });
  // a gép saját ablakában (?gep) a modell mindig magától bekapcsol, és a hidat közvetlenül éri el (reléablak nélkül)
  drawAi(); if (GEP || store.get('hgws_hydra_ai') === '1') aiSet(true);
}
function route() {
  // a gép ablaka belépés nélkül semmire nem jó: szóljunk, mit kell tenni
  if (GEP && !api.me.owner && !$('#gepInfo')) {
    const a = document.createElement('a'); a.id = 'gepInfo'; a.href = '../../belepes.html';
    a.textContent = 'Ez a Hydra-gép ablaka, de itt még nem vagy belépve. Kattints ide, lépj be a saját fiókoddal, aztán zárd be ezt az ablakot és indítsd újra a Hydra-hid-inditas.bat fájlt.';
    a.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99;padding:12px 16px;text-align:center;background:#e8b656;color:#0a0f1a;font-weight:600;text-decoration:none';
    document.body.appendChild(a);
  }
  api.me.owner && location.hash !== '#lato' ? startAdmin() : startChat();
}
$('#toChat').onclick = () => { location.hash = 'lato'; };
$('#toAdmin').onclick = () => { location.hash = ''; };
addEventListener('hashchange', () => { if (api) route(); });

(async () => {
  try { api = DEMO ? demoApi() : await fireApi(); }
  catch (e) { console.warn(e); $('[data-v="load"]').textContent = 'A Hydra most nem érhető el. Próbáld újra később!'; return; }
  $('#toAdmin').hidden = !api.me.owner;
  $('#memBtnM').hidden = !api.me.mod || api.me.owner;
  $('#modelName').textContent = modelNev();
  route();
  // közös gépek: ki van online; a béta tesztelő megosztása (ha legutóbb be volt kapcsolva, újraindul)
  try { api.gepek(l => { gepek = l; gepRajz(); }); } catch (e) { console.warn(e); }
  gepRajz();
  if (api.me.mod) api.betaSzinkron?.();
  lapAutoIndit();
  miniAllit();
  if (api.me.beta && store.get('hgws_hydra_ado') === '1') adoValt();
})();
