// Külső, szabadon felhasználható (CC0) 3D-modellek: animált emberalakok és autók betöltése, példányosítása.
// Források és licencek: ../CREDITS.md. Ha a betöltés nem sikerül, a játék a kódból rajzolt alakokra és autókra vált vissza.
import * as THREE from 'three';
import { GLTFLoader } from '../../../eszkozok/lib/three-addons/loaders/GLTFLoader.js?v=202612091443';

const VER = new URL(import.meta.url).searchParams.get('v');
const url = n => new URL(`../modell/${n}.glb${VER ? '?v=' + VER : ''}`, import.meta.url).href;
export const CHARS = ['shaun', 'matt', 'sam', 'lis'], CARS = ['kisauto', 'szedan', 'kombi', 'taxi', 'jaror', 'sport', 'platos', 'furgon'];
export const MODELS = { ok: false, chars: {}, cars: {} };
const CS = { shaun: 1.17, matt: 1.17, sam: 1.15, lis: 1.12 };          // a modellek ~1,5 m magasak: ennyivel nagyítjuk
const ROLE = [null, 'skin', 'shirt', 'pants', 'hair', 'hatCol', 'shoes']; // a csúcsszín alfája ezt a szerepet kódolja
const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export async function loadModels() {
  const L = new GLTFLoader(), all = [...CHARS, ...CARS];
  if (new URLSearchParams(location.search).has('rajzolt')) return false;   // összehasonlításhoz: a régi, kódból rajzolt alakok és autók
  try {
    const res = await Promise.race([Promise.all(all.map(n => L.loadAsync(url(n)))), new Promise((_, r) => setTimeout(() => r(new Error('időtúllépés')), 30000))]);
    res.forEach((g, i) => { const n = all[i]; if (i < CHARS.length) MODELS.chars[n] = prepChar(n, g); else MODELS.cars[n] = prepCar(g); });
    const an = Object.values(MODELS.chars).find(c => c.clips.size); for (const c of Object.values(MODELS.chars)) if (!c.clips.size) c.clips = an.clips;   // a mozgások egy fájlban vannak, a csontváz közös
    MODELS.ok = true;
  } catch (e) { console.warn('Locsoló Város: a 3D-modellek nem töltődtek be, marad a kódból rajzolt változat.', e); MODELS.ok = false; }
  return MODELS.ok;
}

/* ---------------------------------------------------------------- emberalakok ---------------------------------------------------------------- */
const CHMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 });
function rgb3(geo) { const c = geo.attributes.color; if (!c || c.itemSize === 3) return; const a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
function prepChar(name, gltf) {
  const scene = gltf.scene; let mesh = null; scene.traverse(o => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  const geo = mesh.geometry, c = geo.attributes.color, n = c.count, base = new Float32Array(n * 3), role = new Uint8Array(n), sum = new Float64Array(8), cnt = new Float64Array(8);
  for (let i = 0; i < n; i++) { const r = c.getX(i), g = c.getY(i), b = c.getZ(i), ro = Math.round(c.getW(i) * 8); base[i * 3] = r; base[i * 3 + 1] = g; base[i * 3 + 2] = b; role[i] = ro; sum[ro] += lum(r, g, b); cnt[ro]++; }
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 1.8); geo.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -.2, -1), new THREE.Vector3(1, 1.9, 1));
  scene.traverse(o => { if (o.isMesh && o !== mesh) rgb3(o.geometry); });
  return { name, scene, geo, base, role, ref: Array.from(sum, (s, i) => cnt[i] ? s / cnt[i] : 1), clips: new Map(gltf.animations.map(a => [a.name, a])), variants: new Map(), s: CS[name] || 1.15 };
}
/* ruhaszín-változat: a geometria minden puffere közös, csak a csúcsszín saját */
function variant(ch, look) {
  const cols = ROLE.map(k => k && look[k] != null ? new THREE.Color(look[k]) : null), key = cols.map(c => c ? c.getHexString() : '-').join('');
  let g = ch.variants.get(key); if (g) return g;
  g = new THREE.BufferGeometry(); for (const k in ch.geo.attributes) if (k !== 'color') g.setAttribute(k, ch.geo.attributes[k]); g.setIndex(ch.geo.index); g.boundingSphere = ch.geo.boundingSphere; g.boundingBox = ch.geo.boundingBox;
  const a = new Float32Array(ch.base);
  for (let i = 0, j = 0; i < ch.role.length; i++, j += 3) { const c = cols[ch.role[i]]; if (!c) continue; const k = clamp(lum(a[j], a[j + 1], a[j + 2]) / (ch.ref[ch.role[i]] || 1), .6, 1.5); a[j] = c.r * k; a[j + 1] = c.g * k; a[j + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); ch.variants.set(key, g); return g;
}
function cloneSkinned(src) {
  const s2c = new Map(), c2s = new Map(), clone = src.clone();
  (function walk(a, b) { s2c.set(a, b); c2s.set(b, a); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); })(src, clone);
  clone.traverse(n => { if (!n.isSkinnedMesh) return; const sm = c2s.get(n); n.skeleton = sm.skeleton.clone(); n.bindMatrix.copy(sm.bindMatrix); n.skeleton.bones = sm.skeleton.bones.map(b => s2c.get(b)); n.bind(n.skeleton, n.bindMatrix); });
  return clone;
}
// a kézben tartott tárgy tengelyei: a játék fegyverei −Z felé néznek, +Y a felső részük; a modell kezében +X a csőirány, +Z a felső rész
const GUNQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
/* look: { ch (shaun|matt|sam|lis), skin, shirt, pants, hair, hatCol, shoes, h (magasságszorzó) }; own: saját anyag (pl. elázás sötétítéséhez) */
export function makeHuman(look = {}, own = false) {
  const ch = MODELS.chars[look.ch] || MODELS.chars[CHARS[Math.floor(Math.random() * CHARS.length)]];
  const g = new THREE.Group(), inner = cloneSkinned(ch.scene), sc = ch.s * (look.h || 1); inner.rotation.y = Math.PI; inner.scale.setScalar(sc); g.add(inner);
  let mesh = null; inner.traverse(o => { if (o.isSkinnedMesh) mesh = o; else if (o.isMesh) { o.material = CHMAT; o.castShadow = true; } });
  mesh.geometry = variant(ch, look); mesh.material = own ? CHMAT.clone() : CHMAT; mesh.castShadow = true;
  g.updateMatrixWorld(true);
  const gun = new THREE.Group(), hand = inner.getObjectByName('Pistol'); gun.quaternion.copy(GUNQ); gun.scale.setScalar(1.25 / sc); gun.position.set(.02, 0, .03); hand.add(gun);
  // a hát (tartály) helye: a törzscsonthoz kötve, de a játék tengelyeire igazítva (+Y fel, +Z hátra)
  const torso = new THREE.Group(), tb = inner.getObjectByName('Torso'); tb.getWorldQuaternion(Q1); torso.quaternion.copy(Q1).invert(); torso.scale.setScalar(1 / sc); torso.position.copy(tb.worldToLocal(V1.set(0, .86 * sc / 1.17, .08))); tb.add(torso);
  g.userData = { model: 1, ch, inner, mesh, mixer: new THREE.AnimationMixer(inner), acts: {}, cur: '', gun, torso, hips: new THREE.Object3D(), ph: 0, onceT: 0, onceN: '',
    legs: ['UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR', 'UpperArmL', 'UpperArmR'].map(n => inner.getObjectByName(n)), pre: Array.from({ length: 6 }, () => new THREE.Quaternion()), sat: false };
  return g;
}
/* egy csont elforgatása a világ egy tengelye körül (az animáció után, rá rétegezve) */
function twist(bone, axis, ang) { bone.parent.getWorldQuaternion(Q1); Q2.setFromAxisAngle(axis, ang); bone.quaternion.premultiply(Q1.clone().invert().multiply(Q2).multiply(Q1)); }
export function playOnce(h, name, t) { const u = h.userData; if (!u.model) return; u.onceN = name; u.onceT = t; }
/* állapot → animáció. state: idle|walk|run|jump|fall|sit|down|swim|wave|talk|hit; aim: fegyvert tartó változat */
export function poseModel(h, state, speed, dt, aim = 0) {
  const u = h.userData, inn = u.inner; let name = 'Idle', ts = 1, once = false, rx = 0, py = 0;
  if (u.sat) { u.legs.forEach((b, i) => b.quaternion.copy(u.pre[i])); u.sat = false; }   // az ülés ráforgatását visszavesszük, mielőtt az animáció fut
  if (state === 'down') { name = 'Death'; once = true; }
  else if (state === 'getup') { name = 'Death'; ts = -1; once = true; }
  else if (u.onceT > 0) { u.onceT -= dt; name = u.onceN; }
  else if (state === 'hit') name = 'HitReact';
  else if (state === 'jump' || state === 'fall') name = 'Jump_Idle';
  else if (state === 'swim') { name = 'Run'; ts = .6; rx = -1.2; py = .35; }
  else if (state === 'sit') { name = 'Idle'; py = .1; }
  else if (state === 'wave') name = 'Wave';
  else if (state === 'talk') { name = 'Yes'; ts = .7; }
  else if (state === 'run' || speed > 2.9) { name = aim ? 'Run_Gun' : 'Run'; ts = clamp(speed / 4.3, .8, 1.75); }
  else if (state === 'walk' || speed > .3) { name = aim ? 'Walk_Gun' : 'Walk'; ts = clamp(speed / 1.45, .6, 1.9); }
  else if (aim) name = 'Idle_Gun';
  if (u.cur !== name) { const a = u.acts[name] || (u.acts[name] = u.mixer.clipAction(u.ch.clips.get(name))), p = u.acts[u.cur]; a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once;
    if (p && p !== a) a.crossFadeFrom(p, state === 'down' ? .08 : .16, false); a.play(); u.cur = name; }
  const act = u.acts[name]; act.timeScale = ts; if (ts < 0) act.paused = false; u.mixer.update(dt); inn.rotation.x = rx; inn.position.y = py;
  if (state === 'sit') { u.legs.forEach((b, i) => u.pre[i].copy(b.quaternion)); u.sat = true; h.getWorldQuaternion(Q2); const ax = V2.set(1, 0, 0).applyQuaternion(Q2).clone(), L = u.legs; twist(L[0], ax, 1.35); twist(L[1], ax, 1.35); twist(L[2], ax, -1.3); twist(L[3], ax, -1.3); twist(L[4], ax, -.9); twist(L[5], ax, -.9); }
}

/* ---------------------------------------------------------------- autók ---------------------------------------------------------------- */
const REST = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .2 }), WHEEL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3 });
const GLASS = new THREE.MeshStandardMaterial({ color: 0x1b262e, roughness: .08, metalness: .85, envMapIntensity: 1.6 });
function prepCar(gltf) { const root = gltf.scene.children[0] || gltf.scene, parts = {}; gltf.scene.traverse(o => { if (o.isMesh) parts[o.name] = o; }); const ex = root.userData, w = ex.wheels;
  const f = w.filter(x => x.front), r = w.filter(x => !x.front), avg = (l, k) => l.reduce((s, x) => s + Math.abs(x[k]), 0) / l.length;
  let ws = null; if (parts.glass) { const P = parts.glass.geometry.attributes.position, N = parts.glass.geometry.attributes.normal, c = new THREE.Vector3(), n = new THREE.Vector3(); let k = 0, x0 = 9, x1 = -9;
    for (let i = 0; i < P.count; i++) if (N.getZ(i) < -.25 && N.getY(i) > .15 && P.getZ(i) < 0) { c.x += P.getX(i); c.y += P.getY(i); c.z += P.getZ(i); n.x += N.getX(i); n.y += N.getY(i); n.z += N.getZ(i); x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); k++; }
    if (k) ws = { c: c.multiplyScalar(1 / k).setX(0), n: n.setX(0).normalize(), w: x1 - x0 }; }
  return { parts, ws, wheels: w, dims: { w: ex.w, h: ex.h, l: ex.l, wb: avg(r, 'z') + avg(f, 'z'), tr: avg(w, 'x') * 2, r: avg(w, 'r') } }; }
/* a jármű adatlapját a modell méreteihez igazítjuk, hogy a fizika és a látvány egyezzen */
export function fitVehicles(VEH) { if (!MODELS.ok) return; for (const id in VEH) { const J = VEH[id], c = MODELS.cars[J.glb]; if (c) Object.assign(J, c.dims); } }
/* out: a buildVehicle eredménye, amelybe a modell részei kerülnek (festék, üveg, lámpák, sziréna, kerekek) */
export function carParts(J, body, g, paint, out) {
  const c = MODELS.cars[J.glb], P = c.parts, add = (k, m) => { if (!P[k]) return null; const o = new THREE.Mesh(P[k].geometry, m); o.castShadow = true; body.add(o); return o; };
  add('paint', paint); add('rest', REST); add('glass', GLASS);
  const hl = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff2c8, emissiveIntensity: .2, roughness: .3 }), tl = new THREE.MeshStandardMaterial({ color: 0xb01818, emissive: 0xff2020, emissiveIntensity: .25, roughness: .3 });
  out.L = { hl, tl, F: [add('hl', hl)], R: [add('tl', tl)] };
  if (P.sb || P.sr) out.siren = [add('sb', new THREE.MeshStandardMaterial({ color: 0x1040ff, emissive: 0x2050ff, emissiveIntensity: 0 })) || new THREE.Mesh(), add('sr', new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff2020, emissiveIntensity: 0 })) || new THREE.Mesh()];
  out.ws = c.ws;
  c.wheels.forEach((w, i) => { const p = new THREE.Group(); p.position.set(w.x, w.y, w.z); g.add(p); const m = new THREE.Mesh(P['w' + i].geometry, WHEEL); m.castShadow = true; p.add(m); out.wheels.push({ pivot: p, mesh: m, front: w.front ? 1 : 0, x: w.x, z: w.z }); });
}
