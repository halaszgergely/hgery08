/* HGWS LOCSOLÓLIGA – szimuláció: aréna, labda, autók, botok. Nem függ a megjelenítéstől és a hálózattól (Node-ban is fut: tools/locsololigateszt.mjs).
   Egységek: méter-szerű (az autó kb. 1,3 hosszú, a labda sugara 0,93), x: szélesség, y: fel, z: hossz. A kék csapat (0) a −z kaput védi és +z felé támad. */
export const TPS = 60, DT = 1 / TPS;
export const CUT = 11;   // a pálya sarkaiból ennyit vág le a ferde fal (mindkét tengely mentén)
export const L = 46, WD = 36, H = 18, R = 5, GW = 8.9, GH = 6.4, GD = 8, BR = 1.3, RIDE = 0.36;
export const MAXV = 23, DRIVE = 14.1, GRAV = 6.5, SUPER = 21.5, DEMO = 16;   // DEMO: ennél gyorsabban, turbózva ütközve az ellenfél szétrobban
const HX = .46, HY = .24, HZ = .7, CR = .62;   // az autó ütköződoboza (fél méretek) és az autó–autó ütközés sugara
/* turbótöltők: [x, z, nagy] – a nagy 100-at ad (10 mp), a kicsi 12-t (4 mp) */
export const PADS = [];
for (const sx of [-1, 1]) { for (const sz of [-1, 1]) PADS.push([sx * (WD - 9), sz * (L - 10), 1], [sx * 10, sz * 17, 0], [sx * 20, sz * 9, 0], [sx * 20, sz * 28, 0]); PADS.push([sx * (WD - 6.5), 0, 1], [sx * 12, 0, 0], [0, sx * 9, 0], [0, sx * 26, 0]); }

/* ---------- vektor / kvaternió ---------- */
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, s = 1) => { a[0] += b[0] * s; a[1] += b[1] * s; a[2] += b[2] * s; return a; };
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function qrot(q, v) { const x = q[0], y = q[1], z = q[2], w = q[3], a = v[0], b = v[1], c = v[2], ix = w * a + y * c - z * b, iy = w * b + z * a - x * c, iz = w * c + x * b - y * a, iw = -x * a - y * b - z * c;
  return [ix * w - iw * x - iy * z + iz * y, iy * w - iw * y - iz * x + ix * z, iz * w - iw * z - ix * y + iy * x]; }
const qmul = (a, b) => [a[0] * b[3] + a[3] * b[0] + a[1] * b[2] - a[2] * b[1], a[1] * b[3] + a[3] * b[1] + a[2] * b[0] - a[0] * b[2], a[2] * b[3] + a[3] * b[2] + a[0] * b[1] - a[1] * b[0], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qaxis = (ax, ang) => { const s = Math.sin(ang / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(ang / 2)]; };
const qnorm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
function qbasis(X, Y, Z) { const a = X[0], b = Y[0], c = Z[0], d = X[1], e = Y[1], f = Z[1], g = X[2], h = Y[2], i = Z[2], tr = a + e + i; let s, x, y, z, w;
  if (tr > 0) { s = .5 / Math.sqrt(tr + 1); w = .25 / s; x = (h - f) * s; y = (c - g) * s; z = (d - b) * s; }
  else if (a > e && a > i) { s = 2 * Math.sqrt(1 + a - e - i); w = (h - f) / s; x = .25 * s; y = (b + d) / s; z = (c + g) / s; }
  else if (e > i) { s = 2 * Math.sqrt(1 + e - a - i); w = (c - g) / s; x = (b + d) / s; y = .25 * s; z = (f + h) / s; }
  else { s = 2 * Math.sqrt(1 + i - a - e); w = (d - b) / s; x = (c + g) / s; y = (f + h) / s; z = .25 * s; }
  return qnorm([x, y, z, w]); }

/* ---------- aréna: levágott sarkú, lekerekített élű csarnok + két kapu. Vissza: távolság a faltól (d) és a befelé mutató normális (n). ---------- */
const A = { d: 0, n: [0, 1, 0] };
export function arena(x, y, z) {
  const ax = Math.abs(x), az = Math.abs(z), sx = x < 0 ? -1 : 1, sz = z < 0 ? -1 : 1, mouth = ax < GW && y < GH;
  if (mouth && az > L) { let d = y; A.n = [0, 1, 0];                                    // a kapu belseje
    if (GH - y < d) { d = GH - y; A.n = [0, -1, 0]; } if (GW - ax < d) { d = GW - ax; A.n = [-sx, 0, 0]; } if (L + GD - az < d) { d = L + GD - az; A.n = [0, 0, -sz]; }
    A.d = d; return A; }
  // alaprajz: téglalap levágott sarkokkal – a legközelebbi fal távolsága (negatív = bent) és kifelé mutató iránya
  let d2 = ax - WD, nx = sx, nz = 0; if (!mouth && az - L > d2) { d2 = az - L; nx = 0; nz = sz; } const dg = (ax + az - (WD + L - CUT)) * Math.SQRT1_2; if (dg > d2) { d2 = dg; nx = sx * Math.SQRT1_2; nz = sz * Math.SQRT1_2; }
  // a falak R sugarú ívvel futnak a padlóba és a mennyezetbe
  const qa = d2 + R, qb = Math.abs(y - H / 2) - (H / 2 - R), sy = y < H / 2 ? -1 : 1;
  if (qa > 0 && qb > 0) { const l = Math.hypot(qa, qb); A.d = R - l; A.n = [-nx * qa / l, -sy * qb / l, -nz * qa / l]; }
  else if (qa > qb) { A.d = R - qa; A.n = [-nx, 0, -nz]; } else { A.d = R - qb; A.n = [0, -sy, 0]; }
  return A;
}

/* ---------- világ ---------- */
const KICK = [[-18, -23], [18, -23], [-2.3, -34.5], [2.3, -34.5], [0, -40]];
/* cfg: { len: mp (0 = szabad edzés, nincs óra), cars: [{ name, team, bot, diff }] } */
export function newWorld(cfg) {
  const w = { tick: 0, st: 0, cd: 3, t: cfg.len || 0, free: cfg.len ? 0 : 1, ot: 0, zero: 0, sc: [0, 0], gt: 0, kn: -1, scorer: -1,
    b: { p: [0, BR, 0], v: [0, 0, 0], hit: 0, hs: 0, last: -1, prev: -1, lt: 0, gone: 0 }, pads: PADS.map(() => 0), cars: [], bm: [] };
  const cnt = [0, 0];
  for (const c of cfg.cars) w.cars.push({ name: c.name, team: c.team, bot: c.bot ? 1 : 0, diff: c.diff | 0, slot: cnt[c.team]++, p: [0, RIDE, 0], v: [0, 0, 0], q: [0, 0, 0, 1], w: [0, 0, 0],
    in: { t: 0, s: 0, p: 0, j: 0, b: 0, h: 0, r: 0 }, boost: 33, gnd: 1, jt: 0, jumped: 0, dj: 0, flipT: 0, airT: 0, dead: 0, pj: 0, bst: 0, ack: 0, pts: 0, goals: 0, ass: 0, saves: 0, shots: 0 });
  kickoff(w); return w;
}
function place(c, x, z) { const s = c.team ? -1 : 1; c.p = [s * x, RIDE, s * z]; c.v = [0, 0, 0]; c.w = [0, 0, 0]; const f = norm([-c.p[0], 0, -c.p[2]]); c.q = qbasis(cross([0, 1, 0], f), [0, 1, 0], f);
  c.gnd = 1; c.jumped = c.dj = c.flipT = c.airT = c.jt = 0; }
function kickoff(w) { w.st = 0; w.cd = 3; w.kn++; w.b.p = [0, BR, 0]; w.b.v = [0, 0, 0]; w.b.gone = 0; w.b.last = w.b.prev = -1; w.pads.fill(0);
  for (const c of w.cars) { const k = KICK[(c.slot * 2 + w.kn) % KICK.length]; place(c, k[0], k[1]); c.boost = 33; c.dead = 0; } }

/* a labda a kapu felé tart-e (sz: +1 / −1 kapu) */
/* lefújás a rendes játékidő után: döntetlennél hosszabbítás (aranygól) */
function lefuj(w) { w.zero = 0; if (w.sc[0] !== w.sc[1]) w.st = 3; else { w.ot = 1; kickoff(w); } }
function onTarget(b, sz) { const vz = b.v[2] * sz; if (vz < 2) return false; const t = (sz * L - b.p[2]) * sz / vz; if (t < 0 || t > 3) return false;
  return Math.abs(b.p[0] + b.v[0] * t) < GW - .5 && Math.max(BR, b.p[1] + b.v[1] * t - GRAV * t * t / 2) < GH - .4; }

function goal(w, team) { const b = w.b; w.sc[team]++; w.st = 2; w.gt = 3.2; b.gone = 1; w.scorer = -1;
  const s = w.cars[b.last], a = w.cars[b.prev];
  if (s && s.team === team) { s.goals++; s.pts += 100; w.scorer = b.last; if (a && a !== s && a.team === team) { a.ass++; a.pts += 50; } }
  else { const o = w.cars.findIndex(c => c.team === team); w.scorer = -2 - (o < 0 ? 0 : o); }   // öngól
  for (const c of w.cars) { const d = [c.p[0] - b.p[0], c.p[1] - b.p[1] + 1.5, c.p[2] - b.p[2]], l = len(d); if (l < 28) add(c.v, d, 16 / (l * (1 + l * .12) || 1)); }   // a gól robbanása ellöki a közeli autókat
}

function ballStep(w, dt) {
  const b = w.b; b.v[1] -= GRAV * dt; let sp = len(b.v); if (sp > 60) { const k = 60 / sp; b.v[0] *= k; b.v[1] *= k; b.v[2] *= k; } const dr = 1 - .03 * dt; b.v[0] *= dr; b.v[1] *= dr; b.v[2] *= dr;
  add(b.p, b.v, dt);
  // autók
  for (let i = 0; i < w.cars.length; i++) { const c = w.cars[i]; if (c.dead > 0) continue; const rx = b.p[0] - c.p[0], ry = b.p[1] - c.p[1], rz = b.p[2] - c.p[2]; if (rx * rx + ry * ry + rz * rz > 6.5) continue;
    const X = qrot(c.q, [1, 0, 0]), Y = qrot(c.q, [0, 1, 0]), Z = qrot(c.q, [0, 0, 1]), r = [rx, ry, rz];
    const lx = clamp(dot(r, X), -HX, HX), ly = clamp(dot(r, Y) - .05, -HY, HY) + .05, lz = clamp(dot(r, Z), -HZ, HZ);
    const cp = [X[0] * lx + Y[0] * ly + Z[0] * lz, X[1] * lx + Y[1] * ly + Z[1] * lz, X[2] * lx + Y[2] * ly + Z[2] * lz], df = [rx - cp[0], ry - cp[1], rz - cp[2]]; let dl = len(df); if (dl >= BR) continue;
    const n = dl > 1e-4 ? [df[0] / dl, df[1] / dl, df[2] / dl] : Y; add(b.p, n, BR - dl);
    const rel = [b.v[0] - c.v[0], b.v[1] - c.v[1], b.v[2] - c.v[2]], vn = dot(rel, n); if (vn >= 0) continue;
    const was0 = onTarget(b, c.team ? 1 : -1);                                   // a saját kapumra tartott?
    const J = -1.3 * vn; add(b.v, n, J * .86); add(c.v, n, -J * .14);
    const rs = len(rel), n2 = norm([rx, ry * .35, rz]), k = rs < 5 ? .65 : rs < 23 ? .65 - (rs - 5) * .0056 : Math.max(.3, .55 - (rs - 23) * .011); add(b.v, n2, rs * k);
    b.hit++; b.hs = Math.min(1, rs / 26); if (b.last !== i) { b.prev = w.tick - b.lt < 300 ? b.last : -1; b.last = i; } b.lt = w.tick;
    if (w.st === 1) { if (was0 && !onTarget(b, c.team ? 1 : -1) && w.tick - (c.svT || -999) > 120) { c.saves++; c.pts += 50; c.svT = w.tick; }
      else if (onTarget(b, c.team ? -1 : 1) && w.tick - (c.shT || -999) > 120) { c.shots++; c.pts += 20; c.shT = w.tick; } else if (rs > 6) c.pts += 2; }
  }
  // kapufák és keresztléc (szakaszok)
  const az = Math.abs(b.p[2]); if (az > L - BR - .2 && az < L + BR + .2 && b.p[1] < GH + BR + .2 && Math.abs(b.p[0]) < GW + BR + .2) { const sz = b.p[2] < 0 ? -L : L;
    for (const s of [[-GW, 0, -GW, GH], [GW, 0, GW, GH], [-GW, GH, GW, GH]]) { const ex = s[2] - s[0], ey = s[3] - s[1], t = clamp(((b.p[0] - s[0]) * ex + (b.p[1] - s[1]) * ey) / (ex * ex + ey * ey), 0, 1);
      const d = [b.p[0] - s[0] - ex * t, b.p[1] - s[1] - ey * t, b.p[2] - sz], l = len(d); if (l < BR && l > 1e-4) { const n = [d[0] / l, d[1] / l, d[2] / l]; add(b.p, n, BR - l); const vn = dot(b.v, n); if (vn < 0) { add(b.v, n, -1.6 * vn); b.hit++; b.hs = Math.min(1, -vn / 26); } } } }
  // falak
  const a = arena(b.p[0], b.p[1], b.p[2]); if (a.d < BR) { const n = a.n; add(b.p, n, BR - a.d); const vn = dot(b.v, n);
    if (vn < 0) { if (vn > -.7) add(b.v, n, -vn); else { add(b.v, n, -1.6 * vn); b.v[0] *= .985; b.v[1] *= .985; b.v[2] *= .985; if (vn < -6) { b.hit++; b.hs = Math.min(.6, -vn / 40); } } }
    const k = 1 - .1 * dt; b.v[0] *= k; b.v[2] *= k;
    if (w.zero && w.st === 1 && n[1] > .7 && b.p[1] < BR + .2 && Math.abs(b.p[2]) < L) { lefuj(w); return; } }
  if (Math.abs(b.p[2]) > L + BR * .7 && Math.abs(b.p[0]) < GW && b.p[1] < GH && w.st === 1 && !w.free) goal(w, b.p[2] > 0 ? 0 : 1);
  else if (Math.abs(b.p[2]) > L + GD - BR - .05 && w.free) { b.p = [0, 6, 0]; b.v = [0, 0, 0]; }   // szabad edzés: a kapuba ment labda középről indul újra
}

const CURV = [[0, .69], [5, .398], [10, .235], [15, .1375], [17.5, .11], [23, .088]];
function curv(v) { for (let i = 1; i < CURV.length; i++) if (v <= CURV[i][0]) { const a = CURV[i - 1], b = CURV[i]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); } return .088; }

function carStep(w, c, dt) {
  if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) { c.dead = 0; place(c, c.slot % 2 ? 10 : -10, -(L - 7)); c.boost = 33; } return; }
  const i = c.in, jEdge = i.j && !c.pj; c.pj = i.j ? 1 : 0;
  let a = arena(c.p[0], c.p[1], c.p[2]), n = a.n, d = a.d, up = qrot(c.q, [0, 1, 0]), f = qrot(c.q, [0, 0, 1]);
  c.gnd = d < RIDE + .14 && dot(up, n) > .55 && !(c.jumped && c.jt < .12) ? 1 : 0;
  const boosting = i.b && c.boost > 0; if (boosting) c.boost = Math.max(0, c.boost - 33.3 * dt); c.bst = boosting ? 1 : 0;
  if (c.gnd) {
    c.jumped = c.dj = 0; c.flipT = c.airT = c.jt = 0; c.w = [0, 0, 0];
    let fp = norm(add([f[0], f[1], f[2]], n, -dot(f, n))), x = cross(n, fp), vf = dot(c.v, fp), vl = dot(c.v, x), vn = dot(c.v, n);
    const yaw = -i.s * curv(Math.abs(vf)) * vf * (i.h ? 1.5 : 1) * dt; if (yaw) { const cs = Math.cos(yaw), sn = Math.sin(yaw); fp = norm([fp[0] * cs + x[0] * sn, fp[1] * cs + x[1] * sn, fp[2] * cs + x[2] * sn]); x = cross(n, fp); vf = dot(c.v, fp); vl = dot(c.v, x); }
    const t = i.t, av = Math.abs(vf), acc = av < 14 ? 16 - 14.4 * av / 14 : 0;
    if (boosting) { vf += 9.92 * dt; if (vf < DRIVE) vf += acc * dt; }
    else if (t) { if (vf * t < 0) vf += Math.sign(t) * 35 * dt; else if (av < DRIVE) vf += t * acc * dt; }
    else vf -= Math.sign(vf) * Math.min(av, 5.25 * dt);
    const tot = Math.hypot(vf, vl); vl *= Math.max(0, 1 - (i.h ? 1.6 : 11) * dt); if (Math.abs(vf) > .5 && !i.h) vf = Math.sign(vf) * Math.sqrt(Math.max(0, tot * tot - vl * vl)); vf = clamp(vf, -MAXV, MAXV);
    c.v = [fp[0] * vf + x[0] * vl + n[0] * vn, fp[1] * vf + x[1] * vl + n[1] * vn - GRAV * dt, fp[2] * vf + x[2] * vl + n[2] * vn]; add(c.v, n, -3.25 * dt);
    vn = dot(c.v, n); if (vn < 0 && d <= RIDE + .01) add(c.v, n, -vn);
    add(c.p, c.v, dt); if (d < RIDE) add(c.p, n, RIDE - d);
    c.q = qbasis(x, n, fp);
    if (jEdge) { add(c.v, n, 2.92); c.jumped = 1; c.jt = 0; c.gnd = 0; }
  } else {
    c.airT += dt; if (c.jumped) c.jt += dt; c.v[1] -= GRAV * dt;
    if (c.jumped && i.j && c.jt < .2) add(c.v, up, 14.58 * dt);
    if (jEdge && !c.dj && c.airT < 1.6) { c.dj = 1;
      if (Math.abs(i.p) < .35 && Math.abs(i.s) < .35) add(c.v, up, 2.92);
      else { const fh = norm([f[0], 0, f[2]]), xh = [fh[2], 0, -fh[0]], l = Math.hypot(i.p, i.s), dp = i.p / l, ds = i.s / l, sp = Math.hypot(c.v[0], c.v[2]) / MAXV;   // vetődés
        add(c.v, fh, dp * (dp > 0 ? 5 : 5.33)); add(c.v, xh, -ds * 5 * (1 + .9 * sp)); if (c.v[1] > 0) c.v[1] *= .45;
        c.flipT = .65; const xl = qrot(c.q, [1, 0, 0]), ax = norm([xl[0] * dp + f[0] * ds, xl[1] * dp + f[1] * ds, xl[2] * dp + f[2] * ds]); c.w = [ax[0] * 9.67, ax[1] * 9.67, ax[2] * 9.67]; } }
    if (c.flipT > 0) { c.flipT -= dt; if (c.flipT <= 0) c.w = [0, 0, 0]; }
    else { const xl = qrot(c.q, [1, 0, 0]); add(c.w, xl, i.p * 12.5 * dt); add(c.w, up, -i.s * 9.1 * dt); if (i.r) add(c.w, f, i.r * 38 * dt);
      const k = Math.exp(-4.5 * dt); c.w[0] *= k; c.w[1] *= k; c.w[2] *= k; const wl = len(c.w); if (wl > 5.5) { c.w[0] *= 5.5 / wl; c.w[1] *= 5.5 / wl; c.w[2] *= 5.5 / wl; } }
    if (boosting) add(c.v, f, 9.92 * dt); else if (i.t) add(c.v, f, i.t * .66 * dt);
    const wl = len(c.w); if (wl > 1e-4) c.q = qnorm(qmul(qaxis([c.w[0] / wl, c.w[1] / wl, c.w[2] / wl], wl * dt), c.q));
    add(c.p, c.v, dt);
    a = arena(c.p[0], c.p[1], c.p[2]); if (a.d < RIDE) { n = a.n; add(c.p, n, RIDE - a.d); const vn = dot(c.v, n); up = qrot(c.q, [0, 1, 0]);
      if (dot(up, n) > .55) { if (vn < 0) add(c.v, n, -vn); }                                 // kerékre érkezik
      else { if (vn < 0) add(c.v, n, -1.25 * vn); c.v[0] *= .985; c.v[1] *= .985; c.v[2] *= .985; c.flipT = 0; c.w[0] *= .8; c.w[1] *= .8; c.w[2] *= .8;   // a kasztnira esik: lepattan, és visszafordul a kerekeire
        const ax = cross(up, n), al = len(ax); c.q = qnorm(qmul(al > .02 ? qaxis([ax[0] / al, ax[1] / al, ax[2] / al], Math.min(Math.asin(Math.min(1, al)) + (dot(up, n) < 0 ? .5 : 0), 7 * dt)) : qaxis(f, 7 * dt), c.q)); } }
  }
  const sp = len(c.v); if (sp > MAXV) { const k = MAXV / sp; c.v[0] *= k; c.v[1] *= k; c.v[2] *= k; }
  if (c.p[1] < 1.6 && c.boost < 100) for (let k = 0; k < PADS.length; k++) { if (w.pads[k] > 0) continue; const P = PADS[k], r = P[2] ? 2.1 : 1.5, dx = c.p[0] - P[0], dz = c.p[2] - P[1]; if (dx * dx + dz * dz < r * r) { c.boost = P[2] ? 100 : Math.min(100, c.boost + 12); w.pads[k] = P[2] ? 10 : 4; } }
}

export function step(w) {
  const dt = DT; w.tick++; if (w.st === 3) return;
  if (w.st === 0) { w.cd -= dt; if (w.cd <= 0) w.st = 1; return; }
  if (w.st === 1 && !w.ot && !w.free && w.t > 0) { w.t -= dt; if (w.t <= 0) { w.t = 0; w.zero = 1; } }      // lejárt az idő: a labda földet éréséig még megy a játék
  for (const c of w.cars) carStep(w, c, dt);
  // autó–autó: lökés; hangsebességnél az ellenfél szétrobban (3 mp múlva éled újra)
  for (let i = 0; i < w.cars.length; i++) for (let j = i + 1; j < w.cars.length; j++) { const a = w.cars[i], b = w.cars[j]; if (a.dead > 0 || b.dead > 0) continue;
    const d = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], l = len(d); if (l >= CR * 2 || l < 1e-4) continue; const n = [d[0] / l, d[1] / l, d[2] / l], ov = (CR * 2 - l) / 2; add(a.p, n, -ov); add(b.p, n, ov);
    const rv = dot([b.v[0] - a.v[0], b.v[1] - a.v[1], b.v[2] - a.v[2]], n); if (rv >= 0) continue;
    const sa = dot(a.v, n), sb = -dot(b.v, n);
    if (a.team !== b.team && rv < -9) { if (a.bst && sa > DEMO && sa > sb) { b.dead = 3; a.pts += 10; continue; } if (b.bst && sb > DEMO && sb > sa) { a.dead = 3; b.pts += 10; continue; } }
    add(a.v, n, rv * .65); add(b.v, n, -rv * .65);
    if (a.team !== b.team && rv < -6) { const al = sa > sb ? b : a, ir = sa > sb ? 1 : -1, e = Math.min(1, -rv / 20); add(al.v, n, ir * 5 * e); al.v[1] += 3 + 5 * e; al.gnd = 0; al.jumped = 1; al.jt = 0; al.dj = 1;   // turbó nélkül: az ütközés fellöki a lassabbat
      const tg = cross(n, [0, 1, 0]); al.w = [tg[0] * 5 * e * ir, 0, tg[2] * 5 * e * ir]; } }
  if (!w.b.gone) { ballStep(w, dt / 2); if (!w.b.gone) ballStep(w, dt / 2); }
  for (let k = 0; k < w.pads.length; k++) if (w.pads[k] > 0) w.pads[k] = Math.max(0, w.pads[k] - dt);
  if (w.st === 2) { w.gt -= dt; if (w.gt <= 0) { if (w.ot) w.st = 3; else if (w.zero) lefuj(w); else kickoff(w); } }
}

/* ---------- pillanatkép (hálózat): minden mozgó állapot egy Float32Array-ben ---------- */
const CF = ['boost', 'gnd', 'jt', 'jumped', 'dj', 'flipT', 'airT', 'dead', 'pj', 'bst', 'ack', 'pts', 'goals', 'ass', 'saves', 'shots'], HEAD = 23, PER = 20 + CF.length;
export function pack(w) {
  const a = new Float32Array(HEAD + PADS.length + w.cars.length * PER), b = w.b; let k = 0;
  a[k++] = w.tick; a[k++] = w.st; a[k++] = w.cd; a[k++] = w.t; a[k++] = w.ot; a[k++] = w.sc[0]; a[k++] = w.sc[1]; a[k++] = w.gt; a[k++] = w.kn; a[k++] = w.scorer; a[k++] = w.zero;
  a[k++] = b.p[0]; a[k++] = b.p[1]; a[k++] = b.p[2]; a[k++] = b.v[0]; a[k++] = b.v[1]; a[k++] = b.v[2]; a[k++] = b.hit; a[k++] = b.hs; a[k++] = b.last; a[k++] = b.prev; a[k++] = b.lt; a[k++] = b.gone;
  for (const p of w.pads) a[k++] = p;
  for (const c of w.cars) { for (const v of [c.p, c.v, c.w]) { a[k++] = v[0]; a[k++] = v[1]; a[k++] = v[2]; } a[k++] = c.q[0]; a[k++] = c.q[1]; a[k++] = c.q[2]; a[k++] = c.q[3];
    a[k++] = c.in.t; a[k++] = c.in.s; a[k++] = c.in.p; a[k++] = c.in.j; a[k++] = c.in.b; a[k++] = c.in.h; a[k++] = c.in.r || 0; for (const f of CF) a[k++] = c[f]; }
  return a;
}
export function unpack(w, a) {
  if (a.length !== HEAD + PADS.length + w.cars.length * PER) return false; const b = w.b; let k = 0;
  w.tick = a[k++]; w.st = a[k++]; w.cd = a[k++]; w.t = a[k++]; w.ot = a[k++]; w.sc[0] = a[k++]; w.sc[1] = a[k++]; w.gt = a[k++]; w.kn = a[k++]; w.scorer = a[k++]; w.zero = a[k++];
  b.p = [a[k++], a[k++], a[k++]]; b.v = [a[k++], a[k++], a[k++]]; b.hit = a[k++]; b.hs = a[k++]; b.last = a[k++]; b.prev = a[k++]; b.lt = a[k++]; b.gone = a[k++];
  for (let i = 0; i < w.pads.length; i++) w.pads[i] = a[k++];
  for (const c of w.cars) { c.p = [a[k++], a[k++], a[k++]]; c.v = [a[k++], a[k++], a[k++]]; c.w = [a[k++], a[k++], a[k++]]; c.q = [a[k++], a[k++], a[k++], a[k++]];
    c.in = { t: a[k++], s: a[k++], p: a[k++], j: a[k++], b: a[k++], h: a[k++], r: a[k++] }; for (const f of CF) c[f] = a[k++]; }
  return true;
}
/* bemenet ↔ egy egész szám (a kliens is a kerekített bemenettel számol, hogy ugyanazt kapja, mint a gazda) */
export const packIn = i => Math.round((clamp(i.t, -1, 1) + 1) * 100) | Math.round((clamp(i.s, -1, 1) + 1) * 100) << 8 | Math.round((clamp(i.p, -1, 1) + 1) * 100) << 16 | (i.j ? 1 : 0) << 24 | (i.b ? 1 : 0) << 25 | (i.h ? 1 : 0) << 26 | (i.r < 0 ? 1 : 0) << 27 | (i.r > 0 ? 1 : 0) << 28;
export const unpackIn = n => ({ t: (n & 255) / 100 - 1, s: (n >> 8 & 255) / 100 - 1, p: (n >> 16 & 255) / 100 - 1, j: n >> 24 & 1, b: n >> 25 & 1, h: n >> 26 & 1, r: (n >> 28 & 1) - (n >> 27 & 1) });

/* ---------- bot: a labda mögé áll a kapu irányába, turbózik, vetődik; több bot közül a hátsó a kapu előtt marad ---------- */
export function bot(w, idx) {
  const c = w.cars[idx], m = w.bm[idx] || (w.bm[idx] = { t: 0, aim: [0, 0], mode: 0, jt: 0, jh: 0 }), df = c.diff, b = w.b, atk = c.team ? -1 : 1, inp = { t: 0, s: 0, p: 0, j: 0, b: 0, h: 0, r: 0 };
  if (c.dead > 0 || w.st === 0 || w.st === 3) { m.jt = m.jh = 0; return inp; }
  const hd = o => Math.hypot(b.p[0] - o.p[0], b.p[2] - o.p[2]), dist = hd(c), spd = len(c.v);
  m.t -= DT; if (m.t <= 0) { m.t = [.4, .16, .05][df];
    const tt = Math.min(1.5, dist / Math.max(9, spd + 5)) * [.4, .85, 1][df]; let tx = clamp(b.p[0] + b.v[0] * tt, -WD + 1.5, WD - 1.5), tz = clamp(b.p[2] + b.v[2] * tt, -L + 1, L - 1); { const tul = Math.abs(tx) + Math.abs(tz) - (WD + L - CUT - 2.5); if (tul > 0) { tx -= Math.sign(tx) * tul / 2; tz -= Math.sign(tz) * tul / 2; } }
    const mates = w.cars.filter(o => o.team === c.team && o.dead <= 0), keeper = mates.length > 1 && mates.every(o => o === c || hd(o) < dist) && !(tz * atk < -L * .45 && dist < 14);
    let dx = -tx, dz = atk * L - tz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    if (keeper) { m.mode = 2; m.aim = [tx * .35, -atk * (L - 8)]; }
    else if ((tz - c.p[2]) * atk < -.6 && w.kn >= 0 && dist > 2) { m.mode = 1; m.aim = [tx + (c.p[0] > tx ? 4 : -4), tz - atk * 8]; }            // a labda mögöttem: megkerülöm
    else { m.mode = 0; const cx = tx - c.p[0], cz = tz - c.p[2], al = (cx * dx + cz * dz) / (Math.hypot(cx, cz) || 1);          // mennyire állok a labda mögött a kapu irányában
      if (al > .8 || (Math.abs(b.p[0]) < .1 && Math.abs(b.p[2]) < .1)) m.aim = [tx + dx * .4, tz + dz * .4]; else { const off = BR + .7 + (1 - al) * 3.2; m.aim = [tx - dx * off, tz - dz * off]; } }
    if (df === 0) { m.aim[0] += (Math.random() - .5) * 3; m.aim[1] += (Math.random() - .5) * 3; }
  }
  const f = qrot(c.q, [0, 0, 1]), x = qrot(c.q, [1, 0, 0]), ex = m.aim[0] - c.p[0], ez = m.aim[1] - c.p[2], ang = Math.atan2(x[0] * ex + x[2] * ez, f[0] * ex + f[2] * ez), ad = Math.hypot(ex, ez);
  inp.s = clamp(-ang * 3, -1, 1); inp.t = [.75, 1, 1][df];
  if (Math.abs(ang) > 2 && ad < 6 && m.mode) { inp.t = -1; inp.s = -inp.s; } else if (Math.abs(ang) > 1.15 && spd > 7 && c.gnd) inp.h = 1;
  if (m.mode === 2 && ad < 3) { inp.t = spd > 2 ? -.5 : 0; }
  const kick = Math.abs(b.p[0]) < .1 && Math.abs(b.p[2]) < .1 && len(b.v) < .1;
  if (df > 0 && Math.abs(ang) < .22 && c.gnd && (kick || (ad > 10 && c.boost > (df > 1 ? 5 : 40) && m.mode !== 2))) inp.b = 1;
  if (!c.gnd && c.p[1] > 1) { inp.p = 0; inp.s = 0; }
  // ugrás a magas labdáért, vetődés a közeli labdába
  const bx = b.p[0] - c.p[0], bz = b.p[2] - c.p[2], ba = Math.atan2(x[0] * bx + x[2] * bz, f[0] * bx + f[2] * bz);
  if (!m.jt && !m.jh && c.gnd) { if (df > 0 && dist < BR + 2 + spd * .09 && Math.abs(ba) < .45 && b.p[1] < BR + 1.5 && spd > 5 && m.mode === 0) m.jt = .26;
    else if (b.p[1] > BR + 1.1 && b.p[1] < (df > 1 ? 5.4 : 3.9) && dist < BR + 1.9 && b.v[1] < 2) m.jh = .3; }
  if (m.jt > 0) { m.jt = Math.max(0, m.jt - DT); inp.j = m.jt > .2 || m.jt < .1 ? 1 : 0; inp.p = 1; inp.t = 1; inp.s = 0; }
  if (m.jh > 0) { m.jh = Math.max(0, m.jh - DT); inp.j = 1; }
  return inp;
}
