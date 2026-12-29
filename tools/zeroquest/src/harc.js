// ZERO QUEST – közös harcmag: test, mozdulatok, találat, sebzés
import { T, clamp, lerp, angd, rnd, damp, sst } from './motor.js';
const V3 = T.Vector3, a = new V3(), b = new V3(), c = new V3(), d = new V3(), e = new V3(), f = new V3(), F0 = new V3();
export function szakTav(p1, q1, p2, q2, o) { // két szakasz távolsága; o: a legközelebbi pont az elsőn
  const u = a.subVectors(q1, p1), v = b.subVectors(q2, p2), r = c.subVectors(p1, p2), A = u.dot(u), E = v.dot(v), f_ = v.dot(r), C = u.dot(r), B = u.dot(v), D = A * E - B * B; let s = D > 1e-6 ? clamp((B * f_ - C * E) / D, 0, 1) : 0, t = E > 1e-6 ? (B * s + f_) / E : 0; if (t < 0) { t = 0; s = A > 1e-6 ? clamp(-C / A, 0, 1) : 0; } else if (t > 1) { t = 1; s = A > 1e-6 ? clamp((B - C) / A, 0, 1) : 0; } d.copy(p1).addScaledVector(u, s); e.copy(p2).addScaledVector(v, t); if (o) o.copy(d); return d.distanceTo(e); }
export class Leny {
  constructor(J, o) { this.J = J; this.p = new V3(); this.v = new V3(); this.kv = new V3(); this.yaw = 0; this.r = .34; this.h = 1.78; this.mhp = this.hp = 100; this.mpoi = this.poi = 20; this.poiT = 0; this.csap = 'e'; this.st = 'all'; this.tt = 0; this.fold = true; this.vy = 0; this.el = true; this.iT = 0; this.talalt = new Set(); this.pa = new V3(); this.pb = new V3(); this.oa = new V3(); this.ob = new V3(); this.volt = false; this.meret = 1; this.sebk = 1; this.dmg = 30; this.rs = 0; Object.assign(this, o); }
  get elore() { return new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  kozep(o = new V3()) { return o.copy(this.p).setY(this.p.y + this.h * .6); }
  tav(q) { return Math.hypot(q.p.x - this.p.x, q.p.z - this.p.z); }
  irany(q) { return Math.atan2(q.p.x - this.p.x, q.p.z - this.p.z); }
  fordul(y, k, dt) { const q = angd(this.yaw, y), m = k * dt; this.yaw += clamp(q, -m, m); }
  /* ---- mozdulat: {c klip, sp, w ablak, d szorzó, p kizökkentés, r sugár, rm, fw:[t0,t1,táv], tr fordulás-vége, ev:[[t,fn]], ugr:[t0,t1,h], v vége, ha páncélozott} ---- */
  mozd(m, st = 'mozd') { this.m = m; this.mt = 0; this.st = st; this.tt = 0; this.talalt.clear(); this.volt = false; this.evi = 0; this.fwm = 0; const an = this.alak.an, k = an.tar.c[m.c]; an.play(m.c, { sp: m.sp || 1, rm: m.rm !== 0, fade: m.fade ?? .13, t: m.t0 || 0, loop: m.loop }); if (!m.fel) an.over(null); const s = m.sp || 1; this.mw = m.w === 0 ? [] : m.w ? (Array.isArray(m.w[0]) ? m.w : [m.w]) : k && k.w ? [[k.w[0] / s, k.w[1] / s]] : []; this.mv = m.v || (k ? (k.f - 1) / k.r / s - (m.t0 || 0) / s : 1); this.kez = m.kez || (k && k.h === 'L' ? 'b' : 'j'); if (this.csik) this.csik.on = false; this.lendT = -1; }
  mozdStep(dt) {
    const m = this.m; if (!m) return; const t0 = this.mt; this.mt += dt; const t = this.mt, J = this.J, an = this.alak.an; const cel = this.cel;
    if (cel && m.tr !== undefined && t < m.tr) this.fordul(this.irany(cel), (m.ts || 4.5), dt);
    // gyökérmozgás + rávetődés
    const k = (m.rm ?? 1); let ex = an.rx * k * this.meret, ez = an.rz * k * this.meret; if (m.fw) for (const q of (Array.isArray(m.fw[0]) ? m.fw : [m.fw])) if (t > q[0] && t < q[1]) { let v = q[2] / (q[1] - q[0]) * dt; if (cel && !m.at) { const g = this.tav(cel) - this.r - cel.r - (m.all ?? .5); v = Math.min(v, Math.max(0, g)); } ez += v; }
    const s = Math.sin(this.yaw), co = Math.cos(this.yaw); this.v.x = this.v.z = 0; this.ex = ex * co + ez * s; this.ez = -ex * s + ez * co;
    if (m.ugr) { const [u0, u1, h] = m.ugr; if (t > u0 && t < u1) { const q = (t - u0) / (u1 - u0); this.lev = 4 * h * q * (1 - q); } else this.lev = 0; }
    while (m.ev && this.evi < m.ev.length && t >= m.ev[this.evi][0]) m.ev[this.evi++][1](this);
    let be = -1; this.mw.forEach((w, i) => { if (t >= w[0] && t0 < w[1]) be = i; }); if (be >= 0) { if (this.lendT !== be) { this.lendT = be; this.talalt.clear(); this.volt = false; J.hang.jatssz(m.h || (this.nehez ? 'lendn' : 'lend'), this.p, m.hv ?? .7, 1 + rnd(-.1, .1)); if (this.csik) this.csik.on = true; } this.vag(m, dt); } else { if (this.csik) this.csik.on = false; this.volt = false; }
    if (t >= this.mv) { const q = m; this.m = null; this.lev = 0; if (this.csik) this.csik.on = false; this.mozdVege(q); }
  }
  mozdVege() { this.st = 'all'; }
  /* hatókör: penge a kézben, vagy csontra tett gömbök */
  vag(m) {
    const A = this.alak, o1 = this.pa, o2 = this.pb; let r = (m.r || .10) * this.meret; if (m.cs) { for (const [cs, ox, oy, oz, rr] of m.cs) { const B = A.csont(cs); f.set(ox, oy, oz).applyMatrix4(B.matrixWorld); this.probal(f, f, f, f, rr * this.meret, m); } return; }
    if (!A.penge(this.kez === 'b' && A.fegy.b ? 'b' : this.kez === 'b' ? 'b' : 'j', o1, o2)) { const B = A.csont(this.kez === 'b' ? 'handL' : 'handR'); o1.setFromMatrixPosition(B.matrixWorld); o2.copy(o1); r = Math.max(r, .30 * this.meret); }
    if (this.csik && this.csik.on) this.csik.add(o1, o2);
    if (!this.volt) { this.oa.copy(o1); this.ob.copy(o2); this.volt = true; } this.probal(this.oa, this.ob, o1, o2, r, m); this.oa.copy(o1); this.ob.copy(o2);
  }
  probal(a0, b0, a1, b1, r, m) { const J = this.J; for (const q of J.lenyek) { if (!q.el || q.csap === this.csap || q === this || this.talalt.has(q) || q.kihagy) continue; if (Math.abs(q.p.x - this.p.x) + Math.abs(q.p.z - this.p.z) > 14 * Math.max(1, this.meret)) continue; const s1 = new V3(q.p.x, q.p.y + q.r + (q.lev || 0), q.p.z), s2 = new V3(q.p.x, q.p.y + q.h - q.r * .6 + (q.lev || 0), q.p.z); let L = [[s1, s2, q.r]]; if (q.test) L = q.test();
      for (let i = 0; i <= 3; i++) { const t = i / 3, x = new V3().lerpVectors(a0, a1, t), y = new V3().lerpVectors(b0, b1, t); let ok = false; for (const [u, w, rr] of L) { const pt = new V3(); if (szakTav(x, y, u, w, pt) < rr * .92 + r) { this.talalt.add(q); q.sebez(this, m, pt); ok = true; break; } } if (ok) break; } }
    if (this.csap === 'j') J.torheto && J.torheto(a1, b1); }
  /* sebzés fogadása. visszaad: 0 semmi, 1 talált, 2 védve, 3 hárítva */
  sebez(ki, m, pt) {
    const J = this.J; if (!this.el || this.iT > 0) return 0; const dir = f.subVectors(this.p, ki.p).setY(0).normalize().clone(); const szemb = Math.abs(angd(this.yaw, Math.atan2(-dir.x, -dir.z))) < 1.25;
    if (this.harit && this.harit > 0 && szemb && !m.nh && !m.mag && ki.haritva) { ki.haritva(this); J.fx.szikra(pt, 26, [7, 6, 4], 7); J.hang.jatssz('harit', pt, 1); J.megall(.09); return 3; }
    let D = (ki.dmg || 20) * (m.d ?? 1) * (ki.sebk || 1), P = (m.p ?? 14) * (ki.poik || 1); const mag = !!(m.mag || ki.mag);
    if (this.ved && szemb && !m.at) { const v = this.pajzs(), k = mag ? v.ph * .5 : v.ph, st = P * 1.15 * (1 - v.st * .72) + D * .10 * (1 - v.st); D *= 1 - k; this.vedett(st, ki); J.fx.szikra(pt, 10); J.hang.jatssz('pajzs', pt, .8, rnd(.9, 1.1)); if (D > .5) this.vesz(D, ki, m); this.kv.addScaledVector(dir, P * .045 / Math.sqrt(this.meret)); return 2; }
    D *= 1 - this.vedelem(mag); const hat = !szemb; if (m.krit) D *= m.krit; this.vesz(D, ki, m); if (this.hp > 0 || this.csap === 'j') { J.fx.ver(pt, dir, clamp(8 + D * .06, 8, 26), this.verszin); } J.hang.jatssz(this.huss || 'talal', pt, .9, rnd(.88, 1.12)); J.megall(ki.csap === 'j' ? clamp(.03 + P * .0009, .03, .085) : .035); this.alak.vill.setRGB(.075, .035, .018); if (ki.talaltam) ki.talaltam(this, D, m);
    if (this.hp <= 0) { this.meghal(ki, dir); return 1; } const ha = this.m && this.m.ha && this.st === 'mozd' ? this.m.ha : 1; this.poi -= P / ha; this.poiT = 0; if (this.poi <= 0 || m.dont) { this.poi = this.mpoi; this.zokken(ki, P, dir, hat, m); } else if (this.kv && !this.nagy) this.kv.addScaledVector(dir, Math.min(1.6, P * .03)); return 1;
  }
  vedelem() { return this.def || 0; } pajzs() { return { st: .6, ph: .9 }; } vedett() {} vesz(D) { this.hp -= D; }
  zokken(ki, P, dir, hat, m) { if (this.nagy) return this.meging && this.meging(); const n = P > 60 || m.dont ? 'knock' : hat ? 'hitB' : ['hitF', 'hitF2', 'hitL', 'hitR'][rnd(4) | 0]; this.kv.addScaledVector(dir, clamp(P * .05, .8, 5)); this.mozd({ c: n, w: 0, rm: 0, sp: n === 'knock' ? 1 : .55, fade: .05, v: n === 'knock' ? 1.0 : .42, zok: 1, kov: n === 'knock' ? 'getup' : 0 }, 'zokk'); }
  /* testmozgás: szándékolt sebesség + lökés + ütközés */
  testStep(dt) {
    const U_ = this.J.utk; this.kv.multiplyScalar(Math.exp(-7 * dt)); const dx = (this.v.x + this.kv.x) * dt + (this.ex || 0), dz = (this.v.z + this.kv.z) * dt + (this.ez || 0); this.ex = this.ez = 0; const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (this.r * .7)));
    if (this.szell) { const c0 = U_.cella(this.p.x + dx, this.p.y, this.p.z + dz, 1.3); if (c0 < 0) { if (U_.cella(this.p.x, this.p.y, this.p.z, 1.5) >= 0) { this.elakad = (this.elakad || 0) + dt; this.p.y = this.p.y; return this.fuggo(dt, 0, 0, 1); } } }
    for (let i = 0; i < n; i++) this.fuggo(dt / n, dx / n, dz / n, n); for (const q of this.J.lenyek) if (q !== this && q.el && !q.szellem && !this.atjar) { const x = this.p.x - q.p.x, z = this.p.z - q.p.z, R = this.r + q.r, l = x * x + z * z; if (l < R * R && Math.abs(this.p.y - q.p.y) < 1.8 && l > 1e-6) { const s = Math.sqrt(l), k = (R - s) * (q.nagy ? 1 : this.nagy ? 0 : .5); this.p.x += x / s * k; this.p.z += z / s * k; } }
  }
  fuggo(dt, dx, dz) { const U_ = this.J.utk, x0 = this.p.x, y0 = this.p.y, z0 = this.p.z, L = Math.hypot(dx, dz); this.p.x += dx; this.p.z += dz; if (this.fold) { this.vy = -2.5; } else this.vy = Math.max(-34, this.vy - 22 * dt); this.p.y += this.vy * dt; let t = U_.kapsz(this.p, this.r, this.h, 0);
    // fellépés alacsony peremre
    if (this.fold && L > 1e-4) { const m = ((this.p.x - x0) * dx + (this.p.z - z0) * dz) / L; if (m < L * .55) { const S = .46, q = b.set(x0, y0 + S, z0).clone(); U_.kapsz(q, this.r, this.h, 0); if (Math.hypot(q.x - x0, q.z - z0) < .08) { q.x += dx + dx / L * .05; q.z += dz + dz / L * .05; const e = q.clone(); U_.kapsz(q, this.r, this.h, 0); if (Math.hypot(q.x - e.x, q.z - e.z) < L * .6 + .03) { const g = U_.talaj(q.x + dx / L * .12, q.y + .25, q.z + dz / L * .12, S + .8); if (g !== null && g > y0 + .03 && g < y0 + S + .12) { this.p.set(q.x, Math.max(g, y0), q.z); U_.kapsz(this.p, this.r, this.h, 0); this.vy = 0; this.fold = true; return; } } } } }
    if (!t && this.fold && this.vy <= 0) { // lejtőn, lépcsőn a talajhoz tapad
      const g = U_.talaj(this.p.x, this.p.y + .4, this.p.z, .95); if (g !== null) { this.p.y = g; t = true; } }
    if (t && !this.fold) { this.foldet && this.foldet(-this.vy); } if (t) { this.vy = 0; } this.fold = t; }
  kozos(dt) { this.tt += dt; if (this.iT > 0) this.iT -= dt; if (this.harit > 0) this.harit -= dt; this.poiT += dt; if (this.poiT > 4) this.poi = Math.min(this.mpoi, this.poi + this.mpoi * dt * .5); this.alak.vill.multiplyScalar(Math.exp(-13 * dt)); }
  rajz(dt) { const g = this.alak.g; g.position.copy(this.p); if (this.lev) g.position.y += this.lev; g.rotation.y = this.yaw; g.scale.setScalar(this.meret * (this.alap || 1)); this.fenyT = (this.fenyT || 0) - dt; if (this.fenyT <= 0) { this.fenyT = .12 + rnd(.1); const o = this.fo || (this.fo = new T.Color(.25, .25, .3)); this.J.utk.feny(this.p, o); } if (this.fo) { const A = this.alak.amb.value, k = 1 - Math.exp(-6 * dt); A.r += (this.fo.r * 3.14 - A.r) * k; A.g += (this.fo.g * 3.14 - A.g) * k; A.b += (this.fo.b * 3.14 - A.b) * k; } }
}
