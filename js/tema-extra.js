/* HGWS – karácsonyi téma, extra elemek (a js/tema-karacsony.js tölti be):
   adventi naptár · repülő szán rénszarvasokkal · karácsonyfa a sarokban · kikukucskáló hóember · hold és sarki fény a hero-ban ·
   havas logó · sapka a csengőn · kattintásra hópelyhek · szilveszteri visszaszámláló és tűzijáték.
   Minden a közös szabályokat követi: lassú, nem takar tartalmat, lejátszás / játék / mozgáscsökkentés alatt nem indul. */
import { t, lang } from './i18n.js?v=202612021505';

let ctx = null;            // { paused(), anim(), puff(x, y, n), burst(n) } – a tema-karacsony.js adja
const timers = [], unhook = [];
const $ = s => document.querySelector(s), mobile = () => innerWidth < 760;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ok = () => ctx.anim() && !ctx.paused();
const later = (f, ms) => { const id = setTimeout(f, ms); timers.push(id); return id; };
const every = (f, ms) => { const id = setInterval(f, ms); timers.push(id); return id; };

/* ---------- csengőhang (WebAudio, csak kattintásra, és ha nincs némítva) ---------- */
let ac = null;
function csengo(hosszu) {
  try { if (localStorage.getItem('hgws_muted') === 'true') return; } catch (_) {}
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (_) { return; }
  const now = ac.currentTime, hang = hosszu ? [1318.5, 1568, 1760, 2093, 2637] : [1568, 2093, 2637];
  hang.forEach((f, i) => { for (const [mul, v] of [[1, .07], [2.76, .018]]) {
    const o = ac.createOscillator(), g = ac.createGain(), t0 = now + i * .09;
    o.type = 'sine'; o.frequency.value = f * mul; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .005); g.gain.exponentialRampToValueAtTime(.0001, t0 + 1.1);
    o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + 1.2); } });
}

/* ================= ADVENTI NAPTÁR ================= */
const AJTOK = [
  ['🎬', 'A HGWS első filmje, Az Arany Locsolófej az utómunka hajrájában van. Nézd meg az előzetest a főoldalon!', 'The first HGWS film, The Golden Sprinkler, is in the final stretch of post-production. Check the trailer on the home page!', '#/'],
  ['🌻', 'Mai kihívás: dönts rekordot a Locsoló Mesterben, mielőtt Szikkadt Szilárd kiszárítja a kertet!', "Today's challenge: set a record in Locsoló Mester before Dry Dave dries out the garden!", '#/arcade/locsolo'],
  ['💡', 'Tudtad? A HGWS szlogenje: Víz. Erő. Technika. Életforma. – és ez nem csak duma.', "Did you know? HGWS's motto is: Water. Power. Technology. Lifestyle. – and it's not just talk.", ''],
  ['🎁', 'Van egy ötleted az oldalhoz? Karácsonyi kívánságlistát is beküldhetsz az Ötleteknél.', 'Got an idea for the site? You can send a Christmas wish list under Ideas.', '#/otletek'],
  ['🎅', 'Ma van Mikulás-nap eve! Tedd ki a csizmát – és nézz be a Közösségbe is.', "It's St. Nicholas' Eve! Put your boots out – and drop by the Community too.", '#/chat'],
  ['🖥️', 'A Cable Horrorban a karácsonyi szezon a webshopoknál csúcsforgalom. Bírja a szervered?', 'In Cable Horror, Christmas is peak season for web shops. Can your server handle it?', '#/arcade/szerver'],
  ['❄️', 'Gépeld be bárhol az oldalon: hohoho', 'Type this anywhere on the site: hohoho', ''],
  ['🚂', 'Derail Hungary: vidd haza a karácsonyi szállítmányt a havas pályákon!', 'Derail Hungary: deliver the Christmas freight on the snowy tracks!', '#/arcade/vasut'],
  ['🎵', 'Kapcsold be a HGWS zenéket háttérnek, amíg a filmtárban böngészel.', 'Put on some HGWS music in the background while you browse the library.', '#/zene'],
  ['✈️', 'A Ka-26 karácsonykor is repül: próbáld ki a HGWS Légi Öntözést!', 'The Ka-26 flies at Christmas too: try HGWS Légi Öntözés!', '#/arcade/flightsim'],
  ['🤝', 'Jelölj be egy barátot – közös nézésen együtt is megnézhetitek a filmeket.', 'Add a friend – you can watch films together in a watch party.', '#/baratok/hozzaadas'],
  ['💧', 'HGWS Water Blast: tiszta tábla = tiszta lelkiismeret. Mennyi a rekordod?', "HGWS Water Blast: clean board, clean conscience. What's your record?", '#/arcade/waterblast'],
  ['🌌', 'Esténként a szán rénszarvasokkal átrepül a főoldal égboltján. Figyeld!', 'In the evenings the sleigh and reindeer fly across the home page sky. Keep watching!', ''],
  ['🏭', 'Az Átemelőtelep: karácsonyi ügyelet a szennyvízátemelőn. Egy csepp se folyjon ki!', 'Az Átemelőtelep: Christmas shift at the pumping station. Not a drop spilled!', '#/arcade/atemelotelep'],
  ['🎄', 'A jobb alsó sarokban álló karácsonyfára kattintva is megnyílik ez a naptár.', 'You can also open this calendar by clicking the Christmas tree in the bottom-right corner.', ''],
  ['⛏️', 'Kohóvár: a téli hullámok keményebbek. Építs jobb gyárat!', 'Kohóvár: winter waves hit harder. Build a better factory!', '#/arcade/kohovar'],
  ['🍪', 'HGWS-recept: mézeskalács locsolókanna alakban. (Nem kell meglocsolni.)', "HGWS recipe: gingerbread shaped like a watering can. (Doesn't need watering.)", ''],
  ['🌱', 'Öntöző Birodalom Online: a téli szezonban is nő a kerted. Nézz rá a telkedre!', 'Öntöző Birodalom Online: your garden grows in winter too. Check your plot!', '#/birodalom'],
  ['🏙️', 'HGWS: Locsoló Város – havas utcák, Trabant, Ka-26. Mi kell még?', 'HGWS: Locsoló Város – snowy streets, a Trabant, a Ka-26. What else do you need?', '#/arcade/locsolovaros'],
  ['🕹️', 'Az Arcade-ban a heti bajnok tagot kap. Még van idő a hét végéig!', "The Arcade's weekly champion gets a tag. There's still time before the week ends!", '#/arcade'],
  ['🧑‍🤝‍🧑', 'Köszi Zero, a HGWS árnyékban dolgozó segítője – nélküle ez az oldal nem lenne ilyen. 💧', "Thanks Zero, HGWS's helper working in the shadows – the site wouldn't be the same without him. 💧", ''],
  ['🔥', 'Aszálytúlélő: az Aszály Istene télen is szomjas. Legyőzöd?', 'Aszálytúlélő: the God of Drought is thirsty even in winter. Can you beat him?', '#/arcade/aszaly'],
  ['🌟', 'Holnap Szenteste! Ma este csak egy dolgod van: pihenj.', "Tomorrow is Christmas Eve! You've got one job tonight: relax.", ''],
  ['🎄', 'Boldog karácsonyt a HGWS csapatától! Köszönjük, hogy velünk vagy. ✨', 'Merry Christmas from the HGWS crew! Thanks for being with us. ✨', '']
];
const advKey = () => { const d = new Date(); return 'hgws_advent_' + (d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear()); };
const nyitott = () => { try { return new Set(JSON.parse(localStorage.getItem(advKey()) || '[]')); } catch (_) { return new Set(); } };
const mentes = s => { try { localStorage.setItem(advKey(), JSON.stringify([...s])); } catch (_) {} };
/* meddig nyitható: decemberben a mai napig, januárban mind */
const maxNap = () => { const d = new Date(); return d.getMonth() === 11 ? d.getDate() : d.getMonth() === 0 ? 24 : 0; };
/* a mai nap ablaka, ha még nincs kinyitva (különben 0) – a sáv gombja jelzi */
export function maiAblak() { const m = maxNap(), d = new Date(); return d.getMonth() === 11 && m <= 24 && !nyitott().has(m) ? m : 0; }
export function advent() {
  if (document.querySelector('.tema-adv')) return;
  const nyit = nyitott(), max = maxNap(), en = lang() === 'en';
  const el = document.createElement('div'); el.className = 'tema-adv'; el.setAttribute('data-noi18n', ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  // keverten, hogy keresgélni kelljen (minden évben ugyanúgy)
  const sor = [7, 19, 2, 13, 22, 5, 16, 10, 1, 24, 14, 8, 20, 3, 11, 17, 6, 23, 12, 4, 18, 9, 15, 21];
  el.innerHTML = `<div class="tema-adv-in"><button class="tema-adv-x" aria-label="${en ? 'Close' : 'Bezárás'}">✕</button>
    <div class="tema-adv-fej"><span>// HGWS</span><h2>${en ? 'Advent calendar' : 'Adventi naptár'}</h2><p>${en ? 'A new window every day until Christmas.' : 'Minden nap egy új ablak, karácsonyig.'}</p></div>
    <div class="tema-adv-racs">${sor.map(n => { const a = AJTOK[n - 1], o = nyit.has(n), z = n > max;
      return `<button class="tema-ajto${o ? ' nyitva' : ''}${z ? ' zarva' : ''}${n === max && !o ? ' ma' : ''}" data-n="${n}" aria-label="${n}. ${en ? 'door' : 'ablak'}"><span class="hat"><i>${a[0]}</i></span><span class="lap"><b>${n}</b></span></button>`; }).join('')}</div>
    <div class="tema-adv-tart" aria-live="polite"><p class="hint">${en ? 'Open a window!' : 'Nyiss ki egy ablakot!'}</p></div></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('be'));
  const tart = el.querySelector('.tema-adv-tart');
  const mutat = n => { const a = AJTOK[n - 1]; tart.innerHTML = `<div class="tema-adv-uz"><i>${a[0]}</i><div><b>${en ? `${n} December` : `December ${n}.`}</b><p>${esc(en ? a[2] : a[1])}</p>${a[3] ? `<a class="btn goldb sm" href="${a[3]}">${en ? 'Let’s go ›' : 'Gyerünk ›'}</a>` : ''}</div></div>`;
    tart.querySelector('a')?.addEventListener('click', () => zar()); };
  const zar = () => { el.classList.remove('be'); setTimeout(() => el.remove(), 350); removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') zar(); }; addEventListener('keydown', key);
  el.querySelector('.tema-adv-x').onclick = zar; el.onclick = e => { if (e.target === el) zar(); };
  el.querySelector('.tema-adv-racs').onclick = e => {
    const b = e.target.closest('.tema-ajto'); if (!b) return; const n = +b.dataset.n;
    if (n > max) { b.classList.remove('rezeg'); void b.offsetWidth; b.classList.add('rezeg'); tart.innerHTML = `<p class="hint">${en ? `This one opens on ${n} December. 🤫` : `Ez december ${n}-én nyílik. 🤫`}</p>`; return; }
    if (!nyit.has(n)) { nyit.add(n); mentes(nyit); document.querySelectorAll('.tema-naptar.van').forEach(g => { if (n === maxNap()) { g.classList.remove('van'); g.querySelector('small').textContent = en ? 'See the surprises' : 'Nézd meg a meglepetéseket'; } }); document.querySelector('.tema-fa')?.classList.remove('uj'); b.classList.add('nyitva'); b.classList.remove('ma'); csengo(true);
      if (ctx.anim()) { const r = b.getBoundingClientRect(); ctx.puff(r.left + r.width / 2, r.top + r.height / 2, 10); szikra(r.left + r.width / 2, r.top + r.height / 2); } }
    mutat(n);
  };
}
function szikra(x, y) { for (let i = 0; i < 14; i++) { const s = document.createElement('i'); s.className = 'tema-szikra'; const a = Math.random() * 6.283, d = 30 + Math.random() * 50;
  s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--c:${['#ffe29a', '#fff', '#ff9ad5', '#9fdcff'][i % 4]}`; document.body.appendChild(s); setTimeout(() => s.remove(), 1000); } }

/* ================= REPÜLŐ SZÁN (a tartalom mögött, az égen) ================= */
function rensz(x, piros) {
  return `<g transform="translate(${x} 0)"><ellipse cx="18" cy="30" rx="13" ry="6"/><path d="M7 28 L2 19" fill="none" stroke-width="3.4" stroke-linecap="round"/><ellipse cx="0" cy="17" rx="4.6" ry="3.2"/>
    <path d="M1 14 l-2 -6 m1 3 l-3 -1 m4 -2 l2 -5 M3 14 l2 -5 m-1 2 l3 -2" stroke-width="1.2" fill="none"/>
    <path class="lab" d="M10 34 L5 43 M13 35 L16 43 M24 35 L20 43 M27 34 L33 40" fill="none" stroke-width="2" stroke-linecap="round"/><path d="M31 27 l4 -3" fill="none" stroke-width="2" stroke-linecap="round"/>
    ${piros ? '<circle class="orr" cx="-3.8" cy="17.4" r="1.9"/>' : ''}</g>`;
}
const SZAN = `<svg viewBox="-10 0 250 56" aria-hidden="true"><defs><linearGradient id="tszg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#d9a043"/></linearGradient></defs>
  <g fill="url(#tszg)" stroke="url(#tszg)">${rensz(0, 1)}${rensz(40)}${rensz(80)}
  <path d="M32 31 L150 33 M72 31 L150 33 M112 31 L150 33" stroke-width=".9" fill="none" opacity=".75"/>
  <path d="M150 28 h52 q12 0 14 -14 h6 q-2 25 -22 27 h-46 q-8 0 -8 -8 z"/><path d="M144 46 h72 q10 0 12 -9" fill="none" stroke-width="2.2" stroke-linecap="round"/><path d="M160 41 v5 M200 41 v5" stroke-width="2"/>
  <circle cx="186" cy="12" r="5"/><path d="M181 10 q5 -10 13 -3 l3 -4 z"/><path d="M178 26 q8 -12 17 0 z"/><path d="M196 27 q3 -16 14 -10 q4 6 -2 10 z"/></g></svg>`;
function szan() {
  const eg = document.querySelector('#page .hero');
  if (!ok() || !eg || document.querySelector('.tema-szan')) return;
  const el = document.createElement('div'); el.className = 'tema-szan'; el.innerHTML = SZAN + '<span class="nyom"></span>';
  const y = 9 + Math.random() * 14, ir = Math.random() < .5;   // magasság (a hero %-ában) és irány
  el.style.setProperty('--y', y + '%'); if (ir) el.classList.add('balra');
  eg.appendChild(el);
  const nyom = el.querySelector('.nyom'), tm = setInterval(() => { if (!el.isConnected) return clearInterval(tm);
    const p = document.createElement('i'); p.style.cssText = `--d:${(1 + Math.random()).toFixed(2)}s;--s:${(1.5 + Math.random() * 2.5).toFixed(1)}px;--o:${(Math.random() * 10 - 5).toFixed(1)}px`; nyom.appendChild(p); setTimeout(() => p.remove(), 2100); }, 70);
  el.addEventListener('animationend', e => { if (e.target !== el) return; clearInterval(tm); el.remove(); });   // a nyom-szikrák saját animationend-je is idáig buborékol
}

/* ================= KARÁCSONYFA A SAROKBAN (kattintásra: adventi naptár) ================= */
const FA = `<svg viewBox="0 0 64 84" aria-hidden="true"><defs><linearGradient id="tfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fa077"/><stop offset="1" stop-color="#17573c"/></linearGradient></defs>
  <rect x="28" y="66" width="8" height="10" rx="1.5" fill="#6b4226"/>
  <path d="M32 6 L46 28 H38 L52 46 H42 L58 68 H6 L22 46 H12 L26 28 H18 Z" fill="url(#tfg)" stroke="#0f3d29" stroke-width="1"/>
  <path d="M20 31 q12 7 24 -2 M15 50 q17 9 34 -2" stroke="#e8b656" stroke-width="1.3" fill="none" opacity=".85"/>
  <g class="egok">${[[25, 22], [38, 25], [21, 38], [33, 41], [44, 38], [16, 57], [28, 60], [41, 61], [50, 56], [31, 31]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${['#ff5c5c', '#ffd23a', '#6cc6ff', '#ff9ad5', '#5ee08a'][i % 5]}" style="--dl:-${(i * .37).toFixed(2)}s"/>`).join('')}</g>
  <path class="csillag" d="M32 0 l2.4 5 5.4 .6 -4 3.7 1.1 5.3 -4.9 -2.7 -4.9 2.7 1.1 -5.3 -4 -3.7 5.4 -.6 z" fill="#ffe29a"/>
  <rect x="8" y="72" width="13" height="10" rx="1.5" fill="#c62b3c"/><rect x="13.5" y="72" width="2" height="10" fill="#ffe29a"/><rect x="42" y="70" width="15" height="12" rx="1.5" fill="#2f8fe0"/><rect x="48.5" y="70" width="2" height="12" fill="#fff3c4"/><rect x="24" y="76" width="16" height="7" rx="1.5" fill="#e8b656"/></svg>`;
function fa() {
  if (mobile() || document.querySelector('.tema-fa')) return;
  const b = document.createElement('button'); b.className = 'tema-fa'; b.innerHTML = FA; b.title = t('Adventi naptár'); b.setAttribute('aria-label', t('Adventi naptár'));
  if (maxNap() && !nyitott().has(maxNap())) b.classList.add('uj');
  b.onclick = () => { b.classList.remove('rezeg', 'uj'); void b.offsetWidth; b.classList.add('rezeg'); csengo(false); if (ctx.anim()) { const r = b.getBoundingClientRect(); ctx.puff(r.left + r.width / 2, r.top + 8, 6); } setTimeout(advent, 380); };
  document.body.appendChild(b);
}

/* ================= KIKUKUCSKÁLÓ HÓEMBER ================= */
const HOEMBER = `<svg viewBox="0 0 70 80" aria-hidden="true"><circle cx="35" cy="62" r="20" fill="#f4f6fa"/><circle cx="35" cy="30" r="15" fill="#fbfcfe"/>
  <circle cx="30" cy="27" r="1.8" fill="#1b2230"/><circle cx="40" cy="27" r="1.8" fill="#1b2230"/><path d="M35 31 l9 2 -9 1.5 z" fill="#f08a2a"/><path d="M29 36 q6 4 12 0" stroke="#1b2230" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M20 42 h30 l-2 6 h-26 z" fill="#c62b3c"/><path d="M42 44 l4 14 h-5 l-2 -13 z" fill="#c62b3c"/><rect x="22" y="9" width="26" height="4" rx="1" fill="#1b2230"/><rect x="26" y="-6" width="18" height="16" rx="2" fill="#1b2230"/><rect x="26" y="5" width="18" height="3" fill="#c62b3c"/>
  <g class="kar"><path d="M55 52 l13 -12 m-5 4 l2 -6 m-2 6 l6 0" stroke="#6b4226" stroke-width="2.2" stroke-linecap="round" fill="none"/></g></svg>`;
function hoember() {
  if (!ok() || mobile() || document.querySelector('.tema-hoember') || document.querySelector('.tema-adv')) return;
  const el = document.createElement('div'); el.className = 'tema-hoember'; el.innerHTML = HOEMBER;
  el.style.left = `calc(var(--side, 0px) + ${8 + Math.random() * 30}vw)`; document.body.appendChild(el);
  el.addEventListener('animationend', e => { if (e.animationName === 'tema-kuk') el.remove(); });
}

/* ================= HOLD ÉS SARKI FÉNY A HERO-BAN ================= */
function holdfeny() { const h = document.querySelector('#page .hero'); if (!h || h.querySelector('.tema-hold')) return;
  const m = document.createElement('div'); m.className = 'tema-hold'; m.setAttribute('aria-hidden', 'true'); m.innerHTML = '<i></i>';
  const a = document.createElement('div'); a.className = 'tema-sarki'; a.setAttribute('aria-hidden', 'true'); a.innerHTML = '<i></i><i></i><i></i>';
  h.prepend(a); h.prepend(m); }

/* ================= HAVAS LOGÓ, SAPKA A CSENGŐN ================= */
function havasLogo() { for (const l of document.querySelectorAll('.alogo > span:not([class*="tema-"]),.tlogo > span:not([class*="tema-"])')) if (!l.classList.contains('tema-havas')) l.classList.add('tema-havas');
  const bell = document.querySelector('#bellBtn'); if (bell && !bell.querySelector('.tema-sapka-kicsi')) { const s = document.createElement('span'); s.className = 'tema-sapka-kicsi'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 30 26"><path d="M3 21 C6 9 13 2 22 4 C25 5 27 9 26 13 C24 10 21 9 19 10 C15 12 13 17 13 21 Z" fill="#c62b3c"/><rect x="1" y="19.5" width="15" height="5" rx="2.5" fill="#f4f1ea"/><circle cx="26.5" cy="14.5" r="3" fill="#fff"/></svg>'; bell.appendChild(s); } }

/* ================= KATTINTÁSRA PÁR HÓPEHELY ================= */
function katt(e) { if (!ok() || e.button !== 0) return; if (e.target.closest?.('input,textarea,select,[contenteditable="true"],.vp,iframe,.tema-adv')) return;
  for (let i = 0; i < 5; i++) { const p = document.createElement('i'); p.className = 'tema-katt'; const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, d = 14 + Math.random() * 22;
    p.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d + 18}px`; p.textContent = '❄'; document.body.appendChild(p); setTimeout(() => p.remove(), 900); } }

/* ================= SZILVESZTER: visszaszámláló + tűzijáték ================= */
let tuzOn = false;
function tuzijatek(mp) {
  if (tuzOn || !ctx.anim()) return; tuzOn = true;
  const c = document.createElement('canvas'); c.className = 'tema-tuz'; document.body.appendChild(c); const x = c.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 1.5); let W, H; const size = () => { W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; }; size(); addEventListener('resize', size);
  const rak = [], rs = []; const vege = performance.now() + mp * 1000; let utolso = 0, raf;
  const COLS = ['255,210,90', '255,120,140', '120,200,255', '160,255,170', '255,255,255', '200,150,255'];
  (function f(now) { raf = requestAnimationFrame(f);
    if (now < vege && now - utolso > (mobile() ? 900 : 520) && !ctx.paused()) { utolso = now; rak.push({ x: W * (.15 + Math.random() * .7), y: H, vy: -(H / 60) * (.9 + Math.random() * .35), ty: H * (.15 + Math.random() * .3), c: COLS[Math.floor(Math.random() * COLS.length)] }); }
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
    for (let i = rak.length - 1; i >= 0; i--) { const r = rak[i]; r.y += r.vy; r.vy *= .985; x.fillStyle = `rgba(${r.c},.9)`; x.fillRect(r.x, r.y, 2 * dpr, 6 * dpr);
      if (r.y <= r.ty) { rak.splice(i, 1); const n = mobile() ? 40 : 70; for (let k = 0; k < n; k++) { const a = k / n * 6.283, s = (1.5 + Math.random() * 2.5) * dpr; rs.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, c: r.c }); } } }
    for (let i = rs.length - 1; i >= 0; i--) { const p = rs[i]; p.x += p.vx; p.y += p.vy; p.vy += .04 * dpr; p.vx *= .985; p.vy *= .985; p.l -= .012;
      if (p.l <= 0) { rs.splice(i, 1); continue; } x.fillStyle = `rgba(${p.c},${p.l})`; x.beginPath(); x.arc(p.x, p.y, 1.6 * dpr, 0, 6.283); x.fill(); }
    if (now > vege && !rak.length && !rs.length) { cancelAnimationFrame(raf); removeEventListener('resize', size); c.remove(); tuzOn = false; } })(performance.now());
  unhook.push(() => { cancelAnimationFrame(raf); c.remove(); tuzOn = false; });
}
function szilveszter() {
  const d = new Date(), m = d.getMonth(), nap = d.getDate();
  // január 1-jén az első látogatáskor egy rövid tűzijáték
  if (m === 0 && nap === 1) { try { if (!sessionStorage.getItem('hgws_ujev')) { sessionStorage.setItem('hgws_ujev', '1'); later(() => tuzijatek(8), 1500); } } catch (_) {} return; }
  if (!(m === 11 && nap === 31)) return;
  const ejfel = new Date(d.getFullYear() + 1, 0, 1).getTime();
  every(() => { const hatra = Math.ceil((ejfel - Date.now()) / 1000);
    if (hatra <= 10 && hatra > 0 && !document.querySelector('.tema-szamlalo')) { const s = document.createElement('div'); s.className = 'tema-szamlalo'; s.setAttribute('aria-live', 'assertive'); document.body.appendChild(s); }
    const s = document.querySelector('.tema-szamlalo'); if (s && hatra > 0) { s.innerHTML = `<span>${hatra}</span>`; }
    if (hatra <= 0 && s) { s.innerHTML = `<b>${esc(t('Boldog új évet!'))}</b>`; setTimeout(() => s.remove(), 6000); tuzijatek(60); csengo(true); } }, 1000);
}

/* ================= API ================= */
export function start(c) {
  ctx = c;
  diszit();
  document.addEventListener('click', katt, { passive: true }); unhook.push(() => document.removeEventListener('click', katt));
  // a szán: először fél perc múlva, utána 6–9 percenként; a hóember 4–6 percenként
  later(szan, 25e3); every(() => { if (Math.random() < .5) szan(); }, 3.5 * 60e3);
  later(hoember, 70e3); every(() => { if (Math.random() < .55) hoember(); }, 4 * 60e3);
  szilveszter();
}
export function diszit() { if (!ctx) return; fa(); holdfeny(); havasLogo(); }
export function stop() {
  timers.forEach(id => { clearTimeout(id); clearInterval(id); }); timers.length = 0; unhook.forEach(f => f()); unhook.length = 0;
  document.querySelectorAll('.tema-adv,.tema-szan,.tema-fa,.tema-hoember,.tema-hold,.tema-sarki,.tema-sapka-kicsi,.tema-katt,.tema-szikra,.tema-tuz,.tema-szamlalo').forEach(e => e.remove());
  document.querySelectorAll('.tema-havas').forEach(e => e.classList.remove('tema-havas')); ctx = null;
}
/* teszteléshez / konzolból: HGWS_TEMA.szan(), .hoember(), .tuzijatek(10), .advent() */
globalThis.HGWS_TEMA = { szan, hoember, tuzijatek, advent };
