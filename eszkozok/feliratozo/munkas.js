// HGWS Feliratozó – beszédfelismerés a böngészőben (Whisper, transformers.js), külön szálon.
// A hanganyagot 30 másodperces ablakokban dolgozza fel; minden ablak végét az utolsó teljes mondatnál vágja,
// így a felirat fokozatosan jelenik meg, és pontos a haladásjelző.
const VERZIOK = ['3.7.6', '3.7.1', '3.5.2', '3.3.3', '3.1.2'];
let T = null, pipe = null, kulcs = '', megszakit = false;

async function konyvtar() {
  if (T) return T;
  for (const v of VERZIOK) { try { T = await import(`https://cdn.jsdelivr.net/npm/@huggingface/transformers@${v}`); break; } catch (e) { console.warn(v, e); } }
  if (!T) throw new Error('A felismerő könyvtár nem töltődött be');
  T.env.allowLocalModels = false; return T;
}

self.onmessage = async e => {
  const d = e.data;
  if (d.tip === 'megszakit') { megszakit = true; return; }
  if (d.tip !== 'futtat') return;
  megszakit = false;
  try {
    const T = await konyvtar(), eszkoz = d.eszkoz === 'webgpu' ? 'webgpu' : 'wasm';
    if (!pipe || kulcs !== d.modell + eszkoz) {
      const fajlok = new Map();
      pipe = await T.pipeline('automatic-speech-recognition', d.modell, {
        device: eszkoz, dtype: eszkoz === 'webgpu' ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8',
        progress_callback: p => { if (p.status === 'progress' && p.total) { fajlok.set(p.file, [p.loaded, p.total]); let a = 0, b = 0; fajlok.forEach(([x, y]) => { a += x; b += y; }); postMessage({ tip: 'letolt', a, b }); } }
      });
      kulcs = d.modell + eszkoz;
    }
    postMessage({ tip: 'kesz-modell' });
    const SR = 16000, audio = d.audio, hossz = audio.length / SR, ABL = 30;
    let kezd = d.kezd || 0;
    while (kezd < hossz - 0.3 && !megszakit) {
      const vege = Math.min(hossz, kezd + ABL), ablak = audio.subarray(Math.floor(kezd * SR), Math.floor(vege * SR));
      const ki = await pipe(ablak, { language: d.nyelv || null, task: d.feladat || 'transcribe', return_timestamps: true });
      let reszek = (ki.chunks || []).filter(c => c.text && c.text.trim()).map(c => ({ a: c.timestamp[0], b: c.timestamp[1], t: c.text.trim() }));
      let lep = ABL;
      if (vege < hossz - 0.3 && reszek.length > 1) {   // az utolsó (valószínűleg félbevágott) mondatot a következő ablak kezdi újra
        const ut = reszek[reszek.length - 2]; if (ut.b != null && ut.b > 5) { reszek = reszek.slice(0, -1); lep = ut.b; }
      }
      reszek = reszek.map(r => ({ a: kezd + (r.a ?? 0), b: kezd + (r.b ?? Math.min(lep, (r.a ?? 0) + 4)), t: r.t }));
      kezd += Math.max(1, lep);
      postMessage({ tip: 'resz', reszek, hol: Math.min(kezd, hossz), hossz });
    }
    postMessage({ tip: 'vege', megszakitva: megszakit });
  } catch (err) { postMessage({ tip: 'hiba', uzenet: String(err?.message || err) }); }
};
