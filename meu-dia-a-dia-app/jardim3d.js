/* Meu Dia — jardim em 3D (estilo massinha). Carregado só quando precisa; usa three.min.js. */
(function () {
'use strict';
/* Libera a memória de vídeo de um objeto 3D (forma e materiais) */
const livrar = o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { try { x.dispose(); } catch (e) {} }); };
/* ===== Jardim 3D (estilo massinha) — núcleo ===== */
let THREE = null;
const garante = () => { THREE = window.THREE; if (!THREE) throw new Error('sem three'); };
function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const FRACO = (() => { try { return (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4; } catch (e) { return false; } })(); // celular simples: menos pixels e sombra mais leve
const MATS = {}; let TINTA = 0; // TINTA > 0: planta com sede (cores puxam para palha)
function mat(c, o = {}) {
  const k = c + '|' + TINTA + '|' + JSON.stringify(o); if (MATS[k]) return MATS[k];
  const cor = new THREE.Color(c); if (TINTA) cor.lerp(new THREE.Color(0xc4a878), TINTA);
  const m = new THREE.MeshStandardMaterial(Object.assign({ color: cor, roughness: .82, metalness: 0 }, o));
  if (o.emissive !== undefined) m.userData.brilho = o.emissiveIntensity || 1; return (MATS[k] = m);
}
const matLuz = (c, e) => new THREE.MeshStandardMaterial({ color: c, emissive: e ?? c, emissiveIntensity: 0, roughness: .35 }); // acende à noite
function sombra(m, faz = true, recebe = true) { m.traverse(o => { if (o.isMesh) { o.castShadow = faz; o.receiveShadow = recebe; } }); return m; }
const G = (...f) => { const g = new THREE.Group(); f.forEach(x => x && g.add(x)); return g; };
const em = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
function esfera(r, cor, sx = 1, sy = 1, sz = 1, seg = 16) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * .75 | 0)), typeof cor === 'object' ? cor : mat(cor)); m.scale.set(sx, sy, sz); return m; }
function cil(r1, r2, h, cor, seg = 14) { const g = new THREE.CylinderGeometry(r1, r2, h, seg); g.translate(0, h / 2, 0); return new THREE.Mesh(g, typeof cor === 'object' ? cor : mat(cor)); } // base em y=0
function capsula(r, h, cor) { return new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 6, 14), typeof cor === 'object' ? cor : mat(cor)); }
function tubo(pts, r, cor, seg = 20, rs = 8) { const cv = new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? new THREE.Vector3(...p) : p)), m = new THREE.Mesh(new THREE.TubeGeometry(cv, seg, r, rs), typeof cor === 'object' ? cor : mat(cor));
  if (r >= .01) [0, 1].forEach(t => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, rs + 2, 6), m.material); b.position.copy(cv.getPoint(t)); m.add(b); }); return m; } // pontas arredondadas (rabos)
function caixaRedonda(w, h, d, r, m, bev) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2; r = Math.max(.002, Math.min(r, w / 2 - .001, d / 2 - .001));
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const b = bev ?? Math.min(.05, h / 3, r * .8);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * .9, bevelSegments: 4, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); g.translate(0, -h / 2 + b, 0); g.computeVertexNormals(); return new THREE.Mesh(g, typeof m === 'object' ? m : mat(m));
}
function bolha(r, cor, rnd, amp = .05, det = 3) { // esfera "massinha" irregular, achatada embaixo
  const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position, v = new THREE.Vector3(), f = rnd() * 10;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    v.multiplyScalar(1 + Math.sin(n.x * 4 + f) * Math.cos(n.z * 3.5 + f) * amp + Math.sin(n.y * 5 + f) * amp * .5); if (v.y < -r * .5) v.y = -r * .5 + (v.y + r * .5) * .35; p.setXYZ(i, v.x, v.y, v.z); }
  const nr = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.y *= 1.25; v.normalize(); nr.setXYZ(i, v.x, v.y, v.z); }
  return new THREE.Mesh(g, typeof cor === 'object' ? cor : mat(cor));
}
// folha: faixa curvada com contorno de folha (larga no meio, ponta fina), dobrada no meio
function folha(len, larg, cor, curva = .3, serr = 0, ponta = 1) {
  const nu = 18, nv = 4, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i); // u 0..1 ao longo, v -.5..5 de lado
    let w = Math.sin(Math.PI * Math.pow(u, .8 * ponta)) * larg; if (serr) w *= 1 - serr * (Math.sin(u * 60) > 0 ? .5 : 0);
    const x = u * len, z = v * w, y = -curva * u * u * len + Math.abs(v) * w * .35;
    p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return new THREE.Mesh(g, typeof cor === 'object' ? cor : mat(cor, { side: THREE.DoubleSide }));
}
let texAO = null;
function ao(r, forca = .32) { // sombra de contato suave
  if (!texAO) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.5, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); texAO = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: texAO, transparent: true, opacity: forca, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .008; m.renderOrder = 1; return m;
}
function tronco(h, r, cor, curva, rnd) { const pts = [], f = rnd() * 6; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new THREE.Vector3(Math.sin(t * 2.2 + f) * curva * t, t * h, Math.cos(t * 1.7 + f) * curva * .5 * t)); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 10), pos = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const t = Math.max(0, Math.min(1, v.y / h)), k = 1 - t * .35; const c = pts[Math.round(t * 6)]; pos.setX(i, c.x + (v.x - c.x) * k); pos.setZ(i, c.z + (v.z - c.z) * k); }
  g.computeVertexNormals(); const gr = G(new THREE.Mesh(g, mat(cor))); const base = new THREE.Mesh(new THREE.SphereGeometry(r * 1.5, 14, 10, 0, 6.29, 0, Math.PI / 2), mat(cor)); base.scale.y = .7; gr.add(base); gr.userData.topo = pts[6]; return gr; }
function coracao(cor = 0xf472b6) { const s = new THREE.Shape(); s.moveTo(0, -.06); s.bezierCurveTo(-.09, .0, -.06, .08, 0, .04); s.bezierCurveTo(.06, .08, .09, 0, 0, -.06);
  const g = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 3, curveSegments: 8 }); g.center(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: cor, roughness: .5, transparent: true })); }
const PAL = { verde: [0x7cc05a, 0x6ab14e, 0x8fcf68], oliva: [0x8fa84a, 0x7f9a3f, 0xa3b85c], musgo: [0x3f7a4a, 0x356b40, 0x4c8a56], lima: [0xa6d05a, 0x95c24c, 0xb9dc72], azulado: [0x5f9a86, 0x538c79, 0x70ab96], menta: [0x8fd3b6, 0x7cc7a6, 0xa5ddc4], lilas: [0xb9a3ea, 0xa58fdf, 0xcab8f1], rosa: [0xf5a9c3, 0xee95b3, 0xf9c0d3], laranja: [0xf2a55c, 0xe8924a, 0xf6b877],
  ouro: [0xf4cf5a, 0xeabd45, 0xf8dc7c], vermelho: [0xe0664f, 0xd4553f, 0xec8060], escuro: [0x4f8f4a, 0x447f40, 0x5c9c55], neve: [0xf4f7fb, 0xe6edf5, 0xffffff], amarelo: [0xf6d44a, 0xf2c335, 0xf9e07a], roxo: [0xd49be0, 0xc685d6, 0xe2b5ea] };
// balanço do vento para qualquer grupo
const vento = (g, forca = .025, vel = 1.3) => { const f = Math.random() * 6; g.userData.tick = (s => { g.rotation.z = Math.sin(s * vel + f) * forca; g.rotation.x = Math.cos(s * vel * .8 + f) * forca * .6; }); return g; };
// ===== detalhe: juntar várias peças numa malha só (mais rápido e permite muito detalhe) =====
function juntar(lista, o = {}) { const pos = [], nor = [], col = [], idx = []; let off = 0;
  lista.forEach(m => { m.updateMatrix(); let g = m.geometry.clone(); g.applyMatrix4(m.matrix); if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); }
    const p = g.attributes.position, nr = g.attributes.normal, c = m.material.color, cv = m.userData.cores; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nr ? nor.push(nr.getX(i), nr.getY(i), nr.getZ(i)) : nor.push(0, 1, 0); if (cv) col.push(cv[i * 3], cv[i * 3 + 1], cv[i * 3 + 2]); else col.push(c.r, c.g, c.b); }
    for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); off += p.count; g.dispose(); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  if (o.plano) { const ng = g.toNonIndexed(); ng.computeVertexNormals(); return new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? .85, flatShading: true })); }
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? .85, side: o.dupla ? THREE.DoubleSide : THREE.FrontSide })); }
const tom = (hex, k) => { const c = new THREE.Color(hex); return k > 0 ? c.lerp(new THREE.Color(0xffffff), k) : c.lerp(new THREE.Color(0x000000), -k); };
// copa "nuvem": bolha grande coberta de gominhos, mais clara em cima
// v207 · folhagem: cobre as copas e moitas de folhinhas, para a silhueta ficar recortada e natural (sem bolas lisas)
let FOLHA_G = null;
function folhar(m, tam, dens = 1) { if (!m || !m.geometry || !m.geometry.attributes.color) return m;
  if (!FOLHA_G) { FOLHA_G = folha(1, .62, 0, .22, 0, .65).geometry; }
  const g = m.geometry, p = g.attributes.position, nr = g.attributes.normal, cl = g.attributes.color; g.computeBoundingSphere(); const cen = g.boundingSphere.center, R = g.boundingSphere.radius, rnd = rng(p.count * 7 + 3);
  const alvo = Math.round(Math.min(600, 4 * Math.PI * R * R / (tam * tam) * 1.15 * dens) * (FRACO ? .5 : 1)), mat0 = new THREE.MeshStandardMaterial({ roughness: .75, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(FOLHA_G, mat0, alvo), d = new THREE.Object3D(), v = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), c = new THREE.Color(), q = new THREE.Quaternion(); let k = 0;
  for (let t = 0; t < alvo * 8 && k < alvo; t++) { const i = Math.floor(rnd() * p.count); v.fromBufferAttribute(p, i); n.fromBufferAttribute(nr, i).normalize(); o.copy(v).sub(cen); const dist = o.length(); if (dist < R * .45) continue; o.normalize(); if (n.dot(o) < .15) continue;
    const tg = new THREE.Vector3(0, -1, 0).addScaledVector(n, n.y); if (tg.lengthSq() < .02) tg.set(rnd() - .5, 0, rnd() - .5); tg.normalize(); const dir = tg.multiplyScalar(.75).addScaledVector(n, .55).add(new THREE.Vector3((rnd() - .5) * .5, (rnd() - .5) * .3, (rnd() - .5) * .5)).normalize();
    q.setFromUnitVectors(X, dir); const yl = new THREE.Vector3(0, 1, 0).applyQuaternion(q), roll = Math.atan2(new THREE.Vector3().crossVectors(yl, n).dot(dir), yl.dot(n)); d.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(X, roll + (rnd() - .5) * .8)); d.position.copy(v).addScaledVector(n, -tam * .08).addScaledVector(dir, -tam * .18); d.scale.setScalar(tam * (.75 + rnd() * .5)); d.updateMatrix(); im.setMatrixAt(k, d.matrix);
    c.setRGB(cl.getX(i), cl.getY(i), cl.getZ(i)).offsetHSL((rnd() - .5) * .025, .04, (rnd() - .45) * .09 + (o.y > .3 ? .03 : -.02)); im.setColorAt(k, c); k++; }
  im.count = k; im.castShadow = true; im.receiveShadow = true; im.userData.folhas = 1; if (im.instanceColor) im.instanceColor.needsUpdate = true; m.add(im); return m; }
function copaNuvem(r, cores, rnd, n = 14) { const ps = [bolha(r, cores[0], rnd, .04, 3)];
  for (let i = 0; i < n; i++) { const u = rnd(), a = rnd() * 6.28, y = -.15 + u * 1.05, rr = Math.sqrt(Math.max(0, 1 - y * y)), s = r * (.34 + rnd() * .2);
    const b = bolha(s, 0, rnd, .03, 2); b.material = new THREE.MeshStandardMaterial({ color: tom(cores[1 + (i % (cores.length - 1))], y * .12) }); b.position.set(Math.cos(a) * rr * r * .82, y * r * .82, Math.sin(a) * rr * r * .82); ps.push(b); }
  ps[0].material = new THREE.MeshStandardMaterial({ color: new THREE.Color(cores[0]) }); return folhar(juntar(ps), r * .3, 1.3); }
// copas com silhuetas diferentes (para as árvores não ficarem todas iguais)
function copaForma(forma, r, cores, rnd) { const B = (rr, cor, x, y, z, sx = 1, sy = 1, sz = 1, amp = .03) => { const b = bolha(rr, 0, rnd, amp, 2); b.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(cor) }); b.position.set(x, y, z); b.scale.set(sx, sy, sz); return b; };
  const c = i => cores[i % cores.length], ps = [];
  if (forma === 'bola') { ps.push(B(r, c(0), 0, 0, 0, 1, 1, 1, .02)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + rnd(), y = .15 + rnd() * .55, rr = Math.sqrt(1 - y * y); ps.push(B(r * .42, tom(c(1 + i % 2), .04 + y * .1), Math.cos(a) * rr * r * .72, y * r * .72, Math.sin(a) * rr * r * .72)); } }
  else if (forma === 'coluna') { for (let i = 0; i < 6; i++) { const t = i / 5; ps.push(B(r * .62 * (1 - t * .55), tom(c(i), t * .12), (rnd() - .5) * .03, -r * .25 + t * r * 2.1, (rnd() - .5) * .03, 1, 1.1)); } }
  else if (forma === 'chapeu') { ps.push(B(r * 1.25, c(0), 0, 0, 0, 1, .38, 1)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rnd() * .4; ps.push(B(r * (.42 + rnd() * .1), tom(c(1 + i % 2), .03), Math.cos(a) * r * .85, r * .06, Math.sin(a) * r * .85, 1, .55, 1)); } ps.push(B(r * .7, tom(c(2), .08), 0, r * .22, 0, 1, .45, 1)); }
  else if (forma === 'camadas') { [[1.15, 0], [.88, .42], [.6, .8], [.32, 1.1]].forEach(([k, y], i) => ps.push(B(r * k, tom(c(i), i * .05), 0, y * r, 0, 1, .36, 1))); }
  else if (forma === 'chorao') { ps.push(B(r, c(0), 0, 0, 0, 1, .78, 1)); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28 + rnd() * .2, len = r * (.7 + rnd() * .6), m = capsula(.022 + rnd() * .012, len, 0); m.material = new THREE.MeshStandardMaterial({ color: tom(c(1 + i % 2), (rnd() - .5) * .1) }); m.position.set(Math.cos(a) * r * .9, -len * .45, Math.sin(a) * r * .9); m.rotation.set(Math.sin(a) * .12, 0, -Math.cos(a) * .12); ps.push(m); } }
  else if (forma === 'gota') { [[1, 0], [.8, .55], [.58, 1.0], [.36, 1.38], [.18, 1.65]].forEach(([k, y], i) => ps.push(B(r * k, tom(c(i), i * .04), (rnd() - .5) * .04, y * r, (rnd() - .5) * .04))); }
  else if (forma === 'facetada') { const fac = (rr, cor, x, y, z) => { const g = new THREE.IcosahedronGeometry(rr, 1), p = g.attributes.position, mp = {}; for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); mp[k] = mp[k] || 1 + (rnd() - .5) * .22; p.setXYZ(i, p.getX(i) * mp[k], p.getY(i) * mp[k] * .9, p.getZ(i) * mp[k]); } const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(cor) })); m.position.set(x, y, z); return m; };
    ps.push(fac(r, c(0), 0, 0, 0), fac(r * .6, c(1), r * .55, r * .25, r * .1), fac(r * .55, c(2), -r * .45, r * .3, -r * .2), fac(r * .5, tom(c(0), .08), 0, r * .7, 0)); return juntar(ps, { plano: true, rough: .8 }); }
  else return copaNuvem(r, cores, rnd, 14);
  return forma === 'chorao' ? juntar(ps) : folhar(juntar(ps), r * .3, 1.3); }
// moita "couve-flor"
function moita(r, cor, rnd, n = 26) { const ps = [bolha(r, 0, rnd, .03, 2)]; ps[0].material = new THREE.MeshStandardMaterial({ color: tom(cor, -.12) });
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, y = -.1 + rnd() * 1.05, rr = Math.sqrt(Math.max(0, 1 - y * y)), b = bolha(r * (.28 + rnd() * .12), 0, rnd, .02, 1); b.material = new THREE.MeshStandardMaterial({ color: tom(cor, y * .18 - .04 + (rnd() - .5) * .06) }); b.position.set(Math.cos(a) * rr * r * .9, y * r * .88, Math.sin(a) * rr * r * .9); ps.push(b); }
  const m = folhar(juntar(ps), r * .38, 1.3); m.position.y = r * .45; return m; }
// rocha lapidada (facetas planas, branca)
function rocha(rnd, w, h, d, cor = 0xe9e7ee) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, mapa = {};
  for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); if (!mapa[k]) mapa[k] = [1 + (rnd() - .5) * .28, 1 + (rnd() - .5) * .2];
    let x = p.getX(i) * w * mapa[k][0], y = p.getY(i) * h * mapa[k][1], z = p.getZ(i) * d * mapa[k][0]; y = Math.max(y, -h * .15); if (y > h * .7) y = h * .7 + (y - h * .7) * .35; p.setXYZ(i, x, y + h * .15, z); }
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); g.dispose(); return new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ color: cor, roughness: .78, flatShading: true })); }
// touceira: folhas finas verde-limão abertas como estrela
function touceira(rnd, tam = 1, cores = [0x8fd14f, 0x74c13a, 0xa6df5c]) { const ps = []; const n = 7 + Math.floor(rnd() * 5);
  for (let i = 0; i < n; i++) { const f = folha((.1 + rnd() * .1) * tam, .028 * tam, 0, .7 + rnd() * .5, 0, .9); f.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(cores[i % cores.length]) }); f.rotation.order = 'YXZ'; f.rotation.y = i / n * 6.28 + rnd() * .4; f.rotation.z = .9 + rnd() * .5; ps.push(f); }
  return juntar(ps, { dupla: true }); }
// texturas procedurais
let TX = {};
function texGrama(cor) { const k = 'g' + cor; if (TX[k]) return TX[k]; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), base = new THREE.Color(cor);
  x.fillStyle = '#' + base.getHexString(); x.fillRect(0, 0, 256, 256); const r = rng(cor & 255);
  x.fillStyle = '#' + tom(cor, .1).getHexString(); x.globalAlpha = .28; for (let i = 0; i < 4; i += 2) x.fillRect(i * 64, 0, 64, 256); x.globalAlpha = 1; // faixas de grama aparada, bem suaves
  for (let i = 0; i < 900; i++) { const t = tom(cor, (r() - .6) * .14); x.fillStyle = '#' + t.getHexString(); x.globalAlpha = .55; x.beginPath(); x.ellipse(r() * 256, r() * 256, 3 + r() * 9, 2 + r() * 6, r() * 3, 0, 6.28); x.fill(); }
  x.globalAlpha = .5; for (let i = 0; i < 500; i++) { x.strokeStyle = '#' + tom(cor, (r() - .3) * .3).getHexString(); x.lineWidth = 1.2; const px = r() * 256, py = r() * 256; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - .5) * 3, py - 3 - r() * 4); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.32, .32); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (TX[k] = t); }
function texTerra(cor, faixa) { const k = 't' + cor + faixa; if (TX[k]) return TX[k]; const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'), r = rng(7);
  const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#' + tom(cor, .06).getHexString()); gr.addColorStop(1, '#' + tom(cor, -.12).getHexString()); x.fillStyle = gr; x.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 6; i++) { x.strokeStyle = '#' + tom(cor, (r() - .6) * .2).getHexString(); x.globalAlpha = .55; x.lineWidth = 2 + r() * 5; x.beginPath(); const y0 = 12 + i * 19 + r() * 6; x.moveTo(0, y0); for (let k2 = 0; k2 <= 512; k2 += 32) x.lineTo(k2, y0 + (r() - .5) * 5); x.stroke(); }
  x.globalAlpha = .9; for (let i = 0; i < 140; i++) { const s = 1.5 + r() * 4; x.fillStyle = '#' + tom(cor, r() > .5 ? .25 : -.25).getHexString(); x.beginPath(); x.ellipse(r() * 512, r() * 128, s, s * .7, r() * 3, 0, 6.28); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.18, 1.25); t.colorSpace = THREE.SRGBColorSpace; return (TX[k] = t); }
// luz ambiente suave (ambiente gerado: céu claro e chão quente)
const ENVS = new WeakMap(); // a luz de ambiente é calculada uma vez por desenhista e reaproveitada
function ambiente(r, cena, noite) { let ce = ENVS.get(r); if (!ce) ENVS.set(r, ce = {}); const kk = noite ? 'n' : 'd'; if (ce[kk]) { cena.environment = ce[kk]; return ce[kk]; }
  const pm = new THREE.PMREMGenerator(r), s = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 32, 16), cs = [], p = geo.attributes.position;
  const ceu = new THREE.Color(noite ? 0x4a5a9a : 0xdfeaf7), chao = new THREE.Color(noite ? 0x2a2438 : 0xb59a78), hor = new THREE.Color(noite ? 0x6a6a9a : 0xfff4e4);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, c = y > 0 ? hor.clone().lerp(ceu, Math.min(1, y * 1.6)) : hor.clone().lerp(chao, Math.min(1, -y * 3)); cs.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const env = pm.fromScene(s, .02).texture; pm.dispose(); geo.dispose(); ce[kk] = env; cena.environment = env; return env; }

// ondinhas de água: anéis que abrem e somem (um punhado reaproveitado)
function aneisAgua(pai, n = 8, cor = 0xffffff, alfa = .55) { const ls = [], geo = new THREE.RingGeometry(.8, 1, 32); geo.rotateX(-Math.PI / 2);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 2; pai.add(m); ls.push({ m, t: 9, d: 1, r: .1 }); }
  return { solta(x, y, z, r = .12, d = 1.4) { const a = ls.reduce((b, c) => c.t / c.d > b.t / b.d ? c : b); a.t = 0; a.d = d; a.r = r; a.m.position.set(x, y, z); a.m.visible = true; },
    tick(dt) { ls.forEach(a => { if (a.t >= a.d) { a.m.visible = false; return; } a.t += dt; const k = Math.min(1, a.t / a.d), e = 1 - Math.pow(1 - k, 2); a.m.scale.setScalar(a.r * (.25 + e)); a.m.material.opacity = alfa * (1 - k); }); } }; }
// pinguinhos de água que pulam e caem
function respingos(pai, n = 14, cor = 0xeaf8ff) { const ls = [], geo = new THREE.SphereGeometry(.014, 6, 4);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .9, depthWrite: false })); m.visible = false; pai.add(m); ls.push({ m, v: new THREE.Vector3(), y0: 0, vivo: false }); }
  let q = 0; return { solta(x, y, z, k = 5, f = 1) { for (let j = 0; j < k; j++) { const a = ls[q++ % n], ang = Math.random() * 6.28, h = (.25 + Math.random() * .35) * f; a.m.position.set(x, y, z); a.y0 = y; a.v.set(Math.cos(ang) * h * .5, .5 + Math.random() * .5 * f, Math.sin(ang) * h * .5); a.vivo = true; a.m.visible = true; } },
    tick(dt) { ls.forEach(a => { if (!a.vivo) return; a.v.y -= 4 * dt; a.m.position.addScaledVector(a.v, dt); if (a.m.position.y < a.y0) { a.vivo = false; a.m.visible = false; } }); } }; }
/* ===== Plantas: cada uma cresce em 6 etapas (0 semente, 1 broto, 2-3 crescendo, 4 botões, 5 florida) ===== */
const VERDE = 0x6db14f, VERDE2 = 0x5a9e45, HASTE = 0x5a9e45;
const K = st => [0, .25, .5, .72, .88, 1][st] || 0; // tamanho relativo de cada etapa
// cabeças de flor
const CAB = {
  girassol(c) { const g = G(em(esfera(.065, 0x6b3f1f, 1, .45, 1), 0, 0, 0)); for (let a = 0; a < 2; a++) for (let i = 0; i < 14; i++) { const p = esfera(.03, a ? 0xf6c63a : 0xf9d74e, 1, .35, 2.4, 10); const ang = i / 14 * 6.28 + a * .22; p.position.set(Math.cos(ang) * (.09 + a * .01), -.004 - a * .006, Math.sin(ang) * (.09 + a * .01)); p.rotation.y = -ang + Math.PI / 2; g.add(p); } g.rotation.x = -.9; return g; },
  margarida(c) { const g = G(em(esfera(.028, 0xf6c63a, 1, .6, 1))); for (let i = 0; i < 12; i++) { const p = esfera(.016, 0xffffff, 1, .3, 2.6, 8); const a = i / 12 * 6.28; p.position.set(Math.cos(a) * .045, 0, Math.sin(a) * .045); p.rotation.y = -a + Math.PI / 2; g.add(p); } g.rotation.x = -.5; return g; },
  rosa(c) { const r = rng(9), g = G(); [[.05, 0], [.042, .012], [.03, .024]].forEach(([s, y], i) => { for (let k = 0; k < 5 - i; k++) { const a = k / (5 - i) * 6.28 + i; const p = esfera(s, [c, 0xd94a5c, 0xf06478][i], 1, 1.1, .5, 12); p.position.set(Math.cos(a) * s * .6, y, Math.sin(a) * s * .6); p.rotation.y = -a; p.rotation.x = -.3; g.add(p); } }); g.add(em(esfera(.022, 0xb8344a), 0, .035, 0)); return g; },
  tulipa(c) { const g = G(); for (let i = 0; i < 3; i++) { const p = esfera(.04, c, .8, 1.5, .55, 12); const a = i / 3 * 6.28; p.position.set(Math.cos(a) * .025, .045, Math.sin(a) * .025); p.rotation.y = -a; p.rotation.z = .12; g.add(p); } g.add(em(esfera(.036, c, 1, 1.1, 1), 0, .03, 0)); return g; },
  papoula(c) { const g = G(); for (let i = 0; i < 4; i++) { const p = esfera(.05, c, 1, .45, 1, 12); const a = i / 4 * 6.28; p.position.set(Math.cos(a) * .035, .012, Math.sin(a) * .035); p.rotation.y = -a; p.rotation.z = .5; g.add(p); } g.add(em(esfera(.02, 0x2a2420, 1, .8, 1), 0, .02, 0)); return g; },
  hortensia(c) { const r = rng(4), g = G(em(esfera(.09, c, 1, .85, 1))); const cs = [c, 0xa9b8f2, 0xc9a9ef, 0x9ec5f0]; for (let i = 0; i < 26; i++) { const v = new THREE.Vector3(r() - .5, r() * .9, r() - .5).normalize(); const p = esfera(.022, cs[i % 4], 1, .55, 1, 8); p.position.copy(v.multiplyScalar(.09)); p.lookAt(0, 0, 0); g.add(p); } return g; },
  dente(c) { const g = G(em(esfera(.012, 0xd8d0b0))); const ico = new THREE.IcosahedronGeometry(.07, 1), p = ico.attributes.position, vis = new Set();
    for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2); if (vis.has(k)) continue; vis.add(k); const d = esfera(.009, 0xffffff, 1, 1, 1, 6); d.position.set(p.getX(i), p.getY(i), p.getZ(i)); g.add(d); } g.add(em(esfera(.066, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .35, roughness: 1 })))); return g; },
  lavanda(c) { const g = G(); for (let k = 0; k < 8; k++) { const p = esfera(.016, k % 2 ? c : 0x9d7fd6, 1, 1.2, 1, 8); p.position.set(k % 2 ? .01 : -.01, k * .022, 0); g.add(p); } return g; },
  hibisco(c) { const g = G(); for (let i = 0; i < 5; i++) { const p = esfera(.05, c, 1.2, .3, .9, 12); const a = i / 5 * 6.28; p.position.set(Math.cos(a) * .045, .01, Math.sin(a) * .045); p.rotation.y = -a; p.rotation.z = .35; g.add(p); }
    g.add(tubo([[0, 0, 0], [.01, .05, 0], [.02, .09, 0]], .005, 0xf6d44a, 6, 5), em(esfera(.012, 0xf2a03a), .02, .09, 0)); g.rotation.x = -.6; return g; },
  ave(c) { const g = G(em(esfera(.03, 0x3f8a5a, 3.2, .6, .7), .04, 0, 0)); [[.0, .05], [.03, .07], [.06, .06]].forEach(([x, y], i) => { const p = new THREE.Mesh(new THREE.ConeGeometry(.012, .12, 8), mat(i === 1 ? 0x4f7fe0 : 0xf58a2a)); p.position.set(x, y, 0); p.rotation.z = -.5 - i * .15; g.add(p); }); return g; },
  bico(c) { const g = G(); for (let a = 0; a < 2; a++) for (let i = 0; i < 7; i++) { const p = esfera(.03, a ? 0xe8484a : c, 1, .25, 2.3, 10); const ang = i / 7 * 6.28 + a * .45; p.position.set(Math.cos(ang) * .05, a * .012, Math.sin(ang) * .05); p.rotation.y = -ang + Math.PI / 2; g.add(p); }
    for (let i = 0; i < 4; i++) g.add(em(esfera(.009, 0xf6d44a), (i % 2 - .5) * .015, .02, (i > 1 ? .5 : -.5) * .015)); return g; },
};
// botão fechado (etapa 4)
const botao = c => { const g = G(em(esfera(.025, c, 1, 1.5, 1, 10), 0, .025, 0), em(esfera(.022, VERDE2, 1, .7, 1, 10), 0, .006, 0)); return g; };
function florDeHaste(cab, cor, n, alt, st, rnd, folhaCor = VERDE, larg = .045) {
  const g = G(), k = K(st), nh = Math.max(1, Math.round(n * (st >= 3 ? 1 : .5)));
  for (let i = 0; i < nh; i++) { const a = i / nh * 6.28 + rnd() * .5, d = nh > 1 ? .05 + rnd() * .05 : 0, h = alt * k * (.85 + rnd() * .3), x = Math.cos(a) * d, z = Math.sin(a) * d;
    g.add(tubo([[0, 0, 0], [x * .4, h * .5, z * .4], [x, h, z]], .009, HASTE, 10, 6));
    if (st === 5) { const c = CAB[cab](Array.isArray(cor) ? cor[i % cor.length] : cor); if (c.rotation.x) { c.rotation.x = -c.rotation.x; } const pv = em(G(c), x, h, z); pv.rotation.y = Math.PI / 4 + (rnd() - .5) * 1.2; pv.userData.cab = 1; g.add(pv); }
    else if (st === 4) g.add(em(botao(Array.isArray(cor) ? cor[i % cor.length] : cor), x, h, z));
    else if (st >= 2) g.add(em(esfera(.016 + .006 * (st - 2), VERDE2, 1, 1.4, 1, 8), x, h, z));
    if (st >= 2) [.38, .62].forEach((t, j) => { const fl = folha(.07 + .03 * k, larg * .8, folhaCor, .3); fl.position.set(x * t, h * t, z * t); fl.rotation.y = a + (j ? 2.4 : -.6); fl.rotation.z = .55; g.add(fl); }); }
  const nf = Math.round(3 + 3 * k); for (let i = 0; i < nf; i++) { const f = folha(.12 + k * .08, larg, folhaCor, .45); const a = i / nf * 6.28 + rnd(); f.rotation.y = a; f.rotation.z = .5 + rnd() * .4; f.position.y = .01 + rnd() * .02; g.add(f); }
  return g;
}
function copa(rnd, cores, r = .36, n = 4) { const g = G(em(copaNuvem(r, cores, rnd, 16), 0, r * .6, 0)); for (let i = 0; i < Math.min(n, 4); i++) { const a = i / n * 6.28 + rnd(), rr = r * (.5 + rnd() * .15); g.add(em(copaNuvem(rr, [cores[1 + i % 2], cores[0], cores[2]], rnd, 8), Math.cos(a) * r * .72, r * .35 + rnd() * r * .5, Math.sin(a) * r * .72)); } return g; }
function pontinhos(grupo, raio, y0, n, cor, tam, rnd, alt = .8) { for (let i = 0; i < n; i++) { const v = new THREE.Vector3(rnd() - .5, rnd() * alt, rnd() - .5).normalize().multiplyScalar(raio); grupo.add(em(esfera(tam, cor, 1, 1, 1, 10), v.x, y0 + v.y, v.z)); } }
/* Pontinhos (botões, flores, frutos) presos na superfície da copa: mira de fora para o centro e para onde bate na folhagem. */
function naCopa(c, n, cor, tam, rnd, alt = .8) { c.updateWorldMatrix(true, true); const alvos = []; c.traverse(m => { if (m.isMesh) alvos.push(m); }); if (!alvos.length) return;
  const caixa = new THREE.Box3().setFromObject(c), ctr = caixa.getCenter(new THREE.Vector3()), R = caixa.getSize(new THREE.Vector3()).length() + .1, ray = new THREE.Raycaster(), pts = [];
  for (let i = 0, t = 0; pts.length < n && t < n * 6; t++) { const d = new THREE.Vector3(rnd() - .5, rnd() * alt - .12, rnd() - .5).normalize(); ray.set(ctr.clone().addScaledVector(d, R), d.clone().negate()); const h = ray.intersectObjects(alvos, false)[0]; if (!h) continue;
    const pw = h.point.clone(); if (h.face) pw.addScaledVector(h.face.normal.clone().transformDirection(h.object.matrixWorld), tam * .35); pts.push(c.worldToLocal(pw)); }
  pts.forEach(v => { const e = em(esfera(tam, cor, 1, 1, 1, 10), v.x, v.y, v.z); e.scale.y = 1 / (c.scale.y || 1); c.add(e); }); }
function arvoreGen(st, rnd, o) { // o: {cores, tronco, frutos, flores, escala, largura}
  const k = K(st), g = G(), h = (o.h || .75) * k, t = tronco(h, .05 + .03 * k, o.tronco || 0x9a6a48, o.curva ?? .12, rnd); g.add(t); const topo = t.userData.topo;
  const coresCopa = st === 5 && o.coresFlor ? o.coresFlor : o.cores, rc = (o.r || .36) * (.4 + .6 * k); const c = o.forma ? G(em(copaForma(o.forma, rc, coresCopa, rnd), 0, rc * .6, 0)) : copa(rnd, coresCopa, rc, o.n || 4); c.position.set(topo.x, topo.y - .05, topo.z); c.scale.y = o.achata || 1; g.add(c);
  if (st === 4 && o.botoes) naCopa(c, 14, o.botoes, .02, rnd);
  if (st === 5 && o.frutos) naCopa(c, o.nf || 12, o.frutos, o.tf || .04, rnd, .7);
  if (st === 5 && o.flores) naCopa(c, 18, o.flores, .022, rnd);
  g.userData.copa = c; return g;
}
function palmeira(st, rnd, banana) {
  const k = K(st), g = G(), h = (banana ? .7 : 1.25) * k, seg = 9, pts = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg; pts.push(new THREE.Vector3(banana ? 0 : Math.sin(t * 1.4) * .28 * t, t * h, 0)); }
  if (banana) g.add(tubo(pts, .07 * (.5 + k * .5), 0x8fae5a, 10, 12));
  else for (let i = 0; i < seg; i++) { const a = pts[i], b = pts[i + 1], s = new THREE.Mesh(new THREE.CylinderGeometry(.045 * (1 - i / seg * .3), .055 * (1 - i / seg * .3), a.distanceTo(b) * 1.05, 12), mat(i % 2 ? 0xb98a5e : 0xa77a50)); s.position.copy(a).lerp(b, .5); s.lookAt(b); s.rotateX(Math.PI / 2); g.add(s); }
  const topo = pts[seg], nf = banana ? 6 : 8;
  for (let i = 0; i < nf; i++) { const f = folha((banana ? .55 : .62) * (.4 + .6 * k), banana ? .16 : .11, banana ? 0x7fbf5a : 0x6fb653, banana ? .5 : .7, banana ? 0 : .5); f.position.copy(topo); f.rotation.y = i / nf * 6.28 + rnd() * .3; f.rotation.z = banana ? .7 : .3; g.add(f); }
  if (st >= 4 && !banana) for (let i = 0; i < 3; i++) g.add(em(esfera(.045, st === 5 ? 0x7a5a2e : 0x8fb35a), topo.x + Math.cos(i * 2.1) * .05, topo.y - .05, Math.sin(i * 2.1) * .05));
  if (st === 5 && banana) { const cacho = G(); for (let i = 0; i < 12; i++) { const b = capsula(.014, .06, 0xf2d24a); b.position.set(Math.cos(i * 1.1) * .035, -i * .012, Math.sin(i * 1.1) * .035); b.rotation.z = .5; cacho.add(b); } cacho.add(em(esfera(.035, 0x8a3a6a, 1, 1.6, 1), 0, -.18, 0)); cacho.position.set(topo.x + .08, topo.y - .05, 0); g.add(cacho); }
  return g;
}
function cactoSaguaro(st, rnd) { const k = K(st), g = G(), h = .55 * k, cor = mat(0x5fae6a);
  const corpo = capsula(.075, h, cor); corpo.position.y = h / 2 + .075; g.add(corpo);
  if (st >= 3) [[1, .45], [-1, .62]].slice(0, st >= 4 ? 2 : 1).forEach(([s, f]) => { const br = G(); const hor = capsula(.045, .08, cor); hor.rotation.z = Math.PI / 2; hor.position.x = s * .09; br.add(hor); const ver = capsula(.045, h * .35, cor); ver.position.set(s * .14, h * .18, 0); br.add(ver); br.position.y = h * f; g.add(br); });
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, y = .1 + rnd() * h; g.add(em(esfera(.007, 0xf3efdc), Math.cos(a) * .078, y, Math.sin(a) * .078)); }
  if (st === 5) { const f = CAB.papoula(0xf472b6); f.scale.setScalar(.8); f.position.y = h + .15; g.add(f); } if (st === 4) g.add(em(botao(0xf9a8d4), 0, h + .14, 0)); return g; }
function cactoBola(st, rnd) { const k = K(st), r = .14 * (.4 + .6 * k), pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI; pts.push(new THREE.Vector2(Math.max(.001, Math.sin(t) * r), (1 - Math.cos(t)) * r * .85)); }
  const geo = new THREE.LatheGeometry(pts, 48), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), m = 1 + Math.cos(a * 12) * .06; p.setX(i, x * m); p.setZ(i, z * m); } geo.computeVertexNormals();
  const g = G(new THREE.Mesh(geo, mat(0x6bb67a))); if (st >= 4) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.add(em(st === 5 ? esfera(.022, 0xf6d44a, 1, .5, 1) : esfera(.014, 0xf9e07a), Math.cos(a) * r * .3, r * 1.68, Math.sin(a) * r * .3)); } return g; }
function roseta(st, rnd, cores, longa) { const k = K(st), g = G(); const an = longa ? [[9, .26, .03, 1.05]] : [[8, .13, .045, 1.25], [6, .1, .04, .8], [4, .07, .034, .45]];
  an.forEach(([n, len, w, inc], j) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + j * .4; const f = longa ? new THREE.Mesh(new THREE.ConeGeometry(w * k + .008, len * (.4 + .6 * k), 8), mat(cores[i % 2])) : esfera(w * (.4 + .6 * k), cores[j % cores.length], 1, .5, 1.9, 12);
    const pv = G(f); pv.rotation.order = 'YXZ'; f.position.set(0, longa ? len * (.4 + .6 * k) / 2 : 0, longa ? 0 : len * (.4 + .6 * k) * .5); if (!longa) f.rotation.x = 0; pv.rotation.y = a; pv.rotation.x = longa ? .45 : 0; if (!longa) { pv.rotation.x = -(inc * .5); pv.position.y = j * .025; } g.add(pv); } });
  if (st >= 4) { const h = longa ? .42 : .3; g.add(tubo([[0, 0, 0], [.02, h * .6, 0], [.03, h, 0]], .008, 0x7a9a5a, 8, 6)); for (let i = 0; i < 7; i++) g.add(em(capsula(.01, .02, st === 5 ? [0xf58a2a, 0xf2a03a][i % 2] : 0x9fbf6a), .03, h - i * .022, 0)); }
  return g; }
function bambu(st, rnd) { const k = K(st), g = G(), n = st >= 3 ? 5 : 3; for (let i = 0; i < n; i++) { const h = (.6 + rnd() * .5) * k, x = (rnd() - .5) * .2, z = (rnd() - .5) * .2, gr = G(); const nos = Math.max(2, Math.round(h / .12));
    for (let j = 0; j < nos; j++) { const s = cil(.022, .024, h / nos * .96, j % 2 ? 0x8cc35f : 0x7fb956, 10); s.position.y = j * h / nos; gr.add(s); gr.add(em(new THREE.Mesh(new THREE.TorusGeometry(.024, .006, 6, 12), mat(0x6b9f45)), 0, j * h / nos, 0)).rotation; }
    gr.children.filter(c => c.geometry && c.geometry.type === 'TorusGeometry').forEach(t => t.rotation.x = Math.PI / 2);
    for (let j = 0; j < 4; j++) { const f = folha(.14, .025, 0x7fbf5a, .3); f.position.set(0, h * (.55 + j * .12), 0); f.rotation.y = j * 1.7 + rnd(); f.rotation.z = .3; gr.add(f); } gr.position.set(x, 0, z); g.add(gr); }
  return g; }
function samambaia(st, rnd) { const k = K(st), g = G(), n = Math.round(5 + 5 * k); for (let i = 0; i < n; i++) { const f = folha(.34 * (.4 + .6 * k), .07, i % 2 ? 0x5fae5a : 0x6fbf62, .9, .55); f.rotation.y = i / n * 6.28 + rnd() * .2; f.rotation.z = .95; f.position.y = .02; g.add(f); } g.add(em(esfera(.04, 0x5a8a45, 1, .6, 1))); return g; }
function costela(st, rnd) { const k = K(st), g = G(), n = Math.round(3 + 4 * k); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd() * .3, h = (.25 + rnd() * .2) * k, pv = G();
  pv.add(tubo([[0, 0, 0], [.03, h * .6, 0], [.08, h, 0]], .008, 0x4f8f4a, 8, 6)); const f = folha(.26 * (.4 + .6 * k), .2, 0x3f8f4f, .35, .35, .7); f.position.set(.08, h, 0); f.rotation.z = .2; pv.add(f); pv.rotation.y = a; g.add(pv); } return g; }
function bonsai(st, rnd) { const k = K(st), g = G(), vaso = caixaRedonda(.42, .08, .28, .06, 0x5b7fa8, .02); vaso.position.y = .04; g.add(vaso); g.add(em(caixaRedonda(.38, .02, .24, .05, 0x6b4a33, .008), 0, .085, 0));
  const pts = [[0, .08, 0], [.05, .14 * k + .08, .02], [-.04, .26 * k + .08, 0], [.06, .36 * k + .08, -.02]]; g.add(tubo(pts, .02 + .015 * k, 0x7a5236, 16, 8));
  if (st >= 2) [[.06, .36, -.02, .12], [-.1, .28, .02, .09], [.14, .24, .03, .08]].slice(0, st >= 4 ? 3 : 2).forEach(([x, y, z, r]) => { const b = bolha(r * (.5 + .5 * k), st === 5 ? 0x7cc05a : 0x6ab14e, rnd, .05); b.scale.y = .5; b.position.set(x, y * k + .1, z); g.add(b); if (st === 5) pontinhos(b, r * .9, .02, 4, 0xf5a9c3, .012, rnd); });
  return g; }
function cogMagico(st, rnd) { const k = K(st), g = G(); [[0, 0, 1, 0x7dd3fc], [.1, .06, .7, 0xc4b5fd], [-.09, .05, .6, 0xf9a8d4]].slice(0, st >= 3 ? 3 : 1).forEach(([x, z, s, c]) => { const h = .26 * s * k; g.add(em(cil(.025 * s, .035 * s, h, 0xf8f1e4, 12), x, 0, z));
  const ch = new THREE.Mesh(new THREE.SphereGeometry(.1 * s * (.4 + .6 * k), 20, 12, 0, 6.29, 0, Math.PI / 2), matLuz(c)); ch.scale.y = .75; ch.position.set(x, h, z); ch.userData.luzNoite = .9; g.add(ch);
  for (let i = 0; i < 5; i++) { const a = i * 1.26; g.add(em(esfera(.012 * s, 0xffffff), x + Math.cos(a) * .055 * s, h + .055 * s * k, z + Math.sin(a) * .055 * s)); } }); return g; }
function aquatica(st, rnd, lotus) { const k = K(st), g = G(); const borda = new THREE.Mesh(new THREE.TorusGeometry(.3, .045, 10, 28), mat(0xd9d4cc)); borda.rotation.x = Math.PI / 2; borda.position.y = .04; g.add(borda);
  g.add(em(cil(.3, .3, .05, 0x5fb3c6, 28), 0, 0, 0)); const ag = cil(.29, .29, .01, new THREE.MeshStandardMaterial({ color: 0x9fdcea, roughness: .1, transparent: true, opacity: .8 }), 28); ag.position.y = .05; g.add(ag);
  const nP = Math.round(1 + 3 * k); for (let i = 0; i < nP; i++) { const r = (lotus ? .07 : .11) * (.5 + .5 * k), a = i * 2.2 + .5, d = i ? .14 : 0; const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .012, 24, 1, false, 0, lotus ? 5.8 : 6.283), mat(0x6fb653)); pad.position.set(Math.cos(a) * d, .062, Math.sin(a) * d); g.add(pad);
    if (!lotus && st >= 3) { const lip = new THREE.Mesh(new THREE.TorusGeometry(r, .012, 6, 24), mat(0x7a9a4a)); lip.rotation.x = Math.PI / 2; lip.position.copy(pad.position).add(new THREE.Vector3(0, .012, 0)); g.add(lip); } }
  if (st >= 4) { const fl = G(); const cor = lotus ? 0xf5a9c3 : 0xfdf2f6; const n = st === 5 ? 10 : 5; for (let i = 0; i < n; i++) { const f = folha(.075, .04, cor, -.6); f.rotation.y = i / n * 6.28; f.rotation.z = st === 5 ? -.9 : -1.3; fl.add(f); } fl.add(em(esfera(.022, 0xf6d44a, 1, .6, 1), 0, .01, 0)); fl.position.set(.02, .07, .02); g.add(fl); }
  return g; }
function arbustoFlor(st, rnd, corCorpo, extra) { const k = K(st), g = G(); for (let i = 0; i < 4; i++) { const b = bolha(.1 * (.4 + .6 * k), corCorpo[i % corCorpo.length], rnd, .06); b.position.set((i % 2 - .5) * .1 * k, .07 + (i > 1 ? .07 : 0) * k, (i > 1 ? 0 : (i - .5) * .08) * k); g.add(b); }
  if (st >= 4) extra(g, k); return g; }
function pinheiroGen(st, rnd, neve) { const k = K(st), g = G(cil(.035, .05, .2 * k + .05, 0x8a5a3c)); const n = Math.max(1, Math.round(4 * k)); for (let i = 0; i < n; i++) { const r = (.3 - i * .06) * (.5 + .5 * k), hh = .28 * (.5 + .5 * k), pts = [new THREE.Vector2(.001, 0)];
  for (let j = 0; j <= 12; j++) { const t = j / 12, bord = Math.min(1, t * 7); pts.push(new THREE.Vector2(Math.max(.001, r * (1 - Math.pow(t, .9)) * (.8 + .2 * bord)), t * hh - (1 - bord) * .03)); }
  const c = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), mat([0x5aa86a, 0x6bb878, 0x4f9a5f, 0x74c084][i % 4])); c.position.y = (.16 + i * .16) * (.5 + .5 * k); g.add(c);
  if (neve) { const nv = new THREE.Mesh(new THREE.LatheGeometry(pts.slice(5).map(p => new THREE.Vector2(p.x * 1.03, p.y + .005)), 22), mat(0xf6f9fc)); nv.position.copy(c.position); g.add(nv); } }
  if (st === 5 && !neve) pontinhos(g, .2, .35, 8, 0xc98a4a, .02, rnd); if (st === 5 && neve) g.add(em(esfera(.035, 0xf6d44a, 1, 1, 1), 0, (.16 + (n - 1) * .16) * (.5 + .5 * k) + .3, 0));
  return g; }
// ---- plantas dos ambientes especiais ----
const luz = (c, noite = .85, dia = .22) => { const m = matLuz(c); m.emissiveIntensity = dia; return m; };
const marcaLuz = (g, noite = .85, dia = .22) => { g.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex()) { o.userData.luzNoite = noite; o.userData.luzDia = dia; } }); return g; };
function trombeta(cor, garganta, n = 6, len = .075) { const g = G(); for (let i = 0; i < n; i++) { const pv = G(), f = folha(len, len * .42, cor, -.35); f.rotation.z = 1.05; pv.add(f); pv.rotation.y = i / n * 6.28; g.add(pv); }
  g.add(em(cil(.012, .026, .05, garganta, 10), 0, 0, 0)); for (let i = 0; i < 3; i++) g.add(em(esfera(.007, 0xf2b53a), Math.cos(i * 2.1) * .01, .06, Math.sin(i * 2.1) * .01)); return g; }
Object.assign(CAB, {
  aranha(c) { const g = G(); for (let i = 0; i < 6; i++) { const pv = G(), f = folha(.08, .016, c, -.9); f.rotation.z = .35; pv.add(f); pv.rotation.y = i / 6 * 6.28; g.add(pv);
    const a = i / 6 * 6.28 + .5; g.add(tubo([[0, 0, 0], [Math.cos(a) * .05, .05, Math.sin(a) * .05], [Math.cos(a) * .1, .09, Math.sin(a) * .1]], .0025, c, 8, 4)); g.add(em(esfera(.006, 0xf2c14a), Math.cos(a) * .1, .09, Math.sin(a) * .1)); } return g; },
  lirio(c) { const g = G(); [0, 2.1, 4.2].forEach(a => { const t = trombeta(c, 0xc9e08a, 6, .12); t.rotation.z = -1.1; const pv = G(t); pv.rotation.y = a; g.add(pv); }); return g; },
  amarilis(c) { const g = G(); [0, 1.57, 3.14, 4.71].forEach(a => { const t = trombeta(c, 0x7fb04a, 6, .11); t.rotation.z = -1.25; const pv = G(t); pv.rotation.y = a; g.add(pv); }); return g; },
  narciso(c) { const g = G(); g.scale.setScalar(1.35); for (let i = 0; i < 6; i++) { const p = esfera(.034, c, 1, .25, .62, 10), a = i / 6 * 6.28; p.position.set(Math.cos(a) * .035, 0, Math.sin(a) * .035); p.rotation.y = -a; g.add(p); }
    const copo = new THREE.Mesh(new THREE.CylinderGeometry(.03, .018, .045, 14, 1, true), mat(0xf2902a, { side: THREE.DoubleSide })); copo.position.y = .022; g.add(copo); g.add(new THREE.Mesh(new THREE.TorusGeometry(.03, .005, 6, 16), mat(0xf27a1f))).position.y = .045; g.children[g.children.length - 1].rotation.x = Math.PI / 2; g.rotation.x = -.9; return g; },
  jacinto(c) { const g = G(); for (let k = 0; k < 16; k++) { const a = k * 2.4, y = k * .014; const b = esfera(.02, k % 3 ? c : tom(c, .25).getHex(), 1, 1.15, 1, 8); b.position.set(Math.cos(a) * .026, y, Math.sin(a) * .026); g.add(b); } return g; },
  cinco(c) { const g = G(); for (let i = 0; i < 5; i++) { const p = esfera(.038, c, 1, .25, 1, 12), a = i / 5 * 6.28; p.position.set(Math.cos(a) * .036, 0, Math.sin(a) * .036); p.rotation.y = -a; p.rotation.z = .25; g.add(p); }
    for (let i = 0; i < 9; i++) { const a = i * .7; g.add(em(esfera(.006, 0xf2c14a), Math.cos(a) * .012, .012, Math.sin(a) * .012)); } g.add(em(esfera(.012, 0x9fc06a), 0, .008, 0)); g.rotation.x = -.6; return g; },
  lua(c) { const g = G(), m = luz(c); for (let a = 0; a < 2; a++) for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), a ? luz(0xe6f2ff) : m); p.scale.set(1, .22, .5); const ang = i / 6 * 6.28 + a * .52; p.position.set(Math.cos(ang) * (.05 - a * .015), a * .01, Math.sin(ang) * (.05 - a * .015)); p.rotation.y = -ang; p.rotation.z = .3 + a * .3; g.add(p); }
    g.add(em(new THREE.Mesh(new THREE.SphereGeometry(.016, 12, 8), luz(0xfff3a8)), 0, .018, 0)); g.rotation.x = -.5; return marcaLuz(g, 1.1, .35); },
});
function bolaAbobora(r, cor) { const g = G(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g.add(em(esfera(r, cor, .62, .82, .78, 14), Math.cos(a) * r * .5, r * .8, Math.sin(a) * r * .5)).children; }
  g.add(em(esfera(r * .7, cor, 1, .9, 1, 12), 0, r * .8, 0)); g.add(em(tubo([[0, 0, 0], [.004, r * .3, 0], [.02, r * .45, 0]], r * .13, 0x6b6a2a, 6, 6), 0, r * 1.45, 0)); return g; }
function aboboreira(st, rnd) { const k = K(st), g = G(), nf = Math.round(3 + 4 * k);
  for (let i = 0; i < nf; i++) { const pv = G(), h = .03 + rnd() * .05; pv.add(tubo([[0, 0, 0], [.05, h + .04, 0], [.1, h, 0]], .007, 0x5a8a3a, 8, 5)); const f = folha((.15 + .06 * k), .11, i % 2 ? 0x3f7f35 : 0x4f9440, .1, .25, .7); f.position.set(.1, h, 0); f.rotation.z = -.15; pv.add(f); pv.rotation.y = i / nf * 6.28 + rnd() * .3; g.add(pv); }
  if (st >= 3) g.add(tubo([[0, .02, 0], [.14, .04, .1], [.24, .02, .02], [.28, .06, -.06], [.24, .09, -.1]], .005, 0x6b8a3a, 24, 5));
  if (st === 4) { g.add(em(bolaAbobora(.05, 0x8fb04a), .02, 0, .06)); g.add(em(botao(0xf6b53a), -.08, .08, -.04)); }
  if (st === 5) { const a = bolaAbobora(.11, 0xf2731f); a.position.set(.02, 0, .08); g.add(a); const b = bolaAbobora(.06, 0xf59a2a); b.position.set(-.16, 0, -.02); b.rotation.y = 1; g.add(b); g.add(em(ao(.2, .3), .02, 0, .08)); }
  return g; }
function carnivora(st, rnd) { const k = K(st), g = G(), n = st >= 3 ? 5 : 3;
  for (let i = 0; i < 6; i++) { const f = folha(.12 * (.5 + .5 * k), .04, 0x5fae45, .2); f.rotation.y = i / 6 * 6.28; f.rotation.z = .3; g.add(f); }
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd() * .4, d = .07 + rnd() * .04, h = (.16 + rnd() * .1) * k, pv = G();
    pv.add(tubo([[0, 0, 0], [d * .5, h * .7, 0], [d, h, 0]], .007, 0x6fb64a, 10, 5));
    const s = (st >= 4 ? 1 : .6) * (.8 + rnd() * .3), arm = G(); [-1, 1].forEach(sd => { const lob = G(), ext = esfera(.05 * s, 0x7cc04a, 1, .28, .62, 14), int = esfera(.044 * s, st === 5 ? 0xd8233a : 0xb3c86a, 1, .2, .55, 14); int.position.y = .006 * s; lob.add(ext, int);
      for (let t = 0; t < 7; t++) { const u = (t / 6 - .5) * 1.7, dente = new THREE.Mesh(new THREE.ConeGeometry(.004 * s, .03 * s, 4), mat(0xd9e88a)); dente.position.set(Math.sin(u) * .05 * s, .01 * s, Math.cos(u) * .031 * s); dente.rotation.x = Math.PI / 2 * Math.sign(Math.cos(u)) * .0 ; dente.rotation.z = -Math.sin(u) * 1.2; lob.add(dente); }
      lob.children.forEach(c => c.position.z += .028 * s); lob.rotation.x = sd * (st === 5 ? .75 : .2) - Math.PI / 2 * 0; const p2 = G(lob); p2.rotation.x = sd > 0 ? 0 : Math.PI; p2.rotation.x += sd * (st === 5 ? -.9 : -1.35); arm.add(p2); });
    arm.position.set(d, h, 0); arm.rotation.z = -.5; pv.add(arm); pv.rotation.y = a; g.add(pv); }
  return g; }
function sinoFada(st, rnd) { const k = K(st), g = G(), n = st >= 3 ? 3 : 1, cs = [0xf0a8e8, 0xb9a8ff, 0x9fe0ff];
  for (let i = 0; i < 6; i++) { const f = folha(.16 * (.5 + .5 * k), .035, 0x4f9a6a, .4); f.rotation.y = i / 6 * 6.28 + .3; f.rotation.z = .5; g.add(f); }
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + .4, h = (.32 + rnd() * .1) * k, pts = [[0, 0, 0], [.02, h * .7, 0], [.1, h, 0], [.18, h * .88, 0]], pv = G(); pv.add(tubo(pts, .006, 0x5a9e6a, 16, 5));
    if (st >= 4) for (let b = 0; b < 4; b++) { const t = .35 + b * .2, x = .02 + t * .16, y = h * (.75 + .25 * Math.sin(t * 2.4)) - .025, sino = G(); const prof = [new THREE.Vector2(.001, 0), new THREE.Vector2(.012, .002), new THREE.Vector2(.016, -.018), new THREE.Vector2(.022, -.036), new THREE.Vector2(.026, -.04)];
      const c = new THREE.Mesh(new THREE.LatheGeometry(prof, 14), st === 5 ? luz(cs[(i + b) % 3]) : mat(0xc9e3b0, { side: THREE.DoubleSide })); c.material.side = THREE.DoubleSide; sino.add(c); if (st === 5) sino.add(em(esfera(.007, 0xfff3c4), 0, -.038, 0)); const e = .8 + b * .15; sino.scale.setScalar(st === 5 ? e * 1.2 : e * .7); sino.position.set(x, y, 0); pv.add(sino); }
    pv.rotation.y = a; g.add(pv); }
  return st === 5 ? marcaLuz(g, 1, .3) : g; }
function pinheirinhoNatal(st, rnd) { if (st < 5) { const g = pinheiroGen(st, rnd, false); if (st === 4) pontinhos(g, .16, .3, 7, 0xd8323a, .018, rnd); return g; } const g = P.pinheiroNatal(rnd); g.scale.setScalar(.9); return g; }
// catálogo: nome → construtor(st, rnd)
const PLANTAS = {
  'Girassol': (st, r) => { const g = florDeHaste('girassol', 0, 1, .72, st, r, VERDE, .08); g.children.forEach(c => { if (c.isGroup) c.scale.setScalar(1.5); }); return g; },
  'Rosa': (st, r) => florDeHaste('rosa', [0xe8415a, 0xf06478], 3, .42, st, r, 0x4f8f4a, .04),
  'Tulipa': (st, r) => florDeHaste('tulipa', [0xf25c6e, 0xb48cf0, 0xf6b53a], 3, .38, st, r, 0x6fb66a, .06),
  'Margarida': (st, r) => florDeHaste('margarida', 0, 5, .32, st, r),
  'Lavanda': (st, r) => florDeHaste('lavanda', 0xa58fdf, 7, .36, st, r, 0x8fae94, .02),
  'Papoula': (st, r) => florDeHaste('papoula', [0xe8483a, 0xf06a3a], 4, .34, st, r),
  'Hortênsia': (st, r) => arbustoFlor(st, r, PAL.escuro, (g, k) => { [[0, .2, 0], [-.1, .16, .06], [.1, .15, -.04]].forEach(([x, y, z], i) => { const c = st === 5 ? CAB.hortensia([0x8fb2f0, 0xc5a3ef, 0xf3a9cc][i]) : esfera(.06, 0x9fc58a, 1, .8, 1); c.scale.setScalar(.9); g.add(em(c, x, y, z)); }); }),
  'Dente-de-leão': (st, r) => florDeHaste(st === 5 ? 'dente' : 'margarida', 0, 3, .3, st, r, 0x7cc05a, .04),
  'Cacto': cactoSaguaro, 'Cacto-bola': cactoBola,
  'Suculenta': (st, r) => roseta(st, r, [0x8fc7a8, 0xa6d6bd, 0xbfe3cf]),
  'Babosa': (st, r) => roseta(st, r, [0x7fb08a, 0x8fbf98], true),
  'Ipê-amarelo': (st, r) => arvoreGen(st, r, { forma: 'chapeu', r: .44, h: .9, curva: .2, cores: PAL.verde, coresFlor: PAL.amarelo, botoes: 0xf9e07a, flores: 0xfff2a8 }),
  'Ipê-roxo': (st, r) => arvoreGen(st, r, { forma: 'chapeu', r: .44, h: .9, curva: .2, cores: PAL.verde, coresFlor: PAL.roxo, botoes: 0xe2b5ea, flores: 0xf3d1f6 }),
  'Laranjeira': (st, r) => arvoreGen(st, r, { forma: 'bola', cores: PAL.escuro, frutos: 0xf59a2a, botoes: 0xffffff, h: .6 }),
  'Macieira': (st, r) => arvoreGen(st, r, { cores: PAL.verde, frutos: 0xe0413a, botoes: 0xfbd3e0, h: .62 }),
  'Limoeiro': (st, r) => arvoreGen(st, r, { forma: 'bola', cores: PAL.lima, frutos: 0xd8e04a, botoes: 0xffffff, h: .55, tf: .032 }),
  'Jabuticabeira': (st, r) => { const g = arvoreGen(st, r, { forma: 'gota', cores: PAL.musgo, h: .62, curva: .05 }); if (st === 5) for (let i = 0; i < 26; i++) { const y = .05 + r() * .55, a = r() * 6.28; g.add(em(esfera(.022, 0x2a1838), Math.cos(a) * .065, y, Math.sin(a) * .065)); } return g; },
  'Carvalho': (st, r) => arvoreGen(st, r, { cores: [0x6aa84f, 0x5f9c47, 0x78b65a], r: .46, n: 6, h: .62, achata: .8, tronco: 0x8a5a3c, frutos: st === 5 ? 0xa0703a : 0, tf: .02 }),
  'Cerejeira': (st, r) => arvoreGen(st, r, { forma: 'camadas', r: .44, cores: PAL.verde, coresFlor: PAL.rosa, botoes: 0xfbd3e0, flores: 0xffe4ee, curva: .22, tronco: 0x6b4a3a }),
  'Bordo-japonês': (st, r) => arvoreGen(st, r, { cores: [0x9cc46a, 0x8fb85f, 0xa9cf74], coresFlor: PAL.vermelho, botoes: 0xf2a55c, curva: .26, r: .34, achata: .7, tronco: 0x6b4a3a }),
  'Coqueiro': (st, r) => palmeira(st, r, false), 'Bananeira': (st, r) => palmeira(st, r, true),
  'Costela-de-adão': costela,
  'Hibisco': (st, r) => arbustoFlor(st, r, PAL.escuro, (g, k) => { [[0, .2, .05], [-.09, .16, -.06], [.1, .15, -.02]].forEach(([x, y, z], i) => g.add(em(st === 5 ? CAB.hibisco([0xe8415a, 0xf2709a, 0xf58a5a][i]) : botao(0xf2709a), x, y, z))); }),
  'Ave-do-paraíso': (st, r) => { const g = G(), k = K(st); for (let i = 0; i < 5; i++) { const pv = G(); pv.add(tubo([[0, 0, 0], [0, .25 * k, 0]], .008, 0x4f8f4a, 4, 6)); const f = folha(.22 * (.4 + .6 * k), .07, 0x4f9a5f, .2); f.position.y = .25 * k; f.rotation.z = 1.2; pv.add(f); pv.rotation.y = i * 1.25; pv.rotation.z = .25; g.add(pv); }
    if (st >= 4) { g.add(tubo([[0, 0, 0], [.02, .4 * k, 0]], .009, 0x4f8f4a, 6, 6)); const c = CAB.ave(); if (st === 4) c.scale.setScalar(.6); c.position.set(.02, .4 * k, 0); g.add(c); } return g; },
  'Bambu': bambu, 'Bonsai': bonsai,
  'Pinheiro': (st, r) => pinheiroGen(st, r, false), 'Pinheiro-nevado': (st, r) => pinheiroGen(st, r, true),
  'Samambaia': samambaia, 'Cogumelo-mágico': cogMagico,
  'Lótus': (st, r) => aquatica(st, r, true), 'Vitória-régia': (st, r) => aquatica(st, r, false),
  'Azevinho': (st, r) => arbustoFlor(st, r, [0x2f6f3f, 0x3a7d48], (g, k) => { pontinhos(g, .13, .1, st === 5 ? 18 : 8, st === 5 ? 0xd8323a : 0xa9c48a, .018, r); }),
  'Bico-de-papagaio': (st, r) => arbustoFlor(st, r, PAL.escuro, (g, k) => { [[0, .2, 0], [-.1, .15, .05], [.1, .15, -.05]].forEach(([x, y, z]) => g.add(em(st === 5 ? CAB.bico(0xd8323a) : esfera(.04, 0x9fbf6a, 1, .6, 1), x, y, z))); }),
  'Abóbora': aboboreira, 'Planta-carnívora': carnivora,
  'Lírio-aranha': (st, r) => florDeHaste('aranha', [0xd8233a, 0xe8323a], 4, .38, st, r, 0x3f7f45, .02),
  'Pinheirinho-de-natal': pinheirinhoNatal,
  'Amarílis': (st, r) => florDeHaste('amarilis', [0xd8233a, 0xc81e3a], 2, .5, st, r, 0x4f9a4a, .05),
  'Rosa-de-natal': (st, r) => florDeHaste('cinco', [0xfbf7f2, 0xf6e3ea], 4, .26, st, r, 0x2f6f3f, .06),
  'Lírio-da-páscoa': (st, r) => florDeHaste('lirio', 0xfbf8ef, 2, .5, st, r, 0x5fa04a, .04),
  'Narciso': (st, r) => florDeHaste('narciso', [0xf9e04a, 0xfbf3c4], 4, .36, st, r, 0x6fb05a, .03),
  'Jacinto': (st, r) => florDeHaste('jacinto', [0xb48cf0, 0xf3a0c8, 0x8fb2f0], 3, .2, st, r, 0x5fae5a, .05),
  'Flor-lua': (st, r) => { const g = florDeHaste('lua', [0xbfe0ff, 0xe0d0ff], 3, .36, st, r, 0x3f7f6a, .045); return st === 5 ? marcaLuz(g, 1.1, .35) : g; },
  'Sino-de-fada': sinoFada,
};
function planta(nome, st, rnd, sede) {
  TINTA = sede ? .45 : 0; let g;
  try {
    if (st === 0) { g = G(em(esfera(.11, 0x7a5238, 1, .35, 1), 0, .01, 0), em(esfera(.03, 0xc9a06a, 1, .7, 1), 0, .05, 0), tubo([[0, .05, 0], [.01, .1, 0], [.04, .12, 0]], .007, 0x7cc05a, 8, 5)); }
    else if (st === 1) { g = G(em(esfera(.1, 0x7a5238, 1, .3, 1), 0, .0, 0), tubo([[0, 0, 0], [0, .12, 0]], .01, HASTE, 6, 6)); [-1, 1].forEach(s => { const f = folha(.09, .05, 0x7cc05a, -.2); f.position.y = .12; f.rotation.y = s > 0 ? 0 : Math.PI; f.rotation.z = .3; g.add(f); }); }
    else g = (PLANTAS[nome] || PLANTAS.Girassol)(st, rnd);
  } finally { TINTA = 0; }
  if (sede) { g.rotation.z = .12; g.scale.y = .92; }
  g.userData.planta = nome; return sombra(g);
}
/* ===== Animais: cada um tem um jeito de se mexer (tick) e reage ao toque ===== */
const OLHO_M = () => MATS.olhoV || (MATS.olhoV = new THREE.MeshStandardMaterial({ color: 0x1d1b22, roughness: .12, metalness: .1 }));
const olho = (x, y, z, r = .012) => { r *= 1.12; const o = em(esfera(r, OLHO_M(), 1, 1, 1, 12), x, y, z); o.userData.olho = 1; if (r >= .006) { o.add(em(esfera(r * .36, 0xffffff, 1, 1, 1, 8), r * .3 * Math.sign(x || 1), r * .38, r * .72)); o.add(em(esfera(r * .16, 0xffffff, 1, 1, 1, 6), -r * .28 * Math.sign(x || 1), -r * .3, r * .86)); } return o; };
// veludo: contorno de luz suave nos bichos (parece pelúcia)
const VEL = new Map();
function veludo(g) { g.traverse(x => { if (!x.isMesh || !x.material || x.userData.olho || x.material.isMeshBasicMaterial || x.material.userData.vel || x.material.transparent) return; let n = VEL.get(x.material);
  if (!n) { n = x.material.clone(); n.userData.vel = 1; n.customProgramCacheKey = () => 'vel'; n.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n { float fr = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); gl_FragColor.rgb += pow(fr, 2.6) * .16 * vec3(1., .96, .9); }'); }; VEL.set(x.material, n); }
  x.material = n; }); return g; }
const bochecha = (x, y, z, r = .012) => em(esfera(r, 0xf6a5b4, 1, .55, .35, 8), x, y, z);
const brilhoOlho = (x, y, z) => em(esfera(.004, 0xffffff, 1, 1, 1, 6), x, y, z);
const pata = (x, z, h, cor, r = .014) => { const p = cil(r, r * 1.1, h, cor, 8); p.geometry.translate(0, -h, 0); p.position.set(x, h, z); return p; }; // gira pelo quadril
// passeio: vira de frente para onde vai e só então anda; pernas em diagonal, cabeça e rabo mexem; toque = pulinho reto
function andarilho(g, o) { veludo(g);
  const rnd = rng(o.semente || 7), casa = new THREE.Vector2(o.x, o.z); let alvo = casa.clone(), parado = 1 + rnd() * 2, fase = 0, pulo = 0, vy = 0, yb = 0, sq = 0, olhar = 0, olharT = 0, olharEm = 0;
  g.rotation.order = 'YXZ';
  const U = g.userData, pernas = U.pernas || [], cab = U.cab, cauda = U.cauda, c0 = cab ? cab.rotation.clone() : null, r0 = cauda ? cauda.rotation.clone() : null;
  U.casa = casa; U.irPara = (x, z) => { casa.set(x, z); alvo.set(x, z); g.position.x = x; g.position.z = z; parado = 1; };
  // v206 · vida: cheirar plantas, encontrar outros bichos, balõezinhos e voz de vez em quando
  let corre = 1, cv = 20 + rnd() * 50, cheira = 0, bal = null, balT = 0, zz = 3 + rnd() * 3, cdEnc = 6 + rnd() * 8, verEnc = 1, alt = 0; const v3 = new THREE.Vector3();
  const voz = () => { try { if (window.somBicho && U.especie) window.somBicho(U.especie); } catch (e) {} };
  U.emote = tipo => { if (bal) g.remove(bal); if (!alt) { const b = new THREE.Box3().setFromObject(g), wy = g.getWorldPosition(v3).y, ws = g.getWorldScale(new THREE.Vector3()).y || 1; alt = Math.min(.45, (b.max.y - wy) / ws) + .07; }
    bal = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBalao(tipo), transparent: true, depthWrite: false })); bal.position.set(0, alt, 0); bal.scale.setScalar(.001); bal.renderOrder = 5; g.add(bal); balT = 0; };
  const atualizaBalao = dt => { if (!bal) return; balT += dt; const k = balT < .25 ? balT / .25 : 1, e = k < 1 ? 1 + Math.sin(k * Math.PI) * .25 : 1; bal.scale.setScalar(.11 * k * e); bal.position.y = alt + balT * .03; bal.material.opacity = balT > 1.6 ? Math.max(0, 1 - (balT - 1.6) / .4) : 1; if (balT > 2) { g.remove(bal); bal.material.dispose(); bal = null; } };
  U.toque = () => { if (yb > 0) return; vy = 2.3; sq = -.6; voz(); };
  U.pulinho = () => { if (yb > 0) return; vy = 1.5; sq = -.4; };
  let olhos = null, pisca = 1 + rnd() * 3, b0 = 0, bx = 0; const fr = rnd() * 6, fase4 = pernas.length === 4 ? [0, Math.PI, Math.PI, 0] : [0, Math.PI];
  const corpo = (s, quieto) => { if (!olhos) { olhos = []; g.traverse(x => { if (x.userData.olho) olhos.push(x); }); b0 = g.scale.y; bx = g.scale.x; }
    const resp = 1 + Math.sin(s * (quieto ? 2.2 : 4) + fr) * (quieto ? .025 : .012), q = 1 + sq * .28;
    g.scale.y = b0 * resp * q; g.scale.x = g.scale.z = bx * (1 - sq * .12); };
  U.tick = (s, dt) => {
    pisca -= dt; const fech = pisca < 0 && pisca > -.13; if (olhos) olhos.forEach(x => x.scale.y = fech ? .12 : 1); if (pisca < -.13) pisca = 1.5 + rnd() * 3.5;
    if (vy || yb > 0) { vy -= 9 * dt; yb = Math.max(0, yb + vy * dt); sq += (Math.min(.3, vy * .12) - sq) * Math.min(1, dt * 14); if (yb === 0) { vy = 0; sq = -.35; } }
    else sq *= Math.max(0, 1 - dt * 9);
    atualizaBalao(dt);
    if (o.noite && o.noite() && o.dorme) { g.position.y = yb; corpo(s, true); o.dorme(g, s, true); zz -= dt; if (zz < 0) { zz = 4 + rnd() * 4; U.emote('zzz'); } return; } else if (o.dorme) o.dorme(g, s, false);
    if ((cv -= dt) < 0) { cv = 45 + rnd() * 50; if (rnd() < .5) { voz(); U.emote('nota'); } }
    if (U.mundo && (verEnc -= dt) < 0) { verEnc = .8; cdEnc -= .8; if (cdEnc < 0) { const p0 = g.position, out = U.mundo.bichos().find(b => b !== g && b.userData.casa && Math.hypot(b.position.x - p0.x, b.position.z - p0.z) < .38);
      if (out) { cdEnc = 18 + rnd() * 14; const dx = out.position.x - p0.x, dz = out.position.z - p0.z; g.rotation.y = Math.atan2(dx, dz) + (o.lado ? Math.PI / 2 : 0); parado = 1.6; alvo.set(p0.x, p0.z); U.pulinho(); U.emote('coracao'); if (out.userData.pulinho) { out.userData.pulinho(); out.rotation.y = Math.atan2(-dx, -dz); } if (rnd() < .5) voz(); } } }
    const p = new THREE.Vector2(g.position.x, g.position.z), d = alvo.clone().sub(p); let andando = false, virando = false;
    if (parado > 0) { parado -= dt; if (o.parado) o.parado(g, s); pernas.forEach(l => l.rotation.x *= .8); fase = 0;
      if (parado <= 0) { cheira = 0; corre = 1; const M = U.mundo, h = rnd(), px = g.position.x, pz = g.position.z; let feito = false;
        if (M && h < .3) { const pi = M.ponto({ x: px, y: pz }, rnd, true); if (pi) { const dx = pi[0] - px, dz = pi[1] - pz, l = Math.hypot(dx, dz) || 1, f = Math.max(0, l - pi[2]) / l; alvo.set(px + dx * f, pz + dz * f); cheira = 1; feito = true; } }
        if (!feito && M && M.tam && h < .66) { const lim = M.tam / 2 - .45; for (let k = 0; k < 10 && !feito; k++) { const x = (rnd() * 2 - 1) * lim, z = (rnd() * 2 - 1) * lim; if (Math.hypot(x - px, z - pz) > .7 && M.livre(x, z)) { alvo.set(x, z); casa.set(x, z); feito = true; } } if (feito && rnd() < .22) corre = 2.1; }
        if (!feito && M && h < .78) { const os = M.bichos().filter(b => b !== g && b.userData.casa); if (os.length) { const b = os[Math.floor(rnd() * os.length)], a = rnd() * 6.28; alvo.set(b.position.x + Math.cos(a) * .3, b.position.z + Math.sin(a) * .3); feito = true; } }
        if (!feito) { const a = rnd() * 6.28, r = .2 + rnd() * o.raio; alvo.set(px + Math.cos(a) * r, pz + Math.sin(a) * r); }
        if (M && M.tam) { const lim = M.tam / 2 - .35; alvo.x = Math.max(-lim, Math.min(lim, alvo.x)); alvo.y = Math.max(-lim, Math.min(lim, alvo.y)); } } }
    else if (d.length() < .03) { corre = 1; parado = rnd() < .18 ? 5 + rnd() * 4 : (o.pausa || 2) * (.5 + rnd()); if (cheira === 1) { cheira = 2; parado = 2.2 + rnd() * 1.6; if (rnd() < .45) U.emote(rnd() < .6 ? 'flor' : 'nota'); } }
    else { const ang = Math.atan2(d.x, d.y) + (o.lado ? Math.PI / 2 : 0); let dif = ang - g.rotation.y; dif = Math.atan2(Math.sin(dif), Math.cos(dif));
      const vira = Math.sign(dif) * Math.min(Math.abs(dif), dt * (o.giro || 4.5)); g.rotation.y += vira;
      if (Math.abs(dif) > .3 && !o.lado) { virando = true; fase += dt * 9; pernas.forEach((l, i) => l.rotation.x = Math.sin(fase + fase4[i % fase4.length]) * .25); }
      else { andando = true; const v = o.vel * corre * dt * (o.pulo ? Math.max(.15, Math.abs(Math.sin(fase * .35))) * 1.6 : 1); d.normalize(); g.position.x += d.x * v; g.position.z += d.y * v;
        fase += dt * Math.max(.3, o.vel) * 24 * (corre > 1 ? 1.6 : 1); pernas.forEach((l, i) => l.rotation.x = Math.sin(fase + fase4[i % fase4.length]) * .55);
        if (o.pulo) pulo = Math.abs(Math.sin(fase * .35)) * o.pulo; if (o.anda) o.anda(g, s, fase); } }
    if (!andando && o.pulo) pulo *= .85;
    const bob = andando && !o.pulo && pernas.length ? Math.abs(Math.sin(fase)) * .008 : 0;
    g.position.y = yb + pulo + bob; g.rotation.x = o.pulo && andando ? -Math.cos(fase * .35) * Math.sign(Math.sin(fase * .35)) * .18 : yb > 0 ? -vy * .04 : g.rotation.x * .85;
    corpo(s, parado > 0);
    if (cab && cheira === 2 && parado > 0 && !U.cabLivre) { cab.rotation.x += (c0.x + .42 + Math.sin(s * 10) * .05 - cab.rotation.x) * Math.min(1, dt * 6); cab.rotation.y += (c0.y - cab.rotation.y) * Math.min(1, dt * 4); }
    else if (cab && !U.cabLivre) { olharT -= dt; if (olharT < 0) { olharEm = parado > 0 ? (rnd() - .5) * 1.4 : 0; olharT = 1 + rnd() * 2; } olhar += (olharEm - olhar) * Math.min(1, dt * 3);
      cab.rotation.y = c0.y + olhar; cab.rotation.x = c0.x + (andando ? Math.sin(fase * 2) * .07 : Math.sin(s * 1.3 + fr) * .04); cab.rotation.z = c0.z + (parado > 0 ? Math.sin(s * .7 + fr) * .08 : 0); }
    if (cauda && !U.caudaLivre) { const w = andando ? Math.sin(fase) * .35 : virando ? Math.sin(fase) * .2 : Math.sin(s * (U.abana || 2.5) + fr) * .25; cauda.rotation[U.caudaEixo || 'y'] = r0[U.caudaEixo || 'y'] + w; }
  };
  g.position.set(o.x, 0, o.z); return g;
}
const ANIMAIS = {
  coelho(o) { const b = 0xf7f3ee, g = G(em(bolha(.09, b, rng(2), .02), 0, .08, 0), em(esfera(.055, 0xffffff, 1, .9, .6), 0, .075, .05)), cauda = G(em(bolha(.032, 0xffffff, rng(4), .1), 0, 0, 0)); cauda.position.set(0, .09, -.09); g.add(cauda);
    const cab = G(em(esfera(.06, b), 0, 0, 0)), orelhas = [];
    [-1, 1].forEach(s => { const e = G(em(capsula(.018, .1, b), 0, .06, 0), em(capsula(.009, .07, 0xf6b5c5), 0, .06, .012)); e.position.set(s * .025, .04, -.01); e.rotation.z = s * .15; cab.add(e); orelhas.push(e);
      cab.add(olho(s * .03, .015, .05, .01)); cab.add(bochecha(s * .036, -.012, .046, .011)); cab.add(em(capsula(.002, .028, 0xd9cfc4), s * .03, -.012, .056)); cab.children[cab.children.length - 1].rotation.z = Math.PI / 2 + s * .25; });
    cab.add(em(esfera(.009, 0xf28aa5), 0, -.002, .058)); cab.position.set(0, .15, .07); g.add(cab);
    const pes = [[-1, -1, .034, .07], [1, -1, .034, .07], [-1, 1, .016, .03], [1, 1, .016, .03]].map(([x, z, r, l]) => { const p = G(em(esfera(r, b, .8, .55, l / r), 0, 0, l * .3)); p.position.set(x * .045, .012, z * .05); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.scale.setScalar(1.1);
    return andarilho(sombra(g), Object.assign({ vel: .7, raio: .9, pulo: .1, pausa: 2.5, anda: (g, s, f) => { const k = Math.sin(f * .35); pes.forEach((p, i) => p.rotation.x = (i < 2 ? -1 : 1) * Math.abs(k) * .6); orelhas.forEach(e => e.rotation.x = -Math.abs(k) * .35); },
      parado: (g, s) => { pes.forEach(p => p.rotation.x *= .8); orelhas.forEach((e, i) => e.rotation.x = Math.max(0, Math.sin(s * 1.7 + i * 2)) * .25); } }, o)); },
  gato(o) { const c = 0xf2a560, g = G(), corpo = capsula(.06, .14, c); corpo.rotation.x = Math.PI / 2; corpo.position.y = .09; g.add(corpo); g.add(em(esfera(.05, 0xfbeedd, .9, .8, 1.2), 0, .085, .05)); const cab = G(em(esfera(.065, c, 1.05, .95, 1), 0, 0, 0), em(esfera(.03, 0xfbeedd, 1.3, .8, .8), 0, -.02, .045));
    [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.ConeGeometry(.025, .05, 4), mat(c)); e.position.set(s * .035, .06, 0); e.rotation.z = -s * .2; cab.add(e); const ei = new THREE.Mesh(new THREE.ConeGeometry(.013, .03, 4), mat(0xf6b5c5)); ei.position.set(s * .035, .055, .008); ei.rotation.z = -s * .2; cab.add(ei);
      cab.add(olho(s * .025, .012, .056, .01)); cab.add(bochecha(s * .04, -.012, .05, .01));
      [-1, 1].forEach(k => { const b = cil(.0012, .0012, .06, 0xffffff, 4); b.rotation.z = -s * (Math.PI / 2 + k * .14); b.rotation.y = -s * .3; b.position.set(s * .028, -.014 + k * .005, .058); cab.add(b); }); });
    cab.add(em(esfera(.008, 0xf28aa5), 0, -.004, .066)); cab.position.set(0, .16, .1); g.add(cab); const cauda = tubo([[0, 0, 0], [0, .08, -.05], [.03, .16, -.04]], .016, c, 12, 8); const cv = G(cauda); cv.position.set(0, .09, -.13); g.add(cv);
    for (let i = 0; i < 3; i++) g.add(em(esfera(.02, 0xd9823a, 1, .4, 2), 0, .145, -.03 + i * .05));
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .035, z * .07, .06, c); p.add(em(esfera(.017, 0xfbeedd, 1, .6, 1.2), 0, -.06, .004)); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cv; g.userData.caudaEixo = 'z'; g.userData.abana = 1.6;
    return andarilho(sombra(g), Object.assign({ vel: .35, raio: .6, pausa: 5, dorme: (g, s, d) => { cab.position.y = d ? .1 : .16; if (d) cab.rotation.x = .4; } }, o)); },
  cachorro(o) { const c = 0xd7a26a, g = G(), corpo = capsula(.065, .16, c); corpo.rotation.x = Math.PI / 2; corpo.position.y = .12; g.add(corpo); g.add(em(esfera(.055, 0xf1d6b2, .9, .85, 1.1), 0, .11, .06));
    const cab = G(em(esfera(.07, c)), em(esfera(.035, 0xf1d6b2, 1.1, .8, 1.3), 0, -.015, .06), em(esfera(.014, 0x2a2420), 0, 0, .1), em(esfera(.04, 0x9a6a3a, .9, .5, .9), .025, .05, .02));
    const ling = em(esfera(.014, 0xf27a8a, 1, .3, 1.4), 0, -.042, .085); cab.add(ling);
    [-1, 1].forEach(s => { const e = esfera(.03, 0x9a6a3a, .6, 1.4, 1); e.position.set(s * .065, -.01, 0); e.rotation.z = s * .3; cab.add(e); cab.add(olho(s * .028, .02, .06, .011)); });
    cab.position.set(0, .21, .11); g.add(cab);
    const col = new THREE.Mesh(new THREE.TorusGeometry(.045, .009, 6, 18), mat(0xe8483a)); col.rotation.x = Math.PI / 2 - .5; col.position.set(0, .175, .09); g.add(col); g.add(em(cil(.012, .012, .004, 0xf6c63a, 10), 0, .145, .125)); g.children[g.children.length - 1].rotation.x = Math.PI / 2 - .3;
    const cauda = G(tubo([[0, 0, 0], [0, .05, -.04], [0, .1, -.03]], .013, c, 8, 6)); cauda.position.set(0, .14, -.14); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .04, z * .08, .09, c, .017); p.add(em(esfera(.02, 0xf1d6b2, 1, .6, 1.3), 0, -.09, .006)); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.userData.caudaEixo = 'z'; g.userData.abana = 14;
    return andarilho(sombra(g), Object.assign({ vel: .9, raio: 1, pausa: 2.5, parado: (g, s) => { ling.scale.y = 1 + Math.max(0, Math.sin(s * 9)) * .5; } }, o)); },
  ovelha(o) { const r = rng(5), g = G(); for (let i = 0; i < 9; i++) g.add(em(bolha(.055, 0xfbf8f2, r, .05, 2), (r() - .5) * .1, .14 + (r() - .5) * .06, (r() - .5) * .16));
    const cab = G(em(esfera(.045, 0x4a4248, 1, 1.1, 1.2)), em(bolha(.03, 0xfbf8f2, r, .05, 2), 0, .04, 0)); [-1, 1].forEach(s => { cab.add(em(esfera(.016, 0x4a4248, 1.8, .6, 1), s * .05, .01, 0)); cab.add(olho(s * .02, .015, .04, .007)); }); cab.position.set(0, .16, .12); g.add(cab); const rabo = G(em(bolha(.025, 0xfbf8f2, r, .05, 2), 0, 0, 0)); rabo.position.set(0, .16, -.1); g.add(rabo);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .04, z * .06, .1, 0x4a4248, .013); g.add(p); return p; }); g.userData.cauda = rabo; g.userData.abana = 6;
    return andarilho(sombra(g), Object.assign({ vel: .25, raio: .7, pausa: 4, parado: (g, s) => { cab.rotation.x += (.5 + Math.sin(s * 3) * .15 - cab.rotation.x) * .1; cab.position.y += (.12 - cab.position.y) * .1; }, anda: (g, s, f) => { cab.rotation.x += (Math.sin(f * 2) * .08 - cab.rotation.x) * .2; cab.position.y += (.16 - cab.position.y) * .2; } }, o)); },
  galinha(o) { const g = G(), mae = G(em(bolha(.07, 0xfbf8f2, rng(3), .03), 0, .1, 0), em(esfera(.04, 0xfbf8f2), 0, .17, .05), em(esfera(.016, 0xe8483a, .6, 1.2, 1.4), 0, .21, .05), em(new THREE.Mesh(new THREE.ConeGeometry(.012, .03, 6), mat(0xf2a03a)), 0, .17, .095), olho(.022, .18, .07, .007), olho(-.022, .18, .07, .007));
    mae.children[3].rotation.x = Math.PI / 2; mae.add(em(esfera(.04, 0xece6dc, 1, .8, 1.4), 0, .13, -.07)); [-1, 1].forEach(s => mae.add(pata(s * .025, 0, .05, 0xf2a03a, .007))); g.add(sombra(mae));
    const filhos = [0, 1, 2].map(i => { const f = G(em(esfera(.03, 0xf9e07a), 0, .035, 0), em(esfera(.02, 0xf9e07a), 0, .065, .02), em(new THREE.Mesh(new THREE.ConeGeometry(.006, .014, 5), mat(0xf2a03a)), 0, .065, .042), olho(.01, .07, .036, .004), olho(-.01, .07, .036, .004)); f.children[2].rotation.x = Math.PI / 2; g.add(sombra(f)); return f; });
    const w = andarilho(mae, Object.assign({ vel: .3, raio: .6, pausa: 2, parado: (m, s) => { m.children[1].position.y = .17 - Math.max(0, Math.sin(s * 6)) * .05; } }, o));
    const hist = []; const tm = w.userData.tick; mae.position.set(0, 0, 0); g.userData.tick = (s, dt) => { tm(s, dt); hist.unshift([mae.position.x, mae.position.z, mae.rotation.y]); if (hist.length > 90) hist.pop(); filhos.forEach((f, i) => { const h = hist[Math.min(hist.length - 1, 20 + i * 22)] || [o.x, o.z, 0]; f.position.set(h[0] + .05, Math.abs(Math.sin(s * 9 + i)) * .015, h[1] - .05); f.rotation.y = h[2]; }); };
    g.userData.toque = () => mae.userData.toque(); mae.position.set(o.x, 0, o.z); return g; },
  raposa(o) { const c = 0xe9824a, g = G(), corpo = capsula(.055, .15, c); corpo.rotation.x = Math.PI / 2; corpo.position.y = .12; g.add(corpo); g.add(em(esfera(.045, 0xfbf1e4, 1, 1, .8), 0, .11, .1));
    const cab = G(em(esfera(.06, c)), em(new THREE.Mesh(new THREE.ConeGeometry(.035, .08, 10), mat(0xfbf1e4)), 0, -.01, .07)); cab.children[1].rotation.x = Math.PI / 2; cab.add(em(esfera(.012, 0x2a2420), 0, -.01, .11));
    [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.ConeGeometry(.026, .07, 4), mat(c)); e.position.set(s * .035, .07, -.01); cab.add(e); cab.add(em(new THREE.Mesh(new THREE.ConeGeometry(.01, .025, 4), mat(0x2a2420)), s * .035, .1, -.01)); cab.add(olho(s * .025, .02, .05, .009)); }); cab.position.set(0, .2, .12); g.add(cab);
    const cauda = G(em(esfera(.05, c, .9, .9, 2.4), 0, 0, -.1), em(esfera(.03, 0xfbf1e4, 1, 1, 1.4), 0, .005, -.2)); cauda.position.set(0, .13, -.1); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .03, z * .07, .08, 0x5a3a2a, .012); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.userData.abana = 1.5;
    return andarilho(sombra(g), Object.assign({ vel: .5, raio: .8, pausa: 3 }, o)); },
  esquilo(o) { const c = 0xb27248, g = G(em(esfera(.05, c, 1, 1.3, 1), 0, .07, 0), em(esfera(.02, 0xf1d6b2, 1, 1.3, .6), 0, .07, .04)), cab = G(em(esfera(.04, c)));
    [-1, 1].forEach(s => { cab.add(em(esfera(.012, c, 1, 1.5, .6), s * .022, .04, -.01)); cab.add(olho(s * .018, .01, .035, .008)); cab.add(bochecha(s * .026, -.008, .03, .009)); g.add(em(esfera(.012, c, 1, .6, 1.6), s * .03, .012, .02)); }); cab.add(em(esfera(.008, 0x5a3a2a), 0, -.002, .041));
    cab.position.set(0, .14, .03); g.add(cab); const noz = em(esfera(.012, 0x9a5a38), 0, .1, .07); g.add(noz);
    const cvv = new THREE.CatmullRomCurve3([[0, 0, 0], [0, .08, -.06], [0, .17, -.03], [0, .21, .02]].map(q => new THREE.Vector3(...q))), cauda = G(), rq = rng(9); for (let i = 0; i <= 6; i++) { const t = i / 6, q = cvv.getPoint(t), r = .03 + Math.sin(t * Math.PI * .9) * .026; cauda.add(em(bolha(r, i > 5 ? tom(c, .16).getHex() : tom(c, (i % 2) * .05).getHex(), rq, .14, 2), q.x + (rq() - .5) * .012, q.y, q.z - .008)); } const cv = G(cauda); cv.position.set(0, .04, -.04); g.add(cv);
    g.userData.cab = cab; g.userData.cauda = cv; g.userData.caudaEixo = 'x'; g.userData.abana = 4;
    return andarilho(sombra(g), Object.assign({ vel: .8, raio: .9, pulo: .08, pausa: 1.6, parado: (g, s) => { noz.rotation.y = s * 3; } }, o)); },
  tartaruga(o) { const g = G(), casco = new THREE.Mesh(new THREE.SphereGeometry(.09, 20, 12, 0, 6.29, 0, Math.PI / 2), mat(0x5f9a4a)); casco.scale.y = .7; casco.position.y = .025; g.add(casco);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.add(em(esfera(.024, 0x8fbf6a, 1, .35, 1), Math.cos(a) * .05, .065, Math.sin(a) * .05)); } g.add(em(esfera(.026, 0x8fbf6a, 1, .4, 1), 0, .088, 0));
    const cab = G(em(esfera(.03, 0x9fcf7a)), olho(.015, .01, .022, .006), olho(-.015, .01, .022, .006)); cab.position.set(0, .04, .11); g.add(cab); g.userData.cab = cab;
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = em(esfera(.02, 0x9fcf7a, 1, .7, 1.2), x * .065, .015, z * .055); g.add(p); return p; });
    return andarilho(sombra(g), Object.assign({ vel: .08, raio: .5, pausa: 4, parado: (g, s) => { cab.position.z = .1 + Math.sin(s * .8) * .01; }, giro: 1.5 }, o)); },
  caranguejo(o) { const c = 0xe8584a, g = G(em(esfera(.06, c, 1.3, .55, 1), 0, .05, 0)); [-1, 1].forEach(s => { const garra = G(em(esfera(.025, c, 1.2, .8, 1)), em(esfera(.014, c, 1.4, .6, .8), .018 * s, .01, .012)); garra.position.set(s * .09, .07, .05); g.add(garra);
    g.add(em(cil(.004, .004, .05, c, 6), s * .02, .06, .03), em(esfera(.012, 0xffffff), s * .02, .115, .03), olho(s * .02, .118, .04, .006)); for (let i = 0; i < 3; i++) g.add(em(capsula(.007, .05, c), s * .08, .025, -.03 + i * .025)); });
    g.children.filter(x => x.geometry && x.geometry.type === 'CapsuleGeometry').forEach(x => x.rotation.z = (x.position.x > 0 ? -1 : 1) * 1.1);
    return andarilho(sombra(g), Object.assign({ vel: .3, raio: .6, pausa: 2, lado: true, anda: (g, s) => { g.rotation.z = Math.sin(s * 20) * .05; } }, o)); },
  pinguim(o) { const g = G(em(esfera(.07, 0x2b2f3a, 1, 1.4, 1), 0, .1, 0), em(esfera(.055, 0xffffff, 1, 1.3, .7), 0, .09, .03), em(esfera(.045, 0x2b2f3a), 0, .2, 0), em(new THREE.Mesh(new THREE.ConeGeometry(.013, .035, 8), mat(0xf2a03a)), 0, .195, .05), olho(.018, .21, .038, .007), olho(-.018, .21, .038, .007));
    g.children[3].rotation.x = Math.PI / 2; const asas = []; [-1, 1].forEach(s => { g.add(em(esfera(.02, 0xf2a03a, 1, .4, 1.6), s * .03, .006, .02)); const asa = esfera(.025, 0x2b2f3a, .4, 1.6, .9); asa.position.set(s * .07, .1, 0); asa.rotation.z = s * .3; g.add(asa); asas.push(asa); }); g.add(bochecha(.03, .19, .035, .008), bochecha(-.03, .19, .035, .008));
    return andarilho(sombra(g), Object.assign({ vel: .25, raio: .6, pausa: 2.5, anda: (g, s, f) => { g.rotation.z = Math.sin(f * .5) * .15; asas.forEach((a, i) => a.rotation.z = (i ? 1 : -1) * (.3 + Math.abs(Math.sin(f)) * .25)); }, parado: g => { g.rotation.z *= .9; } }, o)); },
  pato(o) { const b = 0xfbf8f2, g = G(em(bolha(.07, b, rng(9), .02), 0, .08, -.01), em(esfera(.04, b, 1, .7, 1.1), 0, .1, -.08)); g.children[1].rotation.x = -.6;
    const cab = G(em(esfera(.045, 0xfbf8f2)), em(esfera(.022, 0xf2a03a, 1.1, .35, 1.4), 0, -.012, .05)); [-1, 1].forEach(s => { cab.add(olho(s * .022, .012, .036, .008)); cab.add(bochecha(s * .03, -.004, .03, .008)); }); cab.position.set(0, .18, .06); g.add(cab);
    const asas = [-1, 1].map(s => { const a = G(em(esfera(.035, 0xece6dc, .4, .8, 1.3), 0, 0, -.02)); a.position.set(s * .065, .1, -.01); g.add(a); return a; });
    g.userData.pernas = [-1, 1].map(s => { const p = pata(s * .028, .0, .05, 0xf2a03a, .007); p.add(em(esfera(.022, 0xf2a03a, 1, .2, 1.3), 0, -.05, .015)); g.add(p); return p; }); g.userData.cab = cab;
    return andarilho(sombra(g), Object.assign({ vel: .3, raio: .6, pausa: 2.2, anda: (g, s, f) => { g.rotation.z = Math.sin(f * .5) * .12; }, parado: (g, s) => { g.rotation.z *= .9; asas.forEach((a, i) => a.rotation.z = (i ? -1 : 1) * Math.max(0, Math.sin(s * 3)) * .4); } }, o)); },
  porco(o) { const c = 0xf6b8b8, g = G(), corpo = capsula(.07, .11, c); corpo.rotation.x = Math.PI / 2; corpo.position.y = .11; g.add(corpo);
    const cab = G(em(esfera(.062, c)), em(cil(.028, .03, .025, 0xf29aa0, 14), 0, -.01, .052)); cab.children[1].rotation.x = Math.PI / 2; [-1, 1].forEach(s => { cab.add(em(esfera(.006, 0x7a3a40), s * .01, -.01, .079)); cab.add(olho(s * .026, .02, .052, .009)); cab.add(bochecha(s * .042, -.005, .04, .011));
      const e = new THREE.Mesh(new THREE.ConeGeometry(.022, .045, 3), mat(c)); e.position.set(s * .038, .055, .005); e.rotation.set(.6, 0, -s * .3); cab.add(e); }); cab.position.set(0, .15, .11); g.add(cab);
    const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 9; pts.push([Math.cos(a) * .015, i * .003, -Math.sin(a) * .015 - i * .002]); } const cauda = G(tubo(pts, .005, c, 28, 5)); cauda.position.set(0, .14, -.12); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .04, z * .06, .07, c, .018); p.add(em(cil(.017, .017, .012, 0x8a5a5a, 10), 0, -.07, 0)); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.userData.caudaEixo = 'z'; g.userData.abana = 5;
    return andarilho(sombra(g), Object.assign({ vel: .3, raio: .7, pausa: 3.5, parado: (g, s) => { cab.position.y = .15 - Math.max(0, Math.sin(s * 2.5)) * .02; } }, o)); },
  urso(o) { const c = 0xf6f4ee, g = G(), corpo = capsula(.09, .16, c); corpo.rotation.x = Math.PI / 2; corpo.position.y = .15; g.add(corpo); g.add(em(esfera(.075, c), 0, .17, -.1));
    const cab = G(em(esfera(.07, c, 1, .95, 1.05)), em(esfera(.035, c, 1, .8, 1.2), 0, -.015, .06), em(esfera(.014, 0x1d1b22, 1.2, .8, 1), 0, -.005, .1)); [-1, 1].forEach(s => { cab.add(em(esfera(.02, c, 1, 1, .6), s * .05, .055, -.01)); cab.add(olho(s * .03, .02, .058, .009)); cab.add(bochecha(s * .045, -.005, .05, .01)); });
    cab.position.set(0, .2, .15); g.add(cab); const cauda = G(em(esfera(.022, c), 0, 0, 0)); cauda.position.set(0, .17, -.17); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .055, z * .09, .1, c, .03); p.add(em(esfera(.033, c, 1, .55, 1.2), 0, -.1, .008)); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.userData.abana = 1.2; g.scale.setScalar(1.15);
    return andarilho(sombra(g), Object.assign({ vel: .28, raio: .8, pausa: 4, giro: 3 }, o)); },
  rena(o) { const c = 0x9a6a48, cl = 0xe9d6b8, g = G(), corpo = capsula(.05, .13, c); corpo.rotation.x = Math.PI / 2; corpo.position.y = .17; g.add(corpo); g.add(em(esfera(.04, cl, .9, .9, 1), 0, .155, .07));
    const pes = em(cil(.025, .03, .1, c, 10), 0, .19, .1); pes.rotation.x = .5; g.add(pes);
    const cab = G(em(esfera(.045, c, 1, .95, 1.2)), em(esfera(.028, cl, 1, .8, 1.2), 0, -.015, .04)); const nariz = em(esfera(.012, 0x2a2420), 0, -.01, .07); cab.add(nariz);
    [-1, 1].forEach(s => { cab.add(olho(s * .022, .012, .04, .008)); const e = esfera(.014, c, .6, 1.4, .5); e.position.set(s * .045, .02, -.01); e.rotation.z = -s * 1.1; cab.add(e);
      const ch = G(tubo([[0, 0, 0], [s * .02, .05, -.01], [s * .05, .09, -.02]], .006, 0xc8a878, 10, 5), em(tubo([[0, 0, 0], [s * .01, .03, .02]], .005, 0xc8a878, 6, 5), s * .02, .05, -.01), em(tubo([[0, 0, 0], [s * .01, .035, .015]], .005, 0xc8a878, 6, 5), s * .038, .075, -.018)); ch.position.set(s * .02, .04, -.01); cab.add(ch); });
    cab.position.set(0, .27, .13); g.add(cab); const cauda = G(em(esfera(.018, cl), 0, 0, 0)); cauda.position.set(0, .2, -.12); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .03, z * .065, .13, c, .011); p.add(em(cil(.012, .012, .015, 0x3a2a20, 8), 0, -.13, 0)); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.userData.caudaEixo = 'x'; g.userData.abana = 3; g.userData.nariz = nariz;
    return andarilho(sombra(g), Object.assign({ vel: .45, raio: .9, pausa: 3 }, o)); },
  lagarto(o) { const c = 0x6ab04a, g = G(), corpo = capsula(.03, .1, c); corpo.rotation.x = Math.PI / 2; corpo.scale.y = .7; corpo.position.y = .04; g.add(corpo);
    for (let i = 0; i < 5; i++) g.add(em(esfera(.009, 0xf2d24a, 1, .5, 1), 0, .062, -.05 + i * .025));
    const cab = G(em(esfera(.03, c, 1, .7, 1.3)), em(esfera(.006, 0xf28aa5, 1, .3, 1), 0, -.01, .04)); [-1, 1].forEach(s => { cab.add(em(esfera(.012, c), s * .02, .012, .008)); cab.add(olho(s * .022, .016, .012, .007)); }); cab.position.set(0, .045, .1); g.add(cab);
    const cauda = G(tubo([[0, 0, 0], [0, -.005, -.05], [.02, -.015, -.1], [0, -.02, -.15]], .015, c, 14, 7)); cauda.position.set(0, .04, -.07); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .035, z * .045, .035, c, .009); p.rotation.z = x * .5; g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.userData.abana = 3;
    return andarilho(sombra(g), Object.assign({ vel: .6, raio: .8, pausa: 3, giro: 7 }, o)); },
  coruja(o) { const c = 0xa8784e, g = G(em(bolha(.08, c, rng(6), .02), 0, .09, 0), em(esfera(.05, 0xe9d6b8, 1, 1.2, .6), 0, .08, .04)); const cab = G(em(esfera(.065, c)));
    const olhos = []; [-1, 1].forEach(s => { cab.add(em(esfera(.026, 0xffffff, 1, 1, .5), s * .028, .005, .05)); const pu = em(esfera(.013, 0x1d1b22, 1, 1, .5), s * .028, .005, .062); cab.add(pu); olhos.push(pu); const tufo = new THREE.Mesh(new THREE.ConeGeometry(.014, .04, 5), mat(c)); tufo.position.set(s * .04, .06, 0); tufo.rotation.z = -s * .4; cab.add(tufo); });
    const lu = matLuz(0xfde68a, 0xfbbf24); olhos.forEach(p => p.material = lu); lu.color.set(0x1d1b22); cab.add(em(new THREE.Mesh(new THREE.ConeGeometry(.01, .025, 5), mat(0xf2a03a)), 0, -.02, .06)); cab.children[cab.children.length - 1].rotation.x = Math.PI;
    cab.position.y = .19; g.add(cab); const poste = cil(.03, .035, .55, 0x8a5a3c); g.add(poste); g.children.slice(0, 3).forEach(x => x.position.y += .55); cab.position.y += 0; g.add(em(caixaRedonda(.2, .03, .06, .02, 0x8a5a3c), 0, .55, 0));
    let pis = 0; g.userData.tick = (s, dt) => { cab.rotation.y = Math.sin(s * .5) * 1.2 * (Math.sin(s * .13) > 0 ? 1 : .2); pis -= dt; if (pis < -3.5) pis = .12; cab.scale.y = pis > 0 ? .85 : 1; };
    g.userData.toque = () => { let t = 0; const f = () => { t += .05; cab.rotation.y = t * 12; if (t < 1) requestAnimationFrame(f); }; f(); };
    g.userData.olhos = lu; g.position.set(o.x, 0, o.z); return sombra(g); },
  // voadores
  borboletas(o) { const g = G(), cores = [[0xf5a9c3, 0xb9a3ea], [0x8fc7f0, 0xf9e07a], [0xf2a55c, 0xf6d44a]];
    const bs = cores.map(([a, b], i) => { const bb = G(), asas = [-1, 1].map(s => { const pv = G(em(esfera(.045, a, 1, .15, .8, 12), s * .042, 0, .01), em(esfera(.03, b, 1, .15, .8, 10), s * .03, 0, -.04)); bb.add(pv); return pv; }); const corpo = capsula(.008, .05, 0x3a2e2a); corpo.rotation.x = Math.PI / 2; bb.add(corpo); bb.userData.asas = asas; bb.userData.f = i * 2.1; g.add(bb); return bb; });
    g.userData.tick = s => bs.forEach((b, i) => { const t = s * .45 + b.userData.f; b.position.set(o.x + Math.sin(t) * 1.3 + Math.sin(t * 2.3) * .3, .55 + Math.sin(t * 1.7) * .25, o.z + Math.cos(t * .8) * 1.2); b.rotation.y = Math.atan2(Math.cos(t), -Math.sin(t * .8) * .8); const fl = Math.sin(s * 18 + i) * .9; b.userData.asas[0].rotation.z = fl; b.userData.asas[1].rotation.z = -fl; });
    g.userData.toque = () => bs.forEach(b => b.userData.f += 1.2); return sombra(g, true, false); },
  passaros(o) { const g = G(), cores = [0x6fa8e8, 0xe8604a]; const ps = cores.map((c, i) => { const p = G(em(bolha(.05, c, rng(i + 3), .02), 0, 0, 0), em(esfera(.035, c), 0, .03, .05), em(esfera(.035, 0xfbf1e4, 1, .7, 1), 0, -.015, .015), em(new THREE.Mesh(new THREE.ConeGeometry(.01, .03, 5), mat(0xf2a03a)), 0, .03, .09), olho(.017, .04, .075, .006), olho(-.017, .04, .075, .006));
      p.children[3].rotation.x = Math.PI / 2; p.add(em(esfera(.025, c, .5, .2, 1.5), 0, .01, -.07)); p.userData.asas = [-1, 1].map(s => { const a = G(em(esfera(.04, c, 1.3, .2, .8), s * .04, 0, 0)); a.position.x = s * .02; p.add(a); return a; }); p.userData.f = i * 3; g.add(p); return p; });
    const rb = rng(o.semente || 21), ar = () => new THREE.Vector3((rb() * 2 - 1) * 1.9, 1.15 + rb() * 1, (rb() * 2 - 1) * 1.9), chao = () => new THREE.Vector3((rb() * 2 - 1) * 1.5, .03, (rb() * 2 - 1) * 1.5);
    ps.forEach((p, i) => { const U = p.userData; U.st = 'voa'; U.pos = ar(); U.vel = new THREE.Vector3(); U.alvo = ar(); U.t = 0; U.pulo = 0; U.yaw = 0; });
    g.userData.tick = (s, dt) => { dt = Math.min(dt || .016, .05); const cx = -g.position.x, cz = -g.position.z;
      ps.forEach((p, i) => { const U = p.userData, alvoW = U.alvo.clone().add(new THREE.Vector3(cx, 0, cz)), d = alvoW.clone().sub(U.pos), dist = d.length();
        if (U.st === 'chao') { U.t -= dt; U.pulo -= dt; p.rotation.x = Math.max(0, Math.sin(s * 9 + i)) * .5 * (Math.sin(s * 1.7 + i) > .2 ? 1 : 0); U.asas[0].rotation.z = .35; U.asas[1].rotation.z = -.35;
          if (U.pulo < 0) { U.pulo = .5 + rb() * .9; const a = rb() * 6.28; U.pos.x += Math.cos(a) * .06; U.pos.z += Math.sin(a) * .06; U.yaw = Math.atan2(Math.cos(a), Math.sin(a)); }
          const hop = Math.max(0, Math.sin((U.pulo % .5) / .5 * Math.PI)) * .03; p.position.set(U.pos.x, .03 + hop, U.pos.z); p.rotation.y = U.yaw; p.rotation.z = 0;
          if (U.t < 0) { U.st = 'voa'; U.alvo = ar(); U.vel.set(0, .9, 0); } return; }
        const vmax = U.st === 'desce' ? Math.max(.25, Math.min(.8, dist * .9)) : .95, quer = d.normalize().multiplyScalar(vmax), y0 = U.yaw;
        U.vel.lerp(quer, Math.min(1, dt * (U.st === 'desce' ? 3 : 1.8))); U.pos.addScaledVector(U.vel, dt);
        if (Math.hypot(U.vel.x, U.vel.z) > .05) U.yaw = Math.atan2(U.vel.x, U.vel.z); let dy = U.yaw - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        p.position.copy(U.pos); p.rotation.y = U.yaw; p.rotation.z += (-dy / Math.max(dt, .001) * .12 - p.rotation.z) * Math.min(1, dt * 4); p.rotation.x = -U.vel.y * .4;
        const plana = U.st === 'voa' && U.vel.y < -.05 && Math.sin(s * .7 + i * 2) > .3, fl = plana ? .25 + Math.sin(s * 2) * .05 : Math.sin(s * 14 + i) * .8; U.asas[0].rotation.z = fl; U.asas[1].rotation.z = -fl;
        if (U.st === 'desce' && dist < .06) { U.st = 'chao'; U.t = 3 + rb() * 5; U.pulo = .4; U.vel.set(0, 0, 0); U.pos.y = .03; }
        else if (U.st === 'voa' && dist < .3) { if (rb() < .35) { U.st = 'desce'; U.alvo = chao(); } else U.alvo = ar(); } }); };
    return sombra(g, true, false); },
  abelhas(o) { const g = G(), bs = [0, 1, 2].map(i => { const b = G(em(esfera(.025, 0xf6d44a, 1, .9, 1.4)), em(esfera(.026, 0x2a2420, 1.02, .5, .3), 0, 0, -.005), em(esfera(.026, 0x2a2420, 1.02, .5, .3), 0, 0, .02)); const asas = [-1, 1].map(s => { const a = em(esfera(.02, new THREE.MeshStandardMaterial({ color: 0xeaf4ff, transparent: true, opacity: .7 }), 1, .15, .7), s * .02, .025, 0); b.add(a); return a; }); b.userData.asas = asas; g.add(b); return b; });
    g.userData.tick = s => bs.forEach((b, i) => { const t = s * 1.1 + i * 2; b.position.set(o.x + Math.sin(t) * .5 + Math.sin(t * 5) * .05, .4 + Math.sin(t * 3) * .08, o.z + Math.cos(t * 1.3) * .5); b.rotation.y = t; b.userData.asas.forEach((a, k) => a.rotation.z = Math.sin(s * 60) * .6 * (k ? 1 : -1)); });
    return sombra(g, true, false); },
  peixes(o) { const g = G(), cs = [[0xf28a3a, 0xffffff], [0xffffff, 0xe8483a], [0xf6c63a, 0xf28a3a]]; const ps = cs.map(([a, b], i) => { const p = G(em(esfera(.035, a, .7, .6, 1.6)), em(esfera(.02, b, .8, .7, 1), 0, .012, .01)); const cauda = em(esfera(.025, a, .2, .7, 1), 0, 0, -.07); p.add(cauda); p.userData.c = cauda; g.add(p); return p; });
    const an = aneisAgua(g, 9, 0xffffff, .5), rs = respingos(g, 12), prox = ps.map((_, i) => .4 + i * .5); let pula = -1, pt = 0, prxPulo = 3 + Math.random() * 3;
    g.userData.tick = (s, dt = .016) => { ps.forEach((p, i) => { const t = s * .5 + i * 2.1, r = .35 + i * .08, x = o.x + Math.cos(t) * r, z = o.z + Math.sin(t) * r * .6; p.position.set(x, .012, z); p.rotation.y = -t; p.rotation.z = 0; p.userData.c.rotation.y = Math.sin(s * 8 + i) * .5;
        if (i === pula) { pt += dt; const k = pt / .7; p.position.y = .012 + Math.sin(Math.min(1, k) * Math.PI) * .22; p.rotation.z = (k - .5) * 2.2; if (k >= 1) { an.solta(x, .04, z, .14, 1.2); rs.solta(x, .04, z, 6); pula = -1; } }
        prox[i] -= dt; if (prox[i] < 0 && i !== pula) { prox[i] = .9 + Math.random() * .8; an.solta(x, .038, z, .07 + Math.random() * .04, 1.6); } });
      prxPulo -= dt; if (prxPulo < 0 && pula < 0) { pula = Math.floor(Math.random() * ps.length); pt = 0; prxPulo = 4 + Math.random() * 4; const p = ps[pula]; an.solta(p.position.x, .04, p.position.z, .12, 1); rs.solta(p.position.x, .04, p.position.z, 5, .8); }
      an.tick(dt); rs.tick(dt); }; return g; },
  sapo(o) { const c = 0x7cc05a, g = G(em(bolha(.06, c, rng(8), .03), 0, .05, 0), em(esfera(.045, 0xd9ecb0, 1, .7, .8), 0, .03, .03)); [-1, 1].forEach(s => { g.add(em(esfera(.022, c), s * .03, .1, .02), em(esfera(.016, 0xffffff), s * .03, .11, .03), olho(s * .03, .112, .043, .008), em(esfera(.025, c, 1, .6, 1.6), s * .055, .02, -.01)); });
    const papo = em(esfera(.025, 0xe9f5c8), 0, .04, .05); g.add(papo); const w = andarilho(sombra(g), Object.assign({ vel: .6, raio: .4, pulo: .14, pausa: 4, parado: (g, s) => { papo.scale.setScalar(1 + Math.max(0, Math.sin(s * 5)) * .5); } }, o)); return w; },
};

/* cores de cada bicho: 0 = a original; as outras trocam cada cor da original pela nova */
// v206 · balõezinhos dos bichos (coração, nota, flor, zzz) desenhados no canvas
let TXB = {};
function texBalao(tipo) { if (TXB[tipo]) return TXB[tipo]; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,.94)'; x.shadowColor = 'rgba(40,30,20,.25)'; x.shadowBlur = 6; x.shadowOffsetY = 2; x.beginPath(); x.arc(48, 44, 34, 0, 6.29); x.fill(); x.beginPath(); x.moveTo(40, 74); x.lineTo(48, 90); x.lineTo(57, 73); x.fill(); x.shadowColor = 'transparent';
  if (tipo === 'coracao') { x.fillStyle = '#f472b6'; x.beginPath(); x.moveTo(48, 62); x.bezierCurveTo(22, 46, 30, 22, 48, 34); x.bezierCurveTo(66, 22, 74, 46, 48, 62); x.fill(); }
  else if (tipo === 'flor') { x.fillStyle = '#f9a8d4'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; x.beginPath(); x.arc(48 + Math.cos(a) * 11, 44 + Math.sin(a) * 11, 9, 0, 6.29); x.fill(); } x.fillStyle = '#facc15'; x.beginPath(); x.arc(48, 44, 7, 0, 6.29); x.fill(); }
  else { x.fillStyle = tipo === 'zzz' ? '#6366f1' : '#8b5cf6'; x.font = '800 38px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tipo === 'zzz' ? 'z z' : '♪', 48, 45); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (TXB[tipo] = t); }
Object.keys(ANIMAIS).forEach(id => { const f = ANIMAIS[id]; ANIMAIS[id] = o => { const g = f(o); g.userData.especie = id; g.traverse(x => { if (x.userData.casa) x.userData.especie = id; }); return g; }; }); // cada bicho sabe quem é (para a voz)
const ANI_CORES = {
  coelho: [{}, { 0xf7f3ee: 0xb08a68 }, { 0xf7f3ee: 0x9a9aa4 }, { 0xf7f3ee: 0x4a4246 }, { 0xf7f3ee: 0xe8d2b0 }],
  gato: [{}, { 0xf2a560: 0x9aa0aa, 0xd9823a: 0x6b707a, 0xfbeedd: 0xf4f4f4 }, { 0xf2a560: 0x2f2d34, 0xd9823a: 0x222026, 0xfbeedd: 0x3a3840 }, { 0xf2a560: 0xf7f3ee, 0xd9823a: 0xe0d6c8 }, { 0xf2a560: 0xd9c3a0, 0xd9823a: 0x7a5a42 }],
  cachorro: [{}, { 0xd7a26a: 0xf4efe8, 0x9a6a3a: 0xc9a27a, 0xf1d6b2: 0xffffff }, { 0xd7a26a: 0x3a3230, 0x9a6a3a: 0x2a2220, 0xf1d6b2: 0xc9a27a }, { 0xd7a26a: 0x8a5a3a, 0x9a6a3a: 0x5a3a2a, 0xf1d6b2: 0xe8c8a0 }, { 0xd7a26a: 0xb8b8c0, 0x9a6a3a: 0x6a6a72, 0xf1d6b2: 0xf2f2f2 }],
  ovelha: [{}, { 0xfbf8f2: 0x4a4246, 0x4a4248: 0x1f1b1e }, { 0xfbf8f2: 0xe8d8c0, 0x4a4248: 0x6a5040 }, { 0xfbf8f2: 0xf6cfe0 }],
  galinha: [{}, { 0xfbf8f2: 0xc0743e, 0xece6dc: 0x9a5a2e }, { 0xfbf8f2: 0x3a3840, 0xece6dc: 0x2a2830 }],
  raposa: [{}, { 0xe9824a: 0xf4f6f8, 0xfbf1e4: 0xffffff, 0x5a3a2a: 0xb8bcc4 }, { 0xe9824a: 0x6a6a78, 0xfbf1e4: 0xe8e8ee, 0x5a3a2a: 0x2a2a32 }],
  esquilo: [{}, { 0xb27248: 0x8a8a94, 0xf1d6b2: 0xececf0 }, { 0xb27248: 0xc8582a, 0xf1d6b2: 0xf6d8b8 }],
  tartaruga: [{}, { 0x5f9a4a: 0x9a6a3a, 0x8fbf6a: 0xc89a5a }, { 0x5f9a4a: 0x3a7a8a, 0x8fbf6a: 0x6ab0b8 }],
  caranguejo: [{}, { 0xe8584a: 0xf2863a }, { 0xe8584a: 0x4a7ae0 }],
  pinguim: [{}, { 0x2b2f3a: 0x3a5a8a }, { 0x2b2f3a: 0x5a5a64, 0xf2a03a: 0xe8c84a }],
  coruja: [{}, { 0xa8784e: 0xeeeef2, 0xe9d6b8: 0xffffff }, { 0xa8784e: 0x6a5a4a, 0xe9d6b8: 0xc8b89a }],
  sapo: [{}, { 0x7cc05a: 0x4a9ae0, 0xd9ecb0: 0xc8e4f8, 0xe9f5c8: 0xdcefff }, { 0x7cc05a: 0xe8483a, 0xd9ecb0: 0xf8c8b8, 0xe9f5c8: 0xffe0d8 }, { 0x7cc05a: 0xf2c83a, 0xd9ecb0: 0xf8ecb0, 0xe9f5c8: 0xfff6d0 }],
  pato: [{}, { 0xfbf8f2: 0x8a7462, 0xece6dc: 0x6a5848 }, { 0xfbf8f2: 0xf9e07a, 0xece6dc: 0xf2cf5a }],
  porco: [{}, { 0xf6b8b8: 0x4a4246, 0xf29aa0: 0x6a5a5e }, { 0xf6b8b8: 0xc8987a, 0xf29aa0: 0xb07a62 }],
  urso: [{}, { 0xf6f4ee: 0xeadcc0 }],
  rena: [{}, { 0x9a6a48: 0xc89a6a, 0xe9d6b8: 0xfbf3e4 }, { 0x9a6a48: 0xeee8e0, 0xe9d6b8: 0xffffff, 0xc8a878: 0x9a7a5a }, { nariz: 1 }],
  lagarto: [{}, { 0x6ab04a: 0xd8a84a, 0xf2d24a: 0xb8582a }, { 0x6ab04a: 0x4a8ab0, 0xf2d24a: 0xf2864a }],
};
const nCoresBicho = id => (ANI_CORES[id] || [{}]).length;
function pintaBicho(o, id, n) { const l = ANI_CORES[id]; n = +n || 0; if (!l || !n) return o; const m = l[n % l.length], cache = new Map();
  if (m.nariz && o.userData.nariz) { const lz = matLuz(0xe8483a, 0xff3a2a); lz.emissiveIntensity = .5; o.userData.nariz.material = lz; o.userData.nariz.userData.luzNoite = 3; o.userData.nariz.userData.luzDia = .5; }
  o.traverse(x => { if (!x.isMesh || !x.material || !x.material.color || x.userData.olho) return; const h = x.material.color.getHex(); if (m[h] === undefined) return; let nm = cache.get(x.material); if (!nm) { nm = x.material.clone(); nm.color.setHex(m[h]); nm.onBeforeCompile = x.material.onBeforeCompile; nm.customProgramCacheKey = x.material.customProgramCacheKey; cache.set(x.material, nm); } x.material = nm; }); return o; }
/* ===== Enfeites e peças do cenário ===== */
const P = {
  arvore(rnd, tipo = 'verde', esc = 1, forma = 'nuvem') { const g = G(), cores = PAL[tipo] || PAL.verde, h = ({ coluna: .32, chapeu: .95, camadas: .55, chorao: .85, gota: .3, bola: .7, facetada: .55 }[forma] || .6) + rnd() * .2;
    const t = tronco(h, forma === 'chapeu' ? .05 : .06, tipo === 'neve' ? 0x7a5a4a : forma === 'chorao' ? 0x7a5a44 : 0x9a6a48, forma === 'chapeu' ? .22 : .14, rnd); g.add(t); const topo = t.userData.topo; let c;
    if (forma !== 'nuvem') c = G(em(copaForma(forma, forma === 'chapeu' ? .4 : forma === 'coluna' ? .38 : .36, cores, rnd), 0, forma === 'chapeu' ? .04 : .2, 0));
    else { c = G(em(copaNuvem(.36, cores, rnd, 16), 0, .26, 0)); const n = 2 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(); c.add(em(copaNuvem(.2 + rnd() * .06, [cores[1 + i % 2], cores[0], cores[2]], rnd, 9), Math.cos(a) * .27, .1 + rnd() * .2, Math.sin(a) * .27)); } }
    c.position.set(topo.x, topo.y, topo.z); g.add(vento(c, .03)); g.add(ao(.5)); g.scale.setScalar(esc); return sombra(g); },
  pinheiro(rnd, cor = 0x5aa86a, esc = 1, neve) { const g = G(cil(.05, .07, .28, 0x8a5a3c)); const camadas = 3 + Math.floor(rnd() * 2);
    for (let i = 0; i < camadas; i++) { const r = .38 - i * .075, hh = .36, pts = [new THREE.Vector2(.001, 0)];
      for (let k = 0; k <= 12; k++) { const t = k / 12, bord = Math.min(1, t * 7); pts.push(new THREE.Vector2(Math.max(.001, r * (1 - Math.pow(t, .9)) * (.8 + .2 * bord)), t * hh - (1 - bord) * .03)); }
      const lg = new THREE.LatheGeometry(pts, 48), lp = lg.attributes.position; for (let k = 0; k < lp.count; k++) { const x = lp.getX(k), z = lp.getZ(k), y = lp.getY(k), a = Math.atan2(z, x), w = Math.max(0, 1 - (y + .03) / (hh * .5)), m = 1 + Math.cos(a * 9 + i) * .09 * w; lp.setX(k, x * m); lp.setZ(k, z * m); lp.setY(k, y - (1 - Math.cos(a * 9 + i)) * .025 * w); } lg.computeVertexNormals();
      const c = new THREE.Mesh(lg, mat(neve ? (cor ? [cor, cor + 0x060606, cor - 0x050505][i % 3] : [0x3f7f5f, 0x4a8a68, 0x37724f][i % 3]) : [cor, 0x3f9a62, 0x2f8a55, 0x47a46a][i % 4])); c.position.y = .22 + i * .2; g.add(c);
      if (neve) { const nv = new THREE.Mesh(new THREE.LatheGeometry(pts.slice(6).map(p => new THREE.Vector2(p.x * 1.04, p.y + .006)), 24), mat(0xf7fafc)); nv.position.y = c.position.y; g.add(nv); } }
    g.add(ao(.4)); g.scale.setScalar(esc); return sombra(vento(g, .012, .9)); },
  arbusto(rnd, cor = PAL.verde) { const g = G(moita(.17 + rnd() * .06, cor[Math.floor(rnd() * 3)], rnd)); g.add(ao(.34)); return sombra(g); },
  tufo(rnd, cor) { const t = touceira(rnd, .8 + rnd() * .5, cor ? [cor, tom(cor, .1).getHex(), tom(cor, -.1).getHex()] : undefined); return sombra(G(t), false, true); },
  florzinha(rnd, cor) { const h = .07 + rnd() * .03, g = G(tubo([[0, 0, 0], [(rnd() - .5) * .012, h * .5, 0], [0, h, 0]], .005, HASTE, 6, 5)), n = 5 + (rnd() < .4 ? 1 : 0), cab = G(), inc = (rnd() - .5) * .5;
    for (let i = 0; i < n; i++) { const a = i / n * 6.28, p = esfera(.013, cor, 1.5, .32, .8, 10); p.position.set(Math.cos(a) * .017, 0, Math.sin(a) * .017); p.rotation.y = -a; p.rotation.z = .22; cab.add(p); }
    cab.add(em(esfera(.008, 0xf6c43a, 1, .7, 1, 8), 0, .004, 0)); cab.position.y = h; cab.rotation.set(inc, 0, inc * .6); g.add(cab);
    [-1, 1].forEach(sd => { const f = folha(.035, .012, VERDE, .25); f.position.y = .012 + rnd() * .015; f.rotation.set(0, sd > 0 ? rnd() : Math.PI + rnd(), .5); g.add(f); }); return g; },
  pedra(rnd, s = 1, comGrama = true, cores) { const g = G(), w = (.12 + rnd() * .06) * s, h = (.1 + rnd() * .12) * s, d = (.1 + rnd() * .05) * s; cores = cores || [0xeceaf0, 0xe4e1ea, 0xf0eef2];
    const p = rocha(rnd, w, h, d, cores[Math.floor(rnd() * cores.length)]); p.rotation.y = rnd() * 3; g.add(p);
    if (rnd() > .5) { const p2 = rocha(rnd, w * .55, h * .5, d * .6, cores[0]); p2.position.set(w * .9, 0, d * .5); g.add(p2); }
    if (comGrama) for (let i = 0; i < 1 + Math.floor(rnd() * 2); i++) { const t = touceira(rnd, .8 + rnd() * .5); t.position.set((rnd() - .3) * w * 1.6, 0, d * (.6 + rnd() * .4) * (rnd() > .5 ? 1 : -1)); g.add(t); } g.add(ao(Math.max(w, d) * 1.6, .3)); return sombra(g); },
  betula(rnd, cor = PAL.laranja, esc = 1) { esc *= 1.25; const g = G(), h = .9 + rnd() * .3, tr = cil(.04, .05, h, 0xf4f1ea, 12); g.add(tr); for (let i = 0; i < 7; i++) { const m = caixaRedonda(.03 + rnd() * .03, .012, .02, .006, 0x2b2626, .003); const a = rnd() * 6.28; m.position.set(Math.cos(a) * .045, .1 + rnd() * h * .8, Math.sin(a) * .045); m.rotation.y = -a; g.add(m); }
    [[0, h + .1, 0, .27], [.16, h - .14, .05, .19], [-.14, h - .28, -.04, .17]].forEach(([x, y, z, r]) => { if (x) g.add(tubo([[0, y - .12, 0], [x * .7, y - .03, z * .7]], .015, 0xf4f1ea, 4, 6)); const c = copaNuvem(r, cor, rnd, 10); c.position.set(x, y, z); g.add(vento(G(c), .02)); });
    g.add(ao(.3)); g.scale.setScalar(esc); return sombra(g); },
  arvoreSeca(rnd, neve, esc = 1, cor = 0x6b5446) { const g = G(), ramos = []; const galho = (p, dir, len, r, n) => { const q = p.clone().addScaledVector(dir, len); g.add(tubo([p, p.clone().lerp(q, .5).add(new THREE.Vector3((rnd() - .5) * .05, 0, (rnd() - .5) * .05)), q], r, cor, 6, 6)); ramos.push([p, q, r]);
      if (n > 0) for (let i = 0; i < 2 + (n > 1 ? 1 : 0); i++) { const d = dir.clone().add(new THREE.Vector3((rnd() - .5) * 1.4, .35 + rnd() * .3, (rnd() - .5) * 1.4)).normalize(); galho(q, d, len * .68, r * .62, n - 1); } };
    galho(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), .55, .055, 3);
    if (neve) ramos.forEach(([p, q, r]) => { if (q.y - p.y < .02) return; const t = tubo([p.clone().add(new THREE.Vector3(0, r * .8, 0)), q.clone().add(new THREE.Vector3(0, r * .8, 0))], r * .7, 0xf7fafc, 4, 5); g.add(t); });
    g.add(ao(.35)); g.scale.setScalar(esc); return sombra(g); },
  pisadas(rnd, pts, cor = 0xf1ede6) { const g = G(); pts.forEach(([x, z]) => { const r = .13 + rnd() * .05, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.02, .045, 28), mat(cor, { roughness: .7 })); m.scale.z = .72 + rnd() * .2; m.position.set(x + (rnd() - .5) * .06, .02, z + (rnd() - .5) * .04); m.rotation.y = (rnd() - .5) * .6; g.add(m); }); return sombra(g, false, true); },
  canteiroRedondo(cor = 0xd8d2c8, terra = 0x6b4a33, cor2 = 0xe9e7ee) { const g = G(), n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.28; const p = rocha(rng(i + 3), .085, .07, .065, i % 2 ? cor : cor2); p.position.set(Math.cos(a) * .5, -.01, Math.sin(a) * .5); p.rotation.y = -a + Math.PI / 2; g.add(p); }
    const t = cil(.47, .49, .07, terra, 32); g.add(t); g.add(ao(.7, .25)); return sombra(g); },
  canteiro(rnd, w, d, cores) { const g = G(), mad = mat(0xb98257), e = .08;
    [[w + e, e, 0, d / 2], [w + e, e, 0, -d / 2], [e, d, w / 2, 0], [e, d, -w / 2, 0]].forEach(([a, b, x, z]) => { const m = caixaRedonda(a, .17, b, .03, mad, .025); m.position.set(x, .085, z); g.add(m); });
    const terra = caixaRedonda(w - .02, .1, d - .02, .03, mat(0x6b4a33), .02); terra.position.y = .08; g.add(terra);
    const nx = Math.max(2, Math.round(w / .15)), nz = Math.max(1, Math.round(d / .17));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const f = P.florzinha(rnd, cores[(i * nz + j) % cores.length]); f.position.set(-w / 2 + (i + .5) * w / nx, .13, -d / 2 + (j + .5) * d / nz); f.scale.setScalar(1.4); g.add(f); }
    g.add(ao(Math.max(w, d) * .7, .25)); return sombra(g); },
  banco() { const g = G(), mad = mat(0xc88d5a), ferro = mat(0x3f4652, { roughness: .55, metalness: .3 });
    for (let i = 0; i < 3; i++) { const t = caixaRedonda(.72, .04, .075, .025, mad, .014); t.position.set(0, .23, -.09 + i * .085); g.add(t); }
    for (let i = 0; i < 2; i++) { const t = caixaRedonda(.72, .04, .075, .025, mad, .014); t.position.set(0, .36 + i * .09, -.15); t.rotation.x = .22; g.add(t); }
    [-.3, .3].forEach(x => { const p = caixaRedonda(.045, .23, .28, .02, ferro, .012); p.position.set(x, .115, -.02); g.add(p); const c = caixaRedonda(.045, .26, .045, .018, ferro, .012); c.position.set(x, .4, -.17); g.add(c); });
    g.add(ao(.5, .3)); return sombra(g); },
  poste() { const g = G(), ferro = mat(0x2f3540, { roughness: .45, metalness: .35 });
    g.add(cil(.06, .08, .08, ferro, 16), em(cil(.022, .028, .95, ferro, 12), 0, .05, 0)); const topo = new THREE.Mesh(new THREE.ConeGeometry(.1, .08, 16), ferro); topo.position.y = 1.12; g.add(topo);
    const vidro = em(esfera(.07, matLuz(0xfff6dc, 0xffcf7a)), 0, 1.03, 0); vidro.userData.luzNoite = 2.6; g.add(vidro);
    const L = new THREE.PointLight(0xffc06b, 0, 3, 1.5); L.position.y = 1; L.userData.noite = 2.4; g.add(L); g.add(ao(.2, .3)); return sombra(g); },
  lago(rnd) { const g = G(), forma = new THREE.Shape(), n = 40, rr = [];
    for (let i = 0; i <= n; i++) { const a = i / n * 6.28, r = 1 + Math.sin(a * 3 + 1) * .07 + Math.cos(a * 2) * .05; rr.push(r); const x = Math.cos(a) * .9 * r, y = Math.sin(a) * .62 * r; i ? forma.lineTo(x, y) : forma.moveTo(x, y); }
    const fundo = new THREE.Mesh(new THREE.ShapeGeometry(forma, 24), mat(0x3f97ad)); fundo.rotation.x = -Math.PI / 2; fundo.position.y = .006; g.add(fundo);
    const agua = new THREE.Mesh(new THREE.ShapeGeometry(forma, 24), new THREE.MeshStandardMaterial({ color: 0x9fdcea, roughness: .08, metalness: .05, transparent: true, opacity: .72 })); agua.rotation.x = -Math.PI / 2; agua.position.y = .035; agua.receiveShadow = true; g.add(agua);
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28 + rnd() * .1, r = rr[Math.round(i / 20 * n)] || 1, p = P.pedra(rnd, .6 + rnd() * .35, false); p.position.set(Math.cos(a) * .95 * r, 0, Math.sin(a) * .67 * r); g.add(p); }
    for (let i = 0; i < 3; i++) { const v = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .014, 24, 1, false, 0, 5.7), mat(0x7cc05a)); v.position.set(-.35 + i * .28, .045, .15 - i * .17); v.rotation.y = rnd() * 6; g.add(v); }
    // ondinhas
    const ondas = [0, 1].map(i => { const o = new THREE.Mesh(new THREE.TorusGeometry(.1, .006, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5 })); o.rotation.x = Math.PI / 2; o.position.set(-.2 + i * .35, .04, -.1 + i * .15); g.add(o); return o; });
    const pato = G(em(esfera(.085, 0xfbe08a, 1.35, .8, 1), 0, .07, 0), em(esfera(.052, 0xfbe08a), .085, .15, 0), em(esfera(.026, 0xf39a4c, 1.5, .5, 1), .14, .145, 0), olho(.11, .165, .03, .008), olho(.11, .165, -.03, .008));
    pato.add(em(esfera(.04, 0xf6d06a, 1, .5, 1.4), -.11, .1, 0)); g.add(sombra(pato)); let vy = 0, py = 0;
    g.userData.tick = (s, dt) => { pato.position.x = .2 + Math.sin(s * .5) * .32; pato.position.z = .05 + Math.cos(s * .5) * .14; pato.rotation.y = Math.atan2(Math.sin(s * .5) * .07, Math.cos(s * .5) * .16); vy -= 9 * dt; py = Math.max(0, py + vy * dt); pato.position.y = .02 + py + Math.sin(s * 2) * .006;
      ondas.forEach((o, i) => { const k = ((s * .4 + i * .5) % 1); o.scale.setScalar(.5 + k * 2.2); o.material.opacity = .5 * (1 - k); }); };
    g.userData.toque = () => { vy = 2; }; g.userData.lago = 1; return sombra(g, true, true); },
  cerca(n, cor = 0xf7f3ec) { const g = G(), b = mat(cor);
    for (let i = 0; i < n; i++) { const r = caixaRedonda(.07, .34, .045, .022, b, .016); r.position.set(i * .17, .17, 0); g.add(r); g.add(em(esfera(.036, b, 1, .7, 1, 12), i * .17, .345, 0)); }
    [.12, .25].forEach(y => { const t = caixaRedonda((n - 1) * .17 + .09, .04, .035, .015, b, .012); t.position.set((n - 1) * .17 / 2, y, -.035); g.add(t); }); return sombra(g); },
  pergola() { const g = G(), mad = mat(0xb27c50), rnd = rng(7);
    [[-.55, -.55], [.55, -.55], [-.55, .55], [.55, .55]].forEach(([x, z]) => { const p = caixaRedonda(.1, 1.1, .1, .035, mad, .02); p.position.set(x, .55, z); g.add(p); });
    [-.55, .55].forEach(z => { const v = caixaRedonda(1.38, .08, .09, .035, mad, .02); v.position.set(0, 1.13, z); g.add(v); });
    for (let i = 0; i < 6; i++) { const r = caixaRedonda(.065, .06, 1.38, .025, mad, .015); r.position.set(-.6 + i * .24, 1.2, 0); g.add(r); }
    for (let i = 0; i < 16; i++) { const f = bolha(.08 + rnd() * .05, [0x7cc05a, 0x8fcf68, 0x6ab14e][i % 3], rnd, .05, 2); f.position.set(-.6 + rnd() * 1.2, 1.24 + rnd() * .04, -.6 + rnd() * 1.2); g.add(f);
      if (i % 2 === 0) g.add(em(esfera(.032, [0xf5a9c3, 0xb9a3ea, 0xfbd85a][i % 3]), f.position.x + .02, f.position.y + .08, f.position.z)); }
    for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= 8; i++) pts.push([-.55 + k * 1.1 + Math.sin(i * 1.3) * .06, i / 8 * 1.1, .55 + Math.cos(i * 1.3) * .06]); g.add(tubo(pts, .016, 0x5a9e45, 24, 6)); }
    const piso = caixaRedonda(1.32, .045, 1.32, .14, mat(0xebe1d2), .018); piso.position.y = .022; g.add(piso); g.add(ao(.95, .2)); return sombra(g); },
  passarinho() { const g = G(), poste = caixaRedonda(.06, .9, .06, .025, mat(0x8a5a3c), .015); poste.position.y = .45; g.add(poste);
    const caixa = caixaRedonda(.22, .22, .2, .045, mat(0xf4cf5a), .035); caixa.position.y = 1.02; g.add(caixa);
    [-1, 1].forEach(s => { const tel = caixaRedonda(.19, .03, .27, .035, mat(0xe06a5a), .012); tel.position.set(s * .07, 1.18, 0); tel.rotation.z = -s * .62; g.add(tel); });
    g.add(em(new THREE.Mesh(new THREE.CircleGeometry(.04, 20), mat(0x4a3020)), 0, 1.04, .102));
    const ave = G(em(esfera(.035, 0x8fc7f0, 1.2, 1, 1)), em(esfera(.025, 0x8fc7f0), 0, .03, .03), em(new THREE.Mesh(new THREE.ConeGeometry(.008, .02, 5), mat(0xf2a03a)), 0, .03, .06), olho(.012, .04, .05, .005), olho(-.012, .04, .05, .005)); ave.children[2].rotation.x = Math.PI / 2; ave.position.set(0, 1.27, .02); g.add(ave);
    g.userData.tick = s => { const k = (s % 4) < .5; ave.position.y = 1.27 + (k ? Math.abs(Math.sin(s * 12)) * .04 : 0); ave.rotation.y = Math.sin(s * .7) * .8; };
    g.add(ao(.15, .3)); return sombra(g); },
  catavento() { const g = G(em(cil(.014, .016, .8, mat(0xc9ced6, { metalness: .3, roughness: .4 }), 10), 0, 0, 0));
    const hel = G(); [0xf5a9c3, 0x8fc7f0, 0xf4cf5a, 0x8fd3b6].forEach((c, i) => { const p = esfera(.07, c, .45, 1.3, .18, 14); p.position.y = .08; const s = G(p); s.rotation.z = i * Math.PI / 2 + .3; hel.add(s); });
    hel.add(esfera(.022, 0xffffff)); hel.position.set(0, .82, .03); g.add(hel); g.userData.tick = (s, dt) => { hel.rotation.z -= dt * (2.2 + (g.userData.forte || 0)); if (g.userData.forte) g.userData.forte = Math.max(0, g.userData.forte - dt * 6); };
    g.userData.toque = () => { g.userData.forte = 20; }; g.add(ao(.12, .3)); return sombra(g); },
  cogumelos(rnd) { const g = G(); for (let i = 0; i < 3; i++) { const s = .7 + rnd() * .5, c = G(cil(.03, .04, .1, 0xfbf1dc));
      const ch = new THREE.Mesh(new THREE.SphereGeometry(.085, 20, 12, 0, 6.29, 0, Math.PI / 2), mat(0xe8625a)); ch.scale.y = .8; ch.position.y = .09; c.add(ch);
      for (let k = 0; k < 5; k++) { const a = k * 1.3; c.add(em(esfera(.012, 0xffffff, 1, 1, 1, 8), Math.cos(a) * .05, .14, Math.sin(a) * .05)); }
      c.scale.setScalar(s); c.position.set((rnd() - .5) * .28, 0, (rnd() - .5) * .22); g.add(c); } g.add(ao(.25, .3)); return sombra(g); },
  varal(a, b) { const g = G(), pts = [], n = 16, cores = [0xfbd85a, 0xf5a9c3, 0x8fc7f0, 0x9bdc84, 0xf6b877];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * .25, a.z + (b.z - a.z) * t)); }
    g.add(tubo(pts, .006, 0x475569, 40, 5)); pts.slice(1, -1).forEach((p, i) => { const l = em(esfera(.03, matLuz(cores[i % 5])), p.x, p.y - .03, p.z); l.material.emissiveIntensity = .15; l.userData.luzNoite = 2.4; l.userData.luzDia = .15; g.add(l); });
    [a, b].forEach(p => { const h = caixaRedonda(.06, p.y + .05, .06, .025, mat(0x8a5a3c), .015); h.position.set(p.x, (p.y + .05) / 2, p.z); h.castShadow = true; g.add(h); });
    return g; },
  // novos
  lanterna() { const g = G(), pedra = 0xcfc9bf; g.add(em(caixaRedonda(.2, .06, .2, .04, pedra), 0, .03, 0), em(cil(.04, .05, .22, pedra), 0, .06, 0), em(caixaRedonda(.24, .05, .24, .05, pedra), 0, .3, 0));
    const luz = em(caixaRedonda(.15, .13, .15, .03, matLuz(0xfff1c8, 0xffc06b)), 0, .39, 0); luz.userData.luzNoite = 2.2; g.add(luz);
    const teto = new THREE.Mesh(new THREE.ConeGeometry(.2, .12, 4), mat(pedra)); teto.position.y = .52; teto.rotation.y = Math.PI / 4; g.add(teto, em(esfera(.03, pedra), 0, .6, 0));
    const L = new THREE.PointLight(0xffb85a, 0, 2, 1.6); L.position.y = .4; L.userData.noite = 1.6; g.add(L); g.add(ao(.2, .3)); return sombra(g); },
  fogueira() { const g = G(), rnd = rng(12); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; g.add(em(esfera(.04, 0xb8b2a8, 1.2, .7, 1, 10), Math.cos(a) * .16, .025, Math.sin(a) * .16)); }
    for (let i = 0; i < 4; i++) { const l = capsula(.025, .2, 0x8a5a3c); l.rotation.z = Math.PI / 2; l.rotation.y = i * .8; l.position.y = .04; g.add(l); }
    const chamas = [0xf9d24a, 0xf59a2a, 0xe8583a].map((c, i) => { const f = em(esfera(.07 - i * .015, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .9, roughness: .4 }), 1, 1.8, 1, 12), (i - 1) * .02, .12 + i * .02, 0); g.add(f); return f; });
    [[-.42, 0], [.42, 0]].forEach(([x, z]) => { const t = capsula(.05, .22, 0xa8744a); t.rotation.x = Math.PI / 2; t.position.set(x, .05, z); g.add(t); });
    const L = new THREE.PointLight(0xff9a4a, .6, 2.6, 1.6); L.position.y = .3; L.userData.noite = 2.6; L.userData.dia = .6; g.add(L);
    const faisca = [0, 1, 2, 3].map(i => { const f = em(esfera(.01, new THREE.MeshBasicMaterial({ color: 0xffd27a })), 0, .2, 0); g.add(f); return f; });
    g.userData.tick = s => { chamas.forEach((f, i) => { f.scale.set(1 + Math.sin(s * 9 + i) * .12, 1.8 + Math.sin(s * 13 + i * 2) * .3, 1 + Math.cos(s * 8 + i) * .12); f.rotation.y = s * (1 + i); }); L.intensity = (L.userData.atual ?? .6) * (.85 + Math.sin(s * 17) * .15);
      faisca.forEach((f, i) => { const k = (s * .6 + i / 4) % 1; f.position.set(Math.sin(i * 2 + s) * .05, .2 + k * .6, Math.cos(i * 3) * .05); f.scale.setScalar(1 - k); }); };
    g.add(ao(.4, .3)); return sombra(g); },
  balanco() { const g = G(), mad = mat(0xa8744a); [-1, 1].forEach(s => [-1, 1].forEach(t => { const p = capsula(.025, 1.05, mad); p.position.set(s * .42, .52, t * .18); p.rotation.x = -t * .17; g.add(p); }));
    const trave = capsula(.03, .9, mad); trave.rotation.z = Math.PI / 2; trave.position.y = 1.03; g.add(trave);
    const assento = G(em(caixaRedonda(.32, .04, .14, .03, 0xe8604a), 0, -.72, 0)); [-1, 1].forEach(s => assento.add(em(cil(.005, .005, .72, 0x6b6b6b, 5), s * .13, -.72, 0))); assento.position.y = 1.02; g.add(assento);
    g.userData.tick = s => { assento.rotation.x = Math.sin(s * 1.6) * (.25 + (g.userData.forte || 0)); }; g.userData.toque = () => { g.userData.forte = .4; setTimeout(() => g.userData.forte = 0, 2500); };
    g.add(ao(.55, .25)); return sombra(g); },
  fonte() { const g = G(), pd = 0xe3ddd3; const base = new THREE.Mesh(new THREE.TorusGeometry(.34, .06, 10, 30), mat(pd)); base.rotation.x = Math.PI / 2; base.position.y = .08; g.add(base, cil(.34, .34, .07, 0x5fb3c6, 28));
    g.add(em(cil(.32, .32, .02, new THREE.MeshStandardMaterial({ color: 0x9fdcea, roughness: .1, transparent: true, opacity: .8 }), 28), 0, .05, 0), em(cil(.05, .07, .38, pd), 0, 0, 0));
    const taca = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 10, 0, 6.29, Math.PI / 2, Math.PI / 2), mat(pd)); taca.position.y = .46; taca.scale.y = .5; g.add(taca, em(esfera(.04, pd), 0, .5, 0));
    const gotas = []; for (let i = 0; i < 10; i++) { const d = esfera(.016, new THREE.MeshStandardMaterial({ color: 0xbfe8f2, roughness: .1, transparent: true, opacity: .9 }), 1, 1, 1, 8); g.add(d); gotas.push(d); }
    g.userData.tick = s => gotas.forEach((d, i) => { const k = (s * .7 + i / 10) % 1, a = i / 10 * 6.28, r = .04 + k * .2; d.position.set(Math.cos(a) * r, .55 + Math.sin(k * Math.PI) * .12 - k * .45, Math.sin(a) * r); });
    g.add(ao(.5, .25)); return sombra(g); },
  espantalho() { const g = G(em(cil(.02, .025, .9, 0x8a5a3c), 0, 0, 0)); const braco = capsula(.018, .55, 0x8a5a3c); braco.rotation.z = Math.PI / 2; braco.position.y = .6; g.add(braco);
    g.add(em(caixaRedonda(.24, .26, .12, .04, 0x5b7fa8), 0, .58, 0), em(esfera(.09, 0xf2dba8), 0, .8, 0), olho(.03, .82, .08, .01), olho(-.03, .82, .08, .01));
    const chapeu = G(em(cil(.15, .15, .015, 0xc9a35a, 20)), em(cil(.07, .085, .1, 0xc9a35a, 16), 0, .01, 0)); chapeu.position.y = .86; g.add(chapeu);
    [-1, 1].forEach(s => g.add(em(esfera(.04, 0xe9c77a, 1.2, .5, .8), s * .3, .6, 0))); g.userData.tick = s => { g.rotation.z = Math.sin(s * 1.1) * .03; }; g.add(ao(.25, .3)); return sombra(g); },
  colmeia() { const g = G(em(cil(.025, .03, .35, 0x8a5a3c))); [.11, .09, .07].forEach((r, i) => g.add(em(esfera(r, 0xf2c34a, 1, .55, 1), 0, .4 + i * .07, 0))); g.add(em(new THREE.Mesh(new THREE.CircleGeometry(.025, 14), mat(0x5a3a1a)), 0, .43, .1));
    const ab = [0, 1].map(i => { const b = G(em(esfera(.018, 0xf6d44a, 1, .9, 1.4)), em(esfera(.019, 0x2a2420, 1.02, .5, .3), 0, 0, .006)); g.add(b); return b; });
    g.userData.tick = s => ab.forEach((b, i) => { const t = s * 2 + i * 3; b.position.set(Math.cos(t) * .22, .45 + Math.sin(t * 2) * .08, Math.sin(t) * .22); b.rotation.y = -t; }); g.add(ao(.18, .3)); return sombra(g); },
  moinho() { const g = G(); const pts = [new THREE.Vector2(.001, 0), new THREE.Vector2(.3, 0), new THREE.Vector2(.2, 1.25), new THREE.Vector2(.001, 1.25)];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mat(0xf4efe6)), em(new THREE.Mesh(new THREE.ConeGeometry(.26, .3, 24), mat(0xd9604a)), 0, 1.4, 0), em(caixaRedonda(.12, .2, .05, .04, 0x8a5a3c), 0, .1, .26));
    for (let i = 0; i < 2; i++) g.add(em(caixaRedonda(.08, .1, .04, .03, 0x8fc7f0), 0, .55 + i * .35, .22 - i * .03));
    const pas = G(em(esfera(.05, 0x8a5a3c))); for (let i = 0; i < 4; i++) { const p = G(em(caixaRedonda(.12, .55, .02, .03, 0xfbf8f2), 0, .33, 0), em(cil(.012, .012, .6, 0x8a5a3c, 6), 0, .03, .015)); p.rotation.z = i * Math.PI / 2; pas.add(p); }
    pas.position.set(0, 1.18, .27); g.add(pas); g.userData.tick = (s, dt) => { pas.rotation.z += dt * (.8 + (g.userData.forte || 0)); if (g.userData.forte) g.userData.forte = Math.max(0, g.userData.forte - dt * 3); }; g.userData.toque = () => g.userData.forte = 8;
    g.add(ao(.5, .3)); return sombra(g); },
  // decoração de ambientes
  coqueiro(rnd, esc = 1) { const g = palmeira(5, rnd, false); g.scale.setScalar(esc * 1.25); g.add(ao(.35)); return sombra(vento(g, .02, .8)); },
  guardasol() { const g = G(em(cil(.015, .015, .8, 0xf4efe6, 8), 0, 0, 0)); const topo = new THREE.Mesh(new THREE.ConeGeometry(.42, .16, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, side: THREE.DoubleSide, vertexColors: true }));
    const cores = topo.geometry.attributes.position.count, cs = []; for (let i = 0; i < cores; i++) { const x = topo.geometry.attributes.position.getX(i), z = topo.geometry.attributes.position.getZ(i), a = Math.atan2(z, x); const c = new THREE.Color(Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 ? 0xf06a5a : 0xffffff); cs.push(c.r, c.g, c.b); }
    topo.geometry.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); topo.position.y = .82; g.add(topo); g.add(em(caixaRedonda(.5, .015, .26, .04, 0x8fc7f0), .35, .01, .25)); g.rotation.z = .08; return sombra(g); },
  concha(rnd) { const c = [0xf9c0d3, 0xfbe0b8, 0xffffff][Math.floor(rnd() * 3)], g = G(); for (let i = 0; i < 5; i++) { const p = esfera(.025, c, .6, .4, 1.4, 8); p.rotation.y = (i - 2) * .35; p.position.y = .01; g.add(p); } return sombra(g); },
  estrela(rnd) { const g = G(); for (let i = 0; i < 5; i++) { const p = capsula(.014, .05, 0xf2865a); p.rotation.z = Math.PI / 2; p.rotation.y = i / 5 * 6.28; p.position.y = .01; const pv = G(p); pv.rotation.y = i / 5 * 6.28; p.position.x = .03; g.add(pv); } return sombra(g); },
  mesa(rnd) { const g = G(), cs = [0xd9825a, 0xc9714a, 0xe39a6a]; let y = 0; for (let i = 0; i < 3; i++) { const h = .15 + rnd() * .1, w = .55 - i * .13; g.add(em(caixaRedonda(w, h, w * .8, .06, cs[i]), 0, y + h / 2, 0)); y += h; } g.add(ao(.4, .3)); return sombra(g); },
  rolante(rnd) { const g = G(); const b = G(); for (let i = 0; i < 18; i++) { const v = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(.08); const t = tubo([[0, 0, 0], [v.x, v.y, v.z]], .006, 0xc9a35a, 3, 4); b.add(t); } b.add(esfera(.06, new THREE.MeshStandardMaterial({ color: 0xc9a35a, transparent: true, opacity: .4 }))); b.position.y = .09; g.add(b);
    g.userData.tick = (s) => { const k = (s * .08) % 1; g.position.x = -2.6 + k * 5.2; b.rotation.z = -s * 3; b.position.y = .09 + Math.abs(Math.sin(s * 3)) * .08; g.visible = k > .02 && k < .98; }; return g; },
  boneco() { const g = G(em(bolha(.17, 0xf7fafc, rng(3), .02), 0, .15, 0), em(bolha(.12, 0xf7fafc, rng(4), .02), 0, .38, 0), em(bolha(.085, 0xf7fafc, rng(5), .02), 0, .55, 0), olho(.03, .58, .075, .01), olho(-.03, .58, .075, .01));
    const nariz = new THREE.Mesh(new THREE.ConeGeometry(.015, .08, 8), mat(0xf2862a)); nariz.rotation.x = Math.PI / 2; nariz.position.set(0, .55, .11); g.add(nariz);
    const cach = new THREE.Mesh(new THREE.TorusGeometry(.09, .025, 8, 20), mat(0xe8483a)); cach.rotation.x = Math.PI / 2; cach.position.y = .47; g.add(cach);
    // bracinhos de graveto presos no ombro: o direito dá tchau de tempos em tempos (e quando tocam nele)
    const braco = l => { const b = G(tubo([[0, 0, 0], [l * .12, .06, 0], [l * .18, .12, 0]], .008, 0x6b4a33, 6, 5)); b.position.set(l * .1, .4, 0); g.add(b); return b; };
    const bE = braco(-1), bD = braco(1); let fase = 1 + Math.random() * 4, sAnt = 0;
    g.userData.tick = s => { const c = (s + fase) % 7, oi = c < 2.4, k = oi ? Math.sin(Math.min(1, c / .3, (2.4 - c) / .3) * Math.PI / 2) : 0; sAnt = s;
      bD.rotation.z = k * (.75 + Math.sin(c * 12) * .35) + (1 - k) * Math.sin(s * 1.3) * .04; bE.rotation.z = -Math.sin(s * 1.1 + 1) * .05; g.rotation.z = k * Math.sin(c * 6) * .03; };
    g.userData.toque = () => { fase = 7 - sAnt % 7 + .01; }; g.add(em(cil(.08, .08, .02, 0x2b2f3a, 16), 0, .62, 0), em(cil(.055, .055, .1, 0x2b2f3a, 16), 0, .63, 0));
    g.add(ao(.25, .3)); return sombra(g); },
  abobora(rnd) { const g = G(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.add(em(esfera(.07, 0xf2862a, .7, .85, .8, 12), Math.cos(a) * .04, .06, Math.sin(a) * .04)).children; } g.add(em(cil(.01, .012, .05, 0x6b8a3a, 6), 0, .1, 0)); g.scale.setScalar(.8 + rnd() * .5); g.add(ao(.12, .3)); return sombra(g); },
  montinhoFolhas(rnd) { const g = G(); for (let i = 0; i < 14; i++) g.add(em(esfera(.04, [0xe8803a, 0xd8583a, 0xf2b84a][i % 3], 1, .25, 1.4, 8), (rnd() - .5) * .22, .02 + rnd() * .04, (rnd() - .5) * .18)); return sombra(g); },
  torii() { const g = G(), c = 0xd9483a; [-1, 1].forEach(s => g.add(em(cil(.04, .05, .9, c), s * .38, 0, 0))); g.add(em(caixaRedonda(1.0, .07, .1, .04, 0x2b2f3a), 0, .95, 0), em(caixaRedonda(.9, .05, .08, .03, c), 0, .78, 0)); return sombra(g); },
  areia(rnd) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#efe7d8'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(160,140,110,.35)'; x.lineWidth = 2;
    for (let i = 0; i < 128; i += 8) { x.beginPath(); x.moveTo(0, i); for (let k = 0; k <= 128; k += 8) x.lineTo(k, i + Math.sin(k / 18) * 2); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = caixaRedonda(1.5, .05, 1.1, .3, new THREE.MeshStandardMaterial({ map: t, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), .012); m.position.y = .03;
    const g = G(m); [[.35, .1, 1.1], [-.3, -.2, .8]].forEach(([px, pz, s]) => { const p = P.pedra(rnd, s, false, [0xa8a49c, 0x9c978e]); p.position.set(px, .04, pz); g.add(p); });
    for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.2 + i * .07, .008, 4, 30), mat(0xd9cfbd)); r.rotation.x = Math.PI / 2; r.position.set(.35, .057, .1); g.add(r); } return sombra(g, false, true); },
  iglu() { const g = G(), bl = mat(0xeef5fc, { roughness: .6 }), cup = new THREE.Mesh(new THREE.SphereGeometry(.32, 24, 14, 0, 6.29, 0, Math.PI / 2), bl); g.add(cup);
    for (let i = 1; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.32 * Math.cos(i * .38), .006, 4, 32), mat(0xc8d8e8)); r.rotation.x = Math.PI / 2; r.position.y = .32 * Math.sin(i * .38); g.add(r); }
    const tun = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .2, 16, 1, false, 0, Math.PI), bl); tun.rotation.z = Math.PI / 2; tun.rotation.y = Math.PI / 2; tun.position.set(0, 0, .3); g.add(tun);
    const porta = new THREE.Mesh(new THREE.CircleGeometry(.085, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x3a4658 })); porta.position.set(0, .002, .401); g.add(porta);
    const luz = new THREE.Mesh(new THREE.CircleGeometry(.06, 14, 0, Math.PI), matLuz(0xffc56a)); luz.position.set(0, .004, .402); luz.userData.luzNoite = 2.5; luz.userData.luzDia = 0; g.add(luz); g.add(ao(.42, .3)); return sombra(g); },
  gelinho(rnd) { const g = G(); for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(.055, 0), new THREE.MeshStandardMaterial({ color: 0xbfe3f7, emissive: 0x8fd0f0, emissiveIntensity: .25, roughness: .05, metalness: .2, transparent: true, opacity: .85, flatShading: true }));
    c.scale.y = 1.8 + rnd() * 1.6; c.position.set((rnd() - .5) * .18, .08, (rnd() - .5) * .18); c.rotation.z = (rnd() - .5) * .7; c.rotation.x = (rnd() - .5) * .5; c.userData.luzNoite = 1.2; c.userData.luzDia = .2; g.add(c); } g.add(ao(.16, .25)); return sombra(g); },
  casaGengibre() { const g = G(), mas = mat(0xb8743a, { roughness: .8 }), cob = mat(0xfbf7f0, { roughness: .5 });
    g.add(em(caixaRedonda(.34, .24, .28, .02, mas, .01), 0, .12, 0));
    [-1, 1].forEach(s => { const t = em(caixaRedonda(.2, .02, .34, .01, cob, .006), s * .085, .31, 0); t.rotation.z = -s * .72; g.add(t); });
    const ce = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.17, 0), new THREE.Vector2(.17, 0), new THREE.Vector2(0, .15)]), { depth: .27, bevelEnabled: false }), mas); ce.position.set(0, .24, -.135); g.add(ce);
    g.add(em(caixaRedonda(.08, .12, .01, .03, mat(0xf2d9b0), .004), 0, .06, .141)); g.add(em(esfera(.008, 0xd8323a), .025, .06, .15));
    [-1, 1].forEach(s => { g.add(em(caixaRedonda(.06, .06, .01, .01, matLuz(0xffd27a), .003), s * .1, .14, .141)); g.children[g.children.length - 1].userData.luzNoite = 2; });
    const cs = [0xd8323a, 0x3fa65a, 0xf2c14a, 0x2f7de0]; for (let i = 0; i < 7; i++) g.add(em(esfera(.014, cs[i % 4]), -.15 + i * .05, .245, .145));
    for (let i = 0; i < 6; i++) { const b = em(cil(.012, .012, .03, i % 2 ? 0xffffff : 0xd8323a, 8), -.16 + i * .064, 0, .17); g.add(b); }
    g.add(em(cil(.025, .025, .08, 0xfbf7f0, 8), .09, .36, -.05)); g.add(ao(.3, .32)); return sombra(g); },
  posteNatal() { const g = G(), ferro = mat(0x2b2f3a, { roughness: .4, metalness: .4 }); g.add(cil(.015, .02, .5, ferro, 8));
    const lamp = em(esfera(.045, matLuz(0xffe0a0, 0xffb84a)), 0, .53, 0); lamp.userData.luzNoite = 3; lamp.userData.luzDia = .4; g.add(lamp);
    const guir = new THREE.Mesh(new THREE.TorusGeometry(.05, .016, 6, 16), mat(0x2f8a55)); guir.position.set(0, .34, .02); g.add(guir); g.add(em(esfera(.016, 0xd8323a, 1.4, .8, .8), 0, .3, .04));
    for (let i = 0; i < 4; i++) g.add(em(cil(.017, .017, .06, i % 2 ? 0xffffff : 0xd8323a, 8), 0, .08 + i * .06, 0)); return sombra(g); },
  cristal(rnd) { const g = G(); const cs = [0xb9a3ea, 0x8fc7f0, 0xf5a9c3]; for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(.07, 0), new THREE.MeshStandardMaterial({ color: cs[i % 3], emissive: cs[i % 3], emissiveIntensity: .3, roughness: .2, flatShading: true })); c.scale.y = 2.2; c.position.set((rnd() - .5) * .15, .12, (rnd() - .5) * .15); c.rotation.z = (rnd() - .5) * .5; c.userData.luzNoite = 1.6; c.userData.luzDia = .3; c.material.userData.cristal = 1; g.add(c); } g.add(ao(.18, .3)); return sombra(g); },
  cogGigante(rnd) { const g = G(), c = [0xb9a3ea, 0x7dd3fc, 0xf5a9c3][Math.floor(rnd() * 3)], h = .35 + rnd() * .25; g.add(cil(.04, .06, h, 0xf8f1e4)); const ch = new THREE.Mesh(new THREE.SphereGeometry(.2, 22, 12, 0, 6.29, 0, Math.PI / 2), matLuz(c)); ch.material.emissiveIntensity = .15; ch.scale.y = .6; ch.position.y = h; ch.userData.luzNoite = 1; ch.userData.luzDia = .15; g.add(ch);
    for (let i = 0; i < 6; i++) { const a = i * 1.1; g.add(em(esfera(.022, 0xffffff), Math.cos(a) * .12, h + .085, Math.sin(a) * .12)); } g.add(ao(.25, .3)); return sombra(g); },
  // ===== peças dos ambientes especiais =====
  lapide(rnd) { const g = G(), c = [0x8a8f98, 0x9aa0a8, 0x7c818a][rnd() * 3 | 0], t = caixaRedonda(.2, .3, .07, .09, mat(c, { roughness: .9 }), .02); t.position.y = .15; t.rotation.z = (rnd() - .5) * .25; t.rotation.y = (rnd() - .5) * .4; g.add(t);
    const cruz = caixaRedonda(.1, .02, .075, .008, mat(tom(c, -.25)), .004); cruz.position.set(0, .2, .001); t.add(em(caixaRedonda(.02, .1, .075, .008, mat(tom(c, -.25)), .004), 0, .03, 0)); t.add(em(caixaRedonda(.07, .02, .075, .008, mat(tom(c, -.25)), .004), 0, .05, 0));
    g.add(em(bolha(.12, 0x3f5a2a, rnd, .05, 1), 0, -.02, .02)); g.children[1].scale.y = .35; return sombra(g); },
  aboboraLuz(rnd) { const g = P.abobora(rnd), f = matLuz(0xffa53a); f.emissiveIntensity = .7; const face = G(); [[-.025, .075], [.025, .075]].forEach(([x, y]) => { const o = new THREE.Mesh(new THREE.ConeGeometry(.014, .022, 3), f); o.position.set(x, y, .068); o.rotation.z = Math.PI; face.add(o); });
    const boca = new THREE.Mesh(new THREE.BoxGeometry(.06, .012, .01), f); boca.position.set(0, .045, .07); face.add(boca); face.children.forEach(o => { o.userData.luzNoite = 3; o.userData.luzDia = .7; }); g.add(face); return g; },
  morcegos() { const g = G(), bs = []; for (let i = 0; i < 3; i++) { const b = G(), m = mat(0x231c2e), corpo = esfera(.035, m, 1, .9, 1.2, 10); b.add(corpo); const asas = [-1, 1].map(s => { const a = new THREE.Mesh(new THREE.ConeGeometry(.07, .015, 3), m); a.rotation.z = s * Math.PI / 2; a.position.x = s * .06; const p = G(a); b.add(p); return p; }); b.userData = { asas, f: i * 2.1, r: .5 + i * .25, h: 1.4 + i * .25 }; g.add(b); bs.push(b); }
    g.userData.tick = s => bs.forEach(b => { const u = b.userData, a = s * .9 + u.f; b.position.set(Math.cos(a) * u.r, u.h + Math.sin(s * 2 + u.f) * .08, Math.sin(a) * u.r); b.rotation.y = -a; u.asas.forEach((p, k) => p.rotation.z = (k ? -1 : 1) * Math.sin(s * 14 + u.f) * .7); }); return g; },
  caldeirao() { const g = G(em(esfera(.17, mat(0x26222c, { roughness: .5 }), 1, .8, 1), 0, .15, 0)); const liq = em(cil(.13, .13, .02, matLuz(0x7cf06a)), 0, .25, 0); liq.material.emissiveIntensity = .9; liq.userData.luzNoite = 2.5; liq.userData.luzDia = .9; g.add(liq);
    [0, 2.1, 4.2].forEach(a => g.add(em(cil(.015, .015, .08, 0x26222c, 6), Math.cos(a) * .12, 0, Math.sin(a) * .12))); const bol = [0, 1, 2].map(i => { const b = esfera(.025, matLuz(0xb6ff9a)); g.add(b); return b; });
    g.userData.tick = s => bol.forEach((b, i) => { const k = (s * .6 + i / 3) % 1; b.position.set(Math.sin(i * 2) * .05, .26 + k * .25, Math.cos(i * 2) * .05); b.scale.setScalar(1 - k); }); const l = new THREE.PointLight(0x7cf06a, 0, 1.6); l.position.y = .45; l.userData.noite = 1.2; l.userData.dia = 0; g.add(l); return sombra(g); },
  presente(rnd, cor) { const c = cor || [0xd8323a, 0x2f7de0, 0x3fa65a, 0xf2b84a, 0xb45bd6][rnd() * 5 | 0], w = .14 + rnd() * .1, h = .12 + rnd() * .1, g = G(), fita = mat(c === 0xf2b84a ? 0xd8323a : 0xf8e27a);
    g.add(em(caixaRedonda(w, h, w, .015, mat(c), .01), 0, h / 2, 0), em(caixaRedonda(w + .006, h + .004, .03, .01, fita, .005), 0, h / 2, 0), em(caixaRedonda(.03, h + .004, w + .006, .01, fita, .005), 0, h / 2, 0));
    [-1, 1].forEach(s => { const l = esfera(.035, fita, 1.2, .7, .6); l.position.set(s * .03, h + .02, 0); l.rotation.z = s * .5; g.add(l); }); g.rotation.y = rnd() * 3; return sombra(g); },
  bengala() { const g = G(); for (let i = 0; i < 8; i++) g.add(em(cil(.022, .022, .045, i % 2 ? 0xffffff : 0xd8323a, 10), 0, i * .045, 0)); const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; pts.push(new THREE.Vector3(.06 - Math.cos(a) * .06, .36 + Math.sin(a) * .06, 0)); } g.add(tubo(pts, .022, 0xd8323a, 16, 10)); return sombra(g); },
  pinheiroNatal(rnd, esc = 1) { const t = P.pinheiro(rnd, 0x2f8a55, 1), cs = [0xd8323a, 0xf2c14a, 0x2f7de0, 0xe0e7ef]; for (let i = 0; i < 4; i++) { const y = .26 + i * .2, r = (.38 - i * .075) * .92; for (let k = 0; k < 7 - i; k++) { const a = k / (7 - i) * 6.28 + i; const b = esfera(.03, mat(cs[(k + i) % 4], { roughness: .25, metalness: .3 }), 1, 1, 1, 10); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); t.add(b); } }
    const est = new THREE.Mesh(new THREE.OctahedronGeometry(.07, 0), matLuz(0xffd84a)); est.position.y = 1.08; est.material.emissiveIntensity = .9; est.userData.luzNoite = 3; est.userData.luzDia = .9; est.userData.tick = s => { est.rotation.y = s; }; t.add(est); t.scale.multiplyScalar(esc); return t; },
  ovo(rnd, cores) { const ps = [[0xf9c0d3, 0xfde68a], [0xc4b5fd, 0xffffff], [0xa7f3d0, 0xf9a8d4], [0xfde68a, 0x93c5fd], [0x93c5fd, 0xfef3c7]], [c1, c2] = cores || ps[rnd() * ps.length | 0], g = G(), o = esfera(.1, mat(c1, { roughness: .45 }), 1, 1.3, 1, 24); o.position.y = .125; g.add(o);
    g.add(em(cil(.101, .101, .03, mat(c2, { roughness: .45 }), 28), 0, .11, 0)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; g.add(em(esfera(.016, c2, 1, 1, .5, 8), Math.cos(a) * .085, .19, Math.sin(a) * .085)); g.children[g.children.length - 1].lookAt(0, .19, 0); }
    g.rotation.z = (rnd() - .5) * .3; g.add(ao(.13, .3)); return sombra(g); },
  cesta(rnd) { const g = G(em(cil(.16, .12, .12, 0xb98a4e, 18), 0, 0, 0)); const alca = new THREE.Mesh(new THREE.TorusGeometry(.14, .012, 6, 20, Math.PI), mat(0x9a6a38)); alca.position.y = .12; g.add(alca); g.add(em(cil(.15, .15, .01, 0x8fd46a, 18), 0, .11, 0));
    for (let i = 0; i < 4; i++) { const o = P.ovo(rnd); o.scale.setScalar(.45); o.position.set(Math.cos(i * 1.6) * .07, .09, Math.sin(i * 1.6) * .07); g.add(o); } return sombra(g); },
  cenoura() { const g = G(), c = new THREE.Mesh(new THREE.ConeGeometry(.035, .12, 10), mat(0xf2862a)); c.rotation.x = Math.PI; c.position.y = .02; g.add(c); for (let i = 0; i < 3; i++) { const f = folha(.12, .03, 0x4fae45, .4, 0); f.position.y = .07; f.rotation.y = i * 2.1; f.rotation.z = -1.2; g.add(f); } return sombra(g); },
};
/* ===== Ambientes, montagem do lote e a cena viva ===== */
const esc = (o, k) => { o.scale.multiplyScalar(k); return o; };
const BIOMAS = {
  campo: { topo: 0x6fbd45, borda: 'moita', terra: 0x7a5238, faixa: 0x5e3e2a, tufo: null, flores: [0xf5a9c3, 0xf6d44a, 0xffffff, 0xb9a3ea],
    deco(c) { c.tenta(P.arvore(c.rnd, 'verde', 1.2), -2.3, -2.2, .5); c.tenta(P.pinheiro(c.rnd, 0x5aa86a, 1.25), 2.35, -2.3, .45); c.tenta(P.pinheiro(c.rnd, 0x63ae70, .85), 1.85, -2.62, .3);
      c.tenta(P.arvore(c.rnd, 'rosa', .9, 'chapeu'), -2.4, -.9, .45); c.tenta(P.arvore(c.rnd, 'oliva', 1.15, 'coluna'), -2.45, .45, .35); c.tenta(P.arvore(c.rnd, 'lima', .8, 'bola'), -1.6, -2.6, .35); for (let i = 0; i < 4; i++) c.tenta(P.arbusto(c.rnd), -1.5 + i * .5, -2.65, .25);
      c.tenta(P.pedra(c.rnd, 1.4), 2.55, 2.2, .3); c.tenta(P.pedra(c.rnd, .9), 2.25, 2.5, .2); } },
  praia: { topo: 0xf2dcae, terra: 0xe2c08a, faixa: 0xc99a5c, tufo: 0x9cc46a, mar: 1, flores: [0xf06a5a, 0xf6d44a, 0xf5a9c3],
    deco(c) { c.tenta(P.coqueiro(c.rnd, 1.1), -2.3, -2.2, .4); c.tenta(P.coqueiro(c.rnd, .9), -2.5, -.6, .35); c.tenta(P.coqueiro(c.rnd, 1), 2.2, -2.4, .4); c.tenta(P.guardasol(), 1.6, 2.0, .45);
      for (let i = 0; i < 6; i++) c.tenta(i % 2 ? P.estrela(c.rnd) : P.concha(c.rnd), (c.rnd() - .5) * 5, (c.rnd() - .5) * 5, .1); c.tenta(P.pedra(c.rnd, 1.2, false), 2.5, 2.4, .3); c.tenta(P.arbusto(c.rnd, PAL.menta), -1.5, -2.6, .25);
      [[2.5, -1.3, 0xf97366, 0], [2.45, -.35, 0xfbbf24, 1], [-2.45, 1.6, 0xf472b6, 0]].forEach(([x, z, cor, b]) => { const o = b ? P.coralBola(c.rnd, cor) : P.coral(c.rnd, cor); o.scale.setScalar(b ? 1.5 : 2); c.tenta(o, x, z, .25); }); } }, // v211: a Ilha de coral virou parte da Praia
  deserto: { topo: 0xe9c088, borda: 'rochaD', terra: 0xd9825a, faixa: 0xb8603a, banda: 0xe8a06a, tufo: 0xc9b26a, flores: [0xf472b6, 0xf6d44a, 0xf2865a], rola: 1,
    deco(c) { { const m1 = P.mesa(c.rnd); m1.scale.setScalar(1.8); c.tenta(m1, -2.1, -2.1, .55); const m2 = P.mesa(c.rnd); m2.scale.setScalar(1.4); c.tenta(m2, 2.2, -2.3, .5); } const cs = ['Cacto', 'Cacto-bola', 'Babosa', 'Cacto']; [[-2.5, -.6], [-2.4, .8], [1.6, -2.6], [2.5, 2.3]].forEach(([x, z], i) => { const p = planta(cs[i], 5, c.rnd); p.scale.setScalar(2.2); c.tenta(sombra(G(p, ao(.3))), x, z, .3); });
      c.tenta(P.pedra(c.rnd, 1.2, false, [0xd99a6a, 0xc9895a]), -1.2, -2.6, .3); c.tenta(P.pedra(c.rnd, .8, false, [0xd99a6a, 0xc9895a]), 2.4, 1.4, .2); } },
  zen: { topo: 0x86bd5a, borda: 'moita', terra: 0x7a5238, faixa: 0x5e3e2a, flores: [0xf5a9c3, 0xffffff], part: 'petala',
    deco(c) { const ar = (t) => { const p = planta(t, 5, c.rnd); p.scale.setScalar(1.7); return sombra(vento(G(p, ao(.5)), .02)); }; c.tenta(ar('Cerejeira'), -2.3, -2.2, .5); c.tenta(ar('Bordo-japonês'), 2.3, -2.3, .5); c.tenta(ar('Cerejeira'), -2.4, .3, .45);
      c.tenta(P.torii(), -.2, -2.55, .5); c.tenta(P.areia(c.rnd), 1.2, 1.9, .75); const b = planta('Bambu', 5, c.rnd); b.scale.setScalar(1.6); c.tenta(b, -2.45, -1.1, .3); c.tenta(P.lanterna(), 2.5, .9, .2); } },
  outono: { topo: 0xa9b54a, borda: 'moitaL', terra: 0x7a5238, faixa: 0x5e3e2a, tufo: 0xc9a24a, flores: [0xf2865a, 0xf6d44a, 0xd8583a], part: 'folha',
    deco(c) { c.tenta(P.betula(c.rnd, PAL.laranja, 1.4), -2.3, -2.2, .4); c.tenta(P.betula(c.rnd, PAL.laranja, 1.1), -1.6, -2.55, .3); c.tenta(P.arvore(c.rnd, 'vermelho', 1.05, 'camadas'), 2.3, -2.3, .5); c.tenta(P.betula(c.rnd, PAL.ouro, 1.2), -2.45, -.8, .35); c.tenta(P.betula(c.rnd, PAL.laranja, 1), -2.45, .55, .35);
      [[2.4, 2.2], [2.1, 2.5], [-1.3, 2.5]].forEach(([x, z]) => c.tenta(P.abobora(c.rnd), x, z, .15)); c.tenta(P.montinhoFolhas(c.rnd), -1.5, -2.5, .2); c.tenta(P.montinhoFolhas(c.rnd), 1.2, -2.6, .2); } },
  inverno: { topo: 0xe4eef8, borda: 'rochaN', terra: 0x6a6a7a, faixa: 0x4e5468, tufo: 0xc8dcec, neve: 1, flores: [0xbfe3f7, 0xffffff], part: 'neve',
    deco(c) { c.tenta(P.pinheiro(c.rnd, 0x4f7f86, 1.35, true), -2.3, -2.2, .5); c.tenta(P.pinheiro(c.rnd, 0x4a7880, 1.1, true), 2.35, -2.3, .45); c.tenta(P.pinheiro(c.rnd, 0x58888e, .8, true), 1.8, -2.65, .3); c.tenta(P.arvoreSeca(c.rnd, true, 1.6), -2.4, -.7, .4); c.tenta(P.arvoreSeca(c.rnd, true, 1.2), -1.4, -2.5, .3);
      { const o = esc(P.iglu(), 1.25); [[2.1, 2.0], [-2.0, 2.1], [2.2, .2], [-2.1, -1.2], [.3, 2.3]].some(([x, z]) => c.tenta(o, x, z, .55)); } [[-2.4, .8], [2.55, -.9], [-1.0, -2.6], [-2.5, 2.4]].forEach(([x, z], i) => c.tenta(esc(P.gelinho(c.rnd), 1.5 + (i % 2) * .5), x, z, .22));
      c.tenta(P.pedra(c.rnd, 1, false, [0xc9d8e8, 0xdfe8f2]), 2.55, .6, .25); c.tenta(P.pedra(c.rnd, .8, false, [0xc9d8e8, 0xdfe8f2]), -1.6, 2.6, .2); } },
  floresta: { topo: 0x4f9550, borda: 'moitaE', terra: 0x5a3d2c, faixa: 0x3f2a1e, tufo: 0x4f8a4a, flores: [0xb9a3ea, 0x7dd3fc, 0xf5a9c3], part: 'brilho', magica: 1,
    deco(c) { c.tenta(P.arvore(c.rnd, 'musgo', 1.3, 'gota'), -2.3, -2.2, .5); c.tenta(P.arvore(c.rnd, 'azulado', 1.1, 'chorao'), -1.3, -2.55, .4); c.tenta(P.pinheiro(c.rnd, 0x3f8a5a, 1.4), 2.35, -2.3, .45); c.tenta(P.arvore(c.rnd, 'lilas', 1, 'facetada'), -2.4, -.8, .45);
      [[-1.4, -2.5], [2.5, -.9], [-2.5, 1.2], [1.2, -2.6]].forEach(([x, z], i) => { const o = P.cogGigante(c.rnd); o.scale.setScalar(1.6 + (i % 2) * .5); c.tenta(o, x, z, .35); }); [[2.4, 2.3], [-.9, -2.6]].forEach(([x, z]) => c.tenta(P.cristal(c.rnd), x, z, .2));
      for (let i = 0; i < 3; i++) c.tenta(planta('Samambaia', 5, c.rnd), -2.5 + i * .4, 2.4 - i * .3, .25); } },
  bruxas: { topo: 0x4d6a33, borda: 'moitaR', terra: 0x4a3328, faixa: 0x2e1f18, tufo: 0x5f7040, flores: [0xf2862a, 0x9b5de5, 0x7c3aed], part: 'folha', magica: 1,
    deco(c) { [[-2.3, -2.2, 1.5], [2.3, -2.3, 1.2], [-2.45, .3, 1.05]].forEach(([x, z, e]) => c.tenta(P.arvoreSeca(c.rnd, false, e, 0x3b2c3f), x, z, .4)); [[-1.3, -2.5], [-.7, -2.6], [1.2, -2.5], [2.5, -1.1], [-2.5, -1.2]].forEach(([x, z]) => c.tenta(esc(P.lapide(c.rnd), 1.7), x, z, .15));
      [[2.4, 2.3], [2.1, 2.55], [-2.4, 1.6], [1.6, -2.6], [-2.5, 2.4]].forEach(([x, z]) => c.tenta(esc(P.aboboraLuz(c.rnd), 1.9), x, z, .15)); c.tenta(esc(P.caldeirao(), 1.5), 2.45, .9, .25); const m = P.morcegos(); m.position.set(0, .2, -1); c.poe(m, 0, -1); } },
  natal: { topo: 0xf8f5ef, borda: 'rochaN', terra: 0x7a5a48, faixa: 0x5e4a3a, tufo: 0x4f9a5a, neve: 1, flores: [0xd8323a, 0xf2c14a, 0x3fa65a], part: 'neve',
    deco(c) { c.tenta(P.pinheiroNatal(c.rnd, 1.9), -2.15, -2.05, .7); c.tenta(P.pinheiroNatal(c.rnd, 1.05), 2.35, -2.35, .4); c.tenta(P.pinheiroNatal(c.rnd, .8), -2.5, .6, .3);
      { const o = esc(P.casaGengibre(), 1.9); [[2.05, 1.95], [-2.0, 2.0], [2.2, .3], [.2, 2.3], [-2.1, -1.0]].some(([x, z]) => c.tenta(o, x, z, .55)); }
      [[-1.2, -2.3], [-1.55, -1.45], [-.95, -1.75], [-2.45, -1.05], [-.7, -2.5]].forEach(([x, z]) => c.tenta(esc(P.presente(c.rnd), 1.9), x, z, .14)); [[2.6, .1], [2.6, -.9], [-2.6, 2.6], [-1.5, 2.65]].forEach(([x, z]) => c.tenta(esc(P.bengala(), 1.8), x, z, .1));
      [[1.1, -2.6], [-2.6, -.2]].forEach(([x, z]) => c.tenta(esc(P.posteNatal(), 1.9), x, z, .12)); c.tenta(P.boneco(), .6, 2.5, .3); } },
  pascoa: { topo: 0x8fd46a, borda: 'moitaP', terra: 0x8a5d3e, faixa: 0x6b4630, tufo: 0x9fdc7a, flores: [0xf9c0d3, 0xfde68a, 0xc4b5fd, 0xffffff], part: 'petala',
    deco(c) { c.tenta(P.arvore(c.rnd, 'rosa', 1.15, 'chapeu'), -2.3, -2.2, .5); c.tenta(P.arvore(c.rnd, 'lima', .95, 'bola'), 2.35, -2.3, .4); c.tenta(P.arvore(c.rnd, 'lilas', 1, 'coluna'), -2.45, .4, .35);
      [[-1.3, -2.5], [1.3, -2.55], [2.5, -1.1], [-2.5, -1.1], [2.45, 2.3], [-2.4, 2.4]].forEach(([x, z]) => { const o = P.ovo(c.rnd); o.scale.setScalar(2.3 + c.rnd() * .7); c.tenta(o, x, z, .22); }); c.tenta(esc(P.cesta(c.rnd), 1.9), 2.5, 1.2, .2);
      [[-.6, -2.6], [.4, -2.6], [2.6, .3]].forEach(([x, z]) => c.tenta(esc(P.cenoura(), 2), x, z, .08)); } },
};
// onde cada enfeite gosta de ficar: [x, z, raio]
const LUGAR = { pergola: [[1.5, -1.3, .85]], lago: [[1.55, .75, .95]], moinho: [[2.25, -2.25, .6], [-2.2, 2.1, .6]], fogueira: [[-1.25, 1.1, .55], [-1.1, -1.2, .55]], balanco: [[-1.3, 1.65, .55], [1.9, 2.0, .55], [-1.2, -1.3, .55]],
  fonte: [[-1.1, -1.2, .45], [0, -1.6, .45], [-1.2, 1.2, .45]], pedras: [[-1.0, -1.15, .5], [-.9, 1.3, .5], [1.0, 2.2, .5]], banco: [[1.4, -1.7, .45], [-1.3, -1.0, .45], [1.2, 2.1, .45]], passarinho: [[.1, -2.3, .2], [-1.2, -2.35, .2]],
  catavento: [[2.55, 1.05, .15], [2.6, -.6, .15]], cogumelos: [[-2.1, -.15, .25], [-.8, .9, .25]], lanterna: [[.85, -.85, .2], [-.75, .8, .2]], espantalho: [[2.3, 2.2, .25], [-2.0, 2.2, .25]], colmeia: [[-2.2, 1.6, .25], [2.4, -1.0, .25]] };
const ANI_LUGAR = { coelho: [-1.2, .8], gato: [-.9, -1.55], cachorro: [-.6, 1.6], ovelha: [1.0, -.6], galinha: [-1.4, -.4], raposa: [1.4, 1.4], esquilo: [-1.5, -1.6], tartaruga: [.7, 2.0], caranguejo: [2.35, 1.3], pinguim: [-.9, 2.0], coruja: [2.6, -1.6], pato: [1.2, .2], porco: [.8, -1.2], urso: [-1.3, 1.3], rena: [1.3, -1.6], lagarto: [-.4, 1.9], borboletas: [0, 0], passaros: [0, 0], abelhas: [-.9, 1.0] };
// tamanho que cada coisa ocupa no chão
const RAIO = { pergola: .85, lago: .9, moinho: .55, fogueira: .45, balanco: .5, fonte: .42, pedras: .42, banco: .35, passarinho: .2, catavento: .15, cogumelos: .22, lanterna: .2, espantalho: .25, colmeia: .22, poste: .14, cerca: .45, luzes: .2 };
const ARV = /Ipê|Laranjeira|Macieira|Limoeiro|Jabuticabeira|Carvalho|Cerejeira|Bordo|Coqueiro|Bananeira|Pinheiro|Mangue|Algodão-doce/;
// v211 · enfeites das datas especiais (antes eram ambientes)
Object.assign(P, {
  arvoreNatal: rnd => P.pinheiroNatal(rnd, 1.2), casaDoce: () => esc(P.casaGengibre(), 1.6), bonecoNeve: () => P.boneco(),
  presentes: rnd => G(...[[0, 0], [.16, .1], [-.1, .15]].map(([x, z], i) => em(esc(P.presente(rnd), 1.9 - i * .3), x, 0, z))),
  aboboras: rnd => G(...[[0, 0, 1.9], [.2, .12, 1.4], [-.16, .16, 1.2]].map(([x, z, k]) => em(esc(P.aboboraLuz(rnd), k), x, 0, z))),
  caldeiraoB: () => esc(P.caldeirao(), 1.5), lapides: rnd => G(...[[0, 0], [.26, .05], [-.24, .08]].map(([x, z]) => em(esc(P.lapide(rnd), 1.6), x, 0, z))),
  ovosPascoa: rnd => G(...[[0, 0], [.14, .1], [-.12, .12], [.04, -.14]].map(([x, z]) => { const o = P.ovo(rnd); o.scale.setScalar(2.2 + rnd() * .6); return em(o, x, 0, z); })),
  cestaPascoa: rnd => esc(P.cesta(rnd), 1.9) });
Object.assign(RAIO, { arvoreNatal: .45, casaDoce: .5, bonecoNeve: .3, presentes: .25, aboboras: .25, caldeiraoB: .25, lapides: .3, ovosPascoa: .22, cestaPascoa: .2 });
const DECO_R = {};
function raioDe(k) { const [t, id] = k.split(':'); if (k === 'atual') return .6; if (t === 'deco') return Math.min(.5, DECO_R[k] || .3); if (t === 'jd') return RAIO[id] || .3; if (t === 'pl') return ARV.test(id) ? .42 : .22; if (t === 'ani') return id === 'peixes' ? .75 : .2; return .3; }
function fazerCoisa(e, rnd, B, op, mundo, toques) { const [t, id] = e.k.split(':'), pula = g => { g.userData.toque = () => toques.push({ t: 0, alvo: g, tipo: 'pula' }); return g; };
  if (e.k === 'atual') { const pl = op.planta || {}, g = G(canteiroDe(B)), p = planta(pl.nome || '', pl.st || 0, rng(3), pl.sede); p.scale.setScalar(ARV.test(pl.nome || '') ? 1.25 : 1.7); p.position.y = .07; vento(p, .03, 1.5); g.add(p);
    p.userData.toque = () => toques.push({ t: 0, alvo: p, tipo: 'pula' }); p.userData.nome = pl.nome || ''; g.userData.plv = p; g.userData.nome = pl.nome || ''; return g; }
  if (t === 'pl') { const arv = ARV.test(id), p = planta(id, 5, rng(id.length * 7 + (+e.k.split(':')[2] || 0) * 13)); p.scale.setScalar(arv ? .9 : 1.15); const g = pula(G(p, ao(raioDe(e.k)))); g.userData.nome = id; return arv ? vento(g, .02) : g; }
  if (t === 'ani') { if (id === 'peixes') { const g = G(P.lago(rnd)), f = ANIMAIS.peixes({ x: 0, z: 0 }); g.add(f); g.userData.nome = 'peixes'; g.position.set(e.x, 0, e.z); g.rotation.y = (e.r || 0) * Math.PI / 180; g.userData.mover = (x, z) => { g.position.x = x; g.position.z = z; }; return g; }
    const a = ANIMAIS[id]; if (!a) return null; const o = pintaBicho(a({ x: e.x, z: e.z, semente: id.length * 13 + (e.k.length * 7), noite: () => mundo.userData.noite, raio: .7 }), id, (op.cores || {})[e.k] || 0); o.userData.nome = id;
    if (!/borboletas|passaros|abelhas|vagalumes/.test(id)) { o.scale.setScalar(1.6); if (id === 'galinha') { o.scale.setScalar(1); o.children.forEach(c => c.scale.setScalar(1.6)); } }
    if (id === 'sapo') o.scale.setScalar(1.5); o.userData.mover = (x, z) => { if (o.userData.irPara) o.userData.irPara(x, z); else { o.position.x = x; o.position.z = z; } }; return o; }
  if (t === 'jd') { let o; if (id === 'pedras') o = G(...[[0, 0, 1.4], [.32, -.2, 1], [-.22, -.3, .8], [.15, .3, .7]].map(([x, z, s]) => em(P.pedra(rnd, s), x, 0, z)));
    else if (id === 'cerca') { const c = P.cerca(6, B.neve ? 0xe9e2d6 : 0xf7f3ec); c.position.x = -.425; o = G(c); } else if (id === 'luzes') o = P.varal(new THREE.Vector3(-.85, 1.15, 0), new THREE.Vector3(.85, 1.15, 0));
    else if (id === 'poste') o = P.poste(); else if (id === 'lago') o = P.lago(rnd); else if (P[id]) o = P[id](rnd); else return null; const g = o.userData.toque ? G(o) : pula(G(o)); g.userData.nome = id; return g; }
  return null; }
/* neve leve por cima: nas faces viradas para o céu, a cor puxa para o branco (só nos ambientes de neve) */
const NEVE_M = new Map();
function nevar(o) { if (!o || /lago|peixes|gelo/.test(o.userData.nome || '') || /lago|peixes/.test(o.userData.k || '')) return o;
  o.traverse(x => { if (!x.isMesh || x.userData.olho || !x.material || Array.isArray(x.material)) return; const m = x.material; if (!m.isMeshStandardMaterial || m.transparent || (m.emissive && m.emissive.getHex()) || m.userData.neve) return;
    let n = NEVE_M.get(m); if (!n) { n = m.clone(); n.userData = Object.assign({}, m.userData, { neve: 1 });
      n.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  float nvY = (vec4(normal, 0.0) * viewMatrix).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .97, 1.0), smoothstep(.8, .97, nvY) * .8);'); };
      n.customProgramCacheKey = () => 'neve'; NEVE_M.set(m, n); } x.material = n; }); return o; }
// v207 · mar vivo: espuma rendada que respira em volta da ilha, ondinhas finas que chegam pelo mar,
// lâmina d'água com espuma subindo um pouco na beira da praia, e reflexos do sol mexendo na água
function texRenda() { if (TX.renda) return TX.renda; const c = document.createElement('canvas'); c.width = 512; c.height = 32; const x = c.getContext('2d'), r = rng(9), gr = x.createLinearGradient(0, 0, 0, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.25, 'rgba(255,255,255,.95)'); gr.addColorStop(.55, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 512, 32);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { x.globalAlpha = .5 + r() * .5; x.beginPath(); x.ellipse(r() * 512, 4 + r() * 24, 1.5 + r() * 5, 1 + r() * 2.6, r() * .6, 0, 6.283); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return (TX.renda = t); }
function faixaLote(C, du, nr) { const nu = Math.ceil(C.P / du) + 1, qs = [], pos = new Float32Array(nu * nr * 3), uv = new Float32Array(nu * nr * 2), nn = new Float32Array(nu * nr * 3), idx = [];
  for (let i = 0; i < nu; i++) { const u = Math.min(C.P, i * du); qs.push(C.em(u)); for (let j = 0; j < nr; j++) { uv[(i * nr + j) * 2] = u / 2.2; uv[(i * nr + j) * 2 + 1] = j / (nr - 1); nn[(i * nr + j) * 3 + 1] = 1; } }
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nr - 1; j++) { const a = i * nr + j, b = a + nr; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setIndex(idx);
  const poe = (fd, y) => { for (let i = 0; i < nu; i++) { const q = qs[i]; for (let j = 0; j < nr; j++) { const d = fd(i, j), k = (i * nr + j) * 3; pos[k] = q.x + q.nx * d; pos[k + 1] = y; pos[k + 2] = q.z + q.nz * d; } } g.attributes.position.needsUpdate = true; };
  return { g, poe }; }
function vidaMar(tam, coisas, RB, mar) { const g = G(), e = tam / 2, C = contorno(tam, RB), WY = -.105, tx = texRenda(), nt = () => g.parent && g.parent.userData.noite ? .45 : 1;
  const matR = op => new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: op, side: THREE.DoubleSide });
  // reflexos do sol na água
  if (mar) { const U = { uT: { value: 0 } }; g.userData.U = U; mar.material.onBeforeCompile = sh => { sh.uniforms.uT = U.uT; sh.vertexShader = 'varying vec3 vMw;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vMw = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'uniform float uT; varying vec3 vMw;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vMw.xz; float a = sin(p.x * 3.6 + uT * .9 + sin(p.y * 2.9 - uT * .6) * 1.7), b = sin(p.y * 4.1 - uT * .7 + sin(p.x * 2.6 + uT * .5) * 1.5);
    diffuseColor.rgb += vec3(.26, .3, .3) * smoothstep(.6, 1., a * b); }`); }; mar.material.customProgramCacheKey = () => 'marv7'; mar.material.needsUpdate = true; }
  // espuma rendada colada na ilha, respirando
  const bo = faixaLote(C, .06, 2), borda = new THREE.Mesh(bo.g, matR(.85)); borda.renderOrder = 3; g.add(borda);
  // ondinhas finas chegando pelo mar
  const ond = [0, 1].map(n => { const f = faixaLote(C, .06, 2), m = new THREE.Mesh(f.g, matR(0)); m.renderOrder = 3; g.add(m); return { f, m, n }; });
  // beira da praia (lado de fora em x): lâmina d'água + espuma na frente
  const nz = 40, zl = e - RB - .02, lam = new THREE.PlaneGeometry(1, 1, 1, nz).rotateX(-Math.PI / 2), lp = lam.attributes.position;
  const lamina = new THREE.Mesh(lam, new THREE.MeshBasicMaterial({ color: 0xbff3ee, transparent: true, opacity: 0, depthWrite: false })); lamina.renderOrder = 4; g.add(lamina);
  const fg = new THREE.PlaneGeometry(1, 1, 1, nz).rotateX(-Math.PI / 2), fp = fg.attributes.position, fuv = fg.attributes.uv; for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getY(i) * 6, fuv.getX(i));
  const frente = new THREE.Mesh(fg, matR(0)); frente.renderOrder = 5; g.add(frente);
  const nb = 26, bp = new Float32Array(nb * 3), rb = rng(21); for (let i = 0; i < nb; i++) { const q = C.em(rb() * C.P), d = .12 + rb() * .5; bp[i * 3] = q.x + q.nx * d; bp[i * 3 + 1] = WY + .003; bp[i * 3 + 2] = q.z + q.nz * d; }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); const brilho = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xffffff, size: .04, transparent: true, opacity: .8, depthWrite: false })); g.add(brilho);
  const an = aneisAgua(g, 10, 0xffffff, .6), rs = respingos(g, 14); let prox = 0; const P_ONDA = 6.4;
  g.userData.tick = (s, dt = .016) => { const k0 = nt(); if (g.userData.U) g.userData.U.uT.value = s;
    const resp = .5 + .5 * Math.sin(s * 1.1); bo.poe((i, j) => j ? .07 + resp * .06 + Math.sin(i * .21 + s * .8) * .012 : -.005, WY + .004); borda.material.opacity = (.55 + .3 * (1 - resp)) * k0;
    ond.forEach(o => { const c = ((s / P_ONDA) + o.n * .5) % 1, d = .62 - c * .55; o.f.poe((i, j) => d + (j ? .035 + .02 * (1 - c) : 0) + Math.sin(i * .17 + o.n * 2 + s * .3) * .02, WY + .003); o.m.material.opacity = Math.sin(c * Math.PI) * .45 * k0; });
    // beira: chega rápido, sobe só um pouco e volta devagar
    const c = (s % P_ONDA) / P_ONDA, chega = c < .3, k = chega ? 1 - Math.pow(1 - c / .3, 3) : Math.max(0, 1 - Math.pow((c - .3) / .55, 1.3)), alc = .02 + k * .34;
    for (let i = 0; i < lp.count; i++) { const ix = i % 2, iz = (i - ix) / 2, zz = -zl + iz / nz * 2 * zl, fr = alc + Math.sin(zz * 3.3 + s * .7) * .03 * k + Math.sin(zz * 8.1 - s) * .012;
      lp.setXYZ(i, ix ? e + .04 : e - fr, .013, zz); fp.setXYZ(i, e - fr + (ix ? .055 : -.015), .015, zz); }
    lp.needsUpdate = fp.needsUpdate = true; lamina.material.opacity = (chega ? .45 : .45 * k) * k0; frente.material.opacity = (chega ? .9 : .9 * k) * k0; lamina.visible = frente.visible = k > .01;
    brilho.material.opacity = (.3 + Math.abs(Math.sin(s * 2.3)) * .5) * k0;
    prox -= dt; if (prox < 0) { prox = .28; coisas.children.forEach(o => { const id = (o.userData.k || o.userData.nome || '').replace('ani:', ''); if (!/caranguejo|tartaruga|pato|pinguim|cachorro|gato|coelho|porco|galinha|ovelha|raposa|urso|lagarto|esquilo|rena/.test(id)) return;
      const x = o.position.x, z = o.position.z; if (x > e - alc - .04 && Math.abs(z) < zl) { an.solta(x, .03, z, .1 + Math.random() * .05, 1.1); if (Math.random() < .35) rs.solta(x, .04, z, 3, .6); } }); }
    an.tick(dt); rs.tick(dt); };
  return g; }
// o canteiro combina com o chão: areia na praia, terra avermelhada no deserto
function canteiroDe(B) { const c = B.mar ? [0xf4ecdc, 0xd8b47c, 0xe6d3ae] : B.rola ? [0xe2b07a, 0xc27e4a, 0xd49a66] : [B.neve ? 0xe6edf5 : 0xd8d2c8, 0x6b4a33, 0xe9e7ee]; return P.canteiroRedondo(c[0], c[1], c[2]); }
// v206 · contorno do lote com cantos redondos: ponto e direção para fora ao longo da beirada
function contorno(tam, R) { const h = tam / 2 - R, L = 2 * h, A = Math.PI * R / 2, P = 4 * (L + A);
  const em1 = u => { u = ((u % P) + P) % P; const lado = Math.floor(u / (L + A)), k = u - lado * (L + A); let x, z, nx, nz;
    if (k < L) { const t = -h + k; [x, z, nx, nz] = [[h + R, t, 1, 0], [-t, h + R, 0, 1], [-h - R, -t, -1, 0], [t, -h - R, 0, -1]][lado]; }
    else { const a0 = [0, Math.PI / 2, Math.PI, Math.PI * 1.5][lado], a = a0 + (k - L) / R, cx = [h, -h, -h, h][lado], cz = [h, h, -h, -h][lado]; nx = Math.cos(a); nz = Math.sin(a); x = cx + nx * R; z = cz + nz * R; }
    return { x, z, nx, nz }; };
  return { P, em: em1 }; }
const dentroR = (x, z, tam, R, m = 0) => { const h = tam / 2 - R, qx = Math.max(Math.abs(x) - h, 0), qz = Math.max(Math.abs(z) - h, 0); return Math.abs(x) <= tam / 2 - m && Math.abs(z) <= tam / 2 - m && Math.hypot(qx, qz) <= R - m; };
// v206 · borda viva: lábio de grama ondulado que escorre pela terra, pedrinhas e raízes no barranco
function bordaViva(mundo, B, tam, rnd, R) {
  const top = B.neve ? 0xf4f7fb : B.topo, ps = [], rs = [], gotas = !B.rola && !B.mar, C = contorno(tam, R), fora = q => false;
  const ori = (m, q, k) => { m.rotation.y = Math.atan2(-q.nz, q.nx); m.scale.x *= k; return m; };
  const pedraCor = new THREE.Color(B.terra).lerp(new THREE.Color(0xe4ddd2), .62);
  for (let u = 0; u < C.P; u += .085 + rnd() * .06) { const q = C.em(u); if (fora(q)) continue; const r = .06 + rnd() * .04, o = -.02;
    ps.push(ori(em(esfera(r, tom(top, (rnd() - .4) * .08).getHex(), 1, .6, 1, 12), q.x + q.nx * o, -.085 - rnd() * .015, q.z + q.nz * o), q, .62));
    if (gotas && rnd() < .55) { const h = .02 + rnd() * rnd() * .22, rr = .028 + rnd() * .022, o2 = -.006 + rr * .3;
      ps.push(ori(em(capsula(rr, h, tom(top, -.02 - rnd() * .06).getHex()), q.x + q.nx * o2, -.1 - h / 2, q.z + q.nz * o2), q, .45)); } }
  for (let i = 0; i < 22; i++) { const q = C.em(rnd() * C.P); if (fora(q)) continue; const w = .08 + rnd() * .09, m = rocha(rnd, w, .05 + rnd() * .05, .045, 0);
    m.material = mat(tom(pedraCor.getHex(), (rnd() - .5) * .14).getHex()); m.position.set(q.x - q.nx * .016, -.3 - rnd() * .5, q.z - q.nz * .016); m.rotation.set(0, Math.atan2(q.nx, q.nz), (rnd() - .5) * .6); rs.push(m); }
  if (gotas) for (let i = 0; i < 8; i++) { const u = rnd() * C.P, a = C.em(u), b = C.em(u + .05), c = C.em(u - .02), o = .004;
    ps.push(tubo([[a.x + a.nx * o, -.1, a.z + a.nz * o], [b.x + b.nx * o, -.18, b.z + b.nz * o], [c.x + c.nx * o, -.27 - rnd() * .1, c.z + c.nz * o]], .007, tom(B.terra, .35).getHex(), 10, 5)); }
  if (ps.length) { const m = juntar(ps); m.material.roughness = .92; m.castShadow = true; m.receiveShadow = true; mundo.add(m); }
  if (rs.length) { const m = juntar(rs, { plano: true }); m.castShadow = true; mundo.add(m); }
}
// v206 · grama viva: tufinhos finos espalhados pelo chão balançando com o vento (um único desenho instanciado)
function laminas() { const pos = [], col = [], idx = []; let v = 0;
  for (let k = 0; k < 4; k++) { const a = k * 1.7 + .3, h = .05 + (k % 2) * .025, w = .011, lean = .018 + (k % 3) * .006, ca = Math.cos(a), sa = Math.sin(a);
    [[0, -w], [0, w], [.5, -w * .6], [.5, w * .6], [1, 0]].forEach(([u, s]) => { const y = u * h, out = lean * u * u + .006; pos.push(ca * out - sa * s, y, sa * out + ca * s); const c = .82 + u * .38; col.push(c, c, c); });
    idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4); v += 5; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); return g; }
function gramaViva(B, tam, livre, rnd, R = .07) {
  if (B.neve || B.mar || B.rola || B.semGrama) return null;
  const n = FRACO ? 650 : 1300, m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9 }), U = { uT: { value: 0 } };
  m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT; sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n vec4 wq = instanceMatrix * vec4(0., 0., 0., 1.); float hq = position.y * 14.; hq *= hq; transformed.x += sin(uT * 1.7 + wq.x * 1.4 + wq.z * .8) * .012 * hq; transformed.z += cos(uT * 1.3 + wq.z * 1.2) * .007 * hq;\n#endif'); };
  const im = new THREE.InstancedMesh(laminas(), m, n), d = new THREE.Object3D(), c = new THREE.Color(); let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) { const x = (rnd() - .5) * (tam - .16), z = (rnd() - .5) * (tam - .16); if (!dentroR(x, z, tam, R, .08) || !livre(x, z, -.06)) continue;
    d.position.set(x, .012, z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.setScalar(.7 + rnd() * .7); d.updateMatrix(); im.setMatrixAt(k, d.matrix);
    im.setColorAt(k, c.set(B.tufo || B.topo).lerp(new THREE.Color(rnd() < .6 ? 0xd9f07a : 0x3f8a36), rnd() * .35)); k++; }
  im.count = k; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  const g = G(im); g.userData.tick = s => { U.uT.value = s; }; return g; }
// v206 · miudezas do chão: pedrinhas lisas e trevos
function pedrinhas(B, tam, livre, rnd, R = .07) { const n = B.neve ? 18 : 46, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .7 }), n), d = new THREE.Object3D(), c = new THREE.Color(); let k = 0;
  const base = B.rola || B.mar ? 0xf4ead8 : B.neve ? 0xc9d4e2 : 0xe6e1da;
  for (let i = 0; i < n * 4 && k < n; i++) { const x = (rnd() - .5) * (tam - .3), z = (rnd() - .5) * (tam - .3); if (!dentroR(x, z, tam, R, .15) || !livre(x, z, .01)) continue; const s = .012 + rnd() * .022;
    d.position.set(x, .012, z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.set(s * (1 + rnd() * .6), s * .5, s); d.updateMatrix(); im.setMatrixAt(k, d.matrix); im.setColorAt(k, c.set(base).offsetHSL(0, 0, (rnd() - .5) * .12)); k++; }
  im.count = k; im.castShadow = true; im.receiveShadow = true; return im; }
function montarMundo(op) {
  const B = BIOMAS[op.bioma] || BIOMAS.campo, tam = op.tam || 6, RB = .42, mundo = G(), coisas = G(), rnd = rng(op.semente || 11), ocup = [], toques = [];
  // lote: terra com lados retos, faixas e topo arredondado
  const solo = caixaRedonda(tam - .03, .86, tam - .03, RB - .015, new THREE.MeshStandardMaterial(op.semTex ? { color: tom(B.terra, -.03), roughness: .95 } : { map: texTerra(B.terra, B.faixa), roughness: .95 }), .02); solo.position.y = -.52; solo.castShadow = true; mundo.add(solo);
  if (B.banda) { const bd = caixaRedonda(tam - .03, .14, tam - .03, RB, mat(B.banda), .02); bd.position.y = -.45; mundo.add(bd); }
  const faixa = caixaRedonda(tam - .02, .12, tam - .02, RB - .01, mat(B.faixa), .02); faixa.position.y = -.9; faixa.castShadow = true; mundo.add(faixa);
  const topo = caixaRedonda(tam, .12, tam, RB, new THREE.MeshStandardMaterial(op.semTex ? { color: new THREE.Color(B.topo), roughness: .95 } : { map: texGrama(B.topo), roughness: .95 }), .025); topo.position.y = -.05; topo.receiveShadow = true; mundo.add(topo);
  if (!B.neve && !B.mar && !B.rola && !B.semGrama) { const bs = []; for (let i = 0; i < 90; i++) { const lado = i % 4, t = (rnd() - .5) * (tam - 2 * RB - .05), e = tam / 2 + .005, f = folha(.05 + rnd() * .05, .02, 0, -.9, 0, .9); f.material = new THREE.MeshStandardMaterial({ color: tom(B.topo, (rnd() - .5) * .2) }); f.rotation.order = 'YXZ';
    f.position.set(lado === 0 ? e : lado === 1 ? -e : t, -.005, lado === 2 ? e : lado === 3 ? -e : t); f.rotation.y = [0, Math.PI, -Math.PI / 2, Math.PI / 2][lado] + (rnd() - .5) * .6; f.rotation.z = -.4 - rnd() * .5; bs.push(f); } const borda = juntar(bs, { dupla: true }); borda.castShadow = true; mundo.add(borda); }
  if (B.neve) for (let i = 0; i < 26; i++) { const lado = i % 4, t = (rnd() - .5) * (tam - 2 * RB - .1), b = bolha(.12 + rnd() * .08, 0xf4f7fb, rnd, .05, 2); b.scale.y = .6; const e = tam / 2 + .01; b.position.set(lado === 0 ? e : lado === 1 ? -e : t, -.12, lado === 2 ? e : lado === 3 ? -e : t); mundo.add(b); }
  bordaViva(mundo, B, tam, rnd, RB);
  let mar = null; if (B.mar) { // v206: a praia é uma ilha, com o mar em volta
    const m = new THREE.MeshStandardMaterial({ color: 0x6cc4dc, roughness: .1, transparent: true, opacity: .78 }); mar = caixaRedonda(tam + 1.5, .32, tam + 1.5, RB + .75, m, .06); mar.position.set(0, -.27, 0); mar.userData.y0 = -.27; mar.receiveShadow = true; mundo.add(mar);
    { const g = mar.geometry, ps = g.attributes.position, cs = [], a = new THREE.Color(0xb4eef0), b = new THREE.Color(0x2f9ccc), c = new THREE.Color(); for (let i = 0; i < ps.count; i++) { const d = Math.max(Math.abs(ps.getX(i)), Math.abs(ps.getZ(i))), k = Math.min(1, Math.max(0, (d - tam / 2 + .05) / .8)); c.copy(a).lerp(b, Math.pow(k, .8)); cs.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); m.vertexColors = true; m.color.set(0xffffff); } // degradê: raso perto da areia, fundo longe
    const areia = caixaRedonda(tam + 1.46, .5, tam + 1.46, RB + .73, mat(0xe9cf9e), .03); areia.position.set(0, -.68, 0); mundo.add(areia);
    mar.userData.espuma = G(); mundo.add(vidaMar(tam, coisas, RB, mar)); }
  coisas.position.y = .02; mundo.add(coisas);
  const livre = (x, z, r) => Math.abs(x) < tam / 2 - .15 && Math.abs(z) < tam / 2 - .15 && ocup.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + r);
  const ocupa = (x, z, r) => ocup.push([x, z, r]);
  const poe = (o, x, z, ry = 0) => { o.position.x = x; o.position.z = z; if (ry) o.rotation.y = ry; coisas.add(o); return o; };
  const tenta = (o, x, z, r, ry) => { if (!livre(x, z, r)) return null; ocupa(x, z, r); return poe(o, x, z, ry); };
  const ctx = { rnd, tenta, livre, ocupa, poe };
  const tem = id => (op.itens || []).includes(id), ani = id => (op.animais || []).includes(id);
  let plv = null; const editaveis = [];
  if (op.mapa) { // cada coisa tem lugar e giro escolhidos pela pessoa (ou ganha um lugar livre na primeira vez)
    const novos = [], pos = op.mapa.filter(e => e.x != null), sem = op.mapa.filter(e => e.x == null);
    pos.forEach(e => ocupa(e.x, e.z, raioDe(e.k))); const vagas = []; for (let i = 0; i < 80; i++) { const a = i * 2.39996, r = .4 + Math.sqrt(i / 80) * 2.3; vagas.push([Math.cos(a) * r, Math.sin(a) * r]); }
    sem.forEach(e => { const r = raioDe(e.k), id = e.k.split(':')[1], pref = e.k.startsWith('jd:') && LUGAR[id] ? LUGAR[id].map(([x, z]) => [x, z]) : e.k === 'atual' ? [[0, 0]] : e.k.startsWith('ani:') && ANI_LUGAR[id] ? [ANI_LUGAR[id]] : [];
      const v = pref.concat(vagas).find(([x, z]) => livre(x, z, r)) || vagas[(novos.length * 7) % vagas.length]; e.x = +v[0].toFixed(2); e.z = +v[1].toFixed(2); e.r = e.r || 0; ocupa(e.x, e.z, r); novos.push(e); });
    op.mapa.forEach(e => { const o = fazerCoisa(e, rnd, B, op, mundo, toques); if (!o) return; o.userData.k = e.k; o.userData.e = e; if (!e.k.startsWith('ani:')) { o.position.x = e.x; o.position.z = e.z; o.rotation.y = (e.r || 0) * Math.PI / 180; } coisas.add(o); editaveis.push(o); if (o.userData.plv) plv = o.userData.plv; });
    if (novos.length && op.onAuto) op.onAuto(novos);
  } else {
  // centro: canteiro redondo com a planta atual + caminho
  poe(canteiroDe(B), 0, 0); ocupa(0, 0, .62);
  const pl = op.planta; plv = planta(pl ? pl.nome : '', pl ? pl.st : 0, rng(3), pl && pl.sede); plv.scale.setScalar(pl && ARV.test(pl.nome) ? 1.25 : 1.7);
  plv.position.y = .07; vento(plv, .03, 1.5); coisas.add(plv); plv.userData.toque = () => toques.push({ t: 0, alvo: plv, tipo: 'pula' }); plv.userData.nome = pl ? pl.nome : '';
  poe(P.pisadas(rnd, [[0, 2.6], [.08, 2.2], [-.06, 1.82], [.05, 1.44], [-.04, 1.06]], B.neve ? 0xdfe6ee : B.mar || B.rola ? 0xf7efe0 : 0xf1ede6), 0, 0); [[0, 2.6], [0, 2.2], [0, 1.82], [0, 1.44], [0, 1.06]].forEach(([x, z]) => ocupa(x, z, .2));
  // enfeites comprados
  const temLago = tem('lago') || ani('peixes') || ani('sapo');
  if (tem('poste')) { poe(P.poste(), .5, 2.55); poe(P.poste(), -.5, 2.55); ocupa(.5, 2.55, .12); ocupa(-.5, 2.55, .12); }
  if (tem('moinho')) LUGAR.moinho.some(([x, z, r]) => tenta(P.moinho(), x, z, r, -.5));
  if (tem('pergola')) { const pg = tenta(P.pergola(), 1.5, -1.3, .85); if (pg && tem('banco')) { const b = P.banco(); b.position.set(0, 0, .05); pg.add(b); } }
  if (temLago) { const lg = tenta(P.lago(rnd), 1.55, .75, .95); if (lg) { lg.userData.nome = 'lago'; if (ani('peixes')) coisas.add(ANIMAIS.peixes({ x: 1.55, z: .75 })); if (ani('sapo')) { const s = ANIMAIS.sapo({ x: .7, z: .6 }); s.scale.setScalar(1.5); s.userData.nome = 'sapo'; coisas.add(s); } } }
  ['fogueira', 'balanco', 'fonte', 'pedras', 'banco', 'passarinho', 'catavento', 'cogumelos', 'lanterna', 'espantalho', 'colmeia'].forEach(id => { if (!tem(id) || (id === 'banco' && tem('pergola'))) return;
    const mk = () => id === 'pedras' ? G(...[[0, 0, 1.4], [.32, -.2, 1], [-.22, -.3, .8], [.15, .3, .7]].map(([x, z, s]) => em(P.pedra(rnd, s), x, 0, z))) : P[id](rnd);
    LUGAR[id].some(([x, z, r]) => tenta(mk(), x, z, r, id === 'banco' ? -.4 : 0)); });
  if (tem('cerca')) { poe(P.cerca(8, B.neve ? 0xe9e2d6 : 0xf7f3ec), -2.8, 2.6, Math.PI / 2); poe(P.cerca(8, B.neve ? 0xe9e2d6 : 0xf7f3ec), 1.3, 2.8); }
  if (tem('luzes')) coisas.add(P.varal(new THREE.Vector3(-2.75, 1.55, -2.75), new THREE.Vector3(2.75, 1.4, -2.75)));
  // coleção: tudo que já floresceu vai sendo plantado no lote
  const vagas = []; for (let i = 0; i < 60; i++) { const a = i * 2.39996, r = .9 + Math.sqrt(i / 60) * 1.9; vagas.push([Math.cos(a) * r, Math.sin(a) * r]); }
  (op.colecao || []).slice(-24).forEach(nome => { const arv = ARV.test(nome), r = arv ? .42 : .22;
    const v = vagas.find(([x, z]) => livre(x, z, r)); if (!v) return; ocupa(v[0], v[1], r); const p = planta(nome, 5, rng(nome.length * 7 + vagas.indexOf(v))); p.scale.setScalar(arv ? .9 : 1.15); const g = G(p, ao(r)); g.userData.toque = () => toques.push({ t: 0, alvo: g, tipo: 'pula' }); g.userData.nome = nome; poe(arv ? vento(g, .02) : g, v[0], v[1]); });
  }
  // v207 · enfeites do ambiente também podem ser mexidos: cada tentativa ganha um nome fixo (deco:n)
  let nDeco = 0; const tiposFalta = {}, decos = [], tentaD = (o, x, z, r, ry) => { const k = 'deco:' + (nDeco++), res = tenta(o, x, z, r, ry); if (res) decos.push([res, k, r]); return res; }; ctx.tenta = tentaD;
  B.deco(ctx);
  if (B.borda) for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, t = (rnd() - .5) * (tam - .5), lado = i % 4, e = tam / 2 - .3 - rnd() * .25, x = lado < 2 ? (lado ? -e : e) : t, z = lado < 2 ? t : (lado === 2 ? -e : e);
    if (lado === 0 && z > -1 && z < 3 && B.mar) continue; const k = B.borda, r = .16 + rnd() * .1;
    const o = typeof k === 'function' ? k(r, i, rnd) : k === 'moita' ? sombra(G(moita(r, [0x5fae45, 0x4f9e3c, 0x72bd52][i % 3], rnd), ao(r * 1.6))) : k === 'moitaL' ? sombra(G(moita(r, [0xe8803a, 0xd8683a, 0xf2a04a][i % 3], rnd), ao(r * 1.6))) : k === 'moitaE' ? sombra(G(moita(r, [0x3f8a4a, 0x356f3f, 0x4f9a58][i % 3], rnd), ao(r * 1.6))) : k === 'moitaR' ? sombra(G(moita(r, [0x4b3a6b, 0x3a4a2f, 0x5b4a7a][i % 3], rnd), ao(r * 1.6))) : k === 'moitaP' ? sombra(G(moita(r, [0x7cc860, 0xf5b5cf, 0x8fd46a, 0xc4b5fd][i % 4], rnd), ao(r * 1.6))) : k === 'rochaN' ? P.pedra(rnd, 1.3, false, [0xe9eef4, 0xdfe6ee]) : P.pedra(rnd, 1.2, false, [0xd99a6a, 0xc9895a, 0xe3a878]);
    o.userData.tipo = o.userData.tipo || (typeof k === 'string' && /^rocha/.test(k) ? 'pedra' : 'moita'); tentaD(o, x, z, r); }
  ctx.tenta = tenta;
  decos.forEach(([o, k, r]) => { if (!o.parent || o.userData.k || o.userData.casa || ANIMAIS[o.userData.nome]) return; const ov = (op.deco || {})[k]; DECO_R[k] = r;
    const e = { k, x: +o.position.x.toFixed(2), z: +o.position.z.toFixed(2), r: Math.round(o.rotation.y * 180 / Math.PI) }; Object.assign(o.userData, { k, e, deco: 1, d0: Object.assign({}, e) });
    if (ov && !Array.isArray(ov)) { if (!ov.t && o.userData.tipo) tiposFalta[k] = o.userData.tipo; coisas.remove(o); return; } if (Array.isArray(ov)) { e.x = ov[0]; e.z = ov[1]; e.r = ov[2] || 0; o.position.x = e.x; o.position.z = e.z; o.rotation.y = e.r * Math.PI / 180; ocupa(e.x, e.z, r); } });
  if (!op.mapa && !(op.colecao || []).length && B.flores) { ctx.tenta(P.canteiro(rnd, 1.1, .45, B.flores), -1.4, 1.6, .6); }
  for (let i = 0; i < (B.neve || B.rola || B.mar || B.semGrama ? 110 : 60); i++) { const x = (rnd() - .5) * (tam - .4), z = (rnd() - .5) * (tam - .4); if (!livre(x, z, .08)) continue; poe(rnd() < .25 && !B.neve && !B.rola && !B.mar && !B.semGrama ? P.florzinha(rnd, B.flores[i % B.flores.length]) : P.tufo(rnd, B.tufo), x, z); }
  { const gv = gramaViva(B, tam, livre, rng(91), RB); if (gv) mundo.add(gv); mundo.add(pedrinhas(B, tam, livre, rng(57), RB)); }
  // animais
  if (!op.mapa) Object.keys(ANI_LUGAR).forEach(id => { if (!ani(id)) return; const [x, z] = ANI_LUGAR[id]; const a = ANIMAIS[id]({ x, z, semente: id.length * 13, noite: () => mundo.userData.noite, raio: .7 }); a.userData.nome = id; if (!/borboletas|passaros|abelhas|vagalumes/.test(id)) { a.scale.setScalar(1.6); if (id === 'galinha') { a.scale.setScalar(1); a.children.forEach(c => c.scale.setScalar(1.6)); } } coisas.add(a); });
  if (B.rola) coisas.add(P.rolante(rnd));
  if (B.neve) coisas.children.forEach(o => { if (String(o.userData.k || '').startsWith('ani:') || ANIMAIS[o.userData.nome]) return; nevar(o); });
  const vidaM = { bichos: () => { const l = []; coisas.traverse(x => { if (x.userData.casa) l.push(x); }); return l; },
    tam, livre: (x, z) => livre(x, z, .14),
    ponto: (casa, r, longe) => { const ps = coisas.children.filter(o => !o.userData.casa && !String(o.userData.k || '').startsWith('ani:') && !ANIMAIS[o.userData.nome] && (o.userData.nome || o.userData.k) && Math.hypot(o.position.x - casa.x, o.position.z - casa.y) < (longe ? 99 : 1.5));
      if (!ps.length) return null; const o = ps[Math.floor(r() * ps.length)], lg = o.userData.nome === 'lago' || o.userData.k === 'jd:lago'; return [o.position.x, o.position.z, lg ? .95 : .24]; } };
  coisas.traverse(x => { if (x.userData.casa) x.userData.mundo = vidaM; });
  if (op.bioma === 'doces') { const fs = []; mundo.traverse(o => { if (o.userData.folhas) fs.push(o); }); fs.forEach(o => o.parent.remove(o)); } // algodão-doce não tem folha
  return { mundo, coisas, B, mar, toques, plv, editaveis, livre, ocupa, vidaM, deco: op.deco || {}, tiposFalta };
}
// partículas que caem (pétalas, folhas, neve) ou sobem (brilhos)
function particulas(tipo, n, tam) { const cor = { petala: 0xf9c0d3, folha: 0xe8803a, neve: 0xffffff, brilho: 0xd9f99d, brasa: 0xff8a3a }[tipo], sobe = tipo === 'brilho' || tipo === 'brasa';
  const geo = tipo === 'neve' ? new THREE.SphereGeometry(.025, 8, 6) : sobe ? new THREE.SphereGeometry(.018, 6, 5) : new THREE.SphereGeometry(.04, 8, 6);
  const m = sobe ? new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .9 }) : new THREE.MeshStandardMaterial({ color: cor, roughness: .6 });
  const im = new THREE.InstancedMesh(geo, m, n), d = new THREE.Object3D(), r = rng(5), ps = [...Array(n)].map(() => ({ x: (r() - .5) * tam, y: r() * 3, z: (r() - .5) * tam, f: r() * 6, v: .2 + r() * .25 }));
  if (tipo === 'folha') { const cs = [0xe8803a, 0xd8583a, 0xf2b84a]; ps.forEach((p, i) => im.setColorAt(i, new THREE.Color(cs[i % 3]))); }
  im.userData.tick = (s, dt) => { ps.forEach((p, i) => { if (sobe) { p.y += dt * p.v * .4; if (p.y > 2.2) p.y = 0; } else { p.y -= dt * p.v * (tipo === 'neve' ? .9 : .6); if (p.y < 0) { p.y = 3; p.x = (r() - .5) * tam; p.z = (r() - .5) * tam; } }
    d.position.set(p.x + Math.sin(s + p.f) * .25, p.y, p.z + Math.cos(s * .8 + p.f) * .2); d.rotation.set(s * 2 + p.f, s + p.f, 0); const k = 1; d.scale.set(k, tipo === 'petala' || tipo === 'folha' ? .3 : k, k * (tipo === 'folha' ? 1.4 : 1)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.instanceMatrix.needsUpdate = true; if (sobe) m.opacity = .5 + Math.sin(s * 3) * .4; };
  im.castShadow = false; return im; }
function nuvens(rnd) { const g = G(); const ns = [0, 1, 2].map(i => { const n = G(); for (let k = 0; k < 5; k++) n.add(em(bolha(.28 + rnd() * .18, 0xffffff, rnd, .04, 2), (k - 2) * .3, rnd() * .12, (rnd() - .5) * .3)); n.userData.v = .12 + rnd() * .08; n.scale.setScalar(.75); n.position.set(-6 + i * 4.5, 4 + i * .3, -3.2 + i * .9); g.add(sombra(n, true, false)); return n; });
  g.userData.tick = (s, dt) => ns.forEach(n => { n.position.x += dt * n.userData.v; if (n.position.x > 7) n.position.x = -7; }); return g; }
function luzes(cena, ext) { const hemi = new THREE.HemisphereLight(0xfff1dc, 0x4f5f86, .22); cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xffe4c0, 2.95); sol.position.set(-6, 7.5, 4.5); sol.castShadow = true; sol.shadow.mapSize.set(FRACO ? 1024 : 2048, FRACO ? 1024 : 2048); sol.shadow.radius = 3; sol.shadow.bias = -.0004; sol.shadow.normalBias = .025;
  Object.assign(sol.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 30 }); cena.add(sol);
  const preench = new THREE.DirectionalLight(0xcfe3ff, .28); preench.position.set(6, 4, 6); cena.add(preench); return { hemi, sol, preench }; }
// tom realista: cores mais naturais (menos saturadas, verdes puxando para oliva), superfícies foscas
function realismo(raiz) { const feitos = new Map(), h = {}, ajusta = c => { c.getHSL(h); let { h: hu, s: sa, l: lu } = h; if (hu > .17 && hu < .45) { hu = hu * .88 + .26 * .12; sa *= .62; lu *= .86; } else { sa *= .7; lu *= .93; } c.setHSL(hu, sa, lu); };
  raiz.traverse(o => { if (!o.isMesh || !o.material || o.material.transparent && o.material.opacity < .5) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
    o.material = ms.map(m => { if (feitos.has(m)) return feitos.get(m); const n = m.clone(); if (n.color) { if (n.map) n.color.multiply(new THREE.Color(0xbfc9a6)); else ajusta(n.color); } if ('roughness' in n) n.roughness = Math.max(n.roughness, .88); if (n.emissive && n.emissiveIntensity) n.emissiveIntensity *= .8; feitos.set(m, n); return n; });
    if (!Array.isArray(ms) || ms.length === 1) o.material = o.material[0];
    const ca = o.geometry && o.geometry.attributes.color; if (ca && !o.geometry.userData.real) { o.geometry = o.geometry.clone(); o.geometry.userData.real = 1; const a = o.geometry.attributes.color, c = new THREE.Color(); for (let i = 0; i < a.count; i++) { c.setRGB(a.getX(i), a.getY(i), a.getZ(i)); ajusta(c); a.setXYZ(i, c.r, c.g, c.b); } } }); }
/* Modo leve automático do jardim: se a ilha girar devagar no aparelho, baixa a resolução (fica lembrado). */
let JD_LEVE = (() => { try { return +localStorage.getItem('mdd_jd_leve') || 0; } catch (e) { return 0; } })();
function prepara(r, w, h) { r.setPixelRatio(r.__px || Math.max(1, Math.min(devicePixelRatio || 1, FRACO ? 1.25 : 2) * (JD_LEVE > 1 ? .62 : JD_LEVE ? .8 : 1))); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = FRACO ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.outputColorSpace = THREE.SRGBColorSpace; }
function envInt(cena, k) { cena.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { if ('envMapIntensity' in m) m.envMapIntensity = k; }); }); }
// v207 · pele natural: granulado fino, manchas grandes de cor, topo que pega sol mais claro e quente, partes de baixo mais escuras e frias
const PELE_GLSL = `
float pH(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float pN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(pH(i), pH(i + vec3(1,0,0)), f.x), mix(pH(i + vec3(0,1,0)), pH(i + vec3(1,1,0)), f.x), f.y), mix(mix(pH(i + vec3(0,0,1)), pH(i + vec3(1,0,1)), f.x), mix(pH(i + vec3(0,1,1)), pH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
function pele(m) { if (!m || !m.isMeshStandardMaterial || m.userData.pele || m.transparent || m.roughness < .25) return; m.userData.pele = 1;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r);
    sh.vertexShader = 'varying vec3 vPw; varying vec3 vPn;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
  { vec4 pw = vec4(transformed, 1.); #ifdef USE_INSTANCING
  pw = instanceMatrix * pw; #endif
  vPw = (modelMatrix * pw).xyz; vPn = normalize(mat3(modelMatrix) * objectNormal); }`.replace(/#ifdef USE_INSTANCING\n  pw = instanceMatrix \* pw; #endif/, '\n#ifdef USE_INSTANCING\n  pw = instanceMatrix * pw;\n#endif\n'));
    sh.fragmentShader = 'varying vec3 vPw; varying vec3 vPn;' + PELE_GLSL + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float g = pN(vPw * 46.), mc = pN(vPw * 1.7 + 3.1), up = smoothstep(-.5, .95, normalize(vPn).y);
    float g2 = pN(vPw * 140.); diffuseColor.rgb *= (1. + (g - .5) * .16 + (g2 - .5) * .1) * (1. + (mc - .5) * .3);
    diffuseColor.rgb *= mix(vec3(.62, .68, .86), vec3(1.1, 1.04, .94), up); }`); };
  m.customProgramCacheKey = () => pk + '|pele'; m.needsUpdate = true; }
function aplicaNoite(cena, L, n, magica) { L.hemi.color.set(n ? 0x8a9be0 : 0xfff1dc); L.hemi.groundColor.set(n ? 0x2a2f4a : 0x4f5f86); L.hemi.intensity = n ? .45 : .22; L.sol.color.set(n ? 0xb4c6ff : 0xffe4c0); L.sol.intensity = n ? .7 : 2.95; envInt(cena, n ? .2 : .34); L.preench.intensity = n ? .2 : .28;
  cena.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(pele); if (o.isPointLight && o.userData.noite !== undefined) { o.intensity = n ? o.userData.noite : (o.userData.dia || 0); o.userData.atual = o.intensity; } if (o.isMesh && o.userData.luzNoite !== undefined) o.material.emissiveIntensity = n || (magica && o.userData.luzDia) ? (n ? o.userData.luzNoite : o.userData.luzDia) : (o.userData.luzDia || 0); if (o.userData.olhos) o.userData.olhos.emissiveIntensity = n ? 2 : 0; }); }

const ehBicho = o => String(o.userData.k || '').startsWith('ani:') || !!ANIMAIS[o.userData.nome] || !!(o.parent && ANIMAIS[o.parent.userData.nome]); // só bicho solta coração; planta e enfeite só dão um pulinho
function criarLote(canvas, op = {}) {
  garante(); const W = () => canvas.clientWidth || 360, H = () => canvas.clientHeight || 300;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); prepara(r, W(), H());
  const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100), tam = op.tam || 6, M = montarMundo(op), { mundo, coisas, toques, plv } = M; if (op.realista) realismo(mundo);
  const extra = M.mar ? 1.15 : 1;
  function enquadra() { const a = W() / H(), v = Math.max(tam * (op.zoom || .62) * extra, tam * .74 * extra / a); cam.left = -v * a; cam.right = v * a; cam.top = v; cam.bottom = -v; cam.updateProjectionMatrix(); r.setSize(W(), H(), false); }
  cam.position.set(10, 8.4, 10); cam.lookAt(0, .05, 0); enquadra(); cena.add(mundo);
  const L = luzes(cena, 7.5); ambiente(r, cena, false); envInt(cena, .45);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .14 })); chao.rotation.x = -Math.PI / 2; chao.position.y = -1.05; chao.receiveShadow = true; cena.add(chao);
  const nv = nuvens(rng(4)); if (op.nuvens) mundo.add(nv);
  const part = M.B.part ? particulas(M.B.part, M.B.part === 'neve' ? 70 : 34, tam - .6) : null; if (part) mundo.add(part);
  const vlN = 30, vlP = new Float32Array(vlN * 3), rv = rng(9); for (let i = 0; i < vlN; i++) { vlP[i * 3] = (rv() - .5) * 5; vlP[i * 3 + 1] = .3 + rv() * 1.3; vlP[i * 3 + 2] = (rv() - .5) * 5; }
  const vlG = new THREE.BufferGeometry(); vlG.setAttribute('position', new THREE.BufferAttribute(vlP, 3)); const vl = new THREE.Points(vlG, new THREE.PointsMaterial({ color: 0xfef08a, size: .09, transparent: true, opacity: 0, depthWrite: false })); mundo.add(vl);
  const ticks = []; mundo.traverse(o => { if (o.userData.tick) ticks.push(o); });
  let noite = false;
  function setNoite(n) { noite = n; mundo.userData.noite = n; aplicaNoite(cena, L, n, M.B.magica); chao.material.opacity = n ? .28 : .14; r.toneMappingExposure = n ? 1.25 : 1; nv.visible = !n; vl.material.opacity = n || M.B.magica ? .95 : 0; }
  setNoite(!!op.noite);
  // girar com o dedo; tocar em um bicho ou planta faz ele reagir
  let ang = op.angulo ?? -.15, alvo = ang, bAng = ang, arr = false, x0 = 0, y0 = 0, mov = 0, ultimo = performance.now(); mundo.rotation.y = ang;
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
  const down = e => { arr = true; x0 = e.clientX; y0 = e.clientY; mov = 0; ultimo = performance.now(); }, move = e => { if (!arr) return; mov += Math.abs(e.clientX - x0); alvo += (e.clientX - x0) * .012; bAng = alvo; x0 = e.clientX; ultimo = performance.now(); };
  const up = e => { if (!arr) return; arr = false; if (mov > 8) return; const b = canvas.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(pt, cam);
    const hit = ray.intersectObjects(coisas.children, true)[0]; let o = hit && hit.object; while (o && !o.userData.toque) o = o.parent; if (!o) return; o.userData.toque(); if (ehBicho(o)) coracoes(o.getWorldPosition(new THREE.Vector3())); if (op.onToque) op.onToque(o.userData.nome || ''); };
  if (op.girar !== false) { canvas.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); canvas.style.touchAction = 'pan-y'; }
  const efeitos = [];
  function coracoes(p) { for (let i = 0; i < 4; i++) { const c = coracao([0xf472b6, 0xfb7185, 0xf9a8d4][i % 3]); c.position.copy(p).add(new THREE.Vector3((Math.random() - .5) * .2, .35, (Math.random() - .5) * .2)); cena.add(c); efeitos.push({ o: c, t: -i * .12, v: new THREE.Vector3((Math.random() - .5) * .4, .9 + Math.random() * .4, (Math.random() - .5) * .4) }); } }
  function brilhos(p, n = 18) { for (let i = 0; i < n; i++) { const c = esfera(.035, new THREE.MeshBasicMaterial({ color: [0xfde68a, 0xffffff, 0xf9a8d4, 0xa7f3d0][i % 4], transparent: true }), 1, 1, 1, 8); c.position.copy(p); cena.add(c); const a = i / n * 6.28; efeitos.push({ o: c, t: 0, v: new THREE.Vector3(Math.cos(a) * 1.6, 1.5 + Math.random() * 1.5, Math.sin(a) * 1.6), g: 1 }); } }
  if (op.cresceu) { plv.scale.multiplyScalar(.01); toques.push({ t: 0, alvo: plv, tipo: 'cresce', s0: plv.userData.esc = pl0() }); setTimeout(() => brilhos(new THREE.Vector3(0, .8, 0), 26), 350); }
  function pl0() { return op.planta && ARV.test(op.planta.nome) ? 1.25 : 1.7; }
  let raf = 0, vivo = true, fora = 0; const t0 = performance.now(); let tAnt = t0;
  let naoVisto = false, io = null; try { io = new IntersectionObserver(es => { naoVisto = !es[es.length - 1].isIntersecting; }); io.observe(canvas); } catch (e) {} // fora da tela: não desenha (poupa bateria)
  function quadro(t) { if (!vivo) return; raf = requestAnimationFrame(quadro); if (!canvas.isConnected) { if (!fora) fora = t; if (t - fora > 15000) api.parar(); return; } fora = 0; if (document.hidden || naoVisto) return;
    const s = (t - t0) / 1000, dt = Math.min(.05, (t - tAnt) / 1000); tAnt = t;
    if (!arr && op.balanco !== false && t - ultimo > 2500) alvo += (bAng + Math.sin(s * .25) * .12 - alvo) * dt * .3;
    ang += (alvo - ang) * .12; mundo.rotation.y = ang;
    ticks.forEach(o => o.userData.tick(s, dt)); if (M.mar) { M.mar.position.y = (M.mar.userData.y0 ?? -.42) + Math.sin(s * 1.2) * .012; M.mar.userData.espuma.children.forEach((e, i) => { e.scale.x = 1.6 + Math.sin(s * 1.5 + i) * .35; }); }
    if (noite || M.B.magica) { const p = vl.geometry.attributes.position; for (let i = 0; i < vlN; i++) p.setY(i, p.getY(i) + Math.sin(s * 1.5 + i) * .002); p.needsUpdate = true; vl.material.opacity = (noite ? .6 : .45) + Math.sin(s * 3) * .35; }
    for (let i = toques.length - 1; i >= 0; i--) { const q = toques[i]; q.t += dt; const k = q.t;
      if (q.tipo === 'pula') { const e = Math.sin(k * 14) * Math.exp(-k * 4) * .18; q.alvo.scale.setScalar((q.alvo.userData.esc0 = q.alvo.userData.esc0 || q.alvo.scale.x) * (1 + e)); if (k > 1.2) { q.alvo.scale.setScalar(q.alvo.userData.esc0); toques.splice(i, 1); } }
      if (q.tipo === 'cresce') { const e = 1 - Math.exp(-k * 5) * Math.cos(k * 12); q.alvo.scale.setScalar(q.s0 * Math.max(.01, e)); if (k > 1.6) { q.alvo.scale.setScalar(q.s0); toques.splice(i, 1); } } }
    for (let i = efeitos.length - 1; i >= 0; i--) { const f = efeitos[i]; f.t += dt; if (f.t < 0) { f.o.visible = false; continue; } f.o.visible = true; f.o.position.addScaledVector(f.v, dt); if (f.g) f.v.y -= 4 * dt; f.o.rotation.y += dt * 3; f.o.material.opacity = Math.max(0, 1 - f.t / 1.3); if (f.t > 1.3) { cena.remove(f.o); efeitos.splice(i, 1); } }
    r.render(cena, cam); }
  const ro = new ResizeObserver(() => enquadra()); ro.observe(canvas);
  const api = { ativo: () => vivo, setNoite: n => { setNoite(n); }, foto: () => { r.render(cena, cam); return canvas.toDataURL('image/png'); }, brilhos: () => brilhos(new THREE.Vector3(0, .8, 0), 26),
    girar: d => { alvo += d; bAng = alvo; ultimo = performance.now(); },
    parar() { if (!vivo) return; vivo = false; cancelAnimationFrame(raf); ro.disconnect(); if (io) io.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); cena.traverse(livrar); r.dispose(); try { r.forceContextLoss(); } catch (e) {} } };
  quadro(t0); return api;
}
// ===== miniaturas (um renderizador só, reaproveitado) =====
let RM = null;
function fotoObj(o) { try { const r = rendMini(112, 112), sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff6ea, 0x8c8aa0, 1.3)); const k = new THREE.DirectionalLight(0xfff1dd, 2.4); k.position.set(-3, 4, 4); sc.add(k);
  const pai = o.parent, p0 = o.position.clone(); sc.add(o); o.position.set(0, 0, 0); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), m = Math.max(sz.x, sz.y, sz.z) * .62 || .5;
  const cam = new THREE.OrthographicCamera(-m, m, m, -m, .1, 60); cam.position.set(c.x + 3, c.y + 2.4, c.z + 3); cam.lookAt(c); r.setClearColor(0, 0); r.render(sc, cam); const url = r.domElement.toDataURL('image/webp', .8); sc.remove(o); o.position.copy(p0); if (pai) pai.add(o); return url; } catch (e) { return ''; } }
function rendMini(w, h) { if (!RM) { const cv = document.createElement('canvas'); RM = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); RM.setPixelRatio(1); RM.shadowMap.enabled = true; RM.shadowMap.type = THREE.PCFSoftShadowMap; RM.toneMapping = THREE.ACESFilmicToneMapping; RM.toneMappingExposure = 1.1; RM.outputColorSpace = THREE.SRGBColorSpace; }
  RM.setSize(w, h, false); return RM; }
function base(redondo, cor = 0x8dcb69, terra = 0x7a5238) { if (redondo) { const g = G(em(cil(.62, .6, .26, terra, 40), 0, -.32, 0), em(cil(.64, .64, .1, cor, 40), 0, -.08, 0)); g.children[1].receiveShadow = true;
    const r = rng(17), ps = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.28 + r() * .05; ps.push(em(esfera(.042 + r() * .02, tom(cor, -.02).getHex(), 1, .5, 1, 10), Math.cos(a) * .615, -.08, Math.sin(a) * .615));
      if (r() < .4) { const h = .02 + r() * r() * .13, rr = .022 + r() * .014, c = capsula(rr, h, tom(cor, -.05).getHex()); c.position.set(Math.cos(a) * .625, -.09 - h / 2, Math.sin(a) * .625); c.rotation.y = -a; c.scale.x = .5; ps.push(c); } }
    const lb = juntar(ps); lb.castShadow = true; g.add(lb); return g; }
  const g = G(em(caixaRedonda(1.9, .32, 1.9, .12, mat(terra), .03), 0, -.24, 0)); const b = caixaRedonda(1.94, .12, 1.94, .14, mat(cor), .045); b.position.y = -.05; b.receiveShadow = true; g.add(b); return g; }
const ESC = {}; function escalaPlanta(id) { if (ESC[id]) return ESC[id]; const p = planta(id, 5, rng(3)), b = new THREE.Box3().setFromObject(p), sz = b.getSize(new THREE.Vector3()); p.traverse(x => { if (x.geometry) x.geometry.dispose(); }); return (ESC[id] = Math.min(3.2, 1.15 / Math.max(.2, sz.y), 1.25 / Math.max(.2, sz.x, sz.z))); }
// ilhota flutuante do cartão "Plantando agora"
function ilhota(rnd, cor = 0x5fb544, terra = 0x7a4a2e) { const g = G(), R = .66, pts = [];
  [[R, 0], [R * .97, -.08], [R * .86, -.2], [R * .7, -.34], [R * .5, -.5], [R * .3, -.66], [R * .12, -.8], [.001, -.88]].forEach(([x, y]) => pts.push(new THREE.Vector2(x, y)));
  const geo = new THREE.LatheGeometry(pts, 11), p = geo.attributes.position, mapa = {};
  for (let i = 0; i < p.count; i++) { const kk = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); const y = p.getY(i); if (!mapa[kk]) mapa[kk] = y > -.01 ? 1 : 1 + (rnd() - .5) * .22; p.setX(i, p.getX(i) * mapa[kk]); p.setZ(i, p.getZ(i) * mapa[kk]); }
  const ng = geo.toNonIndexed(); ng.computeVertexNormals(); const cs = [], pp = ng.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i), c = new THREE.Color(y > -.12 ? 0x8a5636 : y > -.4 ? terra : 0x5e3a26); cs.push(c.r, c.g, c.b); } ng.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  const corpo = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true })); corpo.position.y = -.1; g.add(corpo);
  const topo = bolha(R * 1.02, 0, rnd, .015, 3); topo.material = new THREE.MeshStandardMaterial({ color: cor, roughness: .85 }); topo.scale.set(1, .12, 1); topo.position.y = -.1; topo.receiveShadow = true; g.add(topo);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rnd() * .3, gota = esfera(.07 + rnd() * .04, tom(cor, -.08).getHex(), 1, .9, 1, 10); gota.position.set(Math.cos(a) * R * .9, -.13 - rnd() * .05, Math.sin(a) * R * .9); g.add(gota); }
  [[-.42, .18], [.44, -.05], [.12, .46], [-.2, -.44]].forEach(([x, z], i) => { const t = touceira(rnd, .9 + i * .1); t.position.set(x, -.02, z); g.add(t); });
  [[.38, .3, .06], [-.46, -.2, .045], [.3, -.38, .04]].forEach(([x, z, r]) => g.add(em(rocha(rnd, r, r * .7, r * .9, 0xd8d2c8), x, -.04, z)));
  g.add(em(ao(.42, .34), 0, -.025, 0)); return sombra(g); }
// gracinhas na beirada da base das miniaturas de semente
function enfeiteBase(rnd) { const g = G(), y = -.03, pos = a => [Math.cos(a) * (.44 + rnd() * .06), Math.sin(a) * (.44 + rnd() * .06)];
  [.4, 2.3, 3.6, 5.2].forEach((a, i) => { const t = touceira(rnd, 1.2 + rnd() * .3, [0x5fae40, 0x4a9434, 0x78c04e]); const [x, z] = pos(a + rnd() * .3); t.position.set(x, y, z); g.add(t); });
  { const [x, z] = pos(1.2); g.add(em(rocha(rnd, .08, .06, .07, 0xd8d2c8), x, y, z)); g.add(em(rocha(rnd, .05, .04, .045, 0xe9e5ee), x + .1, y, z + .05)); }
  { const [x, z] = pos(4.4), c = G(); [[0, 0, .035], [.03, .02, .025]].forEach(([dx, dz, h]) => { c.add(em(cil(.005, .007, h, 0xf6efe2, 6), dx, 0, dz)); c.add(em(new THREE.Mesh(new THREE.SphereGeometry(.016, 10, 6, 0, 6.29, 0, Math.PI / 2), mat(0xe0463e)), dx, h, dz)); c.add(em(esfera(.0035, 0xffffff), dx + .006, h + .011, dz + .004)); }); c.position.set(x, y, z); c.scale.setScalar(2.1); g.add(c); }
  { const [x, z] = pos(2.95); const f = P.florzinha(rnd, 0xf5a9c3); f.scale.setScalar(1.7); f.position.set(x, y, z); g.add(f); const f2 = P.florzinha(rnd, 0xffffff); f2.scale.setScalar(1.35); f2.position.set(x + .09, y, z - .07); g.add(f2); }
  return sombra(g, true, true); }
function miniatura(chave, w = 200, h = 160) {
  garante(); const [tipo, id, st, sede] = chave.split(':'), cena = new THREE.Scene(), rnd = rng(5); luzes(cena, 3); let o, alvoY = .42, zoom = 1.5;
  if (tipo === 'amb') { const M = montarMundo({ bioma: id, planta: { nome: 'Girassol', st: 5 }, itens: [], animais: [], semente: 4 }); M.mundo.rotation.y = -.15; cena.add(M.mundo); if (M.B.magica) { cena.traverse(x => { if (x.isMesh && x.userData.luzDia) x.material.emissiveIntensity = x.userData.luzDia; }); } zoom = 4; alvoY = -.25; }
  else if (tipo === 'sem' || tipo === 'st' || tipo === 'card') { const n = tipo === 'sem' ? 5 : +st, p = planta(id, n, rng(3), sede === '1'); const arv = ARV.test(id);
    const esc = escalaPlanta(id); p.scale.multiplyScalar(esc); if (tipo === 'card') { cena.add(ilhota(rng(7))); p.scale.multiplyScalar(n < 2 ? 1.6 : 1.12); p.position.y = -.02; cena.add(p); zoom = 1.06; alvoY = .3; }
    else { cena.add(base(true, 0x4a9434, 0x5e3a28)); cena.add(enfeiteBase(rng(id.length * 3 + 1))); cena.add(p); zoom = 1.02; alvoY = .5; } }
  else if (tipo === 'ani') { const agua = id === 'peixes' || id === 'sapo', chao = { caranguejo: [0xf2dcae, 0xe2c08a], tartaruga: [0xf2dcae, 0xe2c08a], pinguim: [0xf4f7fb, 0x9aa7b8], urso: [0xf4f7fb, 0x9aa7b8], rena: [0xf4f7fb, 0x9aa7b8], lagarto: [0xe9c088, 0xd9825a], foca: [0xf4f7fb, 0x9aa7b8], flamingo: [0xf2dcae, 0xe2c08a], dragao: [0x5a4a50, 0x3e3034], unicornio: [0xf9c6dc, 0x7a4a34], vagalumes: [0x6a5a8f, 0x3f3460] }[id];
    cena.add(chao ? base(false, chao[0], chao[1]) : base(false)); if (agua) { const lg = P.lago(rnd); lg.scale.setScalar(.85); cena.add(lg); }
    if (id === 'caranguejo' || id === 'tartaruga') { const lg = P.lago(rnd); lg.children.slice(22).forEach(x => x.visible = false); lg.scale.set(.5, 1, .34); lg.position.set(-.3, 0, -.62); cena.add(lg); const an = aneisAgua(cena, 2, 0xffffff, .7); an.solta(-.3, .04, -.62, .16, 1); an.solta(-.3, .04, -.62, .28, 1); an.tick(.35); }
    o = pintaBicho(ANIMAIS[id]({ x: 0, z: 0, noite: () => false }), id, st); if (o.userData.tick) o.userData.tick(.6, 0); cena.add(o);
    if (id === 'borboletas' || id === 'abelhas' || id === 'passaros' || id === 'vagalumes') o.children.forEach((c, i) => { c.position.set((i - 1) * .35 - (i > 2 ? .2 : 0), .55 + (i % 2) * .2 - (i > 2 ? .25 : 0), (i % 2 - .5) * .3 + (i > 2 ? .3 : 0)); c.rotation.set(0, .6 + i, 0); c.scale.setScalar(id === 'abelhas' ? 3.4 : id === 'vagalumes' ? 4.5 : 2.4); });
    if (id === 'peixes') o.children.forEach((c, i) => { c.position.set((i - 1) * .25, .03, (i % 2 - .5) * .2); c.scale.setScalar(1.6); });
    if (!/borboletas|abelhas|passaros|peixes|coruja|vagalumes/.test(id)) { o.scale.setScalar(id === 'flamingo' ? 2.7 : 4); o.rotation.y = .6; o.position.set(0, 0, 0); if (id === 'galinha') o.children.forEach((c, i) => { if (i) c.position.set(.25 + i * .12, 0, .2 - i * .05); else c.position.set(-.15, 0, 0); }); }
    if (id === 'coruja') { o.scale.setScalar(1.9); o.position.set(0, 0, 0); } zoom = .95; alvoY = .4; }
  else { cena.add(base(false)); o = id === 'pedras' ? G(...[[-.25, 0, 1.4], [.18, -.12, 1], [.05, .28, .8], [.38, .22, .9]].map(([x, z, s]) => em(P.pedra(rnd, s), x, 0, z))) : id === 'cerca' ? em(P.cerca(5), -.34, 0, 0) : id === 'luzes' ? P.varal(new THREE.Vector3(-.75, .88, 0), new THREE.Vector3(.75, .88, 0)) : id === 'lago' ? P.lago(rnd) : P[id] ? P[id](rnd) : G();
    if (o.userData.tick) o.userData.tick(.8, 0); const esc = { aPirulito: 1.7, aChorao: 1.6, aCogumeleira: 1.7, aSininhos: 1.7, aEspiral: 1.7, aPratos: 1.5, aBolhas: 1.7, aTorcida: 1.6, aPilares: 1.6, cogumelos: 2.2, catavento: 1.5, cerca: 1.5, banco: 1.5, poste: 1.2, passarinho: 1.15, pedras: 1.4, lanterna: 2, fogueira: 1.7, espantalho: 1.4, colmeia: 2, fonte: 1.6, balanco: 1.3, lago: .8, pergola: .85, moinho: 1, qarvore: 1.6, qpinheiro: 1.6, qilha: 1.2 }[id] || 1; o.scale.multiplyScalar(esc);
    if (/^[etf][A-Z]/.test(id)) { const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()), m = Math.max(sz.x * .75, sz.y, sz.z * .75); if (m > 1.35) o.scale.multiplyScalar(1.35 / m); else if (m < .8) o.scale.multiplyScalar(.9 / m); }
    o.position.y += .02; cena.add(o); }
  const r = rendMini(w, h); if (!cena.environment) { ambiente(r, cena, false); envInt(cena, .45); } const cam = new THREE.OrthographicCamera(-zoom * w / h, zoom * w / h, zoom, -zoom, .1, 60); cam.position.set(6, 5, 6); cam.position.y += alvoY; cam.lookAt(0, alvoY, 0); r.render(cena, cam); const url = r.domElement.toDataURL('image/png');
  cena.traverse(x => { if (x.geometry) x.geometry.dispose(); }); return url; }
/* ===== Quadradinhos: bichos em cubo que pulam pelo jardim e enfeites de blocos ===== */
const qb = (w, h, d, c, r = .006) => caixaRedonda(w, h, d, Math.min(r, w / 2.2, d / 2.2), typeof c === 'object' ? c : mat(c), Math.min(r, h / 3));
const qOlho = (x, y, z, s = 1) => { const o = em(qb(.017 * s, .023 * s, .006, 0x1d1b22, .004), x, y, z); o.userData.olho = 1; o.add(em(qb(.006 * s, .006 * s, .003, 0xffffff, .002), .004 * s, .006 * s, .004)); return o; };
const qCone = (r, h, c) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), mat(c, { flatShading: true })); m.rotation.y = Math.PI / 4; return m; };
function bichoCubo(o, d) {
  const S = .17, H = S * (d.h || .92), y0 = .034 + H / 2, g = G(), corpo = qb(S, H, S, d.c, d.r || .03); corpo.position.y = y0; g.add(corpo);
  const f = G(); f.position.set(0, y0, S / 2 + .002); g.add(f);
  if (!d.semOlho) [-1, 1].forEach(s => { f.add(qOlho(s * .036, .016, 0)); f.add(em(qb(.022, .01, .003, 0xff9fb4, .003), s * .062, -.012, 0)); });
  const pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = G(em(qb(.034, .036, .034, d.p || d.c, .008), 0, -.018, 0)); p.position.set(x * .048, .036, z * .05); g.add(p); return p; });
  const top = y0 + H / 2, add = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  d.extra({ g, f, S, H, y0, top, add });
  g.userData.pernas = pernas; if (g.userData.caudaQ) { g.userData.cauda = g.userData.caudaQ; }
  return andarilho(sombra(g), Object.assign({ vel: .55, raio: .85, pulo: .07, pausa: 2.8 }, o));
}
Object.assign(ANIMAIS, {
  qpinto: o => bichoCubo(o, { c: 0xffd84a, p: 0xff9a2e, extra: ({ f, S, top, add, y0 }) => { f.add(em(qb(.032, .022, .03, 0xff9a2e, .005), 0, -.004, .01)); add(qb(.02, .03, .04, 0xff4d5a, .006), 0, top + .012, .02); add(qb(.02, .024, .03, 0xff4d5a, .006), 0, top + .009, -.015);
    [-1, 1].forEach(s => add(qb(.014, .05, .07, 0xffc531, .006), s * (S / 2 + .004), y0 - .005, -.005)); } }),
  qporco: o => bichoCubo(o, { c: 0xffb3c4, extra: ({ f, S, top, add }) => { f.add(em(qb(.06, .038, .02, 0xff8fab, .008), 0, -.02, .008)); [-1, 1].forEach(s => { f.add(em(qb(.009, .014, .004, 0xc4506e, .002), s * .013, -.02, .02)); add(qb(.04, .034, .014, 0xff8fab, .005), s * .052, top + .006, .02, 0, 0, s * -.5); });
    add(qb(.014, .014, .03, 0xff8fab, .004), .02, .1, -S / 2 - .012); } }),
  qvaca: o => bichoCubo(o, { c: 0xfbfbfb, p: 0x3a3a3a, extra: ({ f, S, top, add, y0 }) => { f.add(em(qb(.09, .042, .022, 0xffb8c8, .01), 0, -.03, .008)); [-1, 1].forEach(s => { f.add(em(qb(.01, .014, .004, 0xc4506e, .002), s * .022, -.028, .02)); add(qb(.018, .03, .018, 0xf3e3c3, .005), s * .045, top + .012, .02); add(qb(.04, .02, .02, 0x3a3a3a, .005), s * (S / 2 + .012), y0 + .045, .02); });
    add(qb(.06, .05, .004, 0x2f2f35, .006), .03, y0 + .03, -S / 2 - .001); add(qb(.004, .05, .07, 0x2f2f35, .006), S / 2 + .001, y0, -.03); add(qb(.004, .04, .05, 0x2f2f35, .006), -S / 2 - .001, y0 - .02, .03); add(qb(.07, .004, .05, 0x2f2f35, .006), -.03, top + .001, -.04); } }),
  qpanda: o => bichoCubo(o, { c: 0xf8f8f4, p: 0x2b2b33, semOlho: true, extra: ({ f, S, top, add }) => { [-1, 1].forEach(s => { add(qb(.04, .036, .03, 0x2b2b33, .01), s * .055, top + .01, 0); f.add(em(qb(.04, .034, .004, 0x2b2b33, .01), s * .036, .014, 0));
      const e = em(qb(.012, .014, .004, 0xffffff, .003), s * .036, .016, .004); e.userData.olho = 1; e.add(em(qb(.006, .007, .003, 0x1d1b22, .002), 0, 0, .002)); f.add(e); f.add(em(qb(.022, .01, .003, 0xff9fb4, .003), s * .064, -.016, 0)); });
    f.add(em(qb(.022, .014, .008, 0x2b2b33, .004), 0, -.014, .004)); } }),
  qtigre: o => bichoCubo(o, { c: 0xf59a3a, extra: ({ f, S, top, add, y0 }) => { f.add(em(qb(.07, .036, .014, 0xfff3e2, .008), 0, -.026, .004)); f.add(em(qb(.018, .012, .008, 0x2a1f1c, .003), 0, -.012, .012));
    [-1, 1].forEach(s => { add(qb(.036, .034, .016, 0xf59a3a, .006), s * .055, top + .01, .01); add(qb(.004, .016, .05, 0x2a1f1c, .002), s * (S / 2 + .001), y0 + .03, -.02); add(qb(.004, .016, .05, 0x2a1f1c, .002), s * (S / 2 + .001), y0 - .01, -.03); });
    [-.035, 0, .035].forEach(x => add(qb(.012, .004, .06, 0x2a1f1c, .002), x, top + .001, -.03)); const r = G(em(qb(.02, .02, .07, 0xf59a3a, .006), 0, 0, -.035), em(qb(.021, .021, .015, 0x2a1f1c, .005), 0, 0, -.05)); add(r, 0, y0 + .02, -S / 2, .6); } }),
  qcoelho: o => bichoCubo(o, { c: 0xf2c2ea, p: 0xe6a8dc, extra: ({ f, S, top, add }) => { f.add(em(qb(.02, .014, .006, 0xff7fa8, .004), 0, -.008, .004)); f.add(em(qb(.022, .016, .004, 0xffffff, .002), 0, -.024, .002));
    [-1, 1].forEach(s => { const e = G(em(qb(.032, .1, .02, 0xf2c2ea, .01), 0, .05, 0), em(qb(.018, .07, .004, 0xffb3c8, .006), 0, .05, .011)); e.position.set(s * .04, top, 0); e.rotation.z = s * -.12; add(e, s * .04, top - .002, 0, 0, 0, s * -.12); }); } }),
  qovelha: o => bichoCubo(o, { c: 0xfbf8f2, p: 0x3a3438, r: .055, h: 1, semOlho: true, extra: ({ f, S, add, y0 }) => { const cara = G(em(qb(.1, .08, .03, 0x3a3438, .014), 0, 0, 0)); [-1, 1].forEach(s => { cara.add(qOlho(s * .024, .01, .017, .8)); cara.add(em(qb(.04, .018, .016, 0x3a3438, .006), s * .066, .018, -.004)); }); cara.position.set(0, -.01, .012); f.add(cara); } }),
  qsapo: o => bichoCubo(o, { c: 0x7fd05c, p: 0x5fb544, h: .78, semOlho: true, extra: ({ f, S, top, add }) => { f.add(em(qb(.08, .004, .004, 0x2f6a22, .002), 0, -.012, .002)); f.add(em(qb(.11, .04, .004, 0xc8ef98, .006), 0, -.04, 0));
    [-1, 1].forEach(s => { add(qb(.05, .04, .045, 0x7fd05c, .014), s * .045, top + .012, .045); const e = em(qb(.026, .026, .004, 0xffffff, .006), s * .045, top + .014, .07); const p = qOlho(0, -.002, .004, .7); e.add(p); add(e, s * .045, top + .014, .069); f.add(em(qb(.022, .01, .003, 0xff9fb4, .003), s * .066, .0, 0)); }); } }),
  qdragao: o => bichoCubo(o, { c: 0x3fae9a, p: 0x2f8a7a, extra: ({ f, S, top, add, y0 }) => { f.add(em(qb(.08, .04, .018, 0x7fd8c4, .008), 0, -.028, .006)); [-1, 1].forEach(s => { f.add(em(qb(.008, .01, .004, 0x1d4a40, .002), s * .016, -.022, .016)); add(qb(.012, .05, .012, 0xf2b13a, .004), s * .045, top + .022, 0, -.3, 0, s * .25); });
    [-.05, 0, .05].forEach((z, i) => add(qCone(.016, .04, 0xf2683a), 0, top + .015, z - .02)); const r = G(em(qb(.05, .04, .08, 0x3fae9a, .01), 0, 0, -.04), em(qCone(.014, .03, 0xf2683a), 0, .028, -.05)); add(r, 0, y0 - .03, -S / 2, .2); } }),
});
// enfeites de blocos
Object.assign(P, {
  qarvore(rnd) { const t = rnd(), cs = [0x6cc24a, 0x5fb43f, 0x7fd35a], g = G(em(qb(.07, .34, .07, 0x8b5a35, .012), 0, .17, 0)), c = cs[Math.floor(rnd() * 3)], luz = m => { m.add(em(qb(.06, .012, .012, 0xffffff, .004), -.06, .02, 0)); return m; };
    const copa = (w, h, x, y, z) => { const m = qb(w, h, w, c, .045); m.position.set(x, y, z); m.add(em(qb(w * .3, .014, .014, mat(0xffffff, { transparent: true, opacity: .5 }), .005), -w * .18, h * .3, w / 2 + .002)); g.add(m); return m; };
    if (t < .34) { copa(.42, .34, 0, .5, 0); copa(.2, .16, .2, .42, .12); }
    else if (t < .67) { copa(.22, .5, 0, .55, 0); }
    else { copa(.38, .16, 0, .36, 0); copa(.28, .14, 0, .52, 0); copa(.18, .12, 0, .66, 0); g.add(em(qb(.18, .05, .05, 0x8b5a35, .012), .1, .3, 0, 0, 0, .5)); }
    void luz; return g; },
  qpinheiro(rnd) { const g = G(em(qb(.07, .14, .07, 0x8b5a35, .012), 0, .07, 0)), c = rnd() < .5 ? 0x3f9a6a : 0x4fae74;
    [[.42, .14], [.32, .3], [.22, .45], [.12, .58]].forEach(([w, y]) => g.add(em(qb(w, .15, w, c, .03), 0, y, 0))); return g; },
  qilha(rnd) { const g = G(), ilha = G(), B = em(qb(.42, .07, .42, 0x8fd65a, .03), 0, 0, 0); ilha.add(B, em(qb(.4, .12, .4, 0xa06c44, .03), 0, -.09, 0));
    const pe = new THREE.Mesh(new THREE.ConeGeometry(.2, .3, 4), mat(0x8d7f75, { flatShading: true })); pe.rotation.set(Math.PI, Math.PI / 4, 0); pe.position.y = -.3; ilha.add(pe);
    [[.1, -.06], [-.09, .08]].forEach(([x, z], i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(.06, .12, 4), mat(0x8d7f75, { flatShading: true })); c.rotation.set(Math.PI, Math.PI / 4, 0); c.position.set(x, -.2 - i * .02, z); ilha.add(c); });
    const arv = G(em(qb(.04, .14, .04, 0x8b5a35, .008), 0, .07, 0), em(qb(.16, .14, .16, 0x5fb43f, .03), 0, .19, 0)); arv.position.set(-.08, .035, -.06); ilha.add(arv); ilha.add(em(qb(.06, .05, .06, 0x79cf52, .015), .1, .06, .08));
    const agua = em(qb(.05, .26, .02, mat(0x8fd8ff, { transparent: true, opacity: .8, emissive: 0x5ab8f0, emissiveIntensity: .2 }), .008), .14, -.14, .21); ilha.add(agua);
    ilha.position.y = .95; g.add(ilha); const somb = new THREE.Mesh(new THREE.CircleGeometry(.22, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .12, depthWrite: false })); somb.rotation.x = -Math.PI / 2; somb.position.y = .01; g.add(somb);
    sombra(ilha); const f0 = rnd() * 6; g.userData.tick = s => { ilha.position.y = .95 + Math.sin(s * 1.2 + f0) * .05; ilha.rotation.y = Math.sin(s * .4 + f0) * .25; somb.scale.setScalar(1 - Math.sin(s * 1.2 + f0) * .08); };
    return g; },
});
[['qarvore', 1.6], ['qpinheiro', 1.7], ['qilha', 1.5]].forEach(([k, e]) => { const f = P[k]; P[k] = rnd => { const g = f(rnd); g.scale.setScalar(e); return g; }; });
Object.assign(RAIO, { qarvore: .45, qpinheiro: .4, qilha: .45 });
/* ===== Objetos 3D das comemorações ===== */
const OURO = () => mat(0xf6c84e, { roughness: .32, metalness: .12 });
const OBJ = {
  trofeu() { const o = OURO(), g = G(), pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(.06 + Math.sin(t * Math.PI / 2) * .36, t * .6)); } pts.unshift(new THREE.Vector2(.001, 0));
    g.add(em(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), o), 0, .55, 0), em(cil(.05, .07, .28, o, 20), 0, .28, 0), em(caixaRedonda(.5, .12, .5, .08, 0x4a3a6a, .03), 0, .06, 0), em(caixaRedonda(.36, .1, .36, .06, o, .03), 0, .2, 0));
    [-1, 1].forEach(s => { const a = new THREE.Mesh(new THREE.TorusGeometry(.14, .035, 12, 24, Math.PI), o); a.position.set(s * .42, .88, 0); a.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(a); });
    const est = estrelaG(.12, 0xffffff); est.position.set(0, .82, .4); g.add(est); g.position.y = -.6; return g; },
  check() { const g = G(), anel = new THREE.Mesh(new THREE.TorusGeometry(.6, .12, 20, 60), mat(0x5fbf7a, { roughness: .5 })); g.add(anel, em(cil(.55, .55, .08, 0xe8f6ea, 50), 0, -.04, 0)); g.children[1].rotation.x = Math.PI / 2;
    const c = tubo([[-.28, .02, .1], [-.08, -.18, .1], [.3, .24, .1]], .07, 0x3f9f62, 20, 12); g.add(c); [[-.28, .02], [.3, .24]].forEach(([x, y]) => g.add(em(esfera(.07, 0x3f9f62), x, y, .1))); return g; },
  presente() { const g = G(em(caixaRedonda(.8, .6, .8, .08, 0xf07a9a, .04), 0, 0, 0)), fita = mat(0xf6d44a); g.add(em(caixaRedonda(.14, .62, .82, .03, fita, .02)), em(caixaRedonda(.82, .62, .14, .03, fita, .02)));
    const tampa = G(em(caixaRedonda(.88, .16, .88, .08, 0xf28aa8, .04)), em(caixaRedonda(.14, .17, .9, .03, fita, .02)), em(caixaRedonda(.9, .17, .14, .03, fita, .02)));
    [-1, 1].forEach(s => { const l = new THREE.Mesh(new THREE.TorusGeometry(.12, .045, 10, 24), fita); l.position.set(s * .12, .16, 0); l.rotation.y = Math.PI / 2; l.rotation.x = s * .5; l.scale.set(1, 1, .7); tampa.add(l); }); tampa.position.y = .38; g.add(tampa); g.userData.tampa = tampa; g.position.y = -.2; return g; },
  chama() { const g = G(), cs = [0xe8583a, 0xf58a2a, 0xf9c64a, 0xfff1b8]; const fs = cs.map((c, i) => { const f = esfera(.42 - i * .09, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .45, roughness: .5 }), 1, 1.5, 1, 24); f.position.set(0, -.15 + i * .08, i * .07); g.add(f); return f; });
    fs.forEach(f => { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const k = y / (f.geometry.parameters.radius); p.setX(i, p.getX(i) * (1 - k * .75)); p.setZ(i, p.getZ(i) * (1 - k * .75)); p.setY(i, y * (1 + k * .5)); } } f.geometry.computeVertexNormals(); });
    g.userData.tick = s => fs.forEach((f, i) => { f.scale.set(1 + Math.sin(s * 8 + i) * .05, 1.5 + Math.sin(s * 11 + i * 2) * .12, 1); f.rotation.y = Math.sin(s * 3 + i) * .2; }); return g; },
  livro() { const g = G(); [-1, 1].forEach(s => { const pg = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .5, 30, 1, false, s > 0 ? 0 : Math.PI, Math.PI * .5), mat(0xfbf6ea)); pg.scale.set(1, 1, .4); pg.rotation.z = Math.PI / 2; pg.position.x = 0; const lado = G(pg); lado.rotation.y = s > 0 ? 0 : Math.PI; g.add(lado);
    const capa = caixaRedonda(.62, .04, .78, .04, 0x8d5fcf, .015); capa.position.set(s * .31, -.12, 0); capa.rotation.z = s * .12; g.add(capa); });
    const fol = [0, 1, 2].map(i => { const f = new THREE.Mesh(new THREE.PlaneGeometry(.5, .7, 6, 1), mat(0xffffff, { side: THREE.DoubleSide })); f.geometry.translate(.25, 0, 0); f.rotation.x = -Math.PI / 2; const pv = G(f); pv.position.y = .1; g.add(pv); return pv; });
    g.userData.tick = s => fol.forEach((f, i) => { f.rotation.z = ((s * .7 + i / 3) % 1) * Math.PI; }); g.rotation.x = .5; return g; },
  moedas() { const o = OURO(), g = G(); for (let i = 0; i < 5; i++) { const m = G(em(cil(.32, .32, .08, o, 40)), em(cil(.25, .25, .085, mat(0xe5ad35, { roughness: .4, metalness: .25 }), 40))); m.position.set((i % 2) * .05 - .02, -.45 + i * .085, 0); g.add(m); }
    const grande = G(em(cil(.4, .4, .1, o, 48), 0, -.05, 0), em(cil(.3, .3, .105, mat(0xe5ad35, { roughness: .4, metalness: .25 }), 48), 0, -.052, 0)); grande.rotation.x = Math.PI / 2; grande.position.set(.1, .25, .2); g.add(grande);
    g.userData.tick = s => { grande.rotation.z = s * 2.2; }; return g; },
  bolo() { const g = G(em(cil(.55, .55, .3, 0xf9d9e4, 40), 0, -.4, 0), em(cil(.42, .42, .26, 0xf5b8cc, 40), 0, -.1, 0), em(cil(.6, .6, .04, 0xffffff, 40), 0, -.42, 0)); const cob = mat(0xffffff); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; g.add(em(esfera(.06, cob, 1, 1.3, 1, 10), Math.cos(a) * .53, -.12, Math.sin(a) * .53)); }
    const ch = []; [[-.15, 0], [.15, .05], [0, -.16]].forEach(([x, z], i) => { g.add(em(cil(.025, .025, .22, [0x8fc7f0, 0xf6d44a, 0xb9a3ea][i], 10), x, .16, z)); const f = em(esfera(.04, new THREE.MeshStandardMaterial({ color: 0xffb84a, emissive: 0xffa02a, emissiveIntensity: 1 }), 1, 1.7, 1, 10), x, .43, z); g.add(f); ch.push(f); });
    for (let i = 0; i < 10; i++) { const a = i * .9; g.add(em(esfera(.028, [0xe8483a, 0x8fc7f0, 0xf6d44a][i % 3]), Math.cos(a) * .3, .17, Math.sin(a) * .3)); } g.userData.tick = s => ch.forEach((f, i) => f.scale.y = 1.7 + Math.sin(s * 14 + i) * .3); return g; },
  halter() { const g = G(), barra = cil(.045, .045, 1.3, mat(0xc9ced6, { metalness: .5, roughness: .3 }), 16); barra.geometry.translate(0, -.65, 0); barra.rotation.z = Math.PI / 2; g.add(barra);
    [-1, 1].forEach(s => [0, 1].forEach(k => { const d = cil(.28 - k * .06, .28 - k * .06, .12, 0x3f4652, 30); d.geometry.translate(0, -.06, 0); d.rotation.z = Math.PI / 2; d.position.x = s * (.42 + k * .13); g.add(d); })); g.rotation.z = .25; return g; },
  caderno() { const g = G(em(caixaRedonda(.8, .1, 1, .06, 0x6aa6d8, .03), 0, 0, 0), em(caixaRedonda(.74, .1, .94, .04, 0xfbf6ea, .02), .02, .04, 0));
    for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.04, .012, 6, 14), mat(0xc9ced6, { metalness: .4 })); t.position.set(-.4, .06, -.4 + i * .13); t.rotation.y = Math.PI / 2; g.add(t); }
    for (let i = 0; i < 5; i++) g.add(em(caixaRedonda(.5 - (i % 2) * .15, .01, .025, .01, 0xb9c6d8), .02, .1, -.28 + i * .14));
    const lapis = G(em(cil(.035, .035, .6, 0xf6c63a, 6)), em(new THREE.Mesh(new THREE.ConeGeometry(.035, .1, 6), mat(0xf2dba8)), 0, .65, 0), em(cil(.036, .036, .06, 0xf28aa5, 10), 0, -.06, 0)); lapis.rotation.set(Math.PI / 2, 0, .8); lapis.position.set(.15, .2, 0); g.add(lapis);
    g.userData.tick = s => { lapis.position.x = .15 + Math.sin(s * 3) * .08; lapis.position.z = Math.cos(s * 3) * .05; }; g.rotation.x = .7; return g; },
  prancheta() { const g = G(em(caixaRedonda(.8, .06, 1.05, .08, 0xc98a5a, .02), 0, 0, 0), em(caixaRedonda(.7, .02, .9, .02, 0xffffff, .008), 0, .04, .04), em(caixaRedonda(.3, .06, .12, .04, 0x9aa4b2, .02), 0, .06, -.48));
    const ch = [0, 1, 2].map(i => { const c = G(em(caixaRedonda(.12, .04, .12, .03, 0x5fbf7a, .015)), tubo([[-.035, .03, 0], [-.01, .03, .03], [.04, .03, -.035]], .012, 0xffffff, 6, 5)); c.position.set(-.2, .06, -.22 + i * .24); g.add(c, em(caixaRedonda(.35, .02, .04, .015, 0xcfd6e0), .1, .055, -.22 + i * .24)); return c; });
    g.userData.tick = s => ch.forEach((c, i) => c.scale.setScalar(Math.min(1, Math.max(0, (s - .4 - i * .3) * 4)))); g.rotation.x = .9; return g; },
  broto() { const g = G(em(cil(.35, .28, .4, 0xd9825a, 30), 0, -.55, 0), em(cil(.37, .37, .06, 0xe39a6a, 30), 0, -.17, 0), em(cil(.33, .33, .03, 0x6b4a33, 30), 0, -.13, 0));
    const caule = tubo([[0, -.1, 0], [.02, .1, 0], [-.02, .3, 0]], .025, 0x5a9e45, 12, 8); g.add(caule); const fs = [-1, 1].map(s => { const f = folha(.35, .18, 0x7cc05a, -.25); f.position.set(-.02, .3, 0); f.rotation.y = s > 0 ? 0 : Math.PI; f.rotation.z = .35; g.add(f); return f; });
    g.userData.tick = s => { const k = Math.min(1, s / 1.2), e = 1 - Math.pow(1 - k, 3); caule.scale.y = e; fs.forEach(f => { f.scale.setScalar(Math.max(.01, (k - .4) / .6)); f.position.y = -.1 + .4 * e; }); }; return g; },
  calendario() { const g = G(em(caixaRedonda(.9, .9, .12, .1, 0xffffff, .04), 0, 0, 0), em(caixaRedonda(.9, .25, .13, .08, 0xe8604a, .04), 0, .35, .005));
    [-1, 1].forEach(s => g.add(em(cil(.03, .03, .2, 0x9aa4b2, 10), s * .25, .4, .02))); for (let i = 0; i < 12; i++) g.add(em(caixaRedonda(.1, .08, .02, .02, i === 0 ? 0x5fbf7a : 0xdfe6ee, .006), -.3 + (i % 4) * .2, .08 - Math.floor(i / 4) * .14, .07));
    const folha_ = new THREE.Mesh(new THREE.PlaneGeometry(.88, .62), mat(0xfbf6ea, { side: THREE.DoubleSide })); folha_.geometry.translate(0, -.31, 0); const pv = G(folha_); pv.position.set(0, .22, .075); g.add(pv);
    g.userData.tick = s => { pv.rotation.x = -Math.min(Math.PI * .95, Math.max(0, s - .5) * 3); }; g.rotation.y = 0; return g; },
  ilha() { const g = G(em(cil(.7, .55, .3, 0xe2c08a, 30), 0, -.4, 0), em(cil(.72, .72, .06, 0xf2dcae, 30), 0, -.12, 0)); const agua = cil(1.2, 1.2, .04, new THREE.MeshStandardMaterial({ color: 0x7cc8e0, roughness: .15, transparent: true, opacity: .85 }), 40); agua.position.y = -.3; g.add(agua);
    const p = palmeira(5, rng(3), false); p.scale.setScalar(.75); p.position.set(-.15, -.08, 0); g.add(vento(p, .04)); g.scale.setScalar(.72); const gs = P.guardasol(); gs.scale.setScalar(.6); gs.position.set(.3, -.08, .2); g.add(gs);
    const sol = em(esfera(.18, new THREE.MeshStandardMaterial({ color: 0xffd66a, emissive: 0xffc04a, emissiveIntensity: .8 })), .6, .7, -.4); g.add(sol); g.userData.tick = s => { agua.scale.setScalar(1 + Math.sin(s * 2) * .02); p.userData.tick && p.userData.tick(s); }; return g; },
  papel() { const g = G(); [0xf6eec9, 0xe6ecfa, 0xfbe5dc].forEach((c, i) => { const f = caixaRedonda(.7, .02, .9, .04, c, .008); f.position.set(i * .06 - .06, i * .03, -i * .04); f.rotation.y = (i - 1) * .15; g.add(f); });
    for (let i = 0; i < 4; i++) g.add(em(caixaRedonda(.45 - (i % 2) * .12, .01, .03, .012, 0xc9b9a0), .05, .08, -.25 + i * .14)); const lapis = G(em(cil(.035, .035, .6, 0xf6c63a, 6)), em(new THREE.Mesh(new THREE.ConeGeometry(.035, .1, 6), mat(0xf2dba8)), 0, .65, 0)); lapis.rotation.set(Math.PI / 2, 0, -.7); lapis.position.set(.2, .15, .1); g.add(lapis); g.rotation.x = .8; return g; },
  estrela() { return estrelaG(.6, 0xf6d44a); },
  medalha() { const o = OURO(), g = G(em(cil(.45, .45, .1, o, 48), 0, -.05, 0)); g.children[0].rotation.x = Math.PI / 2; const e = estrelaG(.25, 0xfff1b8); e.position.z = .07; g.add(e); [-1, 1].forEach(s => { const f = caixaRedonda(.16, .5, .04, .03, s > 0 ? 0x6aa6d8 : 0xe8604a, .01); f.position.set(s * .1, .62, -.02); f.rotation.z = s * .25; g.add(f); }); return g; },
};
function estrelaG(r, cor) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .45 : r; i ? s.lineTo(Math.cos(a) * rr, -Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, -Math.sin(a) * rr); }
  const g = new THREE.ExtrudeGeometry(s, { depth: r * .25, bevelEnabled: true, bevelThickness: r * .12, bevelSize: r * .1, bevelSegments: 4 }); g.center(); return new THREE.Mesh(g, mat(cor, { roughness: .4, metalness: .15 })); }
function objeto(canvas, tipo, op = {}) {
  garante(); const W = canvas.clientWidth || 200, H = canvas.clientHeight || 200, r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); prepara(r, W, H); r.shadowMap.enabled = false;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .1, 50); cam.position.set(0, .5, 5.2); cam.lookAt(0, 0, 0);
  cena.add(new THREE.HemisphereLight(0xfff6ea, 0x8c8aa0, 1.3)); const k = new THREE.DirectionalLight(0xfff1dd, 2.4); k.position.set(-3, 4, 4); cena.add(k); const f = new THREE.DirectionalLight(0xcfe3ff, .7); f.position.set(3, 1, 2); cena.add(f);
  let obj; if (tipo.startsWith('planta:')) { const nm = tipo.slice(7), p = planta(nm, 5, rng(3)), e = escalaPlanta(nm) * 1.45; p.scale.setScalar(e); p.position.y = -.75; obj = G(p, em(cil(.5, .45, .16, 0x9fd27f, 40), 0, -.91, 0), em(cil(.5, .5, .08, 0x7a5238, 40), 0, -.99, 0)); obj.userData.tick = vento(G(), 0).userData.tick; } else obj = (OBJ[tipo] || OBJ.estrela)(); const pv = G(obj); cena.add(pv); pv.scale.setScalar(.01);
  // confete de massinha
  const n = op.confete === false ? 0 : 46, cores = [0x9fd3a8, 0xf2c66d, 0xa9c4ef, 0xf0b3c8, 0xc9b3ec, 0xf6a98e], conf = [], rc = rng(21);
  for (let i = 0; i < n; i++) { const c = rc() > .5 ? caixaRedonda(.09, .03, .05, .015, cores[i % 6], .008) : esfera(.035, cores[i % 6], 1, 1, 1, 8); const a = rc() * 6.28, v = 2 + rc() * 2.5; c.userData.v = new THREE.Vector3(Math.cos(a) * v, 2.5 + rc() * 3, Math.sin(a) * v * .4); c.userData.w = new THREE.Vector3(rc() * 8, rc() * 8, 0); c.visible = false; cena.add(c); conf.push(c); }
  let raf, vivo = true; const t0 = performance.now(); let tA = t0;
  function q(t) { if (!vivo) return; if (!canvas.isConnected) return parar(); raf = requestAnimationFrame(q); const s = (t - t0) / 1000, dt = Math.min(.05, (t - tA) / 1000); tA = t;
    const e = s < 0 ? 0 : 1 - Math.exp(-s * 6) * Math.cos(s * 11); pv.scale.setScalar(Math.max(.01, e)); pv.rotation.y = (1 - Math.min(1, s * 1.2)) * -3 + Math.sin(s * .9) * .35; pv.position.y = Math.sin(s * 1.6) * .06;
    if (obj.userData.tick) obj.userData.tick(s, dt); if (obj.userData.tampa) obj.userData.tampa.position.y = .38 + Math.max(0, Math.min(1, (s - .5) * 2)) * .5, obj.userData.tampa.rotation.z = Math.max(0, Math.min(1, (s - .5) * 2)) * -.5;
    conf.forEach(c => { if (s < .25) return; c.visible = true; c.position.addScaledVector(c.userData.v, dt); c.userData.v.y -= 6 * dt; c.userData.v.multiplyScalar(.99); c.rotation.x += c.userData.w.x * dt; c.rotation.y += c.userData.w.y * dt; if (c.position.y < -4) c.visible = false; });
    r.render(cena, cam); }
  function parar() { if (!vivo) return; vivo = false; cancelAnimationFrame(raf); cena.traverse(livrar); r.dispose(); try { r.forceContextLoss(); } catch (e) {} }
  raf = requestAnimationFrame(q); return { parar };
}
/* ===== vida: detalhes pequenos e grandes + animações (aplicado em cada ilha) ===== */
// detalhes miúdos espalhados pelo chão
const MIUDO = {
  pedrinhas(rnd, cor = 0xb9b4ad) { const g = G(); for (let i = 0; i < 3; i++) g.add(em(esfera(.018 + rnd() * .014, tom(cor, (rnd() - .5) * .2).getHex(), 1, .55, 1, 8), (rnd() - .5) * .08, .004, (rnd() - .5) * .08)); return g; },
  trevo(rnd) { const g = G(); for (let k = 0; k < 2; k++) { const c = G(); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28; c.add(em(esfera(.014, 0x4f9e3c, 1, .35, 1, 8), Math.cos(a) * .013, .028, Math.sin(a) * .013)); } c.add(tubo([[0, 0, 0], [0, .028, 0]], .003, 0x5a9e45, 3, 4)); c.position.set(k * .03, 0, k * .02); g.add(c); } return g; },
  cogumelinho(rnd) { const g = G(); for (let i = 0; i < 1 + (rnd() * 2 | 0); i++) { const h = .03 + rnd() * .02, x = i * .03; g.add(em(cil(.006, .008, h, 0xf6efe2, 6), x, 0, 0)); g.add(em(new THREE.Mesh(new THREE.SphereGeometry(.018, 10, 6, 0, 6.29, 0, Math.PI / 2), mat(0xd8383a)), x, h, 0)); g.add(em(esfera(.004, 0xffffff), x + .007, h + .012, .004)); } return g; },
  graveto(rnd) { const a = rnd() * 3; return tubo([[0, .006, 0], [Math.cos(a) * .05, .008, Math.sin(a) * .05], [Math.cos(a + .4) * .1, .006, Math.sin(a + .4) * .1]], .005, 0x7a5a3e, 6, 4); },
  folhinha(rnd, cores) { const g = G(); for (let i = 0; i < 3; i++) { const f = esfera(.02, cores[(rnd() * cores.length) | 0], 1, .12, .6, 8); f.position.set((rnd() - .5) * .08, .004, (rnd() - .5) * .08); f.rotation.y = rnd() * 6; g.add(f); } return g; },
  concha(rnd) { const g = G(em(esfera(.016, [0xf6d6c8, 0xf2e6d6, 0xf5b5a5][(rnd() * 3) | 0], 1, .45, 1.2, 8), 0, .005, 0)); return g; },
  montinhoNeve(rnd) { return em(esfera(.05 + rnd() * .03, 0xf8fbff, 1, .35, 1, 10), 0, 0, 0); },
};
function miudos(M, bioma, tam, rnd) {
  const B = M.B, lista = B.neve ? ['montinhoNeve', 'pedrinhas', 'graveto'] : B.mar ? ['concha', 'concha', 'pedrinhas'] : B.rola ? ['pedrinhas', 'pedrinhas', 'graveto'] :
    bioma === 'outono' || bioma === 'bruxas' ? ['folhinha', 'folhinha', 'graveto', 'cogumelinho', 'pedrinhas'] : ['trevo', 'trevo', 'pedrinhas', 'cogumelinho', 'graveto', 'folhinha'];
  const folhas = bioma === 'bruxas' ? [0x8a4a2a, 0x6b3a5a, 0xc96a2a] : bioma === 'outono' ? [0xe8803a, 0xd8583a, 0xf2b84a] : [0x8fcf68, 0x6ab14e, 0xa3b85c];
  const corP = B.rola ? 0xc9895a : B.neve ? 0xc9d2dc : 0xb9b4ad, g = G();
  for (let i = 0; i < 70; i++) { const x = (rnd() - .5) * (tam - .5), z = (rnd() - .5) * (tam - .5); if (!M.livre(x, z, .06)) continue; const k = lista[(rnd() * lista.length) | 0];
    const o = k === 'folhinha' ? MIUDO.folhinha(rnd, folhas) : k === 'pedrinhas' ? MIUDO.pedrinhas(rnd, corP) : MIUDO[k](rnd); o.position.set(x, 0, z); o.rotation.y = rnd() * 6.28; g.add(o); }
  sombra(g, false, true); M.mundo.add(g); }
// passarinhos voando em bando de vez em quando
function bando(rnd, cor = 0x3a3a48, gaivota) { const g = G(), aves = [];
  for (let i = 0; i < (gaivota ? 3 : 5); i++) { const a = G(), corpo = esfera(.035, gaivota ? 0xf6f6f2 : cor, 1.8, .8, .9, 8); a.add(corpo); [-1, 1].forEach(s => { const w = G(), f = esfera(.05, gaivota ? 0xe9ecef : cor, 1.6, .18, .7, 8); f.position.set(0, 0, s * .045); w.add(f); w.userData.s = s; a.add(w); a.userData.asas = (a.userData.asas || []).concat(w); });
    a.position.set(-Math.abs(i - 2) * .22, (i % 2) * .05, (i - 2) * .2); a.userData.f = rnd() * 6; g.add(a); aves.push(a); }
  let t = -rnd() * 12; const dur = 9; g.visible = false;
  g.userData.tick = (s, dt) => { t += dt; if (t < 0) { g.visible = false; return; } const k = t / dur; if (k > 1) { t = -(12 + rnd() * 14); g.visible = false; return; }
    if (g.parent && g.parent.userData.noite) { g.visible = false; return; } g.visible = true; g.position.set(-6 + k * 12, 2.6 + Math.sin(k * 3) * .3, -2 + k * 3); g.rotation.y = -.25;
    aves.forEach(a => a.userData.asas.forEach(w => { w.rotation.x = w.userData.s * Math.sin(s * (gaivota ? 6 : 14) + a.userData.f) * .7; })); };
  return g; }
// ondinhas no lago
function ondinhas(lago, rnd) { const an = [], mt = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.1, .006, 4, 28), mt()); r.rotation.x = Math.PI / 2; r.userData.t = -i * .9; lago.add(r); an.push(r); }
  const g = G(); g.userData.tick = (s, dt) => an.forEach(r => { r.userData.t += dt; const t = r.userData.t; if (t < 0) return; if (t > 2.4) { r.userData.t = -rnd() * 1.5; const a = rnd() * 6.28, d = rnd() * .45; r.position.set(Math.cos(a) * d, .04, Math.sin(a) * d * .65); return; }
    r.scale.setScalar(.3 + t * .9); r.material.opacity = Math.max(0, .55 * (1 - t / 2.4)); }); lago.add(g); return g; }
// pólen/sementinhas flutuando, poeira, névoa, raios de luz
function flutuantes(tipo, n, tam, rnd) { const cfg = { polen: [0xfff7c2, .016], semente: [0xffffff, .02], poeira: [0xe9c088, .02], vagalume: [0xd9f99d, .02] }[tipo];
  const m = new THREE.MeshBasicMaterial({ color: cfg[0], transparent: true, opacity: .85, depthWrite: false }), im = new THREE.InstancedMesh(new THREE.SphereGeometry(cfg[1], 6, 4), m, n), d = new THREE.Object3D();
  const ps = [...Array(n)].map(() => ({ x: (rnd() - .5) * tam, y: .2 + rnd() * 1.6, z: (rnd() - .5) * tam, f: rnd() * 6, v: .1 + rnd() * .15 }));
  im.userData.tick = (s, dt) => { ps.forEach((p, i) => { p.x += dt * p.v * (tipo === 'poeira' ? 1.6 : .6); p.y += Math.sin(s * 1.3 + p.f) * dt * .12; if (p.x > tam / 2) { p.x = -tam / 2; p.z = (rnd() - .5) * tam; }
    d.position.set(p.x, p.y, p.z + Math.sin(s * .7 + p.f) * .2); const k = .7 + Math.sin(s * 2 + p.f) * .3; d.scale.setScalar(k); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; };
  im.castShadow = false; return im; }
function redemoinho(rnd, tam) { const g = G(), n = 36, m = new THREE.MeshBasicMaterial({ color: 0xe2b07a, transparent: true, opacity: .7, depthWrite: false }), im = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 5, 4), m, n), d = new THREE.Object3D(); g.add(im);
  let cx = -tam / 2, cz = (rnd() - .5) * 2;
  g.userData.tick = (s, dt) => { cx += dt * .35; if (cx > tam / 2 + 1) { cx = -tam / 2 - 1; cz = (rnd() - .5) * 3; } for (let i = 0; i < n; i++) { const h = (i / n + s * .15) % 1, a = s * 5 + i * 1.7, r = .05 + h * .35; d.position.set(cx + Math.cos(a) * r, h * 1.3, cz + Math.sin(a) * r); d.scale.setScalar(1 - h * .5); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
    im.instanceMatrix.needsUpdate = true; m.opacity = Math.min(.7, Math.max(0, (tam / 2 + .6 - Math.abs(cx)) * .7)); }; return g; }
function nevoa(rnd, tam, cor = 0xc9b6e6) { const g = G(), ms = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.5 + rnd() * .35, 24), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .16, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.scale.y = .55; m.position.set((rnd() - .5) * (tam - 2.4), .08 + i * .015, (rnd() - .5) * (tam - 2.4)); m.userData.v = .08 + rnd() * .1; m.userData.f = rnd() * 6; g.add(m); ms.push(m); }
  g.userData.tick = (s, dt) => ms.forEach(m => { m.position.x += dt * m.userData.v; if (m.position.x > tam / 2 - 1.3) m.position.x = -tam / 2 + 1.3; const borda = Math.min(1, (tam / 2 - 1.3 - Math.abs(m.position.x)) * 2); m.material.opacity = (.08 + Math.sin(s * .6 + m.userData.f) * .04) * borda; }); return g; }
function raiosLuz(rnd, tam) { const g = G(), rs = [];
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.18, .5, 3.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    c.position.set((rnd() - .5) * (tam - 1.5), 1.5, (rnd() - .5) * (tam - 1.5)); c.rotation.z = .35; c.rotation.x = -.2; c.userData.f = rnd() * 6; g.add(c); rs.push(c); }
  g.userData.tick = (s) => { const n = g.parent && g.parent.userData.noite; rs.forEach(c => { c.visible = !n; c.material.opacity = .06 + Math.sin(s * .5 + c.userData.f) * .045; }); }; return g; }
function brilhosNeve(rnd, tam) { const n = 40, m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.018, 0), m, n), d = new THREE.Object3D(), ps = [...Array(n)].map(() => [(rnd() - .5) * tam, (rnd() - .5) * tam, rnd() * 6, 1 + rnd() * 2]);
  im.userData.tick = (s) => { ps.forEach(([x, z, f, v], i) => { const k = Math.max(0, Math.sin(s * v + f)); d.position.set(x, .03, z); d.scale.setScalar(Math.pow(k, 6) + .001); d.rotation.y = s; d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; }; return im; }
// pétalas caindo das árvores floridas
function chuvaPetalas(arvore, cor, rnd) { const n = 10, m = new THREE.MeshStandardMaterial({ color: cor, roughness: .6, side: THREE.DoubleSide }), im = new THREE.InstancedMesh(new THREE.CircleGeometry(.022, 6), m, n), d = new THREE.Object3D();
  arvore.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(arvore), h = Math.max(.4, b.max.y - arvore.getWorldPosition(new THREE.Vector3()).y), ps = [...Array(n)].map(() => ({ a: rnd() * 6.28, r: .1 + rnd() * .3, y: rnd() * h, f: rnd() * 6, v: .12 + rnd() * .1 }));
  const sx = 1 / (arvore.scale.x || 1); im.userData.tick = (s, dt) => { ps.forEach((p, i) => { p.y -= dt * p.v; if (p.y < 0) { p.y = h * (.7 + rnd() * .3); p.a = rnd() * 6.28; } const r = p.r + (h - p.y) * .25;
    d.position.set((Math.cos(p.a) * r + Math.sin(s + p.f) * .08) * sx, p.y * sx, (Math.sin(p.a) * r) * sx); d.rotation.set(s * 2 + p.f, s * 1.3 + p.f, 0); d.scale.setScalar(sx); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; };
  im.castShadow = false; arvore.add(im); return im; }

// peças médias que enchem cada ambiente (ficam fora do caminho, perto das bordas)
const MEDIO = {
  toco(rnd, musgo) { const g = G(cil(.09, .11, .1, 0x7a5236, 14)); g.add(em(cil(.085, .085, .006, 0xd9b48a, 14), 0, .1, 0)); g.add(em(new THREE.Mesh(new THREE.TorusGeometry(.05, .004, 4, 18), mat(0xb48a5e)), 0, .107, 0)).children; g.children[2].rotation.x = Math.PI / 2;
    if (musgo) g.add(em(esfera(.06, 0x4f9a3f, 1.4, .3, 1.2, 10), .02, .105, 0)); for (let i = 0; i < 3; i++) { const a = i * 2.1; g.add(em(tubo([[0, 0, 0], [Math.cos(a) * .08, -.01, Math.sin(a) * .08]], .02, 0x6b4a30, 4, 6), Math.cos(a) * .08, .02, Math.sin(a) * .08)); } return g; },
  tronco(rnd, musgo) { const g = G(), t = cil(.06, .06, .42, 0x7a5236, 12); t.rotation.z = Math.PI / 2; t.position.set(.21, .06, 0); g.add(t); [-.21, .21].forEach(x => { const c = cil(.056, .056, .004, 0xd9b48a, 12); c.rotation.z = Math.PI / 2; c.position.set(x + (x > 0 ? .002 : -.002), .06, 0); g.add(c); });
    if (musgo) g.add(em(esfera(.07, 0x4f9a3f, 2.2, .35, .8, 10), 0, .11, 0)); for (let i = 0; i < 3; i++) { const x = -.12 + i * .1; g.add(em(cil(.004, .005, .03, 0xf6efe2, 6), x, .1, .04)); g.add(em(new THREE.Mesh(new THREE.SphereGeometry(.016, 10, 6, 0, 6.29, 0, Math.PI / 2), mat(musgo ? 0xf2c14a : 0xc98a4a)), x, .13, .04)); } return g; },
  castelo() { const s = 0xe9c98f, g = G(cil(.14, .16, .08, s, 16)); [[0, 0, .07, .16], [-.09, .05, .05, .11], [.09, -.04, .05, .11]].forEach(([x, z, r, h]) => { g.add(em(cil(r, r * 1.1, h, s, 12), x, .08, z)); const c = new THREE.Mesh(new THREE.ConeGeometry(r * 1.1, .06, 12), mat(0xdcb878)); c.position.set(x, .08 + h + .03, z); g.add(c); });
    g.add(em(cil(.003, .003, .1, 0x7a5a3e, 4), 0, .3, 0)); const b = new THREE.Mesh(new THREE.PlaneGeometry(.05, .03), mat(0xe8415a, { side: THREE.DoubleSide })); b.position.set(.025, .38, 0); g.add(b); g.add(em(cil(.035, .03, .05, 0x2f7de0, 10), .22, 0, .08)); return g; },
  toalha() { const g = G(); for (let i = 0; i < 5; i++) g.add(em(caixaRedonda(.08, .008, .5, .01, mat([0xf25c6e, 0xffffff, 0x2f9ad8, 0xffffff, 0xf25c6e][i]), .002), -.16 + i * .08, .004, 0)); const p = capsula(.035, .45, 0xf6b53a); p.rotation.x = Math.PI / 2; p.scale.y = .25; p.position.set(.32, .015, 0); g.add(p); return g; },
  madeira(rnd) { return tubo([[0, .02, 0], [.12, .03, .04], [.26, .02, -.02], [.34, .025, .05]], .022, 0xb3a48f, 10, 6); },
  arbustoSeco(rnd) { const g = G(); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, h = .1 + rnd() * .12; g.add(tubo([[0, 0, 0], [Math.cos(a) * .04, h * .6, Math.sin(a) * .04], [Math.cos(a) * .1, h, Math.sin(a) * .1]], .005, 0x9a7a52, 6, 4)); } return g; },
  osso() { const g = G(), b = capsula(.012, .14, 0xf3ecd8); b.rotation.z = Math.PI / 2; b.position.y = .012; g.add(b); [-.08, .08].forEach(x => [-.012, .012].forEach(z => g.add(em(esfera(.016, 0xf3ecd8), x, .012, z)))); return g; },
  treno() { const g = G(); [-.06, .06].forEach(z => g.add(em(tubo([[-.18, .0, 0], [.14, 0, 0], [.2, .04, 0], [.17, .07, 0]], .006, 0x8a8f98, 12, 5), 0, .01, z)));
    g.add(em(caixaRedonda(.3, .02, .16, .02, mat(0xd8323a), .006), -.02, .06, 0)); [-.1, .06].forEach(x => [-.06, .06].forEach(z => g.add(em(cil(.006, .006, .05, 0x8a5a3c, 5), x, .01, z)))); return g; },
  gelo(rnd) { const m = new THREE.Mesh(new THREE.CircleGeometry(.36, 28), new THREE.MeshStandardMaterial({ color: 0xcfe8f6, roughness: .05, metalness: .1 })); m.rotation.x = -Math.PI / 2; m.scale.y = .62; m.position.y = .006; const g = G(m); for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(.12 + rnd() * .1, .004), new THREE.MeshBasicMaterial({ color: 0xffffff })); r.rotation.x = -Math.PI / 2; r.rotation.z = rnd() * 3; r.position.set((rnd() - .5) * .3, .008, (rnd() - .5) * .15); g.add(r); } return g; },
  monteNeve(rnd) { const g = G(); for (let i = 0; i < 3; i++) g.add(em(esfera(.12 - i * .025, 0xf8fbff, 1, .5, 1, 12), i * .1 - .1, 0, (rnd() - .5) * .08)); return g; },
  floresMix(rnd, cores) { const g = G(); for (let i = 0; i < 7; i++) { const f = P.florzinha(rnd, cores[i % cores.length]); f.scale.setScalar(1.3 + rnd() * .5); f.position.set((rnd() - .5) * .25, 0, (rnd() - .5) * .25); g.add(f); } return g; },
};
const MEDIOS = { campo: ['toco', 'floresMix', 'floresMix', 'tronco', 'floresMix', 'toco'], outono: ['tronco', 'toco', 'toco', 'tronco', 'toco'], floresta: ['toco:1', 'tronco:1', 'toco:1', 'tronco:1', 'floresMix', 'toco:1', 'floresMix'],
  praia: ['castelo', 'toalha', 'madeira', 'madeira', 'castelo'], deserto: ['arbustoSeco', 'arbustoSeco', 'osso', 'arbustoSeco', 'osso', 'arbustoSeco'], inverno: ['gelo', 'gelo', 'monteNeve', 'monteNeve', 'monteNeve', 'tronco'],
  natal: ['treno', 'monteNeve', 'monteNeve', 'monteNeve'], pascoa: ['floresMix', 'floresMix', 'toco', 'floresMix'], zen: ['floresMix', 'floresMix'], bruxas: ['toco', 'tronco', 'toco'] };
function medios(M, bioma, tam, rnd) { const l = MEDIOS[bioma]; if (!l) return; let n = 0;
  for (let i = 0; i < 160 && n < l.length; i++) { const a = rnd() * 6.28, r = tam / 2 - .75 - rnd() * .7, x = Math.max(-tam / 2 + .6, Math.min(tam / 2 - .6, Math.cos(a) * r * 1.2)), z = Math.max(-tam / 2 + .6, Math.min(tam / 2 - .6, Math.sin(a) * r * 1.2)), rr = l[n] === 'gelo' ? .55 : .34;
    if (!M.livre(x, z, rr)) continue; const [k, arg] = l[n].split(':'); const o = k === 'floresMix' ? MEDIO.floresMix(rnd, M.B.flores || [0xffffff]) : MEDIO[k](rnd, !!arg); o.scale.multiplyScalar(k === 'gelo' || k === 'toalha' ? 1.7 : 2.3); o.position.set(x, 0, z); o.rotation.y = rnd() * 6.28; M.ocupa(x, z, rr); n++;
    // v211 · tocos, troncos, castelos e afins também podem ser mexidos e guardados
    const kk = 'deco:m' + n, ov = (M.deco || {})[kk], e = { k: kk, x: +x.toFixed(2), z: +z.toFixed(2), r: Math.round(o.rotation.y * 180 / Math.PI) }; DECO_R[kk] = Math.min(.4, rr); Object.assign(o.userData, { k: kk, e, deco: 1, d0: Object.assign({}, e) });
    if (ov && !Array.isArray(ov)) { if (!ov.t && M.tiposFalta) M.tiposFalta[kk] = o.userData.tipo; continue; } if (Array.isArray(ov)) { e.x = ov[0]; e.z = ov[1]; e.r = ov[2] || 0; o.position.set(e.x, 0, e.z); o.rotation.y = e.r * Math.PI / 180; } M.coisas.add(sombra(o)); } }
const PETALA = { 'Cerejeira': 0xf9c0d3, 'Ipê-amarelo': 0xf9e07a, 'Ipê-roxo': 0xd9a8e8, 'Bordo-japonês': 0xd8583a };
function vida(M, bioma, tam, semente) { const rnd = rng(semente || 3), B = M.B;
  medios(M, bioma, tam, rnd); miudos(M, bioma, tam, rnd);
  // capim, florzinhas e moitas do chão balançam com o vento
  M.coisas.children.forEach(o => { if (o.userData.k || o.userData.tick || o.userData.nome) return; const b = new THREE.Box3().setFromObject(o), h = b.max.y - b.min.y; if (h > 0 && h < .35) vento(o, .06 + rnd() * .04, 1.6 + rnd() * .8); });
  // flores balançando cada uma no seu ritmo
  M.mundo.traverse(o => { if (o.userData.cab && !o.userData.tick) { const f = rnd() * 6, r0x = o.rotation.x, r0z = o.rotation.z; o.userData.tick = s => { o.rotation.z = r0z + Math.sin(s * 1.7 + f) * .12; o.rotation.x = r0x + Math.cos(s * 1.3 + f) * .08; }; } });
  // pétalas caindo das árvores floridas e ondinhas no lago
  M.mundo.traverse(o => { const nm = o.userData.nome; if (nm && PETALA[nm] && !o.userData.plv && o !== M.plv) chuvaPetalas(o, PETALA[nm], rnd); });
  M.mundo.traverse(o => { if (o.userData.nome === 'lago' && !o.userData.ondas) { o.userData.ondas = 1; ondinhas(o, rnd); } });
  // grandes: bando de pássaros, e o clima de cada ambiente
  M.mundo.add(B.mar ? bando(rnd, 0, true) : bando(rnd, bioma === 'bruxas' ? 0x2a2030 : 0x3a3a48));
  if (bioma === 'campo' || bioma === 'pascoa' || bioma === 'zen') M.mundo.add(flutuantes(bioma === 'campo' ? 'semente' : 'polen', 26, tam - .6, rnd));
  if (B.rola) { M.mundo.add(redemoinho(rnd, tam)); M.mundo.add(flutuantes('poeira', 22, tam - .6, rnd)); }
  if (B.mar) M.mundo.add(flutuantes('polen', 12, tam - .6, rnd));
  if (bioma === 'bruxas') M.mundo.add(nevoa(rnd, tam));
  if (bioma === 'floresta') M.mundo.add(nevoa(rnd, tam, 0xd6f5e6));
  if (B.neve) M.mundo.add(brilhosNeve(rnd, tam - .5));
  if (bioma === 'outono') M.mundo.add(flutuantes('polen', 14, tam - .6, rnd));
  if (CLIMA[bioma]) CLIMA[bioma](M, tam, rnd);
}
/* ===== Novos ambientes: cenário, plantas e bichos de cada um ===== */
// material que brilha (lava, cristal): forte à noite, médio de dia
const brilha = (o, dia = .6, noite = 1.6) => { o.traverse(x => { if (x.isMesh && x.material && x.material.emissive) { x.userData.luzDia = dia; x.userData.luzNoite = noite; x.material.emissiveIntensity = dia; } }); return o; };
const matBrilho = (c, e, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, emissive: e ?? c, emissiveIntensity: .6, roughness: .3 }, o));
// troca cores de um grupo (sem mexer no material dos outros)
function recor(g, mapa) { const cache = new Map(); g.traverse(x => { if (!x.isMesh || !x.material || !x.material.color || x.userData.olho) return; const h = x.material.color.getHex(); if (mapa[h] === undefined) return;
  let nm = cache.get(x.material); if (!nm) { const v = mapa[h]; nm = typeof v === 'object' ? v : x.material.clone(); if (typeof v !== 'object') nm.color.setHex(v); cache.set(x.material, nm); } x.material = nm; if (nm.emissive && nm.emissive.getHex()) { x.userData.luzDia = .5; x.userData.luzNoite = 1.5; } }); return g; }
function texCai() { const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(170,222,240,.85)'; x.fillRect(0, 0, 32, 128);
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${.35 + Math.random() * .55})`; x.fillRect(Math.random() * 30, Math.random() * 128, 1 + Math.random() * 2.5, 10 + Math.random() * 30); }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
function texEspiral(cores) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.lineWidth = 9; x.lineCap = 'round';
  cores.forEach((cor, k) => { x.strokeStyle = cor; x.beginPath(); for (let t = 0; t < 1; t += .01) { const a = t * 6.28 * 3 + k * 6.28 / cores.length, r = t * 60; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.stroke(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

Object.assign(P, {
  // vulcão: cone de pedra, lava na boca e escorrendo, fumaça subindo
  vulcaoMonte(rnd, lavaForte = true) { const g = G(), pts = [], R = y => .78 - y / .95 * .56; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(R(t * .95) + Math.sin(t * 11) * .018, t * .95)); } pts.push(new THREE.Vector2(.17, .9), new THREE.Vector2(.001, .86));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 30), mat(0x5b4b52, { flatShading: true }))); g.add(em(new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 6, 22), mat(0x4a3c42, { flatShading: true })), 0, .94, 0)).children; g.children[1].rotation.x = Math.PI / 2;
    const lv = matBrilho(0xff8a3a, 0xff5a1a), boca = new THREE.Mesh(new THREE.CircleGeometry(.19, 22), lv); boca.rotation.x = -Math.PI / 2; boca.position.y = .93; g.add(boca);
    (lavaForte ? [.5, 2.3, 4.3] : [.7]).forEach((a, i) => { const ps = [.93, .75, .55, .32, .1].map((y, k) => { const aa = a + Math.sin(k * 1.7 + i) * .12, r = R(y) + .012; return [Math.cos(aa) * r, y, Math.sin(aa) * r]; }); g.add(tubo(ps, .026 - i * .003, lv, 18, 6)); });
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.28; g.add(em(esfera(.06 + rnd() * .05, 0x6a5a60, 1, .6, 1, 8), Math.cos(a) * .72, .02, Math.sin(a) * .72)); }
    const fumos = [0, 1, 2, 3, 4].map(() => { const f = esfera(.09, new THREE.MeshStandardMaterial({ color: 0xc9c0c4, transparent: true, opacity: .5, depthWrite: false }), 1, 1, 1, 10); g.add(f); return f; });
    g.userData.tick = s => fumos.forEach((f, i) => { const q = (s * .18 + i / 5) % 1; f.position.set(Math.sin(q * 5 + i) * .1, 1 + q * 1.1, Math.cos(q * 4 + i) * .06); f.scale.setScalar(.5 + q * 1.8); f.material.opacity = Math.sin(q * Math.PI) * .5; });
    g.add(ao(.85, .3)); return brilha(sombra(g), .9, 2); },
  rachaLava(rnd) { const g = G(), lv = matBrilho(0xff7a2a, 0xff4a10); const risca = (x, z, a, n) => { for (let i = 0; i < n; i++) { const l = .07 + rnd() * .09; a += (rnd() - .5) * 1.3; const b = new THREE.Mesh(new THREE.BoxGeometry(l, .01, .018 + rnd() * .012), lv); b.position.set(x + Math.cos(a) * l / 2, .003, z + Math.sin(a) * l / 2); b.rotation.y = -a; g.add(b); x += Math.cos(a) * l; z += Math.sin(a) * l; if (i === 1 && n > 3) risca(x, z, a + 1.2, 2); } };
    risca(0, 0, rnd() * 6.28, 5); return brilha(g, .9, 2.2); },
  // cristais grandes em cacho
  cristais(rnd, cores = [0xb9a3ea, 0x8fc7f0, 0xf5a9c3], esc = 1) { const g = G(); for (let i = 0; i < 5; i++) { const c = cores[i % cores.length], h = (.2 + rnd() * .26) * esc * (i ? .7 : 1.15), r = (.035 + rnd() * .02) * esc, m = matBrilho(c, c, { roughness: .12, metalness: .1, flatShading: true });
      const p = G(cil(r, r, h, m, 6), em(new THREE.Mesh(new THREE.ConeGeometry(r, r * 2.4, 6), m), 0, h + r * 1.2, 0)); p.position.set(i ? (rnd() - .5) * .18 * esc : 0, 0, i ? (rnd() - .5) * .18 * esc : 0); p.rotation.set((rnd() - .5) * .8 * (i ? 1 : .15), rnd() * 6, (rnd() - .5) * .8 * (i ? 1 : .15)); g.add(p); }
    g.add(ao(.2 * esc)); return brilha(sombra(g), .35, 1.5); },
  estalagmite(rnd, cor = 0x7a6a9a) { const g = G(); for (let i = 0; i < 3; i++) { const h = (.2 + rnd() * .35) * (i ? .6 : 1), c = new THREE.Mesh(new THREE.ConeGeometry(.06 + rnd() * .03, h, 7), mat(i % 2 ? tom(cor, .12).getHex() : cor, { flatShading: true })); c.position.set(i ? (rnd() - .5) * .14 : 0, h / 2, i ? (rnd() - .5) * .14 : 0); g.add(c); } return sombra(g); },
  // cachoeira: paredão de pedra com água caindo num poço
  cachoeira(rnd) { const g = G(), rc = [0x9d9aa8, 0x8c8998, 0xaeabb8];
    g.add(em(caixaRedonda(1.05, 1.05, .5, .12, mat(0x948f9e, { flatShading: true }), .05), 0, .5, -.05));
    [[-.42, .3, .12, .26], [.44, .25, .1, .28], [-.3, .9, .05, .28], [.3, .92, .04, .3], [0, 1.05, -.1, .32], [-.52, .7, 0, .22], [.55, .68, 0, .22]].forEach(([x, y, z, r], i) => { const b = bolha(r, rc[i % 3], rnd, .08, 2); b.position.set(x, y, z); g.add(b); if (y > .6) g.add(em(esfera(r * .85, i % 2 ? 0x5fae45 : 0x4f9e3c, 1.1, .32, 1.1, 10), x, y + r * .62, z)); });
    const tex = texCai(), ag = new THREE.PlaneGeometry(.34, 1.06, 1, 12), ap = ag.attributes.position; for (let i = 0; i < ap.count; i++) { const y = ap.getY(i); ap.setZ(i, .03 * Math.max(0, -y)); } ag.computeVertexNormals(); // a queda se curva um pouco para frente embaixo
    const agua = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); agua.position.set(0, .54, .245); agua.renderOrder = 3; g.add(agua);
    const forma = new THREE.Shape(); forma.absellipse(0, 0, .42, .26, 0, 6.29); const poco = new THREE.Mesh(new THREE.ShapeGeometry(forma, 24), new THREE.MeshStandardMaterial({ color: 0x8fd0e6, roughness: .08, transparent: true, opacity: .85 })); poco.rotation.x = -Math.PI / 2; poco.position.set(0, .03, .42); g.add(poco);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; g.add(em(P.pedra(rnd, .55 + rnd() * .3, false, rc), Math.cos(a) * .46, 0, .42 + Math.sin(a) * .3)); }
    const esp = [0, 1, 2, 3, 4, 5].map(i => { const e = esfera(.04, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .85 }), 1, .6, 1, 8); g.add(e); return e; });
    g.userData.tick = s => { tex.offset.y = (s * .9) % 1; esp.forEach((e, i) => { const q = (s * .9 + i / 6) % 1; e.position.set(Math.sin(i * 2.3) * .14, .04 + Math.sin(q * Math.PI) * .07, .27 + q * .12); e.scale.setScalar(.6 + q * .9); e.material.opacity = (1 - q) * .9; }); };
    return sombra(g); },
  taboal(rnd) { const g = G(); for (let i = 0; i < 7; i++) { const a = rnd() * 6.28, d = rnd() * .08, h = .3 + rnd() * .22, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (i % 2) { const f = folha(h * 1.1, .02, 0x6a9a4a, .2); f.position.set(x, 0, z); f.rotation.set(0, a, 1.45); g.add(f); } else { g.add(tubo([[x, 0, z], [x * 1.4, h, z * 1.4]], .005, 0x7a9a4a, 4, 5)); g.add(em(capsula(.016, .07, 0x7a4a2a), x * 1.4, h - .02, z * 1.4)); g.add(em(cil(.002, .002, .04, 0x9a8a5a, 4), x * 1.4, h + .03, z * 1.4)); } }
    return sombra(vento(g, .04, 1.4)); },
  coral(rnd, cor) { const g = G(), ramo = (p, d, l, r, n) => { const q = p.clone().addScaledVector(d, l); g.add(tubo([p, q], r, cor, 4, 6)); g.add(em(esfera(r * 1.15, cor, 1, 1, 1, 8), q.x, q.y, q.z));
      if (n > 0) for (let k = 0; k < 2; k++) ramo(q, d.clone().add(new THREE.Vector3((rnd() - .5) * 1.4, .35, (rnd() - .5) * 1.4)).normalize(), l * .74, r * .8, n - 1); };
    ramo(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), .12, .022, 2); return sombra(g); },
  coralBola(rnd, cor) { const b = bolha(.13, cor, rnd, .14, 3); b.scale.y = .7; b.position.y = .05; return sombra(G(b, ao(.16))); },
  pirulito(rnd, cores = ['#f472b6', '#60a5fa', '#facc15']) { const g = G(), h = .4 + rnd() * .3; g.add(cil(.012, .012, h, 0xfbf8f2, 8)); const m = new THREE.MeshStandardMaterial({ map: texEspiral(cores), roughness: .35 });
    const d = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .04, 32), [mat(0xf9c0d3, { roughness: .35 }), m, m]); d.rotation.x = Math.PI / 2; d.position.y = h + .12; g.add(d); g.add(ao(.12)); return sombra(vento(g, .015, 1)); },
  goma(rnd, cor) { const g = G(); const b = esfera(.07, new THREE.MeshStandardMaterial({ color: cor, roughness: .25, transparent: true, opacity: .92 }), 1, 1.05, 1, 16); b.position.y = .06; b.scale.y = 1.2; g.add(b);
    for (let i = 0; i < 8; i++) { const a = rnd() * 6.28, y = rnd(); g.add(em(esfera(.008, 0xffffff, 1, 1, 1, 6), Math.cos(a) * .07 * (1 - y * .3), .04 + y * .1, Math.sin(a) * .07 * (1 - y * .3))); } return sombra(g); },
  arcoIris() { const g = G(), cs = [0xf87171, 0xfb923c, 0xfacc15, 0x4ade80, 0x60a5fa, 0xa78bfa]; cs.forEach((c, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(1.05 - i * .07, .036, 8, 40, Math.PI), mat(c, { roughness: .5 })); g.add(t); });
    [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) g.add(em(esfera(.12 + (i % 2) * .05, 0xffffff, 1, .8, 1, 12), s * (.87 + (i - 1.5) * .09), .04 + (i % 2) * .06, (i - 1.5) * .06)); }); return sombra(g, true, false); },
  cupcake(rnd, cor = 0xf9a8d4) { const g = G(), pts = []; for (let i = 0; i <= 6; i++) pts.push(new THREE.Vector2(.1 + i * .012, i * .022)); const forma = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), mat(0xf6e7c8, { flatShading: true })); g.add(forma);
    for (let i = 0; i < 3; i++) g.add(em(esfera(.15 - i * .04, cor, 1, .55, 1, 16), 0, .15 + i * .06, 0)); g.add(em(esfera(.03, 0xe0413a), 0, .32, 0)); for (let i = 0; i < 10; i++) { const a = rnd() * 6.28, r = .05 + rnd() * .07; g.add(em(capsula(.004, .015, [0xffffff, 0x60a5fa, 0xfacc15][i % 3]), Math.cos(a) * r, .2 + rnd() * .04, Math.sin(a) * r)); }
    g.add(ao(.18)); return sombra(g); },
  pilarPedra(rnd, musgo = true) { const g = G(), n = 3 + Math.floor(rnd() * 2); let y = 0; for (let i = 0; i < n; i++) { const w = .32 - i * .04 + rnd() * .04, h = .18 + rnd() * .1; const b = caixaRedonda(w, h, w * (.8 + rnd() * .2), .05, mat([0xa8a4ae, 0x9a96a2, 0xb4b0ba][i % 3], { flatShading: true }), .03); b.position.y = y + h / 2; b.rotation.y = rnd() * .5; g.add(b); y += h; }
    if (musgo) { g.add(em(esfera(.17, 0x5fae45, 1, .35, 1, 12), 0, y, 0)); g.add(em(esfera(.09, 0x6fbd52, 1, .5, 1, 10), .06, y + .03, .04)); } g.add(ao(.3)); return sombra(g); },
  espinhoGelo(rnd, esc = 1) { const g = G(), m = new THREE.MeshStandardMaterial({ color: 0xbfe6f8, roughness: .08, metalness: .05, transparent: true, opacity: .88, flatShading: true });
    for (let i = 0; i < 5; i++) { const h = (.35 + rnd() * .55) * (i ? .7 : 1.1) * esc, r = (.06 + rnd() * .04) * esc, c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), i % 2 ? m : mat(0xe6f6ff, { roughness: .1, flatShading: true }));
      c.position.set(i ? (rnd() - .5) * .22 * esc : 0, h / 2, i ? (rnd() - .5) * .22 * esc : 0); c.rotation.set((rnd() - .5) * .5, 0, (rnd() - .5) * .5); g.add(c); } g.add(ao(.22 * esc)); return sombra(g); },
  bloco(rnd) { const g = G(), m = new THREE.MeshStandardMaterial({ color: 0xd6efff, roughness: .1, transparent: true, opacity: .9 }); g.add(em(caixaRedonda(.34, .24, .3, .05, m, .03), 0, .12, 0)); g.add(em(caixaRedonda(.22, .16, .2, .04, m, .03), .05, .32, 0)); g.children[1].rotation.y = .5; g.add(em(caixaRedonda(.36, .03, .32, .02, mat(0xffffff), .01), 0, .25, 0)); return sombra(g); },
  // lago escuro do pântano, com vitórias-régias
  brejo(rnd) { const g = P.lago(rnd); recor(g, { 0x9fdcea: 0x7d9a6a, 0x3f97ad: 0x3e5a3a }); for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, r = rnd() * .45, f = new THREE.Mesh(new THREE.CircleGeometry(.08 + rnd() * .04, 16, .3, 5.9), mat(i % 2 ? 0x5f9a3f : 0x6fae4a, { side: THREE.DoubleSide })); f.rotation.x = -Math.PI / 2; f.position.set(Math.cos(a) * r * 1.3, .04, Math.sin(a) * r * .8); g.add(f);
      if (i === 2) g.add(em(esfera(.025, 0xf6c0d8, 1, .6, 1, 8), f.position.x, .05, f.position.z)); } return g; },
  musgoPendente(rnd, g, n = 8, alt = .9, raio = .35) { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = raio * (.6 + rnd() * .4), y = alt * (.75 + rnd() * .25), l = .12 + rnd() * .18; g.add(tubo([[Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * r * 1.02, y - l, Math.sin(a) * r * 1.02]], .008, 0x7a9a5a, 4, 4)); } return g; },
  fardo() { const g = G(), f = cil(.12, .12, .24, 0xe8c86a, 16); f.rotation.z = Math.PI / 2; f.position.set(.12, .12, 0); g.add(f); [-.06, .06].forEach(x => { const a = new THREE.Mesh(new THREE.TorusGeometry(.122, .006, 4, 20), mat(0xb8903a)); a.rotation.y = Math.PI / 2; a.position.set(.12 + x, .12, 0); g.add(a); }); return sombra(g); },
});

const rochaE = (rnd, s = 1) => P.pedra(rnd, s, false, [0x4f4248, 0x5a4c52, 0x463a40]);
Object.assign(BIOMAS, {
  selva: { topo: 0x4fa24a, borda: 'moitaE', terra: 0x6b4430, faixa: 0x4a2e20, tufo: 0x5aa84a, flores: [0xf2709a, 0xf6c63a, 0xe8483a, 0xb9a3ea],
    deco(c) { { const v = P.vulcaoMonte(c.rnd, false); v.scale.setScalar(1.25); c.tenta(v, -2.05, -2.05, .8); }
      [[2.3, -2.3, 1.15], [-2.45, .2, 1], [2.45, -.6, .9]].forEach(([x, z, e]) => c.tenta(P.coqueiro(c.rnd, e), x, z, .4));
      [[1.4, -2.55], [-2.5, -.9], [-2.4, 1.5]].forEach(([x, z]) => { const p = planta('Bananeira', 5, c.rnd); p.scale.setScalar(1.5); c.tenta(sombra(vento(G(p, ao(.3)), .02)), x, z, .35); });
      [[-1.2, -2.6], [2.55, 1.0], [-2.6, 2.5], [.4, -2.65]].forEach(([x, z]) => { const p = planta('Costela-de-adão', 5, c.rnd); p.scale.setScalar(1.8); c.tenta(sombra(G(p)), x, z, .3); });
      for (let i = 0; i < 3; i++) c.tenta(esc(planta('Samambaia', 5, c.rnd), 1.6), 2.5 - i * .45, 2.5, .22); } },
  vulcao: { topo: 0x5a4a50, borda: (r, i, rnd) => rochaE(rnd, 1.3), terra: 0x3e3034, faixa: 0x2a2024, tufo: 0x6a5a48, semGrama: 1, flores: [0xff7a2a, 0xf6c63a], part: 'brasa',
    deco(c) { { const v = P.vulcaoMonte(c.rnd); v.scale.setScalar(1.75); c.tenta(v, -1.95, -1.95, 1.05); }
      [[2.3, -2.3, 1.4], [-2.45, .6, 1.1], [1.4, -2.55, 1]].forEach(([x, z, e]) => c.tenta(P.arvoreSeca(c.rnd, false, e, 0x2e2428), x, z, .35));
      [[-.9, 1.4], [1.3, 1.2], [-1.6, -.3], [.6, -1.5], [2.0, .2], [-.4, 2.0], [1.9, 2.1]].forEach(([x, z]) => { const r = P.rachaLava(c.rnd); r.scale.setScalar(1.6); c.tenta(r, x, z, .25); });
      [[2.55, 2.4, 1.5], [2.5, -1.2, 1.2], [-2.5, 2.3, 1.3], [-.6, -2.6, 1.1]].forEach(([x, z, s]) => c.tenta(rochaE(c.rnd, s), x, z, .25)); } },
  cristal: { topo: 0x6a5a8f, borda: (r, i, rnd) => P.estalagmite(rnd, [0x7a6a9a, 0x6a5a8a][i % 2]), terra: 0x3f3460, faixa: 0x2a2244, tufo: 0x8a7ab8, semGrama: 1, flores: [0xb9a3ea, 0x7dd3fc, 0xf5a9c3], part: 'brilho', magica: 1,
    deco(c) { c.tenta(P.cristais(c.rnd, [0xb9a3ea, 0xc4b5fd, 0x8fc7f0], 2.6), -2.1, -2.1, .65); c.tenta(P.cristais(c.rnd, [0x7dd3fc, 0x93c5fd, 0xa5f3fc], 2), 2.25, -2.25, .5); c.tenta(P.cristais(c.rnd, [0xf5a9c3, 0xf9a8d4, 0xc4b5fd], 1.7), -2.35, .4, .45);
      [[2.45, 1.1, 1.3], [-1.1, -2.5, 1.2], [1.0, -2.55, 1], [-2.5, 2.2, 1.1], [2.5, -.8, 1]].forEach(([x, z, e], i) => c.tenta(P.cristais(c.rnd, [[0xb9a3ea, 0x8fc7f0], [0xf5a9c3, 0xb9a3ea], [0x7dd3fc, 0xa5f3fc]][i % 3], e), x, z, .3));
      [[-2.5, -1.0], [1.8, 2.45], [-1.6, 2.5]].forEach(([x, z], i) => { const o = P.cogGigante(c.rnd); o.scale.setScalar(1.5 + (i % 2) * .4); c.tenta(o, x, z, .3); }); } },
  lagoa: { topo: 0x6fb85a, borda: 'moita', terra: 0x6a5040, faixa: 0x4e3a2e, tufo: 0x7cc060, flores: [0x8fb2f0, 0xffffff, 0xf6d44a, 0xb9a3ea],
    deco(c) { const cq = P.cachoeira(c.rnd); cq.scale.setScalar(1.35); c.tenta(cq, -2.0, -2.0, .85, Math.PI / 4);
      { const l = P.lago(c.rnd); l.userData.nome = 'lago'; c.tenta(l, 1.5, -1.2, .95); } [[.5, -1.9], [2.5, -.3]].forEach(([x, z]) => c.tenta(esc(P.taboal(c.rnd), 1.6), x, z, .22));
      [[2.3, -2.5, 1.3], [-2.45, .5, 1.15], [-2.5, 1.6, .9], [.2, -2.6, .95]].forEach(([x, z, e]) => c.tenta(P.pinheiro(c.rnd, 0x4f8a5a, e), x, z, .4));
      [[2.5, 2.3, 1.3], [-1.5, 2.55, 1], [2.55, 1.1, .9]].forEach(([x, z, s]) => c.tenta(P.pedra(c.rnd, s), x, z, .25)); } },
  coral: { topo: 0xf6e3b8, terra: 0xe8c896, faixa: 0xd0a468, tufo: 0x8fd08a, mar: 1, flores: [0xf06a8a, 0xf6c63a, 0xffffff], part: 'petala',
    deco(c) { [[-2.3, -2.2, 1.2], [-2.5, -.4, .95], [-1.1, -2.55, 1.05]].forEach(([x, z, e]) => c.tenta(P.coqueiro(c.rnd, e), x, z, .4));
      const cs = [0xf97366, 0xf472b6, 0xfbbf24, 0xa78bfa, 0xfb923c]; [[2.35, -2.3], [2.5, -1.4], [2.45, 2.0], [1.5, 2.55], [2.55, -.5]].forEach(([x, z], i) => { const o = i % 2 ? P.coralBola(c.rnd, cs[i]) : P.coral(c.rnd, cs[i]); o.scale.setScalar(i % 2 ? 1.6 : 2.2); c.tenta(o, x, z, .25); });
      [[-2.4, 1.3], [-2.4, 2.4]].forEach(([x, z]) => { const p = planta('Hibisco', 5, c.rnd); p.scale.setScalar(1.6); c.tenta(sombra(G(p)), x, z, .3); });
      for (let i = 0; i < 6; i++) c.tenta(i % 2 ? P.estrela(c.rnd) : P.concha(c.rnd), (c.rnd() - .5) * 5, (c.rnd() - .5) * 5, .1); } },
  doces: { topo: 0xf9c6dc, borda: (r, i, rnd) => P.goma(rnd, [0xf87171, 0x60a5fa, 0xfacc15, 0x4ade80, 0xa78bfa][i % 5]), terra: 0x7a4a34, faixa: 0x5a3424, banda: 0xfbeff4, tufo: 0xf5a9c3, semGrama: 1, flores: [0xf472b6, 0x93c5fd, 0xfde68a, 0xc4b5fd], part: 'petala',
    deco(c) { { const a = P.arcoIris(); a.scale.setScalar(1.25); c.tenta(a, -1.7, -2.45, .7, Math.PI / 4.5); }
      [[-2.35, -.6, 'rosa'], [2.3, -2.3, 'lilas'], [-2.45, 1.0, 'menta'], [2.45, -1.2, 'rosa']].forEach(([x, z, t], i) => c.tenta(P.arvore(c.rnd, t, 1 + (i % 2) * .2, 'bola'), x, z, .45));
      [[1.2, -2.55], [-2.55, 2.2], [2.5, 2.3], [.3, -2.6]].forEach(([x, z], i) => c.tenta(esc(P.pirulito(c.rnd, [['#f472b6', '#60a5fa', '#facc15'], ['#a78bfa', '#f9a8d4'], ['#4ade80', '#fb923c', '#f472b6']][i % 3]), 1.6), x, z, .22));
      [[2.5, .3], [-1.3, 2.55]].forEach(([x, z], i) => c.tenta(esc(P.cupcake(c.rnd, i ? 0xc4b5fd : 0xf9a8d4), 1.6), x, z, .28)); [[-2.6, -1.6], [1.9, 2.55], [2.6, 1.3]].forEach(([x, z]) => c.tenta(esc(P.bengala(), 1.8), x, z, .1)); } },
  pantano: { topo: 0x6a8a48, borda: 'moitaE', terra: 0x4a3a2a, faixa: 0x30261c, tufo: 0x7a8f4a, flores: [0xd9c3f0, 0xf6e7a8, 0xffffff],
    deco(c) { { const b = P.brejo(c.rnd); b.userData.nome = 'lago'; c.tenta(b, 1.45, -1.3, .95); } { const b = P.brejo(c.rnd); b.userData.nome = 'lago'; b.scale.setScalar(.7); c.tenta(b, -1.4, 1.7, .7); }
      [[-2.2, -2.2, 1.35], [2.35, 2.2, 1.05], [-2.45, -.4, 1.1]].forEach(([x, z, e]) => { const a = P.arvore(c.rnd, 'musgo', e, 'chorao'); P.musgoPendente(c.rnd, a, 9, .9 * e, .38 * e); c.tenta(a, x, z, .5); });
      [[2.3, -2.4, 1.3], [-.7, -2.55, 1]].forEach(([x, z, e]) => c.tenta(P.arvoreSeca(c.rnd, false, e, 0x4a3e34), x, z, .35));
      [[.4, -2.2], [2.55, -.2], [-2.5, 1.0], [2.5, .7]].forEach(([x, z]) => c.tenta(esc(P.taboal(c.rnd), 1.7), x, z, .22)); [[-1.7, -2.5], [2.6, 1.5]].forEach(([x, z]) => c.tenta(esc(P.cogumelos(c.rnd), 1.8), x, z, .2)); } },
  colinas: { topo: 0x86c95a, borda: 'moitaP', terra: 0x7a5238, faixa: 0x5e3e2a, tufo: 0x9fd47a, flores: [0xf472b6, 0xfacc15, 0xffffff, 0xa78bfa, 0xf87171], part: 'petala',
    deco(c) { c.tenta(P.moinho(), -2.05, -2.05, .6, -.5);
      [[2.3, -2.3, 'verde', 1.1], [-2.45, .6, 'lima', .9]].forEach(([x, z, t, e]) => c.tenta(P.arvore(c.rnd, t, e, 'bola'), x, z, .45));
      [[2.45, -.9], [-1.0, -2.55], [1.3, -2.55]].forEach(([x, z], i) => c.tenta(esc(P.pilarPedra(c.rnd), 1.3 + (i % 2) * .3), x, z, .3));
      [[2.4, 2.2], [-2.5, 2.3], [-2.5, -.6]].forEach(([x, z]) => { const o = MEDIO.floresMix(c.rnd, [0xf472b6, 0xfacc15, 0xa78bfa]); o.scale.setScalar(2.3); c.tenta(sombra(o), x, z, .3); });
      [[2.55, 1.1], [.2, -2.65]].forEach(([x, z]) => c.tenta(esc(P.fardo(), 1.7), x, z, .25)); } },
  geleira: { topo: 0xe9f3fb, borda: 'rochaN', terra: 0x7486a0, faixa: 0x56688a, tufo: 0xcfe2f0, neve: 1, flores: [0xbfe3f7, 0xffffff], part: 'neve',
    deco(c) { c.tenta(P.espinhoGelo(c.rnd, 2.6), -2.1, -2.1, .7); c.tenta(P.espinhoGelo(c.rnd, 1.9), 2.25, -2.25, .5); c.tenta(P.espinhoGelo(c.rnd, 1.5), -2.4, .5, .4);
      [[2.45, 1.0], [-1.1, -2.5], [-2.5, 2.2]].forEach(([x, z]) => c.tenta(esc(P.bloco(c.rnd), 1.7), x, z, .3)); [[1.1, -2.55, 1.05], [2.5, -.8, .85]].forEach(([x, z, e]) => c.tenta(P.pinheiro(c.rnd, 0x4f7f86, e, true), x, z, .35));
      [[2.55, 2.4], [-2.55, -.8], [1.7, 2.55]].forEach(([x, z], i) => c.tenta(esc(P.gelinho(c.rnd), 1.6 + (i % 2) * .4), x, z, .2)); } },
});
Object.assign(MEDIOS, { selva: ['toco:1', 'tronco:1', 'floresMix', 'toco:1'], vulcao: ['osso', 'arbustoSeco', 'arbustoSeco'], lagoa: ['toco:1', 'floresMix', 'tronco:1'], coral: ['madeira', 'madeira', 'toalha'], doces: [], pantano: ['tronco:1', 'toco:1', 'tronco:1'],
  colinas: ['floresMix', 'floresMix', 'floresMix', 'toco'], geleira: ['gelo', 'monteNeve', 'monteNeve'], cristal: [] });
// clima de cada ambiente novo
const CLIMA = { selva: (M, t, r) => M.mundo.add(flutuantes('polen', 18, t - .6, r)), lagoa: (M, t, r) => M.mundo.add(flutuantes('semente', 16, t - .6, r)), pantano: (M, t, r) => { M.mundo.add(nevoa(r, t, 0xd6e6c8)); M.mundo.add(flutuantes('vagalume', 18, t - .6, r)); },
  cristal: (M, t, r) => M.mundo.add(flutuantes('vagalume', 16, t - .6, r)), colinas: (M, t, r) => M.mundo.add(flutuantes('polen', 22, t - .6, r)), doces: (M, t, r) => M.mundo.add(flutuantes('polen', 16, t - .6, r)), vulcao: (M, t, r) => M.mundo.add(nevoa(r, t, 0xc8b8b0)) };

// ----- plantas de cada ambiente
Object.assign(CAB, {
  helic(c) { const g = G(); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(.018, .07, 6), mat(c)); const s = i % 2 ? 1 : -1; b.position.set(s * .025, -i * .03, 0); b.rotation.z = s * 1.15; g.add(b); g.add(em(esfera(.008, 0xf6d44a), s * .055, -i * .03 + .012, 0)); } return g; },
  cristal(c) { const g = G(), m = matBrilho(c, c, { flatShading: true, roughness: .15 }); for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.OctahedronGeometry(.026, 0), m), a = i / 5 * 6.28; p.scale.set(.6, 1.9, .6); p.position.set(Math.cos(a) * .03, .02, Math.sin(a) * .03); p.rotation.z = Math.cos(a) * .8; p.rotation.x = -Math.sin(a) * .8; g.add(p); }
    g.add(em(new THREE.Mesh(new THREE.OctahedronGeometry(.018, 0), matBrilho(0xffffff, 0xe0f2ff)), 0, .03, 0)); return brilha(g, .4, 1.4); },
});
function plTaboa(st, rnd) { const k = K(st), g = G(); for (let i = 0; i < 6; i++) { const f = folha((.3 + rnd() * .12) * (.3 + .7 * k), .025, i % 2 ? 0x6a9a4a : 0x7aaa52, .15); f.rotation.set(0, i / 6 * 6.28 + rnd() * .4, 1.35 + rnd() * .15); g.add(f); }
  const n = st >= 4 ? 3 : st >= 2 ? 2 : 0; for (let i = 0; i < n; i++) { const a = i * 2.1 + rnd(), d = .02 + rnd() * .03, h = (.42 + rnd() * .12) * k, x = Math.cos(a) * d, z = Math.sin(a) * d; g.add(tubo([[0, 0, 0], [x, h, z]], .005, 0x7a9a4a, 4, 5));
    if (st >= 4) g.add(em(capsula(.018 * (st === 5 ? 1 : .7), .07, st === 5 ? 0x7a4a2a : 0x8aa05a), x, h - .03, z)); } return g; }
function plJarro(st, rnd) { const k = K(st), g = G(); for (let i = 0; i < 5; i++) { const f = folha(.12 * (.4 + .6 * k), .035, 0x6aa04a, .3); f.rotation.set(0, i * 1.26, .45); g.add(f); }
  if (st >= 2) { const n = st >= 4 ? 3 : 1; for (let i = 0; i < n; i++) { const a = i * 2.1 + .3, d = .07, s = (st === 5 ? 1 : .65) * (.8 + rnd() * .3), pts = []; for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push(new THREE.Vector2(Math.max(.002, (.02 + Math.sin(t * 3.2) * .018 + t * .01) * s), t * .14 * s)); }
    const cor = st === 5 ? 0xb8483a : 0x8ab05a, j = G(new THREE.Mesh(new THREE.LatheGeometry(pts, 14), mat(cor, { side: THREE.DoubleSide }))); const tampa = esfera(.025 * s, st === 5 ? 0x9a3a30 : 0x7a9a4a, 1, .2, 1, 10); tampa.position.set(.012 * s, .15 * s, -.01); tampa.rotation.x = -.5; j.add(tampa);
    j.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); j.rotation.z = Math.cos(a) * .2; g.add(j); } } return g; }
function plPirulito(st, rnd) { const k = K(st), g = G(); for (let i = 0; i < 4; i++) { const f = folha(.1 * (.4 + .6 * k), .04, 0x7cc860, .3); f.rotation.set(0, i * 1.57 + .4, .5); g.add(f); }
  if (st >= 2) { g.add(tubo([[0, 0, 0], [0, .34 * k, 0]], .007, 0xfbf8f2, 4, 6)); if (st === 5) { const p = P.pirulito(rnd, ['#f472b6', '#60a5fa', '#facc15']); p.children.forEach(c => { if (c.geometry && c.geometry.type === 'CylinderGeometry' && c.geometry.parameters.radiusTop > .1) { c.position.y = .34 * k + .09; c.scale.setScalar(.8); } else if (c.geometry && c.geometry.type === 'CylinderGeometry') c.visible = false; }); g.add(p); }
    else if (st === 4) g.add(em(botao(0xf472b6), 0, .34 * k, 0)); } return g; }
function plBrasa(st, rnd) { const g = PLANTAS['Cacto-bola'](st, rnd); recor(g, { 0x6bb67a: 0x5a4a52, 0xf6d44a: matBrilho(0xff8a3a, 0xff5a1a), 0xf9e07a: matBrilho(0xffa04a, 0xff6a1a) }); return st >= 4 ? brilha(g, .7, 2) : g; }
const acesa = (g, cores) => { recor(g, Object.fromEntries(cores.map(c => [c, matBrilho(c, c, { roughness: .35 })]))); return g; };
Object.assign(PLANTAS, {
  'Helicônia': (st, r) => florDeHaste('helic', [0xe8323a, 0xf26a2a], 3, .5, st, r, 0x3f8f4a, .06),
  'Bromélia': (st, r) => { const g = roseta(st, r, [0x4f9a4a, 0x5fae5a, 0x6abf6a]); if (st >= 4) { const h = st === 5 ? .2 : .12; g.add(em(cil(.02, .028, h, 0xe8323a, 10), 0, .03, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, b = new THREE.Mesh(new THREE.ConeGeometry(.015, .06, 5), mat(st === 5 ? 0xf2364a : 0xe8786a)); b.position.set(Math.cos(a) * .025, .03 + h * .6, Math.sin(a) * .025); b.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); g.add(b); } if (st === 5) g.add(em(esfera(.016, 0xf6d44a), 0, .03 + h + .01, 0)); } return g; },
  'Flor-de-fogo': (st, r) => { const g = florDeHaste('aranha', [0xff6a2a, 0xffa03a], 4, .38, st, r, 0x6a6a3a, .03); return st === 5 ? brilha(acesa(g, [0xff6a2a, 0xffa03a]), .5, 1.6) : g; },
  'Cacto-de-brasa': plBrasa,
  'Flor-de-cristal': (st, r) => florDeHaste('cristal', [0xc4b5fd, 0x8fc7f0, 0xf9a8d4], 3, .34, st, r, 0x5a7a8a, .04),
  'Lírio-azul': (st, r) => { const g = florDeHaste('lirio', 0x93c5fd, 2, .46, st, r, 0x4f8a7a, .04); return st === 5 ? brilha(acesa(g, [0x93c5fd]), .35, 1.5) : g; },
  'Íris': (st, r) => florDeHaste('lirio', [0x8b6ad8, 0xa78bfa], 3, .44, st, r, 0x5a9a6a, .035),
  'Taboa': plTaboa,
  'Plumeria': (st, r) => arbustoFlor(st, r, PAL.escuro, (g, k) => { [[0, .29, .03], [-.09, .25, -.05], [.09, .24, -.02], [.04, .22, .09]].forEach(([x, y, z], i) => { const f = st === 5 ? CAB.cinco([0xfbf3e4, 0xf9d0dc][i % 2]) : botao(0xfbf3e4); f.scale.multiplyScalar(st === 5 ? 1.25 : 1); g.add(em(f, x, y * (.5 + .5 * k), z)); }); }),
  'Flor-de-coral': (st, r) => florDeHaste('aranha', [0xf2706a, 0xf59a8a], 4, .34, st, r, 0x4f8f5a, .03),
  'Pirulito-flor': plPirulito,
  'Algodão-doce': (st, r) => arvoreGen(st, r, { forma: 'bola', cores: PAL.menta, coresFlor: PAL.rosa, botoes: 0xf9c0d3, flores: 0xffffff, h: .6, tronco: 0xc9a27a }),
  'Mangue': (st, r) => { const g = arvoreGen(st, r, { forma: 'chorao', cores: PAL.musgo, tronco: 0x5a4a3a, curva: .25, h: .65, r: .38 }); if (st >= 4) P.musgoPendente(r, g, 7, .75, .3); return g; },
  'Planta-jarro': plJarro,
  'Tremoço': (st, r) => florDeHaste('jacinto', [0xa78bfa, 0xf472b6, 0xfacc15], 4, .32, st, r, 0x5fae5a, .04),
  'Camomila': (st, r) => { const g = florDeHaste('margarida', 0, 7, .24, st, r, 0x7cc05a, .02); if (st === 5) g.children.forEach(c => { if (c.userData.cab) c.scale.setScalar(.7); }); return g; },
  'Flor-de-gelo': (st, r) => { const g = florDeHaste('lua', [0xcfefff, 0xe8f6ff], 3, .3, st, r, 0x6a9aa0, .04); return st === 5 ? marcaLuz(g, 1.1, .35) : g; },
  'Edelvais': (st, r) => florDeHaste('cinco', [0xf4f2ea, 0xfbfaf4], 4, .2, st, r, 0x9fb0a0, .05),
});

// ----- bichos de cada ambiente
Object.assign(ANIMAIS, {
  macaco(o) { const c = 0x8a5a3a, cl = 0xe9c9a0, g = G(em(bolha(.065, c, rng(6), .03), 0, .13, 0), em(esfera(.045, cl, 1, 1.1, .6), 0, .12, .035));
    const cab = G(em(esfera(.06, c)), em(esfera(.046, cl, 1.1, .85, .7), 0, -.006, .035)); [-1, 1].forEach(s => { cab.add(em(esfera(.024, c, .5, 1, 1), s * .062, .01, 0)); cab.add(em(esfera(.015, cl, .4, 1, 1), s * .066, .01, .004)); cab.add(olho(s * .021, .014, .07, .01)); cab.add(bochecha(s * .034, -.012, .062, .009)); });
    cab.add(em(esfera(.022, cl, 1.3, .7, .9), 0, -.02, .06)); cab.add(em(esfera(.004, 0x3a2a20), -.007, -.012, .08)); cab.add(em(esfera(.004, 0x3a2a20), .007, -.012, .08)); cab.position.set(0, .23, .02); g.add(cab);
    const cauda = G(tubo([[0, 0, 0], [0, .02, -.06], [0, .1, -.1], [0, .16, -.06], [0, .14, -.025]], .01, c, 16, 6)); cauda.position.set(0, .08, -.05); g.add(cauda);
    const bracos = [-1, 1].map(s => { const b = pata(s * .065, .02, .11, c, .014); b.position.y = .18; b.add(em(esfera(.017, cl), 0, -.11, 0)); g.add(b); return b; });
    g.userData.pernas = [-1, 1].map(x => { const p = pata(x * .035, 0, .075, c, .016); p.add(em(esfera(.02, cl, 1.2, .6, 1.4), 0, -.075, .008)); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.userData.caudaEixo = 'z'; g.userData.abana = 1.8;
    return andarilho(sombra(g), Object.assign({ vel: .6, raio: .9, pulo: .05, pausa: 2.5, anda: (g, s, f) => bracos.forEach((b, i) => b.rotation.x = Math.sin(f * .35 + i * Math.PI) * .7),
      parado: (g, s) => { bracos[0].rotation.x = -2.5 + Math.sin(s * 7) * .35; bracos[0].rotation.z = -.3; bracos[1].rotation.x *= .85; } }, o)); },
  dragao(o) { const c = 0x6cc070, b = 0xf3e7a0, cr = 0xf2864a, g = G(); const corpo = bolha(.075, c, rng(12), .02); corpo.position.y = .1; corpo.scale.set(.95, 1, 1.15); g.add(corpo); g.add(em(esfera(.056, b, 1, 1, .55), 0, .09, .05));
    for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.014, .036, 5), mat(cr)); sp.position.set(0, .178 - i * .014, -.02 - i * .034); sp.rotation.x = -.35 - i * .22; g.add(sp); }
    const cab = G(em(esfera(.062, c, 1, .92, 1.05)), em(esfera(.04, c, 1.05, .72, 1), 0, -.016, .05)); [-1, 1].forEach(s => { const ch = new THREE.Mesh(new THREE.ConeGeometry(.012, .048, 6), mat(0xf6e7c0)); ch.position.set(s * .03, .062, -.018); ch.rotation.set(-.5, 0, -s * .25); cab.add(ch);
      cab.add(olho(s * .026, .02, .05, .012)); cab.add(bochecha(s * .042, -.01, .045, .01)); cab.add(em(esfera(.004, 0x2a4a2a), s * .012, -.006, .092)); }); cab.position.set(0, .2, .06); g.add(cab);
    const forma = new THREE.Shape(); forma.moveTo(0, 0); forma.quadraticCurveTo(.05, .09, .13, .1); forma.lineTo(.11, .06); forma.lineTo(.14, .035); forma.lineTo(.1, .02); forma.lineTo(.11, -.01); forma.quadraticCurveTo(.05, .0, 0, -.02);
    const asas = [-1, 1].map(s => { const a = G(new THREE.Mesh(new THREE.ShapeGeometry(forma, 6), mat(cr, { side: THREE.DoubleSide }))); a.scale.x = s; a.position.set(s * .04, .15, -.03); a.rotation.y = s * -.5; g.add(a); return a; });
    const cauda = G(tubo([[0, 0, 0], [0, -.03, -.07], [0, -.03, -.14], [0, .01, -.19]], .022, c, 14, 7)); const pt = new THREE.Mesh(new THREE.ConeGeometry(.025, .045, 4), mat(cr)); pt.position.set(0, .02, -.21); pt.rotation.x = -1.4; cauda.add(pt); cauda.position.set(0, .08, -.07); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .045, z * .045, .055, c, .018); p.add(em(esfera(.021, b, 1, .55, 1.3), 0, -.055, .006)); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.userData.abana = 2;
    const bate = (s, v) => asas.forEach((a, i) => a.rotation.y = (i ? 1 : -1) * (-.5 + Math.sin(s * v) * .45));
    return andarilho(sombra(g), Object.assign({ vel: .45, raio: .8, pausa: 3, anda: (g, s) => bate(s, 14), parado: (g, s) => bate(s, 3) }, o)); },
  vagalumes(o) { const g = G(), m = matLuz(0xf2ff9a, 0xd9ff5a); m.emissiveIntensity = 1.2; const vs = [0, 1, 2, 3, 4].map(i => { const v = G(em(esfera(.008, 0x4a4a32, 1, 1, 1.4)), em(esfera(.017, m, 1, 1, 1.2), 0, -.003, -.014)); [-1, 1].forEach(s => v.children[0].add(em(esfera(.009, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .6 }), 1, .2, .6), s * .009, .006, 0))); v.children[1].userData.luzNoite = 3; v.children[1].userData.luzDia = 1.2; g.add(v); return v; });
    g.userData.tick = s => vs.forEach((v, i) => { const t = s * .45 + i * 1.3; v.position.set(o.x + Math.sin(t) * .55 + Math.sin(t * 3.1) * .08, .3 + Math.sin(t * 1.7 + i) * .15, o.z + Math.cos(t * 1.2) * .5); v.children[1].scale.setScalar(.7 + Math.max(0, Math.sin(s * 3 + i * 2)) * .6); });
    return g; },
  lontra(o) { const c = 0x8a6448, cl = 0xe9d2b0, g = G(), corpo = capsula(.05, .14, c); corpo.rotation.x = Math.PI / 2; corpo.position.y = .07; g.add(corpo); g.add(em(esfera(.042, cl, 1, .8, 1.5), 0, .06, .04));
    const cab = G(em(esfera(.05, c, 1.05, .92, 1)), em(esfera(.035, cl, 1.15, .8, .9), 0, -.014, .03)); [-1, 1].forEach(s => { cab.add(em(esfera(.013, c, 1, 1, .6), s * .04, .035, -.005)); cab.add(olho(s * .022, .014, .045, .009));
      [-1, 1].forEach(k => { const b = cil(.001, .001, .04, 0xffffff, 4); b.rotation.z = -s * (Math.PI / 2 + k * .15); b.position.set(s * .02, -.012 + k * .004, .06); cab.add(b); }); }); cab.add(em(esfera(.01, 0x3a2a20, 1.3, .8, 1), 0, -.004, .062)); cab.position.set(0, .12, .12); g.add(cab);
    const cauda = G(tubo([[0, 0, 0], [0, -.02, -.07], [0, -.04, -.14]], .02, c, 10, 6)); cauda.position.set(0, .07, -.1); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .035, z * .065, .04, c, .013); g.add(p); return p; }); g.userData.cab = cab; g.userData.cauda = cauda; g.userData.abana = 3;
    return andarilho(sombra(g), Object.assign({ vel: .55, raio: .8, pausa: 2.5, parado: (g, s) => { cab.rotation.z = Math.sin(s * 5) * .15; } }, o)); },
  flamingo(o) { const c = 0xf7a1b8, g = G(), corpo = bolha(.085, c, rng(14), .03); corpo.scale.set(.85, .75, 1.3); corpo.position.y = .27; g.add(corpo); g.add(em(esfera(.055, 0xf38aa5, .45, .65, 1.3), .065, .285, -.02)); g.add(em(esfera(.055, 0xf38aa5, .45, .65, 1.3), -.065, .285, -.02));
    const pesc = G(tubo([[0, 0, 0], [0, .07, .03], [0, .14, -.01], [0, .2, .02]], .013, c, 16, 6)); pesc.position.set(0, .3, .08); g.add(pesc);
    const cab = G(em(esfera(.03, c)), olho(.018, .008, .015, .006), olho(-.018, .008, .015, .006)); const bico = tubo([[0, 0, .02], [0, -.01, .05], [0, -.035, .06]], .009, 0xfbf3e8, 8, 6); cab.add(bico); cab.add(em(esfera(.009, 0x2a2420), 0, -.036, .06)); cab.position.set(0, .51, .105); g.add(cab);
    g.userData.pernas = [-1, 1].map(x => { const p = pata(x * .02, 0, .23, 0xf38aa5, .005); p.add(em(esfera(.016, 0xf38aa5, 1, .3, 1.5), 0, -.23, .01)); g.add(p); return p; }); g.userData.cab = cab;
    return andarilho(sombra(g), Object.assign({ vel: .35, raio: .7, pausa: 4, parado: (g, s) => { g.userData.pernas[1].rotation.x = 1.4; } }, o)); },
  unicornio(o) { const c = 0xfbf8f4, g = G(), corpo = capsula(.065, .14, c); corpo.rotation.x = Math.PI / 2; corpo.position.y = .16; g.add(corpo); const arco = [0xf87171, 0xfb923c, 0xfacc15, 0x4ade80, 0x60a5fa, 0xa78bfa];
    const cab = G(em(esfera(.058, c, .95, 1, 1.05)), em(esfera(.04, c, 1, .85, 1.1), 0, -.025, .05), em(esfera(.03, 0xf9d4e4, 1, .7, .6), 0, -.035, .085)); [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.ConeGeometry(.016, .04, 5), mat(c)); e.position.set(s * .032, .06, -.01); cab.add(e); cab.add(olho(s * .03, .012, .045, .011)); cab.add(bochecha(s * .04, -.012, .04, .01)); });
    const ch = new THREE.Mesh(new THREE.ConeGeometry(.012, .08, 8), matBrilho(0xf6d44a, 0xf6c63a, { roughness: .3 })); ch.position.set(0, .085, .025); ch.rotation.x = .35; ch.userData.luzDia = .25; ch.userData.luzNoite = 1.2; cab.add(ch);
    for (let i = 0; i < 6; i++) cab.add(em(esfera(.018, arco[i], 1, 1, 1, 8), 0, .05 - i * .02, -.035 - i * .01)); cab.position.set(0, .29, .11); g.add(cab);
    const pesc = cil(.035, .045, .1, c); pesc.position.set(0, .18, .08); pesc.rotation.x = .5; g.add(pesc);
    const cauda = G(); arco.forEach((cor, i) => cauda.add(tubo([[0, 0, 0], [(i - 2.5) * .006, -.05, -.04], [(i - 2.5) * .01, -.12, -.03]], .009, cor, 8, 5))); cauda.position.set(0, .19, -.13); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .035, z * .07, .12, c, .014); p.add(em(cil(.016, .016, .02, 0xc4b5fd, 8), 0, -.125, 0)); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = cauda; g.userData.caudaEixo = 'z'; g.userData.abana = 3;
    return andarilho(brilha(sombra(g), .25, 1.2), Object.assign({ vel: .55, raio: .9, pausa: 3 }, o)); },
  jacare(o) { const c = 0x5a8a3a, cb = 0xd9e2a8, g = G(), corpo = capsula(.05, .2, c); corpo.rotation.x = Math.PI / 2; corpo.scale.y = .6; corpo.position.y = .045; g.add(corpo);
    for (let i = 0; i < 6; i++) g.add(em(esfera(.012, 0x4a7a30, 1, .8, 1.2), 0, .075, -.1 + i * .04));
    const cab = G(em(caixaRedonda(.07, .04, .13, .02, mat(c), .01), 0, 0, .05)); const quei = G(em(caixaRedonda(.065, .02, .12, .015, mat(cb), .008), 0, 0, .05)); quei.position.y = -.025; cab.add(quei);
    [-1, 1].forEach(s => { cab.add(em(esfera(.016, c), s * .022, .025, .01)); cab.add(olho(s * .022, .033, .018, .008)); for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.ConeGeometry(.004, .01, 4), mat(0xffffff)); d.rotation.x = Math.PI; d.position.set(s * .03, -.018, .03 + i * .03); cab.add(d); } });
    cab.position.set(0, .05, .13); g.add(cab); const cauda = G(tubo([[0, 0, 0], [.02, -.01, -.08], [-.01, -.02, -.16], [0, -.025, -.22]], .03, c, 14, 7)); cauda.scale.y = .6; cauda.position.set(0, .045, -.12); g.add(cauda);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .05, z * .08, .035, c, .012); p.rotation.z = x * .5; g.add(p); return p; }); g.userData.cauda = cauda; g.userData.abana = 1.2; g.userData.cabLivre = 1;
    return andarilho(sombra(g), Object.assign({ vel: .22, raio: .7, pausa: 5, parado: (g, s) => { const a = Math.max(0, Math.sin(s * .9)) ** 6; cab.rotation.x = -a * .35; quei.rotation.x = a * .5; }, anda: () => { cab.rotation.x *= .8; quei.rotation.x *= .8; } }, o)); },
  cabra(o) { const c = 0xf4f0ea, g = G(), corpo = capsula(.058, .13, c); corpo.rotation.x = Math.PI / 2; corpo.position.y = .15; g.add(corpo);
    const cab = G(em(esfera(.045, c, .9, 1, 1.2)), em(esfera(.028, 0xe0d6cc, 1, .8, 1), 0, -.02, .045)); [-1, 1].forEach(s => { cab.add(tubo([[s * .02, .035, -.01], [s * .04, .08, -.04], [s * .05, .07, -.08]], .009, 0xa89880, 10, 5)); const e = esfera(.02, c, 1.6, .5, .8); e.position.set(s * .05, .01, -.01); e.rotation.z = s * -.4; cab.add(e); cab.add(olho(s * .025, .012, .04, .009)); });
    cab.add(em(new THREE.Mesh(new THREE.ConeGeometry(.012, .04, 6), mat(0xe0d6cc)), 0, -.05, .045)).children; cab.children[cab.children.length - 1].rotation.x = Math.PI; cab.position.set(0, .24, .11); g.add(cab);
    const rabo = G(em(esfera(.014, c, 1, 1.5, 1), 0, .02, 0)); rabo.position.set(0, .18, -.12); g.add(rabo);
    g.userData.pernas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pata(x * .035, z * .06, .11, c, .012); p.add(em(cil(.013, .013, .015, 0x5a4a40, 8), 0, -.115, 0)); g.add(p); return p; });
    g.userData.cab = cab; g.userData.cauda = rabo; g.userData.abana = 8;
    return andarilho(sombra(g), Object.assign({ vel: .4, raio: .8, pausa: 3, pulo: 0, parado: (g, s) => { cab.rotation.x += (.6 + Math.sin(s * 4) * .12 - cab.rotation.x) * .1; }, anda: () => { cab.rotation.x *= .85; } }, o)); },
  foca(o) { const c = 0x9aa4b0, cb = 0xd8dde4, g = G(), corpo = esfera(.075, c, .9, .7, 1.5, 18); corpo.position.y = .05; g.add(corpo); g.add(em(esfera(.06, cb, .8, .5, 1.3), 0, .035, .02));
    const cab = G(em(esfera(.052, c)), em(esfera(.028, cb, 1.2, .8, .8), 0, -.015, .04)); [-1, 1].forEach(s => { cab.add(olho(s * .022, .01, .045, .011)); [-1, 0, 1].forEach(k => { const b = cil(.0012, .0012, .045, 0xffffff, 4); b.rotation.z = -s * (Math.PI / 2 + k * .12); b.position.set(s * .02, -.015 + k * .005, .062); cab.add(b); }); });
    cab.add(em(esfera(.008, 0x2a2a30), 0, -.005, .07)); cab.position.set(0, .1, .1); cab.rotation.x = -.2; g.add(cab);
    const nad = [-1, 1].map(s => { const n = esfera(.03, c, .4, .25, 1.1); n.position.set(s * .07, .02, .04); n.rotation.y = s * .5; g.add(n); return n; }); const rabo = G(em(esfera(.03, c, 1.4, .25, .7), 0, 0, -.02)); rabo.position.set(0, .03, -.11); g.add(rabo);
    g.userData.cab = cab; g.userData.cauda = rabo; g.userData.abana = 3;
    return andarilho(sombra(g), Object.assign({ vel: .3, raio: .7, pausa: 3, pulo: .035, parado: (g, s) => { const k = Math.max(0, Math.sin(s * 1.3)) ** 3; nad.forEach((n, i) => n.rotation.z = (i ? -1 : 1) * Math.sin(s * 14) * k * .8); }, anda: (g, s, f) => nad.forEach((n, i) => n.rotation.x = Math.sin(f * .35 + i) * .5) }, o)); },
});
Object.assign(ANI_CORES, {
  macaco: [{}, { 0x8a5a3a: 0x3a3230, 0xe9c9a0: 0xc9a27a }, { 0x8a5a3a: 0xd9a46a, 0xe9c9a0: 0xf6e2c4 }],
  dragao: [{}, { 0x6cc070: 0xe8584a, 0xf2864a: 0xf6c63a }, { 0x6cc070: 0x7a8ae8, 0xf2864a: 0xf5a9c3, 0xf3e7a0: 0xdbe4ff }, { 0x6cc070: 0x9b6ad8, 0xf2864a: 0x6ad8c8 }],
  unicornio: [{}, { 0xfbf8f4: 0xf9d4e4 }, { 0xfbf8f4: 0xd9d4f9 }],
  cabra: [{}, { 0xf4f0ea: 0x8a6a4a }, { 0xf4f0ea: 0x4a4246 }],
  foca: [{}, { 0x9aa4b0: 0xd8cfc2 }, { 0x9aa4b0: 0x5a5e68 }],
  jacare: [{}, { 0x5a8a3a: 0x7a8a5a, 0x4a7a30: 0x6a7a4a }],
  lontra: [{}, { 0x8a6448: 0x5a4030 }],
});
Object.assign(ANI_LUGAR, { macaco: [-1.0, 1.2], dragao: [.9, 1.3], vagalumes: [0, 0], lontra: [1.0, .3], flamingo: [1.6, 1.4], unicornio: [-1.0, 1.4], jacare: [1.2, .2], cabra: [.9, -1.0], foca: [-.9, 1.6] });
/* ===== Mundo de ilhas: cada ambiente é uma ilha, ligadas por um caminho de pedras. A câmera mostra uma ilha por vez. ===== */
const ILHA_D = 15; // distância entre ilhas
// as ilhas seguem da esquerda para a direita na tela (arrastar o dedo para o lado percorre o caminho), indo um pouco para frente e para trás
function posIlha(i) { const zig = i % 2 ? 1.6 : -1.6; return new THREE.Vector3(i * ILHA_D * .7071 + zig * .7071, 0, -i * ILHA_D * .7071 + zig * .7071); }
function caminhoPedras(a, b, rnd, cor = 0xece4d6, fim) { // pedrinhas no chão entre duas ilhas (só a parte fora das ilhas)
  const g = G(), n = 30, m = new THREE.MeshStandardMaterial({ color: cor, roughness: .75 });
  for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t), lado = Math.sin(t * Math.PI * 2) * 1.1 + (i % 2 ? .22 : -.22); p.x += lado * .7071; p.z += lado * .7071;
    const dentro = (c) => Math.abs(p.x - c.x) < 3.4 && Math.abs(p.z - c.z) < 3.4; if (dentro(a) || (!fim && dentro(b))) continue;
    const r = .2 + rnd() * .09, s = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, .06, 28), fim ? new THREE.MeshStandardMaterial({ color: cor, roughness: .75, transparent: true, opacity: Math.max(0, 1 - t * 1.5) }) : m); s.scale.z = .62 + rnd() * .2; s.rotation.y = -.78 + (rnd() - .5) * .6;
    s.position.set(p.x, -1.02, p.z); s.receiveShadow = true; s.castShadow = true; g.add(s); }
  return g; }
const COR_CAMINHO = { campo: 0x9fd27f, praia: 0xf3e3c3, deserto: 0xb78a6a, zen: 0xece4d6, outono: 0xe8956a, inverno: 0xf1f4f8, floresta: 0x8fc79a, bruxas: 0x8b7aa8, natal: 0xf1f4f8, pascoa: 0xf9c0d3, selva: 0x8fc77a, vulcao: 0x6a5a60, cristal: 0x9a8ac0, lagoa: 0xa8d890, coral: 0xf6e7c8, doces: 0xfbd5e6, pantano: 0x9aae78, colinas: 0xb8e09a, geleira: 0xf1f6fb };

function criarMundo(canvas, op = {}) {
  garante(); const W = () => canvas.clientWidth || 360, H = () => canvas.clientHeight || 300;
  const r = new THREE.WebGLRenderer({ canvas, antialias: !op.pixel, alpha: true, preserveDrawingBuffer: true }); r.__px = op.pixel || 0; canvas.style.imageRendering = op.pixel ? 'pixelated' : ''; prepara(r, W(), H());
  // v222 · cada mundo tem as próprias texturas (dividir entre desenhistas deixava o chão preto em alguns celulares)
  const tx = { a: {}, b: {}, ao: null }, comTex = f => function (...x) { const v = [TX, TXB, texAO]; TX = tx.a; TXB = tx.b; texAO = tx.ao; try { return f.apply(this, x); } finally { tx.ao = texAO; TX = v[0]; TXB = v[1]; texAO = v[2]; } };
  constroi = comTex(constroi); quadro = comTex(quadro); reconstruir = comTex(reconstruir);
  const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 120), tam = 6;
  const raiz = G(), arq = G(); raiz.add(arq); cena.add(raiz);
  const L = luzes(cena, 7.5); ambiente(r, cena, false);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .2 })); chao.rotation.x = -Math.PI / 2; chao.position.y = -1.05; chao.receiveShadow = true; cena.add(chao);
  let ZM = 1, PX = 0, PY = 0; const camZ = () => { const a = W() / H(), v = Math.max(tam * .55, tam * .69 / a) / ZM; if (ZM <= 1.05) PX = PY = 0; try { canvas.style.touchAction = editando || ZM > 1.05 ? 'none' : 'pan-y'; } catch (e) {} cam.left = -v * a + PX; cam.right = v * a + PX; cam.top = v + PY; cam.bottom = -v + PY; cam.updateProjectionMatrix(); }; function enquadra() { camZ(); r.setSize(W(), H(), false); }
  cam.position.set(10, 8.4, 10); cam.lookAt(0, .05, 0); enquadra();
  const ilhas = op.ilhas || [{ bioma: 'campo', mapa: [] }], I = [];
  let cur = Math.max(0, Math.min(ilhas.length - 1, op.atual || 0)), noite = !!op.noite;
  // caminho entre as ilhas (e um pedacinho depois da última, sumindo)
  // v206: sem caminho de pedras entre as ilhas (ao girar, ele parecia subir ao céu)
  function constroi(i) { if (I[i] || !ilhas[i]) return I[i]; const il = ilhas[i];
    const M = montarMundo({ bioma: il.bioma, mapa: il.mapa, deco: il.deco, cores: op.cores, planta: op.planta, semTex: op.semTex, semente: 11 + i * 7, onAuto: novos => op.onMapa && op.onMapa(i, il.mapa) });
    M.mundo.position.copy(posIlha(i)); arq.add(M.mundo); envInt(M.mundo, .45);
    const part = M.B.part ? particulas(M.B.part, M.B.part === 'neve' ? 70 : 34, tam - .6) : null; if (part) M.mundo.add(part);
    try { vida(M, il.bioma, tam, 31 + i * 5); } catch (e) { console.warn('vida', e); }
    if (op.onDecoTipo && Object.keys(M.tiposFalta || {}).length) setTimeout(() => op.onDecoTipo(i, M.tiposFalta), 0); // enfeites guardados antes ganham o nome do tipo
    const ticks = []; M.mundo.traverse(o => { if (o.userData.tick) ticks.push(o); }); aplicaNoite(M.mundo, L, noite, M.B.magica);
    return (I[i] = { M, ticks }); }
  function visiveis() { I.forEach((x, i) => { if (x) x.M.mundo.visible = Math.abs(i - cur) <= 1; }); }
  constroi(cur); visiveis();
  // vaga-lumes em volta da ilha atual
  const vlN = 30, vlP = new Float32Array(vlN * 3), rv = rng(9); for (let i = 0; i < vlN; i++) { vlP[i * 3] = (rv() - .5) * 5; vlP[i * 3 + 1] = .3 + rv() * 1.3; vlP[i * 3 + 2] = (rv() - .5) * 5; }
  const vlG = new THREE.BufferGeometry(); vlG.setAttribute('position', new THREE.BufferAttribute(vlP, 3)); const vl = new THREE.Points(vlG, new THREE.PointsMaterial({ color: 0xfef08a, size: .09, transparent: true, opacity: 0, depthWrite: false })); raiz.add(vl);
  // v206 · de vez em quando um arco-íris suave aparece atrás da ilha (gira junto com ela)
  const arco = (() => { const g = new THREE.TorusGeometry(3.3, .2, 10, 72, Math.PI), cores = [0xff9a9a, 0xffc778, 0xfff08a, 0x9be8a6, 0x8fd0ff, 0xc2a8ff], p = g.attributes.position, c = new THREE.Color(), cs = [];
    for (let i = 0; i < p.count; i++) { const k = Math.min(.999, Math.max(0, (Math.hypot(p.getX(i), p.getY(i)) - 3.1) / .4)); c.set(cores[5 - Math.floor(k * 6)]); cs.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false })); m.position.set(-2.6, -.9, -2.6); m.rotation.y = Math.PI / 4; m.visible = false; return m; })(); raiz.add(arco);

  // céu vivo: estrelas piscando e estrelas cadentes à noite, balão passando de dia (ficam no céu, não giram com a ilha)
  const fw = new THREE.Vector3(), dirD = new THREE.Vector3(), dirC = new THREE.Vector3(); cam.getWorldDirection(fw); dirD.crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize(); dirC.crossVectors(dirD, fw).normalize();
  const noCeu = (u, w, d = 9) => fw.clone().multiplyScalar(d).add(dirD.clone().multiplyScalar(u)).add(dirC.clone().multiplyScalar(w));
  const estTx = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.95)'); g.addColorStop(.42, 'rgba(255,250,220,.35)'); g.addColorStop(1, 'rgba(255,250,220,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const ceuG = G(); cena.add(ceuG); const estN = 46, estP = new Float32Array(estN * 3), rc = rng(23); for (let i = 0; i < estN; i++) { const v = noCeu((rc() - .5) * 11, .6 + rc() * 3.6, 12); estP[i * 3] = v.x; estP[i * 3 + 1] = v.y; estP[i * 3 + 2] = v.z; }
  const estG = new THREE.BufferGeometry(); estG.setAttribute('position', new THREE.BufferAttribute(estP, 3)); const estA = new THREE.Points(estG.clone(), new THREE.PointsMaterial({ color: 0xffffff, map: estTx, size: 7, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  estG.setDrawRange(0, estN / 2); const estB = new THREE.Points(estG, new THREE.PointsMaterial({ color: 0xfff3c4, map: estTx, size: 10, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); ceuG.add(estA, estB);
  const cadG = (() => { const g = new THREE.PlaneGeometry(1.4, .04, 16, 1), c = []; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getX(i) + .7) / 1.4; p.setY(i, p.getY(i) * (.15 + k * .85)); const q = k * k; c.push(q, q, q * .9); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; })();
  const cad = new THREE.Mesh(cadG, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); cad.quaternion.copy(cam.quaternion); cad.visible = false; ceuG.add(cad); let cadT = -1, cadProx = 4 + Math.random() * 6, cadDe = null;
  const balao = (() => { const g = G(), cs = [0xf87171, 0xfde047, 0x60a5fa, 0xffffff, 0x4ade80, 0xf472b6]; for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 12, i / 6 * Math.PI * 2, Math.PI / 3), new THREE.MeshStandardMaterial({ color: cs[i], roughness: .7 })); f.scale.y = 1.18; g.add(f); }
    const ces = new THREE.Mesh(new THREE.BoxGeometry(.13, .1, .13), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: .9 })); ces.position.y = -.58; g.add(ces); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .3, 4), new THREE.MeshBasicMaterial({ color: 0x5b4636 })); c.position.set(a * .05, -.4, b * .05); g.add(c); }); g.visible = false; return g; })(); ceuG.add(balao); let balT = -1, balProx = 6 + Math.random() * 6;
  let ceuUlt = null; function ceuVivo(s, dt0) { const dt = ceuUlt == null ? dt0 : Math.min(.5, Math.max(0, s - ceuUlt)); ceuUlt = s; const on = noite || B().magica; estA.material.opacity += ((on ? .75 + Math.sin(s * 2.3) * .2 : 0) - estA.material.opacity) * Math.min(1, dt * 2); estB.material.opacity += ((on ? .6 + Math.sin(s * 3.1 + 1) * .35 : 0) - estB.material.opacity) * Math.min(1, dt * 2);
    if (noite) { cadProx -= dt; if (cadT < 0 && cadProx < 0) { cadT = 0; cadDe = [(Math.random() - .25) * 6, 2.6 + Math.random() * 1.2]; } } if (cadT >= 0) { cadT += dt; const k = cadT / .9; if (k >= 1) { cadT = -1; cad.visible = false; cadProx = 5 + Math.random() * 9; } else { cad.visible = true; cad.position.copy(noCeu(cadDe[0] - k * 3.2, cadDe[1] - k * 1.4, 10)); cad.quaternion.copy(cam.quaternion); cad.rotateZ(.44); cad.material.opacity = Math.sin(k * Math.PI); } }
    if (!noite && !editando) { balProx -= dt; if (balT < 0 && balProx < 0) balT = 0; } if (balT >= 0) { balT += dt; const k = balT / 26; if (k >= 1 || noite) { balT = -1; balao.visible = false; balProx = 50 + Math.random() * 60; } else { balao.visible = true; balao.position.copy(noCeu(-6 + k * 12, 2.35 + Math.sin(balT * .6) * .2, 6)); balao.rotation.y = Math.sin(balT * .4) * .3; } } }
  let arcoT = -1, arcoProx = 25 + Math.random() * 30; const pal = canvas.closest && canvas.closest('.jd-palco'); let gx0 = 0;
  const B = () => I[cur] ? I[cur].M.B : BIOMAS.campo;
  function setNoite(n) { noite = n; I.forEach(x => { if (x) { x.M.mundo.userData.noite = n; aplicaNoite(x.M.mundo, L, n, x.M.B.magica); } }); aplicaNoite(new THREE.Group(), L, n, false); chao.material.opacity = n ? .32 : .2; r.toneMappingExposure = n ? 1.25 : 1.05; }
  setNoite(noite);
  const foco = posIlha(cur).clone(); arq.position.copy(foco).negate();
  function irIlha(i) { if (i < 0 || i >= ilhas.length || i === cur) return; selecionar(null); cur = i; constroi(i); ang = alvo = bAng = ANG0 + (I[i] ? I[i].M.mundo.rotation.y : 0); PX = PY = 0; camZ(); visiveis(); setTimeout(() => { constroi(i + 1); constroi(i - 1); visiveis(); setNoite(noite); }, 900); if (op.onIlha) op.onIlha(i); }
  // ----- gestos: arrastar gira; tocar faz o bicho reagir; no modo editar, arrastar move a coisa escolhida -----
  let pan = 0, panT = 0, y0 = 0, dOff = null, ang = op.angulo ?? -.15, alvo = ang, bAng = ang, arr = false, ANG0 = ang, x0 = 0, mov = 0, ultimo = performance.now(), editando = false, sel = null, arrastando = false; raiz.rotation.y = ang;
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.02), pp = new THREE.Vector3();
  const anel = new THREE.Mesh(new THREE.TorusGeometry(1, .03, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthTest: false })); anel.rotation.x = Math.PI / 2; anel.renderOrder = 9; anel.visible = false;
  const raioPt = e => { const b = canvas.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(pt, cam); };
  const editavelEm = e => { if (!I[cur]) return null;
    // item pequeno bem perto do dedo ganha de um grande que esteja na frente
    let pq = null, dp = 34; I[cur].M.coisas.children.forEach(o => { if (!o.userData.k || raioDe(o.userData.k) > .32) return; const p = naTela(o), d = Math.hypot(p.x - e.clientX, p.y - e.clientY + 8); if (d < dp) { dp = d; pq = o; } }); if (pq) return pq;
    raioPt(e); const hits = ray.intersectObjects(I[cur].M.coisas.children, true); for (const h of hits) { let o = h.object; while (o && !o.userData.k) o = o.parent; if (o) return o; }
    // itens pequenos: pega o mais perto do dedo, mesmo sem acertar em cheio
    let melhor = null, dm = 46; I[cur].M.coisas.children.forEach(o => { if (!o.userData.k) return; const p = naTela(o), d = Math.hypot(p.x - e.clientX, p.y - e.clientY + 8); if (d < dm) { dm = d; melhor = o; } }); return melhor; };
  const pertoSel = e => { if (!sel) return false; const p = naTela(sel); return Math.hypot(p.x - e.clientX, p.y - e.clientY) < 70; };
  function selecionar(o) { sel = o; if (anel.parent) anel.parent.remove(anel); anel.visible = !!o; if (o) { I[cur].M.coisas.add(anel); anel.scale.setScalar(raioDe(o.userData.k) + .08); } if (op.onSel) op.onSel(o ? o.userData.k : null); }
  const salvaDeco = () => { const il = ilhas[cur]; if (!I[cur]) return; const d = Object.assign({}, il.deco || {}); I[cur].M.coisas.children.forEach(o => { if (!o.userData.deco) return; const e = o.userData.e, a = o.userData.d0; if (e.x !== a.x || e.z !== a.z || (e.r || 0) !== (a.r || 0)) d[o.userData.k] = [e.x, e.z, e.r || 0]; else delete d[o.userData.k]; }); il.deco = d; if (op.onDeco) op.onDeco(cur, d); };
  const salvar = () => { if (sel && sel.userData.deco) return salvaDeco(); if (op.onMapa) op.onMapa(cur, ilhas[cur].mapa); };
  // v212 · dois dedos: girar os dedos gira a ilha e abrir/fechar dá zoom (funciona junto com o arrastar no zoom)
  const PT = new Map(); let gest = null; const gInfo = () => { const [a, b] = [...PT.values()]; return { a: Math.atan2(b.y - a.y, b.x - a.x), d: Math.hypot(b.x - a.x, b.y - a.y) || 1 }; };
  const down = e => { PT.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (PT.size >= 2) { gest = gInfo(); arrastando = false; arr = true; if (e.cancelable) e.preventDefault(); return; } arr = true; x0 = e.clientX; y0 = e.clientY; mov = 0; pan = 0; panT = performance.now(); dOff = null; ultimo = performance.now(); arrastando = false; if (editando) { const o = editavelEm(e); if (o && o !== sel && !pertoSel(e)) selecionar(o); if ((o && o === sel) || pertoSel(e)) { arrastando = true; if (e.cancelable) e.preventDefault(); } } };
  const move = e => { if (PT.has(e.pointerId)) PT.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gest && PT.size >= 2) { const g = gInfo(); let da = g.a - gest.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; alvo -= da; bAng = alvo; ZM = Math.max(.7, Math.min(3, ZM * g.d / gest.d)); camZ(); if (op.onZoom) op.onZoom(ZM); gest = g; ultimo = performance.now(); e.preventDefault && e.preventDefault(); return; }
    if (!arr) return; const dX = e.clientX - x0, dY = e.clientY - y0; mov += Math.abs(dX) + Math.abs(dY); y0 = e.clientY; ultimo = performance.now();
    if (arrastando && sel) { raioPt(e); if (ray.ray.intersectPlane(plano, pp)) { const l = I[cur].M.coisas.worldToLocal(pp.clone()); if (!dOff) dOff = { x: sel.position.x - l.x, z: sel.position.z - l.z }; l.x += dOff.x; l.z += dOff.z; const lim = tam / 2 - .3, x = Math.max(-lim, Math.min(lim, l.x)), z = Math.max(-lim, Math.min(lim, l.z)); const ed = sel.userData.e; ed.x = +x.toFixed(2); ed.z = +z.toFixed(2); if (sel.userData.mover) sel.userData.mover(x, z); else { sel.position.x = x; sel.position.z = z; } } e.preventDefault && e.preventDefault(); }
    else if (ZM > 1.05 && !e.shiftKey && !(e.buttons & 2)) { const k = 2 * Math.max(tam * .55, tam * .69 / (W() / H())) / ZM / H(); PX = Math.max(-tam * .6, Math.min(tam * .6, PX - dX * k)); PY = Math.max(-tam * .5, Math.min(tam * .5, PY + dY * k)); camZ(); e.preventDefault && e.preventDefault(); } // com zoom, arrastar anda pela ilha
    else { alvo += dX * .011; bAng = alvo; } // sem zoom, arrastar para os lados gira a ilha
    x0 = e.clientX; };
  const up = e => { PT.delete(e.pointerId); if (gest) { if (PT.size < 2) { gest = null; const r = [...PT.values()][0]; if (r) { x0 = r.x; y0 = r.y; } else arr = false; } return; } if (!arr) return; arr = false; if (arrastando) { arrastando = false; if (mov > 8) salvar(); return; }
    if (pan) { const rap = Math.abs(pan) / Math.max(.05, (performance.now() - panT) / 1000), dir = Math.sign(pan), p = pan; pan = 0; if ((Math.abs(p) > .2 || (rap > .9 && Math.abs(p) > .06)) && ilhas[cur + dir]) irIlha(cur + dir); return; }
    if (mov > 8) return;
    if (editando) { selecionar(editavelEm(e)); return; }
    raioPt(e); if (!I[cur]) return; const hit = ray.intersectObjects(I[cur].M.coisas.children, true)[0]; let o = hit && hit.object; while (o && !o.userData.toque) o = o.parent; if (!o) { const h2 = ray.intersectObject(I[cur].M.mundo, true)[0]; if (h2) { brilhos(h2.point.clone().add(new THREE.Vector3(0, .05, 0)), 10); const an = new THREE.Mesh(new THREE.RingGeometry(.08, .12, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })); an.rotation.x = -Math.PI / 2; an.position.copy(h2.point).add(new THREE.Vector3(0, .03, 0)); cena.add(an); efeitos.push({ o: an, t: 0, v: new THREE.Vector3(), cresce: 1 }); } return; } o.userData.toque(); if (ehBicho(o)) coracoes(o.getWorldPosition(new THREE.Vector3())); if (op.onToque) op.onToque(o.userData.nome || (o.parent && o.parent.userData.nome) || ''); };
  canvas.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); const cancela = () => { arr = false; arrastando = false; pan = 0; }; addEventListener('pointercancel', e => { PT.delete(e.pointerId); gest = null; cancela(); }); canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.style.touchAction = 'pan-y';
  const efeitos = [], toquesG = () => I[cur] ? I[cur].M.toques : [];
  function coracoes(p) { for (let i = 0; i < 4; i++) { const c = coracao([0xf472b6, 0xfb7185, 0xf9a8d4][i % 3]); c.position.copy(p).add(new THREE.Vector3((Math.random() - .5) * .2, .35, (Math.random() - .5) * .2)); cena.add(c); efeitos.push({ o: c, t: -i * .12, v: new THREE.Vector3((Math.random() - .5) * .4, .9 + Math.random() * .4, (Math.random() - .5) * .4) }); } }
  function brilhos(p, n = 18) { for (let i = 0; i < n; i++) { const c = esfera(.035, new THREE.MeshBasicMaterial({ color: [0xfde68a, 0xffffff, 0xf9a8d4, 0xa7f3d0][i % 4], transparent: true }), 1, 1, 1, 8); c.position.copy(p); cena.add(c); const a = i / n * 6.28; efeitos.push({ o: c, t: 0, v: new THREE.Vector3(Math.cos(a) * 1.6, 1.5 + Math.random() * 1.5, Math.sin(a) * 1.6), g: 1 }); } }
  if (op.cresceu) { const ia = ilhas.findIndex(il => il.mapa.some(e => e.k === 'atual')); if (ia >= 0) { constroi(ia); const pv = I[ia].M.plv; if (pv) { const s0 = pv.scale.x; pv.scale.multiplyScalar(.01); I[ia].M.toques.push({ t: 0, alvo: pv, tipo: 'cresce', s0 }); if (ia === cur) setTimeout(() => brilhos(pv.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .5, 0)), 26), 350); } } }
  let raf = 0, vivo = true, fora = 0; const t0 = performance.now(); let tAnt = t0;
  let nq = 0, visto = true, fpsN = 0, fpsS = 0;
  const naoVisto = false;
  function quadro(t) { if (!vivo) return; raf = requestAnimationFrame(quadro); if (!canvas.isConnected) { if (!fora) fora = t; if (t - fora > 15000) api.parar(); return; } fora = 0; if (document.hidden || naoVisto) return;
    if (++nq % 15 === 1) { const rc = canvas.getBoundingClientRect(); visto = rc.bottom > 0 && rc.top < innerHeight; } if (!visto) { tAnt = t; return; } if (FRACO && nq % 2 && !arr) return; // fora da tela não desenha; em celular simples, 30 quadros por segundo
    const msQ = t - tAnt, s = (t - t0) / 1000, dt = Math.min(.05, (t - tAnt) / 1000); tAnt = t;
    if (msQ > 0 && msQ < 250 && !FRACO) { fpsN++; fpsS += msQ; if (fpsN >= 120) { const m = fpsS / fpsN; fpsN = fpsS = 0; if (m > 38 && JD_LEVE < 2 && !r.__px) { JD_LEVE++; try { localStorage.setItem('mdd_jd_leve', JD_LEVE); } catch (e) {} prepara(r, W(), H()); enquadra(); } } }
    if (!arr && !editando && t - ultimo > 2500) alvo += (bAng + Math.sin(s * .25) * .12 - alvo) * dt * .3;
    ang += (alvo - ang) * .12; if (I[cur]) I[cur].M.mundo.rotation.y = ang - ANG0; // gira só a ilha da frente
    if (pal) { const gx = Math.round(ang / 6.283 * (pal.clientWidth || 360)); if (gx !== gx0) { gx0 = gx; pal.style.setProperty('--gx', gx + 'px'); } } // o céu do fundo gira junto
    arcoProx -= dt; if (arcoT < 0 && arcoProx < 0 && !noite && !editando && !B().neve) arcoT = 0; if (arcoProx < 0 && arcoT < 0) arcoProx = 20;
    if (arcoT >= 0) { arcoT += dt; arco.visible = true; arco.material.opacity = Math.min(1, arcoT / 2, Math.max(0, (10 - arcoT) / 2)) * .42; if (arcoT > 10) { arcoT = -1; arco.visible = false; arcoProx = 70 + Math.random() * 60; } }
    const alvoP = posIlha(cur); if (arr && pan) { const viz = posIlha(cur + Math.sign(pan)); foco.lerp(alvoP.clone().lerp(viz, Math.abs(pan)), Math.min(1, dt * 18)); } else foco.lerp(alvoP, Math.min(1, dt * 3.2)); arq.position.copy(foco).negate();
    I.forEach((x, i) => { if (!x || !x.M.mundo.visible) return; x.ticks.forEach(o => o.userData.tick(s, dt)); if (x.M.mar) { x.M.mar.position.y = (x.M.mar.userData.y0 ?? -.42) + Math.sin(s * 1.2) * .012; } const tq = x.M.toques;
      for (let k = tq.length - 1; k >= 0; k--) { const q = tq[k]; q.t += dt; const kk = q.t;
        if (q.tipo === 'pula') { const e = Math.sin(kk * 14) * Math.exp(-kk * 4) * .18; q.alvo.scale.setScalar((q.alvo.userData.esc0 = q.alvo.userData.esc0 || q.alvo.scale.x) * (1 + e)); if (kk > 1.2) { q.alvo.scale.setScalar(q.alvo.userData.esc0); tq.splice(k, 1); } }
        if (q.tipo === 'cresce') { const e = 1 - Math.exp(-kk * 5) * Math.cos(kk * 12); q.alvo.scale.setScalar(q.s0 * Math.max(.01, e)); if (kk > 1.6) { q.alvo.scale.setScalar(q.s0); tq.splice(k, 1); } } } });
    try { ceuVivo(s, dt); } catch (e) {}
    if (sel) { anel.position.set(sel.position.x, .03, sel.position.z); anel.material.opacity = .55 + Math.sin(s * 5) * .35; }
    if (noite || B().magica) { const p = vl.geometry.attributes.position; for (let i = 0; i < vlN; i++) p.setY(i, p.getY(i) + Math.sin(s * 1.5 + i) * .002); p.needsUpdate = true; vl.material.opacity = (noite ? .6 : .45) + Math.sin(s * 3) * .35; } else vl.material.opacity = 0;
    for (let i = efeitos.length - 1; i >= 0; i--) { const f = efeitos[i]; f.t += dt; if (f.t < 0) { f.o.visible = false; continue; } f.o.visible = true; f.o.position.addScaledVector(f.v, dt); if (f.g) f.v.y -= 4 * dt; if (f.cresce) { f.o.scale.setScalar(1 + f.t * 5); } else f.o.rotation.y += dt * 3; f.o.material.opacity = Math.max(0, 1 - f.t / 1.3); if (f.t > 1.3) { cena.remove(f.o); efeitos.splice(i, 1); } }
    r.render(cena, cam); }
  const ro = new ResizeObserver(() => enquadra()); ro.observe(canvas);
  function reconstruir(i) { const x = I[i]; if (!x) return; arq.remove(x.M.mundo); x.M.mundo.traverse(o => { if (o.geometry) o.geometry.dispose(); }); I[i] = null; constroi(i); visiveis(); setNoite(noite); }
  const naTela = o => { const v = o.getWorldPosition(new THREE.Vector3()); v.y += .15; v.project(cam); const b = canvas.getBoundingClientRect(); return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height }; };
  // v214 · soltar um item arrastado do painel num ponto da ilha
  const localDe = (cx, cy) => { if (!I[cur]) return null; raioPt({ clientX: cx, clientY: cy }); const yc = I[cur].M.coisas.getWorldPosition(new THREE.Vector3()).y, pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -yc); if (!ray.ray.intersectPlane(pl, pp)) return null; const l = I[cur].M.coisas.worldToLocal(pp.clone()), lim = tam / 2 - .3; if (Math.abs(l.x) > tam / 2 + 1.2 || Math.abs(l.z) > tam / 2 + 1.2) return null; return { x: +Math.max(-lim, Math.min(lim, l.x)).toFixed(2), z: +Math.max(-lim, Math.min(lim, l.z)).toFixed(2) }; };
  const api = { cena: () => cena, pixel: v => { r.__px = v || 0; canvas.style.imageRendering = v ? 'pixelated' : ''; prepara(r, W(), H()); }, zoom: z => { ZM = z || 1; enquadra(); }, localDe, moverSelPara: (cx, cy) => { const l = localDe(cx, cy); if (!sel || !l) return false; const ed = sel.userData.e; ed.x = l.x; ed.z = l.z; if (sel.userData.mover) sel.userData.mover(l.x, l.z); else { sel.position.x = l.x; sel.position.z = l.z; } salvar(); return true; }, ativo: () => vivo, ondeSel: () => sel ? naTela(sel) : null, selK: () => sel ? sel.userData.k : null, ondeK: k => { const x = I[cur]; if (!x) return null; const o = x.M.coisas.children.find(c => c.userData.k === k); return o ? naTela(o) : null; }, setNoite: n => setNoite(n), irIlha, ilha: () => cur, total: () => ilhas.length,
    foto: () => { r.render(cena, cam); return canvas.toDataURL('image/png'); }, arcoIris: () => { arcoT = 0; }, girar: d => { alvo += d; ultimo = performance.now(); },
    editar(on) { editando = !!on; canvas.style.touchAction = editando ? 'none' : 'pan-y'; if (!on) { selecionar(null); reconstruir(cur); } },
    girarSel(g = 45) { if (!sel) return; const e = sel.userData.e; e.r = ((e.r || 0) + g) % 360; if (!sel.userData.k.startsWith('ani:') || sel.userData.k === 'ani:peixes') sel.rotation.y = e.r * Math.PI / 180; else sel.rotation.y += g * Math.PI / 180; salvar(); },
    guardarSel() { if (!sel) return null; const k = sel.userData.k, il = ilhas[cur];
      if (sel.userData.deco) { const o = sel, f = fotoObj(o), t = o.userData.tipo || ''; selecionar(null); o.parent.remove(o); il.deco = Object.assign({}, il.deco || {}, { [k]: { g: 1, f, t } }); salvaDeco(); return k; } il.mapa.splice(il.mapa.indexOf(sel.userData.e), 1); const o = sel; selecionar(null); o.parent.remove(o); salvar(); return k; },
    adicionar(k, cor) { const x = I[cur]; if (!x) return; if (cor) (op.cores = op.cores || {})[k] = cor; /* guarda a cor para quando a ilha for redesenhada */ const e = { k }, rr = raioDe(k); let v = null; for (let i = 0; i < 90 && !v; i++) { const a = i * 2.39996, d = Math.sqrt(i / 90) * 2.5, px = Math.cos(a) * d, pz = Math.sin(a) * d; if (Math.abs(px) < tam / 2 - .35 && Math.abs(pz) < tam / 2 - .35 && ilhas[cur].mapa.every(m => Math.hypot(m.x - px, m.z - pz) > raioDe(m.k) + rr)) v = [px, pz]; }
      v = v || [0, 1.5]; e.x = +v[0].toFixed(2); e.z = +v[1].toFixed(2); e.r = 0; ilhas[cur].mapa.push(e); const o = fazerCoisa(e, rng(Date.now() % 997), x.M.B, { planta: op.planta, cores: { [k]: cor || (op.cores || {})[k] || 0 } }, x.M.mundo, x.M.toques); if (!o) return; o.userData.k = k; o.userData.e = e; if (x.M.B.neve && !k.startsWith('ani:')) nevar(o);
      if (!k.startsWith('ani:')) { o.position.x = e.x; o.position.z = e.z; } x.M.coisas.add(o); o.traverse(c => { if (c.userData.tick) x.ticks.push(c); if (c.userData.casa) c.userData.mundo = x.M.vidaM; }); aplicaNoite(o, L, noite, x.M.B.magica); envInt(o, .45); toquesG().push({ t: 0, alvo: o, tipo: 'cresce', s0: o.scale.x }); o.scale.multiplyScalar(.01); selecionar(o); salvar(); },
    parar() { if (!vivo) return; vivo = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancela); cena.traverse(livrar); r.dispose(); try { r.forceContextLoss(); } catch (e) {} } };
  setTimeout(() => { if (!vivo) return; constroi(cur + 1); constroi(cur - 1); visiveis(); setNoite(noite); }, 1200);
  // prepara os materiais sem travar a tela e só então mostra a ilha
  canvas.style.opacity = 0; const comeca = () => { if (!vivo) return; canvas.style.transition = 'opacity .35s'; canvas.style.opacity = 1; quadro(performance.now()); if (op.onPronto) op.onPronto(); };
  for (const k of Object.keys(api)) if (typeof api[k] === 'function' && k !== 'parar') api[k] = comTex(api[k]);
  const par = api.parar; api.parar = function () { par.call(this); [...Object.values(tx.a), ...Object.values(tx.b), tx.ao].forEach(t => { try { t && t.dispose(); } catch (e) {} }); };
  const pre = r.compileAsync ? r.compileAsync(cena, cam) : null; if (pre && pre.then) pre.then(comeca, comeca); else comeca(); return api;
}
// v213 · os enfeites que existem nos ambientes também estão na loja
Object.assign(P, {
  eArvore: rnd => P.arvore(rnd, 'verde', 1), eArvoreRosa: rnd => P.arvore(rnd, 'rosa', .95, 'chapeu'), eCipreste: rnd => P.arvore(rnd, 'oliva', 1, 'coluna'), eChorao: rnd => P.arvore(rnd, 'azulado', 1, 'chorao'),
  ePinheiro: rnd => P.pinheiro(rnd, 0x5aa86a, 1.1), ePinheiroNeve: rnd => P.pinheiro(rnd, 0x4f7f86, 1.1, true), eBetula: rnd => P.betula(rnd, PAL.laranja, 1), eArvoreSeca: rnd => P.arvoreSeca(rnd, false, 1.1),
  eCoqueiro: rnd => P.coqueiro(rnd, 1), eArbusto: rnd => P.arbusto(rnd), eMoita: rnd => sombra(G(moita(.2, 0x5fae45, rnd), ao(.32))), ePedra: rnd => P.pedra(rnd, 1.5, false),
  eToco: rnd => esc(MEDIO.toco(rnd), 2.3), eTronco: rnd => esc(MEDIO.tronco(rnd), 2.3), eFlores: rnd => esc(MEDIO.floresMix(rnd, [0xf472b6, 0xfde047, 0xffffff, 0xa78bfa]), 3),
  eCachoeira: rnd => P.cachoeira(rnd), eTorii: () => P.torii(), eGuardasol: () => P.guardasol(), eCastelo: rnd => esc(MEDIO.castelo(rnd), 2.3), eIglu: () => P.iglu(),
  eCristais: rnd => P.cristais(rnd), eCogGigante: rnd => esc(P.cogGigante(rnd), 2), eTaboa: rnd => esc(P.taboal(rnd), 2.2), eCoral: rnd => esc(P.coral(rnd, 0xf97366), 2.8), ePirulito: rnd => esc(P.pirulito(rnd), 1.8),
  eCupcake: rnd => P.cupcake(rnd), eFardo: () => P.fardo(), ePilar: rnd => P.pilarPedra(rnd) });
Object.assign(RAIO, { eArvore: .4, eArvoreRosa: .45, eCipreste: .3, eChorao: .45, ePinheiro: .4, ePinheiroNeve: .4, eBetula: .35, eArvoreSeca: .35, eCoqueiro: .4, eArbusto: .3, eMoita: .3, ePedra: .3,
  eToco: .3, eTronco: .35, eFlores: .3, eCachoeira: .8, eTorii: .5, eGuardasol: .4, eCastelo: .3, eIglu: .5, eCristais: .3, eCogGigante: .3, eTaboa: .2, eCoral: .25, ePirulito: .2, eCupcake: .2, eFardo: .25, ePilar: .3 });

// t1 · vasos de planta, árvores pintadas, plantas fantásticas e riacho (referências)
const T1 = {
  vaso(cor = 0xc0703c, alt = .16) { const g = G(sombra(cil(.1, .075, alt, mat(cor, { roughness: .9 }), 18)), em(sombra(cil(.118, .118, .035, mat(tom(cor, .08)), 18)), 0, alt - .02, 0), em(cil(.095, .095, .01, mat(0x4a3424), 16), 0, alt - .005, 0), ao(.2)); g.userData.topo = alt; return g; },
  folha(cor, c = .09, l = .035) { return esfera(1, mat(cor, { roughness: .7 }), c, .012, l, 10); },
  haste(pts, r = .008, cor = 0x4f8f3a) { return tubo(pts, r, cor, 12, 5); },
};
Object.assign(P, {
  tGirassol: rnd => { const g = T1.vaso(), y = g.userData.topo; g.add(T1.haste([[0, y, 0], [.01, y + .15, 0], [0, y + .3, .01]]));
    [[-.06, y + .12, .3], [.06, y + .18, -.4]].forEach(([x, yy, a]) => { const f = em(T1.folha(0x4a9a3a, .07, .03), x, yy, 0); f.rotation.z = a; g.add(f); });
    const fl = G(em(cil(.045, .045, .02, mat(0x6b3f1e), 16), 0, 0, 0)); for (let i = 0; i < 14; i++) { const p = esfera(1, mat(i % 2 ? 0xf5c518 : 0xf2b20e), .04, .008, .016, 8); const a = i / 14 * Math.PI * 2; p.position.set(Math.cos(a) * .06, .008, Math.sin(a) * .06); p.rotation.y = -a; fl.add(p); }
    fl.position.set(0, y + .31, .01); fl.rotation.x = 1.1; g.add(fl); return vento(g, .03); },
  tCacto: rnd => { const g = T1.vaso(0xc77a45), y = g.userData.topo, v = mat(0x3f8f3a, { roughness: .75 });
    g.add(em(cil(.045, .05, .24, v, 12), 0, y, 0), em(esfera(.045, v), 0, y + .24, 0)); [[-1, .1], [1, .15]].forEach(([l, h]) => g.add(tubo([[0, y + h, 0], [l * .08, y + h, 0], [l * .085, y + h + .09, 0]], .025, v, 10, 8), em(esfera(.025, v), l * .085, y + h + .09, 0)));
    for (let i = 0; i < 8; i++) g.add(em(esfera(.008, mat(0xf2c94c)), Math.cos(i * 2.1) * .047, y + .04 + i * .025, Math.sin(i * 2.1) * .047)); return g; },
  tSamambaia: rnd => { const g = T1.vaso(0xb8683a, .15), y = g.userData.topo; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, f = T1.folha(i % 2 ? 0x3f9a4a : 0x56b05a, .13, .028); f.position.set(Math.cos(a) * .06, y + .06, Math.sin(a) * .06); f.rotation.set(0, -a, -.55 - rnd() * .3); g.add(f); }
    for (let i = 0; i < 5; i++) { const a = i * 1.3; g.add(T1.haste([[Math.cos(a) * .08, y, Math.sin(a) * .08], [Math.cos(a) * .14, y - .06, Math.sin(a) * .14], [Math.cos(a) * .15, y - .14, Math.sin(a) * .15]], .006, 0x4f9a3f)); } return vento(g, .02); },
  tTulipa: rnd => { const g = T1.vaso(0x5b5660), y = g.userData.topo; g.add(T1.haste([[0, y, 0], [0, y + .22, 0]], .009));
    [[-.04, .5], [.04, -.5]].forEach(([x, a]) => { const f = em(T1.folha(0x3f8a3a, .03, .1), x, y + .08, 0); f.rotation.set(1.4, 0, a); g.add(f); });
    const t = em(esfera(.05, mat(0xe8562a), 1, 1.35, 1, 12), 0, y + .27, 0); g.add(t, em(esfera(.035, mat(0xf6b43c), 1, .8, 1, 10), 0, y + .225, 0)); return vento(g, .03); },
  tMonstera: rnd => { const g = T1.vaso(0xb96d3d, .15), y = g.userData.topo; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rnd() * .4, h = .12 + rnd() * .12, px = Math.cos(a) * .12, pz = Math.sin(a) * .12;
      g.add(T1.haste([[0, y, 0], [px * .5, y + h, pz * .5], [px, y + h + .02, pz]], .006, 0x3f7f35)); const f = T1.folha(i % 2 ? 0x2f7d32 : 0x3a8c3c, .095, .075); f.position.set(px, y + h + .03, pz); f.rotation.set(-.4, -a, .35); g.add(f); } return vento(g, .015); },
  tRosas: rnd => { const g = T1.vaso(0x55505a, .15), y = g.userData.topo; [[0, .24, 0], [-.05, .2, .03], [.05, .19, -.02]].forEach(([x, h, z], i) => { g.add(T1.haste([[0, y, 0], [x, y + h, z]], .006, 0x3f7f35)); const b = G(); for (let k = 0; k < 6; k++) b.add(em(esfera(.022, mat(i ? 0xd23b5a : 0xe0507a)), Math.cos(k) * .014, (k % 2) * .01, Math.sin(k) * .014)); b.position.set(x, y + h, z); g.add(b, em(T1.folha(0x3f8a3a, .04, .02), x + .02, y + h - .06, z)); }); return vento(g, .025); },
  tMargarida: rnd => { const g = T1.vaso(0xc9a77a, .15), y = g.userData.topo; g.add(T1.haste([[0, y, 0], [0, y + .22, 0]], .007)); const fl = G(em(esfera(.022, mat(0xf2b20e), 1, .6, 1), 0, 0, 0));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, p = esfera(1, mat(0xffffff), .035, .006, .012, 8); p.position.set(Math.cos(a) * .045, 0, Math.sin(a) * .045); p.rotation.y = -a; fl.add(p); } fl.position.y = y + .23; fl.rotation.x = .9; g.add(fl, em(T1.folha(0x4a9a3a, .05, .02), .03, y + .08, 0)); return vento(g, .03); },
  // árvores pintadas sobre rochas
  fRochaRubra: rnd => { const g = G(ao(.45)), pedra = mat(0x4f9a96, { flatShading: true }); const b = caixaRedonda(.42, .38, .3, .05, pedra, .04); b.position.set(0, .17, 0); b.rotation.set(.1, .4, -.35); g.add(sombra(b));
    const copa = (x, z, h, k) => { g.add(tubo([[x, 0, z], [x + .03, h * .6, z], [x - .02, h, z]], .018 * k, 0x5a3a2a, 10, 6)); for (let i = 0; i < 4; i++) g.add(sombra(em(bolha(.09 * k, 0xe0603a, rnd, .06, 2), x + (rnd() - .5) * .16 * k, h + rnd() * .08, z + (rnd() - .5) * .12 * k))); };
    copa(.2, .05, .55, 1.1); copa(-.22, -.05, .35, .8); return g; },
  fPilarBonsai: rnd => { const g = G(ao(.42)), roxo = mat(0x8a6aa8, { flatShading: true }); [[-.08, .7, .16], [.12, .5, .13]].forEach(([x, h, w]) => { const b = caixaRedonda(w, h, w, .03, roxo, .02); b.position.set(x, h / 2, 0); b.rotation.y = rnd(); g.add(sombra(b)); });
    g.add(tubo([[-.04, .2, .08], [.05, .45, .1], [-.05, .7, .05], [.02, .9, 0]], .022, 0x5a3e2e, 16, 6)); [[.02, .92, 0, .2], [-.12, .78, .06, .14], [.14, .66, .08, .13], [-.1, .55, .1, .1]].forEach(([x, y, z, r]) => g.add(sombra(em(cil(r, r * .9, .035, mat(0x7cb84a), 14), x, y, z)))); return g; },
  fCogumeloRosa: rnd => { const g = G(ao(.35)); [[0, .55, .2], [.16, .35, .13], [-.14, .28, .1]].forEach(([x, h, r], i) => { g.add(tubo([[x, 0, 0], [x + .04, h * .5, .02], [x - .02, h, 0]], .022 * (r / .2 + .3), 0xe7a3c4, 12, 6));
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), mat(i ? 0xf6b8d4 : 0xf49ac0, { side: THREE.DoubleSide, roughness: .55 })); cap.scale.y = .45; cap.position.set(x - .02, h, 0); g.add(sombra(cap)); }); return vento(g, .015, .8); },
  fPinheiroAzul: rnd => { const g = G(ao(.3, .2)), ilha = G(); const rocha = bolha(.16, 0x5a4a52, rnd, .08, 1); rocha.scale.y = .7; rocha.rotation.x = Math.PI; ilha.add(rocha);
    for (let i = 0; i < 5; i++) ilha.add(em(esfera(.012, matLuz(0xff9a3a)), (rnd() - .5) * .2, -.08 - rnd() * .06, (rnd() - .5) * .2));
    [0, 1, 2].forEach(k => { const c = new THREE.Mesh(new THREE.ConeGeometry(.17 - k * .045, .22, 12), mat(0x6fb7f0, { roughness: .5, emissive: 0x2a6aa8, emissiveIntensity: .15 })); c.position.y = .14 + k * .13; ilha.add(sombra(c)); });
    ilha.position.y = .35; ilha.scale.setScalar(1.5); g.add(ilha); ilha.userData.tick = s => { ilha.position.y = .45 + Math.sin(s * 1.2) * .05; ilha.rotation.y = s * .15; }; return g; },
  fArvoreLanterna: rnd => { const g = G(ao(.4)), pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([Math.sin(t * 5) * .12 * (1 - t * .5), t * .75, Math.cos(t * 5) * .05]); }
    g.add(tubo(pts, .035, 0x8a5a34, 30, 8)); for (let i = 0; i < 6; i++) g.add(sombra(em(bolha(.15, i % 2 ? 0xb9c84a : 0xa3b83c, rnd, .06, 2), (rnd() - .5) * .38, .82 + rnd() * .14, (rnd() - .5) * .3)));
    for (let i = 0; i < 5; i++) { const x = (rnd() - .5) * .3, z = (rnd() - .5) * .2; g.add(T1.haste([[x, .78, z], [x, .66, z]], .003, 0x6a4a2a), em(esfera(.028, matLuz(0xffd34a, 0xffb020), 1, 1.2, 1), x, .64, z)); } return g; },
  fRaizes: rnd => { const g = G(ao(.42)), tr = 0x2f5560; g.add(cil(.07, .1, .5, mat(tr), 10)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(tubo([[0, .15, 0], [Math.cos(a) * .15, .06, Math.sin(a) * .15], [Math.cos(a) * .3, 0, Math.sin(a) * .3]], .022, tr, 12, 6)); }
    const c = bolha(.32, 0xd8432f, rnd, .06, 2); c.scale.set(1.15, .55, 1); c.position.y = .62; g.add(sombra(c), em(esfera(.03, matLuz(0xff4a4a)), -.04, .38, .09), em(esfera(.03, matLuz(0xff4a4a)), .05, .38, .09)); return g; },
  fArcoPedra: rnd => { const g = G(ao(.42)), pd = mat(0xc9735a, { flatShading: true }); [[-.17, .55], [.17, .45]].forEach(([x, h]) => { const b = caixaRedonda(.12, h, .13, .03, pd, .02); b.position.set(x, h / 2, 0); g.add(sombra(b)); });
    const top = caixaRedonda(.5, .1, .15, .04, pd, .02); top.position.set(0, .56, 0); top.rotation.z = -.12; g.add(sombra(top)); g.add(tubo([[.05, .6, 0], [.1, .72, 0], [.04, .8, 0]], .015, 0x5a3e2e, 10, 5));
    [[.04, .82, 0, .1], [.14, .74, .02, .07]].forEach(([x, y, z, r]) => g.add(sombra(em(bolha(r, 0x4f9a4a, rnd, .05, 2), x, y, z)))); return g; },
  // riacho que atravessa a ilha, com margens de areia e pedrinhas
  eRiacho: rnd => { const g = G(), N = 40, L = 2.4, pts = []; for (let i = 0; i <= N; i++) { const t = i / N, x = (t - .5) * L; pts.push([x, Math.sin(t * Math.PI * 2.2) * .32]); }
    const faixa = (lg, y, m) => { const pos = [], idx = []; pts.forEach(([x, z], i) => { const [x2, z2] = pts[Math.min(N, i + 1)], [x1, z1] = pts[Math.max(0, i - 1)], dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 1, nx = -dz / l * lg, nz = dx / l * lg; pos.push(x + nx, y, z + nz, x - nx, y, z - nz); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const me = new THREE.Mesh(geo, m); me.receiveShadow = true; return me; };
    const agua = mat(0x3f9fd6, { roughness: .15, metalness: .1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), margem = mat(0xc9a878, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
    g.add(faixa(.2, .012, margem), faixa(.15, .02, agua)); const brilho = faixa(.05, .024, new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: .35, side: THREE.DoubleSide })); g.add(brilho); brilho.userData.tick = s => { brilho.material.opacity = .25 + Math.sin(s * 2) * .12; };
    for (let i = 0; i < 9; i++) { const [x, z] = pts[Math.floor(rnd() * N)], ld = rnd() < .5 ? 1 : -1; g.add(sombra(em(bolha(.03 + rnd() * .03, 0x9a96a2, rnd, .1, 1), x, .02, z + ld * (.2 + rnd() * .05)))); } return g; },
});
Object.assign(RAIO, { tGirassol: .16, tCacto: .15, tSamambaia: .2, tTulipa: .14, tMonstera: .22, tRosas: .16, tMargarida: .15, fRochaRubra: .45, fPilarBonsai: .35, fCogumeloRosa: .35, fPinheiroAzul: .3, fArvoreLanterna: .35, fRaizes: .4, fArcoPedra: .4, eRiacho: .5 });
// cada enfeite guarda o nome do tipo (para agrupar os iguais nos Guardados)
[P, MEDIO].forEach(obj => Object.keys(obj).forEach(k => { const f = obj[k]; if (typeof f !== 'function') return; obj[k] = function (...a) { const o = f.apply(this, a); if (o && o.userData) o.userData.tipo = k; return o; }; }));
// v255 · árvores fantásticas e o Campo rosa
const ARVF = {
  // copa em bolas empilhadas (pirulitos laranja)
  aPirulito(rnd, c = [0xf2a03a, 0xe88a2a, 0xf7b85a]) { const g = G(ao(.32)); g.add(tubo([[0, 0, 0], [.02, .2, 0], [-.01, .35, .01]], .028, 0x8a5a3a, 10, 8));
    [[0, .42, 0, .16], [.1, .58, .02, .12], [-.08, .62, -.03, .11], [.02, .74, .04, .1], [.12, .82, -.02, .07]].forEach(([x, y, z, r], i) => { const b = bolha(r, c[i % 3], rnd, .08, 3); b.position.set(x, y, z); g.add(b);
      for (let k = 0; k < 4; k++) { const a = rnd() * 6.28, f = esfera(r * .18, tom(c[i % 3], .12).getHex(), 1, .6, 1, 10); f.position.set(x + Math.cos(a) * r * .8, y + r * .45, z + Math.sin(a) * r * .8); g.add(f); } });
    return sombra(vento(g, .02, 1)); },
  // chorão dourado com cortina caindo
  aChorao(rnd, c = 0xe0a52a) { const g = G(ao(.4)); g.add(tubo([[0, 0, 0], [.03, .25, .01], [0, .5, 0]], .045, 0x9a6a2a, 12, 8));
    const copa = bolha(.26, c, rnd, .06, 3); copa.scale.set(1, .8, 1); copa.position.y = .62; g.add(copa);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28 + rnd() * .2, r = .2 + rnd() * .06, h = .3 + rnd() * .25, x = Math.cos(a) * r, z = Math.sin(a) * r;
      g.add(tubo([[x, .64, z], [x * 1.12, .5, z * 1.12], [x * 1.18, .64 - h, z * 1.18]], .022 + rnd() * .012, tom(c, (rnd() - .5) * .15).getHex(), 8, 6)); }
    return sombra(vento(g, .018, .9)); },
  // ramos com chapéus de cogumelo vermelhos e pintas
  aCogumeleira(rnd) { const g = G(ao(.36)), tr = 0x8a3a2a; g.add(tubo([[0, 0, 0], [0, .3, 0]], .04, tr, 6, 8));
    const ramos = [[0, .78, 0, .13], [.18, .62, .05, .1], [-.17, .58, -.04, .1], [.08, .46, -.16, .08], [-.1, .44, .15, .08], [.2, .4, -.1, .07], [-.05, .7, .14, .08]];
    ramos.forEach(([x, y, z, r]) => { g.add(tubo([[0, .28, 0], [x * .5, (y + .28) / 2 + .03, z * .5], [x, y, z]], .016, tr, 8, 6));
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10, 0, 6.29, 0, Math.PI / 2.1), mat(0xd94a36, { side: THREE.DoubleSide, roughness: .45 })); cap.scale.y = .8; cap.position.set(x, y, z); g.add(cap);
      for (let k = 0; k < 5; k++) { const a = rnd() * 6.28, d = r * (.3 + rnd() * .5), s = esfera(r * .14, 0xf7c48a, 1, .5, 1, 8); s.position.set(x + Math.cos(a) * d, y + r * .62 * Math.sqrt(1 - (d / r) ** 2) + .005, z + Math.sin(a) * d); g.add(s); } });
    return sombra(vento(g, .015, 1.1)); },
  // galhos com sininhos pendurados
  aSininhos(rnd, c = [0xe8577a, 0xd9406a, 0xf28aa4]) { const g = G(ao(.34)); g.add(tubo([[0, 0, 0], [.02, .3, 0], [0, .45, 0]], .035, 0xb0506a, 10, 8));
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rnd() * .3, r = .1 + rnd() * .14, y = .45 + rnd() * .3, x = Math.cos(a) * r, z = Math.sin(a) * r;
      g.add(tubo([[0, .42, 0], [x * .6, y + .08, z * .6], [x, y + .04, z]], .012, 0xb0506a, 8, 5));
      const sino = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.04, -.01], [.05, -.05], [.042, -.09], [.055, -.11], [0, -.1]].map(([a, b]) => new THREE.Vector2(a, b)), 14), mat(c[i % 3], { roughness: .5, side: THREE.DoubleSide }));
      sino.position.set(x, y + .04, z); g.add(sino); g.add(em(esfera(.012, 0xfde68a, 1, 1, 1, 8), x, y - .065, z)); }
    return sombra(vento(g, .02, 1.2)); },
  // galhos finos terminando em espirais rosas
  aEspiral(rnd) { const g = G(ao(.3)); g.add(tubo([[0, 0, 0], [.03, .25, 0], [0, .45, .02]], .026, 0x5a4a4a, 10, 6));
    const espiral = (r, cor) => { const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 5, rr = r * (1 - t * .95); pts.push([Math.cos(a) * rr, Math.sin(a) * rr, t * .005]); } const sp = G(tubo(pts, r * .14, cor, 60, 6)); sp.add(new THREE.Mesh(new THREE.CircleGeometry(r * 1.02, 20), mat(tom(cor, -.12).getHex(), { side: THREE.DoubleSide }))); sp.children[1].position.z = -.006; return sp; };
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + rnd(), r = .08 + rnd() * .16, y = .42 + rnd() * .4, x = Math.cos(a) * r, z = Math.sin(a) * r;
      g.add(tubo([[0, .4, 0], [x * .5, y - .05, z * .5], [x, y, z]], .009, 0x5a4a4a, 8, 5)); const s = espiral(.05 + rnd() * .03, [0xf49ac0, 0xe57fae, 0xf7b8d4][i % 3]); s.position.set(x, y + .02, z); s.lookAt(x * 4, y + .3, z * 4); g.add(s);
      g.add(em(esfera(.018, 0xf7b8d4, 1, 1, 1, 8), x * 1.3, y + .1, z * 1.3)); }
    return sombra(vento(g, .025, 1.3)); },
  // copa em pratos achatados (como nuvens em camadas)
  aPratos(rnd, c = [0xc0567a, 0xa8456a, 0xd8708f]) { const g = G(ao(.42)); g.add(tubo([[0, 0, 0], [-.03, .2, .02], [.02, .4, 0], [0, .55, 0]], .05, 0x8a8a4a, 12, 8));
    [[0, .62, 0, .3], [.18, .5, .06, .22], [-.2, .48, -.05, .2], [.06, .74, -.08, .2], [-.1, .82, .05, .14]].forEach(([x, y, z, r], i) => { const p = bolha(r, c[i % 3], rnd, .05, 3); p.scale.set(1, .22, .8); p.position.set(x, y, z); g.add(p);
      const lado = new THREE.Mesh(new THREE.TorusGeometry(r * .92, .012, 6, 32), mat(0xf2c35a)); lado.rotation.x = Math.PI / 2; lado.scale.y = .8; lado.position.set(x, y - .01, z); g.add(lado); if (i) g.add(tubo([[0, .45, 0], [x * .6, y - .05, z * .6], [x, y - .02, z]], .018, 0x8a8a4a, 8, 5)); });
    return sombra(vento(g, .012, .8)); },
  // bolhas azuis com pontinhos que brilham à noite
  aBolhas(rnd) { const g = G(ao(.32)); g.add(tubo([[0, 0, 0], [.02, .2, 0], [0, .35, 0]], .04, 0x6a3a9a, 10, 8));
    const azul = [0x2a3fb8, 0x1e2f9a, 0x3a52d0]; for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, th = rnd() * 1.4, R = .17, r = .06 + rnd() * .05, x = Math.sin(th) * Math.cos(a) * R, y = .55 + Math.cos(th) * R * 1.3, z = Math.sin(th) * Math.sin(a) * R;
      const b = esfera(r, mat(azul[i % 3], { roughness: .25, metalness: .1 }), 1, 1.15, 1, 16); b.position.set(x, y, z); g.add(b);
      for (let k = 0; k < 3; k++) { const q = rnd() * 6.28, s = new THREE.Mesh(new THREE.SphereGeometry(.009, 6, 4), matLuz(0xbfe6ff, 0x9fd8ff)); s.material.emissiveIntensity = .8; s.position.set(x + Math.cos(q) * r * .9, y + (rnd() - .3) * r, z + Math.sin(q) * r * .9); g.add(s); } }
    return sombra(vento(g, .015, 1)); },
  // tronco torcido com fita em espiral (verde-água)
  aTorcida(rnd) { const g = G(ao(.3)); const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([Math.sin(t * 9) * .05 * (1 - t * .3), t * .9, Math.cos(t * 9) * .05 * (1 - t * .3)]); } g.add(tubo(pts, .04, 0x8a5aa8, 40, 8));
    const fita = []; for (let i = 0; i <= 50; i++) { const t = i / 50, a = t * Math.PI * 7, r = .17 * (1 - t * .7) + .04; fita.push([Math.cos(a) * r, .12 + t * .78, Math.sin(a) * r]); }
    const cv = new THREE.CatmullRomCurve3(fita.map(p => new THREE.Vector3(...p))), fg = new THREE.TubeGeometry(cv, 120, .035, 6); fg.scale(1, .45, 1); g.add(new THREE.Mesh(fg, mat(0x3fbfa8, { roughness: .45 })));
    for (let i = 0; i < 14; i++) { const p = cv.getPoint(i / 14), b = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, .035), mat([0x7fe0c8, 0xf2a0c0][i % 2])); b.position.copy(p); b.position.y += .03; b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); g.add(b); }
    return sombra(vento(g, .015, 1)); },
  // nuvem branca sobre pilares listrados
  aPilares(rnd) { const g = G(ao(.42)); [[-.16, -.06], [-.05, .06], [.07, -.05], [.17, .05], [.01, -.14]].forEach(([x, z], i) => { const p = cil(.032, .038, .5, mat(0x7a4a3a), 10); p.position.set(x, 0, z); g.add(p);
      for (let k = 0; k < 4; k++) { const an = new THREE.Mesh(new THREE.TorusGeometry(.036, .007, 6, 14), mat(0xf2e2c8)); an.rotation.x = Math.PI / 2; an.position.set(x, .08 + k * .11, z); g.add(an); } });
    const nv = bolha(.3, 0xf4f1e8, rnd, .1, 3); nv.scale.set(1, .32, .75); nv.position.y = .55; g.add(nv);
    for (let i = 0; i < 7; i++) { const a = rnd() * 6.28, d = rnd() * .22, x = Math.cos(a) * d, z = Math.sin(a) * d * .7; g.add(em(cil(.012, .016, .06, mat(0xe8e0d0), 8), x, .6, z)); const cap = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 6, 0, 6.29, 0, Math.PI / 2), mat(0xc8e8d0)); cap.position.set(x, .66, z); cap.scale.y = .6; g.add(cap); }
    return sombra(vento(g, .008, .7)); },
};
Object.assign(P, ARVF);
Object.assign(RAIO, { aPirulito: .3, aChorao: .4, aCogumeleira: .35, aSininhos: .32, aEspiral: .3, aPratos: .42, aBolhas: .3, aTorcida: .28, aPilares: .4 });
Object.assign(BIOMAS, {
  rosa: { topo: 0xf2a6c6, borda: (r, i, rnd) => sombra(G(moita(r, [0xec8fb6, 0xf5b2cf, 0xd97aa4][i % 3], rnd), ao(r * 1.6))), terra: 0x8a5468, faixa: 0x6a3a4e, tufo: 0xf7c0d8, flores: [0xffffff, 0xfde68a, 0xc4b5fd, 0xf9a8d4], part: 'petala', magica: 1,
    deco(c) { c.tenta(esc(P.aPratos(c.rnd), 2.1), -2.15, -2.15, .7); c.tenta(esc(P.aChorao(c.rnd, 0xd98ac0), 2), 2.25, -2.25, .6); c.tenta(esc(P.aEspiral(c.rnd), 2.2), -2.45, .2, .5);
      c.tenta(esc(P.aSininhos(c.rnd), 2), -1.1, -2.55, .45); c.tenta(esc(P.aBolhas(c.rnd), 1.8), 2.5, -.9, .4); c.tenta(esc(P.aPilares(c.rnd), 1.8), 2.4, 2.2, .55); c.tenta(esc(P.aPirulito(c.rnd, [0xf7b8d4, 0xec8fb6, 0xfbd0e2]), 1.9), -2.5, 2.3, .45);
      c.tenta(esc(P.aTorcida(c.rnd), 1.9), 1.1, -2.6, .35); [[-2.55, -1.1], [.2, -2.65], [2.6, .5]].forEach(([x, z]) => c.tenta(esc(P.cogGigante(c.rnd), 1.4), x, z, .25)); } },
});
Object.assign(MEDIOS, { rosa: ['floresMix', 'toco', 'floresMix'] });
Object.assign(CLIMA, { rosa: (M, t, r) => M.mundo.add(flutuantes('polen', 22, t - .6, r)) });
Object.assign(COR_CAMINHO, { rosa: 0xf8d2e2 });
window.Lote3D = { criarLote, criarMundo, miniatura, objeto, plantas: Object.keys(PLANTAS), biomas: Object.keys(BIOMAS), animais: Object.keys(ANIMAIS), coresBicho: Object.fromEntries(Object.keys(ANIMAIS).map(id => [id, nCoresBicho(id)])), enfeites: Object.keys(LUGAR).concat(['poste','cerca','luzes','lago','pergola','moinho','qarvore','qpinheiro','qilha']) };
})();
