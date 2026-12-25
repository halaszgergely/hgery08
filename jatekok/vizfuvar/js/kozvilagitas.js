/* Közvilágítás: lámpaoszlopok a belterületi utak mentén a jármű körül (instanced), éjjel világító lámpafejek,
   fényfoltok az úton, és a legközelebbi néhány lámpa valódi pontfénnyel. */
import * as THREE from 'three';

const MAX = 1400, NL = 4;
export function createStreetLights(scene, osm, ground, SU, T3) {
  const root = new THREE.Group(); scene.add(root);
  // helyi keret: talpponttól +X az út felé; főúton acél kandeláber, mellékutcában betonoszlop légvezetékkel
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const poolM = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, .7, .38), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const pool = new THREE.PlaneGeometry(18, 18).rotateX(-Math.PI / 2).translate(1.85, 0, 0);
  const mk = (g, m, sh) => { const o = new THREE.InstancedMesh(g, m, MAX); o.count = 0; o.castShadow = sh; o.frustumCulled = false; root.add(o); return o; };
  const g1 = T3.geo.lampaoszlop || new THREE.CylinderGeometry(.07, .11, 8, 8).translate(0, 4, 0), iFo = mk(g1, T3.mat, true), iMel = mk(T3.geo.villanyoszlop || g1, T3.mat, true), iPool = mk(pool, poolM, false);
  const drotM = new THREE.LineBasicMaterial({ color: 0x24282c, transparent: true, opacity: .55, depthWrite: false }), drot = new THREE.LineSegments(new THREE.BufferGeometry(), drotM); drot.frustumCulled = false; root.add(drot);
  iPool.renderOrder = 2;
  const lights = []; for (let i = 0; i < NL; i++) { const l = new THREE.PointLight(0xffb565, 0, 28, 1.6); scene.add(l); lights.push(l); }
  let pts = [], last = null, t = 0, kesz = 0, ell = 0;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S1 = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  function rebuild(p) { const segs = osm.segsNear(p.x, p.z, 520), seen = new Set(); pts = [];
    for (let i = 0; i < segs.length && pts.length < MAX; i += 8) { const f = segs[i + 6]; if (!(f & 32) || (f & 8) || segs[i + 7] > -1e8 || segs[i + 5] >= 5) continue;
      const ax = segs[i], az = segs[i + 1], bx = segs[i + 2], bz = segs[i + 3], L = Math.hypot(bx - ax, bz - az); if (L < 6) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, w = segs[i + 4];
      const side = hash(Math.round(ax + bx), Math.round(az + bz)) < .5 ? 1 : -1, off = w / 2 + 2.3, mel = segs[i + 5] <= 1 ? 1 : 0; let elozo = -1;
      for (let s = Math.min(L / 2, 12); s < L; s += 34) { const cx = ax + ux * s, cz = az + uz * s, x = cx - uz * off * side, z = cz + ux * off * side, k = Math.round(x / 22) + ':' + Math.round(z / 22);
        if (seen.has(k) || osm.foglalt(x, z, .3)) { elozo = -1; continue; } seen.add(k); pts.push([x, z, mel, cx, cz, mel ? elozo : -1]); elozo = pts.length - 1; } }
    let n = 0, nf = 0, nm = 0; const dv = []; for (const [x, z, mel, cx, cz, el] of pts) { const yaw = Math.atan2(-(cz - z), cx - x); Q.setFromAxisAngle(Y, yaw); P.set(x, ground(x, z) - .05, z); M4.compose(P, Q, S1);
      if (mel) iMel.setMatrixAt(nm++, M4); else iFo.setMatrixAt(nf++, M4);
      if (el >= 0) { const q = pts[el], dx = x - q[0], dz = z - q[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, h0 = ground(q[0], q[1]) + 8.53, h1 = P.y + 8.58; for (const o of [-.78, -.4, .4, .78]) for (let s = 0; s < 5; s++) for (const t of [s / 5, (s + 1) / 5]) dv.push(q[0] + dx * t + nx * o, h0 + (h1 - h0) * t - 2.6 * t * (1 - t), q[1] + dz * t + nz * o); }
      P.y = ground(cx, cz) + .32; M4.compose(P, Q, S1); iPool.setMatrixAt(n, M4); n++; }
    for (const [o, c] of [[iFo, nf], [iMel, nm], [iPool, n]]) { o.count = c; o.instanceMatrix.needsUpdate = true; } drot.geometry.dispose(); drot.geometry = new THREE.BufferGeometry(); drot.geometry.setAttribute('position', new THREE.Float32BufferAttribute(dv, 3)); last = { x: p.x, z: p.z }; }
  const extra = [];   // telephely, benzinkút: [x, z, magasság, fényfolt sugara]
  return {
    hozzaad(x, z, h, r) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2, 6, 6).rotateX(-Math.PI / 2), poolM), g = m.geometry.attributes.position; m.position.set(x, 0, z); const igazit = () => { for (let i = 0; i < g.count; i++) g.setY(i, ground(x + g.getX(i), z + g.getZ(i)) + .22); g.needsUpdate = true; m.geometry.computeBoundingSphere(); }; igazit(); m.renderOrder = 2; root.add(m); extra.push({ x, z, h, m, igazit }); },
    igazit() { for (const e of extra) e.igazit(); },
    update(p, dt) { t -= dt; ell -= dt; if (ell <= 0) { ell = 2; const k = osm.stats().roads; if (k !== kesz) { kesz = k; last = null; } } if (t <= 0 && (!last || Math.hypot(p.x - last.x, p.z - last.z) > 60 || pts.length === 0)) { t = 1.2; rebuild(p); }
      const nt = SU.uNight.value; poolM.opacity = nt * .34; iPool.visible = nt > .03; for (const e of extra) e.m.visible = nt > .03;
      // a legközelebbi lámpák pontfénnyel (a lámpafej alatt)
      const near = nt > .03 ? pts.concat(extra.map(e => [e.x, e.z, 0, e.x + 1, e.z, -1, e.h])).map(q => [Math.hypot(q[0] - p.x, q[1] - p.z), q]).sort((a, b) => a[0] - b[0]).slice(0, NL) : [];
      for (let i = 0; i < NL; i++) { const l = lights[i], q = near[i]?.[1]; if (!q || near[i][0] > 90) { l.intensity = 0; continue; } const yaw = Math.atan2(-(q[4] - q[1]), q[3] - q[0]), kar = q[6] ? 0 : 1.7, hx = q[0] + Math.cos(yaw) * kar, hz = q[1] - Math.sin(yaw) * kar;
        l.position.set(hx, ground(hx, hz) + (q[6] || 7.4), hz); l.intensity = nt * 45; } },
    clear() { pts = []; last = null; for (const o of [iFo, iMel, iPool]) o.count = 0; drot.geometry.dispose(); drot.geometry = new THREE.BufferGeometry(); for (const l of lights) l.intensity = 0; } };
}
