/* HGWS Hydra – az emlékháló rajza (Emlékek ablak → Háló).
   Erőtér-elrendezés: az emlékek taszítják egymást, a kötések rugóként húznak (az erősebb kötés rövidebb és erősebb rugó).
   Csomópont: méret = használat + like-ok, szín = szavazatok (zöld: kedvelt, piros: leszavazott, kék: semleges).
   Keresésnél a felgyúlt emlékek világítanak, a kötéseiken impulzusok futnak (ahogy a válaszadás terjedő aktivációja). */
import { pontok, kiesett } from '../../js/hydramem.js?v=202612191027';

export function halo(cv, o = {}) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, nodes = [], byId = new Map(), edges = [], akt = new Map(), sel = null, hover = null;
  let cam = { x: 0, y: 0, z: 1 }, alpha = 1, raf = 0, fut = false, impulzus = [], utolsoTuz = 0, kezi = false;
  const meret = () => {
    const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  };
  const ro = new ResizeObserver(() => { meret(); rajz(); }); ro.observe(cv);

  function adat(mems, adj) {
    const regi = byId; byId = new Map(); nodes = [];
    for (const m of mems) {
      const p = regi.get(m.id), { fel, le } = pontok(m);
      const n = p || { id: m.id, x: (Math.random() - .5) * 200, y: (Math.random() - .5) * 200, vx: 0, vy: 0 };
      n.m = m; n.fel = fel; n.le = le; n.ki = kiesett(m);
      n.r = 4 + Math.min(10, Math.sqrt((m.uses || 0) + fel * 2) * 1.6);
      byId.set(m.id, n); nodes.push(n);
    }
    edges = [];
    for (const [a, l] of adj) for (const [b, w] of l) if (a < b && byId.has(a) && byId.has(b)) edges.push({ a: byId.get(a), b: byId.get(b), w });
    if (sel && !byId.has(sel)) sel = null;
    alpha = Math.max(alpha, regi.size ? .4 : 1); indit();
  }
  /* erőtér egy lépése */
  function lep() {
    const n = nodes.length; if (!n) return;
    const k = 38 + 120 / Math.sqrt(n);
    for (let i = 0; i < n; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < n; j++) {
        const b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 > 90000) continue; if (d2 < 1) { dx = Math.random() - .5; dy = Math.random() - .5; d2 = 1; }
        const f = k * k / d2 * alpha * .6; a.vx += dx * f / 10; a.vy += dy * f / 10; b.vx -= dx * f / 10; b.vy -= dy * f / 10;
      }
      a.vx -= a.x * .012 * alpha; a.vy -= a.y * .012 * alpha;   // gyenge húzás középre (a magányos emlékek se szálljanak el)
    }
    for (const e of edges) {
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.hypot(dx, dy) || 1, cel = 110 - 70 * e.w;
      const f = (d - cel) / d * .05 * (.3 + e.w) * alpha;
      e.a.vx += dx * f; e.a.vy += dy * f; e.b.vx -= dx * f; e.b.vy -= dy * f;
    }
    for (const a of nodes) { if (a === fogott) { a.vx = a.vy = 0; continue; } a.vx *= .82; a.vy *= .82; a.x += a.vx; a.y += a.vy; }
    alpha = Math.max(.02, alpha * .985);
  }
  const vil = n => akt.get(n.id) || 0;
  const szin = (n, a = 1) => n.ki ? `rgba(150,110,110,${a * .55})` : n.fel > n.le ? `rgba(80,230,160,${a})` : n.le > n.fel ? `rgba(255,110,95,${a})` : `rgba(95,190,255,${a})`;
  function rajz() {
    if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2 + cam.x, H / 2 + cam.y); ctx.scale(cam.z, cam.z);
    const vanAkt = akt.size > 0, t = performance.now();
    // kötések
    ctx.lineCap = 'round';
    for (const e of edges) {
      const ae = Math.min(vil(e.a), vil(e.b)), kiv = sel && (e.a.id === sel || e.b.id === sel);
      ctx.strokeStyle = ae > 0 || kiv ? `rgba(120,230,255,${.25 + .6 * e.w})` : `rgba(110,170,230,${(vanAkt ? .04 : .08) + .35 * e.w * (vanAkt ? .4 : 1)})`;
      ctx.lineWidth = (.6 + 2.4 * e.w) / Math.sqrt(cam.z);
      ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); ctx.stroke();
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
      const a = vil(n), halv = vanAkt && !a && n.id !== sel ? .35 : 1;
      if (a > 0) { ctx.shadowColor = szin(n); ctx.shadowBlur = 8 + 22 * a; }
      ctx.fillStyle = szin(n, halv); ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (1 + .35 * a), 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      if (n.id === sel || n === hover) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / cam.z; ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (1 + .35 * a) + 4 / cam.z, 0, 7); ctx.stroke(); }
    }
    // feliratok: a kiválasztott, a rámutatott és a legjobban világító néhány
    const cimke = new Set([sel && byId.get(sel), hover, ...[...akt].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([id]) => byId.get(id))].filter(Boolean));
    ctx.font = `${12 / cam.z}px system-ui,sans-serif`; ctx.textBaseline = 'middle';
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
    if (alpha > .021 || fogott) lep();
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
    let l = akt.size ? [...akt.keys()].map(id => byId.get(id)).filter(Boolean) : nodes;
    if (sel && byId.get(sel) && akt.size) l = [...l, byId.get(sel)];
    if (!l.length || !W) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const n of l) { x0 = Math.min(x0, n.x - n.r); y0 = Math.min(y0, n.y - n.r); x1 = Math.max(x1, n.x + n.r); y1 = Math.max(y1, n.y + n.r); }
    const pad = akt.size ? 90 : 40, z = Math.max(.3, Math.min(1.6, Math.min((W - pad * 2) / Math.max(1, x1 - x0), (H - pad * 2) / Math.max(1, y1 - y0))));
    const tx = -(x0 + x1) / 2 * z - (akt.size ? 60 : 0), ty = -(y0 + y1) / 2 * z;   // a feliratok jobbra lógnak: kicsit balra tolva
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
    if (csip && ujjak.size === 2) { kezi = true; const [a, b] = [...ujjak.values()]; cam.z = Math.max(.25, Math.min(4, csip.z * Math.hypot(a.x - b.x, a.y - b.y) / csip.d)); return; }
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
    const z = Math.max(.25, Math.min(4, cam.z * Math.exp(-e.deltaY * .0015))), f = z / cam.z;
    cam.x = mx - (mx - cam.x) * f; cam.y = my - (my - cam.y) * f; cam.z = z;
  }, { passive: false });

  function valaszt(id) { sel = id; o.onValaszt?.(id); if (!fut) rajz(); }
  /* aktiváció (keresés): id → 0..1; a legerősebbre rá is áll a nézet */
  function aktival(m) {
    const uj = JSON.stringify([...(m || [])].map(x => x[0]).sort()) !== JSON.stringify([...akt.keys()].sort());
    akt = m || new Map(); utolsoTuz = 0; if (uj) kezi = false;
  }
  return { adat, aktival, valaszt, indit, stop, kozepre() { kezi = false; }, get sel() { return sel; } };
}
