/* MÉLYNYOMÁS – utómunka WebGL-lel: a 2D-s képre fényudvar, víz alatti hullámzás, színezés, szemcse. WebGL nélkül a 2D-s kép látszik. */
const VS = 'attribute vec2 p; varying vec2 u; void main(){ u = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const FS = `precision mediump float; varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float ido, melyseg, raz, veszely;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 fenyes(vec2 q){ vec3 c = texture2D(t, q).rgb; return max(c - .55, 0.) * 1.6; }
void main(){
  vec2 q = vec2(u.x, 1. - u.y), k = q - .5;
  q += vec2(sin(q.y * 46. + ido * 1.3), cos(q.x * 38. + ido * 1.1)) * .0007;            // a víz lassú hullámzása
  float ab = (.0012 + raz * .004) * dot(k, k) * 4.;                                         // színeltolódás a széleken
  vec3 c = vec3(texture2D(t, q + k * ab).r, texture2D(t, q).g, texture2D(t, q - k * ab).b);
  vec3 b = vec3(0.); for (int i = 0; i < 8; i++) { float a = float(i) * .7854 + .3; vec2 d = vec2(cos(a), sin(a)); b += fenyes(q + d * px * 6.) + fenyes(q + d * px * 19.) * .65; }
  c += b / 8. * .6;                                                                       // fényudvar
  float l = dot(c, vec3(.299, .587, .114));
  c = mix(c, c * vec3(.86, 1.02, 1.1), .5) + vec3(.0, .012, .022) * (1. - l);              // hideg árnyékok
  c = mix(c, vec3(l) * vec3(1.15, .5, .45), veszely * .22 * (.6 + .4 * sin(ido * 5.)));     // vészjelzés: vöröses lüktetés
  c = c * c * (3. - 2. * c) * .35 + c * .65;                                               // kontraszt
  c *= 1. - dot(k, k) * .95;                                                               // sötétedő szélek
  c += (h(q * 913. + ido) - .5) * .028;                                                    // filmszemcse
  gl_FragColor = vec4(c, 1.);
}`;
export class Utomunka {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false }); if (!gl) { this.ok = false; return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try { const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); } catch (e) { console.warn(e); this.ok = false; return; }
    gl.useProgram(this.p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(this.p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.U = {}; for (const n of ['px', 'ido', 'melyseg', 'raz', 'veszely']) this.U[n] = gl.getUniformLocation(this.p, n); this.ok = true; this.cv = cv;
  }
  rajzol(forras, o) { const gl = this.gl; if (this.cv.width !== forras.width || this.cv.height !== forras.height) { this.cv.width = forras.width; this.cv.height = forras.height; } gl.viewport(0, 0, forras.width, forras.height);
    gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, forras);
    gl.uniform2f(this.U.px, 1 / forras.width, 1 / forras.height); gl.uniform1f(this.U.ido, o.ido % 1000); gl.uniform1f(this.U.melyseg, o.melyseg); gl.uniform1f(this.U.raz, o.raz); gl.uniform1f(this.U.veszely, o.veszely); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}
