// HGWS Kódjátszótér – szerkesztő, előnézet, konzol, projektek, megosztás
import { $, $$, esc, toast, masol, tar, letolt } from '../kozos.js?v=202612051556';

/* ================= kiemelés ================= */
const JS_KW = 'break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield async await true false null undefined NaN Infinity';
const KW = new Set(JS_KW.split(' '));
const SZABALY = {
  js: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:\\.|[^'\\\n])*'?|"(?:\\.|[^"\\\n])*"?|`(?:\\[\s\S]|[^`\\])*`?)|(\b(?:0x[\da-f]+|\d[\d_]*\.?\d*(?:e[+-]?\d+)?n?)\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)/gi,
  css: /(\/\*[\s\S]*?(?:\*\/|$))|('(?:\\.|[^'\\\n])*'?|"(?:\\.|[^"\\\n])*"?)|(@[\w-]+)|(#[\da-f]{3,8}\b|-?\b\d*\.?\d+(?:px|em|rem|%|vh|vw|s|ms|deg|fr|ch|vmin|vmax)?\b)|([\w-]+)(?=\s*:[^{;]*[;}\n])/gi,
  html: /(<!--[\s\S]*?(?:-->|$))|(<\/?[\w-]+|\/?>)|([\w:-]+)(?==)|("[^"]*"?|'[^']*'?)|(&\w+;)/g
};
function kiemel(kod, nyelv) {
  const re = SZABALY[nyelv]; re.lastIndex = 0; let ki = '', i = 0, m;
  while ((m = re.exec(kod))) {
    if (m.index > i) ki += esc(kod.slice(i, m.index));
    const s = esc(m[0]); let c = '';
    if (nyelv === 'js') c = m[1] ? 't-c' : m[2] ? 't-s' : m[3] ? 't-n' : m[4] ? (KW.has(m[4]) ? 't-k' : 't-f') : KW.has(m[5]) ? 't-k' : '';
    else if (nyelv === 'css') c = m[1] ? 't-c' : m[2] ? 't-s' : m[3] ? 't-k' : m[4] ? 't-n' : m[5] ? 't-p' : '';
    else c = m[1] ? 't-c' : m[2] ? 't-t' : m[3] ? 't-a' : m[4] ? 't-s' : m[5] ? 't-n' : '';
    ki += c ? `<span class="${c}">${s}</span>` : s; i = m.index + m[0].length;
    if (!m[0].length) re.lastIndex++;
  }
  return ki + esc(kod.slice(i)) + '\n';
}

/* ================= szerkesztő ================= */
const NYELVEK = ['html', 'css', 'js'];
const ED = {};
function szerkeszto(nyelv) {
  const el = $(`.ed[data-f="${nyelv}"]`);
  el.innerHTML = `<div class="sorsz"></div><div class="belso"><pre><code></code></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${nyelv.toUpperCase()} kód"></textarea></div>`;
  const ta = $('textarea', el), pre = $('pre', el), code = $('code', el), sz = $('.sorsz', el);
  let sorok = 0;
  const frissit = () => { code.innerHTML = kiemel(ta.value, nyelv); const n = ta.value.split('\n').length;
    if (n !== sorok) { sorok = n; sz.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n') + '\n\n\n'; } gorget(); };
  const gorget = () => { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; sz.scrollTop = ta.scrollTop; };
  ta.addEventListener('scroll', gorget);
  ta.addEventListener('input', () => { frissit(); valtozott(); });
  const poz = () => { const e = ta.value.slice(0, ta.selectionStart).split('\n'); $('#poz').textContent = `${e.length}:${e[e.length - 1].length + 1}`; };
  ta.addEventListener('keyup', poz); ta.addEventListener('click', poz); ta.addEventListener('focus', poz);
  ta.addEventListener('keydown', e => billentyu(e, ta, nyelv));
  ED[nyelv] = { ta, frissit, get: () => ta.value, set: v => { ta.value = v; frissit(); } };
}
const beir = (ta, s) => { ta.focus(); if (!document.execCommand('insertText', false, s)) { const a = ta.selectionStart; ta.setRangeText(s, a, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } };
const PAR = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
function billentyu(e, ta, nyelv) {
  const v = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); futtat(true); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); mentes(true); return; }
  if ((e.ctrlKey || e.metaKey) && e.key === '/') { e.preventDefault(); kommentel(ta, nyelv); return; }
  if (e.key === 'Tab') {
    e.preventDefault(); const eleje = v.lastIndexOf('\n', a - 1) + 1;
    if (a === b && !e.shiftKey) return beir(ta, '  ');
    const vege = v.indexOf('\n', b - (b > a && v[b - 1] === '\n' ? 1 : 0)), blokk = v.slice(eleje, vege < 0 ? v.length : vege);
    const uj = blokk.split('\n').map(s => e.shiftKey ? s.replace(/^ {1,2}/, '') : '  ' + s).join('\n');
    ta.setSelectionRange(eleje, eleje + blokk.length); beir(ta, uj); ta.setSelectionRange(eleje, eleje + uj.length); return;
  }
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault(); const eleje = v.lastIndexOf('\n', a - 1) + 1, beh = v.slice(eleje).match(/^[ \t]*/)[0], elo = v[a - 1], utan = v[a];
    const nyit = /[{[(]/.test(elo) || (nyelv === 'html' && /<[\w-][^<>\/]*>$/.test(v.slice(eleje, a)) && !/<(br|hr|img|input|meta|link)\b/i.test(v.slice(eleje, a)));
    if (nyit && (PAR[elo] === utan || (nyelv === 'html' && v.slice(a, a + 2) === '</'))) { beir(ta, '\n' + beh + '  \n' + beh); ta.setSelectionRange(a + beh.length + 3, a + beh.length + 3); }
    else beir(ta, '\n' + beh + (nyit ? '  ' : ''));
    return;
  }
  if (PAR[e.key] && !e.ctrlKey && !e.metaKey) {
    const zar = PAR[e.key];
    if (a !== b) { e.preventDefault(); const sel = v.slice(a, b); beir(ta, e.key + sel + zar); ta.setSelectionRange(a + 1, b + 1); return; }
    if (e.key === zar && v[a] === zar) { e.preventDefault(); ta.setSelectionRange(a + 1, a + 1); return; }
    if (/[\w$]/.test(v[a] || '') || (e.key === "'" && /\w/.test(v[a - 1] || ''))) return;
    e.preventDefault(); beir(ta, e.key + zar); ta.setSelectionRange(a + 1, a + 1); return;
  }
  if (/^[)\]}]$/.test(e.key) && v[a] === e.key && a === b) { e.preventDefault(); ta.setSelectionRange(a + 1, a + 1); return; }
  if (e.key === 'Backspace' && a === b && PAR[v[a - 1]] && PAR[v[a - 1]] === v[a]) { e.preventDefault(); ta.setSelectionRange(a - 1, a + 1); beir(ta, ''); return; }
  if (nyelv === 'html' && e.key === '>' && a === b) {   // automatikus záró címke
    const m = v.slice(0, a).match(/<([a-z][\w-]*)(?:\s[^<>]*)?$/i);
    if (m && !/^(br|hr|img|input|meta|link|area|base|col|embed|source|track|wbr)$/i.test(m[1]) && v[a - 1] !== '/') { e.preventDefault(); beir(ta, `></${m[1]}>`); ta.setSelectionRange(a + 1, a + 1); }
  }
}
function kommentel(ta, nyelv) {
  const v = ta.value, a = ta.selectionStart, b = ta.selectionEnd, eleje = v.lastIndexOf('\n', a - 1) + 1, vi = v.indexOf('\n', b), vege = vi < 0 ? v.length : vi, blokk = v.slice(eleje, vege);
  let uj;
  if (nyelv === 'js') { const mind = blokk.split('\n').every(s => /^\s*\/\//.test(s) || !s.trim()); uj = blokk.split('\n').map(s => !s.trim() ? s : mind ? s.replace(/^(\s*)\/\/ ?/, '$1') : s.replace(/^(\s*)/, '$1// ')).join('\n'); }
  else { const [n, z] = nyelv === 'css' ? ['/* ', ' */'] : ['<!-- ', ' -->'], t = blokk.trim(); uj = t.startsWith(n.trim()) && t.endsWith(z.trim()) ? blokk.replace(n.trim(), '').replace(new RegExp(z.trim().replace(/[*]/g, '\\*') + '(?![\\s\\S]*' + z.trim().replace(/[*]/g, '\\*') + ')'), '').replace(/^(\s*) /, '$1').replace(/ $/, '') : blokk.replace(/^(\s*)([\s\S]*?)(\s*)$/, `$1${n}$2${z}$3`); }
  ta.setSelectionRange(eleje, vege); beir(ta, uj); ta.setSelectionRange(eleje, eleje + uj.length);
}

/* ================= sablonok ================= */
const SABLON = {
  'Üres': { html: '', css: '', js: '' },
  'Alap oldal': { html: '<main>\n  <h1>Szia, HGWS!</h1>\n  <p>Írj ide bármit.</p>\n  <button id="gomb">Kattints</button>\n</main>', css: 'body {\n  font-family: system-ui, sans-serif;\n  background: #0b1222;\n  color: #f4efe2;\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n  margin: 0;\n}\nbutton {\n  padding: .6rem 1.2rem;\n  border: 0;\n  border-radius: 999px;\n  background: #e8b656;\n  font-weight: 700;\n  cursor: pointer;\n}', js: "let db = 0;\ndocument.getElementById('gomb').addEventListener('click', () => {\n  db++;\n  console.log('Kattintás:', db);\n  document.querySelector('p').textContent = `${db}× kattintottál`;\n});" },
  'Canvas animáció': { html: '<canvas id="c"></canvas>', css: 'html, body { margin: 0; height: 100%; background: #050810; overflow: hidden; }\ncanvas { display: block; }', js: "const c = document.getElementById('c'), g = c.getContext('2d');\nconst meret = () => { c.width = innerWidth; c.height = innerHeight; };\nmeret(); addEventListener('resize', meret);\n\nconst cseppek = Array.from({ length: 160 }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height, v: 2 + Math.random() * 5 }));\n\nfunction rajz() {\n  g.fillStyle = 'rgba(5,8,16,.25)';\n  g.fillRect(0, 0, c.width, c.height);\n  g.strokeStyle = '#3aa7ff';\n  for (const d of cseppek) {\n    g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x, d.y + d.v * 3); g.stroke();\n    d.y += d.v;\n    if (d.y > c.height) { d.y = -10; d.x = Math.random() * c.width; }\n  }\n  requestAnimationFrame(rajz);\n}\nrajz();" },
  'Teendőlista': { html: '<h1>Teendők</h1>\n<form id="f"><input id="be" placeholder="Új teendő…" autocomplete="off"><button>Hozzáad</button></form>\n<ul id="l"></ul>', css: 'body { font: 16px system-ui, sans-serif; max-width: 420px; margin: 2rem auto; padding: 0 1rem; }\nform { display: flex; gap: .5rem; }\ninput { flex: 1; padding: .5rem; }\nli { padding: .4rem 0; cursor: pointer; }\nli.kesz { text-decoration: line-through; opacity: .5; }', js: "const l = document.getElementById('l');\ndocument.getElementById('f').addEventListener('submit', e => {\n  e.preventDefault();\n  const be = document.getElementById('be');\n  if (!be.value.trim()) return;\n  const li = document.createElement('li');\n  li.textContent = be.value;\n  li.onclick = () => li.classList.toggle('kesz');\n  l.append(li);\n  be.value = '';\n});" },
  'Fetch + JSON': { html: '<h1>Időjárás – Miskolc</h1>\n<pre id="ki">Betöltés…</pre>', css: 'body { font-family: system-ui, sans-serif; padding: 1rem; }\npre { background: #f2f2f2; padding: 1rem; border-radius: 8px; }', js: "const url = 'https://api.open-meteo.com/v1/forecast?latitude=48.10&longitude=20.78&current=temperature_2m,wind_speed_10m';\nfetch(url)\n  .then(r => r.json())\n  .then(d => {\n    console.table(d.current);\n    document.getElementById('ki').textContent = JSON.stringify(d.current, null, 2);\n  })\n  .catch(e => console.error('Hiba:', e.message));" }
};
$('#sablon').insertAdjacentHTML('beforeend', Object.keys(SABLON).map(k => `<option>${esc(k)}</option>`).join(''));
$('#sablon').onchange = e => { const k = e.target.value; e.target.value = ''; if (SABLON[k]) ujProjekt(k === 'Üres' ? 'Névtelen projekt' : k, SABLON[k]); };

/* ================= projektek ================= */
const PK = 'hgws_kj_projektek';
let P = tar.get(PK, []) || [], akt = null;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function allapot() { return { html: ED.html.get(), css: ED.css.get(), js: ED.js.get() }; }
function betolt(p) { akt = p; $('#nev').value = p.nev; NYELVEK.forEach(n => ED[n].set(p[n] || '')); tar.set('hgws_kj_akt', p.id); futtat(true); }
function mentes(kezi) {
  if (!akt) return; Object.assign(akt, allapot(), { nev: $('#nev').value.trim() || 'Névtelen projekt', t: Date.now() });
  if (!P.includes(akt)) P.unshift(akt);
  if (!tar.set(PK, P)) toast('Nem sikerült menteni (megtelt a tárhely?)'); else if (kezi) toast('Mentve');
}
function ujProjekt(nev = 'Névtelen projekt', s = SABLON['Alap oldal']) { mentes(); betolt({ id: uid(), nev, ...s, t: Date.now() }); mentes(); }
let mentesT;
function valtozott() { clearTimeout(mentesT); mentesT = setTimeout(() => mentes(), 600); if ($('#auto').checked) { clearTimeout(futT); futT = setTimeout(() => futtat(), 450); } }
$('#nev').oninput = () => { clearTimeout(mentesT); mentesT = setTimeout(() => mentes(), 600); };
$('#mentes').onclick = () => mentes(true);

function panel() {
  $('#pLista').innerHTML = P.length ? P.map(p => `<div class="p${p === akt ? ' akt' : ''}" data-id="${p.id}"><b data-a="nyit">${esc(p.nev)}</b><span class="kis">${new Date(p.t).toLocaleDateString('hu-HU', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span><button class="ghost kicsi" data-a="dup" title="Másolat">⧉</button><button class="ghost kicsi" data-a="del" title="Törlés">✕</button></div>`).join('') : '<p class="kis">Még nincs mentett projekt.</p>';
}
let torolIgeny = null;
$('#projektek').onclick = () => { mentes(); panel(); $('#pPanel').hidden = false; };
$('#pBezar').onclick = () => $('#pPanel').hidden = true;
$('#pPanel').onclick = e => { if (e.target.id === 'pPanel') $('#pPanel').hidden = true; };
$('#pUj').onclick = () => { ujProjekt(); $('#pPanel').hidden = true; };
$('#pLista').onclick = e => {
  const r = e.target.closest('[data-id]'), a = e.target.closest('[data-a]')?.dataset.a; if (!r || !a) return; const p = P.find(x => x.id === r.dataset.id);
  if (a === 'nyit') { mentes(); betolt(p); $('#pPanel').hidden = true; }
  if (a === 'dup') { const c = { ...p, id: uid(), nev: p.nev + ' (másolat)', t: Date.now() }; P.unshift(c); tar.set(PK, P); panel(); }
  if (a === 'del') {
    if (torolIgeny !== p.id) { torolIgeny = p.id; e.target.textContent = 'Biztos?'; e.target.classList.add('piros'); setTimeout(() => { if (torolIgeny === p.id) { torolIgeny = null; panel(); } }, 2500); return; }
    torolIgeny = null; P = P.filter(x => x !== p); tar.set(PK, P); if (p === akt) { if (P[0]) betolt(P[0]); else ujProjekt(); } panel();
  }
};
$('#pImport').onclick = () => $('#pFajl').click();
$('#pFajl').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const t = await f.text();
  let s;
  if (/\.json$/i.test(f.name)) { try { const j = JSON.parse(t); s = { html: j.html || '', css: j.css || '', js: j.js || '' }; } catch { return toast('Hibás JSON'); } }
  else { const d = new DOMParser().parseFromString(t, 'text/html'); const css = [...d.querySelectorAll('style')].map(x => (x.remove(), x.textContent.trim())).join('\n\n');
    const js = [...d.querySelectorAll('script:not([src])')].map(x => (x.remove(), x.textContent.trim())).join('\n\n'); s = { html: d.body.innerHTML.trim(), css, js }; }
  mentes(); betolt({ id: uid(), nev: f.name.replace(/\.\w+$/, ''), ...s, t: Date.now() }); mentes(); $('#pPanel').hidden = true; toast('Importálva');
};

/* ================= előnézet és konzol ================= */
const HOOK = `(function(){var P=parent,R=__RUN__;function ins(v,d){d=d||0;try{if(v===null)return'null';if(v===undefined)return'undefined';var t=typeof v;
if(t==='string')return d?JSON.stringify(v):v;if(t==='number'||t==='boolean'||t==='bigint')return String(v)+(t==='bigint'?'n':'');if(t==='symbol')return v.toString();
if(t==='function')return'ƒ '+(v.name||'(névtelen)')+'()';if(v instanceof Error)return v.name+': '+v.message;if(typeof Element!=='undefined'&&v instanceof Element){return'<'+v.tagName.toLowerCase()+(v.id?'#'+v.id:'')+(v.className&&typeof v.className==='string'?'.'+v.className.trim().split(/\\s+/).join('.'):'')+'>';}
if(d>2)return Array.isArray(v)?'[…]':'{…}';if(Array.isArray(v))return'['+v.slice(0,50).map(function(x){return ins(x,d+1)}).join(', ')+(v.length>50?', …':'')+']';
if(v instanceof Map)return'Map('+v.size+') {'+Array.from(v).slice(0,20).map(function(e){return ins(e[0],d+1)+' => '+ins(e[1],d+1)}).join(', ')+'}';if(v instanceof Set)return'Set('+v.size+') {'+Array.from(v).slice(0,20).map(function(x){return ins(x,d+1)}).join(', ')+'}';
var k=Object.keys(v);return(v.constructor&&v.constructor!==Object?v.constructor.name+' ':'')+'{'+k.slice(0,30).map(function(x){return x+': '+ins(v[x],d+1)}).join(', ')+(k.length>30?', …':'')+'}';}catch(e){return String(v)}}
function send(t,a,s){try{P.postMessage({hgk:R,t:t,a:a,s:s},'*')}catch(e){}}
['log','info','warn','error','debug'].forEach(function(m){var o=console[m];console[m]=function(){send(m,Array.prototype.map.call(arguments,function(x){return ins(x)}));try{o.apply(console,arguments)}catch(e){}}});
console.table=function(d){send('log',[ins(d)])};console.clear=function(){send('clear',[])};
var cnt={};console.count=function(l){l=l||'default';cnt[l]=(cnt[l]||0)+1;send('log',[l+': '+cnt[l]])};var tm={};console.time=function(l){tm[l||'default']=performance.now()};console.timeEnd=function(l){l=l||'default';send('log',[l+': '+(performance.now()-(tm[l]||0)).toFixed(2)+' ms'])};
addEventListener('error',function(e){send('error',[(e.message||'Hiba')],e.filename&&/jatszoter\\.js/.test(e.filename)?e.lineno:null)});
addEventListener('unhandledrejection',function(e){send('error',['Elkapatlan Promise: '+ins(e.reason)])});
addEventListener('message',function(e){if(!e.data||e.data.hgkEval!==R)return;try{var r=(0,eval)(e.data.code);send('ki',[ins(r,1)])}catch(err){send('error',[err.name+': '+err.message])}});
window.alert=function(m){send('info',['alert: '+ins(m)])};window.confirm=function(m){send('info',['confirm: '+ins(m)+' → true']);return true};window.prompt=function(m,d){send('info',['prompt: '+ins(m)]);return d==null?'':d};
})();`;
let futas = 0, futT, hibaDb = 0;
function dokumentum(s, run) {
  const js = s.js.replace(/<\/script/gi, '<\\/script'), hook = run != null ? `<script>${HOOK.replace('__RUN__', run)}<\/script>` : '';
  const stilus = s.css ? `<style>\n${s.css.replace(/<\/style/gi, '<\\/style')}\n</style>` : '', szkript = js.trim() ? `<script>\n${js}\n//# sourceURL=jatszoter.js\n<\/script>` : '';
  if (/<html[\s>]/i.test(s.html)) {
    let h = s.html;
    h = /<head[^>]*>/i.test(h) ? h.replace(/<head[^>]*>/i, m => m + hook) : h.replace(/<html[^>]*>/i, m => m + '<head>' + hook + '</head>');
    h = /<\/head>/i.test(h) ? h.replace(/<\/head>/i, stilus + '</head>') : stilus + h;
    return /<\/body>/i.test(h) ? h.replace(/<\/body>(?![\s\S]*<\/body>)/i, szkript + '</body>') : h + szkript;
  }
  return `<!doctype html>\n<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${hook}${stilus}</head>\n<body>\n${s.html}\n${szkript}\n</body></html>`;
}
function futtat(kezi) {
  clearTimeout(futT); futas++; const t0 = performance.now(); hibaDb = 0; konzolTorol(true); $$('#ftabs button').forEach(b => b.classList.remove('hibas'));
  // a JS szintaxisát előre ellenőrizzük, hogy a hiba sora pontos legyen
  const js = ED.js.get();
  if (js.trim() && !/^\s*import\s|^\s*export\s/m.test(js)) { try { new Function(js); } catch (e) { if (e instanceof SyntaxError) { konzolSor('error', ['SyntaxError: ' + e.message]); $('[data-f="js"]', $('#ftabs')).classList.add('hibas'); } } }
  $('#elo').srcdoc = dokumentum(allapot(), futas);
  $('#elo').onload = () => { $('#ido').textContent = `${Math.round(performance.now() - t0)} ms`; };
  if (kezi && innerWidth <= 760 && $('#app').dataset.m !== 'konzol') mob('elo');
}
$('#futtat').onclick = () => futtat(true);
$('#auto').onchange = e => { tar.set('hgws_kj_auto', e.target.checked); if (e.target.checked) futtat(); };
$('#auto').checked = tar.get('hgws_kj_auto', true) !== false;

let utolsoSor = null;
function konzolSor(t, a, sor) {
  if (t === 'clear') return konzolTorol();
  const L = $('#kLista'), szoveg = a.join(' ');
  if (utolsoSor && utolsoSor.t === t && utolsoSor.sz === szoveg && L.lastElementChild) { const b = L.lastElementChild.querySelector('.ism') || L.lastElementChild.insertAdjacentElement('afterbegin', Object.assign(document.createElement('span'), { className: 'szam ism', style: 'margin-right:6px;background:rgba(255,255,255,.1);color:#cfc7b4' })); b.textContent = ++utolsoSor.n; return; }
  utolsoSor = { t, sz: szoveg, n: 1 };
  const d = document.createElement('div'); d.className = t === 'debug' ? 'log' : t; d.innerHTML = (sor ? `<small>JS ${sor}. sor</small>` : '') + esc(szoveg);
  L.appendChild(d); if (L.children.length > 500) L.firstElementChild.remove(); L.scrollTop = L.scrollHeight;
  if (t === 'error') { hibaDb++; if (sor) $('[data-f="js"]', $('#ftabs')).classList.add('hibas'); }
  $('#kSzam').textContent = $('#mSzam').textContent = hibaDb || '';
}
function konzolTorol(csend) { $('#kLista').innerHTML = ''; utolsoSor = null; if (!csend) { hibaDb = 0; $('#kSzam').textContent = $('#mSzam').textContent = ''; } }
$('#kTorol').onclick = () => konzolTorol();
addEventListener('message', e => { const d = e.data; if (!d || d.hgk !== futas || e.source !== $('#elo').contentWindow) return; konzolSor(d.t, d.a || [], d.s); });
const ELOZM = []; let elozmI = 0;
$('#kBe').onsubmit = e => { e.preventDefault(); const k = $('#kBeI').value; if (!k.trim()) return; konzolSor('be', [k]); ELOZM.push(k); elozmI = ELOZM.length; $('#kBeI').value = '';
  $('#elo').contentWindow?.postMessage({ hgkEval: futas, code: k }, '*'); };
$('#kBeI').onkeydown = e => { if (e.key === 'ArrowUp' && elozmI > 0) { e.preventDefault(); $('#kBeI').value = ELOZM[--elozmI]; } if (e.key === 'ArrowDown') { e.preventDefault(); elozmI = Math.min(ELOZM.length, elozmI + 1); $('#kBeI').value = ELOZM[elozmI] || ''; } };

$('#ujablak').onclick = () => { const u = URL.createObjectURL(new Blob([dokumentum(allapot())], { type: 'text/html' })); window.open(u, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(u), 60000); };
$('#teljes').onclick = () => { $('#app').classList.toggle('teljes'); $('#teljes').textContent = $('#app').classList.contains('teljes') ? '✕' : '⛶'; };
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#app').classList.contains('teljes')) $('#teljes').click(); if (e.key === 'Escape') $('#pPanel').hidden = true; });
$('#letoltes').onclick = () => { const n = ($('#nev').value.trim() || 'projekt').replace(/[^\p{L}\d _.-]/gu, '').trim() || 'projekt'; letolt(new Blob([dokumentum(allapot())], { type: 'text/html' }), n + '.html'); };

/* ================= megosztás ================= */
async function tomorit(s) { const b = new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw')); const u = new Uint8Array(await new Response(b).arrayBuffer());
  let r = ''; u.forEach(x => r += String.fromCharCode(x)); return btoa(r).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function kicsomagol(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i);
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
$('#megoszt').onclick = async () => { mentes(); const d = await tomorit(JSON.stringify({ n: $('#nev').value, ...allapot() }));
  const link = 'https://hgery08.hu/#/eszkozok/kodjatszoter/k=' + d; masol(link, link.length > 6000 ? 'Link másolva – hosszú, egyes appok levághatják' : 'Megosztható link a vágólapon'); };

/* ================= elrendezés ================= */
const EL = tar.get('hgws_kj_elrend', { le: false, bal: 50 }) || { le: false, bal: 50 };
const elrend = () => { $('#fo').classList.toggle('le', EL.le); $('#fo').style.setProperty('--bal', EL.bal + '%'); };
$('#elrendezes').onclick = () => { EL.le = !EL.le; tar.set('hgws_kj_elrend', EL); elrend(); };
$('#huzo').onpointerdown = e => { const h = $('#huzo'), fo = $('#fo'), r = fo.getBoundingClientRect(); h.classList.add('on'); h.setPointerCapture(e.pointerId); $('#elo').style.pointerEvents = 'none';
  h.onpointermove = m => { EL.bal = Math.min(85, Math.max(15, EL.le ? (m.clientY - r.top) / r.height * 100 : (m.clientX - r.left) / r.width * 100)); elrend(); };
  h.onpointerup = () => { h.classList.remove('on'); h.onpointermove = null; $('#elo').style.pointerEvents = ''; tar.set('hgws_kj_elrend', EL); }; };
function fajl(n) { $$('#ftabs button').forEach(b => b.classList.toggle('on', b.dataset.f === n)); $$('.ed').forEach(e => e.hidden = e.dataset.f !== n); ED[n].ta.focus({ preventScroll: true }); }
$('#ftabs').onclick = e => { const b = e.target.closest('[data-f]'); if (b) fajl(b.dataset.f); };
function mob(m) { $('#app').dataset.m = m; $$('#mobTabs button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); if (NYELVEK.includes(m)) $$('.ed').forEach(e => e.hidden = e.dataset.f !== m); }
$('#mobTabs').onclick = e => { const b = e.target.closest('[data-m]'); if (b) mob(b.dataset.m); };

/* ================= indulás ================= */
NYELVEK.forEach(szerkeszto); elrend(); mob('html');
(async () => {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith('k=')) {
    try { const j = JSON.parse(await kicsomagol(h.slice(2))); betolt({ id: uid(), nev: j.n || 'Megosztott projekt', html: j.html || '', css: j.css || '', js: j.js || '', t: Date.now() }); mentes(); toast('Megosztott projekt betöltve'); history.replaceState(null, '', location.pathname + location.search); return; }
    catch { toast('A link sérült, nem sikerült betölteni'); }
  }
  const id = tar.get('hgws_kj_akt'), p = P.find(x => x.id === id) || P[0];
  if (p) betolt(p); else ujProjekt();
})();
