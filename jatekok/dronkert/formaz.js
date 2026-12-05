/* HGWS DRÓNKERT – kódformázó: négy szóközös behúzás, szóközök a műveletek körül és a vesszők után, rendezett megjegyzések és üres sorok.
   Csak akkor nyúl a kódhoz, ha az hibátlanul tokenizálható, és a formázott változat pontosan ugyanazt jelenti. */
import { tokenek } from './nyelv.js?v=202612051146';

const KULCS = new Set(['if', 'elif', 'else', 'while', 'for', 'in', 'def', 'return', 'break', 'continue', 'pass', 'and', 'or', 'not', 'True', 'False', 'None', 'global', 'import', 'from']);
const ERTEK = new Set(['True', 'False', 'None']);
const JEL3 = ['**=', '//='], JEL2 = ['**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%='];

/* egy sor darabjai: { k: nev | kulcs | szam | szoveg | jel | megj, s } */
function darabok(sor) {
  const ki = []; let i = 0;
  while (i < sor.length) {
    const c = sor[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    if (c === '#') { ki.push({ k: 'megj', s: sor.slice(i).trimEnd() }); break; }
    let j = i + 1, k = 'jel';
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(sor[i + 1] || ''))) { while (j < sor.length && /[0-9.]/.test(sor[j])) j++; k = 'szam'; }
    else if (/[A-Za-z_À-ɏ]/.test(c)) { while (j < sor.length && /[A-Za-z0-9_À-ɏ]/.test(sor[j])) j++; k = KULCS.has(sor.slice(i, j)) && !ERTEK.has(sor.slice(i, j)) ? 'kulcs' : 'nev'; }
    else if (c === '"' || c === "'") { while (j < sor.length && sor[j] !== c) j += sor[j] === '\\' ? 2 : 1; j = Math.min(sor.length, j + 1); k = 'szoveg'; }
    else if (JEL3.includes(sor.slice(i, i + 3))) j = i + 3; else if (JEL2.includes(sor.slice(i, i + 2))) j = i + 2;
    ki.push({ k, s: sor.slice(i, j) }); i = j;
  }
  return ki;
}

/* a sor törzse egységes szóközökkel; verem: a nyitott zárójelek (sorokon át megmarad) */
function sorSzoveg(d, verem) {
  let ki = '', e = null, egyes = false;                       // e: előző darab; egyes: az előző jel előjel volt (-x)
  for (const m of d) {
    const s = m.s, ertek = x => x && (x.k === 'nev' || x.k === 'szam' || x.k === 'szoveg' || (x.k === 'jel' && ')]}'.includes(x.s)));
    let koz = ' ';
    if (m.k === 'megj') { ki += (e ? '  ' : '') + s.replace(/^#(?=[^\s#!])/, '# '); break; }
    const elojel = m.k === 'jel' && (s === '-' || s === '+') && !ertek(e);
    if (!e) koz = '';
    else if (m.k === 'jel' && (',)]}.'.includes(s) || s === ':')) koz = '';
    else if (e.k === 'jel' && ('([{.'.includes(e.s) || egyes)) koz = '';
    else if (m.k === 'jel' && (s === '(' || s === '[') && (e.k === 'nev' || e.k === 'szoveg' && s === '[' || (e.k === 'jel' && ')]'.includes(e.s)))) koz = '';
    else if (e.k === 'jel' && e.s === ':' && verem[verem.length - 1] === '[') koz = '';
    ki += koz + s;
    if (m.k === 'jel') { if ('([{'.includes(s)) verem.push(s); else if (')]}'.includes(s)) verem.pop(); }
    egyes = elojel; e = m;
  }
  return ki;
}

function nyers(t) { const sorok = t.replace(/\r/g, '').split('\n'), verem = [], beh = [0], ki = []; let elozoKulonb = 0;
  const szel = s => { let n = 0; for (const c of s) { if (c === ' ') n++; else if (c === '\t') n += 4; else break; } return n; };
  // a megjegyzéssorok a következő kódsor szintjére kerülnek, ha vele egy vonalban álltak
  const kovKod = i => { for (let j = i + 1; j < sorok.length; j++) { const s = sorok[j].trim(); if (s && s[0] !== '#') return szel(sorok[j]); } return -1; };
  for (let i = 0; i < sorok.length; i++) {
    const sor = sorok[i], d = darabok(sor), w = szel(sor);
    if (!d.length) { ki.push(''); continue; }
    if (verem.length) { ki.push(' '.repeat(Math.max(0, w + elozoKulonb)) + sorSzoveg(d, verem)); continue; }
    let szint;
    if (d[0].k === 'megj') { const k = kovKod(i); let j = beh.length - 1; while (j > 0 && beh[j] > w) j--; szint = k === w && k > beh[beh.length - 1] ? beh.length : j; }
    else { if (w > beh[beh.length - 1]) beh.push(w); else while (w < beh[beh.length - 1]) beh.pop(); szint = beh.length - 1; }
    elozoKulonb = szint * 4 - w; ki.push(' '.repeat(szint * 4) + sorSzoveg(d, verem));
  }
  // üres sorok: elöl semmi, belül legfeljebb egy (legfelső szinten kettő), a végén egyetlen sortörés
  const veg = []; let ures = 0;
  for (let i = 0; i < ki.length; i++) {
    if (!ki[i]) { ures++; continue; }
    if (veg.length) for (let k = Math.min(ures, ki[i][0] === ' ' ? 1 : 2); k > 0; k--) veg.push('');
    ures = 0; veg.push(ki[i]);
  }
  return veg.length ? veg.join('\n') + '\n' : '';
}

const jelek = t => JSON.stringify(tokenek(t).map(x => [x.t, x.v]));
/** A formázott kód; ha a kód hibás, vagy a formázás bármit megváltoztatna a jelentésén, változatlanul adja vissza. */
export function formaz(t) {
  try { const elotte = jelek(t), uj = nyers(t); return jelek(uj) === elotte ? uj : t; } catch (_) { return t; }
}
/** Hol van a kurzor a formázás után: ugyanannyi nem szóköz karakter mögött. */
export function kurzorUtan(regi, uj, kur) {
  let n = 0; for (let i = 0; i < kur; i++) if (!/\s/.test(regi[i])) n++;
  let i = 0; for (; i < uj.length && n > 0; i++) if (!/\s/.test(uj[i])) n--;
  if (/[ \t]/.test(regi[kur - 1] || '') && uj[i] === ' ') i++;
  return i;
}
