/* HGWS – karácsonyi téma: animációk és díszek (a js/tema.js tölti be, csak ha a téma aktív).
   - hó: két réteg; a sűrű a tartalom MÖGÖTT esik (z-index:-1), elöl csak 3–6 nagy, elmosott pehely lebeg
   - díszek: égősor, mikulássapka, ünnepi sáv díszgömbökkel és visszaszámlálóval, csillagos ég, dér, hópárkány
   - minden JS-animáció egyetlen requestAnimationFrame-ciklusban fut, és leáll: rejtett lapon, film / játék / premier /
     közös nézés alatt, teljes képernyőn, illetve ha a felhasználó kikapcsolta az animációkat vagy a gépen mozgáscsökkentés van. */
import { t, lang } from './i18n.js?v=202612041228';
import * as Extra from './tema-extra.js?v=202612041228';

let cfg = { snow: true, anim: true }, running = false, raf = 0, mo = null, timers = [], unhook = [];
const H = document.documentElement, $ = s => document.querySelector(s);
const mobile = () => innerWidth < 760;

/* ---------- megállítás: lejátszás, játék, premier, rejtett lap ---------- */
const PAUSE_RE = /^#\/(arcade\/[^?/]+|nez\/|premier\/|party\/|birodalom)/;
function paused() {
  return document.hidden || PAUSE_RE.test(location.hash) || !!(document.fullscreenElement || document.webkitFullscreenElement)
    || !!document.querySelector('.watch, .vp.playing, .ftab.on.game');
}
function syncPause() { const p = paused() || !cfg.anim; H.classList.toggle('tema-pause', p); H.classList.toggle('tema-static', !cfg.anim); return p; }

/* ---------- HÓ ---------- */
const Ho = (() => {
  let back, front, bx, fx, W = 0, H2 = 0, dpr = 1, flakes = [], big = [], spr = [], target = 0, cur = 0, wind = 0, windT = 0, mx = .5, slow = 0, fpsT = 0, fpsN = 0;
  function sprite(r, blur) {
    const s = Math.ceil(r * 2 + blur * 4 + 4), c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d');
    const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, r + blur * 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(245,250,255,.85)'); g.addColorStop(1, 'rgba(230,240,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(s / 2, s / 2, r + blur * 2, 0, 6.283); x.fill(); return c;
  }
  function mk(i, initial) {
    const z = Math.random(), r = 1 + z * 2.6;
    return { x: Math.random() * W, y: initial ? Math.random() * H2 : -10 - Math.random() * 60, z, r, s: spr[Math.min(spr.length - 1, Math.floor(z * spr.length))],
      vy: (H2 / (20 - z * 12)) / 60, ph: Math.random() * 6.283, sw: .4 + Math.random() * .9, a: .25 + z * .45, rot: Math.random() * 6.283 };
  }
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth * dpr; H2 = innerHeight * dpr;
    for (const c of [back, front]) { c.width = W; c.height = H2; }
    target = Math.round((mobile() ? 35 : 80) * (slow ? .55 : 1));
    while (flakes.length < target) flakes.push(mk(flakes.length, true));
    if (!big.length) for (let i = 0; i < (mobile() ? 3 : 5); i++) big.push({ x: Math.random() * W, y: Math.random() * H2, r: (10 + Math.random() * 8) * dpr, vy: (.18 + Math.random() * .2) * dpr, ph: Math.random() * 6, a: .1 + Math.random() * .12 });
  }
  function init() {
    back = document.createElement('canvas'); back.id = 'tema-ho'; front = document.createElement('canvas'); front.id = 'tema-ho2';
    document.body.prepend(back); document.body.appendChild(front); bx = back.getContext('2d'); fx = front.getContext('2d');
    spr = [1.2, 1.8, 2.6, 3.4].map((r, i) => sprite(r * Math.min(devicePixelRatio || 1, 1.5), i * .5));
    size(); const rs = () => size(); addEventListener('resize', rs); unhook.push(() => removeEventListener('resize', rs));
    const mm = e => { mx = e.clientX / innerWidth; }; addEventListener('pointermove', mm, { passive: true }); unhook.push(() => removeEventListener('pointermove', mm));
    requestAnimationFrame(() => { back.classList.add('on'); front.classList.add('on'); });   // fokozatos felerősödés (CSS átmenet)
  }
  function frame(dt, now) {
    // FPS-figyelés: ha tartósan 40 alatt, ritkítunk
    fpsN++; fpsT += dt; if (fpsT > 3) { const fps = fpsN / fpsT; fpsN = 0; fpsT = 0; if (fps < 40 && !slow) { slow = 1; size(); flakes.length = Math.min(flakes.length, target); } }
    windT += dt; wind += (((mx - .5) * .35 + Math.sin(windT * .13) * .25) - wind) * .01;
    bx.clearRect(0, 0, W, H2);
    const k = dt * 60;
    for (let i = 0; i < flakes.length; i++) { const f = flakes[i];
      f.ph += .012 * k * f.sw; f.y += f.vy * k; f.x += (Math.sin(f.ph) * .35 * f.sw + wind * (0.4 + f.z)) * dpr * k;
      if (f.y > H2 + 10) { flakes[i] = mk(i, false); continue; } if (f.x < -10) f.x = W + 8; else if (f.x > W + 10) f.x = -8;
      bx.globalAlpha = f.a; const sz = f.s.width; bx.drawImage(f.s, f.x - sz / 2, f.y - sz / 2); }
    bx.globalAlpha = 1;
    // a főoldali hero képe a hátsó hóréteget eltakarja, ezért ott egy saját canvasra is rajzolunk
    const hc = heroCv();
    if (hc) { const r = hc.getBoundingClientRect(); if (r.bottom > 0 && r.height) { const hx = hc.getContext('2d'), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (hc.width !== w || hc.height !== h) { hc.width = w; hc.height = h; } hx.clearRect(0, 0, w, h); const ox = r.left * dpr, oy = r.top * dpr;
      for (const f of flakes) { const sz = f.s.width, x = f.x - ox, y = f.y - oy; if (y < -sz || y > h + sz || x < -sz || x > w + sz) continue; hx.globalAlpha = f.a * .9; hx.drawImage(f.s, x - sz / 2, y - sz / 2); } hx.globalAlpha = 1; } }
    fx.clearRect(0, 0, W, H2);
    for (const b of big) { b.ph += .006 * k; b.y += b.vy * k; b.x += Math.sin(b.ph) * .3 * dpr * k + wind * .6 * dpr;
      if (b.y - b.r > H2) { b.y = -b.r * 2; b.x = Math.random() * W; } if (b.x < -40) b.x = W + 30; else if (b.x > W + 40) b.x = -30;
      const g = fx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); g.addColorStop(0, `rgba(255,255,255,${b.a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      fx.fillStyle = g; fx.beginPath(); fx.arc(b.x, b.y, b.r, 0, 6.283); fx.fill(); }
  }
  function burst(n) { for (let i = 0; i < n; i++) { const f = mk(0, false); f.y = -Math.random() * H2 * .5; f.vy *= 1.6; f.a = Math.min(.9, f.a + .2); flakes.push(f); } setTimeout(() => { flakes.length = Math.min(flakes.length, target); }, 6000); }
  let hcv = null;
  function heroCv() { const h = document.querySelector('#page .hero'); if (!h) return null; if (!hcv || !h.contains(hcv)) { hcv = document.createElement('canvas'); hcv.className = 'tema-hero-ho'; h.appendChild(hcv); } return hcv; }
  function destroy() { hcv?.remove(); hcv = null; back?.remove(); front?.remove(); back = front = null; flakes = []; big = []; slow = 0; }
  function show(on) { back?.classList.toggle('on', on); front?.classList.toggle('on', on); }
  return { init, frame, destroy, burst, show, get ready() { return !!back; } };
})();

/* ---------- díszek (DOM) ---------- */
const COL = ['#ff5c5c', '#ffd23a', '#5ee08a', '#6cc6ff', '#ff9ad5', '#ffb347'];
function egosor() {
  const nav = $('.topnav'); if (!nav || nav.querySelector('.tema-egok')) return;
  const el = document.createElement('div'); el.className = 'tema-egok'; el.setAttribute('aria-hidden', 'true');
  const n = 34; let html = '<svg viewBox="0 0 1000 18" preserveAspectRatio="none"><path d="M0 2 ' + Array.from({ length: n }, (_, i) => `Q ${(i + .5) * 1000 / n} 14 ${(i + 1) * 1000 / n} 2`).join(' ') + '"/></svg>';
  for (let i = 0; i < n; i++) html += `<i style="--x:${((i + .5) / n * 100).toFixed(2)}%;--y:${7 + (i % 2)}px;--c:${COL[i % COL.length]};--d:${(4 + (i * 7 % 5) * .5).toFixed(1)}s;--dl:-${(i * 1.37 % 6).toFixed(2)}s;--i:${i}"></i>`;
  el.innerHTML = html; nav.appendChild(el);
}
const SAPKA = '<svg viewBox="0 0 30 26"><path d="M3 21 C6 9 13 2 22 4 C25 5 27 9 26 13 C24 10 21 9 19 10 C15 12 13 17 13 21 Z" fill="#c62b3c"/><path d="M3 21 C6 9 13 2 22 4" fill="none" stroke="#e45366" stroke-width="1.3" opacity=".7"/><rect x="1" y="19.5" width="15" height="5" rx="2.5" fill="#f4f1ea"/><circle class="pom" cx="26.5" cy="14.5" r="3" fill="#fff"/></svg>';
function sapka() { for (const l of document.querySelectorAll('.alogo,.tlogo')) if (!l.querySelector('.tema-sapka')) { const s = document.createElement('span'); s.className = 'tema-sapka'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = SAPKA; l.appendChild(s);
  l.addEventListener('mouseenter', () => { if (!cfg.anim || paused()) return; const r = s.getBoundingClientRect(); puff(r.left + r.width * .3, r.bottom - 4, 4); }); } }
function puff(x, y, n) { for (let i = 0; i < n; i++) { const p = document.createElement('i'); p.className = 'tema-puff';
  p.style.cssText = `left:${x + (Math.random() - .5) * 16}px;top:${y}px;--s:${2 + Math.random() * 3}px;--dx:${(Math.random() - .5) * 26}px;--dy:${18 + Math.random() * 26}px;--d:${.8 + Math.random() * .7}s`;
  document.body.appendChild(p); setTimeout(() => p.remove(), 1600); } }
function kartyaPuff(e) { if (!cfg.anim || paused()) return; const c = e.target.closest?.('.acd,.tile'); if (!c || c.contains(e.relatedTarget)) return; const r = c.getBoundingClientRect(); puff(r.left + r.width * (.2 + Math.random() * .6), r.top, 3 + Math.floor(Math.random() * 3)); }

/* csillagos ég a főoldali hero-ban + ritka hullócsillag */
function eg() { const h = document.querySelector('#page .hero'); if (!h || h.querySelector('.tema-eg')) return;
  const el = document.createElement('div'); el.className = 'tema-eg'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = Array.from({ length: mobile() ? 18 : 34 }, () => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--y:${(Math.random() * 90).toFixed(1)}%;--s:${(1 + Math.random() * 1.6).toFixed(1)}px;--d:${(4 + Math.random() * 6).toFixed(1)}s;--dl:-${(Math.random() * 8).toFixed(1)}s"></i>`).join('');
  h.prepend(el); }
function hullocsillag() { const e = document.querySelector('.tema-eg'); if (!e || paused() || !cfg.anim) return; const b = document.createElement('b');
  b.style.cssText = `--x:${40 + Math.random() * 55}%;--y:${5 + Math.random() * 40}%`; e.appendChild(b); setTimeout(() => b.remove(), 1800); }

/* ünnepi sáv: adventi koszorú (a gyertyák az advent vasárnapjai szerint gyúlnak), élő visszaszámláló Szentestéig,
   kiemelt adventi naptár gomb; december 24-től karácsonyi, 31-én szilveszteri szöveg. Évente egyszer bezárható. */
function adventVasarnapok(y) { const sz = new Date(y, 11, 24); const v4 = new Date(y, 11, 24 - sz.getDay()); return [21, 14, 7, 0].map(k => new Date(y, 11, v4.getDate() - k)); }
function egoGyertyak(d = new Date()) {
  if (d.getMonth() === 0 || (d.getMonth() === 11 && d.getDate() >= 24)) return 4;
  return adventVasarnapok(d.getFullYear()).filter(v => v <= d).length;
}
const SZENTESTE = () => { const d = new Date(), y = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); return new Date(y, 11, 24).getTime(); };
function savSzoveg() {
  const d = new Date(), m = d.getMonth(), day = d.getDate();
  if (m === 11 && day < 24) { const n = egoGyertyak(d); return { cim: 'Kellemes adventet a HGWS-től!', fel: n ? 'Advent {0}. hete' : 'Hamarosan advent', n, ora: 1 }; }
  if (m === 11 && day <= 26) return { cim: 'Boldog karácsonyt a HGWS-től!', fel: day === 24 ? 'Ma van Szenteste! ✨' : 'Áldott, békés ünnepeket!' };
  if (m === 11 && day < 31) return { cim: 'Boldog ünnepeket!', fel: 'Pihenj, nézz egy filmet, játssz egyet.' };
  if (m === 11) return { cim: 'Boldog új évet!', fel: 'Éjfélkor tűzijáték az oldalon. 🎆', szilv: 1 };
  return { cim: 'Boldog új évet!', fel: 'Sikerekben gazdag új évet kíván a HGWS!' };
}
const KOSZORU = n => `<svg class="tema-koszoru" viewBox="0 0 120 84" aria-hidden="true"><defs><radialGradient id="tkl" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".45" stop-color="#ffb43a"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="60" cy="66" rx="52" ry="14" fill="#123d2b"/>
  ${Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283, x = 60 + Math.cos(a) * 48, y = 66 + Math.sin(a) * 12; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="9" ry="4.2" transform="rotate(${(a * 57.3 + 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 2 ? '#2f8a5e' : '#1f6b4a'}"/>`; }).join('')}
  ${[[20, 70], [46, 78], [78, 77], [100, 69], [34, 57], [88, 57], [60, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#d62a3c"/><circle cx="${x - .8}" cy="${y - .8}" r=".8" fill="#ffb3bb"/>`).join('')}
  ${[[22, '#7b4fb8', 0], [46, '#7b4fb8', 1], [74, '#e48fb6', 2], [98, '#7b4fb8', 3]].map(([x, c, i]) => { const h = 30, y0 = 60 - h + (i % 2) * 3; const eg = i < n;
    return `<rect x="${x - 5}" y="${y0}" width="10" height="${h}" rx="2" fill="${c}"/><rect x="${x - 5}" y="${y0}" width="3" height="${h}" rx="1.5" fill="#fff" opacity=".18"/><path d="M${x} ${y0} v-4" stroke="#222" stroke-width="1.2"/>
      ${eg ? `<g class="lang" style="--dl:-${(i * .53).toFixed(2)}s"><ellipse cx="${x}" cy="${y0 - 9}" rx="9" ry="11" fill="url(#tkl)" opacity=".55"/><path d="M${x} ${y0 - 17} q5 7 0 12 q-5 -5 0 -12z" fill="#ffd25a"/><path d="M${x} ${y0 - 12} q2.4 3.5 0 6 q-2.4 -2.5 0 -6z" fill="#fff6d8"/></g>` : ''}`; }).join('')}</svg>`;
const savKey = () => { const d = new Date(); return 'hgws_tema_sav_' + (d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear()); };
const ket = v => String(v).padStart(2, '0');
function hatra() { const ms = Math.max(0, SZENTESTE() - Date.now()), s = Math.floor(ms / 1000); return { n: Math.floor(s / 86400), o: Math.floor(s % 86400 / 3600), p: Math.floor(s % 3600 / 60), mp: s % 60 }; }
function sav() {
  const rows = document.querySelector('#page .rows'); if (!rows || rows.querySelector('.tema-sav')) return;
  try { if (localStorage.getItem(savKey())) return; } catch (_) {}
  const s = savSzoveg(), el = document.createElement('div'); el.className = 'tema-sav';
  const fel = s.fel ? esc(t(s.fel).replace('{0}', s.n)) : '';
  const ora = s.ora ? `<div class="tema-ora" aria-label="${esc(t('Visszaszámlálás Szentestéig'))}">${[['n', t('nap')], ['o', t('óra')], ['p', t('perc')], ['mp', t('mp')]].map(([k, l]) => `<span class="cella"><span class="num" data-k="${k}"><span>00</span></span><small>${esc(l)}</small></span>`).join('')}</div>` : '';
  const mai = Extra.maiAblak();
  el.innerHTML = `<span class="tema-sav-feny" aria-hidden="true"></span><span class="tema-sav-ho" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--x:${(i * 6.3 + 2).toFixed(1)}%;--d:${(6 + (i * 7 % 5)).toFixed(1)}s;--dl:-${(i * 1.3 % 8).toFixed(1)}s;--s:${2 + i % 3}px"></i>`).join('')}</span>
    ${KOSZORU(s.n ?? 4)}
    <div class="tema-sav-szov"><small>${fel}</small><h3>${esc(t(s.cim))}</h3>${s.ora ? `<div class="tema-sor"><span class="tsz">${esc(t('Szentestéig még'))}</span>${ora}</div>` : ''}</div>
    <button class="tema-naptar${mai ? ' van' : ''}"><i class="ic ic-gift"></i><span><b>${esc(t('Adventi naptár'))}</b><small>${mai ? esc(t('Ma nyitható: {0}. ablak').replace('{0}', mai)) : esc(t('Nézd meg a meglepetéseket'))}</small></span></button>
    <button class="tx" aria-label="${esc(t('Sáv bezárása'))}"><i class="ic ic-x"></i></button>`;
  el.querySelector('.tema-naptar').onclick = () => Extra.advent();
  el.querySelector('.tx').onclick = () => { try { localStorage.setItem(savKey(), '1'); } catch (_) {} el.style.transition = 'opacity .4s,transform .4s'; el.style.opacity = '0'; el.style.transform = 'translateY(-6px)'; setTimeout(() => el.remove(), 420); };
  rows.prepend(el); savFrissit(true);
}
function gombCsillan() { if (paused() || !cfg.anim) return; const g = [...document.querySelectorAll('.tema-gomb i')]; const i = g[Math.floor(Math.random() * g.length)]; if (!i) return; i.classList.remove('go'); void i.offsetWidth; i.classList.add('go'); }
function savFrissit(azonnal) { const o = document.querySelector('.tema-ora'); if (!o) return; if (!azonnal && (document.hidden)) return; const h = hatra();
  for (const k of ['n', 'o', 'p', 'mp']) { const el = o.querySelector(`[data-k="${k}"]`), v = k === 'n' ? String(h[k]) : ket(h[k]); if (el && el.textContent !== v) el.innerHTML = `<span>${v}</span>`; } }

/* dér a sarkokban (asztali nézet) */
function der() { if (mobile() || document.querySelector('.tema-der')) return; for (const c of ['tr', 'bl']) { const d = document.createElement('div'); d.className = 'tema-der ' + c; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d); setTimeout(() => d.classList.add('on'), 200); } }

/* hópárkány a lábléc fölött: akkor „puffan” elő, amikor a lábléc láthatóvá válik */
let footIO = null;
function parkany() { const f = document.querySelector('#page .sitefoot'); if (!f || f.querySelector('.tema-parkany')) return;
  const el = document.createElement('div'); el.className = 'tema-parkany'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<svg viewBox="0 0 1200 20" preserveAspectRatio="none"><path d="M0 20 L0 12 C60 4 110 14 170 9 C240 3 300 13 370 8 C450 2 520 12 600 7 C680 2 750 13 830 8 C900 4 980 13 1050 7 C1110 3 1160 10 1200 8 L1200 20 Z" fill="#eef3f8" opacity=".92"/><path d="M0 12 C60 4 110 14 170 9 C240 3 300 13 370 8 C450 2 520 12 600 7 C680 2 750 13 830 8 C900 4 980 13 1050 7 C1110 3 1160 10 1200 8" fill="none" stroke="#fff" stroke-width="1.5"/></svg>';
  f.prepend(el);
  footIO?.disconnect(); footIO = new IntersectionObserver(es => { if (es[0].isIntersecting) { el.classList.add('on'); footIO.disconnect(); } }, { threshold: .1 }); footIO.observe(f); }

/* ajándék-billenés új értesítésnél: a jelvények szövegének változását figyeljük */
const badgeMO = new MutationObserver(list => { if (!cfg.anim) return; for (const r of list) { const b = (r.target.nodeType === 1 ? r.target : r.target.parentElement)?.closest?.('.tbdg,.nbdg'); if (b && !b.hidden && b.textContent.trim()) { b.classList.remove('tema-billen'); void b.offsetWidth; b.classList.add('tema-billen'); } } });

function diszit() { egosor(); sapka(); eg(); sav(); der(); parkany(); Extra.diszit(); }

/* ---------- „hohoho” easter egg ---------- */
let buf = '';
function key(e) { if (e.target.closest?.('input,textarea,[contenteditable="true"]')) return; if (e.key.length !== 1) return; buf = (buf + e.key.toLowerCase()).slice(-6); if (buf !== 'hohoho') return; buf = '';
  if (document.querySelector('.tema-hohoho')) return; const d = document.createElement('div'); d.className = 'tema-hohoho'; d.textContent = t('HO-HO-HO!'); document.body.appendChild(d); setTimeout(() => d.remove(), 3700);
  if (cfg.anim && !paused()) { Ho.burst(mobile() ? 60 : 140); const r = innerWidth; for (let i = 0; i < 4; i++) setTimeout(() => puff(r * (.25 + Math.random() * .5), innerHeight * .3, 8), i * 180); } }

/* ---------- egyetlen animációs ciklus ---------- */
let last = 0;
function loop(now) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  if (syncPause()) { last = 0; return; }
  if (cfg.snow && Ho.ready) Ho.frame(dt, now);
}

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* ---------- API (a js/tema.js hívja) ---------- */
export function start(o) {
  if (running) return config(o); running = true; cfg = { ...cfg, ...o };
  diszit();
  mo = new MutationObserver(() => { clearTimeout(mo._t); mo._t = setTimeout(diszit, 60); }); mo.observe(document.body, { childList: true, subtree: true });
  badgeMO.observe(document.body, { subtree: true, characterData: true, childList: true, attributeFilter: ['hidden'] });
  document.addEventListener('mouseover', kartyaPuff, { passive: true }); unhook.push(() => document.removeEventListener('mouseover', kartyaPuff));
  addEventListener('keydown', key); unhook.push(() => removeEventListener('keydown', key));
  const sp = () => syncPause(); addEventListener('hashchange', sp); document.addEventListener('visibilitychange', sp); document.addEventListener('fullscreenchange', sp);
  unhook.push(() => { removeEventListener('hashchange', sp); document.removeEventListener('visibilitychange', sp); document.removeEventListener('fullscreenchange', sp); });
  const nyelv = () => { document.querySelector('.tema-sav')?.remove(); sav(); };   // a sáv a nyelvvel együtt újraépül addEventListener('hgws:lang', nyelv); unhook.push(() => removeEventListener('hgws:lang', nyelv));
  timers.push(setInterval(hullocsillag, 75e3 + Math.random() * 30e3), setInterval(savFrissit, 1000),
    setInterval(() => { if (!paused() && cfg.anim) { const e = document.querySelector('.tema-egok'); if (e) { e.classList.remove('hullam'); void e.offsetWidth; e.classList.add('hullam'); } } }, 3600e3));
  config(o);
  raf = requestAnimationFrame(loop);
  Extra.start({ paused, anim: () => cfg.anim, puff, burst: n => Ho.burst(n) });
}
export const advent = () => Extra.advent();
export function config(o) {
  cfg = { ...cfg, ...o };
  const hoOn = cfg.snow && cfg.anim;
  if (hoOn && !Ho.ready) Ho.init(); else if (Ho.ready) Ho.show(hoOn);
  if (!hoOn) cfg = { ...cfg, snow: false };
  syncPause();
}
export function stop() {
  Extra.stop();
  running = false; cancelAnimationFrame(raf); mo?.disconnect(); badgeMO.disconnect(); footIO?.disconnect();
  timers.forEach(clearInterval); timers = []; unhook.forEach(f => f()); unhook = [];
  Ho.destroy(); document.querySelectorAll('.tema-hero-ho,.tema-egok,.tema-sapka,.tema-eg,.tema-sav,.tema-der,.tema-parkany,.tema-puff,.tema-hohoho').forEach(e => e.remove());
  H.classList.remove('tema-pause', 'tema-static');
}
