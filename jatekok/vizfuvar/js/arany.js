/* Az Arany Locsolófejek: hét elrejtett aranyfej Miskolc és környéke nevezetes pontjain. Messziről fényoszlop jelzi őket, felvenni áthajtással lehet.
   Ha mind a hét megvan, feloldódik az Arany Kamasz. */
import * as THREE from 'three';
import { ARANY_HELYEK } from './config.js?v=202612120939';
const KX = 111320 * Math.cos(47.2 * Math.PI / 180), KY = 111190, P = (lon, lat) => [(lon - 16) * KX, (48.65 - lat) * KY];
export function createGold(scene, ground, osm) { const root = new THREE.Group(); scene.add(root);
  const arany = new THREE.MeshStandardMaterial({ color: 0xffc93c, metalness: 1, roughness: .18, emissive: 0x6a4a00, emissiveIntensity: .6 }), oszlopM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, .4), transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const fejek = ARANY_HELYEK.map(([nev, lon, lat], i) => { let [x, z] = P(lon, lat); const seg = osm?.segsNear?.(x, z, 150); if (seg && seg.length) { let bd = 1e9, bx = x, bz = z; for (let k = 0; k < seg.length; k += 8) { const ax = seg[k], az = seg[k + 1], dx = seg[k + 2] - ax, dz = seg[k + 3] - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; bx = px; bz = pz; } } x = bx; z = bz; }
    const g = new THREE.Group(); root.add(g); const fej = new THREE.Group(); fej.position.y = 1.4; g.add(fej);
    fej.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.22, 0], [.22, .3], [.14, .38], [.14, .62], [.3, .7], [.3, .78], [0, .82]].map(([r, y]) => new THREE.Vector2(r, y)), 20), arany));
    for (let k = 0; k < 6; k++) { const n = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .28, 8), arany); n.position.set(Math.cos(k / 6 * 6.28) * .26, .8, Math.sin(k / 6 * 6.28) * .26); n.rotation.z = Math.cos(k / 6 * 6.28) * -.9; n.rotation.x = Math.sin(k / 6 * 6.28) * .9; fej.add(n); }
    const osz = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 90, 16, 1, true), oszlopM); osz.position.y = 45; g.add(osz);
    const fen = new THREE.PointLight(0xffc060, 3, 18); fen.position.y = 2.5; g.add(fen);
    return { i, nev, x, z, g, fej, osz }; });
  const fix = () => { for (const f of fejek) f.g.position.set(f.x, ground(f.x, f.z) + .05, f.z); }; fix();
  return { fejek, fix, update(t, save, pos, onFound) { for (const f of fejek) { const megvan = save.arany?.includes(f.i); f.g.visible = !megvan; if (megvan) continue; f.fej.rotation.y = t * 1.6; f.fej.position.y = 1.4 + Math.sin(t * 2 + f.i) * .15; f.osz.material.opacity = .2 + Math.sin(t * 2.5) * .06;
      if (pos && Math.hypot(pos.x - f.x, pos.z - f.z) < 5.5) onFound(f); } } }; }
