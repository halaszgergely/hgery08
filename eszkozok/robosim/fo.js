/* HGWS RoboSim – felület, 3D jelenet, mozgatás és programfuttatás. A kinematika és az .LS formátum a kin.js-ben van. */
import * as THREE from '../../jatekok/atemelotelep/lib/three.module.min.js?v=202612041319';
import { DIM, LIM, VMAX, fk, ik, inLimits, wpr2m, slerpM, angM, lineText, toLS, fromLS } from './kin.js?v=202612041319';

const $ = s => document.querySelector(s), KEY = 'hgws_robosim_v1', HOME = [0, 0, 0, 0, -90, 0], mm = v => v / 1000;
const S = { j: HOME.slice(), grip: false, held: null, ovr: 100, mode: 'joint', step: 10, sel: -1, run: null, R: {}, trace: true, giz: 'move', live: false };
let P = { name: 'HGWS_DEMO', lines: [], pos: {} };

/* ---------- jelenet ---------- */
const cv = $('#cv'), ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .05, 50);
ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); ren.shadowMap.enabled = true; scene.background = new THREE.Color(0x0b1220); scene.fog = new THREE.Fog(0x0b1220, 6, 16);
scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x1a2233, 1.1)); const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2.5, 4, 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: .5, far: 12 }); scene.add(sun);
const W = new THREE.Group(); W.rotation.x = -Math.PI / 2; scene.add(W);   // ezen belül X előre, Y balra, Z fel (méterben)
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .25, ...o });
const box = (x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), m); b.castShadow = b.receiveShadow = true; return b; };
const cyl = (r, h, m, ax = 'z') => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), m); c.castShadow = c.receiveShadow = true; if (ax === 'z') c.rotation.x = Math.PI / 2; else if (ax === 'x') c.rotation.z = Math.PI / 2; return c; };
const FLOOR = -DIM.H0;
{ const f = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), mat(0x141c2c, { roughness: .9, metalness: 0 })); f.position.z = mm(FLOOR); f.receiveShadow = true; W.add(f); const g = new THREE.GridHelper(6, 30, 0x2f4266, 0x1d2940); g.rotation.x = Math.PI / 2; g.position.z = mm(FLOOR) + .001; W.add(g); }
const TABLES = [{ x: 700, y: -380, w: 460, d: 420, top: -60 }, { x: 700, y: 380, w: 460, d: 420, top: -60 }];
for (const t of TABLES) { const h = t.top - FLOOR, b = box(mm(t.w), mm(t.d), mm(40), mat(0x33415c)); b.position.set(mm(t.x), mm(t.y), mm(t.top - 20)); W.add(b); for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const l = box(.04, .04, mm(h - 40), mat(0x232d42)); l.position.set(mm(t.x + sx * (t.w / 2 - 30)), mm(t.y + sy * (t.d / 2 - 30)), mm(FLOOR + (h - 40) / 2)); W.add(l); } }
const BS = 100, BOX0 = [[600, -380], [760, -300], [760, -460]], boxes = BOX0.map(([x, y], i) => { const m = box(mm(BS), mm(BS), mm(BS), mat([0x3aa7ff, 0xe8b656, 0x5ee08a][i], { roughness: .7, metalness: 0 })); W.add(m); return { m, x, y, z: TABLES[0].top + BS / 2 }; });
const putBoxes = () => boxes.forEach(b => b.m.position.set(mm(b.x), mm(b.y), mm(b.z)));

/* robot: saját kinézetű hattengelyes kar */
const BODY = mat(0x2d6cdf), DARK = mat(0x1a2233, { metalness: .5 }), GOLD = mat(0xe8b656, { metalness: .6, roughness: .35 });
const g1 = new THREE.Group(), g2 = new THREE.Group(), g3 = new THREE.Group(), g4 = new THREE.Group(), g5 = new THREE.Group(), g6 = new THREE.Group(), fing = [];
{ const ped = cyl(.17, mm(DIM.H0 - 150), DARK); ped.position.z = mm(FLOOR + (DIM.H0 - 150) / 2); W.add(ped); const pl = cyl(.24, .03, DARK); pl.position.z = mm(FLOOR) + .015; W.add(pl); W.add(g1);
  const tur = cyl(.15, .18, BODY); tur.position.z = -.06; g1.add(tur); const sh = box(mm(DIM.A1) + .12, .2, .16, BODY); sh.position.set(mm(DIM.A1) / 2, 0, 0); g1.add(sh);
  g2.position.x = mm(DIM.A1); g1.add(g2); const a2 = cyl(.09, .26, GOLD, 'y'); g2.add(a2); const ua = box(.11, .13, mm(DIM.A2), BODY); ua.position.z = mm(DIM.A2) / 2; g2.add(ua);
  g3.position.z = mm(DIM.A2); g2.add(g3); const a3 = cyl(.08, .24, GOLD, 'y'); g3.add(a3); const el = box(.16, .15, mm(DIM.A3) + .1, BODY); el.position.set(0, 0, mm(DIM.A3) / 2); g3.add(el); const fa = box(mm(DIM.D4) - .08, .1, .1, BODY); fa.position.set(mm(DIM.D4) / 2 + .02, 0, mm(DIM.A3)); g3.add(fa);
  g4.position.set(mm(DIM.D4), 0, mm(DIM.A3)); g3.add(g4); g4.add(g5); const a5 = cyl(.055, .14, GOLD, 'y'); g5.add(a5); g5.add(g6); const wr = cyl(.045, mm(DIM.D6), DARK, 'x'); wr.position.x = mm(DIM.D6) / 2; g6.add(wr); const fl = cyl(.06, .016, GOLD, 'x'); fl.position.x = mm(DIM.D6); g6.add(fl);
  const gb = box(.05, .16, .07, DARK); gb.position.x = mm(DIM.D6) + .035; g6.add(gb); for (const s of [1, -1]) { const f = box(mm(DIM.TL) - .06, .014, .05, mat(0xaeb6c4, { metalness: .7 })); f.position.set(mm(DIM.D6) + .06 + (mm(DIM.TL) - .06) / 2, s * .07, 0); g6.add(f); fing.push([f, s]); } }
const tcpDot = new THREE.Mesh(new THREE.SphereGeometry(.012, 12, 12), new THREE.MeshBasicMaterial({ color: 0xff5a4d })); W.add(tcpDot);
const axes = new THREE.AxesHelper(.18); W.add(axes);
const TRN = 4000, trPos = new Float32Array(TRN * 3), trGeo = new THREE.BufferGeometry(); trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3)); const trLine = new THREE.Line(trGeo, new THREE.LineBasicMaterial({ color: 0xffd23f })); trLine.frustumCulled = false; W.add(trLine); let trN = 0;
const trClear = () => { trN = 0; trGeo.setDrawRange(0, 0); }, trAdd = p => { if (!S.trace) return; if (trN >= TRN) { trPos.copyWithin(0, 3); trN--; } trPos.set([mm(p[0]), mm(p[1]), mm(p[2])], trN * 3); trN++; trGeo.setDrawRange(0, trN); trGeo.attributes.position.needsUpdate = true; };
const ptG = new THREE.Group(); W.add(ptG);
/* gizmó a TCP-n: nyilak (eltolás X/Y/Z mentén) és gyűrűk (forgatás W/P/R); húzásra a kar visszafelé számolt kinematikával követi */
const GZ = new THREE.Group(), gzPick = [], GCOL = [0xff5a4d, 0x5ee08a, 0x3aa7ff], gzVis = []; W.add(GZ);
{ const bm = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }), pm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false }), ori = (m, ax) => { if (ax === 0) m.rotation.z = -Math.PI / 2; else if (ax === 2) m.rotation.x = Math.PI / 2; return m; }, at = (m, ax, d) => { m.position.setComponent(ax, d); return m; };
  for (let ax = 0; ax < 3; ax++) { const mt = bm(GCOL[ax]), sh = at(ori(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .15, 10), mt), ax), ax, .075), hd = at(ori(new THREE.Mesh(new THREE.ConeGeometry(.02, .055, 14), mt), ax), ax, .175), pk = at(ori(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .21, 8), pm), ax), ax, .105);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(.14, .006, 8, 48), mt), rp = new THREE.Mesh(new THREE.TorusGeometry(.14, .026, 6, 32), pm); for (const r of [rg, rp]) { if (ax === 0) r.rotation.y = Math.PI / 2; else if (ax === 1) r.rotation.x = Math.PI / 2; }
    for (const m of [sh, hd, rg]) { m.renderOrder = 20; GZ.add(m); } pk.userData = { ax, k: 'move' }; rp.userData = { ax, k: 'rot' }; GZ.add(pk, rp); gzPick.push(pk, rp); gzVis.push({ k: 'move', ms: [sh, hd, pk], mt }, { k: 'rot', ms: [rg, rp], mt }); } }
function gzUp() { const on = S.giz !== 'off' && !(S.run && !S.run.paused); GZ.visible = on; for (const v of gzVis) for (const m of v.ms) m.visible = on && v.k === S.giz; GZ.position.set(mm(F.pos[0]), mm(F.pos[1]), mm(F.pos[2])); GZ.scale.setScalar(Math.max(.6, O.d * .3)); }
function drawPoints() { ptG.clear(); for (const n in P.pos) { const p = P.pos[n], s = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 10), new THREE.MeshBasicMaterial({ color: 0x6cc6ff })); s.position.set(mm(p.x), mm(p.y), mm(p.z)); ptG.add(s); } }

let F = fk(S.j);
function pose() { const d = Math.PI / 180, j = S.j; g1.rotation.z = j[0] * d; g2.rotation.y = j[1] * d; g3.rotation.y = (-j[2] - j[1]) * d; g4.rotation.x = j[3] * d; g5.rotation.y = -j[4] * d; g6.rotation.x = j[5] * d; F = fk(j);
  tcpDot.position.set(mm(F.pos[0]), mm(F.pos[1]), mm(F.pos[2])); axes.position.copy(tcpDot.position); const M = F.M; axes.setRotationFromMatrix(new THREE.Matrix4().set(M[0][0], M[0][1], M[0][2], 0, M[1][0], M[1][1], M[1][2], 0, M[2][0], M[2][1], M[2][2], 0, 0, 0, 0, 1));
  const gap = S.grip ? (S.held ? BS / 2 + 7 : 12) : 70; for (const [f, s] of fing) f.position.y = s * mm(gap);
  if (S.held) { const b = S.held; b.x = F.pos[0] + b.ox; b.y = F.pos[1] + b.oy; b.z = F.pos[2] + b.oz; } putBoxes(); hud(); gzUp(); }
const f1 = v => (Math.abs(v) < .05 ? 0 : v).toFixed(1).padStart(8);
function hud() { $('#hud').textContent = `J1${f1(S.j[0])}  J2${f1(S.j[1])}  J3${f1(S.j[2])}\nJ4${f1(S.j[3])}  J5${f1(S.j[4])}  J6${f1(S.j[5])}\nX ${f1(F.pos[0])}  Y ${f1(F.pos[1])}  Z ${f1(F.pos[2])}\nW ${f1(F.wpr[0])}  P ${f1(F.wpr[1])}  R ${f1(F.wpr[2])}`; }

/* megfogó és dobozok */
function setGrip(on) { if (S.grip === on) return; S.grip = on; if (on) { const b = boxes.find(b => Math.hypot(b.x - F.pos[0], b.y - F.pos[1]) < 45 && Math.abs(F.pos[2] - (b.z + BS / 2 - 30)) < 45 && F.M[2][2] < -.9); if (b) { S.held = b; b.ox = b.x - F.pos[0]; b.oy = b.y - F.pos[1]; b.oz = b.z - F.pos[2]; } }
  else if (S.held) { const b = S.held; S.held = null; let top = FLOOR; for (const t of TABLES) if (Math.abs(b.x - t.x) < t.w / 2 && Math.abs(b.y - t.y) < t.d / 2) top = Math.max(top, t.top); for (const o of boxes) if (o !== b && Math.abs(o.x - b.x) < BS * .7 && Math.abs(o.y - b.y) < BS * .7 && o.z < b.z) top = Math.max(top, o.z + BS / 2); b.z = top + BS / 2; } pose(); }
function resetCell() { S.held = null; S.grip = false; boxes.forEach((b, i) => { b.x = BOX0[i][0]; b.y = BOX0[i][1]; b.z = TABLES[0].top + BS / 2; }); trClear(); pose(); }

/* ---------- üzenet ---------- */
let msgT = 0; function say(t, cls = '') { const m = $('#msg'); m.textContent = t; m.className = cls; m.style.display = t ? 'block' : 'none'; clearTimeout(msgT); if (t && cls !== 'err') msgT = setTimeout(() => m.style.display = 'none', 2600); }

/* ---------- mozgatás (jog) ---------- */
function jogJoint(i, d) { const v = Math.max(LIM[i][0], Math.min(LIM[i][1], S.j[i] + d)); if (v === S.j[i]) return; S.j[i] = v; pose(); trAdd(F.pos); drawJog(1); }
function jogWorld(k, d) { const pos = F.pos.slice(), wpr = F.wpr.slice(); if (k < 3) pos[k] += d; else wpr[k - 3] += d; const j = ik(pos, wpr2m(...wpr), S.j); if (!j) return say('Nem érhető el', 'err'); say(''); S.j = j; pose(); trAdd(F.pos); drawJog(1); }
function drawJog(valsOnly) { const el = $('#p-jog'); if (valsOnly && el.dataset.mode === S.mode) { el.querySelectorAll('[data-val]').forEach(s => { const i = +s.dataset.val; s.textContent = S.mode === 'joint' ? S.j[i].toFixed(1) + '°' : (i < 3 ? F.pos[i].toFixed(1) : F.wpr[i - 3].toFixed(1) + '°'); }); el.querySelectorAll('input[type=range]').forEach(r => { r.value = S.j[+r.dataset.i]; }); return; }
  el.dataset.mode = S.mode; const names = S.mode === 'joint' ? ['J1', 'J2', 'J3', 'J4', 'J5', 'J6'] : ['X', 'Y', 'Z', 'W', 'P', 'R'];
  el.innerHTML = `<div class="row"><button data-a="mode" data-v="joint" class="${S.mode === 'joint' ? 'on' : ''}">JOINT</button><button data-a="mode" data-v="world" class="${S.mode === 'world' ? 'on' : ''}">WORLD</button><label>Lépés</label>${[1, 10, 50].map(s => `<button data-a="step" data-v="${s}" class="${S.step === s ? 'on' : ''}">${s}</button>`).join('')}</div>` +
    names.map((n, i) => `<div class="jog"><b>${n}</b><button data-a="jog" data-i="${i}" data-d="-1">−</button>${S.mode === 'joint' ? `<input type="range" data-i="${i}" min="${LIM[i][0]}" max="${LIM[i][1]}" step="0.5" value="${S.j[i]}">` : '<span></span>'}<button data-a="jog" data-i="${i}" data-d="1">+</button><span data-val="${i}"></span></div>`).join('') +
    `<div class="row"><label>Gizmó</label>${[['off', 'Ki'], ['move', 'Mozgatás'], ['rot', 'Forgatás']].map(([v, t]) => `<button data-a="giz" data-v="${v}" class="${S.giz === v ? 'on' : ''}">${t}</button>`).join('')}</div><div class="row"><button data-a="home">HOME</button><button data-a="grip" class="${S.grip ? 'on' : ''}">Megfogó: ${S.grip ? 'ZÁRVA' : 'NYITVA'}</button></div><div class="row"><button data-a="trace" class="${S.trace ? 'on' : ''}">Nyomvonal</button><button data-a="trclr">Nyomvonal törlése</button><button data-a="cell">Cella alaphelyzet</button></div>`;
  drawJog(1); }

/* ---------- program ---------- */
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };
const nextP = () => { let n = 1; while (P.pos[n]) n++; return n; }, curPos = () => ({ x: F.pos[0], y: F.pos[1], z: F.pos[2], w: F.wpr[0], p: F.wpr[1], r: F.wpr[2], j: S.j.slice() });
function addLine(l) { const at = S.sel >= 0 ? S.sel + 1 : P.lines.length; P.lines.splice(at, 0, l); S.sel = at; save(); drawProg(); drawPoints(); }
function drawProg() { const el = $('#p-prg'), run = S.run, L = S.sel >= 0 ? P.lines[S.sel] : null;
  let ed = ''; if (L && !run) { if (L.t === 'J' || L.t === 'L') ed = `<div class="row"><label>P[</label><input type="number" data-e="p" value="${L.p}" min="1" step="1" style="width:60px"><label>]</label><label>${L.t === 'J' ? '%' : 'mm/sec'}</label><input type="number" data-e="v" value="${L.v}" min="1" max="${L.t === 'J' ? 100 : 2000}"><select data-e="cnt"><option value="" ${L.cnt == null ? 'selected' : ''}>FINE</option>${[0, 50, 100].map(c => `<option value="${c}" ${L.cnt === c ? 'selected' : ''}>CNT${c}</option>`).join('')}</select></div><div class="row"><button data-a="touch">TOUCHUP</button><button data-a="goto">MOVE TO</button><button data-a="live" class="${S.live ? 'on' : ''}">GIZMO</button><button data-a="kind">${L.t === 'J' ? 'J → L' : 'L → J'}</button></div>`;
    else if (L.t === 'WAIT') ed = `<div class="row"><label>sec</label><input type="number" data-e="s" value="${L.s}" min="0" step="0.1"></div>`;
    else if (L.t === 'LBL' || L.t === 'JMP') ed = `<div class="row"><label>LBL[</label><input type="number" data-e="n" value="${L.n}" min="1" step="1" style="width:60px"><label>]</label></div>`;
    else if (L.t === 'R') ed = `<div class="row"><label>R[</label><input type="number" data-e="n" value="${L.n}" min="1" style="width:60px"><label>] =</label><input type="text" data-e="expr" value="${L.a}${L.op ? L.op + L.b : ''}" style="width:130px"></div>`;
    else if (L.t === 'IF') ed = `<div class="row"><label>IF R[</label><input type="number" data-e="n" value="${L.n}" min="1" style="width:56px"><label>]</label><select data-e="cmp" style="width:60px">${['<', '<=', '=', '<>', '>=', '>'].map(c => `<option ${L.cmp === c ? 'selected' : ''}>${c}</option>`).join('')}</select><input type="number" data-e="v" value="${L.v}" style="width:64px"><label>JMP LBL[</label><input type="number" data-e="lbl" value="${L.lbl}" min="1" style="width:56px"><label>]</label></div>`;
    else if (L.t === 'REM') ed = `<div class="row"><input type="text" data-e="txt" value="${String(L.txt).replace(/"/g, '&quot;')}"></div>`;
    ed += `<div class="row"><button data-a="up">▲</button><button data-a="down">▼</button><button data-a="del" class="dn">Sor törlése</button></div>`; }
  el.innerHTML = `<div class="row"><button data-a="run" class="pr" ${run && !run.paused ? 'disabled' : ''}>▶ ${run && run.paused ? 'Folytatás' : 'Futtatás'}</button><button data-a="stepRun" ${run && !run.paused ? 'disabled' : ''}>⏭ Lépés</button><button data-a="pause" ${!run || run.paused ? 'disabled' : ''}>⏸</button><button data-a="stop" ${!run ? 'disabled' : ''}>⏹</button><label>Sebesség</label><select data-a="ovr">${[10, 25, 50, 100, 200].map(o => `<option value="${o}" ${S.ovr === o ? 'selected' : ''}>${o}%</option>`).join('')}</select></div>
    <div id="prog">${P.lines.map((l, i) => `<div class="ln ${i === S.sel ? 'sel' : ''} ${run && run.pc === i ? 'run' : ''} ${l.t === 'RAW' ? 'raw' : ''}" data-ln="${i}"><i>${i + 1}:</i><span>${lineText(l).replace(/</g, '&lt;')}</span></div>`).join('') || '<div class="ln"><span style="color:#69738a">[End]</span></div>'}</div>
    <div id="edit" style="display:${ed ? 'block' : 'none'}">${ed}</div>
    <h3>Új sor</h3><div class="row"><button data-a="addJ" ${run ? 'disabled' : ''}>J P[]</button><button data-a="addL" ${run ? 'disabled' : ''}>L P[]</button><button data-a="addW" ${run ? 'disabled' : ''}>WAIT</button><button data-a="addRO1" ${run ? 'disabled' : ''}>RO[1]=ON</button><button data-a="addRO0" ${run ? 'disabled' : ''}>RO[1]=OFF</button></div>
    <div class="row"><button data-a="addLBL" ${run ? 'disabled' : ''}>LBL</button><button data-a="addJMP" ${run ? 'disabled' : ''}>JMP</button><button data-a="addR" ${run ? 'disabled' : ''}>R[]=</button><button data-a="addIF" ${run ? 'disabled' : ''}>IF</button><button data-a="addREM" ${run ? 'disabled' : ''}>!</button></div>`;
  const r = el.querySelector('.ln.run, .ln.sel'); if (r && run) r.scrollIntoView({ block: 'nearest' }); }
function drawFile() { $('#p-fil').innerHTML = `<h3>Program neve</h3><div class="row"><input type="text" data-e="name" value="${P.name}" maxlength="32"></div><div class="row"><button data-a="exp" class="pr">Export .LS</button><button data-a="imp">Import .LS</button><input type="file" id="impF" accept=".ls,.LS,.txt" hidden></div><div class="row"><button data-a="demo">Demóprogram</button><button data-a="new" class="dn">Új, üres program</button></div><h3>Robot</h3><div class="row"><small>Saját, kitalált hattengelyes kar · hatótáv kb. ${Math.round(DIM.A1 + DIM.A2 + Math.hypot(DIM.D4, DIM.A3) + DIM.D6 + DIM.TL)} mm · UT 1: megfogó ${DIM.TL} mm · az .LS pontjai Descartes-koordinátában mennek ki</small></div>`; }

function demo() { const dn = (x, y, z) => ({ x, y, z, w: 180, p: 0, r: 0 }), zt = TABLES[0].top + BS - 30; P = { name: 'HGWS_DEMO', pos: { 1: dn(790, 0, 460), 2: dn(600, -380, zt + 180), 3: dn(600, -380, zt), 4: dn(700, 380, zt + 180), 5: dn(700, 380, zt) }, lines: [
    { t: 'REM', txt: 'doboz atrakasa' }, { t: 'J', p: 1, v: 100, cnt: null }, { t: 'RO', n: 1, on: false }, { t: 'J', p: 2, v: 100, cnt: 50 }, { t: 'L', p: 3, v: 300, cnt: null }, { t: 'RO', n: 1, on: true }, { t: 'WAIT', s: .3 }, { t: 'L', p: 2, v: 500, cnt: 50 }, { t: 'J', p: 4, v: 100, cnt: 50 }, { t: 'L', p: 5, v: 300, cnt: null }, { t: 'RO', n: 1, on: false }, { t: 'WAIT', s: .3 }, { t: 'L', p: 4, v: 500, cnt: 50 }, { t: 'J', p: 1, v: 100, cnt: null }] }; S.sel = -1; save(); drawProg(); drawFile(); drawPoints(); }

/* ---------- futtatás ---------- */
const jOf = n => { const p = P.pos[n]; if (!p) return null; return ik([p.x, p.y, p.z], wpr2m(p.w, p.p, p.r), S.j); };
function fault(t) { if (S.run) S.run.paused = true, S.run.mv = null; say(t, 'err'); drawProg(); }
function startRun(single) { if (!P.lines.length) return; S.live = false; if (!S.run) { S.run = { pc: S.sel >= 0 && single ? S.sel : 0, mv: null, wait: 0, n: 0, paused: false }; S.R = {}; } S.run.paused = false; S.run.single = !!single; say(''); drawProg(); }
function stopRun() { S.run = null; drawProg(); gzUp(); }
const rv = t => /^R\[/.test(t) ? (S.R[+t.slice(2, -1)] || 0) : +t;
function exec() { const r = S.run; for (let guard = 0; guard < 200; guard++) { if (r.pc >= P.lines.length) { say('Program vége', 'ok'); return stopRun(); } const l = P.lines[r.pc], next = () => { r.pc++; if (r.single) { r.paused = true; S.sel = Math.min(r.pc, P.lines.length - 1); drawProg(); return true; } return false; };
    if (l.t === 'J' || l.t === 'L') { const p = P.pos[l.p]; if (!p) return fault(`${r.pc + 1}. sor: P[${l.p}] nincs betanítva`); const to = jOf(l.p); if (!to) return fault(`${r.pc + 1}. sor: P[${l.p}] nem érhető el`);
      if (l.t === 'J') { const dur = Math.max(.05, ...to.map((v, i) => Math.abs(v - S.j[i]) / (VMAX[i] * l.v / 100))); r.mv = { t: 'J', a: S.j.slice(), b: to, dur, k: 0 }; }
      else { const A = fk(S.j), Mb = wpr2m(p.w, p.p, p.r), d = Math.hypot(p.x - A.pos[0], p.y - A.pos[1], p.z - A.pos[2]); r.mv = { t: 'L', pa: A.pos, pb: [p.x, p.y, p.z], Ma: A.M, Mb, dur: Math.max(.05, d / l.v, angM(A.M, Mb) / 180), k: 0 }; }
      r.settle = l.cnt == null ? .12 : 0; drawProg(); return; }
    if (l.t === 'WAIT') { r.wait = +l.s || 0; r.pc++; r.after = 1; drawProg(); return; }
    if (l.t === 'RO') { if (l.n === 1) setGrip(!!l.on); if (next()) return; continue; }
    if (l.t === 'JMP' || (l.t === 'IF' && cmp(S.R[l.n] || 0, l.cmp, l.v))) { const lb = l.t === 'JMP' ? l.n : l.lbl, i = P.lines.findIndex(x => x.t === 'LBL' && x.n === lb); if (i < 0) return fault(`${r.pc + 1}. sor: LBL[${lb}] nincs`); if (++r.n > 5000) return fault('Végtelen ciklus – a futás leállt'); r.pc = i; if (r.single) { r.paused = true; drawProg(); return; } continue; }
    if (l.t === 'R') { const a = rv(l.a), b = l.op ? rv(l.b) : 0; S.R[l.n] = l.op === '+' ? a + b : l.op === '-' ? a - b : l.op === '*' ? a * b : l.op === '/' ? (b ? a / b : 0) : a; }
    if (next()) return; } fault('Túl sok lépés mozgás nélkül – a futás leállt'); }
const cmp = (a, c, b) => c === '<' ? a < b : c === '<=' ? a <= b : c === '=' ? a === b : c === '<>' ? a !== b : c === '>=' ? a >= b : a > b;
function tick(dt) { const r = S.run; if (!r || r.paused) return; dt *= S.ovr / 100;
  if (r.wait > 0) { r.wait -= dt; if (r.wait > 0) return; if (r.after && r.single) { r.after = 0; r.paused = true; drawProg(); return; } r.after = 0; }
  if (!r.mv) return exec(); const m = r.mv; m.k = Math.min(1, m.k + dt / m.dur); const e = m.k < .5 ? 2 * m.k * m.k : 1 - Math.pow(-2 * m.k + 2, 2) / 2;
  if (m.t === 'J') S.j = m.a.map((v, i) => v + (m.b[i] - v) * e); else { const pos = m.pa.map((v, i) => v + (m.pb[i] - v) * e), j = ik(pos, slerpM(m.Ma, m.Mb, e), S.j); if (!j) return fault(`${r.pc + 1}. sor: az egyenes út közben nem érhető el pont`); S.j = j; }
  if (!inLimits(S.j)) return fault(`${r.pc + 1}. sor: csuklóhatár`); pose(); trAdd(F.pos);
  if (F.pos[2] < FLOOR + 5) return fault(`${r.pc + 1}. sor: a szerszám a padlóba ütközne`);
  if (m.k >= 1) { r.mv = null; r.wait = r.settle; r.pc++; if (r.single) { r.paused = true; S.sel = Math.min(r.pc, P.lines.length - 1); } drawJog(1); drawProg(); } }

/* ---------- események ---------- */
document.querySelector('.tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b)); document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.tab)); resize(); };
let hold = 0; const stopHold = () => { clearInterval(hold); hold = 0; };
$('#p-jog').addEventListener('pointerdown', e => { const b = e.target.closest('[data-a="jog"]'); if (!b || S.run && !S.run.paused) return; const i = +b.dataset.i, d = +b.dataset.d, go = () => S.mode === 'joint' ? jogJoint(i, d * Math.min(S.step, 10)) : jogWorld(i, d * (i < 3 ? S.step : Math.min(S.step, 10))); go(); stopHold(); let n = 0; hold = setInterval(() => { if (++n > 3) go(); }, 90); });
addEventListener('pointerup', stopHold); addEventListener('pointercancel', stopHold);
$('#p-jog').addEventListener('input', e => { const r = e.target; if (r.type !== 'range' || (S.run && !S.run.paused)) return; S.j[+r.dataset.i] = +r.value; pose(); trAdd(F.pos); drawJog(1); });
$('#p-jog').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'mode') S.mode = b.dataset.v; else if (a === 'giz') { S.giz = b.dataset.v; gzUp(); } else if (a === 'step') S.step = +b.dataset.v; else if (a === 'home') { if (S.run && !S.run.paused) return; S.j = HOME.slice(); pose(); } else if (a === 'grip') setGrip(!S.grip); else if (a === 'trace') S.trace = !S.trace; else if (a === 'trclr') trClear(); else if (a === 'cell') resetCell(); else return; drawJog(); };
$('#p-prg').onclick = e => { const ln = e.target.closest('[data-ln]'); if (ln && !(S.run && !S.run.paused)) { S.sel = +ln.dataset.ln === S.sel ? -1 : +ln.dataset.ln; S.live = false; return drawProg(); } const b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT') return; const a = b.dataset.a, L = P.lines[S.sel];
  if (a === 'run') return startRun(false); if (a === 'stepRun') return startRun(true); if (a === 'pause') { S.run.paused = true; return drawProg(); } if (a === 'stop') return stopRun();
  if (a === 'addJ' || a === 'addL') { const n = nextP(); P.pos[n] = curPos(); return addLine(a === 'addJ' ? { t: 'J', p: n, v: 100, cnt: null } : { t: 'L', p: n, v: 500, cnt: null }); }
  if (a === 'addW') return addLine({ t: 'WAIT', s: .5 }); if (a === 'addRO1' || a === 'addRO0') return addLine({ t: 'RO', n: 1, on: a === 'addRO1' }); if (a === 'addLBL') return addLine({ t: 'LBL', n: 1 }); if (a === 'addJMP') return addLine({ t: 'JMP', n: 1 }); if (a === 'addR') return addLine({ t: 'R', n: 1, a: 'R[1]', op: '+', b: '1' }); if (a === 'addIF') return addLine({ t: 'IF', n: 1, cmp: '<', v: 3, lbl: 1 }); if (a === 'addREM') return addLine({ t: 'REM', txt: '' });
  if (!L) return; if (a === 'live') { if (!S.live) { const j = jOf(L.p); if (j) { S.j = j; pose(); drawJog(1); } if (S.giz === 'off') S.giz = 'move'; } S.live = !S.live; gzUp(); return drawProg(); }
  if (a === 'touch') { P.pos[L.p] = curPos(); say(`P[${L.p}] betanítva`, 'ok'); drawPoints(); } else if (a === 'goto') { const j = jOf(L.p); if (!j) return say(`P[${L.p}] ${P.pos[L.p] ? 'nem érhető el' : 'nincs betanítva'}`, 'err'); S.j = j; pose(); drawJog(1); } else if (a === 'kind') { L.t = L.t === 'J' ? 'L' : 'J'; L.v = L.t === 'J' ? 100 : 500; }
  else if (a === 'del') { P.lines.splice(S.sel, 1); S.sel = Math.min(S.sel, P.lines.length - 1); } else if (a === 'up' && S.sel > 0) { P.lines.splice(S.sel - 1, 0, P.lines.splice(S.sel, 1)[0]); S.sel--; } else if (a === 'down' && S.sel < P.lines.length - 1) { P.lines.splice(S.sel + 1, 0, P.lines.splice(S.sel, 1)[0]); S.sel++; } save(); drawProg(); };
$('#p-prg').addEventListener('change', e => { const t = e.target; if (t.dataset.a === 'ovr') { S.ovr = +t.value; return; } const k = t.dataset.e, L = P.lines[S.sel]; if (!k || !L) return;
  if (k === 'expr') { const x = t.value.replace(/\s/g, '').toUpperCase().match(/^(R\[\d+\]|-?[\d.]+)(?:([+\-*\/])(R\[\d+\]|-?[\d.]+))?$/); if (!x) { say('Így add meg: R[1]+1 vagy 5', 'err'); return drawProg(); } L.a = x[1]; L.op = x[2] || ''; L.b = x[3] || ''; }
  else if (k === 'cnt') L.cnt = t.value === '' ? null : +t.value; else if (k === 'txt' || k === 'cmp') L[k] = t.value.replace(/;/g, ''); else L[k] = Math.max(+t.min || 0, +t.value || 0); save(); drawProg(); });
$('#p-fil').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'exp') { const blob = new Blob([toLS(P.name, P.lines, P.pos)], { type: 'text/plain' }), u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = (P.name || 'HGWS').toUpperCase().replace(/[^A-Z0-9_]/g, '_') + '.LS'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); say('Exportálva', 'ok'); }
  else if (a === 'imp') $('#impF').click(); else if (a === 'demo') { stopRun(); resetCell(); demo(); say('Demóprogram betöltve', 'ok'); }
  else if (a === 'new') { if (b.dataset.sure) { stopRun(); P = { name: 'PROG1', lines: [], pos: {} }; S.sel = -1; save(); drawProg(); drawFile(); drawPoints(); } else { b.dataset.sure = 1; b.textContent = 'Biztos? Kattints újra'; } } };
$('#p-fil').addEventListener('change', async e => { const t = e.target; if (t.dataset.e === 'name') { P.name = t.value.trim() || 'PROG1'; return save(); } if (t.id !== 'impF' || !t.files[0]) return; try { const r = fromLS(await t.files[0].text()); if (!r.lines.length) return say('Nem találtam programsorokat a fájlban', 'err'); stopRun(); P = { name: r.name, lines: r.lines, pos: r.pos }; S.sel = -1; save(); drawProg(); drawFile(); drawPoints(); say(`Betöltve: ${r.lines.length} sor, ${Object.keys(r.pos).length} pont` + (r.skipped ? ` · ${r.skipped} sort nem ismerek, futáskor kimarad` : ''), r.skipped ? '' : 'ok'); } catch (err) { say('A fájl nem olvasható', 'err'); } t.value = ''; });

/* kamera: húzás = forgatás, görgő / csippentés = közelítés, jobb gomb vagy két ujj = eltolás */
const O = { th: -.9, ph: 1.05, d: 3.4, t: new THREE.Vector3(.35, .05, 0) }, ptr = new Map(); let pinch = 0;
function camUp() { gzUp(); const s = Math.sin(O.ph), c = Math.cos(O.ph); cam.position.set(O.t.x + O.d * s * Math.sin(O.th), O.t.y + O.d * c, O.t.z + O.d * s * Math.cos(O.th)); cam.lookAt(O.t); }
const rayc = new THREE.Raycaster(), AX3 = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)], m3 = (a, b) => a.map((r, i) => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j])); let gd = null;
const rayOf = e => { const r = cv.getBoundingClientRect(); rayc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam); return rayc.ray; };
function gzParam(ray, G) { const n = AX3[G.ax]; if (G.k === 'move') { const w0 = ray.origin.clone().sub(G.o), b = ray.direction.dot(n), d = ray.direction.dot(w0), e2 = n.dot(w0), den = 1 - b * b; return den < 1e-5 ? null : (e2 - b * d) / den; }
  const den = ray.direction.dot(n); if (Math.abs(den) < 1e-4) return null; const t = G.o.clone().sub(ray.origin).dot(n) / den, p = ray.origin.clone().addScaledVector(ray.direction, t).sub(G.o); return Math.atan2(p.dot(G.v), p.dot(G.u)); }
function gzDown(e) { if (!GZ.visible || e.button === 2) return false; const ray = rayOf(e), hit = rayc.intersectObjects(gzPick.filter(m => m.visible), false)[0]; if (!hit) return false; const { ax, k } = hit.object.userData, o = new THREE.Vector3(); GZ.getWorldPosition(o); const n = AX3[ax], u = new THREE.Vector3().crossVectors(n, Math.abs(n.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), v = new THREE.Vector3().crossVectors(n, u);
  gd = { ax, k, o, u, v, pos: F.pos.slice(), M: F.M.map(r => r.slice()), id: e.pointerId }; gd.t0 = gzParam(ray, gd); if (gd.t0 == null) { gd = null; return false; } cv.setPointerCapture(e.pointerId); return true; }
function gzMove(e) { const t = gzParam(rayOf(e), gd); if (t == null) return; let d = t - gd.t0, pos = gd.pos.slice(), M = gd.M; if (gd.k === 'move') pos[gd.ax] += d * 1000; else { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const a = d * 180 / Math.PI; M = m3(wpr2m(gd.ax === 0 ? a : 0, gd.ax === 1 ? a : 0, gd.ax === 2 ? a : 0), gd.M); }
  const j = ik(pos, M, S.j); for (const v of gzVis) v.mt.opacity = j ? 1 : .35; if (!j) return say('Nem érhető el', 'err'); say(''); S.j = j; pose(); trAdd(F.pos); drawJog(1); }
function gzEnd() { gd = null; for (const v of gzVis) v.mt.opacity = 1; const L = P.lines[S.sel]; if (S.live && L && (L.t === 'J' || L.t === 'L')) { P.pos[L.p] = curPos(); save(); drawPoints(); say(`P[${L.p}] betanítva`, 'ok'); } }
cv.addEventListener('pointerdown', e => { if (!ptr.size && gzDown(e)) return; ptr.set(e.pointerId, [e.clientX, e.clientY, e.button]); cv.setPointerCapture(e.pointerId); pinch = 0; });
cv.addEventListener('pointermove', e => { if (gd && gd.id === e.pointerId) return gzMove(e); const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
  if (ptr.size >= 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) O.d = Math.max(1, Math.min(9, O.d * pinch / d)); pinch = d; pan(dx / 2, dy / 2); }
  else if (p[2] === 2 || e.shiftKey) pan(dx, dy); else { O.th -= dx * .006; O.ph = Math.max(.15, Math.min(1.5, O.ph - dy * .006)); } camUp(); });
const pan = (dx, dy) => { const r = new THREE.Vector3().setFromMatrixColumn(cam.matrix, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrix, 1), k = O.d * .0012; O.t.addScaledVector(r, -dx * k).addScaledVector(u, dy * k); };
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { if (gd && gd.id === e.pointerId) return gzEnd(); ptr.delete(e.pointerId); pinch = 0; });
cv.addEventListener('wheel', e => { e.preventDefault(); O.d = Math.max(1, Math.min(9, O.d * (e.deltaY > 0 ? 1.1 : .9))); camUp(); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
function resize() { const v = $('#view'), w = v.clientWidth, h = v.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);

/* ---------- indulás ---------- */
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.lines)) P = { name: s.name || 'PROG1', lines: s.lines, pos: s.pos || {} }; } catch (e) {}
if (!P.lines.length && !Object.keys(P.pos).length) demo();
resize(); camUp(); pose(); drawJog(); drawProg(); drawFile(); drawPoints();
let last = performance.now(); (function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; tick(dt); ren.render(scene, cam); requestAnimationFrame(loop); })(last);
if (location.hostname === 'localhost') window.__RS = { S, get P() { return P; }, fk, ik, boxes, startRun, tick, pose, scr: p => { const v = new THREE.Vector3(mm(p[0]), mm(p[1]), mm(p[2])); W.localToWorld(v); v.project(cam); const r = cv.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; } };
