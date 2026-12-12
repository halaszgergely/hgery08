/* HGWS RALLY – autófizika (tiszta számítás). Négykerekes modell:
   - minden keréknek saját terhelése (statikus + késleltetett hossz- és keresztirányú áthelyeződés, bukkanón megkönnyülés), szögsebessége, szlipje és csúszási szöge
   - kombinált Pacejka-jellegű gumierő (tapadási ellipszis), felületenként más csúcsszlippel és a csúcs utáni eséssel: aszfalton éles, murván, havon „úszik”
   - motor nyomatékgörbével, turbókéséssel, motorfékkel, tengelykapcsolóval indulásnál, fokozatokkal; önzáró differenciálok, összkereknél középső kapcsolat
   - kerekenként fék (a terheléssel arányos fékerőelosztás: hamarabb nem blokkol a hátsó), kézifék a hátsó kerekekre, hátramenet
   - kormány caster-visszatéréssel (elengedve a haladási irány felé áll), ugratás, ütközés
   A belső lépés 1/480 s (a hívó 1/120 s-onként hív, négy allépés). */
import { FELULET } from './adat.js?v=202612120901';
const G = 9.81, szorit = (v, a, b) => v < a ? a : v > b ? b : v, ALL = 4;
/* felületenkénti gumijellemzők: kp = hosszirányú csúcsszlip, ap = csúcs-csúszási szög (rad), C = alaktényező (nagyobb → a csúcs után jobban esik) */
const GUMI = { aszfalt: { kp: .11, ap: .14, C: 1.42 }, murva: { kp: .2, ap: .24, C: 1.18 }, 'hó': { kp: .24, ap: .27, C: 1.1 }, 'sár': { kp: .24, ap: .26, C: 1.12 }, 'útszél': { kp: .22, ap: .26, C: 1.14 } };
const gumi = F => GUMI[F.nev] || GUMI.murva;
export function ujAuto(A, P) { const i = P.kezd, yaw = Math.atan2(P.TX[i], -P.TZ[i]), m = A.tomeg + 150, vk = A.vmax / 3.6, v1 = A.hajtas === 'fwd' ? 13 : 15.5, fok = Array.from({ length: A.fok }, (_, k) => v1 * (vk * 1.04 / v1) ** (k / (A.fok - 1)));
  const a = A.L * (1 - A.suly), b = A.L * A.suly, tw = A.nyomtav || (A.oszt === 'kelet' ? 1.38 : 1.52), R = A.kerekR || (A.oszt === 'kelet' ? .29 : .32);
  const elol = A.hajtas === 'awd' ? A.elol : A.hajtas === 'fwd' ? 1 : 0;
  const K = [[-1, a, 1], [1, a, 1], [-1, -b, 0], [1, -b, 0]].map(([o, z, e]) => ({ x: o * tw / 2, z, e, w: 0, fz: m * G / 4, kap: 0, alf: 0, hajt: e ? elol : 1 - elol }));
  return { A, m, Iz: m * A.L * A.L * .36, a, b, tw, R, cgH: .47, fok, K, elol, x: P.X[i], y: P.Y[i], z: P.Z[i], yaw, u: 0, v: 0, r: 0, vy: 0, lev: false, dolX: 0, dolZ: 0, ford: 1000, fokozat: 0, valtT: 0, toltes: 0, kormany: 0, ax: 0, ay: 0, atH: 0, atO: 0, terh: 1, hatra: false, kezV: false,   /* kezV: kézi váltó (fokozat −1 = hátramenet) */
    pi: i, pd: 0, seb: 0, csuszas: 0, porges: 0, felulet: P.F, utes: 0, serules: 0, mellett: 0, allT: 0, buntetes: 0, kesz: false, ido: 0, rajt: false }; }
/* nyomaték a főtengelyen (Nm) adott fordulaton, teljes gázon */
export function nyomatek(A, f) { const [fn, fk, fmax] = A.ford, tk = A.kw * 1000 / (fk * Math.PI / 30); if (f <= fn) return A.nm * (.62 + .38 * szorit((f - 900) / (fn - 900), 0, 1)); if (f <= fk) return A.nm + (tk - A.nm) * (f - fn) / (fk - fn); return tk * (1 - .35 * szorit((f - fk) / (fmax - fk), 0, 1.4)); }
export function visszahelyez(c, P, bunt = 5) { const i = szorit(c.pi, P.kezd, P.N - 3); c.x = P.X[i]; c.z = P.Z[i]; c.y = P.Y[i] + .3; c.yaw = Math.atan2(P.TX[i], -P.TZ[i]); c.u = c.v = c.r = c.vy = 0; c.lev = false; c.fokozat = 0; c.mellett = 0; c.allT = 0; c.buntetes += bunt; c.hatra = false; for (const k of c.K) k.w = 0; c.atH = c.atO = 0; }
/* áttétel: a kerék szögsebességéből a motor fordulata (1/perc) */
const attetel = (c, f) => c.A.ford[2] / (c.fok[f] / c.R);   // ford = w · attetel
/* be: { kormany −1..1, gaz 0..1, fek 0..1, kezi 0/1 } */
export function lepes(c, be, P, dt) { const A = c.A, q = P.kozel(c.x, c.z, c.pi); if (q) { c.pi = q.i; c.pd = q.d; }
  const uton = q && Math.abs(q.d) <= P.hw + .6, F = uton ? P.F : FELULET.mellett; c.felulet = F; c.mellett = uton ? 0 : c.mellett + dt;
  const gm = gumi(F), Bp = Math.tan(Math.PI / (2 * gm.C)), mu0 = F.mu * A.tap * 1.1 * (1 - c.serules * .08), fmax = A.ford[2];
  // talaj és lejtés
  let sy = Math.sin(c.yaw), cy = Math.cos(c.yaw); const fx0 = sy, fz0 = -cy, rx0 = cy, rz0 = sy;
  const he = P.h(c.x + fx0 * 1.3, c.z + fz0 * 1.3, c.pi), hh = P.h(c.x - fx0 * 1.3, c.z - fz0 * 1.3, c.pi), hj = P.h(c.x + rx0 * .8, c.z + rz0 * .8, c.pi), hb = P.h(c.x - rx0 * .8, c.z - rz0 * .8, c.pi), lejtE = (he - hh) / 2.6, lejtO = (hj - hb) / 1.6;
  // kormány: sebességfüggő legnagyobb szög, véges sebesség; elengedve a caster a haladás irányába húzza (megfogja a farolást)
  const seb0 = Math.hypot(c.u, c.v), dmax = Math.min(.52 / (1 + seb0 * seb0 / 1400) + .1, A.L * mu0 * G / Math.max(1, seb0 * seb0) + gm.ap * 1.15),   /* teljes kormánynál az első kerék a tapadás csúcsán marad, nem tolja a kocsit */ bem = szorit(be.kormany, -1, 1), beta = seb0 > 3 ? Math.atan2(c.v + c.a * c.r, Math.max(1, Math.abs(c.u))) * (c.u >= 0 ? 1 : -1) : 0;
  const cel = bem * dmax + szorit(beta, -.5, .5) * .75 * (1 - Math.abs(bem)) * szorit(seb0 / 8, 0, 1); c.kormany += szorit(cel - c.kormany, -dt * 3.4, dt * 3.4); const d = c.kormany, cd = Math.cos(d), sd = Math.sin(d);
  // hátramenet: állva fékre hátramegy, amíg a féket nyomja
  if (c.kezV) {   /* kézi váltó: be.valt = +1 / −1 (egyszeri), hátramenet csak majdnem álló helyzetben, túlpörgető visszaváltás nincs */
    if (be.valt) { const uj = szorit(c.fokozat + be.valt, -1, A.fok - 1); if (uj !== c.fokozat && !(uj < 0 && c.u > 1.5) && !(uj > 0 && c.fokozat < 0 && c.u < -1.5) && !(be.valt < 0 && uj >= 0 && Math.abs(c.u) / c.fok[uj] * fmax > fmax * 1.04)) { c.fokozat = uj; c.valtT = .16; } be.valt = 0; }
    c.hatra = c.fokozat < 0; }
  else { if (c.fokozat < 0) c.fokozat = 0; if (!c.hatra && be.fek > .3 && be.gaz < .05 && c.u < .4 && c.u > -.5 && Math.abs(c.K[2].w * c.R) < .6) c.hatra = true; if (c.hatra && (be.fek < .05 || be.gaz > .1) && c.u > -.6) c.hatra = false; }
  const gaz = c.kezV ? be.gaz : c.hatra ? be.fek * .7 : be.gaz, fek = c.kezV ? be.fek : c.hatra ? (be.gaz > .1 ? 1 : 0) : be.fek, fg = Math.max(0, c.fokozat);
  // váltó (a talajsebesség szerint, hogy a kipörgés ne kapcsoljon fel)
  c.valtT -= dt; if (!c.kezV) { const fv = Math.abs(c.u) / c.fok[c.fokozat] * fmax; if (c.hatra) c.fokozat = 0; else if (c.valtT <= 0) { if (fv > fmax * .955 && c.fokozat < A.fok - 1 && gaz > .2) { c.fokozat++; c.valtT = .16; } else if (c.fokozat > 0 && Math.abs(c.u) / c.fok[c.fokozat - 1] * fmax < fmax * .8 && fv < A.ford[1] * .66) { c.fokozat--; c.valtT = .12; } } }
  const tt = A.turbo; c.toltes += ((gaz > .1 && c.ford > 2600 ? 1 : 0) - c.toltes) * Math.min(1, dt / Math.max(.03, tt * (c.toltes < gaz ? 1 : .35))); const tolt = tt ? .5 + .5 * c.toltes : 1;
  // függőleges: bukkanón megkönnyül, mélyedésben nehezebb (a talajkövetés gyorsulásából)
  const lesz = A.lesz * .9 * seb0 * seb0;
  const h = dt / ALL, Gr = attetel(c, fg), valt = c.valtT > 0 && c.valtT <= .16, Ie = .16, hajtott = c.K.filter(k => k.hajt > 0).length;
  let porg = 0, csusz = 0, axS = 0, ayS = 0, fordS = 0;
  for (let s = 0; s < ALL; s++) {
    sy = Math.sin(c.yaw); cy = Math.cos(c.yaw); const sb0 = Math.hypot(c.u, c.v);
    // terhelések
    const W = c.lev ? 0 : Math.max(0, c.m * G * c.terh * Math.max(.3, 1 - Math.abs(lejtE) * .4) + lesz), hossz = szorit(c.atH, -W * .32, W * .32), oldal = szorit(c.atO, -W * .42, W * .42);
    const Wf = W * A.suly - hossz, Wr = W * (1 - A.suly) + hossz, of = oldal * .56, or = oldal * .44;   // oldal > 0 (jobbra gyorsul, jobbra kanyarodik): a külső, bal kerekek terhelődnek
    c.K[0].fz = Math.max(0, Wf / 2 + of); c.K[1].fz = Math.max(0, Wf / 2 - of); c.K[2].fz = Math.max(0, Wr / 2 + or); c.K[3].fz = Math.max(0, Wr / 2 - or);
    // motor: fordulat a hajtott kerekekből; első fokozatban csúszó tengelykapcsoló
    const wHajt = c.K.reduce((t, k) => t + (k.hajt > 0 ? k.w : 0), 0) / hajtott; let ford = Math.abs(wHajt) * Gr; const csuszo = (fg === 0 && ford < A.ford[0] * .85) || ford < 1050;   /* indulásnál és túl magas fokozatban lefulladás helyett csúszik a kuplung */ if (csuszo) ford = Math.max(ford, 1000 + gaz * ((fg === 0 ? A.ford[0] * .85 : 1300) - 1000)); ford = szorit(ford, 850, fmax * 1.03);
    let Tm = 0; if (!valt) { Tm = gaz * nyomatek(A, ford) * tolt * (ford >= fmax ? 0 : 1) - (1 - gaz) * (ford / fmax) * A.nm * .28; } if (c.hatra) Tm = -Tm;
    const arany = Gr * Math.PI / 30;   /* ford = w·Gr (1/perc) → motor-ω = w·Gr·π/30, tehát az ω-áttétel Gr·π/30 */
    const kupl = valt || csuszo || (fek > .2 && !c.hatra) || (be.kezi && A.hajtas !== 'awd'); if (c.hatra && c.u < -7.5) Tm = 0;   /* fékezéskor és kézifékkor kinyomja a kuplungot; hátramenetben legfeljebb ≈ 27 km/h */
    const Tkerek = kupl && Tm > 0 && !c.hatra ? Tm * arany * .9 * (valt ? 0 : 1) : Tm * arany * .9, Iadd = kupl ? 0 : Ie * arany * arany / hajtott;
    // differenciálok: tengelyen belül önzáró (viszkózus), összkereknél középső kapcsolat
    const lsd = A.hajtas === 'fwd' ? 60 : 260, kozep = 80,   /* összkerék: lazább középső kapcsolat – gázra kevésbé tolja az orrát */ Tax = be.kezi ? [Tkerek * c.elol, 0] : [Tkerek * c.elol, Tkerek * (1 - c.elol)], kozepT = A.hajtas === 'awd' && !be.kezi ?   /* kézifékre a középső kapcsolat old (hidraulikus kézifék) */ szorit(((c.K[0].w + c.K[1].w) - (c.K[2].w + c.K[3].w)) / 2 * kozep, -900, 900) : 0;
    const Tdr = [0, 0, 0, 0]; for (let t = 0; t < 2; t++) { const L = c.K[t * 2], Rr = c.K[t * 2 + 1]; if (L.hajt <= 0) continue; const ax = Tax[t] + (t === 0 ? -kozepT : kozepT), zar = szorit((L.w - Rr.w) * lsd, -Math.abs(ax) * .6 - 150, Math.abs(ax) * .6 + 150); Tdr[t * 2] = ax / 2 - zar / 2; Tdr[t * 2 + 1] = ax / 2 + zar / 2; }
    // kerekenként: sebesség a kerék síkjában, szlip, erő, szögsebesség (félimplicit)
    let FX = 0, FY = 0, MZ = 0; const fzOssz = c.K[0].fz + c.K[1].fz + c.K[2].fz + c.K[3].fz, fekT = fek * 4700 * (A.tomeg + 150) / 1300, elFek = .64;
    for (let i = 0; i < 4; i++) { const k = c.K[i], kor = k.e ? d : 0, ck = Math.cos(kor), sk = Math.sin(kor), uw = c.u - c.r * k.x, vw = c.v + c.r * k.z, ul = uw * ck + vw * sk, vl = -uw * sk + vw * ck;
      const Iw = 1.3 + (k.hajt > 0 ? Iadd * k.hajt * hajtott : 0), den = Math.max(Math.abs(ul), 3.5), mu = mu0 * (k.e ? (A.hajtas === 'rwd' ? .99 : 1.03) : 1) * (1 - .08 * (k.fz / (c.m * G / 4) - 1));   /* elöl kicsit több tapadás: az orr befordul, a far gázelvétellel, kézifékkel kimozdítható */
      let fx = 0, fy = 0, dF = 0;
      if (k.fz > 0) { const kap = (k.w * c.R - ul) / den, tga = vl / den, sx = kap / gm.kp, sy2 = tga / Math.tan(gm.ap), rho = Math.hypot(sx, sy2);
        if (rho > 1e-6) { const Fm = mu * k.fz * Math.sin(gm.C * Math.atan(Bp * rho)); fx = Fm * sx / rho; fy = -Fm * sy2 / rho; } else { fx = 0; fy = 0; }
        dF = mu * k.fz * gm.C * Bp / gm.kp / den * c.R;   /* dFx/dω közelítése a csúcs előtt (a félimplicit lépéshez) */
        k.kap = kap; k.alf = Math.atan(tga); if (k.hajt > 0) porg = Math.max(porg, Math.abs(sx) - 1); csusz = Math.max(csusz, Math.abs(k.alf)); }
      else { k.kap = 0; k.alf = 0; }
      // szögsebesség: hajtás − gumireakció (félimplicit), aztán fék a nulla felé, átlépés nélkül
      const Tf = Tdr[i] - fx * c.R; let w = k.w + h * Tf / (Iw + h * dF * c.R);
      const Tb = Math.min(fekT * (fzOssz > 1 ? (k.fz / fzOssz) * .85 + (k.e ? elFek : 1 - elFek) / 2 * .15 : .25), 1.2 * mu * k.fz * c.R + 40) +   /* a pedált a sofőr a tapadás határán tartja (gombbal is kormányozható marad) */ (be.kezi && !k.e ? 3200 : 0) + (k.fz > 0 ? F.crr * k.fz * c.R : 0) + (c.lev ? 2 : 0), dw = h * Tb / Iw; w = Math.abs(w) <= dw ? 0 : w - Math.sign(w) * dw; k.w = w;
      const bx = fx * ck - fy * sk, by = fx * sk + fy * ck; FX += bx; FY += by; MZ += k.z * by - k.x * bx; }
    // test: légellenállás, lejtő, útszéli fékezés
    const leg = .5 * 1.2 * A.cda * c.u * Math.abs(c.u), mellettF = uton ? 0 : (Math.abs(c.u) > .2 ? Math.sign(c.u) : 0) * W * .02 * Math.min(1, seb0 * .05);
    FX += -leg - mellettF - (c.lev ? 0 : c.m * G * lejtE); FY += -(c.lev ? 0 : c.m * G * lejtO * .7);
    // forgatássegéd: kormányra a kocsi kicsit gyorsabban fordul, mint amit a gumik tartanak → a far kilép, irányítható sodródás; nagy szögnél elenged, hogy ne pörögjön ki
    if (!c.lev && sb0 > 3 && bem !== 0) { const rcel = bem * Math.min(2.4, mu0 * G * 1.3 / Math.max(4, Math.abs(c.u))) * Math.sign(c.u || 1), bet = Math.atan2(c.v, Math.abs(c.u) + .1), sod = -Math.sign(c.r) * bet, enged = szorit(1 - (sod - .28) / .3, 0, 1); MZ += c.Iz * (rcel - c.r) * 3 * Math.abs(bem) * enged * szorit(sb0 / 8, 0, 1); }
    const ax = FX / c.m, ay = FY / c.m; c.u += (ax + c.v * c.r) * h; c.v += (ay - c.u * c.r) * h; if (!c.lev) c.r += MZ / c.Iz * h; else c.r *= 1 - h * .3;
    // nagyon lassan ne kússzon oldalra
    const sb = Math.hypot(c.u, c.v); if (sb < 1.2 && !c.lev) { const kk = Math.min(1, h * 8 * (1.2 - sb)); c.v -= c.v * kk; c.r -= c.r * kk; if (gaz < .05 && Math.abs(c.u) < .4) { c.u -= c.u * kk; } }
    c.yaw += c.r * h; const vx = Math.sin(c.yaw) * c.u + Math.cos(c.yaw) * c.v, vz = -Math.cos(c.yaw) * c.u + Math.sin(c.yaw) * c.v; c.x += vx * h; c.z += vz * h;
    // terhelés-áthelyeződés: a futómű késleltetésével (≈ 0,09 s)
    const tH = c.m * ax * c.cgH / A.L, tO = c.m * ay * c.cgH / c.tw; c.atH += (tH - c.atH) * Math.min(1, h / .09); c.atO += (tO - c.atO) * Math.min(1, h / .075);
    axS += ax; ayS += ay; fordS += ford; }
  c.ax += (axS / ALL - c.ax) * Math.min(1, dt * 8); c.ay += (ayS / ALL - c.ay) * Math.min(1, dt * 8); c.ford += (fordS / ALL - c.ford) * Math.min(1, dt * 18); c.seb = Math.hypot(c.u, c.v); c.porges = Math.max(0, porg); c.csuszas = csusz;
  // függőleges mozgás: a talajon követi a felszínt; ha a talaj gyorsabban süllyed, mint ahogy a kocsi esne, elemelkedik
  const hu = P.h(c.x, c.z, c.pi);
  if (!c.lev) { const vg = (hu - c.y) / dt; if (vg < c.vy - G * dt - 1.2 && c.seb > 9) c.lev = true; else { const ag = (szorit(vg, -30, 30) - c.vy) / dt; c.terh += (szorit(1 + ag / G, .15, 2.2) - c.terh) * Math.min(1, dt * 12); c.vy = szorit(vg, -30, 30); c.y = hu; } }
  if (c.lev) { c.terh = 1; c.vy -= G * dt; c.y += c.vy * dt; if (c.y <= hu) { c.utes = Math.max(c.utes, Math.min(1, -c.vy / 9)); if (c.vy < -7.5) { c.serules = Math.min(3, c.serules + (-c.vy - 7.5) * .12); c.u *= .92; } c.y = hu; c.vy = lejtE * c.u; c.lev = false; c.terh = 1.25; } }
  c.dolX += (szorit(lejtE + (c.lev ? c.vy * .012 : 0), -.5, .5) - c.dolX) * Math.min(1, dt * 9); c.dolZ += (szorit(lejtO, -.5, .5) - c.dolZ) * Math.min(1, dt * 9);   /* dolX, dolZ: a talaj dőlése (orr fel +, jobb oldal fel +); a karosszéria bólintását és dőlését a terhelésáthelyeződésből a látvány rugózza */
  // fák, kövek: a kocsi körvonala kör; ütközéskor visszapattan és lelassul
  const fx = Math.sin(c.yaw), fz = -Math.cos(c.yaw), rx = -fz, rz = fx;
  P.akadaly(c.x, c.z, o => { const dx = c.x - o.x, dz = c.z - o.z, tav = Math.hypot(dx, dz), min = o.r + 1.05; if (tav >= min || tav < 1e-3) return; const nx = dx / tav, nz = dz / tav; c.x += nx * (min - tav); c.z += nz * (min - tav); const wx = fx * c.u + rx * c.v, wz = fz * c.u + rz * c.v, vn = wx * nx + wz * nz; if (vn < 0) { const ux = wx - 1.25 * vn * nx, uz = wz - 1.25 * vn * nz; c.u = (ux * fx + uz * fz) * .6; c.v = (ux * rx + uz * rz) * .6; c.r += (nx * rz - nz * rx) * vn * .08; for (const k of c.K) k.w = c.u / c.R; c.utes = Math.max(c.utes, Math.min(1, -vn / 14)); if (vn < -6) c.serules = Math.min(3, c.serules + (-vn - 6) * .1); } });
  c.allT = c.seb < 1.5 && c.mellett > 0 ? c.allT + dt : 0;
  if (c.rajt && !c.kesz) { c.ido += dt; if (c.pi >= P.cel) c.kesz = true; }
  return c; }
/* gépi versenyző: a középvonalat követi előretekintéssel, a sebességet a profilhoz igazítja */
export function botVezet(c, P, prof, be, ugy = 1) { const elore = 5 + c.seb * .42, j = Math.min(P.N - 1, c.pi + Math.round(elore / 2.5)), k = P.K[Math.min(P.N - 1, c.pi + Math.round((8 + c.seb * .7) / 2.5))], el = szorit(k * 55, -1, 1) * (P.hw - 1.5) * .7;   // kanyarban a belső ív felé húz
  const tx = P.X[j] - P.TZ[j] * el, tz = P.Z[j] + P.TX[j] * el, dx = tx - c.x, dz = tz - c.z, szog = Math.atan2(dx, -dz) - c.yaw, e = Math.atan2(Math.sin(szog), Math.cos(szog)); { const beta = c.seb > 5 ? c.v / c.seb : 0, tul = Math.abs(beta) > .2 ? beta * 2.2 : 0; be.kormany = szorit(e * 2.4 + tul - c.r * .12, -1, 1); }   /* nagy csúszásnál ellenkormányoz */
  const hiba = Math.abs(c.pd - el), cel = prof[Math.min(P.N - 1, c.pi + 2)] * ugy * (1 - szorit((hiba - 1.2) / 5, 0, .3) - szorit((c.csuszas - .22) * 1.2, 0, .25)), kul = cel - c.u;   /* ha sodródik vagy letér az ívről, visszavesz */ be.gaz = (c.csuszas > .34 && c.seb > 10 ? (c.A.hajtas === 'awd' ? .3 : .14) : szorit(kul * .5 + .2, 0, 1)) * Math.max(.4, 1 / (1 + c.porges * 1.2)); be.fek = kul < -.6 ? szorit(-kul * .5, 0, 1) : 0; be.kezi = 0;
  { const igeny = Math.min(1, c.u * c.u * Math.abs(P.K[c.pi]) / (c.felulet.mu * c.A.tap * 9.81)), marad = Math.sqrt(Math.max(.02, 1 - igeny * igeny)); be.gaz = Math.min(be.gaz, .15 + marad * .9); be.fek *= (.35 + marad * .65) * (1 - .55 * Math.abs(be.kormany)); if (c.seb > 6 && Math.abs(c.v) / c.seb > .3) { be.fek = 0; be.gaz = Math.max(be.gaz, c.A.hajtas === 'awd' ? .35 : .15); } }   /* nagy farolásban nem fékez: kis gázzal kiegyenesít */   /* tapadási kör: kanyarban nem ad teljes gázt és nem fékez teljes erővel */ if (c.pi >= P.cel) { be.gaz = 0; be.fek = .7; } return be; }
