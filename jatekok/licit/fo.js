/* HGWS LICIT – menü, megjelenítés, hang, bot-meccs és online (gazda-hiteles: a gazda futtatja az árverést, a vendég a lépéseit küldi). */
import { ujJatek, lep, tovabb, botLep, minLicit, lap, pontszam, HELYEK, STATOK, RITKA, LEPES, IDO } from './jatek.js?v=202612111549';
import { joinRoom, localSignal, fireSignal } from '../../js/net.js?v=202612111549';

const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), LOCAL = Q.has('local'), GAME = 'licit', HK = 'hgws-licit-hang', BK = 'hgws-licit-best', SK = 'hgws-licit-szint';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BOTOK = ['Licit Laci', 'Kalapács Kata', 'Árverés Ármin'], SZINT = ['Kezdő', 'Profi', 'Mester'], SZORZO = [.6, 1, 1.5];
const HN = Object.fromEntries(HELYEK.map(h => [h[0], h])), SN = Object.fromEntries(STATOK.map(s => [s[0], s]));
const lap0 = $('#lap'), ft = n => '💧 ' + Math.round(n).toLocaleString('hu-HU');
let S = null, en = 0, mod = 'menu', hatarido = 0, tobblet = 0, botT = 0, tovT = 0, szint = +(localStorage.getItem(SK) ?? 1), dontoJel = 0, elozo = { i: -1, v: -1, ar: 0, fazis: '' }, kuldve = false;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2800); }

/* ---------------------------------------------------------------- hang */
const Hang = { on: localStorage.getItem(HK) !== '0', c: null,
  init() { if (this.c || !this.on) return; try { this.c = new (window.AudioContext || window.webkitAudioContext)(); this.ki = this.c.createGain(); this.ki.gain.value = .45; this.ki.connect(this.c.destination); const n = this.c.sampleRate * .4, b = this.c.createBuffer(1, n, this.c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.zaj = b; } catch (_) { this.c = null; } },
  hang(f, d, tip = 'sine', g = .25, f2, k = 0) { if (!this.c) return; const c = this.c, o = c.createOscillator(), a = c.createGain(), t = c.currentTime + k; o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a); a.connect(this.ki); o.start(t); o.stop(t + d + .02); },
  puff(g, d = .1, k = 0) { if (!this.c) return; const c = this.c, s = c.createBufferSource(), a = c.createGain(), t = c.currentTime + k; s.buffer = this.zaj; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(a); a.connect(this.ki); s.start(t); s.stop(t + d); },
  licit(ar) { this.hang(380 + Math.min(900, ar * 1.6), .12, 'triangle', .3); this.hang(760 + Math.min(900, ar * 1.6), .08, 'sine', .12, 0, .05); },
  passz() { this.hang(220, .22, 'sine', .22, 110); },
  kalapacs() { for (const k of [0, .16]) { this.hang(190, .12, 'square', .3, 70, k); this.puff(.5, .07, k); } },
  uj() { this.hang(520, .1, 'sine', .15); this.hang(780, .14, 'sine', .15, 0, .08); },
  ketyeg() { this.hang(1100, .04, 'square', .08); },
  pont(en) { this.hang(en ? 660 : 300, .18, 'triangle', .25, en ? 990 : 200); },
  veg(gy) { (gy ? [523, 659, 784, 1047] : [392, 330, 262]).forEach((f, i) => this.hang(f, .35, 'triangle', .28, 0, i * .14)); },
  valt() { this.on = !this.on; localStorage.setItem(HK, this.on ? '1' : '0'); if (this.on) this.init(); else if (this.c) { this.c.close(); this.c = null; } } };
addEventListener('pointerdown', () => { Hang.init(); if (Hang.c && Hang.c.state === 'suspended') Hang.c.resume(); }, true); addEventListener('keydown', () => Hang.init(), true);

/* ---------------------------------------------------------------- háttér: felszálló buborékok */
{ const c = $('#hatter'), x = c.getContext('2d'); let W, H; const B = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 9, v: .02 + Math.random() * .05, f: Math.random() * 6 }));
  const meret = () => { W = c.width = innerWidth; H = c.height = innerHeight; }; addEventListener('resize', meret); meret(); let t0 = 0;
  (function rajz(t) { const dt = Math.min(.05, (t - t0) / 1000 || 0); t0 = t; const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c2742'); g.addColorStop(1, '#050d1a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (const b of B) { b.y -= b.v * dt; if (b.y < -.05) { b.y = 1.05; b.x = Math.random(); } const px = (b.x + Math.sin(t / 1400 + b.f) * .012) * W, py = b.y * H; x.beginPath(); x.arc(px, py, b.r, 0, 6.3); x.fillStyle = 'rgba(90,180,240,.10)'; x.fill(); x.strokeStyle = 'rgba(140,210,255,.22)'; x.lineWidth = 1; x.stroke(); }
    requestAnimationFrame(rajz); })(0); }

/* ---------------------------------------------------------------- megjelenítés */
const ell = () => 1 - en, hiteles = () => mod === 'bot' || mod === 'host';
function jatekosHtml(i) { const J = S.j[i], O = S.j[1 - i], st = h => S.mai[h];
  const helyek = HELYEK.map(([h, n, jel]) => { const k = J.csapat[h], o = O.csapat[h], a = k ? k[st(h)] : 0, b = o ? o[st(h)] : 0; return `<div class="hely ${k ? 'van' : ''} ${k && a > b ? 'jo' : ''} ${o && b > a ? 'rossz' : ''}" data-h="${h}" title="${esc(k ? k.nev : n)}">${k ? `${k.jel}<b>${a}</b>` : `<em>${jel}</em>${esc(n)}`}</div>`; }).join('');
  const kul = J.kulon.map(k => `<div class="hely van kul" title="${k === 'aranyeso' ? 'Aranyeső' : 'Vízügyi Razzia'}">${k === 'aranyeso' ? '🌟' : '🚨'}</div>`).join('');
  return `<div class="nev">${esc(J.nev)}${J.bot != null ? `<small>${SZINT[J.bot]} bot</small>` : i === en ? '<small>te</small>' : ''}</div><div class="penz" id="p${i}">${ft(J.penz)}</div><div class="csapat">${helyek}${kul}</div>`; }
function kartyaHtml(k) { const st = k.kulon ? null : S.mai[k.hely], R = RITKA[k.ritka], J = S.j[en], O = S.j[ell()];
  const statok = k.kulon ? '' : STATOK.map(([s, n, jel]) => `<div class="stat ${s === st ? 'dont' : ''}"><span>${jel} ${n}</span><u><i style="width:${k[s]}%"></i></u><b>${k[s]}</b></div>`).join('');
  const hason = k.kulon ? '' : `<div class="hason">Nálad: ${J.csapat[k.hely] ? J.csapat[k.hely][st] : '–'} · ${esc(O.nev)}: ${O.csapat[k.hely] ? O.csapat[k.hely][st] : '–'}</div>`;
  return `<div class="lapk r${k.ritka}"><div class="fent"><span>${k.kulon ? 'Különlegesség' : esc(HN[k.hely][1])}</span><span>${R[1]}</span></div><div class="kep">${k.jel}</div><div><h2>${esc(k.nev)}</h2><p>${esc(k.szoveg)}</p></div><div>${statok}${hason}</div></div>`; }
function rajz() {
  if (!S) return; const a = S.akt, k = lap(S), ujTetel = elozo.i !== S.i;
  $('#j0').innerHTML = jatekosHtml(en); $('#j1').innerHTML = jatekosHtml(ell());
  $('#j0').classList.toggle('soron', S.fazis === 'licit' && a.soron === en); $('#j1').classList.toggle('soron', S.fazis === 'licit' && a.soron === ell());
  $('#kor').innerHTML = `TÉTEL<b>${Math.min(S.i + 1, S.tetelek.length)}/${S.tetelek.length}</b>`;
  $('#mai').innerHTML = '<h3>MA EZ DÖNT</h3>' + HELYEK.map(([h, n, jel]) => `<div class="maisor ${!k.kulon && k.hely === h ? 'most' : ''}"><span>${jel} ${n}</span><span>${SN[S.mai[h]][2]} ${SN[S.mai[h]][1]}</span></div>`).join('') + '<div class="maisor"><span>💰 Kassza</span><span>a több pénz</span></div>';
  $('#sor').innerHTML = '<h3>KÖVETKEZIK</h3>' + S.tetelek.map((t, x) => x <= S.i ? '' : `<div class="kov r${t.ritka}"><i>${t.jel}</i><span>${esc(t.nev)}<small>${t.kulon ? 'Különlegesség' : HN[t.hely][1]}</small></span><b>${t.kulon ? '' : t[S.mai[t.hely]]}</b></div>`).join('');
  const kd = $('#kartya'); if (ujTetel || !kd.firstChild) { kd.innerHTML = kartyaHtml(k); if (S.fazis === 'licit' && S.i > 0) Hang.uj(); }
  // ár és állás
  const vez = a.vezet, cim = S.fazis === 'elkelt' ? (a.nyert < 0 ? 'Senkinek sem kellett' : (a.nyert === en ? 'A tiéd!' : esc(S.j[a.nyert].nev) + ' vitte el')) : vez < 0 ? 'Kikiáltási ár' : vez === en ? 'Te vezetsz' : esc(S.j[vez].nev) + ' vezet';
  $('#ar').innerHTML = `<div class="osszeg ${elozo.i === S.i && elozo.ar !== a.ar ? 'ugrik' : ''}">${ft(a.ar)}</div><small class="${vez === en ? 'en' : vez === ell() ? 'o' : ''}">${cim}</small>`;
  if (elozo.i === S.i && elozo.ar !== a.ar && S.fazis === 'licit') Hang.licit(a.ar);
  if (S.fazis === 'elkelt' && elozo.fazis !== 'elkelt') { Hang.kalapacs(); const b = document.createElement('div'); b.className = 'belyeg' + (a.nyert < 0 ? ' senki' : ''); b.innerHTML = a.nyert < 0 ? '<b>NEM KELT EL</b>' : `<b>ELKELT!<small>${ft(a.ar)} · ${esc(S.j[a.nyert].nev)}</small></b>`; kd.firstChild && kd.firstChild.appendChild(b);
    if (a.nyert >= 0) { const p = $('#p' + (a.nyert === en ? 0 : 1)); p && p.classList.add('csokken'); if (!k.kulon) { const h = document.querySelector(`#j${a.nyert === en ? 0 : 1} .hely[data-h="${k.hely}"]`); h && h.classList.add('uj'); } } }
  gombok(); elozo = { i: S.i, v: S.v, ar: a.ar, fazis: S.fazis };
  $('#jatek').hidden = false; $('#donto').hidden = S.fazis !== 'donto'; if (S.fazis === 'donto' && dontoJel !== S.seed) dontoRajz();
}
function gombok() { const g = $('#gombok'), a = S.akt, m = minLicit(S, en);
  if (S.fazis !== 'licit') { g.innerHTML = '<div id="varakozas">&nbsp;</div>'; return; }
  if (a.soron !== en) { g.innerHTML = `<div id="varakozas">${esc(S.j[ell()].nev)} gondolkodik…</div>`; return; }
  const max = S.j[en].penz; tobblet = Math.max(0, Math.min(tobblet, max - m)); const v = m + tobblet;
  g.innerHTML = `<button class="gb passz" data-g="passz">Passz</button>` + (m ? [5, 25, 50, 100].map(d => `<button class="gb" data-g="+${d}" ${m + tobblet + d > max ? 'disabled' : ''}>+${d}</button>`).join('') + `<button class="gb" data-g="max" ${v >= max ? 'disabled' : ''}>Mind</button><button class="gb licit" data-g="licit">LICIT ${ft(v)}<small>${tobblet ? 'emelés: +' + tobblet : 'legkisebb licit'}</small></button>` : '<div id="varakozas">Nincs elég pénzed emelni.</div>'); }
$('#gombok').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b || !S) return; const g = b.dataset.g, m = minLicit(S, en);
  if (g === 'passz') enLepek({ t: 'passz' }); else if (g === 'licit') enLepek({ t: 'licit', v: m + tobblet }); else if (g === 'max') { tobblet = S.j[en].penz - m; gombok(); } else { tobblet += +g.slice(1); gombok(); } });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !S || mod === 'menu' || !$('#menu').hidden) return; if (S.fazis !== 'licit' || S.akt.soron !== en) return; const m = minLicit(S, en);
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (m) enLepek({ t: 'licit', v: m + tobblet }); } else if (e.code === 'KeyP' || e.code === 'Backspace') enLepek({ t: 'passz' });
  else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code) && m) { tobblet += [5, 25, 50, 100][+e.code.slice(5) - 1]; gombok(); } });
// időcsík
setInterval(() => { const cs = $('#ido'), i = cs.firstElementChild; if (!S || S.fazis !== 'licit') { i.style.transform = 'scaleX(0)'; return; } const k = Math.max(0, Math.min(1, (hatarido - Date.now()) / IDO)); i.style.transform = `scaleX(${k})`; cs.classList.toggle('fogy', k < .3);
  if (k < .3 && k > 0 && S.akt.soron === en) { const mp = Math.ceil(k * IDO / 1000); if (mp !== setInterval.mp) { setInterval.mp = mp; Hang.ketyeg(); } }
  if (hiteles() && Date.now() > hatarido) { lep(S, S.akt.soron, { t: 'passz' }); utan(); } }, 120);

/* döntő: a párbajok egyenként jelennek meg */
function dontoRajz() { dontoJel = S.seed; const V = S.veg, d = $('#donto'), jel = dontoJel, A = en, B = ell(), mx = Math.max(110, ...V.kor.slice(0, 6).flatMap(k => k.e));
  const sor = (k, x) => { const kassza = k.h === 'kassza', nev = i => kassza ? 'megmaradt pénz' : k.lef[i] ? '🚨 <s>' + esc(S.j[i].csapat[k.h].nev) + '</s>' : S.j[i].csapat[k.h] ? S.j[i].csapat[k.h].jel + ' ' + esc(S.j[i].csapat[k.h].nev) : '– üres –', szel = i => kassza ? k.e[i] / 10 : k.e[i] / mx * 100;
    return `<div class="dsor" data-x="${x}"><div class="old ${k.gy === A ? 'gy' : ''}"><span>${nev(A)}</span><div class="sav"><i data-w="${szel(A)}"></i></div><b>${kassza ? ft(k.e[A]) : k.e[A]}</b></div>
      <div class="kozep">${kassza ? '💰 Kassza' : HN[k.h][2] + ' ' + HN[k.h][1]}<small>${kassza ? 'a több pénz nyer' : SN[k.st][2] + ' ' + SN[k.st][1]}</small></div>
      <div class="old j ${k.gy === B ? 'gy' : ''}"><span>${nev(B)}</span><div class="sav"><i data-w="${szel(B)}"></i></div><b>${kassza ? ft(k.e[B]) : k.e[B]}</b></div></div>`; };
  d.innerHTML = `<div class="dlap"><h1><small>A LOCSOLÓVERSENY</small>DÖNTŐ</h1><div class="dfej"><span>${esc(S.j[A].nev)}</span><span><b id="dp0">0</b> : <b id="dp1">0</b></span><span>${esc(S.j[B].nev)}</span></div>${V.kor.map(sor).join('')}<div class="dveg" id="dveg"></div></div>`; d.hidden = false;
  let p = [0, 0]; V.kor.forEach((k, x) => setTimeout(() => { if (jel !== dontoJel || !S) return; const e = d.querySelector(`.dsor[data-x="${x}"]`); e.classList.add('lat'); e.querySelectorAll('i[data-w]').forEach(i => i.style.width = i.dataset.w + '%');
    setTimeout(() => { if (jel !== dontoJel) return; if (k.gy === A) p[0]++; else if (k.gy === B) p[1]++; $('#dp0').textContent = p[0]; $('#dp1').textContent = p[1]; if (k.gy >= 0) Hang.pont(k.gy === A); }, 520); }, 500 + x * 1050));
  setTimeout(() => { if (jel !== dontoJel || !S) return; const gy = V.gy === A, dont = V.gy < 0, pont = pontszam(S, A, mod === 'bot' ? SZORZO[S.j[B].bot ?? 1] : 1.3); Hang.veg(gy);
    const best = +localStorage.getItem(BK) || 0; if (pont > best) localStorage.setItem(BK, pont); if (pont > 0 && !kuldve && window.top !== window) { kuldve = true; parent.postMessage({ hgws: 'score', game: GAME, score: pont }, location.origin); }
    const v = $('#dveg'); v.innerHTML = `<h2 class="${gy ? 'gy' : dont ? '' : 've'}">${gy ? 'GYŐZTÉL!' : dont ? 'DÖNTETLEN' : 'VESZTETTÉL'}</h2><p>${gy ? pont.toLocaleString('hu-HU') + ' pont' + (pont > best ? ' · új rekord' : '') : V.pont[A] === V.pont[B] && !dont ? 'Pontegyenlőség: az erősebb csapat nyert.' : '&nbsp;'}</p>
      <div>${mod === 'kliens' ? '<button class="gb" data-d="kér">Visszavágót kérek</button>' : '<button class="gb licit" data-d="ujra">Visszavágó</button>'}<button class="gb" data-d="menu">Menü</button></div>`; v.classList.add('lat'); }, 500 + V.kor.length * 1050 + 500);
}
$('#donto').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const d = b.dataset.d;
  if (d === 'menu') kilep(); else if (d === 'ujra') { if (mod === 'bot') botMeccs(); else gazdaIndit(); } else if (d === 'kér' && net) { net.send(JSON.stringify({ e: 'ujra' }), true); b.disabled = true; toast('Szóltam a gazdának.'); } });

/* ---------------------------------------------------------------- az árverés menete (bot-meccs és gazda) */
function kezd(nevek, bot, modus, enIdx) { clearTimeout(botT); clearTimeout(tovT); S = ujJatek((Math.random() * 2 ** 31) | 0, nevek, bot); en = enIdx; mod = modus; kuldve = false; dontoJel = 0; tobblet = 0; elozo = { i: -1, v: -1, ar: 0, fazis: '' }; $('#menu').hidden = true; $('#donto').hidden = true; $('#kartya').innerHTML = ''; utan(); }
function utan() {   // minden állapotváltás után: szétküldés, rajz, a következő esemény időzítése
  clearTimeout(botT); clearTimeout(tovT); if (!S) return;
  if (S.fazis === 'licit') { hatarido = Date.now() + IDO; if (elozo.i !== S.i) tobblet = 0; const i = S.akt.soron; if (S.j[i].bot != null) { const v = S.v; botT = setTimeout(() => { if (!S || S.v !== v) return; lep(S, i, botLep(S, i)); utan(); }, 650 + Math.random() * 850); } }
  else if (S.fazis === 'elkelt') tovT = setTimeout(() => { if (!S) return; tovabb(S); utan(); }, 2100);
  if (mod === 'host' && net) for (const u of net.peers()) net.sendTo(u, JSON.stringify({ e: 'st', s: S, bal: Math.max(0, hatarido - Date.now()) }), true);
  rajz();
}
function enLepek(l) { if (!S || S.fazis !== 'licit' || S.akt.soron !== en) return; if (l.t === 'passz') Hang.passz();
  if (hiteles()) { if (lep(S, en, l)) { tobblet = 0; utan(); } } else if (net) { net.send(JSON.stringify({ e: 'lep', l }), true); tobblet = 0; } }
function botMeccs() { halozatZar(); kezd([me.name === 'Vendég' ? 'Te' : me.name, BOTOK[szint]], [null, szint], 'bot', 0); }

/* ---------------------------------------------------------------- online */
let me = { uid: 'vendeg', name: 'Vendég' }, core = null, sig = null, net = null, roomId = null, friends = null, hbT = 0, vendeg = null; const szobak = { pub: [], fr: [] };
async function boot() {
  if (LOCAL) { me = { uid: Q.get('uid') || 'u' + Math.random().toString(36).slice(2, 7), name: Q.get('name') || 'Teszt' }; sig = localSignal('hgws_licit'); return kesz(); }
  try { core = await import('../../js/core.js?v=202612111549'); } catch (e) { console.warn(e); }
  if (!core || core.notConfigured || !core.auth) return kesz();
  core.FB.onAuthStateChanged(core.auth, async u => { if (u && !u.isAnonymous) { me = { uid: u.uid, name: u.displayName || 'Tag' }; try { const s = await core.FB.getDoc(core.FB.doc(core.db, 'users', u.uid)); if (s.exists()) me.name = s.data().name || me.name; } catch (_) {} sig = fireSignal(core.FB, core.db); } else sig = null; kesz(); });
}
let figyel = false;
function kesz() { if (mod === 'menu' && !varok) fomenu(); if (!sig || figyel) return; figyel = true;
  const friss = r => { const t = r.updatedAt && (r.updatedAt.toMillis ? r.updatedAt.toMillis() : +r.updatedAt); return !t || Date.now() - t < 3 * 60e3; }, jo = r => r.game === GAME && r.host !== me.uid && r.members.length < r.max && friss(r), uj = () => { if (mod === 'menu' && !varok) fomenu(); };
  if (LOCAL) sig.list(me.uid, l => { szobak.pub = l.filter(r => jo(r) && r.pub); szobak.fr = l.filter(r => jo(r) && !r.pub); uj(); });
  else { const FB = core.FB; FB.onSnapshot(FB.query(FB.collection(core.db, 'rooms'), FB.where('game', '==', GAME), FB.where('pub', '==', true)), s => { szobak.pub = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(jo); uj(); }, e => console.warn('szobák', e));
    sig.list(me.uid, l => { szobak.fr = l.filter(r => jo(r) && !r.pub); uj(); }); }
  const rid = Q.get('room'); if (rid) belep(rid);
}
async function baratok() { if (friends) return friends; friends = []; if (LOCAL || !core) return friends;
  try { const FB = core.FB, s = await FB.getDocs(FB.query(FB.collection(core.db, 'friends'), FB.where('users', 'array-contains', me.uid))); friends = s.docs.map(d => d.data()).filter(d => d.status === 'accepted').map(d => d.users.find(u => u !== me.uid)).slice(0, 100); } catch (e) { console.warn(e); } return friends; }
let varok = false;
function gyors() { if (!sig) return toast('Az online játékhoz jelentkezz be az oldalon.'); const r = szobak.pub[0]; if (r) return belep(r.id); ujSzoba(true); }
async function ujSzoba(pub) { if (!sig) return toast('Az online játékhoz jelentkezz be az oldalon.'); if (net) return; toast('Szoba nyitása…');
  try { const fr = await baratok(), id = await sig.create({ host: me.uid, hostName: me.name.slice(0, 40), game: GAME, mode: '1v1', map: 'arveres', max: 2, open: true, pub: !!pub, state: 'lobby', members: [me.uid], vis: fr }); await belep(id, true); }
  catch (e) { console.warn(e); toast('Nem sikerült szobát nyitni.'); } }
async function belep(id, sajat) { if (net || !sig) return; if (!sajat) { try { await sig.join(id, me.uid); } catch (e) { console.warn(e); return toast('Ebbe a szobába nem lehet belépni.'); } }
  roomId = id; vendeg = null; varok = true; varoLap(sajat);
  net = joinRoom({ sig, id, me: me.uid, name: me.name, lag: +Q.get('lag') || 0, on: {
    room: r => { if (!r && net) { toast('A szoba megszűnt.'); kilep(); } },
    role: (host, miert) => { if (!host) return; if (miert === 'migrate' && S && mod === 'kliens') { mod = 'host'; S.j[1 - en].bot = 1; S.j[1 - en].nev += ' (bot)'; toast('A másik játékos kilépett – bot fejezi be helyette.'); utan(); } },
    peer: (uid, up) => { if (net.isHost()) { if (!up && uid === vendeg) { vendeg = null; if (S && mod === 'host' && S.fazis !== 'donto') { S.j[1 - en].bot = 1; S.j[1 - en].nev += ' (bot)'; toast('A másik játékos kilépett – bot fejezi be helyette.'); utan(); } else if (S) toast('A másik játékos kilépett.'); } } else if (up) net.send(JSON.stringify({ e: 'hi', name: me.name }), true); },
    msg: (kitol, d) => uzenet(kitol, d), status: (t, k) => { if (t && k === 'err') toast(t); } } });
}
function gazdaIndit() { if (!vendeg) return toast('Nincs kivel játszani – várj egy ellenfélre.'); varok = false; kezd([me.name, vendegNev], [null, null], 'host', 0); sig.update(roomId, { state: 'play', open: false }).catch(() => {}); }
let vendegNev = 'Vendég';
function uzenet(kitol, d) { if (typeof d !== 'string') return; let m; try { m = JSON.parse(d); } catch (_) { return; }
  if (net.isHost()) {
    if (m.e === 'hi') { if (vendeg && vendeg !== kitol) return net.sendTo(kitol, JSON.stringify({ e: 'tele' }), true); vendeg = kitol; vendegNev = String(m.name || 'Vendég').slice(0, 24); toast(vendegNev + ' belépett.'); if (!S || mod !== 'host' || S.fazis === 'donto') gazdaIndit(); else utan(); }
    else if (m.e === 'lep' && kitol === vendeg && S && mod === 'host') { if (lep(S, 1 - en, m.l || {})) utan(); }
    else if (m.e === 'ujra' && kitol === vendeg) toast(vendegNev + ' visszavágót kér.');
    return; }
  if (m.e === 'st') { const elso = mod !== 'kliens' || !S || S.seed !== m.s.seed; S = m.s; en = 1; mod = 'kliens'; varok = false; hatarido = Date.now() + (m.bal || 0); if (elso) { kuldve = false; dontoJel = 0; tobblet = 0; elozo = { i: -1, v: -1, ar: 0, fazis: '' }; $('#kartya').innerHTML = ''; $('#menu').hidden = true; } rajz(); }
  else if (m.e === 'tele') { toast('A szoba megtelt.'); kilep(); }
}
function halozatZar() { if (net) { const n = net; net = null; n.close(true).catch(() => {}); } roomId = null; vendeg = null; varok = false; }
function kilep() { clearTimeout(botT); clearTimeout(tovT); halozatZar(); S = null; mod = 'menu'; dontoJel = 0; $('#jatek').hidden = true; $('#donto').hidden = true; fomenu(); }
function link() { const cim = location.origin + location.pathname + '?room=' + roomId; (navigator.clipboard ? navigator.clipboard.writeText(cim) : Promise.reject()).then(() => toast('Link a vágólapon.'), () => toast(cim)); }
setInterval(() => { if (net && net.isHost() && roomId && ++hbT % 2 === 0) sig.update(roomId, {}).catch(() => {}); }, 30e3);
addEventListener('pagehide', () => { if (net) net.close(true); });

/* ---------------------------------------------------------------- menü */
function fomenu() { mod = 'menu'; const best = +localStorage.getItem(BK) || 0, sz = [...szobak.pub, ...szobak.fr];
  lap0.innerHTML = `<h1><small>💧 HGWS</small>LI<span>CIT</span></h1><p>Árverezz szivattyúra, locsolófejre, szerelőre – a döntőben a jobb brigád nyer.${best ? ` Rekordod: ${best.toLocaleString('hu-HU')} pont.` : ''}</p>
    <button class="mg fo" data-m="bot">Bot ellen<small>${BOTOK[szint]}</small></button><div class="szintek">${SZINT.map((n, i) => `<button class="mg ${i === szint ? 'akt' : ''}" data-m="szint${i}">${n}</button>`).join('')}</div>
    <h3>ONLINE</h3><button class="mg" data-m="gyors">Gyors meccs<small>${sig ? (szobak.pub.length ? szobak.pub.length + ' szoba vár' : 'bárki ellen') : 'bejelentkezés kell'}</small></button><button class="mg" data-m="barat">Meccs egy baráttal<small>${sig ? 'meghívó linkkel' : 'bejelentkezés kell'}</small></button>
    ${sz.map(r => `<button class="mg" data-m="be:${esc(r.id)}">${esc(r.hostName)} szobája<small>belépés</small></button>`).join('')}
    <h3>EGYÉB</h3><button class="mg" data-m="szab">Szabályok</button><button class="mg" data-m="hang">Hang<small>${Hang.on ? 'be' : 'ki'}</small></button>${window.top !== window ? '' : '<button class="mg" data-m="vissza">Vissza az Arcade-ba</button>'}`;
  $('#menu').hidden = false; }
function varoLap(sajat) { lap0.innerHTML = `<h1><small>💧 HGWS</small>LI<span>CIT</span></h1><p>${sajat ? 'A szoba nyitva. Amint belép valaki, indul az árverés.' : 'Csatlakozás a szobához…'}</p>${sajat ? '<button class="mg fo" data-m="link">Meghívó link másolása</button>' : ''}<button class="mg" data-m="megse">Mégse</button>`; $('#menu').hidden = false; }
function szabalyok() { lap0.innerHTML = `<h1><small>💧 HGWS</small>SZABÁLYOK</h1><div class="szab">
    <div>Mindketten <b>💧 1000</b>-rel indultok, és <b>14 tételre</b> licitáltok: hat helyre (szivattyú, locsolófej, tömlő, tartály, jármű, szerelő) két-két lap jön, plusz két különlegesség.</div>
    <div>Felváltva emeltek. Aki <b>passzol</b>, lemond a tételről; a másik a kimondott áron viszi el. Egy helyen a jobbik lapod számít.</div>
    <div>A bal oldali tábla mutatja, <b>ma melyik tulajdonság dönt</b> az egyes helyeken – csak az számít a döntőben.</div>
    <div>A <b>döntő</b> hét párbaj: a hat hely lapjai, és hetedikként a <b>megmaradt kassza</b>. Több megnyert párbaj nyer.</div>
    <div>🌟 <b>Aranyeső</b>: minden lapod +10. 🚨 <b>Vízügyi Razzia</b>: az ellenfél legerősebb lapja kiesik.</div>
    <div>Billentyűk: <b>Szóköz</b> licit, <b>1–4</b> emelés, <b>P</b> passz.</div></div><button class="mg" data-m="menu">Vissza</button>`; }
lap0.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m;
  if (m === 'bot') botMeccs(); else if (m.startsWith('szint')) { szint = +m.slice(5); localStorage.setItem(SK, szint); fomenu(); } else if (m === 'gyors') gyors(); else if (m === 'barat') ujSzoba(false); else if (m.startsWith('be:')) belep(m.slice(3));
  else if (m === 'szab') szabalyok(); else if (m === 'hang') { Hang.valt(); fomenu(); } else if (m === 'vissza') location.href = '../../arcade.html'; else if (m === 'menu') (S ? ($('#menu').hidden = true) : fomenu()); else if (m === 'link') link(); else if (m === 'megse') kilep(); else if (m === 'folyt') $('#menu').hidden = true; else if (m === 'felad') kilep(); });
$('#bMenu').addEventListener('click', () => { lap0.innerHTML = `<h1><small>💧 HGWS</small>LI<span>CIT</span></h1><button class="mg fo" data-m="folyt">Folytatás</button><button class="mg" data-m="szab">Szabályok</button><button class="mg" data-m="hang">Hang<small>${Hang.on ? 'be' : 'ki'}</small></button>${roomId && net && net.isHost() ? '<button class="mg" data-m="link">Meghívó link másolása</button>' : ''}<button class="mg" data-m="felad">Kilépés a meccsből</button>`; $('#menu').hidden = false; });

globalThis.HGWS_LICIT = { get S() { return S; }, get mod() { return mod; }, get en() { return en; }, get net() { return net; }, botMeccs, lepes: enLepek, ujSzoba, belep, get szobak() { return szobak; }, LEPES };
fomenu(); boot();
