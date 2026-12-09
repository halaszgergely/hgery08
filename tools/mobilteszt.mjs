// HGWS – telefonos átvizsgálás: minden Arcade-játékot és Online eszközt megnyit 390 × 844-es érintőképernyős nézetben,
// és jelzi, ha valami kilóg (vízszintes görgetés, a képernyőn túllógó elem), ha az oldal hibát dob, vagy ha túl apró a szöveg.
// Futtatás a repó gyökeréből:  node tools/mobilteszt.mjs [képek mappája] [csak ezek: id1,id2]
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';

const KEPEK = process.argv[2] || '/tmp/mobil', CSAK = process.argv[3]?.split(',');
mkdirSync(KEPEK, { recursive: true });
const TIPUS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, r) => {
  let f = '.' + decodeURIComponent(q.url.split('?')[0].split('#')[0]); if (f.endsWith('/')) f += 'index.html';
  if (!existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TIPUS[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
}).listen(0);
const PORT = srv.address().port, BASE = `http://127.0.0.1:${PORT}/`;

// mit nézünk meg
const lapok = [];
for (const d of readdirSync('jatekok')) {
  if (d === 'arcade' || d === 'aszalybeta') continue;
  if (existsSync(`jatekok/${d}/index.html`)) lapok.push({ id: d, url: `jatekok/${d}/index.html` });
  else { const js = readdirSync(`jatekok/${d}`).find(f => f.endsWith('.js')); const gid = js && (readFileSync(`jatekok/${d}/${js}`, 'utf8').match(/\bid:\s*'([\w-]+)'/) || [])[1]; lapok.push({ id: d, url: `arcade.html?solo#play=${gid || d}` }); }   // a mappanév nem mindig a játék azonosítója (torony → viztorony)
}
for (const d of readdirSync('eszkozok')) if (existsSync(`eszkozok/${d}/index.html`) && d !== 'minta') lapok.push({ id: 'e:' + d, url: `eszkozok/${d}/index.html` });

const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());   // nincs net: a Firebase, a YouTube és a CDN-ek kimaradnak
let rossz = 0;
for (const l of lapok) {
  if (CSAK && !CSAK.includes(l.id)) continue;
  const p = await ctx.newPage(), hibak = [];
  p.on('pageerror', e => hibak.push(e.message.split('\n')[0]));
  try { await p.goto(BASE + l.url, { waitUntil: 'load', timeout: 20000 }); } catch (e) { hibak.push('betöltés: ' + e.message.split('\n')[0]); }
  await p.waitForTimeout(2500);
  const m = await p.evaluate(() => {
    const W = innerWidth, se = document.scrollingElement || document.documentElement;
    const kilog = [], apro = new Set();
    const lathato = el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05; };
    const vagott = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(hidden|auto|scroll|clip)/.test(s.overflowX)) return true; } return false; };
    for (const el of document.querySelectorAll('body *')) {
      if (!lathato(el) || el.closest('[hidden]')) continue;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (r.right > W + 2 && r.left < W && !vagott(el) && getComputedStyle(el).position !== 'fixed') kilog.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '')) + ' (' + Math.round(r.right - W) + ' px)');
      if (el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim().length > 2) && r.top < innerHeight) { const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 10.5) apro.add(el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '') + ' ' + fs + 'px'); }
    }
    return { gorget: se.scrollWidth - W, kilog: [...new Set(kilog)].slice(0, 6), apro: [...apro].slice(0, 4) };
  }).catch(e => ({ gorget: 0, kilog: [], apro: [], hiba: e.message }));
  await p.screenshot({ path: join(KEPEK, l.id.replace(':', '_') + '.png') }).catch(() => {});
  const gond = [];
  if (m.gorget > 2) gond.push(`vízszintes görgetés ${m.gorget} px`);
  if (m.kilog.length) gond.push('kilóg: ' + m.kilog.join(', '));
  if (m.apro.length) gond.push('apró szöveg: ' + m.apro.join(', '));
  if (hibak.length) gond.push('hiba: ' + [...new Set(hibak)].slice(0, 3).join(' | '));
  if (gond.length) rossz++;
  console.log((gond.length ? '✗ ' : '✓ ') + l.id + (gond.length ? '\n    ' + gond.join('\n    ') : ''));
  await p.close();
}
await b.close(); srv.close();
console.log(`\n${lapok.length - rossz}/${lapok.length} rendben · képek: ${KEPEK}`);
