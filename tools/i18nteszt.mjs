// HGWS – nyelvi lefedettség: kigyűjti a felület magyar szövegeit a lefordított fájlokból, és listázza, melyiknek nincs angol párja
// a js/i18n/en.js szótárban. Futtatás:  node tools/i18nteszt.mjs      (részletes lista: node tools/i18nteszt.mjs -v)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const EN = { ...(await import('../js/i18n/en.js')).default, ...(await import('../js/i18n/en-tartalom.js')).default };
// a lefordított felület fájljai (a játékok belseje, az admin és a Birodalom Online szándékosan nincs benne)
const files = ['app.js', 'browse.js', 'arcade-lista.js', 'cmdk.js', 'friends.js', 'profile.js', 'notif.js', 'premier.js', 'party.js', 'player.js', 'vplayer.js', 'ui.js', 'tabs.js', 'ideas.js', 'stickers.js', 'promo.js', 'eszkozok.js', 'core.js', 'nevszuro.js', 'fx.js', 'beallitasok.js', 'tema-karacsony.js'].map(f => join(root, 'js', f));
const HU = /[áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/;
const out = new Map();

function add(t, f) { t = t.replace(/\s+/g, ' ').trim(); if (!t || t.length < 2) return; if (!/[a-zA-ZáéíóöőúüűÁÉÍÓÖŐÚÜŰ]{2}/.test(t)) return; if (!HU.test(t)) return; if (!out.has(t)) out.set(t, new Set()); out.get(t).add(f); }
// html-szövegrészek egy (interpolációkat {N}-nel jelölő) template-ből
function fromHtml(s, f) {
  // attribútumok
  for (const m of s.matchAll(/\b(title|placeholder|aria-label|alt|data-tip)="([^"]*)"/g)) add(m[2], f);
  const txt = s.replace(/<[^>]*>/g, '\u0000');
  for (const part of txt.split('\u0000')) add(part, f);
}
for (const f of files) {
  const src = readFileSync(f, 'utf8'); let i = 0, n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 2; if (i < 2) break; continue; }
    if (c === "'" || c === '"') { let j = i + 1, s = ''; while (j < n && src[j] !== c) { if (src[j] === '\\') { s += src[j + 1]; j += 2; continue; } if (src[j] === '\n') break; s += src[j++]; } fromHtml(s, f); i = j + 1; continue; }
    if (c === '`') { // template: az interpolációkat {N}-re cseréljük, beágyazott template-eket rekurzívan nem bontunk
      let j = i + 1, s = '', k = 0;
      while (j < n && src[j] !== '`') {
        if (src[j] === '\\') { s += src[j + 1]; j += 2; continue; }
        if (src[j] === '$' && src[j + 1] === '{') { let d = 1; j += 2; const st = j; while (j < n && d) { if (src[j] === '{') d++; else if (src[j] === '}') d--; else if (src[j] === '`') { j++; while (j < n && src[j] !== '`') { if (src[j]==='\\') j++; j++; } } else if (src[j] === "'" || src[j] === '"') { const q = src[j]; j++; while (j < n && src[j] !== q) { if (src[j]==='\\') j++; j++; } } j++; }
          // a belső kifejezés szövegeit is kinyerjük
          const inner = src.slice(st, j - 1); for (const m of inner.matchAll(/'([^'\\\n]*(?:\\.[^'\\\n]*)*)'|"([^"\\\n]*)"/g)) fromHtml(m[1] ?? m[2], f);
          for (const m of inner.matchAll(/`([^`]*)`/g)) fromHtml(m[1].replace(/\$\{[^}]*\}/g, '{0}'), f);
          s += '{' + (k++) + '}'; continue; }
        s += src[j++];
      }
      fromHtml(s, f); i = j + 1; continue;
    }
    i++;
  }
}

const norm = s => s.replace(/\s+/g, ' ').trim();
const keys = new Set(Object.keys(EN).map(norm));
const CODE = /[;=]|=>|\$\(|\$\{|\bconst\b|\breturn\b|\[data-|\.closest|\(\?:|^[.,#\[]|^\)/;
const all = [...out.keys()].filter(t => !CODE.test(t));
const hianyzik = all.filter(t => !keys.has(norm(t)));
const pct = Math.round((1 - hianyzik.length / all.length) * 100);
console.log(`Felületi szövegek: ${all.length} · angol párral: ${all.length - hianyzik.length} (${pct}%) · szótár: ${keys.size} bejegyzés`);
if (process.argv.includes('-v')) hianyzik.forEach(t => console.log('  – ' + t));
else console.log('(a fordítás nélküli szövegek listája: node tools/i18nteszt.mjs -v – a játéknevek és a jogi/céges nevek szándékosan maradnak magyarul)');
