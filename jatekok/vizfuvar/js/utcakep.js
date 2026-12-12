/* Utcakép: fasorok és parkoló autók a belterületi utcák mentén a jármű körül (példányosítva).
   A modellek a Locsoló Város készletéből jönnek (Quaternius-fa, Rgsdev / Quaternius autók); ha nem töltődnek be, az utca üres marad, mint eddig.
   A helyek az útszakaszokból számolódnak, ezért mindig ugyanott vannak; a parkoló autóknak és a fatörzseknek ütközésük is van. */
import * as THREE from 'three';
import { loadCars, mergedCar, loadTree } from '../../locsolovaros/src/models.js?v=202612121122';

const KOCSI = ['szedan', 'kombi', 'ferdehatu', 'kisauto', 'furgon', 'terepjaro', 'szedan2', 'platos'], SZIN = [0xb9bdc3, 0x202327, 0xeeeeea, 0x8a1c1c, 0x1c3d78, 0x2d6638, 0xc59f25, 0x666a71, 0x76472a, 0x3f7f9c];
const MAXT = 420, MAXC = 60, RT = 300, RC = 260;   /* csak a közvetlen környék: a fák 300 m-ig */
export function createStreetScene(scene, osm, ground) {
  const root = new THREE.Group(); scene.add(root); let fa = null, kocsik = null, last = null, t = 0, gyuruk = [];
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), N = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  const hash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
  loadTree().then(T => { if (!T) return; const im = (g, m) => { const o = new THREE.InstancedMesh(g, m, MAXT); o.count = 0; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; };
    T.trunk.computeBoundingBox(); const tb = T.trunk.boundingBox, th = tb.max.y - tb.min.y, tr = Math.max(.05, Math.min(th * .03, Math.min(tb.max.x - tb.min.x, tb.max.z - tb.min.z) * .06)), henger = new THREE.CylinderGeometry(tr * .75, tr, th, 7, 1, true).translate((tb.max.x + tb.min.x) / 2, tb.min.y + th / 2, (tb.max.z + tb.min.z) / 2);   /* a részletes törzs (≈3000 háromszög) helyett egyszerű henger */
    fa = { torzs: im(henger, new THREE.MeshStandardMaterial({ color: 0x5b4532, roughness: .95 })), lomb: im(T.leaves, new THREE.MeshStandardMaterial({ map: T.tex, alphaTest: .42, side: THREE.DoubleSide, roughness: .9 })) }; last = null; });
  loadCars(KOCSI).then(ok => { if (!ok) return; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .3 });
    mat.onBeforeCompile = s => { s.vertexShader = 'attribute float aPaint;\n' + s.vertexShader.replace('vColor.xyz *= instanceColor.xyz;', 'vColor.xyz *= mix(vec3(1.), instanceColor.xyz, aPaint);'); }; mat.customProgramCacheKey = () => 'parkolo';
    kocsik = KOCSI.map(n => { const m = mergedCar(n); if (!m) return null; const o = new THREE.InstancedMesh(m.geometry, mat, MAXC); o.count = 0; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.setColorAt(0, C.set(0xffffff)); root.add(o); return { o, d: m.dims }; }).filter(Boolean); last = null; });
  const benne = (rings, x, z) => { for (const r of rings) { const p0 = r[0]; if (Math.abs(p0[0] - x) > 70 || Math.abs(p0[1] - z) > 70) continue; let in_ = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) in_ = !in_; } if (in_) return true; } return false; };
  function rebuild(p) { const segs = osm.segsNear(p.x, p.z, RT), rings = osm.buildingsNear(p.x, p.z, RT), seen = new Set(), szabad = (x, z, r) => { const u = osm.roadAt(x, z, 14); return !(u && u.d < u.w / 2 + r) && !benne(rings, x, z); };
    let nt = 0; const nk = kocsik ? kocsik.map(() => 0) : []; gyuruk = [];
    for (let i = 0; i < segs.length; i += 8) { const f = segs[i + 6], cl = segs[i + 5]; if (!(f & 32) || (f & 8) || cl > 2) continue;
      const ax = segs[i], az = segs[i + 1], bx = segs[i + 2], bz = segs[i + 3], L = Math.hypot(bx - ax, bz - az); if (L < 22) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, w = segs[i + 4], hx = Math.round(ax + bx), hz = Math.round(az + bz);
      // fasor: mindkét oldalon, kihagyásokkal
      if (fa) for (const side of [-1, 1]) for (let s = 9 + hash(hx, hz, side) * 8; s < L - 6 && nt < MAXT; s += 21) { if (hash(hx + s, hz, side) < .42) continue; const off = w / 2 + 4.3 + hash(hz, s, 2) * 1.4, x = ax + ux * s - uz * off * side, z = az + uz * s + ux * off * side;
        if (Math.hypot(x - p.x, z - p.z) > RT) continue; const k = Math.round(x / 7) + ':' + Math.round(z / 7); if (seen.has(k) || !szabad(x, z, 1.6)) continue; seen.add(k);
        const m = .75 + hash(x, z, 5) * .55; Q.setFromAxisAngle(Y, hash(x, z, 1) * 6.283); S.set(m, m * (.9 + hash(z, x, 3) * .25), m); P.set(x, ground(x, z) - .1, z); M4.compose(P, Q, S); fa.torzs.setMatrixAt(nt, M4); fa.lomb.setMatrixAt(nt, M4); nt++;
        gyuruk.push([[x - .3, z - .3], [x + .3, z - .3], [x + .3, z + .3], [x - .3, z + .3]]); }
      // parkoló autók: az egyik oldalon, az út mellett, menetirányban
      if (kocsik && cl <= 1) { const side = hash(hx, hz, 9) < .5 ? 1 : -1; for (let s = 11 + hash(hz, hx, 4) * 6; s < L - 11; s += 7.5) { if (hash(hx - s, hz + s, 6) > .3) continue; const ki = (hash(s, hx, 8) * kocsik.length) | 0, K = kocsik[ki]; if (nk[ki] >= MAXC) continue;
          const off = w / 2 + K.d.w / 2 + .35, x = ax + ux * s - uz * off * side, z = az + uz * s + ux * off * side; if (Math.hypot(x - p.x, z - p.z) > RC || !szabad(x, z, .7)) continue; const k = 'k' + Math.round(x / 5) + ':' + Math.round(z / 5); if (seen.has(k)) continue; seen.add(k);
          const yaw = Math.atan2(-ux, -uz) + (side > 0 ? 0 : Math.PI); Q.setFromAxisAngle(Y, yaw); N.set(ground(x - 1.5, z) - ground(x + 1.5, z), 3, ground(x, z - 1.5) - ground(x, z + 1.5)).normalize(); Q.premultiply(Q2.setFromUnitVectors(Y, N));   // lejtőn a talajra simul
          S.set(1, 1, 1); P.set(x, ground(x, z) + .02, z); M4.compose(P, Q, S); K.o.setMatrixAt(nk[ki], M4); K.o.setColorAt(nk[ki], C.set(SZIN[(hash(x, z, 11) * SZIN.length) | 0])); nk[ki]++;
          const hl = K.d.l / 2, hw = K.d.w / 2, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = fz, rz = -fx; gyuruk.push([[x + fx * hl + rx * hw, z + fz * hl + rz * hw], [x + fx * hl - rx * hw, z + fz * hl - rz * hw], [x - fx * hl - rx * hw, z - fz * hl - rz * hw], [x - fx * hl + rx * hw, z - fz * hl + rz * hw]]); } } }
    if (fa) for (const o of [fa.torzs, fa.lomb]) { o.count = nt; o.instanceMatrix.needsUpdate = true; }
    if (kocsik) kocsik.forEach((K, i) => { K.o.count = nk[i]; K.o.instanceMatrix.needsUpdate = true; if (K.o.instanceColor) K.o.instanceColor.needsUpdate = true; });
    last = { x: p.x, z: p.z }; }
  return {
    update(p, dt) { t -= dt; if ((fa || kocsik) && t <= 0 && (!last || Math.hypot(p.x - last.x, p.z - last.z) > 70)) { t = 1.5; rebuild(p); } },
    /* ütközőkörvonalak (autók, fatörzsek) a pont közelében – ugyanaz a forma, mint az épületeké */
    rings(x, z, r = 90) { return gyuruk.filter(g => Math.abs(g[0][0] - x) < r && Math.abs(g[0][1] - z) < r); },
    clear() { last = null; gyuruk = []; if (fa) fa.torzs.count = fa.lomb.count = 0; if (kocsik) for (const K of kocsik) K.o.count = 0; } };
}
