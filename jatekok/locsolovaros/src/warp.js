// Locsoló Város – a város „meghajlítása”.
// A játék logikája (utak, ütközés, MI, küldetések) egy egyenes rácson számol; a kirajzolás előtt egy szögtartó (konform)
// leképezés görbíti meg a világot: f(u) = (e^{c·g(u)} − 1)/c, g(u) = u + a2·u² + a3·u³, u = (x + i·z)/1000.
// Ettől az utcák ívesek, a tömbök mérete változó, a kereszteződések mégis derékszögűek maradnak, és a merev tárgyak
// (autók, emberek) nem torzulnak. A leképezést a kamerához igazítjuk (ott pontosan az azonosság), így a közeli világ,
// a célzás és az ütközés változatlan; csak a távolabbi utcák kanyarodnak el.
import * as THREE from 'three';

export const WARP = { on: !/[?&]egyenes\b/.test(location.search), C: [.035, .27], A2: [.022, .034], A3: [-.012, .021] };
const { C, A2, A3 } = WARP, mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const cinv = a => { const d = a[0] * a[0] + a[1] * a[1]; return [a[0] / d, -a[1] / d]; }, cexp = w => { const e = Math.exp(w[0]); return [e * Math.cos(w[1]), e * Math.sin(w[1])]; };
const CI = cinv(C);
const g = u => add(u, add(mul(A2, mul(u, u)), mul(A3, mul(u, mul(u, u))))), gd = u => add([1, 0], add(mul([2 * A2[0], 2 * A2[1]], u), mul([3 * A3[0], 3 * A3[1]], mul(u, u))));

// a rács (x, z) pontjának helye a térképen (méterben) – a nagy térkép és a minitérkép ezt rajzolja
export function mapXZ(x, z) { if (!WARP.on) return [x, z]; const e = cexp(mul(C, g([x / 1000, z / 1000]))), f = mul([e[0] - 1, e[1]], CI); return [f[0] * 1000, f[1] * 1000]; }
// a térkép pontjához tartozó rácspont (Newton-iteráció) – a nagy térképre kattintáshoz
export function unmapXZ(X, Z) { if (!WARP.on) return [X, Z]; let x = X, z = Z; for (let i = 0; i < 14; i++) { const [fx, fz] = mapXZ(x, z), d = deriv(x, z), ex = X - fx, ez = Z - fz, q = d[0] * d[0] + d[1] * d[1]; x += (ex * d[0] + ez * d[1]) / q; z += (ez * d[0] - ex * d[1]) / q; if (Math.abs(ex) + Math.abs(ez) < .01) break; } return [x, z]; }
// f′(u): a helyi nagyítás és elforgatás (komplex szám)
export function deriv(x, z) { if (!WARP.on) return [1, 0]; const u = [x / 1000, z / 1000]; return mul(cexp(mul(C, g(u))), gd(u)); }
export const mapAngle = (x, z) => { const d = deriv(x, z); return Math.atan2(d[1], d[0]); };
export const mapScale = (x, z) => { const d = deriv(x, z); return Math.hypot(d[0], d[1]); };

// kamerához igazított leképezés (ugyanaz, mint az árnyalóban): a rács pontja → ahol a képen látszik
const U = { value: new THREE.Vector4(0, 0, 1, 0) }; let cam = [0, 0], gci = [1, 0];
export function setCamera(x, z) { cam = [x, z]; gci = WARP.on ? cinv(gd([x / 1000, z / 1000])) : [1, 0]; U.value.set(x, z, gci[0], gci[1]); }
export function toView(x, y, z, out) {
  if (!WARP.on) return out.set(x, y, z);
  const uc = [cam[0] / 1000, cam[1] / 1000], up = [x / 1000, z / 1000], d = [up[0] - uc[0], up[1] - uc[1]];
  const dg = mul(d, add([1, 0], add(mul(A2, add(up, uc)), mul(A3, add(mul(up, up), add(mul(up, uc), mul(uc, uc))))))), w = mul(C, dg), e = cexp(w);
  const r = mul(mul([e[0] - 1, e[1]], CI), gci), q = mul(mul(e, gd(up)), gci);
  return out.set(cam[0] + r[0] * 1000, y * Math.hypot(q[0], q[1]), cam[1] + r[1] * 1000);
}

const GLSL = `
uniform vec4 lvU;
vec2 lvMul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 lvMap(vec2 p, out vec2 q){
  const vec2 LC = vec2(${C[0]}, ${C[1]}), LCI = vec2(${CI[0]}, ${CI[1]}), A2 = vec2(${A2[0]}, ${A2[1]}), A3 = vec2(${A3[0]}, ${A3[1]});
  vec2 uc = lvU.xy * .001, d = (p - lvU.xy) * .001, up = uc + d, uu = lvMul(up, up);
  vec2 dg = lvMul(d, vec2(1., 0.) + lvMul(A2, up + uc) + lvMul(A3, uu + lvMul(up, uc) + lvMul(uc, uc)));
  vec2 w = lvMul(LC, dg), e = exp(w.x) * vec2(cos(w.y), sin(w.y)), ww = lvMul(w, w);
  vec2 E = dot(w, w) < .0025 ? w + .5 * ww + lvMul(ww, w) / 6. + lvMul(ww, ww) / 24. : e - vec2(1., 0.);
  q = lvMul(lvMul(e, vec2(1., 0.) + 2. * lvMul(A2, up) + 3. * lvMul(A3, uu)), lvU.zw);
  return 1000. * lvMul(lvMul(E, LCI), lvU.zw);
}
// P: világkoordináta, O: a tárgy origója. Az origóban álló (összevont, álló) hálók csúcsonként hajlanak, minden más merev test marad.
vec3 lvWarp(vec3 P, vec3 O){
  vec2 q;
  if (O.x == 0. && O.z == 0.) { vec2 r = lvMap(P.xz, q); return vec3(lvU.x + r.x, P.y * length(q), lvU.y + r.y); }
  vec2 r = lvMap(O.xz, q), l = lvMul(q, P.xz - O.xz);
  return vec3(lvU.x + r.x + l.x, P.y * length(q), lvU.y + r.y + l.y);
}
`;
const ORIGO = `
#ifdef USE_INSTANCING
	vec3 lvO = (modelMatrix * instanceMatrix)[3].xyz;
#else
	vec3 lvO = modelMatrix[3].xyz;
#endif
`;
export const warpUniforms = sh => { sh.uniforms.lvU = U; };

export function initWarp() {
  const SC = THREE.ShaderChunk;
  if (!WARP.on) { SC.common = SC.common + '\nvec3 lvWarp(vec3 P, vec3 O){ return P; }\n'; return; }
  SC.lv_warp = GLSL; SC.common = SC.common + GLSL;
  SC.project_vertex = SC.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', 'mvPosition = modelMatrix * mvPosition;' + ORIGO + '\tmvPosition.xyz = lvWarp( mvPosition.xyz, lvO );\n\tmvPosition = viewMatrix * mvPosition;');
  SC.worldpos_vertex = SC.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;\n#endif', 'worldPosition = modelMatrix * worldPosition;\n\t#ifdef USE_INSTANCING\n\t\tworldPosition.xyz = lvWarp( worldPosition.xyz, (modelMatrix * instanceMatrix)[3].xyz );\n\t#else\n\t\tworldPosition.xyz = lvWarp( worldPosition.xyz, modelMatrix[3].xyz );\n\t#endif\n#endif');
  if (!SC.project_vertex.includes('lvWarp') || !SC.worldpos_vertex.includes('lvWarp')) console.warn('a városhajlítás nem illeszthető ehhez a three.js-hez');
  THREE.Material.prototype.onBeforeCompile = warpUniforms;
  // a láthatósági vágás a rács szerinti helyet nézi; a távolsággal nő az eltérés, ezért távolabb nagyobb gömbbel vágunk
  const eredeti = THREE.Frustum.prototype.intersectsSphere, tmp = new THREE.Sphere();
  THREE.Frustum.prototype.intersectsSphere = function (s) { const dx = s.center.x - cam[0], dz = s.center.z - cam[1]; tmp.center.copy(s.center); tmp.radius = s.radius + Math.min(400, (dx * dx + dz * dz) * .00045); return eredeti.call(this, tmp); };
}
