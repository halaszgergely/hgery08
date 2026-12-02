/* HGWS – Hydra „AI”. A látogató chatbotnak látja; a válaszokat a tulaj írja ugyanitt, a vezérlőpulton.
   Adatok (firestore.rules „Hydra” szakasz):
     hydra/{uid}            { lastAt, lastText, unread, model, name, t }   t = az aktuális beszélgetés (szál) sorszáma
     hydra/{uid}/msgs/{id}  { role: 'user' | 'ai', text, at, t }
     meta/hydra             { online, at }   – a tulaj jelenléte (percenkénti szívverés)
   Értesítés a tulajnak, ha valaki ír (egy „olvasatlan sorozat” első üzeneténél, és ha 3 percnél több szünet volt):
     – a webhely csengőjébe: users/{tulaj}/notifs (type: 'hydra')
     – telefonra: ntfy.sh – az ntfy appban iratkozz fel erre a témára: NTFY_TEMA (ha üres, nincs telefonos értesítés)
   Helyi előnézet Firebase nélkül: ?demo (látogató) · ?demo&owner (vezérlőpult) */
// akik a Hydra nevében válaszolhatnak (a tulaj + Zero) – a firestore.rules hydraAdmin() listájával egyezzen
const ZERO_UID = 'JTOz7H2at9SYP6ARzMorWlaVhpw2';
const NTFY_TEMA = 'hgws-hydra-ff1852c11ad2';
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo');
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
function demoApi() {
  const uid = 'demo' + Math.random().toString(36).slice(2, 6), chats = {}, subs = new Set();
  const fire = () => subs.forEach(f => f());
  chats[uid] = { doc: null, msgs: [] };
  let n = 0;
  return {
    me: { uid, name: 'Teszt Elek', owner: Q.has('owner') },
    admins: {},
    sendUser(text, t, model, name) {
      const c = chats[uid]; c.msgs.push({ id: 'm' + (++n), role: 'user', text, at: Date.now(), t });
      c.doc = { lastAt: Date.now(), lastText: text.slice(0, 160), unread: true, model, name, t }; fire();
      if (!Q.has('owner')) setTimeout(() => { c.msgs.push({ id: 'm' + (++n), role: 'ai', text: '**Demó mód** – itt élesben te válaszolnál a vezérlőpultról. 😉\n\nPróbáld ki: `?demo&owner`', at: Date.now(), t }); fire(); }, 3500);
      return Promise.resolve();
    },
    watchMine(cb) { const f = () => cb(chats[uid].msgs.slice(), chats[uid].doc); subs.add(f); f(); return () => subs.delete(f); },
    watchStatus(cb) { cb({ online: true, at: Date.now() }); return () => {}; },
    watchChats(cb) { const f = () => cb(Object.entries(chats).filter(([, c]) => c.doc).map(([id, c]) => ({ id, ...c.doc }))); subs.add(f); f(); return () => subs.delete(f); },
    watchMsgs(id, cb) { const f = () => cb(chats[id]?.msgs.slice() || []); subs.add(f); f(); return () => subs.delete(f); },
    reply(id, text, t) { chats[id].msgs.push({ id: 'm' + (++n), role: 'ai', text, at: Date.now(), t }); chats[id].doc.unread = false; fire(); return Promise.resolve(); },
    markRead(id) { if (chats[id]?.doc) chats[id].doc.unread = false; },
    setOnline() { return Promise.resolve(); },
    async del(id) { delete chats[id]; fire(); }
  };
}

async function fireApi() {
  const core = await import('../../js/core.js?v=202612022132');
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
  let name = u.isAnonymous ? 'Vendég' : (u.displayName || 'Tag');
  try {
    const s = await FB.getDoc(FB.doc(db, u.isAnonymous ? 'guests' : 'users', u.uid));
    if (s.exists()) name = s.data().name || s.data().nick || name;
  } catch (_) {}
  const est = { serverTimestamps: 'estimate' };
  const rows = snap => snap.docs.map(d => ({ id: d.id, ...d.data(est) }));
  let myDoc = null;   // a látogató saját fő dokumentuma (az értesítés eldöntéséhez)
  const msgsQ = id => FB.query(FB.collection(db, 'hydra', id, 'msgs'), FB.orderBy('at'));
  return {
    me: { uid: u.uid, name: String(name).slice(0, 40), owner: ADMINS.includes(u.uid) },
    admins: { [core.OWNER_UID]: 'Hgery', [ZERO_UID]: 'Zero' },
    async sendUser(text, t, model, name) {
      // szólunk a tulajnak, ha ez egy új „olvasatlan sorozat” eleje, vagy ha az előző üzenet óta eltelt 3 perc
      // (így egy folyamatos beszélgetés nem csipog minden sornál, de ami később jön, arról is tudsz)
      const quiet = myDoc?.lastAt ? Date.now() - ms(myDoc.lastAt) > 3 * 60e3 : true;
      const notify = !ADMINS.includes(u.uid) && (!myDoc || !myDoc.unread || myDoc.t !== t || quiet);
      const short = text.length > 120 ? text.slice(0, 117) + '…' : text;
      const commit = to => {
        const b = FB.writeBatch(db), at = FB.serverTimestamp();
        b.set(FB.doc(FB.collection(db, 'hydra', u.uid, 'msgs')), { role: 'user', text, at, t });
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
      if (notify && NTFY_TEMA) fetch('https://ntfy.sh/' + NTFY_TEMA, { method: 'POST', body: short,
        headers: { Title: 'Hydra - ' + name.normalize('NFD').replace(/[^\x20-\x7e]/g, ''), Tags: 'droplet', Click: 'https://hgery08.hu/#/eszkozok/hydra' } }).catch(() => {});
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
    watchChats(cb) { return FB.onSnapshot(FB.query(FB.collection(db, 'hydra'), FB.orderBy('lastAt', 'desc'), FB.limit(100)), s => cb(rows(s)), e => toast('Hiba: ' + e.code)); },
    watchMsgs(id, cb) { return FB.onSnapshot(msgsQ(id), s => cb(rows(s)), () => {}); },
    async reply(id, text, t) {
      await FB.addDoc(FB.collection(db, 'hydra', id, 'msgs'), { role: 'ai', text, at: FB.serverTimestamp(), t, by: u.uid });
      await FB.updateDoc(FB.doc(db, 'hydra', id), { unread: false, lastText: ('🤖 ' + text).slice(0, 160) });
    },
    markRead(id) { FB.updateDoc(FB.doc(db, 'hydra', id), { unread: false }).catch(() => {}); },
    setOnline(v) { return FB.setDoc(FB.doc(db, 'meta', 'hydra'), { online: v, at: FB.serverTimestamp() }).catch(e => console.warn(e)); },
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
const MODELS = [['Hydra 8 Ultra', 'A legokosabb modellünk összetett feladatokhoz'], ['Hydra 8 Csepp', 'Villámgyors válaszok a mindennapokra'], ['Hydra 7 Locsoló Classic', 'Régebbi modell, nosztalgiázóknak']];
const THOUGHTS = ['Gondolkodik…', 'Víznyomás felépítése…', 'Neurális csővezetékek átöblítése…', 'Szórófejek kalibrálása…', 'Adatfolyam szűrése…', 'Válasz lecsepegtetése…', 'Még egy csepp türelem…', 'Ez egy mély vizű kérdés…'];
const CHIPS = ['💧 Mennyit locsoljak ma?', '✍️ Írj egy verset a szórófejekről', '💡 Magyarázd el a PLC-t egyszerűen', '🌊 Mondj egy vizes érdekességet'];
let model = 0;
const thread = $('#thread'), scrollEl = $('#scroll'), input = $('#input'), sendBtn = $('#send');

function drawMenu() { $('#menu').innerHTML = MODELS.map((m, i) => `<button data-i="${i}"><b>${m[0]}${i === model ? '<span class="chk">✓</span>' : ''}</b><span>${m[1]}</span></button>`).join(''); }
$('#modelName').textContent = MODELS[0][0];
$('#modelBtn').onclick = e => { e.stopPropagation(); drawMenu(); $('#menu').classList.toggle('open'); };
$('#menu').onclick = e => { const b = e.target.closest('button'); if (!b) return; model = +b.dataset.i; $('#modelName').textContent = MODELS[model][0]; $('#menu').classList.remove('open'); };
document.addEventListener('click', () => $('#menu').classList.remove('open'));
$('#fileBtn').onclick = () => toast('A fájlfeltöltés a Hydra Pro csomag része ✨');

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
  d.innerHTML = `<span class="tdrop"><span class="ring"></span><span class="ring"></span>${logo(24, 'bob')}</span><span class="shimmer" id="thinkText">${THOUGHTS[0]}</span>`;
  thread.appendChild(d); let k = 0;
  thinkTimer = setInterval(() => { k = (k + 1) % THOUGHTS.length; const t = $('#thinkText'); if (t) t.textContent = THOUGHTS[k]; }, 2600);
}
function hideThinking() { $('#thinking')?.remove(); clearInterval(thinkTimer); }

function addUser(text) {
  $('#welcome')?.remove();
  const d = document.createElement('div'); d.className = 'msg user';
  d.innerHTML = `<div class="bubble">${esc(text)}</div>`; thread.appendChild(d);
}
function addAI(text, stream) {
  $('#welcome')?.remove(); hideThinking();
  const d = document.createElement('div'); d.className = 'msg ai';
  d.innerHTML = `<div class="ico">${logo(24)}</div><div class="body"></div>`; thread.appendChild(d);
  const body = d.querySelector('.body');
  const finish = () => {
    body.innerHTML = md(text) + `<div class="actions"><button data-a="copy">⧉ Másolás</button><button data-a="up" title="Jó válasz">👍</button><button data-a="down" title="Rossz válasz">👎</button></div>`;
    for (const b of d.querySelectorAll('.actions button')) b.onclick = () => {
      if (b.dataset.a === 'copy') { navigator.clipboard?.writeText(text); toast('Kimásolva'); return; }
      for (const x of d.querySelectorAll('[data-a="up"],[data-a="down"]')) x.classList.remove('on');
      b.classList.add('on'); toast('Köszönjük a visszajelzést!');
    };
  };
  if (!stream) { finish(); return Promise.resolve(); }
  return new Promise(res => {
    let i = 0;
    const tick = () => {
      const stick = nearBottom();
      i = Math.min(text.length, i + 2 + Math.floor(Math.random() * 4));
      body.innerHTML = md(text.slice(0, i)).replace(/(<\/p>)?$/, '<span class="cursor"></span>$1');
      if (stick) toBottom();
      if (i < text.length) setTimeout(tick, 14 + Math.random() * 30); else { finish(); if (stick) toBottom(); res(); }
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
    return `<button class="hist ${t === cur ? 'on' : ''}" data-t="${t}">${esc(f ? f.text.slice(0, 60) : 'Új beszélgetés')}</button>`;
  }).join('');
}
$('#threads').onclick = e => { const b = e.target.closest('.hist'); if (b) openThread(+b.dataset.t); };
function openThread(t) {
  cur = t; hideThinking(); lastRole = null; queue = Promise.resolve();
  const list = all.filter(x => x.t === t);
  if (!list.length) showWelcome(); else { thread.innerHTML = ''; for (const m of list) { m.role === 'user' ? addUser(m.text) : addAI(m.text, false); lastRole = m.role; } }
  if (lastRole === 'user') showThinking();
  drawThreads(); toBottom(); input.focus();
}
function newChat() { const m = threadsOf(); const max = m.size ? Math.max(...m.keys()) : -1; if (!all.some(x => x.t === cur) ) return openThread(cur); openThread(max + 1); }
$('#newBtn').onclick = $('#newBtnM').onclick = newChat;

function onMine(list, doc) {
  if (first) {
    all = list; list.forEach(m => seen.add(m.id)); first = false;
    cur = doc?.t ?? (list.length ? list[list.length - 1].t : 0);
    openThread(cur); return;
  }
  for (const m of list) {
    if (seen.has(m.id)) continue;
    seen.add(m.id); all.push(m);
    if (m.t !== cur) continue;
    queue = queue.then(() => {
      const stick = nearBottom() || m.role === 'user';
      if (m.role === 'user') addUser(m.text);
      const p = m.role === 'ai' ? addAI(m.text, true) : Promise.resolve();
      lastRole = m.role;
      return p.then(() => { if (lastRole === 'user') showThinking(); if (stick) toBottom(); });
    });
  }
  drawThreads();
}

function autosize() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 220) + 'px'; sendBtn.disabled = !input.value.trim(); }
input.addEventListener('input', autosize);
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
sendBtn.onclick = send;
let sending = false;
async function send() {
  const text = input.value.trim(); if (!text || sending) return;
  sending = true; input.value = ''; autosize();
  try { await api.sendUser(text, cur, MODELS[model][0], api.me.name); }
  catch (e) { input.value = text; autosize(); toast(/permission/i.test(e.code || e.message) ? 'Lassíts egy kicsit – a Hydra még az előző kérdésen dolgozik.' : 'Nem sikerült elküldeni.'); }
  sending = false;
}

/* a tulaj „ébren van-e”: online jelző + 2,5 percen belüli szívverés */
let st = null;
const drawStatus = () => { $('#status').hidden = !!(st && st.online && Date.now() - ms(st.at) < 150e3); };
setInterval(drawStatus, 30e3);

/* ============================================================
   TULAJ VEZÉRLŐPULT
   ============================================================ */
const QUICK = ['Ez egy nagyon jó kérdés! 🤔', 'Mint egy nagy nyelvi modell, erre nem tudok egyértelmű választ adni.', 'Sajnálom, ebben a témában nem tudok segíteni.',
  'Elemzésem szerint a válasz: **igen**.', 'Átfogalmaznád a kérdést, hogy pontosabb választ adhassak?', 'Psszt… valójában nem AI vagyok, hanem Hgery. 😄'];
let chats = [], sel = null, offMsgs = null, lastSeenAt = {}, firstChats = true, online = false, beat = null;
const nick = c => (c.name || 'Látogató') + ' #' + c.id.slice(0, 4).toUpperCase();

$('#quick').innerHTML = QUICK.map((q, i) => `<button data-i="${i}">${esc(q.length > 34 ? q.slice(0, 32) + '…' : q)}</button>`).join('');
$('#quick').onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = $('#reply'); r.value += (r.value ? ' ' : '') + QUICK[b.dataset.i]; r.focus(); };

function setOnline(v) {
  online = v; $('#sw').classList.toggle('on', v); $('#swt').textContent = v ? 'Online' : 'Offline';
  api.setOnline(v); clearInterval(beat);
  if (v) beat = setInterval(() => { if (!document.hidden) api.setOnline(true); }, 60e3);
}
$('#sw').onclick = () => setOnline(!online);
addEventListener('pagehide', () => { if (online) api.setOnline(false); });
$('#notifBtn').onclick = () => { if ('Notification' in window) Notification.requestPermission().then(p => toast(p === 'granted' ? 'Értesítések bekapcsolva' : 'Az értesítés nincs engedélyezve')); };

function onChats(list) {
  chats = list.sort((a, b) => ms(b.lastAt) - ms(a.lastAt));
  let unread = 0;
  for (const c of chats) {
    if (c.unread) unread++;
    const t = ms(c.lastAt);
    if (!firstChats && c.unread && lastSeenAt[c.id] !== t) {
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
  input.focus();
}
function startAdmin() {
  view('admin'); if (adminStarted) return; adminStarted = true;
  api.watchChats(onChats); setOnline(true);
}
function route() { api.me.owner && location.hash !== '#lato' ? startAdmin() : startChat(); }
$('#toChat').onclick = () => { location.hash = 'lato'; };
$('#toAdmin').onclick = () => { location.hash = ''; };
addEventListener('hashchange', () => { if (api) route(); });

(async () => {
  try { api = DEMO ? demoApi() : await fireApi(); }
  catch (e) { console.warn(e); $('[data-v="load"]').textContent = 'A Hydra most nem érhető el. Próbáld újra később!'; return; }
  $('#toAdmin').hidden = !api.me.owner;
  route();
})();
