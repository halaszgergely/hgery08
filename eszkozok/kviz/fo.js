// HGWS Kvíz és szavazás – szerkesztő, házigazda-nézet (kivetítés) és játékos-nézet (telefon)
import { $, $$, esc, toast, tar, letolt, masol } from '../kozos.js?v=202612092305';
import { KESZ } from './kesz.js?v=202612092305';
import { qrSvg } from '../fajlkuldo/qr.js?v=202612092305';

const ALAK = ['▲', '◆', '●', '■', '★', '⬟'];
const KODABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const Q = new URLSearchParams(location.search), LOCAL = Q.has('local') && ['localhost', '127.0.0.1'].includes(location.hostname);
const LINK = kod => `https://hgery08.hu/#/eszkozok/kviz/${kod}`;
const view = v => $$('[data-v]').forEach(s => s.hidden = s.dataset.v !== v);
const pontOf = (ms, t) => !t ? 1000 : Math.max(500, Math.round(1000 * (1 - Math.min(1, ms / (t * 1000)) / 2)));
const uid8 = () => Math.random().toString(36).slice(2, 10);

/* ================= háttér: Firestore vagy helyi (teszt) ================= */
let B = null;
async function hatterFire() {
  const core = await import('../../js/core.js?v=202612092305').catch(() => null);
  if (!core || core.notConfigured || !core.auth) return null;
  const FB = core.FB; await core.auth.authStateReady();
  const u = core.auth.currentUser, tag = !!u && !u.isAnonymous;
  let nev = '';
  if (u && !u.isAnonymous) { try { const s = await FB.getDoc(FB.doc(core.db, 'users', u.uid)); nev = s.data()?.name || u.displayName || ''; } catch (_) { nev = u.displayName || ''; } }
  let db = u ? core.db : null, me = u ? { uid: u.uid, nev, tag } : null;
  // bejelentkezés nélkül külön, névtelen Firebase-példánnyal játszik – az oldal belépését nem érinti
  async function jatekosDb() {
    if (db) return; const { firebaseConfig } = await import('../../firebase-config.js?v=202612092305');
    const app = FB.initializeApp(firebaseConfig, 'kviz'), a = FB.getAuth(app); await a.authStateReady();
    const uu = a.currentUser || (await FB.signInAnonymously(a)).user; db = FB.getFirestore(app); me = { uid: uu.uid, nev: '', tag: false };
  }
  const ref = k => FB.doc(db, 'kvizek', k), vref = (k, id) => FB.doc(db, 'kvizek', k, 'valaszok', id);
  return {
    get me() { return me; }, badName: core.badName,
    jatekosDb, ts: () => FB.serverTimestamp(),
    async letrehoz(k, d) { const s = await FB.getDoc(ref(k)).catch(() => null); if (s?.exists()) throw new Error('foglalt'); await FB.setDoc(ref(k), d); },
    figyel(k, cb) { return FB.onSnapshot(ref(k), s => cb(s.exists() ? s.data() : null), () => cb(null)); },
    frissit: (k, p) => FB.updateDoc(ref(k), p),
    async valasz(k, adat, uj) { if (uj) await FB.setDoc(vref(k, me.uid), { ...adat, at: FB.serverTimestamp() }); else await FB.updateDoc(vref(k, me.uid), { ...adat, at: FB.serverTimestamp() }); },
    figyelValaszok(k, cb) { return FB.onSnapshot(FB.collection(db, 'kvizek', k, 'valaszok'), s => cb(s.docs.map(d => ({ uid: d.id, ...d.data() }))), e => console.warn(e)); },
    async torol(k) { try { const s = await FB.getDocs(FB.collection(db, 'kvizek', k, 'valaszok')); await Promise.all(s.docs.map(d => FB.deleteDoc(d.ref).catch(() => {}))); } catch (_) {} await FB.deleteDoc(ref(k)).catch(() => {}); }
  };
}
function hatterHelyi() {   // ugyanaz a felület localStorage + BroadcastChannel fölött, több lapon tesztelhető
  const bc = new BroadcastChannel('hgws-kviz'), hall = new Set(), olv = k => { try { return JSON.parse(localStorage.getItem('kvizL:' + k)); } catch { return null; } };
  const ir = (k, d) => { d == null ? localStorage.removeItem('kvizL:' + k) : localStorage.setItem('kvizL:' + k, JSON.stringify(d)); bc.postMessage(k); hall.forEach(f => f(k)); };
  bc.onmessage = e => hall.forEach(f => f(e.data));
  const me = { uid: Q.get('uid') || 'u' + uid8(), nev: Q.get('nev') || '', tag: Q.get('tag') === '1' };
  const sub = (k, f) => { const h = kk => { if (kk === k) f(); }; hall.add(h); setTimeout(f); return () => hall.delete(h); };
  return {
    me, badName: () => false, jatekosDb: async () => {}, ts: () => Date.now(),
    async letrehoz(k, d) { if (olv(k)) throw new Error('foglalt'); ir(k, { ...d, valaszok: {} }); },
    figyel: (k, cb) => sub(k, () => { const d = olv(k); if (d) { const { valaszok, ...r } = d; cb(r); } else cb(null); }),
    async frissit(k, p) { const d = olv(k); if (!d) return; for (const [kk, v] of Object.entries(p)) { if (kk.includes('.')) { const [a, b] = kk.split('.'); d[a] = { ...(d[a] || {}), [b]: v }; } else d[kk] = v; } ir(k, d); },
    async valasz(k, adat) { const d = olv(k); if (!d) return; const r = d.valaszok[me.uid] || { v: {} };
      for (const [kk, v] of Object.entries(adat)) { if (kk.startsWith('v.')) r.v[kk.slice(2)] = v; else r[kk] = v; } d.valaszok[me.uid] = r; ir(k, d); },
    figyelValaszok: (k, cb) => sub(k, () => { const d = olv(k); cb(d ? Object.entries(d.valaszok).map(([uid, x]) => ({ uid, ...x })) : []); }),
    async torol(k) { ir(k, null); }
  };
}

/* ================= saját kvízek ================= */
const LK = 'hgws_kviz_lista';
let L = tar.get(LK, null);
if (!Array.isArray(L)) L = [
  { id: uid8(), cim: 'HGWS-alapok', mod: 'kviz', ido: 20, k: [
    { q: 'Mit jelent a HGWS?', o: ['Halász Gergely Watering Solutions', 'Hungarian Garden Water Systems', 'Hidraulikus Gépek Webshop', 'Home Garden Weather Station'], h: 0, t: 20 },
    { q: 'Mikor a legjobb locsolni nyáron?', o: ['Délben', 'Kora reggel', 'Délután 3-kor', 'Mindegy'], h: 1, t: 20 },
    { q: 'Hány bit egy bájt?', o: ['4', '8', '16', '10'], h: 1, t: 10 },
    { q: 'Melyik NEM öntözési mód?', o: ['Csepegtető', 'Esőztető', 'Mikroszórófejes', 'Szárazfutásos'], h: 3, t: 20 },
    { q: 'Ki a HGWS örök ellenfele?', o: ['Szikkadt Szilárd', 'Nedves Norbert', 'Locsoló Laci', 'Párás Pál'], h: 0, t: 15 }] },
  { id: uid8(), cim: 'Melyik játékkal játsszunk?', mod: 'szav', ido: 30, k: [{ q: 'Mi legyen ma este?', o: ['Kohóvár', 'Cable Horror', 'Derail Hungary', 'Water Blast'], h: -1, t: 30 }] }];
const mentL = () => tar.set(LK, L);
let torolIgeny = null;
let keszMod = '';
function keszRajz() {
  $$('#keszSzuro [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === keszMod));
  $('#kesz').innerHTML = KESZ.filter(k => !keszMod || (keszMod === 'hgws' ? k.id.startsWith('hgws-') : k.mod === keszMod)).map(k => `<div class="kk" data-kesz="${k.id}"><span class="ik">${k.ikon}</span><div><b>${esc(k.cim)}</b><span class="kis">${k.mod === 'szav' ? 'Szavazás' : 'Kvíz'} · ${k.k.length} kérdés</span></div>
    <button class="ghost kicsi" data-a="masol" title="Másolat a saját kvízeim közé, szerkeszthető">⧉<span> Saját</span></button><button class="kicsi" data-a="ind" title="Indítás"${B?.me?.tag ? '' : ' disabled'}>▶<span> Indítás</span></button></div>`).join('');
}
const keszMasolat = k => ({ ...JSON.parse(JSON.stringify(k)), id: uid8() });
$('#keszSzuro').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { keszMod = b.dataset.m; keszRajz(); } };
$('#kesz').onclick = e => {
  const a = e.target.closest('[data-a]')?.dataset.a, k = KESZ.find(x => x.id === e.target.closest('[data-kesz]')?.dataset.kesz); if (!a || !k) return;
  if (a === 'ind') indit(keszMasolat(k));
  if (a === 'masol') { const m = keszMasolat(k); L.unshift(m); mentL(); szerk(m); toast('Bekerült a saját kvízeid közé'); }
};
function menu() {
  view('menu'); keszRajz(); history.replaceState(null, '', location.pathname + location.search);
  $('#nemTag').hidden = !!B?.me?.tag;
  $('#lista').innerHTML = L.length ? L.map(k => `<div class="k" data-id="${k.id}"><span class="jel ${k.mod}">${k.mod === 'szav' ? 'SZAVAZÁS' : 'KVÍZ'}</span><b>${esc(k.cim || 'Névtelen')}</b><span class="kis">${k.k.length} kérdés</span>
    <button class="ghost kicsi" data-a="szerk">Szerkesztés</button><button class="ghost kicsi" data-a="dup" title="Másolat">⧉</button><button class="ghost kicsi" data-a="del" title="Törlés">✕</button><button class="kicsi" data-a="ind"${B?.me?.tag ? '' : ' disabled'}>▶ Indítás</button></div>`).join('') : '<p class="kis">Még nincs kvízed.</p>';
}
$('#lista').onclick = e => {
  const a = e.target.closest('[data-a]')?.dataset.a, id = e.target.closest('[data-id]')?.dataset.id; if (!a) return; const k = L.find(x => x.id === id);
  if (a === 'szerk') szerk(k);
  if (a === 'ind') indit(k);
  if (a === 'dup') { L.unshift({ ...JSON.parse(JSON.stringify(k)), id: uid8(), cim: k.cim + ' (másolat)' }); mentL(); menu(); }
  if (a === 'del') { if (torolIgeny !== id) { torolIgeny = id; e.target.textContent = 'Biztos?'; e.target.classList.add('piros'); setTimeout(() => { if (torolIgeny === id) { torolIgeny = null; menu(); } }, 2500); return; }
    L = L.filter(x => x !== k); mentL(); menu(); }
};
$('#ujKviz').onclick = () => { const k = { id: uid8(), cim: 'Új kvíz', mod: 'kviz', ido: 20, k: [{ q: '', o: ['', '', '', ''], h: 0, t: 20 }] }; L.unshift(k); mentL(); szerk(k); };
$('#ujSzav').onclick = () => { const k = { id: uid8(), cim: 'Új szavazás', mod: 'szav', ido: 30, k: [{ q: '', o: ['', ''], h: -1, t: 30 }] }; L.unshift(k); mentL(); szerk(k); };
$('#kodForm').onsubmit = e => { e.preventDefault(); const k = $('#kodBe').value.trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(k)) return toast('A kód 6 karakter'); csatlakozik(k); };
$$('[data-vissza]').forEach(b => b.onclick = () => { mentL(); menu(); });

/* ================= szerkesztő ================= */
let SZ = null;
function szerk(k) { SZ = k; view('szerk'); $('#szCim').value = k.cim; $('#szMod').value = k.mod; $('#szIdo').value = String(k.ido ?? 20); kerdRajz(); }
function kerdRajz() {
  const kviz = SZ.mod === 'kviz';
  $('#kerdesek').innerHTML = SZ.k.map((q, i) => `<div class="card kerd" data-i="${i}"><div class="kerd-fej"><b>${i + 1}.</b>
    <select data-k="t" style="width:auto;padding:.25rem .5rem;font-size:.8rem">${[0, 5, 10, 15, 20, 30, 45, 60, 90, 120].map(t => `<option value="${t}"${t === q.t ? ' selected' : ''}>${t ? t + ' s' : 'Nincs idő'}</option>`).join('')}</select>
    <div class="row"><button class="ghost" data-a="fel">↑</button><button class="ghost" data-a="le">↓</button><button class="ghost" data-a="dup">⧉</button><button class="ghost" data-a="del"${SZ.k.length < 2 ? ' disabled' : ''}>✕</button></div></div>
    <textarea data-k="q" rows="2" maxlength="200" placeholder="Kérdés">${esc(q.q)}</textarea>
    <div class="opciok">${q.o.map((o, j) => `<div class="opc c${j}${kviz && q.h === j ? ' helyes' : ''}"><span class="alak">${ALAK[j]}</span><input type="text" data-o="${j}" value="${esc(o)}" maxlength="90" placeholder="${j + 1}. válasz">
      ${kviz ? `<label><input type="radio" name="h${i}" data-h="${j}"${q.h === j ? ' checked' : ''}> Helyes</label>` : ''}${q.o.length > 2 ? `<button class="ghost kicsi" data-x="${j}" style="padding:.15rem .45rem;color:#fff;border-color:rgba(255,255,255,.3)">✕</button>` : ''}</div>`).join('')}</div>
    ${q.o.length < 6 ? '<button class="ghost kicsi" data-a="opc" style="margin-top:8px">+ Válasz</button>' : ''}</div>`).join('');
}
$('#szCim').oninput = e => { SZ.cim = e.target.value; mentL(); };
$('#szMod').onchange = e => { SZ.mod = e.target.value; SZ.k.forEach(q => q.h = SZ.mod === 'kviz' ? Math.max(0, q.h) : -1); mentL(); kerdRajz(); };
$('#szIdo').onchange = e => { const t = +e.target.value; SZ.ido = t; SZ.k.forEach(q => q.t = t); mentL(); kerdRajz(); };
$('#ujKerdes').onclick = () => { SZ.k.push({ q: '', o: SZ.mod === 'kviz' ? ['', '', '', ''] : ['', ''], h: SZ.mod === 'kviz' ? 0 : -1, t: SZ.ido ?? 20 }); mentL(); kerdRajz(); $$('#kerdesek textarea').pop().focus(); };
$('#kerdesek').addEventListener('input', e => { const i = +e.target.closest('[data-i]')?.dataset.i, q = SZ.k[i]; if (!q) return;
  if (e.target.dataset.k === 'q') q.q = e.target.value; if (e.target.dataset.o) q.o[+e.target.dataset.o] = e.target.value; mentL(); });
$('#kerdesek').addEventListener('change', e => { const i = +e.target.closest('[data-i]')?.dataset.i, q = SZ.k[i]; if (!q) return;
  if (e.target.dataset.k === 't') q.t = +e.target.value; if (e.target.dataset.h) { q.h = +e.target.dataset.h; kerdRajz(); } mentL(); });
$('#kerdesek').addEventListener('click', e => {
  const i = +e.target.closest('[data-i]')?.dataset.i, q = SZ.k[i]; if (!q) return; const a = e.target.closest('[data-a]')?.dataset.a, x = e.target.closest('[data-x]')?.dataset.x;
  if (x != null) { q.o.splice(+x, 1); if (q.h >= q.o.length || q.h === +x) q.h = SZ.mod === 'kviz' ? 0 : -1; else if (q.h > +x) q.h--; }
  else if (a === 'opc') q.o.push('');
  else if (a === 'fel' && i > 0) [SZ.k[i - 1], SZ.k[i]] = [q, SZ.k[i - 1]];
  else if (a === 'le' && i < SZ.k.length - 1) [SZ.k[i + 1], SZ.k[i]] = [q, SZ.k[i + 1]];
  else if (a === 'dup') SZ.k.splice(i + 1, 0, JSON.parse(JSON.stringify(q)));
  else if (a === 'del' && SZ.k.length > 1) SZ.k.splice(i, 1);
  else return;
  mentL(); kerdRajz();
});
$('#szInd').onclick = () => indit(SZ);
$('#szExport').onclick = () => letolt(new Blob([JSON.stringify({ hgws: 'kviz', ...SZ }, null, 1)], { type: 'application/json' }), (SZ.cim || 'kviz').replace(/[^\p{L}\d _.-]/gu, '') + '.json');
$('#szImport').onclick = () => $('#szImportF').click();
$('#szImportF').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const j = JSON.parse(await f.text()); if (!Array.isArray(j.k)) throw 0; const k = { id: uid8(), cim: j.cim || 'Importált', mod: j.mod === 'szav' ? 'szav' : 'kviz', ido: j.ido ?? 20, k: j.k.slice(0, 60).map(q => ({ q: String(q.q || ''), o: (q.o || []).slice(0, 6).map(String), h: +q.h || 0, t: +q.t || 0 })) };
    L.unshift(k); mentL(); szerk(k); toast('Importálva'); } catch { toast('Ez nem kvízfájl'); } };

/* ================= házigazda ================= */
let H = null;
function ellenoriz(k) {
  const hiba = k.k.findIndex(q => !q.q.trim() || q.o.filter(o => o.trim()).length < 2); if (hiba >= 0) return `A(z) ${hiba + 1}. kérdés hiányos (kérdés és legalább 2 válasz kell)`;
  if (k.mod === 'kviz') { const h2 = k.k.findIndex(q => !q.o[q.h]?.trim()); if (h2 >= 0) return `A(z) ${h2 + 1}. kérdésnél a helyes válasz üres`; }
  return '';
}
async function indit(k) {
  if (!B?.me?.tag) return toast('Kvíz indításához jelentkezz be az oldalon');
  const h = ellenoriz(k); if (h) { szerk(k); return toast(h); }
  // az üres válaszokat kiszűrjük, a helyes index ehhez igazodik
  const kerd = k.k.map(q => { const idx = q.o.map((o, j) => [o.trim(), j]).filter(x => x[0]); return { q: q.q.trim(), o: idx.map(x => x[0]), h: k.mod === 'kviz' ? idx.findIndex(x => x[1] === q.h) : -1, t: q.t }; });
  let kod = '';
  for (let p = 0; p < 6; p++) {
    kod = [...crypto.getRandomValues(new Uint8Array(6))].map(x => KODABC[x % KODABC.length]).join('');
    try { await B.letrehoz(kod, { host: B.me.uid, hostName: B.me.nev || 'Házigazda', cim: k.cim || 'Kvíz', mod: k.mod, kerdesek: kerd.map(q => ({ q: q.q, o: q.o, t: q.t })), allapot: 'lobby', akt: -1, felfedve: {}, eloszlas: {}, rang: [], createdAt: B.ts() }); break; }
    catch (e) { if (e.message !== 'foglalt' || p === 5) { console.error(e); return toast('Nem sikerült elindítani: ' + (e.code || e.message)); } }
  }
  H = { kod, k: { ...k, k: kerd }, akt: -1, allapot: 'lobby', jat: [], pont: {}, kezd: 0, elozoElo: '', off: [] };
  view('host'); $('#hCim').textContent = H.k.cim; history.replaceState(null, '', location.pathname + location.search + '#host=' + kod);
  H.off.push(B.figyelValaszok(kod, l => { H.jat = l.filter(x => x.nev); hostRajz(true); }));
  hostRajz();
}
function hostRajz(csakFrissit) {
  if (!H) return; const T = $('#hTart'), q = H.k.k[H.akt], kviz = H.k.mod === 'kviz';
  $('#hAllas').textContent = H.akt >= 0 && H.allapot !== 'vege' ? `${H.akt + 1} / ${H.k.k.length} · ${H.jat.length} játékos` : `${H.jat.length} játékos`;
  if (H.allapot === 'lobby') {
    if (csakFrissit && $('#hJat')) { $('#hJat').innerHTML = H.jat.map(j => `<span>${esc(j.nev)}</span>`).join('') || '<span class="kis" style="background:none">Várakozás a játékosokra…</span>'; $('#hIndit').disabled = !H.jat.length; return; }
    T.innerHTML = `<div class="card lobby"><div class="qr">${qrSvg(LINK(H.kod), { margin: 1 })}</div><div><div class="kodnagy">${H.kod}</div><div class="url">${esc(LINK(H.kod))}</div><div class="row" style="margin-top:10px"><button class="ghost kicsi" id="hMasol">Link másolása</button></div></div></div>
      <div class="card"><h2>Játékosok</h2><div class="jatekosok" id="hJat"></div><div class="vezerlo"><button id="hIndit" disabled>▶ Kezdés</button></div></div>`;
    $('#hMasol').onclick = () => masol(LINK(H.kod), 'Link másolva'); $('#hIndit').onclick = kovetkezo; hostRajz(true); return;
  }
  if (H.allapot === 'kerdes') {
    const val = H.jat.filter(j => j.v?.[H.akt] != null).length, db = szamol(H.akt);
    if (csakFrissit && $('#hVal')) { $('#hVal').textContent = val; $$('#hOpc .sav').forEach((s, i) => s.style.width = !kviz && val ? db[i] / val * 100 + '%' : '0'); if (val && val >= H.jat.length) felfed(); else if (!kviz && val) eloElo(); return; }
    T.innerHTML = `<div class="kerdes-nagy">${esc(q.q)}</div><div class="idosav">${q.t ? `<div class="ido" id="hIdo"><span>${q.t}</span></div>` : ''}<div class="vszam"><b id="hVal">${val}</b>válasz</div></div>
      <div class="hopc" id="hOpc">${q.o.map((o, i) => `<div class="c${i}"><span class="alak">${ALAK[i]}</span>${esc(o)}<i class="sav" style="width:0"></i></div>`).join('')}</div>
      <div class="vezerlo"><button class="ghost" id="hFelfed">${kviz ? 'Megoldás' : 'Eredmény'} most</button></div>`;
    $('#hFelfed').onclick = felfed; return;
  }
  if (H.allapot === 'eredmeny') {
    if (csakFrissit) return; const db = szamol(H.akt), max = Math.max(1, ...db), utolso = H.akt >= H.k.k.length - 1;
    T.innerHTML = `<div class="kerdes-nagy">${esc(q.q)}</div><div class="oszlop">${q.o.map((o, i) => `<div class="c${i}"><b>${db[i]}</b><i style="height:${db[i] / max * 170}px"></i><span>${ALAK[i]}</span></div>`).join('')}</div>
      <div class="hopc">${q.o.map((o, i) => `<div class="c${i}${kviz && i !== q.h ? ' rossz' : ''}"><span class="alak">${ALAK[i]}</span>${esc(o)}${kviz && i === q.h ? '<em>✔</em>' : ''}</div>`).join('')}</div>
      ${kviz ? `<h2 style="text-align:center;margin-top:20px">Állás</h2><div class="rang">${rangsor().slice(0, 5).map((r, i) => `<div><b>${i + 1}.</b><span>${esc(r.nev)}</span><em>${r.p.toLocaleString('hu-HU')}</em></div>`).join('')}</div>` : ''}
      <div class="vezerlo"><button id="hTov">${utolso ? 'Végeredmény' : 'Következő kérdés →'}</button></div>`;
    $('#hTov').onclick = utolso ? vege : kovetkezo; return;
  }
  if (H.allapot === 'vege') {
    if (csakFrissit) return; const r = rangsor();
    T.innerHTML = kviz ? `<h1 style="text-align:center">🏆 Végeredmény</h1><div class="dobogo">${[1, 0, 2].map(i => r[i] ? `<div><b>${esc(r[i].nev)}</b><i style="height:${[150, 110, 80][i]}px">${i + 1}</i><div class="kis">${r[i].p.toLocaleString('hu-HU')} pont</div></div>` : '').join('')}</div>
      <div class="rang">${r.slice(3, 15).map((x, i) => `<div><b>${i + 4}.</b><span>${esc(x.nev)}</span><em>${x.p.toLocaleString('hu-HU')}</em></div>`).join('')}</div>`
      : `<h1 style="text-align:center">📊 Eredmények</h1>${H.k.k.map((q, qi) => { const db = szamol(qi), ossz = db.reduce((a, b) => a + b, 0) || 1; return `<div class="card"><h2>${esc(q.q)}</h2>${q.o.map((o, i) => `<div class="row" style="margin:4px 0;flex-wrap:nowrap"><span class="c${i}" style="width:1.5rem;color:var(--c)">${ALAK[i]}</span><span style="flex:1">${esc(o)}</span><div style="width:40%;height:10px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden"><i class="c${i}" style="display:block;height:100%;width:${db[i] / ossz * 100}%;background:var(--c)"></i></div><b style="width:4.5rem;text-align:right">${db[i]} · ${Math.round(db[i] / ossz * 100)}%</b></div>`).join('')}</div>`; }).join('')}`;
    T.innerHTML += `<div class="vezerlo"><button class="ghost" id="hCsv">⬇ Eredmények CSV-ben</button><button id="hKesz">Bezárás</button></div>`;
    $('#hKesz').onclick = befejez; $('#hCsv').onclick = csv;
  }
}
const szamol = qi => { const n = H.k.k[qi].o.length, db = Array(n).fill(0); H.jat.forEach(j => { const v = j.v?.[qi]; if (v && v[0] >= 0 && v[0] < n) db[v[0]]++; }); return db; };
function rangsor() {
  return H.jat.map(j => { let p = 0; for (let qi = 0; qi <= Math.min(H.akt, H.k.k.length - 1); qi++) { if (H.allapot === 'kerdes' && qi === H.akt) continue; const q = H.k.k[qi], v = j.v?.[qi]; if (v && v[0] === q.h && (!q.t || v[1] <= q.t * 1000 + 1500)) p += pontOf(v[1], q.t); } return { uid: j.uid, nev: j.nev, p }; })
    .sort((a, b) => b.p - a.p || a.nev.localeCompare(b.nev, 'hu'));
}
let idoT = null, eloT = 0;
async function kovetkezo() {
  H.akt++; H.allapot = 'kerdes'; H.kezd = performance.now(); hostRajz();
  await B.frissit(H.kod, { allapot: 'kerdes', akt: H.akt, kezd: B.ts() }).catch(e => toast('Hiba: ' + (e.code || e.message)));
  clearInterval(idoT); const t = H.k.k[H.akt].t;
  if (t) idoT = setInterval(() => { const m = t - (performance.now() - H.kezd) / 1000, el = $('#hIdo'); if (el) { el.style.setProperty('--p', Math.max(0, m / t * 100) + '%'); el.firstElementChild.textContent = Math.max(0, Math.ceil(m)); } if (m <= -0.8) felfed(); }, 200);
}
let eloKes = null;
function eloElo() {   // szavazásnál élő eloszlás a játékosoknak, legfeljebb 1,5 másodpercenként (a késve jövőket is elküldi)
  if (eloKes) return; const var_ = 1500 - (Date.now() - eloT);
  if (var_ > 0) { eloKes = setTimeout(() => { eloKes = null; eloElo(); }, var_); return; }
  if (!H || H.allapot !== 'kerdes') return; const db = szamol(H.akt), s = H.akt + ':' + db.join(','); if (s === H.elozoElo) return;
  H.elozoElo = s; eloT = Date.now(); B.frissit(H.kod, { ['eloszlas.' + H.akt]: db }).catch(() => {});
}
async function felfed() {
  if (H.allapot !== 'kerdes') return; clearInterval(idoT); H.allapot = 'eredmeny'; hostRajz();
  const q = H.k.k[H.akt], r = rangsor();
  await B.frissit(H.kod, { allapot: 'eredmeny', ['felfedve.' + H.akt]: q.h, ['eloszlas.' + H.akt]: szamol(H.akt), rang: H.k.mod === 'kviz' ? r.slice(0, 50).map(x => ({ u: x.uid, n: x.nev, p: x.p })) : [] }).catch(e => toast('Hiba: ' + (e.code || e.message)));
}
async function vege() { H.allapot = 'vege'; hostRajz(); await B.frissit(H.kod, { allapot: 'vege', rang: H.k.mod === 'kviz' ? rangsor().slice(0, 50).map(x => ({ u: x.uid, n: x.nev, p: x.p })) : [] }).catch(() => {}); }
let befIgeny = false;
async function befejez() { clearInterval(idoT); H?.off.forEach(f => f()); if (H) await B.torol(H.kod); H = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.body.classList.remove('teljes'); menu(); }
$('#hBezar').onclick = e => { if (H?.allapot === 'vege' || befIgeny) { befIgeny = false; return befejez(); } befIgeny = true; e.target.textContent = 'Biztos? A kvíz megszűnik'; e.target.classList.add('piros'); setTimeout(() => { befIgeny = false; e.target.textContent = 'Befejezés'; e.target.classList.remove('piros'); }, 3000); };
$('#hTeljes').onclick = () => { document.body.classList.toggle('teljes'); if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen().catch(() => {}); };
function csv() {
  const sor = [['Játékos', ...H.k.k.map((q, i) => `${i + 1}. ${q.q}`), ...(H.k.mod === 'kviz' ? ['Pont'] : [])]], r = new Map(rangsor().map(x => [x.uid, x.p]));
  H.jat.forEach(j => sor.push([j.nev, ...H.k.k.map((q, i) => { const v = j.v?.[i]; return v ? q.o[v[0]] : ''; }), ...(H.k.mod === 'kviz' ? [r.get(j.uid) || 0] : [])]));
  letolt(new Blob(['﻿' + sor.map(s => s.map(x => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n')], { type: 'text/csv' }), (H.k.cim || 'kviz') + ' eredmények.csv');
}

/* ================= játékos ================= */
let P = null;
async function csatlakozik(kod) {
  view('jatekos'); $('#jTart').innerHTML = '<div class="jkozep"><div class="nagy">⏳</div><h2>Csatlakozás…</h2></div>';
  try { await B.jatekosDb(); } catch (e) { console.error(e); $('#jTart').innerHTML = `<div class="jkozep"><div class="nagy">⚠️</div><h2>Nem sikerült csatlakozni</h2><p class="kis">${esc(e.code || e.message || '')}</p><button class="ghost" data-menu>Vissza</button></div>`; return; }
  P?.off?.(); P = { kod, d: null, nev: tar.get('hgws_kviz_nev', '') || B.me.nev || '', bent: false, akt: -2, valasz: {}, t0: 0 };
  P.off = B.figyel(kod, d => { const elso = !P.d; P.d = d; if (!d) return jatRajz(elso ? 'nincs' : 'vege-torolve'); jatRajz(); });
}
function jatRajz(kulon) {
  const T = $('#jTart'), d = P.d;
  if (kulon === 'nincs') { T.innerHTML = `<div class="jkozep"><div class="nagy">🔍</div><h2>Nincs ilyen kvíz</h2><p class="kis">Ellenőrizd a kódot: ${esc(P.kod)}</p><button class="ghost" data-menu>Vissza</button></div>`; return; }
  if (kulon === 'vege-torolve') { T.innerHTML = `<div class="jkozep"><div class="nagy">👋</div><h2>A kvíz véget ért</h2><button class="ghost" data-menu>Vissza</button></div>`; return; }
  if (!P.bent) {
    if ($('#jNev')) return;
    T.innerHTML = `<div class="jkozep"><div class="nagy">🎯</div><h2>${esc(d.cim)}</h2><p class="kis">${d.mod === 'szav' ? 'Szavazás' : 'Kvíz'} · ${d.kerdesek.length} kérdés · házigazda: ${esc(d.hostName)}</p>
      <form id="jBe" class="row" style="justify-content:center"><input type="text" id="jNev" maxlength="20" placeholder="Beceneved" value="${esc(P.nev)}" style="max-width:240px;text-align:center;font-size:1.1rem" autocomplete="nickname"><button>Belépés</button></form></div>`;
    $('#jBe').onsubmit = async e => { e.preventDefault(); const n = $('#jNev').value.trim().replace(/\s+/g, ' ');
      if (n.length < 2) return toast('Legalább 2 karakteres név kell'); if (B.badName?.(n)) return toast('Ezt a nevet válaszd másra');
      P.nev = n; tar.set('hgws_kviz_nev', n);
      try { await B.valasz(P.kod, { nev: n, v: {} }, true); P.bent = true; jatRajz(); } catch (err) { console.error(err); toast('Nem sikerült belépni: ' + (err.code || err.message)); } };
    return;
  }
  const fej = `<div class="jfej"><span>${esc(P.nev)}</span><span class="kis">${d.akt >= 0 ? `${Math.min(d.akt + 1, d.kerdesek.length)} / ${d.kerdesek.length}` : ''}</span><span>${d.mod === 'kviz' ? sajatPont().toLocaleString('hu-HU') + ' pont' : ''}</span></div>`;
  if (d.allapot === 'lobby') { T.innerHTML = fej + `<div class="jkozep"><div class="nagy">✅</div><h2>Bent vagy!</h2><p>Látod a neved a kivetítőn? Hamarosan kezdünk.</p></div>`; return; }
  if (d.allapot === 'kerdes') {
    const q = d.kerdesek[d.akt]; if (P.akt !== d.akt) { P.akt = d.akt; P.t0 = performance.now(); }
    if (P.valasz[d.akt] != null) { T.innerHTML = fej + `<div class="jkozep"><div class="nagy" style="color:#fff">${ALAK[P.valasz[d.akt][0]]}</div><h2>Válasz elküldve</h2><p class="kis">Várjuk a többieket…</p>${d.mod === 'szav' && d.eloszlas?.[d.akt] ? eloszlasHtml(q, d.eloszlas[d.akt]) : ''}</div>`; return; }
    if ($('#jGomb') && $('#jGomb').dataset.akt === String(d.akt)) return;
    T.innerHTML = fej + `<div class="jkerd">${esc(q.q)}</div>${q.t ? `<div class="kis" id="jIdo" style="margin-top:4px"></div>` : ''}<div class="jgombok${q.o.length <= 2 ? '' : ''}" id="jGomb" data-akt="${d.akt}">${q.o.map((o, i) => `<button class="c${i}" data-o="${i}"><span class="alak">${ALAK[i]}</span>${esc(o)}</button>`).join('')}</div>`;
    $('#jGomb').onclick = async e => { const b = e.target.closest('[data-o]'); if (!b || P.valasz[d.akt] != null) return; const ms = Math.round(performance.now() - P.t0);
      if (q.t && ms > q.t * 1000 + 1000) return toast('Lejárt az idő');
      P.valasz[d.akt] = [+b.dataset.o, ms]; navigator.vibrate?.(30); jatRajz();
      try { await B.valasz(P.kod, { ['v.' + d.akt]: [+b.dataset.o, ms] }); } catch (err) { delete P.valasz[d.akt]; toast('Nem ment el: ' + (err.code || err.message)); jatRajz(); } };
    if (q.t) { clearInterval(P.idoT); P.idoT = setInterval(() => { const m = q.t - (performance.now() - P.t0) / 1000, el = $('#jIdo'); if (!el || P.valasz[d.akt] != null) return clearInterval(P.idoT); el.textContent = m > 0 ? `${Math.ceil(m)} mp` : 'Lejárt az idő'; }, 250); }
    return;
  }
  if (d.allapot === 'eredmeny') {
    const q = d.kerdesek[d.akt], v = P.valasz[d.akt], h = d.felfedve?.[d.akt];
    if (d.mod === 'szav') { T.innerHTML = fej + `<div class="jkozep"><div class="eredm semleges" style="width:100%"><div class="nagy">📊</div><h2>${esc(q.q)}</h2>${eloszlasHtml(q, d.eloszlas?.[d.akt] || [])}</div></div>`; return; }
    const jo = v && v[0] === h, sajat = (d.rang || []).findIndex(r => r.u === B.me.uid);
    T.innerHTML = fej + `<div class="jkozep"><div class="eredm ${jo ? 'jo' : 'rossz'}" style="width:100%"><div class="nagy">${jo ? '✔' : v ? '✖' : '⏱'}</div><h2>${jo ? 'Helyes!' : v ? 'Nem talált' : 'Nem válaszoltál'}</h2>
      ${jo ? `<div class="pontjel">+${pontOf(v[1], q.t).toLocaleString('hu-HU')}</div>` : `<p>Helyes: ${ALAK[h]} ${esc(q.o[h] || '')}</p>`}${sajat >= 0 ? `<p style="margin-top:10px">Helyezés: <b>${sajat + 1}.</b></p>` : ''}</div></div>`;
    return;
  }
  if (d.allapot === 'vege') {
    const sajat = (d.rang || []).findIndex(r => r.u === B.me.uid);
    T.innerHTML = fej + `<div class="jkozep"><div class="nagy">${d.mod === 'szav' ? '🙏' : sajat === 0 ? '🥇' : sajat === 1 ? '🥈' : sajat === 2 ? '🥉' : '🏁'}</div><h2>${d.mod === 'szav' ? 'Köszönjük a szavazatod!' : 'Vége!'}</h2>
      ${d.mod === 'kviz' ? `<p class="pontjel">${sajatPont().toLocaleString('hu-HU')} pont</p>${sajat >= 0 ? `<p>${sajat + 1}. hely a(z) ${d.rang.length} játékosból</p>` : ''}` : ''}<button class="ghost" data-menu>Kilépés</button></div>`;
  }
}
function eloszlasHtml(q, db) { const ossz = db.reduce((a, b) => a + b, 0) || 1; return `<div style="width:100%;margin-top:10px;text-align:left">${q.o.map((o, i) => `<div style="margin:6px 0"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span>${ALAK[i]} ${esc(o)}</span><b>${Math.round((db[i] || 0) / ossz * 100)}%</b></div><div style="height:8px;border-radius:9px;background:rgba(255,255,255,.15)"><i class="c${i}" style="display:block;height:100%;border-radius:9px;width:${(db[i] || 0) / ossz * 100}%;background:var(--c)"></i></div></div>`).join('')}</div>`; }
function sajatPont() { const d = P.d; let p = 0; for (const [qi, h] of Object.entries(d.felfedve || {})) { const v = P.valasz[qi], q = d.kerdesek[qi]; if (v && v[0] === h) p += pontOf(v[1], q.t); } return p; }
document.addEventListener('click', e => { if (e.target.closest('[data-menu]')) { P?.off?.(); P = null; menu(); } });

/* ================= indulás ================= */
function utvonal() {
  const h = decodeURIComponent(location.hash.slice(1)).toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(h)) return csatlakozik(h);
  menu();
}
(async () => {
  B = LOCAL ? hatterHelyi() : await hatterFire();
  if (!B) { $('#wrap').innerHTML = '<div class="card"><h2>A kvíz most nem érhető el</h2><p class="kis">Az adatbázis nincs beállítva.</p></div>'; return; }
  utvonal();
})();
addEventListener('hashchange', () => { if (!H) utvonal(); });
