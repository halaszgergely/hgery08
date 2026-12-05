// Online eszközeink – böngészős füstteszt (Playwright): minden eszköz betölt, nincs konzolhiba, az alapfunkciók működnek.
// Futtatás a repó gyökeréből:  node tools/eszkozteszt.mjs [kepek-mappa]
// A külső szolgáltatásokat (Open-Meteo, /x-api, /pixel-api WebSocket, cdnjs) a teszt utánozza – net nem kell hozzá.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const GYOKER = path.resolve(import.meta.dirname, '..'), KEPEK = process.argv[2] || '/tmp/eszkoz-kepek';
fs.mkdirSync(KEPEK, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const szerver = http.createServer((q, r) => { const p = path.join(GYOKER, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!p.startsWith(GYOKER) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end('nincs'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
const BASE = `http://127.0.0.1:${szerver.address().port}`;

let n = 0, rossz = 0;
const t = async (nev, f) => { n++; try { await f(); console.log('✅', nev); } catch (e) { rossz++; console.log('❌', nev, '–', String(e.message || e).split('\n')[0]); } };
const ok = (f, m) => { if (!f) throw new Error(m || 'nem teljesült'); };

const b = await chromium.launch();
async function lap(id, { mobil = false, elo } = {}) {
  const ctx = await b.newContext(mobil ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 860 } });
  const p = await ctx.newPage(), hibak = [];
  p.on('pageerror', e => hibak.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) hibak.push(m.text()); });
  await p.route(/open-meteo\.com/, r => r.fulfill({ json: idojarasMinta(r.request().url()) }));
  await p.route(/cdnjs\.cloudflare\.com\/.*html2canvas/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.html2canvas=async el=>{const c=document.createElement("canvas");c.width=200;c.height=100;return c}' }));
  if (elo) await elo(p, ctx);
  await p.goto(`${BASE}/${id === 'tozsde' ? 'jatekok' : 'eszkozok'}/${id}/index.html`); await p.waitForTimeout(500);
  return { p, ctx, hibak, kep: async nev => p.screenshot({ path: `${KEPEK}/${id}${nev ? '-' + nev : ''}${mobil ? '-390' : ''}.png`, fullPage: !['pixelvaszon'].includes(id) }) };
}
function idojarasMinta(url) {
  if (url.includes('geocoding')) return { results: [{ name: 'Miskolc', admin1: 'Borsod-Abaúj-Zemplén', country: 'Magyarország', latitude: 48.1, longitude: 20.78 }] };
  const d = ['2026-07-01', '2026-07-02', '2026-07-03', '2026-07-04', '2026-07-05', '2026-07-06'];
  const h = Array.from({ length: 96 }, (_, i) => ({ t: `2026-07-0${1 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`, p: 0 }));
  return { current: { time: '2026-07-02T14:00', temperature_2m: 31, wind_speed_10m: 8, wind_gusts_10m: 15 }, hourly: { time: h.map(x => x.t), precipitation: h.map(x => x.p) },
    daily: { time: d, precipitation_sum: [0, 1.2, 6, 0, 0, 3], et0_fao_evapotranspiration: [5.1, 5.4, 4.8, 5.6, 5.9, 4.2], temperature_2m_max: [29, 31, 27, 32, 33, 26], wind_speed_10m_max: [10, 12, 9, 8, 11, 14] } };
}
async function vege(l, nev) { await l.kep(); ok(!l.hibak.length, 'konzolhiba: ' + l.hibak.join(' | ')); await l.ctx.close(); }

const ESZKOZOK = ['kalkulator', 'locsoljakma', 'konfigurator', 'qrkod', 'jelszo', 'fejleszto', 'keptomorito', 'linkrovidito', 'elszamolo', 'ugyfelszolgalat', 'hibauzenet', 'pixelvaszon', 'villany', 'kodjatszoter', 'modellnezo', 'plc', 'utvonal', 'feliratozo', 'kviz', 'kozosnezes'];

await t('lista.js: minden új eszköz szerepel, és van mappája', async () => {
  const { ESZKOZOK: L } = await import(path.join(GYOKER, 'eszkozok/lista.js'));
  for (const id of ESZKOZOK) { ok(L.some(e => e.id === id), id + ' hiányzik a listából'); ok(fs.existsSync(path.join(GYOKER, 'eszkozok', id, 'index.html')), id + ' mappa hiányzik'); }
});

await t('kalkulátor: számol az időjárásból', async () => {
  const l = await lap('kalkulator'); await l.p.waitForSelector('#eredm .big');
  const v = await l.p.textContent('#eredm .big'); ok(/liter/.test(v), v);
  await l.p.click('#mod button[data-k="csepegteto"]'); ok(await l.p.isHidden('#flowBlokk'), 'a l/perc mező csepegtetőnél is látszik');
  await l.p.click('#hogyan summary'); ok((await l.p.textContent('#levezet')).includes('ET0'));
  const { calculateWater } = await import(path.join(GYOKER, 'eszkozok/kalkulator/szamol.js'));
  const r = calculateWater({ area: 100, plant: 'gyep', soil: 'homok', method: 'szorofej', et0: [5, 5, 5], rainPast: [0, 0, 0], rainNext: [0, 0, 0], flowLpm: 10 });
  ok(Math.abs(r.literHet - 5 * .85 * 7 / .75 * 100) < 1, 'liter/hét: ' + r.literHet); ok(r.alkalomHet === 5, 'alkalom: ' + r.alkalomHet);
  const s = calculateWater({ area: 100, plant: 'gyep', soil: 'valyog', method: 'kezi', et0: [2, 2], rainPast: [30], rainNext: [0] }); ok(s.alkalomHet === 0 && s.literHet === 0, 'sok eső után is öntöz');
  await vege(l);
});
await t('kalkulátor 390 px', async () => { const l = await lap('kalkulator', { mobil: true }); await l.p.waitForSelector('#eredm .big'); await vege(l); });

await t('locsoljak ma: 31 fok délután → MAJD ESTE', async () => {
  const l = await lap('locsoljakma'); await l.p.waitForSelector('#kartyak .k'); const v = await l.p.textContent('#valasz .szo'); ok(/ESTE/.test(v), v); await vege(l);
});
await t('locsoljak ma 390 px', async () => { const l = await lap('locsoljakma', { mobil: true }); await l.p.waitForSelector('#kartyak .k'); await vege(l); });

await t('konfigurátor: lépések, ár nő, megrendelés', async () => {
  const l = await lap('konfigurator'); const ar0 = await l.p.textContent('#ar');
  await l.p.click('#lepesek button[data-i="1"]'); await l.p.click('button[data-v="arany"]'); await l.p.click('#lepesek button[data-i="4"]');
  for (const e of ['rgb', 'turbo', 'ai', 'sport']) await l.p.click(`button[data-v="${e}"]`);
  const ar1 = await l.p.textContent('#ar'); ok(+ar1.replace(/\D/g, '') > +ar0.replace(/\D/g, ''), 'az ár nem nőtt');
  await l.kep('extrak');
  await l.p.click('#lepesek button[data-i="5"]'); ok(/Ft/.test(await l.p.textContent('#havi')), 'nincs havi részlet');
  await l.p.click('#rendel'); ok(/Szállítás: 20\d\d/.test(await l.p.textContent('.vissza')), 'nincs visszaigazolás'); await l.kep('rendeles');
  ok(/paródia/i.test(await l.p.textContent('.parodia'))); await l.p.click('#ujra'); await vege(l);
});
await t('konfigurátor 390 px', async () => { const l = await lap('konfigurator', { mobil: true }); await vege(l); });

await t('tőzsde: vétel, eladás, mentés, újrakezdés', async () => {
  const l = await lap('tozsde', { elo: p => p.addInitScript(() => localStorage.removeItem('hgws_tozsde')) });
  await l.p.fill('#db', '5'); await l.p.click('#vesz'); ok(/Vétel/.test(await l.p.textContent('#kuz')), 'nem vett');
  ok((await l.p.$$('#port tr[data-j]')).length === 1, 'nincs a portfólióban');
  await l.p.fill('#db', '99999'); await l.p.click('#elad'); ok(/Nincs ennyi/.test(await l.p.textContent('#kuz')));
  await l.p.waitForTimeout(2700); const s = await l.p.evaluate(() => JSON.parse(localStorage.getItem('hgws_tozsde'))); ok(s.port.LOCS.db === 5, 'nem mentett');
  await l.p.click('tr[data-j="CBLH"]'); await l.kep();
  await l.p.click('#csod'); await l.p.click('#igen'); ok((await l.p.$$('#rek tr td.up, #rek tr td.dn, #rek tr td:not(.ures)')).length > 0);
  await l.ctx.close(); ok(!l.hibak.length, l.hibak.join(' | '));
});
await t('tőzsde 390 px', async () => { const l = await lap('tozsde', { mobil: true }); await vege(l); });

await t('QR: Wi-Fi kód, SVG/PNG letöltés', async () => {
  const l = await lap('qrkod'); await l.p.click('#tipus button[data-t="wifi"]'); await l.p.fill('[data-k="jelszo"]', 'locsolo;123');
  ok(/verzió/.test(await l.p.textContent('#adat')));
  const [d] = await Promise.all([l.p.waitForEvent('download'), l.p.click('#svg')]); ok(d.suggestedFilename() === 'wifi-qr.svg');
  const [d2] = await Promise.all([l.p.waitForEvent('download'), l.p.click('#png')]); ok(d2.suggestedFilename() === 'wifi-qr.png');
  await l.p.selectOption('#ecl', 'H'); await l.p.click('#tipus button[data-t="vcard"]'); await vege(l);
});
await t('QR 390 px', async () => { const l = await lap('qrkod', { mobil: true }); await vege(l); });

await t('jelszó: hossz, karakterkészlet, jelmondat, Math.random tilos', async () => {
  const l = await lap('jelszo', { elo: p => p.addInitScript(() => { Math.random = () => { throw new Error('Math.random használva'); }; }) });
  await l.p.$eval('#hossz', e => { e.value = 64; e.dispatchEvent(new Event('input', { bubbles: true })); });
  const s = await l.p.textContent('#fo'); ok(s.length === 64, 'hossz: ' + s.length);
  await l.p.check('#hasonlo'); for (let i = 0; i < 20; i++) { await l.p.click('#ujra'); ok(!/[0Ool1I|]/.test(await l.p.textContent('#fo')), 'hasonló karakter maradt'); }
  await l.p.click('#mod button[data-m="jelmondat"]'); const m = await l.p.textContent('#fo'); ok(m.split('-').length === 5, m);
  await l.p.click('#tobb'); ok((await l.p.$$('#lista .jsz')).length === 10);
  ok(await l.p.evaluate(() => localStorage.length === 0), 'mentett valamit'); await vege(l);
});
await t('jelszó 390 px', async () => { const l = await lap('jelszo', { mobil: true }); await vege(l); });

await t('fejlesztői: JSON hibahely, Base64 ékezettel, JWT, hash', async () => {
  const l = await lap('fejleszto');
  await l.p.fill('#jsonBe', '{\n  "a": 1,\n  "b": [1, 2,]\n}'); ok(/3\. sor, 13\. oszlop/.test(await l.p.textContent('#jAll')), await l.p.textContent('#jAll'));
  await l.p.click('button[data-minta="jsonBe"]'); await l.p.click('#jRendez'); ok((await l.p.inputValue('#jsonKi')).trim().startsWith('{\n  "aktiv"'));
  await l.p.click('#jFa'); ok(await l.p.isVisible('#fa details'));
  await l.p.click('#fulek button[data-f="b64"]'); await l.p.fill('#b64Sz', 'Árvíztűrő 💧'); await l.p.click('#bKodol');
  ok(await l.p.inputValue('#b64Ko') === Buffer.from('Árvíztűrő 💧').toString('base64'), 'rossz base64');
  await l.p.fill('#b64Sz', ''); await l.p.click('#bDekodol'); ok(await l.p.inputValue('#b64Sz') === 'Árvíztűrő 💧');
  await l.p.click('#fulek button[data-f="jwt"]'); await l.p.click('button[data-minta="jwtBe"]'); ok(/Halász Gergely/.test(await l.p.textContent('#jwt')));
  await l.p.click('#fulek button[data-f="hash"]'); await l.p.fill('#hBe', 'abc'); await l.p.waitForTimeout(150);
  ok((await l.p.textContent('#hash')).includes('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'), 'rossz SHA-256');
  await l.p.click('#fulek button[data-f="json"]'); await vege(l);
});
await t('fejlesztői 390 px', async () => { const l = await lap('fejleszto', { mobil: true }); await vege(l); });

await t('képtömörítő: két kép, WebP, ZIP', async () => {
  const l = await lap('keptomorito');
  const png = await l.p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1000; const x = c.getContext('2d');
    for (let i = 0; i < 400; i++) { x.fillStyle = `hsl(${i * 7},70%,50%)`; x.fillRect(Math.random() * 1600, Math.random() * 1000, 120, 80); }
    return c.toDataURL('image/png').split(',')[1]; });
  await l.p.setInputFiles('#fajl', [{ name: 'kert.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }, { name: 'kert2.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }]);
  await l.p.waitForFunction(() => document.querySelectorAll('[data-l]').length === 2, null, { timeout: 15000 });
  ok(/1600×1000 → 1600×1000/.test(await l.p.textContent('#lista')), 'méret');
  await l.p.selectOption('#mod', 'szazalek'); await l.p.waitForFunction(() => /→ 800×500/.test(document.querySelector('#lista').textContent), null, { timeout: 15000 });
  const [d] = await Promise.all([l.p.waitForEvent('download'), l.p.click('#zip')]); const zp = await d.path(); const z = fs.readFileSync(zp);
  ok(z.readUInt32LE(0) === 0x04034b50 && z.includes(Buffer.from('kert.webp')) && z.includes(Buffer.from('kert2.webp')), 'hibás ZIP');
  await l.p.click('[data-h]'); await l.p.waitForSelector('.hasonlit'); await l.kep('osszehasonlit'); await l.p.click('#hz'); await vege(l);
});
await t('képtömörítő 390 px', async () => { const l = await lap('keptomorito', { mobil: true }); await vege(l); });

const linkApi = async p => {
  await p.route('**/x-api/**', r => { const u = r.request().url();
    if (u.endsWith('/rovidit')) { const b = JSON.parse(r.request().postData()); return b.kod === 'foglalt' ? r.fulfill({ status: 409, json: { hiba: 'Ez a kód már foglalt' } }) : r.fulfill({ json: { kod: b.kod || 'aB3xY9', url: b.url, rovid: 'https://hgery08.hu/x/' + (b.kod || 'aB3xY9') } }); }
    if (u.includes('/stat/')) return r.fulfill({ json: { kod: 'aB3xY9', url: 'https://hgery08.hu', letrehozva: Date.now() - 864e5 * 3, osszes: 42, napok: [{ nap: new Date().toISOString().slice(0, 10), db: 30 }, { nap: new Date(Date.now() - 864e5).toISOString().slice(0, 10), db: 12 }], orszagok: [{ orszag: 'HU', db: 40 }, { orszag: 'AT', db: 2 }], forrasok: [{ forras: 'facebook.com', db: 20 }, { forras: '', db: 22 }] } });
    if (u.includes('/admin/linkek')) return r.request().headers().authorization === 'Bearer titok' ? r.fulfill({ json: { linkek: [{ kod: 'aB3xY9', url: 'https://hgery08.hu', letrehozva: Date.now(), osszes: 42 }] } }) : r.fulfill({ status: 401, json: { hiba: 'Hibás jelszó' } });
    r.fulfill({ status: 404, json: { hiba: 'x' } }); });
};
await t('linkrövidítő: rövidítés, foglalt kód, statisztika, admin', async () => {
  const l = await lap('linkrovidito', { elo: linkApi });
  await l.p.fill('#url', 'hgery08.hu/#/arcade'); await l.p.click('#rovidit'); await l.p.waitForSelector('#kesz:not([hidden])');
  ok((await l.p.textContent('#rovidLink')) === 'hgery08.hu/x/aB3xY9'); ok(await l.p.isVisible('#qr svg'));
  await l.p.fill('#url', 'https://a.hu'); await l.p.fill('#kod', 'foglalt'); await l.p.click('#rovidit'); await l.p.waitForSelector('#rUz:not([hidden])'); ok(/foglalt/.test(await l.p.textContent('#rUz')));
  await l.kep(); await l.p.click('#statBtn'); await l.p.waitForSelector('#sEredm:not([hidden])'); ok((await l.p.textContent('#sOssz')) === '42'); ok(/Magyarország/.test(await l.p.textContent('#sOrsz'))); await l.kep('stat');
  await l.p.click('#fulek button[data-f="admin"]'); await l.p.fill('#aJelszo', 'rossz'); await l.p.click('#aBtn'); await l.p.waitForSelector('#aUz:not([hidden])');
  await l.p.fill('#aJelszo', 'titok'); await l.p.click('#aBtn'); await l.p.waitForSelector('#aLista:not([hidden])'); await vege(l);
});
await t('linkrövidítő: telepítetlen szerver → üzenet a felületen', async () => {
  const l = await lap('linkrovidito'); await l.p.fill('#url', 'https://a.hu'); await l.p.click('#rovidit'); await l.p.waitForSelector('#szerver:not([hidden])'); await l.ctx.close();
});
await t('linkrövidítő 390 px', async () => { const l = await lap('linkrovidito', { mobil: true, elo: linkApi }); await l.p.fill('#url', 'https://hgery08.hu'); await l.p.click('#rovidit'); await l.p.waitForSelector('#kesz:not([hidden])'); await vege(l); });

await t('elszámoló: csoport, kiadások, minimális utalás, megosztó link', async () => {
  const l = await lap('elszamolo', { elo: p => p.addInitScript(() => { if (!sessionStorage.x) { localStorage.clear(); sessionStorage.x = 1; } }) });
  await l.p.fill('#ujNev', 'Balaton'); await l.p.click('#ujCsop');
  for (const n of ['Anna', 'Béla', 'Csaba', 'Dóra']) { await l.p.fill('#ujTag', n); await l.p.press('#ujTag', 'Enter'); }
  await l.p.fill('#kMi', 'Szállás'); await l.p.fill('#kOssz', '40000'); await l.p.click('#kHozza');
  await l.p.fill('#kMi', 'Vacsora'); await l.p.fill('#kOssz', '10001'); await l.p.selectOption('#kKi', { label: 'Béla' }); await l.p.click('#kHozza');
  await l.p.click('#mod button[data-m="szazalek"]'); await l.p.fill('#kOssz', '3000'); const be = await l.p.$$('#osztas input[type=number]'); for (const [i, v] of [[0, 50], [1, 30], [2, 10]]) await be[i].fill(String(v));
  await l.p.click('#kHozza'); ok(/100%-nak/.test(await l.p.textContent('#kUz')), 'nem szólt a rossz százalékért'); await be[3].fill('10'); await l.p.click('#kHozza');
  const e = await l.p.evaluate(() => { const A = JSON.parse(localStorage.getItem('hgws_elszamolo')), c = A.csoportok[0], b = {}; c.kiadasok.forEach(k => { b[k.ki] = (b[k.ki] || 0) + k.osszeg; for (const t in k.reszek) b[t] = (b[t] || 0) - k.reszek[t]; }); return Object.values(b).reduce((a, x) => a + x, 0); });
  ok(e === 0, 'az egyenlegek összege nem 0: ' + e);
  const ut = (await l.p.$$('#utalasok .utal')).length; ok(ut >= 1 && ut <= 3, 'utalások: ' + ut);
  await l.kep();
  const link = await l.p.evaluate(async () => { let s; navigator.clipboard.writeText = async x => { s = x; }; document.querySelector('#megoszt').click(); await new Promise(r => setTimeout(r, 300)); return s; });
  ok(/#\/eszkozok\/elszamolo\/m=/.test(link), 'nincs link');
  await l.p.evaluate(() => localStorage.clear());
  await l.p.goto(`${BASE}/eszkozok/elszamolo/index.html#` + encodeURIComponent(link.split('/elszamolo/')[1])); await l.p.waitForSelector('#bBe'); await l.p.click('#bBe');
  ok((await l.p.$$('#kiadasok .kiadas')).length === 3, 'a link nem hozta át a kiadásokat'); await vege(l);
});
await t('elszámoló 390 px', async () => { const l = await lap('elszamolo', { mobil: true }); await vege(l); });

await t('ügyfélszolgálat: hívás, menü, sor, bontás', async () => {
  const l = await lap('ugyfelszolgalat'); await l.p.click('#hivas'); await l.p.waitForTimeout(1600);
  ok(/Üdvözöljük/.test(await l.p.textContent('#szoveg'))); await l.p.click('#gombok button[data-k="1"]'); await l.p.waitForTimeout(350); ok(/bekapcsolva/.test(await l.p.textContent('#szoveg')));
  await l.p.keyboard.press('*'); await l.p.waitForTimeout(350); await l.p.keyboard.press('9'); await l.p.waitForTimeout(400); ok(/a sorban/.test(await l.p.textContent('#sor')));
  await l.kep(); await l.p.click('#nemit'); await l.p.click('#hivas'); ok(/megszakadt/.test(await l.p.textContent('#szoveg'))); await vege(l);
});
await t('ügyfélszolgálat 390 px', async () => { const l = await lap('ugyfelszolgalat', { mobil: true }); await vege(l); });

await t('hibaüzenet: stílusok, trollmód, PNG', async () => {
  const l = await lap('hibauzenet');
  for (const s of ['xp', 'w7', 'w10', 'w11']) { await l.p.click(`button[data-st="${s}"]`); await l.p.locator('#asztal .ablak').screenshot({ path: `${KEPEK}/hibauzenet-${s}.png` }); }
  await l.p.check('#troll'); await l.p.click('#asztal .g:not(.f)').catch(() => {}); await l.p.click('#asztal [data-x]');
  ok((await l.p.$$('#asztal .ablak')).length >= 2, 'trollmódban nem nyílt új ablak');
  const [d] = await Promise.all([l.p.waitForEvent('download'), l.p.click('#png')]); ok(d.suggestedFilename().endsWith('.png')); await vege(l);
});
await t('hibaüzenet 390 px', async () => { const l = await lap('hibauzenet', { mobil: true }); await vege(l); });

// a pixelvászon a js/core.js-ből kéri le a belépett fiókot: itt egy kamu bejelentkezés (tag vagy vendég)
const pixelFiok = (p, tip = 'tag') => p.route(/\/js\/core\.js/, r => r.fulfill({ contentType: 'text/javascript', body: `const u = ${tip === 'nincs' ? 'null' : `{ uid: 'teszt-uid', isAnonymous: ${tip === 'vendeg'}, emailVerified: ${tip === 'tag'}, displayName: 'Teszt Elek', getIdToken: async () => '${tip}' }`};
  export const auth = { currentUser: u, authStateReady: async () => {} }; export const db = {}; export const FB = { doc: () => ({}), getDoc: async () => ({ data: () => ({ name: 'Teszt Elek' }) }) };` }));
const pixelWs = async (p, allapotok, tip = 'tag') => {
  await pixelFiok(p, tip);
  await p.routeWebSocket(/pixel-api\/ws/, ws => {
    const W = 64, H = 64, v = new Uint8Array(W * H); for (let i = 0; i < v.length; i++) v[i] = (i % 64 < 32) ^ (Math.floor(i / 64) < 32) ? 18 : 10;
    ws.send(JSON.stringify({ t: 'init', w: W, h: H, paletta: ['#ffffff', '#e4e4e4', '#a0a0a0', '#5c5c5c', '#222222', '#000000', '#6d001a', '#be0039', '#ff4500', '#ffa800', '#ffd635', '#fff8b8', '#00a368', '#00cc78', '#7eed56', '#00756f', '#009eaa', '#00ccc0', '#2450a4', '#3690ea', '#51e9f4', '#493ac1', '#6a5cff', '#94b3ff', '#811e9f', '#b44ac0', '#e4abff', '#de107f', '#ff3881', '#ff99aa', '#6d482f', '#9c6926'], cooldown: 30, kov: 0 }));
    ws.send(Buffer.from(v)); ws.send(JSON.stringify({ t: 'n', n: 7 }));
    ws.onMessage(m => { const x = JSON.parse(m); if (x.t === 'auth') return ws.send(JSON.stringify({ t: 'auth', ok: x.token === 'tag', vendeg: x.token === 'vendeg', kov: 0, tiltott: false })); if (x.t !== 'p') return; allapotok.push(x); ws.send(JSON.stringify({ t: 'p', x: x.x, y: x.y, c: x.c })); ws.send(JSON.stringify({ t: 'cd', kov: 30000 })); });
  });
};
await t('pixelvászon: betölt, pixel lerakás, cooldown', async () => {
  const kuldott = []; const l = await lap('pixelvaszon', { elo: p => pixelWs(p, kuldott) });
  await l.p.waitForFunction(() => /7 online/.test(document.querySelector('#online').textContent));
  const r = await l.p.locator('#ter').boundingBox(); await l.p.click('#paletta button[data-c="7"]');
  await l.p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await l.p.waitForTimeout(200);
  ok(kuldott.length === 1 && kuldott[0].c === 7, 'nem küldte el: ' + JSON.stringify(kuldott)); ok(/mp/.test(await l.p.textContent('#cd')), 'nincs cooldown');
  await l.p.mouse.click(r.x + r.width / 2 + 30, r.y + r.height / 2); ok(kuldott.length === 1, 'cooldown alatt is küldött');
  await l.p.mouse.wheel(0, -600); await l.p.waitForTimeout(100); await l.kep(); await vege(l);
});
await t('pixelvászon: vendég csak nézheti', async () => {
  const kuldott = []; const l = await lap('pixelvaszon', { elo: p => pixelWs(p, kuldott, 'vendeg') });
  await l.p.waitForFunction(() => /Csak nézés/.test(document.querySelector('#cd').textContent));
  const r = await l.p.locator('#ter').boundingBox(); await l.p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await l.p.waitForTimeout(200);
  ok(!kuldott.length, 'vendégként is küldött'); await vege(l);
});
await t('pixelvászon: telepítetlen szerver → üzenet', async () => {
  const l = await lap('pixelvaszon', { elo: p => p.routeWebSocket(/pixel-api\/ws/, ws => ws.close()) }); await l.p.waitForSelector('#allapot:not([hidden])', { timeout: 8000 }); await l.ctx.close();
});
await t('pixelvászon 390 px', async () => { const k = []; const l = await lap('pixelvaszon', { mobil: true, elo: p => pixelWs(p, k) }); await l.p.waitForFunction(() => /online/.test(document.querySelector('#online').textContent)); await l.p.waitForTimeout(200); await vege(l); });

/* ---------- 2026. december: második kör ---------- */
const helyi = async (id, { mobil = false } = {}) => { const l = await lap(id, { mobil }); await l.p.goto(`${BASE}/eszkozok/${id}/index.html?local=1&uid=teszt&nev=Teszt&tag=1`); await l.p.waitForTimeout(500); return l; };
await t('elektromos kalkulátor: keresztmetszet, színkód, LED', async () => {
  const l = await lap('villany'); ok(/2,5 mm²/.test(await l.p.textContent('#k_ered')), 'keresztmetszet');
  await l.p.click('[data-t="szin"]'); ok(/4,7 kΩ/.test(await l.p.textContent('#s_ered')), 'színkód'); await l.p.fill('#s_be', '220'); ok(/Piros · Piros · Barna/.test(await l.p.textContent('#s_vissza')), 'visszafelé');
  await l.p.click('[data-t="led"]'); ok(/120 Ω/.test(await l.p.textContent('#l_ered')), 'LED'); await vege(l);
});
await t('elektromos kalkulátor 390 px', async () => { const l = await lap('villany', { mobil: true }); await vege(l); });
await t('kódjátszótér: előnézet, konzol, sablon', async () => {
  const l = await lap('kodjatszoter'); await l.p.waitForTimeout(500); const fr = l.p.frameLocator('#elo'); ok(/HGWS/.test(await fr.locator('h1').textContent()), 'nincs előnézet');
  await fr.locator('#gomb').click(); await l.p.waitForTimeout(150); ok(/Kattintás: 1/.test(await l.p.textContent('#kLista')), 'nincs konzol');
  await l.p.selectOption('#sablon', 'Teendőlista'); await l.p.waitForTimeout(500); ok(await fr.locator('#be').count() === 1, 'sablon'); await vege(l);
});
await t('kódjátszótér 390 px', async () => { const l = await lap('kodjatszoter', { mobil: true }); await vege(l); });
await t('3D-modellnéző: minta, méretek, STL export', async () => {
  const l = await lap('modellnezo'); await l.p.click('#minta'); await l.p.waitForTimeout(600); ok(/Háromszög\d/.test((await l.p.textContent('#adat')).replace(/\s/g, '')), 'nincs adat');
  ok(/mm/.test(await l.p.textContent('#meret')), 'nincs méret');
  const [d] = await Promise.all([l.p.waitForEvent('download'), l.p.click('[data-x="stl"]')]); ok((await d.path()) && fs.statSync(await d.path()).size > 1000, 'üres STL'); await vege(l);
});
await t('3D-modellnéző 390 px', async () => { const l = await lap('modellnezo', { mobil: true }); await l.p.click('#minta'); await l.p.waitForTimeout(400); await vege(l); });
await t('PLC: motor öntartás és közlekedési lámpa', async () => {
  const l = await lap('plc'); const io = a => l.p.$eval(`[data-io="${a}"]`, x => x.classList.contains('on'));
  await l.p.click('#futBtn'); const g = l.p.locator('[data-io="I0.0"]'); await g.dispatchEvent('pointerdown'); await l.p.waitForTimeout(100); await g.dispatchEvent('pointerup'); await l.p.waitForTimeout(150);
  ok(await io('Q0.0'), 'a motor nem indult'); const s = l.p.locator('[data-io="I0.1"]'); await s.dispatchEvent('pointerdown'); await l.p.waitForTimeout(100); await s.dispatchEvent('pointerup'); await l.p.waitForTimeout(150); ok(!(await io('Q0.0')), 'nem állt le');
  await l.p.selectOption('#pelda', 'lampa'); await l.p.click('#futBtn'); const be = l.p.locator('[data-io="I0.0"]'); await be.dispatchEvent('pointerdown'); await l.p.waitForTimeout(80); await be.dispatchEvent('pointerup');
  await l.p.waitForTimeout(400); ok(await io('Q0.2'), 'nincs zöld'); await l.p.waitForTimeout(5300); ok(await io('Q0.1') && !(await io('Q0.2')), 'nincs sárga'); await vege(l);
});
await t('PLC 390 px', async () => { const l = await lap('plc', { mobil: true }); await vege(l); });
await t('útvonaltervező: térképes megállók, becsült útvonal szerver nélkül', async () => {
  const l = await lap('utvonal', { elo: p => p.route(/tile\.openstreetmap|router\.project-osrm|nominatim|photon/, r => r.abort()) });
  const bb = await l.p.locator('#terkep').boundingBox(); await l.p.mouse.click(bb.x + 300, bb.y + 300); await l.p.waitForTimeout(450); await l.p.mouse.click(bb.x + 600, bb.y + 400); await l.p.waitForTimeout(900);
  ok(await l.p.locator('#megallok li[data-i]').count() === 2, 'nincs 2 megálló'); ok(/km/.test(await l.p.textContent('#osszeg')) && /becsült/.test(await l.p.textContent('#osszeg')), 'nincs összegzés'); await vege(l);
});
await t('útvonaltervező 390 px', async () => { const l = await lap('utvonal', { mobil: true, elo: p => p.route(/tile\.openstreetmap/, r => r.abort()) }); await vege(l); });
await t('feliratozó: SRT betöltése, tördelés, export', async () => {
  const l = await lap('feliratozo'); const srt = path.join(KEPEK, 'proba.srt'); fs.writeFileSync(srt, '1\n00:00:01,000 --> 00:00:03,500\nSzia, ez egy teszt felirat.\n\n2\n00:00:04,000 --> 00:00:07,000\nEz egy nagyon hosszú sor, amit tördelni kell majd a beállítás szerint.\n');
  await l.p.setInputFiles('#fajl', srt); await l.p.waitForTimeout(300); ok(/2 felirat/.test(await l.p.textContent('#db')), 'nem töltötte be');
  await l.p.click('#eszkozok'); await l.p.fill('#maxkar', '30'); await l.p.click('[data-e="tordel"]'); ok(/3 felirat/.test(await l.p.textContent('#db')), 'nem tördelt');
  const [d] = await Promise.all([l.p.waitForEvent('download'), l.p.click('[data-x="vtt"]')]); ok(/^WEBVTT/.test(fs.readFileSync(await d.path(), 'utf8')), 'hibás VTT'); await vege(l);
});
await t('feliratozó 390 px', async () => { const l = await lap('feliratozo', { mobil: true }); await vege(l); });
await t('kvíz (helyi mód): menü, szerkesztő, lobby', async () => {
  const l = await helyi('kviz'); ok(await l.p.locator('#lista .k').count() >= 2, 'nincs mintakvíz'); await l.p.click('#ujKviz'); ok(!(await l.p.isHidden('[data-v="szerk"]')), 'nincs szerkesztő');
  await l.p.click('[data-vissza]'); await l.p.click('.k:has-text("HGWS-alapok") [data-a="ind"]'); await l.p.waitForTimeout(300); ok(/^[A-Z0-9]{6}$/.test((await l.p.textContent('.kodnagy')).trim()), 'nincs kód'); await vege(l);
});
await t('kvíz: kész kvízek – szűrő, másolat, indítás', async () => {
  const l = await helyi('kviz'); ok(await l.p.locator('#kesz .kk').count() >= 10, 'kevés kész kvíz');
  await l.p.click('#keszSzuro [data-m="szav"]'); ok((await l.p.locator('#kesz .kk').count()) === (await l.p.locator('#kesz .kk:has-text("Szavazás")').count()), 'a szűrő nem szűr');
  await l.p.click('#keszSzuro [data-m="hgws"]'); ok(await l.p.locator('#kesz .kk').count() === 5, 'HGWS-szűrő');
  await l.p.click('#keszSzuro [data-m=""]'); await l.p.click('[data-kesz="foldrajz"] [data-a="masol"]'); ok(await l.p.inputValue('#szCim') === 'Magyarország földrajza', 'nem másolta át');
  await l.p.click('[data-vissza]'); await l.p.click('[data-kesz="tortenelem"] [data-a="ind"]'); await l.p.waitForTimeout(300); ok(/^[A-Z0-9]{6}$/.test((await l.p.textContent('.kodnagy')).trim()), 'nem indult'); await vege(l);
});
await t('kvíz 390 px', async () => { const l = await helyi('kviz', { mobil: true }); await vege(l); });
await t('közös nézés (helyi mód): menü', async () => { const l = await helyi('kozosnezes'); ok(!(await l.p.isHidden('[data-v="menu"]')), 'nincs menü'); await vege(l); });
await t('közös nézés 390 px', async () => { const l = await helyi('kozosnezes', { mobil: true }); await vege(l); });

await b.close(); szerver.close();
console.log(`\n${n - rossz}/${n} rendben` + (rossz ? ` – ${rossz} HIBA` : '')); process.exit(rossz ? 1 : 0);
