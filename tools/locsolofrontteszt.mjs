// HGWS Locsolófront – a szimuláció ellenőrzése böngésző nélkül: determinizmus, mentés/visszatöltés, sebesség, a botok játszanak-e.
// Futtatás:  node tools/locsolofrontteszt.mjs [térkép] [körök] [botok]
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { Sim, TPS } from '../jatekok/locsolofront/sim.js';

// egyszerű PNG-olvasó a 8 bites szürke térképekhez
function png(path) {
  const b = readFileSync(path); let o = 8, w = 0, h = 0; const idat = [];
  while (o < b.length) { const n = b.readUInt32BE(o), t = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 0) throw new Error('csak 8 bites szürke'); }
    if (t === 'IDAT') idat.push(d); o += 12 + n; }
  const raw = inflateSync(Buffer.concat(idat)), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const f = raw[y * (w + 1)], r = raw.subarray(y * (w + 1) + 1, (y + 1) * (w + 1)), prev = y ? out.subarray((y - 1) * w, y * w) : null, row = out.subarray(y * w, (y + 1) * w);
    for (let x = 0; x < w; x++) { const a = x ? row[x - 1] : 0, up = prev ? prev[x] : 0, ul = prev && x ? prev[x - 1] : 0; let v = r[x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1; else if (f === 4) { const p = a + up - ul, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - ul); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : ul; }
      row[x] = v & 255; } }
  return { w, h, ter: out };
}

const [mapId = 'europa', TICKS = '3000', BOTS = '30'] = process.argv.slice(2);
const map = png(new URL('../jatekok/locsolofront/terkepek/' + mapId + '.png', import.meta.url));
const cfg = { seed: 12345, diff: 2, teams: 0, gold: 0, spawnTicks: 1, players: Array.from({ length: +BOTS }, (_, i) => ({ name: 'Bot ' + (i + 1), diff: i % 3 })) };
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };

console.log(`Térkép: ${mapId} ${map.w}×${map.h}, ${BOTS} bot, ${TICKS} kör (${(TICKS / TPS / 60).toFixed(1)} perc)`);
const a = new Sim(map, cfg), b = new Sim(map, cfg);
let t0 = performance.now(), worst = 0, snap = null, ev = {};
for (let i = 0; i < +TICKS; i++) { const s = performance.now(); a.step(); worst = Math.max(worst, performance.now() - s); for (const e of a.ev) ev[e.k] = (ev[e.k] || 0) + 1; if (i === 1500) snap = JSON.stringify(a.save()); if (a.over) break; }
const dt = performance.now() - t0;
console.log(`  idő: ${dt.toFixed(0)} ms, átlag ${(dt / a.tick).toFixed(2)} ms/kör, legrosszabb ${worst.toFixed(1)} ms`);
console.log('  események:', JSON.stringify(ev));
const top = a.P.slice(1).sort((x, y) => y.tiles - x.tiles).slice(0, 6).map(p => `${p.name}: ${(p.tiles * 100 / a.land).toFixed(1)}% ${Math.floor(p.troops)} katona, ${Math.floor(p.gold)} arany, épület ${JSON.stringify(p.cnt)}`);
console.log('  ' + top.join('\n  '));
ok(a.ev !== null && a.P.slice(1).filter(p => p.alive).length < +BOTS, 'a botok kiejtik egymást');
ok(a.P.slice(1).some(p => p.tiles * 100 / a.land > 5), 'valaki 5% fölé nőtt');
for (let i = 0; i < a.tick; i++) b.step();
ok(a.hash() === b.hash(), 'két futás ugyanazt adja (determinizmus): ' + a.hash() + ' / ' + b.hash());
if (snap) {
  const c = new Sim(map, cfg); c.load(JSON.parse(snap)); const until = a.tick; while (c.tick < until) c.step();
  ok(c.hash() === a.hash(), 'mentésből visszatöltve is ugyanoda jut');
}
// parancsok: egy ember, támadás, építés, szövetség, bomba
const h = new Sim(map, { ...cfg, spawnTicks: 0, gold: 50000000, players: [{ name: 'Én', human: true }, ...cfg.players.slice(0, 5)] });
let land = 0; for (let k = 0; k < h.N; k++) if (h.ter[k] >= 2 && !h.own[k] && h.canSpawn(k)) { land = k; break; }
h.step([{ p: 1, t: 'spawn', c: land }]); h.step();
ok(h.phase === 'play' && h.P[1].tiles > 0, 'ember bázisa lerakva, indul a játék');
const before = h.P[1].tiles; let nc = -1; for (let k = 0; k < h.N; k++) if (h.ter[k] >= 2 && !h.own[k] && h.nb(k).some(d => h.own[d] === 1)) { nc = k; break; }
h.step([{ p: 1, t: 'atk', c: nc, r: 50 }]); for (let i = 0; i < 50; i++) h.step();
ok(h.P[1].tiles > before, 'a támadás terjeszkedik (' + before + ' → ' + h.P[1].tiles + ')');
let own1 = -1; for (let k = 0; k < h.N; k++) if (h.own[k] === 1 && h.canBuild(h.P[1], 'silo', k)) { own1 = k; break; }
h.step([{ p: 1, t: 'build', k: 'silo', c: own1 }]); ok(h.P[1].cnt.silo === 1, 'rakétasiló felépült');
const vic = h.P[2]; let vc = -1; for (let k = 0; k < h.N; k++) if (h.own[k] === 2) { vc = k; break; }
const vt = vic.tiles; let icpt = false, boom = false; h.step([{ p: 1, t: 'build', k: 'atom', c: vc }]); for (let i = 0; i < 300 && h.M.length; i++) { h.step(); if (h.ev.some(e => e.k === 'intercept')) icpt = true; if (h.ev.some(e => e.k === 'boom')) boom = true; }
ok(boom || icpt, 'a bomba területet áraszt el, vagy egy esőpajzs lelövi (' + vt + ' → ' + vic.tiles + (icpt ? ', lelőtték' : '') + ')');
h.step([{ p: 1, t: 'ally', o: 3 }]); for (let i = 0; i < 80; i++) h.step();
for (let i = 0; i < 3100; i++) h.step();
ok(!h.P[1].allies.includes(3) || h.P[1].allyT[3] > h.tick, 'a szövetség lejár vagy meghosszabbodik');
console.log('  szövetség a 3-as bottal:', h.P[1].allies.includes(3) ? 'elfogadta' : 'nem fogadta el (lehet, hogy ellenségesnek tart)');
console.log(fails ? `\n${fails} HIBA` : '\nMinden rendben.'); process.exit(fails ? 1 : 0);
