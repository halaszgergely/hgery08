// HGWS Locsolófront – a futó meccs: rajz, bevitel, felület. A szimuláció a szal.js workerben fut; a körök forrását (egyjátékos
// időzítő vagy hálózat) a kliens.js adja: startGame({ …, send(cmd) }) után a feedTurns([[n, cmds], …]) hajtja előre a játékot.
import { EPULET, EP, TPS, WIN_PCT } from './sim.js?v=202612091949';
import { SZINEK, CSAPAT_SZIN, CSAPAT_NEV } from './terkepek.js?v=202612091949';
import { T, LANG } from './nyelv.js?v=202612091949';

const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEC = LANG === 'en' ? '.' : ',';
export const fmt = n => { n = Math.floor(n || 0); const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace('.', DEC) + 'M' : a >= 1e3 ? (n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace('.', DEC) + 'K' : String(n); };
export const QUICK = ['Szövetség?', 'Segíts!', 'Köszi!', 'Támadjuk meg őt!', 'Ne támadj!', 'Bocsi!', 'Jó játék!', 'Szép volt!', '👋', '😂', '😡', '💦'];
const DIFF = ['könnyű', 'közepes', 'nehéz'];

/* ---------- hang ---------- */
import { Snd } from './hang.js?v=202612091949';
export { Snd };

/* ---------- állapot ---------- */
let G = null;           // a futó meccs
const cv = $('#c'), g = cv.getContext('2d');
let DPR = 1, CW = 0, CH = 0;
function resize() { DPR = Math.min(devicePixelRatio || 1, 2); CW = innerWidth; CH = innerHeight; cv.width = CW * DPR; cv.height = CH * DPR; if (G) G.dirtyAll = true; }
addEventListener('resize', resize); resize();

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const TERC = [[11, 14, 20], [27, 62, 112], [118, 158, 92], [150, 141, 96], [168, 168, 172], [86, 160, 205]];
/* domborzati alapkép: magasság szerinti színátmenet + árnyékolás északnyugati fényből, a víz a parttól távolodva sötétedik */
const PALETTA = {
  '': { land: [[0, 190, 220, 138], [.28, 198, 214, 142], [.48, 210, 206, 152], [.66, 222, 210, 176], [.8, 232, 228, 214], [.92, 244, 244, 240], [1, 252, 252, 252]], sea: [[104, 154, 202], [58, 118, 170]], river: [92, 146, 200], ur: [46, 96, 142] },
  mars: { land: [[0, 196, 122, 82], [.3, 178, 104, 68], [.5, 156, 86, 58], [.7, 128, 70, 50], [.85, 168, 120, 96], [1, 214, 190, 170]], sea: [[90, 60, 50], [60, 40, 34]], river: [120, 70, 52] },
  hold: { land: [[0, 150, 150, 154], [.3, 170, 170, 174], [.5, 132, 132, 138], [.7, 186, 186, 190], [1, 226, 226, 230]], sea: [[30, 30, 36], [20, 20, 24]], river: [110, 110, 116] }
};
function ramp(st, v) { for (let i = 1; i < st.length; i++) if (v <= st[i][0]) { const a = st[i - 1], b = st[i], u = (v - a[0]) / Math.max(1e-6, b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]; } const l = st[st.length - 1]; return [l[1], l[2], l[3]]; }
function terrainBase(map) {
  const { w: W, h: H, ter } = map, N = W * H, out = new Uint32Array(N), P = PALETTA[map.pal || ''] || PALETTA[''];
  let hg = map.hgt; if (!hg) { hg = new Uint8Array(N); for (let c = 0; c < N; c++) hg[c] = [0, 0, 40, 115, 190, 25][ter[c]] || 0; }
  for (let c = 0; c < N; c++) {
    const t = ter[c], x = c % W, y = (c - x) / W; let r, g, b;
    if (t === 0) { [r, g, b] = P.ur || [11, 14, 20]; }
    else if (t === 1) { const d = Math.pow(hg[c] / 248, .6); r = P.sea[0][0] + (P.sea[1][0] - P.sea[0][0]) * d; g = P.sea[0][1] + (P.sea[1][1] - P.sea[0][1]) * d; b = P.sea[0][2] + (P.sea[1][2] - P.sea[0][2]) * d; }
    else if (t === 5) { [r, g, b] = P.river; }
    else { [r, g, b] = ramp(P.land, hg[c] / 255);
      const L = (x > 0 && ter[c - 1] >= 2 ? hg[c - 1] : hg[c]), Rr = (x < W - 1 && ter[c + 1] >= 2 ? hg[c + 1] : hg[c]), U = (y > 0 && ter[c - W] >= 2 ? hg[c - W] : hg[c]), D = (y < H - 1 && ter[c + W] >= 2 ? hg[c + W] : hg[c]);
      const sh = Math.max(.88, Math.min(1.1, 1 + (L - Rr + U - D) * .006)); r *= sh; g *= sh; b *= sh; }
    out[c] = (255 << 24) | (clamp(b) << 16) | (clamp(g) << 8) | clamp(r);
  }
  return out;
}
const pasztell = c => c.map(v => Math.round(v * .62 + 255 * .33));
function tribeCol(i) { const h = (i * 137.508) % 360, s = .42 + (i % 3) * .08, l = .66 + (i % 4) * .03; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0) * 255, f(8) * 255, f(4) * 255]; }

/* =================================================================== indulás */
export function startGame(o) {
  stopGame();
  const { map, cfg, pid } = o, W = map.w, H = map.h, N = W * H;
  G = { o, map, cfg, pid, W, H, N, own: new Uint16Array(N), pl: [], u: { U: [], B: [], M: [], A: [] }, lab: [], tick: 0, phase: 'spawn', over: null, t0: 0,
    s: 1, ox: 0, oy: 0, alt: false, sel: null, ratio: (() => { try { return +localStorage.getItem('hgws_lf_ratio') || 20; } catch (_) { return 20; } })(),
    fx: [], log: [], hover: -1, hx: 0, hy: 0, dead: false, ended: false, muted: new Set(), lastTroop: 0, grow: 0, lastHud: 0, pend: [], speed: 1, paused: false, endShown: false, watch: false,
    pcol: [], spawnPick: -1, donT: 10, donG: 10, lbAll: false, flash: [], lbSort: 'tiles', labels: o.labels || { v: [], f: [] }, pings: [], reported: new Set(), tutStep: 0 };
  // a terep alapképe (enyhe árnyalással) és a játékosszínek
  G.base = terrainBase(map);
  // színek: a törzsek visszafogott, földszínű árnyalatok (mint a FrontWars bot-országai), a nemzetek és az emberek élénkek
  G.cols = cfg.players.map((p, i) => p.tribe ? tribeCol(i) : pasztell(hex(cfg.teams > 1 ? shade(CSAPAT_SZIN[p.team % 4], (i % 5) * 9 - 18) : SZINEK[(p.color != null ? p.color : i) % SZINEK.length])));
  G.bg = `rgb(${(PALETTA[map.pal || ''] || PALETTA['']).ur || [5, 8, 14]})`;
  G.img = new ImageData(W, H); G.px = new Uint32Array(G.img.data.buffer); G.px.set(G.base);
  G.off = document.createElement('canvas'); G.off.width = W; G.off.height = H; G.octx = G.off.getContext('2d'); G.octx.putImageData(G.img, 0, 0);
  G.dx0 = W; G.dy0 = H; G.dx1 = -1; G.dy1 = -1;
  // nézet: az egész térkép a képernyőn
  G.s = Math.min(CW / W, (CH - 40) / H) * .96; G.ox = (W - CW / G.s) / 2; G.oy = (H - CH / G.s) / 2;
  // a worker
  G.wk = new Worker(new URL('./szal.js' + ((v => v ? '?v=' + v : '')(new URL(import.meta.url).searchParams.get('v'))), import.meta.url), { type: 'module' });
  G.wk.onmessage = e => onWorker(e.data);
  G.wk.onerror = e => { console.error('szimuláció', e); toast(T('Hiba a szimulációban – frissítsd az oldalt.')); };
  const terCopy = map.ter.slice(); G.wk.postMessage({ t: 'init', w: W, h: H, ter: terCopy.buffer, cfg }, [terCopy.buffer]);
  Snd.music(!o.replay); buildBar(); $('#hud').hidden = false; $('#bar').hidden = !!o.replay; $('#rp').hidden = !o.replay; $('#tut').hidden = !o.tut; if (o.tut) tutShow();
  if (innerWidth < 700) { $('#lb').classList.add('min'); $('#log').classList.add('min'); } $('#hPause').hidden = $('#hSpeed').hidden = !!o.mp; $('#hChat').hidden = !o.mp; $('#hRestart').hidden = !o.restart; $('#lbMode').textContent = T(cfg.teams > 1 ? 'CSAPATOK' : 'KLASSZIKUS'); slidePaint();
  $('#logL').innerHTML = ''; $('#info').hidden = true; $('#ctx').hidden = true; $('#qc').hidden = true;
  banner(o.replay ? '' : pid <= 0 ? T('Nézőként figyeled a meccset.') : o.mp ? T('Válaszd ki a kezdőhelyed – kattints a térképre!') : T('Kattints a térképre: ide kerül a bázisod.'));
  cancelAnimationFrame(G.raf); G.raf = requestAnimationFrame(frame);
  return G;
}
export function stopGame() { Snd.music(false); if (!G) return; try { G.wk.terminate(); } catch (_) {} cancelAnimationFrame(G.raf); G = null; $('#hud').hidden = true; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
export const game = () => G;
export function feedTurns(l) { if (G && l.length) G.wk.postMessage({ t: 'turns', l }); }
export function saveState() { return new Promise(res => { if (!G) return res(null); const id = Math.random(); const f = e => { if (e.data.t === 'save' && e.data.id === id) { G.wk.removeEventListener('message', f); res(e.data.s); } }; G.wk.addEventListener('message', f); G.wk.postMessage({ t: 'save', id }); }); }
export function loadState(s) { if (G) G.wk.postMessage({ t: 'load', s }); }
const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
function shade(h, d) { const [r, gg, b] = hex(h); return '#' + [r, gg, b].map(v => clamp(v + d).toString(16).padStart(2, '0')).join(''); }

/* =================================================================== a worker üzenetei */
function onWorker(m) {
  if (!G) return;
  if (m.t === 'own') { G.own.set(m.own); for (let c = 0; c < G.N; c++) paintCell(c); G.dx0 = 0; G.dy0 = 0; G.dx1 = G.W - 1; G.dy1 = G.H - 1; return; }
  if (m.t !== 'upd') return;
  G.lastUpd = performance.now();
  const ch = m.ch, own = G.own, W = G.W;
  // frissen elfoglalt mezők: rövid felvillanás (látszik, merre halad a front)
  const flash = G.phase === 'play' && ch.length < 40000 ? [] : null;
  for (let i = 0; i < ch.length; i += 2) { if (flash && ch[i + 1] && own[ch[i]] !== ch[i + 1]) flash.push(ch[i]); own[ch[i]] = ch[i + 1]; }
  for (let i = 0; i < ch.length; i += 2) { const c = ch[i]; paintCell(c); if (c % W) paintCell(c - 1); if (c % W < W - 1) paintCell(c + 1); if (c >= W) paintCell(c - W); if (c < G.N - W) paintCell(c + W); }
  if (flash && flash.length) { for (const c of flash) { const o = own[c], k = col(o); G.px[c] = (255 << 24) | (clamp(k[2] * .5 + 128) << 16) | (clamp(k[1] * .5 + 128) << 8) | clamp(k[0] * .5 + 128); } G.flash.push([performance.now(), flash]); }
  const prevPhase = G.phase; G.tick = m.tick; G.phase = m.phase; G.t0 = m.t0 || 0; G.pl = m.pl; G.u = m.u; if (m.lab) G.lab = m.lab;
  const me = G.pl[G.pid - 1];
  if (me) { const dt = (m.tick - (G.lastT || m.tick)); if (dt > 0) { G.grow = G.grow * .7 + (me.troops - G.lastTroop) / dt * TPS * .3; } G.lastT = m.tick; G.lastTroop = me.troops; }
  if (prevPhase === 'spawn' && G.phase === 'play') { banner(''); Snd.good(); if (me && me.spawned) center(me); }
  for (const e of m.ev) onEvent(e);
  if (m.hash && G.o.onHash) for (const [n, h] of m.hash) G.o.onHash(n, h);
  if (m.over && !G.over) { G.over = m.over; endGame(); }
  if (me && !me.alive && !G.dead && G.phase === 'play') { G.dead = true; endGame(); }
  if (G.o.onTick) G.o.onTick(m.tick);
}
function col(id) { let c = G.cols[id - 1]; if (!c) { const p = G.pl[id - 1]; c = G.cols[id - 1] = p && p.tribe ? tribeCol(id - 1) : pasztell(hex(SZINEK[(id - 1) % SZINEK.length])); } return c; }
/* zászlók: egy képben (zaszlo.png, 48×36-os kockák), a kódok sorrendje a zaszlo.json-ban */
const FLAG = { img: null, map: null };
(async () => { try { const v = (x => x ? '?v=' + x : '')(new URL(import.meta.url).searchParams.get('v')); const j = await (await fetch(new URL('./zaszlo.json' + v, import.meta.url))).json(); const im = new Image(); im.src = new URL('./zaszlo.png' + v, import.meta.url).href; await im.decode();
  FLAG.map = new Map(j.k.map((k, i) => [k, i])); FLAG.j = j; FLAG.img = im; FLAG.url = im.src; } catch (_) {} })();
function flagHtml(code) { if (!code || !FLAG.map || !FLAG.map.has(code)) return ''; const i = FLAG.map.get(code), j = FLAG.j, sc = 20 / j.w;
  return `<i class="flag" style="background-image:url(${FLAG.url});background-size:${j.cols * j.w * sc}px auto;background-position:-${(i % j.cols) * j.w * sc}px -${Math.floor(i / j.cols) * j.h * sc}px"></i>`; }
function drawFlag(code, x, y, w) { if (!code || !FLAG.img || !FLAG.map.has(code)) return false; const i = FLAG.map.get(code), j = FLAG.j; g.drawImage(FLAG.img, (i % j.cols) * j.w, Math.floor(i / j.cols) * j.h, j.w, j.h, x - w / 2, y - w * .375, w, w * .75); return true; }
function paintCell(c) {
  const o = G.own[c], W = G.W;
  if (!o) { G.px[c] = G.base[c]; } else {
    const cl = col(o), b = G.base[c];
    const x = c % W; let edge = false;
    if ((x > 0 && G.own[c - 1] !== o) || (x < W - 1 && G.own[c + 1] !== o) || (c >= W && G.own[c - W] !== o) || (c < G.N - W && G.own[c + W] !== o)) edge = true;
    let r, gg, bb;
    if (edge) { const k = o === G.pid ? .5 : .68; r = cl[0] * k; gg = cl[1] * k; bb = cl[2] * k; }
    else { const a = G.alt ? .3 : .8; r = (b & 255) * (1 - a) + cl[0] * a; gg = ((b >> 8) & 255) * (1 - a) + cl[1] * a; bb = ((b >> 16) & 255) * (1 - a) + cl[2] * a; }
    G.px[c] = (255 << 24) | (clamp(bb) << 16) | (clamp(gg) << 8) | clamp(r);
  }
  const x = c % W, y = (c / W) | 0; if (x < G.dx0) G.dx0 = x; if (x > G.dx1) G.dx1 = x; if (y < G.dy0) G.dy0 = y; if (y > G.dy1) G.dy1 = y;
}
function repaintAll() { for (let c = 0; c < G.N; c++) paintCell(c); }

/* =================================================================== események */
const nameOf = id => { const p = G.pl[id - 1]; return p ? p.name : 'semleges terület'; };
function logLine(html, cls, act) {
  const el = document.createElement('div'); el.className = cls || ''; el.innerHTML = html; if (act) act(el);
  const L = $('#logL'); L.prepend(el); while (L.children.length > 60) L.lastChild.remove();
}
function onEvent(e) {
  const me = G.pid, N = id => esc(nameOf(id)), bn = k => T(EP[k].n.toLowerCase());
  switch (e.k) {
    case 'start': logLine(T('A játék elindult. Foglalj területet!'), 'warn'); break;
    case 'atk': if (e.o === me) { logLine(T('⚔️ <b>{0}</b> megtámadott ({1})', { 0: N(e.p), 1: fmt(e.n) }), 'bad'); Snd.alarm(); }
      else if (e.p === me) logLine(T('⚔️ Támadás: {0} ({1})', { 0: e.o ? N(e.o) : T('semleges terület'), 1: fmt(e.n) }), '', el => retreatBtn(el, e)); break;
    case 'boat': if (e.o === me) { logLine(T('🚤 <b>{0}</b> hajóval közelít ({1})', { 0: N(e.p), 1: fmt(e.n) }), 'bad'); Snd.alarm(); } else if (e.p === me) logLine(T('🚤 Hajó úton: {0} ({1})', { 0: e.o ? N(e.o) : T('semleges part'), 1: fmt(e.n) })); break;
    case 'boatlost': if (e.p === me) logLine(T('🌊 A partraszállás elbukott.'), 'bad'); break;
    case 'sunk': if (e.p === me) logLine(T('⚓ Elsüllyedt egy hajód.'), 'bad'); G.fx.push({ k: 'splash', c: e.c, t: performance.now() }); Snd.splash(); break;
    case 'allyreq': if (e.b === me) { popCard(T('🤝 <b>{0}</b> szövetséget ajánl (5 perc)', { 0: N(e.a) }), [['Elfogad', 'go', () => send({ t: 'ally', o: e.a })], ['Elutasít', '']]); logLine(T('🤝 <b>{0}</b> szövetséget ajánl', { 0: N(e.a) }), 'warn', el => { const y = document.createElement('button'); y.className = 'b sm go'; y.textContent = T('Elfogad'); y.onclick = () => { send({ t: 'ally', o: e.a }); el.remove(); };
        const n = document.createElement('button'); n.className = 'b sm'; n.textContent = T('Elutasít'); n.onclick = () => el.remove(); el.append(y, n); }); Snd.click(); }
      else if (e.a === me) logLine(T('🤝 Szövetségi ajánlat elküldve: {0}', { 0: N(e.b) })); break;
    case 'allywarn': if (e.a === me || e.b === me) { const o = e.a === me ? e.b : e.a; popCard(T('⏳ A szövetséged {0} játékossal 30 mp múlva lejár', { 0: N(o) }), [['Meghosszabbítás', 'go', () => send({ t: 'ally', o })], ['Hagyjuk', '']], 25000); Snd.ping(); } break;
    case 'allyrenreq': if (e.b === me) popCard(T('🤝 {0} meghosszabbítaná a szövetséget', { 0: N(e.a) }), [['Elfogad', 'go', () => send({ t: 'ally', o: e.a })], ['Elutasít', '']]); break;
    case 'allyrenew': if (e.a === me || e.b === me) logLine(T('🤝 Szövetség meghosszabbítva: <b>{0}</b> (újabb 5 perc)', { 0: N(e.a === me ? e.b : e.a) }), 'good'); break;
    case 'allyend': if (e.a === me || e.b === me) { logLine(T('⌛ Lejárt a szövetség: <b>{0}</b>', { 0: N(e.a === me ? e.b : e.a) }), 'warn'); Snd.alarm(); } break;
    case 'join': logLine(T('👋 <b>{0}</b> csatlakozott a meccshez', { 0: N(e.p) }), 'good'); break;
    case 'ally': if (e.a === me || e.b === me) { logLine(T('🤝 Szövetség: <b>{0}</b>', { 0: N(e.a === me ? e.b : e.a) }), 'good'); Snd.good(); } break;
    case 'unally': if (e.b === me) { logLine(T('💔 <b>{0}</b> felbontotta a szövetséget – áruló!', { 0: N(e.a) }), 'bad'); Snd.alarm(); } else if (e.a === me) logLine(T('💔 Felbontottad a szövetséget: {0}. 30 mp-ig gyengébb a védelmed.', { 0: N(e.b) }), 'warn'); break;
    case 'donate': if (e.b === me) logLine(e.t ? T('🎁 <b>{0}</b> küldött: {1} katona', { 0: N(e.a), 1: fmt(e.t) }) : T('🎁 <b>{0}</b> küldött: {1} arany', { 0: N(e.a), 1: fmt(e.g) }), 'good'); break;
    case 'build': if (e.p === me) Snd.build(); break;
    case 'nuke': if (e.o === me) { logLine(T('☢️ <b>{0}</b> {1} indított rád!', { 0: N(e.p), 1: bn(e.b) }), 'bad'); Snd.alarm(); } else if (e.p === me) logLine(T('🚀 {0} elindítva.', { 0: T(EP[e.b].n) }));
      else logLine(T('🚀 {0}: {1} → {2}', { 0: N(e.p), 1: bn(e.b), 2: e.o ? N(e.o) : T('semleges') })); Snd.launch(); break;
    case 'boom': G.fx.push({ k: 'boom', c: e.c, r: e.r, t: performance.now() }, { k: 'mush', c: e.c, r: e.r, t: performance.now() }); Snd.boom(); break;
    case 'intercept': G.fx.push({ k: 'icpt', c: e.c, t: performance.now() }); if (e.p === me) logLine(T('☂️ Az esőpajzsod lelőtt egy bombát!'), 'good'); break;
    case 'trade': if (e.a === me || e.b === me) { G.tradeSum = (G.tradeSum || 0) + e.g; if (performance.now() - (G.tradeLog || 0) > 20000) { G.tradeLog = performance.now(); logLine(T('⛵ Kereskedelem: +{0} arany', { 0: fmt(G.tradeSum) }), 'good'); G.tradeSum = 0; Snd.coin(); } } break;
    case 'capture': if (e.p === me) { logLine(T('🏴 Elfogtad {0} kereskedőhajóját (+{1})', { 0: N(e.o), 1: fmt(e.g) }), 'good'); Snd.coin(); } else if (e.o === me) logLine(T('🏴 {0} elfogta egy kereskedőhajódat (−{1})', { 0: N(e.p), 1: fmt(e.g) }), 'bad'); G.fx.push({ k: 'splash', c: e.c, t: performance.now() }); break;
    case 'emb': if (e.b === me) logLine(T(e.on ? '🚫 {0} embargót hirdetett ellened' : '🚫 {0} feloldotta az embargót', { 0: N(e.a) }), e.on ? 'bad' : 'good'); else if (e.a === me) logLine(T(e.on ? '🚫 Embargó bevezetve: {0}' : '🚫 Embargó feloldva: {0}', { 0: N(e.b) })); break;
    case 'mark': { const P = G.pl[e.p - 1], mine = G.pl[G.pid - 1]; if (e.o && P && mine && (e.p === me || isFriend(e.p))) { logLine(e.p === me ? T('🎯 Célpontnak jelölted: <b>{0}</b>', { 0: N(e.o) }) : T('🎯 {0} célpontnak jelölte: <b>{1}</b>', { 0: esc(P.name), 1: N(e.o) }), 'warn'); if (e.p !== me) Snd.ping(); } break; }
    case 'dead': if (e.p === me || (e.tribe && e.by !== me)) break; if (e.by === me) { logLine(T('🏆 Kiejtetted: <b>{0}</b>', { 0: N(e.p) }), 'good'); Snd.good(); } else logLine(e.by ? T('☠️ {0} kiesett – {1} ejtette ki.', { 0: N(e.p), 1: N(e.by) }) : T('☠️ {0} kiesett.', { 0: N(e.p) })); break;
  }
}
/* felugró kártya: szövetségkérés, lejárat, meghosszabbítás (gombokkal, időzítő csíkkal) */
function popCard(html, btns, ms = 20000) {
  const el = document.createElement('div'); el.className = 'popc'; el.innerHTML = `<b>${html}</b><div class="row"></div><div class="tm"><i style="animation-duration:${ms}ms"></i></div>`;
  for (const [t, cls, f] of btns) { const b = document.createElement('button'); b.className = 'b sm ' + (cls || ''); b.textContent = T(t); b.onclick = () => { f && f(); el.remove(); }; el.querySelector('.row').append(b); }
  $('#pop').append(el); while ($('#pop').children.length > 3) $('#pop').firstChild.remove(); setTimeout(() => el.remove(), ms);
}
function retreatBtn(el, e) { /* az aktív támadás azonosítóját a következő frissítés hozza: a gomb a legutóbbi saját támadást vonja vissza ugyanarra a célpontra */
  const b = document.createElement('button'); b.className = 'b sm'; b.textContent = T('Visszavonás'); b.title = T('A támadó katonák 25%-a elvész');
  b.onclick = () => { const a = G.u.A.find(a => a[1] === G.pid && a[2] === e.o); if (a) send({ t: 'ret', a: a[0] }); b.remove(); }; el.append(b);
  setTimeout(() => b.remove(), 30000);
}
function isFriend(id) { const me = G.pl[G.pid - 1], p = G.pl[id - 1]; return !!(me && p && (me.allies.includes(id) || (G.cfg.teams > 1 && p.team === me.team))); }
export const PINGS = [['📍', 'Ide támadj!'], ['🛡️', 'Ide védj!'], ['⚠️', 'Figyelem!'], ['🚢', 'Hajók!']];
export function pingIn(from, c, k) {
  if (!G || G.muted.has(from) || !PINGS[k] || !(from === G.pid || isFriend(from))) return;
  G.pings.push({ c, k, t: performance.now(), from }); if (G.pings.length > 20) G.pings.shift();
  if (from !== G.pid) { logLine(T('{0} <b>{1}</b>: {2}', { 0: PINGS[k][0], 1: esc(nameOf(from)), 2: T(PINGS[k][1]) }), 'warn', el => { const b = document.createElement('button'); b.className = 'b sm'; b.textContent = T('Mutasd'); b.onclick = () => { G.ox = c % G.W - CW / G.s / 2; G.oy = ((c / G.W) | 0) - CH / G.s / 2; }; el.append(b); }); Snd.ping(); }
}
export function chatIn(from, m, to) {
  if (!G || G.muted.has(from)) return; const t = QUICK[m]; if (!t) return;
  const tt = T(t); logLine(to ? (to === G.pid ? T('💬 <b>{0}</b> (neked): {1}', { 0: esc(nameOf(from)), 1: esc(tt) }) : T('💬 <b>{0}</b> → {1}: {2}', { 0: esc(nameOf(from)), 1: esc(nameOf(to)), 2: esc(tt) })) : T('💬 <b>{0}</b>: {1}', { 0: esc(nameOf(from)), 1: esc(tt) }), 'warn');
  const lab = G.lab.find(l => l[0] === from); if (lab) G.fx.push({ k: 'bubble', x: lab[1], y: lab[2], txt: tt, t: performance.now() });
}

/* =================================================================== parancs küldése */
function send(cmd) { if (!G || G.o.replay) return; if (G.watch && !G.o.mp) return; G.o.send(cmd); if (G.o.tut) setTimeout(tutCheck, 50); }

/* =================================================================== rajz */
function frame(now) {
  if (!G) return; G.raf = requestAnimationFrame(frame);
  while (G.flash.length && now - G.flash[0][0] > 450) { const [, cells] = G.flash.shift(); for (const c of cells) paintCell(c); }
  if (G.dx1 >= 0) { G.octx.putImageData(G.img, 0, 0, G.dx0, G.dy0, G.dx1 - G.dx0 + 1, G.dy1 - G.dy0 + 1); G.dx0 = G.W; G.dy0 = G.H; G.dx1 = -1; G.dy1 = -1; }
  keysPan();
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = G.bg || '#05080e'; g.fillRect(0, 0, CW, CH);
  const s = G.s; g.imageSmoothingEnabled = s < 1;
  g.drawImage(G.off, -G.ox * s, -G.oy * s, G.W * s, G.H * s);
  const X = cx => (cx - G.ox) * s, Y = cy => (cy - G.oy) * s, W = G.W;
  // épületek
  if (s > .9) { g.textAlign = 'center'; g.textBaseline = 'middle'; const fs = Math.max(11, Math.min(26, s * 4.2)); g.font = fs + 'px system-ui,"Segoe UI Emoji",sans-serif';
    for (const [, ki, p, c] of G.u.U) { const x = X(c % W + .5), y = Y(((c / W) | 0) + .5); if (x < -30 || y < -30 || x > CW + 30 || y > CH + 30) continue;
      const cl = col(p), R = fs * .62, vil = `rgb(${cl.map(v => Math.round(v * .45 + 140))})`; g.fillStyle = `rgb(${cl.map(v => Math.round(v * .5))})`; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = vil; g.lineWidth = Math.max(1.2, R * .14); g.stroke();
      jel(ki, x, y, R * .6, vil); } }
  else { for (const [, ki, p, c] of G.u.U) { if (ki < 4) continue; const cl = col(p); g.fillStyle = `rgb(${cl[0]},${cl[1]},${cl[2]})`; g.fillRect(X(c % W) - 2, Y((c / W) | 0) - 2, 5, 5); } }
  // iszap: a bombák helyén egy ideig nehezebb terep
  for (const [mx, my, mr, until] of G.u.D || []) { const left = (until - G.tick) / 1200; if (left <= 0) continue;
    { const ph = (now / 1000) % 2; g.strokeStyle = `rgba(160,200,235,${.35 * Math.min(1, left * 2) * (1 - ph / 2)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(X(mx + .5), Y(my + .5), mr * s * (.3 + ph * .35), 0, 7); g.stroke(); } g.fillStyle = `rgba(92,70,40,${.35 * Math.min(1, left * 2)})`; g.beginPath(); g.arc(X(mx + .5), Y(my + .5), mr * s, 0, 7); g.fill(); }
  // folyó- és városnevek (a nagyítástól függően egyre több)
  drawPlaceNames(X, Y, s);
  // kereskedőhajók
  for (const [, p, c] of G.u.T || []) { const x = X(c % W + .5), y = Y(((c / W) | 0) + .5), cl = col(p), r = Math.max(2.5, s * 1.1);
    g.fillStyle = '#f2e3b0'; g.strokeStyle = `rgb(${cl[0]},${cl[1]},${cl[2]})`; g.lineWidth = 1.5; g.beginPath(); g.rect(x - r, y - r * .6, r * 2, r * 1.2); g.fill(); g.stroke(); }
  // pingek
  G.pings = G.pings.filter(pg => { const a = (now - pg.t) / 1000; if (a > 6) return false; const x = X(pg.c % W + .5), y = Y(((pg.c / W) | 0) + .5);
    g.strokeStyle = `rgba(255,226,154,${1 - a / 6})`; g.lineWidth = 2.5; for (let k = 0; k < 2; k++) { const rr2 = ((a * 26 + k * 13) % 26) + 4; g.beginPath(); g.arc(x, y, rr2, 0, 7); g.stroke(); }
    g.font = '22px system-ui,"Segoe UI Emoji"'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(PINGS[pg.k][0], x, y - 6); return true; });
  // hajók
  for (const [, p, c, tr] of G.u.B) { const x = X(c % W + .5), y = Y(((c / W) | 0) + .5), cl = col(p), r = Math.max(4, s * 1.6);
    g.fillStyle = `rgb(${cl[0]},${cl[1]},${cl[2]})`; g.strokeStyle = '#000'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, r * 1.5, r * .8, 0, 0, 7); g.fill(); g.stroke();
    if (s > 1.2) { g.font = '700 11px Inter'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(fmt(tr), x, y - r - 6); } }
  // bombák röptükben
  const tk = G.tick + Math.min(1, (now - (G.lastUpd || now)) / (100 / (G.speed || 1)));
  for (const [, ki, p, from, to, t0, t1] of G.u.M) { const u = Math.max(0, Math.min(1, (tk - t0) / (t1 - t0))), fx = from % W, fy = (from / W) | 0, tx = to % W, ty = (to / W) | 0;
    const d = Math.hypot(tx - fx, ty - fy), x = fx + (tx - fx) * u, y = fy + (ty - fy) * u - Math.sin(u * Math.PI) * d * .25;
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.setLineDash([4, 6]); g.lineWidth = 1; g.beginPath(); g.moveTo(X(fx), Y(fy)); g.quadraticCurveTo(X((fx + tx) / 2), Y((fy + ty) / 2 - d * .5), X(tx), Y(ty)); g.stroke(); g.setLineDash([]);
    g.fillStyle = p === G.pid ? '#ffe29a' : '#ff5a4d'; g.beginPath(); g.arc(X(x), Y(y), 4, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,90,77,.6)'; g.beginPath(); g.arc(X(tx + .5), Y(ty + .5), EPULET[ki].r * s, 0, 7); g.stroke(); }
  // effektek
  G.fx = G.fx.filter(f => { const a = (now - f.t) / 1000;
    if (f.k === 'mush') { // vízgomba: felszálló vízoszlop és gombafej, ami szétterül és elhalványul
      if (a > 3.2) return false; const x = X(f.c % W + .5), y = Y(((f.c / W) | 0) + .5), R0 = Math.max(10, f.r * s), up = Math.min(1, a / .9), fade = a < 2 ? 1 : 1 - (a - 2) / 1.2, H0 = R0 * 1.6 * up;
      const gr = g.createLinearGradient(x, y - H0, x, y); gr.addColorStop(0, `rgba(235,245,255,${.85 * fade})`); gr.addColorStop(1, `rgba(120,190,240,${.6 * fade})`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - R0 * .18, y); g.quadraticCurveTo(x - R0 * .12, y - H0 * .6, x - R0 * .22, y - H0); g.lineTo(x + R0 * .22, y - H0); g.quadraticCurveTo(x + R0 * .12, y - H0 * .6, x + R0 * .18, y); g.fill();
      for (let k = 0; k < 5; k++) { const ang = k / 5 * 6.283 + a, rr2 = R0 * (.35 + .25 * up) * (1 + a * .15); g.fillStyle = `rgba(${225 - k * 8},${238 - k * 5},255,${.75 * fade})`; g.beginPath(); g.ellipse(x + Math.cos(ang) * rr2 * .35, y - H0 - Math.sin(ang) * rr2 * .12, rr2 * .55, rr2 * .32, 0, 0, 7); g.fill(); }
      g.strokeStyle = `rgba(255,255,255,${.6 * (1 - Math.min(1, a / 1.2))})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, R0 * (.4 + a * 1.1), R0 * (.4 + a * 1.1) * .45, 0, 0, 7); g.stroke(); return true; }
    if (f.k === 'boom') { if (a > 1.6) return false; const x = X(f.c % W + .5), y = Y(((f.c / W) | 0) + .5), r = f.r * s * (0.3 + a * .8);
      g.fillStyle = `rgba(120,200,255,${.55 * (1 - a / 1.6)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = `rgba(255,255,255,${.8 * (1 - a / 1.6)})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r * 1.15, 0, 7); g.stroke(); return true; }
    if (f.k === 'icpt' || f.k === 'splash') { if (a > .8) return false; const x = X(f.c % W + .5), y = Y(((f.c / W) | 0) + .5); g.strokeStyle = `rgba(190,230,255,${1 - a / .8})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6 + a * 30, 0, 7); g.stroke(); return true; }
    if (f.k === 'bubble') { if (a > 4) return false; const x = X(f.x), y = Y(f.y) - 26; g.font = '700 13px Inter'; const w = g.measureText(f.txt).width + 16; g.fillStyle = `rgba(14,21,34,${.92 * Math.min(1, 4 - a)})`; rr(x - w / 2, y - 13, w, 24, 10); g.fill(); g.fillStyle = `rgba(255,226,154,${Math.min(1, 4 - a)})`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.txt, x, y); return true; }
    return false; });
  // nevek és létszámok
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const marked = new Set(G.pl.filter(q => q.mark && (q.id === G.pid || isFriend(q.id))).map(q => q.mark));
  let lead = 0, lt = 0; for (const q of G.pl) if (q.alive && q.tiles > lt) { lt = q.tiles; lead = q.id; }
  for (const [id, lx, ly] of G.lab) { const p = G.pl[id - 1]; if (!p || !p.alive) continue;
    if (marked.has(id)) { const x = X(lx), y = Y(ly); g.font = '26px system-ui,"Segoe UI Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🎯', x, y - Math.max(22, Math.min(60, Math.sqrt(p.tiles) * .32 * s)) - 12); } const sz = Math.max(2.5, Math.min(60, Math.sqrt(p.tiles) * .32)) * s; if (sz < (p.tribe ? 15 : 8)) continue;
    const x = X(lx), y = Y(ly); if (x < -300 || y < -150 || x > CW + 300 || y > CH + 150) continue; let nm = p.name; if (nm.length > 22) nm = nm.slice(0, 21) + '…';
    const fs = Math.min(72, sz * .62, sz * 5.2 / Math.max(5, nm.length));
    g.font = `600 ${fs}px Inter,sans-serif`;
    const pre = (p.allies.includes(G.pid) ? '🤝 ' : '') + (p.traitor ? '💔 ' : '');
    if (id === lead && G.phase === 'play' && fs >= 7) { const k = fs * .55, ky = y - fs * 1.25; g.fillStyle = 'rgba(232,214,74,.92)'; g.beginPath(); g.moveTo(x - k, ky + k * .6); g.lineTo(x - k, ky - k * .5); g.lineTo(x - k * .45, ky); g.lineTo(x, ky - k * .8); g.lineTo(x + k * .45, ky); g.lineTo(x + k, ky - k * .5); g.lineTo(x + k, ky + k * .6); g.closePath(); g.fill(); }
    if (p.flag && fs >= 9) { const tw = g.measureText(pre + nm).width; drawFlag(p.flag, x - tw / 2 - fs * .75, y - fs * .5, fs * 1.1); }
    g.fillStyle = 'rgba(0,0,0,.86)'; g.fillText(pre + nm, x, y - fs * .5);
    g.font = `600 ${fs * .9}px Inter,sans-serif`; g.fillText(fmt(p.troops), x, y + fs * .5); }
  // hatótávok: az Esőpajzs köre, ha épp ilyet raksz le (a meglévő sajátokkal együtt), vagy ha egy pajzs fölött áll a kurzor
  { const kor = (cx, cy, r, er) => { g.beginPath(); g.arc(X(cx) + s / 2, Y(cy) + s / 2, r * s, 0, 7); g.fillStyle = er ? 'rgba(108,198,255,.10)' : 'rgba(108,198,255,.05)'; g.fill(); g.setLineDash([8, 6]); g.lineWidth = er ? 2 : 1.5; g.strokeStyle = er ? 'rgba(160,220,255,.9)' : 'rgba(160,220,255,.55)'; g.stroke(); g.setLineDash([]); };
    const PI = EP.pajzs.i, R = EP.pajzs.hat, hx = G.hover % W, hy = (G.hover / W) | 0, rak = G.sel === 'pajzs' && G.phase === 'play';
    if (G.u) for (const u of G.u.U) if (u[1] === PI) { const ux = u[3] % W, uy = (u[3] / W) | 0, alatta = G.hover >= 0 && (ux - hx) ** 2 + (uy - hy) ** 2 <= 9;
      if (alatta || (rak && u[2] === G.pid)) kor(ux, uy, R, alatta); }
    if (rak && G.hover >= 0) kor(hx, hy, R, true); }
  // kurzor: lerakás / építés
  if (G.hover >= 0) { const c = G.hover, x = X(c % W), y = Y((c / W) | 0);
    if (G.phase === 'spawn') { const ok = G.map.ter[c] >= 2 && !G.own[c]; g.strokeStyle = ok ? '#5ee08a' : '#ff5a4d'; g.lineWidth = 2; g.beginPath(); g.arc(x + s / 2, y + s / 2, 4.5 * s, 0, 7); g.stroke(); }
    else if (G.sel) { const e = EP[G.sel], ok = canBuildHere(G.sel, c); g.strokeStyle = ok ? '#5ee08a' : '#ff5a4d'; g.lineWidth = 2; g.beginPath(); g.arc(x + s / 2, y + s / 2, Math.max(8, (e.bomba ? e.r : 2) * s), 0, 7); g.stroke();
      g.font = '18px system-ui,"Segoe UI Emoji"'; g.fillText(e.ikon, x + s / 2, y + s / 2 - Math.max(16, (e.bomba ? e.r : 2) * s) - 8); } }
  if (now - G.lastHud > 200) { G.lastHud = now; hud(); const me = G.pl[G.pid - 1];
    if (me) Snd.tension(G.u.A.some(a => a[2] === G.pid) || G.u.M.length ? 1 : G.u.A.some(a => a[1] === G.pid && a[2]) ? .5 : 0);
    if (G.o.tut) tutCheck(); if (G.o.replay) replayBar(); }
}
/* az épületek egyszínű jelei a körjelvényben (r: a jel fél mérete) */
function jel(ki, x, y, r, szin) {
  g.fillStyle = szin; g.strokeStyle = szin; g.lineWidth = Math.max(1.2, r * .28); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  if (ki === 0) { g.rect(x - r, y - r * .2, r * .6, r * 1.2); g.rect(x - r * .3, y - r, r * .6, r * 2); g.rect(x + r * .4, y - r * .5, r * .6, r * 1.5); g.fill(); }
  else if (ki === 1) { g.moveTo(x - r, y + r); g.lineTo(x - r, y - r * .9); g.lineTo(x - r * .55, y - r * .9); g.lineTo(x - r * .55, y - r * .1); g.lineTo(x, y - r * .5); g.lineTo(x, y - r * .1); g.lineTo(x + r * .55, y - r * .5); g.lineTo(x + r * .55, y - r * .1); g.lineTo(x + r, y - r * .5); g.lineTo(x + r, y + r); g.closePath(); g.fill(); }
  else if (ki === 2) { g.arc(x, y - r * .75, r * .25, 0, 7); g.moveTo(x, y - r * .5); g.lineTo(x, y + r); g.moveTo(x - r * .5, y - r * .2); g.lineTo(x + r * .5, y - r * .2); g.moveTo(x - r * .9, y + r * .2); g.quadraticCurveTo(x - r * .7, y + r, x, y + r); g.quadraticCurveTo(x + r * .7, y + r, x + r * .9, y + r * .2); g.stroke(); }
  else if (ki === 3) { g.moveTo(x, y - r); g.lineTo(x + r * .9, y - r * .6); g.quadraticCurveTo(x + r * .9, y + r * .5, x, y + r); g.quadraticCurveTo(x - r * .9, y + r * .5, x - r * .9, y - r * .6); g.closePath(); g.fill(); }
  else if (ki === 4) { g.moveTo(x, y - r * 1.1); g.quadraticCurveTo(x + r * .55, y - r * .4, x + r * .4, y + r * .5); g.lineTo(x + r * .85, y + r); g.lineTo(x - r * .85, y + r); g.lineTo(x - r * .4, y + r * .5); g.quadraticCurveTo(x - r * .55, y - r * .4, x, y - r * 1.1); g.fill(); }
  else if (ki === 5) { g.arc(x, y - r * .1, r, Math.PI, 0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x, y - r * .1); g.lineTo(x, y + r * .8); g.quadraticCurveTo(x, y + r * 1.1, x - r * .35, y + r * .9); g.stroke(); }
  else { g.moveTo(x - r, y + r * .1); g.lineTo(x + r, y + r * .1); g.lineTo(x + r * .65, y + r * .8); g.lineTo(x - r * .65, y + r * .8); g.closePath(); g.rect(x - r * .45, y - r * .55, r * .9, r * .6); g.rect(x - r * .1, y - r, r * .2, r * .45); g.fill(); }
}
function drawPlaceNames(X, Y, s) {
  const L = G.labels; if (!L) return; g.textAlign = 'center'; g.textBaseline = 'middle';
  // folyók: dőlt kék felirat a folyásirányban
  if (s > .7) { g.font = `italic 600 ${Math.min(15, 9 + s * 1.5)}px Inter,sans-serif`; g.fillStyle = 'rgba(36,84,140,.7)';
    for (const [n, x, y, a] of L.f) { const sx = X(x), sy = Y(y); if (sx < -80 || sy < -20 || sx > CW + 80 || sy > CH + 20) continue; g.save(); g.translate(sx, sy); g.rotate(a || 0); g.fillText(n, 0, -6); g.restore(); } }
  // városok: a nagyítással egyre több (a lista népesség szerint rendezett)
  const n = Math.floor(Math.min(L.v.length, s < .8 ? 0 : s < 1.5 ? 12 : s < 3 ? 35 : s < 6 ? 70 : 120));
  if (!n) return; g.font = `600 ${Math.min(13, 9 + s)}px Inter,sans-serif`;
  for (let i = 0; i < n; i++) { const [nm, x, y] = L.v[i], sx = X(x + .5), sy = Y(y + .5); if (sx < -60 || sy < -20 || sx > CW + 60 || sy > CH + 20) continue;
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(sx, sy, 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(sx, sy, 1.6, 0, 7); g.fill();
    g.fillStyle = 'rgba(20,28,40,.62)'; g.fillText(nm, sx, sy - 10); }
}
function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function center(p) { const l = G.lab.find(l => l[0] === p.id); if (!l) return; G.s = Math.max(G.s, 2.2); G.ox = l[1] - CW / G.s / 2; G.oy = l[2] - CH / G.s / 2; }

/* =================================================================== felület */
function buildBar() {
  $('#build').innerHTML = EPULET.map((e, i) => `<button class="bb${e.bomba && !G.cfg.bombs ? ' hid' : ''}" data-k="${e.k}" title="${esc(T('{0} – {1} ({2})', { 0: T(e.n), 1: T(e.le), 2: (i + 1) % 10 }))}"><em>${(i + 1) % 10}</em><i>${e.ikon}</i><s></s></button>`).join('');
}
$('#build').onclick = e => { const b = e.target.closest('[data-k]'); if (!b || !G) return; selBuild(b.dataset.k); };
function selBuild(k) { if (!G) return; if (EP[k].bomba && !G.cfg.bombs) return; G.sel = G.sel === k ? null : k; Snd.click(); hud(); }
function priceOf(p, k) { const e = EP[k]; if (e.bomba) return e.ar; const n = p.cnt[k] || 0; return Math.floor(e.ar * Math.min(e.max, 1 + n * e.skala)); }
function canBuildHere(k, c) {
  const me = G.pl[G.pid - 1]; if (!me || !me.alive) return false; const e = EP[k], W = G.W; if (me.gold < priceOf(me, k)) return false;
  if (e.bomba) { if (!me.cnt.silo) return false; const o = G.own[c]; return !(o && (me.allies.includes(o) || (G.cfg.teams > 1 && G.pl[o - 1].team === me.team))); }
  const x = c % W, y = (c / W) | 0;
  if (e.viz) return G.map.ter[c] === 1 && G.u.U.some(u => u[1] === EP.kikoto.i && u[2] === G.pid && (u[3] % W - x) ** 2 + (((u[3] / W) | 0) - y) ** 2 <= 900);
  if (G.own[c] !== G.pid || G.map.ter[c] < 2) return false;
  if (e.part) { let sh = false; for (const d of [c - 1, c + 1, c - W, c + W]) if (d >= 0 && d < G.N && G.map.ter[d] === 1) sh = true; if (!sh) return false; }
  return !G.u.U.some(u => Math.abs(u[3] % W - x) <= 4 && Math.abs(((u[3] / W) | 0) - y) <= 4);
}
function txt(sel, v) { const e = $(sel); if (e && e.textContent !== v) e.textContent = v; }
function hud() {
  if (!G) return; const me = G.pl[G.pid - 1];
  // ranglista
  const alive = G.pl.filter(p => p.spawned || G.phase === 'spawn'); let rows;
  if (G.cfg.teams > 1) { const TM = {}; for (const p of G.pl) { if (p.tribe) continue; const t = TM[p.team] || (TM[p.team] = { tiles: 0, troops: 0, gold: 0, n: 0 }); if (p.alive) { t.tiles += p.tiles; t.troops += p.troops; t.gold += p.gold; t.n++; } }
    rows = Object.entries(TM).sort((a, b) => b[1].tiles - a[1].tiles).map(([t, v], i) => `<tr class="${me && +t === me.team ? 'me' : ''}"><td>${i + 1}</td><td><i style="background:${CSAPAT_SZIN[t % 4]}"></i>${T(CSAPAT_NEV[t % 4] + ' csapat ({0})', { 0: v.n })}</td><td>${(v.tiles * 100 / landCount()).toFixed(1)}%</td><td>${fmt(v.gold)}</td><td>${fmt(v.troops)}</td></tr>`).join('');
    const mine = [...G.pl].filter(p => me && p.team === me.team && p.alive).sort((a, b) => b.tiles - a.tiles).slice(0, 6);
    rows += mine.map(p => `<tr class="${p.id === G.pid ? 'me' : ''}"><td></td><td>${p.flag ? flagHtml(p.flag) : `<i style="background:rgb(${col(p.id)})"></i>`}${esc(p.name)}</td><td>${(p.tiles * 100 / landCount()).toFixed(1)}%</td><td>${fmt(p.gold)}</td><td>${fmt(p.troops)}</td></tr>`).join('');
  } else {
    const K = G.lbSort, s = [...alive].sort((a, b) => (b.alive - a.alive) || b[K] - a[K] || b.tiles - a.tiles), top = s.slice(0, G.lbAll ? 20 : 5); if (me && !top.includes(me)) top.push(me);
    rows = top.map(p => `<tr class="${p.id === G.pid ? 'me' : ''}${p.alive ? '' : ' dead'}"><td>${s.indexOf(p) + 1}</td><td>${p.flag ? flagHtml(p.flag) : `<i style="background:rgb(${col(p.id)})"></i>`}${esc(p.name)}</td><td>${(p.tiles * 100 / landCount()).toFixed(1)}%</td><td>${fmt(p.gold)}</td><td>${fmt(p.troops)}</td></tr>`).join('');
  }
  $('#lbTab').innerHTML = `<tr><th>#</th><th>${G.cfg.teams > 1 ? 'Csapat' : 'Játékos'}</th><th data-s="tiles" class="${G.lbSort === 'tiles' ? 'on' : ''}">${T('Terület')}${G.lbSort === 'tiles' ? ' ↓' : ''}</th><th data-s="gold" class="${G.lbSort === 'gold' ? 'on' : ''}">${T('Arany')}${G.lbSort === 'gold' ? ' ↓' : ''}</th><th data-s="troops" class="${G.lbSort === 'troops' ? 'on' : ''}">${T('Katona')}${G.lbSort === 'troops' ? ' ↓' : ''}</th></tr>` + rows; $('#lbMore').textContent = G.lbAll ? '−' : '+';
  // saját adatok
  // csak a ténylegesen változott értéket írjuk át (különben az eszközsáv minden frissítéskor újrarajzolódik és villog)
  if (me) { txt('#sGold', fmt(me.gold)); txt('#sTroop', fmt(me.troops) + ' / ' + fmt(me.max));
    if (G.grow > 0) G.growT = G.tick; txt('#sGrow', G.grow > 0 || G.tick - (G.growT || 0) < TPS * 2 ? '(+' + fmt(Math.max(0, G.grow)) + ')' : '');
    const fw = Math.round(Math.min(100, me.troops / Math.max(1, me.max) * 100)) + '%', f = $('#sTroopF'); if (f.style.width !== fw) f.style.width = fw; txt('#sAtk', fmt(me.troops * G.ratio / 100)); slidePaint(me);
    for (const b of document.querySelectorAll('.bb')) { const k = b.dataset.k, pr = priceOf(me, k), s = b.querySelector('s'), off = me.gold < pr || !!(EP[k].bomba && !me.cnt.silo), on = G.sel === k, ft = fmt(pr);
      if (s.textContent !== ft) s.textContent = ft; if (b.classList.contains('off') !== off) b.classList.toggle('off', off); if (b.classList.contains('on') !== on) b.classList.toggle('on', on); } }
  // óra
  const sec = G.phase === 'play' ? Math.floor((G.tick - G.t0) / TPS) : 0; $('#clock').textContent = G.phase === 'spawn' ? (G.cfg.spawnTicks ? T('Kezdés: {0} mp', { 0: Math.max(0, Math.ceil((G.cfg.spawnTicks - G.tick) / TPS)) }) : T('Bázis lerakása')) : Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  $('#hPause').textContent = G.paused ? '▶' : '⏸'; $('#hSpeed').textContent = G.speed + '×';
  info();
}
let _land = 0; function landCount() { if (!_land || _land.m !== G.map) { let n = 0; for (const t of G.map.ter) if (t >= 2) n++; _land = { n, m: G.map }; } return _land.n; }
function relOf(p) { const me = G.pl[G.pid - 1]; if (p.id === G.pid) return '';
  if (me && (me.allies.includes(p.id) || (G.cfg.teams > 1 && !p.tribe && p.team === me.team))) return `<span style="color:#5ee08a">${T('Szövetséges')}</span>`;
  if (p.traitor) return `<span style="color:#ff5a4d">${T('Áruló')}</span>`;
  if (p.tribe) return T('Semleges');
  return G.u.A.some(a => (a[1] === p.id && a[2] === G.pid) || (a[1] === G.pid && a[2] === p.id)) ? `<span style="color:#ff8a7a">${T('Ellenséges')}</span>` : T('Semleges'); }
function kindOf(p) { return T(p.id === G.pid ? 'Te' : p.tribe ? 'Bot' : !p.bot ? 'Ember' : p.human ? 'Bot (kilépett játékos)' : 'Nemzet (' + DIFF[p.diff] + ')'); }
function info() {
  const id = G.hover >= 0 ? G.own[G.hover] : 0, el = $('#info');
  if (!id) { if (G.hover >= 0 && G.phase === 'play' && G.map.ter[G.hover] >= 2) { el.hidden = false; el.innerHTML = `<h3>${T('Semleges terület')}</h3><div class="kv"><span>${T('Terep')}</span><b>${T(['', '', 'síkság', 'domb', 'hegy', 'folyó'][G.map.ter[G.hover]])}</b></div>`; } else el.hidden = true; return; }
  const p = G.pl[id - 1]; if (!p) { el.hidden = true; return; } el.hidden = false;
  const atk = G.u.A.filter(a => a[1] === id).reduce((s, a) => s + a[3], 0), c = p.cnt;
  const me2 = G.pl[G.pid - 1], at = me2 && me2.allyT ? me2.allyT[p.id] : null, atx = at != null ? `<div class="kv"><span>${T('Szövetség lejár')}</span><b style="color:#5ee08a">${Math.floor(at / TPS / 60)}:${String(Math.floor(at / TPS) % 60).padStart(2, '0')}</b></div>` : '';
  el.innerHTML = `<h3>${flagHtml(p.flag)}${esc(p.name)}</h3>${atx}
    <div class="kv"><span>${kindOf(p)}</span><b>${relOf(p)}</b></div>
    ${G.cfg.teams > 1 && !p.tribe ? `<div class="kv"><span>${T('Csapat')}</span><b style="color:${CSAPAT_SZIN[p.team % 4]}">${T(CSAPAT_NEV[p.team % 4])}</b></div>` : ''}
    <div class="kv"><span>${T('Terület')}</span><b>${(p.tiles * 100 / landCount()).toFixed(2)}%</b></div>
    <div class="kv"><span>${T('Katona')}</span><b>${fmt(p.troops)}</b></div>
    <div class="kv"><span>${T('Támadó katona')}</span><b style="color:#ff6b5e">${fmt(atk)}</b></div>
    <div class="goldbox">💰 ${fmt(p.gold)}</div>
    <div class="grid">${EPULET.filter(e => !e.bomba).map(e => `<span title="${esc(T(e.n))}">${e.ikon} ${c[e.k] || 0}</span>`).join('')}</div>`;
}
function banner(t) { const b = $('#banner'); b.hidden = !t; b.textContent = t || ''; }
export function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }

/* =================================================================== bevitel */
const keys = new Set(); let drag = null, pinch = null, lpT = 0;
const cellAt = (sx, sy) => { const x = Math.floor(sx / G.s + G.ox), y = Math.floor(sy / G.s + G.oy); return x < 0 || y < 0 || x >= G.W || y >= G.H ? -1 : y * G.W + x; };
function zoomAt(sx, sy, f) { const ns = Math.max(.25, Math.min(40, G.s * f)); const wx = sx / G.s + G.ox, wy = sy / G.s + G.oy; G.s = ns; G.ox = wx - sx / ns; G.oy = wy - sy / ns; }
cv.addEventListener('wheel', e => { if (!G) return; e.preventDefault(); zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * .0015)); }, { passive: false });
cv.addEventListener('contextmenu', e => { e.preventDefault(); if (G) openRad(e.clientX, e.clientY, cellAt(e.offsetX, e.offsetY)); });
const ptrs = new Map();
cv.addEventListener('pointerdown', e => { if (!G) return; cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); $('#ctx').hidden = true; $('#qc').hidden = true; $('#rad').hidden = true; $('#rbuild').hidden = true;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: G.s }; drag = null; clearTimeout(lpT); return; }
  if (e.button === 2) return;
  drag = { x: e.clientX, y: e.clientY, ox: G.ox, oy: G.oy, moved: e.button === 1, btn: e.button };
  if (e.pointerType === 'touch') { clearTimeout(lpT); lpT = setTimeout(() => { if (drag && !drag.moved) { drag = null; openRad(e.clientX, e.clientY, cellAt(e.clientX, e.clientY)); } }, 550); } });
cv.addEventListener('pointermove', e => { if (!G) return; if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, (pinch.s * d / pinch.d) / G.s); return; }
  G.hover = cellAt(e.offsetX, e.offsetY);
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && dx * dx + dy * dy > 36) { drag.moved = true; clearTimeout(lpT); } if (drag.moved) { G.ox = drag.ox - dx / G.s; G.oy = drag.oy - dy / G.s; } } });
const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; clearTimeout(lpT); if (!G || !drag) return; const d = drag; drag = null; if (d.moved || d.btn !== 0 || e.type === 'pointercancel') return; click(cellAt(e.offsetX, e.offsetY)); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', () => { if (G) G.hover = -1; });

function click(c) {
  if (c < 0 || !G || G.o.replay) return; const me = G.pl[G.pid - 1]; if (!me) return;
  if (G.phase === 'spawn') { if (G.map.ter[c] >= 2 && !G.own[c]) { send({ t: 'spawn', c }); banner(G.o.mp ? T('Kezdőhely kiválasztva – a meccs hamarosan indul (még áthelyezheted).') : ''); Snd.click(); } else toast(T('Ide nem lehet – válassz szabad szárazföldet.')); return; }
  if (!me.alive) return;
  if (G.sel) { const k = G.sel; if (!canBuildHere(k, c)) { toast(T(me.gold < priceOf(me, k) ? 'Nincs elég aranyad.' : EP[k].bomba ? 'Bombához rakétasiló kell (szövetségesre nem lőhetsz).' : EP[k].viz ? 'Öntözőhajót a saját kikötőd közelében, vízre lehet tenni.' : EP[k].part ? 'Kikötőt a saját partodra lehet építeni.' : 'Ide nem lehet építeni (saját terület, 4 mezőnyi hely kell).')); return; }
    send({ t: 'build', k, c }); if (!keys.has('Shift')) G.sel = null; return; }
  const o = G.own[c]; if (o === G.pid) return;
  if (G.map.ter[c] < 2) return;
  if (o && (me.allies.includes(o) || (G.cfg.teams > 1 && G.pl[o - 1].team === me.team))) { toast(T('Szövetségest nem támadhatsz.')); return; }
  send({ t: 'atk', c, r: G.ratio }); Snd.click();
}
function arulas(o) { popCard(esc(T('Biztosan felbontod? 30 mp-ig gyengébb lesz a védelmed, és a botok árulónak tartanak.')), [['Felbontás', 'bad', () => send({ t: 'unally', o })], ['Mégse']], 12000); }
/* Körmenü: középen a fő művelet (támadás, szövetségesnél katonaküldés), körben építés, adatok, hajó, szövetség. */
const RSZ = { tamad: '#c9453f', kuld: '#2fb58a', epit: '#d9c53c', arany: '#c9a53a', info: '#6c7d94', hajo: '#3f6fc4', szov: '#3fa45b', arul: '#b5475a' };
function openRad(x, y, c) {
  if (c < 0 || !G || G.phase !== 'play' || G.o.replay) return; const me = G.pl[G.pid - 1]; if (!me || !me.alive) return;
  const o = G.own[c], p = o ? G.pl[o - 1] : null, sajat = o === G.pid, fold = G.map.ter[c] >= 2;
  const team = p && G.cfg.teams > 1 && p.team === me.team, ally = p && !sajat && (me.allies.includes(o) || team);
  const epitheto = EPULET.some(e => (!e.bomba || G.cfg.bombs) && canBuildHere(e.k, c));
  // [szelet, szín, jel, engedélyezve, művelet]
  const S = [
    ['bal', ally ? RSZ.arany : RSZ.epit, ally ? '💰' : '🔨', ally ? me.gold > 0 : epitheto, ally ? () => send({ t: 'donate', o, g: 1, r: G.donG }) : () => openBuild(x, y, c)],
    ['fent', RSZ.info, 'ℹ️', true, () => openCtx(x, y, c)],
    ['jobb', RSZ.hajo, '🚢', fold && !sajat && !ally, () => send({ t: 'atk', c, r: G.ratio })],
    ['lent', ally ? RSZ.arul : RSZ.szov, ally ? '💔' : '🤝', !!p && !sajat && (ally ? !team : !me.req.includes(o)), ally ? () => arulas(o) : () => send({ t: 'ally', o })],
    ['kozep', ally ? RSZ.kuld : RSZ.tamad, ally ? '🎁' : '⚔️', ally ? true : fold && !sajat, ally ? () => send({ t: 'donate', o, r: G.donT }) : () => send({ t: 'atk', c, r: G.ratio })]
  ];
  const ir = 44, or = 104, P = a => [Math.cos(a) * 1, Math.sin(a) * 1], iv = (a0, a1) => { const [c0, s0] = P(a0), [c1, s1] = P(a1); return `M${c0 * ir},${s0 * ir}L${c0 * or},${s0 * or}A${or},${or} 0 0 1 ${c1 * or},${s1 * or}L${c1 * ir},${s1 * ir}A${ir},${ir} 0 0 0 ${c0 * ir},${s0 * ir}Z`; };
  const szog = { fent: -Math.PI / 2, jobb: 0, lent: Math.PI / 2, bal: Math.PI };
  const el = $('#rad'); el.innerHTML = `<svg viewBox="-112 -112 224 224">` + S.map(([k, szin, jl, ok], i) => k === 'kozep'
    ? `<g data-i="${i}" class="${ok ? '' : 'ki'}"><circle r="38" fill="${szin}"/><text y="1" font-size="30">${jl}</text></g>`
    : `<g data-i="${i}" class="${ok ? '' : 'ki'}"><path d="${iv(szog[k] - Math.PI / 4 + .035, szog[k] + Math.PI / 4 - .035)}" fill="${szin}"/><text x="${Math.cos(szog[k]) * 74}" y="${Math.sin(szog[k]) * 74 + 1}" font-size="28">${jl}</text></g>`).join('') + `</svg>`;
  el.onclick = e => { const t = e.target.closest('[data-i]'); if (!t || t.classList.contains('ki')) return; el.hidden = true; Snd.click(); S[+t.dataset.i][4](); };
  el.hidden = false; el.style.left = Math.max(116, Math.min(innerWidth - 116, x)) + 'px'; el.style.top = Math.max(116, Math.min(innerHeight - 116, y)) + 'px';
}
/* építési menü a körmenüből: ide építhető épületek az árukkal */
function openBuild(x, y, c) {
  const me = G.pl[G.pid - 1], el = $('#rbuild');
  el.innerHTML = EPULET.filter(e => !e.bomba || G.cfg.bombs).map(e => `<button data-k="${e.k}" ${canBuildHere(e.k, c) ? '' : 'disabled'}><i>${e.ikon}</i><b>${esc(T(e.n))}</b><s>${fmt(priceOf(me, e.k))}</s></button>`).join('');
  el.onclick = e => { const b = e.target.closest('[data-k]'); if (!b || b.disabled) return; el.hidden = true; send({ t: 'build', k: b.dataset.k, c }); Snd.click(); };
  el.hidden = false; const r = el.getBoundingClientRect(); el.style.left = Math.max(8, Math.min(x - r.width / 2, innerWidth - r.width - 8)) + 'px'; el.style.top = Math.max(8, Math.min(y - r.height / 2, innerHeight - r.height - 8)) + 'px';
}
function openCtx(x, y, c) {
  if (c < 0 || !G || G.phase !== 'play') return; const me = G.pl[G.pid - 1]; if (!me || !me.alive) return;
  const o = G.own[c], p = o ? G.pl[o - 1] : null, el = $('#ctx'), B = [];
  const ally = p && (me.allies.includes(o) || (G.cfg.teams > 1 && p.team === me.team)), team = p && G.cfg.teams > 1 && p.team === me.team;
  el.innerHTML = `<div class="t">${p ? esc(p.name) : T(G.map.ter[c] >= 2 ? 'Semleges terület' : 'Víz')}</div>`;
  const add = (t, f, dis) => { const b = document.createElement('button'); b.textContent = T(t.v || t, t.a); b.disabled = !!dis; b.onclick = () => { el.hidden = true; f(); }; el.append(b); B.push(b); };
  if (o === G.pid) { add('🏗️ Építés itt…', () => toast(T('Válassz épületet az alsó sávból (1–0), aztán kattints ide.'))); }
  else if (G.map.ter[c] >= 2 && !ally) add({ v: '⚔️ Támadás ({0}%)', a: { 0: G.ratio } }, () => send({ t: 'atk', c, r: G.ratio }));
  if (p && o !== G.pid) {
    if (!ally) add(me.req.includes(o) ? '🤝 Szövetség kérve…' : '🤝 Szövetség kérése', () => send({ t: 'ally', o }), me.req.includes(o));
    if (ally && !team) add('💔 Szövetség felbontása', () => arulas(o));
    if (ally) { add({ v: '🎁 Katona küldése ({0}%)', a: { 0: G.donT } }, () => send({ t: 'donate', o, r: G.donT })); add({ v: '💰 Arany küldése ({0}%)', a: { 0: G.donG } }, () => send({ t: 'donate', o, g: 1, r: G.donG })); }
    if (!ally) add(me.mark === o ? '🎯 Jelölés törlése' : '🎯 Közös célpontnak jelölés', () => send({ t: 'mark', o: me.mark === o ? 0 : o }));
    add((me.emb || []).includes(o) ? '✅ Embargó feloldása' : '🚫 Embargó (nincs kereskedelem, hajóink elfogják)', () => send({ t: 'emb', o }));
    if (G.o.mp) { add('💬 Gyorsüzenet neki…', () => openQuick(o)); if (!p.bot) add(G.muted.has(o) ? '🔊 Némítás feloldása' : '🔇 Némítás', () => { if (G.muted.has(o)) G.muted.delete(o); else G.muted.add(o); });
      if (!p.bot && p.uid && G.o.report && !G.reported.has(o)) add('🚩 Jelentés a moderátoroknak…', () => openReport(o)); }
    if (G.cfg.bombs && me.cnt.silo && !ally) for (const e of EPULET.filter(e => e.bomba)) add({ v: '{0} ({1})', a: { 0: e.ikon + ' ' + T(e.n), 1: fmt(e.ar) } }, () => send({ t: 'build', k: e.k, c }), me.gold < e.ar);
  }
  if (G.o.mp && G.map.ter[c] >= 1) PINGS.forEach(([ik, t], k) => add({ v: '{0} Jel a szövetségeseknek: {1}', a: { 0: ik, 1: T(t) } }, () => G.o.ping && G.o.ping(c, k)));
  if (!B.length) return;
  el.hidden = false; const r = el.getBoundingClientRect(); el.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'; el.style.top = Math.min(y, innerHeight - r.height - 8) + 'px';
}
const REPORT = [['trag', 'Sértő név vagy üzenet'], ['csal', 'Csalás / hiba kihasználása'], ['afk', 'Szándékos rontás, AFK'], ['egyeb', 'Egyéb']];
function openReport(o) { const el = $('#qc'); el.innerHTML = `<div style="grid-column:1/3;font-weight:800;padding:4px">${T('Miért jelented: {0}?', { 0: esc(G.pl[o - 1].name) })}</div>` + REPORT.map(([k, t]) => `<button class="b sm" data-rep="${k}">${esc(T(t))}</button>`).join(''); el.hidden = false; el.dataset.rep = o; }
function openQuick(to) { const el = $('#qc'); el.innerHTML = QUICK.map((t, i) => `<button class="b sm" data-q="${i}">${esc(T(t))}</button>`).join(''); el.hidden = false; el.dataset.to = to || 0; }
$('#qc').addEventListener('click', e => { const b = e.target.closest('[data-rep]'); if (!b || !G) return; const o = +$('#qc').dataset.rep, p = G.pl[o - 1]; $('#qc').hidden = true; G.reported.add(o); G.o.report(p.uid, p.name, b.dataset.rep); toast(T('Köszönjük, a jelentést megkapták a moderátorok.')); });
$('#qc').onclick = e => { const b = e.target.closest('[data-q]'); if (!b || !G) return; $('#qc').hidden = true; G.o.quick && G.o.quick(+b.dataset.q, +$('#qc').dataset.to || 0); };
function keysPan() { if (!G || !keys.size) return; const v = 14 / G.s; if (keys.has('w') || keys.has('ArrowUp')) G.oy -= v; if (keys.has('s') || keys.has('ArrowDown')) G.oy += v; if (keys.has('a') || keys.has('ArrowLeft')) G.ox -= v; if (keys.has('d') || keys.has('ArrowRight')) G.ox += v; }
addEventListener('keydown', e => { if (!G || $('#hud').hidden || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys.add(k === 'shift' ? 'Shift' : k);
  if (k === ' ') { e.preventDefault(); G.alt = !G.alt; repaintAll(); }
  else if (/^[0-9]$/.test(k)) { const i = (+k + 9) % 10; if (EPULET[i]) selBuild(EPULET[i].k); }
  else if (k === 'Escape') { G.sel = null; $('#ctx').hidden = true; $('#qc').hidden = true; }
  else if (k === 'q' || k === 'e') { setRatio(G.ratio + (k === 'e' ? 5 : -5)); }
  else if (k === 'c') { const me = G.pl[G.pid - 1]; if (me) center(me); }
  else if (k === 'm') { Snd.toggle(); }
  else if (k === 'p' && !G.o.mp) G.o.pause && G.o.pause();
  else if (k === '+' || k === '=') zoomAt(CW / 2, CH / 2, 1.25); else if (k === '-') zoomAt(CW / 2, CH / 2, .8); });
addEventListener('keyup', e => { keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); if (e.key === 'Shift') keys.delete('Shift'); });
addEventListener('blur', () => keys.clear());
function setRatio(v) { if (!G) return; G.ratio = Math.max(1, Math.min(100, Math.round(v))); slidePaint(); try { localStorage.setItem('hgws_lf_ratio', G.ratio); } catch (_) {} }
/* a három csúszkasáv (támadás, katona- és aranyküldés): húzással vagy kattintással állítható */
function slidePaint(me) { if (!G) return; me = me || G.pl[G.pid - 1]; const tr = me ? me.troops : 0, gd = me ? me.gold : 0;
  const set = (id, v, txt) => { const el = $(id); el.querySelector('i').style.width = v + '%'; el.querySelector('b').textContent = v + '% · ' + txt; };
  set('#slAtk', G.ratio, fmt(tr * G.ratio / 100)); set('#slDonT', G.donT, fmt(tr * G.donT / 100)); set('#slDonG', G.donG, fmt(gd * G.donG / 100)); $('#sRatioV').textContent = G.ratio + '%'; }
for (const id of ['#slAtk', '#slDonT', '#slDonG']) { const el = $(id); let on = false;
  const put = e => { const r = el.getBoundingClientRect(), v = Math.max(1, Math.min(100, Math.round((e.clientX - r.left) / r.width * 100))); if (!G) return; if (el.dataset.k === 'ratio') setRatio(v); else { G[el.dataset.k] = v; slidePaint(); } };
  el.addEventListener('pointerdown', e => { on = true; el.setPointerCapture(e.pointerId); put(e); }); el.addEventListener('pointermove', e => { if (on) put(e); }); el.addEventListener('pointerup', () => { on = false; }); }
$('#hView').onclick = () => { if (!G) return; G.alt = !G.alt; repaintAll(); };
$('#hSet').onclick = () => { const el = $('#set'); el.hidden = !el.hidden; $('#sndFx').value = Math.round(Snd.cfg.sfx * 100); $('#sndMu').value = Math.round(Snd.cfg.zene * 100); };
$('#sndFx').oninput = e => Snd.set('sfx', e.target.value / 100); $('#sndMu').oninput = e => Snd.set('zene', e.target.value / 100);
$('#setX').onclick = () => { $('#set').hidden = true; hud(); };
$('#hRestart').onclick = () => { if (G && G.o.restart) popCard(esc(T('Újrakezded a meccset?')), [['Újrakezdés', 'go', () => G && G.o.restart()], ['Mégse']], 12000); };
$('#lbMore').onclick = () => { if (G) { G.lbAll = !G.lbAll; hud(); } };
$('#lbTab').onclick = e => { const th = e.target.closest('th[data-s]'); if (!th || !G) return; e.stopPropagation(); G.lbSort = th.dataset.s; hud(); };
$('#hPause').onclick = () => G && G.o.pause && G.o.pause();
$('#hSpeed').onclick = () => G && G.o.speedUp && G.o.speedUp();
$('#hChat').onclick = () => { if (!G) return; const el = $('#qc'); if (!el.hidden) return void (el.hidden = true); openQuick(0); };
$('#hHelp').onclick = () => { $('#help').hidden = false; };
$('#helpX').onclick = () => { $('#help').hidden = true; };
$('#hQuit').onclick = () => { if (!G) return; const ki = () => G && G.o.onQuit && G.o.onQuit(); if (G.phase === 'play' && !G.ended) popCard(esc(T('Kilépsz a meccsből?')), [['Kilépés', 'bad', ki], ['Mégse']], 12000); else ki(); };
$('#lb .pnh').onclick = () => $('#lb').classList.toggle('min');
$('#logT').onclick = () => $('#log').classList.toggle('min');

/* =================================================================== vége */
/** Nehézségi szorzó: az ellenfelek ereje (ember 3, nemzet nehézség szerint, törzs alig számít), csökkenti a szövetségesek ereje és a kezdő arany. */
export function scoreMult() {
  if (!G) return 0; const me = G.pl[G.pid - 1]; if (!me) return 0;
  const ero = p => p.tribe ? 0.005 : !p.bot || p.human ? 3 : [0.6, 1, 1.6][p.diff ?? G.cfg.diff ?? 1];
  let ellen = 0, sajat = 1;
  for (const p of G.pl) { if (p.id === G.pid) continue; if (G.cfg.teams > 1 && p.team === me.team) sajat += ero(p); else ellen += ero(p); }
  return Math.min(3, 0.15 + ellen / 10) * Math.min(1, 2 * ellen / (ellen + sajat)) / (1 + (G.cfg.gold || 0) / 200000);
}
export function score() {
  if (!G) return 0; const me = G.pl[G.pid - 1]; if (!me) return 0;
  const won = G.over && (G.over.p === G.pid || (G.cfg.teams > 1 && G.over.team === me.team));
  return Math.round((Math.min(100, me.maxPct) * 10 + (won ? 1000 : 0)) * scoreMult());
}
function endGame() {
  if (!G || G.endShown) return; G.endShown = true; G.ended = true;
  const me = G.pl[G.pid - 1], won = G.over && me && (G.over.p === G.pid || (G.cfg.teams > 1 && G.over.team === me.team));
  const pts = score();
  $('#rT').textContent = T(G.over ? (won ? 'GYŐZELEM!' : 'VÉGE') : 'KIESTÉL');
  const wn = G.over ? (G.over.p ? G.pl[G.over.p - 1].name : T(CSAPAT_NEV[G.over.team % 4] + ' csapat')) : '', mp = me ? me.maxPct.toFixed(1) : 0;
  const sz = '×' + scoreMult().toFixed(2).replace('.', T(','));
  $('#rS').textContent = G.over ? T('Győztes: {0} · Legnagyobb területed: {1}% · pontszám: {2} (nehézség {3})', { 0: wn, 1: mp, 2: pts, 3: sz }) : T('Legnagyobb területed: {0}% · pontszám: {1} (nehézség {2})', { 0: mp, 1: pts, 2: sz });
  const order = [...G.pl].sort((a, b) => (b.alive - a.alive) || b.tiles - a.tiles || b.maxPct - a.maxPct);
  $('#rTab').innerHTML = '<tr><th>#</th><th>Játékos</th><th>Terület</th><th>Csúcs</th><th>Kiejtett</th></tr>' + order.slice(0, 16).map((p, i) => `<tr class="${p.id === G.pid ? 'me' : ''}"><td>${i + 1}</td><td>${esc(p.name)}${p.bot && !p.human ? ' 🤖' : ''}</td><td>${(p.tiles * 100 / landCount()).toFixed(1)}%</td><td>${p.maxPct.toFixed(1)}%</td><td>${p.kills}</td></tr>`).join('');
  $('#rWatch').hidden = !!G.over && false; $('#res').hidden = false; if (won) Snd.good(); else Snd.boom();
  if (G.o.replay) { $('#rT').textContent = T('A VISSZAJÁTSZÁS VÉGE'); $('#rAgain').hidden = true; } else $('#rAgain').hidden = false;
  G.o.onEnd && G.o.onEnd({ won, pts, over: G.over, dead: G.dead });
}
$('#rWatch').onclick = () => { $('#res').hidden = true; if (G) G.watch = true; };
export function setPaused(p, sp) { if (!G) return; G.paused = p; if (sp) G.speed = sp; hud(); }
export function markUpd() { if (G) G.lastUpd = performance.now(); }
export { WIN_PCT };

/* =================================================================== bevezető */
function tutShow() { const st = G.o.tut[G.tutStep]; if (!st) { $('#tut').innerHTML = `<b>🎓 Kész vagy!</b><p>Ügyes! Most már egyedül is megy: foglald el a szárazföld 72%-át.</p><div class="row"><button class="b sm go" id="tutX">Bezárás</button></div>`; $('#tutX').onclick = () => { $('#tut').hidden = true; }; return; }
  $('#tut').innerHTML = `<small>${T('BEVEZETŐ · {0} / {1}', { 0: G.tutStep + 1, 1: G.o.tut.length })}</small><b>${T(st.cim)}</b><p>${T(st.txt)}</p><div class="row"><button class="b sm" id="tutSkip">Kihagyom a bevezetőt</button></div>`;
  $('#tutSkip').onclick = () => { $('#tut').hidden = true; G.o.tut = null; }; }
function tutCheck() { if (!G || !G.o.tut) return; const st = G.o.tut[G.tutStep]; if (!st) return; const me = G.pl[G.pid - 1]; if (!me) return;
  if (st.ok(G, me)) { G.tutStep++; Snd.good(); tutShow(); } }
/* =================================================================== visszajátszás */
function replayBar() { const r = G.o.replay; $('#rpT').textContent = Math.floor(G.tick / TPS / 60) + ':' + String(Math.floor(G.tick / TPS) % 60).padStart(2, '0') + ' / ' + Math.floor(r.len / TPS / 60) + ':' + String(Math.floor(r.len / TPS) % 60).padStart(2, '0');
  $('#rpP').style.width = Math.min(100, G.tick / Math.max(1, r.len) * 100) + '%'; $('#rpS').textContent = r.speed() + '×'; $('#rpPause').textContent = r.paused() ? '▶' : '⏸'; }
$('#rpS').onclick = () => G && G.o.replay && G.o.replay.faster();
$('#rpPause').onclick = () => G && G.o.replay && G.o.replay.pause();
$('#rpWho').onchange = e => { if (!G) return; G.pid = +e.target.value; repaintAll(); hud(); };
export function replayWho(list, cur) { $('#rpWho').innerHTML = list.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join(''); $('#rpWho').value = cur; }
