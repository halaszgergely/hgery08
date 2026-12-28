/* HGWS – Hydra 8 Csepp: a böngészőben futó, kis „AI”. Közös a Hydra oldalnak (eszkozok/hydra/fo.js) és a közösségi csetnek (js/app.js, @Hydra).
   Az EuroLLM 1.7B (wllama) – nincs tartalék válaszoló: ha a modell nem indul, nem válaszol helyette semmi. */
export const WLLAMA_VER = '4.0.0';
// a Hydra: Qwen3.5-2B (Heretic, kioldott) – gépen és telefonon ugyanaz
export const KIS_MODELL = { repo: 'jordanwoodson/Qwen3.5-2B-heretic-GGUF', file: 'Qwen3.5-2B-heretic-Q4_K_M.gguf', mb: 1200, nev: 'Qwen3.5-2B' };
export const KIS_MOBIL = KIS_MODELL;
// Hydra 1.2: Qwen3.5-4B (Heretic) – csak gépen fut helyben (telefonon a közös gépeken keresztül érhető el)
export const UJ_MODELL = { repo: 'mradermacher/Qwen3.5-4B-heretic-i1-GGUF', file: 'Qwen3.5-4B-heretic.i1-Q4_K_M.gguf', mb: 2800, nev: 'Qwen3.5-4B' };
const VER = 'hgws_hydra_ver';
/* a választott Hydra-változat ('1.1' | '1.2'); helyben csak gépen fut az 1.2 */
export const hydraValasztott = () => { try { return localStorage.getItem(VER) === '1.2' ? '1.2' : '1.1'; } catch (_) { return '1.1'; } };
/* a Hydra 1.2 csak videókártyán (WebGPU) elég gyors: ha nincs használható, vagy a betöltés processzorra esett vissza, az 1.1 fut helyette
   (a böngésző megjegyzi; a menüben az 1.2-t újra kiválasztva újrapróbálja) */
let gpuOk = null;
const gpuP = (async () => { try { gpuOk = !!(await navigator.gpu?.requestAdapter?.()); } catch (_) { gpuOk = false; } return gpuOk; })();
export const gpuVan = () => gpuP;
const LASSU12 = 'hgws_hydra_12lassu';
const lassu12 = () => { try { return localStorage.getItem(LASSU12) === '1'; } catch (_) { return false; } };
export const v12 = () => hydraValasztott() === '1.2' && !mobil() && (eszkoz() === 'cpu' || (gpuOk !== false && !lassu12()));
export const v12Lassu = () => hydraValasztott() === '1.2' && !mobil() && (gpuOk === false || lassu12());
export const v12Gpu = () => gpuOk !== false;
export function v12Ujra() { try { localStorage.removeItem(LASSU12); } catch (_) {} }
let holFut = '', megj = '';
/* hol fut a betöltött modell ('videókártyán' | 'processzoron'), és az egyszeri megjegyzés (pl. hogy az 1.2 helyett az 1.1 fut) */
export const hol = () => holFut;
export const megjegyzes = () => { const m = megj; megj = ''; return m; };
export async function verAllit(v) { try { localStorage.setItem(VER, v === '1.2' ? '1.2' : '1.1'); } catch (_) {} if (w && (wTip === 'hydra' || wTip === 'hydra12') && wTip !== kulcs('hydra')) { const r = w; w = null; wTip = null; try { await r.exit(); } catch (_) {} } }
/* a betöltött példány kulcsa: a Hydra 1.1 és 1.2 külön modell */
const kulcs = (tip = 'hydra') => tip === 'hydra' && v12() ? 'hydra12' : tip;
// Harmat: a Hydra régi verziója (EuroLLM-1.7B) – választható; telefonon a kisebb (3 bites) változata
export const REGI_MODELL = { repo: 'mradermacher/EuroLLM-1.7B-Instruct-GGUF', file: 'EuroLLM-1.7B-Instruct.Q4_K_M.gguf', mb: 1000, nev: 'EuroLLM-1.7B' };
export const REGI_MOBIL = { repo: 'QuantFactory/EuroLLM-1.7B-Instruct-GGUF', file: 'EuroLLM-1.7B-Instruct.Q3_K_M.gguf', mb: 880, nev: 'EuroLLM-1.7B' };
const REGI = 'hgws_hydra_regi';
export const regi = () => { try { return localStorage.getItem(REGI) === '1'; } catch (_) { return false; } };
/* melyik modell: tip 'harmat' (a régi) / 'hydra' (a mostani) – ha nincs megadva, a Hydra oldalon választott */
const harmatE = tip => tip ? tip === 'harmat' : regi();
/* a Qwen „gondolkodó” blokkja (<think>…</think>) nem része a válasznak; a még le nem zárt blokk sem látszik */
export const gondolatNelkul = t => String(t || '').replace(/<think>[\s\S]*?(?:<\/think>|$)/g, '').replace(/^\s*<\/think>/, '').trimStart();
// rövid és egyszerű: a kis modell a hosszú, „meta” utasítást hajlamos szó szerint visszamondani
export const HOSSZ_SZABALY = 'Alapból tömören válaszolj (néhány mondat), de ha a felhasználó hosszabbat vagy részletesebbet kér (történet, vers, magyarázat, lista), írj annyit, amennyi kell. ';
export const HYDRA_PROMPT = 'Hydra vagy, a HGWS közösség barátságos AI-ja. Bármilyen témában szabadon, közvetlenül válaszolsz, kitérés és kioktatás nélkül, magyarul. ' + HOSSZ_SZABALY;
  + 'Háttértudás: a HGWS öntözőrendszerekkel és PLC-vezérléssel foglalkozik. Szilárd a HGWS vicces ősellensége, akit szívesen ugratsz.';

/* ---------- a közösségi cset válasza ----------
   Ha a modell még nincs letöltve, a cset előbb rákérdez (~1 GB); nem letöltve, rábólintás nélkül nem válaszol. */
const BASE = `https://cdn.jsdelivr.net/npm/@wllama/wllama@${WLLAMA_VER}/esm/`;
// fut-e a kis modell ezen a gépen: telefonon is (lassabban), csak a nagyon kevés memóriás eszközökön nem
export const mobil = () => !!(navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''));
export const futhat = () => typeof WebAssembly === 'object' && !!navigator.storage?.getDirectory && (navigator.deviceMemory || 4) >= 3;
const eros = futhat;
let lib = null, w = null, nincs = false;
// összeomlás után a modult is frissen töltjük be („please reload the module”)
let libSo = '';
const libLoad = () => lib || (lib = import(BASE + 'index.js' + libSo).catch(e => { lib = null; throw e; }));
/* ---------- 📁 saját mappa a modelleknek (opcionális; gépen Chrome / Edge – File System Access API) ----------
   Ha be van állítva, a modellfájlok oda töltődnek le (bármelyik meghajtó), és onnan töltődnek be; különben a böngésző tárában maradnak.
   A mappa kezelője IndexedDB-ben marad meg; új munkamenetben a böngésző egy kattintással újra engedélyt kér. */
export const mappaTamogatott = () => typeof window !== 'undefined' && 'showDirectoryPicker' in window && !mobil();
const idb = () => new Promise((r, j) => { const q = indexedDB.open('hgws_hydra_fs', 1); q.onupgradeneeded = () => q.result.createObjectStore('h'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
const idbGet = async k => { const d = await idb(); return new Promise(r => { const q = d.transaction('h').objectStore('h').get(k); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); }); };
const idbSet = async (k, v) => { const d = await idb(); return new Promise(r => { const t = d.transaction('h', 'readwrite'); v == null ? t.objectStore('h').delete(k) : t.objectStore('h').put(v, k); t.oncomplete = () => r(); t.onerror = () => r(); }); };
let mappaH;   // undefined: még nem olvastuk; null: nincs
async function mappa() { if (mappaH === undefined) { try { mappaH = mappaTamogatott() ? await idbGet('dir') : null; } catch (_) { mappaH = null; } } return mappaH; }
export async function mappaAllapot() {
  const h = await mappa(); if (!h) return { van: false };
  let engedely = 'prompt'; try { engedely = await h.queryPermission({ mode: 'readwrite' }); } catch (_) {}
  return { van: true, nev: h.name, engedely };
}
export async function mappaValaszt() { const h = await window.showDirectoryPicker({ id: 'hydra-modellek', mode: 'readwrite' }); mappaH = h; try { await idbSet('dir', h); } catch (e) { console.warn('mappa megjegyzése:', e); } const r = w; w = null; wTip = null; try { await r?.exit(); } catch (_) {} return h.name; }
export async function mappaKi() { await idbSet('dir', null); mappaH = null; const r = w; w = null; wTip = null; try { await r?.exit(); } catch (_) {} }
/* engedély kérése – csak felhasználói kattintásból / küldésből hívható (a böngésző különben nem kérdez) */
export async function mappaEngedely() { const h = await mappa(); if (!h) return true; try { if (await h.queryPermission({ mode: 'readwrite' }) === 'granted') return true; return (await h.requestPermission({ mode: 'readwrite' })) === 'granted'; } catch (_) { return false; } }
async function mappaAktiv() { const h = await mappa(); if (!h) return null; try { return (await h.queryPermission({ mode: 'readwrite' })) === 'granted' ? h : null; } catch (_) { return null; } }
async function mappaFajl(f) { const h = await mappaAktiv(); if (!h) return null; try { const fh = await h.getFileHandle(f); const x = await fh.getFile(); return x.size > 1e6 ? x : null; } catch (_) { return null; } }
/* letöltés közvetlenül a mappába (ideiglenes névvel, a végén átnevezve – félbeszakadt letöltés nem számít késznek) */
async function mappaLetolt(M, prog) {
  const h = await mappaAktiv(); if (!h) throw new Error('Nincs engedély a mappához');
  const r = await fetch(`https://huggingface.co/${M.repo}/resolve/main/${M.file}`); if (!r.ok || !r.body) throw new Error('letöltés: ' + r.status);
  const ossz = +r.headers.get('content-length') || M.mb * 1048576, tmp = M.file + '.letoltes';
  const fh = await h.getFileHandle(tmp, { create: true }), ws = await fh.createWritable(), rd = r.body.getReader(); let n = 0;
  try { for (;;) { const { done, value } = await rd.read(); if (done) break; await ws.write(value); n += value.length; prog?.({ loaded: n, total: ossz }); } await ws.close(); }
  catch (e) { try { await ws.abort(); } catch (_) {} try { await h.removeEntry(tmp); } catch (_) {} throw e; }
  if (fh.move) await fh.move(M.file); else { const x = await (await h.getFileHandle(M.file, { create: true })).createWritable(); await x.write(await fh.getFile()); await x.close(); await h.removeEntry(tmp); }
}
async function tarban(tip) {
  try {
    if (await mappaAktiv()) {   // saját mappa: ami ott van, az számít letöltöttnek
      const okm = async f => !!(await mappaFajl(f));
      if (harmatE(tip)) return (await okm(REGI_MODELL.file)) ? REGI_MODELL : (await okm(REGI_MOBIL.file)) ? REGI_MOBIL : null;
      if (v12()) return (await okm(UJ_MODELL.file)) ? UJ_MODELL : null;
      return (await okm(KIS_MODELL.file)) ? KIS_MODELL : null;
    }
    const { CacheManager } = await libLoad();
    const l = await new CacheManager().list(), ok = f => l.some(e => e.name.endsWith(f) && (!e.metadata?.originalSize || e.size === e.metadata.originalSize));
    if (harmatE(tip)) return ok(REGI_MODELL.file) ? REGI_MODELL : ok(REGI_MOBIL.file) ? REGI_MOBIL : null;
    if (v12()) return ok(UJ_MODELL.file) ? UJ_MODELL : null;
    return ok(KIS_MODELL.file) ? KIS_MODELL : null;
  } catch (_) { return null; }
}
/* ---------- letöltött modellek (a böngésző tárában, OPFS) – listázás és kézi törlés ---------- */
const ISMERT = () => [[KIS_MODELL, 'Hydra 1.1'], [UJ_MODELL, 'Hydra 1.2'], [REGI_MODELL, 'Harmat'], [REGI_MOBIL, 'Harmat (telefonos)']];
export async function letoltottek() {
  const ki = [], h = await mappaAktiv();
  if (h) for await (const [nev, e] of h.entries()) { if (e.kind !== 'file' || !/\.gguf$/i.test(nev)) continue; const f = await e.getFile(), m = ISMERT().find(([x]) => nev === x.file); ki.push({ name: 'mappa:' + nev, size: f.size, nev: (m ? m[1] : nev) + ' 📁', modell: m ? m[0].nev : '', kesz: true, mappa: true }); }
  const { CacheManager } = await libLoad(), l = await new CacheManager().list();
  return [...ki, ...(await letoltottekTar(l))];
}
async function letoltottekTar(l) {
  return l.map(e => { const m = ISMERT().find(([x]) => e.name.endsWith(x.file)); return { name: e.name, size: e.size || 0, nev: m ? m[1] : e.name.replace(/^.*?([^/_]+\.gguf)$/, '$1'), modell: m ? m[0].nev : '', kesz: !e.metadata?.originalSize || e.size === e.metadata.originalSize }; });
}
/* kézi letöltés (📦 Modellek és futtatás): csak a böngésző tárába kerül, nem töltődik be (nem foglal memóriát) */
export const LETOLTHETO = () => [['hydra11', KIS_MODELL, 'Hydra 1.1'], ['hydra12', UJ_MODELL, 'Hydra 1.2'], ['harmat', mobil() ? REGI_MOBIL : REGI_MODELL, 'Harmat']];
export async function modellLetolt(kulcs, prog) {
  const t = LETOLTHETO().find(x => x[0] === kulcs); if (!t) throw new Error('Ismeretlen modell');
  const M = t[1], url = `https://huggingface.co/${M.repo}/resolve/main/${M.file}`, L = await libLoad();
  const p = q => prog?.(q.total ? q.loaded / q.total : 0);
  if (await mappaAktiv()) return mappaLetolt(M, p);   // 📁 saját mappába
  if (L.ModelManager?.prototype?.downloadModel) {   // letöltés betöltés nélkül
    try { await new L.ModelManager().downloadModel(url, { progressCallback: p }); return; } catch (e) { if (/abort/i.test(e?.message || '')) throw e; console.warn('ModelManager letöltés:', e); }
  }
  // tartalék: betöltés (ez letölti a tárba), utána azonnal leáll
  const x = new L.Wllama({ default: BASE + 'wasm/wllama.wasm' }, { suppressNativeLog: true, allowOffline: true });
  try { await x.loadModelFromHF({ repo: M.repo, file: M.file }, { n_ctx: 512, n_gpu_layers: 0, progressCallback: p }); } finally { try { await x.exit(); } catch (_) {} }
}
/* a futó példányt leállítja (ha ugyanazt használná), majd törli a fájlt */
export async function modellTorol(name) {
  const r = w; w = null; wTip = null; try { await r?.exit(); } catch (_) {}
  if (name.startsWith('mappa:')) { const h = await mappaAktiv(); if (h) await h.removeEntry(name.slice(6)); return; }
  const { CacheManager } = await libLoad(); await new CacheManager().delete(name);
}
export async function letoltve(tip) { return !nincs && eros() && !!(await tarban(tip)); }
// melyik változat és mekkora a letöltés ezen a gépen (MB)
export async function valtozat(tip) { await gpuP; return (await tarban(tip)) || (harmatE(tip) ? (mobil() ? REGI_MOBIL : REGI_MODELL) : v12() ? UJ_MODELL : KIS_MODELL); }
/* Harmat (a régi Hydra) be/ki: a futó példány leáll, a következő válasz már a másikkal készül */
export async function regiValt(be) { try { be ? localStorage.setItem(REGI, '1') : localStorage.removeItem(REGI); localStorage.removeItem('hgws_hydra_teszt'); } catch (_) {} const r = w; w = null; try { await r?.exit(); } catch (_) {} }
/* telefonon: kisebb kontextus és rövidebb válasz – kevesebb memória, hamarabb kész */
/* 📏 Dupla hossz (kapcsoló, a böngésző megjegyzi): kétszer akkora válasz – ehhez nagyobb kontextus kell, ezért a modell újratöltődik */
export const DUPLA = 'hgws_hydra_dupla';
/* válaszhossz-szorzó: 1× (normál) / 2× / 4× / 8× / 16× – a régi „1” (dupla) értéke 2×. Nagy szorzónál a kontextus is nő (akár 64k-ig), hogy a válasz elférjen. */
export const HOSSZOK = [1, 2, 4, 8, 16];
export const szorzo = () => { try { const v = localStorage.getItem(DUPLA); return v === '1' ? 2 : HOSSZOK.includes(+v) ? +v : 1; } catch (_) { return 1; } };
export const dupla = () => szorzo() > 1;
export async function duplaAllit(x) { const n = x === true ? 2 : x === false ? 1 : HOSSZOK.includes(+x) ? +x : 1; try { localStorage.setItem(DUPLA, n === 1 ? '0' : String(n)); } catch (_) {} const r = w; w = null; try { await r?.exit(); } catch (_) {} }
/* kontextus (munkamemória) – ha kell, bővül: a választott méret megmarad (CTX), a gép által bírt felső határ is (CTX_MAX).
   Gépen 8192-ről indul, és 16 384 / 32 768-ra bővülhet; telefonon 2048 → 3072 → 4096. Dupla hossznál legalább a második fokozat. */
const CTX = 'hgws_hydra_ctx', CTX_MAX = 'hgws_hydra_ctx_max';
/* kézzel is beállítható (📦 Modellek és futtatás → Kontextus): ilyenkor legalább ekkora; kézzel nagyobb is választható (gépen 64k, telefonon 8k).
   Ha a gép nem bírja, a betöltés a legnagyobb működő méretre lép vissza (CTX_MAX) – az új kézi választás ezt törli. */
const CTX_KEZI = 'hgws_hydra_ctx_kezi';
const meretek = () => mobil() ? [2048, 3072, 4096] : [8192, 16384, 32768];
export const ctxOpciok = () => mobil() ? [2048, 3072, 4096, 8192] : [8192, 16384, 32768, 65536];
const lsSzam = k => { try { return +localStorage.getItem(k) || 0; } catch (_) { return 0; } };
export const ctxKezi = () => lsSzam(CTX_KEZI);
const hosszIgeny = () => { const s = szorzo(); if (s <= 1) return 0; const kell = (mobil() ? 1000 : 2400) * s + 3000; return ctxOpciok().find(x => x >= kell) || ctxOpciok().at(-1); };   // a válaszkeret + előzmény + utasítás
export const ctxFelso = () => Math.min(Math.max(meretek().at(-1), ctxKezi(), hosszIgeny()), lsSzam(CTX_MAX) || Infinity);
export const ctxCel = () => { const M = meretek(); let c = Math.max(M[0], lsSzam(CTX) || 0, ctxKezi()); if (szorzo() > 1) c = Math.max(c, M[1], hosszIgeny()); return Math.min(c, ctxFelso()); };
export async function ctxKeziAllit(n) {
  try { if (n) { localStorage.setItem(CTX_KEZI, String(n)); localStorage.removeItem(CTX_MAX); } else localStorage.removeItem(CTX_KEZI); } catch (_) {}
  szintNullaz(); const r = w; w = null; wTip = null; try { await r?.exit(); } catch (_) {}   // a következő válasznál az új mérettel töltődik be
}
/* mennyi kell (token) → a legkisebb elég nagy méret, ha a gép bírja; null, ha nem lehet nagyobb */
export function ctxKovetkezo(kell, most) {
  if (most < meretek()[0]) return null;   // óvatos (visszalépett) szinten fut: ott a kontextus rögzített, újratöltés nem segítene
  const n = meretek().find(x => x >= kell && x > most) || meretek().filter(x => x > most).at(-1); return n && n <= ctxFelso() ? n : null; }
export function ctxBeallit(n) { try { localStorage.setItem(CTX, String(n)); } catch (_) {} }
export const profil = () => { const s = szorzo(), n_ctx = ctxCel(); return mobil() ? { n_ctx, max_tokens: Math.min(1000 * s, n_ctx - 1500), hist: 10 } : { n_ctx, max_tokens: Math.min(2400 * s, n_ctx - 3000), hist: 14 }; };
/* a kéréshez szükséges kontextus (rendszerutasítás + előzmény + válaszkeret) */
export async function igeny(m, system, hist, maxTok) {
  const db = tokSzam(m); let n = await db(system) + maxTok + 64;
  for (const h of hist) n += await db(h.content);
  return n;
}
/* a csevegő (közös w) példány bővítése: leállít, és a következő betöltés a nagyobb kontextussal indul */
export async function bovitW(n) { ctxBeallit(n); const r = w; w = null; wTip = null; try { await r?.exit(); } catch (_) {} }
/* válaszhossz: alapból tömör, de ha a felhasználó hosszabbat / részletesebbet kér (történet, vers, magyarázat…), annyit, amennyi kell */
const HOSSZU_RE = /r[eé]szletes|hossz(an|abb|[uú])|b[oő]vebb|t[oö]rt[eé]net|mes[eé]|vers|dal(t|szöveg)|fogalmaz|essz[eé]|cikk|le[ií]r[aá]s|magyar[aá]zd|list[aá](t|z)|[oö]sszefoglal|terv(et|ezd)|level?et|sz[oö]veget|minden(t|r[oő]l)|pontokba/i;
export const hosszuKell = t => HOSSZU_RE.test(String(t || ''));
/* 🎲 Képzelet: kitaláláskor milyen hosszú legyen a kitalált rész (a válaszkeret is ehhez nő) */
const KEPZ = 'hgws_hydra_kepzelet';
export const KEPZ_SZINT = [{ nev: 'rövid', szo: 80 }, { nev: 'közepes', szo: 220 }, { nev: 'hosszú', szo: 450 }, { nev: 'nagyon hosszú', szo: 900 }];
export const kepzelet = () => { try { const v = localStorage.getItem(KEPZ); return v == null ? 1 : Math.max(0, Math.min(3, +v || 0)); } catch (_) { return 1; } };
export const kepzeletAllit = i => { try { localStorage.setItem(KEPZ, String(i)); } catch (_) {} };
export const kepzeletSzo = (i = kepzelet()) => KEPZ_SZINT[i]?.szo || 220;
export const tokenKeret = (t, kit = false) => Math.min(Math.max(hosszuKell(t) ? profil().max_tokens : (mobil() ? 420 : 750) * szorzo(), kit ? Math.round(kepzeletSzo() * 2.8) + 200 : 0), Math.max(profil().max_tokens, 3000));
/* az előzményekből annyit küldünk, amennyi a kontextusba belefér (rendszerutasítás + előzmények + a válasz helye) –
   így hosszú beszélgetésnél sem telik be; a legutolsó üzenet mindig megy */
/* a kérés mindig beférjen a modell kontextusába: a válaszkeret legfeljebb a kontextus fele, és ha a rendszerutasítás
   (személyiség + emlékek) túl hosszú, a végéről (az emlékblokkból) vág. A kiigazított válaszkeret: visszatérési tömb .maxTok */
export async function kontextus(m) { let ctx = 2048; try { ctx = m.getLoadedContextInfo()?.n_ctx || ctx; } catch (_) {} return ctx; }
const tokSzam = m => async s => { try { return (await m.tokenize(s)).length + 8; } catch (_) { return Math.ceil(s.length / 2.5) + 8; } };
async function rendszerVag(m, system, kellUtana, maxTok) {
  const ctx = await kontextus(m), db = tokSzam(m);
  maxTok = Math.max(64, Math.min(maxTok, Math.floor(ctx * 0.5)));
  const sysMax = ctx - maxTok - 48 - kellUtana; let n = await db(system);
  for (let k = 0; k < 3 && n > sysMax; k++) { system = system.slice(0, Math.max(160, Math.floor(system.length * sysMax / n) - 40)); n = await db(system); }
  return { system, maxTok, sysTok: n, ctx };
}
export async function szukit(m, system, user, maxTok) {
  const ctx = await kontextus(m), db = tokSzam(m);
  let u = String(user); const uMax = Math.floor(ctx * 0.3); if (await db(u) > uMax) u = u.slice(-Math.floor(uMax * 2.2));
  const r = await rendszerVag(m, system, await db(u), maxTok);
  return { system: r.system, user: u, maxTok: r.maxTok };
}
export async function illeszt(m, system, hist, maxTok) {
  const db = tokSzam(m);
  const utolso = hist.length ? Math.min(await db(hist[hist.length - 1].content), Math.floor((await kontextus(m)) * 0.25)) : 0;
  const r = await rendszerVag(m, system, utolso, maxTok); system = r.system; maxTok = r.maxTok;
  let keret = r.ctx - maxTok - 48 - r.sysTok;
  const ki = [];
  for (let i = hist.length - 1; i >= 0; i--) {
    let h = hist[i], n = await db(h.content);
    if (n > keret) {
      if (ki.length) break;
      h = { ...h, content: h.content.slice(-Math.max(200, Math.floor(keret * 2.2))) }; n = await db(h.content);   // egyetlen túl hosszú üzenet: a végét tartjuk meg
    }
    ki.unshift(h); keret -= n;
  }
  const out = [{ role: 'system', content: system }, ...ki]; out.maxTok = maxTok; return out;
}
/* betöltés lépcsőzetesen: először alapból (WebGPU, ha van), ha az nem megy, csak processzoron, végül kisebb kontextussal.
   A letöltött fájl a böngésző tárában marad, így az újabb próbák már nem töltenek le semmit. */
/* szintek: 0 – videókártya (WebGPU), 1 – csak processzor, 2–3 – processzor kisebb kontextussal.
   Ha egy szinten a modell összeomlik, a böngésző megjegyzi, és legközelebb eggyel óvatosabban indul. Telefonon a processzorral kezd. */
const SZINT = 'hgws_hydra_szint2';   // új kulcs: a korábbi (memóriahibák miatti) visszalépések nem ragadnak meg
// n_parallel: 1 – egyetlen beszélgetőhely. Alapból 4 van, közös memóriával: a régi kérdések bent ragadnak a többi helyen,
// és pár üzenet után betelik a kontextus (a modell ilyenkor üres választ ad)
const lepcsok = () => { const p = profil(), alap = meretek()[0]; return [{ n_ctx: p.n_ctx }, { n_ctx: alap }, { n_ctx: alap, n_gpu_layers: 0 }, { n_ctx: 1024, n_gpu_layers: 0 }, { n_ctx: 512, n_gpu_layers: 0 }].filter((l, i) => i !== 1 || p.n_ctx > alap).map(l => ({ n_parallel: 1, cache_idle_slots: false, ...l })); };
/* futtatás helye (a felhasználó választja, a böngésző megjegyzi): 'auto' (videókártya, ha megy, különben processzor) · 'gpu' (csak videókártya) · 'cpu' (csak processzor) */
export const ESZKOZ = 'hgws_hydra_eszkoz';
// 'kozos': ha van online közös gép, mindig oda megy a kérdés (helyben ilyenkor úgy fut, mint az Auto)
export const eszkoz = () => { try { const v = localStorage.getItem(ESZKOZ); return v === 'gpu' || v === 'cpu' || v === 'kozos' ? v : 'auto'; } catch (_) { return 'auto'; } };
/* telefonon a „Közös gép” szigorú: sosem vált a telefon saját modelljére, inkább megvárja a közös gépet */
export const szigoruKozos = () => eszkoz() === 'kozos' && mobil() && !regi();
export async function eszkozAllit(v) { try { localStorage.setItem(ESZKOZ, v === 'gpu' || v === 'cpu' || v === 'kozos' ? v : 'auto'); } catch (_) {} szintNullaz(); const r = w; w = null; wTip = null; try { await r?.exit(); } catch (_) {} }
export const szint = () => szintGet();
// a visszalépés nem örök: 6 óránként egy szinttel bátrabban próbálkozik újra (pl. egy régi összeomlás miatt ne ragadjon 512-es kontextuson)
const SZINT_T = 'hgws_hydra_szint_t';
const minSzint = () => mobil() ? (lepcsok().length > 4 ? 2 : 1) : 0;
const szintGet = () => {
  let s = 0, t = 0; try { s = +localStorage.getItem(SZINT) || 0; t = +localStorage.getItem(SZINT_T) || 0; } catch (_) {}
  if (s > minSzint() && t && Date.now() - t > 6 * 3600e3) { s--; try { localStorage.setItem(SZINT, String(s)); localStorage.setItem(SZINT_T, String(Date.now())); } catch (_) {} }
  return Math.min(lepcsok().length - 1, Math.max(s, minSzint()));
};
export function szintNullaz() { try { localStorage.removeItem(SZINT); localStorage.removeItem(SZINT_T); } catch (_) {} }
// ha a Hydra 1.2 omlik össze, az nem a gép hibája általában (csak a 4B nem fér el): ilyenkor az 1.1-re váltunk, a többi modell szintje marad
export function osszeomlott() {
  if (v12()) { try { localStorage.setItem(LASSU12, '1'); } catch (_) {} megj = 'Ezen a gépen a Hydra 1.2 túl lassú lenne (nincs elég videókártya-memória) – a Hydra 1.1 válaszol'; }
  else try { localStorage.setItem(SZINT, String(Math.min(lepcsok().length - 1, szintGet() + 1))); localStorage.setItem(SZINT_T, String(Date.now())); } catch (_) {}
  lib = null; libSo = '?r=' + Date.now().toString(36);
}
export async function betolt(prog, tip) {
  const { Wllama } = await libLoad(), M = await valtozat(tip);
  let hiba = null;
  // a választott futtatási hely: csak videókártya → csak az első lépcső; csak processzor → a videókártyás lépcső kimarad
  const e = eszkoz();
  if (e === 'gpu' && !(await gpuP)) throw new Error('Ezen a böngészőn / gépen nincs használható videókártya (WebGPU) – válts Auto vagy Processzor módra');
  const LL = lepcsok(), elsoCpu = LL.findIndex(l => l.n_gpu_layers === 0);
  const L = e === 'gpu' ? LL.filter(l => l.n_gpu_layers !== 0) : e === 'cpu' ? LL.slice(Math.max(elsoCpu, szintGet())) : LL.slice(szintGet());
  for (const [i, l] of L.entries()) {
    const x = new Wllama({ default: BASE + 'wasm/wllama.wasm' }, { suppressNativeLog: true, allowOffline: true });
    // enable_thinking: false – a Qwen ne „gondolkodjon” percekig a rejtett <think> blokkban (a többi modellnél hatástalan)
    // a Hydra 1.2 processzoron használhatatlanul lassú: ilyenkor inkább az 1.1 töltődik be (és ezt megjegyezzük)
    if (M === UJ_MODELL && e !== 'cpu' && (l.n_gpu_layers === 0 || !(await gpuP))) {
      try { await x.exit(); } catch (_) {}
      try { localStorage.setItem(LASSU12, '1'); } catch (_) {}
      megj = 'Ezen a gépen a Hydra 1.2 túl lassú lenne (nincs elég videókártya-memória) – a Hydra 1.1 válaszol';
      return betolt(prog, tip);
    }
    try {
      const opc = { ...l, default_template_kwargs: { enable_thinking: false }, progressCallback: q => prog?.(q) };
      if (!(await mappaAktiv()) && await mappa()) throw Object.assign(new Error('A modellek mappájához újra engedély kell: 📦 Modellek és futtatás → 🔓 Engedélyezés (vagy küldj egy üzenetet)'), { mappa: true });
      if (await mappaAktiv()) {   // 📁 saját mappa: ha nincs ott, előbb oda töltődik le, aztán onnan töltődik be
        if (!(await mappaFajl(M.file))) await mappaLetolt(M, q => prog?.(q));
        await x.loadModel([await mappaFajl(M.file)], opc);
      } else await x.loadModelFromHF({ repo: M.repo, file: M.file }, opc);
      holFut = l.n_gpu_layers === 0 || !(await gpuP) ? 'processzoron' : 'videókártyán';
      if (!megj && !harmatE(tip) && M !== UJ_MODELL && hydraValasztott() === '1.2' && !mobil()) megj = 'Ezen a gépen a Hydra 1.2 túl lassú lenne (nincs használható videókártya) – a Hydra 1.1 válaszol';
      return x; }
    catch (e) { hiba = e; console.warn('Hydra – betöltés nem ment', l, e); try { await x.exit(); } catch (_) {}
      if (e?.mappa) throw e;   // engedélyhiány: nem a gép hibája, nincs értelme lejjebb lépni
      // a bővített kontextus nem fért el: ennél kisebb a felső határ ezen a gépen, és visszaállunk – ez nem összeomlás
      if (l.n_ctx > meretek()[0] && !/fetch|network|download|abort/i.test(e?.message || '')) { const M = meretek(), kisebb = M.filter(x => x < l.n_ctx).at(-1) || M[0]; try { localStorage.setItem(CTX_MAX, String(kisebb)); localStorage.setItem(CTX, String(kisebb)); } catch (_) {} megj = `A memóriám nem bővíthető ${l.n_ctx} tokenre ezen a gépen – ${kisebb} tokennel dolgozom`; continue; }
      if (i < L.length - 1 && !/fetch|network|download|abort/i.test(e?.message || '')) osszeomlott(); }   // hálózati hiba nem a gép hibája
  }
  if (e === 'gpu') throw new Error('A videókártyán nem indult el a modell (kevés a memória?) – válts Auto vagy Processzor módra');
  throw hiba;
}
/* a képernyő ne aludjon el letöltés / válasz közben (telefonon a háttérbe tett lap leáll) */
export async function ebren() { try { return await navigator.wakeLock?.request('screen'); } catch (_) { return null; } }
let wp = null, wTip = null;
/* a cset példánya: ha a másik modell kell (Hydra ↔ Harmat), a régit leállítja – egyszerre csak egy fér el a memóriában */
async function modell(prog, tip = 'hydra') {
  const K = kulcs(tip);
  if (w && wTip === K) return w;
  if (wp) { await wp.catch(() => {}); if (w && wTip === K) return w; }
  if (w) { const r = w; w = null; try { await r.exit(); } catch (_) {} }
  return wp || (wp = betolt(prog, tip).then(x => { wTip = kulcs(tip); return (w = x); }).finally(() => { wp = null; }));
}
/* 'kesz': a modell itt van (vagy már fut) · 'letoltes': ez a gép elbírja, de még ~1 GB-ot le kell tölteni · 'nem': csak a kulcsszavas válaszoló */
export async function allapot(tip = 'hydra') {
  if (w && wTip === kulcs(tip)) return 'kesz';
  if (nincs || !eros()) return 'nem';
  try { await libLoad(); } catch (_) { nincs = true; return 'nem'; }
  return (await letoltve(tip)) ? 'kesz' : 'letoltes';
}
/* Gondolatmenet: a Hydra lépései (emlékek keresése, gondolkodás, válaszírás, mérlegelés), hogy a felület kiírhassa.
   lep(txt): új lépés indul (az előző futó lépés kész) · kesz(txt?): a futó lépés kész (átnevezhető) · info(txt): megjegyzés az előző lépéshez */
/* egy lépés szövege kiíráshoz: a futónál az eltelt idővel */
export const lepSzoveg = x => x ? String(x.txt) + (x.a === 'fut' && x.ido ? ` · ${x.ido >= 60 ? Math.floor(x.ido / 60) + ' perc ' + (x.ido % 60) : x.ido} mp` : '') : '';
export class Gondolat {
  constructor(valt) { this.lista = []; this.valt = valt; this.t0 = Date.now(); }
  get aktiv() { return this.lista.find(x => x.a === 'fut') || null; }
  get fut() { return !!this.aktiv; }
  lep(txt) { for (const x of this.lista) if (x.a === 'fut') x.a = 'kesz'; this.lista.push({ txt, a: 'fut', t0: Date.now() }); this.valt?.(this); this.ora(); }
  // a futó lépés mellett az eltelt idő (3 mp-től), hogy látsszon: halad, nem akadt el
  ora() {
    if (this.iv) return;
    this.iv = setInterval(() => { const a = this.aktiv; if (!a) { clearInterval(this.iv); this.iv = 0; return; } const s = Math.floor((Date.now() - (a.t0 || Date.now())) / 1000); if (s >= 3 && s !== a.ido) { a.ido = s; this.valt?.(this); } }, 1000);
  }
  kesz(txt) { const x = this.aktiv; if (x) { x.a = 'kesz'; if (txt) x.txt = txt; } this.valt?.(this); }
  info(txt) { this.lista.push({ txt, a: 'info' }); this.valt?.(this); }
  /* mentéshez (üzenet / helyi napló): rövid szövegek, „· ” = megjegyzés */
  ment() { return this.lista.filter(x => x.a !== 'fut').slice(0, 12).map(x => (x.a === 'info' ? '· ' : '') + String(x.txt).slice(0, 140)); }
}
export const mp = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' mp';
export const tokMp = (tok, ms) => (tok / Math.max(.3, ms / 1000)).toFixed(1).replace('.', ',') + ' token/mp';
/* Köztes lépések (válogatás, kigyűjtés, összegzés) eredménytára: ezek sorsolás nélküliek (temperature 0), tehát ugyanaz a modell
   ugyanarra a bemenetre ugyanazt írná – ha már egyszer kiszámolta, nem számolja újra (újrakérdezés, újratöltés, folytatás).
   A kulcs a modell + a teljes bemenet, így egy módosított vagy törölt emlék magától új számítást jelent. Csak ebben a böngészőben. */
const TAR_MAX = 300, TAR_NAP = 14; let tar = null, tarT = 0;
const tarBe = async () => tar || (tar = new Map(await idbGet('koztes').catch(() => null) || []));
async function koztes(m, sys, u, max_tokens, plusz = {}) {
  let k = '';
  try {
    const md = m.getLoadedContextInfo?.()?.metadata || {}, be = JSON.stringify([WLLAMA_VER, md['general.name'], md['general.file_type'], md['general.size_label'], holFut, sys, u, max_tokens, ...Object.values(plusz)]);
    k = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(be)))].map(b => b.toString(16).padStart(2, '0')).join('');
    const x = (await tarBe()).get(k); if (x && Date.now() - x.at < TAR_NAP * 864e5) { tar.delete(k); tar.set(k, x); return x.v; }
  } catch (_) {}
  const r = await m.createChatCompletion({ messages: [{ role: 'system', content: sys }, { role: 'user', content: u }], max_tokens, temperature: 0, ...plusz });
  const v = gondolatNelkul(r?.choices?.[0]?.message?.content || '').trim();
  if (v && k && tar) { tar.set(k, { v, at: Date.now() }); while (tar.size > TAR_MAX) tar.delete(tar.keys().next().value); clearTimeout(tarT); tarT = setTimeout(() => idbSet('koztes', [...tar]).catch(() => {}), 300); }
  return v;
}
/* egyszerre csak egy generálás futhat a modellen (válasz és emlékformálás egymás után) */
let foglalt = Promise.resolve();
export function kizar(fn) { const p = foglalt.then(fn, fn); foglalt = p.catch(() => {}); return p; }
/* hosszú emlék mondathatáron darabolva: semmi nem marad le róla, csak több kötegbe kerülhet */
export function emlekDarabok(t, max) {
  t = String(t).replace(/\s+/g, ' ').trim(); const ki = [];
  while (t.length > max) { let v = Math.max(t.lastIndexOf('. ', max), t.lastIndexOf('! ', max), t.lastIndexOf('? ', max)) + 1; if (v < max * 0.4) v = t.lastIndexOf(' ', max); if (v < max * 0.4) v = max; ki.push(t.slice(0, v).trim()); t = t.slice(v).trim(); }
  if (t) ki.push(t); return ki.map((s, i) => i ? '(folytatás) ' + s : s);
}
/* mennyi témalap-szöveg fér a kérés mellé (karakter): a kontextussal nő; összefoglalónál 16k-ig magától is bővülhet */
export function lapKeret(ossz = false) {
  let c = ctxCel(); if (mobil()) return Math.max(2500, Math.min(12000, Math.round(c * 0.8)));
  if (ossz) c = Math.max(c, Math.min(16384, ctxFelso()));
  return c >= 65536 ? 48000 : c >= 32768 ? 24000 : c >= 16384 ? 16000 : 8000;
}
/* emlékek a rendszerutasításhoz (a hydramem.js rangsorából) */
export const emlekBlokk = l => l?.length ? '\nAmit korábbi beszélgetésekből tudsz (csak akkor használd, ha ide tartozik):\n' + l.slice(0, 6).map(t => '- ' + String(t).slice(0, mobil() ? 1200 : 2400)).join('\n') : '';
export const betoltve = (tip = 'hydra') => !!w && wTip === kulcs(tip);
/* Mély gondolkodás: a jelölt emlékek közül a modell kiválogatja, melyik segít a kérdésben (egy hívás, csak sorszámok).
   Visszaad: a kiválasztottak indexei · null, ha nem értelmezhető a válasz (akkor marad a sima rangsor) */
export async function emlekSzures(kerdes, lista, o = {}) {
  if (!lista.length) return [];
  // sok jelölt: kötegekben válogat (egy kötegben gépen 40, telefonon 20), a sorszámok összefésülve
  const KOT = mobil() ? 20 : 40;
  if (lista.length > KOT) {
    const ki = []; let rossz = 0;
    for (let i = 0; i < lista.length; i += KOT) {
      o.g?.lep(`Válogatok (${i / KOT + 1}/${Math.ceil(lista.length / KOT)})…`);
      const r = await emlekSzures(kerdes, lista.slice(i, i + KOT), { ...o, g: null });
      if (r === null) rossz++; else ki.push(...r.map(j => j + i));
    }
    return rossz * KOT >= lista.length ? null : ki;
  }
  const egy = Math.max(60, Math.min(160, Math.floor((mobil() ? 3000 : 7000) / lista.length)));   // sok jelöltnél rövidebb részletek, hogy beleférjen a kontextusba
  const u = `Kérdés: ${String(kerdes).replace(/@(?:Hydra|Harmat)\b/gi, '').slice(0, 600)}\n\nEmlékek:\n` + lista.map((t, i) => `${i + 1}. ${String(t).replace(/\s+/g, ' ').slice(0, egy)}`).join('\n')
    + '\n\nMelyik emlék segít a kérdés megválaszolásában? Írd le a sorszámukat vesszővel elválasztva (pl. 2, 5), vagy ha egyik sem: SEMMI.';
  try {
    // o.zar === false: a hívó már a kizárt részben fut (különben holtpont lenne)
    const fut = async () => {
      const m = o.m || await modell(o.prog, o.tip || 'hydra');
      const t = await koztes(m, 'Emlékeket válogatsz egy kérdéshez. Csak sorszámokat írsz, vagy azt, hogy SEMMI.', u, 140);
      if (/semmi/i.test(t)) return [];
      const l = [...new Set((t.match(/\d+/g) || []).map(Number).filter(n => n >= 1 && n <= lista.length).map(n => n - 1))];
      return l.length ? l : null;
    };
    return o.zar === false ? await fut() : await kizar(fut);
  } catch (e) { console.warn('Hydra – mély gondolkodás:', e); return null; }
}
/* emlékek összegzése: ha több emlék került elő, a modell előbb egységes következtetést ír belőlük a kérdéshez,
   és a válasz ebből készül (nem a nyers listából). '' = nincs közös, ide tartozó következtetés. o.zar === false: a hívó már a kizárt részben fut */
/* az összegzés legfeljebb ennyi karakter a rendszerutasításban (sok emléknél a jegyzetek is ide férnek, a válasz helye mellett) */
export const osszMax = () => mobil() ? 900 : 2400;
export const osszBlokk = t => '\nAmit a korábbi beszélgetésekből tudsz, összegezve (csak akkor használd, ha ide tartozik):\n' + String(t).slice(0, osszMax());
/* sok emlék (több, mint 6) feldolgozása kötegekben: minden köteg a kérdéshez tartozó tényeket adja pontokba szedve
   (név, szám, időpont marad), a jegyzetekből lesz az összegzés; ha túl hosszú, egy utolsó körben tömörít.
   Így 30–40 emlék is belefér, a kontextus nem telik be. o.g: gondolatmenet (lépések) · o.zar === false: a hívó már a kizárt részben fut */
export async function emlekFeldolgoz(kerdes, lista, o = {}) {
  if (lista.length <= 6 && lista.reduce((s, t) => s + String(t).length, 0) <= (mobil() ? 1500 : 2800)) return emlekOsszegzes(kerdes, lista, o);   // kevés, de hosszú emlék: tényenként gyűjti ki, hogy semmi ne vesszen el
  let m0 = o.m || w; if (!m0 && o.zar !== false) try { m0 = await kizar(() => modell(o.prog, o.tip || 'hydra')); } catch (_) {}   // előbb a modell: az első kérdés is ugyanakkora kötegeket kapjon, mint a többi
  const cx = m0 ? await kontextus(m0) : 4096;   // kis kontextusnál (pl. visszalépés után) kisebb kötegek
  const q = String(kerdes).replace(/@(?:Hydra|Harmat)\b/gi, '').slice(0, 500), keret = Math.min(mobil() ? 2000 : 5200, Math.floor(cx * 1.1));
  const kotegek = []; let k = [], n = 0;
  for (const s of lista.flatMap(t => emlekDarabok(t, keret))) { if (k.length && n + s.length > keret) { kotegek.push(k); k = []; n = 0; } k.push(s); n += s.length; }
  if (k.length) kotegek.push(k);
  const hiv = async (sys, u, max_tokens) => {
    const fut = async () => { const m = o.m || await modell(o.prog, o.tip || 'hydra'); return await koztes(m, sys, u, max_tokens); };
    return o.zar === false ? fut() : kizar(fut);
  };
  const jegyz = [];
  try {
    for (let i = 0; i < kotegek.length; i++) {
      if (o.megall?.()) { o.g?.kesz('Megállítva'); break; }
      o.g?.lep(`Feldolgozom az emlékeket (${i + 1}/${kotegek.length})…`);
      const t = await hiv('Emlékekből kigyűjtöd a kérdéshez tartozó tényeket.', `Kérdés: ${q}\n\nEmlékek:\n` + kotegek[i].map(s => '- ' + s).join('\n')
        + '\n\nÍrd ki pontokba („- ” jellel) az összes tényt, ami a kérdéshez tartozik, tömören, de minden név, szám és időpont maradjon meg. Ami nem tartozik ide, hagyd ki.' + (o.tilt?.length ? ` Hagyj ki mindent, ami ezekről szól: ${o.tilt.join(', ')}.` : '') + ' Ha semmi, írd: SEMMI.', mobil() ? 220 : 380);
      const sorok = t.split('\n').map(s => s.trim()).filter(s => s.length > 4 && !/^semmi\b/i.test(s) && !o.tiltFn?.(s));
      jegyz.push(...sorok.map(s => s.startsWith('-') ? s : '- ' + s));
      o.g?.kesz(`${i + 1}/${kotegek.length}. köteg: ${sorok.length} ide tartozó tény`);
    }
  } catch (e) { console.warn('Hydra – emlékfeldolgozás:', e); }
  let ki = [...new Set(jegyz)].join('\n');
  // tömörítés körökben: a jegyzeteket darabokra bontja, mindegyiket sűríti, amíg az egész be nem fér (sok témánál több kör is lehet)
  const DARAB = mobil() ? 2400 : 6000;
  for (let kor = 1; ki.length > osszMax() && kor <= 4 && !o.megall?.(); kor++) {
    const darabok = []; let d = '';
    for (const s of ki.split('\n')) { if (d && d.length + s.length > DARAB) { darabok.push(d); d = ''; } d += (d ? '\n' : '') + s; }
    if (d) darabok.push(d);
    const cel = Math.max(40, Math.round(osszMax() / 6 / darabok.length * (darabok.length > 1 ? 1.6 : 1))), uj = [];
    for (let i = 0; i < darabok.length; i++) {
      o.g?.lep(`Tömörítem a jegyzeteket (${kor}. kör, ${i + 1}/${darabok.length})…`);
      try {
        const t = await hiv('Jegyzeteket tömörítesz egy kérdéshez, információvesztés nélkül.', `Kérdés: ${q}\n\nJegyzetek:\n${darabok[i]}\n\nVond össze az ismétlődőket, és írd ki pontokba („- ” jellel), legfeljebb ${cel} szóban. Minden név, szám és időpont maradjon meg.`, mobil() ? 320 : 900);
        uj.push(t.length > 20 ? (o.tiltFn ? t.split('\n').filter(s => !o.tiltFn(s)).join('\n') : t) : darabok[i].slice(0, Math.round(osszMax() / darabok.length)));
      } catch (e) { console.warn(e); uj.push(darabok[i].slice(0, Math.round(osszMax() / darabok.length))); }
    }
    const elozo = ki.length; ki = uj.join('\n');
    o.g?.kesz(`Jegyzetek tömörítve (${kor}. kör)`);
    if (ki.length >= elozo * 0.9) break;   // nem lett rövidebb – nem pörgünk tovább
  }
  return ki.slice(0, osszMax());
}
export async function emlekOsszegzes(kerdes, lista, o = {}) {
  if (lista.length < 2) return '';
  const u = `Kérdés: ${String(kerdes).replace(/@(?:Hydra|Harmat)\b/gi, '').slice(0, 600)}\n\nAmit korábbról tudsz:\n` + lista.map(t => '- ' + String(t).replace(/\s+/g, ' ')).join('\n')
    + '\n\nFoglald össze egységesen, 1–4 mondatban, mi következik ezekből együtt a kérdés szempontjából (kösd össze őket; ha valami ellentmond, jelezd). Csak az összegzést írd. Ha egyik sem tartozik a kérdéshez, írd: SEMMI.';
  try {
    const fut = async () => {
      const m = o.m || await modell(o.prog, o.tip || 'hydra');
      const t = await koztes(m, 'Emlékekből egységes következtetést vonsz le egy kérdéshez.', u, 200);
      return /^semmi\b/i.test(t) || t.length < 10 ? '' : t;
    };
    return o.zar === false ? await fut() : await kizar(fut);
  } catch (e) { console.warn('Hydra – összegzés:', e); return ''; }
}
/* emlékformálás: a Hydra maga mérlegeli, van-e a beszélgetésben tartós, megjegyzendő tény. m: a betöltött modell (alapból a cset példánya) */
/* frissítés kérésre: a régi emlék + a felhasználó új közlése → a frissített emlék (ami a régiből továbbra is igaz, marad).
   Csak ha a modell már be van töltve; az új közlés minden neve / száma benne kell legyen, különben '' (a hívó a közlést menti). */
export async function emlekFrissit(regi, uj, m = null) {
  if (!m && !w) return '';
  try {
    const out = await kizar(async () => { const mm = m || w; if (!mm) return '';
      const r = await mm.createChatCompletion({ messages: [{ role: 'system', content: 'Emlékeket frissítesz. Csak a frissített emlék szövegét írod, semmi mást.' },
        { role: 'user', content: `Régi emlék: „${String(regi).slice(0, 1500)}”\nÚj információ: „${String(uj).slice(0, 800)}”\n\nÍrd meg a frissített emléket egy tömör szövegben: az új információ felülírja, ami ellentmond neki; ami a régiből továbbra is igaz, maradjon meg. Minden név, szám és időpont maradjon meg.` }],
        max_tokens: 400, temperature: 0 }); return gondolatNelkul(r?.choices?.[0]?.message?.content || '').trim(); });
    return out;
  } catch (e) { console.warn('Hydra – emlékfrissítés:', e); return ''; }
}
/* mély gondolkodás: egy új emlék és a rokon meglévők – ÚJ / FELÜLÍR n / ÖSSZEVON n,m + a végső szöveg.
   Vissza: { mit: 'uj' | 'felulir' | 'osszevon', idx: [0-alapú sorszámok], text } */
export async function emlekDont(uj, regiek, o = {}) {
  if (!regiek.length || (!o.m && !w && !o.tip)) return { mit: 'uj', idx: [], text: uj };
  const u = `Új emlék: „${String(uj).slice(0, 800)}”\n\nMeglévő, rokon emlékek:\n${regiek.map((t, i) => `${i + 1}. ${String(t).slice(0, 600)}`).join('\n')}\n\n`
    + 'Döntsd el, az első sorba csak ezt írd:\n- ÚJ – ha az új emlék más dologról szól (a meglévők maradnak)\n- FELÜLÍR <szám> – ha ugyanarról szól, és az új a frissebb / helyesebb (a régi elavult)\n- ÖSSZEVON <számok> – ha ugyanarról szólnak, és együtt adnak teljes képet\n'
    + 'FELÜLÍR és ÖSSZEVON esetén a második sorba írd a végső emléket egy tömör szövegben: összevonásnál minden név, szám és időpont maradjon meg mindegyikből.';
  try {
    const fut = async () => { const mm = o.m || await modell(o.prog, o.tip || 'hydra');
      const r = await mm.createChatCompletion({ messages: [{ role: 'system', content: 'Egy közösségi AI emlékezetét tartod rendben. Szigorúan a megadott formában válaszolsz.' }, { role: 'user', content: u }], max_tokens: 420, temperature: 0 });
      return gondolatNelkul(r?.choices?.[0]?.message?.content || '').trim(); };
    const out = o.zar === false ? await fut() : await kizar(fut);
    const [elso, ...tobbi] = out.split('\n').map(s => s.trim()).filter(Boolean), szoveg = tobbi.join(' ').replace(/^[-*•\s]+/, '').trim();
    const sz = [...String(elso || '').matchAll(/\d+/g)].map(x => +x[0] - 1).filter(i => i >= 0 && i < regiek.length);
    if (/^fel[uü]l[ií]r/i.test(elso) && sz.length && szoveg) return { mit: 'felulir', idx: [sz[0]], text: szoveg };
    if (/^[oö]sszevon/i.test(elso) && sz.length && szoveg) return { mit: 'osszevon', idx: [...new Set(sz)], text: szoveg };
  } catch (e) { console.warn('Hydra – emlékdöntés:', e); }
  return { mit: 'uj', idx: [], text: uj };
}
/* „ezekből alkoss emlékeket”: a szövegből a fontos történések / tények, mindegyik külön emlék (legfeljebb o.max, alap 8).
   Hosszú szövegnél darabokban. Vissza: emlékszövegek (a hívó szűri a forrásban nem szereplő nevekre / számokra) */
export async function emlekekSzovegbol(szoveg, o = {}) {
  const s = String(szoveg || '').trim(); if (s.length < 20) return [];
  const DB = mobil() ? 2500 : 5000, darabok = [];
  for (let i = 0; i < s.length && darabok.length < 6; i += DB) darabok.push(s.slice(i, i + DB));
  const ki = [], max = o.max || 8;
  const fut = async () => { const m = o.m || await modell(o.prog, o.tip || 'hydra');
    for (let i = 0; i < darabok.length && ki.length < max; i++) {
      o.g?.lep(darabok.length > 1 ? `Átnézem a szöveget (${i + 1}/${darabok.length})…` : 'Átnézem a szöveget…');
      const r = await m.createChatCompletion({ messages: [{ role: 'system', content: 'Emlékeket készítesz egy közösségi AI számára egy szövegből. Csak azt írod le, ami a szövegben ténylegesen benne van – semmit nem találsz ki, nem egészítesz ki.' },
        { role: 'user', content: `Szöveg${o.nev ? ` (${o.nev} írta)` : ''}:\n${darabok[i]}\n\nGyűjtsd ki a fontos történéseket és tényeket. Mindegyik külön sorba, „- ” jellel, egy-egy tömör, önmagában is érthető mondatban (ki, mi, mikor, hol – a nevek és számok pontosan úgy, ahogy a szövegben). Legfeljebb ${max - ki.length} pont. Mellékes részleteket hagyd ki.` }],
        max_tokens: mobil() ? 400 : 700, temperature: 0 });
      const t = gondolatNelkul(r?.choices?.[0]?.message?.content || '');
      ki.push(...t.split('\n').map(x => x.trim()).filter(x => /^[-*•]\s*/.test(x)).map(x => x.replace(/^[-*•]\s*/, '').trim()).filter(x => x.length >= 12));
      o.g?.kesz(`${ki.length} fontos dolgot találtam`);
    }
    return ki.slice(0, max);
  };
  try { return o.zar === false ? await fut() : await kizar(fut); } catch (e) { console.warn('Hydra – emlékek szövegből:', e); return []; }
}
/* sok emlék feldolgozása előtt egy rövid ellenőrzés: tényleg kellenek-e. Csak egyértelmű NEM esetén hamis. */
export async function emlekKell(kerdes, temak, o = {}) {
  const u = `Kérdés: „${String(kerdes).slice(0, 400)}”\nA közösség emlékei ezekről szólnak: ${temak.slice(0, 6).join('; ')}\n\nKellenek-e ezek az emlékek a kérdés megválaszolásához? Ha a kérdés általános, vagy semmi köze hozzájuk: NEM. Ha kapcsolódik hozzájuk, vagy nem vagy biztos benne: IGEN. Egyetlen szót írj.`;
  const fut = async () => koztes(o.m || await modell(o.prog, o.tip || 'hydra'), 'Eldöntöd, hogy egy kérdéshez kellenek-e a közösség emlékei. Egy szóval válaszolsz: IGEN vagy NEM.', u, 8);
  try { return !/^\W*nem(?!\p{L})/iu.test(await (o.zar === false ? fut() : kizar(fut))); } catch (_) { return true; }
}
/* note: egy hosszú emlék rövid kivonata (a közös gépek írják) */
export async function noteIr(text, o = {}) {
  const u = `Emlék:\n${String(text).replace(/\s+/g, ' ')}\n\nÍrd le a lényegét 2–4 rövid mondatban, legfeljebb 60 szóban. A legfontosabb nevek, helyek, évszámok és események maradjanak benne, pontosan úgy, ahogy az emlékben szerepelnek. Csak a kivonatot írd, bevezető nélkül.`;
  const fut = async () => koztes(o.m || await modell(o.prog, 'hydra'), 'Hosszú emlékek lényegét foglalod össze röviden. Csak azt írod le, ami az emlékben benne van – semmit nem találsz ki.', u, 220);
  return o.zar === false ? fut() : kizar(fut);
}
/* témalap írása a téma emlékeiből, kötegekben (a Neptun hídja üzenetenként ~4000 karaktert fogad, ezért ~3000 karakteres kötegek).
   o.kuld(system, user) → szöveg: egyedi küldő (pl. Neptun); különben a helyi modell (o.m vagy a közös példány). Vissza: nyers „## Cím” szöveg */
export async function lapIr(tema, emlekek, o = {}) {
  const SYS = 'Egy közösségi tudásbázis témalapját írod. Csak azt írod le, ami a kapott emlékekben ténylegesen benne van – semmit nem találsz ki, nem egészítesz ki. Magyarul, gördülékenyen, de tárgyilagosan.';
  const kotegek = []; let k = [], n = 0;
  for (const s of emlekek.flatMap(t => emlekDarabok(t, 2700))) { if (k.length && n + s.length > 2800) { kotegek.push(k); k = []; n = 0; } k.push(s); n += s.length; }
  if (k.length) kotegek.push(k);
  const cimek = new Set(), ki = [];
  const kuld = o.kuld || (async (system, user) => { const fut = async () => { const m = o.m || await modell(o.prog, 'hydra'); const r = await m.createChatCompletion({ messages: [{ role: 'system', content: system }, { role: 'user', content: user }], max_tokens: mobil() ? 900 : 2400, temperature: 0, frequency_penalty: 0.6, presence_penalty: 0.3 }); return gondolatNelkul(r?.choices?.[0]?.message?.content || ''); }; return o.zar === false ? fut() : kizar(fut); });
  for (let i = 0; i < kotegek.length; i++) {
    if (o.megall?.()) break;
    o.g?.lep(`Írom a témalapot (${i + 1}/${kotegek.length})…`);
    const u = `Téma: ${tema}\nEmlékek:\n${kotegek[i].map(s => '- ' + s).join('\n')}\n\n`
      + 'Írd meg ezekből a témalap fejezeteit. Minden fejezet egy „## Cím” sorral kezdődjön (pl. Áttekintés, Szereplők, Események, Időrend, Helyszínek, Lore – ami illik), alatta folyó szöveg. '
      + 'Írj részletesen: a lore-t (a világ, a történet, a szereplők háttere, az események menete) bőven fejtsd ki, ne rövidíts és ne hagyj ki részletet – a lapnak nincs méretkorlátja. '
      + 'Minden név, szám és dátum pontosan úgy maradjon, ahogy az emlékekben. Ha két emlék ellentmond egymásnak, írd le mindkét változatot.'
      + (cimek.size ? ` A lapon már ezek a fejezetek vannak: ${[...cimek].slice(0, 20).join(', ')} – ha ide tartozik, ugyanazt a címet használd.` : '');
    try { const t = await kuld(SYS, u); ki.push(t); for (const m of String(t).matchAll(/^\s*#{1,4}\s*(.+?)\s*$/gm)) cimek.add(m[1].replace(/[*_#]/g, '').trim()); }
    catch (e) { console.warn('Témalap – köteg:', e); }
    o.g?.kesz(`${i + 1}/${kotegek.length}. köteg kész`);
  }
  return ki.join('\n\n');
}
/* 👥 adatlapok: nevek besorolása (ember / karakter / más). l: [{ nev, pelda }] → ['e' | 'k' | 'x' | ''] */
export async function nevBesorol(l, o = {}) {
  const u = `Nevek és egy-egy mondat, amiben szerepelnek:\n${l.map((x, i) => `${i + 1}. ${x.nev} – „${x.pelda}”`).join('\n')}\n\nMindegyikről döntsd el, mi ő:\nEMBER = valódi személy (például a közösség tagja)\nKARAKTER = kitalált vagy történelmi szereplő, uralkodó, vezér, katona, hős, családtag, játékbeli alak, megszemélyesített lény – bárki, aki cselekszik, beszél, születik vagy meghal\nMÁS = nem személy: hely, ország, birodalom, nép, hajó, játék, oldal, szervezet, tárgy, esemény, köznév\nHa valaki személynek tűnik, de nem tudod, valódi-e: KARAKTER.\nSoronként csak ennyit írj: sorszám: EMBER vagy KARAKTER vagy MÁS`;
  const fut = async () => koztes(o.m || await modell(o.prog, 'hydra'), 'Neveket sorolsz be. Szigorúan a megadott formában válaszolsz.', u, 24 * l.length + 20);
  const t = await (o.zar === false ? fut() : kizar(fut)), ki = l.map(() => '');
  for (const sor of t.split('\n')) {   // a sor UTOLSÓ, önálló szava dönt (a névben is lehet „más” vagy „ember”: Tamás, Almás)
    const s = sor.match(/^\D{0,3}(\d+)/), v = [...sor.matchAll(/(?<!\p{L})(EMBER|KARAKTER|M[ÁA]S)(?!\p{L})/giu)].pop(), i = s ? +s[1] - 1 : -1; if (!v || !(i in ki) || ki[i]) continue;
    ki[i] = /^e/i.test(v[1]) ? 'e' : /^k/i.test(v[1]) ? 'k' : 'x';
  }
  return ki;
}
/* 👥 egy ember / karakter adatlapja az emlékeiből, kötegekben. Vissza: nyers „## Mező” szöveg */
export async function adatIr(nev, fajta, emlekek, o = {}) {
  const SYS = 'Egy közösségi tudásbázis személyi adatlapjait vezeted. Csak azt írod le, ami a kapott emlékekben ténylegesen benne van – semmit nem találsz ki. Magyarul, tömören, tárgyilagosan, harmadik személyben.';
  const kotegek = [], ki = []; let k = [], n = 0;
  for (const s of emlekek.flatMap(t => emlekDarabok(t, 2700))) { if (k.length && n + s.length > 2800) { kotegek.push(k); k = []; n = 0; } k.push(s); n += s.length; }
  if (k.length) kotegek.push(k);
  for (let i = 0; i < kotegek.length; i++) {
    if (o.megall?.()) return '';
    const u = `${fajta === 'karakter' ? 'Karakter' : 'Ember'}: ${nev}\nEmlékek:\n${kotegek[i].map(s => '- ' + s).join('\n')}\n\nTöltsd ki ${nev} adatlapját ezekből. Csak róla írj; ha egy mondat másról szól, hagyd ki, és ne tulajdoníts neki olyat, amit más tett. Használd ezeket a mezőket (amelyikhez nincs adat, azt hagyd el):\n`
      + (i ? '' : `## Kicsoda\n(egy-két mondat: ki ő, mi a szerepe)\n`) + '## Kapcsolatok\n(kikhez hogyan kötődik)\n## Jellemzők\n(tulajdonságok, vélemények, kedvencek, képességek)\n## Történet\n(mi történt vele, időrendben)\n'
      + 'Minden név, szám és dátum pontosan úgy maradjon, ahogy az emlékekben. Lakcímet, elérhetőséget és egészségügyi adatot ne írj. Ha két emlék ellentmond egymásnak, írd le mindkét változatot.';
    const fut = async () => koztes(o.m || await modell(o.prog, 'hydra'), SYS, u, 600, { frequency_penalty: 0.4 });   // a kész kötegek megmaradnak: ha közben kérdés jön, onnan folytatja
    ki.push(await (o.zar === false ? fut() : kizar(fut)));
  }
  return ki.join('\n\n');
}
export async function emlekKivon(nev, kerdes, valasz, m = null, o = {}) {
  if (!m && !w) return '';
  const u = `Beszélgetés:\n${nev}: ${String(kerdes).replace(/@Hydra\b/gi, '').slice(0, 600)}\nHydra: ${String(valasz).slice(0, 600)}\n\n`
    + 'Van ebben valami új, ami később is tartósan hasznos? (tény, vélemény, ízlés, terv, esemény, időpont, kapcsolat – a felhasználóról, másokról, a közösségről, a HGWS-ről vagy a játékokról) '
    + (o.uj ? 'Ez egy ÚJ téma, amiről még semmit nem tudsz: ha van benne bármi, ami később érdekes lehet (a felhasználó szavaiból vagy a válaszból), inkább jegyezd meg. Legfeljebb EGY dolgot írj (a legfontosabbat), „- ” jellel kezdve, egységes formában: „Név + állítás.” '
      : 'Kevesebb, de értékes: legfeljebb EGY dolgot írj (a legfontosabbat), „- ” jellel kezdve, egységes formában: „Név + állítás.” Csak akkor, ha tényleg tartósan fontos – a legtöbb beszélgetésből nem kell emlék. ')
    + 'Alapból egy rövid mondat (5–20 szó); hosszabb csak akkor, ha maga a tény összetett (pl. több időpont vagy szabály). Ne írd le, miről beszélgettetek vagy mit kérdezett – csak magát a tényt. '
    + 'Minden fontos részlet (név, időpont, szám) maradjon benne, harmadik személyben (pl. „- Levi kedvenc játéka a Kohóvár.”). Ha nincs igazán értékes új tény (csak köszönés, kérdés, általános tudás, átmeneti dolog), írd: NINCS. '
    + 'Ha van megjegyzendő tény, de nem vagy biztos benne (nem egyértelmű, kire vagy mire vonatkozik, hiányzik egy fontos részlet, vagy lehet, hogy csak vicc / feltételezés), ne találgass: emlék helyett írd ezt: „KÉRDÉS: <egy rövid, konkrét kérdés a felhasználónak>”.';
  try {
    return await kizar(async () => {
      const mm = m || w; if (!mm) return '';
      const r = await mm.createChatCompletion({ messages: [{ role: 'system', content: 'Egy közösségi oldal AI-jának emlékezetét kezeled: kevés, de pontos és tartósan hasznos tényt jegyzel meg, egységes formában.' }, { role: 'user', content: u }], max_tokens: 160, temperature: 0, top_p: 0.9 });
      return gondolatNelkul(r?.choices?.[0]?.message?.content || '').trim();
    });
  } catch (e) { console.warn('Hydra emlékformálás:', e); return ''; }
}
/* a Hydra korábban visszakérdezett egy bizonytalan emléknél – most a felhasználó válaszával együtt dönt (újabb kérdés már nincs) */
export async function emlekTisztaz(nev, kerdes, valasz, aiKerdes, felelet, m = null) {
  if (!m && !w) return '';
  const u = `Beszélgetés:\n${nev}: ${String(kerdes).replace(/@Hydra\b/gi, '').slice(0, 500)}\nHydra: ${String(valasz).slice(0, 500)}\n`
    + `Hydra kérdése (mielőtt megjegyezné): ${String(aiKerdes).slice(0, 200)}\n${nev} válasza: ${String(felelet).replace(/@Hydra\b/gi, '').slice(0, 500)}\n\n`
    + 'A válasz alapján most már egyértelmű a tény? Ha igen, írd le EGY mondatban, „- ” jellel kezdve, harmadik személyben, minden fontos részlettel („Név + állítás.”). '
    + 'Ha a felhasználó szerint nem igaz, nem fontos, vagy csak vicc volt, illetve még mindig nem egyértelmű, írd: NINCS. Kérdést most már ne írj.';
  try {
    return await kizar(async () => {
      const mm = m || w; if (!mm) return '';
      const r = await mm.createChatCompletion({ messages: [{ role: 'system', content: 'Egy közösségi oldal AI-jának emlékezetét kezeled: csak pontos, a felhasználó által megerősített tényt jegyzel meg.' }, { role: 'user', content: u }], max_tokens: 160, temperature: 0, top_p: 0.9 });
      return gondolatNelkul(r?.choices?.[0]?.message?.content || '').trim();
    });
  } catch (e) { console.warn('Hydra emlék-tisztázás:', e); return ''; }
}
/* ismétlés-hurok felismerése írás közben: a szöveg vége ugyanazt a szakaszt (20–600 karakter) legalább 3-szor ismétli,
   vagy egy legalább 15 karakteres mondat 3-szor is előfordult → a generálás leállítható (utána az ismétlés kitisztítható) */
export function ismetlesHurok(text) {
  const s = String(text || '').replace(/\s+/g, ' ').trim(); if (s.length < 90) return false;
  const v = s.slice(-1800);
  for (let p = 20; p <= 600 && p * 3 <= v.length; p++) { const a = v.slice(-p); if (v.slice(-2 * p, -p) === a && v.slice(-3 * p, -2 * p) === a) return true; }
  const db = new Map(); for (const m of s.split(/(?<=[.!?…])\s+/)) { const k = m.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim(); if (k.length < 15) continue; const n = (db.get(k) || 0) + 1; if (n >= 3) return true; db.set(k, n); }
  return false;
}
const tisztit = s => String(s || '').replace(/@(?:Hydra|Harmat)\b/gi, '').replace(/\s+/g, ' ').trim();
/* hist: [{ nev, text, ai }] – a csatorna utolsó néhány üzenete (a legutolsó a kérdés)
   o.letolthet: a felhasználó rábólintott az ~1 GB-os letöltésre · o.prog: letöltési állapot ({ loaded, total }) */
export async function csetValasz(hist, o = {}) {
  const tip = o.tip || 'hydra';
  if (!(w && wTip === kulcs(tip)) && (nincs || !eros() || !(o.letolthet || await letoltve(tip)))) return '';
  const lock = await ebren();
  try { return await csetGen(hist, o); } finally { try { await lock?.release(); } catch (_) {} }
}
/* A kis modell a „Név: szöveg” csetnaplót hajlamos folytatni (és a korábbi válaszokat szó szerint másolni).
   Ezért: a korábbi AI-válaszok nem mennek be, az előzmény egyetlen tájékoztató blokk, a kérdés külön sor;
   a válaszból levágjuk a név-előtagot és a „folytatott naplót”, és ha mégis egy korábbi válasz ismétlése, újrakérdezünk. */
export const normal = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function tisztitValasz(t, nevek) {
  let o = String(t || '').trim();
  const nevRe = new RegExp('^\\s*(' + nevek.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\s*:\\s*', 'iu'), nagy = /^\s*[\p{Lu}\d_]{2,20}\s*:\s*/u;   // ismert név vagy CSUPA NAGYBETŰS előtag (pl. „SLANDO:”)
  o = o.replace(nevRe, '').replace(nagy, '');
  // ha a modell a csetnaplót folytatja („Valaki: …” új sorban), ott vége a válasznak
  const sorok = o.split('\n'), ki = [];
  for (const [i, l] of sorok.entries()) { if (i && (nevRe.test(l) || nagy.test(l))) break; ki.push(l); }
  return ki.join('\n').trim();
}
async function csetGen(hist, o) {
  const kerdes = hist[hist.length - 1] || { nev: '?', text: '' };
  const elozo = hist.slice(0, -1).filter(h => !h.ai).slice(-4).map(h => `- ${h.nev}: ${tisztit(h.text).slice(0, 300)}`).join('\n');
  const nevek = [...new Set([...hist.map(h => h.nev), 'Hydra', 'Harmat', 'Neptun'])].filter(Boolean);
  const regiAI = hist.filter(h => h.ai).map(h => normal(tisztitValasz(h.text, nevek))).filter(x => x.length > 3);
  const ismetles = t => { const n = normal(t); return regiAI.some(r => r === n || (n.length > 12 && (r.includes(n) || n.includes(r)))); };
  const sys = (String(o.system || '').trim() || HYDRA_PROMPT) + ' Egy közösségi csevegőben vagy. Csak a saját válaszodat írd meg a feltett kérdésre: név, előtag és mások üzenetei nélkül, és ne ismételd a korábbi üzeneteket.' + (o.osszegzes ? osszBlokk(o.osszegzes) : emlekBlokk(o.emlekek));
  const kerd = `${kerdes.nev} ezt kérdezi tőled: ${tisztit(kerdes.text).slice(0, 1500)}`;
  const g = o.gond || new Gondolat();
  // ha elsőre nem sikerül (pl. megszakadt a letöltés), még egyszer nekifut
  for (let k = 0; k < 3; k++) {
    try {
      const tip = o.tip || 'hydra';
      if (!(w && wTip === kulcs(tip))) g.lep('Felébredek – betöltöm a modellt…');
      let m = await kizar(() => modell(o.prog, tip));
      if (g.aktiv?.txt.startsWith('Felébredek')) { g.kesz(`Felébredtem (${holFut || 'kész'})`); const mj = megjegyzes(); if (mj) g.info(mj); }
      const tartalom = (elozo && k < 2 ? `A csevegés előzménye (csak háttérnek):\n${elozo}\n\n` : '') + kerd;
      // ha nem fér bele a munkamemóriába: bővítés (újratöltés nagyobb kontextussal), ha a gép bírja
      { const most = await kontextus(m), kell = await igeny(m, sys, [{ content: tartalom }], tokenKeret(kerdes.text, o.kitalal)), n = kell > most ? ctxKovetkezo(kell, most) : null;
        if (n) { g.lep(`Bővítem a memóriámat (${n} token)…`); await kizar(() => bovitW(n)); m = await kizar(() => modell(o.prog, tip)); g.kesz(`Memória bővítve (${await kontextus(m)} token)`); const mj = megjegyzes(); if (mj) g.info(mj); } }
      g.lep(k ? 'Újragondolom – az előző válaszom nem volt jó…' : 'Gondolkodom…');
      const t0 = performance.now(); let raw = '', t1 = 0, tok = 0, maxT = 0, ujra = true;
      while (ujra) { ujra = false; await o.varj?.(); if (o.megall?.()) break;   // ⏸ szünet: itt vár; ▶ után a megkezdett választ írja tovább
      const ac = new AbortController(), elott = tok, eleje = raw.trimEnd(); raw = eleje;
      await kizar(async () => {
        if (w !== m) throw new Error('modellcsere közben – újra');
        const B = await szukit(m, sys, tartalom, tokenKeret(kerdes.text, o.kitalal));   // mindig férjen bele a kontextusba
        const it = await m.createChatCompletion({ messages: [{ role: 'system', content: B.system }, { role: 'user', content: B.user }, ...(eleje ? [{ role: 'assistant', content: eleje }] : [])], max_tokens: eleje ? Math.max(64, maxT - elott) : (maxT = B.maxTok), abortSignal: ac.signal, temperature: k ? 0.85 : o.kitalal === 'kert' ? 0.85 : o.kitalal ? 0.75 : (o.emlekek?.length || o.osszegzes ? 0 : 0.6), /* emlékekből: sorsolás nélkül (mindenkinek ugyanaz) */ top_p: 0.9, frequency_penalty: 0.5, presence_penalty: 0.3, stream: true });
        for await (const ch of it) {
          if (o.megall?.()) { ac.abort(); break; }   // ⏹ megállítva
          if (o.szunet?.()) { ujra = true; ac.abort(); break; }   // ⏸ a modell közben másnak szabad
          const p = ch?.choices?.[0]?.delta?.content; if (!p) continue;
          if (!t1) { t1 = performance.now(); g.kesz(`${k ? 'Újragondoltam' : 'Gondolkodtam'} (${mp(t1 - t0)})`); g.lep('Írom a választ…'); }
          raw += p; tok++;
          if (tok % 24 === 0 && ismetlesHurok(gondolatNelkul(raw))) { g.info('Ismételni kezdtem magam – leállítottam'); ac.abort(); break; }   // beragadás: nem írja tovább
        }
      });
      }
      if (o.megall?.()) { g.kesz('Megállítva'); const t = tisztitValasz(gondolatNelkul(raw), nevek); return t ? (t + '\n\n⏹ *megállítva*').slice(0, 20000) : ''; }
      if (t1) g.kesz(`Megírtam a választ (${tokMp(tok, performance.now() - t1)})`); else g.kesz('Nem jött válasz');
      const t = tisztitValasz(gondolatNelkul(raw), nevek);
      if (t && !ismetles(t)) return t.slice(0, 9000);
      if (t) g.info('Ez egy korábbi válaszom ismétlése lett – újra');
      console.warn('Hydra – üres vagy ismételt válasz, újra:', t);
    } catch (e) { console.warn('Hydra Csepp (cset):', e); g.kesz('Hiba: ' + String(e?.message || e).slice(0, 60)); if (k || /crash/i.test(e?.message || '')) { if (/crash/i.test(e?.message || '')) osszeomlott(); const r = w; w = null; try { await r?.exit(); } catch (_) {} } }   // előbb ugyanazzal újra, csak utána tölt újra – a régit leállítva
  }
  return '';
}
