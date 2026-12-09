// HGWS Locsolófront – a szimuláció a Web Workerben fut, a főszál csak rajzol és a hálózatot kezeli.
// be:  { t: 'init', w, h, ter, cfg }  { t: 'turns', l: [[n, cmds], …] }  { t: 'save' }  { t: 'load', s }
// ki:  { t: 'upd', tick, phase, over, ch: Int32Array [mező, tulaj, …], ev, pl, u, lab?, hash? }   { t: 'save', s }
import { Sim } from './sim.js?v=202612090819';
let S = null, map = null, cfg = null, seen = null, gen = 0;
const lastLab = { t: -99 };

function labels() {
  // névcímkék: minden játékosnál a 8×8-as blokk, amelyben a legtöbb saját mezője van (a súlypont felé húzva)
  const W = S.W, H = S.H, B = 8, bw = Math.ceil(W / B), bh = Math.ceil(H / B), n = S.P.length, out = [];
  const sx = new Float64Array(n), sy = new Float64Array(n), sc = new Float64Array(n);
  for (let y = 0; y < H; y += 2) for (let x = 0, c = y * W; x < W; x += 2, c += 2) { const o = S.own[c]; if (o) { sx[o] += x; sy[o] += y; sc[o]++; } }
  for (let id = 1; id < n; id++) {
    const p = S.P[id]; if (!p.alive || !p.tiles) continue; const cx = sx[id] / Math.max(1, sc[id]), cy = sy[id] / Math.max(1, sc[id]);
    let best = -1, bx = 0, by = 0; const x0 = Math.floor(p.x0 / B), x1 = Math.floor(p.x1 / B), y0 = Math.floor(p.y0 / B), y1 = Math.floor(p.y1 / B);
    const st = Math.max(1, Math.floor(Math.sqrt((x1 - x0 + 1) * (y1 - y0 + 1) / 900)));
    for (let by0 = y0; by0 <= y1; by0 += st) for (let bx0 = x0; bx0 <= x1; bx0 += st) {
      let k = 0; for (let yy = by0 * B; yy < Math.min(H, by0 * B + B * st); yy += 2) for (let xx = bx0 * B; xx < Math.min(W, bx0 * B + B * st); xx += 2) if (S.own[yy * W + xx] === id) k++;
      const ccx = (bx0 + st / 2) * B, ccy = (by0 + st / 2) * B, v = k - Math.hypot(ccx - cx, ccy - cy) * .02;
      if (v > best) { best = v; bx = ccx; by = ccy; } }
    out.push([id, bx, by]);
  }
  void bw; void bh; return out;
}

function upd(extra) {
  // a változott mezők (ismétlés nélkül) és az aktuális tulajdonosuk
  const ch = [], g = ++gen;
  for (const c of pend) if (seen[c] !== g) { seen[c] = g; ch.push(c, S.own[c]); }
  pend.length = 0;
  const msg = { t: 'upd', tick: S.tick, phase: S.phase, over: S.over, t0: S.t0, ch: Int32Array.from(ch), ev: evs.splice(0), pl: S.summary(), u: S.units(), ...extra };
  if (S.tick - lastLab.t >= 15 || extra?.full) { lastLab.t = S.tick; msg.lab = labels(); }
  postMessage(msg, [msg.ch.buffer]);
}
const pend = [], evs = [];
onmessage = e => {
  const m = e.data;
  if (m.t === 'init') { map = { w: m.w, h: m.h, ter: new Uint8Array(m.ter) }; cfg = m.cfg; S = new Sim(map, cfg); seen = new Uint32Array(map.w * map.h); lastLab.t = -99;
    postMessage({ t: 'own', own: S.own.slice(), tick: S.tick }); upd({ full: 1 }); return; }
  if (!S) return;
  if (m.t === 'turns') {
    const hs = [];
    for (const [n, cmds] of m.l) { if (n !== S.tick + 1) continue; S.step(cmds); for (const c of S.ch) pend.push(c); for (const v of S.ev) evs.push({ ...v, n: S.tick }); if (S.tick % 50 === 0) hs.push([S.tick, S.hash()]); }
    upd(hs.length ? { hash: hs } : null); return;
  }
  if (m.t === 'save') { postMessage({ t: 'save', s: S.save(), id: m.id }); return; }
  if (m.t === 'load') { S = new Sim(map, cfg); S.load(m.s); lastLab.t = -99; postMessage({ t: 'own', own: S.own.slice(), tick: S.tick }); upd({ full: 1 }); return; }
  if (m.t === 'can') { // építhető-e (a gombok és a kurzor jelzéséhez)
    const p = S.P[m.p]; postMessage({ t: 'can', id: m.id, ok: !!p && S.canBuild(p, m.k, m.c) }); return; }
};
