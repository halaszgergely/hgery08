/* HGWS Hódvölgy – szimuláció (megjelenítés nélkül, Node-ban is fut).
   Magasságos rács, rajta folyó víz: a víz a felszínek különbsége szerint folyik, a forrás az esős évszakban ad vizet,
   aszályban elapad, és párolog. A gátak megemelik a mezőt, a zsilip nyitható/zárható. A víz közelében a talaj nedves:
   ott nő a fa, a bogyó és a répa. A hódok esznek és isznak; ha elfogy, éheznek, szomjaznak, végül elpusztulnak. */

export const W = 40, H = 40, N = W * H;
export const NAP = 40;               // egy játéknap valós másodpercben (1× sebességnél)
export const LEPES = 0.1;            // a vízszimuláció lépésköze (mp)
const idx = (x, y) => y * W + x;
export const xy = i => [i % W, (i / W) | 0];
export const bent = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

/* növények: 0 nincs · 1 facsemete/fa (pg: 0..1 növés, ≥1 kifejlett) · 2 bogyóbokor (pg: termés 0..1) · 3 répa (pg 0..1) */
export const NOV = { FA: 1, BOGYO: 2, REPA: 3 };

/* épületek: m – méret (1 vagy 2), k – költség, mk – munkahely (dolgozók), lak – lakóhely, r – hatótáv */
export const EP = {
  kozpont:   { n: 'Kolóniaközpont', m: 2, k: {}, lak: 8, ikon: '🏛️', szin: '#c8923a', nemBonthato: 1, d: 'A kolónia szíve: lakóhely és alap raktár.' },
  kunyho:    { n: 'Hódkunyhó', m: 2, k: { rönk: 12 }, lak: 5, ikon: '🛖', szin: '#8a5a32', d: '5 hód lakhat benne.' },
  favago:    { n: 'Favágó', m: 1, k: { rönk: 8 }, mk: 1, r: 7, ikon: '🪓', szin: '#6a8a3a', d: 'Kivágja a kifejlett fákat a közelben.' },
  erdesz:    { n: 'Erdész', m: 1, k: { rönk: 10 }, mk: 1, r: 6, ikon: '🌱', szin: '#3a8a4a', d: 'Fákat ültet a nedves talajra.' },
  gyujto:    { n: 'Bogyógyűjtő', m: 1, k: { rönk: 8 }, mk: 1, r: 7, ikon: '🫐', szin: '#7a3a8a', d: 'Leszedi az érett bogyót.' },
  farm:      { n: 'Répafarm', m: 2, k: { rönk: 14, deszka: 4 }, mk: 2, r: 4, ikon: '🥕', szin: '#c86a2a', d: 'Répát vet és arat a nedves földön.' },
  pumpa:     { n: 'Vízszivattyú', m: 1, k: { rönk: 10 }, mk: 1, ikon: '🚰', szin: '#3a7ac8', d: 'Vizet szív a mellette lévő folyóból.' },
  tartaly:   { n: 'Víztartály', m: 1, k: { rönk: 6, deszka: 6 }, tar: { víz: 40 }, ikon: '🛢️', szin: '#2a5a9a', d: '+40 tárolt víz.' },
  raktar:    { n: 'Raktár', m: 2, k: { rönk: 16 }, tar: { rönk: 60, deszka: 60, étel: 60 }, ikon: '📦', szin: '#9a7a4a', d: '+60 rönk, deszka és étel.' },
  fureszmalom: { n: 'Fűrészmalom', m: 2, k: { rönk: 20 }, mk: 2, ikon: '🪚', szin: '#a87a4a', d: 'Rönkből deszkát vág.' },
  szorofej:  { n: 'HGWS szórófej', m: 1, k: { deszka: 6 }, r: 3, ikon: '💦', szin: '#4fb7ff', d: 'A tárolt vízből öntöz – aszályban is nedvesen tartja a földet.' },
  gat:       { n: 'Gát', m: 1, k: { rönk: 6 }, gat: 1, ikon: '', szin: '#7a6a5a', d: 'Egy szinttel megemeli a mezőt: visszatartja a vizet.' },
  magasgat:  { n: 'Magas gát', m: 1, k: { rönk: 6, deszka: 6 }, gat: 2, ikon: '', szin: '#6a5a4a', d: 'Két szinttel emeli a mezőt.' },
  zsilip:    { n: 'Zsilip', m: 1, k: { deszka: 8 }, gat: 1, nyit: 1, ikon: '', szin: '#5a6a7a', d: 'Nyitható gát: zárva tart, nyitva enged.' }
};
export const MENU = [
  ['Lakás', ['kunyho']],
  ['Élelem', ['gyujto', 'farm']],
  ['Fa', ['favago', 'erdesz', 'fureszmalom']],
  ['Víz', ['pumpa', 'tartaly', 'szorofej']],
  ['Gátak', ['gat', 'magasgat', 'zsilip']],
  ['Raktár', ['raktar']]
];
const ALAPTAR = { rönk: 40, deszka: 40, étel: 40, víz: 20 };

/* ---------- determinisztikus véletlen ---------- */
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* ---------- térkép ---------- */
export function uj(seed = (Math.random() * 2 ** 31) | 0) {
  const R = rng(seed), h = new Array(N), w = new Array(N).fill(0);
  // hullámzó terep 2–5 szinttel
  const zaj = (x, y, f, a) => Math.sin(x * f + a) * Math.cos(y * f * 1.3 + a * 1.7);
  const a1 = R() * 10, a2 = R() * 10, a3 = R() * 10;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = 3.2 + 1.3 * zaj(x, y, .16, a1) + .8 * zaj(x, y, .31, a2) + .5 * zaj(x, y, .07, a3);
    h[idx(x, y)] = Math.max(2, Math.min(6, Math.round(v)));
  }
  // folyó: felülről lefelé kanyarog, a medre 1-es szinten, a part mellette 2
  let cx = 12 + R() * 16; const folyo = [];
  for (let y = 0; y < H; y++) {
    cx += (R() - .5) * 2.2 + Math.sin(y * .25 + a1) * .6; cx = Math.max(6, Math.min(W - 7, cx));
    const sz = 1.3 + R() * .6 + (y > 14 && y < 22 ? 1.2 : 0);   // középen kiszélesedik (tavacska)
    for (let x = 0; x < W; x++) {
      const d = Math.abs(x - cx);
      if (d <= sz) { h[idx(x, y)] = 1; folyo.push(idx(x, y)); }
      else if (d <= sz + 1.5) h[idx(x, y)] = Math.min(h[idx(x, y)], 2);
      else if (d <= sz + 3.5) h[idx(x, y)] = Math.min(h[idx(x, y)], 3);
    }
  }
  const forras = folyo.filter(i => xy(i)[1] === 0), kifolyo = folyo.filter(i => xy(i)[1] === H - 1);
  for (const i of folyo) w[i] = .55;
  // kezdőhely: a folyó melletti 2-es szintű, sík 2×2-es folt a térkép közepe táján
  let kozp = null;
  for (let r = 0; r < 20 && !kozp; r++) for (let y = 12; y < 28 && !kozp; y++) for (let x = 2; x < W - 3 && !kozp; x++) {
    const t = [idx(x, y), idx(x + 1, y), idx(x, y + 1), idx(x + 1, y + 1)];
    if (t.every(i => h[i] === 2) && folyo.some(f => { const [fx, fy] = xy(f); return Math.abs(fx - x) <= 2 + r && Math.abs(fy - y) <= 2; })) kozp = [x, y];
  }
  if (!kozp) { kozp = [3, 18]; for (const i of [idx(3, 18), idx(4, 18), idx(3, 19), idx(4, 19)]) { h[i] = 2; w[i] = 0; } }
  const S = {
    v: 1, seed, nap: 0, t: 0, evszak: 'eso', hatra: 6, ciklus: 0, kovAszaly: 4,
    h, w, nedv: new Array(N).fill(0), szaraz: new Array(N).fill(0), nov: new Array(N).fill(0), pg: new Array(N).fill(0),
    ep: new Array(N).fill(-1), blds: [], kov: 1,
    forras, kifolyo,
    res: { rönk: 40, deszka: 0, étel: 30, víz: 20 },
    nep: 7, ehseg: 0, szomj: 0, szulT: 0, halT: 0, legjobb: 0, vege: 0, hirek: [], dolg: 0
  };
  nedvesites(S, 1);
  // kezdő erdő és bogyók a nedves részeken
  for (let i = 0; i < N; i++) {
    if (S.w[i] > .05 || S.nedv[i] < .5) continue;
    const r = R();
    if (r < .22) { S.nov[i] = NOV.FA; S.pg[i] = .6 + R() * .8; }
    else if (r < .28) { S.nov[i] = NOV.BOGYO; S.pg[i] = R(); }
  }
  epit(S, 'kozpont', kozp[0], kozp[1], true);
  return S;
}

/* ---------- segédek ---------- */
export const tar = (S, k) => (ALAPTAR[k] || 0) + S.blds.reduce((a, b) => a + ((EP[b.k].tar || {})[k] || 0), 0);
export const lakhely = S => S.blds.reduce((a, b) => a + (EP[b.k].lak || 0), 0);
const hozzaad = (S, k, v) => { S.res[k] = Math.max(0, Math.min(tar(S, k), S.res[k] + v)); };
export function emeles(S, i) { const b = S.ep[i] >= 0 ? S.blds.find(x => x.id === S.ep[i]) : null; if (!b) return 0; const e = EP[b.k]; return e.gat ? (e.nyit && b.nyitva ? 0 : e.gat) : 0; }
export const felszin = (S, i) => S.h[i] + emeles(S, i);
export function szomszedok(i) { const [x, y] = xy(i), o = []; if (x > 0) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (y > 0) o.push(i - W); if (y < H - 1) o.push(i + W); return o; }
export const csempek = (x, y, m) => { const o = []; for (let dy = 0; dy < m; dy++) for (let dx = 0; dx < m; dx++) o.push(idx(x + dx, y + dy)); return o; };
const korben = (S, b, r) => { const o = []; const m = EP[b.k].m, cx = b.x + (m - 1) / 2, cy = b.y + (m - 1) / 2; for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, Math.ceil(cy + r)); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, Math.ceil(cx + r)); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + .5) o.push(idx(x, y)); return o; };
const hir = (S, t, baj) => { S.hirek.push({ t, baj: !!baj }); if (S.hirek.length > 20) S.hirek.shift(); };

/* ---------- építés ---------- */
export function epithet(S, k, x, y) {
  const e = EP[k]; if (!e) return 'ismeretlen';
  if (!bent(x, y) || !bent(x + e.m - 1, y + e.m - 1)) return 'a térkép szélén nem fér el';
  const t = csempek(x, y, e.m), h0 = S.h[t[0]];
  if (t.some(i => S.ep[i] >= 0)) return 'foglalt';
  if (t.some(i => S.h[i] !== h0)) return 'nem sík a talaj';
  if (e.gat) { if (t.some(i => S.w[i] > 1.2)) return 'túl mély a víz'; }
  else if (t.some(i => S.w[i] > .08)) return 'víz alatt nem lehet';
  if (k === 'pumpa' && !t.concat(...t.map(szomszedok)).some(i => S.w[i] > .15)) return 'folyó mellé kell tenni';
  for (const [r, v] of Object.entries(e.k)) if ((S.res[r] || 0) < v) return 'nincs elég ' + r;
  return '';
}
export function epit(S, k, x, y, ingyen) {
  const e = EP[k];
  if (!ingyen) { const hiba = epithet(S, k, x, y); if (hiba) return hiba; for (const [r, v] of Object.entries(e.k)) S.res[r] -= v; }
  const b = { id: S.kov++, k, x, y, wk: 0, cd: 0, nyitva: 0, akt: 1 };
  S.blds.push(b);
  for (const i of csempek(x, y, e.m)) { S.ep[i] = b.id; S.nov[i] = 0; S.pg[i] = 0; }
  return '';
}
export function bont(S, id) {
  const b = S.blds.find(x => x.id === id); if (!b || EP[b.k].nemBonthato) return false;
  for (const i of csempek(b.x, b.y, EP[b.k].m)) S.ep[i] = -1;
  S.blds = S.blds.filter(x => x !== b);
  for (const [r, v] of Object.entries(EP[b.k].k)) hozzaad(S, r, Math.floor(v / 2));
  return true;
}
export function zsilipValt(S, id) { const b = S.blds.find(x => x.id === id); if (b && EP[b.k].nyit) b.nyitva = b.nyitva ? 0 : 1; }
export function kivag(S, i) { if (S.nov[i] === NOV.FA || S.nov[i] === NOV.BOGYO) { S.nov[i] = 0; S.pg[i] = 0; return true; } return false; }

/* ---------- víz ---------- */
export let FORRAS = 0.6;
export const setForras = v => { FORRAS = v; };
const dw = new Float64Array(N);
function vizLepes(S, dt) {
  const fos = S.evszak === 'eso' ? FORRAS : 0;              // forrás (víz/mp összesen): aszályban elapad
  for (const i of S.forras) S.w[i] += fos * dt / Math.max(1, S.forras.length);
  dw.fill(0);
  const k = Math.min(.24, 2.2 * dt);
  for (let i = 0; i < N; i++) {
    const wi = S.w[i]; if (wi <= 1e-4) continue;
    const si = felszin(S, i) + wi, sz = szomszedok(i);
    let ki = 0; const f = [0, 0, 0, 0];
    for (let n = 0; n < sz.length; n++) { const j = sz[n], d = si - (felszin(S, j) + S.w[j]); if (d > 0) { f[n] = d * k; ki += f[n]; } }
    if (ki <= 0) continue;
    const sk = ki > wi * .9 ? wi * .9 / ki : 1;
    for (let n = 0; n < sz.length; n++) if (f[n] > 0) { const v = f[n] * sk; dw[i] -= v; dw[sz[n]] += v; }
  }
  const par = (S.evszak === 'eso' ? .0006 : .0028) * dt;     // párolgás (aszályban erősebb)
  for (let i = 0; i < N; i++) { let v = S.w[i] + dw[i]; if (v > 0) v = Math.max(0, v - par); S.w[i] = v < 1e-4 ? 0 : v; }
  for (const i of S.kifolyo) S.w[i] = 0;   // a folyó elhagyja a térképet (nyitott perem)
}

/* ---------- nedvesség: a víztől legfeljebb 3 mezőre, ha a talaj nincs sokkal a víz fölött; plusz a szórófejek ---------- */
const sor = new Int32Array(N), tav = new Int8Array(N);
export function nedvesites(S, dt) {
  tav.fill(-1); let a = 0, b = 0;
  for (let i = 0; i < N; i++) if (S.w[i] > .08) { tav[i] = 0; sor[b++] = i; }
  while (a < b) {
    const i = sor[a++]; if (tav[i] >= 3) continue;
    for (const j of szomszedok(i)) if (tav[j] < 0 && S.h[j] <= S.h[i] + 1 + (tav[i] === 0 ? Math.floor(S.w[i]) : 0)) { tav[j] = tav[i] + 1; sor[b++] = j; }
  }
  const szoro = new Set();
  for (const bd of S.blds) if (bd.k === 'szorofej' && bd.akt) for (const j of korben(S, bd, EP.szorofej.r)) szoro.add(j);
  const le = dt / (NAP * 1.2);
  for (let i = 0; i < N; i++) S.nedv[i] = tav[i] >= 0 || szoro.has(i) ? 1 : Math.max(0, S.nedv[i] - le);
}

/* ---------- növények ---------- */
function novenyek(S, dt) {
  const nap = dt / NAP;
  for (let i = 0; i < N; i++) {
    const t = S.nov[i]; if (!t) continue;
    if (S.w[i] > .3) { S.nov[i] = 0; S.pg[i] = 0; continue; }       // elöntötte a víz
    if (S.nedv[i] > .3) { S.szaraz[i] = 0;
      if (t === NOV.FA) S.pg[i] = Math.min(1.6, S.pg[i] + nap / 5);
      else if (t === NOV.BOGYO) S.pg[i] = Math.min(1, S.pg[i] + nap / 3);
      else if (t === NOV.REPA) S.pg[i] = Math.min(1, S.pg[i] + nap / 3.5);
    } else if ((S.szaraz[i] += nap) > (t === NOV.FA && S.pg[i] >= 1 ? 6 : 2.5)) { S.nov[i] = 0; S.pg[i] = 0; S.szaraz[i] = 0; }   // kiszáradt
  }
}

/* ---------- munka ---------- */
function munka(S, dt) {
  const nap = dt / NAP;
  // dolgozók elosztása: a munkahelyek sorban kapnak hódot (az elárasztott épület nem dolgozik)
  let szabad = S.nep;
  for (const b of S.blds) {
    const e = EP[b.k], ar = csempek(b.x, b.y, e.m).some(i => S.w[i] > .3);
    b.akt = ar ? 0 : 1;
    if (e.mk) { b.wk = b.akt ? Math.min(e.mk, szabad) : 0; szabad -= b.wk; }
  }
  S.dolg = S.nep - szabad;
  for (const b of S.blds) {
    const e = EP[b.k];
    if (b.k === 'szorofej') { if (S.res.víz <= 0) b.akt = 0; else if (b.akt) hozzaad(S, 'víz', -2.5 * nap); continue; }
    if (!b.wk) continue;
    b.cd -= nap * b.wk;
    if (b.cd > 0) continue;
    const kor = e.r ? korben(S, b, e.r) : [];
    if (b.k === 'favago') {
      const fa = kor.find(i => S.nov[i] === NOV.FA && S.pg[i] >= 1);
      if (fa != null && S.res.rönk < tar(S, 'rönk')) { S.nov[fa] = 0; S.pg[fa] = 0; hozzaad(S, 'rönk', 6); b.cd = .45; } else b.cd = .1;
    } else if (b.k === 'erdesz') {
      const h = kor.filter(i => !S.nov[i] && S.ep[i] < 0 && S.w[i] < .05 && S.nedv[i] > .5);
      if (h.length) { const i = h[(Math.random() * h.length) | 0]; S.nov[i] = NOV.FA; S.pg[i] = 0; b.cd = .35; } else b.cd = .2;
    } else if (b.k === 'gyujto') {
      const bo = kor.find(i => S.nov[i] === NOV.BOGYO && S.pg[i] >= 1);
      if (bo != null && S.res.étel < tar(S, 'étel')) { S.pg[bo] = 0; hozzaad(S, 'étel', 3); b.cd = .2; } else b.cd = .1;
    } else if (b.k === 'farm') {
      const er = kor.find(i => S.nov[i] === NOV.REPA && S.pg[i] >= 1);
      if (er != null && S.res.étel < tar(S, 'étel')) { S.nov[er] = 0; S.pg[er] = 0; hozzaad(S, 'étel', 4); b.cd = .15; }
      else { const h = kor.filter(i => !S.nov[i] && S.ep[i] < 0 && S.w[i] < .05 && S.nedv[i] > .5); if (h.length) { const i = h[(Math.random() * h.length) | 0]; S.nov[i] = NOV.REPA; S.pg[i] = 0; b.cd = .12; } else b.cd = .2; }
    } else if (b.k === 'pumpa') {
      const t = csempek(b.x, b.y, 1); const forr = t.concat(...t.map(szomszedok)).filter(i => S.w[i] > .15).sort((p, q) => S.w[q] - S.w[p])[0];
      if (forr != null && S.res.víz < tar(S, 'víz')) { hozzaad(S, 'víz', 2); S.w[forr] = Math.max(0, S.w[forr] - .02); b.cd = .1; } else b.cd = .1;
    } else if (b.k === 'fureszmalom') {
      if (S.res.rönk >= 1 && S.res.deszka < tar(S, 'deszka')) { hozzaad(S, 'rönk', -1); hozzaad(S, 'deszka', 1); b.cd = .25; } else b.cd = .1;
    }
  }
}

/* ---------- hódok: evés, ivás, születés, halál ---------- */
function hodok(S, dt) {
  const nap = dt / NAP, kell = S.nep * nap * .8;
  if (S.res.étel >= kell) { S.res.étel -= kell; S.ehseg = Math.max(0, S.ehseg - nap * 2); } else { S.res.étel = 0; S.ehseg += nap; }
  if (S.res.víz >= kell) { S.res.víz -= kell; S.szomj = Math.max(0, S.szomj - nap * 2); } else { S.res.víz = 0; S.szomj += nap; }
  if (S.ehseg > 2.5 || S.szomj > 1.5) {
    if ((S.halT += nap) > .4 && S.nep > 0) { S.halT = 0; S.nep--; hir(S, S.szomj > 1.5 ? 'Egy hód szomjan halt.' : 'Egy hód éhen halt.', 1); }
  } else S.halT = 0;
  if (S.nep < lakhely(S) && S.res.étel > S.nep * 1.2 && S.res.víz > S.nep * 1.2 && S.ehseg === 0 && S.szomj === 0) {
    if ((S.szulT += nap) > .6) { S.szulT = 0; S.nep++; hir(S, 'Új hód született!'); }
  } else S.szulT = 0;
  if (S.nep <= 0 && !S.vege) { S.vege = 1; hir(S, 'A kolónia elpusztult.', 1); }
}

/* ---------- évszakok ---------- */
function evszakok(S) {
  S.hatra--;
  if (S.hatra > 0) return;
  if (S.evszak === 'eso') {
    S.evszak = 'aszaly'; S.hatra = S.kovAszaly;
    hir(S, `Aszály! ${S.hatra} napig nem jön víz a forrásból.`, 1);
  } else {
    S.ciklus++; S.evszak = 'eso'; S.hatra = 5 + (S.ciklus % 2);
    S.kovAszaly = Math.min(14, 3 + S.ciklus + Math.round(Math.random() * 2));
    hir(S, `Megjött az eső! A következő aszály várhatóan ${S.kovAszaly - 1}–${S.kovAszaly + 1} napos lesz.`);
  }
}

/* ---------- egy lépés (dt valós mp × sebesség) ---------- */
let nedvT = 0;
export function lep(S, dt) {
  if (S.vege) return;
  S.vizAkk = (S.vizAkk || 0) + dt;
  while (S.vizAkk >= LEPES) { S.vizAkk -= LEPES; vizLepes(S, LEPES); }
  if ((nedvT += dt) >= 1) { nedvesites(S, nedvT); nedvT = 0; }
  novenyek(S, dt); munka(S, dt); hodok(S, dt);
  S.t += dt;
  if (S.t >= NAP) { S.t -= NAP; S.nap++; evszakok(S); }
  if (S.nap > S.legjobb) S.legjobb = S.nap;
}

/* ---------- mentés: a nagy tömbök tömören ---------- */
export function ment(S) {
  const r = (a, d) => a.map(v => Math.round(v * d) / d);
  return JSON.stringify({ ...S, w: r(S.w, 1000), nedv: r(S.nedv, 100), szaraz: r(S.szaraz, 100), pg: r(S.pg, 100), hirek: [] });
}
export function betolt(str) {
  const S = typeof str === 'string' ? JSON.parse(str) : str;
  if (!S || S.v !== 1 || !Array.isArray(S.h) || S.h.length !== N) return null;
  for (const k of ['w', 'nedv', 'szaraz', 'nov', 'pg', 'ep']) if (!Array.isArray(S[k]) || S[k].length !== N) return null;
  S.hirek = S.hirek || []; S.vizAkk = 0;
  return S;
}
