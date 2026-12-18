/* HGWS – Hydra 8 Csepp: a böngészőben futó, kis „AI”. Közös a Hydra oldalnak (eszkozok/hydra/fo.js) és a közösségi csetnek (js/app.js, @Hydra).
   Az EuroLLM 1.7B (wllama) – nincs tartalék válaszoló: ha a modell nem indul, nem válaszol helyette semmi. */
export const WLLAMA_VER = '4.0.0';
export const KIS_MODELL = { repo: 'mradermacher/EuroLLM-1.7B-Instruct-GGUF', file: 'EuroLLM-1.7B-Instruct.Q4_K_M.gguf', mb: 1000 };
// telefonon ugyanez a modell kisebb (3 bites) változatban: kevesebb memória, gyorsabb – ha a nagyobb már le van töltve, az marad
export const KIS_MOBIL = { repo: 'QuantFactory/EuroLLM-1.7B-Instruct-GGUF', file: 'EuroLLM-1.7B-Instruct.Q3_K_M.gguf', mb: 880 };
// rövid és egyszerű: a kis modell a hosszú, „meta” utasítást hajlamos szó szerint visszamondani
export const HYDRA_PROMPT = 'Hydra vagy, a HGWS öntözéstechnikai weboldal barátságos chatbotja. Röviden, két-három mondatban, magyarul válaszolj a kérdésre. '
  + 'Háttértudás: a HGWS öntözőrendszerekkel és PLC-vezérléssel foglalkozik. Szilárd a HGWS vicces ősellensége, akit szívesen ugratsz.';

/* ---------- a közösségi cset válasza ----------
   Ha a modell még nincs letöltve, a cset előbb rákérdez (~1 GB); nem letöltve, rábólintás nélkül nem válaszol. */
const BASE = `https://cdn.jsdelivr.net/npm/@wllama/wllama@${WLLAMA_VER}/esm/`;
// fut-e a kis modell ezen a gépen: telefonon is (lassabban), csak a nagyon kevés memóriás eszközökön nem
export const mobil = () => !!(navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''));
export const futhat = () => typeof WebAssembly === 'object' && !!navigator.storage?.getDirectory && (navigator.deviceMemory || 4) >= 3;
const eros = futhat;
let lib = null, w = null, nincs = false;
const libLoad = () => lib || (lib = import(BASE + 'index.js').catch(e => { lib = null; throw e; }));
async function tarban() {
  try {
    const { CacheManager } = await libLoad();
    const l = await new CacheManager().list(), ok = f => l.some(e => e.name.endsWith(f) && (!e.metadata?.originalSize || e.size === e.metadata.originalSize));
    return ok(KIS_MODELL.file) ? KIS_MODELL : ok(KIS_MOBIL.file) ? KIS_MOBIL : null;
  } catch (_) { return null; }
}
export async function letoltve() { return !nincs && eros() && !!(await tarban()); }
// melyik változat és mekkora a letöltés ezen a gépen (MB)
export async function valtozat() { return (await tarban()) || (mobil() ? KIS_MOBIL : KIS_MODELL); }
/* telefonon: kisebb kontextus és rövidebb válasz – kevesebb memória, hamarabb kész */
export const profil = () => mobil() ? { n_ctx: 2048, max_tokens: 260, hist: 10 } : { n_ctx: 4096, max_tokens: 400, hist: 14 };
/* az előzményekből annyit küldünk, amennyi a kontextusba belefér (rendszerutasítás + előzmények + a válasz helye) –
   így hosszú beszélgetésnél sem telik be; a legutolsó üzenet mindig megy */
export async function illeszt(m, system, hist, maxTok) {
  let ctx = 2048; try { ctx = m.getLoadedContextInfo()?.n_ctx || ctx; } catch (_) {}
  const db = async s => { try { return (await m.tokenize(s)).length + 8; } catch (_) { return Math.ceil(s.length / 2.5) + 8; } };
  let keret = ctx - maxTok - 48 - await db(system);
  const ki = [];
  for (let i = hist.length - 1; i >= 0; i--) {
    let h = hist[i], n = await db(h.content);
    if (n > keret) {
      if (ki.length) break;
      h = { ...h, content: h.content.slice(-Math.max(200, Math.floor(keret * 2.2))) }; n = await db(h.content);   // egyetlen túl hosszú üzenet: a végét tartjuk meg
    }
    ki.unshift(h); keret -= n;
  }
  return [{ role: 'system', content: system }, ...ki];
}
/* betöltés lépcsőzetesen: először alapból (WebGPU, ha van), ha az nem megy, csak processzoron, végül kisebb kontextussal.
   A letöltött fájl a böngésző tárában marad, így az újabb próbák már nem töltenek le semmit. */
export async function betolt(prog) {
  const { Wllama } = await libLoad(), M = await valtozat(), p = profil();
  // a K-gyorsítótár 8 bites: kevesebb memória a nagyobb kontextushoz; ctx_shift: ha mégis betelne, nem hal meg
  const kozos = { cache_type_k: 'q8_0', ctx_shift: true };
  const lepcsok = [{ n_ctx: p.n_ctx }, { n_ctx: p.n_ctx, n_gpu_layers: 0 }, ...(p.n_ctx > 2048 ? [{ n_ctx: 2048, n_gpu_layers: 0 }] : []), { n_ctx: 1024, n_gpu_layers: 0 }].map(l => ({ ...kozos, ...l }));
  let hiba = null;
  for (const l of lepcsok) {
    const x = new Wllama({ default: BASE + 'wasm/wllama.wasm' }, { suppressNativeLog: true, allowOffline: true });
    try { await x.loadModelFromHF({ repo: M.repo, file: M.file }, { ...l, progressCallback: q => prog?.(q) }); return x; }
    catch (e) { hiba = e; console.warn('Hydra – betöltés nem ment', l, e); try { await x.exit(); } catch (_) {} }
  }
  throw hiba;
}
/* a képernyő ne aludjon el letöltés / válasz közben (telefonon a háttérbe tett lap leáll) */
export async function ebren() { try { return await navigator.wakeLock?.request('screen'); } catch (_) { return null; } }
let wp = null;
function modell(prog) {
  if (w) return Promise.resolve(w);
  return wp || (wp = betolt(prog).then(x => (w = x)).finally(() => { wp = null; }));
}
/* 'kesz': a modell itt van (vagy már fut) · 'letoltes': ez a gép elbírja, de még ~1 GB-ot le kell tölteni · 'nem': csak a kulcsszavas válaszoló */
export async function allapot() {
  if (w) return 'kesz';
  if (nincs || !eros()) return 'nem';
  try { await libLoad(); } catch (_) { nincs = true; return 'nem'; }
  return (await letoltve()) ? 'kesz' : 'letoltes';
}
const tisztit = s => String(s || '').replace(/@Hydra\b/gi, '').replace(/\s+/g, ' ').trim();
/* hist: [{ nev, text, ai }] – a csatorna utolsó néhány üzenete (a legutolsó a kérdés)
   o.letolthet: a felhasználó rábólintott az ~1 GB-os letöltésre · o.prog: letöltési állapot ({ loaded, total }) */
export async function csetValasz(hist, o = {}) {
  if (!w && (nincs || !eros() || !(o.letolthet || await letoltve()))) return '';
  const lock = await ebren();
  try { return await csetGen(hist, o); } finally { try { await lock?.release(); } catch (_) {} }
}
async function csetGen(hist, o) {
  // ha elsőre nem sikerül (pl. megszakadt a letöltés), még egyszer nekifut
  for (let k = 0; k < 2; k++) {
    try {
      const m = await modell(o.prog);
      const messages = await illeszt(m, HYDRA_PROMPT + ' Egy közösségi csevegőben vagy, ahol többen beszélgetnek; annak válaszolj, aki megszólított.',
        hist.slice(-8).map(h => ({ role: h.ai ? 'assistant' : 'user', content: h.ai ? tisztit(h.text).slice(0, 1500) : `${h.nev}: ${tisztit(h.text).slice(0, 1500)}` })), Math.min(320, profil().max_tokens));
      const r = await m.createChatCompletion({ messages, max_tokens: Math.min(320, profil().max_tokens), temperature: 0.6, top_p: 0.9, frequency_penalty: 0.5, presence_penalty: 0.3 });
      const t = String(r?.choices?.[0]?.message?.content || '').trim();
      if (t) return t.slice(0, 1500);
    } catch (e) { console.warn('Hydra Csepp (cset):', e); if (k) { const r = w; w = null; try { await r?.exit(); } catch (_) {} } }   // előbb ugyanazzal újra, csak utána tölt újra – a régit leállítva
  }
  return '';
}
