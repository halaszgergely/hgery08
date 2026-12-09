/* HGWS – nyelvválasztás (magyar / angol).
   A felület magyarul készül; angol nyelvnél ez a modul a megjelenő szövegeket a js/i18n/en.js szótár alapján cseréli le
   (szövegcsomópontok + title / placeholder / aria-label / alt attribútumok), és figyeli az oldal változásait is.
   Így az új nézetekhez nem kell külön kódot írni: elég a magyar szöveget és az angol párját felvenni a szótárba.
   Felhasználói tartalom (üzenetek, hozzászólások, bemutatkozás) nem fordítódik – lásd NO.
   Használat:  import { t, lang, setLang } from './i18n.js?v=202612090819';   t('Mentés') → 'Save' angolul.
   A nyelv forrása: belépve a users/{uid}.lang mező (az app.js állítja be), egyébként localStorage.hgws_lang, alapból magyar. */
import EN0 from './i18n/en.js?v=202612090819';
import EN1 from './i18n/en-tartalom.js?v=202612090819';
const EN = { ...EN0, ...EN1 };

const KEY = 'hgws_lang', LANGS = ['hu', 'en'];
const read = () => { try { const v = localStorage.getItem(KEY); return LANGS.includes(v) ? v : 'hu'; } catch (_) { return 'hu'; } };
let cur = read();
const setLoc = () => { globalThis.HG_LOC = cur === 'en' ? 'en-GB' : 'hu-HU'; document.documentElement.lang = cur; };
setLoc();

export const lang = () => cur;
export const loc = () => globalThis.HG_LOC;

/* ---------- szótár: pontos egyezések + mintás (változót tartalmazó) bejegyzések ---------- */
const norm = s => s.replace(/\s+/g, ' ').trim();
const exact = new Map(), pats = [], tmpl = new Map();   // tmpl: minden bejegyzés változatlanul (a t() ebből fordít)
for (const [hu, en] of Object.entries(EN)) {
  const k = norm(hu); tmpl.set(k, en);
  if (!/\{\d+\}/.test(k)) { exact.set(k, en); continue; }
  const names = [];
  const re = new RegExp('^' + k.split(/(\{\d+\})/).map(p => { const m = p.match(/^\{(\d+)\}$/); if (m) { names.push(m[1]); return '(.*?)'; } return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('') + '$');
  pats.push({ re, names, en, lit: k.replace(/\{\d+\}/g, '').length });
}
pats.sort((a, b) => b.lit - a.lit);   // a hosszabb fix szöveg az erősebb egyezés
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m);

/* egy szöveg angol párja (vagy null, ha nincs) */
function tr(text) {
  const k = norm(text); if (!k) return null;
  const e = exact.get(k); if (e != null) return e;
  if (k.length > 400) return null;
  for (const p of pats) {
    const m = k.match(p.re); if (!m) continue;
    const v = {}; p.names.forEach((n, i) => { const g = m[i + 1]; v[n] = exact.get(norm(g)) ?? g; });
    return fill(p.en, v);
  }
  return null;
}

/* kódból: t('magyar szöveg', { változók }) – magyarul a változókat tölti be, angolul a szótárból fordít */
export function t(hu, vars) { if (cur === 'hu') return fill(hu, vars); const e = tmpl.get(norm(hu)); return fill(e != null ? e : hu, vars); }

/* ---------- DOM-fordító ---------- */
const NO = '.mt,.ct,.irt,.pbio:not(.hint),.ttl-user,[translate="no"],[data-noi18n],script,style,textarea,code,pre,[contenteditable="true"]';
const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
const origText = new WeakMap(), origAttr = new WeakMap(), touched = new Set();
let busy = false;

function skip(el) { return !el || el.nodeType !== 1 ? false : !!el.closest(NO); }
function doText(n) {
  const p = n.parentElement; if (!p || skip(p)) return;
  const v = n.nodeValue; if (!v || !/[A-Za-zÀ-ž]/.test(v)) return;
  const o = origText.get(n);
  if (o && o.en === v) return;              // már a mi fordításunk
  const en = tr(v); if (en == null) { if (o) origText.delete(n); return; }
  const lead = v.match(/^\s*/)[0], trail = v.match(/\s*$/)[0], out = lead + en + trail;
  origText.set(n, { hu: v, en: out }); touched.add(new WeakRef(n)); n.nodeValue = out;
}
function doAttrs(el) {
  if (skip(el) && !el.matches?.('input,textarea')) return;
  for (const a of ATTR) {
    const v = el.getAttribute(a); if (!v) continue;
    const rec = origAttr.get(el) || {}; if (rec[a] && rec[a].en === v) continue;
    const en = tr(v); if (en == null) continue;
    rec[a] = { hu: v, en }; origAttr.set(el, rec); touched.add(new WeakRef(el)); el.setAttribute(a, en);
  }
}
function walk(root) {
  if (root.nodeType === 3) return doText(root);
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  if (root.nodeType === 1) { if (skip(root)) return; doAttrs(root); }
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => { if (n.nodeType === 1 && n.matches(NO)) { if (n.matches('textarea')) doAttrs(n); return NodeFilter.FILTER_REJECT; } return NodeFilter.FILTER_ACCEPT; } });
  let n; while ((n = tw.nextNode())) n.nodeType === 3 ? doText(n) : doAttrs(n);
}
function doTitle() { const d = document.title, o = origText.get(document); if (o && o.en === d) return; const en = tr(d); if (en != null) { origText.set(document, { hu: d, en }); document.title = en; } }

const mo = new MutationObserver(list => {
  if (busy) return; busy = true;
  try {
    for (const r of list) {
      if (r.type === 'childList') r.addedNodes.forEach(walk);
      else if (r.type === 'characterData') doText(r.target);
      else if (r.type === 'attributes') doAttrs(r.target);
    }
    doTitle();
  } finally { mo.takeRecords(); busy = false; }
});
function startObs() { mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); }

function translateAll() { busy = true; try { walk(document.documentElement); doTitle(); } finally { mo.takeRecords(); busy = false; } }
function restoreAll() {
  busy = true;
  try {
    for (const w of touched) { const n = w.deref(); if (!n) continue;
      if (n.nodeType === 3) { const o = origText.get(n); if (o && n.nodeValue === o.en) n.nodeValue = o.hu; origText.delete(n); }
      else { const r = origAttr.get(n); if (r) for (const a in r) if (n.getAttribute(a) === r[a].en) n.setAttribute(a, r[a].hu); origAttr.delete(n); } }
    touched.clear(); const o = origText.get(document); if (o && document.title === o.en) document.title = o.hu; origText.delete(document);
  } finally { mo.takeRecords(); busy = false; }
}

function boot() { if (cur === 'en') { translateAll(); startObs(); } }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true }); else boot();

/* nyelvváltás újratöltés nélkül; a nézetek a 'hgws:lang' eseményre rajzolják újra magukat */
export function setLang(l, { save = true } = {}) {
  if (!LANGS.includes(l) || l === cur) return false;
  cur = l; setLoc();
  if (save) try { localStorage.setItem(KEY, l); } catch (_) {}
  if (l === 'en') { translateAll(); startObs(); } else { mo.disconnect(); restoreAll(); }
  window.dispatchEvent(new CustomEvent('hgws:lang', { detail: l }));
  // a beágyazott játékkeretek (arcade.html) is kapják meg
  document.querySelectorAll('iframe').forEach(f => { try { f.contentWindow?.postMessage({ hgws: 'lang', lang: l }, location.origin); } catch (_) {} });
  return true;
}

/* beágyazott oldalakban (arcade.html) a szülőtől jövő nyelvváltás */
addEventListener('message', e => { if (e.origin === location.origin && e.data?.hgws === 'lang') setLang(e.data.lang); });
addEventListener('storage', e => { if (e.key === KEY && LANGS.includes(e.newValue)) setLang(e.newValue, { save: false }); });

/* fejlesztéshez: angolul le nem fordított szövegek listája a konzolban – HGWS_I18N.missing() */
globalThis.HGWS_I18N = { lang, setLang, t, missing() { const out = new Set(); const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { const v = norm(n.nodeValue || ''); if (v && /[áéíóöőúüű]/i.test(v) && !skip(n.parentElement)) out.add(v); } return [...out]; } };
