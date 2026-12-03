// HGWS GIF-készítő – saját GIF89a kódoló, külső könyvtár nélkül (a munkás szálban fut).
//   new GifIro(w, h, { szinek, dither, loop }) · .kocka(rgba, kesesCs) · .vege() → Uint8Array-ek listája
// Minőség: minden képkocka SAJÁT palettát kap (medián-vágás 6 bites hisztogramon), és csak abból a pixelekből,
// amik az előző képhez képest érezhetően változtak – a többi átlátszó marad (kisebb fájl, kevesebb villódzás).

const HB = 6, HS = 1 << HB, HN = HS * HS * HS, HSH = 8 - HB;   // 6 bit/csatorna hisztogram
const hk = (r, g, b) => (r >> HSH) << (2 * HB) | (g >> HSH) << HB | b >> HSH;

// medián-vágás a megjelölt pixelekre (maszk: 1 = kell színt kapnia); vissza: [[r,g,b], …] (≤ n szín)
export function paletta(rgba, maszk, n) {
  const hist = new Uint32Array(HN), sr = new Float64Array(HN), sg = new Float64Array(HN), sb = new Float64Array(HN);
  for (let i = 0, p = 0; i < maszk.length; i++, p += 4) if (maszk[i]) { const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2], k = hk(r, g, b); hist[k]++; sr[k] += r; sg[k] += g; sb[k] += b; }
  const L = []; for (let k = 0; k < HN; k++) if (hist[k]) L.push(k);
  const atl = k => [sr[k] / hist[k], sg[k] / hist[k], sb[k] / hist[k]];
  if (L.length <= n) return L.map(k => atl(k).map(Math.round));
  const C = [k => k >> 2 * HB & HS - 1, k => k >> HB & HS - 1, k => k & HS - 1];
  const doboz = l => { let w = 0, mn = [HS, HS, HS], mx = [-1, -1, -1], s = [0, 0, 0], q = 0;
    for (const k of l) { const c = hist[k]; w += c; for (let j = 0; j < 3; j++) { const v = C[j](k); if (v < mn[j]) mn[j] = v; if (v > mx[j]) mx[j] = v; } s[0] += sr[k]; s[1] += sg[k]; s[2] += sb[k]; }
    // szórás-közelítés: a súlyozott négyzetes eltérés összege a dobozban (ezt vágjuk a legnagyobbnál)
    const m = s.map(x => x / w); for (const k of l) { const c = hist[k], a = atl(k); q += c * ((a[0] - m[0]) ** 2 * .3 + (a[1] - m[1]) ** 2 * .59 + (a[2] - m[2]) ** 2 * .11); }
    return { l, w, mn, mx, q, m }; };
  const D = [doboz(L)];
  while (D.length < n) {
    let bi = -1, bq = 0; for (let i = 0; i < D.length; i++) if (D[i].l.length > 1 && D[i].q > bq) { bq = D[i].q; bi = i; }
    if (bi < 0) break;
    const d = D[bi], j = [0, 1, 2].reduce((a, x) => (d.mx[x] - d.mn[x]) * [.3, .59, .11][x] ** .5 > (d.mx[a] - d.mn[a]) * [.3, .59, .11][a] ** .5 ? x : a, 0), f = C[j];
    d.l.sort((a, b) => f(a) - f(b));
    let fel = d.w / 2, i = 0; for (; i < d.l.length - 2; i++) { fel -= hist[d.l[i]]; if (fel <= 0) break; }
    D.splice(bi, 1, doboz(d.l.slice(0, i + 1)), doboz(d.l.slice(i + 1)));
  }
  // finomítás: néhány k-közép lépés a hisztogram-rekeszeken (a medián-vágás dobozai így pontosabb színre húzódnak)
  let P = D.map(d => d.m.slice());
  const B = L.map(k => ({ w: hist[k], c: atl(k) }));
  for (let it = 0; it < 3; it++) {
    const S = P.map(() => [0, 0, 0, 0]);
    for (const b of B) { let bd = 1e12, bi = 0; for (let i = 0; i < P.length; i++) { const p = P[i], dr = p[0] - b.c[0], dg = p[1] - b.c[1], db = p[2] - b.c[2], d = dr * dr * 3 + dg * dg * 6 + db * db * 1.5; if (d < bd) { bd = d; bi = i; } }
      const s = S[bi]; s[0] += b.c[0] * b.w; s[1] += b.c[1] * b.w; s[2] += b.c[2] * b.w; s[3] += b.w; }
    P = P.map((p, i) => S[i][3] ? [S[i][0] / S[i][3], S[i][1] / S[i][3], S[i][2] / S[i][3]] : p);
  }
  return P.map(c => c.map(x => Math.max(0, Math.min(255, Math.round(x)))));
}

// ---------- LZW (a GIF változata, 12 bites kódokig) ----------
const TAB = new Int32Array(4096 * 256), GEN = new Int32Array(4096 * 256); let gen = 1;
function lzw(idx, n, minK, ki) {
  const clear = 1 << minK, eoi = clear + 1; let meret = minK + 1, kov = eoi + 1, cur = 0, shift = 0;
  const blokk = new Uint8Array(256); let bl = 0;
  const bajt = b => { blokk[++bl] = b; if (bl === 255) { blokk[0] = 255; ki.push(blokk.slice(0, 256)); bl = 0; } };
  const kod = c => { cur |= c << shift; shift += meret; while (shift >= 8) { bajt(cur & 255); cur >>>= 8; shift -= 8; } };
  ki.push(Uint8Array.of(minK)); gen++; kod(clear);
  let pre = idx[0];
  for (let i = 1; i < n; i++) {
    const k = idx[i], kulcs = pre << 8 | k;
    if (GEN[kulcs] === gen) { pre = TAB[kulcs]; continue; }
    kod(pre);
    if (kov === 4096) { kod(clear); kov = eoi + 1; meret = minK + 1; gen++; }
    else { if (kov >= 1 << meret) meret++; TAB[kulcs] = kov++; GEN[kulcs] = gen; }
    pre = k;
  }
  kod(pre); kod(eoi); if (shift > 0) bajt(cur & 255);
  if (bl) { blokk[0] = bl; ki.push(blokk.slice(0, bl + 1)); }
  ki.push(Uint8Array.of(0));
}

export class GifIro {
  constructor(w, h, { szinek = 256, dither = true, loop = 0, kuszob = 2 } = {}) {
    Object.assign(this, { w, h, n: Math.min(255, szinek), dither, k2: kuszob * kuszob * 3, ki: [], disp: null, cache: new Int16Array(HN) });
    const fej = [...'GIF89a'].map(c => c.charCodeAt(0)); fej.push(w & 255, w >> 8, h & 255, h >> 8, 0, 0, 0);   // nincs közös paletta
    if (loop >= 0) fej.push(0x21, 0xff, 0x0b, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, loop & 255, loop >> 8, 0);
    this.ki.push(Uint8Array.from(fej));
  }
  kocka(rgba, kes) {
    const { w, h } = this, N = w * h, elso = !this.disp, disp = this.disp || (this.disp = new Uint8Array(N * 3)), m = new Uint8Array(N);
    // 1. mi változott érezhetően az előző (megjelenített) képhez képest
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const p = i * 4, q = i * 3;
      if (!elso) { const dr = rgba[p] - disp[q], dg = rgba[p + 1] - disp[q + 1], db = rgba[p + 2] - disp[q + 2]; if (dr * dr + dg * dg + db * db <= this.k2) continue; }
      m[i] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) { x0 = y0 = x1 = y1 = 0; }
    const fw = x1 - x0 + 1, fh = y1 - y0 + 1;
    // 2. saját paletta csak a változott pixelekből
    const pal = paletta(rgba, m, this.n), T = pal.length; let bit = 1; while ((1 << bit) < T + 1) bit++;
    const pr = pal.map(c => c[0]), pg = pal.map(c => c[1]), pb = pal.map(c => c[2]), cache = this.cache.fill(-1);
    const near = (r, g, b) => { const k = hk(r, g, b); let v = cache[k]; if (v >= 0) return v; let bd = 1e12; v = 0;
      for (let i = 0; i < T; i++) { const dr = pr[i] - r, dg = pg[i] - g, db = pb[i] - b, d = dr * dr * 3 + dg * dg * 6 + db * db * 1.5 + (dr - db) * (dr - db) * .5; if (d < bd) { bd = d; v = i; } }
      return cache[k] = v; };
    // 3. indexek (átlátszó = T), opcionális kígyózó Floyd–Steinberg csak a változott pixeleken
    const sub = new Uint8Array(fw * fh).fill(T);
    let e0 = new Float32Array((fw + 2) * 3), e1 = new Float32Array((fw + 2) * 3);
    for (let y = 0; y < fh; y++) {
      const bal = (y & 1) === 1, dx = bal ? -1 : 1;
      for (let s = 0; s < fw; s++) {
        const x = bal ? fw - 1 - s : s, i = (y + y0) * w + x + x0; if (!m[i]) continue;
        const p = i * 4, q = (x + 1) * 3; let r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
        if (this.dither) { r = Math.max(0, Math.min(255, r + e0[q])); g = Math.max(0, Math.min(255, g + e0[q + 1])); b = Math.max(0, Math.min(255, b + e0[q + 2])); }
        const c = near(r | 0, g | 0, b | 0); sub[y * fw + x] = c; const o = i * 3; disp[o] = pr[c]; disp[o + 1] = pg[c]; disp[o + 2] = pb[c];
        if (this.dither) { const er = (r - pr[c]) * .75, eg = (g - pg[c]) * .75, eb = (b - pb[c]) * .75, a = q + dx * 3, bq = q - dx * 3;
          e0[a] += er * 7 / 16; e0[a + 1] += eg * 7 / 16; e0[a + 2] += eb * 7 / 16;
          e1[bq] += er * 3 / 16; e1[bq + 1] += eg * 3 / 16; e1[bq + 2] += eb * 3 / 16;
          e1[q] += er * 5 / 16; e1[q + 1] += eg * 5 / 16; e1[q + 2] += eb * 5 / 16;
          e1[a] += er / 16; e1[a + 1] += eg / 16; e1[a + 2] += eb / 16; }
      }
      const t = e0; e0 = e1; e1 = t; e1.fill(0);
    }
    // 4. kiírás: grafikai vezérlő (átlátszó index, „ne töröld” elrendezés) + képleíró saját palettával
    const out = [0x21, 0xf9, 4, (1 << 2) | 1, kes & 255, kes >> 8, T, 0, 0x2c, x0 & 255, x0 >> 8, y0 & 255, y0 >> 8, fw & 255, fw >> 8, fh & 255, fh >> 8, 0x80 | (bit - 1)];
    for (let i = 0; i < 1 << bit; i++) out.push(pr[i] | 0, pg[i] | 0, pb[i] | 0);
    this.ki.push(Uint8Array.from(out));
    lzw(sub, sub.length, Math.max(2, bit), this.ki);
  }
  vege() { this.ki.push(Uint8Array.of(0x3b)); return this.ki; }
}
