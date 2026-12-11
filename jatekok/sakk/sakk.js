/* HGWS SAKK – szabályok és gépi ellenfél (tiszta logika: a böngésző, a munkaszál és a Node-teszt is ezt használja).
   Tábla: 0x88 (mező = sor·16 + oszlop, a1 = 0); bábuk: 1–6 világos (gyalog, huszár, futó, bástya, vezér, király), +8 sötét.
   Lépés egy számban: honnan | hova<<7 | átváltozás<<14 | jelző<<17 (1 dupla gyaloglépés, 2 menet közbeni ütés, 3 rövid, 4 hosszú sánc) | ütött bábu<<20. */
export const VILAGOS = 0, SOTET = 8;
const P = 1, N = 2, F = 3, R = 4, Q = 5, K = 6, ERT = [0, 100, 320, 330, 500, 900, 0];
const HU = [-33, -31, -18, -14, 14, 18, 31, 33], FU = [-17, -15, 15, 17], BA = [-16, -1, 1, 16], KI = [-17, -16, -15, -1, 1, 15, 16, 17];
export const KEZDO = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const BETU = ' PNBRQK  pnbrqk', HUN = ['', '', 'H', 'F', 'B', 'V', 'K'];
const nev = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1), mezo = t => (t.charCodeAt(1) - 49) * 16 + t.charCodeAt(0) - 97;
export const m64 = s => (s >> 4) * 8 + (s & 7), m88 = i => (i >> 3) * 16 + (i & 7);
/* Zobrist-kulcsok (két 32 bites fél), rögzített maggal */
let zs = 0x2545f491; const zr = () => { zs ^= zs << 13; zs ^= zs >>> 17; zs ^= zs << 5; return zs | 0; };
const ZL = new Int32Array(16 * 128), ZH = new Int32Array(16 * 128), ZX = new Int32Array(64); for (let i = 0; i < ZL.length; i++) { ZL[i] = zr(); ZH[i] = zr(); } for (let i = 0; i < 64; i++) ZX[i] = zr();
const SANCMASZK = new Uint8Array(128).fill(15); SANCMASZK[0] = 13; SANCMASZK[4] = 12; SANCMASZK[7] = 14; SANCMASZK[112] = 7; SANCMASZK[116] = 3; SANCMASZK[119] = 11;

export class Sakk {
  constructor(fen = KEZDO) { this.b = new Int8Array(128); this.tort = []; this.kulcsok = []; this.betolt(fen); }
  betolt(fen) { const [t, s, c, e, h, f] = fen.split(' '); this.b.fill(0); let sq = 112; for (const ch of t) { if (ch === '/') sq -= 24; else if (ch >= '1' && ch <= '8') sq += +ch; else { const p = BETU.indexOf(ch); this.b[sq] = p; if ((p & 7) === K) this.kir = this.kir || [0, 0], this.kir[p >> 3] = sq; sq++; } }
    this.kir = [0, 0]; for (let i = 0; i < 128; i++) if (!(i & 0x88) && (this.b[i] & 7) === K) this.kir[this.b[i] >> 3] = i;
    this.ki = s === 'b' ? SOTET : VILAGOS; this.sanc = (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0); this.ep = e && e !== '-' ? mezo(e) : -1; this.fel = +h || 0; this.lepes = +f || 1; this.tort = []; this.hash(); this.kulcsok = [this.kulcs()]; return this; }
  hash() { let l = 0, h = 0; for (let i = 0; i < 128; i++) { if (i & 0x88) { i += 7; continue; } const p = this.b[i]; if (p) { l ^= ZL[p * 128 + i]; h ^= ZH[p * 128 + i]; } } l ^= ZX[this.sanc] ^ (this.ki ? ZX[40] : 0) ^ (this.ep >= 0 ? ZX[20 + (this.ep & 7)] : 0); this.hl = l; this.hh = h; }
  kulcs() { return (this.hh & 0x1fffff) * 4294967296 + (this.hl >>> 0); }
  fen() { let t = ''; for (let r = 7; r >= 0; r--) { let u = 0; for (let f = 0; f < 8; f++) { const p = this.b[r * 16 + f]; if (!p) u++; else { if (u) t += u; u = 0; t += BETU[p]; } } if (u) t += u; if (r) t += '/'; }
    const c = (this.sanc & 1 ? 'K' : '') + (this.sanc & 2 ? 'Q' : '') + (this.sanc & 4 ? 'k' : '') + (this.sanc & 8 ? 'q' : ''); return `${t} ${this.ki ? 'b' : 'w'} ${c || '-'} ${this.ep >= 0 ? nev(this.ep) : '-'} ${this.fel} ${this.lepes}`; }
  /* támadja-e a mezőt a megadott szín */
  tamadott(s, szin) { const b = this.b; let t;
    if (szin === VILAGOS) { t = s - 15; if (!(t & 0x88) && b[t] === P) return true; t = s - 17; if (!(t & 0x88) && b[t] === P) return true; } else { t = s + 15; if (!(t & 0x88) && b[t] === 9) return true; t = s + 17; if (!(t & 0x88) && b[t] === 9) return true; }
    for (let i = 0; i < 8; i++) { t = s + HU[i]; if (!(t & 0x88) && b[t] === (N | szin)) return true; t = s + KI[i]; if (!(t & 0x88) && b[t] === (K | szin)) return true; }
    for (let i = 0; i < 4; i++) { let d = FU[i]; t = s + d; while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (F | szin) || p === (Q | szin)) return true; break; } t += d; } d = BA[i]; t = s + d; while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (R | szin) || p === (Q | szin)) return true; break; } t += d; } }
    return false; }
  sakkban(szin = this.ki) { return this.tamadott(this.kir[szin >> 3], szin ^ 8); }
  /* ál-szabályos lépések (a király sakkban maradását a hívó ellenőrzi); csakUtes: a nyugalmi kereséshez */
  general(csakUtes = false, ki = []) { const b = this.b, en = this.ki, ell = en ^ 8; let n = 0;
    for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p || (p & 8) !== en) continue; const tp = p & 7;
      if (tp === P) { const d = en ? -16 : 16, alap = en ? 6 : 1, cel = en ? 0 : 7; let t = s + d;
        if (!b[t]) { if ((t >> 4) === cel) { for (const pr of [Q, N, R, F]) ki[n++] = s | t << 7 | pr << 14; } else if (!csakUtes) { ki[n++] = s | t << 7; if ((s >> 4) === alap && !b[t + d]) ki[n++] = s | (t + d) << 7 | 1 << 17; } }
        for (const o of [d - 1, d + 1]) { t = s + o; if (t & 0x88) continue; const c = b[t]; if (c && (c & 8) === ell) { if ((t >> 4) === cel) { for (const pr of [Q, N, R, F]) ki[n++] = s | t << 7 | pr << 14 | c << 20; } else ki[n++] = s | t << 7 | c << 20; } else if (t === this.ep) ki[n++] = s | t << 7 | 2 << 17 | (P | ell) << 20; }
      } else if (tp === N || tp === K) { const D = tp === N ? HU : KI; for (let i = 0; i < 8; i++) { const t = s + D[i]; if (t & 0x88) continue; const c = b[t]; if (!c) { if (!csakUtes) ki[n++] = s | t << 7; } else if ((c & 8) === ell) ki[n++] = s | t << 7 | c << 20; }
        if (tp === K && !csakUtes) { const r = en ? 112 : 0, jog = en ? this.sanc >> 2 : this.sanc; if (s === r + 4 && !this.tamadott(s, ell)) {
            if ((jog & 1) && !b[r + 5] && !b[r + 6] && b[r + 7] === (R | en) && !this.tamadott(r + 5, ell)) ki[n++] = s | (r + 6) << 7 | 3 << 17;
            if ((jog & 2) && !b[r + 3] && !b[r + 2] && !b[r + 1] && b[r] === (R | en) && !this.tamadott(r + 3, ell)) ki[n++] = s | (r + 2) << 7 | 4 << 17; } }
      } else { const D = tp === F ? FU : tp === R ? BA : KI, m = D.length; for (let i = 0; i < m; i++) { const d = D[i]; let t = s + d; while (!(t & 0x88)) { const c = b[t]; if (!c) { if (!csakUtes) ki[n++] = s | t << 7; } else { if ((c & 8) === ell) ki[n++] = s | t << 7 | c << 20; break; } t += d; } } } }
    ki.length = n; return ki; }
  lep(m) { const b = this.b, fr = m & 127, to = m >> 7 & 127, pr = m >> 14 & 7, fl = m >> 17 & 7, p = b[fr], en = this.ki, c = fl === 2 ? 0 : b[to];
    this.tort.push(m, this.sanc, this.ep, this.fel, this.hl, this.hh); let l = this.hl, h = this.hh; l ^= ZX[this.sanc] ^ (this.ep >= 0 ? ZX[20 + (this.ep & 7)] : 0);
    if (c) { l ^= ZL[c * 128 + to]; h ^= ZH[c * 128 + to]; } l ^= ZL[p * 128 + fr]; h ^= ZH[p * 128 + fr]; b[fr] = 0; const uj = pr ? pr | en : p; b[to] = uj; l ^= ZL[uj * 128 + to]; h ^= ZH[uj * 128 + to];
    if (fl === 2) { const e = to + (en ? 16 : -16), q = b[e]; b[e] = 0; l ^= ZL[q * 128 + e]; h ^= ZH[q * 128 + e]; }
    else if (fl >= 3) { const r = to & 0x70, rf = fl === 3 ? r + 7 : r, rt = fl === 3 ? r + 5 : r + 3, q = R | en; b[rf] = 0; b[rt] = q; l ^= ZL[q * 128 + rf] ^ ZL[q * 128 + rt]; h ^= ZH[q * 128 + rf] ^ ZH[q * 128 + rt]; }
    if ((p & 7) === K) this.kir[en >> 3] = to; this.sanc &= SANCMASZK[fr] & SANCMASZK[to]; this.ep = fl === 1 ? (fr + to) >> 1 : -1; this.fel = (p & 7) === P || c || fl === 2 ? 0 : this.fel + 1; if (en) this.lepes++; this.ki = en ^ 8;
    l ^= ZX[this.sanc] ^ (this.ep >= 0 ? ZX[20 + (this.ep & 7)] : 0) ^ ZX[40]; this.hl = l; this.hh = h; }
  vissza() { const T = this.tort, b = this.b; this.hh = T.pop(); this.hl = T.pop(); this.fel = T.pop(); this.ep = T.pop(); this.sanc = T.pop(); const m = T.pop(), fr = m & 127, to = m >> 7 & 127, pr = m >> 14 & 7, fl = m >> 17 & 7, c = m >> 20 & 15; this.ki ^= 8; const en = this.ki; if (en) this.lepes--;
    const p = pr ? P | en : b[to]; b[fr] = p; b[to] = fl === 2 ? 0 : c; if (fl === 2) b[to + (en ? 16 : -16)] = c; else if (fl >= 3) { const r = to & 0x70; if (fl === 3) { b[r + 5] = 0; b[r + 7] = R | en; } else { b[r + 3] = 0; b[r] = R | en; } } if ((p & 7) === K) this.kir[en >> 3] = fr; }
  ures() { this.tort.push(0, this.sanc, this.ep, this.fel, this.hl, this.hh); this.hl ^= (this.ep >= 0 ? ZX[20 + (this.ep & 7)] : 0) ^ ZX[40]; this.ep = -1; this.ki ^= 8; }
  uresVissza() { const T = this.tort; this.hh = T.pop(); this.hl = T.pop(); this.fel = T.pop(); this.ep = T.pop(); this.sanc = T.pop(); T.pop(); this.ki ^= 8; }
  szabalyos() { const ki = []; for (const m of this.general()) { this.lep(m); if (!this.sakkban(this.ki ^ 8)) ki.push(m); this.vissza(); } return ki; }
  /* a játék felé: lépés megtétele a történettel (ismétlés figyeléséhez) */
  jatssz(m) { this.lep(m); this.kulcsok.push(this.kulcs()); return m; }
  visszavon() { if (this.kulcsok.length < 2) return false; this.vissza(); this.kulcsok.pop(); return true; }
  uci(m) { return nev(m & 127) + nev(m >> 7 & 127) + (m >> 14 & 7 ? ' nbrq'[m >> 14 & 7] : ''); }
  uciLepes(u) { const fr = mezo(u), to = mezo(u.slice(2)), pr = u[4] ? ' nbrq'.indexOf(u[4]) : 0; return this.szabalyos().find(m => (m & 127) === fr && (m >> 7 & 127) === to && (m >> 14 & 7) === (pr > 0 ? pr : (m >> 14 & 7) && Q)) || 0; }
  /* magyar jelölés: H huszár, F futó, B bástya, V vezér, K király */
  jeloles(m) { const fr = m & 127, to = m >> 7 & 127, pr = m >> 14 & 7, fl = m >> 17 & 7, p = this.b[fr] & 7, ut = (m >> 20 & 15) !== 0; let s;
    if (fl === 3) s = 'O-O'; else if (fl === 4) s = 'O-O-O'; else { s = HUN[p]; if (p === P) { if (ut) s = 'abcdefgh'[fr & 7]; } else if (p !== K) { const tobbi = this.szabalyos().filter(x => x !== m && (x >> 7 & 127) === to && (this.b[x & 127] & 7) === p && (x & 127) !== fr); if (tobbi.length) s += tobbi.some(x => (x & 7) === (fr & 7)) ? (tobbi.some(x => (x & 127) >> 4 === fr >> 4) ? nev(fr) : (fr >> 4) + 1) : 'abcdefgh'[fr & 7]; }
      s += (ut ? 'x' : '') + nev(to) + (pr ? '=' + HUN[pr] : ''); }
    this.lep(m); if (this.sakkban()) s += this.szabalyos().length ? '+' : '#'; this.vissza(); return s; }
  /* állapot: { vege, eredmeny: 1 világos nyert, -1 sötét, 0 döntetlen, ok } */
  allapot() { const L = this.szabalyos(); if (!L.length) return this.sakkban() ? { vege: true, eredmeny: this.ki ? 1 : -1, ok: 'matt' } : { vege: true, eredmeny: 0, ok: 'patt' };
    if (this.fel >= 100) return { vege: true, eredmeny: 0, ok: '50 lépés' }; const k = this.kulcsok[this.kulcsok.length - 1]; let n = 0; for (const x of this.kulcsok) if (x === k) n++; if (n >= 3) return { vege: true, eredmeny: 0, ok: 'háromszori ismétlés' };
    let kicsi = 0, nagy = 0; for (let i = 0; i < 128; i++) { if (i & 0x88) { i += 7; continue; } const t = this.b[i] & 7; if (t === N || t === F) kicsi++; else if (t === P || t === R || t === Q) nagy++; } if (!nagy && kicsi <= 1) return { vege: true, eredmeny: 0, ok: 'nincs mattadó erő' };
    return { vege: false, sakk: this.sakkban() }; }
  perft(d) { if (!d) return 1; let n = 0; for (const m of this.general()) { this.lep(m); if (!this.sakkban(this.ki ^ 8)) n += d === 1 ? 1 : this.perft(d - 1); this.vissza(); } return n; }
}

/* ---------------------------------------------------------------- gépi ellenfél: alfa-béta, nyugalmi keresés, állástábla */
const PST = [null,
  [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, -20, -20, 10, 10, 5, 5, -5, -10, 0, 0, -10, -5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, 5, 10, 25, 25, 10, 5, 5, 10, 10, 20, 30, 30, 20, 10, 10, 50, 50, 50, 50, 50, 50, 50, 50, 0, 0, 0, 0, 0, 0, 0, 0],
  [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 5, 5, 0, -20, -40, -30, 5, 10, 15, 15, 10, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 10, 15, 15, 10, 0, -30, -40, -20, 0, 0, 0, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  [-20, -10, -10, -10, -10, -10, -10, -20, -10, 5, 0, 0, 0, 0, 5, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  [0, 0, 0, 5, 5, 0, 0, 0, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 5, 10, 10, 10, 10, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 5, 0, 0, 0, 0, -10, -10, 5, 5, 5, 5, 5, 0, -10, 0, 0, 5, 5, 5, 5, 0, -5, -5, 0, 5, 5, 5, 5, 0, -5, -10, 0, 5, 5, 5, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  [20, 30, 10, 0, 0, 10, 30, 20, 20, 20, 0, 0, 0, 0, 20, 20, -10, -20, -20, -20, -20, -20, -20, -10, -20, -30, -30, -40, -40, -30, -30, -20, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30]];
const KVEG = [-50, -30, -30, -30, -30, -30, -30, -50, -30, -30, 0, 0, 0, 0, -30, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -20, -10, 0, 0, -10, -20, -30, -50, -40, -30, -20, -20, -30, -40, -50];
/* értékelés a lépésre következő szemszögéből (századgyalog) */
export function ertekel(g) { const b = g.b; let s = 0, anyag = 0, wk = 0, bk = 0, wf = 0, bf = 0;
  for (let i = 0; i < 128; i++) { if (i & 0x88) { i += 7; continue; } const p = b[i]; if (!p) continue; const t = p & 7, r = i >> 4, f = i & 7;
    if (p & 8) { if (t === K) { bk = (7 - r) * 8 + f; continue; } s -= ERT[t] + PST[t][(7 - r) * 8 + f]; if (t === F) bf++; if (t !== P) anyag += ERT[t]; } else { if (t === K) { wk = r * 8 + f; continue; } s += ERT[t] + PST[t][r * 8 + f]; if (t === F) wf++; if (t !== P) anyag += ERT[t]; } }
  if (wf > 1) s += 30; if (bf > 1) s -= 30; const veg = anyag < 2600 ? 1 : anyag > 5200 ? 0 : (5200 - anyag) / 2600; s += (PST[K][wk] * (1 - veg) + KVEG[wk] * veg) - (PST[K][bk] * (1 - veg) + KVEG[bk] * veg);
  return g.ki ? -s : s; }
const MATT = 30000, TM = (1 << 18) - 1, TK = new Float64Array(TM + 1), TL = new Int32Array(TM + 1), TA = new Int32Array(TM + 1);   // állástábla: kulcs, lépés, (pontszám·64 + mélység·4 + jelző)
let csomo = 0, hatar = 0, megallt = false; const GY = [], ELOZM = new Int32Array(16 * 128);
function rendez(g, L, tt, ply) { const n = L.length, S = new Int32Array(n); for (let i = 0; i < n; i++) { const m = L[i], c = m >> 20 & 15; S[i] = m === tt ? 1e7 : c ? 1e6 + ERT[c & 7] * 16 - ERT[g.b[m & 127] & 7] : (m >> 14 & 7) ? 9e5 : GY[ply] === m ? 8e5 : ELOZM[g.b[m & 127] * 128 + (m >> 7 & 127)]; } return S; }
function kovetkezo(L, S, i) { let b = i; for (let j = i + 1; j < L.length; j++) if (S[j] > S[b]) b = j; if (b !== i) { const t = L[i]; L[i] = L[b]; L[b] = t; const u = S[i]; S[i] = S[b]; S[b] = u; } return L[i]; }
function nyugalmi(g, a, be) { if ((++csomo & 4095) === 0 && performance.now() > hatar) megallt = true; const all = ertekel(g); if (all >= be) return be; if (all > a) a = all; const L = g.general(true), S = rendez(g, L, 0, 0);
  for (let i = 0; i < L.length; i++) { const m = kovetkezo(L, S, i); g.lep(m); if (g.sakkban(g.ki ^ 8)) { g.vissza(); continue; } const v = -nyugalmi(g, -be, -a); g.vissza(); if (megallt) return 0; if (v >= be) return be; if (v > a) a = v; } return a; }
function keres(g, d, a, be, ply, uresOk) { if ((++csomo & 4095) === 0 && performance.now() > hatar) megallt = true; if (megallt) return 0;
  if (ply) { if (g.fel >= 100) return 0; const T = g.tort, hl = g.hl, hh = g.hh; for (let i = T.length - 6, k = 1; i >= 0 && k <= g.fel; i -= 6, k++) if (T[i + 4] === hl && T[i + 5] === hh) return 0; }
  const sakk = g.sakkban(); if (sakk) d++; if (d <= 0) return nyugalmi(g, a, be);
  const k = g.kulcs(), ti = g.hl & TM; let tt = 0; if (TK[ti] === k) { tt = TL[ti]; const e = TA[ti], td = e >> 2 & 15, tf = e & 3; let tv = e >> 6; if (td >= d && ply) { if (tv > MATT - 200) tv -= ply; else if (tv < -MATT + 200) tv += ply; if (tf === 0 || (tf === 1 && tv >= be) || (tf === 2 && tv <= a)) return tv; } }
  if (uresOk && !sakk && d >= 3 && ply && ertekel(g) >= be) { g.ures(); const v = -keres(g, d - 3, -be, -be + 1, ply + 1, false); g.uresVissza(); if (megallt) return 0; if (v >= be) return be; }
  const L = g.general(), S = rendez(g, L, tt, ply); let legjobb = 0, szab = 0, a0 = a, lv = -MATT * 2;
  for (let i = 0; i < L.length; i++) { const m = kovetkezo(L, S, i); g.lep(m); if (g.sakkban(g.ki ^ 8)) { g.vissza(); continue; } szab++; let v; const csendes = !(m >> 20 & 15) && !(m >> 14 & 7);
    if (szab > 4 && d >= 3 && csendes && !sakk) { v = -keres(g, d - 2, -a - 1, -a, ply + 1, true); if (v > a) v = -keres(g, d - 1, -be, -a, ply + 1, true); } else v = -keres(g, d - 1, -be, -a, ply + 1, true);
    g.vissza(); if (megallt) return 0; if (v > lv) { lv = v; legjobb = m; } if (v > a) { a = v; if (a >= be) { if (csendes) { GY[ply] = m; ELOZM[g.b[m & 127] * 128 + (m >> 7 & 127)] += d * d; } break; } } }
  if (!szab) return sakk ? -MATT + ply : 0;
  let tv = lv; if (tv > MATT - 200) tv += ply; else if (tv < -MATT + 200) tv -= ply; TK[ti] = k; TL[ti] = legjobb; TA[ti] = tv * 64 + Math.min(15, d) * 4 + (lv <= a0 ? 2 : lv >= be ? 1 : 0); return lv; }
/* a legjobb lépés: { melyseg, ido (ms), zaj (századgyalog – a gyengébb szintek ennyit „tévednek”) } */
export function legjobbLepes(g, { melyseg = 4, ido = 1500, zaj = 0, veletlen = Math.random } = {}) {
  const L = g.szabalyos(); if (!L.length) return null; if (L.length === 1) return { m: L[0], pont: 0, melyseg: 0, csomo: 0 }; csomo = 0; megallt = false; hatar = performance.now() + ido; ELOZM.fill(0); GY.length = 0;
  let jo = { m: L[0], pont: 0, melyseg: 0 }, pontok = L.map(() => 0);
  for (let d = 1; d <= melyseg; d++) { let a = -MATT * 2, best = 0, bp = -MATT * 2; const uj = [];
    for (let i = 0; i < L.length; i++) { const m = L[i]; g.lep(m); const v = zaj || i === 0 ? -keres(g, d - 1, -MATT * 2, MATT * 2, 1, true) : (() => { let x = -keres(g, d - 1, -a - 1, -a, 1, true); if (x > a && !megallt) x = -keres(g, d - 1, -MATT * 2, -a, 1, true); return x; })(); g.vissza(); if (megallt) break; uj[i] = v; if (v > bp) { bp = v; best = m; } if (v > a) a = v; }
    if (megallt && d > 1) break; pontok = uj; jo = { m: best, pont: bp, melyseg: d }; const sor = L.map((m, i) => [m, uj[i] ?? -MATT * 2]).sort((x, y) => y[1] - x[1]); for (let i = 0; i < L.length; i++) { L[i] = sor[i][0]; pontok[i] = sor[i][1]; } if (Math.abs(bp) > MATT - 200) break; }
  if (zaj) { let b = 0, bv = -1e9; for (let i = 0; i < L.length; i++) { const v = pontok[i] + (Math.abs(pontok[i]) > MATT - 200 ? 0 : (veletlen() - .5) * 2 * zaj); if (v > bv) { bv = v; b = i; } } jo.m = L[b]; }
  jo.csomo = csomo; return jo; }
export const SZINTEK = [{ nev: 'Kezdő', melyseg: 2, ido: 300, zaj: 160 }, { nev: 'Haladó', melyseg: 3, ido: 600, zaj: 45 }, { nev: 'Profi', melyseg: 5, ido: 1200, zaj: 0 }, { nev: 'Mester', melyseg: 12, ido: 3500, zaj: 0 }];
