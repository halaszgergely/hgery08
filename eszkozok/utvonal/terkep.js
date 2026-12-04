// HGWS – kis csempés térkép (OpenStreetMap), külső könyvtár nélkül: húzás, görgős / csípéses / dupla kattintásos nagyítás,
// jelölők (HTML), útvonal (SVG), kattintás → koordináta. Web Mercator, egész nagyítási szintek.
const T = 256, MIN = 3, MAX = 19;
const lon2x = (lon, z) => (lon + 180) / 360 * T * 2 ** z;
const lat2y = (lat, z) => { const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T * 2 ** z; };
const x2lon = (x, z) => x / (T * 2 ** z) * 360 - 180;
const y2lat = (y, z) => { const n = Math.PI - 2 * Math.PI * y / (T * 2 ** z); return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); };

export class Terkep {
  constructor(el, { lat = 47.16, lon = 19.5, z = 7, katt } = {}) {
    this.el = el; this.lat = lat; this.lon = lon; this.z = z; this.katt = katt; this.jelolok = []; this.vonalak = [];
    el.classList.add('tk'); el.innerHTML = `<div class="tk-csempe"></div><svg class="tk-svg"></svg><div class="tk-jel"></div>
      <div class="tk-zoom"><button type="button" data-z="1" aria-label="Nagyítás">+</button><button type="button" data-z="-1" aria-label="Kicsinyítés">−</button></div>
      <div class="tk-attr">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></div>`;
    this.cs = el.querySelector('.tk-csempe'); this.svg = el.querySelector('.tk-svg'); this.jl = el.querySelector('.tk-jel'); this.imgek = new Map();
    el.querySelector('.tk-zoom').onclick = e => { const b = e.target.closest('[data-z]'); if (b) this.zoom(this.z + +b.dataset.z); };
    this.esemenyek(); new ResizeObserver(() => this.rajz()).observe(el);
  }
  get w() { return this.el.clientWidth; } get h() { return this.el.clientHeight; }
  kozepPx(z = this.z) { return [lon2x(this.lon, z), lat2y(this.lat, z)]; }
  px(lat, lon) { const [cx, cy] = this.kozepPx(); return [lon2x(lon, this.z) - cx + this.w / 2, lat2y(lat, this.z) - cy + this.h / 2]; }
  ll(x, y) { const [cx, cy] = this.kozepPx(); return [y2lat(cy - this.h / 2 + y, this.z), x2lon(cx - this.w / 2 + x, this.z)]; }
  nezet(lat, lon, z = this.z) { this.lat = lat; this.lon = ((lon + 540) % 360) - 180; this.z = Math.max(MIN, Math.min(MAX, z)); this.rajz(); }
  zoom(z, x = this.w / 2, y = this.h / 2) {   // a (x, y) képpont alatti pont helyben marad
    z = Math.max(MIN, Math.min(MAX, Math.round(z))); if (z === this.z) return;
    const [la, lo] = this.ll(x, y); this.z = z; const [nx, ny] = this.px(la, lo); const [cx, cy] = this.kozepPx();
    this.lat = y2lat(cy + ny - y, z); this.lon = x2lon(cx + nx - x, z); this.rajz();
  }
  illeszt(pontok, marg = 50) {
    if (!pontok.length) return; if (pontok.length === 1) return this.nezet(pontok[0][0], pontok[0][1], 14);
    const la = pontok.map(p => p[0]), lo = pontok.map(p => p[1]), b = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
    let z = MAX; for (; z > MIN; z--) { const dx = lon2x(b[3], z) - lon2x(b[2], z), dy = lat2y(b[0], z) - lat2y(b[1], z); if (dx <= this.w - marg * 2 && dy <= this.h - marg * 2) break; }
    this.z = z; this.lat = y2lat((lat2y(b[0], z) + lat2y(b[1], z)) / 2, z); this.lon = x2lon((lon2x(b[2], z) + lon2x(b[3], z)) / 2, z); this.rajz();
  }
  rajz() {
    const w = this.w, h = this.h; if (!w || !h) return; const z = this.z, [cx, cy] = this.kozepPx(), x0 = cx - w / 2, y0 = cy - h / 2, n = 2 ** z, kell = new Set();
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y0 + h) / T); ty++) {
      if (ty < 0 || ty >= n) continue;
      for (let tx = Math.floor(x0 / T); tx <= Math.floor((x0 + w) / T); tx++) {
        const wx = ((tx % n) + n) % n, k = `${z}/${wx}/${ty}/${tx}`; kell.add(k); let im = this.imgek.get(k);
        if (!im) { im = new Image(); im.alt = ''; im.draggable = false; im.decoding = 'async'; im.src = `https://tile.openstreetmap.org/${z}/${wx}/${ty}.png`; im.onerror = () => im.classList.add('hiba'); this.imgek.set(k, im); this.cs.appendChild(im); }
        im.style.transform = `translate(${Math.round(tx * T - x0)}px,${Math.round(ty * T - y0)}px)`;
      }
    }
    for (const [k, im] of this.imgek) if (!kell.has(k)) { im.remove(); this.imgek.delete(k); }
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.svg.innerHTML = this.vonalak.map(v => `<polyline points="${v.p.map(([la, lo]) => this.px(la, lo).map(Math.round).join(',')).join(' ')}" fill="none" stroke="${v.szin || '#2f6fe4'}" stroke-width="${v.v || 5}" stroke-linejoin="round" stroke-linecap="round" ${v.szagg ? 'stroke-dasharray="8 8"' : ''} opacity="${v.atl ?? .9}"/>`).join('');
    this.jelolok.forEach(j => { const [x, y] = this.px(j.lat, j.lon); j.el.style.transform = `translate(${x}px,${y}px)`; });
  }
  vonal(l) { this.vonalak = l; this.rajz(); }
  jelolo(lat, lon, html, { huzhato, huz, katt, cim } = {}) {
    const el = document.createElement('div'); el.className = 'tk-j'; el.innerHTML = html; if (cim) el.title = cim; this.jl.appendChild(el);
    const j = { lat, lon, el }; this.jelolok.push(j);
    if (huzhato || katt) el.addEventListener('pointerdown', e => {
      e.stopPropagation(); let mozog = false; const sx = e.clientX, sy = e.clientY; try { el.setPointerCapture(e.pointerId); } catch {}
      const mv = m => { if (!huzhato) return; if (!mozog && Math.hypot(m.clientX - sx, m.clientY - sy) < 5) return; mozog = true; const r = this.el.getBoundingClientRect(); [j.lat, j.lon] = this.ll(m.clientX - r.left, m.clientY - r.top); this.rajz(); };
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); if (mozog) huz?.(j.lat, j.lon); else katt?.(); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
    });
    this.rajz(); return j;
  }
  torolJelolok() { this.jelolok.forEach(j => j.el.remove()); this.jelolok = []; }
  esemenyek() {
    const el = this.el, p = new Map(); let huzas = null, csip = null, mozgott = false;
    el.addEventListener('pointerdown', e => {
      if (e.target.closest('.tk-zoom,.tk-attr,.tk-j')) return; el.setPointerCapture(e.pointerId); p.set(e.pointerId, [e.clientX, e.clientY]);
      if (p.size === 1) { huzas = { x: e.clientX, y: e.clientY, c: this.kozepPx() }; mozgott = false; }
      if (p.size === 2) { const [a, b] = [...p.values()]; csip = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: this.z }; huzas = null; }
    });
    el.addEventListener('pointermove', e => {
      if (!p.has(e.pointerId)) return; p.set(e.pointerId, [e.clientX, e.clientY]);
      if (csip && p.size === 2) { const [a, b] = [...p.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = this.el.getBoundingClientRect(), dz = Math.round(Math.log2(d / csip.d));
        if (csip.z + dz !== this.z) this.zoom(csip.z + dz, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); mozgott = true; return; }
      if (!huzas) return; const dx = e.clientX - huzas.x, dy = e.clientY - huzas.y; if (Math.abs(dx) + Math.abs(dy) > 4) mozgott = true;
      this.lat = y2lat(huzas.c[1] - dy, this.z); this.lon = x2lon(huzas.c[0] - dx, this.z); this.rajz();
    });
    const vege = e => { if (!p.has(e.pointerId)) return; p.delete(e.pointerId);
      if (!p.size) { if (!mozgott && huzas && e.type === 'pointerup' && this.katt) { const r = el.getBoundingClientRect(), ll = this.ll(e.clientX - r.left, e.clientY - r.top); clearTimeout(this.kt); this.kt = setTimeout(() => this.katt(...ll), 280); } huzas = null; csip = null; }
      else if (p.size === 1) { const [a] = [...p.values()]; huzas = { x: a[0], y: a[1], c: this.kozepPx() }; csip = null; } };
    el.addEventListener('pointerup', vege); el.addEventListener('pointercancel', vege);
    let gorg = 0;
    el.addEventListener('wheel', e => { e.preventDefault(); gorg += e.deltaY; if (Math.abs(gorg) < 60) return; const r = el.getBoundingClientRect(); this.zoom(this.z + (gorg < 0 ? 1 : -1), e.clientX - r.left, e.clientY - r.top); gorg = 0; }, { passive: false });
    el.addEventListener('dblclick', e => { clearTimeout(this.kt); if (e.target.closest('.tk-zoom,.tk-j')) return; const r = el.getBoundingClientRect(); this.zoom(this.z + 1, e.clientX - r.left, e.clientY - r.top); });
  }
}
