/* HGWS Arcade – közös keret: hangok, játékmotor (G), HUD, rajzsegédek (klasszikus szkript, az arcade.html tölti be; a közös keret a jatekok/arcade/mag.js) */
'use strict';
const $ = s => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k, d = 0) { try { return +localStorage.getItem('hgws_' + k) || d; } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem('hgws_' + k, v); } catch (_) {} }
};

/* =================== AUDIO =================== */
/* ---------- Időcsalás-figyelő (pl. „slowmo” bővítmények ellen) ----------
   A lassító bővítmények a lap óráit (performance.now, requestAnimationFrame, Date, időzítők) lassítják, de egy Web Worker
   belsejébe nem jutnak be: kör közben a lap órájának együtt kell járnia a workerével. Ha tartósan eltérnek, a kör nem számít. */
const IdoOr = (() => { let w = null, run = 0, base = null, strikes = 0, bad = false, tm = 0, seq = 0, warn = null;
  try { w = new Worker(URL.createObjectURL(new Blob(['onmessage=e=>postMessage([e.data[0],e.data[1],performance.now()])'], { type: 'text/javascript' })));
    w.onmessage = e => { const [id, m0, wt] = e.data, now = performance.now(); if (id !== run || now - m0 > 250) return; const mid = (m0 + now) / 2; if (!base) { base = [mid, wt]; return; }
      const dw = wt - base[1]; if (dw < 3000) return; const r = (mid - base[0]) / dw; if (r < .9 || r > 1.1) { if (++strikes >= 2 && !bad) { bad = true; if (warn) warn(); } } else strikes = Math.max(0, strikes - 1); }; } catch (_) { w = null; }
  const ping = () => { if (w && run) try { w.postMessage([run, performance.now()]); } catch (_) {} };
  return { start(onBad) { clearInterval(tm); run = ++seq; base = null; strikes = 0; bad = false; warn = onBad || null; if (w) { tm = setInterval(ping, 700); ping(); } },
    stop() { clearInterval(tm); run = 0; return bad; }, get bad() { return bad; } };
})();
const Sfx = (() => {
  let ac = null, on = store.get('mute', 0) ? false : true;
  const btn = $('#snd');
  const paint = () => btn.textContent = on ? '🔊' : '🔇';
  paint();
  btn.addEventListener('click', () => { on = !on; store.set('mute', on ? 0 : 1); paint(); if (on) blip(660, .08); });
  function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  function blip(f = 440, d = .1, type = 'sine', vol = .15, slide = 0) {
    if (!on) return; const a = ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .02);
  }
  function noise(d = .25, vol = .2, freq = 1200) {
    if (!on) return; const a = ctx(); if (!a) return;
    const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.value = vol;
    s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start();
  }
  return {
    blip, noise,
    splash: () => { noise(.22, .25, 1800); blip(900, .08, 'sine', .05, .5); },
    coin: () => { blip(880, .07, 'square', .06); setTimeout(() => blip(1320, .12, 'square', .06), 60); },
    hit: () => { blip(160, .25, 'sawtooth', .12, .4); noise(.2, .15, 400); },
    flap: () => blip(520, .09, 'triangle', .1, 1.6),
    shoot: () => noise(.06, .08, 2600),
    boom: () => { noise(.5, .35, 300); blip(90, .5, 'sine', .25, .3); },
    perfect: () => { [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => blip(f, .12, 'square', .05), i * 55)); }
  };
})();

/* =================== GAME FRAMEWORK =================== */
const gEl = $('#game'), gc = $('#gc'), g = gc.getContext('2d');
const UI = { score: $('#gScore'), best: $('#gBest'), lives: $('#gLives'), pStart: $('#pStart'), pOver: $('#pOver') };
const G = { W: 0, H: 0, d: 1, t: 0, score: 0, lives: 3, running: false, shake: 0, fx: [], fl: [], game: null, raf: 0, last: 0,
  rnd: (a, b) => a + Math.random() * (b - a),
  add(n, x, y, label) { this.score += n; if (x != null) this.float(x, y, label || '+' + n); hud(); },
  float(x, y, text, bad) { this.fl.push({ x, y, text, l: 1, bad }); },
  splash(x, y, col = '150,215,255', n = 20, sp = 6) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (1 + Math.random() * sp) * this.d;
    this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2 * this.d, l: 1, r: (1.5 + Math.random() * 3) * this.d, col }); } },
  lose() { this.lives--; this.shake = 14 * this.d; Sfx.hit(); hud(); if (navigator.vibrate) navigator.vibrate(60); if (this.lives <= 0) over(); },
  wr() { try { const b = typeof LB !== 'undefined' && LB && LB.boards && LB.boards[this.game.id]; return b && b.all && b.all.length ? +b.all[0].score || 0 : null; } catch (_) { return null; } },
  end() { over(); }
};
/* nagy számok rövidítve (idle-játékos jelölés): 1,5 M · 12,3 B (milliárd) · 4 T · 2 Qa … */
const bigNum = n => { n = Math.floor(n || 0); if (!isFinite(n)) return '∞'; if (n < 1e6) return n.toLocaleString('hu-HU');
  const k = Math.floor(Math.log10(n) / 3) - 1, m = n / 10 ** (3 * (k + 1)), num = m.toLocaleString('hu-HU', { maximumFractionDigits: m < 10 ? 2 : m < 100 ? 1 : 0 });
  const U = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'], T = ['', 'Dc', 'Vg', 'Tg', 'Qag', 'Qig', 'Sxg', 'Spg', 'Ocg', 'Nog'], F = ['', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];
  return k >= 100 ? num + ' × 10^' + 3 * (k + 1) : num + ' ' + (k < 10 ? F[k] : U[k % 10] + T[Math.floor(k / 10)]); };
function hud() {
  UI.score.textContent = (G.game.sfmt ? G.game.sfmt(G.score) : bigNum(G.score)) + (G.game.unit || ' PONT');
  UI.best.textContent = 'REKORD ' + (G.game.sfmt ? G.game.sfmt(store.get('best_' + G.game.id)) : bigNum(store.get('best_' + G.game.id))) + (G.game.unit || '');
  UI.lives.textContent = G.game.lives ? '💧'.repeat(Math.max(0, G.lives)) + '🥀'.repeat(Math.max(0, G.game.lives - G.lives)) : '';
  UI.lives.style.display = G.game.lives ? '' : 'none';
}
function gsize() { G.d = Math.min(devicePixelRatio || 1, 2); G.W = gc.width = innerWidth * G.d; G.H = gc.height = innerHeight * G.d; G.game && G.game.resize && G.game.resize(G); }
addEventListener('resize', () => { if (gEl.classList.contains('open')) gsize(); });

function openGame(game) {
  if (game.ext) return openExt(game);
  G.game = game; gEl.classList.add('open'); document.body.classList.add('locked'); gsize();
  $('#pTitle').textContent = game.name; $('#pDesc').textContent = game.desc; $('#pHow').textContent = game.how;
  $('#pCredit').hidden = !game.credit; $('#pCredit').textContent = game.credit || ''; $('#pLink').hidden = !game.link; if (game.link) { $('#pLink').href = game.link.url; $('#pLink').textContent = game.link.label; }
  $('#pSpon').hidden = !game.sponsor; $('#pSpon').textContent = game.sponsor || ''; $('#gQuit').hidden = !game.quit;
  UI.pStart.hidden = false; UI.pOver.hidden = true; G.running = false; G.score = 0; G.lives = game.lives || 0; G.fx = []; G.fl = [];
  game.init(G); hud();
  cancelAnimationFrame(G.raf); G.last = performance.now(); G.raf = requestAnimationFrame(loop);
}
G.restart = () => start();
function start() { IdoOr.start(() => { G.float(G.W / 2, G.H * .3, '⏱ IDŐMANIPULÁCIÓ – EZ A KÖR NEM SZÁMÍT', true); }); UI.pStart.hidden = true; UI.pOver.hidden = true; G.score = 0; G.win = 0; G.lives = G.game.lives || 0; G.fx = []; G.fl = []; G.t = 0; G.game.init(G); G.running = true; hud(); Sfx.blip(660, .1, 'square', .06); }
function over() {
  if (!G.running) return; G.running = false; G.overAt = performance.now(); Sfx.boom(); const cheat = IdoOr.stop();
  const id = 'best_' + G.game.id, prev = store.get(id), nb = !cheat && G.score > prev; if (nb) store.set(id, G.score);
  if (G.win && !cheat) store.set('wins_' + G.game.id, store.get('wins_' + G.game.id) + 1);
  const wr = G.game.wr ? G.wr() : null; $('#oTitle').textContent = wr != null && G.score > wr ? G.game.wr : G.game.overTitle || 'VÉGE';
  $('#oScore').textContent = (G.game.sfmt ? G.game.sfmt(G.score) : bigNum(G.score)) + (G.game.unit || '');
  $('#oRank').textContent = (G.game.ranks.filter(r => G.score >= r[0]).pop() || [0, ''])[1].toUpperCase();
  $('#oBest').textContent = (nb ? '🏆 ÚJ REKORD!' : 'Rekord: ' + (G.game.sfmt ? G.game.sfmt(prev) : bigNum(prev)) + (G.game.unit || '')) + (G.win || store.get('wins_' + G.game.id) ? ' · 🏆 ×' + store.get('wins_' + G.game.id) : '');
  if (cheat) $('#oBest').textContent = '⏱ Időmanipuláció észlelve – ez a kör nem számít';
  setTimeout(() => { UI.pOver.hidden = false; }, 450); hud();
  if (window.top !== window && G.score > 0 && !cheat && !G.game.nolb) parent.postMessage({ hgws: 'score', game: G.game.id, score: G.score, win: !!G.win }, location.origin);
  if (window.top !== window && G.score > 0 && cheat && !G.game.nolb) parent.postMessage({ hgws: 'suspect', game: G.game.id, score: G.score, why: 'ido' }, location.origin); // moderátori ellenőrzésre
}
function close() { if (G.game && G.game.leave) G.game.leave(G); if (G.running && G.score > 0) over(); /* kilépéskor is számít az addig elért pontszám */ G.running = false; cancelAnimationFrame(G.raf); gEl.classList.remove('open'); document.body.classList.remove('locked'); window.HGWS_TO_LIST?.(); }
$('#gQuit').onclick = () => { if (G.running) over(); };
// lapbezárás / elnavigálás játék közben: az addig elért pontszám rekordként megmarad, és ha lehet, felmegy a ranglistára
addEventListener('pagehide', () => { try { if (G.running && G.game && !G.game.ext && !G.game.nolb && G.score > 0 && !IdoOr.bad) { if (G.score > store.get('best_' + G.game.id)) store.set('best_' + G.game.id, G.score); if (window.top !== window) parent.postMessage({ hgws: 'score', game: G.game.id, score: G.score }, location.origin); } } catch (_) {} });
$('#pGo').onclick = start; $('#oAgain').onclick = start; $('#oExit').onclick = close; $('#gClose').onclick = close;
addEventListener('keydown', e => { if (!gEl.classList.contains('open')) return; if (e.key === 'Escape') close();
  // R: teljes újrakezdés (a rövid ügyességi játékoknál); halál után vagy a kezdőképernyőn bármelyik akciógomb indít
  if (!e.repeat && (e.key === 'r' || e.key === 'R') && G.game && ['locsolo', 'nyomas', 'anya', 'vizagyu', 'csepp', 'ugro'].includes(G.game.id)) { e.preventDefault(); return start(); }
  // anykey: a játékban minden billentyű akció (pl. Anyahajtó: minden gomb egy húzás)
  if (G.game && G.game.anykey && !['Escape', 'Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'OS'].includes(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (e.repeat) return; if (G.running) { if (G.game.down) G.game.down(G, -1, -1, true); return; } if (performance.now() - (G.overAt || 0) < 1500) return; if (!UI.pOver.hidden || !UI.pStart.hidden) return start(); return; }
  if (G.game && G.game.norep && (e.key === ' ' || e.key === 'ArrowUp') && (e.repeat || (!G.running && performance.now() - (G.overAt || 0) < 1500))) { e.preventDefault(); return; }
  if (!e.repeat && !G.running && G.game && (!UI.pOver.hidden || !UI.pStart.hidden) && [' ', 'Enter', 'ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); return start(); }
  if ((e.key === ' ' || e.key === 'ArrowUp') && G.running && G.game.down) { e.preventDefault(); G.game.down(G, G.W / 2, G.H / 2, true); } });
const P = e => [e.clientX * G.d, e.clientY * G.d];
gc.addEventListener('pointerdown', e => { if (G.running && G.game.down) G.game.down(G, ...P(e), e); });
gc.addEventListener('pointermove', e => { if (G.running && G.game.move) G.game.move(G, ...P(e), e.buttons || e.pointerType === 'touch', e); });
gc.addEventListener('pointerup', e => { if (G.running && G.game.up) G.game.up(G, ...P(e), e); });
gc.addEventListener('pointercancel', e => { if (G.running && G.game.up) G.game.up(G, ...P(e), e); });

function loop(now) {
  G.raf = requestAnimationFrame(loop);
  const dt = Math.min(.04, (now - G.last) / 1000); G.last = now;
  if (G.running) { G.t += dt; G.game.update(G, dt); }
  g.save();
  if (G.shake > .3) { g.translate((Math.random() - .5) * G.shake, (Math.random() - .5) * G.shake); G.shake *= .86; }
  G.game.draw(g, G, now / 1000);
  for (const p of G.fx) { p.x += p.vx; p.y += p.vy; p.vy += .3 * G.d; p.vx *= .98; p.l -= .025;
    g.fillStyle = `rgba(${p.col},${Math.max(0, p.l)})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill(); }
  G.fx = G.fx.filter(p => p.l > 0);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const f of G.fl) { f.y -= .9 * G.d; f.l -= .02; g.font = `700 ${22 * G.d}px Inter, sans-serif`;
    g.lineWidth = 4 * G.d; g.strokeStyle = `rgba(0,0,0,${Math.max(0, f.l) * .6})`; g.strokeText(f.text, f.x, f.y);
    g.fillStyle = f.bad ? `rgba(255,100,90,${Math.max(0, f.l)})` : `rgba(255,225,140,${Math.max(0, f.l)})`; g.fillText(f.text, f.x, f.y); }
  G.fl = G.fl.filter(f => f.l > 0);
  g.restore();
}

/* helpers for drawing */
function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function bg(top, bot) { const gr = g.createLinearGradient(0, 0, 0, G.H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(-20, -20, G.W + 40, G.H + 40); }

/* =================== GAME 1: Locsoló Mester =================== */
