/* Utcakép: fasorok, bokrok, parkoló autók, buszmegállók, padok, kukák, postaládák és közlekedési táblák a belterületi utak mentén a jármű körül (példányosítva).
   A fák 110 m-ig valódi modellek, azon túl két lapból álló képek. A helyek az útszakaszokból számolódnak, ezért mindig ugyanott vannak;
   a parkoló autóknak, a fatörzseknek és a buszmegállóknak ütközésük is van. */
import * as THREE from 'three';
const SZIN = [0xb9bdc3, 0x202327, 0xeeeeea, 0x8a1c1c, 0x1c3d78, 0x2d6638, 0xb99a3a, 0x666a71, 0x76472a, 0x3f7f9c, 0xd9d3c0, 0x4c5a66];
const RT = 300, RK = 110, RC = 200, MAX = { fa: 150, tav: 420, kocsi: 14, kuka: 120, pad: 60, tabla: 80, megallo: 12, postalada: 20 };   /* csak a közvetlen környék */
export function createStreetScene(scene, osm, ground, T3, belter = () => false) {   /* belter(x, z): beépített, szabad terület-e (kerti fákhoz) */
  const root = new THREE.Group(); scene.add(root); let last = null, t = 0, gyuruk = [], kesz = 0, ell = 0;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), N = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  const hash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
  const im = (g, m, n, arny = true) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.castShadow = arny; o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; };
  const G = T3.geo, fak = T3.faMat ? ['fa_hars', 'fa_juhar', 'fa_nyir'].filter(n => G[n]).map(n => im(G[n], T3.faMat, MAX.fa)) : [], tav = T3.tavMat ? [0, 1, 2].map(i => im(T3.tavGeo[i], T3.tavMat, MAX.tav, false)) : [], bokor = G.bokor && T3.faMat ? im(G.bokor, T3.faMat, MAX.fa) : null;
  const kocsik = T3.kocsik.map(k => { const o = im(k.geo, k.mat, MAX.kocsi); o.setColorAt(0, C.set(0xffffff)); return { o, d: k.d }; }), B = {}; for (const [n, m] of [['kuka', 'kuka'], ['pad', 'pad'], ['tabla_zebra', 'tabla'], ['tabla_elsobbseg', 'tabla'], ['buszmegallo', 'megallo'], ['postalada', 'postalada']]) if (G[n]) B[n] = im(G[n], T3.mat, MAX[m]);
  const mind = [...fak, ...tav, ...(bokor ? [bokor] : []), ...kocsik.map(k => k.o), ...Object.values(B)];
  const benne = (rings, x, z) => { for (const r of rings) { const p0 = r[0]; if (Math.abs(p0[0] - x) > 70 || Math.abs(p0[1] - z) > 70) continue; let in_ = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) in_ = !in_; } if (in_) return true; } return false; };
  const tesz = (o, x, z, yaw, s = 1, sy = s, dy = 0) => { if (!o || o.count >= o.instanceMatrix.count) return false; Q.setFromAxisAngle(Y, yaw); P.set(x, ground(x, z) + dy, z); M4.compose(P, Q, S.set(s, sy, s)); o.setMatrixAt(o.count++, M4); return true; };
  const doboz = (x, z, yaw, w, l) => { const c = Math.cos(yaw), s = Math.sin(yaw), q = (a, b) => [x + a * c + b * s, z - a * s + b * c]; gyuruk.push([q(-w, -l), q(w, -l), q(w, l), q(-w, l)]); };
  function rebuild(p) { const segs = osm.segsNear(p.x, p.z, RT), rings = osm.buildingsNear(p.x, p.z, RT), seen = new Set(), szabad = (x, z, r) => { const u = osm.roadAt(x, z, 14); return !(u && u.d < u.w / 2 + r) && !benne(rings, x, z) && !osm.foglalt(x, z, r); }; gyuruk = []; for (const o of mind) o.count = 0;
    const uj = (k, x, z, r) => { const q = k + Math.round(x / r) + ':' + Math.round(z / r); if (seen.has(q)) return false; seen.add(q); return true; }, messze = (x, z, r) => Math.hypot(x - p.x, z - p.z) > r;
    // csomópontok: hány út fut össze, és mekkora a legnagyobb (táblákhoz)
    const cs = new Map(), kk = (x, z) => Math.round(x * 2) + ':' + Math.round(z * 2); for (let i = 0; i < segs.length; i += 8) { const f = segs[i + 6]; if (!(f & 32) || (f & 8)) continue; for (const o of [0, 2]) { const k = kk(segs[i + o], segs[i + o + 1]), e = cs.get(k) || [0, 0]; if (segs[i + 5]) e[0]++; e[1] = Math.max(e[1], segs[i + 5]); cs.set(k, e); } }
    for (let i = 0; i < segs.length; i += 8) { const f = segs[i + 6], cl = segs[i + 5]; if (!(f & 32) || (f & 8) || segs[i + 7] > -1e8) continue;
      const ax = segs[i], az = segs[i + 1], bx = segs[i + 2], bz = segs[i + 3], L = Math.hypot(bx - ax, bz - az); if (L < 14) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, w = segs[i + 4], hx = Math.round(ax + bx), hz = Math.round(az + bz), yawUt = Math.atan2(-ux, -uz);
      // zebra- és elsőbbségadás-tábla a kereszteződés előtt, az érkező sáv jobb oldalán
      if (cl >= 1 && cl <= 3) for (const [px, pz, sx, sz] of [[ax, az, ux, uz], [bx, bz, -ux, -uz]]) { const e = cs.get(kk(px, pz)); if (!e || e[0] < 3 || messze(px, pz, RC)) continue; const x = px + sx * 8.4 + sz * (w / 2 + .9), z = pz + sz * 8.4 - sx * (w / 2 + .9), y = Math.atan2(sx, sz); if (!uj('t', x, z, 3) || !szabad(x, z, .3)) continue; tesz(e[1] > cl ? B.tabla_elsobbseg : B.tabla_zebra, x, z, y); }
      if (cl > 3 || L < 22) continue;
      // fasor: utcánként egy fafajta, mindkét oldalon, kihagyásokkal
      const faj = (hash(hx, hz, 21) * 2.99) | 0; if (fak.length) for (const side of [-1, 1]) for (let s = 9 + hash(hx, hz, side) * 8; s < L - 6; s += 17) { if (hash(hx + s, hz, side) < .34) continue; const off = w / 2 + 4.0 + hash(hz, s, 2) * 1.2, x = ax + ux * s - uz * off * side, z = az + uz * s + ux * off * side; if (messze(x, z, RT) || !uj('f', x, z, 7) || !szabad(x, z, 1.6)) continue;
        const m = .62 + hash(x, z, 5) * .42, a = hash(x, z, 1) * 6.283, sy = m * (.9 + hash(z, x, 3) * .25), i2 = hash(x, z, 6) < .85 ? faj : (faj + 1) % 3; if (!messze(x, z, RK) && fak[i2] && tesz(fak[i2], x, z, a, m, sy)) { /* közeli modell */ } else tesz(tav[i2], x, z, a, m, sy, -.1); gyuruk.push([[x - .25, z - .25], [x + .25, z - .25], [x + .25, z + .25], [x - .25, z + .25]]);
        if (bokor && hash(z, x, 8) < .3 && !messze(x, z, RC)) { const bx2 = x + ux * 3.4 - uz * side * .6, bz2 = z + uz * 3.4 + ux * side * .6; if (szabad(bx2, bz2, 1.4)) tesz(bokor, bx2, bz2, a, .55 + hash(z, x, 4) * .4); } }
      // parkoló autók az út egyik oldalán, menetirányban
      if (kocsik.length && cl <= 1) { const side = hash(hx, hz, 9) < .5 ? 1 : -1; for (let s = 11 + hash(hz, hx, 4) * 6; s < L - 11; s += 7.5) { if (hash(hx - s, hz + s, 6) > .3) continue; const K = kocsik[(hash(s, hx, 8) * kocsik.length) | 0]; if (K.o.count >= MAX.kocsi) continue;
          const off = w / 2 + K.d.w / 2 + .15, x = ax + ux * s - uz * off * side, z = az + uz * s + ux * off * side; if (messze(x, z, RC) || !uj('k', x, z, 5) || !szabad(x, z, .6)) continue;
          const yaw = yawUt + (side > 0 ? 0 : Math.PI); Q.setFromAxisAngle(Y, yaw); N.set(ground(x - 1.5, z) - ground(x + 1.5, z), 3, ground(x, z - 1.5) - ground(x, z + 1.5)).normalize(); Q.premultiply(Q2.setFromUnitVectors(Y, N));   // lejtőn a talajra simul
          S.set(1, 1, 1); P.set(x, ground(x, z) + .12, z); M4.compose(P, Q, S); K.o.setMatrixAt(K.o.count, M4); K.o.setColorAt(K.o.count++, C.set(SZIN[(hash(x, z, 11) * SZIN.length) | 0])); doboz(x, z, yaw, K.d.w / 2, K.d.l / 2); } }
      // kukák a mellékutcákban, padok és postaládák a gyűjtőutak járdáján
      const targy = (nev, s, side, off, forg, r) => { const x = ax + ux * s - uz * off * side, z = az + uz * s + ux * off * side; if (messze(x, z, 150) || !uj(nev, x, z, r) || !szabad(x, z, .5)) return null; tesz(B[nev], x, z, yawUt + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + forg); return [x, z]; };   // a tárgy eleje (+z) az út felé néz
      if (cl <= 1) for (const side of [-1, 1]) for (let s = 13; s < L - 8; s += 19) if (hash(hx + s, hz - s, side * 3) < .4) targy('kuka', s + hash(s, hz, 2) * 5, side, w / 2 + 2.35, (hash(s, hx, 3) - .5) * .5, 4);
      if (cl >= 1 && L > 30) for (const side of [-1, 1]) { if (hash(hx, hz, 31 + side) < .4) targy('pad', L * .4, side, w / 2 + 2.5, 0, 12); if (hash(hz, hx, 41 + side) < .10) targy('postalada', L * .62, side, w / 2 + 2.3, 0, 40); }
      if (cl >= 2 && L > 45) for (const side of [-1, 1]) if (hash(hx, hz, 51 + side) < .22) { const r = targy('buszmegallo', L * .55, side, w / 2 + 3.2, 0, 160); if (r) doboz(r[0], r[1], yawUt + Math.PI / 2, 2, .8); } }
    // kerti és parkfák a házak között: 24 m-es rács, laza elosztásban
    if (fak.length) { const R0 = 24, i0 = Math.floor((p.x - 210) / R0), j0 = Math.floor((p.z - 210) / R0), n = Math.ceil(420 / R0); for (let i = i0; i <= i0 + n; i++) for (let j = j0; j <= j0 + n; j++) { const h = hash(i, j, 71); if (h > .46) continue; const x = (i + .15 + hash(i, j, 72) * .7) * R0, z = (j + .15 + hash(j, i, 73) * .7) * R0; if (messze(x, z, 210) || !belter(x, z) || !uj('f', x, z, 6) || !szabad(x, z, 3.2)) continue;
      const m = .45 + hash(x, z, 5) * .5, a = h * 40, i2 = (hash(x, z, 74) * 2.99) | 0; if (hash(z, x, 75) < .3 && bokor && !messze(x, z, 120)) { tesz(bokor, x, z, a, .7 + m * .5); continue; } if (!messze(x, z, RK) && tesz(fak[i2], x, z, a, m)) { /* közeli */ } else tesz(tav[i2], x, z, a, m, m, -.1); gyuruk.push([[x - .22, z - .22], [x + .22, z - .22], [x + .22, z + .22], [x - .22, z + .22]]); } }
    for (const o of mind) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } last = { x: p.x, z: p.z }; }
  return {
    update(p, dt) { t -= dt; ell -= dt; if (ell <= 0) { ell = 2; const s = osm.stats(), k = s.roads * 1000 + s.bld; if (k !== kesz) { kesz = k; last = null; } }   /* közben betöltött utca vagy házsor: újraszámol */
      if (t <= 0 && (!last || Math.hypot(p.x - last.x, p.z - last.z) > 45)) { t = 1.2; rebuild(p); } },
    /* ütközőkörvonalak (autók, fatörzsek, megállók) a pont közelében – ugyanaz a forma, mint az épületeké */
    rings(x, z, r = 90) { return gyuruk.filter(g => Math.abs(g[0][0] - x) < r && Math.abs(g[0][1] - z) < r); },
    clear() { last = null; gyuruk = []; for (const o of mind) o.count = 0; } };
}
