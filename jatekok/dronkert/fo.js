/* HGWS DRÓNKERT – indítás, főciklus, kódszerkesztő, feloldások, kézikönyv, mentés, ranglista. */
import { Gep, Hiba } from './nyelv.js?v=202612050918';
import { Vilag } from './vilag.js?v=202612050918';
import { Rajz } from './rajz.js?v=202612050918';
import { TARGY, FOLD, KONYV, KEZDO, MERETEK } from './adat.js?v=202612050918';

const KULCS = 'hgws-dronkert-v1', HANGK = 'hgws-dronkert-hang', GAME = 'dronkert', LH = 20;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const hu = v => Math.floor(v).toLocaleString('hu-HU');
const mp = t => `${Math.floor(t / 3600) ? Math.floor(t / 3600) + ':' : ''}${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t) % 60).padStart(2, '0')}`;

$('#ui').innerHTML = `
<div id="fent"><h1><img src="../../img/logo.webp" alt=""><span>DRÓNKERT</span></h1><div id="keszlet"></div>
  <div class="jobb"><span id="ido"></span><button id="bFut" class="fo">▶ Futtatás</button><button id="bUj" aria-label="Újrakezdés">↺</button><button id="bHang" aria-label="Hang">♪</button></div></div>
<div id="pKod"><div id="sorok"></div><div id="kodter"><div id="jelzo" hidden></div><div id="hibasor" hidden></div><pre id="szines"></pre><textarea id="kod" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div></div>
<div id="pKonzol"></div>
<div id="pKert"><canvas id="c"></canvas><div id="uzi" hidden></div></div>
<div id="pOldal"><div id="lapok"><button class="mobil" data-lap="kod">Kód</button><button class="mobil" data-lap="konzol">Konzol</button><button data-lap="fold">Feloldások</button><button data-lap="konyv">Kézikönyv</button></div><div id="lapT"></div></div>`;
const kod = $('#kod'), szines = $('#szines'), sorok = $('#sorok'), jelzo = $('#jelzo'), hibasor = $('#hibasor'), konzol = $('#pKonzol'), lapT = $('#lapT'), uzi = $('#uzi');

/* ---------- mentés ---------- */
let M = null; try { M = JSON.parse(localStorage.getItem(KULCS)); } catch (_) {} if (!M || M.v !== 1) M = { v: 1, kod: KEZDO, vilag: null };
let vilag = new Vilag(M.vilag), gep = null, kuldve = 0, hibaSor = 0;
const rajz = new Rajz($('#c'));
function ment() { M.kod = kod.value; M.vilag = vilag.s; try { localStorage.setItem(KULCS, JSON.stringify(M)); } catch (_) {} }
function pontKuld() { const p = vilag.pont(); if (p > kuldve) { kuldve = p; try { if (window.top !== window) parent.postMessage({ hgws: 'score', game: GAME, score: p }, location.origin); } catch (_) {} } }

/* ---------- hang (Web Audio, kapcsolható) ---------- */
const hang = { be: (() => { try { return localStorage.getItem(HANGK) !== '0'; } catch (_) { return true; } })(), ac: null,
  ut(f, h = .08, e = .05, tip = 'sine', f2 = 0) { if (!this.be) return; try { const ac = this.ac || (this.ac = new (window.AudioContext || window.webkitAudioContext)()); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + h); g.gain.setValueAtTime(e, t); g.gain.exponentialRampToValueAtTime(.0001, t + h); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + h + .02); } catch (_) {} } };
function hangEsem(e) { if (e.t === 'ad') hang.ut(520 + Math.min(600, e.db * 12), .09, .05, 'triangle', 880); else if (e.t === 'lep') hang.ut(150, .04, .012, 'square'); else if (e.t === 'locsol') hang.ut(1400, .12, .02, 'sawtooth', 500); else if (e.t === 'ultet') hang.ut(300, .06, .03, 'sine', 420); else if (e.t === 'szant' || e.t === 'tep') hang.ut(110, .08, .04, 'triangle', 70); else if (e.t === 'nagy') { hang.ut(660, .2, .06, 'triangle'); setTimeout(() => hang.ut(990, .3, .06, 'triangle'), 110); } else if (e.t === 'fold') { hang.ut(523, .15, .06, 'triangle'); setTimeout(() => hang.ut(784, .3, .06, 'triangle'), 120); } }

/* ---------- szerkesztő: színezés, sorszámok, behúzás ---------- */
const nevek = vilag.beepitett(() => {}), KSZ = new Set(['if', 'elif', 'else', 'while', 'for', 'in', 'def', 'return', 'break', 'continue', 'pass', 'and', 'or', 'not', 'True', 'False', 'None', 'global']);
function szinez() {
  const t = kod.value, re = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_À-ɏ][\wÀ-ɏ]*)/g; let ki = '', u = 0, m;
  while ((m = re.exec(t))) { ki += esc(t.slice(u, m.index)); u = re.lastIndex; const s = esc(m[0]);
    ki += m[1] ? `<span class="m">${s}</span>` : m[2] ? `<span class="s">${s}</span>` : m[3] ? `<span class="n">${s}</span>` : KSZ.has(m[4]) ? `<span class="k">${s}</span>` : nevek[m[4]] ? `<span class="${nevek[m[4]].t === 'k' ? 'c' : 'f'}">${s}</span>` : s; }
  szines.innerHTML = ki + esc(t.slice(u)) + '\n';
  const n = t.split('\n').length; if (sorok.dataset.n !== String(n)) { sorok.dataset.n = n; sorok.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n'); }
  gorget();
}
function gorget() { szines.scrollTop = kod.scrollTop; szines.scrollLeft = kod.scrollLeft; sorok.scrollTop = kod.scrollTop; sorJel(); }
function sorJel() { const h = (el, sor) => { el.hidden = !sor; if (sor) el.style.top = 10 + (sor - 1) * LH - kod.scrollTop + 'px'; }; h(jelzo, gep ? gep.sor : 0); h(hibasor, hibaSor); }
kod.value = M.kod; kod.addEventListener('scroll', gorget);
kod.addEventListener('input', () => { hibaSor = 0; szinez(); });
kod.addEventListener('keydown', e => {
  const a = kod.selectionStart, b = kod.selectionEnd, t = kod.value, be = s => { kod.setRangeText(s, a, b, 'end'); kod.dispatchEvent(new Event('input')); };
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); futValt(); }
  else if (e.key === 'Tab') { e.preventDefault(); be('    '); }
  else if (e.key === 'Enter') { e.preventDefault(); const sk = t.lastIndexOf('\n', a - 1) + 1, sor = t.slice(sk, a), beh = sor.match(/^ */)[0]; be('\n' + beh + (/:\s*(#.*)?$/.test(sor) ? '    ' : '')); }
  else if (e.key === 'Backspace' && a === b && a >= 4 && /^ +$/.test(t.slice(t.lastIndexOf('\n', a - 1) + 1, a)) && t.slice(a - 4, a) === '    ') { e.preventDefault(); kod.setRangeText('', a - 4, a, 'end'); kod.dispatchEvent(new Event('input')); }
});

/* ---------- konzol ---------- */
function ir(s, o = '') { const d = document.createElement('div'); d.className = o; d.textContent = s; konzol.append(d); while (konzol.children.length > 200) konzol.firstChild.remove(); konzol.scrollTop = konzol.scrollHeight; }

/* ---------- futtatás ---------- */
function indit() {
  hibaSor = 0; try { gep = new Gep(kod.value, vilag.beepitett(s => ir(s))); ir('▶ A program elindult.', 'halv'); } catch (e) { gep = null; hiba(e); }
  gombok(); ment();
}
function allj(u) { if (!gep) return; gep = null; if (u) ir(u, 'halv'); gombok(); sorJel(); }
function hiba(e) { if (!(e instanceof Hiba)) { console.error(e); ir('Belső hiba: ' + e.message, 'hiba'); } else { hibaSor = e.sor || 0; ir(`${e.sor ? e.sor + '. sor: ' : ''}${e.message}`, 'hiba'); } hang.ut(140, .2, .05, 'sawtooth', 90); gep = null; gombok(); sorJel(); if (document.body.dataset.lap === 'kod' && matchMedia('(max-width:820px)').matches) lapValt('konzol'); }
function futValt() { if (gep) allj('■ Leállítva.'); else indit(); }
function gombok() { const b = $('#bFut'); b.textContent = gep ? '■ Állj' : '▶ Futtatás'; b.className = gep ? 'all' : 'fo'; $('#bHang').classList.toggle('on', hang.be); }

/* ---------- felső sáv, lapok ---------- */
function fent() {
  const s = vilag.s; $('#ido').textContent = (s.kesz != null ? '🏆 ' + mp(s.kesz) + ' · ' : '') + mp(s.ido);
  const l = Object.keys(TARGY).filter(t => t !== 'Viz' ? s.k[t] > 0 || t === 'Szena' : vilag.szint('viz')).map(t => `<span class="chip" title="${TARGY[t].n}">${TARGY[t].i} <b>${hu(s.k[t])}${t === 'Viz' ? ' / ' + vilag.tartaly() : ''}</b></span>`).join('');
  const k = $('#keszlet'); if (k.innerHTML !== l) k.innerHTML = l;
}
let oldalLap = 'fold', lapJel = '';
function lapValt(l) { document.body.dataset.lap = l; if (l === 'fold' || l === 'konyv') oldalLap = l; for (const b of document.querySelectorAll('#lapok button')) b.classList.toggle('on', b.dataset.lap === (matchMedia('(max-width:820px)').matches ? l : oldalLap)); lapJel = ''; lapRajz(); if (l === 'kod') szinez(); }
function lapRajz() {
  const s = vilag.s, jel = oldalLap + JSON.stringify(s.f) + (oldalLap === 'fold' ? FOLD.map(f => +vilag.veheto(f.id)).join('') + FOLD.map(f => { const a = vilag.ar(f.id); return a ? Object.keys(a).map(t => +(s.k[t] >= a[t])).join('') : ''; }).join('|') : '');
  if (jel === lapJel) return; lapJel = jel;
  if (oldalLap === 'fold') lapT.innerHTML = FOLD.map(f => { const sz = vilag.szint(f.id), a = vilag.ar(f.id), zart = f.kell && !vilag.szint(f.kell);
    return `<div class="kartya ${!a ? 'kesz' : zart ? 'zart' : ''}"><div class="f"><b>${f.n}</b>${f.szint.length > 1 ? `<small>${sz} / ${f.szint.length}</small>` : sz ? '<small>✓</small>' : ''}</div><p>${esc(f.l)}${f.id === 'bovites' ? ` Most: ${s.n}×${s.n}.` : ''}</p>` +
      (a ? `<div class="ar">${Object.keys(a).map(t => `<span class="chip ${s.k[t] >= a[t] ? '' : 'keves'}">${TARGY[t].i} ${hu(a[t])}</span>`).join('')}<button class="kis ${vilag.veheto(f.id) ? 'fo' : ''}" data-f="${f.id}" ${vilag.veheto(f.id) ? '' : 'disabled'}>${zart ? 'Előbb: ' + FOLD.find(x => x.id === f.kell).n : 'Feloldás'}</button></div>` : '') + `</div>`; }).join('');
  else lapT.innerHTML = KONYV.filter(k => !k[2] || vilag.szint(k[2])).map(k => `<div class="konyv"><code>${esc(k[0])}</code><p>${esc(k[1])}</p></div>`).join('');
}
function uzenet(html, gombok2) { uzi.innerHTML = html + (gombok2 ? `<div class="gsor">${gombok2.map(([n, o], i) => `<button class="kis ${o || ''}" data-u="${i}">${n}</button>`).join('')}</div>` : ''); uzi.hidden = false; uzi.onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; uzi.hidden = true; const f = gombok2[+b.dataset.u][2]; f && f(); }; }

$('#ui').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'bFut') futValt();
  else if (b.id === 'bHang') { hang.be = !hang.be; try { localStorage.setItem(HANGK, hang.be ? '1' : '0'); } catch (_) {} gombok(); }
  else if (b.id === 'bUj') uzenet('Újrakezded a kertet? A készlet és a feloldások elvesznek, a kódod megmarad.', [['Újrakezdés', 'all', () => { allj(); vilag = new Vilag(null); kuldve = 0; konzol.textContent = ''; lapJel = ''; ment(); }], ['Mégse']]);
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
  if (gep) { try { if (gep.lep(vilag.sebesseg() * dt)) allj('■ A program véget ért.'); } catch (e) { hiba(e); } }
  for (const e of vilag.esem) { rajz.esemeny(e, vilag); hangEsem(e); } vilag.esem.length = 0;
  if (gep) sorJel();
  if ((hudIdo -= dt) <= 0) { hudIdo = 0.25; fent(); lapRajz(); }
  rajz.rajzol(vilag, dt);
}
addEventListener('resize', () => { rajz.meretez(); lapValt(document.body.dataset.lap); });
document.addEventListener('visibilitychange', () => { elozo = performance.now(); if (document.hidden) { ment(); pontKuld(); } });
addEventListener('pagehide', () => { ment(); pontKuld(); });
setInterval(() => { if (!document.hidden) ment(); }, 10000);
globalThis.HGWS_DRON = { get vilag() { return vilag; }, get gep() { return gep; } };      // hibakereséshez a konzolból
kuldve = 0; szinez(); gombok(); lapValt(matchMedia('(max-width:820px)').matches ? 'kod' : 'fold'); fent();
ir('HGWS Drónkert – írd meg a drón programját, aztán Futtatás (Ctrl+Enter).', 'halv');
requestAnimationFrame(t => { elozo = t; requestAnimationFrame(kepkocka); });
