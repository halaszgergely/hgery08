// HGWS Locsolófront – belépési pont: menük, térképválasztó, egyjátékos időzítő, többjátékos váróterem és lockstep-hálózat.
// Hálózat: a közös js/net.js (WebRTC csillag, Firestore-os bemutatkozás, gazdaváltás). A gazda adja a köröket (10/mp):
//   gazda → mindenki  { e:'t', n, c:[parancsok] }       vendég → gazda  { e:'c', c:parancs }
//   ellenőrzés: 50 körönként állapot-hash, eltérésnél a gazda teljes állapotot küld (e:'sn' darabokban) – a deszinkron magától javul.
//   gazdaváltáskor az új gazda bekéri a társaktól a nála hiányzó köröket (e:'mig' / e:'have'), és onnan folytatja.
import { T, LANG } from './nyelv.js?v=202612112057';
import { TPS } from './sim.js?v=202612112057';
import { TERKEPEK, CSOPORT, botNev, torzsNevek, torzsAjanlott } from './terkepek.js?v=202612112057';
import { startGame, stopGame, feedTurns, saveState, loadState, chatIn, pingIn, toast, score, game, setPaused, replayWho, QUICK } from './jatek.js?v=202612112057';
import { joinRoom, localSignal, fireSignal } from '../../js/net.js?v=202612112057';

const VER = (v => v ? '?v=' + v : '')(new URL(import.meta.url).searchParams.get('v'));   // a térképfájlok gyorsítótár-kulcsa (a verzio.py által frissített ?v= alapján), előtaggal együtt
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), LOCAL = Q.has('local'), GAME = 'locsolofront';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let me = { uid: '', name: 'Vendég', guest: true }, core = null, sig = null;
const mapOf = id => TERKEPEK.find(m => m.id === id) || TERKEPEK[0];
function show(id) { for (const s of ['menu', 'setup', 'lobby', 'res', 'stats', 'rpMenu']) $('#' + s).hidden = s !== id; }
function status(t, k = '') { const el = $('#st'); el.textContent = t || ''; el.className = k; }

/* =================================================================== térképek betöltése */
const MAPS = {}; let NEVEK = null;
async function loadMap(id) {
  if (MAPS[id]) return MAPS[id];
  const img = new Image(); img.src = 'terkepek/' + id + '.png' + VER; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, ter = new Uint8Array(c.width * c.height); for (let i = 0; i < ter.length; i++) ter[i] = d[i * 4];
  // magasságtérkép (domborzati árnyékoláshoz) – ha nincs, a rajz a mezőtípusból becsül
  let hgt = null; try { const im2 = new Image(); im2.src = 'terkepek/' + id + '-m.png' + VER; await im2.decode(); x.clearRect(0, 0, c.width, c.height); x.drawImage(im2, 0, 0);
    const d2 = x.getImageData(0, 0, c.width, c.height).data; hgt = new Uint8Array(ter.length); for (let i = 0; i < ter.length; i++) hgt[i] = d2[i * 4]; } catch (_) {}
  return (MAPS[id] = { id, w: c.width, h: c.height, ter, hgt, img, pal: mapOf(id).pal || '' });
}
let CIMKE = null, ORSZ = null;
async function orszagok() { if (!ORSZ) try { ORSZ = await (await fetch('terkepek/orszagok.json' + VER)).json(); } catch (_) { ORSZ = {}; } return ORSZ; }
async function labelsFor(id) { if (!CIMKE) try { CIMKE = await (await fetch('terkepek/cimkek.json' + VER)).json(); } catch (_) { CIMKE = {}; }
  const NV = await nevek(), c = CIMKE[id] || { v: [], f: [] }; return { v: NV[id] && NV[id].length ? NV[id] : c.v || [], f: c.f || [] }; }
async function nevek() { if (!NEVEK) try { NEVEK = await (await fetch('terkepek/nevek.json' + VER)).json(); } catch (_) { NEVEK = {}; } return NEVEK; }
const PAL = [[11, 14, 20], [27, 62, 112], [118, 158, 92], [150, 141, 96], [168, 168, 172], [86, 160, 205]];
const landOf = m => { if (m.land == null) { let n = 0; for (const t of m.ter) if (t >= 2) n++; m.land = n; } return m.land; };
function preview(canvas, m) { const W = 220, H = Math.round(W * m.h / m.w); canvas.width = W; canvas.height = H; const x = canvas.getContext('2d'), out = x.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const t = m.ter[Math.floor(y * m.h / H) * m.w + Math.floor(X * m.w / W)], k = PAL[t] || PAL[0], i = (y * W + X) * 4; out.data[i] = k[0]; out.data[i + 1] = k[1]; out.data[i + 2] = k[2]; out.data[i + 3] = 255; }
  x.putImageData(out, 0, 0); }

/* =================================================================== játékoskonfiguráció */
function rand32() { const a = new Uint32Array(1); crypto.getRandomValues(a); return (a[0] | 1) >>> 0; }
async function makeCfg({ map, humans, bots, botN, diff, teams, gold, bombs, spawnTicks, tribes = 0, nevMod = 'ceg' }) {
  const M = mapOf(map), NV = await nevek(), seed = rand32();
  // magyar térképen a legnagyobb települések közül, máshol a térkép városlistájából – keverve
  // valódi helyekről indulnak: a magyar térképen a települések, a többi valós térképen a Natural Earth városai (magyar névvel), a fantáziatérképen a kitalált nevek
  const LV = (await labelsFor(map)).v, OR = nevMod === 'orszag' ? (await orszagok())[map] || [] : []; void NV;
  // valódi országok: a nemzetek az ország nevét és zászlaját kapják, a címkepontjukról indulnak (a legnépesebbek közül)
  const pool = OR.length ? OR.slice(0, Math.max(botN + 4, Math.min(OR.length, botN * 2))).map(r => ({ n: r[0], flag: r[1], x: r[2], y: r[3], orsz: 1 }))
    : LV.length ? LV.slice(0, Math.max(botN * 2, 30)).map(r => ({ n: r[0], x: r[1], y: r[2] })) : (M.varosok || ['Bot']).map(n => ({ n }));
  for (let i = pool.length - 1; i > 0; i--) { const j = rand32() % (i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const T = teams > 1 ? teams : 0, players = [];
  humans.forEach((h, i) => players.push({ name: h.name, uid: h.uid, human: true, color: i, team: T ? (h.team != null ? h.team % T : i % T) : 0 }));
  const used = {}; const n = bots ? botN : 0;
  for (let i = 0; i < n; i++) { const b = pool[i % pool.length]; let nm = b.orsz ? b.n : botNev(b.n, i + (rand32() % 7)); used[nm] = (used[nm] || 0) + 1; if (used[nm] > 1) nm += ' (' + used[nm] + ')';
    players.push({ name: nm, color: humans.length + i, team: T ? (humans.length + i) % T : 0, x: b.x, y: b.y, flag: b.flag || '' }); }
  // törzsek: sok kis passzív bot szétszórva a térképen
  for (const nm of torzsNevek(tribes | 0, rand32)) players.push({ name: nm, tribe: true, color: players.length, team: 0 });
  return { map, seed, diff, teams: T, gold, bombs, spawnTicks, players };
}

/* =================================================================== indulás, azonosítás */
async function boot() {
  if (LOCAL) { me = { uid: Q.get('uid') || 'u' + Math.random().toString(36).slice(2, 7), name: Q.get('name') || 'Teszt', guest: false }; sig = localSignal('hgws_lf'); return ready(); }
  try { core = await import('../../js/core.js?v=202612112057'); } catch (e) { console.warn(e); }
  if (!core || core.notConfigured || !core.auth) return ready();
  core.FB.onAuthStateChanged(core.auth, async u => {
    if (u && !u.isAnonymous) { me = { uid: u.uid, name: u.displayName || 'Tag', guest: false }; try { const s = await core.FB.getDoc(core.FB.doc(core.db, 'users', u.uid)); if (s.exists()) me.name = s.data().name || me.name; } catch (_) {} sig = fireSignal(core.FB, core.db); }
    ready(); });
}
let booted = false, unPub = null, unFr = null;
function ready() {
  $('#mQuick').disabled = $('#mParty').disabled = !sig; $('#frH').hidden = !sig;
  $('#mNote').textContent = sig ? '' : 'Online játékhoz (gyors játék, party) jelentkezz be a HGWS oldalon – egyjátékosban botok ellen így is játszhatsz.';
  if (booted) return; booted = true; if (!sig) { $('#pubRooms').innerHTML = '<div class="mut">Bejelentkezve látod a nyilvános szobákat.</div>'; return; }
  unPub = listPublic(rooms => { const l = rooms.filter(okPub);
    $('#pubRooms').innerHTML = l.length ? l.map(roomRow).join('') : '<div class="mut">Most nincs nyitott nyilvános szoba – a „Gyors játék” nyit egyet.</div>'; });
  unFr = sig.list(me.uid, rooms => { const l = rooms.filter(r => r.game === GAME && !r.pub && r.host !== me.uid && r.members.length < r.max);
    $('#frRooms').innerHTML = l.length ? l.map(roomRow).join('') : '<div class="mut">Most egyik barátodnak sincs nyitott szobája.</div>'; });
  const rid = Q.get('room'); if (rid) enterRoom(rid);
}
const fresh = r => { const t = r.updatedAt && (r.updatedAt.toMillis ? r.updatedAt.toMillis() : +r.updatedAt); return !t || Date.now() - t < 3 * 60e3; };
const okPub = r => r.game === GAME && r.pub && r.host !== me.uid && r.members.length < r.max && fresh(r);
const roomRow = r => `<div class="rm"><b class="grow">${esc(T('{0} szobája', { 0: r.hostName }))}</b><span class="mut">${esc(T(mapOf(r.map).n))} · ${r.members.length}/${r.max}${r.state === 'play' ? T(' · meccs közben') : ''}</span><button class="b sm go" data-join="${esc(r.id)}">${r.state === 'play' ? 'Nézés' : 'Belépés'}</button></div>`;
for (const el of [$('#pubRooms'), $('#frRooms')]) el.onclick = e => { const b = e.target.closest('[data-join]'); if (b) enterRoom(b.dataset.join); };
function listPublic(cb) {
  if (LOCAL) return sig.list(me.uid, rooms => cb(rooms.filter(r => r.pub)));
  const FB = core.FB; return FB.onSnapshot(FB.query(FB.collection(core.db, 'rooms'), FB.where('game', '==', GAME), FB.where('pub', '==', true)), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), e => { console.warn('nyilvános szobák', e); cb([]); });
}
let friends = null;
async function loadFriends() { if (friends) return friends; friends = []; if (LOCAL || !core) return friends;
  try { const FB = core.FB, s = await FB.getDocs(FB.query(FB.collection(core.db, 'friends'), FB.where('users', 'array-contains', me.uid))); const ids = s.docs.map(d => d.data()).filter(d => d.status === 'accepted').map(d => d.users.find(u => u !== me.uid)).slice(0, 100);
    friends = await Promise.all(ids.map(async (id, i) => { let name = 'Barát'; if (i < 30) try { const u = await FB.getDoc(FB.doc(core.db, 'users', id)); if (u.exists()) name = u.data().name || name; } catch (_) {} return { id, name }; })); } catch (e) { console.warn(e); }
  return friends; }

/* =================================================================== térképválasztó (egyjátékos) */
let suMap = (() => { try { return localStorage.getItem('hgws_lf_map') || 'europa'; } catch (_) { return 'europa'; } })();
async function openSetup() {
  show('setup'); const box = $('#maps');
  if (!box.dataset.done) { box.dataset.done = 1;
    box.innerHTML = Object.entries(CSOPORT).map(([k, n]) => `<div class="mg"><h3>${T(n)}</h3><div class="mgl">${TERKEPEK.filter(m => m.cs === k).map(m => `<button class="mp" data-m="${m.id}"><canvas></canvas><b>${esc(m.n)}</b><small>${T('{0} · {1} bot ajánlott', { 0: m.meret, 1: m.bot })}</small></button>`).join('')}</div></div>`).join('') + '<div class="mpinfo" id="mpInfo"></div>';
    for (const m of TERKEPEK) loadMap(m.id).then(d => preview(box.querySelector(`[data-m="${m.id}"] canvas`), d)).catch(e => console.warn(m.id, e)); }
  pickMap(suMap, true);
}
function pickMap(id, keepBots) { suMap = id; for (const b of document.querySelectorAll('.mp')) b.classList.toggle('on', b.dataset.m === id); const M = mapOf(id); $('#mpInfo').textContent = T(M.n) + ' – ' + T(M.le);
  if (!keepBots || !$('#suBotN').dataset.touched) { $('#suBotN').value = M.bot; } $('#suBotV').textContent = $('#suBotN').value;
  loadMap(id).then(m => { if (suMap !== id || $('#suTrN').dataset.touched) return; $('#suTrN').value = torzsAjanlott(landOf(m)); $('#suTrV').textContent = $('#suTrN').value; }).catch(() => {}); try { localStorage.setItem('hgws_lf_map', id); } catch (_) {} }
$('#maps').onclick = e => { const b = e.target.closest('[data-m]'); if (b) pickMap(b.dataset.m); };
$('#suBotN').oninput = e => { e.target.dataset.touched = 1; $('#suBotV').textContent = e.target.value; };
$('#suTrN').oninput = e => { e.target.dataset.touched = 1; $('#suTrV').textContent = e.target.value; };
$('#suBots').onchange = e => { $('#suBotRow').style.opacity = e.target.checked ? 1 : .4; };
$('#suBack').onclick = () => show('menu');
$('#mSolo').onclick = () => openSetup();
$('#suGo').onclick = async () => {
  $('#suGo').disabled = true; $('#suSt').textContent = 'Térkép betöltése…';
  try { const map = await loadMap(suMap);
    const cfg = await makeCfg({ map: suMap, humans: [{ name: me.name || 'Én', uid: me.uid }], bots: $('#suBots').checked, botN: +$('#suBotN').value, diff: +$('#suDiff').value, teams: +$('#suMode').value, gold: +$('#suGold').value, bombs: $('#suBombs').checked, spawnTicks: 0, tribes: +$('#suTrN').value, nevMod: $('#suNev').value });
    if (!cfg.players.length) throw new Error('nincs játékos'); runSolo(cfg, map); }
  catch (e) { console.error(e); $('#suSt').textContent = 'Nem sikerült betölteni a térképet.'; }
  $('#suGo').disabled = false; $('#suSt').textContent = '';
};

/* =================================================================== egyjátékos: helyi körök */
let solo = null;
async function runSolo(cfg, map, tut) {
  show(null); $('#res').hidden = true; if (solo) clearInterval(solo.iv);
  const S = solo = { cfg, n: 0, q: [], paused: false, speed: 1, last: performance.now(), acc: 0, tut };
  REC = { v: 1, cfg, pid: 1, t: [], len: 0, at: Date.now(), mp: false };
  startGame({ map, cfg, pid: 1, mp: false, labels: await labelsFor(cfg.map), tut: tut ? TUT : null,
    send: c => S.q.push({ ...c, p: 1 }),
    pause: () => { S.paused = !S.paused; setPaused(S.paused, S.speed); },
    speedUp: () => { S.speed = S.speed >= 4 ? 1 : S.speed * 2; setPaused(S.paused, S.speed); },
    restart: () => { const c2 = { ...cfg, seed: rand32() }; posted = 0; runSolo(c2, map, tut); },
    onQuit: () => { postScore(); saveRec(); quitToMenu(); },
    onEnd: r => { postScore(r.pts); saveRec(); } });
  S.iv = setInterval(() => { const now = performance.now(), dt = Math.min(1000, now - S.last); S.last = now; if (S.paused) return; S.acc += dt * S.speed * TPS / 1000;
    const l = []; while (S.acc >= 1 && l.length < 12) { S.acc--; const t = [++S.n, S.q.splice(0)]; l.push(t); rec(t); } feedTurns(l); }, 25);
}
let posted = 0;
function postScore(pts) { pts = pts != null ? pts : score(); if (!(pts > posted)) return; posted = pts; try { if (window.top !== window) parent.postMessage({ hgws: 'score', game: GAME, score: pts }, location.origin); } catch (_) {} }
function quitToMenu() { if (solo) { clearInterval(solo.iv); solo = null; } if (replay) { clearInterval(replay.iv); replay = null; } stopGame(); posted = 0; $('#res').hidden = true; if (net) leaveRoom(); else show('menu'); }
$('#rAgain').onclick = () => { if (replay) { quitToMenu(); return; } if (solo) { const cfg = { ...solo.cfg, seed: rand32() }; posted = 0; runSolo(cfg, MAPS[cfg.map], solo.tut); return; } if (net) { if (isHost) backToLobby(); else { backToLobbyGuest(); $('#lSt').textContent = 'A gazda indítja a következő meccset…'; } } };
$('#rLeave').onclick = () => { postScore(); quitToMenu(); };
addEventListener('pagehide', () => { if (game() && game().phase === 'play') postScore(); if (net) net.close(true); });

/* =================================================================== visszajátszás: felvétel és lejátszás */
let REC = null, replay = null;
function noteJoins(c) { if (!M) return; for (const m of c) if (m.t === 'join' && !M.cfg.players.some(q => q.uid && q.uid === m.uid) && M.cfg.players.length < 600) M.cfg.players.push({ name: String(m.name || 'Játékos').slice(0, 24), uid: m.uid, human: true, team: m.team | 0, color: M.cfg.players.length }); }
function rec(t) { if (M) noteJoins(t[1]); if (!REC) return; REC.len = t[0]; if (t[1].length) REC.t.push([t[0], t[1].map(c => ({ ...c }))]); }
function saveRec() { if (!REC || REC.len < 50) return; try { const txt = JSON.stringify(REC); if (txt.length < 3e6) localStorage.setItem('hgws_lf_last', txt); } catch (_) {} }
$('#rSave').onclick = () => { if (!REC) return; const a = document.createElement('a'), M0 = mapOf(REC.cfg.map); a.href = URL.createObjectURL(new Blob([JSON.stringify(REC)], { type: 'application/json' }));
  a.download = 'locsolofront-' + M0.id + '-' + new Date(REC.at).toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('#mReplay').onclick = () => { show('rpMenu'); $('#rmLast').disabled = !localStorage.getItem('hgws_lf_last'); $('#rmSt').textContent = ''; };
$('#rmX').onclick = () => show('menu');
$('#rmLast').onclick = () => { const bad = () => { show('rpMenu'); $('#rmSt').textContent = 'Nem sikerült betölteni.'; }; try { runReplay(JSON.parse(localStorage.getItem('hgws_lf_last'))).catch(bad); } catch (e) { bad(); } };
$('#rmFile').onclick = () => $('#mReplayF').click();
$('#mReplayF').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const bad = () => { show('rpMenu'); $('#rmSt').textContent = 'Ez nem Locsolófront-visszajátszás.'; }; try { await runReplay(JSON.parse(await f.text())); } catch (_) { bad(); } };
async function runReplay(R0) {
  if (!R0 || R0.v !== 1 || !R0.cfg || !Array.isArray(R0.t) || !TERKEPEK.some(m => m.id === R0.cfg.map)) throw new Error('rossz fájl');
  const map = await loadMap(R0.cfg.map); show(null); $('#res').hidden = true;
  const T = new Map(R0.t.map(t => [t[0], t[1]])), S = replay = { n: 0, sp: 1, paused: false, last: performance.now(), acc: 0 };
  startGame({ map, cfg: R0.cfg, pid: R0.pid > 0 ? R0.pid : 1, mp: false, labels: await labelsFor(R0.cfg.map), send: () => {},
    replay: { len: R0.len, speed: () => S.sp, paused: () => S.paused, faster: () => { S.sp = S.sp >= 16 ? 1 : S.sp * 2; }, pause: () => { S.paused = !S.paused; } },
    onQuit: () => quitToMenu(), onEnd: () => {} });
  replayWho(R0.cfg.players.map((p, i) => ({ id: i + 1, name: p.name })), R0.pid > 0 ? R0.pid : 1);
  S.iv = setInterval(() => { const now = performance.now(), dt = Math.min(1000, now - S.last); S.last = now; if (S.paused || S.n >= R0.len) return; S.acc += dt * S.sp * TPS / 1000;
    const l = []; while (S.acc >= 1 && l.length < 40 && S.n < R0.len) { S.acc--; const n = ++S.n; l.push([n, T.get(n) || []]); } feedTurns(l); }, 25);
}

/* =================================================================== bevezető (öt lépés a Locsolófej-szigeten) */
const TUT = [
  { cim: '1. Bázis lerakása', txt: 'Kattints egy szabad (nem színes) szárazföldi helyre – oda kerül a bázisod.', ok: (G, me) => me.spawned && G.phase === 'play' },
  { cim: '2. Terjeszkedés', txt: 'Kattints a területed melletti semleges földre: a katonáid alsó csúszkán beállított része (most 20%) elindul és elfoglalja. Nőj 400 mezőig! Tipp: a katonaszám a maximum felénél nő a leggyorsabban.', ok: (G, me) => me.tiles >= 400 },
  { cim: '3. Építkezés', txt: 'Nyomd meg az 1-es gombot (vagy kattints a 🏙️ Vízműre lent), aztán a saját területedre. A vízmű 25 000-rel emeli a maximális létszámot. Kaptál hozzá kezdő aranyat.', ok: (G, me) => me.cnt.varos >= 1 },
  { cim: '4. Szövetség', txt: 'Jobb klikk (telefonon hosszú érintés) egy szomszéd bot területén → „Szövetség kérése”. A szövetségest nem lehet megtámadni, és katonát, aranyat küldhetsz neki.', ok: (G, me) => me.req.length > 0 || me.allies.length > 0 },
  { cim: '5. Hajó', txt: 'Kattints a tengeren túli szárazföldre (egy szigetre vagy a túlpartra): a katonáid hajóval mennek át. A ⚓ kikötők kereskedőhajói pedig aranyat hoznak.', ok: (G) => G.u.B.some(b => b[1] === G.pid) }
];
$('#mTut').onclick = async () => { try { const map = await loadMap('locsolofej');
  const cfg = await makeCfg({ map: 'locsolofej', humans: [{ name: me.name || 'Én', uid: me.uid }], bots: true, botN: 6, diff: 0, teams: 0, gold: 200000, bombs: false, spawnTicks: 0, tribes: 40 }); posted = 0; runSolo(cfg, map, true); }
  catch (e) { console.error(e); toast('Nem sikerült betölteni a bevezetőt.'); } };

/* =================================================================== statisztika és rangsor (lfstats) */
const STAT0 = { games: 0, wins: 0, kills: 0, best: 0, rating: 1000 };
async function getStats(uid) { if (LOCAL || !core) return { ...STAT0 }; try { const d = await core.FB.getDoc(core.FB.doc(core.db, 'lfstats', uid)); return d.exists() ? { ...STAT0, ...d.data() } : { ...STAT0 }; } catch (_) { return { ...STAT0 }; } }
$('#mStats').onclick = async () => { show('stats'); $('#stMe').innerHTML = '<div class="mut">Betöltés…</div>'; $('#stTop').innerHTML = '';
  if (!sig || LOCAL || !core) { $('#stMe').innerHTML = '<div class="mut">A statisztikát bejelentkezve látod.</div>'; return; }
  const m = await getStats(me.uid);
  $('#stMe').innerHTML = `<div class="row" style="gap:18px;margin-top:10px"><span class="pill">🏅 Pontszám: <b>${m.rating}</b></span><span class="pill">🎮 Meccsek: <b>${m.games}</b></span><span class="pill">🏆 Győzelmek: <b>${m.wins}</b></span><span class="pill">☠️ Kiejtések: <b>${m.kills}</b></span><span class="pill">🗺️ Legnagyobb terület: <b>${m.best}%</b></span></div>`;
  try { const FB = core.FB, q = await FB.getDocs(FB.query(FB.collection(core.db, 'lfstats'), FB.orderBy('rating', 'desc'), FB.limit(20)));
    const rows = await Promise.all(q.docs.map(async (d, i) => { let n = '…'; try { const u = await FB.getDoc(FB.doc(core.db, 'users', d.id)); n = u.exists() ? u.data().name : '?'; } catch (_) {} const v = d.data();
      return `<tr class="${d.id === me.uid ? 'me' : ''}"><td>${i + 1}</td><td>${esc(n)}</td><td>${v.rating}</td><td>${v.games}</td><td>${v.wins}</td></tr>`; }));
    $('#stTop').innerHTML = '<tr><th>#</th><th>Játékos</th><th>Pont</th><th>Meccs</th><th>Győzelem</th></tr>' + (rows.join('') || '<tr><td></td><td class="mut">Még senki nem játszott online meccset.</td></tr>'); }
  catch (e) { console.warn(e); $('#stTop').innerHTML = '<tr><td class="mut">A rangsor most nem érhető el.</td></tr>'; } };
$('#stX').onclick = () => show('menu');
async function saveStats(r) {
  if (!M || !M.pid || LOCAL || !core || me.guest || M.statDone) return; M.statDone = true;
  const g = game(); if (!g) return; const hum = g.pl.filter(p => p.uid && !(p.bot && !p.human)); if (hum.length < 2) return;
  const order = [...hum].sort((a, b) => (b.alive - a.alive) || b.tiles - a.tiles || b.maxPct - a.maxPct), rank = order.findIndex(p => p.id === M.pid), N = order.length;
  const mine = await getStats(me.uid), ratings = M.ratings || {}; let E = 0;
  for (const p of hum) if (p.id !== M.pid) E += 1 / (1 + 10 ** (((ratings[p.uid] || 1000) - mine.rating) / 400));
  E /= N - 1; const S0 = r.won ? 1 : (N - 1 - rank) / (N - 1), d = Math.max(-40, Math.min(40, Math.round(40 * (S0 - E))));
  const meP = g.pl[M.pid - 1];
  try { const FB = core.FB; await FB.setDoc(FB.doc(core.db, 'lfstats', me.uid), { games: mine.games + 1, wins: mine.wins + (r.won ? 1 : 0), kills: mine.kills + Math.min(60, meP.kills), best: Math.max(mine.best, Math.min(100, Math.floor(meP.maxPct))), rating: Math.max(0, mine.rating + d), updatedAt: FB.serverTimestamp() });
    toast(T('Online pontszám: {0} → {1} ({2})', { 0: mine.rating, 1: Math.max(0, mine.rating + d), 2: (d >= 0 ? '+' : '') + d })); } catch (e) { console.warn('statisztika', e); }
}
async function report(uid, name, why) {
  if (LOCAL || !core) return; try { const FB = core.FB; await FB.addDoc(FB.collection(core.db, 'suspects'), { uid: me.uid, name: ('Jelentve: ' + name).slice(0, 40), guest: false, game: GAME, score: 0, why: ('jel:' + why + ':' + uid.slice(0, 8)).slice(0, 20), at: FB.serverTimestamp() }); } catch (e) { console.warn('jelentés', e); }
}

/* =================================================================== többjátékos: szoba */
let net = null, roomId = null, room = null, isHost = false;
const L = { cfg: { map: 'magyarorszag', max: 8, bots: true, botN: 16, diff: 1, teams: 0, gold: 0, bombs: true, vis: 'priv', tribes: 200 }, pl: [], chat: [], cdEnd: 0, st: 'lobby' };
let M = null;   // a futó online meccs: { cfg, n, hist, buf, pid, hashes, … }
function roomDoc(extra) { const c = L.cfg; return { mode: c.teams ? 't' + c.teams : 'ffa', map: c.map, max: c.max, ...extra }; }
$('#mParty').onclick = () => createRoom(false);
$('#mQuick').onclick = async () => {
  if (!sig) return; status('Szoba keresése…');
  const rooms = await new Promise(res => { let un = null; un = listPublic(l => { setTimeout(() => un && un(), 0); res(l); }); });
  const r = rooms.filter(x => okPub(x) && x.state === 'lobby').sort((a, b) => b.members.length - a.members.length)[0];
  if (r) return enterRoom(r.id);
  // nincs nyitott: újat nyitunk, óránként változó térképpel
  const pool = ['europa', 'magyarorszag', 'afrika', 'brit', 'japan', 'mediterran', 'borsod', 'balaton', 'locsolofej', 'karpat', 'delamerika', 'budapest'];
  L.cfg = { ...L.cfg, map: pool[Math.floor(Date.now() / 36e5) % pool.length], max: 12, bots: true, diff: 1, teams: 0, gold: 0, bombs: true, vis: 'pub' }; L.cfg.botN = mapOf(L.cfg.map).bot; L.cfg.tribes = 150;
  createRoom(true);
};
async function createRoom(pub) {
  if (!sig) return; status('Szoba létrehozása…'); $('#mParty').disabled = $('#mQuick').disabled = true;
  try { const fr = await loadFriends(); if (!pub) L.cfg = { ...L.cfg, vis: 'priv' };
    const id = await sig.create({ host: me.uid, hostName: me.name, game: GAME, ...roomDoc(), open: true, pub: !!pub, state: 'lobby', members: [me.uid], vis: fr.map(f => f.id) });
    await enterRoom(id, true); }
  catch (e) { console.warn(e); status('Nem sikerült létrehozni a szobát (lehet, hogy az adatbázis-szabályok még nincsenek közzétéve).', 'err'); }
  $('#mParty').disabled = $('#mQuick').disabled = !sig;
}
async function enterRoom(id, mine) {
  if (net || !sig) return; roomId = id; status('Belépés a szobába…');
  if (!mine) { try { await sig.join(id, me.uid); } catch (e) { console.warn(e); status('Ebbe a szobába nem léphetsz be (betelt, vagy privát és nem vagy a gazda barátja).', 'err'); roomId = null; return; } }
  L.pl = []; L.chat = []; L.st = 'lobby'; isHost = false; M = null;
  net = joinRoom({ sig, id, me: me.uid, name: me.name, on: { room: onRoom, role: onRole, peer: onPeer, msg: onMsg, status: (t, k) => { $('#lSt').textContent = t || ''; delete $('#lSt').dataset.w; if (t && k === 'err') toast(t); } } });
  show('lobby'); renderLobby();
}
async function leaveRoom(msg) { const n = net; net = null; roomId = null; room = null; isHost = false; M = null; clearInterval(hostIv); stopTicker(); L.pl = []; if (game()) stopGame(); $('#res').hidden = true; if (n) await n.close(true); show('menu'); status(msg || '', msg ? 'warn' : ''); }
$('#lLeave').onclick = () => leaveRoom();
function onRoom(r) { if (!net) return; if (!r) return void leaveRoom('A szoba megszűnt.'); room = r; renderLobby(); }
let hostIv = 0;
function onRole(h, why) {
  isHost = h;
  if (h) { if (!L.pl.some(p => p.uid === me.uid)) L.pl.unshift({ uid: me.uid, name: me.name, ready: true, team: 0 });
    if (why === 'migrate') { L.pl = L.pl.filter(p => p.uid === me.uid || net.peers().includes(p.uid)); if (M) migrate(); }
    clearInterval(hostIv); hostIv = setInterval(hostBeat, 1000); sendLobby(); }
  else clearInterval(hostIv);
  renderLobby();
}
function onPeer(uid, up) {
  if (isHost) {
    if (!up) { L.pl = L.pl.filter(p => p.uid !== uid); if (M) { const pid = M.cfg.players.findIndex(p => p.uid === uid) + 1; if (pid > 0) M.q.push({ t: 'ai', p: pid, on: true }); } sendLobby(); }
  } else if (up) sendHost({ e: 'hi', name: me.name });
}
const sendHost = m => net && net.send(JSON.stringify(m), true);
const bcast = m => net && net.broadcast(JSON.stringify(m), true);
function sendLobby() { if (!isHost || !net) return; bcast({ e: 'lobby', cfg: L.cfg, pl: L.pl, st: L.st, cd: L.cdEnd ? Math.max(0, L.cdEnd - Date.now()) : 0 }); renderLobby(); }
/* gazda: másodpercenként – visszaszámlálás a nyilvános szobában, a szoba frissen tartása */
let beatN = 0;
function hostBeat() {
  if (!isHost || !net || !room) return; beatN++;
  if (beatN % 50 === 0) sig.update(roomId, {}).catch(() => {});           // updatedAt frissítése: a lista így tudja, hogy él a szoba
  if (L.st !== 'lobby' || !room.pub) return;
  const hum = L.pl.length, full = hum >= L.cfg.max;
  // nyilvános szoba: már egy emberrel is elindul fél perc múlva (botokkal), a többiek az első 3 percben még beléphetnek
  if (hum >= 1) { if (!L.cdEnd) { L.cdEnd = Date.now() + (full ? 5000 : hum >= 2 ? 20000 : 30000); sendLobby(); } else if (full && L.cdEnd - Date.now() > 5000) { L.cdEnd = Date.now() + 5000; sendLobby(); } }
  else if (L.cdEnd) { L.cdEnd = 0; sendLobby(); }
  if (L.cdEnd && Date.now() >= L.cdEnd) { L.cdEnd = 0; startMatch(); }
  else if (L.cdEnd) renderLobby();
}

/* ---------- váróterem felülete ---------- */
function fillSelects() {
  if ($('#lMap').options.length) return;
  $('#lMap').innerHTML = Object.entries(CSOPORT).map(([k, n]) => `<optgroup label="${T(n)}">${TERKEPEK.filter(m => m.cs === k).map(m => `<option value="${m.id}">${esc(m.n)}</option>`).join('')}</optgroup>`).join('');
  $('#lMax').innerHTML = [2, 3, 4, 5, 6, 8, 10, 12, 14, 16].map(n => `<option value="${n}">${n} fő</option>`).join('');
  $('#lQuick').innerHTML = QUICK.map((t, i) => `<button class="b sm" data-q="${i}">${esc(t)}</button>`).join('');
}
function renderLobby() {
  if ($('#lobby').hidden && !net) return; fillSelects(); const c = L.cfg, pub = room ? !!room.pub : c.vis === 'pub';
  $('#lSub').textContent = T((pub ? 'NYILVÁNOS' : 'PRIVÁT') + (room ? ' · {0} · GAZDA: {1}' : ' · {0}'), { 0: T(mapOf(c.map).n).toUpperCase(), 1: room ? room.hostName : '' });
  $('#lCnt').textContent = L.pl.length + ' / ' + c.max;
  $('#lPl').innerHTML = L.pl.map(p => `<div class="p${p.ready ? ' rdy' : ''}"><i style="background:${['#4aa8ff', '#ff5a4d', '#5ee08a', '#e8b656'][(p.team || 0) % 4]}"></i><b>${esc(p.name)}</b><small>${room && p.uid === room.host ? 'GAZDA' : pub ? '' : p.ready ? 'KÉSZ' : 'vár'}</small>${isHost && p.uid !== me.uid ? `<button class="b sm" data-kick="${esc(p.uid)}" title="Kirúgás">✕</button>` : ''}</div>`).join('') || '<div class="mut">Csatlakozás…</div>';
  $('#lTeamRow').hidden = !c.teams; $('#lTeams').innerHTML = c.teams ? Array.from({ length: c.teams }, (_, t) => `<button class="b sm${(L.pl.find(p => p.uid === me.uid) || {}).team === t ? ' on' : ''}" data-team="${t}">${['Kék', 'Piros', 'Zöld', 'Arany'][t]}</button>`).join('') : '';
  $('#lHost').hidden = !isHost; $('#lChatBox').hidden = pub; $('#lQuickBox').hidden = !pub;
  $('#lChat').innerHTML = L.chat.map(m => `<div><b>${esc(m.n)}:</b> ${esc(m.m)}</div>`).join(''); $('#lChat').scrollTop = 1e6;
  if (isHost) { $('#lMap').value = c.map; $('#lMax').value = c.max; $('#lBots').checked = c.bots; $('#lBotN').value = c.botN; $('#lBotV').textContent = c.botN; $('#lDiff').value = c.diff; $('#lMode').value = c.teams; $('#lGold').value = c.gold; $('#lBombs').checked = c.bombs; $('#lNev').value = c.nevMod || 'ceg'; $('#lTrN').value = c.tribes || 0; $('#lTrV').textContent = c.tribes || 0; $('#lVis').value = pub ? 'pub' : 'priv';
    $('#lLink').value = location.origin + '/app.html#/arcade/' + GAME + '.' + roomId; }
  const wait = pub ? 0 : L.pl.filter(p => p.uid !== me.uid && !p.ready).length;
  $('#lStart').hidden = !isHost; $('#lStart').disabled = wait > 0 || (L.pl.length < 2 && !c.bots) || L.st !== 'lobby';
  $('#lReady').hidden = isHost || pub; const mine = L.pl.find(p => p.uid === me.uid); $('#lReady').textContent = T(mine && mine.ready ? 'Mégsem' : 'Kész');
  const cd = L.cdEnd ? Math.ceil((L.cdEnd - Date.now()) / 1000) : 0;
  $('#lInfo').innerHTML = T('Térkép: <b>{0}</b> · {1} · botok: {2} · bombák: {3}', { 0: esc(T(mapOf(c.map).n)), 1: c.teams ? T(c.teams + ' csapat') : T('mindenki mindenki ellen'), 2: (c.bots ? c.botN + ' (' + T(['könnyű', 'közepes', 'nehéz'][c.diff]) + ')' : T('nincsenek')) + ' + ' + (c.tribes || 0) + ' ' + T('törzs'), 3: T(c.bombs ? 'igen' : 'nem') })
    + (pub ? `<br>${cd > 0 ? T('<b style="color:#ffe29a">Indulás {0} mp múlva</b>', { 0: cd }) : T(L.st === 'play' ? 'A meccs már megy.' : 'Még egy játékosra várunk az indulás előtt – vagy a gazda most is indíthatja.')}` : '');
  if (!$('#lSt').textContent || $('#lSt').dataset.w) { $('#lSt').textContent = isHost && wait ? T('{0} játékos még nem kész…', { 0: wait }) : ''; $('#lSt').dataset.w = 1; }
}
async function renderFriends() { if (!isHost) return; const fr = await loadFriends(); $('#lFr').innerHTML = fr.length ? fr.slice(0, 30).map(f => `<span class="pill" style="font-size:12px">${esc(f.name)}</span>`).join('') + '<span class="mut" style="font-size:12px">– a barátaid a menüben látják a szobát</span>' : '<span class="mut">Küldd el a linket – privát szobába a barátaid léphetnek be.</span>'; }
function hostSet(p) { if (!isHost) return; Object.assign(L.cfg, p); const vis = L.cfg.vis;
  sig.update(roomId, { ...roomDoc(), pub: vis === 'pub' }).catch(e => { console.warn(e); toast('Nem sikerült menteni a beállítást.'); }); sendLobby(); }
$('#lMap').onchange = e => { const id = e.target.value; hostSet({ map: id, botN: mapOf(id).bot }); loadMap(id).then(m => { if (L.cfg.map === id) hostSet({ tribes: torzsAjanlott(landOf(m)) }); }).catch(() => {}); };
$('#lTrN').oninput = e => { $('#lTrV').textContent = e.target.value; }; $('#lTrN').onchange = e => hostSet({ tribes: +e.target.value });
$('#lMax').onchange = e => { const v = +e.target.value; if (v < L.pl.length) { toast('Ennyien már bent vannak.'); return renderLobby(); } hostSet({ max: v }); };
$('#lBots').onchange = e => hostSet({ bots: e.target.checked });
$('#lBotN').oninput = e => { $('#lBotV').textContent = e.target.value; }; $('#lBotN').onchange = e => hostSet({ botN: +e.target.value });
$('#lDiff').onchange = e => hostSet({ diff: +e.target.value }); $('#lMode').onchange = e => hostSet({ teams: +e.target.value });
$('#lGold').onchange = e => hostSet({ gold: +e.target.value }); $('#lBombs').onchange = e => hostSet({ bombs: e.target.checked });
$('#lVis').onchange = e => hostSet({ vis: e.target.value });
$('#lNev').onchange = e => hostSet({ nevMod: e.target.value });
$('#lCopy').onclick = () => { navigator.clipboard?.writeText($('#lLink').value).then(() => toast('Link a vágólapon.'), () => { $('#lLink').select(); }); };
$('#lPl').onclick = e => { const b = e.target.closest('[data-kick]'); if (!b || !isHost) return; const uid = b.dataset.kick; L.pl = L.pl.filter(p => p.uid !== uid); net.sendTo(uid, JSON.stringify({ e: 'kick' }), true); setTimeout(() => net && net.kick(uid), 300);
  sig.update(roomId, { members: (room.members || []).filter(u => u !== uid) }).catch(() => {}); sendLobby(); };
$('#lTeams').onclick = e => { const b = e.target.closest('[data-team]'); if (!b) return; const t = +b.dataset.team; if (isHost) { const p = L.pl.find(p => p.uid === me.uid); if (p) p.team = t; sendLobby(); } else sendHost({ e: 'me', team: t }); };
$('#lReady').onclick = () => { const p = L.pl.find(q => q.uid === me.uid); sendHost({ e: 'me', ready: !(p && p.ready) }); };
const sendChat = () => { const v = $('#lMsg').value.trim().slice(0, 140); if (!v || !net) return; $('#lMsg').value = ''; if (isHost) { L.chat.push({ n: me.name, m: v }); L.chat = L.chat.slice(-40); bcast({ e: 'chat', n: me.name, m: v }); renderLobby(); } else sendHost({ e: 'chat', m: v }); };
$('#lSend').onclick = sendChat; $('#lMsg').onkeydown = e => { if (e.key === 'Enter') sendChat(); };
$('#lQuick').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; const m = +b.dataset.q; if (isHost) lobbyQuick(me.name, m); else sendHost({ e: 'lq', m }); };
function lobbyQuick(n, m) { L.chat.push({ n, m: QUICK[m] }); L.chat = L.chat.slice(-40); bcast({ e: 'chat', n, m: QUICK[m] }); renderLobby(); $('#lChatBox').hidden = false; }
$('#lStart').onclick = () => startMatch();

/* =================================================================== üzenetek */
const rate = {};
const limited = (uid, ms) => { const t = Date.now(); if (rate[uid] && t - rate[uid] < ms) return true; rate[uid] = t; return false; };
let snapBuf = null;
function onMsg(from, d) {
  if (typeof d !== 'string') return; let m; try { m = JSON.parse(d); } catch (_) { return; }
  if (isHost) {
    if (m.e === 'hi') { let p = L.pl.find(q => q.uid === from); if (!p) { p = { uid: from, ready: false, team: L.pl.length % Math.max(1, L.cfg.teams || 1) }; L.pl.push(p); } p.name = String(m.name || 'Tag').slice(0, 24);
      if (M) { // meccs közben érkezett: visszatérő játékos vagy néző
        const pid = M.cfg.players.findIndex(q => q.uid === from) + 1;
        if (pid > 0) { M.q.push({ t: 'ai', p: pid, on: false }); net.sendTo(from, JSON.stringify({ e: 'start', cfg: M.cfg, late: 1 }), true); sendSnap(from); }
        else if (game() && game().tick - (game().t0 || 0) < 1700 && !game().over) {   // új játékos az első 3 percben: játékosként lép be
          M.q.push({ t: 'join', p: 0, uid: from, name: p.name, team: (M.cfg.players.filter(q => q.human).length) % Math.max(1, M.cfg.teams || 1) });
          M.joinWait = M.joinWait || []; M.joinWait.push(from); }
        else { net.sendTo(from, JSON.stringify({ e: 'start', cfg: M.cfg, late: 1 }), true); sendSnap(from); } }
      sendLobby(); }
    else if (m.e === 'me') { const p = L.pl.find(q => q.uid === from); if (p) { if (m.ready != null) p.ready = !!m.ready; if (m.team != null && L.cfg.teams) p.team = (m.team | 0) % L.cfg.teams; sendLobby(); } }
    else if (m.e === 'chat') { if (room && room.pub || limited(from, 800)) return; const p = L.pl.find(q => q.uid === from); const t = String(m.m || '').slice(0, 140).trim(); if (!p || !t) return; L.chat.push({ n: p.name, m: t }); L.chat = L.chat.slice(-40); bcast({ e: 'chat', n: p.name, m: t }); renderLobby(); }
    else if (m.e === 'lq') { const p = L.pl.find(q => q.uid === from); if (p && QUICK[m.m] && !limited(from, 1500)) lobbyQuick(p.name, m.m | 0); }
    else if (m.e === 'c' && M) { const pid = M.cfg.players.findIndex(q => q.uid === from) + 1; if (pid > 0 && m.c && typeof m.c.t === 'string' && M.q.length < 400) M.q.push({ ...m.c, p: pid }); }
    else if (m.e === 'q' && M) { const pid = M.cfg.players.findIndex(q => q.uid === from) + 1; if (pid > 0 && QUICK[m.m] && !limited(from, 2000)) { const o = { e: 'q', f: pid, m: m.m | 0, to: m.to | 0 }; bcast(o); chatIn(o.f, o.m, o.to); } }
    else if (m.e === 'pg' && M) { const pid = M.cfg.players.findIndex(q => q.uid === from) + 1; if (pid > 0 && !limited('pg' + from, 900)) { const o = { e: 'pg', f: pid, c: m.c | 0, k: m.k | 0 }; bcast(o); pingIn(o.f, o.c, o.k); } }
    else if (m.e === 'h' && M) { const mine = M.hashes.get(m.n); if (mine != null && mine !== m.h) { console.warn('deszinkron', from, m.n); sendSnap(from); } }
    else if (m.e === 'need' && M) { const l = M.hist.filter(t => t[0] >= m.n); if (l.length && l[0][0] === m.n) net.sendTo(from, JSON.stringify({ e: 'tt', l }), true); else sendSnap(from); }
    else if (m.e === 'have' && M && M.mig) { for (const t of m.l || []) if (t[0] > M.n && !M.mig.has(t[0])) M.mig.set(t[0], t[1]); }
    return;
  }
  // vendég
  if (m.e === 'lobby') { L.cfg = m.cfg; L.pl = m.pl; L.st = m.st; L.cdEnd = m.cd ? Date.now() + m.cd : 0; renderLobby(); }
  else if (m.e === 'chat') { L.chat.push({ n: m.n, m: m.m }); L.chat = L.chat.slice(-40); renderLobby(); }
  else if (m.e === 'kick') leaveRoom('A gazda kirúgott a szobából.');
  else if (m.e === 'start') beginMatch(m.cfg, !!m.late);
  else if (m.e === 't' && M) gotTurns([[m.n, m.c]]);
  else if (m.e === 'tt' && M) gotTurns(m.l);
  else if (m.e === 'q' && M) chatIn(m.f, m.m, m.to);
  else if (m.e === 'pg' && M) pingIn(m.f, m.c, m.k);
  else if (m.e === 'sn' && M) { if (!snapBuf || snapBuf.id !== m.id) snapBuf = { id: m.id, p: [], k: m.k }; snapBuf.p[m.i] = m.d;
    if (snapBuf.p.filter(x => x != null).length === snapBuf.k) { let s; try { s = JSON.parse(snapBuf.p.join('')); } catch (e) { console.warn(e); } snapBuf = null; if (s) applySnap(s); } }
  else if (m.e === 'mig' && M) { net.send(JSON.stringify({ e: 'have', l: M.hist.filter(t => t[0] > m.n) }), true); }
  else if (m.e === 'end') { backToLobbyGuest(); }
}

/* =================================================================== online meccs */
async function startMatch() {
  if (!isHost || L.st !== 'lobby') return; L.st = 'play'; L.cdEnd = 0;
  const c = L.cfg, hum = L.pl.map(p => ({ uid: p.uid, name: p.name, team: p.team }));
  const cfg = await makeCfg({ map: c.map, humans: hum, bots: c.bots, botN: c.botN, diff: c.diff, teams: c.teams, gold: c.gold, bombs: c.bombs, spawnTicks: 12 * TPS, tribes: c.tribes || 0, nevMod: c.nevMod || 'ceg' });
  sig.update(roomId, { state: 'play' }).catch(() => {});
  bcast({ e: 'start', cfg }); sendLobby(); beginMatch(cfg, false);
}
async function beginMatch(cfg, late) {
  let map; try { map = await loadMap(cfg.map); } catch (e) { toast('Nem sikerült betölteni a térképet.'); return; }
  const pid = cfg.players.findIndex(p => p.uid === me.uid) + 1;
  M = { cfg, n: 0, hist: [], buf: new Map(), pid, q: [], hashes: new Map(), late, mig: null, ratings: {} };
  REC = { v: 1, cfg, pid: pid || 1, t: [], len: 0, at: Date.now(), mp: true };
  for (const p of cfg.players) if (p.uid && p.human) getStats(p.uid).then(s => { if (M) M.ratings[p.uid] = s.rating; });
  show(null); $('#res').hidden = true; posted = 0;
  startGame({ map, cfg, pid: pid || -1, mp: true, labels: await labelsFor(cfg.map),
    ping: (c, k) => { if (!pid) return; if (isHost) { bcast({ e: 'pg', f: pid, c, k }); pingIn(pid, c, k); } else sendHost({ e: 'pg', c, k }); },
    report: (uid, name, why) => report(uid, name, why),
    send: c => { if (!pid) return; if (isHost) M.q.push({ ...c, p: pid }); else sendHost({ e: 'c', c }); },
    quick: (m, to) => { if (isHost) { const o = { e: 'q', f: pid, m, to }; bcast(o); chatIn(pid, m, to); } else sendHost({ e: 'q', m, to }); },
    onTick: n => { if (isHost && M && M.joinWait && M.joinWait.length) { const w = M.joinWait.splice(0); for (const uid of w) if (M.cfg.players.some(q => q.uid === uid)) { net.sendTo(uid, JSON.stringify({ e: 'start', cfg: M.cfg, late: 1 }), true); setTimeout(() => sendSnap(uid), 300); } } },
    onHash: (n, h) => { if (isHost) { M.hashes.set(n, h); if (M.hashes.size > 40) M.hashes.delete(M.hashes.keys().next().value); } else sendHost({ e: 'h', n, h }); },
    onQuit: () => { postScore(); saveRec(); leaveRoom(); },
    onEnd: r => { postScore(r.pts); saveRec(); if (r.over || r.dead) saveStats(r); } });
  if (!pid) toast('Nézőként csatlakoztál – a meccs már megy.');
  if (isHost) startTicker();
}
/* gazda: a körök ütemezése egy workerben futó órával (a háttérbe tett lap időzítőit a böngésző lelassítja, a workerét nem) */
let ticker = null;
function startTicker() {
  stopTicker();
  ticker = new Worker(URL.createObjectURL(new Blob([`let t=0;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),${1000 / TPS})}`], { type: 'text/javascript' })));
  ticker.onmessage = () => hostTurn(); ticker.postMessage(1);
}
function stopTicker() { if (ticker) { ticker.terminate(); ticker = null; } }
function hostTurn() {
  if (!M || !isHost || M.mig) return;
  const n = ++M.n, c = M.q.splice(0); M.hist.push([n, c]); if (M.hist.length > 600) M.hist.splice(0, M.hist.length - 600);
  bcast({ e: 't', n, c }); feedTurns([[n, c]]); rec([n, c]);
}
function gotTurns(l) {
  for (const [n, c] of l) if (n > M.n) M.buf.set(n, c);
  const out = []; while (M.buf.has(M.n + 1)) { const n = ++M.n, c = M.buf.get(n); M.buf.delete(n); M.hist.push([n, c]); out.push([n, c]); rec([n, c]); }
  if (M.hist.length > 600) M.hist.splice(0, M.hist.length - 600);
  feedTurns(out);
  if (M.buf.size > 20 && !M.asked) { M.asked = true; sendHost({ e: 'need', n: M.n + 1 }); setTimeout(() => { if (M) M.asked = false; }, 3000); }
}
async function sendSnap(uid) {
  if (!M) return; const s = await saveState(); if (!s || !net) return; const txt = JSON.stringify(s), K = 60000, k = Math.ceil(txt.length / K), id = Math.random().toString(36).slice(2, 8);
  for (let i = 0; i < k; i++) net.sendTo(uid, JSON.stringify({ e: 'sn', id, i, k, d: txt.slice(i * K, (i + 1) * K) }), true);
}
function applySnap(s) {
  if (!M) return; loadState(s); M.n = s.tick; M.hist = M.hist.filter(t => t[0] <= s.tick);
  const rest = [...M.buf.keys()].filter(n => n > s.tick).sort((a, b) => a - b); M.buf = new Map(rest.map(n => [n, M.buf.get(n)])); gotTurns([]);
}
/* gazdaváltás: bekérjük a társaktól a nálunk még nem lévő köröket, aztán folytatjuk */
function migrate() {
  M.mig = new Map(); bcast({ e: 'mig', n: M.n });
  setTimeout(() => { if (!M) return; const l = []; let n = M.n; while (M.mig.has(n + 1)) { l.push([n + 1, M.mig.get(n + 1)]); n++; }
    M.mig = null; for (const t of l) { M.n = t[0]; M.hist.push(t); rec(t); bcast({ e: 't', n: t[0], c: t[1] }); } feedTurns(l);
    // a kiesett gazda játékosát bot veszi át
    for (const [i, p] of M.cfg.players.entries()) if (p.uid && p.uid !== me.uid && !net.peers().includes(p.uid)) M.q.push({ t: 'ai', p: i + 1, on: true });
    startTicker(); toast('Te lettél a gazda.'); }, 1500);
}
function backToLobby() {   // gazda: új meccs ugyanabban a szobában
  if (!isHost) return; stopTicker(); stopGame(); M = null; $('#res').hidden = true; L.st = 'lobby'; L.cdEnd = 0; for (const p of L.pl) p.ready = p.uid === me.uid;
  sig.update(roomId, { state: 'lobby' }).catch(() => {}); bcast({ e: 'end' }); sendLobby(); show('lobby'); renderFriends();
}
function backToLobbyGuest() { stopGame(); M = null; $('#res').hidden = true; show('lobby'); renderLobby(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#lobby') && !$('#lobby').hidden) { renderLobby(); renderFriends(); } });
new MutationObserver(() => { if (!$('#lobby').hidden) renderFriends(); }).observe($('#lobby'), { attributes: true, attributeFilter: ['hidden'] });

if (LANG === 'en') document.title = T('HGWS Locsolófront – HGWS Arcade');
boot();
window.__lf = { game, M: () => M, net: () => net };   // konzolos hibakereséshez
