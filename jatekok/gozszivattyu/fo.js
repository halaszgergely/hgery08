/* HGWS GŐZSZIVATTYÚ-TELEP – indítás, főciklus, bemenet, kezelőfelület, mentés, ranglista.
   A fizika a sim.js-ben fut fix lépésközzel; gyorsításnál a lépések száma nő, nem a lépésköz. Háttérfülön a játék áll. */
import { Sim } from './sim.js?v=202612111717';
import { Rajz, HELY } from './rajz.js?v=202612111717';
import { Hang } from './hang.js?v=202612111717';
import { LEPES, K, FEJL, FEJL_K, KARB, KELL_SZOVEG, SZERZ, SZABAD, OKTATO, ESEM, KUT, PERM, KORSZAK, permAr, hianyzik } from './adat.js?v=202612111717';

const KULCS = 'hgws-gozszivattyu-v1', GAME = 'gozszivattyu', TAU = Math.PI * 2;
const $ = s => document.querySelector(s), cv = $('#c'), ui = $('#ui');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hu = (v, t = 0) => (+v).toLocaleString('hu-HU', { minimumFractionDigits: t, maximumFractionDigits: t });
const kor = v => `${hu(Math.round(v))} K`;
const orap = o => `${String(Math.floor(o) % 24).padStart(2, '0')}:${String(Math.floor(o % 1 * 60)).padStart(2, '0')}`;
const szaz = v => `${hu(v * 100)}%`;
/** A szabályzók állítható részei: [min, max, felirat, kiírás, lépés]. A vásznon húzással, a műhelyben gombokkal állíthatók. */
const PAR = {
  regNy: [1, 14, 'Rugó · tartott kazánnyomás', v => `${hu(v, 1)} bar`, 0.25], regErz: [0, 1, 'Csúszósúly · érzékenység', szaz, 0.05], regFek: [0, 1, 'Olajfék · csillapítás', szaz, 0.05],
  torCel: [0.3, 0.95, 'Úszó · tartott toronyszint', szaz, 0.05], torErz: [0, 1, 'Huzal áttétele', szaz, 0.05],
  huzCel: [2, 14, 'Csúszósúly · tartott nyomás', v => `${hu(v, 1)} bar`, 0.25], huzRugo: [0, 1, 'Rugó · érzékenység', szaz, 0.05],
  tapSzint: [0.3, 0.85, 'Ellensúly · tartott vízszint', szaz, 0.05], tapKar: [0, 1, 'Kar hossza · érzékenység', szaz, 0.05],
  lefIdo: [2, 24, 'Óramű · ennyi óránként', v => `${hu(v)} óra`, 1], lefHossz: [2, 30, 'Lefúvatás hossza', v => `${hu(v)} perc`, 1],
  lancSeb: [0, 1, 'Lánc sebessége', szaz, 0.05],
  olajCsepp: [0, 1, 'Cseppszám', v => `${hu(v * 60)} csepp/perc`, 0.05]
};
const tartam = h => h >= 24 ? `${Math.floor(h / 24)} nap ${Math.floor(h % 24)} óra` : h >= 1 ? `${Math.floor(h)} óra ${Math.floor(h % 1 * 60)} perc` : `${Math.max(1, Math.round(h * 60))} perc`;

ui.innerHTML = `
<div id="fent">
  <div class="cs" id="ido"><b id="fNap"></b><span id="fOra"></span></div>
  <div class="cs penzcs"><span class="lab">Pénz</span><b id="fPenz"></b></div>
  <div class="cs kozep"><span class="lab">Nyomás</span><b id="fNy"></b></div>
  <div class="cs kozep"><span class="lab">Fordulat</span><b id="fFord"></b></div>
  <div class="cs"><span class="lab">Torony</span><div class="sav"><i id="fTor"></i></div><b id="fTorSz"></b></div>
  <div class="cs nagy"><span class="lab">Elégedettség</span><div class="sav zold"><i id="fEl"></i></div></div>
  <div id="seb"><button data-seb="0" aria-label="Szünet">❚❚</button><button data-seb="1">1×</button><button data-seb="2">2×</button><button data-seb="4">4×</button></div>
  <div id="lapok"><button data-lap="varos">Város</button><button data-lap="naplo">Napló</button><button data-lap="muhely">Műhely</button><button data-lap="bolt">Bolt</button></div>
  <button id="bHang" aria-label="Hang"></button><button id="bMenu" aria-label="Menü">☰</button>
</div>
<div id="oldal"><button id="oldalX" class="kis" aria-label="Bezárás">✕</button><div id="lapTart"></div></div>
<div id="uzik"></div><div id="allj" hidden>SZÜNET</div><div id="okt" hidden></div>
<div id="menu" hidden></div><div id="ablak" hidden></div><div id="fordit">Fordítsd fekvő helyzetbe a telefont.</div>`;
const el = { nap: $('#fNap'), ora: $('#fOra'), penz: $('#fPenz'), ny: $('#fNy'), ford: $('#fFord'), tor: $('#fTor'), torSz: $('#fTorSz'), elg: $('#fEl'), oldal: $('#oldal'), tart: $('#lapTart'), uzik: $('#uzik'), allj: $('#allj'), okt: $('#okt'), menu: $('#menu'), ablak: $('#ablak'), hang: $('#bHang') };

const rajz = new Rajz(cv), hang = new Hang();
let M = betolt();                 // mentés: { v, kamp: { kesz, penz, fejl }, akt, legjobb }
let sim = null, jatek = null;     // jatek: { mod: 'kamp' | 'szabad', szerz, okt, kuldve, lezarva }
let seb = 1, all = false, lap = 'varos', fazis = 0, gyujto = 0, elozo = 0, hudIdo = 0, oktTart = 0, robban = 0, uzLatott = 0, fogott = null, lebeg = null, ertek = '';
let lapJel = null, kotK = [], kotS = [], kotT = [];

/* ---------- díszlet a menü mögé: egy járó gép éjszaka ---------- */
const disz = new Sim({ szabad: true });
function diszLep() { const s = disz.s; Object.assign(s, { t: 17.6, izzo: 150, nyers: 60, salak: 10, csapp: 0.5, T: 173, viz: 8500, goz: 0.5, torony: 240, eleg: 90, bunker: 2200, ken: 1 }); s.kop.tom = s.kop.csap = 0.1; s.penz = 1000; s.vege = null; disz.step(); s.hang.length = 0; s.naplo.length = 0; }

/* ---------- mentés ---------- */
function betolt() { let m = null; try { m = JSON.parse(localStorage.getItem(KULCS)); } catch (_) {} if (!m || m.v !== 1 || !m.kamp) m = { v: 1, kamp: { kesz: 0, penz: null, fejl: {} }, akt: null, legjobb: 0 }; m.meta ??= { tr: 0, ossz: 0, kut: {}, perm: {} }; return m; }
/** A tervezőiroda állása (kutatás, állandó fejlesztések) a futó játékba is átkerül. */
const metaMasol = () => ({ kut: { ...M.meta.kut }, perm: { ...M.meta.perm } });
function metaFrissit() { if (sim) sim.s.meta = metaMasol(); try { localStorage.setItem(KULCS, JSON.stringify(M)); } catch (_) {} }
function ment() { if (sim && jatek && !sim.s.vege) M.akt = { mod: jatek.mod, szerz: jatek.szerz, okt: jatek.okt, kuldve: jatek.kuldve, allapot: sim.ment() }; try { localStorage.setItem(KULCS, JSON.stringify(M)); } catch (_) {} }
function pontKuld() {
  if (!sim || !jatek || jatek.mod !== 'szabad') return; const p = sim.pont(); if (p > M.legjobb) M.legjobb = p;
  if (p > (jatek.kuldve || 0)) { jatek.kuldve = p; try { if (window.top !== window) parent.postMessage({ hgws: 'score', game: GAME, score: p }, location.origin); } catch (_) {} }
}

/* ---------- játék indítása ---------- */
function ujJatek(mod, szerz = 0) {
  const toke = 150 * (M.meta.perm.toke | 0), meta = metaMasol(), keszlet = {};
  for (const p of PERM) if (p.fejl && M.meta.perm[p.id]) keszlet[p.fejl] = 1;          // indulókészlet: minden futás ezekkel indul
  if (mod === 'szabad') sim = new Sim({ szabad: true, mag: Date.now() & 0x7fffffff, penz: SZABAD.penz + toke, meta, fejl: keszlet });
  else { const k = M.kamp; k.proba = (k.proba | 0) + 1; sim = new Sim({ szerz, fejl: { ...keszlet, ...k.fejl }, penz: k.penz ?? (SZERZ[szerz].penz ?? 400) + toke, ism: szerz < k.kesz, mag: 20261204 + szerz * 977 + k.proba * 131, meta }); }
  jatek = { mod, szerz, okt: mod === 'kamp' && SZERZ[szerz].oktato && szerz >= M.kamp.kesz ? 0 : -1, kuldve: 0 };
  uzLatott = 0; kezd(); ment();
}
function folytat() { const a = M.akt; if (!a) return; try { sim = new Sim({ allapot: a.allapot }); sim.s.meta = metaMasol(); } catch (_) { M.akt = null; return menuNyit(); } jatek = { mod: a.mod, szerz: a.szerz | 0, okt: a.okt ?? -1, kuldve: a.kuldve || 0 }; uzLatott = sim.s.uzDb || 0; kezd(); }
function kezd() { all = false; seb = 1; gyujto = 0; oktTart = 0; robban = 0; fogott = null; el.uzik.textContent = ''; el.menu.hidden = true; el.ablak.hidden = true; oktRajz(); lapEpit(); hud(); allapot(); }
const megy = () => !!sim && !all && el.menu.hidden && el.ablak.hidden && !sim.s.vege && !document.hidden;
function allapot() {
  for (const b of document.querySelectorAll('#seb button')) b.classList.toggle('on', +b.dataset.seb === (all ? 0 : seb));
  el.allj.hidden = !(sim && all && el.menu.hidden && el.ablak.hidden && !sim.s.vege);
  el.hang.textContent = '♪'; el.hang.classList.toggle('on', hang.be); el.hang.classList.toggle('ki', !hang.be);
  hang.szunet(!megy());
}
function sebesseg(n) { if (n === 0) all = !all; else { seb = n; all = false; } allapot(); }

/* ---------- menü és ablakok ---------- */
const celSzoveg = c => [c.hiany != null && `Vízhiány legfeljebb ${c.hiany} perc`, c.eleg != null && `Elégedettség a végén legalább ${c.eleg}%`, c.szall != null && `Legalább ${hu(c.szall)} m³ leszállított víz`, c.vizsga && 'Hibátlan kazánvizsgálat'].filter(Boolean);
function menuNyit(nezet = 'fo') {
  const k = M.kamp, fut = sim && jatek && !sim.s.vege; let h;
  if (nezet === 'iroda') {
    const mt = M.meta, nev = id => FEJL.find(x => x.id === id).n;
    h = `<div class="doboz szeles"><div class="szem">Tervezőiroda</div><h2>${hu(mt.tr)} 📐 tervrajz</h2><h3 class="ih">Kutatás</h3>` +
      KUT.map((d, i) => { const kesz = mt.kut[d.id], hiany = (d.kell || []).filter(x => !mt.kut[x]), f = FEJL.find(x => x.id === d.id);
        return (i && KUT[i - 1].kor === d.kor ? '' : `<div class="kor">${KORSZAK[d.kor]}</div>`) + `<div class="szerz ${kesz ? 'kesz' : hiany.length ? 'zart' : ''}"><span class="n">${kesz ? '✓' : f.kor + 1}</span><div><b>${f.n}</b><small>${hiany.length ? `Előbb: ${hiany.map(nev).join(', ')}` : f.l}</small></div>${kesz ? '' : `<button ${hiany.length || mt.tr < d.ar ? 'disabled' : ''} data-m="kut" data-id="${d.id}">${d.ar} 📐</button>`}</div>`; }).join('') +
      `<h3 class="ih">Állandó fejlesztések</h3>` +
      PERM.map(d => { const lv = mt.perm[d.id] | 0, ar = permAr(d, lv), max = lv >= d.max;
        return `<div class="szerz ${max ? 'kesz' : ''}"><span class="n">${lv}</span><div><b>${d.n} · ${lv}/${d.max}</b><small>${d.l}</small></div>${max ? '' : `<button ${mt.tr < ar ? 'disabled' : ''} data-m="perm" data-id="${d.id}">${ar} 📐</button>`}</div>`; }).join('') +
      `<div class="gombok"><button data-m="fo">Vissza</button></div></div>`;
  } else if (nezet === 'kamp') {
    h = `<div class="doboz szeles"><div class="szem">Kampány</div><h2>Szerződések</h2>${k.kesz ? `<div class="sor"><span>A telep kasszája</span><b class="arany-sz">${kor(k.penz ?? 0)}</b></div>` : ''}` +
      SZERZ.map((z, i) => `<div class="szerz ${i < k.kesz ? 'kesz' : i > k.kesz ? 'zart' : ''}"><span class="n">${i < k.kesz ? '✓' : i + 1}</span><div><b>${z.n} – ${z.varos}</b><small>${hu(z.lakos)} lakos · ${z.napok} nap · díj ${kor(i < k.kesz ? z.dij / 2 : z.dij)}</small></div><button ${i > k.kesz ? 'disabled' : ''} class="${i === k.kesz ? 'fo' : ''}" data-sz="${i}">${i < k.kesz ? 'Újra' : 'Indítás'}</button></div>`).join('') +
      `<div class="gombok"><button data-m="fo">Vissza</button></div></div>`;
  } else {
    const a = M.akt, mi = a && (a.mod === 'szabad' ? 'Szabad játék' : `${a.szerz + 1}. szerződés`);
    h = `<div class="doboz"><div class="szem">HGWS</div><h1>Gőzszivattyú-telep</h1><p>Egy kisváros vize egyetlen gőzgépen múlik – és azon, aki a kazánt fűti.</p><div class="mlista">` +
      (fut ? `<button class="fo" data-m="vissza">Vissza a gépházba<small>${jatek.mod === 'szabad' ? 'Szabad játék' : `${jatek.szerz + 1}. szerződés`} · ${sim.s.nap}. nap ${orap(sim.s.ora)}</small></button>`
        : a ? `<button class="fo" data-m="folytat">Folytatás<small>${mi} · ${a.allapot.nap}. nap ${orap(a.allapot.ora)}</small></button>` : '') +
      `<button ${fut || a ? '' : 'class="fo"'} data-m="kamp">Kampány<small>${k.kesz} / ${SZERZ.length} szerződés</small></button>
      <button data-m="iroda">Tervezőiroda<small>${hu(M.meta.tr)} 📐 tervrajz</small></button>
      <button data-m="szabad">Szabad játék<small>${M.legjobb ? `legjobb: ${hu(M.legjobb)} m³` : 'a város napról napra nő'}</small></button>
      <button data-m="hang">Hang<small>${hang.be ? 'be' : 'ki'}</small></button></div>
      <div class="billentyuk"><kbd>Szóköz</kbd> szünet <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> sebesség <kbd>M</kbd> hang <kbd>Esc</kbd> menü</div></div>`;
  }
  if (fut) ment();
  el.menu.innerHTML = h; el.menu.hidden = false; el.ablak.hidden = true; allapot();
}
function ablak(h) { el.ablak.innerHTML = h; el.ablak.hidden = false; el.menu.hidden = true; allapot(); }
function eligazitas(mod, i = 0) {
  const z = mod === 'szabad' ? SZABAD : SZERZ[i], ism = mod === 'kamp' && i < M.kamp.kesz, vanFuto = M.akt || sim && jatek && !sim.s.vege;
  ablak(`<div class="doboz"><div class="szem">${mod === 'szabad' ? 'Szabad játék' : `${i + 1}. szerződés`} · ${z.varos}</div><h2>${z.n}</h2><p>${z.l}</p>
    <div class="stat"><span>Lakosság</span><b>${hu(z.lakos)}</b><span>Átlagos fogyasztás</span><b>${hu(z.alap)} m³/h</b>${z.napok ? `<span>Időtartam</span><b>${z.napok} nap</b>` : ''}<span>Vízdíj</span><b>${hu(z.ar, 2)} K/m³</b>${z.dij ? `<span>Szerződési díj${ism ? ' (ismétlés)' : ''}</span><b>${kor(ism ? z.dij / 2 : z.dij)}</b>` : ''}<span>Induló pénz</span><b>${kor(mod === 'szabad' ? z.penz : M.kamp.penz ?? z.penz)}</b></div>
    ${z.cel ? celSzoveg(z.cel).map(c => `<div class="cel"><i>•</i><span>${c}</span></div>`).join('') : ''}
    ${vanFuto ? '<p class="kell">A folyamatban lévő játék elvész.</p>' : ''}
    <div class="gombok"><button class="fo" data-m="indit" data-mod="${mod}" data-i="${i}">Indítás</button><button data-m="${mod === 'szabad' ? 'fo' : 'kamp'}">Vissza</button></div></div>`);
}
function vegeKezel() {
  jatek.lezarva = true; const v = sim.s.vege, s = sim.s, st = s.stat, szabad = jatek.mod === 'szabad', k = M.kamp;
  M.akt = null; pontKuld(); jatek.okt = -1; oktRajz();
  if (!szabad && v.siker) { k.penz = Math.round(s.penz); k.fejl = { ...s.fejl }; k.kesz = Math.max(k.kesz, jatek.szerz + 1); }
  trJovair(); const tr0 = s.trAdott | 0, ped = !szabad && v.siker ? Math.round(sim.dij / 300) : 0; jovair(ped);   // a menet közben jóváírtakhoz a szerződés díja
  const tr = tr0 + ped;
  try { localStorage.setItem(KULCS, JSON.stringify(M)); } catch (_) {}
  const cim = { robbanas: 'Kazánrobbanás', csod: 'Csőd', felbontas: 'Felbontott szerződés', kudarc: 'A szerződés nem teljesült', siker: 'Szerződés teljesítve' }[v.ok];
  const szoveg = { robbanas: 'A nyomás túllépte, amit a kazán kibír. A gépház romokban, a város víz nélkül maradt.', csod: `A telep adóssága meghaladta a ${-K.CSOD} koronát, a hitelezők lefoglalták a gépházat.`, felbontas: 'A város megelégelte a száraz csapokat, és felbontotta a szerződést.', kudarc: 'A határidő letelt, de nem minden feltétel teljesült.', siker: `${sim.sz.varos} elégedett. A szerződési díj: ${kor(sim.dij)}.` }[v.ok];
  const utolso = jatek.szerz >= SZERZ.length - 1;
  const gombok = szabad ? `<button class="fo" data-m="indit" data-mod="szabad">Új szabad játék</button>`
    : v.siker ? (utolso ? `<button class="fo" data-m="elig" data-mod="szabad">Szabad játék</button>` : `<button class="fo" data-m="elig" data-mod="kamp" data-i="${jatek.szerz + 1}">Következő szerződés</button>`)
      : `<button class="fo" data-m="indit" data-mod="kamp" data-i="${jatek.szerz}">Újra</button>`;
  const h = `<div class="doboz"><div class="szem">${szabad ? 'Szabad játék' : `${jatek.szerz + 1}. szerződés · ${sim.sz.n}`}</div><h2>${szabad && v.ok !== 'robbanas' && v.ok !== 'csod' ? 'Vége a szabad játéknak' : cim}</h2><p>${szabad && v.ok === 'siker' ? '' : szoveg}${!szabad && v.siker && utolso ? ' Ezzel a kampány végére értél.' : ''}</p>
    ${szabad ? `<div class="stat"><span>Pontszám</span><b class="arany-sz">${hu(sim.pont())} m³</b><span>Legjobb</span><b>${hu(M.legjobb)} m³</b><span>Napok</span><b>${st.napok}</b><span>Vízhiány nélküli napok</span><b>${st.hibatlan}</b></div>` : sim.celok().map(c => `<div class="cel ${c.ok ? '' : 'nem'}"><i>${c.ok ? '✓' : '✗'}</i><span>${c.n}</span><b>${c.all}</b></div>`).join('')}
    ${tr ? `<div class="sor"><span>Tervrajzok a tervezőirodának</span><b class="arany-sz">+${tr} 📐</b></div>` : ''}
    <div class="stat"><span>Leszállított víz</span><b>${hu(st.szall)} m³</b><span>Elégetett szén</span><b>${hu(st.szen / 1000, 1)} t</b><span>Bevétel</span><b>${kor(st.bev)}</b><span>Kiadás</span><b>${kor(st.kiad)}</b><span>Ebből bírság</span><b>${kor(st.birsag)}</b><span>Vízhiány</span><b>${hu(st.hiany)} perc</b><span>Kassza</span><b>${kor(s.penz)}</b></div>
    ${!szabad && !v.siker ? '<p class="kell">A telep a szerződés előtti állapotba kerül vissza.</p>' : ''}
    <div class="gombok">${gombok}<button data-m="fo">Menü</button></div></div>`;
  setTimeout(() => ablak(h), v.ok === 'robbanas' ? 1900 : 700);
}

/* ---------- oldalsáv: lapok ---------- */
const savSor = (nev, s, k, oszt = '', gomb = '') => `<div class="sor"><span>${nev}</span><div class="sav ${oszt}"><i data-s="${s}"></i></div>${k ? `<b data-k="${k}"></b>` : ''}${gomb}</div>`;
const LAP = {
  varos: {
    jel: () => [sim.s.fejl.telefon, sim.s.fejl.iroszerkezet, sim.s.fejl.ontozes, sim.celok().map(c => +c.ok).join(''), sim.s.terv.filter(e => e.aktiv).map(e => e.id).join(), sim.s.beragadt].join('|'),
    html() {
      const s = sim.s, szabad = jatek.mod === 'szabad', chip = [...s.terv.filter(e => e.aktiv).map(e => ESEM[e.id].n), ...(s.beragadt ? [ESEM.beragadt.n] : [])];
      return `<canvas id="vk" style="height:150px"></canvas>
        <div class="sor"><span>Fogyasztás</span><b data-k="igeny"></b></div><div class="sor"><span>Szivattyú</span><b data-k="q"></b></div>
        ${savSor('Víztorony', 'tor', 'tor')}${savSor('Elégedettség', 'eleg', 'eleg', 'zold')}
        ${chip.length ? `<div>${chip.map(c => `<span class="chip">${c}</span>`).join('')}</div>` : ''}
        ${s.fejl.telefon ? '<h3>Várható fogyasztás</h3><canvas id="ek" style="height:64px"></canvas>' : ''}
        ${s.fejl.iroszerkezet ? '<h3>Írókészülék · elmúlt 24 óra</h3><canvas id="ik" style="height:90px"></canvas><div class="jelm"><i style="background:#e8b656"></i>nyomás <i style="background:#5fb4e6"></i>torony <i style="background:#5ee08a"></i>szivattyú <i style="background:#c94f3d"></i>fogyasztás</div>' : ''}
        ${s.fejl.ontozes ? '<div class="sor"><span>Öntözővíz most</span><b data-k="ontoz"></b></div>' : ''}
        <h3>${szabad ? 'Szabad játék' : `${jatek.szerz + 1}. szerződés · ${sim.sz.n}`}</h3>
        ${sim.celok().map((c, i) => `<div class="cel ${c.ok ? '' : 'nem'}"><i>${c.ok ? '✓' : '✗'}</i><span>${c.n}</span><b data-k="cel${i}"></b></div>`).join('')}
        ${szabad ? '<div class="sor"><span>Leszállított víz</span><b data-k="pont" class="arany-sz"></b></div><div class="sor"><span>Átlagos fogyasztás</span><b data-k="alap"></b></div>' : '<div class="sor"><span>Hátralévő idő</span><b data-k="hatra"></b></div>'}
        <h3>Mai nap</h3><div class="sor"><span>Leszállított víz</span><b data-k="nSzall"></b></div><div class="sor"><span>Elégetett szén</span><b data-k="nSzen"></b></div><div class="sor"><span>Eredmény</span><b data-k="nEr"></b></div><div class="sor"><span>Vízhiány</span><b data-k="nHiany"></b></div>`;
    },
    ert() {
      const s = sim.s, m = sim.m, n = s.napSt, e = { igeny: `${hu(m.igeny)} m³/h`, ontoz: `${hu(m.ontoz || 0)} m³/h`, q: `${hu(m.Q)} m³/h`, tor: `${hu(s.torony)} m³`, '%tor': m.toronyAr * 100, eleg: `${hu(s.eleg)}%`, '%eleg': s.eleg,
        pont: `${hu(sim.pont())} m³`, alap: `${hu(s.alap)} m³/h`, hatra: sim.sz.napok ? tartam(Math.max(0, sim.sz.napok * 24 - s.t)) : '', nSzall: `${hu(n.szall)} m³`, nSzen: `${hu(n.szen)} kg`, nEr: kor(s.penz - n.penz0), nHiany: `${hu(n.hiany)} perc` };
      sim.celok().forEach((c, i) => { e['cel' + i] = c.all; }); return e;
    },
    utan() { vaszon('#vk', (c, w, h) => rajz.varos(c, w, h, sim)); if (sim.s.fejl.telefon) vaszon('#ek', (c, w, h) => rajz.elore(c, w, h, sim)); if (sim.s.fejl.iroszerkezet) vaszon('#ik', (c, w, h) => rajz.iro(c, w, h, sim)); }
  },
  naplo: {
    jel: () => String(sim.s.uzDb || 0),
    html: () => `<div class="naplo">${sim.s.naplo.slice().reverse().map(u => `<div class="${u.tip}"><small>${Math.floor(u.t / 24) + 1}. nap ${orap(u.t % 24)}</small>${u.sz}</div>`).join('')}</div>`,
    ert: () => ({})
  },
  muhely: {
    jel: () => { const s = sim.s; return [s.karb ? s.karb.id : '', s.rend.length, s.torott, Object.keys(s.fejl).join(), s.regAuto, s.tapAuto, s.futoBe, s.huzAuto, s.lefAuto, s.szenAuto, s.torAuto, s.lancBe, sim.bunkerMax].join('|'); },
    html() {
      const s = sim.s, f = s.fejl, k = s.karb, kd = k && KARB.find(x => x.id === k.id);
      const kop = (nev, kulcs, id) => { const d = KARB.find(x => x.id === id); return savSor(nev, kulcs, '', 'arany', `<button class="kis" data-a="karb:${id}" data-t="karb">${hu(sim.karbAr(d))} K</button>`); };
      const par = k => `<div class="sor"><span>${PAR[k][2]}</span><button class="kis" data-a="par:${k}:-1">−</button><b data-k="p_${k}"></b><button class="kis" data-a="par:${k}:1">+</button></div>`;
      const kapcs = (nev, kulcs, be, ki) => `<div class="sor"><span>${nev}</span><button class="kis ${s[kulcs] ? 'on' : ''}" data-a="${kulcs}">${s[kulcs] ? be : ki}</button></div>`;
      return `<h3>Tűztér</h3>${savSor('Szén a rostélyon', 'agy', 'agy', 'arany')}${savSor('Salak', 'salak', '', 'baj')}<div class="sor"><span>Égés</span><b data-k="eges"></b></div>
        <h3>Szénbunker</h3>${savSor('Készlet', 'bunker', 'bunker', 'arany')}
        <div class="gsor"><button class="kis" data-a="rendel:1000" data-t="r1">1 t · ${kor(1000 * sim.szenAr)}</button><button class="kis" data-a="rendel:3000" data-t="r3">3 t · ${kor(3000 * sim.szenAr)}</button>${sim.bunkerMax > 3000 ? `<button class="kis" data-a="rendel:10000" data-t="r10">10 t · ${kor(10000 * sim.szenAr)}</button>` : ''}</div>
        ${s.rend.map((r, i) => `<div class="sor"><span>Úton: ${hu(r.kg / 1000, 1)} t</span><b data-k="rend${i}"></b></div>`).join('')}
        <h3>Kazán</h3>${savSor('Kazánvíz sótartalma', 'iszap', '', 'baj')}${kop('Kazánkő', 'ko', 'kazanko')}
        <h3>Gép</h3>${kop('Tömítések kopása', 'tom', 'tomites')}${kop('Csapágyak kopása', 'csap', 'csapagy')}${kop('Dugattyú sérülése', 'dug', 'dugattyu')}${savSor('Kenés', 'ken', '', 'zold')}
        ${k ? `<div class="munka ${k.all ? 'all' : ''}"><b>${kd.n}</b><div class="sav arany"><i data-s="munka"></i></div><div class="sor"><span data-k="munka"></span><button class="kis" data-a="megszakit">Megszakítás</button></div></div>` : `<div class="kell">Javítás: ${KELL_SZOVEG.all}; kazánkő: ${KELL_SZOVEG.hideg}.</div>`}
        <h3>Üzem</h3><div class="sor"><span>Gőzfogyasztás</span><b data-k="goz"></b></div><div class="sor"><span>Emelőmagasság</span><b data-k="H"></b></div><div class="sor"><span>Gépteljesítmény</span><b data-k="kW"></b></div><div class="sor"><span>Szénfogyasztás</span><b data-k="fajl"></b></div>
        ${FEJL.some(d => d.k === 'auto' && d.id !== 'telefon' && d.id !== 'villany' && f[d.id]) ? '<h3>Automatika</h3>' : ''}
        ${f.regulator ? `${kapcs('Röpsúlyos regulátor', 'regAuto', 'Bekapcsolva', 'Kiakasztva')}${par('regNy')}${par('regErz')}${par('regFek')}` : ''}
        ${f.toronyvez ? `${kapcs('Toronyszint-vezérlés', 'torAuto', 'Bekapcsolva', 'Kiakasztva')}${par('torCel')}${par('torErz')}` : ''}
        ${f.huzatauto ? `${kapcs('Membrános nyomásszabályzó', 'huzAuto', 'Bekapcsolva', 'Kiakasztva')}${par('huzCel')}${par('huzRugo')}` : ''}
        ${f.tapauto ? `${kapcs('Úszós tápvíz-szabályozó', 'tapAuto', 'Bekapcsolva', 'Kiakasztva')}${par('tapSzint')}${par('tapKar')}${savSor('Úszó beragadása', 'uszo', '', 'baj')}` : ''}
        ${f.lefuvauto ? `${kapcs('Óraműves lefúvatás', 'lefAuto', 'Felhúzva', 'Leállítva')}${par('lefIdo')}${par('lefHossz')}<div class="sor"><span>Következő lefúvatás</span><b data-k="lefKov"></b></div>` : ''}
        ${f.cseppolajozo ? `<div class="sor"><span>Cseppolajozók</span></div>${par('olajCsepp')}` : ''}
        ${f.lancrostely ? `${kapcs('Láncrostély', 'lancBe', 'Bekapcsolva', 'Kiakasztva')}${par('lancSeb')}` : ''}
        ${f.futo ? kapcs('Fűtősegéd', 'futoBe', 'Dolgozik', 'Pihen') : ''}
        ${f.szenauto ? kapcs('Szénszerződés', 'szenAuto', 'Él', 'Szünetel') : ''}
        ${f.regulator || f.tapauto || f.huzatauto ? kop('Szabályzók elállítódása', 'kal', 'kalib') : ''}
        ${sim.gepDb > 1 ? `<h3>Expanzió</h3>${sim.gk.map((u, i) => `<div class="sor"><span>${i ? 'Kis' : 'Közép'}nyomású átömlő</span><b data-k="rec${i}"></b></div><div class="sor"><span>${i ? 'Kis' : 'Közép'}nyomású gép</span><b data-k="nk${i}"></b></div>`).join('')}` : ''}`;
    },
    ert() {
      const s = sim.s, m = sim.m, k = s.karb, uton = s.rend.reduce((a, r) => a + r.kg, 0), hely = sim.bunkerMax - s.bunker - uton;
      const e = { agy: `${hu(s.nyers + s.izzo)} kg`, '%agy': m.agy * 100, '%salak': m.salak * 100, eges: `${hu(m.eges)} kg/h`, bunker: `${hu(s.bunker)} / ${hu(sim.bunkerMax)} kg`, '%bunker': s.bunker / sim.bunkerMax * 100,
        '?r1': hely >= 999, '?r3': hely >= 2999, '?r10': hely >= 9999, '%kal': Math.max(...Object.values(s.kal || {}).map(Math.abs), 0) * 400, '%uszo': clamp((0.22 * s.kazanko + 0.012 * s.iszap) / 0.1, 0, 1) * 100,
        lefKov: s.lefAuto && s.lefKov ? `${orap(s.lefKov % 24)}` : '–', '%iszap': s.iszap / 6 * 100, '%ko': s.kazanko * 100, '%tom': s.kop.tom * 100, '%csap': s.kop.csap * 100, '%dug': s.kop.dug * 100, '%ken': s.ken * 100, '?karb': !k,
        goz: `${hu(m.goz)} kg/h`, H: `${hu(m.H, 1)} m`, kW: `${hu(Math.max(0, m.kW))} kW`, fajl: m.Q > 5 ? `${hu(m.eges / m.Q, 2)} kg/m³` : '–' };
      s.rend.forEach((r, i) => { e['rend' + i] = tartam(Math.max(0, r.erk - s.t)); });
      for (const k in PAR) e['p_' + k] = PAR[k][3](s[k] ?? 0);
      (m.rec || []).forEach((p, i) => { e['rec' + i] = `${hu(p, 2)} bar`; }); (m.nk || []).forEach((n, i) => { e['nk' + i] = `${hu(n)}/perc`; });
      if (k) { e['%munka'] = (1 - k.hatra / k.ossz) * 100; e.munka = k.all ? `Áll – feltétel: ${KELL_SZOVEG[KARB.find(x => x.id === k.id).kell]}` : `Még ${tartam(k.hatra)}`; }
      return e;
    }
  },
  bolt: {
    jel: () => Object.keys(sim.s.fejl).join() + '|' + Object.keys(sim.s.meta.kut).join() + '|' + sim.s.kor,
    html: () => `<div class="sor"><span>Kassza</span><b data-k="penz" class="arany-sz"></b></div>` + FEJL_K.map(([k, nev]) => `<h3>${nev}</h3>` + FEJL.filter(d => d.k === k).map(d => {
      const f = sim.s.fejl, van = f[d.id], elotte = [...hianyzik(d, f).map(k => FEJL.find(x => x.id === k).n), ...(sim.kutatva(d.id) ? [] : ['kutatás a tervezőirodában']), ...((d.kor | 0) > sim.s.kor ? [`az ${KORSZAK[d.kor]}`] : [])].join(', ');
      return `<div class="bolt ${van ? 'megvan' : ''}"><div class="f"><b>${d.n}</b>${van ? '<span class="kell">megvan</span>' : `<button class="kis" data-a="vasarol:${d.id}" data-t="v_${d.id}">${kor(d.ar)}</button>`}</div><p>${d.l}</p>${elotte ? `<p class="kell">Előbb: ${elotte}</p>` : ''}</div>`; }).join('')).join(''),
    ert() { const s = sim.s, e = { penz: kor(s.penz) }; for (const d of FEJL) e['?v_' + d.id] = s.penz >= d.ar && !hianyzik(d, s.fejl).length && sim.elerheto(d.id); return e; }
  }
};
function vaszon(q, rajzolo) { const c = $(q); if (!c) return; const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w) return; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); rajzolo(x, w, h); }
function lapEpit() {
  for (const b of document.querySelectorAll('#lapok button')) b.classList.toggle('on', b.dataset.lap === lap && (!keskeny() || el.oldal.classList.contains('nyitva')));
  if (!sim) { el.tart.textContent = ''; lapJel = null; return; }
  const l = LAP[lap], gorg = el.oldal.scrollTop; el.tart.innerHTML = l.html(); lapJel = l.jel(); el.oldal.scrollTop = gorg;
  kotK = [...el.tart.querySelectorAll('[data-k]')]; kotS = [...el.tart.querySelectorAll('[data-s]')]; kotT = [...el.tart.querySelectorAll('[data-t]')];
  lapFriss();
}
function lapFriss() {
  if (!sim || keskeny() && !el.oldal.classList.contains('nyitva')) return; const l = LAP[lap]; if (l.jel() !== lapJel) return lapEpit();
  const e = l.ert();
  for (const x of kotK) { const v = e[x.dataset.k]; if (v != null && x.textContent !== v) x.textContent = v; }
  for (const x of kotS) x.style.width = clamp(e['%' + x.dataset.s] || 0, 0, 100) + '%';
  for (const x of kotT) x.disabled = !e['?' + x.dataset.t];
  l.utan?.();
}
const keskeny = () => matchMedia('(max-width:1040px),(max-height:560px)').matches;
function lapValt(l) { const ny = el.oldal.classList.contains('nyitva'); if (keskeny()) el.oldal.classList.toggle('nyitva', !(ny && l === lap)); lap = l; lapEpit(); }

/** Tervrajzok menet közben: a leszállított víz, a napok és az elért korszakok után azonnal jóváírva. */
function trJar(s) { const st = s.stat; return sim.sz.novekedes ? Math.floor(st.szall / 2500) + Math.floor(st.napok / 2) + 2 * s.kor : Math.floor(st.szall / 5000); }
function jovair(n) { if (n > 0) { M.meta.tr += n; M.meta.ossz += n; try { localStorage.setItem(KULCS, JSON.stringify(M)); } catch (_) {} } }
function trJovair() {
  if (!sim || jatek.mod === 'disz') return; const s = sim.s, t = trJar(s), d = t - (s.trAdott | 0);
  if (d > 0) { s.trAdott = t; jovair(d); toast(`+${d} 📐 tervrajz a tervezőirodának`); }
}
function hud() {
  trJovair();
  if (!sim) return; const s = sim.s, m = sim.m, t = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  t(el.nap, `${s.nap}. nap`); t(el.ora, `${orap(s.ora)} · ${sim.ev}`); t(el.penz, kor(s.penz)); el.penz.style.color = s.penz < 0 ? 'var(--red)' : '';
  t(el.ny, `${hu(m.p, 1)} bar`); el.ny.style.color = m.p > sim.kt.szelep + 0.2 ? 'var(--red)' : ''; t(el.ford, `${hu(m.n)}/perc`); el.ford.style.color = m.n > K.N_MAX ? 'var(--red)' : '';
  el.tor.style.width = clamp(m.toronyAr * 100, 0, 100) + '%'; el.tor.parentNode.classList.toggle('baj', m.toronyAr < 0.12); t(el.torSz, `${hu(m.toronyAr * 100)}%`);
  el.elg.style.width = s.eleg + '%'; el.elg.parentNode.classList.toggle('baj', s.eleg < 40);
}

/* ---------- üzenetek, bemutató ---------- */
function toast(sz, tip = 'info') { const d = document.createElement('div'); d.className = tip; d.textContent = sz; el.uzik.append(d); while (el.uzik.children.length > 4) el.uzik.firstChild.remove(); const ido = tip === 'baj' ? 8000 : 5000; setTimeout(() => d.classList.add('ki'), ido); setTimeout(() => d.remove(), ido + 700); }
function uzenetek() { const s = sim.s, db = s.uzDb || 0; if (db === uzLatott) return; for (const u of s.naplo.slice(-Math.min(db - uzLatott, s.naplo.length, 4))) toast(u.sz, u.tip); uzLatott = db; }
function oktRajz() { const i = jatek ? jatek.okt : -1; el.okt.hidden = i < 0; if (i >= 0) el.okt.innerHTML = `<div class="f"><span class="lab">Bemutató ${i + 1} / ${OKTATO.length}</span><button class="kis" data-a="oktKi">Kihagyás</button></div><p>${OKTATO[i].sz}</p>`; }
function oktato(dtSim) {
  if (jatek.okt < 0) return; const l = OKTATO[jatek.okt];
  if (!l.ok(sim.s, sim.m)) { oktTart = 0; return; }
  if ((oktTart += dtSim) < (l.tart || 0)) return;
  oktTart = 0; if (++jatek.okt >= OKTATO.length) jatek.okt = -1; else hang.ut('jo'); oktRajz();
}

/* ---------- kezelőszervek a vásznon ---------- */
const HKELL = { reg: 'regulator', regFek: 'regulator', regErz: 'regulator', tapSzint: 'tapauto', huzCel: 'huzatauto' };
const vanHely = id => !HKELL[id] || !!(sim && sim.s.fejl[HKELL[id]]);
const helyben = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function muvelet(id) {
  const s = sim.s;
  if (id === 'ajto') sim.lapat(); else if (id === 'gyujtos') sim.begyujt(); else if (id === 'raz') sim.raz(); else if (id === 'szelep') sim.utoget(); else if (id === 'olaj') sim.olajoz();
  else if (id === 'lefuv') { if (s.lefAuto) { s.lefAuto = false; toast('Az időzített lefúvatást kikapcsoltad.'); } s.lefuv = !s.lefuv; hang.ut('katt'); }
}
function ertekSzoveg(id) { const s = sim.s; return id === 'reg' ? `${hu(s.regNy, 1)} bar` : PAR[id] ? PAR[id][3](s[id]) : `${hu(s[id] * 100)}%`; }
cv.addEventListener('pointerdown', e => {
  hang.indit(); if (!megy()) return; const [x, y] = helyben(e), id = rajz.talal(x, y, vanHely); if (!id) return; e.preventDefault();
  const h = HELY[id], s = sim.s; try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  if (h.tip === 'huz') { fogott = { id, x, y, v0: id === 'reg' ? s.regNy : s[id] }; ertek = ertekSzoveg(id); if (id === 'tap' && s.tapAuto) { s.tapAuto = false; toast('A tápvíz-szabályozót kézire állítottad.'); } if (id === 'csapp' && s.huzAuto) { s.huzAuto = false; toast('A nyomásszabályzót kézire állítottad.'); } }
  else if (h.tip === 'tart') { fogott = { id }; s.sip = true; }
  else { muvelet(id); fogott = { id, ism: 0.5 }; }
});
cv.addEventListener('pointermove', e => {
  const [x, y] = helyben(e);
  if (!fogott) { lebeg = megy() && e.pointerType === 'mouse' ? rajz.talal(x, y, vanHely) : null; cv.style.cursor = lebeg ? 'pointer' : ''; return; }
  if (fogott.v0 == null || !megy()) return; const s = sim.s, id = fogott.id, sk = rajz.sk;
  if (id === 'csapp') s.csapp = clamp(fogott.v0 + (fogott.y - y) / (170 * sk), 0, 1);
  else if (id === 'reg') s.regNy = Math.round(clamp(fogott.v0 + (fogott.y - y) / (110 * sk) * 10, 1, sim.kt.szelep - 0.25) * 4) / 4;
  else { const [a, b] = PAR[id] || [0, 1]; s[id] = clamp(fogott.v0 + ((x - fogott.x) - (y - fogott.y)) / Math.max(190, 300 * sk) * (b - a), a, b); }
  ertek = ertekSzoveg(id);
});
function elenged() { if (!fogott) return; if (fogott.id === 'sip' && sim) sim.s.sip = false; fogott = null; ertek = ''; }
cv.addEventListener('pointerup', elenged); cv.addEventListener('pointercancel', elenged); cv.addEventListener('lostpointercapture', elenged);
cv.addEventListener('wheel', e => {
  if (!megy()) return; const [x, y] = helyben(e), id = rajz.talal(x, y, vanHely); if (!id || HELY[id].tip !== 'huz') return; e.preventDefault();
  const s = sim.s, d = e.deltaY < 0 ? 1 : -1; if (id === 'reg') s.regNy = clamp(s.regNy + d * 0.25, 1, sim.kt.szelep - 0.25); else { const [a, b] = PAR[id] || [0, 1]; s[id] = clamp(s[id] + d * 0.02 * (b - a), a, b); if (id === 'tap') s.tapAuto = false; if (id === 'csapp') s.huzAuto = false; }
}, { passive: false });
cv.addEventListener('pointerleave', () => { lebeg = null; });
cv.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- gombok ---------- */
ui.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; hang.indit(); const d = b.dataset;
  if (d.seb != null) return sebesseg(+d.seb);
  if (d.lap) return lapValt(d.lap);
  if (b.id === 'bHang') { hang.kapcsol(); return allapot(); }
  if (b.id === 'bMenu') return el.menu.hidden ? menuNyit() : menuZar();
  if (b.id === 'oldalX') { el.oldal.classList.remove('nyitva'); return lapEpit(); }
  if (d.sz != null) return eligazitas('kamp', +d.sz);
  if (d.m) {
    if (d.m === 'vissza') return menuZar();
    if (d.m === 'folytat') return folytat();
    if (d.m === 'kamp' || d.m === 'fo' || d.m === 'iroda') return menuNyit(d.m);
    if (d.m === 'kut') { const k = KUT.find(x => x.id === d.id); if (k && !M.meta.kut[k.id] && M.meta.tr >= k.ar && (k.kell || []).every(x => M.meta.kut[x])) { M.meta.tr -= k.ar; M.meta.kut[k.id] = 1; metaFrissit(); hang.ut('jo'); } return menuNyit('iroda'); }
    if (d.m === 'perm') { const p = PERM.find(x => x.id === d.id), lv = p ? M.meta.perm[p.id] | 0 : 0; if (p && lv < p.max && M.meta.tr >= permAr(p, lv)) { M.meta.tr -= permAr(p, lv); M.meta.perm[p.id] = lv + 1; metaFrissit(); hang.ut('jo'); } return menuNyit('iroda'); }
    if (d.m === 'szabad') return eligazitas('szabad');
    if (d.m === 'elig') return eligazitas(d.mod, +d.i || 0);
    if (d.m === 'indit') return ujJatek(d.mod, +d.i || 0);
    if (d.m === 'hang') { hang.kapcsol(); return menuNyit(); }
  }
  if (d.a && sim && !sim.s.vege) {
    const [mit, mivel] = d.a.split(':'), s = sim.s;
    if (mit === 'rendel') sim.rendel(+mivel); else if (mit === 'karb') sim.karbantart(mivel); else if (mit === 'megszakit') sim.megszakit(); else if (mit === 'vasarol') sim.vasarol(mivel);
    else if (mit === 'regAuto') { s.regAuto = !s.regAuto; for (const u of [s, ...sim.gk]) { u.reg = s.goz; u.regV = 0; } } 
    else if (mit === 'par') { const [k, ir] = mivel.split(':').length > 1 ? mivel.split(':') : [mivel, d.a.split(':')[2]], [a, b, , , l] = PAR[k]; s[k] = clamp(Math.round((s[k] + +ir * l) / l) * l, a, b);  }
    else if (mit === 'futoBe') s.futoBe = !s.futoBe; else if (['tapAuto', 'huzAuto', 'lefAuto', 'szenAuto', 'torAuto', 'lancBe'].includes(mit)) s[mit] = !s[mit];
    else if (mit === 'oktKi') { jatek.okt = -1; oktRajz(); }
    hang.ut('katt'); hud(); lapFriss();
  }
});
function menuZar() { if (!sim) return; el.menu.hidden = true; allapot(); }
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
  if (e.code === 'Space') { e.preventDefault(); if (sim && el.menu.hidden && el.ablak.hidden) sebesseg(0); }
  else if (k === '1' || k === '2' || k === '3') { if (sim && el.menu.hidden && el.ablak.hidden) sebesseg(k === '3' ? 4 : +k); }
  else if (k === 'Escape') { if (!el.ablak.hidden) { if (!sim || !sim.s.vege) menuNyit(); } else if (el.menu.hidden) menuNyit(); else menuZar(); }
  else if (k === 'm' || k === 'M') { hang.indit(); hang.kapcsol(); allapot(); if (!el.menu.hidden) menuNyit(); }
});

/* ---------- főciklus ---------- */
function kepkocka(most) {
  requestAnimationFrame(kepkocka);
  const dt = Math.min(0.1, Math.max(0, (most - elozo) / 1000)); elozo = most;
  const fut = megy(); let lepesek = 0;
  if (fut) { gyujto += dt * seb; while (gyujto >= LEPES && lepesek < 32) { sim.step(); gyujto -= LEPES; lepesek++; if (sim.s.vege) break; } if (lepesek >= 32) gyujto = 0; }
  else if (!sim) diszLep();
  const akt = sim || disz, s = akt.s, m = akt.m;
  if (fut || !sim) {                                           // a forgattyú látható és hallható fázisa valós időben követi a fordulatot
    const elobb = fazis; fazis += m.n / 60 * TAU * dt;
    const a = Math.floor(elobb / Math.PI), b = Math.floor(fazis / Math.PI);
    if (b !== a) { const hatso = !!(b & 1), ero = m.nyit > 0.01 ? clamp(m.pa / 5, 0, 1) : 0; rajz.loket(hatso, ero); if (sim) { hang.csuff(ero, hatso, m.n); if (hatso) hang.lotty(clamp(m.Q / 300, 0, 1)); else hang.katt(s.kop.csap); } }
    if (fazis > 2000 * TAU) fazis -= 2000 * TAU;
  }
  if (sim) {
    for (const h of s.hang) { hang.ut(h); if (h === 'robban') { robban = 1.4; rajz.razas = 1.2; rajz.robbanas(); } else if (h === 'tores') rajz.razas = 0.5; else if (h === 'vizutes') rajz.razas = 0.2; } s.hang.length = 0;
    if (fut && fogott && fogott.id === 'ajto' && (fogott.ism -= dt) <= 0) { fogott.ism = 0.38; sim.lapat(); }
    hang.frissit(s, m, dt);
    if (lepesek) oktato(lepesek * LEPES);
    if (s.ujNap) { s.ujNap = false; pontKuld(); ment(); }
    uzenetek();
    if (s.vege && !jatek.lezarva) { vegeKezel(); allapot(); }
    if ((hudIdo -= dt) <= 0) { hudIdo = 0.2; hud(); lapFriss(); }
  }
  if (robban > 0) robban -= dt * 0.8;
  if (rajz.razas > 0) rajz.razas -= dt;
  rajz.frissit(fut || !sim || sim.s.vege && sim.s.vege.ok === 'robbanas' ? dt : 0, akt);
  rajz.rajzol(akt, { fazis, mut: sim && jatek && jatek.okt >= 0 && fut ? OKTATO[jatek.okt].mut : null, fogott: fogott ? (fogott.v0 != null ? fogott.id : null) : fut ? lebeg : null, ertek: fogott ? ertek : lebeg && HELY[lebeg].tip === 'huz' && fut ? ertekSzoveg(lebeg) : '', robban });
}

addEventListener('resize', () => { rajz.meretez(); lapEpit(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pontKuld(); ment(); } elozo = performance.now(); allapot(); });
addEventListener('pagehide', () => { pontKuld(); ment(); });
setInterval(() => { if (sim && !sim.s.vege && !document.hidden) ment(); }, 60000);

globalThis.HGWS_GOZ = { rajz, hang, get sim() { return sim; } };      // hibakereséshez a konzolból
menuNyit();
requestAnimationFrame(t => { elozo = t; requestAnimationFrame(kepkocka); });
