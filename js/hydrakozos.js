/* Közös gépek – a béta tesztelők „beadhatják” a gépük teljesítményét: a böngészőjük betölti a Hydrát, és megválaszolja
   mások kérdéseit (telefonról, gyenge gépről). Hogy a Firestore-keretet kíméljük, nincs folyamatos (szavankénti) írás:
   kérésenként 4 írás – a kérdés, a lefoglalás, a kész válasz, végül a kérdező törli a kérést.
   hydragep/{uid}: jelenlét (percenként szívverés) · hydrareq/{id}: a kérés (st: var → fut → kesz | hiba) */
const GEP = 'hydragep', KER = 'hydrareq', CFG = 'hydracfg';
export const ONLINE_MS = 12 * 60e3, SZIV_MS = 5 * 60e3,   // szívverés ritkábban: minden írás minden nyitott Hydra oldalon olvasásnak számít
  VAR_MS = 20e3, MAX_MS = 6 * 60e3, ELAVULT_MS = 3 * 60e3;

/* a béta címkék azonosítói (a szabályok ezzel ellenőrzik, ki oszthat meg) – a moderátorok kliense tartja szinkronban */
export async function betaSzinkron(FB, db) {
  try {
    const s = await FB.getDocs(FB.collection(db, 'tags')), ids = s.docs.filter(d => /b[eé]ta/i.test(d.data().name || '')).map(d => d.id).sort();
    const c = await FB.getDoc(FB.doc(db, CFG, 'beta')), volt = (c.exists() ? c.data().tags || [] : []).slice().sort();
    if (JSON.stringify(ids) !== JSON.stringify(volt)) await FB.setDoc(FB.doc(db, CFG, 'beta'), { tags: ids });
  } catch (e) { console.warn('hydracfg/beta', e); }
}
/* béta tesztelő-e (a profil címkéi közül valamelyik neve „béta”) */
export async function betaE(FB, db, tags = []) {
  if (!tags.length) return false;
  try { const s = await FB.getDocs(FB.collection(db, 'tags')); return s.docs.some(d => tags.includes(d.id) && /b[eé]ta/i.test(d.data().name || '')); } catch (_) { return false; }
}

/* az online megosztó gépek (szívverés az elmúlt 3 percben) – cb([{ uid, nev, n }]) */
export function gepekFigyel(FB, db, cb) {
  let l = [];
  const kuld = () => cb(l.filter(g => g.on && Date.now() - g.atMs < ONLINE_MS));
  const off = FB.onSnapshot(FB.collection(db, GEP), s => { l = s.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { uid: d.id, ...x, atMs: x.at?.toMillis?.() || Date.now() }; }); kuld(); }, e => { console.warn('hydragep', e); cb([]); });
  const t = setInterval(kuld, 30e3);
  return () => { off(); clearInterval(t); };
}

/* kérdező: elküldi a kérést, és megvárja a kész választ. null, ha 20 mp alatt senki nem vállalta, vagy hiba / időtúllépés volt
   d: { uid, nev, q, hist: [{ role, content }], mely, tilt, dupla, melyB } · o.felvette(nev): egy gép elvállalta */
// o.id: egy korábban feladott kérés (újratöltés előttről) – azt várja tovább; o.feladva(id): a kérés azonosítója
export async function ker(FB, db, d, o = {}) {
  const ref = o.id ? FB.doc(db, KER, o.id) : await FB.addDoc(FB.collection(db, KER), {
    uid: d.uid, nev: String(d.nev || '').slice(0, 40), q: String(d.q).slice(0, 4000),
    hist: (d.hist || []).slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 1500) })),
    mely: !!d.mely, tilt: (d.tilt || []).slice(0, 20).map(x => String(x).slice(0, 60)), dupla: d.dupla === true ? 2 : Math.max(1, Math.min(16, +d.dupla || 1)), melyB: d.melyB || {}, v: d.v === '1.2' ? '1.2' : '1.1', st: 'var', at: FB.serverTimestamp() });
  if (!o.id) o.feladva?.(ref.id);
  return new Promise(res => {
    let felvett = false, kesz = false, off = () => {};
    const vege = x => { if (kesz) return; kesz = true; clearTimeout(t1); clearTimeout(t2); off(); FB.deleteDoc(ref).catch(() => {}); res(x); };
    // időtúllépéskor előbb megnézi a kérés valódi állapotát: háttérbe tett telefonon az óra lejárhat, mielőtt a kész válasz megérkezne
    const lejart = async veg => {
      if (kesz) return; let x = null; try { const s = await FB.getDoc(ref); x = s.exists() ? s.data() : null; } catch (_) {}
      if (kesz) return; if (x?.st === 'kesz') return jott(x); if (veg || x?.st !== 'fut') return vege(null);
      if (!felvett) { felvett = true; o.felvette?.(x.hostNev || 'egy közös gép'); }
    };
    const t1 = setTimeout(() => { if (!felvett) lejart(false); }, o.varMs || VAR_MS);
    const t2 = setTimeout(() => lejart(true), o.maxMs || MAX_MS);
    const jott = x => vege({ text: x.answer || '', gond: x.gond || [], mem: x.mem || [], host: x.hostNev || '' });
    o.jel?.addEventListener?.('abort', () => vege({ megallitva: true, text: '', gond: [], mem: [] }));   // ⏹ a kérdező megállította
    off = FB.onSnapshot(ref, s => {
      const x = s.data(); if (!x) { if (o.id && !s.metadata?.fromCache) vege(null); return; }
      if (o.id && x.st === 'var' && Date.now() - (x.at?.toMillis?.() || Date.now()) > ELAVULT_MS - 20e3) return vege(null);   // ezt már senki nem veszi fel: új kérés kell
      if (x.st === 'fut' && !felvett) { felvett = true; o.felvette?.(x.hostNev || 'egy közös gép'); }
      if (x.st === 'kesz') jott(x);
      if (x.st === 'hiba') vege(null);
    }, () => vege(null));
  });
}

/* szigorú „Közös gép” (telefon): addig vár, amíg egy közös gép meg nem válaszolja – sosem ad vissza null-t, hogy „akkor itt”.
   o: { online() → hány gép elérhető, ker({ id, varMs, maxMs, felvette }) → mint a ker(), lep(szöveg), allj() → leállították, id, szunet(), ritmus }
   Vissza: a válasz | { megallitva } | { hiba } (3 sikertelen próbálkozás után) */
export async function kerVarva(o) {
  let hibak = 0, id = o.id || null, irt = ''; const lep = s => { if (s !== irt) { irt = s; o.lep?.(s); } }, alszik = async ms => { for (const v = Date.now() + ms; Date.now() < v && !o.allj(); ) await new Promise(r => setTimeout(r, 400)); };
  while (!o.allj()) {
    await o.szunet?.(); if (o.allj()) break;
    const n = id ? 1 : await o.online(); if (o.allj()) break;
    if (!n) { lep('Várok, hogy legyen online közös gép…'); await alszik(o.ritmus || 2000); continue; }
    lep(id ? 'Visszacsatlakozom a sorhoz…' : `Sorban állok a közös gépnél (${n} online)…`);
    let felvett = false, r = null;
    try { r = await o.ker({ id, varMs: ELAVULT_MS - 10e3, maxMs: 12 * 60e3, felvette: nev => { felvett = true; irt = ''; o.felvette?.(nev); } }); } catch (e) { console.warn('közös gép:', e); felvett = true; }
    if (r?.text || r?.megallitva) return r;
    const volt = id; id = null;
    if (felvett) { if (++hibak >= 3) return { hiba: true }; irt = ''; }   // elvállalta, de nem sikerült – újra, legfeljebb háromszor
    if (!volt) await alszik(felvett ? 5000 : 1000);
  }
  return { megallitva: true };
}
/* megosztó: szívverés + a várakozó kérések felvétele, egyszerre egy. gen(kérés) → { text, gond, mem }
   onAllapot({ n, fut }) – hány kérést válaszolt meg, épp dolgozik-e. Vissza: leállító függvény */
/* ver(): melyik Hydra fut ezen a gépen ('1.1' | '1.2') – az 1.2-es gép az 1.1-es kéréseket is vállalja, fordítva nem */
export function adoIndit(FB, db, me, gen, onAllapot = () => {}, ver = () => '1.1') {
  let all = false, fut = false, n = 0, var_ = [];
  const sziv = on => FB.setDoc(FB.doc(db, GEP, me.uid), { nev: String(me.name || '').slice(0, 40), at: FB.serverTimestamp(), on, n, v: ver() })
    .then(() => { szivOk = Date.now(); if (!all) onAllapot({ hiba: '' }); }, e => { console.warn('hydragep', e); if (!all) onAllapot({ hiba: e?.code || 'hiba' }); });   // ha a jelzés nem megy fel, a gépet senki nem látja – ezt a megosztó is tudja meg
  let szivOk = 0; sziv(true); const t = setInterval(() => sziv(true), SZIV_MS);
  // alvásból / hálózatkiesésből visszatérve azonnal jelez, nem csak a következő körben
  const vissza = () => { if (!all && !document.hidden && Date.now() - szivOk > SZIV_MS) sziv(true); };
  document.addEventListener('visibilitychange', vissza); addEventListener('online', vissza);
  const pump = async () => {
    if (all || fut) return;
    const x = var_.find(r => Date.now() - r.atMs < ELAVULT_MS && (r.v !== '1.2' || ver() === '1.2')); if (!x) return;
    fut = true; onAllapot({ n, fut });
    let nyert = false;
    // lefoglalás: a szabály csak 'var' állapotból engedi – ha egy másik gép megelőzött, az írás elutasítva (nem a miénk)
    try { await FB.updateDoc(FB.doc(db, KER, x.id), { st: 'fut', host: me.uid, hostNev: String(me.name || '').slice(0, 40), claimAt: FB.serverTimestamp() }); nyert = true; }
    catch (e) { if (e?.code !== 'permission-denied') console.warn('hydrareq – lefoglalás:', e); }
    if (nyert) {
      try {
        const r = await gen({ id: x.id, ...x });
        await FB.updateDoc(FB.doc(db, KER, x.id), { st: r?.text ? 'kesz' : 'hiba', answer: String(r?.text || '').slice(0, 20000), gond: (r?.gond || []).slice(0, 14).map(s => String(s).slice(0, 140)), mem: (r?.mem || []).slice(0, 8), doneAt: FB.serverTimestamp() });
        if (r?.text) n++;
      } catch (e) { console.warn('hydrareq – válasz:', e); try { await FB.updateDoc(FB.doc(db, KER, x.id), { st: 'hiba', doneAt: FB.serverTimestamp() }); } catch (_) {} }
    }
    var_ = var_.filter(r => r.id !== x.id);
    fut = false; onAllapot({ n, fut }); if (nyert) sziv(true);
    pump();
  };
  const off = FB.onSnapshot(FB.query(FB.collection(db, KER), FB.where('st', '==', 'var')), s => {
    var_ = s.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, atMs: x.at?.toMillis?.() || Date.now() }; }).sort((a, b) => a.atMs - b.atMs);
    pump();
  }, e => console.warn('hydrareq', e));
  return () => { all = true; clearInterval(t); off(); document.removeEventListener('visibilitychange', vissza); removeEventListener('online', vissza); sziv(false); };
}
/* egyszeri lekérdezés (a cset ezt használja – nem figyel folyamatosan, hogy kímélje az olvasási keretet), 60 mp-ig gyorsítótárazva */
let gyors = { t: 0, l: [] };
export async function gepekMost(FB, db) {
  if (Date.now() - gyors.t < 60e3) return gyors.l;
  try { const s = await FB.getDocs(FB.collection(db, GEP)); gyors = { t: Date.now(), l: s.docs.map(d => ({ uid: d.id, ...d.data() })).filter(g => g.on && Date.now() - (g.at?.toMillis?.() || 0) < ONLINE_MS) }; }
  catch (e) { console.warn('hydragep', e); gyors = { t: Date.now(), l: [] }; }
  return gyors.l;
}
