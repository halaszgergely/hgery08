/* letöltött járműmodellek (modell/jarmu/*.glb): aszinkron betöltés, és a kódból épített jármű cseréje a valódi karosszériára és kerekekre.
   A kódmodellből megmarad, amit a játék használ: rakomány helye, nyereg, vonóhorog, szemmagasság, kamera, tartályfelépítmény, lövegtorony (láthatatlanul). */
import * as THREE from 'three';
import { GLTFLoader } from '../../../eszkozok/lib/three-addons/loaders/GLTFLoader.js?v=202612120937';
import { JARMU } from './config.js?v=202612120937';
import { tartalyFelep, kerekek as kodKerekek } from './jarmuvek2.js?v=202612120937';
const VER = (new URL(import.meta.url).searchParams.get('v')) || '', NINCS = new URLSearchParams(location.search).has('rajzolt');
const tar = {}, var_ = {}; let figyelo = null;
export const modellFigyelo = f => { figyelo = f; };
/* a modell betöltése (egyszer); ha kész, szól a figyelőnek az összes járműről, amely ezt a fájlt használja */
export function modellKer(id, kicsi) { const J = JARMU[id], f0 = J && J.modell && J.modell.f; if (!f0 || NINCS) return; const f = kicsi ? 'kis/' + f0 : f0; if (tar[f] !== undefined || var_[f]) return;   /* kicsi: a távoli (parkoló) példányok ritkított modellje */
  var_[f] = new GLTFLoader().loadAsync(new URL('../modell/jarmu/' + f + '.glb' + (VER ? '?v=' + VER : ''), import.meta.url).href).then(g => { tar[f] = g.scene; delete var_[f]; for (const j of Object.values(JARMU)) if (j.modell && j.modell.f === f0 && figyelo) figyelo(j.id, kicsi); })
    .catch(e => { console.warn('modell', f, e); tar[f] = null; }); }
export const modellKesz = (id, kicsi) => { const J = JARMU[id]; return !!(J && J.modell && tar[(kicsi ? 'kis/' : '') + J.modell.f]); };
const LAMPA = (szin, sz, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, h), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: szin, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); return m; };
/* a kódból épített jármű (kod) helyett a modell; a kod adatai (rakomány, nyereg, kamera…) megmaradnak */
export function epitGlb(id, szin, kod, kicsi) {
  const J = JARMU[id], M = J.modell, src = tar[(kicsi ? 'kis/' : '') + M.f]; if (!src) return kod; const gyoker = src.children[0], ex = M.m, g = new THREE.Group();
  const o = { ...kod, g, kerek: [], fenyek: { elso: [], hatso: [], fek: [], index: [] }, ballonHely: kod.ballonHely, ballonok: [] }; o.glb = true;
  // karosszéria (a geometria és az anyag közös, csak az objektumot klónozzuk); fényezés / arany
  const test = gyoker.getObjectByName('test'), festes = new THREE.Color(szin[1]);
  if (test) { const t = test.clone(); t.traverse(m => { if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
      if (M.arany) m.material = new THREE.MeshStandardMaterial({ color: 0xffcf3a, metalness: .95, roughness: .22, envMapIntensity: 1.4 });
      else if (M.fest) { const mats = (Array.isArray(m.material) ? m.material : [m.material]).map(a => { const l = a.color ? a.color.r + a.color.g + a.color.b : 0; if (/paint|body|karossz/i.test(a.name) || (!a.map && l > 2.3)) { const b = a.clone(); b.color.copy(festes); b.metalness = Math.max(b.metalness, .2); b.roughness = Math.min(b.roughness, .5); return b; } return a; }); m.material = Array.isArray(m.material) ? mats : mats[0]; } });
    g.add(t); }
  // kerekek: a fizika négy kereke (bal első, jobb első, bal hátsó, jobb hátsó); a hátsó csoportba kerül a tandem- és az ikerkerék is
  const r = J.kerekR, tr = J.nyomtav / 2, wb = J.tengelytav / 2, elsoR = J.fp && J.fp.elsoR, kl = ex.kerekek || [];
  if (kl.some(k => k.csak)) { const ideig = { g, kerek: [] }; kodKerekek(ideig, J, { felni: undefined }); o.kerek = ideig.kerek; }   /* a testbe sütött kerekű modellek: kódból rajzolt kerék */
  else for (const [x, z, front] of [[-tr, -wb, 1], [tr, -wb, 1], [-tr, wb, 0], [tr, wb, 0]]) {
    const p = new THREE.Group(); p.position.set(x, r, z); g.add(p); const subs = [], kodK = kod.kerek[o.kerek.length];
    if (kodK && kodK.userData.nemKormanyoz) p.userData.nemKormanyoz = 1;
    for (const [i, k] of kl.entries()) { if (Math.sign(k.x) !== Math.sign(x) || (front ? k.t !== 0 : k.t === 0)) continue; const n = gyoker.getObjectByName('k' + i); if (!n) continue;
      const cel = front && elsoR ? elsoR : r, s = new THREE.Group(); s.position.set(k.x - x, cel - r, k.z - z); p.add(s); const m = n.clone(); m.position.set(0, 0, 0); m.scale.setScalar(cel / k.r); m.traverse(q => { if (q.isMesh) q.castShadow = true; }); s.add(m); subs.push(s); }
    p.userData.forg = subs; o.kerek.push(p); }
  // tartályfelépítmény a platós / alvázas teherautókra
  if (M.tartaly) { const ideig = { g, fenyek: o.fenyek }; tartalyFelep(ideig, J, szin, M.tartaly[0], M.tartaly[1], { arany: M.arany }); }
  // lámpák (éjjel és fékezéskor világítanak)
  const L = ex.hossz, W = ex.szel, ly = Math.min(1.1, Math.max(.55, r * 2)), ee = ex.eleje - .02, vv = ex.vege + .02;
  for (const s of [-1, 1]) { const e = LAMPA(0xfff2d0, .22, .12, s * W * .33, ly, ee); e.rotation.y = Math.PI; g.add(e); o.fenyek.elso.push(e);
    if (!M.tartaly) { const h = LAMPA(0xff2020, .2, .12, s * W * .36, ly + .05, vv); g.add(h); o.fenyek.hatso.push(h); o.fenyek.fek.push(h); }
    const ix = LAMPA(0xffa020, .08, .06, s * W * .44, ly, ee); ix.rotation.y = Math.PI; ix.userData.s = s; g.add(ix); o.fenyek.index.push(ix); }
  // lövegtorony: a kódmodell csoportja marad a célzáshoz, de nem látszik
  const gt = gyoker.getObjectByName('torony');
  if (gt) { const tor = new THREE.Group(); tor.position.copy(gt.position); g.add(tor); const m = gt.clone(); m.position.set(0, 0, 0); m.traverse(q => { if (q.isMesh) q.castShadow = true; }); tor.add(m);   /* a modell saját, forgó lövegtornya */
    const cso = new THREE.Group(); cso.position.set(0, .06, -1.1); tor.add(cso); o.torony = tor; o.agyu = cso; }
  else if (kod.torony) { kod.torony.traverse(m => { if (m.isMesh) m.visible = false; }); g.add(kod.torony); }   /* a célzáshoz a kódmodell csoportja marad, láthatatlanul */
  if (L > 7 && !o.kulso) o.kulso = { tav: L + 4, mag: 4 };
  return o; }
