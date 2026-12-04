// HGWS Képtömörítő – külön szálon fut (OffscreenCanvas), hogy nagy képeknél se fagyjon le a lap.
// be: { id, file, tipus, minoseg, m: { mod: 'max'|'szazalek'|'eredeti', mw, mh, sz, arany } }  →  ki: { id, blob, w, h } vagy { id, hiba }
self.onmessage = async e => {
  const { id, file, tipus, minoseg, m } = e.data;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const [w, h] = celMeret(bmp.width, bmp.height, m);
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d');
    if (tipus === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
    x.imageSmoothingQuality = 'high';
    lepcsos(x, bmp, w, h);
    const blob = await c.convertToBlob({ type: tipus, quality: minoseg });
    const ow = bmp.width, oh = bmp.height; bmp.close();
    self.postMessage({ id, blob, w, h, ow, oh });
  } catch (err) { self.postMessage({ id, hiba: String(err && err.message || err) }); }
};
// erős kicsinyítésnél felezgetve méretezünk – szebb, mint egy lépésben
function lepcsos(x, bmp, w, h) {
  let src = bmp, sw = bmp.width, sh = bmp.height;
  while (sw / 2 > w && sh / 2 > h) { const nw = Math.ceil(sw / 2), nh = Math.ceil(sh / 2), t = new OffscreenCanvas(nw, nh), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(src, 0, 0, nw, nh); src = t; sw = nw; sh = nh; }
  x.drawImage(src, 0, 0, w, h);
}
// a kimenet mérete – a fő szál is ezt használja (OffscreenCanvas nélküli böngészőben)
function celMeret(ow, oh, m) {
  if (m.mod === 'szazalek') { const k = Math.max(1, m.sz) / 100; return [Math.max(1, Math.round(ow * k)), Math.max(1, Math.round(oh * k))]; }
  if (m.mod === 'max') {
    const mw = m.mw > 0 ? m.mw : Infinity, mh = m.mh > 0 ? m.mh : Infinity;
    if (!m.arany) return [Math.round(Math.min(ow, mw === Infinity ? ow : mw)), Math.round(Math.min(oh, mh === Infinity ? oh : mh))];
    const k = Math.min(1, mw / ow, mh / oh); return [Math.max(1, Math.round(ow * k)), Math.max(1, Math.round(oh * k))];
  }
  return [ow, oh];
}
