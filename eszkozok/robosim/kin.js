/* HGWS RoboSim – kinematika és programformátum (böngésző- és three.js-független, így külön tesztelhető).
   Koordináták: X előre, Y balra, Z fel, mm; az origó a J1 tengelyen, a J2 tengely magasságában.
   Csuklók fokban: J2 + = előre dől, J3 = az alkar szöge a vízszinteshez képest (a J2-től független), J5 + = a szerszám felfelé billen.
   Szerszámkeret: a Z tengelye mutat kifelé a karimából; a tájolás W, P, R (X, Y, Z körüli forgatás, Rz·Ry·Rx sorrendben). */
export const DIM = { A1: 150, A2: 600, A3: 120, D4: 640, D6: 100, TL: 160, H0: 450 };
export const LIM = [[-170, 170], [-90, 150], [-110, 200], [-200, 200], [-125, 125], [-360, 360]];
export const VMAX = [200, 180, 200, 360, 360, 500];   // fok/mp 100%-on
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const mul = (a, b) => { const o = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]; return o; };
const tr = a => [[a[0][0], a[1][0], a[2][0]], [a[0][1], a[1][1], a[2][1]], [a[0][2], a[1][2], a[2][2]]];
const Rx = t => { const c = Math.cos(t), s = Math.sin(t); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
const Ry = t => { const c = Math.cos(t), s = Math.sin(t); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
const Rz = t => { const c = Math.cos(t), s = Math.sin(t); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
const C = [[0, 0, 1], [0, -1, 0], [1, 0, 0]];   // szerszámkeret ↔ karimakeret (önmaga inverze)
const col = (m, j) => [m[0][j], m[1][j], m[2][j]];
const wrap = a => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };

export const wpr2m = (w, p, r) => mul(Rz(r * D2R), mul(Ry(p * D2R), Rx(w * D2R)));
export const m2wpr = m => { const cp = Math.hypot(m[0][0], m[1][0]); if (cp < 1e-9) return [wrap(Math.atan2(-m[1][2], m[1][1]) * R2D), m[2][0] < 0 ? 90 : -90, 0]; return [Math.atan2(m[2][1], m[2][2]) * R2D, Math.atan2(-m[2][0], cp) * R2D, Math.atan2(m[1][0], m[0][0]) * R2D]; };

/* előre: csuklók → TCP hely és tájolás */
export function fk(j, tl = DIM.TL) { const q = j.map(a => a * D2R), R = mul(Rz(q[0]), mul(Ry(-q[2]), mul(Rx(q[3]), mul(Ry(-q[4]), Rx(q[5]))))), c1 = Math.cos(q[0]), s1 = Math.sin(q[0]);
  const rr = DIM.A1 + DIM.A2 * Math.sin(q[1]) + DIM.D4 * Math.cos(q[2]) - DIM.A3 * Math.sin(q[2]), zz = DIM.A2 * Math.cos(q[1]) + DIM.D4 * Math.sin(q[2]) + DIM.A3 * Math.cos(q[2]), ax = col(R, 0), L = DIM.D6 + tl;
  const M = mul(R, C), wpr = m2wpr(M); return { pos: [rr * c1 + ax[0] * L, rr * s1 + ax[1] * L, zz + ax[2] * L], M, wpr }; }

/* vissza: TCP → csuklók (elöl, könyök fent); a csuklóban a korábbi álláshoz közelebbi megoldást választja. null, ha nem érhető el. */
export function ik(pos, M, prev = [0, 0, 0, 0, -90, 0], tl = DIM.TL) { const R = mul(M, C), ax = col(R, 0), L = DIM.D6 + tl, wx = pos[0] - ax[0] * L, wy = pos[1] - ax[1] * L, wz = pos[2] - ax[2] * L;
  const rxy = Math.hypot(wx, wy); let j1 = rxy < 1e-6 ? prev[0] * D2R : Math.atan2(wy, wx); const r = rxy - DIM.A1, D = Math.hypot(r, wz), Lf = Math.hypot(DIM.D4, DIM.A3), g = Math.atan2(DIM.A3, DIM.D4);
  if (D > DIM.A2 + Lf - 1e-6 || D < Math.abs(DIM.A2 - Lf) + 1e-6) return null; const al = Math.acos((DIM.A2 * DIM.A2 + D * D - Lf * Lf) / (2 * DIM.A2 * D)), be = Math.atan2(wz, r), t2 = Math.PI / 2 - (be + al);
  const er = DIM.A2 * Math.sin(t2), ez = DIM.A2 * Math.cos(t2), j3 = Math.atan2(wz - ez, r - er) - g, Rw = mul(tr(mul(Rz(j1), Ry(-j3))), R), cq = Math.max(-1, Math.min(1, Rw[0][0])), sq = Math.sqrt(1 - cq * cq);
  let best = null; const p4 = prev[3], p6 = prev[5];
  if (sq < 1e-6) { const tot = Math.atan2(Rw[2][1], Rw[1][1]) * R2D, j4 = p4, j6 = near(tot - j4, p6); best = [j4, 0, j6]; }
  else for (const s of [1, -1]) { const q = Math.atan2(s * sq, cq), a = Math.atan2(s * Rw[1][0], -s * Rw[2][0]), c = Math.atan2(s * Rw[0][1], s * Rw[0][2]), cand = [near(a * R2D, p4), -q * R2D, near(c * R2D, p6)], cost = Math.abs(cand[0] - p4) + Math.abs(cand[1] - prev[4]) + Math.abs(cand[2] - p6); if (!inl(3, cand[0]) || !inl(4, cand[1]) || !inl(5, cand[2])) continue; if (!best || cost < best.cost) { best = cand; best.cost = cost; } }
  if (!best) return null; const j = [near(j1 * R2D, prev[0]), t2 * R2D, j3 * R2D, best[0], best[1], best[2]]; for (let i = 0; i < 3; i++) if (!inl(i, j[i])) return null; return j; }
const near = (a, ref) => { while (a - ref > 180) a -= 360; while (a - ref < -180) a += 360; return a; };
const inl = (i, v) => v >= LIM[i][0] - 1e-6 && v <= LIM[i][1] + 1e-6;
export const inLimits = j => j.every((v, i) => inl(i, v));

/* tájolás-interpoláció (kvaternióval) az egyenes vonalú mozgáshoz */
const m2q = m => { const t = m[0][0] + m[1][1] + m[2][2]; let w, x, y, z; if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (m[2][1] - m[1][2]) / s; y = (m[0][2] - m[2][0]) / s; z = (m[1][0] - m[0][1]) / s; } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; w = (m[2][1] - m[1][2]) / s; x = s / 4; y = (m[0][1] + m[1][0]) / s; z = (m[0][2] + m[2][0]) / s; } else if (m[1][1] > m[2][2]) { const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; w = (m[0][2] - m[2][0]) / s; x = (m[0][1] + m[1][0]) / s; y = s / 4; z = (m[1][2] + m[2][1]) / s; } else { const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; w = (m[1][0] - m[0][1]) / s; x = (m[0][2] + m[2][0]) / s; y = (m[1][2] + m[2][1]) / s; z = s / 4; } return [w, x, y, z]; };
const q2m = ([w, x, y, z]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]];
export function slerpM(a, b, t) { const qa = m2q(a); let qb = m2q(b), d = qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3]; if (d < 0) { qb = qb.map(v => -v); d = -d; } let s0, s1; if (d > .9995) { s0 = 1 - t; s1 = t; } else { const th = Math.acos(d), sn = Math.sin(th); s0 = Math.sin((1 - t) * th) / sn; s1 = Math.sin(t * th) / sn; } const q = qa.map((v, i) => v * s0 + qb[i] * s1), n = Math.hypot(...q); return q2m(q.map(v => v / n)); }
export const angM = (a, b) => { const m = mul(tr(a), b); return Math.acos(Math.max(-1, Math.min(1, (m[0][0] + m[1][1] + m[2][2] - 1) / 2))) * R2D; };

/* ---------- program ↔ .LS (a FANUC TP programok szöveges formátuma) ----------
   Sorok: { t: 'J'|'L', p, v, cnt }  { t: 'WAIT', s }  { t: 'RO', n, on }  { t: 'LBL', n }  { t: 'JMP', n }
          { t: 'R', n, a, op, b } (R[n] = a [op b]; a, b: szám vagy 'R[k]')  { t: 'IF', n, cmp, v, lbl }  { t: 'REM', txt }  { t: 'RAW', txt } (ismeretlen, futáskor kimarad) */
const pad = (v, n) => String(v).padStart(n, ' '), f3 = v => pad((Math.abs(v) < 5e-4 ? 0 : v).toFixed(3), 9);
export function lineText(l) { switch (l.t) {
  case 'J': return `J P[${l.p}] ${l.v}% ${l.cnt == null ? 'FINE' : 'CNT' + l.cnt}`;
  case 'L': return `L P[${l.p}] ${l.v}mm/sec ${l.cnt == null ? 'FINE' : 'CNT' + l.cnt}`;
  case 'WAIT': return `WAIT ${pad((+l.s).toFixed(2).replace(/^0\./, '.'), 6)}(sec)`;
  case 'RO': return `RO[${l.n}]=${l.on ? 'ON' : 'OFF'}`;
  case 'LBL': return `LBL[${l.n}]`;
  case 'JMP': return `JMP LBL[${l.n}]`;
  case 'R': return `R[${l.n}]=${l.a}${l.op ? l.op + l.b : ''}`;
  case 'IF': return `IF R[${l.n}]${l.cmp}${l.v},JMP LBL[${l.lbl}]`;
  case 'REM': return '!' + l.txt;
  default: return l.txt || ''; } }
export function toLS(name, lines, pos, when = new Date()) { const nm = (name || 'HGWS').toUpperCase().replace(/[^A-Z0-9_]/g, '_').replace(/^([^A-Z])/, 'P$1').slice(0, 32) || 'HGWS', p2 = n => String(n).padStart(2, '0'), dt = `DATE ${p2(when.getFullYear() % 100)}-${p2(when.getMonth() + 1)}-${p2(when.getDate())}  TIME ${p2(when.getHours())}:${p2(when.getMinutes())}:${p2(when.getSeconds())}`;
  const mn = lines.map((l, i) => { const t = lineText(l); return `${pad(i + 1, 4)}:${l.t === 'J' || l.t === 'L' ? t + '    ' : '  ' + t + ' '};`; }).join('\n');
  const used = [...new Set(lines.filter(l => l.t === 'J' || l.t === 'L').map(l => l.p))].sort((a, b) => a - b).filter(n => pos[n]);
  const ps = used.map(n => { const P = pos[n]; return `P[${n}]{\n   GP1:\n\tUF : 0, UT : 1,\t\tCONFIG : 'N U T, 0, 0, 0',\n\tX = ${f3(P.x)}  mm,\tY = ${f3(P.y)}  mm,\tZ = ${f3(P.z)}  mm,\n\tW = ${f3(P.w)} deg,\tP = ${f3(P.p)} deg,\tR = ${f3(P.r)} deg\n};`; }).join('\n');
  return `/PROG  ${nm}\n/ATTR\nOWNER\t\t= MNEDITOR;\nCOMMENT\t\t= "HGWS RoboSim";\nPROG_SIZE\t= 0;\nCREATE\t\t= ${dt};\nMODIFIED\t= ${dt};\nFILE_NAME\t= ;\nVERSION\t\t= 0;\nLINE_COUNT\t= ${lines.length};\nMEMORY_SIZE\t= 0;\nPROTECT\t\t= READ_WRITE;\nTCD:  STACK_SIZE\t= 0,\n      TASK_PRIORITY\t= 50,\n      TIME_SLICE\t= 0,\n      BUSY_LAMP_OFF\t= 0,\n      ABORT_REQUEST\t= 0,\n      PAUSE_REQUEST\t= 0;\nDEFAULT_GROUP\t= 1,*,*,*,*;\nCONTROL_CODE\t= 00000000 00000000;\n/MN\n${mn}\n/POS\n${ps}\n/END\n`; }
export function fromLS(txt) { const name = (txt.match(/\/PROG\s+(\S+)/) || [])[1] || 'IMPORT', mnS = txt.indexOf('/MN'), posS = txt.indexOf('/POS'), mn = mnS < 0 ? '' : txt.slice(mnS + 3, posS < 0 ? undefined : posS), ps = posS < 0 ? '' : txt.slice(posS + 4), lines = [], pos = {}; let skipped = 0;
  for (const m of mn.matchAll(/^\s*\d+:\s*(.*?)\s*;\s*$/gm)) { const s = m[1].trim(); let x; if (!s) continue;
    if ((x = s.match(/^([JL])\s+P\[(\d+)(?::[^\]]*)?\]\s+([\d.]+)\s*(%|mm\/sec)\s+(FINE|CNT\s*(\d+))/i))) lines.push({ t: x[1].toUpperCase(), p: +x[2], v: +x[3], cnt: /^FINE$/i.test(x[5]) ? null : +x[6] });
    else if ((x = s.match(/^WAIT\s+([\d.]+)\s*\(sec\)/i))) lines.push({ t: 'WAIT', s: +x[1] });
    else if ((x = s.match(/^(?:RO|DO)\[(\d+)(?::[^\]]*)?\]\s*=\s*(ON|OFF)/i))) lines.push({ t: 'RO', n: +x[1], on: /ON/i.test(x[2]) });
    else if ((x = s.match(/^LBL\[(\d+)/i))) lines.push({ t: 'LBL', n: +x[1] });
    else if ((x = s.match(/^JMP\s+LBL\[(\d+)\]/i))) lines.push({ t: 'JMP', n: +x[1] });
    else if ((x = s.match(/^IF\s+R\[(\d+)(?::[^\]]*)?\]\s*(<=|>=|<>|=|<|>)\s*(-?[\d.]+)\s*,\s*JMP\s+LBL\[(\d+)\]/i))) lines.push({ t: 'IF', n: +x[1], cmp: x[2], v: +x[3], lbl: +x[4] });
    else if ((x = s.match(/^R\[(\d+)(?::[^\]]*)?\]\s*=\s*(R\[\d+\]|-?[\d.]+)\s*(?:([+\-*\/])\s*(R\[\d+\]|-?[\d.]+))?$/i))) lines.push({ t: 'R', n: +x[1], a: x[2].toUpperCase(), op: x[3] || '', b: x[4] ? x[4].toUpperCase() : '' });
    else if (s[0] === '!') lines.push({ t: 'REM', txt: s.slice(1) });
    else { lines.push({ t: 'RAW', txt: s }); skipped++; } }
  for (const m of ps.matchAll(/P\[(\d+)[^\]]*\]\s*\{([\s\S]*?)\}\s*;/g)) { const b = m[2], g = k => { const x = b.match(new RegExp('\\b' + k + '\\s*=\\s*(-?[\\d.]+)')); return x ? +x[1] : null; };
    if (g('X') != null) pos[+m[1]] = { x: g('X'), y: g('Y') || 0, z: g('Z') || 0, w: g('W') || 0, p: g('P') || 0, r: g('R') || 0 };
    else if (g('J1') != null) { const j = [1, 2, 3, 4, 5, 6].map(i => g('J' + i) || 0), F = fk(j); pos[+m[1]] = { x: F.pos[0], y: F.pos[1], z: F.pos[2], w: F.wpr[0], p: F.wpr[1], r: F.wpr[2], j }; } }
  return { name, lines, pos, skipped }; }
