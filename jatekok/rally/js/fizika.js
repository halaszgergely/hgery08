/* HGWS RALLY – autófizika (tiszta számítás): kétnyomú modell csúszási szöggel és Pacejka-jellegű gumierővel, tengelyterhelés-áthelyeződéssel,
   motornyomaték-görbével, fokozatokkal, turbókéséssel, hajtásképlettel (össz-, hátsó-, elsőkerék), kézifékkel, felületekkel, ugratással és ütközéssel. */
import { FELULET } from './adat.js?v=202612111841';
const G = 9.81, szorit = (v, a, b) => v < a ? a : v > b ? b : v;
export function ujAuto(A, P) { const i = P.kezd, yaw = Math.atan2(P.TX[i], -P.TZ[i]), m = A.tomeg + 150, vk = A.vmax / 3.6, v1 = A.hajtas === 'fwd' ? 13 : 15.5, fok = Array.from({ length: A.fok }, (_, k) => v1 * (vk * 1.04 / v1) ** (k / (A.fok - 1)));
  return { A, m, Iz: m * A.L * A.L * .42, a: A.L * (1 - A.suly), b: A.L * A.suly, cgH: .48, fok, x: P.X[i], y: P.Y[i], z: P.Z[i], yaw, u: 0, v: 0, r: 0, vy: 0, lev: false, dolX: 0, dolZ: 0, ford: 1000, fokozat: 0, valtT: 0, toltes: 0, kormany: 0, ax: 0, ay: 0,
    pi: i, pd: 0, seb: 0, csuszas: 0, porges: 0, felulet: P.F, utes: 0, serules: 0, mellett: 0, allT: 0, buntetes: 0, kesz: false, ido: 0, rajt: false }; }
/* nyomaték a főtengelyen (Nm) adott fordulaton, teljes gázon */
export function nyomatek(A, f) { const [fn, fk, fmax] = A.ford, tk = A.kw * 1000 / (fk * Math.PI / 30); if (f <= fn) return A.nm * (.62 + .38 * szorit((f - 900) / (fn - 900), 0, 1)); if (f <= fk) return A.nm + (tk - A.nm) * (f - fn) / (fk - fn); return tk * (1 - .35 * szorit((f - fk) / (fmax - fk), 0, 1.4)); }
export function visszahelyez(c, P, bunt = 5) { const i = szorit(c.pi, P.kezd, P.N - 3); c.x = P.X[i]; c.z = P.Z[i]; c.y = P.Y[i] + .3; c.yaw = Math.atan2(P.TX[i], -P.TZ[i]); c.u = c.v = c.r = c.vy = 0; c.lev = false; c.fokozat = 0; c.mellett = 0; c.allT = 0; c.buntetes += bunt; }
/* be: { kormany −1..1, gaz 0..1, fek 0..1, kezi 0/1 } */
export function lepes(c, be, P, dt) { const A = c.A, q = P.kozel(c.x, c.z, c.pi); if (q) { c.pi = q.i; c.pd = q.d; }
  const uton = q && Math.abs(q.d) <= P.hw + .6, F = uton ? P.F : FELULET.mellett; c.felulet = F; c.mellett = uton ? 0 : c.mellett + dt;
  const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), fx = sy, fz = -cy, rx = cy, rz = sy;   // előre és jobbra mutató egységvektor
  // talaj és lejtés
  const h0 = P.h(c.x, c.z, c.pi), he = P.h(c.x + fx * 1.3, c.z + fz * 1.3, c.pi), hh = P.h(c.x - fx * 1.3, c.z - fz * 1.3, c.pi), hj = P.h(c.x + rx * .8, c.z + rz * .8, c.pi), hb = P.h(c.x - rx * .8, c.z - rz * .8, c.pi), lejtE = (he - hh) / 2.6, lejtO = (hj - hb) / 1.6;
  // kormány: sebességfüggő legnagyobb szög, véges kormányzási sebesség
  const seb = Math.hypot(c.u, c.v), dmax = .5 / (1 + seb * seb / 900) + .09, cel = szorit(be.kormany, -1, 1) * dmax; c.kormany += szorit(cel - c.kormany, -dt * 2.6, dt * 2.6); const d = c.kormany, cd = Math.cos(d), sd = Math.sin(d);
  // motor, váltó, turbó
  const vmaxF = c.fok[c.fokozat], fmax = A.ford[2]; let ford = Math.abs(c.u) / vmaxF * fmax; const indul = c.fokozat === 0 && ford < A.ford[0] * .8; if (indul) ford = Math.max(ford, 1100 + be.gaz * (A.ford[0] * .8 - 1100)); ford = szorit(ford, 900, fmax * 1.02); c.ford += (ford - c.ford) * Math.min(1, dt * 14);
  c.valtT -= dt; if (c.valtT <= 0) { if (ford > fmax * .955 && c.fokozat < A.fok - 1 && be.gaz > .2) { c.fokozat++; c.valtT = .16; } else if (c.fokozat > 0 && Math.abs(c.u) / c.fok[c.fokozat - 1] * fmax < fmax * .78 && ford < A.ford[1] * .62) { c.fokozat--; c.valtT = .12; } }
  const tt = A.turbo; c.toltes += ((be.gaz > .1 && ford > 2600 ? 1 : 0) - c.toltes) * Math.min(1, dt / Math.max(.03, tt * (c.toltes < be.gaz ? 1 : .35))); const tolt = tt ? .5 + .5 * c.toltes : 1;
  let hajto = 0; if (c.valtT <= 0 || c.valtT > .16) hajto = be.gaz * nyomatek(A, ford) * tolt * (fmax / 9.549) / vmaxF * .88; if (ford >= fmax) hajto = 0; hajto -= (1 - be.gaz) * (ford / fmax) * c.m * .55;   // motorfék
  // tengelyterhelés: statikus + hossz- és keresztirányú áthelyeződés + leszorítóerő
  const lesz = A.lesz * .9 * seb * seb, W = c.m * G * Math.max(.2, 1 - Math.abs(lejtE) * .5) + lesz, at = szorit(c.ax * c.m * c.cgH / A.L, -W * .3, W * .3); let Fzf = Math.max(50, W * A.suly - at), Fzr = Math.max(50, W * (1 - A.suly) + at);
  if (c.lev) { Fzf = 0; Fzr = 0; }
  const mu = F.mu * A.tap * (1 - c.serules * .08), elol = A.hajtas === 'awd' ? A.elol : A.hajtas === 'fwd' ? 1 : 0;
  let Fxf = hajto * elol, Fxr = hajto * (1 - elol); const fekE = be.fek * mu * W * 1.0, irany = Math.abs(c.u) > .3 ? Math.sign(c.u) : 0; { const fe = szorit(Fzf / (Fzf + Fzr + 1) + .04, .5, .8); Fxf -= irany * fekE * fe; Fxr -= irany * fekE * (1 - fe); }   /* fékerőelosztás a tengelyterhelés szerint */ if (be.kezi) Fxr -= irany * mu * Fzr * .95;
  if (be.fek > .1 && c.u < .5 && be.gaz < .05) { Fxf -= be.fek * mu * W * .35 * elol; Fxr -= be.fek * mu * W * .35 * (1 - elol || .5); }   // hátramenet álló helyzetből
  // tapadási kör: a hosszirányú erő elveszi az oldalvezetést; a túlpörgő hajtott kerék kipörög
  const kor = (Fx, Fz) => { const lim = mu * Fz; if (lim <= 0) return [0, 0, 0]; const k = Math.abs(Fx) / lim; return k > 1 ? [Math.sign(Fx) * lim * .92, .56, k - 1] : [Fx, Math.sqrt(1 - k * k * .686), 0]; };   /* kipörgő keréknek is marad oldalvezetése (laza talajon a gumi „ás”) */
  const [fxf, kf, pf] = kor(Fxf, Fzf), [fxr, kr0, pr] = kor(Fxr, Fzr), kr = be.kezi ? Math.min(kr0, .42) : kr0; c.porges = Math.max(pf, pr);
  const ua = Math.abs(c.u) + 1.2, af = Math.atan2(c.v + c.a * c.r, ua) - d * (c.u >= -.5 ? 1 : -1), ar = Math.atan2(c.v - c.b * c.r, ua);
  const Fyf = -mu * Fzf * kf * Math.sin(F.C * Math.atan(F.B * .82 * af)), Fyr = -mu * 1.06 * Fzr * kr * Math.sin(F.C * Math.atan(F.B * 1.12 * ar));   /* az első tengely lágyabb, a hátsó feszesebb: alapból enyhén alulkormányzott, stabil autó */ c.csuszas = Math.max(Math.abs(af), Math.abs(ar));
  // eredő erők a kocsi saját rendszerében
  const leg = .5 * 1.2 * A.cda * c.u * Math.abs(c.u), gord = (Math.abs(c.u) > .2 ? Math.sign(c.u) : 0) * F.crr * W * (1 + (uton ? 0 : seb * .02));
  let FX = fxr + fxf * cd - Fyf * sd - leg - gord - c.m * G * lejtE, FY = Fyr + Fyf * cd + fxf * sd - c.m * G * lejtO * .7; const MZ = c.a * (Fyf * cd + fxf * sd) - c.b * Fyr;
  if (c.lev) { FX = -leg; FY = 0; }
  const ax = FX / c.m, ay = FY / c.m; c.ax += (ax - c.ax) * Math.min(1, dt * 8); c.ay += (ay - c.ay) * Math.min(1, dt * 8);
  c.u += (ax + c.v * c.r) * dt; c.v += (ay - c.u * c.r) * dt; if (!c.lev) { c.r += MZ / c.Iz * dt; c.r -= c.r * Math.min(1, dt * .9); }
  if (seb < 2.5 && !c.lev) { const k = Math.min(1, dt * (6 - seb * 2)); c.v -= c.v * k; c.r -= c.r * k * .8; if (be.gaz < .05 && be.fek < .05 && Math.abs(c.u) < .6) c.u -= c.u * Math.min(1, dt * 4); }
  c.yaw += c.r * dt; const vx = fx * c.u + rx * c.v, vz = fz * c.u + rz * c.v; c.x += vx * dt; c.z += vz * dt; c.seb = Math.hypot(c.u, c.v);
  // függőleges mozgás: a talajon követi a felszínt; ha a talaj gyorsabban süllyed, mint ahogy a kocsi esne, elemelkedik
  const hu = P.h(c.x, c.z, c.pi); if (!c.lev) { const vg = (hu - c.y) / dt; if (vg < c.vy - G * dt - 1.2 && c.seb > 9) c.lev = true; else { c.vy = szorit(vg, -30, 30); c.y = hu; } }
  if (c.lev) { c.vy -= G * dt; c.y += c.vy * dt; if (c.y <= hu) { c.utes = Math.max(c.utes, Math.min(1, -c.vy / 9)); if (c.vy < -7.5) { c.serules = Math.min(3, c.serules + (-c.vy - 7.5) * .12); c.u *= .92; } c.y = hu; c.vy = lejtE * c.u; c.lev = false; } }   /* földet éréskor a talaj lejtését követi tovább (különben lejtőn újra és újra elemelkedne) */
  c.dolX += (szorit(lejtE + c.ax * .011 + (c.lev ? c.vy * .012 : 0), -.5, .5) - c.dolX) * Math.min(1, dt * 7); c.dolZ += (szorit(lejtO + c.ay * .012, -.5, .5) - c.dolZ) * Math.min(1, dt * 7);   /* dolX: orr fel (+), dolZ: jobb oldal fel (+) – gyorsításnál leül, kanyarban kifelé dől */
  // fák, kövek: a kocsi körvonala kör; ütközéskor visszapattan és lelassul
  P.akadaly(c.x, c.z, o => { const dx = c.x - o.x, dz = c.z - o.z, tav = Math.hypot(dx, dz), min = o.r + 1.05; if (tav >= min || tav < 1e-3) return; const nx = dx / tav, nz = dz / tav; c.x += nx * (min - tav); c.z += nz * (min - tav); const wx = fx * c.u + rx * c.v, wz = fz * c.u + rz * c.v, vn = wx * nx + wz * nz; if (vn < 0) { const ux = wx - 1.25 * vn * nx, uz = wz - 1.25 * vn * nz; c.u = (ux * fx + uz * fz) * .6; c.v = (ux * rx + uz * rz) * .6; c.r += (nx * rz - nz * rx) * vn * .08; c.utes = Math.max(c.utes, Math.min(1, -vn / 14)); if (vn < -6) c.serules = Math.min(3, c.serules + (-vn - 6) * .1); } });
  c.allT = c.seb < 1.5 && c.mellett > 0 ? c.allT + dt : 0;
  if (c.rajt && !c.kesz) { c.ido += dt; if (c.pi >= P.cel) c.kesz = true; }
  return c; }
/* gépi versenyző: a középvonalat követi előretekintéssel, a sebességet a profilhoz igazítja */
export function botVezet(c, P, prof, be, ugy = 1) { const elore = 5 + c.seb * .42, j = Math.min(P.N - 1, c.pi + Math.round(elore / 2.5)), k = P.K[Math.min(P.N - 1, c.pi + Math.round((8 + c.seb * .7) / 2.5))], el = szorit(k * 55, -1, 1) * (P.hw - 1.5) * .7;   // kanyarban a belső ív felé húz
  const tx = P.X[j] - P.TZ[j] * el, tz = P.Z[j] + P.TX[j] * el, dx = tx - c.x, dz = tz - c.z, szog = Math.atan2(dx, -dz) - c.yaw, e = Math.atan2(Math.sin(szog), Math.cos(szog)); { const beta = c.seb > 5 ? c.v / c.seb : 0, tul = Math.abs(beta) > .22 ? beta * 2.4 : 0; be.kormany = szorit(e * 2.6 + tul - c.r * .1, -1, 1); }   /* nagy csúszásnál ellenkormányoz */   // a cél felé kormányoz, csúszásnál ellenkormányoz
  const hiba = Math.abs(c.pd - el), cel = prof[Math.min(P.N - 1, c.pi + 2)] * ugy * (1 - szorit((hiba - 1.2) / 5, 0, .3) - szorit((c.csuszas - .2) * 1.2, 0, .25)), kul = cel - c.u;   /* ha sodródik vagy letér az ívről, visszavesz */ be.gaz = (c.csuszas > .32 && c.seb > 10 ? (c.A.hajtas === 'awd' ? .25 : .12) : szorit(kul * .5 + .2, 0, 1)) * Math.max(.4, 1 / (1 + c.porges * 1.5)); be.fek = kul < -.6 ? szorit(-kul * .5, 0, 1) : 0; be.kezi = 0;
  { const igeny = Math.min(1, c.u * c.u * Math.abs(P.K[c.pi]) / (c.felulet.mu * c.A.tap * 9.81)), marad = Math.sqrt(Math.max(.02, 1 - igeny * igeny)); be.gaz = Math.min(be.gaz, .15 + marad * .9); be.fek *= (.35 + marad * .65) * (1 - .55 * Math.abs(be.kormany)); }   /* tapadási kör: kanyarban nem ad teljes gázt és nem fékez teljes erővel */ if (c.pi >= P.cel) { be.gaz = 0; be.fek = .7; } return be; }
