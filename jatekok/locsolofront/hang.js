// HGWS Locsolófront – hangok és zene (Web Audio, hangfájlok nélkül).
// Effektek: rétegzett oszcillátor + szűrt zaj. Zene: generatív – lassú akkordpárna, pentaton arpeggio, basszus, és ha háború van
// (támadnak minket, bomba repül), dob is. A feszültséget a játék állítja (Snd.tension(0..1)).
const KEY = 'hgws_lf_hang';
const cfg = (() => { try { return { sfx: .8, zene: .45, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_) { return { sfx: .8, zene: .45 }; } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (_) {} };
let ac = null, fxBus = null, muBus = null, comp = null, noiseBuf = null;
function ctx() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; }
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ac.destination);
    fxBus = ac.createGain(); fxBus.gain.value = cfg.sfx; fxBus.connect(comp); muBus = ac.createGain(); muBus.gain.value = cfg.zene * .5; muBus.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state === 'suspended') ac.resume(); return ac;
}
function tone(f, d, { type = 'sine', vol = .1, slide = 0, at = 0, bus, att = .005, filt } = {}) {
  const a = ctx(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); let n = o;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
  if (filt) { const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filt; o.connect(fl); n = fl; }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  n.connect(g).connect(bus || fxBus); o.start(t); o.stop(t + d + .05);
}
function noise(d, { vol = .2, type = 'lowpass', freq = 800, q = .7, at = 0, sweep = 0, bus } = {}) {
  const a = ctx(); if (!a) return; const t = a.currentTime + at, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + d); f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(bus || fxBus); s.start(t, Math.random()); s.stop(t + d + .05);
}
const on = () => cfg.sfx > 0;

/* ---------- zene ---------- */
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];   // Am – F – C – G (MIDI)
const PENTA = [57, 60, 62, 64, 67, 69, 72, 74, 76];
const mf = m => 440 * 2 ** ((m - 69) / 12);
let mus = null, tens = 0;
function musicStart() {
  if (mus || cfg.zene <= 0) return; const a = ctx(); if (!a) return;
  mus = { next: a.currentTime + .1, step: 0, bar: 0, iv: 0, pad: [] };
  const BEAT = 60 / 88 / 2;  // nyolcadok
  mus.iv = setInterval(() => {
    if (!mus || !ac) return;
    while (mus.next < ac.currentTime + .35) {
      const t0 = mus.next - ac.currentTime, st = mus.step % 16, ch = CHORDS[mus.bar % 4];
      if (st === 0) { // akkordpárna és basszus ütemenként
        for (const m of ch) for (const det of [-4, 4]) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), t = ac.currentTime + t0;
          o.type = 'sawtooth'; o.frequency.value = mf(m) * (1 + det / 1200); f.type = 'lowpass'; f.frequency.value = 700 + tens * 900; f.Q.value = .5;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.018, t + 1.2); g.gain.linearRampToValueAtTime(.014, t + BEAT * 14); g.gain.linearRampToValueAtTime(0, t + BEAT * 16 + .4);
          o.connect(f).connect(g).connect(muBus); o.start(t); o.stop(t + BEAT * 16 + .5); }
        tone(mf(ch[0] - 24), BEAT * 6, { vol: .09, bus: muBus, att: .02, filt: 300 }); }
      if (st === 8) tone(mf(ch[0] - 24 + (mus.bar % 2 ? 7 : 0)), BEAT * 6, { vol: .07, bus: muBus, att: .02, filt: 300 });
      // arpeggio: ritkább nyugalomban, sűrűbb háborúban
      if (Math.random() < .35 + tens * .4) { const m = PENTA[Math.floor(Math.random() * PENTA.length)]; tone(mf(m + (Math.random() < .2 ? 12 : 0)), .5, { type: 'triangle', vol: .035, at: t0, bus: muBus }); }
      if (tens > .35) { // dob: lábdob negyedenként, lábcin a páratlanokon, pergő a 2. és 4. negyeden
        if (st % 4 === 0) tone(110, .25, { vol: .16 * tens, slide: .35, at: t0, bus: muBus });
        if (st % 2 === 1) noise(.05, { vol: .03 * tens, type: 'highpass', freq: 7000, at: t0, bus: muBus });
        if (st === 4 || st === 12) noise(.18, { vol: .07 * tens, type: 'bandpass', freq: 1800, q: 1, at: t0, bus: muBus }); }
      mus.next += BEAT; mus.step++; if (mus.step % 16 === 0) mus.bar++;
    }
  }, 90);
}
function musicStop() { if (mus) { clearInterval(mus.iv); mus = null; } }

export const Snd = {
  get on() { return on(); }, get cfg() { return cfg; },
  set(k, v) { cfg[k] = Math.max(0, Math.min(1, v)); save(); if (ac) { fxBus.gain.value = cfg.sfx; muBus.gain.value = cfg.zene * .5; } if (k === 'zene') { if (cfg.zene > 0 && Snd.playing) musicStart(); if (cfg.zene <= 0) musicStop(); } },
  toggle() { const m = cfg.sfx > 0 || cfg.zene > 0; if (m) { cfg._s = cfg.sfx; cfg._z = cfg.zene; cfg.sfx = 0; cfg.zene = 0; musicStop(); } else { cfg.sfx = cfg._s || .8; cfg.zene = cfg._z != null ? cfg._z : .45; if (Snd.playing) musicStart(); } save(); if (ac) { fxBus.gain.value = cfg.sfx; muBus.gain.value = cfg.zene * .5; } return !m; },
  playing: false,
  music(p) { Snd.playing = p; if (p) musicStart(); else musicStop(); },
  tension(v) { tens = tens * .9 + Math.max(0, Math.min(1, v)) * .1; },
  click: () => on() && tone(880, .06, { type: 'triangle', vol: .06 }),
  build: () => { if (!on()) return; noise(.12, { vol: .12, freq: 500, type: 'bandpass' }); tone(392, .12, { type: 'square', vol: .04, filt: 1800 }); tone(587, .18, { type: 'square', vol: .04, at: .08, filt: 1800 }); },
  coin: () => { if (!on()) return; tone(988, .08, { type: 'square', vol: .035, filt: 3000 }); tone(1319, .2, { type: 'square', vol: .035, at: .07, filt: 3000 }); },
  alarm: () => { if (!on()) return; for (let i = 0; i < 2; i++) tone(620, .22, { type: 'sawtooth', vol: .05, slide: .7, at: i * .26, filt: 2200 }); },
  boom: () => { if (!on()) return; noise(1.8, { vol: .5, freq: 900, sweep: .08 }); tone(60, 1.2, { vol: .3, slide: .4 }); noise(2.5, { vol: .12, type: 'bandpass', freq: 2400, sweep: .3, at: .25 }); },
  good: () => { if (!on()) return; [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { type: 'triangle', vol: .06, at: i * .07 })); },
  splash: () => on() && noise(.4, { vol: .15, type: 'bandpass', freq: 2200, sweep: .4 }),
  launch: () => { if (!on()) return; noise(1.2, { vol: .12, type: 'bandpass', freq: 400, sweep: 6 }); tone(180, 1.1, { type: 'sawtooth', vol: .03, slide: 3, filt: 1500 }); },
  ping: () => { if (!on()) return; tone(1320, .12, { type: 'sine', vol: .07 }); tone(1760, .25, { type: 'sine', vol: .05, at: .09 }); }
};
