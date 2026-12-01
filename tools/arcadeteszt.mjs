// HGWS – Arcade-lista ellenőrzése: minden játék, ami a listán (js/arcade-manifest.js) szerepel, indítható-e az arcade.html-ben,
// és van-e a ranglistához név/ikon a js/browse.js-ben. Futtatás:  node tools/arcadeteszt.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(root, f), 'utf8');
const { JATEKOK } = await import('../js/arcade-manifest.js');

// az arcade.html által betöltött klasszikus szkriptek (a játékok objektumai itt vannak: { id: '...', ... })
const html = read('arcade.html');
const scripts = [...html.matchAll(/<script[^>]+src="([^"?]+)/g)].map(m => m[1]);
const runIds = new Set();
for (const f of scripts) for (const m of read(f).matchAll(/\bid:\s*'([\w-]+)'/g)) runIds.add(m[1]);
runIds.add('aszaly');   // az aszalybeta az aszaly azonosítóval fut (deep(): aszalybeta → aszaly)
const browse = read('js/browse.js'), brIds = new Set([...browse.matchAll(/\{\s*id:\s*'([\w-]+)'/g)].map(m => m[1]));

let hiba = 0;
for (const g of JATEKOK) {
  if (g.link && !g.link.startsWith('#/arcade/')) continue;            // pl. #/birodalom – nem az arcade.html futtatja
  if (!runIds.has(g.id)) { console.log(`✗ ${g.id}: a listán szerepel, de az arcade.html nem tudja elindítani`); hiba++; }
  if (!brIds.has(g.id)) { console.log(`✗ ${g.id}: nincs bejegyzése a js/browse.js játéklistájában (név, ikon, ranglista)`); hiba++; }
}
const listIds = new Set(JATEKOK.map(g => g.id));
for (const id of brIds) if (!listIds.has(id) && /^[a-z]+$/.test(id) && runIds.has(id)) console.log(`! ${id}: a browse.js ismeri, de a listán (manifest) nincs`);
console.log(hiba ? `\n${hiba} hiba` : `✓ ${JATEKOK.length} játék rendben`);
process.exit(hiba ? 1 : 0);
