/* HGWS Arcade – Cable Horror: kutatás és tervezőállomás.
   Saját processzor, GPU-lapka, videókártya, memóriamodul és alaplap rácsra rakott elemekből. Az elemek forgathatók, a szomszédok
   bónuszt vagy levonást adnak egymásnak; az ert() a tervből kiszámolja a kész alkatrész adatait (ez kerül a mentésbe, így egy
   későbbi egyensúlyozás a már legyártott alkatrészeken nem változtat). A felület a szerver.js-től kapott API-n át fizet és ment. */
window.CHT = (() => {
  'use strict';
  const ft = v => Math.round(v).toLocaleString('hu-HU') + ' Ft', nm = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('hu-HU'), r100 = v => Math.round(v / 100) * 100;
  const clean = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 28);

  /* ---------- kutatások ---------- */
  const RG = { fab: 'Gyártás', cpu: 'Processzor', gpu: 'Videókártya', ram: 'Memória', mb: 'Alaplap' };
  const RES = {
    alap: { n: 'Chiptervezés alapjai', g: 'fab', c: 20, d: 'Saját processzor · 28 nm · 8 × 6-os szilíciumlap' },
    n14: { n: '14 nm-es gyártás', g: 'fab', c: 150, p: 'alap', d: '+12% órajel · −25% fogyasztás' }, n7: { n: '7 nm-es gyártás', g: 'fab', c: 800, p: 'n14', d: '+25% órajel · −45% fogyasztás' },
    n5: { n: '5 nm-es gyártás', g: 'fab', c: 3000, p: 'n7', d: '+33% órajel · −55% fogyasztás' }, n3: { n: '3 nm-es gyártás', g: 'fab', c: 10000, p: 'n5', d: '+42% órajel · −62% fogyasztás' },
    d2: { n: 'Szilíciumlap 12 × 8', g: 'fab', c: 100, p: 'alap' }, d3: { n: 'Szilíciumlap 16 × 10', g: 'fab', c: 600, p: 'd2' }, d4: { n: 'Szilíciumlap 20 × 12', g: 'fab', c: 2500, p: 'd3' }, d5: { n: 'Szilíciumlap 24 × 14', g: 'fab', c: 8000, p: 'd4' },
    pll: { n: 'Órajel-generátor (PLL)', g: 'fab', c: 120, p: 'alap', d: 'CPU-ba és GPU-ba' }, vr: { n: 'Beépített feszültségszabályzó', g: 'fab', c: 300, p: 'pll', d: 'CPU-ba és GPU-ba' },
    l2: { n: 'Másodszintű gyorsítótár', g: 'cpu', c: 40, p: 'alap' }, bus: { n: 'Belső sín (queue)', g: 'cpu', c: 60, p: 'alap' },
    pcore: { n: 'Teljesítménymag', g: 'cpu', c: 80, p: 'alap', d: '2 mag · 3,4 GHz' }, quad: { n: 'Négyes magblokk', g: 'cpu', c: 250, p: 'pcore', d: '4 mag · 3,0 GHz' },
    turbo: { n: 'Turbómag', g: 'cpu', c: 900, p: 'quad', d: '2 mag · 4,4 GHz' }, dense: { n: 'Sűrű magfürt', g: 'cpu', c: 2000, p: 'quad', d: '8 mag · 2,6 GHz' },
    ddr5: { n: 'DDR5', g: 'cpu', c: 500, p: 'alap', d: 'CPU-vezérlő, memóriamodul és alaplap' },
    ske: { n: 'SP-E foglalat licence', g: 'cpu', c: 400, p: 'pcore' }, skx: { n: 'LG-X foglalat licence', g: 'cpu', c: 400, p: 'pcore' },
    gpu: { n: 'GPU-tervezés alapjai', g: 'gpu', c: 120, p: 'alap', d: 'Saját GPU-lapka és alacsony profilú kártya' },
    gras: { n: 'Raszteregység', g: 'gpu', c: 150, p: 'gpu' }, gcac: { n: 'GPU-gyorsítótár', g: 'gpu', c: 200, p: 'gpu' },
    gsb: { n: 'Sűrű shader-tömb', g: 'gpu', c: 500, p: 'gras', d: '18 pont' }, gtz: { n: 'Tenzormag', g: 'gpu', c: 2500, p: 'gsb', d: '48 pont' },
    gmi2: { n: 'Memória-interfész 32 GB', g: 'gpu', c: 400, p: 'gpu' }, gmi3: { n: 'Memória-interfész 128 GB', g: 'gpu', c: 2000, p: 'gmi2' },
    vr4: { n: 'VRAM-chip 4 GB', g: 'gpu', c: 300, p: 'gpu' }, vr8: { n: 'VRAM-chip 8 GB', g: 'gpu', c: 1200, p: 'vr4' }, vr16: { n: 'VRAM-chip 16 GB', g: 'gpu', c: 4000, p: 'vr8' },
    gfh: { n: 'Teljes magasságú kártya', g: 'gpu', c: 250, p: 'gpu', d: '16 × 6 · 2U-s vagy magasabb házba' }, gxl: { n: 'Nagy kártya', g: 'gpu', c: 1500, p: 'gfh', d: '20 × 8 · 4U-s vagy magasabb házba' },
    gmulti: { n: 'Többchipes kártya', g: 'gpu', c: 1000, p: 'gfh' }, gf2: { n: 'Több ventilátoros hűtő', g: 'gpu', c: 300, p: 'gfh' }, gbl: { n: 'Turbinás hűtő', g: 'gpu', c: 350, p: 'gpu' },
    ghp: { n: 'Hőcsövek', g: 'gpu', c: 200, p: 'gpu' }, gcu: { n: 'Rézborda', g: 'gpu', c: 400, p: 'ghp' }, gvrm2: { n: 'Nagyáramú VRM', g: 'gpu', c: 600, p: 'gfh' }, ghpw: { n: 'Nagyáramú tápcsatlakozó', g: 'gpu', c: 600, p: 'gfh', d: '600 W egy csatlakozón' },
    ram: { n: 'Memóriatervezés', g: 'ram', c: 80, p: 'alap', d: 'Saját DDR3 és DDR4 modul' },
    rc4: { n: 'DRAM-chip 4 GB', g: 'ram', c: 200, p: 'ram' }, rc8: { n: 'DRAM-chip 8 GB', g: 'ram', c: 700, p: 'rc4' }, rc16: { n: 'DRAM-chip 16 GB', g: 'ram', c: 2000, p: 'rc8' }, rc32: { n: 'DRAM-chip 32 GB', g: 'ram', c: 6000, p: 'rc16' },
    recc: { n: 'ECC és regiszter', g: 'ram', c: 300, p: 'ram', d: 'ECC modul és ECC-s alaplap' }, rhs: { n: 'Hűtőborda a modulra', g: 'ram', c: 100, p: 'ram' }, rdbl: { n: 'Kétoldalas modul', g: 'ram', c: 400, p: 'ram' },
    mb: { n: 'Alaplaptervezés', g: 'mb', c: 100, p: 'alap', d: 'Saját mini alaplap' },
    mstd: { n: 'Szabvány méretű lap', g: 'mb', c: 200, p: 'mb', d: '14 × 10 · 2U' }, mext: { n: 'Bővített lap', g: 'mb', c: 800, p: 'mstd', d: '18 × 12 · 4U' }, mdup: { n: 'Dupla széles lap', g: 'mb', c: 2500, p: 'mext', d: '26 × 12 · dupla széles házba' },
    nic10: { n: '10G hálózati vezérlő', g: 'mb', c: 300, p: 'mb' }, nic40: { n: '40G hálózati vezérlő', g: 'mb', c: 1000, p: 'nic10' }, nic100: { n: '100G hálózati vezérlő', g: 'mb', c: 3000, p: 'nic40' } };

  /* ---------- gyártástechnológia, méretek, elemek ---------- */
  const NODE = [{ rs: 'alap', n: '28 nm', clk: 1, pw: 1, cc: 700 }, { rs: 'n14', n: '14 nm', clk: 1.12, pw: .75, cc: 1200 }, { rs: 'n7', n: '7 nm', clk: 1.25, pw: .55, cc: 2100 }, { rs: 'n5', n: '5 nm', clk: 1.33, pw: .45, cc: 3300 }, { rs: 'n3', n: '3 nm', clk: 1.42, pw: .38, cc: 5000 }];
  const DIE = [{ rs: 'alap', n: '8 × 6', w: 8, h: 6 }, { rs: 'd2', n: '12 × 8', w: 12, h: 8 }, { rs: 'd3', n: '16 × 10', w: 16, h: 10 }, { rs: 'd4', n: '20 × 12', w: 20, h: 12 }, { rs: 'd5', n: '24 × 14', w: 24, h: 14 }];
  const SK = { g: 'általános', e: 'SP-E', x: 'LG-X' }, SKR = { g: 'alap', e: 'ske', x: 'skx' }, DDRR = { 3: 'alap', 4: 'alap', 5: 'ddr5' }, DDRM = { 3: 1600, 4: 3200, 5: 5600 };
  const KIND = {
    cpu: { n: 'Processzor', i: '🧠', rs: 'alap', sizes: DIE, node: 1, lab: 'Szilíciumlap', fee: 5e4, blocks: {
      ce: { n: 'Takarékos magpár', s: 'Mag', w: 2, h: 2, col: 28, core: 2, ghz: 2.4, pw: 7 }, cp: { n: 'Teljesítménymag', s: 'Mag', w: 2, h: 3, col: 18, core: 2, ghz: 3.4, pw: 16, rs: 'pcore' },
      cq: { n: 'Négyes magblokk', s: 'Mag', w: 3, h: 3, col: 38, core: 4, ghz: 3.0, pw: 22, rs: 'quad' }, cx: { n: 'Turbómag', s: 'Mag', w: 3, h: 3, col: 8, core: 2, ghz: 4.4, pw: 30, rs: 'turbo' },
      cd: { n: 'Sűrű magfürt', s: 'Mag', w: 4, h: 3, col: 48, core: 8, ghz: 2.6, pw: 30, rs: 'dense' },
      l3: { n: 'L3 gyorsítótár', s: 'L3', w: 4, h: 2, col: 330, l3: 1 }, l2: { n: 'L2 gyorsítótár', s: 'L2', w: 1, h: 2, col: 300, l2: 1, rs: 'l2' }, bus: { n: 'Belső sín', s: 'Sín', w: 1, h: 3, col: 150, bus: 1, rs: 'bus' },
      mc: { n: 'Memóriavezérlő DDR3/DDR4', s: 'DDR4', w: 4, h: 1, col: 55, mc: [3, 4], edge: 1 }, mc5: { n: 'Memóriavezérlő DDR5', s: 'DDR5', w: 4, h: 1, col: 65, mc: [5], edge: 1, rs: 'ddr5' },
      io: { n: 'PCIe és I/O', s: 'I/O', w: 2, h: 3, col: 280, io: 1, edge: 1 }, pll: { n: 'Órajel-generátor', s: 'PLL', w: 1, h: 1, col: 190, pll: 1, rs: 'pll' }, vr: { n: 'Feszültségszabályzó', s: 'VR', w: 1, h: 2, col: 100, vr: 1, rs: 'vr' } } },
    gchip: { n: 'GPU-lapka', i: '🔳', rs: 'gpu', sizes: DIE, node: 1, lab: 'Szilíciumlap', fee: 6e4, blocks: {
      sa: { n: 'Shader-tömb', s: 'Shader', w: 3, h: 3, col: 200, arr: 10, pw: 25 }, sb: { n: 'Sűrű shader-tömb', s: 'Shader+', w: 3, h: 3, col: 215, arr: 18, pw: 38, rs: 'gsb' }, tz: { n: 'Tenzormag', s: 'Tenzor', w: 4, h: 4, col: 255, arr: 48, pw: 85, rs: 'gtz' },
      ras: { n: 'Raszteregység', s: 'Raszter', w: 2, h: 2, col: 20, ras: 1, rs: 'gras' }, gc: { n: 'Gyorsítótár', s: 'Cache', w: 2, h: 2, col: 330, gc: 1, rs: 'gcac' },
      mi: { n: 'Memória-interfész 8 GB', s: 'VRAM 8', w: 4, h: 1, col: 55, mi: 8, edge: 1 }, mi2: { n: 'Memória-interfész 32 GB', s: 'VRAM 32', w: 4, h: 1, col: 62, mi: 32, edge: 1, rs: 'gmi2' }, mi3: { n: 'Memória-interfész 128 GB', s: 'VRAM 128', w: 4, h: 1, col: 70, mi: 128, edge: 1, rs: 'gmi3' },
      out: { n: 'PCIe és kimenet', s: 'I/O', w: 2, h: 2, col: 280, io: 1, edge: 1 }, pll: { n: 'Órajel-generátor', s: 'PLL', w: 1, h: 1, col: 190, pll: 1, rs: 'pll' }, vr: { n: 'Feszültségszabályzó', s: 'VR', w: 1, h: 2, col: 100, vr: 1, rs: 'vr' } } },
    gpu: { n: 'Videókártya', i: '🎮', rs: 'gpu', lab: 'Kártyaméret', fee: 4e4, sizes: [{ rs: 'gpu', n: 'Alacsony profilú · 12 × 4', w: 12, h: 4, u: 1, k: .7 }, { rs: 'gfh', n: 'Teljes magasságú · 16 × 6', w: 16, h: 6, u: 2, k: 1 }, { rs: 'gxl', n: 'Nagy · 20 × 8', w: 20, h: 8, u: 4, k: 1.5 }], blocks: {
      v2: { n: 'VRAM-chip 2 GB', s: '2 GB', w: 1, h: 2, col: 160, vram: 2, c: 5e3 }, v4: { n: 'VRAM-chip 4 GB', s: '4 GB', w: 1, h: 2, col: 170, vram: 4, c: 9e3, rs: 'vr4' }, v8: { n: 'VRAM-chip 8 GB', s: '8 GB', w: 1, h: 2, col: 180, vram: 8, c: 16e3, rs: 'vr8' }, v16: { n: 'VRAM-chip 16 GB', s: '16 GB', w: 1, h: 2, col: 190, vram: 16, c: 3e4, rs: 'vr16' },
      vrm: { n: 'VRM-fázis 80 W', s: 'VRM', w: 1, h: 2, col: 30, vrm: 80, c: 2e3 }, vrm2: { n: 'Nagyáramú VRM 160 W', s: 'VRM+', w: 1, h: 2, col: 15, vrm: 160, c: 5e3, rs: 'gvrm2' },
      pc: { n: 'Tápcsatlakozó 150 W', s: '150 W', w: 1, h: 2, col: 60, pin: 150, c: 1500, edge: 1 }, pc6: { n: 'Nagyáramú csatlakozó 600 W', s: '600 W', w: 1, h: 3, col: 50, pin: 600, c: 6e3, edge: 1, rs: 'ghpw' } } },
    ram: { n: 'Memóriamodul', i: '🧩', rs: 'ram', lab: 'Modul', fee: 3e4, sizes: [{ rs: 'ram', n: 'Egyoldalas · 14 × 3', w: 14, h: 3 }, { rs: 'rdbl', n: 'Kétoldalas · 14 × 6', w: 14, h: 6 }], blocks: {
      dr: { n: 'DRAM-chip', s: 'DRAM', w: 2, h: 2, col: 215, dram: 1 }, spd: { n: 'SPD-chip', s: 'SPD', w: 1, h: 1, col: 60, spd: 1 }, pm: { n: 'Tápvezérlő (PMIC)', s: 'PMIC', w: 1, h: 1, col: 20, pmic: 1 }, rcd: { n: 'Regiszter (ECC)', s: 'RCD', w: 2, h: 1, col: 290, rcd: 1, rs: 'recc' } } },
    mb: { n: 'Alaplap', i: '🟩', rs: 'mb', lab: 'Lapméret', fee: 6e4, sizes: [{ rs: 'mb', n: 'Mini · 10 × 8 · 1U', w: 10, h: 8, u: 1 }, { rs: 'mstd', n: 'Szabvány · 14 × 10 · 2U', w: 14, h: 10, u: 2 }, { rs: 'mext', n: 'Bővített · 18 × 12 · 4U', w: 18, h: 12, u: 4 }, { rs: 'mdup', n: 'Dupla széles · 26 × 12 · 2U', w: 26, h: 12, u: 2, wide: 1 }], blocks: {
      sk: { n: 'CPU-foglalat', s: 'CPU', w: 3, h: 3, col: 45, sock: 1 }, rb: { n: 'RAM-foglalatpár', s: 'RAM', w: 1, h: 4, col: 215, rslot: 2 }, pe: { n: 'PCIe-hely', s: 'PCIe', w: 1, h: 4, col: 280, pci: 1 },
      vrm: { n: 'CPU-tápegység (VRM)', s: 'VRM', w: 1, h: 3, col: 20, vrm: 1 }, cs: { n: 'Lapkakészlet', s: 'Chipset', w: 2, h: 2, col: 330, chip: 1 },
      n1: { n: 'Hálózati vezérlő 1G', s: '1G', w: 1, h: 1, col: 120, nic: 1000, c: 2e3, edge: 1 }, n10: { n: 'Hálózati vezérlő 10G', s: '10G', w: 1, h: 1, col: 135, nic: 10000, c: 15e3, edge: 1, rs: 'nic10' }, n40: { n: 'Hálózati vezérlő 40G', s: '40G', w: 1, h: 1, col: 150, nic: 40000, c: 6e4, edge: 1, rs: 'nic40' }, n100: { n: 'Hálózati vezérlő 100G', s: '100G', w: 1, h: 1, col: 165, nic: 100000, c: 18e4, edge: 1, rs: 'nic100' } } } };
  const DRAM = [{ gb: 1, c: 1500 }, { gb: 2, c: 2600 }, { gb: 4, c: 4500, rs: 'rc4' }, { gb: 8, c: 7500, rs: 'rc8' }, { gb: 16, c: 13e3, rs: 'rc16' }, { gb: 32, c: 24e3, rs: 'rc32' }];
  const HS = { pas: { n: 'Passzív borda', cap: 90, c: 5e3 }, f1: { n: 'Egy ventilátor', cap: 180, sc: 1, c: 9e3 }, f2: { n: 'Két ventilátor', cap: 320, sc: 1, c: 15e3, rs: 'gf2', u: 2 }, f3: { n: 'Három ventilátor', cap: 480, sc: 1, c: 22e3, rs: 'gf2', u: 4 }, bl: { n: 'Turbina', cap: 260, sc: 1, c: 14e3, rs: 'gbl' } };
  const HCOL = ['#22262d', '#c9ced6', '#d33b3b', '#2f7de0', '#2fa85a', '#e8b656', '#8a4fd6', '#f2f2f2'];

  /* ---------- geometria ---------- */
  const chipFp = c => { const a = c ? c.area : 0; return a <= 60 ? 2 : a <= 170 ? 3 : 4; };
  const blk = (kind, t, chips) => { if (kind === 'gpu' && t[0] === '#') { const c = chips && chips[t.slice(1)], f = chipFp(c); return { n: c ? c.name : 'GPU-lapka', s: c ? c.name : 'GPU', w: f, h: f, col: 250, chip: c || { pts: 0, w: 0, mhz: 0, maxV: 0, c: 0, area: 0 }, gone: !c }; } return KIND[kind].blocks[t]; };
  const rc = (kind, it, chips) => { const B = blk(kind, it.t, chips), r = it.r & 1; return { x: it.x, y: it.y, w: r ? B.h : B.w, h: r ? B.w : B.h }; };
  const adj = (a, b) => (a.x + a.w === b.x || b.x + b.w === a.x) ? Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0 : (a.y + a.h === b.y || b.y + b.h === a.y) ? Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0 : false;
  const gap = (a, b) => Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));
  const onEdge = (r, W, H) => r.x === 0 || r.y === 0 || r.x + r.w === W || r.y + r.h === H;
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const sizeOf = d => KIND[d.kind].sizes[d.size] || KIND[d.kind].sizes[0];
  function canPut(d, it, skip, chips) { const S = sizeOf(d), r = rc(d.kind, it, chips); if (r.x < 0 || r.y < 0 || r.x + r.w > S.w || r.y + r.h > S.h) return false; return !d.items.some(o => o !== skip && hit(r, rc(d.kind, o, chips))); }

  /* ---------- kiértékelés: terv → alkatrész ---------- */
  // visszaad: { err: [hibák], spec: az alkatrész adatai, st: [[címke, érték]], mk: elemenkénti felirat és előjel, ln: szomszédsági jelek }
  function ert(d, chips) { const K = KIND[d.kind], S = sizeOf(d), N = NODE[d.node || 0], its = d.items.map(it => ({ it, B: blk(d.kind, it.t, chips), r: rc(d.kind, it, chips) })), err = [], mk = new Map(), ln = [], area = S.w * S.h, o = d.opt || {};
    const nb = (a, f) => its.filter(b => b !== a && f(b.B) && adj(a.r, b.r)), link = (a, b, good) => ln.push([a.r, b.r, good]), edgeChk = () => { for (const a of its) if (a.B.edge && !onEdge(a.r, S.w, S.h)) { err.push(a.B.n + ': a szélére kell kerülnie'); mk.set(a.it, { t: '✕', s: -1 }); } };
    edgeChk(); const dieC = () => area * N.cc * (1 + area / 400);
    if (d.kind === 'cpu' || d.kind === 'gchip') { const cpu = d.kind === 'cpu', main = its.filter(a => cpu ? a.B.core : a.B.arr), plls = its.filter(a => a.B.pll); let tw = 0, tc = 0, sg = 0, pts = 0, sm = 0;
      const mcs = its.filter(a => (cpu ? a.B.mc : a.B.mi) && onEdge(a.r, S.w, S.h)), ios = its.filter(a => a.B.io && onEdge(a.r, S.w, S.h)), mcL3 = cpu && mcs.some(a => nb(a, B => B.l3).length);
      for (const a of main) { let m = 1, pm = 1, pw = 1; const add = (l, v, isP) => { for (const b of l) link(a, b, v > 0); if (l.length) { if (isP) pm += v; else m += v; } return l.length; };
        if (cpu) { const c3 = add(nb(a, B => B.l3).slice(0, 1), .08), bs = add(nb(a, B => B.bus).slice(0, 1), .04); add(nb(a, B => B.l2).slice(0, 1), .03); if (!c3 && !bs) m -= .12; const co = nb(a, B => B.core).slice(0, 3); for (const b of co) link(a, b, false); m -= .03 * co.length; add(nb(a, B => B.io).slice(0, 1), -.04); if (mcL3) m += .02; }
        else { add(nb(a, B => B.ras).slice(0, 1), .1, 1); add(nb(a, B => B.gc).slice(0, 1), .06, 1); const co = nb(a, B => B.arr).slice(0, 3); for (const b of co) link(a, b, false); m -= .04 * co.length; }
        if (plls.some(p => gap(a.r, p.r) <= 3)) m += cpu ? .05 : .06; const v = nb(a, B => B.vr).slice(0, 1); for (const b of v) link(a, b, true); if (v.length) pw = .85;
        if (cpu) { tc += a.B.core; sg += a.B.core * a.B.ghz * m * N.clk; mk.set(a.it, { t: nm(a.B.ghz * m * N.clk), s: Math.sign(m - 1) }); } else { const p = a.B.arr * pm * N.clk; pts += p; sm += m; mk.set(a.it, { t: nm(p, 0), s: Math.sign(pm * m - 1) }); }
        tw += a.B.pw * pw * N.pw; }
      tw += its.filter(a => !a.B.core && !a.B.arr).length * 2 * N.pw;
      if (!main.length) err.push(cpu ? 'Legalább egy mag kell' : 'Legalább egy shader-tömb kell'); if (!mcs.length) err.push(cpu ? 'Memóriavezérlő kell a lapka szélére' : 'Memória-interfész kell a lapka szélére'); if (!ios.length) err.push('PCIe és I/O blokk kell a lapka szélére');
      const c = r100(dieC() + 3000), fee = r100(K.fee * (1 + (d.node || 0)) + area * 800);
      if (cpu) { const ghz = tc ? Math.round(sg / tc * 10) / 10 : 0, ddr = [...new Set(mcs.flatMap(a => a.B.mc))].sort(), sk = o.sk || 'g';
        return { err, mk, ln, fee, spec: { k: 'cpu', sk, c, w: Math.max(5, Math.round(tw)), v: tc, ghz, ddr }, st: [['Magok', tc], ['Órajel', nm(ghz) + ' GHz'], ['Fogyasztás', Math.round(tw) + ' W'], ['Memória', ddr.map(x => 'DDR' + x).join(' / ') || '–'], ['Foglalat', SK[sk]], ['Darabár', ft(c)]] }; }
      const mhz = main.length ? Math.round(1200 * N.clk * sm / main.length / 10) * 10 : 0, maxV = mcs.reduce((x, a) => x + a.B.mi, 0);
      return { err, mk, ln, fee, spec: { pts: Math.round(pts), w: Math.max(5, Math.round(tw)), mhz, maxV, c, area }, st: [['GPU-pont', Math.round(pts)], ['Órajel', mhz + ' MHz'], ['Fogyasztás', Math.round(tw) + ' W'], ['Kezelhető VRAM', maxV + ' GB'], ['Tokozás', chipFp({ area }) + ' × ' + chipFp({ area })], ['Darabár', ft(c)]] }; }
    if (d.kind === 'gpu') { const cs = its.filter(a => a.B.chip), vr = its.filter(a => a.B.vram), vm = its.filter(a => a.B.vrm), pc = its.filter(a => a.B.pin && onEdge(a.r, S.w, S.h)), H = HS[o.hs] || HS.pas; let pts = 0, w = 0, vram = 0, cost = area * 250 + 4000, mh = 0, maxV = 0;
      for (const a of cs) { let m = 1; const co = nb(a, B => B.chip).slice(0, 2); for (const b of co) link(a, b, false); m -= .05 * co.length; const v = nb(a, B => B.vrm).slice(0, 1); for (const b of v) link(a, b, true); if (v.length) m += .03; pts += a.B.chip.pts; w += a.B.chip.w; maxV += a.B.chip.maxV; cost += a.B.chip.c; mh += a.B.chip.mhz * m; mk.set(a.it, { t: nm(a.B.chip.mhz * m, 0), s: Math.sign(m - 1) }); if (a.B.gone) err.push('Egy GPU-lapka terve már nincs meg'); }
      for (const a of vr) { const c = nb(a, B => B.chip); cost += a.B.c; if (!c.length) { mk.set(a.it, { t: '✕', s: -1 }); continue; } link(a, c[0], true); vram += a.B.vram; if (nb(a, B => B.vrm).length) { for (const b of nb(a, B => B.vrm).slice(0, 1)) link(a, b, false); mh -= 15; } }
      for (const a of [...vm, ...its.filter(x => x.B.pin)]) cost += a.B.c; vram = Math.min(vram, maxV); w += Math.round(vram * .25);
      const vcap = vm.reduce((x, a) => x + a.B.vrm, 0), pin = 75 + pc.reduce((x, a) => x + a.B.pin, 0), hp = Math.max(0, Math.min(6, o.hp | 0)), ccap = Math.round(H.cap * S.k * (o.cu ? 1.3 : 1) * (1 + hp * .1)), f = w ? Math.min(1, vcap / w, pin / w, ccap / w) : 0, sc = Math.pow(.95, Math.max(0, cs.length - 1));
      cost += (H.c * S.k + hp * 3000) * (o.cu ? 2 : 1); if (!cs.length) err.push('Legalább egy GPU-lapka kell'); if (H.u && S.u < H.u) err.push(H.n + ': ehhez nagyobb kártya kell'); const v = Math.floor(pts * sc * f), mhz = cs.length ? Math.max(100, Math.round(mh / cs.length / 10) * 10) : 0;
      return { err, mk, ln, fee: r100(K.fee + area * 600), spec: { k: 'gpu', c: r100(cost), w, v, vram, mhz, u: S.u, sc: H.sc ? 1 : 0 }, st: [['GPU-pont', v + (f < 1 || sc < 1 ? ' / ' + Math.round(pts) : '')], ['VRAM', vram + ' GB' + (maxV ? ' / ' + maxV : '')], ['Órajel', mhz + ' MHz'], ['Fogyasztás', w + ' W'], ['VRM', vcap + ' W'], ['Tápbemenet', pin + ' W'], ['Hűtés', ccap + ' W'], ['Ház', S.u + 'U-tól'], ['Darabár', ft(cost)]], bad: { VRM: vcap < w, Tápbemenet: pin < w, Hűtés: ccap < w } }; }
    if (d.kind === 'ram') { const ch = its.filter(a => a.B.dram), D = DRAM[o.den | 0] || DRAM[0], ddr = o.ddr || 4, pm = its.filter(a => a.B.pmic), rcd = its.filter(a => a.B.rcd); let m = 1, cost = 2000 + its.length * 300;
      const key = a => a.it.t + ':' + a.r.x + ':' + a.r.y + ':' + a.r.w, sym = ch.length > 1 && ch.every(a => ch.some(b => b.r.y === a.r.y && b.r.x === S.w - a.r.x - a.r.w && b.r.w === a.r.w)); void key;
      for (const a of ch) { cost += D.c; let t = 0; if (!nb(a, B => B.dram || B.rcd).length && ch.length > 1) { m -= .03; t = -1; } const p = nb(a, B => B.pmic).slice(0, 1); for (const b of p) link(a, b, false); if (p.length) { m -= .02; t = -1; } const r = nb(a, B => B.rcd).slice(0, 1); for (const b of r) link(a, b, true); if (r.length) { m += .01; t = t || 1; } mk.set(a.it, { t: D.gb + ' GB', s: t }); }
      if (sym) m += .06; if (o.hs) { m += .05; cost += 1500; } const v = ch.length * D.gb, mhz = Math.round(DDRM[ddr] * m / 50) * 50, ecc = rcd.length ? 1 : 0;
      if (!ch.length) err.push('Legalább egy DRAM-chip kell'); if (!its.some(a => a.B.spd)) err.push('SPD-chip kell a modulra'); if (ddr === 5 && !pm.length) err.push('DDR5 modulra tápvezérlő (PMIC) kell');
      return { err, mk, ln, fee: r100(K.fee + v * 150), spec: { k: 'ram', c: r100(cost * (ecc ? 1.15 : 1)), w: Math.max(1, Math.round(1 + v / 16)), v, ddr, mhz, ecc }, st: [['Kapacitás', v + ' GB'], ['Típus', 'DDR' + ddr + (ecc ? ' ECC' : '')], ['Sebesség', mhz + ' MHz'], ['Elrendezés', sym ? 'szimmetrikus' : 'aszimmetrikus'], ['Darabár', ft(cost * (ecc ? 1.15 : 1))]] }; }
    // alaplap
    { const sk = its.filter(a => a.B.sock), act = sk.filter(a => nb(a, B => B.vrm).length), rb = its.filter(a => a.B.rslot), ok = new Set(); let ch = true, nv = 0;
      for (const a of sk) { if (act.includes(a)) for (const b of nb(a, B => B.vrm).slice(0, 1)) link(a, b, true); mk.set(a.it, act.includes(a) ? { t: 'CPU', s: 1 } : { t: '✕', s: -1 }); }
      while (ch) { ch = false; for (const a of rb) if (!ok.has(a) && (act.some(s => adj(a.r, s.r)) || rb.some(b => ok.has(b) && adj(a.r, b.r)))) { ok.add(a); ch = true; } }
      for (const a of rb) { if (!ok.has(a)) { mk.set(a.it, { t: '✕', s: -1 }); continue; } const v = nb(a, B => B.vrm).slice(0, 1); for (const b of v) link(a, b, false); if (v.length) nv++; mk.set(a.it, { t: '2', s: v.length ? -1 : 0 }); }
      const direct = ok.size > 0 && [...ok].every(a => act.some(s => adj(a.r, s.r))), ms = Math.round((1 + (direct ? .04 : 0) - (ok.size ? .03 * nv / ok.size : 0)) * 100) / 100, pci = its.filter(a => a.B.pci).length, nic = its.filter(a => a.B.nic && onEdge(a.r, S.w, S.h)).map(a => a.B.nic).sort((a, b) => a - b), ram = ok.size * 2, ecc = o.ecc ? 1 : 0, ddr = o.ddr || 4, skt = o.sk || 'g';
      if (!act.length) err.push('Legalább egy CPU-foglalat kell, mellette VRM-mel'); if (!ram) err.push('RAM-foglalat kell a CPU-foglalat mellé'); if (!its.some(a => a.B.chip)) err.push('Lapkakészlet kell a lapra'); if (!nic.length) err.push('Hálózati vezérlő kell a lap szélére');
      const cost = area * 40 + act.length * 8e3 * (skt === 'g' ? 1 : 2) + ram * 1000 * (ecc ? 1.5 : 1) * (ddr === 5 ? 1.3 : ddr === 3 ? .7 : 1) + pci * 2e3 + 3e3 + its.reduce((x, a) => x + (a.B.c || 0), 0), w = 8 + act.length * 8 + ok.size + pci * 2 + nic.length * 3;
      return { err, mk, ln, fee: r100(K.fee + area * 400), spec: { k: 'mb', u: S.u, wide: S.wide ? 1 : 0, cpu: act.length, ram, pci, net: nic, c: r100(cost), w, sk: skt, ecc, ddr, ms }, st: [['CPU-foglalat', act.length + ' · ' + SK[skt]], ['RAM-hely', ram + ' · DDR' + ddr + (ecc ? ' ECC' : '')], ['RAM-sebesség', (ms >= 1 ? '+' : '') + Math.round((ms - 1) * 100) + '%'], ['Bővítőhely', pci], ['Hálózat', nic.map(x => x >= 1000 ? x / 1000 + 'G' : x + 'M').join(' + ') || '–'], ['Ház', (S.wide ? 'dupla széles, ' : '') + S.u + 'U-tól'], ['Fogyasztás', w + ' W'], ['Darabár', ft(cost)]] }; } }

  /* ---------- rajz: szilícium- és nyáklap ---------- */
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  function drawBlock(g, B, x, y, w, h, cs, sel, mark, ghost, bad) { const H = B.col; g.save(); if (ghost) g.globalAlpha = .6; const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, hsl(H, 70, 46)); gr.addColorStop(.5, hsl((H + 35) % 360, 75, 52)); gr.addColorStop(1, hsl((H + 75) % 360, 65, 40)); g.fillStyle = bad ? '#7a1f1f' : gr; g.fillRect(x, y, w, h);
    // finom áramköri mintázat: sávok és cellák, elemenként állandó
    g.globalAlpha *= .33; let sd = (B.col * 131 + Math.round(w / cs) * 17 + Math.round(h / cs) * 7) | 0; const rn = () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; const st = Math.max(3, cs / 4);
    for (let yy = y + st / 2; yy < y + h - 1; yy += st) for (let xx = x + st / 2; xx < x + w - 1; xx += st) { const q = rn(); g.fillStyle = q < .3 ? hsl((H + 160) % 360, 80, 62) : q < .55 ? hsl((H + 300) % 360, 70, 30) : q < .7 ? '#fff' : 'rgba(0,0,0,0)'; g.fillRect(xx - st * .36, yy - st * .36, st * (rn() < .4 ? .72 : .36), st * .72); }
    g.globalAlpha = ghost ? .6 : 1; g.lineWidth = sel ? 3 : 1.5; g.strokeStyle = sel ? '#fff' : mark && mark.s < 0 && mark.t === '✕' ? '#ff5a4d' : '#ffe14a'; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    const fs = Math.max(8, Math.min(13, cs * .42)), lab = B.s, two = h >= cs * 1.6 && mark; g.font = `800 ${fs}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const vert = w < cs * 1.4 && h > w, tw = g.measureText(lab).width + 6;
    g.save(); g.translate(x + w / 2, y + h / 2 - (two && !vert ? fs * .6 : 0)); if (vert) g.rotate(-Math.PI / 2); if (tw < (vert ? h : w) - 2 || cs > 20) { g.fillStyle = 'rgba(8,10,14,.78)'; g.fillRect(-tw / 2, -fs * .7, tw, fs * 1.4); g.fillStyle = '#fff'; g.fillText(lab, 0, 1); } g.restore();
    if (mark) { const t = mark.t, mw = g.measureText(t).width + 6, my = vert ? y + h - fs * .9 : y + h / 2 + (two ? fs * .75 : 0), show = two || vert || !(tw < w - 2); if (show || mark.t === '✕') { g.fillStyle = 'rgba(8,10,14,.78)'; g.fillRect(x + w / 2 - mw / 2, my - fs * .65, mw, fs * 1.3); g.fillStyle = mark.s > 0 ? '#7dffb0' : mark.s < 0 ? '#ff8a80' : '#ffe29a'; g.fillText(t, x + w / 2, my + 1); } }
    g.restore(); }
  function drawDesign(cv, d, chips, E, ui) { const S = sizeOf(d), cs = ui.cs, g = cv.getContext('2d'), W = S.w * cs, H = S.h * cs, pad = ui.pad, die = d.kind === 'cpu' || d.kind === 'gchip'; g.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.save(); g.translate(pad, pad);
    if (die) { g.fillStyle = '#2a2140'; g.fillRect(-4, -4, W + 8, H + 8); const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#3b2b6b'); gr.addColorStop(.5, '#5a3a86'); gr.addColorStop(1, '#274a6e'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    else { g.fillStyle = d.kind === 'ram' ? '#0e5a34' : d.kind === 'gpu' ? '#15202c' : '#0f4a2c'; g.fillRect(0, 0, W, H); g.fillStyle = '#d9b24a'; if (d.kind === 'ram') for (let x = 3; x < W - 3; x += Math.max(4, cs / 3)) g.fillRect(x, H, Math.max(2, cs / 5), 7); if (d.kind === 'gpu') { g.fillRect(cs * 2, H, W * .45, 7); g.fillStyle = '#9aa3ad'; g.fillRect(-6, -4, 5, H + 14); } }
    g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= S.w; x++) { g.moveTo(x * cs + .5, 0); g.lineTo(x * cs + .5, H); } for (let y = 0; y <= S.h; y++) { g.moveTo(0, y * cs + .5); g.lineTo(W, y * cs + .5); } g.stroke();
    for (const it of d.items) { const r = rc(d.kind, it, chips); drawBlock(g, blk(d.kind, it.t, chips), r.x * cs, r.y * cs, r.w * cs, r.h * cs, cs, ui.sel === it, E.mk.get(it)); }
    for (const [a, b, good] of E.ln) { const x0 = Math.max(a.x, b.x), x1 = Math.min(a.x + a.w, b.x + b.w), y0 = Math.max(a.y, b.y), y1 = Math.min(a.y + a.h, b.y + b.h), mx = (x1 > x0 ? (x0 + x1) / 2 : a.x + a.w === b.x ? b.x : a.x) * cs, my = (y1 > y0 ? (y0 + y1) / 2 : a.y + a.h === b.y ? b.y : a.y) * cs; g.fillStyle = good ? '#3dff8f' : '#ff4d3d'; g.strokeStyle = '#0b0e13'; g.lineWidth = 1.5; g.beginPath(); g.arc(mx, my, Math.max(3, cs * .16), 0, 7); g.fill(); g.stroke(); }
    if (d.kind === 'gpu' && d.opt) { g.fillStyle = HCOL[d.opt.col | 0] || HCOL[0]; g.globalAlpha = .9; g.fillRect(0, -pad + 2, W, pad - 6); g.globalAlpha = 1; }
    if (ui.gh) { const B = blk(d.kind, ui.gh.t, chips), r = rc(d.kind, ui.gh, chips); drawBlock(g, B, r.x * cs, r.y * cs, r.w * cs, r.h * cs, cs, 0, null, 1, !canPut(d, ui.gh, ui.mv, chips)); }
    g.restore(); }

  /* ---------- felület ---------- */
  let A = null, el = null, cur = null, tab = 'cpu', U = { sel: null, pal: null, rot: 0, gh: null, mv: null, cs: 24, pad: 14, dpr: 1 }, isOpen = false;
  const CSS = `#tz[hidden]{display:none}#tz{position:fixed;inset:0;z-index:30;background:#070b11;color:var(--ink,#ebeff6);font:600 13px Inter,sans-serif;display:flex;flex-direction:column}#tz header{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid var(--ln,#2a3340)}#tz header b{font:900 16px Inter;flex:1}#tzb{flex:1;overflow:auto;padding:10px 12px}
#tz .ed{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start}#tz .cw{flex:1 1 320px;min-width:260px}#tz canvas{display:block;touch-action:none;border-radius:6px;max-width:100%}#tz .sd{flex:1 1 250px;max-width:420px;display:grid;gap:8px}
#tz .pal{display:flex;gap:5px;flex-wrap:wrap}#tz .pal button{font-size:11px;padding:5px 7px}#tz .pal i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:2px}#tz .on{outline:2px solid var(--gold,#e8b656)}
#tz .tzst{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;font-size:12px}#tz .tzst span{color:var(--mut,#93a1b5)}#tz .tzst b.bad,#tz .er{color:var(--bad,#ff5a4d)}#tz select,#tz input[type=text]{background:var(--pn2,#121b27);color:inherit;border:1px solid var(--ln,#2a3340);border-radius:8px;padding:6px 8px;font:700 12px Inter;max-width:100%}
#tz .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}#tz .cl{display:inline-block;width:22px;height:22px;border-radius:50%;border:2px solid #0006;cursor:pointer}#tz .cl.on{outline:2px solid #fff}#tz label{display:inline-flex;gap:5px;align-items:center;font-size:12px}`;
  const B = (a, v, t, dis, cl) => `<button class="b sm ${cl || ''}" data-z="${a}" data-v="${v == null ? '' : v}" ${dis ? 'disabled' : ''}>${t}</button>`;
  const has = id => !id || A.has(id), chipsMap = () => { const m = {}; for (const d of A.S.designs) if (d.kind === 'gchip' && d.done) m[d.id] = { ...d.spec, name: d.name }; return m; };
  const E = () => ert(cur, chipsMap());
  const sum = d => { const s = d.spec || {}; return d.kind === 'cpu' ? `${s.v} mag · ${nm(s.ghz)} GHz · ${s.w} W` : d.kind === 'gchip' ? `${s.pts} pont · ${s.mhz} MHz · ${s.w} W` : d.kind === 'gpu' ? `${s.v} pont · ${s.vram} GB · ${s.mhz} MHz · ${s.w} W` : d.kind === 'ram' ? `${s.v} GB · DDR${s.ddr}${s.ecc ? ' ECC' : ''} · ${s.mhz} MHz` : `${s.cpu} CPU · ${s.ram} RAM · ${s.pci} bővítőhely`; };
  function fresh(kind) { const o = kind === 'gpu' ? { hs: 'pas', hp: 0, cu: 0, col: 0 } : kind === 'ram' ? { ddr: 4, den: 0, hs: 0 } : kind === 'mb' ? { sk: 'g', ddr: 4, ecc: 0 } : kind === 'cpu' ? { sk: 'g' } : {}; return { id: (kind === 'gchip' ? 'q' : 'z') + (A.S.nid++), kind, name: '', size: 0, node: 0, opt: o, items: [], done: 0 }; }
  function list() { cur = null; const ds = A.S.designs.filter(d => d.kind === tab), K = KIND[tab]; let h = '<div class="tabs">' + Object.keys(KIND).map(k => `<button class="b sm ${tab === k ? 'on' : ''}" data-z="tab" data-v="${k}" ${has(KIND[k].rs) ? '' : 'disabled'}>${KIND[k].i} ${KIND[k].n}${has(KIND[k].rs) ? '' : ' 🔒'}</button>`).join('') + '</div>';
    if (!has(K.rs)) h += `<div class="h">🔒 ${RES[K.rs].n}</div>`; else { h += B('new', tab, '＋ Új terv', 0, 'pr'); for (const d of ds) h += `<div class="it"><div><b>${d.name || 'Névtelen terv'}</b><small>${d.done ? (d.old ? 'Kivezetve' : 'Gyártásban') : 'Vázlat'}${d.spec ? ' · ' + sum(d) : ''}${d.done && d.spec && d.spec.c ? ' · ' + ft(d.spec.c) : ''}</small></div>${d.done ? B('clone', d.id, 'Másolat') + (d.kind === 'gchip' ? '' : B('retire', d.id, d.old ? 'Újra gyártás' : 'Kivezetés')) : B('edit', d.id, 'Szerkeszt', 0, 'pr') + B('del', d.id, '✕')}</div>`; }
    $b().innerHTML = h; }
  const $b = () => el.querySelector('#tzb');
  function editor() { const K = KIND[cur.kind], o = cur.opt, sel = (id, opts, v) => `<select data-o="${id}">${opts.map(([val, t, ok]) => `<option value="${val}" ${String(val) === String(v) ? 'selected' : ''} ${ok === false ? 'disabled' : ''}>${t}${ok === false ? ' 🔒' : ''}</option>`).join('')}</select>`;
    let op = `<label>${K.lab} ${sel('size', K.sizes.map((s, i) => [i, s.n, has(s.rs)]), cur.size)}</label>`; if (K.node) op += `<label>Gyártás ${sel('node', NODE.map((n, i) => [i, n.n, has(n.rs)]), cur.node)}</label>`;
    if (cur.kind === 'cpu' || cur.kind === 'mb') op += `<label>Foglalat ${sel('sk', Object.keys(SK).map(k => [k, SK[k], has(SKR[k])]), o.sk)}</label>`;
    if (cur.kind === 'ram' || cur.kind === 'mb') op += `<label>Típus ${sel('ddr', [3, 4, 5].map(k => [k, 'DDR' + k, has(DDRR[k])]), o.ddr)}</label>`;
    if (cur.kind === 'ram') op += `<label>Chip ${sel('den', DRAM.map((D, i) => [i, D.gb + ' GB', has(D.rs)]), o.den)}</label>` + (has('rhs') ? `<label><input type="checkbox" data-o="hs" ${o.hs ? 'checked' : ''}>Hűtőborda</label>` : '');
    if (cur.kind === 'mb' && has('recc')) op += `<label><input type="checkbox" data-o="ecc" ${o.ecc ? 'checked' : ''}>ECC</label>`;
    if (cur.kind === 'gpu') op += `<label>Hűtő ${sel('hs', Object.keys(HS).map(k => [k, HS[k].n, has(HS[k].rs)]), o.hs)}</label>` + (has('ghp') ? `<label>Hőcső ${sel('hp', [0, 1, 2, 3, 4, 5, 6].map(i => [i, i + ' db']), o.hp)}</label>` : '') + (has('gcu') ? `<label><input type="checkbox" data-o="cu" ${o.cu ? 'checked' : ''}>Rézborda</label>` : '') + '<span class="row">' + HCOL.map((c, i) => `<i class="cl ${(o.col | 0) === i ? 'on' : ''}" data-z="col" data-v="${i}" style="background:${c}"></i>`).join('') + '</span>';
    const chips = chipsMap(), pal = Object.keys(K.blocks).map(t => [t, K.blocks[t]]).concat(cur.kind === 'gpu' ? Object.keys(chips).map(id => ['#' + id, blk('gpu', '#' + id, chips)]) : []);
    $b().innerHTML = `<div class="ed"><div class="cw"><canvas id="tzc"></canvas></div><div class="sd"><div class="row">${op}</div><div class="pal">${pal.map(([t, P]) => `<button class="b sm ${U.pal === t ? 'on' : ''}" data-z="pal" data-v="${t}" ${has(P.rs) ? '' : 'disabled'}><i style="background:${hsl(P.col, 70, 50)}"></i>${P.n} <small>${P.w}×${P.h}</small>${has(P.rs) ? '' : ' 🔒'}</button>`).join('')}</div>
      <div class="row">${B('rot', 0, '⟳ Forgat <kbd>R</kbd>')}${B('rm', 0, '🗑 Töröl', !U.sel)}${B('mv', 0, '✥ Áthelyez', !U.sel)}${B('clear', 0, 'Mindet törli', !cur.items.length)}</div><div id="tzs"></div>
      <div class="row"><input type="text" id="tzn" maxlength="28" placeholder="Név" value="${cur.name}">${B('save', 0, 'Mentés')}</div><div class="row" id="tzf"></div></div></div>`;
    size(); stats(); }
  function size() { const cv = el.querySelector('#tzc'); if (!cv || !cur) return; const S = sizeOf(cur), aw = cv.parentElement.clientWidth - 4, ah = Math.max(160, innerHeight - 120); U.pad = cur.kind === 'gpu' ? 22 : 14; U.cs = Math.max(12, Math.min(46, Math.floor((aw - U.pad * 2) / S.w), Math.floor((ah - U.pad * 2) / S.h))); U.dpr = Math.min(2, devicePixelRatio || 1); const w = S.w * U.cs + U.pad * 2, h = S.h * U.cs + U.pad * 2; cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = w * U.dpr; cv.height = h * U.dpr; draw(); }
  function draw() { const cv = el && el.querySelector('#tzc'); if (cv && cur) drawDesign(cv, cur, chipsMap(), E(), U); }
  function stats() { const e = E(), s = el.querySelector('#tzs'), f = el.querySelector('#tzf'); if (!s) return; s.innerHTML = '<div class="tzst">' + e.st.map(([k, v]) => `<span>${k}</span><b class="${e.bad && e.bad[k] ? 'bad' : ''}">${v}</b>`).join('') + '</div>' + e.err.map(x => `<div class="er">${x}</div>`).join('');
    f.innerHTML = B('fab', 0, (cur.kind === 'gchip' ? 'Lapka véglegesítése · ' : 'Gyártásba · ') + ft(e.fee), e.err.length > 0, 'pr'); draw(); }
  const cellAt = ev => { const cv = el.querySelector('#tzc'), r = cv.getBoundingClientRect(); return [(ev.clientX - r.left - U.pad) / U.cs, (ev.clientY - r.top - U.pad) / U.cs]; };
  const ghostAt = (ev, t, r) => { const B0 = blk(cur.kind, t, chipsMap()), w = r & 1 ? B0.h : B0.w, h = r & 1 ? B0.w : B0.h, [fx, fy] = cellAt(ev); return { t, r, x: Math.round(fx - w / 2), y: Math.round(fy - h / 2) }; };
  function ptr(ev, down) { if (!cur || cur.done) return; const t = U.mv ? U.mv.t : U.pal; if (t) { U.gh = ghostAt(ev, t, U.rot); if (down && canPut(cur, U.gh, U.mv, chipsMap())) { if (U.mv) { Object.assign(U.mv, { x: U.gh.x, y: U.gh.y, r: U.gh.r }); U.sel = U.mv; U.mv = null; U.gh = null; } else { const it = { t, x: U.gh.x, y: U.gh.y, r: U.gh.r }; cur.items.push(it); U.sel = it; } A.beep(600); editorKeep(); return; } draw(); return; }
    if (down) { const [fx, fy] = cellAt(ev), ch = chipsMap(); U.sel = cur.items.find(it => { const r = rc(cur.kind, it, ch); return fx >= r.x && fx < r.x + r.w && fy >= r.y && fy < r.y + r.h; }) || null; editorKeep(); } }
  function editorKeep() { const n = el.querySelector('#tzn'); if (n) cur.name = clean(n.value); const sc = $b().scrollTop; editor(); $b().scrollTop = sc; }
  function click(a, v) { const S = A.S;
    if (a === 'x') return cur ? (keepName(), A.save(), list()) : close(); if (a === 'tab') { tab = v; return list(); }
    if (a === 'new') { cur = fresh(v); S.designs.push(cur); U = { ...U, sel: null, pal: null, rot: 0, gh: null, mv: null }; return editor(); }
    const d = S.designs.find(x => x.id === v);
    if (a === 'edit' && d) { cur = d; U = { ...U, sel: null, pal: null, rot: 0, gh: null, mv: null }; return editor(); }
    if (a === 'del' && d && !d.done) { S.designs = S.designs.filter(x => x !== d); A.save(); return list(); }
    if (a === 'clone' && d) { const c = JSON.parse(JSON.stringify(d)); c.id = (d.kind === 'gchip' ? 'q' : 'z') + (S.nid++); c.done = 0; delete c.old; delete c.spec; c.name = clean(d.name + ' II'); S.designs.push(c); cur = c; return editor(); }
    if (a === 'retire' && d && d.done) { d.old = d.old ? 0 : 1; A.reg(d); A.save(); return list(); }
    if (!cur) return;
    if (a === 'pal') { U.pal = U.pal === v ? null : v; U.mv = null; U.gh = null; U.sel = null; return editorKeep(); }
    if (a === 'rot') { if (U.pal || U.mv) { U.rot ^= 1; if (U.gh) U.gh.r = U.rot; return draw(); } if (U.sel) { const o = { ...U.sel, r: U.sel.r ^ 1 }; if (canPut(cur, o, U.sel, chipsMap())) { U.sel.r ^= 1; A.beep(500); } else A.beep(160, .1); return editorKeep(); } return; }
    if (a === 'rm' && U.sel) { cur.items = cur.items.filter(x => x !== U.sel); U.sel = null; return editorKeep(); }
    if (a === 'mv' && U.sel) { U.mv = U.sel; U.rot = U.sel.r; U.pal = null; return editorKeep(); }
    if (a === 'clear') { cur.items = []; U.sel = null; return editorKeep(); }
    if (a === 'col') { cur.opt.col = +v; return editorKeep(); }
    if (a === 'save') { keepName(); A.save(); A.toast('Terv elmentve.'); return; }
    if (a === 'fab') { keepName(); const e = E(); if (e.err.length) return; if (!cur.name) { A.toast('Adj nevet a tervnek.', 1); const n = el.querySelector('#tzn'); if (n) n.focus(); return; } if (S.designs.some(x => x !== cur && x.done && x.kind === cur.kind && x.name === cur.name)) return A.toast('Ilyen nevű terved már van.', 1); if (!A.pay(e.fee)) return;
      cur.done = 1; cur.spec = { ...e.spec, n: cur.name }; if (cur.kind === 'gchip') cur.spec.area = sizeOf(cur).w * sizeOf(cur).h; cur.fee = e.fee; A.reg(cur); A.save(); A.toast(cur.kind === 'gchip' ? cur.name + ': a lapka kész, kártyára tervezhető.' : cur.name + ': gyártásban – a Boltban megvehető.'); tab = cur.kind; return list(); } }
  const keepName = () => { const n = el && el.querySelector('#tzn'); if (n && cur) cur.name = clean(n.value); };
  function change(t) { if (!cur || !t.dataset.o) return; keepName(); const k = t.dataset.o, v = t.type === 'checkbox' ? (t.checked ? 1 : 0) : t.value;
    if (k === 'size' || k === 'node') { const old = cur[k]; cur[k] = +v; if (k === 'size') { const ch = chipsMap(), S = sizeOf(cur); if (cur.items.some(it => { const r = rc(cur.kind, it, ch); return r.x + r.w > S.w || r.y + r.h > S.h; })) { cur[k] = old; A.toast('Az elemek nem férnek el ekkora lapon.', 1); } } }
    else cur.opt[k] = k === 'ddr' || k === 'den' || k === 'hp' ? +v : v; editor(); }
  function open(api) { A = api; A.S.designs = A.S.designs || []; if (!el) { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); el = document.createElement('div'); el.id = 'tz'; el.innerHTML = `<header><b>🖥️ Tervezőállomás</b>${B('x', 0, '✕')}</header><div id="tzb"></div>`; document.body.append(el);
      el.addEventListener('click', ev => { const b = ev.target.closest('[data-z]'); if (b && !b.disabled) click(b.dataset.z, b.dataset.v); }); el.addEventListener('change', ev => change(ev.target));
      el.addEventListener('pointermove', ev => { if (ev.target.id === 'tzc') ptr(ev, 0); }); el.addEventListener('pointerdown', ev => { if (ev.target.id === 'tzc') { ev.preventDefault(); ptr(ev, 1); } }); el.addEventListener('pointerleave', () => { if (U.gh) { U.gh = null; draw(); } });
      addEventListener('resize', () => { if (isOpen) size(); });
      addEventListener('keydown', ev => { if (!isOpen) return; ev.stopImmediatePropagation(); if (ev.target.tagName === 'INPUT') { if (ev.code === 'Escape' || ev.code === 'Enter') ev.target.blur(); return; } if (ev.code === 'Escape') { if (U.pal || U.mv) { U.pal = U.mv = U.gh = null; editorKeep(); } else click('x'); } else if (ev.code === 'KeyR') click('rot'); else if (ev.code === 'Delete' || ev.code === 'Backspace') click('rm'); ev.preventDefault(); }, true); }
    el.hidden = false; isOpen = true; if (!has(KIND[tab].rs)) tab = 'cpu'; list(); }
  function close() { if (el) el.hidden = true; isOpen = false; cur = null; if (A) { A.save(); A.closed(); } }
  return { RES, RG, KIND, NODE, ert, open, close, clean, sum, get isOpen() { return isOpen; } };
})();
