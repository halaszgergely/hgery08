/* HGWS LOCSOLÓLIGA – megjelenítés (Three.js): aréna, autók, labda, turbó-vízsugár, kamera. A szimulációt csak olvassa. */
import * as THREE from 'three';
import { L, WD, H, R, GW, GH, GD, BR, PADS, MAXV, SUPER } from './sim.js?v=202612071028';

export const SZIN = [0x2f8bff, 0xff8a2a], SZINCSS = ['#2f8bff', '#ff8a2a'];
const V = (a, o = new THREE.Vector3()) => o.set(a[0], a[1], a[2]);
function vaszon(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/* a pálya gyepe: csíkok, vonalak, a két térfél csapatszínnel; u = x, v = z (a −z kék térfél a kép tetején) */
const gyep = () => vaszon(1024, 1308, (g, w, h) => {
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#0d2a4a' : '#0b2440'; g.fillRect(0, i * h / 16, w, h / 16 + 1); }
  let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(47,139,255,.34)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(255,138,42,.34)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; const s = w / (2 * WD); for (let x = 0; x < w; x += s * 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += s * 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, s * 8, 0, 7); g.stroke();
  for (const [y, c] of [[0, '#6fb4ff'], [h, '#ffb070']]) { g.strokeStyle = c; g.lineWidth = 6; const d = y ? -1 : 1; g.strokeRect(w / 2 - s * 14, y - (y ? s * 12 : 0), s * 28, s * 12); g.strokeRect(w / 2 - s * GW, y + d * 3 - (y ? 3 : 0), s * GW * 2, 2); }
  g.fillStyle = 'rgba(255,255,255,.1)'; g.font = '900 150px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * .27); g.rotate(Math.PI); g.fillText('HGWS', 0, 0); g.restore(); g.fillText('HGWS', w / 2, h * .73);
});
const racs = () => { const t = vaszon(128, 128, (g, w, h) => { g.fillStyle = 'rgba(10,24,48,.55)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,190,255,.9)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const halo = c => { const t = vaszon(64, 64, (g, w, h) => { g.strokeStyle = c; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 8, 0); g.lineTo(i * 8, h); g.moveTo(0, i * 8); g.lineTo(w, i * 8); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); return t; };
const folt = () => vaszon(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const labdaTex = () => vaszon(512, 256, (g, w, h) => { g.fillStyle = '#eef6ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f7cff'; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { g.beginPath(); g.arc((i + (j % 2) / 2) * w / 8 + w / 16, (j + .5) * h / 4, 20, 0, 7); g.fill(); }
  g.strokeStyle = '#0b3d91'; g.lineWidth = 5; for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(0, j * h / 4); g.lineTo(w, j * h / 4); g.stroke(); } });
const lelato = () => { const t = vaszon(1024, 128, (g, w, h) => { g.fillStyle = '#081426'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const y = Math.random() * h; g.fillStyle = `hsla(${Math.random() < .5 ? 210 : 28},${40 + Math.random() * 50}%,${35 + Math.random() * 40}%,${.25 + y / h * .5})`; g.fillRect(Math.random() * w, y, 3, 3); }
  g.fillStyle = 'rgba(160,210,255,.9)'; for (let i = 0; i < 16; i++) g.fillRect(i * w / 16 + 20, 4, 24, 5); }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t; };

/* lekerekített doboz a szimuláció arena() függvényével egyező alakban; a kapuk helyén lyuk */
function arenaGeo() {
  const g = new THREE.BoxGeometry(2 * WD, H, 2 * L, 48, 12, 62), p = g.attributes.position, uv = g.attributes.uv, ix = g.index.array, ki = [], csop = [];
  const bx = WD - R, by = H / 2 - R, bz = L - R;
  for (const gr of g.groups) { const m = gr.materialIndex, veg = m >= 4, s = csop.length ? csop[csop.length - 1].start + csop[csop.length - 1].count : 0; let n = 0;
    for (let i = gr.start; i < gr.start + gr.count; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]];
      if (veg) { for (const v of t) { const x = p.getX(v), y = p.getY(v) + H / 2; if (Math.abs(Math.abs(x) - GW) < .76) p.setX(v, Math.sign(x) * GW); if (Math.abs(y - GH) < .76) p.setY(v, GH - H / 2); }
        const cx = (p.getX(t[0]) + p.getX(t[1]) + p.getX(t[2])) / 3, cy = (p.getY(t[0]) + p.getY(t[1]) + p.getY(t[2])) / 3 + H / 2; if (Math.abs(cx) < GW && cy < GH) continue; }
      ki.push(...t); n += 3; }
    csop.push({ start: s, count: n, materialIndex: m === 3 ? 0 : 1 }); }
  for (let v = 0; v < p.count; v++) { let x = p.getX(v), y = p.getY(v), z = p.getZ(v); const mouth = Math.abs(x) < GW - .01 && y + H / 2 < GH - .01;
    const cx = Math.max(-bx, Math.min(bx, x)), cy = Math.max(-by, Math.min(by, y)), cz = mouth ? z : Math.max(-bz, Math.min(bz, z)), dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz);
    if (l > 1e-6) { x = cx + dx / l * R; y = cy + dy / l * R; z = cz + dz / l * R; } p.setXYZ(v, x, y + H / 2, z); }
  // UV: a padlón a teljes gyepkép, a falakon 4 egységenként ismétlődő rács
  for (const gr of g.groups) { const m = gr.materialIndex; for (let i = gr.start; i < gr.start + gr.count; i++) { const v = ix[i], x = p.getX(v), y = p.getY(v), z = p.getZ(v);
    if (m === 3) uv.setXY(v, (x + WD) / (2 * WD), (z + L) / (2 * L)); else if (m < 2) uv.setXY(v, z / 4, y / 4); else if (m === 2) uv.setXY(v, x / 4, z / 4); else uv.setXY(v, x / 4, y / 4); } }
  g.setIndex(ki); g.clearGroups(); for (const c of csop) g.addGroup(c.start, c.count, c.materialIndex); g.computeVertexNormals(); return g;
}

function autoModell(szin, sajat) {
  const g = new THREE.Group(), fest = new THREE.MeshStandardMaterial({ color: szin, metalness: .55, roughness: .32 }), sotet = new THREE.MeshStandardMaterial({ color: 0x0a0f18, metalness: .7, roughness: .25 }), gumi = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: .9 });
  const tg = new THREE.BoxGeometry(.86, .26, 1.42, 1, 1, 4), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const z = tp.getZ(i), y = tp.getY(i); if (y > 0 && z > .3) tp.setY(i, y - (z > .6 ? .13 : .06)); if (y > 0 && z < -.6) tp.setY(i, y + .03); if (Math.abs(z) > .6) tp.setX(i, tp.getX(i) * .9); } tg.computeVertexNormals();
  const test = new THREE.Mesh(tg, fest); test.position.y = -.07; g.add(test);
  const fulke = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .62), sotet); fulke.position.set(0, .13, -.12); g.add(fulke);
  const teto = new THREE.Mesh(new THREE.BoxGeometry(.56, .03, .5), fest); teto.position.set(0, .245, -.14); g.add(teto);
  const szarny = new THREE.Mesh(new THREE.BoxGeometry(.9, .03, .2), sajat ? new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: .6, roughness: .3 }) : sotet); szarny.position.set(0, .27, -.66); g.add(szarny);
  for (const x of [-.34, .34]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.04, .14, .08), sotet); l.position.set(x, .19, -.64); g.add(l); const lam = new THREE.Mesh(new THREE.BoxGeometry(.16, .05, .03), new THREE.MeshBasicMaterial({ color: 0xfff6d0 })); lam.position.set(x * .85, -.03, .7); g.add(lam); }
  const kg = new THREE.CylinderGeometry(.18, .18, .15, 14); kg.rotateZ(Math.PI / 2); g.userData.kerek = [];
  for (const [x, z] of [[-.45, .43], [.45, .43], [-.45, -.43], [.45, -.43]]) { const k = new THREE.Mesh(kg, gumi); k.position.set(x, -.18, z); const f = new THREE.Mesh(new THREE.BoxGeometry(.16, .05, .3), fest); k.add(f); g.add(k); g.userData.kerek.push(k); }
  const fuv = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .14, 10), sotet); fuv.rotation.x = Math.PI / 2; fuv.position.set(0, -.04, -.74); g.add(fuv);
  return g;
}
function nevTabla(nev, szin) { const t = vaszon(256, 64, (g, w, h) => { g.font = '800 30px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(nev, w / 2, h / 2, w - 10); g.fillStyle = szin; g.fillText(nev, w / 2, h / 2, w - 10); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(2.6, .65, 1); s.renderOrder = 5; return s; }

const NP = 1400;
export class Rajz {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color(0x050d1c); s.fog = new THREE.Fog(0x050d1c, 90, 260);
    this.cam = new THREE.PerspectiveCamera(92, 1, .08, 500); this.cp = new THREE.Vector3(0, 30, -70); this.cl = new THREE.Vector3(); this.razas = 0; this.t = 0;
    s.add(new THREE.HemisphereLight(0xcfe4ff, 0x16263c, 1.5)); const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(20, 60, 10); s.add(d);
    const fal = new THREE.MeshBasicMaterial({ map: racs(), transparent: true, opacity: .5, side: THREE.BackSide, depthWrite: false });
    s.add(new THREE.Mesh(arenaGeo(), [new THREE.MeshStandardMaterial({ map: Object.assign(gyep(), { flipY: false }), side: THREE.BackSide, roughness: .85, metalness: .05 }), fal]));
    for (const sz of [-1, 1]) { const c = SZIN[sz < 0 ? 0 : 1], k = new THREE.Mesh(new THREE.BoxGeometry(2 * GW, GH, GD), new THREE.MeshBasicMaterial({ map: halo(SZINCSS[sz < 0 ? 0 : 1]), transparent: true, opacity: .55, side: THREE.BackSide, depthWrite: false })); k.position.set(0, GH / 2, sz * (L + GD / 2)); s.add(k);
      const m = new THREE.MeshBasicMaterial({ color: c }); for (const x of [-GW, GW]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, GH, 8), m); p.position.set(x, GH / 2, sz * L); s.add(p); } const kl = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 2 * GW, 8), m); kl.rotation.z = Math.PI / 2; kl.position.set(0, GH, sz * L); s.add(kl);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(2 * GW, GD), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .25 })); f.rotation.x = -Math.PI / 2; f.position.set(0, .02, sz * (L + GD / 2)); s.add(f); }
    // a stadion: talaj, lelátó, reflektorok
    const tal = new THREE.Mesh(new THREE.CircleGeometry(240, 48), new THREE.MeshBasicMaterial({ color: 0x040a14 })); tal.rotation.x = -Math.PI / 2; tal.position.y = -.3; s.add(tal);
    const lel = new THREE.Mesh(new THREE.CylinderGeometry(118, 84, 46, 48, 1, true), new THREE.MeshBasicMaterial({ map: lelato(), side: THREE.BackSide, fog: false })); lel.position.y = 20; s.add(lel);
    const ft = folt(); for (const [x, z] of [[-70, -80], [70, -80], [-70, 80], [70, 80]]) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, color: 0xdcecff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); f.position.set(x, 52, z); f.scale.set(26, 26, 1); s.add(f); }
    // labda, árnyékok, töltők
    this.labda = new THREE.Mesh(new THREE.SphereGeometry(BR, 36, 24), new THREE.MeshStandardMaterial({ map: labdaTex(), roughness: .45, metalness: .1, emissive: 0x16345c, emissiveIntensity: .5 })); s.add(this.labda);
    this.arnyTex = ft; this.lArny = this.arny(1.25); this.gyuru = new THREE.Mesh(new THREE.RingGeometry(BR * 1.05, BR * 1.22, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false })); this.gyuru.rotation.x = -Math.PI / 2; s.add(this.gyuru);
    this.pads = PADS.map(P => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: P[2] ? 0x6cf0ff : 0x49c6ff, transparent: true }); const a = new THREE.Mesh(new THREE.CylinderGeometry(P[2] ? 1.3 : .55, P[2] ? 1.3 : .55, .05, 20), m); a.position.y = .03; g.add(a);
      if (P[2]) { const o = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), m); o.position.y = .95; g.add(o); g.userData.o = o; } g.position.set(P[0], 0, P[1]); g.userData.m = m; s.add(g); return g; });
    // részecskék (vízsugár, robbanás)
    const pg = new THREE.BufferGeometry(); this.pp = new Float32Array(NP * 3); this.pc = new Float32Array(NP * 3); this.pv = new Float32Array(NP * 3); this.pl = new Float32Array(NP); this.pk = new Float32Array(NP * 3); this.pi = 0;
    pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(this.pc, 3)); this.pg = pg;
    const pm = new THREE.Points(pg, new THREE.PointsMaterial({ size: .5, map: ft, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })); pm.frustumCulled = false; s.add(pm);
    this.autok = []; this.ballCam = true; this.lq = new THREE.Quaternion(); this.elozo = { hit: 0 };
  }
  arny(m) { const a = new THREE.Mesh(new THREE.PlaneGeometry(m * 2, m * 2), new THREE.MeshBasicMaterial({ map: this.arnyTex, color: 0x000000, transparent: true, opacity: .6, depthWrite: false })); a.rotation.x = -Math.PI / 2; this.s.add(a); return a; }
  meret(w, h) { this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /* új meccs: autók felépítése */
  vilag(w, en) { for (const a of this.autok) { this.s.remove(a.g); this.s.remove(a.a); if (a.n) this.s.remove(a.n); } this.en = en;
    this.autok = w.cars.map((c, i) => { const g = autoModell(SZIN[c.team], i === en), o = { g, a: this.arny(1.1), p: V(c.p), q: new THREE.Quaternion(c.q[0], c.q[1], c.q[2], c.q[3]), e: new THREE.Vector3(), n: null, el: 0 }; this.s.add(g);
      if (i !== en) { o.n = nevTabla(c.name, c.team ? '#ffc79a' : '#a9d2ff'); this.s.add(o.n); } return o; }); this.le = new THREE.Vector3(); this.lp = V(w.b.p); }
  /* hálózati pillanatkép előtt / után: a látott hely nem ugrik, a különbség fokozatosan tűnik el */
  elott(w) { this._e = w.cars.map(c => [c.p[0], c.p[1], c.p[2]]); this._b = [...w.b.p]; }
  utan(w) { w.cars.forEach((c, i) => { const a = this.autok[i], o = this._e[i]; if (!a || !o) return; a.e.x += o[0] - c.p[0]; a.e.y += o[1] - c.p[1]; a.e.z += o[2] - c.p[2]; if (a.e.lengthSq() > 30) a.e.set(0, 0, 0); });
    this.le.x += this._b[0] - w.b.p[0]; this.le.y += this._b[1] - w.b.p[1]; this.le.z += this._b[2] - w.b.p[2]; if (this.le.lengthSq() > 30) this.le.set(0, 0, 0); }
  szor(x, y, z, vx, vy, vz, r, g, b, el) { const i = this.pi = (this.pi + 1) % NP, k = i * 3; this.pp[k] = x; this.pp[k + 1] = y; this.pp[k + 2] = z; this.pv[k] = vx; this.pv[k + 1] = vy; this.pv[k + 2] = vz; this.pk[k] = r; this.pk[k + 1] = g; this.pk[k + 2] = b; this.pl[i] = el; }
  robban(p, szin, n = 260, ero = 22) { const c = new THREE.Color(szin); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u), v = ero * (.3 + Math.random()); this.szor(p[0], p[1], p[2], Math.cos(a) * s * v, Math.abs(u) * v, Math.sin(a) * s * v, c.r, c.g, c.b, .8 + Math.random() * .8); } this.razas = Math.max(this.razas, n > 200 ? .9 : .4); }

  kep(w, dt, ex, nezo) {
    this.t += dt; const b = w.b, s = this.s, kE = Math.exp(-dt * 10), kQ = 1 - Math.exp(-dt * 28), tq = new THREE.Quaternion(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
    w.cars.forEach((c, i) => { const a = this.autok[i]; if (!a) return; a.e.multiplyScalar(kE); const el = c.dead > 0;
      if (el && !a.el) this.robban(c.p, SZIN[c.team], 120, 12); a.el = el; a.g.visible = a.a.visible = !el; if (a.n) a.n.visible = !el; if (el) return;
      a.p.set(c.p[0] + c.v[0] * ex + a.e.x, c.p[1] + c.v[1] * ex + a.e.y, c.p[2] + c.v[2] * ex + a.e.z); tq.set(c.q[0], c.q[1], c.q[2], c.q[3]); a.q.slerp(tq, kQ);
      a.g.position.copy(a.p); a.g.quaternion.copy(a.q); const sp = Math.hypot(c.v[0], c.v[1], c.v[2]); for (const k of a.g.userData.kerek) k.rotation.x += sp * dt / .18 * (c.gnd ? 1 : .3);
      a.a.position.set(a.p.x, .03, a.p.z); const hk = Math.max(0, 1 - a.p.y / 9); a.a.material.opacity = .6 * hk; a.a.visible = hk > .02 && Math.abs(a.p.z) < L + GD;
      if (a.n) a.n.position.set(a.p.x, a.p.y + 1.25, a.p.z);
      if (c.bst) { tv.set(0, -.04, -.8).applyQuaternion(a.q).add(a.p); tv2.set(0, 0, -1).applyQuaternion(a.q); const szuper = sp > SUPER;                           // turbó: vízsugár hátrafelé
        for (let k = 0; k < 3; k++) this.szor(tv.x, tv.y, tv.z, c.v[0] + tv2.x * 7 + (Math.random() - .5) * 2.4, c.v[1] + tv2.y * 7 + (Math.random() - .5) * 2.4, c.v[2] + tv2.z * 7 + (Math.random() - .5) * 2.4, szuper ? 1 : .35, szuper ? 1 : .8, 1, .35 + Math.random() * .3); }
    });
    // labda
    this.le.multiplyScalar(kE); this.labda.visible = this.lArny.visible = this.gyuru.visible = !b.gone;
    if (!b.gone) { const lp = this.labda.position; lp.set(b.p[0] + b.v[0] * ex + this.le.x, b.p[1] + b.v[1] * ex + this.le.y, b.p[2] + b.v[2] * ex + this.le.z);
      const sv = Math.hypot(b.v[0], b.v[2]); if (sv > .05) { tv.set(b.v[2], 0, -b.v[0]).normalize(); tq.setFromAxisAngle(tv, sv * dt / BR); this.labda.quaternion.premultiply(tq); }
      this.lArny.position.set(lp.x, .035, lp.z); this.gyuru.position.set(lp.x, .04, lp.z); const hk = Math.max(.15, 1 - lp.y / 14); this.lArny.material.opacity = .65 * hk; this.gyuru.material.opacity = lp.y > 1.6 ? .55 : 0;
      this.lp.copy(lp); if (b.hit !== this.elozo.hit && b.hs > .45) for (let i = 0; i < 14; i++) this.szor(lp.x, lp.y, lp.z, (Math.random() - .5) * 9, Math.random() * 6, (Math.random() - .5) * 9, 1, 1, 1, .3); }
    this.elozo.hit = b.hit;
    this.pads.forEach((g, i) => { const on = w.pads[i] <= 0; g.userData.m.opacity = on ? (.75 + Math.sin(this.t * 5 + i) * .2) : .12; if (g.userData.o) { g.userData.o.visible = on; g.userData.o.position.y = .95 + Math.sin(this.t * 3 + i) * .12; } });
    // részecskék
    for (let i = 0; i < NP; i++) { if (this.pl[i] <= 0) continue; const k = i * 3; this.pl[i] -= dt; const f = Math.max(0, Math.min(1, this.pl[i] * 2.5)); this.pv[k + 1] -= 5 * dt; this.pp[k] += this.pv[k] * dt; this.pp[k + 1] += this.pv[k + 1] * dt; this.pp[k + 2] += this.pv[k + 2] * dt;
      if (this.pp[k + 1] < .05) { this.pp[k + 1] = .05; this.pv[k + 1] *= -.3; } this.pc[k] = this.pk[k] * f; this.pc[k + 1] = this.pk[k + 1] * f; this.pc[k + 2] = this.pk[k + 2] * f; if (this.pl[i] <= 0) this.pp[k + 1] = -50; }
    this.pg.attributes.position.needsUpdate = this.pg.attributes.color.needsUpdate = true;
    // kamera
    const cam = this.cam, me = nezo ? null : this.autok[this.en], mc = nezo ? null : w.cars[this.en]; let cp = tv, cl = tv2, fov = 92;
    if (!me) { const a = this.t * .12; cp.set(Math.sin(a) * 58, 24, Math.cos(a) * 74); cl.copy(this.lp).multiplyScalar(.5); cl.y = 3; fov = 60; }
    else { const P = me.p, d = new THREE.Vector3(); let vis = !b.gone && this.ballCam && mc.dead <= 0;
      if (vis) { d.subVectors(this.lp, P); const hl = Math.hypot(d.x, d.z); if (hl < .6) vis = false; else { d.y = Math.max(-.25 * hl, Math.min(.9 * hl, d.y)); d.normalize(); } }
      if (!vis) { d.set(0, 0, 1).applyQuaternion(me.q); if (mc.dead > 0) d.subVectors(this.cl, this.cp); d.y *= .45; if (d.lengthSq() < .01) d.set(0, 0, 1); d.normalize(); }
      cp.copy(P).addScaledVector(d, -3.7); cp.y += 1.25 - d.y * .6; cl.copy(P).addScaledVector(d, 7); cl.y += .7; fov = 92 + 12 * Math.min(1, Math.hypot(mc.v[0], mc.v[1], mc.v[2]) / MAXV) + (mc.bst ? 4 : 0);
      cp.x = Math.max(-WD + .6, Math.min(WD - .6, cp.x)); cp.y = Math.max(.45, Math.min(H - .5, cp.y)); const zl = Math.abs(cp.x) < GW - .6 && cp.y < GH - .5 ? L + GD - .6 : L - .6; cp.z = Math.max(-zl, Math.min(zl, cp.z)); }
    const kc = 1 - Math.exp(-dt * (me ? 11 : 2)); this.cp.lerp(cp, kc); this.cl.lerp(cl, 1 - Math.exp(-dt * (me ? 16 : 3))); cam.position.copy(this.cp);
    if (this.razas > .01) { cam.position.x += (Math.random() - .5) * this.razas; cam.position.y += (Math.random() - .5) * this.razas; this.razas *= Math.exp(-dt * 5); }
    cam.lookAt(this.cl); if (Math.abs(cam.fov - fov) > .1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
    this.r.render(s, cam);
  }
}
