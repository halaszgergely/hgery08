/* MÉLYNYOMÁS – kezelőfelület, bevitel, játékciklus, mentés (csak állomáson, helyben). */
import { Jatek, ujAllas } from './sim.js?v=202611301058';
import { Rajz } from './rajz.js?v=202611301058';
import { Hang } from './hang.js?v=202611301058';
import { PARANCS, TARGY, AR, LEGENYSEG, GEPEK, REAKTOR_MAX, LENY, CW, SZEREP } from './adat.js?v=202611301058';
import { terkepEpit, szomszedok, jaratKeszit, ajanlatok, kiegeszit, TIPUS, FEJL, FEJL_AR, KULD_MAX } from './terkep.js?v=202611301058';

const $ = id => document.getElementById(id), KULCS = 'hgws-melynyomas-v1', LEP = 1 / 60, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const penz = n => Math.round(n).toLocaleString('en-US') + ' ◈';
const R = new Rajz($('c2'), $('gl')), hang = new Hang();
let J = null, all = 'menu', sk = 1, panel = null, erint = matchMedia('(pointer: coarse)').matches, egerLe = 0, eger = [innerWidth / 2, 0], demoIdo = 0;
const bill = {}, kar = { x: 0, y: 0 }, gomb = { r: 0, f: 0 }, ui = { cimkek: [] };
const ROVID = { raktar: 'Storage', hid: 'Bridge', loveg: 'Gunnery', gephaz: 'Engine', reaktor: 'Reactor', elektro: 'Electrical', legeny: 'Quarters', orr: 'Bow', hball: 'Ballast', zsilip: 'Airlock', eball: 'Ballast' };
const POTNEV = { 'Kapitány': ['Mira Tolen', 'Jory Hale'], 'Gépész': ['Oren Pike', 'Sela Marsh'], 'Szerelő': ['Tavi Renn', 'Bram Colt'], 'Lövész': ['Nico Dray', 'Vessa Lund'] };

/* ---------- mentés ---------- */
const REGI = ['Sipos Máté', 'Kun Lilla', 'Bakos Áron', 'Dobos Kata', 'Major Zsolt', 'Fekete Anna', 'Vida Emese', 'Lakatos Bence', 'Halmos Réka'];   // a magyar nevű béta mentései
function betolt() { try { const a = JSON.parse(localStorage.getItem(KULCS)); if (!a || a.v !== 1 || !Array.isArray(a.legeny)) return null; const u = ujAllas();
  while (a.legeny.length < LEGENYSEG.length) a.legeny.push({ ...LEGENYSEG[a.legeny.length], hp: 100, el: 1 }); a.keszlet = { ...u.keszlet, ...a.keszlet }; a.gep = a.gep || {}; kiegeszit(a);
  a.legeny.forEach((l, i) => { if (/[áéíóöőúüű]/i.test(l.nev) || REGI.includes(l.nev)) l.nev = LEGENYSEG[i].nev; }); return a; } catch { return null; } }
const ment = A => { try { localStorage.setItem(KULCS, JSON.stringify(A)); } catch { } };

/* ---------- állapotváltások ---------- */
function meret() { R.meret(innerWidth, innerHeight, devicePixelRatio || 1, sk); }
function demo() { J = new Jatek(ujAllas()); J.em[0].gep = 'navpult'; J.nav.auto = 1; R.ujSzint(J); demoIdo = 0; }
function indul(A) { J = new Jatek(A); R.ujSzint(J); all = 'jatek'; $('menu').hidden = true; $('allomas').hidden = true; $('hud').hidden = false; panelZar(); legenyEpit(); $('uzenet').innerHTML = ''; hang.indit(); for (const k in bill) bill[k] = 0; uzen(J.szak.tol + ' → ' + J.szak.ig); }
function fomenu() {
  all = 'menu'; $('hud').hidden = true; $('allomas').hidden = true; panelZar(); demo(); const m = $('menu'); m.hidden = false; m.className = ''; m.innerHTML = ''; const l = el('div', 'lap'), van = betolt();
  l.append(el('div', 'beta', 'CLOSED BETA'), el('h1', '', 'DEEP PRESSURE'), el('p', '', 'Beneath the Thren Sea of Calyth')); const o = el('div', 'oszlop');
  if (van) { const f = el('button', 'fo', 'Continue'); f.onclick = () => { hang.indit(); hang.katt(); telepNyit(van); }; o.append(f); }
  const u = el('button', van ? '' : 'fo', 'New Voyage'); let biztos = !van; u.onclick = () => { hang.indit(); hang.katt(); if (!biztos) { biztos = true; u.textContent = 'This erases the save – go?'; u.className = 'ki'; return; } const A = ujAllas(); ment(A); telepNyit(A); }; o.append(u, hangGomb()); l.append(o); m.append(l);
}
function hangGomb() { const h = el('button', '', 'Sound: ' + (hang.be ? 'on' : 'off')); h.onclick = () => { hang.indit(); h.textContent = 'Sound: ' + (hang.kapcsol() ? 'on' : 'off'); }; return h; }
function visszaAllomasra() { telepNyit(betolt() || ujAllas()); }
function szunet() {
  if (all !== 'jatek') return; all = 'szunet'; const m = $('menu'); m.hidden = false; m.className = 'szunet'; m.innerHTML = ''; const l = el('div', 'lap'), o = el('div', 'oszlop'); l.append(el('h2', '', 'Paused'), el('p', '', J.szak.tol + ' → ' + J.szak.ig));
  const f = el('button', 'fo', 'Resume'); f.onclick = folytat; const v = el('button', '', 'Back to last station'); v.onclick = visszaAllomasra; const k = el('button', '', 'Main menu'); k.onclick = fomenu; o.append(f, hangGomb(), v, k); l.append(o);
  if (!erint) { const b = el('div', 'bill'); for (const [g, s] of [['A D', 'move'], ['W S', 'ladder, swim'], ['E', 'use, pick up'], ['R', 'repair, weld, extinguish'], ['F', 'first aid'], ['G', 'drag a body'], ['Q', 'drop'], ['Tab, 1–4', 'switch crew'], ['Wheel', 'zoom'], ['Mouse, Space', 'gun']]) b.append(el('kbd', '', g), el('span', '', s)); l.append(b); }
  m.append(l);
}
function folytat() { if (all !== 'szunet') return; all = 'jatek'; $('menu').hidden = true; for (const k in bill) bill[k] = 0; }
function vegeNyit(mi) {
  all = 'vege'; panelZar(); $('hud').hidden = true; const m = $('menu'); m.hidden = false; m.className = 'szunet'; m.innerHTML = ''; const l = el('div', 'lap'), o = el('div', 'oszlop');
  l.append(el('h2', '', mi === 'roppanas' ? 'Crushed' : 'All hands lost'), el('p', '', Math.round(J.melyseg) + ' m down · ' + J.szak.tol + ' → ' + J.szak.ig));
  const v = el('button', 'fo', 'Back to last station'); v.onclick = visszaAllomasra; const k = el('button', '', 'Main menu'); k.onclick = fomenu; o.append(v, k); l.append(o); m.append(l);
}
function gyozelem(A, tetel) {
  all = 'vege'; panelZar(); $('hud').hidden = true; const m = $('menu'); m.hidden = false; m.className = 'szunet'; m.innerHTML = ''; const l = el('div', 'lap'), o = el('div', 'oszlop');
  l.append(el('h2', '', 'Marrow Deep'), el('p', '', 'The deepest station is reached · ' + penz(A.penz) + ' · ' + A.olt + ' creatures killed · ' + (A.jaratok || 0) + ' runs'));
  const u = el('button', 'fo', 'Keep sailing'); u.onclick = () => telepNyit(A, tetel); const k = el('button', '', 'Main menu'); k.onclick = fomenu; o.append(u, k); l.append(o); m.append(l);
}

/* ---------- állomás: térkép és küldetések, hajó (javítás, fejlesztés), legénység, bolt ---------- */
function telepNyit(A, tetel) {
  all = 'allomas'; panelZar(); $('hud').hidden = true; $('menu').hidden = true; kiegeszit(A); A.akku = 3000 * (1 + .5 * A.fejl.akku); ment(A); if (!J) demo();
  const a = $('allomas'); a.hidden = false; const T = terkepEpit(A.terkep.seed), itt = T.cs[A.terkep.hely], tip = TIPUS[itt.tip], szom = szomszedok(T, itt.id), szId = new Set(szom.map(s => s.cs.id)), roppan = 480 + 60 * A.fejl.test;
  const ismert = id => A.terkep.latott.includes(id) || T.el.some(e => (e.a === id && A.terkep.latott.includes(e.b)) || (e.b === id && A.terkep.latott.includes(e.a)));
  let lap = 'terkep', cel = null, aj = [], valasztott = [], gorget = true;
  const rajz = () => { a.innerHTML = ''; const t = el('div', 'telep'), fej = el('header'), cim = el('h2', '', itt.n); cim.append(el('small', '', tip.n + ' · ' + itt.m + ' m')); fej.append(cim, el('b', '', penz(A.penz))); t.append(fej);
    const racs = cim => { t.append(el('h4', '', cim)); const r = el('div', 'racs'); t.append(r); return r; };
    const tet = (r, cim, al, gcim, ar, f, cls) => { const d = el('div', 't' + (cls ? ' ' + cls : '')), s = el('span', '', cim); if (al) s.append(el('small', '', al)); d.append(s); if (gcim) { const b = el('button', '', gcim + (ar ? ' · ' + penz(ar) : '')); b.disabled = ar > A.penz; b.onclick = () => { hang.katt(); A.penz -= ar; f(); ment(A); rajz(); }; d.append(b); } r.append(d); return d; };
    if (tetel) { const r = racs('Settlement'); for (const [n, o] of tetel) tet(r, n, o ? '+' + penz(o) : '—', null, 0, null, o ? 'jo' : 'rossz'); }
    const ful = el('nav', 'fulek'); for (const [k, n] of [['terkep', 'Map'], ['hajo', 'Vessel'], ['legeny', 'Crew'], ['bolt', 'Store']]) { const b = el('button', lap === k ? 'be' : '', n); b.onclick = () => { hang.katt(); lap = k; rajz(); }; ful.append(b); } t.append(ful);
    if (lap === 'terkep') {
      const tk = el('div', 'terkepKeret'); let h = '<svg viewBox="0 0 1000 440" class="terkep">';
      for (let o = 0; o < 8; o++) { const m = T.cs.filter(c => c.o === o); h += `<text class="mely" x="${70 + o * 123}" y="26">${Math.round(m.reduce((s, c) => s + c.m, 0) / m.length)} m</text><line class="oszl" x1="${70 + o * 123}" y1="36" x2="${70 + o * 123}" y2="424"/>`; }
      for (const e of T.el) { if (!ismert(e.a) || !ismert(e.b)) continue; const p = T.cs[e.a], q = T.cs[e.b], innen = e.a === itt.id || e.b === itt.id, kiv = innen && (e.a === cel || e.b === cel); h += `<line class="el${innen ? ' ut' : ''}${kiv ? ' kiv' : ''}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`; }
      for (const c of T.cs) { const ism = ismert(c.id), jart = A.terkep.latott.includes(c.id); if (!ism && !T.el.some(e => (e.a === c.id && ismert(e.b)) || (e.b === c.id && ismert(e.a)))) continue;
        h += `<g class="cs${c.id === itt.id ? ' itt' : ''}${szId.has(c.id) ? ' mehet' : ''}${c.id === cel ? ' kiv' : ''}${ism ? '' : ' homaly'}${jart ? ' jart' : ''}${c.id === T.veg ? ' veg' : ''}" data-id="${c.id}"><circle cx="${c.x}" cy="${c.y}" r="${c.id === T.veg ? 19 : 15}"/><text class="jel" x="${c.x}" y="${c.y + 5}">${ism ? TIPUS[c.tip].jel : '?'}</text>${ism ? `<text class="nev" x="${c.x}" y="${c.y + 34}">${c.n}</text>` : ''}</g>`; }
      tk.innerHTML = h + '</svg>'; tk.onclick = ev => { const g = ev.target.closest('[data-id]'); if (!g) return; const id = +g.dataset.id; if (!szId.has(id)) return; hang.katt(); cel = id; aj = ajanlatok(A, id); valasztott = []; gorget = false; rajz(); }; t.append(tk);
      if (gorget) requestAnimationFrame(() => { tk.scrollLeft = Math.max(0, itt.x / 1000 * tk.scrollWidth - tk.clientWidth * .35); });
      if (cel != null) { const c = T.cs[cel], j = jaratKeszit(A, cel), u = el('div', 'utlap'), veszely = Math.round(j.nehez); u.append(el('b', '', itt.n + '  →  ' + c.n), el('span', '', TIPUS[c.tip].n + ' · ' + (j.hossz * 2 / 1000).toFixed(1) + ' km · ' + j.mely[0] + '–' + j.mely[1] + ' m · hazard ' + '●'.repeat(veszely) + '○'.repeat(Math.max(0, 7 - veszely))));
        if (j.mely[1] > roppan - 15) u.append(el('em', '', 'Below the crush depth of this hull (' + roppan + ' m)')); t.append(u);
        const r = racs('Missions  ' + valasztott.length + '/' + KULD_MAX); aj.forEach((k, i) => { const be = valasztott.includes(i), d = el('div', 't kuld' + (be ? ' jo' : '')), s = el('span', '', k.cim); s.append(el('small', '', penz(k.dij))); const b = el('button', be ? 'be' : '', be ? 'Accepted' : 'Accept'); b.disabled = !be && valasztott.length >= KULD_MAX; b.onclick = () => { hang.katt(); be ? valasztott.splice(valasztott.indexOf(i), 1) : valasztott.push(i); rajz(); }; d.append(s, b); r.append(d); }); }
    } else if (lap === 'hajo') {
      const r1 = racs('Repairs'), hib = GEPEK.filter(g => (A.gep[g.id] ?? 1) < .98), ar = g => Math.ceil((1 - (A.gep[g.id] ?? 1)) * 150);
      for (const g of hib) tet(r1, g.n, Math.round((A.gep[g.id] ?? 1) * 100) + '%', 'Repair', ar(g), () => { A.gep[g.id] = 1; });
      if (hib.length > 1) tet(r1, 'All devices', hib.length + ' damaged', 'Repair', hib.reduce((s, g) => s + ar(g), 0), () => { for (const g of hib) A.gep[g.id] = 1; });
      if (!hib.length) tet(r1, 'All devices operational', null, null, 0, null, 'jo');
      tet(r1, 'Fuel rods in reactor', A.rud.map(v => Math.round(v) + '%').join(' · ')); tet(r1, 'Shells loaded', String(A.loszer)); tet(r1, 'Crush depth', roppan + ' m');
      const r2 = racs('Upgrades'); for (const k of tip.fejl) { const sz = A.fejl[k], F = FEJL[k]; tet(r2, F.n + '  ' + '●'.repeat(sz) + '○'.repeat(3 - sz), F.l, sz < 3 ? 'Install' : null, FEJL_AR[sz] || 0, () => { A.fejl[k]++; }, sz >= 3 ? 'jo' : ''); }
    } else if (lap === 'legeny') {
      const r2 = racs('Crew'); A.legeny.forEach((l, i) => { if (!l.el) tet(r2, l.nev, SZEREP[l.szerep] + ' · lost', 'Hire', 250, () => { const p = POTNEV[l.szerep] || ['New Hand']; l.nev = p[((A.jaratok || 0) + i) % p.length]; l.hp = 100; l.el = 1; }); else if (l.hp < 99) tet(r2, l.nev, SZEREP[l.szerep] + ' · ' + Math.round(l.hp) + '%', 'Treat', Math.ceil((100 - l.hp) * 1.2), () => { l.hp = 100; }); else tet(r2, l.nev, SZEREP[l.szerep], null, 0, null, 'jo'); });
    } else { const r3 = racs('Store'); for (const k in AR) tet(r3, TARGY[k], 'in stock: ' + A.keszlet[k], 'Buy', Math.round(AR[k] * tip.ar / 5) * 5, () => { A.keszlet[k]++; }); }
    const lab = el('footer'), m = el('button', '', 'Main menu'), i = el('button', 'fo', cel != null ? 'Depart: ' + T.cs[cel].n + '  ▸' : 'Pick a destination'); m.onclick = fomenu; i.disabled = cel == null || !A.legeny.some(l => l.el);
    i.onclick = () => { hang.katt(); A.jarat = jaratKeszit(A, cel); A.kuldetes = valasztott.map(k => aj[k]); ment(A); indul(A); }; lab.append(m, i); t.append(lab); a.append(t); };
  rajz();
}

/* ---------- fejléc: legénység, műszerek, riasztások, üzenetek ---------- */
function legenyEpit() {
  const L = $('legeny'); L.innerHTML = ''; (innerWidth <= 720 ? $('fent') : $('jobb')).append($('cel'));
  for (const e of J.em) { const d = el('div', 'em'), p = el('button', 'par'); d.style.setProperty('--sz', e.szin); const al = el('div', 'al'); al.append(el('small', '', SZEREP[e.szerep]), p); d.append(el('b', '', e.nev), al); const h = el('div', 'sav'), o = el('div', 'sav ox'); h.append(el('i')); o.append(el('i')); d.append(h, o);
    d.onclick = () => valt(e.i); p.onclick = ev => { ev.stopPropagation(); parancsMenu(e, d); }; e._k = { d, p, h: h.firstChild, o: o.firstChild, ox: o }; L.append(d); }
}
function parancsMenu(e, d) {
  const m = $('parancsMenu'); if (!m.hidden && m._e === e) { m.hidden = true; return; } m.innerHTML = ''; m._e = e; m.hidden = false; const r = d.getBoundingClientRect(); m.style.left = Math.min(r.left, innerWidth - 150) + 'px'; m.style.top = r.bottom + 4 + 'px';
  for (const k in PARANCS) { const b = el('button', e.parancs === k ? 'be' : '', PARANCS[k]); b.onclick = () => { e.parancs = k; m.hidden = true; hang.katt(); }; m.append(b); }
}
function valt(i) { const e = J.em[i]; if (!e || !e.el || i === J.en || all !== 'jatek') return; const r = J.em[J.en]; if (r.gep === 'navpult' && !J.nav.auto) J.nav.vx = J.nav.vy = 0; r.gep = null; e.gep = null; J.en = i; panelZar(); hang.katt(); }
function valtKov() { for (let k = 1; k <= J.em.length; k++) { const i = (J.en + k) % J.em.length; if (J.em[i].el) return valt(i); } }
function uzen(s, cls) { const u = $('uzenet'), d = el('div', cls || '', s); u.prepend(d); while (u.children.length > 5) u.lastChild.remove(); setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 700); }, 4200); }
function uzenEsem(ev) {
  switch (ev.t) {
    case 'lek': uzen('Breach: ' + J.sz[ev.sz].n, 'v'); break; case 'tuz': uzen('Fire: ' + J.sz[ev.sz].n, 'v'); break; case 'halal': uzen(ev.nev + ' is dead', 'v'); break;
    case 'leny': uzen('Sonar: ' + LENY[ev.l].n + ' approaching', 's'); break; case 'nyomas': uzen('The hull is yielding to pressure', 'v'); break; case 'hibas': uzen(ev.n + ': out of order', 's'); break;
    case 'elpusztult': uzen((ev.fo ? 'Matriarch' : LENY[ev.l].n) + ' killed'); break; case 'kuldetes': uzen((ev.bukott ? 'Mission failed: ' : 'Mission complete: ') + ev.cim, ev.bukott ? 'v' : 's'); break; case 'hegesztve': uzen('Breach sealed'); break;
  }
}
let hudT = 0;
function hudFriss(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = .1; const H = J.hajo, e = J.em[J.en];
  for (const m of J.em) { const k = m._k; if (!k) continue; k.d.className = 'em' + (m.i === J.en ? ' en' : '') + (m.el ? '' : ' halott'); k.h.style.width = m.hp + '%'; k.h.style.background = m.hp < 35 ? 'var(--v)' : ''; k.ox.hidden = m.ox > 99 && !m.ruha; k.o.style.width = (m.ruha ? m.tank / 3 : m.ox) + '%'; k.p.textContent = m.i === J.en ? 'you' : PARANCS[m.parancs]; k.p.className = 'par' + (m.i === J.en ? ' be' : ''); }
  const M = $('muszer'), sp = (c, v) => `<span><small>${c}</small>${v}</span>`; let h = sp('DEPTH', Math.round(J.melyseg) + ' m') + sp('TARGET', J.nav.dokk ? 'DOCK READY' : Math.round(J.nav.tav || 0) + ' m') + sp('POWER', Math.round(J.ell * 100) + '%') + sp('BATT', Math.round(J.akku.t / J.akku.max * 100) + '%');
  if (e.kez) h += sp('HOLDING', TARGY[e.kez]); if (e.ruha) h += sp('TANK', Math.floor(e.tank / 60) + ':' + String(Math.floor(e.tank % 60)).padStart(2, '0')); M.innerHTML = h;
  const ri = []; if (J.lek.length) ri.push(['BREACH ×' + J.lek.length]); if (J.tuz.length) ri.push(['FIRE']); if (J.ell < .6) ri.push(['LOW POWER', 1]); if (J.R.ho > 95) ri.push(['REACTOR OVERHEAT']); if (J.R.rud[0] + J.R.rud[1] < 30) ri.push(['FUEL LOW', 1]);
  if (J.em.some(m => m.el && m.ox < 60 && !m.ruha)) ri.push(['OXYGEN']); if (J.melyseg > J.roppanas - 50) ri.push(['CRUSH DEPTH']); if (J.loveg.loszer === 0) ri.push(['NO AMMO', 1]);
  $('riaszt').innerHTML = ri.map(r => `<span${r[1] ? ' class="s"' : ''}>${r[0]}</span>`).join('');
  let c = `<div class="${J.nav.dokk ? 'most' : ''}"><span>${J.szak.ig}</span><span>${J.nav.dokk ? 'DOCK READY' : Math.round(J.nav.tav || 0) + ' m'}</span></div>`;
  const kx = H.x + 12.8, ky = H.y + 4.5, tav = (x, y) => Math.round(Math.hypot(x - kx, y - ky)) + ' m';
  for (const k of J.kuld) { let all_ = J.kuldAll(k); if (!k.kesz && !k.bukott) { if (k.t === 'roncs' && J.lada.all === 'roncs') all_ = tav(J.lada.x, J.lada.y); else if (k.t === 'jelado') all_ = tav(J.kint.find(o => o.t === 'jelado').x, J.kint.find(o => o.t === 'jelado').y); else if (k.t === 'asvany') { const o = J.kint.filter(o => o.t === 'asvany' && o.m > 0).sort((p, q) => Math.hypot(p.x - kx, p.y - ky) - Math.hypot(q.x - kx, q.y - ky))[0]; if (o) all_ += ' · ' + tav(o.x, o.y); } else if (k.t === 'vadasz') { const f = J.leny.find(l => l.fo && l.all !== 'halott'); all_ = f ? tav(f.x, f.y) : '…'; } }
    c += `<div class="${k.kesz ? 'kesz' : k.bukott ? 'bukott' : ''}"><span>${k.cim}</span><span>${all_}</span></div>`; }
  $('cel').innerHTML = c;
  if (panel) panelFriss();
  if (erint) { const gb = k => $('gombok').querySelector('[data-g="' + k + '"]'); gb('g').hidden = e.huz == null && !J.vonszolhato(e); gb('g').classList.toggle('be', e.huz != null); gb('q').hidden = !e.kez; gb('f').hidden = e.kez !== 'elsoseg'; gb('r').textContent = e.gep === 'lovpult' ? '💥' : '🔧'; }
}
// a közelben lévő teendők feliratai
function cimkek() {
  const e = J.em[J.en], C = ui.cimkek; C.length = 0; if (J.petyhudt(e)) return;
  if (e.huz == null) { const o = J.vonszolhato(e); if (o) C.push({ v: e.szoba < 0 ? 1 : 0, x: o.x, y: o.y - (e.szoba < 0 ? 1.8 : 1.1), s: (erint ? '' : 'G   ') + 'Drag ' + o.nev.split(' ')[0] }); }
  if (e.szoba < 0) { if (J.lada.all === 'roncs' && !e.kez && Math.hypot(e.x - J.lada.x, e.y - J.lada.y) < 2.2) C.push({ v: 1, x: J.lada.x, y: J.lada.y - 1.2, s: (erint ? '' : 'E   ') + TARGY.lada }); for (const o of J.kint) if (o.m > 0 && Math.hypot(o.x - e.x, o.y - (e.y - .8)) < 2.8) C.push({ v: 1, x: o.x, y: o.y - (o.t === 'jelado' ? 4.4 : 2.4), s: (erint ? '' : 'R   ') + (o.t === 'jelado' ? 'Repair beacon' : 'Drill sample'), r: 1 }); return; }
  if (e.gep || e.mod === 'maszik') return; const E = erint ? '' : 'E   ', Rr = erint ? '' : 'R   ';
  const g = J.gepKozel(e), t = J.targy.find(t => t.szoba === e.szoba && Math.abs(t.x - e.x) < 1);
  if (g) { let s = g.n; if (e.kez === 'rud' && g.t === 'reaktor') s = 'Insert fuel rod'; else if (e.kez === 'loszer' && g.t === 'lovpult') s = 'Load ammo'; else if (e.kez && g.t === 'szekreny') s = 'Stow ' + TARGY[e.kez]; C.push({ x: g.x, y: g.y - 2.42, s: E + s }); }
  else if (t && !e.kez) C.push({ x: t.x, y: J.sz[t.szoba].padlo - .9, s: E + TARGY[t.t] });
  const k = J.kozelben(e); if (k && !e.munka) { const p = k.t === 'lek' ? J.lekHely(k.o) : [k.o.x, (k.t === 'tuz' ? J.sz[k.o.sz].padlo - 1.6 : k.o.y - 2.42)]; C.push({ x: clamp(p[0], J.sz[e.szoba].x + .8, J.sz[e.szoba].x + J.sz[e.szoba].w - .8), y: p[1] - (k.t === 'gep' && g === k.o ? .55 : k.t === 'lek' ? .45 : 0), s: Rr + (k.t === 'lek' ? 'Weld' : k.t === 'tuz' ? 'Extinguish' : 'Repair'), r: 1 }); }
}

/* ---------- berendezések kezelőlapjai ---------- */
function panelZar() { panel = null; $('panel').hidden = true; document.documentElement.style.setProperty('--ph', '0px'); document.documentElement.style.setProperty('--pw', '0px'); $('parancsMenu').hidden = true; }
function panelFriss() { if (!panel) return; for (const f of panel.friss) f(); if (panel.szonar) szonarRajz(panel.szonar); }
function hasznal() { if (!J || all !== 'jatek') return; const e = J.em[J.en], volt = e.gep, g = J.hasznal(); if (volt === 'navpult' && !J.nav.auto) J.nav.vx = J.nav.vy = 0; if (g) { panelNyit(g); hang.katt(); } else panelZar(); }
function panelNyit(g) {
  const p = $('panel'), friss = [], A = J.A, K = A.keszlet, en = () => J.em[J.en]; p.innerHTML = ''; p.hidden = false; p.className = 'panel-' + g.t; panel = { g, friss };
  const h = el('h3', '', g.n), x = el('button', '', '✕'); x.onclick = hasznal; h.append(x); p.append(h);
  const sor = (cim, f) => { const s = el('div', 'sor'), b = el('span'); s.append(el('span', '', cim), b); p.append(s); friss.push(() => { b.textContent = f(); }); return s; };
  const merce = (f, cls) => { const m = el('div', 'merce ' + (cls || '')), i = el('i'); m.append(i); p.append(m); friss.push(() => { i.style.width = clamp(f(), 0, 1) * 100 + '%'; }); };
  const gb = (cim, f, allapot) => { const b = el('button', '', cim); b.onclick = () => { hang.katt(); f(); panelFriss(); }; if (allapot) friss.push(() => allapot(b)); return b; };
  const gsor = (...g) => { const d = el('div', 'gsor'); d.append(...g); p.append(d); return d; };
  const sorG = (cim, f, gcim, akcio, tilt) => { const s = el('div', 'sor'), a = el('span'), b = el('button', '', gcim); b.onclick = () => { hang.katt(); akcio(); panelFriss(); }; s.append(a, b); p.append(s); friss.push(() => { a.textContent = cim + '  ' + f(); b.disabled = tilt(); if (typeof gcim === 'function') b.textContent = gcim(); }); return b; };
  const sz = v => Math.round(v * 100) + '%';
  if (g.el) { sor('Condition', () => sz(g.all)); merce(() => g.all, 'z'); }
  switch (g.t) {
    case 'nav': { const cv = el('canvas'); cv.id = 'szonar'; cv.width = cv.height = 380; h.after(cv); panel.szonar = cv; panel.sz = { t: -9, p: [] };
      sor('Speed', () => Math.hypot(J.hajo.vx, J.hajo.vy).toFixed(1) + ' m/s'); sor('Depth', () => Math.round(J.melyseg) + ' m'); sor(J.szak.ig, () => Math.round(J.nav.tav || 0) + ' m');
      gsor(gb('Autopilot', () => { J.nav.auto = J.nav.auto ? 0 : 1; if (!J.nav.auto) J.nav.vx = J.nav.vy = 0; }, b => { b.className = J.nav.auto ? 'be' : ''; }), gb('Dock', () => { J.dokkol(); }, b => { b.disabled = !J.nav.dokk; b.className = J.nav.dokk ? 'fo' : ''; })); break; }
    case 'reaktor': { sor('Output', () => Math.round(J.R.ki) + ' kW'); merce(() => J.R.ki / REAKTOR_MAX); sor('Load', () => Math.round(J.terheles) + ' kW'); merce(() => J.terheles / REAKTOR_MAX, 's'); sor('Temperature', () => Math.round(J.R.ho) + ' °C'); merce(() => J.R.ho / 120, 'v');
      sor('Fuel rods', () => J.R.rud.map(v => Math.round(v) + '%').join('  ·  ')); const cs = el('input'); cs.type = 'range'; cs.min = 0; cs.max = REAKTOR_MAX; cs.oninput = () => { J.R.auto = 0; J.R.cel = +cs.value; }; p.append(cs); friss.push(() => { if (J.R.auto) cs.value = J.R.cel; });
      gsor(gb('Auto', () => { J.R.auto = J.R.auto ? 0 : 1; }, b => { b.className = J.R.auto ? 'be' : ''; }), gb('Swap rod', () => { const e = en(), j = J.R.rud[0] <= J.R.rud[1] ? 0 : 1; if (e.kez === 'rud' && J.R.rud[j] < 50) { J.R.rud[j] = 100; e.kez = null; } }, b => { b.disabled = !(en().kez === 'rud' && Math.min(...J.R.rud) < 50); })); break; }
    case 'eloszto': { sor('Supply', () => sz(J.ell)); merce(() => J.ell); sor('Load / reactor', () => Math.round(J.terheles) + ' / ' + Math.round(J.R.ki) + ' kW'); sor('Battery', () => sz(J.akku.t / J.akku.max)); merce(() => J.akku.t / J.akku.max, 's');
      const N = { hajtomu: 'Engine', szivattyu: 'Pumps', oxigen: 'Oxygen', vilagitas: 'Lights', loveg: 'Gun', szonar: 'Sonar' }, d = gsor(); for (const k in N) { const b = gb(N[k], () => { J.megsz[k] = J.megsz[k] ? 0 : 1; }, b => { b.className = J.megsz[k] ? 'be' : 'ki'; }); b.style.flex = '1 1 40%'; d.append(b); } break; }
    case 'akku': sor('Charge', () => sz(J.akku.t / J.akku.max)); merce(() => J.akku.t / J.akku.max, 's'); break;
    case 'lovpult': sor('Shells', () => String(J.loveg.loszer)); sor('Charge', () => sz(J.loveg.toltes)); merce(() => J.loveg.toltes); sor('Spare boxes', () => String(K.loszer)); break;
    case 'zsilipv': { const N = { szaraz: 'Dry', araszt: 'Flooding…', nyitva: 'Open to sea', urit: 'Draining…' }, r = J.sz[J.kulsoNy.sz]; sor('Airlock', () => N[J.zsilip]); sor('Water', () => sz(r.viz / r.cap)); merce(() => r.viz / r.cap);
      gsor(gb('Flood', () => J.zsilipez('elaraszt'), b => { b.disabled = J.zsilip !== 'szaraz'; }), gb('Drain', () => J.zsilipez('urit'), b => { b.disabled = !(J.zsilip === 'nyitva' || J.zsilip === 'araszt'); })); break; }
    case 'allapot': { const r = el('div', 'rajzolat'); p.append(r);
      for (const s of J.sz) { const d = el('div', 'hely'), i = el('i'), b = el('b'); d.append(i, b); d.style.cssText = `left:${s.c / 5 * 100}%;top:${s.d / 3 * 100}%;width:${s.cw / 5 * 100}%;height:33.34%`; r.append(d); friss.push(() => { i.style.height = s.viz / s.cap * 100 + '%'; d.className = 'hely' + (J.tuz.some(f => f.sz === s.i) ? ' tuz' : J.lek.some(l => l.sz === s.i) ? ' baj' : ''); b.textContent = ROVID[s.id] + (!s.ball && s.o2 < .6 ? ' O₂ ' + Math.round(s.o2 * 100) : ''); }); }
      for (const a of J.ajto) { if (a.zart) continue; const b = el('button'); b.style.left = a.x / (5 * CW) * 100 + '%'; b.style.top = (J.sz[a.b].d + .62) / 3 * 100 + '%'; b.onclick = () => { a.zarva = !a.zarva; hang.katt(); panelFriss(); }; r.append(b); friss.push(() => { b.className = a.zarva ? 'zar' : ''; }); }
      for (const L of J.letra) { const b = el('button'); b.style.left = L.x / (5 * CW) * 100 + '%'; b.style.top = J.sz[L.a].d / 3 * 100 + '%'; b.onclick = () => { if (L.zs && J.zsilip !== 'szaraz') return; L.zarva = !L.zarva; hang.katt(); panelFriss(); }; r.append(b); friss.push(() => { b.className = L.zarva ? 'zar' : ''; }); }
      sor('Breaches', () => String(J.lek.length)); sor('Water aboard', () => J.tobblet().toFixed(1) + ' m³'); break; }
    case 'szekreny': { for (const t of ['rud', 'loszer', 'porolto', 'elsoseg']) sorG(TARGY[t], () => '×' + K[t], 'Take', () => J.kivesz(t), () => K[t] <= 0 || !!en().kez);
      sorG(TARGY.buvar, () => '×' + K.buvar, () => en().ruha ? 'Take off' : 'Put on', () => { en().ruha ? J.ruhaLe() : J.kivesz('buvar'); }, () => !en().ruha && K.buvar <= 0);
      gsor(gb('Stow held item', () => { const e = en(); if (!e.kez) return; if (e.kez === 'lada') { A.lada++; J.lada.all = 'kesz'; } else K[e.kez]++; e.kez = null; }, b => { b.disabled = !en().kez; })); break; }
    case 'orvosi': { sor(TARGY.elsoseg, () => '×' + K.elsoseg); for (const m of J.em) sorG(m.nev, () => m.el ? Math.round(m.hp) + '%' : '–', 'Treat', () => { m.hp = Math.min(100, m.hp + 60); m.eszm = 0; K.elsoseg--; hang.esemeny({ t: 'gyogy' }); }, () => !m.el || m.hp > 99 || K.elsoseg <= 0 || m.szoba !== en().szoba); break; }
    default: { const mk = { hajtomu: 'hajtomu', fenek: 'szivattyu', ballsz: 'szivattyu', oxigen: 'oxigen' }[g.t]; sor('Power', () => sz(J.tap(mk, g.id))); merce(() => J.tap(mk, g.id)); if (g.t === 'oxigen') sor('Air here', () => sz(J.sz[g.szoba].o2)); }
  }
  panelFriss(); const pr = p.getBoundingClientRect(); document.documentElement.style.setProperty('--ph', innerWidth <= 720 ? innerHeight - pr.top - 14 + 'px' : '0px'); document.documentElement.style.setProperty('--pw', innerWidth > 720 ? pr.width + 10 + 'px' : '0px');
}
function szonarRajz(cv) {
  const c = cv.getContext('2d'), S = cv.width, r = S / 2, H = J.hajo, L = J.L, kx = H.x + 12.8, ky = H.y + 4.5, T = J.szonarTav, sc = (r - 6) / T, P = panel.sz, t = J.ido, tap = J.tap('szonar', 'navpult');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.fillStyle = '#021a14'; c.beginPath(); c.arc(r, r, r, 0, TAU); c.fill(); c.textAlign = 'center'; c.font = '600 15px sans-serif';
  if (tap < .05) { c.fillStyle = '#2f6a58'; c.fillText('NO SIGNAL', r, r + 4); return; }
  c.save(); c.beginPath(); c.arc(r, r, r - 2, 0, TAU); c.clip(); c.translate(r, r);
  c.strokeStyle = 'rgba(80,255,170,.16)'; c.lineWidth = 1; for (let d = 40; d <= T; d += 40) { c.beginPath(); c.arc(0, 0, d * sc, 0, TAU); c.stroke(); } c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
  if (t - P.t > .7) { P.t = t; P.p.length = 0; for (let i = 0; i < 160; i++) { const a = i / 160 * TAU, dx = Math.cos(a), dy = Math.sin(a); let d = 5; for (; d < T; d += 2.5) if (L.s(kx + dx * d, ky + dy * d) > 0) break; if (d < T) { while (d > 5 && L.s(kx + dx * d, ky + dy * d) > 0) d -= .5; P.p.push([dx * d, dy * d]); } else P.p.push(null); } P.kx = kx; P.ky = ky; }
  const ox = (P.kx - kx) * sc, oy = (P.ky - ky) * sc, f = 1 - (t - P.t) / .7 * .45; c.strokeStyle = `rgba(90,255,170,${f})`; c.lineWidth = 2; c.beginPath(); let elozo = null;
  for (let i = 0; i <= 160; i++) { const p = P.p[i % 160]; if (p && elozo && Math.hypot(p[0] - elozo[0], p[1] - elozo[1]) < 14) c.lineTo(ox + p[0] * sc, oy + p[1] * sc); else if (p) c.moveTo(ox + p[0] * sc, oy + p[1] * sc); elozo = p; } c.stroke();
  c.fillStyle = 'rgba(90,255,170,.3)'; for (let i = J.utI + 4; i < Math.min(L.ut.length, J.utI + 70); i += 4) c.fillRect((L.ut[i][0] - kx) * sc - 1, (L.ut[i][1] - ky) * sc - 1, 2, 2);
  const a = t * 2.2 % TAU, g = c.createConicGradient ? c.createConicGradient(a, 0, 0) : null; if (g) { g.addColorStop(0, 'rgba(90,255,170,0)'); g.addColorStop(.85, 'rgba(90,255,170,0)'); g.addColorStop(1, 'rgba(90,255,170,.28)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
  const jel = (wx, wy, col, alak) => { let dx = (wx - kx), dy = (wy - ky); const d = Math.hypot(dx, dy), kint = d > T - 6; if (kint) { dx *= (T - 8) / d; dy *= (T - 8) / d; } c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 2; const x = dx * sc, y = dy * sc;
    if (kint) { const an = Math.atan2(dy, dx); c.beginPath(); c.moveTo(x + Math.cos(an) * 7, y + Math.sin(an) * 7); c.lineTo(x + Math.cos(an + 2.4) * 6, y + Math.sin(an + 2.4) * 6); c.lineTo(x + Math.cos(an - 2.4) * 6, y + Math.sin(an - 2.4) * 6); c.fill(); } else if (alak === 1) c.strokeRect(x - 5, y - 5, 10, 10); else { c.beginPath(); c.arc(x, y, alak === 2 ? 3 + Math.sin(t * 8) : 2.5, 0, TAU); c.fill(); } };
  jel(L.cel[0], L.cel[1], '#ffd070', 1); if (J.lada.all === 'roncs') jel(J.lada.x, J.lada.y, '#ff9a40', 0); for (const o of J.kint) if (o.m > 0) jel(o.x, o.y, '#ff9a40', 0);
  for (const cr of J.leny) if (cr.all !== 'halott' && (cr.fo || Math.hypot(cr.x - kx, cr.y - ky) < T)) jel(cr.x, cr.y, '#ff5a48', 2); for (const e of J.em) if (e.el && e.szoba < 0) jel(e.x, e.y, '#7fe3ee', 0);
  c.fillStyle = '#d8fff0'; c.beginPath(); c.ellipse(0, 0, 13.8 * sc, 4.6 * sc, 0, 0, TAU); c.fill(); c.restore();
}

/* ---------- bevitel ---------- */
function bevitel() {
  const b = J.be, pult = J.em[J.en].gep === 'navpult', jx = pult ? kar.x : Math.abs(kar.x) > .35 ? Math.sign(kar.x) : 0, jy = pult ? kar.y : Math.abs(kar.y) > .5 ? Math.sign(kar.y) : 0;
  b.x = clamp((bill.d || bill.arrowright ? 1 : 0) - (bill.a || bill.arrowleft ? 1 : 0) + jx, -1, 1); b.y = clamp((bill.s || bill.arrowdown ? 1 : 0) - (bill.w || bill.arrowup ? 1 : 0) + jy, -1, 1);
  const lov = J.em[J.en].gep === 'lovpult'; b.munka = bill.r || (gomb.r && !lov) ? 1 : 0; b.targy = bill.f || gomb.f ? 1 : 0; b.tuz = lov && (bill[' '] || egerLe || gomb.r) ? 1 : 0; const w = R.vilagba(eger[0], eger[1]); b.cx = w[0]; b.cy = w[1];
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (k === 'tab' || k === ' ' || k.startsWith('arrow')) e.preventDefault();
  if (all === 'szunet' && k === 'escape') return folytat(); if (all !== 'jatek' || e.repeat) return; bill[k] = 1;
  if (k === 'e') hasznal(); else if (k === 'g') J.megfog(); else if (k === 'q') J.ledob(); else if (k === 'tab') valtKov(); else if (k === 'escape') panel ? hasznal() : szunet(); else if (k >= '1' && k <= '9') valt(+k - 1);
});
addEventListener('keyup', e => { bill[e.key.toLowerCase()] = 0; });
addEventListener('blur', () => { for (const k in bill) bill[k] = 0; egerLe = 0; });
addEventListener('wheel', e => { if (all !== 'jatek' || e.target.closest('#panel')) return; R.nagyit(e.deltaY < 0 ? 1.12 : 1 / 1.12, J.em[J.en].gep === 'lovpult'); }, { passive: true });
const ujjak = new Map(); let csip = 0;
for (const cv of [$('gl'), $('c2')]) {
  cv.addEventListener('pointerdown', e => { hang.indit(); $('parancsMenu').hidden = true; eger = [e.clientX, e.clientY]; if (e.pointerType === 'touch') { erintBe(); ujjak.set(e.pointerId, [e.clientX, e.clientY]); if (ujjak.size === 2) { const [a, b] = [...ujjak.values()]; csip = Math.hypot(a[0] - b[0], a[1] - b[1]); } } else if (e.button === 0) egerLe = 1; });
  cv.addEventListener('pointermove', e => { eger = [e.clientX, e.clientY]; if (ujjak.has(e.pointerId)) { ujjak.set(e.pointerId, [e.clientX, e.clientY]); if (ujjak.size === 2 && J && all === 'jatek') { const [a, b] = [...ujjak.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (csip > 20) R.nagyit(d / csip, J.em[J.en].gep === 'lovpult'); csip = d; } } });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(n, e => { ujjak.delete(e.pointerId); if (e.pointerType !== 'touch') egerLe = 0; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
}
function erintBe() { if (!erint) { erint = true; } $('erinto').hidden = false; document.body.classList.add('erint'); }
{ const k = $('kar'), b = k.firstElementChild; let id = null; const all_ = e => { const r = k.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2 - 10), y = (e.clientY - r.top - r.height / 2) / (r.height / 2 - 10); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } kar.x = x; kar.y = y; b.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
  k.addEventListener('pointerdown', e => { id = e.pointerId; try { k.setPointerCapture(id); } catch { } all_(e); hang.indit(); }); k.addEventListener('pointermove', e => { if (e.pointerId === id) all_(e); });
  for (const n of ['pointerup', 'pointercancel']) k.addEventListener(n, e => { if (e.pointerId === id) { id = null; kar.x = kar.y = 0; b.style.transform = ''; } });
  for (const g of $('gombok').children) { const t = g.dataset.g; g.addEventListener('pointerdown', e => { e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch { } g.classList.add('nyom'); hang.indit(); if (all !== 'jatek') return; if (t === 'e') hasznal(); else if (t === 'q') J.ledob(); else if (t === 'g') J.megfog(); else gomb[t] = 1; });
    for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, () => { g.classList.remove('nyom'); if (t === 'r' || t === 'f') gomb[t] = 0; }); } }
$('menuGomb').onclick = szunet;
addEventListener('resize', meret); document.addEventListener('visibilitychange', () => { if (document.hidden && all === 'jatek') szunet(); });

/* ---------- játékciklus ---------- */
let elozo = performance.now(), acc = 0, lassu = 0, kepDb = 0;
function kor(most) {
  requestAnimationFrame(kor); const dt = Math.min(.1, (most - elozo) / 1000); elozo = most; if (!J) return;
  const megy = all === 'jatek' || all === 'menu';
  if (megy) { acc += dt; let n = 0; while (acc >= LEP && n < 4) { if (all === 'jatek') bevitel(); J.step(LEP); for (const ev of J.esem) { R.esemeny(ev, J); if (all === 'jatek') { hang.esemeny(ev); uzenEsem(ev); } } J.esem.length = 0; R.frissit(J, LEP); acc -= LEP; n++; } if (n === 4) acc = 0;
    if (all === 'menu') { demoIdo += dt; if (J.vege || demoIdo > 200 || J.lek.length > 2) demo(); }
    else if (J.vege === 'dokk') { const tetel = J.elszamol(), A = J.A; hang.esemeny({ t: 'gyogy' }); if (A.terkep.hely === terkepEpit(A.terkep.seed).veg && !A.vegzett) { A.vegzett = 1; ment(A); gyozelem(A, tetel); } else telepNyit(A, tetel); }
    else if (J.vege) vegeNyit(J.vege);
    else { if (panel && J.em[J.en].gep !== panel.g.id) panelZar(); cimkek(); hudFriss(dt); } }
  R.kep(J, megy ? dt : 0, all === 'menu' || all === 'allomas' ? null : ui); hang.friss(J, dt, all === 'jatek');
  // ha tartósan lassú a kép, kisebb felbontásra váltunk
  kepDb++; if (dt > .029) lassu++; if (kepDb >= 100) { if (lassu > 65 && sk > .5) { sk *= .8; meret(); } kepDb = lassu = 0; }
}
if (parent !== window) document.documentElement.classList.add('beagy');
meret(); fomenu(); requestAnimationFrame(kor);
window.__MN = { get J() { return J; }, R, hang, indul, ujAllas, telepNyit, jaratKeszit, ajanlatok, terkepEpit, get all() { return all; }, hasznal, valt };
