// HGWS GIF-készítő – munkás szál: palettát számol és képkockánként kódol, hogy a felület ne akadjon meg.
// Üzenetek: {t:'kezd', w, h, mintak:[ArrayBuffer], szinek, dither, loop} → {t:'kesz-kezd'}
//           {t:'kocka', rgba:ArrayBuffer, kes} → {t:'ok'}      {t:'vege'} → {t:'gif', blob}
import { paletta, GifIro } from './gif.js?v=202612032313';
let iro = null;
onmessage = e => {
  const m = e.data;
  try {
    if (m.t === 'kezd') { const pal = paletta(m.mintak.map(b => new Uint8ClampedArray(b)), Math.min(255, m.szinek)); iro = new GifIro(m.w, m.h, pal, { loop: m.loop, dither: m.dither }); postMessage({ t: 'kesz-kezd' }); }
    else if (m.t === 'kocka') { iro.kocka(new Uint8ClampedArray(m.rgba), m.kes); postMessage({ t: 'ok' }); }
    else if (m.t === 'vege') { const blob = new Blob(iro.vege(), { type: 'image/gif' }); iro = null; postMessage({ t: 'gif', blob }); }
  } catch (err) { postMessage({ t: 'hiba', uzenet: String(err && err.message || err) }); }
};
