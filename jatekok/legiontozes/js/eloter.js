/* Élet a repülőtereken: az előtéren és a füves pályák szélén parkoló gépek (a játék saját gépmodelljei), mellettük földi járművek
   (a Locsoló Város autói: tartálykocsi, tűzoltó, furgon). Csak a közeli repülőtéren látszanak. Ha a modellek nem töltődnek be, a repülőtér üres marad, mint eddig. */
import * as THREE from 'three';
import { REPTEREK } from './config.js?v=202612111617';
import { buildModel } from './modellek.js?v=202612111617';
import { loadCars, makeCar } from '../../locsolovaros/src/models.js?v=202612111617';

const LAT = 9000;   // ennél közelebb látszanak (m)
const KIOSZTAS = { nagy: [['jumbo', 150, -70, 1], ['jumbo', 150, 30, 1], ['ancsa', 60, -60, 0], ['permetezo', 60, -30, 0], ['vadasz', 60, 10, 0], ['kopter', 60, 55, 0]], kozep: [['ancsa', 90, -50, 1], ['permetezo', 90, -15, 1], ['permetezo', 60, 20, 0], ['kopter', 150, 40, 0], ['vadasz', 150, -40, 1]], kis: [['permetezo', 0, 0, 0], ['ancsa', 0, 34, 0]] };
const AUTOK = ['teherauto', 'tuzolto', 'furgon', 'platos'];
export function createApronLife() {
  const csoportok = []; let autoKesz = false, t = 0;
  const epit = r => { const g = new THREE.Group(), e = r.elev, beton = r.tip === 'beton', lista = KIOSZTAS[beton ? (r.meret === 'nagy' ? 'nagy' : 'kozep') : 'kis'], x0 = beton ? r.wid / 2 + 60 : r.wid / 2 + 28, z0 = beton ? -r.len * .12 : r.len * .22;
    lista.forEach(([id, dx, dz, tukor], i) => { if (r.fo && i === 0) return; const o = buildModel(id), bb = new THREE.Box3().setFromObject(o.g); o.g.position.set(x0 + dx, e + (beton ? .3 : .12) - bb.min.y, z0 + dz); o.g.rotation.y = Math.PI / 2 + (tukor ? .0 : .25) + (beton ? 0 : -.5);
      o.g.traverse(m => { if (m.isMesh) { m.castShadow = true; if (m.userData.disc) m.visible = false; } }); if (o.strobe) for (const l of o.strobe) l.visible = false; g.add(o.g); });
    if (beton && autoKesz) [[AUTOK[0], 40, 62, .3, 0xf2c230], [AUTOK[1], 120, 78, 1.57, 0xc81e1e], [AUTOK[2], 205, 66, -1.2, 0xf4f4f0], [AUTOK[3], 35, -78, 2.6, 0x2f8f3f]].forEach(([n, dx, dz, ry, szin]) => { const c = makeCar(n, new THREE.MeshStandardMaterial({ color: szin, roughness: .4, metalness: .3 })); if (!c) return; c.g.position.set(x0 + dx, e + .3, z0 + dz); c.g.rotation.y = ry; g.add(c.g); });
    g.visible = false; r.group.add(g); return g; };
  loadCars(AUTOK).then(ok => { autoKesz = ok; for (const c of csoportok) if (c.g && c.r.tip === 'beton') { c.r.group.remove(c.g); c.g = null; } });   // az autók megérkeztével a már felépített előterek újraépülnek
  return { update(p, dt) { t -= dt; if (t > 0) return; t = .7; if (!csoportok.length) for (const r of REPTEREK) if ((r.tip === 'beton' || r.tip === 'fu') && r.group) csoportok.push({ r, g: null });   // a világ felépülése után
    for (const c of csoportok) { const kozel = Math.hypot(p.x - c.r.x, p.z - c.r.z) < LAT; if (kozel && !c.g) c.g = epit(c.r); if (c.g) c.g.visible = kozel; } } };
}
