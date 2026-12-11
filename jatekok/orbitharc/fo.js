// Orbitharc – felület, rajz, irányítás és hálózat. A szimuláció a sim.js-ben van.
// Egyjátékos: helyben fut minden. Online: a szoba gazdája futtatja a világot (gépi ellenfelekkel együtt), a vendégek a műveleteiket
// küldik, és 10-szer másodpercenként pillanatképet kapnak; a kettő között a saját gépükön keringetik tovább a bolygókat és a lövedékeket.
import * as S from './sim.js?v=202612111617';
import { joinRoom, localSignal, fireSignal } from '../../js/net.js?v=202612111617';

const $ = q => document.querySelector(q), cv = $('#cv'), c = cv.getContext('2d');
const Q = new URLSearchParams(location.search), LOCAL = Q.has('local'), GAME = 'orbitharc';
const NEH = ['Könnyű', 'Közepes', 'Nehéz'], esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
let W = 0, H = 0, DPR = 1, V = null, mod = null, en = -1, sel = null, szog = null, celzok = false, ptr = { x: 0, y: 0, be: false }, fx = [], kesz = false, posted = 0;
const cam = { x: 0, y: 0, z: 1, auto: true }, csillag = Array.from({ length: 260 }, (_, i) => [Math.sin(i * 12.9898) * 43758.5453 % 1, Math.sin(i * 78.233) * 12345.678 % 1, (i % 7) / 7]);

/* ---------- hang (rövid szintetizált hangok) ---------- */
let AC = null; const hang = (f, d = .08, tip = 'sine', v = .05) => { try { AC = AC || new AudioContext(); const o = AC.createOscillator(), g = AC.createGain(); o.type = tip; o.frequency.value = f; g.gain.value = v; g.gain.exponentialRampToValueAtTime(1e-4, AC.currentTime + d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d); } catch (_) {} };
let toastT = 0; const toast = t => { const e = $('#toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { e.style.opacity = 0; }, 2400); };
const lap = id => { for (const e of document.querySelectorAll('.lap')) e.classList.toggle('on', e.id === id); };

/* ---------- kamera ---------- */
function meret() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; }
addEventListener('resize', meret); meret();
/* a bolygókat kis nagyításnál is legalább 20 képpontosra rajzoljuk; a helyek a rajzolt felszínen ülnek */
const vr = b => Math.max(b.r * cam.z, 20), slotK = (b, i) => { const [bx, by] = S.bolygoPoz(b), a = S.slotSzog(b, i), r = vr(b); return [SX(bx) + Math.cos(a) * r, SY(by) + Math.sin(a) * r]; };
const SX = x => W / 2 + (x - cam.x) * cam.z, SY = y => H / 2 + (y - cam.y) * cam.z, WX = x => (x - W / 2) / cam.z + cam.x, WY = y => (y - H / 2) / cam.z + cam.y;
function kamera(dt) {
  if (!V || !cam.auto) return; const maxR = Math.max(300, ...V.bolygok.filter(b => b.hp > 0).map(b => b.R + b.r)) + 60;
  const z = Math.min(W, H - 150) / (2 * maxR); cam.z += (z - cam.z) * Math.min(1, dt * 3); cam.x += (0 - cam.x) * Math.min(1, dt * 3); cam.y += (10 / cam.z - cam.y) * Math.min(1, dt * 3);
}

/* ---------- műveletek (vendégként a gazdához mennek) ---------- */
function muv(k, ...a) {
  if (!V || V.vege || en < 0) return;
  if (mod === 'vendeg') { net && net.send(JSON.stringify({ e: 'act', k, a }), true); if (k === 'tuz') hang(520, .06, 'square', .03); return; }
  const hiba = vegrehajt(en, k, a); if (hiba) toast(hiba);
}
function vegrehajt(pid, k, a) {
  if (k === 'epit') return S.epit(V, pid, a[0] | 0, a[1] | 0, a[2]);
  if (k === 'bont') return S.bont(V, pid, a[0] | 0, a[1] | 0);
  if (k === 'tuz') return S.tuz(V, pid, a[0] | 0, a[1] | 0, +a[2]);
  if (k === 'pajzs') return S.pajzsBe(V, pid);
  if (k === 'hajt') return S.hajt(V, pid, a[0] | 0, a[1] > 0 ? 1 : -1);
}

/* ---------- irányítás ---------- */
const sajat = () => V ? V.bolygok.filter(b => b.own === en && b.hp > 0) : [];
const selS = () => sel && V && V.bolygok[sel.b] && V.bolygok[sel.b].own === en ? V.bolygok[sel.b].slot[sel.s] : null;
function slotAlatt(x, y) {
  let best = null, bd = 20;
  for (const b of sajat()) for (let i = 0; i < S.SLOTS; i++) { const [sx, sy] = slotK(b, i), d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = { b: b.id, s: i }; } }
  if (best) return best;
  for (const b of sajat()) { const [bx, by] = S.bolygoPoz(b); if (Math.hypot(SX(bx) - x, SY(by) - y) < vr(b)) { const a = Math.atan2(WY(y) - by, WX(x) - bx); let bi = 0, bm = 9; for (let i = 0; i < S.SLOTS; i++) { const d = Math.abs(Math.atan2(Math.sin(a - S.slotSzog(b, i)), Math.cos(a - S.slotSzog(b, i)))); if (d < bm) { bm = d; bi = i; } } return { b: b.id, s: bi }; } }
  return null;
}
const celSzog = () => { const s = selS(); if (!s || !S.FEGYVER[s.k]) return null; const [sx, sy] = slotK(V.bolygok[sel.b], sel.s); return Math.atan2(ptr.y - sy, ptr.x - sx); };
let drag = null, pinch = null; const ujjak = new Map();
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); ujjak.set(e.pointerId, [e.clientX, e.clientY]); ptr = { x: e.clientX, y: e.clientY, be: true };
  if (ujjak.size === 2) { const [a, b] = [...ujjak.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.z }; celzok = false; return; }
  if (e.button === 1 || e.button === 2) { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; return; }
  if (!V || V.vege) return; const h = slotAlatt(e.clientX, e.clientY);
  if (h) { sel = h; celzok = false; hang(700, .04); savFriss(true); return; }
  const s = selS(); if (s && S.FEGYVER[s.k]) { celzok = true; szog = celSzog(); return; }
  sel = null; savFriss(true); drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y };
});
cv.addEventListener('pointermove', e => {
  if (ujjak.has(e.pointerId)) ujjak.set(e.pointerId, [e.clientX, e.clientY]); ptr = { x: e.clientX, y: e.clientY, be: true };
  if (pinch && ujjak.size === 2) { const [a, b] = [...ujjak.values()]; cam.auto = false; cam.z = Math.max(.08, Math.min(4, pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d)); return; }
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) { cam.auto = false; cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; } return; }
  szog = celSzog();
});
const fel = e => {
  ujjak.delete(e.pointerId); if (ujjak.size < 2) pinch = null; if (drag) { drag = null; return; }
  if (celzok) { celzok = false; const s = selS(); szog = celSzog(); if (s && szog != null) { if (s.cd > 0) toast('Töltődik…'); else muv('tuz', sel.b, sel.s, szog); } }
  if (e.pointerType !== 'mouse') ptr.be = false;
};
cv.addEventListener('pointerup', fel); cv.addEventListener('pointercancel', fel); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); cam.auto = false; const wx = WX(e.clientX), wy = WY(e.clientY); cam.z = Math.max(.08, Math.min(4, cam.z * Math.exp(-e.deltaY * .0015))); cam.x = wx - (e.clientX - W / 2) / cam.z; cam.y = wy - (e.clientY - H / 2) / cam.z; }, { passive: false });
addEventListener('keydown', e => {
  if (!V) return; if (e.key === ' ') { e.preventDefault(); muv('pajzs'); }
  if (e.key === 'Escape') { sel = null; savFriss(true); }
  const n = +e.key; if (n >= 1 && n <= 8) { const b = sajat()[0]; if (b) { sel = { b: b.id, s: n - 1 }; savFriss(true); } }
});
$('#bFok').onclick = () => { cam.auto = true; };
$('#bMenu').onclick = () => { if (mod === 'egy' && V && !V.vege) { if (confirmKilep()) kilep(); } else kilep(); };
let kilepT = 0; function confirmKilep() { if (Date.now() - kilepT < 2500) return true; kilepT = Date.now(); toast('Még egyszer a kilépéshez'); return false; }

/* ---------- alsó sáv ---------- */
let savJel = '';
function savFriss(kell) {
  if (!V) { $('#also').innerHTML = ''; return; }
  const p = V.P[en], s = selS(), b = sel && V.bolygok[sel.b], jel = [sel && sel.b, sel && sel.s, s && s.k, p ? Math.floor(p.penz / 10) : 0, sajat().map(q => q.slot.map(x => x ? x.k + (x.cd > 0 ? 1 : 0) : '').join()).join('|')].join(';');
  if (!kell && jel === savJel) return; savJel = jel; let h = '';
  if (p && b && b.own === en && !s) h = Object.entries(S.EP).map(([k, D]) => `<button class="e ${p.penz < D.ar ? 'no' : ''}" data-ep="${k}" title="${esc(D.l)}"><b>${D.ic}</b>${D.n}<small>${D.ar}</small></button>`).join('');
  else if (s) { const D = S.EP[s.k]; h = `<button class="e" data-x="bont"><b>🪓</b>Bontás<small>+${Math.round(D.ar * .4)}</small></button>`;
    if (s.k === 'hajtomu') h += `<button class="e" data-x="ki"><b>⬆️</b>Kijjebb</button><button class="e" data-x="be"><b>⬇️</b>Beljebb</button>`;
    if (s.k === 'pajzs') h += `<button class="e" data-x="pajzs"><b>🛡️</b>Bekapcsol</button>`; }
  else if (sajat().some(q => q.slot.some(x => x && x.k === 'pajzs'))) h = `<button class="e" data-x="pajzs"><b>🛡️</b>Erőtér<small>szóköz</small></button>`;
  $('#also').innerHTML = h;
  const inf = $('#info'); if (s) { const D = S.EP[s.k]; inf.textContent = D.ic + ' ' + D.n + ' · ' + D.l + (S.FEGYVER[s.k] ? ' · célozz és kattints' : ''); inf.style.display = 'block'; }
  else if (b && b.own === en) { inf.textContent = 'Üres hely – válassz építményt'; inf.style.display = 'block'; } else inf.style.display = 'none';
}
$('#also').onclick = e => { const t = e.target.closest('[data-ep],[data-x]'); if (!t || !sel) { if (t && t.dataset.x === 'pajzs') muv('pajzs'); return; }
  if (t.dataset.ep) { muv('epit', sel.b, sel.s, t.dataset.ep); hang(880, .05); }
  else if (t.dataset.x === 'bont') muv('bont', sel.b, sel.s); else if (t.dataset.x === 'pajzs') muv('pajzs'); else if (t.dataset.x === 'ki') muv('hajt', sel.b, 1); else if (t.dataset.x === 'be') muv('hajt', sel.b, -1);
  setTimeout(() => savFriss(true), 50); };

/* ---------- HUD ---------- */
let hudJel = '';
function hud() {
  if (!V) return; const p = V.P[en];
  $('#kred').textContent = p ? '💠 ' + Math.floor(p.penz) + ' kredit' : 'Néző';
  const sor = V.P.map(q => { const hp = V.bolygok.filter(b => b.own === q.id).reduce((a, b) => a + b.hp, 0); return `<div class="${q.el ? '' : 'ki'}"><i style="background:${S.SZINEK[q.id % 8]}"></i><span>${esc(q.nev)}${q.id === en ? ' (te)' : ''}</span><em>${Math.round(hp)}</em></div>`; }).join('');
  if (sor !== hudJel) { hudJel = sor; $('#lista').innerHTML = sor; }
}

/* ---------- rajz ---------- */
const BSZ = [['#6fb5e8', '#1f4f7a'], ['#c98d5e', '#5a3420'], ['#8fd07a', '#2c5a24'], ['#d9c8a0', '#6b5a3c'], ['#b39ddb', '#4a3a7a']];
function rajz(t) {
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#03040a'; c.fillRect(0, 0, W, H);
  for (const [a, b, k] of csillag) { c.fillStyle = `rgba(255,255,255,${.25 + .5 * k})`; c.fillRect(Math.abs(a) * W, Math.abs(b) * H, 1 + k, 1 + k); }
  if (!V) return;
  // Nap
  const nx = SX(0), ny = SY(0), nr = S.NAP_R * cam.z; let g = c.createRadialGradient(nx, ny, nr * .2, nx, ny, nr * 3.2); g.addColorStop(0, 'rgba(255,220,120,.9)'); g.addColorStop(.35, 'rgba(255,150,40,.35)'); g.addColorStop(1, 'rgba(255,120,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(nx, ny, nr * 3.2, 0, 7); c.fill();
  g = c.createRadialGradient(nx - nr * .3, ny - nr * .3, nr * .1, nx, ny, nr); g.addColorStop(0, '#fff6d0'); g.addColorStop(.6, '#ffc04a'); g.addColorStop(1, '#ff7a1a'); c.fillStyle = g; c.beginPath(); c.arc(nx, ny, nr, 0, 7); c.fill();
  // pályák
  for (const b of V.bolygok) { if (b.hp <= 0) continue; c.strokeStyle = b.own >= 0 ? S.SZINEK[b.own % 8] + '40' : 'rgba(255,255,255,.08)'; c.lineWidth = 1; c.beginPath(); c.arc(nx, ny, b.R * cam.z, 0, 7); c.stroke(); }
  // célzási előrejelzés
  const s0 = selS(); if (s0 && S.FEGYVER[s0.k] && (ptr.be || celzok) && szog != null) {
    const b = V.bolygok[sel.b];
    if (s0.k === 'lezer') { const [x, y] = S.slotPoz(b, sel.s), n = S.slotSzog(b, sel.s); let d = Math.atan2(Math.sin(szog - n), Math.cos(szog - n)); d = Math.max(-1.4, Math.min(1.4, d)); c.strokeStyle = 'rgba(255,120,120,.5)'; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(SX(x), SY(y)); c.lineTo(SX(x + Math.cos(n + d) * S.EP.lezer.hossz), SY(y + Math.sin(n + d) * S.EP.lezer.hossz)); c.stroke(); c.setLineDash([]); }
    else { const ut = S.elore(V, sel.b, sel.s, szog, 1.4); c.fillStyle = s0.cd > 0 ? 'rgba(255,255,255,.25)' : 'rgba(150,220,255,.8)'; ut.forEach((p, i) => { if (i % 2) return; c.globalAlpha = 1 - i / ut.length; c.beginPath(); c.arc(SX(p[0]), SY(p[1]), 2, 0, 7); c.fill(); }); c.globalAlpha = 1; }
  }
  // bolygók
  for (const b of V.bolygok) {
    if (b.hp <= 0) continue; const [bx, by] = S.bolygoPoz(b), x = SX(bx), y = SY(by), r = vr(b), [c1, c2] = BSZ[b.col % BSZ.length];
    g = c.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); g.addColorStop(0, c1); g.addColorStop(1, c2); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    const sa = Math.atan2(-by, -bx); c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(x, y, r, sa + Math.PI / 2, sa + Math.PI * 1.5); c.fill();   // éjszakai oldal
    if (b.own >= 0) { c.strokeStyle = S.SZINEK[b.own % 8]; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r + 3, 0, 7); c.stroke(); }
    c.strokeStyle = b.hp / b.max > .3 ? '#7ad06c' : '#ff6b5e'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * b.hp / b.max); c.stroke();
    for (let i = 0; i < S.SLOTS; i++) { const [px, py] = slotK(b, i), s = b.slot[i], kij = sel && sel.b === b.id && sel.s === i;
      if (b.own === en || s) { c.fillStyle = s ? 'rgba(10,14,24,.85)' : 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(px, py, s ? 9 : 4, 0, 7); c.fill(); }
      if (s) { c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(S.EP[s.k].ic, px, py + .5); const D = S.EP[s.k]; if (D.cd && s.cd > 0) { c.strokeStyle = 'rgba(255,226,154,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - s.cd / D.cd)); c.stroke(); } }
      if (kij) { c.strokeStyle = '#ffe29a'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 13, 0, 7); c.stroke(); } }
    if (b.pajzs > 0) { c.strokeStyle = `rgba(120,200,255,${.5 + .3 * Math.sin(t * 10)})`; c.fillStyle = 'rgba(120,200,255,.12)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 14, 0, 7); c.fill(); c.stroke(); }
  }
  // lövedékek
  for (const L of V.lov) { const x = SX(L.x), y = SY(L.y), col = L.own >= 0 ? S.SZINEK[L.own % 8] : '#fff';
    c.strokeStyle = col; c.lineWidth = L.k === 'raketa' ? 3 : 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - L.vx * .06 * cam.z, y - L.vy * .06 * cam.z); c.stroke();
    c.fillStyle = L.k === 'gyarm' ? '#7ad06c' : '#fff'; c.beginPath(); c.arc(x, y, L.k === 'raketa' ? 3.5 : 2.5, 0, 7); c.fill(); }
  // effektek
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.l -= 1 / 60; if (f.l <= 0) { fx.splice(i, 1); continue; } const a = f.l / f.l0;
    if (f.k === 'robb' || f.k === 'nap' || f.k === 'pusztul') { const R = (f.k === 'pusztul' ? f.r * 3 : 10 + 30 * (f.m || .6)) * (1 - a) * cam.z + 4; c.fillStyle = f.k === 'nap' ? `rgba(255,200,80,${a * .6})` : `rgba(255,${Math.round(140 + 100 * a)},60,${a * .8})`; c.beginPath(); c.arc(SX(f.x), SY(f.y), R, 0, 7); c.fill(); }
    else if (f.k === 'lezer') { c.strokeStyle = `rgba(255,90,90,${a})`; c.lineWidth = 4 * a + 1; c.beginPath(); c.moveTo(SX(f.x), SY(f.y)); c.lineTo(SX(f.x2), SY(f.y2)); c.stroke(); }
    else if (f.k === 'pajzs') { c.strokeStyle = `rgba(120,200,255,${a})`; c.lineWidth = 3; c.beginPath(); c.arc(SX(f.x), SY(f.y), 14 * (1.5 - a), 0, 7); c.stroke(); } }
}
function fxBe(l) {
  for (const f of l) {
    const d = { ...f, l: f.k === 'pusztul' ? 1.6 : f.k === 'lezer' ? .35 : .6 }; d.l0 = d.l; fx.push(d);
    if (f.k === 'robb') hang(90 + Math.random() * 60, .25, 'sawtooth', .04 * Math.min(2, f.m || 1)); else if (f.k === 'tuz' && f.own === en) hang(520, .06, 'square', .03);
    else if (f.k === 'pusztul') { hang(50, .9, 'sawtooth', .09); toast('Egy bolygó megsemmisült!'); } else if (f.k === 'gyarm') toast(f.own === en ? 'Új bolygó a tiéd!' : 'Egy bolygót gyarmatosítottak.');
    else if (f.k === 'kiesett') toast(V.P[f.p] ? V.P[f.p].nev + ' kiesett' : 'Egy játékos kiesett');
  }
}

/* ---------- fő ciklus ---------- */
let utolso = performance.now(), akku = 0, kuldT = 0, kimeno = [];
function ciklus(most) {
  const dt = Math.min(.1, (most - utolso) / 1000); utolso = most;
  if (V && (mod === 'egy' || mod === 'host')) {
    akku += dt; while (akku >= S.DT) { akku -= S.DT; S.aiLep(V, S.DT); S.lep(V); if (V.fx.length) { fxBe(V.fx); if (mod === 'host') kimeno.push(...V.fx); V.fx.length = 0; } }
    if (mod === 'host' && net && (kuldT -= dt) <= 0) { kuldT = .1; net.broadcast(JSON.stringify({ e: 'k', k: S.kep(V), fx: kimeno.splice(0, 60) }), false); }
  } else if (V && mod === 'vendeg') S.vendegLep(V, dt);
  if (V && V.vege && !kesz) vege();
  kamera(dt); rajz(most / 1000); hud(); savFriss(false);
  requestAnimationFrame(ciklus);
}
requestAnimationFrame(ciklus);

/* ---------- meccs ---------- */
function indit(cfg, m) {
  V = S.ujVilag(cfg); mod = m; kesz = false; sel = null; fx = []; cam.auto = true; posted = 0;
  en = m === 'egy' ? 0 : cfg.jatekosok.findIndex(j => j.uid === me.uid);
  const b = sajat()[0]; if (b) sel = { b: b.id, s: 1 }; lap(null); savFriss(true);
  toast(en >= 0 ? 'Építs a bolygódra, célozz, és lőj! (Szóköz: erőtér)' : 'Nézőként figyeled a meccset.');
}
let utolsoCfg = null;
function egyjatekos() {
  const n = +$('#suAi').value, d = +$('#suD').value, s = +$('#suS').value;
  const cfg = { jatekosok: [{ nev: me && me.nev ? me.nev : 'Te' }, ...Array.from({ length: n }, (_, i) => ({ nev: 'Gép ' + (i + 1), ai: 1, diff: d }))], semleges: s, mag: Date.now() % 1e9 };
  utolsoCfg = cfg; indit(cfg, 'egy');
}
function vege() {
  kesz = true; const gy = V.vege.gyoz, nyert = gy === en && en >= 0;
  $('#vCim').textContent = nyert ? 'GYŐZELEM' : gy >= 0 ? 'VERESÉG' : 'DÖNTETLEN';
  $('#vSzoveg').textContent = (gy >= 0 ? V.P[gy].nev + ' maradt az utolsó civilizáció.' : 'Senki sem maradt.') + (en >= 0 ? ' Okozott sebzés: ' + Math.round(V.P[en].sebzes) + '.' : '');
  $('#vUjra').textContent = mod === 'vendeg' ? 'Vissza a szobába' : 'Új meccs'; setTimeout(() => lap('lVege'), 1200);
  if (en >= 0) { const ero = V.P.filter(p => p.id !== en).reduce((a, p) => a + (p.ai ? [.6, 1, 1.6][p.diff] : 2), 0); pont(Math.round(V.P[en].sebzes / 10 + (nyert ? 300 * ero : 0))); }
}
function pont(p) { if (!(p > posted)) return; posted = p; try { if (window.top !== window) parent.postMessage({ hgws: 'score', game: GAME, score: p }, location.origin); } catch (_) {} }
$('#vMenu').onclick = () => kilep();
$('#vUjra').onclick = () => { if (mod === 'egy') { if (utolsoCfg) indit({ ...utolsoCfg, mag: Date.now() % 1e9 }, 'egy'); return; }
  if (net && net.isHost()) sig.update(szobaId, { state: 'lobby' }).catch(() => {}); V = null; mod = null; lap('lSzoba'); szobaUi(); };
function kilep() { V = null; mod = null; sel = null; if (net) szobaKi(); else lap('lMenu'); savFriss(true); $('#info').style.display = 'none'; }

/* ---------- menü ---------- */
const csuszka = (id, f) => { const e = $(id), v = $(id + 'V'); const u = () => { v.textContent = f(+e.value); }; e.oninput = () => { u(); if (id.startsWith('#sz')) szobaBeall(); }; u(); };
csuszka('#suAi', v => v); csuszka('#suD', v => NEH[v]); csuszka('#suS', v => v); csuszka('#szAi', v => v); csuszka('#szD', v => NEH[v]); csuszka('#szS', v => v);
$('#mEgy').onclick = () => lap('lEgy'); $('#suVissza').onclick = () => lap('lMenu'); $('#suIndit').onclick = egyjatekos;

/* ---------- online: belépés, szobák ---------- */
let core = null, sig = null, me = null, net = null, room = null, szobaId = null, nevek = {};
async function boot() {
  if (LOCAL) { me = { uid: Q.get('uid') || 'u' + Math.random().toString(36).slice(2, 7), nev: Q.get('name') || 'Teszt' }; sig = localSignal('hgws_orbit'); return kesz2(); }
  try { core = await import('../../js/core.js?v=202612111617'); } catch (e) { console.warn(e); }
  if (!core || core.notConfigured || !core.auth) return kesz2();
  core.FB.onAuthStateChanged(core.auth, async u => {
    if (u && !u.isAnonymous) { me = { uid: u.uid, nev: u.displayName || 'Tag' }; try { const s = await core.FB.getDoc(core.FB.doc(core.db, 'users', u.uid)); if (s.exists()) me.nev = s.data().name || me.nev; } catch (_) {} sig = fireSignal(core.FB, core.db); }
    kesz2(); });
}
let listaKi = null;
function kesz2() {
  $('#mSzoba').disabled = !sig; $('#mNote').textContent = sig ? '' : 'Online játékhoz jelentkezz be a HGWS oldalon – egyjátékosban gépi ellenfelek ellen így is játszhatsz.';
  if (!sig || listaKi) return;
  listaKi = sig.list(me.uid, rs => { const l = rs.filter(r => r.game === GAME && r.host !== me.uid && r.members.length < r.max);
    $('#frRooms').innerHTML = l.length ? l.map(r => `<div class="rm"><b class="grow">${esc(r.hostName)} szobája</b><span class="mut">${r.members.length}/${r.max}${r.state === 'play' ? ' · meccs közben' : ''}</span><button class="b sm go" data-join="${r.id}">Belépés</button></div>`).join('') : 'Most egyik barátodnak sincs nyitott szobája.'; });
  const rid = Q.get('room'); if (rid) szobaBe(rid);
}
$('#frRooms').onclick = e => { const b = e.target.closest('[data-join]'); if (b) szobaBe(b.dataset.join); };
async function baratok() {
  if (LOCAL || !core) return [];
  try { const FB = core.FB, s = await FB.getDocs(FB.query(FB.collection(core.db, 'friends'), FB.where('users', 'array-contains', me.uid))); return s.docs.map(d => d.data()).filter(d => d.status === 'accepted').map(d => d.users.find(u => u !== me.uid)).slice(0, 100); } catch (_) { return []; }
}
$('#mSzoba').onclick = async () => {
  if (!sig || net) return; $('#mSzoba').disabled = true;
  try { const vis = await baratok(); const id = await sig.create({ host: me.uid, hostName: me.nev.slice(0, 40), game: GAME, mode: 'ffa', map: 'a1d1s2', max: 8, open: true, state: 'lobby', members: [me.uid], vis });
    if (LOCAL) await sig.update(id, { open: true }); szobaBelep(id); } catch (e) { console.warn(e); toast('Nem sikerült szobát nyitni.'); }
  $('#mSzoba').disabled = false;
};
async function szobaBe(id) { if (!sig || net) return; try { await sig.join(id, me.uid); } catch (_) { toast('Ebbe a szobába nem léphetsz be.'); return; } szobaBelep(id); }
function szobaBelep(id) {
  szobaId = id; nevek = { [me.uid]: me.nev }; lap('lSzoba'); $('#szAll').textContent = 'Kapcsolódás…';
  net = joinRoom({ sig, id, me: me.uid, name: me.nev, on: {
    room: r => { room = r; if (!r) { toast('A szoba megszűnt.'); szobaKi(); return; } szobaUi(); },
    role: isHost => { const volt = mod; if (isHost && volt === 'vendeg' && V && !V.vege) { toast('A gazda kilépett – a meccs véget ért.'); V = null; mod = null; lap('lSzoba'); } szobaUi(); },
    peer: (uid, up) => { if (net && net.isHost()) { if (up) { if (V && mod === 'host') { net.sendTo(uid, JSON.stringify({ e: 'start', cfg: utolsoCfg }), true); } lobbyKuld(); }
        else if (V && mod === 'host') { const p = V.P.find(q => q.uid === uid); if (p && p.el) { p.ai = true; p.diff = 1; toast(p.nev + ' kilépett – a gép viszi tovább.'); } } }
      else if (up) net.send(JSON.stringify({ e: 'hi', nev: me.nev }), true); szobaUi(); },
    msg: (from, d) => uzenet(from, d),
    status: t => { if (t) $('#szAll').textContent = t; }
  } });
}
function lobbyKuld() { if (net && net.isHost()) net.broadcast(JSON.stringify({ e: 'nevek', n: nevek }), true); }
function uzenet(from, d) {
  if (typeof d !== 'string') return; let m; try { m = JSON.parse(d); } catch (_) { return; }
  if (net.isHost()) {
    if (m.e === 'hi') { nevek[from] = String(m.nev || 'Játékos').slice(0, 24); lobbyKuld(); szobaUi(); return; }
    if (m.e === 'act' && V && mod === 'host') { const p = V.P.find(q => q.uid === from && !q.ai); if (p) vegrehajt(p.id, m.k, m.a || []); }
    return;
  }
  if (m.e === 'nevek') { nevek = m.n || {}; szobaUi(); }
  else if (m.e === 'start') { utolsoCfg = m.cfg; indit(m.cfg, 'vendeg'); }
  else if (m.e === 'k' && V && mod === 'vendeg') { S.kepBe(V, m.k); if (m.fx) fxBe(m.fx); }
}
const beallOlv = () => { const m = /^a(\d)d(\d)s(\d)$/.exec(room && room.map || '') || [0, 1, 1, 2]; return { ai: +m[1], d: +m[2], s: +m[3] }; };
function szobaBeall() { if (!net || !net.isHost() || !room) return; const v = `a${$('#szAi').value}d${$('#szD').value}s${$('#szS').value}`; if (v !== room.map) sig.update(szobaId, { map: v }).catch(() => {}); }
function szobaUi() {
  if (!room || V) return; const host = net && net.isHost(), b = beallOlv();
  $('#szCim').textContent = (host ? 'A szobád' : (room.hostName || '') + ' szobája') + ' · ' + room.members.length + '/' + room.max;
  $('#tag').innerHTML = room.members.map((u, i) => `<div><i style="background:${S.SZINEK[i % 8]}"></i>${esc(nevek[u] || (u === room.host ? room.hostName : 'Játékos'))}${u === room.host ? ' · gazda' : ''}${u === me.uid ? ' (te)' : ''}</div>`).join('') + (b.ai ? `<div class="mut">+ ${b.ai} gépi ellenfél (${NEH[b.d]})</div>` : '');
  for (const [id, v] of [['#szAi', b.ai], ['#szD', b.d], ['#szS', b.s]]) { const e = $(id); e.disabled = !host; if (!host || document.activeElement !== e) { e.value = v; $(id + 'V').textContent = id === '#szD' ? NEH[v] : v; } }
  $('#szIndit').style.display = host ? '' : 'none'; $('#szIndit').disabled = room.members.length + b.ai < 2;
  $('#szAll').textContent = host ? 'Ha mindenki bent van, indítsd a meccset.' : room.state === 'play' ? 'Meccs közben – a következőbe kapcsolódsz be.' : 'Várakozás a gazdára…';
}
$('#szIndit').onclick = () => {
  if (!net || !net.isHost() || !room) return; const b = beallOlv();
  const cfg = { jatekosok: [...room.members.map(u => ({ nev: nevek[u] || 'Játékos', uid: u })), ...Array.from({ length: b.ai }, (_, i) => ({ nev: 'Gép ' + (i + 1), ai: 1, diff: b.d }))].slice(0, 8), semleges: b.s, mag: Date.now() % 1e9 };
  utolsoCfg = cfg; sig.update(szobaId, { state: 'play' }).catch(() => {}); net.broadcast(JSON.stringify({ e: 'start', cfg }), true); indit(cfg, 'host');
};
$('#szLink').onclick = () => { const l = location.origin + location.pathname + '?room=' + szobaId; try { navigator.clipboard.writeText(l); toast('Meghívólink a vágólapon'); } catch (_) { toast(l); } };
$('#szKi').onclick = () => szobaKi();
async function szobaKi() { const n = net; net = null; room = null; szobaId = null; V = null; mod = null; if (n) { try { await n.close(true); } catch (_) {} } lap('lMenu'); }
boot();
window.__oh = () => ({ V, S, muv, get en() { return en; }, cam });
