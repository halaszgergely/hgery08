/* HGWS RALLY – hang: motor (fordulatszám szerint), gördülés és csúszás zaja, turbó, ütközés, visszaszámlálás, a navigátor felolvasott itinere. */
let ac = null, ki = null, motor = null, zaj = null, be = true, beszed = true, hangHu = null;
const szorit = (v, a, b) => v < a ? a : v > b ? b : v;
function zajPuffer(mp) { const b = ac.createBuffer(1, ac.sampleRate * mp, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
export function hangBe(v) { be = v; if (ki) ki.gain.value = v ? .8 : 0; if (!v && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); }
export function beszedBe(v) { beszed = v; }
export function hangIndit() { if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; } const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; try { ac = new AC(); } catch (_) { return; }
  ki = ac.createGain(); ki.gain.value = be ? .8 : 0; const komp = ac.createDynamicsCompressor(); ki.connect(komp); komp.connect(ac.destination);
  /* motor: két fűrészjel és egy négyszög egy aluláteresztőn át; a gáz nyitja a szűrőt */
  const sz = ac.createBiquadFilter(); sz.type = 'lowpass'; sz.frequency.value = 600; sz.Q.value = 1.2; const g = ac.createGain(); g.gain.value = 0; sz.connect(g); g.connect(ki);
  const o = [['sawtooth', 1, .5], ['sawtooth', .5, .45], ['square', 1.5, .12]].map(([t, k, e]) => { const os = ac.createOscillator(), og = ac.createGain(); os.type = t; og.gain.value = e; os.connect(og); og.connect(sz); os.start(); return { os, k }; });
  const tu = ac.createOscillator(), tg = ac.createGain(); tu.type = 'sine'; tg.gain.value = 0; tu.connect(tg); tg.connect(ki); tu.start(); motor = { o, sz, g, tu, tg };
  /* gördülés (laza talajon erősebb) és gumicsikorgás: közös zajforrás két szűrővel */
  const src = ac.createBufferSource(); src.buffer = zajPuffer(2); src.loop = true; const gf = ac.createBiquadFilter(); gf.type = 'bandpass'; gf.frequency.value = 420; gf.Q.value = .5; const gg = ac.createGain(); gg.gain.value = 0; src.connect(gf); gf.connect(gg); gg.connect(ki);
  const cf = ac.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 1900; cf.Q.value = 3; const cg = ac.createGain(); cg.gain.value = 0; src.connect(cf); cf.connect(cg); cg.connect(ki); src.start(); zaj = { gg, cg, gf };
  if (typeof speechSynthesis !== 'undefined') { const keres = () => { hangHu = speechSynthesis.getVoices().find(v => /^hu/i.test(v.lang)) || null; }; keres(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', keres); } }
/* képkockánként: c a saját autó állapota (null = csend) */
export function hangFrissit(c, gaz) { if (!ac || !motor) return; const t = ac.currentTime; if (!c) { motor.g.gain.setTargetAtTime(0, t, .08); motor.tg.gain.setTargetAtTime(0, t, .05); zaj.gg.gain.setTargetAtTime(0, t, .08); zaj.cg.gain.setTargetAtTime(0, t, .05); return; }
  const A = c.A, f = c.ford / 60 * (A.id === 'kvattro' ? 2.5 : A.id === 'trabo' ? 2 : 2) * (A.id === 'trabo' ? 1.35 : 1); for (const x of motor.o) x.os.frequency.setTargetAtTime(f * x.k, t, .03);
  motor.sz.frequency.setTargetAtTime(380 + gaz * 2300 + c.ford * .12, t, .05); motor.g.gain.setTargetAtTime(.1 + gaz * .16, t, .05);
  motor.tu.frequency.setTargetAtTime(2400 + c.toltes * 4200, t, .08); motor.tg.gain.setTargetAtTime(A.turbo ? c.toltes * gaz * .022 : 0, t, .08);
  const laza = c.felulet && c.felulet.por > 0, seb = c.seb || 0; zaj.gf.frequency.setTargetAtTime(laza ? 380 : 700, t, .1); zaj.gg.gain.setTargetAtTime(c.lev ? 0 : szorit(seb / 45, 0, 1) * (laza ? .5 : .16) + (laza ? szorit(c.csuszas * 1.2, 0, .3) : 0), t, .06);
  zaj.cg.gain.setTargetAtTime(!laza && !c.lev ? szorit((c.csuszas - .13) * 2.2 + c.porges * .3, 0, .34) * szorit(seb / 8, 0, 1) : 0, t, .05); }
function puff(mp, frek, ero, tipus = 'lowpass') { if (!ac || !be) return; const s = ac.createBufferSource(); s.buffer = zajPuffer(mp); const f = ac.createBiquadFilter(); f.type = tipus; f.frequency.value = frek; const g = ac.createGain(); g.gain.setValueAtTime(ero, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + mp); s.connect(f); f.connect(g); g.connect(ki); s.start(); }
export const utes = ero => puff(.3, 260, szorit(ero, .1, 1) * .9);
export const lefuj = () => puff(.22, 3200, .16, 'highpass');
export function csipog(magas) { if (!ac || !be) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = magas ? 1320 : 660; g.gain.setValueAtTime(.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + (magas ? .7 : .22)); o.connect(g); g.connect(ki); o.start(); o.stop(ac.currentTime + (magas ? .7 : .24)); }
export function mond(szoveg) { if (!beszed || !be || typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return; try { if (speechSynthesis.pending) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(szoveg); u.lang = 'hu-HU'; if (hangHu) u.voice = hangHu; u.rate = 1.35; u.volume = .9; speechSynthesis.speak(u); } catch (_) {} }
