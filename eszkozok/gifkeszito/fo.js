// HGWS GIF-készítő – videókból GIF, több fájl egyszerre. Minden a böngészőben fut, semmi nem töltődik fel.
// Képkockák: <video> + pontos léptetés (currentTime) + canvas; kódolás: munkas.js (gif.js) külön szálon.
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX_KOCKA = 1500;
const meret = b => b < 1024 ? b + ' B' : b < 1024 ** 2 ? (b / 1024).toFixed(0) + ' KB' : (b / 1024 ** 2).toFixed(1) + ' MB';
const mp = s => (Math.round(s * 10) / 10).toFixed(1).replace('.', ',') + ' mp';
const L = []; let fut = false, uid = 0;

/* ---------- fájlok ---------- */
function hozzaad(lista) {
  for (const f of lista) {
    if (!f.type.startsWith('video/') && !/\.(mp4|webm|mov|m4v|mkv|ogv|avi)$/i.test(f.name)) continue;
    const j = { id: ++uid, f, url: URL.createObjectURL(f), dur: 0, vw: 0, vh: 0, a: 0, b: 0, all: 'var', gif: null, hiba: '' }; L.push(j);
    const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.src = j.url;
    v.onloadedmetadata = () => { j.dur = isFinite(v.duration) ? v.duration : 0; j.vw = v.videoWidth; j.vh = v.videoHeight; j.b = j.dur; rajzol(); };
    v.onerror = () => { j.all = 'hiba'; j.hiba = 'Ezt a videóformátumot a böngésző nem tudja lejátszani.'; rajzol(); };
  }
  rajzol();
}
$('#fajl').onchange = e => { hozzaad(e.target.files); e.target.value = ''; };
const dz = $('#drop');
dz.ondragover = e => { e.preventDefault(); dz.classList.add('on'); };
dz.ondragleave = () => dz.classList.remove('on');
dz.ondrop = e => { e.preventDefault(); dz.classList.remove('on'); hozzaad(e.dataTransfer.files); };

const beall = () => ({ fps: +$('#fps').value, szel: +$('#szel').value, szinek: +$('#szinek').value, dither: $('#dither').checked, seb: +$('#seb').value, oda: $('#oda').checked, loop: $('#loop').checked ? 0 : -1 });
function meretei(j, b = beall()) { let w = b.szel ? Math.min(b.szel, j.vw) : j.vw; w = Math.max(16, Math.round(w / 2) * 2); return { w, h: Math.max(2, Math.round(w * j.vh / j.vw / 2) * 2) }; }
function idopontok(j, b = beall()) { const t = []; const lep = b.seb / b.fps; for (let x = j.a; x < j.b - 1e-3 && t.length < MAX_KOCKA; x += lep) t.push(x); if (b.oda && t.length > 2) t.push(...t.slice(1, -1).reverse()); return t; }

function rajzol() {
  const b = beall();
  $('#lista').innerHTML = L.map(j => {
    const m = j.vw ? meretei(j, b) : null, n = j.dur ? idopontok(j, b).length : 0;
    return `<div class="kart" data-id="${j.id}">
      <div class="fej"><b class="nev">${esc(j.f.name)}</b><span class="kis">${j.dur ? mp(j.dur) + ' · ' + j.vw + '×' + j.vh : ''}</span><button class="x" data-del="${j.id}" aria-label="Eltávolítás" ${j.all === 'fut' ? 'disabled' : ''}>×</button></div>
      <div class="test">
        <video src="${j.url}" muted playsinline controls preload="metadata"></video>
        <div class="oldal">
          ${j.dur ? `<div class="vag"><label>Eleje <input type="number" min="0" max="${j.dur.toFixed(2)}" step="0.1" value="${j.a.toFixed(1)}" data-a="${j.id}"></label><button class="ghost kis-g" data-ai="${j.id}">Ide</button>
          <label>Vége <input type="number" min="0" max="${j.dur.toFixed(2)}" step="0.1" value="${j.b.toFixed(1)}" data-b="${j.id}"></label><button class="ghost kis-g" data-bi="${j.id}">Ide</button></div>
          <div class="kis">${m ? m.w + '×' + m.h : ''} · ${n} képkocka · ${mp(n / b.fps)}${n >= MAX_KOCKA ? ' (max.)' : ''}</div>` : ''}
          ${j.all === 'fut' ? `<div class="sav"><i style="width:${(j.p || 0) * 100}%"></i></div><div class="kis">${esc(j.fazis || '')}</div>` : ''}
          ${j.hiba ? `<div class="hiba">${esc(j.hiba)}</div>` : ''}
          ${j.gif ? `<div class="kesz"><img src="${j.gifUrl}" alt=""><div class="sor"><span class="kis">${meret(j.gif.size)}</span><button data-le="${j.id}">Letöltés</button></div></div>` : ''}
        </div>
      </div></div>`;
  }).join('');
  for (const j of L) { const v = $(`.kart[data-id="${j.id}"] video`); if (v && j.a) v.currentTime = j.a; }
  $('#indit').disabled = fut || !L.some(j => j.dur && j.all !== 'fut');
  $('#mind').hidden = L.filter(j => j.gif).length < 2;
}
for (const id of ['fps', 'szel', 'szinek', 'dither', 'seb', 'oda', 'loop']) $('#' + id).onchange = () => { if (!fut) rajzol(); };

$('#lista').onclick = e => {
  const t = e.target, get = id => L.find(j => j.id === +id);
  if (t.dataset.del) { const i = L.findIndex(j => j.id === +t.dataset.del); if (i >= 0 && L[i].all !== 'fut') { URL.revokeObjectURL(L[i].url); if (L[i].gifUrl) URL.revokeObjectURL(L[i].gifUrl); L.splice(i, 1); rajzol(); } }
  else if (t.dataset.ai || t.dataset.bi) { const j = get(t.dataset.ai || t.dataset.bi), v = t.closest('.kart').querySelector('video'); if (!j || !v) return;
    if (t.dataset.ai) { j.a = Math.min(v.currentTime, j.b - .1); } else { j.b = Math.max(v.currentTime, j.a + .1); } j.a = Math.max(0, j.a); j.b = Math.min(j.dur, j.b); rajzol(); }
  else if (t.dataset.le) letolt(get(t.dataset.le));
};
$('#lista').onchange = e => {
  const t = e.target, j = L.find(x => x.id === +(t.dataset.a || t.dataset.b)); if (!j) return; const v = parseFloat(String(t.value).replace(',', '.')); if (!isFinite(v)) return rajzol();
  if (t.dataset.a) j.a = Math.max(0, Math.min(v, j.b - .1)); else j.b = Math.min(j.dur, Math.max(v, j.a + .1)); rajzol();
};

function letolt(j) { if (!j?.gif) return; const a = document.createElement('a'); a.href = j.gifUrl; a.download = j.f.name.replace(/\.[^.]+$/, '') + '.gif'; document.body.appendChild(a); a.click(); a.remove(); }
$('#mind').onclick = async () => { for (const j of L) if (j.gif) { letolt(j); await new Promise(r => setTimeout(r, 400)); } };

/* ---------- átalakítás ---------- */
$('#indit').onclick = async () => {
  if (fut) return; fut = true; $('#indit').disabled = true;
  const b = beall();
  for (const j of L) {
    if (!j.dur || j.all === 'hiba') continue;
    j.all = 'fut'; j.p = 0; j.fazis = 'Előkészítés…'; j.hiba = ''; if (j.gifUrl) URL.revokeObjectURL(j.gifUrl); j.gif = j.gifUrl = null; rajzol();
    try { j.gif = await alakit(j, b, (p, f) => { j.p = p; j.fazis = f; const k = $(`.kart[data-id="${j.id}"]`); if (k) { const s = k.querySelector('.sav i'); if (s) s.style.width = (p * 100) + '%'; const kk = k.querySelector('.sav + .kis'); if (kk) kk.textContent = f; } }); j.gifUrl = URL.createObjectURL(j.gif); j.all = 'kesz'; }
    catch (err) { console.error(err); j.all = 'hiba-fut'; j.hiba = err.uzenet || 'Nem sikerült elkészíteni a GIF-et.'; }
    rajzol();
  }
  fut = false; rajzol();
};

function lepes(v, t) { return new Promise((res, rej) => { const k = () => { v.removeEventListener('seeked', k); clearTimeout(to); res(); }; const to = setTimeout(() => { v.removeEventListener('seeked', k); rej(Object.assign(new Error('seek'), { uzenet: 'A videót nem lehetett léptetni.' })); }, 8000); v.addEventListener('seeked', k); v.currentTime = t; }); }
async function alakit(j, b, jelez) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = j.url;
  await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(Object.assign(new Error('load'), { uzenet: 'Ezt a videóformátumot a böngésző nem tudja lejátszani.' })); });
  const { w, h } = meretei(j, b), T = idopontok(j, b); if (!T.length) throw Object.assign(new Error('ures'), { uzenet: 'Túl rövid szakasz.' });
  const cv = new OffscreenCanvas(w, h), g = cv.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const kocka = async t => {
    // a kért képkocka kirajzolását a léptetés ELŐTT kérjük (requestVideoFrameCallback), hogy ne fekete/előző kép kerüljön be
    let kesz = null; const rajzolt = v.requestVideoFrameCallback ? new Promise(r => { kesz = r; v.requestVideoFrameCallback(() => r()); }) : null;
    await lepes(v, Math.min(t, Math.max(0, j.dur - .001)));
    if (v.readyState < 2) await new Promise(r => { v.addEventListener('canplay', r, { once: true }); setTimeout(r, 2000); });
    if (rajzolt) await Promise.race([rajzolt, new Promise(r => setTimeout(r, 120))]);
    g.drawImage(v, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
  const wk = new Worker(new URL('./munkas.js?v=' + (new URL(import.meta.url).searchParams.get('v') || ''), import.meta.url), { type: 'module' });
  let var1 = null; wk.onmessage = e => { const r = var1; var1 = null; r && r(e.data); };
  const kuld = (m, tr) => new Promise((res, rej) => { var1 = d => d.t === 'hiba' ? rej(Object.assign(new Error(d.uzenet), { uzenet: 'Hiba a GIF kódolása közben.' })) : res(d); wk.postMessage(m, tr || []); });
  try {
    await kuld({ t: 'kezd', w, h, szinek: b.szinek, dither: b.dither, loop: b.loop });
    // 2. kör: képkockák sorban, kódolás a munkás szálon
    for (let i = 0; i < T.length; i++) {
      const d = await kocka(T[i]), kes = Math.round((i + 1) * 100 / b.fps) - Math.round(i * 100 / b.fps);
      await kuld({ t: 'kocka', rgba: d.buffer, kes }, [d.buffer]);
      jelez((i + 1) / T.length, `Képkocka ${i + 1} / ${T.length}`);
    }
    return (await kuld({ t: 'vege' })).blob;
  } finally { wk.terminate(); v.removeAttribute('src'); v.load(); }
}
rajzol();
