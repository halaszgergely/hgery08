/* 🔊 A Hydra hangja – külön szálon: szöveg → kiejtés (eSpeak NG, magyar) → hang (Piper-modell, onnxruntime-web).
   Üzenetek be: { tipus:'tolt', nev } · { tipus:'mond', id, nev, text, hossz } · { tipus:'eldob', eddig }
   ki: { tipus:'prog', p } · { tipus:'kesz' } · { tipus:'hang', id, pcm, rate } · { tipus:'hiba', id, uzenet } */
const V = new URL(import.meta.url).search, ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/', TAR = 'hgws-hydra-hang';
const MODELL = n => `https://huggingface.co/rhasspy/piper-voices/resolve/main/hu/hu_HU/${n}/medium/hu_HU-${n}-medium.onnx`;
let ort = null, kiejto = null, jelek = null, ses = null, sesNev = '', kiSor = [], eldob = 0, sor = Promise.resolve();
async function letolt(url) {
  const c = await caches.open(TAR).catch(() => null), van = await c?.match(url).catch(() => null); if (van) return van.arrayBuffer();
  const r = await fetch(url); if (!r.ok) throw new Error('letöltés: ' + r.status);
  const ossz = +r.headers.get('content-length') || 63149196, o = r.body.getReader(), db = []; let n = 0, elozo = 0;
  for (;;) { const { done, value } = await o.read(); if (done) break; db.push(value); n += value.length; if (n - elozo > 5e5) { elozo = n; postMessage({ tipus: 'prog', p: Math.min(.99, n / ossz) }); } }
  const b = new Uint8Array(n); let k = 0; for (const x of db) { b.set(x, k); k += x.length; }
  try { await c?.put(url, new Response(b, { headers: { 'Content-Type': 'application/octet-stream' } })); } catch (e) { console.warn('hang tár:', e); }
  return b.buffer;
}
async function tolt(nev) {
  if (ses && sesNev === nev) return;
  if (!ort) { ort = await import(ORT + 'ort.wasm.min.mjs'); ort.env.wasm.wasmPaths = ORT; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) >> 1)) : 1; }
  jelek ||= await (await fetch(new URL('hang/jelek.json' + V, import.meta.url))).json();
  if (!kiejto) { const { default: f } = await import('./hang/kiejto.js?v=202612280321' + V), be = await Promise.all(['wasm', 'data'].map(async x => (await fetch(new URL(`hang/kiejto.${x}` + V, import.meta.url))).arrayBuffer()));
    kiejto = () => f({ noInitialRun: true, print: s => kiSor.push(s), printErr: s => { if (!/en_dict/.test(s)) console.warn('kiejtő:', s); }, locateFile: u => u, wasmBinary: be[0].slice(0), getPreloadedPackage: () => be[1].slice(0) }); }
  const b = await letolt(MODELL(nev)); try { await ses?.release?.(); } catch (_) {}
  ses = null; ses = await ort.InferenceSession.create(b, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }); sesNev = nev;
}
async function jelsor(text, nev) {
  const m = await kiejto(); kiSor = []; m.callMain(['-l', 'hu', '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']);
  const T = jelek[nev], id = [T['^'], T._]; for (const s of kiSor) { let j; try { j = JSON.parse(s); } catch (_) { continue; } for (const p of j.phonemes || []) if (T[p] != null) id.push(T[p], T._); } id.push(T.$); return id;
}
async function mond({ id, nev, text, hossz = 1 }) {
  if (id <= eldob) return; await tolt(nev); postMessage({ tipus: 'kesz' }); if (id <= eldob) return;
  const j = await jelsor(text, nev); if (j.length < 5) return postMessage({ tipus: 'hang', id, pcm: new Float32Array(0), rate: 22050 });
  const ki = await ses.run({ input: new ort.Tensor('int64', BigInt64Array.from(j, BigInt), [1, j.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(j.length)), [1]), scales: new ort.Tensor('float32', Float32Array.of(.6, hossz, .75), [3]) });
  const pcm = Float32Array.from(ki.output.data); let cs = 0; for (const x of pcm) if (Math.abs(x) > cs) cs = Math.abs(x); if (cs > .01) for (let i = 0, k = .85 / cs; i < pcm.length; i++) pcm[i] *= k;
  postMessage({ tipus: 'hang', id, pcm, rate: 22050 }, [pcm.buffer]);
}
onmessage = ({ data: d }) => {
  if (d.tipus === 'eldob') { eldob = Math.max(eldob, d.eddig); return; }
  sor = sor.then(() => d.tipus === 'tolt' ? tolt(d.nev).then(() => postMessage({ tipus: 'kesz' })) : mond(d)).catch(e => { console.warn('Hydra hang:', e); postMessage({ tipus: 'hiba', id: d.id, uzenet: String(e?.message || e).slice(0, 160) }); });
};
