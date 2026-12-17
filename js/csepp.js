/* HGWS – Hydra 8 Csepp: a böngészőben futó, kis „AI”. Közös a Hydra oldalnak (eszkozok/hydra/fo.js) és a közösségi csetnek (js/app.js, @Hydra).
   Az EuroLLM 1.7B (wllama) – nincs tartalék válaszoló: ha a modell nem indul, nem válaszol helyette semmi. */
export const WLLAMA_VER = '4.0.0';
export const KIS_MODELL = { repo: 'mradermacher/EuroLLM-1.7B-Instruct-GGUF', file: 'EuroLLM-1.7B-Instruct.Q4_K_M.gguf', mb: 1000 };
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
const libLoad = () => lib || (lib = import(BASE + 'index.js'));
export async function letoltve() {
  if (nincs || !eros()) return false;
  try {
    const { CacheManager } = await libLoad();
    const l = await new CacheManager().list();
    return l.some(e => e.name.endsWith(KIS_MODELL.file) && (!e.metadata?.originalSize || e.size === e.metadata.originalSize));
  } catch (_) { return false; }
}
let wp = null;
function modell(prog) {
  if (w) return Promise.resolve(w);
  return wp || (wp = (async () => {
    const { Wllama } = await libLoad();
    const x = new Wllama({ default: BASE + 'wasm/wllama.wasm' }, { suppressNativeLog: true, allowOffline: true });
    await x.loadModelFromHF({ repo: KIS_MODELL.repo, file: KIS_MODELL.file }, { n_ctx: 2048, progressCallback: p => prog?.(p) });
    return (w = x);
  })().finally(() => { wp = null; }));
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
  // ha elsőre nem sikerül (pl. megszakadt a letöltés), még egyszer nekifut
  for (let k = 0; k < 2; k++) {
    try {
      const m = await modell(o.prog);
      const messages = [{ role: 'system', content: HYDRA_PROMPT + ' Egy közösségi csevegőben vagy, ahol többen beszélgetnek; annak válaszolj, aki megszólított.' },
        ...hist.slice(-6).map(h => ({ role: h.ai ? 'assistant' : 'user', content: h.ai ? tisztit(h.text).slice(0, 500) : `${h.nev}: ${tisztit(h.text).slice(0, 500)}` }))];
      const r = await m.createChatCompletion({ messages, max_tokens: 320, temperature: 0.6, top_p: 0.9, frequency_penalty: 0.5, presence_penalty: 0.3 });
      const t = String(r?.choices?.[0]?.message?.content || '').trim();
      if (t) return t.slice(0, 1500);
    } catch (e) { console.warn('Hydra Csepp (cset):', e); w = null; }
  }
  return '';
}
