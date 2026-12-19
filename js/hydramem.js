/* HGWS – a Hydra emlékezete (közös, a Firebase-ben).
   hydramem/{id} { text, kw, by, nev, src: 'auto' | 'kert', hol, msg?, k: { másikId: súly }, at, v: { uid: 1 | -1 }, uses, lastAt? }
     src 'auto': a Hydra maga döntötte el egy beszélgetés után, hogy megjegyzi · 'kert': valaki megkérte („jegyezd meg…”)
     v: a felhasználók szavazata (a válasz Like / Dislike reakciója): a válaszban felhasznált és az abból formált emlékekre megy
     msg: az az üzenet (a Hydra válasza), amelyből az emlék formálódott
   Válaszadáskor nem mind megy a modellnek: kulcsszó-egyezés (ritka szó többet ér) × a szavazatok aránya alapján a legjobb néhány. */

const STOP = new Set(('a az egy es is de hogy nem igen van volt lesz lett meg mar csak mint ha akkor mert vagy sem se ez azt ezt itt ott most '
  + 'mi mit mik ki kit kik hol hova honnan mikor miert hogyan milyen mennyi melyik nekem neked neki nekunk nektek nekik en te o mi ti ok '
  + 'engem teged ot minket titeket oket enyem tied ove vele velem veled rola rolam rolad tole tolem toled kell lehet tud tudsz tudod '
  + 'jo jol nagyon meg mar meg sok kicsit szia hello hali koszi kosz koszonom kerlek legyszi pls hydra neptun hydrat neptunt jegyezd jegyezzem kerte felejtsd '
  + 'emlekezz megjegyezni amit ami aki ahol amikor ugy igy olyan ilyen azert ezert minden semmi valami valaki barki akarki the and you').split(' '));
const ekezet = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/* kulcsszavak: ékezet nélkül, a szavak első 5 betűje (így a ragozás nagyrészt nem számít: „Kohóvárban” = „Kohóvár”) */
export function kulcsok(text) {
  const out = new Set();
  for (const w of ekezet(text).replace(/https?:\/\/\S+/g, ' ').split(/[^a-z0-9]+/)) {
    if (w.length < 3 || STOP.has(w) || /^\d{1,2}$/.test(w)) continue;
    out.add(w.slice(0, 5));
  }
  return [...out].slice(0, 60);
}
export const pontok = m => { let fel = 0, le = 0; for (const x of Object.values(m.v || {})) x > 0 ? fel++ : le++; return { fel, le }; };
/* a szavazatok súlya: szavazat nélkül 1, csupa like ~1,6, csupa dislike ~0,4; erősen leszavazott emlék nem kerül elő */
const suly = m => { const { fel, le } = pontok(m); return 0.4 + 1.2 * (fel + 1) / (fel + le + 2); };
export const kiesett = m => { const { fel, le } = pontok(m); return le - fel >= 3; };

/* ---------- emlékháló ----------
   Minden emlék egy csomópont; k: { másikId: súly 0..1 } a legerősebb kötései (legfeljebb 30).
   A háló szimmetrikus: két emlék kötése a két irány közül az erősebb. */
export function szomszedsag(mems) {
  const ids = new Set(mems.map(m => m.id)), adj = new Map(mems.map(m => [m.id, new Map()]));
  for (const m of mems) for (const [o, w] of Object.entries(m.k || {})) {
    if (!ids.has(o) || o === m.id || !(w > 0)) continue;
    const ww = Math.min(1, w);
    if ((adj.get(m.id).get(o) || 0) < ww) adj.get(m.id).set(o, ww);
    if ((adj.get(o).get(m.id) || 0) < ww) adj.get(o).set(m.id, ww);
  }
  return adj;
}
/* a kérdés egy szótöve egyezik-e az emlék valamelyikével (rövid töveknél előtagként is: „levi” = „levinek”) */
function egyezik(k, kw) {
  if (kw.has(k)) return k;
  for (const s of kw) if (Math.min(s.length, k.length) >= 4 && s.length !== k.length && (s.startsWith(k) || k.startsWith(s))) return s;
  return null;
}
/* rangsor egy szöveghez (kérdés) – ha üres a szöveg, a szavazatok szerint (vezérlőpult)
   1. közvetlen találat: kulcsszó-egyezés (a ritka szó többet ér) × a szavazatok súlya
   2. terjedő aktiváció: a felgyúlt emlékek a kötéseiken át két lépésig továbbadják az aktiváció egy részét
      (így előjön az is, ami nem tartalmazza a kérdés szavait, de szorosan kapcsolódik egy találathoz) */
export function rangsor(mems, text, o = {}) {
  const q = kulcsok(text), N = mems.length || 1, df = new Map();
  for (const m of mems) for (const k of new Set(m.kw || kulcsok(m.text))) df.set(k, (df.get(k) || 0) + 1);
  const kozv = new Map(), byId = new Map(mems.map(m => [m.id, m]));
  for (const m of mems) {
    if (!o.mind && kiesett(m)) continue;
    const kw = new Set(m.kw || kulcsok(m.text));
    let egyezes = 0, ritka = 0;
    for (const k of q) { const s = egyezik(k, kw); if (!s) continue; const d = df.get(s) || 1; egyezes += Math.log(1 + N / d); if (N < 12 || d / N < 0.3) ritka++; }
    if (q.length && !ritka) continue;
    let p = (q.length ? egyezes / Math.sqrt(Math.max(3, kw.size)) : 1) * suly(m);
    if (m.src === 'kert') p *= 1.1;
    if (m.ai === 'neptun') p *= 1.15;   // Neptun (a legerősebb modell) emlékei kicsit többet érnek
    if (o.hol && m.hol === o.hol) p *= 1.1;
    p *= 1 + Math.min(10, m.uses || 0) * 0.02;
    kozv.set(m.id, p);
  }
  const akt = new Map(kozv);
  if (q.length && kozv.size) {
    const adj = o.adj || szomszedsag(mems);
    let front = new Map(kozv);
    for (let lep = 1; lep <= 2; lep++) {
      const kov = new Map();
      for (const [id, x] of front) for (const [nb, w] of adj.get(id) || []) {
        const m = byId.get(nb); if (!m || (!o.mind && kiesett(m))) continue;
        const d = x * w * 0.55 * suly(m); if (d < 0.05) continue;
        kov.set(nb, (kov.get(nb) || 0) + d);
      }
      for (const [id, d] of kov) akt.set(id, (akt.get(id) || 0) + d);
      front = kov;
    }
  }
  const out = [...akt].map(([id, p]) => ({ ...byId.get(id), pont: p, kozvetlen: kozv.has(id) }));
  out.sort((a, b) => b.pont - a.pont || (b.atMs || 0) - (a.atMs || 0));
  return out;
}
/* Mély gondolkodás: legfeljebb 20 jelölt – a kérdéshez legjobban illők, plusz kifejezetten 2–3 alig / soha nem használt emlék
   (előbb a kérdéshez valamennyire illő ritkák, ha nincs elég, véletlenszerű ritkák) – ezeket a modell válogatja át */
export const MELY = 'hgws_hydra_mely';
export const mely = () => { try { return localStorage.getItem(MELY) === '1'; } catch (_) { return false; } };
export function melyJeloltek(mems, text, o = {}) {
  const r = rangsor(mems, text, o).filter(m => m.pont >= 0.1);
  const fo = r.slice(0, 17), bent = new Set(fo.map(m => m.id));
  const ritka = m => (m.uses || 0) <= 1 && !kiesett(m) && !bent.has(m.id);
  const alig = r.filter(ritka).slice(0, 3);
  if (alig.length < 3) {
    const tobbi = mems.filter(m => ritka(m) && !alig.some(a => a.id === m.id)).sort(() => Math.random() - 0.5);
    alig.push(...tobbi.slice(0, 3 - alig.length));
  }
  return { lista: [...fo.slice(0, 20 - alig.length), ...alig], alig: new Set(alig.map(m => m.id)) };
}
/* a válaszhoz: a legjobb néhány, egy minimális pontszám fölött */
/* kérdés az emlékekről / a kérdezőről („mire emlékszel?”, „mit tudsz rólam?”) – ilyenkor a kérdezőről szóló (vagy a legjobb) emlékek is előjönnek */
export const emlekKerdes = t => /eml[eé]k|eml[eé]kszel|eml[eé]kez|mit tudsz (?:r[oó]lam|r[oó]la|r[oó]luk|a k[oö]z[oö]ss[eé]gr[oő]l)|ismersz|tudsz r[oó]lam|mit jegyezt[eé]l/i.test(String(t || ''));
export function rola(mems, nev, n = 6) {
  const N = ekezet(nev).trim(), elso = N.split(/\s+/)[0] || '', netto = m => { const { fel, le } = pontok(m); return fel - le; };
  // a kérdező neve (vagy a keresztneve / beceneve, ha legalább 3 betű) az emlék szövegében, vagy ő mondta
  const ezt = m => { const t = ekezet(m.text); return ekezet(m.nev) === N || t.includes(N) || (elso.length >= 3 && new RegExp('\\b' + elso.replace(/[^a-z0-9]/g, '') + '\\b').test(t)); };
  const l = N.length >= 2 && N !== 'vendeg' ? mems.filter(m => !kiesett(m) && ezt(m)) : [];
  return (l.length ? l : mems.filter(m => !kiesett(m))).sort((a, b) => netto(b) - netto(a) || (b.uses || 0) - (a.uses || 0) || (b.atMs || 0) - (a.atMs || 0)).slice(0, n);
}
export function valaszhoz(mems, text, o = {}) {
  // csak töltelékszavas kérdésnél (nincs kulcsszó) nincs találat – a kulcsszó nélküli rangsor csak a vezérlőpulti listához való
  const l = kulcsok(text).length ? rangsor(mems, text, o).filter(m => m.pont >= (o.min ?? 0.35)).slice(0, o.n ?? 5) : [];
  if (!emlekKerdes(text)) return l;
  const ki = new Set(l.map(m => m.id));
  return [...l, ...rola(mems, o.nev || '', o.n ?? 5).filter(m => !ki.has(m.id))].slice(0, Math.max(o.n ?? 5, 6));
}
/* hogy az AI tudja: van közös emlékezete (akkor is, ha épp semmi nem illik a kérdéshez) */
export const tudat = n => `Van egy közös emlékezeted (a Hydra, a Harmat és Neptun közösen gyűjti; most ${n} emlék van benne).`;
/* új emlék kezdő kötései: a hasonló kulcsszavú emlékekhez gyenge, az ugyanabban a beszélgetésben felhasználtakhoz erősebb */
export function kezdoKotesek(mems, text, hasznaltIds = []) {
  const a = new Set(kulcsok(text)), k = {};
  for (const m of mems) {
    const b = new Set(m.kw || kulcsok(m.text)); let x = 0; for (const s of a) if (b.has(s)) x++;
    const j = x / Math.max(1, a.size + b.size - x); if (j >= 0.2) k[m.id] = +(0.15 + 0.5 * j).toFixed(3);
  }
  for (const id of hasznaltIds) k[id] = Math.max(k[id] || 0, 0.3);
  return Object.fromEntries(Object.entries(k).sort((x, y) => y[1] - x[1]).slice(0, 30));
}

/* ---------- tanulás (Hebb: ami együtt tüzel, összeköt) – kötegelve, 5 percenként megy fel ----------
   hasznalt(ids): a válaszban együtt felhasznált emlékek – használat +1, egymás közti kötés +0,05
   erosit(ids, d): a válasz Like / Dislike-ja – a kötések ±d
   Feltöltéskor a módosított emlék minden kötése kicsit halványul (×0,98), a nagyon gyengék (< 0,05) elszakadnak. */
const KOTEG_MS = 5 * 60e3;
const sor = { uses: new Map(), k: new Map() };
let iro = null, lista = () => [], idozito = 0;
export function beallit(ir, mems) {
  iro = ir; lista = mems;
  if (!idozito) {
    idozito = setInterval(urit, KOTEG_MS);
    addEventListener('pagehide', () => urit());
    document.addEventListener('visibilitychange', () => { if (document.hidden) urit(); });
  }
}
const kotSor = (a, b, d) => { if (a === b) return; const m = sor.k.get(a) || new Map(); m.set(b, (m.get(b) || 0) + d); sor.k.set(a, m); };
export function kot(a, b, d) { kotSor(a, b, d); kotSor(b, a, d); }
export function hasznalt(ids) {
  ids = [...new Set(ids)];
  for (const id of ids) sor.uses.set(id, (sor.uses.get(id) || 0) + 1);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) kot(ids[i], ids[j], 0.05);
}
export function erosit(ids, d) {
  ids = [...new Set(ids)];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) kot(ids[i], ids[j], d);
}
export const varakozik = () => sor.uses.size + sor.k.size;
let urul = false;
export async function urit() {
  if (urul || !iro || !varakozik()) return; urul = true;
  try {
    const mems = new Map(lista().map(m => [m.id, m])), ids = new Set([...sor.uses.keys(), ...sor.k.keys()]);
    const uses = new Map(sor.uses), kk = new Map(sor.k); sor.uses.clear(); sor.k.clear();
    for (const id of ids) {
      const m = mems.get(id); if (!m) continue;   // közben törölték
      const k = {};
      for (const [o, w] of Object.entries(m.k || {})) if (mems.has(o)) k[o] = w * 0.98;
      for (const [o, d] of kk.get(id) || []) if (mems.has(o)) k[o] = Math.max(0, Math.min(1, (k[o] || 0) + d));
      const uj = Object.fromEntries(Object.entries(k).filter(([, w]) => w >= 0.05).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([o, w]) => [o, +w.toFixed(3)]));
      try { await iro(id, { k: uj, uses: Math.min(50, uses.get(id) || 0) }); m.k = uj; }
      catch (e) { console.warn('hydramem feltöltés', id, e); }
    }
  } finally { urul = false; }
}

/* „jegyezd meg, hogy …” – a kérés szövege (vagy null)
   A kérés a mondat elején és végén is lehet: „jegyezd meg, hogy X” · „X – ezt jegyezd meg, mert fontos”.
   Ha a kérés után nincs érdemi tartalom (csak „mert fontos”, „légyszi” stb.), az előtte álló mondat az emlék. */
const KERT_RE = /(?:jegyezd\s+(?:meg|fel)|jegyezz\s+meg|[ií]rd\s+fel|ne\s+felejtsd\s+el|eml[eé]kezz\s+(?:r[aá]|arra)|tartsd\s+(?:[eé]szben|fejben))/i;
const CSUPA_NAGY = s => { const b = s.replace(/[^\p{L}]/gu, ''); return b.length > 6 && b === b.toUpperCase() && b !== b.toLowerCase(); };
export function kertEmlek(text, elozo = '') {
  let s = String(text || '').replace(/@\S+/g, ' ').replace(/\s+/g, ' ').trim();
  if (CSUPA_NAGY(s)) s = s.toLowerCase();   // CSUPA NAGYBETŰVEL írt kérés: kisbetűsen tároljuk
  const m = s.match(KERT_RE); if (!m) return null;
  let utan = s.slice(m.index + m[0].length).replace(/^[\s,:;–-]*(?:(?:nekem|kérlek|légyszi|pls)[\s,]*)*(?:hogy\s+)?/i, '');
  const kerdesNelkul = x => x.split(/(?<=[.!?])\s+/).filter(m => !/\?\s*$/.test(m)).join(' ');   // a kérdő mondatok nem részei az emléknek
  utan = kerdesNelkul(utan).replace(/^(?:mert|mivel|ugyanis)\b.*$/i, '').replace(/[!.?\s]+$/, '').trim();
  let elott = kerdesNelkul(s.slice(0, m.index)).replace(/[\s,:;–-]*(?:(?:ezt|ezt is|is|és|kérlek|légyszi|pls|hydra|szóval)[\s,:;–-]*)*$/i, '').trim();
  let t = kulcsok(utan).length >= 2 || (utan.length >= 4 && !elott) ? utan : elott;
  t = t.replace(/[!.?\s]+$/, '').trim();
  // „ezt jegyezd meg” tartalom nélkül: a felhasználó előző üzenetére vonatkozik
  if ((t.length < 4 || !kulcsok(t).length) && elozo && !KERT_RE.test(elozo)) { t = String(elozo).replace(/@\S+/g, ' ').replace(/\s+/g, ' ').trim(); if (CSUPA_NAGY(t)) t = t.toLowerCase(); t = t.replace(/[!.?\s]+$/, ''); }
  if (t.length < 4 || !kulcsok(t).length) return null;
  t = szoKorlat(t).replace(/\.$/, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/* rövidítés: csak az első mondat; ha az is hosszú, az utolsó tagmondat-határig (vessző, gondolatjel, „és”) – különben szóhatárig */
/* egy emlék legfeljebb MAX_SZO szó: a fölösleget mondathatáron (ha lehet), különben szóhatáron vágja */
export const MAX_SZO = 300;
export function szoKorlat(s, n = MAX_SZO) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  const sz = s.split(' '); if (sz.length <= n) return s;
  const cut = sz.slice(0, n).join(' '), v = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return v > cut.length * 0.6 ? cut.slice(0, v + 1) : cut.replace(/[,;:\s–-]+$/, '') + '…';
}
export function rovidit(s, max = 120) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  const m = s.match(/^.+?[.!?](?=\s|$)/); if (m && m[0].length >= 12) s = m[0];
  if (s.length <= max) return s.replace(/[,;:\s–-]+$/, '');
  const cut = s.slice(0, max), h = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf(' – '), cut.lastIndexOf(' és '), cut.lastIndexOf('; '));
  return (h >= max * 0.5 ? cut.slice(0, h) : cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : max)).replace(/[,;:\s–-]+$/, '') + '.';
}
/* a kérés csak annyi, hogy jegyezzen meg valamit (nincs benne kérdés): erre a Hydra modell nélkül, biztosan válaszol */
export const kertCsak = (text, elozo) => !!kertEmlek(text, elozo) && !/\?/.test(String(text || ''));
/* már van ilyen emlék? (a kulcsszavak nagyrészt egyeznek) */
export function vanMar(mems, text) {
  const a = new Set(kulcsok(text)); if (!a.size) return true;
  return mems.some(m => { const b = new Set(m.kw || kulcsok(m.text)); let k = 0; for (const x of a) if (b.has(x)) k++; return k / Math.max(a.size, b.size) >= 0.7; });
}
/* a mérlegelés kimenetéből a megjegyzendők listája (legfeljebb 3, soronként egy „- ” kezdetű) */
/* normalizálás: egy szóköz, nagy kezdőbetű, pont a végén; az önálló mérlegelésből jövő emlék legfeljebb ~60 szó (mondathatáron) */
export function normalizal(s, maxSzo = MAX_SZO) {
  s = szoKorlat(String(s || '').replace(/\s+/g, ' ').trim(), maxSzo);
  if (!s) return '';
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return /[.!?…”"]$/.test(s) ? s : s + '.';
}
/* minőség: ami csak a beszélgetést írja le, homályos vagy átmeneti, az nem emlék */
const GYENGE = /\b(megk[eé]rdezte|k[eé]rdezte|k[eé]rdez(ett|i)|[eé]rdekl[oő]d(ik|ött)|besz[eé]lget|k[oö]sz[oö]nt|azt [ií]rta|tudni szeretn[eé]|seg[ií]ts[eé]get k[eé]r|a besz[eé]lget[eé]s|a felhaszn[aá]l[oó] (szerint|azt)|nincs (inform[aá]ci[oó]|adat))/i;
export const minoseges = s => !!s && s.length >= 15 && !GYENGE.test(s) && kulcsok(s).length >= 2;
export function emlekMondatok(t, max = 2) {
  const s = String(t || '').trim(); if (!s || /^nincs\b/i.test(s)) return [];
  const sorok = s.split('\n').map(x => x.trim()).filter(x => /^[-*•\d]/.test(x));
  const l = (sorok.length ? sorok : [s]).map(x => emlekMondat(x)).filter(Boolean).map(x => normalizal(x, 60)).filter(minoseges);
  return [...new Set(l)].slice(0, max);
}
/* a kis modell válaszából egy emlék-mondat (vagy null) */
export function emlekMondat(t) {
  let s = String(t || '').trim().split('\n').map(x => x.trim()).filter(Boolean).join(' ');
  s = s.replace(/^[-*•\d.)\s]+/, '').replace(/^(eml[eé]k|t[eé]ny|v[aá]lasz)\s*:\s*/i, '').replace(/^["„'“]+|["”'“]+$/g, '').trim();
  if (!s || /^nincs\b/i.test(s) || /\bnincs\s+(ilyen|semmi|olyan)/i.test(s) || /\?$/.test(s)) return null;
  s = szoKorlat(s);
  return s.length < 12 ? null : s;
}

/* ---------- Firebase ---------- */
const COLL = 'hydramem';
export function figyel(FB, db, cb) {
  return FB.onSnapshot(FB.query(FB.collection(db, COLL), FB.orderBy('at', 'desc'), FB.limit(1000)),
    s => cb(s.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, atMs: x.at?.toMillis?.() || Date.now() }; })),
    e => { console.warn('hydramem', e); cb(null); });
}
const adat = (FB, d, text) => ({ text, kw: kulcsok(text), by: d.by, nev: String(d.nev || '').slice(0, 40), src: d.src === 'kert' ? 'kert' : 'auto',
  hol: String(d.hol || '').slice(0, 60), ...(d.msg ? { msg: String(d.msg).slice(0, 60) } : {}), ...(d.ai === 'neptun' ? { ai: 'neptun' } : {}), k: d.k || {}, at: FB.serverTimestamp(), v: {}, uses: 0 });
export async function ment(FB, db, d) {
  const text = szoKorlat(d.text).slice(0, 2400);
  if (text.length < 8) return null;
  const ref = await FB.addDoc(FB.collection(db, COLL), adat(FB, d, text));
  return ref.id;
}
/* vendégfiók: legfeljebb VENDEG_MAX emléket készíttethet (a számláló a hydramemv/{uid}-ben, a szabályok ellenőrzik) */
export const VENDEG_MAX = 5;
export async function vendegKeret(FB, db, uid) { try { const s = await FB.getDoc(FB.doc(db, 'hydramemv', uid)); return s.exists() ? s.data().n || 0 : 0; } catch (_) { return 0; } }
export async function mentVendeg(FB, db, d) {
  const text = szoKorlat(d.text).slice(0, 2400);
  if (text.length < 8) return null;
  const n = await vendegKeret(FB, db, d.by);
  if (n >= VENDEG_MAX) { const e = new Error('A vendégkeret betelt'); e.code = 'vendeg-tele'; throw e; }
  const b = FB.writeBatch(db), ref = FB.doc(FB.collection(db, COLL));
  b.set(FB.doc(db, 'hydramemv', d.by), { n: n + 1 });
  b.set(ref, { ...adat(FB, d, text), vendeg: true });
  await b.commit();
  return ref.id;
}
/* szavazat: 1 (like), -1 (dislike), 0 (visszavonás) */
export function szavaz(FB, db, id, uid, v) {
  return FB.updateDoc(FB.doc(db, COLL, id), new FB.FieldPath('v', uid), v ? v : FB.deleteField()).catch(e => console.warn('hydramem szavazat', e));
}
/* a kötegelt feltöltés Firebase-írója: kötések + használat */
export const fbIro = (FB, db) => (id, d) => FB.updateDoc(FB.doc(db, COLL, id), { k: d.k, ...(d.uses ? { uses: FB.increment(d.uses), lastAt: FB.serverTimestamp() } : {}) });
export const torol = (FB, db, id) => FB.deleteDoc(FB.doc(db, COLL, id));
