/* HGWS – a Hydra emlékezete (közös, a Firebase-ben).
   hydramem/{id} { text, kw, by, nev, src: 'auto' | 'kert', hol, msg?, k: { másikId: súly }, at, v: { uid: 1 | -1 }, uses, lastAt? }
     src 'auto': a Hydra maga döntötte el egy beszélgetés után, hogy megjegyzi · 'kert': valaki megkérte („jegyezd meg…”)
     v: a felhasználók szavazata (a válasz Like / Dislike reakciója): a válaszban felhasznált és az abból formált emlékekre megy
     msg: az az üzenet (a Hydra válasza), amelyből az emlék formálódott
   Válaszadáskor nem mind megy a modellnek: kulcsszó-egyezés (ritka szó többet ér) × a szavazatok aránya alapján a legjobb néhány. */

export const STOP = new Set(('a az egy es is de hogy nem igen van volt lesz lett meg mar csak mint ha akkor mert vagy sem se ez azt ezt itt ott most '
  + 'mi mit mik ki kit kik hol hova honnan mikor miert hogyan milyen mennyi melyik nekem neked neki nekunk nektek nekik en te o mi ti ok '
  + 'engem teged ot minket titeket oket enyem tied ove vele velem veled rola rolam rolad tole tolem toled kell lehet tud tudsz tudod '
  + 'jo jol nagyon meg mar meg sok kicsit szia hello hali koszi kosz koszonom kerlek legyszi pls hydra neptun hydrat neptunt jegyezd jegyezzem kerte felejtsd '
  + 'emlekezz megjegyezni amit ami aki ahol amikor ugy igy olyan ilyen azert ezert minden semmi valami valaki barki akarki the and you').split(' '));
export const ekezet = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/* kulcsszavak: ékezet nélkül, a szavak első 5 betűje (így a ragozás nagyrészt nem számít: „Kohóvárban” = „Kohóvár”) */
export function kulcsok(text) { return kulcsokMind(text).slice(0, 60); }   // tárolt / kérdésbeli kulcsszavak: legfeljebb 60
export function kulcsokMind(text) {
  const out = new Set();
  for (const w of ekezet(text).replace(/https?:\/\/\S+/g, ' ').split(/[^a-z0-9]+/)) {
    if (w.length < 3 || STOP.has(w) || /^\d{1,2}$/.test(w)) continue;
    out.add(w.slice(0, 5));
  }
  return [...out];
}
/* a KÉRDÉS keresőszavai: a kérést kifejező és a viszonyító szavak („mondj egy random számot 1 és 10 között”) nem keresnek emléket –
   a „között” önmagában száz emlékben benne van. Az emlékek tárolt kulcsszavait ez nem érinti. */
const URES_SZO = new Set(('mondj mondjal mondd mondjad mondjatok mondanal mondani irj irjal ird irjad irnal adj adjal adnal kerek kernek kerem szeretnek szeretnem akarok akarom '
  + 'random veletlen veletlenszeru veletlenszeruen szam szamot szamok szamokat betu betut kozott kozt kozotti kozotted koze kozul altal utan elott alatt felett mellett szerint miatt ellen nelkul helyett kozben ota '
  + 'valamit valamilyen valamelyik egyet ket ketto kettot harom harmat negy tiz szaz egyszer egyik masik masikat megint ujra most ma holnap tegnap gyorsan roviden '
  + 'segits segitsel segitesz segiteni segitseg tudnal tudnad lehetne kene kellene kerdes kerdest kerdesem valasz valaszt valaszolj valaszolni gondolsz gondolod szerinted hallo helo hey szevasz udv reggelt estet napot ejszakat igen nem oke okes rendben haha '
  + 'legyen legyel csinalj csinald probald mutasd inkabb akar szoval tehat vicces').split(' '));
export const kerdesKulcs = text => kulcsok(ekezet(text).split(/[^a-z0-9]+/).filter(w => !URES_SZO.has(w)).join(' '));
/* egyszerű kérés, amihez biztosan nem kell az emlékezet: véletlen szám, kockadobás, számolás, köszönés, fordítás, vicc, idő */
const EGYSZERU = [
  /\b(?:random|veletlen\w*)\s+(?:\w+\s+)?(?:szam|betu|szin|datum|ora)\w*\b|\b(?:szam|betu)\w*\s+\d+\s*(?:es|-|–)\s*\d+\s+koz/,
  /\b(?:dobj|dobjal|gurits|porgess)\b.*\b(?:kocka|kockaval|kockat|erme|ermet|ermevel|penzt?)\b|\bfej vagy iras\b|\b\d*[dk]\d{1,3}\b.*\bdob/,
  /^(?:mennyi|szamold ki|szamitsd ki|mennyi az?|)\s*[\d\s+*x×/:,.()^%=-]*\d\s*[+*x×/:^%-]\s*\d[\d\s+*x×/:,.()^%=-]*\??$/,
  /^(?:forditsd|forditsad|fordits)\s+(?:le|at)\b/, /^(?:\w+\s+)?(?:mondj|meselj|irj|tudsz)(?:\s+\w+){0,2}\s+vicc(?:et|eket)?\s*[.!?]*$/, /\b(?:hany ora van|mennyi az ido|milyen nap van|hanyadika van)\b/,
];
export function kell(text) {
  const s = ekezet(String(text || '').replace(/@\S+/g, ' ')).replace(/\s+/g, ' ').trim();
  if (emlekKerdes(text) || osszefoglaloE(text)) return true;
  if (EGYSZERU.some(r => r.test(s))) return false;
  return kerdesKulcs(s).length > 0;
}
/* nagy (sok emlékes) feldolgozás előtt érdemes-e megkérdezni a modellt, tényleg kellenek-e: ha senki nem kért részletes választ, és név sincs a kérdésben */
export const bizonytalan = (text, temaNevek = []) => { const Q = new Set(kerdesKulcs(text)); return !temaNevek.some(n => kulcsok(n).some(k => Q.has(k))) && !BOV_RE.test(String(text || '')) && !emlekKerdes(text) && !osszefoglaloE(text) && !/(?<=[\p{L}\d,]\s)\p{Lu}\p{L}{2,}/u.test(String(text || '').replace(/@\S+/g, ' ').trim()); };
/* egy emlék összes kulcsszava: a tárolt lista 60-nál megáll, a hosszú emlékek végét a szövegből pótoljuk */
const teljesKw = new WeakMap();
const emKw = m => { if (m.kw?.length && m.kw.length < 60) return m.kw; let x = teljesKw.get(m); if (!x || x.t !== m.text) teljesKw.set(m, x = { t: m.text, l: [...new Set([...(m.kw || []), ...kulcsokMind(m.text)])] }); return x.l; };
/* a valódi szavazatok; a pontok() a moderátor kézi népszerűségét (np) adja vissza, ha van – a rangsor és a Háló ezzel számol */
export const NP_MAX = 20;
export const npVan = m => Number.isInteger(m.np);
export const pontok = m => npVan(m) ? { fel: Math.max(0, m.np), le: Math.max(0, -m.np) } : szavazatok(m);
export const szavazatok = m => { let fel = 0, le = 0; for (const x of Object.values(m.v || {})) x > 0 ? fel++ : le++; return { fel, le }; };
/* a szavazatok súlya: szavazat nélkül 1, csupa like ~1,6, csupa dislike ~0,4; erősen leszavazott emlék nem kerül elő */
export const suly = m => { const { fel, le } = pontok(m); return 0.4 + 1.2 * (fel + 1) / (fel + le + 2); };
/* népszerűtlen (−3 vagy kevesebb): hátrébb sorolódik (suly) és halványabb, de nem tűnik el – ha a kérdéshez illik, a Hydra használja */
export const kiesett = m => { const { fel, le } = pontok(m); return le - fel >= 3; };

/* ---------- emlékháló ----------
   Minden emlék egy csomópont; k: { másikId: súly 0..1 } a legerősebb kötései (legfeljebb kotMax(...)).
   A háló szimmetrikus: két emlék kötése a két irány közül az erősebb. */
/* dinamikus kötéskeret – az emlékek számával nő (gyökösen, hogy a háló ne sűrűsödjön be és a letöltés se nőjön túl):
     alap = 60 · √(emlékszám / 250), 60 és 400 között  →  250 emlék: 60 · 500: 85 · 1000: 120 · 2000: 170 · 5000: 268 · 11 000+: 400
   csomópontok (hubok) többet kapnak: ha betelt a kerete és a leggyengébb kötése is erős (≥ 0,25) → ×1,5; ha sokat használják (≥ 20) → ×1,25
   felső határ KOT_FELSO = 600 (a firestore.rules is ennyit enged) */
export const KOT_MAX = 60, KOT_FELSO = 600;
export function kotAlap(n) { return Math.max(KOT_MAX, Math.min(400, Math.round(KOT_MAX * Math.sqrt(Math.max(0, n) / 250)))); }
export function kotMax(n, m) {
  let x = kotAlap(n); if (!m) return x;
  const w = Object.values(m.k || {});
  if (w.length >= x && Math.min(...w) >= 0.25) x *= 1.5;
  if ((m.uses || 0) >= 20) x *= 1.25;
  return Math.min(KOT_FELSO, Math.round(x));
}
/* ---------- kézi háló-szövés (moderátorok) ----------
   kk: { másik emlék id: erősség } a két emlék közül a kisebb azonosítójún; 0 = szétválasztva. A tanult kötéseket (k) nem írja át, csak
   felülírja: a tanulás nem erősíti, nem gyengíti és nem hozza vissza; „Auto”-ra állítva újra a tanult érték él.
   Beolvasáskor kerül a k-ba (mindkét irányban), a tanult érték a kAuto-ban marad; kez: { másik id: kézi erősség } */
export function keziKotesek(l) {
  const ids = new Set(l.map(m => m.id)), K = new Map(), tesz = (a, b, w) => { (K.get(a) || K.set(a, {}).get(a))[b] = w; };
  for (const m of l) for (const [o, w] of Object.entries(m.kk || {})) if (ids.has(o) && o !== m.id && typeof w === 'number') { const x = Math.max(0, Math.min(1, w)); tesz(m.id, o, x); tesz(o, m.id, x); }
  return l.map(m => { const z = K.get(m.id); if (!z) return m.kez ? { ...m, k: m.kAuto || {}, kAuto: undefined, kez: undefined } : m; const auto = m.kAuto || m.k || {}, k = { ...auto }; for (const [o, w] of Object.entries(z)) if (w > 0) k[o] = w; else delete k[o]; return { ...m, k, kAuto: auto, kez: z }; });
}
/* a két emlék közül melyiken tároljuk: [hol, másik] */
export const kotHely = (a, b) => a < b ? [a, b] : [b, a];
const keziJel = (FB, me) => ['keziBy', me.uid, 'keziNev', String(me.name || '').slice(0, 40), 'keziAt', FB.serverTimestamp()];
export function kotesIr(FB, db, a, b, w, me) {   // w: 0,1–1 erősség · 0 szétválasztás · null: vissza a tanultra
  const [h, m] = kotHely(a, b); return gyorsIr(FB.updateDoc(FB.doc(db, COLL, h), new FB.FieldPath('kk', m), w == null ? FB.deleteField() : +w.toFixed(2), ...keziJel(FB, me)));
}
export function nepIr(FB, db, id, v, me) { return gyorsIr(FB.updateDoc(FB.doc(db, COLL, id), 'np', v == null ? FB.deleteField() : Math.max(-NP_MAX, Math.min(NP_MAX, Math.round(v))), ...keziJel(FB, me))); }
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
  const q = o.mind ? kulcsok(text) : kerdesKulcs(text), N = mems.length || 1, df = new Map();
  for (const m of mems) for (const k of new Set(emKw(m))) df.set(k, (df.get(k) || 0) + 1);
  const kozv = new Map(), byId = new Map(mems.map(m => [m.id, m]));
  // ha csak gyakori szóra van találat (pl. egy név, ami az emlékek harmadában szerepel), akkor azokat is beengedjük
  for (let laza = 0; laza < 2 && !kozv.size; laza++) for (const m of mems) {
    const kw = new Set(emKw(m));
    let egyezes = 0, ritka = 0;
    for (const k of q) { const s = egyezik(k, kw); if (!s) continue; const d = df.get(s) || 1; egyezes += Math.log(1 + N / d); if (N < 12 || d / N < 0.3) ritka++; }
    if (q.length && !ritka && !(laza && egyezes)) continue;
    let p = (q.length ? egyezes / Math.sqrt(Math.max(3, Math.min(60, kw.size))) : 1) * suly(m);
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
        const m = byId.get(nb); if (!m) continue;
        const d = x * w * 0.55 * suly(m); if (d < 0.05) continue;
        kov.set(nb, (kov.get(nb) || 0) + d);
      }
      for (const [id, d] of kov) akt.set(id, (akt.get(id) || 0) + d);
      front = kov;
    }
  }
  const out = [...akt].map(([id, p]) => ({ ...byId.get(id), pont: p, kozvetlen: kozv.has(id) }));
  out.sort((a, b) => b.pont - a.pont || (b.atMs || 0) - (a.atMs || 0) || (a.id < b.id ? -1 : 1));   // holtversenynél is mindenkinél ugyanaz a sorrend
  return out;
}
/* Mély gondolkodás: legfeljebb 20 jelölt – a kérdéshez legjobban illők, plusz kifejezetten 2–3 alig / soha nem használt emlék
   (előbb a kérdéshez valamennyire illő ritkák, ha nincs elég, véletlenszerű ritkák) – ezeket a modell válogatja át */
export const MELY = 'hgws_hydra_mely';
export const mely = () => { try { return localStorage.getItem(MELY) === '1'; } catch (_) { return false; } };
/* paraméterek (kézzel állítható): hány emléket nézzen át (5–50, alap 20), és legalább hányat használjon fel (0–10, alap 0) */
const szam = (k, d, a, f) => { try { const v = parseInt(localStorage.getItem(k), 10); return Number.isFinite(v) ? Math.max(a, Math.min(f, v)) : d; } catch (_) { return d; } };
export const MELY_N = 'hgws_hydra_mely_n', MELY_MIN = 'hgws_hydra_mely_min';
// kezi: a felhasználó maga állította be az „Átnéz” számot – ilyenkor pontosan ennyit néz át (nincs automatikus emelés sok emléknél)
export const melyBeall = () => { let kezi = false; try { kezi = localStorage.getItem(MELY_N) != null; } catch (_) {} return { atnez: szam(MELY_N, 20, 5, 200), min: szam(MELY_MIN, 0, 0, 10), kezi }; };
export function melyBeallit(k, v) { try { localStorage.setItem(k, String(v)); } catch (_) {} }
// egyszerű, determinisztikus hasítás (FNV-1a) – a „véletlen” választások mindenkinél ugyanúgy történjenek
const hasit = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export function melyJeloltek(mems, text, o = {}) {
  const N = o.atnez || 20, aligN = Math.min(5, Math.max(2, Math.round(N * 0.12)));
  const r = rangsor(mems, text, o).filter(m => m.pont >= 0.1);
  const fo = r.slice(0, N - aligN), bent = new Set(fo.map(m => m.id));
  const ritka = m => (m.uses || 0) <= 1 && !bent.has(m.id);
  const alig = r.filter(ritka).slice(0, aligN);
  if (alig.length < aligN) {
    // nem sorsolás: a kérdésből és az emlék azonosítójából számolt „keverés” – ugyanarra a kérdésre mindenkinél ugyanazok
    const tobbi = mems.filter(m => ritka(m) && !alig.some(a => a.id === m.id)).sort((a, b) => hasit(text + a.id) - hasit(text + b.id));
    alig.push(...tobbi.slice(0, aligN - alig.length));
  }
  // ha kevés illik a kérdéshez, a maradék helyet a legjobb (nem ritka) emlékek töltik ki – így tényleg N-et néz át
  const lista = [...fo, ...alig], benne = new Set(lista.map(m => m.id)), netto = m => { const { fel, le } = pontok(m); return fel - le; };
  if (lista.length < N) lista.push(...mems.filter(m => !benne.has(m.id)).sort((a, b) => netto(b) - netto(a) || (b.uses || 0) - (a.uses || 0)).slice(0, N - lista.length));
  return { lista: lista.slice(0, N), alig: new Set(alig.map(m => m.id)) };
}
/* a kiválasztottak legalább min darabra kiegészítve (a jelöltek sorrendjében), legfeljebb max */
export function melyVegleg(J, v, o = {}) {
  const max = Math.max(o.max || 6, o.min || 0), l = (v || []).map(i => J.lista[i]).filter(Boolean);
  for (const m of J.lista) { if (l.length >= (o.min || 0)) break; if (!l.includes(m)) l.push(m); }
  return l.slice(0, max);
}
/* a válaszhoz: a legjobb néhány, egy minimális pontszám fölött */
/* kérdés az emlékekről / a kérdezőről („mire emlékszel?”, „mit tudsz rólam?”) – ilyenkor a kérdezőről szóló (vagy a legjobb) emlékek is előjönnek */
export const emlekKerdes = t => /eml[eé]k|eml[eé]kszel|eml[eé]kez|mit tudsz (?:r[oó]lam|r[oó]la|r[oó]luk|a k[oö]z[oö]ss[eé]gr[oő]l)|ismersz|tudsz r[oó]lam|mit jegyezt[eé]l/i.test(String(t || ''));
export function rola(mems, nev, n = 6) {
  const N = ekezet(nev).trim(), elso = N.split(/\s+/)[0] || '', netto = m => { const { fel, le } = pontok(m); return fel - le; };
  // a kérdező neve (vagy a keresztneve / beceneve, ha legalább 3 betű) az emlék szövegében, vagy ő mondta
  const ezt = m => { const t = ekezet(m.text); return ekezet(m.nev) === N || t.includes(N) || (elso.length >= 3 && new RegExp('\\b' + elso.replace(/[^a-z0-9]/g, '') + '\\b').test(t)); };
  const l = N.length >= 2 && N !== 'vendeg' ? mems.filter(ezt) : [];
  return (l.length ? l : [...mems]).sort((a, b) => netto(b) - netto(a) || (b.uses || 0) - (a.uses || 0) || (b.atMs || 0) - (a.atMs || 0)).slice(0, n);
}
/* kell-e sok emlék? ha a kérdés részletes leírást kér (o.hosszu), az emlékekről / a kérdezőről szól, vagy sok erős találat van.
   Ilyenkor a bővített keret (o.max, alap 40) – a sok emléket a válaszadó kötegekben dolgozza fel (Csepp.emlekFeldolgoz) */
export const BOV_RE = /mindent|minden(?:r[oő]l|t)|[oö]sszes|r[eé]szletes|b[oő]vebb|mes[eé]lj|mit tudsz|foglald [oö]ssze|[oö]sszefoglal|ki (?:az|ez|volt)|mi(?:t|ről) tud|le[ií]r/i;
export function sokKell(mems, text, o = {}) {
  if (!kell(text) || (!kerdesKulcs(text).length && !emlekKerdes(text))) return false;
  if (o.hosszu || BOV_RE.test(String(text || '')) || emlekKerdes(text)) return true;
  const r = rangsor(mems, text, o).filter(m => m.pont >= (o.min ?? 0.35));
  return r.length > (o.n ?? 5) && r.filter(m => m.pont >= r[0].pont * 0.5).length > (o.n ?? 5);
}
export function valaszhoz(mems, text, o = {}) {
  // csak töltelékszavas kérdésnél (nincs kulcsszó) nincs találat – a kulcsszó nélküli rangsor csak a vezérlőpulti listához való
  // bővítve (o.bov): minden elég erős találat (a legjobb negyede fölött), legfeljebb o.max
  const r0 = kell(text) && kerdesKulcs(text).length ? rangsor(mems, text, o) : [];
  // a népszerűtlen, de közvetlenül ide illő emléket csak hátrébb sorolja, nem ejti ki a küszöbbel
  const eleg = (m, k) => m.pont >= k || (m.kozvetlen && kiesett(m) && m.pont / suly(m) >= k);
  const l = o.bov ? r0.filter(m => eleg(m, Math.max(0.25, (r0[0]?.pont || 0) * 0.25))).slice(0, o.max ?? 40) : r0.filter(m => eleg(m, o.min ?? 0.35)).slice(0, o.n ?? 5);
  if (o.bov && emlekKerdes(text)) { const ki = new Set(l.map(m => m.id)); return [...l, ...rola(mems, o.nev || '', o.max ?? 40).filter(m => !ki.has(m.id))].slice(0, o.max ?? 40); }
  if (!emlekKerdes(text)) return l;
  const ki = new Set(l.map(m => m.id));
  return [...l, ...rola(mems, o.nev || '', o.n ?? 5).filter(m => !ki.has(m.id))].slice(0, Math.max(o.n ?? 5, 6));
}
/* hogy az AI tudja: van közös emlékezete (akkor is, ha épp semmi nem illik a kérdéshez) */
export const tudat = n => `Van egy közös emlékezeted (a Hydra, a Harmat és Neptun közösen gyűjti; most ${n} emlék van benne).`;
/* új emlék kezdő kötései: a hasonló kulcsszavú emlékekhez gyenge, az ugyanabban a beszélgetésben felhasználtakhoz erősebb */
export function kezdoKotesek(mems, text, hasznaltIds = []) {
  text = tisztaSzoveg(text);   // ugyanattól a felhasználótól jött emlékek ne kötődjenek össze pusztán a nevük miatt
  const a = new Set(kulcsok(text)), k = {};
  for (const m of mems) {
    const b = new Set(m.kw || kulcsok(m.text)); let x = 0; for (const s of a) if (b.has(s)) x++;
    const j = x / Math.max(1, a.size + b.size - x); if (j >= 0.25) k[m.id] = +(0.15 + 0.5 * j).toFixed(3);
  }
  for (const id of hasznaltIds) k[id] = Math.max(k[id] || 0, 0.3);
  return Object.fromEntries(Object.entries(k).sort((x, y) => y[1] - x[1]).slice(0, kotMax(mems.length)));
}

/* ---------- tanulás (Hebb: ami együtt tüzel, összeköt) – kötegelve, 5 percenként megy fel ----------
   hasznalt(ids): a válaszban együtt felhasznált emlékek – használat +1, egymás közti kötés +0,05
   erosit(ids, d): a válasz Like / Dislike-ja – a kötések ±d
   Feltöltéskor a módosított emlék minden kötése kicsit halványul (×0,98), a nagyon gyengék (< 0,05) elszakadnak. */
const KOTEG_MS = 10 * 60e3;
/* írás-takarékosság (a Firebase napi írási kerete véges): egy válaszból csak a 8 legfontosabb emlék tanul (használat + kötések),
   és egy feltöltésben legfeljebb 40 emlék íródik (a többi tanulás elmarad – a háló ettől csak lassabban tanul) */
const TANUL_MAX = 8, IRAS_MAX = 40;
/* szálkötési szabály (szigorított): egy kötés csak 0,1-től marad meg; a most erősített, még gyengébb kötés egy feltöltésnyi
   türelmi időt kap – ha addig nem erősödik meg újra (újabb közös használat / Like), a következő feltöltéskor elszakad.
   Új emléknél csak a legalább 25%-ban közös kulcsszavú emlékekhez jön kezdő kötés. */
export const KOT_MIN = 0.1;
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
  ids = [...new Set(ids)].slice(0, TANUL_MAX);
  for (const id of ids) sor.uses.set(id, (sor.uses.get(id) || 0) + 1);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) kot(ids[i], ids[j], 0.05);
}
export function erosit(ids, d) {
  ids = [...new Set(ids)].slice(0, TANUL_MAX);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) kot(ids[i], ids[j], d);
}
export const varakozik = () => sor.uses.size + sor.k.size;
let urul = false;
export async function urit() {
  if (urul || !iro || !varakozik()) return; urul = true;
  try {
    const mems = new Map(lista().map(m => [m.id, m])), ids = new Set([...[...sor.uses.keys(), ...sor.k.keys()].filter(id => mems.has(id))].sort((a, b) => (sor.uses.get(b) || 0) - (sor.uses.get(a) || 0)).slice(0, IRAS_MAX));
    const uses = new Map(sor.uses), kk = new Map(sor.k); sor.uses.clear(); sor.k.clear();
    for (const id of ids) {
      const m = mems.get(id); if (!m) continue;   // közben törölték
      const k = {};
      for (const [o, w] of Object.entries(m.kAuto || m.k || {})) if (mems.has(o)) k[o] = w * 0.98;   // a kézi kötések nem számítanak bele a tanulásba
      for (const [o, d] of kk.get(id) || []) if (mems.has(o)) k[o] = Math.max(0, Math.min(1, (k[o] || 0) + d));
      const friss = kk.get(id) || new Map();
      const uj = Object.fromEntries(Object.entries(k).filter(([o, w]) => w >= KOT_MIN || (friss.get(o) > 0 && w >= 0.05)).sort((a, b) => b[1] - a[1]).slice(0, kotMax(mems.size, m)).map(([o, w]) => [o, +w.toFixed(3)]));
      try { await iro(id, { k: uj, uses: Math.min(50, uses.get(id) || 0) }); if (m.kAuto) m.kAuto = uj; else m.k = uj; }
      catch (e) { console.warn('hydramem feltöltés', id, e); }
    }
  } finally { urul = false; }
}

/* ---------- átláthatóság: témák (az Emlékek ablak listájához) ----------
   Összetartozó emlékek: erős kötés (≥ 0,35) vagy sok közös kulcsszó (≥ 0,35) – ezek egy témába kerülnek.
   A téma neve a csoport leggyakoribb (lehetőleg nagybetűs, tulajdonnév-szerű) szava. */
const egyezes = (a, b) => { const x = new Set(a.kw || kulcsok(a.text)), y = new Set(b.kw || kulcsok(b.text)); let k = 0; for (const s of x) if (y.has(s)) k++; return k / Math.max(1, x.size + y.size - k); };
/* bontás: mennyire bontsa több, kisebb témára (Összevont / Közepes / Részletes) – a böngésző megjegyzi */
export const BONTAS = 'hgws_hydra_bontas';
// gamma: felbontás · cap: ennél nagyobb csoportot még egyszer bont · min: ennél kisebb csoport beolvad · K: legfeljebb ennyi téma · alany: az azonos alanyú csoportok egy blokkba
// minden témában legalább 5 emlék (HALMAZ_MIN); ami ennél kisebb, a hozzá legjobban kötődő témába olvad
export const HALMAZ_MIN = 5;
const BONTASOK = { osszevont: { gamma: 1, cap: 999, min: HALMAZ_MIN, K: 12, alany: true, ab: 0.45 }, kozepes: { gamma: 1.4, cap: 30, min: HALMAZ_MIN, K: 30, alany: false, ab: 0.3 }, reszletes: { gamma: 2, cap: 14, min: HALMAZ_MIN, K: 60, alany: false, ab: 0.1 } };
export const bontas = () => { try { return BONTASOK[localStorage.getItem(BONTAS)] ? localStorage.getItem(BONTAS) : 'kozepes'; } catch (_) { return 'kozepes'; } };
/* közösségkeresés (Louvain helyi lépései, γ felbontással): az emlékek oda kerülnek, ahová erősebben kötődnek, mint átlagosan –
   nem láncol össze mindent egy nagy halmazzá. A túl nagyra nőtt csoportot nagyobb γ-val még egyszer szétbontja. */
function kozossegek(ids, el, gamma) {
  const k = new Map(ids.map(i => [i, 0])); let m2 = 0;
  for (const i of ids) for (const [, w] of el.get(i) || []) { k.set(i, k.get(i) + w); m2 += w; }
  const c = new Map(ids.map(i => [i, i])), tot = new Map(ids.map(i => [i, k.get(i)]));
  if (!m2) return c;
  for (let kor = 0; kor < 25; kor++) {
    let mozdult = false;
    for (const i of ids) {
      const ki = k.get(i), sajat = c.get(i), be = new Map();
      for (const [j, w] of el.get(i) || []) { const cj = c.get(j); if (cj !== undefined) be.set(cj, (be.get(cj) || 0) + w); }
      tot.set(sajat, tot.get(sajat) - ki);
      let best = sajat, bg = (be.get(sajat) || 0) - gamma * tot.get(sajat) * ki / m2;
      for (const [cc, w] of be) { const g = w - gamma * tot.get(cc) * ki / m2; if (g > bg + 1e-9) { bg = g; best = cc; } }
      c.set(i, best); tot.set(best, tot.get(best) + ki); if (best !== sajat) mozdult = true;
    }
    if (!mozdult) break;
  }
  return c;
}
/* Pontosítás – tiltólista: kulcsszavak / kifejezések vesszővel; az ezeket tartalmazó emlékek kimaradnak, és a válasz sem tér ki rájuk.
   Egy kifejezés akkor talál, ha minden szava (szótöve) szerepel az emlékben. A böngésző megjegyzi, a Hydra oldal és a cset közös. */
/* előhívás módja: 'auto' (összefoglalónál / sok emlékes kérdésnél témák, egyébként egyes emlékek) · 'tema' (mindig témák / klaszterek) · 'emlek' (mindig csak egyes emlékek) */
export const ELOHIV = 'hgws_hydra_elohiv';
export const elohiv = () => { try { const v = localStorage.getItem(ELOHIV); return v === 'tema' || v === 'emlek' ? v : 'auto'; } catch (_) { return 'auto'; } };
export const elohivAllit = v => { try { localStorage.setItem(ELOHIV, v === 'tema' || v === 'emlek' ? v : 'auto'); } catch (_) {} };
export const TILT = 'hgws_hydra_tilt';
export const tiltLista = () => { try { return String(localStorage.getItem(TILT) || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean).slice(0, 20); } catch (_) { return []; } };
export const tiltBeallit = v => { try { localStorage.setItem(TILT, String(v || '').slice(0, 400)); } catch (_) {} };
/* több szavas tiltásnál a „név” rész egyedül is elég (pl. „Garma birodalom” → a „garmai katonák” is kimarad): név = nagybetűs szó,
   vagy ami nem általános kategóriaszó (birodalom, háború, csata, király, város…) és nem számnév */
const TILT_ALT = /^(birod|habor|csata|kiral|varos|orsza|csopo|sereg|torte|szove|rend$|hadse|nemze|tarsa|klan|falu|hegy|foly|erdo|tenge|szige|eves|nagy|kicsi|regi|elso|masod|harma|negy|ot$|hat$|het$|nyol|kilen|tiz|husz|harmi|negyv|otve|hatva|hetve|nyolc|kilen|szaz|ezer)/;
const tiltTovek = l => l.flatMap(f => {
  const t = kulcsok(f); if (!t.length) return [];
  if (t.length < 2) return [t];
  const szo = String(f).match(/[\p{L}\d-]+/gu) || [], nagy = new Set(szo.filter(w => /^\p{Lu}/u.test(w)).map(w => kulcsok(w)[0]));
  const nev = t.filter(k => nagy.has(k) || !TILT_ALT.test(k));
  return [t, ...(nev.length && nev.length < t.length ? [nev] : [])];
});
/* automatikus kalibrálás: „ne beszélj X-ről”, „ne említsd X-et”, „kerüld X-et”, „hagyd ki X-et” → X a tiltólistára;
   „beszélhetsz újra X-ről”, „már említheted X-et”, „vedd le X-et a tiltásról” → le róla. Vissza: { add, del, marad } (marad: a kérés nélküli rész) */
const TILT_IGE = '(?:besz[eé]lj(?:[uü]nk)?|[ií]rj|eml[ií]tsd?|hozd fel|haszn[aá]ld|haszn[aá]lj|t[eé]rj ki|foglalkozz|mes[eé]lj)';
const TILT_RE = new RegExp(`\\bne\\s+${TILT_IGE}\\s+(?:t[oö]bbet\\s+|t[oö]bb[eé]\\s+|m[aá]r\\s+|soha\\s+)?(?:semmit\\s+)?(?:se\\s+)?([^.!?\\n;]+)|\\b(?:ker[uü]ld|hagyd ki|hagyd b[eé]k[eé]n|mell[oő]zd)\\s+(?:ezent[uú]l\\s+|mostant[oó]l\\s+)?([^.!?\\n;]+)`, 'gi');
const OLD_RE = /\b(?:(?:m[aá]r\s+|[uú]jra\s+|megint\s+|nyugodtan\s+)*(?:besz[eé]lhetsz|eml[ií]theted|haszn[aá]lhatod|[ií]rhatsz)\s+(?:[uú]jra\s+|megint\s+|nyugodtan\s+)*|vedd le (?:a tilt[aá]sr[oó]l\s+)?|ne ker[uü]ld\s+(?:m[aá]r\s+)?)([^.!?\n;]+)/gi;
const NEM_TEMA = /^(?:h[uü]lyes[eé]g|butas[aá]g|cs[uú]ny[aá]n|[ií]gy|[uú]gy|ennyit|ennyi|sokat|keveset|angolul|magyarul|hosszan|r[oö]viden|ilyet|ilyen|ilyeneket|ezt|azt|err[oő]l|arr[oő]l|r[oó]la|r[oó]lam|semmit|semmir[oő]l|feleslegesen|mell[eé])$/i;
const tetel = s => {
  s = String(s);
  const idez = [...s.matchAll(/["„“«']([^"”“»']{2,40})["”“»']/g)].map(m => m[1].trim());   // idézőjeles szó: pontosan az
  if (idez.length) return idez;
  return s.replace(/\s+(?:t[oö]bbet|t[oö]bb[eé]|m[aá]r|soha|semmilyen form[aá]ban|ezent[uú]l|mostant[oó]l|k[eé]rlek|l[eé]gyszi|pls)(?=\s|$).*$/i, '')
    .split(/\s*,\s*|\s+(?:és|meg|vagy|se|sem|illetve)\s+/i)
    .map(x => x.replace(/^(?:a|az|se|sem)\s+/i, '').replace(/["„”'«»]/g, '').trim())
    .map(x => x.replace(/(?<=\S{3})-?(?:r[oó]l|r[oő]l)$/i, '').replace(/(?<=\S{3})át$/i, 'a').replace(/(?<=\S{3})ét$/i, 'e').replace(/(?<=\S{3})-?(?:ot|[oö]t|et|at|t)$/i, ''))
    .filter(x => x.length >= 3 && x.split(/\s+/).length <= 4 && !NEM_TEMA.test(x) && !/^(?:hogy|azt|ezt)\b/i.test(x));
};
export function tiltKeres(text) {
  const s = String(text || '').replace(/@(?:Hydra|Harmat|Neptun)\b/gi, ' '), add = [], del = [];
  let marad = s;
  // a tiltó tagmondat a vessző + és/de/meg-nél, vagy egy újabb felszólításnál („…, és mesélj…”) véget ér – a többi kérdés marad
  const vag = c => { const i = c.search(/\s*,\s*(?:[eé]s|de|meg)\s+|\s+(?:[eé]s|de)\s+(?=\S+j\b)/i); return i >= 0 ? c.slice(0, i) : c; };
  for (const m of s.matchAll(TILT_RE)) { const c = m[1] || m[2] || '', v = vag(c), l = tetel(v); if (l.length) { add.push(...l); marad = marad.replace(m[0].slice(0, m[0].length - c.length + v.length), ' '); } }
  for (const m of s.matchAll(OLD_RE)) { const l = tetel(m[1] || ''); if (l.length) { del.push(...l); marad = marad.replace(m[0], ' '); } }
  marad = marad.replace(/\b(?:k[eé]rlek|l[eé]gyszi|l[eé]gyszives|pls|please)\b/gi, ' ').replace(/^[\s,–!.-]*(?:[eé]s|meg|de)?\s*/i, '').replace(/\s+/g, ' ').trim();
  // marad-e érdemi kérdés a kérés mellett (akkor arra válaszolni is kell)
  const erdemi = /\?/.test(marad) || marad.split(/\s+/).filter(w => w.length > 2).length >= 2;
  return { add: [...new Set(add)].slice(0, 10), del: [...new Set(del)].slice(0, 10), marad: erdemi ? marad : '' };
}
/* a kalibrálás válasza (modell nélkül) */
export function tiltValaszSzoveg(v, k) {
  const q = l => l.map(x => `„${x}”`).join(', ');
  const r = [];
  if (v.fel.length) r.push(`Rendben, mostantól kerülöm: ${q(v.fel)} 🎯`);
  if (v.le.length) r.push(`Rendben, újra beszélhetek róla: ${q(v.le)} 🙂`);
  if (!r.length) r.push(k.add.length ? `Ezt eddig is kerültem: ${q(k.add)}.` : `Ez nem volt a kerülendők között: ${q(k.del)}.`);
  return r.join('\n');
}
/* alkalmazza a tiltólistán (a meglévőkkel összevetve: ugyanaz a szótő nem kerül fel kétszer). Vissza: { fel, le } – ami tényleg változott */
export function tiltKalibral(k) {
  let l = tiltLista(); const fel = [], le = [];
  const ugyanaz = (a, b) => { const x = kulcsok(a), y = kulcsok(b); return x.length && x.length === y.length && x.every((t, i) => egyezik(t, new Set([y[i]])) || egyezik(y[i], new Set([t]))); };
  for (const d of k.del || []) { const elotte = l.length; l = l.filter(x => !ugyanaz(x, d) && !tiltottSzoveg(x, [d])); if (l.length < elotte) le.push(d); }
  for (const a of k.add || []) if (!l.some(x => ugyanaz(x, a))) { l.push(a); fel.push(a); }
  if (fel.length || le.length) tiltBeallit(l.slice(-20).join(', '));
  return { fel, le };
}
export function tiltottSzoveg(text, l = tiltLista()) {
  const T = tiltTovek(l); if (!T.length) return false;
  const kw = new Set(kulcsok(text)); return T.some(t => t.every(k => egyezik(k, kw)));
}
/* mondatszintű szűrés: a tiltólistás kifejezést tartalmazó mondatok kimaradnak (témalap, előzmény, kész válasz) – a többi szöveg marad */
export function tiltMondatSzur(text, l = tiltLista()) {
  const T = tiltTovek(l), s = String(text || ''); if (!T.length || !s) return { text: s, db: 0 };
  let db = 0;
  const ki = s.split('\n').map(sor => {
    if (/^\s*#{1,4}\s/.test(sor)) return sor;
    const r = sor.split(/(?<=[.!?…])\s+/).filter(m => { const kw = new Set(kulcsok(m)); const ok = !T.some(t => t.every(k => egyezik(k, kw))); if (!ok) db++; return ok; });
    return r.join(' ');
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { text: ki, db };
}
export function tiltSzur(mems, l = tiltLista()) {
  const T = tiltTovek(l); if (!T.length) return mems;
  return mems.filter(m => { const kw = new Set(m.kw?.length ? m.kw : kulcsok(m.text)); const kw2 = new Set(kulcsokMind(m.text)); return !T.some(t => t.every(k => egyezik(k, kw) || egyezik(k, kw2))); });
}

/* Klaszteres előhívás (összefoglalókhoz): nem egyenként keresi az emlékeket, hanem kiválasztja azokat a témákat (klasztereket),
   amelyekben a kérdés kulcsszavai (vagy rokon alakjaik) előfordulnak, ezek MINDEN emlékét veszi, és mellé a hozzájuk legerősebben
   kötődő néhány emléket (o.extra, alap 8). Visszaad: { lista, temak: [{ nev, n, talalat }], extra } */
export const klaszterUzenet = K => K.temak.length ? `${K.temak.length} témát vettem elő: ${K.temak.slice(0, 5).map(t => `${t.nev} (${t.n})`).join(', ')}${K.temak.length > 5 ? ', …' : ''}${K.extra ? ` + ${K.extra} hozzájuk kötődő emlék` : ''}` : `${K.lista.length} ide tartozó emléket találtam`;
export function klaszterekhez(mems, text, o = {}) {
  // itt a gyakori szavak is számítanak (a „háború” lehet az emlékek fele is) – csak a szinte mindenhol szereplők nem; ritkább szó többet ér
  const max = o.max ?? 100, Q = kerdesKulcs(text), N = mems.length || 1, kw = new Map(mems.map(m => [m.id, new Set(emKw(m))]));
  const df = new Map(Q.map(q => [q, mems.filter(m => egyezik(q, kw.get(m.id))).length]));
  const Qj = Q.filter(q => df.get(q) && df.get(q) <= N * 0.8), pont = new Map();
  for (const m of mems) { let p = 0; for (const q of Qj) if (egyezik(q, kw.get(m.id))) p += Math.log(1 + N / df.get(q)); if (p > 0) pont.set(m.id, p * suly(m)); }
  if (!pont.size) return { lista: [], temak: [], extra: 0 };
  const top = Math.max(...pont.values()); for (const [id, p] of pont) pont.set(id, p / top);
  const T = temak(mems, { bontas: o.bontas || 'kozepes' }), jo = [], kulon = [];
  for (const t of T) {
    const tal = t.l.filter(m => (pont.get(m.id) || 0) >= 0.2); if (!tal.length) continue;
    const ossz = tal.reduce((s, m) => s + pont.get(m.id), 0);
    if (!t.egyeb && (tal.length >= 2 || tal.length / t.l.length >= 0.3)) jo.push({ t, tal: tal.length, ossz }); else kulon.push(...tal);
  }
  jo.sort((a, b) => b.ossz - a.ossz || (a.t.nev < b.t.nev ? -1 : 1));
  const ki = [], van = new Set(), tem = [];
  const tesz = m => { if (!van.has(m.id) && ki.length < max) { van.add(m.id); ki.push(m); } };
  for (const j of jo) {
    if (ki.length >= max) break;
    const l = [...j.t.l].sort((a, b) => (pont.get(b.id) || 0) - (pont.get(a.id) || 0) || (a.id < b.id ? -1 : 1)); const e = ki.length;
    l.forEach(tesz); tem.push({ nev: j.t.nev, n: ki.length - e, talalat: j.tal });
  }
  kulon.sort((a, b) => pont.get(b.id) - pont.get(a.id) || (a.id < b.id ? -1 : 1)).forEach(tesz);
  // a kiválasztott emlékekhez legerősebben kötődő további emlékek (a hálóból)
  const byId = new Map(mems.map(m => [m.id, m])), kot = new Map();
  for (const m of ki) for (const [id, w] of Object.entries(m.k || {})) if (!van.has(id) && byId.has(id)) kot.set(id, (kot.get(id) || 0) + w);
  for (const m of mems) if (!van.has(m.id)) for (const [id, w] of Object.entries(m.k || {})) if (van.has(id)) kot.set(m.id, (kot.get(m.id) || 0) + w);
  const extra = [...kot].filter(([, w]) => w >= 0.3).sort((a, b) => b[1] - a[1]).slice(0, Math.max(0, Math.min(o.extra ?? 8, max - ki.length)));
  for (const [id] of extra) tesz(byId.get(id));
  return { lista: ki.map(m => ({ ...m, kozvetlen: (pont.get(m.id) || 0) >= 0.2 })), temak: tem, extra: extra.length };
}

/* kézi halmazok (moderátorok): { id, nev, kw: [kulcsszó / kifejezés], prio: 1..5 }
   Egy emlék abba a kézi halmazba kerül, amelyiknél a talált kulcsszavak száma × a prioritás súlya a legnagyobb,
   ha ez eléri az 1-et (1–2-es prioritásnál két találat kell, 3-tól egy is elég). A többit az automatikus bontás rendezi. */
let HALMAZOK = [];
export const halmazBeallit = l => { HALMAZOK = Array.isArray(l) ? l : []; };
export const halmazok = () => HALMAZOK;
export const PRIO_SULY = { 1: 0.6, 2: 0.8, 3: 1, 4: 1.3, 5: 1.7 };
export function halmazPont(m, h) {
  const kw = new Set(emKw(m)); let db = 0;
  for (const f of h.kw || []) { const t = kulcsok(f); if (t.length && t.every(k => egyezik(k, kw))) db++; }
  return db * (PRIO_SULY[h.prio] || 1);
}
export function temak(mems, o = {}) {
  const H = (o.halmazok || HALMAZOK).filter(h => h?.nev && h.kw?.length);
  if (!H.length) return autoTemak(mems, o);
  const kezi = new Map(H.map(h => [h.id || h.nev, []])), rest = [];
  for (const m of mems) {
    let bh = null, bp = 0; for (const h of H) { const p = halmazPont(m, h); if (p > bp || (p === bp && p && (h.prio || 3) > (bh.prio || 3))) { bp = p; bh = h; } }
    if (bh && bp >= 1) kezi.get(bh.id || bh.nev).push(m); else rest.push(m);
  }
  const fogl = new Set(H.map(h => ekezet(h.nev)));
  const auto = autoTemak(rest, o).map(t => !t.egyeb && fogl.has(ekezet(t.nev)) ? { ...t, nev: t.nev + ' (auto)' } : t);
  const ki = H.map(h => ({ nev: h.nev, l: kezi.get(h.id || h.nev), kezi: true, id: h.id, prio: h.prio || 3, kw: h.kw })).filter(t => t.l.length || o.uresIs);
  ki.sort((a, b) => b.prio - a.prio || b.l.length - a.l.length);
  return [...ki, ...auto];
}
function autoTemak(mems, o = {}) {
  const B = BONTASOK[o.bontas || bontas()] || BONTASOK.kozepes, adj = szomszedsag(mems), el = new Map(mems.map(m => [m.id, new Map()]));
  const add = (a, b, w) => { if (a === b || w <= 0) return; const x = el.get(a), y = el.get(b); if (!x || !y) return; const v = Math.max(x.get(b) || 0, w); x.set(b, v); y.set(a, v); };
  for (const [a, l] of adj) for (const [b, w] of l) if (w >= 0.2) add(a, b, w);
  for (let i = 0; i < mems.length; i++) for (let j = i + 1; j < mems.length; j++) { const e = egyezes(mems[i], mems[j]); if (e >= 0.25) add(mems[i].id, mems[j].id, e); }
  // „Név + állítás.”: azonos alany (nagybetűs első szó) – erős, de nem kizárólagos kapcsolat
  const alany = m => { const w = (String(m.text).match(/^[„"]?(\p{Lu}[\p{L}\d-]{2,})/u) || [])[1]; return w && !STOP.has(ekezet(w)) && !/^(A|Az|Egy|Ez|Ha|Van|Nincs)$/i.test(w) ? ekezet(w) : null; };
  const alanyok = new Map(); for (const m of mems) { const a = alany(m); if (a) (alanyok.get(a) || alanyok.set(a, []).get(a)).push(m.id); }
  for (const l of alanyok.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) add(l[i], l[j], (el.get(l[i]).get(l[j]) || 0) + B.ab);   // azonos alany: részletes bontásnál csak gyenge kötés, hogy altémákra bomoljon
  // közösen említett tulajdonnév (játék, hely, csapat – nagybetűs szó a mondat belsejében is): témát köt össze
  const tulaj = new Map(mems.map(m => [m.id, new Set((String(m.text).match(/\p{Lu}[\p{L}\d-]{2,}/gu) || []).map(w => ekezet(w).slice(0, 5)).filter(w => !STOP.has(w) && !/^(az|egy|ez|ha|van|nincs)$/.test(w)))]));
  const tm = new Map(); for (const [id, t] of tulaj) for (const w of t) (tm.get(w) || tm.set(w, []).get(w)).push(id);
  for (const l of tm.values()) if (l.length <= 12) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) add(l[i], l[j], (el.get(l[i]).get(l[j]) || 0) + 0.3);
  // tehetetlenség (csak a felületen: Emlékek lista / Háló): akik az előző rajzon egy témában voltak, egy kicsit összetartanak –
  // így egy új emlék nem rendezi át az egész felosztást (a válaszadás ezt nem használja, ott mindenkinek ugyanaz marad)
  if (o.elozo?.size) { const g = new Map(); for (const m of mems) { const t = o.elozo.get(m.id); if (t) (g.get(t) || g.set(t, []).get(t)).push(m.id); }
    for (const l of g.values()) if (l.length <= 400) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) add(l[i], l[j], (el.get(l[i]).get(l[j]) || 0) + (o.ragad ?? 0.35)); }
  const byIdM = new Map(mems.map(m => [m.id, m]));
  let c = kozossegek(mems.map(m => m.id), el, B.gamma);
  // túl nagy csoport: még egyszer, nagyobb felbontással
  for (let kor = 0; kor < 3; kor++) {
    const g = new Map(); for (const [id, cc] of c) (g.get(cc) || g.set(cc, []).get(cc)).push(id);
    const nagy = [...g.values()].filter(l => l.length > B.cap); if (!nagy.length) break;
    for (const l of nagy) { const al = kozossegek(l, el, B.gamma * (1.8 + kor)); for (const id of l) c.set(id, 'r' + kor + ':' + al.get(id)); }
  }
  // tömbösítés: (1) azonos alany egy blokk, (2) a túl kicsi csoport a hozzá legjobban kötődőbe olvad, (3) legfeljebb K téma
  let cs = new Map(); for (const [id, cc] of c) (cs.get(cc) || cs.set(cc, new Set()).get(cc)).add(id);
  const egyebIds = new Set();
  const egyesit = (a, b) => { for (const id of cs.get(b)) cs.get(a).add(id); cs.delete(b); };
  if (B.alany) {
    const fo = new Map();
    for (const [k, s] of cs) {
      const db = new Map(); for (const id of s) { const a = alany(byIdM.get(id)); if (a) db.set(a, (db.get(a) || 0) + 1); }
      const [a, n] = [...db].sort((x, y) => y[1] - x[1])[0] || []; if (!a || n < s.size * 0.5) continue;
      if (fo.has(a) && cs.has(fo.get(a))) egyesit(fo.get(a), k); else fo.set(a, k);
    }
  }
  const kotes = (s, t) => { let w = 0; for (const id of s) for (const [j, x] of el.get(id) || []) if (t.has(j)) w += x; return w; };
  // a legjobban kötődő másik csoport (a mérettel normálva); ami így túlnőne a plafonon, csak végső esetben
  const legjobb = k => { let bk = null, bw = 0, tk = null, tw = 0; const n = cs.get(k).size;
    for (const [k2, t] of cs) { if (k2 === k) continue; const w = kotes(cs.get(k), t) / Math.sqrt(t.size); if (!(w > 0)) continue;
      if (t.size + n <= B.cap * 1.5) { if (w > bw) { bw = w; bk = k2; } } else if (w > tw) { tw = w; tk = k2; } }
    return bk || tk; };
  for (let kor = 0; kor < 6; kor++) {
    const kicsik = [...cs].filter(([, s]) => s.size < B.min).sort((a, b) => a[1].size - b[1].size); if (!kicsik.length) break;
    for (const [k] of kicsik) { if (!cs.has(k) || cs.get(k).size >= B.min) continue; const t = legjobb(k); if (t) egyesit(t, k); else { for (const id of cs.get(k)) egyebIds.add(id); cs.delete(k); } }
  }
  while (cs.size > B.K) {
    const [k] = [...cs].sort((a, b) => a[1].size - b[1].size)[0]; const t = legjobb(k);
    if (t) egyesit(t, k); else { for (const id of cs.get(k)) egyebIds.add(id); cs.delete(k); }
  }
  const byId = byIdM, g = new Map();
  for (const [k, s] of cs) g.set(k, [...s].map(id => byId.get(id)));
  if (egyebIds.size) g.set('__egyeb', [...egyebIds].map(id => byId.get(id)));
  const out = [], egyeb = [];
  for (const [gk, l] of g) {
    if (gk === '__egyeb' || l.length < 2) { egyeb.push(...l); continue; }
    // a téma neve: a leggyakoribb (lehetőleg nagybetűs) szótő, a legrövidebb előforduló alakjában („Kohóvárban” → „Kohóvár”)
    const db = new Map();
    for (const m of l) for (const w of new Set(String(m.text).match(/[\p{L}\d]{3,}/gu) || [])) {
      const e = ekezet(w); if (STOP.has(e)) continue;
      const t = e.slice(0, 5), x = db.get(t) || { alak: w, n: 0, nagy: 0 }; x.n++; if (/^\p{Lu}/u.test(w)) x.nagy++;
      if (w.length < x.alak.length || (/^\p{Lu}/u.test(w) && !/^\p{Lu}/u.test(x.alak))) x.alak = w; db.set(t, x);
    }
    const rend = [...db.values()].filter(x => x.n >= 1).sort((a, b) => (b.n + b.nagy * 0.6) - (a.n + a.nagy * 0.6) || a.alak.length - b.alak.length);
    out.push({ nev: rend[0]?.alak || 'Téma', masod: rend[1]?.alak || '', l });
  }
  // azonos nevű témák: egy második jellemző szóval („Levi · pizza”)
  const szam = new Map(); for (const t of out) szam.set(ekezet(t.nev), (szam.get(ekezet(t.nev)) || 0) + 1);
  for (const t of out) { if (szam.get(ekezet(t.nev)) > 1 && t.masod) t.nev = t.nev + ' · ' + t.masod.toLowerCase(); t.nev = t.nev.charAt(0).toUpperCase() + t.nev.slice(1); delete t.masod; }
  const lat = new Map(); for (const t of out) { const e = ekezet(t.nev), n = (lat.get(e) || 0) + 1; lat.set(e, n); if (n > 1) t.nev += ' ' + n; }
  out.sort((a, b) => b.l.length - a.l.length);
  if (egyeb.length) out.push({ nev: 'Egyéb', l: egyeb, egyeb: true });
  return out;
}

/* ---------- összevonás információvesztés nélkül ----------
   Hasonló emlékek (2–3) egyetlen emlékbe fűzve, de csak ha együtt sem túl hosszúak (a nagy szövegtömböket a kis modellek rosszul kezelik).
   A modell kimenetét ellenőrizzük: minden szám és név (nagybetűs szó) benne kell legyen, különben nem vonjuk össze. */
export const OSSZE_MAX = 450;   // karakter: ennél hosszabb együttes szöveget nem vonunk össze
export function osszevonJeloltek(mems, o = {}) {
  const max = o.max || OSSZE_MAX, adj = szomszedsag(mems), volt = new Set(), out = [];
  const netto = m => { const { fel, le } = pontok(m); return fel - le; };
  const l = [...mems].sort((a, b) => netto(b) - netto(a) || (b.uses || 0) - (a.uses || 0));
  for (const a of l) {
    if (volt.has(a.id)) continue;
    const cs = [a];
    for (const b of l) {
      if (cs.length >= 3 || b === a || volt.has(b.id)) continue;
      const hasonlo = egyezes(a, b) >= 0.4 || (adj.get(a.id)?.get(b.id) || 0) >= 0.6;
      if (hasonlo && cs.reduce((s, x) => s + x.text.length, 0) + b.text.length <= max) cs.push(b);
    }
    if (cs.length > 1) { cs.forEach(x => volt.add(x.id)); out.push(cs); if (out.length >= (o.n || 3)) break; }
  }
  return out;
}
export const osszefuzPrompt = l => 'Vond össze az alábbi emlékeket EGYETLEN emlékbe úgy, hogy SEMMILYEN információ ne vesszen el (minden név, időpont, szám, részlet maradjon benne), az ismétléseket viszont hagyd el. '
  + 'Egységes forma: „Név + állítás.”, legfeljebb 60 szó. Csak az összevont emléket írd. Ha nem ugyanarról szólnak, írd: NEM.\n\n' + l.map(t => '- ' + t).join('\n');
const jelek = t => new Set([...(String(t).match(/\d+/g) || []), ...((String(t).match(/(?<![.!?]\s|^)\b\p{Lu}[\p{L}]{2,}/gu) || []).map(ekezet))]);
export function osszefuzEllenoriz(l, out) {
  let s = String(out || '').trim().split('\n').map(x => x.trim()).filter(Boolean).join(' ').replace(/^[-*•\s]+/, '').replace(/^["„'“]+|["”'“]+$/g, '').trim();
  if (!s || /^nem\b/i.test(s) || s.split(/\s+/).length > 80 || s.length > OSSZE_MAX + 200) return null;
  const e = ekezet(s), hiany = [...new Set(l.flatMap(t => [...jelek(t)]))].filter(j => !e.includes(ekezet(j)));
  return hiany.length ? null : normalizal(s, 80);
}
/* az összevont emlék adatai: a megtartott örökli a többiek szavazatait, használatát és kötéseit */
export function osszevonAdat(a, tobbi, text) {
  const k = { ...(a.k || {}) }, v = { ...(a.v || {}) }; let uses = a.uses || 0;
  for (const b of tobbi) { for (const [o, w] of Object.entries(b.k || {})) k[o] = Math.max(k[o] || 0, w); Object.assign(v, { ...(b.v || {}), ...v }); uses += b.uses || 0; }
  for (const x of [a, ...tobbi]) delete k[x.id];
  const kk = Object.fromEntries(Object.entries(k).sort((p, q) => q[1] - p[1]).slice(0, kotMax(lista().length, { ...a, k, uses })));
  return { ...(text ? { text, kw: kulcsok(text) } : {}), v, uses, k: kk };
}
/* érdemes-e a beszélgetésből emléket formálni (az önálló mérlegelés ritkább): van-e benne érdemi kijelentés, nem csak rövid kérdés */
/* újdonság: a kérdés / üzenet kulcsszavai közül mennyi ismeretlen az emlékek számára (egyik emlékben sincs).
   Új témánál (legalább 2 ismeretlen kulcsszó, és a kulcsszavak legalább fele új) nagyobb eséllyel formálódik emlék. */
let ismertKw = { n: -1, s: null };
const UJ_STOP = /^(ismer|tudo|tudsz|hall|lat[ao]|mond|megy|mentu|csin|szer[ae]|akar|holna|tegna|valam|minde|szeri|tenyl|nagyo|lenne|lehet|kelle|amugy|mosta|aztan|utana|elott|kerde|valas|beszel|gondo|eszer)/;
export function ujdonsag(mems, text) {
  if (ismertKw.n !== mems.length || !ismertKw.s) { const s = new Set(); for (const m of mems) for (const w of emKw(m)) s.add(w); ismertKw = { n: mems.length, s }; }
  // csak tartalmas szavak: legalább 6 betűs, vagy nagybetűs (név); a gyakori igék, időszavak nem számítanak újnak
  const szavak = (String(text || '').replace(/@\S+/g, ' ').match(/[\p{L}\d-]+/gu) || []).filter(w => w.length >= 6 || /^\p{Lu}/u.test(w));
  const K = [...new Set(szavak.flatMap(w => kulcsok(w)))].filter(w => w.length >= 4 && !UJ_STOP.test(w));
  const ujak = K.filter(w => !ismertKw.s.has(w));
  return { arany: K.length ? ujak.length / K.length : 0, ujak };
}
export function ujTema(mems, text) {
  const s = String(text || '').replace(/@\S+/g, ' ').trim(); if (s.length < 12 || !kell(s)) return false;
  const u = ujdonsag(mems, s); return u.ujak.length >= 2 && u.arany >= 0.5;
}
export function erdemes(kerdes) {
  const s = String(kerdes || '').replace(/@\S+/g, ' ').trim();
  if (s.length < 25 || kulcsok(s).length < 3 || !kell(s)) return false;
  return s.split(/(?<=[.!?])\s+/).some(m => !/\?\s*$/.test(m) && kulcsok(m).length >= 2);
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

/* a „📝 Jegyezd meg” kapcsoló előtagja (és a hasonló kérő fordulat) sosem kerül az emlék szövegébe – se az elejére, se a „Név: „…” idézet elejére */
const ELOTAG_RE = /(^|^[^:„"]{1,60}:\s*[„"])\s*(?:ezt\s+(?:is\s+)?)?jegyezd\s+meg\s*(?:kérlek|légyszi|pls)?\s*[:,–-]\s*/i;
export const elotagNelkul = s => { let t = String(s || ''), x; for (let i = 0; i < 3 && (x = t.replace(ELOTAG_RE, '$1')) !== t; i++) t = x; return t; };
export function szoKorlat(s, n = MAX_SZO) {
  s = elotagNelkul(String(s || '').replace(/\s+/g, ' ').trim());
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
  text = tisztaSzoveg(text);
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
// a máshová beolvadt (olvadt) emlékek nem látszanak és nem használódnak; a moderátorok a duplikátumkeresővel törölhetik őket
let OLVADT = [];
export const olvadtak = () => OLVADT;
/* az emlék elejéről lekerül a „Név:” (aki mondta) és a „jegyezd meg:” – beolvasáskor, így se az AI, se a kereső, se a témák nem látják.
   Az eredeti a „nyers” mezőben marad (a tárolt szöveg nem változik); hogy ki mondta, azt a nev mező őrzi. */
const NEV_ELO = /^([^:„"“”\n]{1,40}):\s*/, IDEZ = /^[„"“]([\s\S]*)[”"“]\.?$/;
export function tisztaSzoveg(text, nevek = null, szerzo = '') {
  let t = elotagNelkul(String(text || '')).trim();
  for (let i = 0; i < 3; i++) {
    const m = t.match(NEV_ELO); if (!m) break;
    const r = t.slice(m[0].length), q = r.match(IDEZ);
    // aki mondta: a szerző neve, vagy „Név: „idézet””; más neve idézet nélkül a tartalom része („Levi: szereti a teát”), ahogy a „Helyszín: …” is
    const n = ekezet(m[1]).trim(); if (!((szerzo && n === ekezet(szerzo).trim()) || (q && (!nevek || nevek.has(n))))) break;
    const u = elotagNelkul(q ? q[1] : r).trim(); if (u.length < 3) break; t = u;
  }
  return t === String(text || '') ? t : t.charAt(0).toUpperCase() + t.slice(1);
}
/* első személyű, kérésre megjegyzett emlék („a kedvenc játékom…”): név nélkül nem derülne ki, kiről szól */
const EN_RE = /(?<!\p{L})(?:én|nekem|engem|velem|tőlem|rólam|hozzám|nálam|szerintem|enyém|vagyok|voltam|leszek|szeretek|szeretem|imádom|utálom|lakom|élek|dolgozom|játszom|akarok|szeretnék|tudok|kedvencem|kedvenc \p{L}+m)(?!\p{L})/iu;
export function tisztit(l) {
  const nevek = new Set(l.map(m => ekezet(m.nev || '').trim()).filter(Boolean));
  return keziKotesek(l.map(m => {
    const t = tisztaSzoveg(m.text, nevek, m.nev), sz = m.src === 'kert' && !!m.nev && EN_RE.test(t); if (t === m.text && !sz) return m;
    return { ...m, nyers: m.nyers ?? m.text, text: t, kw: [...new Set([...(sz ? kulcsok(m.nev) : []), ...kulcsok(t)])], ...(sz ? { szemelyes: true } : {}) };
  }));
}
/* így olvassa az AI: csak az első személyű emléknél írja oda, ki mondta */
export const aiSzoveg = m => m.szemelyes ? `${m.nev} mondta magáról: ${m.text}` : String(m.text);
export function figyel(FB, db, cb) {
  return FB.onSnapshot(FB.query(FB.collection(db, COLL), FB.orderBy('at', 'desc'), FB.limit(1000)),
    s => { const l = s.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, atMs: x.at?.toMillis?.() || Date.now() }; }); OLVADT = l.filter(m => m.olvadt); cb(tisztit(l.filter(m => !m.olvadt))); },
    e => { console.warn('hydramem', e); cb(null); });
}
const adat = (FB, d, text) => ({ text, kw: kulcsok(text), by: d.by, nev: String(d.nev || '').slice(0, 40), src: d.src === 'kert' ? 'kert' : 'auto',
  hol: String(d.hol || '').slice(0, 60), ...(d.msg ? { msg: String(d.msg).slice(0, 60) } : {}), ...(d.ai === 'neptun' ? { ai: 'neptun' } : {}), k: d.k || {}, at: FB.serverTimestamp(), v: {}, uses: 0 });
/* ---------- emlékek frissítése ----------
   Kérésre: a felhasználó a SAJÁT maga által megadott emlékét frissíttetheti („frissítsd az emlékem: …”).
   Mély gondolkodásban a Hydra maga is felülírhat egy elavult emléket, vagy összevonhat rokon emlékeket (információvesztés nélkül).
   A régi szöveg az „elozo” mezőbe kerül (visszaállítható), a beolvadt emlék „olvadt: célId” jelet kap. */
const FRISSIT_RE = /(friss[ií]tsd|[ií]rd [aá]t|m[oó]dos[ií]tsd|jav[ií]tsd|cser[eé]ld|v[aá]ltoztasd|[aá]ll[ií]tsd [aá]t|[uú]j[ií]tsd|[ií]rd fel[uü]l)\b[^.!?\n]{0,40}eml[eé]k\w*|eml[eé]k\w*\b[^.!?\n]{0,30}\b(friss[ií]t|[aá]t[ií]r|m[oó]dos[ií]t|jav[ií]t|fel[uü]l[ií]r)/i;
export const frissitKert = t => FRISSIT_RE.test(String(t || ''));
export function frissitTartalom(t) {
  let s = String(t || '').replace(/@(?:Hydra|Harmat|Neptun)\b/gi, ' ').trim();
  const i = s.search(/[:：]/);
  if (i >= 0 && s.slice(i + 1).trim().length >= 3) s = s.slice(i + 1);
  else s = s.replace(FRISSIT_RE, ' ').replace(/\b(k[eé]rlek|l[eé]gyszi|pls)\b/gi, ' ');
  return s.replace(/\s+/g, ' ').replace(/^[\s,–—-]+/, '').replace(/^((az?|hogy|erre|arra|r[oó]la)\s+)+/i, '').replace(/^["„“']+|["”“'\s]+$/g, '').trim().slice(0, 2400);
}
/* a felhasználó saját emlékei közül a tartalomhoz leginkább illő (közvetlen kulcsszó-egyezés) */
export function sajatEmlek(mems, uid, tartalom) {
  const own = mems.filter(m => m.by === uid); if (!own.length || !kulcsok(tartalom).length) return null;
  const r = rangsor(own, tartalom, { mind: true }).filter(m => m.kozvetlen !== false);
  return r[0] && r[0].pont >= 0.2 ? own.find(m => m.id === r[0].id) : null;
}
/* rokon emlékek (közös kulcsszavak aránya) – a Hydra ezek közül dönthet felülírásról / összevonásról */
export function hasonlok(mems, text, n = 3, min = 0.25) {
  const a = new Set(kulcsok(text)); if (!a.size) return [];
  return mems.map(m => { const b = new Set(m.kw?.length ? m.kw : kulcsok(m.text)); let k = 0; for (const s of a) if (egyezik(s, b)) k++; return { m, h: k / Math.max(1, a.size + b.size - k) }; })
    .filter(x => x.h >= min).sort((x, y) => y.h - x.h).slice(0, n).map(x => x.m);
}
export async function felulir(FB, db, m, uj, uid) {
  const text = szoKorlat(uj).slice(0, 2400); if (text.length < 8) return false;
  await gyorsIr(FB.updateDoc(FB.doc(db, COLL, m.id), { text, kw: kulcsok(text), elozo: String(m.nyers ?? m.text).slice(0, 2400), atirta: uid, atirtaAt: FB.serverTimestamp() }));
  return true;
}
export async function osszevonAI(FB, db, cel, tobbi, uj, uid) {
  const text = szoKorlat(uj).slice(0, 2400); if (text.length < 8) return false;
  const { k } = osszevonAdat(cel, tobbi), b = FB.writeBatch(db);
  b.update(FB.doc(db, COLL, cel.id), { text, kw: kulcsok(text), k, elozo: String(cel.nyers ?? cel.text).slice(0, 2400), atirta: uid, atirtaAt: FB.serverTimestamp() });
  for (const t of tobbi) b.update(FB.doc(db, COLL, t.id), { olvadt: cel.id, atirta: uid, atirtaAt: FB.serverTimestamp() });
  await gyorsIr(b.commit()); return true;
}
/* „ezekből alkoss emlékeket” – az előző üzenet fontos történéseiből több emlék (kérésre, a modell gyűjti ki) */
const ALKOSS_RE = /(?:alkoss|csin[aá]lj|k[eé]sz[ií]ts|form[aá]lj|gy[uű]jts|vegy[eé]l fel)\s[^.!?\n]{0,40}eml[eé]k(?:ek|e)(?:et|t)?(?![a-zá-ű])|eml[eé]keket\s+(?:alkoss|csin[aá]lj|k[eé]sz[ií]ts|form[aá]lj)|jegyezd meg ezeket|ezekb[oő]l[^.!?\n]{0,20}eml[eé]k/i;
export const alkossKert = t => ALKOSS_RE.test(String(t || '')) && String(t).length < 300;
/* összefoglaló / áttekintő kérés: az ilyen válaszokból NEM lesz automatikus emlék (a modell tévedései ne kerüljenek az emlékek közé) */
const OSSZEF_RE = /foglald [oö]ssze|[oö]sszefoglal|[oö]sszegez|[oö]sszes[ií]ts|mes[eé]lj (?:el )?mindent|mit tudsz|mi t[oö]rt[eé]nt|mes[eé]ld el|[ií]rd le r[eé]szletesen|sztorit/i;
export const osszefoglaloE = t => OSSZEF_RE.test(String(t || ''));
/* a kigyűjtött emlék csak olyan nevet / számot tartalmazhat, ami a forrásban is szerepel (a kitalált részletek kiszűrésére) */
export function forrasban(mem, forras) {
  // a mondatkezdő nagybetűs szó is számít (pl. egy név az elején), kivéve a gyakori mondatkezdőket
  const f = ekezet(forras), szavak = String(mem).split(/\s+/), KEZDO = /^(?:az?|egy|ez|ezt|ezek|ott|majd|amikor|aki|ami|amit|nem|igen|mert|hogy|így|ezért|akkor|később|aztán|végül|közben|mindig|sosem|soha|szerinte|szerint|ő|ők|minden|sok|néhány|több|kezdetben|eleinte|régen|most|ma|tegnap|holnap)$/i;
  const jelek = [...String(mem).matchAll(/\d+(?:[.,]\d+)?/g)].map(m => m[0]).concat(szavak.map(w => w.replace(/[^\wÀ-ž-]/g, '')).filter(w => /^[A-ZÁÉÍÓÖŐÚÜŰ][\wÀ-ž-]{2,}/.test(w) && !KEZDO.test(w)));
  return jelek.every(j => f.includes(ekezet(j).slice(0, Math.max(3, Math.min(5, j.length - 1)))));
}
/* új emlék mentése, mély gondolkodásban mérlegelve: ha van rokon meglévő, a Hydra dönt (új / felülír / összevon).
   Összevonás csak ha semmi nem vész el (osszefuzEllenoriz), felülírásnál az új emlék nevei / számai kötelezők.
   o: { mems, text, dont(uj, regiTextek) → {mit, idx, text}, add(text) → id, felulir(m, text), osszevon(cel, tobbi, text) } */
/* mély gondolkodásban az automatikus összevonás (a beolvadt emlékek eltűntek) KIKAPCSOLVA: ilyenkor új emlék születik helyette */
const OSSZEVON_AUTO = false;
export async function mentDontve(o) {
  const rokon = o.dont ? hasonlok(o.mems, o.text, 3) : [];
  if (rokon.length) {
    const d = await o.dont(o.text, rokon.map(m => m.text));
    if (d.mit === 'felulir') { const m = rokon[d.idx[0]], t = osszefuzEllenoriz([o.text], d.text) || o.text; if (m && await o.felulir(m, t)) return { mit: 'felulir', id: m.id, text: t, regi: m.text }; }
    if (d.mit === 'osszevon' && OSSZEVON_AUTO) { const l = d.idx.map(i => rokon[i]).filter(Boolean), t = osszefuzEllenoriz([...l.map(m => m.text), o.text], d.text);
      if (l.length && t) { const cel = [...l].sort((a, b) => (b.uses || 0) - (a.uses || 0))[0]; if (await o.osszevon(cel, l.filter(m => m !== cel), t)) return { mit: 'osszevon', id: cel.id, text: t, n: l.length }; } }
  }
  return { mit: 'uj', id: await o.add(o.text), text: o.text };
}
/* az egyszerre (egy válaszból) született emlékek eleve összekötve: kötés +0,5 (a következő kötegelt feltöltéssel megy fel) */
export function egyutt(ids) { ids = ids.filter(Boolean); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) kot(ids[i], ids[j], 0.5); }
/* írás a szerver visszaigazolására várva, de legfeljebb VARAS_MS-ig: a Firestore a helyi másolatba azonnal beírja (a lista rögtön mutatja),
   a felület viszont nem „gondolkodhat” percekig, ha a feltöltés lassú (sorban álló, nagy írások mögött). Ha később elutasítja, szól. */
const VARAS_MS = 6000;
let irasHiba = e => console.warn('Hydra emlék – feltöltés:', e), irasLassu = () => {};
export const irasHibaKezelo = (f, lassu) => { irasHiba = f; if (lassu) irasLassu = lassu; };
export async function gyorsIr(p) {
  let kesz = false; p.then(() => { kesz = true; }, e => { if (kesz) irasHiba(e); kesz = true; throw e; }).catch(() => {});
  return Promise.race([p.then(() => { kesz = true; }), new Promise(r => setTimeout(() => { if (!kesz) { kesz = true; irasLassu(); r(); } }, VARAS_MS))]);
}
export async function ment(FB, db, d) {
  const text = szoKorlat(d.text).slice(0, 2400);
  if (text.length < 8) return null;
  const ref = FB.doc(FB.collection(db, COLL));
  await gyorsIr(FB.setDoc(ref, adat(FB, d, text)));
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
  await gyorsIr(b.commit());
  return ref.id;
}
/* szavazat: 1 (like), -1 (dislike), 0 (visszavonás) */
export function szavaz(FB, db, id, uid, v) {
  return FB.updateDoc(FB.doc(db, COLL, id), new FB.FieldPath('v', uid), v ? v : FB.deleteField()).catch(e => console.warn('hydramem szavazat', e));
}
/* a kötegelt feltöltés Firebase-írója: kötések + használat */
export const fbIro = (FB, db) => (id, d) => FB.updateDoc(FB.doc(db, COLL, id), { k: d.k, ...(d.uses ? { uses: FB.increment(d.uses), lastAt: FB.serverTimestamp() } : {}) });
export const torol = (FB, db, id) => gyorsIr(FB.deleteDoc(FB.doc(db, COLL, id)));   // ha a szerver nem igazolja vissza, jelez (különben újratöltéskor „visszajönne”)
/* kézi halmazok (hydrahalmaz): bárki olvassa, moderátor írja */
const HCOLL = 'hydrahalmaz';
export const halmazAdat = d => ({ nev: String(d.nev || '').trim().slice(0, 40), kw: [...new Set((d.kw || []).map(x => String(x).trim().slice(0, 40)).filter(Boolean))].slice(0, 30), prio: Math.max(1, Math.min(5, Math.round(+d.prio || 3))) });
export function halmazFigyel(FB, db, cb) {
  return FB.onSnapshot(FB.collection(db, HCOLL), s => { const l = s.docs.map(d => ({ id: d.id, ...d.data() })); halmazBeallit(l); cb(l); }, e => { console.warn('hydrahalmaz', e); cb(null); });
}
export const halmazMent = (FB, db, d, uid) => d.id ? FB.updateDoc(FB.doc(db, HCOLL, d.id), halmazAdat(d)) : FB.addDoc(FB.collection(db, HCOLL), { ...halmazAdat(d), by: uid, at: FB.serverTimestamp() });
export const halmazTorol = (FB, db, id) => FB.deleteDoc(FB.doc(db, HCOLL, id));

/* ===================== Témalapok =====================
   Minden témáról (klaszterről / kézi halmazról) egy közös, fejezetekre bontott összefoglaló lap (hydralap). Mindenki Hydrája
   ugyanazt olvassa, ezért ugyanarra a kérdésre ugyanazt a tudást kapja. A lapot a Neptun (vagy a moderátor gépén a Hydra) írja
   a téma emlékeiből; bármelyik fejezete utólag kézzel szerkeszthető (a kézzel írt fejezetet a frissítés nem írja felül).
   Méret: nincs felső határ. Egy Firestore-dokumentumba legfeljebb ~900 KB / 400 fejezet fér, ezért a nagy lap darabokra oszlik:
   a fődokumentum (nev, kw, forras…) után a többi fejezet a „<id>~1”, „<id>~2”… túlcsorduló dokumentumokba kerül (szulo, resz, reszek). */
const LCOLL = 'hydralap';
export const LAP_MAX = 900000, LAP_DB = 400;   // egy dokumentum keretei (bájt, fejezet)
const bajt = s => new TextEncoder().encode(s).length;
/* a lap kulcsszavai (szótövek, gyakoriság szerint) – ezekkel keresi meg a kérdéshez tartozó lapot (array-contains-any) */
export function lapKw(lap) {
  const db = new Map();
  for (const r of lap.reszek || []) for (const w of ekezet((r.cim || '') + ' ' + (r.text || '')).split(/[^a-z0-9]+/)) {
    if (w.length < 3 || STOP.has(w) || /^\d{1,2}$/.test(w)) continue; const s = w.slice(0, 5); db.set(s, (db.get(s) || 0) + 1);
  }
  for (const w of kulcsok(lap.nev || '')) db.set(w, (db.get(w) || 0) + 50);
  return [...db].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 200).map(x => x[0]);
}
/* a lap forrásának „ujjlenyomata”: ha a téma emlékei változnak, a lap elavult */
// a 1200 karakternél hosszabb emlékeket a régi lapírás levágta: az ilyet tartalmazó lapok (csak azok) egyszer újraíródnak
export const lapHash = l => String(hasit(l.map(m => m.id + ':' + String(m.nyers ?? m.text).length).sort().join('|') + (l.some(m => String(m.nyers ?? m.text).length > 1200) ? '|teljes' : '')));
/* melyik laphoz tartozik egy téma (a forrás-emlékek átfedése alapján; a kézi halmaznál az azonosító dönt) */
export function lapTemahoz(lapok, t) {
  if (t.kezi && t.id) { const x = lapok.find(l => l.halmaz === t.id); if (x) return x; }
  const ids = new Set(t.l.map(m => m.id)); let best = null, bj = 0;
  for (const l of lapok) { const f = l.forras || []; let k = 0; for (const id of f) if (ids.has(id)) k++; const j = k / Math.max(1, f.length + ids.size - k); if (j > bj) { bj = j; best = l; } }
  return bj >= 0.35 ? best : null;
}
export function lapAllapot(lap, t) {
  if (!lap) return { mit: 'nincs' };
  if (lap.ai === 'neptun') return { mit: 'elavult', uj: t.l.length, neptun: true };   // a Neptun nem írhat lapot: újraírandó
  const f = new Set(lap.forras || []), uj = t.l.filter(m => !f.has(m.id)).length;
  return lap.hash === lapHash(t.l) ? { mit: 'friss' } : { mit: 'elavult', uj };
}
/* fejezetek: „## Cím” sorokkal tagolt szövegből [{ cim, text }]; azonos című fejezetek összefűzve */
export function fejezetek(raw) {
  const ki = [], idx = new Map(); let cur = null;
  for (const sor of String(raw || '').split('\n')) {
    const m = sor.match(/^\s*#{1,4}\s*(.+?)\s*#*\s*$/);
    if (m) { const c = m[1].replace(/[*_]/g, '').trim().slice(0, 120), k = ekezet(c); cur = idx.get(k); if (!cur) { cur = { cim: c, text: '' }; idx.set(k, cur); ki.push(cur); } continue; }
    if (!sor.trim()) { if (cur && cur.text && !cur.text.endsWith('\n\n')) cur.text += '\n\n'; continue; }
    if (!cur) { cur = { cim: 'Áttekintés', text: '' }; idx.set(ekezet(cur.cim), cur); ki.push(cur); }
    cur.text += (cur.text && !cur.text.endsWith('\n') ? '\n' : '') + sor.trim();
  }
  for (const r of ki) r.text = r.text.trim();
  return ki.filter(r => r.text);
}
/* a kitalált részletek kiszűrése: a fejezet minden mondatának nevei / számai szerepeljenek a forrás-emlékekben */
/* ismétlés-hurok szűrő (a kis modell néha „beragad”: ugyanazt a fordulatot / felsorolást ismétli a végtelenségig):
   (1) egymás után ismétlődő 2–25 szavas szakasz → csak egyszer marad, (2) a felsorolásban az ismétlődő elem kiesik,
   túl hosszú felsorolás 20 elemnél elvágva, (3) ugyanaz a mondat másodszor már nem kerül be. A „## Cím” sorok maradnak. */
export function ismetlesVag(text) {
  const norm = s => ekezet(String(s)).replace(/[^\p{L}\d]+/gu, ' ').trim();
  const egySor = sor => {
    let w = sor.split(/(\s+)/), valt = true, kor = 0;
    while (valt && kor++ < 50) {
      valt = false; const t = w.filter((_, i) => i % 2 === 0), tn = t.map(norm);
      kint: for (let L = 2; L <= 25; L++) for (let i = 0; i + 2 * L <= t.length; i++) {
        let ok = true; for (let j = 0; j < L; j++) if (tn[i + j] !== tn[i + L + j] || !tn[i + j]) { ok = false; break; }
        if (!ok) continue;
        let e = i + L; while (e + L <= t.length && tn.slice(e, e + L).join(' ') === tn.slice(i, i + L).join(' ')) e += L;   // a teljes ismétlődő futam
        w.splice(2 * (i + L), 2 * (e - i - L)); valt = true; break kint;
      }
    }
    sor = w.join('');
    if ((sor.match(/,/g) || []).length >= 4) {   // felsorolás: ismétlődő elemek ki, legfeljebb 20 elem
      const el = sor.split(/,\s*/), lat = new Set(), ki = [];
      for (const x of el) { const k = norm(x); if (k && lat.has(k)) continue; lat.add(k); ki.push(x); }
      sor = (ki.length > 20 ? ki.slice(0, 20).join(', ') + '…' : ki.join(', '));
    }
    return sor;
  };
  const latott = new Set();
  return String(text || '').split('\n').map(sor => {
    if (/^\s*#{1,4}\s/.test(sor)) return sor;
    return egySor(sor).split(/(?<=[.!?])\s+/).filter(m => { const k = norm(m); if (k.length < 12) return true; if (latott.has(k)) return false; if (k.length >= 20) for (const x of latott) if (x.length >= 20 && (x.endsWith(k) || k.endsWith(x))) return false; latott.add(k); return true; }).join(' ');
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const lapTisztit = l => ({ ...l, reszek: (l.reszek || []).map(r => r.kezi ? r : { ...r, text: ismetlesVag(r.text) }) });
export function lapSzur(reszek, forras) {
  return reszek.map(r => ({ ...r, text: ismetlesVag(r.text).split(/(?<=[.!?])\s+|\n+/).filter(s => s.trim() && forrasban(s, forras)).join(' ').trim() })).filter(r => r.text);
}
/* új / frissített fejezetek összefésülése a régiekkel: a kézzel írt (kezi) fejezetek maradnak, a többit az új váltja */
export function lapFesul(regi = [], uj = []) {
  const kezi = regi.filter(r => r.kezi), kk = new Set(kezi.map(r => ekezet(r.cim)));
  return [...kezi, ...uj.filter(r => !kk.has(ekezet(r.cim)))];
}
export const lapMeret = l => (l.reszek || []).reduce((s, r) => s + (r.cim || '').length + (r.text || '').length, 0);
export function lapAdat(d) {
  const reszek = (d.reszek || []).map(r => ({ cim: String(r.cim || '').slice(0, 120), text: String(r.text || ''), ...(r.kezi ? { kezi: true } : {}) }));
  const lap = { nev: String(d.nev || 'Téma').slice(0, 80), reszek, forras: (d.forras || []).slice(0, 1000), hash: String(d.hash || ''), ...(d.halmaz ? { halmaz: d.halmaz } : {}) };
  return { ...lap, kw: lapKw(lap) };
}
/* a fejezetek dokumentumnyi darabokra (≤ ~900 KB, ≤ 400 fejezet); egy túl hosszú fejezet is több darabra törik (azonos címmel – betöltéskor újra egy) */
export function lapDarabol(reszek, elso = 0) {
  const ki = [[]]; let n = elso;
  const tesz = r => { const b = bajt(r.cim) + bajt(r.text) + 40, cur = ki[ki.length - 1]; if (cur.length && (n + b > LAP_MAX || cur.length >= LAP_DB)) { ki.push([]); n = 0; } ki[ki.length - 1].push(r); n += b; };
  for (const r of reszek) {
    if (bajt(r.text) <= LAP_MAX - 4000) { tesz(r); continue; }
    let t = r.text; while (t) { let v = Math.min(t.length, 280000); if (v < t.length) { const p = t.lastIndexOf('. ', v); if (p > v * 0.5) v = p + 1; } tesz({ ...r, text: t.slice(0, v).trim(), tores: t.length > v || undefined }); t = t.slice(v); }
  }
  return ki.map(l => l.map(r => { const x = { ...r }; if (!x.tores) delete x.tores; return x; }));
}
/* fő- és túlcsorduló dokumentumokból egész lapok (a darabokra tört fejezetek újra egyben) */
export function lapOsszerak(docs) {
  const fo = docs.filter(d => !d.szulo), tobb = new Map();
  for (const d of docs) if (d.szulo) (tobb.get(d.szulo) || tobb.set(d.szulo, []).get(d.szulo)).push(d);
  return fo.map(l => {
    const r = [...(l.reszek || []), ...(tobb.get(l.id) || []).filter(x => x.resz <= (l.tobb || 0)).sort((a, b) => a.resz - b.resz).flatMap(x => x.reszek || [])];
    const egy = []; for (const x of r) { const p = egy[egy.length - 1]; if (p?.tores && p.cim === x.cim) { p.text += ' ' + x.text; p.tores = x.tores; } else egy.push({ ...x }); }
    return lapTisztit({ ...l, reszek: egy.map(x => { delete x.tores; return x; }) });
  });
}
export function lapokFigyel(FB, db, cb) { return FB.onSnapshot(FB.collection(db, LCOLL), s => cb(lapOsszerak(s.docs.map(d => ({ id: d.id, ...d.data() })))), e => { console.warn('hydralap', e); cb([]); }); }
export async function lapMent(FB, db, d, uid, ai) {
  const a = lapAdat(d), fej = { ...a, reszek: [] }, D = lapDarabol(a.reszek, bajt(JSON.stringify(fej)));
  const fo = { ...a, reszek: D[0], tobb: D.length - 1 };
  let id = d.id, regi = 0;
  if (id) { try { regi = (await FB.getDoc(FB.doc(db, LCOLL, id))).data()?.tobb || 0; } catch (_) {} await FB.updateDoc(FB.doc(db, LCOLL, id), { ...fo, szerkBy: uid, szerkAt: FB.serverTimestamp(), ...(ai ? { ai } : {}) }); }
  else id = (await FB.addDoc(FB.collection(db, LCOLL), { ...fo, by: uid, at: FB.serverTimestamp(), ai: ai || 'kezi' })).id;
  for (let i = 1; i < D.length; i++) await FB.setDoc(FB.doc(db, LCOLL, `${id}~${i}`), { szulo: id, resz: i, reszek: D[i], by: uid, at: FB.serverTimestamp() });
  for (let i = D.length; i <= regi; i++) await FB.deleteDoc(FB.doc(db, LCOLL, `${id}~${i}`)).catch(() => {});
  return id;
}
export async function lapTorol(FB, db, id) {
  let n = 0; try { n = (await FB.getDoc(FB.doc(db, LCOLL, id))).data()?.tobb || 0; } catch (_) {}
  for (let i = 1; i <= n; i++) await FB.deleteDoc(FB.doc(db, LCOLL, `${id}~${i}`)).catch(() => {});
  await FB.deleteDoc(FB.doc(db, LCOLL, id));
}
export async function lapokMind(FB, db) { return lapOsszerak((await FB.getDocs(FB.collection(db, LCOLL))).docs.map(d => ({ id: d.id, ...d.data() }))); }

/* a kérdéshez tartozó lapok lekérése (csak a találók töltődnek le: array-contains-any a kérdés szótöveire) – 2 percig gyorsítótárazva */
const lapGyors = new Map();
export async function lapokKerdeshez(FB, db, kerdes) {
  const q = kell(kerdes) ? kerdesKulcs(kerdes).slice(0, 30) : []; if (!q.length) return [];
  const k = q.slice().sort().join(','), g = lapGyors.get(k); if (g && Date.now() - g.t < 120e3) return g.l;
  let l = [];
  try {
    const s = await FB.getDocs(FB.query(FB.collection(db, LCOLL), FB.where('kw', 'array-contains-any', q))); const docs = s.docs.map(d => ({ id: d.id, ...d.data() }));
    for (const f of docs.filter(d => d.tobb > 0)) for (let i = 1; i <= f.tobb; i++) { const x = await FB.getDoc(FB.doc(db, LCOLL, `${f.id}~${i}`)); if (x.exists()) docs.push({ id: x.id, ...x.data() }); }
    l = lapOsszerak(docs);
  }
  catch (e) { console.warn('hydralap – lekérés:', e); }
  lapGyors.set(k, { t: Date.now(), l }); return l;
}
/* egy hosszú fejezetből a kérdéshez leginkább illő részek (eredeti sorrendben, a kihagyást „[…]” jelzi), legfeljebb max karakter */
export function kivonat(text, Q, max) {
  text = String(text || ''); if (text.length <= max) return text; if (max < 80) return '';
  const db = []; let cur = '';
  for (const bek of text.split(/\n+/)) {
    for (const m of bek.split(/(?<=[.!?…])\s+/)) { if (cur && cur.length + m.length > 350) { db.push(cur); cur = ''; } cur += (cur ? ' ' : '') + m; }
    if (cur) { db.push(cur); cur = ''; }
  }
  const P = db.map((t, i) => { const kw = new Set(kulcsok(t)); return { t, i, p: Q.filter(q => kw.has(q)).length }; });
  let n = 0; const kell = new Set();
  for (const x of [...P].sort((a, b) => b.p - a.p || a.i - b.i)) if (n + x.t.length + 7 <= max) { kell.add(x.i); n += x.t.length + 7; }
  if (!kell.size) return P.sort((a, b) => b.p - a.p || a.i - b.i)[0].t.slice(0, max - 1) + '…';
  let ki = '', el = -1; for (const x of P) if (kell.has(x.i)) { ki += (x.i > el + 1 ? (ki ? ' […] ' : '[…] ') : ki ? ' ' : '') + x.t; el = x.i; }
  return ki.slice(0, max);
}
/* ---------- note: a hosszú emlékek rövid kivonata ----------
   A közös gépek Hydrája írja (vagy kézzel a moderátor – azt a gép nem írja felül). noteH: a szöveg ujjlenyomata; ha a szöveg azóta
   változott, a note elavult: válaszhoz nem használjuk, a gép által írtat a közös gépek újraírják. Az eredeti emlék sosem változik. */
export const NOTE_MIN = 700, NOTE_MAX = 800;
export const noteHash = t => hasit(String(t || '')).toString(36);
export const noteFriss = m => !!m.note && m.noteH === noteHash(m.text);
export const noteKell = m => !m.olvadt && String(m.text || '').length >= NOTE_MIN && !m.noteKezi && !noteFriss(m);
/* a modell szövegéből: csak a forrással igazolható mondatok, legfeljebb ~500 karakter */
export function noteSzur(raw, text) {
  let ki = ''; for (const s of ismetlesVag(String(raw || '').replace(/^\s*(?:[-•#*]+|kivonat:)\s*/gim, '')).split(/(?<=[.!?])\s+|\n+/)) { const x = s.trim(); if (!x || !forrasban(x, text)) continue; if (ki && ki.length + x.length > 500) break; ki += (ki ? ' ' : '') + x; }
  return ki.length >= 20 && ki.length <= NOTE_MAX && ki.length < String(text).length * 0.75 ? ki : '';
}
/* az olvasandó szövegek: kevés szövegnél, összefoglalónál és mély gondolkodásnál (teljes) minden emlék egészben; különben a hosszúakból
   a note + a kérdéshez illő részletek (így ami a note-ból kimaradt, az is megvan, ha arról kérdeznek) */
export function olvasnivalo(used, kerdes, o = {}) {
  const T = used.map(aiSzoveg); if (o.teljes || T.reduce((s, t) => s + t.length, 0) <= (o.keves ?? 5200)) return { lista: T, rovid: 0 };
  const Q = kulcsok(kerdes); let rovid = 0;
  const lista = used.map((m, i) => {
    if (T[i].length < NOTE_MIN || !noteFriss(m)) return T[i];
    const db = T[i].split(/(?<=[.!?…])\s+/).filter(s => { const k = new Set(kulcsokMind(s)); return Q.some(q => egyezik(q, k)); }), v = [];
    let n = 0; for (const s of db) { if (n + s.length > 700) return T[i]; if (!m.note.includes(s)) { v.push(s); n += s.length; } }   // ha túl sok része ide illik, inkább az egészet
    const r = (m.szemelyes ? `${m.nev} mondta magáról: ` : '') + m.note + (v.length ? ' Részletek: ' + v.join(' […] ') : ''); if (r.length > T[i].length * 0.8) return T[i];
    rovid++; return r;
  });
  return { lista, rovid };
}
/* a válaszhoz: a legjobban illő lapok fejezetei (összefoglaló kérdésnél a teljes lap sorrendben), a megadott karakterkeretig.
   Vissza: { blokk, fedett: Set(emlékazonosítók, amiket a lapok már tartalmaznak), nevek } */
export function lapBlokk(lapok, kerdes, keret = 6000) {
  lapok = lapok.filter(l => l.ai !== 'neptun');   // a Neptun írta (régi) lapokat nem használjuk
  const Q = kerdesKulcs(kerdes); if (!Q.length || !lapok.length) return { blokk: '', fedett: new Set(), nevek: [] };
  const pont = l => { const kw = new Set(l.kw || []); let p = 0; for (const q of Q) if (kw.has(q)) p++; for (const q of kulcsok(l.nev || '')) if (Q.includes(q)) p += 2; return p; };
  const jo = lapok.map(l => ({ l, p: pont(l) })).filter(x => x.p >= 1).sort((a, b) => b.p - a.p || (a.l.id < b.l.id ? -1 : 1)).slice(0, 3);
  if (!jo.length) return { blokk: '', fedett: new Set(), nevek: [] };
  const mind = osszefoglaloE(kerdes); let blokk = '', maradt = keret; const fedett = new Set(), nevek = [];
  for (const { l } of jo) {
    const rp = r => { const kw = new Set(kulcsokMind(r.cim + ' ' + r.text)); return Q.filter(q => kw.has(q)).length; };
    const reszek = mind ? l.reszek || [] : (l.reszek || []).map((r, i) => ({ r, i, p: rp(r) })).filter(x => x.p > 0).sort((a, b) => b.p - a.p || a.i - b.i).map(x => x.r);
    const lista = reszek.length ? reszek : (l.reszek || []).slice(0, 2), fej = `\n[Témalap: ${l.nev}]\n`, hossz = r => r.cim.length + r.text.length + 5;
    let hely = maradt - fej.length, resz = '';
    const tesz = (r, max) => { const t = kivonat(r.text, Q, max - r.cim.length - 5); if (!t) return; const s = `## ${r.cim}\n${t}\n`; resz += s; hely -= s.length; };
    if (mind) {   // összefoglaló: minden fejezet jusson szóhoz – a rövidek egészben, a maradék hely a hosszúak közt oszlik el
      let h = hely, n = lista.length; const jut = new Map();
      for (const r of [...lista].sort((a, b) => hossz(a) - hossz(b))) { const x = Math.min(hossz(r), Math.floor(h / n--)); jut.set(r, x); h -= x; }
      for (const r of lista) if (jut.get(r) >= 120 || jut.get(r) === hossz(r)) tesz(r, Math.min(jut.get(r), hely));
    } else for (const [i, r] of lista.entries()) {   // célzott kérdés: a legjobban illők elöl; ami nem fér be egészben, abból a kérdéshez illő részek
      if (hely < 300) break;
      tesz(r, hossz(r) <= hely ? hossz(r) : Math.floor(hely * (i < lista.length - 1 ? 0.7 : 1)));
    }
    if (resz.length > 30) { blokk += fej + resz; maradt -= fej.length + resz.length; nevek.push(l.nev); for (const id of l.forras || []) fedett.add(id); }
    if (maradt < 300) break;
  }
  return { blokk: blokk ? '\nA közösség közös témalapjai (ezek a hiteles, ellenőrzött összefoglalók – ezekre támaszkodj elsősorban):' + blokk : '', fedett, nevek };
}

/* ---------- ⚖️ ellentmondás-keresés ----------
   Jelöltpárok modell nélkül: közös kulcsszavak (de nem duplikátum), és erősítő jelek – eltérő számok / évszámok,
   az egyikben tagadás, a másikban nem. A párokat utána a Hydra egyenként ítéli meg (ellentPrompt / ellentValasz). */
export const NEM_ELLENT = 'hgws_hydra_nemellent';
const TAGAD_RE = /(^|[^\p{L}])(nem|soha|nincs|nincsenek|sem|semmi|sosem|egyik\s+sem)(?![\p{L}])/iu;
const szamok = t => new Set((String(t).match(/\d+(?:[.,]\d+)?/g) || []).map(x => x.replace(',', '.')));
export const parKulcs = (a, b) => a < b ? a + '|' + b : b + '|' + a;
export function ellentJeloltek(mems, o = {}) {
  const n = o.n ?? 60, ki = o.ki || new Set(), F = kulcsok(o.fokusz || '');
  const l = mems.filter(m => !m.olvadt && m.text), kw = new Map(l.map(m => [m.id, new Set(m.kw || kulcsok(m.text))]));
  const fok = m => !F.length || F.some(f => kw.get(m.id).has(f) || ekezet(m.text).includes(ekezet(f)));
  const df = new Map(); for (const s of kw.values()) for (const w of s) df.set(w, (df.get(w) || 0) + 1);
  const idx = new Map(); for (const m of l) for (const w of kw.get(m.id)) if (df.get(w) <= Math.max(8, l.length * 0.15)) (idx.get(w) || idx.set(w, []).get(w)).push(m);
  const byId = new Map(l.map(m => [m.id, m])), latott = new Set(), ki2 = [];
  for (const lista of idx.values()) for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
    const a = lista[i], b = lista[j], pk = parKulcs(a.id, b.id); if (latott.has(pk) || ki.has(pk)) continue; latott.add(pk);
    if (F.length && !(fok(a) && fok(b))) continue;
    const x = kw.get(a.id), y = kw.get(b.id); let k = 0; for (const w of x) if (y.has(w)) k++;
    const jac = k / Math.max(1, x.size + y.size - k); if (k < 2) continue;
    const sa = szamok(a.text), sb = szamok(b.text);
    const szam = sa.size && sb.size && ([...sa].some(v => !sb.has(v)) || [...sb].some(v => !sa.has(v))) ? 0.5 : 0;
    const tag = TAGAD_RE.test(a.text) !== TAGAD_RE.test(b.text) ? 0.35 : 0;
    if (jac >= 0.8 && !szam && !tag) continue;   // ez duplikátum, nem ellentmondás
    ki2.push({ a: byId.get(a.id), b: byId.get(b.id), p: jac + szam + tag + Math.min(0.2, ((a.k || {})[b.id] || 0) * 0.2) });
  }
  return ki2.sort((p, q) => q.p - p.p || (parKulcs(p.a.id, p.b.id) < parKulcs(q.a.id, q.b.id) ? -1 : 1)).slice(0, n);
}
export const ellentPrompt = (a, b) => `Két állítás egy közös emlékezetből:\nA: „${String(a).slice(0, 1500)}”\nB: „${String(b).slice(0, 1500)}”\n\nEllentmond egymásnak a kettő – vagyis nem lehet egyszerre mindkettő igaz (pl. más szám, más név, más időpont ugyanarra, vagy az egyik tagadja, amit a másik állít)? Ha csak mást mondanak, vagy kiegészítik egymást, az NEM ellentmondás.\nVálasz pontosan így: „IGEN: <egy rövid mondat, miben mondanak ellent>” vagy „NEM”.`;
export function ellentValasz(out) {
  const s = String(out || '').trim().replace(/^[„"*\s]+/, '');
  const m = s.match(/^igen\b[\s:.,–-]*(.*)$/is); if (!m) return null;
  return (m[1] || '').split('\n')[0].replace(/[”"*]+$/, '').trim().slice(0, 240) || 'Ellentmondanak egymásnak';
}
/* gyors javítás eltérő számnál / évszámnál: ha a két emlékben pontosan egy-egy szám tér el, az egyik a másikéra írható át */
export function szamElteres(a, b) {
  const sa = szamok(a), sb = szamok(b), x = [...sa].filter(v => !sb.has(v)), y = [...sb].filter(v => !sa.has(v));
  return x.length === 1 && y.length === 1 ? { a: x[0], b: y[0] } : null;
}
export function szamCsere(text, regi, uj) {
  const re = new RegExp('(?<![\\d.,])' + regi.replace(/\./g, '[.,]') + '(?![\\d]|[.,]\\d)', 'g');
  return String(text).replace(re, uj);
}

/* ---------- visszakérdezés bizonytalan emléknél ----------
   Ha a modell nem biztos egy megjegyzendő tényben, „KÉRDÉS: …”-t ír; a kérdés a válasz alá kerül, és a felhasználó következő
   üzenete (30 percen belül, ugyanabban a szálban / csatornában) a tisztázás: abból születik (vagy nem) az emlék. */
export const FUGGO_MS = 30 * 60e3;
const FUGGO = new Map();
export function visszakerdes(t) {
  const m = String(t || '').match(/k[eé]rd[eé]s\s*:\s*(.+)/i); if (!m) return null;
  let k = m[1].split('\n')[0].replace(/^["„'“*]+|["”'“*]+$/g, '').trim();
  if (k.length < 8) return null; if (k.length > 220) k = k.slice(0, 218).replace(/\s+\S*$/, '') + '…';
  return /[?…]$/.test(k) ? k : k + '?';
}
export function fuggoBeallit(kulcs, o) { FUGGO.set(kulcs, { ...o, at: Date.now() }); }
export function fuggoVan(kulcs) { const f = FUGGO.get(kulcs); if (f && Date.now() - f.at > FUGGO_MS) FUGGO.delete(kulcs); return FUGGO.has(kulcs); }
export function fuggoVesz(kulcs) { if (!fuggoVan(kulcs)) return null; const f = FUGGO.get(kulcs); FUGGO.delete(kulcs); return f; }

/* 📝 Jegyezd meg kapcsoló (Hydra oldal + közösségi cset, közös beállítás): bekapcsolva minden elküldött üzenet elé
   „Ezt jegyezd meg: ” kerül (ha nem eleve ilyen kérés) */
export const JEGYEZ = 'hgws_hydra_jegyez', JEGYEZ_ELO = 'Ezt jegyezd meg: ';
export const jegyez = () => { try { return localStorage.getItem(JEGYEZ) === '1'; } catch (_) { return false; } };
export const jegyezAllit = on => { try { localStorage.setItem(JEGYEZ, on ? '1' : '0'); } catch (_) {} };
export const jegyezElo = t => !t || KERT_RE.test(t) ? t : JEGYEZ_ELO + t;

/* ---------- 🎲 kitalálás, ha kevés az emlék ----------
   Kérdésnél megnézi, hány emlékben szerepel ténylegesen a kérdés lényege (a legritkább tartalmas szó / név).
   bő (≥ 3): az emlékekből válaszol, nem talál ki · kevés (1–2) / nincs (0): a hiányzó részleteket kitalálhatja (a meglévő emlékekkel összhangban).
   A kitalált válaszból nem lesz automatikusan emlék – csak 👍-ra vagy „jegyezd meg”-re. */
export const KIT_BO = 3;
const KERDO_RE = /\?\s*$|^\s*(mi|mit|mik|ki|kik|kit|kinek|mikor|hol|honnan|hova|hogyan|miért|milyen|melyik|mennyi|hány|mesélj|meséld|mondd el|írd le|ismered|tudsz|tudod|van(?:nak)?)(?![\p{L}])/iu;
const LENYEG_STOP = /^(spekul|talal|kital|kepze|fanta|tippe|gondo|kreat|mukod|tortent|csinal|mesel|mondd|mondj|kicso|tudsz|tudod|ismer|valam|lehet|milye|melyi|hogya|miert|mikor|honna|torte|dolog|szeri|gondo|hydra|neptu|harma)/;
const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
export const kerdesE = t => KERDO_RE.test(String(t || '').replace(/@\S+/g, ' ').trim());
/* kifejezett kérés: „spekulálj”, „találj ki”, „képzeld el”, „fantáziálj”, „találgass”, „mi lenne ha…” stb. → mindenképp kitalál, bátrabban és hosszabban */
const SPEKUL_RE = /(?:^|[^\p{L}])(spekul\p{L}*|tal[aá]l(?:j|d|jatok)\s+ki|ki\s*tal[aá]l(?:j|d|hatod|hatsz|n[aá]l)\p{L}*|k[eé]pzeld?\s+el|k[eé]pzelj\p{L}*|fant[aá]zi[aá]l\p{L}*|gondold?\s+ki|tal[aá]lgass\p{L}*|tippel(?:j|d)\p{L}*|mi\s+lenne,?\s+ha|mi\s+lett\s+volna,?\s+ha|eszel(?:j|d)\s+ki|agyal(?:j|d)\s+ki|kreat[ií]vkodj|sz[oő]j\p{L}*\s+t[oö]rt[eé]net|[ií]rj\s+(?:egy\s+)?(?:t[oö]rt[eé]netet|legend[aá]t|mes[eé]t)|feltal[aá]l(?:j|d))(?![\p{L}])/iu;
export const spekulKert = t => SPEKUL_RE.test(String(t || '').replace(/@\S+/g, ' '));
export function lefedettseg(mems, kerdes) {
  const q = String(kerdes || '').replace(/@\S+/g, ' ');
  if (kertEmlek(q)) return null;
  if (spekulKert(q)) { const L0 = (() => { try { return lefedettsegBelso(mems, q, true); } catch (_) { return null; } })(); return { szint: 'kert', szo: L0?.szo || '', db: L0?.db ?? 0 }; }
  if (!kerdesE(q) || osszefoglaloE(q)) return null;
  return lefedettsegBelso(mems, q);
}
function lefedettsegBelso(mems, q, nyers = false) {
  const szavak = [...new Set((q.match(/[\p{L}\d-]+/gu) || []).filter(w => w.length >= 5 || (/^\p{Lu}/u.test(w) && w.length >= 3)))];
  const jel = szavak.map(w => ({ w, s: kulcsok(w)[0] })).filter(x => x.s && x.s.length >= 3 && !LENYEG_STOP.test(x.s));
  if (!jel.length) return null;
  const T = mems.filter(m => !m.olvadt).map(m => ({ t: nrm(m.text), kw: new Set(m.kw || []) }));
  const benne = (m, x) => m.kw.has(x.s) || m.t.includes(nrm(x.w)) || m.t.includes(x.s);
  if (jel.length >= 2 && T.some(m => jel.every(x => benne(m, x)))) return { szint: 'bo', szo: jel[0].w, db: KIT_BO };   // van emlék, ami a kérdés minden lényeges szavát tartalmazza
  // a lényeg: a nevek (nagybetűs, nem mondatkezdő szavak) közül a legritkább; ha nincs név, a legritkább tartalmas szó
  const elso = (q.trim().match(/^[\p{L}\d-]+/u) || [''])[0];
  const nevek = jel.filter(x => /^\p{Lu}/u.test(x.w) && x.w !== elso), alap = nevek.length ? nevek : jel;
  const l = alap.map(x => ({ ...x, db: T.filter(m => benne(m, x)).length })).sort((a, b) => a.db - b.db || b.w.length - a.w.length);
  const f = l[0];
  return { szint: f.db >= KIT_BO ? 'bo' : f.db ? 'keves' : 'nincs', szo: f.w, db: f.db };
}
export function kitalalUtasitas(L, szo = 220) {
  if (!L || L.szint === 'bo') return '';
  const hossz = ` A kitalált rész legyen részletes és kidolgozott: legalább kb. ${szo} szó${szo >= 400 ? ', több bekezdésben' : ''} – ne intézd el 1–2 mondattal.`;
  if (L.szint === 'kert') return ` A felhasználó kifejezetten azt kérte, hogy spekulálj / találj ki${L.szo ? ` („${L.szo}”)` : ''}: ami az emlékekben áll, azt tartsd meg tényként, de a hiányzó részeket bátran, ötletesen és a világhoz illően találd ki – ellentmondás nélkül. Ne kérj elnézést, ne mondd, hogy nem tudod.` + hossz;
  return (L.szint === 'keves'
    ? ` Erről („${L.szo}”) csak kevés emléked van. Ami az emlékekben áll, azt tartsd meg tényként, a hiányzó részleteket viszont nyugodtan találd ki magadtól – a meglévő emlékekkel és a világgal összhangban, ellentmondás nélkül. Ne mondd, hogy nem tudod.`
    : ` Erről („${L.szo}”) még nincs emléked. Ne mondd, hogy nem tudod: találj ki egy érdekes, a világhoz és a többi emlékhez illő választ magadtól, ellentmondás nélkül.`) + hossz;
}
export const kitalalLepes = (L, nev = '') => L && L.szint !== 'bo' ? (L.szint === 'kert' ? `Spekulálást kértél – kitalálom${nev ? ` (képzelet: ${nev})` : ''}` : L.szint === 'keves' ? `Keveset tudok erről: „${L.szo}” (${L.db} emlék) – a hiányzó részleteket kitalálom` : `Nincs emlékem erről: „${L.szo}” – kitalálom`) : '';
