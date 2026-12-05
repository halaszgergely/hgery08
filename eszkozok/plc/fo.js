// HGWS PLC-szimulátor – létradiagram-szerkesztő, ciklikus futtatás, szimulált folyamatok
import { $, $$, esc, toast, tar, letolt } from '../kozos.js?v=202612051556';

/* ================= elemek ================= */
const COLS = 9, CW = 84, RH = 72, X0 = 16, Y0 = 6;
const ELEM = {
  wire: { n: 'Vezeték', k: 'w' }, no: { n: 'Záró érintkező', k: 'c' }, nc: { n: 'Nyitó érintkező', k: 'c' }, p: { n: 'Felfutó él', k: 'c' }, n: { n: 'Lefutó él', k: 'c' }, not: { n: 'Negálás', k: 'w' },
  coil: { n: 'Tekercs', k: 'o' }, ncoil: { n: 'Negált tekercs', k: 'o' }, set: { n: 'Beállítás (S)', k: 'o' }, reset: { n: 'Törlés (R)', k: 'o' },
  ton: { n: 'Bekapcsolás-késleltetés (TON)', k: 't' }, tof: { n: 'Kikapcsolás-késleltetés (TOF)', k: 't' }, tp: { n: 'Impulzus (TP)', k: 't' },
  ctu: { n: 'Felfelé számláló (CTU)', k: 'z' }, ctd: { n: 'Lefelé számláló (CTD)', k: 'z' }, res: { n: 'Időzítő/számláló törlése', k: 'r' }, cmp: { n: 'Összehasonlítás', k: 'm' }
};
const ALAPCIM = { c: 'I0.0', o: 'Q0.0', t: 'T0', z: 'C0', r: 'C0', m: 'C0' };
const PALETTA = ['kij', 'torol', '|', 'wire', 'ag', '|', 'no', 'nc', 'p', 'n', 'not', '|', 'coil', 'ncoil', 'set', 'reset', '|', 'ton', 'tof', 'tp', 'ctu', 'ctd', 'res', 'cmp'];
const OPS = ['>', '>=', '=', '<=', '<', '<>'];
const jo = a => /^[IQM]\d\.[0-7]$/.test(a) || /^[TC]\d{1,2}$/.test(a);

/* ================= program ================= */
const ures = () => ({ m: '', s: 1, c: {}, v: {} });
let prog = { f: [ures()], sym: {}, tip: {}, jel: 'motor' };
// mini-leíró a példákhoz: sorok tokenekkel ('no:I0.0', 'ton:T0:5000', 'ctu:C0:9', 'cmp:C0:>=:3', '-' vezeték, '' üres), az utolsó kimenet a jobb szélre kerül
function fok(m, sorok, ag = []) {
  const f = { m, s: sorok.length, c: {}, v: {} };
  sorok.forEach((sor, r) => {
    const kim = sor.length && /^(coil|ncoil|set|reset|ton|tof|tp|ctu|ctd|res)\b/.test(sor[sor.length - 1]) ? sor.length - 1 : -1;
    sor.forEach((tk, c) => { if (!tk) return; const cc = c === kim ? COLS - 1 : c; f.c[`${r},${cc}`] = elemTok(tk); });
    if (kim >= 0) for (let c = kim; c < COLS - 1; c++) f.c[`${r},${c}`] ||= { t: 'wire' };
  });
  ag.forEach(k => f.v[k] = 1); return f;
}
function elemTok(tk) { if (tk === '-') return { t: 'wire' }; const [t, a, x, y] = tk.split(':'); const e = { t, a };
  if (ELEM[t].k === 't') e.pt = +x || 1000; if (ELEM[t].k === 'z') e.pv = +x || 5; if (t === 'cmp') { e.op = x; e.k = +y; } return e; }

/* ================= folyamatok ================= */
const J = {
  motor: { n: 'Motor', be: { 'I0.0': ['Start', 'gomb'], 'I0.1': ['Stop', 'gomb'], 'I0.2': ['Motorvédő hiba', 'kapcs'] }, ki: { 'Q0.0': 'Motor', 'Q0.1': 'Üzemjelző', 'Q0.2': 'Hibajelző' },
    pelda: () => [fok('Öntartás: Start indít, Stop vagy motorvédő hiba leállít', [['no:I0.0', 'nc:I0.1', 'nc:I0.2', 'coil:Q0.0'], ['no:Q0.0']], ['0,0']), fok('Üzemjelző lámpa', [['no:Q0.0', 'coil:Q0.1']]),
      fok('Hibajelző villog (T0/T1 oszcillátor)', [['nc:T1', 'ton:T0:400']]), fok('', [['no:T0', 'ton:T1:400']]), fok('', [['no:I0.2', 'nc:T0', 'coil:Q0.2']])] },
  tartaly: { n: 'Szivattyús tartály', be: { 'I0.0': ['Start', 'gomb'], 'I0.1': ['Stop', 'gomb'], 'I0.2': ['Alsó szint', 'szenzor'], 'I0.3': ['Felső szint', 'szenzor'], 'I0.4': ['Vízvétel', 'kapcs'] }, ki: { 'Q0.0': 'Szivattyú', 'Q0.1': 'Automata üzem' },
    pelda: () => [fok('Automata üzem öntartással', [['no:I0.0', 'nc:I0.1', 'coil:M0.0'], ['no:M0.0']], ['0,0']), fok('Alsó szint alatt a szivattyú indul', [['no:M0.0', 'nc:I0.2', 'set:Q0.0']]),
      fok('Felső szintnél vagy üzem végén leáll', [['no:I0.3', 'reset:Q0.0'], ['nc:M0.0']], ['0,0']), fok('Üzemjelző', [['no:M0.0', 'coil:Q0.1']])] },
  ontozes: { n: 'Öntözőrendszer', be: { 'I0.0': ['Start', 'gomb'], 'I0.1': ['Stop', 'gomb'], 'I0.4': ['Nyomáskapcsoló', 'szenzor'], 'I0.5': ['Esőérzékelő', 'kapcs'] }, ki: { 'Q0.0': 'Szivattyú', 'Q0.1': '1. zóna', 'Q0.2': '2. zóna', 'Q0.3': '3. zóna' },
    pelda: () => [fok('Start – ha nem esik', [['no:I0.0', 'nc:I0.5', 'set:M0.0']]), fok('Stop, eső vagy a ciklus vége', [['no:I0.1', 'reset:M0.0'], ['no:I0.5'], ['no:T2']], ['0,0', '1,0']),
      fok('Zónaidők: 4 s / zóna', [['no:M0.0', 'ton:T0:4000']]), fok('', [['no:T0', 'ton:T1:4000']]), fok('', [['no:T1', 'ton:T2:4000']]),
      fok('1. zóna', [['no:M0.0', 'nc:T0', 'coil:Q0.1']]), fok('2. zóna', [['no:T0', 'nc:T1', 'coil:Q0.2']]), fok('3. zóna', [['no:T1', 'nc:T2', 'coil:Q0.3']]),
      fok('Szivattyú, ha bármelyik zóna nyitva', [['no:Q0.1', 'coil:Q0.0'], ['no:Q0.2'], ['no:Q0.3']], ['0,0', '1,0']), fok('Lefutott ciklusok', [['no:T2', 'ctu:C0:99']])] },
  lampa: { n: 'Közlekedési lámpa', be: { 'I0.0': ['Be', 'gomb'], 'I0.1': ['Ki', 'gomb'] }, ki: { 'Q0.0': 'Piros', 'Q0.1': 'Sárga', 'Q0.2': 'Zöld' },
    pelda: () => [fok('Üzem öntartással', [['no:I0.0', 'nc:I0.1', 'coil:M0.0'], ['no:M0.0']], ['0,0']),
      fok('Fázisok: zöld 5 s → sárga 2 s → piros 5 s → piros-sárga 1,5 s', [['no:M0.0', 'nc:T3', 'ton:T0:5000']]), fok('', [['no:T0', 'ton:T1:2000']]), fok('', [['no:T1', 'ton:T2:5000']]), fok('', [['no:T2', 'ton:T3:1500']]),
      fok('Villogó üzemen kívül', [['nc:T5', 'ton:T4:500']]), fok('', [['no:T4', 'ton:T5:500']]),
      fok('Zöld', [['no:M0.0', 'nc:T0', 'coil:Q0.2']]), fok('Sárga', [['no:T0', 'nc:T1', 'coil:Q0.1'], ['no:T2', '-'], ['nc:M0.0', 'no:T4']], ['0,1', '1,1']), fok('Piros', [['no:T1', 'coil:Q0.0']])] },
  nincs: { n: 'Csak I/O', be: {}, ki: {}, pelda: () => [ures()] }
};

/* ================= állapot ================= */
let S = { bit: {}, T: {}, C: {}, el: {}, fut: false };
const F = [];   // létrafokonként a csomópontok és a cellák áramállapota
let jel = {};   // a folyamat állapota
const rd = a => /^T/.test(a) ? !!S.T[a]?.q : /^C/.test(a) ? !!S.C[a]?.q : !!S.bit[a];
const wr = (a, v) => { if (/^[QM]/.test(a) || /^I/.test(a)) S.bit[a] = !!v; };
function ertek(a) { if (/^T/.test(a)) return (S.T[a]?.et || 0) / 1000; if (/^C/.test(a)) return S.C[a]?.cv || 0; return rd(a) ? 1 : 0; }
const hasonlit = (x, op, k) => op === '>' ? x > k : op === '>=' ? x >= k : op === '=' ? x === k : op === '<=' ? x <= k : op === '<' ? x < k : x !== k;

function elem(e, be, kulcs, dt) {
  const a = e.a;
  switch (e.t) {
    case 'wire': return be;
    case 'no': return be && rd(a);
    case 'nc': return be && !rd(a);
    case 'p': { const v = rd(a), ki = be && v && !S.el[kulcs]; S.el[kulcs] = v; return ki; }
    case 'n': { const v = rd(a), ki = be && !v && S.el[kulcs]; S.el[kulcs] = v; return ki; }
    case 'not': return !be;
    case 'coil': wr(a, be); return be;
    case 'ncoil': wr(a, !be); return be;
    case 'set': if (be) wr(a, true); return be;
    case 'reset': if (be) wr(a, false); return be;
    case 'ton': case 'tof': case 'tp': {
      const t = S.T[a] ||= { et: 0, q: false, elo: false, fut: false }; const pt = e.pt; t.pt = pt; t.tip = e.t;
      if (e.t === 'ton') { if (be) { t.et = Math.min(pt, t.et + dt); t.q = t.et >= pt; } else { t.et = 0; t.q = false; } }
      else if (e.t === 'tof') { if (be) { t.q = true; t.et = 0; } else if (t.q) { t.et += dt; if (t.et >= pt) { t.et = pt; t.q = false; } } }
      else { if (be && !t.elo && !t.fut) { t.fut = true; t.et = 0; } if (t.fut) { t.et += dt; if (t.et >= pt) { t.et = pt; t.fut = false; } } else if (!be) t.et = 0; t.q = t.fut; }
      t.elo = be; return t.q;
    }
    case 'ctu': case 'ctd': {
      const c = S.C[a] ||= { cv: e.t === 'ctd' ? e.pv : 0, elo: false }; c.pv = e.pv; c.tip = e.t;
      if (be && !c.elo) c.cv += e.t === 'ctu' ? 1 : -1; c.elo = be; c.cv = Math.max(-32768, Math.min(32767, c.cv)); c.q = e.t === 'ctu' ? c.cv >= c.pv : c.cv <= 0; return c.q;
    }
    case 'res': if (be) { if (/^T/.test(a)) S.T[a] = { et: 0, q: false, elo: false, fut: false, pt: S.T[a]?.pt, tip: S.T[a]?.tip }; else if (S.C[a]) { S.C[a].cv = S.C[a].tip === 'ctd' ? S.C[a].pv : 0; S.C[a].q = S.C[a].tip === 'ctd' ? false : S.C[a].cv >= S.C[a].pv; } } return be;
    case 'cmp': return be && hasonlit(ertek(a), e.op, e.k);
  }
  return false;
}
function ciklus(dt) {
  folyamatBe(dt);
  prog.f.forEach((f, i) => {
    const R = f.s, P = Array.from({ length: R }, () => Array(COLS + 1).fill(false));
    for (let r = 0; r < R; r++) P[r][0] = true;
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < R; r++) { const e = f.c[`${r},${c}`]; P[r][c + 1] = e ? elem(e, P[r][c], `${i}:${r},${c}`, dt) : false; }
      for (let r = 0; r < R;) { let r2 = r; while (r2 < R - 1 && f.v[`${r2},${c}`]) r2++; if (r2 > r) { let v = false; for (let k = r; k <= r2; k++) v ||= P[k][c + 1]; for (let k = r; k <= r2; k++) P[k][c + 1] = v; } r = r2 + 1; }
    }
    F[i] = P;
  });
}

/* ================= futtatás ================= */
const SCAN = 20; let utolso = 0, ido = 0, szamlalo = 0, rajzIdo = 0;
function hurok(t) {
  if (!S.fut) return;
  const d = Math.min(200, t - (utolso || t)); utolso = t; ido += d;
  while (ido >= SCAN) { ciklus(SCAN); ido -= SCAN; szamlalo++; }
  if (t - rajzIdo > 50) { rajzIdo = t; frissit(); }
  requestAnimationFrame(hurok);
}
function indit(be) {
  S.fut = be; $('#futBtn').textContent = be ? '■ STOP' : '▶ RUN'; $('#futBtn').classList.toggle('stop', be);
  $('#allapot').classList.toggle('on', be); $('#allapot').lastChild.textContent = be ? 'RUN' : 'STOP';
  if (be) { utolso = 0; ido = 0; requestAnimationFrame(hurok); } else { frissit(); }
}
$('#futBtn').onclick = () => indit(!S.fut);
$('#lepes').onclick = () => { if (S.fut) indit(false); ciklus(SCAN); szamlalo++; frissit(); };
function nullaz() { S.bit = {}; S.T = {}; S.C = {}; S.el = {}; F.length = 0; jelInit(); }

/* ================= rajzolás ================= */
const yc = r => Y0 + r * RH + 42;
function szimbolum(e, x, y, k) {
  const t = e.t, n = `data-n="${k}"`, o = `data-o="${k}"`, el = `data-e="${k}"`;
  const vonal = (x1, x2, attr) => `<line class="dr" ${attr} x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>`;
  const cim = e.a ? `<text class="cim" x="${x + CW / 2}" y="${y - 22}" text-anchor="middle">${esc(e.a)}</text>` + (prog.sym[e.a] ? `<text class="szim" x="${x + CW / 2}" y="${y + 28}" text-anchor="middle">${esc(rov(prog.sym[e.a], 14))}</text>` : '') : '';
  if (t === 'wire') return `<line class="dr" ${n} x1="${x}" y1="${y}" x2="${x + CW}" y2="${y}"/>`;
  if (ELEM[t].k === 'c') {
    const a = x + 30, b = x + 54;
    return vonal(x, a, n) + vonal(b, x + CW, o) + `<rect class="elf" ${el} x="${a}" y="${y - 13}" width="24" height="26"/><line class="el" ${el} x1="${a}" y1="${y - 13}" x2="${a}" y2="${y + 13}"/><line class="el" ${el} x1="${b}" y1="${y - 13}" x2="${b}" y2="${y + 13}"/>`
      + (t === 'nc' ? `<line class="el" ${el} x1="${a - 2}" y1="${y + 12}" x2="${b + 2}" y2="${y - 12}"/>` : t === 'p' || t === 'n' ? `<text x="${x + 42}" y="${y + 4}" text-anchor="middle">${t.toUpperCase()}</text>` : '') + cim;
  }
  if (t === 'not') return vonal(x, x + 28, n) + vonal(x + 56, x + CW, o) + `<rect class="box" ${el} x="${x + 28}" y="${y - 10}" width="28" height="20" rx="4"/><text x="${x + 42}" y="${y + 4}" text-anchor="middle">NOT</text>`;
  if (ELEM[t].k === 'o') {
    const a = x + 30, b = x + 54, jel = { ncoil: '/', set: 'S', reset: 'R' }[t] || '';
    return vonal(x, a, n) + vonal(b, x + CW, o) + `<path class="el" ${el} d="M${a + 6} ${y - 13} Q${a - 4} ${y} ${a + 6} ${y + 13}"/><path class="el" ${el} d="M${b - 6} ${y - 13} Q${b + 4} ${y} ${b - 6} ${y + 13}"/>` + (jel ? `<text x="${x + 42}" y="${y + 4}" text-anchor="middle">${jel}</text>` : '') + cim;
  }
  // dobozos elemek
  const fel = t === 'cmp' ? e.op : t === 'res' ? 'RES' : t.toUpperCase(), al = t === 'cmp' ? fmtSzam(e.k) + (/^T/.test(e.a || '') ? ' s' : '') : '';
  return vonal(x, x + 10, n) + vonal(x + 74, x + CW, o) + `<rect class="box" ${el} x="${x + 10}" y="${y - 18}" width="64" height="36" rx="5"/><text x="${x + 42}" y="${y - 4}" text-anchor="middle">${esc(fel)}${al ? ' ' + esc(al) : ''}</text>`
    + `<text class="ert" data-v="${esc(e.a || '')}" data-t="${t}" data-pt="${e.pt || 0}" data-pv="${e.pv ?? 0}" x="${x + 42}" y="${y + 11}" text-anchor="middle"></text>` + cim;
}
const rov = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const fmtSzam = x => String(x).replace('.', ',');
const KIJ = { i: -1, r: 0, c: 0 };
function rajzol() {
  $('#letra').innerHTML = prog.f.map((f, i) => {
    const W = X0 + COLS * CW + 16, H = Y0 * 2 + f.s * RH + 8;
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" data-i="${i}"><line class="rail" x1="${X0}" y1="${Y0}" x2="${X0}" y2="${H - Y0}"/><line class="rail" style="opacity:.35" x1="${X0 + COLS * CW}" y1="${Y0}" x2="${X0 + COLS * CW}" y2="${H - Y0}"/>`;
    for (const [k, e] of Object.entries(f.c)) { const [r, c] = k.split(',').map(Number); if (r < f.s) s += szimbolum(e, X0 + c * CW, yc(r), k); }
    for (const k of Object.keys(f.v)) { const [r, c] = k.split(',').map(Number); if (r < f.s - 1) s += `<line class="dr" data-n="${r},${c + 1}" x1="${X0 + (c + 1) * CW}" y1="${yc(r)}" x2="${X0 + (c + 1) * CW}" y2="${yc(r + 1)}"/><circle cx="${X0 + (c + 1) * CW}" cy="${yc(r)}" r="2.5" fill="#cfd6e4"/><circle cx="${X0 + (c + 1) * CW}" cy="${yc(r + 1)}" r="2.5" fill="#cfd6e4"/>`; }
    for (let r = 0; r < f.s; r++) for (let c = 0; c < COLS; c++) s += `<rect class="cella${KIJ.i === i && KIJ.r === r && KIJ.c === c ? ' kij' : ''}" data-r="${r}" data-c="${c}" x="${X0 + c * CW + 1}" y="${Y0 + r * RH + 4}" width="${CW - 2}" height="${RH - 2}" rx="6"/>`;
    return `<div class="fok${KIJ.i === i ? ' kij' : ''}" data-i="${i}"><div class="fok-fej"><b>${i + 1}.</b><input type="text" data-m value="${esc(f.m)}" placeholder="Megjegyzés" aria-label="Megjegyzés">
      <button data-a="fel" title="Fel">↑</button><button data-a="le" title="Le">↓</button><button data-a="sor+" title="Új sor">+ sor</button><button data-a="sor-" title="Utolsó sor törlése"${f.s < 2 ? ' disabled' : ''}>− sor</button><button data-a="dup" title="Másolat">⧉</button><button data-a="del" title="Létrafok törlése">✕</button></div>
      <div class="fok-svg">${s}</svg></div></div>`;
  }).join('') + `<button class="ujfok" id="ujfok">+ Új létrafok</button>`;
  $('#ujfok').onclick = () => { prog.f.push(ures()); mentes(); rajzol(); };
  CACHE = $$('#letra svg').map(svg => ({ n: $$('[data-n]', svg), o: $$('[data-o]', svg), e: $$('[data-e]', svg), v: $$('[data-v]', svg), rail: $$('.rail', svg)[0] }));
  frissit(); figyeloRajz();
}
let CACHE = [];
function frissit() {
  prog.f.forEach((f, i) => {
    const P = F[i], C = CACHE[i]; if (!C) return;
    const np = k => { if (!P || !S.fut && !szamlalo) return false; const [r, c] = k.split(',').map(Number); return !!P[r]?.[c]; };
    C.rail.classList.toggle('on', S.fut);
    C.n.forEach(x => x.classList.toggle('on', np(x.dataset.n)));
    C.o.forEach(x => { const [r, c] = x.dataset.o.split(',').map(Number); x.classList.toggle('on', np(`${r},${c + 1}`)); });
    C.e.forEach(x => { const [r, c] = x.dataset.e.split(',').map(Number), e = f.c[`${r},${c}`]; let on = false;
      if (e && (S.fut || szamlalo)) { const k = ELEM[e.t].k; on = k === 'c' ? (e.t === 'nc' ? !rd(e.a) : e.t === 'no' ? rd(e.a) : np(`${r},${c + 1}`)) : k === 'o' ? (e.t === 'ncoil' ? !rd(e.a) : e.t === 'coil' ? rd(e.a) : np(`${r},${c}`)) : np(`${r},${c + 1}`); }
      x.classList.toggle('on', on); });
    C.v.forEach(x => { const a = x.dataset.v, t = x.dataset.t;
      x.textContent = /^t(on|of|p)$/.test(t) ? `${fmtSzam(+(((S.T[a]?.et) || 0) / 1000).toFixed(1))} / ${fmtSzam(+x.dataset.pt / 1000)} s` : /^ct/.test(t) ? `${S.C[a]?.cv ?? (t === 'ctd' ? x.dataset.pv : 0)} / ${x.dataset.pv}` : t === 'cmp' ? `${a} = ${fmtSzam(+ertek(a).toFixed(2))}` : ''; });
  });
  ioFrissit(); folyamatRajz(); figyeloFrissit();
  $('#ciklus').textContent = szamlalo ? `${szamlalo.toLocaleString('hu-HU')} ciklus · ${SCAN} ms` : '';
}

/* ================= paletta, szerkesztés ================= */
let eszkoz = 'kij';
function ikon(t) {
  if (t === 'kij') return '<svg viewBox="0 0 34 20"><path d="M12 3 L12 17 L16 13 L19 18 L21 17 L18 12 L23 12 Z" fill="currentColor"/></svg>';
  if (t === 'torol') return '<svg viewBox="0 0 34 20"><path d="M11 4 L23 16 M23 4 L11 16" stroke="currentColor" stroke-width="2.2"/></svg>';
  if (t === 'ag') return '<svg viewBox="0 0 34 20"><path d="M2 5 H17 V16 H32 M17 5 H32" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
  const g = szimbolum({ t, a: '', op: '>=', k: '' }, 0, 34, '').replace(/class="(dr|el|elf|box|ert)"/g, (m, c) => c === 'elf' ? 'fill="none"' : c === 'box' ? 'fill="none" stroke="currentColor" stroke-width="2.4"' : c === 'ert' ? 'display="none"' : 'stroke="currentColor" stroke-width="2.4" fill="none"')
    .replace(/<text /g, '<text fill="currentColor" style="font:700 15px system-ui" ');
  return `<svg viewBox="0 10 ${CW} 48">${g}</svg>`;
}
$('#paletta').innerHTML = PALETTA.map(t => t === '|' ? '<span class="sep"></span>' : `<button data-t="${t}" class="${t === eszkoz ? 'on' : ''}" title="${t === 'kij' ? 'Kijelölés' : t === 'torol' ? 'Törlés' : t === 'ag' ? 'Párhuzamos ág (lefelé)' : ELEM[t].n}">${ikon(t)}${{ kij: '', torol: '', ag: '', wire: '', no: '', nc: '', coil: '', not: '' }[t] ?? ''}</button>`).join('');
$('#paletta').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; eszkoz = b.dataset.t; $$('#paletta button').forEach(x => x.classList.toggle('on', x === b)); };
const utolsoCim = tar.get('hgws_plc_cimek', {}) || {};
$('#letra').addEventListener('click', e => {
  const cel = e.target.closest('.cella'), fokEl = e.target.closest('.fok'); if (!fokEl) return;
  const i = +fokEl.dataset.i, f = prog.f[i];
  const a = e.target.closest('[data-a]')?.dataset.a;
  if (a) return fokMuvelet(i, a, e.target.closest('[data-a]'));
  if (!cel) return;
  const r = +cel.dataset.r, c = +cel.dataset.c, k = `${r},${c}`;
  if (eszkoz === 'kij') { kijelol(i, r, c); return; }
  if (eszkoz === 'torol') { if (f.c[k]) delete f.c[k]; else if (f.v[k]) delete f.v[k]; mentes(); kijelol(-1); return; }
  if (eszkoz === 'ag') { if (r === f.s - 1) f.s++; if (f.v[k]) delete f.v[k]; else f.v[k] = 1; mentes(); rajzol(); return; }
  const kat = ELEM[eszkoz].k, uj = { t: eszkoz };
  if (kat !== 'w') { const regi = f.c[k]; uj.a = regi?.a && ELEM[regi.t].k === kat ? regi.a : utolsoCim[kat] || ALAPCIM[kat]; }
  if (kat === 't') uj.pt = f.c[k]?.pt || 1000; if (kat === 'z') uj.pv = f.c[k]?.pv || 5; if (eszkoz === 'cmp') { uj.op = '>='; uj.k = 3; }
  f.c[k] = uj; mentes(); kijelol(i, r, c);
});
$('#letra').addEventListener('input', e => { if (!e.target.matches('[data-m]')) return; prog.f[+e.target.closest('.fok').dataset.i].m = e.target.value; mentes(); });
let torolIgeny = -1;
function fokMuvelet(i, a, gomb) {
  const f = prog.f[i];
  if (a === 'fel' && i > 0) [prog.f[i - 1], prog.f[i]] = [prog.f[i], prog.f[i - 1]];
  else if (a === 'le' && i < prog.f.length - 1) [prog.f[i + 1], prog.f[i]] = [prog.f[i], prog.f[i + 1]];
  else if (a === 'sor+') f.s++;
  else if (a === 'sor-' && f.s > 1) { f.s--; for (const k of Object.keys(f.c)) if (+k.split(',')[0] >= f.s) delete f.c[k]; for (const k of Object.keys(f.v)) if (+k.split(',')[0] >= f.s - 1) delete f.v[k]; }
  else if (a === 'dup') prog.f.splice(i + 1, 0, JSON.parse(JSON.stringify(f)));
  else if (a === 'del') {
    if (torolIgeny !== i) { torolIgeny = i; gomb.textContent = 'Biztos?'; gomb.style.color = 'var(--red)'; setTimeout(() => { if (torolIgeny === i) { torolIgeny = -1; rajzol(); } }, 2500); return; }
    torolIgeny = -1; prog.f.splice(i, 1); if (!prog.f.length) prog.f.push(ures()); F.length = 0; KIJ.i = -1; tulajd();
  } else return;
  F.length = 0; mentes(); rajzol();
}
function kijelol(i, r, c) { KIJ.i = i; KIJ.r = r; KIJ.c = c; rajzol(); tulajd(); }
function tulajd() {
  const T = $('#tulajd'), f = prog.f[KIJ.i], e = f?.c[`${KIJ.r},${KIJ.c}`];
  if (!e || e.t === 'wire') { T.hidden = true; return; }
  T.hidden = false; const kat = ELEM[e.t].k;
  T.innerHTML = `<span class="tip">${esc(ELEM[e.t].n)}</span>` + (e.a != null ? `<label class="f">Cím<input type="text" id="tCim" value="${esc(e.a)}" list="cimLista" maxlength="5" autocomplete="off" spellcheck="false" style="width:100px;text-transform:uppercase"></label>
    <label class="f">Szimbólum<input type="text" id="tSym" value="${esc(prog.sym[e.a] || '')}" maxlength="30" style="width:170px"></label>` : '')
    + (kat === 't' ? `<label class="f">Idő (s)<input type="number" id="tPt" value="${e.pt / 1000}" min="0.02" step="0.1" style="width:100px"></label>` : '')
    + (kat === 'z' ? `<label class="f">Előbeállítás (PV)<input type="number" id="tPv" value="${e.pv}" min="0" max="32767" step="1" style="width:110px"></label>` : '')
    + (e.t === 'cmp' ? `<label class="f">Művelet<select id="tOp" style="width:80px">${OPS.map(o => `<option${o === e.op ? ' selected' : ''}>${o}</option>`).join('')}</select></label><label class="f">Érték${/^T/.test(e.a) ? ' (s)' : ''}<input type="number" id="tK" value="${e.k}" step="any" style="width:100px"></label>` : '')
    + `<button class="ghost kicsi" id="tTorol" style="margin-left:auto">Elem törlése</button>`
    + `<datalist id="cimLista">${[...Array(8)].flatMap((_, i) => [`I0.${i}`, `Q0.${i}`, `M0.${i}`]).concat([...Array(16)].flatMap((_, i) => [`T${i}`, `C${i}`])).map(x => `<option value="${x}">${esc(prog.sym[x] || '')}</option>`).join('')}</datalist>`;
  const ujra = () => { mentes(); rajzol(); };
  $('#tCim')?.addEventListener('change', ev => { const v = ev.target.value.trim().toUpperCase().replace(',', '.'); if (!jo(v)) { ev.target.style.borderColor = 'var(--red)'; toast('Érvénytelen cím (pl. I0.0, Q0.3, M1.2, T0, C5)'); return; }
    ev.target.style.borderColor = ''; e.a = v; utolsoCim[kat] = v; tar.set('hgws_plc_cimek', utolsoCim); $('#tSym').value = prog.sym[v] || ''; ujra(); ioRajz(); });
  $('#tSym')?.addEventListener('input', ev => { const v = ev.target.value.trim(); if (v) prog.sym[e.a] = v; else delete prog.sym[e.a]; mentes(); clearTimeout(symT); symT = setTimeout(() => { rajzol(); ioRajz(); }, 400); });
  $('#tPt')?.addEventListener('change', ev => { e.pt = Math.max(20, Math.round(parseFloat(ev.target.value) * 1000) || 1000); ujra(); });
  $('#tPv')?.addEventListener('change', ev => { e.pv = Math.max(0, Math.round(+ev.target.value) || 0); ujra(); });
  $('#tOp')?.addEventListener('change', ev => { e.op = ev.target.value; ujra(); });
  $('#tK')?.addEventListener('change', ev => { e.k = parseFloat(ev.target.value) || 0; ujra(); });
  $('#tTorol').onclick = () => { delete f.c[`${KIJ.r},${KIJ.c}`]; mentes(); kijelol(-1); };
}
let symT;
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && KIJ.i >= 0) { const f = prog.f[KIJ.i]; delete f.c[`${KIJ.r},${KIJ.c}`]; mentes(); kijelol(-1); e.preventDefault(); }
  if (e.key === 'Escape') { eszkoz = 'kij'; $$('#paletta button').forEach(x => x.classList.toggle('on', x.dataset.t === 'kij')); kijelol(-1); }
  if (e.key === ' ' && !e.repeat) { e.preventDefault(); indit(!S.fut); }
});

/* ================= I/O panel ================= */
const BE = [...Array(8)].map((_, i) => `I0.${i}`), KI = [...Array(8)].map((_, i) => `Q0.${i}`);
const ioTip = a => J[prog.jel]?.be[a]?.[1] === 'szenzor' ? 'szenzor' : prog.tip[a] || J[prog.jel]?.be[a]?.[1] || 'kapcs';
const ioNev = a => prog.sym[a] || J[prog.jel]?.be[a]?.[0] || J[prog.jel]?.ki[a] || '';
function ioRajz() {
  $('#bemenetek').innerHTML = BE.map(a => { const t = ioTip(a); return `<div class="b ${t}" data-io="${a}"><i></i><span>${esc(ioNev(a) || a)}</span><small>${a}</small>${t !== 'szenzor' ? `<em data-tip title="Gomb / kapcsoló">${t === 'gomb' ? '◉' : '⇅'}</em>` : ''}</div>`; }).join('');
  $('#kimenetek').innerHTML = KI.map(a => `<div class="b ki" data-io="${a}"><i></i><span>${esc(ioNev(a) || a)}</span><small>${a}</small></div>`).join('');
  ioFrissit();
}
function ioFrissit() { $$('#bemenetek [data-io], #kimenetek [data-io]').forEach(x => x.classList.toggle('on', !!S.bit[x.dataset.io])); }
$('#bemenetek').addEventListener('click', e => { const t = e.target.closest('[data-tip]'); if (!t) return; e.stopPropagation(); const a = t.closest('[data-io]').dataset.io; prog.tip[a] = ioTip(a) === 'gomb' ? 'kapcs' : 'gomb'; S.bit[a] = false; mentes(); ioRajz(); });
$('#bemenetek').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-io]'); if (!b || e.target.closest('[data-tip]')) return; const a = b.dataset.io, t = ioTip(a); if (t === 'szenzor') return;
  if (t === 'kapcs') { S.bit[a] = !S.bit[a]; ioFrissit(); if (!S.fut) frissit(); return; }
  S.bit[a] = true; ioFrissit(); try { b.setPointerCapture(e.pointerId); } catch {}
  const fel = () => { S.bit[a] = false; ioFrissit(); b.removeEventListener('pointerup', fel); b.removeEventListener('pointercancel', fel); };
  b.addEventListener('pointerup', fel); b.addEventListener('pointercancel', fel);
});
function figyeloRajz() {
  const cimek = new Set(); prog.f.forEach(f => Object.values(f.c).forEach(e => e.a && cimek.add(e.a)));
  const sor = [...cimek].sort((x, y) => x.localeCompare(y, 'hu', { numeric: true }));
  $('#figyelo').innerHTML = sor.length ? sor.map(a => `<b>${esc(a)}</b><span>${esc(prog.sym[a] || '')}</span><span data-w="${esc(a)}"></span>`).join('') : '<span class="kis" style="grid-column:1/-1">Nincs használt cím</span>';
  figyeloFrissit();
}
function figyeloFrissit() {
  $$('#figyelo [data-w]').forEach(x => { const a = x.dataset.w;
    if (/^T/.test(a)) { const t = S.T[a]; x.textContent = t ? `${fmtSzam((t.et / 1000).toFixed(2))} s ${t.q ? 'Q' : ''}` : '–'; x.className = t?.q ? 'on' : ''; }
    else if (/^C/.test(a)) { const c = S.C[a]; x.textContent = c ? `${c.cv}/${c.pv} ${c.q ? 'Q' : ''}` : '–'; x.className = c?.q ? 'on' : ''; }
    else { x.textContent = S.bit[a] ? '1' : '0'; x.className = S.bit[a] ? 'on' : ''; } });
}

/* ================= folyamatok ================= */
$('#jelenet').innerHTML = Object.entries(J).map(([k, j]) => `<option value="${k}">${esc(j.n)}</option>`).join('');
$('#jelenet').onchange = e => { prog.jel = e.target.value; mentes(); jelInit(); ioRajz(); };
function jelInit() { jel = { szint: 12, fok: 0, ned: [30, 30, 30], ido: 0 }; folyamatAlap(); }
function folyamatBe(dt) {   // a folyamat a kimenetekből lép, és visszaírja az érzékelőket
  const s = dt / 1000, Q = a => !!S.bit[a]; jel.ido += s;
  if (prog.jel === 'tartaly') {
    jel.szint += (Q('Q0.0') ? 9 : 0) * s - (S.bit['I0.4'] ? 6 : 0.4) * s; jel.szint = Math.max(0, Math.min(100, jel.szint));
    S.bit['I0.2'] = jel.szint >= 20; S.bit['I0.3'] = jel.szint >= 85;
  } else if (prog.jel === 'ontozes') {
    const nyomas = Q('Q0.0') && (Q('Q0.1') || Q('Q0.2') || Q('Q0.3')); S.bit['I0.4'] = nyomas;
    [1, 2, 3].forEach((z, i) => { jel.ned[i] += (nyomas && Q('Q0.' + z) ? 14 : 0) * s - 0.8 * s + (S.bit['I0.5'] ? 3 * s : 0); jel.ned[i] = Math.max(0, Math.min(100, jel.ned[i])); });
  } else if (prog.jel === 'motor') { if (Q('Q0.0')) jel.fok = (jel.fok + 720 * s) % 360; }
}
function folyamatAlap() {
  const j = prog.jel, F_ = $('#folyamat'); $('#jelenet').value = j;
  if (j === 'tartaly') F_.innerHTML = `<svg viewBox="0 0 300 200"><rect x="110" y="20" width="110" height="150" rx="8" fill="#0d1526" stroke="#56627e" stroke-width="2"/><rect id="fVíz" x="112" y="168" width="106" height="0" fill="#3aa7ff" opacity=".8"/>
      <line x1="220" y1="${170 - 150 * .85}" x2="240" y2="${170 - 150 * .85}" stroke="#8d97ad" stroke-width="2"/><circle id="fFelso" cx="248" cy="${170 - 150 * .85}" r="6" fill="#2a3348"/><text x="258" y="${174 - 150 * .85}" fill="#8d97ad" font-size="10">felső</text>
      <line x1="220" y1="${170 - 150 * .2}" x2="240" y2="${170 - 150 * .2}" stroke="#8d97ad" stroke-width="2"/><circle id="fAlso" cx="248" cy="${170 - 150 * .2}" r="6" fill="#2a3348"/><text x="258" y="${174 - 150 * .2}" fill="#8d97ad" font-size="10">alsó</text>
      <circle id="fSziv" cx="55" cy="160" r="22" fill="#121a2c" stroke="#56627e" stroke-width="2"/><path id="fLap" d="M55 145 L55 175 M40 160 L70 160" stroke="#cfd6e4" stroke-width="3"/><path d="M77 160 H95 V30 H112" fill="none" stroke="#56627e" stroke-width="5"/>
      <path d="M220 160 H270 V190" fill="none" stroke="#56627e" stroke-width="5"/><rect id="fCsap" x="262" y="172" width="16" height="10" fill="#2a3348"/>
      <text id="fSzint" x="165" y="100" text-anchor="middle" fill="#fff" font-size="20" font-weight="700"></text><text x="55" y="195" text-anchor="middle" fill="#8d97ad" font-size="10">szivattyú</text></svg><div class="kis" id="fMegj"></div>`;
  else if (j === 'ontozes') F_.innerHTML = `<svg viewBox="0 0 300 190"><rect x="0" y="0" width="300" height="190" fill="#0f1d14" rx="10"/>
      <circle id="oSziv" cx="35" cy="150" r="18" fill="#121a2c" stroke="#56627e" stroke-width="2"/><text x="35" y="182" text-anchor="middle" fill="#8d97ad" font-size="9">szivattyú</text>
      <path d="M53 150 H275" stroke="#56627e" stroke-width="5" fill="none"/>
      ${[0, 1, 2].map(i => `<g transform="translate(${85 + i * 75},0)"><rect x="0" y="20" width="60" height="80" rx="6" fill="#2b1d10"/><rect id="oNed${i}" x="0" y="100" width="60" height="0" rx="6" fill="#3f8f4f" opacity=".7"/>
        <path d="M30 150 V112" stroke="#56627e" stroke-width="4"/><rect id="oSz${i}" x="22" y="118" width="16" height="12" fill="#2a3348"/><circle cx="30" cy="104" r="4" fill="#cfd6e4"/>
        <g id="oViz${i}" opacity="0">${[-40, -20, 0, 20, 40].map(d => `<line x1="30" y1="104" x2="${30 + d}" y2="${40 + Math.abs(d) * .6}" stroke="#6cc6ff" stroke-width="2" stroke-dasharray="3 4"/>`).join('')}</g>
        <text x="30" y="14" text-anchor="middle" fill="#8d97ad" font-size="10">${i + 1}. zóna</text></g>`).join('')}
      <g id="oEso" opacity="0">${[...Array(18)].map((_, i) => `<line x1="${10 + i * 16}" y1="${(i * 37) % 60}" x2="${4 + i * 16}" y2="${(i * 37) % 60 + 12}" stroke="#9cc8ff" stroke-width="1.5"/>`).join('')}</g></svg><div class="kis" id="fMegj"></div>`;
  else if (j === 'lampa') F_.innerHTML = `<svg viewBox="0 0 300 200"><rect x="0" y="150" width="300" height="50" fill="#1b2233"/><line x1="0" y1="175" x2="300" y2="175" stroke="#e8e8e8" stroke-width="3" stroke-dasharray="18 14"/>
      <rect x="124" y="10" width="52" height="130" rx="10" fill="#0b0f18" stroke="#56627e" stroke-width="2"/><rect x="146" y="140" width="8" height="10" fill="#56627e"/>
      <circle id="lP" cx="150" cy="38" r="16" fill="#3a1414"/><circle id="lS" cx="150" cy="75" r="16" fill="#3a2e10"/><circle id="lZ" cx="150" cy="112" r="16" fill="#0f2e18"/>
      <g id="lAuto"><rect x="0" y="158" width="44" height="18" rx="5" fill="#3aa7ff"/><rect x="6" y="152" width="28" height="10" rx="4" fill="#3aa7ff"/><circle cx="10" cy="177" r="5" fill="#111"/><circle cx="34" cy="177" r="5" fill="#111"/></g></svg><div class="kis" id="fMegj"></div>`;
  else if (j === 'motor') F_.innerHTML = `<svg viewBox="0 0 300 170"><rect x="60" y="40" width="130" height="90" rx="14" fill="#1b2233" stroke="#56627e" stroke-width="2"/>${[...Array(7)].map((_, i) => `<line x1="${75 + i * 16}" y1="44" x2="${75 + i * 16}" y2="126" stroke="#2a3348" stroke-width="5"/>`).join('')}
      <rect x="190" y="78" width="40" height="14" fill="#8d97ad"/><g id="mLap" transform="rotate(0 245 85)"><rect x="240" y="45" width="10" height="80" rx="4" fill="#cfd6e4"/><rect x="205" y="80" width="80" height="10" rx="4" fill="#cfd6e4"/></g>
      <circle cx="245" cy="85" r="7" fill="#56627e"/><rect x="80" y="130" width="90" height="12" fill="#2a3348"/><text x="125" y="90" text-anchor="middle" fill="#8d97ad" font-size="13" font-weight="700">M 3~</text>
      <circle id="mUzem" cx="40" cy="60" r="10" fill="#1d2a1d"/><text x="40" y="86" text-anchor="middle" fill="#8d97ad" font-size="9">üzem</text><circle id="mHiba" cx="40" cy="110" r="10" fill="#2a1d1d"/><text x="40" y="136" text-anchor="middle" fill="#8d97ad" font-size="9">hiba</text></svg><div class="kis" id="fMegj"></div>`;
  else F_.innerHTML = '';
  F_.dataset.j = j; folyamatRajz();
}
function folyamatRajz() {
  const j = prog.jel; if ($('#folyamat').dataset.j !== j) return; const Q = a => !!S.bit[a], set = (id, k, v) => { const x = document.getElementById(id); if (x) x.setAttribute(k, v); };
  if (j === 'tartaly') { const h = 146 * jel.szint / 100; set('fVíz', 'y', 168 - h); set('fVíz', 'height', h); $('#fSzint').textContent = Math.round(jel.szint) + ' %';
    set('fFelso', 'fill', S.bit['I0.3'] ? '#3ee07a' : '#2a3348'); set('fAlso', 'fill', S.bit['I0.2'] ? '#3ee07a' : '#2a3348'); set('fSziv', 'stroke', Q('Q0.0') ? '#3ee07a' : '#56627e'); set('fCsap', 'fill', S.bit['I0.4'] ? '#3aa7ff' : '#2a3348');
    set('fLap', 'transform', `rotate(${Q('Q0.0') ? (jel.ido * 400) % 360 : 0} 55 160)`);
    $('#fMegj').textContent = jel.szint >= 100 && Q('Q0.0') ? '⚠ Túlcsordulás!' : jel.szint <= 0 && Q('Q0.0') ? '⚠ Szárazon fut a szivattyú!' : ''; }
  else if (j === 'ontozes') { const ny = S.bit['I0.4'];
    [0, 1, 2].forEach(i => { const on = ny && Q('Q0.' + (i + 1)), h = 80 * jel.ned[i] / 100; set('oNed' + i, 'y', 100 - h); set('oNed' + i, 'height', h); set('oViz' + i, 'opacity', on ? 1 : 0); set('oSz' + i, 'fill', Q('Q0.' + (i + 1)) ? '#3ee07a' : '#2a3348');
      const g = document.getElementById('oViz' + i); if (g && on) g.querySelectorAll('line').forEach(l => l.setAttribute('stroke-dashoffset', -(jel.ido * 30) % 14)); });
    set('oSziv', 'stroke', Q('Q0.0') ? '#3ee07a' : '#56627e'); set('oEso', 'opacity', S.bit['I0.5'] ? .9 : 0);
    $('#fMegj').textContent = `Talajnedvesség: ${jel.ned.map(x => Math.round(x) + ' %').join(' · ')}${Q('Q0.0') && !ny ? ' · ⚠ szivattyú zárt szelepre' : ''}`; }
  else if (j === 'lampa') { set('lP', 'fill', Q('Q0.0') ? '#ff3b30' : '#3a1414'); set('lS', 'fill', Q('Q0.1') ? '#ffcc00' : '#3a2e10'); set('lZ', 'fill', Q('Q0.2') ? '#34c759' : '#0f2e18');
    if (S.fut) { const megy = Q('Q0.2') && !Q('Q0.0'); jel.x = jel.x ?? 0; if (megy || jel.x > 100 || jel.x < 80) jel.x = (jel.x + 1.6) % 320; } set('lAuto', 'transform', `translate(${(jel.x || 0) - 20},0)`);
    $('#fMegj').textContent = ''; }
  else if (j === 'motor') { set('mLap', 'transform', `rotate(${jel.fok} 245 85)`); set('mUzem', 'fill', Q('Q0.1') ? '#3ee07a' : '#1d2a1d'); set('mHiba', 'fill', Q('Q0.2') ? '#ff3b30' : '#2a1d1d'); $('#fMegj').textContent = Q('Q0.0') ? 'A motor jár' : ''; }
}

/* ================= mentés, példák, fájl ================= */
const PK = 'hgws_plc_prog';
function mentes() { tar.set(PK, prog); }
$('#pelda').innerHTML += Object.entries(J).filter(([k]) => k !== 'nincs').map(([k, j]) => `<option value="${k}">${esc(j.n)}</option>`).join('');
$('#pelda').onchange = e => { const k = e.target.value; e.target.value = ''; if (!k) return; betolt({ f: J[k].pelda(), sym: Object.fromEntries([...Object.entries(J[k].be).map(([a, x]) => [a, x[0]]), ...Object.entries(J[k].ki)]), tip: {}, jel: k }); toast('Példa betöltve: ' + J[k].n); };
$('#uj').onclick = () => betolt({ f: [ures()], sym: {}, tip: {}, jel: prog.jel });
function betolt(p) { indit(false); prog = p; szamlalo = 0; nullaz(); KIJ.i = -1; tulajd(); mentes(); rajzol(); ioRajz(); }
$('#export').onclick = () => letolt(new Blob([JSON.stringify({ hgws: 'plc', v: 1, ...prog }, null, 1)], { type: 'application/json' }), 'plc-program.json');
$('#import').onclick = () => $('#importF').click();
$('#importF').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const j = JSON.parse(await f.text()); if (!Array.isArray(j.f)) throw 0; betolt({ f: j.f, sym: j.sym || {}, tip: j.tip || {}, jel: J[j.jel] ? j.jel : 'nincs' }); toast('Program betöltve'); } catch { toast('Ez nem PLC-program fájl'); } };

const ment = tar.get(PK);
if (ment && Array.isArray(ment.f)) { prog = { f: ment.f, sym: ment.sym || {}, tip: ment.tip || {}, jel: J[ment.jel] ? ment.jel : 'motor' }; nullaz(); rajzol(); ioRajz(); }
else { $('#pelda').value = 'motor'; $('#pelda').dispatchEvent(new Event('change')); }
