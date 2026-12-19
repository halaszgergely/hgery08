/* HGWS – a Hydra emlékezete (közös, a Firebase-ben).
   hydramem/{id} { text, kw, by, nev, src: 'auto' | 'kert', hol, msg?, at, v: { uid: 1 | -1 }, uses, lastAt? }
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
  return [...out].slice(0, 24);
}
export const pontok = m => { let fel = 0, le = 0; for (const x of Object.values(m.v || {})) x > 0 ? fel++ : le++; return { fel, le }; };
/* a szavazatok súlya: szavazat nélkül 1, csupa like ~1,6, csupa dislike ~0,4; erősen leszavazott emlék nem kerül elő */
const suly = m => { const { fel, le } = pontok(m); return 0.4 + 1.2 * (fel + 1) / (fel + le + 2); };
export const kiesett = m => { const { fel, le } = pontok(m); return le - fel >= 3; };

/* rangsor egy szöveghez (kérdés) – ha üres a szöveg, a szavazatok szerint (vezérlőpult) */
export function rangsor(mems, text, o = {}) {
  const q = kulcsok(text), N = mems.length || 1, df = new Map();
  for (const m of mems) for (const k of new Set(m.kw || kulcsok(m.text))) df.set(k, (df.get(k) || 0) + 1);
  const out = [];
  for (const m of mems) {
    if (!o.mind && kiesett(m)) continue;
    const kw = new Set(m.kw || kulcsok(m.text));
    let egyezes = 0, ritka = 0;
    for (const k of q) if (kw.has(k)) { const d = df.get(k) || 1; egyezes += Math.log(1 + N / d); if (N < 12 || d / N < 0.3) ritka++; }
    if (q.length && !ritka) continue;
    let p = (q.length ? egyezes / Math.sqrt(Math.max(3, kw.size)) : 1) * suly(m);
    if (m.src === 'kert') p *= 1.1;
    if (o.hol && m.hol === o.hol) p *= 1.1;
    p *= 1 + Math.min(10, m.uses || 0) * 0.02;
    out.push({ m, p });
  }
  out.sort((a, b) => b.p - a.p || (b.m.atMs || 0) - (a.m.atMs || 0));
  return out.map(x => ({ ...x.m, pont: x.p }));
}
/* a válaszhoz: a legjobb néhány, egy minimális pontszám fölött */
export const valaszhoz = (mems, text, o = {}) => rangsor(mems, text, o).filter(m => m.pont >= (o.min ?? 0.35)).slice(0, o.n ?? 4);

/* „jegyezd meg, hogy …” – a kérés szövege (vagy null) */
const KERT_RE = /(?:jegyezd\s+meg|ne\s+felejtsd\s+el|eml[eé]kezz\s+(?:r[aá]|arra))[\s,:]*(?:hogy\s+)?([\s\S]{4,})/i;
export function kertEmlek(text) {
  const m = String(text || '').replace(/@\S+/g, ' ').match(KERT_RE); if (!m) return null;
  const t = m[1].replace(/\s+/g, ' ').trim().replace(/[!.?]+$/, '');
  return t.length >= 4 ? t.slice(0, 260) : null;
}
/* már van ilyen emlék? (a kulcsszavak nagyrészt egyeznek) */
export function vanMar(mems, text) {
  const a = new Set(kulcsok(text)); if (!a.size) return true;
  return mems.some(m => { const b = new Set(m.kw || kulcsok(m.text)); let k = 0; for (const x of a) if (b.has(x)) k++; return k / Math.max(a.size, b.size) >= 0.7; });
}
/* a kis modell válaszából egy emlék-mondat (vagy null) */
export function emlekMondat(t) {
  let s = String(t || '').trim().split('\n').map(x => x.trim()).filter(Boolean)[0] || '';
  s = s.replace(/^[-*•\d.)\s]+/, '').replace(/^(eml[eé]k|t[eé]ny|v[aá]lasz)\s*:\s*/i, '').replace(/^["„'“]+|["”'“]+$/g, '').trim();
  if (!s || /^nincs\b/i.test(s) || /\bnincs\s+(ilyen|semmi|olyan)/i.test(s) || s.length < 12 || s.length > 240 || /\?$/.test(s)) return null;
  return s;
}

/* ---------- Firebase ---------- */
const COLL = 'hydramem';
export function figyel(FB, db, cb) {
  return FB.onSnapshot(FB.query(FB.collection(db, COLL), FB.orderBy('at', 'desc'), FB.limit(1000)),
    s => cb(s.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, atMs: x.at?.toMillis?.() || Date.now() }; })),
    e => { console.warn('hydramem', e); cb(null); });
}
export async function ment(FB, db, d) {
  const text = String(d.text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (text.length < 8) return null;
  const ref = await FB.addDoc(FB.collection(db, COLL), { text, kw: kulcsok(text), by: d.by, nev: String(d.nev || '').slice(0, 40), src: d.src === 'kert' ? 'kert' : 'auto',
    hol: String(d.hol || '').slice(0, 60), ...(d.msg ? { msg: String(d.msg).slice(0, 60) } : {}), at: FB.serverTimestamp(), v: {}, uses: 0 });
  return ref.id;
}
/* szavazat: 1 (like), -1 (dislike), 0 (visszavonás) */
export function szavaz(FB, db, id, uid, v) {
  return FB.updateDoc(FB.doc(db, COLL, id), new FB.FieldPath('v', uid), v ? v : FB.deleteField()).catch(e => console.warn('hydramem szavazat', e));
}
export function hasznalt(FB, db, id) {
  return FB.updateDoc(FB.doc(db, COLL, id), { uses: FB.increment(1), lastAt: FB.serverTimestamp() }).catch(() => {});
}
export const torol = (FB, db, id) => FB.deleteDoc(FB.doc(db, COLL, id));
