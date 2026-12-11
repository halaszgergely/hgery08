// Külső, szabadon felhasználható (CC0) 3D-modellek: animált emberalakok és autók betöltése, példányosítása.
// Források és licencek: ../CREDITS.md. Ha a betöltés nem sikerül, a játék a kódból rajzolt alakokra és autókra vált vissza.
import * as THREE from 'three';
import { GLTFLoader } from '../../../eszkozok/lib/three-addons/loaders/GLTFLoader.js?v=202612111605';

const VER = new URL(import.meta.url).searchParams.get('v');
const url = n => new URL(`../modell/${n}.glb${VER ? '?v=' + VER : ''}`, import.meta.url).href;
export const MEN = ['munkas', 'laza', 'kapucnis', 'oltonyos', 'kommandos', 'gazda', 'strandolo', 'punk'], WOMEN = ['munkasno', 'lazano', 'ruhasno', 'kosztumosno', 'punkno'];
export const CHARS = [...MEN, ...WOMEN], CARS = ['kisauto', 'szedan', 'kombi', 'taxi', 'jaror', 'sport', 'platos', 'furgon', 'sport2', 'sport3', 'szedan2', 'ferdehatu', 'terepjaro', 'kupe', 'izomauto', 'izomauto2', 'kabrio', 'limuzin', 'platos2', 'kisbusz', 'mento', 'jaror2', 'busz', 'teherauto', 'tuzolto', 'oriaskereku'];
export const MODELS = { ok: false, chars: {}, cars: {}, tree: null };
const CS = .965;   // a modellek ~1,85 m magasak
const ROLE = [null, 'skin', 'shirt', 'pants', 'hair', 'hatCol', 'shoes']; // a csúcsszín alfája ezt a szerepet kódolja
const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// más játékoknak (Vízfuvar): csak a megadott alakok betöltése; a mozgások a 'munkas' / 'munkasno' fájlban vannak
export async function loadChars(names) {
  if (new URLSearchParams(location.search).has('rajzolt')) return false; const L = new GLTFLoader();
  try { const res = await Promise.all(names.map(n => L.loadAsync(url(n)))); res.forEach((g, i) => { MODELS.chars[names[i]] = prepChar(names[i], g); });
    const an = names.map(n => MODELS.chars[n]).find(c => c.clips.size); for (const n of names) if (an && !MODELS.chars[n].clips.size) MODELS.chars[n].clips = an.clips; return true; }
  catch (e) { console.warn('az alakmodellek nem töltődtek be', e); return false; }
}
/* fa: törzs (csúcsszín) + lomb (levéltextúra, átlátszóság-vágással); más játék (Vízfuvar) külön is kérheti */
export async function loadTree() {
  if (MODELS.tree) return MODELS.tree; if (new URLSearchParams(location.search).has('rajzolt')) return null; const L = new GLTFLoader();
  try { const [g, tex] = await Promise.all([L.loadAsync(url('fa')), new THREE.TextureLoader().loadAsync(url('lomb').replace('.glb', '.png'))]); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 4; const pr = {}; g.scene.traverse(o => { if (o.isMesh) pr[o.name] = o.geometry; }); linCol(pr.torzs); MODELS.tree = { trunk: pr.torzs, leaves: pr.lomb, tex }; }
  catch (e) { console.warn('a famodell nem töltődött be', e); }
  return MODELS.tree;
}
/* egy autó összes része egyetlen hálóban (példányosított, álló autókhoz): csúcsszín + aPaint (1 = fényezés; ezt szorozza a példány színe) */
export function mergedCar(name) {
  const c = MODELS.cars[name]; if (!c) return null; if (c.merged) return c.merged; const pos = [], col = [], pa = [], P = c.parts;
  const put = (m, base, paint, off) => { if (!m) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position, cc = g.attributes.color;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) + (off ? off.x : 0), p.getY(i) + (off ? off.y : 0), p.getZ(i) + (off ? off.z : 0)); if (base) col.push(base[0], base[1], base[2]); else col.push(cc ? cc.getX(i) : .5, cc ? cc.getY(i) : .5, cc ? cc.getZ(i) : .5); pa.push(paint); } };
  put(P.paint, [1, 1, 1], 1); put(P.rest, null, 0); put(P.glass, [.012, .02, .028], 0); put(P.hl, [1, .92, .75], 0); put(P.tl, [.4, .01, .01], 0); c.wheels.forEach((w, i) => put(P['w' + i], null, 0, w));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aPaint', new THREE.Float32BufferAttribute(pa, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
  return (c.merged = { geometry: g, dims: c.dims });
}
export async function loadModels() {
  const L = new GLTFLoader(), all = [...CHARS, ...CARS];
  if (new URLSearchParams(location.search).has('rajzolt')) return false;   // összehasonlításhoz: a régi, kódból rajzolt alakok és autók
  try {
    const res = await Promise.race([Promise.all(all.map(n => L.loadAsync(url(n)))), new Promise((_, r) => setTimeout(() => r(new Error('időtúllépés')), 30000))]);
    // fa: törzs (csúcsszín) + lomb (levéltextúra, átlátszóság-vágással); ha nem jön le, marad a kódból rajzolt fa
    await loadTree();
    // kisrepülő (ha nem jön le, a kódból rajzolt gép marad)
    try { const g = await L.loadAsync(url('kisgep')), pr = {}; g.scene.traverse(o => { if (o.isMesh) { pr[o.name] = o.geometry; linCol(o.geometry); } }); MODELS.plane = { parts: pr, prop: (g.scene.children[0] || g.scene).userData.prop }; } catch (e) { console.warn('Locsoló Város: a repülőmodell nem töltődött be.', e); }
    res.forEach((g, i) => { const n = all[i]; if (i < CHARS.length) MODELS.chars[n] = prepChar(n, g); else MODELS.cars[n] = prepCar(g); });
    for (const grp of [MEN, WOMEN]) { const an = grp.map(n => MODELS.chars[n]).find(c => c.clips.size); for (const n of grp) MODELS.chars[n].clips = an.clips; }   // a mozgások csoportonként egy fájlban vannak, a csontváz közös
    MODELS.ok = true;
  } catch (e) { console.warn('Locsoló Város: a 3D-modellek nem töltődtek be, marad a kódból rajzolt változat.', e); MODELS.ok = false; }
  return MODELS.ok;
}

/* ---------------------------------------------------------------- emberalakok ---------------------------------------------------------------- */
const CHMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, flatShading: true });
const s2l = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
function prepChar(name, gltf) {
  const scene = gltf.scene; let mesh = null; scene.traverse(o => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  const geo = mesh.geometry, c = geo.attributes.color, n = c.count, base = new Float32Array(n * 3), role = new Uint8Array(n), sum = new Float64Array(8), cnt = new Float64Array(8);
  for (let i = 0; i < n; i++) { const r = s2l(c.getX(i)), g = s2l(c.getY(i)), b = s2l(c.getZ(i)), ro = Math.round(c.getW(i) * 255 / 32); /* a fájlban sRGB bájt, az alfa a szerep */ base[i * 3] = r; base[i * 3 + 1] = g; base[i * 3 + 2] = b; role[i] = ro; sum[ro] += lum(r, g, b); cnt[ro]++; }
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.9); geo.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -.2, -1), new THREE.Vector3(1, 2.1, 1));
  return { name, scene, geo, base, role, ref: Array.from(sum, (s, i) => cnt[i] ? s / cnt[i] : 1), clips: new Map(gltf.animations.map(a => [a.name, a])), variants: new Map(), s: CS };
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
// a kézben tartott tárgy tengelyei: a játék fegyverei −Z felé néznek, +Y a felső részük; a modell jobb csuklóján +Y az ujjak iránya, −X a kézfej felső oldala
const GUNQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0, 0, 0, 1));
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
/* look: { ch (shaun|matt|sam|lis), skin, shirt, pants, hair, hatCol, shoes, h (magasságszorzó) }; own: saját anyag (pl. elázás sötétítéséhez) */
export function makeHuman(look = {}, own = false) {
  const CIV = CHARS.filter(n => n !== 'kommandos'), ch = MODELS.chars[look.ch] || MODELS.chars[CIV[Math.floor(Math.random() * CIV.length)]];
  const g = new THREE.Group(), inner = cloneSkinned(ch.scene), sc = ch.s * (look.h || 1); inner.rotation.y = Math.PI; inner.scale.setScalar(sc); g.add(inner);
  let mesh = null; inner.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  mesh.geometry = variant(ch, look); mesh.material = own ? CHMAT.clone() : CHMAT; mesh.castShadow = true;
  g.updateMatrixWorld(true);
  const gun = new THREE.Group(), hand = inner.getObjectByName('WristR'); gun.quaternion.copy(GUNQ); gun.scale.setScalar(1 / sc); gun.position.set(-.03, .1, 0); hand.add(gun);
  // a hát (tartály) helye: a törzscsonthoz kötve, de a játék tengelyeire igazítva (+Y fel, +Z hátra)
  const torso = new THREE.Group(), tb = inner.getObjectByName('Torso'); tb.getWorldQuaternion(Q1); torso.quaternion.copy(Q1).invert(); torso.scale.setScalar(1 / sc); torso.position.copy(tb.worldToLocal(V1.set(0, .95 * (look.h || 1), .02))); tb.add(torso);
  g.userData = { model: 1, ch, inner, mesh, mixer: new THREE.AnimationMixer(inner), acts: {}, cur: '', gun, torso, hips: new THREE.Object3D(), ph: 0, onceT: 0, onceN: '',
    legs: ['UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR', 'UpperArmL', 'UpperArmR'].map(n => inner.getObjectByName(n)), pre: Array.from({ length: 6 }, () => new THREE.Quaternion()), sat: false };
  return g;
}
const SIT = { y: -.32, t: 1.35, s: -1.3, a: 1 };   // ülés (moped): csípő süllyesztése, comb, lábszár, felkar ráforgatása
/* egy csont elforgatása a világ egy tengelye körül (az animáció után, rá rétegezve) */
function twist(bone, axis, ang) { bone.parent.getWorldQuaternion(Q1); Q2.setFromAxisAngle(axis, ang); bone.quaternion.premultiply(Q1.clone().invert().multiply(Q2).multiply(Q1)); }
export function playOnce(h, name, t) { const u = h.userData; if (!u.model) return; u.onceN = name; u.onceT = t; }
/* állapot → animáció. state: idle|walk|run|jump|fall|sit|down|getup|swim|wave|talk|hit; aim: fegyvert tartó változat */
export function poseModel(h, state, speed, dt, aim = 0) {
  const u = h.userData, inn = u.inner; let name = 'Idle_Neutral', ts = 1, once = false, rx = 0, py = 0;
  if (u.sat) { u.legs.forEach((b, i) => b.quaternion.copy(u.pre[i])); u.sat = false; }   // az ülés ráforgatását visszavesszük, mielőtt az animáció fut
  if (state === 'down') { name = 'Death'; once = true; }
  else if (state === 'getup') { name = 'Death'; ts = -1.2; once = true; }
  else if (u.onceT > 0) { u.onceT -= dt; name = u.onceN; }
  else if (state === 'hit') name = 'HitRecieve';
  else if (state === 'jump' || state === 'fall') { name = 'Run'; ts = .45; }
  else if (state === 'swim') { name = 'Run'; ts = .6; rx = -1.3; py = .3; }
  else if (state === 'sit') { py = SIT.y; }
  else if (state === 'wave') name = 'Wave';
  else if (state === 'talk') { name = 'Interact'; ts = .55; }
  else if (state === 'run' || speed > 2.9) { name = aim ? 'Run_Shoot' : 'Run'; ts = clamp(speed / 4.4, .8, 1.7); }
  else if (state === 'walk' || speed > .3) { name = aim ? 'Run_Shoot' : 'Walk'; ts = aim ? clamp(speed / 4.4, .45, 1) : clamp(speed / 1.2, .6, 2.2); }
  else if (aim) name = 'Idle_Gun_Pointing';
  if (u.cur !== name) { const a = u.acts[name] || (u.acts[name] = u.mixer.clipAction(u.ch.clips.get(name))), p = u.acts[u.cur]; a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once;
    if (p && p !== a) a.crossFadeFrom(p, state === 'down' ? .08 : .16, false); a.play(); u.cur = name; }
  const act = u.acts[name]; act.timeScale = ts; if (ts < 0) act.paused = false; u.mixer.update(dt); inn.rotation.x = rx; inn.position.y = py;
  if (state === 'sit') { u.legs.forEach((b, i) => u.pre[i].copy(b.quaternion)); u.sat = true; h.getWorldQuaternion(Q2); const ax = V2.set(1, 0, 0).applyQuaternion(Q2).clone(), L = u.legs; twist(L[0], ax, SIT.t); twist(L[1], ax, SIT.t); twist(L[2], ax, SIT.s); twist(L[3], ax, SIT.s); twist(L[4], ax, SIT.a); twist(L[5], ax, SIT.a); }
}

/* ---------------------------------------------------------------- autók ---------------------------------------------------------------- */
const REST = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .2, flatShading: true }), WHEEL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3, flatShading: true });
const GLASS = new THREE.MeshStandardMaterial({ color: 0x1b262e, roughness: .08, metalness: .85, envMapIntensity: 1.6, flatShading: true });
const lamp = (c, e, i) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: .3, flatShading: true });
function linCol(geo) { const c = geo.attributes.color; if (!c) return; const a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = s2l(c.getX(i)); a[i * 3 + 1] = s2l(c.getY(i)); a[i * 3 + 2] = s2l(c.getZ(i)); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
function prepCar(gltf) { const root = gltf.scene.children[0] || gltf.scene, parts = {}; gltf.scene.traverse(o => { if (o.isMesh) { parts[o.name] = o; linCol(o.geometry); } }); const ex = root.userData, w = ex.wheels;
  const f = w.filter(x => x.front), r = w.filter(x => !x.front), avg = (l, k) => l.reduce((s, x) => s + Math.abs(x[k]), 0) / l.length;
  // a szélvédő helye és dőlése (a repedés-matricához): az előre és felfelé néző üveglapok átlaga
  let ws = null; if (parts.glass) { const g = parts.glass.geometry, P = g.attributes.position, I = g.index, c = new THREE.Vector3(), n = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(); let k = 0, x0 = 9, x1 = -9;
    for (let i = 0; i < I.count; i += 3) { A.fromBufferAttribute(P, I.getX(i)); B.fromBufferAttribute(P, I.getX(i + 1)); C.fromBufferAttribute(P, I.getX(i + 2)); N.copy(B).sub(A).cross(V1.copy(C).sub(A)); const ar = N.length(); if (!ar) continue; N.multiplyScalar(1 / ar);
      if (N.z < -.25 && N.y > .15 && A.z + B.z + C.z < 0) { c.addScaledVector(A, ar).addScaledVector(B, ar).addScaledVector(C, ar); n.addScaledVector(N, ar); k += ar * 3; x0 = Math.min(x0, A.x, B.x, C.x); x1 = Math.max(x1, A.x, B.x, C.x); } }
    if (k) ws = { c: c.multiplyScalar(1 / k).setX(0), n: n.setX(0).normalize(), w: x1 - x0 }; }
  return { parts, ws, wheels: w, dims: { w: ex.w, h: ex.h, l: ex.l, wb: avg(r, 'z') + avg(f, 'z'), tr: avg(w, 'x') * 2, r: avg(w, 'r') } }; }
/* más játékoknak (Locsolóliga, Vízfuvar): csak a megadott autók betöltése, és kész autó egy csoportban (orr −Z felé, a kerekek alja y = 0) */
export async function loadCars(names) {
  if (new URLSearchParams(location.search).has('rajzolt')) return false; const L = new GLTFLoader();
  try { const res = await Promise.all(names.map(n => L.loadAsync(url(n)))); res.forEach((g, i) => { MODELS.cars[names[i]] = prepCar(g); }); return true; }
  catch (e) { console.warn('az autómodellek nem töltődtek be', e); return false; }
}
export function makeCar(name, paint) {
  const c = MODELS.cars[name]; if (!c) return null; const g = new THREE.Group(), body = new THREE.Group(), out = { g, body, paint, wheels: [], dims: c.dims }; g.add(body);
  paint.flatShading = true; paint.needsUpdate = true; carParts({ glb: name }, body, g, paint, out); return out;
}
/* a jármű adatlapját a modell méreteihez igazítjuk, hogy a fizika és a látvány egyezzen */
export function fitVehicles(VEH) { if (!MODELS.ok) return; for (const id in VEH) { const J = VEH[id], c = MODELS.cars[J.glb]; if (c) Object.assign(J, c.dims); } }
/* out: a buildVehicle eredménye, amelybe a modell részei kerülnek (festék, üveg, lámpák, sziréna, kerekek) */
export function planeParts(body, paint, out) {
  const P = MODELS.plane; if (!P) return false; const add = (k, m, par = body) => { const o = new THREE.Mesh(P.parts[k], m); o.castShadow = true; par.add(o); return o; };
  paint.flatShading = true; paint.needsUpdate = true;   // a modell hálóiban nincs normálvektor
  add('paint', paint); add('rest', REST); add('glass', GLASS); const pv = new THREE.Group(); pv.position.fromArray(P.prop); body.add(pv); add('prop', REST, pv); out.prop = pv;
  out.disc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 20), new THREE.MeshBasicMaterial({ color: 0x20242a, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false })); out.disc.position.z = -.1; pv.add(out.disc); return true;
}
export function carParts(J, body, g, paint, out) {
  const c = MODELS.cars[J.glb], P = c.parts, add = (k, m) => { if (!P[k]) return null; const o = new THREE.Mesh(P[k].geometry, m); o.castShadow = true; body.add(o); return o; };
  add('paint', paint); add('rest', REST); add('glass', GLASS);
  const hl = lamp(0xfff6d8, 0xfff2c8, .2), tl = lamp(0xb01818, 0xff2020, .25);
  out.L = { hl, tl, F: [add('hl', hl)], R: [add('tl', tl)] };
  if (P.sb || P.sr) out.siren = [add('sb', lamp(0x1040ff, 0x2050ff, 0)) || new THREE.Mesh(), add('sr', lamp(0xff2020, 0xff2020, 0)) || new THREE.Mesh()];
  out.ws = c.ws;
  c.wheels.forEach((w, i) => { const p = new THREE.Group(); p.position.set(w.x, w.y, w.z); g.add(p); const m = new THREE.Mesh(P['w' + i].geometry, WHEEL); m.castShadow = true; p.add(m); out.wheels.push({ pivot: p, mesh: m, front: w.front ? 1 : 0, x: w.x, z: w.z }); });
}
