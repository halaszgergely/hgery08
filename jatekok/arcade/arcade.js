/* HGWS Arcade – játékfuttató: játékadatok, mélylinkek (#play=), külső játékok, ranglista-üzenetek a főoldal felé (klasszikus szkript, az arcade.html tölti be; a közös keret a jatekok/arcade/mag.js) */
'use strict';
const ZeroSpace = { id: 'zerospace', name: 'ZERO SPACE DEMO', ext: 'jatekok/zerospace/index.html', tag: 'DEMO',
  desc: 'Tervezd meg a saját űrhajódat modulról modulra, és vezesd csatába a végtelen űrben. Korai demó – az egyjátékos sandbox már elérhető.' };
const AranyLocsolofej = { id: 'aranylocsolofej', name: 'AZ ARANY LOCSOLÓFEJ', ext: 'jatekok/aranylocsolofej/index.html', tag: 'ÚJ',
  desc: 'Szikkadt Szilárd ellopta az Arany Locsolófejet! Hívd össze a csapatot, foglald el a víztornyot, és szerezd vissza a filmes kalandjátékban.' };
const Atemelotelep = { id: 'atemelotelep', name: 'AZ ÁTEMELŐTELEP', ext: 'jatekok/atemelotelep/index.html', tag: 'ÚJ', lbx: 1, icon: '🏭', fmt: v => { const t = Math.max(0, 1e6 - v); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); },
  desc: 'Éjszakai ügyelet egy szabotált szennyvízátemelőn: kapcsolószekrény, akna, PLC-program, aggregát – mielőtt túlcsordul a medence.' };
/* Öntöző Birodalom Online: a közösségi oldal #/birodalom nézete – a kártya a szülőoldalt navigálja oda */
const BoOnline = { id: 'boonline', name: 'ÖNTÖZŐ BIRODALOM ONLINE', go: '#/birodalom', ext: 1, tag: '',
  desc: 'Közös világ 13 régióval: telkek, piac, vezetékek, szövetkezetek és heti ostrom Szikkadt Szilárd erődje ellen.' };
const LocsoloHaboru = { id: 'locsolohaboru', name: 'LOCSOLÓHÁBORÚ', ext: 'jatekok/locsolohaboru/index.html', tag: 'ONLINE',
  desc: 'Első személyű vízipisztoly-aréna 2–8 játékosnak: öt fegyver, négy pálya, négy mód – barátokkal vagy botok ellen.' };
const VizagyuIo = { id: 'vizagyuio', name: 'VÍZÁGYÚ.IO', ext: 'jatekok/vizagyuio/index.html', tag: 'ONLINE',
  desc: 'Valós idejű locsolóaréna 2–8 játékosnak: hívd meg a barátaidat, vagy gyakorolj botok ellen. Négy mód, négy pálya.' };
const ZeroChip = { id: 'zerochip', name: 'ZERO CHIP', ext: 'jatekok/zerochip/index.html', tag: 'ÚJ',
  desc: 'Építs áramköröket a tranzisztortól a processzor számlálójáig. 61 küldetés: szilícium, logikai kapuk, összeadók, memória, majd haladó chiptervezés.' };
/* zárt béta: csak adminok és „Béta-tesztelő” taggel rendelkezők látják és indíthatják (a jogosultságot a főoldal küldi) */
const ZeroQuest = { id: 'zeroquest', name: 'ZERO QUEST', ext: 'jatekok/zeroquest/index.html', tag: '',
  desc: 'Heten ittak a halhatatlanság kelyhéből, és a neveddel fizettek érte. Sötét fantasy akció-szerepjáték egyetlen, összefüggő világban.' };
const Olomtel = { id: 'olomtel', name: 'ÓLOMTÉL', ext: 'jatekok/olomtel/index.html', tag: '', icon: '☢️',
  desc: 'Nehézipar a nukleáris télben: sérült reaktor, olajfinomító és kohászat csövekkel összekötve, fagyó vezetékek, rendeletek és egyre mélyebb hideg.' };
const Melynyomas = { id: 'melynyomas', name: 'DEEP PRESSURE', ext: 'jatekok/melynyomas/index.html', tag: '', icon: '⚓',
  desc: 'Tengeralattjáró egy idegen bolygó tengerében: reaktor, lékek, tűz, mélységi lények és négyfős legénység – csak azt látod, amit az embered belát. Angol nyelvű.' };
const Kohovar = { id: 'kohovar', name: 'KOHÓVÁR', ext: 'jatekok/kohovar/index.html', tag: 'ÚJ', lbx: 1, icon: '⛏️', fmt: v => Math.floor(v) + '. hullám',
  desc: 'Bányássz, építs szállítószalagokat, gyárakat és áramhálózatot, és védd meg a magot a hullámokban érkező ellenség ellen. Óriási barlangtérképek, három kampány és szabad játék. A Mindustry alapján készült.' };
const Drift = window.HGDrift ? window.HGDrift({ G, Sfx, rr, store, hud }) : null;
const Zombi = window.HGZombi ? window.HGZombi({ G, Sfx, rr, store, hud }) : null;
const Vasut = { id: 'vasut', name: 'DERAIL HUNGARY', ext: 'jatekok/vasut/index.html', tag: 'ÚJ', lbx: 1, icon: '🚂', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' Ft',
  desc: 'Teherfuvarozás Magyarország valódi, 8400 km-es vasúthálózatán: kocsik, váltók, menetrend, mozdonyok és engedélyek.' };
const Orbitharc = { id: 'orbitharc', name: 'ORBITHARC', ext: 'jatekok/orbitharc/index.html', tag: 'ÚJ', lbx: 1, icon: '🪐', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' p',
  desc: 'Valós idejű bolygóháború a Nap körül: építs fegyvereket a bolygódra, és célozz úgy, hogy a gravitáció a célba vigye a lövést – gépi ellenfelek ellen vagy online a barátaiddal.' };
const Formagyar = { id: 'formagyar', name: 'FORMAGYÁR', ext: 'jatekok/formagyar/index.html', tag: 'ÚJ', lbx: 1, icon: '🔷', fmt: v => Math.floor(v) + '. szint',
  desc: 'Gyárépítő alakzatokkal: termeld ki, vágd, forgasd, rakd egymásra és fesd a formákat, és szállítsd a központba. A shapez 2 alapján készült.' };
const Tozsde = { id: 'tozsde', name: 'HGWS TŐZSDE', ext: 'jatekok/tozsde/index.html', tag: 'ÚJ', lbx: 1, icon: '📈', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' H$',
  desc: 'Kereskedj kitalált HGWS-részvényekkel 1 000 000 HGWS-dollárból – a ranglistán a valaha elért legnagyobb nettó vagyon számít.' };
const Muszak = { id: 'muszak', name: 'ÉJSZAKAI MŰSZAK', ext: 'jatekok/muszak/index.html', tag: 'ÚJ', lbx: 1, icon: '🔧', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' pont',
  desc: 'Javítsd a szivattyúkat éjjel: véletlenül felugró, egyre nehezebb ügyességpróbák, miközben Szikkadt Szilárd közeledik.' };
const Locsololiga = { id: 'locsololiga', name: 'LOCSOLÓLIGA', ext: 'jatekok/locsololiga/index.html', tag: 'ÚJ', lbx: 1, icon: '⚽', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' pont',
  desc: 'Autós foci turbóval, ugrással és vetődéssel: botok ellen vagy online, 1v1-től 3v3-ig.' };
const Dronkert = { id: 'dronkert', name: 'DRÓNKERT', ext: 'jatekok/dronkert/index.html', tag: 'ÚJ', lbx: 1, icon: '🛸', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' pont',
  desc: 'Programozd a HGWS locsolódrónját: Python-szerű kóddal arat, ültet és locsol, a termésből pedig egyre többet oldasz fel.' };
const Hodvolgy = { id: 'hodvolgy', name: 'HÓDVÖLGY', ext: 'jatekok/hodvolgy/index.html', tag: 'ÚJ', lbx: 1, icon: '🦫', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' nap',
  desc: 'Hódkolónia egy folyóvölgyben: építs gátakat és víztározókat, öntözz HGWS szórófejekkel, és vészeld át az egyre hosszabb aszályokat.' };
const Gozszivattyu = { id: 'gozszivattyu', name: 'GŐZSZIVATTYÚ-TELEP', ext: 'jatekok/gozszivattyu/index.html', tag: 'ÚJ', lbx: 1, icon: '♨️', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' m³',
  desc: 'Gőzgépes szivattyútelep egy kisváros szolgálatában: fűtsd a kazánt, tartsd a nyomást és a vízszintet, és töltsd a víztornyot a reggeli csúcs előtt.' };
const Locsolofront = { id: 'locsolofront', name: 'HGWS LOCSOLÓFRONT', ext: 'jatekok/locsolofront/index.html', tag: 'ÚJ', lbx: 1, icon: '🗺️', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' p',
  desc: 'Valós idejű területfoglalás 19 térképen: terjeszkedj, építs vízműveket és kikötőket, szövetkezz vagy árulj el – botok ellen, barátokkal vagy bárkivel online.' };
const Szerver = { id: 'szerver', name: 'CABLE HORROR', ext: 'jatekok/szerver/index.html', tag: 'ÚJ', lbx: 1, icon: '🖥️', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' Ft',
  desc: 'Garázsszervertől az adatközpontig: építs szervert alkatrészekből, kábelezd be a racket, szerezz ügyfeleket és bányássz.' };
const LegiOntozes = { id: 'flightsim', name: 'HGWS LÉGI ÖNTÖZÉS', ext: 'jatekok/legiontozes/index.html', tag: 'ÚJ', lbx: 1, icon: '✈️', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' p',
  desc: '3D repülőszimulátor egész Magyarország felett: 17 öntözőgép, mezőöntözés, erdőtüzek, precíziós célok és vízikarikák a miskolci bázisról.' };
const Vizfuvar = { id: 'vizfuvar', name: 'HGWS VÍZFUVAR', ext: 'jatekok/vizfuvar/index.html', tag: 'ÚJ', lbx: 1, icon: '🚚', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' Ft',
  desc: 'Vízszállító-szimulátor Miskolc valódi utcáin: Babettóval egyetlen ballonnal kezded, aztán Trabóval, később tartálykocsival és kamionnal építed a HGWS flottáját.' };
const LocsoloVaros = { id: 'locsolovaros', name: 'HGWS: LOCSOLÓ VÁROS', ext: 'jatekok/locsolovaros/index.html', tag: 'ÚJ', icon: '🏙️',
  desc: 'Nyitott világú akciójáték egy kitalált, Miskolc ihlette városban: Halász Gergelyként vízfegyverekkel szállsz szembe Szilárddal, vezetsz Trabantot, Ikarust, helikoptert – és egy tankot.' };
const WaterBlast = { id: 'waterblast', name: 'HGWS WATER BLAST', ext: 'jatekok/waterblast/index.html', tag: 'ÚJ', lbx: 1, icon: '💧', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' p',
  desc: 'Blokk-kirakós 8×8-as táblán, HGWS-víztömbökkel: rakd le a három elemet, a teli sorok és oszlopok vízzé válnak. Kombók, sorozatok, tiszta tábla.' };
const Sakk = { id: 'sakk', name: 'SAKK', ext: 'jatekok/sakk/index.html', tag: 'ÚJ', lbx: 1, icon: '♟️', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' pont',
  desc: 'Sakk 3D táblán a víz fölött: négy erősségű gép ellen, online vagy ketten egy gépen.' };
const Rally = { id: 'rally', name: 'RALLY', ext: 'jatekok/rally/index.html', tag: 'ÚJ', lbx: 1, icon: '🏁', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' pont',
  desc: '3D rally: Keleti klasszikusoktól a B-csoporton át a Rally1-ig, valós magyar és kitalált szakaszokon. Bajnokságok, gépi ellenfelek, online futamok.' };
const Licit = { id: 'licit', name: 'LICIT', ext: 'jatekok/licit/index.html', tag: 'ÚJ', lbx: 1, icon: '🔨', fmt: v => Math.floor(v).toLocaleString('hu-HU') + ' pont',
  desc: 'Árverés-draft: licitálj szivattyúra, locsolófejre, szerelőre, aztán a döntőben a jobb brigád nyer. Bot ellen vagy online.' };
const GAMES = [Locsolo, Nyomas, Anya, Vizagyu, Csepp, Ugro, Torony, Birodalom, BoOnline, AszalyBeta, AszalyDlc, ...(Drift ? [Drift] : []), ...(Zombi ? [Zombi] : []), AranyLocsolofej, Atemelotelep, Vasut, Szerver, Formagyar, Gozszivattyu, Hodvolgy, Dronkert, Locsololiga, Rally, Licit, Sakk, Muszak, Tozsde, Locsolofront, Orbitharc, Kohovar, LegiOntozes, Vizfuvar, LocsoloVaros, WaterBlast, LocsoloHaboru, VizagyuIo, ZeroSpace, ZeroChip, ZeroQuest, Olomtel, Melynyomas];
const NOSPON = ['locsolo', 'vizagyu', 'csepp', 'vizfuvar'];
GAMES.forEach(g => { if (NOSPON.includes(g.id)) delete g.sponsor; else g.sponsor = 'A Zerosites támogatásával'; });
const launch = gm => { if (gm.lock && !gm.ext && !window.HGZQ_OK) { zqWait = window.HGZQ_SEEN ? false : gm; return; } if (window.top !== window) parent.postMessage({ hgws: 'play', game: gm.id }, location.origin); openGame(gm); };
const EXT = $('#ext'); let EXF = $('#extf');
// a külön oldalon futó játékok (pl. Az Átemelőtelep) eredménye ide érkezik, innen megy tovább a ranglistára
addEventListener('message', e => { if (e.origin !== location.origin || e.source !== EXF.contentWindow || !e.data || e.data.hgws !== 'score') return; const g = GAMES.find(x => x.id === e.data.game && x.lbx); if (!g || !(e.data.score > 0)) return;
  if (e.data.score > store.get('best_' + g.id)) store.set('best_' + g.id, e.data.score); if (window.top !== window) parent.postMessage({ hgws: 'score', game: g.id, score: e.data.score }, location.origin); });
let zqWait = false;
// a külön oldalon futó játék felhőmentés-üzeneteit továbbadjuk a főoldalnak (ott van a bejelentkezés), a választ pedig vissza a játéknak
addEventListener('message', e => { if (e.origin !== location.origin || !e.data) return; const h = e.data.hgws;
  if (e.source === EXF.contentWindow && (h === 'csreq' || h === 'cssave' || h === 'csdel')) { if (window.top !== window) parent.postMessage(e.data, location.origin); else if (h === 'csreq') EXF.contentWindow.postMessage({ hgws: 'cs', game: e.data.game, none: 1 }, location.origin); return; }
  if (window.top !== window && e.source === parent && h === 'cs' && !EXT.hidden && EXF.contentWindow && !GAMES.some(x => !x.ext && x.id === e.data.game)) EXF.contentWindow.postMessage(e.data, location.origin); });
function openExt(gm) { if (gm.go) { if (window.top !== window) parent.postMessage({ hgws: 'nav', to: gm.go }, location.origin); else location.href = './' + gm.go; return; } if (gm.lock && !window.HGZQ_OK) { zqWait = window.HGZQ_SEEN ? false : gm; return; } { const f = EXF.cloneNode(); f.title = gm.name; f.src = gm.ext + '?v=' + Date.now().toString(36).slice(0, 5) + (gm.room ? '&room=' + encodeURIComponent(gm.room) : ''); EXF.replaceWith(f); EXF = f; window.HGWS_GATE?.(f); } /* új iframe: így a főoldal a hangját is kezelni tudja (fül némítása) */ gm.room = ''; EXT.hidden = false; document.body.classList.add('locked'); setTimeout(() => { try { EXF.focus(); } catch (_) {} }, 300); }
/* a régi lista megszűnt: beágyazva kilépéskor (vagy játék nélkül) a főoldal új Arcade-listájára megyünk */
function toList() { if (/[?&]bo=/.test(location.search)) return; if (window.top !== window) { try { parent.postMessage({ hgws: 'nav', to: '#/arcade' }, location.origin); } catch (_) {} } else if (!/[?&]solo/.test(location.search)) location.replace('./#/arcade'); }
window.HGWS_TO_LIST = toList;
function closeExt() { EXT.hidden = true; EXF.src = 'about:blank'; document.body.classList.remove('locked'); toList(); }
$('#extX').onclick = closeExt;
// a webhelyen belül (iframe-ben) a játékot a fülek/navigáció zárja, a sarokban lévő X csak kitakarna
try { if (window.top !== window) $('#extX').hidden = true; } catch (_) { $('#extX').hidden = true; }
function deep() { const m = location.hash.match(/^#play=(\w+)(?:\.(\w+))?/); if (m && m[1] === 'aszalybeta') m[1] = 'aszaly'; const gm = m && GAMES.find(x => x.id === m[1]); if (!gm && window.top !== window && !/[?&]bo=/.test(location.search)) { toList(); return; } if (gm) { gm.room = m[2] || ''; launch(gm); history.replaceState(null, '', location.pathname + location.search); } }
deep(); addEventListener('hashchange', deep);
/* online ranglista: az adatokat a HGWS főoldal küldi (ott van a bejelentkezés) */
let LB = null;   // a főoldal küldi: a G.wr() (világrekord) és a zárt béta (HGZQ_OK) használja
addEventListener('message', e => { if (e.origin !== location.origin || e.data?.hgws !== 'lb') return; LB = e.data;
  window.HGZQ_SEEN = true; window.HGZQ_OK = LB.beta === true; if (zqWait) { const w = zqWait; zqWait = false; if (window.HGZQ_OK) w.ext ? openExt(w) : launch(w); } });
if (window.top !== window) parent.postMessage({ hgws: 'lbreq' }, location.origin);
// a helyi rekordok felszinkronizálása a ranglistára: betöltéskor (a játékok a kör/játék végén maguk küldik az új eredményt)
if (window.top !== window) { const sent = {}; const syncB = () => { const bests = {}; for (const gm of GAMES) if (!gm.ext) { const v = store.get('best_' + gm.id); if (v > 0 && v !== sent[gm.id]) bests[gm.id] = sent[gm.id] = v; } if (Object.keys(bests).length) parent.postMessage({ hgws: 'sync', bests }, location.origin); };
  syncB(); }
/* a HGWS oldalba ágyazva a játékból kilépve az új Arcade-listára megyünk vissza (js/arcade-lista.js) */
if (window.top !== window) { let was = false; const chk = () => { const open = gEl.classList.contains('open') || !EXT.hidden; if (was && !open) parent.postMessage({ hgws: 'nav', to: '#/arcade' }, location.origin); was = open; };
  new MutationObserver(chk).observe(gEl, { attributes: true, attributeFilter: ['class'] }); new MutationObserver(chk).observe(EXT, { attributes: true, attributeFilter: ['hidden'] }); }

/* ---------- teljes képernyő minden játékhoz ----------
   Az arcade.html maga megy teljes képernyőre (az oldalba ágyazott keretnek is van allow="fullscreen" engedélye), így a belső
   játékok (#game) és a külön oldalon futók (#ext) egyformán kitöltik a képernyőt. Esc vagy a gomb újra: kilépés.
   Ahol a böngésző nem tudja (pl. iPhone Safari), a gomb nem jelenik meg. */
(() => {
  const btn = $('#fsBtn'), d = document, el = d.documentElement;
  const can = !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
  const isFs = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
  const enter = () => { try { const r = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen && el.webkitRequestFullscreen(); if (r && r.catch) r.catch(() => {}); } catch (_) {} };
  const exit = () => { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (_) {} };
  const playing = () => gEl.classList.contains('open') || !EXT.hidden;
  let t = 0;
  const show = () => { if (!can || !playing()) { btn.hidden = true; return; } btn.hidden = false; btn.classList.remove('away'); clearTimeout(t); t = setTimeout(() => btn.classList.add('away'), 3000); };
  const paint = () => { const f = isFs(); btn.textContent = f ? '🗗' : '⛶'; btn.title = btn.ariaLabel = f ? 'Kilépés a teljes képernyőből (Esc)' : 'Teljes képernyő'; };
  btn.onclick = e => { e.stopPropagation(); if (isFs()) exit(); else enter(); show(); };
  d.addEventListener('fullscreenchange', () => { paint(); show(); }); d.addEventListener('webkitfullscreenchange', () => { paint(); show(); });
  for (const ev of ['pointermove', 'pointerdown', 'keydown']) addEventListener(ev, show, { passive: true });
  // a külön oldalon futó játék a saját keretében kap egeret, onnan nem jön esemény: időnként rápillantunk
  setInterval(() => { if (!playing()) { btn.hidden = true; if (isFs()) exit(); } else if (btn.hidden) show(); }, 700);
  try { $('#extf').addEventListener('load', show); } catch (_) {}
  paint();
})();
