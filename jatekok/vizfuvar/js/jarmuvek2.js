/* HGWS Vízfuvar – a további járművek kódból épített modelljei (személyautók, furgonok, teherautók, busz, vontatók, traktorok, kétéltű, tank)
   és a pótkocsik. A felület ugyanaz, mint a jarmuvek.js-ben: { g, kerek[], kormany, szem, kulso, ballonHely[], fenyek{…} }, orr −Z, a talaj y = 0.
   A kerekek a fizika sorrendjében (bal első, jobb első, bal hátsó, jobb hátsó); egy kerékcsoportban több gumi is lehet (iker- és tandemkerék),
   ezek a userData.forg listában forognak. */
import * as THREE from 'three';
import { M, FEST, KROM, GUMI, UVEG, LAMPA, hull, lathe, add, tube, rbox, kerek, logo, tabla } from './modellkit.js?v=202612120916';

const FEK = () => M(0x1a1b1d, { roughness: .6 }), SOTET = () => M(0x2a2c2f, { roughness: .5 }), MUA = () => M(0x23262b, { roughness: .75 }), ALVAZ = () => M(0x202326, { roughness: .6, metalness: .4 });
const INOX = () => M(0xd4dae0, { roughness: .16, metalness: .92, envMapIntensity: 1.3 }), FELNI = () => M(0xc9ccd0, { metalness: .8, roughness: .3 }), TFELNI = () => M(0x8c9096, { metalness: .6, roughness: .45 });
const ARANY = () => M(0xffc93c, { metalness: 1, roughness: .16, envMapIntensity: 1.6 });

function ures() { return { g: new THREE.Group(), kerek: [], fenyek: { elso: [], hatso: [], fek: [], index: [] }, ballonHely: [], ballonok: [] }; }

/* ---------------- közös részek ---------------- */
/* négy kerékcsoport a fizika helyein; opció: iker (ikerkerék hátul), elsoR (kisebb első kerék, traktor), felni, kullok */
export function kerekek(o, J, op = {}) { const r = J.kerekR, tr = J.nyomtav / 2, wb = J.tengelytav / 2, w = op.w || r * .62;
  for (const [x, z, front] of [[-tr, -wb, 1], [tr, -wb, 1], [-tr, wb, 0], [tr, wb, 0]]) {
    const p = new THREE.Group(); p.position.set(x, r, z); o.g.add(p); const subs = [], rr = front && op.elsoR ? op.elsoR : (!front && op.hatsoR ? op.hatsoR : r), ww = front && op.elsoW ? op.elsoW : (!front && op.hatsoW ? op.hatsoW : w);
    const zs = !front && J.tandem ? [-J.tandem / 2, J.tandem / 2] : [0], xs = !front && op.iker ? [-ww * .52, ww * .52] : [0];
    for (const dz of zs) for (const dx of xs) { const s = new THREE.Group(); s.position.set(dx * Math.sign(x), rr - r, dz); p.add(s); kerek(s, rr, ww, op.felni || FELNI(), op.kullok || 0);
      if (op.agy) add(s, new THREE.CylinderGeometry(rr * .2, rr * .24, ww * .9, 10).rotateZ(Math.PI / 2), op.agy); subs.push(s); }
    p.userData.forg = subs; o.kerek.push(p); } }
// kerékjárat-árnyék a karosszéria oldalán
function ivek(g, J, W, y0 = 0, op = {}) { const r = J.kerekR * 1.18, wb = J.tengelytav / 2, f = FEK();
  for (const s of [-1, 1]) for (const z of [-wb, wb]) { const zz = !op.elol && z > 0 && J.tandem ? [z - J.tandem / 2, z + J.tandem / 2] : [z];
    for (const z2 of zz) add(g, new THREE.CircleGeometry(r, 20, 0, Math.PI), f, s * (W / 2 + .004), J.kerekR + y0, z2, 0, s * Math.PI / 2, 0); } }
function elsoL(o, g, x, y, z, r = .085, kor = true, w = .26, h = .14) { if (kor) { add(g, new THREE.CylinderGeometry(r * 1.2, r * 1.2, .04, 20).rotateX(Math.PI / 2), KROM(), x, y, z + .01); o.fenyek.elso.push(add(g, new THREE.CircleGeometry(r, 20), LAMPA(0xfff7e2, 0), x, y, z - .015, 0, Math.PI, 0)); }
  else { add(g, new THREE.BoxGeometry(w + .03, h + .03, .03), SOTET(), x, y, z + .012); o.fenyek.elso.push(add(g, new THREE.PlaneGeometry(w, h), LAMPA(0xfff7e2, 0), x, y, z - .006, 0, Math.PI, 0)); } }
function hatsoL(o, g, x, y, z, w = .16, h = .12) { const t = add(g, new THREE.BoxGeometry(w, h, .03), LAMPA(0xb01010, .15), x, y, z); o.fenyek.hatso.push(t); o.fenyek.fek.push(t); }
function indexL(o, g, x, y, z, s, w = .08) { const ix = add(g, new THREE.BoxGeometry(w, .05, .03), LAMPA(0xffa020, 0), x, y, z); ix.userData.s = s; o.fenyek.index.push(ix); }
function tukor(g, x, y, z, s, nagy) { const k = nagy ? 2.6 : 1; tube(g, [x - s * .02, y - .05 * k, z + .04], [x + s * .08 * k, y, z], .012 * k, FEK()); add(g, rbox(.04 * k, (nagy ? .3 : .07) * k / (nagy ? 2.6 : 1), .1 * k, .01), FEK(), x + s * .1 * k, y, z);
  add(g, new THREE.PlaneGeometry(.08 * k, (nagy ? .28 : .06)), M(0xbfd3df, { metalness: .9, roughness: .05 }), x + s * .1 * k, y, z + .052 * k); }
function rendszam(g, z, y, hatul = true) { add(g, new THREE.BoxGeometry(.52, .11, .01), M(0xf3f1ea), 0, y, z, 0, hatul ? 0 : Math.PI, 0); add(g, new THREE.BoxGeometry(.04, .09, .012), M(0x2a4fa0), -.23, y, z + (hatul ? .002 : -.002)); }
/* vezetőfülke belseje: műszerfal, kormány, ülés; a nézőpontot is beállítja */
function belso(o, g, x, y, z, W, op = {}) { const muf = M(0x2e2a26, { roughness: .7 }); add(g, rbox(W * .86, .16, .36, .04), muf, 0, y, z);
  const kor = new THREE.Group(); kor.position.set(x, y + .12, z + .22); kor.rotation.x = -(op.dolt ?? .55); g.add(kor); const kr = op.kr || .19;
  add(kor, new THREE.TorusGeometry(kr, .016, 8, 28), M(0x1c1a18, { roughness: .5 })); tube(kor, [0, 0, 0], [kr * .92, 0, 0], .012, M(0x1c1a18)); tube(kor, [0, 0, 0], [-kr * .92, 0, 0], .012, M(0x1c1a18)); o.kormany = kor;
  const ules = M(op.ules || 0x5a4a3c, { roughness: .9 }); for (const s of op.kozep ? [0] : [-1, 1]) { const sx = op.kozep ? 0 : (s < 0 ? x : -x); add(g, rbox(.48, .12, .48, .05), ules, sx, y - .42, z + .72); add(g, rbox(.48, .6, .1, .05), ules, sx, y - .06, z + .98).rotation.x = -.15; }
  o.szem = [x, y + .42, z + .74]; }
function logok(g, y, z, W, w) { logo(g, W / 2 + .006, y, z, Math.PI / 2, w); logo(g, -W / 2 - .006, y, z, -Math.PI / 2, w); }

/* ---------------- részletek: díszlécek, kilincsek, ablaktörlők, antenna, kerékív-peremek, alsó burkolat ---------------- */
function ivPerem(g, J, W, mat, y0 = 0) { const r = J.kerekR * 1.2, wb = J.tengelytav / 2; for (const s of [-1, 1]) for (const z of [-wb, wb]) { add(g, new THREE.TorusGeometry(r, .028, 6, 20, Math.PI), mat, s * (W / 2 + .004), J.kerekR + y0, z, 0, s * Math.PI / 2, 0); } }
function torlo(g, x, y, z, hossz, dolt = .5) { const k = add(g, new THREE.BoxGeometry(hossz, .012, .02), FEK(), x, y, z); k.rotation.set(-dolt, 0, .12); tube(g, [x + hossz * .45, y - .02, z + .02], [x + hossz * .45, y - .06, z + .08], .008, FEK()); }
function autoDisz(o, J, K, p) { const g = o.g, { W, L, Z, f } = K, retro = !p.modern, tw = W / 2 * (p.tetoW || .9);
  // övvonal-díszléc vagy ütközőcsík, kilincsek
  for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(.012, retro ? .018 : .05, L * .82), retro ? KROM() : MUA(), s * (W / 2 + .006), retro ? p.ov - .04 : .5, 0);
    for (const z of p.ketajto ? [Z(p.b) + .15] : [Z(p.b) + .12, Z((p.b + p.c) / 2) + .12]) add(g, rbox(.02, .025, .13, .008), retro ? KROM() : f, s * (W / 2 + .012), p.ov - .1, z);
    tube(g, [s * tw, p.teto - .012, Z(p.b) + .02], [s * tw, p.teto - .012, Z(Math.min(p.c, p.doboz ?? p.c)) - .02], .012, retro ? KROM() : FEK());   // esővájat
    add(g, new THREE.BoxGeometry(.012, .03, .05), LAMPA(0xffa020, 0), s * (W / 2 + .008), p.orr - .05, -L / 2 + .55); }   // oldalsó irányjelző
  // ablaktörlők a szélvédő alján, antenna, alsó burkolat, kipufogó-dob
  for (const x of [-.32, .12]) torlo(g, x * W, p.ov + .04, Z(p.a) + .06, W * .3, .6);
  tube(g, [W * .3, p.orr + .02, Z(p.a) - .2], [W * .32, p.orr + .7, Z(p.a) - .1], .004, FEK());
  add(g, new THREE.BoxGeometry(W * .8, .04, L * .78), M(0x15171a, { roughness: .9 }), 0, .2, 0);
  add(g, new THREE.CylinderGeometry(.07, .07, .5, 10).rotateX(Math.PI / 2), M(0x4a4d52, { metalness: .5, roughness: .5 }), W * .25, .2, L * .3);
  if (retro) for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.24, .2, .015), M(0x15171a), s * W * .38, .25, J.tengelytav / 2 + J.kerekR + .12);   // sárfogó
  ivPerem(g, J, W * .99, retro ? f : MUA());
  // hátsó ülés (az ablakon át látszik) és fejtámlák
  const ules = M(p.ules || 0x5a4a3c, { roughness: .9 }); add(g, rbox(W * .8, .12, .45, .05), ules, 0, .46, Z(p.c) - .35); add(g, rbox(W * .8, .5, .1, .05), ules, 0, .74, Z(p.c) - .1).rotation.x = -.18;
  if (!retro) for (const s of [-1, 1]) add(g, rbox(.24, .16, .08, .04), ules, s * W * .22, p.ov + .38, Z(p.a) + .98); }
/* teherautó-fülke kiegészítők: fellépők, kapaszkodók, napellenző, kürtök, tetőlámpák, ablaktörlők */
function fulkeDisz(o, g, W, fz, ky, h, d, op = {}) { const al = M(0x8a8f96, { metalness: .7, roughness: .35 });
  for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) add(g, rbox(.42, .04, .26, .01), al, s * (W / 2 - .12), ky - .18 - i * .3, fz + .9 - i * .02);
    tube(g, [s * (W / 2 + .03), ky + .1, fz + 1.25], [s * (W / 2 + .03), ky + h * .7, fz + 1.25], .018, KROM()); add(g, new THREE.BoxGeometry(.012, .035, .12), KROM(), s * (W / 2 + .01), ky + h * .45, fz + .95);
    add(g, new THREE.BoxGeometry(.02, .05, .08), LAMPA(0xffa020, 0), s * (W / 2 + .01), ky + .05, fz + .35); }
  if (!op.tesla) { add(g, new THREE.BoxGeometry(W * .94, .05, .32), op.visor || FEK(), 0, ky + h * .9, fz - .12).rotation.x = .15; for (let i = 0; i < 5; i++) add(g, new THREE.BoxGeometry(.09, .05, .06), LAMPA(0xffa020, .4), -W * .3 + i * W * .15, ky + h + .03, fz + .1); }
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(.04, .07, .42, 10).rotateX(Math.PI / 2), KROM(), s * .25, ky + h + .1, fz + .9);   // légkürtök
  for (const x of [-.3, .1]) torlo(g, x * W, ky + h * .5, fz - .03, W * .38, .1); }
/* teherautó-alváz: kereszttartók, levegőtartályok, akkudoboz, sárfogók, oldalsó helyzetjelzők, aláfutásgátló */
function alvazDisz(o, g, J, z0, z1, y, op = {}) { const W = J.meret[0], wb = J.tengelytav / 2, r = J.kerekR, al = M(0x8a8f96, { metalness: .7, roughness: .35 });
  for (let z = z0; z < z1; z += .9) add(g, new THREE.BoxGeometry(.85, .1, .08), ALVAZ(), 0, y, z);
  for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(.13, .13, .75, 12).rotateX(Math.PI / 2), al, s * .62, y - .05, (z0 + wb) / 2 - .4);
    const mz = wb + (J.tandem || 0) / 2 + r + .15; add(g, new THREE.BoxGeometry(.55, .5, .015), M(0x15171a, { roughness: .9 }), s * (W / 2 - .32), r * .62, mz); if (!op.nincsLogo) logo(g, s * (W / 2 - .32), r * .72, mz + .01, 0, .38);
    for (let z = z0 + .5; z < z1 - .3; z += 1.6) add(g, new THREE.BoxGeometry(.03, .05, .08), LAMPA(0xffa020, .3), s * (W / 2 + .01), y + .25, z); }
  add(g, new THREE.BoxGeometry(.6, .35, .5), M(0x2a2e33, { roughness: .6 }), -W * .32, y - .05, z0 + .4);
  add(g, new THREE.BoxGeometry(W * .92, .12, .12), M(0xc0281f, { roughness: .5 }), 0, .45, z1 + .02); for (const s of [-1, 1]) tube(g, [s * .7, .45, z1], [s * .7, y, z1 - .2], .04, ALVAZ());
  const pk = new THREE.Group(); pk.position.set(0, y - .25, (wb + z1) / 2 + .3); g.add(pk); kerek(pk, r * .95, r * .55, TFELNI()); pk.rotation.z = Math.PI / 2; }
/* ---------------- személyautók: alsó karosszéria + üvegház + tető (keresztmetszet-kulcsokból) ---------------- */
function profil(L, f) { return z => { const u = (z + L / 2) / L; for (let i = 1; i < f.length; i++) if (u <= f[i][0]) { const a = f[i - 1], b = f[i], t = (u - a[0]) / (b[0] - a[0] || 1), s = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * s; } return f[f.length - 1][1]; }; }
/* p: a, b, c, d (a hosszon 0..1: szélvédő alja, tető eleje, tető vége, hátsó üveg alja); orr, ov, far, teto magasság (m); has: alsó él; szog: alakkitevő; doboz: innentől hátra festett felépítmény */
function karosszeria(o, J, sz, p) { const g = o.g, [W, H, L] = J.meret, f = FEST(sz[1]), f2 = FEST(sz[2] ?? sz[1]), has = p.has ?? J.kerekR * .55, ov = p.ov, sq = p.szog || 5;
  f.side = THREE.DoubleSide; const fz = -L / 2, bz = L / 2, Z = u => fz + u * L;
  // alsó karosszéria
  const top = profil(L, [[0, p.orrAl ?? p.orr - .1], [.035, p.orr], [Math.max(.06, p.a - .02), p.orr + (ov - p.orr) * .85], [p.a, ov], [p.d, ov], [Math.min(.985, p.d + .04), p.far], [.97, p.far], [1, p.farAl ?? p.far - .12]]);
  const keys = []; for (let i = 0; i <= 22; i++) { const u = i / 22, z = Z(u), t = top(z), b = has + (u < .04 || u > .96 ? .08 : 0), w = W / 2 * (u < .04 ? .9 + u * 2.4 : u > .96 ? .9 + (1 - u) * 2.4 : 1) * (p.kes ? 1 - Math.abs(u - .5) * p.kes : 1);
    keys.push([z, w, (t - b) / 2, (t - b) / 2, (t + b) / 2, sq]); }
  hull(g, keys, p.ketszin ? (x, y) => y > p.ketszin ? sz[2] : sz[1] : f, { seg: 40, sub: 2 });
  // üvegház és tető (vagy festett felépítmény)
  const vz = p.doboz ?? p.d, gl = [[Z(p.a), W / 2 * .93, .015, .015, ov + .01, sq + 1], [Z(p.b), W / 2 * (p.tetoW || .9), (p.teto - ov) / 2, (p.teto - ov) / 2, (p.teto + ov) / 2, sq + 2], [Z(Math.min(p.c, vz)), W / 2 * (p.tetoW || .9), (p.teto - ov) / 2, (p.teto - ov) / 2, (p.teto + ov) / 2, sq + 2]];
  if (p.doboz == null) gl.push([Z(p.d), W / 2 * .92, .015, .015, ov + .01, sq + 1]); else gl.push([Z(p.doboz) + .01, W / 2 * (p.tetoW || .9), (p.teto - ov) / 2, (p.teto - ov) / 2, (p.teto + ov) / 2, sq + 2]);
  hull(g, gl, UVEG(), { seg: 32, sub: 3 });
  hull(g, [[Z(p.b) - .02, W / 2 * (p.tetoW || .9) + .006, .02, .02, p.teto - .01, sq + 3], [Z(p.b) + .05, W / 2 * (p.tetoW || .9) + .012, .03, .03, p.teto, sq + 3], [Z(Math.min(p.c, vz)) - .05, W / 2 * (p.tetoW || .9) + .012, .03, .03, p.teto, sq + 3], [Z(Math.min(p.c, vz)) + .02, W / 2 * (p.tetoW || .9) + .006, .02, .02, p.teto - .01, sq + 3]], p.tetoSzin ? f2 : f, { seg: 32, sub: 2 });
  if (p.doboz != null) { const dz0 = Z(p.doboz), h2 = (p.teto - ov + .04) / 2; hull(g, [[dz0, W / 2 * (p.tetoW || .9), h2, h2, ov + h2 - .02, 9], [dz0 + .2, W / 2 * .99, h2, h2, ov + h2 - .02, 9], [bz - .12, W / 2 * .99, h2, h2, ov + h2 - .02, 9], [bz - .02, W / 2 * .95, h2 * .96, h2, ov + h2 - .02, 9]], p.ketszin ? f2 : f, { seg: 32, sub: 2 }); }
  // oszlopok
  const osz = p.tetoSzin ? f2 : f; for (const s of [-1, 1]) { tube(g, [s * W * .45, ov + .02, Z(p.a)], [s * W * .44 * (p.tetoW || .9) / .9, p.teto - .02, Z(p.b)], .03, osz); if (p.doboz == null) { tube(g, [s * W * .44 * (p.tetoW || .9) / .9, p.teto - .02, Z(p.c)], [s * W * .45, ov + .02, Z(p.d)], .05, osz); tube(g, [s * W * .455, ov, Z((p.b + p.c) / 2 - .04)], [s * W * .44, p.teto - .02, Z((p.b + p.c) / 2 - .04)], .035, osz); } }
  ivek(g, J, W * .98, 0); return { f, f2, W, H, L, Z }; }

/* elejére és végére: lámpák, lökhárítók, rács, tükrök, belső, ballonhelyek */
function szemelyReszlet(o, J, K, p) { const g = o.g, { W, L, Z } = K, fz = -L / 2 + .02, bz = L / 2 - .02, modern = p.modern, krom = p.krom ? KROM() : MUA();
  const ly = p.lampaY ?? p.orr - .14;
  if (p.kerekLampa) for (const s of [-1, 1]) elsoL(o, g, s * W * (p.lampaX || .33), ly, fz + .02, p.lr || .085, true);
  else if (p.duplaLampa) for (const s of [-1, 1]) for (const k of [0, 1]) elsoL(o, g, s * W * (.27 + k * .12), ly, fz + .02, .07, true);
  else for (const s of [-1, 1]) elsoL(o, g, s * W * (p.lampaX || .32), ly, fz + .03, 0, false, modern ? .34 : .26, modern ? .1 : .14);
  if (!p.farmotor && !modern) add(g, rbox(W * (p.racsW || .36), p.racsH || .12, .04, .02), p.krom ? KROM() : SOTET(), 0, ly, fz + .01);
  if (modern) { add(g, rbox(W * .3, .14, .04, .04), SOTET(), 0, p.orr - .3, fz + .04); }
  add(g, rbox(W * 1.0, p.lokH || .11, .14, .04), modern ? K.f : krom, 0, p.lokY ?? .36, -L / 2 + .02); add(g, rbox(W * 1.0, p.lokH || .11, .14, .04), modern ? K.f : krom, 0, p.lokY ?? .36, L / 2 - .02);
  for (const s of [-1, 1]) { hatsoL(o, g, s * W * .36, p.far - .16, bz + .005, modern ? .3 : .2, modern ? .14 : .12); indexL(o, g, s * W * .44, ly - .14, fz + .02, s); indexL(o, g, s * W * .44, p.far - .16, bz + .01, s, .06);
    tukor(g, s * W * .5, p.ov + .1, Z(p.a) + .1, s); add(g, new THREE.BoxGeometry(.006, p.ov - .38, .012), FEK(), s * (W / 2 + .003), (p.ov + .38) / 2, Z((p.a + p.b) / 2 + .1)); if (!p.ketajto) add(g, new THREE.BoxGeometry(.006, p.ov - .38, .012), FEK(), s * (W / 2 + .003), (p.ov + .38) / 2, Z((p.b + p.c) / 2 + .02)); }
  if (p.farmotor) for (let i = 0; i < 5; i++) add(g, new THREE.BoxGeometry(W * .5, .02, .02), SOTET(), 0, p.far - .05 - i * .05, bz + .01);
  rendszam(g, bz + .03, (p.lokY ?? .36) + .16); add(g, new THREE.CylinderGeometry(.025, .025, .22, 8).rotateX(Math.PI / 2), KROM(), W * .3, .22, bz);
  logok(g, (p.ov + .4) / 2 + .02, Z(p.c) - .1, W, Math.min(.8, L * .17));
  belso(o, g, -W * .2, p.ov + .02, Z(p.a) + .14, W, { dolt: .5, ules: p.ules });
  // ballonok: hátsó ülés és csomagtér rácsa
  const n = J.ballon, x0 = -W / 2 + .3, nx = Math.max(1, Math.floor((W - .5) / .3) + 1), zEleje = Z(p.b) + .78, zVege = bz - .3, szint = Math.max(1, Math.floor((K.H - .55) / .56));
  const zs = []; for (let z = zEleje; z <= zVege && zs.length < 14; z += .3) zs.push(z);
  let k = 0; for (let lv = 0; lv < szint && k < n; lv++) for (const z of zs) for (let i = 0; i < nx && k < n; i++) { o.ballonHely.push([x0 + i * .3, .48 + lv * .56, z, 0]); k++; }
  if (p.orrCsomag) for (let i = 0; i < 4 && k < n; i++) { o.ballonHely.push([-.45 + i * .3, .42, -L / 2 + .55, 0]); k++; }
  autoDisz(o, J, K, p); o.kulso = { tav: L * 1.15 + 2.6, mag: 2.2 + K.H * .25 }; }

function kispolszki(J, sz) { const o = ures(), H = J.meret[1];
  const K = karosszeria(o, J, sz, { a: .32, b: .45, c: .76, d: .92, orr: .72, ov: .82, far: .76, teto: H, has: .2, szog: 3.4, tetoW: .86, kes: .06 });
  szemelyReszlet(o, J, K, { orr: .72, ov: .82, far: .76, a: .32, b: .45, c: .76, d: .92, kerekLampa: 1, lampaY: .62, lr: .075, lampaX: .34, farmotor: 1, ketajto: 1, krom: 1, lokY: .34 });
  kerekek(o, J, { kullok: 0 }); return o; }
function szedan(J, sz) { const o = ures(), H = J.meret[1], fp = J.fp || {}, a = .31, b = .41, c = .7, d = .79;
  const orr = .8 * fp.orr, ov = .9, far = .86 * fp.far;
  const K = karosszeria(o, J, sz, { a, b, c, d, orr, orrAl: orr - .08, ov, far, teto: H, has: .28, szog: fp.szogletes || 6, tetoW: .9 });
  szemelyReszlet(o, J, K, { orr, ov, far, a, b, c, d, duplaLampa: J.id === 'lado', kerekLampa: J.id === 'vartburg' ? 0 : 0, lampaX: .31, krom: fp.krom || J.id === 'vartburg', farmotor: fp.farmotor, orrCsomag: fp.farmotor, racsW: J.id === 'lado' ? .3 : .42, lokY: .38 });
  if (J.id === 'lado') { add(o.g, rbox(.34, .2, .04, .02), KROM(), 0, orr - .14, -J.meret[2] / 2 + .01); for (let i = 0; i < 5; i++) add(o.g, new THREE.BoxGeometry(.3, .012, .02), SOTET(), 0, orr - .22 + i * .04, -J.meret[2] / 2); }
  kerekek(o, J); return o; }
function ferde(J, sz) { const o = ures(), H = J.meret[1], a = .3, b = .45, c = .86, d = .985, orr = .72, ov = .9, far = .9;
  const K = karosszeria(o, J, sz, { a, b, c, d, orr, ov, far, teto: H, has: .26, szog: 4.2, tetoW: .86, kes: .04 });
  szemelyReszlet(o, J, K, { orr, ov, far, a, b, c, d, modern: 1, lampaX: .3, lokY: .4, lokH: .2 });
  kerekek(o, J, { felni: M(0x2b2e33, { metalness: .6, roughness: .3 }) }); return o; }
function kombi(J, sz) { const o = ures(), H = J.meret[1], a = .3, b = .43, c = .95, d = .99, orr = .74, ov = .9, far = .92;
  const K = karosszeria(o, J, sz, { a, b, c, d, orr, ov, far, teto: H, has: .26, szog: 4.6, tetoW: .87 });
  szemelyReszlet(o, J, K, { orr, ov, far, a, b, c, d, modern: 1, lampaX: .31, lokY: .4, lokH: .2 });
  for (const s of [-1, 1]) tube(o.g, [s * J.meret[0] * .36, H + .05, -.6], [s * J.meret[0] * .36, H + .05, 1.4], .02, M(0xb8bcc2, { metalness: .8, roughness: .3 }));   // tetősín
  kerekek(o, J); return o; }
function niva(J, sz) { const o = ures(), H = J.meret[1], a = .34, b = .43, c = .94, d = .99, orr = .9, ov = 1.04, far = 1.02;
  const K = karosszeria(o, J, sz, { a, b, c, d, orr, ov, far, teto: H, has: .42, szog: 7, tetoW: .9 });
  szemelyReszlet(o, J, K, { orr, ov, far, a, b, c, d, kerekLampa: 1, lampaY: .76, lr: .09, lampaX: .32, ketajto: 1, lokY: .5, lokH: .14, racsW: .3 });
  add(o.g, new THREE.BoxGeometry(J.meret[0] * .62, .04, .9), FEK(), 0, H + .03, .5);   // csomagtartó
  kerekek(o, J, { felni: M(0x9aa0a6, { metalness: .6, roughness: .4 }) }); return o; }

/* ---------------- egyterű kisbusz és „cipó” ---------------- */
function egyteru(J, sz, uaz) { const o = ures(), g = o.g, [W, H, L] = J.meret, has = J.kerekR * .7, Z = u => -L / 2 + u * L, sq = uaz ? 3.6 : 5;
  const ov = H * .52, f = FEST(sz[1]), f2 = FEST(sz[2]);
  const keys = []; for (let i = 0; i <= 20; i++) { const u = i / 20, z = Z(u), front = u < .08, back = u > .95, t = (front ? ov - (.08 - u) * 2.4 : ov) + (uaz && front ? .05 : 0), w = W / 2 * (front ? .88 + u * 1.5 : back ? .93 + (1 - u) * 1.4 : 1);
    keys.push([z, w, (t - has) / 2, (t - has) / 2, (t + has) / 2, sq]); }
  hull(g, keys, f, { seg: 40, sub: 2 });
  const fel = []; for (let i = 0; i <= 16; i++) { const u = i / 16, z = Z(u), front = u < .14, t = H - (front ? (.14 - u) ** 2 * (uaz ? 9 : 14) : 0) - (u > .97 ? .06 : 0), w = W / 2 * (front ? .86 + u : .97) * (u > .97 ? .97 : 1);
    fel.push([z + (u === 0 ? .06 : 0), w, (t - ov) / 2, (t - ov) / 2, (t + ov) / 2, sq + 1]); }
  hull(g, fel, uaz ? f : f2, { seg: 40, sub: 2 });
  // ablakok: szélvédő és oldalablaksor
  const uv = UVEG(); add(g, new THREE.PlaneGeometry(W * .8, (H - ov) * .62), uv, 0, ov + (H - ov) * .52, -L / 2 + .07, -.12, Math.PI, 0);
  for (const s of [-1, 1]) { const n = uaz ? 3 : 4; for (let i = 0; i < n; i++) add(g, new THREE.PlaneGeometry(L * (uaz ? .19 : .17), (H - ov) * .55), uv, s * (W / 2 + .006), ov + (H - ov) * .48, -L * .32 + i * L * (uaz ? .24 : .2), 0, s * Math.PI / 2, 0);
    add(g, new THREE.BoxGeometry(.006, ov - has - .05, .012), FEK(), s * (W / 2 + .004), (ov + has) / 2, -L * .22); add(g, new THREE.BoxGeometry(.006, H - has - .2, .012), FEK(), s * (W / 2 + .004), (H + has) / 2, L * .05); }
  const fz = -L / 2 + .01, bz = L / 2;
  if (uaz) { for (const s of [-1, 1]) elsoL(o, g, s * W * .3, ov + .02, fz + .08, .09, true); add(g, rbox(W * .34, .32, .05, .03), SOTET(), 0, ov - .12, fz + .05); for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(.02, .26, .02), FEK(), -.13 + i * .052, ov - .12, fz + .02); }
  else { for (const s of [-1, 1]) elsoL(o, g, s * W * .32, ov - .16, fz + .05, .085, true); add(g, rbox(W * .5, .1, .05, .03), KROM(), 0, ov - .16, fz + .05); }
  add(g, rbox(W * 1.02, .13, .14, .04), uaz ? SOTET() : KROM(), 0, has + .05, -L / 2); add(g, rbox(W * 1.02, .13, .14, .04), uaz ? SOTET() : KROM(), 0, has + .05, L / 2);
  for (const s of [-1, 1]) { hatsoL(o, g, s * W * .42, ov - .1, bz + .005, .12, .2); indexL(o, g, s * W * .42, ov - .34, fz + .05, s); indexL(o, g, s * W * .42, ov + .06, bz + .01, s); tukor(g, s * W * .52, ov + .3, -L / 2 + .3, s); }
  rendszam(g, bz + .03, has + .3); ivek(g, J, W * .99, 0); logok(g, ov - .15, .3, W, L * .22);
  belso(o, g, -W * .22, ov + .05, -L / 2 + .45, W, { dolt: .9, kr: .21 });
  for (let k = 0, lv = 0; lv < 3 && k < J.ballon; lv++) for (let z = -L / 2 + 1.6; z < L / 2 - .3 && k < J.ballon; z += .3) for (let x = -W / 2 + .3; x < W / 2 - .2 && k < J.ballon; x += .3) { o.ballonHely.push([x, has + .05 + lv * .56, z, 0]); k++; }
  kerekek(o, J, { felni: uaz ? M(0x55603d, { metalness: .3, roughness: .6 }) : FELNI() }); o.kulso = { tav: L * 1.2 + 3, mag: H + 1.2 }; return o; }

/* ---------------- modern furgon: rövid, lejtős orr + magas doboz ---------------- */
function furgon(J, sz) { const o = ures(), g = o.g, [W, H, L] = J.meret, fp = J.fp || {}, has = J.kerekR * .75, f = FEST(sz[1]), Z = u => -L / 2 + u * L;
  const orrL = .16 * fp.orr, ov = 1.12, orr = .96;
  const keys = []; for (let i = 0; i <= 20; i++) { const u = i / 20, z = Z(u), t = u < orrL ? orr + (ov - orr) * (u / orrL) ** .7 : ov, w = W / 2 * (u < .04 ? .9 + u * 2.4 : u > .97 ? .95 : 1); keys.push([z, w, (t - has) / 2, (t - has) / 2, (t + has) / 2, 6]); }
  hull(g, keys, f, { seg: 40, sub: 2 });
  // fülke: ferde szélvédő, felül a doboz
  const a = orrL, b = orrL + .12; hull(g, [[Z(a), W / 2 * .95, .015, .015, ov + .01, 7], [Z(b), W / 2 * .96, (H - ov) / 2 - .01, (H - ov) / 2 - .01, (H + ov) / 2, 8], [Z(b + .1), W / 2 * .97, (H - ov) / 2 - .01, (H - ov) / 2 - .01, (H + ov) / 2, 8]], UVEG(), { seg: 32, sub: 3 });
  const h2 = (H - ov) / 2; hull(g, [[Z(b) + .04, W / 2 * .97, h2, h2 * .98, ov + h2, 9], [Z(b + .08), W / 2 * .995, h2, h2, ov + h2, 10], [L / 2 - .06, W / 2 * .995, h2, h2, ov + h2, 10], [L / 2 - .01, W / 2 * .97, h2 * .97, h2, ov + h2, 10]], f, { seg: 36, sub: 2 });
  for (const s of [-1, 1]) { add(g, new THREE.PlaneGeometry(.75, (H - ov) * .6), UVEG(), s * (W / 2 + .004), ov + (H - ov) * .45, Z(b + .08), 0, s * Math.PI / 2, 0); tube(g, [s * W * .47, ov, Z(a)], [s * W * .47, H - .04, Z(b) + .02], .04, f);
    add(g, new THREE.BoxGeometry(.006, H - has - .15, .012), FEK(), s * (W / 2 + .004), (H + has) / 2, Z(b + .17)); add(g, new THREE.BoxGeometry(.006, H - has - .25, .012), FEK(), s * (W / 2 + .004), (H + has) / 2, Z(.62)); tukor(g, s * W * .5, ov + .25, Z(a) + .25, s, 1); }
  const fz = -L / 2 + .02; for (const s of [-1, 1]) { elsoL(o, g, s * W * .33, orr - .08, fz + .1, 0, false, .38, .12); indexL(o, g, s * W * .45, orr - .08, fz + .12, s); hatsoL(o, g, s * W * .46, 1.1, L / 2 + .005, .14, .36); indexL(o, g, s * W * .46, 1.36, L / 2 + .01, s); }
  add(g, rbox(W * .5, .2, .05, .04), fp.villany ? M(0x2aa7d9, { emissive: 0x2aa7d9, emissiveIntensity: .25 }) : SOTET(), 0, orr - .22, fz + .06);
  add(g, rbox(W * 1.02, .22, .16, .05), MUA(), 0, has + .12, -L / 2 + .02); add(g, rbox(W * 1.02, .16, .2, .05), MUA(), 0, has + .1, L / 2);
  add(g, new THREE.BoxGeometry(.006, H - has - .2, .01), FEK(), 0, (H + has) / 2, L / 2 + .002);   // hátsó ajtók
  rendszam(g, L / 2 + .02, has + .35); ivek(g, J, W * .99, 0); logok(g, ov + (H - ov) * .45, .5, W, Math.min(2.2, L * .38));
  if (fp.villany) { tabla(g, 'e', .4, .4, '#2aa7d9', '#ffffff', W / 2 + .007, .85, -L * .28, Math.PI / 2); tabla(g, 'e', .4, .4, '#2aa7d9', '#ffffff', -W / 2 - .007, .85, -L * .28, -Math.PI / 2); }
  belso(o, g, -W * .25, ov + .05, Z(a) + .32, W, { dolt: .75, kr: .2 });
  for (let k = 0, lv = 0; lv < 4 && k < J.ballon; lv++) for (let z = Z(b + .2); z < L / 2 - .3 && k < J.ballon; z += .3) for (let x = -W / 2 + .3; x < W / 2 - .2 && k < J.ballon; x += .3) { o.ballonHely.push([x, has + .1 + lv * .56, z, 0]); k++; }
  kerekek(o, J, { iker: fp.duplagumi, felni: M(0xb8bcc2, { metalness: .7, roughness: .35 }) }); o.kulso = { tav: L * 1.2 + 3, mag: H + 1.3 }; return o; }

/* ---------------- teherautó-felépítmények ---------------- */
function tartaly(g, z0, z1, y, W, H, mat, op = {}) { const L = z1 - z0, h = H / 2, w = W / 2;
  hull(g, [[z0, w * .86, h * .86, h * .86, y + h, 2.6], [z0 + .12, w, h, h, y + h, 2.6], [z1 - .12, w, h, h, y + h, 2.6], [z1, w * .86, h * .86, h * .86, y + h, 2.6]], mat, { seg: 36, sub: 2 });
  const ab = SOTET(); for (let i = 1; i < (op.abroncs ?? 3); i++) add(g, new THREE.TorusGeometry(1, .02, 6, 36).scale(w + .005, h + .005, 1), ab, 0, y + h, z0 + L * i / (op.abroncs ?? 3));
  // búvónyílások, járópalló, létra, csapok
  for (let i = 0; i < Math.max(1, Math.round(L / 3)); i++) { const z = z0 + L * (i + .5) / Math.max(1, Math.round(L / 3)); add(g, new THREE.CylinderGeometry(.22, .24, .1, 16), mat, 0, y + H + .02, z); }
  add(g, new THREE.BoxGeometry(.4, .03, L * .92), M(0x5a5e63, { metalness: .5, roughness: .6 }), 0, y + H + .06, (z0 + z1) / 2);
  for (const s of [-1, 1]) tube(g, [s * .22, y + H + .08, z0 + .2], [s * .22, y + H + .08, z1 - .2], .015, KROM());
  for (const s of [-1, 1]) tube(g, [s * .2, y + .1, z1 + .02], [s * .2, y + H + .1, z1 + .02], .018, KROM()); for (let i = 1; i < 6; i++) tube(g, [-.2, y + i * H / 6, z1 + .02], [.2, y + i * H / 6, z1 + .02], .012, KROM());
  add(g, new THREE.CylinderGeometry(.06, .06, .3, 10).rotateX(Math.PI / 2), M(0x3a6fb0, { metalness: .5 }), W * .25, y + .25, z1 + .1); add(g, new THREE.CylinderGeometry(.09, .09, .06, 12).rotateX(Math.PI / 2), M(0xc0281f), W * .25, y + .25, z1 + .25);
  for (let i = 0; i < Math.max(1, Math.round(L / 3)); i++) { const z = z0 + L * (i + .5) / Math.max(1, Math.round(L / 3)); tube(g, [0, y + .02, z], [W * .25, y - .1, z], .05, M(0x9aa3ad, { metalness: .7 })); add(g, new THREE.CylinderGeometry(.08, .08, .12, 10), M(0xc0281f), W * .25, y - .12, z); }
  tube(g, [W * .25, y - .1, z0 + .2], [W * .25, y - .1, z1 + .05], .045, M(0x9aa3ad, { metalness: .7 }));
  for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(.16, .16, L * .7), M(0x3a3e44, { metalness: .4 }), s * (w - .02), y - .05, (z0 + z1) / 2); for (let i = 0; i < 3; i++) add(g, new THREE.BoxGeometry(.04, .3, .04), M(0x3a3e44), s * (w - .02), y + .05, z0 + L * (.2 + i * .3)); }
  logo(g, w + .01, y + h, (z0 + z1) / 2, Math.PI / 2, Math.min(2.8, L * .42)); logo(g, -w - .01, y + h, (z0 + z1) / 2, -Math.PI / 2, Math.min(2.8, L * .42));
  tabla(g, 'IVÓVÍZ', .9, .3, '#f2f1ea', '#1f74b8', 0, y + h * .8, z1 + .03); return g; }
function alvaz(g, J, z0, z1, y, W = 1) { for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.12, .22, z1 - z0), ALVAZ(), s * .45 * W, y, (z0 + z1) / 2); }
// tartálykocsi felépítménye a teherautó alvázán (sárvédők, oldalvédő, pótkerék)
export function tartalyFelep(o, J, sz, z0, y, op = {}) { const g = o.g, [W, , L] = J.meret, z1 = L / 2 - .15, H = Math.min(1.55, J.meret[1] - y - .15), mat = op.arany ? ARANY() : op.festett ? FEST(sz[1]) : INOX();
  alvaz(g, J, z0 - .5, L / 2, J.kerekR + .1); alvazDisz(o, g, J, z0 - .4, L / 2 - .05, J.kerekR + .1); tartaly(g, z0, z1, y + .05, W * .94, H, mat);
  for (const s of [-1, 1]) { const wb = J.tengelytav / 2; add(g, rbox(.5, .05, J.tandem ? J.kerekR * 2 + J.tandem + .4 : J.kerekR * 2.6, .02), FEK(), s * (W / 2 - .25), J.kerekR * 2.1, wb);
    tube(g, [s * W * .47, .55, -J.tengelytav / 2 + J.kerekR + .25], [s * W * .47, .55, wb - J.kerekR - .2 - (J.tandem || 0) / 2], .03, M(0x9aa3ad, { metalness: .6 })); }
  add(g, new THREE.CylinderGeometry(.25, .25, .7, 14), M(0x9aa3ad, { metalness: .6 }), W * .38, .6, z0 + .8);   // üzemanyagtank
  // tömlődob a végén
  add(g, new THREE.CylinderGeometry(.3, .3, .5, 16).rotateZ(Math.PI / 2), M(0xc0281f, { roughness: .5 }), -W * .2, y - .15, L / 2 - .3);
  for (const s of [-1, 1]) { hatsoL(o, g, s * W * .42, .75, L / 2 - .05, .22, .14); indexL(o, g, s * W * .3, .75, L / 2 - .05, s); }
  rendszam(g, L / 2 - .03, .62); }

/* ---------------- fülkék ---------------- */
// orros fülke (Csepel D-344, ZIL-130): hosszú motorháztető, kiálló sárvédők, kerek lámpák
function orrosFulke(o, J, sz, op) { const g = o.g, [W, , L] = J.meret, f = FEST(sz[1]), f2 = FEST(sz[2]), r = J.kerekR, fz = -L / 2, zil = op.zil;
  const motorL = zil ? 1.75 : 1.55, kz0 = fz + motorL, hy = r * 2 + (zil ? .18 : .12), kab = 2.42;
  // motorháztető
  hull(g, [[fz + .05, W * (zil ? .3 : .24), .3, .2, hy - .25, 4], [fz + .3, W * (zil ? .33 : .26), .35, .3, hy - .2, 4.6], [kz0, W * (zil ? .35 : .29), .38, .35, hy - .14, 5]], f, { seg: 28, sub: 3 });
  // hűtőrács
  if (zil) { add(g, rbox(W * .64, .55, .06, .04), KROM(), 0, hy - .32, fz + .06); for (let i = 0; i < 8; i++) add(g, new THREE.BoxGeometry(W * .6, .02, .03), SOTET(), 0, hy - .56 + i * .065, fz + .03); }
  else { add(g, rbox(W * .46, .6, .06, .04), SOTET(), 0, hy - .3, fz + .06); for (let i = 0; i < 9; i++) add(g, new THREE.BoxGeometry(.025, .55, .03), KROM(), -W * .2 + i * W * .05, hy - .3, fz + .03); }
  // sárvédők és lámpák
  for (const s of [-1, 1]) { hull(g, [[fz + .1, .3, .08, .08, r * 1.05, 3], [fz + .45, .32, .3, .1, r * 1.25, 3], [-J.tengelytav / 2 + r * 1.2, .32, .28, .1, r * 1.35, 3], [kz0 - .05, .3, .06, .1, r * 1.1, 3]], f2, { seg: 20, sub: 3 }, s * (W / 2 - .3), 0, 0);
    elsoL(o, g, s * W * (zil ? .36 : .37), r * 1.55, fz + .25, .1, true); indexL(o, g, s * W * .42, r * 1.25, fz + .2, s); }
  add(g, rbox(W * .98, .16, .16, .04), zil ? KROM() : SOTET(), 0, r * .95, fz + .02);
  // fülke
  const ky = r * 1.1, kh = 2.5 - ky; hull(g, [[kz0, W / 2 * .92, kh / 2, kh / 2, ky + kh / 2, 7], [kz0 + .2, W / 2 * .96, kh / 2, kh / 2, ky + kh / 2, 8], [kz0 + 1.55, W / 2 * .96, kh / 2, kh / 2, ky + kh / 2, 8], [kz0 + 1.62, W / 2 * .92, kh / 2 * .97, kh / 2, ky + kh / 2, 8]], f, { seg: 32, sub: 2 });
  const sy = ky + kh * .72; for (const s of zil ? [-1, 1] : [0]) add(g, new THREE.PlaneGeometry(zil ? W * .4 : W * .8, kh * .36), UVEG(), s * W * .21, sy, kz0 - .005, -.05, Math.PI, 0);
  for (const s of [-1, 1]) { add(g, new THREE.PlaneGeometry(.7, kh * .34), UVEG(), s * (W / 2 * .96 + .006), sy, kz0 + .55, 0, s * Math.PI / 2, 0); add(g, new THREE.BoxGeometry(.006, kh * .9, .012), FEK(), s * (W / 2 * .96 + .004), ky + kh * .45, kz0 + 1.05); tukor(g, s * W * .52, sy, kz0 + .1, s, 1); }
  belso(o, g, -W * .22, ky + kh * .4, kz0 + .25, W * .9, { dolt: 1.05, kr: .24 }); fulkeDisz(o, g, W * .96, kz0, ky, kh, 1.6, { visor: f2 }); o.kabinVege = kz0 + 1.65; o.platY = r * 2 + .1; }
// homlokfalas fülke (IFA W50, Kamaz, MAN, Robur, Rába és társai)
function homlokFulke(o, J, sz, tip, op = {}) { const g = o.g, [W, H, L] = J.meret, f = op.arany ? ARANY() : FEST(sz[1]), f2 = op.arany ? ARANY() : FEST(sz[2]), r = J.kerekR, fz = -L / 2;
  const T = { ifa: { h: 2.75, d: 1.75, ky: 1.0, kerek: 1, ivelt: 5 }, kamaz: { h: 2.95, d: 1.95, ky: 1.12, kerek: 1, ivelt: 8 }, robur: { h: 2.55, d: 1.55, ky: .9, kerek: 1, ivelt: 5 }, modern: { h: 3.3, d: 2.1, ky: 1.12, ivelt: 9, modern: 1 },
    raba: { h: 3.05, d: 2.0, ky: 1.15, ivelt: 10 }, scania: { h: 3.85, d: 2.35, ky: 1.2, ivelt: 9, modern: 1, scania: 1 }, volvo: { h: 3.8, d: 2.35, ky: 1.2, ivelt: 6, modern: 1, volvo: 1 }, daf: { h: 3.95, d: 2.35, ky: 1.2, ivelt: 9, modern: 1, daf: 1 },
    tesla: { h: 3.8, d: 2.6, ky: 1.1, ivelt: 5, modern: 1, tesla: 1 } }[tip], kh = T.h - T.ky, kz1 = fz + T.d, cy = T.ky + kh / 2;
  // fülke
  if (T.tesla) { hull(g, [[fz, W / 2 * .9, .6, .5, T.ky + .6, 4], [fz + .5, W / 2 * .97, 1.1, .6, T.ky + .9, 4.5], [fz + 1.5, W / 2 * .98, 1.4, .6, T.ky + 1.25, 5], [kz1, W / 2 * .98, 1.3, .6, T.ky + 1.35, 6]], f, { seg: 36, sub: 3 });
    hull(g, [[fz + .55, W / 2 * .9, .01, .01, T.ky + 1.35, 5], [fz + 1.4, W / 2 * .92, .62, .62, T.ky + 1.9, 5], [fz + 1.75, W / 2 * .92, .62, .62, T.ky + 1.95, 5]], UVEG(), { seg: 30, sub: 3 }); }
  else { hull(g, [[fz, W / 2 * .95, kh / 2 * .96, kh / 2, cy, T.ivelt], [fz + .12, W / 2, kh / 2, kh / 2, cy, T.ivelt], [kz1 - .05, W / 2, kh / 2, kh / 2, cy, T.ivelt + 1], [kz1, W / 2 * .97, kh / 2 * .98, kh / 2 * .98, cy, T.ivelt + 1]], f, { seg: 36, sub: 2 });
    if (!op.arany) for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.01, .14, T.d * .9), f2, s * (W / 2 + .004), T.ky + kh * .2, fz + T.d / 2);   /* díszcsík a második színben */
    const wy = T.ky + kh * (T.modern ? .6 : .66), wh = kh * (T.modern ? .32 : .3); add(g, new THREE.PlaneGeometry(W * .88, wh), UVEG(), 0, wy, fz - .008, T.modern ? -.12 : 0, Math.PI, 0);
    for (const s of [-1, 1]) { add(g, new THREE.PlaneGeometry(.75, wh * .95), UVEG(), s * (W / 2 + .006), wy, fz + .5, 0, s * Math.PI / 2, 0); add(g, new THREE.BoxGeometry(.006, kh * .8, .012), FEK(), s * (W / 2 + .004), T.ky + kh * .45, fz + 1.0); tukor(g, s * W * .54, wy, fz + .05, s, 1); } }
  // homlokfal: rács, lámpák, lökhárító
  const ly = T.ky + .25;
  if (T.kerek) { for (const s of [-1, 1]) elsoL(o, g, s * W * .36, ly, fz - .01, .11, true); add(g, rbox(W * .55, .45, .04, .03), SOTET(), 0, T.ky + kh * .28, fz - .005); for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(W * .5, .025, .03), tip === 'kamaz' ? KROM() : f2, 0, T.ky + .1 + i * .075, fz - .02); }
  else if (T.tesla) { for (const s of [-1, 1]) elsoL(o, g, s * W * .3, T.ky + .62, fz + .05, 0, false, .7, .05); }
  else { for (const s of [-1, 1]) elsoL(o, g, s * W * .36, T.ky - .12, fz - .01, 0, false, T.volvo ? .32 : .42, T.scania ? .22 : .14); const rh = T.scania ? kh * .4 : T.daf ? kh * .35 : kh * .28;
    add(g, rbox(W * (T.volvo ? .5 : .68), rh, .05, .04), T.daf || T.raba ? KROM() : SOTET(), 0, T.ky + rh / 2 + .05, fz - .012); for (let i = 0; i < 5; i++) add(g, new THREE.BoxGeometry(W * (T.volvo ? .46 : .62), .03, .03), T.scania ? KROM() : SOTET(), 0, T.ky + .12 + i * rh / 5, fz - .03);
    if (T.volvo) add(g, new THREE.BoxGeometry(W * .7, .06, .03), KROM(), 0, T.ky + rh * .55, fz - .04); }
  add(g, rbox(W * 1.0, .38, .3, .05), T.modern ? f2 : SOTET(), 0, T.ky - .38, fz + .1); for (const s of [-1, 1]) indexL(o, g, s * W * .46, T.ky - .3, fz - .06, s);
  // tetőspoiler, fényhíd, kipufogó
  if (T.modern && !T.tesla) { hull(g, [[fz + .3, W / 2 * .9, .02, .02, T.h + .02, 6], [fz + 1.2, W / 2 * .95, .45, .02, T.h + .02, 6], [kz1 - .1, W / 2 * .95, .5, .02, T.h + .02, 6]], f, { seg: 24, sub: 2 }); for (let i = 0; i < 4; i++) o.fenyek.elso.push(add(g, new THREE.BoxGeometry(.18, .1, .06), LAMPA(0xfff2c8, 0), -.5 + i * .33, T.h + .12, fz + .3)); }
  if (!T.tesla && op.kipufogo !== false) { tube(g, [W * .42, T.ky, kz1 + .1], [W * .42, T.h + .4, kz1 + .1], .06, KROM()); }
  belso(o, g, T.tesla ? 0 : -W * .26, T.ky + kh * .38, fz + .35, W * .9, { dolt: T.modern ? .9 : 1.1, kr: .24, kozep: T.tesla });
  if (T.tesla) o.szem = [0, T.ky + 1.5, fz + 1.2];
  logok(g, T.ky + kh * .35, fz + 1.15, W, .9); fulkeDisz(o, g, W, fz, T.ky, kh, T.d, { tesla: T.tesla, visor: T.modern ? f : FEK() }); o.kabinVege = kz1; o.platY = r * 2 + .1; o.T = T; }

/* ---------------- teherautók, tartálykocsik ---------------- */
function orros(J, sz) { const o = ures(), fp = J.fp; orrosFulke(o, J, sz, fp); tartalyFelep(o, J, sz, o.kabinVege + .3, J.kerekR * 2 + .12);
  if (fp.locsolo) { const fz = -J.meret[2] / 2; tube(o.g, [-J.meret[0] * .5, .42, fz - .15], [J.meret[0] * .5, .42, fz - .15], .045, KROM()); for (let i = 0; i < 7; i++) add(o.g, new THREE.CylinderGeometry(.025, .015, .08, 8).rotateX(Math.PI / 2), KROM(), -J.meret[0] * .45 + i * J.meret[0] * .15, .4, fz - .2); o.szoro = { x: 0, y: .42, z: fz - .2, szeles: 1 }; }
  kerekek(o, J, { iker: 1, felni: TFELNI(), agy: SOTET() }); ivek(o.g, J, J.meret[0] * .99, 0, { elol: 1 }); o.kulso = { tav: J.meret[2] * 1.05 + 4, mag: 4 }; return o; }
function homlok(J, sz) { const o = ures(), fp = J.fp; homlokFulke(o, J, sz, fp.fulke, { arany: fp.arany }); tartalyFelep(o, J, sz, o.kabinVege + .35, J.kerekR * 2 + .12, { arany: fp.arany });
  kerekek(o, J, { iker: 1, felni: fp.arany ? ARANY() : TFELNI(), agy: SOTET() }); if (fp.arany) { for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffd060, 2, 8); l.position.set(0, 2 + i, -2 + i * 2.5); o.g.add(l); } }
  o.kulso = { tav: J.meret[2] * 1.05 + 4, mag: 4.2 }; return o; }
function robor(J, sz) { const o = ures(), g = o.g, [W, H, L] = J.meret; homlokFulke(o, J, sz, 'robur'); const z0 = o.kabinVege + .15, y = J.kerekR * 2 + .1, f = FEST(sz[2]);
  alvaz(g, J, z0 - .4, L / 2, J.kerekR + .1); add(g, rbox(W * .99, H - y, L / 2 - z0, .06), f, 0, y + (H - y) / 2, (z0 + L / 2) / 2); logok(g, y + (H - y) / 2, (z0 + L / 2) / 2, W, 2.2);
  add(g, new THREE.BoxGeometry(.01, H - y - .2, .01), FEK(), 0, y + (H - y) / 2, L / 2 + .002); for (const s of [-1, 1]) { hatsoL(o, g, s * W * .4, y - .2, L / 2 - .02, .2, .12); indexL(o, g, s * W * .28, y - .2, L / 2 - .02, s); } rendszam(g, L / 2, y - .35);
  for (let k = 0, lv = 0; lv < 4 && k < J.ballon; lv++) for (let z = z0 + .25; z < L / 2 - .2 && k < J.ballon; z += .3) for (let x = -W / 2 + .3; x < W / 2 - .2 && k < J.ballon; x += .3) { o.ballonHely.push([x, y + .05 + lv * .56, z, 0]); k++; }
  kerekek(o, J, { iker: 1, felni: TFELNI(), agy: SOTET() }); ivek(g, J, W * .99, 0, { elol: 1 }); o.kulso = { tav: L * 1.1 + 4, mag: 4 }; return o; }
function unimog(J, sz) { const o = ures(), g = o.g, [W, H, L] = J.meret, f = FEST(sz[1]), r = J.kerekR, fz = -L / 2, hy = r * 2 + .25;
  hull(g, [[fz + .05, W * .3, .32, .25, hy - .2, 5], [fz + .25, W * .34, .38, .32, hy - .15, 6], [fz + 1.05, W * .38, .42, .4, hy - .1, 7]], f, { seg: 28, sub: 3 });
  add(g, rbox(W * .5, .4, .05, .04), SOTET(), 0, hy - .28, fz + .06); for (const s of [-1, 1]) { elsoL(o, g, s * W * .37, hy - .52, fz + .2, 0, false, .3, .14); indexL(o, g, s * W * .45, hy - .52, fz + .18, s); }
  add(g, rbox(W * 1.02, .32, .25, .04), M(0x2a2e33), 0, r * 1.2, fz + .1); add(g, new THREE.BoxGeometry(W * .7, .12, .6), ALVAZ(), 0, r * 1.25, fz - .1);   // tolólap-tartó
  const kz0 = fz + 1.05, ky = r * 1.75, kh = H - ky; hull(g, [[kz0, W / 2 * .94, kh / 2, kh / 2, ky + kh / 2, 7], [kz0 + .3, W / 2 * .98, kh / 2, kh / 2, ky + kh / 2, 8], [kz0 + 1.6, W / 2 * .98, kh / 2, kh / 2, ky + kh / 2, 8], [kz0 + 1.7, W / 2 * .94, kh / 2 * .97, kh / 2, ky + kh / 2, 8]], f, { seg: 32, sub: 2 });
  add(g, new THREE.PlaneGeometry(W * .85, kh * .48), UVEG(), 0, ky + kh * .62, kz0 - .01, -.12, Math.PI, 0); for (const s of [-1, 1]) { add(g, new THREE.PlaneGeometry(1, kh * .42), UVEG(), s * (W / 2 * .98 + .006), ky + kh * .6, kz0 + .7, 0, s * Math.PI / 2, 0); tukor(g, s * W * .55, ky + kh * .6, kz0 + .1, s, 1); hull(g, [[fz + .15, .32, .05, .05, r * 1.25, 3], [fz + .7, .36, .32, .05, r * 1.6, 3], [kz0 + .05, .34, .2, .05, r * 1.5, 3]], FEK(), { seg: 16, sub: 3 }, s * (W / 2 - .2), 0, 0); }
  belso(o, g, -W * .24, ky + kh * .35, kz0 + .3, W * .9, { dolt: .95, kr: .22 }); fulkeDisz(o, g, W * .98, kz0, ky, kh, 1.7); o.kabinVege = kz0 + 1.7; tartalyFelep(o, J, sz, o.kabinVege + .25, r * 2 + .22, { festett: 0 });
  kerekek(o, J, { felni: M(0xc0281f, { metalness: .4, roughness: .5 }), w: r * .7, agy: SOTET() }); o.kulso = { tav: L * 1.2 + 4, mag: 4 }; return o; }
function busz(J, sz) { const o = ures(), g = o.g, [W, H, L] = J.meret, f = FEST(sz[1]), f2 = FEST(sz[2]), r = J.kerekR, has = .32, ov = 1.25;
  hull(g, [[-L / 2, W / 2 * .96, (H - has) / 2 * .98, (H - has) / 2, (H + has) / 2, 9], [-L / 2 + .15, W / 2, (H - has) / 2, (H - has) / 2, (H + has) / 2, 10], [L / 2 - .1, W / 2, (H - has) / 2, (H - has) / 2, (H + has) / 2, 10], [L / 2, W / 2 * .97, (H - has) / 2 * .98, (H - has) / 2, (H + has) / 2, 9]], (x, y) => y > ov && y < H - .3 ? sz[2] : sz[1], { seg: 40, sub: 2 });
  const uv = UVEG(); add(g, new THREE.PlaneGeometry(W * .92, H - ov - .1), uv, 0, (H + ov) / 2 + .05, -L / 2 - .006, -.03, Math.PI, 0); add(g, new THREE.PlaneGeometry(W * .8, .6), uv, 0, H - .55, L / 2 + .006);
  for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) add(g, new THREE.PlaneGeometry(1.12, H - ov - .38), uv, s * (W / 2 + .006), (H + ov) / 2, -L / 2 + 1.45 + i * 1.18, 0, s * Math.PI / 2, 0);
    for (const dz of [-L / 2 + .6, -.1]) add(g, new THREE.BoxGeometry(.008, H - has - .3, 1.2), M(0x1a1b1d, { roughness: .4 }), s > 0 ? s * (W / 2 + .004) : 99, (H + has) / 2 - .05, dz); tukor(g, s * W * .56, H - .5, -L / 2 + .1, s, 1); }
  for (const s of [-1, 1]) { elsoL(o, g, s * W * .38, .62, -L / 2 - .01, .09, true); elsoL(o, g, s * W * .3, .62, -L / 2 - .01, .07, true); indexL(o, g, s * W * .45, .62, -L / 2 - .01, s); hatsoL(o, g, s * W * .4, .75, L / 2 + .01, .14, .26); indexL(o, g, s * W * .4, 1.05, L / 2 + .01, s); }
  add(g, rbox(W * .5, .3, .04, .03), SOTET(), 0, .65, -L / 2 - .02); for (let i = 0; i < 8; i++) add(g, new THREE.BoxGeometry(W * .7, .02, .02), SOTET(), 0, .45 + i * .06, L / 2 + .01);   // motorrács hátul
  tabla(g, 'HGWS VÍZJÁRAT', W * .7, .32, '#111111', '#f2a92a', 0, H - .28, -L / 2 - .015, Math.PI, .8); rendszam(g, L / 2 + .02, .4);
  // a belsőben kék víztartályok
  for (let i = 0; i < 4; i++) { const tk = lathe(g, [[0, 0], [0, .55], [.1, .62], [1.4, .62], [1.5, .55], [1.5, 0]], M(0x2a8fd0, { roughness: .3, metalness: .1, transparent: true, opacity: .85 }), 20, 0, ov - .2, -L / 2 + 2.6 + i * 2.1); tk.rotation.x = Math.PI / 2; tk.position.z -= .75; }
  logok(g, .85, 0, W, 2.8); ivek(g, J, W * .99, 0); belso(o, g, -W * .3, 1.2, -L / 2 + .45, W * .9, { dolt: 1.25, kr: .26 });
  kerekek(o, J, { iker: 1, felni: TFELNI(), agy: SOTET() }); o.kulso = { tav: L * .95 + 4, mag: 4.5 }; return o; }

/* ---------------- nyerges vontató ---------------- */
function vontato(J, sz) { const o = ures(), g = o.g, [W, , L] = J.meret, fp = J.fp; homlokFulke(o, J, sz, fp.fulke, { kipufogo: fp.fulke === 'raba' || fp.fulke === 'scania' });
  const z0 = o.kabinVege, r = J.kerekR; alvaz(g, J, z0 - .5, L / 2, r + .15); alvazDisz(o, g, J, z0 + 1.2, L / 2 - .05, r + .15);
  const nyz = J.tengelytav / 2 - .35, nyy = r * 2 + .1; add(g, new THREE.CylinderGeometry(.55, .55, .12, 20), M(0x2a2e33, { metalness: .5 }), 0, nyy, nyz); add(g, new THREE.BoxGeometry(.25, .04, .5), M(0x2a2e33), 0, nyy + .07, nyz + .3);   // nyereg
  o.nyereg = [0, nyy + .06, nyz];
  for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(.3, .3, 1.1, 16).rotateX(Math.PI / 2), fp.fulke === 'tesla' ? M(0x2a2e33) : INOX(), s * (W / 2 - .35), .7, z0 + .7);   // üzemanyagtank / akkumulátor
    add(g, rbox(.5, .08, r * 2.6, .02), FEK(), s * (W / 2 - .25), r * 2.05, J.tengelytav / 2); hatsoL(o, g, s * W * .42, .7, L / 2 - .05, .22, .14); indexL(o, g, s * W * .3, .7, L / 2 - .05, s); }
  add(g, new THREE.BoxGeometry(W * .85, .5, .3), M(0x3a3e44, { metalness: .4 }), 0, .9, z0 + .2);   // levegőtartály, akkudoboz
  ivek(g, J, W * .99, 0, { elol: 1 }); kerekek(o, J, { iker: 1, felni: TFELNI(), agy: SOTET() }); o.kulso = { tav: 22, mag: 6.5 }; return o; }

/* ---------------- traktor ---------------- */
function traktor(J, sz) { const o = ures(), g = o.g, [W, H, L] = J.meret, fp = J.fp, f = FEST(sz[1]), f2 = FEST(sz[2]), r = J.kerekR, rf = fp.elsoR, fz = -L / 2, mtz = fp.mtz;
  const tz = J.tengelytav / 2, my = r + .15; // motorház
  hull(g, [[fz + .1, W * .16, .28, .25, my + .05, 5], [fz + .3, W * .19, .33, .28, my + .1, 6], [tz - r * .2 - .8, W * .2, .36, .32, my + .15, 6]], f, { seg: 24, sub: 3 });
  add(g, rbox(W * .3, .5, .06, .03), mtz ? M(0xeeeae0) : SOTET(), 0, my + .05, fz + .1); for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(W * .26, .02, .03), SOTET(), 0, my - .15 + i * .07, fz + .07);
  if (!mtz) { for (let i = 0; i < 5; i++) add(g, rbox(.7, .1, .25, .02), M(0x3a3e44), 0, rf * .9 + i * .11, fz - .05); }   // homloksúlyok
  for (const s of [-1, 1]) elsoL(o, g, s * W * .14, my + .25, fz + .14, 0, false, .16, .08);
  // fülke
  const kz0 = tz - r * .75, kz1 = tz + r * .45, ky = r * 1.05 + .1, kh = H - ky, kab = new THREE.Group(); g.add(kab);
  for (const [x, z] of [[-1, kz0], [1, kz0], [-1, kz1], [1, kz1]]) tube(kab, [x * W * .38, ky, z], [x * W * .36, H - .05, z], .04, mtz ? f2 : FEK());
  add(kab, rbox(W * .82, .1, kz1 - kz0 + .2, .03), mtz ? f2 : f, 0, H, (kz0 + kz1) / 2); add(kab, new THREE.BoxGeometry(W * .76, kh - .1, .02), UVEG(), 0, ky + kh / 2, kz0); add(kab, new THREE.BoxGeometry(W * .76, kh - .1, .02), UVEG(), 0, ky + kh / 2, kz1);
  for (const s of [-1, 1]) { add(kab, new THREE.BoxGeometry(.02, kh - .1, kz1 - kz0), UVEG(), s * W * .37, ky + kh / 2, (kz0 + kz1) / 2); tukor(kab, s * W * .48, H - .4, kz0, s, 1); }
  for (const s of [-1, 1]) { o.fenyek.elso.push(add(kab, new THREE.BoxGeometry(.16, .08, .05), LAMPA(0xfff2c8, 0), s * W * .3, H - .02, kz0 - .06)); hatsoL(o, kab, s * W * .36, H - .2, kz1 + .05, .1, .1); indexL(o, kab, s * W * .4, H - .05, kz0 - .04, s); }
  add(g, rbox(W * .3, .45, .5, .05), f, 0, ky + .2, (kz0 + kz1) / 2 - .1);   // padló, váltóakna
  // sárvédők a hátsó kerekek fölött
  for (const s of [-1, 1]) { hull(g, [[tz - r * 1.05, W * .14, .02, .02, r * 1.05, 3], [tz - r * .6, W * .16, .2, .02, r * 1.75, 3], [tz + r * .4, W * .16, .2, .02, r * 1.82, 3], [tz + r * 1.05, W * .14, .02, .02, r * 1.15, 3]], f, { seg: 16, sub: 3 }, s * (J.nyomtav / 2), 0, 0);
    if (!mtz) hull(g, [[-tz - rf * .9, .2, .02, .02, rf * 1.4, 3], [-tz, .22, .1, .02, rf * 2.05, 3], [-tz + rf * .9, .2, .02, .02, rf * 1.4, 3]], FEK(), { seg: 12, sub: 3 }, s * J.nyomtav / 2, rf - r, 0); }
  tube(g, [W * .12, my + .3, fz + .9], [W * .12, H + .15, fz + .9], .05, mtz ? SOTET() : KROM());   // kipufogó
  add(g, new THREE.BoxGeometry(.3, .15, .3), ALVAZ(), 0, .65, L / 2 - .1); o.vonohorog = [0, .62, L / 2 + .1];
  logok(g, my + .1, fz + 1.0, W * .44, .7);
  belso(o, g, 0, ky + .55, kz0 + .25, W * .7, { dolt: .9, kr: .2, kozep: 1 });
  kerekek(o, J, { elsoR: rf, elsoW: rf * .55, w: r * .55, felni: mtz ? M(0xc0281f, { roughness: .5 }) : M(0xb8bcc2, { metalness: .5, roughness: .45 }), agy: SOTET() });
  o.kulso = { tav: 14, mag: 5 }; return o; }

/* ---------------- BRDM: kétéltű páncélautó ---------------- */
function brdm(J, sz) { const o = ures(), g = o.g, [W, H, L] = J.meret, f = FEST(sz[1]), r = J.kerekR;
  hull(g, [[-L / 2, W * .28, .2, .25, .85, 2.2], [-L / 2 + .7, W * .47, .45, .45, 1.05, 3.2], [-L / 2 + 1.6, W * .5, .65, .5, 1.15, 4], [L / 2 - .9, W * .5, .68, .5, 1.15, 4], [L / 2, W * .44, .55, .4, 1.15, 3.4]], f, { seg: 28, sub: 3 });
  hull(g, [[-L / 2 + 1.1, W * .36, .02, .02, 1.75, 4], [-L / 2 + 1.9, W * .4, .35, .02, 1.78, 5], [L / 2 - .8, W * .4, .35, .02, 1.78, 5], [L / 2 - .5, W * .36, .02, .02, 1.75, 4]], f, { seg: 24, sub: 2 });
  for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.34, .14, .02), M(0x0e1a20, { roughness: .1, metalness: .6 }), s * .38, 1.88, -L / 2 + 1.55, -.6, 0, 0);   // figyelőnyílások
  add(g, new THREE.CylinderGeometry(.38, .42, .35, 14), f, 0, 2.2, -.2); add(g, new THREE.CylinderGeometry(.3, .3, .06, 14), FEK(), 0, 2.39, -.2);   // búvónyílás
  for (const s of [-1, 1]) { elsoL(o, g, s * W * .3, 1.35, -L / 2 + .62, .08, true); hatsoL(o, g, s * W * .32, 1.35, L / 2 + .01, .1, .1); indexL(o, g, s * W * .36, 1.2, -L / 2 + .65, s); }
  add(g, new THREE.CylinderGeometry(.2, .2, .1, 16).rotateX(Math.PI / 2), FEK(), 0, .85, L / 2 + .02); add(g, new THREE.BoxGeometry(.9, .5, .05), FEK(), 0, 1.25, -L / 2 + .5, -.7, 0, 0);   // vízsugár, hullámtörő
  for (const s of [-1, 1]) for (const z of [-.25, .55]) { const k = new THREE.Group(); k.position.set(s * W * .4, .45, z); g.add(k); kerek(k, .32, .18, M(0x55603d)); }   // hasi segédkerekek
  logok(g, 1.35, .4, W * .98, 1.1);
  belso(o, g, -W * .22, 1.55, -L / 2 + 1.55, W * .8, { dolt: .9, kr: .2 }); o.szem = [-W * .2, 1.92, -L / 2 + 1.75];
  kerekek(o, J, { felni: M(0x4d5a36, { roughness: .6 }), agy: SOTET() }); o.kulso = { tav: 10, mag: 4 }; o.uszik = 1; return o; }

/* ---------------- lánctalpas öntözőtank (T-55 jellegű), vízágyúval ---------------- */
function tank(J, sz) { const o = ures(), g = o.g, [W, H, L] = J.meret, f = FEST(sz[1]), f2 = FEST(sz[2]), r = J.kerekR, tr = J.nyomtav / 2;
  // teknő
  hull(g, [[-L / 2, W * .3, .12, .35, .75, 3], [-L / 2 + .9, W * .34, .4, .45, .95, 6], [L / 2 - .2, W * .34, .45, .45, 1.0, 7], [L / 2, W * .32, .4, .42, 1.0, 6]], f, { seg: 28, sub: 3 });
  for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.58, .05, L * .98), f, s * (tr), 1.45, .05);   // lánc feletti polc
  // lánctalp (felső és alsó ág), támgörgők, hajtókerék
  const lanc = M(0x2b2b2a, { roughness: .9, metalness: .3 });
  for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(.58, .07, L * .82), lanc, s * tr, 1.3, .1); add(g, new THREE.BoxGeometry(.58, .07, L * .78), lanc, s * tr, .035, 0);
    for (const z of [-L / 2 + .45, L / 2 - .35]) { add(g, new THREE.CylinderGeometry(.36, .36, .58, 18).rotateZ(Math.PI / 2), lanc, s * tr, .68, z); }
    for (let i = 0; i < 18; i++) add(g, new THREE.BoxGeometry(.6, .05, .1), lanc, s * tr, .03, -L * .39 + i * L * .78 / 17); }
  // torony vízágyúval
  const tor = new THREE.Group(); tor.position.set(0, 1.45, -.3); g.add(tor); o.torony = tor;
  lathe(tor, [[0, 0], [0, 1.1], [.18, 1.1], [.38, 1.0], [.56, .74], [.68, .38], [.72, 0]], f, 28);
  const cso = new THREE.Group(); cso.position.set(0, .45, -.85); tor.add(cso); o.agyu = cso;
  tube(cso, [0, 0, 0], [0, 0, -3.2], .1, f2); tube(cso, [0, 0, -3.2], [0, 0, -3.6], .16, KROM()); add(cso, new THREE.CylinderGeometry(.18, .12, .25, 16).rotateX(Math.PI / 2), M(0x2aa7d9, { metalness: .6 }), 0, 0, -3.7);
  add(tor, new THREE.CylinderGeometry(.22, .24, .2, 14), f, .35, .75, .3); add(tor, new THREE.CylinderGeometry(.06, .06, .5, 8), KROM(), -.35, .9, .2);
  logo(tor, 1.02, .3, 0, Math.PI / 2, .8); logo(tor, -1.02, .3, 0, -Math.PI / 2, .8);
  for (const s of [-1, 1]) { elsoL(o, g, s * W * .3, 1.25, -L / 2 + .55, .09, true); hatsoL(o, g, s * W * .3, 1.25, L / 2 + .01, .1, .1); }
  add(g, new THREE.CylinderGeometry(.3, .3, 1.4, 14).rotateZ(Math.PI / 2), M(0x3a3e30), 0, 1.25, L / 2 + .15);   // hordó a farán
  o.szoro = { agyu: 1 }; o.szem = [-.3, 2.35, -.3]; o.kulso = { tav: 13, mag: 5.5 };
  // futógörgők a négy fizikai kerékhez rendelve (oldalanként öt)
  const RW = .41, pos = [-1.9, -.95, 0, .95, 1.9];
  for (const [x, front] of [[-tr, 1], [tr, 1], [-tr, 0], [tr, 0]]) { const p = new THREE.Group(); p.position.set(x, r, front ? -J.tengelytav / 2 : J.tengelytav / 2); g.add(p); const subs = [];
    for (const zz of pos.filter(z => front ? z < 0 : z >= 0)) { const s = new THREE.Group(); s.position.set(0, RW - r, zz - (front ? -J.tengelytav / 2 : J.tengelytav / 2)); p.add(s); kerek(s, RW, .42, M(0x4d5a36, { roughness: .6 })); subs.push(s); }
    p.userData.forg = subs; p.userData.nemKormanyoz = 1; o.kerek.push(p); }
  return o; }

/* ---------------- pótkocsik ---------------- */
/* tartálypótkocsi (nyerges): a királycsap a csoport origójában (y = nyereg magassága), a tengelyek a csoporton belül +Z irányban */
export function epitPotkocsi(J, sz) { const P = J.potkocsi, g = new THREE.Group(), o = { g, kerek: [], fenyek: { hatso: [], fek: [], index: [] } };
  if (P.tip === 'tartaly') { const L = P.hossz, r = .5, y0 = 1.25, mat = INOX(), tz = P.L;
    tartaly(g, -.9, L - .9, y0, 2.48, 2.0, mat, { abroncs: 5 }); for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.14, .3, L - 1.5), ALVAZ(), s * .5, y0 - .05, L / 2 - .9);
    for (const s of [-1, 1]) { tube(g, [s * .8, 0, 1.5], [s * .8, y0, 1.5], .05, ALVAZ()); add(g, new THREE.BoxGeometry(.25, .06, .25), ALVAZ(), s * .8, .03, 1.5); }   // támláb
    for (const dz of [-1.31, 0, 1.31].slice(0, P.tengely)) for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * .9, r, tz + dz); g.add(w); kerek(w, r, .32, TFELNI()); const w2 = new THREE.Group(); w2.position.set(s * 1.15, r, tz + dz); g.add(w2); kerek(w2, r, .32, TFELNI()); o.kerek.push(w, w2);
      add(g, rbox(.6, .05, 1.2, .02), FEK(), s * 1.02, r * 2.1, tz + dz); }
    for (const s of [-1, 1]) { const t = add(g, new THREE.BoxGeometry(.3, .14, .04), LAMPA(0xb01010, .15), s * 1.0, .9, L - .88); o.fenyek.hatso.push(t); o.fenyek.fek.push(t); const ix = add(g, new THREE.BoxGeometry(.1, .1, .04), LAMPA(0xffa020, 0), s * .7, .9, L - .88); ix.userData.s = s; o.fenyek.index.push(ix); }
    add(g, new THREE.BoxGeometry(2.3, .2, .1), M(0xc0281f), 0, .6, L - .85); rendszam(g, L - .82, .78); o.kingpinY = y0 - .2; o.r = r; o.vege = L - .9; o.ury = y0 + 1; }
  else { /* lajt: vonórúd elöl, tartály egy vagy két tengelyen */ const L = P.hossz, tz = P.L, r = P.tengely > 1 ? .62 : .5, D = P.tengely > 1 ? 2.0 : 1.5, y0 = r * 1.6, mat = FEST(J.id === 'belarusz' ? 0x2aa7d9 : 0x2f7a3a);
    tube(g, [0, .55, 0], [0, y0 + .1, 1.4], .07, ALVAZ()); tartaly(g, 1.3, L - .2, y0, D * 1.08, D, mat, { abroncs: 3 });
    const zs = P.tengely > 1 ? [tz - .7, tz + .7] : [tz]; for (const z of zs) for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * (D * .5 + .25), r, z); g.add(w); kerek(w, r, .38, M(0xc9ccd0, { metalness: .5 })); o.kerek.push(w); }
    for (const s of [-1, 1]) { const t = add(g, new THREE.BoxGeometry(.18, .12, .04), LAMPA(0xb01010, .15), s * D * .45, .8, L - .15); o.fenyek.hatso.push(t); o.fenyek.fek.push(t); }
    o.kingpinY = .55; o.r = r; o.vege = L - .2; o.ury = y0 + D; }
  g.traverse(m => { if (m.isMesh) m.receiveShadow = !m.material.transparent; }); return o; }

const B = { kispolszki, szedan, ferde, kombi, niva, barkasz: J => egyteru(J, J.szinek_aktiv, 0), uaz: J => egyteru(J, J.szinek_aktiv, 1), furgon, robor, orros, homlok, unimog, busz, vontato, traktor, brdm, tank };
export function epit2(J, sz) { const f = B[J.forma]; if (!f) return null; J.szinek_aktiv = sz; return f(J, sz); }
