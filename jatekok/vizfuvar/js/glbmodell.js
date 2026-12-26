/* letöltött járműmodellek (modell/jarmu/*.glb): aszinkron betöltés, és a kódból épített jármű cseréje a valódi karosszériára és kerekekre.
   A kódmodellből megmarad, amit a játék használ: rakomány helye, nyereg, vonóhorog, szemmagasság, kamera, tartályfelépítmény, lövegtorony (láthatatlanul). */
import * as THREE from 'three';
import { GLTFLoader } from '../../../eszkozok/lib/three-addons/loaders/GLTFLoader.js?v=202612261741';
import { JARMU } from './config.js?v=202612261741';
import { MERET } from './modellmeret.js?v=202612261741';
import { tartalyFelep, kerekek as kodKerekek } from './jarmuvek2.js?v=202612261741';
const VER = (new URL(import.meta.url).searchParams.get('v')) || '', NINCS = new URLSearchParams(location.search).has('rajzolt');
const tar = {}, var_ = {}; let figyelo = null;
export const modellFigyelo = f => { figyelo = f; };
/* a modell betöltése (egyszer); ha kész, szól a figyelőnek az összes járműről, amely ezt a fájlt használja */
export function modellKer(id, kicsi) { const J = JARMU[id], f0 = J && J.modell && J.modell.f; if (!f0 || NINCS) return; const f = kicsi ? 'kis/' + f0 : f0; if (tar[f] !== undefined || var_[f]) return;   /* kicsi: a távoli (parkoló) példányok ritkított modellje */
  var_[f] = new GLTFLoader().loadAsync(new URL('../modell/' + (J.modell.d || 'jarmu') + '/' + f + '.glb' + (VER ? '?v=' + VER : ''), import.meta.url).href).then(g => { tar[f] = g.scene; delete var_[f]; for (const j of Object.values(JARMU)) if (j.modell && j.modell.f === f0 && figyelo) figyelo(j.id, kicsi); })
    .catch(e => { console.warn('modell', f, e); tar[f] = null; }); }
export const modellKesz = (id, kicsi) => { const J = JARMU[id]; return !!(J && J.modell && tar[(kicsi ? 'kis/' : '') + J.modell.f]); };
const LAMPA = (szin, sz, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, h), new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 1, roughness: 1, envMapIntensity: 0, emissive: szin, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); return m; };
/* átfestés: a textúrába sütött festésmaszk (emissiveMap: R = első, G = második HGWS-szín) alapján a kiválasztott színekre; az árnyék és a kosz megmarad */
const FESTVE = new Map(), KOARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
function vaszon(t, n) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(t.image, 0, 0, n, n); return [c, x]; }
export function atfest(m, szin, arany) { const eredeti = !arany && szin[0] === 'HGWS', k = m.uuid + (arany ? 'arany' : eredeti ? '' : szin[1] + ':' + szin[2]); if (FESTVE.has(k)) return FESTVE.get(k);
  const u = m.clone(); u.emissiveMap = null; u.envMapIntensity = 1.05; for (const q of ['map', 'normalMap', 'roughnessMap']) if (u[q]) u[q].anisotropy = 8;
  if (!eredeti && m.map?.image) { const n = Math.min(m.map.image.width, KOARSE ? 1024 : 2048), [c, x] = vaszon(m.map, n), d = x.getImageData(0, 0, n, n), D = d.data;
    if (arany) { for (let i = 0; i < D.length; i += 4) { const l = (D[i] * .3 + D[i + 1] * .59 + D[i + 2] * .11) / 255, v = l < .2 ? l : .62 + l * .38; D[i] = 255 * v; D[i + 1] = 200 * v; D[i + 2] = 62 * v; } u.metalness = 1; u.metalnessMap = null; u.roughnessMap = null; u.roughness = .24; u.envMapIntensity = 1.4; }
    else { const mk = m.emissiveMap?.image ? vaszon(m.emissiveMap, n)[1].getImageData(0, 0, n, n).data : null, S = [[240, 185, 30], [31, 125, 60]].map((r, i) => ({ l: r[0] * .3 + r[1] * .59 + r[2] * .11, c: [szin[1 + i] >> 16 & 255, szin[1 + i] >> 8 & 255, szin[1 + i] & 255] }));
      const sotet = S[0].c[0] * .3 + S[0].c[1] * .59 + S[0].c[2] * .11 < 75;
      if (mk) for (let i = 0; i < D.length; i += 4) { let a = mk[i] / 255, b = mk[i + 1] / 255; const t = mk[i + 2] / 255; if (sotet && t > .03) { for (let q = 0; q < 3; q++) D[i + q] += (238 - D[i + q]) * t; }   /* sötét fényezésen a fekete felirat világos lesz */ if (a + b < .02) continue; if (a + b > 1) { const z = a + b; a /= z; b /= z; } const l = D[i] * .3 + D[i + 1] * .59 + D[i + 2] * .11;
        for (const [w, s] of [[a, S[0]], [b, S[1]]]) if (w > .01) { const f = Math.min(1.12, l / s.l); for (let q = 0; q < 3; q++) D[i + q] += (Math.min(255, s.c[q] * f) - D[i + q]) * w; } } }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = m.map.wrapS; t.anisotropy = 8; u.map = t; }
  if (FESTVE.size > 40) for (const [q, v] of FESTVE) { FESTVE.delete(q); if (v.map?.isCanvasTexture) v.map.dispose(); break; }
  FESTVE.set(k, u); return u; }
const festett = (n, szin, arany) => { const t = n.clone(); t.traverse(m => { if (m.isMesh) { m.material = atfest(m.material, szin, arany); m.castShadow = m.receiveShadow = true; } }); return t; };
/* fénytestek a modell mért lámpahelyein: [x, y, z, szélesség, magasság] */
function lampak(g, F, L, elore = -1) { for (const [n, szin, ir] of [['elso', 0xfff2d0, elore], ['hatso', 0xff2020, 1], ['index', 0xffa020, elore]]) for (const [x, y, z, w, h] of L[n] || []) { const m = LAMPA(szin, w * (w > .25 ? .7 : 1.05), h * (w > .25 ? .8 : 1.05), x, y, z + ir * .012); if (ir < 0) m.rotation.y = Math.PI; g.add(m); (F[n] ??= []).push(m); if (n === 'hatso') F.fek.push(m); if (n === 'index') m.userData.s = Math.sign(x); } }
/* moped: a vezető a kódmodellé marad, a gép (test, kormányzott villa, kerekek) a textúrázott modell */
function epitMoped(szin, kod, src, ex) { const gy = src.children[0], g = new THREE.Group(), o = { ...kod, g, kerek: [], fenyek: { elso: [], hatso: [], fek: [], index: [] }, ballonok: [], glb: true }; g.add(festett(gy.getObjectByName('test'), szin));
  const v = festett(gy.getObjectByName('villa'), szin); g.add(v); o.kormany = v; for (const n of ['k0', 'k1']) { const k = festett(gy.getObjectByName(n), szin); g.add(k); o.kerek.push(k); }
  const elso = festett(gy.getObjectByName('k0'), szin); o.kerek[0].removeFromParent(); elso.position.sub(v.position); v.add(elso); o.kerek[0] = elso;   // az első kerék a villával fordul
  lampak(g, o.fenyek, { hatso: ex.lampak.hatso }); const f = ex.lampak.elso[0]; if (f) lampak(v, o.fenyek, { elso: [[f[0] - v.position.x, f[1] - v.position.y, f[2] - v.position.z, f[3], f[4]]] }); if (kod.lovas) g.add(kod.lovas); return o; }
/* pótkocsi: a kódból épített azonnal látszik, a modell betöltése után a tartalma helyben cserélődik */
export function potkocsiGlb(o, J, szin) { if (NINCS) return o; const f = J.potkocsi.tip === 'tartaly' ? 'potkocsi' : J.potkocsi.tengely > 1 ? 'nagylajt' : 'lajt', L0 = { potkocsi: 7.6, nagylajt: 5.9, lajt: 3.6 }[f];
  const csere = src => { const gy = src.children[0], ex = MERET[f]; o.g.clear(); const b = new THREE.Group(); b.scale.z = J.potkocsi.L / L0; o.g.add(b); b.add(festett(gy.getObjectByName('test'), szin)); o.kerek.length = 0; ex.kerekek.forEach((k, i) => { const w = festett(gy.getObjectByName('k' + i), szin); b.add(w); o.kerek.push(w); }); o.fenyek = { hatso: [], fek: [], index: [] }; lampak(b, o.fenyek, ex.lampak, 1); };
  if (tar[f]) csere(tar[f]); else (var_[f] ??= new GLTFLoader().loadAsync(new URL('../modell/flotta/' + f + '.glb' + (VER ? '?v=' + VER : ''), import.meta.url).href).then(q => { tar[f] = q.scene; delete var_[f]; return q.scene; })).then(s => s && csere(s)).catch(e => console.warn('modell', f, e)); return o; }
/* a kódból épített jármű (kod) helyett a modell; a kod adatai (rakomány, nyereg, kamera…) megmaradnak */
export function epitGlb(id, szin, kod, kicsi) {
  const J = JARMU[id], M = J.modell, src = tar[(kicsi ? 'kis/' : '') + M.f]; if (!src) return kod; const gyoker = src.children[0], ex = M.m, g = new THREE.Group(); if (M.moped) return epitMoped(szin, kod, src, ex);
  const o = { ...kod, g, kerek: [], fenyek: { elso: [], hatso: [], fek: [], index: [] }, ballonHely: kod.ballonHely, ballonok: [] }; o.glb = true;
  // karosszéria (a geometria és az anyag közös, csak az objektumot klónozzuk); fényezés / arany
  const test = gyoker.getObjectByName('test'), festes = new THREE.Color(szin[1]);
  if (test && M.uj) g.add(festett(test, szin, M.arany)); else if (test) { const t = test.clone(); t.traverse(m => { if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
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
      const cel = front && elsoR ? elsoR : r, s = new THREE.Group(); s.position.set(k.x - x, cel - r, k.z - z); p.add(s); const m = M.uj ? festett(n, szin) : n.clone(); m.position.set(0, 0, 0); m.scale.setScalar(cel / k.r); m.traverse(q => { if (q.isMesh) q.castShadow = true; }); s.add(m); subs.push(s); }
    p.userData.forg = subs; o.kerek.push(p); }
  // tartályfelépítmény a platós / alvázas teherautókra
  if (M.tartaly) { const ideig = { g, fenyek: o.fenyek }; tartalyFelep(ideig, J, szin, M.tartaly[0], M.tartaly[1], { arany: M.arany }); }
  // lámpák (éjjel és fékezéskor világítanak)
  const L = ex.hossz, W = ex.szel, ly = Math.min(1.1, Math.max(.55, r * 2)), ee = ex.eleje - .02, vv = ex.vege + .02;
  if (M.uj) lampak(g, o.fenyek, ex.lampak); else for (const s of [-1, 1]) { const e = LAMPA(0xfff2d0, .22, .12, s * W * .33, ly, ee); e.rotation.y = Math.PI; g.add(e); o.fenyek.elso.push(e);
    if (!M.tartaly) { const h = LAMPA(0xff2020, .2, .12, s * W * .36, ly + .05, vv); g.add(h); o.fenyek.hatso.push(h); o.fenyek.fek.push(h); }
    const ix = LAMPA(0xffa020, .08, .06, s * W * .44, ly, ee); ix.rotation.y = Math.PI; ix.userData.s = s; g.add(ix); o.fenyek.index.push(ix); }
  // lövegtorony: a kódmodell csoportja marad a célzáshoz, de nem látszik
  const gt = gyoker.getObjectByName('torony');
  if (gt) { const tor = new THREE.Group(); tor.position.copy(gt.position); g.add(tor); const m = gt.clone(); m.position.set(0, 0, 0); m.traverse(q => { if (q.isMesh) q.castShadow = true; }); tor.add(m);   /* a modell saját, forgó lövegtornya */
    const cso = new THREE.Group(); cso.position.set(0, .06, -1.1); tor.add(cso); o.torony = tor; o.agyu = cso; }
  else if (kod.torony) { kod.torony.traverse(m => { if (m.isMesh) m.visible = false; }); g.add(kod.torony); }   /* a célzáshoz a kódmodell csoportja marad, láthatatlanul */
  if (L > 7 && !o.kulso) o.kulso = { tav: L + 4, mag: 4 };
  return o; }
