/* Felületi textúrák a térképhez (assets/terkep, a tools/terkepgep/felulet.py készíti): 12 csempézhető felület és 16 homlokzat-cella, tömbtextúraként.
   A shaderek az alapszínnel szorozzák őket, így a házak, utak, mezők színe változatos marad. Hiba esetén null: marad a rajzolt felület. */
import * as THREE from 'three';
export const FEL = { aszfalt: 0, jarda: 1, fu: 2, fold: 3, vakolat: 4, beton: 5, tegla: 6, cserep: 7, trapez: 8, kavics: 9, avar: 10, bitumen: 11 };
const kep = async u => { const i = new Image(); i.src = new URL('../assets/terkep/' + u, import.meta.url).href; await i.decode(); return i; };
export async function toltFelulet(renderer, kicsi) { try {
    const [a, b, m] = await Promise.all([kep('felulet.jpg'), kep('homlokzat.jpg'), kep('homlokzat_m.png')]), S = kicsi ? 256 : 512;
    const szelet = (img, nx, ny, alfa) => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), D = new Uint8Array(S * S * 4 * nx * ny), w = img.width / nx, h = img.height / ny; x.imageSmoothingQuality = 'high';
      for (let i = 0; i < nx * ny; i++) { x.drawImage(img, i % nx * w, (i / nx | 0) * h, w, h, 0, 0, S, S); D.set(x.getImageData(0, 0, S, S).data, i * S * S * 4);
        if (alfa) { const aw = alfa.width / nx, ah = alfa.height / ny; x.drawImage(alfa, i % nx * aw, (i / nx | 0) * ah, aw, ah, 0, 0, S, S); const q = x.getImageData(0, 0, S, S).data, o = i * S * S * 4; for (let k = 0; k < q.length; k += 4) D[o + k + 3] = q[k]; } }
      const t = new THREE.DataArrayTexture(D, S, S, nx * ny); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(kicsi ? 2 : 8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
    return { fel: { value: szelet(a, 4, 3) }, hom: { value: szelet(b, 4, 4, m) }, kepek: { fel: a } }; } catch (e) { console.warn('Vízfuvar: a felületi textúrák nem töltődtek be:', e); return null; } }
