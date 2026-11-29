/* DEEP PRESSURE – látómező: csak az látszik, amit az irányított ember a helyéről belát.
   A hajó falai, a csukott ajtók és fedelek, kint pedig a szikla takar. A számolás a hajó helyi koordinátájában megy, az eredmény világkoordinátás sokszög. */
const AJTO_M = 2.12, FED = .48, KFED = .6, TAVOL = 80;

export class Latas {
  constructor() { this.F = []; this.V = []; this.poly = []; this.kintLat = false; }
  // falszakaszok: F = függőleges [x, y0, y1], V = vízszintes [y, x0, x1]
  falak(J) {
    const F = this.F, V = this.V; F.length = 0; V.length = 0;
    const darab = (T, hely, a, b, res) => { res.sort((p, q) => p[0] - q[0]); let k = a; for (const [r0, r1] of res) { if (r0 > k) T.push(hely, k, r0); k = Math.max(k, r1); } if (b > k) T.push(hely, k, b); };
    for (const r of J.sz) { const x0 = r.x, x1 = r.x + r.w, y0 = r.y, y1 = r.padlo, fent = [], lent = [], bal = [], jobb = [];
      for (const L of J.letra) { const a = L.x - FED + FED * 2 * (1 - L.ny), b = L.x + FED; if (b - a < .06) continue; if (L.a === r.i) fent.push([a, b]); if (L.f === r.i) lent.push([a, b]); }
      if (J.kulsoNy.sz === r.i) { const K = J.kulsoNy, a = K.x - KFED + KFED * 2 * (1 - K.ny); if (K.x + KFED - a > .06) lent.push([a, K.x + KFED]); }
      for (const d of J.ajto) { const p = J.sz[d.b].padlo, a = p - AJTO_M * d.ny; if (p - a < .06) continue; if (d.b === r.i) bal.push([a, p]); if (d.a === r.i) jobb.push([a, p]); }
      darab(V, y0, x0, x1, fent); darab(V, y1, x0, x1, lent); darab(F, x0, y0, y1, bal); darab(F, x1, y0, y1, jobb); }
    // az átjárók oldala: a födémben és a válaszfalban ne lehessen oldalra kilátni
    for (const L of J.letra) { const a = J.sz[L.f].padlo, b = J.sz[L.a].y; F.push(L.x - FED, a, b, L.x + FED, a, b); }
    for (const d of J.ajto) { const A = J.sz[d.a], B = J.sz[d.b], p = B.padlo; V.push(p - AJTO_M, A.x + A.w, B.x, p, A.x + A.w, B.x); }
    { const K = J.kulsoNy, z = J.sz[K.sz]; F.push(K.x - KFED, z.padlo, z.padlo + .62, K.x + KFED, z.padlo, z.padlo + .62); }
  }
  /* ex, ey: a szem helye a hajó helyi koordinátájában; kint: a szem a hajótesten kívül van (búvár, periszkóp) */
  szamol(J, ex, ey, kint, iv) {   // iv: [kezdőszög, ív] – ha van, csak ebben a szögtartományban lát (periszkóp)
    this.falak(J); const F = this.F, V = this.V, H = J.hajo, L = J.L, sz = [], P = this.poly; P.length = 0; this.kintLat = kint; this.ex = H.x + ex; this.ey = H.y + ey;
    for (let i = 0; i < F.length; i += 3) for (const y of [F[i + 1], F[i + 2]]) { const a = Math.atan2(y - ey, F[i] - ex); sz.push(a - .0012, a, a + .0012); }
    for (let i = 0; i < V.length; i += 3) for (const x of [V[i + 1], V[i + 2]]) { const a = Math.atan2(V[i] - ey, x - ex); sz.push(a - .0012, a, a + .0012); }
    const n = kint ? 320 : 72; for (let i = 0; i < n; i++) sz.push(-Math.PI + (i + .5) / n * Math.PI * 2);
    if (iv) { const K = Math.PI * 2, u = sz.map(a => (((a - iv[0]) % K) + K) % K).filter(v => v > 0 && v < iv[1]); u.push(0, iv[1]); u.sort((a, b) => a - b); sz.length = 0; for (const v of u) sz.push(iv[0] + v); P.push(this.ex, this.ey); } else sz.sort((a, b) => a - b);
    for (const a of sz) { const dx = Math.cos(a), dy = Math.sin(a); let t = TAVOL, fal = false;
      if (dx > 1e-9 || dx < -1e-9) for (let i = 0; i < F.length; i += 3) { const tt = (F[i] - ex) / dx; if (tt > 1e-4 && tt < t) { const y = ey + dy * tt; if (y >= F[i + 1] - 1e-6 && y <= F[i + 2] + 1e-6) { t = tt; fal = true; } } }
      if (dy > 1e-9 || dy < -1e-9) for (let i = 0; i < V.length; i += 3) { const tt = (V[i] - ey) / dy; if (tt > 1e-4 && tt < t) { const x = ex + dx * tt; if (x >= V[i + 1] - 1e-6 && x <= V[i + 2] + 1e-6) { t = tt; fal = true; } } }
      if (fal) t += .3;                                        // a fal színe még látszik
      if (kint || !fal) { if (!fal) this.kintLat = true; const wx = H.x + ex, wy = H.y + ey; for (let tt = kint ? .6 : 2; tt < t; tt += 1.2) if (L.s(wx + dx * tt, wy + dy * tt) > 0) { let a0 = tt - 1.2, a1 = tt; for (let k = 0; k < 4; k++) { const m = (a0 + a1) / 2; if (L.s(wx + dx * m, wy + dy * m) > 0) a1 = m; else a0 = m; } t = Math.min(t, a1 + 2.6); break; } }
      P.push(H.x + ex + dx * t, H.y + ey + dy * t); }
  }
  ut(c) { const P = this.poly; c.beginPath(); c.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]); c.closePath(); }
  benne(x, y) { const P = this.poly, n = P.length; let b = false; for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const yi = P[i + 1], yj = P[j + 1]; if ((yi > y) !== (yj > y) && x < (P[j] - P[i]) * (y - yi) / (yj - yi) + P[i]) b = !b; } return b; }
}
