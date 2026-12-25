/* Térképrendező a földközeli játékhoz (Vízfuvar): az OSM-utak és -házak ütközéseit oldja fel, mielőtt kirajzolódnak.
   - útszélesség: két párhuzamos út nem fedi egymást, a szűk utcában keskenyebb az út, járda csak ott van, ahol elfér;
   - házak: ami az útra lógna, arrébb kerül; a nagy épületből a rálógó rész marad ki; ami sehogy sem fér el, kimarad;
   - magasság: a felüljáró rámpán emelkedik az alsó út, vasút, víz fölé, a vasúti átjáró és a patak fölötti út is a szintje fölött fut;
   - a járda, a szegély és a felfestés nem fut át a keresztező út burkolatán, a kanyarokban az útszalag rés nélkül fordul.
   Minden 1 km-es csonkonként, gyorstárazva számolódik; a szomszédos csonkok ugyanazt az eredményt kapják. */
const W = [5.5, 6.5, 8, 9.5, 10.5, 11.5], JARDA = 1.9, HK = 64;
const key = (x, z) => Math.round(x * 2) * 4194304 + Math.round(z * 2), lk = (i, j) => i * 100000 + j;

export function createRendez({ LEAF, ground, viz: vizE, pontok = [], nyersUt, nyersHaz, folyok, sinek, lin, ROADC, lift, tiltott = [] }) {
  const U = new Map(), H = new Map(), KESZ = new Map(), IDX = new Map(), HIDX = new Map(), RH = new Map();
  let hatar = 0; let SZELET = 3.5; const lejart = () => performance.now() > hatar;   /* egy képkockában legfeljebb ennyi ms: a többi a következőre marad */
  const memo = (m, i, j, fn) => { const k = lk(i, j); let v = m.get(k); if (v === undefined) { if (lejart()) return null; v = fn(); if (v === null) return null; m.set(k, v); if (m.size > 260) { let n = 60; for (const q of m.keys()) { m.delete(q); if (!--n) break; } } } return v; };
  const zonaban = (x, z, r = 0) => tiltott.some(t => { const dx = x - t.x, dz = z - t.z, c = Math.cos(t.rot), s = Math.sin(t.rot); return Math.abs(dx * c - dz * s) < t.hw + r && Math.abs(dx * s + dz * c) < t.hd + r; });
  const utak = (i, j) => memo(U, i, j, () => { const r = nyersUt(i * LEAF, j * LEAF); if (!r) return null; const out = [];
    for (let k = 0; k < r.length; k += 5) { const ax = r[k], az = r[k + 1], bx = r[k + 2], bz = r[k + 3], f = r[k + 4], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; const cl = f & 7, dirt = !cl && !(f & 32);
      const e = { ax, az, bx, bz, f, cl, dirt, L, ux: (bx - ax) / L, uz: (bz - az) / L, w: dirt ? 3.4 : W[cl], jo: 0, ba: 0, ka: key(ax, az), kb: key(bx, bz), rejt: false, hid: !!(f & 8), hazTol: [] }; e.nx = -e.uz; e.nz = e.ux; e.w0 = e.w; out.push(e);
      if (tiltott.length && !e.hid && zonaban((ax + bx) / 2, (az + bz) / 2, -2) && cl < 2) e.rejt = true; }
    return out; });
  const hazak = (i, j) => memo(H, i, j, () => { const r = nyersHaz(i * LEAF, j * LEAF); if (!r) return null; for (const h of r) keret(h); return tiltott.length ? r.filter(h => !(zonaban(h.X, h.Z, 2) || h.ring.some(p => zonaban(p[0], p[1], 1)))) : r; });
  const keret = h => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of h.ring) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } h.b = [x0, z0, x1, z1]; };
  /* 64 m-es rács egy csonk és a nyolc szomszédja elemeivel */
  const racs = () => { const m = new Map(); return { tesz(o, x0, z0, x1, z1) { for (let i = Math.floor(x0 / HK); i <= Math.floor(x1 / HK); i++) for (let j = Math.floor(z0 / HK); j <= Math.floor(z1 / HK); j++) { const k = lk(i, j); let a = m.get(k); if (!a) m.set(k, a = []); a.push(o); } },
    ker(x0, z0, x1, z1) { const s = new Set(); for (let i = Math.floor(x0 / HK); i <= Math.floor(x1 / HK); i++) for (let j = Math.floor(z0 / HK); j <= Math.floor(z1 / HK); j++) { const a = m.get(lk(i, j)); if (a) for (const o of a) s.add(o); } return s; } }; };
  const szomszed = (i, j, fn) => { let ok = true; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (fn(i + a, j + b) === null) ok = false; return ok; };
  const uIdx = (i, j) => memo(IDX, i, j, () => { const r = racs(), cs = new Map(), mind = []; if (!szomszed(i, j, (a, b) => { const u = utak(a, b); if (!u) return null; for (const e of u) { mind.push(e); r.tesz(e, Math.min(e.ax, e.bx), Math.min(e.az, e.bz), Math.max(e.ax, e.bx), Math.max(e.az, e.bz)); for (const k of [e.ka, e.kb]) { const q = cs.get(k); if (q) q.push(e); else cs.set(k, [e]); } } return 1; })) return null; r.cs = cs; r.mind = mind; return r; });
  const hIdx = (i, j) => memo(HIDX, i, j, () => { const r = racs(); if (!szomszed(i, j, (a, b) => { const h = hazak(a, b); if (!h) return null; for (const o of h) r.tesz(o, ...o.b); return 1; })) return null; return r; });
  const kozel = (r, e, m) => r.ker(Math.min(e.ax, e.bx) - m, Math.min(e.az, e.bz) - m, Math.max(e.ax, e.bx) + m, Math.max(e.az, e.bz) + m);
  /* a ház távolsága az út tengelyétől a két oldalon (csak az út hossza mentén), és hogy keresztezi-e a tengelyt */
  function tav(e, ring, ext = .8) { let jo = 1e9, ba = 1e9, ker = false; const n = ring.length; let bent = false; const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) { const p = ring[j], q = ring[i]; if ((p[1] > mz) !== (q[1] > mz) && mx < (q[0] - p[0]) * (mz - p[1]) / (q[1] - p[1]) + p[0]) bent = !bent;
      let s0 = (p[0] - e.ax) * e.ux + (p[1] - e.az) * e.uz, l0 = (p[0] - e.ax) * e.nx + (p[1] - e.az) * e.nz, s1 = (q[0] - e.ax) * e.ux + (q[1] - e.az) * e.uz, l1 = (q[0] - e.ax) * e.nx + (q[1] - e.az) * e.nz;
      const a = -ext, b = e.L + ext; if (s0 < a && s1 < a || s0 > b && s1 > b) continue; const v = (s, l, s2, l2, c) => l + (l2 - l) * (c - s) / (s2 - s);
      if (s0 < a) { l0 = v(s0, l0, s1, l1, a); s0 = a; } else if (s0 > b) { l0 = v(s0, l0, s1, l1, b); s0 = b; } if (s1 < a) { l1 = v(s0, l0, s1, l1, a); s1 = a; } else if (s1 > b) { l1 = v(s0, l0, s1, l1, b); s1 = b; }
      if (l0 * l1 <= 0) ker = true; for (const l of [l0, l1]) if (l >= 0) jo = Math.min(jo, l); else ba = Math.min(ba, -l); }
    return { jo, ba, ker: ker || bent }; }
  /* végleges szélességek egy csonk útjaira */
  const kesz = (i, j) => memo(KESZ, i, j, () => { const u = utak(i, j), r = uIdx(i, j), h = hIdx(i, j); if (!u || !r || !h) return null;
    for (const e of u) { let w = e.w0, jo = 1e9, ba = 1e9;
      for (const g of kozel(r, e, 16)) { if (g === e) continue; const c = e.ux * g.ux + e.uz * g.uz; if (Math.abs(c) < .966) continue; const kozos = e.ka === g.ka || e.ka === g.kb || e.kb === g.ka || e.kb === g.kb;
        let s0 = (g.ax - e.ax) * e.ux + (g.az - e.az) * e.uz, s1 = (g.bx - e.ax) * e.ux + (g.bz - e.az) * e.uz; const l0 = (g.ax - e.ax) * e.nx + (g.az - e.az) * e.nz, l1 = (g.bx - e.ax) * e.nx + (g.bz - e.az) * e.nz, a = Math.max(0, Math.min(s0, s1)), b = Math.min(e.L, Math.max(s0, s1)); if (b - a < Math.min(6, .4 * Math.min(e.L, g.L))) continue;
        const at = s => l0 + (l1 - l0) * (s - s0) / (s1 - s0 || 1), l = at((a + b) / 2), d = kozos ? Math.abs(l) : Math.min(Math.abs(at(a)), Math.abs(at(b))); if (e.hid !== g.hid && !kozos) continue;
        if (d < 1.8) { if (!kozos && !e.hid && b - a > e.L * .7 && (g.cl > e.cl || g.cl === e.cl && (g.L > e.L || g.L === e.L && g.ka > e.ka))) e.rejt = true; continue; }
        const elf = 2 * (d - .5) * e.w0 / (e.w0 + g.w0); if (elf < w) w = Math.max(3, elf); if (l > 0) jo = Math.min(jo, d - g.w0 / 2); else ba = Math.min(ba, d - g.w0 / 2); }
      const min = e.dirt ? 2.6 : e.cl >= 2 ? 6 : e.cl ? 5 : 3.6;
      if (!e.hid) for (const q of kozel(h, e, 8)) { const t = tav(e, q.ring); if (t.ker) continue; const d = Math.min(t.jo, t.ba); if (d < w / 2 + .35) w = Math.min(w, Math.max(min, 2 * (d - .35))); jo = Math.min(jo, t.jo); ba = Math.min(ba, t.ba); }
      e.w = w; const j1 = d => { const s = Math.min(JARDA, d - w / 2 - .25); return s < .7 ? 0 : s; }; if ((e.f & 32) && !e.dirt && e.cl <= 3) { e.jo = j1(jo); e.ba = j1(ba); } }
    return true; });
  const vag = (ring, e, old, d) => { const l = p => old * ((p[0] - e.ax) * e.nx + (p[1] - e.az) * e.nz) - d, out = []; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const p = ring[j], q = ring[i], a = l(p), b = l(q); if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } if (b >= 0) out.push(q); }
    return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .05; }); };
  const ter = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
  const benn = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const stat = { tolt: 0, vagott: 0, kihagyott: 0, rendben: 0 };
  /* a csonk házai a végleges helyükön */
  const rendHazak = (i, j) => memo(RH, i, j, () => { const h = hazak(i, j); let ok = !!h; if (!szomszed(i, j, (a, b) => kesz(a, b)) || !ok) return null; const r = uIdx(i, j), hi = hIdx(i, j), out = [], xs = sinek(i * LEAF, j * LEAF), vas = [];
    for (let k = 0; k < xs.length; k += 4) { const L = Math.hypot(xs[k + 2] - xs[k], xs[k + 3] - xs[k + 1]); if (L < .1) continue; const e = { ax: xs[k], az: xs[k + 1], bx: xs[k + 2], bz: xs[k + 3], L, ux: (xs[k + 2] - xs[k]) / L, uz: (xs[k + 3] - xs[k + 1]) / L, w: 5 }; e.nx = -e.uz; e.nz = e.ux; vas.push(e); }
    for (const o of h) { let ring = o.ring, kis = o.rect && o.h <= 9, X = o.X, Z = o.Z, tx = 0, tz = 0, jo = true, valt = false; const [x0, z0, x1, z1] = o.b, el = [...r.ker(x0 - 9, z0 - 9, x1 + 9, z1 + 9)].filter(e => !e.rejt); for (const e of vas) if (Math.max(e.ax, e.bx) > x0 - 6 && Math.min(e.ax, e.bx) < x1 + 6 && Math.max(e.az, e.bz) > z0 - 6 && Math.min(e.az, e.bz) < z1 + 6) el.push(e);
      const baj = (e, rg) => { const t = tav(e, rg), kell = e.w / 2 + .3; if (!t.ker && t.jo >= kell - .06 && t.ba >= kell - .06) return null; const old = (X - e.ax) * e.nx + (Z - e.az) * e.nz >= 0 ? 1 : -1; return { old, kell }; };
      const mely = (e, rg, old, kell) => { let m = 1e9; for (let i = 0; i < rg.length; i++) { const p = rg[i], q = rg[(i + 1) % rg.length]; for (let k = 0; k < 4; k++) { const x = p[0] + (q[0] - p[0]) * k / 4, z = p[1] + (q[1] - p[1]) * k / 4, s = (x - e.ax) * e.ux + (z - e.az) * e.uz; if (s < -2.5 || s > e.L + 2.5) continue; m = Math.min(m, old * ((x - e.ax) * e.nx + (z - e.az) * e.nz)); } } return m > 1e8 ? 0 : kell - m; };
      if (kis) { for (let it = 0; it < 5; it++) { let volt = false; for (const e of el) { const b = baj(e, ring); if (!b) continue; const d = mely(e, ring, b.old, b.kell) + .1; if (d <= 0) continue; volt = true; valt = true; const dx = e.nx * b.old * d, dz = e.nz * b.old * d; tx += dx; tz += dz; X += dx; Z += dz; ring = ring.map(p => [p[0] + dx, p[1] + dz]); if (Math.hypot(tx, tz) > 7) break; } if (!volt || Math.hypot(tx, tz) > 7) break; }
        jo = Math.hypot(tx, tz) <= 7 && !(valt && el.some(e => baj(e, ring)));
        if (jo && valt && Math.hypot(tx, tz) > .8) for (const q of hi.ker(x0 - 8, z0 - 8, x1 + 8, z1 + 8)) if (q !== o && (benn(q.ring, X, Z) || ring.some(p => benn(q.ring, p[0], p[1])) && !o.ring.some(p => benn(q.ring, p[0], p[1])))) { jo = false; break; } }
      else { const t0 = ter(ring); for (const e of el) { const b = baj(e, ring); if (!b) continue; valt = true; ring = vag(ring, e, b.old, b.kell); if (ring.length < 3 || ter(ring) < Math.max(20, t0 * .45)) { jo = false; break; } } if (jo && valt) { X = Z = 0; for (const p of ring) { X += p[0] / ring.length; Z += p[1] / ring.length; } } }
      // a fuvarcélok (rakodóhelyek) szabadon maradnak: a ház összébb húzódik, vagy kimarad
      if (jo) for (const [px, pz] of pontok) { if (px < x0 - 9 || px > x1 + 9 || pz < z0 - 9 || pz > z1 + 9) continue; let k = 0; const bajos = () => benn(ring, px, pz) || [0, 1, 2, 3].some(q => benn(ring, px + [2, -2, 0, 0][q], pz + [0, 0, 2, -2][q])); while (bajos() && k++ < 5) { ring = ring.map(p => [X + (p[0] - X) * .86, Z + (p[1] - Z) * .86]); valt = true; } if (bajos()) { jo = false; break; } }
      if (!jo) { stat.kihagyott++; continue; } if (valt) kis ? stat.tolt++ : stat.vagott++; else stat.rendben++;
      out.push(valt ? { ring, h: o.h, X, Z, rect: o.rect && kis, m: [o.X, o.Z] } : o); }
    return out; });

  /* ---- magasságok: hídláncok + rámpák egy csonk környékén ---- */
  const lejt = (d, need) => { const [p, t, m] = need < 1.2 ? [4, 8, .06] : [9, 30, .075]; return d < p ? 0 : d < p + t ? m * (d - p) ** 2 / (2 * t) : m * (d - p - t / 2); };
  function* magas(i, j) { const r = uIdx(i, j), cs = r.cs, HN = new Map(), fix = new Set(), szom = new Map();
    for (const e of r.mind) { e.src = null; e.ra = e.rb = null; e.pa = e.pb = false; e.jel = 0; if (!e.hid) continue; for (const [p, q] of [[e.ka, e.kb], [e.kb, e.ka]]) { let a = szom.get(p); if (!a) szom.set(p, a = []); a.push([q, e.L]); } HN.set(e.ka, ground(e.ax, e.az)); HN.set(e.kb, ground(e.bx, e.bz)); }
    for (const [k, a] of szom) if (a.length === 1 || cs.get(k).some(e => !e.hid)) fix.add(k);
    for (let it = 0; it < 200; it++) { let v = 0; for (const [k, a] of szom) { if (fix.has(k)) continue; let t = 0, w = 0; for (const [q, L] of a) { t += HN.get(q) / L; w += 1 / L; } const uj = t / w; v = Math.max(v, Math.abs(uj - HN.get(k))); HN.set(k, uj); } if (v < .01) break; }
    for (const e of r.mind) if (e.hid) { e.ha = HN.get(e.ka); e.hb = HN.get(e.kb); }
    const alap = (e, s) => e.hid ? e.ha + (e.hb - e.ha) * s / e.L : ground(e.ax + e.ux * s, e.az + e.uz * s);
    const src = (e, s, need) => { if (need > .05) { (e.src || (e.src = [])).push([s, need]); } };
    const metsz = (e, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, c = e.ux * dz - e.uz * dx; if (Math.abs(c) < 1e-6) return -1; const s = ((ax - e.ax) * dz - (az - e.az) * dx) / c, t = ((ax - e.ax) * e.uz - (az - e.az) * e.ux) / c; return s >= 0 && s <= e.L && t >= 0 && t <= 1 ? s : -1; };
    const X0 = (i - .3) * LEAF, Z0 = (j - .3) * LEAF, S = LEAF * 1.6, bel = e => Math.max(e.ax, e.bx) > X0 && Math.min(e.ax, e.bx) < X0 + S && Math.max(e.az, e.bz) > Z0 && Math.min(e.az, e.bz) < Z0 + S;
    let sz = 0; for (const e of r.mind) { if (e.rejt || !bel(e)) continue; if (!(++sz % 12) && lejart()) yield;
      const n = Math.max(1, Math.ceil(e.L / 10)); for (let k = 0; k <= n; k++) { const s = e.L * k / n, x = e.ax + e.ux * s, z = e.az + e.uz * s, g = ground(x, z), viz = vizE(x, z); if (e.hid) src(e, s, g + (viz ? 2 : .2) - alap(e, s)); else if (viz && !e.dirt) src(e, s, 1.0); }
      if (e.hid) for (const g of kozel(r, e, 0)) { if (g.hid || g.rejt || g === e || g.ka === e.ka || g.ka === e.kb || g.kb === e.ka || g.kb === e.kb) continue; const s = metsz(e, g.ax, g.az, g.bx, g.bz); if (s < 0) continue; const x = e.ax + e.ux * s, z = e.az + e.uz * s; src(e, s, ground(x, z) + (g.dirt ? 3.6 : 5.3) - alap(e, s)); g.pa = g.pb = true; g.alul = true; } }
    for (const [lista, mit] of [[folyok, 0], [sinek, 1]]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const f = lista((i + a) * LEAF, (j + b) * LEAF), sz = mit ? 4 : 5;
      for (let k = 0; k < f.length; k += sz) { if (!(k % 40) && lejart()) yield; const ax = f[k], az = f[k + 1], bx = f[k + 2], bz = f[k + 3]; if (Math.max(ax, bx) < X0 || Math.min(ax, bx) > X0 + S || Math.max(az, bz) < Z0 || Math.min(az, bz) > Z0 + S) continue;
        for (const e of r.ker(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz))) { if (e.rejt) continue; const s = metsz(e, ax, az, bx, bz); if (s < 0) continue; const x = e.ax + e.ux * s, z = e.az + e.uz * s, g = ground(x, z); if (e.hid) src(e, s, g + (mit ? 6 : 1.7) - alap(e, s)); else src(e, s, mit ? .4 : .32); } } }
    // a csomópontokba terjedő emelés (a rámpa az út mentén halad)
    const pin = new Set(); for (const e of r.mind) if (e.alul) { pin.add(e.ka); pin.add(e.kb); e.alul = false; } for (const e of r.mind) { e.pa = pin.has(e.ka) && !e.hid; e.pb = pin.has(e.kb) && !e.hid; }
    const N = new Map(), sor = [], ert = q => q[0] - lejt(q[1], q[0]), be = (k, need, d) => { const v = need - lejt(d, need); if (v < .03 || pin.has(k)) return; const o = N.get(k); if (!o || ert(o) < v - .001) { N.set(k, [need, d]); sor.push(k); } };
    for (const e of r.mind) if (e.src) for (const [s, need] of e.src) { be(e.ka, need, s); be(e.kb, need, e.L - s); }
    for (let q = 0; q < sor.length && q < 60000; q++) { const k = sor[q], [need, d] = N.get(k); for (const e of cs.get(k) || []) { if (e.rejt) continue; be(e.ka === k ? e.kb : e.ka, need, d + e.L); } }
    for (const e of r.mind) { e.ra = N.get(e.ka) || null; e.rb = N.get(e.kb) || null; e.emelt = !!(e.src || e.ra || e.rb); }
    const emel = (e, s) => { if (!e.emelt) return 0; let m = 0; if (e.ra) m = Math.max(m, e.ra[0] - lejt(e.ra[1] + s, e.ra[0])); if (e.rb) m = Math.max(m, e.rb[0] - lejt(e.rb[1] + e.L - s, e.rb[0])); if (e.src) for (const [q, need] of e.src) m = Math.max(m, need - lejt(Math.abs(s - q), need)); if (e.pa && !e.src) m = Math.min(m, s * .15); if (e.pb && !e.src) m = Math.min(m, (e.L - s) * .15); return m; };
    return { alap, emel, r }; }

  /* ---- az útfelületek egy csonkhoz ---- */
  const G = 125;
  /* egyszerre egy csonk épül, szeletekben; null, amíg nincs kész */
  let akt = null;
  function epit(i, j) { const k = lk(i, j), most = performance.now(); if (akt && akt.k !== k) { if (most - akt.t < 800) return null; akt = null; } hatar = most + SZELET; if (!akt) { if (!szomszed(i, j, (a, b) => kesz(a, b))) return null; akt = { k, g: epito(i, j), t: most }; }
    akt.t = most; const q = akt.g.next(); if (!q.done) return null; akt = null; return q.value; }
  function* epito(i, j) { const { alap, emel, r } = yield* magas(i, j), cs = r.cs, x0 = i * LEAF, z0 = j * LEAF, pos = [], col = [], faj = [], segs = [], h2 = [], falak = []; let K = 0;
    const cl0 = ROADC.map(lin), foldC = lin([.5, .43, .32]), C = { szeg: lin([.74, .73, .7]), jar: lin([.56, .55, .52]), feh: lin([.9, .9, .86]), bet: lin([.47, .46, .44]), kor: lin([.52, .54, .56]) };
    const v = (p, c) => { pos.push(p[0] - x0, p[1], p[2] - z0); col.push(c[0], c[1], c[2]); faj.push(K); }, negy = (a, b, c, d, rgb) => { v(a, rgb); v(b, rgb); v(c, rgb); v(b, rgb); v(d, rgb); v(c, rgb); };
    // kanyarok: két út találkozásánál közös szögfelező (a szalag rés nélkül fordul), közös szélesség
    const veg = (e, a) => { if (e.veg?.[a]) return e.veg[a]; const k = a ? e.kb : e.ka, l = (cs.get(k) || []).filter(q => !q.rejt); let n = [e.nx, e.nz], w = e.w, g = null; if (l.length === 2 && e.ka !== e.kb) { g = l[0] === e ? l[1] : l[0]; if (g === e || g.dirt !== e.dirt) g = null; }
      if (g) { const irany = (g.ka === k) === !!a ? 1 : -1, mx = e.nx + g.nx * irany, mz = e.nz + g.nz * irany, m = Math.hypot(mx, mz); if (m > 1.2) { const c = (mx * e.nx + mz * e.nz) / m; n = [mx / m / c, mz / m / c]; w = Math.min(e.w, g.w); } else g = null; }
      (e.veg || (e.veg = []))[a] = { n, w, tars: g, fok: l.filter(q => !q.dirt).length }; return e.veg[a]; };
    for (const e of r.mind) e.veg = null;
    const mag = (e, s, x, z, l) => (e.hid ? alap(e, s) : ground(x, z)) + emel(e, s) + l;
    /* szalag az út mentén: o0/o1 a két széle (függvény: út vége → eltolás), s0…s1 az út hossza mentén */
    const szal = (e, o0, o1, s0, s1, rgb, l) => { if (s1 - s0 < .05) return; const A = veg(e, 0), B = veg(e, 1), p = (o, t) => { const a = o(A.w), b = o(B.w); return [e.ax + A.n[0] * a + (e.bx - e.ax + B.n[0] * b - A.n[0] * a) * t, e.az + A.n[1] * a + (e.bz - e.az + B.n[1] * b - A.n[1] * a) * t]; }, t0 = s0 / e.L, t1 = s1 / e.L, ts = [t0, t1], ls = e.emelt ? 5 : 9, n = Math.ceil((s1 - s0) / ls);
      for (let k = 1; k < n; k++) ts.push(t0 + (t1 - t0) * k / n);
      if (!e.hid) for (const o of [o0, o1]) { const P = p(o, 0), Q = p(o, 1); for (const [a, d] of [[P[0], Q[0] - P[0]], [P[1], Q[1] - P[1]], [P[0] + P[1], Q[0] + Q[1] - P[0] - P[1]]]) { if (Math.abs(d) < 1e-6) continue; const a0 = a + d * t0, a1 = a + d * t1; for (let k = Math.ceil(Math.min(a0, a1) / G); k <= Math.floor(Math.max(a0, a1) / G); k++) { const t = (k * G - a) / d; if (t > t0 && t < t1) ts.push(t); } } }
      ts.sort((a, b) => a - b); let e0 = null, e1 = null, tp = 0; for (const t of ts) { if (e0 && t - tp < 1e-5) continue; const a = p(o0, t), b = p(o1, t), P = [a[0], mag(e, t * e.L, a[0], a[1], l), a[1]], Q = [b[0], mag(e, t * e.L, b[0], b[1], l), b[1]];
        if (e0) { const mx = (e0[0] + Q[0]) / 2, mz = (e0[2] + Q[2]) / 2; if (!e.hid && Math.abs(e0[1] + Q[1] - e1[1] - P[1]) > .02 && Math.abs((e0[1] + Q[1]) / 2 - mag(e, (t + tp) / 2 * e.L, mx, mz, l)) < Math.abs((e1[1] + P[1]) / 2 - mag(e, (t + tp) / 2 * e.L, mx, mz, l))) { v(e1, rgb); v(Q, rgb); v(e0, rgb); v(Q, rgb); v(P, rgb); v(e0, rgb); } else negy(e1, Q, e0, P, rgb); }
        e0 = P; e1 = Q; tp = t; } };
    /* az út egy (oldalra eltolt) sávjának azok a szakaszai, amelyek nem esnek más út burkolatára */
    const szabad = (e, off, m, s0 = 0, s1 = e.L) => { const A = veg(e, 0), B = veg(e, 1), oa = off(A.w), ob = off(B.w), ax = e.ax + A.n[0] * oa, az = e.az + A.n[1] * oa, dx = e.bx + B.n[0] * ob - ax, dz = e.bz + B.n[1] * ob - az, ki = [];
      for (const g of e.koz) { if (g === A.tars || g === B.tars) continue; const ps = (ax - g.ax) * g.ux + (az - g.az) * g.uz, pl = (ax - g.ax) * g.nx + (az - g.az) * g.nz, ds = dx * g.ux + dz * g.uz, dl = dx * g.nx + dz * g.nz; let a = 0, b = 1; for (const [q, d, lo, hi] of [[ps, ds, -m, g.L + m], [pl, dl, -g.w / 2 - m, g.w / 2 + m]]) { if (Math.abs(d) < 1e-9) { if (q < lo || q > hi) a = 2; } else { const t0 = (lo - q) / d, t1 = (hi - q) / d; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); } } if (a < b) ki.push([a * e.L, b * e.L]); }
      ki.sort((a, b) => a[0] - b[0]); const out = []; let s = s0; for (const [a, b] of ki) { if (a > s) out.push([s, Math.min(a, s1)]); s = Math.max(s, b); if (s >= s1) break; } if (s < s1) out.push([s, s1]); return out.filter(q => q[1] - q[0] > .25); };
    const xs = sinek(x0, z0), sinen = (x, z, m) => { for (let k = 0; k < xs.length; k += 4) { const dx = xs[k + 2] - xs[k], dz = xs[k + 3] - xs[k + 1], t = Math.max(0, Math.min(1, ((x - xs[k]) * dx + (z - xs[k + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - xs[k] - dx * t, z - xs[k + 1] - dz * t) < m) return true; } return false; };
    const sajat = r.mind.filter(e => Math.floor((e.ax + e.bx) / 2 / LEAF) === i && Math.floor((e.az + e.bz) / 2 / LEAF) === j); let db = 0; for (const e of sajat) { if (e.rejt) continue; if (!(++db % 6) && lejart()) yield; const l0 = lift + e.cl * .01, rgb = e.dirt ? foldC : cl0[e.cl], fel = q => w => q * w / 2;
      e.koz = [...kozel(r, e, 12)].filter(g => g !== e && !g.rejt && !g.dirt && (g.hid === e.hid || g.ka === e.ka || g.ka === e.kb || g.kb === e.ka || g.kb === e.kb));
      K = e.dirt ? 4 : 0; szal(e, fel(-1), w => 0, 0, e.L, rgb, l0); szal(e, w => 0, fel(1), 0, e.L, rgb, l0);
      const magasE = e.emelt || e.hid;
      if (!e.dirt) { for (const o of [-1, 1]) { const jw = o > 0 ? e.jo : e.ba; if (jw && !e.hid) { K = 3; for (const [a, b] of szabad(e, w => o * (w / 2 + .08), .05)) szal(e, w => o > 0 ? w / 2 : -w / 2 - .16, w => o > 0 ? w / 2 + .16 : -w / 2, a, b, C.szeg, l0 + .07); K = 1; for (const [a, b] of szabad(e, w => o * (w / 2 + .16 + jw / 2), .3)) szal(e, w => o > 0 ? w / 2 + .16 : -w / 2 - .16 - jw, w => o > 0 ? w / 2 + .16 + jw : -w / 2 - .16, a, b, C.jar, l0 + .05); }
          if (e.cl >= 2) { K = 2; for (const [a, b] of szabad(e, w => o * (w / 2 - .35), .3)) szal(e, w => o * (w / 2 - .35) - .065, w => o * (w / 2 - .35) + .065, a, b, C.feh, l0 + .016); } }
        K = 2; const fa = veg(e, 0).fok, fb = veg(e, 1).fok; if (e.cl >= 1 && e.w >= 5.4) for (let s = 1.5; s + 3 < e.L; s += 9) for (const [a, b] of szabad(e, () => 0, .4, s, s + 3)) if (b - a > 1) szal(e, () => -.07, () => .07, a, b, C.feh, l0 + .015);
        if ((e.f & 32) && e.cl >= 1 && e.cl <= 3 && e.L > 22 && !e.hid) for (const [fk, veg0] of [[fa, 0], [fb, 1]]) { if (fk < 3) continue; const sz = szabad(e, () => 0, .5), d = veg0 ? e.L - (sz.length ? sz[sz.length - 1][1] : 0) : sz.length ? sz[0][0] : 1e9; if (d > 14 || d + 5 > e.L) continue; const s0 = d + 1.2, a = veg0 ? e.L - s0 - 3 : s0; if (e.koz.some(g => { const x = e.ax + e.ux * (a + 1.5), z = e.az + e.uz * (a + 1.5), s = (x - g.ax) * g.ux + (z - g.az) * g.uz; return g !== veg(e, 0).tars && g !== veg(e, 1).tars && s > -1 && s < g.L + 1 && Math.abs((x - g.ax) * g.nx + (z - g.az) * g.nz) < g.w / 2 + e.w / 3; })) continue;
          for (let o = -e.w / 2 + .6; o <= e.w / 2 - .5; o += 1) szal(e, () => o - .25, () => o + .25, a, a + 3, C.feh, l0 + .018); } }
      // töltés oldala, hídszerkezet, korlát, pillérek
      if (magasE) { const n = Math.max(1, Math.ceil(e.L / 5)); for (const o of [-1, 1]) { const el = w => o * (w / 2 + .2); for (const [a0, b0] of szabad(e, el, .1)) { const m = Math.max(1, Math.ceil((b0 - a0) / 5)); let P = null, D = 0; const A = veg(e, 0), B = veg(e, 1);
            for (let k = 0; k <= m; k++) { const s = a0 + (b0 - a0) * k / m, t = s / e.L, oa = el(A.w), ob = el(B.w), x = e.ax + e.ux * s + A.n[0] * oa * (1 - t) + B.n[0] * ob * t, z = e.az + e.uz * s + A.n[1] * oa * (1 - t) + B.n[1] * ob * t, g = ground(x, z), h = mag(e, s, x, z, l0), Q = [x, h, z], d = h - g;
              if (P) { const al = (p, dd) => [p[0], e.hid ? p[1] - .9 : p[1] - dd - .3, p[2]], fl = (p, y) => [p[0], p[1] + y, p[2]]; if (Math.max(d, D) > .16) { K = 6; const a = al(P, D), b = al(Q, d); negy(P, Q, a, b, C.bet); negy(Q, P, b, a, C.bet); }
                if (e.hid || Math.min(d, D) > .9) { K = 7; for (const [y0, y1] of [[.45, .78], [0, 0]]) if (y1) { negy(fl(P, y1), fl(Q, y1), fl(P, y0), fl(Q, y0), C.kor); negy(fl(Q, y1), fl(P, y1), fl(Q, y0), fl(P, y0), C.kor); } const c = [P[0] + e.ux * .1, P[1], P[2] + e.uz * .1]; negy(fl(P, .5), fl(c, .5), P, c, C.kor); negy(fl(c, .5), fl(P, .5), c, P, C.kor);
                  if (!e.hid || d > 1.2) falak.push([[P[0], P[2]], [Q[0], Q[2]], [Q[0] + e.nx * o * .15, Q[2] + e.nz * o * .15], [P[0] + e.nx * o * .15, P[2] + e.nz * o * .15]]); } }
              P = Q; D = d; } } }
        if (e.hid) { K = 8; const hs = e.w / 2 + .2; for (let k = 0; k < n; k++) { const s = e.L * k / n, t = e.L * (k + 1) / n, q = (s2, o) => { const x = e.ax + e.ux * s2 + e.nx * o * hs, z = e.az + e.uz * s2 + e.nz * o * hs; return [x, mag(e, s2, x, z, l0) - .9, z]; }; negy(q(s, -1), q(t, -1), q(s, 1), q(t, 1), C.bet); }
          for (let s = Math.min(9, e.L / 2); s < e.L - 4; s += 18) { const x = e.ax + e.ux * s, z = e.az + e.uz * s, g = ground(x, z), h = mag(e, s, x, z, l0) - .9; if (h - g < 2.2 || [...r.ker(x - 9, z - 9, x + 9, z + 9)].some(q => { if (q === e || q.hid || q.rejt) return false; const u = (x - q.ax) * q.ux + (z - q.az) * q.uz; return u > -4 && u < q.L + 4 && Math.abs((x - q.ax) * q.nx + (z - q.az) * q.nz) < q.w / 2 + e.w * .4; })) continue;
            for (const o of e.w > 7 ? [-.3, .3] : [0]) { const px = x + e.nx * o * e.w, pz = z + e.nz * o * e.w; if (sinen(px, pz, 3.2)) continue; K = 6; const c = [[-.45, -.45], [.45, -.45], [.45, .45], [-.45, .45]]; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4], A = [px + a[0], h, pz + a[1]], B = [px + b[0], h, pz + b[1]], A2 = [A[0], g - .5, A[2]], B2 = [B[0], g - .5, B[2]]; negy(A, B, A2, B2, C.bet); negy(B, A, B2, A2, C.bet); } } } } }
      // a fizikának
      if (magasE) { const n = Math.max(1, Math.ceil(e.L / 6)); for (let k = 0; k < n; k++) { const s = e.L * k / n, t = e.L * (k + 1) / n, h = q => e.hid ? alap(e, q) + emel(e, q) + l0 : emel(e, q) + l0; segs.push(e.ax + e.ux * s, e.az + e.uz * s, e.ax + e.ux * t, e.az + e.uz * t, e.w, e.cl, e.f, h(s)); h2.push(h(t)); } } else { segs.push(e.ax, e.az, e.bx, e.bz, e.w, e.cl, e.f, -1e9); h2.push(-1e9); } }
    // vasút
    for (let k = 0; k < xs.length; k += 4) { const L = Math.hypot(xs[k + 2] - xs[k], xs[k + 3] - xs[k + 1]); if (L < .05) continue; const e = { ax: xs[k], az: xs[k + 1], bx: xs[k + 2], bz: xs[k + 3], L, ux: (xs[k + 2] - xs[k]) / L, uz: (xs[k + 3] - xs[k + 1]) / L, w: 6, hid: false, emelt: false }; e.nx = -e.uz; e.nz = e.ux; e.veg = [{ n: [e.nx, e.nz], w: 6 }, { n: [e.nx, e.nz], w: 6 }]; const l = vizE((e.ax + e.bx) / 2, (e.az + e.bz) / 2) ? 1.1 : 0;
      K = 5; szal(e, () => -3, () => 0, 0, L, lin([.42, .39, .35]), .45 + l); szal(e, () => 0, () => 3, 0, L, lin([.42, .39, .35]), .45 + l); szal(e, () => -1.1, () => 1.1, 0, L, lin([.2, .17, .15]), .55 + l); }
    return { pos, col, faj, segs, h2, falak, sin: xs }; }
  return { epit, set szelet(v) { SZELET = v; }, hazak(i, j) { hatar = performance.now() + SZELET; return rendHazak(i, j); }, stat, W };
}
