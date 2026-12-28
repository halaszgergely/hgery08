/* 🐱 A Hydra megjelenített alakja: VRM (VTuber-féle) catgirl, váltható ruhákkal.
   Modell: CC0-s VRoid-mintákból összerakva (tools/hydra/karakter.py), a ruhák: tools/hydra/ruhak.py.
   A three.js + three-vrm (MIT) egy csomagban: karakter/vrm.js. Minden csak akkor töltődik le, amikor bekapcsolják. */
const V = new URL(import.meta.url).search, UT = f => new URL('karakter/' + f, import.meta.url).href + V;
export const RUHAK = [['garma', 'Garma katona'], ['disz', 'Díszegyenruha'], ['tenger', 'Tengeri ruha'], ['ej', 'Csillagos éj'], ['unnep', 'Ünnepi'], ['locsolo', 'HGWS locsolós']];
const CIPO = { garma: '#2a2a30', disz: '#26262c', tenger: '#6db7ee', ej: '#2b3270', unnep: '#8f1622', locsolo: '#4f9f6c' };
const KATONA = new Set(['garma', 'disz']);

export async function indit(vaszon, o = {}) {
  const { THREE, GLTFLoader, VRMLoaderPlugin, VRMUtils } = await import(UT('vrm.js'));
  const l = new GLTFLoader(); l.register(p => new VRMLoaderPlugin(p));
  const g = await l.loadAsync(UT('hydra.vrm'), e => o.prog?.(e.total ? e.loaded / e.total : 0)), vrm = g.userData.vrm;
  VRMUtils.rotateVRM0(vrm);
  const r = new THREE.WebGLRenderer({ canvas: vaszon, alpha: true, antialias: true, preserveDrawingBuffer: !!o.teszt }); r.setClearColor(0, 0);
  const szin = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20); szin.add(vrm.scene);
  const fo = new THREE.DirectionalLight(0xfff4ea, 2.6); fo.position.set(.8, 1.6, 2); szin.add(fo, new THREE.AmbientLight(0xbfd4ff, .55));
  const nyers = n => vrm.humanoid.getRawBoneNode(n), cs = n => vrm.humanoid.getNormalizedBoneNode(n), fej = nyers('head');
  const nez = new THREE.Object3D(); szin.add(nez); nez.position.set(0, 1.4, 3); vrm.lookAt.target = nez;
  const anyag = {}; vrm.scene.traverse(m => { if (!m.isMesh) return; m.frustumCulled = false; for (const a of [].concat(m.material)) { const n = a.name || ''; for (const [k, x] of [['ruha', 'Tops_01_CLOTH'], ['cipo', 'Shoes_01_CLOTH'], ['test', 'Body_00_SKIN']]) if (n.includes(x)) (anyag[k] ||= new Set()).add(a); } });

  /* ---------- farok: a csípőről induló, hullámzó cső ---------- */
  const FK = 26, FS = 10, farok = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshToonMaterial({ vertexColors: true }));
  { const n = (FK + 1) * (FS + 1), ix = [], sz = new Float32Array(n * 3), a = new THREE.Color('#6fd3f8'), b = new THREE.Color('#3a63cf'), f = new THREE.Color('#eaf9ff'), t = new THREE.Color();
    for (let i = 0; i <= FK; i++) for (let j = 0; j <= FS; j++) { const u = i / FK; t.copy(a).lerp(b, Math.min(1, u * 1.15)); if (u > .82) t.lerp(f, Math.min(1, (u - .82) * 14)); t.toArray(sz, (i * (FS + 1) + j) * 3); if (i < FK && j < FS) { const k = i * (FS + 1) + j; ix.push(k, k + FS + 1, k + 1, k + 1, k + FS + 1, k + FS + 2); } }
    farok.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); farok.geometry.setAttribute('color', new THREE.BufferAttribute(sz, 3)); farok.geometry.setIndex(ix); farok.material.side = THREE.DoubleSide; farok.frustumCulled = false; nyers('hips').add(farok); }
  let borzol = 0;   // felborzolt farok (0..1)
  const fP = [], fv = new THREE.Vector3(), fT = new THREE.Vector3(), fA = new THREE.Vector3(), fB = new THREE.Vector3(), UP = new THREE.Vector3(1, 0, .2).normalize();
  function farokRajz(t, kedv) {
    const p = farok.geometry.attributes.position, L = .74 / FK; let sz = -1.05, yaw = .55; fv.set(0, .055, .085); fP.length = 0; fP.push(fv.clone());
    for (let i = 1; i <= FK; i++) { const u = i / FK; sz += (u < .4 ? .105 : u < .75 ? .07 : -.135) + .018 * Math.sin(t * 1.7 - u * 4); yaw += (u < .5 ? .035 : -.03) + (.02 + .035 * kedv) * Math.sin(t * (1.3 + kedv * 2.2) - u * 3.2) * u; fv.x += L * Math.cos(sz) * Math.sin(yaw); fv.y += L * Math.sin(sz); fv.z += L * Math.cos(sz) * Math.cos(yaw); fP.push(fv.clone()); }
    for (let i = 0; i <= FK; i++) { fT.copy(fP[Math.min(FK, i + 1)]).sub(fP[Math.max(0, i - 1)]).normalize(); fA.crossVectors(fT, UP).normalize(); fB.crossVectors(fT, fA); const u = i / FK, R = (.013 + .015 * Math.sin(Math.PI * Math.min(1, u * .72 + .16))) * (1 + .9 * borzol * Math.sin(Math.PI * Math.min(1, u * 1.05))) * (u > .9 ? Math.sqrt(Math.max(0, 1 - ((u - .9) / .1) ** 2)) : 1);
      for (let j = 0; j <= FS; j++) { const q = j / FS * Math.PI * 2, x = Math.cos(q) * R, y = Math.sin(q) * R; p.setXYZ(i * (FS + 1) + j, fP[i].x + fA.x * x + fB.x * y, fP[i].y + fA.y * x + fB.y * y, fP[i].z + fA.z * x + fB.z * y); } }
    p.needsUpdate = true; farok.geometry.computeVertexNormals();
  }

  /* ---------- fejfedők (a fejcsonton; az arc a −z irányba néz) ---------- */
  const kellek = new THREE.Group(); fej.add(kellek);
  const M = (c, s = 40, sp = '#ffffff', e = 0) => new THREE.MeshPhongMaterial({ color: c, shininess: s, specular: sp, emissive: c, emissiveIntensity: e });
  const hal = (geo, a, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, a); m.position.set(x, y, z); return m; };
  const arany = () => M('#e2b04a', 90, '#fff2c0', .22), felgomb = (R, k = 1) => new THREE.SphereGeometry(R, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2 * k);
  function cimer(R) {   // kitalált Garma-címer: vízcsepp három hidrafejjel
    const c = new THREE.Group(), a = arany(); a.side = THREE.DoubleSide;
    for (const [k, h] of [[-1, 0], [0, .2], [1, 0]]) { const u = new THREE.CatmullRomCurve3([[0, -.45], [k * .12, 0], [k * .62, .35], [k * .5, .75 + h], [k * .78, .8 + h]].map(([x, y]) => new THREE.Vector3(x * R, y * R, 0))); c.add(hal(new THREE.TubeGeometry(u, 18, R * .11, 8), a)); const f = hal(new THREE.SphereGeometry(R * .19, 10, 8), a, k * .8 * R, (.8 + h) * R); f.scale.set(1.35, .85, .8); c.add(f); }
    const cs2 = new THREE.LatheGeometry([[0, -.95], [.34, -.72], [.42, -.45], [.28, -.12], [0, .32]].map(([x, y]) => new THREE.Vector2(x * R, y * R)), 16); const d = hal(cs2, M('#59c8ff', 120, '#ffffff', .35), 0, 0, -R * .12); d.scale.z = .5; c.add(d); return c;
  }
  const FEJ = {
    garma() {   // tüskés sisak
      const s = new THREE.Group(), f = M('#1d1f26', 110, '#c9d6ff'), a = arany(); s.add(Object.assign(hal(felgomb(1), f), {})); s.children[0].scale.set(.122, .118, .136);
      const pe = hal(new THREE.TorusGeometry(1, .035, 8, 48), a); pe.rotation.x = Math.PI / 2; pe.scale.set(.123, .137, .1); s.add(pe);
      const el = new THREE.Shape(); el.moveTo(-.108, -.01); el.bezierCurveTo(-.09, .135, .09, .135, .108, -.01); el.quadraticCurveTo(0, .075, -.108, -.01); const er = hal(new THREE.ExtrudeGeometry(el, { depth: .004, bevelEnabled: false }), f, 0, .004, -.085); er.rotation.x = -Math.PI / 2 - .28; er.scale.y = 1.05; s.add(er);
      s.add(hal(new THREE.CylinderGeometry(.03, .036, .012, 24), a, 0, .119, 0), hal(new THREE.SphereGeometry(.0165, 16, 12), a, 0, .13, 0), hal(new THREE.ConeGeometry(.0105, .085, 20), a, 0, .178, 0));
      const c = cimer(.034); c.position.set(0, .046, -.131); c.rotation.x = .42; c.rotation.y = Math.PI; s.add(c); s.position.set(0, .152, .012); s.rotation.x = .1; return s;
    },
    disz() {   // tányérsapka
      const s = new THREE.Group(), k = M('#23407f', 18, '#7f9fe0', .12), p = M('#b3202b', 14, '#ff9090', .12);
      s.add(hal(new THREE.LatheGeometry([[0, .066], [.09, .070], [.140, .060], [.148, .050], [.122, .030], [.116, .026]].map(([x, y]) => new THREE.Vector2(x, y)), 48), k), hal(new THREE.CylinderGeometry(.117, .119, .036, 48, 1, true), p, 0, .010, 0)); s.children[0].material.side = THREE.DoubleSide; p.side = THREE.DoubleSide;
      for (const y of [.029, -.008]) { const t = hal(new THREE.TorusGeometry(.119, .0028, 8, 48), arany(), 0, y, 0); t.rotation.x = Math.PI / 2; s.add(t); }
      const el = new THREE.Shape(); el.moveTo(-.104, -.01); el.bezierCurveTo(-.09, .135, .09, .135, .104, -.01); el.quadraticCurveTo(0, .075, -.104, -.01); const er = hal(new THREE.ExtrudeGeometry(el, { depth: .004, bevelEnabled: false }), M('#15161b', 120, '#dfe6ff'), 0, -.004, -.07); er.rotation.x = -Math.PI / 2 - .42; s.add(er);
      const c = cimer(.026); c.position.set(0, .034, -.126); c.rotation.y = Math.PI; s.add(c); s.scale.setScalar(1.06); s.position.set(0, .160, .006); s.rotation.set(.12, 0, -.07); return s;
    },
    ej() {   // hold-csat csillaggal
      const s = new THREE.Group(), a = arany(), h = new THREE.Shape(); h.absarc(0, 0, .026, .6, Math.PI * 2 - .6, false); h.absarc(.012, 0, .0185, Math.PI * 2 - .9, .9, true); s.add(hal(new THREE.ExtrudeGeometry(h, { depth: .004, bevelSize: .001, bevelThickness: .001 }), a)); const cs2 = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 + Math.PI / 2, R = i % 2 ? .005 : .0115; cs2[i ? 'lineTo' : 'moveTo'](Math.cos(q) * R + .014, Math.sin(q) * R); } s.add(hal(new THREE.ExtrudeGeometry(cs2, { depth: .004, bevelEnabled: false }), M('#fff6d8', 60, '#ffffff', .5))); s.position.set(-.088, .165, -.088); s.rotation.set(0, Math.PI + .72, .2); return s;
    },
    unnep() {   // mikulássapka
      const s = new THREE.Group(), p = M('#c4202f', 8, '#ff8080', .15), f = M('#fffdfa', 4, '#ffffff', .25), u = new THREE.CatmullRomCurve3([[0, 0, 0], [0, .075, .008], [.028, .135, .02], [.085, .158, .035], [.135, .115, .045]].map(x => new THREE.Vector3(...x))), geo = new THREE.TubeGeometry(u, 30, 1, 28), q = geo.attributes.position, n = geo.attributes.normal;
      for (let i = 0; i <= 30; i++) { const c = u.getPointAt(i / 30), R = .118 * (1 - i / 30) ** .8 + .006; for (let j = 0; j <= 28; j++) { const k = i * 29 + j; q.setXYZ(k, c.x + n.getX(k) * R, c.y + n.getY(k) * R, c.z + n.getZ(k) * R); } } geo.computeVertexNormals(); p.side = THREE.DoubleSide; s.add(hal(geo, p));
      const sz = hal(new THREE.TorusGeometry(.116, .021, 14, 48), f, 0, .002, 0); sz.rotation.x = Math.PI / 2; s.add(sz, hal(new THREE.SphereGeometry(.026, 20, 14), f, .142, .1, .046)); s.position.set(0, .172, .008); s.rotation.x = .12; return s;
    },
    locsolo() {   // szalmakalap
      const s = new THREE.Group(), a = M('#e9c877', 8, '#fff0c0', .38); a.side = THREE.DoubleSide; s.add(hal(new THREE.LatheGeometry([[0, .078], [.06, .076], [.098, .058], [.114, .012], [.120, 0], [.165, -.010], [.215, -.004], [.219, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 56), a), hal(new THREE.CylinderGeometry(.1125, .119, .024, 48, 1, true), M('#3f86d8', 10, '#ffffff', .15), 0, .018, 0));
      const cs2 = hal(new THREE.LatheGeometry([[0, -.02], [.012, -.015], [.0145, -.006], [.009, .008], [0, .024]].map(([x, y]) => new THREE.Vector2(x, y)), 18), M('#59c8ff', 120, '#ffffff', .4), .03, .02, -.114); s.add(cs2); s.position.set(0, .152, .012); s.rotation.x = .13; return s;
    },
  };
  const tl = new THREE.TextureLoader(), tar = new Map();
  const kep = n => { if (!tar.has(n)) tar.set(n, tl.loadAsync(UT(n + '.webp')).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }).catch(e => { tar.delete(n); throw e; })); return tar.get(n); };
  let ruhaMost = '';
  async function ruha(id) {
    if (!RUHAK.some(x => x[0] === id)) id = 'garma'; if (id === ruhaMost) return; ruhaMost = id;
    const [a, b] = await Promise.all([kep('ruha-' + id), kep('test-' + id)]); if (ruhaMost !== id) return;
    for (const [k, t] of [['ruha', a], ['test', b]]) for (const m of anyag[k] || []) { m.map = t; m.shadeMultiplyTexture = t; if (k === 'ruha') { m.alphaTest = .5; if (m.isMToonMaterial && m.color) m.color.set('#ffffff'); } m.needsUpdate = true; }
    for (const m of anyag.cipo || []) { const c = new THREE.Color(CIPO[id]); m.color?.copy(c); m.shadeColorFactor?.copy(c).multiplyScalar(.6); m.needsUpdate = true; }
    kellek.traverse(x => { x.geometry?.dispose(); x.material?.dispose?.(); }); kellek.clear(); const f = FEJ[id]?.(); if (f) kellek.add(f);
  }

  /* ---------- tartások ---------- */
  const T = {   // csont: [x, y, z]; az itt nem szereplők alaphelyzetben
    alap: { leftUpperArm: [.06, 0, 1.22], rightUpperArm: [.06, 0, -1.22], leftLowerArm: [0, -.25, 0], rightLowerArm: [0, .25, 0] },
    gondol: { leftUpperArm: [.06, 0, 1.22], leftLowerArm: [0, -.35, 0], rightUpperArm: [.3, .62, -1.05], rightLowerArm: [0, 2.28, .25], rightHand: [0, .25, .2], head: [.02, .12, .13], neck: [0, .06, .04] },
    beszel: { leftUpperArm: [.1, -.15, 1.12], rightUpperArm: [.1, .2, -1.1], leftLowerArm: [0, -.85, 0], rightLowerArm: [0, 1.05, 0], rightHand: [.2, 0, 0] },
    tiszteleg: { leftUpperArm: [.05, 0, 1.3], leftLowerArm: [0, -.1, 0], rightUpperArm: [-.308, .253, .101], rightLowerArm: [-.593, .738, 2.375], rightHand: [.879, -.012, -.147], head: [.02, 0, 0], chest: [.04, 0, 0] },
    integet: { leftUpperArm: [.06, 0, 1.22], leftLowerArm: [0, -.25, 0], rightUpperArm: [0, .35, -.95], rightLowerArm: [0, .35, 2.3], head: [0, 0, -.1] },
  };
  // moggolás: „pszt” ujj a szájon → végighúzza az állvonalán → felszegett állal, összeszűkített szemmel néz
  const MA = { leftUpperArm: [.06, 0, 1.24], leftLowerArm: [0, -.2, 0], chest: [-.02, 0, 0] };
  Object.assign(T, {
    pszt: { ...MA, neck: [.05, 0, 0], head: [.1, 0, 0], rightUpperArm: [.172, 1.401, -.765], rightLowerArm: [.193, 2.306, .42], rightHand: [-.358, .113, .497] },
    all1: { ...MA, neck: [.06, .12, 0], head: [.14, .38, .04], rightUpperArm: [-.121, 1.471, -.45], rightLowerArm: [.111, 2.594, .431], rightHand: [-.131, .341, .331] },
    all2: { ...MA, neck: [.06, .12, 0], head: [.14, .38, .04], rightUpperArm: [-.212, 1.343, -.666], rightLowerArm: [-.108, 2.458, .514], rightHand: [.324, .235, -.217] },
    hideg: { ...MA, neck: [.08, -.12, 0], head: [.16, -.3, -.05], rightUpperArm: [.06, 0, -1.24], rightLowerArm: [0, .2, 0] },
    /* megsértődött: csípőre tett kéz, elfordul */
    dacos: { leftUpperArm: [-.505, .026, .508], rightUpperArm: [-.505, -.026, -.508], leftLowerArm: [-.587, -1.906, .023], rightLowerArm: [-.587, 1.906, -.023], leftHand: [.573, -.266, -.074], rightHand: [.573, .266, .074], neck: [.05, .2, 0], head: [.1, .42, .04], chest: [-.03, .06, 0] },
  }); T.mogg = T.pszt;
  const MOGG = 7.4, vegy = (a, b, u) => Object.fromEntries(Object.keys(a).map(k => [k, a[k].map((x, i) => x + ((b[k] || a[k])[i] - x) * u)]));
  const moggT = m => m < 1.9 ? T.pszt : m < 2.7 ? T.all1 : m < 4.5 ? vegy(T.all1, T.all2, (m - 2.7) / 1.8) : m < 5 ? T.all2 : T.hideg;
  const HUV = [cs('leftThumbMetacarpal') || cs('leftThumbProximal'), cs('rightThumbMetacarpal') || cs('rightThumbProximal')];
  const CSONT = ['head', 'neck', 'chest', 'spine', 'hips', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand'], most = Object.fromEntries(CSONT.map(c => [c, [...(T.alap[c] || [0, 0, 0])]]));
  const UJJ = []; for (const s of ['left', 'right']) for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const p of ['Proximal', 'Intermediate', 'Distal']) UJJ.push([cs(s + f + p), s === 'left' ? 1 : -1, f]);
  const fulL = vrm.scene.getObjectByName('Ful_L'), fulR = vrm.scene.getObjectByName('Ful_R'), fL0 = fulL?.quaternion.clone(), fR0 = fulR?.quaternion.clone(), qe = new THREE.Quaternion(), eu = new THREE.Euler();
  const FL = .55, E = {}, em = vrm.expressionManager; let all = 'alap', mozd = null, mozdVeg = 0, mozdKezd = 0, kovMogg = 12, erz = '', erzVeg = 0, pisl = 2, pislT = -1, rezz = 3, sim = 0, simX = 0, simIdo = 0, ravasz = 0, merg = 0, bokN = 0, bokT = -9, fulT = -9, fulK = 0, dacIr = 1, szajFn = null, mx = 0, my = 0, tx = 0, ty = 0;
  const simit = (a, b, dt, s) => a + (b - a) * (1 - Math.exp(-dt * s));
  const kif = (n, v, dt, s = 12) => { E[n] = simit(E[n] || 0, v, dt, s); em.setValue(n, E[n]); };
  /* pír az arcon (simogatásnál) */
  const pirT = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = (i % n) / (n - 1) * 2 - 1, y = Math.floor(i / n) / (n - 1) * 2 - 1, r = Math.max(0, 1 - Math.hypot(x, y)); d.set([255, 92, 128, 255 * Math.min(1, r * r * (3 - 2 * r) * 1.1)], i * 4); } const t = new THREE.DataTexture(d, n, n); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })();
  const pir = new THREE.MeshBasicMaterial({ map: pirT, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const k of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.05, .03), pir); m.position.set(k * .049, .032, -.088); m.rotation.y = k * .52; m.renderOrder = 5; fej.add(m); }
  const lok = { a: 0, va: 0, b: 0, vb: 0 };   // a bökés lökése: oldalra (a) és hátra (b), visszarugózik
  function lep(t, dt) {
    for (let k = 0; k < 2; k++) { const h = dt / 2; lok.va += (-190 * lok.a - 11 * lok.va) * h; lok.a += lok.va * h; lok.vb += (-190 * lok.b - 11 * lok.vb) * h; lok.b += lok.vb * h; }
    borzol = Math.max(0, borzol - dt * .45); if (sim > .6) bokN = 0;
    sim = Math.max(0, sim - dt * .75); simIdo = sim > .15 ? simIdo + dt : Math.max(0, simIdo - dt * 2); const S = Math.min(1, sim * 1.6);
    if (mozd && t > mozdVeg) mozd = null; if (erz && t > erzVeg) erz = '';
    if (all !== 'alap' || mozd || sim > 0 || erz) kovMogg = Math.max(kovMogg, t + 9); else if (t > kovMogg) { kovMogg = t + 28 + Math.random() * 30; api.mozdul('mogg'); }   // tétlenül néha moggol
    const MG = mozd === 'mogg';
    const sz = all === 'beszel' && szajFn ? szajFn() : null, hang = sz ? Math.min(1, sz.aa + sz.ih + sz.ou + sz.ee + sz.oh) : 0, P = MG ? moggT(t - mozdKezd) : T[mozd || all] || T.alap;
    for (const c of CSONT) { const cel = P[c] || [0, 0, 0], m = most[c]; for (let i = 0; i < 3; i++) m[i] = simit(m[i], cel[i], dt, MG ? 8 : mozd ? 13 : 5); }
    const l = Math.sin(t * 1.55), b = cs('chest'), be = all === 'beszel' && !mozd ? 1 : 0; mx = simit(mx, tx, dt, 4); my = simit(my, ty, dt, 4);
    const R = (c, x = 0, y = 0, z = 0) => { const m = most[c]; cs(c)?.rotation.set(m[0] + x, m[1] + y, m[2] + z); };
    R('hips', 0, .03 * Math.sin(t * .5), .012 * Math.sin(t * .8)); R('spine', .012 * l + lok.b * .35, lok.a * .15, -.012 * Math.sin(t * .8) + lok.a * .3); R('chest', .016 * l + lok.b * .35, .02 * Math.sin(t * .6 + 1) + lok.a * .2, lok.a * .25);
    const TI = mozd === 'tiszteleg' ? .15 : MG ? .08 : mozd === 'dacos' ? .1 : 1;   // tisztelgésnél mozdulatlan, előre néz
    R('neck', -my * .12 * TI, mx * .2 * TI); R('head', -my * .18 * TI + .02 * Math.sin(t * .9) + hang * .035 * be - S * (.13 + .02 * Math.sin(t * 5)) + lok.b, lok.a * .5 + (mx * .32 + .04 * Math.sin(t * .43)) * (1 - S * .8) * TI,  lok.a + .035 * Math.sin(t * .67) + be * .05 * Math.sin(t * 1.3) + S * (simX * .2 + .035 * Math.sin(t * 3.2)));
    kellek.position.y = -.006 * S * (1 + Math.sin(t * 9)); pir.opacity = simit(pir.opacity, S ? Math.min(.8, .25 + simIdo * .3) * S : 0, dt, 4);
    R('leftUpperArm', 0, 0, .015 * l); R('rightUpperArm', 0, 0, -.015 * l * TI + be * .03 * Math.sin(t * 2.1)); R('leftLowerArm', 0, be * (-.14 * Math.sin(t * 1.9)), 0); R('rightLowerArm', 0, be * .2 * Math.sin(t * 2.3 + 1), mozd === 'integet' ? .32 * Math.sin(t * 9) : 0); R('leftHand'); R('rightHand', 0, 0, be * .12 * Math.sin(t * 2.6));
    const okol = P === T.gondol ? 1.05 : P === T.integet ? .04 : .32; for (const [n, s, f] of UJJ) if (n) { const fesz = P === T.tiszteleg && s < 0; n.rotation.y = simit(n.rotation.y, fesz && n === cs('right' + f + 'Proximal') ? { Index: -.13, Middle: -.05, Ring: .05, Little: .14 }[f] : 0, dt, 8); n.rotation.z = simit(n.rotation.z, s * (MG && s < 0 && P !== T.hideg ? (f === 'Index' ? .06 : 1.25) : P === T.tiszteleg && s < 0 ? 0 : P === T.gondol && s < 0 && f === 'Index' ? .2 : okol), dt, MG ? 9 : 6); }
    HUV.forEach((h, i) => { if (h) h.rotation.y = simit(h.rotation.y, i && P === T.tiszteleg ? -.62 : i && MG && P !== T.hideg ? -.5 : 0, dt, 8); });
    // fülrezzenés
    if (t > rezz) rezz = t + 2.5 + Math.random() * 5; const fr = rezz - t < .28 ? Math.sin((rezz - t) * 45) * .16 : 0, fg = (all === 'gondol' ? .12 * Math.sin(t * 2.2) : 0), fb = t - fulT < .5 ? Math.sin((t - fulT) * 42) * .5 * (1 - (t - fulT) * 2) : 0, MF = Math.max(S, merg * .8);
    if (fulL) { fulL.quaternion.copy(fL0).multiply(qe.setFromEuler(eu.set(.35 * MF, 0, fr * (1 - S) + fg + FL * MF + (fulK > 0 ? fb : 0)))); fulR.quaternion.copy(fR0).multiply(qe.setFromEuler(eu.set(.35 * MF, 0, fg - FL * MF + (fulK < 0 ? fb : 0)))); }
    // arc: pislogás, érzelem, száj
    if (t > pisl) { pislT = t; pisl = t + 2 + Math.random() * 3.5; } const pp = t - pislT, cs2 = erz === 'happy' ? 0 : pp < .07 ? pp / .07 : pp < .17 ? 1 - (pp - .07) / .1 : 0; ravasz = simit(ravasz, MG ? 1 : 0, dt, 5); em.setValue('blink', erz === 'happy' ? 0 : Math.min(1, Math.max(0, cs2, S, ravasz * .12))); merg = simit(merg, erz === 'angry' || mozd === 'dacos' ? 1 : 0, dt, 9); em.setValue('angry', Math.max(ravasz * .85, merg * .9));
    kif('happy', erz === 'happy' ? .85 : MG ? .14 : 0, dt, 8); kif('relaxed', erz === 'happy' || erz === 'surprised' || erz === 'angry' || mozd === 'dacos' || MG ? 0 : S > .1 ? .75 : all === 'gondol' ? 0 : .22, dt, 5); kif('sad', erz === 'sad' ? .7 : 0, dt, 6); kif('Surprised', erz === 'surprised' ? .8 : 0, dt, 9);
    for (const n of ['aa', 'ih', 'ou', 'ee', 'oh']) kif(n, sz ? sz[n] * .85 : n === 'ou' && merg > .3 ? .3 : 0, dt, 28);
    nez.position.set((mozd === 'dacos' ? 1.8 * dacIr : 0) + mx * 1.6 * (MG ? .2 : 1) + (all === 'gondol' && !mozd ? -1.3 : 0), 1.42 - my * 1.1 + (all === 'gondol' && !mozd ? .9 : 0), 2.6);
    farokRajz(t, S > .2 || erz === 'happy' || mozd ? 1 : be ? .5 : 0); vrm.update(dt);
  }
  /* ---------- kép ---------- */
  let kesz = false, fut = true, tav = o.tav || 'fel', t0 = performance.now(), ido = 0, kov = 0;
  function meret() {
    const w = vaszon.clientWidth || 300, h = vaszon.clientHeight || 420; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(w, h, false); cam.aspect = w / h;
    const [y0, y1] = tav === 'arc' ? [1.2, 1.80] : tav === 'egesz' ? [-.03, 1.84] : [.76, 1.82], m = Math.max(y1 - y0, (tav === 'arc' ? .5 : .86) / cam.aspect), k = (y0 + y1) / 2 + (m - (y1 - y0)) * (tav === 'arc' ? 0 : -.5); cam.position.set(0, k + .04, m / 2 / Math.tan(cam.fov * Math.PI / 360)); cam.lookAt(0, k, 0); cam.updateProjectionMatrix();
  }
  const fp = new THREE.Vector3(), fejHely = () => { fp.setFromMatrixPosition(fej.matrixWorld); fp.y += tav === 'arc' ? .33 : .38; fp.project(cam); return { x: (fp.x + 1) / 2, y: (1 - fp.y) / 2 }; };   // a feje teteje a képen (0..1)
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { meret(); if (kesz) r.render(szin, cam); }) : null; ro?.observe(vaszon);
  const eger = e => { const b = vaszon.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / (innerWidth * .5))); ty = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height * .3) / (innerHeight * .5))); }; addEventListener('pointermove', eger, { passive: true });
  function kor(ms) {
    if (!fut) return; requestAnimationFrame(kor); if (document.hidden || !vaszon.clientWidth || ms < kov) return; kov = ms + (all === 'gondol' ? 45 : 28);   // gondolkodás közben ritkábban rajzol (a videókártya a modellé)
    const dt = Math.min(.05, (ms - t0) / 1000); t0 = ms; ido += dt; lep(ido, dt); r.render(szin, cam);
  }
  await ruha(o.ruha || 'garma'); meret(); lep(0, 0); szin.updateMatrixWorld(true); vrm.springBoneManager?.reset(); lep(0, 0); r.render(szin, cam); kesz = true; if (!o.teszt) requestAnimationFrame(kor);
  const api = {
    ruha: async id => { await ruha(id); if (kesz) api.mozdul('koszon'); },
    fejHely,
    /* melyik részén van a kép (x, y: 0..1) pontja: ful, sapka, fej, farok, test vagy '' */
    zona(x, y) {
      const k = cam.aspect, pr = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2, (1 - p.y) / 2]; }, tav2 = ([a, b]) => Math.hypot(x - a, (y - b) / k); fp.setFromMatrixPosition(fej.matrixWorld);
      const f0 = pr(fp), e = pr(fp.clone().add(new THREE.Vector3(.1, 0, 0)))[0] - f0[0];   // e: 10 cm a képen
      for (const [n, s] of [[fulL, 1], [fulR, -1]]) if (n) { const p = new THREE.Vector3().setFromMatrixPosition(n.matrixWorld); p.y += .045; p.x += s * .02 * Math.sign(p.x * s || 1); if (tav2(pr(p)) < e * .42) { fulK = s; return 'ful'; } }
      if (api.fejen(x, y) || tav2(pr(fp.clone().add(new THREE.Vector3(0, .11, 0)))) < e * 1.3) return kellek.children.length && ruhaMost !== 'ej' && y < pr(fp.clone().add(new THREE.Vector3(0, .165, 0)))[1] ? 'sapka' : 'fej';
      const cM = nyers('hips').matrixWorld; for (let i = 3; i <= FK; i += 2) if (tav2(pr(fP[i].clone().applyMatrix4(cM))) < e * .42) return 'farok';
      return y > f0[1] - .02 && Math.abs(x - f0[0]) < e * 2.6 ? 'test' : '';
    },
    /* megbökték: visszahőköl; sokadikra megharagszik. Visszaad: { zona, n } */
    bok(x, y) {
      const zona = api.zona(x, y); if (!zona) return null; bokN = ido - bokT > 6 ? 1 : bokN + 1; bokT = ido; fp.setFromMatrixPosition(fej.matrixWorld).project(cam);
      const ir = x < (fp.x + 1) / 2 ? 1 : -1, e = zona === 'test' ? .7 : zona === 'farok' ? .45 : zona === 'ful' ? .8 : 1; dacIr = ir; lok.va += ir * 1.9 * e; lok.vb += (zona === 'sapka' ? -1.6 : 1.5) * e; sim = 0; simIdo = 0;
      if (zona === 'ful') fulT = ido; if (zona === 'farok') borzol = 1; if (mozd !== 'dacos') mozd = null;
      if (bokN >= 5) { T.dacos.neck[1] = ir * .2; T.dacos.head[1] = ir * .42; T.dacos.chest[1] = ir * .06; if (all !== 'gondol') { mozd = 'dacos'; mozdKezd = ido; mozdVeg = ido + 3.4; } api.erzes('angry', 3.4); if (bokN % 3 === 2) borzol = Math.max(borzol, .7); }
      else api.erzes(bokN >= 3 ? 'angry' : 'surprised', bokN >= 3 ? 1.8 : .9); return { zona, n: bokN };
    },
    morcos: () => bokN >= 3 && ido - bokT < 25,
    /* a kép (x, y: 0..1) pontja a fején van-e */
    fejen(x, y) { fp.setFromMatrixPosition(fej.matrixWorld); const a = fp.clone(), b = fp.clone(); a.y += .2; b.y += .2; b.x += .15; a.project(cam); b.project(cam); const R = Math.abs(b.x - a.x) / 2, k = cam.aspect; return Math.hypot(x - (a.x + 1) / 2, (y - (1 - a.y) / 2) / k) < R * 1.05; },
    simogat(d, x = 0) { if (mozd === 'dacos' && ido - mozdKezd < 1) return; sim = Math.min(1.1, sim + d * 1.6); simX = simit(simX, Math.max(-1, Math.min(1, x)), 1 / 30, 5); if (mozd) mozd = null; if (erz) erz = ''; }, simogatva: () => simIdo,
    allapot(a) { all = T[a] ? a : 'alap'; if (all !== 'alap' && mozd === 'mogg') mozd = null; }, szaj(fn) { szajFn = fn; },
    mozdul(m) { if (m === 'koszon') m = KATONA.has(ruhaMost) ? 'tiszteleg' : 'integet'; mozd = T[m] ? m : null; mozdKezd = ido; mozdVeg = ido + (m === 'mogg' ? MOGG : m === 'tiszteleg' ? 2.6 : 1.9); if (m === 'tiszteleg' || m === 'mogg') erz = ''; else api.erzes('happy', 2.2); },
    erzes(e, mp = 2.5) { erz = e; erzVeg = ido + mp; }, tav(x) { tav = x; meret(); },
    leall() { fut = false; ro?.disconnect(); removeEventListener('pointermove', eger); VRMUtils.deepDispose(vrm.scene); r.dispose(); r.forceContextLoss?.(); },
    nez(x, y) { tx = x; ty = y; },
    teszt(n, dt = 1 / 30) { for (let i = 0; i < n; i++) { ido += dt; lep(ido, dt); } meret(); r.render(szin, cam); },
  };
  return api;
}
