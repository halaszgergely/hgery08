/* HGWS LOCSOLÓLIGA – menü, bemenet, főciklus, hang, online (gazda-hiteles, a kliens előre lejátssza a saját bemenetét). */
import { TPS, DT, newWorld, step, bot, pack, unpack, packIn, unpackIn, MAXV } from './sim.js?v=202612091344';
import { Rajz, SZINCSS } from './rajz.js?v=202612091344';
import { joinRoom, localSignal, fireSignal } from '../../js/net.js?v=202612091344';

const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), LOCAL = Q.has('local'), GAME = 'locsololiga', HK = 'hgws-locsololiga-hang', BK = 'hgws-locsololiga-best', CK = 'hgws-locsololiga-beall';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BOTNEV = ['Slag Sanyi', 'Csap Csaba', 'Szórófej Szabi', 'Vödör Vili', 'Kanna Kata', 'Pumpa Pista'], SZINT = ['Kezdő', 'Profi', 'Bajnok'];
const R = new Rajz($('#c'));
let W = null, en = -1, mod = 'demo', acc = 0, elozoT = 0, szunet = false, vegT = 0, kuldve = false, P = {};
let B = { n: 1, diff: 1, len: 300 }; try { B = { ...B, ...JSON.parse(localStorage.getItem(CK) || '{}') }; } catch (_) {}
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); }

/* ---------------------------------------------------------------- hang */
const Hang = { on: localStorage.getItem(HK) !== '0', c: null,
  init() { if (this.c || !this.on) return; try { const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.ki = c.createGain(); this.ki.gain.value = .5; this.ki.connect(c.destination);
    this.mo = c.createOscillator(); this.mo.type = 'sawtooth'; const f = this.mf = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; this.mg = c.createGain(); this.mg.gain.value = 0; this.mo.connect(f); f.connect(this.mg); this.mg.connect(this.ki); this.mo.start();
    const n = c.sampleRate, buf = c.createBuffer(1, n, n), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.zaj = buf;
    const z = c.createBufferSource(); z.buffer = buf; z.loop = true; const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 1400; bf.Q.value = .6; this.tg = c.createGain(); this.tg.gain.value = 0; z.connect(bf); bf.connect(this.tg); this.tg.connect(this.ki); z.start(); } catch (_) { this.c = null; } },
  motor(v, turbo, el) { if (!this.c) return; const t = this.c.currentTime; this.mo.frequency.setTargetAtTime(48 + v * 5.5, t, .06); this.mf.frequency.setTargetAtTime(220 + v * 30, t, .06); this.mg.gain.setTargetAtTime(el ? .05 + v / MAXV * .05 : 0, t, .08); this.tg.gain.setTargetAtTime(turbo && el ? .22 : 0, t, .04); },
  hang(f, d, tip = 'sine', g = .3, f2) { if (!this.c) return; const c = this.c, o = c.createOscillator(), a = c.createGain(), t = c.currentTime; o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a); a.connect(this.ki); o.start(t); o.stop(t + d); },
  puff(g, d = .12) { if (!this.c) return; const c = this.c, s = c.createBufferSource(), a = c.createGain(), t = c.currentTime; s.buffer = this.zaj; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(a); a.connect(this.ki); s.start(t); s.stop(t + d); },
  utes(e) { this.hang(150 + e * 60, .16, 'sine', .25 + e * .5, 50); this.puff(.1 + e * .3); },
  kurt() { for (const [f, k] of [[196, 0], [247, 0], [294, 0], [392, .0]]) this.hang(f, 1.4, 'sawtooth', .14); this.puff(.5, .9); },
  valt() { this.on = !this.on; localStorage.setItem(HK, this.on ? '1' : '0'); if (this.on) this.init(); else if (this.c) { this.c.close(); this.c = null; } } };
addEventListener('pointerdown', () => { Hang.init(); if (Hang.c && Hang.c.state === 'suspended') Hang.c.resume(); }, true); addEventListener('keydown', () => Hang.init(), true);

/* ---------------------------------------------------------------- bemenet */
const bill = new Set(), erint = { s: 0, p: 0, akt: false, j: 0, b: 0, h: 0 }, eger = { b: 0, j: 0 }; let padElozo = {};
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const k = e.code; bill.add(k);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
  if (e.repeat) return; if (k === 'Space' || k === 'KeyF') { if (mod !== 'demo' && !szunet) R.ballCam = !R.ballCam; } else if (k === 'KeyM') Hang.valt(); else if (k === 'Escape' || k === 'KeyP') { if (mod !== 'demo') (szunet ? folytat : megallit)(); } });
addEventListener('keyup', e => bill.delete(e.code)); addEventListener('blur', () => { bill.clear(); eger.b = eger.j = 0; });
/* egér: bal gomb turbó, jobb gomb ugrás */
{ const c = $('#c'), le = v => e => { if (e.pointerType !== 'mouse') return; if (e.button === 0) eger.b = v; else if (e.button === 2) eger.j = v; if (v) e.preventDefault(); };
  c.addEventListener('pointerdown', le(1)); addEventListener('pointerup', le(0)); c.addEventListener('contextmenu', e => e.preventDefault()); }
function bemenet() {
  const k = c => bill.has(c) ? 1 : 0; let t = (k('KeyW') || k('ArrowUp')) - (k('KeyS') || k('ArrowDown')), s = (k('KeyD') || k('ArrowRight')) - (k('KeyA') || k('ArrowLeft')), p = t, j = eger.j || k('KeyK'), b = eger.b || k('KeyJ'), h = k('ShiftLeft') || k('ShiftRight'), r = k('KeyE') - k('KeyQ');
  if (erint.akt) { s = erint.s; p = erint.p; t = erint.p < -.55 ? -1 : 1; } j = j || erint.j; b = b || erint.b; h = h || erint.h; if (erint.b && !erint.akt) t = 1;
  const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(g => g && g.connected && g.buttons.length > 7);
  if (gp) { const ax = v => Math.abs(v) < .14 ? 0 : v, B = i => gp.buttons[i] && gp.buttons[i].pressed ? 1 : 0, gt = (gp.buttons[7].value || 0) - (gp.buttons[6].value || 0);
    if (ax(gp.axes[0])) s = ax(gp.axes[0]); if (ax(gp.axes[1])) p = -ax(gp.axes[1]); if (gt) t = gt; j = j || B(0); b = b || B(1); h = h || B(2); if (B(5) - B(4)) r = B(5) - B(4);
    if (B(3) && !padElozo.y) R.ballCam = !R.ballCam; if (B(9) && !padElozo.st && mod !== 'demo') (szunet ? folytat : megallit)(); padElozo = { y: B(3), st: B(9) }; }
  return unpackIn(packIn({ t, s, p, j, b, h, r }));
}
if (matchMedia('(pointer:coarse)').matches) { $('#erinto').hidden = false; const kar = $('#kar'), gomb = kar.firstElementChild; let id = null, ox = 0, oy = 0;
  const mozg = e => { const dx = Math.max(-1, Math.min(1, (e.clientX - ox) / 55)), dy = Math.max(-1, Math.min(1, (e.clientY - oy) / 55)); erint.s = dx; erint.p = -dy; gomb.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; };
  kar.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; kar.setPointerCapture(id); ox = e.clientX; oy = e.clientY; const r = kar.getBoundingClientRect(); gomb.style.left = (ox - r.left) + 'px'; gomb.style.top = (oy - r.top) + 'px'; gomb.style.bottom = 'auto'; erint.akt = true; mozg(e); });
  kar.addEventListener('pointermove', e => { if (e.pointerId === id) mozg(e); });
  const fel = e => { if (e.pointerId !== id) return; id = null; erint.akt = false; erint.s = erint.p = 0; gomb.style.transform = ''; }; kar.addEventListener('pointerup', fel); kar.addEventListener('pointercancel', fel);
  for (const b of document.querySelectorAll('#erinto button')) { const g = b.dataset.g, le = v => e => { e.preventDefault(); if (g === 'cam') { if (v) R.ballCam = !R.ballCam; return; } erint[g] = v; b.classList.toggle('le', !!v); };
    b.addEventListener('pointerdown', le(1)); b.addEventListener('pointerup', le(0)); b.addEventListener('pointercancel', le(0)); b.addEventListener('pointerleave', le(0)); } }

/* ---------------------------------------------------------------- meccs indítása */
function autok(n, diff, emberek) {   // emberek: [{ name, uid }] – az első a kék csapatba kerül, a többiek felváltva
  const l = []; for (let i = 0; i < n * 2; i++) { const e = emberek[i]; l.push(e ? { name: e.name, team: i % 2, bot: 0, diff, uid: e.uid } : { name: BOTNEV[i % BOTNEV.length], team: i % 2, bot: 1, diff, uid: null }); } return l;
}
function indit(m, cfg, sajat) { mod = m; W = newWorld(cfg); en = sajat; acc = 0; szunet = false; vegT = 0; kuldve = false; P = { st: -1, sc: 0, hit: W.b.hit, cd: 9, boost: 33 }; hist.length = 0; utolsoPill = -1;
  R.vilag(W, en); $('#hud').hidden = m === 'demo'; $('#menu').hidden = m !== 'demo'; $('#kozep').hidden = true; $('#allapot').textContent = ''; }
function demoVilag() { indit('demo', { len: 180, cars: autok(3, 2, []) }, -1); }
function demo() { demoVilag(); fomenu(); }
function botMeccs() { localStorage.setItem(CK, JSON.stringify(B)); indit('bot', { len: B.len, cars: autok(B.n, B.diff, [{ name: me.name, uid: me.uid }]) }, 0); }
function edzes() { indit('free', { len: 0, cars: [{ name: me.name, team: 0 }] }, 0); W.cars[0].boost = 100; }

/* ---------------------------------------------------------------- főciklus */
const hist = []; let seq = 0, utolsoPill = -1;
function kor() {
  if (mod === 'kliens') { if (en < 0 || !net) return; const my = bemenet(); seq++; hist.push({ seq, my }); if (hist.length > 90) hist.shift();
    const n = hist.length, a = new Int32Array([seq, packIn(my), n > 1 ? packIn(hist[n - 2].my) : 0, n > 2 ? packIn(hist[n - 3].my) : 0]); net.send(a.buffer, false);
    W.cars[en].in = my; step(W); return; }
  W.cars.forEach((c, i) => { if (c.bot) c.in = bot(W, i); else if (i === en) c.in = bemenet(); else { const s = sorok.get(c.uid); if (s) { if (s.q.length > 6) s.q.splice(0, s.q.length - 2); const m = s.q.shift(); if (m) { c.in = m.my; c.ack = m.seq; s.ures = 0; } else if (++s.ures > 30) c.in = { t: 0, s: 0, p: 0, j: 0, b: 0, h: 0 }; } } });   // fél másodpercig nem jött bemenet: elengedett gombok
  if (mod === 'free') W.cars[0].boost = Math.max(W.cars[0].boost, 30);
  step(W);
  if (mod === 'host' && net && W.tick % 2 === 0) net.broadcast(pack(W).buffer, false);
}
/* a szimuláció órája független a képkockáktól: ha a gazda lapja háttérbe kerül vagy akadozik (a requestAnimationFrame megáll), egy munkás szál üteme viszi tovább */
let simT = 0, keretT = 0;
function halad(max) { const most = performance.now(), dt = Math.min(.25, (most - (simT || most)) / 1000); simT = most; acc += dt; let n = 0; while (acc >= DT && n++ < max) { kor(); acc -= DT; } if (acc > DT) acc = 0; return dt; }
try { const m = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'], { type: 'text/javascript' }))); m.onmessage = () => { if (W && mod === 'host' && net && performance.now() - keretT > 120) { const dt = halad(20); if (W.st === 3) { vegT += dt; if (vegT > 12) gazdaIndit(); } } }; } catch (_) {}
function keret(most) {
  requestAnimationFrame(keret); const dt = Math.min(.1, (most - elozoT) / 1000 || 0); elozoT = most; keretT = performance.now(); if (!W) return;
  const all = szunet && mod !== 'host' && mod !== 'kliens'; if (all) simT = 0; else halad(15);
  R.kep(W, dt, all ? 0 : acc, mod === 'demo' || en < 0); hud(dt);
}
function hud(dt) {
  const b = W.b, c = W.cars[en];
  if (b.hit !== P.hit) { if (mod !== 'demo') Hang.utes(b.hs); P.hit = b.hit; }
  Hang.motor(c ? Math.hypot(...c.v) : 0, c && c.bst, mod !== 'demo' && c && c.dead <= 0 && W.st !== 3 && !szunet);
  if (mod === 'demo') { if (W.st === 3) demoVilag(); return; }
  if (en < 0) return;
  ir('#s0', W.sc[0]); ir('#s1', W.sc[1]); const t = Math.ceil(W.t); ir('#ora', W.free ? 'EDZÉS' : W.ot ? 'HOSSZABBÍTÁS' : Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')); if (!!W.ot !== P.ot) { P.ot = !!W.ot; $('#ora').classList.toggle('ot', P.ot); }
  if (c) { const tb = Math.round(c.boost); if (tb !== P.tb) { $('#turbo').style.setProperty('--t', tb); $('#tSzam').textContent = tb; P.tb = tb; } if (c.boost > P.boost + 8) Hang.hang(520, .18, 'triangle', .2, 1040); P.boost = c.boost; }
  if (c && W.st !== 0) { const d = n => c[n] - (P['_' + n] ?? c[n]), uj = d('goals') > 0 ? ['Gól', 100] : d('ass') > 0 ? ['Gólpassz', 50] : d('saves') > 0 ? ['Védés', 50] : d('shots') > 0 ? ['Kapura lövés', 20] : c.pts - (P._pts ?? c.pts) === 10 ? ['Bontás', 10] : null;
    if (uj) { const e = document.createElement('div'); e.innerHTML = `${uj[0]} <b>+${uj[1]}</b>`; $('#pontok').prepend(e); setTimeout(() => e.remove(), 2600); } }
  if (c) for (const n of ['goals', 'ass', 'saves', 'shots', 'pts']) P['_' + n] = c[n];
  { const ny = $('#nyil'), ir = !R.ballCam && !b.gone && c && c.dead <= 0 && W.st !== 3 ? R.labdaIrany() : null; if (!ir) { if (!ny.hidden) ny.hidden = true; } else { const rx = innerWidth * .5 - 46, ry = innerHeight * .5 - 46, m = Math.min(rx / Math.abs(ir.x || 1e-6), ry / Math.abs(ir.y || 1e-6)); ny.hidden = false; ny.style.transform = `translate(${innerWidth / 2 + ir.x * m - 17}px,${innerHeight / 2 + ir.y * m - 17}px) rotate(${Math.atan2(ir.y, ir.x) + Math.PI / 2}rad)`; } }
  const k = $('#kozep'), mutat = (h, szin) => { k.innerHTML = h; k.style.color = szin || '#fff'; k.hidden = false; k.style.animation = 'none'; void k.offsetWidth; k.style.animation = ''; };
  if (W.st === 0) { const n = Math.ceil(W.cd); if (n !== P.cd) { P.cd = n; if (n > 0) { mutat(n); Hang.hang(440, .15, 'square', .15); } } }
  else if (P.st === 0 && W.st === 1) { mutat('RAJT!', '#6cf0ff'); Hang.hang(880, .4, 'square', .18); P.cd = 9; P.el = 1; }
  if (P.el) { P.el += dt; if (P.el > 1.9) { k.hidden = true; P.el = 0; } }
  const sc = W.sc[0] * 100 + W.sc[1]; if (sc !== P.sc) { if (sc > P.sc) { const team = W.sc[0] * 100 > Math.floor(P.sc / 100) * 100 ? 0 : 1, s = W.scorer, nev = s >= 0 ? W.cars[s].name : s <= -2 ? 'öngól' : '';
      mutat('GÓL!' + (nev ? `<small>${esc(nev)}</small>` : ''), SZINCSS[team]); P.el = -1.2; R.robban(b.p, SZINCSS[team]); Hang.kurt(); } P.sc = sc; }
  if (W.st === 3 && P.st !== 3) vege();
  if (W.st === 3 && mod === 'host') { vegT += dt; if (vegT > 12) gazdaIndit(); }
  P.st = W.st;
  if (net) ir('#allapot', (mod === 'host' ? 'Gazda' : net.ping() + ' ms') + ' · ' + W.cars.filter(x => !x.bot).length + ' játékos' + (allapotSzoveg ? ' · ' + allapotSzoveg : ''));
}
function ir(s, v) { const e = $(s); v = String(v); if (e.textContent !== v) e.textContent = v; }

/* ---------------------------------------------------------------- menük */
const lap = $('#lap'); let lapKatt = null;
function rajzLap(h, katt, szeles) { lap.innerHTML = h; lap.classList.toggle('szeles', !!szeles); lapKatt = katt; $('#menu').hidden = false; }
lap.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && lapKatt && !b.disabled) lapKatt(b.dataset.a, b); });
const valaszto = (kulcs, opciok) => `<div class="val">${opciok.map(([v, n]) => `<button data-a="b:${kulcs}:${v}" class="${B[kulcs] === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
let szobaLista = { pub: [], fr: [] };
function fomenu() {
  const sor = r => `<div class="szoba"><b>${esc(r.hostName)}</b><span>${esc(r.mode)} · ${r.members.length}/${r.max}</span><button data-a="be:${esc(r.id)}">Belépés</button></div>`, sz = [...szobaLista.fr, ...szobaLista.pub];
  rajzLap(`<h1>LOCSOLÓ<span>LIGA</span></h1><div class="al">HGWS · autós foci</div><div class="gombok">
    <button class="g fo" data-a="bot">🤖 Meccs botok ellen</button>
    <button class="g nar" data-a="gyors" ${sig ? '' : 'disabled'}>⚡ Gyors online meccs${sig ? '' : '<small>bejelentkezve</small>'}</button>
    <button class="g" data-a="szoba" ${sig ? '' : 'disabled'}>👥 Saját szoba barátokkal</button>
    <button class="g" data-a="edzes">🎯 Szabad edzés</button>
    <button class="g" data-a="bill">⌨️ Irányítás<small>${Hang.on ? '🔊' : '🔇'} M</small></button></div>
    ${sig ? `<h3>Nyitott szobák</h3><div class="szobak">${sz.length ? sz.map(sor).join('') : '<div class="ures">Most nincs nyitott szoba.</div>'}</div>` : ''}`,
  (a, b) => { if (a === 'bot') beallit(false); else if (a === 'szoba') beallit(true); else if (a === 'gyors') gyors(); else if (a === 'edzes') edzes(); else if (a === 'bill') iranyitas(fomenu); else if (a.startsWith('be:')) belep(a.slice(3)); });
}
function beallit(online) {
  const r = () => rajzLap(`<h2>${online ? 'Saját szoba' : 'Meccs botok ellen'}</h2><h3>Csapatok</h3>${valaszto('n', [[1, '1 v 1'], [2, '2 v 2'], [3, '3 v 3']])}<h3>Botok</h3>${valaszto('diff', SZINT.map((n, i) => [i, n]))}<h3>Hossz</h3>${valaszto('len', [[180, '3 perc'], [300, '5 perc'], [480, '8 perc']])}
    <div class="sor"><button class="g" data-a="vissza">Vissza</button><button class="g fo" data-a="go">${online ? 'Szoba nyitása' : 'Kezdés'}</button></div>`,
  a => { if (a === 'vissza') fomenu(); else if (a === 'go') { if (online) ujSzoba(false); else botMeccs(); } else if (a.startsWith('b:')) { const [, k, v] = a.split(':'); B[k] = +v; r(); } }); r();
}
function iranyitas(vissza) { rajzLap(`<h2>Irányítás</h2><div class="bill"><kbd>W A S D</kbd><span>gáz, fék, kormány – levegőben bólintás és fordulás</span><kbd>Bal klikk</kbd><span>turbó (vagy J)</span><kbd>Jobb klikk</kbd><span>ugrás · levegőben újra: dupla ugrás, iránnyal vetődés (vagy K)</span><kbd>Shift</kbd><span>driftelés</span><kbd>Q / E</kbd><span>pörgés a levegőben balra / jobbra</span><kbd>Szóköz</kbd><span>kameraváltás: labdakamera / sima kamera nyíllal</span><kbd>Esc</kbd><span>menü</span><kbd>M</kbd><span>hang</span><kbd>🎮</kbd><span>RT gáz, LT fék, A ugrás, B turbó, X drift, LB/RB pörgés, Y kamera</span></div><div class="sor"><button class="g" data-a="v">Vissza</button></div>`, () => vissza()); }
function megallit() { if (mod === 'demo') return; szunet = true; rajzLap(`<h2>Szünet</h2><div class="gombok"><button class="g fo" data-a="f">Folytatás</button><button class="g" data-a="k">${R.ballCam ? '🎥 Labdakamera: be' : '🎥 Labdakamera: ki'}</button><button class="g" data-a="h">${Hang.on ? '🔊 Hang: be' : '🔇 Hang: ki'}</button><button class="g" data-a="g">${R.minoseg > 1 ? '✨ Grafika: szép' : '⚡ Grafika: gyors'}</button><button class="g" data-a="i">⌨️ Irányítás</button>${roomId ? '<button class="g" data-a="l">🔗 Meghívó link másolása</button>' : ''}<button class="g" data-a="x">Kilépés a menübe</button></div>`,
  a => { if (a === 'f') folytat(); else if (a === 'k') { R.ballCam = !R.ballCam; megallit(); } else if (a === 'h') { Hang.valt(); megallit(); } else if (a === 'g') { R.valt(); megallit(); } else if (a === 'i') iranyitas(megallit); else if (a === 'l') link(); else if (a === 'x') kilep(); }); }
function folytat() { szunet = false; $('#menu').hidden = true; }
function kilep() { szunet = false; halozatZar(); demo(); }
$('#bMenu').onclick = () => megallit();
function vege() {
  const c = W.cars[en], nyert = c && W.sc[c.team] > W.sc[1 - c.team], sor = (x, i) => `<tr class="t${x.team}${i === en ? ' en' : ''}"><td>${esc(x.name)}${x.bot ? ' 🤖' : ''}</td><td>${x.goals}</td><td>${x.ass}</td><td>${x.saves}</td><td>${x.shots}</td><td>${x.pts}</td></tr>`;
  const rend = W.cars.map((x, i) => [x, i]).sort((a, b) => a[0].team - b[0].team || b[0].pts - a[0].pts);
  if (c && !kuldve && mod !== 'free') { kuldve = true; const pont = Math.round((c.pts + (nyert ? 100 : 0)) * (mod === 'bot' ? [.5, 1, 1.5][B.diff] : 1.5)), best = +localStorage.getItem(BK) || 0;
    if (pont > best) { localStorage.setItem(BK, pont); if (window.top !== window) parent.postMessage({ hgws: 'score', game: GAME, score: pont }, location.origin); } }
  Hang.hang(nyert ? 523 : 220, .5, 'triangle', .25, nyert ? 1046 : 110);
  rajzLap(`<div class="veg ${nyert ? 'ny' : ''}">${nyert ? 'GYŐZELEM' : 'VERESÉG'}</div><div class="eredm"><i>${W.sc[0]}</i> – <u>${W.sc[1]}</u></div>
    <table><tr><th>Játékos</th><th>Gól</th><th>Gólpassz</th><th>Védés</th><th>Lövés</th><th>Pont</th></tr>${rend.map(([x, i]) => sor(x, i)).join('')}</table>
    <div class="sor"><button class="g" data-a="x">Menü</button>${mod === 'bot' ? '<button class="g fo" data-a="u">Visszavágó</button>' : net ? '<button class="g" disabled>Új meccs indul…</button>' : ''}</div>`,
  a => { if (a === 'x') kilep(); else if (a === 'u') botMeccs(); }, true);
}

/* ---------------------------------------------------------------- online */
let me = { uid: 'vendeg', name: 'Vendég' }, core = null, sig = null, net = null, roomId = null, allapotSzoveg = '', friends = null, hbT = 0;
const sorok = new Map();   // gazda: uid → { q: [{ seq, my }], utolso }
async function boot() {
  if (LOCAL) { me = { uid: Q.get('uid') || 'u' + Math.random().toString(36).slice(2, 7), name: Q.get('name') || 'Teszt' }; sig = localSignal('hgws_ll'); return kesz(); }
  try { core = await import('../../js/core.js?v=202612091344'); } catch (e) { console.warn(e); }
  if (!core || core.notConfigured || !core.auth) return kesz();
  core.FB.onAuthStateChanged(core.auth, async u => { if (u && !u.isAnonymous) { me = { uid: u.uid, name: u.displayName || 'Tag' }; try { const s = await core.FB.getDoc(core.FB.doc(core.db, 'users', u.uid)); if (s.exists()) me.name = s.data().name || me.name; } catch (_) {} sig = fireSignal(core.FB, core.db); } else sig = null; kesz(); });
}
let figyel = false;
function kesz() { if (mod === 'demo' && lap.querySelector('h1')) fomenu(); if (!sig || figyel) return; figyel = true;
  const friss = r => { const t = r.updatedAt && (r.updatedAt.toMillis ? r.updatedAt.toMillis() : +r.updatedAt); return !t || Date.now() - t < 3 * 60e3; }, jo = r => r.game === GAME && r.host !== me.uid && r.members.length < r.max && friss(r), uj = () => { if (mod === 'demo' && lap.querySelector('h1')) fomenu(); };
  if (LOCAL) sig.list(me.uid, l => { szobaLista.pub = l.filter(r => jo(r) && r.pub); szobaLista.fr = l.filter(r => jo(r) && !r.pub); uj(); });
  else { const FB = core.FB; FB.onSnapshot(FB.query(FB.collection(core.db, 'rooms'), FB.where('game', '==', GAME), FB.where('pub', '==', true)), s => { szobaLista.pub = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(jo); uj(); }, e => console.warn('szobák', e));
    sig.list(me.uid, l => { szobaLista.fr = l.filter(r => jo(r) && !r.pub); uj(); }); }
  const rid = Q.get('room'); if (rid) belep(rid);
}
async function baratok() { if (friends) return friends; friends = []; if (LOCAL || !core) return friends;
  try { const FB = core.FB, s = await FB.getDocs(FB.query(FB.collection(core.db, 'friends'), FB.where('users', 'array-contains', me.uid))); friends = s.docs.map(d => d.data()).filter(d => d.status === 'accepted').map(d => d.users.find(u => u !== me.uid)).slice(0, 100); } catch (e) { console.warn(e); } return friends; }
function gyors() { const r = szobaLista.pub[0]; if (r) return belep(r.id); B = { ...B, n: 2, diff: 1, len: 300 }; ujSzoba(true); }
async function ujSzoba(pub) { if (!sig || net) return; toast('Szoba nyitása…');
  try { const fr = await baratok(), id = await sig.create({ host: me.uid, hostName: me.name.slice(0, 40), game: GAME, mode: B.n + 'v' + B.n, map: 'arena', max: B.n * 2, open: true, pub: !!pub, state: 'lobby', members: [me.uid], vis: fr }); await belep(id, true); }
  catch (e) { console.warn(e); toast('Nem sikerült szobát nyitni.'); } }
async function belep(id, sajat) { if (net || !sig) return; if (!sajat) { try { await sig.join(id, me.uid); } catch (e) { console.warn(e); return toast('Ebbe a szobába nem lehet belépni.'); } }
  roomId = id; sorok.clear(); toast(sajat ? 'A szoba nyitva – a botok helyére bárki beléphet.' : 'Csatlakozás…');
  net = joinRoom({ sig, id, me: me.uid, name: me.name, lag: +Q.get('lag') || 0, loss: +Q.get('loss') || 0, on: {
    room: r => { if (!r && net) { toast('A szoba megszűnt.'); kilep(); } },
    role: (host, miert) => { if (host) { if (miert === 'migrate' && W && mod === 'kliens') { mod = 'host'; W.cars.forEach((c, i) => { if (i !== en && !c.bot) { c.bot = 1; c.uid = null; c.name = BOTNEV[i % BOTNEV.length]; } else if (i === en) c.uid = me.uid; }); R.vilag(W, en); toast('Te lettél a gazda.'); } else gazdaIndit(); sig.update(id, { state: 'play' }).catch(() => {}); } },
    peer: (uid, up) => { if (net.isHost()) { if (!up) { const c = W && W.cars.find(x => x.uid === uid); sorok.delete(uid); if (c) { c.bot = 1; c.uid = null; c.name = BOTNEV[W.cars.indexOf(c) % BOTNEV.length]; helyek(); } } } else if (up) net.send(JSON.stringify({ e: 'hi', name: me.name }), true); else allapotSzoveg = 'kapcsolat megszakadt'; },
    msg: (kitol, d, megb) => uzenet(kitol, d), status: (t, k) => { allapotSzoveg = t || ''; if (t && k === 'err') toast(t); } } });
}
function halozatZar() { if (net) { const n = net; net = null; n.close(true).catch(() => {}); } roomId = null; sorok.clear(); allapotSzoveg = ''; }
function link() { const cim = location.origin + location.pathname + '?room=' + roomId; (navigator.clipboard ? navigator.clipboard.writeText(cim) : Promise.reject()).then(() => toast('Link a vágólapon.'), () => toast(cim)); }
/* gazda: új meccs ugyanazokkal az emberekkel; a szabad helyeken botok */
function gazdaIndit() { const emberek = [{ name: me.name, uid: me.uid }, ...(W && mod === 'host' ? W.cars.filter(c => !c.bot && c.uid !== me.uid).map(c => ({ name: c.name, uid: c.uid })) : [])];
  const l = autok(B.n, B.diff, emberek), cfg = { len: B.len, cars: l }; indit('host', cfg, 0); l.forEach((c, i) => W.cars[i].uid = c.uid); for (const c of W.cars) if (c.uid && c.uid !== me.uid) kezd(c.uid); }
const lista = () => W.cars.map(c => ({ name: c.name, team: c.team, bot: c.bot, diff: c.diff, uid: c.uid || null }));
function kezd(uid) { net.sendTo(uid, JSON.stringify({ e: 'start', len: B.len, cars: lista(), te: W.cars.findIndex(c => c.uid === uid) }), true); net.sendTo(uid, pack(W).buffer, true); }
function helyek() { for (const u of net.peers()) net.sendTo(u, JSON.stringify({ e: 'helyek', cars: lista(), te: W.cars.findIndex(c => c.uid === u) }), true); R.vilag(W, en); }
function uzenet(kitol, d) {
  if (typeof d === 'string') { let m; try { m = JSON.parse(d); } catch (_) { return; }
    if (m.e === 'hi' && net.isHost() && W) { if (W.st === 3 && vegT > 10) return; let c = W.cars.find(x => x.uid === kitol); if (!c) { const h = [0, 1].map(t => W.cars.filter(x => x.team === t && !x.bot).length), sz = W.cars.filter(x => x.bot).sort((a, b) => h[a.team] - h[b.team])[0]; if (!sz) return net.sendTo(kitol, JSON.stringify({ e: 'tele' }), true); c = sz; c.bot = 0; c.uid = kitol; c.name = String(m.name || 'Tag').slice(0, 24); }
      sorok.set(kitol, { q: [], utolso: 0, ures: 0 }); helyek(); kezd(kitol); toast(c.name + ' belépett.'); }
    else if (m.e === 'start' && !net.isHost()) { indit('kliens', { len: m.len, cars: m.cars }, m.te); m.cars.forEach((c, i) => W.cars[i].uid = c.uid); }
    else if (m.e === 'helyek' && W && !net.isHost()) { m.cars.forEach((c, i) => { const x = W.cars[i]; if (x) { x.name = c.name; x.bot = c.bot; x.uid = c.uid; } }); en = m.te; R.vilag(W, en); }
    else if (m.e === 'tele') { toast('A szoba megtelt.'); kilep(); }
    return; }
  if (net.isHost()) { const s = sorok.get(kitol); if (!s || d.byteLength !== 16) return; const a = new Int32Array(d); for (let k = 2; k >= 0; k--) { const q = a[0] - k; if (q > s.utolso && (k === 0 || a[1 + k])) { s.q.push({ seq: q, my: unpackIn(a[1 + k]) }); s.utolso = q; } } return; }
  if (!W || mod !== 'kliens') return; const a = new Float32Array(d); if (a[0] < utolsoPill && utolsoPill - a[0] < 600) return;
  R.elott(W); if (!unpack(W, a)) return; utolsoPill = a[0];
  if (en >= 0) { const ack = W.cars[en].ack; while (hist.length && hist[0].seq <= ack) hist.shift(); for (const h of hist) { W.cars[en].in = h.my; step(W); } } R.utan(W);
}
setInterval(() => { if (net && net.isHost() && roomId && ++hbT % 2 === 0) sig.update(roomId, {}).catch(() => {}); }, 30e3);
addEventListener('pagehide', () => { if (net) net.close(true); });

/* ---------------------------------------------------------------- indulás */
function meret() { R.meret(innerWidth, innerHeight); } addEventListener('resize', meret); meret();
globalThis.HGWS_LIGA = { get W() { return W; }, get mod() { return mod; }, get en() { return en; }, get net() { return net; }, R, botMeccs, edzes };
demo(); boot(); requestAnimationFrame(keret);
