// ZERO QUEST – motor: betöltés, megjelenítő, égbolt, köd, utófeldolgozás, fénykészlet
import * as T from './lib/three.js';
export { T };
/* az adatfájlok saját (tartalomból képzett) verziót kapnak, hogy indításonként ne töltődjön le újra minden */
const V = typeof ADATVER === 'undefined' ? '' : '?v=' + ADATVER;
export const url = p => new URL('./adat/' + p + V, import.meta.url).href;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angd = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

/* ---------- beállítások ---------- */
const SKEY = 'zq2_beall';
export const BE = Object.assign({ min: matchMedia('(pointer:coarse)').matches ? 0 : 2, auto: 1, hang: .8, zene: .6, erz: 1, invY: 0, fov: 62, remeg: 1, felirat: 1 }, (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (_) { return {}; } })());
export const beMent = () => { try { localStorage.setItem(SKEY, JSON.stringify(BE)); } catch (_) {} };

/* ---------- fájlok ---------- */
const DT = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, int16: Int16Array, uint32: Uint32Array, float32: Float32Array };
export const HALAD = { ossz: 0, kesz: 0 };
export async function getBin(p) {
  HALAD.ossz++;
  const r = await fetch(url(p + '.bin')); if (!r.ok) throw new Error(p + ' ' + r.status);
  let b = await r.arrayBuffer(); const h8 = new Uint8Array(b, 0, 2);
  if (h8[0] === 0x1f && h8[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, a = {};
  for (const k in h.buf) { const [t, off, c] = h.buf[k]; a[k] = new DT[t](b, o + off, c); }
  HALAD.kesz++; return { h, a };
}
const TL = new T.TextureLoader(), TC = new Map();
export function tex(p, srgb = false, rep = true, flip = true) {
  const k = p + srgb; let t = TC.get(k); if (t) return t; HALAD.ossz++;
  t = TL.load(url(p), () => HALAD.kesz++, undefined, () => HALAD.kesz++); t.flipY = flip; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = BE.min ? 8 : 2; TC.set(k, t); return t;
}

/* ---------- közös árnyaló-változók ---------- */
export const NAP = new T.Vector3(-.80, .30, .52).normalize();
export const U = { uFog: { value: new T.Color(.20, .19, .21) }, uFogS: { value: new T.Color(1.0, .62, .30) }, uSun: { value: NAP }, uDen: { value: .006 }, uHgt: { value: new T.Vector2(0, .03) }, uT: { value: 0 }, uSunC: { value: new T.Color(1, .72, .45) }, uSunK: { value: 1 }, uEnvK: { value: 1 }, uTop: { value: 1 } };
T.ShaderChunk.fog_pars_vertex = 'varying vec3 vFW;';
T.ShaderChunk.fog_vertex = '#if defined(USE_INSTANCING)\n vFW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\n vFW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = 'varying vec3 vFW; uniform vec3 uFog,uFogS,uSun; uniform float uDen; uniform vec2 uHgt;\nvec3 zqFog(vec3 c,vec3 w){ vec3 d=w-cameraPosition; float l=length(d); vec3 r=d/max(l,1e-3); float k=uHgt.y; float a=exp(-k*(cameraPosition.y-uHgt.x)); float ry=r.y; float f=abs(ry*k*l)<1e-3?l:(1.-exp(-ry*k*l))/(ry*k); float o=uDen*l*.35+uDen*a*max(f,0.); float t=exp(-o); float s=pow(max(dot(r,uSun),0.),6.); return mix(uFog+uFogS*s*.55,c,clamp(t,0.,1.)); }';
T.ShaderChunk.fog_fragment = 'gl_FragColor.rgb=zqFog(gl_FragColor.rgb,vFW);';
export function kozos(sh) { for (const k of ['uFog', 'uFogS', 'uSun', 'uDen', 'uHgt', 'uT', 'uSunC', 'uSunK', 'uEnvK', 'uTop']) sh.uniforms[k] = U[k]; }

/* ---------- megjelenítő ---------- */
export class Motor {
  constructor(cv) {
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false }); r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.info.autoReset = false;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = true;
    this.sc = new T.Scene(); this.sc.fog = new T.Fog(0, 1, 2); this.cam = new T.PerspectiveCamera(BE.fov, 1, .12, 900); this.t = 0; this.rem = 0; this.exp = 1; this.g = { sat: 1, tint: new T.Color(1, 1, 1), lift: 0, vig: 1, ver: 0, fek: 0 };
    const s = this.sun = new T.DirectionalLight(0xffffff, 3); s.castShadow = true; s.shadow.bias = -.0006; s.shadow.normalBias = .035; this.sc.add(s, s.target);
    this.pl = []; for (let i = 0; i < 6; i++) { const l = new T.PointLight(0xffa050, 0, 14, 1.8); this.sc.add(l); this.pl.push(l); } this.forras = []; this.villan = [];
    this.minoseg(BE.min); addEventListener('resize', () => this.meret()); this.fsq();
  }
  minoseg(q) { this.q = q; const m = [1024, 1536, 2048, 3072][q], s = this.sun.shadow; if (s.map) { s.map.dispose(); s.map = null; } s.mapSize.set(m, m); this.sh = [26, 34, 42, 52][q]; const c = s.camera; c.left = c.bottom = -this.sh; c.right = c.top = this.sh; c.near = 1; c.far = 220; c.updateProjectionMatrix(); this.meret(); }
  meret() { const w = innerWidth, h = innerHeight, q = this.q, pr = Math.min(devicePixelRatio || 1, [1, 1.25, 1.5, 2][q]) * [.75, .85, 1, 1][q] * (this.rs || (this.rs = 1)); this.r.setPixelRatio(1); this.r.setSize(Math.round(w * pr), Math.round(h * pr), false); this.W = Math.round(w * pr); this.H = Math.round(h * pr); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    for (const k of ['rt', 'ao1', 'ao2', 'ray']) if (this[k]) { this[k].dispose(); if (this[k].depthTexture) this[k].depthTexture.dispose(); } (this.bl || []).forEach(b => b.dispose());
    const hf = { type: T.HalfFloatType, depthBuffer: false }; this.rt = new T.WebGLRenderTarget(this.W, this.H, { type: T.HalfFloatType, samples: [0, 2, 4, 4][q], depthTexture: new T.DepthTexture(this.W, this.H, T.UnsignedIntType) });
    this.ao1 = new T.WebGLRenderTarget(this.W >> 1, this.H >> 1, { depthBuffer: false }); this.ao2 = new T.WebGLRenderTarget(this.W >> 1, this.H >> 1, { depthBuffer: false }); this.ray = new T.WebGLRenderTarget(this.W >> 2, this.H >> 2, hf);
    this.bl = []; let bw = this.W, bh = this.H; for (let i = 0; i < 6; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); this.bl.push(new T.WebGLRenderTarget(bw, bh, hf)); } }
  fsq() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.qs = new T.Scene(); this.qm = new T.Mesh(g); this.qm.frustumCulled = false; this.qs.add(this.qm); this.qc = new T.Camera();
    const vs = 'varying vec2 u; void main(){u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}', mk = (f, un, x = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false, ...x }), v = x => ({ value: x });
    this.mAO = mk(`uniform sampler2D d; uniform mat4 ip,p; uniform vec2 px; uniform float r;
      vec3 vp(vec2 c){ vec4 q=ip*vec4(vec3(c,texture2D(d,c).r)*2.-1.,1.); return q.xyz/q.w; }
      void main(){ float z=texture2D(d,u).r; if(z>.99999){gl_FragColor=vec4(1.);return;} vec3 P=vp(u); if(P.z<-70.){gl_FragColor=vec4(1.);return;}
        vec3 a=vp(u+vec2(px.x,0.))-P,b=P-vp(u-vec2(px.x,0.)),c=vp(u+vec2(0.,px.y))-P,e=P-vp(u-vec2(0.,px.y)); vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(e.z)?c:e; vec3 N=normalize(cross(dx,dy));
        float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.; float R=r*p[1][1]*.5/-P.z; R=min(R,.18);
        for(int i=0;i<10;i++){ float f=(float(i)+.5+n*.7)/10.7; float g=(float(i)+n)*2.399963; vec2 o=vec2(cos(g),sin(g))*f*R; o.x*=px.x/px.y; vec3 q=vp(u+o)-P; float l=dot(q,q); s+=max(0.,dot(N,q)-.02-.0012*-P.z)/(l+.02)*step(l,r*r*1.6); }
        gl_FragColor=vec4(pow(clamp(1.-s*.17,0.,1.),1.5)); }`, { d: v(null), ip: v(new T.Matrix4()), p: v(new T.Matrix4()), px: v(new T.Vector2()), r: v(1.1) });
    this.mBl = mk('uniform sampler2D a,d; uniform vec2 px; void main(){ float z=texture2D(d,u).r,s=0.,w=0.; for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){ vec2 c=u+(vec2(float(x),float(y))+.5)*px; float k=exp(-abs(texture2D(d,c).r-z)*4000.*(1.-z+.002)*8.)+.001; s+=texture2D(a,c).r*k; w+=k; } gl_FragColor=vec4(s/w); }', { a: v(null), d: v(null), px: v(new T.Vector2()) });
    this.mDn = mk('uniform sampler2D a; uniform vec2 px; uniform float th; void main(){ vec3 c=texture2D(a,u).rgb*4.; c+=texture2D(a,u+px*vec2(-1,-1)).rgb+texture2D(a,u+px*vec2(1,-1)).rgb+texture2D(a,u+px*vec2(-1,1)).rgb+texture2D(a,u+px*vec2(1,1)).rgb; c/=8.; if(th>0.){ c=min(max(c,vec3(0.)),vec3(40.)); if(!(c.r+c.g+c.b<130.)) c=vec3(0.); float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-th)/max(l,1e-4); } gl_FragColor=vec4(c,1.); }', { a: v(null), px: v(new T.Vector2()), th: v(0) });
    this.mUp = mk('uniform sampler2D a; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); c+=texture2D(a,u+px*vec2(-2,0)).rgb+texture2D(a,u+px*vec2(2,0)).rgb+texture2D(a,u+px*vec2(0,2)).rgb+texture2D(a,u+px*vec2(0,-2)).rgb; c+=2.*(texture2D(a,u+px).rgb+texture2D(a,u-px).rgb+texture2D(a,u+px*vec2(1,-1)).rgb+texture2D(a,u+px*vec2(-1,1)).rgb); gl_FragColor=vec4(c/12.*k,1.); }', { a: v(null), px: v(new T.Vector2()), k: v(1) }, { blending: T.AdditiveBlending, transparent: true });
    this.mRay = mk('uniform sampler2D a,d; uniform vec2 s; uniform float k; void main(){ vec2 o=(s-u)/26.; vec2 c=u; float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583)))); c+=o*n; vec3 r=vec3(0.); float w=1.; for(int i=0;i<24;i++){ if(texture2D(d,c).r>.99995) r+=min(texture2D(a,c).rgb,vec3(3.))*w; c+=o; w*=.965; } gl_FragColor=vec4(r/24.*k,1.); }', { a: v(null), d: v(null), s: v(new T.Vector2()), k: v(1) });
    this.mFin = mk(`uniform sampler2D a,ao,bl,ry; uniform float e,sat,lift,vig,ver,fek,t,ak,ca; uniform vec3 tint; uniform vec2 res;
      vec3 aces(vec3 x){ const mat3 m1=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),m2=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=m1*x; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; return clamp(m2*(a/b),0.,1.); }
      void main(){ vec2 q=u-.5; float d2=dot(q,q); vec3 c; if(ca>0.){ c=vec3(texture2D(a,u-q*d2*ca).r,texture2D(a,u).g,texture2D(a,u+q*d2*ca).b);} else c=texture2D(a,u).rgb; if(!(c.r+c.g+c.b<1e5)) c=vec3(0.); c*=mix(1.,texture2D(ao,u).r,ak); c+=texture2D(bl,u).rgb*.055+texture2D(ry,u).rgb; c*=e; c=aces(c*1.55); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat)*tint+lift*(1.-l); c=pow(max(c,0.),vec3(1.06));
        float v=1.-vig*smoothstep(.12,.62,d2*1.25)*.62; c*=v; float b=ver*smoothstep(.10,.42,d2); c=mix(c,vec3(.22,.0,.0)*l*2.+vec3(.05,0.,0.),b); c*=1.-fek;
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); float n=fract(sin(dot(gl_FragCoord.xy+t*61.,vec2(12.9898,78.233)))*43758.5453); c+=(n-.5)*.018; gl_FragColor=vec4(c,1.); }`,
      { a: v(null), ao: v(null), bl: v(null), ry: v(null), e: v(1), sat: v(1), lift: v(0), vig: v(1), ver: v(0), fek: v(0), t: v(0), ak: v(1), ca: v(.012), tint: v(new T.Color(1, 1, 1)), res: v(new T.Vector2()) });
    const w = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); w.needsUpdate = true; this.feher = w; const b = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); b.needsUpdate = true; this.fekete = b;
  }
  pass(m, rt) { this.qm.material = m; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  /* égbolt: a sütött panoráma úgy fordítva, hogy a napja a NAP irányába essen */
  async eg() {
    const t = tex('eg.webp', true, false); t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; const su = .6064, az = Math.atan2(NAP.z, NAP.x);
    const m = this.egM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { m: { value: t }, o: { value: su - az / (Math.PI * 2) }, k: { value: 1 }, hz: { value: 0 }, ...Object.fromEntries(['uFog', 'uFogS', 'uSun'].map(k => [k, U[k]])) }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*400.,1.); gl_Position=p.xyww; }',
      fragmentShader: 'varying vec3 d; uniform sampler2D m; uniform float o,k,hz; uniform vec3 uFog,uFogS,uSun; void main(){ vec3 r=normalize(d); float u=atan(r.z,r.x)/6.2831853+o; float v=1.-acos(clamp(r.y,-1.,1.))/3.14159265/.5625; vec3 c=textureLod(m,vec2(fract(u),clamp(v,.002,.998)),0.).rgb; c=c*c*1.25+c*.10; float s=max(dot(r,uSun),0.); c+=vec3(1.,.62,.30)*(pow(s,900.)*14.+pow(s,60.)*.9+pow(s,8.)*.22); float h=smoothstep(.20+hz,-.02,r.y); vec3 f=uFog+uFogS*pow(s,6.)*.55; gl_FragColor=vec4(mix(c*k,f,h*.92),1.); }' });
    const s = this.egMesh = new T.Mesh(new T.SphereGeometry(1, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10; this.sc.add(s);
    await new Promise(r => { if (t.image) return r(); const i = setInterval(() => { if (t.image) { clearInterval(i); r(); } }, 50); setTimeout(() => { clearInterval(i); r(); }, 15000); });
    const pm = new T.PMREMGenerator(this.r), es = new T.Scene(), e2 = new T.Mesh(s.geometry, m.clone()); e2.material.uniforms.m.value = t; e2.material.uniforms.k.value = 1; es.add(e2); this.env = pm.fromScene(es, .02, .1, 10).texture; this.sc.environment = this.env; this.sc.environmentIntensity = 1; pm.dispose();
  }
  /* pontfények: a legközelebbi/legerősebb források kapják a készletet */
  fenyek(p, dt) {
    const L = []; for (const f of this.forras) { if (f.ki) continue; const d = f.p.distanceToSquared(p); if (d < 45 * 45) L.push([d / (f.i * f.i + .1), f]); } this.villan = this.villan.filter(v => (v.l -= dt) > 0); for (const v of this.villan) L.push([-1, { p: v.p, c: v.c, i: v.i * (v.l / v.l0), r: v.r }]);
    L.sort((a, b) => a[0] - b[0]); const n = this.pl.length, w = L.length > n ? Math.sqrt(Math.max(0, L[n][0])) : 1e9;
    this.pl.forEach((l, i) => { const e = L[i]; if (!e) { l.intensity = 0; return; } const f = e[1], k = w > 1e8 || e[0] < 0 ? 1 : sst(w, w * .7, Math.sqrt(e[0])); l.position.copy(f.p); l.color.copy(f.c); l.distance = f.r || 14; const fl = f.fl ? 1 + .13 * Math.sin(this.t * 11 + f.fl) + .10 * Math.sin(this.t * 23.7 + f.fl * 3) : 1; l.intensity = f.i * k * fl; });
  }
  fel(p, c, i, r, l) { this.villan.push({ p: p.clone(), c: new T.Color(c), i, r, l, l0: l }); }
  arnyek(p) { const s = this.sun, m = this.sun.shadow.mapSize.x, st = this.sh * 2 / m; // rácsra igazítva, hogy ne remegjen
    const z = NAP, x = new T.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); const a = Math.round(p.dot(x) / st) * st, b = Math.round(p.dot(y) / st) * st, c = p.dot(z); s.target.position.set(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, c); s.position.copy(s.target.position).addScaledVector(z, 110); s.target.updateMatrixWorld(); }
  kep(dt) {
    const r = this.r, c = this.cam, q = this.q; this.t += dt; U.uT.value = this.t; r.info.reset(); r.setRenderTarget(this.rt); r.render(this.sc, c); const D = this.rt.depthTexture, C = this.rt.texture; let ao = this.feher;
    if (q >= 2) { const u = this.mAO.uniforms; u.d.value = D; u.ip.value.copy(c.projectionMatrixInverse); u.p.value.copy(c.projectionMatrix); u.px.value.set(2 / this.W, 2 / this.H); this.pass(this.mAO, this.ao1); const b = this.mBl.uniforms; b.a.value = this.ao1.texture; b.d.value = D; b.px.value.set(2 / this.W, 2 / this.H); this.pass(this.mBl, this.ao2); ao = this.ao2.texture; }
    let src = C; this.bl.forEach((b, i) => { const u = this.mDn.uniforms; u.a.value = src; u.px.value.set(1 / (i ? this.bl[i - 1].width : this.W), 1 / (i ? this.bl[i - 1].height : this.H)); u.th.value = i ? 0 : .85 / this.exp; this.pass(this.mDn, b); src = b.texture; }); r.autoClear = false;
    for (let i = this.bl.length - 1; i > 0; i--) { const u = this.mUp.uniforms; u.a.value = this.bl[i].texture; u.px.value.set(.5 / this.bl[i].width, .5 / this.bl[i].height); u.k.value = 1; this.pass(this.mUp, this.bl[i - 1]); } r.autoClear = true;
    let ry = this.fekete; const sp = NAP.clone().multiplyScalar(300).add(c.position).project(c), f = c.getWorldDirection(new T.Vector3()).dot(NAP); if (q >= 1 && f > .15 && U.uSunK.value > .05) { const u = this.mRay.uniforms; u.a.value = C; u.d.value = D; u.s.value.set(sp.x * .5 + .5, sp.y * .5 + .5); u.k.value = .34 * sst(.15, .8, f) * U.uSunK.value; this.pass(this.mRay, this.ray); ry = this.ray.texture; }
    const u = this.mFin.uniforms, g = this.g; u.a.value = C; u.ao.value = ao; u.bl.value = this.bl[0].texture; u.ry.value = ry; u.e.value = this.exp; u.sat.value = g.sat; u.lift.value = g.lift; u.vig.value = g.vig; u.ver.value = g.ver; u.fek.value = g.fek; u.t.value = this.t % 10; u.tint.value.copy(g.tint); u.ca.value = q ? .012 : 0; this.pass(this.mFin, null);
  }
}

/* ---------- világ-anyag: csúcsba sütött fény (rgb = szórt+fáklya, a = nap láthatósága) ---------- */
export function vilagAnyag(o) {
  const m = new T.MeshStandardMaterial({ map: tex('tex/' + o.t + '_c.webp', true), normalMap: o.nn ? null : tex('tex/' + o.t + '_n.webp'), roughnessMap: o.nn ? null : tex('tex/' + o.t + '_r.webp'), aoMap: null, metalness: o.m || 0, roughness: o.ro || 1, color: o.c || 0xffffff, vertexColors: false, side: o.ket ? T.DoubleSide : T.FrontSide, normalScale: new T.Vector2(o.n || 1, o.n || 1), alphaTest: o.a || 0 });
  if (o.m) m.metalnessMap = m.roughnessMap;
  const top = o.top ? tex('tex/' + o.top + '_c.webp', true) : null;
  m.onBeforeCompile = sh => { kozos(sh); sh.uniforms.uTopT = { value: top }; sh.uniforms.uTopC = { value: new T.Color(o.topc || 0xffffff) }; sh.uniforms.uTopK = { value: o.topk ?? 1 }; sh.uniforms.uTopS = { value: o.tops || .35 };
    if (o.fu) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 ip=instanceMatrix[3]; float s=sin(uT*1.3+ip.x*.35+ip.z*.2)+.5*sin(uT*2.9+ip.x*1.1); transformed.xz+=vec2(.05,.03)*s*transformed.y*1.6; }');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 sut; varying vec4 vS; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sut;\n#ifdef USE_INSTANCING\n vWN=mat3(modelMatrix)*mat3(instanceMatrix)*normal;\n#else\n vWN=mat3(modelMatrix)*normal;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vS; varying vec3 vWN; uniform sampler2D uTopT; uniform vec3 uTopC,uSunC; uniform float uTopK,uTopS,uEnvK,uSunK; float zS;\nfloat zh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float zn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zh(i),zh(i+vec2(1,0)),f.x),mix(zh(i+vec2(0,1)),zh(i+1.),f.x),f.y);}')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float a=zn(vFW.xz*.13+vFW.y*.11)*.6+zn(vFW.xz*.55+vFW.yy*.4)*.4; diffuseColor.rgb*=.74+.52*a; zS=0.;
        ${top ? 'float l=dot(diffuseColor.rgb,vec3(.33)); float k=smoothstep(.45,.85,normalize(vWN+vec3(1e-5)).y*.75+(a-.5)*.9+(l-.12)*-.8)*uTopK; vec3 tc=texture2D(uTopT,vFW.xz*uTopS).rgb*uTopC; diffuseColor.rgb=mix(diffuseColor.rgb,tc,k); zS=k;' : ''} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,1.,zS*.7);')
      .replace('#include <lights_fragment_begin>', NAPFENY()).replace('#include <lights_fragment_maps>', SUTFENY()); };
  m.customProgramCacheKey = () => 'vil' + (top ? 1 : 0) + (o.fu ? 'f' : ''); return m;
}
/* mozgó tárgyak, szereplők: a környező sütött fény egyetlen színként jön (amb) */
export function alakAnyag(m, amb) {
  m.onBeforeCompile = sh => { kozos(sh); sh.uniforms.uAmb = amb; sh.uniforms.uVill = m.userData.vill || (m.userData.vill = { value: new T.Color(0, 0, 0) }); sh.uniforms.uOld = m.userData.old || (m.userData.old = { value: 0 });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAmb,uVill; uniform float uOld,uEnvK;\nfloat dz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0,157,113,270);float n=dot(i,vec3(1,157,113));\n#define dh(x) fract(sin(x)*43758.5453)\nreturn mix(mix(mix(dh(n),dh(n+1.),f.x),mix(dh(n+157.),dh(n+158.),f.x),f.y),mix(mix(dh(n+113.),dh(n+114.),f.x),mix(dh(n+270.),dh(n+271.),f.x),f.y),f.z);}')
      .replace('#include <map_fragment>', '#include <map_fragment>\n float oe=0.; if(uOld>0.){ float n=dz(vFW*9.)*.7+dz(vFW*23.)*.3; if(n<uOld) discard; oe=smoothstep(uOld+.09,uOld,n); }')
      .replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace(/irradiance \+= getIBLIrradiance\( geometryNormal \);/, 'irradiance += uAmb*uEnvK*mix(.55,1.25,geometryNormal.y*.5+.5);').replace('radiance += iblRadiance;', 'radiance += iblRadiance*clamp(dot(uAmb,vec3(.45)),0.,1.1)*uEnvK;'))
      .replace('#include <opaque_fragment>', 'outgoingLight+=uVill+vec3(1.0,.36,.08)*oe*5.;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'alak'; return m;
}
/* ---------- domborzat: háromsíkú szikla + festett talaj ---------- */
export function terepAnyag() {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }), t = (n, s) => ({ value: tex('tex/' + n, s) });
  m.onBeforeCompile = sh => { kozos(sh); Object.assign(sh.uniforms, { rC: t('szikla_c.webp', true), rN: t('szikla_n.webp'), sC: t('so_c.webp', true), g0: t('fu_c.webp', true), g1: t('fold_c.webp', true), g2: t('avar_c.webp', true), g3: t('hamu_c.webp', true), gN: t('avar_n.webp') });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 sut,sp; varying vec4 vS,vG; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sut; vG=sp; vWN=normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vS,vG; varying vec3 vWN; uniform sampler2D rC,rN,sC,g0,g1,g2,g3,gN; uniform vec3 uSunC; uniform float uEnvK,uSunK; vec3 zN; float zW;
      float zh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float zn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zh(i),zh(i+vec2(1,0)),f.x),mix(zh(i+vec2(0,1)),zh(i+1.),f.x),f.y);}
      vec3 tri(sampler2D t,vec3 p,vec3 w,vec3 dx,vec3 dy){ vec3 c=vec3(0.); if(w.x>.03)c+=textureGrad(t,p.zy,dx.zy,dy.zy).rgb*w.x; if(w.y>.03)c+=textureGrad(t,p.xz,dx.xz,dy.xz).rgb*w.y; if(w.z>.03)c+=textureGrad(t,p.xy,dx.xy,dy.xy).rgb*w.z; return c; }`)
      .replace('#include <map_fragment>', `
        vec3 gN0=normalize(vWN); vec3 w=pow(abs(gN0),vec3(5.)); w/=w.x+w.y+w.z; vec3 P=vFW; vec3 dx=dFdx(P),dy=dFdy(P);
        float na=zn(P.xz*.11+P.y*.07),nb=zn(P.xz*.9+P.yy*.6); vec3 rp=P*.22; vec3 rk=mix(tri(rC,rp,w,dx*.22,dy*.22),tri(rC,P*.071+.3,w,dx*.071,dy*.071),.45); if(vG.a>.01) rk=mix(rk,tri(sC,P*.27,w,dx*.27,dy*.27),smoothstep(.0,.6,vG.a+nb*.2-.1));
        vec2 gp=P.xz*.42; vec2 gx=dx.xz*.42,gy=dy.xz*.42; float up=gN0.y; float gw=smoothstep(.60,.80,up+(nb-.5)*.22)*(1.-smoothstep(.1,.5,vG.a)); vec3 gc=vec3(0.);
        if(gw>.01){ vec3 a=textureGrad(g0,gp,gx,gy).rgb; float h=dot(a,vec3(4.)); float k=smoothstep(.35,.65,vG.g+(nb-.5)*.5); if(k>.01)a=mix(a,textureGrad(g2,gp*.9,gx*.9,gy*.9).rgb,k); k=smoothstep(.35,.65,vG.b+(nb-.5)*.6); if(k>.01)a=mix(a,textureGrad(g3,gp*.8,gx*.8,gy*.8).rgb,k); k=smoothstep(.3,.7,vG.r+(nb-.5)*.7+(na-.5)*.3); if(k>.01)a=mix(a,textureGrad(g1,gp*.85,gx*.85,gy*.85).rgb,k); gc=a; }
        diffuseColor.rgb=mix(rk,gc,gw)*(.66+.68*na)*(.86+.28*nb);
        vec3 tn=vec3(0.); if(w.x>.03){vec3 q=textureGrad(rN,rp.zy,dx.zy*.22,dy.zy*.22).xyz*2.-1.; tn+=vec3(0.,q.y,q.x)*w.x;} if(w.y>.03){vec3 q=textureGrad(rN,rp.xz,dx.xz*.22,dy.xz*.22).xyz*2.-1.; tn+=vec3(q.x,0.,q.y)*w.y;} if(w.z>.03){vec3 q=textureGrad(rN,rp.xy,dx.xy*.22,dy.xy*.22).xyz*2.-1.; tn+=vec3(q.x,q.y,0.)*w.z;}
        if(gw>.01){vec3 q=textureGrad(gN,gp*.9,gx*.9,gy*.9).xyz*2.-1.; tn=mix(tn*1.5,vec3(q.x,0.,q.y)*.8,gw);} else tn*=1.5; zN=normalize(gN0+tn); zW=gw;`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(zN,0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.86,.97,zW);')
      .replace('#include <lights_fragment_begin>', NAPFENY()).replace('#include <lights_fragment_maps>', SUTFENY()); };
  m.customProgramCacheKey = () => 'terep'; return m;
}
export const NAPFENY = () => T.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;/, m0 => '{ vec3 sc=vDirectionalShadowCoord[i].xyz/vDirectionalShadowCoord[i].w; vec2 e=abs(sc.xy-.5)*2.; float b=smoothstep(.80,.98,max(e.x,e.y)); float bs=smoothstep(.12,.55,vS.a); float rs=1.; if(b<1.) rs=' + m0.replace('directLight.color *= ', '').replace(/;$/, '') + '; directLight.color*=mix(min(rs,smoothstep(.0,.10,vS.a)),bs,b); }');
export const SUTFENY = () => T.ShaderChunk.lights_fragment_maps.replace(/irradiance \+= getIBLIrradiance\( geometryNormal \);/, 'irradiance += vS.rgb*vS.rgb*6.283*uEnvK; irradiance*=mix(.82,1.12,geometryNormal.y*.5+.5);').replace('radiance += iblRadiance;', 'radiance += iblRadiance*clamp(dot(vS.rgb*vS.rgb,vec3(2.2)),0.,1.)*uEnvK;');
