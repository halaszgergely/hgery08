/* HGWS GŐZSZIVATTYÚ-TELEP – a gépház rajza (canvas 2D): előre megrajzolt háttér, mozgó gépészet, műszerek, részecskék, fények.
   A jelenet logikai mérete 1760×900; a vászonhoz arányosan igazodik, a fal és a padló a széleken túl is folytatódik. */
import { napszak, KAZAN_T, GEP_T } from './adat.js?v=202612092153';

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { const a = Array.isArray(r) ? r : [r, r, r, r], [tl, tr, br, bl] = a.length === 4 ? a : [a[0], a[0], a[0], a[0]]; this.moveTo(x + tl, y); this.lineTo(x + w - tr, y); this.quadraticCurveTo(x + w, y, x + w, y + tr); this.lineTo(x + w, y + h - br); this.quadraticCurveTo(x + w, y + h, x + w - br, y + h); this.lineTo(x + bl, y + h); this.quadraticCurveTo(x, y + h, x, y + h - bl); this.lineTo(x, y + tl); this.quadraticCurveTo(x, y, x + tl, y); this.closePath(); };

const SZ = 1760, MG = 830, PADLO = 668, TAU = Math.PI * 2, DX = 1080, DY = 520;     // a további gépsorok eltolása: egymás mellett (DX) vagy egymás alatt, alsó csarnokban (DY)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hu = (v, t = 0) => v.toLocaleString('hu-HU', { minimumFractionDigits: t, maximumFractionDigits: t });
const veletlen = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* A gépészet helyei a jelenetben. */
const KZ = { x: 405, y: 470, r: 150, bal: 170, jobb: 640, teto: 300 };
const GEP = { y: 520, fx: 1290, fr: 215, kar: 62, hajto: 250, szRud: 215 };
const MUSZER = [
  { id: 'mano', x: 918, n: 'KAZÁNNYOMÁS', e: 'bar', max: 14, nagy: 2, kis: 0.5, piros: [9, 14] },
  { id: 'ho', x: 1044, n: 'HŐMÉRSÉKLET', e: '°C', max: 220, nagy: 40, kis: 10 },
  { id: 'ford', x: 1170, n: 'FORDULAT', e: '1/perc', max: 140, nagy: 20, kis: 5, zold: [50, 100], piros: [110, 140] },
  { id: 'torony', x: 1296, n: 'VÍZTORONY', e: '%', max: 100, nagy: 20, kis: 5, piros: [0, 10] }
];
const MY = 152, MR = 52;
/* Kezelőszervek: x, y középpont, w, h fél méret; tip: 'huz' (húzható), 'katt', 'tart' (nyomva tartva működik). */
export const HELY = {
  ajto: { x: 405, y: 542, w: 86, h: 50, tip: 'katt', n: 'TŰZTÉRAJTÓ' },
  gyujtos: { x: 606, y: 640, w: 34, h: 30, tip: 'katt', n: 'GYÚJTÓS' },
  csapp: { x: 120, y: 385, w: 40, h: 110, tip: 'huz', y0: 470, y1: 300, n: 'HUZAT' },
  tap: { x: 560, y: 418, w: 40, h: 40, tip: 'huz', n: 'TÁPVÍZ' },
  goz: { x: 800, y: 300, w: 50, h: 50, tip: 'huz', n: 'FŐGŐZSZELEP' },
  lefuv: { x: 222, y: 606, w: 36, h: 32, tip: 'katt', n: 'LEFÚVATÓ' },
  raz: { x: 548, y: 598, w: 38, h: 34, tip: 'katt', n: 'ROSTÉLYRÁZÓ' },
  szelep: { x: 385, y: 252, w: 62, h: 34, tip: 'katt', n: 'BIZTONSÁGI SZELEP' },
  sip: { x: 286, y: 318, w: 26, h: 34, tip: 'tart', n: 'GŐZSÍP' },
  olaj: { x: 985, y: 626, w: 32, h: 34, tip: 'katt', n: 'OLAJOZÓ' },
  reg: { x: 968, y: 372, w: 60, h: 76, tip: 'huz', n: 'REGULÁTOR · RUGÓ' },
  regFek: { x: 1004, y: 482, w: 14, h: 20, tip: 'huz', n: 'OLAJFÉK' },
  regErz: { x: 876, y: 368, w: 24, h: 24, tip: 'huz', n: 'CSÚSZÓSÚLY' },
  tapSzint: { x: 214, y: 396, w: 22, h: 14, tip: 'huz', n: 'ÚSZÓ ELLENSÚLYA' },
  huzCel: { x: 200, y: 352, w: 32, h: 12, tip: 'huz', n: 'NYOMÁSSÚLY' }
};
const FOKNEV = ['NAGYNYOMÁS', 'KÖZÉPNYOMÁS', 'KISNYOMÁS'];
/** A henger fél magassága: a későbbi expanziós fokozatok hengere nagyobb. */
const hmOf = (f, fok = 0) => (f.henger ? 82 : 68) + [0, 12, 24][fok];
const MUTATO = { mano: [MUSZER[0].x, MY, 62], ford: [MUSZER[2].x, MY, 62], torony: [MUSZER[3].x, MY, 62] };

/** A nappali fény erőssége 0..1 az óra szerint. */
export const napfeny = o => clamp(o < 12 ? (o - 4.6) / 2.6 : (20.4 - o) / 2.8, 0, 1);
function egSzin(o) {
  const n = napfeny(o), alk = 1 - Math.abs(n - 0.35) / 0.35;          // pirkadat és alkony
  const k = (a, b) => Math.round(lerp(a, b, n));
  let r = k(8, 120), g = k(12, 170), b = k(30, 214);
  if (alk > 0) { r = Math.round(lerp(r, 232, alk * 0.75)); g = Math.round(lerp(g, 128, alk * 0.6)); b = Math.round(lerp(b, 92, alk * 0.5)); }
  return [r, g, b];
}

export class Rajz {
  constructor(cv) {
    this.cv = cv; this.c = cv.getContext('2d', { alpha: false });
    this.hatter = document.createElement('canvas'); this.feny = document.createElement('canvas');
    this.resz = []; this.sima = {}; this.ido = 0; this.razas = 0; this.fejlJel = ''; this.gepN = 1; this.emN = 1; this.kazN = 1; this.SZ = SZ; this.MGt = MG; this.alatt = false; this.faz = [];
    this.logo = new Image(); this.logo.onload = () => { this.kell = true; }; this.logo.src = '../../img/logo.webp';
    // puha folt a gőzhöz és a füsthöz
    const p = this.folt = document.createElement('canvas'); p.width = p.height = 64; const g = p.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.meretez();
  }

  meretez() {
    const cv = this.cv, w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, dpr = Math.min(window.devicePixelRatio || 1, w * h > 1.6e6 ? 1.25 : 2);
    this.W = w; this.H = h; this.dpr = dpr; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    // több gépsornál az az elrendezés nyer, amelyik nagyobb képet ad: egymás mellett vagy egymás alatt
    // a többszintes kazán mindig emeletekre bontja a gépházat
    const N = this.gepN, E = this.emN, skSor = Math.min(w / (SZ + DX * (N - 1)), h / MG), skAlatt = Math.min(w / SZ, h / (MG + DY * (E - 1)));
    this.alatt = this.kazN > 1 || N > 1 && skAlatt > skSor; this.SZ = this.alatt ? SZ : SZ + DX * (N - 1); this.MGt = this.alatt ? MG + DY * (E - 1) : MG;
    const sk = this.sk = Math.min(w / this.SZ, h / this.MGt);
    this.ox = (w - this.SZ * sk) / 2; this.oy = (h - this.MGt * sk) * 0.8;
    this.hatter.width = cv.width; this.hatter.height = cv.height;
    this.feny.width = Math.max(2, Math.ceil(w / 5)); this.feny.height = Math.max(2, Math.ceil(h / 5));
    this.kell = true;
  }
  /** Vászonpont → jelenetpont. */
  logikai(px, py) { return { x: (px - this.ox) / this.sk, y: (py - this.oy) / this.sk }; }
  /** Melyik kezelőszerv van a mutató alatt (érintésnél nagyobb tűréssel)? */
  talal(px, py, van = () => true) {
    const { x, y } = this.logikai(px, py), tures = Math.max(0, 24 / this.sk - 30); let jo = null, jd = 1e9;
    for (const id in HELY) { const h = HELY[id]; if (!van(id)) continue; const dx = Math.max(0, Math.abs(x - h.x) - h.w), dy = Math.max(0, Math.abs(y - h.y) - h.h), d = Math.hypot(dx, dy); if (d <= tures && d < jd) { jd = d; jo = id; } }
    return jo;
  }

  /* ================= építőelemek ================= */
  vas(g, x, y, w, h, r = 4, vil = 0) {
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, vil ? '#4a5058' : '#3a3f46'); gr.addColorStop(0.25, vil ? '#33383f' : '#272b31'); gr.addColorStop(1, '#131519');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(x + r, y + 1.5); g.lineTo(x + w - r, y + 1.5); g.stroke();
  }
  /** Henger alakú cső vagy rúd: vízszintes (v=0) vagy függőleges (v=1). */
  cso(g, x, y, w, h, v, szin = 'rez') {
    const s = { rez: ['#5c2c14', '#b9673a', '#f0b089', '#a85a30', '#4a2210'], sarga: ['#6b4e16', '#c79d42', '#f6e09a', '#b98c34', '#59400f'], acel: ['#3c4046', '#8a9099', '#e3e7ec', '#7b818a', '#2e3136'], vas: ['#101215', '#2c3036', '#555b63', '#262a2f', '#0c0d10'], piros: ['#4a0f0c', '#a3261d', '#e0584a', '#8f1f18', '#3a0b09'] }[szin];
    const gr = v ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
    [0, 0.22, 0.4, 0.7, 1].forEach((p, i) => gr.addColorStop(p, s[i])); g.fillStyle = gr; g.fillRect(x, y, w, h);
  }
  karima(g, x, y, w, h, v) { this.cso(g, v ? x - 5 : x, v ? y : y - 5, v ? w + 10 : w, v ? h : h + 10, v, 'vas'); }
  szegecs(g, x, y, r = 3) { g.fillStyle = '#0d0e11'; g.beginPath(); g.arc(x + 0.8, y + 1, r, 0, TAU); g.fill(); g.fillStyle = '#4a5058'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, TAU); g.fill(); }
  tabla(g, x, y, sz, m = 11) {
    g.font = `600 ${m}px Georgia,"Times New Roman",serif`; const w = g.measureText(sz).width + 16, h = m + 9;
    const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); gr.addColorStop(0, '#d9b65c'); gr.addColorStop(0.5, '#b58d36'); gr.addColorStop(1, '#7c5c1c');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 2.5); g.fill(); g.strokeStyle = '#3e2c0a'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#2a1c05'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sz, x, y + 0.5);
    g.fillStyle = '#4a360e'; g.beginPath(); g.arc(x - w / 2 + 4, y, 1.2, 0, TAU); g.arc(x + w / 2 - 4, y, 1.2, 0, TAU); g.fill();
  }
  tegla(g, x0, y0, x1, y1, szinek, fuga, tw = 66, th = 27, mag = 0) {
    g.fillStyle = fuga; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const s0 = Math.floor(y0 / th), s1 = Math.ceil(y1 / th);
    for (let s = s0; s < s1; s++) {
      const el = (s & 1) * tw / 2, o0 = Math.floor((x0 - el) / tw), o1 = Math.ceil((x1 - el) / tw);
      for (let o = o0; o < o1; o++) {
        const v = veletlen(s * 91 + o * 17 + mag), bx = Math.max(x0, o * tw + el + 1.5), by = Math.max(y0, s * th + 1.5), ex = Math.min(x1, (o + 1) * tw + el - 1.5), ey = Math.min(y1, (s + 1) * th - 1.5);
        if (ex <= bx || ey <= by) continue;
        g.fillStyle = szinek[Math.floor(v * szinek.length)]; g.fillRect(bx, by, ex - bx, ey - by);
        g.fillStyle = `rgba(0,0,0,${0.05 + 0.18 * veletlen(v * 999)})`; g.fillRect(bx, by, ex - bx, ey - by);
        g.fillStyle = 'rgba(255,220,180,.05)'; g.fillRect(bx, by, ex - bx, 2);
      }
    }
  }
  kerek(g, x, y, r, szog, szin, kullo = 5) {
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(3, 4, r + 2, 0, TAU); g.fill();
    g.rotate(szog); g.lineCap = 'round';
    const [s, v, f] = szin === 'piros' ? ['#5a1410', '#b02a20', '#e56a5c'] : ['#6a4d15', '#c39a40', '#f3dc92'];
    g.strokeStyle = s; g.lineWidth = r * 0.16; for (let i = 0; i < kullo; i++) { const a = i * TAU / kullo; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); g.stroke(); }
    g.strokeStyle = s; g.lineWidth = r * 0.26; g.beginPath(); g.arc(0, 0, r * 0.88, 0, TAU); g.stroke();
    g.strokeStyle = v; g.lineWidth = r * 0.17; g.beginPath(); g.arc(0, 0, r * 0.88, 0, TAU); g.stroke();
    g.rotate(-szog); g.strokeStyle = f; g.lineWidth = r * 0.06; g.beginPath(); g.arc(0, 0, r * 0.9, -2.4, -1.1); g.stroke();
    g.fillStyle = s; g.beginPath(); g.arc(0, 0, r * 0.24, 0, TAU); g.fill(); g.fillStyle = v; g.beginPath(); g.arc(0, 0, r * 0.15, 0, TAU); g.fill();
    g.restore();
  }

  /* ================= álló háttér ================= */
  hatterRajz(sim) {
    const g = this.hatter.getContext('2d'), sk = this.sk * this.dpr, f = sim ? sim.s.fejl : {};
    g.setTransform(sk, 0, 0, sk, this.ox * this.dpr, this.oy * this.dpr);
    const bal = -this.ox / this.sk - 2, jobb = (this.W - this.ox) / this.sk + 2, fent = -this.oy / this.sk - 2, lent = (this.H - this.oy) / this.sk + 2;
    // fal
    this.tegla(g, bal, fent, jobb, PADLO, ['#4d2b22', '#56312a', '#44251f', '#5c372b', '#4a2c26', '#3f221d'], '#1c1310');
    let gr = g.createLinearGradient(0, fent, 0, PADLO); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(0.25, 'rgba(0,0,0,.12)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = gr; g.fillRect(bal, fent, jobb - bal, PADLO - fent);
    g.fillStyle = 'rgba(14,12,12,.55)'; g.fillRect(bal, 596, jobb - bal, PADLO - 596);                      // kátrányozott lábazat
    g.fillStyle = '#1a1512'; g.fillRect(bal, 592, jobb - bal, 5);
    // tetőgerenda
    this.vas(g, bal, fent + 2, jobb - bal, 24, 0); for (let x = Math.ceil(bal / 110) * 110; x < jobb; x += 110) this.szegecs(g, x, fent + 14, 3.5);
    if (fent < -70) {                                                                      // magas csarnok: rácsos tetőtartó
      this.vas(g, bal, -22, jobb - bal, 16, 0); g.strokeStyle = '#1b1e22'; g.lineWidth = 9; g.lineCap = 'round';
      for (let x = Math.floor(bal / 220) * 220; x < jobb; x += 220) { g.beginPath(); g.moveTo(x, -14); g.lineTo(x + 110, fent + 16); g.lineTo(x + 220, -14); g.stroke(); this.szegecs(g, x, -14, 4); this.szegecs(g, x + 110, fent + 16, 4); }
      g.lineCap = 'butt';
    }
    // padló: kőlapok
    g.fillStyle = '#14110f'; g.fillRect(bal, PADLO, jobb - bal, lent - PADLO);
    for (let s = 0; PADLO + s * 46 < lent; s++) for (let o = Math.floor(bal / 120) - 1; o * 120 < jobb; o++) {
      const x = o * 120 + (s & 1) * 60, y = PADLO + s * 46, v = veletlen(s * 31 + o * 7); g.fillStyle = ['#2c2723', '#332d28', '#27221f', '#2f2a26'][Math.floor(v * 4)]; g.fillRect(x + 1.5, y + 1.5, 117, 43);
      g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(x + 1.5, y + 1.5, 117, 2);
    }
    gr = g.createLinearGradient(0, PADLO, 0, PADLO + 40); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(bal, PADLO, jobb - bal, 40);

    /* --- HGWS-tábla --- */
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(274, 126, 70, 0, TAU); g.fill();
    gr = g.createRadialGradient(255, 100, 6, 270, 120, 72); gr.addColorStop(0, '#2c3138'); gr.addColorStop(1, '#101216'); g.fillStyle = gr; g.beginPath(); g.arc(270, 120, 68, 0, TAU); g.fill();
    g.strokeStyle = '#b58d36'; g.lineWidth = 4; g.beginPath(); g.arc(270, 120, 66, 0, TAU); g.stroke(); g.strokeStyle = '#6b4e16'; g.lineWidth = 1.5; g.beginPath(); g.arc(270, 120, 61, 0, TAU); g.stroke();
    for (let i = 0; i < 8; i++) this.szegecs(g, 270 + Math.cos(i * TAU / 8 + 0.39) * 66, 120 + Math.sin(i * TAU / 8 + 0.39) * 66, 2.6);
    if (this.logo.complete && this.logo.naturalWidth) g.drawImage(this.logo, 270 - 56, 120 - 56, 112, 112);
    else { g.fillStyle = '#e8b656'; g.font = '700 30px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HGWS', 270, 121); }

    /* --- műszerfal --- */
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(856, 66, 512, 190);
    gr = g.createLinearGradient(0, 58, 0, 250); gr.addColorStop(0, '#3a281a'); gr.addColorStop(1, '#22160d'); g.fillStyle = gr; g.beginPath(); g.roundRect(850, 58, 512, 192, 5); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; for (let y = 74; y < 250; y += 17) { g.beginPath(); g.moveTo(852, y + veletlen(y) * 3); g.lineTo(1360, y + veletlen(y + 5) * 3); g.stroke(); }
    g.strokeStyle = '#8a6a26'; g.lineWidth = 2; g.beginPath(); g.roundRect(852, 60, 508, 188, 4); g.stroke();
    for (const [x, y] of [[860, 68], [1352, 68], [860, 240], [1352, 240]]) this.szegecs(g, x, y, 3);
    const kt = sim ? sim.kt : KAZAN_T[0], mx = kt.szelep >= 12 ? 20 : 14;                // a manométer skálája a kazán típusához igazodik
    this.MU = MUSZER.map(q => q.id === 'mano' ? { ...q, max: mx, nagy: mx > 14 ? 4 : 2, kis: mx > 14 ? 1 : 0.5, piros: [kt.szelep, mx] } : q);
    for (const m of this.MU) this.muszerLap(g, m);

    /* --- lámpák --- */
    for (const [x, ly] of this.lampak()) { g.save(); g.translate(0, ly); g.strokeStyle = '#0b0b0c'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, ly ? 26 : fent); g.lineTo(x, 34); g.stroke(); g.fillStyle = f.villany ? '#d9dcd6' : '#16211c'; g.beginPath(); g.moveTo(x - 34, 60); g.quadraticCurveTo(x - 26, 30, x, 28); g.quadraticCurveTo(x + 26, 30, x + 34, 60); g.closePath(); g.fill(); g.strokeStyle = f.villany ? '#7c8078' : '#2c4035'; g.lineWidth = 2; g.stroke(); g.restore(); }
    if (f.villany) { this.vas(g, 1150, 620, 70, 48, 6, 1); this.cso(g, 1160, 606, 50, 14, 0, 'rez'); g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(1185, 606); g.bezierCurveTo(1185, 400, 1398, 200, 1398, 60); g.stroke(); this.tabla(g, 1185, 650, 'DINAMÓ', 8); }

    /* --- gőzvezeték a kazántól a gépig --- */
    this.cso(g, 492, 196, 26, 62, 1); this.cso(g, 492, 186, 322, 26, 0); this.cso(g, 788, 186, 26, 230, 1);
    g.fillStyle = '#b9673a'; g.beginPath(); g.arc(505, 199, 13, Math.PI, 1.5 * Math.PI); g.lineTo(505, 199); g.fill();
    for (const [x, y, v] of [[560, 186, 1], [700, 186, 1], [788, 232, 0], [788, 372, 0]]) v ? this.cso(g, x, y - 4, 10, 34, 1, 'vas') : this.cso(g, x - 4, y, 34, 10, 0, 'vas');
    this.vas(g, 772, 268, 58, 64, 8, 1);                                                     // a főgőzszelep háza
    this.tabla(g, 800, 352, 'FŐGŐZSZELEP');

    const N = this.gepN;
    if (this.alatt) {                                                                       // alsó csarnokok: födém, fal, gőzág lefelé
      for (let i = 1; i < this.emN; i++) {
        const y0 = PADLO + DY * (i - 1);
        this.tegla(g, bal, y0 + 60, jobb, PADLO + DY * i, ['#4d2b22', '#56312a', '#44251f', '#5c372b', '#4a2c26', '#3f221d'], '#1c1310', 66, 27, i * 13);
        gr = g.createLinearGradient(0, y0 + 60, 0, y0 + 200); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(bal, y0 + 60, jobb - bal, 140);
        this.vas(g, bal, y0, jobb - bal, 60, 0); for (let x = Math.ceil(bal / 110) * 110; x < jobb; x += 110) this.szegecs(g, x, y0 + 30, 3.5);
        g.fillStyle = '#14110f'; g.fillRect(bal, PADLO + DY * i, jobb - bal, 6);
      }
      for (let i = 1; i < N; i++) { const oy = DY * i; this.cso(g, 760, 598 + DY * (i - 1), 22, 300 + oy - 598 - DY * (i - 1) + 14, 1, 'vas'); this.cso(g, 760, 300 + oy, 54, 14, 0, 'vas'); this.atomlo(g, 0, oy); }
    } else if (N > 1) {                                                                     // átömlő: az előző gép tolattyúszekrényétől a következőéig
      for (let i = 1; i < N; i++) { const ox = DX * i, x0 = 840 + DX * (i - 1); this.cso(g, x0, 300, 16, GEP.y - hmOf(f, i - 1) - 46 - 300 + 4, 1, 'vas'); this.cso(g, x0, 294, ox + 800 - x0, 14, 0, 'vas'); this.atomlo(g, ox, 0); }
    }
    this.kazanRajz(g, f);
    this.gepRajz(g, f, 0, N === 1 || this.alatt, 0, N);
    if (N > 1) this.tabla(g, 1290, 290, FOKNEV[0], 10);
    for (let i = 1; i < N; i++) { const [hx, hy] = this.hely(i); g.save(); g.translate(hx, hy); this.gepRajz(g, f, hx, this.alatt || i === N - 1, i, N); this.tabla(g, 1290, 290, FOKNEV[i], 10); g.restore(); }
    this.fejlRajz(g, f, fent);

    /* --- huzatszabályzó --- */
    this.vas(g, 98, 286, 44, 200, 5); g.fillStyle = '#07080a'; g.fillRect(116, 298, 8, 176);
    g.strokeStyle = '#c39a40'; g.lineWidth = 1.5; g.fillStyle = '#c39a40'; g.font = '600 9px Georgia,serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (let i = 0; i <= 10; i++) { const y = 470 - i * 17; g.beginPath(); g.moveTo(128, y); g.lineTo(i % 5 ? 133 : 137, y); g.stroke(); }
    this.tabla(g, 120, 272, 'HUZAT');
    g.strokeStyle = '#0c0c0d'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(120, 286); g.lineTo(120, fent); g.stroke(); g.setLineDash([]);
    this.kell = false; this.fejlJel = JSON.stringify(f);
  }

  /** A mennyezeti lámpák helye: gépsoronként kettő. */
  lampak() { const l = []; for (let i = 0; i < (this.alatt ? this.emN : this.gepN); i++) { const [hx] = this.hely(i), y = this.alatt && i ? PADLO + DY * (i - 1) + 36 : 0; l.push([700 + hx, y], [1398 + hx, y]); } return l; }
  /** Átömlő tartály (a gőz a következő fokozatba) az eltolt gépsor tolattyúszekrénye fölött. */
  atomlo(g, ox, oy) {
    const x = 801 + ox, y = 300 + oy; let gr = g.createLinearGradient(x - 26, 0, x + 26, 0); gr.addColorStop(0, '#22252a'); gr.addColorStop(0.35, '#5a6068'); gr.addColorStop(1, '#16181c');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x - 26, y - 6, 52, 110, 18); g.fill(); g.strokeStyle = '#0b0c0e'; g.lineWidth = 2; g.stroke();
    for (const yy of [y + 6, y + 92]) for (const xx of [x - 18, x + 18]) this.szegecs(g, xx, yy, 2.4);
    g.fillStyle = '#b58d36'; g.beginPath(); g.arc(x, y + 44, 19, 0, TAU); g.fill(); g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(x, y + 44, 15, 0, TAU); g.fill();
    g.strokeStyle = '#b3342a'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y + 44, 12, 0.75 * Math.PI + 4.5 / 6 * 1.5 * Math.PI, 2.25 * Math.PI); g.stroke();
    this.tabla(g, x, y + 116, 'ÁTÖMLŐ', 7);
  }
  /** Az i. gépsor eltolása a jelenetben. */
  hely(i) { return this.alatt ? [0, DY * i] : [DX * i, 0]; }

  /** A megvett fejlesztések látható szerkezetei a gépházban. */
  fejlRajz(g, f, fent) {
    if (f.injektor) {                                                                       // gőzinjektor a tápvezetéken
      const gr = g.createLinearGradient(0, 474, 0, 492); gr.addColorStop(0, '#f3dc92'); gr.addColorStop(0.5, '#b58d36'); gr.addColorStop(1, '#6b4e16'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(522, 476); g.lineTo(560, 479); g.lineTo(588, 483); g.lineTo(588, 487); g.lineTo(560, 491); g.lineTo(522, 494); g.closePath(); g.fill(); this.cso(g, 586, 480, 34, 10, 0, 'rez'); this.tabla(g, 552, 506, 'INJEKTOR', 7);
    }
    if (f.mechhuzat) { this.vas(g, 22, 270, 60, 60, 6, 1); this.cso(g, 80, 292, 20, 16, 0, 'vas'); this.tabla(g, 52, 262, 'VENTILÁTOR', 7); }
    if (f.fustgaz) {                                                                        // Orsat-készülék: üvegpalackok a falon
      g.fillStyle = '#3a2414'; g.fillRect(150, 198, 48, 64); for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(200,230,240,.4)'; g.fillRect(155 + i * 14, 206, 10, 40); g.fillStyle = ['rgba(200,60,50,.7)', 'rgba(70,140,200,.7)', 'rgba(220,200,90,.7)'][i]; g.fillRect(156 + i * 14, 226, 8, 19); }
      this.tabla(g, 174, 272, 'FÜSTGÁZ', 7);
    }
    if (f.szenpor) {                                                                        // szénmalom a bunker fölött
      this.vas(g, 18, 372, 76, 76, 8, 1); g.fillStyle = '#16181c'; g.beginPath(); g.arc(56, 410, 26, 0, TAU); g.fill(); this.cso(g, 92, 452, 80, 14, 0, 'vas'); this.tabla(g, 56, 364, 'SZÉNMALOM', 7);
    }
    if (f.iparvagany) {                                                                     // iparvágány a padlón a bunkerig
      const bal = Math.min(-this.ox / this.sk, 0) - 2; g.fillStyle = '#2a1e14'; for (let x = Math.floor(bal / 30) * 30; x < 330; x += 30) g.fillRect(x, PADLO + 8, 16, 26);
      g.fillStyle = '#7c8088'; g.fillRect(bal, PADLO + 12, 330 - bal, 4); g.fillRect(bal, PADLO + 26, 330 - bal, 4);
    }
    if (f.iroszerkezet) {                                                                   // regisztráló dob a falon
      this.vas(g, 1366, 146, 48, 66, 5, 1); g.fillStyle = '#efe6cf'; g.fillRect(1372, 156, 36, 40); g.strokeStyle = '#a3261d'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i <= 36; i++) g.lineTo(1372 + i, 176 + Math.sin(i * 0.6) * 6 + Math.sin(i * 0.17) * 5); g.stroke(); this.tabla(g, 1390, 222, 'ÍRÓKÉSZÜLÉK', 7);
    }
    if (f.vizlagyito) {                                                                     // mésztejes vízlágyító tartály a falon
      let gr = g.createLinearGradient(24, 0, 92, 0); gr.addColorStop(0, '#5a6068'); gr.addColorStop(0.35, '#c9ced4'); gr.addColorStop(1, '#3c4046'); g.fillStyle = gr; g.beginPath(); g.roundRect(24, 120, 68, 130, 20); g.fill(); g.strokeStyle = '#16181c'; g.lineWidth = 2; g.stroke();
      for (const yy of [140, 230]) this.cso(g, 20, yy, 76, 8, 0, 'vas'); g.fillStyle = 'rgba(235,235,225,.85)'; g.fillRect(52, 160, 12, 60); g.fillStyle = '#0c0d0f'; g.fillRect(55, 163, 6, 54);
      this.cso(g, 52, 250, 12, 86, 1, 'vas'); this.cso(g, 52, 330, 210, 10, 0, 'vas'); this.tabla(g, 58, 108, 'VÍZLÁGYÍTÓ', 8);
    }
    if (f.lancrostely) {                                                                    // láncrostély garata a tűztér előtt, hajtás a gép felől
      this.vas(g, 300, 470, 210, 18, 3, 1); g.fillStyle = '#16181c'; g.beginPath(); g.moveTo(308, 470); g.lineTo(330, 430); g.lineTo(480, 430); g.lineTo(502, 470); g.closePath(); g.fill(); g.strokeStyle = '#3c4046'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = '#2c3036'; g.lineWidth = 3; g.beginPath(); g.moveTo(502, 479); g.lineTo(640, 479); g.lineTo(700, 560); g.stroke(); this.tabla(g, 405, 422, 'LÁNCROSTÉLY', 8);
    }
    if (f.telefon) {                                                                        // fali telefon
      let gr = g.createLinearGradient(578, 0, 622, 0); gr.addColorStop(0, '#4a2e18'); gr.addColorStop(0.5, '#7a5230'); gr.addColorStop(1, '#3a2414'); g.fillStyle = gr; g.beginPath(); g.roundRect(578, 78, 44, 74, 4); g.fill(); g.strokeStyle = '#1e120a'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#c39a40'; for (const bx of [590, 610]) { g.beginPath(); g.arc(bx, 92, 7, 0, TAU); g.fill(); }
      this.cso(g, 572, 104, 8, 26, 1, 'vas'); g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(576, 130); g.quadraticCurveTo(566, 150, 586, 150); g.stroke();
      g.fillStyle = '#1b1b1b'; g.beginPath(); g.roundRect(592, 116, 16, 22, 3); g.fill(); g.strokeStyle = '#0b0b0c'; g.lineWidth = 2; g.beginPath(); g.moveTo(600, 152); g.lineTo(600, fent); g.stroke();
      this.tabla(g, 600, 166, 'TELEFON', 8);
    }
    if (f.szenauto) {                                                                       // a szénszerződés táblája
      g.fillStyle = '#2a1c10'; g.fillRect(728, 84, 64, 58); g.strokeStyle = '#8a6a26'; g.lineWidth = 2; g.strokeRect(728, 84, 64, 58);
      g.fillStyle = '#e9e0c8'; for (const [px, py, r] of [[734, 92, -0.06], [760, 96, 0.08], [744, 114, 0.03]]) { g.save(); g.translate(px + 12, py + 9); g.rotate(r); g.fillRect(-12, -9, 24, 18); g.fillStyle = '#7a705a'; for (let i = 0; i < 3; i++) g.fillRect(-9, -5 + i * 4, 18, 1.2); g.fillStyle = '#e9e0c8'; g.restore(); }
      this.tabla(g, 760, 154, 'SZÉNSZERZŐDÉS', 8);
    }
    if (f.tapauto) {                                                                        // úszóház a vízszintüveg mellett
      this.cso(g, 238, 356, 22, 80, 1, 'sarga'); this.cso(g, 256, 366, 8, 8, 0, 'vas'); this.cso(g, 256, 420, 8, 8, 0, 'vas'); this.cso(g, 234, 350, 30, 8, 0, 'vas'); this.cso(g, 234, 434, 30, 8, 0, 'vas');
      g.strokeStyle = '#8a9099'; g.lineWidth = 3; g.beginPath(); g.moveTo(249, 350); g.lineTo(249, 336); g.lineTo(540, 336); g.lineTo(540, 400); g.stroke();
    }
    if (f.lefuvauto) {                                                                      // óraműves lefúvató
      this.vas(g, 244, 552, 34, 34, 4, 1); g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(261, 569, 11, 0, TAU); g.fill(); g.strokeStyle = '#1d1a14'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(261, 569); g.lineTo(261, 561); g.moveTo(261, 569); g.lineTo(267, 571); g.stroke();
      g.strokeStyle = '#8a9099'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(244, 576); g.lineTo(228, 590); g.stroke();
    }
    if (f.huzatauto) {                                                                      // membrános nyomásszabályzó a huzaton
      g.strokeStyle = '#b9673a'; g.lineWidth = 4; g.beginPath(); g.moveTo(178, 322); g.lineTo(210, 322); g.lineTo(210, 300); g.stroke();
      let gr = g.createRadialGradient(160, 316, 3, 164, 322, 22); gr.addColorStop(0, '#f6e09a'); gr.addColorStop(0.6, '#c39a40'); gr.addColorStop(1, '#6b4e16'); g.fillStyle = gr; g.beginPath(); g.ellipse(164, 322, 20, 13, 0, 0, TAU); g.fill(); g.strokeStyle = '#3e2c0a'; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = '#8a9099'; g.lineWidth = 3; g.beginPath(); g.moveTo(164, 335); g.lineTo(164, 360); g.lineTo(146, 380); g.stroke();
    }
    if (f.elomelegito) {                                                                    // bordás tápvíz-előmelegítő
      this.vas(g, 548, 222, 90, 70, 5, 1); g.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 8; i++) g.fillRect(556 + i * 10, 230, 4, 54);
      this.cso(g, 606, 292, 14, 113, 1); this.tabla(g, 593, 304, 'ELŐMELEGÍTŐ', 7);
    }
    if (f.tulhevito) {                                                                      // túlhevítő a gőzvezetéken
      this.vas(g, 624, 166, 72, 52, 6, 1); g.strokeStyle = '#b3342a'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 5; i++) { const xx = 634 + i * 13; g.moveTo(xx, 174); g.lineTo(xx, 210); } g.stroke(); this.tabla(g, 660, 156, 'TÚLHEVÍTŐ', 7);
    }
    if (f.toronyvez) for (let i = 0; i < 1; i++) {                                  // jelzőhuzal a torony úszójától
      const [hx, hy] = this.hely(i), x = 1046 + hx, teto = this.alatt && i ? PADLO + DY * (i - 1) + 60 : fent; g.save(); g.translate(0, hy);
      this.vas(g, x - 16, 300, 32, 40, 4, 1); g.fillStyle = '#efe6cf'; g.fillRect(x - 10, 308, 20, 14); g.fillStyle = '#5fb4e6'; g.fillRect(x - 8, 314, 16, 6);
      g.strokeStyle = '#0b0b0c'; g.lineWidth = 1.5; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(x, 300); g.lineTo(x, teto - hy); g.stroke(); g.setLineDash([]); g.strokeStyle = '#8a9099'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 16, 330); g.lineTo(1022 + hx, 380); g.stroke(); g.restore();
    }
  }

  muszerLap(g, m) {
    const x = m.x, y = MY, r = MR, a0 = 0.75 * Math.PI, sz = 1.5 * Math.PI;
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x + 3, y + 4, r + 7, 0, TAU); g.fill();
    let gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, '#f3dc92'); gr.addColorStop(0.45, '#b58d36'); gr.addColorStop(1, '#5c430f'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r + 7, 0, TAU); g.fill();
    gr = g.createRadialGradient(x - 14, y - 18, 4, x, y, r + 4); gr.addColorStop(0, '#f4ecd6'); gr.addColorStop(1, '#cdbf98'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = '#3e2c0a'; g.lineWidth = 1.5; g.stroke();
    const iv = (tol, ig, szin) => { g.strokeStyle = szin; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r - 5.5, a0 + tol / m.max * sz, a0 + ig / m.max * sz); g.stroke(); };
    if (m.zold) iv(m.zold[0], m.zold[1], '#4d8a4a'); if (m.piros) iv(m.piros[0], m.piros[1], '#b3342a');
    g.strokeStyle = '#1d1a14'; g.fillStyle = '#1d1a14'; g.font = '600 10px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let v = 0; v <= m.max + 1e-6; v += m.kis) {
      const a = a0 + v / m.max * sz, n = Math.abs(v / m.nagy - Math.round(v / m.nagy)) < 1e-6, c = Math.cos(a), s = Math.sin(a);
      g.lineWidth = n ? 1.8 : 0.9; g.beginPath(); g.moveTo(x + c * (r - 3), y + s * (r - 3)); g.lineTo(x + c * (r - (n ? 11 : 7)), y + s * (r - (n ? 11 : 7))); g.stroke();
      if (n) g.fillText(String(Math.round(v)), x + c * (r - 19.5), y + s * (r - 19.5));
    }
    g.font = 'italic 10px Georgia,serif'; g.fillStyle = '#4a4130'; g.fillText(m.e, x, y + 21);
    this.tabla(g, x, 78, m.n, 10);
    g.fillStyle = '#0a0c0f'; g.beginPath(); g.roundRect(x - 37, 216, 74, 22, 3); g.fill(); g.strokeStyle = '#8a6a26'; g.lineWidth = 1.2; g.stroke();
  }

  kazanRajz(g, f) {
    const { x, y, r, bal, jobb, teto } = KZ;
    // a kazán háta és szerelvényei a falazat fölött
    let gr = g.createLinearGradient(0, 246, 0, teto + 8); gr.addColorStop(0, '#3b4047'); gr.addColorStop(1, '#17191d'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, teto + 6, 200, 54, 0, Math.PI, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, teto + 6, 198, 52, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    for (let i = 0; i < 13; i++) { const a = Math.PI * (1.1 + 0.8 * i / 12); this.szegecs(g, x + Math.cos(a) * 190, teto + 6 + Math.sin(a) * 46, 2.4); }
    if (f.szigeteles) {                                                                     // szigetelés: világos burkolat pántokkal
      gr = g.createLinearGradient(0, 246, 0, teto + 8); gr.addColorStop(0, '#d8d2c2'); gr.addColorStop(1, '#8a8474'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, teto + 6, 196, 50, 0, Math.PI, TAU); g.fill();
      g.strokeStyle = '#4a4a4a'; g.lineWidth = 4; for (let i = 1; i < 8; i++) { const xx = x - 196 + i * 49, hh = 50 * Math.sqrt(Math.max(0, 1 - ((xx - x) / 196) ** 2)); g.beginPath(); g.moveTo(xx, teto + 6); g.lineTo(xx, teto + 6 - hh); g.stroke(); }
    }
    // gőzdóm
    this.cso(g, 474, 262, 62, 14, 0, 'vas'); gr = g.createLinearGradient(476, 0, 534, 0); gr.addColorStop(0, '#6b4e16'); gr.addColorStop(0.3, '#e8c873'); gr.addColorStop(0.55, '#c39a40'); gr.addColorStop(1, '#59400f'); g.fillStyle = gr; g.beginPath(); g.moveTo(478, 264); g.lineTo(478, 244); g.quadraticCurveTo(505, 214, 532, 244); g.lineTo(532, 264); g.closePath(); g.fill();
    // biztonsági szelep háza
    this.cso(g, 338, 258, 44, 12, 0, 'vas'); this.cso(g, 346, 232, 28, 28, 1, 'sarga'); this.cso(g, 342, 226, 36, 8, 0, 'sarga');
    // síp
    this.cso(g, 280, 254, 12, 22, 1, 'sarga'); this.cso(g, 274, 224, 24, 26, 1, 'sarga'); g.fillStyle = '#c39a40'; g.beginPath(); g.arc(286, 224, 12, Math.PI, TAU); g.fill(); g.fillStyle = '#1b1407'; g.fillRect(274, 246, 24, 3);
    this.tabla(g, 252, 300 - 6 + 46, 'SÍP', 9);
    // falazat
    this.tegla(g, bal, teto, jobb, PADLO, ['#6d4130', '#75483a', '#633a2b', '#7b4d3a', '#5c3528'], '#261812', 58, 24, 7);
    gr = g.createLinearGradient(bal, 0, jobb, 0); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(0.12, 'rgba(0,0,0,0)'); gr.addColorStop(0.88, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = gr; g.fillRect(bal, teto, jobb - bal, PADLO - teto);
    this.vas(g, bal - 6, teto - 10, jobb - bal + 12, 14, 2, 1);
    for (const vx of [bal + 14, jobb - 26]) { this.vas(g, vx, teto + 4, 12, PADLO - teto - 4, 1); for (let yy = teto + 30; yy < PADLO; yy += 62) this.szegecs(g, vx + 6, yy, 3); }   // tartóvasak
    // homloklap
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x + 4, y + 6, r + 4, 0, TAU); g.fill();
    gr = g.createRadialGradient(x - 50, y - 70, 10, x, y, r + 10); gr.addColorStop(0, '#454b53'); gr.addColorStop(0.5, '#2a2e34'); gr.addColorStop(1, '#131519'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = '#0a0b0d'; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r - 12, 0, TAU); g.stroke();
    for (let i = 0; i < 28; i++) { const a = i * TAU / 28; this.szegecs(g, x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6), 2.8); }
    // kazánszám-tábla és kis manométer
    const kt = [...KAZAN_T].reverse().find(t => !t.id || f[t.id]);
    if (f.tuzcsoves && !f.vizcsoves) { g.fillStyle = '#0d0e11'; for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(x + i * 26 + j * 13, y - 30 + j * 16, 5, 0, TAU); g.fill(); } }      // füstcsövek végei
    if (f.vizcsoves) { g.strokeStyle = '#6b7078'; g.lineWidth = 5; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(x + i * 22 - 30, y - 50); g.lineTo(x + i * 22 + 30, y - 10); g.stroke(); } }   // ferde vízcsőköteg
    if (f.nagynyomasu) { g.strokeStyle = '#8a9099'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r - 22, 0, TAU); g.stroke(); }
    this.tabla(g, x, y - 52, kt.n.toUpperCase(), 8);
    this.tabla(g, x, y - 132, f.kazan3 ? 'HGWS  I · II · III' : f.kazan2 ? 'HGWS  I · II' : 'HGWS  I', 10);
    g.fillStyle = '#b58d36'; g.beginPath(); g.arc(x, y - 88, 30, 0, TAU); g.fill(); g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(x, y - 88, 25, 0, TAU); g.fill();
    g.strokeStyle = '#b3342a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 88, 21, 0.75 * Math.PI + 9 / 14 * 1.5 * Math.PI, 2.25 * Math.PI); g.stroke();
    g.strokeStyle = '#1d1a14'; g.lineWidth = 1; for (let v = 0; v <= 14; v += 2) { const a = 0.75 * Math.PI + v / 14 * 1.5 * Math.PI; g.beginPath(); g.moveTo(x + Math.cos(a) * 23, y - 88 + Math.sin(a) * 23); g.lineTo(x + Math.cos(a) * 18, y - 88 + Math.sin(a) * 18); g.stroke(); }
    // vízszintüveg kerete
    this.cso(g, 262, 336, 44, 12, 0, 'sarga'); this.cso(g, 262, 446, 44, 12, 0, 'sarga'); g.fillStyle = '#0c0d0f'; g.fillRect(279, 348, 22, 98);
    g.strokeStyle = '#c39a40'; g.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { const yy = 446 - i * 24.5; g.beginPath(); g.moveTo(305, yy); g.lineTo(i % 2 ? 311 : 316, yy); g.stroke(); }
    g.strokeStyle = '#b3342a'; g.lineWidth = 3; g.beginPath(); g.moveTo(308, 446); g.lineTo(308, 432); g.moveTo(308, 348); g.lineTo(308, 356); g.stroke();
    // tápvezeték
    this.cso(g, 606, 430, 14, PADLO - 430, 1); this.cso(g, 520, 411, 100, 14, 0); this.cso(g, 600, 405, 26, 26, 0, 'vas'); this.vas(g, 540, 398, 40, 40, 6, 1);
    this.tabla(g, 560, 458, 'TÁPVÍZ', 10);
    // tűztérajtók kerete, hamutér
    for (const dx of [-43, 43]) { this.vas(g, x + dx - 37, 496, 74, 92, 6); g.fillStyle = '#060607'; g.beginPath(); g.roundRect(x + dx - 30, 503, 60, 78, [24, 24, 3, 3]); g.fill(); }
    this.vas(g, x - 84, 598, 168, 50, 5); g.fillStyle = '#050505'; g.beginPath(); g.roundRect(x - 76, 605, 152, 36, 3); g.fill();
    // rostélyrázó és lefúvató
    this.vas(g, 530, 610, 34, 20, 4, 1); this.tabla(g, 528, 660, 'ROSTÉLYRÁZÓ', 8);
    this.cso(g, 214, 618, 14, PADLO - 618, 1); this.cso(g, 214, 606, 60, 14, 0); this.vas(g, 208, 596, 28, 30, 5, 1); this.tabla(g, 222, 578, 'LEFÚVATÓ', 9);
    // gyújtósláda
    gr = g.createLinearGradient(0, 618, 0, PADLO); gr.addColorStop(0, '#6a4a2c'); gr.addColorStop(1, '#3a2715'); g.fillStyle = gr; g.fillRect(576, 622, 60, PADLO - 622); g.strokeStyle = '#1e140a'; g.lineWidth = 1.5; g.strokeRect(576, 622, 60, PADLO - 622); g.beginPath(); g.moveTo(576, 645); g.lineTo(636, 645); g.stroke();
    g.strokeStyle = '#b08a55'; g.lineWidth = 4; g.lineCap = 'round'; for (const [a, b, c, d] of [[584, 622, 590, 606], [596, 622, 598, 602], [606, 622, 616, 604], [620, 622, 628, 609]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.lineCap = 'butt';
    this.tabla(g, 606, 657, 'GYÚJTÓS', 8);
    // többszintes kazán: a falazat lenyúlik az alsó csarnokokba, mindegyikben újabb dob és tűztér
    if (this.alatt) for (let i = 1; i < this.kazN; i++) {
      g.save(); g.translate(0, DY * i); const t0 = PADLO - DY;
      this.tegla(g, bal, t0, jobb, PADLO, ['#6d4130', '#75483a', '#633a2b', '#7b4d3a', '#5c3528'], '#261812', 58, 24, 7 + i);
      gr = g.createLinearGradient(bal, 0, jobb, 0); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(0.12, 'rgba(0,0,0,0)'); gr.addColorStop(0.88, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = gr; g.fillRect(bal, t0, jobb - bal, PADLO - t0);
      for (const vx of [bal + 14, jobb - 26]) { this.vas(g, vx, t0, 12, PADLO - t0, 1); for (let yy = t0 + 30; yy < PADLO; yy += 62) this.szegecs(g, vx + 6, yy, 3); }
      for (const cx of [250, 560]) { this.cso(g, cx - 14, t0 - 20, 28, y - r - t0 + 40, 1, 'vas'); for (const yy of [t0 + 40, y - r - 4]) this.cso(g, cx - 18, yy, 36, 10, 0, 'vas'); }   // összekötő csonkok a felső dobbal
      g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x + 4, y + 6, r + 4, 0, TAU); g.fill();
      gr = g.createRadialGradient(x - 50, y - 70, 10, x, y, r + 10); gr.addColorStop(0, '#454b53'); gr.addColorStop(0.5, '#2a2e34'); gr.addColorStop(1, '#131519'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.strokeStyle = '#0a0b0d'; g.lineWidth = 3; g.stroke(); for (let k = 0; k < 28; k++) { const a = k * TAU / 28; this.szegecs(g, x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6), 2.8); }
      this.tabla(g, x, y - 112, `${['', 'II', 'III'][i]}. TŰZTÉR`, 10);
      this.cso(g, 262, 336, 44, 12, 0, 'sarga'); this.cso(g, 262, 446, 44, 12, 0, 'sarga'); g.fillStyle = '#0c0d0f'; g.fillRect(279, 348, 22, 98);
      for (const dx of [-43, 43]) { this.vas(g, x + dx - 37, 496, 74, 92, 6); g.fillStyle = '#060607'; g.beginPath(); g.roundRect(x + dx - 30, 503, 60, 78, [24, 24, 3, 3]); g.fill(); }
      this.vas(g, x - 84, 598, 168, 50, 5); g.fillStyle = '#050505'; g.beginPath(); g.roundRect(x - 76, 605, 152, 36, 3); g.fill();
      g.restore();
    }
  }

  gepRajz(g, f, dx = 0, utolso = true, fok = 0, N = 1) {
    const y = GEP.y, nagy = !!f.henger, hm = hmOf(f, fok);                                  // a henger fél magassága
    // lendkerékakna
    g.fillStyle = '#060606'; g.beginPath(); g.moveTo(1072, PADLO); g.lineTo(1508, PADLO); g.lineTo(1522, 716); g.lineTo(1058, 716); g.closePath(); g.fill();
    g.strokeStyle = '#3a342e'; g.lineWidth = 3; g.beginPath(); g.moveTo(1058, 716); g.lineTo(1522, 716); g.stroke();
    // alapkeret
    this.vas(g, 686, 598, 380, 70, 4); this.vas(g, 1514, 598, 232, 70, 4); this.vas(g, 676, 588, 400, 16, 3, 1); this.vas(g, 1504, 588, 250, 16, 3, 1);
    for (let x = 700; x < 1066; x += 52) this.szegecs(g, x, 596, 3.2); for (let x = 1524; x < 1746; x += 52) this.szegecs(g, x, 596, 3.2);
    // főcsapágy bakja (a lendkerék mögött)
    this.vas(g, GEP.fx - 46, y - 10, 92, PADLO - y + 10, 6);
    // henger faburkolattal és sárgaréz pántokkal
    this.vas(g, 706, y + hm - 4, 40, 598 - y - hm + 8, 3); this.vas(g, 854, y + hm - 4, 40, 598 - y - hm + 8, 3);
    let gr = g.createLinearGradient(0, y - hm, 0, y + hm); gr.addColorStop(0, '#3a2414'); gr.addColorStop(0.3, '#7a5230'); gr.addColorStop(0.5, '#8f6238'); gr.addColorStop(0.8, '#4d321c'); gr.addColorStop(1, '#22150b'); g.fillStyle = gr; g.fillRect(712, y - hm, 176, hm * 2);
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; for (let yy = y - hm + 9; yy < y + hm; yy += 11) { g.beginPath(); g.moveTo(712, yy); g.lineTo(888, yy); g.stroke(); }
    for (const x of [740, 796, 852]) this.cso(g, x, y - hm - 1, 9, hm * 2 + 2, 1, 'sarga');
    this.cso(g, 698, y - hm - 8, 16, hm * 2 + 16, 1, 'vas'); this.cso(g, 886, y - hm - 8, 16, hm * 2 + 16, 1, 'vas');
    for (const x of [706, 894]) for (let i = 0; i < 5; i++) this.szegecs(g, x, y - hm + 4 + i * (hm * 2 - 8) / 4, 2.6);
    this.vas(g, 900, y - 14, 18, 28, 4, 1);                                                    // tömszelence
    // tolattyúszekrény
    this.vas(g, 730, y - hm - 46, 140, 42, 5, 1); for (const x of [740, 860]) for (const yy of [y - hm - 38, y - hm - 12]) this.szegecs(g, x, yy, 2.6);
    this.vas(g, 868, y - hm - 34, 16, 18, 3, 1);
    // kipufogó (vagy kondenzátor)
    this.cso(g, 760, y + hm, 22, 598 - y - hm, 1, 'vas');
    if (f.kondenzator && fok === N - 1) { this.cso(g, 716, 608, 150, 44, 0, 'sarga'); this.cso(g, 708, 604, 10, 52, 1, 'vas'); this.cso(g, 864, 604, 10, 52, 1, 'vas'); this.tabla(g, 791, 630, 'KONDENZÁTOR', 9); }
    // keresztfej-vezetékek
    this.cso(g, 930, y - 30, 190, 10, 0, 'acel'); this.cso(g, 930, y + 20, 190, 10, 0, 'acel'); this.vas(g, 924, y - 34, 14, 68, 2, 1); this.vas(g, 1112, y - 34, 14, 68, 2, 1); this.vas(g, 1010, y + 30, 26, 598 - y - 30, 3);
    // regulátor állványa
    if (!fok) { this.vas(g, 942, 452, 40, 16, 3, 1); this.vas(g, 950, 466, 24, y - 30 - 466, 2); this.tabla(g, 962, 482, f.regulator ? 'AUTOMATA' : 'REGULÁTOR', 8); }
    // olajozó polca
    this.tabla(g, 985, 662, 'OLAJ', 8);
    // szivattyú: vezetékek, henger, légüst, csövek
    this.cso(g, 1430, y - 30, 160, 10, 0, 'acel'); this.cso(g, 1430, y + 20, 160, 10, 0, 'acel'); this.vas(g, 1424, y - 34, 14, 68, 2, 1); this.vas(g, 1470, y + 30, 26, 598 - y - 30, 3);
    const sm = nagy ? 64 : 54;
    this.vas(g, 1600, y - sm, 140, sm * 2, 8, 1); this.cso(g, 1592, y - sm - 6, 14, sm * 2 + 12, 1, 'vas'); this.cso(g, 1734, y - sm - 6, 14, sm * 2 + 12, 1, 'vas');
    for (let i = 0; i < 5; i++) { this.szegecs(g, 1599, y - sm + 6 + i * (sm * 2 - 12) / 4, 2.6); this.szegecs(g, 1741, y - sm + 6 + i * (sm * 2 - 12) / 4, 2.6); }
    this.vas(g, 1584, y - 14, 14, 28, 4, 1);
    this.cso(g, 1622, y + sm, 26, PADLO - y - sm, 1, 'vas'); this.tabla(g, 1635, 628, 'KÚT', 9);          // szívócső
    this.cso(g, 1680, 420, 26, y - sm - 420, 1, 'vas');
    gr = g.createLinearGradient(1648, 0, 1738, 0); gr.addColorStop(0, '#5c2c14'); gr.addColorStop(0.3, '#e09a6c'); gr.addColorStop(0.55, '#b9673a'); gr.addColorStop(1, '#4a2210'); g.fillStyle = gr; g.beginPath(); g.moveTo(1662, 424); g.bezierCurveTo(1632, 396, 1640, 318, 1693, 310); g.bezierCurveTo(1746, 318, 1754, 396, 1724, 424); g.closePath(); g.fill();   // légüst
    this.cso(g, 1656, 420, 74, 9, 0, 'sarga'); this.cso(g, 1672, 352, 42, 6, 0, 'sarga');
    const nyc = f.acelcso ? 'acel' : 'vas', nyv = f.acelcso ? 30 : 24;
    if (utolso) this.cso(g, 1730, 363, (this.W - this.ox) / this.sk - 1728 - dx, nyv, 0, nyc);
    else { const fent = -this.oy / this.sk - 2; this.cso(g, 1730, 366, 40, 24, 0, 'vas'); this.cso(g, 1752, fent, 24, 390 - fent, 1, 'vas'); }
    this.cso(g, 1744, 360, 10, 36, 1, 'vas'); this.tabla(g, 1670, y, f.szivattyu2 ? 'NAGYSZIVATTYÚ' : 'SZIVATTYÚ', 10);
    if (f.gorgocsapagy) { for (const bx of [GEP.fx - 40, GEP.fx + 40]) { g.strokeStyle = '#e8c56a'; g.lineWidth = 3; g.beginPath(); g.arc(bx, y + 6, 9, 0, TAU); g.stroke(); } this.tabla(g, 900, 650, 'GÖRGŐS CSAPÁGY', 7); }
    const gt = [...GEP_T].reverse().find(t => !t.id || f[t.id]);
    if (f.corliss && !f.egyenaramu) { g.fillStyle = '#5a6068'; g.beginPath(); g.arc(800, y - hm - 25, 14, 0, TAU); g.fill(); g.strokeStyle = '#c9ced4'; g.lineWidth = 3; for (const a of [0.6, 2.2, 3.8, 5.4]) { g.beginPath(); g.moveTo(800, y - hm - 25); g.lineTo(800 + Math.cos(a) * 34, y - hm - 25 + Math.sin(a) * 12); g.stroke(); } }   // Corliss csuklós tárcsája
    if (f.egyenaramu) { this.cso(g, 784, y - hm - 4, 32, hm * 2 + 8, 1, 'rez'); g.fillStyle = '#0c0d0f'; for (let k = 0; k < 6; k++) g.fillRect(788 + (k % 2) * 14, y - 30 + Math.floor(k / 2) * 22, 8, 12); }   // a henger közepén a kiömlő rések gyűrűje
    if (gt.id) this.tabla(g, 800, y + hm - 30, gt.n.toUpperCase(), 7);
    if (f.compound) {                                                                       // gőzköpeny: rézburkolat a henger körül, gőzcsonkkal
      g.strokeStyle = '#b9673a'; g.lineWidth = 5; g.strokeRect(714, y - hm + 2, 172, hm * 2 - 4); this.cso(g, 712, y - hm - 20, 10, 24, 1, 'rez'); this.tabla(g, 800, y + hm - 12, 'GŐZKÖPENY', 7);
    }
    if (f.cseppolajozo) for (const [cx, cy] of [[1000, y - 40], [1104, y - 40], [1450, y - 40], [GEP.fx - 30, y - 18], [890, y - hm - 52]]) {
      this.cso(g, cx - 4, cy, 8, 6, 1, 'sarga'); g.fillStyle = 'rgba(200,230,240,.35)'; g.fillRect(cx - 6, cy - 16, 12, 16); g.fillStyle = 'rgba(214,150,40,.85)'; g.fillRect(cx - 5, cy - 9, 10, 8); g.fillStyle = '#c39a40'; g.fillRect(cx - 7, cy - 19, 14, 4);
    }
  }

  /* ================= részecskék ================= */
  fust(x, y, vx, vy, r, tip = 'goz', elet = 1.3) { if (this.resz.length < 280) this.resz.push({ x, y, vx, vy, r, a: tip === 'szikra' ? 1 : 0.5, e: elet, e0: elet, tip }); }
  /** Löketenkénti gőzpöffenet a henger csapjainál. */
  loket(hatso, ero) { if (ero < 0.05) return; const x = hatso ? 872 : 728; for (let i = 0; i < 3; i++) this.fust(x, 596, (hatso ? 40 : -40) * (0.5 + Math.random()), 18 + Math.random() * 20, 7 + 8 * ero, 'goz', 0.5 + 0.5 * ero); }

  robbanas() { const r = Math.random; for (let i = 0; i < 90; i++) { const a = r() * TAU, v = 200 + r() * 700; this.resz.push({ x: KZ.x + r() * 120 - 60, y: KZ.y + r() * 120 - 60, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 100, r: 30 + r() * 60, a: 0.7, e: 2 + r() * 2.5, e0: 4.5, tip: 'goz' }); } }
  /** Részecskék és kijelzők léptetése; dt valós másodperc. */
  frissit(dt, sim) {
    this.ido += dt;
    if (sim) {
      const s = sim.s, m = sim.m, r = Math.random, db = dt * 60;
      if (m.gSzelep > 20) for (let i = 0; i < 2 * db; i++) this.fust(360 + r() * 6 - 3, 224, r() * 90 - 45, -330 - r() * 180, 12 + r() * 10, 'goz', 1.2);
      if (m.gSip > 1) for (let i = 0; i < db; i++) this.fust(286, 244, (r() < 0.5 ? -1 : 1) * (60 + r() * 60), -30 - r() * 40, 7, 'goz', 0.7);
      if (s.lefuv && r() < 0.8 * db) this.fust(221, 662, -90 - r() * 120, -20 - r() * 60, 12, 'goz', 1);
      if (s.kop.tom > 0.2 && m.pa > 0.5 && r() < s.kop.tom * 0.5 * db) this.fust(908, GEP.y, 20 + r() * 40, -40 - r() * 60, 6, 'goz', 0.9);
      if (s.ajto > 0.3 && m.tuz > 0.03 && r() < 0.6 * db) this.fust(KZ.x - 43 + r() * 30 - 15, 540, r() * 120 - 60, -60 - r() * 140, 2, 'szikra', 0.5 + r() * 0.5);
      if (m.tuz > 0.5 && r() < 0.03 * db) this.fust(KZ.x + (r() < 0.5 ? -43 : 43), 520, r() * 30 - 15, -40 - r() * 40, 1.6, 'szikra', 0.6);
      // a további gépsorok forgattyúja és gőzpöffenete
      for (let i = 1; i < this.gepN; i++) {
        const n = (m.nk || [])[i - 1] || 0, a0 = this.faz[i] || 0, a1 = a0 + n / 60 * TAU * dt; this.faz[i] = a1 % (2000 * TAU);
        if (Math.floor(a1 / Math.PI) !== Math.floor(a0 / Math.PI) && m.nyit > 0.01) { const h = !!(Math.floor(a1 / Math.PI) & 1), ero = clamp(m.pa / 5, 0, 1); if (ero > 0.05) for (let k = 0; k < 2; k++) this.fust((h ? 872 : 728) + this.hely(i)[0], 596 + this.hely(i)[1], (h ? 40 : -40) * (0.5 + r()), 18 + r() * 20, 7 + 8 * ero, 'goz', 0.5 + 0.5 * ero); }
      }
      // a mutatók csillapítása
      const cel = { mano: m.p, ho: m.T, ford: m.n, torony: m.toronyAr * 100 }, k = 1 - Math.exp(-dt / 0.12);
      for (const id in cel) this.sima[id] = (this.sima[id] ?? cel[id]) + (cel[id] - (this.sima[id] ?? cel[id])) * k;
    }
    for (let i = this.resz.length - 1; i >= 0; i--) {
      const p = this.resz[i]; p.e -= dt; if (p.e <= 0) { this.resz[i] = this.resz[this.resz.length - 1]; this.resz.pop(); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.tip === 'szikra') p.vy += 260 * dt; else { p.vx *= 1 - 1.6 * dt; p.vy = p.vy * (1 - 1.4 * dt) - 26 * dt; p.r += 34 * dt; }
    }
  }

  /* ================= képkocka ================= */
  /** ui: { fazis, mut, fogott, ertek, lapat, robban, van(id) } */
  rajzol(sim, ui = {}) {
    const N = sim ? sim.gepDb : 1;
    const KN = sim ? sim.db : 1, E = Math.max(N, KN);
    if (N !== this.gepN || KN !== this.kazN) { this.gepN = N; this.kazN = KN; this.emN = E; this.meretez(); }        // több gépsor: a kép kijjebb húzódik, hogy elférjenek
    const c = this.c, dpr = this.dpr, sk = this.sk * dpr;
    if (this.kell || (sim && JSON.stringify(sim.s.fejl) !== this.fejlJel)) this.hatterRajz(sim);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    let rx = 0, ry = 0; if (this.razas > 0) { rx = (Math.random() - 0.5) * 26 * this.razas * dpr; ry = (Math.random() - 0.5) * 26 * this.razas * dpr; }
    c.drawImage(this.hatter, rx, ry);
    c.setTransform(sk, 0, 0, sk, this.ox * dpr + rx, this.oy * dpr + ry);
    const s = sim ? sim.s : null, m = sim ? sim.m : null, ora = s ? s.ora : 9, nf = napfeny(ora), t = this.ido, fazis = ui.fazis || 0;
    const lang = 0.9 + 0.1 * Math.sin(t * 13.1) * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 31);        // a tűz lobogása
    const tuz = m ? m.tuz : 0, nyitva = s ? s.ajto > 0.12 : false;

    this.ablak(c, sim, ora, nf);
    this.szen(c, sim, s);
    if (s) this.kazanMozgo(c, sim, s, m, tuz * lang, nyitva, ui);
    if (s && this.alatt) for (let i = 1; i < this.kazN; i++) { c.save(); c.translate(0, DY * i); this.tuzAlso(c, sim, s, m, tuz * lang * (0.85 + 0.15 * Math.sin(t * 2.3 + i))); c.restore(); }
    // főgőzszelep kereke
    this.kerek(c, 800, 300, 44, (s ? s.goz : 0) * 9, 'piros', 6);
    if (s) this.gepMozgo(c, sim, s, m, fazis);
    if (s) for (let i = 1; i < this.gepN; i++) { const [hx, hy] = this.hely(i); this.mutato(c, 801 + hx, 344 + hy, 13, 0.75 * Math.PI + clamp(((m.rec || [])[i - 1] || 0) / 6, -0.02, 1.03) * 1.5 * Math.PI, 1.4); c.save(); c.translate(hx, hy); this.gepMozgo(c, sim, s, { n: (m.nk || [])[i - 1] || 0 }, this.faz[i] || 0, i); c.restore(); }
    if (s) this.szabalyzok(c, s, m);
    if (s && s.fejl.futo) this.futo(c, s);
    if (m) this.mutatok(c, sim, s, m);

    // gőz, füst
    for (const p of this.resz) if (p.tip !== 'szikra') { c.globalAlpha = p.a * (p.e / p.e0); c.drawImage(this.folt, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
    c.globalAlpha = 1;

    /* --- fények: a fénytérkép szorozza a képet --- */
    const f = this.feny.getContext('2d'), fw = this.feny.width, fh = this.feny.height, fs = fw / this.W * this.sk;
    f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over';
    const vill = !!(s && s.fejl.villany), lx = this.lampak(), [ar, ag, ab] = vill ? [150, 146, 140] : [76, 76, 94];
    f.fillStyle = `rgb(${Math.round(lerp(ar, 250, nf))},${Math.round(lerp(ag, 244, nf))},${Math.round(lerp(ab, 232, nf))})`; f.fillRect(0, 0, fw, fh);
    f.globalCompositeOperation = 'lighter'; f.setTransform(fs, 0, 0, fs, this.ox * fw / this.W, this.oy * fh / this.H);
    const lampa = (x, y, r, szin, ero) => { if (ero <= 0.01) return; const gr = f.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${szin},${ero})`); gr.addColorStop(0.45, `rgba(${szin},${ero * 0.45})`); gr.addColorStop(1, `rgba(${szin},0)`); f.fillStyle = gr; f.fillRect(x - r, y - r, r * 2, r * 2); };
    const este = 1 - nf;
    const lsz = vill ? '255,246,228' : '255,200,128';
    for (const [x, ly] of lx) { lampa(x, 70 + ly, vill ? 1000 : 860, lsz, este); lampa(x, 420 + ly, vill ? 620 : 520, lsz, (vill ? 0.6 : 0.42) * este); }
    lampa(1560, 170, 520, '190,205,235', 0.3 * este + 0.1);                                                          // az ablak derengése
    if (this.alatt) for (let i = 1; i < this.kazN; i++) lampa(KZ.x, 560 + DY * i, 300 + 220 * tuz, '255,128,48', Math.min(1, 0.45 * tuz * lang * (0.6 + 0.6 * este)));
    lampa(KZ.x, 560, 300 + 260 * tuz, '255,128,48', Math.min(1, (0.25 + (nyitva ? 0.75 : 0.3)) * tuz * lang * (0.6 + 0.6 * este)));
    c.globalCompositeOperation = 'multiply'; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(this.feny, 0, 0, this.cv.width, this.cv.height);
    c.globalCompositeOperation = 'lighter'; c.setTransform(sk, 0, 0, sk, this.ox * dpr + rx, this.oy * dpr + ry);
    const izzas = (x, y, r, szin, ero) => { if (ero <= 0.01) return; const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${szin},${ero})`); gr.addColorStop(1, `rgba(${szin},0)`); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const [x, ly] of lx) { izzas(x, 62 + ly, vill ? 170 : 140, vill ? '255,248,230' : '255,210,140', (vill ? 0.8 : 0.65) * este); izzas(x, 60 + ly, vill ? 30 : 24, '255,250,230', este); }
    if (tuz > 0.01 && this.alatt) for (let i = 1; i < this.kazN; i++) for (const dx of [-43, 43]) izzas(KZ.x + dx, 545 + DY * i, 60 + 50 * tuz, '255,140,50', 0.35 * tuz * lang);
    if (tuz > 0.01) { for (const dx of [-43, 43]) izzas(KZ.x + dx, 545, 60 + 50 * tuz, '255,140,50', (dx < 0 && nyitva ? 0.8 : 0.35) * tuz * lang); izzas(KZ.x, 628, 110, '255,90,30', 0.3 * tuz * lang); }
    for (const p of this.resz) if (p.tip === 'szikra') { c.fillStyle = `rgba(255,${150 + Math.round(90 * p.e / p.e0)},60,${p.e / p.e0})`; c.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
    c.globalCompositeOperation = 'source-over';

    /* --- kiemelés, feliratok --- */
    if (ui.mut) { const h = HELY[ui.mut], q = MUTATO[ui.mut], x = h ? h.x : q && q[0], y = h ? h.y : q && q[1], r = h ? Math.max(h.w, h.h) + 14 : q && q[2]; if (x != null) { const l = 0.5 + 0.5 * Math.sin(t * 5); c.strokeStyle = `rgba(255,214,120,${0.45 + 0.5 * l})`; c.lineWidth = 4; c.setLineDash([14, 8]); c.lineDashOffset = -t * 30; c.beginPath(); c.arc(x, y, r + 4 * l, 0, TAU); c.stroke(); c.setLineDash([]); } }
    if (ui.fogott && HELY[ui.fogott]) { const h = HELY[ui.fogott], sz = ui.ertek ? `${h.n}  ${ui.ertek}` : h.n; c.font = `600 ${Math.max(15, 13 / this.sk)}px system-ui,sans-serif`; const w = c.measureText(sz).width + 22, hh = Math.max(28, 24 / this.sk), yy = Math.max(h.y - h.h - hh - 12, 4 - this.oy / this.sk); const xx = clamp(h.x - w / 2, 4 - this.ox / this.sk, (this.W - this.ox) / this.sk - w - 4); c.fillStyle = 'rgba(8,12,20,.92)'; c.beginPath(); c.roundRect(xx, yy, w, hh, 6); c.fill(); c.strokeStyle = '#e8b656'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#ffe9b8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sz, xx + w / 2, yy + hh / 2 + 1); }
    if (ui.robban > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(255,236,200,${Math.min(1, ui.robban)})`; c.fillRect(0, 0, this.cv.width, this.cv.height); }
  }

  ablak(c, sim, ora, nf) {
    const x0 = 1430, x1 = 1690, y0 = 46, y1 = 286, kx = (x0 + x1) / 2, [r, g, b] = egSzin(ora);
    c.save(); c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, y0 + 70); c.quadraticCurveTo(x0, y0, kx, y0); c.quadraticCurveTo(x1, y0, x1, y0 + 70); c.lineTo(x1, y1); c.closePath(); c.clip();
    const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, `rgb(${Math.round(r * 0.7)},${Math.round(g * 0.75)},${Math.round(b * 0.9)})`); gr.addColorStop(1, `rgb(${Math.min(255, r + 40)},${Math.min(255, g + 30)},${b})`); c.fillStyle = gr; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (nf < 0.5) { c.fillStyle = `rgba(255,255,255,${0.8 * (1 - nf * 2)})`; for (let i = 0; i < 26; i++) c.fillRect(x0 + veletlen(i) * 260, y0 + veletlen(i + 40) * 150, 1.6, 1.6); c.fillStyle = `rgba(240,236,210,${0.9 * (1 - nf * 2)})`; c.beginPath(); c.arc(1642, 96, 15, 0, TAU); c.fill(); }
    // a város sziluettje és a víztorony
    const sot = `rgb(${Math.round(lerp(8, 44, nf))},${Math.round(lerp(10, 48, nf))},${Math.round(lerp(18, 50, nf))})`; c.fillStyle = sot;
    const hazak = [[1430, 34, 30], [1462, 40, 44], [1500, 30, 26], [1600, 46, 36], [1644, 50, 52]];
    for (const [hx, w, h] of hazak) { c.fillRect(hx, y1 - h, w, h); c.beginPath(); c.moveTo(hx - 3, y1 - h); c.lineTo(hx + w / 2, y1 - h - 16); c.lineTo(hx + w + 3, y1 - h); c.fill(); }
    if (nf < 0.45) { c.fillStyle = `rgba(255,205,120,${0.9 - nf})`; for (const [hx, w, h] of hazak) for (let i = 0; i < 2; i++) if (veletlen(hx + i + Math.floor(ora)) > 0.4) c.fillRect(hx + 7 + i * (w - 20), y1 - h + 9, 6, 8); }
    const f = sim ? sim.s.fejl : {};
    if (f.torony5) { c.fillStyle = sot; c.fillRect(1510, y1 - 150, 16, 150); c.beginPath(); c.roundRect(1500, y1 - 196, 36, 50, 6); c.fill(); }
    if (f.torony3) { c.fillStyle = sot; for (const dx of [-10, 0, 10]) c.fillRect(1476 + dx - 1.5, y1 - 80, 3, 80); c.beginPath(); c.roundRect(1456, y1 - 120, 40, 42, 4); c.fill(); c.beginPath(); c.moveTo(1452, y1 - 120); c.lineTo(1476, y1 - 136); c.lineTo(1500, y1 - 120); c.fill(); }
    if (f.torony4) { c.fillStyle = sot; c.beginPath(); c.moveTo(1612, y1); c.quadraticCurveTo(1650, y1 - 90, 1700, y1 - 70); c.lineTo(1700, y1); c.fill(); c.beginPath(); c.ellipse(1664, y1 - 74, 26, 10, -0.15, Math.PI, TAU); c.fill(); c.fillRect(1638, y1 - 76, 52, 10); }
    c.fillStyle = sot; c.fillRect(1548, y1 - 96, 4, 96); c.fillRect(1578, y1 - 96, 4, 96); c.fillRect(1563, y1 - 96, 4, 96); const tb = f.torony2 ? 12 : 0; c.beginPath(); c.roundRect(1536 - tb, y1 - 150, 58 + 2 * tb, 56, 5); c.fill(); c.beginPath(); c.moveTo(1532 - tb, y1 - 150); c.lineTo(1565, y1 - 170 - tb); c.lineTo(1598 + tb, y1 - 150); c.fill();
    if (sim) { const a = clamp(sim.m.toronyAr, 0, 1); c.fillStyle = a < 0.12 ? '#c94f3d' : '#5fb4e6'; c.fillRect(1541 - tb, y1 - 99 - 46 * a, 48 + 2 * tb, 46 * a); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; c.strokeRect(1541 - tb, y1 - 145, 48 + 2 * tb, 46); }
    c.fillStyle = `rgba(190,215,255,${0.05 + 0.05 * nf})`; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + 110, y0); c.lineTo(x0 + 30, y1); c.lineTo(x0, y1); c.fill();
    c.restore();
    c.strokeStyle = '#121416'; c.lineWidth = 9; c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, y0 + 70); c.quadraticCurveTo(x0, y0, kx, y0); c.quadraticCurveTo(x1, y0, x1, y0 + 70); c.lineTo(x1, y1); c.closePath(); c.stroke();
    c.lineWidth = 4; c.beginPath(); for (const x of [x0 + 87, x0 + 173]) { c.moveTo(x, y0 + 8); c.lineTo(x, y1); } for (const y of [y0 + 78, y0 + 158]) { c.moveTo(x0, y); c.lineTo(x1, y); } c.stroke();
    c.fillStyle = '#1b1512'; c.fillRect(x0 - 12, y1, x1 - x0 + 24, 12);
  }

  szen(c, sim, s) {
    const f = s ? s.fejl : {}, deszka = f.bunker2 ? 5 : f.bunker ? 4 : 3, mag = (deszka - 3) * 27;
    const tele = s ? clamp(s.bunker / sim.bunkerMax, 0, 1) : 0.5, bal = Math.min(-this.ox / this.sk, 0) - 2, m = (70 + mag) * Math.sqrt(tele) + (tele > 0 ? 14 : 0);
    if (tele > 0) {
      c.fillStyle = '#0c0c0e'; c.beginPath(); c.moveTo(bal, PADLO); c.lineTo(bal, PADLO - m - 40); c.quadraticCurveTo(60, PADLO - m - 34, 150, PADLO - m * 0.5); c.lineTo(162, PADLO); c.closePath(); c.fill();
      for (let i = 0; i < 30; i++) { const x = bal + 6 + veletlen(i) * (150 - bal), y = PADLO - 6 - veletlen(i + 9) * (m + 26) * (1 - Math.max(0, x) / 260); if (y < PADLO - m - 36) continue; c.fillStyle = i % 3 ? '#1b1c20' : '#2a2c32'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 9, y - 5); c.lineTo(x + 15, y + 3); c.lineTo(x + 6, y + 8); c.closePath(); c.fill(); }
    }
    for (let i = 0; i < deszka; i++) { const y = PADLO - 30 - i * 27, gr = c.createLinearGradient(0, y, 0, y + 25); gr.addColorStop(0, '#5a4028'); gr.addColorStop(1, '#33230f'); c.fillStyle = gr; c.fillRect(bal, y, 156 - bal, 25); c.strokeStyle = '#1a1108'; c.lineWidth = 1.5; c.strokeRect(bal, y, 156 - bal, 25); }
    this.vas(c, 150, PADLO - 92 - mag, 10, 92 + mag, 1);
    // lapát: lapátolás közben a bunkertől az ajtóig lendül
    const u = s && s.ajto > 0 ? 1 - s.ajto / 0.9 : -1; c.save();
    if (u >= 0) { const v = Math.sin(Math.min(1, u * 1.25) * Math.PI), x = lerp(190, KZ.x - 100, v), y = lerp(640, 560, v) - 30 * Math.sin(v * Math.PI); c.translate(x, y); c.rotate(lerp(-0.5, 0.15, v)); }
    else { c.translate(176, 600); c.rotate(-1.25); }
    c.strokeStyle = '#7a5a36'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-70, 0); c.lineTo(20, 0); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#4a5058'; c.beginPath(); c.moveTo(18, -13); c.lineTo(58, -15); c.lineTo(62, 15); c.lineTo(18, 13); c.closePath(); c.fill(); c.strokeStyle = '#191b1f'; c.lineWidth = 1.5; c.stroke();
    if (u >= 0 && u < 0.45) { c.fillStyle = '#101013'; c.beginPath(); c.ellipse(40, -4, 18, 9, 0, 0, TAU); c.fill(); }
    c.restore();
  }

  /** Az alsó szintek tűzterei: csukott ajtók, izzó rostély. */
  tuzAlso(c, sim, s, m, tuz) {
    const { x } = KZ, t = this.ido;
    for (const dx of [-43, 43]) {
      const kx = x + dx;
      if (tuz > 0.01) { const gr = c.createLinearGradient(0, 505, 0, 582); gr.addColorStop(0, `rgba(255,${Math.round(150 + 90 * tuz)},${Math.round(40 + 120 * tuz)},${Math.min(1, 0.25 + tuz)})`); gr.addColorStop(1, `rgba(255,90,20,${Math.min(1, 0.4 + tuz)})`); c.fillStyle = gr; c.beginPath(); c.roundRect(kx - 30, 503, 60, 78, [24, 24, 3, 3]); c.fill(); }
      const gr = c.createLinearGradient(kx - 32, 0, kx + 32, 0); gr.addColorStop(0, '#34383f'); gr.addColorStop(0.5, '#23262b'); gr.addColorStop(1, '#15171a'); c.fillStyle = gr; c.beginPath(); c.roundRect(kx - 32, 501, 64, 82, [26, 26, 4, 4]); c.fill(); c.strokeStyle = '#08090a'; c.lineWidth = 2; c.stroke();
      for (let i = 0; i < 4; i++) { c.fillStyle = tuz > 0.02 ? `rgba(255,${Math.round(120 + 110 * tuz)},50,${Math.min(1, 0.3 + tuz)})` : '#050506'; c.fillRect(kx - 17 + i * 10, 548, 5, 20); }
      c.fillStyle = '#4a5058'; c.fillRect(kx - 30, 520, 8, 5); c.fillRect(kx - 30, 560, 8, 5); this.cso(c, kx + 14, 530, 8, 22, 1, 'acel');
    }
    const iz = clamp(s.izzo / (120 * sim.db), 0, 1);
    if (iz > 0.01) { const gr = c.createLinearGradient(0, 605, 0, 641); gr.addColorStop(0, `rgba(255,120,40,${0.25 * iz})`); gr.addColorStop(1, `rgba(255,70,20,${0.75 * iz})`); c.fillStyle = gr; c.fillRect(x - 76, 605, 152, 36); for (let i = 0; i < 10; i++) { const l = 0.5 + 0.5 * Math.sin(t * (2 + veletlen(i) * 4) + i * 3); c.fillStyle = `rgba(255,${Math.round(150 + 80 * l)},70,${iz * (0.3 + 0.6 * l)})`; c.fillRect(x - 70 + veletlen(i + 5) * 138, 630 + veletlen(i + 9) * 8, 5, 3); } }
    for (let i = 0; i < 9; i++) { c.fillStyle = '#17191c'; c.fillRect(x - 72 + i * 17, 603, 9, 5); }
    const sz = clamp(m.szint, 0, 1), vy = 446 - 98 * sz; c.fillStyle = 'rgba(70,150,190,.85)'; c.fillRect(283, vy, 14, 446 - vy); c.strokeStyle = 'rgba(200,225,235,.35)'; c.lineWidth = 1; c.strokeRect(283, 348, 14, 98);
  }

  kazanMozgo(c, sim, s, m, tuz, nyitva, ui) {
    const { x, y } = KZ, t = this.ido;
    // tűztérajtók: a bal nyílik lapátoláskor
    for (const dx of [-43, 43]) {
      const kx = x + dx, nyit = dx < 0 && nyitva;
      if (tuz > 0.01 || nyit) { const gr = c.createLinearGradient(0, 505, 0, 582); gr.addColorStop(0, `rgba(255,${Math.round(150 + 90 * tuz)},${Math.round(40 + 120 * tuz)},${Math.min(1, 0.25 + tuz)})`); gr.addColorStop(1, `rgba(255,90,20,${Math.min(1, 0.4 + tuz)})`); c.fillStyle = gr; c.beginPath(); c.roundRect(kx - 30, 503, 60, 78, [24, 24, 3, 3]); c.fill(); }
      if (s.nyers + s.izzo > 5) { c.fillStyle = tuz > 0.05 ? `rgba(60,16,6,${0.9 - 0.5 * tuz})` : '#0b0b0d'; c.beginPath(); c.moveTo(kx - 30, 581); c.lineTo(kx - 30, 572 - 16 * m.agy); c.quadraticCurveTo(kx, 560 - 24 * m.agy, kx + 30, 572 - 16 * m.agy); c.lineTo(kx + 30, 581); c.fill(); }
      c.save();
      if (nyit) { c.translate(kx - 32, 0); c.scale(0.28, 1); c.translate(-(kx - 32), 0); }
      const gr = c.createLinearGradient(kx - 32, 0, kx + 32, 0); gr.addColorStop(0, '#34383f'); gr.addColorStop(0.5, '#23262b'); gr.addColorStop(1, '#15171a'); c.fillStyle = gr; c.beginPath(); c.roundRect(kx - 32, 501, 64, 82, [26, 26, 4, 4]); c.fill(); c.strokeStyle = '#08090a'; c.lineWidth = 2; c.stroke();
      for (let i = 0; i < 4; i++) { c.fillStyle = tuz > 0.02 ? `rgba(255,${Math.round(120 + 110 * tuz)},50,${Math.min(1, 0.3 + tuz)})` : '#050506'; c.fillRect(kx - 17 + i * 10, 548, 5, 20); }
      c.fillStyle = '#4a5058'; c.fillRect(kx - 30, 520, 8, 5); c.fillRect(kx - 30, 560, 8, 5); this.cso(c, kx + 14, 530, 8, 22, 1, 'acel');
      c.restore();
    }
    // hamutér: parázs és salak
    const iz = clamp(s.izzo / (120 * sim.db), 0, 1);
    if (iz > 0.01) { const gr = c.createLinearGradient(0, 605, 0, 641); gr.addColorStop(0, `rgba(255,120,40,${0.25 * iz})`); gr.addColorStop(1, `rgba(255,70,20,${0.75 * iz})`); c.fillStyle = gr; c.fillRect(x - 76, 605, 152, 36); for (let i = 0; i < 14; i++) { const l = 0.5 + 0.5 * Math.sin(t * (2 + veletlen(i) * 4) + i); c.fillStyle = `rgba(255,${Math.round(150 + 80 * l)},70,${iz * (0.3 + 0.6 * l)})`; c.fillRect(x - 70 + veletlen(i + 3) * 138, 630 + veletlen(i + 7) * 8, 5, 3); } }
    if (m.salak > 0.05) { c.fillStyle = `rgba(92,90,88,${0.35 + 0.5 * Math.min(1, m.salak)})`; for (let i = 0; i < Math.round(16 * Math.min(1, m.salak)); i++) c.fillRect(x - 72 + veletlen(i + 21) * 138, 606 + veletlen(i + 33) * 6, 9, 5); }
    for (let i = 0; i < 9; i++) { c.fillStyle = '#17191c'; c.fillRect(x - 72 + i * 17, 603, 9, 5); }
    // rostélyrázó kar
    c.save(); c.translate(547, 620); c.rotate(-0.9 + (s.razIdo > 0 ? Math.sin(s.razIdo * 26) * 0.5 : 0)); this.cso(c, -5, -52, 10, 54, 1, 'acel'); c.fillStyle = '#5a4028'; c.beginPath(); c.roundRect(-8, -70, 16, 24, 6); c.fill(); c.restore();
    // lefúvató csap karja
    c.save(); c.translate(222, 606); c.rotate(s.lefuv ? 0 : -1.35); this.cso(c, -4, -44, 8, 44, 1, 'sarga'); c.fillStyle = '#a3261d'; c.beginPath(); c.arc(0, -46, 8, 0, TAU); c.fill(); c.restore();
    // vízszintüveg
    const sz = clamp(m.szint, 0, 1), vy = 446 - 98 * sz, isz = clamp(s.iszap / 4, 0, 1);
    c.fillStyle = `rgba(${Math.round(lerp(70, 130, isz))},${Math.round(lerp(150, 120, isz))},${Math.round(lerp(190, 80, isz))},.85)`; c.fillRect(283, vy, 14, 446 - vy);
    if (m.szint > 0 && m.szint < 1) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(283, vy + Math.sin(t * 9) * (m.n > 5 ? 1.5 : 0.4), 14, 1.6); }
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(284.5, 348, 3, 98); c.strokeStyle = 'rgba(200,225,235,.35)'; c.lineWidth = 1; c.strokeRect(283, 348, 14, 98);
    // kis manométer mutatója
    this.mutato(c, x, y - 88, 20, 0.75 * Math.PI + clamp((this.sima.mano ?? m.p) / 14, 0, 1.03) * 1.5 * Math.PI, 1.6);
    // tápszelep kereke
    this.kerek(c, 560, 418, 30, s.tap * 8, 'sarga', 5);
    // biztonsági szelep karja és súlya
    c.save(); c.translate(346, 222); c.rotate(m.szelep ? -0.16 + Math.sin(t * 60) * 0.03 : s.beragadt ? 0.03 : 0);
    this.cso(c, -8, -4, 112, 7, 0, s.beragadt ? 'rez' : 'acel'); c.fillStyle = '#23262b'; c.beginPath(); c.roundRect(76, 0, 30, 34, 4); c.fill(); c.strokeStyle = '#0b0c0e'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#4a5058'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill();
    c.restore();
    // a síp lánca
    c.strokeStyle = '#8a8f96'; c.lineWidth = 2; c.setLineDash([3, 2]); const hy = s.sip ? 12 : 0; c.beginPath(); c.moveTo(300, 236); c.lineTo(310, 236); c.lineTo(286, 300 + hy); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#6a4a2c'; c.beginPath(); c.roundRect(280, 300 + hy, 12, 30, 5); c.fill(); c.strokeStyle = '#2a1a0c'; c.lineWidth = 1; c.stroke();
    // huzatszabályzó kar
    const hy2 = lerp(HELY.csapp.y0, HELY.csapp.y1, s.csapp); this.cso(c, 102, hy2 - 6, 60, 12, 0, 'acel'); c.fillStyle = '#a3261d'; c.beginPath(); c.arc(162, hy2, 12, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(158, hy2 - 4, 4, 0, TAU); c.fill();
  }

  /** A szabályzók mozgó, állítható részei. */
  szabalyzok(c, s, m) {
    const f = s.fejl, t = this.ido, sulyR = (x, y, w = 12, h = 12) => { const gr = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, '#6b4e16'); gr.addColorStop(0.4, '#f3dc92'); gr.addColorStop(1, '#7c5c1c'); c.fillStyle = gr; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 2); c.fill(); c.strokeStyle = '#3e2c0a'; c.lineWidth = 1; c.stroke(); };
    if (f.tapauto) {                                                                         // úszó ellensúlyos karja
      const wx = lerp(232, 196, (s.tapSzint - 0.3) / 0.55), dy = clamp((s.tapUszo - 0.58) * 40, -10, 10);
      c.strokeStyle = '#8a9099'; c.lineWidth = 3; c.beginPath(); c.moveTo(249, 396 - dy); c.lineTo(192, 396 + dy * 0.6); c.stroke(); sulyR(wx, 396 + dy * 0.6 * (249 - wx) / 57, 12, 14);
    }
    if (f.huzatauto) {                                                                       // a membrán emelőkarja csúszósúllyal
      const wx = lerp(172, 228, (s.huzCel - 2) / 6.5), dl = clamp((s.huzMem - s.huzCel) * 3, -6, 6);
      c.strokeStyle = '#8a9099'; c.lineWidth = 3; c.beginPath(); c.moveTo(164, 352); c.lineTo(234, 352 - dl); c.stroke(); sulyR(wx, 352 - dl * (wx - 164) / 70, 14, 12);
    }
    if (f.lefuvauto) {                                                                       // óramű mutatója: mennyi van a következő lefúvatásig
      const k = s.lefKov ? clamp(1 - (s.lefKov - s.kezdOra - s.t) / s.lefIdo, 0, 1) : 0; this.mutato(c, 261, 569, 9, -Math.PI / 2 + k * TAU, 1.2);
    }
    if (f.lancrostely) { const v = s.lancBe ? clamp(m.nMax / 40, 0, 1) * s.lancSeb : 0, o = (t * 40 * v) % 14; c.fillStyle = '#4a5058'; for (let x = 302 + o; x < 508; x += 14) c.fillRect(x, 474, 8, 10); if (s.bunker > 0 && v > 0) { c.fillStyle = '#101013'; c.fillRect(334, 444, 142, 22); } }
    if (f.mechhuzat) { const a = this.ido * 14 * s.csapp; c.save(); c.translate(52, 300); c.fillStyle = '#0c0d0f'; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.fill(); c.rotate(a); c.fillStyle = '#8a9099'; for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(11, 0, 11, 4, 0, 0, TAU); c.fill(); } c.restore(); }
    if (f.szenpor) { c.save(); c.translate(56, 410); c.rotate(this.ido * 3 * clamp(m.eges / 100, 0, 1)); c.strokeStyle = '#5a6068'; c.lineWidth = 4; for (let k = 0; k < 3; k++) { c.rotate(TAU / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(22, 0); c.stroke(); } c.restore(); }
    if (f.cseppolajozo && m.n > 1) for (const [cx, cy] of [[1000, GEP.y - 40], [1104, GEP.y - 40], [1450, GEP.y - 40]]) {   // csöpögés a cseppszám szerint
      const h = (t * (0.5 + 3 * s.olajCsepp) + cx * 0.01) % 1; c.fillStyle = 'rgba(214,150,40,.9)'; c.fillRect(cx - 1, cy - 2 + h * 8, 2, 3);
    }
  }

  /** A fűtősegéd a kazán jobb oldalán; ha dolgozik, a lapátolás ütemére hajol. */
  futo(c, s) {
    const x = 662, dolg = s.futoBe, hajl = dolg && s.ajto > 0 ? Math.sin((1 - s.ajto / 0.9) * Math.PI) * 0.35 : 0, lg = dolg ? 0 : Math.sin(this.ido * 1.3) * 0.02;
    c.save(); c.translate(x, PADLO); c.fillStyle = '#1c2533';
    c.fillRect(-13, -64, 10, 64); c.fillRect(3, -64, 10, 64); c.fillStyle = '#0d0d0f'; c.fillRect(-15, -6, 14, 6); c.fillRect(2, -6, 14, 6);
    c.translate(0, -62); c.rotate(-hajl + lg);
    c.fillStyle = '#2b3a52'; c.beginPath(); c.roundRect(-17, -62, 34, 64, 6); c.fill(); c.fillStyle = '#3d2a1a'; c.fillRect(-17, -10, 34, 6);
    c.fillStyle = '#c99a78'; c.beginPath(); c.arc(0, -74, 11, 0, TAU); c.fill(); c.fillStyle = '#1a1a1d'; c.beginPath(); c.ellipse(0, -82, 13, 6, 0, Math.PI, TAU); c.fill(); c.fillRect(-15, -83, 22, 3);
    c.strokeStyle = '#2b3a52'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, -52); c.lineTo(-24, -24); c.moveTo(10, -52); c.lineTo(2, -22); c.stroke();
    if (!dolg) { c.strokeStyle = '#7a5a36'; c.lineWidth = 5; c.beginPath(); c.moveTo(-26, -20); c.lineTo(-20, 58); c.stroke(); c.fillStyle = '#4a5058'; c.beginPath(); c.moveTo(-28, 50); c.lineTo(-12, 50); c.lineTo(-14, 64); c.lineTo(-27, 64); c.closePath(); c.fill(); }
    c.lineCap = 'butt'; c.restore();
  }

  mutato(c, x, y, r, a, v = 2.4) {
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(-r * 0.22, -v + 2); c.lineTo(r, 2); c.lineTo(-r * 0.22, v + 2); c.fill();
    c.fillStyle = '#16130f'; c.beginPath(); c.moveTo(-r * 0.25, -v); c.lineTo(r, 0); c.lineTo(-r * 0.25, v); c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#b58d36'; c.beginPath(); c.arc(x, y, v * 1.9, 0, TAU); c.fill(); c.fillStyle = '#3e2c0a'; c.beginPath(); c.arc(x, y, v * 0.8, 0, TAU); c.fill();
  }

  mutatok(c, sim, s, m) {
    const ert = { mano: `${hu(m.p, 1)} bar`, ho: `${hu(Math.round(m.T))} °C`, ford: `${hu(Math.round(m.n))}/perc`, torony: `${hu(Math.round(s.torony))} m³` };
    c.font = '600 13px ui-monospace,Menlo,Consolas,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const q of this.MU || MUSZER) {
      const v = this.sima[q.id] ?? 0, rez = q.id === 'mano' && m.n > 5 ? Math.sin(this.ido * m.n / 60 * TAU * 2) * 0.006 : 0;
      this.mutato(c, q.x, MY, MR - 9, 0.75 * Math.PI + (clamp(v / q.max, -0.02, 1.04) + rez) * 1.5 * Math.PI);
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, MY, MR - 4, 1.15 * Math.PI, 1.55 * Math.PI); c.stroke();
      const baj = q.id === 'mano' && m.p > 9.2 || q.id === 'ford' && m.n > 112 || q.id === 'torony' && m.toronyAr < 0.1;
      c.fillStyle = baj ? '#ff7a66' : '#ffcf7a'; c.fillText(ert[q.id], q.x, 227.5);
    }
  }

  gepMozgo(c, sim, s, m, fazis, fok = 0) {
    const y = GEP.y, fx = GEP.fx, R = GEP.fr, k = GEP.kar, co = Math.cos(fazis), si = Math.sin(fazis);
    const px = fx + k * co, py = y + k * si;                                                     // forgattyúcsap
    const kfx = px - Math.sqrt(GEP.hajto ** 2 - (k * si) ** 2), szx = px + Math.sqrt(GEP.szRud ** 2 - (k * si) ** 2);
    if (!fok) {
    // regulátor: a röpsúlyok a fordulattal emelkednek
    const rx = 962, ry0 = 316, phi = 0.3 + 0.75 * clamp(m.n / 120, 0, 1), kar = 62, forg = fazis * 3;
    this.cso(c, rx - 4, 300, 8, 152, 1, 'acel'); c.fillStyle = '#c39a40'; c.beginPath(); c.arc(rx, 300, 7, 0, TAU); c.fill();
    const hy = ry0 + 2 * kar * Math.cos(phi) * 0.62; this.cso(c, rx - 10, hy - 6, 20, 12, 1, 'sarga');
    for (const e of [1, -1]) { const d = Math.cos(forg) * e, bx = rx + Math.sin(phi) * kar * d, by = ry0 + Math.cos(phi) * kar; c.strokeStyle = '#8a9099'; c.lineWidth = 4; c.beginPath(); c.moveTo(rx, ry0); c.lineTo(bx, by); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx, by); c.lineTo(rx + 6 * d, hy); c.stroke();
      const gr = c.createRadialGradient(bx - 4, by - 5, 1, bx, by, 14); gr.addColorStop(0, '#f6e09a'); gr.addColorStop(0.6, '#c39a40'); gr.addColorStop(1, '#6b4e16'); c.fillStyle = gr; c.beginPath(); c.arc(bx, by, 13, 0, TAU); c.fill(); }
    if (s.fejl.regulator) { c.strokeStyle = '#8a9099'; c.lineWidth = 3; c.beginPath(); c.moveTo(rx - 10, hy); c.lineTo(848, hy - 20); c.lineTo(830, 306); c.stroke(); const cy = lerp(430, 330, clamp((s.regNy - 1) / 13, 0, 1)); c.fillStyle = s.regAuto ? '#e8b656' : '#6b7078'; c.beginPath(); c.moveTo(1004, cy); c.lineTo(1018, cy - 7); c.lineTo(1018, cy + 7); c.closePath(); c.fill(); c.strokeStyle = '#3a3f46'; c.lineWidth = 2; c.beginPath(); c.moveTo(1022, 330); c.lineTo(1022, 430); c.stroke(); }
    if (s.fejl.regulator) {                                                                  // csúszósúly a karon, olajfék a hüvely alatt
      const t = 0.12 + 0.4 * (1 - s.regErz), wx = lerp(848, rx - 10, t), wy = lerp(hy - 20, hy, t);
      const gr = c.createLinearGradient(wx - 8, 0, wx + 8, 0); gr.addColorStop(0, '#6b4e16'); gr.addColorStop(0.4, '#f3dc92'); gr.addColorStop(1, '#7c5c1c'); c.fillStyle = gr; c.beginPath(); c.roundRect(wx - 8, wy - 9, 16, 18, 3); c.fill();
      this.vas(c, 995, 466, 18, 34, 3, 1); c.strokeStyle = '#8a9099'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(rx + 10, hy); c.lineTo(1004, hy); c.lineTo(1004, 466 - 4 + (hy - 370) * 0.15); c.stroke();
      c.save(); c.translate(1004, 503); c.rotate(s.regFek * 5); c.fillStyle = '#a3261d'; c.fillRect(-7, -2, 14, 4); c.restore();
    }
    }
    // lendkerék (az akna a talp alatt eltakarja)
    c.save(); c.beginPath(); c.rect(fx - R - 20, y - R - 20, R * 2 + 40, 716 - (y - R - 20)); c.clip();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(fx + 6, y + 8, R + 3, 0, TAU); c.arc(fx + 6, y + 8, R - 34, 0, TAU, true); c.fill();
    c.save(); c.translate(fx, y); c.rotate(fazis);
    for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); const gr = c.createLinearGradient(0, -9, 0, 9); gr.addColorStop(0, '#454b53'); gr.addColorStop(0.5, '#2a2e34'); gr.addColorStop(1, '#131519'); c.fillStyle = gr; c.beginPath(); c.moveTo(20, -12); c.lineTo(R - 28, -7); c.lineTo(R - 28, 7); c.lineTo(20, 12); c.closePath(); c.fill(); }
    c.restore();
    let gr = c.createRadialGradient(fx, y, R - 36, fx, y, R + 2); gr.addColorStop(0, '#15171b'); gr.addColorStop(0.3, '#3d434b'); gr.addColorStop(0.65, '#2a2e34'); gr.addColorStop(1, '#0e0f12'); c.fillStyle = gr; c.beginPath(); c.arc(fx, y, R, 0, TAU); c.arc(fx, y, R - 34, 0, TAU, true); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2; c.beginPath(); c.arc(fx, y, R - 2, 1.05 * Math.PI, 1.7 * Math.PI); c.stroke();
    c.save(); c.translate(fx, y); c.rotate(fazis); c.fillStyle = '#c9a24a'; c.fillRect(R - 30, -3, 24, 6); c.restore();               // jel a koszorún: látszik a forgás
    c.restore();
    c.fillStyle = '#2a2e34'; c.beginPath(); c.arc(fx, y, 34, 0, TAU); c.fill(); c.strokeStyle = '#0b0c0e'; c.lineWidth = 2; c.stroke();
    // excenterrúd a tolattyúhoz
    const ex = fx + 18 * Math.cos(fazis + 1.9), ey = y + 18 * Math.sin(fazis + 1.9), tx = 884 + 10 * Math.cos(fazis + 1.9), ty = y - hmOf(s.fejl, fok) - 25;
    c.strokeStyle = '#70767e'; c.lineWidth = 5; c.beginPath(); c.moveTo(ex, ey); c.lineTo(tx + 60, ty); c.lineTo(tx, ty); c.stroke();
    // dugattyúrúd, keresztfej, hajtórúd
    this.cso(c, 912, y - 5, kfx - 912, 10, 0, 'acel'); this.cso(c, szx, y - 5, 1586 - szx + 4, 10, 0, 'acel');
    const rud = (ax, ay, bx, by) => { const a = Math.atan2(by - ay, bx - ax), l = Math.hypot(bx - ax, by - ay); c.save(); c.translate(ax, ay); c.rotate(a); const g2 = c.createLinearGradient(0, -9, 0, 9); g2.addColorStop(0, '#5c626a'); g2.addColorStop(0.35, '#dfe3e8'); g2.addColorStop(0.6, '#9aa0a8'); g2.addColorStop(1, '#3c4046'); c.fillStyle = g2; c.beginPath(); c.moveTo(0, -8); c.lineTo(l, -11); c.lineTo(l, 11); c.lineTo(0, 8); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.stroke(); c.restore(); };
    rud(szx, y, px, py); rud(kfx, y, px, py);
    for (const x of [kfx, szx]) { this.vas(c, x - 22, y - 20, 44, 40, 5, 1); c.fillStyle = '#c39a40'; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); c.fillStyle = '#3e2c0a'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); }
    // forgattyú
    c.save(); c.translate(fx, y); c.rotate(fazis); gr = c.createLinearGradient(0, -20, 0, 20); gr.addColorStop(0, '#5a6068'); gr.addColorStop(1, '#22252a'); c.fillStyle = gr; c.beginPath(); c.roundRect(-24, -22, k + 46, 44, 22); c.fill(); c.strokeStyle = '#0b0c0e'; c.lineWidth = 2; c.stroke(); c.restore();
    c.fillStyle = '#c9ced4'; c.beginPath(); c.arc(px, py, 13, 0, TAU); c.fill(); c.fillStyle = '#5c626a'; c.beginPath(); c.arc(px, py, 6, 0, TAU); c.fill();
    c.fillStyle = '#8a9099'; c.beginPath(); c.arc(fx, y, 12, 0, TAU); c.fill();
    // olajozó kanna
    c.save(); c.translate(985, 640); const gr2 = c.createLinearGradient(-16, 0, 16, 0); gr2.addColorStop(0, '#6b4e16'); gr2.addColorStop(0.35, '#f3dc92'); gr2.addColorStop(1, '#7c5c1c'); c.fillStyle = gr2; c.beginPath(); c.moveTo(-16, 14); c.lineTo(-12, -8); c.lineTo(12, -8); c.lineTo(16, 14); c.closePath(); c.fill(); c.strokeStyle = '#3e2c0a'; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = '#c39a40'; c.lineWidth = 3; c.beginPath(); c.moveTo(4, -8); c.lineTo(22, -32); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.arc(-16, 2, 9, 0.5 * Math.PI, 1.5 * Math.PI); c.stroke();
    if (s.ken < 0.2) { c.fillStyle = `rgba(255,90,70,${0.5 + 0.5 * Math.sin(this.ido * 6)})`; c.beginPath(); c.arc(22, -36, 4, 0, TAU); c.fill(); }
    c.restore();
  }

  /* ================= városnézet az oldalsávon ================= */
  varos(c, w, h, sim) {
    const s = sim.s, m = sim.m, ora = s.ora, nf = napfeny(ora), [r, g, b] = egSzin(ora), fold = h - 16;
    let gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgb(${Math.round(r * 0.6)},${Math.round(g * 0.7)},${Math.round(b * 0.9)})`); gr.addColorStop(1, `rgb(${Math.min(255, r + 50)},${Math.min(255, g + 36)},${b})`); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    if (nf < 0.5) { c.fillStyle = `rgba(255,255,255,${0.9 * (1 - nf * 2)})`; for (let i = 0; i < 40; i++) c.fillRect(veletlen(i) * w, veletlen(i + 50) * h * 0.6, 1.3, 1.3); }
    const nx = w * (0.1 + 0.8 * clamp((ora - 5) / 15, 0, 1)), ny = h * 0.75 - Math.sin(clamp((ora - 5) / 15, 0, 1) * Math.PI) * h * 0.6;
    if (nf > 0.02) { c.fillStyle = `rgba(255,${Math.round(190 + 50 * nf)},${Math.round(120 + 100 * nf)},${0.5 + 0.5 * nf})`; c.beginPath(); c.arc(nx, ny, 9, 0, TAU); c.fill(); } else { c.fillStyle = '#e8e4cf'; c.beginPath(); c.arc(w * 0.82, h * 0.2, 8, 0, TAU); c.fill(); }
    const sot = (a, bb) => `rgb(${Math.round(lerp(a * 0.3, a, nf))},${Math.round(lerp(bb * 0.32, bb, nf))},${Math.round(lerp(bb * 0.45, bb * 0.9, nf))})`;
    c.fillStyle = sot(70, 96); c.beginPath(); c.moveTo(0, fold); for (let x = 0; x <= w; x += 20) c.lineTo(x, fold - 14 - 10 * Math.sin(x * 0.02) - 6 * Math.sin(x * 0.07)); c.lineTo(w, fold); c.fill();
    // víztorony
    const tx = w * 0.2, tw = 46, th = 42, ty = fold - 96; c.fillStyle = sot(60, 66);
    for (const dx of [-16, 0, 16]) c.fillRect(tx + dx - 2, ty + th, 4, fold - ty - th); c.beginPath(); c.moveTo(tx - 18, fold - 30); c.lineTo(tx + 18, fold - 60); c.moveTo(tx + 18, fold - 30); c.lineTo(tx - 18, fold - 60); c.strokeStyle = sot(60, 66); c.lineWidth = 2; c.stroke();
    c.beginPath(); c.roundRect(tx - tw / 2, ty, tw, th, 5); c.fill(); c.beginPath(); c.moveTo(tx - tw / 2 - 3, ty); c.lineTo(tx, ty - 14); c.lineTo(tx + tw / 2 + 3, ty); c.fill();
    const a = clamp(m.toronyAr, 0, 1); c.fillStyle = a < 0.12 ? '#d2523f' : '#58aee2'; c.fillRect(tx - tw / 2 + 4, ty + th - 4 - (th - 8) * a, tw - 8, (th - 8) * a); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.strokeRect(tx - tw / 2 + 4, ty + 4, tw - 8, th - 8);
    if (s.fejl.torony3) { const x2 = w * 0.07; c.fillStyle = sot(60, 66); for (const dx of [-9, 0, 9]) c.fillRect(x2 + dx - 1.5, fold - 60, 3, 60); c.beginPath(); c.roundRect(x2 - 15, fold - 88, 30, 30, 4); c.fill(); }
    if (s.fejl.ontozes) { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? sot(70, 120) : sot(60, 100); c.fillRect(w * 0.02 + i * 6, fold - 4, 5, 4); } }
    if (s.fejl.gyar) { const fx = w - 34; c.fillStyle = sot(70, 60); c.fillRect(fx, fold - 24, 30, 24); c.fillRect(fx + 20, fold - 46, 6, 22); c.fillStyle = 'rgba(160,160,160,.35)'; c.beginPath(); c.arc(fx + 26, fold - 52, 6, 0, TAU); c.arc(fx + 32, fold - 60, 8, 0, TAU); c.fill(); }
    // házak: a lakosság szerint
    const db = clamp(Math.round(sim.sz.lakos * (s.alap / sim.sz.alap) / 700), 4, 18), x0 = w * 0.36, hely = (w - x0 - 6) / db, fogy = clamp(m.igeny / (s.alap * 2), 0, 1);
    for (let i = 0; i < db; i++) {
      const hw = hely * 0.8, hh = 16 + veletlen(i + 3) * 22, hx = x0 + i * hely, hy = fold - hh; c.fillStyle = sot(120 + veletlen(i) * 40, 100 + veletlen(i + 8) * 30); c.fillRect(hx, hy, hw, hh);
      c.fillStyle = sot(110, 52); c.beginPath(); c.moveTo(hx - 2, hy); c.lineTo(hx + hw / 2, hy - 9 - veletlen(i + 5) * 6); c.lineTo(hx + hw + 2, hy); c.fill();
      const eg = nf < 0.5 && veletlen(i * 7 + Math.floor(ora * 2)) < 0.25 + fogy * 0.7; c.fillStyle = eg ? '#ffd27a' : sot(40, 56); c.fillRect(hx + hw * 0.3, hy + 5, Math.max(3, hw * 0.3), 6);
    }
    c.fillStyle = sot(46, 60); c.fillRect(0, fold, w, h - fold);
    if (sim.aktiv('tuz')) { const hx = x0 + hely * 2; for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,${120 + i * 20},40,${0.8 - i * 0.12})`; c.beginPath(); c.arc(hx + Math.sin(this.ido * 7 + i) * 4, fold - 30 - i * 7, 8 - i, 0, TAU); c.fill(); } }
    if (m.ki < m.igeny * 0.97) { c.fillStyle = 'rgba(210,60,40,.25)'; c.fillRect(0, 0, w, h); }
    c.fillStyle = 'rgba(8,12,20,.6)'; c.fillRect(0, 0, w, 18); c.fillStyle = '#ebe6da'; c.font = '600 11px system-ui,sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(`${sim.sz.varos} · ${napszak(ora)}`, 6, 9.5);
    c.textAlign = 'right'; c.fillText(`${hu(Math.round(sim.sz.lakos * s.alap / sim.sz.alap / 10) * 10)} lakos`, w - 6, 9.5);
  }

  /** Az írókészülék görbéi: nyomás, toronyszint, szállítás és fogyasztás az elmúlt 24 órában. */
  iro(c, w, h, sim) {
    const l = sim.s.iro || [], pm = sim.kt.szelep + 1, qm = Math.max(50, ...l.map(x => Math.max(x[2], x[3]))) * 1.1; c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, h * i / 4); c.lineTo(w, h * i / 4); c.stroke(); }
    const vonal = (k, max, szin) => { c.strokeStyle = szin; c.lineWidth = 1.6; c.beginPath(); l.forEach((x, i) => { const px = w - (l.length - 1 - i) * w / 95, py = h - 2 - x[k] / max * (h - 4); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); };
    vonal(3, qm, '#c94f3d'); vonal(2, qm, '#5ee08a'); vonal(1, 1, '#5fb4e6'); vonal(0, pm, '#e8b656');
  }

  /** A várható fogyasztás oszlopai (telefonnal). */
  elore(c, w, h, sim) {
    const l = sim.elorejelzes(8, 0.5), max = Math.max(...l, sim.m.Q, 50) * 1.1, ow = w / l.length; c.clearRect(0, 0, w, h);
    l.forEach((v, i) => { c.fillStyle = v > sim.s.alap * 1.45 ? '#e8b656' : '#3f6f9e'; const hh = v / max * (h - 12); c.fillRect(i * ow + 1, h - 12 - hh, ow - 2, hh); });
    const qy = h - 12 - sim.m.Q / max * (h - 12); c.strokeStyle = '#5ee08a'; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(0, qy); c.lineTo(w, qy); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#8f8a7e'; c.font = '10px system-ui,sans-serif'; c.textBaseline = 'bottom'; c.textAlign = 'left'; for (let o = 0; o <= 8; o += 2) c.fillText(`+${o}h`, o * 2 * ow + 1, h);
  }
}
