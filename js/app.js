// HGWS Közösség – csatornák, privát üzenetek, csoportok, filmtár
import { lang as curLang, setLang } from './i18n.js?v=202612290005';
import * as Tema from './tema.js?v=202612290005';
import { FB, auth, db, notConfigured, $, $$, esc, ROLES, roleOf, applyRoles, OWNER_UID, notify, audit, COLORS, avatar, toDate, timeLabel, shortTime, huDate, isOnline,
  ytId, toast, errText, ensureProfile, blip, reservedName, RESERVED_MSG, badName, BAD_MSG, badMsg, badReason, signOutKeep, PING_MS, ONLINE_MS } from './core.js?v=202612290005';
import { modal, confirmBox, popover, closePop, QUICK, stageHtml } from './ui.js?v=202612290005';
import * as Admin from './admin.js?v=202612290005';
import * as Browse from './browse.js?v=202612290005';
import * as Notif from './notif.js?v=202612290005';
import * as Profile from './profile.js?v=202612290005';
import * as Party from './party.js?v=202612290005';
import * as Premier from './premier.js?v=202612290005';
import * as Ideas from './ideas.js?v=202612290005';
import * as Player from './player.js?v=202612290005';
import * as Cmdk from './cmdk.js?v=202612290005';
import * as Stk from './stickers.js?v=202612290005';
import * as Csepp from './csepp.js?v=202612290005';
import * as Diktal from './diktal.js?v=202612290005';
import * as HM from './hydramem.js?v=202612290005';
import * as ADL from './hydraadat.js?v=202612290005';
import * as Kozos from './hydrakozos.js?v=202612290005';
import * as Friends from './friends.js?v=202612290005';
import * as Bo from './bo-ui.js?v=202612290005';
import * as Tabs from './tabs.js?v=202612290005';
import * as Eszkozok from './eszkozok.js?v=202612290005';
import { bootOut, pageIn, I } from './fx.js?v=202612290005';
import * as Settings from './beallitasok.js?v=202612290005';
import * as JB from './jatek-beall.js?v=202612290005';
import * as EB from './eszkoz-beall.js?v=202612290005';
HM.irasHibaKezelo(e => { console.warn("emlék feltöltése:", e); try { toast("⚠️ Egy emlék feltöltése nem sikerült"); } catch (_) {} });
try { EB.alkalmaz(JSON.parse(localStorage.getItem('hgws_eszkozok') || '{}')); } catch (_) {}
try { JB.alkalmaz(JSON.parse(localStorage.getItem('hgws_jatekok') || '{}')); } catch (_) {}   // az utolsó ismert játék-beállítások azonnal, a friss a meta/jatekok figyelőjéből jön

const S = {
  premieres: {},
  user: null, me: null, users: new Map(), channels: [], convs: [], convsLoaded: false, videos: [], reads: { ch: {} },
  owner: undefined, route: { sec: 'srv' }, chat: null, memOpen: innerWidth > 1100, myList: [], mode: '', music: [], progress: {}, tags: []
};
const uid = () => S.user.uid;
/* jogosultságok: a tulaj mindent tud, a többieknél a rangjuk jogai számítanak */
const isOwner = () => !!S.user && !S.guest && S.user.uid === OWNER_UID;
const can = p => isOwner() || (!S.guest && !!roleOf(S.me?.role).perms?.[p]);
const rankOfUser = u => u?.id === OWNER_UID ? 1000 : roleOf(u?.role).rank;
const myRank = () => isOwner() ? 1000 : roleOf(S.me?.role).rank;
const isStaff = () => ['moderate', 'manageTags', 'tickets', 'submitMedia', 'publishMedia', 'manageChannels', 'assignRoles'].some(can);
const isAdmin = () => can('publishMedia');
const isMod = () => can('moderate');
/* azok a nézetek, amelyek a filmlistából épülnek – filmváltozáskor újrarajzoljuk őket */
/* rangokhoz kötött csatornák: üres lista = mindenki; a tulaj és az admin mindent lát */
const seeChan = c => !Array.isArray(c.roles) || !c.roles.length || isOwner() || ['owner', 'admin'].includes(roleKey(S.me)) || c.roles.includes(roleKey(S.me));
const VID_VIEWS = new Set(['home', 'tar', 'lista', 'kereses', 'zene']);
/* élő premierek állapota (vezérlő, szünet, vége) – a filmlista „hamarosan” jelzése ebből számolódik */
/* a premierek állapotát nem figyeljük élőben (a nézőszám-frissítések minden látogatónak olvasást jelentenének): betöltéskor és 3 percenként egyszer lekérjük; a premier oldala a saját dokumentumát figyeli */
let premT = 0;
function premieresSub() { if (premT) return; const load = () => FB.getDocs(FB.collection(db, 'premieres')).then(s => { const o = {}; s.docs.forEach(d => { o[d.id] = d.data(); }); S.premieres = { ...o, ...(S.route.view === 'premier' && S.premieres?.[S.route.id] ? { [S.route.id]: S.premieres[S.route.id] } : {}) }; if (S.videos.length && Premier.apply(S.videos)) videosChanged(); }).catch(() => {});
  load(); premT = setInterval(() => { if (!document.hidden && S.videos.some(v => v.liveAt)) load(); }, 180e3); }
function videosChanged() { soon('vid', () => { if (S.mode === 'browse' && (S.route.view === 'nez' ? !$('.watch') : VID_VIEWS.has(S.route.view))) route(true); if (!S.guest) { S.chat?.rerender(); Admin.refresh(); checkPremieres(); } }); }
/* premier-értesítő: ha egy figyelt film megjelent, értesítést kap a tag (magának írja) */
function checkPremieres() {
  if (S.guest || !S.alertsLoaded || !S.videos.length) return;
  const out = (S.alerts || []).map(id => S.videos.find(v => v.id === id)).filter(v => v && !v.soon && v.hasVideo && v.visible !== false);
  if (!out.length) return;
  out.forEach(v => notify(uid(), 'premiere', `Megjelent: ${v.title}! Nézd meg most 🎬`, '#/nez/' + v.id));
  S.alerts = S.alerts.filter(id => !out.some(v => v.id === id));
  FB.setDoc(FB.doc(db, 'users', uid(), 'private', 'alerts'), { ids: FB.arrayRemove(...out.map(v => v.id)) }, { merge: true }).catch(() => {});
}
/* rövid szöveges előnézet egy üzenetről (válasz, értesítés, privát lista) */
const msgPreview = m => m.sticker ? 'Matricát küldött' : m.text || (m.track ? '🎵 zene' : '🎬 film');
/* szavazás (poll) egy üzenetben – m.poll = { q, opts }, m.pv = { uid: választott index } */
function pollHtml(m) {
  const votes = Object.entries(m.pv || {}), n = votes.length, mine = m.pv?.[uid()];
  return `<div class="poll"><div class="pq"><i class="ic ic-chart-column"></i> ${esc(m.poll.q)}</div>${m.poll.opts.map((o, i) => {
    const vs = votes.filter(([, v]) => v === i), p = n ? Math.round(vs.length / n * 100) : 0;
    return `<button class="po${mine === i ? ' me' : ''}" data-pv="${i}" title="${esc(vs.map(([id]) => U(id).name).join(', ') || 'Még senki')}">
      <i style="width:${p}%"></i><span>${mine === i ? '✓ ' : ''}${esc(o)}</span><b>${vs.length ? p + '%' : ''}</b></button>`; }).join('')}
    <small>${n} szavazat${mine !== undefined ? ' · kattints újra a visszavonáshoz' : S.guest ? '' : ' · kattints a szavazáshoz'}</small></div>`;
}
const roleKey = u => u?.id === OWNER_UID ? 'owner' : (u?.role || 'user');
const mutedUntil = () => { const d = toDate(S.me?.mutedUntil); return d && d > new Date() ? d : null; };
const U = id => S.users.get(id) || { id, name: 'Ismeretlen', color: '#55606f' };
/* Hydra (Hydra 8 Csepp) a közösségi csetben: aki @Hydra-val megszólítja, annak a böngészője futtatja és küldi el a választ (bot: 'hydra') */
const HYDRA = { id: 'hydra', name: 'Hydra', color: '#3aa7ff', photoURL: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#0d2a44"/><defs><linearGradient id="a" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#5fd8ff"/><stop offset="1" stop-color="#1565c0"/></linearGradient></defs><path fill="url(#a)" d="M16 5C16 5 8.5 14 8.5 19a7.5 7.5 0 0 0 15 0C23.5 14 16 5 16 5z"/><path fill="#fff" opacity=".55" d="M12.6 18.6c0 2.3 1.4 4 3.2 4.4-.3.7-1 .8-1.7.6-1.8-.7-2.9-2.6-2.7-4.7.1-.7 1.2-.8 1.2-.3z"/></svg>') };
/* a Hydra válasza alatt: a gondolatmenete (összecsukva) */
const gondHtml = (l, nyit) => `<details class="hgond"${nyit ? ' open' : ''}><summary>🧠 Gondolkodás · ${l.filter(x => !x.startsWith('· ')).length} lépés</summary><ol>${l.map(x => x.startsWith('· ') ? `<li class="info">${esc(x.slice(2))}</li>` : `<li>${esc(x)}</li>`).join('')}</ol></details>`;
// a Hydra válaszán ezek a reakciók szavaznak az emlékeire (a :dislike: az ellenkezője)
const HYDRA_LIKE = [':like:', '👍'];
const HYDRA_RE = /(^|[^\p{L}\p{N}_])@hydra(?![\p{L}\p{N}_])/iu;
/* Neptun = a Hydra 8 Ultra a közösségben: Zero gépén fut, a Hydra vezérlőpultja válaszol (aiq kérés → válasz → a kérdező küldi el).
   Online, ha a vezérlőpulton a modell be van kapcsolva (meta/hydra: mod 'ai' + friss szívverés). */
const NEPTUN = { id: 'neptun', name: 'Neptun', color: '#8a7dff', photoURL: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a8a"/><stop offset="1" stop-color="#0c1440"/></linearGradient><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset="1" stop-color="#e0a838"/></linearGradient></defs><rect width="32" height="32" fill="url(#b)"/><path fill="url(#g)" d="M15 26V13h-3.2L9 6.5l1.6-.6 1.6 3.9H15V4h2v5.8h2.8l1.6-3.9 1.6.6-2.8 6.5H17v13z"/><path fill="none" stroke="#7ad8ff" stroke-width="1.6" stroke-linecap="round" d="M5 27q2.75-2 5.5 0t5.5 0 5.5 0 5.5 0"/></svg>') };
const NEPTUN_RE = /(^|[^\p{L}\p{N}_])@neptun(?![\p{L}\p{N}_])/iu;
/* Harmat: a Hydra régi verziója (EuroLLM) – külön AI a csetben, ugyanúgy a megszólító böngészőjében fut (bot: 'harmat'); a Hydrával egymást is megszólíthatják */
const HARMAT = { id: 'harmat', name: 'Harmat', color: '#4fd1b0', photoURL: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#0c2b28"/><defs><linearGradient id="a" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#9ff0d8"/><stop offset="1" stop-color="#16967a"/></linearGradient></defs><path fill="#2f7d4a" d="M6 25c4-9 11-11 19-11-3 6-9 11-19 11z"/><path fill="url(#a)" d="M17 6s-6 7.4-6 11.4a6 6 0 0 0 12 0C23 13.4 17 6 17 6z"/><circle cx="14.6" cy="17" r="1.5" fill="#fff" opacity=".6"/></svg>') };
const HARMAT_RE = /(^|[^\p{L}\p{N}_])@harmat(?![\p{L}\p{N}_])/iu;
const HARMAT_PROMPT = 'Harmat vagy, a Hydra régi, kicsit szétszórt, de lelkes elődje a HGWS közösségben. Bármiről szabadon beszélsz, magyarul. ' + Csepp.HOSSZ_SZABALY;
// a helyben futó AI-k: Hydra (Qwen) és Harmat (régi) – a modell, a szín és a személyiség szerint
const HELYI = { hydra: { ai: null, re: null, tip: 'hydra' }, harmat: { ai: null, re: null, tip: 'harmat' } };
const AIS = [HYDRA, HARMAT, NEPTUN], aiOf = m => m?.bot === 'neptun' ? NEPTUN : m?.bot === 'hydra' ? HYDRA : m?.bot === 'harmat' ? HARMAT : null;
Object.assign(HELYI.hydra, { ai: HYDRA, re: HYDRA_RE }); Object.assign(HELYI.harmat, { ai: HARMAT, re: HARMAT_RE });
const ultraOn = () => { const h = S.hydraMeta; if (!h || h.mod === 'ember' || !h.ai) return false; const t = toDate(h.aiAt || h.at); return !!t && Date.now() - t < ONLINE_MS; };
/* tömeges megemlítés (mint Discordon): @everyone – mindenki, @here – aki most online, @<Rang> – az adott rang tagjai.
   Csak moderálási joggal (moderate) értesít; másnál sima szöveg marad. */
const MASS = ['everyone', 'here'];
const massOk = u => !!u && (u.id === OWNER_UID || !!roleOf(roleKey(u)).perms?.moderate);
const pingRoles = () => Object.entries(ROLES).filter(([k]) => k !== 'owner' && k !== 'user' && ROLES[k]?.label);
const wordAt = (low, w) => { const re = new RegExp('(^|[^\\p{L}\\p{N}_])@' + w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}_])', 'u'); return re.test(low); };
/* kiket értesít egy üzenet: { ids, ok } – ok: a tömeges ping érvényes-e (a szerző jogosult) */
function pingTargets(text, author) {
  const low = text.toLowerCase(), ids = new Set(), ok = massOk(author), all = [...S.users.values()].filter(u => !u.banned && u.id !== author?.id);
  for (const u of all) if (u.name && low.includes('@' + u.name.toLowerCase())) ids.add(u.id);
  if (ok) {
    if (wordAt(low, 'everyone')) all.forEach(u => ids.add(u.id));
    else if (wordAt(low, 'here')) all.filter(u => isOnline(u)).forEach(u => ids.add(u.id));
    for (const [k, r] of pingRoles()) if (wordAt(low, r.label)) all.filter(u => roleKey(u) === k).forEach(u => ids.add(u.id));
  }
  return { ids, ok };
}
/* érinti-e a megemlítés az adott tagot (kiemelés a listában) */
function pingsMe(text, author) {
  if (!text || !S.me?.name || author?.id === uid()) return false;
  const low = text.toLowerCase();
  if (low.includes('@' + S.me.name.toLowerCase())) return true;
  if (!massOk(author)) return false;
  if (wordAt(low, 'everyone') || wordAt(low, 'here')) return true;
  const mine = ROLES[roleKey(S.me)]?.label; return !!mine && roleKey(S.me) !== 'user' && wordAt(low, mine);
}
const ms = t => toDate(t)?.getTime() || 0;
const roleColor = u => roleKey(u) !== 'user' && ROLES[roleKey(u)] ? roleOf(roleKey(u)).color : null;
const nameHtml = u => `<span class="nm" data-u="${esc(u.id)}" style="color:${roleColor(u) || u.color || '#ebe6da'}">${esc(u.name)}</span>`;
/* egyedi jelvény a név mellett: aki legyőzte az Aszály Istenét (Aszályisten-legyőző tag) */
const ISTEN_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .8v2M8 13.2v2M.8 8h2M13.2 8h2M2.9 2.9l1.4 1.4M11.7 11.7l1.4 1.4M2.9 13.1l1.4-1.4M11.7 4.3l1.4-1.4" stroke="#ffb347" stroke-width="1.3" stroke-linecap="round"/><circle cx="8" cy="8" r="4.3" fill="#ff8a2a" stroke="#7a2a08" stroke-width=".8"/><path d="M8 5.5c-1.1 1.4-1.6 2.3-1.6 3a1.6 1.6 0 0 0 3.2 0c0-.7-.5-1.6-1.6-3z" fill="#bfe6ff"/></svg>';
const istenBadge = u => (u?.tags || []).some(id => { const t = S.tags.find(x => x.id === id); return t && (t.id === 'aszalyisten' || t.name === 'Aszályisten-legyőző'); }) ? `<span class="ib" title="Legyőzte az Aszály Istenét">${ISTEN_SVG}</span>` : '';
const roleBadge = u => { const k = roleKey(u); return (k !== 'user' && ROLES[k] ? `<span class="rb" style="--rc:${esc(roleOf(k).color)}">${k === 'owner' ? '<i class="ic ic-crown"></i> ' : ''}${esc(roleOf(k).label)}</span>` : '') + istenBadge(u); };
function watchRoles() {
  FB.onSnapshot(FB.collection(db, 'roles'), s => {
    applyRoles(s.docs.map(d => ({ id: d.id, ...d.data() })));
    soon('roles', () => { renderMe(); renderSide(); renderMembers(); renderOnline(); S.chat?.rerender(); S.chat?.renderComposer?.(); Admin.refresh(); });
  }, e => console.warn(e));
}
/* egyedi tagek (Discord-rangszerű címkék): szöveg + szín, moderátorok osztják ki */
const userTags = u => (u?.tags || []).map(id => S.tags.find(t => t.id === id)).filter(Boolean).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const tagPills = (u, max = 2) => { const l = userTags(u); return l.slice(0, max).map(t => `<span class="utag" style="--tc:${esc(t.color)}">${esc(t.name)}</span>`).join('') + (l.length > max ? `<span class="utag more">+${l.length - max}</span>` : ''); };
function watchTags() {
  FB.onSnapshot(FB.collection(db, 'tags'), s => {
    S.tags = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    soon('tags', () => { S.chat?.rerender(); renderMembers(); renderOnline(); Admin.refresh(); Browse.tagsChanged?.(); });
  }, e => console.warn(e));
}

/* ===================== INDÍTÁS ===================== */
if (notConfigured) {
  $('#boot').innerHTML = '<div class="full"><div><div class="big"><i class="ic ic-wrench"></i></div><h2 class="gold">Hamarosan nyitunk</h2><p>Az oldal még beállítás alatt van.</p></div></div>';
} else {
  FB.onAuthStateChanged(auth, async user => {
    if (S.leaving) return;
    if (!user) { location.replace('belepes.html?next=' + encodeURIComponent('./' + location.hash)); return; }
    if (S.user) { if (S.user.uid !== user.uid) location.reload(); return; }
    if (user.isAnonymous) {
      S.user = user; S.guest = true;
      S.me = { id: user.uid, name: 'Vendég', role: 'guest', color: '#8f8a7e' };
      start(); return;
    }
    if (!user.emailVerified) { location.replace('belepes.html?next=' + encodeURIComponent('./' + location.hash)); return; }
    S.user = user;
    // friss fióknál a belépési token még a megerősítés előtti lehet (email_verified: false) – a szabályok ezt nézik, ezért frissítjük
    try { const tr = await user.getIdTokenResult(); if (!tr.claims.email_verified) await user.getIdToken(true); } catch (_) {}
    try { S.me = await ensureProfile(user); } catch (e) { $('#boot').innerHTML = `<div class="full"><div><h2>Hiba</h2><p>${esc(errText(e))}</p></div></div>`; return; }
    start();
  });
}

function start() {
  Settings.init({ S, uid, isOwner, roleLabel: m => roleOf(roleKey(m)).label });
  FB.onSnapshot(FB.doc(db, 'meta', 'tema'), s => Tema.setAdmin(s.data()?.mod), () => {});
  // a Hydra 8 Ultra (Neptun) jelenléte – az oldalsáv ebből mutatja, ébren van-e
  // a Hydra személyisége (a Hydra vezérlőpultján szerkeszthető, meta/hydraszem) – a @Hydra válasza is ezt használja
  FB.onSnapshot(FB.doc(db, 'meta', 'hydraszem'), s => { S.hydraSzem = s.data() || null; }, () => {});
  FB.onSnapshot(FB.doc(db, 'meta', 'hydra'), s => { S.hydraMeta = s.data({ serverTimestamps: 'estimate' }) || null; renderOnline(); renderMembers(); }, () => {});
  setInterval(() => { renderOnline(); renderMembers(); }, 60e3);
  aiqPending();
  // Kezelés → Játékok: láthatóság, kategória, jelvények – a listák élőben frissülnek
  FB.onSnapshot(FB.doc(db, 'meta', 'jatekok'), s => { const j = s.data()?.j || {}; try { localStorage.setItem('hgws_jatekok', JSON.stringify(j)); } catch (_) {}
    JB.alkalmaz(j); const r = S.route || {}; if (r.view === 'home' || r.view === 'unlisted' || (r.view === 'arcade' && !r.id)) route(true); }, () => {});
  // Kezelés → Eszközök: az Online eszközeink láthatósága és jelvényei
  FB.onSnapshot(FB.doc(db, 'meta', 'eszkozok'), s => { const j = s.data()?.j || {}; try { localStorage.setItem('hgws_eszkozok', JSON.stringify(j)); } catch (_) {}
    EB.alkalmaz(j); const r = S.route || {}; if (r.view === 'unlisted' || (r.view === 'eszkozok' && !r.id)) route(true); }, () => {});
  addEventListener('hgws:lang', () => { renderMe(); route(true); });
  watchTags(); watchRoles();
  if (S.guest) return startGuest();
  Notif.start();
  Friends.watch();
  // az e-mail cím külön, csak adminok által olvasható helyre kerül (a szabály csak a saját, valódi címet engedi beírni)
  try { const em = S.user.email, k = 'hgws_em_' + uid(); if (em && localStorage.getItem(k) !== em) FB.setDoc(FB.doc(db, 'emails', uid()), { email: em, at: FB.serverTimestamp() }).then(() => localStorage.setItem(k, em)).catch(e => console.warn('e-mail mentés', e)); } catch (_) {}
  const me = FB.doc(db, 'users', uid());
  FB.onSnapshot(me, s => {
    const was = S.me; S.me = { id: uid(), ...s.data() };
    if ((S.me.lang === 'hu' || S.me.lang === 'en') && S.me.lang !== curLang()) setLang(S.me.lang);
    // a tulaj fiókja mindig „owner” rangú (a szabályok csak neki engedik)
    if (isOwner() && S.me.role !== 'owner') FB.updateDoc(me, { role: 'owner' }).catch(e => console.warn(e));
    renderMe();
    if (S.me.banned) return banned();
    if (badName(S.me.name)) forceRename();
    if (was?.role !== S.me.role || ms(was?.mutedUntil) !== ms(S.me.mutedUntil)) { renderSide(); S.chat?.renderComposer(); }
  });
  FB.onSnapshot(FB.collection(db, 'users'), s => {
    s.docs.forEach(d => S.users.set(d.id, { id: d.id, ...d.data() }));
    s.docChanges().forEach(c => c.type === 'removed' && S.users.delete(c.doc.id));
    if (S.allChannels) { const n = S.allChannels.filter(seeChan); if (n.length !== S.channels.length) { S.channels = n; soon('chan2', () => { if (S.route.sec === 'srv') renderSide(); if (S.route.view === 'chan' && !n.some(c => c.id === S.route.id)) location.hash = '#/'; }); } }
    soon('users', () => { renderMembers(); renderOnline(); if (S.route.sec === 'dm') renderSide(); S.chat?.rerender(); if (S.route.view === 'dmhome' && S.mode === 'chat') renderDmHome(true); Admin.refresh(); Browse.updateComm(); });
  }, e => console.warn(e));
  FB.onSnapshot(FB.query(FB.collection(db, 'channels'), FB.orderBy('order')), s => {
    S.allChannels = s.docs.map(d => ({ id: d.id, ...d.data() })); S.channels = S.allChannels.filter(seeChan);
    soon('chan', () => { if (S.route.sec === 'srv') renderSide(); if (S.route.view === 'chathome') route(true); Admin.refresh(); });
  }, e => console.warn(e));
  FB.onSnapshot(FB.query(FB.collection(db, 'conversations'), FB.where('members', 'array-contains', uid())), s => {
    const first = !S.convsLoaded; S.convsLoaded = true;
    S.convs = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.updatedAt) - ms(a.updatedAt));
    if (!first) s.docChanges().forEach(c => { if (c.type !== 'removed') notifyConv({ id: c.doc.id, ...c.doc.data() }); });
    soon('conv', () => { if (S.route.sec === 'dm') renderSide(); badges(); if (S.chat?.conv) S.chat.updateConv(); Browse.updateComm(); });
  }, e => console.warn(e));
  FB.onSnapshot(FB.collection(db, 'videos'), s => {
    S.videos = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); Premier.apply(S.videos);
    soon('vid', () => { if (S.mode === 'browse' && (S.route.view === 'nez' ? !$('.watch') : VID_VIEWS.has(S.route.view))) route(true); S.chat?.rerender(); Admin.refresh(); checkPremieres(); });
  });
  premieresSub();
  FB.onSnapshot(FB.collection(db, 'music'), s => {
    S.music = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    soon('mus', () => { if (S.mode === 'browse' && ['home', 'zene'].includes(S.route.view)) route(true); S.chat?.rerender(); Admin.refresh(); });
  }, e => console.warn(e));
  FB.onSnapshot(FB.doc(db, 'users', uid(), 'private', 'progress'), s => { S.progress = s.data() || {}; });
  FB.onSnapshot(FB.doc(db, 'users', uid(), 'private', 'list'), s => { S.myList = s.data()?.ids || []; Browse.listChanged(); });
  FB.onSnapshot(FB.doc(db, 'users', uid(), 'private', 'alerts'), s => { S.alerts = s.data()?.ids || []; S.alertsLoaded = true; checkPremieres(); }, () => {});
  FB.onSnapshot(FB.doc(db, 'users', uid(), 'private', 'reads'), s => { S.reads = { ch: {}, ...(s.data() || {}) }; soon('reads', () => { if (S.route.sec === 'srv') renderSide(); }); });
  S.owner = { uid: OWNER_UID };

  watchGuests();
  // jelenlét
  let pingAt = 0; const ping = () => { if (document.hidden || S.me?.banned || Date.now() - pingAt < PING_MS / 2) return; pingAt = Date.now(); FB.updateDoc(me, { lastSeen: FB.serverTimestamp() }).catch(() => { pingAt = 0; }); };
  ping(); setInterval(ping, PING_MS); addEventListener('pagehide', () => S.chat?.markFlush?.()); document.addEventListener('visibilitychange', () => { if (!document.hidden) { ping(); S.chat?.markRead(); } });

  // UI
  bootOut(); $('#shell').hidden = false; shellUi();
  $('#menuBtn').onclick = () => document.body.classList.toggle('nav');
  $('#scrim').onclick = () => document.body.classList.remove('nav', 'mem');
  $('#meBtn').onclick = $('#setBtn').onclick = settings;
  $('#meMenu').onclick = e => userMenu(e.currentTarget);
  addEventListener('scroll', () => $('#topnav').classList.toggle('solid', scrollY > 30), { passive: true });
  const si = $('#sInp');
  $('#sBtn').onclick = () => Cmdk.open();
  $('#hamBtn').onclick = () => document.body.classList.toggle('anavopen');
  $('#ascrim').onclick = () => document.body.classList.remove('anavopen');
  navTovabb();
  $('#outBtn').onclick = async () => { if (await confirmBox('Kijelentkezel?', 'Kijelentkezés', false)) signOutKeep(); };
  si.oninput = () => { const q = si.value; if (location.hash.startsWith('#/kereses')) history.replaceState(null, '', '#/kereses/' + encodeURIComponent(q)); else location.hash = '#/kereses/' + encodeURIComponent(q); if (location.hash.startsWith('#/kereses')) Browse.search(encodeURIComponent(q)); };
  zeroEgg();
  let taps = 0, tapT; $('.tlogo').addEventListener('click', e => { taps++; clearTimeout(tapT); tapT = setTimeout(() => taps = 0, 1200); if (taps >= 5) { taps = 0; e.preventDefault(); showZero(); } });
  Player.init(() => S.music.filter(t => t.visible !== false));
  Tabs.init({ guest: () => !!S.guest, route });
  addEventListener('hashchange', route);
  document.addEventListener('click', globalClick);
  route();
}
/* vendég: csak filmnézés (Firebase névtelen belépéssel) – nincs profil, csevegés, hozzászólás, értékelés */
function startGuest() {
  document.body.classList.add('guest');
  watchGuests(); guestPing();
  S.convsLoaded = true; S.owner = null;
  renderMe();
  FB.onSnapshot(FB.collection(db, 'users'), s => {
    s.docs.forEach(d => S.users.set(d.id, { id: d.id, ...d.data() }));
    s.docChanges().forEach(c => c.type === 'removed' && S.users.delete(c.doc.id));
    soon('users', () => { renderOnline(); });
  }, e => console.warn(e));
  FB.onSnapshot(FB.collection(db, 'videos'), s => {
    S.videos = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); Premier.apply(S.videos);
    soon('vid', () => { if (S.mode === 'browse' && (S.route.view === 'nez' ? !$('.watch') : VID_VIEWS.has(S.route.view))) route(true); });
  }, e => console.warn(e));
  premieresSub();
  FB.onSnapshot(FB.collection(db, 'music'), s => {
    S.music = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    soon('mus', () => { if (S.mode === 'browse' && ['home', 'zene'].includes(S.route.view)) route(true); });
  }, e => console.warn(e));
  FB.onSnapshot(FB.doc(db, 'users', uid(), 'private', 'progress'), s => { S.progress = s.data() || {}; }, () => {});
  FB.onSnapshot(FB.doc(db, 'users', uid(), 'private', 'list'), s => { S.myList = s.data()?.ids || []; Browse.listChanged(); }, () => {});

  bootOut(); $('#shell').hidden = false; shellUi();
  $('#scrim').onclick = () => document.body.classList.remove('nav', 'mem');
  $('#meBtn').onclick = () => { document.body.classList.remove('anavopen'); guestPrompt(); };
  $('#setBtn').onclick = () => { document.body.classList.remove('anavopen'); settings(); };
  $('#meMenu').onclick = e => userMenu(e.currentTarget);
  addEventListener('scroll', () => $('#topnav').classList.toggle('solid', scrollY > 30), { passive: true });
  const si = $('#sInp');
  $('#sBtn').onclick = () => Cmdk.open();
  $('#hamBtn').onclick = () => document.body.classList.toggle('anavopen');
  $('#ascrim').onclick = () => document.body.classList.remove('anavopen');
  $('#outBtn').title = 'Kilépés';
  $('#outBtn').onclick = () => guestLeave('login');
  si.oninput = () => { const q = si.value; if (location.hash.startsWith('#/kereses')) history.replaceState(null, '', '#/kereses/' + encodeURIComponent(q)); else location.hash = '#/kereses/' + encodeURIComponent(q); if (location.hash.startsWith('#/kereses')) Browse.search(encodeURIComponent(q)); };
  zeroEgg();
  let taps = 0, tapT; $('.tlogo').addEventListener('click', e => { taps++; clearTimeout(tapT); tapT = setTimeout(() => taps = 0, 1200); if (taps >= 5) { taps = 0; e.preventDefault(); showZero(); } });
  Player.init(() => S.music.filter(t => t.visible !== false));
  Tabs.init({ guest: () => !!S.guest, route });
  addEventListener('hashchange', route);
  document.addEventListener('click', globalClick);
  route();
}
/* vendég kilép, és a belépő / regisztrációs oldalra megy */
async function guestLeave(to) {
  S.leaving = true;
  try { await signOutKeep(); } catch (_) {}
  location.replace('belepes.html?next=' + encodeURIComponent('./' + location.hash) + (to === 'reg' ? '#regisztracio' : ''));
}
function guestPrompt(why) {
  const el = modal({ title: 'Ehhez regisztrálnod kell', body: `<div style="text-align:center"><div class="big"><i class="ic ic-eye"></i></div>
    <p style="margin-top:.6rem;line-height:1.6;color:var(--ink2)">${esc(why || 'Vendégként csak a filmeket tudod megnézni.')}<br>Regisztrálj (ingyenes, 1 perc), és értékelhetsz, hozzászólhatsz, csevegsz a közösséggel.</p></div>`,
    foot: `<button class="btn plain" data-x>Maradok vendég</button><button class="btn plain" data-login>Belépés</button><button class="btn goldb" data-reg>Regisztráció</button>` });
  el.querySelector('[data-reg]').onclick = () => guestLeave('reg');
  el.querySelector('[data-login]').onclick = () => guestLeave('login');
}
const timers = {};
function soon(k, f) { clearTimeout(timers[k]); timers[k] = setTimeout(f, 30); }

function banned() {
  S.chat?.destroy(); S.chat = null;
  document.body.classList.add('chatmode'); $('#shell').innerHTML = `<div class="full" style="height:100vh"><div><div class="big"><i class="ic ic-ban"></i></div><h2 class="gold">Ki vagy tiltva</h2><p>Egy moderátor vagy admin letiltotta a fiókodat a közösségből.</p><button class="btn plain" id="lo">Kijelentkezés</button></div></div>`;
  $('#lo').onclick = () => signOutKeep();
}

/* ===================== ÚTVONALAK ===================== */
function setMode(m) {
  if (S.mode === m) return;
  S.mode = m;
  document.body.classList.toggle('chatmode', m === 'chat');
  $('#page').hidden = m !== 'browse'; $('#chat').hidden = m !== 'chat';
  if (m === 'browse') { S.chat?.destroy(); S.chat = null; } else Browse.cleanup();
}
function route(force) {
  const tn = Tabs.nav(); if (tn === false) return;
  if (tn === 'force') { force = true; S.route = { mode: 'browse', view: 'home', id: '' }; }
  Tabs.panes();
  const h = location.hash.replace(/^#\/?/, '').split('/');
  document.body.classList.remove('nav', 'mem', 'anavopen');
  closePop();
  $$('.modal').forEach(m => m.close ? m.close() : m.remove());
  let [a, b] = h, pend = '';
  if (S.guest && ['dm', 'c', 'chat', 'u', 'admin', 'otletek', 'baratok'].includes(a)) {
    pend = a === 'admin' ? 'A kezelőfelület csak adminoknak érhető el.' : 'A közösségi rész (csevegés, üzenetek) csak regisztrált tagoknak érhető el.';
    history.replaceState(null, '', '#/'); a = ''; b = undefined; force = true;
  }
  if (a === 'filmek') { location.replace(b ? '#/film/' + b : '#/tar'); return; }
  if (a === 'u' && b) return openDm(b);
  let r;
  if (a === 'dm') r = b ? { sec: 'dm', view: 'conv', id: b } : { sec: 'dm', view: 'dmhome', id: 'online' };
  else if (a === 'baratok') r = { sec: 'dm', view: 'dmhome', id: b || 'online' };
  else if (a === 'c' && b) r = { sec: 'srv', view: 'chan', id: b };
  else if (a === 'chat') {
    const c = S.channels.find(c => c.type !== 'announce') || S.channels[0];
    if (c) { location.replace('#/c/' + c.id); return; }
    r = { sec: 'srv', view: 'chathome' };
  }
  else if (a === 'admin') r = { mode: 'browse', view: 'admin', id: b || Admin.firstTab() };
  else if (a === 'tar') r = { mode: 'browse', view: 'tar', id: b || '' };
  else if (a === 'lista') r = { mode: 'browse', view: 'lista' };
  else if (a === 'zene') r = { mode: 'browse', view: 'zene' };
  else if (a === 'arcade' || a.startsWith('arcade?')) r = { mode: 'browse', view: 'arcade', id: a === 'arcade' ? b || '' : '' };
  else if (a === 'birodalom') r = { mode: 'browse', view: 'birodalom', id: h.slice(1).join('/') };
  else if (a === 'kapcsolat') r = { mode: 'browse', view: 'kapcsolat' };
  else if (a === 'eszkozok') r = { mode: 'browse', view: 'eszkozok', id: h.slice(1).join('/') };
  else if (a === 'unlisted') r = { mode: 'browse', view: 'unlisted' };
  else if (a === 'beallitasok') r = { mode: 'browse', view: 'beallitasok', id: b || '' };
  else if (a === 'otletek') r = { mode: 'browse', view: 'otletek', id: b || '' };
  else if (a === 'profil' && b) r = { mode: 'browse', view: 'profil', id: b };
  else if (a === 'party' && b) r = { mode: 'browse', view: 'party', id: b };
  else if (a === 'premier' && b) r = { mode: 'browse', view: 'premier', id: b };
  else if (a === 'kereses') r = { mode: 'browse', view: 'kereses', id: b || '' };
  else if (a === 'nez' && b) r = { mode: 'browse', view: 'nez', id: b };
  else if (a === 'film' && b) r = { mode: 'browse', view: S.route.mode === 'browse' && S.route.view !== 'nez' ? S.route.view : 'home', id: S.route.mode === 'browse' ? S.route.id : '', film: b };
  else if (a) r = { mode: 'browse', view: 'nf' };
  else r = { mode: 'browse', view: 'home' };
  r.mode ||= 'chat';
  // navigáció kiemelése
  const nav = r.mode === 'chat' ? (r.sec === 'dm' ? 'dm' : 'chat') : r.view === 'admin' ? 'admin' : r.view === 'kereses' ? 'kereses' : r.view === 'tar' ? 'tar' : r.view === 'lista' ? 'lista' : r.view === 'zene' ? 'zene' : r.view === 'arcade' ? (Browse.UNL.includes(String(r.id).split('.')[0]) ? 'unlisted' : 'arcade') : r.view === 'unlisted' ? 'unlisted' : r.view === 'birodalom' ? 'unlisted' : r.view === 'kapcsolat' ? 'kapcsolat' : r.view === 'eszkozok' ? 'eszkozok' : r.view === 'otletek' ? 'otletek' : r.view === 'beallitasok' ? 'beallitasok' : r.view === 'home' ? 'home' : '';
  const navX = r.view === 'eszkozok' && r.id === 'hydra' ? 'hydra' : r.view === 'eszkozok' && String(r.id).split('/')[0] === 'pixelvaszon' ? 'pixel' : nav === 'dm' ? 'chat' : nav;   // a közösség és az üzenetek egy menüpont   // a Hydra saját menüpontot kap
  document.body.classList.toggle('onhydra', navX === 'hydra');            // ott nem kell a lebegő Hydra-gomb
  // a lebegő Hydra-gomb csak a böngészős listaoldalakon (eszközök, játékok, lejátszó, kezelés jobb alsó sarkát nem takarja)
  document.body.classList.toggle('hfabok', r.mode === 'browse' && (['home', 'tar', 'lista', 'zene', 'kereses', 'kapcsolat', 'otletek', 'unlisted'].includes(r.view) || (['arcade', 'eszkozok'].includes(r.view) && !r.id)));
  document.body.classList.toggle('watching', r.mode === 'browse' && ['nez', 'party', 'premier'].includes(r.view)); // lejátszó oldalon nincs alsó menü (mobilon kitakarná a vezérlőket)
  $$('[data-nav]').forEach(x => x.classList.toggle('on', x.dataset.nav === navX));
  $$('.nnew[data-ig]').forEach(b => { b.hidden = Date.now() >= Date.parse(b.dataset.ig); });   // az ÚJ egy hét után lekerül
  if ($('#navTov .on')) navTovabb(true);
  $$('#seg [data-seg]').forEach(x => x.classList.toggle('on', x.dataset.seg === r.sec));
  const same = !force && S.route.mode === r.mode && S.route.view === r.view && S.route.id === r.id;
  const filmBefore = S.route.film, prevRoute = S.route;
  S.route = r;
  if (r.view !== 'party') Party.leave();
  if (r.view !== 'premier') Premier.leave();
  if (r.view !== 'birodalom') Bo.leave();
  if (!r.film && Browse.detailOpen()) Browse.closeDetail(true);
  if (r.mode === 'browse') {
    setMode('browse');
    if (!same) {
      pageIn(!(prevRoute.mode === 'browse' && prevRoute.view === r.view && prevRoute.id === r.id));
      if (r.view !== 'kereses') $('#sInp').value = '';
      if (r.view === 'home') Browse.home();
      else if (r.view === 'tar') Browse.tar(r.id);
      else if (r.view === 'lista') Browse.myList();
      else if (r.view === 'zene') Browse.music();
      else if (r.view === 'arcade') Browse.arcade(r.id);
      else if (r.view === 'birodalom') { Browse.cleanup(); Bo.render(r.id); }
      else if (r.view === 'kapcsolat') Browse.contact();
      else if (r.view === 'eszkozok') { Browse.cleanup(); Eszkozok.render(r.id, { admin: isAdmin(), beta: Browse.betaOk() }); }
      else if (r.view === 'unlisted') Browse.unlisted();
      else if (r.view === 'beallitasok') { Browse.cleanup(); Settings.render(r.id); }
      else if (r.view === 'otletek') Ideas.render(r.id);
      else if (r.view === 'profil') Profile.render(r.id);
      else if (r.view === 'party') Party.render(r.id);
      else if (r.view === 'premier') { Browse.cleanup(); Premier.render(r.id); }
      else if (r.view === 'kereses') Browse.search(r.id);
      else if (r.view === 'nez') Browse.watch(r.id);
      else if (r.view === 'admin') { Browse.cleanup(); Admin.render(r.id); }
      else if (r.view === 'nf') Browse.notFound();
      if (!r.film) scrollTo(0, 0);
    }
    if (r.film && (!Browse.detailOpen() || filmBefore !== r.film)) Browse.detail(r.film);
    if (pend) guestPrompt(pend);
    return;
  }
  setMode('chat');
  renderSide();
  if (same && S.chat) return;
  S.chat?.destroy(); S.chat = null;
  $('#mActs').innerHTML = ''; $('#mTopic').textContent = '';
  showMembers(r.view === 'chan');
  if (r.view === 'chan') {
    const c = S.channels.find(x => x.id === r.id);
    if (!c) { setTitle('#', 'Nincs ilyen csatorna'); $('#view').innerHTML = '<div class="full"><div><div class="big"><i class="ic ic-circle-help"></i></div><h2>Ez a csatorna nem létezik</h2></div></div>'; return; }
    S.chat = new Chat({ kind: 'chan', id: c.id, chan: c });
  } else if (r.view === 'conv') {
    const c = S.convs.find(x => x.id === r.id);
    if (!c && !S.convsLoaded) { setTimeout(() => route(true), 200); return; }
    S.chat = new Chat({ kind: 'conv', id: r.id, conv: c });
  } else if (r.view === 'dmhome') renderDmHome();
  else renderHome();
}
function setTitle(icon, text, topic = '') {
  $('#mTitle').innerHTML = `${icon ? `<span class="hash">${icon}</span>` : ''}<b>${esc(text)}</b>`;
  $('#mTopic').textContent = topic; $('#mTopic').hidden = !topic;
  document.title = text + ' · HGWS';
  badges();
}
function showMembers(on) {
  $('#members').style.display = on && (S.memOpen || innerWidth <= 1100) ? '' : 'none';
  if (!on) document.body.classList.remove('mem');
  if (on) {
    $('#mActs').insertAdjacentHTML('beforeend', `<button class="ibtn${S.memOpen ? ' on' : ''}" id="memBtn" title="Tagok"><i class="ic ic-users"></i></button>`);
    $('#memBtn').onclick = () => {
      if (innerWidth <= 1100) { document.body.classList.toggle('mem'); return; }
      S.memOpen = !S.memOpen; showMembers(true); $('#memBtn').classList.toggle('on', S.memOpen);
      $$('#mActs #memBtn').slice(1).forEach(b => b.remove());
    };
    renderMembers();
  }
}

function renderHome() {
  setTitle('<i class="ic ic-house"></i>', 'HGWS Studios');
  $('#view').innerHTML = `<div class="full"><div><div class="big"><i class="ic ic-waves"></i></div><h2 class="gold">Üdv a HGWS közösségben!</h2>
    <p>${can('manageChannels') ? 'Még nincs egy csatorna sem. Hozd létre az elsőket!' : 'Az admin hamarosan megnyitja a csatornákat. Addig nézz körül a filmtárban, vagy írj valakinek privátban.'}</p>
    ${can('manageChannels') ? '<button class="btn goldb" id="mkDef">Alap csatornák létrehozása</button>' : '<a class="btn ghost" href="#/filmek"><i class="ic ic-clapperboard"></i> Filmtár</a>'}</div></div>`;
  const b = $('#mkDef'); if (b) b.onclick = () => Admin.defaultChannels().then(() => toast('Csatornák létrehozva ✓')).catch(e => toast(errText(e), true));
}

/* ===================== OLDALSÁV ===================== */
function renderMe() {
  const m = S.me; if (!m) return;
  const st = mutedUntil() ? `<i class="ic ic-volume-x"></i> némítva` : S.guest ? '' : roleOf(roleKey(m)).label;
  $('#meMenu').innerHTML = `<span class="avw">${avatar(m, 40)}<i class="on${S.guest ? '' : ' y'}"></i></span><div><b>${esc(m.name)}</b><small>${S.guest ? 'Csak nézés · Regisztráció' : esc(roleOf(roleKey(m)).label) + ' · Profil'}</small></div>`;
  const adm = isStaff() || Admin.hasTabs();   // a Hydra AI menü a tulajnak és Zerónak rang nélkül is jár
  if (adm) Admin.watch();
  const ni = $('#navIdeas'); if (ni) ni.hidden = !!S.guest;
  $('#meBtn').innerHTML = `<span class="avw">${avatar(m, 34)}<i class="on y"></i></span><div><b>${esc(m.name)}</b><small>${esc(st)}</small></div>`;
}

function chanUnread(c) { return c.lastMessageAt && ms(c.lastMessageAt) > ms(S.reads.ch?.[c.id]) && !(S.route.view === 'chan' && S.route.id === c.id && !document.hidden); }
function convUnread(c) {
  return !!c.lastMessage && c.lastMessage.uid !== uid() && ms(c.updatedAt) > ms(c.reads?.[uid()]) && !(S.route.view === 'conv' && S.route.id === c.id && !document.hidden);
}
function convName(c) {
  if (c.type === 'group') return c.name || c.members.filter(m => m !== uid()).map(m => U(m).name).join(', ') || 'Csoport';
  return U(c.members.find(m => m !== uid()) || uid()).name;
}
function convAv(c, size = 40) {
  if (c.type === 'group') { const o = c.members.filter(m => m !== uid()); return `<span class="grpav">${avatar(U(o[0]), 28)}${avatar(U(o[1] || uid()), 28)}</span>`; }
  const o = U(c.members.find(m => m !== uid()));
  return `<span class="avw">${avatar(o, size)}<i class="on${isOnline(o) ? ' y' : ''}"></i></span>`;
}

function renderSide() {
  if (!S.me) return;
  const r = S.route;
  if (r.sec === 'dm') {
    $('#sHead').innerHTML = `<h2 class="gold">ÜZENETEK</h2><button class="ibtn" id="newGrp" title="Új csoport"><i class="ic ic-plus"></i></button>`;
    $('#newGrp').onclick = newGroup;
    const q = (S.dmq || '').toLowerCase();
    const list = S.convs.filter(c => c.type === 'group' || c.lastMessage || c.id === r.id).filter(c => !q || convName(c).toLowerCase().includes(q));
    $('#sBody').innerHTML = `<div class="search"><input type="search" id="dmq" placeholder="Keresés…" value="${esc(S.dmq || '')}"></div>
      <a class="si frsi${r.view === 'dmhome' ? ' on' : ''}" href="#/baratok"><span class="hash"><i class="ic ic-users"></i></span><span class="nm">Barátok</span>${Friends.pendingCount() ? `<span class="pill">${Friends.pendingCount()}</span>` : ''}</a>
      <a class="si" href="#/baratok/hozzaadas"><span class="hash"><i class="ic ic-user-plus"></i></span><span class="nm">Barát hozzáadása</span></a>
      <div class="cat">Beszélgetések</div>
      ${list.map(c => {
        const lm = c.lastMessage, un = convUnread(c);
        const pre = lm ? (lm.uid === uid() ? 'Te: ' : c.type === 'group' ? U(lm.uid).name.split(' ')[0] + ': ' : '') : '';
        return `<a class="ci${r.id === c.id ? ' on' : ''}${un ? ' unread' : ''}" href="#/dm/${esc(c.id)}">${convAv(c)}
          <div class="tx"><b><span>${esc(convName(c))}</span><time>${lm ? shortTime(c.updatedAt) : ''}</time></b>
          <small>${lm ? esc(pre + lm.text) : c.type === 'group' ? c.members.length + ' tag' : 'Új beszélgetés'}</small></div>${un ? '<span class="pill">•</span>' : ''}</a>`;
      }).join('') || '<p class="hint" style="padding:.5rem .6rem">Még nincs beszélgetésed. Jelölj be valakit barátnak, és írj neki!</p>'}`;
    const inp = $('#dmq'); inp.oninput = () => { S.dmq = inp.value; renderSide(); const n = $('#dmq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    return;
  }
  $('#sHead').innerHTML = `<h2 class="gold">HGWS STUDIOS</h2>${can('manageChannels') ? '<button class="ibtn" id="addCh" title="Új csatorna"><i class="ic ic-plus"></i></button>' : ''}`;
  if ($('#addCh')) $('#addCh').onclick = () => Admin.channelModal();
  const cats = []; S.channels.forEach(c => { const k = c.category || 'Csatornák'; let g = cats.find(x => x.k === k); if (!g) cats.push(g = { k, l: [] }); g.l.push(c); });
  $('#sBody').innerHTML = `<div class="banner"></div>
    ${cats.map(g => `<div class="cat">${esc(g.k)}</div>${g.l.map(c => `<a class="si${r.view === 'chan' && r.id === c.id ? ' on' : ''}${chanUnread(c) ? ' unread' : ''}" href="#/c/${esc(c.id)}">
      <span class="hash">${c.type === 'announce' ? '<i class="ic ic-megaphone"></i>' : '#'}</span><span class="nm">${esc(c.name)}</span>${c.roles?.length ? `<i class="ic ic-lock clock" title="Csak: ${esc(c.roles.map(k => roleOf(k).label).join(', '))}"></i>` : ''}</a>`).join('')}`).join('')}
    ${!S.channels.length ? '<p class="hint" style="padding:.8rem .6rem">Még nincsenek csatornák.</p>' : ''}
`;
  badges();
}

function badges() {
  const n = S.convs.filter(convUnread).length + (S.guest ? 0 : Friends.pendingCount()), t = n > 9 ? '9+' : String(n);
  ['#dmBadge', '#dmBadge2', '#chatBadge', '#chatBadge2'].forEach(k => { const b = $(k); if (b) { b.hidden = !n; b.textContent = t; } });
  const base = document.title.replace(/^\(\d+\+?\) /, '');
  document.title = (n ? `(${n}) ` : '') + base;
}

/* vendégek jelenléte: guests/{uid} = { nick, lastSeen } – a vendég percenként frissíti, mindenki az utóbbi percek aktív vendégeit figyeli */
function watchGuests() {
  S.guests = new Map();
  FB.onSnapshot(FB.query(FB.collection(db, 'guests'), FB.where('lastSeen', '>', FB.Timestamp.fromMillis(Date.now() - ONLINE_MS))), s => {
    s.docs.forEach(d => S.guests.set(d.id, { id: d.id, ...d.data() })); s.docChanges().forEach(c => c.type === 'removed' && S.guests.delete(c.doc.id)); soon('guests', renderOnline); }, e => console.warn('vendégek', e));
  setInterval(renderOnline, 60e3);
}
let gPingAt = 0;
const MARK_AT = new Map(), MARK_MS = 2 * 60e3;
function guestPing() { Browse.guestNames(); setTimeout(() => Browse.mergedNotice(), 4000); const ref = FB.doc(db, 'guests', S.user.uid), ping = () => { if (document.hidden || Date.now() - gPingAt < PING_MS / 2) return; gPingAt = Date.now(); FB.setDoc(ref, { nick: Browse.getNick(), lastSeen: FB.serverTimestamp() }).catch(e => { gPingAt = 0; console.warn('vendég-jelenlét', e); }); }; ping(); setInterval(ping, PING_MS); document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); }); }
function renderOnline() {
  const on = [...S.users.values()].filter(u => isOnline(u) && !u.banned).sort((a, b) => rankOfUser(b) - rankOfUser(a) || a.name.localeCompare(b.name, 'hu'));
  const gs = [...(S.guests?.values() || [])].filter(g => isOnline(g) && typeof g.nick === 'string').sort((a, b) => a.nick.localeCompare(b.nick, 'hu'));
  $('#onCount').textContent = on.length + gs.length;
  $('#onList').innerHTML = AIS.filter(a => a !== NEPTUN || ultraOn()).map(a => `<button class="onu" data-ai="${a.name}" title="${a.name} (AI)"><span class="avw">${avatar(a, 34)}<i class="on y"></i></span><b style="color:${a.color}">${a.name}</b></button>`).join('') + on.map(u => `<button class="onu" data-u="${esc(u.id)}" title="${esc(u.name)}"><span class="avw">${avatar(u, 34)}<i class="on y"></i></span><b style="color:${roleColor(u) || 'inherit'}">${esc(u.name)}</b></button>`).join('')
    + gs.map(g => `<button class="onu" data-gu="${esc(g.id)}" data-gn="${esc(g.nick)}" title="${esc(g.nick)} (vendég)"><span class="avw"><span style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--bg3);font-size:1rem">🎮</span><i class="on y"></i></span><b style="opacity:.75">${esc(g.nick)}</b></button>`).join('');
}

function renderMembers() {
  if (!S.me || $('#members').style.display === 'none') return;
  const all = [...S.users.values()].filter(u => !u.banned);
  const on = all.filter(isOnline), off = all.filter(u => !isOnline(u));
  const by = (l, role) => l.filter(u => roleKey(u) === role).sort((a, b) => a.name.localeCompare(b.name, 'hu'));
  const grp = (t, l, y) => l.length ? `<div class="cat">${t} — ${l.length}</div>${l.map(u => `<button class="mi${y ? ' y' : ''}" data-u="${esc(u.id)}">
    <span class="avw">${avatar(u, 32)}<i class="on${y ? ' y' : ''}"></i></span><b style="color:${roleColor(u) || 'inherit'}">${esc(u.name)}</b></button>`).join('')}` : '';
  // online tagok rangok szerint csoportosítva (a „Tag” rangúak az „Online” csoportba kerülnek)
  const staffRoles = Object.entries(ROLES).filter(([k]) => k !== 'user').sort((a, b) => b[1].rank - a[1].rank);
  const known = new Set(staffRoles.map(([k]) => k));
  const aiBtn = (a, y) => `<button class="mi${y ? ' y' : ''}" data-ai="${a.name}" title="${a.name} (AI)"><span class="avw">${avatar(a, 32)}<i class="on${y ? ' y' : ''}"></i></span><b style="color:${a.color}">${a.name}</b><span class="rb" style="--rc:${a.color};margin-left:auto">AI</span></button>`;
  const ais = AIS.map(a => [a, a !== NEPTUN || ultraOn()]), aiOnN = ais.filter(([, y]) => y).length;
  $('#memList').innerHTML = `<div class="cat">AI — ${aiOnN}</div>` + ais.map(([a, y]) => aiBtn(a, y)).join('')
    + staffRoles.map(([k, r]) => grp(esc(r.label), by(on, k), 1)).join('')
    + grp('Online', on.filter(u => !known.has(roleKey(u))).sort((a, b) => a.name.localeCompare(b.name, 'hu')), 1)
    + grp('Offline', off.sort((a, b) => a.name.localeCompare(b.name, 'hu')), 0);
  $('#memCount').textContent = `${on.length} online`;
}

function renderOwnerBar() {
  if (true) { $$('.ownerslot').forEach(e => e.innerHTML = ''); return; }
  $$('.ownerslot').forEach(e => e.innerHTML = `<div class="ownerbar"><span><i class="ic ic-crown"></i> <b>Még nincs admin.</b> Ha te vagy az oldal tulajdonosa, igényeld az admin jogot. (Csak egyszer lehet, utána az admin oszt jogokat.)</span><button class="btn goldb sm" data-claim>Admin jog igénylése</button></div>`);
  $$('[data-claim]').forEach(b => b.onclick = async () => {
    try {
      const b = FB.writeBatch(db);
      b.update(FB.doc(db, 'users', uid()), { role: 'admin' });
      b.set(FB.doc(db, 'meta', 'owner'), { uid: uid(), at: FB.serverTimestamp() });
      await b.commit();
      S.owner = { uid: uid() }; renderOwnerBar();
      setTimeout(async () => { if (!S.channels.length) await Admin.defaultChannels().catch(() => {}); toast('Mostantól te vagy az admin 👑'); }, 800);
    } catch (e) { toast(errText(e), true); }
  });
}

/* ===================== ÉRTESÍTÉSEK ===================== */
const notified = new Map();
function notifyConv(c) {
  const lm = c.lastMessage; if (!lm || lm.uid === uid()) return;
  const t = ms(c.updatedAt); if (!t || notified.get(c.id) >= t) return; notified.set(c.id, t);
  if (S.route.view === 'conv' && S.route.id === c.id && !document.hidden) return;
  if (Date.now() - t > 60e3) return;
  blip();
  const title = c.type === 'group' ? `${U(lm.uid).name} · ${convName(c)}` : U(lm.uid).name;
  toast(`💬 ${title}: ${lm.text}`);
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
    try { const n = new Notification(title, { body: lm.text, icon: 'img/icon.png', tag: c.id }); n.onclick = () => { focus(); location.hash = '#/dm/' + c.id; n.close(); }; } catch (_) {}
  }
}

/* Neptun válasza, amit a kérdező nem küldött el (közben bezárta az oldalt): betöltéskor elküldjük */
async function aiqPending() {
  if (S.guest || !S.user) return;
  try {
    const s = await FB.getDocs(FB.query(FB.collection(db, 'aiq'), FB.where('uid', '==', uid())));
    for (const d of s.docs) { const x = d.data();
      if (x.st === 'kesz' && x.answer && !x.posted) await postTo(x.kind, x.room, { uid: uid(), text: x.answer, bot: 'neptun', aiq: d.id, replyTo: { id: x.qid, uid: uid(), text: String(x.q).slice(0, 140) }, createdAt: FB.serverTimestamp() }, null).then(() => FB.updateDoc(d.ref, { posted: true })).catch(e => console.warn('Neptun', e));
      else if (x.st !== 'var' && (x.posted || x.st !== 'kesz')) FB.deleteDoc(d.ref).catch(() => {});
      else if (x.st === 'var' && Date.now() - (toDate(x.at) || 0) > 15 * 60e3) FB.deleteDoc(d.ref).catch(() => {}); }
  } catch (e) { console.warn('Neptun', e); }
}

/* ===================== GLOBÁLIS KATTINTÁSOK ===================== */
function globalClick(e) {
  if (!S.guest && e.target.closest('[data-fr]:not([data-fr=msg]):not([data-fr=more])')) { Friends.onAction(e); return; }
  const gu = e.target.closest('[data-gu]'); if (gu) { e.preventDefault(); return Browse.lbProfile(gu.dataset.gu, gu.dataset.gn); }
  // AI az oldalsávban: a megszólítás bekerül az írómezőbe
  const ai = e.target.closest('[data-ai]'); if (ai) { const ta = $('#mtext'); if (ta) { ta.value = (ta.value && !/\s$/.test(ta.value) ? ta.value + ' ' : ta.value) + '@' + ai.dataset.ai + ' '; ta.dispatchEvent(new Event('input')); ta.focus(); } return; }
  const u = e.target.closest('[data-u]');
  if (u && !e.target.closest('.pop')) { e.preventDefault(); return profile(u.dataset.u, u); }
  if (Browse.onClick(e)) return;
  const y = e.target.closest('.yt[data-yt]');
  if (y && !y.querySelector('iframe')) { y.insertAdjacentHTML('beforeend', `<iframe src="https://www.youtube-nocookie.com/embed/${esc(y.dataset.yt)}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`); }
}

/* profil kártya */
function profile(id, anchor) {
  const u = U(id), self = id === uid();
  const muted = toDate(u.mutedUntil) > new Date();
  const canMod = !self && id !== OWNER_UID && can('moderate') && rankOfUser(u) < myRank();
  const p = popover(anchor, `<div class="prof" style="--pc:${u.color || '#e8b656'}"><div class="cv"></div><div class="pb">
    <div class="pa"><span class="avw">${avatar(u, 72)}<i class="on${isOnline(u) ? ' y' : ''}" style="width:18px;height:18px;border-width:4px;border-color:var(--bg3)"></i></span>${roleBadge(u)}</div>
    <h4>${esc(u.name)}</h4>
    <div class="meta">${isOnline(u) ? '<span class="odot"></span>Online' : u.lastSeen ? 'Utoljára: ' + timeLabel(u.lastSeen) : ''}${u.createdAt ? ' · Tag ' + toDate(u.createdAt).toLocaleDateString((globalThis.HG_LOC || 'hu-HU'), { year: 'numeric', month: 'short' }) + ' óta' : ''}</div>
    ${u.bio ? `<div class="bio">${esc(u.bio)}</div>` : ''}
    ${userTags(u).length || can('manageTags') ? `<div class="ptags"><small>TAGEK</small><div>${userTags(u).map(t => `<span class="utag lg" style="--tc:${esc(t.color)}">${esc(t.name)}</span>`).join('')}${can('manageTags') && (id !== OWNER_UID || isOwner()) ? '<button class="utag add" data-a="tags" title="Tagek kiosztása"><i class="ic ic-plus"></i></button>' : ''}</div></div>` : ''}
    ${u.banned ? '<div class="stat"><i class="ic ic-ban"></i> Kitiltva</div>' : muted ? `<div class="stat"><i class="ic ic-volume-x"></i> Némítva eddig: ${timeLabel(u.mutedUntil)}</div>` : ''}
    <div class="sec"><a class="btn plain sm" href="#/profil/${esc(id)}" data-a="prof"><i class="ic ic-user"></i> Profil</a>${self ? '<button class="btn plain sm" data-a="set">Profil szerkesztése</button>' : S.guest ? '' : Friends.actionHtml(id)}
      ${canMod ? `<button class="btn plain sm" data-a="mod"><i class="ic ic-shield"></i> Moderálás</button>` : ''}</div>
  </div></div>`);
  p.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    closePop();
    if (a === 'dm') location.hash = '#/u/' + id;
    if (a === 'set') settings();
    if (a === 'mod') Admin.modModal(id);
    if (a === 'tags') Admin.tagAssign(id);
  });
}

/* ===================== PROFIL MENÜ ===================== */
/* ===================== keret: gyorskereső, online lista, telepítés ===================== */
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; document.documentElement.classList.add('caninstall'); });
addEventListener('appinstalled', () => { installEvt = null; document.documentElement.classList.remove('caninstall'); toast('A HGWS felkerült a kezdőképernyőre'); });
async function installApp() {
  if (!installEvt) { toast('A böngésző menüjében: „Hozzáadás a kezdőképernyőhöz”'); return; }
  installEvt.prompt(); try { await installEvt.userChoice; } catch (_) {}
  installEvt = null; document.documentElement.classList.remove('caninstall');
}
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
function shellUi() {
  Cmdk.init({ S, uid, can, isStaff, isOwner, settings: () => settings(),
    playTrack: id => Player.play(id, S.music.filter(t => t.visible !== false)), roleLabel: u => roleOf(roleKey(u)).label });
  const si = $('#sInp');
  si.readOnly = true;
  si.addEventListener('focus', () => { si.blur(); Cmdk.open(); });
  $('#tabbar [data-nav=kereses]')?.addEventListener('click', e => { e.preventDefault(); Cmdk.open(); });
  const ao = $('#aonline');
  try { ao.classList.toggle('min', localStorage.getItem('hgws_onmin') === '1'); } catch (_) {}
  $('#aoh').onclick = () => { const m = ao.classList.toggle('min'); try { localStorage.setItem('hgws_onmin', m ? '1' : '0'); } catch (_) {} };
  if (!S.guest) setTimeout(() => Profile.checkBadges(), 4000);
}
function umNyit(g, v) {
  let o = {}; try { o = JSON.parse(localStorage.getItem('hgws_umenu') || '{}'); } catch {}
  if (v === undefined) return !!o[g];
  o[g] = v; try { localStorage.setItem('hgws_umenu', JSON.stringify(o)); } catch {}
}
function userMenu(anchor) {
  const m = S.me;
  if (S.guest) {
    const p = popover(anchor, `<div class="umenu"><div class="mh">${avatar(m, 40)}<div><b>Vendég</b><small>Csak filmnézés</small></div></div>
      <button data-a="reg"><i class="ic ic-sparkles"></i> Regisztráció</button><button data-a="login"><i class="ic ic-key-round"></i> Belépés</button><a href="#/lista"><i class="ic ic-plus"></i> Saját lista</a>
      <hr><a href="https://bombasz.hu" target="_blank" rel="noopener"><i class="ic ic-handshake"></i> Partner: Bombasz ↗</a><a href="https://zeroarmageddon.github.io/BFG-Managger/BFG_App.html" target="_blank" rel="noopener"><i class="ic ic-handshake"></i> Partner: Zerosites ↗</a><a href="mailto:info@hgery08.hu"><i class="ic ic-mail"></i> Kapcsolat: info@hgery08.hu</a><a href="oldalak/miert_igyal.html"><i class="ic ic-beer"></i> Ma miért igyál?</a><a href="oldalak/vizsga.html"><i class="ic ic-file-pen"></i> Közigazgatási vizsga – gyakorló</a><button data-a="login"><i class="ic ic-log-out"></i> Kilépés</button></div>`, 'upop');
    const r = anchor.getBoundingClientRect();
    p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left < innerWidth / 2 ? r.left : r.right - p.offsetWidth)) + 'px';
    p.style.top = Math.max(8, r.bottom + 8 + p.offsetHeight > innerHeight ? r.top - p.offsetHeight - 8 : r.bottom + 8) + 'px';
    p.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (e.target.closest('a,button')) closePop(); if (a) guestLeave(a); });
    return;
  }
  const p = popover(anchor, `<div class="umenu"><div class="mh">${avatar(m, 40)}<div><b>${esc(m.name)}</b><small>${esc(roleOf(roleKey(m)).label)}</small></div></div>
    <a href="#/profil/${esc(uid())}"><i class="ic ic-circle-user"></i> Profilom</a><button data-a="set"><i class="ic ic-settings"></i> Profil és beállítások</button><button data-a="install" class="instb"><i class="ic ic-download"></i> Alkalmazás telepítése</button><a href="#/dm"><i class="ic ic-mail"></i> Privát üzenetek</a>
    ${isStaff() && Admin.hasTabs() ? `<details class="umg" data-g="kez"${umNyit('kez') ? ' open' : ''}><summary><i class="ic ic-shield"></i> Kezelés${Admin.pendingN() ? ` <span class="cnt">${Admin.pendingN()}</span>` : ''}<i class="ic ic-chevron-down umc"></i></summary>${Admin.menuLinks()}</details>` : ''}
    <details class="umg" data-g="egyeb"${umNyit('egyeb') ? ' open' : ''}><summary><i class="ic ic-ellipsis-vertical"></i> Egyebek<i class="ic ic-chevron-down umc"></i></summary><a href="https://bombasz.hu" target="_blank" rel="noopener"><i class="ic ic-handshake"></i> Partner: Bombasz ↗</a><a href="https://zeroarmageddon.github.io/BFG-Managger/BFG_App.html" target="_blank" rel="noopener"><i class="ic ic-handshake"></i> Partner: Zerosites ↗</a><a href="mailto:info@hgery08.hu"><i class="ic ic-mail"></i> Kapcsolat: info@hgery08.hu</a><a href="oldalak/miert_igyal.html"><i class="ic ic-beer"></i> Ma miért igyál?</a><a href="oldalak/vizsga.html"><i class="ic ic-file-pen"></i> Közigazgatási vizsga – gyakorló</a></details><hr><button data-a="out"><i class="ic ic-log-out"></i> Kijelentkezés</button></div>`, 'upop');
  const r = anchor.getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left < innerWidth / 2 ? r.left : r.right - p.offsetWidth)) + 'px';
  p.style.top = Math.max(8, r.bottom + 8 + p.offsetHeight > innerHeight ? r.top - p.offsetHeight - 8 : r.bottom + 8) + 'px';
  p.querySelectorAll('details.umg').forEach(d => d.addEventListener('toggle', () => {
    umNyit(d.dataset.g, d.open);
    const t = parseFloat(p.style.top) || 0, h = p.offsetHeight;
    if (t + h > innerHeight - 8) p.style.top = Math.max(8, innerHeight - h - 8) + 'px';
    if (d.open) d.scrollIntoView({ block: 'nearest' });
  }));
  p.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (e.target.closest('a,button')) closePop(); if (a === 'set') settings(); if (a === 'install') installApp(); if (a === 'out') signOutKeep(); });
}

/* titkos köszönet Zerónak – írd be bárhol: z e r o */
function zeroEgg() {
  let buf = '';
  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea')) return;
    buf = (buf + e.key.toLowerCase()).slice(-4);
    if (buf !== 'zero') return;
    buf = ''; showZero();
  });
}
function showZero() {
  {
    const el = document.createElement('div'); el.className = 'zero';
    el.innerHTML = `<div class="zc"><div class="zt">// TITKOS STÁB</div><div class="zn">ZERO</div><div class="zs">a HGWS árnyékban dolgozó segítője</div><p>Köszi tesó, nélküled ez az oldal nem lenne ilyen. 💧</p><small>(megtaláltad az easter egget)</small></div>`;
    document.body.appendChild(el);
    for (let i = 0; i < 60; i++) { const d = document.createElement('i'); d.style.cssText = `left:${Math.random() * 100}%;animation-delay:${Math.random() * 1.5}s;animation-duration:${1.6 + Math.random() * 1.6}s`; d.textContent = Math.random() < .5 ? '0' : '💧'; el.appendChild(d); }
    el.onclick = () => el.remove(); setTimeout(() => el.remove(), 7000);
  }
}

/* ===================== BEÁLLÍTÁSOK ===================== */
/* külön oldal: js/beallitasok.js (#/beallitasok) – vendégként is elérhető (nyelv, hang, téma) */
function settings(sec) { location.hash = '#/beallitasok' + (sec ? '/' + sec : ''); }

/* ===================== KÖTELEZŐ ÁTNEVEZÉS (trágár / sértő név) ===================== */
let renaming = false;
function forceRename() {
  if (renaming) return; renaming = true;
  const el = modal({ title: 'Válassz új felhasználónevet', cls: 'frename', body: `<div style="text-align:center"><div class="big"><i class="ic ic-triangle-alert"></i></div>
    <p style="line-height:1.6;color:var(--ink2);margin:.6rem 0 1rem">A jelenlegi neved (<b>${esc(S.me.name)}</b>) ${badReason(S.me.name) === 'karakter' ? "olyan karaktert tartalmaz, ami nem lehet névben (használható: betűk, számok, emoji, szóköz és . _ - ')" : 'trágár vagy sértő szót tartalmaz'}, ezért a HGWS-en nem használható.<br>Adj meg egy újat a folytatáshoz.</p></div>
    <div class="field"><label>Új felhasználónév</label><input class="inp" name="nn" maxlength="32" placeholder="pl. Locsolómester"></div><p class="hint" id="nnErr" style="color:var(--red);min-height:1.2em"></p>`,
    foot: `<button class="btn goldb" data-ok>Mentés</button>`,
    onClose: () => { renaming = false; if (badName(S.me?.name)) setTimeout(forceRename, 400); } });
  el.querySelector('[data-x]')?.remove();
  const inp = el.querySelector('[name=nn]'), err = el.querySelector('#nnErr');
  const save = async () => {
    const name = inp.value.trim(); err.textContent = '';
    if (name.length < 2) return err.textContent = 'A név legalább 2 karakter legyen.';
    if (badName(name)) return err.textContent = badMsg(name);
    if (reservedName(name) && !isOwner()) return err.textContent = RESERVED_MSG;
    try { await FB.updateDoc(FB.doc(db, 'users', uid()), { name, nameLower: name.toLowerCase() }); FB.updateProfile(S.user, { displayName: name }).catch(() => {}); S.me.name = name; toast('Új név mentve ✓'); el.close(); }
    catch (e) { err.textContent = errText(e); }
  };
  el.querySelector('[data-ok]').onclick = save;
  inp.onkeydown = e => { if (e.key === 'Enter') save(); };
}

/* ===================== PRIVÁT ÜZENETEK ===================== */
async function openDm(other) {
  if (other === uid()) { location.replace('#/baratok'); return; }
  const id0 = [uid(), other].sort().join('_');
  if (!Friends.isFriend(other)) {
    // régi beszélgetés megnyitható (csak olvasásra), új viszont csak barátnak indítható
    if (S.convs.some(c => c.id === id0)) { location.replace('#/dm/' + id0); return; }
    toast(`Csak barátnak írhatsz. Küldj barátkérelmet neki: ${U(other).name}`, true); location.replace('#/baratok/hozzaadas'); return;
  }
  const members = [uid(), other].sort(), id = members.join('_');
  if (!S.convs.some(c => c.id === id)) {
    try { await FB.setDoc(FB.doc(db, 'conversations', id), { type: 'dm', members, createdAt: FB.serverTimestamp(), updatedAt: FB.serverTimestamp(), reads: {}, lastMessage: null }); }
    catch (e) { if (e.code !== 'permission-denied') { toast(errText(e), true); return; } }
  }
  location.replace('#/dm/' + id);
}

let lastFrTab = '';
function renderDmHome(auto) {
  // automatikus frissítésnél ne rántsuk ki a fókuszt a gépelő alól
  if (auto && document.activeElement?.matches?.('#view input')) return;
  const tab = S.route.id || 'online';
  if (tab !== lastFrTab) { Friends.resetAdd(); lastFrTab = tab; }
  Friends.render(tab);
}
/* barátkapcsolat változott: oldalsáv, jelvények, nyitott nézetek frissítése */
function friendsChanged() {
  badges();
  if (S.route.sec === 'dm' && S.mode === 'chat') renderSide();
  if (S.route.view === 'dmhome' && S.mode === 'chat') renderDmHome(true);
  if (S.chat?.conv?.type === 'dm') S.chat.renderComposer();
  const pf = $('#pFr'); if (pf) pf.innerHTML = Friends.actionHtml(pf.dataset.id, 'pbtn');
}

function pickUsers(el, chosen, exclude = []) {
  const draw = () => {
    const q = (el.querySelector('[data-q]').value || '').toLowerCase();
    el.querySelector('.chips').innerHTML = [...chosen].map(id => `<span class="chip">${avatar(U(id), 20)}${esc(U(id).name)}<button data-rm="${esc(id)}"><i class="ic ic-x"></i></button></span>`).join('');
    el.querySelector('.pick').innerHTML = Friends.friends().filter(u => !exclude.includes(u.id) && u.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'hu'))
      .map(u => `<label><input type="checkbox" value="${esc(u.id)}" ${chosen.has(u.id) ? 'checked' : ''}>${avatar(u, 30)}<span>${esc(u.name)}</span></label>`).join('') || (Friends.friends().length ? '<p class="hint" style="padding:.6rem">Nincs találat.</p>' : '<p class="hint" style="padding:.6rem">Csak a barátaidat hívhatod meg. <a href="#/baratok/hozzaadas" data-x>Barát hozzáadása →</a></p>');
  };
  el.querySelector('[data-q]').oninput = draw;
  el.querySelector('.pick').onchange = e => {
    const v = e.target.value;
    if (e.target.checked && chosen.size >= MAX_ADD) { e.target.checked = false; return toast(`Egyszerre legfeljebb ${MAX_ADD} barátot adhatsz hozzá.`, true); }
    e.target.checked ? chosen.add(v) : chosen.delete(v); draw();
  };
  el.querySelector('.chips').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { chosen.delete(b.dataset.rm); draw(); } };
  draw();
}
const MAX_ADD = 8;   // a szabályok egy lépésben ennyi barátság-ellenőrzést engednek
const pickerHtml = `<div class="chips"></div><div class="search" style="margin:0"><input type="search" data-q placeholder="Barátok keresése…"></div><div class="pick"></div>`;

function newGroup() {
  const chosen = new Set();
  const el = modal({ title: 'Új csoport', body: `<div class="field"><label>Csoport neve</label><input class="inp" name="n" maxlength="60" placeholder="pl. Locsolóbrigád 💧"></div><div class="field"><label>Tagok <span class="hint">(csak barátok)</span></label>${pickerHtml}</div>`,
    foot: `<button class="btn plain" data-x>Mégse</button><button class="btn goldb" data-ok>Létrehozás</button>` });
  pickUsers(el, chosen);
  el.querySelector('[data-ok]').onclick = async () => {
    if (!chosen.size) return toast('Válassz legalább egy barátot.', true);
    const name = el.querySelector('[name=n]').value.trim();
    try {
      const ref = FB.doc(FB.collection(db, 'conversations'));
      await FB.setDoc(ref, { type: 'group', name, owner: uid(), members: [uid(), ...chosen], createdAt: FB.serverTimestamp(), updatedAt: FB.serverTimestamp(), reads: {}, lastMessage: null });
      el.close(); location.hash = '#/dm/' + ref.id;
    } catch (e) { toast(errText(e), true); }
  };
}

function groupSettings(c) {
  const owner = c.owner === uid();
  const el = modal({ title: 'Csoport beállításai', body: `
    <div class="field"><label>Csoport neve</label><div style="display:flex;gap:.5rem"><input class="inp" name="n" maxlength="60" value="${esc(c.name || '')}" placeholder="${esc(convName(c))}"><button class="btn plain sm" data-rn>Mentés</button></div></div>
    <div class="field"><label>Tagok (${c.members.length})</label><div class="pick" style="max-height:30vh">${c.members.map(m => `<div style="display:flex;align-items:center;gap:.7rem;padding:.4rem .55rem">${avatar(U(m), 30)}<span style="flex:1">${esc(U(m).name)}${m === c.owner ? ' <i class="ic ic-crown"></i>' : ''}${m === uid() ? ' <span class="hint">(te)</span>' : ''}</span>${owner && m !== uid() ? `<button class="btn danger sm" data-kick="${esc(m)}">Eltávolítás</button>` : ''}</div>`).join('')}</div></div>
    <div class="field"><label>Barátok hozzáadása</label>${pickerHtml}<button class="btn plain sm" data-add style="align-self:flex-start">Hozzáadás</button></div>`,
    foot: `${owner ? '<button class="btn danger l" data-del>Csoport törlése</button>' : ''}<button class="btn danger" data-leave>Kilépés</button><button class="btn plain" data-x>Bezárás</button>` });
  const chosen = new Set(); pickUsers(el, chosen, c.members);
  const ref = FB.doc(db, 'conversations', c.id);
  const sys = t => ({ lastMessage: { text: t, uid: uid(), at: FB.serverTimestamp() }, updatedAt: FB.serverTimestamp() });
  el.querySelector('[data-rn]').onclick = async () => { const n = el.querySelector('[name=n]').value.trim(); try { await FB.updateDoc(ref, { name: n, ...sys(`átnevezte a csoportot: ${n || '—'}`) }); toast('Átnevezve ✓'); el.close(); } catch (e) { toast(errText(e), true); } };
  el.querySelector('[data-add]').onclick = async () => { if (!chosen.size) return; try { await FB.updateDoc(ref, { members: [...c.members, ...chosen], ...sys(`hozzáadta: ${[...chosen].map(i => U(i).name).join(', ')}`) }); toast('Hozzáadva ✓'); el.close(); } catch (e) { toast(errText(e), true); } };
  el.querySelectorAll('[data-kick]').forEach(b => b.onclick = async () => { try { await FB.updateDoc(ref, { members: c.members.filter(m => m !== b.dataset.kick), ...sys(`eltávolította: ${U(b.dataset.kick).name}`) }); toast('Eltávolítva'); el.close(); } catch (e) { toast(errText(e), true); } });
  el.querySelector('[data-leave]').onclick = async () => { if (!await confirmBox('Kilépsz a csoportból? Utána nem látod az üzeneteket.', 'Kilépés')) return; try { await FB.updateDoc(ref, { members: c.members.filter(m => m !== uid()), ...sys('kilépett a csoportból') }); el.close(); location.hash = '#/dm'; } catch (e) { toast(errText(e), true); } };
  const d = el.querySelector('[data-del]'); if (d) d.onclick = async () => { if (!await confirmBox('Biztosan törlöd a csoportot mindenkinek?', 'Törlés')) return; try { await FB.deleteDoc(ref); el.close(); location.hash = '#/dm'; } catch (e) { toast(errText(e), true); } };
}

/* ===================== CSEVEGÉS ===================== */
const DAY = d => d.toLocaleDateString((globalThis.HG_LOC || 'hu-HU'), { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
let mentionRe = null, mentionKey = '';
function mentions() {
  const names = [...new Set([...[...S.users.values()].map(u => u.name), HYDRA.name, HARMAT.name, NEPTUN.name, ...MASS, ...pingRoles().map(([, r]) => r.label)])].filter(Boolean).sort((a, b) => b.length - a.length);
  const k = names.join('|'); if (k === mentionKey) return mentionRe;
  mentionKey = k; mentionRe = names.length ? new RegExp('@(' + names.map(n => esc(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'g') : null;
  return mentionRe;
}
function fmt(text) {
  const keep = [];
  const ph = h => `\u0001${keep.push(h) - 1}\u0002`;
  let s = esc(text);
  s = s.replace(/```(?:[a-z]*\n)?([\s\S]*?)```/g, (_, c) => ph(`<pre>${c.replace(/^\n|\n$/g, '')}</pre>`));
  s = s.replace(/`([^`\n]+)`/g, (_, c) => ph(`<code>${c}</code>`));
  s = s.replace(/https?:\/\/[^\s<]+[^\s<.,:;!?)\]'"]/g, u => ph(`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`));
  const re = mentions();
  if (re) s = s.replace(re, (m, n) => { const rk = pingRoles().find(([, r]) => esc(r.label) === n), mass = MASS.includes(n);
    return ph(`<span class="at${n === esc(S.me.name) ? ' me' : ''}${mass ? ' mass' : ''}"${rk ? ` style="--rc:${esc(rk[1].color)}" data-r="1"` : ''}>@${n}</span>`); });
  s = s.replace(/:([a-z0-9_]{2,32}):/g, (m, c) => Stk.isCode(m) ? ph(Stk.emojiImg(c)) : m);
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/~~(.+?)~~/g, '<s>$1</s>').replace(/__(.+?)__/g, '<u>$1</u>');
  return s.replace(/\u0001(\d+)\u0002/g, (_, i) => keep[i]);
}
const onlyEmoji = t => Stk.onlyCustom(t) || t.length <= 24 && /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|\s|‍|️)+$/u.test(t) && !/^[\d#*\s]+$/.test(t);
function ytEmbeds(text) {
  const ids = [...new Set([...(text || '').matchAll(/https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/[^\s<]+/g)].map(m => ytId(m[0])).filter(Boolean))].slice(0, 2);
  return ids.map(id => `<div class="embed"><div class="yt" data-yt="${esc(id)}" style="background-image:url(https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg)"><span class="pb"><i class="ic ic-play"></i></span><span class="lb">YouTube</span></div></div>`).join('');
}
function trackCard(id) {
  const t = S.music.find(x => x.id === id);
  if (!t) return `<div class="embed" style="padding:.8rem;color:var(--muted);font-size:.85rem"><i class="ic ic-music"></i> Ez a zene már nem elérhető.</div>`;
  return `<div class="embed trackc${Player.current() === id ? ' cur' + (Player.isPlaying() ? ' isplay' : '') : ''}" data-track="${esc(t.id)}"><span class="pc" style="${t.cover ? `background-image:url('${esc(t.cover)}')` : ''}"></span><div><b>${esc(t.title)}</b><small><i class="ic ic-music"></i> ${esc(t.artist || 'HGWS')}</small></div><span class="tp"><span><i class="ic ic-play"></i></span></span></div>`;
}
function filmCard(id) {
  const v = S.videos.find(x => x.id === id);
  if (!v) return `<div class="embed" style="padding:.8rem;color:var(--muted);font-size:.85rem"><i class="ic ic-clapperboard"></i> Ez a film már nem elérhető.</div>`;
  return `<div class="embed filmc" data-film="${esc(v.id)}"><div class="ph" style="background-image:url('${esc(v.poster || '')}')"><span class="${v.soon ? '' : 'r'}">${v.soon ? 'HAMAROSAN' : '<i class="ic ic-play"></i> MEGNÉZHETŐ'}</span></div>
    <div class="fi"><small>${esc((v.kind || 'Film').toUpperCase())} · HGWS STUDIOS</small><b>${esc(v.title)}</b><p>${esc(v.desc || '')}</p></div></div>`;
}

class Chat {
  constructor(o) {
    Object.assign(this, o);
    this.n = 50; this.msgs = []; this.els = new Map(); this.first = true; this.reply = null; this.editing = null;
    this.path = o.kind === 'chan' ? ['channels', o.id] : ['conversations', o.id];
    this.header();
    $('#view').innerHTML = `<div class="msgs" id="msgs"><div class="fill"></div><button class="btn plain sm more" id="more" hidden>Korábbi üzenetek</button><div id="welcome"></div><div id="mlist"></div></div><div class="hyall" id="hyAll" hidden></div><div class="composer" id="composer"></div>`;
    // ⏹ a futó helyi AI (Hydra / Harmat) megállítása a gondolatmenet-panelen
    $('#hyAll')?.addEventListener('click', e => { const b = e.target.closest('[data-stop],[data-foly]'); if (!b) return; const k = b.dataset.stop || b.dataset.foly, g = this.gondok?.[k], sz = this.aiSzunet?.[k];
      if (b.dataset.foly) { this.aiSzunet = { ...this.aiSzunet, [k]: null }; g?.lep?.('Folytatom…'); sz?.megy(); return; }
      if (!sz) { let megy; const p = new Promise(r => { megy = r; }); this.aiSzunet = { ...this.aiSzunet, [k]: { p, megy } }; g?.lep?.('⏸ Szünetel'); return; }   // első ⏹: szünet
      this.aiStop = { ...this.aiStop, [k]: true }; try { this.aiAC?.[k]?.abort(); } catch (_) {} this.aiSzunet = { ...this.aiSzunet, [k]: null }; b.disabled = true; g?.lep?.('Megállítom…'); sz.megy(); });   // második ⏹: végleg
    this.box = $('#msgs'); this.list = $('#mlist');
    $('#more').onclick = () => { this.n += 50; this.keepPos = this.box.scrollHeight - this.box.scrollTop; this.listen(); };
    this.box.addEventListener('scroll', () => { this.stick = this.atBottom(); if (this.box.scrollTop < 60 && !$('#more').hidden && !this.loading) $('#more').click(); if (this.stick) this.markRead(); }, { passive: true });
    // ha alul voltunk, alul is maradunk, amikor a lista vagy az üzenetíró mérete változik (képek, matricák, telefonos billentyűzet)
    this.stick = true;
    if (window.ResizeObserver) { this.ro = new ResizeObserver(() => { if (this.stick) this.box.scrollTop = this.box.scrollHeight; }); this.ro.observe(this.box); this.ro.observe(this.list); }
    this.list.addEventListener('click', e => this.onClick(e));
    this.welcome(); this.renderComposer(); this.listen();
  }
  get conv() { return this.kind === 'conv' ? (S.convs.find(c => c.id === this.id) || this._conv) : null; }
  set conv(v) { this._conv = v; }
  header() {
    if (this.kind === 'chan') { setTitle(this.chan.type === 'announce' ? '<i class="ic ic-megaphone"></i>' : '#', this.chan.name, this.chan.topic || ''); return; }
    const c = this.conv;
    if (!c) { setTitle('<i class="ic ic-message-circle"></i>', 'Beszélgetés'); return; }
    if (c.type === 'group') {
      setTitle('<i class="ic ic-users"></i>', convName(c), c.members.map(m => U(m).name).join(', '));
      $('#mActs').innerHTML = `<button class="ibtn" id="gset" title="Csoport beállításai"><i class="ic ic-settings"></i></button>`; $('#gset').onclick = () => groupSettings(this.conv);
    } else {
      const o = U(c.members.find(m => m !== uid()));
      setTitle('@', o.name, isOnline(o) ? '🟢 Online' : o.lastSeen ? 'Utoljára ' + timeLabel(o.lastSeen) : '');
    }
  }
  updateConv() { if (!this.conv && this.kind === 'conv') return; this.header(); this.welcome(); this.markRead(); }
  welcome() {
    let h;
    if (this.kind === 'chan') h = `<div class="big">${this.chan.type === 'announce' ? '<i class="ic ic-megaphone"></i>' : '#'}</div><h3 class="gold">Üdv a #${esc(this.chan.name)} csatornán!</h3><p>${esc(this.chan.topic || 'Ez a csatorna eleje.')}</p>`;
    else { const c = this.conv; if (!c) return;
      h = c.type === 'group' ? `<div class="big"><i class="ic ic-users"></i></div><h3 class="gold">${esc(convName(c))}</h3><p>A csoport eleje. ${c.members.length} tag.</p>`
        : (() => { const o = U(c.members.find(m => m !== uid())); return `${avatar(o, 72)}<h3 class="gold" style="margin-top:.6rem">${esc(o.name)}</h3><p>Ez a privát beszélgetésetek eleje.</p>`; })(); }
    const html = `<div class="welcome">${h}</div>`;
    if (this._wh !== html) { $('#welcome').innerHTML = html; this._wh = html; }
  }
  ref() { return FB.collection(db, ...this.path, 'messages'); }
  listen() {
    this.unsub && this.unsub(); this.loading = true;
    this.unsub = FB.onSnapshot(FB.query(this.ref(), FB.orderBy('createdAt', 'desc'), FB.limit(this.n)), s => {
      this.loading = false;
      const fresh = s.docChanges().some(c => c.type === 'added' && !c.doc.metadata.hasPendingWrites) && !this.first;
      this.msgs = s.docs.map(d => ({ id: d.id, pending: d.metadata.hasPendingWrites, ...d.data({ serverTimestamps: 'estimate' }) })).reverse();
      $('#more').hidden = s.size < this.n;
      $('#welcome').hidden = s.size >= this.n;
      const mine = s.docChanges().some(c => c.type === 'added' && c.doc.data().uid === uid() && c.doc.metadata.hasPendingWrites);
      this.render(mine);
      this.neptunFigyel(s);
      if (fresh && document.hidden && this.kind === 'chan') blip();
    }, e => { this.loading = false; if (e.code === 'permission-denied') $('#view').innerHTML = '<div class="full"><div><div class="big"><i class="ic ic-lock"></i></div><h2>Ehhez nincs hozzáférésed</h2></div></div>'; else toast(errText(e), true); });
  }
  atBottom() { return this.box.scrollHeight - this.box.scrollTop - this.box.clientHeight < 90; }
  rerender() {
    const top = this.box.scrollTop, bottom = this.stick || this.atBottom();
    this.els.clear(); this.list.innerHTML = ''; this.header(); this.welcome(); this.render(false, true);
    this.box.scrollTop = bottom ? this.box.scrollHeight : top; this.stick = bottom;
  }
  render(mine, keep) {
    const bottom = this.first || mine || this.atBottom(), prevTop = this.box.scrollTop;
    const items = []; let last = null, lastDay = '';
    for (const m of this.msgs) {
      const d = toDate(m.createdAt) || new Date(), day = d.toDateString();
      if (day !== lastDay) { items.push({ key: 'd' + day, sig: day, html: `<div class="day">${DAY(d)}</div>` }); lastDay = day; last = null; }
      const cont = last && last.uid === m.uid && !last.bot && !m.bot && !m.replyTo && d - (toDate(last.createdAt) || d) < 5 * 60e3;
      const u = U(m.uid);
      const sig = JSON.stringify([m.text, m.sticker, ms(m.editedAt), m.reactions, m.pv, m.film, m.track, S.music.length, cont, u.name, u.role, u.color, u.photoURL, m.pending, this.editing === m.id, S.videos.length]);
      items.push({ key: m.id, sig, m, cont });
      last = m;
    }
    const seen = new Set(); let prev = null;
    for (const it of items) {
      seen.add(it.key);
      let el = this.els.get(it.key);
      if (!el || el._sig !== it.sig) {
        const t = document.createElement('template'); t.innerHTML = it.html || this.msgHtml(it.m, it.cont);
        const n = t.content.firstElementChild; n._sig = it.sig; n.dataset.key = it.key;
        if (!this.first && !el && it.m) n.classList.add('new');
        if (el) el.replaceWith(n); el = n; this.els.set(it.key, n);
        if (it.m && this.editing === it.m.id) this.mountEdit(n, it.m);
      }
      const want = prev ? prev.nextSibling : this.list.firstChild;
      if (want !== el) this.list.insertBefore(el, want);
      prev = el;
    }
    for (const [k, el] of this.els) if (!seen.has(k)) { el.remove(); this.els.delete(k); }
    if (this.keepPos != null) { this.box.scrollTop = this.box.scrollHeight - this.keepPos; this.keepPos = null; }
    else if (bottom && !keep) this.box.scrollTop = this.box.scrollHeight;
    else if (keep) this.box.scrollTop = prevTop;
    if (this.first) { this.first = false; requestAnimationFrame(() => this.box.scrollTop = this.box.scrollHeight); }
    this.markRead();
  }
  msgHtml(m, cont) {
    const ai = aiOf(m), bot = !!ai, u = ai || U(m.uid), mine = m.uid === uid() && !bot, t = toDate(m.createdAt);
    const me = !bot && pingsMe(m.text || '', U(m.uid));
    const canDel = mine || (bot && m.uid === uid()) || (this.kind === 'chan' && can('deleteMessages') && m.uid !== OWNER_UID);
    const rx = Object.entries(m.reactions || {}).filter(([, l]) => l?.length);
    const rep = m.replyTo ? `<div class="rep" data-jump="${esc(m.replyTo.id)}">${avatar(U(m.replyTo.uid), 16)}<b>${esc(U(m.replyTo.uid).name)}</b><span>${esc(m.replyTo.text || '🎬 film')}</span></div>` : '';
    return `<div class="msg${cont ? ' cont' : ''}${me ? ' mention' : ''}" data-id="${esc(m.id)}">
      <div class="mg">${cont ? `<time>${t ? t.toLocaleTimeString((globalThis.HG_LOC || 'hu-HU'), { hour: '2-digit', minute: '2-digit' }) : ''}</time>` : `<span${bot ? '' : ` data-u="${esc(u.id)}"`}>${avatar(u, 40)}</span>`}</div>
      <div class="mb">${rep}${cont ? '' : `<div class="mh">${bot ? `<b class="un" style="color:${ai.color}">${ai.name}</b><span class="rb" style="--rc:${ai.color}" title="${esc('kérte: ' + U(m.uid).name)}">AI</span>` : nameHtml(u) + roleBadge(u) + tagPills(u)}<time title="${t ? t.toLocaleString((globalThis.HG_LOC || 'hu-HU')) : ''}">${m.pending ? 'küldés…' : timeLabel(m.createdAt)}</time></div>`}
        ${m.text ? `<div class="mt${onlyEmoji(m.text) ? ' big' : ''}">${fmt(m.text)}${m.editedAt ? '<span class="ed">(szerkesztve)</span>' : ''}</div>` : ''}
        ${bot && m.gond?.length ? gondHtml(m.gond, this.gondNyit?.has(m.id)) : ''}${m.sticker ? Stk.stickerHtml(m.sticker) : ''}${m.poll ? pollHtml(m) : ''}${m.film ? filmCard(m.film) : ''}${m.track ? trackCard(m.track) : ''}${m.poll ? '' : ytEmbeds(m.text)}
        ${rx.length ? `<div class="reacts">${rx.map(([e, l]) => `<button data-rx="${esc(e)}" class="${l.includes(uid()) ? 'me' : ''}" title="${esc(l.map(i => U(i).name).join(', '))}">${Stk.reactLabel(e)}<b>${l.length}</b></button>`).join('')}</div>` : ''}
      </div>
      <div class="mtools">${QUICK.slice(0, 5).map(e => `<button data-rx="${esc(e)}" title="${esc(e)}">${Stk.reactLabel(e)}</button>`).join('')}<button data-act="emo" title="Reakció"><i class="ic ic-smile"></i></button><button data-act="reply" title="Válasz"><i class="ic ic-reply"></i></button>
        ${mine && !m.sticker ? '<button data-act="edit" title="Szerkesztés"><i class="ic ic-pencil"></i></button>' : ''}${canDel ? '<button class="del" data-act="del" title="Törlés"><i class="ic ic-trash-2"></i></button>' : ''}</div>
    </div>`;
  }
  onClick(e) {
    const el = e.target.closest('.msg'); if (!el) return;
    const m = this.msgs.find(x => x.id === el.dataset.id); if (!m) return;
    const gs = e.target.closest('.hgond > summary'); if (gs) { e.preventDefault(); this.gondNyit = this.gondNyit || new Set(); const d = gs.parentElement; d.open = !d.open; d.open ? this.gondNyit.add(m.id) : this.gondNyit.delete(m.id); return; }
    const rx = e.target.closest('[data-rx]'); if (rx) return this.react(m, rx.dataset.rx, rx);
    const pv = e.target.closest('[data-pv]'); if (pv) return this.vote(m, +pv.dataset.pv);
    const j = e.target.closest('[data-jump]'); if (j) return this.jump(j.dataset.jump);
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'emo') Stk.picker(e.target.closest('button'), { onEmoji: em => this.react(m, em) });
    if (a === 'reply') { this.reply = { ...m, text: msgPreview(m) }; this.renderComposer(); $('#mtext')?.focus(); }
    if (a === 'edit') { this.editing = m.id; this.render(false, true); }
    if (a === 'del') this.del(m);
  }
  async react(m, emoji, btn) {
    const has = (m.reactions?.[emoji] || []).includes(uid());
    btn?.classList.add('pop');
    try { await FB.updateDoc(FB.doc(this.ref(), m.id), new FB.FieldPath('reactions', emoji), has ? FB.arrayRemove(uid()) : FB.arrayUnion(uid()));
      if ((m.bot === 'hydra' || m.bot === 'harmat') && (HYDRA_LIKE.includes(emoji) || emoji === ':dislike:')) this.memSzavaz(m, emoji, has); }
    catch (e) { toast(errText(e), true); }
  }
  jump(id) {
    const el = this.els.get(id); if (!el) return toast('Ez az üzenet régebbi, görgess feljebb.');
    el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  async del(m) {
    if (!await confirmBox(m.uid === uid() ? 'Törlöd ezt az üzenetet?' : `Törlöd ${U(m.uid).name} üzenetét? (moderátori törlés)`, 'Törlés')) return;
    try { await FB.deleteDoc(FB.doc(this.ref(), m.id)); if (m.uid !== uid()) audit('msg.delete', U(m.uid).name, (this.kind === 'chan' ? '#' + this.chan.name + ': ' : '') + (m.text || '').slice(0, 120)); } catch (e) { toast(errText(e), true); }
  }
  mountEdit(el, m) {
    const mb = el.querySelector('.mb'), old = mb.querySelector('.mt');
    const box = document.createElement('div'); box.className = 'editbox';
    box.innerHTML = `<textarea rows="1">${esc(m.text)}</textarea><small>Esc: <a data-c>mégse</a> · Enter: <a data-s>mentés</a></small>`;
    old ? old.replaceWith(box) : mb.appendChild(box);
    const ta = box.querySelector('textarea'), fit = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
    fit(); ta.oninput = fit; setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });
    const done = () => { this.editing = null; this.render(false, true); };
    const save = async () => {
      const t = ta.value.trim(); if (t === m.text) return done(); if (!t && !m.film) return this.del(m).then(done);
      try { await FB.updateDoc(FB.doc(this.ref(), m.id), { text: t, editedAt: FB.serverTimestamp() }); } catch (e) { toast(errText(e), true); }
      done();
    };
    ta.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); done(); } if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); } };
    box.querySelector('[data-c]').onclick = done; box.querySelector('[data-s]').onclick = save;
  }
  renderComposer() {
    const c = $('#composer'); if (!c) return;
    const mu = mutedUntil();
    let note = '';
    if (mu) note = `<i class="ic ic-volume-x"></i> Némítva vagy eddig: ${timeLabel(mu)}`;
    else if (this.kind === 'chan' && this.chan.type === 'announce' && !can('announce')) note = '<i class="ic ic-megaphone"></i> Ide csak az adminok és moderátorok írhatnak.';
    else if (this.kind === 'conv' && this.conv?.type === 'dm') {
      const o = this.conv.members.find(m => m !== uid());
      if (!Friends.isFriend(o)) note = `<span class="frlock"><i class="ic ic-lock"></i> <span>Nem vagytok barátok, ezért nem írhatsz <b>${esc(U(o).name)}</b> részére. Privát üzenetet csak barátnak lehet küldeni – a régi üzeneteket továbbra is látod.</span>${Friends.actionHtml(o)}</span>`;
    }
    if (note) { c.innerHTML = `<div class="cnote">${note}</div>`; return; }
    const ph = this.kind === 'chan' ? `Üzenet a #${this.chan.name} csatornára` : `Üzenet ${this.conv ? (this.conv.type === 'group' ? 'a csoportnak' : '@' + convName(this.conv) + ' részére') : ''}`;
    const prevText = $('#mtext')?.value || '';
    c.innerHTML = `${this.reply ? `<div class="replybar"><i class="ic ic-reply"></i> <span>Válasz neki: <b>${esc(U(this.reply.uid).name)}</b> — ${esc((this.reply.text || '🎬').slice(0, 80))}</span><button class="ibtn" id="rx" style="width:26px;height:26px"><i class="ic ic-x"></i></button></div>` : ''}
      <div class="melysav" id="melySav" hidden><button class="melykap" id="cMely" type="button" aria-pressed="false"><span class="kap"></span>🧠 Mély gondolkodás</button><span class="melypar" id="melyPar" hidden><label>Átnéz <input id="melyN" type="number" min="5" max="200"></label><label>Legalább <input id="melyMin" type="number" min="0" max="10"> emlék</label></span><button class="melykap" id="cDupla" type="button" aria-pressed="false"><span class="kap"></span>📏 Dupla hossz</button><button class="melykap" id="cKepz" type="button" aria-pressed="false"><span class="kap"></span>🎲 Képzelet: közepes</button><button class="melykap" id="cJegyez" type="button" aria-pressed="false"><span class="kap"></span>📝 Jegyezd meg</button><button class="melykap pontkap" id="cPont" type="button">🎯 Pontosítás<b id="cPontDb"></b></button><span class="melypar pontpar" id="pontPar" hidden><label>Kihagyás <input id="pontKi" placeholder="pl. garma birodalom, …" autocomplete="off"></label><span class="elosav" id="eloSav">Előhívás <button type="button" data-e="auto">Auto</button><button type="button" data-e="tema">Témák</button><button type="button" data-e="emlek">Emlékek</button></span></span></div>
      <div class="cbox"><button class="ibtn" id="cFilm" title="Film megosztása"><i class="ic ic-clapperboard"></i></button><button class="ibtn" id="cMus" title="Zene megosztása"><i class="ic ic-music"></i></button><button class="ibtn" id="cEmo" title="Emoji és matricák" aria-label="Emoji és matricák"><i class="ic ic-smile"></i></button><button class="ibtn" id="cPoll" title="Szavazás"><i class="ic ic-chart-column"></i></button>
      <textarea id="mtext" rows="1" maxlength="4000" placeholder="${esc(ph)}"></textarea><button class="ibtn mik" id="cMik" type="button" title="Diktálás" aria-label="Diktálás"></button><button class="ibtn send" id="cSend" title="Küldés" disabled><i class="ic ic-send-horizontal"></i></button></div>
      <div class="chint"><span>Enter: küldés · Shift+Enter: új sor · @név: megemlítés</span><span>**félkövér** *dőlt* \`kód\`</span></div>`;
    const ta = $('#mtext'), send = $('#cSend'); Diktal.allj(); Diktal.gomb($('#cMik'), ta, { hiba: s => toast(s) });
    ta.value = prevText;
    const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, innerHeight * .4) + 'px'; send.disabled = !ta.value.trim(); };
    fit();
    // Mély gondolkodás: a kapcsoló akkor látszik, ha az üzenet egy helyben futó AI-t (@Hydra, @Harmat) szólít meg; a Hydra oldallal közös beállítás
    const mely = () => {
      const on = HM.mely(), b = $('#cMely'), B = HM.melyBeall();
      $('#melySav').hidden = !(Object.values(HELYI).some(h => h.re.test(ta.value)) || HELYI[this.reply?.bot]);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      $('#melyPar').hidden = !on; $('#melyN').value = B.atnez; $('#melyMin').value = B.min;
    };
    $('#cMely').onclick = () => { try { localStorage.setItem(HM.MELY, HM.mely() ? '0' : '1'); } catch (_) {} mely(); ta.focus(); };
    $('#melyN').onchange = e => { HM.melyBeallit(HM.MELY_N, e.target.value); mely(); };
    $('#melyMin').onchange = e => { HM.melyBeallit(HM.MELY_MIN, e.target.value); mely(); };
    // 📏 Dupla hossz (közös a Hydra oldallal): kétszeres válaszkeret, a modell a következő válasznál nagyobb kontextussal töltődik újra
    const dup = () => { const s = Csepp.szorzo(), b = $('#cDupla'); b.classList.toggle('on', s > 1); b.setAttribute('aria-pressed', s > 1); b.lastChild.textContent = s > 1 ? `📏 Hossz: ${s}×` : '📏 Hossz: normál'; };
    $('#cDupla').onclick = async () => { if (Object.values(this.aiBusy || {}).some(Boolean)) return toast('Várd meg, amíg befejezi a választ'); const H = Csepp.HOSSZOK; await Csepp.duplaAllit(H[(H.indexOf(Csepp.szorzo()) + 1) % H.length]); dup(); ta.focus(); };
    dup();
    const kepz = () => { const i = Csepp.kepzelet(), b = $('#cKepz'); b.lastChild.textContent = '🎲 Képzelet: ' + Csepp.KEPZ_SZINT[i].nev; b.classList.toggle('on', i > 0); b.setAttribute('aria-pressed', i > 0); };
    $('#cKepz').onclick = () => { Csepp.kepzeletAllit((Csepp.kepzelet() + 1) % Csepp.KEPZ_SZINT.length); kepz(); ta.focus(); };
    kepz();
    const jegy = () => { const on = HM.jegyez(); $('#cJegyez').classList.toggle('on', on); $('#cJegyez').setAttribute('aria-pressed', on); };
    $('#cJegyez').onclick = () => { HM.jegyezAllit(!HM.jegyez()); jegy(); ta.focus(); };
    jegy();
    // Pontosítás: tiltólista (közös a Hydra oldallal)
    const pont = () => { const n = HM.tiltLista().length, e = HM.elohiv(); $('#cPont').classList.toggle('on', !!n || e !== 'auto'); $('#cPontDb').textContent = [n || '', { tema: 'Témák', emlek: 'Emlékek' }[e] || ''].filter(Boolean).map(x => ' ' + x).join(' ·');
      for (const x of $('#eloSav').querySelectorAll('[data-e]')) x.classList.toggle('on', x.dataset.e === e); };
    $('#eloSav').onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; HM.elohivAllit(b.dataset.e); pont(); };
    $('#cPont').onclick = () => { const p = $('#pontPar'); p.hidden = !p.hidden; if (!p.hidden) { $('#pontKi').value = HM.tiltLista().join(', '); $('#pontKi').focus(); } pont(); };
    $('#pontKi').oninput = e => { HM.tiltBeallit(e.target.value); pont(); };
    $('#pontKi').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#pontPar').hidden = true; ta.focus(); } };
    pont();
    mely();
    ta.oninput = () => { fit(); this.mentionPop(ta); mely(); };
    ta.onkeydown = e => {
      if (this.mp && ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) return this.mentionKey(e, ta);
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !(matchMedia('(hover:none)').matches)) { e.preventDefault(); this.send(); }
      if (e.key === 'Escape' && this.reply) { this.reply = null; this.renderComposer(); }
      if (e.key === 'ArrowUp' && !ta.value) { const m = [...this.msgs].reverse().find(x => x.uid === uid() && x.text && !x.bot); if (m) { e.preventDefault(); this.editing = m.id; this.render(false, true); } }
    };
    send.onclick = () => this.send();
    $('#cPoll').onclick = () => this.pollModal();
    $('#cEmo').onclick = e => Stk.picker(e.currentTarget, {
      onEmoji: em => { const p = ta.selectionStart; ta.value = ta.value.slice(0, p) + em + ta.value.slice(ta.selectionEnd); ta.focus(); ta.selectionStart = ta.selectionEnd = p + em.length; fit(); },
      onSticker: id => this.sendSticker(id) });
    $('#cFilm').onclick = () => shareFilm(null, this);
    $('#cMus').onclick = () => shareFilm(null, this, '*');
    const rx = $('#rx'); if (rx) rx.onclick = () => { this.reply = null; this.renderComposer(); };
    if (matchMedia('(hover:hover)').matches) ta.focus();
  }
  mentionPop(ta) {
    const before = ta.value.slice(0, ta.selectionStart), m = before.match(/(^|\s)@([^\s@]{0,20})$/);
    this.mp?.remove(); this.mp = null;
    if (!m) return this.emojiPop(ta, before);
    const q = m[2].toLowerCase();
    const spec = this.kind === 'chan' && massOk(S.me) ? [...MASS.map(n => ({ id: '@' + n, name: n, sp: 1 })),
      ...pingRoles().map(([k, r]) => ({ id: '@' + k, name: r.label, sp: 1, c: r.color }))].filter(x => x.name.toLowerCase().startsWith(q)) : [];
    const list = [...spec, ...AIS.filter(a => a.name.toLowerCase().startsWith(q)), ...[...S.users.values()].filter(u => !u.banned && u.name.toLowerCase().startsWith(q))].slice(0, 8);
    if (!list.length) return;
    const r = ta.getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'pop'; el.style.cssText = `left:${r.left}px;bottom:${innerHeight - r.top + 8}px;min-width:220px;padding:.3rem`;
    el.innerHTML = list.map((u, i) => `<button class="mi y${i === 0 ? ' sel' : ''}" data-n="${esc(u.name)}" style="${i === 0 ? 'background:rgba(108,198,255,.12)' : ''}">${u.sp ? `<span class="atico" style="--rc:${esc(u.c || '#6cc6ff')}">@</span>` : avatar(u, 26)}<b${u.c ? ` style="color:${esc(u.c)}"` : ''}>${esc(u.name)}</b></button>`).join('');
    document.body.appendChild(el); this.mp = el; this.mpi = 0; this.mpq = m[2];
    this.mpPick = b => this.mentionPick(ta, b.dataset.n);
    el.onmousedown = e => { e.preventDefault(); const b = e.target.closest('[data-n]'); if (b) this.mpPick(b); };
  }
  /* saját emojik: „:” után felugró lista (nyilak + Enter/Tab) */
  emojiPop(ta, before) {
    const m = before.match(/(^|\s):([a-z0-9_]{1,24})$/i); if (!m) return;
    const list = Stk.suggest(m[2]); if (!list.length) return;
    const r = ta.getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'pop cpop'; el.setAttribute('role', 'listbox');
    el.style.cssText = `left:${Math.max(8, r.left)}px;bottom:${innerHeight - r.top + 8}px`;
    el.innerHTML = `<small>HGWS EMOJIK · :${esc(m[2])}</small>` + list.map((e, i) => `<button class="mi y${i === 0 ? ' sel' : ''}" role="option" data-c="${esc(e.code)}" style="${i === 0 ? 'background:rgba(108,198,255,.12)' : ''}">${Stk.emojiImg(e.code)}<b>:${esc(e.code)}:</b><span>${esc(e.name)}</span></button>`).join('');
    document.body.appendChild(el); this.mp = el; this.mpi = 0; this.mpq = m[2];
    this.mpPick = b => {
      const p = ta.selectionStart, start = p - this.mpq.length - 1, ins = `:${b.dataset.c}: `;
      ta.value = ta.value.slice(0, start) + ins + ta.value.slice(p);
      ta.selectionStart = ta.selectionEnd = start + ins.length; ta.focus();
      this.mp?.remove(); this.mp = null; ta.dispatchEvent(new Event('input'));
    };
    el.onmousedown = e => { e.preventDefault(); const b = e.target.closest('[data-c]'); if (b) this.mpPick(b); };
  }
  mentionKey(e, ta) {
    const items = [...this.mp.querySelectorAll('button')];
    if (e.key === 'Escape') { this.mp.remove(); this.mp = null; return; }
    e.preventDefault();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      this.mpi = (this.mpi + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((b, i) => b.style.background = i === this.mpi ? 'rgba(108,198,255,.12)' : '');
      return;
    }
    this.mpPick(items[this.mpi]);
  }
  mentionPick(ta, name) {
    const p = ta.selectionStart, start = p - this.mpq.length - 1;
    ta.value = ta.value.slice(0, start) + '@' + name + ' ' + ta.value.slice(p);
    ta.selectionStart = ta.selectionEnd = start + name.length + 2; ta.focus();
    this.mp?.remove(); this.mp = null; ta.dispatchEvent(new Event('input'));
  }
  async vote(m, i) {
    if (S.guest) return;
    const cur = m.pv?.[uid()];
    try { await FB.updateDoc(FB.doc(this.ref(), m.id), new FB.FieldPath('pv', uid()), cur === i ? FB.deleteField() : i); } catch (e) { toast(errText(e), true); }
  }
  pollModal() {
    const el = modal({ title: 'Új szavazás', body: `<div class="field"><label>Kérdés</label><input class="inp" name="q" maxlength="200" placeholder="pl. Melyik legyen a következő HGWS film?"></div>
      <div class="field"><label>Válaszlehetőségek <em>(2–6)</em></label><div class="popts">${[1, 2, 3].map(i => `<input class="inp" maxlength="80" placeholder="${i}. lehetőség">`).join('')}</div>
      <button type="button" class="btn plain sm" data-add style="margin-top:.5rem"><i class="ic ic-plus"></i> Lehetőség</button></div>`,
      foot: '<button class="btn plain" data-x>Mégse</button><button class="btn goldb" data-ok>Szavazás indítása</button>' });
    const box = el.querySelector('.popts');
    el.querySelector('[data-add]').onclick = () => { if (box.children.length >= 6) return toast('Legfeljebb 6 lehetőség lehet.', true); const i = document.createElement('input'); i.className = 'inp'; i.maxLength = 80; i.placeholder = box.children.length + 1 + '. lehetőség'; box.appendChild(i); i.focus(); };
    setTimeout(() => el.querySelector('[name=q]').focus(), 50);
    el.querySelector('[data-ok]').onclick = async () => {
      const q = el.querySelector('[name=q]').value.trim(), opts = [...box.querySelectorAll('input')].map(i => i.value.trim()).filter(Boolean);
      if (!q) return toast('Írd be a kérdést.', true);
      if (opts.length < 2) return toast('Legalább 2 lehetőség kell.', true);
      el.close();
      try { await postTo(this.kind, this.id, { uid: uid(), text: '📊 ' + q, poll: { q, opts }, createdAt: FB.serverTimestamp() }, this.conv); } catch (e) { toast(errText(e), true); }
    };
  }
  async send(film = null, textIn = null, track = null) {
    const ta = $('#mtext');
    let text = (textIn ?? ta?.value ?? '').trim();
    if (!text && !film && !track) return;
    if (textIn == null && Csepp.mappaTamogatott() && /@(hydra|harmat)\b/i.test(text)) await Csepp.mappaEngedely().catch(() => {});   // 📁 a modellek saját mappájához az engedély csak kattintásból kérhető
    // @Hydra: ha a modell még nincs letöltve ezen a gépen, előbb rákérdezünk (~1 GB); „Nem” → az üzenet nem megy el
    // ha egy AI üzenetére válaszolnak, az olyan, mintha megszólítanák (@-olnák)
    const valaszAI = textIn == null && !S.guest ? this.reply?.bot || null : null, szolit = k => HELYI[k].re.test(text) || valaszAI === k;
    if (textIn == null && text && HM.jegyez() && szolit('hydra')) text = HM.jegyezElo(text);   // 📝 Jegyezd meg: a Hydrának szóló üzenet elé
    const le = {};   // melyik helyi AI-hoz egyezett bele a letöltésbe
    for (const [k, h] of Object.entries(HELYI)) {
      if (!szolit(k) || S.guest) continue;
      // a puszta „jegyezd meg” kéréshez nem kell a modell (letöltés sem)
      const elozo = this.msgs.filter(m => m.uid === uid() && !m.bot && m.text).slice(-1)[0]?.text || '';
      // ha van online közös gép, a Hydrához nem kell letölteni (oda megy a kérdés)
      if (!HM.kertCsak(text, elozo) && await Csepp.allapot(h.tip) === 'letoltes' && !(k === 'hydra' && Csepp.szigoruKozos()) && !(k === 'hydra' && (await Kozos.gepekMost(FB, db)).some(x => Csepp.mobil() || !Csepp.v12() || x.v === '1.2'))) {
        const mb = (await Csepp.valtozat(h.tip)).mb, meret = mb >= 1000 ? `kb. ${(mb / 1000).toFixed(1).replace('.', ',')} GB` : `kb. ${Math.round(mb / 100) * 100} MB`;
        if (!await confirmBox(`${h.ai.name} válaszához egyszer le kell tölteni a modellt (${meret}). Utána a böngésződ megjegyzi. Biztosan elküldöd?`, 'Igen', false, 'Nem')) return;
        le[k] = true;
      }
    }
    const data = { uid: uid(), text, createdAt: FB.serverTimestamp() };
    if (film) data.film = film;
    if (track) data.track = track;
    if (this.reply && textIn == null) data.replyTo = { id: this.reply.id, uid: this.reply.uid, text: (this.reply.text || '').slice(0, 140) };
    if (ta && textIn == null) { ta.value = ''; ta.dispatchEvent(new Event('input')); }
    this.reply = null; if (data.replyTo) this.renderComposer();
    try {
      const posted = await postTo(this.kind, this.id, data, this.conv);
      // megemlítések (@név) → értesítés a csatornában (privátban a beszélgetés maga jelez)
      for (const k of Object.keys(HELYI)) if (szolit(k)) this.hydra(posted, text, !!le[k], 0, k);
      if (NEPTUN_RE.test(text) || valaszAI === 'neptun') this.neptun(posted, text);
      if (this.kind === 'chan' && text.includes('@')) {
        const { ids, ok } = pingTargets(text, S.me), low = text.toLowerCase();
        const kit = ok && wordAt(low, 'everyone') ? 'mindenkit (@everyone)' : ok && wordAt(low, 'here') ? 'az online tagokat (@here)' : 'téged';
        const msg = `${S.me.name} megemlített${kit === 'téged' ? '' : ' ' + kit} a #${this.chan.name} csatornán: „${text.slice(0, 90)}”`, link = '#/c/' + this.id, l = [...ids];
        for (let i = 0; i < l.length; i += 25) await Promise.all(l.slice(i, i + 25).map(id => notify(id, 'mention', msg, link)));
      }
    }
    catch (e) { toast(errText(e), true); if (ta && textIn == null && !ta.value) { ta.value = text; ta.dispatchEvent(new Event('input')); } }
  }
  /* a Hydra emlékei (hydramem): az első használatkor töltődnek be, utána élőben frissülnek */
  memLista() {
    if (S.hydraMem) return Promise.resolve(S.hydraMem);
    if (!S.hydraMemVar) HM.beallit(HM.fbIro(FB, db), () => S.hydraMem || []);   // a háló tanulása 5 percenként megy fel
    return S.hydraMemVar || (S.hydraMemVar = new Promise(res => HM.figyel(FB, db, l => { S.hydraMem = l || S.hydraMem || []; res(S.hydraMem); })));
  }
  /* a válasz után: ha kérték („jegyezd meg…”), elmenti; különben a Hydra maga mérlegeli, van-e megjegyzendő tény */
  async emlekFormal(msgId, kerdes, valasz, hol, usedIds = [], g = null, o = {}) {
    try {
      const mems = await this.memLista(), kert = HM.kertEmlek(kerdes), fk = 'c:' + hol + ':' + uid(), f = kert ? null : HM.fuggoVesz(fk);
      const ujT = !kert && !f && HM.ujTema(mems, kerdes);
      g?.lep(kert ? 'Megjegyzem, amit kértél…' : f ? 'Beépítem a válaszodat…' : ujT ? 'Új téma – mérlegelem, mit érdemes megjegyezni…' : 'Mérlegelem, mit érdemes megjegyezni…');
      let lista;
      if (kert) lista = [`${S.me.name}: „${kert}”`];
      else if (f) lista = HM.emlekMondatok(await Csepp.emlekTisztaz(S.me.name, f.kerdes, f.valasz, f.aiKerdes, kerdes), 1);
      else {
        const nyers = await Csepp.emlekKivon(S.me.name, kerdes, valasz, null, { uj: ujT }), k = HM.visszakerdes(nyers);
        if (k && o.kind) {   // bizonytalan: visszakérdez egy külön üzenetben; a válasz (erre az üzenetre) a tisztázás
          HM.fuggoBeallit(fk, { kerdes, valasz, aiKerdes: k });
          await postTo(o.kind, hol, { uid: uid(), text: `🧠 ${k}`, bot: 'hydra', replyTo: { id: msgId, uid: uid(), text: String(valasz).slice(0, 140) }, createdAt: FB.serverTimestamp() }, o.conv);
          return g?.kesz('Kérdésem van, mielőtt megjegyezném');
        }
        lista = HM.emlekMondatok(nyers);
      }
      if (!lista.length) return g?.kesz(f ? 'A válaszod alapján nem jegyzek meg semmit' : 'Nem találtam megjegyezni valót');
      const uj = [], ids = [], valt = [];
      // mély gondolkodásban a Hydra mérlegeli: új emlék, vagy egy meglévő felülírása / összevonása (információvesztés nélkül)
      const dont = HM.mely() && !S.guest && Csepp.betoltve('hydra') ? (x, r) => Csepp.emlekDont(x, r, { tip: 'hydra' }) : null;
      for (const text of lista) {
        if (HM.vanMar(mems, text) || uj.some(u => HM.vanMar([{ text: u }], text))) continue;
        if (dont) g?.lep('Mérlegelem, felülír-e vagy összevon valamit…');
        const r = await HM.mentDontve({ mems, text, dont,
          add: t => HM.ment(FB, db, { text: t, by: uid(), nev: S.me.name, src: kert ? 'kert' : 'auto', hol, msg: msgId, k: HM.kezdoKotesek(mems, t, usedIds) }),
          felulir: (m, t) => HM.felulir(FB, db, m, t, uid()), osszevon: (c, tb, t) => HM.osszevonAI(FB, db, c, tb, t, uid()) });
        if (r.id) ids.push(r.id);
        if (r.mit !== 'uj') valt.push(r.mit === 'felulir' ? 'Felülírtam egy régebbi emléket: „' + r.text.slice(0, 80) + '”' : `Összevontam ${r.n} rokon emlékkel: „${r.text.slice(0, 80)}”`);
        uj.push(r.text);
      }
      HM.egyutt(ids);   // az együtt született emlékek eleve összekötve
      if (!uj.length) return g?.kesz('Ezt már tudtam');
      g?.kesz(uj.length > 1 ? `${uj.length} dolgot jegyeztem meg` : 'Megjegyeztem: „' + (uj[0].length > 90 ? uj[0].slice(0, 88) + '…' : uj[0]) + '”');
      if (uj.length > 1) for (const t of uj) g?.info(t.length > 90 ? t.slice(0, 88) + '…' : t);
      for (const v of valt) g?.info(v);
    } catch (e) { console.warn('Hydra emlék:', e); g?.kesz('Nem sikerült elmenteni az emléket'); }
  }
  /* Like / Dislike a Hydra válaszán: a felhasznált és az abból formált emlékekre szavaz */
  async memSzavaz(m, emoji, volt) {
    const like = HYDRA_LIKE.includes(emoji), v = volt ? 0 : like ? 1 : -1, mems = await this.memLista().catch(() => []);
    const ids = new Set([...(m.mem || []), ...mems.filter(x => x.msg === m.id).map(x => x.id)]);
    for (const id of ids) {
      const cur = mems.find(x => x.id === id)?.v?.[uid()];
      if (!v && cur !== (like ? 1 : -1)) continue;   // a visszavont reakció csak a saját, ugyanolyan szavazatot veszi le
      HM.szavaz(FB, db, id, uid(), v);
    }
    // a hálóban is: a válaszhoz együtt felhasznált / abból formált emlékek kötése erősödik (Like) vagy gyengül (Dislike)
    if (v) HM.erosit([...ids], v > 0 ? 0.1 : -0.1);
  }
  /* @Hydra: a válasz ebben a böngészőben készül (Hydra 8 Csepp), és válaszként kerül a csatornába */
  async hydra(qid, text, letolthet = false, depth = 0, ki = 'hydra', kerdo = '') {
    const H = HELYI[ki] || HELYI.hydra, A = H.ai; this.aiBusy = this.aiBusy || {};
    if (this.aiBusy[ki] || S.guest) return; this.aiBusy[ki] = true; const cid = this.id, kind = this.kind, conv = this.conv;
    try {
      const hist = this.msgs.filter(m => m.text && !m.poll).slice(-6).map(m => ({ nev: aiOf(m)?.name || U(m.uid).name, text: HM.tiltMondatSzur(m.text).text || '…', ai: m.bot === ki }));   // a tiltólistás mondatok az előzményből is kimaradnak
      if (!hist.length || hist[hist.length - 1].text !== text) hist.push({ nev: kerdo || S.me.name, text, ai: false });
      // gondolatmenet: a kérdező a csevegő alján lépésenként látja, mit csinál az AI; a lépések a válasszal együtt elmennek
      const g = new Csepp.Gondolat(() => this.gondRajz()); this.gondok = { ...this.gondok, [ki]: g };
      // ⏹ megállítás (a panelen): jelző + a közös gépre küldött kérés visszavonása
      this.aiStop = { ...this.aiStop, [ki]: false }; this.aiSzunet = { ...this.aiSzunet, [ki]: null }; this.aiAC = { ...this.aiAC, [ki]: new AbortController() };
      // „jegyezd meg …” kérdés nélkül: modell nélkül, biztosan – elmenti, és megmondja, mit jegyzett meg
      const elozo = this.msgs.filter(m => m.uid === uid() && !m.bot && m.text && m.text !== text).slice(-1)[0]?.text || '';
      // a Harmat (a régi Hydra) nem alkothat emléket: a „jegyezd meg” kérésre ezt mondja, és nem ment semmit
      if (!depth && ki === 'harmat' && HM.kertCsak(text, elozo)) {
        g.lep('Megjegyezném…'); g.kesz('Én nem menthetek emléket');
        await postTo(kind, cid, { uid: uid(), text: 'Én már nem tudok emlékeket menteni – ezt kérd a Hydrától! 🌿', bot: ki, replyTo: { id: qid, uid: uid(), text: text.slice(0, 140) }, gond: g.ment(), createdAt: FB.serverTimestamp() }, conv);
        this.gondVege(ki); return;
      }
      // „ne beszélj X-ről” → X a kerülendők közé (a kérdező böngészőjében, a Pontosítással közös); ha más kérdés nincs, csak nyugtázza
      if (!depth) {
        const tk = HM.tiltKeres(text);
        if (tk.add.length || tk.del.length) {
          const v = HM.tiltKalibral(tk), uz = HM.tiltValaszSzoveg(v, tk);
          if (!tk.marad) {
            g.lep('Beállítom, mit kerüljek…'); g.kesz(`Kerülendők: ${HM.tiltLista().join(', ') || '–'}`);
            await postTo(kind, cid, { uid: uid(), text: uz, bot: ki, replyTo: { id: qid, uid: uid(), text: text.slice(0, 140) }, gond: g.ment(), createdAt: FB.serverTimestamp() }, conv);
            this.gondVege(ki); return;
          }
          g.info(uz.replace(/\n/g, ' '));
        }
      }
      // „ezekből alkoss emlékeket”: az előző üzenet (bárkié) fontos történéseiből emlékek – a forrásban nem szereplő nevet / számot tartalmazó pont kimarad
      if (!depth && HM.alkossKert(text)) {
        // az előző (embertől származó) üzenet – AI-válaszból nem alkot emléket (ne kerüljenek be a tévedések)
        const i = this.msgs.findIndex(m => m.id === qid), prev = this.msgs.slice(0, i >= 0 ? i : this.msgs.length).filter(m => m.text && m.id !== qid && !m.bot).slice(-1)[0];
        let out, ids = [];
        g.lep('Keresem az előző üzenetet…');
        if (ki === 'harmat') { g.kesz('Én nem írhatok emléket'); out = 'Én már nem tudok emlékeket alkotni – ezt kérd a Hydrától! 🌿'; }
        else if (S.guest) { g.kesz('Nem alkothatok emléket'); out = 'Több emléket egyszerre csak bejelentkezett (nem vendég) fiókkal lehet készíttetni.'; }
        else if (!prev || String(prev.text).length < 20) { g.kesz('Nincs miből'); out = 'Nem találok előző üzenetet, amiből emlékeket alkothatnék.'; }
        else if (Csepp.szigoruKozos() && !Csepp.betoltve('hydra')) { g.kesz('Ehhez ezen az eszközön kellene futnom'); out = 'Emlékeket kigyűjteni csak a saját modellemmel tudok, a telefonod viszont közös gépre van állítva.'; }
        else if (!Csepp.betoltve('hydra') && !letolthet && !(await Csepp.letoltve('hydra'))) { g.kesz('Nincs letöltve a modell'); out = 'Ehhez a Hydra modelljére van szükségem ezen az eszközön – kérdezz meg előtte valamit, és engedd a letöltést.'; }
        else try {
          g.kesz('Megvan: „' + String(prev.text).slice(0, 60) + (prev.text.length > 60 ? '…' : '') + '”');
          const nev = prev.bot ? (AIS.find(x => x.id === prev.bot)?.name || 'egy AI') : (this.nevOf?.(prev.uid) || '');
          const nyers = await Csepp.emlekekSzovegbol(prev.text, { tip: 'hydra', g, nev });
          const jo = nyers.filter(x => HM.forrasban(x, prev.text)).map(x => HM.normalizal(x)).filter(Boolean), kimaradt = nyers.length - jo.length;
          if (kimaradt) g.info(`${kimaradt} pont kimaradt: olyan nevet vagy számot írt bele, ami nincs a szövegben`);
          const mems = await this.memLista(), dont = HM.mely() ? (x, r) => Csepp.emlekDont(x, r, { tip: 'hydra' }) : null, kesz = [];
          for (const t2 of jo) {
            if (HM.vanMar(mems, t2) || kesz.some(k => HM.vanMar([{ text: k }], t2))) continue;
            const r = await HM.mentDontve({ mems, text: t2, dont,
              add: x => HM.ment(FB, db, { text: x, by: uid(), nev: S.me.name, src: 'kert', hol: cid, k: HM.kezdoKotesek(mems, x, []) }),
              felulir: (m, x) => HM.felulir(FB, db, m, x, uid()), osszevon: (c, tb, x) => HM.osszevonAI(FB, db, c, tb, x, uid()) });
            if (r.id) ids.push(r.id); kesz.push(r.mit === 'uj' ? r.text : `${r.text} (${r.mit === 'felulir' ? 'egy régit frissítettem' : 'régiekkel összevonva'})`);
          }
          HM.egyutt(ids);
          g.kesz(kesz.length ? `${kesz.length} emléket alkottam` : 'Nem lett új emlék');
          out = kesz.length ? `Ezeket jegyeztem meg 🧠\n\n${kesz.map(x => '- ' + x).join('\n')}` : (nyers.length ? 'Amit találtam, azt már tudtam – nem lett új emlék.' : 'Nem találtam benne olyat, amiből érdemes emléket alkotni.');
        } catch (e) { console.warn('Hydra – emlékek alkotása:', e); g.kesz('Nem sikerült'); out = 'Most nem sikerült emlékeket alkotnom, próbáld újra egy kicsit később.'; }
        await postTo(kind, cid, { uid: uid(), text: out.slice(0, 9000), bot: ki, replyTo: { id: qid, uid: uid(), text: text.slice(0, 140) }, ...(ids.length ? { mem: ids.slice(0, 8) } : {}), gond: g.ment(), createdAt: FB.serverTimestamp() }, conv);
        this.aiBusy[ki] = false; this.gondVege(ki); return;
      }
      // „frissítsd az emlékem: …” – csak a saját maga által megadott emléket (a Harmat nem módosíthat)
      if (!depth && HM.frissitKert(text)) {
        const tart = HM.frissitTartalom(text); let out, memId = null;
        g.lep('Megkeresem az emlékedet…');
        if (ki === 'harmat') { g.kesz('Én nem írhatok emléket'); out = 'Én már nem tudok emlékeket módosítani – ezt kérd a Hydrától! 🌿'; }
        else if (S.guest) { g.kesz('Nem módosíthatok emléket'); out = 'Emléket frissíteni csak bejelentkezett (nem vendég) fiókkal lehet.'; }
        else if (tart.length < 4) { g.kesz('Nem derült ki, mire frissítsem'); out = 'Mire frissítsem? Írd így: „frissítsd az emlékem: …” és utána az új információt.'; }
        else try {
          const mems = await this.memLista(), m = HM.sajatEmlek(mems, uid(), tart), ujK = `${S.me.name}: „${tart}”`;
          if (!m) {
            g.kesz('Nem találtam hozzá saját emléket');
            memId = await HM.ment(FB, db, { text: ujK, by: uid(), nev: S.me.name, src: 'kert', hol: cid, k: HM.kezdoKotesek(mems, ujK, []) });
            out = `Nem találtam olyan emléket, amit te adtál meg erről, ezért újként jegyeztem meg: „${tart}” 🧠`;
          } else {
            g.kesz('Megtaláltam: „' + (m.text.length > 90 ? m.text.slice(0, 88) + '…' : m.text) + '”');
            let uj = '';
            if (Csepp.betoltve('hydra')) { g.lep('Frissítem…'); uj = HM.osszefuzEllenoriz([tart], await Csepp.emlekFrissit(m.text, tart)) || ''; }
            uj = uj || ujK;
            const regi = m.text; await HM.felulir(FB, db, m, uj, uid()); memId = m.id;
            g.kesz('Frissítettem: „' + (uj.length > 90 ? uj.slice(0, 88) + '…' : uj) + '”');
            out = `Frissítettem az emlékedet 🧠\n\nRégi: „${regi}”\nÚj: „${uj}”`;
          }
        } catch (e) { console.warn('Hydra emlékfrissítés:', e); g.kesz('Nem sikerült'); out = 'Most nem sikerült frissítenem, próbáld újra egy kicsit később.'; }
        await postTo(kind, cid, { uid: uid(), text: out.slice(0, 9000), bot: ki, replyTo: { id: qid, uid: uid(), text: text.slice(0, 140) }, ...(memId ? { mem: [memId] } : {}), gond: g.ment(), createdAt: FB.serverTimestamp() }, conv);
        this.gondVege(ki); return;
      }
      if (!depth && HM.kertCsak(text, elozo)) {
        const kert = HM.kertEmlek(text, elozo); let out, memId = null;
        g.lep('Megjegyzem, amit kértél…');
        try {
          const mems = await this.memLista(), t2 = `${S.me.name}: „${kert}”`;
          if (HM.vanMar(mems, t2)) { g.kesz('Ezt már tudtam'); out = `Ezt már tudom: „${kert}” 😊`; }
          else { memId = await HM.ment(FB, db, { text: t2, by: uid(), nev: S.me.name, src: 'kert', hol: cid, k: HM.kezdoKotesek(mems, t2, []) }); g.kesz('Megjegyeztem: ' + t2); out = `Rendben, megjegyeztem: „${kert}” 🧠`; }
        } catch (e) { console.warn('Hydra emlék:', e); g.kesz('Nem sikerült elmenteni az emléket'); out = 'Most nem sikerült elmentenem, próbáld újra egy kicsit később.'; }
        await postTo(kind, cid, { uid: uid(), text: out, bot: ki, replyTo: { id: qid, uid: uid(), text: text.slice(0, 140) }, ...(memId ? { mem: [memId] } : {}), gond: g.ment(), createdAt: FB.serverTimestamp() }, conv);
        this.gondVege(ki); return;
      }
      let lp = -1;
      const prog = ({ loaded, total }) => { if (!total) return; const p = Math.floor(loaded / total * 20); if (p === lp) return; lp = p; const a = g.aktiv; if (a?.txt.startsWith('Felébredek')) { a.txt = `Felébredek – letöltés: ${Math.round(loaded / 1048576)} / ${Math.round(total / 1048576)} MB`; this.gondRajz(); } };
      let used = [], ossz = '';
      const tilt = HM.tiltLista();
      // közös gép (béta tesztelők gépe): ha itt nincs betöltve a Hydra, és telefon vagy nincs letöltve – oda megy a kérdés, csak a kész válasz jön vissza
      let tav = null, lapP = null;
      const kozosElony = Csepp.eszkoz() === 'kozos';   // a Futtatásnál „Közös gép” – ha van online, mindig oda
      if (ki === 'hydra' && (kozosElony || (!Csepp.betoltve('hydra') && (Csepp.mobil() || await Csepp.allapot('hydra') !== 'kesz')))) {
        const szig = Csepp.szigoruKozos(), gl = await Kozos.gepekMost(FB, db), kert = Csepp.hydraValasztott(), van12 = gl.some(x => x.v === '1.2');
        // gépen, ha az 1.2 a választott, csak 1.2-es közös gépre megy (különben itt fut); telefonon az 1.1-es gép is jó
        if (szig || gl.length && (kozosElony || Csepp.mobil() || !Csepp.v12() || van12)) {
          const v = kert === '1.2' && van12 ? '1.2' : '1.1';
          if (kert === '1.2' && v === '1.1' && gl.length) g.info('Nincs Hydra 1.2-es közös gép – az 1.1 válaszol');
          if (!szig) g.lep(`Közös gépet keresek (${gl.length} online)…`);
          const kerd = x => Kozos.ker(FB, db, { uid: uid(), nev: S.me.name, q: text, hist: hist.map(m => ({ role: m.ai ? 'assistant' : 'user', content: m.ai ? m.text : `${m.nev}: ${m.text}` })),
            mely: HM.mely(), tilt, dupla: Csepp.szorzo(), melyB: { ...HM.melyBeall(), elo: HM.elohiv(), kepz: Csepp.kepzelet() }, v }, { felvette: nev => { g.kesz(`${nev} gépe vállalta`); g.lep(`${nev} gépén gondolkodom…`); }, jel: this.aiAC?.[ki]?.signal, ...x });
          tav = await (szig ? Kozos.kerVarva({ online: async () => (await Kozos.gepekMost(FB, db)).length, ritmus: 15e3, allj: () => !!this.aiStop?.[ki], szunet: () => this.aiSzunet?.[ki]?.p, lep: s => g.lep(s),
            felvette: nev => { g.kesz(`${nev} gépe vállalta`); g.lep(`${nev} gépén gondolkodom…`); }, ker: kerd }) : kerd({})).catch(e => { console.warn('Hydra – közös gép:', e); return null; });
          if (tav?.text) {
            g.kesz(`Megjött a válasz${tav.host ? ` (${tav.host} gépéről)` : ''}`);
            for (const s of tav.gond.slice(0, 8)) g.info(String(s).replace(/^· /, ''));
            const mems = await Promise.race([this.memLista(), new Promise(r => setTimeout(() => r(S.hydraMem || []), 3000))]).catch(() => []);
            used = mems.filter(m => tav.mem.includes(m.id));
          } else if (szig) { g.kesz(tav?.hiba ? 'A közös gép most nem tudott válaszolni' : 'Megállítva'); tav = { text: '', gond: [], mem: [] }; }   // szigorú: nem vált a telefon modelljére
          else { g.kesz('Nem jött válasz a közös gépről – itt válaszolok'); tav = null; }
        }
      }
      const kellE = HM.kell(text); if (!depth && !tav && !kellE) g.kesz('Ehhez nem kellenek az emlékek');
      if (!depth && !tav && kellE) {
        g.lep('Emlékeket keresek…');
        if (!depth) { lapP = Promise.race([HM.lapokKerdeshez(FB, db, text), new Promise(r => setTimeout(() => r([]), 4000))]); lapP.catch(() => {}); }   // az emlékek feldolgozása alatt töltődik
        const memMind = await Promise.race([this.memLista(), new Promise(r => setTimeout(() => r(S.hydraMem || []), 4000))]).catch(() => []);
        // pontosítás: a tiltólistás kulcsszavakat tartalmazó emlékek kimaradnak
        const mems = HM.tiltSzur(memMind, tilt);
        if (memMind.length > mems.length) g.info(`Kihagyva ${memMind.length - mems.length} emlék (${tilt.join(', ')})`);
        let alig = new Set();
        const st = HM.mely() ? await Csepp.allapot(H.tip) : '';
        // sok emlék csak akkor, ha kell (összefoglaló, részletes leírás, „mit tudsz róla”, vagy sok erős találat) – ilyenkor a témákat
        // (klasztereket) veszi elő egészben, a hozzájuk kötődőkkel együtt, és kötegekben dolgozza fel
        const nagy = HM.sokKell(mems, text, { hosszu: Csepp.hosszuKell(text) }), BOVMAX = Csepp.mobil() ? 15 : 100, KLMAX = Csepp.mobil() ? 40 : 400;   // klaszteres (témánkénti) gyűjtésnél nagyobb keret
        const elo = HM.elohiv(); let K = elo === 'tema' || (elo === 'auto' && nagy) ? HM.klaszterekhez(mems, text, { max: KLMAX }) : null;   // előhívás: témák vagy egyes emlékek
        let szuk = false;   // a modell szerint nem kell a sok emlék: csak a legjobb néhány
        if (!HM.mely() && (K?.lista.length || 0) > 12 && HM.bizonytalan(text, K.temak.map(t => t.nev || '')) && Csepp.betoltve(H.tip)) {
          g.lep('Megnézem, kellenek-e ehhez az emlékek…');
          if (!await Csepp.emlekKell(text, K.temak.map(t => t.nev || t), { tip: H.tip })) { K = null; szuk = true; g.kesz('Nem kell hozzá a sok emlék'); }
        }
        if (st === 'kesz' || (st === 'letoltes' && letolthet)) {
          // Mély gondolkodás: legfeljebb 20 emlék ellenőrzése (2–3 alig használttal), a modell válogat
          const B = HM.melyBeall(), N = nagy && !B.kezi ? Math.max(B.atnez, Csepp.mobil() ? 25 : 150) : B.atnez;   // kézzel beállítva: pontosan annyi
          // témákból (klaszterekből) válogat; ha azok kevesebbet adnak, mint amennyit átnézni kell, a legjobb egyéb jelöltekkel tölti fel
          const J0 = HM.melyJeloltek(mems, text, { atnez: N }), J = K?.lista.length ? { lista: (B.kezi ? K.lista.slice(0, N) : K.lista).concat(J0.lista.filter(m => !K.lista.some(x => x.id === m.id))).slice(0, Math.max(N, B.kezi ? 0 : K.lista.length)), alig: J0.alig } : J0; alig = J.alig;
          if (K?.lista.length) g.info(HM.klaszterUzenet(K));
          g.kesz(`Mély gondolkodás: ${J.lista.length} emlék átnézése${alig.size ? ` (${alig.size} alig használt)` : ''}`);
          if (!Csepp.betoltve(H.tip)) g.lep('Felébredek – betöltöm a modellt…');
          g.lep('Kiválogatom, mi tartozik ide…');
          const v = J.lista.length ? await Csepp.emlekSzures(text, J.lista.map(HM.aiSzoveg), { tip: H.tip, prog, g }) : [];
          used = HM.melyVegleg(J, v || [], { min: v === null ? Math.max(B.min, 3) : B.min, max: B.kezi ? Math.max(N, B.min) : K?.lista.length ? KLMAX : nagy ? BOVMAX : Csepp.mobil() ? 4 : 6 });   // legalább B.min emlék (kézzel állítható)
          g.kesz(v === null ? `Nem sikerült válogatni – a legjobb ${used.length} emlék` : used.length ? `${used.length} ide tartozót választottam` : 'Egyik sem tartozik ide');
        } else {
          used = K?.lista.length ? K.lista : HM.valaszhoz(mems, text, { nev: S.me.name, bov: nagy && !szuk, max: BOVMAX, ...(szuk ? { n: 3 } : {}) });
          g.kesz(K?.lista.length ? HM.klaszterUzenet(K) + ` – összesen ${K.lista.length} emlék` : used.length ? `${used.length} ide tartozó emléket találtam${used.length > 6 ? ' – sok kell ehhez, kötegekben dolgozom fel' : ''}` : 'Nem találtam ide tartozó emléket');
        }
        if (used.length > 8) g.info(`…és még ${used.length - 8} emlék`);
        for (const m of used.slice(0, 8)) g.info((m.kozvetlen ? '' : '↳ ') + (m.text.length > 90 ? m.text.slice(0, 88) + '…' : m.text) + (alig.has(m.id) ? ' (alig használt)' : ''));
        // több emlék: előbb egységes következtetés belőlük, a válasz ebből készül
        const st2 = used.length >= 2 ? (st || await Csepp.allapot(H.tip)) : '';
        if (st2 === 'kesz' || (st2 === 'letoltes' && letolthet)) {
          if (!Csepp.betoltve(H.tip)) g.lep('Felébredek – betöltöm a modellt…');
          g.lep('Összegzem, amit tudok…');
          const olv = HM.olvasnivalo(used, text, { teljes: HM.mely() || HM.osszefoglaloE(text) || Csepp.hosszuKell(text), keves: Csepp.mobil() ? 2000 : 5200 });
          if (olv.rovid) g.info(`${olv.rovid} hosszú emlékből a note + az ide illő részek`);
          ossz = await Csepp.emlekFeldolgoz(text, olv.lista, { tip: H.tip, prog, g, tilt, tiltFn: s => HM.tiltottSzoveg(s, tilt), megall: () => this.aiStop?.[ki] });
          if (ossz && tilt.length) ossz = HM.tiltMondatSzur(ossz, tilt).text + `\n(A felhasználó kérésére ezekről ne essen szó: ${tilt.join(', ')}.)`;
          g.kesz(ossz ? 'Összegeztem: „' + (ossz.length > 110 ? ossz.slice(0, 108) + '…' : ossz) + '”' : 'Nincs közös következtetés');
        }
      }
      // a személyiség + hogy ki van még a csetben (így néha megszólítják egymást)
      const tars = ki === 'harmat' ? ' A közösségben ott van az utódod, @Hydra (az okosabb, újabb verziód) és @Neptun is: néha megszólíthatod őket.'
        : ' A közösségben ott van az elődöd, @Harmat (a régi, butább Hydra) és @Neptun is: néha megszólíthatod őket.';
      const szem = String(S.hydraSzem?.csepp || '').trim();
      // témalapok: a közös, hiteles összefoglalók az emlékek MELLÉ (nem helyettük)
      let lapBl = '';
      if (lapP) try { const L = HM.lapBlokk(await lapP, text, Csepp.lapKeret(HM.osszefoglaloE(text)));
        if (L.blokk) { const sz = HM.tiltMondatSzur(L.blokk); lapBl = sz.text; g.info(`Témalap: ${L.nevek.join(', ')}${sz.db ? ` (${sz.db} mondat kihagyva)` : ''}`); } } catch (e) { console.warn('témalap:', e); }
      // 👥 adatlapok: ki kicsoda
      let adl = { blokk: '', nevek: [], kozvetlen: 0 };
      if (lapP) try { const l = await Promise.race([ADL.kerdeshez(FB, db, text, used), new Promise(r => setTimeout(() => r([]), 4000))]);
        adl = ADL.blokk(l.filter(x => !tilt.length || !HM.tiltottSzoveg([x.nev, ...(x.nevek || [])].join(', '), tilt)), text, used, Csepp.mobil() ? 1000 : 2500);
        if (tilt.length) adl.blokk = HM.tiltMondatSzur(adl.blokk, tilt).text; if (adl.blokk) g.info(`Adatlap: ${adl.nevek.join(', ')}`); } catch (e) { console.warn('adatlapok:', e); }
      const kitL0 = kellE ? HM.lefedettseg(S.hydraMem || [], text) : null, kitL = (lapBl || ossz || adl.kozvetlen) && kitL0?.szint !== 'kert' ? null : kitL0, kitU = HM.kitalalUtasitas(kitL, Csepp.kepzeletSzo()); if (kitU) g.info(HM.kitalalLepes(kitL, Csepp.KEPZ_SZINT[Csepp.kepzelet()]?.nev));   // kevés emlék / kért spekulálás: kitalálhat
      const system = (ki === 'harmat' ? HARMAT_PROMPT : szem ? szem + ' ' + Csepp.HOSSZ_SZABALY : Csepp.HYDRA_PROMPT) + tars + ' ' + HM.tudat((S.hydraMem || []).length) + (tilt.length ? ` A felhasználó kérésére ezekről SEMMIT ne írj, a nevüket se említsd, akkor sem, ha az előzményben szerepelnek: ${tilt.join(', ')}.` : '') + adl.blokk + lapBl
        + kitU;
      const stop = () => !!this.aiStop?.[ki];
      let out = stop() ? '' : (tav ? tav.text : await Csepp.csetValasz(hist, { tip: H.tip, letolthet, prog, gond: g, system, nev: A.name, emlekek: used.map(HM.aiSzoveg), osszegzes: ossz, megall: stop, szunet: () => !!this.aiSzunet?.[ki], varj: () => this.aiSzunet?.[ki]?.p, kitalal: kitU ? (kitL.szint === 'kert' ? 'kert' : true) : false })).slice(0, 20000);
      await this.aiSzunet?.[ki]?.p;   // szünet közben nem küldi el
      { const ti = HM.ismetlesVag(out); if (ti && ti.length < out.length) out = ti; }   // beragadt ismétlés ki
      { const sz = HM.tiltMondatSzur(out); if (sz.db) { out = sz.text || 'Erről a kérésedre nem beszélek.'; g.info(`Kihagytam ${sz.db} mondatot (Pontosítás)`); } }
      // ⏹ megállítva: ami megíródott, elküldjük (emlék és további megszólítás nélkül); ha semmi, nem posztolunk
      if (stop()) { if (out) await postTo(kind, cid, { uid: uid(), text: out, bot: ki, replyTo: { id: qid, uid: uid(), text: text.slice(0, 140) }, gond: g.ment(), createdAt: FB.serverTimestamp() }, conv); else g.kesz('Megállítva'); this.aiBusy[ki] = false; this.gondVege(ki, 1500); return; }
      if (!out) { this.gondVege(ki, 0); }
      if (!out) { this.aiBusy[ki] = false; if (depth) return; if (await confirmBox(`${A.name} most nem tudott válaszolni.`, 'Újraküldés', false, 'Mégse')) return await this.hydra(qid, text, letolthet, depth, ki, kerdo); return; }
      if (out) { const id = await postTo(kind, cid, { uid: uid(), text: out, bot: ki, replyTo: { id: qid, uid: uid(), text: text.slice(0, 140) }, ...(used.length ? { mem: used.slice(0, 8).map(m => m.id) } : {}), gond: g.ment(), createdAt: FB.serverTimestamp() }, conv);
        HM.hasznalt(used.map(m => m.id));
        // a Harmat nem alkot emléket; önálló mérlegelés csak érdemi (kijelentő) üzenetnél, a „jegyezd meg” mindig
        if (!depth && ki !== 'harmat' && !(HM.osszefoglaloE(text) && !HM.kertEmlek(text)) && (HM.kertEmlek(text) || (ki === 'hydra' && HM.fuggoVan('c:' + cid + ':' + uid())) || (!kitU && (HM.erdemes(text) || HM.ujTema(S.hydraMem || [], text))))) this.emlekFormal(id, text, out, cid, used.map(m => m.id), g, ki === 'hydra' ? { kind, conv } : {}).finally(() => this.gondVege(ki));
        else this.gondVege(ki);
        // egymást is megszólíthatják (Hydra ↔ Harmat, és Neptun, ha ébren van) – legfeljebb 3 kör
        if (depth < 3 && this.id === cid) {
          const masik = ki === 'harmat' ? 'hydra' : 'harmat';
          if (HELYI[masik].re.test(out) || Math.random() < .15) setTimeout(() => this.hydra(id, out, false, depth + 1, masik, A.name), 1500);
          else if (ultraOn() && (NEPTUN_RE.test(out) || Math.random() < .2)) setTimeout(() => this.neptun(id, out, depth + 1, A.name), 1500);
        } }
    } catch (e) { toast(errText(e), true); this.gondVege(ki, 0); }
    finally { this.aiBusy[ki] = false; }
  }
  /* a gondolatmenet-sáv a csevegő alján (csak a kérdezőnek): a futó lépés + az eddigiek */
  gondRajz() {
    const el = this.box?.isConnected && $('#hyAll'); if (!el) return;
    const l = Object.entries(this.gondok || {}).filter(([, g]) => g);
    el.hidden = !l.length;
    el.innerHTML = l.map(([k, g]) => { const a = AIS.find(x => x.id === k) || HYDRA, cur = g.aktiv || g.lista[g.lista.length - 1];
      return `<div class="hyg"><div class="hyh"><span class="hyd${g.fut ? ' fut' : ''}" style="--rc:${a.color}"></span><b style="color:${a.color}">${a.name}</b><span class="${g.fut ? 'shim' : ''}">${esc(Csepp.lepSzoveg(cur))}</span>${g.fut && k !== 'neptun' && this.aiBusy?.[k] ? `<span class="hygomb">${this.aiSzunet?.[k] ? `<button class="hystop foly" data-foly="${k}" title="Folytatás">▶</button>` : ''}<button class="hystop" data-stop="${k}" title="Megállítás">⏹</button></span>` : ''}</div>`
        + `<ol>${g.lista.filter(x => x !== cur).slice(-7).map(x => `<li class="${x.a}">${esc(x.txt)}</li>`).join('')}</ol></div>`; }).join('');
  }
  gondVege(k, var_ = 5000) { setTimeout(() => { if (var_ && this.gondok?.[k]?.fut) return; this.gondok = { ...this.gondok, [k]: null }; this.gondRajz(); }, var_); }
  /* @Neptun: kérés a vezérlőpultnak (aiq); a választ ez a böngésző küldi el a szobába. Ha a gép nincs bekapcsolva, nem kérdez. */
  async neptun(qid, text, depth = 0, nev = null) {
    if (S.guest || this.npBusy) return;
    if (!ultraOn()) { if (!depth && await confirmBox('Neptun most nem elérhető – Zero gépe ki van kapcsolva.', 'Újraküldés', false, 'Mégse')) return this.neptun(qid, text, depth, nev); return; }
    this.npBusy = true; const cid = this.id, kind = this.kind, conv = this.conv;
    const g = new Csepp.Gondolat(() => this.gondRajz()); this.gondok = { ...this.gondok, neptun: g }; const t0 = performance.now();
    try {
      g.lep('Elküldöm a kérdést Neptunnak (Zero gépére)…');
      const ctx = this.msgs.filter(m => m.text && !m.poll && m.id !== qid).slice(-6).map(m => ({ n: (aiOf(m)?.name || U(m.uid).name).slice(0, 40), t: m.text.slice(0, 600) }));
      const rn = kind === 'chan' ? (this.chan?.name || '') : (this.conv?.name || 'privát beszélgetés');
      const ref = await FB.addDoc(FB.collection(db, 'aiq'), { uid: uid(), ai: 'neptun', kind, room: cid, rn: String(rn).slice(0, 60), nev: (nev || S.me.name).slice(0, 40), q: text.slice(0, 2000), qid, ctx, ...(HM.tiltLista().length ? { tilt: HM.tiltLista().slice(0, 20).map(x => String(x).slice(0, 60)) } : {}), depth, st: 'var', at: FB.serverTimestamp(), posted: false });
      g.lep('Neptun emlékeket keres és gondolkodik…');
      const d = await new Promise(res => { const t = setTimeout(() => { off(); res(null); }, 6 * 60e3), off = FB.onSnapshot(ref, s => { const x = s.data(); if (x && x.st !== 'var') { clearTimeout(t); off(); res(x); } }, () => { clearTimeout(t); off(); res(null); }); });
      if (d?.st === 'kesz' && d.answer) g.kesz(`Neptun válaszolt (${Csepp.mp(performance.now() - t0)})`); else g.kesz('Neptun nem tudott válaszolni');
      this.gondVege('neptun', d?.answer ? 3000 : 0);
      if (!d || d.st !== 'kesz' || !d.answer) { FB.deleteDoc(ref).catch(() => {}); if (!depth) { this.npBusy = false; if (await confirmBox(d?.st === 'lejart' ? 'Neptun nem ért rá válaszolni.' : 'Neptun most nem tudott válaszolni.', 'Újraküldés', false, 'Mégse')) return await this.neptun(qid, text, depth, nev); } return; }
      await this.neptunPost(ref.id, d, kind, cid, conv);
    } catch (e) { toast(errText(e), true); this.gondVege('neptun', 0); }
    finally { this.npBusy = false; }
  }
  async neptunPost(aiqId, d, kind, cid, conv) {
    // ha Neptun megszólítja a Hydrát / a Harmatot, egy válaszol (ha mindkettőt: véletlenül az egyik; ha egyiket sem: néha a Hydra) – legfeljebb 3 kör
    const depth = d.depth || 0, h = HYDRA_RE.test(d.answer), r = HARMAT_RE.test(d.answer);
    const nk = depth >= 3 ? null : h && r ? (Math.random() < .5 ? 'hydra' : 'harmat') : r ? 'harmat' : h ? 'hydra' : Math.random() < .3 ? 'hydra' : null;
    const id = await postTo(kind, cid, { uid: uid(), text: d.answer, bot: 'neptun', aiq: aiqId, replyTo: { id: d.qid, uid: uid(), text: String(d.q).slice(0, 140) }, ...(nk ? { nk, nd: depth } : {}), createdAt: FB.serverTimestamp() }, conv);
    if (nk && this.id === cid) setTimeout(() => this.aiAtvesz(id, d.answer, nk, depth), 1200);
    FB.updateDoc(FB.doc(db, 'aiq', aiqId), { posted: true }).catch(() => {});
  }
  /* Neptun megszólított egy helyi AI-t (nk): pontosan egy kliens vállalja (aiclaim/{üzenet}: aki elsőként létrehozza), és az futtatja a választ */
  async aiAtvesz(id, text, ki, depth) {
    try { await FB.setDoc(FB.doc(db, 'aiclaim', id), { uid: uid(), ki, at: FB.serverTimestamp() }); } catch (_) { return; }   // már más vállalta
    this.hydra(id, text, false, depth + 1, ki, 'Neptun');
  }
  /* a többi kliens: ha a kérdező böngészője nem vállalta el (pl. elment a szobából), egy ide figyelő, letöltött modellel rendelkező kliens átveszi */
  neptunFigyel(s) {
    if (S.guest) return;
    this.nfKesz = this.nfKesz || new Set();
    for (const c of s.docChanges()) {
      if (c.type !== 'added') continue;
      const m = { id: c.doc.id, ...c.doc.data() }, t = m.createdAt?.toMillis?.() || 0;
      if (m.bot !== 'neptun' || !HELYI[m.nk] || m.uid === uid() || !t || Date.now() - t > 120e3 || this.nfKesz.has(m.id)) continue;
      this.nfKesz.add(m.id); const cid = this.id;
      setTimeout(async () => {
        if (this.id !== cid || document.hidden || this.aiBusy?.[m.nk]) return;
        if (this.msgs.some(x => x.bot === m.nk && x.replyTo?.id === m.id)) return;   // már válaszolt valaki
        if (await Csepp.allapot(HELYI[m.nk].tip) !== 'kesz') return;                 // csak letöltött modellel (kérdezés nélkül)
        this.aiAtvesz(m.id, m.text, m.nk, m.nd || 0);
      }, 8000 + Math.random() * 6000);
    }
  }
  async sendSticker(id) {
    if (!Stk.sticker(id)) return;
    const data = { uid: uid(), text: '', sticker: id, createdAt: FB.serverTimestamp() };
    if (this.reply) { data.replyTo = { id: this.reply.id, uid: this.reply.uid, text: (this.reply.text || '').slice(0, 140) }; this.reply = null; this.renderComposer(); }
    try { await postTo(this.kind, this.id, data, this.conv); } catch (e) { toast(errText(e), true); }
  }
  /* olvasottság: csatornánként legfeljebb 2 percenként 1 írás – élénk csetben különben minden új üzenet minden nézőnél írást jelentett */
  markRead() {
    if (document.hidden || !this.atBottom()) return;
    const mk = this.kind + ':' + this.id, el = Date.now() - (MARK_AT.get(mk) || 0);
    if (el < MARK_MS) {   // helyben olvasottnak látszik, a szerverre a 2 perc végén (vagy a szoba elhagyásakor) megy fel
      const c = this.kind === 'chan' ? S.channels.find(x => x.id === this.id) : this.conv, most = FB.Timestamp.now();
      const uj = this.kind === 'chan' ? c?.lastMessageAt && ms(c.lastMessageAt) > ms(S.reads.ch?.[c.id]) : c?.lastMessage && ms(c.updatedAt) > ms(c.reads?.[uid()]);
      if (!uj) return;
      if (this.kind === 'chan') S.reads.ch = { ...(S.reads.ch || {}), [c.id]: most }; else c.reads = { ...(c.reads || {}), [uid()]: most };
      this.markPend = mk; if (!this.markT) this.markT = setTimeout(() => this.markFlush(), MARK_MS - el + 500);
      return; }
    if (this.kind === 'chan') {
      const c = S.channels.find(x => x.id === this.id);
      if (c?.lastMessageAt && ms(c.lastMessageAt) > ms(S.reads.ch?.[c.id]) && !this.marking) {
        this.marking = true; MARK_AT.set(mk, Date.now());
        FB.setDoc(FB.doc(db, 'users', uid(), 'private', 'reads'), { ch: { [c.id]: FB.serverTimestamp() } }, { merge: true }).catch(() => {}).finally(() => this.marking = false);
      }
    } else {
      const c = this.conv;
      if (c && c.lastMessage && ms(c.updatedAt) > ms(c.reads?.[uid()]) && !this.marking) {
        this.marking = true; MARK_AT.set(mk, Date.now());
        FB.updateDoc(FB.doc(db, 'conversations', c.id), new FB.FieldPath('reads', uid()), FB.serverTimestamp()).catch(() => {}).finally(() => this.marking = false);
      }
    }
  }
  markFlush() {
    clearTimeout(this.markT); this.markT = 0; const mk = this.markPend; if (!mk) return; this.markPend = null; MARK_AT.set(mk, Date.now());
    const [k, ...r] = mk.split(':'), id = r.join(':');
    if (k === 'chan') FB.setDoc(FB.doc(db, 'users', uid(), 'private', 'reads'), { ch: { [id]: FB.serverTimestamp() } }, { merge: true }).catch(() => {});
    else FB.updateDoc(FB.doc(db, 'conversations', id), new FB.FieldPath('reads', uid()), FB.serverTimestamp()).catch(() => {});
  }
  destroy() { this.markFlush(); this.unsub && this.unsub(); this.mp?.remove(); this.ro?.disconnect(); }
}

/* üzenet küldése egy csatornára / beszélgetésbe (a filmmegosztás is ezt használja) */
async function postTo(kind, id, data, conv) {
  try { return await postTo1(kind, id, data, conv); }
  catch (e) {
    // AI-válasz: ha a szerveren még régebbi szabályok vannak (nem ismerik az új mezőket / a hosszabb szöveget), a lényeggel újrapróbálja
    if (!data.bot || e?.code !== 'permission-denied') throw e;
    console.warn('AI-válasz: a szabályok elutasították a kiegészítő mezőket – újra a lényeggel. Tedd közzé a legújabb firestore.rules-t!', e);
    const { uid: u, text, bot, aiq, replyTo, createdAt } = data;
    return await postTo1(kind, id, { uid: u, text: String(text).slice(0, 4000), bot, ...(aiq ? { aiq } : {}), replyTo, createdAt }, conv);
  }
}
async function postTo1(kind, id, data, conv) {
  const b = FB.writeBatch(db);
  const ref = FB.doc(FB.collection(db, kind === 'chan' ? 'channels' : 'conversations', id, 'messages'));
  b.set(ref, data);
  const preview = data.sticker ? 'Matricát küldött' : data.text ? data.text.slice(0, 120) : data.track ? '🎵 megosztott egy zenét' : '🎬 megosztott egy filmet';
  if (kind === 'chan') b.update(FB.doc(db, 'channels', id), { lastMessageAt: FB.serverTimestamp() });
  else {
    const upd = { lastMessage: { text: preview, uid: uid(), at: FB.serverTimestamp() }, updatedAt: FB.serverTimestamp() };
    upd['reads.' + uid()] = FB.serverTimestamp();
    b.update(FB.doc(db, 'conversations', id), upd);
  }
  await b.commit();
  if (kind === 'chan') FB.setDoc(FB.doc(db, 'users', uid(), 'private', 'reads'), { ch: { [id]: FB.serverTimestamp() } }, { merge: true }).catch(() => {});
  return ref.id;
}

/* ===================== FILM MEGOSZTÁSA ===================== */
const convWritable = c => c.type !== 'dm' || Friends.isFriend(c.members.find(m => m !== uid()));
function shareFilm(filmId, chat, trackId) {
  const music = !!trackId, items = music ? S.music.filter(t => t.visible !== false) : S.videos.filter(v => v.visible !== false);
  if (!items.length) return toast(music ? 'Még nincs zene feltöltve.' : 'Még nincs film a tárban.', true);
  const fixed = music ? (trackId !== '*' ? trackId : null) : filmId;
  const canChan = c => c.type !== 'announce' || can('announce');
  const el = modal({ title: music ? 'Zene megosztása' : 'Film megosztása', body: `
    ${fixed ? '' : `<div class="field"><label>${music ? 'Melyik szám?' : 'Melyik film?'}</label><div class="pick">${items.map((v, i) => `<label><input type="radio" name="f" value="${esc(v.id)}" ${i === 0 ? 'checked' : ''}>${music
      ? `<span class="pc" style="width:40px;height:40px;${v.cover ? `background-image:url('${esc(v.cover)}')` : ''}"></span><span>${esc(v.title)} <span class="hint">· ${esc(v.artist || 'HGWS')}</span></span>`
      : `<span class="fthumb" style="width:72px">${v.poster ? `<img src="${esc(v.poster)}" alt="">` : ''}</span><span>${esc(v.title)}</span>`}</label>`).join('')}</div></div>`}
    ${chat ? '' : `<div class="field"><label>Hova küldjük?</label><div class="pick">
      ${S.channels.filter(canChan).length ? '<div class="grp">CSATORNÁK</div>' : ''}${S.channels.filter(canChan).map(c => `<label><input type="radio" name="t" value="chan:${esc(c.id)}"><span class="hash" style="width:30px;text-align:center">#</span><span>${esc(c.name)}</span></label>`).join('')}
      ${S.convs.filter(convWritable).length ? '<div class="grp">BESZÉLGETÉSEK</div>' : ''}${S.convs.filter(convWritable).map(c => `<label><input type="radio" name="t" value="conv:${esc(c.id)}">${convAv(c, 30)}<span>${esc(convName(c))}</span></label>`).join('')}
    </div></div>`}
    <div class="field"><label>Üzenet <em>(nem kötelező)</em></label><input class="inp" name="m" maxlength="500" placeholder="${music ? 'Ezt hallgasd meg! 🎧' : 'Ezt nézd meg! 🍿'}"></div>`,
    foot: `<button class="btn plain" data-x>Mégse</button><button class="btn goldb" data-ok>Küldés</button>` });
  el.querySelector('[data-ok]').onclick = async () => {
    const f = fixed || el.querySelector('[name=f]:checked')?.value;
    const msg = el.querySelector('[name=m]').value.trim();
    if (!f) return toast('Válassz egyet.', true);
    if (chat) { el.close(); return music ? chat.send(null, msg, f) : chat.send(f, msg); }
    const t = el.querySelector('[name=t]:checked')?.value; if (!t) return toast('Válaszd ki, hova küldjük.', true);
    const [kind, id] = t.split(':');
    const data = { uid: uid(), text: msg, createdAt: FB.serverTimestamp() }; data[music ? 'track' : 'film'] = f;
    try {
      await postTo(kind, id, data, S.convs.find(c => c.id === id));
      $$('.modal').forEach(m => m.close ? m.close() : m.remove());
      toast('Elküldve ✓'); location.hash = kind === 'chan' ? '#/c/' + id : '#/dm/' + id;
    } catch (e) { toast(errText(e), true); }
  };
}

/* az admin modul ezeken keresztül éri el az állapotot */
Admin.init({ renameGuest: (u, n) => Browse.modRenameGuest(u, n), mergeGuest: (g, u) => Browse.mergeGuest(g, u), S, uid, isAdmin, isMod, can, isOwner, myRank, rankOfUser, roleKey, roleBadge, U, setTitle, renderSide, route, tagPills, userTags });
Ideas.init({ S, uid, can, isOwner, U, roleBadge, tagPills });
Notif.init({ S, uid, U });
Friends.init({ S, uid, U, roleBadge, setTitle, changed: () => soon('friends', friendsChanged) });
Profile.init({ S, uid, friendBtn: id => `<span id="pFr" data-id="${esc(id)}">${Friends.actionHtml(id, 'pbtn')}</span>`, can, isOwner, U, roleBadge, tagPills, userTags, roleKey, rankOfUser, myRank, openDm: id => location.hash = '#/u/' + id });
Party.init({ S, uid, can, U, roleBadge });
Premier.init({ S, uid, can, U, changed: () => videosChanged() });
Bo.init({ S, uid, can, isOwner, U });
Browse.init({ S, uid, isAdmin, isMod, can, isOwner, U, shareFilm, renderOwnerBar, convUnread, guestPrompt, guestLeave, tagPills });
setInterval(() => S.users.size && renderOnline(), 60e3);

/* bal menü: „Továbbiak” csoport (Unlisted, Kapcsolat, Ötletek, Saját lista) – nyitva marad, ha ott vagyunk vagy a felhasználó kinyitotta */
function navTovabb(nyit) {
  const b = $('#navTovabb'), t = $('#navTov'); if (!b || !t) return;
  const all = v => { t.hidden = !v; b.setAttribute('aria-expanded', String(v)); b.classList.toggle('nyitva', v); };
  if (nyit === true) return all(true);
  let ment = false; try { ment = localStorage.getItem('hgws_nav_tov') === '1'; } catch (_) {}
  all(ment || !!t.querySelector('.on'));
  b.onclick = () => { const v = t.hidden; all(v); try { localStorage.setItem('hgws_nav_tov', v ? '1' : '0'); } catch (_) {} };
}
