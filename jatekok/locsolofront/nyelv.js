// HGWS Locsolófront – nyelv (magyar / angol). A nyelv az oldal beállítása (localStorage.hgws_lang, a Beállításokban állítható).
// Angolul: a statikus szövegeket a DOM-ból cseréli (szövegcsomópontok + title / placeholder), a változót tartalmazó üzeneteket
// a kód T('… {0} …', { 0: … }) hívással kéri. Új szöveg: a magyar változat pontosan, ahogy a képernyőn / a T()-ben áll → angol pár az EN-ben.
export const LANG = (() => { try { return localStorage.getItem('hgws_lang') === 'en' ? 'en' : 'hu'; } catch (_) { return 'hu'; } })();
document.documentElement.lang = LANG;

const EN = {
  // ---- menü, képernyők
  'HGWS Locsolófront – HGWS Arcade': 'HGWS Watering Front – HGWS Arcade', 'HGWS LOCSOLÓFRONT': 'HGWS WATERING FRONT', 'VALÓS IDEJŰ TERÜLETFOGLALÓ STRATÉGIA': 'REAL-TIME TERRITORY STRATEGY',
  'Kis bázisról indulsz, és locsolórendszerekkel hódítod meg a térképet. Foglald el a szárazföld 72%-át, és tiéd a győzelem.': 'You start from a small base and conquer the map with irrigation systems. Take 72% of the land and victory is yours.',
  'Egyjátékos': 'Singleplayer', '⚡ Gyors játék – bárkivel': '⚡ Quick play – with anyone', 'Party létrehozása': 'Create party', '🎓 Bevezető (5 lépés)': '🎓 Tutorial (5 steps)',
  '🎬 Visszajátszás': '🎬 Replay', '📊 Statisztika és rangsor': '📊 Stats and ranking', 'Nyilvános szobák': 'Public rooms', 'Barátaid szobái': "Your friends' rooms",
  'Online játékhoz (gyors játék, party) jelentkezz be a HGWS oldalon – egyjátékosban botok ellen így is játszhatsz.': 'Sign in on the HGWS site to play online (quick play, party) – you can still play singleplayer against bots.',
  'Bejelentkezve látod a nyilvános szobákat.': 'Sign in to see public rooms.', 'Most nincs nyitott nyilvános szoba – a „Gyors játék” nyit egyet.': 'No public room is open right now – “Quick play” will open one.',
  'Most egyik barátodnak sincs nyitott szobája.': "None of your friends has an open room right now.", 'Belépés': 'Join', 'Nézés': 'Watch', ' · meccs közben': ' · in a match', '{0} szobája': "{0}'s room",
  'EGYJÁTÉKOS': 'SINGLEPLAYER', 'Vissza': 'Back', 'Térkép': 'Map', 'Valós térképek': 'Real maps', 'Magyar térképek': 'Hungarian maps', 'HGWS-fantáziatérképek': 'HGWS fantasy maps',
  'Botok': 'Bots', 'botok a meccsben': 'bots in the match', 'Botok száma': 'Number of bots', 'Nehézség': 'Difficulty', 'Könnyű': 'Easy', 'Közepes': 'Normal', 'Nehéz': 'Hard',
  'Szabályok': 'Rules', 'Mód': 'Mode', 'Mindenki mindenki ellen': 'Free for all', '2 csapat': '2 teams', '3 csapat': '3 teams', '4 csapat': '4 teams', 'Kezdő arany': 'Starting gold',
  'bombák engedélyezve': 'bombs enabled', 'bombák': 'bombs', 'Indítás': 'Start', 'Térkép betöltése…': 'Loading map…', 'Nem sikerült betölteni a térképet.': 'Could not load the map.',
  'kicsi': 'small', 'közepes': 'medium', 'nagy': 'large', '{0} · {1} bot ajánlott': '{0} · {1} bots recommended',
  // ---- térképek
  'Világ': 'World', 'Európa': 'Europe', 'Észak-Amerika': 'North America', 'Dél-Amerika': 'South America', 'Afrika': 'Africa', 'Ázsia': 'Asia', 'Ausztrália és Óceánia': 'Australia and Oceania',
  'Mediterráneum': 'Mediterranean', 'Brit-szigetek': 'British Isles', 'Japán': 'Japan', 'Kárpát-medence': 'Carpathian Basin', 'Magyarország': 'Hungary', 'Borsod-Abaúj-Zemplén': 'Borsod-Abaúj-Zemplén',
  'Balaton': 'Lake Balaton', 'Budapest': 'Budapest', 'Locsolófej-sziget': 'Sprinkler Head Island', 'Szivattyú-kontinens': 'Pump Continent', 'Mars': 'Mars', 'Hold': 'Moon',
  'Az egész Föld – hosszú, nagy meccsekhez.': 'The whole Earth – for long, big matches.', 'A kontinens a Kanári-szigetektől az Urálig.': 'The continent from the Canary Islands to the Urals.',
  'Alaszkától Panamáig, a Karib-szigetekkel.': 'From Alaska to Panama, with the Caribbean.', 'Az Andok gerincével és az Amazonas-medencével.': 'With the Andes and the Amazon basin.',
  'A Szaharától a Jóreménység fokáig.': 'From the Sahara to the Cape of Good Hope.', 'A legnagyobb kontinens a Himalájával és a szigetvilággal.': 'The largest continent with the Himalayas and the islands.',
  'Sok sziget – kikötő és hajó nélkül nem megy.': 'Many islands – no chance without ports and boats.', 'A Földközi-tenger partjai – hajós csaták.': 'The shores of the Mediterranean – naval battles.',
  'Két nagy sziget és sok kicsi – gyors meccsek.': 'Two big islands and many small ones – quick matches.', 'Szigetország a koreai partokkal.': 'Island nation with the Korean coast.',
  'A Kárpátok gyűrűje természetes védővonal.': 'The ring of the Carpathians is a natural defensive line.',
  'Az ország a Dunával, a Tiszával és a Balatonnal. A botok magyar városokból indulnak.': 'The country with the Danube, the Tisza and Lake Balaton. Bots start from Hungarian towns.',
  'A Sajó, a Hernád és a Bükk – Sajóörös is rajta van.': 'The Sajó, the Hernád and the Bükk – Sajóörös is on it too.', 'A tó körüli települések, a víz a fő csatatér.': 'The towns around the lake – the water is the main battlefield.',
  'Buda hegyei, Pest síkja, a Duna és a szigetek.': 'The hills of Buda, the plain of Pest, the Danube and its islands.', 'Egy aranylocsolófej alakú szigetcsoport.': 'An archipelago shaped like a golden sprinkler head.',
  'Kitalált kontinens folyókkal, tavakkal és hegyekkel.': 'A made-up continent with rivers, lakes and mountains.',
  'Öntözetlen vörös bolygó – víz nincs, csak szárazföldi harc. A kanyonon nehéz átkelni.': 'The unwatered red planet – no water, land battles only. The canyon is hard to cross.',
  'Kicsi, kráteres – gyors meccsekhez.': 'Small and cratered – for quick matches.',
  // ---- HUD
  'Ranglista': 'Leaderboard', 'Kicsinyítés': 'Minimize', 'Szünet (P)': 'Pause (P)', 'Sebesség': 'Speed', 'Terep / országok (Szóköz)': 'Terrain / countries (Space)', 'Hang (M)': 'Sound (M)',
  'Gyorsüzenet': 'Quick message', 'Súgó': 'Help', 'Kilépés': 'Leave', 'Események': 'Events', 'Hang': 'Sound', 'Effektek': 'Effects', 'Zene': 'Music',
  'Támadási arány: a katonáid ennyi százaléka indul egy támadásra (Q / E)': 'Attack ratio: this percentage of your troops goes on an attack (Q / E)',
  '#': '#', 'Játékos': 'Player', 'Csapat': 'Team', 'Terület': 'Land', 'Arany': 'Gold', 'Katona': 'Troops', 'Csúcs': 'Peak', 'Kiejtett': 'Kills', 'Pont': 'Points', 'Meccs': 'Games', 'Győzelem': 'Wins',
  'Típus': 'Type', 'te': 'you', 'ember': 'human', 'bot (kilépett játékos)': 'bot (player left)', 'bot, könnyű': 'bot, easy', 'bot, közepes': 'bot, normal', 'bot, nehéz': 'bot, hard',
  'szövetséges': 'ally', 'bot': 'bot', 'áruló': 'traitor', 'Támadó katona': 'Attacking troops', 'Semleges terület': 'Neutral land', 'Terep': 'Terrain', 'síkság': 'plain', 'domb': 'hills', 'hegy': 'mountains', 'folyó': 'river', 'Víz': 'Water',
  'Kék csapat ({0})': 'Blue team ({0})', 'Piros csapat ({0})': 'Red team ({0})', 'Zöld csapat ({0})': 'Green team ({0})', 'Arany csapat ({0})': 'Gold team ({0})',
  'Kék': 'Blue', 'Piros': 'Red', 'Zöld': 'Green', 'Kezdés: {0} mp': 'Start: {0} s', 'Bázis lerakása': 'Place your base',
  'Vízmű': 'Waterworks', 'Szivattyútelep': 'Pump station', 'Kikötő': 'Port', 'Védőtorony': 'Defense tower', 'Rakétasiló': 'Missile silo', 'Esőpajzs': 'Rain shield', 'Öntözőhajó': 'Irrigation warship',
  'Árvízbomba': 'Flood bomb', 'Szökőár-bomba': 'Tsunami bomb', 'Nagy Özönvíz': 'Great Deluge', 'árvízbomba': 'flood bomb', 'szökőár-bomba': 'tsunami bomb', 'nagy özönvíz': 'Great Deluge',
  'Max. létszám +25 000': 'Max. troops +25,000', 'Arany +40/kör': 'Gold +40/tick', 'Kereskedőhajókat küld más kikötőkbe (arany mindkét félnek)': 'Sends trade ships to other ports (gold for both sides)',
  'A közelben 2,5× nehezebb támadni': '2.5× harder to attack nearby', 'Bombák indítása': 'Launches bombs', 'Lelövi a bombákat a körzetében (70 mező)': 'Shoots down bombs within its range (70 tiles)',
  'Járőrözik a kikötőd körül: elsüllyeszti a támadó hajókat, elfogja az ellenség kereskedőhajóit': 'Patrols around your port: sinks attacking boats, captures enemy trade ships',
  'Kis körzetet áraszt el': 'Floods a small area', 'Nagy körzetet áraszt el': 'Floods a large area', '14 töltet az ellenfél egész területére': '14 warheads across the whole enemy territory',
  '{0} – {1} ({2})': '{0} – {1} ({2})',
  // ---- banner, toast
  'Kattints a térképre: ide kerül a bázisod.': 'Click the map: your base goes there.', 'Válaszd ki a kezdőhelyed – kattints a térképre!': 'Choose your starting spot – click the map!',
  'Nézőként figyeled a meccset.': 'You are watching as a spectator.', 'Kezdőhely kiválasztva – a meccs hamarosan indul (még áthelyezheted).': 'Starting spot chosen – the match starts soon (you can still move it).',
  'Ide nem lehet – válassz szabad szárazföldet.': 'Not here – choose free land.', 'Nincs elég aranyad.': 'Not enough gold.', 'Bombához rakétasiló kell (szövetségesre nem lőhetsz).': 'Bombs need a missile silo (you cannot hit allies).',
  'Öntözőhajót a saját kikötőd közelében, vízre lehet tenni.': 'Warships go on water near your own port.', 'Kikötőt a saját partodra lehet építeni.': 'Ports can be built on your own coast.',
  'Ide nem lehet építeni (saját terület, 4 mezőnyi hely kell).': 'Cannot build here (your land, 4 tiles of space needed).', 'Szövetségest nem támadhatsz.': 'You cannot attack an ally.',
  'Válassz épületet az alsó sávból (1–0), aztán kattints ide.': 'Choose a building from the bottom bar (1–0), then click here.', 'Kilépsz a meccsből?': 'Leave the match?', 'Mégse': 'Cancel', 'Felbontás': 'Break alliance',
  'Biztosan felbontod? 30 mp-ig gyengébb lesz a védelmed, és a botok árulónak tartanak.': 'Really break it? Your defense is weaker for 30 s, and bots will see you as a traitor.',
  'Hiba a szimulációban – frissítsd az oldalt.': 'Simulation error – reload the page.', 'Köszönjük, a jelentést megkapták a moderátorok.': 'Thanks, the moderators received your report.',
  'Link a vágólapon.': 'Link copied.', 'Te lettél a gazda.': 'You are now the host.', 'Nézőként csatlakoztál – a meccs már megy.': 'You joined as a spectator – the match is running.',
  'Nem sikerült betölteni a bevezetőt.': 'Could not load the tutorial.', 'Nem sikerült menteni a beállítást.': 'Could not save the setting.', 'Ennyien már bent vannak.': 'That many players are already in.',
  'Online pontszám: {0} → {1} ({2})': 'Online rating: {0} → {1} ({2})',
  // ---- kontextusmenü
  '🏗️ Építés itt…': '🏗️ Build here…', '⚔️ Támadás ({0}%)': '⚔️ Attack ({0}%)', '🤝 Szövetség kérve…': '🤝 Alliance requested…', '🤝 Szövetség kérése': '🤝 Request alliance',
  '💔 Szövetség felbontása': '💔 Break alliance', '🎁 Katona küldése ({0}%)': '🎁 Send troops ({0}%)', '💰 Arany küldése ({0}%)': '💰 Send gold ({0}%)',
  '🎯 Jelölés törlése': '🎯 Clear target', '🎯 Közös célpontnak jelölés': '🎯 Mark as shared target', '✅ Embargó feloldása': '✅ Lift embargo', '🚫 Embargó (nincs kereskedelem, hajóink elfogják)': '🚫 Embargo (no trade, our ships capture theirs)',
  '💬 Gyorsüzenet neki…': '💬 Quick message to them…', '🔇 Némítás': '🔇 Mute', '🔊 Némítás feloldása': '🔊 Unmute', '🚩 Jelentés a moderátoroknak…': '🚩 Report to moderators…',
  '{0} Jel a szövetségeseknek: {1}': '{0} Signal to allies: {1}', 'Ide támadj!': 'Attack here!', 'Ide védj!': 'Defend here!', 'Figyelem!': 'Watch out!', 'Hajók!': 'Ships!',
  'Miért jelented: {0}?': 'Why are you reporting {0}?', 'Sértő név vagy üzenet': 'Offensive name or message', 'Csalás / hiba kihasználása': 'Cheating / exploiting bugs', 'Szándékos rontás, AFK': 'Griefing, AFK', 'Egyéb': 'Other',
  'Szövetség?': 'Alliance?', 'Segíts!': 'Help me!', 'Köszi!': 'Thanks!', 'Támadjuk meg őt!': "Let's attack them!", 'Ne támadj!': "Don't attack me!", 'Bocsi!': 'Sorry!', 'Jó játék!': 'Good game!', 'Szép volt!': 'Well played!',
  // ---- eseménynapló
  'A játék elindult. Foglalj területet!': 'The game has started. Grab some land!', 'Visszavonás': 'Retreat', 'A támadó katonák 25%-a elvész': '25% of the attacking troops are lost',
  'Elfogad': 'Accept', 'Elutasít': 'Decline', 'Mutasd': 'Show',
  '⚔️ <b>{0}</b> megtámadott ({1})': '⚔️ <b>{0}</b> attacked you ({1})', '⚔️ Támadás: {0} ({1})': '⚔️ Attack: {0} ({1})', 'semleges terület': 'neutral land', 'semleges': 'neutral', 'semleges part': 'neutral coast',
  '🚤 <b>{0}</b> hajóval közelít ({1})': '🚤 <b>{0}</b> is approaching by boat ({1})', '🚤 Hajó úton: {0} ({1})': '🚤 Boat under way: {0} ({1})', '🌊 A partraszállás elbukott.': '🌊 The landing failed.',
  '⚓ Elsüllyedt egy hajód.': '⚓ One of your boats sank.', '🤝 <b>{0}</b> szövetséget ajánl': '🤝 <b>{0}</b> offers an alliance', '🤝 Szövetségi ajánlat elküldve: {0}': '🤝 Alliance request sent: {0}',
  '🤝 Szövetség: <b>{0}</b>': '🤝 Alliance: <b>{0}</b>', '💔 <b>{0}</b> felbontotta a szövetséget – áruló!': '💔 <b>{0}</b> broke the alliance – traitor!',
  '💔 Felbontottad a szövetséget: {0}. 30 mp-ig gyengébb a védelmed.': '💔 You broke the alliance with {0}. Your defense is weaker for 30 s.',
  '🎁 <b>{0}</b> küldött: {1} katona': '🎁 <b>{0}</b> sent you {1} troops', '🎁 <b>{0}</b> küldött: {1} arany': '🎁 <b>{0}</b> sent you {1} gold',
  '☢️ <b>{0}</b> {1} indított rád!': '☢️ <b>{0}</b> launched a {1} at you!', '🚀 {0} elindítva.': '🚀 {0} launched.', '🚀 {0}: {1} → {2}': '🚀 {0}: {1} → {2}',
  '☂️ Az esőpajzsod lelőtt egy bombát!': '☂️ Your rain shield shot down a bomb!', '🏆 Kiejtetted: <b>{0}</b>': '🏆 You eliminated <b>{0}</b>', '☠️ {0} kiesett.': '☠️ {0} was eliminated.', '☠️ {0} kiesett – {1} ejtette ki.': '☠️ {0} was eliminated by {1}.',
  '⛵ Kereskedelem: +{0} arany': '⛵ Trade: +{0} gold', '🏴 Elfogtad {0} kereskedőhajóját (+{1})': '🏴 You captured a trade ship of {0} (+{1})', '🏴 {0} elfogta egy kereskedőhajódat (−{1})': '🏴 {0} captured one of your trade ships (−{1})',
  '🚫 {0} embargót hirdetett ellened': '🚫 {0} declared an embargo on you', '🚫 {0} feloldotta az embargót': '🚫 {0} lifted the embargo', '🚫 Embargó bevezetve: {0}': '🚫 Embargo on: {0}', '🚫 Embargó feloldva: {0}': '🚫 Embargo lifted: {0}',
  '🎯 Célpontnak jelölted: <b>{0}</b>': '🎯 You marked <b>{0}</b> as a target', '🎯 {0} célpontnak jelölte: <b>{1}</b>': '🎯 {0} marked <b>{1}</b> as a target',
  '💬 <b>{0}</b>: {1}': '💬 <b>{0}</b>: {1}', '💬 <b>{0}</b> (neked): {1}': '💬 <b>{0}</b> (to you): {1}', '💬 <b>{0}</b> → {1}: {2}': '💬 <b>{0}</b> → {1}: {2}', '{0} <b>{1}</b>: {2}': '{0} <b>{1}</b>: {2}',
  // ---- eredmény
  'GYŐZELEM!': 'VICTORY!', 'VÉGE': 'GAME OVER', 'KIESTÉL': 'YOU WERE ELIMINATED', 'A VISSZAJÁTSZÁS VÉGE': 'END OF REPLAY', 'Új meccs': 'New match', 'Tovább nézem': 'Keep watching',
  '💾 Visszajátszás': '💾 Replay', 'A meccs visszajátszása fájlba': 'Save the replay of this match to a file',
  'Győztes: {0} · Legnagyobb területed: {1}% · pontszám: {2} (nehézség {3})': 'Winner: {0} · Your peak land: {1}% · score: {2} (difficulty {3})', 'Legnagyobb területed: {0}% · pontszám: {1} (nehézség {2})': 'Your peak land: {0}% · score: {1} (difficulty {2})', ',': '.',
  '{0} csapat': '{0} team', 'Kék csapat': 'Blue team', 'Piros csapat': 'Red team', 'Zöld csapat': 'Green team', 'Arany csapat': 'Gold team',
  // ---- súgó
  'SÚGÓ': 'HELP', 'Bezárás': 'Close', 'Kezdés:': 'Start:', 'kattints a térképre, oda kerül a bázisod.': 'click the map, your base goes there.',
  'Támadás:': 'Attack:', 'kattints egy szomszédos (semleges vagy ellenséges) területre. A katonáid ennyi százaléka indul: a csúszka (Q / E). Ha vízen túl kattintasz, hajóval mennek.': 'click a neighbouring (neutral or enemy) area. This share of your troops goes: the slider (Q / E). Click across water and they go by boat.',
  'Katonák:': 'Troops:', 'a létszám a maximum kb. felénél nő a leggyorsabban – ne merítsd le, de ne is hagyd teletöltődni.': 'troops grow fastest at about half of the maximum – do not drain them, but do not let them fill up either.',
  'Terep:': 'Terrain:', 'a domb, a hegy és a folyó lassabb és drágább, a Védőtorony körül 2,5× nehezebb támadni.': 'hills, mountains and rivers are slower and costlier; near a Defense tower attacks cost 2.5×.',
  'Építés:': 'Building:', '1–0 gomb vagy az alsó sáv, aztán kattints a saját területedre. Vízmű = több katona, Szivattyútelep = több arany, Kikötő = kereskedelem (part mentén). Bombához Rakétasiló kell, ellene Esőpajzs véd.': 'keys 1–0 or the bottom bar, then click your own land. Waterworks = more troops, Pump station = more gold, Port = trade (on the coast). Bombs need a Missile silo; a Rain shield protects against them.',
  'Jobb klikk / hosszú érintés': 'Right click / long press', 'egy országon: szövetség, felbontás, adományozás, gyorsüzenet, bomba.': 'on a country: alliance, breaking it, donations, quick messages, bombs.',
  'Nézet:': 'View:', 'görgő vagy csippentés = nagyítás, húzás / WASD = mozgatás, Szóköz = terep / országok, C = ugrás a saját területedre.': 'wheel or pinch = zoom, drag / WASD = pan, Space = terrain / countries, C = jump to your land.',
  'Visszavonás:': 'Retreat:', 'egy folyó támadást az eseménynaplóban vonhatsz vissza – a támadó katonák 25%-a elvész.': 'you can call back an ongoing attack in the event log – 25% of the attacking troops are lost.',
  'Győzelem:': 'Victory:', 'a szárazföld 72%-a, vagy ha már csak te maradsz (csapatjátékban a csapatod).': '72% of the land, or being the last one standing (your team, in team mode).',
  // ---- váróterem
  'VÁRÓTEREM': 'LOBBY', 'Játékosok': 'Players', 'Csapatod:': 'Your team:', 'Csevegés': 'Chat', 'Üzenet a váróterembe…': 'Message to the lobby…', 'Küldés': 'Send',
  'Beállítások': 'Settings', 'Max. játékos': 'Max. players', 'botok': 'bots', 'Láthatóság': 'Visibility', 'Privát – csak meghívóval / barátoknak': 'Private – invite / friends only',
  'Nyilvános – bárki beléphet': 'Public – anyone can join', 'Meghívás': 'Invite', 'Link másolása': 'Copy link', 'Kész': 'Ready', 'Mégsem': 'Not ready', 'GAZDA': 'HOST', 'KÉSZ': 'READY', 'vár': 'waiting',
  '{0} fő': '{0} players', 'NYILVÁNOS · {0}': 'PUBLIC · {0}', 'PRIVÁT · {0}': 'PRIVATE · {0}', 'NYILVÁNOS · {0} · GAZDA: {1}': 'PUBLIC · {0} · HOST: {1}', 'PRIVÁT · {0} · GAZDA: {1}': 'PRIVATE · {0} · HOST: {1}',
  'Csatlakozás…': 'Connecting…', '{0} játékos még nem kész…': '{0} player(s) not ready yet…', '– a barátaid a menüben látják a szobát': '– your friends see the room in their menu',
  'Küldd el a linket – privát szobába a barátaid léphetnek be.': 'Send the link – your friends can join a private room.', 'Kirúgás': 'Kick',
  'Térkép: <b>{0}</b> · {1} · botok: {2} · bombák: {3}': 'Map: <b>{0}</b> · {1} · bots: {2} · bombs: {3}', 'mindenki mindenki ellen': 'free for all', 'nincsenek': 'none', 'igen': 'yes', 'nem': 'no',
  '{0} ({1})': '{0} ({1})', 'könnyű': 'easy', 'nehéz': 'hard', '<b style="color:#ffe29a">Indulás {0} mp múlva</b>': '<b style="color:#ffe29a">Starting in {0} s</b>', 'A meccs már megy.': 'The match is already running.',
  'Még egy játékosra várunk az indulás előtt – vagy a gazda most is indíthatja.': 'Waiting for one more player – or the host can start now.',
  'Szoba keresése…': 'Looking for a room…', 'Szoba létrehozása…': 'Creating room…', 'Belépés a szobába…': 'Joining room…',
  'Nem sikerült létrehozni a szobát (lehet, hogy az adatbázis-szabályok még nincsenek közzétéve).': 'Could not create the room (the database rules may not be published yet).',
  'Ebbe a szobába nem léphetsz be (betelt, vagy privát és nem vagy a gazda barátja).': "You cannot join this room (it is full, or private and you are not the host's friend).",
  'A szoba megszűnt.': 'The room was closed.', 'A gazda kirúgott a szobából.': 'The host kicked you from the room.', 'A gazda indítja a következő meccset…': 'The host will start the next match…',
  'Gyorsüzenet ': 'Quick message ',
  // ---- statisztika, visszajátszás, bevezető
  'STATISZTIKA': 'STATISTICS', 'Rangsor (online meccsek)': 'Ranking (online matches)', 'Betöltés…': 'Loading…', 'A statisztikát bejelentkezve látod.': 'Sign in to see your statistics.',
  'A pontszám (Élő-szerű) csak legalább két emberes online meccseken változik: aki az emberek közül jobb helyen végez, mint amit az erősorrend alapján várni lehetett, pontot kap.': 'The (Elo-like) rating only changes in online matches with at least two humans: finishing higher among the humans than expected earns points.',
  '🏅 Pontszám: ': '🏅 Rating: ', '🎮 Meccsek: ': '🎮 Games: ', '🏆 Győzelmek: ': '🏆 Wins: ', '☠️ Kiejtések: ': '☠️ Kills: ', '🗺️ Legnagyobb terület: ': '🗺️ Peak land: ',
  'A rangsor most nem érhető el.': 'The ranking is not available right now.', 'Még senki nem játszott online meccset.': 'Nobody has played an online match yet.',
  'VISSZAJÁTSZÁS': 'REPLAY', 'Az utolsó meccsed automatikusan megmarad ezen a gépen. Régebbit a meccs végén menthetsz fájlba (💾), és innen töltheted vissza.': 'Your last match is kept on this device automatically. Save older ones to a file at the end of a match (💾) and load them here.',
  'Utolsó meccs': 'Last match', 'Fájl megnyitása…': 'Open file…', 'Nem sikerült betölteni.': 'Could not load it.', 'Ez nem Locsolófront-visszajátszás.': 'This is not a Watering Front replay.',
  '🎬 Visszajátszás ': '🎬 Replay ', 'Kinek a szemével': 'Seen by',
  'BEVEZETŐ · {0} / {1}': 'TUTORIAL · {0} / {1}', 'Kihagyom a bevezetőt': 'Skip the tutorial', '🎓 Kész vagy!': '🎓 You are ready!', 'Ügyes! Most már egyedül is megy: foglald el a szárazföld 72%-át.': 'Well done! Now you can go on your own: take 72% of the land.',
  '1. Bázis lerakása': '1. Place your base', '2. Terjeszkedés': '2. Expand', '3. Építkezés': '3. Build', '4. Szövetség': '4. Alliance', '5. Hajó': '5. Boats',
  'Kattints egy szabad (nem színes) szárazföldi helyre – oda kerül a bázisod.': 'Click a free (uncoloured) piece of land – your base goes there.',
  'Kattints a területed melletti semleges földre: a katonáid alsó csúszkán beállított része (most 20%) elindul és elfoglalja. Nőj 400 mezőig! Tipp: a katonaszám a maximum felénél nő a leggyorsabban.': 'Click the neutral land next to your territory: the share of troops set on the bottom slider (now 20%) goes and takes it. Grow to 400 tiles! Tip: troops grow fastest at half of the maximum.',
  'Nyomd meg az 1-es gombot (vagy kattints a 🏙️ Vízműre lent), aztán a saját területedre. A vízmű 25 000-rel emeli a maximális létszámot. Kaptál hozzá kezdő aranyat.': 'Press 1 (or click 🏙️ Waterworks below), then your own land. Waterworks raise your max troops by 25,000. You got some starting gold for it.',
  'Jobb klikk (telefonon hosszú érintés) egy szomszéd bot területén → „Szövetség kérése”. A szövetségest nem lehet megtámadni, és katonát, aranyat küldhetsz neki.': 'Right click (long press on phones) a neighbouring bot → “Request alliance”. Allies cannot be attacked, and you can send them troops and gold.',
  'Kattints a tengeren túli szárazföldre (egy szigetre vagy a túlpartra): a katonáid hajóval mennek át. A ⚓ kikötők kereskedőhajói pedig aranyat hoznak.': 'Click land across the sea (an island or the far shore): your troops cross by boat. The trade ships of ⚓ ports bring gold.',
  'Vendég': 'Guest', 'Én': 'Me',
  '⏳ A szövetséged {0} játékossal 30 mp múlva lejár': '⏳ Your alliance with {0} expires in 30 s', 'Meghosszabbítás': 'Renew', 'Hagyjuk': 'Let it expire',
  '🤝 {0} meghosszabbítaná a szövetséget': '🤝 {0} wants to renew the alliance', '🤝 Szövetség meghosszabbítva: <b>{0}</b> (újabb 5 perc)': '🤝 Alliance renewed: <b>{0}</b> (5 more minutes)',
  '⌛ Lejárt a szövetség: <b>{0}</b>': '⌛ Alliance expired: <b>{0}</b>', '👋 <b>{0}</b> csatlakozott a meccshez': '👋 <b>{0}</b> joined the match', '🤝 <b>{0}</b> szövetséget ajánl (5 perc)': '🤝 <b>{0}</b> offers an alliance (5 min)',
  'Szövetség lejár': 'Alliance ends in', 'Nevük': 'Names', 'Valódi országok (zászlóval)': 'Real countries (with flags)', 'HGWS-cégek': 'HGWS companies', 'Nemzetek neve': 'Nation names',
  // ---- FrontWars-szerű felület, törzsek
  'KLASSZIKUS': 'CLASSIC', 'CSAPATOK': 'TEAMS', 'Terület ↓': 'Owned ↓', 'Támadás': 'Attack', 'Katona küldése': 'Donate troops', 'Arany küldése': 'Donate gold', 'Beállítások': 'Settings',
  '🗺️ Terep / országok (Szóköz)': '🗺️ Terrain / countries (Space)', '? Súgó': '? Help', '🔔 Események': '🔔 Events', 'Újrakezdés': 'Restart', 'Újrakezded a meccset?': 'Restart the match?', 'Több játékos': 'More players',
  'Te': 'You', 'Bot': 'Bot', 'Ember': 'Human', 'Nemzet (könnyű)': 'Nation (easy)', 'Nemzet (közepes)': 'Nation (normal)', 'Nemzet (nehéz)': 'Nation (hard)', 'Bot (kilépett játékos)': 'Bot (player left)',
  'Szövetséges': 'Ally', 'Áruló': 'Traitor', 'Semleges': 'Neutral', 'Ellenséges': 'Hostile',
  'Nemzetek (okos botok)': 'Nations (smart bots)', 'nemzetek a meccsben': 'nations in the match', 'Nemzetek száma': 'Number of nations', 'Törzsek (passzív botok)': 'Tribes (passive bots)', 'Törzsek száma': 'Number of tribes',
  'A törzsek sok kis, semleges ország szétszórva a térképen: nem támadnak, csak védekeznek – őket hódítod meg először.': 'Tribes are many small neutral countries scattered across the map: they never attack, only defend – they are the first ones you conquer.',
  'nemzetek': 'nations', 'Törzsek': 'Tribes', 'törzs': 'tribes', 'Katonák / maximum (növekedés másodpercenként)': 'Troops / maximum (growth per second)',
  'Támadási arány (Q / E) és a vele induló katonák': 'Attack ratio (Q / E) and the troops it sends', 'Támadási arány (Q / E)': 'Attack ratio (Q / E)',
  'Szövetségesnek küldött katonák aránya (jobb klikk egy szövetségesen)': 'Share of troops sent to an ally (right click an ally)', 'Szövetségesnek küldött arany aránya (jobb klikk egy szövetségesen)': 'Share of gold sent to an ally (right click an ally)',
  // ---- js/net.js állapotüzenetei
  'Csatlakozás a gazdához…': 'Connecting to the host…', 'Újracsatlakozás… ({0})': 'Reconnecting… ({0})', 'A gazda kiesett – gazdaváltás…': 'The host dropped – switching host…',
  'Nem sikerült csatlakozni a gazdához.': 'Could not connect to the host.', 'Nem sikerült csatlakozni – a két hálózat között közvetlen kapcsolat nem épült fel (TURN-kiszolgáló nincs beállítva).': 'Could not connect – no direct connection between the two networks (no TURN server configured).'
};

// a {0} jelölős bejegyzések szabályos kifejezéssé alakítva (a DOM-ban már kitöltött szövegekhez)
const norm = s => s.replace(/\s+/g, ' ').trim(), exact = new Map(), pats = [];
for (const [hu, en] of Object.entries(EN)) { const k = norm(hu); if (!/\{\d+\}/.test(k)) { exact.set(k, en); continue; }
  const names = []; const re = new RegExp('^' + k.split(/(\{\d+\})/).map(p => { const m = p.match(/^\{(\d+)\}$/); if (m) { names.push(m[1]); return '(.*?)'; } return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('') + '$');
  pats.push({ re, names, en, lit: k.replace(/\{\d+\}/g, '').length }); }
pats.sort((a, b) => b.lit - a.lit);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m);
function tr(text) { const k = norm(text); if (!k) return null; const e = exact.get(k); if (e != null) return e;
  for (const p of pats) { const m = k.match(p.re); if (!m) continue; const v = {}; p.names.forEach((n, i) => { v[n] = exact.get(norm(m[i + 1])) ?? m[i + 1]; }); return fill(p.en, v); } return null; }
/* kódból: T('magyar {0}', { 0: x }) – a változókat magyarul is kitölti; angolul a változó magyar szövegét is lefordítja, ha ismeri */
export function T(hu, vars) { if (LANG === 'hu') return fill(hu, vars); const e = EN[hu]; if (e == null) return fill(hu, vars);
  const v = {}; for (const k in vars || {}) { const x = vars[k]; v[k] = typeof x === 'string' ? (exact.get(norm(x)) ?? x) : x; } return fill(e, v); }
export const missing = new Set();
/* ---------- DOM-fordító (csak angolul) ---------- */
const done = new WeakMap();
function doText(n) { const v = n.nodeValue; if (!v || !/[A-Za-zÀ-ž]/.test(v) || done.get(n) === v) return; const p = n.parentElement; if (p && p.closest('[data-noi18n],script,style')) return;
  const en = tr(v); if (en == null) { if (/[áéíóöőúüű]/i.test(v)) missing.add(norm(v)); return; } const lead = v.match(/^\s*/)[0], tail = v.match(/\s*$/)[0], out = lead + en + tail; done.set(n, out); n.nodeValue = out; }
function doEl(el) { for (const a of ['title', 'placeholder', 'aria-label']) { const v = el.getAttribute && el.getAttribute(a); if (v) { const en = tr(v); if (en != null && en !== v) el.setAttribute(a, en); } } }
function walk(root) { if (root.nodeType === 3) return doText(root); if (root.nodeType !== 1) return; doEl(root); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) doText(n); else doEl(n); } }
if (LANG === 'en') { walk(document.body); new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') doText(m.target); else if (m.type === 'attributes') doEl(m.target); else m.addedNodes.forEach(walk); } })
  .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder'] }); }
window.__lfMissing = () => [...missing];
