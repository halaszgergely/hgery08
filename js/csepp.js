/* HGWS – Hydra 8 Csepp: a böngészőben futó, kis „AI”. Közös a Hydra oldalnak (eszkozok/hydra/fo.js) és a közösségi csetnek (js/app.js, @Hydra).
   Erős gépen az EuroLLM 1.7B (wllama), különben – vagy ha a modell nem tölthető be – az ELIZA-szerű kulcsszavas válaszoló. */
export const WLLAMA_VER = '4.0.0';
export const KIS_MODELL = { repo: 'mradermacher/EuroLLM-1.7B-Instruct-GGUF', file: 'EuroLLM-1.7B-Instruct.Q4_K_M.gguf', mb: 1000 };
// rövid és egyszerű: a kis modell a hosszú, „meta” utasítást hajlamos szó szerint visszamondani
export const HYDRA_PROMPT = 'Hydra vagy, a HGWS öntözéstechnikai weboldal barátságos chatbotja. Röviden, két-három mondatban, magyarul válaszolj a kérdésre. '
  + 'Háttértudás: a HGWS öntözőrendszerekkel és PLC-vezérléssel foglalkozik. Szilárd a HGWS vicces ősellensége, akit szívesen ugratsz.';
const pick = a => a[Math.floor(Math.random() * a.length)];

export const ELIZA = [
  [/szil[áa]rd/i, ['Szilárd? Róla a víznyomásom is leesik… 😄 De maradjunk a hasznos témáknál!', 'Szilárd a HGWS ősellensége. Állítólag egyszer időzítő nélkül, kézzel locsolt.', 'Ahol Szilárd jár, ott kiszárad a gyep. (Viccelek. Talán.)']],
  [/plc|létra|ladder|siemens|step ?7|tia portal|omron|relé|időzítő|timer/i, ['A PLC lényege egyszerű: beolvassa a **bemeneteket**, lefuttatja a programot, aztán beállítja a **kimeneteket** – és ezt ismétli másodpercenként sokszor.', 'PLC-nél én mindig a bemenetek és kimenetek listájával kezdem. Mit szeretnél vezérelni vele?', 'Egy öntözőrendszerhez elég egy kis PLC: időzítő, pár mágnesszelep kimenet, és egy esőérzékelő bemenet.']],
  [/sz[óo]r[óo]fej|fúvók|rotor|csepegtet|mágnesszelep/i, ['A szórófejnél a lényeg az átfedés: minden fej érje el a szomszédját, különben száraz foltok maradnak.', 'Kis területre fix (spray) fej, nagy gyepre rotoros – ágyásba pedig csepegtető cső való.', 'Ha egy szórófej csak köpköd, először a szűrőjét nézd meg: gyakran csak eltömődött.']],
  [/mennyit|mennyi víz|hányszor|milyen gyakran|mikor (locsol|öntöz)/i, ['Ökölszabály: a gyepnek hetente kb. **25–30 mm** víz kell, inkább ritkábban és alaposan, mint naponta kevéset.', 'Hajnalban locsolj: akkor a legkisebb a párolgás, és a fű nem marad éjszakára vizes.', 'Nyári hőségben heti 2–3 alapos öntözés többet ér, mint a mindennapi locsolgatás.']],
  [/locsol|öntöz|gyep|pázsit|fű|kert|virág|növény|paradicsom/i, ['Az öntözésnél a talaj a főnök: homokos talajra gyakrabban és kevesebbet, agyagosra ritkábban és többet.', 'Jó kérdés a kertről! Mekkora területről és milyen növényekről van szó?', 'A legtöbb növény a gyökerénél szereti a vizet, nem a levelén – főleg tűző napon.']],
  [/víz|eső|csap|tömlő|slag|kút|szivattyú|nyomás/i, ['Tudtad? Egy csöpögő csap évente akár több ezer liter vizet is elpazarol.', 'A víznyomás a rendszer lelke: ha kevés, a szórófejek csak szomorúan bugyognak.', 'Az esővíz a növények kedvence – lágy, és ingyen van.']],
  [/vers|rím|költemény/i, ['Csepp a cseppre, fej a fejre,\nvíz permetez minden kertre.\nForog a rotor, zöldül a gyep –\nés a HGWS-nél ez így is szép. 💧', 'Hajnalban, mikor alszik a város,\néled a szelep, kattan a vezérlés.\nSuttog a szórófej, csendes és páros:\nígy lesz a gyepből zöld ölelés.']],
  [/vicc|poén|nevettess/i, ['Miért nem megy a szórófej bulizni? Mert mindig ő áztat el mindenkit. 💦', 'Két csepp beszélget: – Te is lefelé? – Aha, amíg a gravitáció bírja.']],
  [/ki vagy|mi vagy|hogy hívnak|mit tudsz|ki készített|ki csinált|chatgpt|qwen|gemini|igazi ai/i, ['Hydra vagyok, a HGWS mesterséges intelligenciája. 💧 Locsolás, PLC, vagy bármi más – kérdezz bátran!', 'Én a Hydra vagyok: vízből vagyok, és adatból. Miben segíthetek?']],
  [/kösz|thx|thanks|hálás/i, ['Szívesen! 💧 Ha kell még valami, itt csordogálok.', 'Nagyon szívesen! Jó locsolást!']],
  [/hogy vagy|mizu|mi újság|mi a helyzet/i, ['Jól, köszi – a víznyomásom stabil! Veled mi a helyzet?', 'Csordogálok. 😄 Miben segíthetek?']],
  [/időjárás|meleg|hőség|kánikula|fagy|tél|nyár|ősz|tavasz/i, ['Hőségben hajnalban locsolj, fagy előtt pedig vízteleníts: a csőben maradt víz szétfeszítheti a rendszert.', 'Az időjárást nem látom innen, de egy esőérzékelő sok fölösleges locsolástól megkímél.']],
  [/(^|\s)(szia|sziasztok|hali|hell[oó]|üdv|cs[áa]|hey|hi)([\s!.,?]|$)|jó (reggelt|napot|estét)/i, ['Szia! 💧 Miben segíthetek ma?', 'Üdv a HGWS-nél! Mit locsoljunk meg ma?', 'Csobbanj be bátran: miről beszélgessünk?']],
  [/miért/i, ['Jó kérdés! Szerinted mi lehet az oka?', 'Ennek több oka is lehet. Mesélj kicsit többet a helyzetről!']],
  [/segíts|segítség|hogyan|hogy kell|mit csináljak/i, ['Persze, segítek! Írd le pár mondatban, pontosan mit szeretnél elérni.', 'Menjünk lépésenként: mi az első dolog, ami nem megy?']],
  [/\?\s*$/, ['Ez egy mély vizű kérdés. 🌊 Pontosítanád egy kicsit, mire gondolsz?', 'Hm, ezt több irányból is meg lehet közelíteni. Mi a legfontosabb neked ebből?', 'Jó kérdés! Mondj egy kicsit több részletet, hogy pontosabb választ adhassak.']]
];
export const ELIZA_ALAP = ['Értem. Mesélj erről egy kicsit többet!', 'Érdekes! És ez hogyan kapcsolódik ahhoz, amit szeretnél elérni?', 'Folytasd csak, figyelek. 💧', 'Ezt még át kell öblítenem a csöveimen. Kifejtenéd bővebben?'];
export function eliza(text, utolso = '') {
  const opts = (ELIZA.find(([re]) => re.test(text)) || [0, ELIZA_ALAP])[1];
  let a = pick(opts);
  for (let i = 0; i < 4 && a === utolso && opts.length > 1; i++) a = pick(opts);
  return a;
}

/* ---------- a közösségi cset válasza ----------
   A modellt csak akkor használja, ha ebben a böngészőben már le van töltve (a Hydra oldalon, „Hydra 8 Csepp”-pel):
   a csetben nem indítunk el egy ~1 GB-os letöltést. Különben az ELIZA válaszol. */
const BASE = `https://cdn.jsdelivr.net/npm/@wllama/wllama@${WLLAMA_VER}/esm/`;
// elég erős-e a gép a kis modellhez (ugyanaz a feltétel, mint a Hydra oldalon)
const eros = () => {
  if (navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')) return false;
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) return false;
  if (typeof WebAssembly !== 'object' || !navigator.storage?.getDirectory) return false;
  return (navigator.deviceMemory || 8) >= 4 && (navigator.hardwareConcurrency || 4) >= 4;
};
let lib = null, w = null, nincs = false, csetUtolso = '';
const libLoad = () => lib || (lib = import(BASE + 'index.js'));
async function letoltve() {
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
  const kerdes = tisztit(hist[hist.length - 1]?.text);
  if (w || (!nincs && eros() && (o.letolthet || await letoltve()))) {
    try {
      const m = await modell(o.prog);
      const messages = [{ role: 'system', content: HYDRA_PROMPT + ' Egy közösségi csevegőben vagy, ahol többen beszélgetnek; annak válaszolj, aki megszólított.' },
        ...hist.slice(-6).map(h => ({ role: h.ai ? 'assistant' : 'user', content: h.ai ? tisztit(h.text).slice(0, 500) : `${h.nev}: ${tisztit(h.text).slice(0, 500)}` }))];
      const r = await m.createChatCompletion({ messages, max_tokens: 180, temperature: 0.6, top_p: 0.9, frequency_penalty: 0.5, presence_penalty: 0.3 });
      const t = String(r?.choices?.[0]?.message?.content || '').trim();
      if (t) return t.slice(0, 1500);
    } catch (e) { console.warn('Hydra Csepp (cset):', e); nincs = true; w = null; }
  }
  await new Promise(r => setTimeout(r, 700 + Math.random() * 1100));
  return (csetUtolso = eliza(kerdes || '?', csetUtolso));
}
