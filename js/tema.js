/* HGWS – szezonális témák (most: karácsony). Kikapcsolva semmit nem tölt be.
   Döntés: 1) ?tema=karacsony | ?tema=ki az URL-ben (csak erre a munkamenetre)  2) a felhasználó beállítása (hgws_tema: auto | be | ki)
           3) az admin felülbírálása (meta/tema → { mod: 'auto' | 'be' | 'ki' }, az app.js adja át)  4) auto: december 1. – január 6.
   A felhasználó „ki” beállítása mindig győz; az admin „be” csak az „auto” beállításúakra hat.
   Új szezonális téma: egy újabb bejegyzés a TEMAK-ban (időszak + css + js), a többi magától működik. */
const TEMAK = {
  karacsony: { css: new URL('../css/tema-karacsony.css', import.meta.url).href, js: './tema-karacsony.js', aktiv: d => (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() <= 6) }
};
const K = { pref: 'hgws_tema', ho: 'hgws_ho', anim: 'hgws_tema_anim', url: 'hgws_tema_url' };
const V = new URL(import.meta.url).search;
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };

// URL-paraméter: előnézet / kikapcsolás erre a munkamenetre
try { const q = new URLSearchParams(location.search).get('tema'); if (q) sessionStorage.setItem(K.url, q === 'ki' || q === 'off' ? 'ki' : q in TEMAK ? q : ''); } catch (_) {}

let adminMod = 'auto', aktiv = null, fx = null, linkEl = null;
export const pref = () => { const v = ls.get(K.pref, 'auto'); return ['auto', 'be', 'ki'].includes(v) ? v : 'auto'; };
export const snow = () => ls.get(K.ho, '1') !== '0';
export const anim = () => ls.get(K.anim, '1') !== '0';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function melyik() {
  let u = ''; try { u = sessionStorage.getItem(K.url) || ''; } catch (_) {}
  if (u === 'ki') return null; if (u && TEMAK[u]) return u;
  const p = pref(); if (p === 'ki') return null;
  const naptar = Object.keys(TEMAK).find(k => TEMAK[k].aktiv(new Date())) || null;
  if (p === 'be') return naptar || 'karacsony';
  if (adminMod === 'ki') return null;
  if (adminMod === 'be') return naptar || 'karacsony';
  return naptar;
}
/* éppen aktív téma neve (vagy null) – a beállításoknál kell */
export const active = () => aktiv;

async function apply() {
  const t = melyik();
  if (t === aktiv) { fx?.config({ snow: snow(), anim: anim() && !reduce() }); return; }
  if (aktiv) { fx?.stop(); fx = null; linkEl?.remove(); linkEl = null; document.documentElement.removeAttribute('data-tema'); }
  aktiv = t; if (!t) return;
  const T = TEMAK[t];
  linkEl = document.createElement('link'); linkEl.rel = 'stylesheet'; linkEl.href = T.css + V; linkEl.dataset.tema = t; document.head.appendChild(linkEl);
  document.documentElement.setAttribute('data-tema', t);
  try { const m = await import(T.js + V); if (aktiv !== t) return; fx = m; m.start({ snow: snow(), anim: anim() && !reduce() }); } catch (e) { console.warn('téma', e); }
}

/* beállítások / admin felől */
export function setPref(v) { ls.set(K.pref, v); apply(); }
export function setSnow(on) { ls.set(K.ho, on ? '1' : '0'); apply(); }
export function setAnim(on) { ls.set(K.anim, on ? '1' : '0'); apply(); }
export function setAdmin(mod) { adminMod = ['auto', 'be', 'ki'].includes(mod) ? mod : 'auto'; apply(); }
export const admin = () => adminMod;
/* adventi naptár (a Beállításokból is megnyitható, ha a téma aktív) */
export const advent = () => fx?.advent?.();

addEventListener('storage', e => { if ([K.pref, K.ho, K.anim].includes(e.key)) apply(); });
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', apply);
apply();
