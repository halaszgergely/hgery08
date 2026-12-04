/* HGWS – Beállítások oldal (#/beallitasok/<szakasz>). Vendégként is elérhető: a nyelv, a hang, a téma és a helyi adatok
   ezen az eszközön tárolódnak; a profil, az értesítések és a fiók csak belépve látszik.
   Asztali nézetben bal oldalt a szakaszlista, jobbra a tartalom; mobilon előbb a lista, kattintásra a részletek. */
import { FB, auth, db, $, $$, esc, avatar, COLORS, toast, errText, reservedName, RESERVED_MSG, badName, badMsg, signOutKeep } from './core.js?v=202612041210';
import { confirmBox } from './ui.js?v=202612041210';
import { t, lang, setLang } from './i18n.js?v=202612041210';
import * as Tema from './tema.js?v=202612041210';

let C = null;
export function init(ctx) { C = ctx; }
const V = (new URL(import.meta.url).search.match(/v=(\d+)/) || [])[1] || '';
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };

const SZ = [
  { id: 'profil', ic: 'circle-user', n: 'Profil', login: 1 },
  { id: 'nyelv', ic: 'languages', n: 'Nyelv és megjelenés' },
  { id: 'hang', ic: 'volume-2', n: 'Hang és lejátszás' },
  { id: 'ertesitesek', ic: 'bell', n: 'Értesítések', login: 1 },
  { id: 'fiok', ic: 'shield', n: 'Fiók és biztonság', login: 1 },
  { id: 'adatok', ic: 'hard-drive', n: 'Helyi adatok' },
  { id: 'nevjegy', ic: 'info', n: 'Névjegy' }
];
const guest = () => !!C.S.guest;
const seg = (name, val, opts) => `<div class="setseg" role="radiogroup" data-seg="${name}">${opts.map(([v, l]) => `<button type="button" role="radio" aria-checked="${v === val}" class="${v === val ? 'on' : ''}" data-v="${esc(v)}">${l}</button>`).join('')}</div>`;
const sw = (name, on, dis) => `<label class="setsw${dis ? ' dis' : ''}"><input type="checkbox" data-sw="${name}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}><i></i></label>`;
const row = (cim, leiras, ctl) => `<div class="setrow"><div><b>${cim}</b>${leiras ? `<small>${leiras}</small>` : ''}</div>${ctl}</div>`;

export function render(id) {
  const page = $('#page'), wide = innerWidth > 820;
  const list = SZ.filter(s => !s.login || !guest());
  let cur = list.find(s => s.id === id) || (wide ? list[0] : null);
  document.title = t('Beállítások · HGWS');
  page.innerHTML = `<div class="pg setpg${cur ? ' hasdet' : ''}"><h1 class="gold">${t('Beállítások')}</h1>
    <div class="setlay"><nav class="setnav">${list.map(s => `<a href="#/beallitasok/${s.id}" class="${cur?.id === s.id ? 'on' : ''}"><i class="ic ic-${s.ic}"></i><span>${esc(t(s.n))}</span><i class="ic ic-chevron-right sch"></i></a>`).join('')}
      ${guest() ? `<div class="setguest"><b>${t('Regisztrálj vagy lépj be')}</b><small>${t('A profilod, az értesítések és a fiókbeállítások regisztrált tagoknak érhetők el.')}</small><a class="btn goldb sm" href="belepes.html#regisztracio">${t('Regisztráció')}</a></div>` : ''}</nav>
    <section class="setdet">${cur ? `<a class="setback" href="#/beallitasok">${t('‹ Beállítások')}</a><h2>${esc(t(cur.n))}</h2><div class="setbody" data-sz="${cur.id}"></div>` : ''}</section></div></div>`;
  if (!cur) return;
  const body = page.querySelector('.setbody');
  ({ profil, nyelv, hang, ertesitesek, fiok, adatok, nevjegy })[cur.id](body);
}

/* ---------- Profil ---------- */
function profil(el) {
  const m = C.S.me;
  el.innerHTML = `<div class="setme">${avatar(m, 64)}<div><b>${esc(m.name)}</b><small>${esc(C.S.user.email || '')} · ${esc(C.roleLabel(m))}</small><a href="#/profil/${esc(C.uid())}">${t('Saját profilom megtekintése')} ›</a></div></div>
    <div class="field"><label>${t('Megjelenített név')}</label><input class="inp" name="name" maxlength="32" value="${esc(m.name)}"></div>
    <div class="field"><label>${t('Bemutatkozás')} <em>${t('(nem kötelező)')}</em></label><textarea class="inp" name="bio" maxlength="300" rows="3">${esc(m.bio || '')}</textarea></div>
    <div class="field"><label>${t('Színed')}</label><div class="swatches">${COLORS.map(c => `<button type="button" data-c="${c}" class="${c === m.color ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>
    <div class="setact"><button class="btn goldb" data-save>${t('Mentés')}</button></div>`;
  let color = m.color;
  el.querySelector('.swatches').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; color = b.dataset.c; $$('.swatches button', el).forEach(x => x.classList.toggle('on', x === b)); };
  el.querySelector('[data-save]').onclick = async () => {
    const name = el.querySelector('[name=name]').value.trim(), bio = el.querySelector('[name=bio]').value.trim();
    if (name.length < 2) return toast(t('A név legalább 2 karakter legyen.'), true);
    if (reservedName(name) && !C.isOwner()) return toast(RESERVED_MSG, true);
    if (badName(name)) return toast(badMsg(name), true);
    try { await FB.updateDoc(FB.doc(db, 'users', C.uid()), { name, nameLower: name.toLowerCase(), bio, color }); FB.updateProfile(C.S.user, { displayName: name }).catch(() => {}); toast(t('Mentve ✓')); }
    catch (e) { toast(errText(e), true); }
  };
}

/* ---------- Nyelv és megjelenés (+ ünnepi téma) ---------- */
function nyelv(el) {
  const tp = Tema.pref(), off = tp === 'ki';
  el.innerHTML = row(t('Nyelv'), t('A felület nyelve. A filmek, üzenetek és a jogi szövegek nem fordítódnak.') + '<br>' + (guest() ? t('Ezen az eszközön tárolva.') : t('A fiókodhoz mentve, minden eszközön érvényes.')),
      seg('lang', lang(), [['hu', '🇭🇺 Magyar'], ['en', '🇬🇧 English']]))
    + row(t('Online tagok panel alapból összecsukva'), '', sw('onmin', ls.get('hgws_onmin', '0') === '1'))
    + `<h3 class="seth3"><i class="ic ic-sparkles"></i> ${t('Ünnepi téma')}</h3>`
    + row(t('Ünnepi téma'), t('Automatikusan december 1. és január 6. között.'), seg('tema', tp, [['auto', t('Automatikus')], ['be', t('Be')], ['ki', t('Ki')]]))
    + row(t('Hóesés'), '', sw('ho', Tema.snow(), off))
    + row(t('Ünnepi animációk'), t('Ha kikapcsolod, csak a statikus díszek maradnak.'), sw('anim', Tema.anim(), off))
    + (Tema.active() ? row(t('Adventi naptár'), t('Minden nap egy új ablak, karácsonyig.'), `<button class="btn plain sm" data-advent><i class="ic ic-gift"></i> ${t('Megnyitás')}</button>`) : '');
  el.onclick = e => {
    if (e.target.closest('[data-advent]')) return Tema.advent();
    const b = e.target.closest('[data-seg] [data-v]'); if (!b) return;
    const g = b.closest('[data-seg]').dataset.seg, v = b.dataset.v;
    if (g === 'lang') { setLang(v); if (!guest()) FB.updateDoc(FB.doc(db, 'users', C.uid()), { lang: v }).catch(e => console.warn('nyelv mentése', e)); render('nyelv'); }
    if (g === 'tema') { Tema.setPref(v); render('nyelv'); }
  };
  el.onchange = e => {
    const s = e.target.dataset.sw; if (!s) return; const on = e.target.checked;
    if (s === 'onmin') { ls.set('hgws_onmin', on ? '1' : '0'); $('#aonline')?.classList.toggle('min', on); }
    if (s === 'ho') Tema.setSnow(on);
    if (s === 'anim') Tema.setAnim(on);
  };
}

/* ---------- Hang ---------- */
function hang(el) {
  let vol = +ls.get('hgws_vol', 80); if (!(vol >= 0)) vol = 80; if (vol <= 1 && !Number.isInteger(vol)) vol = Math.round(vol * 100);
  const muted = ls.get('hgws_muted', 'false') === 'true';
  el.innerHTML = row(t('Alapértelmezett hangerő'), '', `<div class="setvol"><input type="range" min="0" max="100" step="1" value="${vol}" data-vol aria-label="${t('Hangerő')}"><output>${vol}%</output></div>`)
    + row(t('Filmek és zenék némítva indulnak'), '', sw('muted', muted));
  const r = el.querySelector('[data-vol]');
  r.oninput = () => { r.nextElementSibling.textContent = r.value + '%'; ls.set('hgws_vol', r.value); };
  el.onchange = e => { if (e.target.dataset.sw === 'muted') ls.set('hgws_muted', e.target.checked ? 'true' : 'false'); };
}

/* ---------- Értesítések ---------- */
function ertesitesek(el) {
  const notif = 'Notification' in window ? Notification.permission : 'unsupported';
  el.innerHTML = row(t('Asztali értesítések'), notif === 'granted' ? t('Asztali értesítések bekapcsolva') : notif === 'unsupported' ? t('A böngésződ nem támogatja.') : notif === 'denied' ? t('A böngészőben le vannak tiltva.') : '',
    notif === 'default' ? `<button class="btn plain sm" data-notif><i class="ic ic-bell"></i> ${t('Asztali értesítések bekapcsolása')}</button>` : notif === 'granted' ? '<i class="ic ic-circle-check setok"></i>' : '');
  const nb = el.querySelector('[data-notif]'); if (nb) nb.onclick = async () => { const p = await Notification.requestPermission(); toast(p === 'granted' ? t('Értesítések bekapcsolva 🔔') : t('Nem kaptunk engedélyt.'), p !== 'granted'); render('ertesitesek'); };
}

/* ---------- Fiók és biztonság (a jelszócsere logikája változatlan) ---------- */
function fiok(el) {
  const u = C.S.user, pwUser = u.providerData.some(p => p.providerId === 'password');
  el.innerHTML = (u.email ? row(t('E-mail-cím'), '', `<span class="setval">${esc(u.email)}</span>`) : '')
    + (u.email ? `<div class="setcard"><b class="lbl">${pwUser ? t('Jelszó módosítása') : t('Jelszó beállítása')}</b>
      <form class="pwf" novalidate autocomplete="on"><input type="email" name="email" value="${esc(u.email)}" autocomplete="username" hidden>
      ${pwUser ? `<input class="inp" type="password" name="old" placeholder="${t('Jelenlegi jelszó')}" autocomplete="current-password" required>
      <input class="inp" type="password" name="new" placeholder="${t('Új jelszó (min. 8 karakter)')}" autocomplete="new-password" minlength="8" required>
      <input class="inp" type="password" name="new2" placeholder="${t('Új jelszó még egyszer')}" autocomplete="new-password" minlength="8" required>
      <p class="pwmsg" role="alert" hidden></p>
      <div class="setact"><button class="btn plain sm" data-pw type="submit">${t('Jelszó módosítása')}</button><button class="btn plain sm" type="button" data-reset>${t('Elfelejtettem')}</button></div>`
      : `<p class="pwmsg" role="alert" hidden></p><div class="setact"><button class="btn plain sm" type="button" data-reset>${t('Jelszó-beállító e-mail küldése')}</button></div>`}
      </form></div>` : '')
    + `<div class="setact"><button class="btn danger" data-out><i class="ic ic-power"></i> ${t('Kijelentkezés')}</button></div>`;
  el.querySelector('[data-out]').onclick = async () => { if (await confirmBox(t('Kijelentkezel?'), t('Kijelentkezés'), false)) signOutKeep(); };
  const pf = el.querySelector('.pwf'), pmsg = el.querySelector('.pwmsg'); if (!pf) return;
  const say = (m, ok) => { pmsg.textContent = m; pmsg.hidden = false; pmsg.style.color = ok ? 'var(--ok, #86d39a)' : '#ff8a7a'; };
  pf.onsubmit = async e => {
    e.preventDefault(); if (!pf.old) return;
    const o = pf.old.value, n = pf.new.value, btn = pf.querySelector('[data-pw]');
    if (!o) return say(t('Add meg a jelenlegi jelszavad.'));
    if (n.length < 8) return say(t('Az új jelszó legalább 8 karakter legyen.'));
    if (n !== pf.new2.value) return say(t('A két új jelszó nem egyezik.'));
    if (n === o) return say(t('Az új jelszó nem lehet ugyanaz, mint a régi.'));
    btn.disabled = true;
    try { await FB.reauthenticateWithCredential(u, FB.EmailAuthProvider.credential(u.email, o)); await FB.updatePassword(u, n); toast(t('Jelszó módosítva ✓')); pf.reset(); pmsg.hidden = true; }
    catch (err) { say(['auth/invalid-credential', 'auth/wrong-password', 'auth/invalid-login-credentials'].includes(err?.code) ? t('A jelenlegi jelszó nem stimmel.') : errText(err)); }
    finally { btn.disabled = false; }
  };
  const rb = el.querySelector('[data-reset]'); if (rb) rb.onclick = async () => {
    rb.disabled = true;
    try { await FB.sendPasswordResetEmail(auth, u.email); say(t('Elküldtük a levelet ide: {0}. A benne lévő linkkel állíthatsz be új jelszót.', { 0: u.email }), true); }
    catch (err) { say(errText(err)); } finally { rb.disabled = false; }
  };
}

/* ---------- Helyi adatok ---------- */
const PREF_KEYS = ['hgws_lang', 'hgws_vol', 'hgws_muted', 'hgws_onmin', 'hgws_tema', 'hgws_ho', 'hgws_tema_anim', 'hgws_pick_tab', 'hgws_tabs'];
function adatok(el) {
  el.innerHTML = row(t('Beállítások visszaállítása'), t('Visszaállítja ezen az eszközön a nyelvet, a hangerőt, az ünnepi témát és a panelek állapotát. A játékmentéseid és rekordjaid megmaradnak.'),
    `<button class="btn plain sm" data-reset>${t('Visszaállítás')}</button>`);
  el.querySelector('[data-reset]').onclick = async () => {
    if (!await confirmBox(t('Visszaállítod a beállításokat ezen az eszközön? A játékmentések és rekordok megmaradnak.'), t('Visszaállítás'), false)) return;
    for (const k of PREF_KEYS) try { localStorage.removeItem(k); } catch (_) {}
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('hgws_tema_sav_')) localStorage.removeItem(k); }
    if (!guest() && C.S.me?.lang) FB.updateDoc(FB.doc(db, 'users', C.uid()), { lang: FB.deleteField() }).catch(() => {});
    setLang('hu'); Tema.setPref('auto'); toast(t('Visszaállítva ✓')); render('adatok');
  };
}

/* ---------- Névjegy ---------- */
function nevjegy(el) {
  const ver = V ? `${V.slice(0, 4)}.${V.slice(4, 6)}.${V.slice(6, 8)}. ${V.slice(8, 10)}:${V.slice(10, 12)}` : '–';
  el.innerHTML = row(t('Verzió'), '', `<span class="setval">${esc(ver)}</span>`)
    + row(t('Kapcsolat'), '', `<a class="btn plain sm" href="#/kapcsolat"><i class="ic ic-mail"></i> ${t('Kapcsolat')}</a>`)
    + `<h3 class="seth3">${t('Jogi információk')}</h3><div class="setlinks"><a href="oldalak/adatvedelem.html">${t('Adatvédelmi tájékoztató')}</a><a href="oldalak/felhasznalasi-feltetelek.html">${t('Felhasználási feltételek')}</a><a href="oldalak/sutik.html">${t('Sütik')}</a><a href="oldalak/impresszum.html">${t('Impresszum')}</a></div>`
    + (lang() === 'en' ? `<p class="hint">${t('A jogi dokumentumok csak magyarul érhetők el.')}</p>` : '');
}
