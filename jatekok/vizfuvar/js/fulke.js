/* Vezetőfülke belülről: műszerfal valódi 3D órákkal (mozgó mutatók), kormány, A-oszlopok, tető, ajtók, tükrök, ablaktörlők, ülések, váltókar, középkonzol, napellenző,
   képernyő (navigáció, rakomány, rádió, óra). Három stílus: régi autó, modern, régi teherautó; harcjárműnél nyitott búvónyílás.
   Mindent a vezető szeméhez (E) és a fülke szélességéhez (W) viszonyítva rak le; csak fülkenézetben látszik. */
import * as THREE from 'three';

const TEX = new Map();
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .75, metalness: 0, ...o });
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function rbox(w, h, d, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: Math.min(.012, r * .5), bevelThickness: .01, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -d / 2); return g; }
const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
/* rúd két pont között */
function rud(p, a, b, r, m) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m);
  o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); p.add(o); return o; }
/* lap két pont között vastagsággal (oszlop, keret) */
function lec(p, a, b, w, t, m) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = new THREE.Mesh(box(w, d.length(), t), m);
  o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); p.add(o); return o; }

/* óralap (vászon): skála, számok, felirat; a mutató külön 3D test */
function oralap(stilus, max, lepes, felirat, piros, kicsi) { const k = [stilus, max, lepes, felirat, piros, kicsi].join(); if (TEX.has(k)) return TEX.get(k);
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), R = S / 2, retro = stilus === 'retro';
  const hatter = retro ? '#efe5cc' : '#0b0c0e', tinta = retro ? '#1d1a16' : '#f2f2ee'; x.fillStyle = retro ? '#b9b3a6' : '#202226'; x.beginPath(); x.arc(R, R, R, 0, 7); x.fill();
  const g = x.createRadialGradient(R, R * .8, 4, R, R, R * .95); g.addColorStop(0, retro ? '#f7efdb' : '#17191d'); g.addColorStop(1, hatter); x.fillStyle = g; x.beginPath(); x.arc(R, R, R * .93, 0, 7); x.fill();
  const a0 = Math.PI * .75, a1 = Math.PI * 2.25, n = Math.round(max / lepes);
  if (piros) { x.strokeStyle = '#c8281e'; x.lineWidth = R * .07; x.beginPath(); x.arc(R, R, R * .8, a0 + (a1 - a0) * piros, a1); x.stroke(); }
  for (let i = 0; i <= n * 2; i++) { const a = a0 + (a1 - a0) * i / (n * 2), f = i % 2 === 0, r1 = R * .86, r0 = R * (f ? .72 : .79); x.strokeStyle = tinta; x.lineWidth = f ? R * .035 : R * .018; x.beginPath(); x.moveTo(R + Math.cos(a) * r0, R + Math.sin(a) * r0); x.lineTo(R + Math.cos(a) * r1, R + Math.sin(a) * r1); x.stroke();
    if (f && !kicsi) { x.fillStyle = tinta; x.font = `700 ${R * .17}px Inter, Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; const v = i / 2 * lepes; x.fillText(max >= 1000 ? Math.round(v / 1000) : v, R + Math.cos(a) * R * .57, R + Math.sin(a) * R * .57); } }
  x.fillStyle = retro ? '#7a6a52' : '#9aa3ad'; x.font = `600 ${R * (kicsi ? .22 : .12)}px Inter, Arial`; x.textAlign = 'center'; x.fillText(felirat, R, R * (kicsi ? 1.45 : 1.42));
  if (retro && !kicsi) { x.font = `italic 700 ${R * .1}px Georgia, serif`; x.fillText('HGWS', R, R * .66); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX.set(k, t); return t; }

/* egy kerek óra: lap + üveg-perem + mutató; ertek(v) állítja (0..1 a skálán) */
function ora(p, stilus, r, max, lepes, felirat, piros, kicsi, keret) { const g = new THREE.Group(); p.add(g); const lap = oralap(stilus, max, lepes, felirat, piros, kicsi), lapM = new THREE.MeshStandardMaterial({ map: lap, emissiveMap: lap, emissive: 0xffffff, emissiveIntensity: 0, roughness: .6 });
  add(g, new THREE.CircleGeometry(r, 40), lapM); const perem = add(g, new THREE.TorusGeometry(r * 1.02, r * .07, 8, 40), keret); perem.position.z = .004;
  const mut = new THREE.Group(); mut.position.z = .006; g.add(mut); add(mut, box(r * .05, r * .82, .004), new THREE.MeshBasicMaterial({ color: stilus === 'retro' ? 0x1a1a1a : 0xff3b1f })).position.y = r * .34; add(mut, new THREE.CircleGeometry(r * .12, 16), mat(0x1a1a1a, { metalness: .6, roughness: .3 })).position.z = .002;
  const a0 = Math.PI * .75, a1 = Math.PI * 2.25; let ak = 0; g.userData = { lapM, ertek(v, dt = 1) { const c = Math.max(0, Math.min(1.02, v)); ak += (c - ak) * Math.min(1, dt * 9); mut.rotation.z = -(a0 + (a1 - a0) * ak) + Math.PI / 2 * 3 - Math.PI * 2; } };
  // a vászon y-tengelye lefelé mutat, a 3D-é felfelé: a mutató szöge (óramutató járásával egyező) → −szög a Z körül
  g.userData.ertek = (v, dt = 1) => { const c = Math.max(0, Math.min(1.02, v)); ak += (c - ak) * Math.min(1, dt * 9); const a = a0 + (a1 - a0) * ak; mut.rotation.z = -a - Math.PI / 2; };
  return g; }

/* képernyő: navigáció, rakomány, rádió, óra */
function kepernyo(p, w, h, stilus) { const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * h / w); const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = add(p, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .85, roughness: .35 }));
  let utolso = '';
  m.userData.rajzol = s => { const kulcs = [Math.round((s.navA ?? 9) * 20), s.navD, s.cargo, s.radio, s.ora, s.fuel < .12].join(); if (kulcs === utolso) return; utolso = kulcs; const W = c.width, H = c.height;
    const retro = stilus === 'retro'; x.fillStyle = retro ? '#cfd9c0' : '#0d1620'; x.fillRect(0, 0, W, H); x.fillStyle = retro ? '#26301e' : '#e8f1f8';
    // nyíl és távolság
    const cx = W * .27, cy = H * .5, r = H * .34; x.strokeStyle = retro ? '#5b6650' : '#2a3a4a'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
    if (s.navA !== null && s.navA !== undefined) { x.save(); x.translate(cx, cy); x.rotate(s.navA); x.fillStyle = retro ? '#26301e' : '#41b0ff'; x.beginPath(); x.moveTo(0, -r * .85); x.lineTo(r * .42, r * .25); x.lineTo(0, 0); x.lineTo(-r * .42, r * .25); x.closePath(); x.fill(); x.restore(); }
    x.font = `700 ${H * .16}px Inter, Arial`; x.textAlign = 'center'; x.fillText(s.navD || '—', cx, H * .95);
    x.textAlign = 'left'; x.font = `700 ${H * .2}px "DejaVu Sans Mono", monospace`; x.fillText(s.cargo, W * .52, H * .3);
    x.font = `600 ${H * .1}px Inter, Arial`; x.fillStyle = retro ? '#4b5640' : '#8fb3cc'; x.fillText(s.radio ? '♪ ' + s.radio : 'RÁDIÓ KI', W * .52, H * .55); x.fillText(s.ora || '', W * .52, H * .76);
    if (s.fuel < .12) { x.fillStyle = '#ff9b1e'; x.fillText('⛽ TANKOLNI KELL', W * .52, H * .94); }
    t.needsUpdate = true; };
  return m; }

/* a fülke: o.g-be épül, o.muszer.frissit(s, dt) frissíti; s: { kmh, rpm, fuel, temp, gearT, cargo, navA, navD, radio, ora, indL, indR, blink, lights, hand, steer, nap } */
export function epitFulke(o, J, E, W, stilus, op = {}) {
  const g = new THREE.Group(); g.name = 'fulke'; o.g.add(g); g.visible = false; const [ex, ey, ez] = E, auto = !op.nagy && stilus !== 'teher' && stilus !== 'harci', hw = W / 2;
  const retro = stilus === 'retro' || stilus === 'teher', szin = op.szin || 0x6b6f72;
  const P = { dash: retro ? (stilus === 'teher' ? mat(0x3d4840, { roughness: .55, metalness: .25 }) : mat(0x2a2623, { roughness: .8 })) : mat(0x2c2f33, { roughness: .85 }),
    fekete: mat(0x141516, { roughness: .6 }), krom: mat(0xd8dadc, { metalness: .9, roughness: .2 }), karpit: mat(retro ? 0x5a4a3c : 0x2a2c30, { roughness: .95 }), tet: mat(retro ? 0xb9ae98 : 0x48494c, { roughness: .95 }),
    fest: mat(szin, { roughness: .45, metalness: .3 }), uveg: new THREE.MeshStandardMaterial({ color: 0x9cc4d8, transparent: true, opacity: .07, roughness: .05, metalness: .2, depthWrite: false }), tukor: new THREE.MeshStandardMaterial({ color: 0xb8c8d6, metalness: .85, roughness: .12 }) };
  if (stilus === 'harci') return harci(o, g, E, W, P);
  const dTop = ey - (auto ? .36 : .42), dFront = ez - (auto ? 1.0 : .9), dRear = ez - (auto ? .62 : .6), fl = ey - (auto ? 1.08 : 1.35), roof = ey + (auto ? .2 : .32), oszlopZ = dFront + (auto ? .55 : .1), bZ = ez + (auto ? .55 : .7);
  // műszerfal: lekerekített tömb + a vezető előtti óraház
  const D = dRear - dFront; add(g, rbox(W * .98, .2, D, .06), P.dash, 0, dTop - .1, dFront + D / 2).rotation.x = Math.PI / 2 * 0;
  add(g, rbox(W * .98, .55, .12, .04), P.dash, 0, dTop - .38, dRear - .06);   // alsó rész a térd előtt
  // órák a vezető előtt, a szem felé fordítva; mögöttük hátlap, fölöttük ellenző
  const lap = new THREE.Group(); lap.position.set(ex, dTop + .07, dRear + .02); lap.lookAt(ex, ey, ez); g.add(lap); const hw2 = auto ? .25 : .32;
  add(lap, rbox(hw2 * 2, .19, .03, .05), P.dash, 0, 0, -.03); const ell = add(lap, rbox(hw2 * 2 + .04, .03, .13, .015), P.dash, 0, .105, .035); ell.rotation.x = .25; const keret = retro ? P.krom : mat(0x3a3d42, { metalness: .4, roughness: .4 });
  const vmax = Math.max(60, Math.ceil(J.vmax * 1.12 / 20) * 20), piros = J.m && J.m.piros ? Math.ceil(J.m.piros / 1000) * 1000 : 6000, orak = [];
  const kis = auto ? .052 : .05, nagy = auto ? .075 : .068;
  if (stilus === 'retro') { orak.push(['kmh', ora(lap, 'retro', nagy * 1.15, vmax, vmax > 140 ? 20 : 10, 'km/h'), vmax]); orak.at(-1)[1].position.set(-.07, 0, 0); orak.push(['fuel', ora(lap, 'retro', kis * .75, 1, .25, 'BENZIN', 0, true), 1]); orak.at(-1)[1].position.set(.075, .025, 0); orak.push(['temp', ora(lap, 'retro', kis * .6, 1, .25, '°C', .85, true), 1]); orak.at(-1)[1].position.set(.16, -.03, 0); }
  else { orak.push(['kmh', ora(lap, stilus, nagy, vmax, vmax > 140 ? 20 : 10, 'km/h'), vmax]); orak.at(-1)[1].position.set(-.09, 0, 0); orak.push(['rpm', ora(lap, stilus, nagy * .92, piros, 1000, '×1000/min', (J.m && J.m.piros ? J.m.piros * .93 : 5000) / piros), piros]); orak.at(-1)[1].position.set(.085, 0, 0);
    orak.push(['fuel', ora(lap, stilus, kis * .6, 1, .5, '⛽', 0, true), 1]); orak.at(-1)[1].position.set(0, -.055, 0); if (!auto) { orak.push(['lev', ora(lap, stilus, kis * .6, 10, 2, 'bar', 0, true), 10]); orak.at(-1)[1].position.set(-.2, -.02, 0); orak.push(['temp', ora(lap, stilus, kis * .6, 1, .25, '°C', .85, true), 1]); orak.at(-1)[1].position.set(.2, -.02, 0); } }
  // visszajelző lámpák az órák fölött
  const jelek = {}; [['indL', -.12, 0x39e86a], ['lights', -.04, 0x3d8bff], ['hand', .04, 0xff3a2a], ['fuelLo', .1, 0xffa21e], ['indR', .16, 0x39e86a]].forEach(([k, x, c]) => { const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: 0 }); add(lap, new THREE.CircleGeometry(.008, 10), m, x - .02, .085, .003); jelek[k] = m; });
  // képernyő / GPS: modernben a középkonzolon, régiben a szélvédő alján tartón
  const kep = retro ? (() => { const t = new THREE.Group(); t.position.set(ex + (auto ? .42 : .55), dTop + .12, dFront + .18); t.lookAt(ex, ey, ez); g.add(t); add(t, rbox(.17, .11, .025, .012), P.fekete).position.z = -.014; rud(g, [t.position.x, dTop, t.position.z + .02], [t.position.x, t.position.y - .05, t.position.z], .008, P.fekete); return kepernyo(t, .15, .095, 'retro'); })()
    : (() => { const t = new THREE.Group(); t.position.set(op.kozep ? 0 : ex + .38, dTop - .02, dRear - .1); t.lookAt(ex, ey, ez); g.add(t); add(t, rbox(.24, .15, .02, .015), P.fekete).position.z = -.012; return kepernyo(t, .22, .13, stilus); })();
  // kormány: abroncs + küllők + agy; a d csoport forog
  const kr = op.kr || (auto ? .19 : stilus === 'teher' ? .25 : .23), kor = new THREE.Group(); kor.position.set(ex, dTop - .02 + (auto ? 0 : .02), dRear + (auto ? .2 : .24)); kor.lookAt(ex, ey + (auto ? .55 : 1.6), ez + (auto ? 1.1 : .5)); g.add(kor);
  const forg = new THREE.Group(); kor.add(forg); const abr = mat(retro ? 0x1b1a18 : 0x232427, { roughness: retro ? .35 : .8 });
  add(forg, new THREE.TorusGeometry(kr, retro ? .013 : .019, 10, 36), abr); add(forg, new THREE.CylinderGeometry(.05, .06, .05, 18).rotateX(Math.PI / 2), retro ? P.krom : P.fekete);
  const kullok = retro ? (stilus === 'teher' ? [0, Math.PI / 2, Math.PI, Math.PI * 1.5] : [Math.PI * .1, Math.PI * .9]) : [Math.PI * 0, Math.PI, Math.PI * 1.5];
  for (const a of kullok) rud(forg, [Math.cos(a) * .045, Math.sin(a) * .045, 0], [Math.cos(a) * kr * .95, Math.sin(a) * kr * .95 - (retro ? 0 : .01), retro ? .0 : -.01], retro ? .007 : .014, retro ? P.krom : abr);
  if (!retro) add(forg, rbox(.1, .075, .03, .02), mat(0x2b2d31, { roughness: .6 }), 0, -.005, -.01);
  rud(g, [kor.position.x, kor.position.y, kor.position.z], [ex, dTop - .3, dRear - .1], .03, P.fekete);   // kormányoszlop
  // oszlopok, tető, keret
  for (const s of [-1, 1]) { lec(g, [s * hw * .97, dTop, dFront], [s * hw * .92, roof, oszlopZ], .07, .06, auto ? P.karpit : P.fest);   // A-oszlop
    lec(g, [s * hw, fl, bZ], [s * hw * .95, roof, bZ], .12, .06, P.karpit);   // B-oszlop
    add(g, box(.05, ey - .3 - fl, bZ - dFront), P.karpit, s * hw, (ey - .3 + fl) / 2, (bZ + dFront) / 2);   // ajtókárpit
    add(g, box(.06, .05, bZ - dFront - .1), P.fekete, s * (hw - .03), ey - .3, (bZ + dFront) / 2 + .05);   // ablakpárkány
    add(g, box(.035, .045, .14), P.krom, s * (hw - .06), ey - .45, dRear + .3);   // kilincs
    add(g, box(.04, .05, bZ - oszlopZ), P.karpit, s * hw * .95, roof - .02, (bZ + oszlopZ) / 2);   // tetőkeret oldalt
    // visszapillantó tükör kívül
    const tx = s * (hw + (auto ? .16 : .26)), ty = ey - (auto ? .14 : .02), tz = dFront + (auto ? .12 : .08); rud(g, [s * hw * .97, ty - (auto ? .02 : .2), tz + .02], [tx, ty, tz], .012, P.fekete);
    const tk = new THREE.Group(); tk.position.set(tx, ty, tz); tk.lookAt(ex, ey, ez + 1.6); g.add(tk); add(tk, rbox(auto ? .17 : .2, auto ? .1 : .36, .04, .02), P.fekete).position.z = -.022; add(tk, new THREE.PlaneGeometry(auto ? .15 : .18, auto ? .08 : .33), P.tukor);
    // napellenző
    const nap = add(g, rbox(.36, .15, .02, .02), P.tet, s * hw * .45, roof - .045, oszlopZ + .1); nap.rotation.x = Math.PI / 2 - .12; }
  add(g, box(W * .98, .035, bZ - oszlopZ + .4), P.tet, 0, roof, (bZ + oszlopZ) / 2 + .2);   // tetőkárpit
  add(g, box(W * .96, .08, .07), P.karpit, 0, roof - .03, oszlopZ);   // szélvédő felső kerete
  add(g, box(W, .05, .06), P.dash, 0, dTop + .01, dFront + .01);   // szélvédő alsó pereme
  { const a = new THREE.Vector3(0, dTop, dFront), b = new THREE.Vector3(0, roof, oszlopZ), d = b.clone().sub(a), sz = add(g, new THREE.PlaneGeometry(W * .94, d.length()), P.uveg); sz.position.copy(a).addScaledVector(d, .5); sz.rotation.x = -Math.atan2(d.z, d.y); }   // szélvédő üveg (alig látszó tükröződés)
  // belső tükör, illatosító
  const bt = new THREE.Group(); bt.position.set(0, roof - .12, oszlopZ + .12); bt.lookAt(ex * .4, ey, ez + 2.5); g.add(bt); add(bt, rbox(.24, .07, .03, .02), P.fekete).position.z = -.016; add(bt, new THREE.PlaneGeometry(.22, .055), P.tukor); rud(g, [0, roof - .03, oszlopZ + .1], [0, roof - .1, oszlopZ + .12], .008, P.fekete);
  const illat = new THREE.Group(); illat.position.set(.05, roof - .16, oszlopZ + .08); g.add(illat); rud(illat, [0, 0, 0], [0, -.08, 0], .002, mat(0xdddddd)); const csepp = add(illat, new THREE.SphereGeometry(.016, 12, 10), mat(0x2b8fd9, { roughness: .4 }), 0, -.11, 0); csepp.scale.set(.75, 1.15, .25);
  // ablaktörlők a szélvédő alján (kívül)
  for (const s of [-1, 1]) { const tr = new THREE.Group(); tr.position.set(s * W * .2 - .1, dTop + .03, dFront - .04); tr.rotation.z = s > 0 ? .18 : .1; g.add(tr); add(tr, box(W * .36, .012, .012), P.fekete, W * .18, 0, 0); }
  // ülések, középkonzol, váltókar, padló
  for (const s of op.kozep ? [0] : [-1, 1]) { const sx = op.kozep ? 0 : (s < 0 ? ex : -ex), ul = mat(retro ? 0x6a5844 : 0x303237, { roughness: .95 });
    add(g, rbox(.5, .14, .5, .05), ul, sx, ey - .62, ez + .14); const tm = add(g, rbox(.5, .72, .12, .06), ul, sx, ey - .2, ez + .5); tm.rotation.x = -.18; add(g, rbox(.28, .2, .1, .05), ul, sx, ey + .25, ez + .58).rotation.x = -.1; }
  if (!op.kozep) { add(g, box(.22, .24, .7), P.dash, 0, fl + .12, dRear + .25); const kar = new THREE.Group(); kar.position.set(ex > 0 ? -.05 : .05, fl + .26, dRear + .32); g.add(kar); rud(kar, [0, 0, 0], [0, .22, .03], .009, P.krom); add(kar, new THREE.SphereGeometry(.03, 14, 10), mat(0x1b1a18, { roughness: .3 }), 0, .23, .035); }
  add(g, box(W, .03, bZ - dFront + .3), mat(0x1c1b1a, { roughness: 1 }), 0, fl, (bZ + dFront) / 2 + .15);
  // HGWS matrica a műszerfalon
  { const c = document.createElement('canvas'); c.width = 128; c.height = 40; const x = c.getContext('2d'); x.fillStyle = '#1e6fb8'; x.fillRect(0, 0, 128, 40); x.fillStyle = '#fff'; x.font = '900 24px Inter, Arial'; x.textAlign = 'center'; x.fillText('HGWS', 64, 29); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = add(g, new THREE.PlaneGeometry(.09, .028), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), -ex * .6, dTop + .001, dFront + .2); m.rotation.x = -Math.PI / 2; }
  // frissítés
  let ido = 0;
  o.muszer = { g, frissit(s, dt) { ido -= dt; for (const [k, gr, mx] of orak) { const v = k === 'kmh' ? s.kmh / mx : k === 'rpm' ? s.rpm / mx : k === 'fuel' ? s.fuel : k === 'lev' ? (s.lev ?? 8) / mx : (s.temp ?? .5); gr.userData.ertek(v, dt); gr.userData.lapM.emissiveIntensity = s.lights || s.nap < .3 ? .55 : 0; }
    jelek.indL.emissiveIntensity = s.indL && s.blink ? 2 : 0; jelek.indR.emissiveIntensity = s.indR && s.blink ? 2 : 0; jelek.lights.emissiveIntensity = s.lights ? 1.5 : 0; jelek.hand.emissiveIntensity = s.hand ? 1.5 : 0; jelek.fuelLo.emissiveIntensity = s.fuel < .12 ? 1.5 : 0;
    forg.rotation.z = (s.steer || 0) * (auto ? 2.6 : 3.4); if (ido <= 0) { ido = .25; kep.userData.rajzol(s); } } };
  o.szem = [ex, ey, ez]; o.fulkeDoboz = [-hw * .97, hw * .97, fl - .05, roof - .04, dFront - .12, bZ + .25]; return g; }

/* harcjármű: a parancsnok a búvónyílásból néz ki – nyílásperem, fedél, periszkópok, kis műszertábla */
function harci(o, g, E, W, P) { const [ex, ey, ez] = E, zold = mat(0x4b5a3a, { roughness: .8, metalness: .2 });
  const perem = add(g, new THREE.TorusGeometry(.38, .05, 10, 30), zold, ex, ey - .55, ez); perem.rotation.x = Math.PI / 2;
  const fedel = new THREE.Group(); fedel.position.set(ex, ey - .5, ez + .38); fedel.rotation.x = -1.9; g.add(fedel); add(fedel, new THREE.CylinderGeometry(.38, .38, .05, 24), zold, 0, 0, -.38).rotation.x = Math.PI / 2;
  for (const a of [-.6, 0, .6]) { const p = add(g, box(.16, .1, .08), zold, ex + Math.sin(a) * .5, ey - .5, ez - Math.cos(a) * .5); p.rotation.y = -a; }
  const tab = new THREE.Group(); tab.position.set(ex + .32, ey - .62, ez - .3); tab.lookAt(ex, ey, ez); g.add(tab); add(tab, rbox(.26, .14, .02, .01), P.fekete).position.z = -.012;
  const orak = [['kmh', ora(tab, 'teher', .045, 80, 20, 'km/h'), 80], ['fuel', ora(tab, 'teher', .03, 1, .5, '⛽', 0, true), 1]]; orak[0][1].position.x = -.06; orak[1][1].position.x = .07;
  o.muszer = { g, frissit(s, dt) { for (const [k, gr, mx] of orak) gr.userData.ertek(k === 'kmh' ? s.kmh / mx : s.fuel, dt); } }; o.szem = [ex, ey, ez]; return g; }
