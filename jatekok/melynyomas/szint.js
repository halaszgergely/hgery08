/* MÉLYNYOMÁS – pálya: generált barlangjárat két állomás között. Sűrűségmező a csempesarkokon (>0: szikla). */
export const TS = 2;      // egy csempe mérete méterben
const mkRnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function zaj2(seed) {   // értékzaj
  const R = mkRnd(seed), N = 256, t = new Float32Array(N * N); for (let i = 0; i < t.length; i++) t[i] = R();
  const g = (x, y) => t[((y & 255) << 8) | (x & 255)];
  return (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy; };
}
export class Szint {
  constructor(sz, seed) {
    const R = mkRnd(seed), W = this.W = sz.hossz, H = this.H = Math.round(sz.esel) + 60; this.melyseg = sz.melyseg; this.seed = seed;
    const wm = W * TS, hm = H * TS, n1 = zaj2(seed + 1), n2 = zaj2(seed + 2);
    // a járat középvonala: balról jobbra, közben lejt
    const K = 9, P = []; for (let i = 0; i <= K; i++) { const t = i / K; P.push([40 + t * (wm - 80), 50 + t * (hm - 110) * .85 + (i && i < K ? (R() - .5) * 44 : 0)]); }
    const ut = this.ut = []; for (let i = 0; i < K; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(K, i + 2)];
      for (let s = 0; s < 40; s++) { const t = s / 40, t2 = t * t, t3 = t2 * t; ut.push([.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
    ut.push(P[K]); this.kezd = P[0]; this.cel = P[K];
    // roncs egy oldalüregben, a járat alatt
    const ri = Math.floor(ut.length * (.5 + R() * .12)), rp = ut[ri]; this.roncs = { x: rp[0] + 6, y: Math.min(hm - 16, rp[1] + 34), kesz: 0 };
    const D = this.d = new Float32Array((W + 1) * (H + 1)); let j = 0;
    for (let ty = 0; ty <= H; ty++) for (let tx = 0; tx <= W; tx++) { const x = tx * TS, y = ty * TS;
      while (j < ut.length - 2 && ut[j + 1][0] < x - 60) j++; if (tx === 0) j = 0;
      let best = 1e9, bt = 0; for (let k = Math.max(0, j - 6); k < ut.length && ut[k][0] < x + 60; k++) { const dx = ut[k][0] - x, dy = (ut[k][1] - y) * 1.15, dd = dx * dx + dy * dy; if (dd < best) { best = dd; bt = k / ut.length; } }
      const tx_ = Math.min(1, Math.max(0, (x - 40) / (wm - 80))), veg = Math.min(tx_, 1 - tx_), r = 17 + 7 * n2(x * .012, 3.3) + (veg < .05 ? (0.05 - veg) * 300 : 0);      // az állomásoknál kiöblösödik
      let v = Math.sqrt(best) / r - 1 + (n1(x * .045, y * .045) - .5) * .7 + (n2(x * .13, y * .13) - .5) * .22;
      const ro = this.roncs, dr = Math.hypot((x - ro.x) / 1.5, y - ro.y) / 13 - 1; v = Math.min(v, dr + (n1(x * .08, y * .08) - .5) * .3);                       // a roncs ürege
      const ak = Math.hypot(x - (rp[0] + 2), (y - (rp[1] + ro.y) / 2) / 2.2) / 7 - 1; v = Math.min(v, ak);                                                            // akna a roncshoz
      if (ty <= 1 || ty >= H - 1 || tx <= 0 || tx >= W) v = 1; D[ty * (W + 1) + tx] = v; }
    if (sz.tukor) {   // a sekélyebb állomás felé: ugyanaz a járat tükrözve, hogy a hajó most is balról jobbra haladjon
      const W1 = W + 1; for (let ty = 0; ty <= H; ty++) { const o = ty * W1; for (let a = 0, b = W; a < b; a++, b--) { const t = D[o + a]; D[o + a] = D[o + b]; D[o + b] = t; } }
      for (const p of ut) p[0] = wm - p[0]; ut.reverse(); this.kezd = ut[0]; this.cel = ut[ut.length - 1]; this.roncs.x = wm - this.roncs.x; }
    this.lenyek = sz.leny.map(([t, f]) => ({ t, x: ut[Math.floor(f * (ut.length - 1))][0], kesz: 0 }));
  }
  // sűrűség egy pontban (bilineáris): > 0 szikla
  s(x, y) { const W = this.W, H = this.H; let fx = x / TS, fy = y / TS; if (fx < 0 || fy < 0 || fx >= W || fy >= H) return 1; const x0 = Math.floor(fx), y0 = Math.floor(fy); fx -= x0; fy -= y0; const D = this.d, i = y0 * (W + 1) + x0;
    return (D[i] * (1 - fx) + D[i + 1] * fx) * (1 - fy) + (D[i + W + 1] * (1 - fx) + D[i + W + 2] * fx) * fy; }
  // a szikla felszínének kifelé mutató normálisa
  n(x, y) { const e = .6, gx = this.s(x + e, y) - this.s(x - e, y), gy = this.s(x, y + e) - this.s(x, y - e), l = Math.hypot(gx, gy) || 1; return [-gx / l, -gy / l]; }
  // a középvonal legközelebbi pontjának indexe
  utIndex(x, y, tol = 0) { let b = tol, bd = 1e9; for (let k = Math.max(0, tol - 20); k < Math.min(this.ut.length, tol + 80); k++) { const d = (this.ut[k][0] - x) ** 2 + (this.ut[k][1] - y) ** 2; if (d < bd) { bd = d; b = k; } } return b; }
}
