// HGWS Locsolóliga – a szimuláció ellenőrzése: node tools/locsololigateszt.mjs
import { newWorld, step, bot, pack, unpack, packIn, unpackIn, arena, PADS, L, WD, H, GW, GH, GD, BR, RIDE, TPS, qrot } from '../jatekok/locsololiga/sim.js';
let rossz = 0; const ok = (f, t) => { console.log((f ? '✓ ' : '✗ ') + t); if (!f) rossz++; };
const mk = (n, len = 120, diff = 2) => newWorld({ len, cars: Array.from({ length: n * 2 }, (_, i) => ({ name: 'B' + i, team: i % 2, bot: 1, diff })) });
const bent = p => Math.abs(p[0]) <= WD + .01 && p[1] >= -.01 && p[1] <= H + .01 && Math.abs(p[2]) <= L + GD + .01 && [p[0], p[1], p[2]].every(Number.isFinite);

// aréna: a padló, a fal és a kapu távolságai
ok(Math.abs(arena(0, 1, 0).d - 1) < 1e-6 && arena(0, 1, 0).n[1] === 1, 'padló: távolság és normális');
ok(Math.abs(arena(WD - 2, 9, 0).d - 2) < 1e-6 && arena(WD - 2, 9, 0).n[0] === -1, 'oldalfal');
ok(arena(0, 2, L - .5).d > 1.9 && arena(GW + 2, 9, L - .5).d < .51, 'a kapu szája nyitott, mellette fal van');
ok(Math.abs(arena(0, 3, L + GD - 1).d - 1) < 1e-6, 'a kapu hátulja');
{ const s = arena(30, 9, 40), d = s.d, n = s.n, kint = arena(34, 9, 44).d; ok(Math.abs(d - Math.SQRT1_2) < 1e-6 && Math.abs(n[0] + Math.SQRT1_2) < 1e-6 && Math.abs(n[2] + Math.SQRT1_2) < 1e-6 && kint < 0, 'levágott sarok: ferde fal'); }
ok(PADS.every(P => arena(P[0], .4, P[1]).d > .39), 'minden turbótöltő a sík padlón van');

// botmeccsek: senki nem esik ki a pályáról, születik gól, a meccs véget ér
for (const [n, diff] of [[1, 2], [2, 1], [3, 2], [1, 0]]) { const w = mk(n, 150, diff); let jo = true, maxv = 0, t = 0;
  while (w.st !== 3 && t++ < TPS * 600) { w.cars.forEach((c, i) => c.in = bot(w, i)); step(w); for (const c of w.cars) { if (!bent(c.p)) jo = false; maxv = Math.max(maxv, Math.hypot(...c.v)); } if (!bent(w.b.p)) jo = false; }
  ok(jo && w.st === 3 && w.sc[0] + w.sc[1] > 0 && maxv < 45, `${n}v${n} botmeccs (szint ${diff}): ${w.sc[0]}–${w.sc[1]}, ${(w.tick / TPS).toFixed(0)} mp, pontok: ${w.cars.map(c => c.pts).join('/')}`); }

// vezetés: gyorsulás, turbó, ugrás, dupla ugrás, vetődés, falra hajtás
{ const w = newWorld({ len: 0, cars: [{ name: 'A', team: 0 }] }), c = w.cars[0], I = o => c.in = { t: 0, s: 0, p: 0, j: 0, b: 0, h: 0, ...o }, run = n => { for (let i = 0; i < n; i++) step(w); };
  run(200); I({ t: 1 }); run(TPS * 6); const v1 = Math.hypot(...c.v); ok(v1 > 13.5 && v1 < 14.2 && c.gnd, 'gázzal ' + v1.toFixed(1) + ' a végsebesség');
  c.p = [-5, RIDE, -40]; c.v = [0, 0, 0]; c.q = [0, 0, 0, 1]; c.boost = 100; I({ t: 1, b: 1 }); run(TPS * 2); const v2 = Math.hypot(...c.v); ok(v2 > 20 && c.boost < 40, 'turbóval ' + v2.toFixed(1) + ', a turbó fogy');
  c.p = [0, RIDE, 0]; c.v = [0, 0, 0]; I({}); run(30); I({ j: 1 }); run(12); I({}); let top = 0; for (let i = 0; i < 120; i++) { step(w); top = Math.max(top, c.p[1]); } ok(top > 1.5 && top < 3 && c.gnd, 'ugrás: ' + top.toFixed(2) + ' magas, visszaérkezik');
  I({ j: 1 }); run(6); I({}); run(6); I({ j: 1, p: 1 }); run(2); const vz = Math.hypot(c.v[0], c.v[2]); I({}); run(90); ok(vz > 4.5 && c.gnd && qrot(c.q, [0, 1, 0])[1] > .95, 'vetődés előre: +' + vz.toFixed(1) + ' sebesség, kerékre érkezik');
  c.p = [WD - 12, RIDE, 0]; c.v = [0, 0, 0]; c.q = [0, Math.SQRT1_2, 0, Math.SQRT1_2]; c.boost = 100; I({ t: 1, b: 1 }); let fal = 0; for (let i = 0; i < 150; i++) { step(w); fal = Math.max(fal, c.p[1]); } ok(fal > 8, 'felhajt a falra (' + fal.toFixed(1) + ' magasra)');
  c.p = [8, RIDE, 22]; c.v = [0, 0, 0]; c.q = [0, Math.sin(Math.PI / 8), 0, Math.cos(Math.PI / 8)]; c.boost = 100; I({ t: 1, b: 1 }); let sar = 0; for (let i = 0; i < 150; i++) { step(w); sar = Math.max(sar, c.p[1]); } ok(sar > 8 && bent(c.p), 'a ferde sarokra is felhajt (' + sar.toFixed(1) + ' magasra)');
  c.p = [0, 6, 0]; c.q = [1, 0, 0, 0]; c.v = [0, 0, 0]; c.w = [0, 0, 0]; I({}); run(240); ok(c.gnd && qrot(c.q, [0, 1, 0])[1] > .95, 'a tetejére esett autó visszafordul'); }

// gól és kapufa
{ const w = mk(1), b = w.b; for (let i = 0; i < 200; i++) step(w); w.cars.forEach(c => { c.p = [30, RIDE, -30]; }); b.p = [0, 2, L - 6]; b.v = [0, 2, 30]; let t = 0; while (w.st === 1 && t++ < 200) step(w); ok(w.sc[0] === 1 && w.st === 2, 'a kapuba lőtt labda gól a kéknek');
  const w2 = mk(1), b2 = w2.b; for (let i = 0; i < 200; i++) step(w2); w2.cars.forEach(c => { c.p = [30, RIDE, 30]; }); b2.p = [GW + .3, 2, L - 8]; b2.v = [0, 0, 30]; for (let i = 0; i < 120; i++) step(w2); ok(w2.sc[0] === 0 && b2.p[2] < L, 'a kapufa mellé lőtt labda visszapattan'); }

// bontás turbóval, fellökés turbó nélkül
{ const utk = turbo => { const w = mk(1); for (let i = 0; i < 200; i++) step(w); const [a, b] = w.cars; w.b.p = [20, 5, 20]; a.p = [0, RIDE, -8]; a.q = [0, 0, 0, 1]; a.v = [0, 0, 15]; a.boost = 100; a.in = { t: 1, s: 0, p: 0, j: 0, b: turbo, h: 0, r: 0 }; b.p = [0, RIDE, 0]; b.v = [0, 0, 0]; b.in = { t: 0, s: 0, p: 0, j: 0, b: 0, h: 0, r: 0 }; let fel = 0; for (let i = 0; i < 70; i++) { step(w); fel = Math.max(fel, b.p[1]); } return [b.dead > 0, fel, a.pts]; };
  const t1 = utk(1), t0 = utk(0); ok(t1[0] && t1[2] >= 10, 'turbóval nekimenve az ellenfél szétrobban'); ok(!t0[0] && t0[1] > 1, 'turbó nélkül fellöki (' + t0[1].toFixed(1) + ' magasra)'); }
// lejárt idő: a játék a labda földet éréséig megy; döntetlennél hosszabbítás
{ const w = mk(1); for (let i = 0; i < 200; i++) step(w); w.cars.forEach(c => { c.p = [25, RIDE, -30]; }); w.sc = [1, 0]; w.t = .05; w.b.p = [0, 9, 0]; w.b.v = [0, 4, 0]; for (let i = 0; i < 30; i++) step(w); const kozben = w.st === 1 && w.zero === 1 && w.t === 0; let n = 0; while (w.st === 1 && n++ < 600) step(w);
  ok(kozben && w.st === 3 && n > 60, 'az idő lejárta után a labda földet éréséig megy a játék (' + (n / TPS).toFixed(1) + ' mp)');
  const w2 = mk(1); for (let i = 0; i < 200; i++) step(w2); w2.t = .05; for (let i = 0; i < 30; i++) step(w2); ok(w2.ot === 1 && w2.st === 0, 'döntetlennél hosszabbítás jön'); }
// pörgés a levegőben (Q / E)
{ const w = newWorld({ len: 0, cars: [{ name: 'A', team: 0 }] }), c = w.cars[0]; for (let i = 0; i < 200; i++) step(w); c.p = [0, 9, 0]; c.in = { t: 0, s: 0, p: 0, j: 0, b: 0, h: 0, r: 1 }; for (let i = 0; i < 20; i++) step(w); const x = qrot(c.q, [1, 0, 0]); ok(x[1] > .5, 'E-re jobbra pördül a levegőben'); }

// hálózat: a pillanatkép oda-vissza ugyanaz, a bemenet kerekítése stabil, a kliens előrejelzése a gazdával együtt marad
{ const w = mk(2); for (let i = 0; i < 500; i++) { w.cars.forEach((c, k) => c.in = bot(w, k)); step(w); } const a = pack(w), w2 = mk(2); ok(unpack(w2, a) && pack(w2).every((v, i) => v === a[i]), 'pillanatkép: csomagolás és visszaállítás');
  const inp = unpackIn(packIn({ t: .337, s: -1, p: 1, j: 1, b: 0, h: 1, r: -1 })); ok(packIn(inp) === packIn(unpackIn(packIn(inp))) && inp.j === 1 && inp.h === 1 && inp.s === -1 && inp.r === -1, 'bemenet: kódolás');
  // gazda + kliens 6 kör késéssel: a kliens a saját bemenetét előre lejátssza, a pillanatkép után újrajátssza
  const cfg = { len: 120, cars: [{ name: 'H', team: 0 }, { name: 'K', team: 1 }] }, hw = newWorld(cfg), cw = newWorld(cfg), wire = [], hist = []; let seq = 0, elt = 0, q = [];
  for (let t = 0; t < 900; t++) { const my = unpackIn(packIn({ t: 1, s: Math.sin(t / 40), p: 0, j: t % 97 < 6 ? 1 : 0, b: t % 200 < 60 ? 1 : 0, h: 0 }));
    seq++; hist.push({ seq, my }); cw.cars[1].in = my; step(cw); q.push({ at: t + 6, seq, my });
    while (q.length && q[0].at <= t) { const m = q.shift(); hw.cars[1].in = m.my; hw.cars[1].ack = m.seq; }
    hw.cars[0].in = { t: 1, s: .3, p: 0, j: 0, b: 0, h: 0 }; step(hw); if (t % 2 === 0) wire.push({ at: t + 6, a: pack(hw) });
    while (wire.length && wire[0].at <= t) { const s = wire.shift(); unpack(cw, s.a); const ack = cw.cars[1].ack; while (hist.length && hist[0].seq <= ack) hist.shift(); for (const h of hist) { cw.cars[1].in = h.my; step(cw); } }
    if (t > 100) elt = Math.max(elt, Math.hypot(cw.cars[1].p[0] - hw.cars[1].p[0], cw.cars[1].p[2] - hw.cars[1].p[2])); }
  ok(elt < 4.5, 'kliens-előrejelzés: a saját autó legfeljebb ' + elt.toFixed(2) + ' egységgel jár a gazda előtt (12 kör késés)'); }

console.log(rossz ? rossz + ' hiba' : 'Minden rendben.'); process.exit(rossz ? 1 : 0);
