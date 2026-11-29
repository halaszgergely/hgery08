/* MÉLYNYOMÁS – hangok: minden a WebAudio-val, hangfájlok nélkül készül. */
export class Hang {
  constructor() { this.be = localStorage.getItem('hgws-melynyomas-hang') !== '0'; this.t = { ping: 0, riaszt: 0 }; }
  kapcsol() { this.be = !this.be; localStorage.setItem('hgws-melynyomas-hang', this.be ? '1' : '0'); if (this.fo) this.fo.gain.value = this.be ? .8 : 0; return this.be; }
  indit() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const ac = this.ac = new AC(), fo = this.fo = ac.createGain(), komp = ac.createDynamicsCompressor(); fo.gain.value = this.be ? .8 : 0; fo.connect(komp); komp.connect(ac.destination);
    const n = ac.sampleRate * 2, buf = this.zaj = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const hurok = (tip, f, q, g0) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const sz = ac.createBiquadFilter(); sz.type = tip; sz.frequency.value = f; sz.Q.value = q; const g = ac.createGain(); g.gain.value = g0; s.connect(sz); sz.connect(g); g.connect(fo); s.start(); return { g, sz }; };
    const osc = (tip, f, g0, lp) => { const o = ac.createOscillator(); o.type = tip; o.frequency.value = f; const g = ac.createGain(); g.gain.value = g0; if (lp) { const sz = ac.createBiquadFilter(); sz.type = 'lowpass'; sz.frequency.value = lp; o.connect(sz); sz.connect(g); } else o.connect(g); g.connect(fo); o.start(); return { o, g }; };
    this.mely = hurok('lowpass', 130, .7, .5); this.dong = osc('sine', 41, .1); this.gep = osc('sawtooth', 48, 0, 190); this.gep2 = osc('square', 24, 0, 120);
    this.viz = hurok('bandpass', 850, .6, 0); this.tuz = hurok('highpass', 2200, .5, 0); this.heg = hurok('bandpass', 3600, 4, 0);
  }
  // egyszeri hangok
  hang(tip, f0, f1, ido, ero, lp) { const ac = this.ac; if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = tip; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + ido); g.gain.setValueAtTime(ero, t); g.gain.exponentialRampToValueAtTime(.0008, t + ido);
    if (lp) { const sz = ac.createBiquadFilter(); sz.type = 'lowpass'; sz.frequency.value = lp; o.connect(sz); sz.connect(g); } else o.connect(g); g.connect(this.fo); o.start(t); o.stop(t + ido + .02); }
  zajH(tip, f, q, ido, ero) { const ac = this.ac; if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), sz = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.zaj; sz.type = tip; sz.frequency.value = f; sz.Q.value = q; g.gain.setValueAtTime(ero, t); g.gain.exponentialRampToValueAtTime(.0008, t + ido); s.connect(sz); sz.connect(g); g.connect(this.fo); s.start(t, Math.random()); s.stop(t + ido + .02); }
  katt() { this.hang('square', 900, 700, .03, .05); }
  esemeny(ev) {
    switch (ev.t) {
      case 'lek': this.zajH('lowpass', 900, .5, .35, .5); this.hang('sine', 95, 38, .4, .5); break;
      case 'hegesztve': this.hang('sine', 320, 120, .12, .25); this.zajH('bandpass', 1500, 1, .08, .15); break;
      case 'ajto': this.zajH('highpass', 2600, .5, .22, .05); break;
      case 'utkozes': this.hang('sine', 72, 28, .6, Math.min(.8, .25 + ev.e * .18)); this.zajH('lowpass', 320, .5, .5, .6); break;
      case 'loves': this.hang('sine', 170, 46, .2, .5); this.zajH('bandpass', 1300, .8, .09, .3); break;
      case 'talalat': this.hang('sine', 230, 70, .12, .3); break;
      case 'harap': case 'tamadas': this.hang('sine', 62, 32, .45, .6); this.hang('sawtooth', 190, 85, .35, .12, 500); break;
      case 'nyomas': this.hang('sawtooth', 74, 41, 1.1, .3, 300); this.hang('sawtooth', 111, 60, .9, .12, 380); break;
      case 'tuz': this.zajH('bandpass', 520, .6, .6, .3); break;
      case 'halal': this.hang('sine', 220, 55, 1.2, .25); break;
      case 'eses': this.hang('sine', 120, 48, .16, .22); this.zajH('lowpass', 420, .5, .12, .2); break;
      case 'berak': case 'felvesz': this.hang('square', 620, 880, .05, .06); break;
      case 'leny': this.hang('sine', 1500, 1480, .25, .16); setTimeout(() => this.hang('sine', 1500, 1480, .35, .16), 230); break;
      case 'szikra': this.zajH('highpass', 3200, .5, .09, .16); break;
      case 'elpusztult': this.hang('sawtooth', 120, 30, 1.0, .2, 400); break;
      case 'kuldetes': this.hang('sine', ev.bukott ? 330 : 660, ev.bukott ? 220 : 660, .2, .12); setTimeout(() => this.hang('sine', ev.bukott ? 220 : 990, ev.bukott ? 180 : 990, .35, .12), 160); break;
      case 'gyogy': this.hang('sine', 660, 660, .15, .1); setTimeout(() => this.hang('sine', 880, 880, .25, .1), 120); break;
      case 'hibas': this.hang('square', 120, 110, .16, .08); break;
      case 'becsap': this.zajH('lowpass', 500, .5, .2, .15); break;
    }
  }
  friss(J, dt, jatszik) {
    const ac = this.ac; if (!ac) return; const t = ac.currentTime, all = (p, v) => p.setTargetAtTime(v, t, .12), k = jatszik ? 1 : .35;
    const tol = Math.abs((J.tolo || 0) * J.tap('hajtomu', 'hajtomu')), m = Math.min(1, J.melyseg / 450); let be = 0; for (const b of J.lek) be += b.aram || 0; let tz = 0; for (const f of J.tuz) tz += f.m;
    all(this.mely.g.gain, (.35 + .3 * m) * k); all(this.mely.sz.frequency, 150 - 60 * m); all(this.dong.g.gain, (.06 + .07 * m) * k); all(this.gep.g.gain, tol * .1 * k); all(this.gep.o.frequency, 44 + tol * 26); all(this.gep2.g.gain, tol * .05 * k);
    all(this.viz.g.gain, Math.min(.3, be * .22) * k); all(this.tuz.g.gain, Math.min(.16, tz * .12) * k * (.6 + Math.random() * .8)); all(this.heg.g.gain, jatszik && J.em.some(e => e.el && e.munka === 1) ? .05 + Math.random() * .05 : 0);
    if (!jatszik) return;
    if (J.lek.length || J.tuz.length) { this.t.riaszt -= dt; if (this.t.riaszt <= 0) { this.t.riaszt = 1.3; this.hang('square', 640, 640, .16, .035); setTimeout(() => this.hang('square', 480, 480, .2, .035), 190); } }
    if (J.em[J.en].gep === 'navpult' && J.tap('szonar', 'navpult') > 0) { this.t.ping -= dt; if (this.t.ping <= 0) { this.t.ping = 4.5; this.hang('sine', 1180, 1150, .9, .07); } }
  }
}
