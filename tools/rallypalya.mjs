// HGWS Rally – valós szakaszok kivágása a repó saját adataiból (OpenStreetMap-úthálózat és domborzat, ugyanaz, amit a Vízfuvar és a Légi Öntözés használ).
// A megadott pontok (hosszúság, szélesség) között a legrövidebb közúti útvonalat keresi, mintavételezi, és a környék domborzatával együtt JSON-ba írja.
// Futtatás (Playwright és a tesztböngésző kell hozzá): node tools/rallypalya.mjs   →  jatekok/rally/palyak/*.json
import { writeFileSync } from 'node:fs';
const { nyit } = await import(process.env.RALLY_BONGESZO || '/home/claude/proba/bongeszo.mjs');
const SZAKASZOK = [
  { id: 'repashuta', pontok: [[20.5270, 48.0470], [20.6340, 48.0670]], max: 6200 },    // Répáshuta – Bükkszentkereszt felé
  { id: 'matra', pontok: [[19.9800, 47.8700], [19.9770, 47.9130]], max: 6500 },        // Mátraháza – Parádsasvár
  { id: 'mecsek', pontok: [[18.1420, 46.1470], [18.1150, 46.1410]], max: 6000 },       // Orfű – Abaliget
];
const { b, page, ALAP } = await nyit({ viewport: { width: 640, height: 400 } }); page.on('pageerror', e => console.log('PAGEERR', e.message.slice(0, 200)));
await page.goto(ALAP + '/jatekok/vizfuvar/?debug'); await page.waitForFunction(() => window.__vf, null, { timeout: 90000 }); await page.waitForTimeout(3000);
for (const sz of SZAKASZOK) {
  const ki = await page.evaluate(async sz => { const { P } = await import('/jatekok/legiontozes/js/config.js'), GEO = __vf.GEO, osm = __vf.osm, W = sz.pontok.map(([lo, la]) => P(lo, la));
    const x0 = Math.min(...W.map(p => p[0])) - 4500, x1 = Math.max(...W.map(p => p[0])) + 4500, z0 = Math.min(...W.map(p => p[1])) - 4500, z1 = Math.max(...W.map(p => p[1])) + 4500; let g = null;
    for (let i = 0; i < 120 && !g; i++) { g = osm.roadGraph(x0, z0, x1, z1); if (!g) await new Promise(r => setTimeout(r, 500)); } if (!g) return { hiba: 'az úthálózat nem töltődött be' };
    const n = g.x.length, adj = Array.from({ length: n }, () => []); for (let i = 0; i < g.e.length; i += 4) { const a = g.e[i], c = g.e[i + 1], f = g.e[i + 3]; if (f & 8) continue; const d = Math.hypot(g.x[a] - g.x[c], g.z[a] - g.z[c]) * ((f & 7) === 0 && !(f & 32) ? 1.6 : 1); adj[a].push([c, d]); adj[c].push([a, d]); }
    // csak a legnagyobb összefüggő úthálózatra illesztünk (egy elszigetelt erdei ösvényről nem lehetne továbbjutni)
    const komp = new Int32Array(n).fill(-1); let legn = -1, legm = 0; for (let i = 0, c = 0; i < n; i++) { if (komp[i] >= 0 || !adj[i].length) continue; let m = 0; const st = [i]; komp[i] = c; while (st.length) { const u = st.pop(); m++; for (const [v] of adj[u]) if (komp[v] < 0) { komp[v] = c; st.push(v); } } if (m > legm) { legm = m; legn = c; } c++; }
    const kozel = ([x, z]) => { let b = -1, bd = 1e9; for (let i = 0; i < n; i++) { if (komp[i] !== legn) continue; const d = Math.hypot(g.x[i] - x, g.z[i] - z); if (d < bd) { bd = d; b = i; } } return [b, bd]; };
    let ut = []; for (let k = 0; k + 1 < W.length; k++) { const [s, ds] = kozel(W[k]), [t, dt] = kozel(W[k + 1]); if (ds > 900 || dt > 900) return { hiba: 'nincs út a pont közelében', ds, dt };
      const D = new Float64Array(n).fill(1e18), E = new Int32Array(n).fill(-1), kesz = new Uint8Array(n), H = [[0, s]]; D[s] = 0; while (H.length) { H.sort((a, c) => c[0] - a[0]); const [d, u] = H.pop(); if (kesz[u]) continue; kesz[u] = 1; if (u === t) break; for (const [v, w] of adj[u]) if (d + w < D[v]) { D[v] = d + w; E[v] = u; H.push([D[v], v]); } }
      if (D[t] > 1e17) return { hiba: 'nincs útvonal' }; const r = []; for (let u = t; u >= 0; u = E[u]) r.push(u); r.reverse(); ut = ut.concat(k ? r.slice(1) : r); }
    // mintavétel 10 méterenként, a megadott hosszig
    let P0 = ut.map(i => [g.x[i], g.z[i]]), pts = [P0[0]], hossz = 0; for (let i = 1; i < P0.length && hossz < sz.max; i++) { const [ax, az] = P0[i - 1], [bx, bz] = P0[i], L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(L / 10)); for (let j = 1; j <= k && hossz < sz.max; j++) { pts.push([ax + (bx - ax) * j / k, az + (bz - az) * j / k]); hossz += L / k; } }
    const cx = Math.round(pts.reduce((s, p) => s + p[0], 0) / pts.length), cz = Math.round(pts.reduce((s, p) => s + p[1], 0) / pts.length), bx0 = Math.min(...pts.map(p => p[0])) - 320, bx1 = Math.max(...pts.map(p => p[0])) + 320, bz0 = Math.min(...pts.map(p => p[1])) - 320, bz1 = Math.max(...pts.map(p => p[1])) + 320, lep = 40, nx = Math.ceil((bx1 - bx0) / lep) + 1, nz = Math.ceil((bz1 - bz0) / lep) + 1;
    for (let i = 0; i < 40; i++) { GEO.heightAt(cx, cz); await new Promise(r => setTimeout(r, 150)); }   // a finom domborzati csempék betöltődnek
    const h = (x, z) => GEO.heightAt(x, z), y0 = Math.round(Math.min(...pts.map(p => h(p[0], p[1])))), dem = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) dem.push(Math.round((h(bx0 + i * lep, bz0 + j * lep) - y0) * 10));
    return { id: sz.id, hossz: Math.round(hossz), kozep: [cx, cz], pts: pts.map(p => [Math.round((p[0] - cx) * 10) / 10, Math.round((p[1] - cz) * 10) / 10]), y: pts.map(p => Math.round((h(p[0], p[1]) - y0) * 10)), dem: { x0: Math.round(bx0 - cx), z0: Math.round(bz0 - cz), lep, nx, nz, dm: dem } }; }, sz);
  if (ki.hiba) { console.log(sz.id, 'HIBA', JSON.stringify(ki)); continue; }
  const ys = ki.y.map(v => v / 10); console.log(sz.id, ki.hossz + ' m', ki.pts.length + ' pont', 'szint: ' + Math.min(...ys) + '…' + Math.max(...ys) + ' m', 'dem ' + ki.dem.nx + '×' + ki.dem.nz);
  writeFileSync(new URL(`../jatekok/rally/palyak/${sz.id}.json`, import.meta.url), JSON.stringify(ki));
}
await b.close();
