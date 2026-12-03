// HGWS GIF-készítő – saját GIF89a kódoló, külső könyvtár nélkül (a munkás szálban fut).
//   paletta(mintak, szinek)      → közös paletta (medián-vágás) a minta-képkockákból
//   new GifIro(w, h, paletta, { loop, dither }) · .kocka(rgba, kesesCs) · .vege() → Uint8Array-ek listája
// Képkockák közti optimalizálás: ami nem változott az előzőhöz képest, átlátszó lesz, és csak a változott téglalap kerül be.

// ---------- paletta: medián-vágás 5 bites (32×32×32) hisztogramon ----------
export function paletta(mintak, szinek = 256) {
  const hist = new Uint32Array(32768);
  for (const d of mintak) { const lep = Math.max(1, Math.floor(d.length / 4 / 60000)) * 4; for (let i = 0; i < d.length; i += lep) hist[(d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3]++; }
  const szinekL = []; for (let k = 0; k < 32768; k++) if (hist[k]) szinekL.push(k);
  if (szinekL.length <= szinek) return szinekL.map(k => [(k >> 10 & 31) * 8 + 4, (k >> 5 & 31) * 8 + 4, (k & 31) * 8 + 4]);
  const doboz = l => { let n = 0, mn = [31, 31, 31], mx = [0, 0, 0];
    for (const k of l) { const c = [k >> 10 & 31, k >> 5 & 31, k & 31], w = hist[k]; n += w; for (let j = 0; j < 3; j++) { if (c[j] < mn[j]) mn[j] = c[j]; if (c[j] > mx[j]) mx[j] = c[j]; } }
    return { l, n, mn, mx, r: Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) }; };
  const dk = [doboz(szinekL)];
  while (dk.length < szinek) {
    let bi = -1, bs = -1; dk.forEach((d, i) => { if (d.l.length > 1) { const s = d.r * Math.sqrt(d.n); if (s > bs) { bs = s; bi = i; } } });
    if (bi < 0) break;
    const d = dk[bi], ten = [0, 1, 2].reduce((a, j) => d.mx[j] - d.mn[j] > d.mx[a] - d.mn[a] ? j : a, 0), sh = [10, 5, 0][ten];
    d.l.sort((a, b) => (a >> sh & 31) - (b >> sh & 31));
    let fel = d.n / 2, i = 0; for (; i < d.l.length - 1; i++) { fel -= hist[d.l[i]]; if (fel <= 0) break; }
    dk.splice(bi, 1, doboz(d.l.slice(0, i + 1)), doboz(d.l.slice(i + 1)));
  }
  return dk.map(d => { let r = 0, g = 0, b = 0; for (const k of d.l) { const w = hist[k]; r += (k >> 10 & 31) * w; g += (k >> 5 & 31) * w; b += (k & 31) * w; } return [Math.round(r / d.n * 8 + 4), Math.round(g / d.n * 8 + 4), Math.round(b / d.n * 8 + 4)]; });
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
  constructor(w, h, pal, { loop = 0, dither = true } = {}) {
    this.w = w; this.h = h; this.pal = pal; this.dither = dither; this.atl = pal.length;   // az átlátszó index a paletta utáni első
    let bit = 1; while ((1 << bit) < pal.length + 1) bit++; this.bit = bit; this.minK = Math.max(2, bit);
    this.cache = new Int16Array(32768).fill(-1); this.elozo = null; this.ki = [];
    const fej = [...'GIF89a'].map(c => c.charCodeAt(0));
    fej.push(w & 255, w >> 8, h & 255, h >> 8, 0xf0 | (bit - 1), 0, 0);
    for (let i = 0; i < 1 << bit; i++) { const c = pal[i] || [0, 0, 0]; fej.push(c[0], c[1], c[2]); }
    if (loop >= 0) fej.push(0x21, 0xff, 0x0b, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, loop & 255, loop >> 8, 0);
    this.ki.push(Uint8Array.from(fej));
  }
  legkozelebbi(r, g, b) {
    const k = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3; let v = this.cache[k]; if (v >= 0) return v;
    const R = (r >> 3) * 8 + 4, G = (g >> 3) * 8 + 4, B = (b >> 3) * 8 + 4; let bd = 1e9; v = 0;
    for (let i = 0; i < this.pal.length; i++) { const c = this.pal[i], dr = c[0] - R, dg = c[1] - G, db = c[2] - B, d = dr * dr * 2 + dg * dg * 4 + db * db * 3; if (d < bd) { bd = d; v = i; } }
    this.cache[k] = v; return v;
  }
  // rgba: Uint8ClampedArray (w*h*4) · kes: késleltetés századmásodpercben
  kocka(rgba, kes) {
    const { w, h, pal } = this, n = w * h, idx = new Uint8Array(n);
    if (this.dither) {
      let e0 = new Float32Array((w + 2) * 3), e1 = new Float32Array((w + 2) * 3);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = (y * w + x) * 4, q = (x + 1) * 3;
          const r = Math.max(0, Math.min(255, rgba[p] + e0[q])), g = Math.max(0, Math.min(255, rgba[p + 1] + e0[q + 1])), b = Math.max(0, Math.min(255, rgba[p + 2] + e0[q + 2]));
          const i = this.legkozelebbi(r | 0, g | 0, b | 0), c = pal[i]; idx[y * w + x] = i;
          const er = (r - c[0]) * .85, eg = (g - c[1]) * .85, eb = (b - c[2]) * .85;   // kicsit visszafogott Floyd–Steinberg: kevesebb villódzás
          e0[q + 3] += er * 7 / 16; e0[q + 4] += eg * 7 / 16; e0[q + 5] += eb * 7 / 16;
          e1[q - 3] += er * 3 / 16; e1[q - 2] += eg * 3 / 16; e1[q - 1] += eb * 3 / 16;
          e1[q] += er * 5 / 16; e1[q + 1] += eg * 5 / 16; e1[q + 2] += eb * 5 / 16;
          e1[q + 3] += er / 16; e1[q + 4] += eg / 16; e1[q + 5] += eb / 16;
        }
        const t = e0; e0 = e1; e1 = t; e1.fill(0);
      }
    } else for (let i = 0, p = 0; i < n; i++, p += 4) idx[i] = this.legkozelebbi(rgba[p], rgba[p + 1], rgba[p + 2]);
    // változás az előző képkockához képest → csak a változott téglalap, a változatlan pixelek átlátszók
    let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1, atl = false;
    if (this.elozo) {
      const e = this.elozo; x0 = w; y0 = h; x1 = -1; y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0, i = y * w; x < w; x++, i++) if (idx[i] !== e[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) { x0 = y0 = x1 = y1 = 0; }
      atl = true;
    }
    const fw = x1 - x0 + 1, fh = y1 - y0 + 1, sub = new Uint8Array(fw * fh);
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const i = (y + y0) * w + x + x0; sub[y * fw + x] = atl && this.elozo[i] === idx[i] ? this.atl : idx[i]; }
    this.elozo = idx;
    const t = this.atl;
    this.ki.push(Uint8Array.of(0x21, 0xf9, 4, (1 << 2) | (atl ? 1 : 0), kes & 255, kes >> 8, atl ? t : 0, 0,
      0x2c, x0 & 255, x0 >> 8, y0 & 255, y0 >> 8, fw & 255, fw >> 8, fh & 255, fh >> 8, 0));
    lzw(sub, sub.length, this.minK, this.ki);
  }
  vege() { this.ki.push(Uint8Array.of(0x3b)); return this.ki; }
}
