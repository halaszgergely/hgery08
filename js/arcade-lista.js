/* HGWS Arcade – listaoldal: kiemeltek, szűrők, kategóriasorok, részletező panel.
   Az adatok a js/arcade-manifest.js-ből jönnek; a ranglistát és a játékszámokat csak olvassa (a ctx függvényein át). */
import { JATEKOK, KATEGORIAK, UJ_NAPOK } from './arcade-manifest.js?v=202612070931';

const V = new URL(import.meta.url).search, RK = 'hgws_arc_recent';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const KN = Object.fromEntries(KATEGORIAK.map(k => [k.k, k]));
const ST = { uj: 'ÚJ', frissitve: 'FRISSÍTVE', online: 'ONLINE', beta: 'BÉTA', closedbeta: 'ZÁRT BÉTA', demo: 'DEMO' };
const SPON = 'Az Arcade a ZeroSites támogatásával készül';
if (!document.querySelector('link[data-arcl]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/arcade-lista.css' + V; l.dataset.arcl = '1'; document.head.appendChild(l); }

/* kedvencek: ezen az eszközön jegyezzük meg; mindenhol legelöl állnak */
const FK = 'hgws_arc_fav';
export function favs() { try { const a = JSON.parse(localStorage.getItem(FK) || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch (_) { return []; } }
const isFav = id => favs().includes(id), favFirst = l => { const f = favs(); return l.slice().sort((a, b) => f.includes(b.id) - f.includes(a.id)); };
function toggleFav(id) { const f = favs(), n = f.includes(id) ? f.filter(x => x !== id) : [id, ...f]; try { localStorage.setItem(FK, JSON.stringify(n.slice(0, 60))); } catch (_) {} }
const zsChip = g => g.keszito === 'zerosites' ? '<span class="al-zs" title="A ZeroSites készítette">⚡ ZeroSites</span>' : '';
const favBtn = g => `<button class="al-fav${isFav(g.id) ? ' on' : ''}" data-fav="${esc(g.id)}" aria-label="Kedvenc" aria-pressed="${isFav(g.id)}">★</button>`;
const nowChip = g => `<span class="al-now" data-now="${esc(g.id)}" hidden></span>`;
const linkOf = g => g.link || '#/arcade/' + g.id;   // indítás (az Unlisted játékok is itt indulnak: a fülrendszer a #/arcade/<id> címet ismeri)
const pageOf = g => '#/arcade?j=' + encodeURIComponent(g.id);   // a játék lapja: leírás, Start, ranglista
const lbOf = (id, w) => '#/arcade?lb' + (id ? '=' + encodeURIComponent(id) : '') + (w ? '&w=1' : '');
export function recent() { try { const a = JSON.parse(localStorage.getItem(RK) || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch (_) { return []; } }
export function played(id) { try { localStorage.setItem(RK, JSON.stringify([id, ...recent().filter(x => x !== id)].slice(0, 12))); } catch (_) {} }
const isNew = g => { const d = Date.parse(g.hozzaadva); return isFinite(d) && Date.now() - d < UJ_NAPOK * 864e5; };
const cover = (g, big) => `<span class="al-cov${big ? ' al-big' : ''}" style="--c:${esc(g.szin)}">${g.kepek && g.kepek.length ? g.kepek.map((u, i) => `<img src="${esc(u)}" alt="" loading="lazy" class="${i ? '' : 'on'}">`).join('') : `<span class="al-gen"><span>${esc(g.ikon)}</span></span>`}</span>`;
function statLine(g, ctx) { if (g.ranglista) { const b = ctx.best(g.id); if (b > 0) return 'Rekord: ' + (ctx.fmt(g.id, b) ?? (ctx.num(b) + (g.egyseg ? ' ' + g.egyseg : ''))); return ST[g.statusz] || 'Még nincs rekord – légy te az első!'; } return ST[g.statusz] || 'Játszható'; }
const chips = g => `<span class="al-chips"><span class="al-kat">${esc(KN[g.kat]?.n || '')}</span>${ST[g.statusz] ? `<span class="al-st al-st-${esc(g.statusz)}">${ST[g.statusz]}</span>` : ''}${zsChip(g)}${nowChip(g)}</span>`;
// a kártya a játék lapjára visz (onnan indul a játék), nem egyből a játékba
const card = (g, ctx, cls = '') => `<a class="acd ${cls}" href="${esc(pageOf(g))}" data-g="${esc(g.id)}" style="--c:${esc(g.szin)}">${cover(g)}${favBtn(g)}${chips(g)}
  <b>${esc(g.cim)}</b><small>${esc(g.rovid)}</small><span class="al-af"><em>${esc(statLine(g, ctx))}</em></span></a>`;
const visible = ctx => JATEKOK.filter(g => !g.unl && !g.rejtett && (!g.zart || ctx.beta()));
const openable = ctx => JATEKOK.filter(g => !g.rejtett && (!g.zart || ctx.beta()));   // a játék lapja az Unlisted játékoknál is megnyílik
export const isUnl = id => JATEKOK.some(g => g.id === id && g.unl);

/* a főoldal Arcade-sora: kiemeltek, aztán a többi */
export function homeRow(ctx) { const gs = favFirst(visible(ctx).slice().sort((a, b) => (b.kiemelt || 0) - (a.kiemelt || 0)));
  return `<section class="row arcl-home"><div class="rowh"><h2><i class="ic ic-gamepad-2"></i> HGWS Arcade</h2><a href="#/arcade">Mind ›</a></div><div class="arow">${gs.map(g => `<a class="acd" href="${esc(pageOf(g))}" style="--c:${esc(g.szin)}">${cover(g)}<span class="al-chips"><span class="al-kat">${esc(KN[g.kat]?.n || '')}</span>${ST[g.statusz] ? `<span class="al-st al-st-${esc(g.statusz)}">${ST[g.statusz]}</span>` : ''}${zsChip(g)}</span><b>${isFav(g.id) ? '<i class="al-favm">★</i> ' : ''}${esc(g.cim)}</b><small>${esc(g.rovid)}</small><span class="al-af"><em>${esc(statLine(g, ctx))}</em></span></a>`).join('')}</div></section>`; }

const readQ = () => { const q = new URLSearchParams((location.hash.split('?')[1] || '')); return { kat: KN[q.get('kat')] ? q.get('kat') : '', q: q.get('q') || '', rend: ['uj', 'az', 'nepszeru'].includes(q.get('rend')) ? q.get('rend') : '', j: q.get('j') || '', lb: q.has('lb') ? q.get('lb') || '' : null, w: q.get('w') === '1' }; };
const writeQ = (s, push) => { const q = new URLSearchParams(); if (s.kat) q.set('kat', s.kat); if (s.q) q.set('q', s.q); if (s.rend) q.set('rend', s.rend); const h = '#/arcade' + (q.toString() ? '?' + q : ''); if (h !== location.hash) history[push ? 'pushState' : 'replaceState'](null, '', h); };

/* ranglista-sorok: érem, név (profil), eredmény, moderátori jelölés */
const lbRows = (l, ctx) => l.length ? l.map((r, i) => `<li class="${r.me ? 'al-me' : ''}${r.flag ? ' al-flag' : ''}"><i>${r.flag ? '–' : ['🥇', '🥈', '🥉'][i] || i + 1}</i><span data-prof="${esc(r.uid || '')}" data-pn="${esc(r.nick || '')}">${esc(r.name)}</span>${r.flag ? '<em class="al-cheat">⚠ Csalás észlelve</em>' : ''}<b>${r.wins ? '🏆×' + r.wins + ' ' : ''}${esc(r.score)}</b>${ctx.mod && ctx.mod() && r.uid ? `<button class="al-fl${r.flag ? ' on' : ''}" data-flag="${esc(r.game)}|${esc(r.uid)}|${r.flag ? 0 : 1}" title="${r.flag ? 'Jelölés levétele' : 'Ellenőrzésre vár (csalásgyanú)'}">⚑</button>` : ''}</li>`).join('') : '<li class="al-ld">Még senki – légy te az első!</li>';
const tabsH = w => `<span class="al-lbt"><button data-w="0" class="${w ? '' : 'on'}">Mindenkori</button><button data-w="1" class="${w ? 'on' : ''}">Heti</button></span>`;
/* egy játék top 10-e a saját helyeddel (ha nem vagy benne) */
function loadBoard(box, id, w, ctx) {
  const ol = box.querySelector('ol'), me = box.querySelector('.al-mine'), n = (box._n = (box._n || 0) + 1);
  ol.innerHTML = '<li class="al-ld">Betöltés…</li>'; if (me) me.hidden = true;
  Promise.resolve(ctx.top(id, w)).then(l => { if (n !== box._n || !document.contains(ol)) return; ol.innerHTML = lbRows(l || [], ctx);
    if (!me || !ctx.rank || (l || []).some(r => r.me)) return;
    ctx.rank(id, w).then(r => { if (n !== box._n || !r) return; me.innerHTML = `<i>${r.more ? r.place + '+' : r.place}.</i><span>A te helyed</span><b>${esc(r.score)}</b>`; me.hidden = false; }).catch(() => {}); })
    .catch(() => { if (n === box._n) ol.innerHTML = '<li class="al-ld">A ranglista most nem érhető el.</li>'; });
}

// unl: a külön Unlisted oldal (#/unlisted) – csak a játékok rácsa, kiemelés, szűrő és toplista nélkül
export function render(page, ctx, unl) {
  const S = unl ? { kat: '', q: '', rend: '', j: '', lb: null, w: false } : readQ(); let plays = ctx.playsNow() || {};
  document.querySelectorAll('body > .apnl').forEach(x => x.remove()); document.body.classList.remove('arcl-lock');
  if (S.j) return gamePage(page, ctx, S.j);
  if (S.lb !== null) return lbPage(page, ctx, S);
  document.title = unl ? 'Unlisted · HGWS' : 'Arcade · HGWS';
  const all = () => unl ? JATEKOK.filter(g => g.unl && !g.rejtett) : visible(ctx), feat = unl ? [] : all().filter(g => g.kiemelt).sort((a, b) => b.kiemelt - a.kiemelt), hero = feat[0], side = feat.slice(1, 4);
  page.innerHTML = `<div class="arclw"><div class="arcl">
    ${unl ? '<header class="al-ah al-unl"><h1><i class="ic ic-hourglass"></i> Unlisted</h1><p>Játékok, amikkel nem foglalkozunk</p></header>' : `<header class="al-ah"><h1><i class="ic ic-gamepad-2"></i> HGWS Arcade</h1><a class="al-lbgo" href="${lbOf('')}">🏆 Ranglista</a><span class="al-spon">${SPON}</span></header>`}
    ${hero ? `<section class="ahero"><a class="al-hbig" href="${esc(pageOf(hero))}" data-g="${esc(hero.id)}" style="--c:${esc(hero.szin)}">${cover(hero, 1)}<div class="al-hb">${chips(hero)}<h2>${esc(hero.cim)}</h2><p>${esc(hero.hosszu)}</p><span class="al-hbtn"><span class="al-pl al-big">Megnézem ▸</span><em>${esc(statLine(hero, ctx))}</em></span></div></a>
      <div class="al-hside">${side.map(g => card(g, ctx, 'al-mini')).join('')}</div></section>` : ''}
    ${unl ? '' : `<div class="fbar"><div class="fchips"><button data-k="">Összes</button>${KATEGORIAK.filter(k => all().some(g => g.kat === k.k)).map(k => `<button data-k="${k.k}">${esc(k.n)}</button>`).join('')}</div>
      <input type="search" class="fq" placeholder="Keresés cím vagy címke szerint" value="${esc(S.q)}" autocomplete="off"><select class="fs"><option value="">Újak elöl</option><option value="az">A–Z</option><option value="nepszeru">Legtöbbet játszott</option></select></div>`}
    <div class="abody"></div>${unl ? '' : `<section class="row al-also"><div class="rowh"><h2>🏆 Ranglista</h2>${tabsH(false)}<a class="al-more" href="${lbOf('')}">Mind ›</a></div>
      <div class="al-lbch">${lbGames(ctx).map(g => `<button data-lg="${esc(g.id)}"><i>${esc(g.ikon)}</i>${esc(g.cim)}</button>`).join('')}</div>
      <div class="al-box al-lbc"><div class="al-bh"><h3></h3><a class="al-pl al-gol" href="#">Megnézem ▸</a></div><ol></ol><p class="al-mine al-me" hidden></p></div></section>
      <section class="row al-lb"><div class="rowh"><h2>Minden játék</h2>${tabsH(false)}</div><div class="al-lbg"><p class="al-none">Betöltés…</p></div></section><footer class="afoot">${SPON}</footer>`}</div></div>`; const root = page.firstElementChild;
  const body = page.querySelector('.abody'), sel = page.querySelector('.fs'); if (sel) sel.value = S.rend === 'uj' ? '' : S.rend;
  const sorted = l => { const r = S.rend; return l.slice().sort(r === 'az' ? (a, b) => a.cim.localeCompare(b.cim, 'hu') : r === 'nepszeru' ? (a, b) => (plays[b.id] || 0) - (plays[a.id] || 0) : (a, b) => String(b.hozzaadva).localeCompare(String(a.hozzaadva)) || (b.kiemelt || 0) - (a.kiemelt || 0)); };
  const rowH = (t, l, keep) => l.length ? `<section class="row"><div class="rowh"><h2>${esc(t)}</h2></div><div class="arow">${(keep ? l : favFirst(l)).map(g => card(g, ctx)).join('')}</div></section>` : '';
  const gridH = (t, l) => `<section class="row"><div class="rowh"><h2>${esc(t)}</h2><span class="al-cnt">${l.length} játék</span></div>${l.length ? `<div class="agridx">${l.map(g => card(g, ctx)).join('')}</div>` : '<p class="al-none">Nincs a szűrésnek megfelelő játék.</p>'}</section>`;
  function draw() { page.querySelectorAll('.fchips button').forEach(b => b.classList.toggle('on', b.dataset.k === S.kat)); const gs = all();
    const szur = !!(S.kat || S.q || S.rend); page.querySelector('.ahero')?.toggleAttribute('hidden', szur);
    if (unl) { body.innerHTML = gridH('Minden játék', favFirst(sorted(gs))); showNow(); return; }
    const q = fold(S.q), l = favFirst(sorted(gs.filter(g => (!S.kat || g.kat === S.kat) && (!q || fold(g.cim).includes(q) || (g.cimkek || []).some(c => fold(c).includes(q)) || fold(KN[g.kat]?.n).includes(q)))));
    if (szur) { body.innerHTML = gridH(S.kat ? KN[S.kat].t : S.q ? 'Találatok' : 'Minden játék', l); showNow(); return; }
    const rec = recent().map(id => gs.find(g => g.id === id)).filter(Boolean), nw = gs.filter(isNew).sort((a, b) => String(b.hozzaadva).localeCompare(String(a.hozzaadva))).slice(0, 10), fv = favs().map(id => gs.find(g => g.id === id)).filter(Boolean);
    body.innerHTML = rowH('★ Kedvencek', fv) + rowH('Legutóbb játszott', rec, 1) + rowH('Újdonságok', nw) + KATEGORIAK.map(k => rowH(k.t, gs.filter(g => g.kat === k.k))).join(''); showNow(); }
  // éppen játszók: a főoldal adja (percenként frissítjük, amíg a lista látszik)
  let act = {}; function showNow() { document.querySelectorAll('[data-now]').forEach(e => { const n = act[e.dataset.now] || 0, w = n && ctx.who ? ctx.who(e.dataset.now) : []; e.hidden = !n; e.textContent = n ? '● ' + n + ' játszik' : ''; if (w.length) e.title = w.join(', '); else e.removeAttribute('title'); }); }
  const loadNow = () => { if (!ctx.active) return; ctx.active().then(a => { act = a || {}; showNow(); }).catch(() => {}); }; const nowT = setInterval(() => { if (!document.contains(root)) return clearInterval(nowT); if (!document.hidden) loadNow(); }, 120e3);
  draw(); loadNow();
  // alsó ranglista: egyszerre egy játék top 10-e; alapból a legutóbb játszott ranglistás játék
  // a régi ranglista-fal az alsó választó alatt: minden játék top 10-e egyszerre
  const fal = root.querySelector('.al-lb');
  if (fal) { let fw = false, fn = 0; const g = fal.querySelector('.al-lbg');
    const tolt = () => { const n = ++fn; g.innerHTML = '<p class="al-none">Betöltés…</p>';
      Promise.resolve(ctx.boards(fw)).then(bs => { if (n !== fn || !document.contains(g)) return;
        g.innerHTML = bs.map(b => `<div class="al-lbc"><h4><a href="${lbOf(b.id, fw)}">${esc(b.icon || '')} ${esc(b.name)}</a></h4><ol>${lbRows(b.rows, ctx)}</ol></div>`).join(''); })
        .catch(() => { if (n === fn) g.innerHTML = '<p class="al-none">A ranglista most nem érhető el.</p>'; }); };
    tolt(); fal.addEventListener('click', e => { if (lbClick(e, ctx, tolt)) return; const lt = e.target.closest('.al-lbt button');
      if (lt) { fw = lt.dataset.w === '1'; fal.querySelectorAll('.al-lbt button').forEach(x => x.classList.toggle('on', x === lt)); tolt(); } }); }
  const als = root.querySelector('.al-also'), lgs = lbGames(ctx); let ag = lgs.find(g => recent().includes(g.id)) || lgs[0], aw = false;
  for (const id of recent()) { const x = lgs.find(g => g.id === id); if (x) { ag = x; break; } }
  const alsoSet = () => { if (!als || !ag) return; const box = als.querySelector('.al-lbc'); als.querySelectorAll('[data-lg]').forEach(b => b.classList.toggle('on', b.dataset.lg === ag.id));
    box.querySelector('h3').textContent = ag.ikon + ' ' + ag.cim; box.querySelector('.al-gol').href = pageOf(ag); als.querySelector('.al-more').href = lbOf(ag.id, aw); loadBoard(box, ag.id, aw, ctx); };
  if (als && !ag) als.remove(); else if (als) { alsoSet(); const on = als.querySelector('[data-lg].on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 40;
    als.addEventListener('click', e => { if (lbClick(e, ctx, alsoSet)) return; const b = e.target.closest('[data-lg]'); if (b) { ag = lgs.find(g => g.id === b.dataset.lg) || ag; alsoSet(); return; }
      const lt = e.target.closest('.al-lbt button'); if (lt) { aw = lt.dataset.w === '1'; als.querySelectorAll('.al-lbt button').forEach(x => x.classList.toggle('on', x === lt)); alsoSet(); } }); }
  ctx.plays().then(p => { if (!document.contains(root)) return; plays = p || plays; if (S.rend === 'nepszeru') draw(); }).catch(() => {});
  root.addEventListener('click', e => { if (favClick(e, draw)) return;
    const ch = e.target.closest('.fchips button'); if (ch) { S.kat = ch.dataset.k; writeQ(S, true); draw(); } });
  page.querySelector('.fq')?.addEventListener('input', e => { S.q = e.target.value.trim(); writeQ(S, false); draw(); });
  sel?.addEventListener('change', () => { S.rend = sel.value; writeQ(S, true); draw(); });
}

/* kedvenc-csillag a kártyán: ne nyissa meg a kártya linkjét */
function favClick(e, ujra) { const fb = e.target.closest('[data-fav]'); if (!fb) return false; e.preventDefault(); e.stopPropagation(); toggleFav(fb.dataset.fav); const on = isFav(fb.dataset.fav);
  document.querySelectorAll(`[data-fav="${fb.dataset.fav}"]`).forEach(x => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); if (ujra) { const y = scrollY; ujra(); scrollTo(0, y); } return true; }
/* ranglista-név (profil) és moderátori jelölés */
function lbClick(e, ctx, ujra) { const f = e.target.closest('[data-flag]'); if (f) { e.preventDefault(); const [gm, uid, on] = f.dataset.flag.split('|'); f.disabled = true; Promise.resolve(ctx.flag(gm, uid, on === '1')).then(ujra, ujra); return true; }
  const pr = e.target.closest('[data-prof]'); if (pr && pr.dataset.prof) { ctx.profile(pr.dataset.prof, pr.dataset.pn); return true; } return false; }

/* a játék lapja: borító, leírás, Start, irányítás, ranglista (mindenkori / heti, a saját helyeddel) */
function gamePage(page, ctx, id) {
  const g = openable(ctx).find(x => x.id === id);
  if (!g) { page.innerHTML = `<div class="arclw"><div class="arcl al-gp"><a class="al-back" href="#/arcade">‹ Arcade</a><p class="al-none">Ez a játék most nem érhető el.</p></div></div>`; return; }
  document.title = g.cim + ' · Arcade · HGWS'; let w = false;
  page.innerHTML = `<div class="arclw"><div class="arcl al-gp" style="--c:${esc(g.szin)}"><a class="al-back" href="${g.unl ? '#/unlisted' : '#/arcade'}">‹ ${g.unl ? 'Unlisted' : 'Arcade'}</a>
    <section class="al-gph">${cover(g, 1)}<div class="al-gpi">${chips(g)}<h1>${esc(g.cim)} ${favBtn(g)}</h1><p class="al-who" data-who="${esc(g.id)}" hidden></p><p class="al-gpd">${esc(g.hosszu || g.rovid)}</p>
      ${g.forras ? `<p class="al-src">Ez alapján készült: <a href="${esc(g.forras.url)}" target="_blank" rel="noopener">${esc(g.forras.cim)}</a></p>` : ''}
      <span class="al-hbtn"><a class="al-pl al-big al-start" href="${esc(linkOf(g))}">▶ Start</a><em>${esc(statLine(g, ctx))}</em></span></div></section>
    <div class="al-gpc">${(g.iranyitas || []).length ? `<div class="al-box"><h3>Irányítás</h3><ul>${g.iranyitas.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${g.ranglista ? `<div class="al-box al-lbc"><div class="al-bh"><h3>🏆 Ranglista</h3>${tabsH(false)}</div><ol></ol><p class="al-mine al-me" hidden></p><a class="al-more" href="${lbOf(g.id)}">Az összes játék ranglistája ›</a></div>` : ''}</div>
    <footer class="afoot">${SPON}</footer></div></div>`;
  const root = page.firstElementChild, box = root.querySelector('.al-lbc'), load = () => box && loadBoard(box, g.id, w, ctx); load();
  const who = () => { const e = root.querySelector('[data-who]'), l = ctx.who ? ctx.who(g.id) : []; e.hidden = !l.length; e.textContent = l.length ? 'Most játszik: ' + l.join(', ') : ''; };
  if (ctx.active) ctx.active().then(a => { const e = root.querySelector('[data-now]'); const n = (a || {})[g.id] || 0; if (e) { e.hidden = !n; e.textContent = n ? '● ' + n + ' játszik' : ''; } who(); }).catch(() => {});
  root.addEventListener('click', e => { if (favClick(e)) return; if (lbClick(e, ctx, load)) return; const lt = e.target.closest('.al-lbt button'); if (lt) { w = lt.dataset.w === '1'; root.querySelectorAll('.al-lbt button').forEach(b => b.classList.toggle('on', b === lt)); root.querySelector('.al-more').href = lbOf(g.id, w); load(); } });
}

/* ranglista-lap: bal oldalt a játékok, jobbra a kiválasztott top 10-e; telefonon legördülő választó */
const lbGames = ctx => visible(ctx).filter(g => g.ranglista).sort((a, b) => a.cim.localeCompare(b.cim, 'hu'));
function lbPage(page, ctx, S) {
  const gs = lbGames(ctx); let g = gs.find(x => x.id === S.lb) || gs[0], w = S.w;
  document.title = 'Ranglista · Arcade · HGWS';
  page.innerHTML = `<div class="arclw"><div class="arcl al-lbp"><a class="al-back" href="#/arcade">‹ Arcade</a><header class="al-ah"><h1>🏆 Ranglista</h1>${tabsH(w)}</header>
    <div class="al-lbw"><nav class="al-lbn">${gs.map(x => `<button data-lg="${esc(x.id)}" style="--c:${esc(x.szin)}"><i>${esc(x.ikon)}</i><span>${esc(x.cim)}</span></button>`).join('')}</nav>
      <select class="al-lbs" aria-label="Játék">${gs.map(x => `<option value="${esc(x.id)}">${esc(x.ikon)} ${esc(x.cim)}</option>`).join('')}</select>
      <div class="al-box al-lbc"><div class="al-bh"><h3></h3><a class="al-pl al-gol" href="#">Megnézem ▸</a></div><p class="al-wk"></p><ol></ol><p class="al-mine al-me" hidden></p></div></div></div></div>`;
  const root = page.firstElementChild, box = root.querySelector('.al-lbc'), sel = root.querySelector('.al-lbs');
  const set = () => { history.replaceState(null, '', lbOf(g.id, w)); root.querySelectorAll('[data-lg]').forEach(b => b.classList.toggle('on', b.dataset.lg === g.id)); sel.value = g.id;
    box.querySelector('h3').textContent = g.ikon + ' ' + g.cim; box.querySelector('.al-gol').href = pageOf(g); box.querySelector('.al-wk').textContent = w ? 'Ezen a héten' : 'Minden idők legjobbjai'; loadBoard(box, g.id, w, ctx); };
  if (!g) { box.innerHTML = '<p class="al-none">Nincs ranglistás játék.</p>'; return; }
  set(); root.querySelector('.al-lbn [data-lg].on')?.scrollIntoView({ block: 'nearest' });
  root.addEventListener('click', e => { if (lbClick(e, ctx, () => loadBoard(box, g.id, w, ctx))) return; const b = e.target.closest('[data-lg]'); if (b) { g = gs.find(x => x.id === b.dataset.lg) || g; set(); if (matchMedia('(max-width:860px)').matches) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const lt = e.target.closest('.al-lbt button'); if (lt) { w = lt.dataset.w === '1'; root.querySelectorAll('.al-lbt button').forEach(x => x.classList.toggle('on', x === lt)); set(); } });
  sel.addEventListener('change', () => { g = gs.find(x => x.id === sel.value) || g; set(); });
}
// több borítókép: 4 másodpercenként váltakoznak
setInterval(() => { if (document.hidden) return; document.querySelectorAll('.al-cov').forEach(c => { const im = c.querySelectorAll('img'); if (im.length < 2) return; const i = [...im].findIndex(x => x.classList.contains('on')); im[i < 0 ? 0 : i].classList.remove('on'); im[(i + 1) % im.length].classList.add('on'); }); }, 4000);

