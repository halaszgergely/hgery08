/* Pótkocsi: kinematikus vontatás (a királycsapot/vonószemet a vontató húzza, a tengely követi). Tolatáskor a valóságnak megfelelően
   instabil – a „bicskázást” a csuklószög korlátozza. A pótkocsi tömegét a vontató rakományaként a fizika már számolja. */
import * as THREE from 'three';
const T = new THREE.Vector3();
export function createTrailer(J, mdl) { return { P: J.potkocsi, mdl, x: 0, z: 0, yaw: 0, forg: 0, kesz: false }; }
/* hitch: a kapcsolási pont a vontató helyi koordinátájában; v: a vontató fizikai állapota; h(x,z): talajmagasság */
export function stepTrailer(t, v, hitch, cg, h, yawV) { T.set(hitch[0], hitch[1] - cg, hitch[2]).applyQuaternion(v.q).add(v.pos); const hx = T.x, hy = T.y, hz = T.z, L = t.P.L;
  if (!t.kesz) { t.x = hx + Math.sin(yawV) * L; t.z = hz + Math.cos(yawV) * L; t.kesz = true; }   // a tengely a vontató mögött, egyenesben
  const ox = t.x, oz = t.z; let dx = hx - t.x, dz = hz - t.z, d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  let yaw = Math.atan2(-dx, -dz), rel = Math.atan2(Math.sin(yaw - yawV), Math.cos(yaw - yawV)); const MAX = 1.45;
  if (Math.abs(rel) > MAX) { rel = Math.sign(rel) * MAX; yaw = yawV + rel; dx = -Math.sin(yaw); dz = -Math.cos(yaw); }
  t.x = hx - dx * L; t.z = hz - dz * L; t.yaw = yaw; t.rel = rel;
  const ds = Math.hypot(t.x - ox, t.z - oz) * Math.sign((t.x - ox) * dx + (t.z - oz) * dz || 1); t.forg += ds / (t.mdl.r || .5);
  // a csoport origója a királycsap alatti talajpont; a dőlés a csap és a tengely magasságából
  const ga = h(t.x, t.z), g = t.mdl.g; g.position.set(hx, hy - t.mdl.kingpinY, hz); const pitch = Math.atan2((hy - t.mdl.kingpinY) - ga, L);
  const side = h(t.x + dz * 1.0, t.z - dx * 1.0) - h(t.x - dz * 1.0, t.z + dx * 1.0); g.rotation.set(pitch, yaw, Math.atan2(side, 2) * .8, 'YXZ');
  for (const k of t.mdl.kerek) k.rotation.x = -t.forg; }
