// HGWS Fájlküldő – közvetlen fájlátvitel két böngésző között (WebRTC adatcsatorna).
// A fájl SOHA nem megy át a Firebase-en: a Firestore csak a bemutatkozást (SDP, ICE) és az elfogadást tárolja,
// a transfers/{id} dokumentumban és a transfers/{id}/ice alkollekcióban. Szabályok: firestore.rules („Fájlküldő” szakasz).
//
// Adatcsatorna-protokoll (rendezett, megbízható; vezérlés JSON-szövegként, adat ArrayBuffer-ként):
//   küldő → fogadó   {t:'meta', files:[{n,s,t,h}], enc:{salt,it,chk}|null}   rögtön a csatorna megnyílása után
//                    {t:'start'} · {t:'f',i} · <64 KB-os darabok> · {t:'e',i} · … · {t:'end'}
//   fogadó → küldő   {t:'a', b}   (lemezre írt bájtok – folyamatjelző és ablakos visszafogás)
//                    {t:'r', i, ok}   (fájlonkénti SHA-256 ellenőrzés)   ·   {t:'fin'}
//   bármelyik        {t:'x'}   (megszakítás)
import { Sha256 } from './sha256.js?v=202612021604';
import { qrSvg } from './qr.js?v=202612021604';
import { STUN, TURN } from './config.js?v=202612021604';

const CHUNK = 64 * 1024, LOW = 1 << 20, HIGH = 4 << 20, WINDOW = 16 << 20, ACK_EVERY = 1 << 20;
const TTL = 15 * 60e3, BLOB_LIMIT = 2 * 1024 ** 3, MAX_FILES = 100, CONNECT_MS = 25e3, PBKDF2_IT = 310000;
const EMOJI = Array.from('🐶🐱🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🦆🦉🐴🦄🐝🦋🐌🐞🐢🐙🦀🐬🐳🦈🌵🌲🌻🌹🍄🌙⭐🔥💧🌈⛄🍎🍌🍇🍓🍒🍍🥕🌽🍕🍩🍪🎂⚽🏀🎸🎈🎁🔑⚓🚀🚲⏰💡📚🎩');
const Q = new URLSearchParams(location.search), LOCAL = Q.has('local') && ['localhost', '127.0.0.1'].includes(location.hostname);
const HAS_FS = typeof window.showDirectoryPicker === 'function';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc8 = new TextEncoder();

/* ---------- segédek ---------- */
export function cleanName(n) {
  n = String(n ?? '').normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/g, '')   // vezérlő- és irányváltó karakterek
    .replace(/[\\/:*?"<>|]/g, '_')                                                                  // útvonal- és tiltott jelek
    .replace(/^[\s.]+|[\s.]+$/g, '');                                                               // „..”, rejtett/záró pont, szóköz
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) n = '_' + n;
  if (!n) n = 'fajl';
  if (n.length > 120) { const m = n.match(/(\.[^.]{1,15})$/), ext = m ? m[1] : ''; n = n.slice(0, 120 - ext.length).replace(/[\s.]+$/, '') + ext; }
  return n;
}
const size = b => b < 1024 ? b + ' B' : b < 1024 ** 2 ? (b / 1024).toFixed(1) + ' KB' : b < 1024 ** 3 ? (b / 1024 ** 2).toFixed(1) + ' MB' : (b / 1024 ** 3).toFixed(2) + ' GB';
const dur = s => { if (!isFinite(s) || s < 0) return '–'; s = Math.ceil(s); return s < 60 ? s + ' mp' : s < 3600 ? Math.floor(s / 60) + ' p ' + String(s % 60).padStart(2, '0') + ' mp' : Math.floor(s / 3600) + ' ó ' + Math.floor(s % 3600 / 60) + ' p'; };
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const newId = () => { const b = crypto.getRandomValues(new Uint8Array(24)); return b64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const idFrom = s => { s = String(s || '').trim(); const m = s.match(/([A-Za-z0-9_-]{32})\s*$/); return m ? m[1] : ''; };
const shareLink = id => location.origin + '/#/eszkozok/fajlkuldo/' + id;
const fpOf = sdp => { const m = String(sdp || '').match(/a=fingerprint:(\S+) (\S+)/i); return m ? m[1].toLowerCase() + ' ' + m[2].toUpperCase() : ''; };
async function verifyCode(a, b) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc8.encode([fpOf(a), fpOf(b)].sort().join('|'))));
  const num = ((h[0] << 24 | h[1] << 16 | h[2] << 8 | h[3]) >>> 0) % 1e6, s = String(num).padStart(6, '0');
  return { num: s.slice(0, 3) + ' ' + s.slice(3), emo: [h[4], h[5], h[6], h[7]].map(x => EMOJI[x % EMOJI.length]).join(' ') };
}
async function deriveKey(pw, salt, it = PBKDF2_IT) {
  const base = await crypto.subtle.importKey('raw', enc8.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key, data, aad) { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc8.encode(aad) }, key, data)); const o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); return o.buffer; }
async function open(key, buf, aad) { const u = new Uint8Array(buf); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: enc8.encode(aad) }, key, u.subarray(12)); }
async function hashFile(f, onp) { const h = new Sha256(); let off = 0; while (off < f.size) { const b = await f.slice(off, off + 4 * 1024 * 1024).arrayBuffer(); h.update(b); off += b.byteLength; onp(off); } return h.hex(); }

/* ---------- bemutatkozás: Firestore, illetve teszthez egy gépen belül (BroadcastChannel) ---------- */
function fireSig(FB, db) {
  const D = id => FB.doc(db, 'transfers', id), I = id => FB.collection(db, 'transfers', id, 'ice');
  return {
    create: (id, d) => FB.setDoc(D(id), { ...d, createdAt: FB.serverTimestamp() }),
    watch: (id, cb, err) => FB.onSnapshot(D(id), s => { if (!s.exists()) return cb(null); const d = s.data({ serverTimestamps: 'estimate' }); cb({ ...d, createdAt: d.createdAt?.toMillis?.() || Date.now() }); }, err),
    update: (id, p) => FB.updateDoc(D(id), p),
    join: (id, uid, name) => FB.updateDoc(D(id), { receiver: uid, receiverName: name }),
    addIce: (id, from, c) => FB.addDoc(I(id), { from, c, at: FB.serverTimestamp() }),
    listenIce: (id, from, cb) => FB.onSnapshot(FB.query(I(id), FB.where('from', '==', from)), s => s.docChanges().forEach(ch => { if (ch.type === 'added') cb(ch.doc.data().c); }), () => {}),
    async destroy(id) { try { const s = await FB.getDocs(I(id)); await Promise.all(s.docs.map(d => FB.deleteDoc(d.ref))); } catch (_) {} try { await FB.deleteDoc(D(id)); } catch (_) {} }
  };
}
function localSig() {
  const bc = new BroadcastChannel('hgws-fajlkuldo'), subs = new Set(), K = id => 'fk_' + id, get = id => JSON.parse(localStorage.getItem(K(id)) || 'null');
  const put = (id, d) => { d ? localStorage.setItem(K(id), JSON.stringify(d)) : localStorage.removeItem(K(id)); bc.postMessage({ id }); subs.forEach(f => f({ id })); };
  bc.onmessage = e => subs.forEach(f => f(e.data));
  const later = f => setTimeout(f, 30);
  return {
    async create(id, d) { put(id, { ...d, createdAt: Date.now(), ice: [] }); },
    watch(id, cb) { const f = m => { if (m.id === id && !m.ice) later(() => cb(get(id))); }; subs.add(f); later(() => cb(get(id))); return () => subs.delete(f); },
    async update(id, p) { const d = get(id); if (!d || d.state !== 'open' || Date.now() > d.createdAt + TTL) throw new Error('permission-denied'); put(id, { ...d, ...p }); },
    async join(id, uid, name) { const d = get(id); if (!d || d.receiver || d.sender === uid || d.state !== 'open' || Date.now() > d.createdAt + TTL) throw new Error('permission-denied'); put(id, { ...d, receiver: uid, receiverName: name }); },
    async addIce(id, from, c) { const d = get(id); if (!d) return; d.ice.push({ from, c }); localStorage.setItem(K(id), JSON.stringify(d)); bc.postMessage({ id, ice: { from, c } }); },
    listenIce(id, from, cb) { (get(id)?.ice || []).filter(x => x.from === from).forEach(x => cb(x.c)); const f = m => { if (m.id === id && m.ice && m.ice.from === from) cb(m.ice.c); }; subs.add(f); return () => subs.delete(f); },
    async destroy(id) { put(id, null); }
  };
}

/* ---------- állapot ---------- */
let me = null, sig = null, files = [], room = null;
const view = id => { for (const s of document.querySelectorAll('[data-v]')) s.hidden = !s.dataset.v.split(' ').includes(id); };
const status = (t, k = '') => { const el = $('#status'); el.textContent = t || ''; el.className = 'status ' + k; };

async function boot() {
  $('#hideIp').disabled = $('#rHideIp').disabled = !TURN.length;
  if (!TURN.length) for (const el of document.querySelectorAll('.ipopt')) el.classList.add('off');
  if (LOCAL) { me = { uid: Q.get('uid') || 'u' + Math.random().toString(36).slice(2, 8), name: Q.get('name') || 'Teszt' }; sig = localSig(); return route(); }
  let core = null;
  try { core = await import('../../js/core.js?v=202612021604'); } catch (e) { console.warn(e); }
  if (!core || core.notConfigured || !core.auth) { view('login'); return; }
  core.FB.onAuthStateChanged(core.auth, async u => {
    if (!u || u.isAnonymous) { me = null; if (!room) view('login'); return; }
    if (me && me.uid === u.uid) return;
    me = { uid: u.uid, name: u.displayName || 'Tag' };
    try { const s = await core.FB.getDoc(core.FB.doc(core.db, 'users', u.uid)); if (s.exists() && s.data().name) me.name = s.data().name; } catch (_) {}
    sig = fireSig(core.FB, core.db); route();
  });
}
function route() {
  const id = idFrom(location.hash.slice(1));
  if (id) { $('#joinBox').hidden = false; view('join'); $('#joinBtn').dataset.id = id; }
  else { view('send'); tab('send'); }
}
addEventListener('hashchange', () => { if (!room && me) route(); });
function tab(t) { for (const b of document.querySelectorAll('.tabs button')) b.classList.toggle('on', b.dataset.t === t); view(t === 'send' ? 'send' : 'recv'); }
for (const b of document.querySelectorAll('.tabs button')) b.onclick = () => tab(b.dataset.t);
$('#openBtn').onclick = () => { const id = idFrom($('#openIn').value); if (!id) { $('#openErr').textContent = 'Ez nem egy fájlküldő link vagy kód.'; return; } $('#openErr').textContent = ''; location.hash = id; };

/* ---------- küldő: fájlok kiválasztása ---------- */
function showPicked() {
  const tot = files.reduce((a, f) => a + f.size, 0);
  $('#picked').innerHTML = files.map((f, i) => `<li><span class="fn">${esc(f.name)}</span><span class="fs">${size(f.size)}</span><button class="x" data-i="${i}" aria-label="Eltávolítás">×</button></li>`).join('');
  $('#pickSum').textContent = files.length ? `${files.length} fájl · ${size(tot)}` : '';
  $('#createBtn').disabled = !files.length;
}
function addFiles(list) { for (const f of list) if (files.length < MAX_FILES && !files.some(g => g.name === f.name && g.size === f.size && g.lastModified === f.lastModified)) files.push(f); showPicked(); }
$('#fileIn').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
$('#picked').onclick = e => { const b = e.target.closest('.x'); if (b) { files.splice(+b.dataset.i, 1); showPicked(); } };
const dz = $('#drop');
dz.ondragover = e => { e.preventDefault(); dz.classList.add('on'); };
dz.ondragleave = () => dz.classList.remove('on');
dz.ondrop = e => { e.preventDefault(); dz.classList.remove('on'); addFiles(e.dataTransfer.files); };

$('#createBtn').onclick = async () => {
  if (!files.length || !sig) return;
  const pw = $('#pw').value, hide = $('#hideIp').checked && TURN.length > 0;
  $('#createBtn').disabled = true; $('#pickErr').textContent = '';
  try {
    const tot = files.reduce((a, f) => a + f.size, 0); let done = 0; const meta = [];
    for (const f of files) { const base = done; const h = await hashFile(f, b => { $('#hashP').textContent = `Ellenőrzőösszeg: ${Math.floor((base + b) / Math.max(1, tot) * 100)}%`; }); done += f.size; meta.push({ n: f.name, s: f.size, t: f.type || '', h }); }
    $('#hashP').textContent = '';
    let encInfo = null, key = null;
    if (pw) { const salt = crypto.getRandomValues(new Uint8Array(16)); key = await deriveKey(pw, salt); encInfo = { salt: b64(salt), it: PBKDF2_IT, chk: b64(await seal(key, enc8.encode('HGWS-FK'), 'chk')) }; }
    const id = newId();
    await sig.create(id, { sender: me.uid, senderName: me.name, receiver: null, receiverName: null, files: meta.map(({ n, s, t }) => ({ n, s, t })), total: tot, enc: !!pw,
      state: 'open', rAccept: false, sAccept: false });
    startRoom({ id, role: 's', meta, key, encInfo, hide, src: files.slice() });
  } catch (e) { console.error(e); $('#pickErr').textContent = 'Nem sikerült létrehozni az átvitelt. Próbáld újra.'; $('#createBtn').disabled = false; $('#hashP').textContent = ''; }
};

/* ---------- fogadó: csatlakozás ---------- */
$('#joinBtn').onclick = async () => {
  const id = $('#joinBtn').dataset.id; if (!id || !sig) return;
  $('#joinBtn').disabled = true; $('#joinErr').textContent = '';
  try { await sig.join(id, me.uid, me.name); startRoom({ id, role: 'r', hide: $('#rHideIp').checked && TURN.length > 0 }); }
  catch (e) { console.warn(e); $('#joinErr').textContent = 'Ehhez az átvitelhez már csatlakozott valaki, lejárt, vagy a link érvénytelen.'; $('#joinBtn').disabled = false; }
};

/* ---------- közös szoba: kapcsolat, elfogadás, átvitel ---------- */
function startRoom(o) {
  room = { ...o, doc: null, pc: null, dc: null, code: null, unsub: [], iceQ: [], timers: [], ended: false, peerMeta: null, accepted: false, approved: false,
    sent: 0, acked: 0, got: 0, total: 0, waiter: null, results: [], saved: [], sink: null, spd: { t: 0, b: 0, v: 0 } };
  view('room'); $('#room').className = 'card room ' + (o.role === 's' ? 'is-s' : 'is-r');
  $('#peerLbl').textContent = o.role === 's' ? 'Fogadó' : 'Küldő';
  if (o.role === 's') { const link = shareLink(o.id); $('#link').value = link; $('#qr').innerHTML = qrSvg(link); $('#share').hidden = false; }
  else $('#share').hidden = true;
  renderFiles(o.role === 's' ? o.meta : []);
  status(o.role === 's' ? 'Várakozás a fogadóra…' : 'Kapcsolódás a küldőhöz…');
  refreshButtons();
  room.unsub.push(sig.watch(o.id, d => onDoc(d), () => { if (!room.ended) end('err', 'Megszakadt a kapcsolat a szerverrel.'); }));
  room.timers.push(setInterval(tick, 500));
}
function renderFiles(list) {
  const tot = list.reduce((a, f) => a + f.s, 0);
  $('#files').innerHTML = list.map((f, i) => `<li data-i="${i}"><span class="fn">${esc(cleanName(f.n))}</span><span class="ft">${esc(String(f.t || 'ismeretlen típus').slice(0, 60))}</span><span class="fs">${size(f.s)}</span><span class="fr"></span></li>`).join('');
  $('#filesSum').textContent = list.length ? `${list.length} fájl · ${size(tot)}` : '';
}
function tick() {
  if (!room || room.ended) return;
  const left = room.doc ? room.doc.createdAt + TTL - Date.now() : TTL;
  $('#exp').textContent = room.busy ? '' : 'Lejár: ' + dur(left / 1000);
  if (left <= 0 && !room.busy) end('err', 'A link lejárt (15 perc).');
}

async function onDoc(d) {
  if (!room || room.ended) return;
  if (!d) { if (!room.done) end(room.busy ? 'err' : 'cancel', room.busy ? 'A szoba megszűnt.' : 'Az átvitel megszűnt.'); return; }
  const first = !room.doc; room.doc = d;
  if (d.state === 'cancel') { end('cancel', 'A másik fél megszakította az átvitelt.'); return; }
  if (room.role === 'r' && first) { renderFiles(d.files); $('#peer').textContent = d.senderName; $('#pwBox').hidden = !d.enc; storageNote(d); }
  if (room.role === 's' && d.receiver && !room.pc) { $('#peer').textContent = d.receiverName; $('#share').hidden = true; status('Kapcsolódás a fogadóhoz…'); await makePc(); }
  if (room.role === 's' && d.answer && room.pc && !room.ansSet) { room.ansSet = true; await room.pc.setRemoteDescription({ type: 'answer', sdp: d.answer }); flushIce(); }
  if (room.role === 'r' && d.offer && !room.pc) await makePc(d.offer);
  if (room.role === 's' && d.rAccept && !room.approved && room.code) { status(`${d.receiverName} elfogadta. Hagyd jóvá a küldést.`); $('#approveBtn').hidden = false; $('#approveBtn').textContent = `Küldés neki: ${d.receiverName}`; }
  if (room.role === 'r' && d.sAccept && room.accepted) status('A küldő jóváhagyta, indul az átvitel…');
}
function storageNote(d) {
  const el = $('#store'), big = d.total > BLOB_LIMIT; room.tooBig = big && !HAS_FS; $('#dirBtn').hidden = !HAS_FS;
  if (room.dir) { el.textContent = 'Mentés ide: ' + room.dir.name; el.className = 'note'; }
  else if (big && HAS_FS) { el.textContent = 'A fájlok együtt nagyobbak 2 GB-nál: a fogadáshoz válassz mappát.'; el.className = 'note'; }
  else if (big) { el.textContent = 'Ez a böngésző legfeljebb 2 GB-ot tud egyszerre fogadni (a fájlok a memóriában gyűlnek). Számítógépen Chrome-mal vagy Edge-dzsel nyisd meg.'; el.className = 'note bad'; }
  else { el.textContent = 'A fájlok a böngésző memóriájában gyűlnek (legfeljebb 2 GB), a végén mentheted őket.'; el.className = 'note'; }
}
async function pickDir() {
  try { room.dir = await window.showDirectoryPicker({ mode: 'readwrite' }); }
  catch (e) { if (e.name !== 'AbortError') $('#acceptErr').textContent = 'Ezt a mappát nem lehetett megnyitni. Válassz másikat.'; return false; }
  $('#acceptErr').textContent = ''; $('#dirBtn').textContent = 'Másik mappa…'; storageNote(room.doc); return true;
}
$('#dirBtn').onclick = () => { if (room && !room.accepted && !room.ended) pickDir(); };

async function makePc(offer) {
  const ice = [...STUN, ...TURN], pc = new RTCPeerConnection({ iceServers: ice, iceTransportPolicy: room.hide ? 'relay' : 'all' }); room.pc = pc;
  pc.onicecandidate = e => { if (e.candidate && !room.ended) sig.addIce(room.id, me.uid, JSON.stringify(e.candidate.toJSON())).catch(() => {}); };
  const other = room.role === 's' ? room.doc.receiver : room.doc.sender;
  room.unsub.push(sig.listenIce(room.id, other, c => { let x = null; try { x = JSON.parse(c); } catch (_) { return; } if (pc.remoteDescription) pc.addIceCandidate(x).catch(() => {}); else room.iceQ.push(x); }));
  pc.onconnectionstatechange = () => {
    const s = pc.connectionState;
    if (s === 'failed') end('err', noP2P());
    else if (s === 'disconnected' && room.busy) room.timers.push(setTimeout(() => { if (pc.connectionState !== 'connected' && !room.ended) end('err', 'Megszakadt a kapcsolat a két eszköz között.'); }, 5000));
  };
  room.timers.push(setTimeout(() => { if (!room.ended && (!room.dc || room.dc.readyState !== 'open')) end('err', noP2P()); }, CONNECT_MS));
  if (room.role === 's') {
    setupDc(pc.createDataChannel('f', { ordered: true }));
    await pc.setLocalDescription(await pc.createOffer());
    await sig.update(room.id, { offer: pc.localDescription.sdp });
  } else {
    pc.ondatachannel = e => setupDc(e.channel);
    await pc.setRemoteDescription({ type: 'offer', sdp: offer }); flushIce();
    await pc.setLocalDescription(await pc.createAnswer());
    await sig.update(room.id, { answer: pc.localDescription.sdp });
  }
}
const noP2P = () => 'Nem jött létre közvetlen kapcsolat a két eszköz között (tűzfal, szigorú NAT vagy mobilhálózat miatt).' + (TURN.length ? '' : ' Ehhez TURN-szerver kellene, ami nincs beállítva.') + ' A fájlokat nem lehet így átküldeni.';
function flushIce() { const q = room.iceQ.splice(0); q.forEach(x => room.pc.addIceCandidate(x).catch(() => {})); }

function setupDc(dc) {
  room.dc = dc; dc.binaryType = 'arraybuffer'; dc.bufferedAmountLowThreshold = LOW;
  dc.onbufferedamountlow = wake;
  dc.onopen = async () => {
    const c = await verifyCode(room.pc.localDescription.sdp, room.pc.remoteDescription.sdp); room.code = c;
    $('#codeNum').textContent = c.num; $('#codeEmo').textContent = c.emo; $('#codeBox').hidden = false;
    if (room.role === 's') { send({ t: 'meta', files: room.meta, enc: room.encInfo }); status(`Várakozás, hogy ${room.doc.receiverName} elfogadja…`); if (room.doc.rAccept) onDoc(room.doc); }
    else { status('Hasonlítsátok össze az ellenőrzőkódot, aztán döntsd el, elfogadod-e.'); }
    refreshButtons();
  };
  dc.onclose = () => { if (room && !room.ended && !room.done) end('err', 'Megszakadt a kapcsolat a két eszköz között.'); };
  let q = Promise.resolve();
  dc.onmessage = e => { const m = e.data; q = q.then(() => room && !room.ended && onMsg(m)).catch(err => { console.error(err); end('err', err.userMsg || 'Hiba történt az átvitel közben.'); }); };
}
const send = m => { try { room.dc.send(JSON.stringify(m)); } catch (_) {} };
function wake() { const w = room && room.waiter; if (w) { room.waiter = null; w(); } }
const fail = msg => Object.assign(new Error(msg), { userMsg: msg });

function refreshButtons() {
  const r = room, ready = !!r.code && !r.ended;
  $('#acceptBtn').hidden = r.role !== 'r' || r.accepted; if (r.accepted || r.role !== 'r') $('#dirBtn').hidden = true; $('#rejectBtn').hidden = r.role !== 'r' || r.accepted;
  $('#acceptBtn').disabled = !ready || !r.peerMeta || r.tooBig;
  $('#cancelBtn').hidden = r.ended;
}

async function onMsg(m) {
  const r = room;
  if (typeof m === 'string') {
    let x; try { x = JSON.parse(m); } catch (_) { return; }
    if (x.t === 'x') return end('cancel', 'A másik fél megszakította az átvitelt.');
    if (r.role === 's') {
      if (x.t === 'a') { r.acked = Math.max(r.acked, +x.b || 0); progress(r.acked); wake(); }
      else if (x.t === 'r') { r.results[x.i] = !!x.ok; markFile(x.i, !!x.ok); }
      else if (x.t === 'fin') finish();
      return;
    }
    if (x.t === 'meta') {
      const d = r.doc, ok = Array.isArray(x.files) && x.files.length === d.files.length && x.files.every((f, i) => f.n === d.files[i].n && f.s === d.files[i].s && /^[0-9a-f]{64}$/.test(f.h));
      if (!ok || !!x.enc !== !!d.enc) throw fail('A küldő által küldött fájllista nem egyezik a szobában szereplővel. Az átvitel leállt.');
      r.peerMeta = x; r.total = d.total; refreshButtons(); return;
    }
    if (!r.accepted) throw fail('Váratlan adat érkezett. Az átvitel leállt.');
    if (x.t === 'start') { r.busy = true; $('#prog').hidden = false; status('Fogadás…'); return; }
    if (x.t === 'f') return openSink(+x.i);
    if (x.t === 'e') return closeSink(+x.i);
    if (x.t === 'end') { if (r.sink) throw fail('Hiányos átvitel.'); send({ t: 'fin' }); return finish(); }
    return;
  }
  // bináris darab (csak a fogadónál)
  if (r.role !== 'r' || !r.sink) throw fail('Váratlan adat érkezett. Az átvitel leállt.');
  const s = r.sink; let data = m;
  if (r.key) { try { data = await open(r.key, m, s.i + ':' + s.k); } catch (_) { throw fail('Hibás vagy sérült titkosított adat érkezett. Az átvitel leállt.'); } }
  s.k++; const u = new Uint8Array(data);
  if (s.w + u.length > s.size) throw fail('A fájl nagyobb, mint amit a küldő előre jelzett. Az átvitel leállt.');
  s.h.update(u);
  if (s.wr) await s.wr.write(u); else s.parts.push(u);
  s.w += u.length; r.got += u.length;
  if (r.got - (r.lastAck || 0) >= ACK_EVERY) { r.lastAck = r.got; send({ t: 'a', b: r.got }); }
  progress(r.got);
}

async function openSink(i) {
  const r = room, f = r.peerMeta.files[i]; if (!f || r.sink) throw fail('Váratlan adat érkezett.');
  const s = { i, k: 0, w: 0, size: f.s, h: new Sha256(), parts: [], wr: null, name: cleanName(f.n) };
  if (r.dir) { try { s.name = await freeName(r.dir, s.name); const fh = await r.dir.getFileHandle(s.name, { create: true }); s.wr = await fh.createWritable(); s.fh = fh; } catch (e) { console.error(e); throw fail('Nem sikerült írni a kiválasztott mappába. Az átvitel leállt.'); } }
  r.sink = s; $('#curFile').textContent = s.name;
}
async function freeName(dir, n) {
  const m = n.match(/^(.*?)(\.[^.]*)?$/), base = m[1] || n, ext = m[2] || '';
  for (let k = 1; k < 1000; k++) { const c = k === 1 ? n : `${base} (${k})${ext}`; try { await dir.getFileHandle(c); } catch (_) { return c; } }
  return base + ' ' + Date.now() + ext;
}
async function closeSink(i) {
  const r = room, s = r.sink; if (!s || s.i !== i) throw fail('Hiányos átvitel.');
  if (s.w !== s.size) throw fail('Hiányos fájl érkezett. Az átvitel leállt.');
  if (s.wr) await s.wr.close(); r.sink = null;
  const ok = s.h.hex() === r.peerMeta.files[i].h; r.results[i] = ok; markFile(i, ok);
  if (!s.wr) r.saved[i] = { name: s.name, blob: new Blob(s.parts, { type: 'application/octet-stream' }) };
  send({ t: 'r', i, ok }); send({ t: 'a', b: r.got }); r.lastAck = r.got;
}
function markFile(i, ok) { const li = $(`#files li[data-i="${i}"] .fr`); if (li) { li.textContent = ok ? '✔' : '✖ sérült'; li.className = 'fr ' + (ok ? 'good' : 'bad'); } }

function progress(b) {
  const r = room, tot = r.role === 's' ? r.meta.reduce((a, f) => a + f.s, 0) : r.total, now = performance.now(), sp = r.spd;
  if (!sp.t) { sp.t = now; sp.b = b; }
  else if (now - sp.t >= 700) { const v = (b - sp.b) / ((now - sp.t) / 1000); sp.v = sp.v ? sp.v * .6 + v * .4 : v; sp.t = now; sp.b = b; }
  const p = tot ? b / tot : 1;
  $('#bar').style.width = (p * 100).toFixed(1) + '%'; $('#pct').textContent = Math.floor(p * 100) + '%';
  $('#spd').textContent = sp.v ? size(Math.round(sp.v)) + '/s' : '';
  $('#eta').textContent = sp.v ? 'hátra: ' + dur((tot - b) / sp.v) : '';
}

// küldő: jóváhagyás után küldés
$('#approveBtn').onclick = async () => {
  const r = room; if (!r || r.approved || !r.doc?.rAccept) return;
  r.approved = true; $('#approveBtn').hidden = true;
  try { await sig.update(r.id, { sAccept: true }); } catch (e) { return end('err', 'Nem sikerült jóváhagyni (lejárt a szoba?).'); }
  r.busy = true; $('#prog').hidden = false; status('Küldés…');
  try { await pump(); } catch (e) { console.error(e); if (!r.ended) end('err', 'Hiba történt a küldés közben.'); }
};
async function pump() {
  const r = room, dc = r.dc; send({ t: 'start' });
  for (let i = 0; i < r.src.length; i++) {
    const f = r.src[i]; send({ t: 'f', i }); $('#curFile').textContent = f.name;
    for (let off = 0, k = 0; off < f.size; k++) {
      while (dc.bufferedAmount > HIGH || r.sent - r.acked > WINDOW) { if (r.ended) return; await new Promise(res => { r.waiter = res; setTimeout(wake, 1000); }); }
      if (r.ended) return;
      const buf = await f.slice(off, off + CHUNK).arrayBuffer();
      if (buf.byteLength === 0) throw new Error('A fájl olvasása nem sikerült.');
      dc.send(r.key ? await seal(r.key, buf, i + ':' + k) : buf);
      off += buf.byteLength; r.sent += buf.byteLength;
    }
    send({ t: 'e', i });
  }
  send({ t: 'end' }); status('Várakozás a fogadó visszaigazolására…');
}

// fogadó: elfogadás
$('#acceptBtn').onclick = async () => {
  const r = room; if (!r || !r.code || !r.peerMeta || r.accepted || r.tooBig) return;
  $('#acceptErr').textContent = '';
  if (!r.dir && r.total > BLOB_LIMIT && !(await pickDir())) return;
  if (r.peerMeta.enc) {
    const pw = $('#rPw').value; if (!pw) { $('#acceptErr').textContent = 'Add meg a küldőtől kapott jelszót.'; return; }
    $('#acceptBtn').disabled = true; $('#acceptErr').textContent = 'Jelszó ellenőrzése…';
    try { const k = await deriveKey(pw, unb64(r.peerMeta.enc.salt), Math.min(2e6, Math.max(1e5, +r.peerMeta.enc.it || PBKDF2_IT))); const t = new TextDecoder().decode(await open(k, unb64(r.peerMeta.enc.chk).buffer, 'chk')); if (t !== 'HGWS-FK') throw 0; r.key = k; }
    catch (_) { $('#acceptErr').textContent = 'Hibás jelszó.'; $('#acceptBtn').disabled = false; return; }
    $('#acceptErr').textContent = '';
  }
  try { await sig.update(r.id, { rAccept: true }); } catch (e) { $('#acceptErr').textContent = 'Nem sikerült elfogadni (lejárt a szoba?).'; return; }
  r.accepted = true; refreshButtons(); status('Elfogadtad. Várakozás a küldő jóváhagyására…');
};
$('#rejectBtn').onclick = () => cancel('Elutasítottad az átvitelt.');
$('#cancelBtn').onclick = () => cancel('Megszakítottad az átvitelt.');
$('#copyBtn').onclick = async () => { try { await navigator.clipboard.writeText($('#link').value); $('#copyBtn').textContent = 'Másolva'; setTimeout(() => { $('#copyBtn').textContent = 'Másolás'; }, 1500); } catch (_) { $('#link').select(); } };
$('#newBtn').onclick = () => { location.hash = ''; location.reload(); };

async function cancel(msg) {
  const r = room; if (!r || r.ended) return;
  send({ t: 'x' });
  try { await sig.update(r.id, { state: 'cancel' }); } catch (_) {}
  end('cancel', msg);
}
async function finish() {
  const r = room; if (!r || r.ended) return;
  r.done = true; progress(r.role === 's' ? r.meta.reduce((a, f) => a + f.s, 0) : r.total);
  const bad = r.results.filter(x => x === false).length;
  try { await sig.update(r.id, { state: 'done' }); } catch (_) {}
  end(bad ? 'err' : 'ok', bad ? `${bad} fájl ellenőrzőösszege nem egyezik – ezek sérülten érkeztek.` : (r.role === 's' ? 'Sikeres küldés.' : 'Sikeres fogadás.'));
}
function end(kind, msg) {
  const r = room; if (!r || r.ended) return; r.ended = true; wake();
  r.timers.forEach(t => { clearTimeout(t); clearInterval(t); }); r.unsub.forEach(u => { try { u(); } catch (_) {} });
  if (r.sink?.wr) r.sink.wr.abort().catch(() => {});
  setTimeout(() => { try { r.dc?.close(); r.pc?.close(); } catch (_) {} }, kind === 'ok' || r.done ? 1500 : 0);
  if (r.role === 's' || kind === 'ok' || r.done) sig.destroy(r.id);
  status('', ''); $('#exp').textContent = ''; $('#share').hidden = true; $('#dirBtn').hidden = $('#approveBtn').hidden = $('#acceptBtn').hidden = $('#rejectBtn').hidden = $('#cancelBtn').hidden = true;
  $('#pwBox').hidden = true; $('#store').textContent = '';
  const res = $('#result'); res.hidden = false; res.className = 'result ' + kind; $('#resMsg').textContent = msg;
  const saves = r.saved.map((s, i) => s && r.results[i] !== undefined ? `<button class="ghost" data-save="${i}">Mentés: ${esc(s.name)}${r.results[i] ? '' : ' (sérült)'}</button>` : '').join('');
  $('#saves').innerHTML = kind === 'ok' || r.done ? (r.saved.filter(Boolean).length > 1 ? '<button data-all="1">Összes mentése</button>' : '') + saves : '';
  $('#newBtn').hidden = false;
}
function saveOne(s) {
  const a = document.createElement('a'), u = URL.createObjectURL(s.blob); a.href = u; a.download = s.name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60e3);
}
$('#saves').onclick = async e => {
  if (e.target.closest('[data-all]')) { for (const s of room.saved) if (s) { saveOne(s); await new Promise(r => setTimeout(r, 400)); } return; }
  const b = e.target.closest('[data-save]'); if (b && room.saved[+b.dataset.save]) saveOne(room.saved[+b.dataset.save]);
};
addEventListener('pagehide', () => { const r = room; if (r && !r.ended) { send({ t: 'x' }); sig.update(r.id, { state: 'cancel' }).catch(() => {}); } });

window.__fk = { cleanName, verifyCode, get room() { return room; } };
boot();
