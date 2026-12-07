// HGWS Útvonaltervező – megállók, optimális sorrend, költség, menetlevél
import { $, $$, esc, toast, tar, letolt, masol, ft } from '../kozos.js?v=202612070931';
import { Terkep } from './terkep.js?v=202612070931';

const OSRM = 'https://router.project-osrm.org', MAXM = 25;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hav = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const idoStr = s => { s = Math.round(s / 60); const h = Math.floor(s / 60), m = s % 60; return h ? `${h} ó ${m} p` : `${m} p`; };
const ora = d => d.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' });

/* ================= állapot ================= */
let R = tar.get('hgws_utv_akt', null) || { id: uid(), nev: 'Új útvonal', m: [], kor: false };
let U = null;   // az utolsó útvonal-számítás
const BE = tar.get('hgws_utv_beall', {}) || {};
['megall', 'fogy', 'ar', 'kmdij', 'szorzo'].forEach(k => { if (BE[k] != null) $('#' + k).value = BE[k]; });
const most = new Date(); most.setMinutes(Math.ceil(most.getMinutes() / 15) * 15, 0, 0);
const helyi = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
$('#indulas').value = helyi(most);
const terkep = new Terkep($('#terkep'), { lat: 47.6, lon: 19.8, z: 7, katt: (lat, lon) => hozzaad({ lat, lon, nev: 'Kijelölt pont', cim: `${lat.toFixed(5)}, ${lon.toFixed(5)}` }, true) });

function mentes() { R.nev = $('#nev').value.trim() || 'Új útvonal'; tar.set('hgws_utv_akt', R); }
$('#nev').oninput = mentes;
$('#kor').onchange = e => { R.kor = e.target.checked; mentes(); szamol(); };
['megall', 'fogy', 'ar', 'kmdij', 'szorzo', 'indulas'].forEach(k => $('#' + k).addEventListener('input', () => { BE[k] = $('#' + k).value; if (k !== 'indulas') tar.set('hgws_utv_beall', BE); kiir(); }));

/* ================= megállók ================= */
function hozzaad(p, forditott) {
  if (R.m.length >= MAXM) return toast(`Legfeljebb ${MAXM} megálló lehet`);
  const m = { id: uid(), lat: +p.lat, lon: +p.lon, nev: p.nev || 'Megálló', cim: p.cim || '' }; R.m.push(m); mentes(); lista(); szamol(true);
  if (forditott) visszaKeres(m);
}
async function visszaKeres(m) {
  try { const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${m.lat}&lon=${m.lon}&accept-language=hu&zoom=18`); const j = await r.json(); if (!j?.address) return;
    const a = j.address; m.nev = j.name || [a.road, a.house_number].filter(Boolean).join(' ') || a.village || a.town || a.city || m.nev; m.cim = [a.postcode, a.city || a.town || a.village, a.road && [a.road, a.house_number].filter(Boolean).join(' ')].filter(Boolean).join(' · '); mentes(); lista(); } catch (_) {}
}
function lista() {
  const L = $('#megallok'), n = R.m.length;
  L.innerHTML = n ? R.m.map((m, i) => `<li data-i="${i}" class="${i === n - 1 && n > 1 && !R.kor ? 'utolso' : ''}"><span class="szam" title="Húzd az átrendezéshez">${i + 1}</span><div class="nv"><b>${esc(m.nev)}</b><small>${esc(m.cim || '')}${eta(i)}</small></div><button class="x" data-del="${i}" aria-label="Törlés">✕</button></li>${U?.legs?.[i] && (i < n - 1 || R.kor) ? `<div class="szakasz">↓ ${ft(U.legs[i].km, 1)} km · ${idoStr(U.legs[i].sec * +$('#szorzo').value)}</div>` : ''}`).join('')
    : '<li class="ures">Keress rá egy címre, vagy kattints a térképre.</li>';
  if (R.kor && n > 1 && U?.legs?.[n - 1]) L.insertAdjacentHTML('beforeend', `<li class="utolso"><span class="szam">↺</span><div class="nv"><b>${esc(R.m[0].nev)}</b><small>visszaérkezés${eta(n)}</small></div></li>`);
  jelolok();
}
function eta(i) { if (!U?.ok || i === 0) return ''; const t = idopontok(); return t[i] ? ` · érk. ${ora(t[i])}` : ''; }
function idopontok() {
  const ind = new Date($('#indulas').value || Date.now()), sz = +$('#szorzo').value, mp = (+$('#megall').value || 0) * 60, ki = [ind]; let t = ind.getTime();
  U.legs.forEach((l, i) => { t += l.sec * sz * 1000; ki.push(new Date(t)); t += mp * 1000; }); return ki;
}
$('#megallok').addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (d) { R.m.splice(+d.dataset.del, 1); mentes(); lista(); szamol(true); return; }
  const li = e.target.closest('li[data-i]'); if (li && !e.target.closest('.szam')) { const m = R.m[+li.dataset.i]; terkep.nezet(m.lat, m.lon, Math.max(terkep.z, 14)); } });
// átrendezés húzással (a sorszámot fogva)
$('#megallok').addEventListener('pointerdown', e => {
  const h = e.target.closest('.szam'), li = h?.closest('li[data-i]'); if (!li) return; e.preventDefault(); const L = $('#megallok'); let hova = +li.dataset.i; const honnan = hova;
  li.classList.add('huz'); try { h.setPointerCapture(e.pointerId); } catch {}
  const mv = m => { const sorok = $$('li[data-i]', L); for (const s of sorok) { const r = s.getBoundingClientRect(); if (m.clientY >= r.top && m.clientY <= r.bottom) { hova = +s.dataset.i; sorok.forEach(x => x.style.borderTop = ''); s.style.borderTop = hova !== honnan ? '2px solid var(--gold)' : ''; } } };
  const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); li.classList.remove('huz'); if (hova !== honnan) { const [x] = R.m.splice(honnan, 1); R.m.splice(hova, 0, x); mentes(); szamol(true); } lista(); };
  h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
});
$('#megfordit').onclick = () => { R.m.reverse(); mentes(); lista(); szamol(true); };
function jelolok() {
  terkep.torolJelolok(); const n = R.m.length;
  R.m.forEach((m, i) => { const szin = i === 0 ? '#2f9e44' : i === n - 1 && !R.kor && n > 1 ? '#e5484d' : '#2f6fe4';
    terkep.jelolo(m.lat, m.lon, `<div class="tu"><svg viewBox="0 0 30 40"><path d="M15 39C15 39 2 23 2 14a13 13 0 0 1 26 0c0 9-13 25-13 25z" fill="${szin}" stroke="#fff" stroke-width="2"/></svg><b>${i + 1}</b></div>`,
      { cim: m.nev, huzhato: true, huz: (lat, lon) => { m.lat = lat; m.lon = lon; m.nev = 'Áthelyezett pont'; m.cim = ''; mentes(); szamol(); visszaKeres(m); }, katt: () => { const li = $(`li[data-i="${i}"]`); li?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); li?.animate([{ background: 'rgba(232,182,86,.3)' }, { background: '' }], 800); } }); });
}

/* ================= kereső ================= */
let kT, kAb, kTal = [], kSel = -1;
$('#kereses').addEventListener('input', e => { clearTimeout(kT); const q = e.target.value.trim(); if (q.length < 3) { $('#talalat').hidden = true; return; } kT = setTimeout(() => keres(q), 350); });
async function keres(q) {
  kAb?.abort(); kAb = new AbortController();
  try {
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=7&lat=${terkep.lat.toFixed(3)}&lon=${terkep.lon.toFixed(3)}`, { signal: kAb.signal }); const j = await r.json();
    kTal = (j.features || []).map(f => { const p = f.properties, [lon, lat] = f.geometry.coordinates, ut = [p.street, p.housenumber].filter(Boolean).join(' ');
      return { lat, lon, nev: p.name || ut || p.city || 'Hely', cim: [p.postcode, p.city || p.town || p.village || p.county, p.name && ut ? ut : '', p.country !== 'Magyarország' && p.country !== 'Hungary' ? p.country : ''].filter(Boolean).join(' · ') }; });
    kSel = -1; talalat();
  } catch (e) { if (e.name !== 'AbortError') { $('#talalat').innerHTML = '<button disabled>A kereső most nem érhető el</button>'; $('#talalat').hidden = false; } }
}
function talalat() { $('#talalat').innerHTML = kTal.length ? kTal.map((t, i) => `<button data-t="${i}" class="${i === kSel ? 'on' : ''}">${esc(t.nev)}<small>${esc(t.cim)}</small></button>`).join('') : '<button disabled>Nincs találat</button>'; $('#talalat').hidden = false; }
$('#talalat').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) valaszt(+b.dataset.t); });
function valaszt(i) { const t = kTal[i]; if (!t) return; hozzaad(t); $('#kereses').value = ''; $('#talalat').hidden = true; terkep.nezet(t.lat, t.lon, Math.max(terkep.z, 12)); }
$('#kereses').addEventListener('keydown', e => { if ($('#talalat').hidden) return;
  if (e.key === 'ArrowDown') { kSel = Math.min(kTal.length - 1, kSel + 1); talalat(); e.preventDefault(); } if (e.key === 'ArrowUp') { kSel = Math.max(0, kSel - 1); talalat(); e.preventDefault(); }
  if (e.key === 'Enter') { valaszt(Math.max(0, kSel)); e.preventDefault(); } if (e.key === 'Escape') $('#talalat').hidden = true; });
document.addEventListener('click', e => { if (!e.target.closest('.kereso')) $('#talalat').hidden = true; });
$('#helyem').onclick = () => { if (!navigator.geolocation) return toast('A böngésző nem adja meg a helyzetet');
  navigator.geolocation.getCurrentPosition(p => { const m = { lat: p.coords.latitude, lon: p.coords.longitude, nev: 'Saját helyzet', cim: '' }; hozzaad(m, true); terkep.nezet(m.lat, m.lon, 13); },
    () => toast('Nem sikerült lekérni a helyzetet'), { enableHighAccuracy: true, timeout: 10000 }); };

/* ================= útvonal ================= */
const koord = l => l.map(m => `${m.lon.toFixed(6)},${m.lat.toFixed(6)}`).join(';');
let szT, szSzam = 0;
function szamol(illeszt) { clearTimeout(szT); szT = setTimeout(() => utvonal(illeszt), 300); }
async function utvonal(illeszt) {
  const sz = ++szSzam, l = R.kor && R.m.length > 1 ? [...R.m, R.m[0]] : R.m;
  if (l.length < 2) { U = null; terkep.vonal([]); kiir(); lista(); if (illeszt && R.m.length) terkep.illeszt(R.m.map(m => [m.lat, m.lon])); return; }
  try {
    const r = await fetch(`${OSRM}/route/v1/driving/${koord(l)}?overview=full&geometries=geojson`); const j = await r.json(); if (sz !== szSzam) return;
    if (j.code !== 'Ok') throw new Error(j.message || j.code);
    const ut = j.routes[0]; U = { ok: true, km: ut.distance / 1000, sec: ut.duration, legs: ut.legs.map(x => ({ km: x.distance / 1000, sec: x.duration })), geo: ut.geometry.coordinates.map(([lo, la]) => [la, lo]) };
  } catch (e) {
    if (sz !== szSzam) return; console.warn(e);
    const legs = l.slice(1).map((m, i) => { const km = hav(l[i], m) * 1.3; return { km, sec: km / 65 * 3600 }; });
    U = { ok: true, kozelito: true, km: legs.reduce((a, x) => a + x.km, 0), sec: legs.reduce((a, x) => a + x.sec, 0), legs, geo: l.map(m => [m.lat, m.lon]) };
  }
  terkep.vonal([{ p: U.geo, szin: '#ffffff', v: 9, atl: .9 }, { p: U.geo, szin: U.kozelito ? '#e5761a' : '#2f6fe4', v: 5, szagg: U.kozelito }]);
  if (illeszt) terkep.illeszt([...U.geo, ...R.m.map(m => [m.lat, m.lon])]);
  kiir(); lista();
}
function kiir() {
  const O = $('#osszeg'); if (!U?.ok) { O.innerHTML = ''; return; }
  const sz = +$('#szorzo').value, mp = (+$('#megall').value || 0) * 60 * Math.max(0, R.m.length - (R.kor ? 1 : 2)), menet = U.sec * sz, liter = U.km * (+$('#fogy').value || 0) / 100, koltseg = liter * (+$('#ar').value || 0) + U.km * (+$('#kmdij').value || 0);
  const t = idopontok(), erk = t[t.length - 1];
  O.innerHTML = `<div><span>Táv</span><b>${ft(U.km, 1)} km</b></div><div><span>Vezetés</span><b>${idoStr(menet)}</b></div><div><span>Összes idő</span><b>${idoStr(menet + mp)}</b></div><div><span>Érkezés</span><b>${ora(erk)}</b></div>
    <div><span>Üzemanyag</span><b>${ft(liter, 1)} l</b></div><div><span>Költség</span><b>${ft(koltseg)} Ft</b></div>${U.kozelito ? '<div class="figy">⚠ Az útvonalszerver nem érhető el – légvonalból becsült értékek</div>' : ''}`;
  if (!$('#megallok li.huz')) lista();
}

/* ================= optimalizálás ================= */
$('#optim').onclick = async () => {
  const n = R.m.length; if (n < 3 + (R.kor ? -1 : 0)) return toast('Legalább 3 megálló kell hozzá');
  const elotte = U?.km; $('#optim').disabled = true;
  try {
    const r = await fetch(`${OSRM}/trip/v1/driving/${koord(R.m)}?source=first&destination=${R.kor ? 'any' : 'last'}&roundtrip=${R.kor}&overview=false`); const j = await r.json();
    if (j.code !== 'Ok') throw new Error(j.code); const uj = []; j.waypoints.forEach((w, i) => uj[w.waypoint_index] = R.m[i]); R.m = uj.filter(Boolean);
  } catch (e) { console.warn(e); R.m = helyiOpt(R.m, R.kor); }
  finally { $('#optim').disabled = false; }
  mentes(); await utvonal(true);
  toast(elotte && U ? (U.km < elotte - 0.05 ? `Rövidebb lett: ${ft(elotte, 1)} → ${ft(U.km, 1)} km` : 'Ez már a legjobb sorrend') : 'Sorrend optimalizálva');
};
function helyiOpt(m, kor) {   // legközelebbi szomszéd + 2-opt légvonalban (ha az OSRM nem elérhető)
  const n = m.length, d = (a, b) => hav(m[a], m[b]); let ut = [0]; const marad = new Set([...Array(n).keys()].slice(1)); if (!kor) marad.delete(n - 1);
  while (marad.size) { const u = ut[ut.length - 1]; let best = null; for (const x of marad) if (best == null || d(u, x) < d(u, best)) best = x; ut.push(best); marad.delete(best); }
  if (!kor) ut.push(n - 1);
  const hossz = u => u.slice(1).reduce((s, x, i) => s + d(u[i], x), 0) + (kor ? d(u[u.length - 1], u[0]) : 0);
  let javult = true; while (javult) { javult = false; for (let i = 1; i < ut.length - 2; i++) for (let k = i + 1; k < ut.length - (kor ? 0 : 1); k++) { const uj = [...ut.slice(0, i), ...ut.slice(i, k + 1).reverse(), ...ut.slice(k + 1)]; if (hossz(uj) < hossz(ut) - 1e-9) { ut = uj; javult = true; } } }
  return ut.map(i => m[i]);
}

/* ================= menetlevél, GPX, megosztás ================= */
$('#nyomtat').onclick = () => {
  if (!U?.ok) return toast('Előbb adj meg legalább két megállót'); const t = idopontok(), l = R.kor ? [...R.m, R.m[0]] : R.m, mp = +$('#megall').value || 0;
  const liter = U.km * (+$('#fogy').value || 0) / 100, ks = liter * (+$('#ar').value || 0) + U.km * (+$('#kmdij').value || 0);
  $('#nyomtatas').innerHTML = `<h1>Menetlevél – ${esc(R.nev)}</h1><div>Dátum: ${new Date($('#indulas').value).toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })} · Indulás: ${ora(t[0])}</div>
    <div class="ossz"><span>Táv: <b>${ft(U.km, 1)} km</b></span><span>Vezetési idő: <b>${idoStr(U.sec * +$('#szorzo').value)}</b></span><span>Üzemanyag: <b>${ft(liter, 1)} l</b></span><span>Költség: <b>${ft(ks)} Ft</b></span></div>
    <table><thead><tr><th>#</th><th>Megálló</th><th>Cím</th><th>Szakasz</th><th>Érkezés</th><th>Indulás</th><th>Megjegyzés / aláírás</th></tr></thead><tbody>
    ${l.map((m, i) => `<tr><td>${i + 1}</td><td>${esc(m.nev)}</td><td>${esc(m.cim || `${m.lat.toFixed(5)}, ${m.lon.toFixed(5)}`)}</td><td>${i ? `${ft(U.legs[i - 1].km, 1)} km` : ''}</td><td>${i ? ora(t[i]) : ''}</td><td>${i === 0 ? ora(t[0]) : i < l.length - 1 ? ora(new Date(t[i].getTime() + mp * 60000)) : ''}</td><td style="width:22%"></td></tr>`).join('')}
    </tbody></table><div class="alair"><span>Gépkocsivezető</span><span>Ellenőrizte</span></div>${U.kozelito ? '<p>Az értékek légvonalból becsültek.</p>' : ''}<p style="margin-top:14px;color:#666">HGWS Útvonaltervező · © OpenStreetMap-közreműködők</p>`;
  window.print();
};
$('#gpx').onclick = () => {
  if (!R.m.length) return toast('Nincs megálló'); const e = s => esc(s);
  const g = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="HGWS Útvonaltervező" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${e(R.nev)}</name></metadata>\n`
    + R.m.map(m => `<wpt lat="${m.lat}" lon="${m.lon}"><name>${e(m.nev)}</name>${m.cim ? `<desc>${e(m.cim)}</desc>` : ''}</wpt>`).join('\n')
    + (U?.geo ? `\n<trk><name>${e(R.nev)}</name><trkseg>${U.geo.map(([la, lo]) => `<trkpt lat="${la.toFixed(6)}" lon="${lo.toFixed(6)}"/>`).join('')}</trkseg></trk>` : '') + '\n</gpx>';
  letolt(new Blob([g], { type: 'application/gpx+xml' }), (R.nev || 'utvonal').replace(/[^\p{L}\d _.-]/gu, '') + '.gpx');
};
$('#gmaps').onclick = () => {
  if (R.m.length < 2) return toast('Legalább két megálló kell'); const l = R.kor ? [...R.m, R.m[0]] : R.m, p = m => `${m.lat.toFixed(6)},${m.lon.toFixed(6)}`, kozte = l.slice(1, -1);
  if (kozte.length > 9) toast('A Google Maps legfeljebb 9 köztes megállót fogad – az első 9 került bele');
  window.open(`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${p(l[0])}&destination=${p(l[l.length - 1])}${kozte.length ? '&waypoints=' + kozte.slice(0, 9).map(p).join('|') : ''}`, '_blank', 'noopener');
};
async function tomorit(s) { const b = new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw')); const u = new Uint8Array(await new Response(b).arrayBuffer()); let r = ''; u.forEach(x => r += String.fromCharCode(x)); return btoa(r).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function kicsomagol(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
$('#megoszt').onclick = async () => { if (!R.m.length) return toast('Nincs megálló'); const d = await tomorit(JSON.stringify({ n: R.nev, k: R.kor ? 1 : 0, m: R.m.map(m => [+m.lat.toFixed(5), +m.lon.toFixed(5), m.nev, m.cim]) }));
  masol('https://hgery08.hu/#/eszkozok/utvonal/u=' + d, 'Megosztható link a vágólapon'); };

/* ================= mentett útvonalak ================= */
const LK = 'hgws_utv_lista'; let ML = tar.get(LK, []) || [];
function mentettek() {
  $('#mLista').innerHTML = ML.length ? ML.map(u => `<div data-id="${u.id}"><b data-a="nyit">${esc(u.nev)}</b><span class="kis">${u.m.length} megálló</span><button class="ghost kicsi" data-a="del">✕</button></div>`).join('') : '<p class="kis">Még nincs mentett útvonal.</p>';
  $('#mModal').hidden = false;
}
function eltesz() { if (!R.m.length) return; mentes(); const i = ML.findIndex(u => u.id === R.id), c = JSON.parse(JSON.stringify({ ...R, t: Date.now() })); if (i >= 0) ML[i] = c; else ML.unshift(c); tar.set(LK, ML); }
$('#mentettek').onclick = () => { eltesz(); mentettek(); };
$('#ujUt').onclick = () => { eltesz(); R = { id: uid(), nev: 'Új útvonal', m: [], kor: false }; betolt(); toast(ML.length ? 'Az előző útvonal a mentettek közé került' : 'Új útvonal'); };
$('#mModal').onclick = e => { if (e.target.id === 'mModal' || e.target.closest('[data-zar]')) { $('#mModal').hidden = true; return; }
  const id = e.target.closest('[data-id]')?.dataset.id, a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
  if (a === 'nyit') { eltesz(); R = JSON.parse(JSON.stringify(ML.find(u => u.id === id))); betolt(); $('#mModal').hidden = true; }
  if (a === 'del') { ML = ML.filter(u => u.id !== id); tar.set(LK, ML); mentettek(); } };
function betolt() { $('#nev').value = R.nev; $('#kor').checked = !!R.kor; mentes(); U = null; lista(); szamol(true); }

(async () => {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith('u=')) { try { const j = JSON.parse(await kicsomagol(h.slice(2))); eltesz(); R = { id: uid(), nev: j.n || 'Megosztott útvonal', kor: !!j.k, m: j.m.map(([lat, lon, nev, cim]) => ({ id: uid(), lat, lon, nev, cim })) }; toast('Megosztott útvonal betöltve'); history.replaceState(null, '', location.pathname + location.search); } catch { toast('A link sérült'); } }
  betolt();
})();
