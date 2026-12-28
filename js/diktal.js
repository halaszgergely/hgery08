/* 🎤 Diktálás a böngésző beszédfelismerőjével (Chrome, Edge, Safari) – közös a Hydra oldalnak és a közösségi csetnek.
   A szöveg a kurzorhoz kerül, beszéd közben élőben; kézzel közben is javítható. Mondható írásjelek: vessző, pont (mondat végén),
   kérdőjel, felkiáltójel, kettőspont, három pont, új sor, új bekezdés. */
const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const tud = () => !!SR();
export const MIK = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg>';
const mobil = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const szo = s => new RegExp(`\\s*(?<![\\p{L}\\d])(?:${s})(?![\\p{L}\\d])`, 'giu');
const JEL = [[szo('új bekezdés'), '\n\n'], [szo('új sor'), '\n'], [szo('három pont'), '…'], [szo('kérdőjel'), '?'], [szo('felkiáltójel'), '!'], [szo('kettőspont'), ':'], [szo('vessző'), ',']];
/* egy felismert szakasz → szöveg; elozo: ami előtte áll (szóköz, nagybetű) */
export function formaz(s, elozo = '', vegleges = false) {
  s = String(s || '').trim(); if (!s) return '';
  for (const [r, j] of JEL) s = s.replace(r, j);
  if (vegleges) s = s.replace(/(\S)\s+pont[.]?$/iu, '$1.');
  s = s.replace(/[ \t]*\n[ \t]*/g, '\n').replace(/([.!?…]\s+|\n)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
  if (!elozo.trim() || /[.!?…]\s*$|\n\s*$/.test(elozo)) s = s.replace(/^(\s*)(\p{Ll})/u, (m, a, b) => a + b.toUpperCase());
  return (elozo && !/\s$/.test(elozo) && !/^[\s,.!?:…]/.test(s) ? ' ' : '') + s;
}
const HIBA = { 'not-allowed': 'A mikrofon nincs engedélyezve ehhez az oldalhoz', 'service-not-allowed': 'A mikrofon nincs engedélyezve ehhez az oldalhoz', 'audio-capture': 'Nem találok mikrofont', network: 'A beszédfelismerés most nem elérhető', 'language-not-supported': 'Ez a böngésző nem ismeri fel a magyar beszédet' };
let most = null;   // egyszerre egy diktálás fut
export const fut = () => !!most;
export function allj() { const d = most; if (!d) return; most = null; try { d.rec.stop(); } catch (_) {} d.ta.removeEventListener('input', d.kezi); d.o.valt?.(false); }
/* ta: a szövegmező; o: { valt(fut), hiba(szöveg) } */
export function indit(ta, o = {}) {
  allj(); const R = SR(); if (!R) { o.hiba?.('Ez a böngésző nem tud diktálni – Chrome, Edge vagy Safari kell hozzá'); return false; }
  const d = most = { ta, o, elo: '', ut: '', kesz: '', irt: '', rec: null, volt: Date.now(), kapott: false };
  const horgony = () => { const v = ta.value, i = ta.selectionStart ?? v.length, j = ta.selectionEnd ?? v.length; d.elo = v.slice(0, i); d.ut = v.slice(j); d.kesz = ''; d.irt = v; };
  const ir = koztes => {
    const a = d.elo + d.kesz + formaz(koztes, d.elo + d.kesz), koz = d.ut && !/\s$/.test(a) && !/^\s/.test(d.ut) ? ' ' : '', max = ta.maxLength > 0 ? ta.maxLength : 1e6;
    ta.value = (a + koz + d.ut).slice(0, max); d.irt = ta.value; d.sajat = true; ta.dispatchEvent(new Event('input', { bubbles: true })); d.sajat = false; if (document.activeElement === ta) try { ta.setSelectionRange(a.length, a.length); } catch (_) {} ta.scrollTop = ta.scrollHeight;
  };
  d.kezi = () => { if (d.sajat) return; horgony(); try { d.rec.abort(); } catch (_) {} };   // közben kézzel javított: onnan folytatja
  const kezd = () => {
    const r = d.rec = new R(); r.lang = 'hu-HU'; r.interimResults = true; r.continuous = !mobil(); r.maxAlternatives = 1; let db = 0; d.kapott = false;
    r.onresult = e => {
      if (most !== d || d.rec !== r) return; if (ta.value !== d.irt) { if (!ta.value) return allj(); horgony(); }   // elküldték: vége
      d.volt = Date.now(); d.kapott = true; let koztes = '';
      for (let i = db; i < e.results.length; i++) { const x = e.results[i], t = x[0]?.transcript || ''; if (x.isFinal && i === db) { d.kesz += formaz(t, d.elo + d.kesz, true); db++; } else koztes += ' ' + t; }
      ir(koztes);
    };
    r.onerror = e => { if (most !== d || e.error === 'aborted' || e.error === 'no-speech') return; const h = HIBA[e.error] || 'A diktálás megszakadt'; allj(); o.hiba?.(h); };
    r.onend = () => {   // a böngésző magától is leáll szünetnél: újraindul, amíg le nem állítják (telefonon csend után nem, mert az csipog)
      if (most !== d || d.rec !== r) return; if (ta.isConnected === false || Date.now() - d.volt > 45e3 || (mobil() && !d.kapott)) return allj(); setTimeout(() => { if (most === d) try { kezd(); } catch (_) { allj(); } }, 120);
    };
    r.start();
  };
  horgony(); ta.addEventListener('input', d.kezi); try { kezd(); } catch (e) { console.warn('diktálás:', e); allj(); o.hiba?.('A diktálás most nem indult el'); return false; }
  o.valt?.(true); return true;
}
/* gomb bekötése: kattintásra indul / leáll */
export function gomb(b, ta, o = {}) {
  const alap = ta.placeholder; b.innerHTML = MIK; b.setAttribute('aria-pressed', 'false');
  b.onclick = e => { e.preventDefault(); if (most?.ta === ta) return allj(); indit(ta, { hiba: o.hiba, valt: f => { b.classList.toggle('hallgat', f); b.setAttribute('aria-pressed', f); ta.placeholder = f ? 'Hallgatlak…' : alap; o.valt?.(f); } }); };
}
document.addEventListener('visibilitychange', () => { if (document.hidden) allj(); });
