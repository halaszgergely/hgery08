/* HGWS RALLY – a szakasz logikája (rajz nélkül; a böngésző, a botok és a Node-teszt is ezt használja):
   középvonal mintákban (2,5 m), magasság, görbület, a terep és az úttest magassága, legközelebbi útpont keresése, fák és kövek (ütközéshez), itiner, sebességprofil. */
import { FELULET } from './adat.js?v=202612112120';
export const DS = 2.5;
export const rng = m => { let s = (m * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const h2 = (x, z, m) => { const v = Math.sin(x * 127.1 + z * 311.7 + m * 74.7) * 43758.5453; return v - Math.floor(v); };
const zaj = (x, z, m) => { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz), a = h2(ix, iz, m), b = h2(ix + 1, iz, m), c = h2(ix, iz + 1, m), d = h2(ix + 1, iz + 1, m); return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz; };
export const fbm = (x, z, m) => zaj(x, z, m) * .5 + zaj(x * 2.03, z * 2.03, m + 1) * .27 + zaj(x * 4.1, z * 4.1, m + 2) * .15 + zaj(x * 8.3, z * 8.3, m + 3) * .08;
const sima = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
/* kitalált nyomvonal: egyenesek és ívek véletlen sora, amely nem metszi önmagát */
function general1(def, mag) { const r = rng(mag), pts = [[0, 0]]; let x = 0, z = 0, th = r() * 6.283, hossz = 0, irany = r() < .5 ? 1 : -1;
  const szabad = (px, pz) => { for (let i = 0; i < pts.length - 14; i += 2) if (Math.hypot(pts[i][0] - px, pts[i][1] - pz) < 47) return false; return true; };
  const lep = (dth, n) => { let tx = x, tz = z, tt = th; const uj = []; for (let i = 0; i < n; i++) { tt += dth; tx += Math.sin(tt) * 10; tz -= Math.cos(tt) * 10; if (!szabad(tx, tz)) return false; uj.push([tx, tz]); } for (const p of uj) pts.push(p); x = tx; z = tz; th = tt; hossz += n * 10; return true; };
  lep(0, 6); let hiba = 0;
  while (hossz < def.hossz && hiba < 60) { const e = def.egyenes[0] + r() * (def.egyenes[1] - def.egyenes[0]); if (r() < .75) lep(0, Math.max(1, Math.round(e / 10 * (.3 + r() * .7))));
    const hajtu = r() < def.hajtu, R = hajtu ? 24 + r() * 7 : def.kanyar[0] + r() ** 1.6 * (def.kanyar[1] - def.kanyar[0]), szog = hajtu ? 2.5 + r() * .6 : .35 + r() * 1.5; if (r() < .62) irany = -irany;
    const n = Math.max(2, Math.round(szog * R / 10)); if (!lep(irany * szog / n, n)) { irany = -irany; if (!lep(irany * szog / n, n)) { hiba++; if (!lep(0, 3)) th += irany * .6; } } }
  lep(0, 8); return [pts, hossz]; }
function general(def) { let legjobb = null; for (let k = 0; k < 12; k++) { const [pts, h] = general1(def, def.mag + k * 1000); if (!legjobb || h > legjobb[1]) legjobb = [pts, h]; if (h >= def.hossz) break; } return legjobb[0]; }   /* ha a nyomvonal beszorul, másik maggal újrapróbálja */
/* sima görbe a pontokon át, egyenletes mintavétellel */
function mintaz(pts) { const cr = (a, b, c, d, t) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t), suru = [];
  for (let i = 0; i + 1 < pts.length; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.2)); for (let k = 0; k < n; k++) { const t = k / n; suru.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)]); } } suru.push(pts[pts.length - 1]);
  const ki = [suru[0]]; let marad = DS; for (let i = 1; i < suru.length; i++) { let [ax, az] = suru[i - 1]; const [bx, bz] = suru[i]; let L = Math.hypot(bx - ax, bz - az); while (L >= marad) { const t = marad / L; ax += (bx - ax) * t; az += (bz - az) * t; ki.push([ax, az]); L -= marad; marad = DS; } marad -= L; } return ki; }
const simit = (a, w) => { const n = a.length, o = new Float32Array(n), p = new Float64Array(n + 1); for (let i = 0; i < n; i++) p[i + 1] = p[i] + a[i]; for (let i = 0; i < n; i++) { const i0 = Math.max(0, i - w), i1 = Math.min(n - 1, i + w); o[i] = (p[i1 + 1] - p[i0]) / (i1 - i0 + 1); } return o; };

/* def: a szakasz leírása (adat.js); adat: valós szakasznál a palyak/*.json tartalma */
export function epitPalya(def, adat) {
  const valos = def.tipus === 'valos', mag = def.mag || 7, F = FELULET[def.felulet];
  let nyers = valos ? adat.pts : general(def);
  if (valos) { const s = []; for (let i = 0; i < nyers.length; i += 2) s.push(nyers[i]); if ((nyers.length - 1) % 2) s.push(nyers[nyers.length - 1]); nyers = s; }   // ritkítás: a 10 m-es pontok zaját a görbe kisimítja
  const pt = mintaz(nyers), N = pt.length, X = new Float32Array(N), Z = new Float32Array(N); for (let i = 0; i < N; i++) { X[i] = pt[i][0]; Z[i] = pt[i][1]; }
  // terep: valósnál a domborzatrács, kitaláltnál zajból épített dombok
  const D = valos ? adat.dem : null, dom = def.domb || 0, lepT = def.tema === 'sivatag' ? 260 : 190;
  const terep0 = valos ? (x, z) => { const fx = Math.max(0, Math.min(D.nx - 1.001, (x - D.x0) / D.lep)), fz = Math.max(0, Math.min(D.nz - 1.001, (z - D.z0) / D.lep)), ix = fx | 0, iz = fz | 0, tx = fx - ix, tz = fz - iz, i = iz * D.nx + ix, m = D.dm; return ((m[i] * (1 - tx) + m[i + 1] * tx) * (1 - tz) + (m[i + D.nx] * (1 - tx) + m[i + D.nx + 1] * tx) * tz) / 10; }
    : (x, z) => (fbm(x / lepT, z / lepT, mag) - .5) * 2 * dom + (fbm(x / 47, z / 47, mag + 9) - .5) * dom * .18;
  const terep = (x, z) => terep0(x, z) + (fbm(x / 15, z / 15, mag + 5) - .5) * .6;
  // az út magassága: a terepet követi, kisimítva, a meredekséget korlátozva; az ugratók rövid bukkanók
  let Y = new Float32Array(N); for (let i = 0; i < N; i++) Y[i] = terep0(X[i], Z[i]); Y = simit(simit(Y, valos ? 14 : 18), valos ? 8 : 12);
  const maxm = valos ? .16 : .11; for (let i = 1; i < N; i++) Y[i] = Math.max(Y[i - 1] - maxm * DS, Math.min(Y[i - 1] + maxm * DS, Y[i])); for (let i = N - 2; i >= 0; i--) Y[i] = Math.max(Y[i + 1] - maxm * DS, Math.min(Y[i + 1] + maxm * DS, Y[i])); Y = simit(Y, 4);
  const TX = new Float32Array(N), TZ = new Float32Array(N), K0 = new Float32Array(N), S = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; S[i] = i * DS; }
  for (let i = 2; i < N - 2; i++) { const kx = TX[i + 2] * TZ[i - 2] - TZ[i + 2] * TX[i - 2]; K0[i] = -Math.asin(Math.max(-1, Math.min(1, kx))) / (4 * DS); }   // előjeles görbület: + = jobbkanyar
  const K = simit(K0, 2);
  if (def.ugrato) { const r = rng(mag + 100); let db = 0; for (let k = 0; k < 400 && db < def.ugrato; k++) { const i = 40 + Math.floor(r() * (N - 120)); let egyenes = true; for (let j = i - 16; j < i + 30; j++) if (Math.abs(K[j]) > 1 / 260) egyenes = false; if (!egyenes) continue; const m = 1.1 + r() * .7; for (let j = -10; j <= 10; j++) Y[i + j] += m * .5 * (1 + Math.cos(j / 10 * Math.PI)); db++; } }
  const hw = def.hw || 3.6, hossz = (N - 1) * DS, RACS = 24, racs = new Map(); for (let i = 0; i < N; i++) { const k = Math.floor(X[i] / RACS) * 4096 + Math.floor(Z[i] / RACS); let l = racs.get(k); if (!l) racs.set(k, l = []); l.push(i); }
  /* a legközelebbi útpont: { i, t (0..1 a következő mintáig), d (oldaltávolság, + jobbra), y (útmagasság) }; tipp: az előző index (gyors, helyi keresés) */
  const Q = { i: 0, t: 0, d: 0, y: 0 };
  function kozel(x, z, tipp = -1, ki = Q) { let b = -1, bd = 1e18;
    if (tipp >= 0) { const i0 = Math.max(0, tipp - 24), i1 = Math.min(N - 1, tipp + 48); for (let i = i0; i <= i1; i++) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } }
    if (tipp < 0 || bd > 900) { const cx = Math.floor(x / RACS), cz = Math.floor(z / RACS); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const l = racs.get((cx + a) * 4096 + cz + c); if (!l) continue; for (const i of l) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } } if (b < 0) return null; }
    let i = b; if (i > 0 && (i === N - 1 || (x - X[i]) * TX[i] + (z - Z[i]) * TZ[i] < 0)) i--; const dx = X[i + 1] - X[i], dz = Z[i + 1] - Z[i], t = Math.max(0, Math.min(1, ((x - X[i]) * dx + (z - Z[i]) * dz) / (DS * DS))), px = X[i] + dx * t, pz = Z[i] + dz * t;
    ki.i = i; ki.t = t; ki.d = (x - px) * -TZ[i] + (z - pz) * TX[i]; ki.y = Y[i] + (Y[i + 1] - Y[i]) * t; return ki; }
  /* a talaj magassága: az úttesten az út, mellette fokozatosan a terep */
  const SIK = hw + 2.2, ATM = 16, Q2 = { i: 0, t: 0, d: 0, y: 0 };
  function h(x, z, tipp = -1) { const q = kozel(x, z, tipp, Q2); if (!q) return terep(x, z); const ad = Math.abs(q.d); if (ad <= SIK) return q.y; if (ad >= SIK + ATM) return terep(x, z); const k = sima((ad - SIK) / ATM); return q.y + (terep(x, z) - q.y) * k - Math.sin(k * Math.PI) * .35; }
  // fák, kövek, bokrok: az út mentén, témától függő sűrűséggel (ugyanaz a lista megy a rajznak és az ütközésnek)
  const T = { erdo: [['fa1', 'fa2', 'fa4', 'fenyo', 'fa3', 'bokor', 'bokor2', 'szikla'], .5], hegy: [['fenyo', 'fenyo2', 'fenyo', 'fa2', 'szikla2', 'szikla', 'bokor'], .46], mezo: [['fa3', 'bokor', 'bokor2', 'fa1', 'bokor', 'ko'], .16], sivatag: [['kaktuszfa', 'szikla2', 'szikla3', 'szikla', 'ko', 'palma', 'kaktuszfa'], .2], ho: [['fenyo', 'fenyo2', 'fenyo', 'szikla', 'fenyo2'], .42] }[def.tema] || [['fa1'], .3];
  const SUG = { fa1: .45, fa2: .45, fa3: .5, fa4: .45, fenyo: .4, fenyo2: .35, palma: .35, szikla: 1.1, szikla2: 1.3, szikla3: 1.3, kaktuszfa: .4, ko: 0, bokor: 0, bokor2: 0 }, targyak = [], r = rng(mag + 31), tracs = new Map();
  const sorok = def.tema === 'erdo' || def.tema === 'hegy' || def.tema === 'ho' ? 5 : 3;   /* erdőben sűrűbb a növényzet */
  for (let i = 4; i < N - 2; i += 2) for (const old of [-1, 1]) for (let k = 0; k < sorok; k++) { if (r() > T[1]) continue; const tav = hw + 3.2 + (k ? 5 + r() ** 1.3 * (k > 2 ? 46 : 78) : r() * 5), x = X[i] - TZ[i] * tav * old + (r() - .5) * 4, z = Z[i] + TX[i] * tav * old + (r() - .5) * 4, q = kozel(x, z); if (!q || Math.abs(q.d) < hw + 2.8) continue;
    const n = T[0][(r() * T[0].length) | 0], m = .75 + r() * .6, o = { n, x, z, y: 0, m, yaw: r() * 6.283, r: SUG[n] * m }; o.y = h(x, z) - .08; targyak.push(o); if (o.r > 0 && Math.abs(q.d) < 30) { const kk = Math.floor(x / 12) * 4096 + Math.floor(z / 12); let l = tracs.get(kk); if (!l) tracs.set(kk, l = []); l.push(o); } }
  const akadaly = (x, z, f) => { const cx = Math.floor(x / 12), cz = Math.floor(z / 12); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const l = tracs.get((cx + a) * 4096 + cz + c); if (l) for (const o of l) f(o); } };
  // itiner: kanyarok (1 = hajtű … 6 = alig kanyar) és ugratók
  const jegyzet = []; { let i = 8; while (i < N - 8) { if (Math.abs(K[i]) < 1 / 200) { i++; continue; } const e = Math.sign(K[i]); let j = i, kmax = 0, res = 0; while (j < N - 4 && res < 5) { if (Math.sign(K[j]) === e && Math.abs(K[j]) > 1 / 260) { res = 0; kmax = Math.max(kmax, Math.abs(K[j])); } else res++; j++; } j -= res; const R = 1 / kmax, L = (j - i) * DS;
      if (L > 9) { const fok = R < 17 ? 1 : R < 27 ? 2 : R < 43 ? 3 : R < 70 ? 4 : R < 115 ? 5 : 6; jegyzet.push({ i, s: i * DS, v: j, tip: e > 0 ? 'j' : 'b', fok, R, hosszu: L > 75 && fok >= 3 }); } i = Math.max(j, i + 1); }
    for (let i = 12; i < N - 12; i++) { const g = (Y[i + 6] - 2 * Y[i] + Y[i - 6]) / (36 * DS * DS); if (g < -.0105 && Y[i] >= Y[i - 1] && Y[i] >= Y[i + 1]) { jegyzet.push({ i: i - 6, s: (i - 6) * DS, v: i, tip: 'u' }); i += 30; } }
    jegyzet.sort((a, b) => a.i - b.i); }
  return { def, valos, N, X, Z, Y, TX, TZ, K, S, hw, hossz, F, terep, h, kozel, targyak, akadaly, jegyzet, kezd: 14, cel: N - 20 };
}
/* célsebesség mintánként (m/s) egy adott autóval: kanyarsebesség a tapadásból, hátrafelé a fékezés, előre a gyorsítás korlátjával */
export function sebessegProfil(P, auto, ugyesseg = 1) { const g = 9.81, mu = P.F.mu * auto.tap, N = P.N, v = new Float32Array(N), m = auto.tomeg + 150, vmax = auto.vmax / 3.6;
  for (let i = 0; i < N; i++) { const a = Math.max(3, i - 3), b = Math.min(N - 4, i + 3), bukk = Math.max(0, -(P.Y[b + 3] - 2 * P.Y[i] + P.Y[a - 3]) / ((b + 3 - i) * (i - a + 3) * DS * DS));   /* bukkanón a kocsi megkönnyül: kisebb a kanyarsebesség */
    v[i] = Math.min(vmax, Math.sqrt(mu * g * .72 / Math.max(1e-4, Math.abs(P.K[i]) + mu * .72 * (bukk - auto.lesz * .9 / m)))) * ugyesseg; }   /* a leszorítóerő a sebességgel nő, ezért a nevezőben szerepel */
  for (let i = N - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * Math.max(1.5, mu * g * .7 + g * (P.Y[i + 1] - P.Y[i]) / DS) * DS)); v[0] = Math.min(v[0], 3);   /* lejtőn hosszabb a fékút */
  const hajt = auto.hajtas === 'awd' ? .95 : .62; for (let i = 0; i < N - 1; i++) { const a = Math.min(mu * g * hajt, auto.kw * 1000 * .86 / (m * Math.max(v[i], 6))) - .5 * 1.2 * auto.cda * v[i] * v[i] / m - g * (P.Y[i + 1] - P.Y[i]) / DS; v[i + 1] = Math.min(v[i + 1], Math.sqrt(Math.max(4, v[i] ** 2 + 2 * a * DS))); }
  return v; }
export function alapido(P, auto, ugyesseg = 1) { const v = sebessegProfil(P, auto, ugyesseg); let t = 0; for (let i = P.kezd; i < P.cel; i++) t += DS / Math.max(2, v[i]); return t; }
