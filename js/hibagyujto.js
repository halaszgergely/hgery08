/* HGWS – hibagyűjtő. A főoldal és minden azonos eredetű iframe (játékok, eszközök, az arcade.html és az abban futó játék)
   JavaScript-hibáit összegyűjti a Firestore hibak/{hash} gyűjteményébe, amit a Kezelés → Statisztika mutat.
   A játékokhoz nem kell hozzányúlni: a szülő oldal akasztja rá a figyelőt az iframe-ek ablakaira.
   Takarékos: azonos hiba egy dokumentum (db számláló), egy munkameneten belül egyszer, eszközönként fél óránként legfeljebb egyszer,
   munkamenetenként legfeljebb 15 írás; a szabály is csak 10 másodpercenként enged növelést ugyanarra a hibára. */
import { FB, auth, db } from './core.js?v=202612090808';

const LATOTT = new Set(), KEY = 'hgws_hibak', SZUNET = 30 * 60e3, MAX = 15;
let irt = 0;
const ZAJ = /^Script error\.?$|ResizeObserver loop|^Load failed$|^cancelled$|AbortError|The play\(\) request was interrupted|NotAllowedError: play\(\)/i;

const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const ut = u => { try { const x = new URL(u, location.href); return x.origin === location.origin ? x.pathname.replace(/^\//, '') || 'index.html' : null; } catch (_) { return null; } };
function helye(w) {
  try {
    const p = w.location.pathname;
    const m = p.match(/\/(jatekok|eszkozok)\/([\w-]+)/); if (m) return m[1] + '/' + m[2];
    if (/arcade\.html$/.test(p)) return 'arcade';
    return '#/' + ((w.location.hash.match(/^#\/([\w-]+)/) || [])[1] || '');
  } catch (_) { return '?'; }
}
const bongeszo = () => { const u = navigator.userAgent; const b = (u.match(/(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/) || [])[0]?.replace('Version', 'Safari') || 'ismeretlen'; return (b + (/Mobi|Android|iPhone/.test(u) ? ' · mobil' : '')).slice(0, 80); };
function friss(h) { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'), t = Date.now(); if (t - (o[h] || 0) < SZUNET) return false; for (const k in o) if (t - o[k] > SZUNET) delete o[k]; o[h] = t; localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (_) { return true; } }

/* egy hiba bejelentése: { msg, src, sor, hol, tipus } */
async function jelent(x) {
  if (!auth?.currentUser || !db || irt >= MAX) return;
  const msg = String(x.msg || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (!msg || ZAJ.test(msg)) return;
  const src = (x.src || '').slice(0, 200), sor = Math.max(0, Math.min(1e7, x.sor | 0)), hol = String(x.hol || '').slice(0, 60);
  const h = 'h' + fnv(msg + '|' + src + '|' + sor) + fnv(hol + msg);
  if (LATOTT.has(h)) return; LATOTT.add(h); if (!friss(h)) return;
  irt++;
  const ref = FB.doc(db, 'hibak', h), ua = bongeszo();
  // először létrehozni próbáljuk (új hiba); ha már létezik, a szabály ezt elutasítja, és akkor csak a számlálót növeljük
  try { await FB.setDoc(ref, { msg, src, sor, hol, tipus: x.tipus === 'promise' ? 'promise' : 'hiba', db: 1, elso: FB.serverTimestamp(), utolso: FB.serverTimestamp(), ua }); }
  catch (_) { try { await FB.updateDoc(ref, { db: FB.increment(1), utolso: FB.serverTimestamp(), ua }); } catch (_) {} }
}

function hibabol(e, w) {
  const er = e.error, st = er?.stack || '';
  const fr = st.match(/(https?:\/\/[^\s)]+?):(\d+):\d+/);
  const src = ut(e.filename || fr?.[1] || ''); if (src === null && (e.filename || fr)) return;   // idegen szkript (bővítmény, YouTube…)
  jelent({ msg: (er?.name && er.message ? er.name + ': ' + er.message : e.message), src: src || '', sor: e.lineno || +fr?.[2] || 0, hol: helye(w) });
}
function igeretbol(e, w) {
  const r = e.reason, st = r?.stack || '';
  const fr = st.match(/(https?:\/\/[^\s)]+?):(\d+):\d+/); if (fr && ut(fr[1]) === null) return;
  if (r?.code && /^(permission-denied|unavailable|failed-precondition|resource-exhausted|cancelled|deadline-exceeded)$/.test(r.code)) return;   // Firestore-hálózati zaj
  jelent({ msg: r && typeof r === 'object' && r.message ? ((r.name || 'Error') + ': ' + r.message) : typeof r === 'string' ? r : 'Elutasított ígéret: ' + (() => { try { return JSON.stringify(r).slice(0, 200); } catch (_) { return String(r); } })(), src: fr ? ut(fr[1]) : '', sor: +fr?.[2] || 0, hol: helye(w), tipus: 'promise' });
}

/* egy ablakra és a benne később megjelenő iframe-ekre. Az iframe új dokumentumát a betöltés elején elkapjuk (100 ms-os figyelés),
   hogy a betöltéskor dobott hibák (pl. szintaktikai hiba egy modulban) se vesszenek el */
const FIGYELT = new WeakSet(), KERETEK = new Set();
let ora = 0;
function figyel(w) {
  let d; try { d = w?.document; if (!d || FIGYELT.has(d)) return; } catch (_) { return; }   // idegen eredet; a kulcs a dokumentum, mert navigáláskor az ablakobjektum ugyanaz marad
  FIGYELT.add(d);
  w.addEventListener('error', e => { if (e.target === w || e.target === w.document || !e.target?.tagName) hibabol(e, w); }, true);
  w.addEventListener('unhandledrejection', e => igeretbol(e, w));
  const uj = n => { if (n.tagName === 'IFRAME') keret(n); else n.querySelectorAll?.('iframe').forEach(keret); };
  try { new w.MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && uj(n)))).observe(w.document, { childList: true, subtree: true }); } catch (_) {}
  w.document.querySelectorAll('iframe').forEach(keret);
  // a js/hiba-elo.js által a betöltés elején összegyűjtött hibák
  try { w.__hgFigyelt = true; (w.__hgHibak || []).splice(0).forEach(x => x.t === 'p' ? igeretbol(x.e, w) : hibabol(x.e, w)); } catch (_) {}
}
function nez(f) { try { const w = f.contentWindow; if (w && w.location.href !== 'about:blank' && w.location.origin === location.origin) figyel(w); } catch (_) {} }
function keret(f) {
  KERETEK.add(f); f.addEventListener('load', () => nez(f)); nez(f);
  if (!ora) ora = setInterval(() => { for (const k of KERETEK) { if (!k.isConnected) KERETEK.delete(k); else nez(k); } if (!KERETEK.size) { clearInterval(ora); ora = 0; } }, 100);
}

export function indit() { if (location.hostname === 'localhost' && !/[?&]hibak/.test(location.search)) return; figyel(window); }
export { jelent as _jelent };
