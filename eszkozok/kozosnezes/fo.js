// HGWS Közös nézés – szinkron lejátszás (YouTube / videólink), élő közvetítés saját fájlból (WebRTC), csevegés
import { $, $$, esc, toast, tar, masol } from '../kozos.js?v=202612092037';
import { STUN, TURN } from '../fajlkuldo/config.js?v=202612092037';

const KODABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', SZINEK = ['#e8b656', '#6cc6ff', '#5ee08a', '#ff7a6e', '#c79bff', '#ffa94d', '#4dd6c7', '#ff8fc7'];
const Q = new URLSearchParams(location.search), LOCAL = Q.has('local') && ['localhost', '127.0.0.1'].includes(location.hostname);
const LINK = k => `https://hgery08.hu/#/eszkozok/kozosnezes/${k}`;
const view = v => $$('[data-v]').forEach(s => s.hidden = s.dataset.v !== v);
const ms = x => x?.toMillis ? x.toMillis() : typeof x === 'number' ? x : null;
const szin = s => SZINEK[[...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % SZINEK.length];
const ytId = s => { const m = String(s).match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/) || String(s).match(/^([\w-]{11})$/); return m ? m[1] : ''; };
const ICE = { iceServers: [...STUN, ...TURN] };

/* ================= háttér ================= */
let B = null;
async function hatterFire() {
  const core = await import('../../js/core.js?v=202612092037').catch(() => null);
  if (!core || core.notConfigured || !core.auth) return null;
  const FB = core.FB; await core.auth.authStateReady();
  const u = core.auth.currentUser; let nev = '';
  if (u && !u.isAnonymous) { try { nev = (await FB.getDoc(FB.doc(core.db, 'users', u.uid))).data()?.name || u.displayName || ''; } catch (_) { nev = u.displayName || ''; } }
  let db = u ? core.db : null, me = u ? { uid: u.uid, nev, tag: !u.isAnonymous } : null;
  const ref = k => FB.doc(db, 'nezes', k);
  return {
    get me() { return me; }, badName: core.badName, ts: () => FB.serverTimestamp(),
    async jatekosDb() { if (db) return; const { firebaseConfig } = await import('../../firebase-config.js?v=202612092037'); const app = FB.initializeApp(firebaseConfig, 'nezes'), a = FB.getAuth(app); await a.authStateReady();
      const uu = a.currentUser || (await FB.signInAnonymously(a)).user; db = FB.getFirestore(app); me = { uid: uu.uid, nev: '', tag: false }; },
    async letrehoz(k, d) { const s = await FB.getDoc(ref(k)).catch(() => null); if (s?.exists()) throw new Error('foglalt'); await FB.setDoc(ref(k), d); },
    figyel: (k, cb) => FB.onSnapshot(ref(k), s => cb(s.exists() ? s.data() : null), () => cb(null)),
    frissit: (k, p) => FB.updateDoc(ref(k), p),
    jelenlet: (k, n) => FB.updateDoc(ref(k), new FB.FieldPath('tagok', me.uid), { n, at: FB.serverTimestamp() }),
    torol: k => FB.deleteDoc(ref(k)),
    uzen: (k, text, n) => FB.addDoc(FB.collection(db, 'nezes', k, 'uzenetek'), { uid: me.uid, n, text, at: FB.serverTimestamp() }),
    figyelUzenetek: (k, cb) => FB.onSnapshot(FB.query(FB.collection(db, 'nezes', k, 'uzenetek'), FB.orderBy('at', 'desc'), FB.limit(100)), s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })).reverse()), () => {}),
    jelKuld: (k, d) => FB.addDoc(FB.collection(db, 'nezes', k, 'jel'), { from: me.uid, ...d, at: FB.serverTimestamp() }),
    figyelJel: (k, cb) => FB.onSnapshot(FB.query(FB.collection(db, 'nezes', k, 'jel'), FB.where('to', '==', me.uid)), s => s.docChanges().forEach(c => { if (c.type === 'added') { cb({ id: c.doc.id, ...c.doc.data() }); FB.deleteDoc(c.doc.ref).catch(() => {}); } }), e => console.warn(e))
  };
}
function hatterHelyi() {
  const bc = new BroadcastChannel('hgws-nezes'), hall = new Set(), olv = k => { try { return JSON.parse(localStorage.getItem('nezesL:' + k)); } catch { return null; } };
  const ir = (k, d) => { d == null ? localStorage.removeItem('nezesL:' + k) : localStorage.setItem('nezesL:' + k, JSON.stringify(d)); bc.postMessage(k); hall.forEach(f => f(k)); };
  bc.onmessage = e => hall.forEach(f => f(e.data));
  const sub = (k, f) => { const h = kk => { if (kk === k) f(); }; hall.add(h); setTimeout(f); return () => hall.delete(h); };
  const me = { uid: Q.get('uid') || 'u' + Math.random().toString(36).slice(2, 8), nev: Q.get('nev') || '', tag: Q.get('tag') === '1' }, latott = new Set();
  const mod = (k, f) => { const d = olv(k); if (d) { f(d); ir(k, d); } };
  return {
    me, badName: () => false, ts: () => Date.now(), jatekosDb: async () => {},
    async letrehoz(k, d) { if (olv(k)) throw new Error('foglalt'); ir(k, { ...d, uz: [], jel: [] }); },
    figyel: (k, cb) => sub(k, () => { const d = olv(k); if (!d) return cb(null); const { uz, jel, ...r } = d; cb(r); }),
    async frissit(k, p) { mod(k, d => Object.assign(d, p)); },
    async jelenlet(k, n) { mod(k, d => { d.tagok = { ...d.tagok, [me.uid]: { n, at: Date.now() } }; }); },
    async torol(k) { ir(k, null); },
    async uzen(k, text, n) { mod(k, d => d.uz.push({ id: Math.random().toString(36).slice(2), uid: me.uid, n, text, at: Date.now() })); },
    figyelUzenetek: (k, cb) => sub(k, () => cb(olv(k)?.uz || [])),
    async jelKuld(k, x) { mod(k, d => d.jel.push({ id: Math.random().toString(36).slice(2), from: me.uid, ...x })); },
    figyelJel: (k, cb) => sub(k, () => (olv(k)?.jel || []).filter(j => j.to === me.uid && !latott.has(j.id)).forEach(j => { latott.add(j.id); cb(j); }))
  };
}

/* ================= menü ================= */
let forras = 'yt', fajl = null;
function menu() { view('menu'); $('#nemTag').hidden = !!B.me?.tag; $('#letrehoz').disabled = !B.me?.tag; history.replaceState(null, '', location.pathname + location.search); }
$('#forrasTab').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; forras = b.dataset.f; $$('#forrasTab button').forEach(x => x.classList.toggle('on', x === b)); $$('[data-ff]').forEach(x => x.hidden = x.dataset.ff !== forras); };
$('#fajlBe').onchange = e => { fajl = e.target.files[0] || null; $('#fajlNev').textContent = fajl ? fajl.name : ''; if (fajl && !$('#cimBe').value) $('#cimBe').value = fajl.name.replace(/\.[^.]+$/, ''); };
$('#kodForm').onsubmit = e => { e.preventDefault(); const k = $('#kodBe').value.trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(k)) return toast('A kód 6 karakter'); location.hash = k; };
function forrasBol(tip, ertek, f) {
  if (tip === 'yt') { const id = ytId(ertek); return id ? { tip, id } : null; }
  if (tip === 'url') { try { const u = new URL(ertek); return /^https?:$/.test(u.protocol) ? { tip, url: u.href } : null; } catch { return null; } }
  return f ? { tip: 'fajl', nev: f.name.slice(0, 120) } : null;
}
$('#letrehoz').onclick = async () => {
  const fr = forrasBol(forras, forras === 'yt' ? $('#ytBe').value : $('#urlBe').value, fajl);
  if (!fr) return toast(forras === 'yt' ? 'Érvénytelen YouTube-link' : forras === 'url' ? 'Érvénytelen videólink' : 'Válassz egy fájlt');
  $('#letrehoz').disabled = true; let kod = '';
  for (let p = 0; p < 6; p++) {
    kod = [...crypto.getRandomValues(new Uint8Array(6))].map(x => KODABC[x % KODABC.length]).join('');
    try { await B.letrehoz(kod, { host: B.me.uid, hostName: B.me.nev || 'Házigazda', cim: ($('#cimBe').value.trim() || 'Közös nézés').slice(0, 80), forras: fr, state: 'pause', t: 0, at: B.ts(), createdAt: B.ts(), tagok: {} }); break; }
    catch (e) { if (e.message !== 'foglalt' || p === 5) { $('#letrehoz').disabled = false; console.error(e); return toast('Nem sikerült: ' + (e.code || e.message)); } }
  }
  $('#letrehoz').disabled = false; S.sajatFajl = fr.tip === 'fajl' ? fajl : null; location.hash = kod;
};

/* ================= szoba ================= */
const S = { kod: '', d: null, nev: '', off: [], ofs: 0, ofsOk: false, joined: false, kulcs: '', yt: null, ytKesz: false, pcs: new Map(), pc: null, sajatFajl: null, tagokElozo: new Set(), irT: 0 };
const host = () => S.d && S.d.host === B.me.uid;
const szerverMost = () => Date.now() + S.ofs;
const varhato = () => !S.d ? 0 : S.d.state === 'play' ? S.d.t + Math.max(0, szerverMost() - (ms(S.d.at) ?? szerverMost())) / 1000 : S.d.t;
async function belep(kod) {
  kilep(true); S.kod = kod; view('nev'); $('#nCim').textContent = 'Csatlakozás…'; $('#nHost').textContent = ''; $('#nevForm').hidden = true;
  try { await B.jatekosDb(); } catch (e) { $('#nCim').textContent = 'Nem sikerült csatlakozni'; $('#nHost').textContent = e.code || e.message; return; }
  let elso = true;
  S.off.push(B.figyel(kod, d => {
    if (!d) { if (elso) { $('#nCim').textContent = 'Nincs ilyen közös nézés'; $('#nHost').innerHTML = '<button class="ghost kicsi" onclick="location.hash=\'\'">Vissza</button>'; } else vegeKepernyo(); return; }
    const voltD = !!S.d; S.d = d; elso = false;
    const sajat = d.tagok?.[B.me.uid]; if (sajat && ms(sajat.at) && S.irT && !S.ofsOk) { S.ofs = ms(sajat.at) - S.irT; S.ofsOk = true; }
    if (!S.nev) { if (!voltD) nevKero(); return; }
    szobaFrissit();
  }));
}
function nevKero() {
  const d = S.d, ment = tar.get('hgws_nezes_nev', '') || B.me.nev;
  if (B.me.tag && B.me.nev) { S.nev = B.me.nev; return szobaIndul(); }
  view('nev'); $('#nCim').textContent = d.cim; $('#nHost').textContent = 'Házigazda: ' + d.hostName; $('#nevForm').hidden = false; $('#nevBe').value = ment || ''; $('#nevBe').focus();
}
$('#nevForm').onsubmit = e => { e.preventDefault(); const n = $('#nevBe').value.trim().replace(/\s+/g, ' '); if (n.length < 2) return toast('Legalább 2 karakteres név kell'); if (B.badName?.(n)) return toast('Ezt a nevet válaszd másra');
  S.nev = n; tar.set('hgws_nezes_nev', n); szobaIndul(); };
function szobaIndul() {
  view('szoba'); $('#sKod').textContent = S.kod; $('#sCsere').hidden = !host();
  const ping = () => { S.irT = Date.now(); B.jelenlet(S.kod, S.nev).catch(e => console.warn(e)); }; ping(); const pi = setInterval(ping, 40000); S.off.push(() => clearInterval(pi));
  S.off.push(B.figyelUzenetek(S.kod, chatRajz));
  S.off.push(B.figyelJel(S.kod, jelJott));
  const si = setInterval(szinkron, 1000); S.off.push(() => clearInterval(si));
  szobaFrissit();
}
function szobaFrissit() {
  const d = S.d; if (!S.nev || $('[data-v="szoba"]').hidden) return;
  $('#sCim').textContent = d.cim; $('#sJel').textContent = d.forras.tip === 'fajl' ? 'ÉLŐ' : ''; $('#sJel').hidden = d.forras.tip !== 'fajl';
  const k = JSON.stringify(d.forras); if (k !== S.kulcs) { S.kulcs = k; forrasBeallit(); }
  nezok(); szinkron();
}
function nezok() {
  const most = szerverMost(), l = Object.entries(S.d.tagok || {}).filter(([, x]) => ms(x.at) == null || most - ms(x.at) < 95000).sort((a, b) => (b[0] === S.d.host) - (a[0] === S.d.host) || a[1].n.localeCompare(b[1].n, 'hu'));
  $('#nDb').textContent = l.length; $('#nezok').innerHTML = l.map(([u, x]) => `<span class="${u === S.d.host ? 'h' : ''}">${u === S.d.host ? '👑 ' : ''}${esc(x.n)}</span>`).join('');
  const ids = new Set(l.map(x => x[0]));
  if (S.tagokElozo.size) { l.forEach(([u, x]) => { if (!S.tagokElozo.has(u) && u !== B.me.uid) rendszer(`${x.n} csatlakozott`); }); S.tagokElozo.forEach(u => { if (!ids.has(u)) { rendszer(`${S.d.tagok?.[u]?.n || 'Valaki'} kilépett`); if (S.pcs.has(u)) { S.pcs.get(u).close(); S.pcs.delete(u); } } }); }
  S.tagokElozo = ids;
  const hostOk = ids.has(S.d.host); if (!host() && !hostOk) allapot('A házigazda most nem elérhető'); else if ($('#allapot').dataset.k === 'host') allapot('');
}

/* ---------- lejátszók ---------- */
const vid = $('#vid');
function allapot(s, k = 'host') { $('#allapot').hidden = !s; $('#allapot').textContent = s; $('#allapot').dataset.k = s ? k : ''; }
function forrasBeallit() {
  const f = S.d.forras; S.ytKesz = false; S.joined = host(); if (S.yt) { try { S.yt.destroy(); } catch {} S.yt = null; } $('#ytHely').innerHTML = ''; S.pc?.close(); S.pc = null;
  vid.pause(); vid.removeAttribute('src'); vid.srcObject = null; vid.load(); vid.hidden = f.tip === 'yt'; $('#ytHely').hidden = f.tip !== 'yt';
  vid.controls = host(); $('#takar').hidden = host() || f.tip === 'fajl'; $('#nezoVez').hidden = host(); allapot('');
  $('#csatl').hidden = S.joined; $('#csatl').textContent = f.tip === 'fajl' ? '▶ Közvetítés indítása' : '▶ Csatlakozás a lejátszáshoz';
  if (f.tip === 'yt') ytBetolt(f.id);
  else if (f.tip === 'url') { vid.src = f.url; vid.onerror = () => allapot('A videó nem tölthető be erről a linkről', 'hiba'); }
  else if (host()) { if (S.sajatFajl) { vid.src = URL.createObjectURL(S.sajatFajl); vid.muted = false; } else { allapot('Válaszd ki újra a fájlt', 'hiba'); $('#sCsere').click(); } }
}
let ytApi = null;
function ytApiBetolt() { if (ytApi) return ytApi; return ytApi = new Promise(ok => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => allapot('A YouTube-lejátszó nem töltődött be', 'hiba'); document.head.appendChild(s); }); }
async function ytBetolt(id) {
  await ytApiBetolt(); const div = document.createElement('div'); $('#ytHely').appendChild(div);
  S.yt = new YT.Player(div, { host: 'https://www.youtube-nocookie.com', videoId: id, width: '100%', height: '100%', playerVars: { controls: host() ? 1 : 0, disablekb: host() ? 0 : 1, rel: 0, playsinline: 1, modestbranding: 1 },
    events: { onReady: () => { S.ytKesz = true; hangero(); szinkron(); }, onStateChange: e => { if (host() && (e.data === 1 || e.data === 2)) hostIr(); } } });
}
const P = {   // közös felület a két lejátszóhoz
  ido: () => S.d.forras.tip === 'yt' ? (S.ytKesz ? S.yt.getCurrentTime() : 0) : vid.currentTime,
  megy: () => S.d.forras.tip === 'yt' ? S.ytKesz && [1, 3].includes(S.yt.getPlayerState()) : !vid.paused && !vid.ended,
  ugrik: t => S.d.forras.tip === 'yt' ? S.yt.seekTo(t, true) : (vid.currentTime = t),
  play: () => S.d.forras.tip === 'yt' ? S.yt.playVideo() : vid.play().catch(() => { S.joined = false; $('#csatl').hidden = false; }),
  pause: () => S.d.forras.tip === 'yt' ? S.yt.pauseVideo() : vid.pause(),
  kesz: () => S.d.forras.tip === 'yt' ? S.ytKesz : vid.readyState >= 1
};
['play', 'pause', 'seeked'].forEach(ev => vid.addEventListener(ev, () => { if (host()) hostIr(); }));
function hostIr() {   // a házigazda lejátszója az irányadó
  if (!host() || !P.kesz()) return; const st = P.megy() ? 'play' : 'pause', t = Math.round(P.ido() * 100) / 100;
  S.d = { ...S.d, state: st, t, at: szerverMost() };
  B.frissit(S.kod, { state: st, t, at: B.ts() }).catch(e => console.warn(e));
}
function szinkron() {
  if (!S.d || !S.nev || $('[data-v="szoba"]').hidden) return; const f = S.d.forras; if (f.tip === 'fajl' || !P.kesz()) { $('#szinkron').textContent = ''; return; }
  if (host()) { const st = P.megy() ? 'play' : 'pause'; if (st !== S.d.state || Math.abs(P.ido() - varhato()) > 2) hostIr(); return; }
  const v = varhato(), elt = P.ido() - v;
  if (S.joined) { if (S.d.state === 'play' && !P.megy()) P.play(); if (S.d.state === 'pause' && P.megy()) P.pause(); if (Math.abs(elt) > 1.5) P.ugrik(v); }
  $('#szinkron').textContent = S.d.state === 'play' ? (Math.abs(elt) <= 1.5 ? '● Szinkronban' : '◌ Igazítás…') : '❚❚ Szünet';
}
$('#csatl').onclick = async () => {
  S.joined = true; $('#csatl').hidden = true;
  if (S.d.forras.tip === 'fajl') return kozvetitesKer();
  if (S.d.forras.tip === 'yt' && S.ytKesz) { P.ugrik(varhato()); if (S.d.state === 'play') P.play(); }
  else { try { vid.currentTime = varhato(); if (S.d.state === 'play') await vid.play(); } catch {} }
  szinkron();
};
function hangero() { const h = +$('#hangero').value; if (S.ytKesz) S.yt.setVolume(h); vid.volume = h / 100; }
$('#hangero').oninput = hangero;
$('#teljes').onclick = () => { const l = $('#lejatszo'); document.fullscreenElement ? document.exitFullscreen() : l.requestFullscreen?.().catch(() => {}); };

/* ---------- élő közvetítés saját fájlból (WebRTC) ---------- */
const varIce = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 3500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
let hostStream = null;
function folyam() { if (!hostStream || hostStream.getTracks().every(t => t.readyState === 'ended')) hostStream = (vid.captureStream || vid.mozCaptureStream)?.call(vid) || null; return hostStream; }
vid.addEventListener('loadeddata', () => { if (!host() || S.d?.forras.tip !== 'fajl') return; hostStream = null; const s = folyam(); if (!s) return;
  S.pcs.forEach(pc => pc.getSenders().forEach(snd => { const t = s.getTracks().find(x => x.kind === snd.track?.kind); if (t) snd.replaceTrack(t).catch(() => {}); })); });
async function kozvetitesKer() {
  allapot('Kapcsolódás a házigazdához…', 'rtc'); S.pc?.close(); const pc = S.pc = new RTCPeerConnection(ICE);
  pc.addTransceiver('video', { direction: 'recvonly' }); pc.addTransceiver('audio', { direction: 'recvonly' });
  const st = new MediaStream(); pc.ontrack = e => { st.addTrack(e.track); vid.srcObject = st; vid.play().then(() => allapot('', 'rtc')).catch(() => { S.joined = false; $('#csatl').hidden = false; }); hangero(); };
  pc.onconnectionstatechange = () => { if (['failed', 'disconnected'].includes(pc.connectionState) && S.pc === pc) { allapot('Megszakadt a közvetítés', 'rtc'); S.joined = false; $('#csatl').hidden = false; $('#csatl').textContent = '↻ Újracsatlakozás'; } };
  await pc.setLocalDescription(await pc.createOffer()); await varIce(pc);
  await B.jelKuld(S.kod, { to: S.d.host, tip: 'offer', d: pc.localDescription.sdp });
}
async function jelJott(j) {
  if (j.tip === 'answer' && S.pc && S.pc.signalingState === 'have-local-offer') { await S.pc.setRemoteDescription({ type: 'answer', sdp: j.d }).catch(e => { console.warn(e); allapot('A kapcsolat nem jött létre', 'rtc'); }); return; }
  if (j.tip === 'offer' && host() && S.d.forras.tip === 'fajl') {
    const s = folyam(); if (!s) return toast('A böngésző nem tud közvetíteni (captureStream)');
    S.pcs.get(j.from)?.close(); const pc = new RTCPeerConnection(ICE); S.pcs.set(j.from, pc);
    s.getTracks().forEach(t => pc.addTrack(t, s));
    await pc.setRemoteDescription({ type: 'offer', sdp: j.d }); await pc.setLocalDescription(await pc.createAnswer()); await varIce(pc);
    await B.jelKuld(S.kod, { to: j.from, tip: 'answer', d: pc.localDescription.sdp });
    if (vid.paused) toast('Egy néző kapcsolódott – indítsd el a lejátszást');
  }
}

/* ---------- forrás cseréje (házigazda) ---------- */
let csF = 'yt', csFajl = null;
$('#sCsere').onclick = () => { $('#csereModal').hidden = false; };
$('#csTab').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; csF = b.dataset.f; $$('#csTab button').forEach(x => x.classList.toggle('on', x === b)); $('#csBe').hidden = csF === 'fajl'; $('#csFajlL').hidden = csF !== 'fajl'; $('#csBe').placeholder = csF === 'yt' ? 'YouTube-link' : 'https://…/film.mp4'; };
$('#csFajl').onchange = e => { csFajl = e.target.files[0] || null; $('#csFajlL').lastChild.textContent = csFajl ? csFajl.name : 'Fájl kiválasztása'; };
$('#csereModal').onclick = e => { if (e.target.id === 'csereModal' || e.target.closest('[data-zar]')) $('#csereModal').hidden = true; };
$('#csOk').onclick = async () => { const fr = forrasBol(csF, $('#csBe').value, csFajl); if (!fr) return toast('Hiányzik a forrás');
  S.sajatFajl = csF === 'fajl' ? csFajl : null; $('#csereModal').hidden = true;
  if (JSON.stringify(fr) === S.kulcs) { S.kulcs = ''; szobaFrissit(); }
  await B.frissit(S.kod, { forras: fr, state: 'pause', t: 0, at: B.ts() }).catch(e => toast('Hiba: ' + (e.code || e.message))); };

/* ---------- csevegés ---------- */
const rendszerUz = [];
function rendszer(s) { rendszerUz.push({ rendszer: 1, text: s, at: Date.now() }); chatRajz(); }
let utolsoUz = [];
function chatRajz(l) {
  if (l) utolsoUz = l; const box = $('#uzenetek'), lent = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  const mind = [...utolsoUz.map(u => ({ ...u, t: ms(u.at) ?? Date.now() })), ...rendszerUz.map(u => ({ ...u, t: u.at - S.ofs }))].sort((a, b) => a.t - b.t);
  box.innerHTML = mind.map(u => u.rendszer ? `<div class="rendszer">${esc(u.text)}</div>` : `<div><b style="--c:${szin(u.uid)}">${u.uid === S.d?.host ? '👑 ' : ''}${esc(u.n)}</b>${esc(u.text)}</div>`).join('');
  if (lent) box.scrollTop = box.scrollHeight;
}
$('#chatForm').onsubmit = async e => { e.preventDefault(); const t = $('#chatBe').value.trim(); if (!t) return; $('#chatBe').value = '';
  try { await B.uzen(S.kod, t.slice(0, 300), S.nev); } catch (err) { $('#chatBe').value = t; toast('Nem ment el: ' + (err.code || err.message)); } };

/* ---------- kilépés ---------- */
$('#sMasol').onclick = () => masol(LINK(S.kod), 'Link másolva – küldd el a többieknek');
let kilepIgeny = false;
$('#sKilep').onclick = async e => {
  if (host()) { if (!kilepIgeny) { kilepIgeny = true; e.target.textContent = 'Biztos? Mindenkinél véget ér'; e.target.classList.add('piros'); setTimeout(() => { kilepIgeny = false; e.target.textContent = 'Kilépés'; e.target.classList.remove('piros'); }, 3000); return; }
    await B.torol(S.kod).catch(() => {}); }
  location.hash = '';
};
function kilep(csend) { S.off.forEach(f => { try { f(); } catch {} }); S.off = []; S.pcs.forEach(pc => pc.close()); S.pcs.clear(); S.pc?.close(); S.pc = null; if (S.yt) { try { S.yt.destroy(); } catch {} S.yt = null; }
  vid.pause(); vid.srcObject = null; vid.removeAttribute('src'); Object.assign(S, { kod: '', d: null, nev: '', kulcs: '', joined: false, ofsOk: false, tagokElozo: new Set() }); rendszerUz.length = 0; utolsoUz = []; $('#uzenetek').innerHTML = ''; }
function vegeKepernyo() { kilep(); view('nev'); $('#nCim').textContent = 'A közös nézés véget ért'; $('#nHost').innerHTML = '<button class="ghost kicsi" onclick="location.hash=\'\'">Vissza</button>'; $('#nevForm').hidden = true; }

/* ================= indulás ================= */
function utvonal() { const h = decodeURIComponent(location.hash.slice(1)).toUpperCase(); if (/^[A-Z0-9]{6}$/.test(h)) { if (h !== S.kod) belep(h); } else { kilep(); menu(); } }
(async () => {
  B = LOCAL ? hatterHelyi() : await hatterFire();
  if (!B) { document.body.innerHTML = '<div class="wrap"><div class="card"><h2>A közös nézés most nem érhető el</h2></div></div>'; return; }
  utvonal();
})();
addEventListener('hashchange', utvonal);
