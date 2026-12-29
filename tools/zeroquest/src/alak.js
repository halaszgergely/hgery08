// ZERO QUEST – szereplők: csontvázas hálók, mozgáskeverő, köpeny, fegyver a kézben
import { T, getBin, tex, alakAnyag, clamp, sst, damp, U } from './motor.js';
const M4 = T.Matrix4, V3 = T.Vector3, Q4 = T.Quaternion;

/* ---------- mozgástár ---------- */
export class Tar {
  constructor(b, nb, q, clips, o = {}) { this.nb = nb; this.q = q; this.c = clips; this.p = o.p || null; this.t = o.t || null; this.mv = o.mv || []; this.nev = b; }
  h(n) { const c = this.c[n]; return (c.f - 1) / c.r; }
}
export let EMBER = null; // közös emberi tár
export async function emberTar() { const { h, a } = await getBin('mozgas'); EMBER = new Tar(h.bones, h.bones.length, a.q, h.clips, { p: a.p }); return EMBER; }

/* ---------- faj: geometria + anyag + csontlista ---------- */
const FAJ = new Map();
export function faj(n) { if (!FAJ.has(n)) FAJ.set(n, betolt(n)); return FAJ.get(n); }
export const AMB = { value: new T.Color(.2, .2, .22) };
async function betolt(n) {
  const { h, a } = await getBin('alak/' + n), nv = a.pos.length / 3, P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), k = h.ext / 65535;
  for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) P[i * 3 + j] = h.mn[j] + a.pos[i * 3 + j] * k; let x = a.nor[i * 2] / 127, y = a.nor[i * 2 + 1] / 127, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const ox = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(ox)) * (y >= 0 ? 1 : -1); } const l = 127 / Math.hypot(x, y, z); N[i * 3] = x * l; N[i * 3 + 1] = y * l; N[i * 3 + 2] = z * l; }
  const at = { position: new T.BufferAttribute(P, 3), normal: new T.BufferAttribute(N, 3, true), uv: new T.BufferAttribute(a.uv, 2, true), skinIndex: new T.BufferAttribute(a.si, 4), skinWeight: new T.BufferAttribute(a.sw, 4, true) };
  const slot = {}, mk = ix => { const g = new T.BufferGeometry(); for (const q in at) g.setAttribute(q, at[q]); g.setIndex(new T.BufferAttribute(ix, 1)); return g; };
  for (const [s, o, c] of h.groups) slot[s] = mk(a.idx.subarray(o, o + c));
  const f = { n, h, at, slot, idx: a.idx, mk, bones: h.bones, em: h.em }; if (h.clips) f.tar = new Tar(h.bones.map(b => b[0]), h.bones.length, a.q, h.clips, { t: a.t, mv: h.mv });
  f.anyag = amb => { const m = new T.MeshStandardMaterial({ map: tex('alak/' + n + '_c.webp', true, false, false), normalMap: tex('alak/' + n + '_n.webp', false, false, false), roughnessMap: tex('alak/' + n + '_r.webp', false, false, false), roughness: 1, metalness: 1, side: T.DoubleSide }); m.metalnessMap = m.aoMap = m.roughnessMap; if (h.em) { m.emissiveMap = tex('alak/' + n + '_e.webp', true, false, false); m.emissive.set(0xffffff); m.emissiveIntensity = 3; } return alakAnyag(m, amb); };
  return f;
}
export function testResz(f, mit) { // a meztelen testből a fedetlen részek
  const B = f.bones.map(b => b[0]), g = b => /^(larm|hand|fa|fb|ta|tb)/.test(b) ? 'g' : /^(thigh|calf|foot|ball)/.test(b) ? 'l' : /^(neck|head)/.test(b) ? 'h' : 'c', src = f.slot.b.index.array, o = [], si = f.at.skinIndex.array; for (let i = 0; i < src.length; i += 3) if (mit.has(g(B[si[src[i] * 4]]))) o.push(src[i], src[i + 1], src[i + 2]); return f.mk(new (src.constructor)(o));
}
export function csontvaz(bones) {
  const L = [], m = new M4(); for (const b of bones) { const o = new T.Bone(); o.name = b[0]; const r = b.slice(2); m.set(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11], 0, 0, 0, 1); m.decompose(o.position, o.quaternion, o.scale); o.scale.set(1, 1, 1); if (b[1] >= 0) L[b[1]].add(o); L.push(o); }
  L[0].updateMatrixWorld(true); return { L, sk: new T.Skeleton(L), ix: Object.fromEntries(L.map((b, i) => [b.name, i])), rest: L.map(b => b.position.clone()) };
}

/* ---------- mozgáskeverő ---------- */
const FELSO = /^(sp2|sp3|neck|head|clav|uarm|larm|hand|fa|fb|ta|tb)/, BAL = /^(clavL|uarmL|larmL|handL|faL|fbL|taL|tbL)/, JOBB = /^(clavR|uarmR|larmR|handR|faR|fbR|taR|tbR)/;
export class Anim {
  constructor(tar, cs) { this.tar = tar; this.cs = cs; this.nb = tar.nb; this.out = new Float32Array(this.nb * 4); this.tmp = new Float32Array(this.nb * 4); this.pp = new Float32Array(3 * Math.max(1, tar.mv.length)); this.tp = new Float32Array(this.pp.length); this.tr = []; this.fel = null; this.fw = 0; this.hk = 1; this.mask = {}; for (const [k, r] of [['f', FELSO], ['b', BAL], ['j', JOBB]]) this.mask[k] = tar.nev.map(n => r.test(n) ? (n === 'sp2' ? .5 : 1) : 0); this.q0 = null; this.kev = 0; this.kevT = 0; this.elso = true; }
  // egyszeri vagy ismétlődő mozgás; a régi póz befagyasztva tűnik el (olcsó és nem ugrik)
  play(n, o = {}) { const c = this.tar.c[n]; if (!c) { console.warn('nincs mozgás', n); return; } const f = o.fade ?? .14; if (!this.elso && f > 0) { this.q0 = this.q0 || new Float32Array(this.nb * 4); this.q0.set(this.out); this.p0 = this.p0 || new Float32Array(this.pp.length); this.p0.set(this.pp); this.kev = this.kevT = f; } else this.kev = 0; this.cur = { n, c, t: o.t || 0, sp: o.sp || 1, loop: !!o.loop, to: o.to, rm: !!o.rm, bl: null }; return this.cur; }
  blend(key, list, o = {}) { if (this.cur && this.cur.bl && this.cur.key === key) { this.cur.bl = list; return this.cur; } const t = this.cur && this.cur.bl ? this.cur.ph : 0; this.play(list[0][0], { ...o, loop: true }); this.cur.bl = list; this.cur.key = key; this.cur.ph = t; return this.cur; }
  over(n, o = {}) { if (!n) { this.fcel = 0; return; } this.fcel = 1; if (this.fel && this.fel.n === n && !o.ujra) return this.fel; this.fel = { n, c: this.tar.c[n], t: o.t || 0, sp: o.sp || 1, loop: !!o.loop, m: this.mask[o.m || 'f'], fi: o.fi || .12, egy: !!o.egy, tart: o.tart }; return this.fel; }
  minta(c, t, loop, out, pos) {
    const q = this.tar.q, nb = this.nb, n = c.f; let x = t * c.r; if (loop && n > 1) { x %= (n - 1); if (x < 0) x += n - 1; } else x = clamp(x, 0, n - 1); const i = Math.min(n - 1, x | 0), j = Math.min(n - 1, i + 1), f = x - i, a = (c.o + i) * nb * 4, b = (c.o + j) * nb * 4, K = 1 / 32767;
    for (let k = 0; k < nb * 4; k += 4) { const x0 = q[a + k], y0 = q[a + k + 1], z0 = q[a + k + 2], w0 = q[a + k + 3]; let x1 = q[b + k], y1 = q[b + k + 1], z1 = q[b + k + 2], w1 = q[b + k + 3]; const s = x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0 ? -f : f, g = 1 - f; out[k] = (x0 * g + x1 * s) * K; out[k + 1] = (y0 * g + y1 * s) * K; out[k + 2] = (z0 * g + z1 * s) * K; out[k + 3] = (w0 * g + w1 * s) * K; }
    if (this.tar.p) { const P = this.tar.p, A = (c.o + i) * 3, B = (c.o + j) * 3; for (let k = 0; k < 3; k++) pos[k] = (P[A + k] * (1 - f) + P[B + k] * f) / 8000; } else { const m = this.tar.mv.length, P = this.tar.t, A = (c.o + i) * m * 3, B = (c.o + j) * m * 3; for (let k = 0; k < m * 3; k++) pos[k] = P[A + k] * (1 - f) + P[B + k] * f; }
  }
  static mix(a, b, w, n, mask) { for (let k = 0, i = 0; k < n; k += 4, i++) { const m = mask ? w * mask[i] : w; if (!m) continue; const s = a[k] * b[k] + a[k + 1] * b[k + 1] + a[k + 2] * b[k + 2] + a[k + 3] * b[k + 3] < 0 ? -m : m, g = 1 - m; a[k] = a[k] * g + b[k] * s; a[k + 1] = a[k + 1] * g + b[k + 1] * s; a[k + 2] = a[k + 2] * g + b[k + 2] * s; a[k + 3] = a[k + 3] * g + b[k + 3] * s; } }
  rmAt(c, t) { const P = this.tar.p; const x = clamp(t * c.r, 0, c.f - 1), i = x | 0, j = Math.min(c.f - 1, i + 1), f = x - i, a = (c.o + i) * 3, b = (c.o + j) * 3, z = c.o * 3; return [((P[a] * (1 - f) + P[b] * f) - P[z]) / 8000, -((P[a + 1] * (1 - f) + P[b + 1] * f) - P[z + 1]) / 8000]; }
  // visszaadja a gyökérmozgás-lépést [oldal, előre] (csak rm-es mozgásnál)
  step(dt) {
    const u = this.cur, n = this.nb * 4; this.rx = this.rz = 0; if (!u) return; const o = this.out, P = this.pp;
    if (u.bl) { let d = 0, w = 0; for (const [m, k, sp] of u.bl) { d += this.tar.h(m) / (sp || 1) * k; w += k; } d /= w || 1; u.ph = (u.ph + dt / d) % 1; let a = 0; u.bl.forEach(([m, k], i) => { const c = this.tar.c[m], t = u.ph * this.tar.h(m); if (!i) { this.minta(c, t, true, o, P); a = k; } else if (k > .001) { this.minta(c, t, true, this.tmp, this.tp); a += k; const g = k / a; Anim.mix(o, this.tmp, g, n); for (let q = 0; q < P.length; q++) P[q] += (this.tp[q] - P[q]) * g; } }); }
    else { const t0 = u.t; u.t += dt * u.sp; const h = this.tar.h(u.n); if (u.rm && this.tar.p) { const a = this.rmAt(u.c, t0), b = this.rmAt(u.c, u.t); this.rx = (b[0] - a[0]) * this.hk; this.rz = (b[1] - a[1]) * this.hk; } this.minta(u.c, u.t, u.loop, o, P); if (u.rm && this.tar.p) { const z = u.c.o * 3; P[0] = this.tar.p[z] / 8000; P[1] = this.tar.p[z + 1] / 8000; } u.veg = !u.loop && u.t >= h; }
    if (this.fel) { const f = this.fel, h = this.tar.h(f.n); f.t += dt * f.sp; if (f.egy && f.t > h - .12) this.fcel = 0; this.fw = this.fcel ? Math.min(1, this.fw + dt / f.fi) : Math.max(0, this.fw - dt / .18); if (this.fw <= 0 && !this.fcel) this.fel = null; else { this.minta(f.c, f.tart !== undefined ? Math.min(f.t, f.tart) : f.t, f.loop, this.tmp, this.tp); Anim.mix(o, this.tmp, sst(0, 1, this.fw), n, f.m); } }
    if (this.kev > 0) { this.kev -= dt; const k = clamp(this.kev / this.kevT, 0, 1), g = k * k * (3 - 2 * k); Anim.mix(o, this.q0, g, n); for (let q = 0; q < P.length; q++) P[q] += (this.p0[q] - P[q]) * g; } this.elso = false;
  }
  ir() { const L = this.cs.L, o = this.out; for (let i = 0, k = 0; i < this.nb; i++, k += 4) { const q = L[i].quaternion; q.set(o[k], o[k + 1], o[k + 2], o[k + 3]).normalize(); }
    if (this.tar.p) { const h = this.hk, r = this.cs.rest[1]; if (this.y0) L[0].quaternion.copy(this.y0); L[1].position.set(r.x + this.pp[0] * h - this.cp[0] * h, r.y + (this.pp[1] - this.cp[1]) * h, r.z + (this.pp[2] - this.cp[2]) * h); } else this.tar.mv.forEach((b, i) => L[b].position.set(this.pp[i * 3], this.pp[i * 3 + 1], this.pp[i * 3 + 2])); }
}

/* ---------- fegyverek ---------- */
export const FNEV = ['torott', 'szablya', 'kard', 'pallos', 'tor', 'fokos', 'buzogany', 'landzsa', 'nagyfejsze', 'csakany', 'aso', 'porolykal', 'kasza', 'eskutarto', 'harang', 'bot', 'ij', 'nyil', 'kerekpajzs', 'tarcsa', 'kapupajzs', 'kulacs', 'lampas', 'kehely'];
const FG = {}; let FF = null;
export async function fegyverTar() { FF = await faj('fegyverek'); FNEV.forEach((n, i) => { const g = FF.slot[n], ix = g.index.array, mp = new Map(), P = [], N = [], uv = [], I = [], a = FF.at; for (const v of ix) { let k = mp.get(v); if (k === undefined) { k = mp.size; mp.set(v, k); P.push(a.position.getX(v) - i * 3, -a.position.getZ(v), a.position.getY(v)); N.push(a.normal.getX(v), -a.normal.getZ(v), a.normal.getY(v)); uv.push(a.uv.getX(v), a.uv.getY(v)); } I.push(k); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); o.setIndex(I); o.computeBoundingBox(); FG[n] = o; }); }
export const fgeo = n => FG[n];
let fegyM = null;
export function fegyverMesh(n, amb) { const m = amb ? FF.anyag(amb) : (fegyM = fegyM || FF.anyag(AMB)); const o = new T.Mesh(FG[n], m); o.castShadow = true; o.name = n; return o; }

/* ---------- alak ---------- */
const _m = new M4(), _m2 = new M4(), _v = new V3(), _q = new Q4(), _w = new V3();
export class Alak {
  constructor() { this.g = new T.Group(); this.amb = { value: new T.Color(.2, .2, .22) }; this.fegy = {}; this.mesh = []; this.mats = []; this.old = 0; this.vill = new T.Color(0, 0, 0); this.meret = 1; }
  async ember(ruha, o = {}) { // ruha: egy készlet neve vagy {h,c,g,l}
    const reszek = []; if (typeof ruha === 'string') { const f = await faj(ruha); for (const s in f.slot) if (!(ruha === 'lepel' && s === 'b' && o.fedett)) reszek.push([f, f.slot[s]]); }
    else { const al = await faj('lepel'), sz = new Set(['c', 'g', 'l', 'h']); for (const s of ['h', 'c', 'g', 'l']) if (ruha[s]) { const f = await faj(ruha[s]); if (f.slot[s]) { reszek.push([f, f.slot[s]]); if (ruha[s] !== 'lepel') sz.delete(s); } } if (ruha.h && ruha.h !== 'lepel') sz.delete('h'); else reszek.push([al, al.slot.b2]); if (sz.size) reszek.push([al, testResz(al, sz)]); }
    this.epit(reszek, reszek[0][0].bones, EMBER); return this;
  }
  async leny(n, o = {}) { const f = await faj(n); this.epit(Object.values(f.slot).map(g => [f, g]), f.bones, f.tar || EMBER, f.h.hk); return this; }
  epit(R, bones, tar, hk) {
    const elo = this.cs; if (elo) { for (const m of this.mesh) { this.g.remove(m); } this.mats.forEach(m => m.dispose()); this.mesh = []; this.mats = []; } else { this.cs = csontvaz(bones); this.g.add(this.cs.L[0]); this.an = new Anim(tar, this.cs); this.an.hk = hk || 1; this.an.cp = [0, .05, .917]; if (tar.p) { const r = R[0][0].bones[1]; this.an.cp = EMBERPEL; } this.an.y0 = tar.p ? this.cs.L[0].quaternion.clone() : null; }
    const mm = new Map(); for (const [f, g] of R) { let m = mm.get(f); if (!m) { m = f.anyag(this.amb); m.userData.vill = { value: this.vill }; m.userData.old = this.oldU = this.oldU || { value: 0 }; mm.set(f, m); this.mats.push(m); } const s = new T.SkinnedMesh(g, m); s.bind(this.cs.sk, new M4()); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; this.g.add(s); this.mesh.push(s); }
    if (this.cs.ix.cpA1 !== undefined) this.kopeny = this.kopeny || new Kopeny(this);
  }
  csont(n) { return this.cs.L[this.cs.ix[n]]; }
  fegyver(kez, n, o = {}) { const b = this.csont(kez === 'b' ? 'handL' : 'handR'); if (this.fegy[kez]) { b.remove(this.fegy[kez]); this.fegy[kez] = null; } if (!n) return null; const m = fegyverMesh(n, this.amb); m.material.userData.old = this.oldU; m.material.userData.vill = { value: this.vill }; if (o.r) m.rotation.set(...o.r); if (o.p) m.position.set(...o.p); if (o.s) m.scale.setScalar(o.s); b.add(m); this.fegy[kez] = m; m.userData.hossz = FG[n].boundingBox.max.z; m.userData.hatra = FG[n].boundingBox.min.z; return m; }
  step(dt, V) { this.an.step(dt); this.an.ir(); if (this.utan) this.utan(dt); this.g.updateMatrixWorld(true); if (this.kopeny) this.kopeny.step(dt); if (this.csik) this.csik.step(dt); }
  penge(kez, a, b) { const m = this.fegy[kez]; if (!m) return false; const u = m.userData; a.set(0, .08, Math.max(.05, u.hossz * .12)).applyMatrix4(m.matrixWorld); b.set(0, .08, u.hossz).applyMatrix4(m.matrixWorld); return true; }
  kidob() { this.g.removeFromParent(); this.mats.forEach(m => m.dispose()); }
}
export const EMBERPEL = [0, .05, .917]; // a közös váz medencéje (Blender-tengelyek)

/* ---------- köpeny: két háromszemes lánc ---------- */
class Kopeny {
  constructor(a) { this.a = a; this.p = null; this.L = ['A', 'B'].map(c => [1, 2, 3].map(i => a.csont('cp' + c + i))); this.len = this.L.map(l => [l[1].position.length(), l[2].position.length(), l[2].position.length()]); this.v = new V3(); }
  step(dt) { const sp = this.a.csont('sp3'), s = this.a.g.getWorldScale(_w).x, W = sp.matrixWorld; dt = Math.min(dt, .033); const Y = this.a.g.position.y + .06 * s, t = U.uT.value;
    const f = new V3(0, 0, 1).transformDirection(this.a.g.matrixWorld), pel = this.a.csont('pelvis').getWorldPosition(new V3());
    // a hát síkja: a törzs dőlését is követi
    const bk = new V3(0, 0, 1).transformDirection(W); bk.y = 0; const up = new V3().setFromMatrixPosition(W).sub(pel).normalize(); let bf = f.clone().addScaledVector(up, -f.dot(up)).normalize();
    if (!this.p || this.p[0][0].distanceToSquared(pel) > 25 * s * s) { this.p = this.L.map(l => { const a = new V3().setFromMatrixPosition(l[0].matrixWorld); return [0, 1, 2].map(i => a.clone().add(new V3(0, -(i + 1) * .42 * s, 0)).addScaledVector(f, -.12 * (i + 1) * s)); }); this.o = this.p.map(q => q.map(x => x.clone())); }
    this.L.forEach((l, c) => { const a = new V3().setFromMatrixPosition(l[0].matrixWorld), P = this.p[c]; let prev = a; const wn = .9 + .9 * Math.sin(t * 1.7 + a.x * .3 + c) + .5 * Math.sin(t * 4.1 + c * 2), kd = Math.pow(.05, dt);
      P.forEach((p, i) => { const o = this.o[c][i], vx = clamp((p.x - o.x) * kd, -.25, .25), vy = clamp((p.y - o.y) * kd, -.25, .25), vz = clamp((p.z - o.z) * kd, -.25, .25); o.copy(p); p.x += vx + wn * dt * dt * 1.6; p.y += vy - 11 * dt * dt * s; p.z += vz + wn * dt * dt * .8;
        const d = (p.x - pel.x) * bf.x + (p.y - pel.y) * bf.y + (p.z - pel.z) * bf.z, lim = -(.16 + .02 * i) * s; if (d > lim) { p.addScaledVector(bf, lim - d); o.addScaledVector(bf, lim - d); }
        _w.subVectors(p, prev); const L = this.len[c][i] * s, m = _w.length() || 1; p.copy(prev).addScaledVector(_w, L / m); if (p.y < Y) p.y = Y; prev = p; }); });
    const x = new V3().setFromMatrixColumn(W, 0).normalize(); this.L.forEach((l, c) => { let par = _m2.copy(W), prev = new V3().setFromMatrixPosition(l[0].matrixWorld); l.forEach((b, i) => { const d = _w.subVectors(this.p[c][i], prev).normalize().clone(), xx = x.clone().addScaledVector(d, -x.dot(d)).normalize(), z = new V3().crossVectors(xx, d); _m.makeBasis(xx, d, z); const pq = new Q4().setFromRotationMatrix(_m), pw = new Q4().setFromRotationMatrix(new M4().extractRotation(par)); b.quaternion.copy(pw.invert().multiply(pq)); b.updateMatrix(); b.matrixWorld.multiplyMatrices(par, b.matrix); par = b.matrixWorld.clone(); prev = this.p[c][i]; }); });
  }
}

/* ---------- pengecsík ---------- */
export class Csik {
  constructor(sc, szin = 0xffffff) { this.n = 14; const g = this.geo = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.n * 6), 3)); g.setAttribute('a', new T.BufferAttribute(new Float32Array(this.n * 2), 1)); const I = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); this.u = { c: { value: new T.Color(szin) } };
    this.m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'attribute float a; varying float v,e; void main(){ v=a; e=mod(float(gl_VertexID),2.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying float v,e; uniform vec3 c; void main(){ gl_FragColor=vec4(c*v*v*(.05+.35*e*e*e),1.); }' })); this.m.frustumCulled = false; sc.add(this.m); this.p = []; this.on = false; this.sc = sc; }
  add(a, b) { this.p.unshift([a.clone(), b.clone(), 1]); if (this.p.length > this.n) this.p.pop(); }
  step(dt) { const P = this.geo.attributes.position.array, A = this.geo.attributes.a.array; for (const q of this.p) q[2] -= dt * 6.5; while (this.p.length && this.p[this.p.length - 1][2] <= 0) this.p.pop(); this.m.visible = this.p.length > 1; for (let i = 0; i < this.n; i++) { const q = this.p[Math.min(i, this.p.length - 1)]; if (!q) break; P.set([q[0].x, q[0].y, q[0].z, q[1].x, q[1].y, q[1].z], i * 6); A[i * 2] = A[i * 2 + 1] = Math.max(0, q[2]) * (i < this.p.length ? 1 : 0); } this.geo.attributes.position.needsUpdate = this.geo.attributes.a.needsUpdate = true; }
}
