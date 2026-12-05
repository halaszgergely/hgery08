// HGWS Feliratozó – betöltés, felismerés, szerkesztés, idővonal, export, beégetés
import { $, $$, esc, toast, tar, letolt } from '../kozos.js?v=202612051010';

const video = $('#video');
let F = [], fajl = null, fajlUrl = '', hang = null, kij = -1, munkas = null, fut = false;
const uid = () => Math.random().toString(36).slice(2, 9);
const rend = () => F.sort((a, b) => a.a - b.a);

/* ================= időformátumok ================= */
const pad = (n, w = 2) => String(n).padStart(w, '0');
function idoKi(s, sep = ',') { s = Math.max(0, s); const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, ss = Math.floor(ms / 1000) % 60; return `${pad(h)}:${pad(m)}:${pad(ss)}${sep}${pad(ms % 1000, 3)}`; }
const roviditett = s => { s = Math.max(0, s); const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; };
function idoBe(t) { const m = String(t).trim().replace(',', '.').match(/^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$|^(\d+(?:\.\d+)?)$/); if (!m) return NaN; if (m[4]) return +m[4]; return (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3]; }
function srtBe(s) {
  return s.replace(/\r/g, '').replace(/^WEBVTT[^\n]*\n/, '').split(/\n{2,}/).map(b => { const l = b.trim().split('\n'); const i = l.findIndex(x => x.includes('-->')); if (i < 0) return null;
    const [x, y] = l[i].split('-->').map(z => idoBe(z.trim().split(/\s+/)[0])); const t = l.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').trim(); return isFinite(x) && isFinite(y) && t ? { id: uid(), a: x, b: y, t } : null; }).filter(Boolean);
}
const srtKi = () => rend().map((c, i) => `${i + 1}\n${idoKi(c.a)} --> ${idoKi(c.b)}\n${c.t}\n`).join('\n');
const vttKi = () => 'WEBVTT\n\n' + rend().map(c => `${idoKi(c.a, '.')} --> ${idoKi(c.b, '.')}\n${c.t}\n`).join('\n');

/* ================= betöltés ================= */
const drop = $('#drop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on'); });
drop.addEventListener('dragleave', () => drop.classList.remove('on'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); betolt([...e.dataTransfer.files]); });
$('#fajl').onchange = e => { betolt([...e.target.files]); e.target.value = ''; };
async function betolt(l) {
  const media = l.find(f => /^(video|audio)\//.test(f.type) || /\.(mp4|mkv|mov|webm|mp3|wav|m4a|ogg|flac|aac|opus)$/i.test(f.name)), sub = l.find(f => /\.(srt|vtt)$/i.test(f.name));
  if (media) {
    if (fajlUrl) URL.revokeObjectURL(fajlUrl); fajl = media; fajlUrl = URL.createObjectURL(media); hang = null; video.src = fajlUrl;
    $('#fajlnev').textContent = media.name; $('#lejatszo').classList.toggle('hang', /^audio\//.test(media.type) || /\.(mp3|wav|m4a|ogg|flac|aac|opus)$/i.test(media.name));
    $('#szerk').hidden = false; drop.classList.add('kicsi'); drop.querySelector('b').textContent = 'Másik fájl'; $('#indit').disabled = false; $('#beeget').disabled = /^audio\//.test(media.type);
    dekodol().then(() => ivRajz()).catch(e => { console.warn(e); toast('A hangsáv nem olvasható – a felismeréshez más formátum kell'); });
    if (!sub && !F.length) { const ment = tar.get('hgws_felirat_' + kulcs(media)); if (ment?.length) { F = ment; toast('A korábbi felirat visszatöltve'); } }
  }
  if (sub) { F = srtBe(await sub.text()); if (!F.length) toast('A feliratfájl üres vagy hibás'); else toast(`${F.length} felirat betöltve`); $('#szerk').hidden = false; if (!fajl) { $('#indit').disabled = true; $('#beeget').disabled = true; } }
  lista(); ivRajz();
}
const kulcs = f => (f.name + f.size).replace(/[^\w]/g, '').slice(-60);
let mentT; function mentes() { clearTimeout(mentT); mentT = setTimeout(() => { if (fajl) tar.set('hgws_felirat_' + kulcs(fajl), F); }, 500); }
async function dekodol() {   // 16 kHz mono hang a felismeréshez és a hullámformához
  if (hang) return hang;
  const buf = await fajl.arrayBuffer(), ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 }); let ab;
  try { ab = await ctx.decodeAudioData(buf); } finally { ctx.close?.(); }
  const n = ab.length, m = new Float32Array(n); for (let c = 0; c < ab.numberOfChannels; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) m[i] += d[i] / ab.numberOfChannels; }
  hang = { d: m, sr: ab.sampleRate, hossz: n / ab.sampleRate }; return hang;
}

/* ================= lejátszás és élő felirat ================= */
$('#lejatsz').onclick = () => video.paused ? video.play() : video.pause();
video.onplay = video.onpause = () => $('#lejatsz').textContent = video.paused ? '▶' : '⏸';
$('#vissza5').onclick = () => video.currentTime -= 5; $('#elore5').onclick = () => video.currentTime += 5;
$('#lejatszo').onclick = e => { if (e.target === video) $('#lejatsz').click(); };
addEventListener('keydown', e => { if (e.target.matches('input,textarea,select')) return; if (e.key === ' ') { e.preventDefault(); $('#lejatsz').click(); } if (e.key === 'ArrowLeft') video.currentTime -= 2; if (e.key === 'ArrowRight') video.currentTime += 2; });
function tick() {
  const t = video.currentTime; $('#ido').textContent = `${roviditett(t)} / ${roviditett(video.duration || hang?.hossz || 0)}`;
  const i = F.findIndex(c => t >= c.a && t < c.b); $('#felirat').innerHTML = i >= 0 ? F[i].t.split('\n').map(s => `<span>${esc(s)}</span>`).join('<br>') : '';
  if (i !== aktI) { aktI = i; $$('.sor').forEach(s => s.classList.toggle('akt', +s.dataset.i === i)); $$('#ivSav .cue').forEach(s => s.classList.toggle('akt', +s.dataset.i === i));
    if (i >= 0 && !video.paused) $(`.sor[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' }); }
  const px = t * zoom; $('#ivFej').style.left = px + 'px'; const iv = $('#iv'); if (!video.paused && (px < iv.scrollLeft || px > iv.scrollLeft + iv.clientWidth - 40)) iv.scrollLeft = px - 40;
  requestAnimationFrame(tick);
}
let aktI = -2; requestAnimationFrame(tick);
function stilus() {
  const f = $('#felirat'); f.style.setProperty('--m', $('#sMeret').value); f.style.setProperty('--sz', $('#sSzin').value); f.className = 'felirat ' + $('#sHatter').value + ($('#sHely').value === 'fent' ? ' fent' : '');
  tar.set('hgws_felirat_stilus', { m: $('#sMeret').value, sz: $('#sSzin').value, h: $('#sHatter').value, p: $('#sHely').value });
}
const ST = tar.get('hgws_felirat_stilus', null); if (ST) { $('#sMeret').value = ST.m; $('#sSzin').value = ST.sz; $('#sHatter').value = ST.h; $('#sHely').value = ST.p; }
['sMeret', 'sSzin', 'sHatter', 'sHely'].forEach(k => $('#' + k).addEventListener('input', stilus)); stilus();

/* ================= lista ================= */
function lista() {
  rend(); aktI = -2; $('#db').textContent = `${F.length} felirat`; const max = +$('#maxkar').value || 42;
  $('#sorok').innerHTML = F.length ? F.map((c, i) => { const cps = c.t.replace(/\s/g, '').length / Math.max(0.1, c.b - c.a), hosszu = c.t.split('\n').some(s => s.length > max);
    return `<div class="sor" data-i="${i}"><span class="n">${i + 1}</span><div class="idok"><input type="text" value="${idoKi(c.a)}" data-k="a" aria-label="Kezdet"><em>→</em><input type="text" value="${idoKi(c.b)}" data-k="b" aria-label="Vég"><span class="hossz${cps > 20 || hosszu ? ' sok' : ''}">${(c.b - c.a).toFixed(1)} s${cps > 20 ? ' · gyors' : ''}${hosszu ? ' · hosszú sor' : ''}</span></div>
    <div class="mv"><button data-m="ugr" title="Odaugrás">▶</button><button data-m="vag" title="Kettévágás a lejátszófejnél">✂</button><button data-m="ossze" title="Összevonás a következővel">⤓</button><button data-m="del" title="Törlés">✕</button></div>
    <textarea rows="${Math.max(1, c.t.split('\n').length)}" data-k="t">${esc(c.t)}</textarea></div>`; }).join('') : '<p class="kis" style="padding:12px">Még nincs felirat.</p>';
  ivSav();
}
$('#sorok').addEventListener('input', e => { const r = e.target.closest('[data-i]'); if (!r) return; const c = F[+r.dataset.i], k = e.target.dataset.k;
  if (k === 't') { c.t = e.target.value; e.target.rows = Math.max(1, c.t.split('\n').length); ivSav(); mentes(); } });
$('#sorok').addEventListener('change', e => { const r = e.target.closest('[data-i]'); if (!r) return; const c = F[+r.dataset.i], k = e.target.dataset.k;
  if (k === 'a' || k === 'b') { const v = idoBe(e.target.value); if (!isFinite(v)) { toast('Hibás időformátum (óó:pp:mm,ezr)'); e.target.value = idoKi(c[k]); return; } c[k] = v; if (c.b <= c.a) c.b = c.a + 0.5; mentes(); lista(); } });
$('#sorok').addEventListener('focusin', e => { const r = e.target.closest('[data-i]'); if (r && e.target.matches('textarea') && video.paused) video.currentTime = F[+r.dataset.i].a + 0.01; });
$('#sorok').addEventListener('click', e => {
  const m = e.target.closest('[data-m]')?.dataset.m, r = e.target.closest('[data-i]'); if (!m || !r) return; const i = +r.dataset.i, c = F[i];
  if (m === 'ugr') { video.currentTime = c.a + 0.01; video.play(); return; }
  if (m === 'del') F.splice(i, 1);
  if (m === 'vag') { const t = video.currentTime > c.a + 0.2 && video.currentTime < c.b - 0.2 ? video.currentTime : (c.a + c.b) / 2, sz = c.t.split(/\s+/), fel = Math.max(1, Math.round(sz.length * (t - c.a) / (c.b - c.a)));
    F.splice(i, 1, { id: uid(), a: c.a, b: t, t: sz.slice(0, fel).join(' ') }, { id: uid(), a: t, b: c.b, t: sz.slice(fel).join(' ') || '…' }); }
  if (m === 'ossze' && F[i + 1]) { const d = F[i + 1]; F.splice(i, 2, { id: uid(), a: c.a, b: d.b, t: c.t + ' ' + d.t }); }
  mentes(); lista();
});
$('#ujSor').onclick = () => { const t = video.currentTime || 0, kov = F.find(c => c.a > t); F.push({ id: uid(), a: t, b: Math.min(t + 2.5, kov ? kov.a : t + 2.5), t: '' }); mentes(); lista(); const i = F.findIndex(c => c.a === t); $(`.sor[data-i="${i}"] textarea`)?.focus(); };
$('#eszkozok').onclick = () => $('#eszt').hidden = !$('#eszt').hidden;
let torolMind = false;
$('#eszt').addEventListener('click', e => {
  const a = e.target.closest('[data-e]')?.dataset.e; if (!a) return; const d = +$('#eltol').value || 0;
  if (a === 'eltol+' || a === 'eltol-') F.forEach(c => { const s = a === 'eltol+' ? d : -d; c.a = Math.max(0, c.a + s); c.b = Math.max(c.a + 0.1, c.b + s); });
  if (a === 'tordel') tordel();
  if (a === 'hezag') { rend(); F.forEach((c, i) => { const k = F[i + 1]; if (k && k.a - c.b < 0.6 && k.a > c.b) c.b = k.a; }); }
  if (a === 'torolMind') { if (!torolMind) { torolMind = true; e.target.textContent = 'Biztos?'; e.target.classList.add('piros'); setTimeout(() => { torolMind = false; e.target.textContent = 'Minden felirat törlése'; e.target.classList.remove('piros'); }, 2500); return; } F = []; torolMind = false; e.target.textContent = 'Minden felirat törlése'; e.target.classList.remove('piros'); }
  mentes(); lista(); toast('Kész');
});
function tordel() {   // legfeljebb 2 sor / felirat, soronként max karakter; a hosszabbakat időarányosan több feliratra bontja
  const max = +$('#maxkar').value || 42, uj = [];
  for (const c of rend()) {
    const szavak = c.t.replace(/\s+/g, ' ').trim().split(' '), sorok = []; let s = '';
    for (const w of szavak) { if ((s + ' ' + w).trim().length > max && s) { sorok.push(s); s = w; } else s = (s + ' ' + w).trim(); } if (s) sorok.push(s);
    const csop = []; for (let i = 0; i < sorok.length; i += 2) csop.push(sorok.slice(i, i + 2));
    const ossz = csop.reduce((a, g) => a + g.join(' ').length, 0) || 1; let t = c.a;
    csop.forEach(g => { const d = (c.b - c.a) * g.join(' ').length / ossz; uj.push({ id: uid(), a: t, b: t + d, t: g.join('\n') }); t += d; });
  }
  F = uj;
}

/* ================= idővonal ================= */
let zoom = 60;   // képpont / másodperc
const hosszOf = () => Math.max(video.duration || 0, hang?.hossz || 0, ...F.map(c => c.b), 10);
function ivRajz() {
  const cv = $('#ivVaszon'), w = Math.ceil(hosszOf() * zoom), h = 60, dpr = devicePixelRatio || 1, W = Math.min(w, 32000);
  cv.width = W * dpr; cv.height = h * dpr; cv.style.width = W + 'px'; const g = cv.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, W, h);
  g.fillStyle = 'rgba(255,255,255,.06)'; g.font = '10px system-ui'; for (let s = 0; s * zoom < W; s += zoom < 20 ? 10 : zoom < 60 ? 5 : 1) { const x = s * zoom; g.fillRect(x, 0, 1, s % (zoom < 20 ? 60 : 10) ? 6 : 12); if (!(s % (zoom < 20 ? 60 : 10))) { g.fillStyle = '#56627e'; g.fillText(roviditett(s).replace(/\.0$/, ''), x + 3, 10); g.fillStyle = 'rgba(255,255,255,.06)'; } }
  if (hang) { const d = hang.d, sp = hang.sr / zoom; g.fillStyle = '#3aa7ff88';
    for (let x = 0; x < W; x++) { let mx = 0; const a = Math.floor(x * sp), b = Math.min(d.length, Math.floor((x + 1) * sp)); for (let i = a; i < b; i += 4) { const v = Math.abs(d[i]); if (v > mx) mx = v; } const hh = Math.min(1, mx * 1.6) * 44; g.fillRect(x, 36 - hh / 2, 1, Math.max(1, hh)); } }
  $('#ivSav').style.width = w + 'px'; ivSav();
}
function ivSav() { $('#ivSav').innerHTML = F.map((c, i) => `<div class="cue" data-i="${i}" style="left:${c.a * zoom}px;width:${Math.max(4, (c.b - c.a) * zoom)}px" title="${esc(c.t)}"><i class="b"></i>${esc(c.t.replace(/\n/g, ' '))}<i class="j"></i></div>`).join(''); aktI = -2; }
$('#ivBe').onclick = () => { zoom = Math.min(400, zoom * 1.6); ivRajz(); }; $('#ivKi').onclick = () => { zoom = Math.max(4, zoom / 1.6); ivRajz(); };
$('#iv').addEventListener('pointerdown', e => {
  const cue = e.target.closest('.cue'), iv = $('#iv'), r = iv.getBoundingClientRect(), t0 = (e.clientX - r.left + iv.scrollLeft) / zoom;
  if (!cue) { video.currentTime = t0; return; }
  e.preventDefault(); const c = F[+cue.dataset.i], mod = e.target.classList.contains('b') ? 'a' : e.target.classList.contains('j') ? 'b' : 'mind', a0 = c.a, b0 = c.b; try { cue.setPointerCapture(e.pointerId); } catch {}
  let mozdult = false;
  const mv = m => { const dt = (m.clientX - e.clientX) / zoom; if (Math.abs(m.clientX - e.clientX) > 3) mozdult = true; if (!mozdult) return;
    if (mod === 'a') c.a = Math.max(0, Math.min(b0 - 0.1, a0 + dt)); else if (mod === 'b') c.b = Math.max(a0 + 0.1, b0 + dt); else { c.a = Math.max(0, a0 + dt); c.b = c.a + (b0 - a0); }
    cue.style.left = c.a * zoom + 'px'; cue.style.width = (c.b - c.a) * zoom + 'px'; };
  const up = () => { cue.removeEventListener('pointermove', mv); cue.removeEventListener('pointerup', up); if (mozdult) { mentes(); lista(); } else { video.currentTime = c.a + 0.01; $(`.sor[data-i="${cue.dataset.i}"] textarea`)?.focus({ preventScroll: false }); } };
  cue.addEventListener('pointermove', mv); cue.addEventListener('pointerup', up);
});
video.addEventListener('loadedmetadata', ivRajz);

/* ================= felismerés ================= */
const webgpu = !!navigator.gpu;
$('#eszkozJel').textContent = webgpu ? 'WebGPU-val gyorsítva' : 'Processzoron fut (lassabb)';
if (!webgpu) { const o = $('#modell option[value*="large"]'); o.disabled = true; }
$('#indit').onclick = async () => {
  if (fut || !fajl) return;
  let h; try { h = await dekodol(); } catch { return toast('A hangsáv nem olvasható'); }
  if (F.length && !$('#indit').dataset.biztos) { $('#indit').dataset.biztos = 1; $('#indit').textContent = 'Biztos? A meglévő felirat lecserélődik'; setTimeout(() => { delete $('#indit').dataset.biztos; $('#indit').textContent = '🎙 Felirat készítése'; }, 3000); return; }
  delete $('#indit').dataset.biztos; $('#indit').textContent = '🎙 Felirat készítése';
  F = []; lista(); fut = true; $('#indit').disabled = true; $('#leallit').hidden = false; halad($('#halad'), 0, 'Modell betöltése…');
  munkas?.terminate(); munkas = new Worker(new URL('munkas.js?v=202612042354', import.meta.url), { type: 'module' });
  const kezd = performance.now();
  munkas.onmessage = e => { const d = e.data;
    if (d.tip === 'letolt') halad($('#halad'), d.a / d.b * 100, `Modell letöltése: ${(d.a / 1048576).toFixed(0)} / ${(d.b / 1048576).toFixed(0)} MB`);
    if (d.tip === 'kesz-modell') halad($('#halad'), 0, 'Felismerés…');
    if (d.tip === 'resz') { d.reszek.forEach(r => F.push({ id: uid(), ...r })); lista(); mentes(); const el = (performance.now() - kezd) / 1000, arany = d.hol / d.hossz;
      halad($('#halad'), arany * 100, `Felismerés: ${Math.round(arany * 100)}%${arany > 0.05 ? ` · még kb. ${Math.ceil(el / arany * (1 - arany) / 60)} perc` : ''}`); }
    if (d.tip === 'vege') { vege(d.megszakitva ? 'Leállítva' : `Kész: ${F.length} felirat`); }
    if (d.tip === 'hiba') { vege(''); toast('Hiba: ' + d.uzenet, 6000); console.error(d.uzenet); }
  };
  munkas.onerror = e => { vege(''); toast('A felismerő nem indult el: ' + (e.message || 'ismeretlen hiba'), 6000); };
  const modell = $('#modell').value;
  munkas.postMessage({ tip: 'futtat', audio: h.d, modell, nyelv: $('#nyelv').value, feladat: $('#feladat').value, eszkoz: webgpu ? 'webgpu' : 'wasm' });
};
function vege(uz) { fut = false; $('#indit').disabled = false; $('#leallit').hidden = true; if (uz) { halad($('#halad'), 100, uz); toast(uz); } else $('#halad').hidden = true; }
$('#leallit').onclick = () => { munkas?.postMessage({ tip: 'megszakit' }); $('#leallit').hidden = true; halad($('#halad'), +$('#halad i').style.width.replace('%', '') || 0, 'Leállítás az aktuális szakasz után…'); };
function halad(el, p, s) { el.hidden = false; el.querySelector('i').style.width = Math.max(0, Math.min(100, p)) + '%'; el.querySelector('span').textContent = s; }

/* ================= export ================= */
const nevAlap = () => (fajl?.name || 'felirat').replace(/\.[^.]+$/, '');
$$('[data-x]').forEach(b => b.onclick = () => { if (!F.length) return toast('Nincs felirat');
  const x = b.dataset.x, s = x === 'srt' ? srtKi() : x === 'vtt' ? vttKi() : rend().map(c => c.t.replace(/\n/g, ' ')).join('\n');
  letolt(new Blob([s], { type: x === 'vtt' ? 'text/vtt' : 'text/plain' }), `${nevAlap()}.${x}`); });

/* ================= beégetés ================= */
let eget = null;
$('#beeget').onclick = async () => {
  if (eget) { eget.stop = true; return; } if (!fajl || !F.length) return toast('Kell egy videó és felirat');
  if (typeof MediaRecorder === 'undefined') return toast('Ez a böngésző nem tud videót rögzíteni');
  const v = document.createElement('video'); v.src = fajlUrl; v.playsInline = true; v.preload = 'auto'; await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = no; });
  const sk = Math.min(1, 1920 / v.videoWidth), W = Math.round(v.videoWidth * sk / 2) * 2, H = Math.round(v.videoHeight * sk / 2) * 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const ac = new AudioContext(), src = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination(); src.connect(dest);
  const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const tip = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { mimeType: tip, videoBitsPerSecond: Math.min(12e6, W * H * 30 * 0.12) }), dar = [];
  rec.ondataavailable = e => e.data.size && dar.push(e.data);
  eget = { stop: false }; $('#beeget').textContent = '■ Megszakítás'; halad($('#bHalad'), 0, 'Beégetés… (valós időben fut)');
  const m = +$('#sMeret').value, sz = $('#sSzin').value, bg = $('#sHatter').value, fent = $('#sHely').value === 'fent', fs = Math.round(W * m / 100 * 0.7);
  const rajz = () => {
    g.drawImage(v, 0, 0, W, H); const t = v.currentTime, c = F.find(x => t >= x.a && t < x.b);
    if (c) { const sorok = c.t.split('\n'); g.font = `700 ${fs}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const lh = fs * 1.25;
      sorok.forEach((s, i) => { const y = fent ? H * 0.06 + lh * (i + 0.5) : H * 0.94 - lh * (sorok.length - i - 0.5), w = g.measureText(s).width;
        if (bg !== 'korvonal') { g.fillStyle = bg === 'doboz' ? '#000' : 'rgba(0,0,0,.6)'; g.fillRect(W / 2 - w / 2 - fs * 0.35, y - lh / 2, w + fs * 0.7, lh); }
        else { g.lineWidth = Math.max(2, fs / 8); g.strokeStyle = '#000'; g.lineJoin = 'round'; g.strokeText(s, W / 2, y); }
        g.fillStyle = sz; g.fillText(s, W / 2, y); }); }
    halad($('#bHalad'), t / v.duration * 100, `Beégetés: ${Math.round(t / v.duration * 100)}% · ${roviditett(t)} / ${roviditett(v.duration)}`);
    if (!v.ended && !eget.stop) (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(rajz) : requestAnimationFrame(rajz));
  };
  const kesz = new Promise(ok => rec.onstop = ok);
  rec.start(1000); await v.play(); rajz();
  await new Promise(ok => { v.onended = ok; const ch = setInterval(() => { if (eget.stop) { clearInterval(ch); ok(); } }, 200); });
  rec.stop(); v.pause(); await kesz; ac.close(); const megszakitva = eget.stop; eget = null; $('#beeget').textContent = '🔥 Beégetés a videóba';
  if (megszakitva) { $('#bHalad').hidden = true; return toast('Megszakítva'); }
  halad($('#bHalad'), 100, 'Kész'); letolt(new Blob(dar, { type: tip }), `${nevAlap()} (feliratos).${/mp4/.test(tip) ? 'mp4' : 'webm'}`);
};
