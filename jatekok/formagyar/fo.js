/* Formagyár – gyárépítő alakzatokkal (a shapez 2 játékmenete alapján, saját kóddal és grafikával). Az alakzatszabályok az alak.js-ben vannak. */
import { cut, stack, rotate, paint, draw as drawShape, MIX, BIT, COL } from './alak.js?v=202612031056';
const $ = s => document.querySelector(s), GAME = 'formagyar', KEY = 'hgws_formagyar_v1', DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], K = (x, y) => x + ',' + y;
/* épületek: c = cellák száma (a 2. cella a nézési iránytól jobbra), lv = melyik szinttől érhető el */
const BLD = { belt: { n: 'Szalag', lv: 0 }, ext: { n: 'Kitermelő', lv: 0 }, trash: { n: 'Szemetes', lv: 0 }, half: { n: 'Félbevágó', lv: 1 }, rot: { n: 'Forgató', lv: 2 }, rotc: { n: 'Forgató ↺', lv: 2 }, cut: { n: 'Vágó', lv: 3, c: 2 }, split: { n: 'Elosztó', lv: 3 }, stack: { n: 'Rakodó', lv: 4, c: 2 }, tin: { n: 'Alagút be', lv: 4 }, tout: { n: 'Alagút ki', lv: 4 }, pump: { n: 'Szivattyú', lv: 5 }, pipe: { n: 'Cső', lv: 5 }, paint: { n: 'Festő', lv: 5 } };
const ORDER = Object.keys(BLD);
const MS = [['CuCuCuCu', 20], ['CuCu----', 30], ['--RuRu--', 40], ['----SuSu', 60], ['CuCuRuRu', 60], ['CrCrCrCr', 80], ['RbRbRbRb:CuCuCuCu', 80], ['CyCyCyCy', 100], ['CrCrRbRb', 120], ['SwSwSwSw:CrCr----', 150]];
const S = { ents: [], grid: new Map(), lvl: 0, cnt: 0, cam: { x: 0, y: 0, z: innerWidth < 700 ? 17 : 40 }, tool: 'belt', dir: 0, mode: 'build', sel: null, clip: null, topo: 1, net: 1 };
const goal = () => { if (S.lvl < MS.length) return MS[S.lvl]; const n = S.lvl - MS.length, sh = 'CRSW', cs = 'urgbypcw', r = k => { let h = (n + 1) * 2654435761 + k * 40503; h ^= h >>> 13; h = Math.imul(h, 1274126177); return (h >>> 8) & 0xffff; }, q = k => sh[r(k) % 4] + cs[r(k + 9) % 8], a = q(1), b = q(2), l1 = a + a + b + b, l2 = r(5) % 2 ? ':' + q(3) + q(3) + '----' : ''; return [l1 + l2, 150 + n * 40]; };
const speed = () => 2 + Math.min(S.lvl, 16) * .25;

/* ---------- pálya: lelőhelyek ---------- */
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const FIX = [[-9, -3, 'CuCuCuCu', 2], [8, -6, 'RuRuRuRu', 2], [-7, 8, 'SuSuSuSu', 2], [11, 6, '#r', 2], [-13, -11, '#g', 2], [3, 14, '#b', 2], [16, -14, 'WuWuWuWu', 2]];
function patchAt(x, y) { for (const [px, py, c, r] of FIX) if (Math.hypot(x - px, y - py) <= r + .3) return c; if (Math.abs(x) < 22 && Math.abs(y) < 22) return null; const gx = Math.floor(x / 13), gy = Math.floor(y / 13), h = hash(gx, gy); if (h % 3) return null; const cx = gx * 13 + 3 + (h >>> 4) % 7, cy = gy * 13 + 3 + (h >>> 8) % 7, r = 1.6 + (h >>> 12) % 2; if (Math.hypot(x - cx, y - cy) > r) return null; const k = (h >>> 16) % 9; return k < 4 ? 'CRSW'[k].repeat(1) + 'u' + 'CRSW'[k] + 'u' + 'CRSW'[k] + 'u' + 'CRSW'[k] + 'u' : k < 7 ? '#' + 'rgb'[k - 4] : k === 7 ? 'CuRuCuRu' : 'SuCuSuCu'; }
const HUB = { x0: -2, y0: -2, x1: 1, y1: 1 }, inHub = (x, y) => x >= HUB.x0 && x <= HUB.x1 && y >= HUB.y0 && y <= HUB.y1;

/* ---------- épületek ---------- */
const cells = e => (BLD[e.t].c === 2 ? [[e.x, e.y], [e.x + DX[(e.d + 1) & 3], e.y + DY[(e.d + 1) & 3]]] : [[e.x, e.y]]);
function canPut(e) { for (const [x, y] of cells(e)) { if (inHub(x, y) || S.grid.has(K(x, y))) return false; } if (e.t === 'ext') { const p = patchAt(e.x, e.y); return !!p && p[0] !== '#'; } if (e.t === 'pump') { const p = patchAt(e.x, e.y); return !!p && p[0] === '#'; } return true; }
function put(t, x, y, d, quiet) { const e = { t, x, y, d, in: [null, null], out: [null, null], w: 0, it: null, p: 0, rr: 0 }; if (!canPut(e)) return null; S.ents.push(e); cells(e).forEach(([cx, cy], i) => S.grid.set(K(cx, cy), { e, i })); S.topo = S.net = 1; if (!quiet) dirty(); return e; }
function del(x, y) { const g = S.grid.get(K(x, y)); if (!g) return false; cells(g.e).forEach(([cx, cy]) => S.grid.delete(K(cx, cy))); S.ents.splice(S.ents.indexOf(g.e), 1); S.topo = S.net = 1; dirty(); return true; }
const front = (e, i = 0) => { const [x, y] = cells(e)[i]; return [x + DX[e.d], y + DY[e.d]]; }, back = (e, i = 0) => { const [x, y] = cells(e)[i]; return [x - DX[e.d], y - DY[e.d]]; };
/* átvétel: sx, sy az a mező, ahonnan a tárgy érkezik */
function accept(x, y, item, sx, sy) { if (inHub(x, y)) { deliver(item); return true; } const g = S.grid.get(K(x, y)); if (!g) return false; const e = g.e, t = e.t;
  if (t === 'belt') { const [fx, fy] = front(e); if (e.it || (fx === sx && fy === sy)) return false; e.it = item; e.p = 0; return true; }
  if (t === 'trash') return true; if (t === 'ext' || t === 'pump' || t === 'pipe' || t === 'tout') return false;
  const i = t === 'stack' ? g.i : 0, [bx, by] = back(e, i); if (g.i !== i || bx !== sx || by !== sy || e.in[i]) return false; e.in[i] = item; return true; }
function deliver(item) { const [c, n] = goal(); if (item !== c) return; S.cnt++; if (S.cnt >= n) { S.lvl++; S.cnt = 0; toast(`${S.lvl}. szint kész` + (ORDER.some(t => BLD[t].lv === S.lvl) ? ' · új épület: ' + ORDER.filter(t => BLD[t].lv === S.lvl).map(t => BLD[t].n).join(', ') : '')); bar(); score(); dirty(); } hudGoal(); }
/* csőhálózat: a festő a szomszédos csöveken át elért szivattyúk színét kapja; több szín összekeveredik */
function netColor(e) { if (e.nv === S.net) return e.col; const seen = new Set(), st = [[e.x, e.y]]; let bits = 0; while (st.length) { const [x, y] = st.pop(); for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d], k = K(nx, ny), g = S.grid.get(k); if (!g || seen.has(k)) continue; if (g.e.t === 'pipe') { seen.add(k); st.push([nx, ny]); } else if (g.e.t === 'pump') { seen.add(k); bits |= BIT[patchAt(nx, ny)[1]] || 0; } } } e.nv = S.net; e.col = MIX[bits] || null; return e.col; }
const TIME = { half: .5, rot: .5, rotc: .5, cut: .5, stack: .6, paint: .6, ext: 1 };
function work(e) { const t = e.t, a = e.in[0]; if (t === 'half') return [cut(a)[0], null]; if (t === 'rot') return [rotate(a, 1), null]; if (t === 'rotc') return [rotate(a, 3), null]; if (t === 'cut') { const c = cut(a); return [c[1], c[0]]; } if (t === 'stack') return [stack(a, e.in[1]), null]; if (t === 'paint') return [paint(a, netColor(e)), null]; return [a, null]; }
function order() { const belts = S.ents.filter(e => e.t === 'belt'), seen = new Set(), out = []; const visit = e => { if (seen.has(e)) return; seen.add(e); const [fx, fy] = front(e), g = S.grid.get(K(fx, fy)); if (g && g.e.t === 'belt') visit(g.e); out.push(e); }; belts.forEach(visit); S.beltOrder = out; S.topo = 0; }
function tick(dt) { if (S.topo) order(); const v = speed();
  for (const e of S.beltOrder) { if (!e.it) continue; e.p = Math.min(1, e.p + v * dt); if (e.p >= 1) { const [fx, fy] = front(e); if (accept(fx, fy, e.it, e.x, e.y)) e.it = null; } }
  for (const e of S.ents) { const t = e.t; if (t === 'belt' || t === 'pipe' || t === 'pump' || t === 'trash') continue; const k = v / 2;
    if (t === 'ext') { if (!e.out[0]) { e.w += dt * k; if (e.w >= TIME.ext) { e.w = 0; e.out[0] = patchAt(e.x, e.y); } } }
    else if (t === 'split') { if (e.in[0]) for (let n = 0; n < 3; n++) { const d = (e.d + [0, 1, 3][(e.rr + n) % 3]) & 3; if (accept(e.x + DX[d], e.y + DY[d], e.in[0], e.x, e.y)) { e.in[0] = null; e.rr = (e.rr + n + 1) % 3; break; } } continue; }
    else if (t === 'tin') { if (e.in[0]) for (let n = 1; n <= 5; n++) { const g = S.grid.get(K(e.x + DX[e.d] * n, e.y + DY[e.d] * n)); if (g && g.e.t === 'tout' && g.e.d === e.d) { if (!g.e.out[0]) { g.e.out[0] = e.in[0]; e.in[0] = null; } break; } if (g && g.e.t === 'tin' && g.e.d === e.d) break; } continue; }
    else if (t !== 'tout') { if (e.res) { e.w -= dt * k; if (e.w <= 0 && !e.out[0] && !e.out[1]) { e.out = e.res; e.res = null; } } else if (e.in[0] && (t !== 'stack' || e.in[1]) && (t !== 'paint' || netColor(e))) { e.res = work(e); e.in = [null, null]; e.w = TIME[t] || .5; } }
    for (let i = 0; i < 2; i++) if (e.out[i]) { const [cx, cy] = cells(e)[i] || cells(e)[0], [fx, fy] = [cx + DX[e.d], cy + DY[e.d]]; if (accept(fx, fy, e.out[i], cx, cy)) e.out[i] = null; } } }

/* ---------- mentés ---------- */
let dirtyT = 0; const dirty = () => { clearTimeout(dirtyT); dirtyT = setTimeout(save, 800); };
function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, lvl: S.lvl, cnt: S.cnt, cam: S.cam, ents: S.ents.map(e => [ORDER.indexOf(e.t), e.x, e.y, e.d]) })); } catch (e) {} }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!s) return; S.lvl = s.lvl | 0; S.cnt = s.cnt | 0; if (s.cam) S.cam = s.cam; for (const [t, x, y, d] of s.ents || []) if (ORDER[t]) put(ORDER[t], x, y, d, 1); } catch (e) {} }
const score = () => { try { if (window.top !== window && S.lvl > 0) parent.postMessage({ hgws: 'score', game: GAME, score: S.lvl }, location.origin); } catch (_) {} };

/* ---------- rajz ---------- */
const cv = $('#cv'), g = cv.getContext('2d'); let W = 0, H = 0, DPR = 1;
function resize() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; }
const sx = x => (x - S.cam.x) * S.cam.z + W / 2, sy = y => (y - S.cam.y) * S.cam.z + H / 2, wx = px => (px - W / 2) / S.cam.z + S.cam.x, wy = py => (py - H / 2) / S.cam.z + S.cam.y;
const BC = { belt: '#3a4558', ext: '#c98a2b', trash: '#5a2f2f', half: '#b0563c', rot: '#3c8f6a', rotc: '#3c8f6a', cut: '#b0563c', split: '#5a6d8c', stack: '#7a55b8', tin: '#2f6d86', tout: '#2f6d86', pump: '#2d7fb8', pipe: '#2d7fb8', paint: '#b84f8f' };
const GL = { ext: '⛏', trash: '✕', half: '◐', rot: '↻', rotc: '↺', cut: '✂', split: 'Y', stack: '⧉', tin: '▼', tout: '▲', pump: '≈', paint: '🖌' };
function drawEnt(c, e, z, ox, oy, ghost) { const cl = cells(e), x0 = Math.min(...cl.map(q => q[0])), y0 = Math.min(...cl.map(q => q[1])), x1 = Math.max(...cl.map(q => q[0])), y1 = Math.max(...cl.map(q => q[1])), px = ox + x0 * z, py = oy + y0 * z, w = (x1 - x0 + 1) * z, h = (y1 - y0 + 1) * z, m = z * .06; c.save(); if (ghost) c.globalAlpha = .55;
  if (e.t === 'pipe') { c.fillStyle = '#1c5a86'; c.fillRect(px + z * .3, py + z * .3, z * .4, z * .4); for (let d = 0; d < 4; d++) { const n = S.grid.get(K(e.x + DX[d], e.y + DY[d])); if (ghost || (n && (n.e.t === 'pipe' || n.e.t === 'pump' || n.e.t === 'paint'))) c.fillRect(px + z * (.5 + DX[d] * .35) - z * (DX[d] ? .16 : .2), py + z * (.5 + DY[d] * .35) - z * (DY[d] ? .16 : .2), z * (DX[d] ? .32 : .4), z * (DY[d] ? .32 : .4)); } c.restore(); return; }
  c.fillStyle = BC[e.t]; c.beginPath(); c.roundRect(px + m, py + m, w - 2 * m, h - 2 * m, e.t === 'belt' ? z * .08 : z * .2); c.fill();
  if (e.t === 'belt') { c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = Math.max(1, z * .07); const cx = px + z / 2, cy = py + z / 2, ph = ghost ? 0 : (performance.now() / 1000 * speed()) % 1; for (let k = -1; k <= 1; k++) { const o = (k + ph - .5) * z * .5; if (Math.abs(o) > z * .42) continue; const ax = cx + DX[e.d] * o, ay = cy + DY[e.d] * o, nx = -DY[e.d], ny = DX[e.d]; c.beginPath(); c.moveTo(ax + nx * z * .2 - DX[e.d] * z * .1, ay + ny * z * .2 - DY[e.d] * z * .1); c.lineTo(ax + DX[e.d] * z * .1, ay + DY[e.d] * z * .1); c.lineTo(ax - nx * z * .2 - DX[e.d] * z * .1, ay - ny * z * .2 - DY[e.d] * z * .1); c.stroke(); } }
  else { c.fillStyle = 'rgba(255,255,255,.92)'; c.font = `700 ${z * .42}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(GL[e.t] || '', px + w / 2, py + h / 2 + z * .02);
    c.fillStyle = '#ffe29a'; cl.forEach(([cx, cy], i) => { if (e.t === 'trash' || e.t === 'pump' || (e.t === 'stack' && i === 1) || e.t === 'tin') return; const ax = ox + (cx + .5 + DX[e.d] * .4) * z, ay = oy + (cy + .5 + DY[e.d] * .4) * z, nx = -DY[e.d], ny = DX[e.d]; c.beginPath(); c.moveTo(ax + DX[e.d] * z * .1, ay + DY[e.d] * z * .1); c.lineTo(ax + nx * z * .13, ay + ny * z * .13); c.lineTo(ax - nx * z * .13, ay - ny * z * .13); c.fill(); });
    if (e.t === 'paint' && !ghost) { const col = netColor(e); c.fillStyle = col ? COL[col] : '#1b222d'; c.beginPath(); c.arc(px + z * .22, py + z * .22, z * .12, 0, 7); c.fill(); } }
  c.restore(); }
function frame() { const z = S.cam.z; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#0d121b'; g.fillRect(0, 0, W, H); const x0 = Math.floor(wx(0)) - 1, x1 = Math.ceil(wx(W)) + 1, y0 = Math.floor(wy(0)) - 1, y1 = Math.ceil(wy(H)) + 1, ox = W / 2 - S.cam.x * z, oy = H / 2 - S.cam.y * z;
  if (z > 14) { g.strokeStyle = 'rgba(140,180,230,.07)'; g.lineWidth = 1; g.beginPath(); for (let x = x0; x <= x1; x++) { g.moveTo(sx(x), 0); g.lineTo(sx(x), H); } for (let y = y0; y <= y1; y++) { g.moveTo(0, sy(y)); g.lineTo(W, sy(y)); } g.stroke(); }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = patchAt(x, y); if (!p) continue; if (p[0] === '#') { g.fillStyle = COL[p[1]] + '55'; g.fillRect(sx(x), sy(y), z + 1, z + 1); } else { g.fillStyle = 'rgba(184,192,204,.1)'; g.fillRect(sx(x), sy(y), z + 1, z + 1); if (z > 18 && !S.grid.has(K(x, y))) { g.globalAlpha = .45; drawShape(g, p, sx(x) + z / 2, sy(y) + z / 2, z * .26); g.globalAlpha = 1; } } }
  /* központ */
  { const hx = sx(HUB.x0), hy = sy(HUB.y0), hs = 4 * z; g.fillStyle = '#1a2436'; g.beginPath(); g.roundRect(hx + 2, hy + 2, hs - 4, hs - 4, z * .5); g.fill(); g.strokeStyle = '#e8b656'; g.lineWidth = Math.max(2, z * .08); g.stroke(); const t = performance.now() / 1000; g.strokeStyle = 'rgba(232,182,86,.35)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(hx + hs / 2, hy + hs / 2, z * (1.5 - k * .35), t * (1 + k * .4), t * (1 + k * .4) + 4.2); g.stroke(); } drawShape(g, goal()[0], hx + hs / 2, hy + hs / 2, z * .8); }
  for (const e of S.ents) if (e.x >= x0 - 1 && e.x <= x1 && e.y >= y0 - 1 && e.y <= y1) drawEnt(g, e, z, ox, oy);
  if (z > 12) { const r = z * .3; for (const e of S.ents) { if (e.x < x0 - 1 || e.x > x1 || e.y < y0 - 1 || e.y > y1) continue; if (e.t === 'belt') { if (e.it) drawShape(g, e.it, sx(e.x + .5 + DX[e.d] * (e.p - .5)), sy(e.y + .5 + DY[e.d] * (e.p - .5)), r); } else for (let i = 0; i < 2; i++) if (e.out[i]) { const [cx, cy] = cells(e)[i] || cells(e)[0]; drawShape(g, e.out[i], sx(cx + .5 + DX[e.d] * .3), sy(cy + .5 + DY[e.d] * .3), r * .8); } } }
  /* kijelölés, szellemkép */
  if (S.sel) { const a = S.sel; g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.setLineDash([6, 4]); g.strokeRect(sx(Math.min(a.x0, a.x1)), sy(Math.min(a.y0, a.y1)), (Math.abs(a.x1 - a.x0) + 1) * z, (Math.abs(a.y1 - a.y0) + 1) * z); g.setLineDash([]); }
  if (ptr.hover && S.mode === 'build' && !ptr.touch) { const [hx, hy] = ptr.hover; if (S.clip) for (const c of S.clip) drawEnt(g, { t: c.t, x: hx + c.x, y: hy + c.y, d: c.d }, z, ox, oy, 1); else if (S.tool) { const e = { t: S.tool, x: hx, y: hy, d: S.dir }; drawEnt(g, e, z, ox, oy, 1); if (!canPut(e)) { g.fillStyle = 'rgba(255,90,77,.3)'; for (const [cx, cy] of cells(e)) g.fillRect(sx(cx), sy(cy), z, z); } } }
  requestAnimationFrame(frame); }

/* ---------- felület ---------- */
let toastT = 0; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }
function hudGoal() { const [c, n] = goal(), gc = $('#gc').getContext('2d'); gc.clearRect(0, 0, 116, 116); drawShape(gc, c, 58, 58, 46); $('#gl').textContent = `${S.lvl + 1}. SZINT`; $('#gn').textContent = `${S.cnt} / ${n}`; $('#gu').textContent = `${speed().toFixed(2).replace('.', ',')} db/mp`; }
function bar() { const el = $('#bar'); el.innerHTML = ''; ORDER.filter(t => BLD[t].lv <= S.lvl).forEach((t, i) => { const b = document.createElement('button'); b.className = 't' + (S.tool === t && S.mode === 'build' && !S.clip ? ' on' : ''); const c = document.createElement('canvas'); c.width = c.height = 68; const k = c.getContext('2d'), e = { t, x: 0, y: 0, d: 0 }; if (BLD[t].c === 2) { k.scale(.62, .62); drawEnt(k, e, 50, 28, 4, 1); } else drawEnt(k, e, 56, 6, 6, 1); b.append(c, BLD[t].n + (i < 9 ? ' ' : '')); if (i < 9) { const kb = document.createElement('kbd'); kb.textContent = i + 1; b.append(kb); } b.onclick = () => setTool(t); el.append(b); });
  const d = document.createElement('button'); d.className = 't' + (S.mode === 'del' ? ' on' : ''); d.innerHTML = '<canvas width="68" height="68"></canvas>Bontás'; d.onclick = () => { S.mode = S.mode === 'del' ? 'build' : 'del'; S.clip = null; modes(); }; el.append(d); const r = document.createElement('button'); r.className = 't'; r.innerHTML = '<canvas width="68" height="68"></canvas>Forgat <kbd>R</kbd>'; r.onclick = rot; el.append(r); }
function modes() { $('#bSel').classList.toggle('on', S.mode === 'sel'); $('#bHand').classList.toggle('on', S.mode === 'hand'); $('#sel').classList.toggle('on', !!S.sel && S.mode === 'sel'); bar(); }
function setTool(t) { S.tool = t; S.mode = 'build'; S.clip = null; S.sel = null; modes(); }
function rot() { if (S.clip) S.clip = S.clip.map(c => ({ t: c.t, x: -c.y, y: c.x, d: (c.d + 1) & 3 })); else S.dir = (S.dir + 1) & 3; }
const inSel = () => { const a = S.sel, X0 = Math.min(a.x0, a.x1), X1 = Math.max(a.x0, a.x1), Y0 = Math.min(a.y0, a.y1), Y1 = Math.max(a.y0, a.y1); return S.ents.filter(e => e.x >= X0 && e.x <= X1 && e.y >= Y0 && e.y <= Y1); };
$('#bSel').onclick = () => { S.mode = S.mode === 'sel' ? 'build' : 'sel'; S.sel = null; S.clip = null; modes(); }; $('#bHand').onclick = () => { S.mode = S.mode === 'hand' ? 'build' : 'hand'; modes(); }; $('#bHome').onclick = () => { S.cam.x = S.cam.y = 0; };
$('#sCopy').onclick = () => { const es = inSel(); if (!es.length) return; const a = S.sel, cx = Math.round((a.x0 + a.x1) / 2), cy = Math.round((a.y0 + a.y1) / 2); S.clip = es.map(e => ({ t: e.t, x: e.x - cx, y: e.y - cy, d: e.d })); S.sel = null; S.mode = 'build'; modes(); };
$('#sDel').onclick = () => { for (const e of inSel()) del(e.x, e.y); S.sel = null; modes(); }; $('#sX').onclick = () => { S.sel = null; modes(); };

/* ---------- bevitel ---------- */
const ptr = { m: new Map(), hover: null, last: null, pinch: 0, touch: false };
const cell = e => [Math.floor(wx(e.clientX)), Math.floor(wy(e.clientY))];
function place(x, y) { if (S.clip) { let n = 0; for (const c of S.clip) if (put(c.t, x + c.x, y + c.y, c.d)) n++; if (!n) toast('Ide nem fér el'); return; } const g0 = S.grid.get(K(x, y)); if (g0 && g0.e.t === S.tool && S.tool === 'belt') { g0.e.d = S.dir; S.topo = 1; dirty(); return; } if (g0 && BLD[S.tool].c !== 2 && g0.e.t !== S.tool && g0.e.t === 'belt') del(x, y); put(S.tool, x, y, S.dir); }
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.touch = e.pointerType === 'touch'; ptr.m.set(e.pointerId, [e.clientX, e.clientY]); const [x, y] = cell(e); ptr.last = [x, y]; ptr.btn = e.button; ptr.moved = 0;
  if (ptr.m.size > 1) { ptr.act = 'pan'; ptr.pinch = 0; return; } if (e.button === 1 || S.mode === 'hand' || e.shiftKey && S.mode !== 'sel') { ptr.act = 'pan'; return; }
  if (e.button === 2 || S.mode === 'del') { ptr.act = 'del'; del(x, y); return; } if (S.mode === 'sel') { ptr.act = 'sel'; S.sel = { x0: x, y0: y, x1: x, y1: y }; modes(); return; }
  ptr.act = 'put'; place(x, y); });
cv.addEventListener('pointermove', e => { const p = ptr.m.get(e.pointerId), [x, y] = cell(e); ptr.hover = [x, y]; if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
  if (ptr.m.size > 1) { const [a, b] = [...ptr.m.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ptr.pinch) S.cam.z = Math.max(8, Math.min(90, S.cam.z * d / ptr.pinch)); ptr.pinch = d; S.cam.x -= dx / 2 / S.cam.z; S.cam.y -= dy / 2 / S.cam.z; return; }
  if (ptr.act === 'pan') { S.cam.x -= dx / S.cam.z; S.cam.y -= dy / S.cam.z; return; } if (!ptr.last || (x === ptr.last[0] && y === ptr.last[1])) return;
  /* húzás: mezőről mezőre lépve; szalagnál az irány a húzást követi */
  let [lx, ly] = ptr.last; for (let n = 0; n < 60 && (lx !== x || ly !== y); n++) { const stx = Math.abs(x - lx) >= Math.abs(y - ly) ? Math.sign(x - lx) : 0, sty = stx ? 0 : Math.sign(y - ly), nx = lx + stx, ny = ly + sty;
    if (ptr.act === 'del') del(nx, ny); else if (ptr.act === 'sel') { S.sel.x1 = nx; S.sel.y1 = ny; } else if (ptr.act === 'put' && !S.clip) { if (S.tool === 'belt') { const d = stx > 0 ? 0 : sty > 0 ? 1 : stx < 0 ? 2 : 3; S.dir = d; const pg = S.grid.get(K(lx, ly)); if (pg && pg.e.t === 'belt') { pg.e.d = d; S.topo = 1; } place(nx, ny); } else if (BLD[S.tool].c !== 2) place(nx, ny); } lx = nx; ly = ny; } ptr.last = [x, y]; });
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { ptr.m.delete(e.pointerId); ptr.pinch = 0; if (!ptr.m.size) { if (ptr.act === 'sel') modes(); ptr.act = null; dirty(); } });
cv.addEventListener('wheel', e => { e.preventDefault(); const mx = wx(e.clientX), my = wy(e.clientY); S.cam.z = Math.max(8, Math.min(90, S.cam.z * (e.deltaY > 0 ? .88 : 1.14))); S.cam.x += mx - wx(e.clientX); S.cam.y += my - wy(e.clientY); }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
const keys = new Set(); addEventListener('keydown', e => { const k = e.key.toLowerCase(); keys.add(k); if (k === 'r') rot(); else if (k === 'escape') { S.clip = null; S.sel = null; S.mode = 'build'; modes(); } else if (k === 'q' && ptr.hover) { const q = S.grid.get(K(...ptr.hover)); if (q) { S.dir = q.e.d; setTool(q.e.t); } } else if (k === 'x') { S.mode = S.mode === 'del' ? 'build' : 'del'; modes(); } else if (k >= '1' && k <= '9') { const t = ORDER.filter(t => BLD[t].lv <= S.lvl)[+k - 1]; if (t) setTool(t); } else if ((e.ctrlKey || e.metaKey) && k === 'c' && S.sel) $('#sCopy').click(); else if (k === 'delete' && S.sel) $('#sDel').click(); });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

/* ---------- indulás ---------- */
resize(); addEventListener('resize', resize); load(); bar(); modes(); hudGoal(); score();
let last = performance.now(), acc = 0; setInterval(() => { const now = performance.now(); let dt = Math.min(.25, (now - last) / 1000); last = now; const pv = 14 / S.cam.z * dt * 60 * .5; if (keys.has('a') || keys.has('arrowleft')) S.cam.x -= pv; if (keys.has('d') || keys.has('arrowright')) S.cam.x += pv; if (keys.has('w') || keys.has('arrowup')) S.cam.y -= pv; if (keys.has('s') || keys.has('arrowdown')) S.cam.y += pv; acc += dt; while (acc >= 1 / 30) { tick(1 / 30); acc -= 1 / 30; } }, 1000 / 60);
requestAnimationFrame(frame); addEventListener('pagehide', save);
if (location.hostname === 'localhost') window.__FG = { S, put, del, tick, goal, patchAt, save };
