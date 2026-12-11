/* HGWS LOCSOLÓLIGA – megjelenítés (Three.js): stadion, aréna, autók, labda, turbóláng, robbanások, kamera. A szimulációt csak olvassa. */
import * as THREE from 'three';
import { EffectComposer } from '../atemelotelep/lib/addons/postprocessing/EffectComposer.js?v=202612111717';
import { RenderPass } from '../atemelotelep/lib/addons/postprocessing/RenderPass.js?v=202612111717';
import { UnrealBloomPass } from '../atemelotelep/lib/addons/postprocessing/UnrealBloomPass.js?v=202612111717';
import { ShaderPass } from '../atemelotelep/lib/addons/postprocessing/ShaderPass.js?v=202612111717';
import { L, WD, H, R, GW, GH, GD, BR, PADS, MAXV, SUPER, CUT, arena } from './sim.js?v=202612111717';
import { loadCars, makeCar } from '../locsolovaros/src/models.js?v=202612111717';

/* valódi autómodellek (a Locsoló Város készletéből); amíg nem jönnek le – vagy ?rajzolt mellett – a kódból rajzolt kocsi marad */
const KOCSIK = ['sport', 'sport2', 'izomauto', 'sport3', 'kupe', 'izomauto2'], kocsikKesz = loadCars(KOCSIK).catch(() => false);

export const SZIN = [0x1f74ff, 0xff7a1a], SZINCSS = ['#2f8bff', '#ff8a2a'];
const LANG = [0x59c8ff, 0xffb74a], GK = 'hgws-locsololiga-graf';
const V = (a, o = new THREE.Vector3()) => o.set(a[0], a[1], a[2]);
function vaszon(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/* gyep: nyírt csíkok, vonalak, a két tizenhatos csapatszínnel; u = x, v = z (a −z, kék térfél a kép tetején) */
const gyep = () => vaszon(2048, 2616, (g, w, h) => {
  const N = 14; for (let i = 0; i < N; i++) { g.fillStyle = i % 2 ? '#2c8a3d' : '#257a35'; g.fillRect(0, i * h / N, w, h / N + 1); }
  for (let i = 0; i < 60000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 5); }
  for (let i = 0; i < 10; i += 2) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(i * w / 10, 0, w / 10, h); }
  let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(31,116,255,.5)'); gr.addColorStop(.22, 'rgba(31,116,255,0)'); gr.addColorStop(.78, 'rgba(255,122,26,0)'); gr.addColorStop(1, 'rgba(255,122,26,.5)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  gr = g.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, h * .62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,10,5,.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const s = w / (2 * WD); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, s * 8, 0, 7); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, s * .7, 0, 7); g.fill();
  for (const [y, c, f] of [[0, '#bfdcff', 'rgba(31,116,255,.22)'], [h, '#ffd9b5', 'rgba(255,122,26,.22)']]) { const y0 = y ? y - s * 13 : 0; g.fillStyle = f; g.fillRect(w / 2 - s * 15, y0, s * 30, s * 13); g.strokeStyle = c; g.lineWidth = 9; g.strokeRect(w / 2 - s * 15, y0, s * 30, s * 13); g.strokeRect(w / 2 - s * GW, y ? y - s * 5 : 0, s * GW * 2, s * 5); }
  g.fillStyle = 'rgba(255,255,255,.13)'; g.font = '900 300px Inter,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * .3); g.rotate(Math.PI); g.fillText('HGWS', 0, 0); g.restore(); g.fillText('HGWS', w / 2, h * .7);
});
const racs = () => { const s = 64, W2 = 3 * s, H2 = Math.round(Math.sqrt(3) * s), t = vaszon(W2, H2, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineJoin = 'round';
  for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * s, cy + Math.sin(a) * s * h / (Math.sqrt(3) * s)); } g.closePath(); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.82, 1.42); return t; };
const halo = () => { const t = vaszon(64, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 6); return t; };
const folt = () => vaszon(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
/* labda: világos panelek sötét hatszögvarratokkal */
const labdaTex = () => vaszon(1024, 512, (g, w, h) => { g.fillStyle = '#e9eef5'; g.fillRect(0, 0, w, h); const r = 46, dx = r * 1.732, dy = r * 1.5; g.lineWidth = 9; g.strokeStyle = '#1b2638';
  for (let j = -1; j * dy < h + r; j++) for (let i = -1; i * dx < w + dx; i++) { const cx = i * dx + (j & 1 ? dx / 2 : 0), cy = j * dy; g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); if ((i + j * 2) % 5 === 0) { g.fillStyle = '#2f8bff'; g.fill(); } g.stroke(); } });
const lelato = () => { const t = vaszon(2048, 512, (g, w, h) => { g.fillStyle = '#0a1220'; g.fillRect(0, 0, w, h); for (let r = 0; r < 40; r++) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, r * h / 40, w, 3); }
  for (let i = 0; i < 30000; i++) { const y = Math.floor(Math.random() * 40) * h / 40 + 4, x = Math.random() * w, kek = Math.random() < .5 + (x / w - .5) * -.5; g.fillStyle = `hsl(${kek ? 214 : 24},${35 + Math.random() * 45}%,${18 + Math.random() * 34}%)`; g.fillRect(x, y, 7, 7); }
  for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(8, 1); return t; };
const eg = () => vaszon(16, 512, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#01030a'); r.addColorStop(.42, '#071634'); r.addColorStop(.5, '#3b2a66'); r.addColorStop(.54, '#b0553a'); r.addColorStop(.6, '#0a0f1c'); r.addColorStop(1, '#03060c'); g.fillStyle = r; g.fillRect(0, 0, w, h); });

/* az aréna hálója a szimuláció arena() függvényével egyező alakban: nyolcszögű alaprajz (levágott sarkok), a falak ívvel futnak a padlóba és a mennyezetbe, a kapuk helyén nyílás.
   0. anyag: gyep (padló + az ív alsó fele), 1. anyag: fal */
function arenaGeo() {
  const pos = [], uv = [], idx = [[], []], T = Math.tan(Math.PI / 8), a = WD - CUT, b = L - CUT;
  const v = (x, y, z, u, w) => { pos.push(x, y, z); uv.push(u, w); return pos.length / 3 - 1; }, gy = (x, y, z) => v(x, y, z, (x + WD) / (2 * WD), (z + L) / (2 * L));
  const racs = (m, i0, i1, oszl, f) => { const ids = [], n = oszl + 1; for (let i = i0; i <= i1; i++) for (let j = 0; j <= oszl; j++) ids.push(f(i, j / oszl)); for (let i = 0; i < i1 - i0; i++) for (let j = 0; j < oszl; j++) { const p = ids[i * n + j], q = ids[i * n + j + 1], r = ids[(i + 1) * n + j], s = ids[(i + 1) * n + j + 1]; idx[m].push(p, q, r, q, s, r); } };
  // profil alulról felfelé: [mélység a faltól befelé, magasság, ívhossz]
  const prof = []; let ih = 0; const pp = (t, y) => { if (prof.length) { const e = prof[prof.length - 1]; ih += Math.hypot(t - e[0], y - e[1]); } prof.push([t, y, ih]); };
  for (let i = 0; i <= 6; i++) { const f = i / 6 * Math.PI / 2; pp(R - R * Math.sin(f), R - R * Math.cos(f)); } const kapuSor = prof.length; for (const y of [GH, 8.2, 10, 11.6]) pp(0, y);
  for (let i = 0; i <= 6; i++) { const f = (1 - i / 6) * Math.PI / 2; pp(R - R * Math.sin(f), H - R + R * Math.cos(f)); } const N = prof.length - 1;
  const elek = [[a, L, GW, L, T, 0], [GW, L, -GW, L, 0, 0, 1], [-GW, L, -a, L, 0, T], [-a, L, -WD, b, T, T], [-WD, b, -WD, -b, T, T], [-WD, -b, -a, -L, T, T], [-a, -L, -GW, -L, T, 0], [-GW, -L, GW, -L, 0, 0, 1], [GW, -L, a, -L, 0, T], [a, -L, WD, -b, T, T], [WD, -b, WD, b, T, T], [WD, b, a, L, T, T]];
  const gyuru = []; let ker = 0;
  for (const [ax, az, bx, bz, tA, tB, kapu] of elek) { const hossz = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / hossz, dz = (bz - az) / hossz; let nx = -dz, nz = dx; if (nx * (ax + bx) + nz * (az + bz) > 0) { nx = -nx; nz = -nz; }
    const pont = (i, s) => { const [t, y] = prof[i], x0 = ax + dx * t * tA, z0 = az + dz * t * tA, x1 = bx - dx * t * tB, z1 = bz - dz * t * tB; return [x0 + (x1 - x0) * s + nx * t, y, z0 + (z1 - z0) * s + nz * t]; }, oszl = Math.max(2, Math.round(hossz / 1.5)), k0 = ker;
    if (!kapu) racs(0, 0, 3, oszl, (i, s) => gy(...pont(i, s)));
    racs(1, kapu ? kapuSor : 3, N, oszl, (i, s) => { const p = pont(i, s); return v(p[0], p[1], p[2], (k0 + s * hossz) / 4, prof[i][2] / 4); });
    if (kapu) { const sz = Math.sign(az); gyuru.push([ax, sz * (L - R)], [bx, sz * (L - R)]); const q = [gy(ax, 0, sz * (L - R)), gy(bx, 0, sz * (L - R)), gy(ax, 0, az), gy(bx, 0, bz)]; idx[0].push(q[0], q[1], q[2], q[1], q[3], q[2]);   // sík padló a kapu szájában
      for (const x of [ax, bx]) { const s0 = gy(x, 0, az); let e = gy(x, 0, sz * (L - R)); for (let i = 1; i <= 6; i++) { const u = gy(x, prof[i][1], sz * (L - prof[i][0])); idx[0].push(s0, e, u); e = u; } } }                                    // az ív vége a kapufánál
    else { const p0 = pont(0, 0), p1 = pont(0, 1); gyuru.push([p0[0], p0[2]], [p1[0], p1[2]]); }
    ker += hossz; }
  // sík padló és mennyezet (a falaktól R-rel beljebb)
  for (const [m, y, f] of [[0, 0, gy], [1, H, (x, yy, z) => v(x, yy, z, x / 4, z / 4)]]) { const c = f(0, y, 0), ids = gyuru.map(p => f(p[0], y, p[1])); for (let i = 0; i < ids.length; i++) idx[m].push(c, ids[i], ids[(i + 1) % ids.length]); }
  // a falak csúcsszíne: lent erős, felfelé halványul; a két vég csapatszínű
  const n = pos.length / 3, col = new Float32Array(n * 3), kek = new THREE.Color(0x2f7dff), nar = new THREE.Color(0xff7a22), koz = new THREE.Color(0x8fd0ff), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1], t = pos[i * 3 + 2] / L, f = .16 + 1.1 * Math.exp(-y / 5); c.copy(koz).lerp(t < 0 ? kek : nar, Math.min(1, Math.abs(t) * 1.25)).multiplyScalar(f); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex([...idx[0], ...idx[1]]); g.addGroup(0, idx[0].length, 0); g.addGroup(idx[0].length, idx[1].length, 1); g.computeVertexNormals(); return g;
}

function kihuz(pontok, szel, perem = .03) { const s = new THREE.Shape(); pontok.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p[0], p[1])); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: szel - perem * 2, bevelEnabled: true, bevelThickness: perem, bevelSize: perem, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -szel / 2 + perem); g.rotateY(-Math.PI / 2); return g; }
function valodiAuto(csapat, sajat, env, idx) {
  const fest = new THREE.MeshStandardMaterial({ color: SZIN[csapat], metalness: .75, roughness: .24, envMap: env, envMapIntensity: 1.25 }), o = makeCar(KOCSIK[idx % KOCSIK.length], fest); if (!o) return null;
  const g = new THREE.Group(), s = 1.66 / o.dims.l, hz = o.dims.l * s / 2, teto = o.dims.h * s * .7 - .36 /* a csomagtartó magassága */; o.g.scale.setScalar(s); o.g.rotation.y = Math.PI; o.g.position.y = -.36; g.add(o.g);
  o.g.traverse(m => { if (!m.isMesh) return; m.castShadow = true; if (m.material.envMap !== env) { m.material.envMap = env; m.material.needsUpdate = true; } });
  for (const l of [...o.L.F, ...o.L.R]) if (l) l.castShadow = false; o.L.hl.emissiveIntensity = 1.4; o.L.tl.emissiveIntensity = 1.2;
  const sotet = new THREE.MeshStandardMaterial({ color: 0x0b0e14, metalness: .6, roughness: .35, envMap: env }), add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(new THREE.BoxGeometry(o.dims.w * s * .96, .022, .2), sajat ? new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: .8, roughness: .25, envMap: env }) : sotet, 0, teto + .13, -hz + .1).rotation.x = -.12;   // légterelő (a sajáté arany)
  for (const x of [-1, 1]) add(new THREE.BoxGeometry(.03, .2, .08), sotet, x * o.dims.w * s * .3, teto + .03, -hz + .12);
  const fuv = add(new THREE.CylinderGeometry(.05, .065, .1, 12), sotet, 0, -.1, -hz); fuv.rotation.x = Math.PI / 2;
  const lg = new THREE.ConeGeometry(.13, 1, 12, 1, true); lg.translate(0, -.5, 0); lg.rotateX(Math.PI / 2);
  const lang = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: LANG[csapat], transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); lang.position.set(0, -.08, -hz - .08); lang.visible = false; g.add(lang);
  g.userData.lang = lang; g.userData.kerek = o.wheels.map(w => w.mesh); g.userData.elso = o.wheels.filter(w => w.front).map(w => w.pivot); g.userData.kr = o.dims.r * s; return g;
}
function autoModell(csapat, sajat, env, idx = 0) {
  const valodi = valodiAuto(csapat, sajat, env, idx); if (valodi) return valodi;
  const g = new THREE.Group(), szin = SZIN[csapat], fest = new THREE.MeshStandardMaterial({ color: szin, metalness: .7, roughness: .28, envMap: env, envMapIntensity: 1.1 }), sotet = new THREE.MeshStandardMaterial({ color: 0x0b0e14, metalness: .6, roughness: .35, envMap: env }),
    uveg = new THREE.MeshStandardMaterial({ color: 0x0a1626, metalness: .9, roughness: .08, envMap: env, envMapIntensity: 1.6 }), gumi = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: .85 }), feher = new THREE.MeshStandardMaterial({ color: 0xf2f5fa, metalness: .3, roughness: .4, envMap: env });
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(kihuz([[-.72, -.12], [-.7, -.22], [.62, -.22], [.74, -.12], [.73, -.02], [.3, .09], [-.58, .12], [-.73, .1]], .84), fest);                 // kasztni
  add(kihuz([[.3, .08], [.06, .27], [-.34, .29], [-.58, .12]], .66, .02), uveg);                                                                 // üvegház
  add(kihuz([[.1, .268], [.04, .285], [-.33, .3], [-.4, .27]], .6, .015), fest);                                                                 // tető
  add(new THREE.BoxGeometry(.2, .012, .5), feher, 0, .092, .5).rotation.x = -.19; add(new THREE.BoxGeometry(.2, .012, .34), feher, 0, .305, -.15).rotation.x = .04;   // csík
  add(new THREE.BoxGeometry(.8, .06, .1), sotet, 0, -.19, .72);                                                                                  // első szpojler
  add(new THREE.BoxGeometry(.94, .025, .22), sajat ? new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: .8, roughness: .25, envMap: env }) : sotet, 0, .3, -.66).rotation.x = -.12;
  for (const x of [-.34, .34]) { add(new THREE.BoxGeometry(.035, .17, .09), sotet, x, .2, -.64);
    add(new THREE.BoxGeometry(.17, .045, .03), new THREE.MeshBasicMaterial({ color: 0xffffff }), x * .88, -.05, .745).castShadow = false; add(new THREE.BoxGeometry(.2, .035, .03), new THREE.MeshBasicMaterial({ color: 0xff2a2a }), x * .8, .04, -.745).castShadow = false; }
  const kg = new THREE.CylinderGeometry(.19, .19, .16, 18); kg.rotateZ(Math.PI / 2); const fg = new THREE.CylinderGeometry(.115, .115, .17, 6); fg.rotateZ(Math.PI / 2);
  const iv = new THREE.CylinderGeometry(.245, .245, .2, 14, 1, false, -Math.PI / 2, Math.PI); iv.rotateZ(Math.PI / 2); g.userData.kerek = [];
  for (const [x, z] of [[-.44, .44], [.44, .44], [-.44, -.45], [.44, -.45]]) { const k = add(kg, gumi, x, -.17, z); k.add(new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: .9, roughness: .2, envMap: env }))); g.userData.kerek.push(k); add(iv, fest, x * .98, -.15, z); }
  const fuv = add(new THREE.CylinderGeometry(.1, .13, .16, 12), sotet, 0, -.03, -.76); fuv.rotation.x = Math.PI / 2;
  const lg = new THREE.ConeGeometry(.13, 1, 12, 1, true); lg.translate(0, -.5, 0); lg.rotateX(Math.PI / 2);                                       // turbóláng (a csúcsa hátrafelé)
  const lang = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: LANG[csapat], transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); lang.position.set(0, -.03, -.82); lang.visible = false; g.add(lang); g.userData.lang = lang;
  return g;
}
function nevTabla(nev, szin) { const t = vaszon(256, 64, (g, w, h) => { g.font = '800 30px Inter,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(nev, w / 2, h / 2, w - 10); g.fillStyle = szin; g.fillText(nev, w / 2, h / 2, w - 10); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(2.6, .65, 1); s.renderOrder = 5; return s; }

const Veg = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); } void main(){ vec3 c = aces(texture2D(tDiffuse, vUv).rgb * 1.05); c = pow(c, vec3(1.0/2.2)); float d = distance(vUv, vec2(0.5)); c *= 1.0 - 0.32 * smoothstep(0.42, 0.85, d); gl_FragColor = vec4(c, 1.0); }' };

const NP = 3000;
export class Rajz {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const s = this.s = new THREE.Scene(); s.fog = new THREE.Fog(0x0a1630, 120, 420);
    this.cam = new THREE.PerspectiveCamera(92, 1, .08, 900); this.cp = new THREE.Vector3(0, 30, -70); this.cl = new THREE.Vector3(); this.razas = 0; this.t = 0;
    // környezet a fényes felületek tükröződéséhez
    const es = new THREE.Scene(); es.background = new THREE.Color(0x0a1426); for (const [c, x, y, z, m] of [[0xffffff, 0, 30, 0, 28], [0x4d8dff, 0, 6, -40, 22], [0xff8a3a, 0, 6, 40, 22], [0xbfd8ff, 40, 12, 0, 16], [0xbfd8ff, -40, 12, 0, 16]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(m, m * .5), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); es.add(p); }
    const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(es, .03).texture; pm.dispose();
    s.add(new THREE.HemisphereLight(0xd6e6ff, 0x2a4a34, 1.25)); const nap = this.nap = new THREE.DirectionalLight(0xfff4e0, 2.3); nap.position.set(14, 80, 8); nap.castShadow = true; nap.shadow.mapSize.set(2048, 2048); const sc = nap.shadow.camera; sc.left = -WD - 2; sc.right = WD + 2; sc.top = L + GD; sc.bottom = -L - GD; sc.near = 20; sc.far = 110; nap.shadow.bias = -.0006; nap.shadow.normalBias = .03; s.add(nap);
    // aréna
    const fal = new THREE.MeshBasicMaterial({ map: racs(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }), padlo = new THREE.MeshStandardMaterial({ map: Object.assign(gyep(), { flipY: false }), side: THREE.DoubleSide, roughness: .95, metalness: 0, envMap: this.env, envMapIntensity: .25 });
    const ag = arenaGeo(), ar = new THREE.Mesh(ag, [padlo, fal]); ar.receiveShadow = true; ar.renderOrder = 1; s.add(ar);
    s.add(new THREE.Mesh(ag, [new THREE.MeshBasicMaterial({ visible: false }), new THREE.MeshBasicMaterial({ color: 0x0a1930, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false })]));
    const ht = halo(); for (const sz of [-1, 1]) { const cs = sz < 0 ? 0 : 1, c = SZIN[cs], k = new THREE.Mesh(new THREE.BoxGeometry(2 * GW, GH, GD), new THREE.MeshBasicMaterial({ map: ht, color: 0x9fb4cc, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false })); k.position.set(0, GH / 2, sz * (L + GD / 2)); s.add(k);
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.35) }); for (const x of [-GW, GW]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, GH, 10), m); p.position.set(x, GH / 2, sz * L); s.add(p); } const kl = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 2 * GW + .4, 10), m); kl.rotation.z = Math.PI / 2; kl.position.set(0, GH, sz * L); s.add(kl);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(2 * GW, GD), new THREE.MeshStandardMaterial({ color: c, roughness: .9, emissive: c, emissiveIntensity: .25 })); f.rotation.x = -Math.PI / 2; f.position.set(0, .015, sz * (L + GD / 2)); f.receiveShadow = true; s.add(f);
      const gl = new THREE.PointLight(c, 60, 34, 1.6); gl.position.set(0, 4, sz * (L - 3)); s.add(gl); }
    // stadion: égbolt, talaj, lelátó, tetőfény, reflektorok
    const egb = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 16), new THREE.MeshBasicMaterial({ map: eg(), side: THREE.BackSide, fog: false, depthWrite: false })); s.add(egb);
    const tal = new THREE.Mesh(new THREE.CircleGeometry(300, 48), new THREE.MeshBasicMaterial({ color: 0x05090f })); tal.rotation.x = -Math.PI / 2; tal.position.y = -.4; s.add(tal);
    const prof = [[62, -1], [62, 3.5], [78, 14], [96, 28], [116, 46], [121, 46], [121, -1]].map(p => new THREE.Vector2(p[0], p[1])), lel = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), new THREE.MeshBasicMaterial({ map: lelato(), color: 0xb9c2d0, side: THREE.DoubleSide })); lel.scale.z = 1.22; s.add(lel);
    const teto = new THREE.Mesh(new THREE.LatheGeometry([[97, 55], [123, 47], [129, 60], [101, 63], [97, 55]].map(p => new THREE.Vector2(p[0], p[1])), 64), new THREE.MeshBasicMaterial({ color: 0x0d1626, side: THREE.DoubleSide })); teto.scale.z = 1.22; s.add(teto);
    const kiv = vaszon(1024, 320, (g, w, h) => { const r = g.createLinearGradient(0, 0, w, 0); r.addColorStop(0, '#0b3a9a'); r.addColorStop(.5, '#0a1220'); r.addColorStop(1, '#a8480c'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 150px Inter,Arial,sans-serif'; g.fillText('LOCSOLÓLIGA', w / 2, h * .46, w - 60); g.font = '800 44px Inter,Arial,sans-serif'; g.fillStyle = '#9fd4ff'; g.fillText('HGWS  ·  HALÁSZ GERGELY WATERING SOLUTIONS', w / 2, h * .82, w - 60); g.strokeStyle = '#6cf0ff'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); });
    for (const sz of [-1, 1]) { const k = new THREE.Mesh(new THREE.PlaneGeometry(58, 18), new THREE.MeshBasicMaterial({ map: kiv, color: new THREE.Color(1.5, 1.5, 1.5), fog: false })); k.position.set(0, 39, sz * 124); k.rotation.y = sz > 0 ? Math.PI : 0; k.rotation.x = sz * .28; s.add(k); }
    const gy = new THREE.Mesh(new THREE.TorusGeometry(98, .9, 6, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xbfdcff).multiplyScalar(1.25), fog: false })); gy.rotation.x = Math.PI / 2; gy.position.y = 54.5; gy.scale.y = 1.22; s.add(gy);
    const ft = this.ft = folt(); for (const [x, z] of [[-84, -104], [84, -104], [-84, 104], [84, 104], [-112, 0], [112, 0]]) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, color: new THREE.Color(0xeaf3ff).multiplyScalar(1.5), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); f.position.set(x * .92, 58, z * .92); f.scale.set(20, 20, 1); s.add(f);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.4, 60, 6), new THREE.MeshBasicMaterial({ color: 0x0c1322 })); t.position.set(x * .92, 28, z * .92); s.add(t); }
    // labda
    this.labda = new THREE.Mesh(new THREE.SphereGeometry(BR, 40, 28), new THREE.MeshStandardMaterial({ map: labdaTex(), roughness: .32, metalness: .15, envMap: this.env, envMapIntensity: .9, emissive: 0x9fb8d8, emissiveIntensity: .16 })); this.labda.castShadow = true; s.add(this.labda);
    this.lFeny = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, color: 0xcfe6ff, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false })); this.lFeny.scale.set(4.4, 4.4, 1); s.add(this.lFeny);
    this.lArny = this.arny(1.25); this.gyuru = new THREE.Mesh(new THREE.RingGeometry(BR * 1.05, BR * 1.25, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6, depthWrite: false })); this.gyuru.rotation.x = -Math.PI / 2; s.add(this.gyuru);
    // turbótöltők
    this.pads = PADS.map(P => { const g = new THREE.Group(), szin = new THREE.Color(P[2] ? 0xffc23d : 0xffe08a), m = new THREE.MeshBasicMaterial({ color: szin.clone().multiplyScalar(P[2] ? 2.2 : 1.5), transparent: true }); const a = new THREE.Mesh(new THREE.CylinderGeometry(P[2] ? 1.35 : .5, P[2] ? 1.5 : .6, .08, 24), m); a.position.y = .04; g.add(a);
      if (P[2]) { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), m); o.position.y = 1; g.add(o); g.userData.o = o; const f = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.3, 5, 16, 1, true), new THREE.MeshBasicMaterial({ color: szin, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); f.position.y = 2.5; g.add(f); g.userData.f = f; }
      g.position.set(P[0], 0, P[1]); g.userData.m = m; s.add(g); return g; });
    // részecskék, lökéshullám
    const pg = new THREE.BufferGeometry(); this.pp = new Float32Array(NP * 3).fill(-50); this.pc = new Float32Array(NP * 3); this.pv = new Float32Array(NP * 3); this.pl = new Float32Array(NP); this.pk = new Float32Array(NP * 3); this.pi = 0;
    pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(this.pc, 3)); this.pg = pg;
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .55, map: ft, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })); pts.frustumCulled = false; s.add(pts);
    this.hullam = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); this.hullam.visible = false; s.add(this.hullam); this.hT = 9;
    this.villan = new THREE.PointLight(0xffffff, 0, 90, 1.2); s.add(this.villan);
    // utómunka: ragyogás + tónus
    this.comp = null; try { const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(r, rt); this.comp.addPass(new RenderPass(s, this.cam)); this.comp.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .5, 1)); this.comp.addPass(new ShaderPass(Veg)); } catch (e) { console.warn(e); this.comp = null; }
    kocsikKesz.then(ok => { if (ok && this.uv && this.autok.length) this.vilag(...this.uv); });   // ha meccs közben érkeznek meg a modellek
    this.autok = []; this.ballCam = true; this.elozo = { hit: 0 }; this.le = new THREE.Vector3(); this.lp = new THREE.Vector3(0, BR, 0);
    const q = +new URLSearchParams(location.search).get('graf') || +localStorage.getItem(GK) || 0; this.auto = !q; this.mer = { n: 0, s: 0 }; this.w = 1; this.h = 1; this.minoseg = q || 2;
  }
  /* 2: szép (árnyék, ragyogás), 1: gyors */
  get minoseg() { return this.q; }
  set minoseg(q) { this.q = q; this.nap.castShadow = q > 1; for (const a of this.autok) a.a.visible = q < 2; this.meret(this.w, this.h); }
  valt() { this.minoseg = this.q > 1 ? 1 : 2; this.auto = false; localStorage.setItem(GK, this.q); }
  arny(m) { const a = new THREE.Mesh(new THREE.PlaneGeometry(m * 2, m * 2), new THREE.MeshBasicMaterial({ map: this.ft, color: 0x000000, transparent: true, opacity: .6, depthWrite: false })); a.rotation.x = -Math.PI / 2; this.s.add(a); return a; }
  meret(w, h) { this.w = w; this.h = h; const pr = Math.min(this.q > 1 ? 2 : 1.25, devicePixelRatio || 1); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); if (this.comp) { this.comp.setPixelRatio(pr); this.comp.setSize(w, h); } this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /* új meccs: autók felépítése */
  vilag(w, en) { this.uv = [w, en]; for (const a of this.autok) { this.s.remove(a.g); this.s.remove(a.a); if (a.n) this.s.remove(a.n); } this.en = en;
    this.autok = w.cars.map((c, i) => { const g = autoModell(c.team, i === en, this.env, i), o = { g, a: this.arny(1.1), p: V(c.p), q: new THREE.Quaternion(c.q[0], c.q[1], c.q[2], c.q[3]), e: new THREE.Vector3(), n: null, el: 0 }; this.s.add(g);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), new THREE.MeshBasicMaterial({ map: this.ft, color: SZIN[c.team], transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.y = -.33; g.add(f);   // alsó fény
      if (i !== en) { o.n = nevTabla(c.name, c.team ? '#ffc79a' : '#a9d2ff'); this.s.add(o.n); } return o; }); this.le.set(0, 0, 0); this.lp = V(w.b.p); }
/* hálózati pillanatkép előtt / után: a látott hely nem ugrik, a különbség fokozatosan tűnik el */
  elott(w) { this._e = w.cars.map(c => [c.p[0], c.p[1], c.p[2]]); this._b = [...w.b.p]; }
  utan(w) { w.cars.forEach((c, i) => { const a = this.autok[i], o = this._e[i]; if (!a || !o) return; a.e.x += o[0] - c.p[0]; a.e.y += o[1] - c.p[1]; a.e.z += o[2] - c.p[2]; if (a.e.lengthSq() > 30) a.e.set(0, 0, 0); });
    this.le.x += this._b[0] - w.b.p[0]; this.le.y += this._b[1] - w.b.p[1]; this.le.z += this._b[2] - w.b.p[2]; if (this.le.lengthSq() > 30) this.le.set(0, 0, 0); }
  /* merre van a labda a képernyőn (egységvektor a közepétől); null, ha jól látszik */
  labdaIrany() { const v = this.lp.clone().project(this.cam), mog = v.z > 1; if (!mog && Math.abs(v.x) < .82 && Math.abs(v.y) < .8) return null; let x = v.x, y = -v.y; if (mog) { x = -x; y = -y; } const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; }
  szor(x, y, z, vx, vy, vz, r, g, b, el) { const i = this.pi = (this.pi + 1) % NP, k = i * 3; this.pp[k] = x; this.pp[k + 1] = y; this.pp[k + 2] = z; this.pv[k] = vx; this.pv[k + 1] = vy; this.pv[k + 2] = vz; this.pk[k] = r; this.pk[k + 1] = g; this.pk[k + 2] = b; this.pl[i] = el; }
  robban(p, szin, n = 520, ero = 26) { const c = new THREE.Color(szin); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u), v = ero * (.25 + Math.random()), fe = Math.random() < .25; this.szor(p[0], p[1], p[2], Math.cos(a) * s * v, Math.abs(u) * v, Math.sin(a) * s * v, fe ? 2 : c.r * 2, fe ? 2 : c.g * 2, fe ? 2 : c.b * 2, .8 + Math.random() * 1.1); }
    if (n > 200) { this.hullam.position.set(p[0], p[1], p[2]); this.hullam.material.color.set(szin); this.hullam.visible = true; this.hT = 0; this.villan.position.set(p[0], Math.max(3, p[1]), p[2]); this.villan.color.set(szin); } this.razas = Math.max(this.razas, n > 200 ? 1 : .4); }

  kep(w, dt, ex, nezo) {
    this.t += dt; const b = w.b, s = this.s, kE = Math.exp(-dt * 10), kQ = 1 - Math.exp(-dt * 28), tq = new THREE.Quaternion(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), szep = this.q > 1;
    if (this.auto && dt > 0) { const m = this.mer; if (++m.n > 40) { m.s += dt; if (m.n === 160) { if (m.s / 120 > .03) this.minoseg = 1; this.auto = false; } } }     // lassú gépen magától a gyors beállítás
    w.cars.forEach((c, i) => { const a = this.autok[i]; if (!a) return; a.e.multiplyScalar(kE); const el = c.dead > 0;
      if (el && !a.el) this.robban(c.p, SZIN[c.team], 160, 13); a.el = el; a.g.visible = !el; a.a.visible = !el && !szep; if (a.n) a.n.visible = !el; if (el) return;
      a.p.set(c.p[0] + c.v[0] * ex + a.e.x, c.p[1] + c.v[1] * ex + a.e.y, c.p[2] + c.v[2] * ex + a.e.z); tq.set(c.q[0], c.q[1], c.q[2], c.q[3]); a.q.slerp(tq, kQ);
      a.g.position.copy(a.p); a.g.quaternion.copy(a.q); const sp = Math.hypot(c.v[0], c.v[1], c.v[2]); for (const k of a.g.userData.kerek) k.rotation.x += sp * dt / (a.g.userData.kr || .19) * (c.gnd ? 1 : .3) * (a.g.userData.kr ? -1 : 1);
      if (!szep) { a.a.position.set(a.p.x, .03, a.p.z); const hk = Math.max(0, 1 - a.p.y / 9); a.a.material.opacity = .6 * hk; a.a.visible = hk > .02 && Math.abs(a.p.z) < L + GD; }
      if (a.n) a.n.position.set(a.p.x, a.p.y + 1.25, a.p.z);
      const lang = a.g.userData.lang; lang.visible = !!c.bst; if (c.bst) { const szuper = sp > SUPER, cs = c.team; lang.scale.set(1 + Math.random() * .25, 1 + Math.random() * .25, (szuper ? 1.7 : 1.15) + Math.random() * .5);
        tv.set(0, -.03, -1.1).applyQuaternion(a.q).add(a.p); tv2.set(0, 0, -1).applyQuaternion(a.q);
        for (let k = 0; k < 3; k++) this.szor(tv.x, tv.y, tv.z, c.v[0] * .6 + tv2.x * 5 + (Math.random() - .5) * 1.8, c.v[1] * .6 + tv2.y * 5 + (Math.random() - .5) * 1.8, c.v[2] * .6 + tv2.z * 5 + (Math.random() - .5) * 1.8, cs ? 1.6 : .35, cs ? .8 : 1, cs ? .25 : 1.8, .3 + Math.random() * .35); }
      else if (sp > SUPER && c.gnd) for (const x of [-.44, .44]) { tv.set(x, -.3, -.5).applyQuaternion(a.q).add(a.p); this.szor(tv.x, tv.y, tv.z, 0, .3, 0, 1, 1, 1, .35); }                 // hangsebesség: fehér csík a kerekek mögött
      if (c.gnd && c.in.h && sp > 6 && Math.random() < .6) { tv.set((Math.random() - .5) * .9, -.32, -.5).applyQuaternion(a.q).add(a.p); this.szor(tv.x, tv.y, tv.z, (Math.random() - .5) * 2, 1.2, (Math.random() - .5) * 2, .5, .6, .5, .5); }   // farolás: felvert gyep
    });
    // labda
    this.le.multiplyScalar(kE); this.labda.visible = this.gyuru.visible = this.lFeny.visible = !b.gone; this.lArny.visible = !b.gone && !szep;
    if (!b.gone) { const lp = this.labda.position; lp.set(b.p[0] + b.v[0] * ex + this.le.x, b.p[1] + b.v[1] * ex + this.le.y, b.p[2] + b.v[2] * ex + this.le.z); this.lFeny.position.copy(lp);
      const sv = Math.hypot(b.v[0], b.v[2]), s3 = Math.hypot(sv, b.v[1]); if (sv > .05) { tv.set(b.v[2], 0, -b.v[0]).normalize(); tq.setFromAxisAngle(tv, sv * dt / BR); this.labda.quaternion.premultiply(tq); }
      this.lArny.position.set(lp.x, .035, lp.z); this.gyuru.position.set(lp.x, .04, lp.z); this.lArny.material.opacity = .65 * Math.max(.15, 1 - lp.y / 14); this.gyuru.material.opacity = lp.y > 1.6 ? .6 : 0;
      this.lp.copy(lp); if (s3 > 16) this.szor(lp.x + (Math.random() - .5) * .6, lp.y + (Math.random() - .5) * .6, lp.z + (Math.random() - .5) * .6, 0, 0, 0, .8, .9, 1.2, .45);                                       // gyors labda: csóva
      if (b.hit !== this.elozo.hit && b.hs > .4) for (let i = 0; i < 26; i++) this.szor(lp.x, lp.y, lp.z, (Math.random() - .5) * 12, Math.random() * 7, (Math.random() - .5) * 12, 1.6, 1.6, 1.6, .35); }
    this.elozo.hit = b.hit;
    this.pads.forEach((g, i) => { const on = w.pads[i] <= 0, u = g.userData; u.m.opacity = on ? (.8 + Math.sin(this.t * 5 + i) * .2) : .1; if (u.o) { u.o.visible = u.f.visible = on; u.o.position.y = 1 + Math.sin(this.t * 3 + i) * .14; u.o.rotation.y = this.t * 1.5; } });
    // részecskék, lökéshullám
    for (let i = 0; i < NP; i++) { if (this.pl[i] <= 0) continue; const k = i * 3; this.pl[i] -= dt; const f = Math.max(0, Math.min(1, this.pl[i] * 2.5)); this.pv[k + 1] -= 5 * dt; this.pp[k] += this.pv[k] * dt; this.pp[k + 1] += this.pv[k + 1] * dt; this.pp[k + 2] += this.pv[k + 2] * dt;
      if (this.pp[k + 1] < .05) { this.pp[k + 1] = .05; this.pv[k + 1] *= -.3; } this.pc[k] = this.pk[k] * f; this.pc[k + 1] = this.pk[k + 1] * f; this.pc[k + 2] = this.pk[k + 2] * f; if (this.pl[i] <= 0) this.pp[k + 1] = -50; }
    this.pg.attributes.position.needsUpdate = this.pg.attributes.color.needsUpdate = true;
    if (this.hT < 1) { this.hT += dt * 1.1; const k = Math.min(1, this.hT), e = 1 - (1 - k) * (1 - k); this.hullam.scale.setScalar(1 + e * 34); this.hullam.material.opacity = .55 * (1 - k); this.villan.intensity = 900 * (1 - k); if (k >= 1) { this.hullam.visible = false; this.villan.intensity = 0; } }
    // kamera
    const cam = this.cam, me = nezo ? null : this.autok[this.en], mc = nezo ? null : w.cars[this.en]; let cp = tv, cl = tv2, fov = 92;
    if (!me) { const a = this.t * .1; cp.set(Math.sin(a) * 52, 15 + Math.sin(a * 1.7) * 5, Math.cos(a) * 66); cl.copy(this.lp).multiplyScalar(.6); cl.y = 2; fov = 58; }
    else { const P = me.p, d = new THREE.Vector3(); let vis = !b.gone && this.ballCam && mc.dead <= 0;
      if (vis) { d.subVectors(this.lp, P); const hl = Math.hypot(d.x, d.z); if (hl < .6) vis = false; else { d.y = Math.max(-.25 * hl, Math.min(.9 * hl, d.y)); d.normalize(); } }
      if (!vis) { d.set(0, 0, 1).applyQuaternion(me.q); if (mc.dead > 0) d.subVectors(this.cl, this.cp); d.y *= .45; if (d.lengthSq() < .01) d.set(0, 0, 1); d.normalize(); }
      cp.copy(P).addScaledVector(d, -3.9); cp.y += 1.35 - d.y * .6; cl.copy(P).addScaledVector(d, 7); cl.y += .75; fov = 90 + 14 * Math.min(1, Math.hypot(mc.v[0], mc.v[1], mc.v[2]) / MAXV) + (mc.bst ? 5 : 0);
      cp.x = Math.max(-WD + .6, Math.min(WD - .6, cp.x)); cp.y = Math.max(.45, Math.min(H - .5, cp.y)); const zl = Math.abs(cp.x) < GW - .6 && cp.y < GH - .5 ? L + GD - .6 : L - .6; cp.z = Math.max(-zl, Math.min(zl, cp.z));
      const fa = arena(cp.x, cp.y, cp.z); if (fa.d < .6) { cp.x += fa.n[0] * (.6 - fa.d); cp.y += fa.n[1] * (.6 - fa.d); cp.z += fa.n[2] * (.6 - fa.d); } }   // a kamera a ferde sarkokban és az íveken is bent marad
    this.cp.lerp(cp, 1 - Math.exp(-dt * (me ? 11 : 2))); if (me) { const dx = this.cp.x - me.p.x, dy = this.cp.y - me.p.y, dz = this.cp.z - me.p.z, dl = Math.hypot(dx, dy, dz); if (dl < 2.9) { if (dl < .05) this.cp.copy(cp); else this.cp.set(me.p.x + dx / dl * 2.9, Math.max(me.p.y + .9, me.p.y + dy / dl * 2.9), me.p.z + dz / dl * 2.9); } } this.cl.lerp(cl, 1 - Math.exp(-dt * (me ? 16 : 3))); cam.position.copy(this.cp);
    if (this.razas > .01) { cam.position.x += (Math.random() - .5) * this.razas; cam.position.y += (Math.random() - .5) * this.razas; this.razas *= Math.exp(-dt * 5); }
    cam.lookAt(this.cl); if (Math.abs(cam.fov - fov) > .1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
    if (szep && this.comp) this.comp.render(dt); else this.r.render(s, cam);
  }
}
