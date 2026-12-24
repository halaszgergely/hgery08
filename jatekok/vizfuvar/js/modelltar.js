/* A térkép modelljei (modell/terkep/*.glb, a tools/terkepgep készíti): épületek, utcabútor, fák, parkoló autók.
   Az épületek és a bútorok közös anyagot használnak: csúcsonkénti felületfajta (_faj) választja ki a csempét, a fémességet és az érdességet, ezért egy épület egyetlen rajzolás. */
import * as THREE from 'three';
import { GLTFLoader } from '../../../eszkozok/lib/three-addons/loaders/GLTFLoader.js?v=202612250012';
const GL = new GLTFLoader(), U = n => new URL(n, import.meta.url).href;
export const EPULET = ['iroda', 'csarnok', 'hidroglobusz', 'szivattyuhaz', 'kut', 'ballontolto', 'raklap', 'tartalytolto', 'keverek', 'porta', 'benzinkut'], BUTOR = ['lampaoszlop', 'villanyoszlop', 'buszmegallo', 'pad', 'kuka', 'postalada', 'tabla_zebra', 'tabla_elsobbseg'],
  FAK = ['fa_hars', 'fa_juhar', 'fa_nyir', 'fa_fenyo', 'bokor'], KOCSIK = ['trabo', 'kispolszki', 'lado', 'skodo', 'szvift', 'asztra', 'tranzit', 'vartburg'];
const TAVOL = [[8.09, 9.62], [9.41, 12.21], [6.5, 10.56], [6.73, 12.94]];   // a távoli fák képének mérete (m) – a tools/terkepgep szerint
export async function toltModellek(SU, tex, renderer) { const geo = {}, kesz = {};
  const lap = async (n, kulcs) => { try { const g = await GL.loadAsync(U(`../modell/terkep/${n}.glb`)); g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (m.isMesh && !geo[kulcs || n]) { geo[kulcs || n] = m.geometry; kesz[kulcs || n] = m.material; } }); } catch (e) { console.warn('Vízfuvar: nem töltődött be:', n, e); } };
  const kep = async n => { try { const t = await new THREE.TextureLoader().loadAsync(U('../assets/terkep/' + n)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return t; } catch (_) { return null; } };
  const [lomb, tavol] = (await Promise.all([kep('lomb.webp'), kep('tavolfa.webp'), ...[...EPULET, ...BUTOR, ...FAK].map(n => lap(n)), ...KOCSIK.map(n => lap('kocsi_' + n))])).slice(0, 2);
  // ---- közös épületanyag
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, envMapIntensity: .7 });
  mat.onBeforeCompile = s => { s.uniforms.uNight = SU.uNight; if (tex) { s.uniforms.uFel = tex.fel; s.uniforms.uHom = tex.hom; }
    s.vertexShader = 'attribute float _faj; varying float vFaj; varying vec2 vTu;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFaj = _faj; vTu = uv;');
    s.fragmentShader = 'uniform float uNight; varying float vFaj; varying vec2 vTu; float fRo, fMe; vec3 fEm;\n' + (tex ? 'uniform highp sampler2DArray uFel; uniform highp sampler2DArray uHom;\n' : '') + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float k = floor(vFaj + .5); fRo = .9; fMe = 0.; fEm = vec3(0.); vec3 b = diffuseColor.rgb;
      ${tex ? `if (k < 11.5) { b *= texture(uFel, vec3(vTu, k)).rgb * 2.; if (k == 8.) { fRo = .5; fMe = .15; } }
      else if (k > 19.5) { vec4 t = texture(uHom, vec3(vTu, k - 20.)); b *= t.rgb; float g = smoothstep(.75, .95, t.a); fRo = mix(.8, .15, g); fEm = t.rgb * g * uNight * vec3(1.6, 1.25, .8); }
      else if (k == 18.) { b *= texture(uFel, vec3(vTu.yx * vec2(.25, 1.6), 5.)).rgb * 2.; fRo = .85; } else` : ''}
      if (k == 12.) fRo = .42; else if (k == 13.) { fRo = .42; fMe = .7; } else if (k == 14.) { b = vec3(.75); fRo = .14; fMe = 1.; }
      else if (k == 15.) { b = vec3(.20, .26, .30) * dot(b, vec3(.33)); fRo = .05; fMe = .85; fEm = vec3(.9, .66, .36) * uNight * (.14 + .22 * fract(sin(dot(floor(vTu * 3.), vec2(12.9, 78.2))) * 437.)); }
      else if (k == 16.) { fEm = b * (.25 + uNight * 3.2); } else if (k == 17.) fRo = .8;
      diffuseColor.rgb = b; }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fMe;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += fEm;'); };
  mat.customProgramCacheKey = () => 'terkepmodell' + (tex ? 1 : 0);
  for (const n of [...EPULET, ...BUTOR]) { const g = geo[n]; if (g && !g.attributes._faj && g.attributes._FAJ) { g.setAttribute('_faj', g.attributes._FAJ); g.deleteAttribute('_FAJ'); } }
  // ---- fák: közeli modell és távoli, két lapból álló kép
  const szel = s => { s.uniforms.uTime = SU.uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
     #ifdef USE_INSTANCING
       vec4 ip = instanceMatrix * vec4(0., 0., 0., 1.); float sw = sin(uTime * 1.3 + ip.x * .05 + ip.z * .07) * .012 * max(0., position.y - 2.); transformed.x += sw; transformed.z += sw * .6;
     #endif`); };
  const faMat = lomb && new THREE.MeshStandardMaterial({ map: lomb, vertexColors: true, alphaTest: .45, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .3, color: 0x9fab72 });
  if (faMat) { faMat.onBeforeCompile = s => { szel(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))   /* a lomb normálja gömbszerű: a lap hátoldala sem sötét */
      .replace('#include <alphatest_fragment>', '{ vec3 q = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (vMapUv.x < .5 || vMapUv.y < .5) diffuseColor.a *= smoothstep(.10, .34, abs(q.z)); diffuseColor.rgb *= 1.12; }\n#include <alphatest_fragment>'); }; faMat.customProgramCacheKey = () => 'fa-kozeli'; }
  const tavMat = tavol && new THREE.MeshLambertMaterial({ map: tavol, alphaTest: .4, side: THREE.DoubleSide, color: 0xb4bc8c });
  if (tavMat) { tavMat.onBeforeCompile = s => { szel(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; tavMat.customProgramCacheKey = () => 'fa-tavoli'; }
  const tavGeo = TAVOL.map(([w, h], i) => { const p = [], n = [], u = [], ix = []; for (let k = 0; k < 2; k++) { const c = k ? 0 : 1, s = k ? 1 : 0, o = p.length / 3, e = .006, u0 = i / 4 + e, u1 = (i + 1) / 4 - e, v0 = k * .5 + e, v1 = (k + 1) * .5 - e; for (const [a, b] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { p.push(c * a * w, b * h, s * a * w); n.push(c * a * .9, .9, s * a * .9); u.push(a < 0 ? u0 : u1, b ? v0 : v1); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; });
  // ---- parkoló autók: a színmaszk (emissiveMap) szerint példányonként más fényezés
  const kocsik = KOCSIK.filter(n => geo['kocsi_' + n]).map(n => { const m = kesz['kocsi_' + n], g = geo['kocsi_' + n]; m.emissive.set(0); const mk = m.emissiveMap; m.emissiveMap = null; m.envMapIntensity = 1.05;
    m.onBeforeCompile = s => { if (mk) { s.uniforms.uMk = { value: mk }; s.fragmentShader = 'uniform sampler2D uMk;\n' + s.fragmentShader.replace('#include <color_fragment>', '{ float q = texture2D(uMk, vMapUv).r;\n#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb * min(1.15, dot(diffuseColor.rgb, vec3(.3, .59, .11)) / .545), q);\n#endif\n }'); } }; m.customProgramCacheKey = () => 'parkolo-kocsi'; g.computeBoundingBox(); const b = g.boundingBox; return { nev: n, geo: g, mat: m, d: { w: b.max.x - b.min.x, l: b.max.z - b.min.z } }; });
  return { geo, mat, tex, faMat, tavMat, tavGeo, kocsik, fak: tavMat && { geo: tavGeo, mat: tavMat },
    /* egy modell hálója; ha nem töltődött be, egyszerű doboz áll a helyén */
    uj(n, doboz) { const g = geo[n], m = g ? new THREE.Mesh(g, mat) : new THREE.Mesh(new THREE.BoxGeometry(...(doboz || [1, 1, 1])).translate(0, (doboz || [1, 1])[1] / 2, 0), new THREE.MeshStandardMaterial({ color: 0xd9d2bf, roughness: .85 })); m.castShadow = m.receiveShadow = true; return m; } }; }
