// HGWS – kezelőfelület: tagok és rangok, tagek, filmek, zenék, csatornák, jóváhagyások, rangok szerkesztése
import { FB, db, $, $$, esc, ROLES, roleOf, PERMS, SYSTEM_ROLES, OWNER_UID, rolesSorted, notify, audit, avatar, toDate, timeLabel, isOnline, ytId, toast, errText, reservedName, RESERVED_MSG, badName, BAD_MSG, badMsg, badReason } from './core.js?v=202612090808';
import { modal, confirmBox, compress, STAGES } from './ui.js?v=202612090808';
import { githubRepo } from '../firebase-config.js?v=202612090808';
import { JATEKOK, KATEGORIAK } from './arcade-manifest.js?v=202612090808';
import * as JB from './jatek-beall.js?v=202612090808';
import * as EB from './eszkoz-beall.js?v=202612090808';
import { ESZKOZOK } from '../eszkozok/lista.js?v=202612090808';

let C = null, current = null;
/* e-mail címek: csak adminok és a tulaj olvashatják (emails/{uid}); a lista megnyitásakor egyszer töltjük be */
const EMAILS = new Map(); let emailsAt = 0;
function loadEmails() { if (!C.isAdmin() || Date.now() - emailsAt < 60e3) return; emailsAt = Date.now(); FB.getDocs(FB.collection(db, 'emails')).then(s => { let ch = EMAILS.size !== s.size; s.docs.forEach(d => { const e = d.data().email; if (EMAILS.get(d.id) !== e) { EMAILS.set(d.id, e); ch = true; } }); if (ch) refresh(); }).catch(e => console.warn('e-mail címek', e)); }
export function init(ctx) { C = ctx; }
export function refresh() { if (current && C.S.route.view === 'admin') render(current, true); }

/* ---------- élő listák: rangkérelmek és beküldések (jóváhagyásra várók) ---------- */
const Q = { reqs: [], subs: [], started: false };
function startSubs() {
  if (Q.started || !C.S.me || C.S.guest) return;
  Q.started = true;
  const me = C.uid();
  if (C.isOwner()) FB.onSnapshot(FB.query(FB.collection(db, 'roleRequests'), FB.where('status', '==', 'pending')), s => { Q.reqs = s.docs.map(d => ({ id: d.id, ...d.data() })); badge(); refresh(); }, e => console.warn(e));
  else if (C.can('assignRoles')) FB.onSnapshot(FB.query(FB.collection(db, 'roleRequests'), FB.where('by', '==', me)), s => { Q.reqs = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => r.status === 'pending'); refresh(); }, e => console.warn(e));
  if (C.can('publishMedia')) FB.onSnapshot(FB.query(FB.collection(db, 'submissions'), FB.where('status', '==', 'pending')), s => { Q.subs = sortAt(s.docs.map(d => ({ id: d.id, ...d.data() }))); badge(); refresh(); }, e => console.warn(e));
  else if (C.can('submitMedia')) FB.onSnapshot(FB.query(FB.collection(db, 'submissions'), FB.where('by', '==', me)), s => { Q.subs = sortAt(s.docs.map(d => ({ id: d.id, ...d.data() }))); refresh(); }, e => console.warn(e));
}
const sortAt = l => l.sort((a, b) => (toDate(b.at)?.getTime() || 0) - (toDate(a.at)?.getTime() || 0));
const pendingCount = () => (C.isOwner() ? Q.reqs.length : 0) + (C.can('publishMedia') ? Q.subs.filter(s => s.status === 'pending').length : 0);
function badge() { const n = pendingCount(), b = $('#meMenu'); if (b) b.dataset.badge = n ? String(n) : ''; }
export function watch() { startSubs(); }

export function render(sub, again) {
  current = sub;
  startSubs();
  const v = $('#page');
  const ok = {
    tagok: C.can('moderate') || C.can('assignRoles') || C.isOwner(),
    vendegek: C.isMod(), gyanus: C.isMod(),
    cimkek: C.can('manageTags'),
    filmek: C.can('publishMedia') || C.can('submitMedia'),
    zene: C.can('publishMedia') || C.can('submitMedia'),
    csatornak: C.can('manageChannels'),
    jovahagyas: C.can('publishMedia') || C.isOwner() || C.can('submitMedia') || C.can('assignRoles'),
    rangok: C.isOwner(),
    naplo: C.isOwner() || C.can('assignRoles'),
    stat: C.isOwner() || C.can('publishMedia'),
    zqszerk: C.isAdmin(),
    tema: C.can('manageTags'),
    hydra: hydraAdmin(),
    jatekok: C.isAdmin(), eszkozok: C.isAdmin()
  };
  if (ok[sub]) return ({ gyanus: suspectsPage, vendegek: guestsPage, tagok: members, cimkek: tagsPage, filmek: films, zene: music, csatornak: channels, jovahagyas: approvals, rangok: rolesPage, naplo: auditPage, stat: statsPage, zqszerk: zqEditor, tema: temaPage, hydra: hydraPage, jatekok: gamesPage, eszkozok: toolsPage })[sub](v, again);
  C.setTitle('<i class="ic ic-lock"></i>', 'Nincs jogosultság');
  v.innerHTML = '<div class="full"><div><div class="big"><i class="ic ic-lock"></i></div><h2>Ehhez nincs jogosultságod</h2></div></div>';
}

function tabList() {
  const n = pendingCount();
  return [['tagok', '<i class="ic ic-shield"></i> Tagok és rangok', C.can('moderate') || C.can('assignRoles') || C.isOwner()], ['vendegek', '<i class="ic ic-user"></i> Vendégek', C.isMod()], ['gyanus', '<i class="ic ic-shield"></i> Gyanús eredmények', C.isMod()], ['cimkek', '<i class="ic ic-tag"></i> Tagek', C.can('manageTags')],
    ['filmek', '<i class="ic ic-film"></i> Filmek', C.can('publishMedia') || C.can('submitMedia')], ['zene', '<i class="ic ic-music"></i> Zenék', C.can('publishMedia') || C.can('submitMedia')],
    ['csatornak', '<i class="ic ic-settings"></i> Csatornák', C.can('manageChannels')],
    ['jovahagyas', `<i class="ic ic-circle-check"></i> Jóváhagyások${n ? ` <span class="cnt">${n}</span>` : ''}`, C.can('publishMedia') || C.isOwner() || C.can('submitMedia') || C.can('assignRoles')],
    ['stat', '<i class="ic ic-chart-column"></i> Statisztika', C.isOwner() || C.can('publishMedia')], ['naplo', '<i class="ic ic-scroll-text"></i> Napló', C.isOwner() || C.can('assignRoles')],
    ['rangok', '<i class="ic ic-crown"></i> Rangok', C.isOwner()], ['jatekok', '<i class="ic ic-gamepad-2"></i> Játékok', C.isAdmin()], ['eszkozok', '<i class="ic ic-wrench"></i> Eszközök', C.isAdmin()], ['tema', '<i class="ic ic-sparkles"></i> Ünnepi téma', C.can('manageTags')], ['hydra', '<i class="ic ic-droplet"></i> Hydra AI', hydraAdmin()], ['zqszerk', '<i class="ic ic-pencil"></i> Zero Quest pálya', C.isAdmin()]].filter(x => x[2]);
}
function tabs() {
  return `<div class="atabs" style="margin:.6rem 0 1rem">${tabList().map(([k, l]) => `<a href="#/admin/${k}" class="${current === k ? 'on' : ''}">${l}</a>`).join('')}</div>`;
}
/* a profilmenü kezelési linkjei – csak amihez joga van */
export function menuLinks() { startSubs(); return tabList().map(([k, l]) => `<a href="#/admin/${k}">${l}</a>`).join(''); }
// van-e bármi a Kezelésben ennek a felhasználónak (pl. Zero rang nélkül is látja a Hydra AI menüt)
export function pendingN() { return C ? pendingCount() : 0; }
export function hasTabs() { return !!C && tabList().length > 0; }
export function firstTab() { return tabList()[0]?.[0] || 'tagok'; }

/* ================= JÁTÉKOK (meta/jatekok → { j: { <id>: eltérések } }) =================
   Melyik játék hol látszik (Arcade / Unlisted / rejtett), kategória, ZeroSites-jelvény, csak béta, kártyajelvény, kiemelés.
   Az alapértékek az arcade-manifest.js-ben vannak; ide csak az eltérés kerül (js/jatek-beall.js). */
const LATHATO = [['arcade', 'Arcade'], ['unlisted', 'Unlisted'], ['rejtett', 'Rejtett']];
const JELVENY = [['', '–'], ['uj', 'Új'], ['frissitve', 'Frissítve'], ['online', 'Online'], ['beta', 'Béta'], ['closedbeta', 'Zárt béta'], ['demo', 'Demó']];
const KIEMELES = [[0, '–'], [1, 'Kicsi'], [2, 'Nagy']];
const GP = { q: '', szuro: '', off: null };
function gamesPage(v, again) {
  C.setTitle('<i class="ic ic-gamepad-2"></i>', 'Játékok', 'Láthatóság, kategória és jelvények');
  if (!GP.off) GP.off = JB.figyel(() => { if (current === 'jatekok' && C.S.route.view === 'admin') gamesDraw(); });
  if (again && v.querySelector('#gpPage')) return gamesDraw();
  v.innerHTML = `<div class="page" id="gpPage">${tabs()}<style>
    .gp-top{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;margin:.2rem 0 1rem}
    .gp-top input{flex:1;min-width:180px;max-width:320px;padding:.55rem .8rem;border-radius:10px;border:1px solid var(--line2);background:rgba(0,0,0,.3);color:inherit;font:inherit}
    .gp-sum{display:flex;gap:.4rem;flex-wrap:wrap}
    .gp-sum button{padding:.4rem .8rem;border-radius:999px;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--ink2);font-weight:600;font-size:.84rem}
    .gp-sum button.on{background:linear-gradient(180deg,#ffe8ad,#e8b656);color:#1d1204;border-color:transparent}
    .gp-l{display:flex;flex-direction:column;gap:.45rem}
    .gp-r{display:grid;grid-template-columns:minmax(180px,1.4fr) 128px 140px repeat(2,auto) 118px 96px 34px;gap:.55rem;align-items:center;padding:.55rem .7rem;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid var(--line2)}
    .gp-r.tp,.gp-h.tp{grid-template-columns:minmax(200px,1.6fr) 130px 130px repeat(2,auto) 34px}
    .gp-n i .ic{color:#0b111d}
    .gp-r.mod{border-color:rgba(232,182,86,.45)}
    .gp-r.rejt{opacity:.62}
    .gp-n{display:flex;align-items:center;gap:.6rem;min-width:0}
    .gp-n i{flex:none;width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-style:normal;font-size:1.1rem;background:var(--c)}
    .gp-n b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .gp-n small{color:var(--ink2);font-size:.76rem}
    .gp-r select{width:100%;padding:.4rem .45rem;border-radius:8px;border:1px solid var(--line2);background:rgba(0,0,0,.35);color:inherit;font:inherit;font-size:.86rem}
    .gp-r select.x,.gp-r label.x{outline:2px solid rgba(232,182,86,.55);outline-offset:1px;border-radius:8px}
    .gp-r label{display:flex;align-items:center;gap:.35rem;font-size:.84rem;white-space:nowrap;cursor:pointer;padding:.2rem .3rem}
    .gp-r label input{accent-color:#e8b656;width:1rem;height:1rem}
    .gp-rs{width:30px;height:30px;padding:0;border-radius:8px;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--ink2)}
    .gp-rs[hidden]{display:block!important;visibility:hidden}
    .gp-h{display:grid;grid-template-columns:minmax(180px,1.4fr) 128px 140px repeat(2,auto) 118px 96px 34px;gap:.55rem;padding:0 .7rem .2rem;font-size:.72rem;text-transform:uppercase;letter-spacing:.06em;color:var(--ink2)}
    @media (max-width:980px){.gp-h{display:none}.gp-r,.gp-r.tp{grid-template-columns:1fr 1fr}.gp-n{grid-column:1/-1}.gp-rs{grid-column:2;justify-self:end}.gp-rs[hidden]{display:none!important}}
  </style>
    <div class="gp-top"><input type="search" id="gpQ" placeholder="Keresés…" value="${esc(GP.q)}"><div class="gp-sum" id="gpSum"></div></div>
    <div class="gp-h"><span>Játék</span><span>Hol látszik</span><span>Kategória</span><span>ZeroSites</span><span>Csak béta</span><span>Jelvény</span><span>Kiemelés</span><span></span></div>
    <div class="gp-l" id="gpL"></div></div>`;
  v.querySelector('#gpQ').oninput = e => { GP.q = e.target.value; gamesDraw(); };
  v.querySelector('#gpSum').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; GP.szuro = GP.szuro === b.dataset.s ? '' : b.dataset.s; gamesDraw(); };
  const L = v.querySelector('#gpL');
  L.onchange = e => { const r = e.target.closest('[data-id]'); if (!r) return; const el = e.target, k = el.dataset.k; if (!k) return;
    const val = el.type === 'checkbox' ? el.checked : k === 'kiemelt' ? +el.value : el.value; gameSave(r.dataset.id, jelvenyValt(JB, JB.ertek(r.dataset.id), k, val)); };
  L.onclick = e => { const b = e.target.closest('.gp-rs'); if (b) gameSave(b.closest('[data-id]').dataset.id, null); };
  gamesDraw();
}
function gamesDraw() {
  const L = $('#gpL'); if (!L) return;
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), q = fold(GP.q);
  const all = JATEKOK.map(g => ({ g, v: JB.ertek(g.id), d: JB.felulirasok()[g.id] || {} }));
  const db_ = { arcade: 0, unlisted: 0, rejtett: 0, zs: 0, mod: 0 }; all.forEach(x => { db_[x.v.lathato]++; if (x.v.zs) db_.zs++; if (Object.keys(x.d).length) db_.mod++; });
  $('#gpSum').innerHTML = [['arcade', 'Arcade'], ['unlisted', 'Unlisted'], ['rejtett', 'Rejtett'], ['zs', '⚡ ZeroSites'], ['mod', 'Módosított']].map(([k, n]) => `<button type="button" data-s="${k}" class="${GP.szuro === k ? 'on' : ''}">${n} · ${db_[k]}</button>`).join('');
  const l = all.filter(({ g, v, d }) => (!q || fold(g.cim).includes(q) || fold(g.id).includes(q)) && (!GP.szuro || (GP.szuro === 'zs' ? v.zs : GP.szuro === 'mod' ? Object.keys(d).length : v.lathato === GP.szuro)));
  const opt = (arr, cur) => arr.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(cur) ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const x = (d, k) => k in d ? ' x' : '';
  L.innerHTML = l.length ? l.map(({ g, v, d }) => `<div class="gp-r${Object.keys(d).length ? ' mod' : ''}${v.lathato === 'rejtett' ? ' rejt' : ''}" data-id="${esc(g.id)}">
    <div class="gp-n"><i style="--c:${esc(g.szin || '#333')}">${esc(g.ikon || '🎮')}</i><div style="min-width:0"><b>${esc(g.cim)}</b><small>${esc(g.id)}</small></div></div>
    <select data-k="lathato" class="${x(d, 'lathato')}" aria-label="Hol látszik">${opt(LATHATO, v.lathato)}</select>
    <select data-k="kat" class="${x(d, 'kat')}" aria-label="Kategória">${opt(KATEGORIAK.map(k => [k.k, k.n]), v.kat)}</select>
    <label class="${x(d, 'zs')}"><input type="checkbox" data-k="zs"${v.zs ? ' checked' : ''}> ZeroSites</label>
    <label class="${x(d, 'zart')}"><input type="checkbox" data-k="zart"${v.zart ? ' checked' : ''}> Béta</label>
    <select data-k="statusz" class="${x(d, 'statusz')}" aria-label="Jelvény"${lejarCim(JB, v)}>${opt(JELVENY, v.statusz)}</select>
    <select data-k="kiemelt" class="${x(d, 'kiemelt')}" aria-label="Kiemelés">${opt(KIEMELES, v.kiemelt)}</select>
    <button type="button" class="gp-rs" title="Vissza az alapra" aria-label="Vissza az alapra"${Object.keys(d).length ? '' : ' hidden'}>↺</button></div>`).join('')
    : '<div class="estate"><i class="ic ic-gamepad-2"></i><b>Nincs ilyen játék</b></div>';
}
// az ideiglenes jelvény lejárta a select címében; (újra)választáskor mától számít a hét
const ma = () => new Date().toLocaleDateString('sv-SE');
function lejarCim(M, v) { const l = M.lejar(v.statusz, v.tol); return l ? ` title="Lekerül: ${new Date(l).toLocaleDateString('hu-HU')}"` : ''; }
const jelvenyValt = (M, v, k, val) => k === 'statusz' && M.IDEIGLENES.has(val) ? { ...v, statusz: val, tol: ma() } : { ...v, [k]: val };
async function gameSave(id, v) {
  const o = v ? JB.elteres(id, v) : {}, ref = FB.doc(db, 'meta', 'jatekok'), ures = !Object.keys(o).length;
  const elozo = JB.felulirasok(); JB.alkalmaz({ ...elozo, [id]: o });   // azonnal látszik, a figyelő úgyis megerősíti
  try {
    try { await FB.updateDoc(ref, new FB.FieldPath('j', id), ures ? FB.deleteField() : o, 'at', FB.serverTimestamp(), 'by', C.uid()); }
    catch (e) { if (e?.code !== 'not-found') throw e; await FB.setDoc(ref, { j: ures ? {} : { [id]: o }, at: FB.serverTimestamp(), by: C.uid() }); }
    const g = JATEKOK.find(x => x.id === id); audit('jatek', id, ures ? 'alap' : JSON.stringify(o)); toast(`${g?.cim || id}: ${ures ? 'visszaállítva az alapra' : 'mentve'}`);
  } catch (err) { JB.alkalmaz(elozo); toast(errText(err), true); }
}

/* ================= ESZKÖZÖK (meta/eszkozok → { j: { <id>: eltérések } }) =================
   Az Online eszközeink láthatósága (lista / Unlisted / rejtett), jelvénye, csak béta, előre sorolás (js/eszkoz-beall.js).
   A váz és a stílus a Játékok oldaléval közös (.gp-*). */
const E_LATHATO = [['lista', 'Lista'], ['unlisted', 'Unlisted'], ['rejtett', 'Rejtett']];
const E_JELVENY = [['', '–'], ['uj', 'Új'], ['frissitve', 'Frissítve'], ['beta', 'Béta'], ['hamarosan', 'Hamarosan']];
const TP = { q: '', szuro: '', off: null };
function toolsPage(v, again) {
  if (!TP.off) TP.off = EB.figyel(() => { if (current === 'eszkozok' && C.S.route.view === 'admin') toolsDraw(); });
  if (again && v.querySelector('#tpPage')) return toolsDraw();
  gamesPage(v);
  C.setTitle('<i class="ic ic-wrench"></i>', 'Eszközök', 'Az Online eszközeink láthatósága és jelvényei');
  const pg = v.querySelector('#gpPage'); pg.id = 'tpPage';
  pg.querySelector('.gp-top').innerHTML = `<input type="search" id="tpQ" placeholder="Keresés…" value="${esc(TP.q)}"><div class="gp-sum" id="tpSum"></div>`;
  pg.querySelector('.gp-h').outerHTML = `<div class="gp-h tp"><span>Eszköz</span><span>Hol látszik</span><span>Jelvény</span><span>Csak béta</span><span>Előre</span><span></span></div>`;
  const L = document.createElement('div'); L.className = 'gp-l'; L.id = 'tpL'; pg.querySelector('#gpL').replaceWith(L);
  pg.querySelector('#tpQ').oninput = e => { TP.q = e.target.value; toolsDraw(); };
  pg.querySelector('#tpSum').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; TP.szuro = TP.szuro === b.dataset.s ? '' : b.dataset.s; toolsDraw(); };
  L.onchange = e => { const r = e.target.closest('[data-id]'); if (!r) return; const el = e.target, k = el.dataset.k; if (!k) return;
    toolSave(r.dataset.id, jelvenyValt(EB, EB.ertek(r.dataset.id), k, el.type === 'checkbox' ? el.checked : el.value)); };
  L.onclick = e => { const b = e.target.closest('.gp-rs'); if (b) toolSave(b.closest('[data-id]').dataset.id, null); };
  toolsDraw();
}
function toolsDraw() {
  const L = $('#tpL'); if (!L) return;
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), q = fold(TP.q);
  const all = ESZKOZOK.map(e => ({ e, v: EB.ertek(e.id), d: EB.felulirasok()[e.id] || {} }));
  const n = { lista: 0, unlisted: 0, rejtett: 0, zart: 0, mod: 0 }; all.forEach(x => { n[x.v.lathato]++; if (x.v.zart) n.zart++; if (Object.keys(x.d).length) n.mod++; });
  $('#tpSum').innerHTML = [['lista', 'Lista'], ['unlisted', 'Unlisted'], ['rejtett', 'Rejtett'], ['zart', 'Csak béta'], ['mod', 'Módosított']].map(([k, t]) => `<button type="button" data-s="${k}" class="${TP.szuro === k ? 'on' : ''}">${t} · ${n[k]}</button>`).join('');
  const l = all.filter(({ e, v, d }) => (!q || fold(e.cim).includes(q) || fold(e.id).includes(q)) && (!TP.szuro || (TP.szuro === 'zart' ? v.zart : TP.szuro === 'mod' ? Object.keys(d).length : v.lathato === TP.szuro)));
  const opt = (arr, cur) => arr.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(cur) ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const x = (d, k) => k in d ? ' x' : '';
  L.innerHTML = l.length ? l.map(({ e, v, d }) => `<div class="gp-r tp${Object.keys(d).length ? ' mod' : ''}${v.lathato === 'rejtett' ? ' rejt' : ''}" data-id="${esc(e.id)}">
    <div class="gp-n"><i style="--c:${esc(e.szin || '#333')}"><span class="ic ic-${esc(e.ikon || 'wrench')}"></span></i><div style="min-width:0"><b>${esc(e.cim)}</b><small><a href="#/eszkozok/${esc(e.id)}" style="color:inherit">${esc(e.id)}</a></small></div></div>
    <select data-k="lathato" class="${x(d, 'lathato')}" aria-label="Hol látszik">${opt(E_LATHATO, v.lathato)}</select>
    <select data-k="statusz" class="${x(d, 'statusz')}" aria-label="Jelvény"${lejarCim(EB, v)}>${opt(E_JELVENY, v.statusz)}</select>
    <label class="${x(d, 'zart')}"><input type="checkbox" data-k="zart"${v.zart ? ' checked' : ''}> Béta</label>
    <label class="${x(d, 'elol')}"><input type="checkbox" data-k="elol"${v.elol ? ' checked' : ''}> Előre</label>
    <button type="button" class="gp-rs" title="Vissza az alapra" aria-label="Vissza az alapra"${Object.keys(d).length ? '' : ' hidden'}>↺</button></div>`).join('')
    : '<div class="estate"><i class="ic ic-wrench"></i><b>Nincs ilyen eszköz</b></div>';
}
async function toolSave(id, v) {
  const o = v ? EB.elteres(id, v) : {}, ref = FB.doc(db, 'meta', 'eszkozok'), ures = !Object.keys(o).length;
  const elozo = EB.felulirasok(); EB.alkalmaz({ ...elozo, [id]: o });
  try {
    try { await FB.updateDoc(ref, new FB.FieldPath('j', id), ures ? FB.deleteField() : o, 'at', FB.serverTimestamp(), 'by', C.uid()); }
    catch (e) { if (e?.code !== 'not-found') throw e; await FB.setDoc(ref, { j: ures ? {} : { [id]: o }, at: FB.serverTimestamp(), by: C.uid() }); }
    const t = ESZKOZOK.find(x => x.id === id); audit('eszkoz', id, ures ? 'alap' : JSON.stringify(o)); toast(`${t?.cim || id}: ${ures ? 'visszaállítva az alapra' : 'mentve'}`);
  } catch (err) { EB.alkalmaz(elozo); toast(errText(err), true); }
}

/* ================= ÜNNEPI TÉMA (az egész oldalra: meta/tema → { mod }) ================= */
async function temaPage(v) {
  C.setTitle('<i class="ic ic-sparkles"></i>', 'Ünnepi téma', 'Szezonális téma az egész oldalon');
  let mod = 'auto'; try { mod = (await FB.getDoc(FB.doc(db, 'meta', 'tema'))).data()?.mod || 'auto'; } catch (_) {}
  if (current !== 'tema') return;
  const opt = [['auto', 'Automatikus'], ['be', 'Mindenkinek be'], ['ki', 'Mindenkinek ki']];
  v.innerHTML = `<div class="page">${tabs()}<h3 style="margin:.2rem 0 .4rem">Ünnepi téma (az egész oldalon)</h3>
    <p class="hint" style="margin-bottom:1rem">A felhasználók a saját beállításukban kikapcsolhatják. „Automatikus”: december 1. – január 6.</p>
    <div class="setseg" data-tm>${opt.map(([k, l]) => `<button type="button" data-v="${k}" class="${k === mod ? 'on' : ''}">${l}</button>`).join('')}</div>
    <p class="hint" style="margin-top:1rem">Előnézet bármikor: <a href="./?tema=karacsony">?tema=karacsony</a> · kikapcsolva: <a href="./?tema=ki">?tema=ki</a></p></div>`;
  v.querySelector('[data-tm]').onclick = async e => { const b = e.target.closest('[data-v]'); if (!b) return;
    try { await FB.setDoc(FB.doc(db, 'meta', 'tema'), { mod: b.dataset.v }); audit('tema', '', b.dataset.v); toast(b.dataset.v === 'auto' ? 'Ünnepi téma: automatikus' : b.dataset.v === 'be' ? 'Ünnepi téma: mindenkinek bekapcsolva' : 'Ünnepi téma: mindenkinek kikapcsolva'); temaPage(v); }
    catch (err) { toast(errText(err), true); } };
}

/* ================= HYDRA AI (a tulaj és Zero) =================
   A Hydra „AI” (eszkozok/hydra) főkapcsolója: ki válaszoljon a látogatóknak – mi kézzel, vagy a gépen futó modell.
   Ugyanaz a meta/hydra.mod mező, mint a Hydra vezérlőpultjának AI menüjében (a kettő együtt vált).
   A modellt magát (Hydra-híd + Ollama) a vezérlőpulton kell bekapcsolni azon a gépen, ahol fut – az ehhez nyitva tartott lapot igényel. */
const HYDRA_ZERO = 'JTOz7H2at9SYP6ARzMorWlaVhpw2';   // a firestore.rules hydraAdmin() listájával egyezzen
function hydraAdmin() { return C.isOwner() || C.uid() === HYDRA_ZERO; }
const HY = { st: undefined, open: 0, off: null, offQ: null, t: null };
function hydraWatch() {
  if (HY.off) return;
  HY.off = FB.onSnapshot(FB.doc(db, 'meta', 'hydra'), s => { HY.st = s.exists() ? s.data({ serverTimestamps: 'estimate' }) : null; hydraDraw(); }, () => { HY.st = null; hydraDraw(); });
  HY.offQ = FB.onSnapshot(FB.query(FB.collection(db, 'hydra'), FB.where('unread', '==', true)), s => { HY.open = s.size; hydraDraw(); }, () => {});
  HY.t = setInterval(() => { if (current !== 'hydra' || C.S.route.view !== 'admin') hydraStop(); else hydraDraw(); }, 20e3);
}
function hydraStop() { HY.off?.(); HY.offQ?.(); clearInterval(HY.t); HY.off = HY.offQ = null; }
const hyFresh = t => { const d = toDate(t); return !!d && Date.now() - d.getTime() < 150e3; };
function hydraPage(v, again) {
  C.setTitle('<i class="ic ic-droplet"></i>', 'Hydra AI', 'Ki válaszoljon a Hydra látogatóinak');
  hydraWatch();
  if (again && v.querySelector('#hyPage')) return hydraDraw();
  v.innerHTML = `<div class="page" id="hyPage">${tabs()}
    <h3 style="margin:.2rem 0 .4rem">Főkapcsoló</h3>
    <p class="hint" style="margin-bottom:.8rem">Ki válaszoljon a Hydra „AI” látogatóinak? Ugyanez a kapcsoló a Hydra vezérlőpultján is megvan, a kettő együtt vált (neked és Zerónak is).</p>
    <div class="setseg" data-hy><button type="button" data-v="ember">👤 Mi válaszolunk</button><button type="button" data-v="ai">🤖 Az AI válaszol</button></div>
    <p class="hint" id="hyNote" style="margin-top:.7rem"></p>
    <h3 style="margin:1.4rem 0 .6rem">Állapot</h3>
    <div id="hyStat" style="max-width:640px;border:1px solid rgba(255,255,255,.09);border-radius:12px;background:rgba(0,0,0,.22);overflow:hidden"></div>
    <div style="margin-top:1.2rem;display:flex;gap:.6rem;flex-wrap:wrap"><a class="btn" href="#/eszkozok/hydra"><i class="ic ic-message-circle"></i> Hydra vezérlőpult megnyitása</a></div>
    <p class="hint" style="margin-top:.8rem">A modellt (Hydra-híd + Ollama) a vezérlőpulton, a „Modell ezen a gépen” kapcsolóval kell elindítani azon a gépen, ahol fut – a lap maradjon nyitva.</p>
    <p class="err" id="hyRule" hidden>A főkapcsoló mentéséhez közzé kell tenni a friss firestore.rules-t a Firebase Console-ban.</p></div>`;
  v.querySelector('[data-hy]').onclick = async e => {
    const b = e.target.closest('[data-v]'); if (!b || b.classList.contains('on')) return;
    const m = b.dataset.v;
    try {
      await FB.setDoc(FB.doc(db, 'meta', 'hydra'), { online: !!(HY.st && HY.st.online), at: FB.serverTimestamp(), mod: m }, { merge: true });
      audit('hydra', '', m === 'ai' ? 'AI válaszol' : 'mi válaszolunk');
      toast(m === 'ai' ? '🤖 Mostantól az AI válaszol' : '👤 Mostantól ti válaszoltok');
    } catch (err) { if (err.code === 'permission-denied') v.querySelector('#hyRule').hidden = false; toast(errText(err), true); }
  };
  hydraDraw();
}
function hydraDraw() {
  const v = $('#hyPage'); if (!v || current !== 'hydra') return;
  const st = HY.st, mod = st?.mod === 'ember' ? 'ember' : st?.mod === 'ai' ? 'ai' : null;
  const valaszol = !!(st && st.online && hyFresh(st.at)), aiFut = !!(st && st.ai && hyFresh(st.aiAt || st.at));
  $$('[data-hy] button', v).forEach(b => b.classList.toggle('on', b.dataset.v === mod));
  const note = v.querySelector('#hyNote');
  note.textContent = st === undefined ? 'Betöltés…' : mod === 'ember' ? 'Ti válaszoltok kézzel. A látogató addig „gondolkodást” lát, csatlakozási hibát nem kap; minden kérdésről értesítés megy.'
    : mod === 'ai' ? (aiFut ? 'A gépen futó modell válaszol a kérdésekre.' : 'AI mód, de most egyik gépen sem fut a modell – a látogatók „Csatlakozási hibát” látnak. Indítsd el a vezérlőpulton, vagy válts „Mi válaszolunk”-ra.')
    : 'Még nincs beállítva – válassz egyet.';
  note.style.color = mod === 'ai' && !aiFut ? '#ff8a7a' : '';
  const row = (ic, l, val, ok) => `<div style="display:flex;align-items:center;gap:.8rem;padding:.7rem .9rem;border-bottom:1px solid rgba(255,255,255,.07)"><span style="flex:1;min-width:0;color:var(--ink2,#c9c3b5)"><i class="ic ic-${ic}"></i> ${l}</span><b style="text-align:right;color:${ok === true ? '#3ddc84' : ok === false ? '#ff8a7a' : 'inherit'}">${val}</b></div>`;
  const latogato = mod === 'ember' ? 'Gondolkodik… (vár a válaszotokra)' : aiFut ? 'Gondolkodik… (az AI válaszol)' : 'Csatlakozási hiba';
  v.querySelector('#hyStat').innerHTML = st === undefined ? '' :
    row('user', 'Valaki a vezérlőpultnál', valaszol ? 'Igen' : 'Senki', valaszol)
    + row('droplet', 'Automata modell', aiFut ? 'Fut' : 'Nem fut', mod === 'ai' ? aiFut : null)
    + row('message-circle', 'Megválaszolatlan beszélgetés', String(HY.open), HY.open ? false : null)
    + row('eye', 'Új kérdésnél a látogató ezt látja', latogato, mod === 'ai' && !aiFut ? false : null)
    + (st?.at ? row('clock', 'Utolsó jel a vezérlőpultról', esc(timeLabel(st.at)), null) : '');
}

/* ================= ZERO QUEST PÁLYASZERKESZTŐ (csak admin) ================= */
function zqEditor(v, again) { C.setTitle('<i class="ic ic-pencil"></i>', 'Zero Quest pálya', 'Pályaszerkesztő'); if (again && v.querySelector('#zqEd')) return;
  window.HGZQ_EDIT = true; v.innerHTML = `<div class="page" style="max-width:none;padding-bottom:0"><div class="eyebrow">// KEZELÉS</div>${tabs()}<div style="display:flex;justify-content:flex-end;margin:-.4rem 0 .5rem"><button class="btn plain" id="zqFull"><i class="ic ic-maximize"></i> Teljes képernyő</button></div>
    <iframe id="zqEd" src="jatekok/zeroquest/szerkeszto.html?v=${Date.now()}" style="width:100%;height:calc(100vh - 210px);min-height:520px;border:1px solid rgba(200,170,110,.3);border-radius:12px;background:#07070a" allow="fullscreen"></iframe></div>`;
  v.querySelector('#zqFull').onclick = () => v.querySelector('#zqEd').requestFullscreen?.(); }

/* ================= TAGOK ÉS RANGOK ================= */
let mq = '';
/* vendégfiókok: a jelenlétüket (guests) és a lefoglalt/moderátor által adott nevüket (guestnames) mutatja; innen át is nevezhetők */
/* ---------- gyanús eredmények (időmanipuláció stb.): a játék nem engedte ranglistára, itt ellenőrizhetők ---------- */
const SUS = { list: [], at: 0, fail: false, names: {} };
async function loadSuspects() { FB.getDocs(FB.collection(db, 'lbflags')).then(f => { SUS.flags = f.docs.map(d => ({ id: d.id, ...d.data() })); if (current === 'gyanus' && SUS.v) suspectsPage(SUS.v, true); }).catch(() => {}); const [s, b] = await Promise.all([FB.getDocs(FB.query(FB.collection(db, 'suspects'), FB.orderBy('at', 'desc'), FB.limit(300))).catch(() => null), import('./browse.js?v=202612090808').catch(() => null)]);
  SUS.fail = !s; SUS.list = s ? s.docs.map(d => ({ id: d.id, ...d.data() })) : []; if (b) for (const g of b.GAMES) SUS.names[g.id] = g; SUS.at = Date.now(); }
const WHY = { ido: 'Időmanipuláció (lassítás/gyorsítás)' };
function suspectsPage(v, again) {
  C.setTitle('<i class="ic ic-shield"></i>', 'Gyanús eredmények', 'Ranglistára nem került körök ellenőrzésre');
  const row = x => { const g = SUS.names[x.game], u = !x.guest && C.U(x.uid), fmt = g && g.fmt ? g.fmt(x.score) : Number(x.score).toLocaleString((globalThis.HG_LOC || 'hu-HU'));
    return `<div class="row" data-sid="${esc(x.id)}"><div style="flex:1;min-width:0"><b>${esc(u ? u.name : x.name || 'Vendég')}</b>${x.guest ? ' <span class="tag">vendég</span>' : ''} · ${esc(g ? g.name : x.game)} · <b>${esc(fmt)}${g && g.unit ? ' ' + esc(g.unit) : ''}</b><br><small style="color:var(--muted)">${esc(WHY[x.why] || x.why)} · ${esc(timeLabel(x.at))}</small></div><div class="ac"><button class="btn plain sm" data-sdel="${esc(x.id)}"><i class="ic ic-check"></i> Rendben, törlés a listáról</button></div></div>`; };
  SUS.v = v; const fl = SUS.flags || [], frow = x => { const g = SUS.names[x.game], u = C.U(x.uid), by = C.U(x.by);
    return `<div class="row"><div style="flex:1;min-width:0"><b>${esc(u?.name && u.name !== 'Ismeretlen' ? u.name : 'Vendég / ' + x.uid.slice(0, 6))}</b> · ${esc(g ? g.name : x.game)} <span class="tag" style="color:#ff8a7a">Csalás észlelve</span><br><small style="color:var(--muted)">Jelölte: ${esc(by?.name || '?')} · ${esc(timeLabel(x.at))}</small></div><div class="ac"><button class="btn plain sm" data-fdel="${esc(x.id)}"><i class="ic ic-check"></i> Rendben, jelölés levétele</button></div></div>`; };
  v.innerHTML = `${tabs()}${fl.length ? `<h3 style="margin:.2rem 0 .6rem">Ellenőrzésre vár (${fl.length})</h3><div class="list" style="margin-bottom:1.4rem">${fl.map(frow).join('')}</div><h3 style="margin:0 0 .6rem">Ranglistára nem került körök</h3>` : ''}${SUS.fail ? '<p class="err">Nem sikerült betölteni (publikáld a friss firestore.rules-t).</p>' : !SUS.list.length && SUS.at ? '<p style="color:var(--muted)">Nincs gyanús eredmény.</p>' : ''}<div class="list">${SUS.list.map(row).join('')}</div>${SUS.list.length > 1 ? '<div style="margin-top:.8rem"><button class="btn plain sm" data-sall>Összes törlése a listáról</button></div>' : ''}`;
  $$('[data-fdel]', v).forEach(b => b.onclick = async () => { b.disabled = true; try { await FB.deleteDoc(FB.doc(db, 'lbflags', b.dataset.fdel)); SUS.flags = (SUS.flags || []).filter(x => x.id !== b.dataset.fdel); suspectsPage(v, true); } catch (e) { b.disabled = false; toast(errText(e)); } });
  $$('[data-sdel]', v).forEach(b => b.onclick = async () => { b.disabled = true; try { await FB.deleteDoc(FB.doc(db, 'suspects', b.dataset.sdel)); SUS.list = SUS.list.filter(x => x.id !== b.dataset.sdel); suspectsPage(v, true); } catch (e) { b.disabled = false; toast(errText(e)); } });
  const all = v.querySelector('[data-sall]'); if (all) all.onclick = async () => { if (!all.classList.contains('sure')) { all.classList.add('sure'); all.textContent = 'Biztos? Mindet törli'; return; } all.disabled = true; await Promise.all(SUS.list.map(x => FB.deleteDoc(FB.doc(db, 'suspects', x.id)).catch(() => null))); await loadSuspects(); suspectsPage(v, true); };
  if (!again || Date.now() - SUS.at > 30e3) loadSuspects().then(() => { if (current === 'gyanus') suspectsPage(v, true); }); }
const GST = { list: [], at: 0, q: '', mg: null, mq: '', mt: null };
async function loadGuests() { const [g, n] = await Promise.all([FB.getDocs(FB.query(FB.collection(db, 'guests'), FB.orderBy('lastSeen', 'desc'), FB.limit(300))).catch(() => null), FB.getDocs(FB.collection(db, 'guestnames')).catch(() => null)]);
  const m = new Map(); if (g) g.docs.forEach(d => m.set(d.id, { id: d.id, nick: d.data().nick || 'Vendég', seen: d.data().lastSeen }));
  if (n) n.docs.forEach(d => { const x = d.data(); if (!x.uid) return; const o = m.get(x.uid) || { id: x.uid, nick: x.nick, seen: x.at }; if (x.lock) { o.nick = x.nick; o.lock = true; } else if (!o.lock && !m.has(x.uid)) o.nick = x.nick; m.set(x.uid, o); });
  GST.list = [...m.values()].sort((a, b) => (toDate(b.seen)?.getTime() || 0) - (toDate(a.seen)?.getTime() || 0)); GST.at = Date.now(); GST.fail = !g && !n; }
function guestsPage(v, again) {
  C.setTitle('<i class="ic ic-user"></i>', 'Vendégek', 'Vendégfiókok és nevük');
  if (!again || Date.now() - GST.at > 30e3) loadGuests().then(() => { if (current === 'vendegek') guestsPage(v, true); });
  const focus = again && document.activeElement?.id, l = GST.list.filter(x => !GST.q || x.nick.toLowerCase().includes(GST.q));
  const mrow = x => { if (GST.mg !== x.id) return ''; const cand = [...C.S.users.values()].filter(u => !u.banned && GST.mq && u.name.toLowerCase().includes(GST.mq)).slice(0, 6), t = GST.mt && C.U(GST.mt);
    return `<div style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:flex-end;padding:.5rem 0 .2rem"><input class="inp" id="gmq" placeholder="Fiók keresése" value="${esc(GST.mq)}" style="width:220px" autocomplete="off">${cand.map(u => `<button class="btn plain sm${GST.mt === u.id ? ' on' : ''}" data-gmt="${esc(u.id)}">${esc(u.name)}</button>`).join('')}${t ? `<button class="btn goldb sm" data-gmok="${esc(x.id)}">Összevonás → ${esc(t.name)}</button>` : ''}<small data-gmerr style="flex-basis:100%;text-align:right;color:#ff8080"></small></div>`; };
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS</div>${tabs()}<h1 class="gold">Vendégek</h1><div style="display:flex;gap:.6rem;align-items:center;margin:.8rem 0"><input class="inp" id="gq" placeholder="Keresés név szerint" value="${esc(GST.q)}" style="max-width:320px"><small class="hint">${GST.list.length} vendég</small></div>
    ${l.length ? l.map(x => `<div class="arow"><span class="avw"><span style="width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--bg3);font-size:1.2rem">🎮</span></span>
      <div class="who"><b>${esc(x.nick)}</b><small>${x.seen ? 'utoljára ' + esc(timeLabel(x.seen)) : ''} · <span style="user-select:all;opacity:.7">${esc(x.id.slice(0, 10))}…</span></small><div>${x.lock ? '<span class="tg b"><i class="ic ic-lock"></i> MODERÁTOR ADTA</span>' : ''}${badName(x.nick) ? `<span class="tg red"><i class="ic ic-triangle-alert"></i> NEM MEGFELELŐ NÉV</span>` : ''}</div></div>
      <div class="ac"><input class="inp" data-gn="${esc(x.id)}" maxlength="20" value="${esc(x.nick)}" style="width:190px" autocomplete="off"><button class="btn plain sm" data-gnok="${esc(x.id)}">Átnevezés</button><button class="btn plain sm${GST.mg === x.id ? ' on' : ''}" data-gm="${esc(x.id)}"><i class="ic ic-users"></i> Összevonás</button></div>
      <small data-gnerr="${esc(x.id)}" style="flex-basis:100%;text-align:right;color:#ff8080"></small>${mrow(x)}</div>`).join('') : `<div class="empty">${GST.at ? (GST.fail ? 'A vendéglista most nem érhető el.' : 'Nincs találat.') : 'Betöltés…'}</div>`}</div>`;
  const q = $('#gq'); q.oninput = () => { GST.q = q.value.toLowerCase(); guestsPage(v, true); }; if (focus === 'gq') { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  const mq = $('#gmq'); if (mq) { mq.oninput = () => { GST.mq = mq.value.toLowerCase(); guestsPage(v, true); }; if (focus === 'gmq') { mq.focus(); mq.setSelectionRange(mq.value.length, mq.value.length); } }
  $$('[data-gm]', v).forEach(b => b.onclick = () => { GST.mg = GST.mg === b.dataset.gm ? null : b.dataset.gm; GST.mq = ''; GST.mt = null; guestsPage(v, true); });
  $$('[data-gmt]', v).forEach(b => b.onclick = () => { GST.mt = b.dataset.gmt; guestsPage(v, true); });
  $$('[data-gmok]', v).forEach(b => b.onclick = async () => { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Biztos? Nem vonható vissza'; setTimeout(() => { if (b.isConnected) { b.classList.remove('sure'); guestsPage(v, true); } }, 3500); return; }
    b.disabled = true; b.textContent = 'Összevonás…'; const r = await C.mergeGuest(b.dataset.gmok, GST.mt); if (r.ok) { GST.mg = GST.mt = null; GST.mq = ''; GST.at = 0; guestsPage(v); return; } const er = v.querySelector('[data-gmerr]'); if (er) er.textContent = r.err || ''; b.disabled = false; b.textContent = 'Újra'; });
  $$('[data-gnok]', v).forEach(b => b.onclick = async () => { const id = b.dataset.gnok, inp = v.querySelector(`[data-gn="${id}"]`), er = v.querySelector(`[data-gnerr="${id}"]`); b.disabled = true; const r = await C.renameGuest(id, inp.value); b.disabled = false;
    if (r.ok) { GST.at = 0; guestsPage(v, true); return; } if (r.free) inp.value = r.free; er.textContent = r.err || ''; });
}
function members(v, again) {
  C.setTitle('<i class="ic ic-shield"></i>', 'Tagok és rangok', C.isOwner() ? 'Rangok kiosztása, moderálás' : 'Moderálás');
  const me = C.uid();
  const list = [...C.S.users.values()].filter(u => !mq || u.name.toLowerCase().includes(mq))
    .sort((a, b) => C.rankOfUser(b) - C.rankOfUser(a) || a.name.localeCompare(b.name, 'hu'));
  const focus = again && document.activeElement?.id === 'aq';
  const reqOf = id => Q.reqs.find(r => r.target === id && r.status === 'pending');
  const reqRoles = rolesSorted().filter(([k, r]) => k !== 'owner' && k !== 'admin' && r.rank < C.myRank());
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS</div>${tabs()}<h1 class="gold">Tagok és rangok</h1>
    <p class="lead">${C.isOwner() ? '<i class="ic ic-crown"></i> <b>Tulajként</b> bármilyen rangot közvetlenül kioszthatsz. Az adminok által kért rangokat a <a href="#/admin/jovahagyas">Jóváhagyások</a> fülön fogadhatod el.'
      : C.can('assignRoles') ? 'A rangváltoztatás kérelemként megy a <b>tulajhoz</b>, ő hagyja jóvá. Admint csak a tulaj adhat.' : 'Az alacsonyabb rangú tagokat némíthatod vagy tilthatod ki.'}</p>
    ${(() => { const bad = [...C.S.users.values()].filter(u => badName(u.name));
      if (!bad.length) return '';
      const fixable = bad.filter(u => u.id !== me && u.id !== OWNER_UID && C.can('moderate') && C.rankOfUser(u) < C.myRank());
      const why = u => badReason(u.name) === 'karakter' ? 'nem engedett karakter' : 'trágár/sértő szó';
      return `<div class="badnames"><i class="ic ic-triangle-alert"></i><div><b>${bad.length} tag neve nem megfelelő</b>
        <span>${bad.map(u => `<b data-u="${esc(u.id)}">${esc(u.name)}</b> <small>(${why(u)})</small>`).join(', ')}. Belépéskor kötelezően új nevet kell választaniuk – vagy itt azonnal átnevezheted őket.</span></div>
        ${fixable.length ? `<button class="btn danger sm" data-fixbad>Átnevezés (${fixable.length}) → Tag-xxxxx</button>` : ''}</div>`; })()}
    <div class="search" style="margin:1.2rem 0 0;max-width:380px"><input type="search" id="aq" placeholder="Keresés név szerint…" value="${esc(mq)}"></div>
    <div class="atable">${(loadEmails(), list).map(u => {
      const muted = toDate(u.mutedUntil) > new Date(), self = u.id === me, own = u.id === OWNER_UID, k = C.roleKey(u);
      const lower = C.rankOfUser(u) < C.myRank();
      const canMod = !self && !own && C.can('moderate') && lower;
      const rq = reqOf(u.id);
      let ctl;
      if (own || self || !lower) ctl = C.roleBadge(u) || '<span class="tg">TAG</span>';
      else if (C.isOwner()) ctl = `<select data-role="${esc(u.id)}">${rolesSorted().filter(([x]) => x !== 'owner').map(([x, r]) => `<option value="${x}" ${k === x ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}</select>`;
      else if (C.can('assignRoles')) ctl = rq ? `<span class="tg b" title="A tulaj jóváhagyására vár"><i class="ic ic-hourglass"></i> KÉRVE: ${esc(roleOf(rq.role).label.toUpperCase())}</span><button class="btn plain sm" data-unreq="${esc(rq.id)}">Visszavonás</button>`
        : `<select data-req="${esc(u.id)}"><option value="${k}" selected>${esc(roleOf(k).label)}</option>${reqRoles.filter(([x]) => x !== k).map(([x, r]) => `<option value="${x}">→ ${esc(r.label)}</option>`).join('')}</select>`;
      else ctl = C.roleBadge(u) || '<span class="tg">TAG</span>';
      return `<div class="arow"><span class="avw">${avatar(u, 42)}<i class="on${isOnline(u) ? ' y' : ''}" style="border-color:#0d1830"></i></span>
        <div class="who"><b data-u="${esc(u.id)}" style="cursor:pointer;color:${k !== 'user' ? roleOf(k).color : 'inherit'}">${esc(u.name)}</b>${self ? ' <span class="hint">(te)</span>' : ''}
          <small>${u.createdAt ? 'Tag ' + toDate(u.createdAt).toLocaleDateString((globalThis.HG_LOC || 'hu-HU')) + ' óta' : ''}${u.lastSeen ? ' · ' + (isOnline(u) ? '<span class="odot"></span>online' : 'utoljára ' + timeLabel(u.lastSeen)) : ''}</small>${C.isAdmin() && EMAILS.get(u.id) ? `<small style="user-select:all"><i class="ic ic-mail"></i> ${esc(EMAILS.get(u.id))}</small>` : ''}
          <div>${C.tagPills(u, 6)}${badName(u.name) ? `<span class="tg red" title="${esc(badMsg(u.name))}"><i class="ic ic-triangle-alert"></i> NEM MEGFELELŐ NÉV</span>` : ''}${u.banned ? '<span class="tg red"><i class="ic ic-ban"></i> KITILTVA</span>' : ''}${muted ? `<span class="tg red"><i class="ic ic-volume-x"></i> NÉMÍTVA ${esc(timeLabel(u.mutedUntil))}-IG</span>` : ''}</div></div>
        <div class="ac">${ctl}
          ${C.can('manageTags') && (!own || C.isOwner()) ? `<button class="btn plain sm" data-tagu="${esc(u.id)}"><i class="ic ic-tag"></i> Tagek</button>` : ''}
          ${canMod ? `<button class="btn plain sm" data-mod="${esc(u.id)}"><i class="ic ic-shield"></i> Moderálás</button>` : ''}
        </div></div>`;
    }).join('')}</div></div>`;
  const q = $('#aq'); q.oninput = () => { mq = q.value.toLowerCase(); members(v, true); };
  const fb = v.querySelector('[data-fixbad]');
  if (fb) fb.onclick = async () => {
    const l = [...C.S.users.values()].filter(u => badName(u.name) && u.id !== me && u.id !== OWNER_UID && C.rankOfUser(u) < C.myRank());
    if (!await confirmBox(`${l.length} tag nevét átírod „Tag-xxxxx” formára: ${l.map(u => u.name).join(', ')}. Mehet?`, 'Átnevezés')) return;
    let ok = 0;
    for (const u of l) {
      const name = 'Tag-' + u.id.slice(0, 5);
      try { await FB.updateDoc(FB.doc(db, 'users', u.id), { name, nameLower: name.toLowerCase() }); audit('user.rename', u.name, '→ ' + name + ' (trágár név)'); ok++; } catch (e) { console.warn(e); }
    }
    toast(`${ok} / ${l.length} tag átnevezve ✓`, ok < l.length);
  };
  if (focus) { const n = $('#aq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
  // tulaj: közvetlen rangállítás
  $$('[data-role]', v).forEach(s => s.onchange = async () => {
    const u = C.U(s.dataset.role), r = s.value, prev = C.roleKey(u);
    if (r === 'admin' && !await confirmBox(`${u.name} ADMIN lesz: filmeket, zenéket, csatornákat kezel és rangokat kérhet. Biztos?`, 'Admin lesz', false)) { s.value = prev; return; }
    if (r !== 'admin' && !await confirmBox(`${u.name} rangja: ${roleOf(r).label}?`, 'Mentés', false)) { s.value = prev; return; }
    try { await FB.updateDoc(FB.doc(db, 'users', u.id), { role: r }); audit('role.set', u.name, `${roleOf(prev).label} → ${roleOf(r).label}`); notify(u.id, 'role', `Új rangot kaptál: ${roleOf(r).label} 👑`, '#/profil/' + u.id); toast('Rang frissítve ✓'); } catch (e) { toast(errText(e), true); s.value = prev; }
  });
  // admin: rangkérelem a tulajnak
  $$('[data-req]', v).forEach(s => s.onchange = async () => {
    const u = C.U(s.dataset.req), r = s.value, prev = C.roleKey(u);
    if (r === prev) return;
    if (!await confirmBox(`Kérelmezed, hogy ${u.name} rangja ${roleOf(r).label} legyen? A tulaj hagyja jóvá.`, 'Kérelem küldése', false)) { s.value = prev; return; }
    try { await FB.addDoc(FB.collection(db, 'roleRequests'), { target: u.id, role: r, prev, by: C.uid(), at: FB.serverTimestamp(), status: 'pending' });
      audit('role.request', u.name, `${roleOf(prev).label} → ${roleOf(r).label}`); notify(OWNER_UID, 'role', `${C.S.me.name} rangot kér: ${u.name} → ${roleOf(r).label}`, '#/admin/jovahagyas'); toast('Kérelem elküldve a tulajnak ✓'); }
    catch (e) { toast(errText(e), true); s.value = prev; }
  });
  $$('[data-unreq]', v).forEach(b => b.onclick = async () => { try { await FB.deleteDoc(FB.doc(db, 'roleRequests', b.dataset.unreq)); toast('Kérelem visszavonva'); } catch (e) { toast(errText(e), true); } });
  $$('[data-mod]', v).forEach(b => b.onclick = () => modModal(b.dataset.mod));
  $$('[data-tagu]', v).forEach(b => b.onclick = () => tagAssign(b.dataset.tagu));
}

/* ================= TAGEK (Discord-rangszerű címkék) ================= */
/* HGWS alap tagek – egy kattintással létrehozhatók a Tagek oldalon */
export const TAG_PRESETS = [
  ['Alapító tag', '#e8b656'], ['Locsoló Isten', '#ffd24a'], ['Arany Locsolófej', '#f0a92b'], ['Vízágyús', '#ff7a6e'],
  ['Nyomásmester', '#6cc6ff'], ['Csepp Futó', '#4dd6c7'], ['Szivattyúkirály', '#4f8dff'], ['PLC-varázsló', '#5ee08a'],
  ['Esőcsináló', '#8fb8ff'], ['Kertész', '#7ccf5a'], ['Szikkadt Szilárd-fan', '#c98b5a'], ['Filmkritikus', '#ff8fc7'],
  ['Premier-vadász', '#c79bff'], ['Isekai-hős', '#a97bff'], ['Arcade-bajnok', '#ffa94d'], ['Zenebona', '#ff5fa2'],
  ['Béta-tesztelő', '#b6e35a'], ['Hibavadász', '#ff5a4d'], ['Ötletgyár', '#ffe08a'], ['Csőtörés-túlélő', '#9aa3ad']
];
export const TAG_COLORS = ['#e8b656', '#ff5a4d', '#ff8fc7', '#c79bff', '#6c8cff', '#6cc6ff', '#4dd6c7', '#5ee08a', '#b6e35a', '#ffa94d', '#c9c3b5', '#8f8a7e'];
const tagPill = t => `<span class="utag lg" style="--tc:${esc(t.color)}">${esc(t.name || 'Tag')}</span>`;
function tagsPage(v) {
  C.setTitle('<i class="ic ic-tag"></i>', 'Tagek', 'Egyedi rangok: szöveg + szín');
  const tags = C.S.tags, count = id => [...C.S.users.values()].filter(u => (u.tags || []).includes(id)).length;
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS</div>${tabs()}<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;flex-wrap:wrap">
    <div><h1 class="gold">Tagek</h1><p class="lead">Discord-rangszerű címkék. A moderátorok és adminok hozhatnak létre és oszthatnak ki ilyeneket – a tag neve mellett jelenik meg a csevegésben, a hozzászólásoknál és a profilján.</p></div>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap">${TAG_PRESETS.some(([n]) => !tags.some(t => t.name === n)) ? '<button class="btn plain" id="presetTags"><i class="ic ic-sparkles"></i> HGWS alap tagek</button>' : ''}<button class="btn goldb" id="newTag"><i class="ic ic-plus"></i> Új tag</button></div></div>
    <div class="atable" style="margin-top:1.2rem">${tags.length ? tags.map(t => `<div class="arow"><span style="width:14px;height:14px;border-radius:50%;background:${esc(t.color)};box-shadow:0 0 10px ${esc(t.color)}"></span>
      <div class="who">${tagPill(t)}<small>${count(t.id)} tagnál</small></div>
      <div class="ac"><button class="btn plain sm" data-tedit="${esc(t.id)}"><i class="ic ic-pencil"></i> Szerkesztés</button><button class="btn danger sm" data-tdel="${esc(t.id)}">Törlés</button></div></div>`).join('')
      : '<div class="empty">Még nincs egy tag sem. Hozd létre az elsőt az „Új tag” gombbal!</div>'}</div></div>`;
  $('#newTag').onclick = () => tagModal();
  const pt = $('#presetTags'); if (pt) pt.onclick = async () => {
    const miss = TAG_PRESETS.filter(([n]) => !tags.some(t => t.name === n));
    if (!await confirmBox(`Létrehozod a(z) ${miss.length} HGWS alap taget?`, 'Létrehozás', false)) return;
    pt.disabled = true;
    try {
      const bt = FB.writeBatch(db), t0 = Date.now();
      miss.forEach(([name, color], i) => bt.set(FB.doc(FB.collection(db, 'tags')), { name, color, order: t0 + i, createdAt: FB.serverTimestamp() }));
      await bt.commit(); audit('tag.create', `${miss.length} HGWS alap tag`); toast(`${miss.length} tag létrehozva ✓`);
    } catch (e) { toast(errText(e), true); pt.disabled = false; }
  };
  $$('[data-tedit]', v).forEach(b => b.onclick = () => tagModal(tags.find(t => t.id === b.dataset.tedit)));
  $$('[data-tdel]', v).forEach(b => b.onclick = async () => {
    const t = tags.find(x => x.id === b.dataset.tdel), n = count(t.id);
    if (!await confirmBox(`Törlöd a(z) „${t.name}” taget?${n ? ` ${n} tagról is lekerül.` : ''}`, 'Törlés')) return;
    try {
      const bt = FB.writeBatch(db);
      [...C.S.users.values()].filter(u => (u.tags || []).includes(t.id)).forEach(u => bt.update(FB.doc(db, 'users', u.id), { tags: FB.arrayRemove(t.id) }));
      bt.delete(FB.doc(db, 'tags', t.id)); await bt.commit(); audit('tag.delete', t.name); toast('Tag törölve');
    } catch (e) { toast(errText(e), true); }
  });
}
export function tagModal(t) {
  let color = t?.color || TAG_COLORS[Math.floor(Math.random() * 8)];
  const el = modal({ title: t ? 'Tag szerkesztése' : 'Új tag', body: `
    <div class="field"><label>Név <em>(max. 24 karakter)</em></label><input class="inp" name="n" maxlength="24" value="${esc(t?.name || '')}" placeholder="pl. Locsolómester, VIP, Tesztelő"></div>
    <div class="field"><label>Szín</label><div class="swatches">${TAG_COLORS.map(c => `<button type="button" data-c="${c}" class="${c === color ? 'on' : ''}" style="background:${c}"></button>`).join('')}
      <label class="cpick" title="Egyéni szín"><input type="color" value="${esc(color)}"><i class="ic ic-palette"></i></label></div></div>
    <div class="field"><label>Előnézet</label><div class="tprev"><b>Locsoló Laci</b> <span data-prev></span></div></div>`,
    foot: `<button class="btn plain" data-x>Mégse</button><button class="btn goldb" data-save>${t ? 'Mentés' : 'Létrehozás'}</button>` });
  const n = el.querySelector('[name=n]'), pick = el.querySelector('input[type=color]');
  const prev = () => { el.querySelector('[data-prev]').innerHTML = tagPill({ name: n.value.trim() || 'Tag neve', color }); };
  el.querySelector('.swatches').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; color = b.dataset.c; pick.value = color; $$('.swatches [data-c]', el).forEach(x => x.classList.toggle('on', x === b)); prev(); };
  pick.oninput = () => { color = pick.value; $$('.swatches [data-c]', el).forEach(x => x.classList.remove('on')); prev(); };
  n.oninput = prev; prev(); setTimeout(() => n.focus(), 50);
  el.querySelector('[data-save]').onclick = async () => {
    const name = n.value.trim();
    if (!name) return toast('Adj nevet a tagnek.', true);
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return toast('Érvénytelen szín.', true);
    try {
      if (t) await FB.updateDoc(FB.doc(db, 'tags', t.id), { name, color });
      else await FB.addDoc(FB.collection(db, 'tags'), { name, color, order: Date.now(), createdAt: FB.serverTimestamp() });
      audit(t ? 'tag.edit' : 'tag.create', name);
      toast(t ? 'Tag mentve ✓' : 'Tag létrehozva ✓'); el.close();
    } catch (e) { toast(errText(e), true); }
  };
}
/* tagek kiosztása egy felhasználónak */
export function tagAssign(id) {
  const u = C.U(id), tags = C.S.tags;
  const has = new Set(u.tags || []);
  const el = modal({ title: 'Tagek – ' + u.name, body: tags.length ? `<p class="hint" style="margin-bottom:.8rem">Kattints a tagekre a ki- és bekapcsoláshoz (max. 10).</p>
    <div class="tagpick">${tags.map(t => `<button type="button" class="${has.has(t.id) ? 'on' : ''}" data-t="${esc(t.id)}" style="--tc:${esc(t.color)}"><i></i>${esc(t.name)}</button>`).join('')}</div>`
    : `<div class="empty">Még nincs egy tag sem.</div>`,
    foot: `<a class="btn plain l" href="#/admin/cimkek"><i class="ic ic-tag"></i> Tagek kezelése</a><button class="btn plain" data-x>Mégse</button>${tags.length ? '<button class="btn goldb" data-save>Mentés</button>' : ''}` });
  el.querySelector('.tagpick')?.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return;
    if (!b.classList.contains('on') && $$('.tagpick .on', el).length >= 10) return toast('Legfeljebb 10 tag lehet egy tagon.', true);
    b.classList.toggle('on'); });
  el.querySelector('[data-save]')?.addEventListener('click', async () => {
    const ids = $$('.tagpick .on', el).map(b => b.dataset.t);
    try { await FB.updateDoc(FB.doc(db, 'users', id), { tags: ids }); toast('Tagek mentve ✓'); el.close();
      const added = ids.filter(x => !has.has(x)).map(x => tags.find(t => t.id === x)?.name).filter(Boolean), removed = [...has].filter(x => !ids.includes(x)).map(x => tags.find(t => t.id === x)?.name).filter(Boolean);
      if (added.length || removed.length) audit('tag.assign', u.name, [added.length ? '+ ' + added.join(', ') : '', removed.length ? '− ' + removed.join(', ') : ''].filter(Boolean).join(' · '));
      if (added.length) notify(id, 'tag', `Új taget kaptál: ${added.join(', ')} 🏷️`, '#/profil/' + id); } catch (e) { toast(errText(e), true); }
  });
  el.querySelector('a[href="#/admin/cimkek"]')?.addEventListener('click', () => el.close());
}

export function modModal(id) {
  const u = C.U(id), muted = toDate(u.mutedUntil) > new Date();
  const el = modal({ title: 'Moderálás – ' + u.name, body: `
    <div style="display:flex;align-items:center;gap:.9rem">${avatar(u, 52)}<div><b style="font-size:1.05rem">${esc(u.name)}</b><div class="hint">${esc(roleOf(C.roleKey(u)).label)}${u.banned ? ' · <i class="ic ic-ban"></i> kitiltva' : ''}${muted ? ' · <i class="ic ic-volume-x"></i> némítva ' + timeLabel(u.mutedUntil) + '-ig' : ''}</div></div></div>
    ${C.can('moderate') ? `<div class="field"><label>Megjelenített név</label><div style="display:flex;gap:.5rem;flex-wrap:wrap"><input class="inp" name="nm" maxlength="32" value="${esc(u.name)}" style="flex:1;min-width:180px"><button class="btn plain sm" data-rn>Mentés</button><button class="btn danger sm" data-rst title="A nevet egy semleges „Tag-…” névre cseréli">Név törlése</button></div></div>` : ''}
    <div class="field"><label>Némítás <em>(nem írhat sehova, de olvashat)</em></label><div style="display:flex;gap:.4rem;flex-wrap:wrap">
      ${[['10 perc', 10], ['1 óra', 60], ['1 nap', 1440], ['1 hét', 10080]].map(([l, m]) => `<button class="btn plain sm" data-mute="${m}">${l}</button>`).join('')}
      ${muted ? '<button class="btn primary sm" data-mute="0">Némítás feloldása</button>' : ''}</div></div>
    <div class="field"><label>Kitiltás <em>(semmit nem lát a közösségből)</em></label><div>
      ${u.banned ? '<button class="btn primary sm" data-ban="0">Kitiltás feloldása</button>' : '<button class="btn danger sm" data-ban="1"><i class="ic ic-ban"></i> Kitiltás</button>'}</div></div>`,
    foot: '<button class="btn plain" data-x>Bezárás</button>' });
  const ref = FB.doc(db, 'users', id);
  const setName = async name => {
    name = name.trim();
    if (name.length < 2) return toast('A név legalább 2 karakter legyen.', true);
    if (reservedName(name) && C.S.owner?.uid !== id) return toast(RESERVED_MSG, true);
    if (badName(name)) return toast(badMsg(name), true);
    try { await FB.updateDoc(ref, { name, nameLower: name.toLowerCase() }); audit('user.rename', u.name, '→ ' + name); toast('Név módosítva ✓'); el.close(); } catch (e) { toast(errText(e), true); }
  };
  const rn = el.querySelector('[data-rn]'); if (rn) rn.onclick = () => setName(el.querySelector('[name=nm]').value);
  const rst = el.querySelector('[data-rst]'); if (rst) rst.onclick = () => setName('Tag-' + id.slice(0, 5));
  $$('[data-mute]', el).forEach(b => b.onclick = async () => {
    const m = +b.dataset.mute;
    try { await FB.updateDoc(ref, { mutedUntil: m ? FB.Timestamp.fromDate(new Date(Date.now() + m * 60e3)) : null }); audit(m ? 'user.mute' : 'user.unmute', u.name, m ? m + ' perc' : ''); toast(m ? 'Némítva 🔇' : 'Némítás feloldva'); el.close(); } catch (e) { toast(errText(e), true); }
  });
  $$('[data-ban]', el).forEach(b => b.onclick = async () => {
    const on = b.dataset.ban === '1';
    if (on && !await confirmBox(`Kitiltod ${u.name} felhasználót a közösségből?`, 'Kitiltás')) return;
    try { await FB.updateDoc(ref, { banned: on }); audit(on ? 'user.ban' : 'user.unban', u.name); toast(on ? 'Kitiltva ⛔' : 'Kitiltás feloldva'); el.close(); } catch (e) { toast(errText(e), true); }
  });
}

/* ================= CSATORNÁK ================= */
export async function defaultChannels() {
  const b = FB.writeBatch(db), t = FB.serverTimestamp();
  [['bejelentesek', 'bejelentések', 'Információ', 'announce', 'Hírek, premierek, fontos dolgok a HGWS-től.'],
   ['altalanos', 'általános', 'Beszélgetés', 'text', 'Itt mindenről lehet dumálni.'],
   ['filmek', 'filmek', 'Beszélgetés', 'text', 'Oszd meg és beszéljétek meg a HGWS filmeket! 🎬'],
   ['off-topic', 'off-topic', 'Beszélgetés', 'text', 'Minden más.']]
    .forEach(([id, name, category, type, topic], i) => b.set(FB.doc(db, 'channels', id), { name, category, type, topic, order: i * 10, createdAt: t }));
  await b.commit();
}

function channels(v) {
  C.setTitle('<i class="ic ic-settings"></i>', 'Csatornák kezelése');
  const list = C.S.channels;
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS</div>${tabs()}<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;flex-wrap:wrap"><div><h1 class="gold">Csatornák</h1>
    <p class="lead">A „Bejelentés” típusú csatornára csak adminok és moderátorok írhatnak.</p></div><button class="btn goldb" id="nc"><i class="ic ic-plus"></i> Új csatorna</button></div>
    ${list.length ? `<div class="atable">${list.map((c, i) => `<div class="arow"><div class="ord"><button data-up="${i}" ${i ? '' : 'disabled'}>▲</button><button data-dn="${i}" ${i < list.length - 1 ? '' : 'disabled'}>▼</button></div>
      <div class="who"><b>${c.type === 'announce' ? '<i class="ic ic-megaphone"></i>' : '#'} ${esc(c.name)}</b><small>${esc(c.category || '')}${c.topic ? ' · ' + esc(c.topic) : ''}</small></div>
      <div class="ac"><button class="btn plain sm" data-ed="${esc(c.id)}">Szerkesztés</button></div></div>`).join('')}</div>`
    : `<div class="empty"><div class="big">#</div>Még nincs csatorna.<br><button class="btn primary" id="def">Alap csatornák létrehozása</button></div>`}</div>`;
  $('#nc').onclick = () => channelModal();
  const d = $('#def'); if (d) d.onclick = () => defaultChannels().then(() => toast('Kész ✓')).catch(e => toast(errText(e), true));
  $$('[data-ed]', v).forEach(b => b.onclick = () => channelModal(list.find(c => c.id === b.dataset.ed)));
  $$('[data-up],[data-dn]', v).forEach(b => b.onclick = () => reorder('channels', list, +(b.dataset.up ?? b.dataset.dn), b.dataset.up != null ? -1 : 1));
}

async function reorder(col, list, i, dir) {
  const arr = [...list], j = i + dir; [arr[i], arr[j]] = [arr[j], arr[i]];
  const b = FB.writeBatch(db); arr.forEach((x, k) => { if (x.order !== k * 10) b.update(FB.doc(db, col, x.id), { order: k * 10 }); });
  try { await b.commit(); } catch (e) { toast(errText(e), true); }
}

export function channelModal(c) {
  const cats = [...new Set(C.S.channels.map(x => x.category).filter(Boolean))];
  const el = modal({ title: c ? 'Csatorna szerkesztése' : 'Új csatorna', body: `
    <div class="field"><label>Név</label><input class="inp" name="name" maxlength="40" value="${esc(c?.name || '')}" placeholder="pl. mémek"></div>
    <div class="field"><label>Téma <em>(a fejlécben látszik)</em></label><input class="inp" name="topic" maxlength="200" value="${esc(c?.topic || '')}"></div>
    <div class="grid2"><div class="field"><label>Kategória</label><input class="inp" name="cat" list="cats" maxlength="40" value="${esc(c?.category || 'Beszélgetés')}"><datalist id="cats">${cats.map(x => `<option>${esc(x)}</option>`).join('')}</datalist></div>
    <div class="field"><label>Típus</label><select class="inp" name="type"><option value="text">💬 Szöveges – mindenki írhat</option><option value="announce" ${c?.type === 'announce' ? 'selected' : ''}>📢 Bejelentés – csak admin/moderátor</option></select></div></div>
    <div class="field"><label>Ki látja? <em>(ha egy sincs bejelölve, mindenki; a tulaj és az admin mindig látja)</em></label><div class="rolechk">${rolesSorted().filter(([k]) => k !== 'owner' && k !== 'admin').map(([k, r]) => `<label class="chk"><input type="checkbox" name="vr" value="${esc(k)}" ${(c?.roles || []).includes(k) ? 'checked' : ''}> <b style="color:${esc(r.color)}">${esc(r.label)}</b></label>`).join('')}</div></div>`,
    foot: `${c ? '<button class="btn danger l" data-del>Törlés</button>' : ''}<button class="btn plain" data-x>Mégse</button><button class="btn goldb" data-ok>Mentés</button>` });
  el.querySelector('[data-ok]').onclick = async () => {
    const name = el.querySelector('[name=name]').value.trim().toLowerCase().replace(/\s+/g, '-');
    if (!name) return toast('Adj nevet a csatornának.', true);
    const data = { name, topic: el.querySelector('[name=topic]').value.trim(), category: el.querySelector('[name=cat]').value.trim() || 'Beszélgetés', type: el.querySelector('[name=type]').value, roles: [...el.querySelectorAll('[name=vr]:checked')].map(i => i.value) };
    try {
      audit(c ? 'channel.edit' : 'channel.create', '#' + data.name);
      if (c) await FB.updateDoc(FB.doc(db, 'channels', c.id), data);
      else { const ref = FB.doc(FB.collection(db, 'channels')); await FB.setDoc(ref, { ...data, order: (Math.max(0, ...C.S.channels.map(x => x.order || 0)) + 10), createdAt: FB.serverTimestamp() }); location.hash = '#/c/' + ref.id; }
      toast('Mentve ✓'); el.close();
    } catch (e) { toast(errText(e), true); }
  };
  const d = el.querySelector('[data-del]'); if (d) d.onclick = async () => {
    if (!await confirmBox(`Törlöd a #${c.name} csatornát? (A régi üzenetek nem fognak látszani.)`, 'Törlés')) return;
    try { await FB.deleteDoc(FB.doc(db, 'channels', c.id)); audit('channel.delete', '#' + c.name); toast('Törölve'); el.close(); if (location.hash === '#/c/' + c.id) location.hash = '#/'; } catch (e) { toast(errText(e), true); }
  };
}

/* ================= FILMEK ================= */
function films(v) {
  C.setTitle('<i class="ic ic-film"></i>', 'Filmek kezelése', 'Ami itt szerepel, az látszik a filmtárban és a főoldalon');
  const list = C.S.videos, pub = C.can('publishMedia');
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS</div>${tabs()}<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;flex-wrap:wrap"><div><h1 class="gold">Filmek</h1>
    <p class="lead">${pub ? 'A YouTube-linket a „Megjelent” bepipálása után mindenki látja, aki be van lépve. A főoldal csak a címet, a posztert és az állapotot mutatja.' : '<i class="ic ic-pencil"></i> <b>Szerkesztőként</b> az új filmek és a módosítások <b>jóváhagyásra</b> kerülnek egy adminhoz – csak utána jelennek meg.'}</p></div><button class="btn goldb" id="nf"><i class="ic ic-plus"></i> ${pub ? 'Új film' : 'Film beküldése'}</button></div>
    ${pub ? '' : mySubs('film')}
    ${list.length ? `<div class="atable">${list.map((x, i) => `<div class="arow" style="grid-template-columns:auto auto 1fr auto"><div class="ord">${pub ? `<button data-up="${i}" ${i ? '' : 'disabled'}>▲</button><button data-dn="${i}" ${i < list.length - 1 ? '' : 'disabled'}>▼</button>` : ''}</div>
      <div class="fthumb">${x.poster ? `<img src="${esc(x.poster)}" alt="" loading="lazy">` : ''}</div>
      <div class="who"><b>${x.series ? '<span style="color:var(--ink2)">↳</span> ' : ''}${esc(x.title)}</b><small>${esc([x.series ? (list.find(y => y.id === x.series)?.title || '?') + ' · ' + (x.season > 1 ? x.season + '. évad · ' : '') + (x.ep || '?') + '. rész' : '', x.isSeries ? 'Sorozat · ' + list.filter(y => y.series === x.id).length + ' rész' : '', x.kind, x.year, x.genre].filter(Boolean).join(' · '))}</small>
        <div>${x.featured ? '<span class="tg g"><i class="ic ic-star"></i> KIEMELT</span>' : ''}${x.promo ? '<span class="tg g"><i class="ic ic-megaphone"></i> REKLÁM</span>' : ''}${x.soon === false ? '<span class="tg ok">MEGJELENT</span>' : `<span class="tg b">${esc((x.status || STAGES[x.stage ?? 0]).toUpperCase())}</span>`}${x.hasVideo ? '<span class="tg"><i class="ic ic-play"></i> VIDEÓ</span>' : ''}${x.visible === false ? '<span class="tg">REJTETT</span>' : ''}</div></div>
      <div class="ac">${x.isSeries ? `<button class="btn plain sm" data-addep="${esc(x.id)}"><i class="ic ic-plus"></i> Rész</button>` : ''}<button class="btn plain sm" data-ed="${esc(x.id)}">Szerkesztés</button></div></div>`).join('')}</div>`
    : `<div class="empty"><div class="big"><i class="ic ic-clapperboard"></i></div>Még nincs film.${pub ? '<br><button class="btn primary" id="imp">A korábbi főoldali címek áthozása</button>' : ''}</div>`}</div>`;
  $('#nf').onclick = () => filmModal();
  const imp = $('#imp'); if (imp) imp.onclick = () => importFilms(imp);
  $$('[data-ed]', v).forEach(b => b.onclick = () => filmModal(list.find(x => x.id === b.dataset.ed)));
  $$('[data-addep]', v).forEach(b => b.onclick = () => filmModal(null, { series: b.dataset.addep }));
  $$('[data-up],[data-dn]', v).forEach(b => b.onclick = () => reorder('videos', list, +(b.dataset.up ?? b.dataset.dn), b.dataset.up != null ? -1 : 1));
}

const slug = s => (s || 'film').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'film';

/* élő premier segédek: datetime-local érték és a vetítésvezetőnek választható csapattagok */
const dtl = t => { if (!t) return ''; const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
function staffOpts(sel) { const me = C.uid(), l = [...C.S.users.values()].filter(u => !u.banned && (u.id === me || (u.role && u.role !== 'user'))).sort((a, b) => (b.id === me) - (a.id === me) || a.name.localeCompare(b.name, 'hu'));
  return l.map(u => `<option value="${esc(u.id)}"${(sel || me) === u.id ? ' selected' : ''}>${esc(u.name)}${u.id === me ? ' (te)' : ''}</option>`).join(''); }
async function filmModal(f, pre) {
  let src = {};
  if (f) { try { src = (await FB.getDoc(FB.doc(db, 'videoSources', f.id))).data() || {}; } catch (_) {} }
  const sers = C.S.videos.filter(x => x.isSeries && (!f || x.id !== f.id)), epNext = sid => Math.max(0, ...C.S.videos.filter(x => x.series === sid).map(x => x.ep || 0)) + 1;
  const ps = pre?.series && C.S.videos.find(x => x.id === pre.series);
  const d = f || { kind: ps ? ps.kind || 'Sorozat' : 'Film', year: String(new Date().getFullYear()), soon: true, stage: 0, visible: true, ...(ps ? { series: ps.id, season: 1, ep: epNext(ps.id), studios: ps.studios, genre: ps.genre } : {}) };
  let stage = d.stage ?? 0; const imgs = { poster: d.poster || '', banner: d.banner || '' };
  const el = modal({ title: f ? 'Film szerkesztése' : 'Új film', cls: 'wide', body: `
    <div class="grid2"><div class="field"><label>Cím *</label><input class="inp" name="title" maxlength="140" value="${esc(d.title || '')}"></div>
      <div class="field"><label>Alcím <em>(pl. angol cím)</em></label><input class="inp" name="en" maxlength="160" value="${esc(d.en || '')}"></div></div>
    <div class="grid2"><div class="field"><label>Típus</label><input class="inp" name="kind" list="kinds" value="${esc(d.kind || '')}"><datalist id="kinds"><option>Film</option><option>Anime</option><option>Sorozat</option><option>Trailer</option><option>Kisfilm</option><option>Játék</option></datalist></div>
      <div class="field"><label>Év · Hossz</label><div style="display:flex;gap:.5rem"><input class="inp" name="year" maxlength="10" value="${esc(d.year || '')}" placeholder="2026"><input class="inp" name="len" maxlength="30" value="${esc(d.len || '')}" placeholder="6 perc"></div></div></div>
    <div class="grid2"><div class="field"><label>Sorozat</label><select class="inp" name="series"><option value="">— önálló cím —</option>${sers.map(x => `<option value="${esc(x.id)}"${d.series === x.id ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select>
        <label class="chk" style="margin-top:.45rem"><input type="checkbox" name="isser" ${d.isSeries ? 'checked' : ''}> Ez maga egy sorozat (mappa a részeknek)</label></div>
      <div class="field" id="epf"><label>Évad · Rész</label><div style="display:flex;gap:.5rem"><input class="inp" type="number" min="1" max="99" name="season" value="${esc(String(d.season || 1))}" placeholder="évad"><input class="inp" type="number" min="0" max="9999" name="ep" value="${esc(String(d.ep || ''))}" placeholder="rész"></div></div></div>
    <div class="grid2"><div class="field"><label>Műfaj</label><input class="inp" name="genre" maxlength="80" value="${esc(d.genre || '')}" placeholder="Akció · Vígjáték"></div>
      <div class="field"><label>Premier dátuma <em>(nem kötelező)</em></label><input class="inp" type="date" name="premiere" value="${esc(d.premiere || '')}"></div></div>
    <div class="field pfset"><label class="chk"><input type="checkbox" name="live" ${d.liveAt ? 'checked' : ''}> Élő premier (közös bemutató a megadott időpontban)</label>
      <div class="grid2" id="livef"><div class="field"><label>Premier kezdete</label><input class="inp" type="datetime-local" name="liveAt" value="${esc(dtl(d.liveAt))}"></div>
        <div class="field"><label>Filmtárba kerül <em>(üresen: 24 órával a vége után)</em></label><input class="inp" type="datetime-local" name="releaseAt" value="${esc(dtl(d.releaseAt))}"></div>
        <div class="field"><label>Vetítésvezető</label><select class="inp" name="pMaster">${staffOpts(d.pMaster)}</select></div><div></div></div></div>
    <div class="field"><label>Stúdiók</label><div class="chips stchips" id="stc"></div><input class="inp" id="stin" list="stlist" maxlength="60" placeholder="Stúdió neve, majd Enter" style="margin-top:.4rem"><datalist id="stlist"></datalist></div>
    <div class="field"><label>Leírás</label><textarea class="inp" name="desc" rows="4" maxlength="1500">${esc(d.desc || '')}</textarea></div>
    <div class="field"><label>YouTube link <em>(a lejátszó a saját HGWS-felülettel játssza le)</em></label><input class="inp" name="yt" value="${esc(src.youtube ? 'https://youtu.be/' + src.youtube : '')}" placeholder="https://youtu.be/…  vagy  https://www.youtube.com/watch?v=…"><span class="hint" id="ytok"></span></div>
    <div class="field"><label>…vagy MP4 videó URL</label><input class="inp" name="mp4" value="${esc(src.mp4 || '')}" placeholder="videok/film.mp4"></div>
    <div class="field"><label>Felirat az MP4-hez <em>(.vtt vagy .srt link – a nézők a CC gombbal kapcsolhatják be, alapból ki van kapcsolva; YouTube-nál a YouTube saját feliratát használja)</em></label><input class="inp" name="vtt" value="${esc(src.vtt || '')}" placeholder="feliratok/film.hu.vtt"></div>
    <div class="field"><label>Gyártási fázis</label><div class="stagepick" id="sp"></div></div>
    <div class="grid2"><div class="field"><label>Állapot felirat</label><input class="inp" name="status" maxlength="40" value="${esc(d.status || STAGES[stage].toUpperCase())}"></div><div></div></div>
    <div class="checks"><label class="chk"><input type="checkbox" name="rel" ${d.soon === false ? 'checked' : ''}> Megjelent – megnézhető</label>
      <label class="chk"><input type="checkbox" name="feat" ${d.featured ? 'checked' : ''}> Kiemelt (nagy kártya a főoldalon)</label>
      <label class="chk"><input type="checkbox" name="vis" ${d.visible !== false ? 'checked' : ''}> Látható</label>
      <label class="chk"><input type="checkbox" name="promo" ${d.promo ? 'checked' : ''}> Reklámozás az oldalon (animált hirdetés)</label></div>
    ${['poster', 'banner'].map(k => `<div class="field"><label>${k === 'poster' ? 'Poszter <em>(16:9)</em>' : 'Kiemelt háttérkép <em>(ha üres, a poszter)</em>'}</label><div class="imgp" data-img="${k}"><div class="prev">nincs kép</div>
      <div class="c"><div class="r"><label class="btn plain sm">Kép feltöltése<input type="file" accept="image/*" hidden></label><button type="button" class="btn danger sm" data-clr>Törlés</button></div>
      <input class="inp" type="url" data-url placeholder="…vagy kép URL-je"><span class="hint" data-info></span></div></div></div>`).join('')}`,
    foot: `${f ? '<button class="btn danger l" data-del>Törlés</button>' : ''}<button class="btn plain" data-x>Mégse</button><button class="btn goldb" data-ok>Mentés</button>` });
  const q = n => el.querySelector(`[name=${n}]`);
  const liveUi = () => { el.querySelector('#livef').style.display = q('live').checked ? '' : 'none'; }; q('live').onchange = liveUi; liveUi();
  const serUi = () => { const s1 = q('series').value; el.querySelector('#epf').style.display = s1 ? '' : 'none'; q('isser').closest('label').style.display = s1 ? 'none' : ''; };
  q('series').onchange = () => { const s1 = q('series').value, sr = C.S.videos.find(x => x.id === s1); if (sr && !f) { q('ep').value = epNext(s1); if (!q('kind').value || q('kind').value === 'Film') q('kind').value = sr.kind || 'Sorozat'; } serUi(); };
  q('isser').onchange = () => { if (q('isser').checked && (!q('kind').value || q('kind').value === 'Film')) q('kind').value = 'Sorozat'; };
  serUi();
  /* stúdiók: saját nevek begépelése, a korábban használtak felajánlva */
  const studios = Array.isArray(d.studios) ? [...d.studios] : ['HGWS Studios'], stIn = el.querySelector('#stin');
  const known = () => [...new Set(['HGWS Studios', ...C.S.videos.flatMap(x => Array.isArray(x.studios) ? x.studios : [])])].filter(x => !studios.includes(x)).sort((a, b) => a.localeCompare(b, 'hu'));
  const paintSt = () => { el.querySelector('#stc').innerHTML = studios.map((x, i) => `<span class="chip" style="padding-left:.7rem">${esc(x)}<button type="button" data-rs="${i}" title="Eltávolítás">×</button></span>`).join('');
    el.querySelector('#stlist').innerHTML = known().map(x => `<option value="${esc(x)}">`).join(''); };
  const addSt = () => { const v = stIn.value.replace(/\s+/g, ' ').trim().replace(/[,;]+$/, '').trim(); stIn.value = ''; if (!v || studios.length >= 12) return; if (!studios.some(x => x.toLowerCase() === v.toLowerCase())) studios.push(v); paintSt(); };
  stIn.onkeydown = e => { if (e.key === 'Enter' || e.key === ',' || e.key === ';') { e.preventDefault(); addSt(); } else if (e.key === 'Backspace' && !stIn.value && studios.length) { studios.pop(); paintSt(); } };
  stIn.onchange = () => { if (known().includes(stIn.value.trim())) addSt(); };
  stIn.onblur = addSt;
  el.querySelector('#stc').onclick = e => { const b = e.target.closest('[data-rs]'); if (b) { studios.splice(+b.dataset.rs, 1); paintSt(); } };
  paintSt();
  const paint = () => { el.querySelector('#sp').innerHTML = STAGES.map((s, i) => `<button type="button" data-st="${i}" class="${i < stage ? 'done' : i === stage ? 'now' : ''}">${i < stage ? '✓ ' : i === stage ? '● ' : ''}${s.toUpperCase()}</button>`).join(''); };
  paint();
  el.querySelector('#sp').onclick = e => { const b = e.target.closest('[data-st]'); if (!b) return; const prev = STAGES[stage].toUpperCase(); stage = +b.dataset.st; paint(); if (!q('status').value || q('status').value === prev) q('status').value = STAGES[stage].toUpperCase(); };
  const ytChk = () => { const v = q('yt').value.trim(), id = ytId(v); el.querySelector('#ytok').textContent = !v ? '' : id ? '✅ YouTube videó: ' + id : '⚠️ Ez nem tűnik YouTube-linknek'; };
  q('yt').oninput = ytChk; ytChk();
  const setImg = (k, s) => { imgs[k] = s || ''; const b = el.querySelector(`[data-img=${k}]`), p = b.querySelector('.prev');
    p.style.backgroundImage = s ? `url("${s.replace(/"/g, '%22')}")` : ''; p.textContent = s ? '' : 'nincs kép';
    b.querySelector('[data-url]').value = s && !s.startsWith('data:') ? s : '';
    b.querySelector('[data-info]').textContent = s && s.startsWith('data:') ? `Feltöltött kép · ${Math.round(s.length * .75 / 1024)} KB` : ''; };
  ['poster', 'banner'].forEach(k => { setImg(k, imgs[k]); const b = el.querySelector(`[data-img=${k}]`);
    b.querySelector('input[type=file]').onchange = async e => { const fl = e.target.files[0]; e.target.value = ''; if (!fl) return; try { setImg(k, await compress(fl, k === 'banner' ? 1920 : 1280)); } catch (_) { toast('A képet nem sikerült beolvasni.', true); } };
    b.querySelector('[data-url]').onchange = e => setImg(k, e.target.value.trim());
    b.querySelector('[data-clr]').onclick = () => setImg(k, ''); });
  el.querySelector('[data-ok]').onclick = async () => {
    const title = q('title').value.trim(); if (!title) return toast('Add meg a címet.', true);
    const ytRaw = q('yt').value.trim(), yt = ytId(ytRaw);
    if (ytRaw && !yt) return toast('A YouTube-link nem érvényes.', true);
    const mp4 = q('mp4').value.trim(), vtt = q('vtt').value.trim();
    const data = { title, en: q('en').value.trim(), kind: q('kind').value.trim() || 'Film', year: q('year').value.trim(), len: q('len').value.trim(),
      genre: q('genre').value.trim(), studios: (addSt(), studios.slice(0, 12)), premiere: q('premiere').value, desc: q('desc').value.trim(), status: q('status').value.trim().toUpperCase(), stage,
      soon: !q('rel').checked, featured: q('feat').checked, visible: q('vis').checked, promo: q('promo').checked,
      series: q('series').value, isSeries: !q('series').value && q('isser').checked, season: Math.max(1, parseInt(q('season').value) || 1), ep: Math.max(0, parseInt(q('ep').value) || 0), hasVideo: !!(yt || mp4), poster: imgs.poster, banner: imgs.banner, updatedAt: FB.serverTimestamp() };
    const live = q('live').checked, liveAt = live ? Date.parse(q('liveAt').value) : NaN, relAt = live && q('releaseAt').value ? Date.parse(q('releaseAt').value) : NaN;
    if (live && !isFinite(liveAt)) return toast('Add meg a premier kezdetét.', true);
    if (live && !(yt || mp4)) return toast('Az élő premierhez kell a YouTube-link (vagy MP4).', true);
    if (live && isFinite(relAt) && relAt < liveAt) return toast('A filmtárba kerülés nem lehet a premier előtt.', true);
    if (live) { data.liveAt = liveAt; data.releaseAt = isFinite(relAt) ? relAt : FB.deleteField(); data.pMaster = q('pMaster').value || C.uid(); data.soon = true; }
    else if (f?.liveAt) { data.liveAt = FB.deleteField(); data.releaseAt = FB.deleteField(); data.pMaster = FB.deleteField(); }
    const id = f ? f.id : (() => { let b = slug(title), s = b, n = 2; while (C.S.videos.some(x => x.id === s)) s = b + '-' + n++; return s; })();
    if (!C.can('publishMedia')) { if (live) { data.liveAt = liveAt; data.releaseAt = isFinite(relAt) ? relAt : null; data.pMaster = q('pMaster').value || C.uid(); }
      const { updatedAt, ...clean } = data; for (const k of ['liveAt', 'releaseAt', 'pMaster']) if (clean[k] && typeof clean[k] === 'object') delete clean[k];
      try { await submit({ type: 'film', action: f ? 'update' : 'create', targetId: id, title, data: clean, src: { youtube: yt, mp4, vtt } }); el.close(); } catch (e) { toast(errText(e), true); }
      return;
    }
    if (!f) { data.order = Math.max(-10, ...C.S.videos.map(x => x.order || 0)) + 10; data.createdAt = FB.serverTimestamp(); }
    try {
      const b = FB.writeBatch(db);
      b.set(FB.doc(db, 'videos', id), data, { merge: true });
      b.set(FB.doc(db, 'videoSources', id), { youtube: yt, mp4, vtt });
      if (live) { const pr = FB.doc(db, 'premieres', id); if (!f?.liveAt || f.liveAt !== liveAt) b.set(pr, { master: data.pMaster, liveAt, state: 'auto', t: 0, at: FB.serverTimestamp(), locked: true, members: {} }); else b.set(pr, { master: data.pMaster, liveAt }, { merge: true }); }
      else if (f?.liveAt) b.delete(FB.doc(db, 'premieres', id));
      if (data.featured) C.S.videos.filter(x => x.featured && x.id !== id).forEach(x => b.update(FB.doc(db, 'videos', x.id), { featured: false }));
      await b.commit(); audit(f ? 'film.edit' : 'film.create', title); toast('Mentve ✓'); el.close();
    } catch (e) { toast(errText(e), true); }
  };
  const del = el.querySelector('[data-del]'); if (del) del.onclick = async () => {
    if (!await confirmBox(`Törlöd: „${f.title}”?${C.can('publishMedia') ? '' : ' (Jóváhagyásra megy egy adminhoz.)'}`, 'Törlés')) return;
    if (!C.can('publishMedia')) { try { await submit({ type: 'film', action: 'delete', targetId: f.id, title: f.title, data: {}, src: {} }); el.close(); } catch (e) { toast(errText(e), true); } return; }
    try { const b = FB.writeBatch(db); b.delete(FB.doc(db, 'videos', f.id)); b.delete(FB.doc(db, 'videoSources', f.id)); if (f.liveAt) b.delete(FB.doc(db, 'premieres', f.id)); await b.commit(); audit('film.delete', f.title); toast('Törölve'); el.close(); } catch (e) { toast(errText(e), true); }
  };
}

async function importFilms(btn) {
  btn.disabled = true;
  try {
    const seed = await (await fetch('./adat/seed-films.json', { cache: 'no-store' })).json();
    const list = seed.films || [], banner = seed.banner || '';
    if (!list.length) throw new Error('Nincs áthozható cím.');
    const b = FB.writeBatch(db), t = FB.serverTimestamp();
    list.forEach((x, i) => {
      const id = x.id || slug(x.title);
      b.set(FB.doc(db, 'videos', id), { title: x.title || '', en: x.en || '', kind: x.kind || 'Film', year: x.year || '', len: x.len || '', genre: x.genre || '',
        premiere: '', desc: x.desc || '', status: x.status || '', stage: x.stage ?? 0, order: i * 10, soon: x.soon !== false, featured: i === 0, visible: true,
        hasVideo: !!(x.youtube || x.mp4), poster: x.poster || '', banner: i === 0 ? banner : '', createdAt: t, updatedAt: t });
      b.set(FB.doc(db, 'videoSources', id), { youtube: x.youtube || '', mp4: x.mp4 || '' });
    });
    await b.commit(); toast(`${list.length} cím áthozva ✓`);
  } catch (e) { toast(errText(e), true); btn.disabled = false; }
}

/* ================= ZENÉK ================= */
function music(v) {
  C.setTitle('<i class="ic ic-music"></i>', 'Zenék kezelése');
  const list = C.S.music, pub = C.can('publishMedia');
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS</div>${tabs()}<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;flex-wrap:wrap"><div><h1 class="gold">Zenék</h1>
    <p class="lead">1. Töltsd fel az mp3-at a GitHubon a <b>zene</b> mappába (<a href="https://github.com/${githubRepo}/upload/main/zene" target="_blank" rel="noopener">feltöltés itt ↗</a> – behúzod, majd „Commit changes”).<br>2. Pár perc múlva itt az „Új zene” gombnál kiválaszthatod.</p></div><button class="btn goldb" id="nm"><i class="ic ic-plus"></i> ${pub ? 'Új zene' : 'Zene beküldése'}</button></div>
    ${pub ? '' : mySubs('music')}
    ${list.length ? `<div class="atable">${list.map((t, i) => `<div class="arow" style="grid-template-columns:auto auto 1fr auto"><div class="ord">${pub ? `<button data-up="${i}" ${i ? '' : 'disabled'}>▲</button><button data-dn="${i}" ${i < list.length - 1 ? '' : 'disabled'}>▼</button>` : ''}</div>
      <span class="pc" style="width:52px;height:52px;${t.cover ? `background-image:url('${esc(t.cover)}')` : ''}"></span>
      <div class="who"><b>${esc(t.title)}</b><small>${esc(t.artist || 'HGWS')} · ${esc(t.src)}</small>${t.visible === false ? '<div><span class="tg">REJTETT</span></div>' : ''}</div>
      <div class="ac"><button class="btn plain sm" data-ed="${esc(t.id)}">Szerkesztés</button></div></div>`).join('')}</div>`
    : '<div class="empty"><div class="big"><i class="ic ic-music"></i></div>Még nincs zene.</div>'}</div>`;
  $('#nm').onclick = () => musicModal();
  $$('[data-ed]', v).forEach(b => b.onclick = () => musicModal(list.find(x => x.id === b.dataset.ed)));
  $$('[data-up],[data-dn]', v).forEach(b => b.onclick = () => reorder('music', list, +(b.dataset.up ?? b.dataset.dn), b.dataset.up != null ? -1 : 1));
}

async function repoFiles() {
  try {
    const r = await fetch(`https://api.github.com/repos/${githubRepo}/contents/zene`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return [];
    return (await r.json()).filter(f => f.type === 'file' && /\.(mp3|m4a|aac|ogg|oga|wav|flac|webm|opus)$/i.test(f.name)).map(f => f.path);
  } catch (_) { return []; }
}

async function musicModal(t) {
  const d = t || { visible: true };
  let cover = d.cover || '';
  const el = modal({ title: t ? 'Zene szerkesztése' : 'Új zene', body: `
    <div class="grid2"><div class="field"><label>Cím *</label><input class="inp" name="title" maxlength="120" value="${esc(d.title || '')}"></div>
      <div class="field"><label>Előadó</label><input class="inp" name="artist" maxlength="120" value="${esc(d.artist || '')}" placeholder="HGWS"></div></div>
    <div class="field"><label>Zenefájl</label><select class="inp" name="pick"><option value="">Betöltés…</option></select>
      <input class="inp" name="src" value="${esc(d.src || '')}" placeholder="zene/szam.mp3  vagy  https://…/szam.mp3" style="margin-top:.4rem">
      <span class="hint">Válassz a feltöltött fájlok közül, vagy írj be egy linket. Az újonnan feltöltött fájl pár perc múlva jelenik meg a listában.</span>
      <audio controls preload="none" style="width:100%;margin-top:.4rem" ${d.src ? `src="${esc(d.src)}"` : ''}></audio></div>
    <div class="field"><label>Borító <em>(négyzetes kép, nem kötelező)</em></label><div class="imgp"><div class="prev" style="aspect-ratio:1;max-width:140px"></div>
      <div class="c"><div class="r"><label class="btn plain sm">Kép feltöltése<input type="file" accept="image/*" hidden></label><button type="button" class="btn danger sm" data-clr>Törlés</button></div></div></div></div>
    <label class="chk"><input type="checkbox" name="vis" ${d.visible !== false ? 'checked' : ''}> Látható</label>`,
    foot: `${t ? '<button class="btn danger l" data-del>Törlés</button>' : ''}<button class="btn plain" data-x>Mégse</button><button class="btn goldb" data-ok>Mentés</button>` });
  const q = n => el.querySelector(`[name=${n}]`), au = el.querySelector('audio'), prev = el.querySelector('.prev');
  const paintCover = () => { prev.style.backgroundImage = cover ? `url("${cover.replace(/"/g, '%22')}")` : ''; prev.textContent = cover ? '' : 'nincs kép'; };
  paintCover();
  el.querySelector('input[type=file]').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { cover = await compress(f, 600); paintCover(); } catch (_) { toast('A képet nem sikerült beolvasni.', true); } };
  el.querySelector('[data-clr]').onclick = () => { cover = ''; paintCover(); };
  q('src').onchange = () => { au.src = q('src').value.trim(); };
  repoFiles().then(files => {
    const sel = q('pick');
    sel.innerHTML = `<option value="">${files.length ? '— Válassz a zene mappából —' : '(a zene mappában még nincs fájl)'}</option>` + files.map(f => `<option ${f === d.src ? 'selected' : ''}>${esc(f)}</option>`).join('');
    sel.onchange = () => { if (!sel.value) return; q('src').value = sel.value; au.src = sel.value;
      if (!q('title').value) q('title').value = sel.value.split('/').pop().replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '); };
  });
  el.querySelector('[data-ok]').onclick = async () => {
    const title = q('title').value.trim(), src = q('src').value.trim();
    if (!title) return toast('Add meg a címet.', true);
    if (!src) return toast('Válassz zenefájlt vagy adj meg linket.', true);
    const data = { title, artist: q('artist').value.trim(), src, cover, visible: q('vis').checked, updatedAt: FB.serverTimestamp() };
    if (!C.can('publishMedia')) {
      const { updatedAt, ...clean } = data; for (const k of ['liveAt', 'releaseAt', 'pMaster']) if (clean[k] && typeof clean[k] === 'object') delete clean[k];
      try { await submit({ type: 'music', action: t ? 'update' : 'create', targetId: t?.id || '', title, data: clean, src: {} }); el.close(); } catch (e) { toast(errText(e), true); }
      return;
    }
    try {
      if (t) await FB.updateDoc(FB.doc(db, 'music', t.id), data);
      else await FB.addDoc(FB.collection(db, 'music'), { ...data, order: Math.max(-10, ...C.S.music.map(x => x.order || 0)) + 10, createdAt: FB.serverTimestamp() });
      audit(t ? 'music.edit' : 'music.create', title); toast('Mentve ✓'); el.close();
    } catch (e) { toast(errText(e), true); }
  };
  const del = el.querySelector('[data-del]'); if (del) del.onclick = async () => {
    if (!await confirmBox(`Törlöd: „${t.title}”? (A fájl a GitHubon marad.)${C.can('publishMedia') ? '' : ' Jóváhagyásra megy egy adminhoz.'}`, 'Törlés')) return;
    if (!C.can('publishMedia')) { try { await submit({ type: 'music', action: 'delete', targetId: t.id, title: t.title, data: {}, src: {} }); el.close(); } catch (e) { toast(errText(e), true); } return; }
    try { await FB.deleteDoc(FB.doc(db, 'music', t.id)); audit('music.delete', t.title); toast('Törölve'); el.close(); } catch (e) { toast(errText(e), true); }
  };
}

/* ================= BEKÜLDÉSEK ÉS JÓVÁHAGYÁSOK ================= */
const ACT = { create: 'Új', update: 'Módosítás', delete: 'Törlés' };
const TYPE = { film: 'Film', music: 'Zene' };
const ST = { pending: ['<i class="ic ic-hourglass"></i> JÓVÁHAGYÁSRA VÁR', 'b'], approved: ['<i class="ic ic-check"></i> JÓVÁHAGYVA', 'ok'], rejected: ['<i class="ic ic-x"></i> ELUTASÍTVA', 'red'] };
/* szerkesztő: film/zene beküldése jóváhagyásra */
async function submit(x) {
  await FB.addDoc(FB.collection(db, 'submissions'), { ...x, by: C.uid(), at: FB.serverTimestamp(), status: 'pending' });
  toast('Beküldve – egy admin hagyja jóvá ✓');
  audit('media.submit', x.title, `${TYPE[x.type]} · ${ACT[x.action]}`);
  [...C.S.users.values()].filter(u => u.id === OWNER_UID || roleOf(u.role).perms?.publishMedia).forEach(u => notify(u.id, 'approve', `${C.S.me.name} beküldött: ${ACT[x.action]} ${x.type === 'film' ? 'film' : 'zene'} – ${x.title}`, '#/admin/jovahagyas'));
}
/* a szerkesztő saját beküldései a film / zene oldal tetején */
function mySubs(type) {
  const l = Q.subs.filter(s => s.type === type).slice(0, 8);
  if (!l.length) return '';
  return `<div class="subbox"><h3>Beküldéseid</h3>${l.map(s => `<div class="subrow"><span class="tg ${ST[s.status]?.[1] || ''}">${ST[s.status]?.[0] || s.status}</span>
    <b>${ACT[s.action] || ''}: ${esc(s.title || '')}</b><small>${timeLabel(s.at)}${s.note ? ' · „' + esc(s.note) + '”' : ''}</small></div>`).join('')}</div>`;
}
function approvals(v) {
  C.setTitle('<i class="ic ic-circle-check"></i>', 'Jóváhagyások');
  const subs = Q.subs.filter(s => s.status === 'pending'), reqs = Q.reqs.filter(r => r.status === 'pending');
  const pub = C.can('publishMedia'), own = C.isOwner();
  const subRow = s => {
    const u = C.U(s.by), d = s.data || {};
    const pic = s.type === 'film' ? d.poster : d.cover;
    return `<div class="apcard"><div class="aph"><span class="tg">${TYPE[s.type]}</span><span class="tg ${s.action === 'delete' ? 'red' : s.action === 'create' ? 'ok' : 'b'}">${ACT[s.action]}</span>
      <small>${avatar(u, 22)} <b>${esc(u.name)}</b> · ${timeLabel(s.at)}</small></div>
      <div class="apb">${pic ? `<div class="appic" style="background-image:url('${esc(pic)}')"></div>` : ''}<div>
        <h4>${esc(s.title || d.title || '')}</h4>
        ${s.action === 'delete' ? '<p class="hint">A szerkesztő ennek a törlését kéri.</p>' : s.type === 'film'
          ? `<p class="hint">${esc([d.kind, d.year, d.len, d.genre, ...(Array.isArray(d.studios) ? d.studios : [])].filter(Boolean).join(' · '))}${d.soon === false ? ' · <b>MEGJELENT</b>' : ' · ' + esc(d.status || '')}</p>${d.desc ? `<p class="apdesc">${esc(d.desc)}</p>` : ''}
             <p class="hint">${s.src?.youtube ? '<i class="ic ic-play"></i> YouTube: ' + esc(s.src.youtube) : s.src?.mp4 ? '<i class="ic ic-play"></i> MP4: ' + esc(s.src.mp4) : 'Nincs videó'}</p>`
          : `<p class="hint">${esc(d.artist || 'HGWS')} · ${esc(d.src || '')}</p>${d.src ? `<audio controls preload="none" src="${esc(d.src)}" style="width:100%;max-width:360px;margin-top:.4rem"></audio>` : ''}`}
      </div></div>
      ${pub ? `<div class="apf"><input class="inp" data-note="${esc(s.id)}" placeholder="Megjegyzés (nem kötelező)…" maxlength="200"><button class="btn danger sm" data-rej="${esc(s.id)}">Elutasítás</button><button class="btn goldb sm" data-ok="${esc(s.id)}"><i class="ic ic-check"></i> Jóváhagyás</button></div>` : ''}</div>`;
  };
  const reqRow = r => {
    const u = C.U(r.target), by = C.U(r.by);
    return `<div class="apcard"><div class="aph"><span class="tg g"><i class="ic ic-crown"></i> RANGKÉRELEM</span><small>${avatar(by, 22)} <b>${esc(by.name)}</b> kérte · ${timeLabel(r.at)}</small></div>
      <div class="apb"><div style="display:flex;align-items:center;gap:.8rem">${avatar(u, 44)}<div><h4>${esc(u.name)}</h4>
        <p class="hint">${esc(roleOf(r.prev || 'user').label)} → <b style="color:${roleOf(r.role).color}">${esc(roleOf(r.role).label)}</b></p></div></div></div>
      <div class="apf"><button class="btn danger sm" data-rrej="${esc(r.id)}">Elutasítás</button><button class="btn goldb sm" data-rok="${esc(r.id)}"><i class="ic ic-check"></i> Jóváhagyás</button></div></div>`;
  };
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS</div>${tabs()}<h1 class="gold">Jóváhagyások</h1>
    <p class="lead">${own ? 'Itt látod az adminok rangkérelmeit és a szerkesztők film- és zenebeküldéseit.' : pub ? 'A szerkesztők film- és zenebeküldései. Jóváhagyás után azonnal megjelennek az oldalon.' : 'A beküldéseid és kérelmeid állapota.'}</p>
    ${own || reqs.length ? `<h2 class="aps"><i class="ic ic-crown"></i> Rangkérelmek <span class="cnt">${reqs.length}</span></h2>${reqs.length ? (own ? reqs.map(reqRow).join('') : reqs.map(r => `<div class="subrow"><span class="tg b"><i class="ic ic-hourglass"></i> VÁR</span><b>${esc(C.U(r.target).name)} → ${esc(roleOf(r.role).label)}</b><small>${timeLabel(r.at)}</small></div>`).join('')) : '<div class="empty sm">Nincs függő rangkérelem.</div>'}` : ''}
    ${pub || C.can('submitMedia') ? `<h2 class="aps"><i class="ic ic-clapperboard"></i> Film- és zenebeküldések <span class="cnt">${subs.length}</span></h2>${pub ? (subs.length ? subs.map(subRow).join('') : '<div class="empty sm">Nincs jóváhagyásra váró beküldés.</div>') : mySubs('film') + mySubs('music') || '<div class="empty sm">Még nem küldtél be semmit.</div>'}` : ''}
  </div>`;
  $$('[data-ok]', v).forEach(b => b.onclick = () => approve(subs.find(s => s.id === b.dataset.ok), b));
  $$('[data-rej]', v).forEach(b => b.onclick = async () => {
    const s = subs.find(x => x.id === b.dataset.rej), note = v.querySelector(`[data-note="${s.id}"]`)?.value.trim() || '';
    if (!await confirmBox(`Elutasítod: „${s.title}”?`, 'Elutasítás')) return;
    try { await FB.updateDoc(FB.doc(db, 'submissions', s.id), { status: 'rejected', reviewedBy: C.uid(), reviewedAt: FB.serverTimestamp(), note }); toast('Elutasítva');
      audit('media.reject', s.title, note); notify(s.by, 'reject', `Elutasítva: ${s.title}${note ? ' – „' + note + '”' : ''}`, '#/admin/jovahagyas'); } catch (e) { toast(errText(e), true); }
  });
  $$('[data-rok]', v).forEach(b => b.onclick = async () => {
    const r = reqs.find(x => x.id === b.dataset.rok); b.disabled = true;
    try {
      const bt = FB.writeBatch(db);
      bt.update(FB.doc(db, 'users', r.target), { role: r.role });
      bt.update(FB.doc(db, 'roleRequests', r.id), { status: 'approved', reviewedAt: FB.serverTimestamp() });
      await bt.commit(); toast(`${C.U(r.target).name} mostantól ${roleOf(r.role).label} ✓`);
      audit('role.approve', C.U(r.target).name, `→ ${roleOf(r.role).label} (kérte: ${C.U(r.by).name})`);
      notify(r.target, 'role', `Új rangot kaptál: ${roleOf(r.role).label} 👑`, '#/profil/' + r.target);
      notify(r.by, 'approve', `A tulaj jóváhagyta: ${C.U(r.target).name} → ${roleOf(r.role).label}`, '#/admin/tagok');
    } catch (e) { toast(errText(e), true); b.disabled = false; }
  });
  $$('[data-rrej]', v).forEach(b => b.onclick = async () => {
    const r = reqs.find(x => x.id === b.dataset.rrej);
    try { await FB.updateDoc(FB.doc(db, 'roleRequests', r.id), { status: 'rejected', reviewedAt: FB.serverTimestamp() }); toast('Rangkérelem elutasítva');
      audit('role.reject', C.U(r.target).name, `→ ${roleOf(r.role).label}`); notify(r.by, 'reject', `A tulaj elutasította: ${C.U(r.target).name} → ${roleOf(r.role).label}`, '#/admin/jovahagyas'); } catch (e) { toast(errText(e), true); }
  });
}
async function approve(s, btn) {
  btn.disabled = true;
  const note = document.querySelector(`[data-note="${s.id}"]`)?.value.trim() || '';
  const bt = FB.writeBatch(db), t = FB.serverTimestamp(), d = { ...(s.data || {}) };
  try {
    if (s.type === 'film') {
      if (s.action === 'delete') { bt.delete(FB.doc(db, 'videos', s.targetId)); bt.delete(FB.doc(db, 'videoSources', s.targetId)); if (C.S.videos.find(x => x.id === s.targetId)?.liveAt) bt.delete(FB.doc(db, 'premieres', s.targetId)); }
      else {
        let id = s.targetId || slug(s.title);
        if (s.action === 'create') { const b = id; let n = 2; while (C.S.videos.some(x => x.id === id)) id = b + '-' + n++; d.order = Math.max(-10, ...C.S.videos.map(x => x.order || 0)) + 10; d.createdAt = t; }
        bt.set(FB.doc(db, 'videos', id), { ...d, updatedAt: t }, { merge: true });
        bt.set(FB.doc(db, 'videoSources', id), { youtube: s.src?.youtube || '', mp4: s.src?.mp4 || '', vtt: s.src?.vtt || '' });
        if (d.liveAt) { if (d.releaseAt == null) delete d.releaseAt; const old = C.S.videos.find(x => x.id === id); if (old?.liveAt !== d.liveAt) bt.set(FB.doc(db, 'premieres', id), { master: d.pMaster || C.uid(), liveAt: d.liveAt, state: 'auto', t: 0, at: t, locked: true, members: {} }); }
        if (d.featured) C.S.videos.filter(x => x.featured && x.id !== id).forEach(x => bt.update(FB.doc(db, 'videos', x.id), { featured: false }));
      }
    } else {
      if (s.action === 'delete') bt.delete(FB.doc(db, 'music', s.targetId));
      else if (s.action === 'update' && C.S.music.some(x => x.id === s.targetId)) bt.update(FB.doc(db, 'music', s.targetId), { ...d, updatedAt: t });
      else bt.set(FB.doc(FB.collection(db, 'music')), { ...d, order: Math.max(-10, ...C.S.music.map(x => x.order || 0)) + 10, createdAt: t, updatedAt: t });
    }
    bt.update(FB.doc(db, 'submissions', s.id), { status: 'approved', reviewedBy: C.uid(), reviewedAt: t, note });
    await bt.commit(); toast('Jóváhagyva – kint van az oldalon ✓');
    audit('media.approve', s.title, `${TYPE[s.type]} · ${ACT[s.action]}`); notify(s.by, 'approve', `Jóváhagyva: ${s.title} ✓${note ? ' – „' + note + '”' : ''}`, s.type === 'film' && s.action !== 'delete' ? '#/tar' : '#/admin/jovahagyas');
  } catch (e) { toast(errText(e), true); btn.disabled = false; }
}

/* ================= RANGOK SZERKESZTÉSE (csak a tulaj) ================= */
function rolesPage(v) {
  C.setTitle('<i class="ic ic-crown"></i>', 'Rangok', 'Rangok létrehozása és módosítása');
  const count = k => [...C.S.users.values()].filter(u => C.roleKey(u) === k).length;
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS · CSAK A TULAJ</div>${tabs()}<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;flex-wrap:wrap">
    <div><h1 class="gold">Rangok</h1><p class="lead">Itt hozhatsz létre új rangokat, és módosíthatod a meglévők nevét, színét, szintjét és jogait. A <b>szint</b> dönti el, ki kit moderálhat: mindenki csak a nála alacsonyabb szintűeket. A <i class="ic ic-crown"></i> Tulaj rang a tiéd, be van égetve – senki nem módosíthatja.</p></div>
    <button class="btn goldb" id="newRole"><i class="ic ic-plus"></i> Új rang</button></div>
    <div class="atable" style="margin-top:1.2rem">${rolesSorted().map(([k, r]) => `<div class="arow">
      <span class="rdot" style="background:${esc(r.color)};box-shadow:0 0 12px ${esc(r.color)}"></span>
      <div class="who"><b style="color:${esc(r.color)}">${k === 'owner' ? '<i class="ic ic-crown"></i> ' : ''}${esc(r.label)}</b><small>Szint: ${r.rank} · ${count(k)} fő${SYSTEM_ROLES.includes(k) ? ' · alap rang' : ' · egyedi rang'}</small>
        <div class="permlist">${k === 'owner' ? '<span class="tg g">MINDEN JOG</span>' : PERMS.filter(([p]) => r.perms?.[p]).map(([, l]) => `<span class="tg">${esc(l)}</span>`).join('') || '<span class="hint">Nincs külön joga (csevegés, filmnézés, értékelés)</span>'}</div></div>
      <div class="ac">${k === 'owner' ? '<span class="tg g"><i class="ic ic-lock"></i> BEÉGETVE</span>' : `<button class="btn plain sm" data-redit="${k}"><i class="ic ic-pencil"></i> Szerkesztés</button>`}</div></div>`).join('')}</div></div>`;
  $('#newRole').onclick = () => roleModal();
  $$('[data-redit]', v).forEach(b => b.onclick = () => roleModal(b.dataset.redit));
}
function roleModal(k) {
  const r = k ? roleOf(k) : { label: '', color: TAG_COLORS[4], rank: 30, perms: {} }, sys = SYSTEM_ROLES.includes(k);
  let color = r.color;
  const el = modal({ title: k ? 'Rang szerkesztése' : 'Új rang', body: `
    <div class="grid2"><div class="field"><label>Név <em>(max. 24)</em></label><input class="inp" name="n" maxlength="24" value="${esc(r.label)}" placeholder="pl. VIP, Rendező"></div>
      <div class="field"><label>Szint <em>(1–99, magasabb = erősebb)</em></label><input class="inp" type="number" name="rk" min="1" max="99" value="${r.rank}"></div></div>
    <div class="field"><label>Szín</label><div class="swatches">${TAG_COLORS.map(c => `<button type="button" data-c="${c}" class="${c === color ? 'on' : ''}" style="background:${c}"></button>`).join('')}
      <label class="cpick" title="Egyéni szín"><input type="color" value="${esc(color)}"><i class="ic ic-palette"></i></label></div></div>
    <div class="field"><label>Jogok</label><div class="permpick">${PERMS.map(([p, l, h]) => `<label class="chk"><input type="checkbox" data-p="${p}" ${r.perms?.[p] ? 'checked' : ''}> <span><b>${esc(l)}</b>${h ? `<small>${esc(h)}</small>` : ''}</span></label>`).join('')}</div></div>
    <div class="field"><label>Előnézet</label><div class="tprev"><b data-pn>Locsoló Laci</b> <span data-prev></span></div></div>
    ${k === 'admin' ? '<p class="hint"><i class="ic ic-info"></i> Admin rangot mindig csak te (a tulaj) adhatsz.</p>' : ''}`,
    foot: `${k && !sys ? '<button class="btn danger l" data-del>Rang törlése</button>' : ''}${k && sys ? '<button class="btn plain l" data-reset>Alapértékek</button>' : ''}<button class="btn plain" data-x>Mégse</button><button class="btn goldb" data-save>${k ? 'Mentés' : 'Létrehozás'}</button>` });
  const n = el.querySelector('[name=n]'), pick = el.querySelector('input[type=color]');
  const prev = () => { el.querySelector('[data-prev]').innerHTML = `<span class="rb" style="--rc:${esc(color)}">${esc(n.value.trim() || 'Rang')}</span>`; el.querySelector('[data-pn]').style.color = color; };
  el.querySelector('.swatches').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; color = b.dataset.c; pick.value = color; $$('.swatches [data-c]', el).forEach(x => x.classList.toggle('on', x === b)); prev(); };
  pick.oninput = () => { color = pick.value; $$('.swatches [data-c]', el).forEach(x => x.classList.remove('on')); prev(); };
  n.oninput = prev; prev();
  el.querySelector('[data-save]').onclick = async () => {
    const name = n.value.trim(), rank = Math.round(+el.querySelector('[name=rk]').value);
    if (!name) return toast('Adj nevet a rangnak.', true);
    if (!(rank >= 1 && rank <= 99)) return toast('A szint 1 és 99 között legyen.', true);
    const perms = Object.fromEntries($$('[data-p]', el).filter(c => c.checked).map(c => [c.dataset.p, true]));
    let id = k;
    if (!id) { const b = slug(name).replace(/-/g, '_') || 'rang'; id = b; let i = 2; while (ROLES[id]) id = b + '_' + i++; }
    try { await FB.setDoc(FB.doc(db, 'roles', id), { name, color, rank, perms }); audit(k ? 'rank.edit' : 'rank.create', name, `szint ${rank} · ${Object.keys(perms).length} jog`); toast(k ? 'Rang mentve ✓' : 'Rang létrehozva ✓'); el.close(); } catch (e) { toast(errText(e), true); }
  };
  el.querySelector('[data-reset]')?.addEventListener('click', async () => {
    if (!await confirmBox(`Visszaállítod a(z) „${r.label}” rangot az alapértékekre?`, 'Visszaállítás', false)) return;
    try { await FB.deleteDoc(FB.doc(db, 'roles', k)); toast('Alapértékek visszaállítva'); el.close(); } catch (e) { toast(errText(e), true); }
  });
  el.querySelector('[data-del]')?.addEventListener('click', async () => {
    const users = [...C.S.users.values()].filter(u => u.role === k);
    if (!await confirmBox(`Törlöd a(z) „${r.label}” rangot?${users.length ? ` ${users.length} tag visszakerül sima Tag rangra.` : ''}`, 'Törlés')) return;
    try { const bt = FB.writeBatch(db); users.forEach(u => bt.update(FB.doc(db, 'users', u.id), { role: 'user' })); bt.delete(FB.doc(db, 'roles', k)); await bt.commit(); audit('rank.delete', r.label); toast('Rang törölve'); el.close(); }
    catch (e) { toast(errText(e), true); }
  });
}

/* ================= NAPLÓ (audit log) ================= */
const ACTIONS = {
  'role.set': ['<i class="ic ic-crown"></i>', 'Rangot adott', 'rang'], 'role.request': ['<i class="ic ic-send"></i>', 'Rangot kért', 'rang'], 'role.approve': ['<i class="ic ic-circle-check"></i>', 'Rangkérelmet jóváhagyott', 'rang'], 'role.reject': ['<i class="ic ic-x"></i>', 'Rangkérelmet elutasított', 'rang'],
  'rank.create': ['<i class="ic ic-sparkles"></i>', 'Rangot hozott létre', 'rang'], 'rank.edit': ['<i class="ic ic-pencil"></i>', 'Rangot módosított', 'rang'], 'rank.delete': ['<i class="ic ic-trash-2"></i>', 'Rangot törölt', 'rang'],
  'user.ban': ['<i class="ic ic-ban"></i>', 'Kitiltott', 'mod'], 'user.unban': ['<i class="ic ic-reply"></i>', 'Feloldotta a kitiltást', 'mod'], 'user.mute': ['<i class="ic ic-volume-x"></i>', 'Lenémított', 'mod'], 'user.unmute': ['<i class="ic ic-volume-2"></i>', 'Feloldotta a némítást', 'mod'], 'user.rename': ['<i class="ic ic-pencil"></i>', 'Átnevezett', 'mod'],
  'msg.delete': ['<i class="ic ic-trash-2"></i>', 'Üzenetet törölt', 'mod'],
  'tag.create': ['<i class="ic ic-tag"></i>', 'Taget hozott létre', 'tag'], 'tag.edit': ['<i class="ic ic-pencil"></i>', 'Taget módosított', 'tag'], 'tag.delete': ['<i class="ic ic-trash-2"></i>', 'Taget törölt', 'tag'], 'tag.assign': ['<i class="ic ic-tag"></i>', 'Tageket osztott', 'tag'],
  'film.create': ['<i class="ic ic-clapperboard"></i>', 'Filmet adott hozzá', 'media'], 'film.edit': ['<i class="ic ic-pencil"></i>', 'Filmet módosított', 'media'], 'film.delete': ['<i class="ic ic-trash-2"></i>', 'Filmet törölt', 'media'],
  'music.create': ['<i class="ic ic-music"></i>', 'Zenét adott hozzá', 'media'], 'music.edit': ['<i class="ic ic-pencil"></i>', 'Zenét módosított', 'media'], 'music.delete': ['<i class="ic ic-trash-2"></i>', 'Zenét törölt', 'media'],
  'media.submit': ['<i class="ic ic-share-2"></i>', 'Beküldött', 'media'], 'media.approve': ['<i class="ic ic-circle-check"></i>', 'Beküldést jóváhagyott', 'media'], 'media.reject': ['<i class="ic ic-x"></i>', 'Beküldést elutasított', 'media'],
  'channel.create': ['<i class="ic ic-message-circle"></i>', 'Csatornát hozott létre', 'chan'], 'channel.edit': ['<i class="ic ic-pencil"></i>', 'Csatornát módosított', 'chan'], 'channel.delete': ['<i class="ic ic-trash-2"></i>', 'Csatornát törölt', 'chan'],
  'idea.status': ['<i class="ic ic-lightbulb"></i>', 'Ötlet állapotát állította', 'idea'], 'arcade.champion': ['<i class="ic ic-trophy"></i>', 'Heti Arcade-bajnok', 'tag']
};
const AGROUPS = [['', 'Mind'], ['rang', '<i class="ic ic-crown"></i> Rangok'], ['mod', '<i class="ic ic-shield"></i> Moderálás'], ['tag', '<i class="ic ic-tag"></i> Tagek'], ['media', '<i class="ic ic-clapperboard"></i> Filmek, zenék'], ['chan', '<i class="ic ic-message-circle"></i> Csatornák'], ['idea', '<i class="ic ic-lightbulb"></i> Ötletek']];
const LOG = { items: [], at: 0, grp: '', q: '' };
async function auditPage(v, again) {
  C.setTitle('<i class="ic ic-scroll-text"></i>', 'Napló', 'Ki mit csinált a kezelőfelületen');
  if (!again || Date.now() - LOG.at > 30000) {
    try { const s = await FB.getDocs(FB.query(FB.collection(db, 'audit'), FB.orderBy('at', 'desc'), FB.limit(400))); LOG.items = s.docs.map(d => ({ id: d.id, ...d.data() })); LOG.at = Date.now(); }
    catch (e) { v.innerHTML = `<div class="page">${tabs()}<p class="hint">${esc(errText(e))}</p></div>`; return; }
    if (current !== 'naplo') return;
  }
  const q = LOG.q.toLowerCase();
  const list = LOG.items.filter(x => (!LOG.grp || ACTIONS[x.action]?.[2] === LOG.grp) && (!q || [C.U(x.by).name, x.target, x.detail, ACTIONS[x.action]?.[1]].join(' ').toLowerCase().includes(q)));
  const focus = document.activeElement?.id === 'lq';
  let day = '';
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS</div>${tabs()}<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;flex-wrap:wrap">
    <div><h1 class="gold">Napló</h1><p class="lead">Minden kezelési művelet: rangok, moderálás, tagek, filmek, csatornák. Csak a tulaj és az adminok látják, és senki nem törölheti.</p></div>
    <button class="btn plain" id="lr"><i class="ic ic-refresh-cw"></i> Frissítés</button></div>
    <div class="lfil"><div class="ifilt">${AGROUPS.map(([k, l]) => `<button data-g="${k}" class="${LOG.grp === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="search" style="max-width:300px;margin:0"><input type="search" id="lq" placeholder="Keresés (név, cél, részlet)…" value="${esc(LOG.q)}"></div></div>
    <div class="logl">${list.length ? list.map(x => {
      const a = ACTIONS[x.action] || ['•', x.action], u = C.U(x.by), t = toDate(x.at), d = t ? t.toLocaleDateString((globalThis.HG_LOC || 'hu-HU'), { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }) : '';
      const head = d !== day ? `<div class="lday">${esc(d)}</div>` : ''; day = d;
      return `${head}<div class="lrow"><time>${t ? t.toLocaleTimeString((globalThis.HG_LOC || 'hu-HU'), { hour: '2-digit', minute: '2-digit' }) : ''}</time><span class="lic">${a[0]}</span>
        <div><span data-u="${esc(u.id)}" class="lwho">${avatar(u, 22)} <b>${esc(u.name)}</b></span> ${esc(a[1].toLowerCase())}${x.target ? `: <b>${esc(x.target)}</b>` : ''}${x.detail ? `<small>${esc(x.detail)}</small>` : ''}</div></div>`;
    }).join('') : '<div class="empty sm">Nincs bejegyzés.</div>'}</div></div>`;
  $('#lr').onclick = () => { LOG.at = 0; auditPage(v, true); };
  $$('[data-g]', v).forEach(b => b.onclick = () => { LOG.grp = b.dataset.g; auditPage(v, true); });
  const lq = $('#lq'); lq.oninput = () => { LOG.q = lq.value; auditPage(v, true); };
  if (focus) { lq.focus(); lq.setSelectionRange(lq.value.length, lq.value.length); }
}

/* ================= STATISZTIKA ================= */
const DAY = 864e5;
/* vízszintes sávdiagram – egy sorozat, közvetlen címkék, hover-tooltip */
const hbars = (rows, unit = '') => { const max = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="hb">${rows.map(([l, n, c]) => `<div class="hbr" title="${esc(l)}: ${n.toLocaleString((globalThis.HG_LOC || 'hu-HU'))}${unit}"><span class="hbl">${l}</span><span class="hbt"><i style="width:${Math.max(n ? 2 : 0, n / max * 100)}%;${c ? `background:${c}` : ''}"></i></span><b>${n.toLocaleString((globalThis.HG_LOC || 'hu-HU'))}</b></div>`).join('')}</div>`; };
async function statsPage(v) {
  C.setTitle('<i class="ic ic-chart-column"></i>', 'Statisztika');
  const users = [...C.S.users.values()], now = Date.now();
  const seen = u => toDate(u.lastSeen)?.getTime() || 0, born = u => toDate(u.createdAt)?.getTime() || 0;
  const act = d => users.filter(u => now - seen(u) < d * DAY).length;
  const online = users.filter(u => isOnline(u) && !u.banned).length;
  // regisztrációk az elmúlt 30 napban (napi oszlopok)
  const days = [...Array(30)].map((_, i) => { const d0 = new Date(); d0.setHours(0, 0, 0, 0); return d0.getTime() - (29 - i) * DAY; });
  const reg = days.map(d0 => users.filter(u => born(u) >= d0 && born(u) < d0 + DAY).length), regMax = Math.max(1, ...reg);
  const roles = rolesSorted().map(([k, r]) => [esc(r.label), users.filter(u => C.roleKey(u) === k).length, r.color]).filter(r => r[1]);
  const vids = C.S.videos;
  v.innerHTML = `<div class="page"><div class="eyebrow">// KEZELÉS</div>${tabs()}<h1 class="gold">Statisztika</h1><p class="lead">A HGWS közösség és a filmek számokban.</p>
    <div class="stiles">
      <div class="stile"><small>TAGOK</small><b>${users.length}</b><span>${users.filter(u => now - born(u) < 7 * DAY).length} új a héten</span></div>
      <div class="stile"><small>MOST ONLINE</small><b>${online}</b><span>${act(1)} aktív ma</span></div>
      <div class="stile"><small>AKTÍV 7 / 30 NAP</small><b>${act(7)} <em>/ ${act(30)}</em></b><span>legalább egyszer belépett</span></div>
      <div class="stile"><small>FILMEK</small><b>${vids.filter(x => !x.soon).length}</b><span>+ ${vids.filter(x => x.soon).length} hamarosan</span></div>
      <div class="stile"><small>ÉRTÉKELÉSEK</small><b id="stR">…</b><span id="stRa">&nbsp;</span></div>
      <div class="stile"><small>MEGTEKINTÉSEK</small><b id="stV">…</b><span>összesen</span></div>
    </div>
    <div class="sgrid">
      <section class="sbox wide"><h3>Új regisztrációk – elmúlt 30 nap</h3>
        ${reg.some(Boolean) ? `<div class="cols">${reg.map((n, i) => `<div class="col" title="${new Date(days[i]).toLocaleDateString((globalThis.HG_LOC || 'hu-HU'), { month: 'short', day: 'numeric' })}: ${n} új tag"><i style="height:${n / regMax * 100}%"></i></div>`).join('')}</div>
        <div class="colx"><span>${new Date(days[0]).toLocaleDateString((globalThis.HG_LOC || 'hu-HU'), { month: 'short', day: 'numeric' })}</span><span>ma</span></div>`
        : `<div class="estate"><i class="ic ic-users"></i><b>Az elmúlt 30 napban nem volt új regisztráció</b><span>Amint valaki csatlakozik, itt napi bontásban látod.</span></div>`}</section>
      <section class="sbox"><h3>Legnézettebb filmek</h3><div id="stTop"><div class="skl"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></div></section>
      <section class="sbox"><h3>Legjobbra értékelt filmek</h3><div id="stRate"><div class="skl"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></div></section>
      <section class="sbox"><h3>Tagok rangok szerint</h3>${hbars(roles, ' fő')}</section>
      <section class="sbox"><h3>Ötletek állapota</h3><div id="stIdea"><div class="skl"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></div></section>
      <section class="sbox"><h3>Arcade – játékosok száma</h3><div id="stArc"><div class="skl"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></div></section>
      <section class="sbox wide" id="stHiba"><div class="up-fej"><h3>Hibák</h3><span class="hint" id="hbOssz"></span><span style="flex:1"></span><button class="btn plain sm" id="hbFris"><i class="ic ic-refresh-cw"></i> Frissítés</button></div><div id="hbL"><div class="skl"><div class="skel"></div><div class="skel"></div></div></div></section>
      <section class="sbox wide" id="stUp"><div class="up-fej"><h3>Elérhetőség</h3><span class="hint" id="upUt"></span><span style="flex:1"></span><button class="btn plain sm" id="upMost"><i class="ic ic-refresh-cw"></i> Ellenőrzés most</button><button class="btn plain sm" id="upSzerk"><i class="ic ic-settings"></i> Figyelt címek</button></div>
        <div id="upAdmin" hidden></div><div id="upL"><div class="skl"><div class="skel"></div><div class="skel"></div></div></div></section>
    </div></div>`;
  const name = id => esc(vids.find(x => x.id === id)?.title || id);
  FB.getDocs(FB.collection(db, 'views')).then(s => {
    const l = s.docs.map(d => [d.id, d.data().n || 0]).sort((a, b) => b[1] - a[1]);
    $('#stV').textContent = l.reduce((a, b) => a + b[1], 0).toLocaleString((globalThis.HG_LOC || 'hu-HU'));
    $('#stTop').innerHTML = l.length ? hbars(l.slice(0, 8).map(([id, n]) => [name(id), n]), ' megtekintés') : '<div class="estate"><i class="ic ic-eye"></i><b>Még nincs megtekintés</b><span>A nézéseket mostantól számoljuk.</span></div>';
  }).catch(() => { $('#stV').textContent = '–'; $('#stTop').innerHTML = '<p class="hint">Nem elérhető.</p>'; });
  FB.getDocs(FB.collectionGroup(db, 'ratings')).then(s => {
    const sum = {}, n = {}; let all = 0;
    s.docs.forEach(d => { const id = d.ref.parent.parent?.id, x = d.data().stars; if (!id || !x) return; sum[id] = (sum[id] || 0) + x; n[id] = (n[id] || 0) + 1; all += x; });
    $('#stR').textContent = s.size.toLocaleString((globalThis.HG_LOC || 'hu-HU')); $('#stRa').textContent = s.size ? `átlag ★ ${(all / s.size).toFixed(1).replace('.', ',')}` : 'még nincs';
    const l = Object.keys(sum).map(id => [id, sum[id] / n[id], n[id]]).sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 8);
    $('#stRate').innerHTML = l.length ? `<div class="hb">${l.map(([id, a, c]) => `<div class="hbr" title="${name(id)}: ${a.toFixed(2)} (${c} értékelés)"><span class="hbl">${name(id)}</span><span class="hbt"><i style="width:${a / 5 * 100}%"></i></span><b>★ ${a.toFixed(1).replace('.', ',')}</b></div>`).join('')}</div>` : '<p class="hint">Még nincs értékelés.</p>';
  }).catch(() => { $('#stR').textContent = '–'; $('#stRate').innerHTML = '<p class="hint">Nem elérhető.</p>'; });
  FB.getDocs(FB.collection(db, 'ideas')).then(s => {
    const st = { nyitott: ['Nyitott', '#6cc6ff'], folyamatban: ['Folyamatban', '#ffa94d'], kesz: ['Kész', '#5ee08a'], elutasitva: ['Elutasítva', '#ff7a6e'] };
    $('#stIdea').innerHTML = s.size ? hbars(Object.entries(st).map(([k, [l, c]]) => [l, s.docs.filter(d => d.data().status === k).length, c]), ' db') : '<div class="estate"><i class="ic ic-lightbulb"></i><b>Még nincs beküldött ötlet</b></div>';
  }).catch(() => { $('#stIdea').innerHTML = '<p class="hint">Nem elérhető.</p>'; });
  import('./browse.js?v=202612090808').then(({ GAMES }) => Promise.all(GAMES.map(g => FB.getDocs(lbScores(g.id)).then(s => [g.name, s.size]).catch(() => [g.name, 0]))))
    .then(l => { $('#stArc').innerHTML = hbars(l, ' játékos'); });
  uptime(); hibak();
}

/* ---------- JavaScript-hibák (js/hibagyujto.js gyűjti a főoldalról és a játékokból, eszközökből) ---------- */
async function hibak() {
  const L = $('#hbL'); if (!L) return;
  $('#hbFris').onclick = hibak;
  try {
    const s = await FB.getDocs(FB.query(FB.collection(db, 'hibak'), FB.orderBy('utolso', 'desc'), FB.limit(60)));
    const l = s.docs.map(d => ({ id: d.id, ...d.data() }));
    $('#hbOssz').textContent = l.length ? `${l.length} különböző · ${l.reduce((a, x) => a + (x.db || 0), 0)} előfordulás` : '';
    if (!l.length) { L.innerHTML = '<div class="estate"><i class="ic ic-circle-check"></i><b>Nincs bejelentett hiba</b></div>'; return; }
    L.innerHTML = `<div class="hb-l">${l.map(x => `<div class="hb-s" data-id="${esc(x.id)}"><b class="hb-db" title="Előfordulás">${x.db || 1}×</b>
      <div class="hb-t"><code>${esc(x.msg)}</code><small><span class="hb-hol">${esc(x.hol || '?')}</span>${x.src ? ` · ${esc(x.src)}${x.sor ? ':' + x.sor : ''}` : ''} · ${esc(x.ua || '')} · utoljára ${upIdo(toDate(x.utolso)?.getTime() || 0)}${x.elso ? ' · először ' + upIdo(toDate(x.elso).getTime()) : ''}</small></div>
      <button class="btn plain sm" data-a="kesz" title="Javítva – törlés a listából"><i class="ic ic-check"></i></button></div>`).join('')}</div>`;
    L.onclick = async e => { const b = e.target.closest('[data-a="kesz"]'); if (!b) return; const r = b.closest('[data-id]'); b.disabled = true;
      try { await FB.deleteDoc(FB.doc(db, 'hibak', r.dataset.id)); r.remove(); if (!L.querySelector('.hb-s')) hibak(); } catch (er) { b.disabled = false; toast(errText(er), true); } };
  } catch (e) { L.innerHTML = `<p class="hint">${e?.code === 'permission-denied' ? 'A hibák olvasásához közzé kell tenni a firestore.rules új hibak-szabályát.' : 'Nem elérhető.'}</p>`; }
}

/* ---------- Elérhetőség (uptime): a tools/cf-uptime Worker ötpercenként méri a címeket, itt csak megjelenítjük ---------- */
const UP = { adat: null, szerk: false, t: null };
const upJelszo = () => { try { return localStorage.getItem('hgws_uptime_jelszo') || ''; } catch (_) { return ''; } };
async function upKer(ut, o = {}) {
  const r = await fetch('/uptime-api/' + ut, { ...o, headers: { 'content-type': 'application/json', ...(o.admin ? { authorization: 'Bearer ' + upJelszo() } : {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.hiba || 'HTTP ' + r.status); e.status = r.status; throw e; } return j;
}
const upSzaz = x => x == null ? '–' : (x * 100).toFixed(x >= 0.9995 ? 0 : 2).replace('.', ',') + '%';
const upIdo = t => { const d = Date.now() - t; return d < 60e3 ? 'most' : d < 3600e3 ? Math.round(d / 60e3) + ' perce' : d < DAY ? Math.round(d / 3600e3) + ' órája' : new Date(t).toLocaleString((globalThis.HG_LOC || 'hu-HU'), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const upTart = ms => { const p = Math.round(ms / 60e3); return p < 60 ? p + ' perc' : Math.floor(p / 60) + ' ó ' + (p % 60) + ' p'; };
async function uptime() {
  const L = $('#upL'); if (!L) return; clearTimeout(UP.t);
  $('#upMost').onclick = async () => { if (!upJelszo()) { UP.szerk = true; upAdmin(); return; } $('#upMost').disabled = true;
    try { await upKer('futtat', { method: 'POST', admin: true }); toast('Ellenőrzés kész'); await uptime(); } catch (e) { toast(e.status === 401 ? 'Hibás uptime-jelszó' : e.message, true); if (e.status === 401) { try { localStorage.removeItem('hgws_uptime_jelszo'); } catch (_) {} UP.szerk = true; upAdmin(); } } finally { if ($('#upMost')) $('#upMost').disabled = false; } };
  $('#upSzerk').onclick = () => { UP.szerk = !UP.szerk; upAdmin(); };
  try { UP.adat = await upKer('allapot'); }
  catch (e) { L.innerHTML = `<div class="estate"><i class="ic ic-triangle-alert"></i><b>Az elérhetőség-figyelő nem válaszol</b><span>${esc(e.message)}</span></div>`; return; }
  if (!$('#upL')) return;
  const d = UP.adat, nev = id => d.celok.find(c => c.id === id)?.nev || '?';
  $('#upUt').textContent = d.utolso ? 'utolsó mérés: ' + upIdo(d.utolso) : 'még nem volt mérés';
  L.innerHTML = `<div class="up-l">${d.celok.map(c => { const ok = c.most?.ok, sz = !c.aktiv ? 'szun' : !c.most ? 'nincs' : ok ? 'jo' : 'rossz';
    return `<div class="up-r ${sz}"><i class="up-p" title="${!c.aktiv ? 'Szüneteltetve' : !c.most ? 'Még nincs mérés' : ok ? 'Elérhető' : esc(c.most.hiba || 'Hiba')}"></i>
      <div class="up-n"><b>${esc(c.nev)}</b><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.url.replace(/^https?:\/\//, ''))}</a></div>
      <div class="up-sav" aria-label="Elmúlt 24 óra">${c.sav.map((x, i) => `<i style="--h:${x == null ? 0.15 : 1}" class="${x == null ? '' : x >= 0.999 ? 'j' : x >= 0.5 ? 'k' : 'r'}" title="${new Date(d.most - (48 - i) * 18e5).toLocaleTimeString((globalThis.HG_LOC || 'hu-HU'), { hour: '2-digit', minute: '2-digit' })}: ${x == null ? 'nincs adat' : upSzaz(x)}"></i>`).join('')}</div>
      <div class="up-sz"><span><small>24 ó</small>${upSzaz(c.u24)}</span><span><small>7 nap</small>${upSzaz(c.u7)}</span><span><small>30 nap</small>${upSzaz(c.u30)}</span><span><small>válasz</small>${c.ms24 != null ? c.ms24 + ' ms' : '–'}</span></div></div>`; }).join('')}</div>
    <h3 style="margin-top:1.2rem">Kiesések</h3>${d.esemenyek.length ? `<div class="up-e">${d.esemenyek.map(x => `<div><b>${esc(nev(x.cel))}</b><span>${upIdo(x.kezd)}</span><span>${x.vege ? upTart(x.vege - x.kezd) : '<em>folyamatban</em>'}</span><span class="hint">${esc(x.hiba)}</span></div>`).join('')}</div>` : '<p class="hint">Az elmúlt 30 napban nem volt kiesés.</p>'}`;
  upAdmin();
  UP.t = setTimeout(() => { if (current === 'stat' && C.S.route.view === 'admin') uptime(); }, 60e3);
}
function upAdmin() {
  const A = $('#upAdmin'); if (!A) return; A.hidden = !UP.szerk; if (!UP.szerk) return;
  if (!upJelszo()) { A.innerHTML = `<form class="up-form" id="upJ"><input class="inp" type="password" id="upJI" placeholder="Uptime admin jelszó" autocomplete="current-password"><button class="btn goldb sm">Mentés</button></form>`;
    $('#upJ').onsubmit = e => { e.preventDefault(); try { localStorage.setItem('hgws_uptime_jelszo', $('#upJI').value); } catch (_) {} upAdmin(); }; return; }
  const l = UP.adat?.celok || [];
  A.innerHTML = `<div class="up-adm">${l.map(c => `<div data-id="${c.id}"><b>${esc(c.nev)}</b><span class="hint">${esc(c.url)}${c.kulcsszo ? ' · kulcsszó: ' + esc(c.kulcsszo) : ''}${c.maxKod !== 399 ? ' · max. ' + c.maxKod : ''}</span>
    <button class="btn plain sm" data-a="aktiv">${c.aktiv ? 'Szüneteltetés' : 'Folytatás'}</button><button class="btn plain sm" data-a="del">Törlés</button></div>`).join('')}</div>
    <form class="up-form" id="upUj"><input class="inp" id="upNev" placeholder="Név" maxlength="60"><input class="inp" id="upUrl" placeholder="https://…" type="url" required><input class="inp" id="upKulcs" placeholder="Kulcsszó (nem kötelező)" maxlength="80"><button class="btn goldb sm">Hozzáadás</button></form>
    <button class="btn plain sm" id="upKi" style="margin-top:.5rem">Jelszó elfelejtése ezen a gépen</button>`;
  const hiba = e => { toast(e.status === 401 ? 'Hibás uptime-jelszó' : e.message, true); if (e.status === 401) { try { localStorage.removeItem('hgws_uptime_jelszo'); } catch (_) {} upAdmin(); } };
  $('#upUj').onsubmit = async e => { e.preventDefault(); try { await upKer('celok', { method: 'POST', admin: true, body: JSON.stringify({ nev: $('#upNev').value.trim(), url: $('#upUrl').value.trim(), kulcsszo: $('#upKulcs').value.trim() }) }); toast('Hozzáadva'); uptime(); } catch (er) { hiba(er); } };
  A.querySelector('.up-adm').onclick = async e => { const b = e.target.closest('[data-a]'); if (!b) return; const id = +b.closest('[data-id]').dataset.id, c = l.find(x => x.id === id);
    if (b.dataset.a === 'del' && b.dataset.biztos !== '1') { b.dataset.biztos = '1'; b.textContent = 'Biztos?'; return; }
    try { if (b.dataset.a === 'del') await upKer('celok/' + id, { method: 'DELETE', admin: true }); else await upKer('celok/' + id, { method: 'PATCH', admin: true, body: JSON.stringify({ aktiv: !c.aktiv }) }); uptime(); } catch (er) { hiba(er); } };
  $('#upKi').onclick = () => { try { localStorage.removeItem('hgws_uptime_jelszo'); } catch (_) {} upAdmin(); };
}
const lbScores = g => FB.collection(db, 'leaderboards', g, 'scores');
