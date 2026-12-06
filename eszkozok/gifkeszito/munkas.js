// HGWS GIF-készítő – munkás szál: palettát számol és képkockánként kódol, hogy a felület ne akadjon meg.
// Üzenetek: {t:'kezd', w, h, szinek, dither, loop} → {t:'kesz-kezd'}
//           {t:'kocka', rgba:ArrayBuffer, kes} → {t:'ok'}      {t:'vege'} → {t:'gif', blob}
import { GifIro } from './gif.js?v=202612061408';
let iro = null;
onmessage = e => {
  const m = e.data;
  try {
    if (m.t === 'kezd') { iro = new GifIro(m.w, m.h, { szinek: m.szinek, loop: m.loop, dither: m.dither }); postMessage({ t: 'kesz-kezd' }); }
    else if (m.t === 'kocka') { iro.kocka(new Uint8ClampedArray(m.rgba), m.kes); postMessage({ t: 'ok' }); }
    else if (m.t === 'vege') { const blob = new Blob(iro.vege(), { type: 'image/gif' }); iro = null; postMessage({ t: 'gif', blob }); }
  } catch (err) { postMessage({ t: 'hiba', uzenet: String(err && err.message || err) }); }
};
