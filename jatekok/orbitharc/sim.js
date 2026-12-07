// Orbitharc – a naprendszer szimulációja (a gazda / egyjátékos futtatja, a vendégek csak a pillanatképeket kapják).
// Egységek: képpont és másodperc. A Nap a (0,0) pontban áll; a bolygók körpályán keringenek és forognak.
// A lövedékekre a Nap és minden bolygó gravitációja hat.

export const DT = 1 / 60, SLOTS = 8, NAP_R = 70, G_NAP = 4.2e6, G_BOLYGO = 9e4;
export const SZINEK = ['#4fb4ff', '#ff6b5e', '#7ad06c', '#e8b656', '#c084fc', '#ff9ec7', '#5ee0d0', '#f4f1ea'];

/* Építmények. cd: újratöltés (mp), seb: lövedék sebessége, dmg: sebzés. A fegyverek csak a felszínből kifelé tüzelhetnek (±80°). */
export const EP = {
  finom: { n: 'Finomító', ic: '🏭', ar: 140, hp: 120, jov: 5, l: '+5 kredit/mp' },
  agyu: { n: 'Sínágyú', ic: '🔫', ar: 120, hp: 140, cd: 3.2, seb: 430, dmg: 90, l: 'Gyors lövedék, a gravitáció elhajlítja' },
  raketa: { n: 'Rakétaállvány', ic: '🚀', ar: 260, hp: 140, cd: 8, seb: 250, dmg: 170, hom: 1.4, l: 'Lassú, de a célbolygó felé kanyarodik' },
  lezer: { n: 'Lézer', ic: '🔆', ar: 300, hp: 120, cd: 6, dmg: 75, hossz: 1100, l: 'Egyenes sugár, azonnal talál – a Nap elnyeli' },
  pajzs: { n: 'Erőtér', ic: '🛡️', ar: 220, hp: 160, cd: 18, ido: 4, l: 'Bekapcsolva 4 mp-ig minden lövést elnyel' },
  hajtomu: { n: 'Pályahajtómű', ic: '🧭', ar: 340, hp: 140, cd: 20, l: 'Kijjebb vagy beljebb tolja a bolygó pályáját' },
  gyarm: { n: 'Gyarmatosító', ic: '🌱', ar: 400, hp: 120, cd: 30, seb: 300, l: 'Kilő egy kapszulát: ha gazdátlan bolygót talál, az a tiéd' }
};
export const FEGYVER = { agyu: 1, raketa: 1, lezer: 1, gyarm: 1 };

const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* Új meccs. jatekosok: [{ nev, ai, diff }]; semlegesek: gazdátlan bolygók száma. */
export function ujVilag({ jatekosok, semleges = 2, mag = Date.now() % 1e9 }) {
  const R = rnd(Math.max(1, mag | 0)), n = jatekosok.length + semleges, bolygok = [], sor = [];
  for (let i = 0; i < n; i++) sor.push(i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [sor[i], sor[j]] = [sor[j], sor[i]]; }   // a játékosok pályái keverve
  for (let i = 0; i < n; i++) {
    const R0 = 250 + i * (n > 6 ? 125 : 150);
    bolygok.push({ id: i, R: R0, Rc: R0, th: R() * Math.PI * 2, rot: R() * Math.PI * 2, spin: (R() < .5 ? -1 : 1) * (.08 + R() * .1), r: 40 + Math.round(R() * 12),
      own: -1, hp: 1000, max: 1000, slot: Array(SLOTS).fill(null), pajzs: 0, col: Math.floor(R() * 5) });
  }
  const P = jatekosok.map((j, k) => ({ id: k, nev: j.nev, ai: !!j.ai, diff: j.diff ?? 1, uid: j.uid || null, penz: 300, el: true, sebzes: 0, aiT: 1 + R() * 2 }));
  P.forEach((p, k) => { const b = bolygok[sor[k]]; b.own = k; b.slot[0] = { k: 'finom', hp: EP.finom.hp, cd: 0 }; });
  return { t: 0, bolygok, P, lov: [], fx: [], vege: null, mag: mag | 0, R: R };
}

export const omega = b => 46 / Math.pow(b.R, 1.5) * 4;                      // Kepler-szerű: kint lassabban kering
export function bolygoPoz(b, th = b.th) { return [Math.cos(th) * b.R, Math.sin(th) * b.R]; }
export const slotSzog = (b, i) => b.rot + i * Math.PI * 2 / SLOTS;            // a hely iránya a világban
export function slotPoz(b, i) { const [x, y] = bolygoPoz(b), a = slotSzog(b, i); return [x + Math.cos(a) * b.r, y + Math.sin(a) * b.r]; }

/* gyorsulás egy pontban (a lövés kiindulási bolygója az első pillanatokban nem vonz, hogy ne essen vissza azonnal) */
function gyors(V, x, y, kiv) {
  let ax = 0, ay = 0, d2 = x * x + y * y, d = Math.sqrt(d2); ax -= G_NAP * x / (d2 * d); ay -= G_NAP * y / (d2 * d);
  for (const b of V.bolygok) { if (b.hp <= 0 || b.id === kiv) continue; const [bx, by] = bolygoPoz(b), dx = bx - x, dy = by - y, q2 = dx * dx + dy * dy + 400, q = Math.sqrt(q2); ax += G_BOLYGO * dx / (q2 * q); ay += G_BOLYGO * dy / (q2 * q); }
  return [ax, ay];
}

/* lövés egy fegyverből. szog: a lövés iránya a világban. Visszaad: hiba szöveg vagy null. */
export function tuz(V, pid, bi, si, szog) {
  const b = V.bolygok[bi]; if (!b || b.own !== pid || b.hp <= 0 || V.vege) return 'nem a tiéd';
  const s = b.slot[si]; if (!s || !FEGYVER[s.k]) return 'itt nincs fegyver'; if (s.cd > 0) return 'töltődik';
  const D = EP[s.k], n = slotSzog(b, si); let d = Math.atan2(Math.sin(szog - n), Math.cos(szog - n)); d = Math.max(-1.4, Math.min(1.4, d)); szog = n + d;
  const [x, y] = slotPoz(b, si); s.cd = D.cd;
  if (s.k === 'lezer') { lezer(V, pid, b, x, y, szog, D); return null; }
  V.lov.push({ k: s.k, x: x + Math.cos(szog) * 4, y: y + Math.sin(szog) * 4, vx: Math.cos(szog) * D.seb, vy: Math.sin(szog) * D.seb, own: pid, src: b.id, el: 0, dmg: D.dmg || 0 });
  V.fx.push({ k: 'tuz', x, y, a: szog }); return null;
}
function lezer(V, pid, b0, x, y, a, D) {
  const ux = Math.cos(a), uy = Math.sin(a); let hossz = D.hossz, cel = null;
  { const t = -(x * ux + y * uy), px = x + ux * t, py = y + uy * t; if (t > 0 && px * px + py * py < NAP_R * NAP_R) hossz = Math.min(hossz, t); }   // a Nap elnyeli
  for (const b of V.bolygok) { if (b.hp <= 0 || b === b0) continue; const [bx, by] = bolygoPoz(b), t = (bx - x) * ux + (by - y) * uy; if (t < 0 || t > hossz) continue;
    const px = x + ux * t - bx, py = y + uy * t - by; if (px * px + py * py < b.r * b.r) { hossz = t - Math.sqrt(b.r * b.r - px * px - py * py); cel = b; } }
  V.fx.push({ k: 'lezer', x, y, x2: x + ux * hossz, y2: y + uy * hossz, own: pid });
  if (cel) talal(V, cel, x + ux * hossz, y + uy * hossz, D.dmg, pid, 'lezer');
}

/* becsapódás: a pajzs elnyeli; különben a legközelebbi építmény vagy a bolygó sérül */
function talal(V, b, x, y, dmg, pid, k) {
  if (b.pajzs > 0) { V.fx.push({ k: 'pajzs', x, y, b: b.id }); return; }
  if (k === 'gyarm') { if (b.own < 0) { b.own = pid; b.hp = Math.max(b.hp, 600); V.fx.push({ k: 'gyarm', x, y, b: b.id, own: pid }); } else V.fx.push({ k: 'robb', x, y, m: .5 }); return; }
  const [bx, by] = bolygoPoz(b), a = Math.atan2(y - by, x - bx); let best = -1, bd = .42;
  b.slot.forEach((s, i) => { if (!s) return; const d = Math.abs(Math.atan2(Math.sin(a - slotSzog(b, i)), Math.cos(a - slotSzog(b, i)))); if (d < bd) { bd = d; best = i; } });
  if (best >= 0) { const s = b.slot[best]; s.hp -= dmg; if (s.hp <= 0) { b.slot[best] = null; V.fx.push({ k: 'robb', x, y, m: 1.2 }); } b.hp -= dmg * .35; }
  else b.hp -= dmg;
  if (pid >= 0 && V.P[pid] && b.own !== pid) V.P[pid].sebzes += dmg;
  V.fx.push({ k: 'robb', x, y, m: dmg / 100 });
  if (b.hp <= 0) { b.hp = 0; b.slot.fill(null); const [px, py] = bolygoPoz(b); V.fx.push({ k: 'pusztul', x: px, y: py, r: b.r }); b.own = -2; }
}

export function epit(V, pid, bi, si, k) {
  const b = V.bolygok[bi], D = EP[k], p = V.P[pid]; if (!b || !D || b.own !== pid || b.hp <= 0 || b.slot[si] || V.vege) return 'nem lehet';
  if (p.penz < D.ar) return 'nincs elég kredit'; p.penz -= D.ar; b.slot[si] = { k, hp: D.hp, cd: FEGYVER[k] ? D.cd * .5 : 0 }; V.fx.push({ k: 'epit', b: bi, s: si }); return null;
}
export function bont(V, pid, bi, si) { const b = V.bolygok[bi]; if (!b || b.own !== pid || !b.slot[si]) return; V.P[pid].penz += Math.round(EP[b.slot[si].k].ar * .4); b.slot[si] = null; }
export function pajzsBe(V, pid) {
  let ok = false; for (const b of V.bolygok) if (b.own === pid && b.hp > 0) b.slot.forEach(s => { if (s && s.k === 'pajzs' && s.cd <= 0 && b.pajzs <= 0) { s.cd = EP.pajzs.cd; b.pajzs = EP.pajzs.ido; ok = true; } });
  return ok ? null : 'nincs kész erőtér';
}
export function hajt(V, pid, bi, ir) {
  const b = V.bolygok[bi]; if (!b || b.own !== pid) return 'nem a tiéd'; const s = b.slot.find(q => q && q.k === 'hajtomu' && q.cd <= 0); if (!s) return 'nincs kész hajtómű';
  s.cd = EP.hajtomu.cd; b.Rc = Math.max(170, Math.min(1500, b.Rc + ir * 90)); return null;
}

/* egy lépés */
export function lep(V, dt = DT) {
  if (V.vege) return; V.t += dt;
  for (const b of V.bolygok) {
    if (b.hp <= 0) continue; b.R += (b.Rc - b.R) * Math.min(1, dt * .5); b.th += omega(b) * dt; b.rot += b.spin * dt; if (b.pajzs > 0) b.pajzs -= dt;
    for (const s of b.slot) if (s && s.cd > 0) s.cd -= dt;
    if (b.own >= 0) { const p = V.P[b.own]; p.penz += dt * (4 + b.slot.reduce((a, s) => a + (s && s.k === 'finom' ? EP.finom.jov : 0), 0)); }
  }
  // lövedékek: félimplicit Euler, két alléptékkel
  for (let i = V.lov.length - 1; i >= 0; i--) {
    const L = V.lov[i]; let kesz = false;
    for (let q = 0; q < 2 && !kesz; q++) {
      const h = dt / 2, [ax, ay] = gyors(V, L.x, L.y, L.el < .35 ? L.src : -1); L.vx += ax * h; L.vy += ay * h;
      if (L.k === 'raketa') { const c = celBolygo(V, L); if (c) { const [cx, cy] = bolygoPoz(c), v = Math.hypot(L.vx, L.vy), a0 = Math.atan2(L.vy, L.vx), a1 = Math.atan2(cy - L.y, cx - L.x);
        const d = Math.max(-EP.raketa.hom * h, Math.min(EP.raketa.hom * h, Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)))), vv = Math.max(v, EP.raketa.seb * .8); L.vx = Math.cos(a0 + d) * vv; L.vy = Math.sin(a0 + d) * vv; } }
      L.x += L.vx * h; L.y += L.vy * h; L.el += h;
      if (L.x * L.x + L.y * L.y < NAP_R * NAP_R) { V.fx.push({ k: 'nap', x: L.x, y: L.y }); kesz = true; break; }
      for (const b of V.bolygok) { if (b.hp <= 0 || (b.id === L.src && L.el < .35)) continue; const [bx, by] = bolygoPoz(b), dx = L.x - bx, dy = L.y - by;
        if (dx * dx + dy * dy < (b.r + (b.pajzs > 0 ? 14 : 0)) ** 2) { talal(V, b, L.x, L.y, L.dmg, L.own, L.k); kesz = true; break; } }
    }
    if (kesz || L.el > 22 || Math.abs(L.x) > 4000 || Math.abs(L.y) > 4000) V.lov.splice(i, 1);
  }
  // kiesők, győzelem
  for (const p of V.P) if (p.el && !V.bolygok.some(b => b.own === p.id && b.hp > 0)) { p.el = false; V.fx.push({ k: 'kiesett', p: p.id }); }
  const elok = V.P.filter(p => p.el); if (elok.length <= 1 && V.P.length > 1) V.vege = { gyoz: elok.length ? elok[0].id : -1 };
}
function celBolygo(V, L) { let best = null, bd = 1e12; for (const b of V.bolygok) { if (b.hp <= 0 || b.own === L.own || b.own < 0) continue; const [x, y] = bolygoPoz(b), d = (x - L.x) ** 2 + (y - L.y) ** 2; if (d < bd) { bd = d; best = b; } } return best; }

/* pálya-előrejelzés a célzáshoz (a bolygók mozgását is követi) */
export function elore(V, bi, si, szog, mp = 1.6, lepes = 1 / 30) {
  const b = V.bolygok[bi], s = b && b.slot[si]; if (!s || !FEGYVER[s.k] || s.k === 'lezer') return [];
  const D = EP[s.k], n = slotSzog(b, si); let d = Math.atan2(Math.sin(szog - n), Math.cos(szog - n)); d = Math.max(-1.4, Math.min(1.4, d)); szog = n + d;
  const ths = V.bolygok.map(q => q.th); let [x, y] = slotPoz(b, si), vx = Math.cos(szog) * D.seb, vy = Math.sin(szog) * D.seb; const out = [[x, y]];
  for (let t = 0; t < mp; t += lepes) {
    V.bolygok.forEach(q => { q.th += omega(q) * lepes; });
    const [ax, ay] = gyors(V, x, y, t < .35 ? b.id : -1); vx += ax * lepes; vy += ay * lepes; x += vx * lepes; y += vy * lepes; out.push([x, y]);
    if (x * x + y * y < NAP_R * NAP_R || V.bolygok.some(q => q.hp > 0 && q !== b && Math.hypot(x - bolygoPoz(q)[0], y - bolygoPoz(q)[1]) < q.r)) break;
  }
  V.bolygok.forEach((q, i) => { q.th = ths[i]; });
  return out;
}

/* ===== gépi ellenfél ===== */
const AI_EP = ['finom', 'agyu', 'finom', 'pajzs', 'agyu', 'raketa', 'lezer', 'agyu', 'raketa', 'finom', 'hajtomu', 'gyarm'];
export function aiLep(V, dt) {
  for (const p of V.P) {
    if (!p.ai || !p.el || V.vege) continue; p.aiT -= dt; if (p.aiT > 0) continue; p.aiT = [2.2, 1.4, .8][p.diff] + V.R() * .8;
    const enyem = V.bolygok.filter(b => b.own === p.id && b.hp > 0);
    // építés
    for (const b of enyem) { const ures = b.slot.findIndex(s => !s); if (ures < 0) continue; const db = V.bolygok.reduce((a, q) => a + (q.own === p.id ? q.slot.filter(Boolean).length : 0), 0), k = AI_EP[db % AI_EP.length];
      if (p.penz >= EP[k].ar + (p.diff ? 0 : 60)) { epit(V, p.id, b.id, ures, k); break; } }
    // pajzs, ha lövedék közeleg
    for (const b of enyem) { const [bx, by] = bolygoPoz(b); if (V.lov.some(L => L.own !== p.id && Math.hypot(L.x - bx, L.y - by) < 160 + 60 * p.diff && (L.vx * (bx - L.x) + L.vy * (by - L.y)) > 0) && V.R() < [.35, .65, .9][p.diff]) pajzsBe(V, p.id); }
    // tüzelés: az ellenséges bolygók közül a legközelebbire célzunk, mintavételezett szögekkel
    const cel = V.bolygok.filter(b => b.hp > 0 && b.own !== p.id && b.own >= 0); if (!cel.length) continue;
    for (const b of enyem) b.slot.forEach((s, si) => {
      if (!s || !FEGYVER[s.k] || s.cd > 0) return; const [x, y] = slotPoz(b, si);
      if (s.k === 'gyarm') { const ures = V.bolygok.find(q => q.hp > 0 && q.own === -1); if (!ures) return; const sz = celzas(V, b, si, ures, p.diff); if (sz != null) tuz(V, p.id, b.id, si, sz); return; }
      const c = cel.reduce((m, q) => Math.hypot(bolygoPoz(q)[0] - x, bolygoPoz(q)[1] - y) < Math.hypot(bolygoPoz(m)[0] - x, bolygoPoz(m)[1] - y) ? q : m);
      if (s.k === 'lezer') { const [cx, cy] = bolygoPoz(c), a = Math.atan2(cy - y, cx - x), n = slotSzog(b, si); if (Math.abs(Math.atan2(Math.sin(a - n), Math.cos(a - n))) < 1.3) tuz(V, p.id, b.id, si, a + (V.R() - .5) * [.12, .05, .015][p.diff]); return; }
      const sz = celzas(V, b, si, c, p.diff); if (sz != null) tuz(V, p.id, b.id, si, sz);
    });
  }
}
function celzas(V, b, si, c, diff) {
  const n = slotSzog(b, si); let best = null, bd = 1e9; const N = [7, 11, 17][diff];
  for (let k = 0; k < N; k++) { const sz = n - 1.35 + 2.7 * k / (N - 1), ut = elore(V, b.id, si, sz, 4, 1 / 15);
    const ci = V.bolygok.indexOf(c), ths = V.bolygok.map(q => q.th); let m = 1e9;
    ut.forEach((pt, i) => { const tt = i / 15; c.th = ths[ci] + omega(c) * tt; const [cx, cy] = bolygoPoz(c); m = Math.min(m, Math.hypot(pt[0] - cx, pt[1] - cy)); }); c.th = ths[ci];
    if (m < bd) { bd = m; best = sz; } }
  if (best == null || bd > [160, 110, 70][diff]) return null;
  return best + (V.R() - .5) * [.16, .07, .025][diff];
}

/* pillanatkép a vendégeknek (és vissza) */
export function kep(V) {
  return { t: +V.t.toFixed(2), b: V.bolygok.map(b => [b.R | 0, b.Rc | 0, +b.th.toFixed(4), +b.rot.toFixed(4), b.own, Math.round(b.hp), +b.pajzs.toFixed(2), b.slot.map(s => s ? [s.k, Math.round(s.hp), +s.cd.toFixed(1)] : 0)]),
    l: V.lov.map(L => [L.k, L.x | 0, L.y | 0, L.vx | 0, L.vy | 0, L.own]), p: V.P.map(p => [Math.floor(p.penz), p.el ? 1 : 0, Math.round(p.sebzes)]), v: V.vege };
}
export function kepBe(V, k) {
  V.t = k.t; V.vege = k.v;
  k.b.forEach((a, i) => { const b = V.bolygok[i]; if (!b) return; [b.R, b.Rc, b.th, b.rot, b.own, b.hp, b.pajzs] = a; b.slot = a[7].map(s => s ? { k: s[0], hp: s[1], cd: s[2] } : null); });
  V.lov = k.l.map(a => ({ k: a[0], x: a[1], y: a[2], vx: a[3], vy: a[4], own: a[5], el: 1 }));
  k.p.forEach((a, i) => { if (V.P[i]) { V.P[i].penz = a[0]; V.P[i].el = !!a[1]; V.P[i].sebzes = a[2]; } });
}
/* a vendég két pillanatkép között: a bolygók keringenek, a lövedékek repülnek (gravitációval) */
export function vendegLep(V, dt) {
  for (const b of V.bolygok) { if (b.hp <= 0) continue; b.th += omega(b) * dt; b.rot += b.spin * dt; if (b.pajzs > 0) b.pajzs -= dt; for (const s of b.slot) if (s && s.cd > 0) s.cd -= dt; }
  for (const L of V.lov) { const [ax, ay] = gyors(V, L.x, L.y, -1); L.vx += ax * dt; L.vy += ay * dt; L.x += L.vx * dt; L.y += L.vy * dt; }
}
