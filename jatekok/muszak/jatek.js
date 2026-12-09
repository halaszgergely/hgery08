/* HGWS ÉJSZAKAI MŰSZAK – szivattyúkat javítasz éjjel; véletlenül ügyességpróbák ugranak fel, egyre gyorsabbak és trükkösebbek. Három hiba után Szikkadt Szilárd elkap. */
import { nehezseg, ujProba, itel, lekeste, zonaEleje, NEV } from './logika.js?v=202612092037';

const $ = s => document.querySelector(s), c = $('#c'), g = c.getContext('2d'), GAME = 'muszak', BK = 'hgws-muszak-best', HK = 'hgws-muszak-hang', TAU = Math.PI * 2;
const ERINTO = matchMedia('(pointer:coarse)').matches, rnd = (a, b) => a + Math.random() * (b - a), fmt = n => Math.round(n).toLocaleString('hu-HU');
let W = 1, H = 1, hatter = null, elozo = 0;
const G = { all: 'menu', t: 0, szint: 1, halad: 0, elet: 3, pont: 0, kombo: 0, kov: 3, figy: false, p: null, pt: 0, masodik: false, lanc: 0, kesz: 0, vegT: 0, razas: 0, villan: 0, pulz: 0, sziv: 0, kerek: 0, elso: 0, szunet: false, nagy: 0, jo: 0, uz: null, szem: null, resz: [], kod: [] };

/* ---------------------------------------------------------------- hang */
const Hang = { on: localStorage.getItem(HK) !== '0', c: null,
  init() { if (this.c || !this.on) return; try { const a = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.ki = a.createGain(); this.ki.gain.value = .55; this.ki.connect(a.destination);
    const n = a.sampleRate * 2, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.zaj = buf;
    const sz = a.createBufferSource(); sz.buffer = buf; sz.loop = true; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320; const sg = a.createGain(); sg.gain.value = .05; sz.connect(f); f.connect(sg); sg.connect(this.ki); sz.start();     // szél
    const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = 46; const og = a.createGain(); og.gain.value = .07; o.connect(og); og.connect(this.ki); o.start();                                                                                   // mély zúgás
    this.mo = a.createOscillator(); this.mo.type = 'sawtooth'; this.mo.frequency.value = 30; const mf = a.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 180; this.mg = a.createGain(); this.mg.gain.value = 0; this.mo.connect(mf); mf.connect(this.mg); this.mg.connect(this.ki); this.mo.start(); } catch (_) { this.c = null; } },
  hang(f, d, tip = 'sine', v = .3, f2, kes = 0) { if (!this.c) return; const a = this.c, o = a.createOscillator(), e = a.createGain(), t = a.currentTime + kes; o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(e); e.connect(this.ki); o.start(t); o.stop(t + d); },
  puff(v, d, fr = 900, kes = 0) { if (!this.c) return; const a = this.c, s = a.createBufferSource(), f = a.createBiquadFilter(), e = a.createGain(), t = a.currentTime + kes; s.buffer = this.zaj; f.type = 'lowpass'; f.frequency.value = fr; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f); f.connect(e); e.connect(this.ki); s.start(t, Math.random()); s.stop(t + d); },
  figy() { this.hang(1480, .5, 'sine', .22); this.hang(2220, .35, 'sine', .08); },
  jo() { this.hang(520, .12, 'triangle', .25); }, nagy() { this.hang(780, .1, 'triangle', .28); this.hang(1170, .22, 'triangle', .22, 0, .07); },
  hiba() { this.puff(.9, .7, 1400); this.hang(90, .6, 'sawtooth', .45, 30); },
  sziv(e) { this.hang(58, .14, 'sine', .35 + e * .3, 38); this.hang(50, .16, 'sine', .25 + e * .25, 34, .17); },
  kesz() { [196, 247, 294, 392].forEach((f, i) => this.hang(f, .9, 'sawtooth', .13, 0, i * .09)); this.puff(.3, 1.2, 3000); },
  veg() { this.hang(160, 2.2, 'sawtooth', .4, 28); this.puff(.8, 1.6, 500); },
  motor(v) { if (this.c) { this.mg.gain.setTargetAtTime(v ? .1 : 0, this.c.currentTime, .1); this.mo.frequency.setTargetAtTime(26 + v * 30, this.c.currentTime, .2); } },
  valt() { this.on = !this.on; localStorage.setItem(HK, this.on ? '1' : '0'); if (this.on) this.init(); else if (this.c) { this.c.close(); this.c = null; } hangGomb(); } };
function hangGomb() { for (const b of [$('#bHang'), $('#bHang2')]) b.textContent = Hang.on ? '🔊 Hang: be' : '🔇 Hang: ki'; }
addEventListener('pointerdown', () => { Hang.init(); if (Hang.c && Hang.c.state === 'suspended') Hang.c.resume(); }, true); addEventListener('keydown', () => Hang.init(), true);

/* ---------------------------------------------------------------- játékmenet */
const veszely = () => Math.min(1, (3 - G.elet) / 3 * .65 + Math.min(.35, (G.szint - 1) * .035));
function kovIdo(plusz = 0) { const k = nehezseg(G.szint).koz; G.kov = rnd(k[0], k[1]) + plusz; G.figy = false; }
function kezd() { Object.assign(G, { all: 'jatek', t: 0, szint: 1, halad: 0, elet: 3, pont: 0, kombo: 0, p: null, lanc: 0, kesz: 0, vegT: 0, razas: 0, villan: 0, szunet: false, nagy: 0, jo: 0, uz: null, szem: null, resz: [], kuldve: false, jon: null }); kovIdo(.8);
  $('#menu').hidden = $('#vege').hidden = $('#szunet').hidden = true; $('#bSzunet').hidden = false; }
function uzen(txt, szin) { G.uz = { txt, szin, t: 0 }; }
function szikra(x, y, n, szin, ero = 1) { for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0), v = rnd(80, 420) * ero; G.resz.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(.3, .9), szin }); } }
function gyuru() { const p = G.p; return { x: W / 2 + (p ? p.x : 0) * W, y: H * .37 + (p ? p.y : 0) * H, r: Math.max(58, Math.min(118, Math.min(W, H) * .135)) }; }
function lezar() { const p = G.p; G.p = null; if (p.lanc > 1) { G.lanc = p.lanc - 1; G.kov = .3; G.figy = true; } else { G.lanc = 0; kovIdo(); } }
function nyom() {
  if (G.all !== 'jatek' || G.szunet || !G.p) return; const p = G.p, r = itel(p, G.pt, G.masodik); if (r === 'rossz') return hiba();
  const gy = gyuru(); G.elso++;
  if (r === 'nagy') { G.kombo++; G.nagy++; const sz = 1 + Math.min(G.kombo, 10) * .2; G.pont += Math.round(300 * sz); G.halad = Math.min(100, G.halad + 3); uzen(G.kombo > 1 ? 'TÖKÉLETES ×' + G.kombo : 'TÖKÉLETES', '#ffe9a8'); Hang.nagy(); szikra(gy.x, gy.y, 16, '#fff3c4', .6); G.villan = .25; }
  else { G.kombo = 0; G.jo++; G.pont += 100; uzen('JÓ', '#cfd6dd'); Hang.jo(); }
  if (p.z2 >= 0 && !G.masodik) G.masodik = true; else lezar();
}
function hiba() { const P = pumpa(); G.elet--; G.kombo = 0; G.halad = Math.max(0, G.halad - 12); G.razas = 1; G.villan = .8; G.p = null; G.lanc = 0; uzen('HIBA', '#ff4a40'); Hang.hiba(); szikra(P.x, P.y - 60 * P.s, 60, '#ffb04a', 1.3); G.szem = { x: rnd(.2, .8), k: .9, t: 0, el: 2.4 };
  if (G.elet <= 0) { G.all = 'vege'; G.vegT = 0; Hang.veg(); Hang.motor(0); $('#bSzunet').hidden = true; } else kovIdo(1); }
function vegeLap() { const best = +localStorage.getItem(BK) || 0, uj = G.pont > best; if (uj) localStorage.setItem(BK, G.pont);
  if (!G.kuldve) { G.kuldve = true; if (window.top !== window) parent.postMessage({ hgws: 'score', game: GAME, score: G.pont }, location.origin); }
  $('#vPont').textContent = fmt(G.pont); $('#vReszl').innerHTML = `${G.szint - 1} megjavított szivattyú · ${G.nagy} tökéletes · ${G.jo} jó${uj ? ' · <b>új rekord</b>' : ''}`; $('#vege').hidden = false; }
function leptet(dt) {
  G.t += dt; const n = nehezseg(G.szint), v = veszely();
  G.sziv -= dt; if (G.sziv <= 0) { G.sziv = 60 / (52 + v * 95); G.pulz = 1; Hang.sziv(v); }
  if (!G.szem && Math.random() < dt * (.04 + v * .22)) G.szem = { x: rnd(.08, .92), k: rnd(.35, .6), t: 0, el: rnd(1.2, 2.6) };
  if (G.kesz > 0) { G.kesz -= dt; G.kerek += dt * 14; if (G.kesz <= 0) { G.szint++; G.halad = 0; if ((G.szint - 1) % 3 === 0 && G.elet < 3) { G.elet++; uzen('+1 ÉLET', '#7fd4ff'); } kovIdo(.6); } return; }
  G.halad += n.javit * dt; G.kerek += dt * (2 + G.halad / 14); Hang.motor(.3 + G.halad / 140);
  if (Math.random() < dt * 5) { const P = pumpa(); szikra(P.x - 150 * P.s, P.y - 20 * P.s, 1, '#ffd98a', .35); }
  if (G.halad >= 100) { G.halad = 100; G.pont += 500 * G.szint; G.kesz = 2.3; G.p = null; G.lanc = 0; uzen(G.szint + '. SZIVATTYÚ KÉSZ', '#7fd4ff'); Hang.kesz(); G.villan = .5; return; }
  if (G.p) { G.pt += dt; if (lekeste(G.p, G.pt, G.masodik)) hiba(); return; }
  G.kov -= dt; if (!G.figy && G.kov <= .55) { G.figy = true; G.jon = ujProba(G.szint, Math.random, G.lanc); if (!G.jon.m.nema) Hang.figy(); }
  if (G.kov <= 0) { G.p = G.jon || ujProba(G.szint, Math.random, G.lanc); G.jon = null; G.pt = 0; G.masodik = false; }
}

/* ---------------------------------------------------------------- rajz */
function meret() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  // álló háttér: ég, hold, fák, talaj
  hatter = document.createElement('canvas'); hatter.width = c.width; hatter.height = c.height; const b = hatter.getContext('2d'); b.setTransform(d, 0, 0, d, 0, 0);
  let gr = b.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#04070d'); gr.addColorStop(.55, '#0c1622'); gr.addColorStop(.75, '#111c26'); gr.addColorStop(1, '#05080b'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { b.fillStyle = `rgba(200,215,235,${rnd(.15, .7)})`; b.fillRect(rnd(0, W), rnd(0, H * .5), 1.3, 1.3); }
  const hx = W * .78, hy = H * .17, hr = Math.min(W, H) * .07; gr = b.createRadialGradient(hx, hy, hr * .2, hx, hy, hr * 5); gr.addColorStop(0, 'rgba(190,210,235,.5)'); gr.addColorStop(.2, 'rgba(120,150,190,.14)'); gr.addColorStop(1, 'rgba(120,150,190,0)'); b.fillStyle = gr; b.fillRect(0, 0, W, H); b.fillStyle = '#d5dfec'; b.beginPath(); b.arc(hx, hy, hr, 0, TAU); b.fill(); b.fillStyle = 'rgba(120,140,165,.5)'; for (const [x, y, r] of [[-.3, -.2, .22], [.25, .3, .16], [.1, -.35, .1]]) { b.beginPath(); b.arc(hx + x * hr, hy + y * hr, r * hr, 0, TAU); b.fill(); }
  for (const [y0, szin, mag, db] of [[.66, '#09111a', .3, 46], [.72, '#060b11', .42, 30]]) { b.fillStyle = szin; for (let i = 0; i < db; i++) { const x = (i + rnd(-.3, .3)) * W / (db - 1), m = H * mag * rnd(.5, 1), sz = m * rnd(.16, .26); b.beginPath(); b.moveTo(x, H * y0 - m); for (let k = 1; k <= 5; k++) { b.lineTo(x + sz * k / 5, H * y0 - m + m * k / 5.2); b.lineTo(x + sz * k / 8, H * y0 - m + m * k / 5.2); } b.lineTo(x, H * y0 + 4); for (let k = 5; k >= 1; k--) { b.lineTo(x - sz * k / 8, H * y0 - m + m * k / 5.2); b.lineTo(x - sz * k / 5, H * y0 - m + m * k / 5.2); } b.closePath(); b.fill(); } b.fillRect(0, H * y0, W, H); }
  gr = b.createLinearGradient(0, H * .72, 0, H); gr.addColorStop(0, '#0a1210'); gr.addColorStop(1, '#030504'); b.fillStyle = gr; b.fillRect(0, H * .74, W, H); b.strokeStyle = 'rgba(40,70,55,.5)'; b.lineWidth = 1.5; for (let i = 0; i < 260; i++) { const x = rnd(0, W), y = rnd(H * .75, H); b.beginPath(); b.moveTo(x, y); b.lineTo(x + rnd(-4, 4), y - rnd(5, 14)); b.stroke(); }
  G.kod = Array.from({ length: 7 }, (_, i) => ({ x: rnd(0, W), y: H * rnd(.55, .9), r: rnd(.25, .5) * Math.max(W, H), v: rnd(6, 20) * (i % 2 ? 1 : -1) }));
}
const pumpa = () => ({ x: W / 2, y: H * .8, s: Math.min(W / 640, H / 760, 1.25) });
function kerekit(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function rajzPumpa() { const { x, y, s } = pumpa(), k = G.kerek, kesz = G.kesz > 0, el = G.all === 'jatek';
  g.save(); g.translate(x, y); g.scale(s, s);
  // lámpa fénye a gépen
  const fl = .75 + Math.sin(G.t * 23) * .04 + (Math.random() < .03 ? -.3 : 0); let gr = g.createRadialGradient(0, -230, 10, 0, -60, 330); gr.addColorStop(0, `rgba(255,214,150,${.26 * fl})`); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-18, -250); g.lineTo(18, -250); g.lineTo(300, 60); g.lineTo(-300, 60); g.closePath(); g.fill();
  g.fillStyle = '#0b0f12'; g.fillRect(-4, -250, 8, 14); g.fillStyle = `rgba(255,226,170,${fl})`; g.beginPath(); g.ellipse(0, -234, 20, 8, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(0, 34, 230, 20, 0, 0, TAU); g.fill();
  // cső és kifolyó
  g.strokeStyle = '#27353b'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(120, -30); g.lineTo(215, -30); g.lineTo(215, 26); g.stroke(); g.strokeStyle = '#3a4c53'; g.lineWidth = 6; g.beginPath(); g.moveTo(120, -37); g.lineTo(208, -37); g.stroke();
  // tartály
  gr = g.createLinearGradient(-200, 0, -110, 0); gr.addColorStop(0, '#16242a'); gr.addColorStop(.4, '#35505a'); gr.addColorStop(1, '#152126'); g.fillStyle = gr; kerekit(-205, -120, 92, 150, 40); g.fill(); g.strokeStyle = '#0c1417'; g.lineWidth = 3; for (const yy of [-80, -20]) { g.beginPath(); g.moveTo(-205, yy); g.lineTo(-113, yy); g.stroke(); }
  // géptest
  gr = g.createLinearGradient(0, -110, 0, 30); gr.addColorStop(0, '#2f434b'); gr.addColorStop(1, '#141f24'); g.fillStyle = gr; kerekit(-125, -100, 250, 130, 12); g.fill(); g.strokeStyle = '#0a1114'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#0d1518'; for (let i = 0; i < 7; i++) for (const yy of [-90, 20]) { g.beginPath(); g.arc(-112 + i * 37.3, yy, 3.2, 0, TAU); g.fill(); }
  g.fillStyle = '#c9a04a'; g.font = '900 17px Inter,sans-serif'; g.textAlign = 'center'; g.fillText('HGWS', -62, 8);
  // dugattyúk
  for (const [px, f] of [[-70, 0], [-20, Math.PI]]) { const d = Math.sin(k * 2 + f) * 15; g.fillStyle = '#8b9aa1'; g.fillRect(px - 5, -138 + d, 10, 42 - d); g.fillStyle = '#1d2b31'; kerekit(px - 17, -150 + d, 34, 20, 5); g.fill(); g.fillStyle = '#22333a'; g.fillRect(px - 20, -104, 40, 8); }
  // négy jelzőlámpa
  for (let i = 0; i < 4; i++) { const on = G.halad >= (i + 1) * 25 || kesz, lx = -96 + i * 30; if (on) { gr = g.createRadialGradient(lx, -60, 1, lx, -60, 26); gr.addColorStop(0, 'rgba(255,214,90,.9)'); gr.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = gr; g.fillRect(lx - 26, -86, 52, 52); } g.fillStyle = on ? '#ffe07a' : '#3a1d1a'; g.beginPath(); g.arc(lx, -60, 8, 0, TAU); g.fill(); g.strokeStyle = '#0a1114'; g.lineWidth = 2.5; g.stroke(); }
  // nyomásmérő
  g.fillStyle = '#e8ecee'; g.beginPath(); g.arc(-52, -22, 21, 0, TAU); g.fill(); g.strokeStyle = '#0a1114'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#c23028'; g.lineWidth = 3; const ma = Math.PI * .8 + G.halad / 100 * Math.PI * 1.4 + (el ? Math.sin(G.t * 30) * .03 : 0); g.beginPath(); g.moveTo(-52, -22); g.lineTo(-52 + Math.cos(ma) * 16, -22 + Math.sin(ma) * 16); g.stroke();
  // lendkerék
  g.save(); g.translate(70, -34); g.rotate(k); g.strokeStyle = '#51666e'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.stroke(); g.strokeStyle = '#3b4e56'; g.lineWidth = 7; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); g.stroke(); } g.fillStyle = '#c9a04a'; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill(); g.restore();
  g.fillStyle = '#10181c'; g.fillRect(-150, 26, 300, 12);
  if (kesz) for (let i = 0; i < 5; i++) G.resz.push({ x: x + 215 * s + rnd(-6, 6), y: y + 18 * s, vx: rnd(-70, 70), vy: rnd(-520, -260), t: rnd(.5, 1), szin: '#7fd4ff' });   // kész: feltör a víz
  g.restore();
}
function rajzGyuru() { const p = G.p, { x, y, r } = gyuru(), u = G.pt / p.T, a0 = -Math.PI / 2, ir = p.dir;
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(5,7,10,.62)'; g.beginPath(); g.arc(0, 0, r * 1.22, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(2.5, r * .035); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  const iv = (z, hossz, szel, szin, tolt) => { const s = a0 + ir * z * TAU, e = a0 + ir * (z + hossz) * TAU; g.lineWidth = szel; g.strokeStyle = szin; g.beginPath(); g.arc(0, 0, r, s, e, ir < 0); g.stroke(); if (!tolt) { g.lineWidth = szel - Math.max(4, r * .06); g.strokeStyle = 'rgba(5,7,10,.9)'; g.beginPath(); g.arc(0, 0, r, a0 + ir * (z + .004) * TAU, a0 + ir * (z + hossz - .004) * TAU, ir < 0); g.stroke(); } };
  for (const m of p.z2 >= 0 ? [false, true] : [false]) { if (m === false && G.masodik) continue; const z = zonaEleje(p, G.pt, m); iv(z, p.zl, r * .2, '#fff', false); iv(z, p.gl, r * .2, '#fff', true); }
  const na = a0 + ir * u * TAU; g.strokeStyle = '#e2231a'; g.shadowColor = '#ff3a30'; g.shadowBlur = 12; g.lineWidth = Math.max(3, r * .045); g.lineCap = 'round'; g.beginPath(); g.moveTo(Math.cos(na) * r * .12, Math.sin(na) * r * .12); g.lineTo(Math.cos(na) * r * 1.13, Math.sin(na) * r * 1.13); g.stroke(); g.shadowBlur = 0;
  if (G.elso < 3) { g.fillStyle = 'rgba(255,255,255,.9)'; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.5; if (ERINTO) { g.beginPath(); g.arc(0, 0, r * .2, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, r * .08, 0, TAU); g.fill(); } else { kerekit(-r * .42, -r * .16, r * .84, r * .32, 6); g.stroke(); g.font = `800 ${Math.round(r * .15)}px Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SPACE', 0, 1); } }
  const nevek = Object.keys(p.m).map(k => NEV[k]); if (nevek.length) { g.font = `800 ${Math.round(Math.max(11, r * .13))}px Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ff6a5e'; g.fillText(nevek.join(' · ').toUpperCase() + (p.lanc ? ' ' + p.lanc : ''), 0, r * 1.45); }
  g.restore();
}
function rajzSzilard(x, y, m, a) {   // csuklyás alak: a csuklya alatt csak sötétség és két vörös szem
  g.save(); g.translate(x, y); g.scale(m, m); g.globalAlpha = a; g.fillStyle = '#020304';
  g.beginPath(); g.moveTo(0, -150); g.bezierCurveTo(70, -150, 86, -70, 74, -10); g.bezierCurveTo(150, 30, 170, 170, 176, 330); g.lineTo(-176, 330); g.bezierCurveTo(-170, 170, -150, 30, -74, -10); g.bezierCurveTo(-86, -70, -70, -150, 0, -150); g.fill();
  for (const sx of [-24, 24]) { const gr = g.createRadialGradient(sx, -62, 0, sx, -62, 26); gr.addColorStop(0, 'rgba(255,60,40,1)'); gr.addColorStop(.25, 'rgba(230,20,10,.8)'); gr.addColorStop(1, 'rgba(200,0,0,0)'); g.fillStyle = gr; g.fillRect(sx - 26, -88, 52, 52); g.fillStyle = '#ffd2c8'; g.beginPath(); g.ellipse(sx, -62, 6, 3.2, sx < 0 ? .25 : -.25, 0, TAU); g.fill(); g.fillStyle = '#020304'; }
  g.restore();
}
function rajz(dt) {
  const v = veszely(), rz = G.razas > .01 ? G.razas * 14 : 0; g.save(); if (rz) g.translate(rnd(-rz, rz), rnd(-rz, rz)); G.razas *= Math.exp(-dt * 6);
  g.drawImage(hatter, 0, 0, W, H);
  // Szilárd a fák között
  if (G.szem) { const s = G.szem; s.t += dt; const a = Math.min(1, s.t * 3, (s.el - s.t) * 2); if (s.t >= s.el) G.szem = null; else rajzSzilard(s.x * W, H * .66 - 120 * s.k * Math.min(W, H) / 700, s.k * Math.min(W, H) / 700, Math.max(0, a) * .95); }
  for (const k of G.kod) { k.x += k.v * dt; if (k.x < -k.r) k.x = W + k.r; if (k.x > W + k.r) k.x = -k.r; const gr = g.createRadialGradient(k.x, k.y, 0, k.x, k.y, k.r); gr.addColorStop(0, 'rgba(150,172,190,.085)'); gr.addColorStop(1, 'rgba(150,172,190,0)'); g.fillStyle = gr; g.fillRect(k.x - k.r, k.y - k.r * .5, k.r * 2, k.r); }
  rajzPumpa();
  for (let i = G.resz.length - 1; i >= 0; i--) { const r = G.resz[i]; r.t -= dt; if (r.t <= 0) { G.resz.splice(i, 1); continue; } r.vy += 900 * dt; r.x += r.vx * dt; r.y += r.vy * dt; g.globalAlpha = Math.min(1, r.t * 3); g.fillStyle = r.szin; g.fillRect(r.x - 1.5, r.y - 1.5, 3, 3); } g.globalAlpha = 1;
  if (G.all === 'jatek' && G.p) rajzGyuru();
  // sötét perem, ami a szívveréssel vörösen lüktet
  G.pulz *= Math.exp(-dt * 5); let gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(${Math.round(30 + v * 130 + G.pulz * v * 90)},0,0,${.55 + v * .25})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (G.villan > .01) { g.fillStyle = `rgba(255,240,220,${G.villan * .5})`; g.fillRect(0, 0, W, H); G.villan *= Math.exp(-dt * 7); }
  g.restore();
  if (G.all === 'menu') return;
  // kijelzők
  const m = Math.max(14, Math.min(22, W * .03)), bal = 16, fent = 16; g.textBaseline = 'top'; g.textAlign = 'left'; g.font = `800 ${m * .62}px Inter,sans-serif`; g.fillStyle = '#8b96a3'; g.fillText(G.szint + '. SZIVATTYÚ', bal, fent);
  const sw = Math.min(260, W * .42); g.fillStyle = 'rgba(255,255,255,.1)'; kerekit(bal, fent + m * .95, sw, 9, 5); g.fill(); g.fillStyle = G.kesz > 0 ? '#7fd4ff' : '#c9a04a'; kerekit(bal, fent + m * .95, sw * G.halad / 100, 9, 5); g.fill();
  for (let i = 0; i < 3; i++) { const x = bal + 9 + i * 24, y = fent + m * .95 + 34; g.fillStyle = i < G.elet ? '#4fb6ff' : 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x, y - 12); g.bezierCurveTo(x + 11, y, x + 8, y + 9, x, y + 9); g.bezierCurveTo(x - 8, y + 9, x - 11, y, x, y - 12); g.fill(); }
  g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = `900 ${m * 1.5}px Inter,sans-serif`; g.fillText(fmt(G.pont), W - 66, fent - 2); if (G.kombo > 1) { g.font = `800 ${m * .7}px Inter,sans-serif`; g.fillStyle = '#ffe9a8'; g.fillText('×' + (1 + Math.min(G.kombo, 10) * .2).toFixed(1), W - 66, fent + m * 1.6); }
  if (G.uz) { const u = G.uz; u.t += dt; if (u.t > 1.1) G.uz = null; else { const gy = gyuru(); g.globalAlpha = Math.min(1, (1.1 - u.t) * 3); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.round(m * 1.7)}px Inter,sans-serif`; g.fillStyle = u.szin; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 12; g.fillText(u.txt, W / 2, gy.y + gy.r * 1.9 - u.t * 26); g.shadowBlur = 0; g.globalAlpha = 1; } }
  if (G.all === 'vege') { G.vegT += dt; const k = Math.min(1, G.vegT / 1.5), e = k * k * (3 - 2 * k); g.fillStyle = `rgba(2,3,4,${e * .86})`; g.fillRect(0, 0, W, H); rajzSzilard(W / 2, H * (.62 - e * .14), (.3 + e * 1.5) * Math.min(W, H) / 560, Math.min(1, G.vegT * 2)); if (G.vegT > 1.9 && $('#vege').hidden) vegeLap(); }
}
function keret(most) { requestAnimationFrame(keret); const dt = Math.min(.05, (most - elozo) / 1000 || 0); elozo = most; if (G.all === 'jatek' && !G.szunet) leptet(dt); else G.t += dt; rajz(G.szunet ? 0 : dt); }

/* ---------------------------------------------------------------- vezérlés */
function szunet(be) { if (G.all !== 'jatek') return; G.szunet = be; $('#szunet').hidden = !be; if (be) Hang.motor(0); }
function menu() { G.all = 'menu'; G.szunet = false; G.p = null; G.halad = 0; G.kesz = 0; Hang.motor(0); const b = +localStorage.getItem(BK) || 0; $('#rek').textContent = b ? 'Rekord: ' + fmt(b) : ''; $('#menu').hidden = false; $('#vege').hidden = $('#szunet').hidden = $('#bSzunet').hidden = true; }
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (G.all === 'jatek') nyom(); } else if (e.code === 'Escape' || e.code === 'KeyP') szunet(!G.szunet); else if (e.code === 'KeyM') Hang.valt(); });
c.addEventListener('pointerdown', e => { e.preventDefault(); nyom(); });
$('#bStart').onclick = kezd; $('#bUjra').onclick = kezd; $('#bMenu').onclick = menu; $('#bKi').onclick = menu; $('#bFolyt').onclick = () => szunet(false); $('#bSzunet').onclick = () => szunet(true); $('#bHang').onclick = $('#bHang2').onclick = () => Hang.valt();
addEventListener('blur', () => szunet(true)); addEventListener('resize', meret);
globalThis.HGWS_MUSZAK = { G, nyom, kezd };
meret(); hangGomb(); menu(); requestAnimationFrame(keret);
