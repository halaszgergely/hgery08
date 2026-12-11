// Locsolóháború – kis saját WebGL-megjelenítő low-poly jelenetekhez (textúra nélkül: csúcsszínek, napfény árnyéktérképpel, égbolt, köd).
const hex = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
export const M4 = {
  persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2), o = new Float32Array(16); o[0] = t / a; o[5] = t; o[10] = (fa + n) / (n - fa); o[11] = -1; o[14] = 2 * fa * n / (n - fa); return o; },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  // T · Ry(yaw) · Rx(pitch) · S
  trs(x, y, z, yaw, pitch, sx, sy, sz) { const cy = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), o = new Float32Array(16);
    o[0] = cy * sx; o[1] = 0; o[2] = -sy_ * sx; o[4] = sy_ * sp * sy; o[5] = cp * sy; o[6] = cy * sp * sy; o[8] = sy_ * cp * sz; o[9] = -sp * sz; o[10] = cy * cp * sz; o[12] = x; o[13] = y; o[14] = z; o[15] = 1; return o; },
  view(x, y, z, yaw, pitch) { const r = M4.trs(x, y, z, yaw, pitch, 1, 1, 1); // inverz egy tiszta forgatás + eltolásnak
    const o = new Float32Array(16); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[j * 4 + i] = r[i * 4 + j]; o[12] = -(o[0] * x + o[4] * y + o[8] * z); o[13] = -(o[1] * x + o[5] * y + o[9] * z); o[14] = -(o[2] * x + o[6] * y + o[10] * z); o[15] = 1; return o; }
};
/* ---------- geometria ---------- */
class Geo { constructor() { this.v = []; }
  tri(a, b, c, col) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const p of [a, b, c]) this.v.push(p[0], p[1], p[2], nx, ny, nz, col[0], col[1], col[2]); }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  box(a, b, col, j = 0) { const [x0, y0, z0] = a, [x1, y1, z1] = b, c = hexOr(col), sh = k => c.map(v => Math.min(1, v * k + j));
    this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], sh(1.08)); this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], sh(.7));
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], sh(.97)); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], sh(.93));
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], sh(.95)); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], sh(.9)); }
  cyl(x, z, r, h, y0, col, n = 10, cap = 1) { const c = hexOr(col); for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
      this.quad([p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y0 + h, p0[1]], [p1[0], y0 + h, p1[1]], c); if (cap) this.tri([x, y0 + h, z], [p1[0], y0 + h, p1[1]], [p0[0], y0 + h, p0[1]], c.map(v => Math.min(1, v * 1.07))); } }
  cone(x, z, r, h, y0, col, n = 8) { const c = hexOr(col); for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, k = .9 + .2 * (i % 2); this.tri([x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r], [x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], [x, y0 + h, z], c.map(v => v * k)); this.tri([x, y0, z], [x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r], c.map(v => v * .6)); } }
  hcyl(x0, z0, x1, z1, r, y, col, n = 8) { const c = hexOr(col), dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, px = -dz / l, pz = dx / l;
    for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, o = a => [px * Math.cos(a) * r, Math.sin(a) * r, pz * Math.cos(a) * r], u = o(a0), w = o(a1);
      this.quad([x0 + u[0], y + u[1], z0 + u[2]], [x1 + u[0], y + u[1], z1 + u[2]], [x1 + w[0], y + w[1], z1 + w[2]], [x0 + w[0], y + w[1], z0 + w[2]], c); } }
  sphere(r, col, st = 6, sl = 8) { const c = hexOr(col), P = (i, j) => { const t = i / st * Math.PI, f = j / sl * 6.2832; return [Math.sin(t) * Math.cos(f) * r, Math.cos(t) * r, Math.sin(t) * Math.sin(f) * r]; };
    for (let i = 0; i < st; i++) for (let j = 0; j < sl; j++) this.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), c); }
}
const hexOr = c => Array.isArray(c) ? c : hex(c);

const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
/* fő árnyaló: csúcsszín (az alfa a színezhetőség), két képkocka közti átúsztatás, napfény árnyéktérképpel, égfény, felületi zaj, köd */
const VS = `attribute vec3 aP;attribute vec3 aP2;attribute vec3 aN;attribute vec4 aC;uniform mat4 uVP;uniform mat4 uM;uniform mat4 uSV;uniform vec3 uTint;uniform float uUseTint;uniform float uWet;uniform vec3 uL;uniform vec3 uCam;uniform vec2 uFogR;uniform float uGlow;uniform float uMix;
varying vec3 vA;varying vec3 vD;varying vec3 vW;varying vec4 vS;varying float vF;varying float vUp;
void main(){vec4 w=uM*vec4(mix(aP,aP2,uMix),1.);vec3 n=normalize(mat3(uM[0].xyz,uM[1].xyz,uM[2].xyz)*aN);float d=max(dot(n,uL),0.);vec3 b=mix(aC.rgb,aC.rgb*uTint,uUseTint*aC.a);b=mix(b,b*vec3(.5,.66,1.)*.9,uWet);
vA=b*(.36+.24*(.5+.5*n.y))+uGlow*b;vD=b*.7*d;vW=w.xyz;vUp=n.y;vS=uSV*vec4(w.xyz+n*.07,1.);vF=clamp((length(w.xyz-uCam)-uFogR.x)/(uFogR.y-uFogR.x),0.,1.);gl_Position=uVP*w;}`;
const FS = PREC + `varying vec3 vA;varying vec3 vD;varying vec3 vW;varying vec4 vS;varying float vF;varying float vUp;uniform vec3 uFog;uniform float uA;uniform float uSh;uniform float uDet;uniform sampler2D uSM;uniform float uSMt;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
float unp(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float tap(vec2 p,float z){return step(z-.0009,unp(texture2D(uSM,p)));}
float bl(vec2 p,float z){vec2 g=p/uSMt-.5,i=floor(g),f=g-i;vec2 b=(i+.5)*uSMt;return mix(mix(tap(b,z),tap(b+vec2(uSMt,0.),z),f.x),mix(tap(b+vec2(0.,uSMt),z),tap(b+vec2(uSMt,uSMt),z),f.x),f.y);}
float sh(){vec3 p=vS.xyz*.5+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;float e=uSMt*.8;return (bl(p.xy+vec2(-e,-e),p.z)+bl(p.xy+vec2(e,e),p.z))*.5;}
void main(){float s=uSh>.5?sh():1.;vec2 q=vW.xz+vW.y*vec2(.37,.61);float n=(nz(q*1.9)*.45+nz(q*8.3)*.3+nz(q*.21)*.75-.75)*uDet;float ao=mix(1.,mix(.74,1.,smoothstep(0.,1.2,vW.y)),step(vUp,.5)*uDet);
vec3 c=(vA*ao+vD*s)*(1.+n*.2);gl_FragColor=vec4(mix(c,uFog,vF),uA);}`;
/* árnyéktérkép: a mélység négy bájtba csomagolva (nem kell hozzá bővítmény) */
const DVS = `attribute vec3 aP;attribute vec3 aP2;uniform mat4 uSV;uniform mat4 uM;uniform float uMix;varying float vZ;void main(){gl_Position=uSV*uM*vec4(mix(aP,aP2,uMix),1.);vZ=gl_Position.z*.5+.5;}`;
const DFS = PREC + `varying float vZ;void main(){vec4 e=fract(vZ*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;
/* égbolt: színátmenet a horizonttól a zenitig, napkorong, sodródó felhők */
const SVS = `attribute vec2 aP;varying vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,1.,1.);}`;
const SFS = PREC + `varying vec2 vP;uniform vec3 uF;uniform vec3 uR;uniform vec3 uU;uniform vec3 uL;uniform vec3 uSky;uniform vec3 uFog;uniform float uT;uniform float uCl;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 d=normalize(uF+uR*vP.x+uU*vP.y);float y=max(d.y,0.);vec3 c=mix(uFog,uSky*.82,pow(y,.55));float sd=max(dot(d,uL),0.);c+=vec3(1.,.93,.75)*(pow(sd,420.)*1.4+pow(sd,10.)*.16);
if(d.y>.015){vec2 u=d.xz/(d.y+.12)*1.25+vec2(uT*.012,uT*.004);float f=nz(u)*.5+nz(u*2.1)*.3+nz(u*4.3)*.2;float k=smoothstep(1.-uCl,1.-uCl+.22,f)*smoothstep(.015,.22,d.y);c=mix(c,mix(vec3(1.),uFog,.25)*(.9+.14*sd),k*.85);}
gl_FragColor=vec4(c,1.);}`;
const PVS = `attribute vec3 aP;attribute vec4 aC;attribute float aS;uniform mat4 uVP;uniform float uPx;varying vec4 vC;void main(){gl_Position=uVP*vec4(aP,1.);gl_PointSize=clamp(aS*uPx/gl_Position.w,1.,36.);vC=aC;}`;
const PFS = `precision mediump float;varying vec4 vC;void main(){vec2 c=gl_PointCoord-.5;float r=dot(c,c);if(r>.25)discard;gl_FragColor=vec4(vC.rgb*(1.15-r*1.6),vC.a);}`;
const SUN = (() => { const l = Math.hypot(.45, .8, .38); return [.45 / l, .8 / l, .38 / l]; })();

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) return null;
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } const al = {}; return { p, u, a: n => al[n] ?? (al[n] = gl.getAttribLocation(p, n)) }; };
  const S = prog(VS, FS), PT = prog(PVS, PFS), DP = prog(DVS, DFS), SK = prog(SVS, SFS);
  const vbo = (data, dyn) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; };
  const mk = g => ({ b: vbo(new Float32Array(g.v)), n: g.v.length / 9 });
  const unit = {}; { let g = new Geo(); g.box([-.5, -.5, -.5], [.5, .5, .5], [1, 1, 1]); unit.box = mk(g); g = new Geo(); g.cyl(0, 0, 1, 1, 0, [1, 1, 1], 10); unit.cyl = mk(g); g = new Geo(); g.cone(0, 0, 1, 1, 0, [1, 1, 1], 8); unit.cone = mk(g); g = new Geo(); g.sphere(1, [1, 1, 1]); unit.sph = mk(g); }
  let world = null, water = null, decalB = null, decalN = 0, partB = vbo(new Float32Array(8 * 3000), true), fog = [.6, .75, .9], sky = [.55, .78, .95], cloud = .45, VP = null, cam = [0, 0, 0], camO = null, fogR = [30, 90], SV = new Float32Array(16), queue = [], shOn = false, shTex = null, shFb = null, shSize = 0, shWant = 0, detail = 1;
  const skyB = vbo(new Float32Array([-1, -1, 3, -1, -1, 3]));
  /* kétféle csúcsformátum: a kódból épített elemek 9 lebegőpontos (hely, normál, szín), a betöltött modellek 20 bájtos (hely, bájtos normál, bájtos szín + színezhetőség) */
  const bindMesh = (P, m, m2) => { const pk = m.pk, st = pk ? 20 : 36, aP = P.a('aP'), aP2 = P.a('aP2'), aN = P.a('aN'), aC = P.a('aC'); gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, st, 0);
    if (aN >= 0) { gl.enableVertexAttribArray(aN); if (pk) gl.vertexAttribPointer(aN, 3, gl.BYTE, true, st, 12); else gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, st, 12); }
    if (aC >= 0) { gl.enableVertexAttribArray(aC); if (pk) gl.vertexAttribPointer(aC, 4, gl.UNSIGNED_BYTE, true, st, 16); else gl.vertexAttribPointer(aC, 3, gl.FLOAT, false, st, 24); }
    if (aP2 >= 0) { if (m2) gl.bindBuffer(gl.ARRAY_BUFFER, m2.b); gl.enableVertexAttribArray(aP2); gl.vertexAttribPointer(aP2, 3, gl.FLOAT, false, st, 0); } };
  const ID = M4.trs(0, 0, 0, 0, 0, 1, 1, 1);
  function shadowSetup(size) { if (shSize === size) return; if (shTex) { gl.deleteTexture(shTex); gl.deleteFramebuffer(shFb.f); gl.deleteRenderbuffer(shFb.r); } shSize = size; if (!size) { shTex = shFb = null; return; }
    shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(), r = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shTex, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); shFb = { f, r }; if (!ok) { shSize = -1; shTex = null; } }
  const setObj = (P, q) => { gl.uniformMatrix4fv(P.u.uM, false, q.m); gl.uniform1f(P.u.uMix, q.mix); };
  const R = {
    gl, has: n => !!unit[n],
    /* betöltött modell egy képkockája: 20 bájtos csúcsok */
    mesh(name, buf, n) { unit[name] = { b: vbo(buf), n, pk: 1 }; },
    /* M: pálya; lib: a modellkészlet (név → { tri: Float32Array hely, col: Uint8Array rgba } háromszögenként) – ha megvan, a „model” elemek a pálya hálójába sülnek */
    setMap(M, lib) { const g = new Geo(), wg = new Geo(), gc = hex(M.ground), T = 4, van = n => lib && lib[n];
      for (let x = -M.W / 2; x < M.W / 2; x += T) for (let z = -M.D / 2; z < M.D / 2; z += T) { const k = .94 + ((Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1 + 1) % 1 * .12; g.quad([x, 0, z], [x, 0, z + T], [x + T, 0, z + T], [x + T, 0, z], gc.map(v => v * k)); }
      for (const b of M.boxes) if (!(b.k & 8) && !(b.mh && van(b.mh))) g.box(b.a, b.b, b.c, 0);
      const elem = v => { if (v.t === 'box') g.box(v.a, v.b, v.c2 && lib ? v.c2 : v.c); else if (v.t === 'cyl') g.cyl(v.x, v.z, v.r, v.h, v.y0, v.c, v.n); else if (v.t === 'cone') g.cone(v.x, v.z, v.r, v.h, v.y0, v.c, v.n); else if (v.t === 'hcyl') g.hcyl(v.x0, v.z0, v.x1, v.z1, v.r, v.y, v.c); else if (v.t === 'water') wg.quad([v.a[0], v.a[1], v.a[2]], [v.a[0], v.a[1], v.b[2]], [v.b[0], v.a[1], v.b[2]], [v.b[0], v.a[1], v.a[2]], [.25, .55, .85]);
        else if (v.t === 'model') { const L = van(v.n); if (!L) { for (const a of v.alt || []) elem(a); return; } const P = L.tri, Cc = L.col, cy = Math.cos(v.yaw || 0), sy = Math.sin(v.yaw || 0), s = v.s || 1, sv = (v.sy || 1) * s, tc = v.c ? hex(v.c) : null, p = i => { const x = P[i] * s, z = P[i + 2] * s; return [v.x + cy * x + sy * z, (v.y || 0) + P[i + 1] * sv, v.z - sy * x + cy * z]; };
          for (let i = 0, j = 0; i < P.length; i += 9, j += 12) { const c = [Cc[j] / 255, Cc[j + 1] / 255, Cc[j + 2] / 255]; g.tri(p(i), p(i + 3), p(i + 6), tc && Cc[j + 3] ? c.map((x, k) => x * tc[k]) : c); } } };
      for (const v of M.vis) elem(v);
      if (world) gl.deleteBuffer(world.b); if (water) gl.deleteBuffer(water.b); world = mk(g); water = wg.v.length ? mk(wg) : null; fog = M.fog; sky = M.sky || fog; cloud = M.cloud ?? .45;
      // a nap vetítése: merőleges vetület, amely az egész pályát lefedi
      const L = SUN, rx = L[2], rz = -L[0], rl = Math.hypot(rx, rz), r = [rx / rl, 0, rz / rl], u = [L[1] * r[2] - L[2] * r[1], L[2] * r[0] - L[0] * r[2], L[0] * r[1] - L[1] * r[0]], Rr = Math.hypot(M.W / 2, M.D / 2) + 2, z0 = -Rr - 2, z1 = Rr + 14, dz = z1 - z0;
      SV.set([r[0] / Rr, u[0] / Rr, -2 * L[0] / dz, 0, r[1] / Rr, u[1] / Rr, -2 * L[1] / dz, 0, r[2] / Rr, u[2] / Rr, -2 * L[2] / dz, 0, 0, 0, (z1 + z0) / dz, 1]); },
    resize(scale) { const d = Math.min(2, devicePixelRatio || 1) * scale, w = Math.max(1, Math.round(canvas.clientWidth * d)), h = Math.max(1, Math.round(canvas.clientHeight * d)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
    /* árnyék: 0 = nincs, különben az árnyéktérkép mérete; det: felületi zaj és sarokárnyék erőssége */
    quality(shadow, det = 1) { shWant = shadow; detail = det; },
    begin(c, far) { camO = c; queue.length = 0; fogR = [far * .35, far]; VP = M4.mul(M4.persp(c.fov, canvas.width / canvas.height, .05, far + 10), M4.view(c.x, c.y, c.z, c.yaw, c.pitch)); cam = [c.x, c.y, c.z]; },
    /* a rajzolás sorba kerül: előbb az árnyéktérkép készül el belőle, utána a kép. k2 + mix: átúsztatás a k és a k2 háló között; alpha = 0: csak árnyékot vet (a saját alakunk) */
    draw(kind, m, col, wet = 0, glow = 0, alpha = 1, k2 = null, mix = 0) { const u = unit[kind]; if (u) queue.push({ u, u2: k2 && unit[k2] || null, mix, m, col, wet, glow, alpha }); },
    after(t, decals, parts, pn, pxScale) {
      // 1. árnyéktérkép a nap felől
      shadowSetup(shWant); shOn = !!shTex;
      if (shOn) { gl.bindFramebuffer(gl.FRAMEBUFFER, shFb.f); gl.viewport(0, 0, shSize, shSize); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(DP.p); gl.uniformMatrix4fv(DP.u.uSV, false, SV);
        if (world) { gl.uniformMatrix4fv(DP.u.uM, false, ID); gl.uniform1f(DP.u.uMix, 0); bindMesh(DP, world); gl.drawArrays(gl.TRIANGLES, 0, world.n); }
        for (const q of queue) { if ((q.alpha < 1 && q.alpha > 0) || q.glow > .55) continue; setObj(DP, q); bindMesh(DP, q.u, q.u2); gl.drawArrays(gl.TRIANGLES, 0, q.u.n); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
      // 2. égbolt
      gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(false); gl.useProgram(SK.p);
      { const c = camO, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), f = [-sy * cp, sp, -cy * cp], r = [cy, 0, -sy], up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], th = Math.tan(c.fov / 2), as = canvas.width / canvas.height;
        gl.uniform3fv(SK.u.uF, f); gl.uniform3f(SK.u.uR, r[0] * th * as, r[1] * th * as, r[2] * th * as); gl.uniform3f(SK.u.uU, up[0] * th, up[1] * th, up[2] * th); gl.uniform3fv(SK.u.uL, SUN); gl.uniform3fv(SK.u.uSky, sky); gl.uniform3fv(SK.u.uFog, fog); gl.uniform1f(SK.u.uT, t); gl.uniform1f(SK.u.uCl, cloud);
        const a = SK.a('aP'); gl.bindBuffer(gl.ARRAY_BUFFER, skyB); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 8, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
      // 3. a pálya és a tárgyak
      gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.uVP, false, VP); gl.uniformMatrix4fv(S.u.uSV, false, SV); gl.uniform3fv(S.u.uL, SUN); gl.uniform3fv(S.u.uCam, cam); gl.uniform2fv(S.u.uFogR, fogR); gl.uniform3fv(S.u.uFog, fog); gl.uniform1f(S.u.uA, 1); gl.uniform1f(S.u.uWet, 0); gl.uniform1f(S.u.uUseTint, 0); gl.uniform1f(S.u.uGlow, 0); gl.uniform1f(S.u.uMix, 0); gl.uniformMatrix4fv(S.u.uM, false, ID);
      gl.uniform1f(S.u.uSh, shOn ? 1 : 0); gl.uniform1f(S.u.uDet, detail); gl.uniform1f(S.u.uSMt, shOn ? 1 / shSize : 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.uniform1i(S.u.uSM, 0);
      if (world) { bindMesh(S, world); gl.drawArrays(gl.TRIANGLES, 0, world.n); }
      gl.uniform1f(S.u.uDet, 0);
      for (let pass = 0; pass < 2; pass++) for (const q of queue) { if (q.alpha <= 0 || (q.alpha < 1) !== !!pass) continue; R.now(q.u, q.m, q.col, q.wet, q.glow, q.alpha, q.u2, q.mix); }
      // 4. átlátszó rétegek: víz, foltok (tócsák), részecskék
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(S.u.uUseTint, 0); gl.uniform1f(S.u.uWet, 0); gl.uniform1f(S.u.uGlow, 0); gl.uniform1f(S.u.uMix, 0); gl.uniformMatrix4fv(S.u.uM, false, ID);
      if (water) { gl.uniform1f(S.u.uA, .72 + Math.sin(t * 2) * .04); bindMesh(S, water); gl.drawArrays(gl.TRIANGLES, 0, water.n); }
      if (decals) { if (decals.dirty) { const g = new Geo(); for (const d of decals.l) { const n = d.n, a = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u = norm(cross(n, a)), v = cross(n, u), r = d.r, c = [.32, .55, .78], o = [d.x + n[0] * .012, d.y + n[1] * .012, d.z + n[2] * .012], P = k => { const f = k / 7 * 6.2832; return [o[0] + (u[0] * Math.cos(f) + v[0] * Math.sin(f)) * r, o[1] + (u[1] * Math.cos(f) + v[1] * Math.sin(f)) * r, o[2] + (u[2] * Math.cos(f) + v[2] * Math.sin(f)) * r]; }; for (let k = 0; k < 7; k++) g.tri(o, P(k + 1), P(k), c); }
          if (decalB) gl.deleteBuffer(decalB.b); decalB = g.v.length ? mk(g) : null; decals.dirty = 0; }
        if (decalB) { gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.uniform1f(S.u.uA, .32); bindMesh(S, decalB); gl.drawArrays(gl.TRIANGLES, 0, decalB.n); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.enable(gl.CULL_FACE); } }
      gl.uniform1f(S.u.uA, 1);
      for (const n of ['aP', 'aP2', 'aN', 'aC']) gl.disableVertexAttribArray(S.a(n));
      if (pn > 0) { gl.useProgram(PT.p); gl.uniformMatrix4fv(PT.u.uVP, false, VP); gl.uniform1f(PT.u.uPx, canvas.height * pxScale); gl.bindBuffer(gl.ARRAY_BUFFER, partB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, parts.subarray(0, pn * 8)); gl.depthMask(false);
        const st = 32; for (const [n, s, o] of [['aP', 3, 0], ['aC', 4, 12], ['aS', 1, 28]]) { const l = PT.a(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, st, o); } gl.drawArrays(gl.POINTS, 0, pn); for (const n of ['aP', 'aC', 'aS']) gl.disableVertexAttribArray(PT.a(n)); gl.depthMask(true); gl.useProgram(S.p); }
      gl.disable(gl.BLEND); },
    /* azonnali rajzolás a fő árnyalóval (a sor lejátszása és a kézben tartott fegyver) */
    now(u, m, col, wet = 0, glow = 0, alpha = 1, u2 = null, mix = 0) { gl.uniformMatrix4fv(S.u.uM, false, m); gl.uniform3fv(S.u.uTint, col); gl.uniform1f(S.u.uUseTint, 1); gl.uniform1f(S.u.uWet, wet); gl.uniform1f(S.u.uGlow, glow); gl.uniform1f(S.u.uMix, mix);
      if (alpha < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(S.u.uA, alpha); } bindMesh(S, u, u2); gl.drawArrays(gl.TRIANGLES, 0, u.n); if (alpha < 1) { gl.disable(gl.BLEND); gl.uniform1f(S.u.uA, 1); } },
    // a kézben tartott fegyver: nézettérben, a jelenet fölé rajzolva
    viewModel(fov, parts) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.uVP, false, M4.persp(fov, canvas.width / canvas.height, .02, 5)); gl.uniform3f(S.u.uCam, 0, 0, 0); gl.uniform2f(S.u.uFogR, 50, 60); gl.uniform3f(S.u.uL, .3, .85, .45); gl.uniform1f(S.u.uSh, 0); gl.uniform1f(S.u.uDet, 0);
      for (const p of parts) if (unit[p[0]]) R.now(unit[p[0]], p[1], p[2], 0, p[3] || 0); for (const n of ['aP', 'aP2', 'aN', 'aC']) gl.disableVertexAttribArray(S.a(n)); }
  };
  return R;
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export { hex };
