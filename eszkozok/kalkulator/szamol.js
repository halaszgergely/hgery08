/* HGWS Öntözési kalkulátor – a számoló logika, a felülettől függetlenül (később IoT öntözővezérlőhöz).
   calculateWater(input) → result

   input = {
     area:      kertméret m²-ben
     plant:     'gyep' | 'zoldseges' | 'viragagyas' | 'gyumolcsfa' | 'cserje'
     soil:      'homok' | 'valyog' | 'agyag'
     method:    'szorofej' | 'csepegteto' | 'kezi'
     et0:       napi ET0 értékek mm-ben (tömb, pl. az elmúlt 3 nap + 3 nap előrejelzés)
     rainPast:  csapadék az elmúlt napokban: napi értékek tömbje (mm) vagy összeg
     rainNext:  várható csapadék a következő napokban: napi értékek tömbje (mm) vagy összeg
                (tömbnél a napi ESO_KUSZOB alatti esőt nem számoljuk)
     flowLpm:   a szórófej(ek) együttes teljesítménye, liter/perc (csak szórófejnél)
   }
   Mértékegység: 1 mm víz 1 m²-en = 1 liter. */
export const NOVENYEK = {
  gyep:       { nev: 'Gyep',            kc: 0.85 },
  zoldseges:  { nev: 'Zöldséges',       kc: 1.0 },
  viragagyas: { nev: 'Virágágyás',      kc: 0.9 },
  gyumolcsfa: { nev: 'Gyümölcsfa',      kc: 0.75 },
  cserje:     { nev: 'Cserje',          kc: 0.6 }
};
// maxMm: ennyi vizet tud a talaj egyszerre befogadni és megtartani a gyökérzónában (mm / alkalom)
export const TALAJOK = {
  homok:  { nev: 'Homok',  maxMm: 8 },
  valyog: { nev: 'Vályog', maxMm: 15 },
  agyag:  { nev: 'Agyag',  maxMm: 22 }
};
// hatásfok: a kijuttatott víz mekkora része hasznosul (elpárolgás, elfolyás, elsodródás nélkül)
export const MODOK = {
  szorofej:   { nev: 'Szórófej',    hatasfok: 0.75 },
  csepegteto: { nev: 'Csepegtető',  hatasfok: 0.9 },
  kezi:       { nev: 'Kézi',        hatasfok: 0.65 }
};
export const ESO_HASZNOSUL = 0.8;     // a lehullott eső ennyi része jut a gyökerekhez
export const ESO_KUSZOB = 2;          // napi 2 mm alatti esőt nem veszünk figyelembe (az elpárolog)

const num = (v, def = 0) => { const n = Number(v); return Number.isFinite(n) ? n : def; };

export function calculateWater(input) {
  const area = Math.max(0, num(input.area));
  const plant = NOVENYEK[input.plant] || NOVENYEK.gyep;
  const soil = TALAJOK[input.soil] || TALAJOK.valyog;
  const method = MODOK[input.method] || MODOK.szorofej;
  const et0 = (Array.isArray(input.et0) ? input.et0 : [input.et0]).map(x => num(x, NaN)).filter(Number.isFinite);
  const et0Napi = et0.length ? et0.reduce((a, b) => a + b, 0) / et0.length : 0;
  const napok = Math.max(1, et0.length);
  const esoOssz = v => Array.isArray(v) ? v.map(x => num(x)).filter(x => x >= ESO_KUSZOB).reduce((a, b) => a + b, 0) : Math.max(0, num(v));
  const rainPast = esoOssz(input.rainPast), rainNext = esoOssz(input.rainNext);

  const etcHet = et0Napi * plant.kc * 7;                                  // a növény heti vízigénye (mm)
  const esoHet = (rainPast + rainNext) * (7 / napok) * ESO_HASZNOSUL;     // hasznos csapadék egy hétre vetítve (mm)
  const nettoMm = Math.max(0, etcHet - esoHet);                           // ennyit kell pótolni (mm)
  const bruttoMm = nettoMm / method.hatasfok;                             // ennyit kell kijuttatni (mm)
  const literHet = bruttoMm * area;
  const alkalom = bruttoMm <= 0.5 ? 0 : Math.min(7, Math.max(1, Math.ceil(bruttoMm / soil.maxMm)));
  const literAlkalom = alkalom ? literHet / alkalom : 0;
  const flow = Math.max(0, num(input.flowLpm));
  const percAlkalom = input.method === 'szorofej' && flow > 0 && alkalom ? literAlkalom / flow : null;

  return {
    et0Napi, kc: plant.kc, etcHet, esoHet, nettoMm, bruttoMm, hatasfok: method.hatasfok, maxMm: soil.maxMm,
    literHet, literAlkalom, alkalomHet: alkalom, percAlkalom,
    gyakorisag: alkalom === 0 ? 'Most nem kell öntözni' : alkalom >= 7 ? 'Naponta' : alkalom === 1 ? 'Hetente egyszer' : `Hetente ${alkalom}×, kb. ${(Math.round(7 / alkalom * 10) / 10).toLocaleString('hu-HU')} naponta`
  };
}
