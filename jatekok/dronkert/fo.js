/* HGWS DRÓNKERT – indítás, főciklus, kódszerkesztő, feloldások, kézikönyv, mentés, ranglista. */
import { Gep, Hiba, hasznalt, szoveg } from './nyelv.js?v=202612091344';
import { Vilag } from './vilag.js?v=202612091344';
import { Rajz } from './rajz.js?v=202612091344';
import { javaslatok } from './kieg.js?v=202612091344';
import { formaz, kurzorUtan } from './formaz.js?v=202612091344';
import { TARGY, FOLD, KONYV, KEZDO, MERETEK, NYELVI, CELOK, OKTATO } from './adat.js?v=202612091344';

const KULCS = 'hgws-dronkert-v1', HANGK = 'hgws-dronkert-hang', GAME = 'dronkert', LH = 20;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const hu = v => Math.floor(v).toLocaleString('hu-HU');
const mp = t => `${Math.floor(t / 3600) ? Math.floor(t / 3600) + ':' : ''}${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t) % 60).padStart(2, '0')}`;

$('#ui').innerHTML = `
<div id="fent"><h1><img src="../../img/logo.webp" alt=""><span>DRÓNKERT</span></h1><div id="keszlet"></div>
  <div class="jobb"><span id="ido"></span><button id="bFut" class="fo">▶ Futtatás</button><button id="bSzun" aria-label="Szünet">❚❚</button><button id="bLep" aria-label="Egy lépés">⏭</button><button id="bUj" aria-label="Újrakezdés">↺</button><button id="bHang" aria-label="Hang">♪</button></div></div>
<div id="pKod"><div id="fajlok"></div><div id="szerk"><div id="sorok"></div><div id="kodter"><div id="jelzo" hidden></div><div id="hibasor" hidden></div><pre id="szines"></pre><textarea id="kod" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea><div id="kieg" hidden></div></div></div></div>
<div id="pKonzol"></div>
<div id="pKert"><canvas id="c"></canvas><div id="uzi" hidden></div></div>
<div id="pOldal"><div id="lapok"><button class="mobil" data-lap="kod">Kód</button><button class="mobil" data-lap="konzol">Konzol</button><button data-lap="okt">Oktató</button><button data-lap="fold">Feloldások</button><button data-lap="cel">Célok</button><button data-lap="valt">Változók</button><button data-lap="konyv">Kézikönyv</button></div><div id="lapT"></div></div>`;
const kod = $('#kod'), kodter = $('#kodter'), szines = $('#szines'), sorok = $('#sorok'), jelzo = $('#jelzo'), hibasor = $('#hibasor'), konzol = $('#pKonzol'), lapT = $('#lapT'), uzi = $('#uzi');

/* ---------- mentés ---------- */
let M = null; try { M = JSON.parse(localStorage.getItem(KULCS)); } catch (_) {} if (!M || M.v !== 1) M = { v: 1, vilag: null };
if (!M.fajlok) { M.fajlok = [{ n: 'main', kod: M.kod || KEZDO }]; M.akt = 0; delete M.kod; } if (M.okt == null) M.okt = M.vilag ? -1 : 0;
let oktNez = M.okt; // a megnyitott lecke: vissza lehet lapozni, a haladás (M.okt) közben megmarad
let vilag = new Vilag(M.vilag), gep = null, kuldve = 0, hibaSor = 0, szunet = false;
const rajz = new Rajz($('#c'));
function ment() { M.fajlok[M.akt].kod = kod.value; M.vilag = vilag.s; try { localStorage.setItem(KULCS, JSON.stringify(M)); } catch (_) {} }
function pontKuld() { const p = vilag.pont(); if (p > kuldve) { kuldve = p; try { if (window.top !== window) parent.postMessage({ hgws: 'score', game: GAME, score: p }, location.origin); } catch (_) {} } }

/* ---------- hang (Web Audio, kapcsolható) ---------- */
const hang = { be: (() => { try { return localStorage.getItem(HANGK) !== '0'; } catch (_) { return true; } })(), ac: null,
  ut(f, h = .08, e = .05, tip = 'sine', f2 = 0) { if (!this.be) return; try { const ac = this.ac || (this.ac = new (window.AudioContext || window.webkitAudioContext)()); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + h); g.gain.setValueAtTime(e, t); g.gain.exponentialRampToValueAtTime(.0001, t + h); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + h + .02); } catch (_) {} } };
function hangEsem(e) { if (e.t === 'ad') hang.ut(520 + Math.min(600, e.db * 12), .09, .05, 'triangle', 880); else if (e.t === 'lep') hang.ut(150, .04, .012, 'square'); else if (e.t === 'locsol') hang.ut(1400, .12, .02, 'sawtooth', 500); else if (e.t === 'ultet') hang.ut(300, .06, .03, 'sine', 420); else if (e.t === 'szant' || e.t === 'tep') hang.ut(110, .08, .04, 'triangle', 70); else if (e.t === 'nagy') { hang.ut(660, .2, .06, 'triangle'); setTimeout(() => hang.ut(990, .3, .06, 'triangle'), 110); } else if (e.t === 'fold') { hang.ut(523, .15, .06, 'triangle'); setTimeout(() => hang.ut(784, .3, .06, 'triangle'), 120); } }

/* ---------- szerkesztő: színezés, sorszámok, behúzás ---------- */
const nevek = vilag.beepitett(() => {}), KSZ = new Set(['if', 'elif', 'else', 'while', 'for', 'in', 'def', 'return', 'break', 'continue', 'pass', 'and', 'or', 'not', 'True', 'False', 'None', 'global', 'import', 'from']);
function szinez() {
  const t = kod.value, re = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_À-ɏ][\wÀ-ɏ]*)/g; let ki = '', u = 0, m;
  while ((m = re.exec(t))) { ki += esc(t.slice(u, m.index)); u = re.lastIndex; const s = esc(m[0]);
    ki += m[1] ? `<span class="m">${s}</span>` : m[2] ? `<span class="s">${s}</span>` : m[3] ? `<span class="n">${s}</span>` : KSZ.has(m[4]) ? `<span class="k">${s}</span>` : nevek[m[4]] ? `<span class="${nevek[m[4]].t === 'bi' ? 'f' : 'c'}">${s}</span>` : s; }
  szines.innerHTML = ki + esc(t.slice(u)) + '\n';
  const n = t.split('\n').length; if (sorok.dataset.n !== String(n)) { sorok.dataset.n = n; sorok.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n'); }
  gorget();
}
function gorget() { if (K) kiegRajz(); szines.scrollTop = kod.scrollTop; szines.scrollLeft = kod.scrollLeft; sorok.scrollTop = kod.scrollTop; sorJel(); }
function sorJel() { const h = (el, sor) => { el.hidden = !sor; if (sor) el.style.top = 10 + (sor - 1) * LH - kod.scrollTop + 'px'; }; h(jelzo, gep ? gep.foSor : 0); h(hibasor, hibaSor); }
/* programfájlok: lapok a szerkesztő fölött */
function fajlRajz() { $('#fajlok').innerHTML = M.fajlok.map((f, i) => `<button class="kis ${i === M.akt ? 'on' : ''}" data-fajl="${i}">${esc(f.n)}${i && i === M.akt ? ' <span data-torol="1">✕</span>' : ''}</button>`).join('') + '<button class="kis" data-ujfajl="1" aria-label="Új fájl">+</button><button class="kis" data-formaz="1" id="bForm">Formázás</button>'; }
function fajlValt(i) { M.fajlok[M.akt].kod = kod.value; M.akt = i; kod.value = M.fajlok[i].kod; kod.scrollTop = 0; hibaSor = 0; fajlRajz(); szinez(); }
kod.value = M.fajlok[M.akt].kod; kod.addEventListener('scroll', gorget);
kod.addEventListener('input', () => { hibaSor = 0; szinez(); kiegNyit(false); });
/* kódkiegészítés: felugró lista a kurzornál (nyilak, Enter/Tab, Esc; Ctrl+Szóköz mindent mutat) */
const kieg = $('#kieg'), PAR = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" }; let K = null, betuSz = 0;
function kiegZar() { K = null; kieg.hidden = true; }
function kiegNyit(mind) {
  const r = kod.selectionStart === kod.selectionEnd ? javaslatok(kod.value, kod.selectionStart, { szint: id => vilag.szint(id), fajlok: M.fajlok.map((f, i) => i === M.akt ? { n: f.n, kod: kod.value } : f), akt: M.akt }, mind) : null;
  if (!r) return kiegZar();
  K = { ...r, i: 0 }; kiegRajz();
}
function kiegRajz() {
  kieg.innerHTML = K.lista.map((j, i) => `<div class="${i === K.i ? 'on' : ''}" data-i="${i}"><i class="t${j.t}"></i><span>${[...j.c].map((c, x) => j.h.includes(x) ? `<b>${esc(c)}</b>` : esc(c)).join('')}</span>${j.d ? `<small>${esc(j.d)}</small>` : ''}</div>`).join('');
  kieg.hidden = false;
  if (!betuSz) { const s = document.createElement('span'); s.textContent = 'M'.repeat(20); s.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; kodter.append(s); betuSz = s.getBoundingClientRect().width / 20; s.remove(); }
  const t = kod.value, sk = t.lastIndexOf('\n', K.tol - 1) + 1, sor = t.slice(0, K.tol).split('\n').length, y = 10 + sor * LH - kod.scrollTop, x = 12 + (K.tol - sk) * betuSz - kod.scrollLeft, h = kieg.offsetHeight;
  kieg.style.left = Math.max(4, Math.min(x - 26, kodter.clientWidth - kieg.offsetWidth - 4)) + 'px';
  kieg.style.top = (y + h > kodter.clientHeight - 4 && y - LH - h > 0 ? y - LH - h : y) + 'px';
  const on = kieg.children[K.i]; if (on) kieg.scrollTop = Math.max(Math.min(kieg.scrollTop, on.offsetTop), on.offsetTop + on.offsetHeight - kieg.clientHeight);
}
function kiegBe(i) {
  const j = K.lista[i], tol = K.tol; kiegZar(); kod.focus();
  kod.setRangeText(j.be, tol, kod.selectionStart, 'end'); const k = tol + (j.kur == null ? j.be.length : j.kur); kod.setSelectionRange(k, k);
  kod.dispatchEvent(new Event('input'));
}
kieg.addEventListener('pointerdown', e => { e.preventDefault(); const d = e.target.closest('[data-i]'); if (d) kiegBe(+d.dataset.i); });
kod.addEventListener('blur', kiegZar); kod.addEventListener('pointerdown', kiegZar);
kod.addEventListener('keyup', e => { if (K && ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) kiegZar(); });
/* kódformázás: gomb, Shift+Alt+F, és minden futtatás előtt magától */
function formazas() {
  const regi = kod.value, uj = formaz(regi); if (uj === regi) return;
  const k = kurzorUtan(regi, uj, kod.selectionStart); kiegZar();
  if (document.activeElement === kod) { kod.select(); if (!document.execCommand('insertText', false, uj)) kod.value = uj; } else kod.value = uj;
  if (kod.value !== uj) kod.value = uj;
  kod.setSelectionRange(k, k); hibaSor = 0; szinez(); kiegZar();
}
/* megjegyzés: Ctrl+K, C megjegyzésbe teszi a kijelölt sorokat, Ctrl+K, U kiveszi; Ctrl+/ váltja */
let akkord = 0;
function megjegyzes(mod) {
  const t = kod.value, a = kod.selectionStart, b = kod.selectionEnd, tol = t.lastIndexOf('\n', a - 1) + 1, veg = b > a && t[b - 1] === '\n' ? b - 1 : b;
  let ig = t.indexOf('\n', veg); if (ig < 0) ig = t.length;
  const sorok = t.slice(tol, ig).split('\n'), elok = sorok.filter(s => s.trim()); if (!elok.length) return;
  if (mod === 'valt') mod = elok.every(s => /^\s*#/.test(s)) ? 'ki' : 'be';
  const beh = Math.min(...elok.map(s => s.match(/^ */)[0].length));
  const uj = sorok.map(s => !s.trim() ? s : mod === 'be' ? s.slice(0, beh) + '# ' + s.slice(beh) : s.replace(/^(\s*)# ?/, '$1')).join('\n');
  kiegZar(); kod.setRangeText(uj, tol, ig, 'select');
  if (a === b) { const k = Math.max(tol, a + uj.length - (ig - tol)); kod.setSelectionRange(k, k); }
  kod.dispatchEvent(new Event('input')); kiegZar();
}
kod.addEventListener('keydown', e => {
  const a = kod.selectionStart, b = kod.selectionEnd, t = kod.value, be = s => { kod.setRangeText(s, a, b, 'end'); kod.dispatchEvent(new Event('input')); };
  if (e.shiftKey && e.altKey && e.code === 'KeyF') { e.preventDefault(); formazas(); return; }
  if (e.ctrlKey || e.metaKey) {
    const k = e.key.toLowerCase(), volt = akkord && Date.now() - akkord < 3000;
    if (k === 'k' && !e.shiftKey && !e.altKey) { e.preventDefault(); akkord = Date.now(); return; }
    if (volt && (k === 'c' || k === 'u')) { e.preventDefault(); akkord = 0; megjegyzes(k === 'c' ? 'be' : 'ki'); return; }
    if (e.key === '/' || e.code === 'Slash') { e.preventDefault(); akkord = 0; megjegyzes('valt'); return; }
  }
  if (e.key !== 'Control' && e.key !== 'Meta') akkord = 0;
  const kov = t[a] || '', modos = e.ctrlKey || e.metaKey || e.altKey;
  if (K && !modos && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); K.i = (K.i + (e.key === 'ArrowDown' ? 1 : K.lista.length - 1)) % K.lista.length; kiegRajz(); return; }
  if (K && !modos && !e.shiftKey && (e.key === 'Enter' || e.key === 'Tab')) { e.preventDefault(); kiegBe(K.i); return; }
  if (K && e.key === 'Escape') { e.preventDefault(); kiegZar(); return; }
  if ((e.ctrlKey || e.metaKey) && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); kiegNyit(true); return; }
  // zárójel- és idézőjelpár
  if (!modos && a === b && (e.key === ')' || e.key === ']' || e.key === '}' || e.key === '"' || e.key === "'") && kov === e.key) { e.preventDefault(); kod.setSelectionRange(a + 1, a + 1); return; }
  if (!modos && a === b && PAR[e.key] && (!kov || /[\s)\]}:,]/.test(kov)) && !(PAR[e.key] === e.key && /[\wÀ-ɏ"']/.test(t[a - 1] || ''))) { e.preventDefault(); kod.setRangeText(e.key + PAR[e.key], a, a, 'end'); kod.setSelectionRange(a + 1, a + 1); kod.dispatchEvent(new Event('input')); return; }
  if (e.key === 'Backspace' && a === b && a && PAR[t[a - 1]] === kov && kov) { e.preventDefault(); kod.setRangeText('', a - 1, a + 1, 'end'); kod.dispatchEvent(new Event('input')); return; }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); futValt(); }
  else if (e.key === 'Tab') { e.preventDefault(); be('    '); }
  else if (e.key === 'Enter') { e.preventDefault(); const sk = t.lastIndexOf('\n', a - 1) + 1, sor = t.slice(sk, a), beh = sor.match(/^ */)[0]; be('\n' + beh + (/:\s*(#.*)?$/.test(sor) ? '    ' : '')); }
  else if (e.key === 'Backspace' && a === b && a >= 4 && /^ +$/.test(t.slice(t.lastIndexOf('\n', a - 1) + 1, a)) && t.slice(a - 4, a) === '    ') { e.preventDefault(); kod.setRangeText('', a - 4, a, 'end'); kod.dispatchEvent(new Event('input')); }
});

/* ---------- konzol ---------- */
function ir(s, o = '') { const d = document.createElement('div'); d.className = o; d.textContent = s; konzol.append(d); while (konzol.children.length > 200) konzol.firstChild.remove(); konzol.scrollTop = konzol.scrollHeight; }

/* ---------- futtatás ---------- */
function indit() {
  formazas(); hibaSor = 0; szunet = false; vilag.dronTorles(); M.fajlok[M.akt].kod = kod.value;
  try { gep = new Gep(kod.value, vilag.beepitett(s => ir(s), () => gep), null, { fajl: n => { const f = M.fajlok.find(x => x.n === n); return f ? f.kod : null; }, szalVege: id => vilag.dronVege(id) });
    for (const [e, sor] of hasznalt(gep.fa)) if (!vilag.szint(e === 'import' ? 'fuggveny' : e)) throw new Hiba(`Ehhez előbb fel kell oldani ${NYELVI[e]} (Feloldások lap).`, sor);
    ir('▶ A program elindult.', 'halv'); } catch (e) { gep = null; hiba(e); }
  gombok(); ment();
}
function allj(u) { if (!gep) return; gep = null; szunet = false; vilag.dronTorles(); if (u) ir(u, 'halv'); gombok(); sorJel(); }
function lepes() { if (!gep) { indit(); if (!gep) return; } szunet = true; try { if (gep.lep(0, true)) allj('■ A program véget ért.'); } catch (e) { hiba(e); } gombok(); sorJel(); lapJel = ''; }
function hiba(e) { if (!(e instanceof Hiba)) { console.error(e); ir('Belső hiba: ' + e.message, 'hiba'); } else { hibaSor = e.sor || 0; ir(`${e.sor ? e.sor + '. sor: ' : ''}${e.message}`, 'hiba'); } hang.ut(140, .2, .05, 'sawtooth', 90); gep = null; szunet = false; vilag.dronTorles(); gombok(); sorJel(); if (document.body.dataset.lap === 'kod' && matchMedia('(max-width:820px)').matches) lapValt('konzol'); }
function futValt() { if (gep) allj('■ Leállítva.'); else indit(); }
function gombok() { const b = $('#bFut'); b.textContent = gep ? '■ Állj' : '▶ Futtatás'; b.className = gep ? 'all' : 'fo'; $('#bHang').classList.toggle('on', hang.be); $('#bSzun').classList.toggle('on', szunet); $('#bSzun').disabled = !gep; }

/* ---------- felső sáv, lapok ---------- */
function fent() {
  const s = vilag.s; $('#ido').textContent = (s.kesz != null ? '🏆 ' + mp(s.kesz) + ' · ' : '') + mp(s.ido);
  const l = Object.keys(TARGY).filter(t => t === 'Viz' ? vilag.szint('viz') : t === 'Tragya' ? vilag.szint('tragya') : s.k[t] > 0 || t === 'Szena').map(t => `<span class="chip" title="${TARGY[t].n}">${TARGY[t].i} <b>${hu(s.k[t])}${t === 'Viz' ? ' / ' + vilag.tartaly() : t === 'Tragya' ? ' / ' + vilag.tragyaMax() : ''}</b></span>`).join('');
  const k = $('#keszlet'); if (k.innerHTML !== l) k.innerHTML = l;
}
let oldalLap = 'fold', lapJel = '';
function lapValt(l) { document.body.dataset.lap = l; if (l === 'okt') document.querySelector('#lapok [data-lap=okt]').classList.remove('uj'); if (l !== 'kod' && l !== 'konzol') oldalLap = l; for (const b of document.querySelectorAll('#lapok button')) b.classList.toggle('on', b.dataset.lap === (matchMedia('(max-width:820px)').matches ? l : oldalLap)); lapJel = ''; lapRajz(); if (l === 'kod') szinez(); }
function lapRajz() {
  const s = vilag.s, jel = oldalLap + JSON.stringify(s.f) + (oldalLap === 'fold' ? FOLD.map(f => +vilag.veheto(f.id)).join('') + FOLD.map(f => { const a = vilag.ar(f.id); return a ? Object.keys(a).map(t => +(s.k[t] >= a[t])).join('') : ''; }).join('|')
    : oldalLap === 'cel' ? Object.keys(s.cel).length : oldalLap === 'okt' ? oktNez + '/' + M.okt : oldalLap === 'valt' ? (gep ? gep.valtozok().map(([k, v]) => k + szoveg(v, true)).join('\n') + vilag.dronDb() : '-') : '');
  if (jel === lapJel) return; lapJel = jel; lapT.classList.toggle('egy', oldalLap === 'okt');
  if (oldalLap === 'fold') lapT.innerHTML = FOLD.map(f => { const sz = vilag.szint(f.id), a = vilag.ar(f.id), zart = f.kell && !vilag.szint(f.kell);
    return `<div class="kartya ${!a ? 'kesz' : zart ? 'zart' : ''}"><div class="f"><b>${f.n}</b>${f.szint.length > 1 ? `<small>${sz} / ${f.szint.length}</small>` : sz ? '<small>✓</small>' : ''}</div><p>${esc(f.l)}${f.id === 'bovites' ? ` Most: ${s.n}×${s.n}.` : ''}</p>` +
      (a ? `<div class="ar">${Object.keys(a).map(t => `<span class="chip ${s.k[t] >= a[t] ? '' : 'keves'}">${TARGY[t].i} ${hu(a[t])}</span>`).join('')}<button class="kis ${vilag.veheto(f.id) ? 'fo' : ''}" data-f="${f.id}" ${vilag.veheto(f.id) ? '' : 'disabled'}>${zart ? 'Előbb: ' + FOLD.find(x => x.id === f.kell).n : 'Feloldás'}</button></div>` : '') + `</div>`; }).join('');
  else if (oldalLap === 'cel') lapT.innerHTML = CELOK.map(([id, sz]) => `<div class="konyv ${s.cel[id] ? 'megvan' : ''}"><b>${s.cel[id] ? '🏅' : '○'} ${esc(sz)}</b></div>`).join('');
  else if (oldalLap === 'valt') lapT.innerHTML = gep ? (gep.valtozok().map(([k, v]) => `<div class="konyv"><code>${esc(k)}</code><p>${esc(szoveg(v, true)).slice(0, 300)}</p></div>`).join('') || '<div class="konyv"><p>A programnak még nincs változója.</p></div>') + `<div class="konyv"><code>drónok</code><p>${vilag.dronDb()} / ${vilag.maxDron()}</p></div>` : '<div class="konyv"><p>Itt látszanak a futó program változói. A ❚❚ megállítja, a ⏭ egy utasítást léptet.</p></div>';
  else if (oldalLap === 'okt') { const i = oktNez, l = OKTATO[i];
    lapT.innerHTML = i < 0 || !l ? `<div class="kartya"><div class="f"><b>Az oktató ki van kapcsolva</b></div><div class="ar"><button class="kis" data-okt="0">Elölről</button></div></div>`
      : `<div class="kartya okt"><div class="f"><b>${i + 1}. ${esc(l.c)}</b><small>${i < M.okt ? '✓ ' : ''}${i + 1} / ${OKTATO.length}</small></div><p>${esc(l.sz)}</p>${l.kod ? `<pre>${esc(l.kod)}</pre>` : ''}<div class="ar">${l.kod ? '<button class="kis fo" data-okt="be">Beillesztés a szerkesztőbe</button>' : ''}${i > 0 ? '<button class="kis" data-okt="vissza">◀ Előző</button>' : ''}${i < OKTATO.length - 1 ? '<button class="kis" data-okt="tovabb">Következő ▶</button>' : ''}<button class="kis" data-okt="ki">Kikapcsolás</button></div></div>`; }
  else lapT.innerHTML = KONYV.filter(k => !k[2] || vilag.szint(k[2])).map(k => `<div class="konyv"><code>${esc(k[0])}</code><p>${esc(k[1])}</p></div>`).join('');
}
function uzenet(html, gombok2) { uzi.innerHTML = html + (gombok2 ? `<div class="gsor">${gombok2.map(([n, o], i) => `<button class="kis ${o || ''}" data-u="${i}">${n}</button>`).join('')}</div>` : ''); uzi.hidden = false; uzi.onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; uzi.hidden = true; const f = gombok2[+b.dataset.u][2]; f && f(); }; }

$('#ui').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'bFut') futValt();
  else if (b.id === 'bSzun') { if (gep) { szunet = !szunet; gombok(); } }
  else if (b.id === 'bLep') lepes();
  else if (e.target.dataset.torol) { if (!gep) { M.fajlok.splice(M.akt, 1); M.akt = 0; kod.value = M.fajlok[0].kod; fajlRajz(); szinez(); ment(); } }
  else if (b.dataset.fajl) fajlValt(+b.dataset.fajl);
  else if (b.dataset.formaz) formazas();
  else if (b.dataset.ujfajl) { let k = 2; while (M.fajlok.some(f => f.n === 'fajl' + k)) k++; M.fajlok.push({ n: 'fajl' + k, kod: '' }); fajlValt(M.fajlok.length - 1); kod.focus(); }
  else if (b.dataset.okt) { const o = b.dataset.okt; if (o === 'be') { if (gep) allj('■ Leállítva.'); kod.value = OKTATO[oktNez].kod; hibaSor = 0; szinez(); if (matchMedia('(max-width:820px)').matches) lapValt('kod'); } else { oktNez = o === 'ki' ? -1 : o === 'tovabb' ? oktNez + 1 : o === 'vissza' ? oktNez - 1 : 0; if (o !== 'vissza' && (o !== 'tovabb' || oktNez > M.okt)) M.okt = oktNez; } lapJel = ''; lapRajz(); ment(); }
  else if (b.id === 'bHang') { hang.be = !hang.be; try { localStorage.setItem(HANGK, hang.be ? '1' : '0'); } catch (_) {} gombok(); }
  else if (b.id === 'bUj') uzenet('Újrakezded a kertet? A készlet és a feloldások elvesznek, a kódod megmarad.', [['Újrakezdés', 'all', () => { allj(); vilag = new Vilag(null); kuldve = 0; M.okt = oktNez = 0; konzol.textContent = ''; lapJel = ''; ment(); }], ['Mégse']]);
  else if (b.dataset.lap) lapValt(b.dataset.lap);
  else if (b.dataset.f) { const id = b.dataset.f; if (vilag.vesz(id)) { const f = FOLD.find(x => x.id === id); ir(`✓ Feloldva: ${f.n}${id === 'bovites' ? ` (${MERETEK[vilag.szint(id)]}×${MERETEK[vilag.szint(id)]})` : f.szint.length > 1 ? ' ' + vilag.szint(id) + '. szint' : ''}`, 'jo');
    if (id === 'arany') { ir(`🏆 Megvan az Arany Locsolófej! Idő: ${mp(vilag.s.kesz)}, pontszám: ${hu(vilag.pont())}.`, 'arany'); uzenet(`🏆 Megvan az Arany Locsolófej!<br>Idő: ${mp(vilag.s.kesz)} · ${hu(vilag.pont())} pont`, [['Rendben', 'fo']]); pontKuld(); }
    lapJel = ''; lapRajz(); ment(); } }
});

/* ---------- főciklus ---------- */
let elozo = 0, hudIdo = 0;
function kepkocka(most) {
  requestAnimationFrame(kepkocka); const dt = Math.min(0.1, Math.max(0, (most - elozo) / 1000)); elozo = most;
  vilag.lep(dt);
  if (gep && !szunet) { try { if (gep.lep(vilag.sebesseg() * dt)) allj('■ A program véget ért.'); } catch (e) { hiba(e); } }
  for (const e of vilag.esem) { rajz.esemeny(e, vilag); hangEsem(e); } vilag.esem.length = 0;
  if (gep) sorJel();
  if ((hudIdo -= dt) <= 0) { hudIdo = 0.25; fent(); for (const c of vilag.celok()) { ir('🏅 Cél teljesítve: ' + c, 'arany'); hang.ut(784, .25, .05, 'triangle'); }
    if (M.okt >= 0 && OKTATO[M.okt] && M.okt < OKTATO.length - 1 && OKTATO[M.okt].ok(vilag)) { oktNez = ++M.okt; ir('🎓 Új lecke: ' + OKTATO[M.okt].c, 'jo'); hang.ut(660, .2, .05, 'triangle'); if (oldalLap !== 'okt') document.querySelector('#lapok [data-lap=okt]').classList.add('uj'); lapJel = ''; }
    lapRajz(); }
  rajz.rajzol(vilag, dt);
}
addEventListener('resize', () => { rajz.meretez(); lapValt(document.body.dataset.lap); });
document.addEventListener('visibilitychange', () => { elozo = performance.now(); if (document.hidden) { ment(); pontKuld(); } });
addEventListener('pagehide', () => { ment(); pontKuld(); });
setInterval(() => { if (!document.hidden) ment(); }, 10000);
globalThis.HGWS_DRON = { get vilag() { return vilag; }, get gep() { return gep; } };      // hibakereséshez a konzolból
kuldve = 0; fajlRajz(); szinez(); gombok(); oldalLap = M.okt >= 0 ? 'okt' : 'fold'; lapValt(matchMedia('(max-width:820px)').matches ? 'kod' : oldalLap); fent();
ir('HGWS Drónkert – írd meg a drón programját, aztán Futtatás (Ctrl+Enter).', 'halv');
requestAnimationFrame(t => { elozo = t; requestAnimationFrame(kepkocka); });
