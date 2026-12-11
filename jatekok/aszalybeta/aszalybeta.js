/* HGWS Arcade – Aszálytúlélő: A Nagy Szárazság (zárt béta, a régi Aszálytúlélő motorján; ranglista nélkül)
   új ellenségek (jatekok/aszalybeta/rajz.js), 6 karakter saját fegyverrel, 20 perces menet, Szilárd haragja és az Aszály Istene
   (klasszikus szkript, az arcade.html tölti be; a közös keret a jatekok/arcade/mag.js) */
'use strict';
const ASZ_CL = { on: 0, lg: 0, ex: 0, req: 0, sent: null };   // a felhőmentés állapota közös (az alapjáték és a DLC béta ugyanazt a haladást menti)
const mkAszaly = DLC => {
  const TAU = Math.PI * 2, MAXLV = 5, CS = 48, K = {}, V = { sc: 1, hw: 0, hh: 0, ring: 0 }, GR = new Map(), MAXW = 6, MAXP = 6;
  let ART = null, artMiss = 1, artDirty = 0;
  let S = null, joy = null, SPR = null, sprSc = 0, TILE = null, VIG = null, PORT = null, portD = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtT = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ellenségek: élet, sebesség, sebzés, sugár, csepp (XP), pont */
  /* ellenségek (a Nagy Szárazság öt családja): élet, sebesség, sebzés, sugár, csepp (XP), pont, család, viselkedés, súly */
  const ET = {
    ghoul: { hp: 5, sp: 60, dmg: 5, r: 13, xp: 1, pt: 10, f: 'kert', ai: 'chase', w: 3, n: 'Aszott földműves' },
    szalmabab: { hp: 12, sp: 80, dmg: 7, r: 15, xp: 2, pt: 22, f: 'kert', ai: 'charge', w: 2, n: 'Szalmabáb-őr' },
    tovis: { hp: 12, sp: 0, dmg: 7, r: 15, xp: 2, pt: 22, f: 'kert', ai: 'trap', w: 1, n: 'Tövisinda' },
    hollok: { hp: 5, sp: 132, dmg: 5, r: 13, xp: 1, pt: 10, f: 'kert', ai: 'wobble', w: 3, pack: 6, flap: 1, n: 'Hamuhollók' },
    farkas: { hp: 12, sp: 104, dmg: 7, r: 15, xp: 2, pt: 22, f: 'kert', ai: 'flank', w: 2, pack: 3, n: 'Szikkadt farkas' },
    vadkan: { hp: 52, sp: 80, dmg: 14, r: 20, xp: 5, pt: 70, f: 'kert', ai: 'charge', w: 1, n: 'Tövishátú vadkan' },
    porliderc: { hp: 12, sp: 60, dmg: 7, r: 15, xp: 2, pt: 22, f: 'kert', ai: 'wobble', w: 2, ghost: 1, n: 'Porlidérc' },
    banya: { hp: 26, sp: 42, dmg: 10, r: 16, xp: 3, pt: 42, f: 'kert', ai: 'summon', w: 1, sum: 'tovis', n: 'Gyökérbanya' },
    futo: { hp: 12, sp: 132, dmg: 7, r: 15, xp: 2, pt: 22, f: 'sivatag', ai: 'ranged', w: 2, n: 'Pusztai gyíkfutó' },
    sogolem: { hp: 110, sp: 42, dmg: 19, r: 23, xp: 8, pt: 106, f: 'sivatag', ai: 'chase', w: 1, n: 'Sókristály-gólem' },
    delibab: { hp: 12, sp: 104, dmg: 7, r: 15, xp: 2, pt: 22, f: 'sivatag', ai: 'wobble', w: 2, ghost: 1, n: 'Délibáb-lovas' },
    keselyuember: { hp: 12, sp: 104, dmg: 7, r: 15, xp: 2, pt: 22, f: 'sivatag', ai: 'charge', w: 2, n: 'Keselyű-dögész' },
    obeliszk: { hp: 52, sp: 0, dmg: 14, r: 20, xp: 5, pt: 70, f: 'sivatag', ai: 'ranged', w: 1, n: 'Napszem-obeliszk' },
    szkarabeusz: { hp: 26, sp: 80, dmg: 10, r: 16, xp: 3, pt: 42, f: 'sivatag', ai: 'charge', w: 2, spin: 1, n: 'Bronzszkarabeusz' },
    skorpio: { hp: 52, sp: 60, dmg: 14, r: 20, xp: 5, pt: 70, f: 'sivatag', ai: 'ranged', w: 1, n: 'Kőfarkú skorpió' },
    ijasz: { hp: 12, sp: 80, dmg: 7, r: 15, xp: 2, pt: 22, f: 'sivatag', ai: 'ranged', w: 2, n: 'Nomád íjász' },
    zsoldos: { hp: 26, sp: 60, dmg: 10, r: 16, xp: 3, pt: 42, f: 'varos', ai: 'chase', w: 3, n: 'Szomjas zsoldos' },
    adoszedo: { hp: 26, sp: 60, dmg: 10, r: 16, xp: 3, pt: 42, f: 'varos', ai: 'chase', w: 1, n: 'Vízadó-szedő' },
    mag: { hp: 26, sp: 60, dmg: 10, r: 16, xp: 3, pt: 42, f: 'varos', ai: 'chase', w: 2, n: 'Máglyapap' },
    kopo: { hp: 12, sp: 132, dmg: 7, r: 15, xp: 2, pt: 22, f: 'varos', ai: 'flank', w: 2, pack: 2, n: 'Parázskopó' },
    kutmimik: { hp: 52, sp: 0, dmg: 14, r: 20, xp: 5, pt: 70, f: 'varos', ai: 'trap', w: 1, n: 'Kútmimik' },
    szamszerij: { hp: 12, sp: 42, dmg: 7, r: 15, xp: 2, pt: 22, f: 'varos', ai: 'ranged', w: 2, n: 'Várfali számszeríjász' },
    hirnok: { hp: 26, sp: 80, dmg: 10, r: 16, xp: 3, pt: 42, f: 'varos', ai: 'summon', w: 1, n: 'Tilalmi hírnök' },
    pajzsfal: { hp: 110, sp: 42, dmg: 19, r: 23, xp: 8, pt: 106, f: 'varos', ai: 'chase', w: 1, n: 'Pajzsfal-őr' },
    csontnaga: { hp: 52, sp: 80, dmg: 14, r: 20, xp: 5, pt: 70, f: 'meder', ai: 'chase', w: 2, n: 'Csontnaga' },
    iszap: { hp: 26, sp: 60, dmg: 10, r: 16, xp: 3, pt: 42, f: 'meder', ai: 'split', w: 2, n: 'Iszapkísértet' },
    raklovag: { hp: 52, sp: 60, dmg: 14, r: 20, xp: 5, pt: 70, f: 'meder', ai: 'chase', w: 1, n: 'Rákpáncélos lovag' },
    zsilip: { hp: 110, sp: 42, dmg: 19, r: 23, xp: 8, pt: 106, f: 'meder', ai: 'chase', w: 1, n: 'Zsilipőr' },
    reves: { hp: 12, sp: 60, dmg: 7, r: 15, xp: 2, pt: 22, f: 'meder', ai: 'wobble', w: 2, ghost: 1, n: 'Fulladt révész' },
    nimfa: { hp: 26, sp: 60, dmg: 10, r: 16, xp: 3, pt: 42, f: 'meder', ai: 'chase', w: 1, n: 'Szikkadt nimfa' },
    pioca: { hp: 12, sp: 60, dmg: 7, r: 15, xp: 2, pt: 22, f: 'meder', ai: 'chase', w: 2, n: 'Óriáspióca' },
    kultista: { hp: 26, sp: 60, dmg: 10, r: 16, xp: 3, pt: 42, f: 'halo', ai: 'heal', w: 1, n: 'Árnyprotokoll-kultista' },
    lancoslovag: { hp: 52, sp: 60, dmg: 14, r: 20, xp: 5, pt: 70, f: 'halo', ai: 'chase', w: 1, n: 'Láncra vert lovag' },
    runaszem: { hp: 12, sp: 80, dmg: 7, r: 15, xp: 2, pt: 22, f: 'halo', ai: 'ranged', w: 2, n: 'Megfigyelő rúnaszem' },
    hibagolem: { hp: 52, sp: 60, dmg: 14, r: 20, xp: 5, pt: 70, f: 'halo', ai: 'tele', w: 1, n: 'Hibakód-gólem' },
    letraor: { hp: 12, sp: 60, dmg: 7, r: 15, xp: 2, pt: 22, f: 'halo', ai: 'chase', w: 2, n: 'Bukott létraőr' },
    kodliderc: { hp: 12, sp: 80, dmg: 7, r: 15, xp: 2, pt: 22, f: 'halo', ai: 'wobble', w: 2, n: 'Kódlidérc' },
    tonpecset: { hp: 5, sp: 0, dmg: 5, r: 13, xp: 1, pt: 10, f: 'halo', ai: 'trap', w: 1, n: 'TON-pecsét' },
    arnyfarkas: { hp: 26, sp: 132, dmg: 10, r: 16, xp: 3, pt: 42, f: 'halo', ai: 'flank', w: 2, pack: 3, n: 'Árnyfarkas' },
    hamulider: { hp: 46, sp: 100, dmg: 20, r: 15, xp: 6, pt: 60, f: 'harag', ai: 'wobble', w: 3, ghost: 1, n: 'Hamulidérc' },
    kolosszus: { hp: 170, sp: 48, dmg: 30, r: 23, xp: 14, pt: 160, f: 'harag', ai: 'split', w: 1.4, into: 'napfattyu', n: 'Repedt Földkolosszus' },
    napfattyu: { hp: 26, sp: 84, dmg: 16, r: 12, xp: 4, pt: 40, f: 'harag', ai: 'chase', w: 3, burst: 1, n: 'Napfattyú' },
    porkeselyu: { hp: 20, sp: 120, dmg: 16, r: 13, xp: 3, pt: 30, f: 'harag', ai: 'charge', w: 2.4, pack: 5, flap: 1, n: 'Porkeselyű' },
    watchdog: { hp: 5000, sp: 76, dmg: 22, r: 34, xp: 0, pt: 1500, boss: 1, art: 'wdk', sz: 120, n: 'Watchdog Lovag' },
    kiraly: { hp: 10500, sp: 66, dmg: 30, r: 38, xp: 0, pt: 2500, boss: 1, art: 'kk', sz: 130, n: 'Kaktuszkirály' },
    ladder: { hp: 16000, sp: 64, dmg: 30, r: 34, xp: 0, pt: 3500, boss: 1, art: 'ldm', sz: 120, n: 'Ladder Mester' },
    fereg: { hp: 14500, sp: 150, dmg: 30, r: 40, xp: 0, pt: 4500, boss: 1, art: 'hf', sz: 150, n: 'Homokféreg' },
    boszi: { hp: 20000, sp: 68, dmg: 28, r: 34, xp: 0, pt: 6000, boss: 1, art: 'stw', sz: 120, n: 'Structured Text Boszorkány' },
    szilard: { hp: 32000, sp: 54, dmg: 32, r: 36, xp: 0, pt: 10000, boss: 1, final: 1, art: 'szl', sz: 130, n: 'Szikkadt Szilárd' },
    szilard2: { hp: 40000, sp: 88, dmg: 36, r: 40, xp: 0, pt: 15000, boss: 1, final: 1, art: 'szl2', sz: 215, n: 'Szikkadt Szilárd, a Porvihar' },
    isten: { hp: 10000000, sp: 30, dmg: 40, r: 95, xp: 0, pt: 0, boss: 1, god: 1, art: 'god', sz: 280, n: 'Szikkadt Szilárd, az Aszály Istene' },
    isten2: { hp: 15000000, sp: 42, dmg: 50, r: 100, xp: 0, pt: 0, boss: 1, god: 1, art: 'god2', sz: 330, n: 'Szikkadt Szilárd, A Napisten' }
  };
  if (DLC) Object.assign(ET, {
    lidercfeny: { hp: 12, sp: 104, dmg: 7, r: 13, xp: 2, pt: 22, f: 'lap', ai: 'wobble', w: 1, ghost: 1, burst: 1, n: 'Lidércfény' },
    vizihulla: { hp: 26, sp: 52, dmg: 10, r: 16, xp: 3, pt: 42, f: 'lap', ai: 'chase', w: 3, n: 'Lápi vízihulla' },
    bekasaman: { hp: 26, sp: 60, dmg: 10, r: 16, xp: 3, pt: 42, f: 'lap', ai: 'ranged', w: 1, n: 'Békasámán' },
    mocsartroll: { hp: 110, sp: 40, dmg: 19, r: 23, xp: 8, pt: 106, f: 'lap', ai: 'chase', w: 1, n: 'Mocsártroll' },
    sobanyasz: { hp: 26, sp: 60, dmg: 10, r: 16, xp: 3, pt: 42, f: 'so', ai: 'chase', w: 3, n: 'Sóbányász lidérc' },
    kristalypok: { hp: 12, sp: 124, dmg: 7, r: 14, xp: 2, pt: 22, f: 'so', ai: 'flank', w: 2, pack: 3, n: 'Kristálypók' },
    sodenever: { hp: 5, sp: 132, dmg: 5, r: 13, xp: 1, pt: 10, f: 'so', ai: 'wobble', w: 2, pack: 5, flap: 1, n: 'Sódenevér' },
    sobalvany: { hp: 52, sp: 70, dmg: 14, r: 20, xp: 5, pt: 70, f: 'so', ai: 'charge', w: 1, n: 'Sóvá dermedt őr' },
    kodkiralyno: { hp: 15000, sp: 66, dmg: 30, r: 34, xp: 0, pt: 4000, boss: 1, sz: 142, n: 'Ködkirálynő' },
    mordak: { hp: 17000, sp: 62, dmg: 32, r: 40, xp: 0, pt: 5000, boss: 1, sz: 178, n: 'Mordak, a Sósárkány' },
    leviatan: { hp: 16000, sp: 60, dmg: 30, r: 38, xp: 0, pt: 4500, boss: 1, sz: 172, n: 'Csontleviatán' },
    inkvizitor: { hp: 15000, sp: 68, dmg: 30, r: 34, xp: 0, pt: 4000, boss: 1, sz: 142, n: 'Vas Inkvizítor' } });
  const FAMS = ['kert', 'sivatag', 'varos', 'meder', 'halo'], FAM_T = [0, 6, 12, 18, 24];
  const FCOL = { harag: '200,110,60', kert: '150,160,80', sivatag: '207,174,116', varos: '160,120,100', meder: '110,150,140', halo: '150,90,170', lap: '110,190,160', so: '215,228,240' };
  // GM: egy „játékperc” valós másodpercben – a menet 20 perc (a régi 30 perces ütem másfélszeres gyorsítása)
  const GM = 40;
  const BOSSQ = [[5, 'watchdog'], [10, 'kiraly'], [15, 'ladder'], [20, 'fereg'], [25, 'boszi'], [30, 'szilard']];

  /* fejlesztések: w = fegyver (szintenkénti leírás), a többi passzív; evo = fejlődött fegyver; mx = szintkorlát */
  const UP = {
    pisztoly: { n: 'Vízpisztoly', w: 1, d: ['A legközelebbi ellenségre lő', '+1 lövedék', 'Átüt még egy ellenségen', '+1 lövedék', 'Gyorsabb tüzelés, +1 átütés'] },
    szoro: { n: 'Szórófej', w: 1, d: ['Körülötted keringő vízcseppek', '+1 csepp, több sebzés', '+1 csepp, több sebzés', '+1 csepp, több sebzés', '+1 csepp, több sebzés'] },
    orbpajzs: { n: 'Keringő pajzs', w: 1, d: ['Körülötted keringő pajzslemez: blokkolja a lövedékeket', '+1 lemez', 'Nagyobb, erősebb lemezek', '+1 lemez', '+1 lemez, a lövedékeket visszaveri'] },
    kasza: { n: 'Aszálykasza', w: 1, d: ['Széles kaszacsapás előtted', 'Nagyobb ív, több sebzés', 'Gyakrabban támad', 'Szinte körbe arat', 'Kettős csapás'] },
    kalapacs: { n: 'Szivattyúkalapács', w: 1, d: ['Lecsapó kalapács: lökéshullám és kábítás', 'Nagyobb hullám', 'Több sebzés, tovább kábít', 'Gyakrabban támad', 'Két becsapódás'] },
    kard: { n: 'Vízpenge', w: 1, d: ['Hármas kardkombó a legközelebbire', 'Nagyobb pengeív', 'Gyorsabb kombó', 'Négyes kombó', 'Több sebzés, a végén szúrás'] },
    lanc: { n: 'Láncos csőgolyó', w: 1, d: ['Nehéz golyó pörög láncon körülötted', 'Nagyobb golyó, több sebzés', 'Gyorsabban pörög', 'Hosszabb lánc', 'Hatalmas lökés'] },
    ostor: { n: 'Slagostor', w: 1, d: ['Célzott slagcsapás, a végén csattanó robbanás', 'Hosszabb és erősebb', 'Hátrafelé is csap', 'Hosszabb és gyorsabb', 'Négyirányú csapássorozat'] },
    bomba: { n: 'Vízibomba', w: 1, d: ['Felrobbanó vízibombát dob', 'Nagyobb területen robban', '+1 bomba', 'Nagyobb területen robban', '+1 bomba'] },
    felho: { n: 'Esőfelhő', w: 1, d: ['Áztat és lelassít egy területet', 'A felhő tovább megmarad', 'Nagyobb terület, több sebzés', '+1 felhő', 'A felhő sokkal tovább megmarad'] },
    pocsolya: { n: 'Pocsolya', w: 1, d: ['Sebző tócsa a lábad körül', 'Nagyobb terület, több sebzés', 'Nagyobb terület, több sebzés', 'Nagyobb terület, több sebzés', 'Nagyobb terület, több sebzés'] },
    sugar: { n: 'Nagynyomású sugár', w: 1, d: ['Folyamatos sugár a legközelebbi ellenségre', 'A sugár többet sebez', '+1 sugár', 'Több sebzés, messzebb ér', 'Átüt mindenen'] },
    rainbird: { n: 'Rain Bird szektorszóró', w: 1, d: ['Söprő vízív és körkörös cseppzápor', 'Szélesebb söprés, több sebzés', 'A sugár lassít', 'Gyakoribb cseppzápor, messzebb ér', 'Szinte teljes kör, átütő cseppek'] },
    kanna: { n: 'Visszatérő locsolókanna', w: 1, d: ['Kidobod, visszajön, oda-vissza sebez', 'Több sebzés, messzebb repül', '+1 kanna', 'Erősebb és gyorsabb', '+1 kanna'] },
    gejzir: { n: 'Gejzír', w: 1, d: ['Vízoszlop tör fel az ellenség alatt', '+1 gejzír', 'Nagyobb terület, több sebzés', '+1 gejzír', 'Sűrűbb kitörések'] },
    jeg: { n: 'Jégkocka-szóró', w: 1, d: ['Legyezőben szórt, fagyasztó jégkockák', '+1 jégkocka', 'Hosszabb fagyasztás', '+1 jégkocka', 'Több sebzés, hosszabb fagyasztás'] },
    heli: { n: 'HGWS Ka-26 mini helikopter', w: 1, d: ['Permetez alattad és vízbombát dob', 'Szélesebb permetsáv, nagyobb bombák', 'Gyakoribb bombázás', '+1 helikopter', 'Ikergéppuska a bombák mellé'] },
    cso: { n: 'Csepegtető cső', w: 1, d: ['Sebző vízcsík a nyomodban', 'Többet sebez', 'Hosszabb nyom', 'Többet sebez', 'Szélesebb, hosszabb nyom'] },
    por: { n: 'Porszóró kanna', w: 1, hid: 1, d: ['Homokot szór a legközelebbi ellenségre', '+1 lövedék', 'Átüt még egy ellenségen', '+1 lövedék', 'Gyorsabb szórás, +1 átütés'] },
    csizma: { n: 'Gumicsizma', d: 'Gyorsabban futsz: +12% mozgási sebesség' },
    vitamin: { n: 'Tápoldat', d: '+25 maximális élet, és azonnal gyógyít is' },
    magnes: { n: 'Cseppmágnes', d: 'Messzebbről szeded fel az XP-cseppeket: +45% gyűjtési távolság' },
    nyomas: { n: 'Nyomásfokozó', d: 'Minden fegyvered 15%-kal többet sebez' },
    idozito: { n: 'Öntözőóra', d: 'Minden fegyvered 8%-kal gyakrabban támad' },
    fuvoka: { n: 'Széles fúvóka', d: 'A robbanások, csapások és tócsák 13%-kal nagyobbak' },
    kesztyu: { n: 'Kerti kesztyű', d: 'Minden találat 1,5-tel kevesebbet sebez rajtad' },
    gyujto: { n: 'Esővíz-gyűjtő', d: 'Folyamatosan gyógyulsz: +0,45 élet másodpercenként' },
    tartaly: { n: 'Tartalék tartály', d: 'A lövedékes fegyvereid eggyel több lövedéket lőnek', mx: 2 },
    lohere: { n: 'Négylevelű lóhere', d: 'Gyakrabban esik nagyobb XP-csepp; 5. szinten szintlépéskor 4 kártyából választhatsz' },
    hosszabbito: { n: 'Hosszabbító', d: 'A felhők, tócsák és más tartós hatások 20%-kal tovább maradnak' },
    pajzs: { n: 'Vízpajzs', d: '+12 pajzs: elnyeli a sebzést, 5 mp nyugalom után visszatöltődik' },
    vert: { n: 'Bádogvért', d: 'Minden találat 2-vel kevesebbet sebez rajtad (+2 páncél), de 3%-kal lassabban futsz', mx: 3 },
    sisak: { n: 'Rohamsisak', d: 'Mindenből 5%-kal kevesebb sebzést kapsz' },
    kopeny: { n: 'Esőköpeny', d: 'A lövedékek, hullámok és robbanások 8%-kal kevesebbet sebeznek rajtad' },
    tuskevert: { n: 'Tüskés vért', d: 'Minden találat 1-gyel kevesebbet sebez rajtad, és aki hozzád ér, 8 sebzést kap' },
    gyogy: { n: 'Friss víz', sp: 1, d: 'Azonnal visszatölt 40 életet' },
    pont: { n: 'Aranycsepp', sp: 1, d: 'Azonnal +500 pont a végeredményhez' },
    vizagyu: { n: 'VÍZÁGYÚ', w: 1, evo: 1, from: 'pisztoly', d: 'Hatalmas, mindenen átütő lövedék, hátralökéssel' },
    korforgo: { n: 'KÖRFORGÓ ESŐZTETŐ', w: 1, evo: 1, from: 'szoro', d: 'Két ellentétes irányban forgó cseppgyűrű' },
    tuzolto: { n: 'TŰZOLTÓCSŐ', w: 1, evo: 1, from: 'ostor', d: '360°-os vízcsapás és tíz átütő vízsugár körbe' },
    bombazapor: { n: 'BOMBAZÁPOR', w: 1, evo: 1, from: 'bomba', d: 'Bombaeső, a robbanások láncban folytatódnak' },
    zivatar: { n: 'ZIVATAR', w: 1, evo: 1, from: 'felho', d: 'Villám csap le a felhőkből a közeli ellenségekre' },
    gyogyforras: { n: 'GYÓGYFORRÁS', w: 1, evo: 1, from: 'pocsolya', d: 'Sebez, és gyógyít, amíg benne állsz' },
    hidromonitor: { n: 'HIDROMONITOR', w: 1, evo: 1, from: 'sugar', d: '3 mindenen átütő, hatalmas nyomású sugár' },
    ontozohid: { n: 'KÖRFORGÓ ÖNTÖZŐHÍD', w: 1, evo: 1, from: 'rainbird', d: 'Hosszú, gyors körforgó kar; a végei cseppzáport szórnak' },
    kannavihar: { n: 'KANNAVIHAR', w: 1, evo: 1, from: 'kanna', d: 'Hat kanna repül szét minden irányba' },
    gejzirmezo: { n: 'GEJZÍRMEZŐ', w: 1, evo: 1, from: 'gejzir', d: 'Sorozatos, tartós kitörések az egész képernyőn' },
    jegeso: { n: 'JÉGESŐ', w: 1, evo: 1, from: 'jeg', d: 'Fagyasztó jégeső zúdul az ellenségekre' },
    legiflotta: { n: 'HGWS LÉGIFLOTTA', w: 1, evo: 1, from: 'heli', d: 'Négy helikopter: erős permet, bombázás és géppuska' },
    csatorna: { n: 'ÖNTÖZŐCSATORNA', w: 1, evo: 1, from: 'cso', d: 'Széles, hosszan sebző és lassító vízcsatorna' },
    /* saját fegyverek: csak a saját karakterük kapja meg */
    aranyfej: { n: 'Arany locsolófej', w: 1, mx: 8, sig: 'gh', d: ['Forgó, átütő aranysugarak', '+1 sugár', 'Messzebb ér, gyorsabban forog', '+1 sugár, több sebzés', 'Kritikus találatok', '+1 sugár', 'Gyorsabb forgás, több sebzés', 'Átütőbb, nagyobb kritikus esély'] },
    rele: { n: 'Relékocka', w: 1, mx: 8, sig: 'rl', d: ['Keringő kocka, ami rálő a legközelebbire', '+1 kocka', 'Gyakrabban lő', '+1 kocka, átütés', '+1 kocka, több sebzés', 'A lövések többet sebeznek', 'Gyakrabban lő', 'Átütő lövések, több sebzés'] },
    veszgomb: { n: 'Vészleállító', w: 1, mx: 8, sig: 'gt', d: ['Megállító mező: sebez és megfagyaszt', 'Nagyobb mező', 'Több sebzés, tovább fagyaszt', 'Gyakrabban támad', 'Egyszerre két mező', 'Nagyobb mező', 'Gyakrabban támad, több sebzés', 'Három mező egyszerre'] },
    pid: { n: 'PID-örvény', w: 1, mx: 8, sig: 'kt', d: ['Vízörvény-legyező; ismételt találatnál erősödik', 'Gyorsabban erősödik', '+1 legyező', 'Szélesebb, messzebb ér', '+1 legyező, több sebzés', 'Gyorsabb örvény', 'Szélesebb legyező', '+1 legyező, több sebzés'] },
    ak63: { n: 'Magas nyomású AK63', w: 1, mx: 8, sig: 'zr', d: ['Gyors sorozat a legközelebbire', '+2 lövés a sorozatban', 'Átüt egy ellenségen', 'Gyakoribb sorozat', '+3 lövés, hátralökés', '+2 lövés', 'Gyorsabb sorozat', 'Átütőbb, több sebzés'] },
    pkm: { n: 'Magas nyomású PKM', w: 1, mx: 8, sig: 'bt', d: ['Folyamatos géppuskatűz', 'A lövedékek többet sebeznek', 'Pontosabb, gyorsabb', 'Két csőből tüzel', 'Lassító, átütő lövedékek', 'A lövedékek többet sebeznek', 'Gyorsabb tűz', 'Három csőből tüzel'] },
    // a legyőzött bossok saját fegyverei (csak az adott boss-karakterrel)
    orjarat: { n: 'Őrkutya-impulzus', w: 1, mx: 8, sig: 'wd', d: ['Lökéshullám körülötted: sebez, hátralök, megbénít', 'Az impulzus többet sebez', 'Nagyobb hatókör', 'Dupla impulzus', 'Hosszabb bénítás', 'Gyakoribb impulzus', 'Még nagyobb hatókör', 'Hármas impulzus'] },
    tuskeszor: { n: 'Tüskezápor', w: 1, mx: 8, sig: 'kk', d: ['Tüskék minden irányba', 'A tüskék többet sebeznek', '12 tüske', 'Átütő tüskék', 'A tüskék még többet sebeznek', '16 tüske', 'Gyorsabb zápor', 'Dupla zápor'] },
    letra: { n: 'Létravillám', w: 1, mx: 8, sig: 'lm', d: ['Villám, ami 3 ellenségen ugrik végig', 'A villám többet sebez', '5 ugrás', 'Két villám egyszerre', 'A villám még többet sebez', 'Gyorsabb töltés', '8 ugrás', 'Három villám, bénító ütés'] },
    homokhullam: { n: 'Homokhullám', w: 1, mx: 8, sig: 'hf', d: ['Átütő homokhullám a legközelebbi felé', 'A hullám többet sebez', 'Két hullám legyezőben', 'Szélesebb hullám', 'Még több ellenségen tör át', 'Gyakoribb hullám', 'Három hullám', 'Hátrafelé is indul hullám'] },
    kodatok: { n: 'Kódátok', w: 1, mx: 8, sig: 'st', d: ['Megátkoz 2 ellenséget, majd felrobbannak', 'Az átok többet sebez', '3 átok', 'Nagyobb területen robban', '4 átok', 'Gyorsabb átkozás', 'Több sebzés, nagyobb robbanás', '6 átok'] },
    egisz: { n: 'VÍZÉGISZ', w: 1, evo: 1, from: 'orbpajzs', d: 'Hat nagy lemez, mindent visszaver, és időnként szétlöki az ellenséget' },
    aratas: { n: 'NAGY ARATÁS', w: 1, evo: 1, from: 'kasza', d: 'Két teljes körű aranykasza-csapás, ami mindent letarol' },
    foldindulas: { n: 'FÖLDINDULÁS', w: 1, evo: 1, from: 'kalapacs', d: 'Hármas becsapódás egyre nagyobb rengéshullámokkal' },
    hullampenge: { n: 'HULLÁMPENGE', w: 1, evo: 1, from: 'kard', d: 'Minden vágás repülő vízsarlót is kilő' },
    orveny_lanc: { n: 'ÖRVÉNYLÁNC', w: 1, evo: 1, from: 'lanc', d: 'Két óriási golyó és behúzó örvény' },
    aranyfejevo: { n: 'AZ ARANY LOCSOLÓFEJ', w: 1, evo: 1, from: 'aranyfej', d: 'Kilenc aranysugár, 10 mp-enként gyógyító aranyhullám' },
    releevo: { n: 'ZÁRT SZABÁLYKÖR', w: 1, evo: 1, from: 'rele', d: 'Öt kocka, köztük sebző áramvonalak' },
    veszevo: { n: 'VÉSZLEÁLLÍTÓ HÁLÓZAT', w: 1, evo: 1, from: 'veszgomb', d: 'Három óriási mező, 30 mp-enként minden megáll' },
    pidevo: { n: 'TÖKÉLETES SZABÁLYOZÁS', w: 1, evo: 1, from: 'pid', d: 'Állandó örvény körülötted, a legerősebbet külön sebzi' },
    ak63evo: { n: 'ARANYSEPRŰ', w: 1, evo: 1, from: 'ak63', d: 'Hosszú sorozatok, utánuk söprő aranyseprű-csapás' },
    pkmevo: { n: 'GOLYÓZÁPOR', w: 1, evo: 1, from: 'pkm', d: 'Előre-hátra tüzel, minden lövedék mindenen átüt' }
  };
  /* evolúciók: fegyver (5. szint) + passzív (≥1) + boss kincse */
  const EVOR = [['pisztoly', 'nyomas', 'vizagyu'], ['por', 'nyomas', 'vizagyu'], ['szoro', 'fuvoka', 'korforgo'], ['ostor', 'csizma', 'tuzolto'], ['bomba', 'idozito', 'bombazapor'],
    ['felho', 'magnes', 'zivatar'], ['pocsolya', 'vitamin', 'gyogyforras'], ['sugar', 'kesztyu', 'hidromonitor'], ['rainbird', 'gyujto', 'ontozohid'], ['kanna', 'tartaly', 'kannavihar'],
    ['gejzir', 'hosszabbito', 'gejzirmezo'], ['jeg', 'lohere', 'jegeso'], ['heli', 'tartaly', 'legiflotta'], ['cso', 'hosszabbito', 'csatorna'],
    ['orbpajzs', 'vert', 'egisz'], ['kasza', 'kesztyu', 'aratas'], ['kalapacs', 'vitamin', 'foldindulas'], ['kard', 'nyomas', 'hullampenge'], ['lanc', 'csizma', 'orveny_lanc'],
    ['aranyfej', 'lohere', 'aranyfejevo'], ['rele', 'idozito', 'releevo'], ['veszgomb', 'kesztyu', 'veszevo'], ['pid', 'fuvoka', 'pidevo'], ['ak63', 'nyomas', 'ak63evo'], ['pkm', 'tartaly', 'pkmevo']];
  /* karakterek */
  const CH = [
    { id: 'gh', n: 'Gergő, a HGWS-től', w: 'aranyfej', b: '+10% XP' },
    { id: 'rl', n: 'Relé', w: 'rele', b: '10%-kal nagyobb robbanások és csapások' },
    { id: 'gt', n: 'Gergő, a Tanácsból', w: 'veszgomb', b: '+1 páncél, +20 max. élet' },
    { id: 'kt', n: 'Kitty', w: 'pid', b: '+8% mozgási sebesség' },
    { id: 'zr', n: 'Zero', w: 'ak63', b: 'A fegyverek 10%-kal gyakrabban támadnak' },
    { id: 'bt', n: 'Botond', w: 'pkm', b: '+30 max. élet, −6% sebesség' },
    ...(DLC ? [{ id: 'kp', n: 'Kútpap', w: 'szentviz', b: '+0,4 élet/mp, +20 max. élet, −5% sebzés', st: { hp: 20, dmg: -.05 } }, { id: 'vv', n: 'Vízvarázslónő', w: 'jeglandzsa', b: '15%-kal nagyobb csapások, 5%-kal gyakoribb támadás, −15 max. élet', st: { area: .15, cd: -.05, hp: -15 } }] : []),
    // a bossok: elég sokszor legyőzve válnak játszhatóvá (a szükséges szám rejtett, Szilárd nem játszható)
    { id: 'wd', n: 'Watchdog Lovag', w: 'orjarat', b: '+2 páncél, +40 max. élet, −10% sebesség', boss: 'watchdog', need: 6, secret: 1, st: { arm: 2, hp: 40, spd: -.1 } },
    { id: 'kk', n: 'Kaktuszkirály', w: 'tuskeszor', b: '+60 max. élet, −15% sebesség, tüskés bőr', boss: 'kiraly', need: 5, secret: 1, st: { hp: 60, spd: -.15, thorns: 1 } },
    { id: 'lm', n: 'Ladder Mester', w: 'letra', b: 'A fegyverek 15%-kal gyakrabban támadnak, −20 max. élet', boss: 'ladder', need: 4, secret: 1, st: { cd: -.15, hp: -20 } },
    { id: 'hf', n: 'Homokféreg', w: 'homokhullam', b: '+18% sebesség, +10% sebzés, −10 max. élet', boss: 'fereg', need: 4, secret: 1, st: { spd: .18, dmg: .1, hp: -10 } },
    { id: 'st', n: 'Structured Text Boszorkány', w: 'kodatok', b: '20%-kal nagyobb robbanások és csapások, +10% XP, −15 max. élet', boss: 'boszi', need: 3, secret: 1, st: { area: .2, xp: .1, hp: -15 } }
  ];
  if (DLC) Object.assign(UP, { szentviz: { n: 'Szenteltvíz', w: 1, mx: 8, sig: 'kp', d: ['Szent csapás a 2 legközelebbi ellenségre', 'Nagyobb csapás', 'Gyakrabban támad, találatkor gyógyít', '3 csapás', 'Több sebzés', 'Gyakrabban támad', '4 csapás', 'Nagyobb csapás, több gyógyítás'] },
    jeglandzsa: { n: 'Jéglándzsa', w: 1, mx: 8, sig: 'vv', d: ['Átütő, lassító jéglándzsa', '+1 lándzsa', 'Gyakrabban támad, tovább lassít', 'Több ellenségen üt át', '+1 lándzsa', 'Gyakrabban támad', 'Több sebzés', '+1 lándzsa'] } });
  if (!DLC && location.hostname === 'localhost') window.__ASZ = { partTabs: G => partTabs(G), get S() { return S; }, CH, UP, lv: k => lv(k) };   // csak helyi teszthez
  const bkGet = () => { try { return JSON.parse(localStorage.getItem('hgws_aszb_bk') || '{}') || {}; } catch (e) { return {}; } }, bkSet = m => { try { localStorage.setItem('hgws_aszb_bk', JSON.stringify(m)); } catch (e) {} };
  /* Tanácsi Kút: maradandó fejlesztések aranyért (az arany ritkán esik a pályán) */
  const META = [
    { id: 'hp', n: 'Mélyebb kút', d: '+10 max. élet', mx: 5, c: 8 }, { id: 'dmg', n: 'Erősebb nyomás', d: '+5% sebzés', mx: 5, c: 10 },
    { id: 'spd', n: 'Könnyű csizma', d: '+3% sebesség', mx: 5, c: 8 }, { id: 'mag', n: 'Vízérzék', d: '+10% gyűjtési távolság', mx: 5, c: 6 },
    { id: 'arm', n: 'Vastag kesztyű', d: '+1 páncél', mx: 3, c: 18 }, { id: 'reg', n: 'Esővíz-tároló', d: '+0,2 élet/mp', mx: 3, c: 14 },
    { id: 'cd', n: 'Pontos óra', d: 'A fegyverek 3%-kal gyakrabban támadnak', mx: 5, c: 12 }, { id: 'xp', n: 'Tapasztalat', d: '+5% XP', mx: 5, c: 10 },
    { id: 'rr', n: 'Új sorsolás', d: '+1 újrasorsolás körönként', mx: 3, c: 15 }, { id: 'gold', n: 'Aranyér', d: '+25% arany', mx: 3, c: 20 },
    { id: 'area', n: 'Széles permet', d: '5%-kal nagyobb robbanások és csapások', mx: 2, c: 25 }, { id: 'dur', n: 'Lassú párolgás', d: 'A felhők és tócsák 10%-kal tovább maradnak', mx: 2, c: 22 },
    { id: 'amt', n: 'Ikerfúvóka', d: '+1 lövedék a lövedékes fegyverekre', mx: 1, c: 120 }, { id: 'luck', n: 'Négylevelű kert', d: '+10% szerencse (több nagy XP-csepp)', mx: 3, c: 16 },
    { id: 'cap', n: 'Mesterfok', d: '+1 maximális szint minden fegyvernek és tárgynak', mx: 2, c: 120 },
    { id: 'shield', n: 'Kútpajzs', d: '+8 visszatöltődő pajzs', mx: 3, c: 20 },
    { id: 'rev', n: 'Forrásvíz', d: 'Egyszer feltámadsz fél élettel', mx: 1, c: 150 }, { id: 'curse', n: 'Szilárd átka', d: '+10% ellenség, +5% XP és arany', mx: 5, c: 6 }
  ];
  const metaGet = () => { try { return JSON.parse(localStorage.getItem('hgws_aszb_meta') || '{}') || {}; } catch (_) { return {}; } };
  const metaSet = m => { try { localStorage.setItem('hgws_aszb_meta', JSON.stringify(m)); } catch (_) {} };
  const ml = k => (S && S.meta ? S.meta : metaGet())[k] || 0;
  const mCost = (u, l) => Math.round(u.c * 2.5 * (l + 1) * (1 + l * .25));
  function buyMeta(i) { const u = META[i]; if (!u) return; const m = metaGet(), l = m[u.id] || 0, g = store.get('aszb_gold'), c = mCost(u, l);
    if (l >= u.mx || g < c) { S.shop.shake = .3; S.shop.i = i; Sfx.blip(150, .15, 'square', .05, .7); return; }
    m[u.id] = l + 1; metaSet(m); store.set('aszb_gold', g - c); S.meta = m; S.shop.i = i; stats(); Sfx.coin(); }
  const chOpen = c => !c.boss || (bkGet()[c.boss] || 0) >= c.need;
  /* boss legyőzése: számoljuk; ha ezzel nyílik meg a karaktere, szólunk */
  function bossKill(k) { const c = CH.find(x => x.boss === k); if (!c) return; const was = chOpen(c), m = bkGet(); m[k] = (m[k] || 0) + 1; bkSet(m); if (!was && chOpen(c)) later(3, () => { banner('ÚJ KARAKTER: ' + c.n.toUpperCase(), 4, '#ffd23f'); Sfx.perfect(); }); }
  /* ---------- bestiárium: látott és legyőzött ellenségek (tartósan, a felhőbe is) ---------- */
  const BESTK = 'hgws_aszb_besti';
  let BEST = null, bestD = 0;
  const best = () => { if (!BEST) { try { const o = JSON.parse(localStorage.getItem(BESTK) || '{}') || {}; BEST = { k: o.k || {}, s: o.s || {} }; } catch (_) { BEST = { k: {}, s: {} }; } } return BEST; };
  const bestSeen = k => { const b = best(); if (!b.s[k]) { b.s[k] = 1; bestD = 1; } };
  const bestKill = k => { const b = best(); b.k[k] = (b.k[k] || 0) + 1; b.s[k] = 1; bestD = 1; };
  const bestFlush = () => { if (!bestD) return; bestD = 0; try { localStorage.setItem(BESTK, JSON.stringify(best())); } catch (_) {} };

  /* ---------- felhőmentés: arany, Tanácsi kút fejlesztései, bosszölések, bestiárium ----------
     Nem a „nagyobb pontszám győz”: az eszközök haladása ÖSSZEADÓDIK. Minden eszköz megjegyzi, mi volt a felhőben a legutóbbi
     egyeztetéskor (alap); a felhő értékéhez a helyi változást (helyi − alap) adjuk hozzá – így semmi nem számolódik kétszer.
     Automatikusan legfeljebb 30 percenként és kilépéskor ment (a főoldal is így engedi); a szabály csak növekvő verziót (lg) fogad el. */
  const CG = 'aszalyb', CBASE = 'hgws_aszb_cbase';
  const CL = ASZ_CL;
  const inFrame = () => { try { return window.top !== window; } catch (_) { return false; } };
  const progNow = () => { bestFlush(); return { v: 1, gold: store.get('aszb_gold'), meta: metaGet(), bk: bkGet(), besti: best() }; };
  const progNorm = o => ({ v: 1, gold: +(o && o.gold) || 0, meta: (o && o.meta) || {}, bk: (o && o.bk) || {}, besti: { k: (o && o.besti && o.besti.k) || {}, s: (o && o.besti && o.besti.s) || {} } });
  const baseGet = () => { try { return progNorm(JSON.parse(localStorage.getItem(CBASE) || 'null')); } catch (_) { return progNorm(null); } };
  const baseSet = o => { try { localStorage.setItem(CBASE, JSON.stringify(o)); } catch (_) {} };
  function progMerge(C, L, B) {
    const num = (c, l, b) => Math.max(0, Math.round((+c || 0) + (+l || 0) - (+b || 0)));
    const map = (c, l, b, cap) => { const o = {}; for (const k of new Set([...Object.keys(c), ...Object.keys(l)])) { let v = num(c[k], l[k], b[k]); if (cap) v = Math.min(v, cap(k)); if (v) o[k] = v; } return o; };
    const mx = k => { const u = META.find(u => u.id === k); return u ? u.mx : 999; };
    return { v: 1, gold: num(C.gold, L.gold, B.gold), meta: map(C.meta, L.meta, B.meta, mx), bk: map(C.bk, L.bk, B.bk), besti: { k: map(C.besti.k, L.besti.k, B.besti.k), s: Object.assign({}, C.besti.s, L.besti.s) } };
  }
  function progApply(M) { store.set('aszb_gold', M.gold); metaSet(M.meta); bkSet(M.bk); BEST = { k: Object.assign({}, M.besti.k), s: Object.assign({}, M.besti.s) }; bestD = 0; try { localStorage.setItem(BESTK, JSON.stringify(BEST)); } catch (_) {} if (S) { S.meta = metaGet(); if (S.sel) stats(); } }
  const progEq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function cloudReq() { if (!inFrame()) return; CL.req = 1; try { parent.postMessage({ hgws: 'csreq', game: CG }, location.origin); } catch (_) {} }
  function cloudPush(kind) {
    if (!CL.on || CL.sent) return; const now = Date.now(); if (kind === 'exit' && now - CL.ex < 60e3) return;
    const L = progNow(); if (progEq(L, baseGet())) return;                       // nincs mit feltölteni
    CL.ex = now; CL.sent = { st: L, lg: CL.lg + 1, at: now };
    try { parent.postMessage({ hgws: 'cssave', game: CG, life: CL.lg + 1, lg: CL.lg + 1, st: JSON.stringify(L), ack: 1, exit: kind === 'exit' ? 1 : 0 }, location.origin); } catch (_) { CL.sent = null; }
  }
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== parent || !e.data || e.data.hgws !== 'cs' || e.data.game !== CG || G.game !== me) return; const d = e.data;
    if (d.ack) { const s = CL.sent; CL.sent = null; if (!s) return;
      if (d.ok) { CL.lg = s.lg; baseSet(s.st); }
      else if (!/30 percenként/.test(d.err || '')) setTimeout(cloudReq, 12e3);     // pl. közben egy másik eszköz mentett: újra egyeztetünk
      return; }
    if (d.none) { CL.on = 0; return; }
    let C = progNorm(null); try { if (d.st) C = progNorm(JSON.parse(d.st)); } catch (_) {}
    CL.on = 1; CL.lg = typeof d.lg === 'number' ? d.lg : 0;
    const M = progMerge(C, progNow(), baseGet()); progApply(M); baseSet(C);
    if (!progEq(M, C)) cloudPush('auto');
  });
  addEventListener('pagehide', () => { if (G.game !== me) return; bestFlush(); cloudPush('exit'); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && G.game === me) { bestFlush(); cloudPush('exit'); } });

  /* mentés: a kör állása időnként a böngészőbe kerül; kilépés vagy összeomlás után a karakterválasztóban folytatható */
  const SAVE = DLC ? 'hgws_aszd_save' : 'hgws_aszb_save', LASTK = DLC ? 'aszd_last' : 'aszb_last';
  const saveGet = () => { try { const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); return d && d.v === 1 ? d : null; } catch (_) { return null; } };
  const clearSave = () => { try { localStorage.removeItem(SAVE); } catch (_) {} };
  function saveRun(G) {
    if (!S || S.sel || !S.started || S.over || S.ph === 'win' || S.ph === 'descent' || !(S.P.hp > 0)) return;
    const b = S.bossE && !S.bossE.dead ? S.bossE : null, P = S.P, c = S.choose;
    const d = { v: 1, at: Date.now(), score: G.score, ch: S.ch, t: S.t, P: { x: P.x, y: P.y, hp: P.hp, lvl: P.lvl, xp: P.xp, need: P.need },
      up: S.up, evd: S.evd, evoN: S.evoN, rr: S.rr, rev: S.rev, gold: S.gold, kills: S.kills, bossN: S.bossN, bi: S.bi, bossCD: S.bossCD, minute: S.minute,
      ph: S.ph, phT: S.phT, szN: S.szN, szKill: S.szKill, dmgBy: S.dmgBy, hmA: S.hmA, pf: S.pf, wf: S.wf, fzTok: S.fzTok, dropTok: S.dropTok, fused: S.fused, fz: S.fz, fzW: S.fzW, pending: S.pending + (c && !c.evo ? 1 : 0), evoQ: S.evoQ.concat(c && c.evo ? [c.evo] : []),
      boss: b ? { k: b.type, f: b.hp / b.mhp, shN: b.shN || 0, sh: b.shield ? 1 : 0 } : null };
    if (DLC) { if (!S.mode) return; d.dl = { mode: S.mode, oath: S.oath, om: S.om, area: S.area, areaT: S.areaT, vis: S.vis, rl: S.rl, bdone: S.bdone, nbT: S.nbT, runes: S.runes, runeK: S.runeK, pk: S.pickT > 0 || S.pickA ? 1 : 0 }; }
    try { localStorage.setItem(SAVE, JSON.stringify(d)); } catch (_) {}
  }
  function loadRun(G) {
    const d = saveGet(); if (!d) return;
    Object.assign(S, { ch: d.ch, t: d.t, up: d.up, evd: d.evd || {}, evoN: d.evoN || 0, rr: d.rr, rev: d.rev || 0, gold: d.gold || 0, kills: d.kills || 0, bossN: d.bossN || 0, bi: d.bi || 0, bossCD: d.bossCD || 0,
      minute: d.minute || 0, ph: d.ph || 'run', phT: d.phT || 0, szN: d.szN || 0, szKill: d.szKill || 0, dmgBy: d.dmgBy || {}, hmA: d.hmA ?? Math.pow(d.t / 40, 1.15) * .2, pf: d.pf || [], wf: d.wf || {}, fzTok: d.fzTok || 0, dropTok: d.dropTok || 0, fused: d.fused || [], fz: d.fz || '', fzW: d.fzW || '', pending: d.pending || 0, evoQ: d.evoQ || [], sel: null, shop: null, started: 1, meta: metaGet() });
    if (DLC) { const L = d.dl || {}; Object.assign(S, { mode: MODES.some(m => m.id === L.mode) ? L.mode : 'had', oath: L.oath || [], om: L.om || 1, area: AREAS[L.area] ? L.area : 'kert', areaT: L.areaT || 0, vis: (L.vis || ['kert']).filter(k => AREAS[k]), rl: L.rl || [], bdone: L.bdone || [], nbT: L.nbT ?? 60, runes: L.runes || 0, runeK: L.runeK || 0, pickT: L.pk ? 1 : 0, pickA: null, towers: [], muds: [], hzT: 15, dlo: null, rng: mrng((Math.random() * 2 ** 31) | 0) }); }
    Object.assign(S.P, d.P); S.sigK = sigKeys(); stats(); S.P.hp = Math.min(S.P.mhp, d.P.hp); G.score = d.score || 0; S.dirty = 1;
    if (S.ph === 'wrath') S.wk = clamp(1 - S.phT / 300, 0, 1);
    if (S.ph === 'god' || (d.boss && (d.boss.k === 'isten' || d.boss.k === 'isten2'))) { godSpawn(G); const e = S.bossE; e.dsc = 0; if (d.boss && d.boss.k === 'isten2') { e.p2 = 1; e.type = 'isten2'; e.T = ET.isten2; e.mhp = ET.isten2.hp; e.r = ET.isten2.r; e.sp = ET.isten2.sp; } e.hp = e.mhp * d.boss.f; e.shN = d.boss.sh ? Math.max(0, d.boss.shN - 1) : d.boss.shN; S.banner = null; S.say = null; }
    else if (d.boss) { if (d.boss.k === 'szilard' || d.boss.k === 'szilard2') { szSpawn(G); if (d.boss.k === 'szilard2') { const e = S.bossE; e.type = 'szilard2'; e.T = ET.szilard2; e.p2 = 1; e.r = ET.szilard2.r; e.sp = ET.szilard2.sp; } } else spawnBoss(G, d.boss.k); const e = S.bossE; if (e) e.hp = e.mhp * d.boss.f; S.banner = null; S.say = null; }
    S.paused = 1; S.saveT = 10; Sfx.coin(); hud();
  }
  const contBtn = G => { const k = kutRow(G); return { x: k.x, y: k.y + k.h + 10 * G.d, w: k.w, h: k.h }; }; /* zárt béta: minden karakter elérhető */
  const TAUNT = ['Ez a kert az enyém lesz!', 'Még mindig locsolsz? Nevetséges.', 'A víz elfogy. Én maradok.', 'Minden virág elszárad egyszer!'];

  const lv = k => S.up[k] || 0;
  /* Mesterfok: a 6. és 7. szint (sajátnál 9. és 10.) egyedi képességet ad */
  const MSD = { crit: 'Kritikus: 15% esély dupla sebzésre', dmg: 'Túlnyomás: +35% sebzés', knock: 'Lökés: kétszeres hátralökés', freeze: 'Fagyos: a találat egy pillanatra megfagyaszt',
    wet: 'Átáztat: a célpont +20% sebzést kap mindentől', cd: 'Pörgés: ez a fegyver 20%-kal gyakrabban támad', burst: 'Robbanás: 15% eséllyel felrobban a találat', chain: 'Villám: 20% eséllyel átugrik egy közeli ellenségre',
    heal: 'Életszívás: a találatok gyógyítanak', execute: 'Kivégzés: a 15% élet alatti ellenséget azonnal megöli', xp: 'Bőség: az általa megöltek dupla XP-t adnak',
    gold: 'Aranyvadász: ölésnél 3% esély aranyra', boss: 'Óriásölő: +40% sebzés bossok ellen',
    dodge: 'Kitérés: 10% esély elkerülni a sebzést', spd: 'Szélroham: +10% sebesség', lvlheal: 'Szintlépéskor 25% gyógyulás', regen: '+0,6 élet/mp', vac: '30 mp-enként minden csepp hozzád repül',
    xpb: '+12% XP', gcrit: 'Minden fegyver: 10% esély dupla sebzésre', gboss: 'Minden fegyver: +25% sebzés bossok ellen', reset: 'Ölésnél 1% eséllyel minden fegyver azonnal újratölt', gcd: 'A fegyverek 6%-kal gyakrabban támadnak',
    gknock: '+50% hátralökés minden fegyverrel', area: '10%-kal nagyobb robbanások és csapások', thorns: 'Aki hozzád ér, 25 sebzést kap', cap: 'Egy találat legfeljebb az életed 35%-át viheti el',
    killheal: 'Ölésnél 3% esély +3 életre', extra: '+1 lövedék', gdmg: '+10% sebzés minden fegyverrel', luck: '+40% szerencse (több nagy XP-csepp)', dblchest: 'A ládák 25% eséllyel duplán adnak',
    dur: 'A tartós hatások (felhő, tócsa) 15%-kal tovább maradnak', fastsh: 'A pajzs 2 mp-cel hamarabb kezd töltődni (3 mp)', shnova: 'Ha a pajzs megtörik, lökéshullám tör ki', armx: 'Páncél ×1,5', inv: '50%-kal hosszabb sérthetetlenség találat után' };
  const MS = { pisztoly: ['crit', 'dmg'], szoro: ['knock', 'freeze'], ostor: ['wet', 'cd'], bomba: ['burst', 'dmg'], felho: ['chain', 'wet'], pocsolya: ['heal', 'execute'], sugar: ['chain', 'crit'],
    rainbird: ['cd', 'wet'], kanna: ['knock', 'gold'], gejzir: ['burst', 'boss'], jeg: ['freeze', 'execute'], heli: ['xp', 'cd'], cso: ['wet', 'heal'], kasza: ['execute', 'crit'], kalapacs: ['boss', 'burst'],
    szentviz: ['heal', 'boss'], jeglandzsa: ['freeze', 'crit'], kard: ['crit', 'chain'], lanc: ['knock', 'boss'], aranyfej: ['gold', 'heal'], rele: ['chain', 'cd'], veszgomb: ['boss', 'freeze'], pid: ['wet', 'execute'], ak63: ['crit', 'knock'], pkm: ['execute', 'dmg'], orjarat: ['knock', 'boss'], tuskeszor: ['crit', 'execute'], letra: ['chain', 'cd'], homokhullam: ['knock', 'dmg'], kodatok: ['crit', 'boss'],
    orbpajzs: ['knock', 'boss'], sisak: ['cap', 'inv'], kopeny: ['dodge', 'regen'], tuskevert: ['thorns', 'armx'], csizma: ['dodge', 'spd'], vitamin: ['lvlheal', 'regen'], magnes: ['vac', 'xpb'], nyomas: ['gcrit', 'gboss'], idozito: ['reset', 'gcd'], fuvoka: ['gknock', 'area'], kesztyu: ['thorns', 'cap'],
    gyujto: ['killheal', 'regen'], tartaly: ['extra', 'gdmg'], lohere: ['luck', 'dblchest'], hosszabbito: ['dur', 'xpb'], pajzs: ['fastsh', 'shnova'], vert: ['armx', 'inv'] };
  const msOf = k => { if (!k || !UP[k] || !MS[k]) return []; const n = lv(k) - bmx(k); return n > 0 ? MS[k].slice(0, n) : []; };
  const has = c => S && S.msP && S.msP[c] ? 1 : 0;
  const bmx = k => UP[k].mx || MAXLV, mxl = k => bmx(k) + (UP[k].evo || UP[k].sp ? 0 : (S && S.meta && S.meta.cap) || 0);
  const isW = k => !!UP[k].w;
  const chr = () => S.ch;
  function stats() {
    const c = chr();
    S.msP = {}; for (const k in S.up) for (const c of msOf(k)) S.msP[c] = 1;
    const M = S.meta || {}, mv = k => M[k] || 0, pb = k => (S.pf || []).includes(k) ? 1 : 0;
    S.st = { speed: 150 * (1 + .1 * has('spd') + .15 * pb('csizma') + .12 * lv('csizma') + .03 * mv('spd') - .03 * lv('vert')) * (c === 'bt' ? .94 : c === 'kt' ? 1.08 : 1), magnet: 62 * (1 + .3 * pb('magnes') + .45 * lv('magnes') + .1 * mv('mag') + (S.fz === 'heli' ? .5 : 0)), dmg: 1 + .15 * lv('nyomas') + .05 * mv('dmg'),
      cd: (1 - .06 * has('gcd') - .1 * pb('idozito') - .08 * lv('idozito') - .03 * mv('cd')) * (c === 'zr' ? .9 : 1), area: (1 + .1 * has('area') + .15 * pb('fuvoka') + .13 * lv('fuvoka') + .05 * mv('area')) * (c === 'rl' ? 1.1 : 1), dur: 1 + .15 * has('dur') + .25 * pb('hosszabbito') + .2 * lv('hosszabbito') + .1 * mv('dur'),
      armor: (1.5 * lv('kesztyu') + 2 * lv('vert') + 3 * pb('vert') + lv('tuskevert')) * (has('armx') ? 1.5 : 1) + (c === 'gt' ? 1 : 0) + mv('arm'), regen: .6 * has('regen') + pb('gyujto') + .45 * lv('gyujto') + .2 * mv('reg'), extra: has('extra') + lv('tartaly') + mv('amt') + pb('tartaly'), luck: 1 + .4 * has('luck') + .5 * pb('lohere') + .3 * lv('lohere') + .1 * mv('luck'), xp: (c === 'gh' ? 1.1 : 1) + .12 * has('xpb') + .05 * mv('xp') + (S.fz === 'heli' ? .2 : 0) + .05 * mv('curse'), gold: 1 + .5 * pb('lohere') + .25 * mv('gold') + .05 * mv('curse'), curse: 1 + .1 * mv('curse') };
    S.P.msh = 12 * lv('pajzs') + 8 * mv('shield') + 20 * pb('pajzs'); S.P.sh = Math.min(S.P.sh || 0, S.P.msh);
    const CS = (CH.find(x => x.id === c) || {}).st; if (CS) { S.st.speed *= 1 + (CS.spd || 0); S.st.cd *= 1 + (CS.cd || 0); S.st.area *= 1 + (CS.area || 0); S.st.armor += CS.arm || 0; S.st.dmg *= 1 + (CS.dmg || 0); S.st.xp += CS.xp || 0; }
    S.P.mhp = 100 + 50 * pb('vitamin') + 25 * lv('vitamin') + (c === 'gt' ? 20 : c === 'bt' ? 30 : 0) + (CS && CS.hp || 0) + 10 * mv('hp'); if (DLC) dlcStats();
  }
  function view(G) { V.sc = G.d * clamp(Math.min(G.W, G.H) / G.d / 640, .6, 1.15); V.hw = G.W / 2 / V.sc; V.hh = G.H / 2 / V.sc; V.ring = Math.hypot(V.hw, V.hh) + 50; }

  /* ---------- irányítás ---------- */
  const KEYS = { ArrowUp: 'U', w: 'U', W: 'U', ArrowDown: 'D', s: 'D', S: 'D', ArrowLeft: 'L', a: 'L', A: 'L', ArrowRight: 'R', d: 'R', D: 'R' };
  const mine = () => gEl.classList.contains('open') && G.game === me && S;
  // Esc/P: szünet (a keret Esc = bezárás kezelője elé fut)
  addEventListener('keydown', e => { if (mine() && G.running && S.besti && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (S.besti.sel) S.besti.sel = null; else S.besti = null; return; }
    if (mine() && G.running && S.shop && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); S.shop = null; return; } if (mine() && G.running && S.dlo && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); S.dlo = null; return; } if (!mine() || !G.running || S.sel || S.over) return;
    if (e.key === 'Escape' || ((e.key === 'p' || e.key === 'P') && !e.repeat)) { e.preventDefault(); e.stopImmediatePropagation(); togglePause(); } }, true);
  addEventListener('keydown', e => { if (!mine()) return; const k = KEYS[e.key];
    if (DLC && S.dlo) { if (e.key === 'Escape') S.dlo = null; return; }
    if (DLC && G.running && !S.sel && !S.paused) { if (S.pickA) { if (e.key === '1' || e.key === '2') areaPick(G, +e.key - 1); return; } if ((e.key === 'e' || e.key === 'E' || e.key === ' ') && !e.repeat && !S.choose && !S.drop && !S.fuse) { e.preventDefault(); return placeRune(G); } }
    if (S.besti) { const b = S.besti; if (e.key === 'b' || e.key === 'B') S.besti = null; else if (!b.sel && (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D')) b.pg++; else if (!b.sel && (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A')) b.pg = Math.max(0, b.pg - 1); return; }
    if (S.shop) { if (/^[0-9]$/.test(e.key)) buyMeta((+e.key + 9) % 10); return; }
    if (S.sel && G.running && (e.key === 'b' || e.key === 'B')) return bestOpen();
    if (!S.sel && G.running && (e.key === 'c' || e.key === 'C') && !e.repeat) return toggleBossPri();
    if (S.sel && G.running && S.hasSave && (e.key === 'f' || e.key === 'F')) return loadRun(G);
    if (S.sel && G.running && (e.key === 'k' || e.key === 'K')) { S.shop = { t: 0, i: -1, shake: 0 }; S.meta = metaGet(); return; }
    if (S.sel && G.running) { const n = CH.length, cols = selCols(G);
      if (/^[1-9]$/.test(e.key)) return selPick(G, +e.key - 1);
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return selPick(G, S.sel.i); }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') S.sel.i = (S.sel.i + 1) % n; else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') S.sel.i = (S.sel.i + n - 1) % n;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') S.sel.i = (S.sel.i + cols) % n; else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') S.sel.i = (S.sel.i + n - cols % n) % n;
      if (k) e.preventDefault(); return; }
    if (k) { K[k] = 1; if (G.running) e.preventDefault(); }
    else if (G.running && S.drop) { if (S.drop.t >= .4) { if (/^[1-9]$/.test(e.key) && S.drop.o[+e.key - 1]) S.drop.sel = S.drop.o[+e.key - 1]; else if (e.key === 'Enter') doDrop(G); else if (e.key === 'x' || e.key === 'X') keepAll(); } }
    else if (G.running && S.fuse) { if (S.fuse.t >= .4) { if (/^[1-9]$/.test(e.key) && S.fuse.o[+e.key - 1]) doFuse(G, S.fuse.o[+e.key - 1]); else if (e.key === 'x' || e.key === 'X') { S.fuse = null; S.fzLater = S.P.lvl + 3; } } }
    else if (G.running && S.choose) { if (/^[1-4]$/.test(e.key)) pick(G, +e.key - 1); else if ((e.key === 'r' || e.key === 'R') && !e.repeat) reroll(); else if ((e.key === 'x' || e.key === 'X') && !e.repeat) skip(); } });
  addEventListener('keyup', e => { const k = KEYS[e.key]; if (k) K[k] = 0; });
  addEventListener('pagehide', () => { if (mine() && G.running) saveRun(G); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mine() && G.running) saveRun(G); });
  addEventListener('blur', () => { K.U = K.D = K.L = K.R = 0; joy = null; });

  /* ---------- rács a közelségi keresésekhez ---------- */
  const gk = (cx, cy) => (cx + 524288) * 1048576 + (cy + 524288);
  function gridBuild() { GR.clear(); for (const e of S.en) { if (e.under) continue; const k = gk(Math.floor(e.x / CS), Math.floor(e.y / CS)); let l = GR.get(k); if (!l) GR.set(k, l = []); l.push(e); } }
  function near(x, y, r, fn) {
    const x0 = Math.floor((x - r - 38) / CS), x1 = Math.floor((x + r + 38) / CS), y0 = Math.floor((y - r - 38) / CS), y1 = Math.floor((y + r + 38) / CS);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const l = GR.get(gk(cx, cy)); if (!l) continue;
      for (const e of l) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y, q = r + e.r; if (dx * dx + dy * dy < q * q) fn(e, dx, dy); } }
  }
  /* célzás: ha a „boss előnyben” kapcsoló be van kapcsolva, a fegyverek a hatótávon belüli bosst választják elsőnek */
  let bossPri = store.get('aszb_bossp', 0) ? 1 : 0;
  const bossIn = range => { if (!bossPri) return null; const P = S.P; let b = null, bd = range * range; for (const e of S.en) { if (e.dead || e.under || !e.T.boss || e.dsc > 0) continue; const d = (e.x - P.x) ** 2 + (e.y - P.y) ** 2; if (d < bd) { bd = d; b = e; } } return b; };
  function toggleBossPri() { bossPri = bossPri ? 0 : 1; store.set('aszb_bossp', bossPri); banner(bossPri ? 'BOSS ELŐNYBEN: BE' : 'BOSS ELŐNYBEN: KI', 1.1, '#ffd23f'); Sfx.blip(bossPri ? 760 : 520, .07, 'square', .04); }
  function nearest(range) { const bb = bossIn(range); if (bb) return bb; const P = S.P; let b = null, bd = range * range; for (const e of S.en) { if (e.dead || e.under) continue; const dx = e.x - P.x, dy = e.y - P.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; b = e; } } return b; }
  function nearestN(range, n) { const P = S.P, out = []; for (const e of S.en) { if (e.dead || e.under) continue; const d = (e.x - P.x) ** 2 + (e.y - P.y) ** 2; if (d > range * range) continue;
      if (out.length < n) { out.push([d, e]); out.sort((a, b) => a[0] - b[0]); } else if (d < out[n - 1][0]) { out[n - 1] = [d, e]; out.sort((a, b) => a[0] - b[0]); } } const r = out.map(o => o[1]), bb = bossIn(range); if (bb) { const i = r.indexOf(bb); if (i > 0) { r.splice(i, 1); r.unshift(bb); } else if (i < 0) { r.unshift(bb); if (r.length > n) r.pop(); } } return r; }
  function randEnemy(range) { const P = S.P, n = S.en.length; for (let i = 0; i < 14 && n; i++) { const e = S.en[Math.floor(Math.random() * n)]; if (!e.dead && !e.under && Math.abs(e.x - P.x) < Math.min(range, V.hw) && Math.abs(e.y - P.y) < Math.min(range, V.hh)) return e; } return null; }
  const part = (x, y, n, c, v = 110, l = .45) => { for (let i = 0; i < n && S.pt.length < 170; i++) { const a = Math.random() * TAU, s = v * (.35 + Math.random() * .65); S.pt.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l, c }); } };

  /* ---------- ellenségek ---------- */
  function edge() { const w = V.hw + 34, h = V.hh + 34, r = Math.random() * (w + h) * 2, s = Math.random() < .5 ? -1 : 1; return r < w * 2 ? [r - w, s * h] : [s * w, r - w * 2 - h]; }
  function spawn(type, ox, oy, mul = 1) {
    bestSeen(type);
    const T = ET[type], P = S.P, hm = (1 + S.hmA) * (S.ph === 'wrath' ? 1.8 + S.wk * 1.6 : S.ph === 'god' ? 2.4 : 1);
    const hp = (T.boss ? T.hp * (1 + S.bossN * .04) : T.hp * hm) * mul;
    const e = { id: ++S.eid, type, T, x: P.x + ox, y: P.y + oy, hp, mhp: hp, r: T.r, sp: T.sp * (.9 + Math.random() * .2), flash: 0, kx: 0, ky: 0, slow: 0, freeze: 0, air: 0, oT: 0, rbT: 0, csT: 0, ph: Math.random() * 6, at: 1 + Math.random() * 2, side: Math.random() < .5 ? -1 : 1 };
    S.en.push(e); return e;
  }
  /* kimaxolt kártyák aránya (evolúció is számít) */
  function doneFrac() { let n = 0; for (const k in S.up) if (!S.fused.includes(k) && UP[k] && !UP[k].sp && (UP[k].evo || lv(k) >= bmx(k))) n++; return Math.min(1, n / (MAXW + MAXP)); }
  function pickType() {
    const m = S.t / GM, w = [];
    if (S.ph === 'wrath' && Math.random() < .3 + S.wk * .35) { const ks = ['hamulider', 'kolosszus', 'napfattyu', 'porkeselyu'], ws = ks.map(k => ET[k].w), tot = ws.reduce((a, b) => a + b, 0); let r = Math.random() * tot; for (let i = 0; i < ks.length; i++) if ((r -= ws[i]) <= 0) return ks[i]; }
    if (DLC && S.ph === 'run') { const A = AREAS[S.area], age = (S.t - S.areaT) / GM, early = S.t < 1.2 * GM;
      for (const k in ET) { const T = ET[k]; if (T.boss || !T.f || T.f === 'harag' || T.sp2) continue; const cur = T.f === A.f; if (!cur && !S.vis.some(v => AREAS[v].f === T.f)) continue;
        if (T.hp >= 110 && (age < 1.6 || !cur) || T.hp >= 52 && age < .8 || early && T.hp > 12) continue; w.push([k, T.w * (cur ? 3 : .3) * (T.ai === 'ranged' ? .35 : 1)]); } }
    else FAMS.forEach((f, i) => { const age = m - FAM_T[i]; if (age < 0 && S.ph === 'run') return; const fw = S.ph !== 'run' ? 1 : age < 6 ? 3 : age < 12 ? 1.4 : .6;
      for (const k in ET) { const T = ET[k]; if (T.f !== f || T.boss) continue; if (S.ph === 'run' && (T.hp >= 110 && age < 4 || T.hp >= 52 && age < 2)) continue; w.push([k, T.w * fw * (T.ai === 'ranged' ? .35 : 1)]); } });
    let r = Math.random() * w.reduce((a, x) => a + x[1], 0); for (const [k, v] of w) if ((r -= v) <= 0) return k; return 'ghoul';
  }
  function spawnOne(cap) {
    const k = pickType(), T = ET[k], n = T.pack || 1;
    if (T.ai === 'trap') { if (S.en.filter(o => o.T.ai === 'trap').length > 14) return; const a = Math.random() * TAU, R = 160 + Math.random() * Math.min(V.hw, V.hh) * .7, e = spawn(k, Math.cos(a) * R, Math.sin(a) * R); e.life = 25; return; }
    const [ox, oy] = edge(); for (let i = 0; i < n && S.en.length < cap; i++) spawn(k, ox + rnd(-30, 30), oy + rnd(-30, 30));
  }
  function banner(t, l = 2.6, c) { S.banner = { t, l, c }; }
  function spawnBoss(G, k) {
    if (k === 'szilard') return szSpawn(G);
    const e = spawn(k, ...edge()); if (k === 'fereg') { e.st = 'under'; e.stT = 2; e.under = 1; }
    S.bossE = e; scaleBoss(e, k === 'watchdog' || (k === 'inkvizitor' && !S.bossN) ? 70 : 100); banner(ET[k].n.toUpperCase() + '!', 3); G.shake = 12 * G.d; Sfx.boom(); [196, 147].forEach((f, i) => setTimeout(() => Sfx.blip(f, .35, 'sawtooth', .06, .8), i * 220));
  }
  function spawner(G, dt) {
    if (S.ph === 'run') { if ((S.dfT = (S.dfT || 0) - dt) <= 0) { S.dfT = 1; S.done = doneFrac(); } S.hmA += dt / GM * .85 * (1 - .65 * (S.done || 0)); }
    if (S.ph === 'descent' || S.ph === 'win') return;
    const cap = Math.round(clamp(Math.round(V.hw * V.hh / 420), 150, 300) * S.st.curse * (S.ph === 'bloom' ? .25 : S.ph === 'god' ? .45 : 1));
    S.sT -= dt;
    const rate = S.ph === 'bloom' ? 1.4 : S.ph === 'wrath' ? Math.max(.08, .16 - S.wk * .06) : S.ph === 'god' ? .55 : Math.max(.16, .5 - S.t / GM * .054);
    while (S.sT <= 0) { S.sT += rate / S.st.curse; for (let i = 0, n = 1 + Math.floor(Math.min(S.t, 2000) / 200); i < n && S.en.length < cap; i++) spawnOne(cap); }
    if (S.ph !== 'run' && S.ph !== 'wrath') return;
    // varjúraj
    if (S.t > GM && (S.batT -= dt) <= 0) { S.batT = 26 + Math.random() * 10; const [ox, oy] = edge(); for (let i = 0, n = 8 + Math.floor(S.t / GM / 2); i < n && S.en.length < cap + 20; i++) spawn('hollok', ox + rnd(-40, 40), oy + rnd(-40, 40)); }
    // bossok sorban: egyszerre csak egy, a következő a halála után legalább 30 mp-cel jön
    if (DLC) { if (S.ph === 'run') dlcBossTick(G, dt); } else if (S.ph === 'run') { S.bossCD -= dt; if (!S.bossE && S.bossCD <= 0 && S.bi < BOSSQ.length && S.t >= BOSSQ[S.bi][0] * GM) spawnBoss(G, BOSSQ[S.bi++][1]); }
    const m = Math.floor(S.t / GM);
    if (m > S.minute) { S.minute = m;
      if (!S.bossE) { const fi = FAMS.reduce((a, f, i) => S.t / GM >= FAM_T[i] ? i : a, 0), ks = Object.keys(ET).filter(k => ET[k].f === (DLC ? AREAS[S.area].f : FAMS[fi]) && ET[k].ai !== 'trap' && ET[k].hp <= 26), ty = ks[m % ks.length] || 'ghoul', n = 12 + Math.min(m, 40) * 2, a0 = Math.random() * TAU;
        for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; spawn(ty, Math.cos(a) * (V.hw + 40) * 1.42, Math.sin(a) * (V.hh + 40) * 1.42); } }
      if (S.ph === 'run' && (m === 3 || m === 8) && !S.szE) { S.taunt = { l: 3.2, txt: TAUNT[m === 3 ? 0 : 1], puff: 0 }; Sfx.blip(110, .5, 'sawtooth', .06, .5); }
      if (S.ph === 'run' && m >= 1 && m % 3 === 1) { if (Math.random() < .5) { S.heat = 20; banner('HŐHULLÁM!', 2.2); Sfx.blip(300, .6, 'sawtooth', .05, .4); }
        else { S.zapor = 20; S.rainT = Math.max(S.rainT, 4); for (const q of S.gems) q.pull = 1; banner('ZÁPOR! +10% XP', 2.2, '#6cc6ff'); Sfx.splash(); } } }
  }
  /* szakaszok: virágzás (1 perc) → Szilárd haragja (5 perc) → leereszkedés → az Aszály Istene */
  function dpsTick(dt) { if ((S.dpsT = (S.dpsT ?? 1) - dt) > 0) return; S.dpsT = 1; S.dpsW.push(S.dmgSec); S.dmgSec = 0; if (S.dpsW.length > 10) S.dpsW.shift(); S.dps = S.dpsW.reduce((a, b) => a + b, 0) / S.dpsW.length; S.dpsMax = Math.max(S.dps, (S.dpsMax || 0) * .985); }
  /* a boss életének 70%-a a játékos sebzéséhez igazodik, hogy a harc nagyjából a célidőig tartson */
  function scaleBoss(e, sec) { const base = e.mhp, d = Math.max(60, Math.max(S.dps, S.dpsMax || 0) * .45), hp = Math.round(base * .3 + d * sec * .7 / (e.T.god ? 1 : 1)); e.mhp = e.hp = Math.max(hp, base * .3 + 2000); e.fightT = S.t; e.fsec = sec; e.fbase = base * .3; e.dmg0 = S.bossDmg; e.ck = 0; if (oathOn('vas')) { e.mhp = e.hp = e.mhp * 1.5; e.fsec *= 1.5; e.fbase *= 1.5; } }
  /* a harc 15. és 40. másodpercében a ténylegesen bossra jutó sebzés alapján újraszámol */
  function rescaleBoss() { const e = S.bossE; if (!e || e.dead || e.dsc > 0 || !e.fsec || e.ck > 1) return; const el = S.t - e.fightT; if (el < [15, 40][e.ck]) return; e.ck++;
    const bd = (S.bossDmg - e.dmg0) / el, tgt = e.fbase + .7 * bd * e.fsec, frac = e.hp / e.mhp, nm = Math.max(e.fbase + 2000, tgt); e.mhp = nm; e.hp = Math.max(1, nm * frac); }
  function phases(G, dt) { dpsTick(dt); rescaleBoss();
    if (S.ph === 'bloom' || S.ph === 'wrath') { const P = S.P; if (S.ph === 'bloom' && S.flw.length < 520) for (let i = 0; i < 4; i++) { const a = Math.random() * TAU, R2 = 30 + Math.random() * Math.max(V.hw, V.hh) * 1.3; S.flw.push({ x: P.x + Math.cos(a) * R2, y: P.y + Math.sin(a) * R2, g: 0, w: 0, c: (Math.random() * 6) | 0, s: .6 + Math.random() * .7, ph: Math.random() * 6 }); }
      for (const f of S.flw) { if (S.ph === 'bloom') f.g = Math.min(1, f.g + dt * (.5 + f.s * .4)); else f.w = Math.min(1, f.w + dt * (.08 + f.s * .1)); } if (S.ph === 'wrath') S.flw = S.flw.filter(f => f.w < 1 || Math.random() > dt * .4); }
    if (S.ph === 'bloom') { S.phT -= dt; S.green = Math.max(S.green, 1.5); if (S.phT <= 0) { S.ph = 'wrath'; S.phT = 300; S.wk = 0; S.green = 0; banner('SZILÁRD HARAGJÁNAK ASZÁLYA ELINDULT!', 5, '#ff7a2a'); G.shake = 14 * G.d; Sfx.boom(); [220, 185, 147, 110].forEach((f, i) => setTimeout(() => Sfx.blip(f, .4, 'sawtooth', .07, .7), i * 240)); } }
    else if (S.ph === 'wrath') { S.phT -= dt; S.wk = clamp(1 - S.phT / 300, 0, 1); S.dry = Math.max(S.dry, .4);
      if ((S.wrT = (S.wrT ?? 6) - dt) <= 0) { S.wrT = 7 - S.wk * 2; rain(4 + Math.round(S.wk * 3), 260, 50, 1.1, 20 + S.wk * 6, .12); if (S.wk > .6) wave(S.P.x + rnd(-200, 200), S.P.y + rnd(-200, 200), 320, 220, 18, '255,140,60', 14); }
      if ((S.wfT = (S.wfT ?? 2) - dt) <= 0) { S.wfT = 1.2 - S.wk * .6; const a = Math.random() * TAU, R2 = 120 + Math.random() * 380; S.fires.push({ x: S.P.x + Math.cos(a) * R2, y: S.P.y + Math.sin(a) * R2, r: 30 + S.wk * 16, l: 6, m: 6 }); } if (S.phT <= 0) descent(G); }
    else if (S.ph === 'descent') { S.phT -= dt; S.dry = Math.max(S.dry, .4); if (S.phT <= 0) godSpawn(G); }
    for (const w of S.warns) { w.t += dt; if (w.sink && w.t > 0) { const P = S.P, dx = w.x - P.x, dy = w.y - P.y, dd = Math.hypot(dx, dy) || 1; if (dd < w.R * 2.2) { P.x += dx / dd * 70 * dt; P.y += dy / dd * 70 * dt; } } if (w.t >= w.d) { w.dead = 1; blast(G, w); } }
    { const P = S.P; for (const f of S.fires) f.l -= dt; S.fires = S.fires.filter(f => f.l > 0); if (S.fires.length > 260) S.fires.splice(0, S.fires.length - 260);
      if ((P.fireT = (P.fireT || 0) - dt) <= 0 && P.inv <= 0 && G.running && S.fires.some(f => (P.x - f.x) ** 2 + (P.y - f.y) ** 2 < (f.r * .8) ** 2)) { P.fireT = .45; hitPlayer(G, null, 9); } }
    for (const b of S.bq) if ((b.t -= dt) <= 0) { b.dead = 1; b.f(); } S.bq = S.bq.filter(b => !b.dead);
    { const P = S.P; for (const w of S.waves) { w.r += w.sp * dt; if (w.r >= w.max) { w.dead = 1; continue; } if (!w.hit && P.inv <= 0 && G.running && Math.abs(Math.hypot(P.x - w.x, P.y - w.y) - w.r) < w.w + 8) { w.hit = 1; if (w.push) { const dx = P.x - w.x, dy = P.y - w.y, d = Math.hypot(dx, dy) || 1; P.kbx = dx / d * w.push; P.kby = dy / d * w.push; part(P.x, P.y, 6, w.c, 140, .3); } else hitPlayer(G, null, w.dmg); } } S.waves = S.waves.filter(w => !w.dead); }
    for (const f of S.blasts) f.l -= dt;
    S.warns = S.warns.filter(w => !w.dead); S.blasts = S.blasts.filter(f => f.l > 0);
  }
  function blast(G, w) { const P = S.P; if (!w.dmg) return; S.blasts.push(Object.assign({}, w, { l: .45, d: .45 })); G.shake = Math.max(G.shake || 0, 6 * G.d);
    let hit = false; if (w.line) { const dx = P.x - w.x, dy = P.y - w.y, ca = Math.cos(w.a), sa = Math.sin(w.a), t = dx * ca + dy * sa; hit = t > 0 && t < w.L && Math.abs(dx * sa - dy * ca) < w.w + 10; }
    else hit = Math.hypot(P.x - w.x, P.y - w.y) < w.R + 8;
    if (hit && w.root) P.slowT = 1.6;
    if (hit && w.dmg && P.inv <= 0 && G.running) hitPlayer(G, null, w.dmg, w.pc); Sfx.noise(.25, .1, 600); }
  function descent(G) { S.ph = 'descent'; S.phT = 4.5; S.bossE = null; S.gems.push({ k: 'c', x: S.P.x, y: S.P.y - 50, v: 0, boss: 1, pull: 1 });
    for (const e of S.en) { if (e.dead) continue; e.dead = 1; part(e.x, e.y, 3, FCOL[e.T.f] || '207,174,116', 120); if (!e.T.boss) S.gems.push({ k: 'x', x: e.x, y: e.y, v: e.T.xp, pull: 1 }); }
    for (const o of S.ep) o.dead = 1; S.warns = []; S.waves = []; S.bq = []; S.fires = []; banner('A PÁLYA KIÜRÜLT… AZ ÉG MEGNYÍLIK', 4.2, '#ffd23f'); G.shake = 10 * G.d; Sfx.blip(90, 1.4, 'sawtooth', .07, .4); }
  function godSpawn(G) { const e = spawn('isten', 0, -Math.min(260, V.hh * .55)); e.mhp = e.hp = ET.isten.hp; e.dsc = 3; e.at = 4; e.shN = 0; S.bossE = e; S.ph = 'god'; S.crystals = [];
    banner('SZIKKADT SZILÁRD, AZ ASZÁLY ISTENE', 4.5, '#ffd23f'); S.say = { t: 'TÉRDRE, KERTÉSZ. ÉN VAGYOK A SZÁRAZSÁG.', l: 4 };
    setTimeout(() => { if (!S) return; G.shake = 22 * G.d; Sfx.boom(); }, 2900); [110, 98, 82, 73].forEach((f, i) => setTimeout(() => Sfx.blip(f, .7, 'sawtooth', .08, .6), i * 500)); }
  function godAI(G, e, dt) {
    const P = S.P, dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, k = e.hp / e.mhp, rage = k < .33 ? 2 : k < .66 ? 1 : 0;
    if (e.dsc > 0) { e.dsc -= dt; return; }
    if (e.trans > 0) { e.trans -= dt; if ((S.t * 10 | 0) % 2 === 0) part(e.x + rnd(-60, 60), e.y + rnd(-90, 30), 2, '255,200,90', 200, .6); return; }
    if (e.p2) { // lángoló föld a lába alatt
      if ((e.flT = (e.flT || 0) - dt) <= 0) { e.flT = .1; S.fires.push({ x: e.x + rnd(-30, 30), y: e.y + e.r * .5, r: 52, l: 6, m: 6 }); }
      if ((e.p2T = (e.p2T ?? 3) - dt) <= 0) { const pt = ['napvihar', 'feketenap', 'lancok', 'magkitores', 'tuzgyuru'][e.p2q = ((e.p2q ?? -1) + 1) % 5]; e.p2T = rage > 1 ? 3 : rage ? 3.8 : 4.6;
        if (pt === 'napvihar') { spiral(e, 50, 6, 170, 18, '255,140,40', .15, .04); for (let i = 0; i < 3; i++) later(.5 + i * .5, () => { if (!e.dead) wave(e.x, e.y, 560, 320, 26, '255,200,90', 18); }); banner('NAPVIHAR', 1.1, '#ffb040'); }
        else if (pt === 'feketenap') { S.dark = 3.2; rain(28, 360, 58, 1.3, 30, .05); for (const w of S.warns.slice(-28)) w.pc = 1; banner('FEKETE NAP', 1.4, '#ff3a1a'); S.say = { t: 'NINCS TÖBBÉ FÉNY.', l: 1.6 }; }
        else if (pt === 'lancok') { const b = Math.atan2(dy, dx); for (let k = 0; k < 4; k++) sweep(e, b + k * Math.PI / 2 - .9, 1.8, 10, 1100, 20, 30); }
        else if (pt === 'magkitores') { homing(e, 14 + rage * 4, 170, 22, '255,90,30', 1.9); wave(e.x, e.y, 480, 260, 26, '255,120,40', 20); }
        else { for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; S.fires.push({ x: P.x + Math.cos(a) * 230, y: P.y + Math.sin(a) * 230, r: 44, l: 9, m: 9 }); } later(1, () => { if (!e.dead) cage(S.P.x, S.P.y, 10, 120, 46, 1, 30); }); banner('TŰZGYŰRŰ', 1.1, '#ff6a2a'); } } }
    // pajzs: a 66% és 33% élet alatt, a három vízkristály aktiválásával tűnik el
    if (!e.shield && e.shN < rage) { e.shN = rage; e.shield = 1; S.crystals = [0, 1, 2].map(i => { const a = Math.random() * TAU + i * TAU / 3, R = 260 + Math.random() * 80; return { x: P.x + Math.cos(a) * R, y: P.y + Math.sin(a) * R, p: 0, on: 0 }; });
      banner('ISTENI PAJZS – ÁLLJ A VÍZKRISTÁLYOKRA!', 3.2, '#6cc6ff'); S.say = { t: rage > 1 ? 'MÉG MINDIG ÁLLSZ?!' : 'A VIZED SEMMIT SEM ÉR!', l: 3 }; }
    if (e.shield) { for (const c of S.crystals) if (!c.on) { if (Math.hypot(P.x - c.x, P.y - c.y) < 40) { c.p += dt / 1.6; if (c.p >= 1) { c.on = 1; c.p = 0; Sfx.coin(); part(c.x, c.y, 14, '150,215,255', 160); } } else c.p = Math.max(0, c.p - dt * .5); }
      if (S.crystals.every(c => c.on)) { e.shield = 0; S.crystals = []; banner('A PAJZS LEOMLOTT!', 2.4, '#7ef0a4'); G.shake = 12 * G.d; Sfx.boom(); } }
    if (Math.abs(dx) > V.hw * 2 + 300 || Math.abs(dy) > V.hh * 2 + 300) { e.x = P.x - dx / d * 300; e.y = P.y - dy / d * 300; }
    const sp = e.sp * (1 + rage * .3) * (e.slow > 0 ? .7 : 1); e.slow -= dt;
    // folyamatosan köröz a játékos körül, időnként irányt vált és nagyot siklik (nem áll egy helyben)
    if (e.orb == null) { e.orb = Math.atan2(e.y - P.y, e.x - P.x); e.orbD = Math.random() < .5 ? -1 : 1; }
    if ((e.glT = (e.glT ?? 3.5) - dt) <= 0) { e.glT = 2.5 + Math.random() * 3; if (Math.random() < .55) e.orbD *= -1; e.glide = 1.1; }
    e.glide = (e.glide || 0) - dt; const gl = e.glide > 0 ? 2.4 : 1, OR = 250 + Math.sin(S.t * .6) * 70;
    e.orb += e.orbD * (sp * 1.7 / OR) * gl * dt;
    { const tx = P.x + Math.cos(e.orb) * OR, ty = P.y + Math.sin(e.orb) * OR, mx = tx - e.x, my = ty - e.y, md = Math.hypot(mx, my) || 1, st = Math.min(md, sp * 3.2 * gl * dt); e.x += mx / md * st; e.y += my / md * st; }
    if ((e.at -= dt) <= 0) { const pat = ['nova', 'landzsa', 'pillars', 'spiral', 'beams', 'itelet', 'napkorong', 'summon', 'sweep', 'landzsa', 'homing', 'grid', 'meteor', 'itelet'][e.pat = ((e.pat || 0) + 1) % 14];
      e.at = (e.p2 ? 1.7 : 2.4) - rage * (e.p2 ? .35 : .5);
      if (pat === 'nova') { sandWave(e, 22 + rage * 6, 165 + rage * 20, S.t); if (rage > 1) later(.45, () => !e.dead && sandWave(e, 22, 190, S.t + .15)); }
      else if (pat === 'pillars') { for (let i = 0, n = 5 + rage * 2; i < n; i++) { const a = Math.random() * TAU, R = i ? 40 + Math.random() * 190 : 0; S.warns.push({ x: P.x + Math.cos(a) * R, y: P.y + Math.sin(a) * R, R: 58, t: -i * .12, d: 1.1, dmg: 24 }); } }
      else if (pat === 'beams') { const a0 = Math.atan2(dy, dx); for (let i = 0, n = 3 + rage; i < n; i++) S.warns.push({ line: 1, x: e.x, y: e.y, a: a0 + (i - (n - 1) / 2) * .32, L: 1100, w: 20, t: 0, d: 1, dmg: 28 }); Sfx.blip(160, .6, 'sawtooth', .05, 1.6); }
      else if (pat === 'landzsa') { for (let w = 0; w < 2 + rage; w++) later(w * .55, () => { if (e.dead) return; const b = Math.atan2(S.P.y - e.y, S.P.x - e.x); for (let i = -1; i <= 1; i++) S.warns.push({ line: 1, x: e.x, y: e.y, a: b + i * .12, L: 1200, w: 16, t: 0, d: .75, dmg: 30, pc: 1 }); Sfx.blip(520, .3, 'sawtooth', .05, 2); }); S.say = { t: 'A PAJZSOD SEMMI.', l: 1.6 }; }
      else if (pat === 'itelet') { cage(P.x, P.y, 12, 95, 40, 1.15, 34); for (const w of S.warns.slice(-12)) w.pc = 1; later(1.2, () => { if (!e.dead) { S.warns.push({ x: S.P.x, y: S.P.y, R: 70, t: 0, d: .8, dmg: 40, pc: 1 }); } }); banner('AZ ÍTÉLET', 1.2, '#ff6040'); }
      else if (pat === 'spiral') { spiral(e, 40, 5 + rage, 150, 16, '255,200,90', .17, .05); Sfx.noise(.6, .08, 1500); }
      else if (pat === 'napkorong') { for (let i = 0; i < 3 + rage; i++) later(i * .4, () => { if (!e.dead) { wave(e.x, e.y, 520, 300, 22, '255,170,60', 18); G.shake = 8 * G.d; } }); S.say = { t: 'ÉGJ EL!', l: 1.5 }; }
      else if (pat === 'sweep') { const b = Math.atan2(dy, dx); sweep(e, b - 1.6, 3.2, 16, 1000, 22, 26); sweep(e, b + Math.PI - 1.6, 3.2, 16, 1000, 22, 26); }
      else if (pat === 'homing') homing(e, 8 + rage * 3, 150, 18, '255,120,40', 1.5);
      else if (pat === 'grid') { grid(3 + rage, 130, 1.15, 26); banner('A SZÁRAZSÁG HÁLÓJA', 1.3, '#ffb060'); }
      else if (pat === 'meteor') { rain(14 + rage * 4, 300, 62, 1.25, 26, .09); banner('NAPHULLÁS!', 1.2, '#ffd23f'); }
      else { for (let i = 0; i < 8 + rage * 4; i++) { const a = i / (8 + rage * 4) * TAU; spawn(pickType(), e.x - P.x + Math.cos(a) * 90, e.y - P.y + Math.sin(a) * 90); } } }
    if (d < e.r * .8 + 10 && P.inv <= 0) hitPlayer(G, e);
  }
  /* a tanácsi próbák és a Kaktuszkirály: üldözés + saját támadássorozat */
  function bossAI(G, e, dt) {
    const P = S.P, dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, k = e.hp / e.mhp, mad = k < .4 ? 1.35 : 1;
    if (Math.abs(dx) > V.hw * 2 + 260 || Math.abs(dy) > V.hh * 2 + 260) { const p = edge(); e.x = P.x + p[0]; e.y = P.y + p[1]; }
    if (e.slow > 0) e.slow -= dt; if (e.freeze > 0) { e.freeze -= dt; return; }
    if (e.dash) { e.dash.t -= dt; if (e.dash.t > 0) { e.x += Math.cos(e.dash.a) * e.sp * 4.6 * dt; e.y += Math.sin(e.dash.a) * e.sp * 4.6 * dt; if (S.pt.length < 160) part(e.x, e.y, 1, '170,200,255', 60, .3); if (d < e.r + 12 && P.inv <= 0) hitPlayer(G, e, e.T.dmg * 1.3); return; }
      e.dash = null; if (e.combo > 0) { e.combo--; const a = Math.atan2(P.y - e.y, P.x - e.x); e.wind = { a, t: .45 }; S.warns.push({ line: 1, x: e.x, y: e.y, a, L: e.sp * 4.6 * .6 + 40, w: e.r * .8, t: 0, d: .45, dmg: 0 }); } else wave(e.x, e.y, 260, 300, e.T.dmg * .6, '170,200,255'); }
    if (e.wind) { e.wind.t -= dt; if (e.wind.t <= 0) { e.dash = { a: e.wind.a, t: .6 }; e.wind = null; Sfx.noise(.2, .1, 900); } return; }
    if (e.cast > 0) { e.cast -= dt; return; }
    const sp = e.sp * mad * (e.slow > 0 ? .6 : 1) * (S.heat > 0 ? 1.2 : 1); if (d > 110) { e.x += dx / d * sp * dt; e.y += dy / d * sp * dt; }
    if ((e.at -= dt) > 0) { if (d < e.r + 10 && P.inv <= 0) hitPlayer(G, e); return; }
    const a = Math.atan2(dy, dx), ty = e.type, pats = BPAT[ty], pat = pats[e.pi = ((e.pi ?? -1) + 1) % pats.length], dm = e.T.dmg * .7;
    e.at = (BCD[ty] || 3) / mad; e.cast = .35; S.say = null; G.shake = Math.max(G.shake || 0, 3 * G.d);
    switch (pat) {
      // Watchdog Lovag: hármas roham, ugatás-hullámok, időtúllépés-ketrec, pajzscsapás
      case 'roham': e.combo = mad > 1 ? 3 : 2; e.wind = { a, t: .6 }; S.warns.push({ line: 1, x: e.x, y: e.y, a, L: e.sp * 4.6 * .6 + 40, w: e.r * .8, t: 0, d: .6, dmg: 0 }); Sfx.blip(320, .5, 'sawtooth', .05, 1.6); break;
      case 'ugatas': for (let i = 0; i < 3; i++) later(i * .35, () => { if (!e.dead) { wave(e.x, e.y, 340, 230, 0, '170,200,255', 12, 560); Sfx.blip(180, .2, 'square', .05, .6); } }); break;
      case 'ketrec': cage(P.x, P.y, 10, 120, 46, 1.3, dm * 1.3); later(1.35, () => { if (!e.dead) wave(P.x, P.y, 90, 120, dm, '120,180,255', 18); }); banner('IDŐTÚLLÉPÉS!', 1.2, '#9fdcff'); break;
      case 'pajzs': for (let i = -2; i <= 2; i++) shotAt(e, a + i * .22, 260, dm, '200,220,255'); later(.4, () => { if (!e.dead) for (let i = -3; i <= 3; i++) shotAt(e, a + i * .17, 220, dm, '200,220,255'); }); break;
      // Kaktuszkirály: tüskespirál, tövisketrec, tüskeeső, földrengés
      case 'tuskespiral': spiral(e, 26, 3, 170, dm * .8, '120,200,90', .27, .06); Sfx.noise(.4, .1, 1800); break;
      case 'toviskert': for (let i = 0; i < 9; i++) { const b = i / 9 * TAU; const t = spawn('tovis', Math.cos(b) * 110, Math.sin(b) * 110); t.life = 9; } banner('TÖVISKERT!', 1.2, '#7ef0a4'); break;
      case 'tuskeeso': rain(12, 210, 50, 1, dm * 1.2, .08); break;
      case 'rengés': for (let i = 0; i < 3; i++) later(i * .45, () => { if (!e.dead) { wave(e.x, e.y, 380, 260, dm, '140,200,90', 16); sandWave(e, 16, 150, S.t + i, '120,200,90'); G.shake = 10 * G.d; } }); Sfx.boom(); break;
      // Ladder Mester: létrarács, alakzat, söprő fok, sorozat
      case 'racs': grid(mad > 1 ? 5 : 4, 105, 1, dm * 1.2); later(1.2, () => { if (!e.dead) wave(e.x, e.y, 360, 260, dm, '255,210,90', 14); }); banner('LÉTRARÁCS!', 1.1, '#ffd27a'); break;
      case 'alakzat': for (let w = 0; w < 2; w++) later(w * .6, () => { if (!e.dead) for (let i = 0; i < 5; i++) shotAt(e, Math.atan2(P.y - e.y, P.x - e.x) + (i - 2) * .3, 240, dm, '255,210,90'); }); for (let i = 0; i < 13; i++) spawn('letraor', e.x - P.x + Math.cos(a + Math.PI / 2) * (i - 4) * 28, e.y - P.y + Math.sin(a + Math.PI / 2) * (i - 4) * 28); break;
      case 'sopres': sweep(e, a - 1.5, 3, 14, 600, 18, dm * 1.2); later(.4, () => { if (!e.dead) sweep(e, a + 1.5, -3, 14, 600, 18, dm * 1.2); }); Sfx.blip(220, .9, 'sawtooth', .05, 1.4); break;
      case 'sorozat': spiral(e, 18, 4, 190, dm * .8, '255,190,80', .3, .07); for (let w = 0; w < 5; w++) later(w * .22, () => { if (!e.dead) { const b = Math.atan2(P.y - e.y, P.x - e.x); for (let i = -2; i <= 2; i++) shotAt(e, b + i * .13, 260, dm, '255,210,90'); } }); break;
      // DLC – Ködkirálynő
      case 'kodfal': homing(e, 7 + (mad > 1 ? 3 : 0), 120, dm, '170,225,255', 1.5); later(.5, () => { if (!e.dead) wave(e.x, e.y, 360, 240, dm, '170,225,255', 14); }); banner('KÖDFAL!', 1.1, '#bfe8ff'); break;
      case 'tukorkep': { part(e.x, e.y, 18, '170,225,255', 160); const b = Math.random() * TAU; e.x = P.x + Math.cos(b) * 230; e.y = P.y + Math.sin(b) * 230; part(e.x, e.y, 18, '170,225,255', 160); for (let i = 1; i < 4; i++) { const q = spawn('lidercfeny', Math.cos(b + i * TAU / 4) * 230, Math.sin(b + i * TAU / 4) * 230); q.life = 7; } Sfx.blip(900, .2, 'sine', .05, .4); break; }
      case 'lidercspiral': spiral(e, 30, 3, 150, dm * .8, '140,215,255', .2, .05); later(.25, () => { if (!e.dead) spiral(e, 30, 3, 150, dm * .8, '230,245,255', -.2, .05); }); break;
      case 'fagylehelet': sweep(e, a - 1.1, 2.2, 12, 620, 22, dm * 1.2); later(.7, () => { if (!e.dead) rain(6, 200, 46, 1, dm * 1.1, .08); }); break;
      // DLC – Mordak, a Sósárkány
      case 'solehelet': sweep(e, a - .9, 1.8, 10, 680, 30, dm * 1.3, .65); later(.5, () => { if (!e.dead) for (let i = -4; i <= 4; i++) shotAt(e, Math.atan2(P.y - e.y, P.x - e.x) + i * .12, 250, dm, '230,245,255'); }); banner('SÓLEHELET!', 1.1, '#e8f4ff'); break;
      case 'kristalyeso': rain(14, 260, 50, 1.05, dm * 1.2, .07); later(.8, () => { if (!e.dead) cage(P.x, P.y, 8, 130, 40, 1, dm); }); break;
      case 'farokcsapas': for (let i = 0; i < 3; i++) later(i * .4, () => { if (!e.dead) { wave(e.x, e.y, 420, 300, dm, '220,235,245', 16); G.shake = 10 * G.d; } }); Sfx.boom(); break;
      case 'zuhanas': e.combo = mad > 1 ? 2 : 1; e.wind = { a, t: .7 }; S.warns.push({ line: 1, x: e.x, y: e.y, a, L: e.sp * 4.6 * .6 + 40, w: e.r * .9, t: 0, d: .7, dmg: 0 }); Sfx.blip(240, .6, 'sawtooth', .06, 1.4); break;
      // DLC – Csontleviatán
      case 'arhullam': for (let i = 0; i < 3; i++) later(i * .5, () => { if (!e.dead) { wave(e.x, e.y, 400, 250, dm * .8, '90,200,180', 14, i === 1 ? 520 : 0); const b = Math.atan2(P.y - e.y, P.x - e.x); for (let j = -2; j <= 2; j++) shotAt(e, b + j * .2, 230, dm * .8, '120,230,210'); } }); break;
      case 'orveny': S.warns.push({ x: P.x, y: P.y, R: 90, t: 0, d: 1.6, dmg: dm * 1.5, sink: 1 }); later(.9, () => { if (!e.dead) S.warns.push({ x: S.P.x, y: S.P.y, R: 70, t: 0, d: 1.2, dmg: dm * 1.3, sink: 1 }); }); banner('ÖRVÉNY!', 1.1, '#7ef0d8'); break;
      case 'csontzapor': spiral(e, 28, 5, 165, dm * .8, '240,232,208', .17, .055); break;
      case 'alamerul': { const wx = P.x, wy = P.y; part(e.x, e.y, 20, '90,200,180', 180); S.warns.push({ x: wx, y: wy, R: 84, t: 0, d: .95, dmg: dm * 1.4 }); later(.95, () => { if (!e.dead) { e.x = wx; e.y = wy; part(e.x, e.y, 20, '90,200,180', 200); sandWave(e, 18, 170, S.t, '120,230,210'); G.shake = 10 * G.d; } }); break; }
      // DLC – Vas Inkvizítor
      case 'maglya': for (let i = 0; i < 10; i++) { const b = i / 10 * TAU; S.fires.push({ x: P.x + Math.cos(b) * 170, y: P.y + Math.sin(b) * 170, r: 34, l: 6, m: 6 }); } later(.6, () => { if (!e.dead) rain(5, 120, 44, 1, dm * 1.2, .1); }); banner('MÁGLYA!', 1.1, '#ff8a3a'); break;
      case 'lancsopres': sweep(e, a - 1.6, 3.2, 14, 560, 20, dm * 1.2); later(.5, () => { if (!e.dead) sweep(e, a + 1.6, -3.2, 14, 560, 20, dm * 1.2); }); break;
      case 'itelet': grid(mad > 1 ? 5 : 4, 110, 1.05, dm * 1.2); banner('ÍTÉLET!', 1.1, '#ffd27a'); break;
      case 'keresztroham': e.combo = mad > 1 ? 3 : 2; e.wind = { a, t: .55 }; S.warns.push({ line: 1, x: e.x, y: e.y, a, L: e.sp * 4.6 * .6 + 40, w: e.r * .8, t: 0, d: .55, dmg: 0 }); Sfx.blip(320, .5, 'sawtooth', .05, 1.6); break;
      // Structured Text Boszorkány: kódspirál, követő átkok, rúnakör, teleport
      case 'kodspiral': spiral(e, 34, 2, 160, dm * .8, '190,110,255', .21, .05); later(.2, () => spiral(e, 34, 2, 160, dm * .8, '255,120,220', -.21, .05)); break;
      case 'atok': homing(e, 6 + (mad > 1 ? 3 : 0), 140, dm, '200,120,255', 1.9); Sfx.blip(700, .4, 'sine', .05, .5); break;
      case 'runakor': cage(P.x, P.y, 12, 150, 40, 1.2, dm * 1.2); later(.6, () => rain(5, 100, 46, 1, dm * 1.2)); break;
      case 'teleport': { const b = Math.random() * TAU; part(e.x, e.y, 18, '170,90,220', 160); e.x = P.x + Math.cos(b) * 210; e.y = P.y + Math.sin(b) * 210; part(e.x, e.y, 18, '170,90,220', 160); Sfx.blip(900, .2, 'sine', .05, .4);
        later(.3, () => { if (!e.dead) { const c = Math.atan2(P.y - e.y, P.x - e.x); for (let i = 0; i < 11; i++) shotAt(e, c + (i - 5) * .14, 210, dm, '190,110,255'); } }); break; }
    }
    if (d < e.r + 10 && P.inv <= 0) hitPlayer(G, e);
  }
  const BPAT = { watchdog: ['roham', 'ugatas', 'pajzs', 'ketrec'], kiraly: ['tuskespiral', 'toviskert', 'rengés', 'tuskeeso'], ladder: ['racs', 'sorozat', 'alakzat', 'sopres'], boszi: ['kodspiral', 'teleport', 'atok', 'runakor'] };
  const BCD = { watchdog: 2.8, kiraly: 2.6, ladder: 2.3, boszi: 2.8, kodkiralyno: 2.7, mordak: 2.9, leviatan: 2.7, inkvizitor: 2.6 };
  Object.assign(BPAT, { kodkiralyno: ['kodfal', 'lidercspiral', 'tukorkep', 'fagylehelet'], mordak: ['solehelet', 'farokcsapas', 'kristalyeso', 'zuhanas'], leviatan: ['arhullam', 'csontzapor', 'orveny', 'alamerul'], inkvizitor: ['keresztroham', 'maglya', 'lancsopres', 'itelet'] });
  /* látványos támadás-építőkockák: késleltetett sor, spirál, lökéshullám, követő gömb, ketrec, eső, rács, söprés */
  const later = (t, f) => S.bq.push({ t, f });
  function spiral(e, n, arms, sp, dmg, c, rot = .33, gap = .07) { e.spA = e.spA || 0; for (let i = 0; i < n; i++) later(i * gap, () => { if (e.dead) return; for (let a = 0; a < arms; a++) shotAt(e, e.spA + a * TAU / arms, sp, dmg, c); e.spA += rot; }); }
  const wave = (x, y, max, sp, dmg, c, w = 14, push = 0) => S.waves.push({ x, y, r: 12, max, sp, w, dmg, c, hit: 0, push });
  function homing(e, n, sp, dmg, c, turn = 1.7) { for (let i = 0; i < n && S.ep.length < 240; i++) { const a = i / n * TAU; S.ep.push({ x: e.x + Math.cos(a) * 30, y: e.y + Math.sin(a) * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 5, dmg, c, hm: turn, big: 1, pc: e.T.god ? 1 : 0 }); } }
  function cage(cx, cy, n, R, r, d, dmg) { for (let i = 0; i < n; i++) { const a = i / n * TAU; S.warns.push({ x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, R: r, t: -i * .04, d, dmg }); } }
  function rain(n, spread, r, d, dmg, gap = .1) { const P = S.P; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, R = i ? Math.random() * spread : 0; S.warns.push({ x: P.x + Math.cos(a) * R + (i ? 0 : P.vx || 0), y: P.y + Math.sin(a) * R, R: r, t: -i * gap, d, dmg }); } }
  function grid(n, gap, d, dmg, w = 18) { const P = S.P, L = 900; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap; S.warns.push({ line: 1, x: P.x - L / 2, y: P.y + o, a: 0, L, w, t: -i * .08, d, dmg }); S.warns.push({ line: 1, x: P.x + o, y: P.y - L / 2, a: Math.PI / 2, L, w, t: -i * .08 - .4, d, dmg }); } }
  function sweep(e, a0, span, steps, L, w, dmg, d = .55) { for (let i = 0; i <= steps; i++) later(i * .09, () => { if (!e.dead) S.warns.push({ line: 1, x: e.x, y: e.y, a: a0 + span * i / steps, L, w, t: 0, d, dmg }); }); }
  const shotAt = (e, a, sp, dmg, c) => { if (S.ep.length < 220) S.ep.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 3.4, dmg, c }); };
  function hurt(G, e, dmg, kx, ky, src) {
    if (e.dead || e.under || e.dsc > 0 || e.trans > 0 || e.hp <= 0) return; dmg *= S.st.dmg; if (e.wet > S.t) dmg *= 1.2; if (S.pf.includes('nyomas') && Math.random() < .12) dmg *= 2; if (src && (S.wf[src] || (UP[src] && UP[src].evo && S.wf[UP[src].from]))) dmg *= 1.3; const wm = msOf(src); if (wm.length) { if (wm.includes('crit') && Math.random() < .15) dmg *= 2; if (wm.includes('dmg')) dmg *= 1.35; if (wm.includes('knock')) { kx *= 2; ky *= 2; } if (wm.includes('boss') && e.T.boss) dmg *= 1.4;
      if (wm.includes('execute') && !e.T.boss && e.hp - dmg < e.mhp * .15) dmg = e.hp + 1; if (wm.includes('freeze')) { if (e.T.boss) e.slow = Math.max(e.slow, .5); else e.freeze = Math.max(e.freeze, .35); }
      if (wm.includes('wet')) e.wet = S.t + 2.5; if (wm.includes('heal')) S.P.hp = Math.min(S.P.mhp, S.P.hp + .25); }
    if (has('gcrit') && Math.random() < .1) dmg *= 2; if (has('gboss') && e.T.boss) dmg *= 1.25; if (has('gdmg')) dmg *= 1.1; if (has('gknock')) { kx *= 1.5; ky *= 1.5; } const sigH = S.fz && src && (src === S.sigK[0] || src === S.sigK[1]); if (sigH && S.fz === 'pisztoly') { dmg *= 1.35; kx *= 2; ky *= 2; } if (e.shield) dmg *= .02;
    if (e.type === 'szilard' && (src === 'zivatar' || src === 'gyogyforras')) dmg *= 1.25;
    e.hp -= dmg; if (!e.T.boss || e.flash < -.25) e.flash = .1; { const real = Math.min(dmg, dmg + e.hp); if (src) S.dmgBy[src] = (S.dmgBy[src] || 0) + real; S.dmgSec += real; if (e.T.boss) S.bossDmg += real; }
    if (!e.T.boss) { e.kx += kx; e.ky += ky; }
    if (sigH) fuseHit(G, e, dmg);
    if (wm.length && src !== 'mester') { if (wm.includes('burst') && Math.random() < .15) { S.rings.push({ x: e.x, y: e.y, R: 60, l: 1, c: '255,170,60' }); near(e.x, e.y, 60, o => hurt(G, o, dmg * .6, 0, 0, 'mester')); }
      if (wm.includes('chain') && Math.random() < .2) { let b = null, bd = 150 * 150; near(e.x, e.y, 150, (o, dx, dy) => { const q = dx * dx + dy * dy; if (o !== e && q < bd) { bd = q; b = o; } }); if (b) { S.bolts.push({ x1: e.x, y1: e.y, x2: b.x, y2: b.y, l: .2, s: Math.random() * 99 }); hurt(G, b, dmg * .7, 0, 0, 'mester'); } } }
    if (S.nums.length < 28) S.nums.push({ x: e.x + (Math.random() - .5) * 10, y: e.y - e.r, v: Math.max(1, Math.round(dmg)), l: .6 });
    if (e.hp > 0) return;
    if (e.T.god && !e.p2) return godPhase2(G, e);
    if (e.type === 'szilard') return szPhase2(G, e);
    e.dead = 1; S.kills++; bestKill(e.type); G.score += om(e.T.pt); S.dirty = 1; e.xpM = wm.includes('xp') ? 2 : 1;
    if (wm.includes('gold') && Math.random() < .03) S.gems.push({ k: 'g', x: e.x, y: e.y - 6, v: 1 });
    if (has('reset') && Math.random() < .01) { for (const k in S.wt) S.wt[k] = 0; part(S.P.x, S.P.y, 12, '255,210,63', 140); }
    if (has('killheal') && Math.random() < .03) S.P.hp = Math.min(S.P.mhp, S.P.hp + 3);
    part(e.x, e.y, e.T.boss ? 30 : 5, FCOL[e.T.f] || '207,174,116', 150);
    if (e.T.god) return godDeath(G, e);
    if (e.type === 'szilard2') return szDeath(G, e);
    if (e.T.boss) { goldPile(e.x, e.y, 10 + S.bossN * 4); S.gems.push({ k: 'c', x: e.x, y: e.y, v: 0, boss: 1 }); Sfx.boom(); G.shake = 14 * G.d; if (S.bossE === e) { S.bossE = null; S.bossCD = 30; } S.bossN++; bossKill(e.type); banner(e.T.n.toUpperCase() + ' LEGYŐZVE!', 2.6, '#7ef0a4'); if (DLC) dlcBossDead(G); }
    else { S.gems.push({ k: 'x', x: e.x, y: e.y, v: e.T.xp * e.xpM }); if (Math.random() < (e.T.hp >= 52 ? .012 : .004) * S.st.luck) S.gems.push({ k: 'g', x: e.x, y: e.y - 6, v: 1 }); const r = Math.random(), lk = S.st.luck; if (r < .005 * lk) S.gems.push({ k: 'h', x: e.x + 8, y: e.y, v: 0 }); else if (r < .0145 * lk) S.gems.push({ k: 'm', x: e.x - 8, y: e.y, v: 0 }); }
    if (e.T.burst) { S.fires.push({ x: e.x, y: e.y, r: 34, l: 3.5, m: 3.5 }); part(e.x, e.y, 8, '255,170,60', 150); }
    if (e.T.ai === 'split') for (let i = 0; i < (e.T.into ? 3 : 2); i++) spawn(e.T.into || 'pioca', e.x - S.P.x + rnd(-14, 14), e.y - S.P.y + rnd(-14, 14), .5);
    if (S.gems.length > 340) { const o = S.gems.findIndex(q => q.k === 'x' && !q.pull); if (o >= 0) { const v = S.gems[o].v; S.gems.splice(o, 1); const n = S.gems.find(q => q.k === 'x' && !q.pull); if (n) n.v += v; } }
    if (S.t - S.sndT > .07) { S.sndT = S.t; Sfx.blip(260 + Math.random() * 180, .05, 'triangle', .035, .6); }
  }
  function hitPlayer(G, e, dm, pc) {
    const P = S.P; let hd = Math.max(1, (dm != null ? dm : e.T.dmg) * (1 + S.t / GM / 26.7) * (S.ph === 'wrath' ? 1.3 + S.wk * .5 : S.ph === 'god' ? 1.2 : 1) - (pc ? 0 : S.st.armor));
    hd *= 1 - Math.min(.4, .05 * lv('sisak')); if (e && e.T.boss && (S.pf || []).includes('sisak')) hd *= .8; if (!e) hd *= 1 - Math.min(.45, .08 * lv('kopeny') + .2 * ((S.pf || []).includes('kopeny') ? 1 : 0));
    if (e && S.ch === 'kk' && !e.dead) hurt(G, e, 14 + P.lvl, 0, 0, 'tuskeszor');
    if (e && lv('tuskevert') && !e.dead) hurt(G, e, 8 * lv('tuskevert') * ((S.pf || []).includes('tuskevert') ? 2 : 1), 0, 0, 'tuskevert'); P.shT = S.t; if (e && S.pf.includes('kesztyu') && !e.dead) hurt(G, e, 30, 0, 0, 'fuzio'); if (e && has('thorns') && !e.dead) hurt(G, e, 25, 0, 0, 'mester');
    if (has('dodge') && Math.random() < .1) { P.inv = .3; G.float(G.W / 2, G.H / 2 - 40 * G.d, 'KITÉRÉS'); return; } if (has('cap')) hd = Math.min(hd, P.mhp * .35);
    if (pc) { P.sh = Math.max(0, P.sh - hd * .5); G.float(G.W / 2, G.H / 2 - 40 * G.d, 'ÁTÜTÉS!'); } else if (P.sh > 0) { const a = Math.min(P.sh, hd); P.sh -= a; hd -= a; part(P.x, P.y, 6, '120,200,255', 120, .35); if (P.sh <= 0 && has('shnova')) { S.rings.push({ x: P.x, y: P.y, R: 170, l: 1, w: 1, c: '120,200,255' }); near(P.x, P.y, 170, (o, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, o, 40, dx / d * 300, dy / d * 300, 'mester'); }); } if (hd <= 0) { P.inv = .45; Sfx.blip(900, .08, 'sine', .04, .6); return; } }
    P.hp -= hd; P.inv = has('inv') ? .9 : .6; G.shake = 10 * G.d; Sfx.hit(); if (navigator.vibrate) navigator.vibrate(40);
    part(P.x, P.y, 8, '255,90,77', 120, .4);
    if (P.hp <= 0 && S.rev > 0) { S.rev--; P.hp = P.mhp * .5; P.inv = 3; S.flash = .5; banner('FORRÁSVÍZ: FELTÁMADTÁL!', 2.6, '#6cc6ff'); S.rings.push({ x: P.x, y: P.y, R: 260, l: 1, w: 1 });
      near(P.x, P.y, 260, (o, dx, dy) => { const d = Math.hypot(dx, dy) || 1; if (!o.T.boss) { o.kx += dx / d * 600; o.ky += dy / d * 600; } }); for (const o of S.ep) o.dead = 1; Sfx.perfect(); return; }
    if (P.hp <= 0) { P.hp = 0; me.overTitle = (S.ph === 'god' ? 'AZ ISTEN GYŐZÖTT · ' : 'KISZÁRADTÁL · ') + fmtT(S.t); G.end(); }
  }
  function enemies(G, dt) {
    const P = S.P, kd = Math.pow(.002, dt), hot = (S.heat > 0 || S.szRage ? 1.35 : 1) * (S.ph === 'wrath' ? 1.2 + S.wk * .25 : 1);
    for (const e of S.en) {
      e.flash -= dt;
      if (e.type === 'fereg') { wormAI(G, e, dt); continue; }
      if (e.type === 'szilard') { szAI(G, e, dt); continue; }
      if (e.type === 'szilard2') { sz2AI(G, e, dt); continue; }
      if (e.T.god) { godAI(G, e, dt); continue; }
      if (e.T.boss) { bossAI(G, e, dt); continue; }
      const dx = P.x - e.x, dy = P.y - e.y, dd = Math.hypot(dx, dy) || 1;
      if (e.life != null && (e.life -= dt) <= 0) { e.dead = 1; part(e.x, e.y, 5, FCOL[e.T.f], 80); continue; }
      if (Math.abs(dx) > V.hw * 2 + 220 || Math.abs(dy) > V.hh * 2 + 220) { if (!e.T.sp) { e.dead = 1; continue; } const p = edge(); e.x = P.x + p[0]; e.y = P.y + p[1]; continue; }
      if (e.air > 0) { e.air -= dt; continue; }
      if (e.freeze > 0) { e.freeze -= dt; e.kx *= kd; e.ky *= kd; continue; }
      const ai = e.T.ai, v = e.sp * (e.slow > 0 ? .5 : 1) * hot; e.slow -= dt; e.at -= dt;
      let mx = dx / dd * v, my = dy / dd * v;
      if (ai === 'wobble') { const w = Math.sin(S.t * (e.T.flap ? 7 : 4.5) + e.ph) * v * (e.T.flap ? .45 : .9); mx += -dy / dd * w; my += dx / dd * w; }
      else if (ai === 'flank' && dd > 110) { const o = e.side * Math.min(1, (dd - 110) / 260) * 1.1, c = Math.cos(o), sn = Math.sin(o); mx = (dx * c - dy * sn) / dd * v; my = (dx * sn + dy * c) / dd * v; }
      else if (ai === 'ranged') { const keep = 250; if (dd < keep - 50) { mx = -mx * .7; my = -my * .7; } else if (dd < keep + 30) { mx = -dy / dd * v * .4 * e.side; my = dx / dd * v * .4 * e.side; }
        if (e.at <= 0 && dd < 520) { e.at = 3.6 + Math.random() * 1.5; shotAt(e, Math.atan2(dy, dx), 190, e.T.dmg, e.T.f === 'halo' ? '190,110,255' : e.T.f === 'varos' ? '255,200,120' : null); } }
      else if (ai === 'charge') { if (!e.chg) e.chg = { st: 'walk' }; const c = e.chg;
        if (c.st === 'walk' && dd < 260 && e.at <= 0) { c.st = 'wind'; c.t = .5; c.a = Math.atan2(dy, dx); }
        if (c.st === 'wind') { mx = my = 0; if ((c.t -= dt) <= 0) { c.st = 'dash'; c.t = .55; } }
        else if (c.st === 'dash') { mx = Math.cos(c.a) * v * 3.2; my = Math.sin(c.a) * v * 3.2; if ((c.t -= dt) <= 0) { c.st = 'walk'; e.at = 2.5; } } }
      else if (ai === 'summon') { if (dd < 220) { mx = -mx * .5; my = -my * .5; } if (e.at <= 0 && dd < 520 && S.en.length < 320) { e.at = 7; for (let i = 0; i < 2; i++) spawn(e.T.sum || 'ghoul', e.x - P.x + rnd(-30, 30), e.y - P.y + rnd(-30, 30), .7); part(e.x, e.y, 8, '170,90,220', 90); } }
      else if (ai === 'heal') { if (e.at <= 0) { e.at = 3; near(e.x, e.y, 120, o => { if (o !== e && !o.T.boss) o.hp = Math.min(o.mhp, o.hp + o.mhp * .15); }); part(e.x, e.y, 8, '120,230,120', 110); } }
      else if (ai === 'tele') { if (e.at <= 0 && dd < 600) { e.at = 4 + Math.random() * 2; part(e.x, e.y, 10, '150,90,170', 120); const b = Math.random() * TAU, R = 120 + Math.random() * 70; e.x = P.x + Math.cos(b) * R; e.y = P.y + Math.sin(b) * R; part(e.x, e.y, 10, '150,90,170', 120); } }
      e.x += (mx + e.kx) * dt; e.y += (my + e.ky) * dt; e.kx *= kd; e.ky *= kd;
      if (dd < e.r + 10 && P.inv <= 0 && G.running) hitPlayer(G, e);
    }
    // ne csússzanak egymásba
    const f = Math.min(1, dt * 10);
    for (const l of GR.values()) { const n = Math.min(l.length, 8); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = l[i], b = l[j]; if (a.T.boss || b.T.boss) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, q = (a.r + b.r) * .85; if (d2 < q * q && d2 > .01) { const d = Math.sqrt(d2), p = (q - d) / d * .5 * f; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; } } }
    // ellenséges lövedékek (homokhullám)
    for (const p of S.ep) { if (p.bm) { p.bt = (p.bt || 0) + dt; if (p.bt > .85 && p.own && !p.own.dead) { const sp = Math.hypot(p.vx, p.vy) || 300, dx = p.own.x - p.x, dy = p.own.y - p.y, dd = Math.hypot(dx, dy) || 1; p.vx += (dx / dd * sp - p.vx) * Math.min(1, dt * 4); p.vy += (dy / dd * sp - p.vy) * Math.min(1, dt * 4); if (dd < 30) p.dead = 1; } }
      if (p.hm) { const sp = Math.hypot(p.vx, p.vy), cur = Math.atan2(p.vy, p.vx); let da = Math.atan2(P.y - p.y, P.x - p.x) - cur; da = Math.atan2(Math.sin(da), Math.cos(da)); const na = cur + clamp(da, -p.hm * dt, p.hm * dt); p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp; }
      p.x += p.vx * dt; p.y += p.vy * dt; if ((p.l -= dt) <= 0) { p.dead = 1; continue; }
      if (P.inv <= 0 && Math.abs(p.x - P.x) < 13 && Math.abs(p.y - P.y) < 13 && G.running) { p.dead = 1; hitPlayer(G, null, p.dmg, p.pc); } }
  }
  /* homokféreg: a föld alatt közelít, figyelmeztető kör után feltör, aztán sebezhetően kint marad */
  function wormAI(G, e, dt) {
    const P = S.P; e.stT -= dt;
    if (e.st === 'under') { e.under = 1; const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * e.sp * dt; e.y += dy / d * e.sp * dt;
      if ((S.t * 20 | 0) % 2 === 0 && S.pt.length < 150) part(e.x, e.y, 1, '160,125,80', 40, .5);
      if (e.stT <= 0 || d < 30) { e.st = 'warn'; e.stT = .75; e.wx = P.x; e.wy = P.y; Sfx.blip(220, .3, 'sawtooth', .05, .6); } }
    else if (e.st === 'warn') { if (e.stT <= 0) { e.st = 'up'; e.stT = 2.4; e.under = 0; e.x = e.wx; e.y = e.wy; G.shake = 12 * G.d; Sfx.boom(); part(e.x, e.y, 26, '207,174,116', 240, .6); wave(e.x, e.y, 300, 280, e.T.dmg * .6, '220,180,120', 16); sandWave(e, 20, 170, S.t); e.spit = .6; e.surf = (e.surf || 0) + 1; if (e.surf % 3 === 0) rain(8, 220, 48, 1.1, e.T.dmg * .8, .1);
        if (Math.hypot(P.x - e.x, P.y - e.y) < 58 && P.inv <= 0) hitPlayer(G, e); } }
    else { e.under = 0; if ((e.spit -= dt) <= 0) { e.spit = .7; const b = Math.atan2(P.y - e.y, P.x - e.x); for (let i = -2; i <= 2; i++) shotAt(e, b + i * .2, 230, e.T.dmg * .6, '230,190,120'); }
      if (Math.hypot(P.x - e.x, P.y - e.y) < e.r + 10 && P.inv <= 0) hitPlayer(G, e, e.T.dmg * .6); if (e.stT <= 0) { e.st = 'under'; e.stT = 2.4; part(e.x, e.y, 14, '207,174,116', 160); } }
  }

  /* ---------- Szikkadt Szilárd ---------- */
  function szSpawn(G) {
    const back = S.szN > 0, e = spawn('szilard', ...edge(), 1 + S.szN * .7); S.bossE = e; scaleBoss(e, 130); e.wT = 2.5; e.sumT = 5; e.ph2 = 0; e.st = 'walk'; e.stT = 0; S.szE = e;
    banner(back ? 'SZIKKADT SZILÁRD VISSZATÉRT!' : 'SZIKKADT SZILÁRD!', 3.4); G.shake = 12 * G.d;
    [196, 185, 147, 110].forEach((f, i) => setTimeout(() => Sfx.blip(f, .38, 'sawtooth', .07, .8), i * 230)); setTimeout(() => Sfx.boom(), 950);
    S.say = { t: back ? 'Azt hitted, végeztél velem?' : 'Végre személyesen! Kiszárítalak!', l: 3 };
  }
  function sandWave(e, n, sp, off = 0, c) { for (let i = 0; i < n && S.ep.length < 220; i++) { const a = off + i / n * TAU; S.ep.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 3.2, dmg: e.T.god ? 18 : 10 + S.bossN, c }); } Sfx.noise(.35, .14, 700); }
  function szAI(G, e, dt) {
    const P = S.P, k = e.hp / e.mhp, np = k > .8 ? 1 : k > .6 ? 2 : k > .4 ? 3 : k > .2 ? 4 : 5, ph = np === 1 ? 1 : np === 2 ? 2 : 3, dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (np !== e.np) { const old = e.np; e.np = np; if (old) { wave(e.x, e.y, 420, 320, 20, '255,140,60', 18); G.shake = 16 * G.d; Sfx.boom(); }
      if (np === 4) { S.say = { t: 'NAPKITÖRÉS! ÉGJ VELEM!', l: 2.6 }; banner('IV. FÁZIS · NAPKITÖRÉS', 2.6, '#ff7a2a'); }
      if (np === 5) { S.say = { t: 'ÉN VAGYOK AZ ASZÁLY SZÍVE!', l: 3 }; banner('V. FÁZIS · AZ ASZÁLY SZÍVE', 3, '#ff3a2a'); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; S.fires.push({ x: P.x + Math.cos(a) * 260, y: P.y + Math.sin(a) * 260, r: 40, l: 14, m: 14 }); } } }
    if (np >= 3 && (e.flT = (e.flT || 0) - dt) <= 0 && !e.under) { e.flT = np >= 5 ? .09 : np >= 4 ? .12 : .16; S.fires.push({ x: e.x + rnd(-8, 8), y: e.y + e.r * .6, r: np >= 5 ? 46 : np >= 4 ? 36 : 28, l: np >= 5 ? 5 : 3.5, m: np >= 5 ? 5 : 3.5 }); }
    if (np >= 4 && (e.yT = (e.yT ?? 3) - dt) <= 0 && !e.under) { e.yT = np >= 5 ? 3.2 : 4.4; const q = (e.yq = (e.yq || 0) + 1) % 3, b = Math.atan2(dy, dx);
      if (q === 0) { // izzó roham: a nyomában lángcsík
        S.warns.push({ line: 1, x: e.x, y: e.y, a: b, L: 380, w: 26, t: 0, d: .6, dmg: 26 }); later(.6, () => { if (e.dead) return; for (let i = 0; i <= 10; i++) S.fires.push({ x: e.x + Math.cos(b) * 38 * i, y: e.y + Math.sin(b) * 38 * i, r: 34, l: 4, m: 4 }); e.x += Math.cos(b) * 380; e.y += Math.sin(b) * 380; G.shake = 10 * G.d; Sfx.noise(.3, .12, 700); }); }
      else if (q === 1) { cage(P.x, P.y, 14, 150, 44, 1.1, 26); later(.6, () => { if (!e.dead) spiral(e, 24, 6, 170, 14, '255,120,50', .16, .05); }); S.say = { t: 'Nincs hová futnod.', l: 1.6 }; }
      else { for (let w = 0; w < (np >= 5 ? 4 : 3); w++) later(w * .4, () => { if (!e.dead) { wave(e.x, e.y, 460, 280, 20, '255,170,60', 16); rain(5, 260, 50, 1, 22, .06); } }); banner('NAPKITÖRÉS!', 1.1, '#ffb040'); } }
    if (ph !== e.ph2) { e.ph2 = ph;
      if (ph === 2) { S.say = { t: 'A föld az enyém!', l: 2.5 }; e.st = 'under'; e.stT = 1; }
      if (ph === 3) { e.under = 0; e.st = 'walk'; S.szRage = 1; S.say = { t: 'ELÉG! HŐHULLÁM!', l: 2.5 }; banner('HŐHULLÁM!', 2.4); Sfx.blip(240, .8, 'sawtooth', .07, .3); } }
    if (Math.abs(dx) > V.hw * 2 + 260 || Math.abs(dy) > V.hh * 2 + 260) { const p = edge(); e.x = P.x + p[0]; e.y = P.y + p[1]; }
    e.wT -= dt; e.sumT -= dt; if (e.slow > 0) e.slow -= dt;
    if (ph === 2) { S.dry = .4;
      if (e.st === 'under') { e.under = 1; e.x += dx / d * 170 * dt; e.y += dy / d * 170 * dt; if ((e.stT -= dt) <= 0) { e.st = 'warn'; e.stT = .9; e.wx = P.x; e.wy = P.y; Sfx.blip(180, .4, 'sawtooth', .06, .6); } return; }
      if (e.st === 'warn') { e.under = 1; if ((e.stT -= dt) <= 0) { e.st = 'up'; e.stT = 2.6; e.under = 0; e.x = e.wx; e.y = e.wy; G.shake = 12 * G.d; Sfx.boom(); part(e.x, e.y, 26, '207,174,116', 240, .6);
          if (Math.hypot(P.x - e.x, P.y - e.y) < 62 && P.inv <= 0) hitPlayer(G, e, 28); e.wT = .6; } return; }
      e.under = 0; if (e.wT <= 0) { e.wT = 1.3; sandWave(e, 18, 160, S.t); } if ((e.stT -= dt) <= 0) { e.st = 'under'; e.stT = 1.2; part(e.x, e.y, 16, '207,174,116', 160); }
    } else { e.under = 0; const sp = (ph === 3 ? 92 + ((e.np || 3) - 3) * 14 : e.sp) * (e.slow > 0 ? .6 : 1);
      if (d > 120 || ph === 3) { e.x += dx / d * sp * dt; e.y += dy / d * sp * dt; }
      if (e.wT <= 0) { e.wT = ph === 3 ? 1.9 : 3.2; sandWave(e, ph === 3 ? 22 : 16, ph === 3 ? 185 : 150, S.t * .7); }
      if ((e.xT = (e.xT ?? 4) - dt) <= 0) { e.xT = [4.5, 4.2, 3.2, 2.7, 2.2][(e.np || 1) - 1]; const q = (e.xq = (e.xq || 0) + 1) % 4, b = Math.atan2(dy, dx);
        if (q === 0) { homing(e, ph === 3 ? 8 : 5, 130, 16, '230,90,60', 1.6); S.say = { t: 'A szárazság megtalál.', l: 1.8 }; }
        else if (q === 1) sweep(e, b - 1.4, 2.8, 14, 560, 18, 20);
        else if (q === 2) { rain(10, 220, 54, 1.05, 22); banner('HOMOKOSZLOPOK!', 1.1, '#e8b656'); }
        else spiral(e, 30, 4, 150, 12, '216,185,138', .19, .06); }
      if (e.sumT <= 0) { e.sumT = ph === 3 ? 5 : 6.5; for (let i = 0; i < ((e.np || 1) >= 5 ? 7 : 4); i++) { const a = i / 4 * TAU + S.t; spawn('arnyfarkas', e.x - P.x + Math.cos(a) * 60, e.y - P.y + Math.sin(a) * 60); } } }
    if (d < e.r + 10 && P.inv <= 0 && !e.under) hitPlayer(G, e);
  }
  /* Szilárd 2. fázisa: A Porvihar */
  function szPhase2(G, e) { e.p2 = 1; e.type = 'szilard2'; e.T = ET.szilard2; e.mhp = ET.szilard2.hp; scaleBoss(e, 110); e.trans = 3; e.under = 0; e.r = ET.szilard2.r; e.sp = ET.szilard2.sp; e.at = 4; S.szRage = 0;
    for (const o of S.ep) o.dead = 1; S.warns = []; S.waves = []; S.fires = []; for (const o of S.en) if (!o.T.boss && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 420) { o.dead = 1; part(o.x, o.y, 3, '216,185,138', 120); }
    banner('A CSUKLYA SZÉTSZAKADT…', 2, '#e8b656'); later(1.5, () => banner('SZIKKADT SZILÁRD, A PORVIHAR', 3.6, '#ff5a2a')); S.say = { t: 'MOST MEGISMERED A PORT!', l: 3 };
    for (let i = 0; i < 5; i++) later(i * .45, () => { S.rings.push({ x: e.x, y: e.y, R: 100 + i * 60, l: 1, w: 1, c: i % 2 ? '255,90,40' : '216,185,138' }); G.shake = 16 * G.d; Sfx.boom(); });
    [146, 130, 110, 98].forEach((f, i) => setTimeout(() => Sfx.blip(f, .7, 'sawtooth', .08, .6), i * 380)); }
  function sz2AI(G, e, dt) {
    const P = S.P, dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, k = e.hp / e.mhp, mad = k < .35 ? 1.35 : 1;
    if (e.trans > 0) { e.trans -= dt; if ((S.t * 10 | 0) % 2 === 0) part(e.x + rnd(-50, 50), e.y + rnd(-60, 30), 2, '216,185,138', 200, .6); return; }
    if (Math.abs(dx) > V.hw * 2 + 260 || Math.abs(dy) > V.hh * 2 + 260) { const p = edge(); e.x = P.x + p[0]; e.y = P.y + p[1]; }
    if (e.slow > 0) e.slow -= dt;
    // porvihar-aura: maga felé húz, közelről csiszol
    if (d < 260 && !e.under) { const pull = (1 - d / 260) * 55 * mad; P.x -= dx / d * pull * dt; P.y -= dy / d * pull * dt; if (d < 95 && (e.auT = (e.auT || 0) - dt) <= 0 && P.inv <= 0) { e.auT = .6; hitPlayer(G, null, 10); } }
    if ((S.t * 30 | 0) % 3 === 0 && S.pt.length < 180) { const a = Math.random() * TAU, r = 60 + Math.random() * 60; part(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * .6, 1, '216,185,138', 60, .5); }
    if ((e.flT = (e.flT || 0) - dt) <= 0 && !e.under) { e.flT = .2; S.fires.push({ x: e.x + rnd(-10, 10), y: e.y + e.r * .5, r: 30, l: 3, m: 3 }); }
    // homoki tornádók
    for (const t2 of S.torns) { t2.l -= dt; const tx = P.x - t2.x, ty = P.y - t2.y, td = Math.hypot(tx, ty) || 1; t2.x += tx / td * t2.sp * dt + Math.sin(S.t * 3 + t2.s) * 40 * dt; t2.y += ty / td * t2.sp * dt + Math.cos(S.t * 3 + t2.s) * 40 * dt;
      if (td < 34 && P.inv <= 0 && G.running) { hitPlayer(G, null, 20); P.slowT = 1; } }
    S.torns = S.torns.filter(t2 => t2.l > 0);
    if (e.under) { e.x += dx / d * 220 * dt; e.y += dy / d * 220 * dt; return; }
    const sp = e.sp * mad * (e.slow > 0 ? .6 : 1); if (d > 140) { e.x += dx / d * sp * dt; e.y += dy / d * sp * dt; }
    if (d < e.r + 12 && P.inv <= 0) hitPlayer(G, e);
    if ((e.at -= dt) > 0) return;
    const a = Math.atan2(dy, dx), pt = ['homokkaszak', 'kutkovek', 'porvihar', 'gyokerek', 'szarazkut', 'homokkaszak', 'kutkovek'][e.q = ((e.q ?? -1) + 1) % 7], dm = 24;
    e.at = (pt === 'szarazkut' ? 4.2 : 3) / mad; G.shake = Math.max(G.shake || 0, 4 * G.d);
    if (pt === 'homokkaszak') { // két söprő homokkasza + két visszatérő pengehullám
      sweep(e, a - 1.6, 2.2, 10, 330, 24, dm); sweep(e, a + 1.6, -2.2, 10, 330, 24, dm);
      later(.5, () => { if (e.dead) return; for (const o of [-.5, .5]) { const b = Math.atan2(S.P.y - e.y, S.P.x - e.x) + o; S.ep.push({ x: e.x, y: e.y, vx: Math.cos(b) * 380, vy: Math.sin(b) * 380, l: 3, dmg: dm, c: '232,207,154', big: 1, bm: 1, own: e }); } Sfx.noise(.3, .12, 1600); });
      S.say = { t: 'Porpengék!', l: 1.2 }; }
    else if (pt === 'kutkovek') { // a lebegő kútkövek becsapódnak
      for (let i = 0; i < 6 + (mad > 1 ? 3 : 0); i++) later(i * .14, () => { if (e.dead) return; const b = Math.random() * TAU, R2 = i ? 30 + Math.random() * 150 : 0; S.warns.push({ x: S.P.x + Math.cos(b) * R2, y: S.P.y + Math.sin(b) * R2, R: 52, t: 0, d: .9, dmg: dm + 6, stone: 1 }); });
      banner('KÚTKÖVEK!', 1, '#c9c0b0'); }
    else if (pt === 'porvihar') { S.sandT = 6; for (let i = 0; i < (mad > 1 ? 4 : 3); i++) { const b = i / 3 * TAU + Math.random(); S.torns.push({ x: e.x + Math.cos(b) * 80, y: e.y + Math.sin(b) * 80, sp: 70 + i * 12, l: 9, s: Math.random() * 9 }); } banner('PORVIHAR!', 1.4, '#d8b98a'); S.say = { t: 'NEM LÁTSZ SEMMIT!', l: 1.6 }; }
    else if (pt === 'gyokerek') { // kiszáradt gyökerek törnek fel, megkötnek
      for (let r2 = 0; r2 < 8; r2++) { const b = a + r2 * TAU / 8; S.warns.push({ line: 1, x: e.x, y: e.y, a: b, L: 520, w: 18, t: -r2 * .05, d: .85, dmg: dm, root: 1 }); }
      later(1, () => { if (!e.dead) for (let r2 = 0; r2 < 8; r2++) { const b = a + Math.PI / 8 + r2 * TAU / 8; S.warns.push({ line: 1, x: e.x, y: e.y, a: b, L: 520, w: 18, t: 0, d: .8, dmg: dm, root: 1 }); } }); }
    else { // a száraz kút: alámerül, a játékos alatt hatalmas víznyelő, aztán feltör
      e.under = 1; S.warns.push({ x: P.x, y: P.y, R: 125, t: 0, d: 1.5, dmg: dm + 12, sink: 1 }); banner('A SZÁRAZ KÚT', 1.2, '#ff7a2a');
      later(1.5, () => { if (e.dead) return; const w = S.warns.find(q => q.sink) || {}; e.under = 0; e.x = w.x ?? S.P.x; e.y = w.y ?? S.P.y; wave(e.x, e.y, 420, 300, 22, '216,185,138', 18); spiral(e, 20, 5, 170, 14, '232,180,120', .2, .05); G.shake = 18 * G.d; Sfx.boom(); }); }
  }
  function szDeath(G, e) {
    S.fires = []; S.torns = []; S.sandT = 0; S.flw = [];
    S.szE = null; S.bossE = null; S.szN++; S.szKill = 1; S.szRage = 0; S.dry = 0; S.heat = 0; S.bossN++;
    G.score += om(5000); S.dirty = 1; G.float(G.W / 2, G.H / 2 - 60 * G.d, '+5000');
    banner('A KERT KIVIRÁGZOTT!', 4.2, '#7ef0a4'); S.melt = { x: e.x, y: e.y, l: 2.6 }; S.rainT = 12; S.green = 60; S.say = null; S.ph = 'bloom'; S.phT = 60;
    goldPile(e.x, e.y, 40); S.gems.push({ k: 'c', x: e.x - 22, y: e.y + 8, v: 0, dbl: 1, boss: 1 }, { k: 'c', x: e.x + 22, y: e.y + 8, v: 0, dbl: 1 });
    for (const o of S.ep) o.dead = 1; G.shake = 16 * G.d; Sfx.boom(); setTimeout(() => Sfx.perfect(), 300);
  }
  /* 2. fázis: ha az Isten mégis elesik, felszabadul a Napmag */
  function godPhase2(G, e) { e.p2 = 1; e.type = 'isten2'; e.T = ET.isten2; e.mhp = e.hp = ET.isten2.hp; e.trans = 3.4; e.shield = 0; e.shN = 0; e.at = 4.5; S.crystals = []; e.r = ET.isten2.r; e.sp = ET.isten2.sp;
    for (const o of S.ep) o.dead = 1; S.warns = []; S.waves = []; for (const o of S.en) if (!o.T.boss && !o.dead) { o.dead = 1; part(o.x, o.y, 3, '255,170,60', 120); }
    banner('A MASZK ELTÖRT…', 2.2, '#ffd23f'); later(1.6, () => banner('A NAPISTEN FELSZABADULT', 4, '#ff5a1a')); S.say = { t: 'AZT HITTED, EZ VOLT AZ ARCOM?', l: 3.2 };
    for (let i = 0; i < 6; i++) later(i * .4, () => { S.rings.push({ x: e.x, y: e.y, R: 120 + i * 70, l: 1, w: 1, c: i % 2 ? '255,240,200' : '255,110,30' }); G.shake = 20 * G.d; Sfx.boom(); });
    S.flash = .8; [82, 73, 65, 55].forEach((f, i) => setTimeout(() => Sfx.blip(f, .9, 'sawtooth', .09, .5), i * 420)); }
  function godDeath(G, e) {
    S.bossE = null; S.fires = []; S.gold += Math.round(150 * S.st.gold); store.set('aszb_gold', store.get('aszb_gold') + Math.round(150 * S.st.gold)); G.score += om(120000); S.dirty = 1; S.green = 30; S.rainT = 20; S.dry = 0; S.warns = []; for (const o of S.ep) o.dead = 1; for (const o of S.en) o.dead = 1;
    banner('AZ ASZÁLY VÉGET ÉRT!', 6, '#7ef0a4'); G.shake = 24 * G.d; Sfx.boom(); setTimeout(() => Sfx.perfect(), 400); part(e.x, e.y, 60, '255,220,140', 260, .9);
    me.overTitle = 'AZ ASZÁLY VÉGET ÉRT · ' + fmtT(S.t); G.win = true; S.ph = 'win'; setTimeout(() => { if (S && G.running) G.end(); }, 3500);
  }


  /* ---------- fegyverek ---------- */
  const SND = {
    sugar: () => Sfx.noise(.12, .035, 3200), rainbird: () => Sfx.blip(2300, .018, 'square', .014), kanna: () => Sfx.blip(420, .18, 'triangle', .035, 1.8),
    gejzirW: () => Sfx.blip(260, .08, 'sine', .03, 1.4), gejzir: () => { Sfx.noise(.38, .16, 650); Sfx.blip(170, .32, 'sine', .07, 2.4); }, jeg: () => Sfx.blip(1750, .07, 'triangle', .035, .5),
    heli: () => Sfx.blip(72, .06, 'sawtooth', .02, .8), cso: () => Sfx.blip(1200 + Math.random() * 400, .03, 'sine', .02, .6), zivatar: () => { Sfx.noise(.18, .22, 2400); Sfx.blip(70, .3, 'sawtooth', .07, .5); },
    gold: () => Sfx.blip(1320, .05, 'triangle', .025, 1.3), cube: () => Sfx.blip(980, .04, 'square', .02, .8), ak: () => Sfx.noise(.05, .06, 2600), pkm: () => Sfx.noise(.04, .05, 2000),
    vizagyu: () => { Sfx.noise(.12, .14, 900); Sfx.blip(140, .14, 'square', .05, .5); }, tuzolto: () => Sfx.noise(.28, .15, 1500)
  };
  let sndT = {};
  const snd = (k, gap = .08) => { if ((S.t - (sndT[k] || -9)) < gap) return; sndT[k] = S.t; SND[k](); };
  function ready(k, base, dt) { if (msOf(k).includes('cd')) base *= .8; S.wt[k] = (S.wt[k] || 0) - dt; if (S.wt[k] > 0) return false; S.wt[k] = Math.max(0, S.wt[k] + base * S.st.cd * (S.fz === 'rainbird' && (k === S.sigK[0]) ? .7 : 1) * (S.wf[k] ? .85 : 1)); return true; }
  const puddleR = () => { const L = lv('pocsolya'), E = lv('gyogyforras'); return (E ? 121 : L ? 52 + L * 9 : 0) * S.st.area * (S.dry > 0 ? .62 : 1); };
  function weapons(G, dt) {
    const lvW = k => Math.min(lv(k), UP[k] ? bmx(k) : MAXLV);
    const P = S.P, ar = S.st.area, du = S.st.dur, ex = S.st.extra; let L;
    // vízpisztoly / porszóró / vízágyú
    for (const k of ['pisztoly', 'por']) if ((L = lvW(k)) && ready(k, L >= 5 ? .5 : L >= 3 ? .68 : .72, dt)) {
      const e = nearest(Math.max(V.hw, V.hh) * .95);
      if (!e) S.wt[k] = .12;
      else { const a0 = Math.atan2(e.y - P.y, e.x - P.x), n = [1, 2, 2, 3, 3][L - 1] + ex;
        for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .15; S.pr.push({ x: P.x, y: P.y - 4, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, r: 6, dmg: 7 + L * 2, pierce: [1, 1, 2, 2, 3][L - 1], life: 1.1, hit: [], src: k, sand: k === 'por' }); }
        k === 'por' ? Sfx.noise(.07, .07, 1400) : Sfx.shoot(); }
    }
    if (lvW('vizagyu') && ready('vizagyu', .62, dt)) { const e = nearest(Math.max(V.hw, V.hh) * .95);
      if (!e) S.wt.vizagyu = .12; else { const a0 = Math.atan2(e.y - P.y, e.x - P.x), n = 2 + ex; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .2;
        S.pr.push({ x: P.x, y: P.y - 4, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 14, dmg: 46, pierce: 99, life: 1.3, hit: [], src: 'vizagyu', big: 1, kb: 1.1 }); } snd('vizagyu'); } }
    // szórófej / körforgó esőztető
    if ((L = lvW('szoro'))) {
      S.orb += dt * 2.8; const n = L + 1, R = (56 + L * 4) * ar;
      for (let i = 0; i < n; i++) { const a = S.orb + i / n * TAU, ox = P.x + Math.cos(a) * R, oy = P.y + Math.sin(a) * R;
        near(ox, oy, 9, e => { if (S.t < e.oT) return; e.oT = S.t + .5; hurt(G, e, 5 + L * 2, Math.cos(a) * 150, Math.sin(a) * 150, 'szoro'); }); }
    }
    if (lvW('korforgo')) { S.orb += dt * 2.8;
      for (const [R, s] of [[70 * ar, 1], [124 * ar, -1]]) for (let i = 0; i < 6; i++) { const a = s * S.orb * (s > 0 ? 1 : .8) + i / 6 * TAU, ox = P.x + Math.cos(a) * R, oy = P.y + Math.sin(a) * R;
        near(ox, oy, 12, e => { if (S.t < e.oT) return; e.oT = S.t + .4; hurt(G, e, 22, Math.cos(a) * 200, Math.sin(a) * 200, 'korforgo'); }); } }
    // slagostor / tűzoltócső
    if ((L = lvW('ostor')) && ready('ostor', [1.1, 1, .95, .85, .7][L - 1], dt)) {
      const len = [130, 150, 155, 175, 200][L - 1] * ar, hw = 24 * ar, tg = nearest(len + 80), a0 = tg ? Math.atan2(tg.y - P.y, tg.x - P.x) : (P.face > 0 ? 0 : Math.PI), dm = 16 + L * 7;
      const angs = L >= 5 ? [a0 - .5, a0, a0 + .5, a0 + Math.PI] : L >= 3 ? [a0, a0 + Math.PI] : [a0];
      angs.forEach((a, i) => later(i * .06, () => { const ca = Math.cos(a), sa = Math.sin(a), tx = P.x + ca * len, ty = P.y + sa * len; S.slashes.push({ x: P.x, y: P.y, a, len, l: .26 });
        near(P.x, P.y, len + 20, (e, dx, dy) => { const t2 = dx * ca + dy * sa; if (t2 > 0 && t2 < len + e.r && Math.abs(dx * sa - dy * ca) < hw + e.r) hurt(G, e, dm, ca * 200, sa * 200, 'ostor'); });
        // csattanás a slag végén
        S.rings.push({ x: tx, y: ty, R: (38 + L * 5) * ar, l: 1, c: '90,200,120' }); part(tx, ty, 8, '200,240,255', 170, .35);
        near(tx, ty, (38 + L * 5) * ar, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, dm * .9, dx / d * 260, dy / d * 260, 'ostor'); if (!e.T.boss) e.freeze = Math.max(e.freeze, .25); }); }));
      Sfx.blip(180, .12, 'sawtooth', .04, 2.5); setTimeout(() => Sfx.noise(.08, .12, 3200), 90);
    }
    if (lvW('tuzolto') && ready('tuzolto', .75, dt)) { const R = 200 * ar; S.rings.push({ x: P.x, y: P.y, R, l: 1, w: 1 });
      near(P.x, P.y, R, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, 55, dx / d * 300, dy / d * 300, 'tuzolto'); });
      S.tzA = (S.tzA || 0) + .2; for (let i = 0; i < 10; i++) { const a = S.tzA + i * TAU / 10; S.pr.push({ x: P.x, y: P.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 12, dmg: 30, pierce: 99, life: .8, hit: [], src: 'tuzolto', big: 1, kb: 1.5 }); } snd('tuzolto'); }
    // vízibomba / bombazápor
    if ((L = lvW('bomba')) && ready('bomba', 2.6, dt)) {
      for (let i = 0, n = [1, 1, 2, 2, 3][L - 1] + ex; i < n; i++) { const e = randEnemy(330); if (!e) { if (!i) S.wt.bomba = .3; break; }
        S.bombs.push({ x0: P.x, y0: P.y, tx: e.x + rnd(-10, 10), ty: e.y + rnd(-10, 10), t: -i * .12, R: (50 + L * 7) * ar, dmg: 12 + L * 5, src: 'bomba' }); }
    }
    if (lvW('bombazapor') && ready('bombazapor', 1.8, dt)) {
      for (let i = 0, n = 4 + ex; i < n; i++) { const e = randEnemy(360); if (!e) { if (!i) S.wt.bombazapor = .3; break; }
        S.bombs.push({ x0: P.x, y0: P.y, tx: e.x + rnd(-10, 10), ty: e.y + rnd(-10, 10), t: -i * .1, R: 95 * ar, dmg: 42, chain: 1, src: 'bombazapor' }); }
    }
    // esőfelhő / zivatar
    if ((L = lvW('felho')) && ready('felho', 4.2, dt)) {
      for (let i = 0, n = L >= 4 ? 2 : 1; i < n; i++) { const e = randEnemy(300), a = Math.random() * TAU;
        S.clouds.push({ x: e ? e.x : P.x + Math.cos(a) * 90, y: e ? e.y : P.y + Math.sin(a) * 90, R: (58 + L * 6) * ar, life: [2.5, 3, 3.5, 3.5, 4.5][L - 1] * du, l0: 0, tk: 0, dmg: 3 + L * 1.6, src: 'felho' }); }
    }
    if (lvW('zivatar') && ready('zivatar', 3.6, dt)) {
      for (let i = 0; i < 2; i++) { const e = randEnemy(300), a = Math.random() * TAU;
        S.clouds.push({ x: e ? e.x : P.x + Math.cos(a) * 90, y: e ? e.y : P.y + Math.sin(a) * 90, R: 110 * ar, life: 6 * du, l0: 0, tk: 0, dmg: 10, src: 'zivatar', storm: 1, bt: rnd(0, .5) }); }
    }
    // pocsolya / gyógyforrás
    if ((L = lvW('pocsolya') || lvW('gyogyforras')) && ready('pocsolya', .45, dt)) { const E = lvW('gyogyforras');
      near(P.x, P.y, puddleR(), (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, E ? 13 : 2 + L * 1.3, dx / d * 40, dy / d * 40, E ? 'gyogyforras' : 'pocsolya'); }); }
    if (lvW('gyogyforras')) P.hp = Math.min(P.mhp, P.hp + 2.5 * dt);
    // nagynyomású sugár / hidromonitor
    if (((L = lvW('sugar')) || lvW('hidromonitor')) && ready('sugar', .2, dt)) { const E = lvW('hidromonitor'), R = (E ? 340 : 240 + L * 14) * ar, n = E ? 3 : L >= 3 ? 2 : 1, dm = E ? 17 : 2.5 + L * 1.6, all = E || L >= 5, src = E ? 'hidromonitor' : 'sugar';
      const tg = nearestN(R, n); S.beams = [];
      for (const e of tg) { const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, x2 = all ? P.x + ux * R : e.x, y2 = all ? P.y + uy * R : e.y;
        S.beams.push({ x2, y2, w: E ? 1 : 0 });
        if (all) for (const o of S.en) { if (o.dead || o.under) continue; const px = o.x - P.x, py = o.y - P.y, t = px * ux + py * uy; if (t < 0 || t > R) continue; if (Math.abs(px * uy - py * ux) < o.r + (E ? 10 : 5)) hurt(G, o, dm, ux * 30, uy * 30, src); }
        else hurt(G, e, dm, ux * 20, uy * 20, src); }
      if (!tg.length) S.wt.sugar = .1; else snd('sugar', .3); }
    // rain bird / öntözőhíd
    if ((L = lvW('rainbird'))) { S.rbBase += dt * .45; const sw = [1.6, 2.2, 2.6, 3.4, 4.6][L - 1];
      if (ready('rainbird', .1, dt)) { S.rbA += .16 * S.rbDir; if (Math.abs(S.rbA) > sw / 2) { S.rbDir *= -1; S.rbA = clamp(S.rbA, -sw / 2, sw / 2); }
        const a = S.rbBase + S.rbA, R = (150 + L * 16) * ar, ca = Math.cos(a), sa = Math.sin(a); S.rbJet = a;
        near(P.x, P.y, R, (e, dx, dy) => { if (S.t < e.rbT) return; const t = dx * ca + dy * sa; if (t < 0) return; if (Math.abs(dx * sa - dy * ca) < e.r + 14 + t * .1) { e.rbT = S.t + .25; hurt(G, e, 9 + L * 4, ca * 140, sa * 140, 'rainbird'); if (L >= 3) e.slow = Math.max(e.slow, .5); } });
        if ((S.rbN = (S.rbN || 0) + 1) % 2 === 0) snd('rainbird', .05); }
      if (ready('rbPulse', L >= 4 ? 2 : 2.6, dt)) { const n = 10 + L * 2; for (let i = 0; i < n; i++) { const b = i / n * TAU + S.t; S.pr.push({ x: P.x, y: P.y - 4, vx: Math.cos(b) * 330, vy: Math.sin(b) * 330, r: 7, dmg: 10 + L * 3.5, pierce: L >= 5 ? 3 : 1, life: .65 + L * .05, hit: [], src: 'rainbird' }); } S.rings.push({ x: P.x, y: P.y, R: 60, l: 1, c: '150,215,255' }); Sfx.splash(); } }
    if (lvW('ontozohid')) { S.rbA += dt * 1.8; S.rbJet = S.rbA; const R = 280 * ar;
      if (ready('ohSpray', .35, dt)) for (const sg of [1, -1]) { const b = S.rbA + (sg < 0 ? Math.PI : 0), ex = P.x + Math.cos(b) * R, ey = P.y + Math.sin(b) * R; for (let i = 0; i < 3; i++) { const c = b + Math.PI / 2 * sg + rnd(-.4, .4); S.pr.push({ x: ex, y: ey, vx: Math.cos(c) * 260, vy: Math.sin(c) * 260, r: 7, dmg: 22, pierce: 2, life: .5, hit: [], src: 'ontozohid' }); } }
      if (ready('ontozohid', .1, dt)) { const ca = Math.cos(S.rbA), sa = Math.sin(S.rbA);
        near(P.x, P.y, R, (e, dx, dy) => { if (S.t < e.rbT) return; if (Math.abs(dx * sa - dy * ca) < e.r + 18) { e.rbT = S.t + .25; const s = Math.sign(dx * ca + dy * sa) || 1; hurt(G, e, 36, -sa * 180 * s, ca * 180 * s, 'ontozohid'); e.slow = Math.max(e.slow, .8); } }); } }
    // locsolókanna / kannavihar
    { const E = lvW('kannavihar'); L = lvW('kanna');
      if ((L || E) && ready('kanna', E ? 1.25 : 1.6, dt)) { const e = nearest(320), a0 = e ? Math.atan2(e.y - P.y, e.x - P.x) : (P.face > 0 ? 0 : Math.PI), n = E ? 6 : (L >= 5 ? 3 : L >= 3 ? 2 : 1) + ex;
        for (let i = 0; i < n; i++) { const a = E ? a0 + i / n * TAU : a0 + (i - (n - 1) / 2) * .5, sp = E ? 470 : 340 + L * 22; S.cans.push({ x: P.x, y: P.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ret: 0, hit: new Set(), rot: 0, dmg: E ? 30 : 7 + L * 3, src: E ? 'kannavihar' : 'kanna', big: E }); }
        snd('kanna'); } }
    for (const c of S.cans) { c.rot += dt * 14;
      if (!c.ret) { const s = Math.hypot(c.vx, c.vy), ns = s - 620 * dt; if (ns <= 0) { c.ret = 1; c.hit.clear(); c.vx = c.vy = 0; } else { c.vx *= ns / s; c.vy *= ns / s; } }
      else { const dx = P.x - c.x, dy = P.y - c.y, d = Math.hypot(dx, dy) || 1, s = Math.min(560, Math.hypot(c.vx, c.vy) + 900 * dt); c.vx = dx / d * s; c.vy = dy / d * s; if (d < 18) { c.dead = 1; continue; } }
      c.x += c.vx * dt; c.y += c.vy * dt;
      near(c.x, c.y, c.big ? 15 : 11, e => { if (c.hit.has(e.id)) return; c.hit.add(e.id); hurt(G, e, c.dmg, c.vx * .2, c.vy * .2, c.src); }); }
    // gejzír / gejzírmező
    { const E = lvW('gejzirmezo'); L = lvW('gejzir');
      if ((L || E) && ready('gejzir', E ? 1.1 : [2.4, 2.3, 2.1, 2, 1.6][L - 1], dt)) { const n = E ? 5 : [1, 2, 2, 3, 3][L - 1]; let any = 0;
        for (let i = 0; i < n; i++) { const e = randEnemy(360); if (!e) break; any = 1; S.geys.push({ x: e.x, y: e.y, t: -.4, R: (E ? 62 : 34 + L * 5) * ar, dmg: E ? 48 : 13 + L * 4.5, life: (E ? 1.6 : .55) * du, tk: 0, src: E ? 'gejzirmezo' : 'gejzir', E }); }
        if (any) snd('gejzirW', .2); else S.wt.gejzir = .3; } }
    for (const q of S.geys) { q.t += dt; if (q.t < 0) continue; if (q.t >= q.life) { q.dead = 1; continue; }
      if ((q.tk -= dt) <= 0) { const first = q.tk < -50 || q.t < dt * 1.5; q.tk = q.E ? .5 : 99;
        near(q.x, q.y, q.R, e => { hurt(G, e, q.dmg * (first ? 1 : .5), 0, 0, q.src); if (!e.T.boss) e.air = Math.max(e.air, .55); else e.slow = .8; });
        if (first) { snd('gejzir', .15); part(q.x, q.y, 10, '150,215,255', 160, .5); } } }
    // jégkocka-szóró / jégeső
    if ((L = lvW('jeg')) && ready('jeg', 1.5, dt)) { const e = nearest(340);
      if (!e) S.wt.jeg = .15; else { const a0 = Math.atan2(e.y - P.y, e.x - P.x), n = [3, 4, 4, 5, 5][L - 1] + ex, fz = [.7, .7, 1, 1, 1.3][L - 1] * du;
        for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .19; S.pr.push({ x: P.x, y: P.y - 4, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, r: 6, dmg: 4 + L * 1.8, pierce: 1, life: .9, hit: [], src: 'jeg', ice: fz }); }
        snd('jeg'); } }
    if (lvW('jegeso') && ready('jegeso', .8, dt)) { for (let i = 0; i < 10; i++) { const e = randEnemy(400); if (!e) break; S.hail.push({ x: e.x + rnd(-8, 8), y: e.y + rnd(-8, 8), t: .35 }); } snd('jeg', .1); }
    for (const h of S.hail) { if ((h.t -= dt) > 0) continue; h.dead = 1; near(h.x, h.y, 22, e => { hurt(G, e, 24, 0, 0, 'jegeso'); if (e.T.boss) e.slow = 1.5; else e.freeze = Math.max(e.freeze, 1.4 * du); }); part(h.x, h.y, 4, '200,240,255', 90, .3); }
    // Ka-26 helikopter / légiflotta
    { const E = lvW('legiflotta'); L = lvW('heli');
      if (L || E) { const n = E ? 4 : L >= 4 ? 2 : 1; S.heliA += dt * .9; while (S.heli.length < n) S.heli.push({ x: P.x, y: P.y - 40 });
        S.heli.length = n; S.heli.forEach((h, i) => { const a = S.heliA + i / n * TAU, R = E ? 88 : 58, tx = P.x + Math.cos(a) * R, ty = P.y + Math.sin(a) * R * .7 - 10, k = Math.min(1, dt * 3); h.x += (tx - h.x) * k; h.y += (ty - h.y) * k; });
        if (ready('heli', .3, dt)) { const R = (E ? 70 : 30 + L * 7) * ar, dm = E ? 24 : 6 + L * 3; for (const h of S.heli) near(h.x, h.y + 8, R, e => { hurt(G, e, dm, 0, 0, E ? 'legiflotta' : 'heli'); e.slow = Math.max(e.slow, .35); }); snd('heli', .35); } }
      if ((L || E) && ready('heliB', E ? 1.2 : L >= 3 ? 1.8 : 2.4, dt)) for (const h of S.heli) { const e = randEnemy(320); if (!e) break; S.bombs.push({ x0: h.x, y0: h.y + 10, tx: e.x, ty: e.y, t: 0, R: (E ? 75 : 45 + L * 5) * ar, dmg: E ? 48 : 14 + L * 6, src: E ? 'legiflotta' : 'heli' }); if (E || L >= 5) for (let i = 0; i < 2; i++) S.pr.push({ x: h.x, y: h.y, vx: Math.cos(Math.atan2(e.y - h.y, e.x - h.x) + (i - .5) * .3) * 520, vy: Math.sin(Math.atan2(e.y - h.y, e.x - h.x) + (i - .5) * .3) * 520, r: 6, dmg: E ? 30 : 18, pierce: 1, life: .9, hit: [], src: E ? 'legiflotta' : 'heli', kind: 'bullet' }); }
      else if (!(L || E)) S.heli.length = 0; }
    // csepegtető cső / öntözőcsatorna
    { const E = lvW('csatorna'); L = lvW('cso');
      if (L || E) { const life = (E ? 6 : 2.2 + L * .35) * du, mx = E ? 60 : 40, last = S.trail[S.trail.length - 1];
        if (!last || Math.hypot(P.x - last.x, P.y - last.y) > 14) { S.trail.push({ x: P.x, y: P.y + 10, l: life }); if (S.trail.length > mx) S.trail.shift(); }
        if (ready('cso', .35, dt)) { const R = (E ? 24 : 11 + L * 1.6) * ar, dm = E ? 9 : 1.6 + L, src = E ? 'csatorna' : 'cso';
          for (const p of S.trail) near(p.x, p.y, R, e => { if (S.t < e.csT) return; e.csT = S.t + .3; hurt(G, e, dm, 0, 0, src); if (E) e.slow = Math.max(e.slow, .5); });
          if (S.trail.length) snd('cso', .5); } }
      for (const p of S.trail) p.l -= dt; while (S.trail.length && S.trail[0].l <= 0) S.trail.shift(); }

    // ---- keringő pajzs / Vízégisz ----
    { const Ev = lvW('egisz'); L = lvW('orbpajzs'); const fzb = S.fz === 'orbpajzs' ? 2 : 0;
      if (L || Ev) { const n = (Ev ? 6 : [1, 2, 2, 3, 4][L - 1]) + fzb, R = (Ev ? 66 : 50) * ar, sz = Ev ? 20 : L >= 3 ? 16 : 13, dm = Ev ? 40 : 10 + L * 5, refl = Ev || L >= 5 || fzb;
        S.opA = (S.opA || 0) + dt * (Ev ? 2.2 : 2.6); S.plates = [];
        for (let i = 0; i < n; i++) { const a = S.opA + i * TAU / n, px = P.x + Math.cos(a) * R, py = P.y + Math.sin(a) * R; S.plates.push({ x: px, y: py, a, sz });
          near(px, py, sz + 4, e => { if (S.t < (e.opT || 0)) return; e.opT = S.t + .45; hurt(G, e, dm, Math.cos(a) * 260, Math.sin(a) * 260, Ev ? 'egisz' : 'orbpajzs'); });
          for (const o of S.ep) { if (o.dead || (o.x - px) ** 2 + (o.y - py) ** 2 > (sz + 8) ** 2) continue; o.dead = 1; part(o.x, o.y, 4, '190,230,255', 110, .25); Sfx.blip(1400, .03, 'square', .02, .7);
            if (refl) S.pr.push({ x: o.x, y: o.y, vx: -o.vx * 1.6, vy: -o.vy * 1.6, r: 7, dmg: Ev ? 36 : 22, pierce: 2, life: 1, hit: [], src: Ev ? 'egisz' : 'orbpajzs' }); } }
        if (Ev && ready('egiszN', 6, dt)) { S.rings.push({ x: P.x, y: P.y, R: 190 * ar, l: 1, w: 1, c: '150,215,255' }); near(P.x, P.y, 190 * ar, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, 50, dx / d * 420, dy / d * 420, 'egisz'); }); Sfx.boom(); } }
      else S.plates = null; }
    // ---- közelharc: kasza, kalapács, penge, lánc ----
    const sector = (x, y, a, R, w, f) => near(x, y, R, (e, dx, dy) => { let da = Math.atan2(dy, dx) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < w + .15) f(e, dx, dy); });
    const aimA = R => { const e = nearest(R); return e ? Math.atan2(e.y - P.y, e.x - P.x) : (P.face > 0 ? 0 : Math.PI); };
    { const Ev = lvW('aratas'); L = lvW('kasza');
      if (Ev && ready('kasza', 1.1, dt)) { for (let i = 0; i < 2; i++) later(i * .18, () => { const R = 175 * ar, a = S.t * 3; S.mel.push({ k: 'kasza', x: P.x, y: P.y, a, R, w: Math.PI, l: .34, d: .34, gold: 1, dir: i ? -1 : 1 }); near(P.x, P.y, R, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, 58, dx / d * 260, dy / d * 260, 'aratas'); }); G.shake = Math.max(G.shake || 0, 4 * G.d); }); Sfx.noise(.25, .12, 1400); }
      else if (L && ready('kasza', [1.6, 1.5, 1.3, 1.25, 1.1][L - 1], dt)) { const R = (95 + L * 9) * ar, w = L >= 4 ? 1.75 : L >= 2 ? 1.25 : 1.05, a0 = aimA(R + 60);
        for (const [i, a] of (L >= 5 ? [[0, a0], [1, a0 + Math.PI]] : [[0, a0]])) later(i * .15, () => { S.mel.push({ k: 'kasza', x: P.x, y: P.y, a, R, w, l: .3, d: .3, dir: i ? -1 : 1 }); sector(P.x, P.y, a, R, w, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, 14 + L * 6, dx / d * 200, dy / d * 200, 'kasza'); }); });
        Sfx.noise(.18, .1, 1700); } }
    { const Ev = lvW('foldindulas'); L = lvW('kalapacs');
      if ((L || Ev) && ready('kalapacs', Ev ? 2 : [2.4, 2.3, 2.1, 1.8, 1.7][L - 1], dt)) { const hits = Ev ? 1 : L >= 5 ? 2 : 1;
        for (let h = 0; h < hits; h++) { const e = h ? randEnemy(220) : nearest(230), tx = e ? e.x : P.x + P.face * 60, ty = e ? e.y : P.y;
          S.hams.push({ x: tx, y: ty, t: 0, d: .32 + h * .15, a: Math.random() < .5 ? -1 : 1 });
          later(.32 + h * .15, () => { const n = Ev ? 3 : 1; for (let j = 0; j < n; j++) later(j * .28, () => { const R = (Ev ? 90 + j * 55 : 70 + L * 11) * ar, dm = Ev ? 52 : 20 + L * 8, st = Ev ? 1 : L >= 3 ? .8 : .5;
            S.rings.push({ x: tx, y: ty, R, l: 1, c: '150,215,255' }); S.cracks.push({ x: tx, y: ty, R: R * .9, l: 1.6, s: Math.random() * 99 }); part(tx, ty, 14, '150,215,255', 200, .5); part(tx, ty, 8, '207,174,116', 160, .6); G.shake = Math.max(G.shake || 0, (Ev ? 9 : 6) * G.d);
            near(tx, ty, R, (o, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, o, dm, dx / d * 240, dy / d * 240, Ev ? 'foldindulas' : 'kalapacs'); if (o.T.boss) o.slow = Math.max(o.slow, st * 1.5); else o.freeze = Math.max(o.freeze, st); }); Sfx.boom(); }); }); } } }
    { const Ev = lvW('hullampenge'); L = lvW('kard');
      if ((L || Ev) && ready('kard', Ev ? .75 : [1, .95, .8, .8, .72][L - 1], dt)) { const n = Ev || L >= 4 ? 4 : 3, R = (Ev ? 120 : 78 + (L >= 2) * 14) * ar;
        for (let i = 0; i < n; i++) later(i * .09, () => { const a = aimA(R + 80) + (i % 2 ? .35 : -.35) * (i === n - 1 ? 0 : 1), last = i === n - 1, dm = (Ev ? 30 : 9 + L * 3.5) * (last ? 2 : 1);
          S.mel.push({ k: 'kard', x: P.x, y: P.y, a, R: R * (last ? 1.2 : 1), w: last ? .45 : .85, l: .16, d: .16, dir: i % 2 ? -1 : 1, last });
          sector(P.x, P.y, a, R * (last ? 1.2 : 1), last ? .45 : .85, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, dm, dx / d * (last ? 260 : 90), dy / d * (last ? 260 : 90), Ev ? 'hullampenge' : 'kard'); });
          if (Ev) S.pr.push({ x: P.x, y: P.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 16, dmg: 18, pierce: 6, life: .6, hit: [], src: 'hullampenge', kind: 'crescent' });
          Sfx.blip(last ? 700 : 1100 + i * 120, .05, 'triangle', .035, 1.8); }); } }
    { const Ev = lvW('orveny_lanc'); L = lvW('lanc');
      if (L || Ev) { const n = Ev ? 2 : 1, R = (Ev ? 135 : 72 + (L >= 4) * 22) * ar, br = Ev ? 19 : 11 + (L >= 2) * 3, dm = Ev ? 62 : 16 + L * 6, kb = Ev || L >= 5 ? 420 : 240;
        S.lA = (S.lA || 0) + dt * (Ev ? 3.2 : L >= 3 ? 3 : 2.3); S.balls = [];
        for (let i = 0; i < n; i++) { const a = S.lA + i * Math.PI, bx = P.x + Math.cos(a) * R, by = P.y + Math.sin(a) * R; S.balls.push({ x: bx, y: by, r: br, a });
          near(bx, by, br + 4, e => { if (S.t < (e.lT || 0)) return; e.lT = S.t + .45; hurt(G, e, dm, -Math.sin(a) * kb + Math.cos(a) * kb * .5, Math.cos(a) * kb + Math.sin(a) * kb * .5, Ev ? 'orveny_lanc' : 'lanc'); part(bx, by, 3, '200,235,255', 90, .25); }); }
        if (Ev) near(P.x, P.y, R * 1.6, (e, dx, dy) => { if (e.T.boss) return; const d = Math.hypot(dx, dy) || 1; e.kx -= dx / d * 80 * dt * 10; e.ky -= dy / d * 80 * dt * 10; });
        S.ltrail.push(...S.balls.map(b => ({ x: b.x, y: b.y, l: .22 }))); }
      else S.balls = null;
      for (const q of S.ltrail) q.l -= dt; S.ltrail = S.ltrail.filter(q => q.l > 0).slice(-40); }
    for (const m of S.mel) m.l -= dt; S.mel = S.mel.filter(m => m.l > 0);
    for (const h of S.hams) h.t += dt; S.hams = S.hams.filter(h => h.t < h.d + .25);
    for (const c of S.cracks) c.l -= dt; S.cracks = S.cracks.filter(c => c.l > 0);

    // ---- saját fegyverek ----
    const shoot = (x, y, a, sp, dmg, o) => S.pr.push(Object.assign({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 5, dmg, pierce: 1, life: .9, hit: [] }, o)), SG = S.sig;
    { const Ev = lvW('aranyfejevo'); L = lvW('aranyfej');
      if ((L || Ev) && ready('aranyfej', Ev ? .45 : L >= 7 ? .5 : L >= 3 ? .6 : .72, dt)) { SG.ga = (SG.ga || 0) + (Ev ? .5 : .32); const n = Ev ? 9 : 3 + (L >= 2) + (L >= 4) + (L >= 6), cr = Ev ? .25 : L >= 8 ? .3 : L >= 5 ? .2 : 0;
        for (let i = 0; i < n; i++) shoot(P.x, P.y - 4, SG.ga + i * TAU / n, 400, (Ev ? 26 : 8 + L * 3) * (Math.random() < cr ? 2 : 1), { r: 6, pierce: Ev ? 4 : L >= 8 ? 3 : 2, life: L >= 3 || Ev ? 1.1 : .8, src: Ev ? 'aranyfejevo' : 'aranyfej', kind: 'gold' });
        snd('gold', .25); }
      if (Ev && (SG.wave = (SG.wave ?? 10) - dt) <= 0) { SG.wave = 10; const R = 240 * ar; S.rings.push({ x: P.x, y: P.y, R, l: 1, w: 1, c: '255,210,63' }); P.hp = Math.min(P.mhp, P.hp + 12);
        near(P.x, P.y, R, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, 40, dx / d * 200, dy / d * 200, 'aranyfejevo'); }); Sfx.perfect(); } }
    { const Ev = lvW('releevo'); L = lvW('rele');
      if (L || Ev) { const n = Ev ? 5 : 1 + (L >= 2) + (L >= 4) + (L >= 5); SG.ra = (SG.ra || 0) + dt * 1.6; SG.cubes = []; for (let i = 0; i < n; i++) { const a = SG.ra + i * TAU / n; SG.cubes.push({ x: P.x + Math.cos(a) * 52, y: P.y + Math.sin(a) * 52 }); }
        if (ready('rele', Ev ? .4 : L >= 7 ? .42 : L >= 3 ? .55 : .8, dt)) { const tg = nearest(460); if (tg) { for (const c of SG.cubes) shoot(c.x, c.y, Math.atan2(tg.y - c.y, tg.x - c.x), 460, Ev ? 22 : 7 + L * 2.5 + (L >= 6) * 4, { r: 5, pierce: Ev || L >= 8 ? 3 : L >= 4 ? 2 : 1, src: Ev ? 'releevo' : 'rele', kind: 'cube' }); snd('cube', .2); } else S.wt.rele = .1; }
        if (Ev && (SG.zt = (SG.zt || 0) - dt) <= 0) { SG.zt = .25; for (let i = 0; i < n; i++) { const a = SG.cubes[i], b = SG.cubes[(i + 1) % n]; for (let k = 1; k < 4; k++) near(a.x + (b.x - a.x) * k / 4, a.y + (b.y - a.y) * k / 4, 14, e => hurt(G, e, 9, 0, 0, 'releevo')); } } }
      else SG.cubes = null; }
    { const Ev = lvW('veszevo'); L = lvW('veszgomb');
      if ((L || Ev) && ready('veszgomb', Ev ? 3.5 : L >= 7 ? 3.6 : L >= 4 ? 4.2 : 5.5, dt)) { const n = Ev || L >= 8 ? 3 : L >= 5 ? 2 : 1;
        for (let i = 0; i < n; i++) { const c = i ? (randEnemy(320) || P) : P, R = (Ev ? 160 : 90 + (L >= 2) * 25 + (L >= 3) * 10 + (L >= 6) * 25) * ar, fz = Ev ? 2 : L >= 3 ? 1.6 : 1.1;
          S.rings.push({ x: c.x, y: c.y, R, l: 1, w: 1, c: '255,80,60' }); near(c.x, c.y, R, e => { hurt(G, e, Ev ? 40 : 8 + L * 5, 0, 0, Ev ? 'veszevo' : 'veszgomb'); if (e.T.boss) e.slow = Math.max(e.slow, fz); else e.freeze = Math.max(e.freeze, fz); }); }
        Sfx.blip(520, .25, 'square', .05, .5); }
      if (Ev && (SG.big = (SG.big ?? 30) - dt) <= 0) { SG.big = 30; for (const e of S.en) { if (e.dead || e.under) continue; if (e.T.boss) e.slow = 3; else e.freeze = Math.max(e.freeze, 3); } for (const o of S.ep) o.dead = 1; banner('VÉSZLEÁLLÍTÁS!', 1.6, '#ff5a4d'); } }
    { const Ev = lvW('pidevo'); L = lvW('pid');
      if (Ev) { SG.pa = (SG.pa || 0) + dt * 4; if (ready('pid', .2, dt)) { near(P.x, P.y, 140 * ar, e => hurt(G, e, 14, 0, 0, 'pidevo')); let b = null; for (const e of S.en) if (!e.dead && !e.under && Math.abs(e.x - P.x) < V.hw && Math.abs(e.y - P.y) < V.hh && (!b || e.hp > b.hp)) b = e; if (b) hurt(G, b, 30, 0, 0, 'pidevo'); } }
      else if (L && ready('pid', L >= 6 ? .8 : 1.1, dt)) { const tg = nearest(360), base = tg ? Math.atan2(tg.y - P.y, tg.x - P.x) : (P.face > 0 ? 0 : Math.PI), n = 1 + (L >= 3) + (L >= 5) + (L >= 8), R = (150 + (L >= 4) * 40 + (L >= 7) * 30) * ar, wd = .5 + (L >= 4) * .2 + (L >= 7) * .15;
        for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * .9; S.cones.push({ x: P.x, y: P.y, a, R, w: wd, l: .3 });
          near(P.x, P.y, R, (e, dx, dy) => { let da = Math.atan2(dy, dx) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < wd) { e.pidI = Math.min((e.pidI || 0) + (L >= 2 ? 6 : 3), 60); hurt(G, e, 12 + L * 3 + e.pidI, Math.cos(a) * 120, Math.sin(a) * 120, 'pid'); } }); }
        Sfx.noise(.15, .06, 2200); } }
    { const Ev = lvW('ak63evo'); L = lvW('ak63');
      if ((L || Ev) && ready('ak63', Ev ? .9 : L >= 7 ? .8 : L >= 4 ? 1 : 1.4, dt)) { const tg = nearest(560); if (!tg) S.wt.ak63 = .15; else { const n = Ev ? 12 : 3 + (L >= 2) * 2 + (L >= 5) * 3 + (L >= 6) * 2; for (let i = 0; i < n; i++) S.burst.push({ t: i * .06, k: 'ak', L, Ev }); if (Ev) S.burst.push({ t: n * .06 + .05, k: 'broom' }); } } }
    for (const b of S.burst) { if ((b.t -= dt) > 0) continue; b.dead = 1;
      if (b.k === 'ak') { const tg = nearest(560); if (tg) { shoot(P.x, P.y - 4, Math.atan2(tg.y - P.y, tg.x - P.x) + rnd(-.06, .06), 640, b.Ev ? 24 : 10 + b.L * 3, { r: 4, pierce: b.Ev ? 3 : b.L >= 8 ? 3 : b.L >= 3 ? 2 : 1, kb: b.L >= 5 || b.Ev ? 1.6 : 1, src: b.Ev ? 'ak63evo' : 'ak63', kind: 'bullet', life: .8 }); snd('ak', .05); } }
      else { const tg = nearest(400), a = tg ? Math.atan2(tg.y - P.y, tg.x - P.x) : 0, R = 200 * ar; S.cones.push({ x: P.x, y: P.y, a, R, w: .9, l: .45, gold: 1 }); Sfx.noise(.2, .1, 1200);
        near(P.x, P.y, R, (e, dx, dy) => { let da = Math.atan2(dy, dx) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < .9) hurt(G, e, 45, Math.cos(a) * 300, Math.sin(a) * 300, 'ak63evo'); }); } }
    S.burst = S.burst.filter(b => !b.dead);
    { const Ev = lvW('pkmevo'); L = lvW('pkm');
      if ((L || Ev) && ready('pkm', Ev ? .06 : L >= 7 ? .065 : L >= 3 ? .08 : .1, dt)) { const tg = nearest(520); if (!tg) S.wt.pkm = .1; else { const sp = P.mov && L < 3 ? .4 : .15, a = Math.atan2(tg.y - P.y, tg.x - P.x) + rnd(-sp, sp), dirs = Ev ? [0, Math.PI] : L >= 8 ? [-.1, 0, .1] : L >= 4 ? [-.06, .06] : [0];
        for (const o of dirs) shoot(P.x, P.y - 2, a + o, 580, Ev ? 12 : 4 + L * 1.4 + (L >= 2) * 2, { r: 3.5, pierce: Ev ? 99 : L >= 5 ? 2 : 1, slow: L >= 5 || Ev ? .4 : 0, src: Ev ? 'pkmevo' : 'pkm', kind: 'bullet', life: .85 }); snd('pkm', .07); } } }
    // boss-karakterek fegyverei
    if ((L = lvW('orjarat')) && ready('orjarat', L >= 6 ? 1.9 : 2.6, dt)) { const n = L >= 8 ? 3 : L >= 4 ? 2 : 1;
      for (let i = 0; i < n; i++) later(i * .22, () => { const R = (95 + (L >= 3) * 25 + (L >= 7) * 25 + i * 18) * ar, fz = L >= 5 ? .8 : .4; S.rings.push({ x: P.x, y: P.y, R, l: 1, w: 1, c: '255,170,60' });
        near(P.x, P.y, R, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, 12 + L * 4 + (L >= 2) * 4, dx / d * 320, dy / d * 320, 'orjarat'); if (e.T.boss) e.slow = Math.max(e.slow, fz); else e.freeze = Math.max(e.freeze, fz); }); Sfx.blip(260, .2, 'square', .05, .6); }); }
    if (DLC && (L = lvW('szentviz')) && ready('szentviz', L >= 6 ? 1.5 : L >= 3 ? 1.8 : 2.2, dt)) { const n = (L >= 7 ? 4 : L >= 4 ? 3 : 2) + ex, dm = 16 + L * 5 + (L >= 5) * 8, R = (52 + (L >= 2) * 12 + (L >= 8) * 16) * ar, ts = nearestN(430, n);
      for (const e of ts) { const x = e.x, y = e.y; S.rings.push({ x, y, R, l: 1, w: 1, c: '255,236,170' }); near(x, y, R, o => hurt(G, o, dm, (o.x - x) * 1.5, (o.y - y) * 1.5, 'szentviz')); part(x, y, 6, '255,236,170', 130); }
      if (ts.length) { if (L >= 3 && !oathOn('szomj')) P.hp = Math.min(P.mhp, P.hp + (L >= 8 ? 2 : 1)); Sfx.blip(880, .08, 'sine', .035, 1.3); } else S.wt.szentviz = .2; }
    if (DLC && (L = lvW('jeglandzsa')) && ready('jeglandzsa', L >= 6 ? .85 : L >= 3 ? 1.05 : 1.3, dt)) { const e = nearest(520); if (e) { const n = 1 + (L >= 2) + (L >= 5) + (L >= 8) + ex, b = Math.atan2(e.y - P.y, e.x - P.x), dm = 14 + L * 4 + (L >= 7) * 8;
      for (let i = 0; i < n; i++) shoot(P.x, P.y - 4, b + (i - (n - 1) / 2) * .13, 520, dm, { r: 6, pierce: L >= 4 ? 4 : 2, life: .9 * du, src: 'jeglandzsa', kind: 'lance', chill: L >= 3 ? 1.6 : .8 }); Sfx.blip(1200, .06, 'triangle', .03, .7); } else S.wt.jeglandzsa = .15; }
    if ((L = lvW('tuskeszor')) && ready('tuskeszor', L >= 7 ? 1.15 : 1.6, dt)) { const n = (L >= 6 ? 16 : L >= 3 ? 12 : 8) + ex * 2, dm = 8 + (L >= 2) * 3 + (L >= 5) * 5 + L, pc = L >= 4 ? 2 : 1;
      for (let v = 0; v < (L >= 8 ? 2 : 1); v++) later(v * .25, () => { const a0 = Math.random() * TAU; for (let i = 0; i < n; i++) shoot(P.x, P.y - 4, a0 + i / n * TAU, 380, dm, { r: 4, pierce: pc, life: .75 * du, src: 'tuskeszor', kind: 'spike' }); Sfx.noise(.08, .05, 2400); }); }
    if ((L = lvW('letra')) && ready('letra', L >= 6 ? 1 : 1.3, dt)) { const hops = L >= 7 ? 8 : L >= 3 ? 5 : 3, dm = 14 + L * 3 + (L >= 2) * 4 + (L >= 5) * 6, src = nearestN(420, L >= 8 ? 3 : L >= 4 ? 2 : 1);
      for (const first of src) { const hit = new Set(); let cur = { x: P.x, y: P.y - 6 }, tg = first;
        for (let i = 0; i < hops && tg; i++) { S.bolts.push({ x1: cur.x, y1: cur.y, x2: tg.x, y2: tg.y, l: .2, s: Math.random() * 99 }); hurt(G, tg, dm, 0, 0, 'letra'); if (L >= 8 && !tg.T.boss) tg.freeze = Math.max(tg.freeze, .3); hit.add(tg); cur = tg;
          let b = null, bd = 170 * 170 * ar * ar; near(cur.x, cur.y, 170 * ar, (o, dx, dy) => { const q = dx * dx + dy * dy; if (!hit.has(o) && q < bd) { bd = q; b = o; } }); tg = b; } }
      if (src.length) Sfx.blip(900, .12, 'sawtooth', .04, 1.6); }
    if ((L = lvW('homokhullam')) && ready('homokhullam', L >= 6 ? 1.35 : 1.8, dt)) { const tg = nearest(460), a0 = tg ? Math.atan2(tg.y - P.y, tg.x - P.x) : (P.face > 0 ? 0 : Math.PI), n = (L >= 7 ? 3 : L >= 3 ? 2 : 1) + ex, dm = 16 + L * 4 + (L >= 2) * 5;
      const dirs = []; for (let i = 0; i < n; i++) dirs.push(a0 + (i - (n - 1) / 2) * .35); if (L >= 8) dirs.push(a0 + Math.PI);
      for (const a of dirs) shoot(P.x, P.y, a, 270, dm, { r: (L >= 4 ? 16 : 12) * ar, big: 1, sand: 1, pierce: L >= 5 ? 14 : 7, life: 1.3 * du, src: 'homokhullam' }); Sfx.noise(.3, .08, 500); }
    if ((L = lvW('kodatok')) && ready('kodatok', L >= 6 ? 1.7 : 2.2, dt)) { const n = (L >= 8 ? 6 : L >= 5 ? 4 : L >= 3 ? 3 : 2) + ex, dm = 20 + L * 5 + (L >= 2) * 6 + (L >= 7) * 10, R = (45 + (L >= 4) * 15 + (L >= 7) * 15) * ar, got = new Set();
      for (let i = 0; i < n; i++) { const e = randEnemy(380); if (!e || got.has(e)) continue; got.add(e); S.rings.push({ x: e.x, y: e.y, R: 16, l: 1, c: '170,90,255' });
        later(.7, () => { const x = e.x, y = e.y; S.rings.push({ x, y, R, l: 1, w: 1, c: '170,90,255' }); near(x, y, R, o => hurt(G, o, dm, 0, 0, 'kodatok')); part(x, y, 8, '170,90,255', 160); }); }
      if (got.size) Sfx.blip(330, .3, 'triangle', .05, .5); }
    for (const c of S.cones) c.l -= dt; S.cones = S.cones.filter(c => c.l > 0);
    if (S.fz === 'szoro') { S.fzA = (S.fzA || 0) + dt * 2.2; for (let i = 0; i < 2; i++) { const a = S.fzA + i * Math.PI, ox = P.x + Math.cos(a) * 92 * ar, oy = P.y + Math.sin(a) * 92 * ar; near(ox, oy, 16, e => { if (S.t < (e.fzT || 0)) return; e.fzT = S.t + .35; hurt(G, e, 34, Math.cos(a) * 220, Math.sin(a) * 220, 'fuzio'); }); } }
    else if (S.fz === 'ostor' && ready('fzO', 2, dt)) { const R = 160 * ar; S.rings.push({ x: P.x, y: P.y, R, l: 1, w: 1, c: '120,220,140' }); near(P.x, P.y, R, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, 34, dx / d * 220, dy / d * 220, 'fuzio'); }); snd('tuzolto'); }
    else if (S.fz === 'felho' && ready('fzF', 1, dt)) { if (!S.fzC || S.fzC.life <= .4) { S.fzC = { x: P.x, y: P.y, R: 100 * ar, life: 99, l0: 0, tk: 0, dmg: 9, src: 'fuzio' }; S.clouds.push(S.fzC); } }
    else if (S.fz === 'kard' && ready('fzKd', 2, dt)) { for (let i = 0; i < 4; i++) later(i * .09, () => { const e = nearest(220), a = e ? Math.atan2(e.y - P.y, e.x - P.x) : 0; S.mel.push({ k: 'kard', x: P.x, y: P.y, a, R: 110, w: .8, l: .16, d: .16, dir: i % 2 ? -1 : 1, last: i === 3 }); sector(P.x, P.y, a, 110, .8, o => hurt(G, o, i === 3 ? 50 : 25, 0, 0, 'fuzio')); }); }
    else if (S.fz === 'lanc') { S.fzL = (S.fzL || 0) + dt * 2.6; const a = S.fzL + 1.5, bx = P.x + Math.cos(a) * 105 * ar, by = P.y + Math.sin(a) * 105 * ar; S.fzBall = { x: bx, y: by, r: 15, a }; near(bx, by, 19, e => { if (S.t < (e.lT2 || 0)) return; e.lT2 = S.t + .45; hurt(G, e, 45, Math.cos(a) * 300, Math.sin(a) * 300, 'fuzio'); }); }
    else if (S.fz === 'kanna' && ready('fzK', 3, dt)) { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + S.t; S.cans.push({ x: P.x, y: P.y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, ret: 0, hit: new Set(), rot: 0, dmg: 28, src: 'fuzio', big: 1 }); } snd('kanna'); }
    if (S.fzC) { S.fzC.x += (P.x - S.fzC.x) * Math.min(1, dt * 3); S.fzC.y += (P.y - S.fzC.y) * Math.min(1, dt * 3); S.fzC.life = 99; }

    for (const p of S.pr) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) { p.dead = 1; continue; }
      near(p.x, p.y, p.r, e => { if (p.dead || p.hit.includes(e.id)) return; p.hit.push(e.id); if (p.chill) e.slow = Math.max(e.slow || 0, e.T.boss ? .4 : p.chill); hurt(G, e, p.dmg, p.vx * .25 * (p.kb || 1), p.vy * .25 * (p.kb || 1), p.src);
        if (p.ice) { if (e.T.boss) e.slow = Math.max(e.slow, p.ice * 1.5); else e.freeze = Math.max(e.freeze, p.ice); } if (p.slow) e.slow = Math.max(e.slow, p.slow);
        if (--p.pierce <= 0) p.dead = 1; }); }
    for (const b of S.bombs) { b.t += dt; if (b.t < .55) continue; b.dead = 1; S.rings.push({ x: b.tx, y: b.ty, R: b.R, l: 1 });
      near(b.tx, b.ty, b.R, (e, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, e, b.dmg, dx / d * 220, dy / d * 220, b.src); });
      part(b.tx, b.ty, 12, '150,215,255', 220, .5);
      if (b.chain) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU; S.bombs.push({ x0: b.tx, y0: b.ty, tx: b.tx + Math.cos(a) * 60, ty: b.ty + Math.sin(a) * 60, t: .25 + i * .05, R: b.R * .6, dmg: b.dmg * .5, src: b.src }); }
      Sfx.splash(); }
    for (const c of S.clouds) { c.life -= dt; c.l0 += dt; c.tk -= dt; if (c.life <= 0) { c.dead = 1; continue; } if (c.tk <= 0) { c.tk = .35; near(c.x, c.y, c.R, e => { e.slow = .6; hurt(G, e, c.dmg, 0, 0, c.src); }); }
      if (c.storm && (c.bt -= dt) <= 0) { c.bt = .55; let tg = null, bd = (c.R * 1.5) ** 2; near(c.x, c.y, c.R * 1.5, (e, dx, dy) => { const d = dx * dx + dy * dy; if (d < bd) { bd = d; tg = e; } });
        if (tg) { hurt(G, tg, 45, 0, 0, 'zivatar'); S.bolts.push({ x1: c.x + rnd(-20, 20), y1: c.y - c.R * 1.05, x2: tg.x, y2: tg.y, l: .2, s: Math.random() * 99 }); part(tg.x, tg.y, 6, '255,250,200', 140, .3); snd('zivatar', .25); } } }
  }
  function goldPile(x, y, n) { for (let i = 0, k = Math.min(n, 12); i < k; i++) { const a = i / k * TAU; S.gems.push({ k: 'g', x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 18, v: Math.round(n / k) }); } }
  function collect(G, q) {
    if (q.k === 'g') { const v = Math.max(1, Math.round(q.v * S.st.gold)); S.gold += v; store.set('aszb_gold', store.get('aszb_gold') + v); S.dirty = 1; if (S.t - (S.gcT || -9) > .08) { S.gcT = S.t; Sfx.blip(1560, .07, 'triangle', .04, 1.4); } return; }
    const P = S.P;
    if (q.k === 'x') { P.xp += q.v * S.st.xp * 1.5 * (S.zapor > 0 ? 1.1 : 1); while (P.xp >= P.need) { P.xp -= P.need; P.lvl++; P.need = Math.floor(4 + P.lvl * 3.5 + P.lvl * P.lvl * .45); S.pending++; if (has('lvlheal')) P.hp = Math.min(P.mhp, P.hp + P.mhp * .25); }
      if (S.t - S.gsT > .05) { S.gsT = S.t; Sfx.blip(900 + Math.random() * 300, .04, 'sine', .03); } }
    else if (q.k === 'h') { P.hp = Math.min(P.mhp, P.hp + 25); G.float(G.W / 2, G.H / 2 - 40 * G.d, '+25 ❤'); Sfx.coin(); }
    else if (q.k === 'm') { for (const o of S.gems) o.pull = 1; Sfx.perfect(); }
    else { if (q.boss) { S.fzTok++; S.dropTok++; } for (let i = 0, n = (q.dbl ? 2 : 1) * (has('dblchest') && Math.random() < .25 ? 2 : 1); i < n; i++) { const ev = evoAvail(); if (ev) S.evoQ.push(ev); else S.pending++; }
      P.hp = Math.min(P.mhp, P.hp + 30); G.score += om(q.dbl ? 500 : 250); S.dirty = 1; G.float(G.W / 2, G.H / 2 - 40 * G.d, q.dbl ? 'DUPLA KINCS! +500' : 'KINCS! +250'); }
  }
  const maxedOther = w => Object.keys(S.up).filter(k => k !== w && UP[k] && !UP[k].sp && !S.fused.includes(k) && (UP[k].evo || lv(k) >= bmx(k))).length;
  function evoAvail() { for (const r of EVOR) if (lv(r[0]) >= bmx(r[0]) && lv(r[1]) >= 1 && maxedOther(r[0]) >= 3 && !S.up[r[2]] && !S.evoQ.some(q => q[2] === r[2])) return r; return null; }

  /* ---------- karakterek feloldása ---------- */
  function checkUnlocks() {}

  /* ---------- szintlépés ---------- */
  /* fúzió: körönként egyszer; a kimaxolt (vagy evolvált) saját fegyver egy kimaxolt fegyverrel egyedi képességet kap.
     A társfegyver tovább működik, de nem foglal helyet. */
  const FZ = {
    pisztoly: { n: 'Nyomásmag', d: 'A saját fegyvered +35% sebzést és kétszeres hátralökést kap' },
    szoro: { n: 'Arany körforgás', d: 'Két nehéz aranycsepp kering körülötted, és mindent elsöpör' },
    ostor: { n: 'Pörgő csapás', d: '2 mp-enként vízcsapás söpör körbe körülötted' },
    bomba: { n: 'Robbanó találat', d: 'A saját fegyvered találatai 18% eséllyel felrobbannak' },
    felho: { n: 'Saját vihar', d: 'Lassító esőfelhő kísér mindenhová' },
    pocsolya: { n: 'Gyógyító víz', d: 'A saját fegyvered minden találata gyógyít egy keveset' },
    sugar: { n: 'Láncvillám', d: 'A találatok 35% eséllyel átugranak egy közeli ellenségre' },
    rainbird: { n: 'Szaporított ütem', d: 'A saját fegyvered 30%-kal gyorsabban tüzel' },
    kanna: { n: 'Kannazápor', d: '3 mp-enként négy kanna repül szét körülötted' },
    gejzir: { n: 'Feltörő forrás', d: 'A találatok 12% eséllyel gejzírt fakasztanak' },
    jeg: { n: 'Fagyos mag', d: 'A saját fegyvered találatai megfagyasztanak' },
    heli: { n: 'Légi felderítés', d: '+50% gyűjtési távolság és +20% XP' },
    orbpajzs: { n: 'Pajzsfal', d: '+2 keringő lemez, és mind visszaveri a lövedékeket' },
    kasza: { n: 'Aratóél', d: 'A találatok 20% eséllyel kaszacsapást váltanak ki a célpont körül' },
    kalapacs: { n: 'Rengető ütés', d: 'A találatok 10% eséllyel kábító rengéshullámot keltenek' },
    kard: { n: 'Pengetánc', d: '2 mp-enként négyes vízpenge-kombó vág a legközelebbire' },
    lanc: { n: 'Láncgömb', d: 'Egy nehéz golyó pörög körülötted láncon' },
    cso: { n: 'Átáztatás', d: 'A találat átáztat: lassít, és +20% sebzést kap mindentől' }
  };
  UP.fuzio = { n: 'Fúzió', sp: 1, hid: 1, d: '' }; UP.mester = { n: 'Mesterfok', sp: 1, hid: 1, d: '' };
  const sigKeys = () => { const w = (CH.find(c => c.id === S.ch) || CH[0]).w, r = EVOR.find(r => r[0] === w); return [w, r ? r[2] : '']; };
  const baseW = k => UP[k] && UP[k].evo ? UP[k].from : k;
  function fuseCands() { if (S.fz) return []; const [w, e] = sigKeys(); if (!(lv(w) >= mxl(w) || lv(e))) return [];
    return Object.keys(S.up).filter(k => isW(k) && k !== w && k !== e && FZ[baseW(k)] && (UP[k].evo || lv(k) >= mxl(k))); }
  /* tárgyfúzió: két kimaxolt passzív egy helyen, és mindkettő ad egy extra bónuszt */
  const PB = { csizma: '+15% sebesség', vitamin: '+50 max. élet', magnes: '20 mp-enként minden csepp hozzád repül', nyomas: '12% esély dupla sebzésre', idozito: 'A fegyverek 10%-kal gyakrabban támadnak',
    fuvoka: '15%-kal nagyobb robbanások és csapások', kesztyu: 'A rád támadók 30 sebzést kapnak', gyujto: '+1 élet/mp', tartaly: '+1 lövedék', lohere: '+50% szerencse (több nagy XP-csepp) és arany', hosszabbito: 'A tartós hatások (felhő, tócsa) 25%-kal tovább maradnak',
    pajzs: '+20 pajzs, gyorsabb töltés', sisak: 'A bossok 20%-kal kevesebbet sebeznek', kopeny: '−20% lövedék- és robbanássebzés', tuskevert: 'Kétszeres tüskesebzés', vert: '+3 páncél' };
  const maxed = k => UP[k] && !UP[k].sp && !S.fused.includes(k) && (UP[k].evo || lv(k) >= bmx(k));
  function fuseOpts() { const sg = sigKeys(), o = [];
    for (const k of fuseCands()) o.push({ t: 's', a: k });
    const ps = Object.keys(S.up).filter(k => !isW(k) && PB[k] && maxed(k)), ws = Object.keys(S.up).filter(k => isW(k) && !sg.includes(k) && maxed(k) && !S.wf[k]);
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) o.push({ t: 'p', a: ps[i], b: ps[j] });
    for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) o.push({ t: 'w', a: ws[i], b: ws[j] });
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    const pick = []; for (const t of ['s', 'p', 'w']) { const x = o.find(q => q.t === t); if (x) pick.push(x); } for (const x of o) if (pick.length < 4 && !pick.includes(x)) pick.push(x); return pick; }
  const fzInfo = q => q.t === 's' ? { tag: 'SAJÁT FÚZIÓ', n: FZ[baseW(q.a)].n, d: FZ[baseW(q.a)].d } : q.t === 'p' ? { tag: 'TÁRGYFÚZIÓ', n: UP[q.a].n + ' + ' + UP[q.b].n, d: PB[q.a] + ' · ' + PB[q.b] }
    : { tag: 'FEGYVERFÚZIÓ', n: UP[q.a].n + ' + ' + UP[q.b].n, d: 'Mindkettő +30% sebzés és 15%-kal gyorsabb; felszabadul egy hely' };
  function fuseRows(G) { const d = G.d, o = S.fuse.o, cols = G.W / d > 760 && o.length > 3 ? 2 : 1, cw = Math.min((G.W - 30 * d) / cols, 420 * d), rh = Math.min(84 * d, (G.H - 290 * d) / Math.ceil(o.length / cols)), x0 = (G.W - cols * cw) / 2;
    return o.map((q, i) => ({ q, x: x0 + (i % cols) * cw + 5 * d, y: 190 * d + Math.floor(i / cols) * rh, w: cw - 10 * d, h: rh - 10 * d })); }
  /* kártya eldobása boss után: a saját fegyver és az összeolvasztott kártyák nem dobhatók el */
  const dropList = () => { const sg = sigKeys(), wfk = Object.keys(S.wf); return Object.keys(S.up).filter(k => UP[k] && !UP[k].sp && !sg.includes(k) && !S.fused.includes(k) && !S.pf.includes(k) && !wfk.includes(k)); };
  function dropRows(G) { const d = G.d, o = S.drop.o, cols = 2, cw = Math.min((G.W - 24 * d) / cols, 300 * d), rh = Math.min(56 * d, (G.H - 270 * d) / Math.ceil(o.length / cols)), x0 = (G.W - cols * cw) / 2;
    return o.map((k, i) => ({ k, i, x: x0 + (i % cols) * cw + 4 * d, y: 150 * d + Math.floor(i / cols) * rh, w: cw - 8 * d, h: rh - 6 * d })); }
  const dropBtns = G => { const d = G.d, w = Math.min(160 * d, (G.W - 40 * d) / 2); return [{ x: G.W / 2 - w - 6 * d, y: G.H - 76 * d, w, h: 44 * d, t: 'ELDOBÁS' }, { x: G.W / 2 + 6 * d, y: G.H - 76 * d, w, h: 44 * d, t: 'MEGTARTOM' }]; };
  function doDrop(G) { const k = S.drop && S.drop.sel; if (!k) { S.drop.shake = .3; return; } delete S.up[k]; S.dropTok = Math.max(0, S.dropTok - 1); S.drop = null; stats();
    if (k === 'orbpajzs' || k === 'egisz') S.plates = null; if (k === 'lanc' || k === 'orveny_lanc') S.balls = null; if (k === 'heli' || k === 'legiflotta') S.heli.length = 0;
    banner(UP[k].n.toUpperCase() + ' ELDOBVA', 2, '#ff7a6a'); Sfx.blip(220, .25, 'sawtooth', .05, .5); }
  const keepAll = () => { S.dropTok = Math.max(0, S.dropTok - 1); S.drop = null; };
  const fuseLater = G => ({ x: G.W / 2 - 90 * G.d, y: G.H - 72 * G.d, w: 180 * G.d, h: 44 * G.d, t: 'KÉSŐBB' });
  function doFuse(G, q) { const P = S.P; S.fzTok = Math.max(0, S.fzTok - 1); S.fuse = null; P.inv = Math.max(P.inv, 1); S.flash = .5;
    if (q.t === 's') { S.fz = baseW(q.a); S.fzW = q.a; S.fused.push(q.a); } else if (q.t === 'p') { S.fused.push(q.b); S.pf.push(q.a, q.b); } else { S.fused.push(q.b); S.wf[q.a] = S.wf[q.b] = 1; }
    stats(); if (q.t === 'p' && S.pf.includes('vitamin')) P.hp = Math.min(P.mhp, P.hp + 50);
    banner('FÚZIÓ: ' + fzInfo(q).n.toUpperCase(), 3, '#ff8a2a'); Sfx.boom(); setTimeout(() => Sfx.perfect(), 220); }
  function fuseHit(G, e, dmg) { const f = S.fz, P = S.P;
    if (f === 'bomba' && Math.random() < .18) { S.rings.push({ x: e.x, y: e.y, R: 64, l: 1, c: '255,170,60' }); near(e.x, e.y, 64, (o, dx, dy) => { const d = Math.hypot(dx, dy) || 1; hurt(G, o, 26, dx / d * 160, dy / d * 160, 'fuzio'); }); }
    else if (f === 'sugar' && Math.random() < .35) { let b = null, bd = 140 * 140; near(e.x, e.y, 140, (o, dx, dy) => { const q = dx * dx + dy * dy; if (o !== e && q < bd) { bd = q; b = o; } }); if (b) { S.bolts.push({ x1: e.x, y1: e.y, x2: b.x, y2: b.y, l: .2, s: Math.random() * 99 }); hurt(G, b, dmg * .5, 0, 0, 'fuzio'); } }
    else if (f === 'gejzir' && Math.random() < .12) S.geys.push({ x: e.x, y: e.y, t: -.3, R: 42, dmg: 30, life: .55, tk: 0, src: 'fuzio' });
    else if (f === 'kasza' && Math.random() < .2) { S.mel.push({ k: 'kasza', x: e.x, y: e.y, a: Math.random() * TAU, R: 70, w: Math.PI, l: .26, d: .26, dir: 1 }); near(e.x, e.y, 70, o => hurt(G, o, 22, 0, 0, 'fuzio')); }
    else if (f === 'kalapacs' && Math.random() < .1) { S.rings.push({ x: e.x, y: e.y, R: 85, l: 1, c: '150,215,255' }); S.cracks.push({ x: e.x, y: e.y, R: 70, l: 1.2, s: Math.random() * 99 }); near(e.x, e.y, 85, o => { hurt(G, o, 30, 0, 0, 'fuzio'); if (o.T.boss) o.slow = 1; else o.freeze = Math.max(o.freeze, .6); }); }
    else if (f === 'jeg') { if (e.T.boss) e.slow = Math.max(e.slow, 1); else e.freeze = Math.max(e.freeze, .6); }
    else if (f === 'pocsolya') P.hp = Math.min(P.mhp, P.hp + .35);
    else if (f === 'cso') { e.wet = S.t + 2.5; e.slow = Math.max(e.slow, 1); } }
  const nW = () => Object.keys(S.up).filter(k => isW(k) && !S.fused.includes(k)).length, nP = () => Object.keys(S.up).filter(k => !isW(k) && !S.fused.includes(k)).length;
  function offer() {
    const av = Object.keys(UP).filter(k => { const u = UP[k], c = lv(k); if (u.sp || u.evo || c >= mxl(k) || S.evd[k]) return false; if (u.hid && !c) return false; if (u.sig && u.sig !== S.ch) return false;
      if (!c && (isW(k) ? nW() >= MAXW : nP() >= MAXP)) return false; if (k === 'pisztoly' && S.up.por) return false; return true; });
    for (let i = av.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[av[i], av[j]] = [av[j], av[i]]; }
    const sg = av.findIndex(k => UP[k].sig); if (sg > 0 && Math.random() < .55) av.unshift(av.splice(sg, 1)[0]);
    const n = lv('lohere') >= 5 ? 4 : 3, o = av.slice(0, n); for (const k of ['gyogy', 'pont']) if (o.length < 3) o.push(k); return o;
  }
  function openChoice() { S.choose = { o: offer(), t: 0 }; joy = null; Sfx.perfect(); }
  function openEvo(r) { S.choose = { o: [r[2]], t: 0, evo: r }; joy = null; S.flash = .6; Sfx.perfect(); setTimeout(() => Sfx.blip(1568, .3, 'triangle', .07, 1.5), 260); }
  function pick(G, i) {
    const c = S.choose; if (!c || c.t < .35 || !c.o[i]) return; const k = c.o[i], P = S.P;
    if (c.evo) { const [from] = c.evo; delete S.up[from]; S.up[k] = MAXLV; S.evd[from] = 1; S.evoN++; stats(); S.choose = null; P.inv = Math.max(P.inv, .9); Sfx.boom(); return; }
    if (k === 'gyogy') P.hp = Math.min(P.mhp, P.hp + 40); else if (k === 'pont') { G.score += om(500); S.dirty = 1; }
    else { S.up[k] = lv(k) + 1; stats(); if (k === 'vitamin') P.hp = Math.min(P.mhp, P.hp + 25); }
    S.choose = null; P.inv = Math.max(P.inv, .7); Sfx.coin();
  }
  function reroll() { const c = S.choose; if (!c || c.evo || c.t < .35 || S.rr <= 0) return; S.rr--; c.o = offer(); c.t = .2; Sfx.blip(700, .08, 'square', .05, 1.3); }
  function skip() { const c = S.choose; if (!c || c.evo || c.t < .35) return; S.choose = null; S.P.inv = Math.max(S.P.inv, .7); Sfx.blip(400, .08, 'triangle', .04, .7); }
  function cards(G) {
    const d = G.d, n = S.choose.o.length, w = Math.min(G.W - 28 * d, 380 * d), h = (S.choose.evo ? 112 : 82) * d, gap = 12 * d, y0 = (G.H - (n * h + (n - 1) * gap)) / 2 + (S.choose.evo ? 0 : -10 * d);
    return S.choose.o.map((k, i) => ({ k, x: (G.W - w) / 2, y: y0 + i * (h + gap), w, h }));
  }
  function cardBtns(G) { if (S.choose.evo) return []; const cs = cards(G), l = cs[cs.length - 1], d = G.d, w = (l.w - 12 * d) / 2, y = l.y + l.h + 14 * d, h = 40 * d;
    return [{ id: 'rr', x: l.x, y, w, h, t: 'ÚJRASORSOLÁS (' + S.rr + ')', off: S.rr <= 0 }, { id: 'skip', x: l.x + w + 12 * d, y, w, h, t: 'KIHAGYÁS' }]; }

  /* ---------- szünet ---------- */
  const joyC = G => ({ x: G.W / 2, y: G.H - 92 * G.d }), TOUCH = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
  function togglePause() { if (!S || S.sel) return; S.paused = !S.paused; K.U = K.D = K.L = K.R = 0; joy = null; Sfx.blip(S.paused ? 500 : 700, .07, 'square', .04); }
  const pauseBtn = G => ({ x: G.W - 28 * G.d, y: 120 * G.d, r: 16 * G.d });
  function pauseBtns(G) { const d = G.d, w = Math.min(170 * d, (G.W - 40 * d) / 2), h = 46 * d, y = G.H - 76 * d; return [{ id: 'go', x: G.W / 2 - w - 6 * d, y, w, h, t: 'FOLYTATÁS' }, { id: 'end', x: G.W / 2 + 6 * d, y, w, h, t: 'BEFEJEZÉS' }, { id: 'bp', x: G.W / 2 - w - 6 * d, y: y - h - 10 * d, w: w * 2 + 12 * d, h, t: 'BOSS ELŐNYBEN A CÉLZÁSNÁL: ' + (bossPri ? 'BE' : 'KI') + ' (C)' }]; }

  /* ---------- karakterválasztó ---------- */
  const selCols = G => DLC ? (G.W / G.d > 900 ? 5 : G.W / G.d > 640 ? 4 : 3) : G.W / G.d > 640 ? 3 : 2;
  function selCards(G) { const d = G.d, cols = selCols(G), rows = Math.ceil(CH.length / cols), gap = (DLC ? 7 : 10) * d, w = Math.min((G.W - 24 * d - (cols - 1) * gap) / cols, 220 * d), h = Math.min(160 * d, (G.H - (DLC ? 366 : 270) * d - (rows - 1) * gap) / rows);
    const x0 = (G.W - (cols * w + (cols - 1) * gap)) / 2, y0 = Math.max((DLC ? 150 : 96) * d, (G.H - (rows * h + (rows - 1) * gap)) / 2 - (DLC ? 6 : 10) * d);
    return CH.map((c, i) => ({ c, i, x: x0 + (i % cols) * (w + gap), y: y0 + Math.floor(i / cols) * (h + gap), w, h })); }
  function kutRow(G) { const cs = selCards(G), l = cs[cs.length - 1], d = G.d, w = Math.min(440 * d, G.W - 40 * d); return { x: (G.W - w) / 2, y: l.y + l.h + 16 * d, w, h: 44 * d }; }
  function kutBtn(G) { const r = kutRow(G); return { x: r.x, y: r.y, w: r.w * .6 - 4 * G.d, h: r.h }; }
  function bestBtn(G) { const r = kutRow(G); return { x: r.x + r.w * .6 + 4 * G.d, y: r.y, w: r.w * .4 - 4 * G.d, h: r.h }; }
  /* ---------- BESTIÁRIUM (a karakterválasztóból: gomb vagy B) ---------- */
  const BFAM = { kert: ['Völgy átkai', '#9aae4a'], sivatag: ['Puszta népe', '#e0aa4c'], varos: ['Aszályvár serege', '#b08a7a'], meder: ['Halott folyó', '#8aa08a'], halo: ['Szilárd árnyai', '#e0503c'], harag: ['Szilárd haragja', '#ff8a3a'], lap: ['Ködláp népe', '#7ad0b0'], so: ['Sóbányák népe', '#cfe0ee'], boss: ['Bossok', '#ffd23f'] };
  const BDESC = {
    kodkiralyno: 'A Ködlápi Szentély úrnője. Ködfallal kerít be, tükörképei közé rejtőzik, és fagyos lehelete végigsöpör a lápon.',
    mordak: 'A sóbányák mélyén kristállyá dermedt sárkány. Sólehelete széles sávban pusztít, farkcsapásai megrengetik a tárnát, és rád zuhan.',
    leviatan: 'A halott folyó medrében heverő óriás csontváza, amely újra megmozdult. Árhullámot küld, örvénybe ránt, és alád merül.',
    inkvizitor: 'A Szomjas Erőd vaspáncélos ítélőbírája. Máglyát gyújt köréd, láncos buzogánnyal söpör, és keresztrohammal tör rád.',
    watchdog: 'A Vízügyi Tanács időzítő-lovagja. Hármas rohammal tör rád, ugatás-hullámaival ellök, és ha húzod az időt, időtúllépés-ketrecbe zár.',
    kiraly: 'A kiszáradt kert ősi ura. Tüskespirált lő, töviskertet növeszt maga köré, és földrengéssel rázza meg a talajt.',
    ladder: 'A létralogika mestere a Vízügyi Tanácsból. Létrarácsot von a pálya fölé, és lépcsőzetes sorozatokkal söpör végig rajta.',
    fereg: 'A homok alatt úszó óriás. Alámerül, aztán alólad tör fel; homokhullámai messzire elérnek.',
    boszi: 'A Tanács Structured Text-boszorkánya. Kódspirált sző, teleportál, és átkokat ír rád.',
    szilard: 'Szikkadt Szilárd, az aszály okozója. Csuklyája alól csak két vörös szem világít, és a Tanács minden trükkjét ismeri.',
    szilard2: 'Szilárd második alakja, porviharból gyúrt testtel: gyorsabb, dühösebb, és messzebbre sújt.',
    isten: 'Az aszály istenévé lett Szilárd. Az ég felől ereszkedik alá; óriási, és szinte legyőzhetetlen.',
    isten2: 'A Napisten – Szilárd végső, felszabadult alakja. Napkorongokkal és napviharral perzsel.' };
  const BWHEN = { szilard2: 'Szilárd második alakja', isten: 'A harag után', isten2: 'Az Aszály Istenének második alakja' };
  let BLIST = null;
  function bestList() {
    if (BLIST) return BLIST; const R = window.ABR; if (!R || !R.EN) { loadArt(); return []; }
    const ord = ['kert', 'sivatag', 'varos', 'meder', 'halo', 'harag', 'lap', 'so'], L = [];
    if (DLC && !window.ABR2) { loadArt(); return []; }
    for (const f of ord) for (const e of [...R.EN, ...(DLC ? window.ABR2.EN2 : [])]) if (e[2] === f && ET[e[0]]) L.push({ id: e[0], n: e[1], f, role: e[3], desc: e[4], hp: e[5], sp: e[6] });
    for (const k of [...BOSSQ.map(b => b[1]), ...(DLC ? ['kodkiralyno', 'mordak', 'leviatan', 'inkvizitor'] : []), 'szilard2', 'isten', 'isten2']) if (ET[k] && !L.some(x => x.id === k)) L.push({ id: k, n: ET[k].n, f: 'boss', role: 'Boss', desc: BDESC[k] || '', boss: 1 });
    return BLIST = L;
  }
  const bestWhen = x => { if (x.boss) { const q = BOSSQ.find(b => b[1] === x.id); return DLC ? (BWHEN[x.id] || '') : q ? fmtT(q[0] * GM) + '-kor érkezik' : BWHEN[x.id] || ''; } if (DLC) return ''; const i = FAMS.indexOf(x.f); return i >= 0 ? fmtT(FAM_T[i] * GM) + '-tól' : x.f === 'harag' ? 'Szilárd haragja alatt' : ''; };
  function bestOpen() { S.besti = { t: 0, pg: 0, sel: null }; loadArt(); Sfx.blip(700, .07, 'square', .04); }
  function bestGrid(G) { const d = G.d, top = 104 * d, bot = G.H - 84 * d, gap = 10 * d, cw = Math.min(118 * d, (G.W - 24 * d - 2 * gap) / 3), ch = cw * 1.22;
    const cols = Math.max(3, Math.floor((Math.min(G.W, 980 * d) - 24 * d + gap) / (cw + gap))), rows = Math.max(1, Math.floor((bot - top + gap) / (ch + gap))), per = cols * rows;
    const L = bestList(), pages = Math.max(1, Math.ceil(L.length / per)), pg = Math.min(S.besti.pg, pages - 1); S.besti.pg = pg;
    const x0 = (G.W - (cols * cw + (cols - 1) * gap)) / 2, cards = L.slice(pg * per, pg * per + per).map((x, i) => ({ x: x0 + (i % cols) * (cw + gap), y: top + Math.floor(i / cols) * (ch + gap), w: cw, h: ch, e: x }));
    return { cards, pages, pg }; }
  const bestNav = G => { const d = G.d, y = G.H - 66 * d, h = 44 * d; return { prev: { x: G.W / 2 - 150 * d, y, w: 56 * d, h, t: '◀' }, close: { x: G.W / 2 - 80 * d, y, w: 160 * d, h, t: 'VISSZA' }, next: { x: G.W / 2 + 94 * d, y, w: 56 * d, h, t: '▶' } }; };
  function bestDown(G, x, y) {
    const b = S.besti; if (b.t < .15) return;
    if (b.sel) { b.sel = null; Sfx.blip(500, .05, 'square', .03); return; }
    const n = bestNav(G), gr = bestGrid(G);
    if (inR(n.close, x, y)) { S.besti = null; Sfx.blip(500, .06, 'square', .04); return; }
    if (inR(n.prev, x, y) && gr.pg > 0) { b.pg--; Sfx.blip(600, .05, 'square', .03); return; }
    if (inR(n.next, x, y) && gr.pg < gr.pages - 1) { b.pg++; Sfx.blip(600, .05, 'square', .03); return; }
    const c = gr.cards.find(c => inR(c, x, y)); if (c && best().s[c.e.id]) { b.sel = c.e.id; Sfx.blip(820, .06, 'square', .04); } }
  const SIL = {};
  function bestImg(id, seen) { const A = ART && ART[id]; if (!A || !A.im.complete || !A.im.naturalWidth) return null; if (seen) return A.im;
    if (!SIL[id]) { const c = document.createElement('canvas'); c.height = 160; c.width = Math.round(160 * (A.ar || 1)); const y = c.getContext('2d'); y.drawImage(A.im, 0, 0, c.width, c.height); y.globalCompositeOperation = 'source-atop'; y.fillStyle = '#0b0e15'; y.fillRect(0, 0, c.width, c.height); SIL[id] = c; }
    return SIL[id]; }
  function bestFit(g, im, ar, cx, cy, w, h) { if (!im) return; let iw = w, ih = w / (ar || 1); if (ih > h) { ih = h; iw = h * (ar || 1); } g.drawImage(im, cx - iw / 2, cy - ih / 2, iw, ih); }
  function bestWrap(g, t, x, y, mw, lh, max = 9) { const w = String(t).split(' '); let l = '', n = 0; for (const s of w) { const tt = l ? l + ' ' + s : s; if (g.measureText(tt).width > mw && l) { g.fillText(l, x, y + n * lh); l = s; if (++n >= max) return; } else l = tt; } if (l) g.fillText(l, x, y + n * lh); }
  function bestDraw(g, G) {
    const b = S.besti, d = G.d, W = G.W, H = G.H, a = Math.min(1, b.t * 6), bs = best(), L = bestList(); loadArt();
    g.save(); g.fillStyle = `rgba(2,4,9,${.95 * a})`; g.fillRect(0, 0, W, H); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.min(28 * d, W / 14)}px Cinzel, serif`; g.fillStyle = '#ffe29a'; g.fillText('BESTIÁRIUM', W / 2, 50 * d);
    const seenN = L.filter(x => bs.s[x.id]).length, killN = L.reduce((s, x) => s + (bs.k[x.id] || 0), 0);
    g.font = `700 ${12.5 * d}px Inter, sans-serif`; g.fillStyle = '#b9c4d2'; g.fillText(`Felfedezve: ${seenN} / ${L.length} · Legyőzve összesen: ${killN.toLocaleString('hu-HU')}`, W / 2, 78 * d);
    const gr = bestGrid(G);
    for (const c of gr.cards) { const e = c.e, seen = !!bs.s[e.id], fam = BFAM[e.f] || BFAM.boss, A = ART && ART[e.id];
      g.fillStyle = seen ? 'rgba(14,24,44,.96)' : 'rgba(16,18,24,.96)'; rrp(g, c.x, c.y, c.w, c.h, 12 * d);
      g.strokeStyle = seen ? fam[1] : 'rgba(255,255,255,.1)'; g.globalAlpha = a * (seen ? .7 : 1); g.lineWidth = (e.boss && seen ? 2 : 1.2) * d; g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 12 * d); g.stroke(); g.globalAlpha = a;
      bestFit(g, bestImg(e.id, seen), A ? A.ar : 1, c.x + c.w / 2, c.y + c.h * .4, c.w * .82, c.h * .62);
      g.font = `800 ${Math.min(11.5 * d, c.w / 9)}px Inter, sans-serif`; g.fillStyle = seen ? '#fff' : '#6b7483'; g.fillText(seen ? e.n : '???', c.x + c.w / 2, c.y + c.h * .8, c.w - 10 * d);
      const k = bs.k[e.id] || 0; g.font = `600 ${10 * d}px Inter, sans-serif`; g.fillStyle = seen ? fam[1] : 'rgba(255,255,255,.25)'; g.fillText(seen ? (k ? '× ' + k.toLocaleString('hu-HU') : fam[0]) : '', c.x + c.w / 2, c.y + c.h * .92, c.w - 10 * d); }
    const nv = bestNav(G); btn(g, G, Object.assign({ off: gr.pg <= 0 }, nv.prev)); btn(g, G, nv.close); btn(g, G, Object.assign({ off: gr.pg >= gr.pages - 1 }, nv.next));
    if (gr.pages > 1) { g.font = `700 ${11 * d}px Inter, sans-serif`; g.fillStyle = 'rgba(255,255,255,.45)'; g.fillText((gr.pg + 1) + ' / ' + gr.pages, W / 2, nv.close.y - 12 * d); }
    if (!L.length) { g.font = `600 ${13 * d}px Inter, sans-serif`; g.fillStyle = '#b9c4d2'; g.fillText('Betöltés…', W / 2, H / 2); }
    // részletek
    const e = b.sel && L.find(x => x.id === b.sel);
    if (e) { const fam = BFAM[e.f] || BFAM.boss, A = ART && ART[e.id], pw = Math.min(W - 24 * d, 640 * d), ph = Math.min(H - 40 * d, 420 * d), px = (W - pw) / 2, py = (H - ph) / 2, wide = pw > 480 * d;
      g.fillStyle = 'rgba(2,4,9,.75)'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(12,20,38,.99)'; rrp(g, px, py, pw, ph, 16 * d); g.strokeStyle = fam[1]; g.lineWidth = 2 * d; g.beginPath(); g.roundRect(px, py, pw, ph, 16 * d); g.stroke();
      const iw = wide ? pw * .38 : pw - 32 * d, ih = wide ? ph - 40 * d : ph * .36; bestFit(g, bestImg(e.id, 1), A ? A.ar : 1, px + 16 * d + iw / 2, py + 20 * d + ih / 2, iw, ih);
      const tx = wide ? px + iw + 32 * d : px + 18 * d, tw = wide ? pw - iw - 50 * d : pw - 36 * d; let ty = wide ? py + 34 * d : py + ih + 34 * d;
      g.textAlign = 'left'; g.font = `900 ${Math.min(20 * d, tw / 12)}px Cinzel, serif`; g.fillStyle = '#ffe29a'; g.fillText(e.n, tx, ty, tw); ty += 22 * d;
      g.font = `700 ${11.5 * d}px Inter, sans-serif`; g.fillStyle = fam[1]; g.fillText([fam[0], e.role, bestWhen(e)].filter(Boolean).join(' · '), tx, ty, tw); ty += 22 * d;
      const T = ET[e.id];
      if (e.boss) { g.font = `700 ${12 * d}px Inter, sans-serif`; g.fillStyle = '#e6f2ff'; g.fillText('Élet: ' + T.hp.toLocaleString('hu-HU') + '   ·   Sebzés: ' + T.dmg, tx, ty, tw); ty += 20 * d; }
      else for (const [l, v] of [['Élet', e.hp], ['Sebesség', e.sp]]) { g.font = `700 ${11.5 * d}px Inter, sans-serif`; g.fillStyle = '#b9c4d2'; g.fillText(l, tx, ty); for (let i = 0; i < 5; i++) { g.fillStyle = i < v ? fam[1] : 'rgba(255,255,255,.14)'; rrp(g, tx + 76 * d + i * 18 * d, ty - 5 * d, 14 * d, 10 * d, 3 * d); } ty += 18 * d; }
      ty += 8 * d; g.font = `500 ${12.5 * d}px Inter, sans-serif`; g.fillStyle = '#e8e2d4'; bestWrap(g, e.desc, tx, ty, tw, 17 * d, wide ? 9 : 5);
      g.font = `800 ${12 * d}px Inter, sans-serif`; g.fillStyle = '#ffd23f'; g.fillText('Legyőzve: ' + (bs.k[e.id] || 0).toLocaleString('hu-HU') + '×', tx, py + ph - 22 * d, tw);
      g.textAlign = 'center'; }
    g.restore(); }
  function shopRows(G) { const d = G.d, cols = G.W / d > 700 ? 2 : 1, cw = Math.min((G.W - 30 * d) / cols, 400 * d), rh = Math.min(58 * d, (G.H - 200 * d) / Math.ceil(META.length / cols)), x0 = (G.W - cols * cw) / 2;
    return META.map((u, i) => ({ u, i, x: x0 + (i % cols) * cw + 4 * d, y: 112 * d + Math.floor(i / cols) * rh, w: cw - 8 * d, h: rh - 6 * d })); }
  const shopClose = G => ({ x: G.W / 2 - 90 * G.d, y: G.H - 70 * G.d, w: 180 * G.d, h: 44 * G.d, t: 'VISSZA' });
  function selPick(G, i) { const c = CH[i]; if (!c || S.sel.t < .25) return; S.sel.i = i; if (!chOpen(c)) { S.sel.shake = .35; Sfx.blip(150, .15, 'square', .05, .7); return; }
    S.ch = c.id; S.up = { [c.w]: 1 }; S.sigK = sigKeys(); S.sel = null; S.shop = null; S.meta = metaGet(); S.rr = 3 + (S.meta.rr || 0); S.rev = S.meta.rev || 0; stats(); S.P.hp = S.P.mhp; Sfx.coin(); S.started = 1; if (DLC) dlcStart(); }

  /* ---------- statisztika a kör végén ---------- */
  function showStats() {
    const ov = document.querySelector('#pOver > div'), row = ov && ov.querySelector('.row'); if (!row) return; let el = document.getElementById('aszbStat');
    if (!el) { el = document.createElement('div'); el.id = 'aszbStat'; el.style.cssText = 'margin:.6rem auto .9rem;max-width:360px;max-height:48vh;overflow:auto;font:600 .82rem Inter,sans-serif;color:#c9d6e6;text-align:left'; ov.insertBefore(el, row); }
    const c = CH.find(c => c.id === S.ch) || CH[0], tot = Object.values(S.dmgBy).reduce((a, b) => a + b, 0) || 1, list = Object.entries(S.dmgBy).sort((a, b) => b[1] - a[1]).slice(0, 8);
    el.innerHTML = `<div style="display:flex;justify-content:space-between;gap:.6rem;flex-wrap:wrap;margin-bottom:.5rem"><span>⏱ ${fmtT(S.t)}</span><span>💀 ${S.kills.toLocaleString('hu-HU')}</span><span>⭐ ${S.P.lvl}. szint</span><span>👤 ${c.n}</span><span style="color:#ffd23f">◉ ${S.gold} arany</span></div>`
      + list.map(([k, v]) => `<div style="display:flex;align-items:center;gap:.5rem;margin:.18rem 0"><span style="flex:0 0 46%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${UP[k] ? UP[k].n : k}</span><span style="flex:1;height:.5rem;border-radius:.25rem;background:rgba(255,255,255,.08);overflow:hidden"><span style="display:block;height:100%;width:${Math.max(2, v / tot * 100).toFixed(1)}%;background:${UP[k] && UP[k].evo ? '#ffd23f' : '#3aa6f5'}"></span></span><span style="flex:0 0 3.6rem;text-align:right">${Math.round(v).toLocaleString('hu-HU')}</span></div>`).join('');
    const chip = k => { const u = UP[k], ev = u.evo, fz = S.fused.includes(k), lvv = lv(k); return `<span title="${u.n}" style="display:inline-flex;align-items:center;gap:.3rem;margin:.15rem;padding:.15rem .45rem .15rem .2rem;border-radius:999px;background:${ev ? 'rgba(255,210,63,.14)' : 'rgba(255,255,255,.06)'};border:1px solid ${fz ? '#ff8a2a' : ev ? '#e8b656' : 'rgba(120,190,255,.25)'}"><img src="${icoURL(k)}" width="22" height="22" alt=""><span style="max-width:9.5rem;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${u.n}</span><b style="color:${ev || lvv >= mxl(k) ? '#ffd23f' : '#bfe6ff'}">${ev ? '★' : lvv}</b></span>`; };
    const ks = Object.keys(S.up).filter(k => UP[k] && !UP[k].sp), ws = ks.filter(isW), ps = ks.filter(k => !isW(k)), fzs = [];
    if (S.fz) fzs.push('Saját: ' + FZ[S.fz].n); for (let i = 0; i < S.pf.length; i += 2) fzs.push('Tárgy: ' + UP[S.pf[i]].n + ' + ' + UP[S.pf[i + 1]].n); const wfk = Object.keys(S.wf); for (let i = 0; i < wfk.length; i += 2) fzs.push('Fegyver: ' + wfk.slice(i, i + 2).map(k => UP[k].n).join(' + '));
    el.innerHTML += `<div style="margin:.7rem 0 .25rem;font:800 .74rem Inter,sans-serif;letter-spacing:.08em;color:#e8b656">FEGYVEREK</div><div>${ws.map(chip).join('')}</div>`
      + (ps.length ? `<div style="margin:.5rem 0 .25rem;font:800 .74rem Inter,sans-serif;letter-spacing:.08em;color:#e8b656">TÁRGYAK</div><div>${ps.map(chip).join('')}</div>` : '')
      + (fzs.length ? `<div style="margin:.5rem 0 .25rem;font:800 .74rem Inter,sans-serif;letter-spacing:.08em;color:#ff8a2a">FÚZIÓK</div>${fzs.map(f => `<div style="margin:.1rem 0">${f}</div>`).join('')}` : '');
    el.hidden = false;
  }
  const ICU = {}; function icoURL(k) { if (ICU[k]) return ICU[k]; const c = document.createElement('canvas'); c.width = c.height = 48; ico(c.getContext('2d'), k, 24, 24, 44); return (ICU[k] = c.toDataURL()); }
  const hideStats = () => { const el = document.getElementById('aszbStat'); if (el) el.hidden = true; };

  /* képernyőméretű segédrétegek (a felhők átfedése ne sötétítsen tovább) */
  const LAY = []; function layer(w, h, i = 0) { let c = LAY[i]; if (!c) c = LAY[i] = document.createElement('canvas'); if (c.width !== Math.ceil(w) || c.height !== Math.ceil(h)) { c.width = Math.ceil(w); c.height = Math.ceil(h); } return c; }
  /* ---------- rajz: ikonok ---------- */
  const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const rrp = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const ln = (g, a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  function heart(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.4, y - s * .1, x - s * .7, y - s * 1.1, x, y - s * .35); g.bezierCurveTo(x + s * .7, y - s * 1.1, x + s * 1.4, y - s * .1, x, y + s * .9); g.fill(); }
  function drop(g, x, y, s) { g.beginPath(); g.moveTo(x, y - s * 1.3); g.bezierCurveTo(x + s * 1.1, y - s * .1, x + s * .95, y + s, x, y + s); g.bezierCurveTo(x - s * .95, y + s, x - s * 1.1, y - s * .1, x, y - s * 1.3); g.fill(); }
  function canShape(g, c1, c2) { g.fillStyle = c1; rrp(g, -7, -4, 11, 10, 2); g.strokeStyle = c1; g.lineWidth = 2.2; g.lineCap = 'round'; ln(g, 3, 0, 10, -6); g.beginPath(); g.arc(-1.5, -5, 4, Math.PI, 0); g.stroke(); g.fillStyle = c2; g.fillRect(-7, 1, 11, 2); }
  const IC = {
    pisztoly(g) { g.fillStyle = '#2f8fe0'; rrp(g, -9, -6, 15, 7, 2); g.fillRect(-7, 0, 5, 8); g.fillStyle = '#e8b656'; g.fillRect(6, -4.5, 4, 4); g.fillStyle = '#9fdcff'; circ(g, -3, -2.5, 2); },
    por(g) { canShape(g, '#8a6a3c', '#5a3f1e'); g.fillStyle = '#d8b98a'; for (const [x, y] of [[11, -8], [9, -10], [12, -11]]) circ(g, x, y, 1.3); },
    szoro(g) { g.fillStyle = '#e8b656'; g.fillRect(-2, 1, 4, 9); rrp(g, -6, -2, 12, 4, 2); g.fillStyle = '#6cc6ff'; for (const a of [-2.4, -1.57, -.74]) circ(g, Math.cos(a) * 9, -1 + Math.sin(a) * 9, 1.9); },
    ostor(g) { g.strokeStyle = '#2fa24a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-9, 7); g.bezierCurveTo(-9, -10, 6, 8, 9, -7); g.stroke(); g.fillStyle = '#e8b656'; circ(g, 9, -7, 2.6); },
    bomba(g) { g.fillStyle = '#1a6fb8'; g.fillRect(-1.5, -10.5, 3, 4); g.fillStyle = '#3aa6f5'; circ(g, 0, 1, 8); g.fillStyle = 'rgba(255,255,255,.7)'; circ(g, -3, -2, 2.2); },
    felho(g) { g.fillStyle = '#c9d3de'; circ(g, -4, -3, 5); circ(g, 3, -5, 6); circ(g, 7, -1, 4); g.fillRect(-8, -3, 16, 5); g.strokeStyle = '#6cc6ff'; g.lineWidth = 1.8; g.lineCap = 'round'; for (const i of [-5, 0, 5]) ln(g, i, 5, i - 2, 10); },
    pocsolya(g) { g.fillStyle = '#3aa6f5'; g.beginPath(); g.ellipse(0, 3, 10, 5.5, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, 3, 5, 2.4, 0, 0, TAU); g.stroke(); },
    sugar(g) { g.fillStyle = '#46525f'; rrp(g, -10, -3, 8, 6, 2); g.strokeStyle = '#8fd4ff'; g.lineWidth = 3; g.lineCap = 'round'; ln(g, -2, 0, 10, 0); g.strokeStyle = '#fff'; g.lineWidth = 1; ln(g, 0, 0, 10, 0); g.fillStyle = '#8fd4ff'; circ(g, 10, -3, 1.2); circ(g, 9, 3, 1.2); },
    rainbird(g) { g.fillStyle = '#46525f'; g.fillRect(-1.5, 2, 3, 8); g.fillStyle = '#2f9e4f'; rrp(g, -5, -2, 10, 5, 2); g.strokeStyle = 'rgba(108,198,255,.9)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 9, -2.6, -.5); g.stroke(); g.fillStyle = '#e8b656'; g.fillRect(3, -4, 5, 2); },
    kanna(g) { canShape(g, '#2f9e4f', '#1d6b33'); g.strokeStyle = '#6cc6ff'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 11, .3, 1.4); g.stroke(); },
    gejzir(g) { g.fillStyle = '#7a5a30'; g.beginPath(); g.ellipse(0, 7, 10, 3, 0, 0, TAU); g.fill(); g.fillStyle = '#6cc6ff'; g.beginPath(); g.moveTo(-4, 7); g.quadraticCurveTo(-5, -4, -1, -9); g.quadraticCurveTo(0, -11, 1, -9); g.quadraticCurveTo(5, -4, 4, 7); g.fill(); g.fillStyle = '#fff'; circ(g, -1, -2, 1.3); },
    jeg(g) { g.fillStyle = '#bfe9ff'; for (const [x, y, a] of [[-5, 2, .3], [3, -3, -.4], [5, 5, .9]]) { g.save(); g.translate(x, y); g.rotate(a); rrp(g, -3.5, -3.5, 7, 7, 1.5); g.restore(); } g.fillStyle = '#fff'; circ(g, 2, -5, 1); },
    heli(g) { g.fillStyle = '#e8833a'; rrp(g, -7, -3, 12, 8, 3); g.fillStyle = '#fff'; g.fillRect(-7, 0, 12, 1.6); g.fillStyle = '#9fdcff'; rrp(g, 1, -2, 4, 4, 1.5); g.strokeStyle = '#46525f'; g.lineWidth = 1.6; ln(g, -11, -6, 9, -6); ln(g, -9, -8, 7, -8); ln(g, -1, -8, -1, -3); g.fillStyle = '#46525f'; g.fillRect(-6, 5, 1.5, 3); g.fillRect(2, 5, 1.5, 3); g.fillRect(-8, 7.5, 12, 1.4); },
    cso(g) { g.strokeStyle = '#2b2f36'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, -5); g.bezierCurveTo(-2, -8, 2, 6, 10, 2); g.stroke(); g.fillStyle = '#6cc6ff'; for (const [x, y] of [[-6, 0], [0, 4], [6, 7]]) drop(g, x, y, 1.8); },
    csizma(g) { g.fillStyle = '#ffd23f'; rrp(g, -5, -10, 7, 15, 2); rrp(g, -5, 1, 13, 7, 3); g.fillStyle = '#b8860b'; g.fillRect(-5, 7, 13, 1.8); },
    vitamin(g) { g.fillStyle = '#ff5a4d'; heart(g, 0, 0, 8.5); g.fillStyle = '#fff'; g.fillRect(-1.2, -4, 2.4, 8); g.fillRect(-4, -1.2, 8, 2.4); },
    magnes(g) { g.strokeStyle = '#ff5a4d'; g.lineWidth = 5; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-6, 7); g.lineTo(-6, -1); g.arc(0, -1, 6, Math.PI, 0); g.lineTo(6, 7); g.stroke(); g.fillStyle = '#e6edf5'; g.fillRect(-8.5, 5, 5, 4); g.fillRect(3.5, 5, 5, 4); },
    nyomas(g) { g.fillStyle = '#e6edf5'; circ(g, 0, 0, 9); g.strokeStyle = '#46525f'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.stroke(); g.strokeStyle = '#ff5a4d'; g.lineCap = 'round'; ln(g, 0, 0, 5, -5); g.fillStyle = '#46525f'; circ(g, 0, 0, 1.8); },
    idozito(g) { g.fillStyle = '#0b1a2a'; circ(g, 0, 0, 9); g.strokeStyle = '#e8b656'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.stroke(); ln(g, 0, 0, 0, -6); ln(g, 0, 0, 4, 2); },
    fuvoka(g) { g.fillStyle = 'rgba(108,198,255,.85)'; g.beginPath(); g.moveTo(-4, 0); g.lineTo(10, -9); g.lineTo(10, 9); g.fill(); g.fillStyle = '#e8b656'; g.fillRect(-10, -2.5, 7, 5); },
    kesztyu(g) { g.fillStyle = '#3fa34d'; rrp(g, -6, -4, 11, 12, 3); for (let i = 0; i < 4; i++) rrp(g, -6 + i * 2.8, -10, 2.4, 8, 1.2); rrp(g, 4, -3, 5, 3, 1.5); g.fillStyle = '#e8b656'; g.fillRect(-7, 6, 13, 3); },
    gyujto(g) { g.fillStyle = '#5a6b7c'; rrp(g, -7, -4, 14, 13, 2); g.fillStyle = '#3aa6f5'; g.fillRect(-6, 1, 12, 7); g.fillStyle = '#46525f'; g.fillRect(-9, -6, 18, 2.5); g.fillStyle = '#6cc6ff'; drop(g, 0, -9, 2); },
    tartaly(g) { g.fillStyle = '#c9d3de'; rrp(g, -6, -9, 12, 18, 5); g.fillStyle = '#3aa6f5'; rrp(g, -6, -1, 12, 10, 4); g.fillStyle = '#46525f'; g.fillRect(-2, -11, 4, 3); g.fillStyle = '#fff'; g.fillRect(-1, 2, 2, 5); g.fillRect(-2.5, 3.5, 5, 2); },
    lohere(g) { g.fillStyle = '#3fbf5a'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; heart(g, Math.cos(a) * 4.5, Math.sin(a) * 4.5, 3.6); } g.strokeStyle = '#2a7d3a'; g.lineWidth = 1.8; ln(g, 0, 0, 4, 10); },
    hosszabbito(g) { g.fillStyle = '#e6edf5'; rrp(g, -9, -5, 12, 10, 2); g.fillStyle = '#46525f'; circ(g, -6, -1, 1.2); circ(g, -2, -1, 1.2); g.strokeStyle = '#ff7a1a'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(3, 0); g.bezierCurveTo(9, 0, 6, 8, 10, 8); g.stroke(); },
    gyogy(g) { g.fillStyle = '#3aa6f5'; drop(g, 0, 1, 7.5); g.fillStyle = '#fff'; g.fillRect(-1.2, -2, 2.4, 8); g.fillRect(-4, .8, 8, 2.4); },
    pont(g) { g.fillStyle = '#ffd23f'; drop(g, 0, 1, 7.5); g.fillStyle = 'rgba(255,255,255,.75)'; circ(g, -2.5, 1.5, 1.8); },
    /* saját fegyverek */
    kasza(g) { g.strokeStyle = '#7a4a24'; g.lineWidth = 2.4; g.lineCap = 'round'; ln(g, -6, 10, 4, -9); g.fillStyle = '#c9d3de'; g.beginPath(); g.moveTo(4, -9); g.quadraticCurveTo(-8, -12, -11, -2); g.quadraticCurveTo(-5, -7, 3, -6); g.closePath(); g.fill(); g.strokeStyle = '#6cc6ff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-10, -3); g.quadraticCurveTo(-6, -9, 2, -8); g.stroke(); },
    kalapacs(g) { g.save(); g.rotate(-.5); g.fillStyle = '#7a4a24'; g.fillRect(-1.5, -2, 3, 13); g.fillStyle = '#5a6672'; rrp(g, -8, -9, 16, 8, 1.5); g.fillStyle = '#8c98a6'; g.fillRect(-8, -9, 16, 2.5); g.fillStyle = '#3aa6f5'; circ(g, 0, -5, 1.8); g.restore(); },
    kard(g) { g.save(); g.rotate(-.75); g.fillStyle = '#bfe9ff'; g.beginPath(); g.moveTo(-2, 4); g.lineTo(-2, -10); g.lineTo(0, -13); g.lineTo(2, -10); g.lineTo(2, 4); g.fill(); g.fillStyle = '#e8b656'; g.fillRect(-6, 4, 12, 2.4); g.fillStyle = '#7a4a24'; g.fillRect(-1.3, 6, 2.6, 6); g.restore(); g.strokeStyle = 'rgba(108,198,255,.7)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 10, -2.6, -.3); g.stroke(); },
    lanc(g) { g.strokeStyle = '#8c98a6'; g.lineWidth = 1.6; g.setLineDash([2, 1.5]); ln(g, -9, 9, 2, -2); g.setLineDash([]); g.fillStyle = '#46525f'; circ(g, 4, -4, 6); g.fillStyle = '#8c98a6'; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.beginPath(); g.moveTo(4 + Math.cos(a) * 5.5, -4 + Math.sin(a) * 5.5); g.lineTo(4 + Math.cos(a + .26) * 8.5, -4 + Math.sin(a + .26) * 8.5); g.lineTo(4 + Math.cos(a + .52) * 5.5, -4 + Math.sin(a + .52) * 5.5); g.fill(); } g.fillStyle = '#3aa6f5'; circ(g, 4, -4, 1.8); },
    orbpajzs(g) { g.strokeStyle = 'rgba(108,198,255,.6)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.stroke(); for (const a of [-.6, 2.5]) { g.save(); g.translate(Math.cos(a) * 9, Math.sin(a) * 9); g.rotate(a + Math.PI / 2); g.fillStyle = '#c9d3de'; g.beginPath(); g.moveTo(-5, -4); g.lineTo(5, -4); g.lineTo(5, 1); g.quadraticCurveTo(0, 6, -5, 1); g.closePath(); g.fill(); g.restore(); } g.fillStyle = '#3aa6f5'; circ(g, 0, 0, 2.4); },
    sisak(g) { g.fillStyle = '#6a7040'; g.beginPath(); g.arc(0, 2, 9, Math.PI, 0); g.fill(); g.fillRect(-11, 1, 22, 3); g.fillStyle = '#4e5a2e'; g.fillRect(-9, -2, 18, 2); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(-3, -3, 3, 1.5, -.4, 0, TAU); g.fill(); },
    kopeny(g) { g.fillStyle = '#2a5ab8'; g.beginPath(); g.moveTo(-3, -9); g.lineTo(3, -9); g.lineTo(9, 9); g.lineTo(-9, 9); g.closePath(); g.fill(); g.fillStyle = '#6cc6ff'; g.fillRect(-3, -10, 6, 3); for (const x of [-4, 0, 4]) { g.fillStyle = '#9fdcff'; drop(g, x, 4, 1.4); } },
    tuskevert(g) { g.fillStyle = '#5a6672'; g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, -8); g.lineTo(9, 2); g.quadraticCurveTo(0, 11, -9, 2); g.closePath(); g.fill(); g.fillStyle = '#c9d3de'; for (const [x, y, a] of [[-9, -6, -2.4], [9, -6, -.7], [-9, 2, 2.8], [9, 2, .3], [0, -9, -1.57]]) { g.beginPath(); g.moveTo(x + Math.cos(a + 1.6) * 2, y + Math.sin(a + 1.6) * 2); g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.lineTo(x + Math.cos(a - 1.6) * 2, y + Math.sin(a - 1.6) * 2); g.fill(); } },
    pajzs(g) { g.fillStyle = 'rgba(108,198,255,.3)'; circ(g, 0, 0, 10); g.strokeStyle = '#6cc6ff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.stroke(); g.fillStyle = '#bfe9ff'; g.beginPath(); g.moveTo(0, -6); g.lineTo(5, -3.5); g.lineTo(4, 3); g.lineTo(0, 7); g.lineTo(-4, 3); g.lineTo(-5, -3.5); g.closePath(); g.fill(); g.fillStyle = '#3aa6f5'; drop(g, 0, 0, 2.4); },
    vert(g) { g.fillStyle = '#9aa3ae'; g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, -8); g.lineTo(9, 2); g.quadraticCurveTo(0, 11, -9, 2); g.closePath(); g.fill(); g.fillStyle = '#c9d3de'; g.fillRect(-1.2, -8, 2.4, 15); g.fillStyle = '#5a6672'; for (const [x, y] of [[-5, -5], [5, -5], [-5, 1], [5, 1]]) circ(g, x, y, 1); },
    aranyfej(g) { g.strokeStyle = '#7a4a24'; g.lineWidth = 2.6; g.lineCap = 'round'; ln(g, -6, 10, 2, -2); g.fillStyle = '#ffd23f'; rrp(g, -1, -7, 8, 6, 1.5); g.fillRect(-6, -6, 18, 2.4); g.fillStyle = 'rgba(255,236,150,.6)'; circ(g, 3, -5, 7); g.fillStyle = '#ffd23f'; circ(g, 3, -5, 2.4); },
    rele(g) { g.save(); g.rotate(.3); g.fillStyle = '#2a5ab8'; rrp(g, -7, -7, 14, 14, 2); g.strokeStyle = '#bfe8ff'; g.lineWidth = 1.6; g.strokeRect(-3.5, -3.5, 7, 7); g.restore(); g.fillStyle = 'rgba(108,198,255,.5)'; circ(g, 8, -8, 2.4); },
    veszgomb(g) { g.fillStyle = '#e8c030'; rrp(g, -9, -1, 18, 10, 2); g.fillStyle = '#d8342a'; g.beginPath(); g.ellipse(0, -1, 7.5, 5, 0, Math.PI, 0); g.fill(); g.fillRect(-7.5, -2, 15, 2.5); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-2.5, -4, 2.4, 1.2, 0, 0, TAU); g.fill(); },
    pid(g) { g.strokeStyle = '#5ad8e0'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .3, r = 1 + i * .23; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); g.fillStyle = '#bff4f8'; circ(g, 0, 0, 1.8); },
    ak63(g) { g.fillStyle = '#7a4a24'; g.beginPath(); g.moveTo(-11, -1); g.lineTo(-5, -3); g.lineTo(-4, 2); g.lineTo(-10, 4); g.fill(); g.fillStyle = '#3a3a40'; g.fillRect(-5, -3, 11, 4); g.fillRect(6, -2.4, 6, 2); g.fillStyle = '#ffd23f'; g.fillRect(11, -3, 2, 3); g.fillStyle = '#4fb7ff'; g.beginPath(); g.moveTo(-1, 1); g.quadraticCurveTo(1, 7, -3, 10); g.lineTo(1, 10); g.quadraticCurveTo(4, 6, 2, 1); g.fill(); },
    pkm(g) { g.fillStyle = '#7a4a24'; g.fillRect(-12, -2, 6, 4); g.fillStyle = '#2a2a30'; g.fillRect(-6, -4, 12, 6); g.fillRect(6, -2.5, 7, 2.4); g.fillStyle = '#ffd23f'; g.fillRect(12, -3.4, 2, 3.4); g.fillStyle = '#e8b656'; for (let i = 0; i < 4; i++) g.fillRect(-4 + i * 2.6, -7, 1.6, 3); g.fillStyle = '#4fb7ff'; rrp(g, -4, 2, 8, 7, 1.5); },
    orjarat(g) { g.strokeStyle = '#ffaa3c'; g.lineWidth = 1.8; for (const r of [4, 7.5, 11]) { g.globalAlpha = 1.2 - r / 11; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#c9d3de'; circ(g, 0, 0, 2.6); },
    szentviz(g) { g.fillStyle = 'rgba(255,236,150,.35)'; circ(g, 0, 0, 10.5); g.fillStyle = '#ffd23f'; g.fillRect(-1.4, -9, 2.8, 12); g.fillRect(-5, -5.4, 10, 2.8); g.fillStyle = '#4fb7ff'; drop(g, 0, 7, 2.6); },
    jeglandzsa(g) { g.save(); g.rotate(-.7); g.fillStyle = 'rgba(140,220,255,.4)'; rrp(g, -11, -3, 22, 6, 3); g.fillStyle = '#eafcff'; g.beginPath(); g.moveTo(12, 0); g.lineTo(2, -3.4); g.lineTo(-10, -1.4); g.lineTo(-10, 1.4); g.lineTo(2, 3.4); g.fill(); g.restore(); },
    tuskeszor(g) { g.strokeStyle = '#9ed66a'; g.lineWidth = 1.8; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ln(g, Math.cos(a) * 4, Math.sin(a) * 4, Math.cos(a) * 11, Math.sin(a) * 11); } g.fillStyle = '#4e8a32'; circ(g, 0, 0, 4.5); },
    letra(g) { g.strokeStyle = '#8c98a6'; g.lineWidth = 1.6; ln(g, -6, -10, -6, 10); ln(g, 6, -10, 6, 10); for (const y of [-6, 0, 6]) ln(g, -6, y, 6, y); g.strokeStyle = '#fff6b0'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-9, -9); g.lineTo(1, -2); g.lineTo(-3, 1); g.lineTo(9, 9); g.stroke(); },
    homokhullam(g) { g.fillStyle = '#d8b98a'; g.beginPath(); g.moveTo(-11, 8); g.quadraticCurveTo(-4, -10, 4, -2); g.quadraticCurveTo(8, 2, 11, -4); g.lineTo(11, 8); g.closePath(); g.fill(); g.strokeStyle = '#f3e2c0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-8, 3); g.quadraticCurveTo(-3, -6, 3, 0); g.stroke(); },
    kodatok(g) { g.fillStyle = 'rgba(170,90,255,.35)'; circ(g, 0, 0, 10); g.fillStyle = '#c99cff'; g.font = '900 10px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(':=', 0, .5); g.strokeStyle = '#7a3ad8'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.stroke(); },
  };
  function ico(g, k, x, y, s) { g.save(); g.translate(x, y); g.scale(s / 24, s / 24); const u = UP[k];
    if (u && u.evo) { g.fillStyle = 'rgba(255,210,63,.3)'; circ(g, 0, 0, 12); g.strokeStyle = u.fz ? '#ff8a2a' : '#ffd23f'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 11.5, 0, TAU); g.stroke(); IC[u.from](g);
      g.fillStyle = '#ffd23f'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2 : 4.4; g.lineTo(8 + Math.cos(a) * r, -8 + Math.sin(a) * r); } g.fill(); }
    else IC[k](g); g.restore(); }

  /* ---------- rajz: előre kirajzolt ellenségek és talaj ---------- */
  function cactus(x, king) {
    x.fillStyle = king ? '#2f7d3a' : '#3f9c49'; rrp(x, -.55, -1.1, 1.1, 2.1, .5); rrp(x, -1.1, -.45, .38, .8, .19); x.fillRect(-.9, .1, .45, .26); rrp(x, .72, -.7, .38, .8, .19); x.fillRect(.45, -.15, .45, .26);
    x.strokeStyle = king ? '#1d5a27' : '#2a7434'; x.lineWidth = .07; for (const i of [-.26, 0, .26]) ln(x, i, -.85, i, .85);
    x.strokeStyle = 'rgba(235,255,210,.75)'; x.lineWidth = .045; for (let i = 0; i < 5; i++) { ln(x, -.55, -.7 + i * .36, -.7, -.76 + i * .36); ln(x, .55, -.6 + i * .36, .7, -.66 + i * .36); }
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-.22, -.4, .15, .17, 0, 0, TAU); x.ellipse(.22, -.4, .15, .17, 0, 0, TAU); x.fill();
    x.fillStyle = king ? '#e5432a' : '#1a0d05'; circ(x, -.19, -.37, .075); circ(x, .19, -.37, .075);
    x.strokeStyle = '#12301a'; x.lineWidth = .09; x.lineCap = 'round'; ln(x, -.42, -.68, -.08, -.55); ln(x, .42, -.68, .08, -.55);
    x.lineWidth = .07; x.beginPath(); x.moveTo(-.22, -.03); x.lineTo(-.1, .07); x.lineTo(0, -.03); x.lineTo(.1, .07); x.lineTo(.22, -.03); x.stroke();
    if (king) { x.fillStyle = '#e8b656'; x.beginPath(); x.moveTo(-.46, -1.02); x.lineTo(-.52, -1.5); x.lineTo(-.23, -1.24); x.lineTo(0, -1.56); x.lineTo(.23, -1.24); x.lineTo(.52, -1.5); x.lineTo(.46, -1.02); x.fill(); x.fillStyle = '#ff5a4d'; circ(x, 0, -1.16, .08); }
    else { x.fillStyle = '#ff6fa8'; circ(x, 0, -1.12, .16); x.fillStyle = '#ffe29a'; circ(x, 0, -1.12, .06); }
  }
  function clod(x, s, eyes) { x.fillStyle = '#9c7a4c'; x.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .2, r = s * (.85 + (i % 3) * .08); x.lineTo(Math.cos(a) * r, Math.sin(a) * r * .9); } x.closePath(); x.fill();
    x.fillStyle = '#b9965c'; x.beginPath(); x.ellipse(-s * .15, -s * .3, s * .5, s * .3, -.2, 0, TAU); x.fill();
    x.strokeStyle = '#4a3018'; x.lineWidth = .07; x.lineCap = 'round'; x.beginPath(); x.moveTo(-s * .7, -s * .1); x.lineTo(-s * .2, s * .05); x.lineTo(-s * .05, s * .5); x.moveTo(-s * .2, s * .05); x.lineTo(s * .4, -s * .25); x.lineTo(s * .75, -s * .05); x.moveTo(s * .4, -s * .25); x.lineTo(s * .3, -s * .75); x.stroke();
    if (eyes) { x.fillStyle = '#ff7a1a'; x.beginPath(); x.ellipse(-s * .32, -s * .32, s * .14, s * .09, .3, 0, TAU); x.ellipse(s * .32, -s * .32, s * .14, s * .09, -.3, 0, TAU); x.fill();
      x.strokeStyle = '#2a1808'; x.lineWidth = .08; ln(x, -s * .55, -s * .55, -s * .15, -s * .42); ln(x, s * .55, -s * .55, s * .15, -s * .42); x.beginPath(); x.arc(0, s * .25, s * .22, Math.PI + .5, -.5); x.stroke(); } }
  function szilardShape(x, converted) {
    // köpeny
    x.fillStyle = '#7d5f37'; x.beginPath(); x.moveTo(-.42, -.55); x.lineTo(.42, -.55); x.lineTo(.72, 1.05); for (let i = 0; i <= 8; i++) x.lineTo(.72 - i * .18, 1.05 + (i % 2 ? .12 : -.02)); x.lineTo(-.72, 1.05); x.closePath(); x.fill();
    x.fillStyle = '#9a7746'; x.beginPath(); x.moveTo(-.2, -.5); x.lineTo(.2, -.5); x.lineTo(.08, 1.05); x.lineTo(-.18, 1.05); x.fill();
    x.strokeStyle = '#5a4022'; x.lineWidth = .05; for (const [a, b, c, d] of [[-.4, .2, -.25, .7], [.35, 0, .5, .6], [-.1, .5, .05, .95]]) ln(x, a, b, c, d);
    // karok, kanna
    x.strokeStyle = '#b98b55'; x.lineWidth = .11; x.lineCap = 'round'; ln(x, -.38, -.4, -.66, .25); ln(x, .38, -.4, .62, .02);
    x.fillStyle = converted ? '#5a7d9a' : '#7a6a52'; rrp(x, .48, -.02, .5, .4, .08); x.strokeStyle = x.fillStyle; x.lineWidth = .08; ln(x, .95, .08, 1.3, -.22); x.beginPath(); x.arc(.73, -.02, .16, Math.PI, 0); x.stroke();
    if (!converted) { x.strokeStyle = '#6b4a22'; x.lineWidth = .04; for (const [a, b] of [[.6, -.45], [.75, -.52], [.88, -.4]]) { ln(x, a, -.02, a + .02, b); } x.fillStyle = '#8d5a2b'; for (const [a, b] of [[.62, -.45], [.77, -.52], [.9, -.4]]) { x.beginPath(); x.ellipse(a, b, .07, .04, .6, 0, TAU); x.fill(); } }
    // fej
    x.fillStyle = '#b98b55'; x.beginPath(); x.ellipse(0, -.82, .29, .34, 0, 0, TAU); x.fill(); x.fillStyle = '#8f6a3c'; x.beginPath(); x.ellipse(-.14, -.7, .07, .12, 0, 0, TAU); x.ellipse(.14, -.7, .07, .12, 0, 0, TAU); x.fill();
    x.strokeStyle = '#5a3f1e'; x.lineWidth = .035; x.beginPath(); x.moveTo(-.2, -1.02); x.lineTo(-.1, -.92); x.lineTo(-.16, -.84); x.moveTo(.22, -.6); x.lineTo(.12, -.55); x.moveTo(.05, -.98); x.lineTo(.12, -.88); x.stroke();
    x.fillStyle = converted ? '#7ef0a4' : '#ffd23f'; x.beginPath(); x.ellipse(-.11, -.85, .07, .05, .25, 0, TAU); x.ellipse(.11, -.85, .07, .05, -.25, 0, TAU); x.fill();
    x.strokeStyle = '#3a2410'; x.lineWidth = .05; x.beginPath(); if (converted) x.arc(0, -.68, .1, .3, Math.PI - .3); else { x.moveTo(-.14, -.62); x.lineTo(-.07, -.66); x.lineTo(0, -.61); x.lineTo(.07, -.66); x.lineTo(.14, -.62); } x.stroke();
    // szalmakalap
    x.fillStyle = '#c9a24f'; x.beginPath(); x.ellipse(0, -1.08, .68, .15, 0, 0, TAU); x.fill(); rrp(x, -.3, -1.42, .6, .36, .12); x.fillStyle = '#8b2f22'; x.fillRect(-.3, -1.17, .6, .07);
    x.strokeStyle = '#a07e34'; x.lineWidth = .03; for (let i = 0; i < 7; i++) ln(x, -.6 + i * .2, -1.05, -.66 + i * .2 + (i % 2) * .08, -.92);
  }
  const LOOK = {
    gh: { pants: '#2a2a32', boot: '#6a4a2a', shirt: '#1e1e24', shirt2: '#2a3a8a', skin: '#f1c9a0', hair: '#5a3a24', cape: '#2a3a8a', trim: '#d8a030' },
    rl: { pants: '#4a3e30', boot: '#2a2420', shirt: '#8a8478', shirt2: '#5a3a24', skin: '#f1c9a0', hair: '#6a4428' },
    gt: { pants: '#141418', boot: '#1c2450', shirt: '#1c2450', shirt2: '#5a3a24', skin: '#f1c9a0', hair: '#e8c060', cape: '#1c2450', trim: '#d8a030' },
    kt: { pants: '#1e1e2a', boot: '#1c2450', shirt: '#1c2450', shirt2: '#5ad8e0', skin: '#f1c9a0', hair: '#4a2e1c', cape: '#1c2450', trim: '#5ad8e0' },
    zr: { pants: '#6a7040', boot: '#5a4632', shirt: '#8a8478', shirt2: '#5a3a24', skin: '#f1c9a0', hair: '#18161c', cape: '#2e6226' },
    bt: { pants: '#6a7040', boot: '#6a5a44', shirt: '#6a7040', shirt2: '#4e5a2e', skin: '#f1c9a0', hair: '#2a1a10' },
    kp: { pants: '#d8d0b8', boot: '#6a4a2a', shirt: '#f0ead8', shirt2: '#d8a030', skin: '#f1c9a0', hair: '#5a3a24', cape: '#e4dcc4', trim: '#d8a030' },
    vv: { pants: '#22306a', boot: '#1c2450', shirt: '#2a4a9a', shirt2: '#8ad8f0', skin: '#f1c9a0', hair: '#e8eef8', cape: '#22306a', trim: '#8ad8f0' }
  };
  function drawHero(g, id, mov, walk, t) {
    const BC = CH.find(c => c.id === id && c.boss); if (BC) { const A = ART && ART[BC.boss], bob = mov ? Math.abs(Math.cos(walk)) * 1.5 : 0, h = 46;
      if (A && A.im.complete && A.im.naturalWidth) g.drawImage(A.im, -h * A.ar / 2, 17 - h - bob, h * A.ar, h); else { g.fillStyle = '#3a3a44'; g.beginPath(); g.ellipse(0, -6 - bob, 11, 20, 0, 0, TAU); g.fill(); } return; }
    const L = LOOK[id] || LOOK.gh, b = mov ? Math.sin(walk) : 0, bob = mov ? Math.abs(Math.cos(walk)) * 1.5 : 0;
    /* hátsó rétegek: köpeny, tartály, seprű */
    if (L.cape) { g.fillStyle = L.cape; g.beginPath(); g.moveTo(-7, -6 - bob); g.lineTo(7, -6 - bob); g.lineTo(9, 12); g.lineTo(-11, 13); g.closePath(); g.fill(); if (L.trim) { g.strokeStyle = L.trim; g.lineWidth = 1; ln(g, -11, 13, 9, 12); } }
    if (id === 'zr') { g.strokeStyle = '#7a4a24'; g.lineWidth = 1.6; g.lineCap = 'round'; ln(g, -9, 8 - bob, 3, -22 - bob); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(1, -21 - bob); g.lineTo(7, -29 - bob); g.lineTo(9, -25 - bob); g.lineTo(4, -19 - bob); g.fill(); g.fillStyle = 'rgba(255,236,150,.35)'; circ(g, 5, -24 - bob, 6); }
    if (id === 'bt') { g.fillStyle = '#9aa3ae'; rrp(g, -14, -10 - bob, 9, 17, 3); g.fillStyle = '#4fb7ff'; rrp(g, -13, -6 - bob, 7, 9, 2); g.fillStyle = '#5a5f68'; g.fillRect(-12, -12 - bob, 4, 3); }
    /* lábak */
    g.fillStyle = L.pants; g.fillRect(-6, 6, 5, 8 + b * 2.5); g.fillRect(1, 6, 5, 8 - b * 2.5);
    g.fillStyle = L.boot; g.fillRect(-7, 13 + b * 2.5, 7, 3); g.fillRect(0, 13 - b * 2.5, 7, 3);
    g.translate(0, -bob);
    /* törzs */
    g.fillStyle = L.shirt; rrp(g, -8, -6, 16, 14, 4); g.fillStyle = L.shirt2; g.fillRect(-8, 3, 16, 2);
    if (id === 'gh') { g.fillStyle = '#4fb7ff'; drop(g, 3, -2, 1.6); g.fillStyle = L.cape; g.fillRect(-8, -6, 3, 13); g.fillStyle = L.trim; g.fillRect(-5.5, -6, 1, 13); }
    else if (id === 'rl') { g.fillStyle = '#3a3a44'; rrp(g, -4, -4, 7, 5, 1); g.fillStyle = '#4fb7ff'; g.fillRect(-3, -3, 5, 3); g.strokeStyle = '#c42a20'; g.lineWidth = 1; ln(g, -6, -4, -4, 4); }
    else if (id === 'gt') { g.fillStyle = '#f0f0f4'; g.fillRect(-2, -6, 4, 14); g.fillStyle = '#d8342a'; circ(g, 0, -3, 1.8); g.fillStyle = '#c4c8d0'; rrp(g, -10, -7, 6, 4, 2); rrp(g, 4, -7, 6, 4, 2); }
    else if (id === 'kt') { g.fillStyle = '#f0f0f4'; g.fillRect(-2, -6, 4, 6); g.fillStyle = '#5ad8e0'; drop(g, 0, -4, 1.3); }
    else if (id === 'zr') { g.fillStyle = '#ffd23f'; drop(g, 0, -2, 1.8); g.fillStyle = '#4e5a2e'; g.fillRect(-8, -6, 3, 3); g.fillRect(4, 0, 4, 3); }
    else if (id === 'bt') { g.fillStyle = '#4e5a2e'; g.fillRect(-6, -4, 4, 3); g.fillRect(2, 1, 5, 3); g.fillStyle = '#ffd23f'; drop(g, 4, -3, 1.2); g.strokeStyle = '#2e6226'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-10, 2); g.quadraticCurveTo(-8, 12, 2, 6); g.stroke(); }
    /* fegyver a kézben */
    if (id === 'gh') { g.strokeStyle = '#7a4a24'; g.lineWidth = 1.6; g.lineCap = 'round'; ln(g, 9, 14, 11, -16); g.fillStyle = '#ffd23f'; rrp(g, 8, -20, 6, 4, 1); g.fillRect(5, -19, 12, 1.6); g.fillStyle = `rgba(255,236,150,${.35 + .15 * Math.sin(t * 5)})`; circ(g, 11, -18, 5); }
    else if (id === 'rl') { g.save(); g.translate(14, -6 + Math.sin(t * 3) * 1.5); g.rotate(t); g.fillStyle = '#2a5ab8'; rrp(g, -3, -3, 6, 6, 1); g.strokeStyle = '#bfe8ff'; g.lineWidth = .8; g.strokeRect(-1.5, -1.5, 3, 3); g.restore(); }
    else if (id === 'gt') { g.fillStyle = '#e8c030'; rrp(g, 8, -1, 6, 4, 1); g.fillStyle = '#d8342a'; g.beginPath(); g.ellipse(11, -1, 2.6, 1.8, 0, Math.PI, 0); g.fill(); }
    else if (id === 'kt') { g.strokeStyle = 'rgba(90,216,224,.85)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i * .5 + t * 4, r = 1 + i * .25; g.lineTo(13 + Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
    else if (id === 'zr') { g.fillStyle = '#7a4a24'; g.fillRect(2, -1, 5, 3); g.fillStyle = '#3a3a40'; g.fillRect(6, -2, 9, 3); g.fillRect(14, -1.5, 4, 1.6); g.fillStyle = '#4fb7ff'; rrp(g, 8, 1, 2.4, 5, 1); g.fillStyle = '#ffd23f'; g.fillRect(17.5, -2, 1.4, 2.4); }
    else if (id === 'bt') { g.fillStyle = '#7a4a24'; g.fillRect(0, 0, 5, 3); g.fillStyle = '#2a2a30'; g.fillRect(4, -1, 12, 4); g.fillRect(15, 0, 5, 2); g.fillStyle = '#e8b656'; for (let i = 0; i < 3; i++) g.fillRect(6 + i * 2, -3, 1.2, 2); g.fillStyle = '#4fb7ff'; rrp(g, 6, 3, 5, 4, 1); g.fillStyle = '#ffd23f'; g.fillRect(19.5, -.5, 1.4, 3); }
    /* kéz, fej */
    g.fillStyle = L.skin; circ(g, 8, 1, 2.7); circ(g, 0, -12, 7);
    if (id === 'kt') { g.fillStyle = L.hair; rrp(g, -10, -14, 4, 14, 2); circ(g, -8, -16, 3); }
    g.fillStyle = id === 'gt' ? '#2a6ab8' : id === 'kt' ? '#1a8aa8' : '#1a0d05'; circ(g, 3.2, -11.5, 1.2);
    /* haj / fejfedő */
    if (DLC) return hat(g, id);
    if (id === 'bt') { g.fillStyle = '#6a7040'; g.beginPath(); g.arc(0, -13, 8, Math.PI * 1.02, -.02); g.fill(); g.fillRect(-9, -14, 18, 2.4); g.fillStyle = '#4e5a2e'; circ(g, -3, -17, 2); circ(g, 3, -18, 1.6); g.strokeStyle = '#3a4a24'; g.lineWidth = .8; ln(g, 6, -12, 6, -6); }
    else { g.fillStyle = L.hair; g.beginPath(); g.arc(0, -13, 7.6, Math.PI * 1.05, -.1); g.fill();
      const sp = id === 'kt' ? [] : [[-6, -18, -9, -22], [-2, -20, -3, -25], [2, -20, 5, -24], [5, -17, 9, -20]];
      for (const [a, c, e, f] of sp) { g.beginPath(); g.moveTo(a - 2, c + 2); g.lineTo(e, f); g.lineTo(a + 2.5, c + 1); g.fill(); }
      if (id === 'kt') { g.beginPath(); g.moveTo(-7, -14); g.quadraticCurveTo(0, -24, 7, -13); g.lineTo(5, -10); g.quadraticCurveTo(0, -16, -6, -10); g.fill(); g.fillStyle = '#5ad8e0'; g.fillRect(-6, -19, 3, 2); }
      else { g.fillRect(-7, -14, 4, 3); } }
    if (id === 'rl') { g.fillStyle = '#5a3a24'; g.fillRect(-7, -17, 14, 2); g.fillStyle = '#9fdcff'; circ(g, -1, -17, 2.4); circ(g, 4, -17, 2.4); }
    if (id === 'zr') { g.strokeStyle = '#2a2a30'; g.lineWidth = .9; g.strokeRect(1.4, -13.4, 4, 3.4); ln(g, 1.4, -12, -2, -12); }
    if (id === 'gh') { g.fillStyle = 'rgba(90,60,40,.45)'; for (const [x, y] of [[2, -7], [4, -8], [6, -9], [0, -6.5]]) circ(g, x, y, .5); }
  }
  /* az új ellenségek és bossok rajzai (rajz.js, modulként töltődik be: window.ABR) */
  let artReq = 0;
  let art2Req = 0;
  function loadArt() { if (ART) return;
    if (!window.ABR) { if (!artReq) { artReq = 1; import('./rajz.js?v=' + Date.now().toString(36).slice(0, 6)).then(R => { window.ABR = window.ABR || R; artDirty = 1; }).catch(() => { artReq = 0; }); } return; }
    if (DLC && !window.ABR2) { if (!art2Req) { art2Req = 1; import('./rajz2.js?v=' + Date.now().toString(36).slice(0, 6)).then(R2 => { window.ABR2 = window.ABR2 || R2; artDirty = 1; }).catch(() => { art2Req = 0; }); } return; }
    const R = window.ABR; ART = {};
    const add = (k, inner, vb, ar) => { const im = new Image(); im.onload = () => { artDirty = 1; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(R.svgOf(inner, vb)); ART[k] = { im, ar }; };
    for (const e of R.EN) add(e[0], e[7], '0 0 120 120', 1);
    const BA = { watchdog: R.wdk('f', 'calm'), kiraly: R.kk('f', 'calm'), ladder: R.ldm('f', 'calm'), fereg: R.hf('f', 'calm'), boszi: R.stw('f', 'calm'), szilard: R.szl('f', 'smirk'), szilard2: R.szl2('f', 'angry'), isten: R.god('f', 'calm'), isten2: R.god2('f', 'angry') };
    if (DLC) { const R2 = window.ABR2, add2 = (k, inner, vb, ar) => { const im = new Image(); im.onload = () => { artDirty = 1; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(R.svgOf(inner, vb).replace('<defs>', '<defs>' + R2.DEFS2)); ART[k] = { im, ar }; };
      for (const e of R2.EN2) add2(e[0], e[7], '0 0 120 120', 1); for (const k of ['kodkiralyno', 'mordak', 'leviatan', 'inkvizitor']) add2(k, R2[k](), R2.BVB[k][0], R2.BVB[k][1]); }
    for (const k in BA) add(k, BA[k], k === 'kiraly' ? '24 0 152 300' : k === 'isten2' || k === 'szilard2' ? '-20 -30 240 340' : '0 0 200 300', k === 'kiraly' ? 152 / 300 : k === 'isten2' || k === 'szilard2' ? 240 / 340 : 2 / 3); }
  function buildSpr() { loadArt(); let miss = 0;
    for (const k in ET) { const T = ET[k], A = ART && ART[k]; if (!A || !A.im.complete || !A.im.naturalWidth) { miss = 1; continue; }
      const sh = (T.boss ? T.sz * 1.15 : T.r * 3.4), sw = T.boss ? sh * A.ar : sh, c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(sw * V.sc)); c.height = Math.max(1, Math.ceil(sh * V.sc)); c.getContext('2d').drawImage(A.im, 0, 0, c.width, c.height);
      const w = document.createElement('canvas'); w.width = c.width; w.height = c.height; const y = w.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-atop'; y.fillStyle = 'rgba(255,255,255,.8)'; y.fillRect(0, 0, w.width, w.height);
      SPR[k] = { c, w, sw: c.width, sh: c.height, sz: Math.max(c.width, c.height), oy: (T.r * .9 - sh * (T.boss ? .42 : .383)) * V.sc }; }
    artMiss = miss;
  }
  function build() {
    sprSc = V.sc; SPR = {};
    if (!VIG) { VIG = document.createElement('canvas'); VIG.width = VIG.height = 128; const v = VIG.getContext('2d'), vg = v.createRadialGradient(64, 64, 34, 64, 64, 92); vg.addColorStop(0, 'rgba(20,8,0,0)'); vg.addColorStop(1, 'rgba(20,8,0,.55)'); v.fillStyle = vg; v.fillRect(0, 0, 128, 128); }
    buildSpr();
    // talaj: kiszáradt, repedezett föld (ismétlődő csempe)
    const T = 512, sz = Math.round(T * V.sc); TILE = document.createElement('canvas'); TILE.width = TILE.height = sz; const x = TILE.getContext('2d'); x.scale(sz / T, sz / T);
    let seed = 20261121; const rn = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const wrap = fn => { for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) { x.save(); x.translate(ox, oy); fn(); x.restore(); } };
    x.fillStyle = '#9c7a4c'; x.fillRect(0, 0, T, T);
    for (let i = 0; i < 90; i++) { const px = rn() * T, py = rn() * T, r = 22 + rn() * 70, c = i % 3 ? 'rgba(122,92,54,.22)' : 'rgba(186,152,100,.22)'; wrap(() => { x.fillStyle = c; x.beginPath(); x.ellipse(px, py, r, r * .7, 0, 0, TAU); x.fill(); }); }
    for (let i = 0; i < 26; i++) { let px = rn() * T, py = rn() * T, a = rn() * TAU; const pts = [[px, py]]; for (let j = 0, n = 3 + Math.floor(rn() * 4); j < n; j++) { a += (rn() - .5) * 1.5; const l = 10 + rn() * 22; px += Math.cos(a) * l; py += Math.sin(a) * l; pts.push([px, py]); }
      wrap(() => { x.strokeStyle = 'rgba(64,42,20,.3)'; x.lineWidth = 1.3; x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, j) => j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }); }
    for (let i = 0; i < 46; i++) { const px = rn() * T, py = rn() * T, r = 1.5 + rn() * 3; wrap(() => { x.fillStyle = 'rgba(70,56,40,.55)'; x.beginPath(); x.ellipse(px, py, r, r * .7, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(210,190,150,.35)'; x.beginPath(); x.ellipse(px - r * .2, py - r * .2, r * .5, r * .3, 0, 0, TAU); x.fill(); }); }
    for (let i = 0; i < 40; i++) { const px = rn() * T, py = rn() * T, c = i % 3 ? '#b9a25a' : '#7f8c3c', a = [rn(), rn(), rn(), rn()]; wrap(() => { x.strokeStyle = c; x.lineWidth = 1.3; x.lineCap = 'round'; for (let j = 0; j < 4; j++) ln(x, px + (j - 1.5) * 1.6, py, px + (j - 1.5) * 4, py - 5 - a[j] * 5); }); }
  }
  /* karakterportrék a választóhoz (a zárolt titkos karakter fekete sziluett) */
  let portMiss = 0;
  function portraits(d) { portD = d; PORT = {}; const sz = Math.round(80 * d); portMiss = CH.some(c => c.boss && !(ART && ART[c.boss] && ART[c.boss].im.complete && ART[c.boss].im.naturalWidth));
    for (const c of CH) { const cv = document.createElement('canvas'); cv.width = cv.height = sz; const x = cv.getContext('2d'); x.translate(sz / 2, sz * .66); x.scale(sz / 50, sz / 50); drawHero(x, c.id, 0, 0, 0);
      const s = document.createElement('canvas'); s.width = s.height = sz; const y = s.getContext('2d'); y.drawImage(cv, 0, 0); y.globalCompositeOperation = 'source-atop'; y.fillStyle = '#07090d'; y.fillRect(0, 0, sz, sz); PORT[c.id] = { c: cv, s, sz }; } }

  function drawPlayer(g, G, t) {
    const P = S.P; g.save(); g.translate(G.W / 2, G.H / 2); g.scale(V.sc, V.sc);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(0, 16, 11, 4, 0, 0, TAU); g.fill();
    if (P.inv > 0 && Math.sin(t * 40) > 0) g.globalAlpha = .45;
    g.scale(P.face, 1); drawHero(g, S.ch || 'gh', P.mov, P.walk, t);
    g.restore();
  }
  function btn(g, G, b, gold) { const d = G.d; g.fillStyle = b.off ? 'rgba(40,46,58,.8)' : gold ? '#e8b656' : 'rgba(30,48,80,.95)'; rrp(g, b.x, b.y, b.w, b.h, 10 * d);
    g.strokeStyle = b.off ? 'rgba(255,255,255,.1)' : 'rgba(120,190,255,.45)'; g.lineWidth = 1.4 * d; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 10 * d); g.stroke();
    g.font = `800 ${12.5 * d}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = b.off ? 'rgba(255,255,255,.35)' : gold ? '#1a1004' : '#e6f2ff'; g.fillText(b.t, b.x + b.w / 2, b.y + b.h / 2 + .5 * d, b.w - 10 * d); }
  const inR = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

  /* ====================== A KISZÁRADT KORONA (DLC béta) ======================
     Területek: minden boss után két véletlen terület közül lehet választani (saját ellenségcsalád, veszély, boss, jutalom-ereklye).
     Eskük: önként vállalt nehezítés pontszorzóért. Rúnakő: letehető őrtorony. Módok saját, játékon belüli ranglistával. */
  const AREAS = {
    kert: { n: 'Elátkozott Völgy', f: 'kert', boss: ['kiraly'], c: '#9aae4a', tint: '', hz: '', d: 'Nyugodt vidék' },
    sivatag: { n: 'Napverte Puszta', f: 'sivatag', boss: ['fereg'], c: '#e0aa4c', tint: 'rgba(255,196,90,.16)', hz: 'heat', d: 'Perzselő szél: gyorsabb ellenség' },
    varos: { n: 'Szomjas Erőd', f: 'varos', boss: ['watchdog', 'inkvizitor'], c: '#b08a7a', tint: 'rgba(46,50,72,.5)', hz: 'arrows', d: 'Nyílzápor a falakról' },
    meder: { n: 'Halott Folyó', f: 'meder', boss: ['leviatan'], c: '#6ab8a8', tint: 'rgba(16,86,88,.48)', hz: 'mud', d: 'Lassító iszapfoltok' },
    halo: { n: 'Árnyprotokoll Tornya', f: 'halo', boss: ['ladder', 'boszi'], c: '#b06ae0', tint: 'rgba(58,26,92,.4)', hz: 'laser', d: 'Rúnaszemek sugarai' },
    lap: { n: 'Ködlápi Szentély', f: 'lap', boss: ['kodkiralyno'], c: '#7ad0b0', tint: 'rgba(14,72,46,.52)', hz: 'fog', d: 'Sűrű köd: rövid látótáv' },
    so: { n: 'Sóbányák Mélye', f: 'so', boss: ['mordak'], c: '#cfe0ee', tint: 'rgba(196,212,228,.4)', hz: 'cave', d: 'Sötét tárna, beomlások' }
  };
  const AKEYS = Object.keys(AREAS);
  /* a bossok sorrendje az alapjátéké; mindegyik helyen néha (40%) az új boss érkezik a régi helyett */
  const BSLOT = [['watchdog', 'inkvizitor'], ['kiraly', 'kodkiralyno'], ['fereg', 'leviatan'], ['ladder', 'mordak'], ['boszi', null]];
  const RELICS = [
    { id: 'kehely', n: 'Megrepedt Kehely', d: '+25% sebzés, −20 max. élet' }, { id: 'pikkely', n: 'Sárkánypikkely', d: '+2 páncél' }, { id: 'szelcipo', n: 'Szélcipő', d: '+12% sebesség' },
    { id: 'holdko', n: 'Holdkő', d: '+20% XP' }, { id: 'serleg', n: 'Arany Serleg', d: '+50% arany' }, { id: 'viharuveg', n: 'Viharüveg', d: 'A fegyverek 10%-kal gyakrabban támadnak' },
    { id: 'gyuru', n: 'Óriás Gyűrűje', d: '20%-kal nagyobb csapások' }, { id: 'forras', n: 'Szent Forrás', d: '+0,8 élet/mp' }, { id: 'patko', n: 'Szerencsepatkó', d: '+30% szerencse' },
    { id: 'runasziv', n: 'Rúnaszív', d: '+2 rúnakő, a tornyok tovább élnek' }, { id: 'verpecset', n: 'Vérpecsét', d: '+40 max. élet' }, { id: 'idohomok', n: 'Időhomok', d: 'A felhők és tócsák 30%-kal tovább maradnak' }
  ];
  const OATHS = [{ id: 'szomj', n: 'Szomjúság Esküje', d: 'Nincs életregeneráció', m: 1.25 }, { id: 'uveg', n: 'Üveglovag Esküje', d: 'Fele annyi max. élet', m: 1.3 }, { id: 'horda', n: 'Horda Esküje', d: '+40% ellenség', m: 1.25 }, { id: 'vas', n: 'Vas Esküje', d: 'A bossok élete +50%', m: 1.2 }];
  const MODES = [{ id: 'had', n: 'HADJÁRAT' }, { id: 'veg', n: 'VÉGTELEN' }, { id: 'napi', n: 'NAPI PRÓBA' }];
  const mrng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const escH = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const oathOn = id => !!(DLC && S && S.oath && S.oath.includes(id));
  const relOn = id => DLC && S && S.rl && S.rl.includes(id) ? 1 : 0;
  const om = v => Math.round(v * ((S && S.om) || 1));
  const dayKey = () => { const d = new Date(); return '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
  const boardOf = m => 'aszdlc_' + (m === 'napi' ? 'napi_' + dayKey() : m);
  const oathMul = ids => ids.reduce((a, id) => a * (OATHS.find(o => o.id === id) || { m: 1 }).m, 1);
  function napiOaths() { const r = mrng(+dayKey()), a = OATHS.map(o => o.id), i = Math.floor(r() * 4); let j = Math.floor(r() * 3); if (j >= i) j++; return [a[i], a[j]]; }
  const dlGet = () => { try { const o = JSON.parse(localStorage.getItem('hgws_aszd_menu') || '{}') || {}; return { mode: MODES.some(m => m.id === o.mode) ? o.mode : 'had', oath: o.oath && typeof o.oath === 'object' ? o.oath : {} }; } catch (_) { return { mode: 'had', oath: {} }; } };
  const dlSet = () => { try { localStorage.setItem('hgws_aszd_menu', JSON.stringify(S.dl)); } catch (_) {} };
  const menuOaths = () => S.dl.mode === 'napi' ? napiOaths() : OATHS.filter(o => S.dl.oath[o.id]).map(o => o.id);
  const fmtMul = m => '×' + m.toFixed(2).replace('.', ',');

  /* --- játékon belüli ranglisták (módonként); a főoldal írja/olvassa: leaderboards/aszdlc_* – az Arcade közös falára nem kerülnek ki --- */
  const LB2 = { b: {} };
  function lbReq() { if (!inFrame()) return; try { parent.postMessage({ hgws: 'sublbreq', game: 'aszalydlc', boards: MODES.map(m => boardOf(m.id)) }, location.origin); } catch (_) {} }
  if (DLC) addEventListener('message', e => { if (e.origin !== location.origin || e.source !== parent || !e.data || e.data.hgws !== 'sublb' || e.data.game !== 'aszalydlc') return; Object.assign(LB2.b, e.data.boards || {}); dlcPanel(); });
  function dlcPanel() { const how = document.getElementById('pHow'); if (!how || G.game !== me) return; let el = document.getElementById('aszdLb');
    if (!el) { el = document.createElement('div'); el.id = 'aszdLb'; el.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem;margin:.7rem auto 0;max-width:560px;font:600 .74rem Inter,sans-serif;color:#c9d6e6;text-align:left'; how.insertAdjacentElement('afterend', el); }
    el.innerHTML = MODES.map(m => { const l = (LB2.b[boardOf(m.id)] || []).slice(0, 5), my = store.get('aszd_best_' + m.id);
      return `<div style="padding:.45rem .5rem;border-radius:.6rem;background:rgba(255,255,255,.05);border:1px solid rgba(232,182,86,.25);min-width:0"><b style="display:block;color:#ffe29a;font-size:.72rem;letter-spacing:.04em;margin-bottom:.25rem">${m.n}</b>`
        + (l.length ? l.map((r, i) => `<div style="display:flex;gap:.3rem;${r.me ? 'color:#fff' : ''}"><span style="opacity:.6">${i + 1}.</span><span style="flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${escH(r.name)}</span><span>${(+r.score || 0).toLocaleString('hu-HU')}</span></div>`).join('') : '<div style="opacity:.5">–</div>')
        + (my ? `<div style="margin-top:.25rem;color:#8fd4ff">Saját: ${my.toLocaleString('hu-HU')}</div>` : '') + '</div>'; }).join(''); }
  function dlcOver(G) { const sc = Math.round(G.score), el = document.getElementById('aszbStat');
    if (el) { const M = MODES.find(m => m.id === S.mode), rl = S.rl.map(id => (RELICS.find(r => r.id === id) || {}).n).filter(Boolean), oa = S.oath.map(id => (OATHS.find(o => o.id === id) || {}).n).filter(Boolean);
      el.insertAdjacentHTML('afterbegin', `<div style="margin-bottom:.5rem;color:#ffe29a">${M ? M.n : ''} · ${S.vis.map(k => escH(AREAS[k].n)).join(' → ')}</div>` + (oa.length ? `<div style="margin-bottom:.35rem">Eskük (${fmtMul(S.om)}): ${oa.map(escH).join(', ')}</div>` : '') + (rl.length ? `<div style="margin-bottom:.5rem">Ereklyék: ${rl.map(escH).join(', ')}</div>` : '')); }
    if (!(sc > 0) || !S.mode || (typeof IdoOr !== 'undefined' && IdoOr.bad)) return; const k = 'aszd_best_' + S.mode; if (sc > store.get(k)) store.set(k, sc);
    if (inFrame()) try { parent.postMessage({ hgws: 'subscore', game: 'aszalydlc', board: boardOf(S.mode), score: sc }, location.origin); } catch (_) {} }

  /* --- kör indítása, statok, területváltás --- */
  function dlcStart() { const D = S.dl; S.mode = D.mode; S.rng = mrng(S.mode === 'napi' ? +dayKey() : (Math.random() * 2 ** 31) | 0);
    S.oath = menuOaths(); S.om = oathMul(S.oath); S.area = 'kert'; S.areaT = 0; S.vis = ['kert']; S.rl = []; S.bdone = []; S.nbT = 3 * GM; S.pickT = 0; S.pickA = null; S.runes = 1; S.runeK = 0; S.towers = []; S.muds = []; S.hzT = 20; S.dlo = null;
    stats(); S.P.hp = S.P.mhp; banner(AREAS.kert.n.toUpperCase(), 3, '#ffe29a'); }
  function dlcStats() { if (!S.rl) return; const st = S.st, r = relOn, P = S.P;
    st.dmg *= 1 + .25 * r('kehely'); st.armor += 2 * r('pikkely'); st.speed *= 1 + .12 * r('szelcipo'); st.xp += .2 * r('holdko'); st.gold *= 1 + .5 * r('serleg'); st.cd *= 1 - .1 * r('viharuveg'); st.area *= 1 + .2 * r('gyuru'); st.regen += .8 * r('forras') + (S.ch === 'kp' ? .4 : 0); st.luck += .3 * r('patko'); st.dur *= 1 + .3 * r('idohomok');
    P.mhp += 40 * r('verpecset') - 20 * r('kehely');
    if (oathOn('szomj')) st.regen = 0; if (oathOn('uveg')) P.mhp = Math.round(P.mhp * .5); if (oathOn('horda')) st.curse *= 1.4;
    P.mhp = Math.max(20, P.mhp); if (P.hp > P.mhp) P.hp = P.mhp; }
  function dlcBossTick(G, dt) {
    if (S.pickT > 0 && (S.pickT -= dt) <= 0) { S.pickT = 0; return openAreaPick(); }
    if (S.bossE || S.pickA || S.pickT > 0) return; if ((S.nbT -= dt) > 0) return; S.nbT = 1e9;
    if (S.mode !== 'veg' && S.bossN >= 5) return spawnBoss(G, 'szilard');
    const sl = BSLOT[S.bossN % BSLOT.length], free = ['kodkiralyno', 'leviatan', 'mordak', 'inkvizitor'].filter(b => !S.bdone.includes(b)), alt = sl[1] || free[Math.floor(S.rng() * free.length)], k = alt && !S.bdone.includes(alt) && S.rng() < .4 ? alt : sl[0]; S.bdone.push(k); spawnBoss(G, k); }
  function dlcBossDead(G) { S.runes = Math.min(5, S.runes + 1);
    if (S.mode === 'veg' || S.bossN < 5) S.pickT = 2.6; else { S.nbT = 40; later(3, () => banner('SZIKKADT SZILÁRD KÖZELEDIK…', 3.5, '#ff7a2a')); } }
  function openAreaPick() { const sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(S.rng() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
    const o = [...sh(AKEYS.filter(k => k !== S.area && !S.vis.includes(k))), ...sh(AKEYS.filter(k => k !== S.area && S.vis.includes(k)))].slice(0, 2), free = sh(RELICS.filter(r => !S.rl.includes(r.id)).map(r => r.id));
    S.pickA = { t: 0, o: o.map((k, i) => ({ k, rel: free[i] || null })) }; joy = null; K.U = K.D = K.L = K.R = 0; Sfx.perfect(); }
  function areaPick(G, i) { const p = S.pickA; if (!p || p.t < .5 || !p.o[i]) return; const o = p.o[i]; S.pickA = null; S.area = o.k; S.areaT = S.t; if (!S.vis.includes(o.k)) S.vis.push(o.k);
    if (o.rel) { S.rl.push(o.rel); if (o.rel === 'runasziv') S.runes = Math.min(5, S.runes + 2); } S.nbT = 2.75 * GM; S.muds = []; S.hzT = 12;
    for (const e of S.en) if (!e.T.boss && !e.dead) { e.dead = 1; part(e.x, e.y, 2, FCOL[e.T.f] || '207,174,116', 90); S.gems.push({ k: 'x', x: e.x, y: e.y, v: e.T.xp, pull: 1 }); }
    for (const q of S.ep) q.dead = 1; S.warns = []; S.waves = []; S.fires = []; stats(); const P = S.P; if (!oathOn('szomj')) P.hp = Math.min(P.mhp, P.hp + P.mhp * .3); P.inv = Math.max(P.inv, 1.5);
    banner(AREAS[o.k].n.toUpperCase(), 3.2, '#ffe29a'); G.shake = 8 * G.d; Sfx.boom(); G.score += om(1000); S.dirty = 1; saveRun(G); }
  /* terület-veszélyek és rúnakő-tornyok */
  function areaTick(G, dt) { if (!S.mode) return; const P = S.P;
    if (S.ph === 'run' && !S.pickA) { const A = AREAS[S.area]; S.hzT -= dt;
      if (A.hz === 'heat' && S.hzT <= 0) { S.hzT = 34; S.heat = 12; banner('PERZSELŐ SZÉL!', 1.8, '#ffb040'); Sfx.blip(300, .6, 'sawtooth', .05, .4); }
      else if (A.hz === 'arrows' && S.hzT <= 0) { S.hzT = 13; rain(7, 260, 38, 1.15, 13, .09); banner('NYÍLZÁPOR!', 1.2, '#d8c8b0'); }
      else if (A.hz === 'laser' && S.hzT <= 0) { S.hzT = 12; grid(2, 150, 1.15, 15, 16); Sfx.blip(520, .4, 'sawtooth', .04, 1.5); }
      else if (A.hz === 'cave' && S.hzT <= 0) { S.hzT = 15; rain(9, 320, 46, 1.25, 16, .1); banner('BEOMLÁS!', 1.3, '#cfd8e0'); G.shake = 8 * G.d; Sfx.boom(); }
      else if (A.hz === 'mud') { S.muds = S.muds.filter(m => Math.abs(m.x - P.x) < 900 && Math.abs(m.y - P.y) < 700); while (S.muds.length < 9) { const a = Math.random() * TAU, R = 260 + Math.random() * 420; S.muds.push({ x: P.x + Math.cos(a) * R, y: P.y + Math.sin(a) * R, r: 60 + Math.random() * 50 }); }
        for (const m of S.muds) if ((P.x - m.x) ** 2 + ((P.y - m.y) * 1.5) ** 2 < m.r * m.r) P.slowT = Math.max(P.slowT || 0, .25); } }
    if (S.kills - S.runeK >= 250) { S.runeK = S.kills; if (S.runes < 5) { S.runes++; G.float(G.W / 2, G.H / 2 - 50 * G.d, '+1 RÚNAKŐ'); } }
    for (const T of S.towers) { T.l -= dt; if ((T.at -= dt) > 0) continue; T.at = .55; let b = null, bd = 330 * 330; for (const e of S.en) { if (e.dead || e.under) continue; const d = (e.x - T.x) ** 2 + (e.y - T.y) ** 2; if (d < bd) { bd = d; b = e; } }
      if (b) { const a = Math.atan2(b.y - (T.y - 26), b.x - T.x); S.pr.push({ x: T.x, y: T.y - 26, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 6, dmg: 10 + P.lvl * 1.4, pierce: 2, life: .9, hit: [], src: 'runako', kind: 'lance', chill: .6 }); } }
    S.towers = S.towers.filter(T => T.l > 0); }
  function placeRune(G) { if (!DLC || !S || S.sel || !S.mode || !G.running || S.paused || S.pickA || S.choose || S.drop || S.fuse || !(S.runes > 0)) return; S.runes--; const P = S.P;
    S.towers.push({ x: P.x, y: P.y + 6, l: 45 * (relOn('runasziv') ? 1.6 : 1), m: 45 * (relOn('runasziv') ? 1.6 : 1), at: .3 }); S.rings.push({ x: P.x, y: P.y, R: 90, l: 1, w: 1, c: '120,220,255' }); Sfx.splash(); S.dirty = 1; }
  const runeBtn = G => ({ x: G.W - 108 * G.d, y: G.H - 150 * G.d, w: 96 * G.d, h: 46 * G.d });

  /* --- fejfedők (DLC): minden játszható karakteren sisak, csuklya vagy kalap van --- */
  function hat(g, id) {
    const dome = (c, r = 8) => { g.fillStyle = c; g.beginPath(); g.arc(0, -13, r, Math.PI, 0); g.closePath(); g.fill(); };
    const hood = (c, tr) => { g.fillStyle = c; g.beginPath(); g.moveTo(-8.5, -5); g.quadraticCurveTo(-11.5, -20, -2, -22.5); g.quadraticCurveTo(7, -23, 8.6, -15); g.quadraticCurveTo(4, -18.5, -1, -16.5); g.quadraticCurveTo(-4.5, -12, -4, -5); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-8, -19); g.lineTo(-13.5, -22); g.lineTo(-9.5, -14); g.fill(); if (tr) { g.strokeStyle = tr; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(8.4, -15.2); g.quadraticCurveTo(4, -18.5, -1, -16.5); g.quadraticCurveTo(-4.5, -12, -4, -5); g.stroke(); } };
    if (id === 'gh') { hood('#2a3a8a', '#d8a030'); g.fillStyle = 'rgba(90,60,40,.45)'; for (const [x, y] of [[2, -7], [4, -8], [6, -9]]) circ(g, x, y, .5); }
    else if (id === 'rl') { dome('#6a4428', 8.2); g.fillRect(-8.2, -13.6, 5, 7.5); g.fillStyle = '#4a2e1c'; g.fillRect(-8.2, -16.6, 16.4, 2.4); g.fillStyle = '#9fdcff'; circ(g, .5, -16, 2.5); circ(g, 5.5, -16, 2.5); g.strokeStyle = '#2a1a10'; g.lineWidth = .9; for (const x of [.5, 5.5]) { g.beginPath(); g.arc(x, -16, 2.5, 0, TAU); g.stroke(); } }
    else if (id === 'gt') { dome('#c4c8d0', 8.4); g.fillRect(-8.4, -13.5, 6, 7); g.fillStyle = '#8a909c'; g.fillRect(-8.4, -14.6, 16.8, 2); g.fillRect(5.4, -14, 1.7, 6.5); g.fillStyle = '#d8342a'; g.beginPath(); g.moveTo(0, -21); g.quadraticCurveTo(-9, -31, -14, -20); g.quadraticCurveTo(-8, -23.5, -3, -20.5); g.fill(); }
    else if (id === 'kt') { hood('#1c2450', '#5ad8e0'); for (const x of [-4.5, 2]) { g.fillStyle = '#1c2450'; g.beginPath(); g.moveTo(x - 2.6, -20.5); g.lineTo(x - .4, -28); g.lineTo(x + 2.8, -21); g.fill(); g.fillStyle = '#5ad8e0'; g.beginPath(); g.moveTo(x - 1, -21.5); g.lineTo(x - .2, -25.5); g.lineTo(x + 1.4, -21.8); g.fill(); } }
    else if (id === 'zr') { dome('#3a4a34', 7.8); g.fillStyle = '#2a3626'; g.beginPath(); g.ellipse(0, -14.3, 12, 2.7, 0, 0, TAU); g.fill(); g.fillStyle = '#5a6a50'; g.fillRect(-1, -21, 2, 5.5); g.strokeStyle = '#2a2a30'; g.lineWidth = .9; g.strokeRect(1.4, -12.4, 4, 3.2); }
    else if (id === 'bt') { dome('#6a7040', 8.3); g.fillRect(-8.3, -13.5, 4.6, 7.4); g.fillStyle = '#4e5a2e'; g.fillRect(-8.6, -14.6, 17.2, 2.3); g.fillRect(5.3, -14, 1.8, 6.6); circ(g, -3, -18, 2); circ(g, 3, -19, 1.6); }
    else if (id === 'kp') { g.strokeStyle = '#7a4a24'; g.lineWidth = 1.6; g.lineCap = 'round'; ln(g, 9, 14, 11, -17); g.fillStyle = 'rgba(255,236,150,.4)'; circ(g, 11, -20, 5.5); g.fillStyle = '#ffd23f'; g.fillRect(10.2, -25, 1.6, 9); g.fillRect(7.6, -22.6, 6.8, 1.6); hood('#f0ead8', '#d8a030'); g.fillStyle = '#4fb7ff'; drop(g, -2.5, -18.5, 1.5); }
    else if (id === 'vv') { g.strokeStyle = '#5a3a24'; g.lineWidth = 1.6; g.lineCap = 'round'; ln(g, 9, 14, 11, -17); g.fillStyle = 'rgba(140,220,255,.45)'; circ(g, 11, -20, 6); g.fillStyle = '#eafcff'; g.beginPath(); g.moveTo(11, -26); g.lineTo(14, -20); g.lineTo(11, -15); g.lineTo(8, -20); g.fill();
      g.fillStyle = '#e8eef8'; rrp(g, -9.4, -13, 3.6, 12, 1.6); g.fillStyle = '#2a4a9a'; g.beginPath(); g.moveTo(-7.4, -16.5); g.quadraticCurveTo(-3, -30, -10, -35.5); g.quadraticCurveTo(4, -32, 7.6, -16.5); g.closePath(); g.fill(); g.beginPath(); g.ellipse(0, -16.3, 12.8, 2.9, 0, 0, TAU); g.fill(); g.fillStyle = '#8ad8f0'; g.fillRect(-6.4, -19.6, 13, 1.7); circ(g, -9.6, -35, 1.7); }
  }

  /* --- rajz: talaj-árnyalat, iszap, tornyok, köd/sötét, HUD, területválasztó, menü --- */
  function dlcGround(g, G, X, Y) { if (!S.mode) return; const A = AREAS[S.area], sc = V.sc; if (A.tint && S.ph === 'run') { g.fillStyle = A.tint; g.fillRect(0, 0, G.W, G.H); }
    for (const m of S.muds) { g.fillStyle = 'rgba(54,40,26,.6)'; g.beginPath(); g.ellipse(X(m.x), Y(m.y), m.r * sc, m.r * .66 * sc, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(96,78,52,.35)'; g.beginPath(); g.ellipse(X(m.x) - m.r * .2 * sc, Y(m.y) - m.r * .12 * sc, m.r * .5 * sc, m.r * .26 * sc, 0, 0, TAU); g.fill(); } }
  function dlcWorld(g, G, t, X, Y) { if (!S.mode) return; const sc = V.sc;
    for (const T of S.towers) { const x = X(T.x), y = Y(T.y), k = T.l < 5 ? (Math.sin(t * 14) > 0 ? .45 : 1) : 1; g.globalAlpha = k;
      g.strokeStyle = 'rgba(120,220,255,.14)'; g.lineWidth = 1.5 * sc; g.beginPath(); g.ellipse(x, y, 330 * sc, 330 * sc, 0, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + 2 * sc, 13 * sc, 4.5 * sc, 0, 0, TAU); g.fill();
      g.fillStyle = '#6a6470'; rrp(g, x - 9 * sc, y - 12 * sc, 18 * sc, 14 * sc, 2 * sc); g.fillStyle = '#8a8490'; rrp(g, x - 7 * sc, y - 22 * sc, 14 * sc, 12 * sc, 2 * sc); g.fillStyle = '#4a4650'; g.fillRect(x - 9 * sc, y - 13 * sc, 18 * sc, 1.6 * sc);
      const b = Math.sin(t * 3 + T.x) * 1.5 * sc; g.fillStyle = `rgba(120,220,255,${.3 + .12 * Math.sin(t * 5)})`; circ(g, x, y - 32 * sc + b, 9 * sc); g.fillStyle = '#bff2ff'; g.beginPath(); g.moveTo(x, y - 40 * sc + b); g.lineTo(x + 4.5 * sc, y - 32 * sc + b); g.lineTo(x, y - 25 * sc + b); g.lineTo(x - 4.5 * sc, y - 32 * sc + b); g.fill();
      g.fillStyle = 'rgba(4,7,14,.6)'; g.fillRect(x - 10 * sc, y + 6 * sc, 20 * sc, 2.4 * sc); g.fillStyle = '#6cc6ff'; g.fillRect(x - 10 * sc, y + 6 * sc, 20 * sc * Math.max(0, T.l / T.m), 2.4 * sc); g.globalAlpha = 1; } }
  function dlcFog(g, G) { if (!S.mode || S.ph !== 'run') return; const hz = AREAS[S.area].hz; if (hz !== 'fog' && hz !== 'cave') return; const sc = V.sc, k = Math.min(1, (S.t - S.areaT) / 2), W = G.W, H = G.H, f = hz === 'fog';
    const gr = g.createRadialGradient(W / 2, H / 2, (f ? 150 : 180) * sc, W / 2, H / 2, (f ? 330 : 400) * sc); gr.addColorStop(0, f ? 'rgba(186,214,204,0)' : 'rgba(4,6,12,0)'); gr.addColorStop(1, f ? `rgba(186,214,204,${.84 * k})` : `rgba(4,6,12,${.86 * k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  function dlcHud(g, G, ty) { if (!S.mode) return; g.save(); dlcHud2(g, G, ty); g.restore(); }
  function dlcHud2(g, G, ty) { const d = G.d, W = G.W, A = AREAS[S.area];
    g.font = `800 ${11 * d}px Inter, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; const txt = A.n.toUpperCase() + (S.om > 1 ? ' · ' + fmtMul(S.om) : '') + (S.rl.length ? ' · ' + S.rl.length + ' EREKLYE' : ''); g.lineWidth = 3 * d; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(txt, 12 * d, ty + 21 * d); g.fillStyle = A.c; g.fillText(txt, 12 * d, ty + 21 * d);
    if (!S.sel && G.running) { const b = runeBtn(G), on = S.runes > 0; g.fillStyle = on ? 'rgba(20,44,70,.88)' : 'rgba(30,34,44,.6)'; rrp(g, b.x, b.y, b.w, b.h, 10 * d); g.strokeStyle = on ? '#6cc6ff' : 'rgba(255,255,255,.14)'; g.lineWidth = 1.4 * d; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 10 * d); g.stroke();
      const cx = b.x + 16 * d, cy = b.y + b.h / 2; g.fillStyle = on ? '#bff2ff' : 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(cx, cy - 11 * d); g.lineTo(cx + 6 * d, cy); g.lineTo(cx, cy + 11 * d); g.lineTo(cx - 6 * d, cy); g.fill();
      g.textAlign = 'left'; g.font = `800 ${15 * d}px Inter, sans-serif`; g.fillStyle = on ? '#fff' : 'rgba(255,255,255,.35)'; g.fillText('×' + S.runes, b.x + 28 * d, cy - 4 * d); g.font = `700 ${8.5 * d}px Inter, sans-serif`; g.fillStyle = on ? '#9fdcff' : 'rgba(255,255,255,.3)'; g.fillText(TOUCH || S.touchUI ? 'RÚNAKŐ' : 'RÚNAKŐ (E)', b.x + 28 * d, cy + 11 * d); } }
  function pickCards(G) { const d = G.d, n = S.pickA.o.length, st = G.W / d < 560, w = st ? Math.min(G.W - 30 * d, 380 * d) : Math.min(300 * d, (G.W - 50 * d) / 2), h = st ? 118 * d : 180 * d, gap = 14 * d;
    return S.pickA.o.map((o, i) => st ? { o, i, x: (G.W - w) / 2, y: G.H / 2 - (n * h + (n - 1) * gap) / 2 + i * (h + gap) + 14 * d, w, h, st } : { o, i, x: G.W / 2 - (n * w + (n - 1) * gap) / 2 + i * (w + gap), y: G.H / 2 - h / 2 + 14 * d, w, h, st }); }
  function drawAreaPick(g, G) { const p = S.pickA, d = G.d, W = G.W, H = G.H, a = Math.min(1, p.t * 4), cs = pickCards(G); g.fillStyle = `rgba(2,4,9,${.8 * a})`; g.fillRect(0, 0, W, H); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.min(26 * d, W / 15)}px Cinzel, serif`; g.fillStyle = '#ffe29a'; g.fillText('MERRE TOVÁBB?', W / 2, cs[0].y - 26 * d);
    for (const c of cs) { const A = AREAS[c.o.k], R = RELICS.find(r => r.id === c.o.rel), x = c.x, y = c.y, w = c.w, h = c.h;
      g.fillStyle = 'rgba(14,24,44,.96)'; rrp(g, x, y, w, h, 12 * d); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12 * d); g.clip(); g.fillStyle = A.c; g.globalAlpha = a * .9; g.fillRect(x, y, w, (c.st ? 34 : 46) * d); g.restore(); g.globalAlpha = a;
      g.strokeStyle = A.c; g.lineWidth = 1.8 * d; g.beginPath(); g.roundRect(x, y, w, h, 12 * d); g.stroke();
      const hh = (c.st ? 34 : 46) * d; g.font = `900 ${Math.min(17 * d, w / 13)}px Cinzel, serif`; g.fillStyle = '#0a0d14'; g.fillText(A.n.toUpperCase(), x + w / 2, y + hh / 2 + d, w - 44 * d);
      g.font = `800 ${10 * d}px Inter, sans-serif`; g.fillStyle = 'rgba(10,13,20,.6)'; g.fillText(c.i + 1, x + 13 * d, y + 13 * d);
      const rows = [['VESZÉLY', A.d, '#ffb9a0'], ['EREKLYE', R ? R.n + ' – ' + R.d : '–', '#ffd23f']], rh = (h - hh - 12 * d) / 2;
      rows.forEach(([l, v, col], j) => { const ry = y + hh + 8 * d + j * rh; g.textAlign = 'left'; g.font = `800 ${8.5 * d}px Inter, sans-serif`; g.fillStyle = '#8b98ab'; g.fillText(l, x + 14 * d, ry + rh * .26); g.font = `700 ${Math.min(12.5 * d, rh * .3)}px Inter, sans-serif`; g.fillStyle = col;
        const words = String(v).split(' '), lines = ['']; for (const wd of words) { const t2 = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + wd : wd; if (g.measureText(t2).width > w - 28 * d && lines[lines.length - 1]) lines.push(wd); else lines[lines.length - 1] = t2; }
        lines.slice(0, 2).forEach((s, q) => g.fillText(s, x + 14 * d, ry + rh * (.56 + q * .3), w - 28 * d)); g.textAlign = 'center'; }); }
    g.globalAlpha = 1; }
  /* kezdő választó: alapjáték vagy A Kiszáradt Korona (az alapjátékban csak a béta-tesztelők látják, amíg a DLC zárt) */
  const partShown = () => DLC || !!window.HGZQ_OK;
  function partTabs(G) { const cs = selCards(G), d = G.d, w = Math.min(228 * d, (G.W - 24 * d - 6 * d) / 2), x0 = (G.W - (w * 2 + 6 * d)) / 2, y = cs[0].y - (DLC ? 86 : 46) * d; return [{ dlc: 0, t: 'ALAPJÁTÉK' }, { dlc: 1, t: 'A KISZÁRADT KORONA' }].map((p, i) => Object.assign(p, { x: x0 + i * (w + 6 * d), y, w, h: 32 * d })); }
  function drawPart(g, G) { for (const p of partTabs(G)) btn(g, G, p, !!DLC === !!p.dlc); }
  function partDown(G, x, y) { const p = partTabs(G).find(p => inR(p, x, y)); if (!p) return false; if (!!DLC !== !!p.dlc) { const o = DLC ? AszalyBeta : AszalyDlc; Sfx.blip(700, .07, 'square', .04); if (me.leave) me.leave(G); openGame(o); start(); } return true; }
  function modeTabs(G) { const cs = selCards(G), d = G.d, w = Math.min(150 * d, (G.W - 24 * d - 12 * d) / 3), x0 = (G.W - (w * 3 + 12 * d)) / 2, y = cs[0].y - 46 * d; return MODES.map((m, i) => ({ m, x: x0 + i * (w + 6 * d), y, w, h: 32 * d })); }
  function dlcRow(G) { const k = kutRow(G), d = G.d, y = k.y + (k.h + 10 * d) * (S.hasSave ? 2 : 1); return [{ id: 'oath', x: k.x, y, w: k.w / 2 - 4 * d, h: k.h }, { id: 'lb', x: k.x + k.w / 2 + 4 * d, y, w: k.w / 2 - 4 * d, h: k.h }]; }
  function oathRows(G) { const d = G.d, w = Math.min(460 * d, G.W - 30 * d), h = 54 * d; return OATHS.map((o, i) => ({ o, i, x: (G.W - w) / 2, y: 128 * d + i * (h + 8 * d), w, h })); }
  function lbTabs(G) { const d = G.d, w = Math.min(150 * d, (G.W - 24 * d - 12 * d) / 3), x0 = (G.W - (w * 3 + 12 * d)) / 2; return MODES.map((m, i) => ({ m, x: x0 + i * (w + 6 * d), y: 106 * d, w, h: 32 * d })); }
  function dlcMenu(g, G) { const ids = menuOaths(), top = (LB2.b[boardOf(S.dl.mode)] || [])[0], [o, l] = dlcRow(G);
    drawPart(g, G); for (const t of modeTabs(G)) btn(g, G, { x: t.x, y: t.y, w: t.w, h: t.h, t: t.m.n }, S.dl.mode === t.m.id);
    btn(g, G, Object.assign({ t: 'ESKÜK' + (ids.length ? ' · ' + fmtMul(oathMul(ids)) : '') }, o)); btn(g, G, Object.assign({ t: top ? '🏆 ' + top.name + ' · ' + (+top.score || 0).toLocaleString('hu-HU') : 'RANGLISTÁK' }, l));
    if (!S.dlo) return; const D = S.dlo, d = G.d, W = G.W, H = G.H, b = Math.min(1, D.t * 6); g.fillStyle = `rgba(2,4,9,${.95 * b})`; g.fillRect(0, 0, W, H); g.globalAlpha = b; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.min(28 * d, W / 14)}px Cinzel, serif`; g.fillStyle = '#ffe29a'; g.fillText(D.k === 'oath' ? 'ESKÜK' : 'RANGLISTÁK', W / 2, 74 * d);
    if (D.k === 'oath') { const napi = S.dl.mode === 'napi'; g.font = `800 ${13 * d}px Inter, sans-serif`; g.fillStyle = '#ffd23f'; g.fillText('PONTSZORZÓ ' + fmtMul(oathMul(ids)) + (napi ? ' · A NAPI PRÓBA ESKÜI KÖTÖTTEK' : ''), W / 2, 104 * d, W - 20 * d);
      for (const r of oathRows(G)) { const on = ids.includes(r.o.id); g.fillStyle = on ? 'rgba(60,44,4,.92)' : 'rgba(14,24,44,.95)'; rrp(g, r.x, r.y, r.w, r.h, 10 * d); g.strokeStyle = on ? '#e8b656' : 'rgba(120,190,255,.3)'; g.lineWidth = (on ? 1.8 : 1.2) * d; g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 10 * d); g.stroke();
        g.textAlign = 'left'; g.font = `800 ${13 * d}px Inter, sans-serif`; g.fillStyle = on ? '#ffd23f' : '#fff'; g.fillText(r.o.n, r.x + 14 * d, r.y + r.h / 2 - 9 * d, r.w * .7); g.font = `500 ${11 * d}px Inter, sans-serif`; g.fillStyle = '#b9c4d2'; g.fillText(r.o.d, r.x + 14 * d, r.y + r.h / 2 + 9 * d, r.w * .7);
        g.textAlign = 'right'; g.font = `800 ${13 * d}px Inter, sans-serif`; g.fillStyle = on ? '#ffd23f' : 'rgba(255,255,255,.45)'; g.fillText(fmtMul(r.o.m), r.x + r.w - 14 * d, r.y + r.h / 2); g.textAlign = 'center'; } }
    else { for (const t of lbTabs(G)) btn(g, G, { x: t.x, y: t.y, w: t.w, h: t.h, t: t.m.n }, D.tab === t.m.id); const l = (LB2.b[boardOf(D.tab)] || []).slice(0, 10), w = Math.min(440 * d, W - 30 * d), x = (W - w) / 2, my = store.get('aszd_best_' + D.tab);
      if (!l.length) { g.font = `600 ${13 * d}px Inter, sans-serif`; g.fillStyle = '#8b98ab'; g.fillText('–', W / 2, 190 * d); }
      l.forEach((r, i) => { const y = 162 * d + i * 28 * d; g.fillStyle = r.me ? 'rgba(60,44,4,.9)' : 'rgba(14,24,44,.9)'; rrp(g, x, y - 12 * d, w, 24 * d, 7 * d); g.textAlign = 'left'; g.font = `800 ${12 * d}px Inter, sans-serif`; g.fillStyle = i < 3 ? '#ffd23f' : '#8b98ab'; g.fillText((i + 1) + '.', x + 10 * d, y); g.fillStyle = '#fff'; g.fillText(r.name, x + 38 * d, y, w * .55); g.textAlign = 'right'; g.fillStyle = '#ffe29a'; g.fillText((+r.score || 0).toLocaleString('hu-HU'), x + w - 10 * d, y); });
      if (my) { g.textAlign = 'center'; g.font = `700 ${12 * d}px Inter, sans-serif`; g.fillStyle = '#8fd4ff'; g.fillText('SAJÁT LEGJOBB: ' + my.toLocaleString('hu-HU'), W / 2, 162 * d + Math.max(1, l.length) * 28 * d + 8 * d); } g.textAlign = 'center'; }
    btn(g, G, shopClose(G)); g.globalAlpha = 1; }
  function dlcMenuDown(G, x, y) {
    if (S.dlo) { const D = S.dlo; if (inR(shopClose(G), x, y)) { S.dlo = null; Sfx.blip(500, .06, 'square', .04); return true; }
      if (D.k === 'oath' && S.dl.mode !== 'napi') { const r = oathRows(G).find(r => inR(r, x, y)); if (r) { S.dl.oath[r.o.id] = !S.dl.oath[r.o.id]; dlSet(); Sfx.blip(S.dl.oath[r.o.id] ? 760 : 420, .07, 'square', .04); } }
      else if (D.k === 'lb') { const t = lbTabs(G).find(t => inR(t, x, y)); if (t) { D.tab = t.m.id; Sfx.blip(700, .05, 'square', .03); } } return true; }
    if (partDown(G, x, y)) return true;
    const t = modeTabs(G).find(t => inR(t, x, y)); if (t) { S.dl.mode = t.m.id; dlSet(); Sfx.blip(700, .06, 'square', .04); return true; }
    const r = dlcRow(G).find(b => inR(b, x, y)); if (r) { S.dlo = { k: r.id, t: 0, tab: S.dl.mode }; if (r.id === 'lb') lbReq(); Sfx.blip(700, .07, 'square', .04); return true; } return false; }
  if (DLC && location.hostname === 'localhost') window.__ASZD = { get S() { return S; }, AREAS, RELICS, openAreaPick, areaPick, placeRune, spawnBoss, dlcBossDead, hurt, saveRun, loadRun, ui: { partTabs: G => partTabs(G), dlcRow, oathRows, modeTabs, lbTabs, pickCards, runeBtn, selCards: G => selCards(G), shopClose: G => shopClose(G), contBtn: G => contBtn(G) } };

  const me = {
    id: 'aszaly', name: 'ASZÁLYTÚLÉLŐ', tag: 'ÚJ', lives: 0, quit: true, sponsor: 'A Zerosites támogatásával', overTitle: 'KISZÁRADTÁL',
    desc: 'Hordatúlélő Szikkadt Szilárd serege ellen: hat karakter saját fegyverrel, 39 új ellenség öt családban, a Tanács próbái, Szikkadt Szilárd haragja és az Aszály Istene.',
    how: 'WASD / NYILAK VAGY HÚZÁS = MOZGÁS · P / ESC = SZÜNET · C = BOSS ELŐNYBEN · 🏁 = BEFEJEZÉS',
    ranks: [[0, 'Szomjas palánta'], [5000, 'Kerti túlélő'], [25000, 'Aszályvadász'], [60000, 'Esőcsináló'], [110000, 'Az Aszály Legyőzője']],
    init(G) {
      S = { t: 0, P: { x: 0, y: 0, hp: 100, mhp: 100, inv: 0, face: 1, walk: 0, mov: 0, lvl: 1, xp: 0, need: 7 }, up: { pisztoly: 1 }, wt: {}, en: [], pr: [], gems: [], bombs: [], clouds: [], rings: [], slashes: [], pt: [], nums: [],
        eid: 0, sT: .6, minute: 0, bossN: 0, kills: 0, pending: 0, choose: null, orb: 0, sndT: -1, gsT: -1, hudT: 0, dirty: 0, banner: null,
        ch: 'gh', fused: [], pf: [], wf: {}, fzTok: 0, dropTok: 0, drop: null, fz: '', fzW: '', fuse: null, fzLater: 0, sigK: ['', ''], gold: 0, gcT: -9, meta: metaGet(), shop: null, sel: { i: 0, t: 0, shake: 0 }, started: 0, over: 0, paused: 0, dmgBy: {}, evd: {}, evoQ: [], evoN: 0, rr: 3, kingK: 0,
        ep: [], cans: [], geys: [], hail: [], heli: [], trail: [], bolts: [], beams: [], heliA: 0, rbA: 0, rbDir: 1, rbBase: 0, rbJet: 0,
        heat: 0, zapor: 0, rainT: 0, green: 0, dry: 0, flash: 0, batT: 30, szE: null, szN: 0, szKill: 0, ph: 'run', phT: 0, wk: 0, bi: 0, bossCD: 0, bossE: null, hmA: 0, done: 0, torns: [], sandT: 0, flw: [], dmgSec: 0, dpsW: [], dps: 0, bossDmg: 0, fires: [], warns: [], blasts: [], waves: [], bq: [], mel: [], hams: [], cracks: [], ltrail: [], balls: null, crystals: [], burst: [], cones: [], sig: {}, szRage: 0, taunt: null, say: null, melt: null, note: null, unT: 0 };
      if (DLC) Object.assign(S, { dl: dlGet(), dlo: null, mode: '', oath: [], om: 1, rl: [], vis: ['kert'], area: 'kert', areaT: 0, bdone: [], towers: [], muds: [], runes: 0, runeK: 0, pickT: 0, pickA: null, nbT: 1e9, hzT: 20 });
      S.hasSave = saveGet(); sndT = {}; S.rr = 3 + (S.meta.rr || 0); stats(); view(G); joy = null; this.overTitle = 'KISZÁRADTÁL'; hideStats();
      const last = Math.round(store.get(LASTK, 0)); if (CH[last] && chOpen(CH[last])) S.sel.i = last;
      bestFlush(); BEST = null; if (!CL.req) cloudReq(); else cloudPush('auto');
      if (DLC) { dlcPanel(); lbReq(); }
    },
    down(G, x, y, e) {
      if (!e || e === true) return;
      if (S.besti) return bestDown(G, x, y);
      if (S.shop) { const r = shopRows(G).find(r => inR(r, x, y)); if (r) buyMeta(r.i); else if (inR(shopClose(G), x, y)) { S.shop = null; Sfx.blip(500, .06, 'square', .04); } return; }
      if (DLC && S.sel && dlcMenuDown(G, x, y)) return;
      if (!DLC && S.sel && partShown() && partDown(G, x, y)) return;
      if (DLC && !S.sel && S.pickA) { const c = pickCards(G).find(c => inR(c, x, y)); if (c) areaPick(G, c.i); return; }
      if (S.sel) { if (S.hasSave && inR(contBtn(G), x, y)) return loadRun(G); if (inR(bestBtn(G), x, y)) return bestOpen(); if (inR(kutBtn(G), x, y)) { S.shop = { t: 0, i: -1, shake: 0 }; S.meta = metaGet(); Sfx.blip(700, .07, 'square', .04); return; } const c = selCards(G).find(c => inR(c, x, y)); if (c) selPick(G, c.i); return; }
      if (S.paused) { const b = pauseBtns(G).find(b => inR(b, x, y)); if (b) { if (b.id === 'go') togglePause(); else if (b.id === 'bp') toggleBossPri(); else { S.paused = 0; G.end(); } } return; }
      if (S.drop) { if (S.drop.t < .4) return; const r = dropRows(G).find(r => inR(r, x, y)); if (r) { S.drop.sel = S.drop.sel === r.k ? null : r.k; Sfx.blip(700, .05, 'square', .03); return; } const [b1, b2] = dropBtns(G); if (inR(b1, x, y)) return doDrop(G); if (inR(b2, x, y)) return keepAll(); return; }
      if (S.fuse) { if (S.fuse.t < .4) return; const r = fuseRows(G).find(r => inR(r, x, y)); if (r) return doFuse(G, r.q); if (inR(fuseLater(G), x, y)) { S.fuse = null; S.fzLater = S.P.lvl + 3; } return; }
      if (S.choose) { const c = cards(G).findIndex(c => inR(c, x, y)); if (c >= 0) return pick(G, c); const b = cardBtns(G).find(b => inR(b, x, y)); if (b) b.id === 'rr' ? reroll() : skip(); return; }
      const pb = pauseBtn(G); if (Math.hypot(x - pb.x, y - pb.y) < pb.r * 1.4) return togglePause();
      if (DLC && S.mode && inR(runeBtn(G), x, y)) return placeRune(G);
      try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
      // érintésnél a joystick fix helyen, lent középen van: az irány a középponthoz képest számít
      if (e.pointerType !== 'mouse') { const c = joyC(G); S.touchUI = 1; joy = { id: e.pointerId, ox: c.x, oy: c.y, x, y, touch: 1, fixed: 1 }; }
      else joy = { id: e.pointerId, ox: x, oy: y, x, y, touch: 0 };
    },
    move(G, x, y, pressed, e) { if (joy && pressed && (!e || e.pointerId === joy.id)) { joy.x = x; joy.y = y; } },
    up(G, x, y, e) { if (joy && (!e || e === true || e.pointerId === joy.id)) joy = null; },
    _S: () => S, /* tesztekhez */
    leave(G) { if (DLC) { const el = document.getElementById('aszdLb'); if (el) el.remove(); } joy = null; K.U = K.D = K.L = K.R = 0; hideStats(); if (S && G && G.running) { saveRun(G); S.left = 1; } bestFlush(); cloudPush('exit'); },
    update(G, dt) {
      if ((S.bfT = (S.bfT || 0) - dt) <= 0) { S.bfT = 5; bestFlush(); }
      view(G); const P = S.P;
      if (S.shop) { S.shop.t += dt; S.shop.shake = Math.max(0, S.shop.shake - dt); }
      if (S.besti) S.besti.t += dt;
      if (S.sel) { S.sel.t += dt; S.sel.shake = Math.max(0, S.sel.shake - dt); if (S.dlo) S.dlo.t += dt; return; }
      if (S.paused) return;
      if (DLC && S.pickA) { S.pickA.t += dt; return; }
      if (S.fuse) { S.fuse.t += dt; return; }
      if (S.drop) { S.drop.t += dt; S.drop.shake = Math.max(0, (S.drop.shake || 0) - dt); return; }
      if (S.choose) { S.choose.t += dt; S.flash = Math.max(0, S.flash - dt); return; }
      if (S.evoQ.length) return openEvo(S.evoQ.shift());
      if (S.dropTok > 0 && !S.fuse && (S.fzTok <= 0 || !fuseOpts().length || S.P.lvl < S.fzLater)) { const o = dropList(); if (o.length) { S.drop = { o, t: 0, sel: null }; joy = null; Sfx.blip(330, .2, 'triangle', .05, .7); return; } S.dropTok = 0; }
      if (S.fzTok > 0 && S.P.lvl >= S.fzLater && (S.fzChk = (S.fzChk || 0) - dt) <= 0 && (S.fzChk = 1) && fuseOpts().length) { S.fuse = { o: fuseOpts(), t: 0 }; joy = null; Sfx.perfect(); setTimeout(() => Sfx.blip(988, .3, 'triangle', .06, 1.5), 200); return; }
      if (S.pending > 0) { S.pending--; return openChoice(); }
      S.t += dt; const st = S.st;
      if (S.t < .02) store.set(LASTK, CH.findIndex(c => c.id === S.ch));
      if ((S.saveT = (S.saveT ?? 10) - dt) <= 0) { S.saveT = 10; saveRun(G); }
      let mx = (K.R ? 1 : 0) - (K.L ? 1 : 0), my = (K.D ? 1 : 0) - (K.U ? 1 : 0);
      if (mx && my) { mx *= .7071; my *= .7071; }
      else if (!mx && !my && joy) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, m = Math.hypot(dx, dy), dz = 8 * G.d, mr = 46 * G.d;
        if (m > dz) { const k = Math.min(1, (m - dz) / (mr - dz)) / m; mx = dx * k; my = dy * k; if (m > mr && !joy.fixed) { joy.ox = joy.x - dx / m * mr; joy.oy = joy.y - dy / m * mr; } } }
      const mm = Math.hypot(mx, my);
      if (P.slowT > 0) P.slowT -= dt; const msp = st.speed * (P.slowT > 0 ? .55 : 1); if (P.kbx || P.kby) { P.x += P.kbx * dt; P.y += P.kby * dt; const f = Math.exp(-7 * dt); P.kbx *= f; P.kby *= f; if (Math.hypot(P.kbx, P.kby) < 8) P.kbx = P.kby = 0; }
      if (mm > .05) { P.x += mx * msp * dt; P.y += my * msp * dt; if (Math.abs(mx) > .15) P.face = mx > 0 ? 1 : -1; P.walk += dt * mm * 11; P.mov = 1; } else P.mov = 0;
      if (has('vac') && (S.vacT2 = (S.vacT2 ?? 30) - dt) <= 0) { S.vacT2 = 30; for (const q of S.gems) if (q.k === 'x') q.pull = 1; }
      if (S.pf.includes('magnes') && (S.vacT = (S.vacT ?? 20) - dt) <= 0) { S.vacT = 20; for (const q of S.gems) if (q.k === 'x') q.pull = 1; }
      if (P.msh > 0 && S.t - (P.shT || -9) > (has('fastsh') ? 3 : 5)) P.sh = Math.min(P.msh, (P.sh || 0) + P.msh * ((S.pf || []).includes('pajzs') ? .35 : .2) * dt);
      P.inv = Math.max(0, P.inv - dt); if (st.regen) P.hp = Math.min(P.mhp, P.hp + st.regen * dt);
      for (const k of ['heat', 'zapor', 'rainT', 'green', 'dry', 'flash']) if (S[k] > 0) S[k] = Math.max(0, S[k] - dt);
      spawner(G, dt); if (DLC) areaTick(G, dt); phases(G, dt); gridBuild(); enemies(G, dt); if (!G.running) return; weapons(G, dt);
      for (const q of S.gems) { const dx = P.x - q.x, dy = P.y - q.y, d2 = dx * dx + dy * dy; if (!q.pull && d2 < st.magnet * st.magnet) q.pull = 1;
        if (q.pull) { q.sp = (q.sp || 140) + 900 * dt; const d = Math.sqrt(d2) || 1; q.x += dx / d * q.sp * dt; q.y += dy / d * q.sp * dt; if (d < 16) { q.dead = 1; collect(G, q); } } }
      for (const p of S.pt) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .92; p.vy *= .92; p.l -= dt; }
      for (const n of S.nums) { n.y -= 26 * dt; n.l -= dt; } for (const r of S.rings) r.l -= dt * 3; for (const s of S.slashes) s.l -= dt; for (const b of S.bolts) b.l -= dt;
      if (S.banner && (S.banner.l -= dt) <= 0) S.banner = null;
      for (const k of ['taunt', 'say', 'melt', 'note']) if (S[k] && (S[k].l -= dt) <= 0) { if (k === 'taunt') { const x = S.P.x + V.hw - 46, y = S.P.y - 20; part(x, y, 22, '190,160,110', 160, .7); Sfx.noise(.4, .12, 500); } S[k] = null; }
      if (!lv('sugar') && !lv('hidromonitor')) S.beams = [];
      const live = a => a.filter(o => !o.dead); S.en = live(S.en); S.pr = live(S.pr); S.gems = live(S.gems); S.bombs = live(S.bombs); S.clouds = live(S.clouds);
      S.ep = live(S.ep); S.cans = live(S.cans); S.geys = live(S.geys); S.hail = live(S.hail);
      S.pt = S.pt.filter(p => p.l > 0); S.nums = S.nums.filter(n => n.l > 0); S.rings = S.rings.filter(r => r.l > 0); S.slashes = S.slashes.filter(s => s.l > 0); S.bolts = S.bolts.filter(b => b.l > 0);
      if ((S.unT -= dt) <= 0) { S.unT = .5; checkUnlocks(G); }
      if ((S.hudT -= dt) <= 0 && S.dirty) { S.hudT = .25; S.dirty = 0; hud(); }
    },
    draw(g, G, t) {
      view(G); if (sprSc !== V.sc) build(); else if (artMiss && (artDirty || (!ART && window.ABR) || ((t * 2 | 0) % 6 === 0 && (t * 60 | 0) % 30 === 0))) { artDirty = 0; buildSpr(); } if (portD !== G.d || (portMiss && ART && (t * 60 | 0) % 20 === 0)) portraits(G.d);
      if (!G.running && S.started && !S.over && G.score >= 0 && UI.pStart.hidden) { S.over = 1; if (!S.left) clearSave(); showStats(); checkUnlocks(G); if (DLC) dlcOver(G); }
      const P = S.P, sc = V.sc, d = G.d, W = G.W, H = G.H, X = wx => (wx - P.x) * sc + W / 2, Y = wy => (wy - P.y) * sc + H / 2, vis = (x, y, m) => x > -m && y > -m && x < W + m && y < H + m, ar = S.st.area;
      // talaj
      const ts = TILE.width, mod = (a, n) => ((a % n) + n) % n, sx0 = -Math.round(mod(P.x * sc - W / 2, ts)), sy0 = -Math.round(mod(P.y * sc - H / 2, ts));
      for (let x = sx0; x < W; x += ts) for (let y = sy0; y < H; y += ts) g.drawImage(TILE, x, y);
      if (DLC) dlcGround(g, G, X, Y);
      if (S.green > 0) { g.fillStyle = `rgba(70,160,60,${.34 * Math.min(1, S.green / 2)})`; g.fillRect(0, 0, W, H); }
      if (S.dry > 0) { g.fillStyle = `rgba(180,120,50,${.14 * Math.min(1, S.dry * 3)})`; g.fillRect(0, 0, W, H); }
      // csepegtető nyom
      if (S.trail.length) { const E = lv('csatorna'), w = (E ? 24 : 11 + lv('cso') * 1.6) * ar * sc; g.lineCap = 'round'; g.lineJoin = 'round';
        for (const [c, k] of [[E ? 'rgba(25,120,230,.4)' : 'rgba(25,120,230,.32)', 2], ['rgba(150,215,255,.5)', .7]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); S.trail.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))); g.stroke(); } }
      // tócsa és felhők árnyéka
      const pr = puddleR();
      if (pr) { const R = pr * sc, E = lv('gyogyforras'); g.fillStyle = E ? 'rgba(40,200,170,.36)' : 'rgba(25,135,255,.34)'; g.beginPath(); g.ellipse(W / 2, H / 2 + 6 * sc, R, R * .92, 0, 0, TAU); g.fill(); g.strokeStyle = E ? 'rgba(170,255,220,.6)' : 'rgba(150,215,255,.55)'; g.lineWidth = 2 * d; g.stroke();
        g.strokeStyle = 'rgba(190,230,255,.4)'; g.lineWidth = 1.5 * d; for (let i = 0; i < 2; i++) { const k = (t * .7 + i * .5) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.ellipse(W / 2, H / 2 + 6 * sc, R * k, R * .92 * k, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1;
        if (E) { g.fillStyle = 'rgba(126,240,164,.8)'; for (let i = 0; i < 5; i++) { const k = (t * .8 + i * .2) % 1, a = i * 1.3; g.globalAlpha = 1 - k; heart(g, W / 2 + Math.cos(a) * R * .5, H / 2 + Math.sin(a) * R * .4 - k * 30 * sc, 3 * sc); } g.globalAlpha = 1; } }
      if (S.clouds.length) { const L2 = layer(W, H), q = L2.getContext('2d'); q.clearRect(0, 0, W, H); q.fillStyle = '#5a96f0';
        for (const c of S.clouds) { const x = X(c.x), y = Y(c.y), R = c.R * sc; q.beginPath(); q.ellipse(x, y, R, R * .9, 0, 0, TAU); q.fill(); }
        g.globalAlpha = .08; g.drawImage(L2, 0, 0, W, H); g.globalAlpha = 1;
        for (const c of S.clouds) { const a = Math.min(1, c.l0 * 4, c.life * 3), x = X(c.x), y = Y(c.y), R = c.R * sc; g.strokeStyle = `rgba(140,200,255,${.18 * a})`; g.lineWidth = 1 * sc; g.beginPath(); g.ellipse(x, y, R, R * .9, 0, 0, TAU); g.stroke(); } }
      // gejzírek figyelmeztetése, féreg/Szilárd repedései
      for (const q of S.geys) { const x = X(q.x), y = Y(q.y), R = q.R * sc; if (q.t < 0) { g.strokeStyle = `rgba(150,215,255,${.5 + .5 * Math.sin(t * 30)})`; g.lineWidth = 2 * d; g.setLineDash([5 * d, 4 * d]); g.beginPath(); g.ellipse(x, y, R, R * .6, 0, 0, TAU); g.stroke(); g.setLineDash([]); } }
      for (const e of S.en) { if (e.st === 'warn') { const x = X(e.wx), y = Y(e.wy), R = (e.type === 'szilard' ? 62 : 58) * sc, k = 1 - e.stT / (e.type === 'szilard' ? .9 : .75);
          g.fillStyle = `rgba(120,60,20,${.25 + .25 * k})`; g.beginPath(); g.ellipse(x, y, R, R * .55, 0, 0, TAU); g.fill(); g.strokeStyle = '#3a1a0a'; g.lineWidth = 2.5 * d; g.lineCap = 'round';
          for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + e.id; ln(g, x, y, x + Math.cos(a) * R * k, y + Math.sin(a) * R * .55 * k); } }
        else if (e.under) { const x = X(e.x), y = Y(e.y); if (!vis(x, y, 60)) continue; g.fillStyle = 'rgba(120,90,50,.55)'; g.beginPath(); g.ellipse(x, y, 22 * sc, 9 * sc, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(200,170,120,.6)'; for (let i = 0; i < 3; i++) circ(g, x + Math.sin(t * 9 + i * 2) * 14 * sc, y - Math.abs(Math.cos(t * 7 + i)) * 6 * sc, 2.4 * sc); } }
      // cseppek és tárgyak
      for (const q of S.gems) { const x = X(q.x), y = Y(q.y); if (!vis(x, y, 20)) continue;
        if (q.k === 'x') { g.fillStyle = q.v >= 6 ? '#ffd23f' : q.v >= 3 ? '#5ee08a' : '#6cc6ff'; drop(g, x, y, (4 + Math.min(3, q.v * .4)) * sc); g.fillStyle = 'rgba(255,255,255,.7)'; circ(g, x - 1.4 * sc, y + .5 * sc, 1.1 * sc); }
        else if (q.k === 'h') { g.fillStyle = '#ff5a4d'; heart(g, x, y + Math.sin(t * 5) * 2 * sc, 8 * sc); }
        else if (q.k === 'm') ico(g, 'magnes', x, y + Math.sin(t * 5) * 2 * sc, 22 * sc);
        else if (q.k === 'g') { const yy = y + Math.sin(t * 4 + q.x) * 1.5 * sc, sq = Math.abs(Math.cos(t * 3 + q.y)); g.fillStyle = '#b8860b'; g.beginPath(); g.ellipse(x, yy + .8 * sc, 6 * sc * (.35 + .65 * sq), 6 * sc, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(x, yy, 5.4 * sc * (.35 + .65 * sq), 5.4 * sc, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; circ(g, x - 1.6 * sc * sq, yy - 1.8 * sc, 1.3 * sc); }
        else { const k = (1 + .08 * Math.sin(t * 6)) * (q.dbl ? 1.25 : 1); if (q.dbl) { g.fillStyle = `rgba(255,210,63,${.25 + .15 * Math.sin(t * 8)})`; circ(g, x, y, 24 * sc); }
          g.fillStyle = q.dbl ? '#b8860b' : '#8a5a1e'; rrp(g, x - 13 * sc * k, y - 9 * sc * k, 26 * sc * k, 18 * sc * k, 3 * sc); g.fillStyle = q.dbl ? '#ffd23f' : '#e8b656'; g.fillRect(x - 13 * sc * k, y - 3 * sc, 26 * sc * k, 3 * sc); circ(g, x, y - 1 * sc, 3 * sc); } }
      // Szilárd olvadása
      if (S.melt && SPR.szilard) { const m = S.melt, k = 1 - m.l / 2.6, x = X(m.x), y = Y(m.y), sp = SPR.szilard; g.fillStyle = `rgba(40,140,255,${.45 * Math.min(1, k * 2)})`; g.beginPath(); g.ellipse(x, y + 20 * sc, (20 + k * 50) * sc, (7 + k * 18) * sc, 0, 0, TAU); g.fill();
        if (k < .85) { g.save(); g.globalAlpha = 1 - k; g.translate(x, y + 26 * sc); g.scale(1 + k * .6, 1 - k); g.drawImage(sp.c, -sp.sw / 2, -sp.sh / 2 + sp.oy - 26 * sc); g.restore(); } }
      // virágok (virágzás) és elszáradásuk (harag)
      if (S.flw.length) { const FC = ['#ff6a8a', '#ffd23f', '#9a7aff', '#ff9a3a', '#ffffff', '#6cc6ff']; for (const f of S.flw) { const x = X(f.x), y = Y(f.y); if (!vis(x, y, 20)) continue; const gk = f.g * f.s * sc, w = f.w, droop = w * 1.1;
        g.strokeStyle = w > .5 ? '#7a5a2a' : '#4a9a3a'; g.lineWidth = 1.6 * sc; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + droop * 6 * sc, y - 8 * gk, x + Math.sin(droop) * 9 * gk, y - (1 - droop * .45) * 14 * gk); g.stroke();
        const hx = x + Math.sin(droop) * 9 * gk, hy = y - (1 - droop * .45) * 14 * gk; if (gk < .15) continue;
        g.fillStyle = w > 0 ? `rgb(${Math.round(160 - w * 40)},${Math.round(110 - w * 50)},${Math.round(60 - w * 30)})` : FC[f.c]; if (w < .2) g.fillStyle = FC[f.c];
        for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + f.ph; circ(g, hx + Math.cos(a) * 3.4 * gk * (1 - w * .5), hy + Math.sin(a) * 3.4 * gk * (1 - w * .5), 2.6 * gk * (1 - w * .4)); }
        g.fillStyle = w > .4 ? '#5a3a1a' : '#ffe27a'; circ(g, hx, hy, 1.8 * gk); } }
      // homoki tornádók
      for (const t2 of S.torns) { const x = X(t2.x), y = Y(t2.y), k = Math.min(1, t2.l); g.globalAlpha = k;
        for (let i = 0; i < 7; i++) { const h = i * 9 * sc, w = (10 + i * 5) * sc, o = Math.sin(t * 9 + i * .9 + t2.s) * 6 * sc; g.strokeStyle = `rgba(${i % 2 ? '232,207,154' : '176,138,82'},.8)`; g.lineWidth = 3 * sc; g.beginPath(); g.ellipse(x + o, y - h, w, w * .3, 0, 0, TAU); g.stroke(); }
        g.fillStyle = 'rgba(176,138,82,.25)'; g.beginPath(); g.ellipse(x, y, 26 * sc, 9 * sc, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
      // lángoló föld
      for (const f of S.fires) { const x = X(f.x), y = Y(f.y); if (!vis(x, y, 60 * sc)) continue; const k = Math.min(1, f.l / .6, (f.m - f.l) * 4 + .2), fl = .85 + .15 * Math.sin(t * 18 + f.x);
        g.fillStyle = `rgba(120,30,10,${.35 * k})`; g.beginPath(); g.ellipse(x, y, f.r * sc, f.r * .55 * sc, 0, 0, TAU); g.fill();
        g.fillStyle = `rgba(255,110,30,${.45 * k})`; g.beginPath(); g.ellipse(x, y, f.r * .75 * sc * fl, f.r * .4 * sc * fl, 0, 0, TAU); g.fill();
        g.fillStyle = `rgba(255,200,80,${.55 * k})`; for (let i = 0; i < 3; i++) { const ox = Math.sin(f.x + i * 2.1) * f.r * .4 * sc, h = (10 + 8 * Math.sin(t * 14 + i + f.y)) * sc * k; g.beginPath(); g.moveTo(x + ox - 5 * sc, y); g.quadraticCurveTo(x + ox, y - h * 1.6, x + ox + 5 * sc, y); g.fill(); } }
      // támadások figyelmeztetései (az isten és a bossok)
      for (const w of S.warns) { const k = clamp(w.t / w.d, 0, 1), x = X(w.x), y = Y(w.y);
        if (w.line) { const x2 = X(w.x + Math.cos(w.a) * w.L), y2 = Y(w.y + Math.sin(w.a) * w.L); g.strokeStyle = w.pc ? `rgba(255,240,200,${.3 + .6 * k})` : `rgba(255,90,40,${.25 + .45 * k})`; g.lineWidth = w.w * 2 * sc * (.4 + .6 * k); g.lineCap = 'round'; ln(g, x, y, x2, y2); continue; }
        if (w.sink) { g.fillStyle = `rgba(40,24,10,${.3 + .4 * k})`; g.beginPath(); g.ellipse(x, y, w.R * sc, w.R * .6 * sc, 0, 0, TAU); g.fill(); g.strokeStyle = `rgba(216,185,138,${.5 + .4 * k})`; g.lineWidth = 2 * d; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x, y, w.R * sc * ((t * .8 + i / 3) % 1), w.R * .6 * sc * ((t * .8 + i / 3) % 1), 0, 0, TAU); g.stroke(); } continue; }
        if (w.stone) { const hh = (1 - k) * 160 * sc; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y, w.R * .5 * sc * (.4 + k * .6), w.R * .3 * sc * (.4 + k * .6), 0, 0, TAU); g.fill(); g.fillStyle = '#8a8070'; rrp(g, x - 14 * sc, y - hh - 10 * sc, 28 * sc, 20 * sc, 4 * sc); g.fillStyle = '#b0a492'; g.fillRect(x - 14 * sc, y - hh - 10 * sc, 28 * sc, 6 * sc); }
        g.fillStyle = `rgba(200,80,20,${.12 + .25 * k})`; g.beginPath(); g.ellipse(x, y, w.R * sc, w.R * .6 * sc, 0, 0, TAU); g.fill(); g.strokeStyle = `rgba(255,140,60,${.4 + .5 * k})`; g.lineWidth = 2 * d; g.beginPath(); g.ellipse(x, y, w.R * sc * k, w.R * .6 * sc * k, 0, 0, TAU); g.stroke(); }
      for (const f of S.blasts) { const k = f.l / f.d, x = X(f.x), y = Y(f.y);
        if (f.line) { const x2 = X(f.x + Math.cos(f.a) * f.L), y2 = Y(f.y + Math.sin(f.a) * f.L); g.lineCap = 'round'; g.strokeStyle = `rgba(255,170,60,${.7 * k})`; g.lineWidth = f.w * 2 * sc; ln(g, x, y, x2, y2); g.strokeStyle = `rgba(255,240,190,${k})`; g.lineWidth = f.w * .7 * sc; ln(g, x, y, x2, y2); continue; }
        const gr = g.createRadialGradient(x, y, 0, x, y, f.R * sc); gr.addColorStop(0, `rgba(255,230,160,${.85 * k})`); gr.addColorStop(.6, `rgba(230,120,40,${.55 * k})`); gr.addColorStop(1, 'rgba(160,60,10,0)'); g.fillStyle = gr; circ(g, x, y, f.R * sc); }
      // ellenségek
      S.en.sort((a, b) => a.y - b.y);
      g.fillStyle = 'rgba(0,0,0,.22)'; for (const e of S.en) { if (e.under || e.T.god) continue; const x = X(e.x), y = Y(e.y); if (!vis(x, y, 60 * sc)) continue; g.beginPath(); g.ellipse(x, y + e.r * .95 * sc, e.r * .85 * sc, e.r * .28 * sc, 0, 0, TAU); g.fill(); }
      let szDraw = null, godDraw = null;
      for (const e of S.en) { if (e.under) continue; const x = X(e.x), y = Y(e.y), sp = SPR[e.type]; if (e.T.god) { godDraw = [e, x, y]; continue; } if (!vis(x, y, (sp ? sp.sh : 60) + 20)) continue;
        const ay = e.air > 0 ? -Math.sin(e.air / .55 * Math.PI) * 26 * sc : 0;
        if (!sp) { g.fillStyle = `rgba(${FCOL[e.T.f] || '120,90,60'},.9)`; circ(g, x, y + ay, e.r * sc); continue; }
        if (e.type === 'szilard') { szDraw = [e, x, y]; continue; }
        const fl = S.P.x < e.x ? -1 : 1, bob = Math.sin(t * 8 + e.ph) * 1.2 * sc;
        g.save(); g.translate(Math.round(x), Math.round(y + ay + bob)); if (e.T.ghost) g.globalAlpha = .62 + .2 * Math.sin(t * 3 + e.ph);
        if (e.T.flap) g.scale(1, .8 + .2 * Math.abs(Math.sin(t * 14 + e.ph))); if (e.T.spin && e.chg) g.rotate(Math.sin(t * 20) * .25);
        g.scale(fl, 1); g.drawImage(sp.c, -sp.sw / 2, -sp.sh / 2 + sp.oy); if (e.flash > 0) { g.globalAlpha *= .55; g.drawImage(sp.w, -sp.sw / 2, -sp.sh / 2 + sp.oy); } g.restore();
        if (e.chg && e.chg.st === 'wind') { g.strokeStyle = `rgba(255,90,60,${.5 + .5 * Math.sin(t * 30)})`; g.lineWidth = 2 * d; g.beginPath(); g.arc(x, y, e.r * 1.4 * sc, 0, TAU); g.stroke(); }
        if (e.freeze > 0) { g.fillStyle = 'rgba(140,215,255,.45)'; circ(g, x, y + ay, e.r * 1.05 * sc); g.strokeStyle = 'rgba(235,250,255,.9)'; g.lineWidth = 1.5 * d; g.beginPath(); g.arc(x, y + ay, e.r * 1.05 * sc, 0, TAU); g.stroke(); }
        else if (e.slow > 0) { g.fillStyle = 'rgba(108,198,255,.85)'; drop(g, x, y + sp.oy - sp.sh / 2 - 4 * sc, 3 * sc); }
        if (e.T.boss) { const w = 70 * sc, yy = y + sp.oy - sp.sh / 2 - 10 * sc; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x - w / 2, yy, w, 6 * sc); g.fillStyle = '#ff5a4d'; g.fillRect(x - w / 2, yy, w * Math.max(0, e.hp / e.mhp), 6 * sc); } }
      // Szikkadt Szilárd: homokpergés körülötte
      const drawSz = (x, y, a, fl = 0) => { const sp = SPR.szilard; if (!sp) return; const r = 36 * sc;
        g.globalAlpha = a; const sy = Math.round(y - sp.sh / 2 + sp.oy + Math.sin(t * 3) * 2 * sc); g.drawImage(sp.c, Math.round(x - sp.sw / 2), sy); if (fl) { g.globalAlpha = a * .5; g.drawImage(sp.w, Math.round(x - sp.sw / 2), sy); g.globalAlpha = a; }
        g.fillStyle = 'rgba(216,185,138,.85)'; for (let i = 0; i < 7; i++) { const k = (t * 1.3 + i * .37) % 1; circ(g, x + (Math.sin(i * 3.1) * .7) * r, y + (.7 + k * .5) * r, 1.4 * sc); }
        for (let i = 0; i < 8; i++) { const k = (t * 1.6 + i * .21) % 1, a2 = i * .8 + t; g.fillStyle = `rgba(200,170,120,${.7 * (1 - k)})`; circ(g, x + Math.cos(a2) * (1.1 + k * .6) * r, y + Math.sin(a2) * .5 * r - k * r, (1.2 + k * 2.5) * sc); }
        const gl = .55 + .45 * Math.sin(t * 6); g.fillStyle = `rgba(255,40,30,${.22 * gl})`; circ(g, x, y - sp.sh * .5 + sp.oy + sp.sh * .2, 14 * sc); g.globalAlpha = 1; };
      if (szDraw) { const [e, x, y] = szDraw; drawSz(x, y, 1, e.flash > 0); }
      // az Aszály Istene: aura, lebegés, leereszkedés
      if (godDraw && SPR[godDraw[0].type]) { const [e, x, y0] = godDraw, sp = SPR[e.type], dn = e.dsc > 0 ? e.dsc / 3 : 0, y = y0 - dn * dn * H * .9 + Math.sin(t * 1.4) * 6 * sc;
        const gr = g.createRadialGradient(x, y - sp.sh * .08, 0, x, y - sp.sh * .08, sp.sh * .75); gr.addColorStop(0, `rgba(255,200,90,${.35 + .1 * Math.sin(t * 3)})`); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; circ(g, x, y - sp.sh * .08, sp.sh * .75);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y0 + e.r * .6 * sc, e.r * 1.2 * sc * (1 - dn * .6), e.r * .35 * sc * (1 - dn * .6), 0, 0, TAU); g.fill();
        if (e.shield) { g.strokeStyle = `rgba(255,220,120,${.5 + .3 * Math.sin(t * 8)})`; g.lineWidth = 4 * d; g.beginPath(); g.arc(x, y - sp.sh * .08, sp.sh * .48, 0, TAU); g.stroke(); }
        g.drawImage(sp.c, Math.round(x - sp.sw / 2), Math.round(y - sp.sh * .58)); if (e.trans > 0) { g.globalAlpha = .4 + .4 * Math.sin(t * 30); g.drawImage(sp.w, Math.round(x - sp.sw / 2), Math.round(y - sp.sh * .58)); g.globalAlpha = 1; } if (e.flash > 0) { g.globalAlpha = .4; g.drawImage(sp.w, Math.round(x - sp.sw / 2), Math.round(y - sp.sh * .58)); g.globalAlpha = 1; }
        for (const c of S.crystals) { const cx = X(c.x), cy = Y(c.y), on = c.on; g.fillStyle = on ? 'rgba(108,198,255,.35)' : 'rgba(108,198,255,.15)'; g.beginPath(); g.ellipse(cx, cy, 34 * sc, 18 * sc, 0, 0, TAU); g.fill(); g.fillStyle = on ? '#bfe9ff' : '#6cc6ff'; g.beginPath(); g.moveTo(cx, cy - 26 * sc); g.lineTo(cx + 9 * sc, cy - 6 * sc); g.lineTo(cx, cy + 4 * sc); g.lineTo(cx - 9 * sc, cy - 6 * sc); g.fill();
          if (c.p > 0) { g.strokeStyle = '#fff'; g.lineWidth = 3 * d; g.beginPath(); g.arc(cx, cy - 10 * sc, 20 * sc, -Math.PI / 2, -Math.PI / 2 + TAU * c.p); g.stroke(); } } }
      // képernyőn kívüli boss jelzése a szélen
      { const b = S.bossE && !S.bossE.dead && !(S.bossE.dsc > 0) ? S.bossE : null; if (b) { const bx = X(b.x), by = Y(b.y), m = 40 * d;
        if (bx < -10 || by < -10 || bx > W + 10 || by > H + 10) { const ang = Math.atan2(by - H / 2, bx - W / 2), cx = W / 2, cy = H / 2, hw = W / 2 - m, hh = H / 2 - m - 50 * d, kx = Math.abs(Math.cos(ang)) > 1e-3 ? hw / Math.abs(Math.cos(ang)) : 1e9, ky = Math.abs(Math.sin(ang)) > 1e-3 ? hh / Math.abs(Math.sin(ang)) : 1e9, r = Math.min(kx, ky), ix = clamp(cx + Math.cos(ang) * r, m, W - m), iy = clamp(cy + 25 * d + Math.sin(ang) * r, 150 * d, H - m), pl = 1 + .08 * Math.sin(t * 6);
          g.save(); g.translate(ix, iy); g.rotate(ang); g.fillStyle = '#ff5a4d'; g.beginPath(); g.moveTo(34 * d * pl, 0); g.lineTo(20 * d, -10 * d); g.lineTo(20 * d, 10 * d); g.closePath(); g.fill(); g.restore();
          g.fillStyle = 'rgba(20,6,4,.88)'; circ(g, ix, iy, 21 * d * pl); g.strokeStyle = '#ff5a4d'; g.lineWidth = 2.2 * d; g.beginPath(); g.arc(ix, iy, 21 * d * pl, 0, TAU); g.stroke();
          const sp = SPR[b.type]; if (sp) { const sc2 = 32 * d / Math.max(sp.sw, sp.sh); g.save(); g.beginPath(); g.arc(ix, iy, 19 * d, 0, TAU); g.clip(); g.drawImage(sp.c, ix - sp.sw * sc2 / 2, iy - sp.sh * sc2 / 2, sp.sw * sc2, sp.sh * sc2); g.restore(); }
          g.font = `800 ${10 * d}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3 * d; g.strokeStyle = 'rgba(0,0,0,.7)'; const dist = Math.round(Math.hypot(b.x - P.x, b.y - P.y) / 10) + ' m'; g.strokeText(dist, ix, iy + 30 * d); g.fillStyle = '#ffb0a0'; g.fillText(dist, ix, iy + 30 * d); } } }
      // előzetes megjelenés a képernyő szélén
      if (S.taunt) { const k = S.taunt.l, a = Math.min(1, (3.2 - k) * 3, k * 3), x = W - 46 * sc, y = H / 2 - 20 * sc; drawSz(x, y, a); }
      // keringő pajzslemezek
      if (S.plates) for (const pl of S.plates) { const x = X(pl.x), y = Y(pl.y), z = pl.sz * sc / 13; g.save(); g.translate(x, y); g.rotate(pl.a + Math.PI / 2);
        g.shadowColor = '#6cc6ff'; g.shadowBlur = 10 * sc; g.fillStyle = '#8c98a6'; g.beginPath(); g.moveTo(-11 * z, -10 * z); g.lineTo(11 * z, -10 * z); g.lineTo(11 * z, 2 * z); g.quadraticCurveTo(0, 14 * z, -11 * z, 2 * z); g.closePath(); g.fill(); g.shadowBlur = 0;
        g.fillStyle = '#c9d3de'; g.beginPath(); g.moveTo(-8 * z, -7.5 * z); g.lineTo(8 * z, -7.5 * z); g.lineTo(8 * z, 1.5 * z); g.quadraticCurveTo(0, 10.5 * z, -8 * z, 1.5 * z); g.closePath(); g.fill();
        g.fillStyle = '#3aa6f5'; drop(g, 0, -1 * z, 3.4 * z); if (lv('egisz')) { g.strokeStyle = '#ffd23f'; g.lineWidth = 1.5 * z; g.beginPath(); g.moveTo(-11 * z, -10 * z); g.lineTo(11 * z, -10 * z); g.stroke(); } g.restore(); }
      // közelharc: repedések, kalapácsok, kasza- és pengeívek, láncgolyók
      for (const c of S.cracks) { const k = Math.min(1, c.l / .6), x = X(c.x), y = Y(c.y); g.strokeStyle = `rgba(60,38,18,${.6 * k})`; g.lineWidth = 2.2 * sc; g.lineCap = 'round'; g.lineJoin = 'round';
        for (let i = 0; i < 7; i++) { let a = c.s + i * .9, px = x, py = y; g.beginPath(); g.moveTo(px, py); for (let j = 1; j <= 4; j++) { a += Math.sin(c.s * 3 + i * 5 + j) * .5; px += Math.cos(a) * c.R * .25 * sc; py += Math.sin(a) * c.R * .16 * sc; g.lineTo(px, py); } g.stroke(); }
        g.fillStyle = `rgba(108,198,255,${.25 * k})`; g.beginPath(); g.ellipse(x, y, c.R * .45 * sc, c.R * .27 * sc, 0, 0, TAU); g.fill(); }
      for (const h of S.hams) { const k = Math.min(1, h.t / h.d), x = X(h.x), y = Y(h.y), up = (1 - k) * (1 - k) * 110 * sc, after = h.t > h.d ? 1 - (h.t - h.d) / .25 : 1;
        if (k < 1) { g.fillStyle = `rgba(0,0,0,${.15 + .25 * k})`; g.beginPath(); g.ellipse(x, y, 20 * sc * (.5 + k * .5), 7 * sc * (.5 + k * .5), 0, 0, TAU); g.fill(); }
        g.save(); g.globalAlpha = Math.max(0, after); g.translate(x, y - up - 14 * sc); g.rotate(h.a * (1 - k) * 1.2); const z = sc * 1.25;
        g.fillStyle = '#7a4a24'; g.fillRect(-2 * z, -26 * z, 4 * z, 26 * z); g.fillStyle = '#5a6672'; rrp(g, -13 * z, -8 * z, 26 * z, 15 * z, 3 * z); g.fillStyle = '#8c98a6'; rrp(g, -13 * z, -8 * z, 26 * z, 5 * z, 2 * z);
        g.fillStyle = '#3aa6f5'; circ(g, 0, 0, 3.5 * z); g.fillStyle = '#e8b656'; g.fillRect(-13 * z, 5 * z, 26 * z, 2 * z); g.restore();
        if (h.t > h.d && h.t < h.d + .12) { g.fillStyle = `rgba(255,255,255,${.6 * (1 - (h.t - h.d) / .12)})`; circ(g, x, y, 36 * sc); } }
      for (const m of S.mel) { const p = 1 - m.l / m.d, x = X(m.x), y = Y(m.y), R = m.R * sc, a0 = m.a - m.w * m.dir, a1 = a0 + m.w * 2 * m.dir * Math.min(1, p * 1.6), fade = Math.min(1, m.l / m.d * 2);
        g.save(); if (m.k === 'kasza') { const gr = g.createRadialGradient(x, y, R * .45, x, y, R); gr.addColorStop(0, 'rgba(108,198,255,0)'); gr.addColorStop(.75, m.gold ? `rgba(255,210,63,${.45 * fade})` : `rgba(120,200,255,${.45 * fade})`); gr.addColorStop(1, `rgba(255,255,255,${.85 * fade})`);
            g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, a0, a1, m.dir < 0); g.arc(x, y, R * .5, a1, a0, m.dir > 0); g.closePath(); g.fill();
            g.strokeStyle = m.gold ? `rgba(255,236,150,${fade})` : `rgba(230,248,255,${fade})`; g.lineWidth = 3.5 * sc; g.beginPath(); g.arc(x, y, R, a0, a1, m.dir < 0); g.stroke();
            g.fillStyle = `rgba(255,255,255,${fade})`; for (let i = 0; i < 6; i++) { const b = a0 + (a1 - a0) * (i / 5), rr = R * (.8 + .25 * Math.sin(i * 7 + m.a * 9)); circ(g, x + Math.cos(b) * rr, y + Math.sin(b) * rr, 2 * sc); } }
          else { g.shadowColor = '#6cc6ff'; g.shadowBlur = 12 * sc; g.strokeStyle = `rgba(200,240,255,${fade})`; g.lineWidth = (m.last ? 7 : 4.5) * sc; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, R * .82, a0, a1, m.dir < 0); g.stroke();
            g.strokeStyle = `rgba(255,255,255,${fade})`; g.lineWidth = 1.6 * sc; g.stroke(); if (m.last) { g.fillStyle = `rgba(160,225,255,${.35 * fade})`; g.beginPath(); g.moveTo(x, y); g.arc(x, y, R, m.a - m.w, m.a + m.w); g.closePath(); g.fill(); } }
        g.restore(); }
      for (const q of S.ltrail) { const k = q.l / .22; g.fillStyle = `rgba(150,215,255,${.28 * k})`; circ(g, X(q.x), Y(q.y), (lv('orveny_lanc') ? 17 : 10) * sc * k); }
      for (const b of [...(S.balls || []), ...(S.fzBall && S.fz === 'lanc' ? [S.fzBall] : [])]) { const x = X(b.x), y = Y(b.y); g.strokeStyle = '#5a6672'; g.lineWidth = 2.2 * sc; g.setLineDash([4 * sc, 3 * sc]); ln(g, W / 2, H / 2 - 2 * sc, x, y); g.setLineDash([]);
        if (lv('orveny_lanc')) { g.strokeStyle = 'rgba(108,198,255,.35)'; g.lineWidth = 3 * sc; g.beginPath(); g.arc(x, y, b.r * 1.7 * sc, S.t * 8, S.t * 8 + 4); g.stroke(); }
        g.fillStyle = '#46525f'; circ(g, x, y, b.r * sc); g.fillStyle = '#6a7684'; circ(g, x - b.r * .3 * sc, y - b.r * .3 * sc, b.r * .55 * sc); g.fillStyle = '#3aa6f5'; circ(g, x, y, b.r * .32 * sc);
        g.fillStyle = '#8c98a6'; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + b.a; g.beginPath(); g.moveTo(x + Math.cos(a) * b.r * .9 * sc, y + Math.sin(a) * b.r * .9 * sc); g.lineTo(x + Math.cos(a + .25) * b.r * 1.35 * sc, y + Math.sin(a + .25) * b.r * 1.35 * sc); g.lineTo(x + Math.cos(a + .5) * b.r * .9 * sc, y + Math.sin(a + .5) * b.r * .9 * sc); g.fill(); } }
      // PID-legyező, aranyseprű, PID-örvény, relékockák
      for (const c of S.cones) { const k = c.l / (c.gold ? .45 : .3), x = X(c.x), y = Y(c.y), R = c.R * sc * (1.05 - k * .3); g.fillStyle = c.gold ? `rgba(255,210,63,${.4 * k})` : `rgba(90,216,224,${.35 * k})`; g.beginPath(); g.moveTo(x, y); g.arc(x, y, R, c.a - c.w, c.a + c.w); g.closePath(); g.fill();
        g.strokeStyle = c.gold ? `rgba(255,240,170,${k})` : `rgba(200,250,255,${k})`; g.lineWidth = 2 * d; g.beginPath(); g.arc(x, y, R, c.a - c.w, c.a + c.w); g.stroke(); }
      if (lv('pidevo')) { const R = 140 * ar * sc; g.strokeStyle = 'rgba(90,216,224,.55)'; g.lineWidth = 3 * d; g.lineCap = 'round'; for (let j = 0; j < 3; j++) { g.beginPath(); for (let i = 0; i < 30; i++) { const a = S.sig.pa + j * 2.09 + i * .14, r = R * (.25 + i / 40); g.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * .8); } g.stroke(); } }
      if (S.sig.cubes) { const cs = S.sig.cubes; if (lv('releevo')) { g.strokeStyle = `rgba(120,200,255,${.5 + .3 * Math.sin(t * 20)})`; g.lineWidth = 2 * d; g.beginPath(); cs.forEach((c, i) => i ? g.lineTo(X(c.x), Y(c.y)) : g.moveTo(X(c.x), Y(c.y))); g.closePath(); g.stroke(); }
        for (const c of cs) { g.save(); g.translate(X(c.x), Y(c.y)); g.rotate(t * 2); g.fillStyle = '#2a5ab8'; rrp(g, -6 * sc, -6 * sc, 12 * sc, 12 * sc, 2 * sc); g.strokeStyle = '#bfe8ff'; g.lineWidth = 1.2 * sc; g.strokeRect(-3 * sc, -3 * sc, 6 * sc, 6 * sc); g.restore(); } }
      // slagostor
      for (const s of S.slashes) { if (s.a == null) s.a = s.dir > 0 ? 0 : Math.PI; const a = s.l / .26, x = X(s.x), y = Y(s.y), len = s.len * sc * Math.min(1, (1 - a) * 4 + .3), ca = Math.cos(s.a), sa = Math.sin(s.a), bend = 34 * sc * a * Math.sin(t * 30);
        g.globalAlpha = Math.min(1, a * 1.6); g.lineCap = 'round'; g.save(); g.translate(x, y); g.rotate(s.a); s.dir = 1; const ex = len, ey = 0;
        g.strokeStyle = '#14592a'; g.lineWidth = 11 * sc; g.beginPath(); g.moveTo(10 * sc, 0); g.bezierCurveTo(len * .3, -bend, len * .65, bend, ex, ey); g.stroke(); g.strokeStyle = '#49c468'; g.lineWidth = 6 * sc; g.stroke(); g.strokeStyle = 'rgba(200,255,210,.7)'; g.lineWidth = 2 * sc; g.stroke();
        g.fillStyle = '#e8b656'; rrp(g, ex - 7 * sc, -5 * sc, 12 * sc, 10 * sc, 2 * sc); g.fillStyle = 'rgba(200,240,255,.9)'; for (let i = 0; i < 9; i++) { const k = (1 - a) * (14 + i * 5) * sc; circ(g, ex + k, Math.sin(i * 2.2) * k * .6, (3.4 - i * .25) * sc); }
        g.restore(); g.globalAlpha = 1; continue;
        g.strokeStyle = '#1d7a36'; g.lineWidth = 9 * sc; g.beginPath(); g.moveTo(x + s.dir * 10 * sc, y); g.quadraticCurveTo(x + s.dir * len * .5, y - 28 * sc * a, x + s.dir * len, y + 4 * sc); g.stroke();
        g.strokeStyle = '#49c468'; g.lineWidth = 5 * sc; g.stroke(); g.fillStyle = 'rgba(200,235,255,.9)'; for (let i = 0; i < 5; i++) circ(g, x + s.dir * (len + (i * 7 - 6) * sc), y + (Math.sin(i * 2.4) * 16 - 4) * sc * (1 - a), 3 * sc); g.globalAlpha = 1; }
      // nagynyomású sugár
      if (S.beams.length) { g.lineCap = 'round'; for (const b of S.beams) { const x2 = X(b.x2), y2 = Y(b.y2), x1 = W / 2 + 10 * sc, y1 = H / 2 - 2 * sc;
        g.strokeStyle = b.w ? 'rgba(80,170,255,.45)' : 'rgba(80,170,255,.35)'; g.lineWidth = (b.w ? 14 : 8) * sc; ln(g, x1, y1, x2, y2); g.strokeStyle = 'rgba(220,245,255,.9)'; g.lineWidth = (b.w ? 5 : 3) * sc; ln(g, x1, y1, x2, y2);
        g.fillStyle = 'rgba(200,235,255,.8)'; for (let i = 0; i < 3; i++) circ(g, x2 + Math.sin(t * 40 + i * 2) * 6 * sc, y2 + Math.cos(t * 33 + i) * 6 * sc, 2.2 * sc); } }
      // rain bird / öntözőhíd
      if (lv('rainbird')) { const a = S.rbJet, R = (150 + Math.min(5, lv('rainbird')) * 16) * ar * sc, cx = W / 2, cy = H / 2;
        g.strokeStyle = 'rgba(150,215,255,.55)'; g.lineWidth = 3 * sc; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a) * R * .5, cy + Math.sin(a) * R * .5 - 18 * sc, cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
        g.fillStyle = 'rgba(200,235,255,.85)'; for (let i = 0; i < 6; i++) { const k = .45 + i * .1; circ(g, cx + Math.cos(a + Math.sin(i * 7) * .06) * R * k, cy + Math.sin(a + Math.sin(i * 7) * .06) * R * k - Math.sin(k * Math.PI) * 18 * sc * .5, 2.2 * sc); } }
      if (lv('ontozohid')) { const a = S.rbJet, R = 280 * ar * sc, cx = W / 2, cy = H / 2, ca = Math.cos(a), sa = Math.sin(a);
        g.strokeStyle = '#8c98a6'; g.lineWidth = 4 * sc; g.lineCap = 'butt'; ln(g, cx - ca * R, cy - sa * R, cx + ca * R, cy + sa * R); g.strokeStyle = '#5a6672'; g.lineWidth = 1.5 * sc;
        for (let i = -6; i <= 6; i++) { const px = cx + ca * R * i / 6, py = cy + sa * R * i / 6; ln(g, px, py, px - sa * 7 * sc, py + ca * 7 * sc); g.fillStyle = 'rgba(150,215,255,.55)'; circ(g, px - sa * 12 * sc + Math.sin(t * 30 + i) * 3 * sc, py + ca * 12 * sc, 6 * sc); } }
      drawPlayer(g, G, t);
      // élet a játékos alatt
      { const w = 36 * sc, x = W / 2 - w / 2, y = H / 2 + 23 * sc; g.fillStyle = 'rgba(0,0,0,.55)'; rrp(g, x - 1, y - 1, w + 2, 5 * sc + 2, 2 * sc); g.fillStyle = P.hp / P.mhp > .35 ? '#5ee08a' : '#ff5a4d'; rrp(g, x, y, w * Math.max(0, P.hp / P.mhp), 5 * sc, 2 * sc);
        if (P.msh > 0) { g.fillStyle = 'rgba(0,0,0,.55)'; rrp(g, x - 1, y + 6 * sc, w + 2, 3.5 * sc + 2, 2 * sc); if (P.sh > 0) { g.fillStyle = '#6cc6ff'; rrp(g, x, y + 6 * sc + 1, w * P.sh / P.msh, 3.5 * sc, 1.5 * sc); }
          if (P.sh > 1) { g.strokeStyle = `rgba(140,210,255,${.25 + .35 * P.sh / P.msh})`; g.lineWidth = 2 * d; g.beginPath(); g.arc(W / 2, H / 2 - 2 * sc, 24 * sc, 0, TAU); g.stroke(); } } }
      // szórófej cseppjei / körforgó
      let L;
      if ((L = lv('szoro'))) { const n = L + 1, R = (56 + L * 4) * ar * sc; for (let i = 0; i < n; i++) { const a = S.orb + i / n * TAU, x = W / 2 + Math.cos(a) * R, y = H / 2 + Math.sin(a) * R;
        g.strokeStyle = 'rgba(108,198,255,.35)'; g.lineWidth = 6 * sc; g.lineCap = 'round'; g.beginPath(); g.arc(W / 2, H / 2, R, a - .45, a); g.stroke(); g.fillStyle = '#8fd4ff'; circ(g, x, y, 7 * sc); g.fillStyle = '#fff'; circ(g, x - 2 * sc, y - 2 * sc, 2.2 * sc); } }
      if (lv('korforgo')) for (const [R0, s] of [[70, 1], [124, -1]]) { const R = R0 * ar * sc; for (let i = 0; i < 6; i++) { const a = s * S.orb * (s > 0 ? 1 : .8) + i / 6 * TAU, x = W / 2 + Math.cos(a) * R, y = H / 2 + Math.sin(a) * R;
        g.strokeStyle = s > 0 ? 'rgba(108,198,255,.4)' : 'rgba(255,210,63,.35)'; g.lineWidth = 7 * sc; g.lineCap = 'round'; g.beginPath(); s > 0 ? g.arc(W / 2, H / 2, R, a - .4, a) : g.arc(W / 2, H / 2, R, a, a + .4); g.stroke(); g.fillStyle = s > 0 ? '#8fd4ff' : '#bfe6ff'; circ(g, x, y, 8.5 * sc); g.fillStyle = '#fff'; circ(g, x - 2 * sc, y - 2 * sc, 2.6 * sc); } }
      // lövedékek, kannák, bombák
      g.lineCap = 'round'; for (const p of S.pr) { const x = X(p.x), y = Y(p.y);
        if (p.ice) { g.save(); g.translate(x, y); g.rotate(t * 9 + p.x); g.fillStyle = '#d6f3ff'; rrp(g, -4.5 * sc, -4.5 * sc, 9 * sc, 9 * sc, 2 * sc); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(-2.5 * sc, -2.5 * sc, 2.5 * sc, 2.5 * sc); g.restore(); continue; }
        if (p.kind === 'crescent') { const a = Math.atan2(p.vy, p.vx), k = Math.min(1, p.life / .3); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgba(150,220,255,${.8 * k})`; g.beginPath(); g.arc(0, 0, 18 * sc, -1.2, 1.2); g.arc(-6 * sc, 0, 15 * sc, 1.1, -1.1, true); g.closePath(); g.fill(); g.strokeStyle = `rgba(255,255,255,${k})`; g.lineWidth = 2 * sc; g.beginPath(); g.arc(0, 0, 18 * sc, -1.1, 1.1); g.stroke(); g.restore(); continue; }
        if (p.kind === 'lance') { const a = Math.atan2(p.vy, p.vx), ca = Math.cos(a), sa = Math.sin(a); g.lineCap = 'round'; g.strokeStyle = 'rgba(140,220,255,.45)'; g.lineWidth = 6 * sc; ln(g, x, y, x - ca * 16 * sc, y - sa * 16 * sc); g.strokeStyle = '#eafcff'; g.lineWidth = 2.4 * sc; ln(g, x + ca * 4 * sc, y + sa * 4 * sc, x - ca * 12 * sc, y - sa * 12 * sc); continue; }
        if (p.kind === 'spike') { const a = Math.atan2(p.vy, p.vx); g.strokeStyle = '#9ed66a'; g.lineWidth = 2.4 * sc; ln(g, x, y, x - Math.cos(a) * 10 * sc, y - Math.sin(a) * 10 * sc); g.fillStyle = '#e8ffd0'; circ(g, x, y, 1.8 * sc); continue; }
        if (p.kind === 'bullet') { g.strokeStyle = 'rgba(255,220,120,.85)'; g.lineWidth = 2.6 * sc; ln(g, x, y, x - p.vx * .025 * sc, y - p.vy * .025 * sc); g.fillStyle = '#fff3c4'; circ(g, x, y, 2.2 * sc); continue; }
        if (p.kind === 'cube') { g.save(); g.translate(x, y); g.rotate(t * 8); g.fillStyle = '#3a7ae0'; rrp(g, -4 * sc, -4 * sc, 8 * sc, 8 * sc, 1.5 * sc); g.strokeStyle = '#bfe8ff'; g.lineWidth = 1 * sc; g.strokeRect(-2 * sc, -2 * sc, 4 * sc, 4 * sc); g.restore(); continue; }
        if (p.kind === 'gold') { g.strokeStyle = 'rgba(255,210,63,.5)'; g.lineWidth = 5 * sc; ln(g, x, y, x - p.vx * .035 * sc, y - p.vy * .035 * sc); g.fillStyle = '#ffe27a'; circ(g, x, y, 4.5 * sc); g.fillStyle = '#fff'; circ(g, x - 1.2 * sc, y - 1.2 * sc, 1.6 * sc); continue; }
        const c = p.sand ? 'rgba(216,185,138,.6)' : 'rgba(108,198,255,.55)', r = (p.big ? 11 : 4.5) * sc; g.strokeStyle = c; g.lineWidth = (p.big ? 14 : 5) * sc; ln(g, x, y, x - p.vx * .035 * sc, y - p.vy * .035 * sc); g.fillStyle = p.sand ? '#e8d2a6' : '#bfe6ff'; circ(g, x, y, r); if (p.big) { g.fillStyle = '#fff'; circ(g, x - 3 * sc, y - 3 * sc, 3.5 * sc); } }
      for (const c of S.cans) { const x = X(c.x), y = Y(c.y); g.save(); g.translate(x, y); g.rotate(c.rot); g.scale(sc * (c.big ? 1.4 : 1.05), sc * (c.big ? 1.4 : 1.05)); canShape(g, c.big ? '#e8b656' : '#2f9e4f', c.big ? '#b8860b' : '#1d6b33'); g.restore(); }
      for (const b of S.bombs) { if (b.t < 0) continue; const k = b.t / .55, wx = b.x0 + (b.tx - b.x0) * k, wy = b.y0 + (b.ty - b.y0) * k, x = X(wx), y = Y(wy), h = Math.sin(k * Math.PI) * 70 * sc;
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y, 8 * sc, 3 * sc, 0, 0, TAU); g.fill(); g.fillStyle = '#3aa6f5'; circ(g, x, y - h, 9 * sc); g.fillStyle = 'rgba(255,255,255,.7)'; circ(g, x - 3 * sc, y - h - 3 * sc, 2.5 * sc); }
      for (const r of S.rings) { const k = 1 - r.l, x = X(r.x), y = Y(r.y), R = r.w ? r.R * sc * (.3 + k * .7) : r.R * sc * (.5 + k * .5); g.fillStyle = `rgba(${r.c || '120,200,255'},${r.l * (r.w ? .18 : .35)})`; circ(g, x, y, R); g.strokeStyle = r.c ? `rgba(${r.c},${r.l})` : `rgba(220,245,255,${r.l})`; g.lineWidth = (r.w ? 8 : 4) * sc * r.l + 1; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); }
      // gejzír-oszlopok
      for (const q of S.geys) { if (q.t < 0) continue; const x = X(q.x), y = Y(q.y), R = q.R * sc, k = q.t / q.life, h = (q.E ? 90 : 70) * sc * Math.sin(Math.min(1, k * 3) * Math.PI / 2) * (1 - k * .6), a = 1 - k * .7;
        g.fillStyle = `rgba(120,200,255,${.28 * a})`; g.beginPath(); g.ellipse(x, y, R, R * .55, 0, 0, TAU); g.fill();
        const gr = g.createLinearGradient(0, y - h, 0, y); gr.addColorStop(0, `rgba(230,248,255,${.9 * a})`); gr.addColorStop(1, `rgba(80,170,255,${.75 * a})`); g.fillStyle = gr;
        g.beginPath(); g.moveTo(x - R * .35, y); g.quadraticCurveTo(x - R * .25, y - h * .6, x - R * .12, y - h); g.quadraticCurveTo(x, y - h * 1.12, x + R * .12, y - h); g.quadraticCurveTo(x + R * .25, y - h * .6, x + R * .35, y); g.fill(); }
      // jégeső
      for (const h of S.hail) { const x = X(h.x), y = Y(h.y), k = h.t / .35; g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y, 5 * sc, 2 * sc, 0, 0, TAU); g.fill(); g.fillStyle = '#e6f7ff'; rrp(g, x - 4 * sc, y - k * 120 * sc - 4 * sc, 8 * sc, 8 * sc, 2 * sc); }
      // ellenséges homokhullám
      for (const w of S.waves) { const k = 1 - w.r / w.max, x = X(w.x), y = Y(w.y); g.strokeStyle = `rgba(${w.c},${.25 * k})`; g.lineWidth = w.w * 2.6 * sc; g.beginPath(); g.arc(x, y, w.r * sc, 0, TAU); g.stroke(); g.strokeStyle = `rgba(255,250,230,${.85 * k})`; g.lineWidth = w.w * .5 * sc; g.stroke(); }
      for (const p of S.ep) { const x = X(p.x), y = Y(p.y); if (!vis(x, y, 20)) continue; if (p.big) { g.fillStyle = `rgba(${p.c},${.22 + .12 * Math.sin(t * 12 + p.x)})`; circ(g, x, y, 15 * sc); g.fillStyle = '#fff'; circ(g, x, y, 3 * sc); } g.fillStyle = p.c ? `rgba(${p.c},.4)` : 'rgba(160,120,60,.45)'; circ(g, x, y, 8 * sc); g.fillStyle = p.c ? `rgb(${p.c})` : '#e0c38f'; circ(g, x, y, 4.5 * sc); }
      // esőfelhők, villámok
      if (S.clouds.length) { const L2 = layer(W, H, 1), q = L2.getContext('2d'); q.clearRect(0, 0, W, H);
        for (const c of S.clouds) { const pd = Math.hypot(S.P.x - c.x, S.P.y - (c.y - c.R * 1.05)), near2 = clamp((pd - c.R * .6) / (c.R * 1.2), 0, 1), a = Math.min(1, c.l0 * 4, c.life * 3) * (.25 + .75 * near2), x = X(c.x), y = Y(c.y), R = c.R * sc; q.globalAlpha = a;
          q.strokeStyle = 'rgba(160,215,255,1)'; q.lineWidth = 1.6 * sc; q.lineCap = 'round'; for (let i = 0; i < 12; i++) { const px = x + Math.sin(i * 5.3) * R * .85, k = (t * 2.2 + i * .37) % 1, py = y - R * .9 + k * R * 1.5; q.beginPath(); q.moveTo(px, py); q.lineTo(px - 3 * sc, py + 9 * sc); q.stroke(); }
          q.fillStyle = c.storm ? '#606880' : '#d6dee8'; const cy = y - R * 1.05; for (const [ox, oy, rr] of [[-.42, .06, .3], [0, -.08, .4], [.45, .08, .28]]) { q.beginPath(); q.arc(x + R * ox, cy + R * oy, R * rr, 0, TAU); q.fill(); } q.beginPath(); q.roundRect(x - R * .62, cy, R * 1.24, R * .32, R * .16); q.fill(); }
        q.globalAlpha = 1; g.globalAlpha = .38; g.drawImage(L2, 0, 0, W, H); g.globalAlpha = 1; }
      for (const b of S.bolts) { const x1 = X(b.x1), y1 = Y(b.y1), x2 = X(b.x2), y2 = Y(b.y2); g.globalAlpha = b.l / .2; g.strokeStyle = '#fff6b0'; g.lineWidth = 3 * sc; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x1, y1);
        for (let i = 1; i < 6; i++) { const k = i / 6; g.lineTo(x1 + (x2 - x1) * k + Math.sin(b.s + i * 3.7) * 12 * sc, y1 + (y2 - y1) * k); } g.lineTo(x2, y2); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.2 * sc; g.stroke(); g.globalAlpha = 1; }
      // helikopterek
      for (const h of S.heli) { const x = X(h.x), y = Y(h.y), E = lv('legiflotta'), R = (E ? 70 : 30 + Math.min(5, lv('heli')) * 7) * ar * sc;
        g.fillStyle = 'rgba(80,170,255,.16)'; g.beginPath(); g.ellipse(x, y + 8 * sc + 34 * sc, R, R * .55, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(160,215,255,.5)'; g.lineWidth = 1.3 * sc;
        for (let i = 0; i < 7; i++) { const k = (t * 3 + i * .17) % 1, px = x + Math.sin(i * 4.1) * R * .7; ln(g, px, y + 4 * sc + k * 38 * sc, px, y + 9 * sc + k * 38 * sc); }
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + 42 * sc, 12 * sc, 4 * sc, 0, 0, TAU); g.fill();
        g.save(); g.translate(x, y); g.scale(sc * 1.3, sc * 1.3); g.fillStyle = '#e8833a'; rrp(g, -8, -4, 14, 9, 4); g.fillStyle = '#fff'; g.fillRect(-8, 0, 14, 1.8); g.fillStyle = '#9fdcff'; rrp(g, 2, -3, 4.5, 4.5, 1.6);
        g.fillStyle = '#46525f'; g.fillRect(-7, 5, 1.4, 3); g.fillRect(2, 5, 1.4, 3); g.fillRect(-9, 7.6, 13, 1.3); g.fillRect(-1.5, -9, 1.6, 5);
        g.strokeStyle = 'rgba(40,46,58,.75)'; g.lineWidth = 1.4; for (const [o, s] of [[-9, 1], [-7, -1]]) { const a = t * 40 * s; ln(g, -.7 - Math.cos(a) * 14, o - Math.sin(a) * 2, -.7 + Math.cos(a) * 14, o + Math.sin(a) * 2); } g.restore(); }
      for (const p of S.pt) { g.fillStyle = `rgba(${p.c},${Math.min(1, p.l * 2.5)})`; circ(g, X(p.x), Y(p.y), 2.6 * sc); }
      g.font = `700 ${11 * sc}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const n of S.nums) { g.fillStyle = `rgba(255,255,255,${Math.min(1, n.l * 2.5)})`; g.fillText(n.v, X(n.x), Y(n.y)); }
      // eső (zápor, Szilárd legyőzése)
      if (S.rainT > 0) { g.strokeStyle = `rgba(170,215,255,${.5 * Math.min(1, S.rainT)})`; g.lineWidth = 1.4 * d; for (let i = 0; i < 70; i++) { const px = ((i * 137.5 + t * 90) % (W + 40)) - 20, py = ((i * 71.3 + t * 900) % (H + 60)) - 30; ln(g, px, py, px - 4 * d, py + 14 * d); } }
      if (DLC) dlcWorld(g, G, t, X, Y);
      // sötétítés a szélek felé
      g.drawImage(VIG, 0, 0, W, H); if (DLC) dlcFog(g, G);
      if (S.heat > 0 || S.szRage) { g.fillStyle = `rgba(255,110,30,${.08 + .04 * Math.sin(t * 4)})`; g.fillRect(0, 0, W, H); }
      if ((TOUCH || S.touchUI || (joy && joy.touch)) && !S.choose && !S.sel && !S.drop && !S.fuse && !S.paused && G.running) { const c = joyC(G), mr = 46 * d; g.fillStyle = 'rgba(255,255,255,.1)'; circ(g, c.x, c.y, mr); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2 * d; g.beginPath(); g.arc(c.x, c.y, mr, 0, TAU); g.stroke();
        let kx = c.x, ky = c.y; if (joy && joy.touch) { const dx = joy.x - c.x, dy = joy.y - c.y, m = Math.hypot(dx, dy) || 1, k = Math.min(1, mr / m); kx = c.x + dx * k; ky = c.y + dy * k; } g.fillStyle = joy && joy.touch ? 'rgba(255,226,154,.6)' : 'rgba(255,226,154,.3)'; circ(g, kx, ky, 20 * d); }
      // Szilárd szövegbuboréka
      const bubble = (x, y, txt) => { g.font = `800 ${13 * d}px Inter, sans-serif`; const w = Math.min(W - 20 * d, g.measureText(txt).width + 22 * d), bx = clamp(x - w / 2, 10 * d, W - w - 10 * d), by = y - 34 * d;
        g.fillStyle = 'rgba(255,244,214,.96)'; rrp(g, bx, by, w, 28 * d, 12 * d); g.beginPath(); g.moveTo(clamp(x, bx + 14 * d, bx + w - 14 * d) - 6 * d, by + 27 * d); g.lineTo(clamp(x, bx + 14 * d, bx + w - 14 * d), by + 37 * d); g.lineTo(clamp(x, bx + 14 * d, bx + w - 14 * d) + 6 * d, by + 27 * d); g.fill();
        g.fillStyle = '#5a2c0e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, bx + w / 2, by + 14 * d, w - 12 * d); };
      if (S.taunt) { const k = S.taunt.l; g.globalAlpha = Math.min(1, (3.2 - k) * 3, k * 3); bubble(W - 46 * sc, H / 2 - 64 * sc, S.taunt.txt); g.globalAlpha = 1; }
      { const se = S.szE || (S.bossE && S.bossE.T.god && !(S.bossE.dsc > 0) ? S.bossE : null), sp = se && SPR[se.type]; if (S.say && se && !se.under) bubble(X(se.x), Y(se.y) + (sp ? sp.oy - sp.sh / 2 : -44 * sc), S.say.t); }
      // felső sáv: XP, szint, idő, fejlesztések
      const bx = 12 * d, by = 60 * d, bw = W - 24 * d, bh = 9 * d; g.fillStyle = 'rgba(4,7,14,.7)'; rrp(g, bx, by, bw, bh, bh / 2); g.fillStyle = '#3aa6f5'; if (P.xp > 0) rrp(g, bx, by, Math.max(bh, bw * Math.min(1, P.xp / P.need)), bh, bh / 2);
      g.font = `800 ${13 * d}px Inter, sans-serif`; g.textBaseline = 'middle'; g.lineWidth = 3.5 * d; g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineJoin = 'round';
      const ty = by + bh + 15 * d; g.textAlign = 'right'; const info = P.lvl + '. SZINT · ' + fmtT(S.t) + (S.ph === 'bloom' ? ' · VIRÁGZÁS' : '') + ' · DPS ' + Math.round(S.dps); g.strokeText(info, W - 12 * d, ty); g.fillStyle = '#ffe29a'; g.fillText(info, W - 12 * d, ty); if (DLC) dlcHud(g, G, ty);
      g.font = `800 ${9 * d}px Inter, sans-serif`; g.textAlign = 'center';
      const row = (keys, yy) => { let ix = 12 * d + 11 * d; for (const k of keys) { g.fillStyle = UP[k].evo ? 'rgba(80,60,4,.75)' : 'rgba(4,7,14,.6)'; circ(g, ix, yy, 12 * d); ico(g, k, ix, yy, 17 * d); const s = UP[k].evo ? '★' : S.up[k];
        g.fillStyle = S.up[k] >= mxl(k) ? '#ffd23f' : '#fff'; g.strokeText(s, ix + 9 * d, yy + 8 * d); g.fillText(s, ix + 9 * d, yy + 8 * d); ix += 27 * d; } };
      const ks = Object.keys(S.up); row(ks.filter(isW), ty); row(ks.filter(k => !isW(k)), ty + 27 * d);
      if (S.gold || S.st.armor) { g.font = `800 ${12 * d}px Inter, sans-serif`; g.textAlign = 'right'; const gt = (S.st.armor ? '🛡 ' + (Math.round(S.st.armor * 10) / 10) + '  ' : '') + (S.gold ? S.gold + ' ARANY' : ''); g.strokeText(gt, W - 12 * d, ty + 18 * d); g.fillStyle = '#ffd23f'; g.fillText(gt, W - 12 * d, ty + 18 * d); }
      // szünet gomb
      if (G.running && !S.sel) { const pb = pauseBtn(G); g.fillStyle = 'rgba(4,7,14,.6)'; circ(g, pb.x, pb.y, pb.r); g.fillStyle = '#e6edf5'; g.fillRect(pb.x - 5 * d, pb.y - 6 * d, 3.5 * d, 12 * d); g.fillRect(pb.x + 1.5 * d, pb.y - 6 * d, 3.5 * d, 12 * d); }
      // főellenség HP-sávja
      if (S.bossE && !S.bossE.dead && !(S.bossE.dsc > 0)) { const e = S.bossE, nm = e.T.n.toUpperCase() + (e.shield ? ' · PAJZS' : ''), w = Math.min(W - 40 * d, 460 * d), x = (W - w) / 2, y = ty + 60 * d; g.fillStyle = 'rgba(4,7,14,.75)'; rrp(g, x - 3 * d, y - 3 * d, w + 6 * d, 16 * d, 8 * d);
        g.fillStyle = e.shield ? '#6cc6ff' : e.hp / e.mhp > .6 ? '#d9a441' : e.hp / e.mhp > .25 ? '#e5772a' : '#e5432a'; rrp(g, x, y, Math.max(0, w * e.hp / e.mhp), 10 * d, 5 * d); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + w * .6, y, 1.5 * d, 10 * d); g.fillRect(x + w * .25, y, 1.5 * d, 10 * d);
        g.font = `900 ${12 * d}px Cinzel, serif`; g.textAlign = 'center'; g.strokeText(nm, W / 2, y + 24 * d, W - 20 * d); g.fillStyle = e.shield ? '#9fdcff' : '#ffd23f'; g.fillText(nm, W / 2, y + 24 * d, W - 20 * d); }
      if (S.sandT > 0) { S.sandT -= 1 / 60; const a = Math.min(.5, S.sandT * .3); const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .18, W / 2, H / 2, Math.max(W, H) * .6); gr.addColorStop(0, 'rgba(176,138,82,0)'); gr.addColorStop(1, `rgba(150,110,60,${a * 1.6})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        g.strokeStyle = `rgba(232,207,154,${a})`; g.lineWidth = 1.4 * d; for (let i = 0; i < 40; i++) { const yy = (i * 53 + t * 260) % H, xx = (i * 97 + t * 520) % W; ln(g, xx, yy, xx + 26 * d, yy + 4 * d); } }
      if (S.dark > 0) { S.dark -= 1 / 60; g.fillStyle = `rgba(0,0,0,${Math.min(.55, S.dark * .4)})`; g.fillRect(0, 0, W, H); }
      // kiszáradás: Szilárd haragja alatt töltődik, ha megtelik, jön az Aszály Istene
      if (S.ph === 'wrath' || S.ph === 'descent') { const k = S.ph === 'descent' ? 1 : S.wk, w = Math.min(W - 40 * d, 460 * d), x = (W - w) / 2, y = ty + 60 * d, hot = .5 + .5 * Math.sin(t * (4 + k * 8));
        g.fillStyle = 'rgba(4,7,14,.78)'; rrp(g, x - 3 * d, y - 3 * d, w + 6 * d, 16 * d, 8 * d);
        const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#c9a24f'); gr.addColorStop(.6, '#e5772a'); gr.addColorStop(1, '#e5432a'); g.fillStyle = gr; if (k > 0) rrp(g, x, y, Math.max(10 * d, w * k), 10 * d, 5 * d);
        if (k > .85) { g.fillStyle = `rgba(255,220,150,${.35 * hot})`; rrp(g, x, y, w * k, 10 * d, 5 * d); }
        g.strokeStyle = 'rgba(40,20,6,.55)'; g.lineWidth = 1.2 * d; for (let i = 1; i < 8; i++) { const cx = x + w * i / 8; ln(g, cx - 3 * d, y, cx + 2 * d, y + 10 * d); }
        g.font = `900 ${12 * d}px Cinzel, serif`; g.textAlign = 'center'; g.lineWidth = 3.5 * d; g.strokeStyle = 'rgba(0,0,0,.65)'; const lb = 'KISZÁRADÁS · ' + Math.floor(k * 100) + '%'; g.strokeText(lb, W / 2, y + 24 * d); g.fillStyle = k > .85 ? `rgb(255,${Math.round(140 + 80 * hot)},90)` : '#e8b656'; g.fillText(lb, W / 2, y + 24 * d); }
      if (S.banner && !S.choose && !S.paused && !S.sel) { g.globalAlpha = Math.min(1, S.banner.l * 2); const fs = Math.min(34 * d, W / (S.banner.t.length > 22 ? 22 : 13)); g.font = `900 ${fs}px Cinzel, serif`; g.textAlign = 'center'; g.lineWidth = 6 * d; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(S.banner.t, W / 2, H * .3, W - 20 * d); g.fillStyle = S.banner.c || '#ff5a4d'; g.fillText(S.banner.t, W / 2, H * .3, W - 20 * d); g.globalAlpha = 1; }
      if (S.note) { g.globalAlpha = Math.min(1, S.note.l * 2); g.font = `800 ${14 * d}px Inter, sans-serif`; g.textAlign = 'center'; const w = g.measureText(S.note.t).width + 28 * d; g.fillStyle = 'rgba(60,44,4,.92)'; rrp(g, (W - w) / 2, H * .38, w, 30 * d, 15 * d); g.fillStyle = '#ffd23f'; g.fillText(S.note.t, W / 2, H * .38 + 15 * d); g.globalAlpha = 1; }
      if (S.flash > 0) { g.fillStyle = `rgba(255,236,170,${Math.min(.85, S.flash * 1.4)})`; g.fillRect(0, 0, W, H); }
      // szintlépés / evolúció: választás
      if (S.choose && G.running) { const a = Math.min(1, S.choose.t * 5), ev = S.choose.evo; g.fillStyle = `rgba(2,4,9,${.72 * a})`; g.fillRect(0, 0, W, H); const cs = cards(G); g.globalAlpha = a;
        g.font = `900 ${Math.min(30 * d, W / 13)}px Cinzel, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ev ? '#ffd23f' : '#ffe29a'; g.fillText(ev ? 'FEJLŐDÉS!' : 'SZINTLÉPÉS!', W / 2, cs[0].y - 30 * d);
        for (const c of cs) { const u = UP[c.k], cur = lv(c.k), nw = !u.sp && !cur && !ev;
          if (ev || u.fz) { g.save(); g.shadowColor = u.fz ? '#ff8a2a' : '#ffd23f'; g.shadowBlur = (14 + 8 * Math.sin(t * 6)) * d; g.fillStyle = 'rgba(40,30,6,.97)'; rrp(g, c.x, c.y, c.w, c.h, 14 * d); g.restore(); g.strokeStyle = '#ffd23f'; g.lineWidth = 3 * d; g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 14 * d); g.stroke(); g.strokeStyle = '#b8860b'; g.lineWidth = 1 * d; g.beginPath(); g.roundRect(c.x + 5 * d, c.y + 5 * d, c.w - 10 * d, c.h - 10 * d, 10 * d); g.stroke(); }
          else { g.fillStyle = 'rgba(14,24,44,.96)'; rrp(g, c.x, c.y, c.w, c.h, 14 * d); g.strokeStyle = nw ? '#e8b656' : 'rgba(120,190,255,.4)'; g.lineWidth = (nw ? 2 : 1.5) * d; g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 14 * d); g.stroke(); }
          g.fillStyle = ev ? 'rgba(255,210,63,.16)' : 'rgba(108,198,255,.12)'; circ(g, c.x + 41 * d, c.y + c.h / 2, 27 * d); ico(g, c.k, c.x + 41 * d, c.y + c.h / 2, 40 * d);
          g.textAlign = 'left'; g.font = `800 ${16 * d}px Inter, sans-serif`; g.fillStyle = ev || u.fz ? '#ffd23f' : '#fff'; g.fillText(u.n, c.x + 80 * d, c.y + c.h / 2 - (ev ? 16 : 12) * d, c.w - (ev ? 92 : 150) * d);
          g.font = `500 ${12.5 * d}px Inter, sans-serif`; g.fillStyle = '#c9c3b5';
          if (ev) { g.fillText(u.d, c.x + 80 * d, c.y + c.h / 2 + 8 * d, c.w - 92 * d); g.font = `700 ${11 * d}px Inter, sans-serif`; g.fillStyle = '#e8b656'; g.fillText(UP[ev[0]].n + ' + ' + UP[ev[1]].n, c.x + 80 * d, c.y + c.h / 2 + 28 * d, c.w - 92 * d); }
          else { const tx = MS[c.k] && cur >= bmx(c.k) ? 'Mesterfok: ' + MSD[MS[c.k][cur - bmx(c.k)]] : u.w && !u.evo ? u.d[cur] : u.d, mw = c.w - 92 * d; let l1 = tx, l2 = ''; if (g.measureText(tx).width > mw) { const ws = tx.split(' '); l1 = ''; let i = 0; for (; i < ws.length; i++) { const n = l1 ? l1 + ' ' + ws[i] : ws[i]; if (l1 && g.measureText(n).width > mw) break; l1 = n; } l2 = ws.slice(i).join(' '); } if (l2) { g.fillText(l1, c.x + 80 * d, c.y + c.h / 2 + 6 * d, mw); g.fillText(l2, c.x + 80 * d, c.y + c.h / 2 + 22 * d, mw); } else g.fillText(l1, c.x + 80 * d, c.y + c.h / 2 + 11 * d, mw); }
          if (!u.sp && !ev) { const tag = nw ? (isW(c.k) ? 'ÚJ FEGYVER' : 'ÚJ') : (cur + 1) + '. SZINT'; g.font = `800 ${10.5 * d}px Inter, sans-serif`; const tw = g.measureText(tag).width + 14 * d; g.fillStyle = nw ? '#e8b656' : 'rgba(120,190,255,.22)'; rrp(g, c.x + c.w - tw - 10 * d, c.y + 10 * d, tw, 18 * d, 9 * d); g.fillStyle = nw ? '#1a1004' : '#bfe6ff'; g.textAlign = 'center'; g.fillText(tag, c.x + c.w - tw / 2 - 10 * d, c.y + 19.5 * d); } }
        for (const b of cardBtns(G)) btn(g, G, b);
        g.globalAlpha = 1; }
      // fúzió
      if (S.fuse && G.running) { const a = Math.min(1, S.fuse.t * 5); g.fillStyle = `rgba(12,5,2,${.9 * a})`; g.fillRect(0, 0, W, H); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `900 ${Math.min(32 * d, W / 11)}px Cinzel, serif`; g.fillStyle = '#ff8a2a'; g.fillText('FÚZIÓ', W / 2, 80 * d);
        g.save(); g.translate(W / 2, 134 * d); g.rotate(t * .6); g.strokeStyle = 'rgba(255,138,42,.7)'; g.lineWidth = 2 * d; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, (20 + i * 9) * d, i * 2, i * 2 + 3.6); g.stroke(); } g.restore();
        g.save(); g.shadowColor = '#ff8a2a'; g.shadowBlur = (14 + 8 * Math.sin(t * 5)) * d; g.fillStyle = '#ffb060'; circ(g, W / 2, 134 * d, 8 * d); g.restore();
        fuseRows(G).forEach(r => { const q = r.q, f = fzInfo(q), col = q.t === 's' ? '#ff8a2a' : q.t === 'p' ? '#7ef0a4' : '#6cc6ff'; g.fillStyle = 'rgba(40,18,6,.96)'; rrp(g, r.x, r.y, r.w, r.h, 12 * d); g.strokeStyle = col; g.lineWidth = 1.6 * d; g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 12 * d); g.stroke();
          const cy = r.y + r.h / 2, ic = q.t === 's' ? [sigKeys()[lv(sigKeys()[1]) ? 1 : 0], q.a] : [q.a, q.b];
          g.fillStyle = 'rgba(255,255,255,.07)'; circ(g, r.x + 26 * d, cy, 19 * d); circ(g, r.x + 62 * d, cy, 19 * d); ico(g, ic[0], r.x + 26 * d, cy, 26 * d); ico(g, ic[1], r.x + 62 * d, cy, 26 * d);
          g.font = `900 ${12 * d}px Inter, sans-serif`; g.fillStyle = col; g.fillText('+', r.x + 44 * d, cy);
          g.textAlign = 'left'; g.font = `800 ${14 * d}px Inter, sans-serif`; g.fillStyle = '#ffd23f'; g.fillText(f.n, r.x + 92 * d, cy - 10 * d, r.w - 104 * d);
          g.font = `500 ${11 * d}px Inter, sans-serif`; g.fillStyle = '#e8d6c0'; g.fillText(f.d, r.x + 92 * d, cy + 10 * d, r.w - 104 * d);
          g.font = `800 ${9 * d}px Inter, sans-serif`; g.fillStyle = col; g.textAlign = 'right'; g.fillText(f.tag, r.x + r.w - 10 * d, r.y + 11 * d); g.textAlign = 'center'; });
        g.textAlign = 'center'; btn(g, G, fuseLater(G)); g.globalAlpha = 1; }
      if (S.drop && G.running) { const dr = S.drop, a = Math.min(1, dr.t * 5); g.fillStyle = `rgba(14,4,4,${.9 * a})`; g.fillRect(0, 0, W, H); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `900 ${Math.min(28 * d, W / 13)}px Cinzel, serif`; g.fillStyle = '#ff7a6a'; g.fillText('KÁRTYA ELDOBÁSA', W / 2, 84 * d);
        g.save(); g.translate(W / 2, 118 * d); g.strokeStyle = 'rgba(255,122,106,.8)'; g.lineWidth = 2.4 * d; g.lineCap = 'round'; ln(g, -9 * d, -9 * d, 9 * d, 9 * d); ln(g, 9 * d, -9 * d, -9 * d, 9 * d); g.restore();
        for (const r of dropRows(G)) { const u = UP[r.k], sel = dr.sel === r.k, ev = u.evo, x = r.x + (sel && dr.shake > 0 ? Math.sin(dr.shake * 60) * 4 * d : 0);
          g.fillStyle = sel ? 'rgba(90,20,16,.96)' : 'rgba(14,24,44,.95)'; rrp(g, x, r.y, r.w, r.h, 10 * d); g.strokeStyle = sel ? '#ff5a4d' : ev ? '#e8b656' : 'rgba(120,190,255,.35)'; g.lineWidth = (sel ? 2.4 : 1.2) * d; g.beginPath(); g.roundRect(x, r.y, r.w, r.h, 10 * d); g.stroke();
          const cy = r.y + r.h / 2, ir = Math.min(18 * d, r.h * .4); g.fillStyle = 'rgba(108,198,255,.12)'; circ(g, x + 24 * d, cy, ir); ico(g, r.k, x + 24 * d, cy, ir * 1.5);
          g.textAlign = 'left'; g.font = `800 ${Math.min(13 * d, r.h * .3)}px Inter, sans-serif`; g.fillStyle = sel ? '#ffb0a0' : ev ? '#ffd23f' : '#fff'; g.fillText(u.n, x + 48 * d, cy, r.w - 84 * d);
          g.textAlign = 'right'; g.font = `800 ${12 * d}px Inter, sans-serif`; g.fillStyle = '#bfe6ff'; g.fillText(ev ? '★' : lv(r.k), x + r.w - 10 * d, cy); g.textAlign = 'center';
          if (sel) { g.strokeStyle = 'rgba(255,90,77,.85)'; g.lineWidth = 2 * d; ln(g, x + 8 * d, r.y + 6 * d, x + r.w - 8 * d, r.y + r.h - 6 * d); } }
        const [b1, b2] = dropBtns(G); g.globalAlpha = a * (dr.sel ? 1 : .45); btn(g, G, b1, true); g.globalAlpha = a; btn(g, G, b2); g.globalAlpha = 1; }
      // szünet: build lista
      if (S.paused && G.running) { g.fillStyle = 'rgba(2,4,9,.86)'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.min(30 * d, W / 13)}px Cinzel, serif`; g.fillStyle = '#ffe29a'; g.fillText('SZÜNET', W / 2, 92 * d);
        const ks = Object.keys(S.up).sort((a, b) => isW(b) - isW(a)), cols = W / d > 700 ? 2 : 1, cw = Math.min((W - 30 * d) / cols, 420 * d), rh = Math.min(48 * d, (H - 230 * d) / Math.ceil(ks.length / cols)), x0 = (W - cols * cw) / 2;
        ks.forEach((k, i) => { const cx = x0 + (i % cols) * cw, cy = 125 * d + Math.floor(i / cols) * rh, u = UP[k], cur = S.up[k];
          g.fillStyle = u.evo ? 'rgba(60,44,4,.9)' : 'rgba(14,24,44,.9)'; rrp(g, cx + 4 * d, cy, cw - 8 * d, rh - 6 * d, 10 * d); ico(g, k, cx + 26 * d, cy + (rh - 6 * d) / 2, 26 * d);
          g.textAlign = 'left'; g.font = `800 ${13 * d}px Inter, sans-serif`; g.fillStyle = u.evo ? '#ffd23f' : '#fff'; g.fillText(u.n + (u.evo ? '' : ' · ' + cur + '. szint'), cx + 48 * d, cy + (rh - 6 * d) / 2 - 8 * d, cw - 60 * d);
          g.font = `500 ${11 * d}px Inter, sans-serif`; g.fillStyle = '#b9c4d2'; g.fillText(MS[k] && cur > bmx(k) ? msOf(k).map(c => MSD[c].split(':')[0]).join(' · ') : u.w && !u.evo ? u.d[cur - 1] : u.d, cx + 48 * d, cy + (rh - 6 * d) / 2 + 9 * d, cw - 60 * d); });
        for (const b of pauseBtns(G)) btn(g, G, b, b.id === 'go'); }
      if (DLC && S.pickA && !S.sel) drawAreaPick(g, G);
      // karakterválasztó
      if (S.sel && G.running) { const a = Math.min(1, S.sel.t * 5); g.fillStyle = `rgba(2,4,9,${.82 * a})`; g.fillRect(0, 0, W, H); g.globalAlpha = a; const cs = selCards(G);
        g.font = `900 ${Math.min(28 * d, W / 14)}px Cinzel, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe29a'; if (!partShown()) g.fillText('VÁLASSZ KERTÉSZT', W / 2, cs[0].y - 28 * d);
        for (const c of cs) { const open = chOpen(c.c), on = S.sel.i === c.i, secret = c.c.secret && !open, sh = on && S.sel.shake > 0 ? Math.sin(S.sel.shake * 60) * 4 * d : 0, x = c.x + sh;
          g.fillStyle = open ? 'rgba(14,24,44,.97)' : 'rgba(18,20,26,.97)'; rrp(g, x, c.y, c.w, c.h, 14 * d); g.strokeStyle = on ? '#ffd23f' : open ? 'rgba(120,190,255,.4)' : 'rgba(255,255,255,.12)'; g.lineWidth = (on ? 2.5 : 1.3) * d; g.beginPath(); g.roundRect(x, c.y, c.w, c.h, 14 * d); g.stroke();
          const pt = PORT[c.c.id], ps = Math.min(c.h * .5, 70 * d); g.globalAlpha = a * (open ? 1 : secret ? 1 : .45); g.drawImage(secret ? pt.s : pt.c, x + c.w / 2 - ps / 2, c.y + 6 * d, ps, ps); g.globalAlpha = a;
          g.font = `800 ${Math.min(13.5 * d, c.w / 13)}px Inter, sans-serif`; g.fillStyle = open ? '#fff' : '#8b95a3'; g.fillText(secret ? '???' : c.c.n, x + c.w / 2, c.y + ps + 16 * d, c.w - 12 * d);
          g.font = `500 ${Math.min(11 * d, c.w / 16)}px Inter, sans-serif`;
          if (open && c.h < ps + 44 * d) {} else if (open) { ico(g, c.c.w, x + 18 * d, c.y + ps + 36 * d, 18 * d); g.textAlign = 'left'; g.fillStyle = '#bfe6ff'; g.fillText(UP[c.c.w].n, x + 31 * d, c.y + ps + 36 * d, c.w - 40 * d); g.textAlign = 'center'; if (c.h >= ps + 60 * d) { g.fillStyle = '#c9c3b5'; g.fillText(c.c.b, x + c.w / 2, c.y + ps + 54 * d, c.w - 12 * d); } }
          else if (c.h >= ps + 48 * d) { g.fillStyle = '#8b95a3'; g.fillText('🔒 ' + (secret ? 'Titkos karakter' : c.c.req), x + c.w / 2, c.y + ps + 40 * d, c.w - 12 * d); }
          g.font = `800 ${10 * d}px Inter, sans-serif`; g.fillStyle = 'rgba(255,255,255,.3)'; g.fillText(c.i + 1, x + 12 * d, c.y + 13 * d); }
        const kb = kutBtn(G); btn(g, G, Object.assign({ t: 'TANÁCSI KÚT · ' + store.get('aszb_gold') + ' ARANY' }, kb), true);
        if (S.hasSave) { const sv = S.hasSave, cc = CH.find(c => c.id === sv.ch); btn(g, G, Object.assign({ t: 'FOLYTATÁS · ' + (cc ? cc.n : '') + ' · ' + fmtT(sv.t) }, contBtn(G))); }
        { const bb = bestBtn(G), b = best(), n = bestList().length; btn(g, G, Object.assign({ t: 'BESTIÁRIUM' + (n ? ' · ' + bestList().filter(x => b.s[x.id]).length + '/' + n : '') }, bb)); }
        g.globalAlpha = 1;
        if (S.shop) { const sh = S.shop, b = Math.min(1, sh.t * 6); g.fillStyle = `rgba(2,4,9,${.94 * b})`; g.fillRect(0, 0, W, H); g.globalAlpha = b; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = `900 ${Math.min(28 * d, W / 14)}px Cinzel, serif`; g.fillStyle = '#ffe29a'; g.fillText('TANÁCSI KÚT', W / 2, 70 * d);
          const gold = store.get('aszb_gold'); g.font = `800 ${14 * d}px Inter, sans-serif`; g.fillStyle = '#ffd23f'; g.fillText(gold + ' ARANY', W / 2, 98 * d);
          for (const r of shopRows(G)) { const l = (S.meta[r.u.id] || 0), mx = l >= r.u.mx, c = mCost(r.u, l), ok = !mx && gold >= c, x = r.x + (sh.i === r.i && sh.shake > 0 ? Math.sin(sh.shake * 60) * 4 * d : 0);
            g.fillStyle = mx ? 'rgba(60,44,4,.92)' : 'rgba(14,24,44,.95)'; rrp(g, x, r.y, r.w, r.h, 10 * d); g.strokeStyle = ok ? '#e8b656' : 'rgba(120,190,255,.3)'; g.lineWidth = (ok ? 1.8 : 1.2) * d; g.beginPath(); g.roundRect(x, r.y, r.w, r.h, 10 * d); g.stroke();
            const fz = Math.min(1, r.h / (46 * d)); g.textAlign = 'left'; g.font = `800 ${13 * d * fz}px Inter, sans-serif`; g.fillStyle = mx ? '#ffd23f' : '#fff'; g.fillText(r.u.n, x + 12 * d, r.y + r.h / 2 - 8 * d * fz, r.w * .5);
            g.font = `500 ${11 * d * Math.max(.85, fz)}px Inter, sans-serif`; g.fillStyle = '#b9c4d2'; g.fillText(r.u.d, x + 12 * d, r.y + r.h / 2 + 8 * d * fz, r.w * .58);
            for (let j = 0; j < r.u.mx; j++) { g.fillStyle = j < l ? '#ffd23f' : 'rgba(255,255,255,.15)'; circ(g, x + r.w * .64 + j * 9 * d, r.y + r.h / 2, 3 * d); }
            g.textAlign = 'right'; g.font = `800 ${12 * d}px Inter, sans-serif`; g.fillStyle = mx ? '#ffd23f' : ok ? '#ffe29a' : 'rgba(255,255,255,.4)'; g.fillText(mx ? 'MAX' : c + ' ARANY', x + r.w - 12 * d, r.y + r.h / 2); }
          g.textAlign = 'center'; btn(g, G, shopClose(G)); g.globalAlpha = 1; }
        if (DLC) dlcMenu(g, G); else if (partShown()) drawPart(g, G);
        if (S.besti) bestDraw(g, G); }
    },
    /* kártyakép az Arcade listájához */
    art(c, x, t) { const W = c.width, H = c.height, cx = W / 2, cy = H / 2 + 6; x.fillStyle = '#9c7a4c'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(64,42,20,.4)'; x.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const px = (i * 71) % W, py = (i * 47) % H; ln(x, px, py, px + 22, py + 9); ln(x, px + 22, py + 9, px + 30, py - 8); }
      for (let i = 0; i < 9; i++) { const a = i * .7 + 1, k = 1 - ((t * .12 + i * .37) % 1), ex = cx + Math.cos(a) * (40 + k * 150), ey = cy + Math.sin(a) * (30 + k * 70); x.save(); x.translate(ex, ey); x.scale(9, 9); cactus(x, 0); x.restore(); }
      x.fillStyle = 'rgba(25,135,255,.38)'; circ(x, cx, cy + 4, 30); for (let i = 0; i < 4; i++) { const a = t * 2.6 + i * 1.5708; x.fillStyle = '#8fd4ff'; circ(x, cx + Math.cos(a) * 34, cy + Math.sin(a) * 34, 4.5); }
      x.fillStyle = '#22324d'; x.fillRect(cx - 5, cy + 6, 4, 8); x.fillRect(cx + 1, cy + 6, 4, 8); x.fillStyle = '#2f8fe0'; rrp(x, cx - 8, cy - 6, 16, 14, 4); x.fillStyle = '#f1c9a0'; circ(x, cx, cy - 12, 7); x.fillStyle = '#d9ad4e'; x.beginPath(); x.ellipse(cx, cy - 15.5, 11.5, 3.3, 0, 0, TAU); x.fill(); x.fillStyle = '#edc970'; rrp(x, cx - 6, cy - 22.5, 12, 7.5, 3);
      x.strokeStyle = 'rgba(191,230,255,.9)'; x.lineWidth = 3; x.lineCap = 'round'; const k = (t * 2) % 1; ln(x, cx + 16 + k * 60, cy, cx + 26 + k * 60, cy - 2); }
  };
  if (DLC) Object.assign(me, { id: 'aszalydlc', name: 'ASZÁLYTÚLÉLŐ: A KISZÁRADT KORONA', tag: 'ZÁRT BÉTA', nolb: true, lock: 1,
    desc: 'DLC béta: minden boss után két terület közül választasz – saját ellenségek, veszélyek, bossok és ereklyék. Eskük pontszorzóért, letehető rúnakő-tornyok, három mód saját ranglistával.',
    how: 'WASD / NYILAK VAGY HÚZÁS = MOZGÁS · E / SZÓKÖZ = RÚNAKŐ · 1–2 = TERÜLET · P / ESC = SZÜNET' });
  return me;
};
const AszalyBeta = mkAszaly(0), AszalyDlc = mkAszaly(1);
