/* Formagyár – alakzatlogika (böngészőfüggetlen, külön tesztelhető).
   Kód: rétegek ':'-tal elválasztva, alulról felfelé; rétegenként 4 negyed (jobb-fent, jobb-lent, bal-lent, bal-fent), negyedenként 2 betű: forma + szín, az üres negyed '--'.
   Formák: C kör, R négyzet, S csillag, W szélkerék. Színek: u festetlen, r g b, y sárga, p lila, c cián, w fehér. */
export const MAXL = 4, EMPTY = '--';
export const parse = c => c.split(':').map(l => [l.slice(0, 2), l.slice(2, 4), l.slice(4, 6), l.slice(6, 8)]);
export const str = L => L.map(l => l.join('')).join(':');
const clean = L => { const o = L.filter(l => l.some(q => q !== EMPTY)); return o.length ? str(o.slice(0, MAXL)) : null; };
export const rotate = (c, n = 1) => str(parse(c).map(l => l.map((_, q) => l[(q + 4 - (n & 3)) % 4])));
/* vágás: [keleti fél (0., 1. negyed), nyugati fél (2., 3. negyed)]; az üressé vált rétegek kiesnek */
export const cut = c => { const L = parse(c); return [clean(L.map(l => [l[0], l[1], EMPTY, EMPTY])), clean(L.map(l => [EMPTY, EMPTY, l[2], l[3]]))]; };
/* rakás: a felső alakzat addig süllyed az alsóra, amíg nem ütközik; ami a 4. réteg fölé kerülne, elvész */
export function stack(bot, top) { const A = parse(bot), T = parse(top), hit = off => T.some((l, i) => A[off + i] && l.some((q, k) => q !== EMPTY && A[off + i][k] !== EMPTY)); let off = A.length; while (off > 0 && !hit(off - 1)) off--;
  const R = A.map(l => l.slice()); T.forEach((l, i) => { const k = off + i; if (!R[k]) R[k] = [EMPTY, EMPTY, EMPTY, EMPTY]; l.forEach((q, j) => { if (q !== EMPTY) R[k][j] = q; }); }); return clean(R); }
/* festés: a legfelső réteg minden negyede a megadott színt kapja */
export const paint = (c, col) => { const L = parse(c), t = L[L.length - 1]; L[L.length - 1] = t.map(q => q === EMPTY ? q : q[0] + col); return str(L); };
export const MIX = { 1: 'r', 2: 'g', 4: 'b', 3: 'y', 5: 'p', 6: 'c', 7: 'w' }, BIT = { r: 1, g: 2, b: 4 };
export const COL = { u: '#b8c0cc', r: '#ff5a4d', g: '#5ee08a', b: '#4a9dff', y: '#ffd23f', p: '#d77bff', c: '#4fe0e0', w: '#ffffff' };
/* rajz: (cx, cy) közép, r sugár */
export function draw(g, code, cx, cy, r) { const L = parse(code); g.save(); g.lineJoin = 'round'; g.lineWidth = Math.max(1, r * .09); g.strokeStyle = '#1b222d';
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.arc(cx, cy + r * .08, r * 1.04, 0, 7); g.fill();
  L.forEach((l, li) => { const s = r * (1 - li * .22); l.forEach((q, k) => { if (q === EMPTY) return; const a0 = -Math.PI / 2 + k * Math.PI / 2, a1 = a0 + Math.PI / 2, ax = Math.cos(a0), ay = Math.sin(a0), bx = Math.cos(a1), by = Math.sin(a1), P = (u, v) => [cx + (ax * u + bx * v) * s, cy + (ay * u + by * v) * s];
    g.beginPath(); g.moveTo(cx, cy); if (q[0] === 'C') g.arc(cx, cy, s, a0, a1); else { const pts = q[0] === 'R' ? [P(.92, 0), P(.92, .92), P(0, .92)] : q[0] === 'S' ? [P(.58, 0), P(.98, .98), P(0, .58)] : [P(.95, 0), P(.95, .62), P(0, .62)]; for (const p of pts) g.lineTo(p[0], p[1]); }
    g.closePath(); g.fillStyle = COL[q[1]] || COL.u; g.fill(); g.stroke(); }); }); g.restore(); }
