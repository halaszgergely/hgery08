/* HGWS Hódvölgy – izometrikus rajz. A mezők hátulról előre (x+y szerint) rajzolódnak: talajoszlop, gát, növény, víz, épület. */
import { W, H, N, EP, NOV, felszin, emeles, csempek, xy } from './sim.js?v=202612220333';

export const CAM = { ox: 0, oy: 0, z: 1 };
const TW = 48, TH = 24, HS = 13;
export const P = (x, y, z) => [(x - y) * TW / 2 * CAM.z + CAM.ox, (x + y) * TH / 2 * CAM.z - z * HS * CAM.z + CAM.oy];

const ARNY = (c, k) => { const m = c.match(/\d+/g).map(Number); return `rgb(${m.map(v => Math.round(v * k)).join(',')})`; };

function poly(g, pts, fill, stroke) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } }
// hasáb egy (x0,y0)–(x1,y1) alapterületen z0..z1 magasság között: tető + a két látható oldal
function hasab(g, x0, y0, x1, y1, z0, z1, top, side) {
  if (z1 > z0) {
    poly(g, [P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0)], ARNY(side, .78));
    poly(g, [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], ARNY(side, .62));
  }
  poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
}

const SZARAZ = [179, 154, 94], ZOLD = [95, 154, 58], KO = [216, 208, 176];
function talajSzin(S, i) {
  const h = S.h[i], n = Math.min(1, S.nedv[i] * 1.2);
  if (h <= 1) return '#7d6b4c';
  const mag = Math.max(0, (h - 2) * .06);
  const c = SZARAZ.map((v, k) => { const f = v + (ZOLD[k] - v) * n; return Math.round(f + (KO[k] - f) * mag); });
  return `rgb(${c.join(',')})`;
}

function fa(g, x, y, z, pg, szaraz) {
  const [cx, cy] = P(x + .5, y + .5, z), s = CAM.z * (.35 + Math.min(1, pg) * .65);
  g.fillStyle = '#5a3a1e'; g.fillRect(cx - 1.5 * s, cy - 10 * s, 3 * s, 10 * s);
  const c = szaraz ? '#8a7a3a' : pg >= 1 ? '#2f7a32' : '#4fa040';
  g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy - 28 * s); g.lineTo(cx + 9 * s, cy - 8 * s); g.lineTo(cx - 9 * s, cy - 8 * s); g.closePath(); g.fill();
  g.fillStyle = ARNY(c.startsWith('#') ? `rgb(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(',')})` : c, .8);
  g.beginPath(); g.moveTo(cx, cy - 34 * s); g.lineTo(cx + 7 * s, cy - 18 * s); g.lineTo(cx - 7 * s, cy - 18 * s); g.closePath(); g.fill();
}
function bokor(g, x, y, z, pg) {
  const [cx, cy] = P(x + .5, y + .5, z), s = CAM.z;
  g.fillStyle = '#3e7a34'; g.beginPath(); g.ellipse(cx, cy - 5 * s, 9 * s, 6 * s, 0, 0, 7); g.fill();
  if (pg >= 1) { g.fillStyle = '#d0345a'; for (const [dx, dy] of [[-4, -7], [3, -8], [0, -4], [5, -4], [-5, -3]]) { g.beginPath(); g.arc(cx + dx * s, cy + dy * s, 1.7 * s, 0, 7); g.fill(); } }
}
function repa(g, x, y, z, pg) {
  const s = CAM.z;
  for (const [ox, oy] of [[.3, .3], [.7, .3], [.3, .7], [.7, .7]]) {
    const [cx, cy] = P(x + ox, y + oy, z);
    g.fillStyle = '#5aa83a'; g.fillRect(cx - 1 * s, cy - (3 + 5 * pg) * s, 2 * s, (3 + 5 * pg) * s);
    if (pg >= 1) { g.fillStyle = '#e87a2a'; g.beginPath(); g.arc(cx, cy - 1 * s, 2 * s, 0, 7); g.fill(); }
  }
}
function epulet(g, S, b, kijelolt) {
  const e = EP[b.k], m = e.m, z = S.h[csempek(b.x, b.y, m)[0]];
  if (e.gat) return;   // a gát a talajoszlop része
  const mag = (b.k === 'kozpont' ? 2.6 : b.k === 'tartaly' ? 2.2 : m === 2 ? 1.8 : 1.4), sz = e.szin;
  const rgb = `rgb(${[1, 3, 5].map(i => parseInt(sz.slice(i, i + 2), 16)).join(',')})`;
  const pad = .12;
  hasab(g, b.x + pad, b.y + pad, b.x + m - pad, b.y + m - pad, z, z + mag, ARNY(rgb, b.akt ? 1.12 : .6), b.akt ? rgb : 'rgb(90,90,90)');
  if (b.k === 'szorofej' && b.akt && S.res.víz > 0) {   // permet
    const [cx, cy] = P(b.x + .5, b.y + .5, z + mag); const t = performance.now() / 300;
    g.fillStyle = 'rgba(140,210,255,.55)'; for (let k = 0; k < 6; k++) { const a = t + k, r = (k % 3 + 1) * 6 * CAM.z; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy - 6 * CAM.z + Math.sin(a) * r * .5, 1.6 * CAM.z, 0, 7); g.fill(); }
  }
  if (e.ikon && CAM.z > .4) { const [cx, cy] = P(b.x + m / 2, b.y + m / 2, z + mag); g.font = `${Math.round(15 * CAM.z * (m === 2 ? 1.3 : 1))}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.ikon, cx, cy); }
  if (e.mk && b.wk < e.mk && CAM.z > .4) { const [cx, cy] = P(b.x + m / 2, b.y + m / 2, z + mag + 1.6); g.fillStyle = '#ffcf5a'; g.font = `bold ${Math.round(12 * CAM.z)}px sans-serif`; g.textAlign = 'center'; g.fillText('!', cx, cy); }
  if (kijelolt) { const p = [P(b.x, b.y, z), P(b.x + m, b.y, z), P(b.x + m, b.y + m, z), P(b.x, b.y + m, z)]; g.beginPath(); p.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.strokeStyle = '#ffe29a'; g.lineWidth = 2; g.stroke(); }
}

/* hódok: egyszerű járkálók a lakóhelyek és a munkahelyek között (csak látvány) */
const hodok = [];
function hodLep(S, dt) {
  const lak = S.blds.filter(b => EP[b.k].lak), mh = S.blds.filter(b => EP[b.k].mk && b.wk);
  const db = Math.min(S.nep, 30);
  while (hodok.length > db) hodok.pop();
  while (hodok.length < db && lak.length) hodok.push({ t: Math.random(), v: .15 + Math.random() * .2, a: null, c: null });
  const kp = b => [b.x + EP[b.k].m / 2 + (Math.random() - .5) * .6, b.y + EP[b.k].m / 2 + (Math.random() - .5) * .6];
  for (const h of hodok) {
    h.t += dt * h.v;
    if (!h.a || h.t >= 1) { h.t = 0; const cel = mh.length ? mh[(Math.random() * mh.length) | 0] : lak[(Math.random() * lak.length) | 0]; h.a = h.c || kp(lak[(Math.random() * lak.length) | 0]); h.c = Math.random() < .5 ? kp(cel) : kp(lak[(Math.random() * lak.length) | 0]); }
  }
}

export function rajzol(g, S, cw, chh, dt, ui) {
  g.fillStyle = S.evszak === 'aszaly' ? '#1a120a' : '#0a1420'; g.fillRect(0, 0, cw, chh);
  hodLep(S, dt);
  const kij = ui.kijelolt, szel = ui.szellem;
  const hodokRend = new Map();
  for (const h of hodok) if (h.a) { const x = h.a[0] + (h.c[0] - h.a[0]) * h.t, y = h.a[1] + (h.c[1] - h.a[1]) * h.t; const k = Math.min(W - 1, Math.max(0, x | 0)) + Math.min(H - 1, Math.max(0, y | 0)); if (!hodokRend.has(k)) hodokRend.set(k, []); hodokRend.get(k).push([x, y]); }
  const szinRange = szel && EP[szel.k].r ? { cx: szel.x + (EP[szel.k].m - 1) / 2, cy: szel.y + (EP[szel.k].m - 1) / 2, r: EP[szel.k].r } : null;
  const bmap = new Map(S.blds.map(b => [b.id, b]));
  for (let s = 0; s <= W + H - 2; s++) {
    for (let x = Math.max(0, s - H + 1); x <= Math.min(W - 1, s); x++) {
      const y = s - x, i = y * W + x, h = S.h[i];
      const [sx, sy] = P(x + .5, y + .5, h);
      if (sx < -80 * CAM.z || sx > cw + 80 * CAM.z || sy < -120 * CAM.z || sy > chh + 140 * CAM.z) { continue; }
      // talajoszlop
      const top = talajSzin(S, i), jobb = x < W - 1 ? S.h[i + 1] : 0, elol = y < H - 1 ? S.h[i + W] : 0;
      if (jobb < h) poly(g, [P(x + 1, y, h), P(x + 1, y + 1, h), P(x + 1, y + 1, jobb), P(x + 1, y, jobb)], '#6b4a2c');
      if (elol < h) poly(g, [P(x, y + 1, h), P(x + 1, y + 1, h), P(x + 1, y + 1, elol), P(x, y + 1, elol)], '#553a22');
      poly(g, [P(x, y, h), P(x + 1, y, h), P(x + 1, y + 1, h), P(x, y + 1, h)], top, CAM.z > .8 ? 'rgba(0,0,0,.08)' : null);
      // gát / zsilip
      const em = emeles(S, i), b = S.ep[i] >= 0 ? bmap.get(S.ep[i]) : null;
      if (b && EP[b.k].gat) {
        const nyit = EP[b.k].nyit && b.nyitva;
        hasab(g, x + .05, y + .05, x + .95, y + .95, h, h + (nyit ? .25 : EP[b.k].gat), b.k === 'zsilip' ? (nyit ? '#7a8a9a' : '#9aaabb') : '#a08a6a', b.k === 'zsilip' ? 'rgb(90,104,120)' : 'rgb(130,108,80)');
      }
      // szellem és hatótáv
      if (szinRange && (x - szinRange.cx) ** 2 + (y - szinRange.cy) ** 2 <= szinRange.r ** 2 + .5) poly(g, [P(x, y, h), P(x + 1, y, h), P(x + 1, y + 1, h), P(x, y + 1, h)], 'rgba(255,226,154,.16)');
      // növény
      const nv = S.nov[i];
      if (nv && S.w[i] < .3) { const sz = S.nedv[i] < .3; if (nv === NOV.FA) fa(g, x, y, h, S.pg[i], sz); else if (nv === NOV.BOGYO) bokor(g, x, y, h, S.pg[i]); else repa(g, x, y, h, S.pg[i]); }
      // víz
      const w = S.w[i];
      if (w > .02) {
        const vz = h + em + w, a = Math.min(.82, .32 + w * .5), c = S.evszak === 'aszaly' ? `rgba(70,140,170,${a})` : `rgba(48,140,215,${a})`;
        const jv = x < W - 1 ? felszin(S, i + 1) + S.w[i + 1] : 0, ev = y < H - 1 ? felszin(S, i + W) + S.w[i + W] : 0;
        if (jv < vz - .05) poly(g, [P(x + 1, y, vz), P(x + 1, y + 1, vz), P(x + 1, y + 1, Math.max(jv, h + em)), P(x + 1, y, Math.max(jv, h + em))], `rgba(40,110,180,${a})`);
        if (ev < vz - .05) poly(g, [P(x, y + 1, vz), P(x + 1, y + 1, vz), P(x + 1, y + 1, Math.max(ev, h + em)), P(x, y + 1, Math.max(ev, h + em))], `rgba(30,95,160,${a})`);
        poly(g, [P(x, y, vz), P(x + 1, y, vz), P(x + 1, y + 1, vz), P(x, y + 1, vz)], c);
      }
      // épület (a 2×2-esek a legelső mezőjükön)
      if (b && !EP[b.k].gat && x === b.x + EP[b.k].m - 1 && y === b.y + EP[b.k].m - 1) epulet(g, S, b, kij === b.id);
      // hódok
      const hl = hodokRend.get(s);
      if (hl && x === Math.min(W - 1, s)) for (const [hx, hy] of hl) { const hi = Math.min(N - 1, (hy | 0) * W + (hx | 0)), [cx, cy] = P(hx, hy, S.h[hi]); g.fillStyle = '#6a3e1e'; g.beginPath(); g.ellipse(cx, cy - 3 * CAM.z, 3.2 * CAM.z, 2.4 * CAM.z, 0, 0, 7); g.fill(); g.fillStyle = '#3a2210'; g.beginPath(); g.arc(cx + 2.4 * CAM.z, cy - 4.2 * CAM.z, 1.5 * CAM.z, 0, 7); g.fill(); }
    }
  }
  // építési szellem (a tetején, hogy mindig látsszon)
  if (szel) {
    const e = EP[szel.k];
    for (const i of csempek(szel.x, szel.y, e.m).filter(i => i >= 0 && i < N)) { const [x, y] = xy(i); const h = S.h[i]; poly(g, [P(x, y, h), P(x + 1, y, h), P(x + 1, y + 1, h), P(x, y + 1, h)], szel.ok ? 'rgba(110,230,130,.45)' : 'rgba(240,90,80,.45)', szel.ok ? '#8ef0a0' : '#ff8a7a'); }
  }
  if (ui.kijMezo != null) { const [x, y] = xy(ui.kijMezo), h = S.h[ui.kijMezo] + emeles(S, ui.kijMezo); const p = [P(x, y, h), P(x + 1, y, h), P(x + 1, y + 1, h), P(x, y + 1, h)]; g.beginPath(); p.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.strokeStyle = '#ffe29a'; g.lineWidth = 2; g.stroke(); }
}

/* képernyőpont → mező: elölről hátra keresve az első, amelyiknek a teteje alatta van */
export function mezoAt(S, px, py) {
  for (let s = W + H - 2; s >= 0; s--) for (let x = Math.min(W - 1, s); x >= Math.max(0, s - H + 1); x--) {
    const y = s - x, i = y * W + x, z = S.h[i] + emeles(S, i);
    const [ax, ay] = P(x, y, z), [bx, by] = P(x + 1, y, z), [cx, cy] = P(x + 1, y + 1, z), [dx, dy] = P(x, y + 1, z);
    // rombuszon belül?
    const mx = (ax + cx) / 2, my = (ay + cy) / 2, hw = (bx - dx) / 2, hh = (cy - ay) / 2;
    if (Math.abs(px - mx) / hw + Math.abs(py - my) / hh <= 1) return i;
  }
  return -1;
}
// a kamera a kolóniaközpontra áll (ha nincs, a térkép közepére)
export function kozepre(cw, chh, S) {
  const sz = (W + H) * TW / 2, mag = (W + H) * TH / 2 + 6 * HS;
  CAM.z = Math.max(.45, Math.min(1.4, Math.min(cw / sz, chh / mag) * 1.7));
  const k = S?.blds?.find(b => b.k === 'kozpont'), cx = k ? k.x + 1 : W / 2, cy = k ? k.y + 1 : H / 2, z = k ? S.h[k.y * W + k.x] : 3;
  CAM.ox = cw / 2 - (cx - cy) * TW / 2 * CAM.z; CAM.oy = chh / 2 - (cx + cy) * TH / 2 * CAM.z + z * HS * CAM.z;
}
