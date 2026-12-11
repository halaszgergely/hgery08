// Locsolóháború – a modellkészlet betöltése (modell/keszlet.bin, lásd tools/haborumodell.py). Ha nem jön le – vagy ?rajzolt mellett –, minden marad kódból rajzolva.
const VER = new URL(import.meta.url).searchParams.get('v');
export const MOD = { ok: false, lib: {}, kesz: null };
let R = null, H = null, BUF = null, D0 = 0;
/* egy háló egy képkockája háromszögenként kiterítve, lapnormálokkal: 20 bájt csúcsonként (hely 3×f32, normál 3×i8, szín 4×u8) */
function kocka(h, f) {
  const nv = h.nv, ni = h.ni, P = new Int16Array(BUF, D0 + h.o + f * nv * 6, nv * 3), co = D0 + ((h.o + h.f * nv * 6 + 3) & ~3), C = new Uint8Array(BUF, co, nv * 4), I = nv < 65536 ? new Uint16Array(BUF, co + nv * 4, ni) : new Uint32Array(BUF.slice(co + nv * 4, co + nv * 4 + ni * 4)), q = h.q;
  const out = new ArrayBuffer(ni * 20), F = new Float32Array(out), B = new Int8Array(out), U = new Uint8Array(out);
  for (let i = 0; i < ni; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a] * q, ay = P[a + 1] * q, az = P[a + 2] * q, bx = P[b] * q, by = P[b + 1] * q, bz = P[b + 2] * q, cx = P[c] * q, cy = P[c + 1] * q, cz = P[c + 2] * q;
    let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const l = 127 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    for (let k = 0; k < 3; k++) { const v = I[i + k], o = (i + k) * 5, ob = (i + k) * 20; F[o] = P[v * 3] * q; F[o + 1] = P[v * 3 + 1] * q; F[o + 2] = P[v * 3 + 2] * q; B[ob + 12] = nx; B[ob + 13] = ny; B[ob + 14] = nz; U[ob + 16] = C[v * 4]; U[ob + 17] = C[v * 4 + 1]; U[ob + 18] = C[v * 4 + 2]; U[ob + 19] = C[v * 4 + 3]; } }
  return out;
}
/* a név#kocka háló a videokártyán; csak az első használatkor épül fel */
export function halo(nev, f = 0) { const k = f ? nev + '#' + f : nev; if (!R.has(k)) { const h = H[nev]; if (!h) return null; R.mesh(k, kocka(h, f), h.ni); } return k; }
/* mozgás: { a, b, mix } – a klip két szomszédos kockája és a köztük lévő arány; faz: 0..1 a klipen belül */
export function mozgas(nev, klip, faz) { const h = H[nev], a = h && h.a && h.a[klip]; if (!a) return { a: halo(nev), b: null, mix: 0, i: 0, j: 0 }; const [s, n, loop] = a, x = (loop ? ((faz % 1) + 1) % 1 : Math.max(0, Math.min(.9999, faz))) * (loop ? n : n - 1), i = Math.floor(x), j = loop ? (i + 1) % n : Math.min(n - 1, i + 1); return { a: halo(nev, s + i), b: i === j ? null : halo(nev, s + j), mix: x - i, i: s + i, j: s + j }; }
export const adat = nev => H && H[nev];
export function betolt(renderer) {
  R = renderer; if (!R || new URLSearchParams(location.search).has('rajzolt')) return (MOD.kesz = Promise.resolve(false));
  return (MOD.kesz = fetch(new URL('./modell/keszlet.bin' + (VER ? '?v=' + VER : ''), import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(buf => {
    const n = new DataView(buf).getUint32(0, true); H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); BUF = buf; D0 = 4 + n;
    // a pályába sülő (álló) modellek háromszöglistája
    for (const nev in H) { const h = H[nev]; if (h.f > 1) continue; const k = kocka(h, 0), F = new Float32Array(k), U = new Uint8Array(k), tri = new Float32Array(h.ni * 3), col = new Uint8Array(h.ni * 4); for (let i = 0; i < h.ni; i++) { tri[i * 3] = F[i * 5]; tri[i * 3 + 1] = F[i * 5 + 1]; tri[i * 3 + 2] = F[i * 5 + 2]; col.set(U.subarray(i * 20 + 16, i * 20 + 20), i * 4); } MOD.lib[nev] = { tri, col }; }
    MOD.ok = true; return true; }).catch(e => { console.warn('Locsolóháború: a modellkészlet nem töltődött be, marad a kódból rajzolt változat.', e); return false; }));
}
