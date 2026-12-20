/* HGWS Hódvölgy – vezérlés: kamera, építés, felület, mentés, ranglista. */
import * as V from './sim.js?v=202612200820';
import { CAM, rajzol, mezoAt, kozepre } from './rajz.js?v=202612200820';
import { initCloud, changed as cloudChanged, flush as cloudFlush, push as cloudPush } from './felho.js?v=202612200820';

const GAME = 'hodvolgy', MENT = 'hgws_hodvolgy', LEGJ = 'hgws_hodvolgy_legjobb';
const $ = s => document.querySelector(s);
const cv = $('#c'), g = cv.getContext('2d');
const inFrame = () => { try { return window.top !== window; } catch (_) { return false; } };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ls = { get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };

let S = null, seb = 1, szunet = false, eszkoz = null, kij = null, kijMezo = null, szellem = null, admin = false, kuldve = +ls.get(LEGJ) || 0;
const ui = { get kijelolt() { return kij; }, get szellem() { return szellem; }, get kijMezo() { return kijMezo; } };

/* ---------- vászon ---------- */
let dpr = 1, cw = 0, chh = 0;
function meret() { dpr = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); cw = r.width; chh = r.height; cv.width = Math.round(cw * dpr); cv.height = Math.round(chh * dpr); }
addEventListener('resize', () => { const ow = cw, oh = chh; meret(); CAM.ox += (cw - ow) / 2; CAM.oy += (chh - oh) / 2; });

/* ---------- felület ---------- */
const R = { rönk: '🪵', deszka: '🪚', étel: '🫐', víz: '💧' };
const koltseg = k => Object.entries(V.EP[k].k).map(([r, v]) => `${R[r]}${v}`).join(' ') || 'ingyen';
let kat = 0;
function menuRajz() {
  $('#katok').innerHTML = V.MENU.map(([n], i) => `<button class="kat${i === kat ? ' on' : ''}" data-kat="${i}">${n}</button>`).join('') + `<button class="kat bont${eszkoz === 'bont' ? ' on' : ''}" data-esz="bont">Bontás</button>`;
  $('#elemek').innerHTML = V.MENU[kat][1].map(k => { const e = V.EP[k], hiba = S ? Object.entries(e.k).some(([r, v]) => (S.res[r] || 0) < v) : 0;
    return `<button class="elem${eszkoz === k ? ' on' : ''}${hiba ? ' keves' : ''}" data-esz="${k}"><span class="ik">${e.ikon || '🧱'}</span><b>${e.n}</b><small>${koltseg(k)}</small></button>`; }).join('');
}
$('#also').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.kat) { kat = +b.dataset.kat; menuRajz(); return; }
  if (b.dataset.esz) { eszkoz = eszkoz === b.dataset.esz ? null : b.dataset.esz; kij = null; kijMezo = null; szellem = null; infoRajz(); menuRajz(); if (eszkoz && eszkoz !== 'bont') uzen(V.EP[eszkoz].d); }
});
let fentT = 0;
function fentRajz() {
  const lak = V.lakhely(S), sz = S.evszak === 'eso';
  $('#ido').innerHTML = `<b>${S.nap + 1}. nap</b><span class="${sz ? 'eso' : 'asz'}">${sz ? '🌧️ Esős évszak' : '☀️ Aszály'} · még ${S.hatra} nap</span>`;
  const ch = (ik, v, max, baj, cim) => `<span class="ch${baj ? ' baj' : ''}" title="${cim}">${ik}<b>${Math.floor(v)}</b>${max != null ? `<i>/${max}</i>` : ''}</span>`;
  $('#keszlet').innerHTML = ch('🦫', S.nep, lak, S.ehseg > 0 || S.szomj > 0, 'Hódok / lakóhely') + ch('🫐', S.res.étel, V.tar(S, 'étel'), S.res.étel < S.nep, 'Étel')
    + ch('💧', S.res.víz, V.tar(S, 'víz'), S.res.víz < S.nep, 'Víz') + ch('🪵', S.res.rönk, V.tar(S, 'rönk'), 0, 'Rönk') + ch('🪚', S.res.deszka, V.tar(S, 'deszka'), 0, 'Deszka')
    + `<span class="ch dolg" title="Dolgozók">👷<b>${S.dolg}</b><i>/${S.nep}</i></span>`;
}
function infoRajz() {
  const el = $('#info');
  const b = kij != null ? S.blds.find(x => x.id === kij) : null;
  if (!b && kijMezo == null) { el.hidden = true; return; }
  el.hidden = false;
  if (b) {
    const e = V.EP[b.k];
    el.innerHTML = `<div class="ifej"><span class="ik">${e.ikon || '🧱'}</span><b>${e.n}</b><button class="x" data-i="zar">×</button></div><p>${esc(e.d)}</p>
      ${e.mk ? `<div class="sor">👷 Dolgozók: <b>${b.wk} / ${e.mk}</b>${b.wk < e.mk ? ' <span class="baj">kevés hód</span>' : ''}</div>` : ''}
      ${e.lak ? `<div class="sor">🛏️ Lakóhely: <b>${e.lak}</b></div>` : ''}
      ${!b.akt ? `<div class="sor baj">${b.k === 'szorofej' ? 'Nincs tárolt víz' : 'Elöntötte a víz'}</div>` : ''}
      <div class="gombok">${e.nyit ? `<button data-i="zsilip">${b.nyitva ? 'Zsilip zárása' : 'Zsilip nyitása'}</button>` : ''}${e.nemBonthato ? '' : '<button class="bontg" data-i="bont">Lebontás</button>'}</div>`;
  } else {
    const i = kijMezo, n = S.nov[i];
    const nev = n === V.NOV.FA ? (S.pg[i] >= 1 ? '🌲 Kifejlett fa' : '🌱 Facsemete') : n === V.NOV.BOGYO ? (S.pg[i] >= 1 ? '🫐 Érett bogyóbokor' : '🌿 Bogyóbokor') : n === V.NOV.REPA ? '🥕 Répa' : S.w[i] > .05 ? '💧 Víz' : '🟫 Talaj';
    el.innerHTML = `<div class="ifej"><b>${nev}</b><button class="x" data-i="zar">×</button></div>
      <div class="sor">Magasság: <b>${S.h[i]}</b> · Víz: <b>${S.w[i].toFixed(2)}</b> · ${S.nedv[i] > .5 ? 'nedves' : S.nedv[i] > 0 ? 'szárad' : 'száraz'}</div>
      ${n === V.NOV.FA || n === V.NOV.BOGYO ? '<div class="gombok"><button data-i="kivag">Kivágás</button></div>' : ''}`;
  }
}
$('#info').addEventListener('click', e => {
  const a = e.target.closest('button')?.dataset.i; if (!a) return;
  if (a === 'zar') { kij = null; kijMezo = null; }
  else if (a === 'zsilip') V.zsilipValt(S, kij);
  else if (a === 'bont') { V.bont(S, kij); kij = null; uzen('Lebontva – a költség fele visszajár.'); }
  else if (a === 'kivag') { V.kivag(S, kijMezo); kijMezo = null; }
  infoRajz(); menuRajz(); mentes();
});
let uzT = 0;
function helyek() { const h = $('#fent').offsetHeight; $('#uzenet').style.top = h + 8 + 'px'; $('#info').style.top = h + 8 + 'px'; $('#menu').style.top = h + 6 + 'px'; }
addEventListener('resize', () => setTimeout(helyek, 50));
function uzen(t, baj) { helyek(); const el = $('#uzenet'); el.textContent = t; el.className = baj ? 'baj' : ''; el.hidden = false; clearTimeout(uzT); uzT = setTimeout(() => { el.hidden = true; }, 3800); }

/* sebesség */
$('#seb').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s === 'p') szunet = !szunet; else { seb = +b.dataset.s; szunet = false; } sebRajz(); });
function sebRajz() { for (const b of $('#seb').children) b.classList.toggle('on', b.dataset.s === 'p' ? szunet : !szunet && +b.dataset.s === seb); }
addEventListener('keydown', e => { if (!S) return; if (e.key === ' ') { szunet = !szunet; sebRajz(); e.preventDefault(); } if (e.key === '1' || e.key === '2' || e.key === '3') { seb = +e.key; szunet = false; sebRajz(); } if (e.key === 'Escape') { eszkoz = null; szellem = null; kij = null; kijMezo = null; menuRajz(); infoRajz(); } });

/* ---------- érintés / egér: húzás = mozgatás, csípés / görgő = nagyítás, koppintás = építés vagy kijelölés ---------- */
const ujjak = new Map(); let huz = null, csip = null;
function nagyit(f, px, py) { const z = Math.max(.3, Math.min(2.6, CAM.z * f)); const k = z / CAM.z; CAM.ox = px - (px - CAM.ox) * k; CAM.oy = py - (py - CAM.oy) * k; CAM.z = z; }
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); ujjak.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (ujjak.size === 1) huz = { x: e.offsetX, y: e.offsetY, ox: CAM.ox, oy: CAM.oy, mozgott: false };
  else if (ujjak.size === 2) { const [a, b] = [...ujjak.values()]; csip = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: CAM.z }; huz = null; }
});
cv.addEventListener('pointermove', e => {
  if (ujjak.has(e.pointerId)) ujjak.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (csip && ujjak.size === 2) { const [a, b] = [...ujjak.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); nagyit((csip.z * d / csip.d) / CAM.z, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
  if (huz) { const dx = e.offsetX - huz.x, dy = e.offsetY - huz.y; if (Math.hypot(dx, dy) > 7) huz.mozgott = true; if (huz.mozgott) { CAM.ox = huz.ox + dx; CAM.oy = huz.oy + dy; } }
  else if (e.pointerType === 'mouse' && eszkoz && eszkoz !== 'bont' && S) szellemFrissit(e.offsetX, e.offsetY);
});
const fel = e => {
  ujjak.delete(e.pointerId);
  if (ujjak.size < 2) csip = null;
  if (huz && !huz.mozgott && e.type === 'pointerup' && S) koppint(e.offsetX, e.offsetY);
  if (!ujjak.size) huz = null;
};
cv.addEventListener('pointerup', fel); cv.addEventListener('pointercancel', fel);
cv.addEventListener('wheel', e => { e.preventDefault(); nagyit(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.offsetX, e.offsetY); }, { passive: false });

function szellemFrissit(px, py) {
  const i = mezoAt(S, px, py); if (i < 0) { szellem = null; return null; }
  const e = V.EP[eszkoz], [x, y] = V.xy(i), bx = Math.min(V.W - e.m, x - (e.m > 1 ? 1 : 0) + (e.m > 1 ? 1 : 0)), by = Math.min(V.H - e.m, y);
  const hiba = V.epithet(S, eszkoz, bx, by);
  szellem = { k: eszkoz, x: bx, y: by, ok: !hiba, hiba };
  return szellem;
}
let utolsoSzellem = null;
function koppint(px, py) {
  if (eszkoz && eszkoz !== 'bont') {
    const sz = szellemFrissit(px, py); if (!sz) return;
    // telefonon: első koppintás mutatja a helyet, a második (ugyanoda) épít
    const ujra = utolsoSzellem && utolsoSzellem.x === sz.x && utolsoSzellem.y === sz.y;
    if (matchMedia('(pointer: coarse)').matches && !ujra) { utolsoSzellem = sz; if (sz.hiba) uzen(sz.hiba, 1); return; }
    utolsoSzellem = null;
    if (sz.hiba) { uzen(sz.hiba, 1); return; }
    V.epit(S, eszkoz, sz.x, sz.y); szellem = null; menuRajz(); mentes();
    return;
  }
  const i = mezoAt(S, px, py); if (i < 0) { kij = null; kijMezo = null; infoRajz(); return; }
  if (eszkoz === 'bont') { const id = S.ep[i]; if (id >= 0) { if (V.bont(S, id)) uzen('Lebontva – a költség fele visszajár.'); else uzen('Ez nem bontható le.', 1); menuRajz(); mentes(); } else if (V.kivag(S, i)) mentes(); return; }
  if (S.ep[i] >= 0) { kij = S.ep[i]; kijMezo = null; } else { kij = null; kijMezo = i; }
  infoRajz();
}

/* ---------- mentés ---------- */
function mentes() { if (!S) return; S.mentve = Date.now(); ls.set(MENT, V.ment(S)); cloudChanged(); }
function rekord() {
  if (!S || S.nap <= kuldve) return; kuldve = S.nap; ls.set(LEGJ, String(kuldve));
  try { if (inFrame()) parent.postMessage({ hgws: 'score', game: GAME, score: kuldve }, location.origin); } catch (_) {}
}

/* ---------- indítás / vége ---------- */
function indit(uj) {
  S = uj ? V.uj() : (V.betolt(ls.get(MENT)) || V.uj());
  hirIdx = S.hirek.length; $('#kezdo').hidden = true; $('#vege').hidden = true; $('#jatek').hidden = false;
  meret(); kozepre(cw, chh, S); menuRajz(); fentRajz(); infoRajz(); sebRajz(); mentes();
  if (uj) uzen('Építs bogyógyűjtőt és vízszivattyút, mielőtt jön az aszály!');
}
function vegeKep() {
  $('#vegeSzov').innerHTML = `<b>${S.nap}</b> napig maradt életben a kolónia.<br>Legjobb: <b>${Math.max(kuldve, S.nap)}</b> nap`;
  $('#vege').hidden = false; ls.set(MENT, '');
}
$('#ujJatek').onclick = () => indit(true);
$('#folytat').onclick = () => indit(false);
$('#vegeUj').onclick = () => indit(true);
$('#menuBtn').onclick = () => { $('#menu').hidden = !$('#menu').hidden; $('#kezMent').hidden = !admin; };
$('#menu').addEventListener('click', e => {
  const a = e.target.closest('button')?.dataset.m; if (!a) return;
  $('#menu').hidden = true;
  if (a === 'kozep') kozepre(cw, chh, S);
  else if (a === 'ment') { mentes(); cloudFlush('man'); }
  else if (a === 'uj') { if ($('#menu').dataset.biztos === '1') { $('#menu').dataset.biztos = ''; indit(true); } else { $('#menu').dataset.biztos = '1'; $('#menu').hidden = false; e.target.textContent = 'Biztos? Újra a gombra'; } }
});
function kezdo() {
  const van = !!V.betolt(ls.get(MENT) || 'null');
  $('#folytat').hidden = !van; $('#kezdoLegj').textContent = kuldve ? `Legjobb: ${kuldve} nap` : '';
  $('#kezdo').hidden = false; $('#jatek').hidden = true;
}

/* ---------- fő ciklus ---------- */
let ut = performance.now(), hirIdx = 0, mentT = 0;
function ciklus(t) {
  const dt = Math.min(.1, (t - ut) / 1000); ut = t;
  if (S && !$('#jatek').hidden) {
    if (!szunet && !S.vege) { const lepes = dt * seb; const elotte = S.nap; V.lep(S, lepes); if (S.nap !== elotte) { mentes(); rekord(); } }
    if ((mentT += dt) > 20) { mentT = 0; mentes(); }
    while (hirIdx < S.hirek.length) { const h = S.hirek[hirIdx++]; uzen(h.t, h.baj); }
    if (hirIdx > S.hirek.length) hirIdx = S.hirek.length;
    if ((fentT += dt) > .25) { fentT = 0; fentRajz(); if (kij != null || kijMezo != null) infoRajz(); menuRajz(); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    rajzol(g, S, cw, chh, szunet ? 0 : dt * seb, ui);
    if (S.vege && $('#vege').hidden) { rekord(); vegeKep(); }
  }
  requestAnimationFrame(ciklus);
}

/* ---------- felhő ---------- */
initCloud({
  getS: () => S ? JSON.parse(V.ment(S)) : (V.betolt(ls.get(MENT) || 'null') || {}),
  applyS: x => { const uj = V.betolt(x); if (!uj) return false; ls.set(MENT, V.ment(uj)); if (S) { S = uj; hirIdx = S.hirek.length; } else kezdo(); return true; },
  note: (t, b) => uzen(t, b === 'bad'),
  onAdmin: a => { admin = a; }
});
addEventListener('pagehide', () => { mentes(); cloudFlush('exit'); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { mentes(); cloudFlush('exit'); } });

if (location.hostname === 'localhost') window.__hv = { get S() { return S; }, V, CAM, P: (x, y, z) => [(x - y) * 24 * CAM.z + CAM.ox, (x + y) * 12 * CAM.z - z * 13 * CAM.z + CAM.oy] };
meret(); kezdo(); requestAnimationFrame(ciklus);
