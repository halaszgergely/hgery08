/* HGWS GŐZSZIVATTYÚ-TELEP – szimuláció: tűztér, kazán, gőzgép, szivattyú, víztorony, város, kopás, gazdaság.
   DOM nélkül, node-ban is fut. Fix lépésköz (LEPES valós másodperc), minden véletlen a mentett magból jön:
   azonos kezdőállapotra és azonos bemenetre azonos a lefutás. A teljes állapot (this.s) sima JSON. */
import { LEPES, ORA_MP, K, gorbe, FEJL, KARB, ESEM, SZERZ, SZABAD, KUT, KAZAN_T, GEP_T, KORSZAK, KOR_NAP, hianyzik } from './adat.js?v=202612090819';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const DH = LEPES / ORA_MP;                  // egy lépés játékórában
const RPM = 60 / (2 * Math.PI);             // rad/s → 1/perc
const ATM = 1.013;

/** A telített gőz abszolút nyomása (bar) a hőmérsékletből (°C), Antoine-képlettel. */
export const psat = T => 0.00133322 * Math.pow(10, 8.14019 - 1810.94 / (244.485 + T));
/** A telített gőz sűrűsége (kg/m³) az abszolút nyomásból. */
const rhoGoz = pAbs => 0.6 * Math.pow(pAbs, 0.94);
const f1 = v => (Math.round(v * 10) / 10).toLocaleString('hu-HU');
const f0 = v => Math.round(v).toLocaleString('hu-HU');

export class Sim {
  /** o: { szerz: index a SZERZ-ben | szabad: true, fejl: {id: 1}, penz, mag } vagy { allapot: mentett állapot } */
  constructor(o = {}) {
    if (o.allapot) { this.s = o.allapot; this.sz = this.s.szId === 'szabad' ? SZABAD : SZERZ.find(x => x.id === this.s.szId) || SZERZ[0]; this.s.hang = []; }
    else {
      const sz = this.sz = o.szabad ? SZABAD : SZERZ[o.szerz | 0], f = { ...(o.fejl || {}) }, db = 1 + !!f.kazan2 + !!f.kazan3;
      const kozep = (K.VIZ_MIN + 0.55 * (K.VIZ_MAX - K.VIZ_MIN)) * db, tMax = f.torony5 ? 3500 : f.torony4 ? 2000 : f.torony3 ? 1200 : f.torony2 ? 750 : 400;
      const kezd = { hideg: [20, 0, 0], langyos: [62, 0, 0], parazs: [153, 70, 75] }[sz.kezd] || [20, 0, 0];
      this.s = {
        szId: sz.id, ism: !!o.ism, mag: (o.mag ?? 20261204) | 0, t: 0, kezdOra: sz.kezdOra, nap: 1, ora: sz.kezdOra, alap: sz.alap,
        penz: o.penz ?? sz.penz ?? 400, fejl: f,
        // kezelőszervek
        csapp: 0, tap: 0, goz: 0, lefuv: false, sip: false, regAuto: !!f.regulator, regNy: 6.5, tapAuto: !!f.tapauto, futoBe: !!f.futo, huzAuto: !!f.huzatauto, huzCel: 7.5, lefAuto: !!f.lefuvauto, szenAuto: !!f.szenauto, torAuto: !!f.toronyvez,
        // tűztér
        nyers: kezd[1] * db, izzo: kezd[2] * db, salak: kezd[2] ? 12 * db : 0, hoTuz: kezd[2] ? 25 * db : 0, ajto: 0, razIdo: 0, futoIdo: 0,
        // kazán
        viz: kozep, T: kezd[0], szelepNy: false, emel: 0, beragadt: false, utes: 0, iszap: 0.4, kazanko: 0.04, tulhev: 0, zar: 0,
        // gép
        om: 0, reg: 0, regV: 0, gGep: 0, torott: '',
        // torony, város
        torony: tMax * (sz.torony ?? 0.6), zaj: 0, eleg: 85,
        // gazdaság, kopás
        bunker: 1800, rend: [], kop: { tom: 0.08, csap: 0.05, dug: 0 }, ken: 0.8, karb: null,
        terv: (sz.esem || []).map(e => ({ id: e.id, kezd: (e.nap - 1) * 24 + e.ora, hossz: e.hossz ?? ESEM[e.id].hossz })),
        stat: { szall: 0, szen: 0, bev: 0, kiad: 0, birsag: 0, hiany: 0, tul: 0, razas: 0, olaj: 0, napok: 0, hibatlan: 0, vizsgaBuk: false },
        napSt: { szall: 0, szen: 0, hiany: 0, penz0: 0 }, fig: {}, naplo: [], meta: { kut: { ...(o.meta?.kut || {}) }, perm: { ...(o.meta?.perm || {}) } }, vege: null, hang: [], ujNap: false
      };
      this.s.napSt.penz0 = this.s.penz;
      this.uzen(`${sz.n} – ${sz.varos}. ${sz.kezd === 'parazs' ? 'A tűz lefojtva parázslik, a kazánban maradt némi nyomás.' : 'A kazán hideg, a rostély üres.'}`, 'info');
    }
    Sim.beallit(this.s); this.s.kor ??= this.sz.kor | 0;
    this.m = {};
    this.meres();
  }

  /** A szabályzók gyári beállítása (a régi mentésekbe is bekerül). */
  static beallit(s) {
    const a = { regNy: 6.5, regMem: 0, huzCel: 7.5, regFek: 0.39, regErz: 0.71, tapSzint: 0.58, tapKar: 0.2, huzRugo: 0.25, lefIdo: 8, lefHossz: 6, olajCsepp: 0.35, torCel: 0.8, torErz: 0.4, tapUszo: 0.58, huzMem: 0, lefKov: 0, lefVeg: 0 };
    for (const k in a) s[k] ??= a[k];
    s.kal ??= { reg: 0, tap: 0, huz: 0 }; s.rec ??= []; s.meta ??= { kut: {}, perm: {} }; s.lancSeb ??= 0.5; s.lancBe ??= !!s.fejl.lancrostely;
  }

  /** Állandó fejlesztés szintje. */
  pl(id) { return (this.s.meta.perm || {})[id] | 0; }
  /** Ki van-e kutatva (ami nincs a kutatási fán, az mindig elérhető). */
  kutatva(id) { return !KUT.some(k => k.id === id) || !!(this.s.meta.kut || {})[id]; }
  /** A legjobb megvett kazán- és géptípus. */
  get kt() { const f = this.s.fejl; return [...KAZAN_T].reverse().find(t => !t.id || f[t.id]); }
  get gt() { const f = this.s.fejl; return [...GEP_T].reverse().find(t => !t.id || f[t.id]); }
  /** Megvehető-e most: elérkezett a korszaka, és ki van kutatva. */
  elerheto(id) { const d = FEJL.find(x => x.id === id); return !!d && (d.kor | 0) <= this.s.kor && this.kutatva(id); }
  /** Az évszám: szabad játékban a napokkal halad. */
  get ev() { const s = this.s; return 1870 + s.kor * 10 + (this.sz.novekedes ? Math.min(9, Math.floor(((s.nap - 1) % KOR_NAP) * 2.5)) : 0); }
  /** A víz ára: a gazdagodó város korszakonként többet fizet. */
  get vizAr() { return this.sz.ar * (1 + 0.12 * this.s.kor); }
  get szenAr() { return K.SZEN_AR * (1 - 0.06 * this.pl('szenar')) * (this.s.fejl.iparvagany ? 0.9 : 1); }

  /* ---------- származtatott adatok ---------- */
  get db() { const f = this.s.fejl; return 1 + !!f.kazan2 + !!f.kazan3; }
  /** Gépsorok száma (gőzgép + szivattyú). Az első gép állapota maga `s`, a többié `s.gk`. */
  get gepDb() { const f = this.s.fejl; return 1 + !!f.gep2 + !!f.gep3; }
  get gk() { const s = this.s; if (!s.gk) s.gk = []; while (s.gk.length < this.gepDb - 1) s.gk.push({ om: 0, reg: s.reg || 0, regV: 0, g: 0 }); return s.gk; }
  get toronyMax() { const f = this.s.fejl; return f.torony5 ? 3500 : f.torony4 ? 2000 : f.torony3 ? 1200 : f.torony2 ? 750 : 400; }
  get bunkerMax() { const f = this.s.fejl; return f.bunker2 ? 25000 : f.bunker ? 10000 : 3000; }
  /** A műhelymunka ára: a gépalkatrészek minden gépsoron cserélődnek. */
  karbAr(d) { return d.mit === 'ko' || d.mit === 'kal' ? d.ar : d.ar * this.gepDb; }
  get D() { return this.s.fejl.henger ? K.D_NAGY : K.D; }
  get szivV() { return (this.s.fejl.henger ? K.SZIV_V_NAGY : K.SZIV_V) * (this.s.fejl.szivattyu2 ? 1.25 : 1); }
  get abs() { return this.s.kezdOra + this.s.t; }           // órák az első nap éjfélétől
  get rostMax() { return K.ROST_MAX * this.db; }
  aktiv(id) { return this.s.terv.some(e => e.id === id && e.aktiv); }

  rnd() { const s = this.s; let t = s.mag = (s.mag + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }

  uzen(sz, tip = 'info') {
    const s = this.s; s.naplo.push({ t: this.abs, sz, tip }); s.uzDb = (s.uzDb || 0) + 1; if (s.naplo.length > 70) s.naplo.splice(0, s.naplo.length - 70);
    s.hang.push(tip === 'baj' ? 'baj' : tip === 'tel' ? 'csengo' : tip === 'jo' ? 'jo' : 'uzen');
  }
  /** Figyelmeztetés, amit `szunet` óránál sűrűbben nem ismétlünk. */
  figy(kulcs, sz, tip = 'baj', szunet = 1.5) { const s = this.s; if (s.fig[kulcs] != null && s.t - s.fig[kulcs] < szunet) return; s.fig[kulcs] = s.t; this.uzen(sz, tip); }
  fizet(osszeg) { const s = this.s; s.penz -= osszeg; s.stat.kiad += osszeg; }

  /* ---------- a játékos műveletei ---------- */
  lapat(auto = false) {
    const s = this.s, db = this.db; if (s.vege) return false;
    if (s.zar > 0) { if (!auto) this.figy('zar', 'A kazánt javítják, most nem lehet fűteni.', 'info', 0.3); return false; }
    if (s.bunker < 1) { this.figy('ures', 'Üres a szénbunker! Rendelj szenet a műhelyben.', 'baj', auto ? 2 : 0.2); return false; }
    const kg = Math.min(K.LAPAT * db, s.bunker, this.rostMax - s.nyers - s.izzo);
    if (kg < 1) { if (!auto) this.figy('tele', 'A rostély tele van.', 'info', 0.2); return false; }
    s.nyers += kg; s.bunker -= kg; s.ajto = 0.9; s.hang.push('lapat'); return true;
  }
  begyujt(auto = false) {
    const s = this.s, db = this.db; if (s.vege || s.izzo > 3 || s.zar > 0) return false;
    if (s.nyers < 20 * db) { if (!auto) this.figy('nincsSzen', 'Előbb lapátolj szenet a rostélyra.', 'info', 0.2); return false; }
    s.izzo += 12 * db; s.nyers -= 12 * db; s.ajto = 0.9; this.fizet(1); s.hang.push('gyujt'); this.uzen('Begyújtottál.', 'info'); return true;
  }
  raz(auto = false) {
    const s = this.s; if (s.vege || s.razIdo > 0) return false;
    s.razIdo = 1.6; s.hang.push('raz'); if (!auto) s.stat.razas++;
    s.salak *= 0.22; s.izzo *= 0.95; return true;
  }
  olajoz() {
    const s = this.s; if (s.vege) return false;
    if ((this.m.nMax ?? this.m.n) > 40) { this.figy('olajGyors', 'Olajozni csak 40-es fordulat alatt lehet.', 'info', 0.2); return false; }
    this.fizet(4); s.ken = 1; s.stat.olaj++; s.hang.push('olaj'); return true;
  }
  /** Kattintás a biztonsági szelepre: a beragadt szelepet kiütögeti, az ép szelepet megemeli. */
  utoget() {
    const s = this.s; if (s.vege) return;
    if (s.beragadt) { s.hang.push('utes'); if (++s.utes >= 5) { s.beragadt = false; s.utes = 0; this.uzen('A biztonsági szelep kiszabadult.', 'jo'); } }
    else { s.emel = 1.6; s.hang.push('utes'); }
  }
  /** Szénrendelés (kg). Rendeléskor fizetsz, a szén néhány óra múlva érkezik. */
  rendel(kg, auto = false) {
    const s = this.s, uton = s.rend.reduce((a, r) => a + r.kg, 0); if (s.vege) return false;
    if (s.bunker + uton + kg > this.bunkerMax + 1) { this.figy('bunkerTele', 'Ennyi szén nem fér a bunkerbe.', 'info', 0.2); return false; }
    const ar = kg * this.szenAr; if (s.penz - ar < K.CSOD * 0.5 || auto && s.penz - ar < 0) { this.figy('nincsPenz', auto ? 'A szénszerződésre nincs pénz, nem rendeltünk.' : 'Erre nincs pénz.', 'info', auto ? 4 : 0.2); return false; }
    const keses = this.aktiv('szenkeses') ? ESEM.szenkeses.keses : 0;
    this.fizet(ar); s.rend.push({ kg, erk: s.t + (K.SZALL_ORA + keses) / (s.fejl.iparvagany ? 3 : 1) });
    this.uzen(`Megrendelve ${f1(kg / 1000)} t szén, érkezés ${f0(K.SZALL_ORA + keses)} óra múlva.`, 'info'); return true;
  }
  vasarol(id) {
    const s = this.s, d = FEJL.find(x => x.id === id); if (!d || s.vege || s.fejl[id] || hianyzik(d, s.fejl).length || !this.elerheto(id) || s.penz < d.ar) return false;
    const db0 = this.db; this.fizet(d.ar); s.fejl[id] = 1; s.hang.push('penz');
    if (id === 'kazan2' || id === 'kazan3') { const k = this.db / db0; s.viz *= k; s.nyers *= k; s.izzo *= k; s.salak *= k; s.hoTuz *= k; }   // az új kazánt felfűtve adják át
    if (id === 'gep2' || id === 'gep3') this.gk;
    if (id === 'huzatauto') s.huzAuto = true;
    if (id === 'lefuvauto') s.lefAuto = true;
    if (id === 'szenauto') s.szenAuto = true;
    if (id === 'toronyvez') s.torAuto = true;
    if (id === 'lancrostely') s.lancBe = true;
    if (id === 'regulator') { s.regAuto = true; for (const u of [s, ...this.gk]) { u.reg = s.goz; u.regV = 0; } }
    if (id === 'tapauto') s.tapAuto = true;
    if (id === 'futo') s.futoBe = true;
    this.uzen(`Elkészült: ${d.n}.`, 'jo'); return true;
  }
  karbantart(id) {
    const s = this.s, d = KARB.find(x => x.id === id); if (!d || s.vege) return false;
    if (s.karb) { this.figy('vanMunka', 'Már folyik egy munka a műhelyben.', 'info', 0.2); return false; }
    const ar = this.karbAr(d); this.fizet(ar); const ora = d.ora * (1 - 0.15 * this.pl('szerelo')); s.karb = { id, hatra: ora, ossz: ora, all: false, ar }; s.hang.push('penz'); return true;
  }
  megszakit() { const s = this.s, k = s.karb; if (!k) return; const d = KARB.find(x => x.id === k.id), v = (k.ar ?? d.ar) * k.hatra / k.ossz; s.penz += v; s.stat.kiad -= v; s.karb = null; }

  /* ---------- egy lépés ---------- */
  step() {
    const s = this.s; if (s.vege) return;
    s.t += DH;
    const abs = this.abs, nap = Math.floor(abs / 24) + 1; s.ora = abs % 24;
    if (nap !== s.nap) this.ujNap(nap);
    this.esemenyek(abs);
    for (let i = 0; i < s.rend.length; i++) if (s.t >= s.rend[i].erk) { const r = s.rend.splice(i--, 1)[0]; s.bunker = Math.min(this.bunkerMax, s.bunker + r.kg); this.uzen(`Megérkezett ${f1(r.kg / 1000)} t szén.`, 'jo'); }
    this.automatak();
    this.tuzter();
    this.kazan();
    this.gep();
    this.varos();
    this.kopas();
    this.meres();
    if (s.penz < K.CSOD) this.veg(false, 'csod');
    else if (this.sz.napok && s.t >= this.sz.napok * 24) this.lezar();
  }

  ujNap(nap) {
    const s = this.s, n = s.napSt, ber = Math.round(K.BER + FEJL.reduce((a, d) => a + (s.fejl[d.id] && d.napi || 0), 0) + (s.fejl.cseppolajozo ? 4 + 30 * s.olajCsepp * this.gepDb : 0));
    this.fizet(ber); s.stat.napok++; if (n.hiany < 0.5) s.stat.hibatlan++;
    this.uzen(`Vége a(z) ${s.nap}. napnak: ${f0(n.szall)} m³ víz, ${f1(n.szen / 1000)} t szén, eredmény ${f0(s.penz - n.penz0)} K (bérek: ${ber} K).`, n.hiany < 0.5 ? 'jo' : 'info');
    s.nap = nap; s.napSt = { szall: 0, szen: 0, hiany: 0, penz0: s.penz }; s.ujNap = true;
    if (this.sz.novekedes) {
      s.alap *= 1 + this.sz.novekedes;
      const kor = Math.min(KORSZAK.length - 1, Math.floor((nap - 1) / KOR_NAP));
      if (kor > s.kor) { s.kor = kor; s.alap *= 1.08; this.uzen(`Beköszöntöttek az ${KORSZAK[kor]}: új fejlesztések a boltban, a város nő, és többet fizet a vízért.`, 'jo'); }
      // szabad játék: véletlen esemény a mai napra
      if (nap >= 2 && this.rnd() < 0.5) {
        const r = this.rnd(), id = r < 0.3 ? 'tuz' : r < 0.5 ? 'aszaly' : r < 0.68 ? 'szenkeses' : r < 0.84 ? 'vizsga' : 'beragadt';
        if (!s.terv.some(e => e.id === id && !e.kesz)) s.terv.push({ id, kezd: (nap - 1) * 24 + 6 + this.rnd() * 14, hossz: ESEM[id].hossz * (id === 'aszaly' ? 0.6 + this.rnd() : 1) });
      }
      s.terv = s.terv.filter(e => !e.kesz);
    }
  }

  esemenyek(abs) {
    const s = this.s, tel = !!s.fejl.telefon, ki = tel ? 'Telefon: ' : 'Küldönc: ';
    for (const e of s.terv) {
      if (e.kesz) continue; const d = ESEM[e.id];
      if (!e.jelzett && tel && d.elore && abs >= e.kezd - d.elore && abs < e.kezd) { e.jelzett = true; this.uzen(`Telefon: ${d.jelez} Kezdés kb. ${f0(e.kezd - abs)} óra múlva.`, 'tel'); }
      if (!e.aktiv && abs >= e.kezd) {
        e.aktiv = true;
        if (e.id === 'beragadt') { s.beragadt = true; s.utes = 0; e.kesz = true; e.aktiv = false; this.uzen(d.kezd, 'baj'); continue; }
        if (e.id === 'szenkeses') for (const r of s.rend) r.erk += d.keses;
        if (e.id === 'tuz' && !tel) e.kesve = e.kezd + 0.35; else this.uzen(ki + d.kezd, e.id === 'vizsga' ? 'tel' : 'baj');
      }
      if (e.kesve && abs >= e.kesve) { e.kesve = 0; this.uzen(ki + d.kezd, 'baj'); }      // telefon nélkül a tűz híre késve ér ide
      if (e.aktiv && abs >= e.kezd + e.hossz) {
        e.aktiv = false; e.kesz = true;
        this.uzen(e.id === 'vizsga' ? (e.vetseg ? 'A kazánfelügyelő hiányosságokat talált, és elment.' : 'A kazánvizsgálat rendben lezárult.') : d.veg, e.id === 'vizsga' && e.vetseg ? 'baj' : 'jo');
      }
    }
    // a telefon a napi csúcsok előtt is szól
    if (tel) { const o = s.ora, e = o - DH; if (e < 5.667 && o >= 5.667) this.uzen('A város jelzi: reggeli csúcs 20 perc múlva.', 'tel'); if (e < 17.667 && o >= 17.667) this.uzen('A város jelzi: esti csúcs 20 perc múlva.', 'tel'); }
  }

  automatak() {
    const s = this.s, db = this.db;
    if (s.razIdo > 0) s.razIdo -= LEPES;
    if (s.ajto > 0) s.ajto -= LEPES;
    if (s.zar > 0) { s.zar -= DH; if (s.zar <= 0) { s.zar = 0; this.uzen('Az új tűzcső a helyén van, a kazán újra fűthető.', 'jo'); } }
    if (s.fejl.futo && s.futoBe && s.zar <= 0 && (s.futoIdo -= LEPES) <= 0) {
      s.futoIdo = 1.1;
      if (s.izzo < 3) { if (s.csapp > 0.2) { if (s.nyers < 60 * db) this.lapat(true); else this.begyujt(true); } }
      else if (s.nyers + s.izzo < (110 + 110 * s.csapp) * db) this.lapat(true);
      else if (s.salak > 0.5 * K.SALAK_MAX * db) this.raz(true);
    }
    const f = s.fejl, m = this.m;
    if (f.lancrostely && s.lancBe && s.zar <= 0 && s.bunker > 0) {   // láncrostély: a gép hajtja, a sebességét a játékos állítja
      const hajt = clamp((m.nMax ?? 0) / 40, 0, 1), kg = Math.min(s.bunker, K.EGES_MAX * db * 1.3 * s.lancSeb * hajt * DH, Math.max(0, this.rostMax - s.nyers - s.izzo));
      s.nyers += kg; s.bunker -= kg; s.salak *= 1 - DH * 2.5 * s.lancSeb * hajt;
    }
    if (f.tapauto) {                                              // úszó: a kazánkő és a sós víz megragasztja, csak nagyobb eltérésre mozdul
      const holt = 0.012 + 0.22 * s.kazanko + 0.012 * s.iszap;
      if (m.szint - s.tapUszo > holt) s.tapUszo = m.szint - holt; else if (s.tapUszo - m.szint > holt) s.tapUszo = m.szint + holt;
      if (s.tapAuto) s.tap += (clamp((s.tapSzint + s.kal.tap - s.tapUszo) * (2 + 18 * s.tapKar), 0, 1) - s.tap) * Math.min(1, LEPES * 2.5);
    }
    if (f.huzatauto) {                                            // membrán: késve követi a nyomást, a rugó adja az erősítést
      s.huzMem += (m.p - s.huzMem) * Math.min(1, LEPES * 0.5);
      if (s.huzAuto && s.zar <= 0) {
        const cel = s.huzMem > this.kt.szelep - 0.25 ? 0 : clamp(0.45 + (s.huzCel + s.kal.huz - s.huzMem) * (0.2 + 2.8 * s.huzRugo), 0, 1);
        s.csapp += (cel - s.csapp) * Math.min(1, LEPES * 1.5);
      }
    }
    if (f.lefuvauto && s.lefAuto) {                               // óramű: a vízszintet nem nézi
      const abs = this.abs; if (!s.lefKov || s.lefKov > abs + s.lefIdo) s.lefKov = abs + s.lefIdo;
      if (abs >= s.lefKov) { s.lefKov += s.lefIdo; s.lefVeg = abs + s.lefHossz / 60; s.lefuv = true; s.hang.push('katt'); }
      else if (s.lefVeg && abs >= s.lefVeg) { s.lefVeg = 0; s.lefuv = false; s.hang.push('katt'); }
    }
    if (m.nMax > 1) for (const k of ['reg', 'tap', 'huz']) if (f[{ reg: 'regulator', tap: 'tapauto', huz: 'huzatauto' }[k]]) s.kal[k] = clamp(s.kal[k] + (this.rnd() - 0.5) * Math.sqrt(DH) * 0.035, -0.25, 0.25);   // a rázkódó gépházban a szabályzók elállítódnak
    if (f.szenauto && s.szenAuto && ((s.szenIdo = (s.szenIdo || 0) - DH) <= 0)) {
      s.szenIdo = 0.5; const uton = s.rend.reduce((a, r) => a + r.kg, 0), max = this.bunkerMax;
      if (s.bunker + uton < max / 3) this.rendel(Math.max(1000, Math.floor((0.85 * max - s.bunker - uton) / 1000) * 1000), true);
    }
  }

  tuzter() {
    const s = this.s, m = this.m, db = this.db, f = s.fejl;
    const lev = 0.04 + 0.96 * s.csapp, agy = s.nyers + s.izzo;
    const vastag = 1 - clamp((agy + 2 * s.salak - 300 * db) / (160 * db), 0, 0.65);       // a túl vastag ágy és a salak fojt
    const fed = clamp(s.izzo / (80 * db), 0, 1);                                         // vékony izzó ágy: lyukas a tűz
    const salakF = 1 - 0.6 * clamp(s.salak / (K.SALAK_MAX * db), 0, 1);
    let eges = K.EGES_MAX * db * (f.mechhuzat ? 1.35 : 1) * lev * vastag * fed * salakF;                            // kg/h
    if (eges * DH > s.izzo) eges = s.izzo / DH;
    const gyul = Math.min(s.nyers / DH, s.nyers * K.GYUL * (0.2 + 0.8 * lev) * clamp(s.izzo / (30 * db), 0, 1) * salakF);
    s.izzo += (gyul - eges) * DH; s.nyers -= gyul * DH; s.salak += eges * K.HAMU * (1 - 0.1 * this.pl('rostely')) * (f.szenpor ? 0.4 : 1) * DH;
    if (s.izzo < 0.3 && s.izzo > 0) { s.izzo = 0; this.figy('kialudt', 'A tűz kialudt.', 'baj', 0.5); }
    const eta = this.kt.eta * (1 - 0.35 * s.kazanko) * (1 - 0.12 * lev * (1 - fed)) * (s.fejl.elomelegito ? 1.06 : 1) * (f.fustgaz ? 1.04 : 1) * (f.szenpor ? 1.03 : 1) * (s.ajto > 0 ? 0.85 : 1);
    s.hoTuz += (eges * K.FUTOERTEK / 3.6 * eta - s.hoTuz) * Math.min(1, DH / (this.kt.tau * (f.szenpor ? 0.7 : 1)));  // kW, a falazat késleltetésével
    s.stat.szen += eges * DH; s.napSt.szen += eges * DH; m.eges = eges;
  }

  kazan() {
    const s = this.s, m = this.m, db = this.db, f = s.fejl;
    const p = Math.max(0, psat(s.T) - ATM);
    // biztonsági szelep
    if (s.emel > 0) s.emel -= LEPES;
    const volt = s.szelepNy;
    const SZ = this.kt.szelep, SZZ = SZ - 0.45;
    if (!s.beragadt && p >= SZ) s.szelepNy = true; else if (p <= SZZ || s.beragadt) s.szelepNy = false;
    if (s.szelepNy && !volt) { this.figy('lefujt', 'Biztonsági szelep lefújt.', 'baj', 0.4); const v = s.terv.find(e => e.id === 'vizsga' && e.aktiv); if (v) this.vetseg(v, 'lefújt a biztonsági szelep'); }
    const nyitva = (s.szelepNy || s.emel > 0 && !s.beragadt) && p > 0.05;
    const gSzelep = nyitva ? K.SZELEP_KAP * db * (SZ / 9) * clamp((p - SZZ + 0.25) / 0.7, 0.25, 2.2) * Math.min(1, p / 0.5) : 0;
    const gSip = s.sip && p > 0.3 ? K.SIP * Math.min(1, p / 3) : 0;
    const gSziv = 110 * s.kop.tom * p;                                                    // szivárgás a kopott tömítéseken
    const goz = s.T > 100.3 ? s.gGep + gSzelep + gSip + gSziv : 0;                        // kg/h
    // tápvíz, lefúvatás
    const tap = s.viz < K.VIZ_MAX * db * 1.2 ? s.tap * K.TAP_MAX * db * (p >= 1 ? 1 : 0.3) : 0;   // nyomás nélkül csak a kézi szivattyú megy
    const lef = s.lefuv && s.viz > 1500 * db ? K.LEFUV * (p > 0.3 ? 1 : 0.35) : 0;
    const hfg = 2257 - 2.9 * (s.T - 100);
    const Ttap = K.T_TAP + (f.elomelegito ? 55 : 0) + (f.kondenzator ? 20 : 0) + (f.injektor ? 25 : 0);
    const C = s.viz * K.CP + K.C_FEM * db, UA = K.UA * db * (f.szigeteles ? 0.5 : 1);
    s.T = Math.max(K.T_KORNY - 5, s.T + (s.hoTuz * 3600 - goz * hfg - tap * K.CP * (s.T - Ttap) - UA * (s.T - K.T_KORNY) * 3600) * DH / C);
    s.viz = Math.max(400 * db, s.viz + (tap - goz - lef) * DH);
    // iszap és kazánkő: a bepárolt víz sói; a lefúvatás hígít
    const lagy = f.vizlagyito ? 0.4 : 1;
    s.iszap = clamp(s.iszap + goz * DH / (12000 * db) * lagy - s.iszap * lef * DH / s.viz * 6, 0, 6);
    s.kazanko = Math.min(1, s.kazanko + goz * DH * 1.2e-6 / db * (0.2 + s.iszap) * lagy);
    const szint = (s.viz / db - K.VIZ_MIN) / (K.VIZ_MAX - K.VIZ_MIN);
    // kevés víz égő tűz mellett: a tűzcső kiég
    if (szint < 0.03 && s.hoTuz > 80 * db && s.zar <= 0) {
      s.tulhev += DH; this.figy('alacsony', 'A vízszint eltűnt az üvegből, a tűzcső szárazon izzik! Táplálj, vagy fojtsd le a tüzet!', 'baj', 0.4);
      if (s.tulhev > 0.3) { s.tulhev = 0; s.izzo = 0; s.hoTuz *= 0.3; s.zar = 3; this.fizet(650); this.uzen('Kiégett a tűzcső! A tüzet ki kellett húzni, a csere 650 koronába és három órába kerül.', 'baj'); s.hang.push('tores'); }
    } else { s.tulhev = Math.max(0, s.tulhev - DH * 2); if (szint < 0.15) this.figy('kevesViz', 'Alacsony a kazán vízszintje.', 'baj', 1); }
    // sok víz: a gőz vizet ragad a hengerbe
    if (szint > 0.93 && s.gGep > 150) {
      s.kop.dug = Math.min(1, s.kop.dug + DH * (0.5 + 25 * (szint - 0.93)));
      this.figy('vizutes', 'Vízütés! A kazán túl van töltve, víz jut a hengerbe.', 'baj', 0.5);
      if ((s.vuIdo = (s.vuIdo || 0) - LEPES) <= 0) { s.vuIdo = 0.45; s.hang.push('vizutes'); }
    } else if (szint > 0.86) this.figy('sokViz', 'Magas a kazán vízszintje.', 'info', 1);
    const vz = s.terv.find(e => e.id === 'vizsga' && e.aktiv); if (vz && this.abs > vz.kezd + 0.25 && (szint < 0.25 || szint > 0.85)) this.vetseg(vz, 'a vízszint kilépett a megengedett sávból');
    if (s.beragadt && p > SZ + 0.3) this.figy('nemFuj', 'A nyomás a megengedett fölött van, és a szelep nem fúj le! Ütögesd ki, és vedd vissza a tüzet!', 'baj', 0.3);
    m.gSzelep = gSzelep; m.gSip = gSip; m.goz = goz; m.tapKg = tap;
    if (p >= this.kt.robban) this.veg(false, 'robbanas');
  }
  vetseg(e, mi) { const s = this.s; e.vetseg = e.vetseg || {}; if (e.vetseg[mi]) return; e.vetseg[mi] = 1; s.stat.vizsgaBuk = true; s.stat.birsag += ESEM.vizsga.birsag; this.fizet(ESEM.vizsga.birsag); this.uzen(`A kazánfelügyelő megbírságolt (${ESEM.vizsga.birsag} K): ${mi}.`, 'baj'); }

  /** Fokozatos expanzió: a gépsorok hengerfelülete és az átömlők térfogata. */
  static FOK = [1, 2.4, 5.5];
  static ATOMLO = 12;        // m³

  gep() {
    const s = this.s, m = this.m, f = s.fejl, D = this.D, V = this.szivV, A0 = Math.PI * D * D / 4;
    const p = Math.max(0, psat(s.T) - ATM), gepek = [s, ...this.gk], N = gepek.length, tom = 1 - 0.45 * s.kop.tom;
    let plafon = 1;                                                   // toronyszint-vezérlés: ha a torony a tartott szint fölé telik, az úszó huzalja visszafogja a regulátort
    if (f.toronyvez && s.torAuto && f.regulator && s.regAuto) plafon = clamp(1 - (s.torony / this.toronyMax - s.torCel) * (3 + 15 * s.torErz), 0, 1);
    s.regMem += (p - s.regMem) * Math.min(1, LEPES * 0.8);            // a regulátor impulzuscsöve késve követi a kazánnyomást
    while (s.rec.length < N - 1) s.rec.push(0.607 * Sim.ATOMLO);                       // átömlő: légköri nyomásról indul
    const Qe = gepek.reduce((a, u) => a + V * u.om * RPM * 60 * 0.95 * tom, 0);
    const H = K.H_KUT + K.H_TORONY + K.H_SZINT * s.torony / this.toronyMax + K.H_SURL * (f.acelcso ? 0.5 : 1) * (Qe / (500 * Math.sqrt(N))) ** 2;
    const Msz = 1000 * 9.81 * H * V / (2 * Math.PI) / K.ETA_MECH;
    const Ms0 = K.M_SURL * (f.gorgocsapagy ? 0.6 : 1) * (1 + 3 * s.kop.csap + (s.ken < 0.15 ? 1.5 : 0));
    const veszt = K.GOZVESZT * (f.tulhevito ? 0.84 : 1) * (f.compound ? 0.85 : 1) * this.gt.veszt, corl = !!this.gt.id;
    const vak = pa => f.kondenzator ? K.VAKUUM * Math.min(1, pa / 1.5) : 0;
    const recP = M => Math.max(0.15, Math.pow(M / Sim.ATOMLO / 0.6, 1 / 0.94));          // abszolút nyomás az átömlőben
    let Q = 0, kW = 0, nMax = 0; const nk = [], g = [], pin = [];
    gepek.forEach((u, i) => {
      const n = u.om * RPM, nn = n / K.N_NEVL, A = A0 * Sim.FOK[i], utolso = i === N - 1; let nyit = s.goz, Pin, mep, tolt = 1;
      if (i === 0) {
        if (f.regulator && s.regAuto) {                     // regulátor: annyi gőzt enged a gépre, amennyit a kazán a tartott nyomáson ki tud adni
          let cel = clamp(0.5 + (s.regMem - (s.regNy + 4 * s.kal.reg)) * (0.4 + 4 * s.regErz), 0, 1);   // rugó: tartott nyomás; csúszósúly: érzékenység
          cel = Math.min(cel, plafon, clamp(1 - (n - 92) / 10, 0, 1));                             // a röpsúlyok csak túlpörgésnél szólnak bele
          u.regV = (u.regV || 0) + (25 * (cel - (u.reg || 0)) - (0.6 + 15 * s.regFek) * (u.regV || 0)) * LEPES; u.reg = (u.reg || 0) + u.regV * LEPES;
          if (u.reg < 0) { u.reg = 0; u.regV = 0; } else if (u.reg > 1) { u.reg = 1; u.regV = 0; }
          if (corl) tolt = u.reg; else nyit = Math.min(s.goz, u.reg);    // Corliss: a regulátor a töltést rövidíti, nem fojt
          s.kop.tom = Math.min(1, s.kop.tom + Math.abs(u.regV) * LEPES * 2e-5);   // a lengő regulátor rángatja a szelepet
        }
        if (s.torott) nyit = 0;
        const se = Math.pow(nyit, 2.4), pa = se > 0 ? p * se / (se + 0.15 * nn + 1e-3) : 0;   // fojtás a szelepen: nagyobb fordulatnál kisebb a beömlő nyomás
        Pin = pa + ATM; m.pa = pa; m.nyit = nyit;
        mep = N === 1 ? pa * K.DIAGRAM * (1 - 0.5 * s.kop.dug) + vak(pa) - K.ELLENNY                       // egyetlen gép: a régi indikátordiagram
          : (Pin * 0.7 * (1 - 0.5 * s.kop.dug) - recP(s.rec[0]));
        mep *= 0.3 + 0.7 * tolt;
      } else {
        Pin = s.torott ? 0 : recP(s.rec[i - 1]);
        mep = Pin * 0.7 * (1 - 0.5 * s.kop.dug) - (utolso ? ATM + K.ELLENNY - vak(Pin - ATM + 1) : recP(s.rec[i]));
      }
      const Mg = mep * 1e5 * A * K.L / Math.PI;                                              // N·m (kettős működésű henger)
      const Ms = Ms0 * Math.sqrt(Sim.FOK[i]) + K.M_SURLV * nn;
      if (u.om > 0.02) { u.om += (Mg - Msz - Ms) / (K.J * Math.sqrt(Sim.FOK[i])) * LEPES; if (u.om < 0.02) u.om = 0; }
      else u.om = Mg > Msz + Ms * 1.4 ? 0.03 : 0;                                            // tapadás: csak elég nyomatékkal indul
      const n2 = u.om * RPM;
      u.g = n2 > 0.5 && Pin > 0.2 ? rhoGoz(Pin) * A * K.L * 2 * K.TOLTES * veszt * (0.2 + 0.8 * tolt) * n2 * 60 : 0;   // kg/h
      if (n2 > K.N_VESZ) {                                                                   // túlpörgés
        const k = 0.008 * (1 + (n2 - K.N_VESZ) / 10) * LEPES / N; s.kop.csap = Math.min(1, s.kop.csap + k); s.kop.dug = Math.min(1, s.kop.dug + k * 0.5);
        this.figy('tulporog', N > 1 ? `Túlpörgés a(z) ${['nagy', 'közép', 'kis'][i]}nyomású gépen! Zárd a gőzszelepet!` : 'Túlpörgés! A gép szétrázza magát – zárd a gőzszelepet!', 'baj', 0.3);
      }
      Q += V * n2 * 60 * 0.95 * tom; kW += Mg * u.om / 1000; nMax = Math.max(nMax, n2); g.push(u.g); pin.push(Pin);
      if (i) nk.push(n2);
    });
    // átömlők: az előző gép fáradt gőze be, a következő gép fogyasztása ki; túlnyomásnál lefúj
    for (let i = 0; i < N - 1; i++) {
      s.rec[i] = Math.max(0.1, s.rec[i] + (g[i] - g[i + 1]) * DH);
      const P = recP(s.rec[i]); if (P > 5.5) { s.rec[i] = 0.6 * Math.pow(5.5, 0.94) * Sim.ATOMLO; this.figy('atomlo' + i, 'Lefújt az átömlő biztonsági szelepe: a következő gép nem bírja elnyelni a gőzt.', 'info', 3); }
    }
    s.gGep = g[0];
    const allj = () => { for (const u of gepek) u.om = 0; };
    if (!s.torott && s.kop.csap >= 1) { s.torott = 'csap'; allj(); s.hang.push('tores'); this.uzen(N > 1 ? 'Besült egy főcsapágy! A gépek állnak, amíg a műhelyben ki nem cserélteted.' : 'Besült a főcsapágy! A gép áll, amíg a műhelyben ki nem cserélteted.', 'baj'); }
    if (!s.torott && s.kop.dug >= 1) { s.torott = 'dug'; allj(); s.hang.push('tores'); this.uzen(N > 1 ? 'Kitört egy hengerfedél! A gépek állnak, amíg a műhelyben meg nem javíttatod.' : 'Kitört a hengerfedél! A gép áll, amíg a műhelyben meg nem javíttatod.', 'baj'); }
    m.p = p; m.Q = Q; m.H = H; m.kW = kW; m.vizKW = 9.81 * H * Q / 3600; m.nMax = nMax; m.nk = nk; m.rec = s.rec.slice(0, N - 1).map(M => recP(M) - ATM);
  }

  varos() {
    const s = this.s, m = this.m, max = this.toronyMax;
    s.zaj += -s.zaj * DH * 1.5 + (this.rnd() - 0.5) * Math.sqrt(DH) * 0.35;
    const f = s.fejl; let igeny = s.alap * gorbe(s.ora, this.sz.csucs || 1) * (1 + s.zaj) * (f.gyar ? 1.18 : 1);
    for (const e of s.terv) if (e.aktiv) { const d = ESEM[e.id]; if (d.szorzo) igeny *= d.szorzo; if (d.plusz) igeny += d.plusz * (0.6 + 0.4 * s.alap / 200); }
    s.torony += m.Q * DH;
    let ki = igeny * DH; if (ki > s.torony) ki = s.torony; s.torony -= ki;
    if (s.torony > max) { s.stat.tul += s.torony - max; s.torony = max; this.figy('tul', 'A víztorony túlcsordul: a fölös víz elfolyik.', 'info', 2); }
    let bev = ki * this.vizAr * (f.gyar ? 1 + 0.4 * 0.18 / 1.18 : 1);
    m.ontoz = 0;
    if (f.ontozes && (s.ora >= 21 || s.ora < 5)) {                    // éjszakai öntözővíz a fölöslegből
      const o = Math.min(s.alap * 0.4 * DH, Math.max(0, s.torony - max / 3)); s.torony -= o; ki += o; bev += o * this.vizAr * 0.6; m.ontoz = o / DH;
    }
    if (f.iroszerkezet && ((s.iroT = (s.iroT || 0) + DH) >= 0.25)) { s.iroT = 0; (s.iro ||= []).push([+m.p.toFixed(2), +(s.torony / max).toFixed(3), Math.round(m.Q || 0), Math.round(igeny)]); if (s.iro.length > 96) s.iro.shift(); }
    s.penz += bev; s.stat.bev += bev; s.stat.szall += ki; s.napSt.szall += ki;
    const hiany = igeny * DH - (ki - m.ontoz * DH), ar = s.torony / max;
    if (hiany > igeny * DH * 0.02) {
      const vh = this.pl('varoshaza'), b = hiany * K.BIRSAG * (1 - 0.1 * vh); s.penz -= b; s.stat.birsag += b; s.stat.kiad += b; s.stat.hiany += DH * 60; s.napSt.hiany += DH * 60;
      s.eleg -= DH * (10 + 20 * hiany / (igeny * DH)) * (1 - 0.08 * vh);
      this.figy('toronyUres', 'Kiürült a víztorony – a város víz nélkül maradt! Minden hiányzó köbméter bírságba kerül.', 'baj', 2);
    } else if (ar < 0.1) { s.eleg -= DH * 3; this.figy('keves', 'A víztorony szintje 10% alatt van, a városban gyenge a nyomás.', 'baj', 2); }
    else s.eleg += DH * (ar > 0.3 ? 4 : 1.5);
    s.eleg = clamp(s.eleg, 0, 100);
    m.igeny = igeny; m.ki = ki / DH; m.toronyAr = ar;
    if (s.eleg <= 0) this.veg(false, 'felbontas');
  }

  kopas() {
    const s = this.s, k = s.karb, ns = [s.om * RPM, ...this.gk.map(u => u.om * RPM)], n = Math.max(...ns);
    if (s.fejl.cseppolajozo && n > 1) s.ken = Math.min(1, s.ken + DH * s.olajCsepp / 4);
    if (n > 1) {
      const ford = ns.reduce((a, b) => a + b, 0) / ns.length * 60 * DH;               // a kopás a gépsorok átlagos fordulatával nő; a javítás minden gépsorra szól
      s.kop.tom = Math.min(1, s.kop.tom + ford * 6e-7 * (1 + this.m.p / 9) * (1 - 0.1 * this.pl('tomites')));
      s.kop.csap = Math.min(1, s.kop.csap + ford * 4e-7 * (s.ken < 0.15 ? 5 : 1) * (n > K.N_MAX ? 4 : 1) * (1 - 0.1 * this.pl('csapagy')) * (s.fejl.gorgocsapagy ? 0.5 : 1));
      s.ken = Math.max(0, s.ken - DH / 14);
      if (s.ken < 0.15) this.figy('szaraz', 'A csapágyak szárazon futnak – olajozz!', 'baj', 2);
      if (s.kop.tom > 0.6) this.figy('tom', 'A tömítések erősen szivárognak, cseréltesd ki őket.', 'info', 6);
      if (s.kop.csap > 0.7) this.figy('csap', 'A csapágyak kotyognak, ideje cserélni.', 'info', 6);
    }
    if (s.bunker < 300 && !s.rend.length) this.figy('fogySzen', 'Fogytán a szén a bunkerben.', 'baj', 3);
    if (s.salak > 0.75 * K.SALAK_MAX * this.db) this.figy('salak', 'A rostély salakos, a tűz fullad.', 'info', 2);
    if (k) {                                                // műhelymunka: csak akkor halad, ha a feltétele teljesül
      const d = KARB.find(x => x.id === k.id), ok = d.kell === 'lassu' ? n <= 40 : n < 2 && (d.kell !== 'hideg' || this.m.p < 1);
      k.all = !ok;
      if (ok && (k.hatra -= DH) <= 0) {
        if (d.mit === 'kal') s.kal = { reg: 0, tap: 0, huz: 0 };
        else if (d.mit === 'ko') { s.kazanko = 0; s.iszap = 0.2; } else { s.kop[d.mit] = 0; if (d.mit === 'csap') s.ken = 1; if (s.torott === d.mit) s.torott = ''; }
        s.karb = null; this.uzen(`Kész: ${d.n.toLowerCase()}.`, 'jo');
      }
    }
  }

  /** A kijelzett mért értékek (this.m) frissítése az állapotból. */
  meres() {
    const s = this.s, m = this.m, db = this.db;
    m.p = Math.max(0, psat(s.T) - ATM); m.T = s.T; m.n = s.om * RPM; m.nMax ??= m.n; m.nk ??= [];
    m.szint = (s.viz / db - K.VIZ_MIN) / (K.VIZ_MAX - K.VIZ_MIN);
    m.agy = (s.nyers + s.izzo) / this.rostMax; m.salak = s.salak / (K.SALAK_MAX * db); m.tuz = clamp(s.hoTuz / (900 * db), 0, 1);
    m.toronyAr = s.torony / this.toronyMax; m.szelep = (s.szelepNy || s.emel > 0 && !s.beragadt) && m.p > 0.05;
    m.eges ??= 0; m.Q ??= 0; m.H ??= 40; m.igeny ??= s.alap * gorbe(s.ora, this.sz.csucs || 1); m.ki ??= m.igeny; m.goz ??= 0; m.kW ??= 0; m.vizKW ??= 0; m.nyit ??= 0; m.pa ??= 0; m.gSzelep ??= 0; m.gSip ??= 0; m.tapKg ??= 0;
    m.hatasfok = m.eges > 5 ? m.vizKW / (m.eges * K.FUTOERTEK / 3.6) : 0;
  }

  /* ---------- szerződés, vég ---------- */
  /** A szerződés céljai az állásukkal: [{ n, all, ok }] */
  celok() {
    const s = this.s, c = this.sz.cel || {}, l = [];
    if (c.hiany != null) l.push({ n: `Vízhiány legfeljebb ${c.hiany} perc`, all: `${f0(s.stat.hiany)} perc`, ok: s.stat.hiany <= c.hiany });
    if (c.eleg != null) l.push({ n: `Elégedettség a végén legalább ${c.eleg}%`, all: `${f0(s.eleg)}%`, ok: s.eleg >= c.eleg });
    if (c.szall != null) l.push({ n: `Legalább ${f0(c.szall)} m³ leszállított víz`, all: `${f0(s.stat.szall)} m³`, ok: s.stat.szall >= c.szall });
    if (c.vizsga) l.push({ n: 'Hibátlan kazánvizsgálat', all: s.stat.vizsgaBuk ? 'bírság' : s.terv.some(e => e.id === 'vizsga' && e.kesz) ? 'rendben' : 'még hátravan', ok: !s.stat.vizsgaBuk });
    return l;
  }
  get dij() { return Math.round(this.sz.dij * (this.s.ism ? 0.5 : 1)); }
  lezar() { const ok = this.celok().every(c => c.ok); if (ok) { this.s.penz += this.dij; this.s.stat.bev += this.dij; } this.veg(ok, ok ? 'siker' : 'kudarc'); }
  veg(siker, ok) { const s = this.s; if (s.vege) return; s.vege = { siker, ok, t: s.t }; s.hang.push(siker ? 'siker' : ok === 'robbanas' ? 'robban' : 'kudarc'); }
  /** A szabad játék pontszáma: az összes leszállított víz, m³. */
  pont() { return Math.floor(this.s.stat.szall); }
  /** A következő órák várható fogyasztása (telefonnal), m³/h. */
  elorejelzes(orak = 8, lepes = 0.5) {
    const s = this.s, ki = [];
    for (let h = 0; h <= orak; h += lepes) {
      const abs = this.abs + h; let v = s.alap * gorbe(abs % 24, this.sz.csucs || 1);
      for (const e of s.terv) if (!e.kesz && abs >= e.kezd && abs < e.kezd + e.hossz && (e.aktiv || e.jelzett)) { const d = ESEM[e.id]; if (d.szorzo) v *= d.szorzo; if (d.plusz) v += d.plusz * (0.6 + 0.4 * s.alap / 200); }
      ki.push(v);
    }
    return ki;
  }
  ment() { const s = this.s, h = s.hang; s.hang = []; const o = JSON.parse(JSON.stringify(s)); s.hang = h; return o; }
}
