/* 🔊 A Hydra hangja – vezérlés: a szöveg tisztítása, mondatokra bontása, lejátszás, szájmozgás. A beszédmodell: hang-szal.js (külön szál). */
const V = new URL(import.meta.url).search, K = 'hgws_hydra_hang_', olv = (k, a) => { try { return localStorage.getItem(K + k) ?? a; } catch (_) { return a; } };
export const HANGOK = [['anna', 'Anna'], ['berta', 'Berta']];
export const beall = { nev: olv('nev', 'anna'), tempo: +olv('tempo', 1) || 1, magas: +olv('magas', 1.1) || 1.1, ero: +olv('ero', .9), szin: +olv('szin', 0) || 0 };
export const ALAP = { tempo: 1, magas: 1.1, szin: 0 };
if (!HANGOK.some(h => h[0] === beall.nev)) beall.nev = 'anna';
export const allit = (k, v) => { beall[k] = v; try { localStorage.setItem(K + k, String(v)); } catch (_) {} if (k === 'ero' && ki) { ki.gain.value = v; dor?.g.gain.setTargetAtTime(v, ctx.currentTime, .05); } if (k === 'szin') szinez(); };
/* hangszín: −1 meleg, teltebb … +1 világos, csilingelőbb */
let melyS = null, magasS = null;
function szinez() { if (melyS) { melyS.gain.value = -7 * beall.szin; magasS.gain.value = 8 * beall.szin; } }
const ROV = { 'pl.': 'például', 'kb.': 'körülbelül', 'stb.': 'satöbbi', 'ill.': 'illetve', 'ún.': 'úgynevezett', 'vmi': 'valami', 'vki': 'valaki', 'HGWS': 'há gé vé es', 'AI': 'éj áj' };
export function tisztit(s) {
  s = String(s || '').replace(/```[\s\S]*?(```|$)/g, ' ').replace(/⏹ \*megállítva\*/g, '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ')
    .replace(/^\s*(?:#{1,6}|>|[-*+•])\s+/gm, '').replace(/^\s*[-*_=]{3,}\s*$/gm, '').replace(/[*_`~|#]+/g, ' ').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200d\ufe0f\u20e3]/gu, ' ')
    .replace(/\s[–—]\s/g, ', ').replace(/(\d)\s*[–—-]\s*(\d)/g, '$1, $2').replace(/&/g, ' és ').replace(/(\d)\s*%/g, '$1 százalék').replace(/[„”"“»«()[\]{}<>\\^]/g, ' ');
  s = s.replace(/([!?])\s*(?:\.{2,}|…)/g, '$1').replace(/\s*(?:\.(?:\s*\.)+|…)+\s*(?=\p{Ll})/gu, ', ').replace(/\s*(?:\.(?:\s*\.)+|…)+/g, '. ').replace(/^[\s.,;:]+/gm, '').replace(/([!?,;:])\s*\./g, '$1');   // „…”: szünet, nem kimondott pont
  for (const [a, b] of Object.entries(ROV)) s = s.replace(new RegExp(`(?<![\\p{L}\\d])${a.replace('.', '\\.')}(?![\\p{L}\\d])`, 'gu'), b);
  return s.split(/\n+/).map(x => x.replace(/\s+/g, ' ').replace(/\s+([,.!?:;])/g, '$1').trim()).filter(x => /[\p{L}\d]/u.test(x)).map(x => /[.!?…:;,]$/.test(x) ? x : x + '.').join('\n');
}
export function darabol(s, max = 200) {   // mondatok; a nagyon rövideket összevonja (természetesebb), a hosszúakat vesszőnél bontja
  const ki = [];
  for (const sor of s.split('\n')) for (let m of sor.split(/(?<=[^\d\s][.!?…]+)\s+(?=[\p{Lu}\d])|(?<=[!?…])\s+/u)) {
    while (m.length > max) { let i = m.lastIndexOf(', ', max); if (i < 40) i = m.lastIndexOf(' ', max); if (i < 20) i = max; ki.push(m.slice(0, i + 1).trim()); m = m.slice(i + 1).trim(); }
    if (m) { const u = ki.at(-1); if (u && ki.length > 1 && u.length < 30 && u.length + m.length < 120) ki[ki.length - 1] += ' ' + m; else ki.push(m); }
  }
  return ki;
}
/* 🐈 dorombolás simogatás közben (a felvétel ugyanolyan hangos, mint a beszéd: −18 LUFS, közös hangerővel): igazi macskafelvétel (CC0, Joseph SARDIN – BigSoundBank.com #1010), hézag nélkül körbejátszva */
const DOR_L = 29.96767; let dor = null, dorB = null, dorKell = false;
const dorTolt = () => dorB ||= fetch(new URL('hang/dorombolas.mp3' + V, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { dorB = null; console.warn('dorombolás:', e); return null; });
export async function dorombol(be) {
  dorKell = be; if (!be) { if (dor) { const d = dor; dor = null; d.g.gain.cancelScheduledValues(ctx.currentTime); d.g.gain.setTargetAtTime(0, ctx.currentTime, .35); setTimeout(() => { try { d.n.stop(); } catch (_) {} d.g.disconnect(); }, 2000); } return; }
  if (dor) return; ebred(); const b = await dorTolt(); if (!b || !dorKell || dor) return;
  const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = b; n.loop = true; n.loopStart = .3; n.loopEnd = .3 + DOR_L; g.gain.value = 0; g.gain.setTargetAtTime(beall.ero, ctx.currentTime, .2); n.connect(g); g.connect(ctx.destination); n.start(0, .3 + Math.random() * 25); dor = { g, n };
}
/* rövid hangeffektek (hmpf, grrr, fujas) a beszéd hangerejével */
const HAT = new Map(); let hatMost = null;
export async function hatas(n) {
  ebred(); if (!HAT.has(n)) HAT.set(n, fetch(new URL(`hang/${n}.mp3` + V, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { HAT.delete(n); console.warn('hang:', n, e); return null; }));
  const b = await HAT.get(n); if (!b) return; try { hatMost?.stop(); } catch (_) {} const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = beall.ero; s.buffer = b; s.connect(g); g.connect(ctx.destination); s.start(); hatMost = s;
}
let w = null, ctx = null, ki = null, elemzo = null, idN = 0, most = null, figy = () => {}, puffer = null, idoA = null;
export const figyel = fn => { figy = fn; };
export const beszel = () => !!most;
export const cel = () => most?.cel ?? null;
export function ebred() {   // kattintásból hívandó (a böngésző csak így enged hangot)
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); ki = ctx.createGain(); ki.gain.value = beall.ero; elemzo = ctx.createAnalyser(); elemzo.fftSize = 1024; elemzo.smoothingTimeConstant = .45; melyS = ctx.createBiquadFilter(); melyS.type = 'lowshelf'; melyS.frequency.value = 320; magasS = ctx.createBiquadFilter(); magasS.type = 'highshelf'; magasS.frequency.value = 2600; szinez(); ki.connect(elemzo); ki.connect(melyS); melyS.connect(magasS); magasS.connect(ctx.destination); puffer = new Uint8Array(elemzo.frequencyBinCount); idoA = new Uint8Array(1024); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
function szal() {
  if (w) return w;
  w = new Worker(new URL('hang-szal.js' + V, import.meta.url), { type: 'module' });
  w.onmessage = ({ data: d }) => {
    if (d.tipus === 'prog') return figy({ tolt: d.p }); if (d.tipus === 'kesz') return figy({ kesz: true });
    if (d.tipus === 'hang') figy({ kesz: true });
    if (!most) return; const x = most.sor.find(y => y.id === d.id); if (!x) return;
    if (d.tipus === 'hiba') { if (!most.szolt) tartalek(most); return; }
    x.pcm = d.pcm; x.rate = d.rate; x.kesz = true; utemez();
  };
  w.onerror = e => { console.warn('hang szál:', e.message); w = null; if (most && !most.szolt) tartalek(most); else if (most) allj(); }; return w;
}
export const elotolt = () => { try { szal().postMessage({ tipus: 'tolt', nev: beall.nev }); } catch (e) { console.warn(e); } };
function kerj() {   // legfeljebb 2 mondattal jár a lejátszás előtt
  const m = most; if (!m) return; for (const x of m.sor) { if (x.kert) continue; if (m.sor.filter(y => y.kert && !y.vege).length >= 3) break; x.kert = true; szal().postMessage({ tipus: 'mond', id: x.id, nev: m.nev, text: x.text, hossz: m.magas / m.tempo }); }
}
function utemez() {
  const m = most; if (!m) return;
  for (const x of m.sor) {
    if (x.utem) continue; if (!x.kesz) break; x.utem = true;
    const mehet = () => { x.vege = true; if (most !== m) return; if (m.sor.every(y => y.vege)) veg(m); else kerj(); };
    if (!x.pcm.length) { mehet(); continue; }
    const b = ctx.createBuffer(1, x.pcm.length, x.rate); b.copyToChannel(x.pcm, 0); x.pcm = null; const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = m.magas; s.connect(ki);
    const t = Math.max(ctx.currentTime + .03, m.ido || 0); s.start(t); m.ido = t + b.duration / m.magas + .16; m.forr.push(s); s.onended = mehet; if (!m.szolt) { m.szolt = true; figy({ indul: true, cel: m.cel }); } setTimeout(() => { if (most === m) figy({ mondat: x.text }); }, Math.max(0, (t - ctx.currentTime) * 1000));
  }
}
function veg(m) { if (most === m) { most = null; figy({ vege: true, cel: m.cel }); } }
export function allj() {
  const m = most; if (!m) return; most = null; w?.postMessage({ tipus: 'eldob', eddig: idN }); for (const s of m.forr) { s.onended = null; try { s.stop(); } catch (_) {} } if (m.gepi) speechSynthesis.cancel(); figy({ vege: true, cel: m.cel });
}
/* beszéd közbeni állításnál: a mostani mondattól újrakezdi az új tempóval / magassággal */
export function ujra() { const m = most; if (!m) return false; const l = m.sor.filter(x => !x.vege).map(x => x.text); return l.length ? mond(l, m.cel) : false; }
export function mond(text, cel = null) {
  allj(); const l = Array.isArray(text) ? text : darabol(tisztit(text)); if (!l.length) return false; ebred();
  most = { cel, nev: beall.nev, magas: beall.magas, tempo: beall.tempo, forr: [], ido: 0, szolt: false, sor: l.map(t => ({ id: ++idN, text: t })) }; figy({ keszul: true, cel }); try { kerj(); } catch (e) { console.warn(e); tartalek(most); } return true;
}
/* ha a saját hang nem tölthető be: a készülék magyar hangja */
function tartalek(m) {
  const S = window.speechSynthesis, h = S?.getVoices().filter(v => /^hu/i.test(v.lang)).sort((a, b) => /szabolcs|tam[aá]s|male/i.test(a.name) - /szabolcs|tam[aá]s|male/i.test(b.name))[0];
  w?.postMessage({ tipus: 'eldob', eddig: idN }); if (!h) { veg(m); figy({ hiba: true, kesz: true }); return; }
  m.gepi = true; m.szolt = true; figy({ indul: true, kesz: true, cel: m.cel }); m.sor.forEach((x, i) => { const u = new SpeechSynthesisUtterance(x.text); u.voice = h; u.lang = h.lang; u.rate = m.tempo; u.pitch = m.magas * 1.1; u.volume = beall.ero; u.onstart = () => { if (most === m) figy({ mondat: x.text }); }; if (i === m.sor.length - 1) u.onend = u.onerror = () => veg(m); S.speak(u); });
}
/* a száj állása a most szóló hangból (0..1): hangerő + a hangsávok aránya */
const N0 = { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };
export function szaj() {
  if (!most?.szolt) return N0; if (most.gepi) { const t = performance.now() / 1000, a = .35 + .35 * Math.sin(t * 17) * Math.sin(t * 5.3); return { ...N0, aa: Math.max(0, a), ih: .1 }; }
  elemzo.getByteTimeDomainData(idoA); let e = 0; for (const x of idoA) e += (x - 128) ** 2; const er = Math.min(1, Math.max(0, Math.sqrt(e / 1024) / 128 / Math.max(.05, beall.ero) * 5.2 - .06)); if (er <= 0) return N0;
  elemzo.getByteFrequencyData(puffer); const hz = ctx.sampleRate / 1024, sav = (a, b) => { let s = 0, n = 0; for (let i = Math.round(a / hz); i <= b / hz; i++) { s += puffer[i] ** 2; n++; } return s / Math.max(1, n); };
  const a = sav(650, 1250), o = sav(300, 650), i = sav(1900, 3200), u = sav(1250, 1900), sz = a + o + i + u + 1; return { aa: er * Math.min(1, 1.9 * a / sz + .15), oh: er * .9 * o / sz, ou: er * .5 * Math.max(0, o - a) / sz, ih: er * .9 * i / sz, ee: er * .7 * u / sz };
}
