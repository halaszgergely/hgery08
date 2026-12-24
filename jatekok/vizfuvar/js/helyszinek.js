/* Helyszínek: a miskolci HGWS telephely (iroda, garázs, kút és víztöltő, víztorony, ballonraklapok, benzinkút, cégtábla),
   benzinkutak a főutak mellett, a fuvarcél jelölője és a HGWS iroda. Az épületek saját modellek (modelltar.js). Minden a talajhoz igazítva, a domborzati csempék betöltésekor újraigazítva. */
import * as THREE from 'three';
import { M, add, tube, logo, tabla, ballon } from './modellkit.js?v=202612250012';

export function createPlaces(scene, ground, D, T3) {   /* T3: modelltár (modelltar.js) */ const root = new THREE.Group(); scene.add(root); const fix = [];
  const place = (o, x, z, off = 0) => { o.position.set(x, ground(x, z) + off, z); o.userData.fy = [x, z, off]; fix.push(o); root.add(o); return o; };
  // talajra simuló betonlap (rácsosan mintavételezve)
  const paved = [];
  function slab(cx, cz, w, d, rot, col, step = 6, faj = 0, off = .1) { if (off < .11) paved.push([cx, cz, w / 2, d / 2, Math.cos(rot), Math.sin(rot)]); const nx = Math.max(1, Math.ceil(w / step)), nz = Math.max(1, Math.ceil(d / step)), g = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position, c = Math.cos(rot), s = Math.sin(rot);
    const upd = () => { for (let i = 0; i < p.count; i++) { const lx = p.getX(i), lz = p.getZ(i), wx = cx + lx * c + lz * s, wz = cz - lx * s + lz * c; p.setY(i, ground(wx, wz) + off); } p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
    upd(); const cl = new THREE.Color(col), n = p.count, uv = g.attributes.uv, cs = [3, 2.56, 2.6][faj] || 3; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [cl.r, cl.g, cl.b]).flat(), 3)); g.setAttribute('_faj', new THREE.Float32BufferAttribute(new Float32Array(n).fill(faj), 1)); for (let i = 0; i < n; i++) uv.setXY(i, p.getX(i) / cs, p.getZ(i) / cs);
    const m = new THREE.Mesh(g, T3.mat); m.position.set(cx, 0, cz); m.rotation.y = rot; m.receiveShadow = true; m.userData.upd = upd; root.add(m); fix.push(m); return m; }
  // ---- a telephely ----
  const T = D.telephely, dx = T.kapu[0] - T.x, dz = T.kapu[1] - T.z, rot = Math.atan2(dx, dz);   // a kapu felé néz (+Z helyi tengely)
  const base = new THREE.Group(); base.rotation.y = rot; place(base, T.x, T.z);
  slab(T.x, T.z, 70, 56, rot, 0x7f7b72); const toW = (lx, lz) => [T.x + lx * Math.cos(rot) + lz * Math.sin(rot), T.z - lx * Math.sin(rot) + lz * Math.cos(rot)];
  // bekötőút a kapuig
  { const [gx, gz] = toW(0, 28), L = Math.hypot(T.kapu[0] - gx, T.kapu[1] - gz); if (L > 2) slab((gx + T.kapu[0]) / 2, (gz + T.kapu[1]) / 2, 8, L + 6, Math.atan2(T.kapu[0] - gx, T.kapu[1] - gz), 0x5b5c5e, 4, 0, .085); }
  const mod = (par, n, x, z, ry, doboz) => { const m = T3.uj(n, doboz); m.position.set(x, 0, z); m.rotation.y = ry || 0; par.add(m); return m; }, steel = M(0x8d949a, { metalness: .6, roughness: .45 });
  const helyiSlab = (lx, lz, w, d, col, faj, off) => { const [x, z] = toW(lx, lz); return slab(x, z, w, d, rot, col, 4, faj, off); };
  // épületek
  mod(base, 'iroda', -18, -18, 0, [18, 7, 10]); mod(base, 'csarnok', 14, -16, 0, [20, 7.5, 14]); mod(base, 'hidroglobusz', 27, -2, 0, [3, 19, 3]); mod(base, 'szivattyuhaz', 19.5, 10, 0, [4, 3, 3]); mod(base, 'kut', 24, 10, Math.PI, [3, 1, 3]);
  mod(base, 'ballontolto', 6, 10, 0, [6, 3.4, .4]); mod(base, 'tartalytolto', -2, -9, 0, [8.6, .4, .4]); mod(base, 'keverek', -6, 4, 0, [.8, 1.8, .5]); mod(base, 'porta', -9.4, 25.2, 0, [2.4, 2.4, 2.2]);
  // feliratok, emblémák
  tabla(base, 'HGWS', 3.4, 1.15, '#f0b91e', '#15181c', -12.4, 6.75, -12.68, 0, .35); logo(base, -27.03, 5.4, -18.6, -Math.PI / 2, 4); tabla(base, 'VÍZFUVAR KFT.', 6.4, .8, '#1f7d3c', '#ffffff', -21.2, 7.18, -12.93, 0);
  tabla(base, 'GARÁZS', 4.6, .72, '#1f7d3c', '#ffffff', 14, 6.02, -8.93, 0); logo(base, 24.04, 5.0, -16, Math.PI / 2, 4.4); for (const a of [0, Math.PI]) logo(base, 27 + Math.sin(a) * 3.6, 15.75, -2 + Math.cos(a) * 3.6, a, 3.6);
  for (const [x, n] of [[8, '1'], [20, '2']]) tabla(base, n, .7, .7, '#f0b91e', '#15181c', x, 5.62, -8.86, 0);
  tabla(base, 'BALLONTÖLTŐ', 5.2, .7, '#1f97cf', '#ffffff', 6, 2.75, 12.42, Math.PI); tabla(base, 'BALLONTÖLTŐ', 5.4, .7, '#1f97cf', '#ffffff', 6, 2.9, 12.56, 0); tabla(base, 'TARTÁLYTÖLTŐ', 4.4, .6, '#1f97cf', '#ffffff', -2, 5.35, -8.87, 0); tabla(base, 'KEVERÉK', .66, .16, '#c8261c', '#ffffff', -6, 1.32, 4.24, 0);
  // raklapok, rajtuk két rétegben a ballonok
  for (let p = 0; p < 4; p++) { const rp = mod(base, 'raklap', -10 + p * 2.3, 14, (p % 2) * .06 - .03, [1.2, .14, .8]); for (let i = 0; i < (p === 3 ? 6 : 12); i++) { const b = ballon(rp); b.position.set(-.42 + (i % 3) * .42, .145 + Math.floor(i / 6) * .565, (Math.floor(i / 3) % 2) * .36 - .18); } }
  { const r1 = mod(base, 'raklap', -12.6, 13.9, 0, [1.2, .14, .8]); for (let k = 1; k < 6; k++) { const r2 = T3.uj('raklap', [1.2, .14, .8]); r2.position.y = k * .146; r2.rotation.y = Math.sin(k * 5) * .03; r1.add(r2); } }
  // burkolati jelek: parkolóállások, haladási nyilak, járda az iroda előtt
  helyiSlab(-18, -11.2, 18, 3, 0xb7b5af, 1, .16); for (let i = 0; i <= 6; i++) helyiSlab(-32 + i * 2.7, -1, .12, 5, 0xe8e8e2, 12, .13); helyiSlab(-23.9, -3.5, 16.3, .12, 0xe8e8e2, 12, .13);
  for (const x of [5, 11, 17, 23]) helyiSlab(x, -5.6, .12, 6, 0xe0b21c, 12, .13); helyiSlab(-2, -5.4, .12, 5, 0xe0b21c, 12, .13); helyiSlab(0, 24, 10, .4, 0xe8e8e2, 12, .13);
  // zászlórudak HGWS-zászlóval
  for (let i = 0; i < 3; i++) { const x = -31 + i * 2.2; tube(base, [x, 0, 25], [x, 7.2, 25], .045, steel); const f = tabla(base, 'HGWS', 1.9, 1.15, ['#f0b91e', '#1f7d3c', '#1f97cf'][i], i ? '#ffffff' : '#15181c', x + .98, 6.5, 25); f.material.side = THREE.DoubleSide; const p = f.geometry = new THREE.PlaneGeometry(1.9, 1.15, 10, 1), q = p.attributes.position; for (let k = 0; k < q.count; k++) q.setZ(k, Math.sin((q.getX(k) + .95) * 3.4 + i) * .10 * (q.getX(k) + .95)); p.computeVertexNormals(); f.castShadow = true; }
  // drótfonatos kerítés betonlábazaton
  { const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'); x2.strokeStyle = '#a9b0b4'; x2.lineWidth = 5; x2.beginPath(); for (const o of [-64, 0, 64]) { x2.moveTo(o, 0); x2.lineTo(o + 64, 64); x2.moveTo(o + 64, 0); x2.lineTo(o, 64); } x2.stroke(); const ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace; ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.anisotropy = 4;
    const fm = new THREE.MeshStandardMaterial({ map: ft, transparent: true, alphaTest: .12, side: THREE.DoubleSide, roughness: .5, metalness: .4 }), oszl = [], lab = M(0x9d9b95, { roughness: .9 });
    for (const [ax, az, bx, bz] of [[-35, -28, 35, -28], [-35, -28, -35, 28], [35, -28, 35, 28], [-35, 28, -6, 28], [6, 28, 35, 28]]) { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2.6), ry = Math.abs(bx - ax) > 1 ? 0 : Math.PI / 2; for (let i = 0; i <= n; i++) oszl.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]);
      const g = new THREE.PlaneGeometry(L, 1.7), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L / .16, u.getY(i) * 1.7 / .16); const f = add(base, g, fm, (ax + bx) / 2, 1.1, (az + bz) / 2); f.rotation.y = ry; f.castShadow = false; const l = add(base, new THREE.BoxGeometry(L, .3, .14), lab, (ax + bx) / 2, .12, (az + bz) / 2); l.rotation.y = ry; }
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .035, 2.05, 7).translate(0, 1.02, 0), steel, oszl.length), m4 = new THREE.Matrix4(); oszl.forEach(([x, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, 0, z))); im.castShadow = true; base.add(im); }
  // cégtábla a kapu mellett, tolókapu félrehúzva
  tabla(base, 'HGWS VÍZFUVAR – MISKOLCI TELEPHELY', 8, .9, '#1f7d3c', '#ffffff', 12, 2.62, 28.12, 0); { const h = tabla(base, 'HGWS VÍZFUVAR', 8, .9, '#1f7d3c', '#ffffff', 12, 2.62, 28.04, Math.PI); void h; } for (const x of [8.1, 15.9]) tube(base, [x, 0, 28.08], [x, 3.1, 28.08], .06, steel);
  { const kp = new THREE.Group(); kp.position.set(9.4, 0, 27.6); base.add(kp); const zm = M(0x1f7d3c, { roughness: .45, metalness: .3 }); for (const y of [.18, 1.0, 1.75]) add(kp, new THREE.BoxGeometry(6.4, .08, .06), zm, 0, y, 0); for (let i = 0; i <= 26; i++) add(kp, new THREE.BoxGeometry(.035, 1.6, .035), zm, -3.2 + i * .246, .96, 0); }
  // fák és bokrok a telephely körül
  if (T3.faMat) for (const [n, x, z, s, a] of [['fa_hars', -30, -30.5, 1, 1], ['fa_nyir', -22, -31, .9, 2], ['fa_juhar', -8, -31.5, .85, 3], ['fa_hars', 3, -31, .95, 4], ['fa_nyir', 26, -31, 1, 5], ['fa_juhar', -38.5, -16, .9, 6], ['fa_hars', -38.5, 2, 1, 7], ['fa_nyir', -38, 14, .9, 8], ['bokor', -28, -12.2, .8, 1], ['bokor', -29.5, -14, 1, 4], ['bokor', -8.2, -12.6, .7, 3], ['bokor', -26, 26.2, .9, 2], ['bokor', -23.6, 26.4, .8, 5], ['bokor', -20.8, 26.1, 1, 6], ['bokor', 20, 26.4, .9, 7], ['bokor', 22.6, 26.2, .8, 8], ['bokor', 25.4, 26.5, 1, 9]]) { if (!T3.geo[n]) continue; const m = new THREE.Mesh(T3.geo[n], T3.faMat); m.scale.setScalar(s); m.rotation.y = a * 1.7; m.castShadow = m.receiveShadow = true; const [wx, wz] = toW(x, z); place(m, wx, wz); }
  // ütközési alaprajzok (a járműfizika az OSM-épületekkel együtt kezeli)
  const rings = []; const rr = (tw2, lx, lz, w, d) => rings.push([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => tw2(lx + a, lz + b)));
  for (const [lx, lz, w, d] of [[-18, -18, 18, 10], [14, -16, 20, 14], [19.5, 10, 3, 3], [24, 10, 3, 3], [27, -2, 3.6, 3.6], [-6, 4, .8, .5], [6, 12.5, 6.4, .5], [-6, -9, .5, .5], [2, -9, .5, .5], [-7.2, -9.6, 1.3, 1.3], [30, 8, 2.2, 4.4], [-9.4, 25.2, 2.6, 2.4], [-7.5, 26.8, .4, .4], [8.1, 28.08, .2, .2], [15.9, 28.08, .2, .2]]) rr(toW, lx, lz, w, d);
  // ---- benzinkutak ----
  for (const k of D.kutak || []) { const g = new THREE.Group(); g.rotation.y = k.rot; place(g, k.x, k.z); slab(k.x, k.z, 26, 22, k.rot, 0x757168);
    mod(g, 'benzinkut', 0, 0, 0, [11, 5.6, 11]); tabla(g, 'BENZIN · KEVERÉK', 6.4, .5, '#f1efe9', '#c92a20', 0, 5.58, 5.72, 0, .3); tabla(g, 'BENZIN · KEVERÉK', 6.4, .5, '#f1efe9', '#c92a20', 0, 5.58, -5.72, Math.PI, .3); tabla(g, 'BOLT', 2.2, .42, '#f1efe9', '#1f7d3c', 0, 3.44, -6.23, 0, .25);
    for (const s of [0, Math.PI]) { const o = s ? -1 : 1; tabla(g, 'KÚT', 1.7, 1.0, '#c92a20', '#ffffff', 10.2, 6.15, 7.5 + o * .18, s, .5); for (const [i, q] of [['95-ös  619'], ['Dízel  638'], ['Keverék 655']].entries()) tabla(g, q[0], 1.7, .66, '#15181c', ['#8fe3a0', '#f2f0ea', '#f2c230'][i], 10.2, 4.68 - i * .88, 7.5 + o * .165, s, 1); }
    { const bs = (lx, lz, w, d, c, f, o) => slab(k.x + lx * Math.cos(k.rot) + lz * Math.sin(k.rot), k.z - lx * Math.sin(k.rot) + lz * Math.cos(k.rot), w, d, k.rot, c, 4, f, o); for (let i = 0; i < 5; i++) bs(4.6 + i * 2.6, -9, .12, 4.6, 0xe8e8e2, 12, .13); }
    const kw = (lx, lz) => [k.x + lx * Math.cos(k.rot) + lz * Math.sin(k.rot), k.z - lx * Math.sin(k.rot) + lz * Math.cos(k.rot)]; rr(kw, 0, -9, 6, 5); for (const x of [-1.8, 1.8]) rr(kw, x, 0, 1.3, 4.4); for (const x of [-4, 4]) for (const z of [-4, 4]) rr(kw, x, z, .6, .6); rr(kw, 10.2, 7.5, 2.2, .9); }
  // ---- HGWS iroda jelzése (az első fuvar célja) ----
  { const o = D.hgwsIroda, g = new THREE.Group(); place(g, o.px, o.pz); tabla(g, 'HGWS IRODA', 3.2, .8, '#f2c230', '#15181c', 0, 3.2, 0, Math.atan2(o.x - o.px, o.z - o.pz) + Math.PI, .3); tube(g, [0, 0, 0], [0, 2.8, 0], .06, steel); }
  // ---- fuvarcél jelölő: fénylő gyűrű és lebegő nyíl ----
  const mk = new THREE.Group(); mk.visible = false; root.add(mk);
  const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 2.8), transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide }), ring = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 1.6, 40, 1, true), ringM); ring.position.y = .8; mk.add(ring);
  const arr = new THREE.Mesh(new THREE.ConeGeometry(.9, 1.8, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.0, .3) })); arr.position.y = 6; mk.add(arr);
  // burkolt felület (telephely, bekötőút, benzinkút): a fizika aszfaltnak veszi, 10 cm-rel a talaj fölött
  function isPaved(x, z) { for (const [cx, cz, hw, hd, c, s2] of paved) { const dx = x - cx, dz = z - cz, lx = dx * c - dz * s2, lz = dx * s2 + dz * c; if (Math.abs(lx) <= hw && Math.abs(lz) <= hd) return true; } return false; }
  return { root, rings, isPaved, setMarker(x, z, r = 6) { if (x === null) { mk.visible = false; return; } mk.visible = true; mk.position.set(x, ground(x, z), z); ring.scale.set(r / 6, 1, r / 6); },
    update(t) { if (mk.visible) { arr.position.y = 6 + Math.sin(t * 3) * .5; arr.rotation.y = t * 2; ringM.opacity = .4 + Math.sin(t * 4) * .15; } },
    fixGround(bd) { for (const o of fix) { if (o.userData.upd) { o.userData.upd(); continue; } const [x, z, off] = o.userData.fy; if (x > bd[0] - 200 && x < bd[2] + 200 && z > bd[1] - 200 && z < bd[3] + 200) o.position.y = ground(x, z) + off; } if (mk.visible) mk.position.y = ground(mk.position.x, mk.position.z); },
    // a telephely helyi pontjai országos koordinátában
    toW, rot,
    pontok: { toltes: toW(6, 6), kut: toW(-6, 6), garazs: toW(14, -4), bemutato: toW(14, 3), start: toW(0, 18), tartaly: toW(-2, -6) } };
}
