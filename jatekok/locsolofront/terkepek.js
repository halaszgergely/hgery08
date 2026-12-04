// HGWS Locsolófront – a térképek listája. A térképképek a terkepek/<id>.png fájlok (tools/locsolofront_terkep.py készíti).
// Új térkép: a generátor TERKEPEK listájába és ide is fel kell venni (cs: 'valos' | 'magyar' | 'fantazia').
// A magyar térképeknél a botnevek és a kezdőpontok a terkepek/nevek.json településeiből jönnek; a többinél a `varosok` listából.
export const TERKEPEK = [
  { id: 'vilag', n: 'Világ', cs: 'valos', meret: 'nagy', bot: 40, le: 'Az egész Föld – hosszú, nagy meccsekhez.',
    varosok: ['New York', 'London', 'Tokió', 'Párizs', 'Moszkva', 'Peking', 'Sydney', 'Kairó', 'Rio', 'Mumbai', 'Lagos', 'Mexikóváros', 'Toronto', 'Lima', 'Johannesburg', 'Isztambul', 'Jakarta', 'Szöul', 'Bangkok', 'Teherán', 'Buenos Aires', 'Nairobi', 'Kinshasa', 'Szingapúr', 'Madrid', 'Berlin', 'Róma', 'Chicago', 'Los Angeles', 'Bogotá', 'Santiago', 'Karacsi', 'Dakka', 'Manila', 'Sanghaj', 'Rijád', 'Anchorage', 'Perth', 'Reykjavík', 'Ulánbátor', 'Addisz-Abeba', 'Havanna', 'Vancouver', 'Lisszabon', 'Oslo', 'Novoszibirszk', 'Casablanca', 'Auckland', 'Budapest', 'Hanoi'] },
  { id: 'europa', n: 'Európa', cs: 'valos', meret: 'közepes', bot: 30, le: 'A kontinens a Kanári-szigetektől az Urálig.',
    varosok: ['Bécs', 'Párizs', 'London', 'Berlin', 'Róma', 'Madrid', 'Varsó', 'Prága', 'Pozsony', 'Zágráb', 'Belgrád', 'Bukarest', 'Szófia', 'Athén', 'Kijev', 'Minszk', 'Vilnius', 'Riga', 'Tallinn', 'Helsinki', 'Stockholm', 'Oslo', 'Koppenhága', 'Amszterdam', 'Brüsszel', 'Lisszabon', 'Dublin', 'Edinburgh', 'Bern', 'München', 'Milánó', 'Marseille', 'Barcelona', 'Isztambul', 'Moszkva', 'Krakkó', 'Kolozsvár', 'Ljubljana', 'Szarajevó', 'Tirana', 'Szkopje', 'Kisinyov', 'Hamburg', 'Lyon', 'Nápoly', 'Sevilla', 'Bergen', 'Göteborg', 'Gdańsk', 'Budapest'] },
  { id: 'eszakamerika', n: 'Észak-Amerika', cs: 'valos', meret: 'közepes', bot: 28, le: 'Alaszkától Panamáig, a Karib-szigetekkel.',
    varosok: ['New York', 'Chicago', 'Los Angeles', 'Houston', 'Dallas', 'Denver', 'Seattle', 'Miami', 'Atlanta', 'Boston', 'Detroit', 'Phoenix', 'Las Vegas', 'San Francisco', 'Toronto', 'Montréal', 'Vancouver', 'Calgary', 'Winnipeg', 'Anchorage', 'Mexikóváros', 'Monterrey', 'Guadalajara', 'Havanna', 'Panama', 'Guatemala', 'Kansas City', 'Minneapolis', 'New Orleans', 'Salt Lake City', 'Edmonton', 'Québec', 'Halifax', 'Nashville', 'Memphis', 'Portland', 'San Diego', 'Tijuana', 'Mérida', 'Kingston'] },
  { id: 'delamerika', n: 'Dél-Amerika', cs: 'valos', meret: 'közepes', bot: 22, le: 'Az Andok gerincével és az Amazonas-medencével.',
    varosok: ['São Paulo', 'Rio', 'Buenos Aires', 'Lima', 'Bogotá', 'Santiago', 'Caracas', 'Quito', 'La Paz', 'Asunción', 'Montevideo', 'Manaus', 'Recife', 'Salvador', 'Brasília', 'Medellín', 'Cali', 'Guayaquil', 'Córdoba', 'Rosario', 'Mendoza', 'Valparaíso', 'Cusco', 'Belém', 'Fortaleza', 'Porto Alegre', 'Curitiba', 'Paramaribo', 'Georgetown', 'Ushuaia'] },
  { id: 'afrika', n: 'Afrika', cs: 'valos', meret: 'közepes', bot: 28, le: 'A Szaharától a Jóreménység fokáig.',
    varosok: ['Kairó', 'Lagos', 'Kinshasa', 'Johannesburg', 'Nairobi', 'Addisz-Abeba', 'Casablanca', 'Algír', 'Tunisz', 'Dakar', 'Accra', 'Abidjan', 'Luanda', 'Dar es-Salaam', 'Kampala', 'Kartúm', 'Fokváros', 'Harare', 'Lusaka', 'Maputo', 'Antananarivo', 'Bamako', 'Niamey', 'Ndjamena', 'Mogadishu', 'Tripoli', 'Douala', 'Kigali', 'Windhoek', 'Gaborone', 'Asmara', 'Marrákes', 'Timbuktu', 'Durban', 'Mombasa'] },
  { id: 'azsia', n: 'Ázsia', cs: 'valos', meret: 'nagy', bot: 38, le: 'A legnagyobb kontinens a Himalájával és a szigetvilággal.',
    varosok: ['Peking', 'Sanghaj', 'Tokió', 'Szöul', 'Mumbai', 'Delhi', 'Karacsi', 'Dakka', 'Bangkok', 'Jakarta', 'Manila', 'Hanoi', 'Teherán', 'Bagdad', 'Rijád', 'Dubaj', 'Kabul', 'Taskent', 'Almati', 'Ulánbátor', 'Novoszibirszk', 'Irkutszk', 'Vlagyivosztok', 'Jakutszk', 'Kalkutta', 'Csennai', 'Lhásza', 'Kanton', 'Hongkong', 'Tajpej', 'Szingapúr', 'Kuala Lumpur', 'Rangun', 'Katmandu', 'Jeruzsálem', 'Ankara', 'Baku', 'Tbiliszi', 'Omszk', 'Harbin'] },
  { id: 'oceania', n: 'Ausztrália és Óceánia', cs: 'valos', meret: 'közepes', bot: 20, le: 'Sok sziget – kikötő és hajó nélkül nem megy.',
    varosok: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Darwin', 'Cairns', 'Hobart', 'Canberra', 'Alice Springs', 'Auckland', 'Wellington', 'Christchurch', 'Port Moresby', 'Nouméa', 'Suva', 'Townsville', 'Broome', 'Dunedin', 'Jayapura', 'Darwin-öböl', 'Port Vila', 'Honiara', 'Geraldton'] },
  { id: 'mediterran', n: 'Mediterráneum', cs: 'valos', meret: 'közepes', bot: 24, le: 'A Földközi-tenger partjai – hajós csaták.',
    varosok: ['Róma', 'Athén', 'Barcelona', 'Marseille', 'Nápoly', 'Isztambul', 'Kairó', 'Alexandria', 'Tunisz', 'Algír', 'Tripoli', 'Bejrút', 'Haifa', 'Palermo', 'Velence', 'Split', 'Dubrovnik', 'Tirana', 'Szaloniki', 'Izmir', 'Antalya', 'Ciprus', 'Málta', 'Valencia', 'Malaga', 'Tanger', 'Genova', 'Nizza', 'Szófia', 'Bari'] },
  { id: 'brit', n: 'Brit-szigetek', cs: 'valos', meret: 'kicsi', bot: 12, le: 'Két nagy sziget és sok kicsi – gyors meccsek.',
    varosok: ['London', 'Manchester', 'Liverpool', 'Birmingham', 'Leeds', 'Glasgow', 'Edinburgh', 'Cardiff', 'Belfast', 'Dublin', 'Cork', 'Galway', 'Bristol', 'Newcastle', 'Aberdeen', 'Inverness', 'Plymouth', 'Norwich', 'York', 'Oxford'] },
  { id: 'japan', n: 'Japán', cs: 'valos', meret: 'kicsi', bot: 12, le: 'Szigetország a koreai partokkal.',
    varosok: ['Tokió', 'Oszaka', 'Kiotó', 'Nagoja', 'Szapporo', 'Fukuoka', 'Hirosima', 'Szendai', 'Kóbe', 'Nagaszaki', 'Niigata', 'Kagosima', 'Naha', 'Kanazava', 'Okajama', 'Puszan', 'Szöul', 'Vlagyivosztok', 'Aomori', 'Macujama'] },
  { id: 'karpat', n: 'Kárpát-medence', cs: 'magyar', meret: 'nagy', bot: 26, le: 'A Kárpátok gyűrűje természetes védővonal.',
    varosok: ['Budapest', 'Kolozsvár', 'Pozsony', 'Kassa', 'Temesvár', 'Nagyvárad', 'Szabadka', 'Újvidék', 'Ungvár', 'Debrecen', 'Szeged', 'Miskolc', 'Pécs', 'Győr', 'Marosvásárhely', 'Brassó', 'Nagyszeben', 'Arad', 'Zágráb', 'Bécs', 'Eszék', 'Szatmárnémeti', 'Csíkszereda', 'Sepsiszentgyörgy', 'Nyitra', 'Komárom', 'Beregszász', 'Munkács', 'Belgrád', 'Graz'] },
  { id: 'magyarorszag', n: 'Magyarország', cs: 'magyar', meret: 'közepes', bot: 24, le: 'Az ország a Dunával, a Tiszával és a Balatonnal. A botok magyar városokból indulnak.' },
  { id: 'borsod', n: 'Borsod-Abaúj-Zemplén', cs: 'magyar', meret: 'kicsi', bot: 16, le: 'A Sajó, a Hernád és a Bükk – Sajóörös is rajta van.' },
  { id: 'balaton', n: 'Balaton', cs: 'magyar', meret: 'kicsi', bot: 16, le: 'A tó körüli települések, a víz a fő csatatér.' },
  { id: 'budapest', n: 'Budapest', cs: 'magyar', meret: 'kicsi', bot: 18, le: 'Buda hegyei, Pest síkja, a Duna és a szigetek.' },
  { id: 'locsolofej', n: 'Locsolófej-sziget', cs: 'fantazia', meret: 'kicsi', bot: 12, le: 'Egy aranylocsolófej alakú szigetcsoport.',
    varosok: ['Rózsakert', 'Szórófej', 'Nyélvég', 'Csepphegy', 'Permetfalva', 'Fúvóka', 'Tömlőd', 'Kannás', 'Sugárvár', 'Esőköz', 'Pocsolya', 'Harmatfalva', 'Spriccelő', 'Locsolóháza'] },
  { id: 'szivattyu', n: 'Szivattyú-kontinens', cs: 'fantazia', meret: 'nagy', bot: 24, le: 'Kitalált kontinens folyókkal, tavakkal és hegyekkel.',
    varosok: ['Nyomásváros', 'Turbinafalva', 'Szelepvár', 'Csőköz', 'Dugattyús', 'Membránd', 'Örvényes', 'Szűrőháza', 'Tolózár', 'Aknavár', 'Szivattyúd', 'Vízmércés', 'Csapágyas', 'Kútfő', 'Forrásvég', 'Tározó', 'Zsilipfalva', 'Gátőr', 'Mederszél', 'Torkolat', 'Hordalék', 'Patakköz', 'Nádas', 'Ártér'] },
  { id: 'mars', pal: 'mars', n: 'Mars', cs: 'fantazia', meret: 'közepes', bot: 20, le: 'Öntözetlen vörös bolygó – víz nincs, csak szárazföldi harc. A kanyonon nehéz átkelni.',
    varosok: ['Olympus', 'Tharsis', 'Hellas', 'Elysium', 'Valles', 'Gale', 'Jezero', 'Utopia', 'Arcadia', 'Syrtis', 'Noachis', 'Argyre', 'Chryse', 'Isidis', 'Tempe', 'Amazonis', 'Cydonia', 'Meridiani', 'Arabia', 'Terra Sirenum'] },
  { id: 'hold', pal: 'hold', n: 'Hold', cs: 'fantazia', meret: 'kicsi', bot: 10, le: 'Kicsi, kráteres – gyors meccsekhez.',
    varosok: ['Tranquillitatis', 'Kopernikusz', 'Tycho', 'Kepler', 'Serenitatis', 'Imbrium', 'Apollo', 'Clavius', 'Plato', 'Aristarchus', 'Fecunditatis', 'Nubium'] }
];
export const CSOPORT = { valos: 'Valós térképek', magyar: 'Magyar térképek', fantazia: 'HGWS-fantáziatérképek' };
const UTO = ['Öntözés Kft.', 'Vízművek', 'Locsoló Zrt.', 'Öntözőművek', 'Csepegtető Kft.', 'Szivattyú Bt.', 'Locsolás Kft.', 'Kertészet', 'Esőztető Zrt.', 'Vízügy'];
export function botNev(varos, i) { return varos === 'Sajóörös' ? 'Sajóörösi Locsolás Kft.' : varos + ' ' + UTO[i % UTO.length]; }
// a játékos- és botszínek (index a szimulációban)
export const SZINEK = ['#e8b656', '#4aa8ff', '#ff5a4d', '#5ee08a', '#b48cff', '#ff9f43', '#2ed1c4', '#ff6fb5', '#c7e24a', '#8d9bff', '#f4d35e', '#ee6055', '#60d394', '#aaf683', '#ffd97d', '#9b5de5', '#f15bb5', '#00bbf9', '#00f5d4', '#fee440',
  '#e76f51', '#2a9d8f', '#e9c46a', '#f4a261', '#90be6d', '#43aa8b', '#577590', '#f94144', '#f3722c', '#f8961e', '#4d908e', '#bc6c25', '#dda15e', '#606c38', '#7b2cbf', '#c77dff', '#ff99c8', '#a0c4ff', '#bdb2ff', '#caffbf',
  '#9bf6ff', '#ffc6ff', '#d00000', '#3f88c5', '#ffba08', '#136f63', '#8ac926', '#1982c4', '#6a4c93', '#ff595e', '#ffca3a', '#52b788', '#b5838d', '#e5989b', '#6d6875', '#83c5be', '#ffddd2', '#006d77', '#e29578', '#a3b18a'];
export const CSAPAT_SZIN = ['#4aa8ff', '#ff5a4d', '#5ee08a', '#e8b656'];
export const CSAPAT_NEV = ['Kék', 'Piros', 'Zöld', 'Arany'];

/* törzsek: a térképet kitöltő sok kis, passzív bot (a FrontWars „Bot – Neutral” országai). Nevük: nép + államforma. */
const NEP = ['Avar', 'Hun', 'Gót', 'Vizigót', 'Osztrogót', 'Kelta', 'Kun', 'Jász', 'Besenyő', 'Frank', 'Viking', 'Mór', 'Bizánci', 'Római', 'Pártus', 'Mongol', 'Tatár', 'Szász', 'Normann',
  'Longobárd', 'Vandál', 'Etruszk', 'Föníciai', 'Karthágói', 'Maja', 'Inka', 'Azték', 'Zulu', 'Maori', 'Svéd', 'Plantagenet', 'Habsburg', 'Árpád-házi', 'Szkíta', 'Szarmata', 'Dák', 'Illír',
  'Trák', 'Hettita', 'Asszír', 'Babiloni', 'Perzsa', 'Óperzsa', 'Burgund', 'Bretón', 'Gall', 'Pikt', 'Skót', 'Ír', 'Walesi', 'Norvég', 'Dán', 'Finn', 'Észt', 'Lív', 'Porosz', 'Morva', 'Cseh',
  'Lengyel', 'Litván', 'Rusz', 'Kozák', 'Szeldzsuk', 'Oszmán', 'Mameluk', 'Berber', 'Núbiai', 'Etióp', 'Mali', 'Songhai', 'Kongói', 'Bantu', 'Polinéz', 'Hawaii', 'Apacs', 'Sziú', 'Irokéz',
  'Csirokí', 'Navajo', 'Olmék', 'Tolték', 'Mapucse', 'Guaraní', 'Ainu', 'Mandzsu', 'Han', 'Tang', 'Ming', 'Csola', 'Gupta', 'Maurja', 'Khmer', 'Thai', 'Burmai', 'Jávai', 'Maláj', 'Tibeti', 'Ujgur'];
const FORMA = ['Tartomány', 'Köztársaság', 'Törzs', 'Fejedelemség', 'Kánság', 'Szövetség', 'Királyság', 'Horda', 'Grófság', 'Városállam', 'Szultánság', 'Hercegség', 'Bánság', 'Őrgrófság',
  'Nemzetség', 'Liga', 'Unió', 'Birodalom', 'Kalifátus', 'Rendek', 'Klán', 'Telep', 'Konföderáció', 'Emírség'];
export function torzsNevek(n, rnd) {
  const used = new Set(), out = [];
  for (let i = 0; i < n; i++) { let nm = '', k = 0; do { nm = NEP[rnd() % NEP.length] + ' ' + FORMA[rnd() % FORMA.length]; } while (used.has(nm) && ++k < 20); if (used.has(nm)) nm += ' ' + (i + 1); used.add(nm); out.push(nm); }
  return out;
}
/* ajánlott törzsszám a térkép szárazföldjéből (kb. 1500 mezőnként egy, legfeljebb 400) */
export const torzsAjanlott = land => Math.max(20, Math.min(400, Math.round(land / 1500)));
