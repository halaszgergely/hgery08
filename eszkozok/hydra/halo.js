/* HGWS Hydra – az emlékháló rajza (Emlékek ablak → Háló).
   Erőtér-elrendezés: az emlékek taszítják egymást, a kötések rugóként húznak (az erősebb kötés rövidebb és erősebb rugó).
   Csomópont: méret = használat + like-ok, szín = szavazatok (zöld: kedvelt, piros: leszavazott, kék: semleges).
   Keresésnél a felgyúlt emlékek világítanak, a kötéseiken impulzusok futnak (ahogy a válaszadás terjedő aktivációja). */
import { pontok, kiesett } from '../../js/hydramem.js?v=202612251335';

export function halo(cv, o = {}) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, nodes = [], byId = new Map(), edges = [], akt = new Map(), sel = null, hover = null;
  let vanUj = false, cam = { x: 0, y: 0, z: 1 }, alpha = 1, raf = 0, fut = false, impulzus = [], utolsoTuz = 0, kezi = false;
  const meret = () => {
    const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  };
  const ro = new ResizeObserver(() => { meret(); rajz(); }); ro.observe(cv);

  /* témák: minden téma saját színt és saját „szigetet” (horgonypontot) kap; a horgonyok körben, az Egyéb középen */
  const SZINEK = [[95, 190, 255], [255, 170, 80], [120, 225, 140], [220, 120, 255], [255, 110, 140], [80, 220, 210], [240, 220, 90], [160, 150, 255], [255, 140, 200], [150, 210, 90]];
  let temak = [], temaOf = new Map(), fokusz = null, szigetHely = new Map();   // szigetHely: téma neve → előző helye (frissítéskor a szigetek a helyükön maradnak)
  function adat(mems, adj, T = []) {
    const regi = byId; byId = new Map(); nodes = [];
    const fo = T.filter(t => !t.egyeb);
    // a szigetek helye: a téma méretével arányos kör (√n), nagytól kicsi felé spirálban lerakva úgy, hogy ne fedjék egymást
    const sugar = t => 34 + 21 * Math.sqrt(t.l.length), hely = new Map(), lerakott = [];
    // a már meglévő szigetek a régi helyükről indulnak (ha ott még elférnek, ott is maradnak) – egy új emlék nem rendezi át a hálót
    // ha a téma neve megváltozott, a tagjai alapján ismeri fel (legalább a fele közös)
    const elozo = new Map(), foglalt = new Set();
    for (const t of T) { const h = szigetHely.get(t.nev); if (h) { elozo.set(t, h); foglalt.add(h); } }
    for (const t of T) if (!elozo.has(t)) {
      let jo = null, jp = 0; for (const h of szigetHely.values()) { if (foglalt.has(h)) continue; let k = 0; for (const m of t.l) if (h.ids.has(m.id)) k++; const p = k / Math.max(1, Math.min(t.l.length, h.ids.size)); if (p > jp) { jp = p; jo = h; } }
      if (jo && jp >= .5) { elozo.set(t, jo); foglalt.add(jo); }
    }
    const sor = [...T].sort((a, b) => (elozo.has(b) - elozo.has(a)) || b.l.length - a.l.length);
    for (const t of sor) {
      const r = sugar(t), el = elozo.get(t) || { x: 0, y: 0 }; let x = el.x, y = el.y;
      for (let i = 0; i < 4000; i++) {
        const a = i * 2.39996, d = i ? (elozo.has(t) ? 6 : 14) * Math.sqrt(i) : 0; x = el.x + Math.cos(a) * d; y = el.y + Math.sin(a) * d * .8;
        if (lerakott.every(p => Math.hypot(p.x - x, p.y - y) >= p.r + r + 26)) break;
      }
      lerakott.push({ x, y, r }); hely.set(t, { x, y, r });
    }
    szigetHely = new Map(T.map(t => [t.nev, { x: hely.get(t).x, y: hely.get(t).y, ids: new Set(t.l.map(m => m.id)) }]));
    temak = T.map(t => {
      const j = fo.indexOf(t), sz = t.egyeb ? [140, 160, 185] : SZINEK[j % SZINEK.length], sz2 = j >= SZINEK.length ? sz.map(c => Math.round(c * (j >= 2 * SZINEK.length ? .6 : .75))) : sz, h = hely.get(t);
      return { nev: t.nev, egyeb: !!t.egyeb, rgb: sz2, ax: h.x, ay: h.y, ar: h.r, n: t.l.length, ids: t.l.map(m => m.id) };
    });
    temaOf = new Map(); for (const t of temak) for (const id of t.ids) temaOf.set(id, t);
    if (fokusz && !temak.some(t => t.nev === fokusz)) fokusz = null;
    // új emlék: a legerősebb, már kirajzolt szomszédja mellől indul (különben a szigete közepéről), és csak ő (meg a közvetlen környezete) mozog
    const elso = !regi.size;
    for (const m of mems) {
      const p = regi.get(m.id), { fel, le } = pontok(m), tt = temaOf.get(m.id);
      let n = p;
      if (!n) {
        const sz = Object.entries(m.k || {}).sort((a, b) => b[1] - a[1]).map(([id]) => regi.get(id)).find(Boolean);
        const bx = sz ? sz.x : (tt?.ax || 0), by = sz ? sz.y : (tt?.ay || 0), sp = sz ? 24 : 60;
        n = { id: m.id, x: bx + (Math.random() - .5) * sp, y: by + (Math.random() - .5) * sp, vx: 0, vy: 0 };
        if (!elso) n.uj = 160;
      } else if (!elso && n.t?.nev !== tt?.nev) n.uj = 160;   // más szigetre került: átvándorol
      n.m = m; n.fel = fel; n.le = le; n.ki = kiesett(m); n.t = tt;
      n.r = 4 + Math.min(10, Math.sqrt((m.uses || 0) + fel * 2) * 1.6);
      byId.set(m.id, n); nodes.push(n);
    }
    edges = [];
    for (const [a, l] of adj) for (const [b, w] of l) if (a < b && byId.has(a) && byId.has(b)) edges.push({ a: byId.get(a), b: byId.get(b), w });
    // váz: minden emlék legerősebb 3 kötése – csak ezek húznak és ezek látszanak alapból (a sok gyenge kötés gombolyaggá rántaná)
    const leg = new Map(); for (const e of edges) for (const [x, y] of [[e.a, e], [e.b, e]]) (leg.get(x) || leg.set(x, []).get(x)).push(y);
    for (const l of leg.values()) { l.sort((p, q) => q.w - p.w); l.slice(0, 3).forEach(e => { e.vaz = true; }); }
    kotSzamol();
    if (sel && !byId.has(sel)) sel = null;
    alpha = elso ? 1 : Math.max(alpha, .05); vanUj = nodes.some(n => n.uj > 0); indit();   // frissítéskor nincs „felrázás” – csak az új / áthelyezett emlékek mozognak
    celok();
    return temak.map(t => ({ nev: t.nev, n: t.n, szin: `rgb(${t.rgb.join(',')})`, egyeb: t.egyeb }));
  }
  /* megjelenítési módok: szigetek (témánként) · szabad (csak a kötések) · kör · idővonal · népszerűség
     a kötött módokban minden emlék egy célpontot kap, oda húzódik */
  let mod = 'szigetek', ido = null, savok = [];
  const kotott = () => mod === 'kor' || mod === 'idovonal' || mod === 'nepszeruseg';
  const netto = n => n.fel - n.le;
  function celok() {
    const N = nodes.length; if (!N) return;
    const sorrend = [...nodes].sort((a, b) => temak.indexOf(a.t) - temak.indexOf(b.t) || (a.m.atMs || 0) - (b.m.atMs || 0));
    if (mod === 'kor') {
      const R = Math.max(140, N * 7.5);
      sorrend.forEach((n, i) => { const a = i / N * 2 * Math.PI - Math.PI / 2; n.tx = Math.cos(a) * R; n.ty = Math.sin(a) * R; n.ang = a; });
      for (const t of temak) { const l = sorrend.filter(n => n.t === t); if (!l.length) continue; const a = (l[0].ang + l[l.length - 1].ang) / 2; t.lx = Math.cos(a) * (R + 34); t.ly = Math.sin(a) * (R + 34); }
    } else if (mod === 'idovonal') {
      const ts = nodes.map(n => n.m.atMs || 0), t0 = Math.min(...ts), t1 = Math.max(...ts), Wd = Math.max(420, N * 22);
      const lt = temak.filter(t => nodes.some(n => n.t === t)); savok = lt.map((t, i) => ({ t, y: (i - (lt.length - 1) / 2) * 56 }));
      ido = { t0, t1, Wd };
      for (const n of nodes) { const s = savok.find(x => x.t === n.t); n.tx = t1 > t0 ? ((n.m.atMs || 0) - t0) / (t1 - t0) * Wd - Wd / 2 : 0; n.ty = s ? s.y : 0; }
    } else if (mod === 'nepszeruseg') {
      const rang = [...nodes].sort((a, b) => netto(b) - netto(a) || (b.m.uses || 0) - (a.m.uses || 0)), R = Math.max(150, Math.sqrt(N) * 42);
      rang.forEach((n, i) => { n.rr = 20 + Math.sqrt(i / Math.max(1, N - 1)) * R; });
      sorrend.forEach((n, i) => { const a = i / N * 2 * Math.PI - Math.PI / 2; n.tx = Math.cos(a) * n.rr; n.ty = Math.sin(a) * n.rr; });
      ido = { R };
    }
  }
  function modValt(m) { mod = m; alpha = 1; kezi = false; celok(); indit(); }
  /* kötések megjelenítése (a kiválasztott emlék és a villanó kötések mindig látszanak):
     vaz = emlékenként a 3 legerősebb · eros = 0,5 feletti · mind = 0,25 feletti · nincs */
  let kotMod = 'vaz', kotHalv = 1;
  const kezi_ = e => e.a.m.kez?.[e.b.id] > 0;   // moderátor által szőtt kötés: borostyán, szaggatott
  const kotLatszik = e => kotMod === 'nincs' ? false : kezi_(e) ? true : kotMod === 'vaz' ? e.vaz && e.w >= .15 : kotMod === 'eros' ? e.w >= .5 : e.w >= .25;
  function kotSzamol() { let n = 0; for (const e of edges) if (kotLatszik(e)) n++; kotHalv = Math.min(1, Math.sqrt(350 / Math.max(1, n))); }   // sok vonalnál halványabbak, hogy ne legyen „köd”
  function kotValt(m) { kotMod = m; kotSzamol(); }
  /* erőtér egy lépése */
  function lep() {
    const n = nodes.length; if (!n) return;
    const k = 38 + 120 / Math.sqrt(n);
    for (let i = 0; i < n; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < n; j++) {
        const b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 > 90000) continue; if (d2 < 1) { dx = Math.random() - .5; dy = Math.random() - .5; d2 = 1; }
        const al = a.uj > 0 || b.uj > 0 ? Math.max(alpha, .35) : alpha;
        const f = k * k / d2 * al * (kotott() ? .08 : .6); a.vx += dx * f / 10; a.vy += dy * f / 10; b.vx -= dx * f / 10; b.vy -= dy * f / 10;
        // ütközés: két emlék nem fedheti egymást
        const min = a.r + b.r + (kotott() ? 2 : 7), d = Math.sqrt(d2);
        if (d < min) { const p = (min - d) / d * .5; a.x += dx * p; a.y += dy * p; b.x -= dx * p; b.y -= dy * p; }
      }
      if (kotott()) { a.vx -= (a.x - (a.tx || 0)) * .12; a.vy -= (a.y - (a.ty || 0)) * .12; continue; }   // kötött mód: a célpontjához
      if (mod === 'szabad') { a.vx -= a.x * .012 * alpha; a.vy -= a.y * .012 * alpha; continue; }
      // húzás a téma szigetéhez (horgony) – így a témák jól elkülönülnek; az Egyéb lazábban, középen
      const ax = a.t?.ax || 0, ay = a.t?.ay || 0, hz = a.t && !a.t.egyeb ? .03 : .02;
      const ah = a.uj > 0 ? .6 : Math.max(alpha, .25);
      a.vx -= (a.x - ax) * hz * ah; a.vy -= (a.y - ay) * hz * ah;
      // a szigetén kívülre került emléket erősebben visszahúzza (a szigetek nem folynak egymásba)
      const ki = Math.hypot(a.x - ax, a.y - ay) - (a.t?.ar || 60); if (ki > 0) { a.vx -= (a.x - ax) * .02 * ki / 40; a.vy -= (a.y - ay) * .02 * ki / 40; }
    }
    for (const e of edges) {
      if (kotott()) break;
      if (!e.vaz || (mod !== 'szabad' && e.a.t !== e.b.t)) continue;   // csak a váz húz; szigeteknél a témák közötti kötés nem húzza össze a szigeteket
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.hypot(dx, dy) || 1, cel = 95 - 35 * e.w;
      const f = (d - cel) / d * (mod === 'szabad' ? .03 : .04) * (.3 + e.w) * (e.a.uj > 0 || e.b.uj > 0 ? Math.max(alpha, .5) : alpha);
      e.a.vx += dx * f; e.a.vy += dy * f; e.b.vx -= dx * f; e.b.vy -= dy * f;
    }
    // frissítés utáni csendes szakasz: csak az új / áthelyezett emlékek és a közvetlen (≈110 px-es) környezetük mozdulhat
    const U = alpha <= .06 ? nodes.filter(n => n.uj > 0) : [], csend = U.length > 0;
    let ujak = 0;
    for (const a of nodes) {
      if (a === fogott) { a.vx = a.vy = 0; continue; }
      if (a.uj > 0) { a.uj--; ujak++; }
      else if (csend && !U.some(u => Math.abs(u.x - a.x) < 110 && Math.abs(u.y - a.y) < 110)) { a.vx = a.vy = 0; continue; }
      a.vx *= .82; a.vy *= .82; a.x += a.vx; a.y += a.vy;
    }
    vanUj = ujak > 0;
    alpha = Math.max(.02, alpha * .985);
  }
  const vil = n => akt.get(n.id) || 0;
  const szin = (n, a = 1) => { const c = n.t?.rgb || [95, 190, 255]; return `rgba(${c[0]},${c[1]},${c[2]},${n.ki ? a * .4 : a})`; };
  /* fókusz: a kiválasztott emlék és szomszédai, vagy a kiválasztott téma – minden más elhalványul */
  const lathato = n => { if (fokusz) return n.t?.nev === fokusz; if (!sel) return true; return n.id === sel || edges.some(e => (e.a.id === sel && e.b === n) || (e.b.id === sel && e.a === n)); };
  function rajz() {
    if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2 + cam.x, H / 2 + cam.y); ctx.scale(cam.z, cam.z);
    const vanAkt = akt.size > 0, t = performance.now();
    // kötések
    ctx.lineCap = 'round';
    const halk = !!(sel || fokusz);
    // segédvonalak: idővonal (sávok + dátumok), népszerűség (körök), kör (a kör maga)
    ctx.lineWidth = 1 / cam.z;
    if (mod === 'idovonal' && ido) {
      ctx.font = `${Math.max(10, 11 / cam.z)}px system-ui,sans-serif`; ctx.textBaseline = 'middle';
      for (const s of savok) { ctx.strokeStyle = `rgba(${s.t.rgb.join(',')},.18)`; ctx.beginPath(); ctx.moveTo(-ido.Wd / 2 - 20, s.y); ctx.lineTo(ido.Wd / 2 + 20, s.y); ctx.stroke(); }
      const ny = (savok.length ? savok[savok.length - 1].y : 0) + 40; ctx.fillStyle = 'rgba(170,190,215,.6)'; ctx.textAlign = 'center';
      for (let i = 0; i <= 4; i++) { const x = -ido.Wd / 2 + i / 4 * ido.Wd, d = new Date(ido.t0 + (ido.t1 - ido.t0) * i / 4); ctx.fillText(d.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' }), x, ny); }
      ctx.textAlign = 'start';
    }
    if (mod === 'nepszeruseg' && ido) { ctx.strokeStyle = 'rgba(140,170,210,.1)'; for (const f of [.33, .66, 1]) { ctx.beginPath(); ctx.arc(0, 0, 20 + f * ido.R, 0, 7); ctx.stroke(); } }
    // témanevek (szigetek / szabad: a csoport fölött · kör: a kör szélén · idővonal: a sáv elején); egymást takaró feliratból a kisebb téma neve marad le
    const cimek = [];
    for (const t of [...temak].sort((a, b) => b.n - a.n)) {
      if (mod === 'nepszeruseg') break;
      if (mod === 'kor' || mod === 'idovonal') {
        const s = savok.find(x => x.t === t), l = t.ids.map(id => byId.get(id)).filter(Boolean); if (!l.length) continue;
        const on = !fokusz || fokusz === t.nev, x = mod === 'kor' ? t.lx : -ido.Wd / 2 - 28, y = mod === 'kor' ? t.ly : s?.y;
        if (x == null || y == null) continue;
        ctx.font = `600 ${Math.max(11, 13 / cam.z)}px system-ui,sans-serif`; ctx.textAlign = mod === 'kor' ? 'center' : 'right'; ctx.textBaseline = 'middle';
        ctx.fillStyle = `rgba(${t.rgb.join(',')},${on ? .8 : .2})`; ctx.fillText(t.nev, x, y); ctx.textAlign = 'start';
        continue;
      }
      const l = t.ids.map(id => byId.get(id)).filter(Boolean); if (!l.length || (t.egyeb && l.length < 3)) continue;
      let cx = 0, cy = 0, my = 1e9; for (const n of l) { cx += n.x; cy += n.y; my = Math.min(my, n.y - n.r); } cx /= l.length; cy /= l.length;
      if (mod === 'szabad') my = cy;   // szabad nézetben a téma szétszóródhat: a felirat a közepére kerül
      const on = !fokusz || fokusz === t.nev;
      ctx.font = `600 ${Math.max(12, 15 / cam.z)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      { const sz = ctx.measureText(`${t.nev} · ${l.length}`).width / 2 + 6 / cam.z, mag = 18 / cam.z, y = my - 8 / cam.z, dob = { x0: cx - sz, x1: cx + sz, y0: y - mag, y1: y };
        if (fokusz !== t.nev && cimek.some(c => c.x0 < dob.x1 && dob.x0 < c.x1 && c.y0 < dob.y1 && dob.y0 < c.y1)) { ctx.textAlign = 'start'; continue; } cimek.push(dob); }
      ctx.fillStyle = `rgba(${t.rgb.join(',')},${on ? (halk && !fokusz ? .25 : .7) : .15})`; ctx.fillText(`${t.nev} · ${l.length}`, cx, my - 8 / cam.z);
      ctx.textAlign = 'start';
    }
    for (const e of edges) {
      const ae = Math.min(vil(e.a), vil(e.b)), kiv = sel && (e.a.id === sel || e.b.id === sel);
      // a gyenge kötések rejtve (csak a kiválasztott emléké látszik mind); a témák közöttiek halványabbak
      if (!kiv && !ae && !kotLatszik(e)) continue;
      if (halk && !kiv && !(fokusz && e.a.t?.nev === fokusz && e.b.t?.nev === fokusz)) { if (!ae) continue; }
      ctx.strokeStyle = ae > 0 || kiv ? `rgba(120,230,255,${.25 + .6 * e.w})` : e.a.t !== e.b.t ? `rgba(150,160,190,${(.05 + .15 * e.w) * kotHalv})` : `rgba(${(e.a.t?.rgb || [110, 170, 230]).join(',')},${((vanAkt ? .05 : .12) + .4 * e.w * (vanAkt ? .4 : 1)) * kotHalv})`;
      const kz = kezi_(e); if (kz) { ctx.strokeStyle = `rgba(255,190,90,${halk && !kiv ? .3 : .35 + .55 * e.w})`; ctx.setLineDash([7 / cam.z, 4 / cam.z]); }
      ctx.lineWidth = (.6 + 2.4 * e.w) / Math.sqrt(cam.z);
      ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y);
      if (mod === 'kor') ctx.quadraticCurveTo((e.a.x + e.b.x) * .2, (e.a.y + e.b.y) * .2, e.b.x, e.b.y);   // kör: ívek a belsejében
      else ctx.lineTo(e.b.x, e.b.y);
      ctx.stroke(); if (kz) ctx.setLineDash([]);
    }
    // impulzusok a kötéseken
    impulzus = impulzus.filter(p => t - p.t0 < p.ido);
    for (const p of impulzus) {
      const s = (t - p.t0) / p.ido, x = p.a.x + (p.b.x - p.a.x) * s, y = p.a.y + (p.b.y - p.a.y) * s;
      ctx.fillStyle = `rgba(200,250,255,${.9 * (1 - s * .5)})`; ctx.shadowColor = '#7fe6ff'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(x, y, 2.2 / Math.sqrt(cam.z), 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
    // csomópontok
    for (const n of nodes) {
      const a = vil(n), halv = (vanAkt && !a && n.id !== sel) || !lathato(n) ? .2 : 1, r = n.r * (1 + .35 * a);
      if (a > 0) { ctx.shadowColor = szin(n); ctx.shadowBlur = 8 + 22 * a; }
      // szavazat: a kedvelt emlék világosabb (a téma színe fehér felé), a leszavazott halványabb – gyűrű nélkül
      const net = (n.fel || 0) - (n.le || 0), vil2 = net > 0 ? Math.min(.55, .2 + .1 * net) : 0, halv2 = net < 0 ? Math.max(.3, .65 + .1 * net) : 1;
      if (vil2) { const c = n.t?.rgb || [95, 190, 255], k = x => Math.round(x + (255 - x) * vil2); ctx.fillStyle = `rgba(${k(c[0])},${k(c[1])},${k(c[2])},${n.ki ? halv * .4 : halv})`; }
      else ctx.fillStyle = szin(n, halv * halv2);
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      if (n.id === sel || n === hover) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / cam.z; ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (1 + .35 * a) + 4 / cam.z, 0, 7); ctx.stroke(); }
    }
    // feliratok: a kiválasztott, a rámutatott és a legjobban világító néhány
    const cimke = new Set([sel && byId.get(sel), hover, ...[...akt].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([id]) => byId.get(id)),
      ...(fokusz && !sel ? nodes.filter(n => n.t?.nev === fokusz).slice(0, 10) : [])].filter(Boolean));   // kiemelt témánál az összes emlék szövege
    ctx.font = `${12 / cam.z}px system-ui,sans-serif`; ctx.textBaseline = 'middle';
    if (o.szovegNelkul) cimke.clear();   // nyilvános nézet: az emlékek szövege sosem látszik
    for (const n of cimke) {
      const x = n.x + n.r + 6 / cam.z, hely = (W - (W / 2 + cam.x + x * cam.z) - 8) / cam.z;   // ami a vászon jobb széléig kifér
      let s = n.m.text.length > 42 ? n.m.text.slice(0, 40) + '…' : n.m.text;
      while (s.length > 8 && ctx.measureText(s).width > hely) s = s.slice(0, -2).trimEnd() + '…';
      const w = ctx.measureText(s).width;
      ctx.fillStyle = 'rgba(8,13,24,.82)'; ctx.fillRect(x - 3 / cam.z, n.y - 9 / cam.z, w + 6 / cam.z, 18 / cam.z);
      ctx.fillStyle = '#e8f2ff'; ctx.fillText(s, x, n.y);
    }
    ctx.restore();
  }
  /* impulzus: egy emlékből a szomszédai felé (keresésnél a felgyúltakból, egyébként néha véletlenszerűen – „él” a háló) */
  function tuzel(n, max = 3) {
    for (const e of edges.filter(e => e.a === n || e.b === n).sort((x, y) => y.w - x.w).slice(0, max))
      impulzus.push({ a: n, b: e.a === n ? e.b : e.a, t0: performance.now() + Math.random() * 200, ido: 500 + 500 * (1 - e.w) });
  }
  function loop() {
    raf = 0; if (!fut) return;
    if (alpha > .021 || fogott || vanUj) lep();
    const t = performance.now();
    if (t - utolsoTuz > (akt.size ? 700 : 1600) && edges.length) {
      utolsoTuz = t;
      if (akt.size) for (const [id] of [...akt].sort((x, y) => y[1] - x[1]).slice(0, 3)) tuzel(byId.get(id), 2);
      else { const e = edges[Math.floor(Math.random() * edges.length)]; tuzel(Math.random() < .5 ? e.a : e.b, 2); }
    }
    if (!kezi) illeszt();
    rajz(); raf = requestAnimationFrame(loop);
  }
  /* amíg nem mozgatták kézzel: a nézet finoman ráközelít a hálóra (keresésnél a felgyúlt emlékekre) */
  function illeszt() {
    let l = o.teljes ? nodes : akt.size ? [...akt.keys()].map(id => byId.get(id)).filter(Boolean) : fokusz ? nodes.filter(n => n.t?.nev === fokusz) : nodes;   // teljes: mindig az egész háló látszik (mini nézet)
    if (sel && byId.get(sel) && akt.size && !o.teljes) l = [...l, byId.get(sel)];
    if (!l.length || !W) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const n of l) { x0 = Math.min(x0, n.x - n.r); y0 = Math.min(y0, n.y - n.r); x1 = Math.max(x1, n.x + n.r); y1 = Math.max(y1, n.y + n.r); }
    if (mod === 'idovonal' && !akt.size && !fokusz) x0 -= 120;   // a sávok neve balra
    if (mod === 'kor' && !akt.size && !fokusz) { x0 -= 60; x1 += 60; y0 -= 40; y1 += 40; }   // a témanevek a kör szélén
    const cimkes = !o.teljes && (akt.size || fokusz), pad = o.teljes ? 6 : cimkes ? 90 : 40, z = Math.max(.04, Math.min(1.6, Math.min((W - pad * 2) / Math.max(1, x1 - x0), (H - pad * 2) / Math.max(1, y1 - y0))));
    const tx = -(x0 + x1) / 2 * z - (cimkes ? Math.min(90, W * .2) : 0), ty = -(y0 + y1) / 2 * z;   // a feliratok jobbra lógnak: kicsit balra tolva
    cam.z += (z - cam.z) * .08; cam.x += (tx - cam.x) * .08; cam.y += (ty - cam.y) * .08;
  }
  function indit() { fut = true; if (!raf) raf = requestAnimationFrame(loop); }
  function stop() { fut = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  /* kezelés: húzás = mozgatás (csomóponton a csomópontot), görgő / két ujj = nagyítás, koppintás = kiválasztás */
  const vilag = (cx, cy) => { const r = cv.getBoundingClientRect(); return { x: (cx - r.left - W / 2 - cam.x) / cam.z, y: (cy - r.top - H / 2 - cam.y) / cam.z }; };
  const talal = (cx, cy) => { const p = vilag(cx, cy); let best = null, bd = 1e9; for (const n of nodes) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < n.r + 10 / cam.z && d < bd) { bd = d; best = n; } } return best; };
  const ujjak = new Map(); let fogott = null, mozdult = false, kezd = null, csip = null;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); ujjak.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ujjak.size === 2) { const [a, b] = [...ujjak.values()]; csip = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; fogott = null; return; }
    fogott = talal(e.clientX, e.clientY); mozdult = false; kezd = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y };
    if (fogott) { alpha = Math.max(alpha, .3); indit(); }
  });
  cv.addEventListener('pointermove', e => {
    if (!ujjak.has(e.pointerId)) { const h = talal(e.clientX, e.clientY); if (h !== hover) { hover = h; cv.style.cursor = h ? 'pointer' : 'grab'; if (!fut) rajz(); } return; }
    ujjak.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (csip && ujjak.size === 2) { kezi = true; const [a, b] = [...ujjak.values()]; cam.z = Math.max(.03, Math.min(6, csip.z * Math.hypot(a.x - b.x, a.y - b.y) / csip.d)); return; }
    if (!kezd) return;
    if (Math.hypot(e.clientX - kezd.x, e.clientY - kezd.y) > 5) { mozdult = true; kezi = true; }
    if (!mozdult) return;
    if (fogott) { const p = vilag(e.clientX, e.clientY); fogott.x = p.x; fogott.y = p.y; }
    else { cam.x = kezd.cx + e.clientX - kezd.x; cam.y = kezd.cy + e.clientY - kezd.y; }
  });
  const fel = e => {
    ujjak.delete(e.pointerId);
    if (csip) { if (ujjak.size < 2) csip = null; kezd = null; return; }
    if (kezd && !mozdult) { const n = talal(e.clientX, e.clientY); valaszt(n ? n.id : null); if (n) tuzel(n, 4); }
    fogott = null; kezd = null;
  };
  cv.addEventListener('pointerup', fel); cv.addEventListener('pointercancel', fel);
  cv.addEventListener('wheel', e => {
    e.preventDefault(); kezi = true; const r = cv.getBoundingClientRect(), mx = e.clientX - r.left - W / 2, my = e.clientY - r.top - H / 2;
    const z = Math.max(.03, Math.min(6, cam.z * Math.exp(-e.deltaY * .0015))), f = z / cam.z;
    cam.x = mx - (mx - cam.x) * f; cam.y = my - (my - cam.y) * f; cam.z = z;
  }, { passive: false });

  function valaszt(id) { sel = id; o.onValaszt?.(id); if (!fut) rajz(); }
  /* aktiváció (keresés): id → 0..1; a legerősebbre rá is áll a nézet */
  function aktival(m) {
    const uj = JSON.stringify([...(m || [])].map(x => x[0]).sort()) !== JSON.stringify([...akt.keys()].sort());
    akt = m || new Map(); utolsoTuz = 0; if (uj) kezi = false;
  }
  /* téma kiemelése (a jelmagyarázatból): a nézet rá közelít, a többi elhalványul; ugyanarra újra = vissza */
  function temara(nev) { fokusz = fokusz === nev ? null : nev; sel = null; o.onValaszt?.(null); kezi = false; indit(); return fokusz; }
  /* felvillantás: a most használt / most született emlékek pár másodpercre világítanak, és impulzust küldenek a szomszédaiknak */
  let vt = 0;
  function villant(ids, ms = 6000) {
    const l = ids.filter(id => byId.has(id)); if (!l.length) return;
    const m = new Map(akt); for (const id of l) m.set(id, 1); akt = m; kezi = kezi || false;
    for (const id of l.slice(0, 12)) tuzel(byId.get(id), 4);
    indit(); clearTimeout(vt); vt = setTimeout(() => { akt = new Map(); indit(); }, ms);
  }
  return { adat, aktival, villant, valaszt, indit, stop, temara, modValt, kotValt, get kot() { return kotMod; }, get mod() { return mod; }, kozepre() { kezi = false; }, get sel() { return sel; }, get fokusz() { return fokusz; } };
}
