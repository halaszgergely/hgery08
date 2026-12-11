// Locsoló Város – repülőtér: kifutó, gurulóút, előtér, terminál, irányítótorony, hangárok, álló utasszállítók és a le- és felszálló járat.
import * as THREE from 'three';
import * as W from './world.js?v=202612111605';
import { signTex } from './textures.js?v=202612111605';

const quad = (P, a, b, c, d, n = [0, 1, 0]) => { P.pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) P.nrm.push(...n); };
const P0 = () => ({ pos: [], nrm: [] });
const geo = P => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.nrm, 3)); return g; };
// vízszintes lap rácsra bontva (a város hajlítása csúcsonként hat, ezért a nagy lapokat fel kell osztani)
function plate(P, x0, z0, x1, z1, y, cell = 20) { const nx = Math.max(1, Math.ceil((x1 - x0) / cell)), nz = Math.max(1, Math.ceil((z1 - z0) / cell));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, c = z0 + (z1 - z0) * j / nz, d = z0 + (z1 - z0) * (j + 1) / nz; quad(P, [a, y, d], [b, y, d], [b, y, c], [a, y, c]); } }
function box(P, x0, y0, z0, x1, y1, z1) { quad(P, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); quad(P, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); quad(P, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
  quad(P, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]); quad(P, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); }

/* utasszállító (kódból): törzs, nyilazott szárny, két hajtómű, vezérsíkok, futómű */
function airliner(livery = 0x1f8fd6) {
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: .35, metalness: .2 }), col = new THREE.MeshStandardMaterial({ color: livery, roughness: .4, metalness: .2 }), dark = new THREE.MeshStandardMaterial({ color: 0x1b2229, roughness: .2, metalness: .7 }), grey = new THREE.MeshStandardMaterial({ color: 0x8b9298, roughness: .5, metalness: .5 });
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const R = 1.95, Y = 3.6;
  add(new THREE.CylinderGeometry(R, R, 26, 18).rotateX(Math.PI / 2), white, 0, Y, 0);
  add(new THREE.SphereGeometry(R, 18, 12).scale(1, 1, 2.3), white, 0, Y, -13);                                       // orr
  add(new THREE.CylinderGeometry(R, .45, 9, 18).rotateX(-Math.PI / 2).translate(0, 0, 4.5), white, 0, Y, 13).rotation.x = -.11;   // farokkúp
  add(new THREE.BoxGeometry(R * 2.02, .5, 25), dark, 0, Y + .55, -.5);                                              // ablaksor
  add(new THREE.BoxGeometry(R * 2.03, .28, 30), col, 0, Y - .35, 0);                                                // csík
  add(new THREE.BoxGeometry(2.6, .7, 1.2), dark, 0, Y + .75, -15.3);                                                // pilótafülke
  const wing = (span, root, tip, sweep, th) => { const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(span, sweep), new THREE.Vector2(span, sweep + tip), new THREE.Vector2(0, root)]); return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }).rotateX(Math.PI / 2); };
  for (const s of [-1, 1]) { const w = add(wing(16.5, 6.2, 1.8, 7.5, .5), white, s * 1.2, Y - .9, -4.5); w.scale.x = s; w.rotation.z = s * .06;
    const hs = add(wing(6, 3, 1.2, 3, .3), white, s * .6, Y + .7, 13.2); hs.scale.x = s;
    add(new THREE.CylinderGeometry(1.15, 1, 4.4, 14).rotateX(Math.PI / 2), col, s * 5.6, Y - 2.1, -3.4); add(new THREE.CylinderGeometry(.95, .95, .3, 14).rotateX(Math.PI / 2), dark, s * 5.6, Y - 2.1, -5.55);
    add(new THREE.BoxGeometry(.3, 1.2, 2.4), white, s * 5.6, Y - 1.3, -2.6);
    add(new THREE.CylinderGeometry(.6, .6, .9, 10).rotateZ(Math.PI / 2), dark, s * 2.6, .6, 1.2); add(new THREE.BoxGeometry(.25, 2.2, .25), grey, s * 2.6, 1.7, 1.2); }
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(5.5, 0), new THREE.Vector2(7.6, 6.4), new THREE.Vector2(5.6, 6.4)]), { depth: .4, bevelEnabled: false }).rotateY(-Math.PI / 2);
  add(fin, col, .2, Y + 1.2, 10.5);
  add(new THREE.CylinderGeometry(.5, .5, .5, 10).rotateZ(Math.PI / 2), dark, 0, .5, -11.5); add(new THREE.BoxGeometry(.2, 2.2, .2), grey, 0, 1.6, -11.5);
  return g;
}

export function createAirport(root, M) {
  const A = W.AIR, y = A.y, asph = P0(), white = P0(), yellow = P0(), conc = P0(), glass = P0(), roof = P0(), lampW = P0(), lampG = P0(), lampR = P0();
  const rw = A.rw, tx = A.taxi, ap = A.apron;
  // burkolatok
  plate(asph, rw.x - rw.w / 2, rw.z0, rw.x + rw.w / 2, rw.z1, y + .07); plate(asph, tx.x0, tx.z - tx.w / 2, tx.x1, tx.z + tx.w / 2, y + .07); plate(asph, ap.x0, ap.z0, ap.x1, ap.z1, y + .07);
  plate(asph, A.park.x0, A.park.z0, A.park.x1, A.park.z1, y + .07); plate(conc, 947, 84, 1010, 216, y + .07);
  // kifutó: szegélyvonal, középvonal, küszöbcsíkok, célpontjelek
  const L = y + .09;
  for (const s of [-1, 1]) plate(white, rw.x + s * (rw.w / 2 - 1.2) - .45, rw.z0 + 4, rw.x + s * (rw.w / 2 - 1.2) + .45, rw.z1 - 4, L, 40);
  for (let z = rw.z0 + 70; z < rw.z1 - 70; z += 50) plate(white, rw.x - .45, z, rw.x + .45, z + 30, L, 40);
  for (const e of [rw.z0 + 8, rw.z1 - 38]) for (let k = -5; k <= 5; k++) { if (!k) continue; plate(white, rw.x + k * 3 - .9, e, rw.x + k * 3 + .9, e + 30, L, 40); }
  for (const e of [rw.z0 + 150, rw.z1 - 172]) for (const s of [-1, 1]) plate(white, rw.x + s * 9 - 2.5, e, rw.x + s * 9 + 2.5, e + 22, L, 40);
  // gurulóút és előtér: sárga vezetővonal, állóhelyek
  plate(yellow, ap.x1 - 20, tx.z - .2, tx.x1, tx.z + .2, L, 40); plate(yellow, ap.x1 - 20.2, ap.z0 + 30, ap.x1 - 19.8, ap.z1 - 20, L, 40);
  for (const G of A.gates) { plate(yellow, G.x - 22, G.z - .2, ap.x1 - 20, G.z + .2, L, 40); }
  for (const S of A.spots) plate(yellow, S.x - .2, S.z - 6, S.x + .2, S.z + 30, L, 40);
  // parkoló vonalai
  for (let x = A.park.x0 + 4; x < A.park.x1 - 2; x += 3) for (const z of [A.park.z0 + 2, A.park.z1 - 8, (A.park.z0 + A.park.z1) / 2 - 7, (A.park.z0 + A.park.z1) / 2 + 1]) plate(white, x - .07, z, x + .07, z + 6, L, 40);
  // terminál: test, üvegsáv a két hosszú oldalon, előtető, tetőperem
  const T = A.term, tx0 = T.x - T.w / 2, tx1 = T.x + T.w / 2, tz0 = T.z - T.d / 2, tz1 = T.z + T.d / 2;
  box(conc, tx0, y, tz0, tx1, y + T.h, tz1); box(roof, tx0 - 1.5, y + T.h, tz0 - 1.5, tx1 + 1.5, y + T.h + .8, tz1 + 1.5);
  for (let z = tz0 + 4; z < tz1 - 4; z += 10) { box(glass, tx0 - .15, y + 1, z, tx0, y + 9.5, z + 8.4); box(glass, tx1, y + 2.4, z, tx1 + .15, y + 10.5, z + 8.4); }
  box(roof, tx0 - 7, y + 4.6, tz0 + 14, tx0, y + 5, tz1 - 14); for (let z = tz0 + 16; z < tz1 - 14; z += 12) box(conc, tx0 - 6.6, y, z, tx0 - 6.2, y + 4.6, z + .4);
  // utashidak a kapukhoz
  for (const G of A.gates) { box(conc, tx1, y + 3.6, G.z - 7.2, G.x - 14.5, y + 6.2, G.z - 4.8); box(conc, G.x - 16, y, G.z - 6.6, G.x - 15.2, y + 3.6, G.z - 5.4); }
  // hangárok: fal, íves tető, kapu
  for (const H of A.hangars) { const x0 = H.x - H.w / 2, x1 = H.x + H.w / 2, z0 = H.z - H.d / 2, z1 = H.z + H.d / 2; box(conc, x0, y, z0, x1, y + H.h - 4, z1);
    const n = 8; for (let i = 0; i < n; i++) { const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, xa = H.x - Math.cos(a0) * H.w / 2, xb = H.x - Math.cos(a1) * H.w / 2, ya = y + H.h - 4 + Math.sin(a0) * 5.5, yb = y + H.h - 4 + Math.sin(a1) * 5.5, nx = -Math.cos((a0 + a1) / 2), ny = Math.sin((a0 + a1) / 2);
      quad(roof, [xa, ya, z1], [xb, yb, z1], [xb, yb, z0], [xa, ya, z0], [nx, ny, 0]); quad(conc, [xa, y + H.h - 4, z1], [xb, y + H.h - 4, z1], [xb, yb, z1], [xa, ya, z1], [0, 0, 1]); quad(conc, [xb, y + H.h - 4, z0], [xa, y + H.h - 4, z0], [xa, ya, z0], [xb, yb, z0], [0, 0, -1]); }
    box(glass, x0 + 6, y, z1, x1 - 6, y + H.h - 5, z1 + .2); }
  // torony: szár, üvegkabin, tető
  const TW = A.tower; for (let i = 0; i < 8; i++) { const a0 = Math.PI * 2 * i / 8, a1 = Math.PI * 2 * (i + 1) / 8, c = (r, a) => [TW.x + Math.cos(a) * r, TW.z + Math.sin(a) * r], n = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)];
    const [ax, az] = c(3.2, a0), [bx, bz] = c(3.2, a1), [cx, cz] = c(5.6, a0), [dx, dz] = c(5.6, a1), [ex, ez] = c(6.4, a0), [fx, fz] = c(6.4, a1), h = y + TW.h;
    quad(conc, [bx, y, bz], [ax, y, az], [ax, h, az], [bx, h, bz], n); quad(conc, [dx, h, dz], [cx, h, cz], [ax, h, az], [bx, h, bz], [0, -1, 0]); quad(glass, [dx, h, dz], [cx, h, cz], [ex, h + 4.2, ez], [fx, h + 4.2, fz], n); quad(roof, [TW.x, h + 5.6, TW.z], [fx, h + 4.2, fz], [ex, h + 4.2, ez], [TW.x, h + 5.6, TW.z]); }
  // fények: kifutó szegélye (fehér), küszöb (zöld / piros), gurulóút (kék helyett zöld)
  for (let z = rw.z0; z <= rw.z1; z += 40) for (const s of [-1, 1]) box(lampW, rw.x + s * (rw.w / 2 + 1) - .2, y, z - .2, rw.x + s * (rw.w / 2 + 1) + .2, y + .45, z + .2);
  for (let k = -5; k <= 5; k++) { box(lampG, rw.x + k * 3.2 - .2, y, rw.z0 - 2.2, rw.x + k * 3.2 + .2, y + .4, rw.z0 - 1.8); box(lampG, rw.x + k * 3.2 - .2, y, rw.z1 + 1.8, rw.x + k * 3.2 + .2, y + .4, rw.z1 + 2.2); box(lampR, rw.x + k * 3.2 - .2, y, rw.z0 - 6.2, rw.x + k * 3.2 + .2, y + .4, rw.z0 - 5.8); box(lampR, rw.x + k * 3.2 - .2, y, rw.z1 + 5.8, rw.x + k * 3.2 + .2, y + .4, rw.z1 + 6.2); }
  for (let x = tx.x0; x <= tx.x1; x += 24) for (const s of [-1, 1]) box(lampG, x - .15, y, tx.z + s * (tx.w / 2 + .8) - .15, x + .15, y + .35, tx.z + s * (tx.w / 2 + .8) + .15);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...o }), mesh = (P, m, sh = false, off = 0) => { const o = new THREE.Mesh(geo(P), m); o.receiveShadow = true; o.castShadow = sh; if (off) { m.polygonOffset = true; m.polygonOffsetFactor = -off; m.polygonOffsetUnits = -off * 2; } root.add(o); return o; };
  const am = (M.asphalt || M.road).clone(); am.polygonOffset = true; am.polygonOffsetFactor = -1; am.polygonOffsetUnits = -2; { const g = geo(asph), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 12; uv[i * 2 + 1] = p.getZ(i) / 12; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const o = new THREE.Mesh(g, am); o.receiveShadow = true; root.add(o); }
  mesh(white, std(0xe9ecef), false, 2); mesh(yellow, std(0xf2c230), false, 2); mesh(conc, std(0xd9dcdf, { roughness: .8 }), true, 1); mesh(roof, std(0x5d6770, { roughness: .6, metalness: .3 }), true);
  const gm = new THREE.MeshStandardMaterial({ color: 0x29475c, roughness: .08, metalness: .8, emissive: 0xffd9a0, emissiveIntensity: 0 }); mesh(glass, gm);
  const lm = [new THREE.MeshBasicMaterial({ color: 0xfff4d6 }), new THREE.MeshBasicMaterial({ color: 0x38e06a }), new THREE.MeshBasicMaterial({ color: 0xff3b30 })]; mesh(lampW, lm[0]); mesh(lampG, lm[1]); mesh(lampR, lm[2]);
  // feliratok
  const sign = (txt, w, h, x, yy, z, ry, bg = '#1f8fd6') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTex(txt, bg, '#fff', 1024, 128), roughness: .6, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 })); m.position.set(x, yy, z); m.rotation.y = ry; root.add(m); return m; };
  sign('LOCSOLÓ VÁROS REPÜLŐTÉR', 44, 3.4, tx0 - .3, y + T.h - 2.2, T.z, -Math.PI / 2); sign('LOCSOLÓ VÁROS', 30, 3, tx1 + .3, y + T.h - 1.6, T.z, Math.PI / 2);
  for (const H of A.hangars) sign('HGWS AERO', 22, 2.6, H.x, y + H.h - 2.6, H.z + H.d / 2 + .3, 0, '#2d3238');
  // szélzsák
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 7, 6), std(0xcfd4d8)); p.position.set(rw.x - 40, y + 3.5, rw.z1 - 120); root.add(p); const s = new THREE.Mesh(new THREE.ConeGeometry(.55, 2.6, 10, 1, true).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xff6a1a, side: THREE.DoubleSide, roughness: .8 })); s.position.set(rw.x - 38.6, y + 6.8, rw.z1 - 120); root.add(s); }
  // álló utasszállítók a kapuknál (az orr a terminál felé)
  A.gates.forEach((G, i) => { const p = airliner(i ? 0xd9822b : 0x1f8fd6); p.position.set(G.x, y + .07, G.z); p.rotation.y = Math.PI / 2; root.add(p); });
  // menetrend szerinti járat: leszáll, kigurul, eltűnik; majd felszáll
  const jet = airliner(0x2a9bd8); jet.visible = false; root.add(jet); let ph = 20, mode = 0;
  function update(dt, night) {
    gm.emissiveIntensity = night ? .55 : 0; ph += dt; const T0 = 75; if (ph > T0) { ph = 0; mode = 1 - mode; }
    const t = ph; let z, yy, pitch = 0, vis = t < 46;
    if (mode) { // felszállás dél felől észak felé (−z)
      const a = 2.6, tr = 26; if (t < tr) { z = rw.z1 - 60 - .5 * a * t * t; yy = 0; pitch = t > 22 ? (t - 22) * .035 : 0; } else { const v = a * tr, u = t - tr; z = rw.z1 - 60 - .5 * a * tr * tr - v * u; yy = u * u * .55 + u * 3; pitch = .16; } }
    else { // leszállás észak felől (+z irányba gurul ki)
      const td = 20, v0 = 70; if (t < td) { const u = td - t; z = rw.z0 + 90 - u * v0; yy = u * 4.2 + u * u * .1; pitch = .05; } else { const u = t - td, d = 5.2; const tt = Math.min(u, v0 / d); z = rw.z0 + 90 + v0 * tt - .5 * d * tt * tt; yy = 0; vis = u < v0 / d + 6; } }
    jet.visible = vis; if (!vis) return; jet.position.set(rw.x, y + .07 + yy, z); jet.rotation.set(0, 0, 0); jet.rotateY(mode ? 0 : Math.PI); jet.rotateX(pitch);
  }
  return { update };
}
