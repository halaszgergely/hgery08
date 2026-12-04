/* Formagyár – alakzatlogika (böngészőfüggetlen, külön tesztelhető).
   Kód: rétegek ':'-tal elválasztva, alulról felfelé; rétegenként 4 negyed (jobb-fent, jobb-lent, bal-lent, bal-fent), negyedenként 2 betű: forma + szín, az üres negyed '--'.
   Formák: C kör, R négyzet, S csillag, W szélkerék; P tüske ('P-', színtelen, nem festhető); c kristály (kisbetű + szín, vágáskor törik). Színek: u festetlen, r g b, y sárga, p lila, c cián, w fehér. */
export const MAXL = 4, EMPTY = '--';
export const parse = c => c.split(':').map(l => [l.slice(0, 2), l.slice(2, 4), l.slice(4, 6), l.slice(6, 8)]);
export const str = L => L.map(l => l.join('')).join(':');
const clean = L => { const o = L.filter(l => l.some(q => q !== EMPTY)); return o.length ? str(o.slice(0, MAXL)) : null; };
export const rotate = (c, n = 1) => str(parse(c).map(l => l.map((_, q) => l[(q + 4 - (n & 3)) % 4])));
const isCr = q => q[0] === 'c', isPin = q => q === 'P-';
/* a vágás vonalán átérő kristálycsoportok széttörnek (a rétegen belül összefüggő kristályok együtt) */
function shatter(L) { return L.map(l => { const o = l.slice(), seen = [0, 0, 0, 0]; for (let s = 0; s < 4; s++) { if (seen[s] || !isCr(l[s])) continue; const grp = [s]; seen[s] = 1; for (let k = 0; k < grp.length; k++) for (const n of [(grp[k] + 1) % 4, (grp[k] + 3) % 4]) if (!seen[n] && isCr(l[n])) { seen[n] = 1; grp.push(n); } const e = grp.some(q => q < 2), w = grp.some(q => q >= 2); if (e && w) for (const q of grp) o[q] = EMPTY; } return o; }); }
/* vágás: [keleti fél (0., 1. negyed), nyugati fél (2., 3. negyed)]; az üressé vált rétegek kiesnek */
export const cut = c => { const L = shatter(parse(c)); return [clean(L.map(l => [l[0], l[1], EMPTY, EMPTY])), clean(L.map(l => [EMPTY, EMPTY, l[2], l[3]]))]; };
/* rakás: a felső alakzat addig süllyed az alsóra, amíg nem ütközik; ami a 4. réteg fölé kerülne, elvész */
export function stack(bot, top) { const A = parse(bot), T = parse(top), hit = off => T.some((l, i) => A[off + i] && l.some((q, k) => q !== EMPTY && A[off + i][k] !== EMPTY)); let off = A.length; while (off > 0 && !hit(off - 1)) off--;
  const R = A.map(l => l.slice()); T.forEach((l, i) => { const k = off + i; if (!R[k]) R[k] = [EMPTY, EMPTY, EMPTY, EMPTY]; l.forEach((q, j) => { if (q !== EMPTY) R[k][j] = q; }); }); return clean(R); }
/* festés: a legfelső réteg minden negyede a megadott színt kapja */
export const paint = (c, col) => { const L = parse(c), t = L[L.length - 1]; L[L.length - 1] = t.map(q => q === EMPTY || isPin(q) || isCr(q) ? q : q[0] + col); return str(L); };
/* csere: a két alakzat nyugati fele helyet cserél */
export function swap(a, b) { const A = parse(a), B = parse(b), n = Math.max(A.length, B.length), E = [EMPTY, EMPTY, EMPTY, EMPTY], mk = (X, Y) => clean(Array.from({ length: n }, (_, i) => { const x = X[i] || E, y = Y[i] || E; return [x[0], x[1], y[2], y[3]]; })); return [mk(shatter(A), shatter(B)), mk(shatter(B), shatter(A))]; }
/* tüskézés: az alakzat alá tüskeréteg kerül (ahol az alsó rétegben van valami), minden más egy réteggel feljebb; a 4. fölötti réteg elvész */
export const pin = c => { const L = parse(c); return clean([L[0].map(q => q === EMPTY ? EMPTY : 'P-'), ...L]); };
/* kristályosítás: minden réteg üres negyede és tüskéje a megadott színű kristály lesz */
export const crystal = (c, col) => str(parse(c).map(l => l.map(q => q === EMPTY || isPin(q) ? 'c' + col : q)));
export const MIX = { 1: 'r', 2: 'g', 4: 'b', 3: 'y', 5: 'p', 6: 'c', 7: 'w' }, BIT = { r: 1, g: 2, b: 4 };
export const COL = { u: '#b8c0cc', r: '#ff5a4d', g: '#5ee08a', b: '#4a9dff', y: '#ffd23f', p: '#d77bff', c: '#4fe0e0', w: '#ffffff' };
/* rajz: (cx, cy) közép, r sugár */
const dkc = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
/* rajz: (cx, cy) közép, r sugár. Minden réteg kiemelkedő, oldalfallal; a felsőbb rétegek kisebbek és feljebb ülnek */
export function draw(g, code, cx, cy, r) { const L = parse(code), ex = r * .12; g.save(); g.lineJoin = 'round';
  g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(cx, cy + r * .2, r * 1.02, r * .96, 0, 0, 7); g.fill();
  L.forEach((l, li) => { const s = r * (1 - li * .2), oy = cy - li * r * .1;
    const path = (q, k, y0, sc) => { const a0 = -Math.PI / 2 + k * Math.PI / 2, a1 = a0 + Math.PI / 2, ax = Math.cos(a0), ay = Math.sin(a0), bx = Math.cos(a1), by = Math.sin(a1), ss = s * sc, P = (u, v) => [cx + (ax * u + bx * v) * ss, y0 + (ay * u + by * v) * ss]; g.beginPath();
      if (q === 'P-') { const [px, py] = P(.42, .42); g.arc(px, py, s * .15, 0, 7); return; } g.moveTo(cx, y0); if (q[0] === 'C' || q[0] === 'c') g.arc(cx, y0, ss, a0, a1); else { const pts = q[0] === 'R' ? [P(.92, 0), P(.92, .92), P(0, .92)] : q[0] === 'S' ? [P(.58, 0), P(.98, .98), P(0, .58)] : [P(.95, 0), P(.95, .62), P(0, .62)]; for (const p of pts) g.lineTo(p[0], p[1]); } g.closePath(); };
    const col = q => q === 'P-' ? '#6f7a8a' : COL[q[1]] || COL.u;
    l.forEach((q, k) => { if (q === EMPTY) return; path(q, k, oy + ex, q[0] === 'c' ? .96 : 1); g.globalAlpha = q[0] === 'c' ? .55 : 1; g.fillStyle = dkc(col(q), .58); g.fill(); g.globalAlpha = 1; });
    l.forEach((q, k) => { if (q === EMPTY) return; path(q, k, oy, q[0] === 'c' ? .96 : 1); if (q[0] === 'c') { g.globalAlpha = .72; g.fillStyle = col(q); g.fill(); g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1, r * .05); g.stroke(); return; }
      const gr = g.createLinearGradient(cx - s, oy - s, cx + s, oy + s); gr.addColorStop(0, dkc(col(q), 1.12)); gr.addColorStop(1, dkc(col(q), .9)); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(10,14,22,.45)'; g.lineWidth = Math.max(.8, r * .04); g.stroke(); }); });
  g.restore(); }
