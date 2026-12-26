/* Menük: főmenü, új játék (Babettó vagy Rigó-13), cég / garázs, fuvarpiac, ranglista, beállítások, irányítás, készítők, titkos dev menü.
   Felugró böngészőablak helyett minden megerősítés a játékon belül jelenik meg. */
import { KIOSZTAS_NEV, ALAP_KIOSZTAS } from './iranyitas.js?v=202612261741';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ft = n => Math.round(n).toLocaleString('hu-HU') + ' Ft';
import { celIkon } from './gazdasag.js?v=202612261741';
const STAT = { babetto: [40, 1, .55, 2.0, .3], rigo: [38, 2, .62, 2.2, .35] };   // mopedek: végsebesség, kapacitás, kezelhetőség, fogyasztás, terepjárás
const lit = n => Math.round(n).toLocaleString('hu-HU') + ' l', kapT = J => J.tartaly ? lit(J.tartaly) + ' víz' : J.ballon + ' ballon';
export function createUI(app) {
  let backTo = null; const sh = $('#sheet');
  function hideAll() { sh.hidden = true; $('#menu').hidden = true; if (app.state === 'sheet') app.state = 'menu'; }
  function sheet(title, html, back, extra = '') { $('#menu').hidden = true; sh.hidden = false; $('#shT').innerHTML = title; $('#shX').innerHTML = extra; $('#shB').innerHTML = html; backTo = back || menu; if (app.state === 'menu') app.state = 'sheet'; $('#shB').scrollTop = 0; return $('#shB'); }
  $('#shBack').onclick = () => { app.audio.fx.click(); (backTo || menu)(); };
  function menu() { sh.hidden = true; $('#menu').hidden = false; app.state = 'menu'; const s = app.save;
    $('#mStat').innerHTML = s.kezdes ? `<span>💰 <b>${ft(app.penz())}</b></span><span>📦 <b>${s.fuvarok}</b> fuvar</span><span>⭐ <b>${s.hirnev}</b> hírnév</span><span>🚗 <b>${s.flotta.length}</b> jármű</span>` : '<span>Még nincs mentett cég.</span>';
    const c = $('[data-go="folytat"]'); c.disabled = !s.kezdes; $('#mCont').textContent = s.kezdes ? (app.JARMU[s.aktiv]?.nev || '') : ''; }
  $('#menu').addEventListener('click', e => { const g = e.target.closest('[data-go]')?.dataset.go; if (!g) return; app.audio.init(); app.audio.fx.click();
    if (g === 'folytat') app.start(); else if (g === 'uj') uj(); else if (g === 'ceg') ceg(); else if (g === 'piac') piac(); else if (g === 'dolg') dolgozok(); else if (g === 'terkep') app.mapOpen(); else if (g === 'rang') rang(); else if (g === 'beall') beall(); else if (g === 'iranyit') iranyit(); else if (g === 'keszitok') keszitok();
    else if (g === 'vissza') { let top = null; try { top = window.top.document.querySelector('.arcframe') ? window.top : null; } catch (_) {}
      if (window.top !== window && top) { try { parent.postMessage({ hgws: 'close' }, location.origin); } catch (_) {} parent.document?.querySelector?.('#extX')?.click(); setTimeout(() => { try { if (top.location.hash !== '#/arcade') top.location.hash = '#/arcade'; } catch (_) {} }, 150); }
      else { try { window.top.location.href = new URL('../../#/arcade', location.href).href; } catch (_) { location.href = '../../#/arcade'; } } } });
  const bars = id => { const J = app.JARMU[id], b = (l, v) => `<span>${l}</span><div><i style="width:${Math.round(Math.max(.04, Math.min(1, v)) * 100)}%"></i></div>`;
    if (STAT[id]) { const [s, k, h, f, t] = STAT[id]; return `<div class="bars">${b('Sebesség', s / 160)}${b('Kapacitás', k / 40)}${b('Kezelhetőség', h)}${b('Takarékosság', 1 - f / 40)}${b('Terepjárás', t)}</div>`; }
    const liter = J.tartaly || J.ballon * 20, ero = J.motor ? (J.motor.gorbe.reduce((a, p) => Math.max(a, p[1] * p[0]), 0) / 9549) / ((J.tomeg + liter * .6 + (J.potkocsi?.tomeg || 0)) / 1000) : 10;
    return `<div class="bars">${b('Végsebesség', J.vmax * 3.6 / 180)}${b('Erő', ero / 90)}${b('Kapacitás', Math.log10(Math.max(10, liter)) / 4.5)}${b('Kezelhetőség', (J.kormany?.seb || 1.6) / 2.4 * (J.fek?.abs ? 1 : .85) - (J.potkocsi ? .25 : 0))}${b('Takarékosság', 1 - Math.log10(J.fogy + 1) / 2.4)}${b('Terepjárás', J.terep ? .9 : J.kat === 'teher' ? .45 : .3)}</div>`; };
  /* új játék: kezdő moped választása */
  function uj(confirmed) { const s = app.save;
    if (s.kezdes && !confirmed) { const b = sheet('Új játék', `<p>A meglévő céged (${ft(s.penz)}, ${s.fuvarok} fuvar) elvész. Biztosan újrakezded?</p><div style="display:flex;gap:8px"><button class="btn pri" id="ujOk">Igen, újrakezdem</button><button class="btn" id="ujNo">Mégse</button></div>`); b.querySelector('#ujOk').onclick = () => uj(true); b.querySelector('#ujNo').onclick = menu; return; }
    const b = sheet('Válassz kezdő járművet', `<p class="mut">Egyetlen ballon vízzel indul a HGWS flottája. Később minden jármű megmarad a garázsban.</p><div class="grid">${['babetto', 'rigo'].map(id => { const J = app.JARMU[id];
      return `<div class="card" data-id="${id}"><h3>${J.nev}</h3><div class="meta">${J.tipus} · ${J.ballon} ballon · ${Math.round(J.vmax * 3.6)} km/h</div><div class="meta">${esc(J.leiras)}</div>${bars(id)}<button class="btn pri" data-s="${id}">Ezzel kezdek</button></div>`; }).join('')}</div>`);
    b.querySelectorAll('[data-id]').forEach(c => c.onmouseenter = () => app.preview(c.dataset.id));
    b.querySelectorAll('[data-s]').forEach(x => x.onclick = () => app.newGame(x.dataset.s)); }
  /* cég: garázs (járművek kategóriánként), fejlesztések, engedélyek */
  let cegFul = 'garazs', katFul = 'szemely', kivalasztott = null, uzenet = '';
  const hiba = r => { uzenet = r === true ? '' : r; return r === true; };
  function ceg(back) { const s = app.save, inGame = !!back, F = app.FEJLESZTESEK, E = app.ENGEDELYEK;
    const fej = `<div class="stat"><span>💰 <b>${ft(app.penz())}</b></span><span>⭐ hírnév <b>${s.hirnev}</b></span><span>📦 <b>${s.fuvarok}</b> fuvar</span><span>🚗 <b>${s.flotta.length} / ${app.garazsHely()}</b> hely</span><span>🧾 vagyon <b>${ft(app.vagyon(s))}</b></span></div>
      <div class="tabs">${[['garazs', '🚚 Garázs'], ['fejl', '🏗️ Fejlesztések'], ['eng', '📜 Engedélyek']].map(([k, n]) => `<button class="btn sm ${cegFul === k ? 'on' : ''}" data-ful="${k}">${n}</button>`).join('')}</div>${uzenet ? `<p class="msgB">${esc(uzenet)}</p>` : ''}`;
    let html = '';
    if (cegFul === 'garazs') { if (!app.JARMUVEK.some(J => J.kat === katFul)) katFul = 'szemely';
      const lat = J => J.kat !== 'titkos' || app.owns(J.id) || app.feltetel(J.id).ok || app.DEV.on;
      html += `<div class="tabs">${app.KATEGORIAK.map(([k, n]) => { const L = app.JARMUVEK.filter(J => J.kat === k), db = L.filter(J => app.owns(J.id)).length; return `<button class="btn sm ${katFul === k ? 'on' : ''}" data-kat="${k}">${n} <small>${db}/${L.length}</small></button>`; }).join('')}</div>`;
      const L = app.JARMUVEK.filter(J => J.kat === katFul); if (!kivalasztott || app.JARMU[kivalasztott]?.kat !== katFul) kivalasztott = (L.find(J => s.aktiv === J.id) || L.find(J => app.owns(J.id)) || L[0])?.id;
      const K = app.JARMU[kivalasztott];
      if (K) { const own = app.owns(K.id), act = s.aktiv === K.id, f = app.feltetel(K.id), titok = !lat(K), ser = own ? app.serules(K.id) : 0, ml = app.szint('muhely');
        html += `<div class="card on det"><h3>${titok ? '???' : esc(K.nev)} <small class="mut">${titok ? '' : esc(K.tipus)} · ${K.ag === 'modern' ? 'modern' : 'retró'}</small></h3>
          <div class="meta">${titok ? 'Titkos jármű. Keresd Miskolc környékén a hét Arany Locsolófejet – messziről aranyló fényoszlop jelzi őket.' : esc(K.leiras)}</div>
          ${titok ? `<div class="meta y">${s.arany?.length || 0} / 7 Arany Locsolófej</div>` : `<div class="meta">${kapT(K)} · ${Math.round(K.vmax * 3.6)} km/h · ${K.tomeg?.toLocaleString('hu-HU') || '–'} kg · ${K.uzem === 'villany' ? 'elektromos' : K.uzem === 'diesel' ? 'dízel' : K.uzem === 'keverek' ? 'kétütemű' : 'benzin'}${K.motor ? ' · ' + (K.motor.hajt === 'ossz' ? 'összkerék' : K.motor.hajt === 'elso' ? 'elsőkerék' : 'hátsókerék') : ''}${K.potkocsi ? ' · ' + (K.potkocsi.tip === 'lajt' ? 'lajttal' : 'tartálypótkocsival') : ''}${K.keteltu ? ' · kétéltű' : ''}${K.vizagyu ? ' · vízágyú' : ''} · ${E[K.engedely]?.nev.split(' – ')[0] || 'B'} kat.</div>${bars(K.id)}`}
          ${own && !titok ? `<div class="sw">${K.szinek.map((c, i) => `<button title="${esc(c[0])}" data-c="${i}" class="${(s.szin[K.id] ?? Math.max(0, K.szinek.findIndex(x => x[0] === 'HGWS'))) === i ? 'on' : ''}" style="background:#${c[1].toString(16).padStart(6, '0')}"></button>`).join('')}</div>
            <div class="meta">${app.DG.peldany(s, K.id)} db a flottában${app.DG.foglalt(s, K.id) ? ' · ' + app.DG.foglalt(s, K.id) + ' sofőrnél' : ''}${ser > .01 ? ` · <span class="r">sérülés ${Math.round(ser * 100)} %</span>` : ' · ép'}</div>` : ''}
          <div class="act">${act ? '<button class="btn" disabled>Ezt használod</button>' : own ? `<button class="btn pri" data-v="${K.id}">Kiválaszt</button>` : f.ok || app.DEV.on ? `<button class="btn pri" data-b="${K.id}" ${app.penz() < K.ar ? 'disabled' : ''}>${K.ar ? 'Megvesz · ' + ft(K.ar) : 'Elviszem'}</button>` : `<button class="btn" disabled>🔒 ${esc(f.miert)}</button>`}
            ${own && K.kat !== 'titkos' ? `<button class="btn sm" data-m="${K.id}" ${app.penz() < (K.ar || 8000) ? 'disabled' : ''}>Még egy a sofőröknek · ${ft(K.ar || 8000)}</button><button class="btn sm" data-el="${K.id}">Eladás · ${ft((K.ar || 0) * .6 * (1 - ser * .5))}</button>` : ''}</div>
          ${own && K.fiz !== 'moped' ? `<h4>🔧 Műhely</h4><div class="act"><button class="btn sm" data-jav="${K.id}" ${ml < 1 || ser < .01 ? 'disabled' : ''}>${ml < 1 ? 'Javítás – műhely kell' : ser < .01 ? 'Ép a jármű' : 'Javítás · ' + ft(app.javitasAr(K.id))}</button>
            ${Object.entries(app.TUNING).map(([k, T]) => { const lv = app.tuningSzint(K.id, k); return `<button class="btn sm" data-tu="${k}" ${ml < 2 || lv >= T.szintek ? 'disabled' : ''}>${T.nev} ${'●'.repeat(lv)}${'○'.repeat(T.szintek - lv)}${ml < 2 ? '' : lv >= T.szintek ? '' : ' · ' + ft(app.tuningAr(K.id, k))}</button>`; }).join('')}</div>${ml < 2 ? '<div class="meta">Tuning a szervizcsarnokban (Műhely 2. szint).</div>' : ''}` : ''}</div>`; }
      html += `<div class="grid kis">${L.map(J => { const own = app.owns(J.id), f = app.feltetel(J.id), titok = !lat(J); return `<div class="card ${kivalasztott === J.id ? 'sel' : ''} ${s.aktiv === J.id ? 'on' : ''} ${own ? '' : 'lock'}" data-id="${J.id}"><h3>${titok ? '???' : esc(J.nev)}</h3>
        <div class="meta">${titok ? 'titkos' : kapT(J) + ' · ' + Math.round(J.vmax * 3.6) + ' km/h'}</div><div class="meta ${own ? 'g' : f.ok ? 'y' : ''}">${own ? (s.aktiv === J.id ? '✔ használatban' : '✔ a flottában') : f.ok ? ft(J.ar) : '🔒 ' + esc(f.miert)}</div></div>`; }).join('')}</div>`; }
    else if (cegFul === 'fejl') html += `<div class="grid">${Object.entries(F).map(([k, X]) => { const lv = app.szint(k), kov = X.szintek[lv + 1];
      return `<div class="card"><h3>${X.ikon} ${X.nev} <small class="mut">${lv + 1}. szint / ${X.szintek.length}</small></h3><div class="meta">${esc(X.leiras)}</div><div class="meta g">Most: ${esc(X.szintek[lv][1])}${X.szintek[lv][2] ? ' – ' + esc(X.szintek[lv][2]) : ''}</div>
        ${kov ? `<div class="meta y">Következő: ${esc(kov[1])} – ${esc(kov[2])}</div><button class="btn pri" data-fe="${k}" ${app.penz() < kov[0] ? 'disabled' : ''}>Fejlesztés · ${ft(kov[0])}</button>` : '<button class="btn" disabled>Kész – legmagasabb szint</button>'}</div>`; }).join('')}</div>`;
    else html += `<div class="grid">${Object.entries(E).map(([k, X]) => { const f = app.engFelt(k); return `<div class="card ${f.megvan ? 'on' : ''}"><h3>📜 ${esc(X.nev)}</h3>
        ${f.megvan ? '<div class="meta g">✔ Megvan</div>' : f.ok ? `<button class="btn pri" data-en="${k}" ${app.penz() < X.ar ? 'disabled' : ''}>Vizsga és engedély · ${ft(X.ar)}</button>` : `<button class="btn" disabled>🔒 ${esc(f.miert)}</button>`}</div>`; }).join('')}</div>`;
    const b = sheet('Cég', fej + html, back); uzenet = '';
    $('#shX').innerHTML = '<button class="btn sm" id="toDolg">👷 Alkalmazottak</button>'; $('#toDolg').onclick = () => dolgozok(back);
    const ujra = () => ceg(back), siker = r => { if (hiba(r)) app.audio.fx.coin(); ujra(); };
    b.querySelectorAll('[data-ful]').forEach(x => x.onclick = () => { cegFul = x.dataset.ful; ujra(); });
    b.querySelectorAll('[data-kat]').forEach(x => x.onclick = () => { katFul = x.dataset.kat; kivalasztott = null; ujra(); });
    b.querySelectorAll('[data-id]').forEach(c => { c.onclick = () => { kivalasztott = c.dataset.id; if (!inGame) app.preview(c.dataset.id); ujra(); }; });
    if (!inGame && kivalasztott && cegFul === 'garazs') app.preview(kivalasztott);
    b.querySelectorAll('[data-b]').forEach(x => x.onclick = e => { e.stopPropagation(); siker(app.vesz(x.dataset.b)); });
    b.querySelectorAll('[data-v]').forEach(x => x.onclick = e => { e.stopPropagation(); const r = app.valaszt(x.dataset.v); hiba(r === false ? 'Ezt a járművet nem választhatod most.' : r); ujra(); });
    b.querySelectorAll('[data-m]').forEach(x => x.onclick = e => { e.stopPropagation(); siker(app.veszMeg(x.dataset.m)); });
    b.querySelectorAll('[data-el]').forEach(x => x.onclick = e => { e.stopPropagation(); if (x.dataset.biztos) siker(app.elad(x.dataset.el)); else { x.dataset.biztos = 1; x.textContent = 'Biztosan eladod?'; } });
    b.querySelectorAll('[data-jav]').forEach(x => x.onclick = () => siker(app.javit(x.dataset.jav)));
    b.querySelectorAll('[data-tu]').forEach(x => x.onclick = () => siker(app.tuning(kivalasztott, x.dataset.tu)));
    b.querySelectorAll('[data-fe]').forEach(x => x.onclick = () => siker(app.fejleszt(x.dataset.fe)));
    b.querySelectorAll('[data-en]').forEach(x => x.onclick = () => siker(app.engedely(x.dataset.en)));
    b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { app.szin(kivalasztott, +x.dataset.c); ujra(); }); }
  /* alkalmazottak */
  let dolgTimer = 0, bizt = null;
  function dolgozok(back) { const s = app.save, DG = app.DG; s.dolgozok ||= []; clearInterval(dolgTimer); const owned = app.JARMUVEK.filter(J => app.owns(J.id));
    const stars = n => '<span class="y">' + '★'.repeat(n) + '</span><span style="opacity:.35">' + '★'.repeat(5 - n) + '</span>';
    const b = sheet('Alkalmazottak', `<div class="stat"><span>💰 <b>${ft(app.penz())}</b></span><span>👷 <b>${s.dolgozok.length} / ${app.maxSofor()}</b> sofőr</span><span>📦 <b>${s.dolgFuvar || 0}</b> sofőrfuvar</span></div>
      <div class="grid">${s.dolgozok.map(e => `<div class="card" data-d="${e.id}"><h3>${esc(e.nev)}</h3><div class="meta">${stars(e.szint)} · jutalék ${Math.round(e.jutalek * 100)}%</div>
        <div class="meta">${e.fuvarok} fuvar · ${ft(e.bevetel)} a cégnek</div><div class="meta y" data-st="${e.id}">${esc(DG.allapot(e))}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${owned.map(J => `<button class="btn sm ${e.jarmu === J.id ? 'on' : ''}" data-jr="${J.id}" ${e.jarmu === J.id || DG.szabad(s, J.id, e) ? '' : 'disabled'}>${esc(J.nev)}</button>`).join('')}</div>
        <button class="btn sm" data-el="${e.id}">${bizt === e.id ? 'Biztosan elbocsátod?' : 'Elbocsátás'}</button></div>`).join('') || '<p class="mut">Még nincs sofőröd.</p>'}</div>
      <h3 style="margin:16px 0 8px;font:800 16px Inter">Jelentkezők</h3>
      <div class="grid">${DG.jeloltek(s).map(j => `<div class="card"><h3>${esc(j.nev)}</h3><div class="meta">${stars(j.szint)} · jutalék ${Math.round(j.jutalek * 100)}%</div>
        <button class="btn pri" data-f="${j.id}" ${s.dolgozok.length >= app.maxSofor() || app.penz() < j.felvetel || !s.kezdes ? 'disabled' : ''}>Felvétel · ${ft(j.felvetel)}</button></div>`).join('')}</div>`, back);
    b.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { if (app.felvesz(x.dataset.f)) { app.audio.fx.coin(); dolgozok(back); } });
    b.querySelectorAll('[data-el]').forEach(x => x.onclick = () => { const id = x.dataset.el; if (bizt === id) { bizt = null; app.elbocsat(id); } else bizt = id; dolgozok(back); });
    b.querySelectorAll('[data-jr]').forEach(x => x.onclick = () => { const id = x.closest('[data-d]').dataset.d; if (app.beoszt(id, x.dataset.jr)) dolgozok(back); });
    dolgTimer = setInterval(() => { if (sh.hidden || $('#shT').textContent !== 'Alkalmazottak') return clearInterval(dolgTimer); for (const e of s.dolgozok) { const el = b.querySelector(`[data-st="${e.id}"]`); if (el) el.textContent = DG.allapot(e); } }, 1000); }
  /* fuvarpiac */
  function piac(sel) { const s = app.save, back = app.state === 'pause' || app.state === 'drive' ? () => { hideAll(); $('#pause').hidden = false; } : menu; const list = app.piac(), J0 = app.JARMU[s.aktiv || 'babetto'], cap = app.kapacitas(J0), egys = j => j.tip === 'tartaly' ? lit(j.n) : j.n + ' ballon';
    const cur = s.munka ? `<div class="card on"><h3>Folyamatban: ${esc(s.munka.nev)}</h3><div class="meta">${egys(s.munka)} · ${s.munka.km} km · ${ft(s.munka.dij)}</div><button class="btn" id="cancel">Fuvar lemondása (−3 hírnév)</button></div><br>` : '';
    const b = sheet('Fuvarpiac', `<p class="mut">${esc(J0.nev)} · ${cap.tip === 'tartaly' ? 'tartályos fuvarok (' + lit(cap.n) + ')' : 'ballonos fuvarok (' + cap.n + ' ballon)'}${cap.tip === 'tartaly' && !app.szint('tartaly') ? ' – <b class="r">tartálytöltő nélkül nem vállalható (Cég → Fejlesztések)</b>' : ''}</p>` + cur + `<div class="grid">${list.map(j => `<div class="card ${sel === j.id ? 'on' : ''}"><h3>${celIkon(j.t)} ${esc(j.nev)}</h3><div class="meta">${egys(j)} · kb. ${j.km} km · határidő ${Math.round(j.hatarido / 60)} perc</div>
      <div style="font:900 18px Inter" class="y">${ft(j.dij)}</div><button class="btn pri" data-j="${j.id}" ${s.munka || j.n > cap.n ? 'disabled' : ''}>${j.n > cap.n ? 'Nem fér el' : 'Elvállalom'}</button></div>`).join('')}</div>
      ${s.munka ? '' : '<div style="margin-top:12px"><button class="btn sm" id="fris">Új ajánlatok</button></div>'}`, back);
    b.querySelector('#cancel')?.addEventListener('click', () => { app.cancelJob(); piac(); }); b.querySelector('#fris')?.addEventListener('click', () => { app.frissitPiac(); piac(); });
    b.querySelectorAll('[data-j]').forEach(x => x.onclick = () => { if (!app.save.kezdes) { hideAll(); uj(); return; } if (app.acceptJob(x.dataset.j)) { if (app.state === 'pause') app.resume(); else if (app.state === 'menu' || app.state === 'sheet') app.start(); } }); }
  /* ranglista */
  let lbTab = 'vizfuvar';
  async function rang() { const tabs = [['vizfuvar', 'Vagyon'], ['vizfuvar_fuvarok', 'Fuvarok'], ['vizfuvar_legjobb', 'Legjobb fuvar'], ['vizfuvar_dolgozok', 'Sofőrök']];
    const b = sheet('Ranglista', `<div class="tabs">${tabs.map(([k, n]) => `<button class="btn sm ${lbTab === k ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div><div id="lbB" class="mut">Betöltés…</div>`);
    b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { lbTab = x.dataset.t; rang(); });
    const rows = await app.RL.top(lbTab, 15), el = b.querySelector('#lbB'); if (!el) return;
    if (rows === null) { el.textContent = 'A ranglista bejelentkezve érhető el (Arcade).'; return; } if (!rows.length) { el.textContent = 'Még senki sincs a listán – légy te az első!'; return; }
    el.innerHTML = `<table class="lb">${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}.</td><td>${esc(r.name)}${r.guest ? ' <span class="mut">(vendég)</span>' : ''}</td><td style="text-align:right">${lbTab === 'vizfuvar' ? ft(r.score) : Math.round(r.score).toLocaleString('hu-HU')}</td></tr>`).join('')}</table>`; }
  /* beállítások */
  function beall(back) { const S = app.SET, sel = (k, opts) => `<select data-k="${k}">${opts.map(([v, n]) => `<option value="${v}" ${String(S[k]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const b = sheet('Beállítások', `<div class="row"><label>Grafika</label>${sel('q', [['alacsony', 'Alacsony'], ['kozepes', 'Közepes'], ['magas', 'Magas']])}</div>
      <div class="row"><label>Látótávolság</label>${sel('view', [[2, '2 km'], [3, '3 km'], [4, '4 km'], [6, '6 km']])}</div>
      <div class="row"><label>Napszak</label>${sel('napszak', [['ciklus', 'Változó (napszak-ciklus)'], ['reggel', 'Reggel'], ['nappal', 'Nappal'], ['este', 'Este']])}</div>
      <div class="row"><label>Váltó</label>${sel('valto', [['auto', 'Automata'], ['kezi', 'Kézi (Shift / Ctrl)']])}</div>
      <div class="row"><label>Döntéses kormányzás (telefon)</label>${sel('tilt', [[0, 'Ki'], [1, 'Be']])}</div>
      <div class="row"><label>Hangerő</label><input type="range" min="0" max="1" step=".05" data-k="vol" value="${S.vol}"></div>
      <div class="row"><label>Rádió hangereje</label><input type="range" min="0" max="1" step=".05" data-k="rvol" value="${S.rvol}"></div>`, back);
    b.querySelectorAll('[data-k]').forEach(x => x.oninput = x.onchange = () => { const k = x.dataset.k; S[k] = x.type === 'range' ? +x.value : (k === 'view' || k === 'tilt') ? +x.value : x.value; app.applySettings(k); app.persist(); }); }
  /* irányítás: átállítható kiosztás */
  function iranyit() { const S = app.SET, map = S.kiosztas || JSON.parse(JSON.stringify(ALAP_KIOSZTAS)); let wait = null;
    const draw = () => { const b = sheet('Irányítás', `<p class="mut">Kattints egy gombra, majd nyomd le az új billentyűt. Gamepad/kormány: bal kar/kormány – kormányzás, jobb ravasz – gáz, bal ravasz – fék, A – művelet, X – kamera, Y – rádió, LB/RB – váltás. Telefonon: kormány- és pedálgombok, vagy döntés (Beállítások).</p>
      ${Object.keys(KIOSZTAS_NEV).map(k => `<div class="row"><label>${KIOSZTAS_NEV[k]}</label><button class="key ${wait === k ? 'wait' : ''}" data-k="${k}">${wait === k ? 'Nyomj egy billentyűt…' : (map[k] || []).map(c => c.replace(/^Key|^Digit/, '').replace('Arrow', '↑').replace('Left', '').replace('Right', '')).join(' / ')}</button></div>`).join('')}
      <div style="margin-top:12px"><button class="btn sm" id="kAlap">Alapértelmezett kiosztás</button></div>`);
      b.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { wait = x.dataset.k; draw(); }); b.querySelector('#kAlap').onclick = () => { S.kiosztas = null; app.ctl.setMap(ALAP_KIOSZTAS); app.persist(); iranyit(); }; };
    const onKey = e => { if (!wait || sh.hidden) return; e.preventDefault(); map[wait] = [e.code]; wait = null; S.kiosztas = map; app.ctl.setMap(map); app.persist(); draw(); };
    removeEventListener('keydown', iranyit.k || (() => {}), true); iranyit.k = onKey; addEventListener('keydown', onKey, true); draw(); }
  /* készítők */
  async function keszitok() { const st = app.radio.list();
    sheet('Készítők', `<p><b>HGWS Vízfuvar</b> – a Halász Gergely Watering Solutions játéka a HGWS Arcade-ban.</p>
      <h3>Térkép és domborzat</h3><p class="mut">Úthálózat, épületek, vizek, helynevek: © OpenStreetMap-közreműködők (ODbL), a Holtváros vármegyei térképeiből. Domborzat: Viewfinder Panoramas (J. de Ferranti) 3"-es adatai; az országhatáron túl: AWS Terrain Tiles (Mapzen, SRTM és mások).</p>
      <h3>3D modellek</h3><p class="mut">Motoros figura: Quaternius – Ultimate Modular Men (CC0). A telephely épületei: Kenney – City Kit Industrial (CC0). A járművek, a pótkocsik, a ballon és a benzinkút a játék saját modelljei; a valódi járművekre csak a formájuk és a műszaki adataik utalnak. BRDM-Úszó és Öntözőtank: 42manako – BRDM-2, T-55AM (Sketchfab, CC BY 4.0).</p>
      <h3>Rádió</h3><p class="mut">${st.map(s => `${esc(s.nev)}: ${s.stream ? 'élő adás – forrás: ' + esc(s.forras) + ' (' + esc(s.honlap) + ')' : s.mufaj === 'beszelgetos' ? 'saját, kitalált műsor (felolvasás: a böngésző magyar hangja)' : 'saját, a játékban generált zene (' + esc(s.mufaj) + ')'}`).join('<br>')}</p>
      <h3>Hangok</h3><p class="mut">A motorok, a duda, a víz és a többi hang a böngészőben, Web Audióval készül, felvett minta nélkül.</p>
      <p class="mut">Minden jármű, cég és szereplő kitalált; a valódi járművekre csak a formájuk és a hangulatuk utal.</p>`); }
  /* titkos fejlesztői menü – a valódi mentést soha nem módosítja */
  function dev(back) { const D = app.DEV, ck = (k, t) => `<label class="card" style="flex-direction:row;align-items:center;gap:10px;cursor:pointer"><input type="checkbox" data-d="${k}" ${D[k] ? 'checked' : ''}> ${t}</label>`;
    const b = sheet('DEV', `<div class="grid">${ck('penz', 'Végtelen pénz')}${ck('all', 'Minden jármű feloldva')}${ck('fuel', 'Végtelen üzemanyag')}${ck('god', 'Sérthetetlenség, a moped nem dől el')}${ck('fps', 'FPS-kijelző')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" id="dIdo">Időugrás +3 óra</button><button class="btn" id="dTel">Teleport a fuvarcélhoz</button><button class="btn" id="devOff" style="border-color:#e0322a">Dev mód kikapcsolása</button></div>`, back || menu, '<span class="devB">DEV</span>');
    b.querySelectorAll('[data-d]').forEach(x => x.onchange = () => { D[x.dataset.d] = x.checked ? 1 : 0; app.persistDev(); });
    b.querySelector('#dIdo').onclick = () => app.devIdo?.(); b.querySelector('#dTel').onclick = () => app.devTeleport?.();
    b.querySelector('#devOff').onclick = () => { app.setDev(0); (back || menu)(); }; }
  return { menu, uj, ceg, piac, dolgozok, rang, beall, iranyit, keszitok, dev, hideAll };
}
