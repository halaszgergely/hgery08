/* HGWS LICIT – játéklogika: pakli, árverés, döntő, bot. Nem függ a megjelenítéstől és a hálózattól (Node-ban is fut: tools/licitteszt.mjs).
   Két játékos (0 és 1) azonos kasszával licitál 14 tételre: 6 hely × 2 lap + 2 különlegesség. Az árverés nyílt, felváltva emelnek;
   aki passzol, elveszti a tételt. A végén helyenként párbajoznak a lapok a nap kisorsolt tulajdonságában, a hetedik párbaj a megmaradt kassza. */
export const KASSZA = 1000, LEPES = 5, IDO = 15000;
export const HELYEK = [['szivattyu', 'Szivattyú', '⚙️'], ['fej', 'Locsolófej', '💦'], ['tomlo', 'Tömlő', '🪢'], ['tartaly', 'Tartály', '🛢️'], ['jarmu', 'Jármű', '🚚'], ['szerelo', 'Szerelő', '👷']];
export const STATOK = [['ny', 'Nyomás', '💪'], ['ht', 'Hatótáv', '🎯'], ['ta', 'Tartósság', '🛡️']];
export const RITKA = [['kozonseges', 'Közönséges', 20], ['ritka', 'Ritka', 35], ['epikus', 'Epikus', 50], ['legendas', 'Legendás', 70]];
// név, Nyomás, Hatótáv, Tartósság, jel, szöveg
const LAPOK = {
  szivattyu: [['Sajó-Turbó 3000', 96, 72, 70, '🌀', 'Felszívja a fél folyót, mire észbe kapsz.'], ['Öreg Vasszív', 78, 55, 97, '🫀', 'Hatvan éve jár, és még a garancia sem járt le.'], ['Csendes Béla', 62, 60, 80, '🤫', 'Nem hallani. Néha azt sem, hogy megy-e.'], ['Villám Vili', 88, 84, 48, '⚡', 'Gyors, erős, és a biztosítékot is viszi.'],
    ['Kerti Kiscsikó', 50, 58, 66, '🐴', 'Pont elég egy paradicsomágyásra.'], ['Átemelő Atya', 84, 90, 82, '🏭', 'A telep büszkesége, áldás minden cseppre.'], ['Rozsdás Rezső', 58, 44, 52, '🔩', 'Minden indítás egy kis kaland.']],
  fej: [['Arany Locsolófej', 92, 96, 90, '👑', 'A legenda. Aki egyszer látta, nem locsol mással.'], ['Billenő Bandi', 64, 88, 62, '🎚️', 'Jobbra, balra, jobbra, balra. Megnyugtató.'], ['Esőztető Extra', 80, 74, 76, '🌧️', 'Zápor gombnyomásra.'], ['Ködkirály', 46, 68, 84, '🌫️', 'Finom pára, masszív szerkezet.'],
    ['Szivárvány-szóró', 70, 82, 58, '🌈', 'Napsütésben a szomszéd is megáll nézni.'], ['Vízipisztoly Pro', 86, 60, 44, '🔫', 'Erős sugár, rövid élet.'], ['Csepegő Csabi', 40, 52, 70, '💧', 'Lassan locsol, de el nem romlik.']],
  tomlo: [['Végtelen Slag', 70, 98, 74, '♾️', 'Senki sem látta még a végét.'], ['Csomós Karcsi', 52, 60, 56, '🪢', 'Minden kanyarban megakad egy kicsit.'], ['Páncéltömlő', 76, 66, 96, '🦾', 'Ezen a kamion is átmehet.'], ['Feltekerős Ferrari', 82, 86, 60, '🏎️', 'Piros, gyors, és magától visszacsévél.'],
    ['Szivárgó Szilvi', 44, 70, 42, '🚿', 'Útközben is locsol. Mindenhol.'], ['Tűzoltó-tömlő', 94, 78, 80, '🚒', 'Ettől a muskátli is hátrahőköl.'], ['Zöld Klasszikus', 60, 64, 72, '🐍', 'A nagypapa is ilyet használt.']],
  tartaly: [['Kék Hordó', 54, 50, 78, '🛢️', 'Kétszáz liter becsület.'], ['Mini Víztorony', 90, 80, 86, '🗼', 'Magasról jön, messzire megy.'], ['IBC Király', 72, 62, 92, '🧊', 'Ezer liter egy rácsos trónuson.'], ['Lajtos Kocsi', 68, 88, 64, '🐎', 'Ahová a ló elmegy, oda víz is jut.'],
    ['Horganyzott Vödör', 42, 46, 60, '🪣', 'Kicsi, de a tiéd.'], ['Nyomástartó Nándi', 96, 58, 68, '🎈', 'Ne állj mögé, amikor nyit.'], ['Esővízgyűjtő', 58, 72, 82, '☔', 'Ingyen tölt, ha esik.']],
  jarmu: [['Babetta Vízifutár', 48, 78, 54, '🛵', 'Egy ballon hátul, szél a hajban.'], ['IFA Lajt', 84, 70, 94, '🚛', 'Lassú, hangos, megállíthatatlan.'], ['Trabant Tartályos', 60, 66, 58, '🚗', 'Kétütemű locsolás.'], ['Ka-26 Permetező', 78, 98, 62, '🚁', 'Felülről minden kert kicsi.'],
    ['HGWS Szervizbusz', 72, 82, 80, '🚐', 'Kék-fehér megbízhatóság.'], ['Traktor Tóni', 90, 56, 88, '🚜', 'Nyomatéka van, sietni nem szokott.'], ['Teherbicikli', 38, 60, 70, '🚲', 'Környezetbarát vádli-hajtás.']],
  szerelo: [['Feri, a csőkirály', 90, 74, 84, '🧔', 'Nincs az a cső, amit meg ne hajlítana.'], ['Anna, a diszpécser', 70, 96, 78, '👩‍💼', 'Mindenki ott van, ahol lennie kell. Időben.'], ['Szilárd (kölcsönben)', 86, 64, 52, '🕶️', 'Erős, de holnap már másnak dolgozik.'], ['Zero, a gyakornok', 56, 70, 60, '🧑‍🎓', 'Lelkes. Néha túlságosan.'],
    ['Józsi bácsi', 62, 54, 98, '👴', 'Negyven éve nem hiányzott egy napot sem.'], ['Gergely, a főnök', 94, 88, 92, '🦸', 'Halász Gergely személyesen. Kell ennél több?'], ['A szomszéd Pisti', 44, 58, 50, '🙋', 'Ráér, és van slagja.']] };
const KULON = [{ id: 'aranyeso', nev: 'Aranyeső', jel: '🌟', kulon: 'aranyeso', szoveg: 'A döntőben minden lapod +10-et kap.', ritka: 2 }, { id: 'razzia', nev: 'Vízügyi Razzia', jel: '🚨', kulon: 'razzia', szoveg: 'Az ellenfél legerősebb lapját a döntő előtt lefoglalják.', ritka: 3 }];

export function rng(seed) { let s = seed | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const kever = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const ritkasag = k => { const s = k.ny + k.ht + k.ta; return s >= 250 ? 3 : s >= 215 ? 2 : s >= 180 ? 1 : 0; };

/* új játék: a pakli és a nap tulajdonságai a magból jönnek (a gazda és a vendég ugyanazt látja) */
export function ujJatek(seed, nevek = ['Te', 'Bot'], bot = [null, null]) {
  const r = rng(seed), tetelek = [], mai = {};
  for (const [h] of HELYEK) { mai[h] = STATOK[Math.floor(r() * 3)][0]; for (const l of kever(LAPOK[h].map((x, i) => i), r).slice(0, 2)) { const [nev, ny, ht, ta, jel, szoveg] = LAPOK[h][l], k = { id: h + l, hely: h, nev, ny, ht, ta, jel, szoveg }; k.ritka = ritkasag(k); tetelek.push(k); } }
  kever(tetelek, r); for (const k of KULON) tetelek.splice(3 + Math.floor(r() * (tetelek.length - 4)), 0, { ...k });
  for (const k of tetelek) k.min = RITKA[k.ritka][2];
  const S = { seed, tetelek, mai, i: 0, fazis: 'licit', kezdo: Math.floor(r() * 2), j: nevek.map((nev, i) => ({ nev, penz: KASSZA, csapat: {}, kulon: [], bot: bot[i] })), naplo: [], veg: null, v: 0 };
  tetel(S); return S;
}
function tetel(S) { const k = S.tetelek[S.i]; S.akt = { ar: k.min, vezet: -1, soron: (S.kezdo + S.i) % 2, passz: [false, false], lepesek: 0 }; S.fazis = 'licit'; S.v++; }
export const lap = S => S.tetelek[S.i];
/* a legkisebb érvényes licit a soron lévőnek (vagy 0, ha nem tud licitálni) */
export function minLicit(S, i) { const a = S.akt; if (S.fazis !== 'licit' || a.soron !== i) return 0; const m = a.vezet < 0 ? a.ar : a.ar + LEPES; return m <= S.j[i].penz ? m : 0; }
/* lépés: { t: 'licit', v } vagy { t: 'passz' }. Igazat ad, ha érvényes volt. */
export function lep(S, i, l) {
  const a = S.akt; if (S.fazis !== 'licit' || a.soron !== i) return false;
  if (l.t === 'licit') { const v = Math.floor(+l.v), m = minLicit(S, i); if (!m || !(v >= m) || v > S.j[i].penz) return false; a.ar = v; a.vezet = i; a.soron = 1 - i; a.lepesek++; S.v++; return true; }
  if (l.t !== 'passz') return false;
  if (a.vezet < 0) { a.passz[i] = true; if (a.passz[1 - i]) elkel(S, -1); else { a.soron = 1 - i; S.v++; } }
  else elkel(S, a.vezet);
  return true;
}
function elkel(S, ki) {
  const k = lap(S), a = S.akt; S.fazis = 'elkelt'; a.nyert = ki; S.v++;
  if (ki >= 0) { const J = S.j[ki]; J.penz -= a.ar;
    if (k.kulon) J.kulon.push(k.kulon);
    else { const regi = J.csapat[k.hely], st = S.mai[k.hely]; if (!regi || k[st] > regi[st]) J.csapat[k.hely] = k; } }
  S.naplo.push({ id: k.id, ki, ar: ki >= 0 ? a.ar : 0 });
}
/* a kalapács után: következő tétel vagy döntő */
export function tovabb(S) { if (S.fazis !== 'elkelt') return; if (S.i + 1 < S.tetelek.length) { S.i++; tetel(S); } else { S.fazis = 'donto'; S.veg = donto(S); S.v++; } }

/* döntő: helyenként a nap tulajdonsága dönt; az Aranyeső +10, a Razzia lefoglalja az ellenfél legerősebb lapját; a 7. párbaj a kassza */
export function donto(S) {
  const ert = (i, h) => { const k = S.j[i].csapat[h]; return k ? k[S.mai[h]] + (S.j[i].kulon.includes('aranyeso') ? 10 : 0) : 0; }, lefoglalt = [null, null];
  for (const i of [0, 1]) if (S.j[1 - i].kulon.includes('razzia')) { let b = null; for (const [h] of HELYEK) if (S.j[i].csapat[h] && (!b || ert(i, h) > ert(i, b))) b = h; lefoglalt[i] = b; }
  const kor = HELYEK.map(([h]) => { const e = [0, 1].map(i => lefoglalt[i] === h ? 0 : ert(i, h)); return { h, st: S.mai[h], e, lef: [0, 1].map(i => lefoglalt[i] === h), gy: e[0] > e[1] ? 0 : e[1] > e[0] ? 1 : -1 }; });
  kor.push({ h: 'kassza', e: [S.j[0].penz, S.j[1].penz], lef: [false, false], gy: S.j[0].penz > S.j[1].penz ? 0 : S.j[1].penz > S.j[0].penz ? 1 : -1 });
  const pont = [0, 1].map(i => kor.filter(k => k.gy === i).length), ossz = [0, 1].map(i => kor.slice(0, 6).reduce((s, k) => s + k.e[i], 0));
  const gy = pont[0] !== pont[1] ? (pont[0] > pont[1] ? 0 : 1) : ossz[0] !== ossz[1] ? (ossz[0] > ossz[1] ? 0 : 1) : -1;
  return { kor, pont, ossz, gy };
}
export function pontszam(S, i, szorzo = 1) { const V = S.veg; if (!V || V.gy !== i) return 0; return Math.round((1000 + 150 * (V.pont[i] - V.pont[1 - i]) + S.j[i].penz / 2 + V.ossz[i]) * szorzo); }

/* ---------------------------------------------------------------- bot
   Kezdő: egyszerű ökölszabály (erős lap kell, a kassza a hátralévő tételekre oszlik).
   Profi és mester: kiszámolja a tétel egyensúlyi árát (lásd lent), és addig licitál; a profi ezt ±10%-kal elméri. */
const SLOT = Object.fromEntries(HELYEK.map(([h], x) => [h, x]));
function konnyu(S) { return { p: [S.j[0].penz, S.j[1].penz], c: S.j.map(J => HELYEK.map(([h]) => J.csapat[h] ? J.csapat[h][S.mai[h]] : 0)), a: S.j.map(J => J.kulon.includes('aranyeso') ? 1 : 0), z: S.j.map(J => J.kulon.includes('razzia') ? 1 : 0),
  t: S.tetelek.map(k => ({ s: k.kulon ? -1 : SLOT[k.hely], v: k.kulon ? 0 : k[S.mai[k.hely]], k: k.kulon === 'aranyeso' ? 1 : k.kulon === 'razzia' ? 2 : 0, min: k.min })) }; }
function kap(L, i, t, ar) { L.p[i] -= ar; if (t.k === 1) L.a[i] = 1; else if (t.k === 2) L.z[i] = 1; else if (t.v > L.c[i][t.s]) L.c[i][t.s] = t.v; }
function okol(L, i, x, r) { const t = L.t[x], hatra = L.t.length - 1 - x; let e = t.k ? (t.k === 2 ? 1 : .8) : L.c[i][t.s] >= t.v ? .1 : .35 + t.v / 160; return Math.min(L.p[i], e * L.p[i] / (1 + hatra * .3) * (.8 + r() * .4)); }
/* Küszöbelmélet (licitjátékok): minden álláshoz tartozik egy r arány – a 0. játékos akkor nyer, ha a pénze több, mint r-szerese az ellenfélének.
   Ha a tételt ő viszi (rW) vagy az ellenfél (rL), abból az állás küszöbe: r = rL·(1+rW)/(1+rL). A pénz nem része az állásnak, ezért az egész fa bejárható. */
function vegK(L) {
  const e = [0, 1].map(i => L.c[i].map(v => v ? v + L.a[i] * 10 : 0)); for (const i of [0, 1]) if (L.z[1 - i]) { let b = 0; for (let h = 1; h < 6; h++) if (e[i][h] > e[i][b]) b = h; e[i][b] = 0; }
  let D = 0, o = 0; for (let h = 0; h < 6; h++) { D += e[0][h] > e[1][h] ? 1 : e[1][h] > e[0][h] ? -1 : 0; o += e[0][h] - e[1][h]; }
  const r = D >= 2 ? 0 : D === 1 ? (o > 0 ? 0 : 1) : D === 0 ? 1 : D === -1 ? (o > 0 ? 1 : 1e9) : 1e9;
  return r;
}
function kuszob(L, x) {
  for (; x < L.t.length; x++) { const t = L.t[x]; if (t.k || t.v > L.c[0][t.s] || t.v > L.c[1][t.s]) break; } if (x >= L.t.length) return vegK(L);
  const t = L.t[x], W = masol(L), V = masol(L); kap(W, 0, t, 0); kap(V, 1, t, 0); const rW = kuszob(W, x + 1), rL = kuszob(V, x + 1);
  return rW >= rL ? rL : rL * (1 + rW) / (1 + rL);
}
const masol = L => ({ p: L.p, c: [[...L.c[0]], [...L.c[1]]], a: [...L.a], z: [...L.z], t: L.t });
const EMLEK = new Map();
/* a tétel „egyensúlyi ára”: ennyiért mindegy, hogy én veszem meg vagy az ellenfél */
export function botErtek(S, i) {
  const J = S.j[i], szint = J.bot ?? 1, L = konnyu(S), x = S.i, t = L.t[x];
  if (szint === 0) return okol(L, i, x, rng(S.seed * 31 + x * 7 + i));
  const kulcs = S.seed + ':' + x; let R = EMLEK.get(kulcs);
  if (!R) { const W = masol(L), V = masol(L); kap(W, 0, t, 0); kap(V, 1, t, 0); R = [kuszob(W, x + 1), kuszob(V, x + 1)]; if (EMLEK.size > 60) EMLEK.clear(); EMLEK.set(kulcs, R); }
  const a = J.penz, b = S.j[1 - i].penz, ro = R[1] <= 0 || R[0] >= R[1] ? 1 : R[0] / R[1], ar = ((a + b) - Math.sqrt((a - b) ** 2 + 4 * a * b * ro)) / 2;
  const zaj = 1 + (rng(S.seed * 31 + x * 7 + i)() - .5) * (szint === 2 ? .04 : .2);
  return Math.max(0, Math.min(a, (ar + (ar > 1 ? 10 : 0)) * zaj));   // +10: kiélezett állásban a lap többet ér, mint a pénz (a licitlépcső és a kikiáltási árak miatt)
}
export function botLep(S, i) {
  const m = minLicit(S, i); if (!m) return { t: 'passz' }; const a = S.akt, e = botErtek(S, i); if (m > e) return { t: 'passz' };
  // messze a határától nagyobbat ugrik (gyorsabb, élőbb árverés), a közelében már lépésenként emel
  const r = rng(S.seed * 17 + S.i * 13 + a.lepesek * 5 + i), tav = e - m, ugras = tav > 25 && r() < .8 ? tav * (.15 + r() * .45) : 0;
  const v = Math.max(m, Math.min(S.j[i].penz, Math.floor((m + ugras) / LEPES) * LEPES)); return { t: 'licit', v };
}
