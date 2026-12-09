// HGWS 3D-modellnéző és -konverter
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js?v=202612091541';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js?v=202612091541';
import { $, $$, esc, toast, tar, letolt, ft } from '../kozos.js?v=202612091541';

/* ================= jelenet ================= */
const nezo = $('#nezo');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
nezo.prepend(renderer.domElement);
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 1000);
camera.position.set(3, 2.2, 4);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.autoRotateSpeed = 1.6;
const hemi = new THREE.HemisphereLight(0xffffff, 0x334455, 0.6); scene.add(hemi);
const nap = new THREE.DirectionalLight(0xffffff, 1.6); nap.castShadow = true; nap.shadow.mapSize.set(2048, 2048); nap.shadow.bias = -0.0004; scene.add(nap, nap.target);
const talaj = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.32 })); talaj.rotation.x = -Math.PI / 2; talaj.receiveShadow = true; scene.add(talaj);
let racs = null, tengely = null, doboz = null, kijeloles = null;
const tarto = new THREE.Group(); scene.add(tarto);   // a modell ebben ül – az átalakítások ezt mozgatják
let modell = null, klipek = [], mixer = null, akcio = null, nev = '', forrasFajl = '';
const ora = new THREE.Clock();

function meretez() { const r = nezo.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); }
new ResizeObserver(meretez).observe(nezo); meretez();
renderer.setAnimationLoop(() => { const d = ora.getDelta(); if (mixer) mixer.update(d); controls.update(); if (kijeloles) kijeloles.update(); renderer.render(scene, camera); });

/* ================= háttér, fény ================= */
const BEALL = tar.get('hgws_3d', {}) || {};
function hatter() {
  const h = $('#hatter').value; BEALL.hatter = h; tar.set('hgws_3d', BEALL);
  scene.background = h === 'atlatszo' ? null : new THREE.Color(h === 'vilagos' ? 0xe9ecf2 : 0x0a0f1c);
  nezo.style.background = h === 'atlatszo' ? 'repeating-conic-gradient(#1a2236 0 25%, #121a2c 0 50%) 0 0/24px 24px' : '';
  if (racs) racs.material.opacity = h === 'vilagos' ? 0.35 : 0.5;
}
$('#hatter').value = BEALL.hatter || 'sotet'; $('#hatter').onchange = hatter; hatter();
$('#feny').oninput = e => { renderer.toneMappingExposure = +e.target.value; };
$('#arnyek').onchange = e => { talaj.visible = e.target.checked; nap.castShadow = e.target.checked; };

/* ================= betöltés ================= */
const KIT = ['glb', 'gltf', 'fbx', 'obj', 'stl', 'ply', '3mf'];
const ext = n => (n.split('.').pop() || '').toLowerCase();
const alap = u => decodeURIComponent(String(u).split(/[\\/]/).pop().split('?')[0]).toLowerCase();
$('#nyit').onclick = $('#nyit2').onclick = () => $('#fajl').click();
$('#fajl').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) betolt(f); };
nezo.addEventListener('dragover', e => { e.preventDefault(); nezo.classList.add('huz'); });
nezo.addEventListener('dragleave', e => { if (!nezo.contains(e.relatedTarget)) nezo.classList.remove('huz'); });
nezo.addEventListener('drop', async e => { e.preventDefault(); nezo.classList.remove('huz'); const f = await dobottFajlok(e.dataTransfer); if (f.length) betolt(f); });
async function dobottFajlok(dt) {   // mappák is (webkitGetAsEntry)
  const be = [...(dt.items || [])].map(i => i.webkitGetAsEntry?.()).filter(Boolean); if (!be.length) return [...dt.files];
  const ki = [], jar = async en => { if (en.isFile) ki.push(await new Promise(r => en.file(r))); else if (en.isDirectory) { const rd = en.createReader(); let l; do { l = await new Promise(r => rd.readEntries(r)); for (const x of l) await jar(x); } while (l.length); } };
  for (const en of be) await jar(en); return ki;
}

async function betolt(fajlok) {
  const fo = KIT.map(k => fajlok.find(f => ext(f.name) === k)).find(Boolean);
  if (!fo) return toast('Nem találtam támogatott 3D-fájlt (GLB, GLTF, OBJ, STL, PLY, FBX, 3MF)');
  $('#tolt').hidden = false; $('#tolt').textContent = 'Betöltés…';
  const urlek = new Map(fajlok.map(f => [f.name.toLowerCase(), URL.createObjectURL(f)]));
  const manager = new THREE.LoadingManager(); manager.setURLModifier(u => /^(blob|data):/.test(u) ? u : urlek.get(alap(u)) || u);
  manager.onProgress = (_, k, n) => { $('#tolt').textContent = `Betöltés… ${k}/${n}`; };
  try {
    const url = urlek.get(fo.name.toLowerCase()), e = ext(fo.name); let obj, anim = [];
    if (e === 'glb' || e === 'gltf') {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js?v=202612091541');
      const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js?v=202612091541');
      const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js?v=202612091541');
      const l = new GLTFLoader(manager), d = new DRACOLoader(); d.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/'); l.setDRACOLoader(d); l.setMeshoptDecoder(MeshoptDecoder);
      const g = await l.loadAsync(url); obj = g.scene; anim = g.animations || [];
    } else if (e === 'fbx') { const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js?v=202612091541'); obj = await new FBXLoader(manager).loadAsync(url); anim = obj.animations || []; }
    else if (e === 'obj') {
      const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js?v=202612091541'), l = new OBJLoader(manager), mtl = fajlok.find(f => ext(f.name) === 'mtl');
      if (mtl) { const { MTLLoader } = await import('three/addons/loaders/MTLLoader.js?v=202612091541'); const m = await new MTLLoader(manager).loadAsync(urlek.get(mtl.name.toLowerCase())); m.preload(); l.setMaterials(m); }
      obj = await l.loadAsync(url);
    } else if (e === 'stl' || e === 'ply') {
      const { STLLoader } = e === 'stl' ? await import('three/addons/loaders/STLLoader.js?v=202612091541') : {}, { PLYLoader } = e === 'ply' ? await import('three/addons/loaders/PLYLoader.js?v=202612091541') : {};
      const geo = await (e === 'stl' ? new STLLoader(manager) : new PLYLoader(manager)).loadAsync(url); if (!geo.attributes.normal) geo.computeVertexNormals();
      const szin = !!geo.attributes.color;
      obj = geo.index || geo.attributes.normal ? new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: szin ? 0xffffff : 0xb8c4d6, vertexColors: szin, roughness: 0.55, metalness: 0.1, flatShading: e === 'stl' }))
        : new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.01, vertexColors: szin }));
      obj.name = fo.name.replace(/\.\w+$/, '');
    } else if (e === '3mf') { const { ThreeMFLoader } = await import('three/addons/loaders/3MFLoader.js?v=202612091541'); obj = await new ThreeMFLoader(manager).loadAsync(url); }
    beallit(obj, anim, fo.name);
  } catch (err) { console.error(err); toast('Nem sikerült megnyitni: ' + (err?.message || err)); }
  finally { $('#tolt').hidden = true; setTimeout(() => urlek.forEach(u => URL.revokeObjectURL(u)), 30000); }
}

function beallit(obj, anim, fajlnev) {
  if (modell) { tarto.remove(modell); dobd(modell); }
  meresTorol(); if (kijeloles) { scene.remove(kijeloles); kijeloles = null; }
  modell = obj; klipek = anim; forrasFajl = fajlnev; nev = fajlnev.replace(/\.\w+$/, '');
  tarto.position.set(0, 0, 0); tarto.rotation.set(0, 0, 0); tarto.scale.set(1, 1, 1); tarto.add(obj);
  obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.eredeti = o.material; } });
  $('#ures').hidden = true; $('#eszt').hidden = false;
  // FBX/OBJ gyakran cm-ben jön – alapként a fájltípushoz illő egységet ajánljuk
  $('#forras').value = /\.(stl|3mf)$/i.test(fajlnev) ? '0.001' : /\.fbx$/i.test(fajlnev) ? '0.01' : '1';
  $('#egys').value = $('#forras').value === '1' ? '1' : '1000';
  anyagMod(); animaciok(); helyre(); kamera(); fa(); adatok();
}
function dobd(o) { o.traverse(x => { x.geometry?.dispose(); [].concat(x.userData.eredeti || x.material || []).forEach(m => { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); }); }); }

/* ================= méretek, statisztika ================= */
const box = () => new THREE.Box3().setFromObject(tarto, true);
function helyre() {   // rács, talaj, fény a modell méretéhez
  tarto.updateMatrixWorld(true); const b = box(); if (b.isEmpty()) return; const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), r = Math.max(s.x, s.y, s.z) || 1;
  talaj.position.set(c.x, b.min.y - r * 0.001, c.z); talaj.scale.setScalar(r * 6);
  nap.position.set(c.x + r * 1.5, b.max.y + r * 2.5, c.z + r * 1.2); nap.target.position.copy(c);
  const sc = nap.shadow.camera; sc.left = sc.bottom = -r * 1.5; sc.right = sc.top = r * 1.5; sc.near = r * 0.01; sc.far = r * 8; sc.updateProjectionMatrix();
  const lepes = 10 ** Math.floor(Math.log10(r)), meret = Math.ceil(r * 3 / lepes) * lepes;
  if (racs) { scene.remove(racs); racs.geometry.dispose(); }
  racs = new THREE.GridHelper(meret, Math.round(meret / lepes) * 2, 0x56627e, 0x2a3348); racs.material.transparent = true; racs.material.opacity = 0.5; racs.position.set(c.x, b.min.y, c.z);
  racs.visible = gomb('racs'); scene.add(racs);
  if (tengely) scene.remove(tengely); tengely = new THREE.AxesHelper(r * 0.8); tengely.visible = gomb('tengely'); scene.add(tengely);
  if (doboz) scene.remove(doboz); doboz = new THREE.Box3Helper(b, 0xe8b656); doboz.visible = gomb('doboz'); scene.add(doboz);
  camera.near = r / 1000; camera.far = r * 100; camera.updateProjectionMatrix();
  meretKiir(); hatter();
}
function kamera() {
  const b = box(); if (b.isEmpty()) return; const s = b.getBoundingSphere(new THREE.Sphere()), d = s.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.05;
  controls.target.copy(s.center); camera.position.copy(s.center).add(new THREE.Vector3(0.9, 0.55, 1.1).normalize().multiplyScalar(d)); controls.update();
}
function meretKiir() {
  const b = box(), s = b.getSize(new THREE.Vector3()), k = +$('#forras').value * +$('#egys').value, e = $('#egys').selectedOptions[0].text;
  $('#egysN').textContent = e;
  const f = x => ft(x * k, x * k < 10 ? 2 : 1) + ' ' + e;
  let terf = 0, felulet = 0; tarto.updateMatrixWorld(true);
  tarto.traverse(o => { if (!o.isMesh || !o.geometry?.attributes.position) return; const g = o.geometry, p = g.attributes.position, ix = g.index, m = o.matrixWorld, a = new THREE.Vector3(), bb = new THREE.Vector3(), c = new THREE.Vector3();
    const n = ix ? ix.count : p.count; if (n > 3e6) return;
    for (let i = 0; i < n; i += 3) { const i0 = ix ? ix.getX(i) : i, i1 = ix ? ix.getX(i + 1) : i + 1, i2 = ix ? ix.getX(i + 2) : i + 2;
      a.fromBufferAttribute(p, i0).applyMatrix4(m); bb.fromBufferAttribute(p, i1).applyMatrix4(m); c.fromBufferAttribute(p, i2).applyMatrix4(m);
      terf += a.dot(bb.clone().cross(c)) / 6; felulet += bb.clone().sub(a).cross(c.clone().sub(a)).length() / 2; } });
  const zart = Math.abs(terf) > 0;
  $('#meret').innerHTML = `<span>Szélesség (X)</span><b>${f(s.x)}</b><span>Magasság (Y)</span><b>${f(s.y)}</b><span>Mélység (Z)</span><b>${f(s.z)}</b>
    <span>Felület</span><b>${ft(felulet * k * k, 1)} ${e}²</b>${zart ? `<span>Térfogat</span><b>${ft(Math.abs(terf) * k ** 3, 1)} ${e}³</b>` : ''}
    ${zart && +$('#egys').value === 1000 ? `<span>PLA tömeg (100%)</span><b>${ft(Math.abs(terf) * k ** 3 / 1000 * 1.24, 1)} g</b>` : ''}`;
  $('#celMeret').placeholder = ft(Math.max(s.x, s.y, s.z) * k, 2);
}
$('#egys').onchange = $('#forras').onchange = meretKiir;
function adatok() {
  let haro = 0, csucs = 0, halo = 0; const anyag = new Set(), tex = new Set();
  modell.traverse(o => { if (!o.isMesh && !o.isPoints) return; halo++; const g = o.geometry, p = g.attributes.position; csucs += p?.count || 0; haro += o.isMesh ? (g.index ? g.index.count : p.count) / 3 : 0;
    [].concat(o.userData.eredeti || o.material).forEach(m => { anyag.add(m); for (const k in m) if (m[k]?.isTexture) tex.add(m[k]); }); });
  $('#adat').innerHTML = `<span>Fájl</span><b title="${esc(forrasFajl)}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:170px">${esc(forrasFajl)}</b><span>Háromszög</span><b>${ft(haro)}</b><span>Csúcspont</span><b>${ft(csucs)}</b>
    <span>Háló</span><b>${ft(halo)}</b><span>Anyag</span><b>${anyag.size}</b><span>Textúra</span><b>${tex.size}</b><span>Animáció</span><b>${klipek.length}</b>`;
}

/* ================= megjelenítés ================= */
const AGYAG = new THREE.MeshStandardMaterial({ color: 0xcfc7b4, roughness: 0.85, metalness: 0 }), NORMAL = new THREE.MeshNormalMaterial(),
  XRAY = new THREE.MeshBasicMaterial({ color: 0x6cc6ff, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
function anyagMod() {
  const m = $('#anyag').value, drot = gomb('drot');
  modell?.traverse(o => { if (!o.isMesh) return; o.material = m === 'eredeti' ? o.userData.eredeti : m === 'agyag' ? AGYAG : m === 'normal' ? NORMAL : XRAY;
    [].concat(o.material).forEach(x => { if ('wireframe' in x) x.wireframe = drot; }); });
}
$('#anyag').onchange = anyagMod;
const gomb = k => $(`#eszt [data-k="${k}"]`)?.classList.contains('on');
$('#eszt').onclick = e => {
  const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
  if (k === 'nezet') return kamera();
  b.classList.toggle('on'); const on = b.classList.contains('on');
  if (k === 'drot') anyagMod(); if (k === 'racs' && racs) racs.visible = on; if (k === 'tengely' && tengely) tengely.visible = on; if (k === 'doboz' && doboz) doboz.visible = on;
  if (k === 'forog') controls.autoRotate = on; if (k === 'meres') { if (!on) meresTorol(); else { $('#meresKi').hidden = false; $('#meresKi').textContent = 'Kattints két pontra a modellen'; } }
};

/* ================= animációk ================= */
function animaciok() {
  if (mixer) { mixer.stopAllAction(); mixer = null; } akcio = null;
  $('#animK').hidden = !klipek.length; if (!klipek.length) return;
  mixer = new THREE.AnimationMixer(modell); mixer.timeScale = +$('#animSeb').value;
  $('#animL').innerHTML = `<button class="ghost kicsi" data-a="-1">⏹ Megállítás</button>` + klipek.map((c, i) => `<button class="ghost kicsi" data-a="${i}">▶ ${esc(c.name || 'Animáció ' + (i + 1))} <span class="kis">${ft(c.duration, 1)} s</span></button>`).join('');
  jatszik(0);
}
function jatszik(i) {
  $$('#animL button').forEach(b => b.classList.toggle('on', +b.dataset.a === i));
  const uj = i >= 0 ? mixer.clipAction(klipek[i]) : null;
  if (akcio && akcio !== uj) akcio.fadeOut(0.3); if (uj) uj.reset().fadeIn(0.3).play(); akcio = uj;
}
$('#animL').onclick = e => { const b = e.target.closest('[data-a]'); if (b && mixer) jatszik(+b.dataset.a); };
$('#animSeb').oninput = e => { if (mixer) mixer.timeScale = +e.target.value; };

/* ================= jelenetfa ================= */
function fa() {
  const sorok = []; let db = 0;
  (function jar(o, m) { if (sorok.length > 400) return; db++; const ikon = o.isMesh ? '◆' : o.isBone ? '🦴' : o.isLight ? '💡' : o.isCamera ? '🎥' : o.isPoints ? '∴' : '▸';
    sorok.push(`<div data-u="${o.uuid}" style="padding-left:${4 + m * 12}px"><input type="checkbox"${o.visible ? ' checked' : ''} aria-label="Látható"><span>${ikon} ${esc(o.name || o.type)}</span></div>`);
    if (!o.isBone) o.children.forEach(c => jar(c, m + 1)); })(modell, 0);
  $('#fa').innerHTML = sorok.join(''); $('#faDb').textContent = db + ' elem';
}
$('#fa').onchange = e => { const o = modell?.getObjectByProperty('uuid', e.target.closest('[data-u]')?.dataset.u); if (o) { o.visible = e.target.checked; adatok(); } };
$('#fa').onclick = e => { const r = e.target.closest('[data-u]'); if (!r || e.target.matches('input')) return; const o = modell.getObjectByProperty('uuid', r.dataset.u);
  $$('#fa div').forEach(d => d.classList.toggle('kij', d === r && !d.classList.contains('kij'))); if (kijeloles) { scene.remove(kijeloles); kijeloles = null; }
  if (r.classList.contains('kij')) { kijeloles = new THREE.BoxHelper(o, 0x3aa7ff); scene.add(kijeloles); } };

/* ================= átalakítás ================= */
const TENG = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
$$('[data-r]').forEach(b => b.onclick = () => { if (!modell) return; const c0 = box().getCenter(new THREE.Vector3());
  tarto.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(TENG[b.dataset.r], Math.PI / 2)); tarto.updateMatrixWorld(true);
  const c1 = box().getCenter(new THREE.Vector3()); tarto.position.x += c0.x - c1.x; tarto.position.z += c0.z - c1.z; talajra(); helyre(); kamera(); });
function kozepre() { const c = box().getCenter(new THREE.Vector3()); tarto.position.sub(c); tarto.updateMatrixWorld(true); }
function talajra() { tarto.updateMatrixWorld(true); const b = box(); tarto.position.y -= b.min.y; tarto.updateMatrixWorld(true); }
$('#kozep').onclick = () => { if (!modell) return; kozepre(); talajra(); helyre(); kamera(); };
$('#talaj').onclick = () => { if (!modell) return; talajra(); helyre(); };
$('#tukor').onclick = () => { if (!modell) return; tarto.scale.x *= -1; helyre(); };
$('#alkalmaz').onclick = () => {
  if (!modell) return; const s = box().getSize(new THREE.Vector3()), k = +$('#forras').value * +$('#egys').value, cel = parseFloat($('#celMeret').value), sz = parseFloat($('#szorzo').value);
  const f = cel > 0 ? cel / (Math.max(s.x, s.y, s.z) * k) : sz > 0 ? sz : 1; tarto.scale.multiplyScalar(f); $('#celMeret').value = ''; $('#szorzo').value = 1; talajra(); helyre(); kamera();
};
$('#visszaall').onclick = () => { if (!modell) return; tarto.position.set(0, 0, 0); tarto.rotation.set(0, 0, 0); tarto.scale.set(1, 1, 1); helyre(); kamera(); };

/* ================= mérés ================= */
const ray = new THREE.Raycaster(), pontok = [], jelek = new THREE.Group(); scene.add(jelek);
let le = null;
renderer.domElement.addEventListener('pointerdown', e => { le = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!gomb('meres') || !modell || !le || Math.hypot(e.clientX - le[0], e.clientY - le[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
  const t = ray.intersectObject(tarto, true).find(x => x.object.visible); if (!t) return;
  if (pontok.length >= 2) meresTorol(true);
  pontok.push(t.point.clone()); const rr = box().getSize(new THREE.Vector3()).length() * 0.006;
  const g = new THREE.Mesh(new THREE.SphereGeometry(rr, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe8b656, depthTest: false })); g.renderOrder = 999; g.position.copy(t.point); jelek.add(g);
  if (pontok.length === 2) {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pontok), new THREE.LineBasicMaterial({ color: 0xe8b656, depthTest: false })); l.renderOrder = 998; jelek.add(l);
    const k = +$('#forras').value * +$('#egys').value, e2 = $('#egys').selectedOptions[0].text, d = pontok[0].distanceTo(pontok[1]) * k, dv = pontok[1].clone().sub(pontok[0]).multiplyScalar(k);
    $('#meresKi').innerHTML = `Távolság: <b>${ft(d, d < 10 ? 2 : 1)} ${e2}</b> <span class="kis">ΔX ${ft(Math.abs(dv.x), 1)} · ΔY ${ft(Math.abs(dv.y), 1)} · ΔZ ${ft(Math.abs(dv.z), 1)}</span>`;
  } else $('#meresKi').textContent = 'Még egy pont…';
});
function meresTorol(marad) { pontok.length = 0; jelek.children.slice().forEach(c => { jelek.remove(c); c.geometry.dispose(); }); if (!marad) $('#meresKi').hidden = true; }

/* ================= export ================= */
const fajlnev = x => (nev || 'modell').replace(/[^\p{L}\d _.-]/gu, '').trim() + '.' + x;
$$('[data-x]').forEach(b => b.onclick = async () => {
  const x = b.dataset.x;
  if (x === 'png') { const seged = [racs, tengely, doboz, jelek, kijeloles].filter(Boolean), lat = seged.map(o => o.visible); seged.forEach(o => o.visible = false); renderer.render(scene, camera);
    renderer.domElement.toBlob(bl => { letolt(bl, fajlnev('png')); seged.forEach((o, i) => o.visible = lat[i]); }); return; }
  if (!modell) return toast('Előbb nyiss meg egy modellt');
  const mod = $('#anyag').value; if (mod !== 'eredeti') { $('#anyag').value = 'eredeti'; anyagMod(); }
  b.disabled = true;
  try {
    if (x === 'glb' || x === 'gltf') { const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js?v=202612091541');
      const r = await new GLTFExporter().parseAsync(tarto, { binary: x === 'glb', animations: klipek, onlyVisible: true });
      letolt(new Blob([x === 'glb' ? r : JSON.stringify(r)], { type: x === 'glb' ? 'model/gltf-binary' : 'model/gltf+json' }), fajlnev(x)); }
    if (x === 'obj') { const { OBJExporter } = await import('three/addons/exporters/OBJExporter.js?v=202612091541'); letolt(new Blob([new OBJExporter().parse(tarto)], { type: 'text/plain' }), fajlnev('obj')); }
    if (x === 'stl') { const { STLExporter } = await import('three/addons/exporters/STLExporter.js?v=202612091541'); letolt(new Blob([new STLExporter().parse(tarto, { binary: true })], { type: 'model/stl' }), fajlnev('stl')); }
    if (x === 'ply') { const { PLYExporter } = await import('three/addons/exporters/PLYExporter.js?v=202612091541'); const r = await new Promise(ok => new PLYExporter().parse(tarto, ok, { binary: true })); letolt(new Blob([r]), fajlnev('ply')); }
    toast('Exportálva: ' + fajlnev(x));
  } catch (err) { console.error(err); toast('Az exportálás nem sikerült: ' + (err?.message || err)); }
  finally { b.disabled = false; if (mod !== 'eredeti') { $('#anyag').value = mod; anyagMod(); } }
});

/* ================= minta: HGWS locsolófej ================= */
$('#minta').onclick = () => {
  const g = new THREE.Group(); g.name = 'HGWS locsolófej';
  const arany = new THREE.MeshStandardMaterial({ color: 0xe8b656, metalness: 0.9, roughness: 0.28 }), fekete = new THREE.MeshStandardMaterial({ color: 0x1b2233, roughness: 0.6 }), kek = new THREE.MeshStandardMaterial({ color: 0x3aa7ff, roughness: 0.2, metalness: 0.1 });
  const add = (geo, mat, nev, f) => { const m = new THREE.Mesh(geo, mat); m.name = nev; f?.(m); g.add(m); return m; };
  add(new THREE.CylinderGeometry(22, 26, 70, 48), fekete, 'Ház', m => m.position.y = 35);
  add(new THREE.CylinderGeometry(24, 24, 8, 48), arany, 'Gyűrű', m => m.position.y = 72);
  const fej = new THREE.Group(); fej.name = 'Forgófej'; fej.position.y = 76; g.add(fej);
  const f1 = new THREE.Mesh(new THREE.CylinderGeometry(14, 18, 26, 32), arany); f1.name = 'Fejtest'; f1.position.y = 13; fej.add(f1);
  const cso = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 40, 20), arany); cso.name = 'Fúvóka'; cso.rotation.z = -1.15; cso.position.set(22, 26, 0); fej.add(cso);
  const viz = new THREE.Mesh(new THREE.SphereGeometry(5.5, 20, 14), kek); viz.name = 'Fúvókavég'; viz.position.set(39, 34, 0); fej.add(viz);
  add(new THREE.TorusGeometry(22, 2.4, 12, 48), arany, 'Tömítés', m => { m.rotation.x = Math.PI / 2; m.position.y = 4; });
  g.traverse(o => { if (o.isMesh) o.updateMatrix(); });
  const clip = new THREE.AnimationClip('Forgás', 4, [new THREE.QuaternionKeyframeTrack('Forgófej.quaternion', [0, 1, 2, 3, 4],
    [0, 1, 2, 3, 4].flatMap(i => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * Math.PI / 2).toArray()))]);
  beallit(g, [clip], 'HGWS locsolófej.glb'); $('#forras').value = '0.001'; $('#egys').value = '1000'; meretKiir();
};
