'use strict';
// Desenho em 3D com WebGL2: céu, pedaços do mundo, criaturas (figuras viradas para a câmera) e contornos.
// Tela deitada: com o celular em pé, o jogo inteiro gira 90°. TELA guarda o tamanho visto por quem joga.
const TELA = { quer: false, v: false, w: innerWidth, h: innerHeight };
function medeTela() {
  TELA.v = TELA.quer && innerHeight > innerWidth && document.body.classList.contains('toque'); TELA.w = TELA.v ? innerHeight : innerWidth; TELA.h = TELA.v ? innerWidth : innerHeight;
  document.documentElement.classList.toggle('deitado', TELA.v); const s = document.body.style; s.width = TELA.w + 'px'; s.height = TELA.h + 'px'; s.transform = TELA.v ? `translateX(${innerWidth}px) rotate(90deg)` : '';
}
const local = (dx, dy) => TELA.v ? [dy, -dx] : [dx, dy];
const Motor = (() => {
  const cv = document.getElementById('tela'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp sampler2DArray;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } ['p', 'a', 'l'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const bloco = prog(`in vec3 p;in vec4 a;in vec3 l;uniform mat4 VP;uniform vec3 O,C;uniform float E,t;out vec3 uv;out float s,d;out vec2 lz;
    void main(){vec3 w=O+p*E;uv=vec3(a.xy/32.,a.z);s=a.w/255.;lz=l.xy/255.;float m=l.z/255.;if(m>.4&&m<.5)w.y+=(sin(t*1.6+w.x*.8)+sin(t*1.1+w.z*.9))*.035-.03;else if(m>0.)w+=vec3(sin(t*1.9+w.x*.6+w.z*.4),0.,cos(t*1.5+w.z*.7+w.x*.3))*.075*m;d=distance(w,C);gl_Position=VP*vec4(w,1.);}`,
  `in vec3 uv;in float s,d;in vec2 lz;uniform sampler2DArray T;uniform float dia,alfa,t,neb,lant;uniform vec3 fog;out vec4 o;
    void main(){vec3 q=uv;if(alfa<1.)q.xy=fract(q.xy+vec2(floor(t*3.)/16.*.5,floor(t*2.)/16.));vec4 c=texture(T,vec3(q.xy,floor(uv.z+.5)));if(c.a<.42)discard;c.rgb/=c.a;
    float ce=pow(lz.x,1.5),b=pow(lz.y,1.35);vec3 L=mix(vec3(.16,.21,.42),vec3(1.03,1.,.96),dia)*ce;L=max(L,vec3(1.08,.84,.56)*b)+vec3(.06,.06,.08);float k=max(0.,1.-d/11.);L=max(L,vec3(.8,.72,.58)*k*k*lant);
    o=vec4(mix(c.rgb*L*s,fog,smoothstep(neb*.55,neb,d)),alfa);}`);
  const ceu = prog(`in vec3 p;out vec2 q;void main(){q=p.xy;gl_Position=vec4(p.xy,.9999,1.);}`,
  `in vec2 q;uniform vec3 R,U,F,C,alto,fog,sol;uniform vec2 tan2;uniform float t,dia,nub;out vec4 o;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 r=normalize(F+R*q.x*tan2.x+U*q.y*tan2.y);vec3 c=mix(fog,alto,smoothstep(-.02,.45,r.y));
    vec3 ax=normalize(cross(sol,vec3(0,0,1))),ay=cross(ax,sol);vec2 m=vec2(dot(r,ax),dot(r,ay));float ds=dot(r,sol);
    c+=vec3(1.,.5,.2)*pow(max(ds,0.),8.)*.35*(1.-abs(dia*2.-1.));
    if(ds>0.&&max(abs(m.x),abs(m.y))<.075)c=vec3(1.,.95,.7);else if(ds>0.&&max(abs(m.x),abs(m.y))<.095)c=mix(c,vec3(1.,.8,.4),.6);
    if(ds<0.&&max(abs(m.x),abs(m.y))<.06)c=h(floor(m*70.))>.75?vec3(.72,.76,.9):vec3(.92,.95,1.);
    if(r.y>.02&&dia<.5){vec3 g=floor(r*110.);if(h(g.xy+g.z*17.)>.9965)c+=vec3(.9)*(1.-dia*2.);}
    if(r.y>.03){vec2 w=floor((C.xz+r.xz/r.y*(92.-C.y))/7.+vec2(t*.18,0.));if(n(w*.17)*.7+n(w*.43+9.)*.3>nub)c=mix(c,mix(vec3(.13,.15,.27),vec3(1.),dia),.8*smoothstep(.03,.16,r.y));}
    o=vec4(c,1.);}`);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  // índices comuns a todos os quadriláteros
  const MAXQ = 65536, ib = gl.createBuffer(), ii = new Uint32Array(MAXQ * 6); for (let i = 0; i < MAXQ; i++) ii.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ii, gl.STATIC_DRAW);
  const pedacos = new Array(NC * NC);
  const vao = (b, est, tipo, off) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, tipo, false, est, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, est, off); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, false, est, off + 4); gl.bindVertexArray(null); return v; };
  function poePedaco(cx, cz, m) { const i = cx + cz * NC; let q = pedacos[i]; if (!q) { const b = gl.createBuffer(); q = pedacos[i] = { b, v: vao(b, 16, gl.SHORT, 8), cx, cz }; } gl.bindBuffer(gl.ARRAY_BUFFER, q.b); gl.bufferData(gl.ARRAY_BUFFER, m.dados, gl.STATIC_DRAW); q.op = m.op; q.ag = m.ag; }
  // figuras do quadro atual
  const MAXF = 12000, fbuf = new ArrayBuffer(MAXF * 80), ff = new Float32Array(fbuf), fu = new Uint8Array(fbuf), fb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, fbuf.byteLength, gl.DYNAMIC_DRAW); const fv = vao(fb, 20, gl.FLOAT, 12); let nf = 0;
  const vt = (x, y, z, u, v, c, s, a, b) => { const k = nf * 5, j = nf * 20 + 12; ff[k] = x; ff[k + 1] = y; ff[k + 2] = z; fu[j] = u; fu[j + 1] = v; fu[j + 2] = c; fu[j + 3] = s; fu[j + 4] = a; fu[j + 5] = b; nf++; };
  let cam = { x: 0, y: 0, z: 0, r: [1, 0, 0] };
  // figura em pé, olhando para a câmera. [u0,v0,u1,v1] em pixels da camada
  function figura(x, y, z, w, h, c, uv, s, a, b) { if (nf > MAXF * 4 - 8) return; const [rx, , rz] = cam.r, m = w / 2, [u0, v0, u1, v1] = uv; vt(x - rx * m, y, z - rz * m, u0, v1, c, s, a, b); vt(x + rx * m, y, z + rz * m, u1, v1, c, s, a, b); vt(x + rx * m, y + h, z + rz * m, u1, v0, c, s, a, b); vt(x - rx * m, y + h, z - rz * m, u0, v0, c, s, a, b); }
  function deitado(x, y, z, m, c, s, a, b) { vt(x - m, y, z + m, 0, 32, c, s, a, b); vt(x + m, y, z + m, 32, 32, c, s, a, b); vt(x + m, y, z - m, 32, 0, c, s, a, b); vt(x - m, y, z - m, 0, 0, c, s, a, b); }
  // boneco de caixas: pose = ângulo de cada junta; cy vira a cabeça; tomba deita o corpo; sq achata
  function modelo(x, y, z, yaw, s, partes, pose, a, b, br = 255) {
    if (nf > MAXF * 4 - partes.length * 24 - 8) return; const C = Math.cos(yaw), D = Math.sin(yaw), e = s / 16, sq = pose.sq || 1, tb = pose.tomba ? [Math.cos(pose.tomba), Math.sin(pose.tomba)] : null;
    for (const P of partes) { const g = P.j ? pose[P.j] || 0 : 0, c = Math.cos(g), d = Math.sin(g), cy = P.j === 'cab' && pose.cy ? pose.cy : 0, c2 = Math.cos(cy), d2 = Math.sin(cy), B = P.b, p = P.p;
      for (let i = 0; i < 6; i++) { const F = FACES[i], U = P.uv[i]; for (const k of F.c) { let X = B[k[0] ? 3 : 0], Y = B[k[1] ? 4 : 1], Z = B[k[2] ? 5 : 2];
        if (g) { if (P.e === 'z') { const u = X - p[0], v = Y - p[1]; X = p[0] + u * c - v * d; Y = p[1] + u * d + v * c; } else { const u = Y - p[1], v = Z - p[2]; Y = p[1] + u * c - v * d; Z = p[2] + u * d + v * c; } }
        if (cy) { const u = X - p[0], v = Z - p[2]; X = p[0] + u * c2 + v * d2; Z = p[2] - u * d2 + v * c2; }
        Y *= sq; if (sq !== 1) { const w = 1 / Math.sqrt(sq); X *= w; Z *= w; } if (tb) { const u = Y; Y = u * tb[0] + 2; Z = Z * tb[0] - u * tb[1] + 16; }
        vt(x + (X * C + Z * D) * e, y + Y * e, z + (Z * C - X * D) * e, U[0] + k[3] / 32 * U[2], U[1] + k[4] / 32 * U[3], P.l, F.s * br, a, b); } } }
  }
  const proj = (x, y, z) => { const m = cam.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return w < 0.2 ? null : [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2]; };
  function cubinho(x, y, z, s, ang, cxs, tex, a, b) { // bloco em miniatura, girando
    if (nf > MAXF * 4 - 24 * cxs.length - 8) return; const C = Math.cos(ang), D = Math.sin(ang);
    for (const B of cxs) for (const F of FACES) for (const k of F.c) { const p = (B[k[0] ? 3 : 0] / 16 - 0.5) * s, q = B[k[1] ? 4 : 1] / 16 * s, r = (B[k[2] ? 5 : 2] / 16 - 0.5) * s; vt(x + p * C - r * D, y + q, z + p * D + r * C, k[3], k[4], tex[F.t], F.s * 255, a, b); }
  }
  function cubo(x, y, z, c, e, alt = 1) { for (const F of FACES) for (const k of F.c) vt(x + (k[0] - 0.5) * (1 + e) + 0.5, y + (k[1] ? alt + e / 2 : -e / 2), z + (k[2] - 0.5) * (1 + e) + 0.5, k[3], k[4], c, 255, 255, 0); }
  function aresta(x, y, z, B, c) { const S = [0, 1, 2].map(i => (B[i + 3] - B[i]) / 16), O = [0, 1, 2].map(i => B[i] / 16); const g = 0.012, L = 0.004; for (let i = 0; i < 12; i++) { const e = i >> 2, a = i & 1, b = (i >> 1) & 1, p = [0, 0, 0], q = [0, 0, 0], o1 = (e + 1) % 3, o2 = (e + 2) % 3; p[e] = -g; q[e] = 1 + g; p[o1] = q[o1] = a ? 1 + L : -L; p[o2] = q[o2] = b ? 1 + L : -L; for (const o of [o1, o2]) { const d = [0, 0, 0]; d[o] = g; const V = (P, s) => vt(x + O[0] + P[0] * S[0] + d[0] * s, y + O[1] + P[1] * S[1] + d[1] * s, z + O[2] + P[2] * S[2] + d[2] * s, 16, 16, c, 255, 255, 255); V(p, -1); V(q, -1); V(q, 1); V(p, 1); } } }
  const tex = gl.createTexture(); let nTex = 0;
  function texturas() {
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); const n = camadas.length, d = new Uint8Array(32 * 32 * 4 * n);
    camadas.forEach((c, i) => d.set(c.getContext('2d').getImageData(0, 0, 32, 32).data, i * 4096)); for (let i = 0; i < d.length; i += 4) if (!d[i + 3]) d[i] = d[i + 1] = d[i + 2] = 0;
    if (n !== nTex) { nTex = n; gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, 32, 32, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); } else gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, 32, 32, n, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAX_LEVEL, 3]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  }
  let asp = 1, nivel = 0; function mede() { medeTela(); const w = TELA.w, h = TELA.h, e = Math.min(devicePixelRatio || 1, [1.5, 1, 0.7][nivel]); cv.width = Math.round(w * e); cv.height = Math.round(h * e); cv.style.width = w + 'px'; cv.style.height = h + 'px'; gl.viewport(0, 0, cv.width, cv.height); asp = w / h; } addEventListener('resize', mede); mede();
  let F, U, tx, ty;
  function camera(x, y, z, yaw, pit, fov) {
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pit), cp = Math.cos(pit); F = [-sy * cp, sp, -cy * cp]; const R = [cy, 0, -sy]; U = [sy * sp, cp, cy * sp]; ty = Math.tan(fov / 2 * (asp < 0.8 ? 1.25 : 1)); tx = ty * asp; cam = { x, y, z, r: R, f: F }; nf = 0;
    const n = 0.06, f = 320, a = 1 / tx, b = 1 / ty, c = -(f + n) / (f - n), d = -2 * f * n / (f - n), dt = v => v[0] * x + v[1] * y + v[2] * z, tr = -dt(R), tu = -dt(U), tf = dt(F);
    cam.vp = new Float32Array([R[0] * a, U[0] * b, -F[0] * c, F[0], R[1] * a, U[1] * b, -F[1] * c, F[1], R[2] * a, U[2] * b, -F[2] * c, F[2], tr * a, tu * b, tf * c + d, -tf]); return cam;
  }
  function desenha(o) { // o: { dia, fog, alto, sol, t, neb, nub }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(ceu.p); let u = ceu.u; gl.uniform3fv(u.R, cam.r); gl.uniform3fv(u.U, U); gl.uniform3fv(u.F, F); gl.uniform3f(u.C, cam.x, cam.y, cam.z); gl.uniform3fv(u.alto, o.alto); gl.uniform3fv(u.fog, o.fog); gl.uniform3fv(u.sol, o.sol); gl.uniform2f(u.tan2, tx, ty); gl.uniform1f(u.t, o.t % 9000); gl.uniform1f(u.dia, o.dia); gl.uniform1f(u.nub, o.nub); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.useProgram(bloco.p); u = bloco.u; gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.uniformMatrix4fv(u.VP, false, cam.vp); gl.uniform3f(u.C, cam.x, cam.y, cam.z); gl.uniform1f(u.dia, o.dia); gl.uniform3fv(u.fog, o.fog); gl.uniform1f(u.neb, o.neb); gl.uniform1f(u.lant, o.lanterna); gl.uniform1f(u.t, o.t % 9000); gl.uniform1f(u.alfa, 1); gl.uniform1f(u.E, 1 / 16);
    const vis = pedacos.filter(q => { if (!q) return false; const dx = q.cx * CH + 8 - cam.x, dz = q.cz * CH + 8 - cam.z, d = Math.hypot(dx, dz); if (d > o.neb + 12) return false; q.d = d; return d < 30 || dx * F[0] + dz * F[2] > -14 - Math.abs(F[1]) * d; }).sort((a, b) => a.d - b.d);
    for (const q of vis) if (q.op) { gl.uniform3f(u.O, q.cx * CH, 0, q.cz * CH); gl.bindVertexArray(q.v); gl.drawElements(gl.TRIANGLES, Math.min(q.op, MAXQ) * 6, gl.UNSIGNED_INT, 0); }
    if (nf) { gl.disable(gl.CULL_FACE); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fu.subarray(0, nf * 20)); gl.uniform3f(u.O, 0, 0, 0); gl.uniform1f(u.E, 1); gl.bindVertexArray(fv); gl.drawElements(gl.TRIANGLES, nf / 4 * 6, gl.UNSIGNED_INT, 0); gl.uniform1f(u.E, 1 / 16); }
    gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u.alfa, 0.74); for (const q of vis.reverse()) if (q.ag) { gl.uniform3f(u.O, q.cx * CH, 0, q.cz * CH); gl.bindVertexArray(q.v); gl.drawElements(gl.TRIANGLES, q.ag * 6, gl.UNSIGNED_INT, q.op * 24); }
    gl.bindVertexArray(null);
  }
  return { cv, mede, get nivel() { return nivel; }, set nivel(v) { nivel = v; mede(); }, poePedaco, texturas, camera, desenha, figura, deitado, cubo, cubinho, modelo, proj, aresta, get cam() { return cam; } };
})();
