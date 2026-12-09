// Mellékküldetések GTA-mintára: megbízók saját küldetéssorral, járműves munkák (mentő, tűzoltó, busz, járőr, lángosfutár),
// locsolórohamok, további utcai versenyek és elrejtett arany csaptelepek. A fő történet a missions.js-ben, a régi mellékmunkák a jobs.js-ben vannak.
import * as THREE from 'three';
import * as W from './world.js?v=202612092326';
import { gardens } from './missions.js?v=202612092326';

const yOf = (x, z) => W.groundY(x, z), rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const say = (who, txt, p, dur = 4.6, dx = 6, dz = 5) => ({ from: [p.x + dx, yOf(p.x, p.z) + 2.1, p.z + dz], look: [p.x, yOf(p.x, p.z) + 1.6, p.z], dur, say: [who, txt] });
/* véletlen kereszteződés a megadott távolságsávban (nem autópálya, nem a folyó) */
function node(from, dmin, dmax) { const L = [...W.NODES.values()]; for (let k = 0; k < 120; k++) { const n = pick(L), d = Math.hypot(n.x - from.x, n.z - from.z); if (!n.hw && d > dmin && d < dmax && W.district(n.x + 1, n.z + 1) !== 'folyo') return n; } return W.nearestNode(from.x, from.z); }

export const CONTACTS = [
  { id: 'feri', n: 'Feri bácsi', icon: 'F', look: 'feri', x: 110.2, z: 610.2, need: 2 },
  { id: 'dzsoni', n: 'Dzsoni, a szerelő', icon: 'D', look: { ch: 'punk', shirt: 0x2c3440, pants: 0x1b1b1f, hair: 0xc0392b }, x: 310.2, z: -389.8, need: 3 },
  { id: 'kovacs', n: 'Kovács őrnagy', icon: 'K', look: 'cop', x: -389.8, z: -89.8, need: 4 }
];
/* állomások, ahol a munkához való jármű parkol (az út szélén, a parkolósávban) */
export const DEPOTS = [
  { id: 'mento', veh: 'mento', n: 'Mentőállomás', icon: '+', x: -150, z: 205.85, yaw: Math.PI / 2 },
  { id: 'tuzolto', veh: 'tuzolto', n: 'Tűzoltóság', icon: 'T', x: 250, z: -205.85, yaw: Math.PI / 2 },
  { id: 'busz', veh: 'ikarus', n: 'Buszvégállomás', icon: 'B', x: 40, z: 105.85, yaw: Math.PI / 2 },
  { id: 'jaror', veh: 'vizugy', n: 'Kovács őrnagy járőrautója', icon: 'J', x: -394.15, z: -130, yaw: 0, need: 'kovacs' },
  { id: 'langos', veh: 'babetta', n: 'Lángosos (futármunka)', icon: 'L', x: -30, z: -107.4, yaw: Math.PI / 2 }
];
export const RAMPAGES = [[-189.8, -189.8, 1], [210.2, 210.2, 2], [-489.8, 110.2, 4], [510.2, -89.8, 5], [10.2, 689.8, 3], [589.8, 289.8, 5]].map(([x, z, w], i) => ({ id: i, x, z, w }));
export const RACES2 = [
  { id: 'panel', n: 'Panel GP', x: -640, z: -100, pts: [[-640, -100], [-400, -100], [-400, 200], [-700, 200], [-700, -100], [-640, -100]], cars: ['kupe', 'izom', 'sport2'], pay: 4000 },
  { id: 'kert', n: 'Kertvárosi kör', x: -340, z: 600, pts: [[-340, 600], [200, 600], [200, 700], [-400, 700], [-400, 600], [-340, 600]], cars: ['sport2', 'sport3', 'izom2'], pay: 5000 }
];
/* húsz elrejtett arany csaptelep: járdasarkok városszerte, plusz a szökőkút és a HGWS helipadja */
export const GOLD = [[-700, -700], [-500, -300], [-300, -600], [-100, -400], [100, -700], [300, -300], [600, -600], [700, -200], [500, 100], [700, 300], [300, 300], [100, 200], [-100, 100], [-300, 300], [-600, 200], [-700, 600], [-400, 700], [0, 600], [300, 700], [600, 600]]
  .map(([x, z], i) => ({ id: i, x: x + (i % 2 ? 10.2 : -10.2), z: z + (i % 3 ? -10.2 : 10.2) }));
GOLD[11] = { id: 11, x: -50, z: -55 }; GOLD[12] = { id: 12, x: 178, z: 62, roof: 1 };

export function createSide(ctx) {
  const S = ctx.save, mk = ctx.markers, pl = () => ctx.player, pos = () => pl().veh ? pl().veh.pos : pl().pos;
  const fresh = () => { S.side ||= {}; S.ramp ||= {}; S.gold ||= {}; S.races2 ||= {}; }; fresh();
  const jelol = (M, list) => list.forEach(a => M.marks.push(M.mark({ ent: a, x: a.pos.x, z: a.pos.z, kind: 'enemy', beam: false })));
  const torol = M => { M.marks.forEach(m => mk.remove(m)); M.marks.length = 0; };
  const goon = (M, x, z, o = {}) => M.actor({ x, z, look: 'goon', team: 'goon', ai: 'hunt', hp: 60, range: 36, ...o });
  const megallt = b => b.wrecked || b.hp <= b.maxHp * .35 || b.sink > .3;

  /* ------------------------------------------------ megbízók küldetései ------------------------------------------------ */
  const F = CONTACTS[0], D = CONTACTS[1], K = CONTACTS[2];
  const LIST = {
    feri: [
      { n: 'Paradicsomtolvajok', reward: 2000, async run(M, c) {
          await M.cut([say('Feri bácsi', 'Gergely fiam! Szilárd suhancai éjjelente a paradicsomot lopják a kertekből. Három kertben most is ott garázdálkodnak!', F),
            say('Feri bácsi', 'Áztasd el őket, de a paprikára vigyázz. Az idén szépen hozott.', F, 4, -6, 4)]);
          c.weapons.give(1, 90); const g = gardens(3, F);
          for (const [i, p] of g.entries()) { await M.goto(p.x, p.z, 16, `Menj a ${i + 1}. kerthez!`); const th = [goon(M, p.x - 4, p.z + 3, { hp: 45 }), goon(M, p.x + 4, p.z - 3, { hp: 45, weapon: i === 2 ? 4 : 1 })]; jelol(M, th); await M.kill(th, `Áztasd el a tolvajokat! (${i + 1}/3 kert)`); torol(M); }
          await M.goto(F.x, F.z, 5, 'Menj vissza Feri bácsihoz!');
          await M.cut([say('Feri bácsi', 'Így kell ezt! Estére lecsó lesz, neked is jut.', F, 3.6)]); } },
      { n: 'Trágya a piacra', reward: 2500, async run(M, c) {
          await M.cut([say('Feri bácsi', 'Megrakták az IFA-t príma érett trágyával, a piacon már várják. Csak a sofőröm… hát ő megint a kocsmában ragadt.', F),
            say('Feri bácsi', 'Vidd el a Városháza mögé, de finoman! Ha összetöröd, az egész város megtudja, mit szállítasz.', F, 4.6, -6, 4)]);
          const t = M.vehicle('ifa', 105.85, 640, 0, { color: 0 }); await M.enter(t, 'Szállj be Feri bácsi IFA-jába!');
          M.watch(() => t.wrecked ? 'Az IFA tönkrement' : t.hp < t.maxHp * .5 ? 'Leborult a rakomány' : null);
          M.timer(190); await M.goto(-250, -196.5, 9, 'Vidd a trágyát a piacra – óvatosan, ne törd össze!', { veh: t, slow: true });
          const pay = Math.round(M.deadline * 12); M.noTimer(); if (pay > 0) { c.money(pay, 'Időbónusz'); c.ui.toast(`Időbónusz: ${pay.toLocaleString('hu')} Ft`); } c.exitVehicle(true); } },
      { n: 'Nyugdíjas-expressz', reward: 3500, async run(M, c) {
          await M.cut([say('Feri bácsi', 'A nyugdíjasklub kirándulni megy, de a buszsofőr beteget jelentett. Te úgyis mindent elvezetsz, nem?', F),
            say('Feri bácsi', 'Öt megálló a Kertvárosban. Aki lemarad, az a polgármesternek ír levelet. Mind ír.', F, 4.4, -6, 4)]);
          const b = M.vehicle('ikarus', 105.85, 665, 0); await M.enter(b, 'Szállj be az Ikarusba!'); M.watch(() => b.wrecked ? 'A busz tönkrement' : c.player.veh !== b && c.missions.cur?.text?.startsWith('Megálló') ? 'Otthagytad a buszt' : null);
          const st = [[-88, 603.5], [-103.5, 688], [-288, 703.5], [-303.5, 612], [112, 603.5]]; M.timer(260);
          for (const [i, [x, z]] of st.entries()) { await M.goto(x, z, 9, `Megálló ${i + 1}/5: állj meg a jelölőnél!`, { veh: b, slow: true }); c.audio.blip(); c.ui.toast(i < 4 ? 'Utasok fel- és leszálltak' : 'Végállomás!'); await M.sleep(1.6); }
          M.noTimer(); c.exitVehicle(true); }, after(c) { c.ui.toast('Feri bácsi minden kérését teljesítetted. A Buszvégállomáson bármikor vezethetsz buszt.'); } }
    ],
    dzsoni: [
      { n: 'Kölcsönvett Aquila', reward: 3000, async run(M, c) {
          await M.cut([say('Dzsoni', 'Te vagy a Halász? Egy ügyfelem Aquila R-t rendelt. Véletlenül épp áll egy az Avasi villánál. Őrzik, de hát… te locsolsz, nem?', D),
            say('Dzsoni', 'Hozd el a műhelybe. Minden karcolást levonok.', D, 3.8, -6, 4)]);
          c.weapons.give(1, 90); const car = M.vehicle('sport3', 605.85, -640, 0, { color: 0 });
          await M.goto(606, -640, 34, 'Menj az Avasi villához – ott parkol az Aquila R!'); const g = [goon(M, 613, -636), goon(M, 598, -650), goon(M, 610, -654, { weapon: 4 })]; jelol(M, g);
          await M.enter(car, 'Szerezd meg az Aquila R-t!'); torol(M); M.watch(() => car.wrecked ? 'Az autó tönkrement' : null); c.wanted.set(2);
          await M.loseWanted('Rázd le a vízügyeseket!'); await M.goto(350, -362, 6, 'Vidd az autót Dzsoni műhelyébe!', { veh: car, slow: true });
          const k = Math.max(0, car.hp / car.maxHp), levon = Math.round((1 - k) * 2000); if (levon > 50) { c.money(-levon, 'Dzsoni: karcolások'); c.ui.toast(`Dzsoni levont a karcolásokért: ${levon.toLocaleString('hu')} Ft`); } c.exitVehicle(true); } },
      { n: 'Próbakör', reward: 3500, async run(M, c) {
          await M.cut([say('Dzsoni', 'Felhúztam egy Bivalyt egy versenyzőnek. Valakinek be kell járatnia, mielőtt átadom. Egy kör a belváros és az ipari zóna körül.', D),
            say('Dzsoni', 'Két perc öt másodperc. Ha lassabb vagy, az ügyfél nem fizet. Ha összetöröd, te fizetsz.', D, 4.4, -6, 4)]);
          const car = M.vehicle('izom2', 294.15, -372, Math.PI, { color: 1 }); car.tune.eng = 2; car.tune.grip = 2; await M.enter(car, 'Szállj be a felhúzott Bivalyba!'); M.watch(() => car.wrecked ? 'A Bivaly tönkrement' : null);
          const cp = [[300, -300], [300, -100], [500, -100], [500, 100], [300, 100], [100, 100], [100, -100], [100, -300], [300, -300], [338, -362]].map(([x, z]) => ({ x, z, r: 11 }));
          M.timer(125); await M.checkpoints(cp, 'Próbakör: hajts át az ellenőrzőpontokon'); const pay = Math.round(M.deadline * 40); M.noTimer(); if (pay > 0) { c.money(pay, 'Időbónusz'); c.ui.toast(`Időbónusz: ${pay.toLocaleString('hu')} Ft`); } c.exitVehicle(true); } },
      { n: 'Roncsderbi', reward: 5000, async run(M, c) {
          await M.cut([say('Dzsoni', 'Három rivális műhely az ipari zónában az én ügyfeleimet csábítja. Kölcsönadom az Óriáskerekűt. Tudod, mire való.', D),
            say('Dzsoni', 'Törd össze mindhárom kocsijukat. A gumikat utána hozd vissza, ha maradt.', D, 4, -6, 4)]);
          const mt = M.vehicle('monster', 505.85, 30, 0, { color: 1 }); mt.maxHp = mt.hp = 2600; await M.enter(mt, 'Menj az ipari zónába, és szállj be az Óriáskerekűbe!'); M.watch(() => mt.wrecked ? 'Az Óriáskerekű tönkrement' : null);
          const rv = [['izom', 520, 103.5], ['kupe', 580, 196.5], ['uaz', 596.5, 120]].map(([id, x, z], i) => { const b = M.vehicle(id, x, z, i * 2, { color: i + 1 }); b.driver = { npc: 1 }; b.ai = { mode: 'ram' }; M.marks.push(M.mark({ ent: b, x, z, kind: 'enemy', beam: false })); return b; });
          await M.wait(() => { rv.forEach(b => { if (megallt(b) && b.ai) { b.ai = null; b.driver = null; c.ui.toast(`Kiütve: ${rv.filter(megallt).length}/3`); } }); return rv.every(megallt); }, 'Törd össze a három rivális autót!'); torol(M); c.exitVehicle(true); },
        after(c) { c.ui.toast('Dzsoni minden munkáját elvégezted. A szervizekben mostantól 20% kedvezményt kapsz.'); } }
    ],
    kovacs: [
      { n: 'Falfirkászok', reward: 2500, async run(M, c) {
          await M.cut([say('Kovács őrnagy', 'Halász. Nem hivatalosan beszélünk. Szilárd fizetett suhancai „SZILÁRD VÍZ = JÓ VÍZ" feliratokkal fújják tele a paneleket.', K),
            say('Kovács őrnagy', 'Nekem jegyzőkönyv kell hozzá. Neked elég egy vízpisztoly. Öt van belőlük, három perc múlva szétszélednek.', K, 4.8, -6, 4)]);
          c.weapons.give(1, 120); const v = [[-489.8, -89.8], [-510.2, 10.2], [-589.8, -110.2], [-410.2, 110.2], [-610.2, 89.8]].map(([x, z]) => M.actor({ x, z, look: { ch: 'kapucnis', shirt: 0x3a3a3a, pants: 0x1b1b1f }, team: 'goon', ai: 'flee', hp: 30, speed: 3.6 })); jelol(M, v);
          M.timer(180); await M.wait(() => { const n = v.filter(a => a.hp <= 0).length; c.ui.objective(`Áztasd el a falfirkászokat! (${n}/5)`); return n === 5; }, 'Áztasd el a falfirkászokat!'); M.noTimer(); torol(M); } },
      { n: 'Vízcsempészek', reward: 4000, async run(M, c) {
          await M.cut([say('Kovács őrnagy', 'Két Barkas indul Szilárd lerakatai felé, tele vámolatlan ásványvízzel. Szilárd így mossa tisztára a pénzét. Szó szerint.', K),
            say('Kovács őrnagy', 'Vidd a szolgálati kocsimat. Ha bármelyik célba ér a rakománnyal, nem ismerjük egymást.', K, 4.2, -6, 4)]);
          const pc = M.vehicle('vizugy', -394.15, -70, 0); await M.enter(pc, 'Szállj be Kovács őrnagy járőrautójába!'); pc.siren = true;
          for (const [i, [x, z, tx, tz]] of [[-396.5, -170, 650, 250], [0, 0, 600, -600]].entries()) { const s = i ? { x: pc.pos.x - Math.sin(pc.yaw) * 60, z: pc.pos.z - Math.cos(pc.yaw) * 60 } : { x, z }, n = i ? W.nearestNode(s.x, s.z) : null;
            const b = M.vehicle('barkas', n ? n.x + 3.5 : s.x, n ? n.z + 16 : s.z, 0, { color: i }); b.driver = { npc: 1 }; b.maxHp = b.hp = 700; b.ai = { mode: 'flee', tx, tz, path: [] }; if (i) c.ui.toast('A második Barkas most indul el előtted!');
            M.watch(() => b.ai && Math.hypot(b.pos.x - tx, b.pos.z - tz) < 40 ? 'A Barkas célba ért a rakománnyal' : null);
            await M.stopCar(b, `Állítsd meg a csempészek Barkasát (${i + 1}/2) – lökd, áztasd!`); b.ai = null; b.driver = null; c.ui.toast(`Megállítva: ${i + 1}/2`); } } },
      { n: 'Razzia a csónakháznál', reward: 6000, async run(M, c) {
          await M.cut([say('Kovács őrnagy', 'Megvan Szilárd elosztója: a Sajó-parti csónakház. Hivatalosan nem mehetek be parancs nélkül. Te viszont civil vagy.', K),
            say('Kovács őrnagy', 'Sokan lesznek. Vidd az öntözőpuskát, és ne hagyd, hogy a főnökük meglógjon.', K, 4.4, -6, 4)]);
          c.weapons.give(4, 60); c.weapons.give(1, 120); const B = { x: -350, z: 548 }; await M.goto(B.x, B.z, 30, 'Menj a Sajó-parti csónakházhoz!');
          const w1 = [[-362, 540], [-340, 538], [-352, 560], [-330, 556], [-372, 556]].map(([x, z]) => goon(M, x, z)); jelol(M, w1); await M.kill(w1, 'Áztasd el az őröket!'); torol(M);
          const w2 = [[-320, 540], [-380, 540], [-350, 572], [-338, 566]].map(([x, z], i) => goon(M, x, z, { hp: 80, weapon: i < 2 ? 4 : 1 })); jelol(M, w2); await M.kill(w2, 'Erősítés – áztasd el őket is!'); torol(M);
          const car = M.vehicle('izom', -296.5, 520, 0, { color: 2 }); car.driver = { npc: 1 }; car.ai = { mode: 'flee', tx: 650, tz: 250, path: [] }; c.ui.toast('A főnökük egy Bivallyal menekül!');
          M.watch(() => Math.hypot(car.pos.x - 650, car.pos.z - 250) < 40 ? 'A főnök elérte Szilárd raktárát' : null); await M.stopCar(car, 'Állítsd meg a menekülő Bivalyt!'); car.ai = null; car.driver = null; },
        after(c) { c.weapons.give(5, 400); c.ui.toast('Kovács őrnagy hálája: vízágyú-töltet, és a panelnegyedben mostantól vár rád egy járőrautó.'); } }
    ]
  };
  for (const ct of CONTACTS) LIST[ct.id].forEach((m, i) => { m.sub = ct.n; const af = m.after; m.after = c => { S.side[ct.id] = Math.max(S.side[ct.id] || 0, i + 1); c.stat('side'); af?.(c); }; });
  const kov = ct => { const i = S.side[ct.id] || 0; return S.mission >= ct.need && i < LIST[ct.id].length ? LIST[ct.id][i] : null; };

  /* ------------------------------------------------ járműves munkák ------------------------------------------------ */
  const muszak = (M, c, v, mit, n) => M.watch(() => v.wrecked ? `${mit} tönkrement` : c.player.veh !== v ? (M.done(n() ? `${n()} teljesítve` : 'Kiszálltál'), null) : null);
  const KORHAZ = { x: -150, z: 196.5 };
  const JOBS = {
    mento: v => ({ n: 'Mentőzés', sub: 'Járműves munka', async run(M, c) { let n = 0; muszak(M, c, v, 'A mentő', () => n); v.siren = true;
        for (;;) { const nd = node(v.pos, 120, 420), p = { x: nd.x + 10.2, z: nd.z + 10.2 }, b = M.actor({ x: p.x, z: p.z, look: {}, anim: 'wave' }); b.face = 1;
          M.timer(26 + dist(p, v.pos) / 8 + dist(p, KORHAZ) / 9); await M.goto(p.x, p.z, 9, `Vedd fel a beteget! (${n + 1}. riasztás)`, { veh: v, slow: true }); c.actors.remove(b);
          await M.goto(KORHAZ.x, KORHAZ.z, 9, 'Vidd a beteget a kórházhoz!', { veh: v, slow: true }); const pay = 400 + n * 150 + Math.round(M.deadline * 10); M.noTimer(); c.money(pay, 'Mentőzés'); n++; c.stat('saved'); c.ui.toast(`Megmentve: ${n} · +${pay.toLocaleString('hu')} Ft`); } } }),
    tuzolto: v => ({ n: 'Tűzoltás', sub: 'Járműves munka', async run(M, c) { let n = 0; muszak(M, c, v, 'A tűzoltóautó', () => n); v.siren = true;
        for (;;) { const nd = node(v.pos, 110, 380), x = nd.x + (rnd() < .5 ? 3.5 : -3.5), z = nd.z + 30, w = M.vehicle(pick(['lada', 'trabant', 'volga', 'yugo', 'barkas']), x, z, rnd() * 6, { color: Math.floor(rnd() * 5) }); w.hp = 0; w.wrecked = true; w.burnT = 0; w.locked = 1;
          const ego = () => { if (w.burnT > 20) w.burnT = 0; if (rnd() < .7) c.fx.fire(w.pos.x + (rnd() - .5) * 2, w.pos.y + 1 + rnd(), w.pos.z + (rnd() - .5) * 2, 2.2); return null; }; M.watch(ego);   // a roncs az oltásig lángol
          M.timer(40 + dist(w.pos, v.pos) / 7); await M.goto(x, z, 22, `Siess a tűzhöz! (${n + 1}. riasztás)`, { veh: v });
          await M.spray([{ x: w.pos.x, z: w.pos.z, r: 9 }], 'Oltsd el a tüzet – bal egérgomb a vízágyú!', 60); w.burnT = 99; M.watches.splice(M.watches.indexOf(ego), 1); const pay = 500 + n * 200 + Math.round(M.deadline * 12); M.noTimer(); c.money(pay, 'Tűzoltás'); n++; c.stat('fires'); c.ui.toast(`Eloltva: ${n} · +${pay.toLocaleString('hu')} Ft`); } } }),
    ikarus: v => ({ n: 'Buszvezetés', sub: 'Járműves munka', async run(M, c) { let n = 0, prev = W.nearestNode(v.pos.x, v.pos.z); muszak(M, c, v, 'A busz', () => n);
        for (;;) { const o = prev.n.filter(m => !m.hw && W.district(m.x + 1, m.z + 1) !== 'folyo'), nd = o.length ? pick(o.length > 1 ? o.filter(m => m !== M.data.last) : o) || pick(o) : node(v.pos, 90, 250); M.data.last = prev; prev = nd;
          M.timer(22 + dist(nd, v.pos) / 6); await M.goto(nd.x + 12, nd.z + 3.5, 10, `Következő megálló (${n + 1}.) – állj meg a jelölőnél!`, { veh: v, slow: true }); const pay = 180 + Math.round(M.deadline * 8); M.noTimer(); c.money(pay, 'Buszvezetés'); c.audio.blip(); n++; c.stat('stops'); c.ui.toast(`Megálló ${n} · +${pay.toLocaleString('hu')} Ft`); await M.sleep(1.2); } } }),
    jaror: v => ({ n: 'Önkéntes járőr', sub: 'Járműves munka', async run(M, c) { let n = 0; muszak(M, c, v, 'A járőrautó', () => n); v.siren = true;
        for (;;) { const a = node(v.pos, 110, 260), t = node(a, 500, 1400), b = M.vehicle(pick(['lada', 'volga', 'kupe', 'izom', 'uaz', 'barkas', 'niva']), a.x + 3.5, a.z + 20, 0, { color: Math.floor(rnd() * 5) }); b.driver = { npc: 1 }; b.ai = { mode: 'flee', tx: t.x, tz: t.z, path: [] }; b.maxHp = b.hp = 700 + n * 120;
          c.ui.toast(['Vízlopás', 'Illegális medencetöltés', 'Csapszerelvény-csempészet', 'Kerti törpe-rablás'][n % 4] + ' – a gyanúsított menekül!'); M.timer(100);
          await M.stopCar(b, `Állítsd meg a gyanúsítottat! (${n + 1}. eset)`); b.ai = null; b.driver = null; const pay = 600 + n * 250 + Math.round(M.deadline * 6); M.noTimer(); c.money(pay, 'Önkéntes járőr'); n++; c.stat('busts'); c.ui.toast(`Elfogva: ${n} · +${pay.toLocaleString('hu')} Ft`); await M.sleep(2); } } }),
    langos: v => ({ n: 'Lángosfutár', sub: 'Járműves munka', async run(M, c) { let n = 0, kor = 0; muszak(M, c, v, 'A moped', () => n);
        for (;;) { const db = Math.min(6, 3 + kor), cim = []; let from = v.pos; for (let i = 0; i < db; i++) { const nd = node(from, 90, 260); cim.push({ x: nd.x + (rnd() < .5 ? 10.2 : -10.2), z: nd.z + (rnd() < .5 ? 10.2 : -10.2) }); from = nd; }
          let ut = dist(cim[0], v.pos); for (let i = 1; i < db; i++) ut += dist(cim[i], cim[i - 1]); M.timer(20 + ut / 6.5);
          for (const [i, p] of cim.entries()) { await M.goto(p.x, p.z, 7, `Vidd ki a lángost! (${i + 1}/${db})`, { veh: v, slow: true }); c.audio.blip(); n++; c.stat('langos'); }
          const pay = db * 220 + Math.round(M.deadline * 14); M.noTimer(); c.money(pay, 'Lángosfutár'); c.ui.toast(`Kör kész · +${pay.toLocaleString('hu')} Ft · a következő körben több cím lesz`); kor++; await M.sleep(1.5); } } })
  };
  const jobOf = v => v.id === 'mento' ? ['Mentőzés', JOBS.mento] : v.id === 'tuzolto' ? ['Tűzoltás', JOBS.tuzolto] : v.id === 'ikarus' ? ['Buszvezetés', JOBS.ikarus] : v.J.cop && v.kind === 'car' && !v.J.armored ? ['Önkéntes járőr', JOBS.jaror] : v.kind === 'bike' ? ['Lángosfutár', JOBS.langos] : null;

  /* ------------------------------------------------ locsolóroham ------------------------------------------------ */
  const WN = ['', 'vízpisztollyal', 'locsolótömlővel', 'vízbombával', 'öntözőpuskával', 'vízágyúval'];
  const ramp = R => ({ n: 'Locsolóroham', sub: `Áztass el 12 verőembert ${WN[R.w]}, két perc alatt`, reward: S.ramp[R.id] ? 500 : 2500, async run(M, c) {
      c.weapons.give(R.w, R.w === 3 ? 20 : R.w === 4 ? 80 : 600); c.weapons.select?.(R.w); const g = [];
      for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, d = 14 + rnd() * 24; g.push(goon(M, R.x + Math.cos(a) * d, R.z + Math.sin(a) * d, { hp: 40, range: 60, weapon: i % 3 ? 0 : 1 })); } jelol(M, g);
      M.timer(120); await M.wait(() => { const n = g.filter(a => a.hp <= 0).length; c.ui.objective(`Locsolóroham: ${n}/12`); return n === 12; }, 'Locsolóroham!'); M.noTimer(); torol(M); },
    after(c) { if (!S.ramp[R.id]) { S.ramp[R.id] = 1; c.stat('ramp'); } } });

  /* ------------------------------------------------ versenyek ------------------------------------------------ */
  const race = R => ({ n: R.n, sub: 'Utcai verseny', async run(M, c) { const pv = c.player.veh, pts = R.pts.map(([x, z]) => ({ x, z: z + 3.5, r: 11 }));
      const rv = R.cars.map((id, i) => { const b = M.vehicle(id, R.x - 14 - i * 9, R.z - 3.5 + (i % 2) * 7, -Math.PI / 2, { color: i + 1 }); b.driver = { npc: 1 }; b.ai = { mode: 'race', i: 0, pts, done: 0 }; return b; });
      pv.pos.set(R.x - 44, pv.pos.y, R.z + 3.5); pv.yaw = -Math.PI / 2; pv.vel.set(0, 0, 0);
      await M.cut([{ from: [R.x + 6, yOf(R.x, R.z) + 5, R.z + 16], look: [R.x - 24, yOf(R.x, R.z) + 1, R.z], dur: 2.6, say: ['', '3… 2… 1… RAJT!'] }]);
      await M.checkpoints(pts.slice(1), `${R.n}: érj elsőként a célba!`); const hely = 1 + rv.filter(b => b.ai.done).length, pay = [0, R.pay, Math.round(R.pay * .4), Math.round(R.pay * .15), 0][hely];
      c.ui.toast(`${hely}. hely!`); if (pay) c.money(pay, R.n); if (hely === 1) { c.stat('races'); S.races2[R.id] = 1; } } });

  /* ------------------------------------------------ arany csaptelepek ------------------------------------------------ */
  const gG = new THREE.TorusKnotGeometry(.26, .09, 48, 8), gM = new THREE.MeshStandardMaterial({ color: 0xffc83a, emissive: 0xffa020, emissiveIntensity: .9, metalness: .9, roughness: .25 }), gMesh = new Map();
  function arany(p, t) { for (const g of GOLD) { if (S.gold[g.id]) { const m = gMesh.get(g.id); if (m) { ctx.scene.remove(m); gMesh.delete(g.id); } continue; } const d = Math.hypot(g.x - p.x, g.z - p.z); let m = gMesh.get(g.id);
      if (d < 150 && !m) { m = new THREE.Mesh(gG, gM); g.y ??= (g.roof ? W.surfaceY(g.x, g.z, 60, 0) : yOf(g.x, g.z)) + 1.1; m.position.set(g.x, g.y, g.z); ctx.scene.add(m); gMesh.set(g.id, m); } else if (d > 190 && m) { ctx.scene.remove(m); gMesh.delete(g.id); m = null; }
      if (m) { m.rotation.y = t * 2; m.position.y = g.y + Math.sin(t * 2.4 + g.id) * .15; if (d < 1.6 && !pl().veh && Math.abs(pl().pos.y + 1 - g.y) < 2.5) { S.gold[g.id] = 1; const n = Object.keys(S.gold).length; ctx.money(500, 'Arany csaptelep'); ctx.stat('gold'); ctx.audio.pass?.();
          ctx.ui.banner('ARANY CSAPTELEP', `${n}/${GOLD.length} megvan · +500 Ft`); if (n === GOLD.length) { ctx.money(25000, 'Mind a 20 arany csaptelep'); for (let i = 1; i < 6; i++) ctx.weapons.give(i, 999); setTimeout(() => ctx.ui.banner('MIND MEGVAN!', 'Húsz arany csaptelep: +25 000 Ft és teli fegyvertár'), 4500); } ctx.autosave(true); } } } }

  /* ------------------------------------------------ jelölők, állomások, megbízók alakjai ------------------------------------------------ */
  const depotVeh = new Map(), npc = new Map(); let t = 0;
  const api = { LIST, CONTACTS, JOBS, ramp, race, next: kov,
    get percent() { fresh(); const kesz = S.mission + CONTACTS.reduce((s, c) => s + (S.side[c.id] || 0), 0) + Object.keys(S.ramp).length + Object.keys(S.gold).length + Object.keys(S.jumps || {}).length + Object.keys(S.races2).length + Object.keys(S.props || {}).length;
      return Math.round(100 * kesz / (ctx.mainCount + 9 + RAMPAGES.length + GOLD.length + W.JUMPS.length + RACES2.length + W.PROPS_FOR_SALE.length)); },
    /* a jobs.js jelölőfrissítése hívja: ide kerülnek a mellékküldetések térképjelei */
    markers(list) { fresh();
      for (const ct of CONTACTS) { const m = kov(ct); if (m && !ctx.missions.cur) list.push(mk.add({ x: ct.x, z: ct.z, r: 2.2, kind: 'mission', label: `${ct.n}: ${m.n}`, icon: ct.icon })); }
      for (const d of DEPOTS) if (!d.need || (S.side[d.need] || 0) >= 3) list.push(mk.add({ x: d.x, z: d.z, r: 2, kind: 'job', label: d.n, icon: d.icon, beam: false }));
      for (const R of RAMPAGES) if (!S.ramp[R.id]) list.push(mk.add({ x: R.x, z: R.z, r: 1.6, kind: 'job', label: 'Locsolóroham', icon: 'R' }));
      for (const R of RACES2) list.push(mk.add({ x: R.x, z: R.z + 12, r: 3, kind: 'race', label: R.n, icon: '🏁' })); },
    update(dt) { fresh(); t += dt; const J = ctx.jobs, p = pos(), P = pl(), busy = !!ctx.missions.cur, E = ctx.input.hit('KeyE') || (P.veh ? ctx.input.pad?.px : ctx.input.pad?.pb); arany(p, t);
      // állomások járművei: a közelben megjelennek, messziről eltűnnek (ha senki nem használja)
      for (const d of DEPOTS) { if (d.need && (S.side[d.need] || 0) < 3) continue; const b = depotVeh.get(d.id), near = Math.hypot(d.x - p.x, d.z - p.z); if (b && !ctx.vehicles.includes(b)) depotVeh.delete(d.id);
        else if (!b && near < 200 && near > 30 && !ctx.vehicles.some(v => v.id === d.veh && Math.hypot(v.pos.x - d.x, v.pos.z - d.z) < 12)) { const v = ctx.addVehicle(d.veh, d.x, d.z, d.yaw, 0); v.keep = 1; depotVeh.set(d.id, v); }
        else if (b && near > 320 && P.veh !== b && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) > 300) { ctx.removeVehicle(b); depotVeh.delete(d.id); } }
      // megbízók: a jelölőjüknél állnak, ha van náluk küldetés
      for (const ct of CONTACTS) { const a = npc.get(ct.id), van = !!kov(ct), d = Math.hypot(ct.x - p.x, ct.z - p.z); if (a && !ctx.actors.list.includes(a)) npc.delete(ct.id);
        else if (!a && van && d < 130) { const n = ctx.actors.spawn({ x: ct.x + 1.2, z: ct.z + 1.2, look: ct.look, team: 'npc', anim: 'idle', hp: 9999, tag: 'megbizo', name: ct.n }); n.face = 1; npc.set(ct.id, n); }
        else if (a && (d > 170 || (!van && !busy))) { ctx.actors.remove(a); npc.delete(ct.id); } }
      if (busy || ctx.ui.menuOpen || ctx.cine.active || J.prompt) return;
      if (!P.veh) {
        for (const ct of CONTACTS) { const m = kov(ct); if (m && Math.hypot(p.x - ct.x, p.z - ct.z) < 2.8) { J.prompt = `[E] ${ct.n}: ${m.n}`; if (E) { ctx.missions.run(m, 'side'); J.refresh(); } return; } }
        for (const R of RAMPAGES) if (Math.hypot(p.x - R.x, p.z - R.z) < 2.2) { J.prompt = `[E] Locsolóroham ${WN[R.w]}${S.ramp[R.id] ? ' (már megvolt)' : ''}`; if (E) { ctx.missions.run(ramp(R), 'side'); J.refresh(); } return; }
      } else if (P.veh.speed < 1.5) { const v = P.veh;
        for (const R of RACES2) if (Math.hypot(p.x - R.x, p.z - R.z - 12) < 4.5 && v.kind === 'car') { J.prompt = `[E] ${R.n} (${R.pay.toLocaleString('hu')} Ft díj)`; if (E) ctx.missions.run(race(R), 'job'); return; }
        const j = jobOf(v); if (j && !(v.J.cop && ctx.wanted.level)) { J.prompt = `[E] ${j[0]}`; if (E) ctx.missions.run(j[1](v), 'job'); } } }
  };
  return api;
}
