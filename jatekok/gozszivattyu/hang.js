/* HGWS GŐZSZIVATTYÚ-TELEP – hang: minden a Web Audio API-val, valós időben készül (nincs hangfájl).
   Folyamatos rétegek: tűz zúgása, gőzsziszegés, biztonsági szelep, gőzsíp, csapágymorajlás.
   Ütemes hangok: kipufogó-csuffanás és szelepkattogás – a főciklus hívja a forgattyú holtpontjainál, így pontosan követik a fordulatot. */

const KULCS = 'hgws-gozszivattyu-hang';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class Hang {
  constructor() { let k = null; try { k = localStorage.getItem(KULCS); } catch (_) {} this.be = k !== '0'; this.ac = null; this.all = false; }

  /** Az első kattintásra hívandó: létrehozza a hangláncot. */
  indit() {
    if (this.ac || !this.be) { if (this.ac && this.be && !this.all && this.ac.state === 'suspended') this.ac.resume().catch(() => {}); return; }
    let ac; try { ac = this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; }
    const ki = this.ki = ac.createGain(); ki.gain.value = 0.9;
    const komp = ac.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 5; komp.attack.value = 0.004; komp.release.value = 0.2;
    ki.connect(komp).connect(ac.destination);
    // zajminták: fehér és barna
    const n = ac.sampleRate * 2, feher = this.feher = ac.createBuffer(1, n, ac.sampleRate), barna = this.barna = ac.createBuffer(1, n, ac.sampleRate);
    const f = feher.getChannelData(0), b = barna.getChannelData(0); let v = 0;
    for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; f[i] = r; v = (v + 0.02 * r) / 1.02; b[i] = v * 3.5; }
    const reteg = (buf, tipus, frek, q) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const sz = ac.createBiquadFilter(); sz.type = tipus; sz.frequency.value = frek; sz.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(sz).connect(g).connect(ki); s.start(); return { g, sz }; };
    this.tuz = reteg(barna, 'lowpass', 340, 0.5);
    this.szisz = reteg(feher, 'bandpass', 3600, 0.7);
    this.fuj = reteg(feher, 'highpass', 1700, 0.6);
    this.moraj = reteg(barna, 'bandpass', 85, 1.2);
    // a biztonsági szelep sípoló hangja és a gőzsíp három sípja
    const osz = (tipus, frek, cel) => { const o = ac.createOscillator(); o.type = tipus; o.frequency.value = frek; o.connect(cel); o.start(); return o; };
    this.fujG = ac.createGain(); this.fujG.gain.value = 0; this.fujG.connect(ki); this.fujO = osz('sawtooth', 1950, this.fujG);
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 11; lg.gain.value = 45; lfo.connect(lg).connect(this.fujO.frequency); lfo.start();
    this.sipG = ac.createGain(); this.sipG.gain.value = 0; const sipSz = ac.createBiquadFilter(); sipSz.type = 'lowpass'; sipSz.frequency.value = 2600; this.sipG.connect(sipSz).connect(ki);
    this.sipO = [1, 1.26, 1.5].map(a => { const g = ac.createGain(); g.gain.value = 0.33; g.connect(this.sipG); const o = osz('triangle', 392 * a, g); o.arany = a; return o; });
    const sz = ac.createBufferSource(); sz.buffer = feher; sz.loop = true; const szs = ac.createBiquadFilter(); szs.type = 'bandpass'; szs.frequency.value = 1100; szs.Q.value = 1.5; const szg = ac.createGain(); szg.gain.value = 0.5; sz.connect(szs).connect(szg).connect(this.sipG); sz.start();
    this.pattog = 0;
  }

  kapcsol() {
    this.be = !this.be; try { localStorage.setItem(KULCS, this.be ? '1' : '0'); } catch (_) {}
    if (this.be) { this.indit(); if (this.ac && !this.all) this.ac.resume().catch(() => {}); } else if (this.ac) this.ac.suspend().catch(() => {});
    return this.be;
  }
  /** Szünetben és háttérfülön a hang is megáll. */
  szunet(all) { this.all = all; if (!this.ac) return; if (all || !this.be) this.ac.suspend().catch(() => {}); else this.ac.resume().catch(() => {}); }

  /** A folyamatos rétegek hangereje a szimuláció mért értékeiből. */
  frissit(s, m, dt) {
    const ac = this.ac; if (!ac || !this.be || ac.state !== 'running') return;
    const t = ac.currentTime, all = (p, v, tau = 0.08) => p.setTargetAtTime(v, t, tau);
    const tuz = m.tuz * (0.35 + 0.65 * s.csapp);
    all(this.tuz.g.gain, 0.5 * tuz + (s.ajto > 0 ? 0.12 * m.tuz : 0)); all(this.tuz.sz.frequency, 220 + 420 * tuz);
    const nn = clamp(m.n / 80, 0, 1.6);
    all(this.szisz.g.gain, 0.045 * clamp(m.pa / 6, 0, 1) * (0.25 + 0.75 * Math.min(1, nn)) + 0.03 * s.kop.tom * clamp(m.p / 8, 0, 1) + (s.lefuv && m.p > 0.3 ? 0.08 : 0));
    all(this.szisz.sz.frequency, 2600 + 1800 * clamp(m.p / 9, 0, 1));
    const fuj = clamp(m.gSzelep / 2700, 0, 1.3);
    all(this.fuj.g.gain, 0.3 * fuj, 0.04); all(this.fujG.gain, 0.035 * fuj, 0.04); all(this.fujO.frequency, 1700 + 300 * clamp(m.p / 9, 0, 1.4));
    const sip = m.gSip > 1 ? clamp(m.p / 5, 0.25, 1) : 0;
    all(this.sipG.gain, 0.22 * sip, sip ? 0.05 : 0.09); for (const o of this.sipO) all(o.frequency, 392 * o.arany * (0.8 + 0.2 * clamp(m.p / 8, 0, 1.2)), 0.1);
    all(this.moraj.g.gain, 0.5 * Math.min(1.4, nn) * (0.25 + 0.75 * s.kop.csap)); all(this.moraj.sz.frequency, 60 + 50 * nn);
    // a tűz pattogása
    if ((this.pattog -= dt) <= 0) { this.pattog = 0.08 + Math.random() * 0.5 / (0.15 + tuz); if (tuz > 0.04) this.zajUt('feher', 0.012, 0.04 + 0.07 * Math.random(), 1800 + Math.random() * 3000, 2, 'bandpass'); }
  }

  /* ---------- építőelemek az egyszeri hangokhoz ---------- */
  zajUt(buf, hossz, ero, frek, q = 1, tipus = 'bandpass', frekVeg = 0, kesl = 0) {
    const ac = this.ac, t = ac.currentTime + kesl, s = ac.createBufferSource(); s.buffer = this[buf]; s.loop = true;
    const sz = ac.createBiquadFilter(); sz.type = tipus; sz.Q.value = q; sz.frequency.setValueAtTime(frek, t); if (frekVeg) sz.frequency.exponentialRampToValueAtTime(frekVeg, t + hossz);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ero, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + hossz + 0.01);
    s.connect(sz).connect(g).connect(this.ki); s.start(t, Math.random() * 1.5); s.stop(t + hossz + 0.05);
  }
  hangUt(tipus, frek, hossz, ero, frekVeg = 0, kesl = 0) {
    const ac = this.ac, t = ac.currentTime + kesl, o = ac.createOscillator(), g = ac.createGain(); o.type = tipus; o.frequency.setValueAtTime(frek, t); if (frekVeg) o.frequency.exponentialRampToValueAtTime(frekVeg, t + hossz);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ero, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + hossz);
    o.connect(g).connect(this.ki); o.start(t); o.stop(t + hossz + 0.03);
  }
  fem(frek, hossz, ero, kesl = 0) { this.hangUt('square', frek, hossz, ero * 0.4, 0, kesl); this.hangUt('triangle', frek * 1.53, hossz * 0.8, ero * 0.6, 0, kesl); this.hangUt('sine', frek * 2.76, hossz * 0.5, ero * 0.5, 0, kesl); }
  get megy() { return this.ac && this.be && this.ac.state === 'running'; }

  /** Kipufogó-csuffanás: löketenként egyszer. `ero` 0..1 (a gőz nyomásából), `hatso`: a hátsó löket kicsit mélyebb, `n`: fordulat. */
  csuff(ero, hatso, n) {
    if (!this.megy || ero < 0.02) return;
    const hossz = clamp(22 / Math.max(n, 20), 0.07, 0.34);
    this.zajUt('feher', hossz, 0.16 * ero, hatso ? 520 : 680, 0.8, 'bandpass', hatso ? 260 : 330);
    this.zajUt('barna', hossz * 0.7, 0.5 * ero, 160, 0.7, 'lowpass');
    this.hangUt('sine', hatso ? 62 : 74, 0.09, 0.12 * ero, 40);
  }
  /** Szelepmű és regulátor kattanása fordulatonként; kopott csapágynál kopogás is. */
  katt(kopas) { if (!this.megy) return; this.zajUt('feher', 0.014, 0.035, 3400, 3); if (kopas > 0.35) this.hangUt('triangle', 130, 0.05, 0.09 * kopas, 70, 0.03); }
  /** A szivattyú visszacsapó szelepe és a víz lökete. */
  lotty(ero) { if (!this.megy || ero < 0.05) return; this.zajUt('barna', 0.16, 0.35 * ero, 420, 0.8, 'lowpass', 140); this.hangUt('sine', 96, 0.05, 0.05 * ero, 60); }

  /** Egyszeri események a szimulációból és a felületről. */
  ut(nev) {
    if (!this.megy) return;
    switch (nev) {
      case 'lapat':   // ajtólánc, lapát csikordulása, a szén zuhanása
        for (let i = 0; i < 3; i++) this.fem(2100 + Math.random() * 900, 0.03, 0.03, i * 0.035);
        this.zajUt('feher', 0.22, 0.14, 700, 1.2, 'bandpass', 2600, 0.08); this.fem(880, 0.12, 0.05, 0.3); this.zajUt('barna', 0.25, 0.5, 500, 0.7, 'lowpass', 150, 0.32); break;
      case 'raz': for (let i = 0; i < 5; i++) { this.fem(520 + Math.random() * 240, 0.07, 0.07, i * 0.11); this.zajUt('feher', 0.07, 0.07, 1500, 1, 'bandpass', 700, i * 0.11 + 0.02); } break;
      case 'olaj': this.hangUt('sine', 900, 0.07, 0.05, 1500); this.hangUt('sine', 1300, 0.06, 0.04, 800, 0.1); break;
      case 'gyujt': this.zajUt('feher', 0.5, 0.12, 400, 0.6, 'bandpass', 2400); this.zajUt('barna', 0.7, 0.5, 200, 0.7, 'lowpass', 600, 0.1); break;
      case 'utes': this.fem(1180, 0.22, 0.12); this.zajUt('feher', 0.03, 0.1, 2500, 1); break;
      case 'vizutes': this.hangUt('sine', 95, 0.16, 0.5, 45); this.zajUt('barna', 0.14, 0.9, 700, 0.7, 'lowpass', 120); this.fem(310, 0.1, 0.08); break;
      case 'tores': this.zajUt('feher', 0.9, 0.5, 2400, 0.5, 'lowpass', 180); this.fem(240, 0.5, 0.16); this.fem(377, 0.35, 0.1, 0.06); this.hangUt('sine', 70, 0.5, 0.5, 30); break;
      case 'robban': this.zajUt('feher', 2.6, 1, 3000, 0.4, 'lowpass', 60); this.zajUt('barna', 3, 1.5, 400, 0.5, 'lowpass', 40); this.hangUt('sine', 55, 2, 0.9, 22); break;
      case 'csengo': for (let i = 0; i < 2; i++) for (let k = 0; k < 9; k++) { this.hangUt('sine', 1480, 0.04, 0.05, 0, i * 0.55 + k * 0.045); this.hangUt('sine', 1860, 0.04, 0.035, 0, i * 0.55 + k * 0.045 + 0.022); } break;
      case 'baj': for (let i = 0; i < 3; i++) { this.hangUt('sine', 830, 0.3, 0.09, 0, i * 0.2); this.hangUt('sine', 1245, 0.2, 0.04, 0, i * 0.2); this.hangUt('sine', 2070, 0.1, 0.02, 0, i * 0.2); } break;
      case 'jo': this.hangUt('triangle', 523, 0.18, 0.06); this.hangUt('triangle', 784, 0.3, 0.06, 0, 0.12); break;
      case 'uzen': this.zajUt('feher', 0.02, 0.04, 2200, 2); break;
      case 'penz': this.fem(1650, 0.12, 0.05); this.fem(2200, 0.16, 0.05, 0.07); break;
      case 'katt': this.zajUt('feher', 0.012, 0.03, 2800, 2); break;
      case 'siker': for (const [k, h] of [[0, 0.22], [0.3, 0.22], [0.6, 0.7]]) for (const a of [1, 1.26, 1.5]) this.hangUt('triangle', 392 * a, h, 0.07, 0, k); break;
      case 'kudarc': this.hangUt('sawtooth', 110, 1.2, 0.08, 55); this.hangUt('sine', 82, 1.4, 0.2, 41); break;
    }
  }
}
