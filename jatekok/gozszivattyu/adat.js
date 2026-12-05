/* HGWS GŐZSZIVATTYÚ-TELEP – állandók, fejlesztések, karbantartás, események, szerződések (DOM nélkül). */

export const LEPES = 1 / 60;      // a szimuláció fix lépésköze, valós másodperc
export const ORA_MP = 30;         // egy játékóra ennyi valós másodperc 1× sebességen (egy nap = 12 perc)

/* Fizikai állandók. A hő- és anyagáramok játékórára vonatkoznak (kg/h, m³/h), a gép mechanikája valós másodpercben fut. */
export const K = {
  // tűztér
  LAPAT: 25,          // egy lapát szén a rostélyra, kg (kazánonként)
  ROST_MAX: 360,      // ennyi fér a rostélyra, kg
  EGES_MAX: 280,      // legnagyobb égési sebesség teljes huzatnál, kg/h
  FUTOERTEK: 29,      // a szén fűtőértéke, MJ/kg
  GYUL: 3.4,          // a friss szén átizzása, 1/h
  HAMU: 0.06,         // ennyi salak marad a szénből
  SALAK_MAX: 70,      // ennyi salaktól fullad be a rostély, kg
  TUZ_TAU: 0.13,      // a falazat hőtehetetlensége, h
  // kazán
  VIZ_MIN: 5200,      // a vízszintüveg alja, kg
  VIZ_MAX: 11200,     // a vízszintüveg teteje, kg
  C_FEM: 20000,       // a kazántest és a falazat hőkapacitása, kJ/K
  CP: 4.19,           // a víz fajhője, kJ/(kg·K)
  UA: 0.34,           // hőveszteség a környezet felé, kW/K
  ETA: 0.72,          // a kazán hatásfoka tiszta fűtőfelülettel
  SZELEP: 9.0,        // a biztonsági szelep nyitónyomása, bar (túlnyomás)
  SZELEP_ZAR: 8.55,   // itt zár vissza
  SZELEP_KAP: 2700,   // lefúvás a nyitónyomáson, kg/h
  ROBBAN: 12.5,       // e fölött a kazán felrobban, bar
  TAP_MAX: 5200,      // a tápszivattyú teljes szállítása, kg/h
  LEFUV: 2600,        // a lefúvató csap, kg/h
  SIP: 260,           // a gőzsíp fogyasztása, kg/h
  T_TAP: 15,          // a kútvíz hőmérséklete, °C
  T_KORNY: 20,
  // gőzgép
  D: 0.46,            // hengerátmérő, m
  D_NAGY: 0.56,
  L: 0.80,            // löket, m
  J: 6000,            // a lendkerék tehetetlenségi nyomatéka, kg·m²
  DIAGRAM: 0.62,      // a közepes hasznos nyomás aránya a beömlő nyomáshoz
  TOLTES: 0.40,       // töltés (a löket ekkora részén ömlik be gőz)
  GOZVESZT: 1.25,     // kondenzációs és káros tér veszteség
  ELLENNY: 0.15,      // kipufogó ellennyomás, bar
  VAKUUM: 0.70,       // a kondenzátor ennyivel növeli a hasznos nyomást, bar
  N_NEVL: 80,         // névleges fordulat, 1/perc
  N_MAX: 110,         // megengedett legnagyobb fordulat
  N_VESZ: 120,        // e fölött a gép sérül
  M_SURL: 520,        // a hajtómű súrlódása, N·m
  M_SURLV: 650,       // fordulattal növő rész a névleges fordulaton, N·m
  // szivattyú, torony
  SZIV_V: 0.10,       // szállítás fordulatonként, m³
  SZIV_V_NAGY: 0.15,
  H_KUT: 12,          // szívómagasság a kútból, m
  H_TORONY: 28,       // a torony lába, m
  H_SZINT: 8,         // a teli torony vízoszlopa, m
  H_SURL: 6,          // csősúrlódás 500 m³/h-nál, m
  ETA_MECH: 0.86,
  // gazdaság
  SZEN_AR: 0.062,     // korona/kg
  SZALL_ORA: 2,       // a szénszállítás ideje, h
  BER: 55,            // napi bér és rezsi, korona
  BIRSAG: 0.5,        // bírság a ki nem szolgált vízért, korona/m³
  CSOD: -600          // ennél nagyobb adósságnál vége
};

/* A város fogyasztásának napi görbéje (óránkénti szorzó, az átlag 1). */
const NYERS_GORBE = [0.35, 0.3, 0.28, 0.3, 0.45, 0.9, 1.6, 1.9, 1.5, 1.1, 1.0, 1.05, 1.2, 1.1, 0.95, 0.9, 1.0, 1.3, 1.8, 2.0, 1.6, 1.1, 0.7, 0.45];
const ATL = NYERS_GORBE.reduce((a, b) => a + b, 0) / 24;
export const GORBE = NYERS_GORBE.map(v => v / ATL);
/** A fogyasztási szorzó a nap adott órájában; a csúcsok a `csucs` szorzóval nyúlnak meg. */
export function gorbe(ora, csucs = 1) {
  const o = ((ora % 24) + 24) % 24, i = Math.floor(o), f = o - i;
  const v = GORBE[i] + (GORBE[(i + 1) % 24] - GORBE[i]) * f;
  return v > 1 ? 1 + (v - 1) * csucs : v;
}
export const napszak = o => o < 4.5 ? 'Éjszaka' : o < 6 ? 'Hajnal' : o < 9 ? 'Reggel' : o < 12 ? 'Délelőtt' : o < 14 ? 'Dél' : o < 17.5 ? 'Délután' : o < 21 ? 'Este' : 'Éjszaka';

/* Fejlesztések a boltban. `kor`: ettől az évtizedtől kapható (0 = 1870-es évek); `kut`: ennyi tervrajzért kell előbb kikutatni a
   tervezőirodában (ami nincs megadva, az mindig elérhető); `kell`: előbb meg kell venni (a kutatásnál: előbb ki kell kutatni). */
export const FEJL = [
  // kazán és gép
  { id: 'szigeteles', k: 'gep', kor: 0, n: 'Kazánszigetelés', ar: 500, l: 'Feleannyi hő szökik a gépházba.' },
  { id: 'henger', k: 'gep', kor: 0, n: 'Nagyobb henger és szivattyú', ar: 1600, l: '56 cm-es henger, a szivattyú fordulatonként másfélszer annyit szállít.' },
  { id: 'elomelegito', k: 'gep', kor: 1, n: 'Tápvíz-előmelegítő', ar: 900, l: 'A füstgáz 70 °C-ra melegíti a tápvizet: kevesebb szén, kisebb nyomásesés tápláláskor.' },
  { id: 'kondenzator', k: 'gep', kor: 1, n: 'Kondenzátor', ar: 1500, l: 'A fáradt gőz vákuumba távozik: ugyanahhoz a munkához jóval kevesebb gőz kell.' },
  { id: 'kazan2', k: 'gep', kor: 1, n: 'Kétszintes kazán', ar: 2400, l: 'A kazán egy emelettel lejjebb nő: második dob és tűztér, kétszer akkora rostély és víztér. Kétszer annyi gőz, de a szén is kétszer úgy fogy.' },
  { id: 'tuzcsoves', k: 'gep', kor: 1, kut: 6, n: 'Füstcsöves kazán', ar: 2200, l: 'A füstgáz sok vékony csövön át adja le a hőt: jobb hatásfok, gyorsabb felfűtés, 10 bar.' },
  { id: 'vizlagyito', k: 'gep', kor: 2, kut: 8, n: 'Vízlágyító', ar: 1100, kell: ['lefuvauto'], l: 'Mésztejes tartály a tápvíz útjában: a kazánvíz sótartalma és a kazánkő feleannyira se nő.' },
  { id: 'tulhevito', k: 'gep', kor: 2, kut: 8, n: 'Gőztúlhevítő', ar: 1400, l: 'A száraz, túlhevített gőz nem csapódik le a hengerben: 16%-kal kevesebb gőz kell.' },
  { id: 'corliss', k: 'gep', kor: 2, kut: 10, n: 'Corliss-vezérlés', ar: 3000, l: 'Forgó tolattyúk és állítható töltés: a regulátor a töltést rövidíti, nem fojt. 18%-kal kevesebb gőz minden hengeren.' },
  { id: 'gep2', k: 'gep', kor: 2, kut: 10, n: 'Kettős expanzió', ar: 2600, l: 'Középnyomású gép nagyobb hengerrel és saját szivattyúval. Az első gép fáradt gőze egy átömlőn át ebbe megy tovább: ugyanabból a gőzből több víz.' },
  { id: 'compound', k: 'gep', kor: 2, kut: 10, n: 'Gőzköpenyes hengerek', ar: 2800, kell: ['henger', 'tulhevito'], l: 'Friss gőz fűti a hengerek falát, így kevesebb gőz csapódik le bennük: 15%-kal kevesebb gőz minden hengeren.' },
  { id: 'vizcsoves', k: 'gep', kor: 3, kut: 14, n: 'Vízcsöves kazán', ar: 4800, kell: ['tuzcsoves'], l: 'Ferde vízcsőköteg a tűz fölött: nagy fűtőfelület, 12 bar, gyors gőzfejlesztés, jobb hatásfok.' },
  { id: 'kazan3', k: 'gep', kor: 3, kut: 12, n: 'Háromszintes kazán', ar: 3800, kell: ['kazan2'], l: 'A kazán a harmadik szintre is lenyúlik: harmadik dob és tűztér, háromszoros gőz és szénfogyasztás.' },
  { id: 'injektor', k: 'gep', kor: 0, kut: 3, n: 'Gőzinjektor', ar: 350, l: 'Giffard-féle injektor: a gőz maga nyomja be a tápvizet, és közben fel is melegíti. Kisebb nyomásesés tápláláskor.' },
  { id: 'mechhuzat', k: 'gep', kor: 2, kut: 8, n: 'Mesterséges huzat', ar: 1600, l: 'Gőzturbinás ventilátor fújja a levegőt a rostély alá: 35%-kal több szén éghet el óránként.' },
  { id: 'szivattyu2', k: 'gep', kor: 2, kut: 8, n: 'Kettős működésű nagyszivattyú', ar: 2000, l: 'Mindkét löketben szállít: fordulatonként 25%-kal több víz, de nehezebb is hajtani.' },
  { id: 'gorgocsapagy', k: 'gep', kor: 3, kut: 10, n: 'Görgős csapágyak', ar: 1700, l: 'Acélgörgők a siklócsapágyak helyett: 40%-kal kisebb súrlódás, fele annyi csapágykopás.' },
  { id: 'acelcso', k: 'gep', kor: 3, kut: 8, n: 'Bővebb acél nyomócső', ar: 2500, l: 'Új, sima falú nyomócső a toronyig: fele akkora a súrlódási veszteség, nagy szállításnál is könnyű a szivattyú.' },
  { id: 'fustgaz', k: 'gep', kor: 4, kut: 12, n: 'Füstgázelemző', ar: 1500, l: 'Orsat-készülék és szén-dioxid-mérő: pontosan beállítható a levegő, 4%-kal jobb hatásfok.' },
  { id: 'szenpor', k: 'gep', kor: 4, kut: 18, n: 'Szénportüzelés', ar: 5500, kell: ['mechhuzat'], l: 'Malom őrli porrá a szenet, levegővel fújva ég: gyors tűz, 3%-kal jobb hatásfok, 60%-kal kevesebb salak.' },
  { id: 'gep3', k: 'gep', kor: 4, kut: 18, n: 'Hármas expanzió', ar: 4200, kell: ['gep2', 'kondenzator'], l: 'Kisnyomású gép a legnagyobb hengerrel és saját szivattyúval. A maradék gőznyomásból csak kondenzátor vákuumára dolgozva nyer még munkát.' },
  { id: 'egyenaramu', k: 'gep', kor: 4, kut: 20, n: 'Egyenáramú gőzgép', ar: 5200, kell: ['corliss'], l: 'A gőz a henger közepén, a dugattyú által nyitott réseken távozik, így a henger vége mindig forró marad: 30%-kal kevesebb gőz.' },
  { id: 'nagynyomasu', k: 'gep', kor: 4, kut: 22, n: 'Nagynyomású kazán', ar: 6500, kell: ['vizcsoves'], l: 'Kovácsolt dob, hegesztett csövek: 15 bar és a legjobb hatásfok. Sokkal erősebb gép, de a lefújás is nagyobb tét.' },
  // tárolás
  { id: 'bunker', k: 'tar', kor: 0, n: 'Nagyobb szénbunker', ar: 400, l: '3 tonna helyett 10 tonna szén fér el.' },
  { id: 'torony2', k: 'tar', kor: 0, n: 'Nagyobb víztorony', ar: 1100, l: 'A torony 400 m³ helyett 750 m³-es.' },
  { id: 'torony3', k: 'tar', kor: 1, n: 'Második víztorony', ar: 1900, kell: ['torony2'], l: 'A tárolt víz 1200 m³-re nő.' },
  { id: 'bunker2', k: 'tar', kor: 2, kut: 6, n: 'Szénudvar', ar: 900, kell: ['bunker'], l: '25 tonna szén fér el.' },
  { id: 'torony4', k: 'tar', kor: 3, kut: 10, n: 'Víztározó a dombon', ar: 3200, kell: ['torony3'], l: 'A tárolt víz 2000 m³-re nő.' },
  { id: 'iparvagany', k: 'tar', kor: 2, kut: 8, n: 'Iparvágány', ar: 2200, kell: ['bunker'], l: 'Saját vágány a szénbunkerig: harmadannyi idő alatt jön a szén, és 10%-kal olcsóbb.' },
  { id: 'torony5', k: 'tar', kor: 4, kut: 16, n: 'Vasbeton víztorony', ar: 5200, kell: ['torony4'], l: 'A tárolt víz 3500 m³-re nő.' },
  // város
  { id: 'ontozes', k: 'varos', kor: 1, kut: 5, n: 'Öntözővíz a kertészeteknek', ar: 800, l: 'Este 9 és reggel 5 között a kertészetek olcsóbban vesznek vizet, ha a torony harmadnál fölebb van: az éjszakai fölösleg is pénz.' },
  { id: 'iroszerkezet', k: 'varos', kor: 2, kut: 5, n: 'Regisztráló írókészülék', ar: 600, l: 'Óraműves dobra rajzolja a nyomást, a toronyszintet és a fogyasztást: a Város lapon látszik az elmúlt nap.' },
  { id: 'gyar', k: 'varos', kor: 2, kut: 10, n: 'Gyári vízszerződés', ar: 1500, kell: ['telefon'], l: 'A textilgyár is tőlünk vesz vizet: egész nap 18%-kal nagyobb fogyasztás, de a gyár 40%-kal többet fizet köbméterenként.' },
  // automatika
  { id: 'futo', k: 'auto', kor: 0, n: 'Fűtősegéd', ar: 300, napi: 25, l: 'Lapátol és rostélyt ráz helyetted. Napi bére 25 K.' },
  { id: 'tapauto', k: 'auto', kor: 0, n: 'Úszós tápvíz-szabályozó', ar: 450, l: 'Úszó és ellensúlyos kar nyitja a tápszelepet. Az ellensúly adja a tartott szintet, a kar hossza az érzékenységét. A sós víz és a kazánkő megragasztja az úszót.' },
  { id: 'regulator', k: 'auto', kor: 0, n: 'Röpsúlyos regulátor', ar: 600, l: 'A rugó adja a tartott fordulatot, a csúszósúly az érzékenységét, az olajfék a csillapítást. Rosszul beállítva leng.' },
  { id: 'cseppolajozo', k: 'auto', kor: 0, kut: 3, n: 'Cseppolajozók', ar: 380, l: 'Üvegkupakos olajozók minden csapágyon. A cseppszámot állítani kell: kevés olajjal szárazon fut a gép, sokkal drága.' },
  { id: 'telefon', k: 'auto', kor: 1, n: 'Telefonvonal a városházára', ar: 350, l: 'Előre szól a csúcsokról és az eseményekről, a város oldalán látszik a következő órák várható fogyasztása.' },
  { id: 'szenauto', k: 'auto', kor: 1, kut: 4, n: 'Állandó szénszerződés', ar: 320, kell: ['telefon'], l: 'Ha a bunker és az úton lévő szén együtt harmad alá fogy, magától rendel.' },
  { id: 'lefuvauto', k: 'auto', kor: 1, kut: 5, n: 'Óraműves lefúvatás', ar: 420, l: 'Rugós óramű nyitja a lefúvatót a beállított óránként, a beállított ideig. Nem nézi a vízszintet.' },
  { id: 'toronyvez', k: 'auto', kor: 2, kut: 8, n: 'Toronyszint-vezérlés', ar: 1200, kell: ['regulator'], l: 'Úszó a toronyban és jelzőhuzal a regulátor rugójához: a fordulatot a fogyasztás és a toronyszint szerint állítja.' },
  { id: 'villany', k: 'auto', kor: 3, kut: 6, n: 'Villanyvilágítás', ar: 700, l: 'Dinamó és ívlámpák: éjjel is szinte nappali fény a gépházban.' },
  { id: 'huzatauto', k: 'auto', kor: 3, kut: 10, n: 'Membrános nyomásszabályzó', ar: 1300, l: 'A kazánnyomás egy membránt nyom, az a huzatot. A csúszósúly adja a tartott nyomást, a rugó az érzékenységét. Túl érzékenyre állítva leng.' },
  { id: 'lancrostely', k: 'auto', kor: 3, kut: 12, n: 'Láncrostély', ar: 1800, kell: ['szenauto'], l: 'A gép hajtja: garatból lassan a tűzbe húzza a szenet, a végén leveti a salakot. A lánc sebességét be kell állítani, és csak járó gépnél mozog.' }
];
/** A korszakok: évtizedek. Szabad játékban négy naponként jön a következő. */
export const KORSZAK = ['1870-es évek', '1880-as évek', '1890-es évek', '1900-as évek', '1910-es évek'];
export const KOR_NAP = 4;
/** Kazán- és géptípusok: a legjobb megvett számít. */
export const KAZAN_T = [
  { id: '', n: 'Lángcsöves kazán', eta: 0.72, tau: 0.13, szelep: 9.0, robban: 12.5 },
  { id: 'tuzcsoves', n: 'Füstcsöves kazán', eta: 0.78, tau: 0.10, szelep: 10.0, robban: 13.5 },
  { id: 'vizcsoves', n: 'Vízcsöves kazán', eta: 0.82, tau: 0.08, szelep: 12.0, robban: 16.0 },
  { id: 'nagynyomasu', n: 'Nagynyomású kazán', eta: 0.85, tau: 0.07, szelep: 15.0, robban: 19.5 }
];
export const GEP_T = [{ id: '', n: 'Tolattyús gép', veszt: 1 }, { id: 'corliss', n: 'Corliss-gép', veszt: 0.82 }, { id: 'egyenaramu', n: 'Egyenáramú gép', veszt: 0.7 }];
/** Az előfeltételek közül azok, amik még hiányoznak. */
export const hianyzik = (d, f) => [].concat(d.kell || []).filter(k => !f[k]);
/* Tervezőiroda: a futások között gyűjtött tervrajzokból. A kutatás csak a boltba hozza be a fejlesztést (a korszakában), megvenni ugyanúgy kell. */
export const KUT = FEJL.filter(d => d.kut).map(d => ({ id: d.id, ar: d.kut, kor: d.kor, kell: [].concat(d.kell || []).filter(k => FEJL.find(x => x.id === k)?.kut) })).sort((a, b) => a.kor - b.kor);
/* Állandó fejlesztések: szintenként egyre drágábbak. `fejl`: indulókészlet – minden új futás már ezzel indul. */
export const PERM = [
  { id: 'toke', n: 'Kezdőtőke', max: 5, ar: 3, l: '+150 K induló pénz (szabad játék és az első szerződés)' },
  { id: 'szenar', n: 'Vasúti kedvezmény', max: 5, ar: 4, l: '−6% szénár' },
  { id: 'tomites', n: 'Grafitos tömítőzsinór', max: 4, ar: 4, l: '−10% tömítéskopás' },
  { id: 'csapagy', n: 'Fehérfém csapágyak', max: 4, ar: 4, l: '−10% csapágykopás' },
  { id: 'rostely', n: 'Jobb rostélyrudak', max: 3, ar: 5, l: '−10% salak' },
  { id: 'varoshaza', n: 'Jó viszony a városházával', max: 4, ar: 5, l: '−10% bírság, lassabban fogy az elégedettség' },
  { id: 'szerelo', n: 'Gyakorlott szerelők', max: 3, ar: 6, l: '−15% műhelyidő' },
  { id: 'i_bunker', n: 'Indulókészlet: nagyobb szénbunker', max: 1, ar: 6, fejl: 'bunker', l: 'Minden új futás 10 tonnás bunkerrel indul.' },
  { id: 'i_tapauto', n: 'Indulókészlet: úszós tápvíz-szabályozó', max: 1, ar: 8, fejl: 'tapauto', l: 'Minden új futás beépített úszós szabályozóval indul.' },
  { id: 'i_szigeteles', n: 'Indulókészlet: kazánszigetelés', max: 1, ar: 8, fejl: 'szigeteles', l: 'Minden új futás szigetelt kazánnal indul.' },
  { id: 'i_regulator', n: 'Indulókészlet: röpsúlyos regulátor', max: 1, ar: 10, fejl: 'regulator', l: 'Minden új futás beépített regulátorral indul.' },
  { id: 'i_torony2', n: 'Indulókészlet: nagyobb víztorony', max: 1, ar: 12, fejl: 'torony2', l: 'Minden új futás 750 m³-es toronnyal indul.' },
  { id: 'i_henger', n: 'Indulókészlet: nagyobb henger', max: 1, ar: 16, fejl: 'henger', l: 'Minden új futás 56 cm-es hengerrel és nagyobb szivattyúval indul.' }
];
export const permAr = (d, lv) => d.ar * (lv + 1) + Math.floor(d.ar * lv * lv / 2);
export const FEJL_K = [['gep', 'Gépház'], ['tar', 'Tárolás'], ['auto', 'Automatika'], ['varos', 'Város']];

/* Karbantartás a műhelyben. `kell`: mikor végezhető (a munka áll, ha a feltétel nem teljesül). */
export const KARB = [
  { id: 'kalib', n: 'Szabályzók beszabályozása', ar: 60, ora: 0.5, kell: 'lassu', mit: 'kal' },
  { id: 'tomites', n: 'Tömítések cseréje', ar: 70, ora: 0.6, kell: 'all', mit: 'tom' },
  { id: 'csapagy', n: 'Csapágyak cseréje', ar: 160, ora: 1.0, kell: 'all', mit: 'csap' },
  { id: 'dugattyu', n: 'Dugattyú és henger javítása', ar: 280, ora: 1.5, kell: 'all', mit: 'dug' },
  { id: 'kazanko', n: 'Kazánkő eltávolítása', ar: 140, ora: 2.0, kell: 'hideg', mit: 'ko' }
];
export const KELL_SZOVEG = { all: 'álló gép', hideg: 'álló gép, 1 bar alatt', lassu: 'legfeljebb 40/perc' };

/* Események. `elore`: telefonnal ennyi órával előbb szólnak. */
export const ESEM = {
  tuz: { n: 'Tűzeset', elore: 0, hossz: 1.5, plusz: 260,
    kezd: 'Tűz van a városban! A tűzoltók a hálózatról oltanak, másfél óráig nagyon sok víz kell.', veg: 'A tüzet eloltották.' },
  aszaly: { n: 'Aszály', elore: 6, hossz: 30, szorzo: 1.32,
    jelez: 'A városháza jelzi: kánikula jön, mindenki locsolni fog.', kezd: 'Aszály: a fogyasztás harmadával nőtt.', veg: 'Megjött az eső, az aszály véget ért.' },
  szenkeses: { n: 'Késik a szén', elore: 4, hossz: 20, keses: 10,
    jelez: 'A vasút jelzi: a szénvonat késni fog.', kezd: 'A szénszállítás akadozik: minden rendelés 10 órával később érkezik.', veg: 'A szénszállítás helyreállt.' },
  vizsga: { n: 'Kazánvizsgálat', elore: 5, hossz: 4, birsag: 180,
    jelez: 'Hatósági kazánvizsgálat lesz. Amíg a felügyelő itt van, a biztonsági szelep nem fújhat le, és a vízszint maradjon 25 és 85% között.',
    kezd: 'Megérkezett a kazánfelügyelő.', veg: 'A kazánfelügyelő elment.' },
  beragadt: { n: 'Beragadt biztonsági szelep', elore: 0, hossz: 0,
    kezd: 'A biztonsági szelep beragadt! Nem fúj le, amíg ki nem ütögeted.' }
};

/* Szerződések (kampány). `alap`: átlagos fogyasztás m³/h; `kezd`: a kazán állapota induláskor. */
export const SZERZ = [
  { id: 'proba', kor: 0, n: 'Próbaüzem', varos: 'Kútfalva', lakos: 2400, alap: 105, ar: 0.15, napok: 1, kezdOra: 3, kezd: 'langyos', torony: 0.7, dij: 300, penz: 420, oktato: true,
    l: 'A község most kapott vízvezetéket. Fűtsd fel a kazánt hajnalban, indítsd el a gépet, és szolgáld ki a falut egy teljes napon át.',
    cel: { hiany: 90 }, esem: [] },
  { id: 'mezo', kor: 0, n: 'Mezőváros', varos: 'Tiszarév', lakos: 4100, alap: 160, ar: 0.14, napok: 2, kezdOra: 4, kezd: 'parazs', torony: 0.6, dij: 500,
    l: 'Két nap egy nagyobb településen. A reggeli és az esti csúcs már kiüríti a tornyot, ha nem készülsz rá időben.',
    cel: { hiany: 45, eleg: 70 }, esem: [] },
  { id: 'vasar', kor: 1, n: 'Vásárnapok', varos: 'Szikszód', lakos: 5200, alap: 185, ar: 0.14, napok: 3, kezdOra: 4, kezd: 'parazs', torony: 0.6, dij: 1000, csucs: 1.25,
    l: 'Országos vásár: a csúcsok magasabbak a szokottnál, és a sok lacikonyha között a tűz sem ritka.',
    cel: { hiany: 60, eleg: 65 }, esem: [{ id: 'tuz', nap: 2, ora: 19.5 }] },
  { id: 'aszaly', kor: 1, n: 'Aszályos nyár', varos: 'Homokhát', lakos: 6300, alap: 205, ar: 0.14, napok: 3, kezdOra: 4, kezd: 'parazs', torony: 0.6, dij: 1700,
    l: 'Hetek óta nem esett. A város locsol, a vasút késik a szénnel – legyen tartalék a bunkerben.',
    cel: { szall: 16500, eleg: 60 }, esem: [{ id: 'aszaly', nap: 1, ora: 12, hossz: 54 }, { id: 'szenkeses', nap: 2, ora: 6 }] },
  { id: 'vizsga', kor: 2, n: 'Kazánvizsgálat', varos: 'Bányavár', lakos: 7600, alap: 235, ar: 0.145, napok: 3, kezdOra: 4, kezd: 'parazs', torony: 0.6, dij: 2600,
    l: 'A második napon jön a kazánfelügyelő, a harmadikon pedig kiderül, mennyit ér egy öreg biztonsági szelep.',
    cel: { hiany: 45, vizsga: true }, esem: [{ id: 'vizsga', nap: 2, ora: 8 }, { id: 'beragadt', nap: 3, ora: 16.5 }] },
  { id: 'megye', kor: 2, n: 'Megyeszékhely', varos: 'Hegyalja', lakos: 10500, alap: 290, ar: 0.15, napok: 4, kezdOra: 4, kezd: 'parazs', torony: 0.6, dij: 3000, csucs: 1.1,
    l: 'Egy egész megyeszékhely egyetlen gépházra bízva. Egy kazán és a régi henger ide kevés lesz.',
    cel: { hiany: 120, eleg: 60, szall: 27000 }, esem: [{ id: 'tuz', nap: 1, ora: 20 }, { id: 'szenkeses', nap: 2, ora: 2 }, { id: 'aszaly', nap: 2, ora: 14, hossz: 34 }, { id: 'beragadt', nap: 3, ora: 7.5 }, { id: 'tuz', nap: 4, ora: 12 }] }
];
export const SZABAD = { id: 'szabad', n: 'Szabad játék', varos: 'Vízvár', lakos: 3000, alap: 125, ar: 0.17, napok: 0, kezdOra: 4, kezd: 'parazs', torony: 0.6, penz: 600, novekedes: 0.04,
  l: 'Nincs határidő: a város napról napra nő, az események véletlenek. A pontszám az összes leszállított víz.' };

/* A bemutató lépései (első szerződés). `ok(s, m)`: teljesült-e; `tart`: ennyi (szimulált) másodpercig kell fennállnia; `mut`: melyik kezelőszervet emelje ki a rajz. */
export const OKTATO = [
  { sz: 'Kattints a tűztérajtóra, és lapátolj szenet a rostélyra: legalább 120 kg legyen rajta.', mut: 'ajto', ok: s => s.nyers + s.izzo >= 120 },
  { sz: 'Gyújts be: kattints a gyújtósládára az ajtó mellett.', mut: 'gyujtos', ok: s => s.izzo > 5 },
  { sz: 'Húzd fel a huzatszabályzó kart legalább 80%-ra, hogy a tűz levegőt kapjon.', mut: 'csapp', ok: s => s.csapp >= 0.8 || s.izzo > 60 && s.T > 150 },
  { sz: 'Várd meg, amíg a manométer 6 bar fölé megy. Közben lapátolj, ha fogy a szén. Gyorsítani a 2 és 3 billentyűvel vagy fent a gombokkal lehet.', mut: 'mano', ok: (s, m) => m.p >= 6 },
  { sz: 'Nyisd ki lassan a főgőzszelepet (húzd a kereket), és indítsd el a gépet.', mut: 'goz', ok: (s, m) => m.n > 30 },
  { sz: 'Tartsd a fordulatot 50 és 100 között. Ha a nyomás esik, adj több huzatot és szenet.', mut: 'ford', ok: (s, m) => m.n >= 50 && m.n <= 100, tart: 8 },
  { sz: 'A gőzzel víz is fogy a kazánból. Nyisd ki a tápszelepet, és tartsd a vízszintet az üveg közepe táján. A hideg víz visszaveszi a nyomást.', mut: 'tap', ok: s => s.tap > 0.15 },
  { sz: 'Ha a salak megül a rostélyon, a tűz gyengül. Rázd meg a rostélyt a karral.', mut: 'raz', ok: s => s.stat.razas > 0 },
  { sz: 'Kattints az olajozóra: kenés nélkül a csapágyak gyorsan kopnak. Olajozni legfeljebb 40-es fordulatnál lehet.', mut: 'olaj', ok: s => s.stat.olaj > 0 },
  { sz: 'Töltsd a tornyot 60% fölé a reggeli csúcs előtt. A csúcs hat és nyolc óra között a legerősebb.', mut: 'torony', ok: (s, m) => m.toronyAr >= 0.6 },
  { sz: 'Innen a tiéd a telep: szolgáld ki a falut a nap végéig. Éjszakára fojtsd le a tüzet, a műhelyben pedig rendelj szenet, ha fogy.', mut: null, ok: () => true, tart: 25 }
];
