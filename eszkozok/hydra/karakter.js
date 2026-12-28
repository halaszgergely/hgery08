/* 🐱 A Hydra megjelenített alakja: VRM (VTuber-féle) catgirl, váltható ruhákkal.
   Modell: CC0-s VRoid-mintákból összerakva (tools/hydra/karakter.py), a ruhák: tools/hydra/ruhak.py.
   A three.js + three-vrm (MIT) egy csomagban: karakter/vrm.js. Minden csak akkor töltődik le, amikor bekapcsolják. */
const V = new URL(import.meta.url).search, UT = f => new URL('karakter/' + f, import.meta.url).href + V;
export const RUHAK = [['garma', 'Garma katona'], ['disz', 'Díszegyenruha'], ['tenger', 'Tengeri ruha'], ['ej', 'Csillagos éj'], ['unnep', 'Ünnepi'], ['locsolo', 'HGWS locsolós']];
const CIPO = { garma: '#2a2a30', disz: '#26262c', tenger: '#6db7ee', ej: '#2b3270', unnep: '#8f1622', locsolo: '#4f9f6c' };
const KATONA = new Set(['garma', 'disz']);
/* mozdulatok: [azonosító, név, csak egyenruhában] */
export const MOZDULATOK = [['integet', 'Integetés'], ['tiszteleg', 'Tisztelgés'], ['mogg', 'Moggolás'], ['nyujt', 'Nyújtózás'], ['mosdik', 'Mosakodás'], ['szundi', 'Szundi'], ['dudol', 'Dúdolás'], ['farkas', 'Farokles'], ['nezelod', 'Nézelődés'], ['sziv', 'Szívecske'],
  ['szemle', 'Szemle', 1], ['kemlel', 'Kémlelés', 1], ['sisak', 'Sapkaigazítás', 1], ['menet', 'Menetelés', 1], ['orseg', 'Őrségváltás', 1]];
export const mozdulatok = ruha => MOZDULATOK.filter(m => !m[2] || KATONA.has(ruha));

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
    /* figyel (diktálás): kicsit előrehajol, oldalra billentett fejjel */
    figyel: { leftUpperArm: [.1, -.1, 1.14], rightUpperArm: [.1, .1, -1.14], leftLowerArm: [0, -.9, 0], rightLowerArm: [0, .9, 0], head: [-.03, 0, .15], neck: [-.05, 0, .03], chest: [-.07, 0, 0] },
  }); T.mogg = T.pszt;
  const jobb = (a, b, c2) => ({ rightUpperArm: a, rightLowerArm: b, rightHand: c2 }), tuk = p => ({ leftUpperArm: [p.rightUpperArm[0], -p.rightUpperArm[1], -p.rightUpperArm[2]], leftLowerArm: [p.rightLowerArm[0], -p.rightLowerArm[1], -p.rightLowerArm[2]], leftHand: [p.rightHand[0], -p.rightHand[1], -p.rightHand[2]] });
  const MOS1 = jobb([.258, 1.037, -.536], [-.002, 2.58, .587], [.245, -.095, .323]), MOS2 = jobb([.302, .718, .026], [-.227, 2.586, .974], [.44, -.048, .354]), HATUL = jobb([-0.486, -0.122, -1.188], [-0.535, 0.411, -0.753], [-0.965, 0.329, 0.21]), SZIV = jobb([-0.151, 0.449, -0.852], [-0.102, 1.853, 0.063], [0.231, 0.592, 0.624]), SZIVK = jobb([-0.053, 0.863, -0.86], [-1, 2.54, 1.543], [0.395, 0.408, 0.216]);
  const VIGY = { leftUpperArm: [0, 0, 1.3], rightUpperArm: [0, 0, -1.3], leftLowerArm: [0, -.06, 0], rightLowerArm: [0, .06, 0], chest: [.04, 0, 0], head: [.03, 0, 0] };
  Object.assign(T, {
    nyujt: { leftUpperArm: [0, -.15, -1.28], rightUpperArm: [0, .15, 1.28], leftLowerArm: [0, -.25, -.5], rightLowerArm: [0, .25, .5], head: [.2, 0, 0], chest: [.1, 0, 0], spine: [.06, 0, 0] },
    mos1: { ...MA, ...MOS1, head: [-.1, -.12, .1] }, mos2: { ...MA, ...MOS2, head: [-.16, -.1, .14] }, hatul: { ...HATUL, ...tuk(HATUL), chest: [.05, 0, 0], head: [.04, 0, 0] }, sziv: { ...SZIV, ...tuk(SZIV), head: [-.05, 0, .1] }, szivk: { ...SZIVK, ...tuk(SZIVK), head: [.03, 0, -.08], chest: [.02, 0, 0] },
    kemlel: { ...VIGY, ...jobb([.087, .388, .446], [-.252, 2.125, 1.05], [.354, .163, -.402]) }, vigyazz: VIGY,
  });
  const MOGG = 7.4, vegy = (a, b, u) => Object.fromEntries(Object.keys(a).map(k => [k, a[k].map((x, i) => x + ((b[k] || a[k])[i] - x) * u)]));
  const moggT = m => m < 1.9 ? T.pszt : m < 2.7 ? T.all1 : m < 4.5 ? vegy(T.all1, T.all2, (m - 2.7) / 1.8) : m < 5 ? T.all2 : T.hideg;
  /* betanult mozdulatok: h = hossz (mp), p(m) = tartás, x(m) = ráadás: csontonként [x, y, z], bob (függőleges), arc { kifejezés: erő }, blink, jel (felszálló karakter), ful */
  const lep3 = (m, a, b) => Math.max(0, Math.min(1, (m - a) / (b - a))), pul = (m, a, b, c = .35) => lep3(m, a, a + c) * (1 - lep3(m, b - c, b)), sin = Math.sin;
  const KOR = {
    mogg: { h: MOGG, p: m => moggT(m), ti: .08 },
    nyujt: { h: 4.8, ti: .1, p: m => m < 3.5 ? T.nyujt : T.alap, x: m => { const u = pul(m, .5, 3.5, .6), a = pul(m, 1, 3, .5); return { spine: [0, 0, .07 * sin(m * 1.8) * u], leftUpperArm: [0, 0, .04 * sin(m * 13) * a], rightUpperArm: [0, 0, -.04 * sin(m * 13) * a], bob: .018 * u, blink: u, arc: { oh: a * .95 }, ful: u * .8 }; } },
    mosdik: { h: 6.6, ti: .1, okol: 1.35, p: m => m < 2.6 ? T.mos1 : m < 5.2 ? T.mos2 : m < 5.9 ? T.mos1 : T.alap, x: m => { const u = pul(m, .5, 5.7), k = sin(m * 7.5) * u; return { rightLowerArm: [0, .05 * k, .13 * k], rightUpperArm: [.05 * k, 0, .07 * k], head: [-.05 * k, 0, .05 * k], blink: u, arc: { relaxed: .6 * u }, fulR: m > 2.7 && m < 5.1 ? .55 + .3 * k : 0 }; } },
    szundi: { h: 8.4, ti: 0, p: m => m < 5 ? T.alap : KATONA.has(ruhaMost) && m < 7.9 ? T.tiszteleg : T.alap, indul: () => { szT = 0; }, x: m => { if (m < 5) { const u = lep3(m, .3, 2.2), b = 1 - lep3(m, 4.86, 5); return { head: [(-.42 * u - .05 * sin(m * 2.1) * u) * b, 0, .12 * u * b], neck: [-.16 * u * b, 0, 0], chest: [-.07 * u, 0, 0], blink: Math.min(1, u * 1.4), jel: m > 1.7 && m < 4.7 ? ['z', .85] : 0, ful: u * .5, arc: { oh: .12 * u * (1 + sin(m * 2.1)) } }; } if (!szT) { szT = 1; lok.vb += 3.4; borzol = 1; } return { arc: { Surprised: 1 - lep3(m, 5.7, 6.3), relaxed: KATONA.has(ruhaMost) ? 0 : lep3(m, 6.5, 7) * .8 }, jel: m < 5.3 ? ['❗', 9] : 0 }; } },
    dudol: { h: 7.5, ti: .3, p: () => T.dudolas, x: m => { const u = pul(m, 0, 7.5, .6), b = m * Math.PI * 1.15; return { hips: [0, .05 * sin(b) * u, .045 * sin(b) * u], spine: [0, 0, -.05 * sin(b) * u], head: [.02 * sin(b * 2) * u, 0, .13 * sin(b) * u], leftLowerArm: [0, .12 * sin(b * 2), 0], rightLowerArm: [0, .12 * sin(b * 2), 0], bob: -.008 * Math.abs(sin(b)) * u, blink: 0, arc: { happy: .55 * u, ou: 0 }, jel: ['♪', 1.05], farok: .8 }; } },
    farkas: { h: 5.4, ti: 0, p: () => T.alap, x: m => { const u = pul(m, .2, 3.6, .5), v = pul(m, 3.7, 5.4, .3); return { head: [-.16 * u, -.5 * u, .08 * u], neck: [-.05 * u, -.2 * u, 0], chest: [0, -.18 * u, 0], spine: [0, -.1 * u, 0], hips: [0, .1 * sin(m * 6) * u, 0], arc: { Surprised: .25 * u, happy: .85 * v }, farok: 1.4, szem: [-1.6 * u, -.8 * u] }; } },
    nezelod: { h: 6, ti: 0, p: () => T.alap, x: m => { const u = pul(m, 0, 6, .4), y = m < 1.7 ? .42 : m < 3.5 ? -.45 : m < 4.6 ? .1 : 0, z = m > 3.5 && m < 5.5 ? .24 : 0; simY = simit(simY, y, .033, 5); simZ = simit(simZ, z, .033, 5); return { head: [z * .1, simY * u, simZ * u], neck: [0, simY * .4 * u, 0], chest: [0, simY * .2 * u, 0], szem: [simY * 4 * u, 0], fulR: m > .2 && m < .7 ? .4 * sin(m * 30) : 0, jel: m > 3.7 && m < 4.6 ? ['❓', 9] : 0 }; } },
    sziv: { h: 5, ti: .2, okol: .16, p: m => m < 3.1 ? T.sziv : m < 4.3 ? T.szivk : T.alap, x: m => { const no = lep3(m, .35, .8), k = lep3(m, 3.15, 4.1), d = (m * 1.25) % 1, dob = .1 * (Math.exp(-d * 9) + .7 * Math.exp(-Math.max(0, d - .22) * 9) * (d > .22)); return { arc: { happy: pul(m, .5, 4.8, .3) * .9 }, jel: m > 3.3 && m < 4.6 ? ['💗', .22] : 0, farok: 1, sziv: [(no * (1 + .35 * sin(Math.PI * no)) + dob * no) * (1 + k * 1.5), k] }; } },
    szemle: { h: 8.2, ti: 0, p: m => m < 7.6 ? T.hatul : T.alap, x: m => { const u = pul(m, .6, 7.4, .5), y = .5 * sin((m - .6) * .95), r = sin(m * 3.1); return { head: [.03, y * u, 0], neck: [0, y * .35 * u, 0], chest: [0, y * .22 * u, 0], spine: [.025 * r * u, 0, 0], hips: [.02 * r * u, 0, 0], bob: .011 * Math.max(0, r) * u, szem: [y * 3 * u, -.1], arc: { angry: .45 * u } }; } },
    kemlel: { h: 6.8, ti: 0, p: m => m < 6.1 ? T.kemlel : T.alap, x: m => { const u = pul(m, .5, 6, .5), y = .27 * sin((m - .5) * 1.15 + 3.1) - .09; return { spine: [-.05 * u, y * u, 0], chest: [-.03 * u, y * .8 * u, 0], hips: [0, y * .4 * u, 0], szem: [y * 6 * u, 0], blink: 0, arc: { angry: .55 * u } }; } },
    sisak: { h: 4.4, ti: .1, p: m => m < 2.7 ? T.tiszteleg : T.vigyazz, x: m => { const u = pul(m, .5, 2.5, .25), k = sin(m * 10) * u; return { rightLowerArm: [0, 0, .06 * k], head: [-.04 * k, 0, 0], sap: k, arc: { happy: .5 * pul(m, 2.9, 4.3, .2) }, szem: [-.2 * u, .9 * u] }; } },
    menet: { h: 6.2, ti: 0, p: m => m < 5.5 ? T.vigyazz : T.vigyazz, x: m => { const u = pul(m, .3, 5.4, .3), b = m * Math.PI * 1.9, s = sin(b), F = Math.max(0, s), G = Math.max(0, -s); return { leftUpperLeg: [.5 * F * u, 0, 0], leftLowerLeg: [-.95 * F * u, 0, 0], rightUpperLeg: [.5 * G * u, 0, 0], rightLowerLeg: [-.95 * G * u, 0, 0], leftUpperArm: [-.62 * s * u, 0, 0], rightUpperArm: [.62 * s * u, 0, 0], hips: [0, .05 * s * u, 0], chest: [0, -.07 * s * u, 0], bob: .012 * Math.abs(sin(b)) * u, blink: 0, arc: { angry: .3 * u } }; } },
    orseg: { h: 7.4, ti: 0, p: m => m < 1.2 ? T.vigyazz : m < 3.4 ? T.tiszteleg : m < 6.8 ? T.hatul : T.alap, x: m => { const y = m > 4.2 && m < 5.2 ? .5 : m > 5.2 && m < 6.2 ? -.5 : 0; simY = simit(simY, y, .033, 9); return { head: [0, simY, 0], bob: m > 1 && m < 1.15 || m > 3.4 && m < 3.55 ? -.008 : 0, szem: [simY * 3, 0], arc: { angry: .3 } }; } },
  };
  T.dudolas = { ...MA, leftUpperArm: [.1, -.1, 1.12], rightUpperArm: [.1, .1, -1.12], leftLowerArm: [0, -.75, 0], rightLowerArm: [0, .75, 0] };
  let szT = 0, simY = 0, simZ = 0, jelT = -9, elozoM = '', sapkaX = 0; const TETLEN = ['mogg', 'mogg', 'nyujt', 'mosdik', 'mosdik', 'szundi', 'dudol', 'farkas', 'nezelod', 'nezelod', 'sziv'], KATTETLEN = ['szemle', 'szemle', 'kemlel', 'kemlel', 'sisak', 'sisak', 'menet', 'orseg'];
  const valaszt = () => { const l = (KATONA.has(ruhaMost) ? [...TETLEN, ...KATTETLEN, ...KATTETLEN] : TETLEN).filter(x => x !== elozoM); return elozoM = l[Math.floor(Math.random() * l.length)]; };
  /* ---------- beszéd és gondolkodás: egymást váltó gesztusok ---------- */
  const J = {
    nyit: jobb([0.269, -0.365, -1.027], [1.116, 0.28, -1.447], [0.504, 0.18, -0.087]), kozel: jobb([0.218, -0.159, -1.107], [0.984, 0.537, -1.448], [0.348, 0.263, -0.031]),
    magy: jobb([0.303, 0.131, -1.029], [0.668, 1.777, -0.257], [0.26, 0.157, 0.346]), mutat: jobb([0.23, 0.381, -0.889], [1.93, 2.41, -0.871], [0.025, 0.074, 0.301]),
    melles: jobb([0.063, 0.16, -0.902], [-1.493, 2.489, 0.599], [0.11, 0.061, -0.45]), vallv: jobb([0.246, -0.484, -0.985], [-1.542, 2.742, 1.34], [0.651, 0.235, 0.245]),
    osszek: jobb([0.056, 0.28, -1.177], [0.155, 1.328, -0.65], [-0.066, 0.185, -0.331]), halant: jobb([0.615, 0.388, -0.518], [-0.551, 2.655, 0.493], [0.531, 0.377, 0.347]),
    all: jobb([0.374, 0.449, -1.201], [-0.957, 2.463, 0.399], [0.008, 0.52, 0.223]), tamasz: jobb([0.306, 0.2, -1.377], [0.488, 0.358, -1.612], [0.053, -0.096, -0.14]),
    karR: jobb([0.333, 0.371, -1.307], [0.909, 0.821, -1.93], [-0.165, 0.063, -0.227]), karL: jobb([0.378, 0.547, -1.275], [0.759, 0.878, -1.52], [0.007, 0.115, -0.398]),
    tarko: jobb([0.348, 0.415, -0.134], [1.244, -0.593, 2.729], [-0.342, -0.337, 0.711]), szamR: jobb([0.162, 0.381, -0.933], [1.088, 2.12, -1.03], [-0.048, 0.471, -0.344]),
    szamL: jobb([0.244, 0.086, -1.18], [1.226, 0.834, -1.721], [0.241, 0.549, -0.198]), lapL: jobb([0.225, -0.134, -1.149], [0.883, 0.249, -1.605], [0.358, -0.073, -0.006]),
    irR: jobb([0.104, 0.43, -0.971], [0.112, 1.853, -0.195], [-0.267, -0.262, -0.269]) };
  const LAPK = [jobb([-0.002, 0.034, -0.855], [0.224, 2.008, 0.036], [-0.033, 0.21, -0.873]), jobb([-0.002, 0.029, -0.843], [0.168, 2.183, 0.052], [0.033, 0.171, -0.887]), jobb([0.117, 0.135, -0.896], [0.103, 2.296, -0.009], [-0.015, -0.053, -0.899]), jobb([0.125, 0.358, -0.924], [0.019, 2.203, -0.068], [-0.039, -0.135, -0.575])], LAPKI = jobb([0.115, -0.031, -0.951], [-0.429, 1.882, 0.458], [0.328, 0.143, -0.236]), LAPF = { ...LAPK[1], rightUpperArm: [LAPK[1].rightUpperArm[0], LAPK[1].rightUpperArm[1] - .16, LAPK[1].rightUpperArm[2] + .13] };   // a lapozó kéz útja a lap sarkával
  const pz = (r, l, m = {}) => ({ ...(r || {}), ...(l ? tuk(l) : {}), ...m }), PIH = jobb([.1, .12, -1.16], [0, .75, 0], [0, 0, 0]);   // jobb kar, bal kar (tükrözve), törzs
  const TUK = { left: 'right', right: 'left' }, tukor = p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k.replace(/^(left|right)/, a => TUK[a]), [v[0], -v[1], -v[2]]]));
  const L1 = [.12, .3], F1 = [.35, .6];   // ujjak [mutató, többi]: laza nyitott, félig zárt
  /* beszéd: h = hossz, u = ütemre mennyit mozdul a keze, uj = ujjak, fej = fejmozdulat, f = csak felkínált (szövegtől függő) */
  const GESZT = {
    nyit: { h: 2.6, u: 1, p: pz(J.nyit, J.nyit, { chest: [-.02, 0, 0] }), uj: { r: L1, l: L1 } },
    kozel: { h: 2.8, u: 1.1, p: pz(J.kozel, J.kozel, { chest: [-.05, 0, 0], head: [-.02, 0, .05] }), uj: { r: L1, l: L1 } },
    magy: { h: 3, u: 1.3, p: pz(J.magy, PIH, { chest: [-.02, -.06, 0], head: [0, 0, -.05] }), uj: { r: L1, l: F1 }, t: 1 },
    magy2: { h: 2.8, u: 1.2, p: pz(J.magy, J.kozel, { chest: [-.03, -.05, 0], head: [0, 0, -.04] }), uj: { r: L1, l: L1 }, t: 1 },
    mutat: { h: 2.4, u: .9, p: pz(J.mutat, PIH, { chest: [-.03, -.04, 0], head: [.02, 0, -.06] }), uj: { r: [.03, 1.3], l: F1 }, t: 1 },
    csipon: { h: 3.2, u: 1.2, p: { ...pz(J.magy, null, { chest: [.01, -.07, 0], head: [.02, 0, -.08] }), leftUpperArm: T.dacos.leftUpperArm, leftLowerArm: T.dacos.leftLowerArm, leftHand: T.dacos.leftHand }, uj: { r: L1, l: F1 }, t: 1 },
    osszek: { h: 2.6, u: .35, p: pz(J.osszek, J.osszek, { head: [0, 0, .06] }), uj: { r: [.85, .95], l: [.85, .95] } },
    pihen: { h: 1.8, u: .5, p: pz(PIH, PIH), uj: { r: F1, l: F1 } },
    melles: { h: 2.4, u: .4, p: pz(J.melles, PIH, { head: [-.03, 0, .1] }), uj: { r: [.1, .16], l: F1 }, f: 1, arc: { happy: .35 } },
    vallv: { h: 1.9, u: .3, p: pz(J.vallv, J.vallv, { head: [.02, 0, .16], chest: [.02, 0, 0] }), uj: { r: [.08, .2], l: [.08, .2] }, f: 1, vall: 1, t: 1 },
    integ: { h: 1.6, u: 0, p: T.integet, uj: { r: [.04, .04], l: F1 }, f: 1, arc: { happy: .5 }, int: 1 },
  };
  const ALTG = ['nyit', 'kozel', 'magy', 'magy', 'magy2', 'magy2', 'csipon', 'osszek', 'pihen', 'mutat'];
  let gN = '', gC = null, gT = 0, gVeg = -1, gK = 1, fejM = '', fejT = -9, ut = 0, utT = -9, hLassu = 0, utIr = 1, mondS = '';
  const vel = l => l[Math.floor(Math.random() * l.length)];
  function gesztus(t, n, h) { const g = GESZT[n], tk = g.t && Math.random() < .5; gN = n; gT = t; gVeg = t + (h || g.h * (.8 + Math.random() * .5)); gK = .85 + Math.random() * .35; gC = { ...g, p: tk ? tukor(g.p) : g.p, uj: tk ? { r: g.uj.l, l: g.uj.r } : g.uj }; }
  /* új mondat: a szövegéhez illő gesztus és fejmozdulat */
  function mondatra(s, t) {
    mondS = s; const kerd = /\?\s*$/.test(s), fel = /!\s*$/.test(s); fejT = t + .12; fejM = '';
    const n = /^(szia|helló|hali|üdv|jó (reggelt|napot|estét))/i.test(s) ? 'integ' : /\b(sajnos|nem tudom|passz|fogalmam|talán|esetleg|lehet, hogy)\b/i.test(s) ? 'vallv' : /(^|\s)(én|nekem|engem|szívesen|köszön|örül|szeret|hydra vagyok)/i.test(s) && Math.random() < .7 ? 'melles' : /\d|(^|\s)(első|második|harmadik|fontos|figyel|egyetlen|leg\p{L}{3,})/iu.test(s) && Math.random() < .75 ? 'mutat' : kerd ? vel(['nyit', 'vallv', 'magy']) : '';
    fejM = kerd ? 'billent' : /^(nem|ne|soha|semmi|nincs)\b/i.test(s) ? 'raz' : fel || /^(igen|persze|rendben|oké|így van|pontosan|jó)\b/i.test(s) ? 'bolint' : Math.random() < .35 ? 'bolint' : '';
    if (n) gesztus(t, n); else if (t - gT > .9) gesztus(t, vel(ALTG.filter(x => x !== gN)));
  }
  function beszMozg(t, dt, hang) {
    hLassu = simit(hLassu, hang, dt, 2.2); if (hang > hLassu + .1 && t - utT > .42) { utT = t; ut = Math.min(1, .55 + (hang - hLassu) * 1.4); utIr = Math.random() < .3 ? -utIr : utIr; }   // hangsúly: a keze és a feje rámozdul
    if (!gC || t > gVeg) gesztus(t, vel(ALTG.filter(x => x !== gN)));
    const e = (t - utT), B = ut * Math.exp(-e * 5.5) * Math.min(1, e * 22) * gC.u * gK, w = sin(t * 1.9) * .06, m = t - gT, fm = t - fejT, fk = fm > 0 && fm < 1 ? sin(Math.PI * fm) : 0;
    return { ti: .75, uj: gC.uj, p: () => gC.p, x: () => ({ rightLowerArm: [0, -.24 * B + w, -.05 * B + (gC.int ? .32 * sin(t * 9.5) : 0)], leftLowerArm: [0, .24 * B - w, .05 * B], rightUpperArm: [.05 * w, 0, -.05 * B], leftUpperArm: [.05 * w, 0, .05 * B], rightHand: [.1 * sin(t * 1.3), 0, -.2 * B], leftHand: [.1 * sin(t * 1.1 + 1), 0, .2 * B],
      head: [-.045 * B + (fejM === 'bolint' ? -.13 * sin(Math.PI * 2 * Math.min(1, fm * 1.2)) * (fm > 0 && fm < .84) : 0), fejM === 'raz' ? .15 * sin(fm * 15) * fk : .05 * sin(t * .7), (fejM === 'billent' ? .13 * Math.min(1, Math.max(0, fm) * 4) * (fm < 1.8) : 0) + .035 * sin(t * .9)], chest: [-.014 * B, .03 * sin(t * .8), 0], spine: [0, .02 * sin(t * .55), .015 * sin(t * .62)], hips: [0, 0, .014 * sin(t * .62)],
      vall: gC.vall ? pul(m, .1, 1.7, .25) : 0, bob: -.004 * B, arc: { happy: .16, ...(gC.arc || {}), Surprised: fejM === 'billent' && fm < 1.6 ? .22 : 0 }, farok: .5 }) };
  }
  /* gondolkodás: h = hossz, kel = kellék (konyv / tomb) */
  const kop = (m, f = 8) => Math.max(0, sin(m * f)) ** 2;
  const GOND = {
    allaz: { h: 7.5, ti: .1, uj: { r: [.25, 1.15], l: F1 }, p: () => pz(J.all, J.tamasz, { head: [-.02, .1, .1], neck: [0, .04, .03] }), x: m => { const k = kop(m, 6.5) * (m % 3 > 1.4), n = m % 7 < 4 ? 1 : -1; return { rightHand: [0, 0, .12 * k], head: [.05, .06 * sin(m * .6), .04 * sin(m * .8)], szem: [-1.3 * n, .85], arc: { ou: .18 } }; } },
    halant: { h: 5.5, ti: .1, uj: { r: [.08, 1.2], l: F1 }, p: () => pz(J.halant, PIH, { head: [-.1, -.1, .07], neck: [-.03, 0, 0] }), x: m => { const k = kop(m, 8) * (m % 2.4 > 1); return { rightHand: [0, 0, .16 * k], rightLowerArm: [0, .03 * k, .03 * k], blink: m % 5 < 3.2 ? .85 * lep3(m % 5, .4, .8) * (1 - lep3(m % 5, 3, 3.2)) : 0, szem: [.8, .5], arc: { angry: .32 } }; } },
    karba: { h: 7, ti: .15, uj: { r: [.6, .75], l: [.6, .75] }, p: () => pz(J.karR, J.karL, { chest: [.03, 0, 0], head: [.03, 0, 0] }), x: m => { const y = .16 * sin(m * .9), k = kop(m, 9) * (m % 3.4 > 1.7); return { head: [.03 * sin(m * .7), y, .05 * sin(m * .55)], ujT: k, szem: [y * 7, .75], hips: [0, .03 * sin(m * .5), .02 * sin(m * .5)], arc: { angry: .22, ou: .12 } }; } },
    tarko: { h: 4.6, ti: .1, uj: { r: [.3, .4], l: F1 }, p: () => pz(J.tarko, PIH, { head: [-.06, .1, -.14], neck: [0, 0, -.03] }), x: m => { const k = sin(m * 13) * pul(m % 2.3, .5, 1.6, .2); return { rightHand: [0, 0, .16 * k], rightLowerArm: [0, 0, .035 * k], szem: [1.1, .7], arc: { sad: .25, oh: .08 }, fulR: .12 * k, jel: m > 1 && m < 2 ? ['❓', 9] : 0 }; } },
    szamol: { h: 6, ti: .05, uj: { r: [.04, 1.3], l: [.06, .1] }, p: () => pz(J.szamR, J.szamL, { head: [-.13, .06, .04], neck: [-.05, 0, 0] }), x: m => { const u = m / .85, i = Math.floor(u) % 4, k = Math.exp(-(u % 1) * 5) * Math.min(1, (u % 1) * 14); return { rightUpperArm: [0, .035 * i, .02 * i], rightLowerArm: [0, .02 * i, -.13 * k], leftHand: [0, 0, .06 * k], head: [-.05 * k, 0, 0], szem: [.25, -1.8], blink: .3, arc: { ih: .3 * k, ou: .1 } }; } },
    /* lapozás (4,9 mp-enként): a jobb keze a lap felső sarkához nyúl → áthúzza → elengedi → vissza a könyvre; a lapot a lapMozg() viszi */
    konyv: { h: 9.8, fix: 1, ti: .04, seb: 1.7, kel: 'konyv', uj: { r: [.3, .5], l: [.3, .5] }, ujF: m => { const q = m % 4.9; return q > 2.5 && q < 3.8 ? { r: [.42, .75], l: [.3, .5] } : null; },
      p: m => { const q = m % 4.9, b = lep3(q, 3, 3.75) ** 1.15 * 3, k = Math.min(2, Math.floor(b)); return pz(q < 2.2 || q > 4.3 ? SZIV : q < 2.55 || q > 4.08 ? LAPKI : q > 3.8 ? LAPF : vegy(LAPK[k], LAPK[k + 1], b - k), SZIV, { head: [-.17, 0, .03], neck: [-.09, 0, 0] }); },   // a könyv széle mellett kerül, nem a borítón át
      x: m => { const q = m % 4.9, l = pul(q, 2.6, 4.1, .4), o = lep3(q, 0, 2.3) * 2 % 1; return { head: [.02 * l, (-.05 + .1 * o) * (1 - l) + (-.09 + .18 * lep3(q, 2.95, 3.75)) * l, 0], szem: [(-.4 + .8 * o) * (1 - l) + (-.7 + 1.4 * lep3(q, 2.95, 3.75)) * l, -1.9], blink: .34, fog: q > 3 && q < 3.78, arc: { ou: .06 } }; } },
    nez: { h: 6, ti: .1, uj: { r: F1, l: F1 }, p: () => ({ ...HATUL, ...tuk(HATUL), head: [.1, 0, .06], chest: [.03, 0, 0] }), x: m => ({ head: [.03 * sin(m * 1.1), .16 * sin(m * .8), .07 * sin(m * 1.1 + 1)], spine: [.02 * sin(m * 2.2), 0, .025 * sin(m * 1.1)], hips: [0, .04 * sin(m * 1.1), .03 * sin(m * 1.1)], bob: .007 * Math.max(0, sin(m * 2.2)), szem: [1.4 * sin(m * .8), 1.1], arc: { ou: .22 } }) },
    ir: { h: 99, ti: .06, kel: 'tomb', uj: { r: [.75, .95], l: [.2, .3] }, p: () => pz(J.irR, J.lapL, { head: [-.16, .06, .05], neck: [-.08, 0, 0] }), x: m => { const s = (m * .55) % 1, d = m % 9 > 7.4, z = d ? 0 : 1; return { rightUpperArm: [0, -.05 + .1 * s * z, 0], rightLowerArm: [0, .02 * sin(m * 17) * z, .03 * sin(m * 23) * z], rightHand: [0, .06 * sin(m * 19) * z, .06 * sin(m * 14) * z], head: d ? [.2, -.06, .03] : [0, -.03 + .06 * s, 0], szem: d ? [.4, .5] : [.1 + .2 * s, -1.9], blink: d ? 0 : .32, arc: { happy: d ? .2 : 0 } }; } },
  };
  const GVAL = ['allaz', 'allaz', 'halant', 'karba', 'karba', 'tarko', 'szamol', 'nez']; let qN = '', qT = 0, qVeg = -1, qTema = '', qKezd = 0;
  function gondMozg(t) {
    if (t > qVeg) { const l = GVAL.filter(x => x !== qN); let n = qTema && qN !== qTema && Math.random() < .75 ? qTema : vel(l); qN = n; qT = t; qVeg = t + (n === 'ir' ? 6 : GOND[n].h) * (GOND[n].fix ? 1 : .85 + Math.random() * .3); }
    return GOND[qN];
  }
  KOR.heureka = { h: 1.7, ti: .5, uj: { r: [.03, 1.3], l: F1 }, p: m => m < 1.4 ? GESZT.mutat.p : T.alap, x: m => ({ head: [.05 * pul(m, 0, .6, .15), 0, 0], bob: .014 * pul(m, .05, .45, .15), arc: { Surprised: .7 * (1 - lep3(m, .4, .7)), happy: .7 * pul(m, .5, 1.6, .2) }, jel: m > .1 && m < .4 ? ['💡', 9] : 0, farok: 1 }) };
  T.ir = T.alap;
  /* kellékek: könyv a két kezében, jegyzettömb és toll */
  const kellK = new THREE.Group(), tomb = new THREE.Group(), toll = new THREE.Group(); let kSz = 0, tSz = 0, lapF = null;
  {
    const doboz = (a, b, c2, m, x = 0, y = 0, z = 0) => { const h = new THREE.Mesh(new THREE.BoxGeometry(a, b, c2), m); h.position.set(x, y, z); return h; }, bor = M('#27407a', 30, '#9fb8ff', .12), pap = M('#fdf8ea', 4, '#ffffff', .3), ar = arany();
    for (const k of [-1, 1]) { const f = new THREE.Group(); f.add(doboz(.118, .165, .006, bor, k * .059, 0, .006), doboz(.11, .155, .013, pap, k * .056, 0, -.004)); for (const [x, y, a, b] of [[.059, .072, .1, .003], [.059, -.072, .1, .003], [.011, 0, .003, .146], [.108, 0, .003, .146]]) f.add(doboz(a, b, .002, ar, k * x, y, .0095)); f.rotation.y = k * .38; kellK.add(f); }
    kellK.add(doboz(.014, .165, .008, bor, 0, 0, .006)); const c = cimer(.024); c.position.set(-.062, -.004, .036); c.rotation.y = -.38; kellK.add(c);
    lapF = new THREE.Group(); const lm = new THREE.Mesh(new THREE.PlaneGeometry(.108, .152, 12, 1), pap.clone()); lm.material.side = THREE.DoubleSide; lm.material.emissiveIntensity = .55; lm.frustumCulled = false; lapF.add(lm); lapF.position.z = -.012; kellK.add(lapF); kellK.position.set(0, 1.172, .262); kellK.rotation.x = .5; szin.add(kellK);
    tomb.add(doboz(.125, .17, .006, M('#7a5230', 20, '#ffe0b0', .12)), doboz(.114, .15, .006, pap, 0, -.005, -.006), doboz(.05, .016, .012, ar, 0, .08, -.004)); tomb.position.set(.052, 1.155, .262); tomb.rotation.set(1.02, .1, .12); szin.add(tomb);
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(.0042, .0042, .1, 10), M('#1d2740', 90, '#ffffff', .1)), t2 = new THREE.Mesh(new THREE.ConeGeometry(.0042, .014, 10), ar); t1.position.y = .05; t2.position.y = -.007; t2.rotation.x = Math.PI; toll.add(t1, t2); nyers('rightHand').add(toll); toll.position.set(.088, -.045, -.03); toll.rotation.set(-.5, 0, .55);
    for (const q of [kellK, tomb, toll]) q.visible = false;
  }
  const HUV = [cs('leftThumbMetacarpal') || cs('leftThumbProximal'), cs('rightThumbMetacarpal') || cs('rightThumbProximal')];
  const CSONT = ['head', 'neck', 'chest', 'spine', 'hips', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand', 'leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg', 'leftShoulder', 'rightShoulder'], KAR = new Set(['leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand']), csipoY = cs('hips').position.y, most = Object.fromEntries(CSONT.map(c => [c, [...(T.alap[c] || [0, 0, 0])]]));
  const UJJ = []; for (const s of ['left', 'right']) for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const p of ['Proximal', 'Intermediate', 'Distal']) UJJ.push([cs(s + f + p), s === 'left' ? 1 : -1, f]);
  const fulL = vrm.scene.getObjectByName('Ful_L'), fulR = vrm.scene.getObjectByName('Ful_R'), fL0 = fulL?.quaternion.clone(), fR0 = fulR?.quaternion.clone(), qe = new THREE.Quaternion(), eu = new THREE.Euler();
  const FL = .55, E = {}, em = vrm.expressionManager; let all = 'alap', mozd = null, mozdVeg = 0, mozdKezd = 0, kovMogg = 12, erz = '', erzVeg = 0, pisl = 2, pislT = -1, rezz = 3, sim = 0, simX = 0, simIdo = 0, ravasz = 0, vallE = 0, merg = 0, bokN = 0, bokT = -9, fulT = -9, fulK = 0, dacIr = 1, szajFn = null, mx = 0, my = 0, tx = 0, ty = 0;
  const simit = (a, b, dt, s) => a + (b - a) * (1 - Math.exp(-dt * s));
  let arcX = {}; const kif = (n, v, dt, s = 12) => { if (arcX[n]) v = Math.max(v, arcX[n]); E[n] = simit(E[n] || 0, v, dt, s); em.setValue(n, E[n]); };
  /* a szív, amit a két tenyere közt tart */
  const szA = new THREE.MeshPhongMaterial({ color: '#ff3d6e', emissive: '#ff1f57', emissiveIntensity: .42, shininess: 90, specular: '#ffd0dc', transparent: true });
  const szivM = (() => { const s = new THREE.Shape(); s.moveTo(0, -.9); s.bezierCurveTo(-.32, -.55, -1, -.18, -1, .34); s.bezierCurveTo(-1, .98, -.2, 1.02, 0, .5); s.bezierCurveTo(.2, 1.02, 1, .98, 1, .34); s.bezierCurveTo(1, -.18, .32, -.55, 0, -.9); const g = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelThickness: .26, bevelSize: .2, bevelSegments: 8, curveSegments: 24 }); g.translate(0, 0, -.11); const m = new THREE.Mesh(g, szA); m.visible = false; m.renderOrder = 6; szin.add(m); return m; })();
  /* pír az arcon (simogatásnál) */
  const pirT = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = (i % n) / (n - 1) * 2 - 1, y = Math.floor(i / n) / (n - 1) * 2 - 1, r = Math.max(0, 1 - Math.hypot(x, y)); d.set([255, 92, 128, 255 * Math.min(1, r * r * (3 - 2 * r) * 1.1)], i * 4); } const t = new THREE.DataTexture(d, n, n); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })();
  const pir = new THREE.MeshBasicMaterial({ map: pirT, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const k of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.05, .03), pir); m.position.set(k * .049, .032, -.088); m.rotation.y = k * .52; m.renderOrder = 5; fej.add(m); }
  /* a lap: fogás közben az ujjhegy szögét követi (a gerincnél késik, ezért ívben hajlik), elengedve átdől a túloldalra */
  const LP = { be: false, fogott: false, hegy: .38, to: .38, v: 0 }, lv = new THREE.Vector3(), L0 = .38, L1V = Math.PI - .38;
  function lapMozg(dt, fog) {
    if (fog && !LP.be) { LP.be = LP.fogott = true; LP.hegy = LP.to = L0; LP.v = 0; }
    if (!LP.be || !kellK.visible) { LP.be = false; lapF.visible = false; return; }
    if (LP.fogott) {
      kellK.updateWorldMatrix(true, false); kellK.worldToLocal(lv.set(-.02, 0, 0).applyMatrix4(nyers('rightIndexDistal').matrixWorld)); const a = Math.atan2(-(lv.z + .012), -lv.x), c2 = Math.min(1.95, Math.max(LP.hegy, a > -.5 ? a : L0));
      LP.v = simit(LP.v, (c2 - LP.hegy) / Math.max(dt, .008), dt, 10); LP.hegy = c2; LP.to = simit(LP.to, L0 + (LP.hegy - L0) * .55, dt, 14); if (!fog || LP.hegy > 1.9) { LP.fogott = false; LP.v = Math.max(1.5, LP.v); }
    } else { LP.v = Math.min(9, LP.v + 16 * dt); LP.to = Math.min(L1V, LP.to + LP.v * dt * 1.25); LP.hegy = Math.min(L1V, LP.hegy + (LP.to > LP.hegy - .25 ? LP.v : LP.v * .45) * dt); if (LP.to >= L1V - .01 && LP.hegy >= L1V - .01) LP.be = false; }
    lapF.visible = LP.be; const p = lapF.children[0].geometry.attributes.position, n = 12; let x = 0, z = 0;
    for (let i = 0; i <= n; i++) { p.setXYZ(i, x, .076, z); p.setXYZ(i + n + 1, x, -.076, z); const a = LP.to + (LP.hegy - LP.to) * 1.5 * ((i + .5) / n); x -= Math.cos(a) * .108 / n; z -= Math.sin(a) * .108 / n; }
    p.needsUpdate = true; lapF.children[0].geometry.computeVertexNormals();
  }
  const KQ = {};
  const lok = { a: 0, va: 0, b: 0, vb: 0 };   // a bökés lökése: oldalra (a) és hátra (b), visszarugózik
  function lep(t, dt) {
    for (let k = 0; k < 2; k++) { const h = dt / 2; lok.va += (-190 * lok.a - 11 * lok.va) * h; lok.a += lok.va * h; lok.vb += (-190 * lok.b - 11 * lok.vb) * h; lok.b += lok.vb * h; }
    borzol = Math.max(0, borzol - dt * .45); if (sim > .6) bokN = 0;
    sim = Math.max(0, sim - dt * .75); simIdo = sim > .15 ? simIdo + dt : Math.max(0, simIdo - dt * 2); const S = Math.min(1, sim * 1.6);
    if (mozd && t > mozdVeg) mozd = null; if (erz && t > erzVeg) erz = '';
    if (all !== 'alap' || mozd || sim > 0 || erz) kovMogg = Math.max(kovMogg, t + 9); else if (t > kovMogg) { kovMogg = t + 15 + Math.random() * 20; api.mozdul(valaszt()); }   // tétlenül időnként csinál valamit
    const sz = all === 'beszel' && szajFn ? szajFn() : null, hang = sz ? Math.min(1, sz.aa + sz.ih + sz.ou + sz.ee + sz.oh) : 0;
    const MG = mozd === 'mogg', AL = !mozd && (all === 'beszel' ? beszMozg(t, dt, hang) : all === 'gondol' ? gondMozg(t) : all === 'ir' ? GOND.ir : null), C = KOR[mozd] || AL, mi = AL ? t - qT : t - mozdKezd, X = C?.x?.(mi) || {}; if (X.jel && t - jelT > X.jel[1]) { jelT = t; o.jel?.(X.jel[0]); }
    const P = C ? C.p(mi) : T[mozd || all] || T.alap;
    for (const c of CSONT) if (!KAR.has(c)) { const cel = P[c] || [0, 0, 0], m = most[c]; for (let i = 0; i < 3; i++) m[i] = simit(m[i], cel[i], dt, AL ? 5 : C ? 8 : mozd ? 13 : 5); }
    const karS = 1 - Math.exp(-dt * (AL ? 9 * (AL.seb || 1) : C ? 8 : mozd ? 13 : 5)), karS2 = AL ? 1 - Math.exp(-dt * 13 * (AL.seb || 1)) : 1;   // két lépcsőben: lágyan indul és érkezik
    const l = Math.sin(t * 1.55), b = cs('chest'), be = 0; mx = simit(mx, tx, dt, 4); my = simit(my, ty, dt, 4);
    const R = (c, x = 0, y = 0, z = 0) => { const n = cs(c), q = X[c]; if (!n) return; if (q) { x += q[0]; y += q[1]; z += q[2]; }
      if (KAR.has(c)) { const m = P[c] || [0, 0, 0]; (KQ[c] ||= n.quaternion.clone()).slerp(qe.setFromEuler(eu.set(m[0] + x, m[1] + y, m[2] + z)), karS); n.quaternion.slerp(KQ[c], AL ? Math.min(karS2, 6.5 * dt / Math.max(1e-4, n.quaternion.angleTo(KQ[c]))) : 1); } else { const m = most[c]; n.rotation.set(m[0] + x, m[1] + y, m[2] + z); } };
    cs('hips').position.y = csipoY + (X.bob || 0); for (const c of ['leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg']) R(c); sapkaX = simit(sapkaX, X.sap || 0, dt, 20); kellek.rotation.set(sapkaX * .07, 0, sapkaX * .04);
    vallE = simit(vallE, X.vall || 0, dt, 12); R('leftShoulder', 0, 0, -.2 * vallE); R('rightShoulder', 0, 0, .2 * vallE);
    { const kk = AL?.kel; kSz = simit(kSz, kk === 'konyv' && mi > .35 ? 1 : 0, dt, 11); tSz = simit(tSz, kk === 'tomb' && mi > .3 ? 1 : 0, dt, 11); kellK.visible = kSz > .03; tomb.visible = toll.visible = tSz > .03; kellK.scale.setScalar(Math.max(.03, kSz)); tomb.scale.setScalar(Math.max(.03, tSz)); toll.scale.setScalar(Math.max(.03, tSz)); lapMozg(dt, kk === 'konyv' && !!X.fog); }
    R('hips', 0, .03 * Math.sin(t * .5), .012 * Math.sin(t * .8)); R('spine', .012 * l + lok.b * .35, lok.a * .15, -.012 * Math.sin(t * .8) + lok.a * .3); R('chest', .016 * l + lok.b * .35, .02 * Math.sin(t * .6 + 1) + lok.a * .2, lok.a * .25);
    const TI = mozd === 'tiszteleg' ? .15 : C ? C.ti ?? .3 : mozd === 'dacos' ? .1 : 1;   // tisztelgésnél mozdulatlan, előre néz
    R('neck', -my * .12 * TI, mx * .2 * TI); R('head', -my * .18 * TI + .02 * Math.sin(t * .9) + hang * .035 * be - S * (.13 + .02 * Math.sin(t * 5)) + lok.b, lok.a * .5 + (mx * .32 + .04 * Math.sin(t * .43)) * (1 - S * .8) * TI,  lok.a + .035 * Math.sin(t * .67) + be * .05 * Math.sin(t * 1.3) + S * (simX * .2 + .035 * Math.sin(t * 3.2)));
    kellek.position.y = -.006 * S * (1 + Math.sin(t * 9)); pir.opacity = simit(pir.opacity, S ? Math.min(.8, .25 + simIdo * .3) * S : 0, dt, 4);
    R('leftUpperArm', 0, 0, .015 * l); R('rightUpperArm', 0, 0, -.015 * l * TI + be * .03 * Math.sin(t * 2.1)); R('leftLowerArm', 0, be * (-.14 * Math.sin(t * 1.9)), 0); R('rightLowerArm', 0, be * .2 * Math.sin(t * 2.3 + 1), mozd === 'integet' ? .32 * Math.sin(t * 9) : 0); R('leftHand'); R('rightHand', 0, 0, be * .12 * Math.sin(t * 2.6));
    const okol = P === T.gondol ? 1.05 : P === T.integet ? .04 : C?.okol ?? (P === T.vigyazz || P === T.hatul ? .75 : P === T.nyujt ? .12 : .32); for (const [n, s, f] of UJJ) if (n) { const fesz = (P === T.tiszteleg || P === T.kemlel) && s < 0; n.rotation.y = simit(n.rotation.y, fesz && n === cs('right' + f + 'Proximal') ? { Index: -.13, Middle: -.05, Ring: .05, Little: .14 }[f] : 0, dt, 8); const U = (AL?.ujF?.(mi) || C?.uj)?.[s < 0 ? 'r' : 'l']; n.rotation.z = simit(n.rotation.z, s * (U ? (f === 'Index' ? U[0] : U[1]) - (X.ujT ? .22 * X.ujT * (s < 0) : 0) : MG && s < 0 && P !== T.hideg ? (f === 'Index' ? .06 : 1.25) : fesz ? 0 : P === T.gondol && s < 0 && f === 'Index' ? .2 : okol), dt, U ? 11 : MG ? 9 : 6); }
    HUV.forEach((h, i) => { if (h) h.rotation.y = simit(h.rotation.y, i && (P === T.tiszteleg || P === T.kemlel) ? -.62 : i && MG && P !== T.hideg ? -.5 : 0, dt, 8); });
    // fülrezzenés
    if (t > rezz) rezz = t + 2.5 + Math.random() * 5; const fr = rezz - t < .28 ? Math.sin((rezz - t) * 45) * .16 : 0, fg = (all === 'gondol' ? .08 * Math.sin(t * 2.2) : all === 'figyel' ? .1 * Math.sin(t * 5) * (Math.sin(t * .9) > .3) : 0), fb = t - fulT < .5 ? Math.sin((t - fulT) * 42) * .5 * (1 - (t - fulT) * 2) : 0, MF = Math.max(S, merg * .8, X.ful || 0);
    if (fulL) { fulL.quaternion.copy(fL0).multiply(qe.setFromEuler(eu.set(.35 * MF, 0, fr * (1 - S) + fg + FL * MF + (fulK > 0 ? fb : 0)))); fulR.quaternion.copy(fR0).multiply(qe.setFromEuler(eu.set(.35 * MF, 0, fg - FL * MF + (fulK < 0 ? fb : 0) - (X.fulR || 0)))); }
    // arc: pislogás, érzelem, száj
    if (t > pisl) { pislT = t; pisl = t + 2 + Math.random() * 3.5; } const pp = t - pislT, cs2 = erz === 'happy' ? 0 : pp < .07 ? pp / .07 : pp < .17 ? 1 - (pp - .07) / .1 : 0; ravasz = simit(ravasz, MG ? 1 : 0, dt, 5); em.setValue('blink', erz === 'happy' ? 0 : Math.min(1, Math.max(0, cs2, S, ravasz * .12, X.blink || 0))); merg = simit(merg, erz === 'angry' || mozd === 'dacos' ? 1 : 0, dt, 9); em.setValue('angry', Math.max(ravasz * .85, merg * .9, X.arc?.angry || 0));
    arcX = X.arc || {}; kif('happy', erz === 'happy' ? .85 : MG ? .14 : 0, dt, 8); kif('relaxed', erz === 'happy' || erz === 'surprised' || erz === 'angry' || mozd === 'dacos' || MG || C && X.arc ? 0 : S > .1 ? .75 : .22, dt, 5); kif('sad', erz === 'sad' && !AL ? .7 : erz === 'sad' ? .5 : 0, dt, 6); kif('Surprised', erz === 'surprised' ? .8 : 0, dt, 9);
    for (const n of ['aa', 'ih', 'ou', 'ee', 'oh']) kif(n, sz ? sz[n] * .85 : n === 'ou' && merg > .3 ? .3 : 0, dt, 28);
    nez.position.set((mozd === 'dacos' ? 1.8 * dacIr : 0) + mx * 1.6 * (AL ? AL.ti : C ? .2 : 1) + (X.szem?.[0] || 0), 1.42 - my * 1.1 * (AL ? AL.ti : C ? .3 : 1) + (X.szem?.[1] || 0), 2.6);
    { const q = X.sziv; szivM.visible = !!q && q[0] > .02 && q[1] < .99; if (szivM.visible) { szivM.scale.setScalar(.074 * q[0]); szivM.position.set(0, 1.235 + q[1] * .16, .245 + q[1] * .75); szivM.rotation.y = .22 * Math.sin(t * 2.2) * (1 - q[1]); szA.opacity = 1 - lep3(q[1], .55, 1); } }
    farokRajz(t, S > .2 || erz === 'happy' || X.farok ? X.farok || 1 : mozd && !C ? 1 : be ? .5 : 0); vrm.update(dt);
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
    if (!fut) return; requestAnimationFrame(kor); if (document.hidden || !vaszon.clientWidth || ms < kov) return; kov = ms + (all === 'gondol' || all === 'ir' ? 38 : 28);   // gondolkodás közben ritkábban rajzol (a videókártya a modellé)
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
      for (const [n, s] of [[fulL, 1], [fulR, -1]]) if (n) { const p = new THREE.Vector3().setFromMatrixPosition(n.matrixWorld); p.y += .045; p.x += s * .02 * Math.sign(p.x * s || 1); if (tav2(pr(p)) < e * .56) { fulK = s; return 'ful'; } }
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
    allapot(a) { const elo = all; all = T[a] ? a : 'alap'; if (all !== 'alap' && KOR[mozd]) mozd = null; if (all !== elo) { if (all === 'gondol') { qKezd = ido; qVeg = -1; qTema = ''; } if (all === 'ir') { qT = ido; if (elo === 'gondol' && ido - qKezd > 5) { mozd = 'heureka'; mozdKezd = ido; mozdVeg = ido + KOR.heureka.h; erz = ''; } } if (all === 'beszel') { gVeg = -1; gC = null; } } },
    /* min gondolkodik: 'konyv' (emlékeket olvas), 'ir' (összegez) vagy '' */
    most: () => mozd || (all === 'gondol' ? qN : all === 'beszel' ? gN : all),
    tema(x) { if (x === qTema) return; qTema = GOND[x] ? x : ''; if (qTema) qVeg = Math.min(qVeg, ido + 1.2); },
    mondat(s) { if (all === 'beszel') mondatra(String(s), ido); }, szaj(fn) { szajFn = fn; },
    mozdul(m) { if (m === 'koszon') m = KATONA.has(ruhaMost) ? 'tiszteleg' : 'integet'; mozd = T[m] || KOR[m] ? m : null; KOR[m]?.indul?.(); mozdKezd = ido; mozdVeg = ido + (KOR[m] ? KOR[m].h : m === 'tiszteleg' ? 2.6 : 1.9); if (m === 'tiszteleg' || KOR[m]) erz = ''; else api.erzes('happy', 2.2); },
    erzes(e, mp = 2.5) { erz = e; erzVeg = ido + mp; }, tav(x) { tav = x; meret(); },
    leall() { fut = false; ro?.disconnect(); removeEventListener('pointermove', eger); VRMUtils.deepDispose(vrm.scene); r.dispose(); r.forceContextLoss?.(); },
    /* fejlesztéshez: egy gesztus / gondolkodó mozdulat rögzítve */
    proba(n) { if (GESZT[n]) { api.allapot('beszel'); gesztus(ido, n, 99); } else if (n === 'ir') api.allapot('ir'); else if (GOND[n]) { api.allapot('gondol'); qN = n; qT = ido; qVeg = ido + 99; } else api.mozdul(n); },
    nez(x, y) { tx = x; ty = y; },
    csontok: () => Object.fromEntries(['rightUpperArm', 'leftUpperArm', 'rightLowerArm', 'leftLowerArm', 'head'].map(c => [c, cs(c).quaternion.clone()])),
    teszt1(dt) { ido += dt; lep(ido, dt); },
    teszt(n, dt = 1 / 30) { for (let i = 0; i < n; i++) { ido += dt; lep(ido, dt); } meret(); r.render(szin, cam); },
  };
  return api;
}
