/* ===================== 👥 Adatlapok =====================
   Minden emberről és karakterről, akit az emlékek említenek, egy közös, szerkeszthető lap (hydraadat): ki ő, kikhez kötődik, milyen, mi történt
   vele. Válaszkor a kérdésben szereplők teljes lapja, az emlékekben felbukkanóknak a „Kicsoda” sora kerül a modell elé – így mindenkinél
   ugyanaz a „ki kicsoda”, nem keveri össze őket.
   Menet (a közös gépek szabad idejében, magától): a neveket kód keresi ki az emlékekből (a ragozott alakokat egybe veszi), a Hydra besorolja
   őket (ember / karakter / más), majd megírja a hiányzó vagy elavult lapokat. A kézzel írt mező, név, álnév és fajta sosem íródik felül.
   A Neptun – mint a témalapoknál – csak olvassa, nem írhatja. */
import { ekezet, STOP, kulcsok, fejezetek, lapSzur, lapFesul, lapHash, kivonat, aiSzoveg, gyorsIr, suly, kerdesKulcs } from './hydramem.js?v=202612280304';
const COLL = 'hydraadat', CFG = 'hydracfg', NEVDOC = 'adatnev';
export const MEZOK = ['Kicsoda', 'Kapcsolatok', 'Jellemzők', 'Történet'];
export const FAJTA = { ember: '👤 Ember', karakter: '🎭 Karakter' };

/* ---------- nevek ---------- */
const RAG = /^(?:t|at|et|ot|nak|nek|val|vel|ban|ben|ba|be|bol|rol|tol|hoz|hez|ra|re|on|en|n|nal|nel|ert|kent|ig|i|k|ek|ok|ak|ja|je|jat|jet|janak|jenek|e|a|eket|eknek|ekkel|eknel|ektol|ekhez|ekrol)$/;
// egyértelmű ragok: ha egy név csak ragozva fordul elő („Tihanynak”), ezekből visszafejthető az alapalak
const EROS_RAG = /(?:nak|nek|val|vel|ban|ben|bol|rol|tol|hoz|hez|nal|nel)$/;
// mondatkezdő szavak, amelyek nem nevek
const KEZDO = new Set('tegnap holnap kesobb aztan vegul kozben kezdetben eleinte regen mindig sosem soha szerinte szerint minden sok nehany tobb amikor miutan mielott mivel bar habar allitolag talan valoszinuleg egyszer egykor eredetileg jelenleg jelenlegi osszesen kedvenc ezert azert igy ugy csak oket neki nekik mindenki senki valaki ketto harom negy elso masodik harmadik utolso januar februar marcius aprilis majus junius julius augusztus szeptember oktober november december hetfo kedd szerda csutortok pentek szombat vasarnap karacsony husvet kir kiraly'.split(' '));
/* w (ékezet nélkül, kisbetűvel) a b név ragozott alakja-e: varkasnak → varkas, oszkarral → oszkar, hgws-nek → hgws */
export function ragos(w, b) {
  if (w === b) return true; if (!w.startsWith(b)) return false;
  const r = w.slice(b.length).replace(/^-/, ''), vege = b.slice(-1);
  if ((r === 'a' || r === 'e') && /[aeiou]/.test(vege)) return false;   // Dani – Dánia
  return RAG.test(r) || (r.length === 3 && r[0] === vege && /^(?:al|el)$/.test(r.slice(1)));
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* szerepel-e a név (bármilyen raggal) az ékezet nélküli szövegben; a helye, vagy -1 */
export function nevHely(szoveg, kulcs) {
  if (!kulcs) return -1; const utolso = kulcs.split(' ').pop();
  for (const m of szoveg.matchAll(new RegExp('(?<![a-z0-9])' + esc(kulcs) + '(-?[a-z]*)(?![a-z0-9])', 'g'))) if (ragos(utolso + m[1], utolso)) return m.index;
  return -1;
}
export const nevKulcs = s => ekezet(s).replace(/\s+/g, ' ').trim();
/* a lehetséges nevek az emlékekből: [{ kulcs, nev, alak: [kulcsok], l: [emlékek], tag }] – tag: valódi felhasználó.
   Név az, amit nagybetűvel írnak (és kisbetűvel nem gyakoribb); a mondatkezdő szó csak akkor, ha kisbetűvel sehol nem fordul elő. */
let jelTar = { l: null, r: null };
export function nevJeloltek(mems) {
  if (jelTar.l === mems) return jelTar.r;
  const kis = new Map(), nagy = new Map(), par = new Map(), tagok = new Map(), M = [];
  for (const m of mems) if (m.nev && !m.vendeg && !/^(?:vendeg|tag)$/.test(ekezet(m.nev))) tagok.set(nevKulcs(m.nev), m.nev);
  for (const m of mems) {
    const T = []; let elozoVeg = -1, elozoNagy = false; const s = aiSzoveg(m);
    for (const x of s.matchAll(/[\p{L}\d][\p{L}\d'’-]*/gu)) {
      const w = x[0].replace(/[-'’]+$/, ''), f = ekezet(w), kezd = x.index === 0 || /[.!?:„"“”(\n]\s*$/.test(s.slice(Math.max(0, x.index - 3), x.index)), n = /^\p{Lu}/u.test(w) && f.length >= 3 && !STOP.has(f) && !KEZDO.has(f) && !/^\d/.test(f);
      if (!n) { if (!/^\p{Lu}/u.test(w)) kis.set(f, (kis.get(f) || 0) + 1); elozoNagy = false; continue; }
      const c = nagy.get(f) || nagy.set(f, { n: 0, bent: 0, alak: new Map() }).get(f); c.n++; if (!kezd) c.bent++; c.alak.set(w, (c.alak.get(w) || 0) + 1);
      T.push({ f, par: elozoNagy && s.slice(elozoVeg, x.index) === ' ' }); elozoNagy = true; elozoVeg = x.index + x[0].length;
    }
    M.push({ m, T });
  }
  // ragozott alakok → alapnév (a legrövidebb, ami előfordul)
  const alap = new Map(), G = new Map(), szepA = new Map();
  for (const f of [...nagy.keys(), ...[...tagok.keys()].filter(k => !k.includes(' ') && !nagy.has(k))].sort((a, b) => a.length - b.length)) {
    const kezdo = f.slice(0, 3); let b = null; for (const g of G.get(kezdo) || []) if (ragos(f, g)) { b = g; break; }
    if (!b && !tagok.has(f)) { const e = f.replace(EROS_RAG, '').replace(/-$/, ''); if (e !== f && e.length >= 3) { b = e; const x = [...nagy.get(f).alak][0][0]; szepA.set(e, x.slice(0, x.length - (f.length - e.length))); (G.get(kezdo) || G.set(kezdo, []).get(kezdo)).push(e); alap.set(e, e); } }
    alap.set(f, b || f); if (!b) (G.get(kezdo) || G.set(kezdo, []).get(kezdo)).push(f);
  }
  const db = new Map(); for (const [f, c] of nagy) { const b = alap.get(f), d = db.get(b) || db.set(b, { n: 0, bent: 0, kis: 0 }).get(b); d.n += c.n; d.bent += c.bent; d.kis += kis.get(f) || 0; }
  const nevE = b => { if (tagok.has(b)) return true; const d = db.get(b); return !!d && (d.bent ? d.kis <= d.n : !d.kis); };
  const szep = b => { const c = nagy.get(b); return c ? [...c.alak].sort((x, y) => y[1] - x[1])[0][0] : tagok.get(b) || szepA.get(b) || b; };
  // kétszavas nevek („Kovács Béla”): akkor egy név, ha a két szó jellemzően együtt áll
  for (const { T } of M) T.forEach((t, i) => { if (!t.par || nagyRagos(T[i - 1].f, alap)) return; const k = T[i - 1].f + ' ' + alap.get(t.f); par.set(k, (par.get(k) || 0) + 1); });
  const ket = new Map();
  for (const [k, n] of par) { const [a, b] = k.split(' '), x = db.get(a)?.n || 0, y = db.get(b)?.n || 0; if (!nevE(a) || !nevE(b)) continue;
    if (n >= 2 ? n >= .5 * Math.min(x, y) : n >= .5 * Math.max(x, y) && !tagok.has(a) && !tagok.has(b) && !/(?:[aeiou]t|ert|ra|re|ba|be)$/.test(a)) ket.set(k, n); }
  const beolvad = new Map();   // az egyszavas alak a kétszavas névhez tartozik, ha többnyire abban fordul elő
  for (const [k, n] of [...ket].sort((a, b) => b[1] - a[1])) for (const e of k.split(' ')) if (!beolvad.has(e) && !tagok.has(e) && n >= .5 * (db.get(e)?.n || 0)) beolvad.set(e, k);
  const ki = new Map(), tesz = (kulcs, m, alak) => { const x = ki.get(kulcs) || ki.set(kulcs, { kulcs, nev: kulcs.split(' ').map(szep).join(' '), alak: new Set([kulcs]), l: new Set(), tag: tagok.has(kulcs) }).get(kulcs); x.l.add(m); if (alak) x.alak.add(alak); };
  for (const { m, T } of M) for (let i = 0; i < T.length; i++) {
    const kov = T[i + 1], k = kov?.par ? T[i].f + ' ' + alap.get(kov.f) : ''; if (k && ket.has(k)) { tesz(k, m); i++; continue; }
    const b = alap.get(T[i].f); if (!nevE(b)) continue; if (beolvad.has(b)) tesz(beolvad.get(b), m, b); else tesz(b, m);
  }
  const r = [...ki.values()].map(x => ({ ...x, alak: [...x.alak], l: [...x.l] })).sort((a, b) => b.l.length - a.l.length || (a.kulcs < b.kulcs ? -1 : 1));
  jelTar = { l: mems, r }; return r;
}
const nagyRagos = (f, alap) => alap.get(f) !== f;   // „Zerónak Levi…” nem egy név
/* példamondat a besoroláshoz */
export function nevPelda(j) {
  for (const m of j.l) for (const s of aiSzoveg(m).split(/(?<=[.!?])\s+/)) if (j.alak.some(a => nevHely(ekezet(s), a) >= 0)) return s.length > 160 ? s.slice(0, 158) + '…' : s;
  return '';
}

/* ---------- lapok ---------- */
export const kulcsai = l => [...new Set([l.nev, ...(l.nevek || [])].map(nevKulcs).filter(k => k.length >= 2))];
export const lapNevhez = (lapok, kulcsok_) => lapok.find(l => kulcsai(l).some(k => kulcsok_.includes(k)));
/* a laphoz tartozó emlékek: a neve(i)nek megfelelő jelöltek emlékei + a kézzel megadott, névként fel nem ismert álnevek szövegkeresése */
export function emlekei(l, mems) {
  const J = nevJeloltek(mems), ki = new Set();
  for (const k of kulcsai(l)) { const j = J.filter(x => x.alak.includes(k)); if (j.length) j.forEach(x => x.l.forEach(m => ki.add(m))); else for (const m of mems) if (nevHely(ekezet(aiSzoveg(m)), k) >= 0) ki.add(m); }
  return mems.filter(m => ki.has(m));
}
export const allapot = (l, eml) => !l ? 'nincs' : l.hash === lapHash(eml) || (!l.hash && !eml.length) ? 'friss' : 'elavult';
/* besorolás: 'e' ember, 'k' karakter, 'x' nem személy (a gép szerint), 'd' a moderátor szerint nem kell lap.
   'm': az első, hibásan olvasó változat „más”-a – ezeket újra besorolja */
const CIM = /^\s*(?:-?[a-záéíóöőúüű]{0,3}\s)?(?:kiraly|kiralyno|csaszar|csaszarno|herceg|hercegno|vezer|hadvezer|kapitany|admiralis|tabornok|grof|baro|lovag|kancellar|mester|uralkodo)(?![a-z])/;
/* egyértelmű személy: a neve után cím áll („Oszkár király”) – ezt a modell sem minősítheti másnak */
export const cimes = j => j.l.some(m => { const s = ekezet(aiSzoveg(m)); return j.alak.some(a => { const i = nevHely(s, a); return i >= 0 && CIM.test(s.slice(i + a.length)); }); });
/* a nagyon sok emlékből legfeljebb ennyi szöveg kerül egy lapra: a legfontosabbak (népszerűség, használat), eredeti sorrendben */
export const LAP_KAR = 14000;
export function valogat(eml) {
  const h = m => aiSzoveg(m).length; if (eml.reduce((s, m) => s + h(m), 0) <= LAP_KAR) return eml;
  let n = 0; const be = new Set(); for (const m of [...eml].sort((a, b) => suly(b) - suly(a) || (b.uses || 0) - (a.uses || 0) || (a.id < b.id ? -1 : 1))) if (n + h(m) <= LAP_KAR) { be.add(m); n += h(m); }
  return eml.filter(m => be.has(m));
}
/* a teendők: { besorol: jelöltek, ir: [{ l, j, nev, fajta, eml }] } · nevek: { kulcs: 'e' | 'k' | 'm' } (a közös besorolás) */
export const FRISS_MS = 30 * 60e3;   // egy lap legfeljebb félóránként íródik újra (a sokat emlegetetteknél minden új emlék elavulást jelent)
export function teendo(mems, lapok, nevek) {
  const J = nevJeloltek(mems), besorol = [], ir = [];
  for (const j of J) {
    if (lapNevhez(lapok, j.alak)) continue; let f = nevek[j.kulcs]; if (!f || f === 'm') f = j.tag ? 'e' : cimes(j) ? 'k' : '';
    if (!f) besorol.push(j); else if (f !== 'x' && f !== 'd') ir.push({ l: null, j, nev: j.nev, fajta: f === 'k' ? 'karakter' : 'ember', eml: j.l, uj: true });
  }
  for (const l of lapok) { const eml = emlekei(l, mems); if (!eml.length || allapot(l, eml) === 'friss' || Date.now() - (l.atMs || 0) < FRISS_MS && l.hash) continue; ir.push({ l, nev: l.nev, fajta: l.fajta || 'ember', eml }); }
  // előbb a hiányzó lapok, a karakterek elöl; a kevés szövegűek hamar megvannak, ezért azok előbb
  const hossz = x => Math.min(LAP_KAR, x.eml.reduce((s, m) => s + m.text.length, 0)) / 2800 | 0;
  ir.sort((a, b) => !!b.uj - !!a.uj || (b.fajta === 'karakter') - (a.fajta === 'karakter') || hossz(a) - hossz(b) || b.eml.length - a.eml.length);
  return { besorol, ir, kihagyva: J.filter(j => nevek[j.kulcs] === 'x' && !lapNevhez(lapok, j.alak)) };
}
/* a modell szövegéből a lap mezői: csak a forrással igazolható mondatok, egységes címekkel; elérhetőség sosem kerül rá */
const URES = /\b(?:nincs(?:enek)? (?:adat|informacio|emlek|emlitve)|nem (?:ismert|derul ki|szerepel|tudni|all rendelkezesre)|ismeretlen\.?$)/;
const mezoNev = c => { const e = ekezet(c); return /kapcsol|rokon|csalad|barat|viszony/.test(e) ? 'Kapcsolatok' : /tort|esem|hatter|elet|sors|idorend/.test(e) ? 'Történet' : /kicsod|attekint|bemutat|osszefog|leiras/.test(e) ? 'Kicsoda' : 'Jellemzők'; };
export function mezokbol(raw, forras) {
  const o = new Map(); for (const r of lapSzur(fejezetek(raw), forras)) {
    const t = r.text.split(/(?<=[.!?])\s+/).filter(s => !URES.test(ekezet(s)) && !/\S+@\S+\.\S+|\+?\d[\d /-]{8,}\d/.test(s)).join(' ').trim(); if (!t) continue;
    const c = mezoNev(r.cim); o.set(c, o.has(c) ? o.get(c) + ' ' + t : t);
  }
  if (!o.has('Kicsoda')) { const e = ['Jellemzők', 'Történet', 'Kapcsolatok'].find(c => o.has(c)); if (!e) return []; const s = o.get(e).split(/(?<=[.!?])\s+/); o.set('Kicsoda', s.shift()); if (s.length) o.set(e, s.join(' ')); else o.delete(e); }
  const k = o.get('Kicsoda').split(/(?<=[.!?])\s+/); let rov = k.shift(); while (k.length && rov.length + k[0].length < 300) rov += ' ' + k.shift();   // a „Kicsoda” rövid marad
  o.set('Kicsoda', rov); if (k.length) o.set('Jellemzők', k.join(' ') + (o.has('Jellemzők') ? ' ' + o.get('Jellemzők') : ''));
  return MEZOK.filter(c => o.has(c)).map(c => ({ cim: c, text: o.get(c) }));
}
export const rendez = R => [...R].sort((a, b) => { const i = r => { const x = MEZOK.findIndex(m => nevKulcs(m) === nevKulcs(r.cim)); return x < 0 ? 9 : x; }; return i(a) - i(b); });
export const fesul = (regi, uj) => rendez(lapFesul(regi, uj));
export const lapId = kulcs => kulcs.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'nev-' + Date.now().toString(36);
export function adat(d) {
  const nev = String(d.nev || '?').replace(/\s+/g, ' ').trim().slice(0, 80), nevek = [...new Set((d.nevek || []).map(s => String(s).replace(/\s+/g, ' ').trim().slice(0, 80)).filter(s => s && nevKulcs(s) !== nevKulcs(nev)))].slice(0, 20);
  return { nev, nevek, fajta: d.fajta === 'karakter' ? 'karakter' : 'ember', reszek: (d.reszek || []).filter(r => r.text).slice(0, 40).map(r => ({ cim: String(r.cim || '').slice(0, 120), text: String(r.text).slice(0, 12000), ...(r.kezi ? { kezi: true } : {}) })),
    forras: (d.forras || []).slice(0, 1000), hash: String(d.hash || ''), kw: kulcsok([nev, ...nevek].join(' ')) };
}

/* ---------- a válaszhoz ---------- */
/* a kérdésben szereplők teljes lapja + az emlékekben felbukkanók „Kicsoda” sora, legfeljebb keret karakter. Vissza: { blokk, nevek, kozvetlen } */
export function blokk(lapok, kerdes, used = [], keret = 2500) {
  const q = ekezet(kerdes), hely = (t, l) => Math.min(...kulcsai(l).map(k => { const i = nevHely(t, k); return i < 0 ? 1e9 : i; }));
  const fo = lapok.map(l => ({ l, i: hely(q, l) })).filter(x => x.i < 1e9).sort((a, b) => a.i - b.i).map(x => x.l).slice(0, 6);
  const em = used.slice(0, 12).map(m => ekezet(aiSzoveg(m))), mell = lapok.filter(l => !fo.includes(l)).map(l => ({ l, n: em.filter(t => hely(t, l) < 1e9).length })).filter(x => x.n).sort((a, b) => b.n - a.n || (a.l.nev < b.l.nev ? -1 : 1)).map(x => x.l).slice(0, 8);
  if (!fo.length && !mell.length) return { blokk: '', nevek: [], kozvetlen: 0 };
  const fej = l => `${l.nev} (${l.fajta === 'karakter' ? 'karakter' : 'ember'}${l.nevek?.length ? '; más néven: ' + l.nevek.join(', ') : ''})`, ki = l => (l.reszek || []).find(r => nevKulcs(r.cim) === 'kicsoda') || l.reszek?.[0];
  const Q = kulcsok(kerdes); let s = '', maradt = keret - 130, db = 0; const nevek = [];
  fo.forEach((l, i) => {
    const jut = Math.floor(maradt / (fo.length - i)); let t = `\n■ ${fej(l)}`; const R = l.reszek || [];
    if (jut < 80) return;
    R.forEach((r, j) => { const h = jut - t.length - r.cim.length - 4; if (h < 60) return; const x = r.text.length <= h ? r.text : kivonat(r.text, Q, Math.max(60, Math.floor(h / (j < R.length - 1 ? 1.5 : 1)))); if (x) t += `\n${r.cim}: ${x}`; });
    s += t; maradt -= t.length; nevek.push(l.nev); db++;
  });
  for (const l of mell) { const r = ki(l); if (!r) continue; const t = `\n■ ${fej(l)}: ${r.text.length > 220 ? r.text.slice(0, 218) + '…' : r.text}`; if (t.length > maradt) break; s += t; maradt -= t.length; nevek.push(l.nev); }
  return { blokk: s ? '\nAdatlapok – ki kicsoda (közös, hiteles nyilvántartás: a szereplőket mindig ez alapján azonosítsd, ne keverd össze őket):' + s + '\n' : '', nevek, kozvetlen: db };
}

/* ---------- Firebase ---------- */
const be = d => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, atMs: x.at?.toMillis?.() || 0 }; };
export const figyel = (FB, db, cb) => FB.onSnapshot(FB.collection(db, COLL), s => cb(s.docs.map(be)), e => { console.warn('hydraadat', e); cb([], e?.code || 'hiba'); });
export const nevekFigyel = (FB, db, cb) => FB.onSnapshot(FB.doc(db, CFG, NEVDOC), s => cb(s.exists() ? s.data().n || {} : {}), e => { console.warn('adatnev', e); cb({}); });
export const nevekIr = (FB, db, n) => gyorsIr(FB.setDoc(FB.doc(db, CFG, NEVDOC), { n }, { merge: true }));
export async function ment(FB, db, id, d, uid, ai) { await gyorsIr(FB.setDoc(FB.doc(db, COLL, id), { ...adat(d), by: uid, at: FB.serverTimestamp(), ai: ai || 'kezi' })); return id; }
export const torol = (FB, db, id) => gyorsIr(FB.deleteDoc(FB.doc(db, COLL, id)));
/* csak az érintett lapok töltődnek le: a kérdés szavai + az előkerült emlékek nagybetűs szavai alapján; 2 percig gyorsítótárazva */
export function kereses(kerdes, used = []) {
  const k = new Set(kerdesKulcs(kerdes).slice(0, 18));
  for (const m of used.slice(0, 12)) for (const w of aiSzoveg(m).match(/\p{Lu}[\p{L}\d-]{2,}/gu) || []) { if (k.size >= 30) break; for (const x of kulcsok(w)) k.add(x); }
  return [...k].slice(0, 30);
}
const gyors = new Map();
export async function kerdeshez(FB, db, kerdes, used = []) {
  const k = kereses(kerdes, used); if (!k.length) return []; const id = k.slice().sort().join(','), g = gyors.get(id); if (g && Date.now() - g.t < 120e3) return g.l;
  try { const l = (await FB.getDocs(FB.query(FB.collection(db, COLL), FB.where('kw', 'array-contains-any', k)))).docs.map(be); gyors.set(id, { t: Date.now(), l }); return l; }
  catch (e) { console.warn('hydraadat', e); return []; }
}
