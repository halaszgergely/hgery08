/* OpenStreetMap-réteg a Holtváros vármegyei térképeiből (jatekok/holtvaros/terkep, © OpenStreetMap-közreműködők, ODbL):
   - <megye>.bin: a teljes úthálózat 2048 m-es csempékben → útszalagok a domborzatra fektetve (osztály szerinti szélesség, hidak, alagutak kihagyva),
     lakott utak mentén éjszaka utcai lámpák;
   - <megye>.haz: minden épület alaprajza és magassága → kihúzott épületek (kis házaknál nyeregtető), ablakos falak, éjjel világító ablakok;
   - <megye>.json: vasútvonalak (sín + ágyazat), tavak és folyók pontos vízfelülete.
   A megyei helyi koordinátákat a Mozdonyvezető tájadataiban lévő táblázat (taj.json m) alakítja országossá: X = ax + x·sx, Z = ay + y.
   A megyék határán kettőzés elkerülése: minden elem csak annál a megyénél jelenik meg, amelyiknek a körvonalán belül van a közepe (256 m-es maszk).
   A réteg a terep közeli (2 km-es) csonkjaihoz épül, időkerettel, és csak ha az alatta lévő domborzati csempe már betöltődött. */
import * as THREE from 'three';
import { ground, megyek, onTile, tileReady, inAirport, G } from './geo.js?v=202612250120';
import { SU, withWorld } from './kozos.js?v=202612250120';
import { NEVEZETES, P } from './config.js?v=202612250120';
import { createRendez } from './rendez.js?v=202612250120';

const BASE = '../holtvaros/terkep/', T = 2048, MASK = 256; let LEAF = 2000;   // a csonkméret: földközeli játékban kisebb (opt.leaf), hogy egy csonk felépítése ne akassza meg a képet
const ROADW = [5.5, 7, 9, 12, 16, 24], ROADC = [[.4, .4, .39], [.33, .33, .33], [.31, .31, .32], [.29, .29, .3], [.27, .27, .28], [.25, .25, .27]];
const WALL = [0xe9e2d2, 0xd8cfbd, 0xf1ecde, 0xcfc6b8, 0xe2d6bf, 0xbfc3c6, 0xd9c4a4, 0xc9b8a0], ROOF = [0xa4523a, 0x8f4433, 0xb3643f, 0x7b3b2c, 0x6d6a66, 0x8a5a44, 0x5b4038, 0x9a4a36, 0x4f5052, 0x8c3a2c], FLAT = [0x8a8984, 0x77736d, 0x9b9890], HAZFAL = [0xefe6cf, 0xe8d9b0, 0xf2e4c4, 0xdcd3c0, 0xe9cfae, 0xd7dcc6, 0xf0ebe0, 0xe3c9a1, 0xcfd3d6, 0xead7c3];
const LC = new Map(), lin = c => { let r = LC.get(c); if (!r) LC.set(c, r = c.map(v => Math.pow(v, 2.2))); return r; };   // sRGB → lineáris
const LANDMARKS = [NEVEZETES.parlament, NEVEZETES.diosgyor].map(([lo, la]) => P(lo, la)), PAD = P(NEVEZETES.raketa[0], NEVEZETES.raketa[1]);

export function createOSM(scene, opt = {}) { if (opt.leaf) LEAF = opt.leaf;
  const ver = opt.ver || '', root = new THREE.Group(); scene.add(root);
  const C = new Map(), roadOv = new Map(), bldOv = new Map(), waterKeys = new Set(); let roadR = opt.roadR || 4500, bldR = opt.bldR || 3200, night = false, frame = 0;
  const LIFT = opt.lift ?? .35, STEP = opt.step || 28, MARK = !!opt.marks;   // úton járó játékhoz (Vízfuvar): alacsonyabb, sűrűbben mintavételezett útfelület felfestéssel
  // anyagok
  // logaritmikus mélységnél a polygonOffset hatástalan: a csúcsokat a távolsággal arányosan a kamera felé húzzuk
  const bias = (m, k) => { m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    mvPosition.xyz *= ${k}; gl_Position = projectionMatrix * mvPosition;`); }; m.customProgramCacheKey = () => 'osm-bias' + k; return m; };
  const roadMat = bias(new THREE.MeshLambertMaterial({ vertexColors: true }), .9982);
  const bMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  bMat.onBeforeCompile = sh => { withWorld(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { vec3 cr = cross(dFdx(vViewPosition), dFdy(vViewPosition)); float cl = length(cr); vec3 fn = cl > 1e-12 ? (vec4(cr / cl, 0.) * viewMatrix).xyz : vec3(0., 1., 0.); if (abs(fn.y) < .5) { float u = abs(fn.x) > abs(fn.z) ? vWPos.z : vWPos.x; vec2 cw = vec2(u / 3.6, vWPos.y / 3.3);
      vec2 f = fract(cw); float win = step(.22, f.x) * step(f.x, .78) * step(.3, f.y) * step(f.y, .82);
      float lit = step(.58, h21(floor(cw) + floor(vWPos.xz / 50.))) * uNight;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16,.22,.28), win * .8); totalEmissiveRadiance += win * lit * vec3(2.2, 1.6, .9); } }`); };
  bMat.customProgramCacheKey = () => 'osm-epulet';
  /* földközeli játékban (opt.reszletes) részletesebb homlokzat: ablakkeret, párkány, lábazat, emeletvonalak, földszinti kirakat/ajtó, égboltot tükröző üveg, függöny, mállás; cseréptető, kavicsos lapostető */
  if (opt.reszletes) { bMat.onBeforeCompile = sh => { withWorld(sh); sh.vertexShader = 'attribute float aB; attribute float aT; varying float vB; varying float vT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = aB; vT = aT;'); sh.fragmentShader = 'varying float vB; varying float vT;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { vec3 cr = cross(dFdx(vViewPosition), dFdy(vViewPosition)); float cl = length(cr); vec3 fn = cl > 1e-12 ? (vec4(cr / cl, 0.) * viewMatrix).xyz : vec3(0., 1., 0.);
      if (abs(fn.y) < .5) { float u = abs(fn.x) > abs(fn.z) ? vWPos.z : vWPos.x, hy = vWPos.y - vB, haz = 1. - step(1., vT), rb = fract(vT), fl = mix(3.1, 2.9, haz); vec2 cw = vec2(u / mix(3.4, 3.9, haz), (hy - .6) / fl), cid = floor(cw), f = fract(cw);
        float fsz = (1. - step(3.6, hy)) * (1. - haz) * step(.45, rb), wx0 = mix(mix(.24, .1, fsz), .31, haz), wx1 = 1. - wx0, wy0 = mix(mix(.3, .05, fsz), .17, haz), wy1 = mix(mix(.82, .8, fsz), .66, haz), ajto = fsz * step(.8, h21(cid + 17.));
        float hiany = haz * step(.62, h21(cid + 3.1 + rb)); wx0 += hiany; wx1 -= hiany;
        float win = step(wx0, f.x) * step(f.x, wx1) * step(wy0, f.y) * step(f.y, wy1) * step(.6, hy);
        float keret = step(wx0 - .035, f.x) * step(f.x, wx1 + .035) * step(wy0 - .045, f.y) * step(f.y, wy1 + .035) * step(.6, hy) - win;
        float pk = step(wx0 - .07, f.x) * step(f.x, wx1 + .07) * step(wy0 - .1, f.y) * step(f.y, wy0 - .045) * (1. - fsz);
        float lab = 1. - step(.6, hy), em = step(.965, fract((hy - .6) / fl)) * step(3.6, hy), kosz = vn(vec2(u * .6, hy * .07)) * .16 + vn(vec2(u * 3., hy * .5)) * .05;
        vec3 c = diffuseColor.rgb * (1. - kosz); c = mix(c, c * .5 + vec3(.04), lab); c = mix(c, c * .8, em); vec3 kc = mix(vec3(.9, .88, .84), mix(vec3(.9, .88, .84), vec3(.33, .21, .13), step(.5, fract(rb * 7.))), haz); c = mix(c, kc, keret * .85); c = mix(c, vec3(.72, .71, .69), pk);
        float r = h21(cid + floor(vWPos.xz / 60.)); vec3 gl = mix(vec3(.1, .14, .19), vec3(.45, .55, .64), clamp((f.y - wy0) / (wy1 - wy0), 0., 1.) * .55 + r * .18);
        gl = mix(gl, vec3(.8, .76, .68), step(.72, r) * step(f.y, wy1 - .01) * step(wy1 - .28, f.y) * .55); gl = mix(gl, vec3(.3, .2, .12), ajto * step(f.x, .5) * step(.15, f.x));
        float red = haz * step(f.y, wy1) * step(wy1 - (wy1 - wy0) * step(.55, h21(cid + rb * 9.)) * h21(cid + 5.) * .9, f.y); gl = mix(gl, mix(vec3(.62, .6, .55), vec3(.4, .28, .18), step(.5, fract(rb * 7.))) * (.85 + .15 * step(.5, fract(f.y * 30.))), red);
        c = mix(c, gl, win); diffuseColor.rgb = c; float lit = step(.58, h21(cid + floor(vWPos.xz / 50.))) * uNight; totalEmissiveRadiance += win * lit * vec3(2.2, 1.6, .9) * (1. - fsz * .3); }
      else if (fn.y < .97) { float t = fract(vWPos.y * 3.4 + vn(vWPos.xz * .4) * .25); diffuseColor.rgb *= (.8 + .2 * smoothstep(0., .3, t)) * (.88 + .24 * vn(vWPos.xz * .9)); }
      else diffuseColor.rgb *= .84 + .3 * vn(vWPos.xz * 1.7) + .06 * (h21(floor(vWPos.xz * 9.)) - .5); }`); }; bMat.customProgramCacheKey = () => 'osm-epulet-r2'; }
  /* részletes aszfalt: szemcse, foltozás, kopás */
  if (opt.reszletes) { const elozo = roadMat.onBeforeCompile; roadMat.onBeforeCompile = sh => { elozo(sh); withWorld(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float n = fbm(vWPos.xz * .8), g = h21(floor(vWPos.xz * 30.)), folt = smoothstep(.6, .78, vn(vWPos.xz * .06 + 3.)), kop = smoothstep(.55, .8, vn(vWPos.xz * .35));
      diffuseColor.rgb *= .84 + .18 * n + .07 * (g - .5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .72, folt * .55); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.12, kop * .3); }`); }; roadMat.customProgramCacheKey = () => 'osm-ut-r'; }
  /* textúrázott felületek (opt.tex: { fel, hom } tömbtextúrák, a Vízfuvar adja): valódi aszfalt, járdalap, homlokzat, cserép */
  const TEX = opt.reszletes && opt.tex;
  if (TEX) { const mag = t => 'uniform highp sampler2DArray ' + t + ';\n';
    roadMat.onBeforeCompile = sh => { withWorld(sh, { uFel: TEX.fel }); sh.vertexShader = 'attribute float aK; varying float vK;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vK = aK;').replace('#include <project_vertex>', `#include <project_vertex>
    mvPosition.xyz *= .9982; gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = mag('uFel') + 'varying float vK;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec2 p = mod(vWPos.xz, 7680.); float k = floor(vK + .5), folt = smoothstep(.6, .78, vn(p * .06 + 3.)), kop = smoothstep(.55, .8, vn(p * .35)), nagy = vn(p * .11);
      vec2 s = k == 1. ? vec2(1. / 2.56) : k == 4. ? vec2(1. / 3.2) : k == 5. ? vec2(1. / 2.) : vec2(1. / 3.); float lay = k == 1. ? 1. : k == 3. ? 5. : k == 4. ? 3. : k == 5. ? 9. : 0.;
      if (k == 8.) lay = 5.; if (k == 6.) { p = vec2(p.x + p.y, -vWPos.y); s = vec2(.5); lay = 5.; } vec3 t = texture(uFel, vec3(p * s, lay)).rgb * 2.;
      if (k == 0.) { vec3 t2 = texture(uFel, vec3(p.yx / 7.7, 0.)).rgb * 2.; t *= mix(vec3(1.), t2, .6); diffuseColor.rgb *= t * (1.18 + .3 * nagy); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .66, folt * .6); diffuseColor.rgb *= 1. + kop * .16; }
      else if (k == 7.) diffuseColor.rgb *= .95; else if (k == 2.) { float v = smoothstep(.75, 1.25, t.g + vn(p * 2.3) * .5 - .1); diffuseColor.rgb = mix(vec3(.10, .10, .10), diffuseColor.rgb * .86, .35 + .65 * v); }
      else diffuseColor.rgb *= t * (.86 + .28 * nagy); }`); }; roadMat.customProgramCacheKey = () => 'osm-ut-tex';
    bMat.onBeforeCompile = sh => { withWorld(sh, { uFel: TEX.fel, uHom: TEX.hom, uSkyHor: SU.uSkyHor, uSkyTop: SU.uSkyTop }); sh.vertexShader = 'attribute vec4 aF; varying vec4 vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = aF;');
      sh.fragmentShader = mag('uFel') + mag('uHom') + 'uniform vec3 uSkyHor, uSkyTop; varying vec4 vF;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { vec3 cr = cross(dFdx(vViewPosition), dFdy(vViewPosition)); float cl = length(cr); vec3 fn = cl > 1e-12 ? (vec4(cr / cl, 0.) * viewMatrix).xyz : vec3(0., 1., 0.);
      vec3 alap = diffuseColor.rgb; float hy = vWPos.y - vF.x, typ = floor(vF.z), rb = floor(fract(vF.z) * 512. + .5) / 512.; vec2 wp = mod(vWPos.xz, 3072.), tg = normalize(vec2(-fn.z, fn.x) + 1e-5); float uu = dot(wp, tg);
      vec2 cw = vec2(vF.w, (hy - .35) / vF.y), gx = dFdx(vec2(cw.x, -cw.y)), gy = dFdy(vec2(cw.x, -cw.y));
      vec3 falT = texture(uFel, vec3(uu / 3., -vWPos.y / 3., typ == 1. ? 5. : 4.)).rgb * 2., tgl = texture(uFel, vec3(uu / 2., -vWPos.y / 1.28, 6.)).rgb * vec3(1.0, .60, .46); bool teglas = typ == 0. && rb < .13;
      if (abs(fn.y) < .5) { float kosz = vn(vec2(uu * .7, hy * .09)) * .18 + vn(vec2(uu * 3., hy * .4)) * .06; vec3 c, fk = vec3(0.); float gl = 0., lam = 0.;
        if (vF.w < -500. || hy < .35) { c = teglas ? tgl : alap * falT; if (hy < .35 && vF.w > -500.) c = mix(alap, vec3(.2), .75) * texture(uFel, vec3(uu / 2., -vWPos.y / 2., 5.)).rgb * 2.; }
        else { vec2 id = floor(cw), f = fract(cw); float h = h21(id + rb * 131. + 2.), ho = h21(vec2(id.x, rb * 57.)), lay; bool fsz = id.y < 1.;
          if (typ == 0.) lay = fsz && id.x == floor(rb * 2.) && fract(rb * 37.) > .35 ? 15. : h > .74 ? -1. : 12. + floor(fract(rb * 7.) * 2.99);
          else { float uz = fract(rb * 13.), kapu = mod(id.x + floor(rb * 17.), 6.); lay = typ == 1. ? (ho < .3 && !fsz ? 3. : floor(h * 2.99)) : typ == 2. ? 4. + floor(fract(rb * 5.) * 2.99) : 7. + floor(fract(rb * 5.) * 1.99);
            if (fsz) lay = kapu == 2. ? 11. : typ > 1. && uz > .45 ? (mod(id.x + floor(rb * 23.), 4.) == 0. ? 9. : 10.) : lay; }
          if (lay < 0.) c = teglas ? tgl : alap * falT;
          else { vec4 t = textureGrad(uHom, vec3(f.x, 1. - f.y, lay), gx, gy); float szi = 1. - smoothstep(.15, .42, t.a); gl = smoothstep(.75, .95, t.a); c = mix(t.rgb, teglas ? tgl : alap * t.rgb * 2., szi); lam = step(.55, h21(id * 1.7 + rb * 77.)) * gl; fk = vec3(.10, .08, .05) + t.rgb * vec3(2.3, 1.75, 1.05); } }
        c *= 1. - kosz * (1. - gl); c *= mix(.68, 1., smoothstep(0., 1.3, hy + vn(vec2(uu, 3.)) * .4));
        vec3 vd = normalize(vWPos - cameraPosition), rf = reflect(vd, fn); float fr = .10 + .8 * pow(1. - abs(dot(vd, fn)), 3.); vec3 eg = mix(uSkyHor * .8, uSkyTop, clamp(rf.y * 1.5, 0., 1.)) * smoothstep(-.12, .1, rf.y) * (1. - uNight * .95);
        c = mix(c, eg, gl * fr * .75); diffuseColor.rgb = c; totalEmissiveRadiance += lam * uNight * fk * (.5 + .8 * h21(floor(cw) + 9.)); }
      else if (fn.y > .5 && fn.y < .97) { float sl = sqrt(max(1. - fn.y * fn.y, .01)); diffuseColor.rgb = alap * texture(uFel, vec3(uu / 2.4, -vWPos.y / sl / 2.4, 7.)).rgb * 2. * (.82 + .3 * vn(wp * .5)) * mix(vec3(1.), vec3(.8, .9, .72), smoothstep(.62, .85, vn(wp * .9 + rb * 40.)) * .5); }
      else if (fn.y >= .97) diffuseColor.rgb = alap * texture(uFel, vec3(wp / 4., 11.)).rgb * 2. * (.8 + .35 * vn(wp * .23)); }`); }; bMat.customProgramCacheKey = () => 'osm-epulet-tex'; }
  const lampMat = new THREE.PointsMaterial({ color: 0xffc070, size: 8, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const waterMat = opt.waterMat;

  /* ---- megyék betöltése ---- */
  function county(id) { let c = C.get(id); if (c) { c.used = performance.now(); return c; } const m = megyek()[id];
    c = { id, m, ax: m[0], sx: m[1], ay: m[2], st: 0, used: performance.now(), bin: null, haz: null, bst: 0, water: [] }; C.set(id, c); const q = ver ? '?v=' + ver : '';
    fetch(BASE + id + '.json' + q).then(r => r.json()).then(md => { prepJson(c, md); c.st = 1; markDirty([c.m[3], c.m[4], c.m[5], c.m[6]]); }).catch(() => { c.st = -1; });
    return c; }
  function loadBig(c) { if (c.bst) return; c.bst = 1; const q = ver ? '?v=' + ver : '';
    Promise.all([fetch(BASE + c.id + '.bin' + q).then(r => r.arrayBuffer()), fetch(BASE + c.id + '.haz' + q).then(r => r.arrayBuffer())])
      .then(([b, h]) => { c.bin = new DataView(b); c.TXN = c.bin.getUint16(4, true); c.TYN = c.bin.getUint16(6, true); c.haz = new DataView(h); c.bst = 2; markDirty([c.m[3], c.m[4], c.m[5], c.m[6]]); })
      .catch(() => { c.bst = -1; }); }
  const toN = (c, x, y) => [c.ax + x * c.sx, c.ay + y];
  const owns = (c, x, y) => { const i = Math.floor(x / MASK), j = Math.floor(y / MASK); return i >= 0 && j >= 0 && i < c.MW && j < c.MH && c.own[j * c.MW + i] > 0; };
  function prepJson(c, md) {
    // tulajdon-maszk a megye körvonalából (256 m)
    c.MW = Math.ceil(md.W / MASK) + 1; c.MH = Math.ceil(md.H / MASK) + 1; const cv = document.createElement('canvas'); cv.width = c.MW; cv.height = c.MH; const x = cv.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; for (const f of md.outl) { x.beginPath(); for (let i = 0; i < f.length; i += 2) (i ? x.lineTo : x.moveTo).call(x, f[i] / MASK, f[i + 1] / MASK); x.closePath(); x.fill(); }   // a gyűrűk egyesítése (Pest + Budapest)
    const d = x.getImageData(0, 0, c.MW, c.MH).data; c.own = new Uint8Array(c.MW * c.MH); for (let i = 0; i < c.own.length; i++) c.own[i] = d[i * 4 + 3] >= 128 ? 1 : 0;
    // vasút: szakaszok 2 km-es rácscellákba (országos koordináták)
    c.rails = new Map(); for (const f of md.rails) for (let i = 0; i + 3 < f.length; i += 2) { const mx = (f[i] + f[i + 2]) / 2, my = (f[i + 1] + f[i + 3]) / 2; if (!owns(c, mx, my)) continue;
      const [ax, az] = toN(c, f[i], f[i + 1]), [bx, bz] = toN(c, f[i + 2], f[i + 3]), k = Math.floor((ax + bx) / 2 / LEAF) + ':' + Math.floor((az + bz) / 2 / LEAF); let a = c.rails.get(k); if (!a) c.rails.set(k, a = []); a.push(ax, az, bx, bz); }
    if (opt.reszletes) { c.foly = new Map(); for (const [w, f] of md.water) for (let i = 0; i + 3 < f.length; i += 2) { const mx = (f[i] + f[i + 2]) / 2, my = (f[i + 1] + f[i + 3]) / 2; if (!owns(c, mx, my)) continue; const [ax, az] = toN(c, f[i], f[i + 1]), [bx, bz] = toN(c, f[i + 2], f[i + 3]), k = Math.floor((ax + bx) / 2 / LEAF) + ':' + Math.floor((az + bz) / 2 / LEAF); let a = c.foly.get(k); if (!a) c.foly.set(k, a = []); a.push(ax, az, bx, bz, w); } }
    c.md = { wpoly: md.wpoly, water: md.water }; buildWater(c); }

  /* ---- vízfelületek (tavak, folyópartok, folyók) ---- */
  function buildWater(c) { if (!waterMat) return;
    for (const rings of c.md.wpoly) { const o = rings[0]; if (!o || o.length < 6) continue; const [fx, fz] = toN(c, o[0], o[1]), key = Math.round(fx / 5) + ':' + Math.round(fz / 5) + ':' + o.length; if (waterKeys.has(key)) continue; waterKeys.add(key);
      const pts = ring => { const a = []; for (let i = 0; i < ring.length; i += 2) { const [X, Z] = toN(c, ring[i], ring[i + 1]); a.push(new THREE.Vector2(X - fx, Z - fz)); } return a; };
      // raszteres kitöltés (a tópartok gyakran önmetszők, a fülvágó háromszögelés elbukik rajtuk): soronkénti futamokból négyszögek
      const outer = pts(o), holes = rings.slice(1).filter(r => r.length >= 6).map(pts); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of outer) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.y); z1 = Math.max(z1, v.y); }
      const big = Math.max(x1 - x0, z1 - z0) > 5000, cs = Math.max(10, Math.max(x1 - x0, z1 - z0) / 3000), nx = Math.ceil((x1 - x0) / cs) + 1, nz = Math.ceil((z1 - z0) / cs) + 1;
      const cv = document.createElement('canvas'); cv.width = nx; cv.height = nz; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#fff'; cx.beginPath();
      for (const r of [outer, ...holes]) { r.forEach((v, k) => (k ? cx.lineTo : cx.moveTo).call(cx, (v.x - x0) / cs, (v.y - z0) / cs)); cx.closePath(); } cx.fill('evenodd'); const D = cx.getImageData(0, 0, nx, nz).data;
      let lvl = 1e9; if (!big) for (let k = 0; k < outer.length; k += Math.max(1, outer.length / 24 | 0)) lvl = Math.min(lvl, ground(fx + outer[k].x, fz + outer[k].y));
      const P3 = [], maxRun = big ? Math.ceil(250 / cs) : 1e9, Hh = (x, z) => (big ? ground(fx + x, fz + z) : lvl) + .8;
      for (let j = 0; j < nz; j++) for (let k = 0; k < nx;) { if (D[(j * nx + k) * 4 + 3] < 128) { k++; continue; } let e = k; while (e < nx && e - k < maxRun && D[(j * nx + e) * 4 + 3] >= 128) e++;
        const xa = x0 + k * cs, xb = x0 + e * cs, za = z0 + j * cs, zb = za + cs, a = Hh(xa, za), b2 = Hh(xa, zb), c2 = Hh(xb, za), d2 = Hh(xb, zb); P3.push(xa, a, za, xa, b2, zb, xb, c2, za, xb, c2, za, xa, b2, zb, xb, d2, zb); k = e; }
      if (!P3.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, waterMat); mesh.position.set(fx, 0, fz); mesh.userData = { fx, fz, big, key }; root.add(mesh); c.water.push(mesh); }
    // folyók: szalag a megadott szélességgel
    const pos = [], idx = []; let ox = null, oz = null;
    for (const [w, f] of c.md.water) for (let i = 0; i + 3 < f.length; i += 2) { const mx = (f[i] + f[i + 2]) / 2, my = (f[i + 1] + f[i + 3]) / 2; if (!owns(c, mx, my)) continue;
      const [ax, az] = toN(c, f[i], f[i + 1]), [bx, bz] = toN(c, f[i + 2], f[i + 3]); if (ox === null) { ox = ax; oz = az; } const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
      const ha = ground(ax, az) + .25, hb = ground(bx, bz) + .25, n = pos.length / 3; pos.push(ax + nx - ox, ha, az + nz - oz, ax - nx - ox, ha, az - nz - oz, bx + nx - ox, hb, bz + nz - oz, bx - nx - ox, hb, bz - nz - oz); idx.push(n, n + 2, n + 1, n + 2, n + 3, n + 1); }
    if (pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, waterMat); mesh.position.set(ox, 0, oz); mesh.userData = { river: 1 }; root.add(mesh); c.water.push(mesh); } }
  function redoWater(c, b) { // betöltődött domborzati csempe: a víz magassága igazodik
    for (const m of c.water) { if (m.userData.river) continue; const g = m.geometry, p = g.attributes.position, { fx, fz, big } = m.userData; const bs = g.boundingSphere; if (fx + bs.center.x + bs.radius < b[0] || fx + bs.center.x - bs.radius > b[2] || fz + bs.center.z + bs.radius < b[1] || fz + bs.center.z - bs.radius > b[3]) continue;
      if (big) { for (let i = 0; i < p.count; i++) p.setY(i, ground(fx + p.getX(i), fz + p.getZ(i)) + .8); } else { let lvl = 1e9; for (let i = 0; i < p.count; i += Math.max(1, p.count / 24 | 0)) lvl = Math.min(lvl, ground(fx + p.getX(i), fz + p.getZ(i))); for (let i = 0; i < p.count; i++) p.setY(i, lvl + .8); }
      p.needsUpdate = true; } }

  /* ---- .bin / .haz dekódolás ---- */
  function nodes(c, t) { const DV = c.bin, io = 8 + 12 * t, off = DV.getUint32(io, true), nn = DV.getUint16(io + 4, true), bx = Math.floor(t / c.TYN) * T, by = (t % c.TYN) * T, o = new Float32Array(nn * 2);
    for (let i = 0; i < nn; i++) { o[2 * i] = bx + DV.getUint16(off + i * 4, true) / 32; o[2 * i + 1] = by + DV.getUint16(off + i * 4 + 2, true) / 32; } return o; }
  function tileRange(c, x0, z0, S) { const lx0 = (x0 - c.ax) / c.sx, lx1 = (x0 + S - c.ax) / c.sx, ly0 = z0 - c.ay, ly1 = z0 + S - c.ay;
    return [Math.max(0, Math.floor(lx0 / T) - 1), Math.min(c.TXN - 1, Math.floor(lx1 / T)), Math.max(0, Math.floor(ly0 / T) - 1), Math.min(c.TYN - 1, Math.floor(ly1 / T))]; }
  const inLeaf = (X, Z, x0, z0) => X >= x0 && X < x0 + LEAF && Z >= z0 && Z < z0 + LEAF;
  const countiesAt = (x0, z0) => { const out = []; for (const id in megyek()) { const m = megyek()[id]; if (m[3] - 50 > x0 + LEAF || m[5] + 50 < x0 || m[4] - 50 > z0 + LEAF || m[6] + 50 < z0) continue; out.push(county(id)); } return out; };

  /* ---- utak, sínek, lámpák egy 2 km-es csonkhoz ---- */
  const varj = cs => cs.some(c => c.st === 0 || c.bst < 2 && c.bst !== -1 && (loadBig(c), true));
  function nyersUt(x0, z0) { const cs = countiesAt(x0, z0); if (varj(cs)) return null; const EL = [];
    for (const c of cs) { if (c.bst !== 2) continue; const [tx0, tx1, ty0, ty1] = tileRange(c, x0, z0, LEAF), DV = c.bin;
      for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) { const t = tx * c.TYN + ty, io = 8 + 12 * t, off = DV.getUint32(io, true); if (!off) continue; const nn = DV.getUint16(io + 4, true), ne = DV.getUint32(io + 8, true), A = nodes(c, t), nb = new Map();
        for (let i = 0, o = off + nn * 4; i < ne; i++, o += 6) { const a = DV.getUint16(o, true), b = DV.getUint16(o + 2, true), cc = DV.getUint8(o + 4), f = DV.getUint8(o + 5); if (f & 16) continue;
          const t2 = t + (Math.floor(cc / 3) - 1) * c.TYN + (cc % 3 - 1); let B = t2 === t ? A : nb.get(t2); if (!B) { B = nodes(c, t2); nb.set(t2, B); }
          const lx = (A[2 * a] + B[2 * b]) / 2, ly = (A[2 * a + 1] + B[2 * b + 1]) / 2, [mx, mz] = toN(c, lx, ly); if (!inLeaf(mx, mz, x0, z0) || !owns(c, lx, ly) || inAirport(mx, mz) || Math.hypot(mx - PAD[0], mz - PAD[1]) < 32) continue;
          EL.push(...toN(c, A[2 * a], A[2 * a + 1]), ...toN(c, B[2 * b], B[2 * b + 1]), f); } } }
    return EL; }
  const cella = (x0, z0, mi) => { const k = Math.round(x0 / LEAF) + ':' + Math.round(z0 / LEAF), out = []; for (const c of C.values()) { const a = c[mi]?.get(k); if (a) for (const v of a) out.push(v); } return out; };
  let REND = null;
  /* pontos víz: tópoligonban vagy folyószalagon van-e a pont (2 m-es gyorstár) */
  const VZ = new Map(); function vizE(x, z) { const k = Math.round(x / 2) * 4194304 + Math.round(z / 2); let v = VZ.get(k); if (v !== undefined) return v; v = false; let var_ = false;
    for (const c of C.values()) { if (c.st !== 1) { if (c.st === 0) var_ = true; continue; } if (x < c.m[3] - 50 || x > c.m[5] + 50 || z < c.m[4] - 50 || z > c.m[6] + 50) continue;
      if (!c.wb) c.wb = c.md.wpoly.filter(r => r[0]?.length >= 6).map(r => { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < r[0].length; i += 2) { a = Math.min(a, r[0][i]); b = Math.max(b, r[0][i]); d = Math.min(d, r[0][i + 1]); e = Math.max(e, r[0][i + 1]); } return [a, d, b, e, r]; });
      const lx = (x - c.ax) / c.sx, lz = z - c.ay; for (const [a, d, b, e, r] of c.wb) { if (lx < a || lx > b || lz < d || lz > e) continue; let be = false; for (const g of r) for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2) if ((g[i + 1] > lz) !== (g[j + 1] > lz) && lx < (g[j] - g[i]) * (lz - g[i + 1]) / (g[j + 1] - g[i + 1]) + g[i]) be = !be; if (be) { v = true; break; } }
      if (!v && c.foly) for (let a = -1; a <= 1 && !v; a++) for (let b = -1; b <= 1 && !v; b++) { const f = c.foly.get((Math.floor(x / LEAF) + a) + ':' + (Math.floor(z / LEAF) + b)); if (f) for (let i = 0; i < f.length; i += 5) { const dx = f[i + 2] - f[i], dz = f[i + 3] - f[i + 1], t = Math.max(0, Math.min(1, ((x - f[i]) * dx + (z - f[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - f[i] - dx * t, z - f[i + 1] - dz * t) < f[i + 4] / 2) { v = true; break; } } }
      if (v) break; }
    if (var_ && !v) return v; if (VZ.size > 40000) VZ.clear(); VZ.set(k, v); return v; }
  function utHalo(r, x0, z0) { const g = new THREE.Group(); g.position.set(x0, 0, z0); g.userData.segs = new Float32Array(r.segs); g.userData.h2 = r.h2; g.userData.falak = r.falak; g.userData.sin = r.sin; if (!r.pos.length) return g;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(r.pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(r.col, 3)); if (TEX) geo.setAttribute('aK', new THREE.Uint8BufferAttribute(r.faj, 1));
    const nrm = new Float32Array(r.pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, roadMat); m.receiveShadow = true; m.renderOrder = 1; g.add(m); return g; }
  function buildRoads(x0, z0) { if (REND) { const r = REND.epit(Math.round(x0 / LEAF), Math.round(z0 / LEAF)); return r && utHalo(r, x0, z0); }
    const cs = countiesAt(x0, z0); if (cs.some(c => c.st === 0 || c.bst < 2 && c.bst !== -1 && (loadBig(c), true))) return null;
    const pos = [], col = [], lamps = [], segs = [], faj = []; let curK = 0;   // faj: 0 aszfalt, 1 járda, 2 útburkolati jel, 3 szegély, 4 földút, 5 zúzottkő
    const quad = (ax, az, ha, bx, bz, hb, w, c0) => { const rgb = lin(c0); const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
      pos.push(ax + nx - x0, ha, az + nz - z0, bx + nx - x0, hb, bz + nz - z0, ax - nx - x0, ha, az - nz - z0, bx + nx - x0, hb, bz + nz - z0, bx - nx - x0, hb, bz - nz - z0, ax - nx - x0, ha, az - nz - z0); for (let k = 0; k < 6; k++) { col.push(rgb[0], rgb[1], rgb[2]); faj.push(curK); } };
    /* a talajra terített útdarab: mind a négy sarka a saját helyén veszi fel a terep magasságát (lejtőn az út keresztben is követi a domboldalt, nem lóg bele a föld) */
    const dquad = (ax, az, bx, bz, nx, nz, o0, o1, rgb, lift) => { const c = [[ax + nx * o1, az + nz * o1], [bx + nx * o1, bz + nz * o1], [ax + nx * o0, az + nz * o0], [bx + nx * o1, bz + nz * o1], [bx + nx * o0, bz + nz * o0], [ax + nx * o0, az + nz * o0]];
      for (const [x, z] of c) { pos.push(x - x0, ground(x, z) + lift, z - z0); col.push(rgb[0], rgb[1], rgb[2]); faj.push(curK); } };
    const strip = (ax, az, bx, bz, w, rgb, lift, bridge) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / STEP));
      if (bridge) { let px = ax, pz = az, ph = bridge[0]; for (let s = 1; s <= n; s++) { const t = s / n, qx = ax + (bx - ax) * t, qz = az + (bz - az) * t, qh = bridge[0] + (bridge[1] - bridge[0]) * t; quad(px, pz, ph, qx, qz, qh, w, rgb); px = qx; pz = qz; ph = qh; } return; }
      // töréspontok: egyenletes lépések + ahol a szakasz átlépi a terep-háló éleit (rácsvonalak és a cellák átlója) – ott törik meg a talaj síkja
      const ts = [0, 1]; for (let s = 1; s < n; s++) ts.push(s / n); const dx = bx - ax, dz = bz - az;
      for (const [o, d] of [[ax, dx], [az, dz], [ax + az, dx + dz]]) { if (Math.abs(d) < 1e-6) continue; const k0 = Math.ceil(Math.min(o, o + d) / G), k1 = Math.floor(Math.max(o, o + d) / G); for (let k = k0; k <= k1; k++) { const t = (k * G - o) / d; if (t > .001 && t < .999) ts.push(t); } }
      ts.sort((a, b) => a - b); const l = L || 1, nx = -dz / l, nz = dx / l, c = lin(rgb), ket = w >= 3 && STEP <= 12;   // széles úton (földközeli játékban) középső csúcssor is van
      for (let i = 1; i < ts.length; i++) { if (ts[i] - ts[i - 1] < 1e-4) continue; const px = ax + dx * ts[i - 1], pz = az + dz * ts[i - 1], qx = ax + dx * ts[i], qz = az + dz * ts[i];
        if (ket) { dquad(px, pz, qx, qz, nx, nz, 0, w / 2, c, lift); dquad(px, pz, qx, qz, nx, nz, -w / 2, 0, c, lift); } else dquad(px, pz, qx, qz, nx, nz, -w / 2, w / 2, c, lift); } };
    /* hídláncok: a híd végpontjai (ahol rendes út csatlakozik, vagy a lánc véget ér) a terep magasságán vannak, köztük a pálya egyenletesen fut (a völgy fölött nem süllyed le, a rávezető úthoz lépcső nélkül illeszkedik) */
    const hidMagassag = EL => { const kulcs = (x, z) => Math.round(x * 2) + ':' + Math.round(z * 2), szom = new Map(), rendes = new Set(), xy = new Map(), out = new Map();
      for (let e = 0; e < EL.length; e += 5) { const ka = kulcs(EL[e], EL[e + 1]), kb = kulcs(EL[e + 2], EL[e + 3]); xy.set(ka, [EL[e], EL[e + 1]]); xy.set(kb, [EL[e + 2], EL[e + 3]]);
        if (EL[e + 4] & 8) { for (const [p, q] of [[ka, kb], [kb, ka]]) { if (!szom.has(p)) szom.set(p, []); szom.get(p).push(q); } } else { rendes.add(ka); rendes.add(kb); } }
      if (!szom.size) return out; const H = new Map(), fix = new Set();
      for (const [k, sz] of szom) { const [x, z] = xy.get(k), g = ground(x, z); H.set(k, g); if (rendes.has(k) || sz.length === 1) fix.add(k); }
      for (let it = 0; it < 200; it++) { let valt = 0; for (const [k, sz] of szom) { if (fix.has(k)) continue; let t = 0, w = 0; for (const q of sz) { const [x1, z1] = xy.get(k), [x2, z2] = xy.get(q), d = 1 / (Math.hypot(x2 - x1, z2 - z1) || 1); t += H.get(q) * d; w += d; } const uj = t / w; valt = Math.max(valt, Math.abs(uj - H.get(k))); H.set(k, uj); } if (valt < .01) break; }
      for (let e = 0; e < EL.length; e += 5) if (EL[e + 4] & 8) { const cl = EL[e + 4] & 7, l = LIFT + cl * .01; out.set(e, [H.get(kulcs(EL[e], EL[e + 1])) + l, H.get(kulcs(EL[e + 2], EL[e + 3])) + l]); }
      return out; };
    const bridgeH = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; let h = -1e9; for (const k of [-320, -160, 0, l / 2, l, l + 160, l + 320]) h = Math.max(h, ground(ax + ux * k, az + uz * k)); return [h + 1.2, h + 1.2]; };
    for (const c of cs) { if (c.bst !== 2) continue; const [tx0, tx1, ty0, ty1] = tileRange(c, x0 - 600, z0 - 600, LEAF + 1200), DV = c.bin;
      const EL = [];   // először összegyűjtjük az éleket: a hidak magasságát a hídláncok két végéből számoljuk
      for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) { const t = tx * c.TYN + ty, io = 8 + 12 * t, off = DV.getUint32(io, true); if (!off) continue; const nn = DV.getUint16(io + 4, true), ne = DV.getUint32(io + 8, true), A = nodes(c, t), nb = new Map();
        for (let i = 0, o = off + nn * 4; i < ne; i++, o += 6) { const a = DV.getUint16(o, true), b = DV.getUint16(o + 2, true), cc = DV.getUint8(o + 4), f = DV.getUint8(o + 5); if (f & 16) continue;
          const t2 = t + (Math.floor(cc / 3) - 1) * c.TYN + (cc % 3 - 1); let B = t2 === t ? A : nb.get(t2); if (!B) { B = nodes(c, t2); nb.set(t2, B); }
          const lax = A[2 * a], lay = A[2 * a + 1], lbx = B[2 * b], lby = B[2 * b + 1]; if (!owns(c, (lax + lbx) / 2, (lay + lby) / 2)) continue;
          const [ax, az] = toN(c, lax, lay), [bx, bz] = toN(c, lbx, lby); const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (mx < x0 - 600 || mx > x0 + LEAF + 600 || mz < z0 - 600 || mz > z0 + LEAF + 600 || inAirport((ax + bx) / 2, (az + bz) / 2) || Math.hypot((ax + bx) / 2 - PAD[0], (az + bz) / 2 - PAD[1]) < 32) continue;
          EL.push(ax, az, bx, bz, f | (inLeaf(mx, mz, x0, z0) ? 256 : 0)); } }
      const hidak = hidMagassag(EL);
      // csomópontok fokszáma a belterületi utakon (zebrához)
      const fok = new Map(), kk = (x, z) => Math.round(x * 2) + ':' + Math.round(z * 2); if (opt.reszletes) for (let e = 0; e < EL.length; e += 5) { const f = EL[e + 4]; if (!(f & 32) || (f & 8) || !(f & 7)) continue; for (const k of [kk(EL[e], EL[e + 1]), kk(EL[e + 2], EL[e + 3])]) fok.set(k, (fok.get(k) || 0) + 1); }
      const oldal = (ax, az, bx, bz, off, w, rgb, lift) => { const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * off, nz = (bx - ax) / l * off; strip(ax + nx, az + nz, bx + nx, bz + nz, w, rgb, lift); };
      for (let e = 0; e < EL.length; e += 5) { if (!(EL[e + 4] & 256)) continue; const ax = EL[e], az = EL[e + 1], bx = EL[e + 2], bz = EL[e + 3], f = EL[e + 4] & 255;   /* a peremről csak a hídmagassághoz kellett */
          const cl = f & 7, built = f & 32, dirt = !cl && !built, w = dirt ? 3.6 : ROADW[cl], rgb = dirt ? [.5, .43, .32] : ROADC[cl];
          const br = f & 8 ? hidak.get(e) : null; curK = dirt ? 4 : 0; strip(ax, az, bx, bz, w, rgb, LIFT + cl * .01, br);
          if (opt.reszletes && !br && !dirt) { const L0 = Math.hypot(bx - ax, bz - az), l0 = LIFT + cl * .01;
            if (built && cl <= 3) for (const sd of [-1, 1]) { curK = 3; oldal(ax, az, bx, bz, sd * (w / 2 + .08), .16, [.74, .73, .7], l0 + .07); curK = 1; oldal(ax, az, bx, bz, sd * (w / 2 + 1.1), 1.9, [.56, .55, .52], l0 + .05); }   /* szegély és járda */
            curK = 2; if (cl >= 2) for (const sd of [-1, 1]) oldal(ax, az, bx, bz, sd * (w / 2 - .35), .13, [.9, .9, .86], l0 + .016);   /* szélső záróvonal */
            if (built && cl >= 1 && L0 > 14) for (const [px, pz, qx, qz] of [[ax, az, bx, bz], [bx, bz, ax, az]]) if ((fok.get(kk(px, pz)) || 0) >= 3) {   /* zebra a kereszteződés előtt */
              const ux = (qx - px) / L0, uz = (qz - pz) / L0, d0 = 4.5, d1 = 7.5; for (let o = -w / 2 + .6; o <= w / 2 - .5; o += 1.0) oldal(px + ux * d0, pz + uz * d0, px + ux * d1, pz + uz * d1, o, .5, [.93, .93, .9], l0 + .018); } }
          curK = 2; if (br) { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 8)); for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; segs.push(ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1, w, cl, f, br[0] + (br[1] - br[0]) * (t0 + t1) / 2); } }   /* a fizikának 8 m-es darabokban, mindegyik a saját magasságán */
          else segs.push(ax, az, bx, bz, w, cl, f, -1e9);
          if (MARK && !dirt && cl >= 1) { const L = Math.hypot(bx - ax, bz - az); for (let s = 1.5; s + 3 < L; s += 9) { const p0 = s / L, p1 = (s + 3) / L; strip(ax + (bx - ax) * p0, az + (bz - az) * p0, ax + (bx - ax) * p1, az + (bz - az) * p1, .14, [.92, .92, .88], LIFT + cl * .01 + .015, br ? [br[0] + .015, br[1] + .015] : null); } }
          if (built && !(f & 8)) { const L = Math.hypot(bx - ax, bz - az); for (let s = 20; s < L; s += 48) { const k = s / L, x = ax + (bx - ax) * k, z = az + (bz - az) * k, dx = (bz - az) / L, dz = -(bx - ax) / L, off2 = w / 2 + 3; lamps.push(x + dx * off2 - x0, ground(x, z) + 7, z + dz * off2 - z0); } } }
      for (const k of [Math.floor((x0 + 1) / LEAF) + ':' + Math.floor((z0 + 1) / LEAF)]) { const r = c.rails?.get(k); if (!r) continue;
        for (let i = 0; i < r.length; i += 4) { curK = 5; strip(r[i], r[i + 1], r[i + 2], r[i + 3], 6, [.42, .39, .35], .45); curK = TEX ? 5 : 0; strip(r[i], r[i + 1], r[i + 2], r[i + 3], 2.2, [.2, .17, .15], .55); } } }
    const g = new THREE.Group(); g.position.set(x0, 0, z0); g.userData.segs = new Float32Array(segs);
    if (pos.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (TEX) geo.setAttribute('aK', new THREE.Uint8BufferAttribute(faj, 1));
      const nrm = new Float32Array(pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, roadMat); m.receiveShadow = true; m.renderOrder = 1; g.add(m); }
    if (lamps.length && opt.lamps !== false) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3)); lg.computeBoundingSphere(); const lp = new THREE.Points(lg, lampMat); lp.visible = night; lp.userData.lamp = 1; g.add(lp); }
    return g; }

  /* ---- épületek egy 2 km-es csonkhoz ---- */
  const CC = new THREE.Color();
  function nyersHaz(x0, z0) { const cs = countiesAt(x0, z0); if (varj(cs)) return null; const out = [];
    const near = (X, Z) => inAirport(X, Z) || Math.hypot(X - PAD[0], Z - PAD[1]) < 50 || LANDMARKS.some(([lx, lz]) => Math.hypot(X - lx, Z - lz) < 170);
    for (const c of cs) { if (c.bst !== 2) continue; const [tx0, tx1, ty0, ty1] = tileRange(c, x0, z0, LEAF), HV = c.haz;
      for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) { const t = tx * c.TYN + ty, io = 8 + 12 * t, off = HV.getUint32(io, true); if (!off) continue; const nr = HV.getUint32(io + 4, true), pb = HV.getUint32(io + 8, true), bx = tx * T, by = ty * T;
        for (let i = 0, o = off; i < nr; i++, o += 8) { const lx = bx + HV.getUint16(o, true) / 32, ly = by + HV.getUint16(o + 2, true) / 32; if (!owns(c, lx, ly)) continue; const [X, Z] = toN(c, lx, ly); if (!inLeaf(X, Z, x0, z0) || near(X, Z)) continue;
          const hw = HV.getUint8(o + 4) / 2, hd = HV.getUint8(o + 5) / 2, a = HV.getUint8(o + 6) / 256 * Math.PI, h = HV.getUint8(o + 7), cs2 = Math.cos(a), sn = Math.sin(a);
          out.push({ ring: [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [X + (cs2 * u - sn * v) * c.sx, Z + sn * u + cs2 * v]), h, X, Z, rect: true }); }
        for (let o = off + nr * 8, end = off + nr * 8 + pb; o < end;) { const lx = bx + HV.getUint16(o, true) / 32, ly = by + HV.getUint16(o + 2, true) / 32, n = HV.getUint8(o + 4), h = HV.getUint8(o + 5); o += 6; const st = o; o += n * 4;
          if (!owns(c, lx, ly)) continue; const [X, Z] = toN(c, lx, ly); if (!inLeaf(X, Z, x0, z0) || near(X, Z) || n < 3) continue; const ring = [];
          for (let i = 0; i < n; i++) ring.push([X + HV.getInt16(st + i * 4, true) / 4 * c.sx, Z + HV.getInt16(st + i * 4 + 2, true) / 4]);
          if (ring.length > 3 && Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < .5) ring.pop(); if (ring.length >= 3) out.push({ ring, h, X, Z, rect: false }); } } }
    return out; }
  if (opt.reszletes) REND = createRendez({ LEAF, ground, viz: vizE, pontok: opt.pontok, nyersUt, nyersHaz, folyok: (x, z) => cella(x, z, 'foly'), sinek: (x, z) => cella(x, z, 'rails'), lin, ROADC, lift: LIFT, tiltott: opt.tiltott });
  function buildBuildings(x0, z0) { const lista = REND ? REND.hazak(Math.round(x0 / LEAF), Math.round(z0 / LEAF)) : nyersHaz(x0, z0); if (!lista) return null;
    const pos = [], col = [], fps = [], bas = [], typ = [], hom = []; let curB = 0, curT = 1, curE = 3, curF = 1; const SIMA = [-1000, -1000, -1000];   // hom: talpmagasság, emeletmagasság, homlokzatfajta + véletlen, cella a fal mentén (−1000: ablaktalan)
       // bas: az épület talpmagassága csúcsonként (a részletes homlokzathoz)
    const tri = (a, b, cc, rgb, u = SIMA) => { if (TEX) hom.push(curB, curE, curF, u[0], curB, curE, curF, u[1], curB, curE, curF, u[2]); pos.push(a[0], a[1], a[2], b[0], b[1], b[2], cc[0], cc[1], cc[2]); for (let k = 0; k < 3; k++) col.push(rgb[0], rgb[1], rgb[2]); if (opt.reszletes && !TEX) { bas.push(curB, curB, curB); typ.push(curT, curT, curT); } };
    /* háromszög a megadott irány felé néző lappal */ const face = (a, b, c, rgb, nx, ny, nz) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz >= 0) tri(a, b, c, rgb); else tri(a, c, b, rgb); };
    const doboz = (x, y, z, ex, ez, sx, sz, h, rgb, ytop) => { const P = (i, j, yy) => [x + ex[0] * sx * i + ez[0] * sz * j, yy, z + ex[1] * sx * i + ez[1] * sz * j], T = ytop ?? y + h;   /* tengelyhez igazított doboz (x,z középpont, ex/ez egységvektorok) */
      for (const [i0, j0, i1, j1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const a = P(i0, j0, y), b = P(i1, j1, y), c = P(i1, j1, T), d = P(i0, j0, T), mx = (i0 + i1) / 2, mz = (j0 + j1) / 2, nx = ex[0] * mx + ez[0] * mz, nz = ex[1] * mx + ez[1] * mz; face(a, b, c, rgb, nx, 0, nz); face(a, c, d, rgb, nx, 0, nz); }
      const t = [P(-1, -1, T), P(1, -1, T), P(1, 1, T), P(-1, 1, T)], tc = [rgb[0] * .8, rgb[1] * .8, rgb[2] * .8]; face(t[0], t[1], t[2], tc, 0, 1, 0); face(t[0], t[2], t[3], tc, 0, 1, 0); };
    const hsh = (x, z) => { let h = Math.imul(Math.round(x * 7) | 0, 374761393) + Math.imul(Math.round(z * 7) | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const inPoly = (ring, x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    /* családi ház teteje: túlnyúló eresz, alsó (eresz alatti) lap, nyereg-, kontyolt vagy sátortető, kémény */
    function hazTeto(ring, top, wall, roofC, r) { const [a, b, c2] = ring, l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c2[0] - b[0], c2[1] - b[1]), cx = (a[0] + c2[0]) / 2 - x0, cz = (a[1] + c2[1]) / 2 - z0;
      let ex = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], ez = [(c2[0] - b[0]) / l2, (c2[1] - b[1]) / l2], hl = l1 / 2, hs = l2 / 2; if (l2 > l1) { [ex, ez] = [ez, ex]; [hl, hs] = [hs, hl]; }
      const ov = .5, m = .62 + r * .35, rh = hs * m, ye = top - ov * m, P = (i, j, y) => [cx + ex[0] * i + ez[0] * j, y, cz + ex[1] * i + ez[1] * j];
      const tip = r < .5 ? 0 : hl - hs < 1.2 ? 2 : 1, rl = tip === 0 ? hl + ov : tip === 1 ? hl - hs : 0, rc = roofC, sc = [wall[0] * .55, wall[1] * .55, wall[2] * .55];
      const E = [P(-hl - ov, -hs - ov, ye), P(hl + ov, -hs - ov, ye), P(hl + ov, hs + ov, ye), P(-hl - ov, hs + ov, ye)], K1 = P(-rl, 0, top + rh), K2 = P(rl, 0, top + rh);
      const lap = (A, B, C, n) => { face(A, B, C, rc, n[0], 1, n[1]); face([A[0], A[1] - .1, A[2]], [B[0], B[1] - .1, B[2]], [C[0], C[1] - .1, C[2]], sc, 0, -1, 0); };
      const nz0 = [-ez[0], -ez[1]], nz1 = ez, nx0 = [-ex[0], -ex[1]], nx1 = ex;
      lap(E[0], E[1], K2, nz0); lap(E[0], K2, K1, nz0); lap(E[2], E[3], K1, nz1); lap(E[2], K1, K2, nz1);
      if (tip === 0) { for (const sg of [-1, 1]) { const n = [ex[0] * sg, ex[1] * sg]; face(P(sg * hl, -hs, top), P(sg * hl, hs, top), P(sg * hl, 0, top + rh - .05), wall, n[0], 0, n[1]); } }
      else { lap(E[1], E[2], K2, nx1); lap(E[3], E[0], K1, nx0); }
      if (r * 7 % 1 > .25) { const ki = (r * 13 % 1 - .5) * hl, kj = (r * 3 % 1 > .5 ? 1 : -1) * hs * .4, kh = top + rh * (1 - Math.abs(kj) / hs) - .3; doboz(...(() => { const q = P(ki, kj, 0); return [q[0], kh, q[2]]; })(), ex, ez, .32, .32, rh * Math.abs(kj) / hs + 1.1, r > .7 ? [.55, .3, .24] : [wall[0] * .92, wall[1] * .92, wall[2] * .92]); } }
    function building(ring, h, cx, cz, rect, m0) { // ring: [[x,z], …] országos koordinátákban, óramutató szerint vagy ellene
      let base = 1e9; for (let i = 0; i < ring.length; i += Math.max(1, ring.length / 6 | 0)) base = Math.min(base, ground(ring[i][0], ring[i][1])); let gc = ground(cx, cz), r = m0 ? hsh(m0[0], m0[1]) : hsh(cx, cz);
      /* lejtőn a padló a ház felső sarkához igazodik, lefelé lábazat fut a talajig: semmi sem kerül a föld alá */ if (opt.reszletes) { let mx = gc; for (const p of ring) { const g = ground(p[0], p[1]); mx = Math.max(mx, g); base = Math.min(base, g); } const sp = mx - base; curB = gc = sp <= 4 ? mx + .05 : base + 4 + (sp - 4) * .7; } else curB = base; base -= .6; const small = rect && h <= 9;
      /* részletes módban a kis házak valós falmagassága: földszintes (3,3 m) vagy emeletes (6,2 m) */ const hz = opt.reszletes && small, top = hz ? curB + (h >= 7.5 && r > .45 ? 6.2 : 3.3) : gc + Math.max(3, h); curT = (hz ? 0 : 1) + r * .9;
      if (TEX) { const H = top - curB - .35, r2 = hsh(cx * 1.7 + 5, cz * 2.3 - 9), fm = hz ? 0 : h >= 14 ? (r2 < .85 ? 1 : 2) : h >= 9 ? (r2 < .3 ? 1 : r2 < .7 ? 2 : 3) : (r2 < .7 ? 2 : 3); curE = H / Math.max(1, Math.round(H / (fm === 3 ? 3.6 : 3))); curF = fm + Math.round((.04 + r * .9) * 512) / 512; }
      const wall = CC.setHex(hz ? HAZFAL[(r * HAZFAL.length) | 0] : WALL[(r * WALL.length) | 0]).toArray(), roofC = CC.setHex(small ? ROOF[(hsh(cz * 1.37 + 11, cx * .71 - 5) * ROOF.length) | 0] : FLAT[(hsh(cz, cx) * FLAT.length) | 0]).toArray();
      // irány: legyen az óramutatóval ellentétes (a falak kifelé nézzenek)
      fps.push(ring);
      let ar = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; ar += p[0] * q[1] - q[0] * p[1]; } if (ar > 0) ring = ring.slice().reverse();
      const L = p => [p[0] - x0, base, p[1] - z0], U = p => [p[0] - x0, top, p[1] - z0];
      for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; const sh = .85 + .15 * Math.abs((q[0] - p[0]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)), wc = [wall[0] * sh, wall[1] * sh, wall[2] * sh];
        const hossz = Math.hypot(q[0] - p[0], q[1] - p[1]), nc = Math.round(hossz / (hz ? 3.7 : 3.3)), u0 = nc < 1 ? SIMA : [0, nc, nc], u1 = nc < 1 ? SIMA : [0, nc, 0]; tri(L(p), L(q), U(q), wc, u0); tri(L(p), U(q), U(p), wc, u1); }
      if (hz && ring.length === 4) { const k = .78 + hsh(cx + 3, cz - 7) * .3; hazTeto(ring, top, wall, roofC.map(v => v * k), r); return; }
      if (small && ring.length === 4) { // nyeregtető a hosszabb oldallal párhuzamos gerinccel
        const [a, b, c2, d] = ring, l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c2[0] - b[0], c2[1] - b[1]), rh = Math.min(l1, l2) * .38;
        const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], R = p => [p[0] - x0, top + rh, p[1] - z0];
        if (l1 >= l2) { const m1 = mid(b, c2), m2 = mid(d, a); tri(U(a), U(b), R(m1), roofC); tri(U(a), R(m1), R(m2), roofC); tri(U(c2), U(d), R(m2), roofC); tri(U(c2), R(m2), R(m1), roofC); tri(U(b), U(c2), R(m1), wall); tri(U(d), U(a), R(m2), wall); }
        else { const m1 = mid(a, b), m2 = mid(c2, d); tri(U(b), U(c2), R(m2), roofC); tri(U(b), R(m2), R(m1), roofC); tri(U(d), U(a), R(m1), roofC); tri(U(d), R(m1), R(m2), roofC); tri(U(a), U(b), R(m1), wall); tri(U(c2), U(d), R(m2), wall); }
        return; }
      if (opt.reszletes) { /* attika: a fal 0,7 m-rel a tető fölé nyúlik, magas épületen gépház */ const at = top + .7, Ua = p => [p[0] - x0, at, p[1] - z0], ac = [wall[0] * .9, wall[1] * .9, wall[2] * .9];
        for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; tri(U(p), U(q), Ua(q), ac); tri(U(p), Ua(q), Ua(p), ac); }
        if (h >= 12 && ring.length >= 4) { let mx = 0, mz = 0; for (const p of ring) { mx += p[0]; mz += p[1]; } mx /= ring.length; mz /= ring.length; const e0 = ring[1][0] - ring[0][0], e1 = ring[1][1] - ring[0][1], el = Math.hypot(e0, e1) || 1, ex = [e0 / el, e1 / el];
          if (inPoly(ring, mx, mz)) doboz(mx - x0, top, mz - z0, ex, [-ex[1], ex[0]], 2.2, 1.6, 2.6, [wall[0] * .85, wall[1] * .85, wall[2] * .85]); } }
      // lapos tető: fülvágó háromszögelés; minden háromszög felfelé néz (különben a hátlapeldobás eltüntetné); ha a sokszög önmetsző és a háromszögelés hiányos, legyezőre esik vissza
      const up = (a, b, c) => { if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0) tri(a, b, c, roofC); else tri(a, c, b, roofC); };
      let pa = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; pa += p[0] * q[1] - q[0] * p[1]; } pa = Math.abs(pa / 2);
      let t2; try { t2 = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []); } catch (_) { t2 = []; }
      let ta = 0; for (const [i, j, k] of t2) ta += Math.abs((ring[j][0] - ring[i][0]) * (ring[k][1] - ring[i][1]) - (ring[k][0] - ring[i][0]) * (ring[j][1] - ring[i][1])) / 2;
      if (t2.length && ta > pa * .9) for (const [i, j, k] of t2) up(U(ring[i]), U(ring[j]), U(ring[k]));
      else { let mx = 0, mz = 0; for (const p of ring) { mx += p[0]; mz += p[1]; } const C = U([mx / ring.length, mz / ring.length]); for (let i = 0; i < ring.length; i++) up(C, U(ring[i]), U(ring[(i + 1) % ring.length])); } }
    for (const h of lista) building(h.ring, h.h, h.X, h.Z, h.rect, h.m);
    if (!pos.length) { const e = new THREE.Group(); e.userData.fps = fps; return e; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (opt.reszletes && !TEX) { geo.setAttribute('aB', new THREE.Float32BufferAttribute(bas, 1)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(typ, 1)); } if (TEX) geo.setAttribute('aF', new THREE.Float32BufferAttribute(hom, 4)); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, bMat); m.position.set(x0, 0, z0); m.castShadow = true; m.receiveShadow = true; m.userData.fps = fps; return m; }

  /* ---- frissítés: a terep látható közeli csonkjai szerint ---- */
  const dirty = new Set();
  function markDirty(b) { for (const map of [roadOv, bldOv]) for (const [k, e] of map) { const [x0, z0] = e.xz; if (x0 < b[2] + 400 && x0 + LEAF > b[0] - 400 && z0 < b[3] + 400 && z0 + LEAF > b[1] - 400) e.dirty = true; } }
  onTile(b => { markDirty(b); for (const c of C.values()) if (c.water.length) redoWater(c, b); });
  function drop(map, k) { const e = map.get(k); if (!e) return; if (e.o) { root.remove(e.o); e.o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); } map.delete(k); }
  function update(cam, dt) { frame++; const leaves = [], cx = Math.floor(cam.position.x / LEAF), cz = Math.floor(cam.position.z / LEAF), K = Math.ceil(Math.max(roadR, bldR) / LEAF) + 1, hy = Math.max(0, cam.position.y - ground(cam.position.x, cam.position.z));
    if (hy < 6000) for (let j = -K; j <= K; j++) for (let i = -K; i <= K; i++) { const x0 = (cx + i) * LEAF, z0 = (cz + j) * LEAF, dx = Math.max(0, x0 - cam.position.x, cam.position.x - x0 - LEAF), dz = Math.max(0, z0 - cam.position.z, cam.position.z - z0 - LEAF); leaves.push([x0, z0, Math.hypot(dx, dz, hy * .5)]); }
    const n = SU.uNight.value > .5; if (n !== night) { night = n; for (const e of roadOv.values()) e.o?.traverse(x => { if (x.userData.lamp) x.visible = night; }); }
    const p = cam.position;
    // megyék: a json a közelben, a nagy fájlok az épület/út-sugáron belül
    if (frame % 30 === 0) for (const id in megyek()) { const m = megyek()[id], dx = Math.max(0, m[3] - p.x, p.x - m[5]), dz = Math.max(0, m[4] - p.z, p.z - m[6]), d = Math.hypot(dx, dz);
      if (d < 30000) { const c = county(id); if (d < roadR + 3000 && c.st === 1) loadBig(c); }
      else if (d > 60000 && C.has(id)) { const c = C.get(id); if (performance.now() - c.used > 30000) { for (const w of c.water) { root.remove(w); w.geometry.dispose(); waterKeys.delete(w.userData.key); } C.delete(id); } } }
    if (frame % 20 === 0 && opt.waterR) for (const c of C.values()) for (const w of c.water || []) { const bs = w.geometry.boundingSphere; if (!bs) continue; w.visible = Math.hypot(bs.center.x + w.position.x - p.x, bs.center.z + w.position.z - p.z) - bs.radius < opt.waterR; }   /* csak a közeli tavak, folyók */
    // a kívánt csonkok
    const wantR = new Map(), wantB = new Map(); for (const [x0, z0, d] of leaves) { const k = x0 + ':' + z0; if (d < roadR) wantR.set(k, [x0, z0, d]); if (d < bldR) wantB.set(k, [x0, z0, d]); }
    for (const [map, want] of [[roadOv, wantR], [bldOv, wantB]]) { for (const k of [...map.keys()]) if (!want.has(k)) { const e = map.get(k); if (e.far === undefined) e.far = 0; e.far += dt; if (e.far > 3) drop(map, k); else if (e.o) e.o.visible = false; } }
    const todo = []; for (const [map, want, fn] of [[roadOv, wantR, buildRoads], [bldOv, wantB, buildBuildings]]) for (const [k, v] of want) { const e = map.get(k); if (e) { e.far = 0; if (e.o) e.o.visible = true; } if (!e || e.dirty) todo.push([v[2], map, k, v, fn]); }
    todo.sort((a, b) => a[0] - b[0]); const t0 = performance.now(); let keret = 4;
    if (REND) { const el = Math.min(500, t0 - (REND.elozo || t0)); REND.elozo = t0; keret = todo.length && todo[0][0] < 160 && !todo[0][1].has(todo[0][2]) ? Math.max(30, el * .4) : Math.max(4, el * .16); REND.szelet = keret; }   /* a jármű alatti, még hiányzó négyzet sürgős; a többi a képkockaidőhöz mérten */
    for (const [, map, k, [x0, z0], fn] of todo) { if (performance.now() - t0 > keret) break; if (!tileReady(x0 + LEAF / 2, z0 + LEAF / 2)) continue; const o = fn(x0, z0); if (!o) continue; const old = map.get(k); if (old?.o) { root.remove(old.o); old.o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); }
      root.add(o); map.set(k, { o, xz: [x0, z0], dirty: false, far: 0 }); }
  }
  /* lekérdezések a járműfizikához: közeli épület-alaprajzok és útszakaszok (a már felépült 2 km-es csonkokból) */
  const leafAround = (map, x, z, r, fn) => { const i0 = Math.floor((x - r) / LEAF), i1 = Math.floor((x + r) / LEAF), j0 = Math.floor((z - r) / LEAF), j1 = Math.floor((z + r) / LEAF);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const e = map.get(i * LEAF + ':' + j * LEAF); if (e?.o) fn(e.o); } };
  function buildingsNear(x, z, r) { const out = []; leafAround(bldOv, x, z, r, o => { for (const ring of o.userData.fps || []) { const p = ring[0]; if (Math.abs(p[0] - x) < r + 60 && Math.abs(p[1] - z) < r + 60) out.push(ring); } }); if (REND) leafAround(roadOv, x, z, r, o => { for (const ring of o.userData.falak || []) if (Math.abs(ring[0][0] - x) < r + 10 && Math.abs(ring[0][1] - z) < r + 10) out.push(ring); }); return out; }
  // a legközelebbi útszakasz: { d (m a középvonaltól), w (szélesség), cl (osztály), f (jelzők), h (híd magassága vagy −1e9), ax, az, bx, bz }
  function roadAt(x, z, r = 30) { let best = null; leafAround(roadOv, x, z, r, o => { const s = o.userData.segs; if (!s) return;
      for (let i = 0; i < s.length; i += 8) { const ax = s[i], az = s[i + 1], bx = s[i + 2], bz = s[i + 3]; if (Math.max(ax, bx) < x - r || Math.min(ax, bx) > x + r || Math.max(az, bz) < z - r || Math.min(az, bz) > z + r) continue;
        const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
        if (!best || d - s[i + 4] / 2 < best.d - best.w / 2) best = { d, w: s[i + 4], cl: s[i + 5], f: s[i + 6], h: s[i + 7], ax, az, bx, bz, t }; } }); return best; }
  // útszakaszok egy körön belül (lapos tömb, 8 érték szakaszonként: ax, az, bx, bz, szélesség, osztály, jelzők, hídmagasság)
  function segsNear(x, z, r) { const out = []; out.h2 = []; leafAround(roadOv, x, z, r, o => { const s = o.userData.segs; if (!s) return;
      for (let i = 0; i < s.length; i += 8) { if (Math.max(s[i], s[i + 2]) < x - r || Math.min(s[i], s[i + 2]) > x + r || Math.max(s[i + 1], s[i + 3]) < z - r || Math.min(s[i + 1], s[i + 3]) > z + r) continue; for (let k = 0; k < 8; k++) out.push(s[i + k]); if (o.userData.h2) out.h2.push(o.userData.h2[i / 8]); } }); return out; }
  // foglalt-e a hely sín vagy hídpálya miatt (fák, lámpák, utcabútorok helyéhez)
  function foglalt(x, z, m = 1) { let v = false; const kozel = (a, b, c, d, r) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - dx * t, z - b - dz * t) < r; };
    leafAround(roadOv, x, z, 40, o => { if (v) return; const q = o.userData.sin, s = o.userData.segs; if (q) for (let i = 0; i < q.length && !v; i += 4) v = kozel(q[i], q[i + 1], q[i + 2], q[i + 3], 3.2 + m); if (s) for (let i = 0; i < s.length && !v; i += 8) if (s[i + 7] > -1e8) v = kozel(s[i], s[i + 1], s[i + 2], s[i + 3], s[i + 4] / 2 + .4 + m); }); return v; }
  const roadLift = cl => LIFT + cl * .01;
  // útgráf egy téglalapra (útvonaltervezéshez): { x, z: csúcskoordináták, e: [a, b, osztály, jelzők, …] } – null, ha a megyei fájlok még töltődnek
  function roadGraph(x0, z0, x1, z1) { const S = Math.max(x1 - x0, z1 - z0), cs = []; let wait = false;
    for (const id in megyek()) { const m = megyek()[id]; if (m[3] > x1 || m[5] < x0 || m[4] > z1 || m[6] < z0) continue; const c = county(id); if (c.st === -1 || c.bst === -1) continue; if (c.st !== 1 || c.bst !== 2) { if (c.st === 1) loadBig(c); wait = true; continue; } cs.push(c); }
    if (wait) return null; const key = new Map(), X = [], Z = [], E = [];
    const nid = (x, z) => { const k = Math.round(x) * 1e6 + Math.round(z); let i = key.get(k); if (i === undefined) { i = X.length; key.set(k, i); X.push(x); Z.push(z); } return i; };
    for (const c of cs) { const [tx0, tx1, ty0, ty1] = tileRange(c, x0, z0, S), DV = c.bin;
      const EL = [];   // először összegyűjtjük az éleket: a hidak magasságát a hídláncok két végéből számoljuk
      for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) { const t = tx * c.TYN + ty, io = 8 + 12 * t, off = DV.getUint32(io, true); if (!off) continue; const nn = DV.getUint16(io + 4, true), ne = DV.getUint32(io + 8, true), A = nodes(c, t), nb = new Map();
        for (let i = 0, o = off + nn * 4; i < ne; i++, o += 6) { const a = DV.getUint16(o, true), b = DV.getUint16(o + 2, true), cc = DV.getUint8(o + 4), f = DV.getUint8(o + 5); if (f & 16) continue;
          const t2 = t + (Math.floor(cc / 3) - 1) * c.TYN + (cc % 3 - 1); let B = t2 === t ? A : nb.get(t2); if (!B) { B = nodes(c, t2); nb.set(t2, B); }
          const [ax, az] = toN(c, A[2 * a], A[2 * a + 1]), [bx, bz] = toN(c, B[2 * b], B[2 * b + 1]); if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(az, bz) < z0 || Math.min(az, bz) > z1) continue;
          E.push(nid(ax, az), nid(bx, bz), f & 7, f); } } }
    return { x: X, z: Z, e: E }; }
  return { update, root, rend: REND, vizE, buildingsNear, foglalt, roadAt, segsNear, roadLift, roadGraph, set(o) { if (o.roadR) roadR = o.roadR; if (o.bldR) bldR = o.bldR; }, stats: () => ({ counties: C.size, roads: roadOv.size, bld: bldOv.size, big: [...C.values()].filter(c => c.bst === 2).length, list: [...C.values()].map(c => c.id + ':' + c.st + '/' + c.bst).join(' ') }) };
}
