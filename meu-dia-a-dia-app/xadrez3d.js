/* Meu Dia — Xadrez do Jardim em 3D. Peças de plantas e bichos com textura, luz e sombra. Usa three.min.js. */
(function () {
'use strict';
let T = null, R = null, CENA = null, CAM = null, BOARD = null, TAB = null, EL = null, RAF = 0, ATIVO = false, EU = 'w', ON_CASA = null, AZ = 0, AZ_ALVO = 0;
const FRACO = (() => { try { return (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4; } catch (e) { return false; } })();
const GC = {}, MC = {}, TX = {};
function rnd(seed) { let s = (seed >>> 0) || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const G = (...f) => { const g = new T.Group(); f.forEach(x => x && g.add(x)); return g; };
const somb = (m, faz = true, rec = true) => { m.traverse(o => { if (o.isMesh) { o.castShadow = faz; o.receiveShadow = rec; } }); return m; };
const msh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };

/* ---------- Texturas desenhadas no código ---------- */
function tela(n, f) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); f(x, n); return c; }
function tex(k, n, f, rep = [1, 1], cor = true) { const kk = k + rep.join('x') + cor; if (TX[kk]) return TX[kk]; const c = TX['c' + k] || (TX['c' + k] = tela(n, f)), t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); if (cor) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return (TX[kk] = t); }
const hex = c => '#' + c.toString(16).padStart(6, '0');
const mistura = (a, b, t) => { const A = new T.Color(a), B = new T.Color(b); return '#' + A.lerp(B, t).getHexString(); };
const pinta = (base, f) => (x, n) => { x.fillStyle = hex(base); x.fillRect(0, 0, n, n); f(x, n); };
const ruido = (x, n, q, cores, r0, r1, al) => { const r = rnd(q * 7 + n); for (let i = 0; i < q; i++) { x.globalAlpha = al * (.4 + r() * .6); x.fillStyle = cores[i % cores.length]; x.beginPath(); x.arc(r() * n, r() * n, r0 + r() * (r1 - r0), 0, 7); x.fill(); } x.globalAlpha = 1; };
const T_MADEIRA = (base, veio) => pinta(base, (x, n) => { const r = rnd(3); for (let i = 0; i < 70; i++) { x.strokeStyle = hex(veio); x.globalAlpha = .08 + r() * .3; x.lineWidth = .6 + r() * 2.6; x.beginPath(); const y0 = r() * n, f = 2 + r() * 4, a = 2 + r() * 6; for (let px = 0; px <= n; px += 4) x.lineTo(px, y0 + Math.sin(px / n * Math.PI * f + i) * a + Math.sin(px / 23) * 1.5); x.stroke(); } x.globalAlpha = 1; ruido(x, n, 500, [hex(veio), '#ffffff'], .3, 1.3, .12); for (let k = 0; k < 3; k++) { const cx = r() * n, cy = r() * n; for (let j = 1; j < 7; j++) { x.strokeStyle = hex(veio); x.globalAlpha = .25; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, j * 4, j * 1.6, 0, 0, 7); x.stroke(); } } x.globalAlpha = 1; });
const T_CASCA = (base, esc, cla) => pinta(base, (x, n) => { const r = rnd(9); for (let i = 0; i < 120; i++) { const px = r() * n, w = 1.5 + r() * 5; x.strokeStyle = r() < .65 ? hex(esc) : hex(cla); x.globalAlpha = .25 + r() * .55; x.lineWidth = w; x.beginPath(); let xx = px; for (let y = -10; y <= n + 10; y += 8) { xx += (r() - .5) * 5; x.lineTo(xx, y); } x.stroke(); } for (let i = 0; i < 60; i++) { x.strokeStyle = hex(esc); x.globalAlpha = .5; x.lineWidth = 1.2; const px = r() * n, py = r() * n; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - .5) * 14, py + 2 + r() * 4); x.stroke(); } x.globalAlpha = 1; ruido(x, n, 300, [hex(esc)], .5, 2, .25); });
const T_GRAMA = (base) => pinta(base, (x, n) => { const r = rnd(5), cs = [mistura(base, 0xffffff, .28), mistura(base, 0x10301a, .35), mistura(base, 0xe8f070, .3), mistura(base, 0x000000, .2)]; for (let i = 0; i < 4200; i++) { const px = r() * n, py = r() * n, a = -Math.PI / 2 + (r() - .5) * 1.1, l = 3 + r() * 7; x.strokeStyle = cs[i % 4]; x.globalAlpha = .35 + r() * .5; x.lineWidth = .7 + r() * .9; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } x.globalAlpha = 1; });
const T_PEDRA = (base) => pinta(base, (x, n) => { ruido(x, n, 900, [mistura(base, 0xffffff, .35), mistura(base, 0x3a3020, .3), mistura(base, 0x8a7a60, .3)], 1, 9, .18); const r = rnd(11); for (let i = 0; i < 14; i++) { x.strokeStyle = mistura(base, 0x2a2418, .45); x.globalAlpha = .35; x.lineWidth = .8; x.beginPath(); let px = r() * n, py = r() * n; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (r() - .5) * 30; py += (r() - .5) * 30; x.lineTo(px, py); } x.stroke(); } x.globalAlpha = 1; ruido(x, n, 120, ['#6a8a3a', '#7aa048'], 1.5, 5, .22); });
const T_PELO = (base, cla) => pinta(base, (x, n) => { const r = rnd(21); for (let i = 0; i < 6000; i++) { const px = r() * n, py = r() * n, a = Math.PI / 2 + (r() - .5) * .7, l = 3 + r() * 6; x.strokeStyle = r() < .5 ? hex(cla) : mistura(base, 0x000000, .3); x.globalAlpha = .18 + r() * .35; x.lineWidth = .6 + r() * .7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } x.globalAlpha = 1; });
const T_PETALA = (base, ponta) => (x, n) => { const g = x.createLinearGradient(0, n, 0, 0); g.addColorStop(0, mistura(base, 0xffffff, .25)); g.addColorStop(.55, hex(base)); g.addColorStop(1, hex(ponta)); x.fillStyle = g; x.fillRect(0, 0, n, n); const r = rnd(31); for (let i = 0; i < 26; i++) { x.strokeStyle = mistura(base, 0x000000, .25); x.globalAlpha = .12 + r() * .12; x.lineWidth = .8; x.beginPath(); const x0 = n / 2 + (r() - .5) * 10; x.moveTo(x0, n); x.quadraticCurveTo(x0 + (r() - .5) * n * .6, n * .5, r() * n, 0); x.stroke(); } x.globalAlpha = 1; ruido(x, n, 300, ['#ffffff'], .4, 1.4, .18); };
const T_FOLHA = (base) => pinta(base, (x, n) => { const g = x.createLinearGradient(0, 0, n, 0); g.addColorStop(0, mistura(base, 0x000000, .18)); g.addColorStop(.5, mistura(base, 0xffffff, .12)); g.addColorStop(1, mistura(base, 0x000000, .18)); x.fillStyle = g; x.fillRect(0, 0, n, n); x.strokeStyle = mistura(base, 0xf6ffd0, .5); x.globalAlpha = .7; x.lineWidth = 2.4; x.beginPath(); x.moveTo(n / 2, n); x.lineTo(n / 2, 0); x.stroke(); x.lineWidth = 1; x.globalAlpha = .45; for (let i = 1; i < 11; i++) { const y = n - i * n / 11; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(n / 2, y); x.quadraticCurveTo(n / 2 + s * n * .2, y - 6, n / 2 + s * n * .48, y - 16); x.stroke(); }); } x.globalAlpha = 1; ruido(x, n, 400, [mistura(base, 0x000000, .3), mistura(base, 0xffffff, .3)], .4, 1.6, .2); });
const T_COPA = (base, flor) => pinta(base, (x, n) => { const r = rnd(41), cs = [mistura(base, 0xffffff, .3), mistura(base, 0x000000, .35), mistura(base, 0xd8f070, .25)]; for (let i = 0; i < 900; i++) { const px = r() * n, py = r() * n, a = r() * 6.28, s = 3 + r() * 5; x.fillStyle = cs[i % 3]; x.globalAlpha = .45 + r() * .4; x.beginPath(); x.ellipse(px, py, s, s * .45, a, 0, 7); x.fill(); } if (flor != null) { for (let i = 0; i < 70; i++) { const px = r() * n, py = r() * n; x.fillStyle = hex(flor); x.globalAlpha = .9; for (let p = 0; p < 5; p++) { x.beginPath(); x.ellipse(px + Math.cos(p * 1.256) * 2.6, py + Math.sin(p * 1.256) * 2.6, 2.3, 1.4, p * 1.256, 0, 7); x.fill(); } x.fillStyle = '#ffe27a'; x.beginPath(); x.arc(px, py, 1.3, 0, 7); x.fill(); } } x.globalAlpha = 1; });
const T_ANEIS = (base, esc) => pinta(base, (x, n) => { const r = rnd(51); for (let i = 1; i < 26; i++) { x.strokeStyle = hex(esc); x.globalAlpha = .25 + r() * .35; x.lineWidth = .8 + r() * 1.8; x.beginPath(); for (let a = 0; a <= 6.3; a += .12) { const rr = i * n / 54 + Math.sin(a * 3 + i) * 1.2 + (r() - .5) * .8; x.lineTo(n / 2 + Math.cos(a) * rr, n / 2 + Math.sin(a) * rr); } x.stroke(); } for (let i = 0; i < 9; i++) { x.strokeStyle = hex(esc); x.globalAlpha = .4; x.lineWidth = 1; const a = r() * 6.28; x.beginPath(); x.moveTo(n / 2, n / 2); x.lineTo(n / 2 + Math.cos(a) * n * .45, n / 2 + Math.sin(a) * n * .45); x.stroke(); } x.globalAlpha = 1; });
const T_LAMELAS = (base) => pinta(base, (x, n) => { for (let i = 0; i < 90; i++) { const a = i / 90 * 6.28; x.strokeStyle = mistura(base, 0x3a2a1a, .4); x.globalAlpha = .5; x.lineWidth = 1.2; x.beginPath(); x.moveTo(n / 2 + Math.cos(a) * n * .08, n / 2 + Math.sin(a) * n * .08); x.lineTo(n / 2 + Math.cos(a) * n * .5, n / 2 + Math.sin(a) * n * .5); x.stroke(); } x.globalAlpha = 1; });
const T_LUZ = (cor) => (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, cor); g.addColorStop(.35, cor.replace(/[\d.]+\)$/, '.45)')); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); };

/* ---------- Materiais ---------- */
function mt(k, f) { return MC[k] || (MC[k] = f()); }
const fis = (o) => new T.MeshPhysicalMaterial(o);
const std = (o) => new T.MeshStandardMaterial(o);
function PAL(lado) { return lado === 'w' ? {
  lado, madeira: 0xe7cfa4, veio: 0xb98e5a, acento: 0xd9a944, cogu: 0xd8473b, pinta: 0xfff4e2, pintaLuz: 0, haste: 0xf4ead6, casca: 0x8a6142, cascaE: 0x4c3322, cascaC: 0xc29b72, pelo: 0xe57f33, peloC: 0xfff0dc, olho: 0x1a120e, olhoLuz: 0,
  petala: 0xfbe9ef, petalaP: 0xf27aa3, rosa: 0xf25c86, rosaP: 0xffd0dd, folha: 0x5fa53a, copa: 0x6fb64a, flor: 0xffc2d6, fruta: 0xe0413a, joia: 0xe23b4c, janela: 0xffc861 }
  : { lado, madeira: 0x5b3a28, veio: 0x2c1a10, acento: 0xbfc3e6, cogu: 0x6a3cb4, pinta: 0x7ff3ff, pintaLuz: 1, haste: 0xd8d0ee, casca: 0x4a3a52, cascaE: 0x221a2a, cascaC: 0x7a6a8a, pelo: 0x5d6b86, peloC: 0xdfe6f4, olho: 0xffb12e, olhoLuz: 1.4,
  petala: 0x7b45c8, petalaP: 0x2f1866, rosa: 0x3b2aa8, rosaP: 0x8f7ff2, folha: 0x2f7a6a, copa: 0x2f6f86, flor: 0x9fd8ff, fruta: 0x5ff0ff, joia: 0x8b5cf6, janela: 0x8ff0ff }; }
const MAT = {
  madeira: p => mt('mad' + p.lado, () => { const t = tex('mad' + p.lado, 512, T_MADEIRA(p.madeira, p.veio), [1.5, 1]); return std({ map: t, bumpMap: t, bumpScale: .9, roughness: .55, metalness: 0 }); }),
  acento: p => mt('ac' + p.lado, () => fis({ color: p.acento, metalness: 1, roughness: .26, clearcoat: .6 })),
  feltro: () => mt('feltro', () => std({ color: 0x2d5a3a, roughness: 1 })),
  casca: p => mt('casca' + p.lado, () => { const t = tex('casca' + p.lado, 512, T_CASCA(p.casca, p.cascaE, p.cascaC), [3, 1.4]); return std({ map: t, bumpMap: t, bumpScale: 3, roughness: .95 }); }),
  cascaR: p => mt('cascaR' + p.lado, () => { const t = tex('casca' + p.lado, 512, T_CASCA(p.casca, p.cascaE, p.cascaC), [1, 1]); return std({ map: t, bumpMap: t, bumpScale: 3, roughness: .95 }); }),
  aneis: p => mt('aneis' + p.lado, () => { const t = tex('aneis' + p.lado, 256, T_ANEIS(p.lado === 'w' ? 0xe2c08c : 0x8a7090, p.lado === 'w' ? 0x8a5a2a : 0x3a2a4a)); return std({ map: t, bumpMap: t, bumpScale: 1.5, roughness: .8 }); }),
  cogu: p => mt('cogu' + p.lado, () => fis({ color: p.cogu, roughness: .38, clearcoat: .7, clearcoatRoughness: .25, sheen: .4, sheenColor: new T.Color(0xffffff) })),
  pinta: p => mt('pinta' + p.lado, () => std({ color: p.pinta, roughness: .7, emissive: p.pintaLuz ? p.pinta : 0x000000, emissiveIntensity: p.pintaLuz ? 1.1 : 0 })),
  haste: p => mt('haste' + p.lado, () => { const t = tex('haste' + p.lado, 256, T_PEDRA(p.haste), [2, 1]); return std({ map: t, bumpMap: t, bumpScale: .6, roughness: .8 }); }),
  lamela: p => mt('lam' + p.lado, () => std({ map: tex('lam' + p.lado, 256, T_LAMELAS(mistura(p.haste, 0x8a6a4a, .3) === '' ? 0 : new T.Color(mistura(p.haste, 0x9a7a5a, .35)).getHex())), roughness: .9, side: T.DoubleSide })),
  pelo: p => mt('pelo' + p.lado, () => { const t = tex('pelo' + p.lado, 512, T_PELO(p.pelo, p.peloC), [2, 2]); return fis({ map: t, bumpMap: t, bumpScale: 1.6, roughness: .85, sheen: 1, sheenRoughness: .5, sheenColor: new T.Color(p.peloC) }); }),
  peloC: p => mt('peloC' + p.lado, () => { const t = tex('peloC' + p.lado, 256, T_PELO(p.peloC, 0xffffff), [2, 2]); return fis({ map: t, bumpMap: t, bumpScale: 1.6, roughness: .9, sheen: 1, sheenColor: new T.Color(0xffffff) }); }),
  escuro: () => mt('escuro', () => fis({ color: 0x15100c, roughness: .3, clearcoat: 1 })),
  olho: p => mt('olho' + p.lado, () => fis({ color: p.olho, roughness: .08, clearcoat: 1, emissive: p.olhoLuz ? p.olho : 0, emissiveIntensity: p.olhoLuz })),
  brilho: () => mt('brilho', () => std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2 })),
  orelhaD: () => mt('orelhaD', () => std({ color: 0x2a1c16, roughness: .9 })),
  petala: p => mt('pet' + p.lado, () => { const t = tex('pet' + p.lado, 256, T_PETALA(p.petala, p.petalaP)); return fis({ map: t, roughness: .5, sheen: .8, sheenColor: new T.Color(0xffffff), side: T.DoubleSide }); }),
  rosa: p => mt('rosa' + p.lado, () => { const t = tex('rosa' + p.lado, 256, T_PETALA(p.rosa, p.rosaP)); return fis({ map: t, roughness: .45, sheen: 1, sheenColor: new T.Color(p.rosaP), side: T.DoubleSide }); }),
  folha: p => mt('folha' + p.lado, () => { const t = tex('folha' + p.lado, 256, T_FOLHA(p.folha)); return fis({ map: t, bumpMap: t, bumpScale: .8, roughness: .5, clearcoat: .3, side: T.DoubleSide }); }),
  caule: p => mt('caule' + p.lado, () => std({ color: mistura(p.folha, 0x000000, .12), roughness: .6 })),
  copa: p => mt('copa' + p.lado, () => { const t = tex('copa' + p.lado, 512, T_COPA(p.copa, p.flor), [2, 2]); return std({ map: t, bumpMap: t, bumpScale: 2.5, roughness: .85 }); }),
  fruta: p => mt('fruta' + p.lado, () => fis({ color: p.fruta, roughness: .2, clearcoat: 1, emissive: p.lado === 'b' ? p.fruta : 0, emissiveIntensity: p.lado === 'b' ? .9 : 0 })),
  joia: p => mt('joia' + p.lado, () => fis({ color: p.joia, roughness: .05, metalness: .1, clearcoat: 1, emissive: p.joia, emissiveIntensity: .35 })),
  janela: p => mt('jan' + p.lado, () => std({ color: p.janela, emissive: p.janela, emissiveIntensity: 1.6 })),
  porta: () => mt('porta', () => { const t = tex('porta', 256, T_MADEIRA(0x5a3418, 0x2a1408), [.6, 1]); return std({ map: t, bumpMap: t, bumpScale: 1.2, roughness: .8 }); }),
  musgo: () => mt('musgo', () => { const t = tex('musgo', 256, T_GRAMA(0x5f9a3a), [1, 1]); return std({ map: t, bumpMap: t, bumpScale: 3, roughness: 1 }); }),
  orvalho: () => mt('orvalho', () => fis({ color: 0xffffff, roughness: 0, transparent: true, opacity: .45, clearcoat: 1 })),
};

/* ---------- Formas ---------- */
const lathe = (k, pts, seg = 48) => GC[k] || (GC[k] = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg));
const esf = (k, r, ws = 32, hs = 24, a = 0, b = Math.PI * 2, c = 0, d = Math.PI) => GC[k] || (GC[k] = new T.SphereGeometry(r, ws, hs, a, b, c, d));
function irregular(geo, amp, seed, f = 4) { const g = geo.clone(), p = g.attributes.position, v = new T.Vector3(), r = rnd(seed); const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * f + ph[0]) * Math.sin(v.y * f * 1.3 + ph[1]) * Math.sin(v.z * f + ph[2]) + (r() - .5) * .35; v.multiplyScalar(1 + n * amp); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
function tubo(pts, r, mat, seg = 24) { const c = new T.CatmullRomCurve3(pts.map(a => new T.Vector3(...a))); return msh(new T.TubeGeometry(c, seg, r, 10, false), mat); }
function folhaGeo(l, w, curva = .12, torce = .2) { const k = 'folha' + [l, w, curva, torce]; if (GC[k]) return GC[k]; const g = new T.PlaneGeometry(1, 1, 6, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5, larg = Math.sin(Math.PI * Math.pow(v, .8)) * w * (1 - v * .15); const x = (u - .5) * larg, y = v * l, z = Math.sin(v * Math.PI * .9) * curva * l + (u - .5) * (u - .5) * w * .9 - v * v * curva * .6; p.setXYZ(i, x * Math.cos(v * torce) - z * Math.sin(v * torce) * .3, y, z); }
  g.computeVertexNormals(); return (GC[k] = g); }
function petalaGeo(l, w, copa = .35, dentro = false) { const k = 'pet' + [l, w, copa, dentro]; if (GC[k]) return GC[k]; const g = new T.PlaneGeometry(1, 1, 8, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5, larg = Math.pow(Math.sin(Math.PI * Math.min(1, v * .92 + .08)), .7) * w * (.55 + v * .6); const x = (u - .5) * larg; p.setXYZ(i, x, v * l, (dentro ? -1 : 1) * (u - .5) * (u - .5) * copa * w * 2.6 + Math.sin(v * Math.PI) * copa * l * .25 - v * v * copa * l * (dentro ? -.35 : .2)); }
  g.computeVertexNormals(); return (GC[k] = g); }

/* ---------- Base de todas as peças ---------- */
function base(p, rr = 1) { const g = G(), mad = MAT.madeira(p);
  g.add(msh(lathe('base', [[0, 0], [.4, 0], [.425, .018], [.428, .07], [.41, .095], [.36, .112], [.325, .13], [.31, .145], [0, .145]], 64), mad));
  const anel = msh(GC.anel || (GC.anel = new T.TorusGeometry(.418, .011, 10, 72)), MAT.acento(p), 0, .062, 0); anel.rotation.x = Math.PI / 2; g.add(anel);
  const f = msh(GC.feltro || (GC.feltro = new T.CircleGeometry(.4, 40)), MAT.feltro(), 0, .001, 0); f.rotation.x = Math.PI / 2; g.add(f);
  const r = rnd(rr * 97), mus = MAT.musgo(); for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = .2 + r() * .08, m = msh(GC['tufo' + i] || (GC['tufo' + i] = irregular(new T.IcosahedronGeometry(.045 + i * .006, 2), .25, i + 3)), mus, Math.cos(a) * d, .15, Math.sin(a) * d); m.scale.y = .55; g.add(m); }
  const lam = GC.lam || (GC.lam = new T.ConeGeometry(.008, .07, 4)); for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = .17 + r() * .13, m = msh(lam, MAT.caule(p), Math.cos(a) * d, .17, Math.sin(a) * d); m.rotation.set((r() - .5) * .6, 0, (r() - .5) * .6); m.scale.y = .6 + r() * .8; g.add(m); }
  return g; }

/* ---------- As peças ---------- */
const TOPO = .145; let ESC = 1.3, ESTILO = 'classico', VISTA = 'incl';
const PECAS = {
  /* Peão: cogumelo de chapéu brilhante e pintas */
  P(p) { const g = base(p, 1), y = TOPO;
    g.add(msh(lathe('peaoHaste', [[0, 0], [.13, 0], [.145, .03], [.135, .1], [.112, .2], [.1, .27], [.108, .32], [0, .32]], 40), MAT.haste(p), 0, y, 0));
    g.add(msh(lathe('saia', [[.1, 0], [.13, -.02], [.15, -.055], [.145, -.06], [.12, -.03], [.098, -.008]], 40), MAT.haste(p), 0, y + .29, 0));
    const ch = G(), cap = msh(esf('chapeu', .25, 48, 28, 0, Math.PI * 2, 0, Math.PI * .56), MAT.cogu(p)); cap.scale.y = .74; ch.add(cap);
    const lab = msh(GC.lab || (GC.lab = new T.TorusGeometry(.232, .022, 12, 56)), MAT.cogu(p), 0, .035, 0); lab.rotation.x = Math.PI / 2; ch.add(lab);
    const lm = msh(GC.lamDisco || (GC.lamDisco = new T.CircleGeometry(.235, 48)), MAT.lamela(p), 0, .03, 0); lm.rotation.x = Math.PI / 2; ch.add(lm);
    const r = rnd(p.lado === 'w' ? 7 : 8); for (let i = 0; i < 11; i++) { const th = .25 + r() * .95, ph = r() * 6.28, R = .25, n = new T.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th) * .74, Math.sin(th) * Math.sin(ph)), s = .022 + r() * .022;
      const m = msh(esf('pinta', 1, 16, 10), MAT.pinta(p)); m.scale.set(s, s * .35, s); m.position.copy(n.clone().multiplyScalar(R * 1.0)); m.lookAt(n.clone().multiplyScalar(2)); m.rotateX(Math.PI / 2); ch.add(m); }
    ch.position.y = y + .3; g.add(ch); g.userData.balanca = [ch];
    const fi = G(msh(lathe('filhoteH', [[0, 0], [.03, 0], [.025, .08], [0, .08]], 16), MAT.haste(p)), (() => { const c = msh(esf('filhoteC', .05, 20, 12, 0, Math.PI * 2, 0, Math.PI * .55), MAT.cogu(p), 0, .075, 0); c.scale.y = .8; return c; })()); fi.position.set(.2, y - .005, .13); fi.rotation.z = -.25; g.add(fi);
    return g; },
  /* Torre: toco oco com porta, janelinha acesa, musgo e hera */
  R(p) { const g = base(p, 2), y = TOPO, H = .6;
    let tr = GC.toco; if (!tr) { tr = new T.CylinderGeometry(.25, .3, H, 48, 12, true); const ps = tr.attributes.position, v = new T.Vector3(); for (let i = 0; i < ps.count; i++) { v.fromBufferAttribute(ps, i); const a = Math.atan2(v.z, v.x), k = 1 + Math.sin(a * 9 + v.y * 6) * .025 + Math.sin(a * 23) * .012 + (v.y < -H / 2 + .08 ? .06 * (1 - (v.y + H / 2) / .08) * (1 + Math.sin(a * 5)) : 0); ps.setX(i, v.x * k); ps.setZ(i, v.z * k); } tr.computeVertexNormals(); GC.toco = tr; }
    g.add(msh(tr, MAT.casca(p), 0, y + H / 2, 0));
    const dentro = msh(GC.tocoD || (GC.tocoD = new T.CylinderGeometry(.215, .215, .05, 40, 1, true)), mt('dentro', () => std({ color: 0x1a120c, roughness: 1, side: T.BackSide })), 0, y + H - .02, 0); g.add(dentro);
    const an = msh(GC.anelTopo || (GC.anelTopo = new T.RingGeometry(.2, .26, 48)), MAT.aneis(p), 0, y + H + .001, 0); an.rotation.x = -Math.PI / 2; g.add(an);
    const fundo = msh(GC.fundoT || (GC.fundoT = new T.CircleGeometry(.21, 40)), MAT.aneis(p), 0, y + H - .04, 0); fundo.rotation.x = -Math.PI / 2; g.add(fundo);
    const mer = GC.merlao || (GC.merlao = irregular(new T.BoxGeometry(.13, .13, .085, 3, 3, 2), .06, 5, 9)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .26, m = msh(mer, MAT.cascaR(p), Math.cos(a) * .235, y + H + .055, Math.sin(a) * .235); m.rotation.y = -a + Math.PI / 2; m.scale.y = .85 + (i % 3) * .12; g.add(m); }
    const sh = new T.Shape(); sh.moveTo(-.075, 0); sh.lineTo(-.075, .13); sh.absarc(0, .13, .075, Math.PI, 0, true); sh.lineTo(.075, 0); sh.lineTo(-.075, 0);
    const pt = msh(GC.porta || (GC.porta = new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 3, curveSegments: 20 })), MAT.porta(), 0, y, .272); g.add(pt);
    const mol = msh(GC.moldura || (GC.moldura = new T.TorusGeometry(.083, .013, 8, 32, Math.PI)), MAT.cascaR(p), 0, y + .13, .3); g.add(mol);
    const mac = msh(esf('macaneta', .012, 12, 8), MAT.acento(p), .04, y + .09, .31); g.add(mac);
    const jn = msh(GC.janela || (GC.janela = new T.CircleGeometry(.04, 24)), MAT.janela(p), 0, y + .4, .262); g.add(jn);
    const jm = msh(GC.janM || (GC.janM = new T.TorusGeometry(.045, .01, 8, 28)), MAT.cascaR(p), 0, y + .4, .263); g.add(jm);
    [[-1, 0], [1, 0]].forEach(([s]) => { const b = msh(GC.janC || (GC.janC = new T.BoxGeometry(.09, .008, .012)), MAT.cascaR(p), 0, y + .4, .268); b.rotation.z = s > 0 ? 0 : Math.PI / 2; g.add(b); });
    const r = rnd(p.lado === 'w' ? 12 : 13), mus = MAT.musgo(); for (let i = 0; i < 9; i++) { const a = r() * 6.28, hy = r() < .5 ? H + .02 : r() * H * .6, rad = .27 + (hy > H ? -.03 : .01), m = msh(GC['musgo' + (i % 3)] || (GC['musgo' + (i % 3)] = irregular(new T.IcosahedronGeometry(.05 + (i % 3) * .015, 2), .3, i)), mus, Math.cos(a) * rad, y + hy, Math.sin(a) * rad); m.scale.set(1.3, .6, 1.3); g.add(m); }
    const hera = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = -1.2 + t * 3.6; hera.push([Math.cos(a) * .3, y + .02 + t * H * .95, Math.sin(a) * .3]); } g.add(tubo(hera, .007, MAT.caule(p), 40));
    const fl = MAT.folha(p); hera.forEach((h, i) => { if (i % 1 === 0 && i > 0) { const m = msh(folhaGeo(.07, .055, .2, .1), fl, h[0] * 1.04, h[1], h[2] * 1.04); m.lookAt(h[0] * 3, h[1] + .1, h[2] * 3); m.rotateZ((i % 2 ? 1 : -1) * .9); g.add(m); } });
    [[.0, .3], [1.6, .35], [3.3, .32], [4.7, .3]].forEach(([a, l]) => { const rt = msh(GC.raiz || (GC.raiz = new T.ConeGeometry(.06, .2, 10)), MAT.cascaR(p), Math.cos(a) * .3, y + .04, Math.sin(a) * .3); rt.rotation.z = Math.cos(a) * 1.1; rt.rotation.x = -Math.sin(a) * 1.1; g.add(rt); });
    return g; },
  /* Cavalo: raposa (claras) e lobo da noite (escuras), com pelo, focinho e olhos brilhantes */
  N(p) { const g = base(p, 3), y = TOPO, pelo = MAT.pelo(p), cla = MAT.peloC(p);
    g.add(msh(lathe('pescoco', [[0, 0], [.24, 0], [.235, .05], [.2, .14], [.165, .25], [.15, .33], [.14, .38], [0, .4]], 48), pelo, 0, y, 0));
    const peito = msh(esf('peito', .14, 32, 20), cla, 0, y + .2, .09); peito.scale.set(1, 1.25, .75); g.add(peito);
    for (let i = 0; i < 5; i++) { const m = msh(GC.tufoP || (GC.tufoP = new T.ConeGeometry(.04, .11, 10)), cla, (i - 2) * .045, y + .08 + Math.abs(i - 2) * .02, .17); m.rotation.x = Math.PI * .85; g.add(m); }
    const cab = G(), cr = msh(esf('cranio', .16, 40, 28), pelo); cr.scale.set(1, .92, 1.05); cab.add(cr);
    const foc = msh(esf('focinho', .1, 32, 20), pelo, 0, -.035, .15); foc.scale.set(.78, .62, 1.55); cab.add(foc);
    const foc2 = msh(esf('focinhoB', .09, 28, 16), cla, 0, -.065, .15); foc2.scale.set(.75, .45, 1.45); cab.add(foc2);
    cab.add(msh(esf('nariz', .028, 20, 14), MAT.escuro(), 0, -.025, .3));
    [-1, 1].forEach(s => { const o = msh(esf('olho', .03, 20, 14), MAT.olho(p), s * .075, .035, .125); o.scale.z = .6; cab.add(o); cab.add(msh(esf('brilhoOlho', .008, 8, 6), MAT.brilho(), s * .07, .045, .145));
      const ol = G(); const e = msh(GC.orelha || (GC.orelha = new T.ConeGeometry(.07, .18, 24)), pelo); ol.add(e); const ei = msh(GC.orelhaI || (GC.orelhaI = new T.ConeGeometry(.045, .13, 20)), MAT.orelhaD(), 0, -.01, .022); ol.add(ei); const ep = msh(GC.orelhaP || (GC.orelhaP = new T.ConeGeometry(.024, .06, 12)), MAT.escuro(), 0, .075, 0); ol.add(ep);
      ol.position.set(s * .09, .17, -.02); ol.rotation.set(-.15, 0, -s * .32); cab.add(ol);
      const bo = msh(GC.bochecha || (GC.bochecha = new T.ConeGeometry(.05, .13, 12)), cla, s * .14, -.07, .03); bo.rotation.z = s * Math.PI * .58; bo.rotation.y = s * .3; cab.add(bo);
      const so = msh(esf('sobr', .02, 12, 8), cla, s * .06, .085, .12); so.scale.set(1.6, .6, .8); cab.add(so); });
    cab.position.set(0, y + .55, .02); cab.rotation.x = .12; g.add(cab); g.userData.cabeca = cab; return g; },
  /* Bispo: tulipa alta de pétalas fechadas, folhas curvas e gota de orvalho */
  B(p) { const g = base(p, 4), y = TOPO, h = .72;
    g.add(tubo([[0, y, 0], [.02, y + h * .35, .01], [-.01, y + h * .7, 0], [0, y + h, 0]], .026, MAT.caule(p), 30));
    [[0, 1], [2.6, .85]].forEach(([a, s]) => { const f = msh(folhaGeo(.5 * s, .14 * s, .16, .25), MAT.folha(p), 0, y, 0); f.rotation.set(-.35, a, 0); g.add(f); });
    const bot = G(), mp = MAT.petala(p); for (let i = 0; i < 6; i++) { const ext = i < 3, a = i / 3 * Math.PI * 2 + (ext ? 0 : Math.PI / 3), m = msh(petalaGeo(.3, .2, .5), mp); m.position.set(Math.sin(a) * (ext ? .035 : .02), 0, Math.cos(a) * (ext ? .035 : .02)); m.rotation.set(0, a, 0); m.rotateX(ext ? -.08 : -.02); m.scale.setScalar(ext ? 1 : .94); bot.add(m); }
    const sp = msh(GC.sepala || (GC.sepala = new T.SphereGeometry(.06, 20, 12, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5)), MAT.caule(p), 0, .03, 0); bot.add(sp);
    bot.position.y = y + h - .02; g.add(bot); g.userData.balanca = [bot];
    const gota = msh(esf('gota', .022, 20, 14), MAT.orvalho(), .11, y + .3, .08); gota.scale.y = .8; g.add(gota);
    const gt2 = msh(esf('gota2', .012, 14, 10), MAT.orvalho(), .02, y + h + .2, .07); g.add(gt2);
    return g; },
  /* Rainha: rosa aberta em camadas sobre caule com espinhos, folhas e uma coroinha de pétalas douradas */
  Q(p) { const g = base(p, 5), y = TOPO, h = .78;
    g.add(tubo([[0, y, 0], [-.025, y + h * .3, .01], [.02, y + h * .65, -.01], [0, y + h, 0]], .025, MAT.caule(p), 30));
    for (let i = 0; i < 5; i++) { const t = .15 + i * .13, a = i * 2.3, e = msh(GC.espinho || (GC.espinho = new T.ConeGeometry(.012, .045, 8)), MAT.caule(p), Math.cos(a) * .025, y + h * t, Math.sin(a) * .025); e.rotation.z = Math.cos(a) * -1.3; e.rotation.x = Math.sin(a) * 1.3; g.add(e); }
    [[.25, .4], [.45, 3.4]].forEach(([t, a]) => { const ram = G(); [[0, 0, 1], [-.5, .05, .7], [.5, .05, .7]].forEach(([r, o, s]) => { const f = msh(folhaGeo(.16 * s, .1 * s, .1, .1), MAT.folha(p)); f.rotation.set(-1 + Math.abs(r) * .2, 0, r); f.position.y = o; ram.add(f); }); ram.position.set(0, y + h * t, 0); ram.rotation.y = a; ram.rotateX(.4); g.add(ram); });
    const flor = G(), mr = MAT.rosa(p); flor.add(msh(esf('miolo', .05, 24, 16), mr, 0, .07, 0));
    const camadas = [[3, .12, .09, .42, .008], [4, .14, .11, .3, .022], [5, .16, .13, .16, .036], [5, .18, .15, .02, .05], [6, .19, .16, -.16, .064], [7, .19, .17, -.38, .078]];
    camadas.forEach(([n, l, w, abre, r0], c) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + c * .7, m = msh(petalaGeo(l, w, .7, true), mr); m.position.set(Math.sin(a) * r0, 0, Math.cos(a) * r0); m.rotation.set(0, a, 0); m.rotateX(-abre); m.position.y = -c * .014; flor.add(m); } });
    const sp = msh(GC.sepalaR || (GC.sepalaR = new T.SphereGeometry(.07, 20, 12, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5)), MAT.caule(p), 0, .02, 0); flor.add(sp);
    const coroa = G(), ac = MAT.acento(p); const ar = msh(GC.coroaQ || (GC.coroaQ = new T.TorusGeometry(.09, .009, 8, 48)), ac); ar.rotation.x = Math.PI / 2; coroa.add(ar);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, pt = msh(GC.pontaQ || (GC.pontaQ = new T.ConeGeometry(.014, .07, 8)), ac, Math.cos(a) * .09, .035, Math.sin(a) * .09); coroa.add(pt); coroa.add(msh(esf('perola', .012, 12, 8), MAT.joia(p), Math.cos(a) * .09, .075, Math.sin(a) * .09)); }
    coroa.position.y = .16; coroa.scale.setScalar(.8); flor.add(coroa);
    flor.position.y = y + h; g.add(flor); g.userData.balanca = [flor]; return g; },
  /* Rei: carvalho com raízes, copa cheia, frutinhas e coroa de ouro com joias */
  K(p) { const g = base(p, 6), y = TOPO;
    g.add(msh(lathe('troncoRei', [[.15, 0], [.11, .06], [.085, .2], [.075, .38], [.08, .5], [.1, .56], [0, .58]], 40), MAT.casca(p), 0, y, 0));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, rt = tubo([[0, y + .12, 0], [Math.cos(a) * .12, y + .05, Math.sin(a) * .12], [Math.cos(a) * .25, y + .005, Math.sin(a) * .25]], .03 - i % 2 * .008, MAT.cascaR(p), 12); g.add(rt); }
    [[.8, .35], [3.9, .42]].forEach(([a, hh]) => g.add(tubo([[0, y + hh, 0], [Math.cos(a) * .12, y + hh + .08, Math.sin(a) * .12], [Math.cos(a) * .2, y + hh + .2, Math.sin(a) * .2]], .018, MAT.cascaR(p), 10)));
    const copa = G(), mc = MAT.copa(p), r = rnd(p.lado === 'w' ? 21 : 22);
    [[0, .72, 0, .23], [.17, .64, .05, .16], [-.16, .66, -.03, .17], [.04, .63, .17, .15], [-.05, .65, -.17, .16], [.08, .86, -.04, .15], [-.09, .84, .07, .14]].forEach(([x, yy, z, s], i) => { const m = msh(GC['copa' + i] || (GC['copa' + i] = irregular(new T.IcosahedronGeometry(1, 4), .1, 30 + i, 3.2)), mc, x, y + yy - .1, z); m.scale.setScalar(s); copa.add(m); });
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, th = .3 + r() * 1.1, n = new T.Vector3(Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a)); copa.add(msh(esf('fruta', .024, 16, 12), MAT.fruta(p), n.x * .27, y + .64 + n.y * .2, n.z * .27)); }
    g.add(copa); g.userData.balanca = [copa];
    const coroa = G(), ac = MAT.acento(p); const ban = msh(GC.coroaK || (GC.coroaK = new T.CylinderGeometry(.11, .1, .06, 40, 1, true)), mt('acD' + p.lado, () => fis({ color: p.acento, metalness: 1, roughness: .26, side: T.DoubleSide }))); coroa.add(ban);
    const ar2 = msh(GC.coroaKA || (GC.coroaKA = new T.TorusGeometry(.104, .01, 8, 48)), ac, 0, -.03, 0); ar2.rotation.x = Math.PI / 2; coroa.add(ar2);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, pt = msh(GC.pontaK || (GC.pontaK = new T.ConeGeometry(.028, .1, 4)), ac, Math.cos(a) * .1, .075, Math.sin(a) * .1); pt.rotation.y = -a; coroa.add(pt); coroa.add(msh(esf('bola', .016, 12, 10), ac, Math.cos(a) * .1, .13, Math.sin(a) * .1)); const jo = msh(esf('joiaK', .02, 16, 12), MAT.joia(p), Math.cos(a + .63) * .108, 0, Math.sin(a + .63) * .108); jo.scale.z = .6; jo.lookAt(Math.cos(a + .63), 0, Math.sin(a + .63)); coroa.add(jo); }
    coroa.add(msh(esf('cruzK', .025, 16, 12), MAT.joia(p), 0, .09, 0));
    coroa.position.y = y + .93; coroa.rotation.z = .06; g.add(coroa); g.userData.coroa = coroa; return g; },
};
/* ---------- Peças clássicas: madeira de bordo (claras) e ébano (escuras), envernizadas ---------- */
const MC_ = { w: { mad: 0xe9cf9f, veio: 0xb88a52 }, b: { mad: 0x3a2418, veio: 0x140a05 } };
const matC = lado => mt('clas' + lado, () => { const c = MC_[lado], t = tex('clas' + lado, 512, T_MADEIRA(c.mad, c.veio), [1, 2]); return fis({ map: t, bumpMap: t, bumpScale: .5, roughness: .38, clearcoat: .9, clearcoatRoughness: .18 }); });
const feltroC = () => mt('feltroC', () => std({ color: 0x1f5a34, roughness: 1 }));
/* Peças clássicas torneadas: perfis suavizados (curva passando pelos pontos), 96 gomos, coroas e cruz com bordas arredondadas. */
const liso = (pts, n = 7) => { const c = new T.CatmullRomCurve3(pts.map(([r, y]) => new T.Vector3(r, y, 0)), false, 'centripetal', .5); return c.getPoints(Math.max(24, pts.length * n)).map(v => [Math.max(0, v.x), v.y]); };
const torno = (k, pts) => GC[k] || (GC[k] = (() => { const g = new T.LatheGeometry(liso(pts).map(([r, y]) => new T.Vector2(r, y)), 96); g.computeVertexNormals(); return g; })());
const BASE2 = [[0, 0], [.36, 0], [.384, .01], [.392, .035], [.388, .065], [.37, .082], [.358, .092], [.364, .106], [.368, .118], [.352, .134], [.31, .152], [.27, .166], [.24, .184], [.225, .205]];
function baseC(lado, corpo) { const g = G(), m = matC(lado);
  g.add(msh(torno('c2' + corpo.k, BASE2.concat(corpo.p)), m)); const f = msh(GC.feltroC || (GC.feltroC = new T.CircleGeometry(.37, 48)), feltroC(), 0, .002, 0); f.rotation.x = Math.PI / 2; g.add(f); return g; }
const anelC = (k, r, y, esp, m) => { const a = msh(GC['anel' + k] || (GC['anel' + k] = new T.TorusGeometry(r, esp, 16, 96)), m, 0, y, 0); a.rotation.x = Math.PI / 2; return a; };
function setor(r0, r1, a0, a1, alt) { const sh = new T.Shape(); sh.absarc(0, 0, r1, a0, a1, false); sh.absarc(0, 0, r0, a1, a0, true); sh.closePath();
  const g = new T.ExtrudeGeometry(sh, { depth: alt, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 4, curveSegments: 16 }); g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; }
function cruzGeo() { const sh = new T.Shape(), a = .034, b = .1, h = .13; sh.moveTo(-a, -h); sh.lineTo(a, -h); sh.lineTo(a, .02); sh.lineTo(b, .02); sh.lineTo(b, .085); sh.lineTo(a, .085); sh.lineTo(a, h); sh.lineTo(-a, h); sh.lineTo(-a, .085); sh.lineTo(-b, .085); sh.lineTo(-b, .02); sh.lineTo(-a, .02); sh.closePath();
  const g = new T.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelThickness: .016, bevelSize: .014, bevelSegments: 5, curveSegments: 8 }); g.translate(0, 0, -.025); g.computeVertexNormals(); return g; }
const CLASSICO = {
  P(l) { const m = matC(l), g = baseC(l, { k: 'P', p: [[.215, .225], [.2, .25], [.17, .3], [.14, .36], [.122, .42], [.115, .462], [.15, .478], [.178, .494], [.18, .512], [.165, .528], [.12, .545], [.085, .56], [.07, .575]] });
    g.add(msh(esf('cabP2', .148, 48, 32), m, 0, .695, 0)); g.add(anelC('P', .118, .468, .012, m)); return g; },
  R(l) { const m = matC(l), g = baseC(l, { k: 'R', p: [[.245, .225], [.255, .24], [.24, .262], [.212, .31], [.196, .4], [.19, .52], [.194, .58], [.21, .61], [.236, .636], [.262, .656], [.266, .676], [.255, .69], [.25, .705], [.25, .86], [.236, .875], [.17, .875], [.16, .86], [0, .86]] });
    const ger = GC.merC2 || (GC.merC2 = setor(.162, .243, -.33, .33, .1)); for (let i = 0; i < 6; i++) { const b = msh(ger, m, 0, .87, 0); b.rotation.y = i / 6 * Math.PI * 2; g.add(b); }
    g.add(anelC('R1', .2, .6, .012, m)); g.add(anelC('R2', .252, .7, .01, m));
    const d = msh(GC.dentroC2 || (GC.dentroC2 = new T.CircleGeometry(.16, 48)), mt('dentroC', () => std({ color: 0x120a06, roughness: 1 })), 0, .866, 0); d.rotation.x = -Math.PI / 2; g.add(d); return g; },
  N(l) { const g = baseC(l, { k: 'N', p: [[.245, .225], [.235, .25], [.215, .28], [.17, .3], [0, .305]] }), m = matC(l);
    /* cavalo esculpido com formas arredondadas: peito, pescoço curvo, cabeça, focinho, orelhas e crina */
    const el = (k, r, sx, sy, sz, x, y, z, rz) => { const o = msh(esf(k, r, 40, 28), m, x, y, z); o.scale.set(sx, sy, sz); o.rotation.z = rz || 0; return o; };
    const cab = G(), pesc = msh(GC.pescN || (GC.pescN = new T.CapsuleGeometry(.135, .3, 12, 32)), m, -.03, .27, 0); pesc.rotation.z = .38; pesc.scale.set(1, 1, .82); cab.add(pesc);
    cab.add(el('peitoN2', .2, 1.05, .85, .9, 0, .08, 0)); cab.add(el('cabN', .15, 1.3, 1, .8, .1, .5, 0, -.55)); cab.add(el('focN', .1, 1.35, .95, .78, .27, .38, 0, -.75));
    cab.add(el('bochN', .11, 1, 1, .9, .03, .47, 0));
    const ol = mt('olhoC', () => fis({ color: 0x0a0604, roughness: .1, clearcoat: 1 }));
    [-1, 1].forEach(sd => { cab.add(msh(esf('olhoC3', .024, 18, 12), ol, .12, .55, sd * .105)); cab.add(msh(esf('nariz3', .017, 12, 8), ol, .36, .33, sd * .045));
      const or = msh(GC.orelha2 || (GC.orelha2 = new T.ConeGeometry(.04, .12, 20)), m, -.01, .7, sd * .055); or.rotation.z = .25; or.rotation.x = sd * -.2; cab.add(or); });
    const crina = GC.crina3 || (GC.crina3 = new T.SphereGeometry(.05, 20, 14)); for (let i = 0; i < 9; i++) { const t = i / 8, b = msh(crina, m, -.19 + t * .13 - Math.sin(t * Math.PI) * .03, .1 + t * .54, 0); b.scale.set(.8, 1.2, .62); b.rotation.z = .4; cab.add(b); }
    cab.position.y = .3; cab.rotation.y = Math.PI / 2; g.add(cab); g.userData.cabeca = cab; return g; },
  B(l) { const m = matC(l), g = baseC(l, { k: 'B', p: [[.22, .225], [.205, .25], [.17, .3], [.14, .4], [.118, .52], [.112, .6], [.15, .618], [.18, .634], [.182, .656], [.16, .672], [.11, .69], [.08, .7]] });
    g.add(msh(torno('mitra2', [[0, .66], [.07, .68], [.125, .72], [.162, .79], [.168, .86], [.15, .93], [.112, .99], [.06, 1.04], [.025, 1.065], [0, 1.07]]), m));
    g.add(anelC('B2', .158, .8, .009, m));
    g.add(anelC('B', .112, .61, .012, m)); g.add(msh(esf('pescB', .03, 16, 12), m, 0, 1.08, 0)); g.add(msh(esf('bolaB2', .05, 28, 20), m, 0, 1.125, 0)); return g; },
  Q(l) { const m = matC(l), g = baseC(l, { k: 'Q', p: [[.23, .225], [.215, .25], [.18, .31], [.15, .42], [.128, .58], [.12, .74], [.16, .762], [.198, .782], [.2, .806], [.17, .826], [.135, .842], [.15, .9], [.18, .96], [.215, 1.02], [.235, 1.06], [.226, 1.075], [.19, 1.065], [.12, 1.06], [0, 1.06]] });
    const ponta = GC.pontaQ2 || (GC.pontaQ2 = new T.SphereGeometry(.034, 20, 14)); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.add(msh(ponta, m, Math.cos(a) * .212, 1.09, Math.sin(a) * .212)); }
    g.add(anelC('Q', .122, .76, .012, m)); g.add(msh(torno('topoQ', [[0, 1.05], [.08, 1.06], [.1, 1.09], [.07, 1.12], [.035, 1.135], [0, 1.14]]), m)); g.add(msh(esf('bolaQ2', .055, 28, 20), m, 0, 1.185, 0)); return g; },
  K(l) { const m = matC(l), g = baseC(l, { k: 'K', p: [[.24, .225], [.225, .25], [.19, .31], [.158, .44], [.135, .62], [.128, .84], [.17, .862], [.208, .884], [.21, .91], [.178, .93], [.145, .945], [.16, 1.0], [.19, 1.07], [.21, 1.13], [.214, 1.16], [.19, 1.175], [.12, 1.19], [.06, 1.205], [0, 1.21]] });
    g.add(anelC('K', .13, .862, .012, m)); g.add(msh(torno('topoK', [[0, 1.2], [.05, 1.205], [.06, 1.225], [.04, 1.24], [0, 1.245]]), m)); g.add(msh(GC.cruz2 || (GC.cruz2 = cruzGeo()), m, 0, 1.36, 0)); return g; },
};
const PROTO = {};
function peca(code) { const k = ESTILO + code; if (!PROTO[k]) { const pz = ESTILO === 'jardim' ? PECAS[code[1]](PAL(code[0])) : CLASSICO[code[1]](code[0]); somb(pz); const u = pz.userData; pz.userData = { bi: (u.balanca || []).map(o => pz.children.indexOf(o)), ci: u.cabeca ? pz.children.indexOf(u.cabeca) : -1 }; PROTO[k] = pz; }
  const orig = PROTO[k], c = orig.clone(true), ud = orig.userData; c.userData = { code, bal: ud.bi.map(i => c.children[i]).filter(Boolean), cab: ud.ci >= 0 ? c.children[ud.ci] : null };
  c.scale.setScalar(ESC); c.userData.s = ESC; c.userData.estilo = ESTILO; c.rotation.y = (code[0] === 'w' ? 0 : Math.PI) + (ESTILO === 'jardim' && code[1] === 'N' ? Math.PI : 0); c.userData.fase = Math.random() * 6; return c; }

/* ---------- Tabuleiro: ilha com casas de grama e pedra, moldura de madeira com letras ---------- */
function tabuleiro() { const g = G(), r = rnd(77);
  const tCla = tex('pedra', 512, T_PEDRA(0xcdb995), [1, 1]), tEsc = tex('grama', 512, T_GRAMA(0x4f8c3a), [1, 1]);
  const mCla = std({ map: tCla, bumpMap: tCla, bumpScale: 2, roughness: .9 }), mEsc = std({ map: tEsc, bumpMap: tEsc, bumpScale: 3, roughness: 1 });
  const cg = new T.BoxGeometry(.96, .16, .96, 2, 1, 2);
  for (let i = 0; i < 64; i++) { const rr = i >> 3, c = i & 7, cl = (rr + c) % 2 === 0, m = msh(cg, cl ? mCla : mEsc, c - 3.5, -.08 + (cl ? 0 : -.01), rr - 3.5); m.castShadow = false; m.material = cl ? mCla : mEsc; const tx = m.material.map; g.add(m); }
  const lam = new T.ConeGeometry(.012, .09, 4); lam.translate(0, .045, 0); const esc = []; for (let i = 0; i < 64; i++) if (((i >> 3) + (i & 7)) % 2) esc.push(i);
  const nL = FRACO ? 14 : 30, im = new T.InstancedMesh(lam, std({ color: 0x6fae4c, roughness: .9 }), esc.length * nL), d = new T.Object3D(), cor = new T.Color(); let k = 0;
  esc.forEach(i => { for (let j = 0; j < nL; j++) { let x = (r() - .5) * .9, z = (r() - .5) * .9; if (Math.hypot(x, z) < .3) { x *= 1.8; z *= 1.8; if (Math.abs(x) > .45 || Math.abs(z) > .45) { x = Math.sign(x) * .44; } } d.position.set((i & 7) - 3.5 + x, 0, (i >> 3) - 3.5 + z); d.rotation.set((r() - .5) * .5, r() * 3, (r() - .5) * .5); d.scale.set(1, .6 + r() * .9, 1); d.updateMatrix(); im.setMatrixAt(k, d.matrix); im.setColorAt(k, cor.setHSL(.27 + r() * .06, .45, .32 + r() * .16)); k++; } });
  im.receiveShadow = true; g.add(im);
  const florG = new T.SphereGeometry(.022, 8, 6), fl = new T.InstancedMesh(florG, std({ color: 0xffffff, roughness: .6 }), 40); for (let j = 0; j < 40; j++) { const i = esc[Math.floor(r() * esc.length)]; d.position.set((i & 7) - 3.5 + (r() - .5) * .8, .03, (i >> 3) - 3.5 + (r() - .5) * .8); if (Math.hypot(d.position.x - ((i & 7) - 3.5), d.position.z - ((i >> 3) - 3.5)) < .32) d.position.x += .3; d.scale.set(1, .5, 1); d.rotation.set(0, 0, 0); d.updateMatrix(); fl.setMatrixAt(j, d.matrix); fl.setColorAt(j, cor.set([0xffffff, 0xfff1a8, 0xffc4dc, 0xc8b6ff][j % 4])); } g.add(fl);
  const mold = tela(1024, (x, n) => { T_MADEIRA(0x8a5a32, 0x4a2a12)(x, n); }), tMol = new T.CanvasTexture(mold); tMol.colorSpace = T.SRGBColorSpace; tMol.wrapS = tMol.wrapT = T.RepeatWrapping; tMol.repeat.set(4, .5);
  const mMol = std({ map: tMol, bumpMap: tMol, bumpScale: 1.5, roughness: .55 });
  [[0, 4.3, 9.2, .6], [0, -4.3, 9.2, .6], [4.3, 0, .6, 8], [-4.3, 0, .6, 8]].forEach(([x, z, w, dd]) => { const b = msh(new T.BoxGeometry(w, .3, dd, 4, 1, 4), mMol, x, -.08, z); g.add(b); });
  const letra = (txt) => { const c = tela(128, (x, n) => { x.clearRect(0, 0, n, n); x.font = '700 84px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,236,200,.92)'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 6; x.fillText(txt, n / 2, n / 2 + 4); }), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); };
  const pl = new T.PlaneGeometry(.34, .34);
  for (let c = 0; c < 8; c++) [4.3, -4.3].forEach(z => { const m = new T.Mesh(pl, letra('abcdefgh'[c])); m.rotation.x = -Math.PI / 2; m.position.set(c - 3.5, .075, z); if (z < 0) m.rotation.z = Math.PI; g.add(m); });
  for (let rr = 0; rr < 8; rr++) [4.3, -4.3].forEach(x => { const m = new T.Mesh(pl, letra(String(8 - rr))); m.rotation.x = -Math.PI / 2; m.position.set(x, .075, rr - 3.5); if (x < 0) m.rotation.z = Math.PI; g.add(m); });
  const terra = irregular(new T.CylinderGeometry(6.6, 4.6, 2.6, 64, 6), .035, 99, 1.4), tT = tex('terra', 512, T_CASCA(0x7a5236, 0x4a2e1a, 0xa07850), [6, 1.5]);
  const ilha = msh(terra, std({ map: tT, bumpMap: tT, bumpScale: 3, roughness: 1 }), 0, -1.55, 0); ilha.castShadow = false; g.add(ilha);
  const gramaT = tex('gramaI', 512, T_GRAMA(0x6aaa48), [8, 8]), topo = msh(irregular(new T.CylinderGeometry(6.65, 6.55, .28, 64, 1), .02, 98, 2), std({ map: gramaT, bumpMap: gramaT, bumpScale: 3, roughness: 1 }), 0, -.36, 0); topo.castShadow = false; g.add(topo);
  const pedraM = std({ map: tex('pedraI', 256, T_PEDRA(0x9a9488)), roughness: .95 }), cogM = fis({ color: 0xe8574a, roughness: .35, clearcoat: .6 }), hasM = std({ color: 0xf4ead6 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + r() * .2, d0 = 5.2 + r() * 1.1, x = Math.cos(a) * d0, z = Math.sin(a) * d0, tipo = i % 4;
    if (tipo === 0) { const m = msh(irregular(new T.IcosahedronGeometry(.25 + r() * .25, 2), .2, i), pedraM, x, -.2, z); m.scale.y = .6; g.add(m); }
    else if (tipo === 1) { const m = G(msh(new T.CylinderGeometry(.05, .07, .25, 12), hasM, 0, .12, 0), (() => { const c = msh(new T.SphereGeometry(.16, 20, 12, 0, 6.3, 0, 1.6), cogM, 0, .24, 0); c.scale.y = .7; return c; })()); m.position.set(x, -.22, z); m.scale.setScalar(.8 + r() * .6); somb(m); g.add(m); }
    else { const m = msh(irregular(new T.IcosahedronGeometry(.35 + r() * .3, 2), .25, i + 50), std({ map: tex('copaI', 256, T_COPA(0x4f9a3c, tipo === 2 ? 0xfff0a0 : 0xffb6d0), [1, 1]), roughness: .9 }), x, -.15, z); m.scale.y = .7; g.add(m); } }
  return g; }

function tabuleiroC() { const g = G();
  const tCla = tex('casaC', 512, T_MADEIRA(0xe8cf9f, 0xc9a46e), [1, 1]), tEsc = tex('casaE', 512, T_MADEIRA(0x7a4a2a, 0x4a2a14), [1, 1]);
  const mCla = fis({ map: tCla, roughness: .35, clearcoat: .7, clearcoatRoughness: .2 }), mEsc = fis({ map: tEsc, roughness: .35, clearcoat: .7, clearcoatRoughness: .2 }), cg = new T.BoxGeometry(1, .12, 1);
  for (let i = 0; i < 64; i++) { const rr = i >> 3, c = i & 7, m = msh(cg, (rr + c) % 2 === 0 ? mCla : mEsc, c - 3.5, -.06, rr - 3.5); m.castShadow = false; g.add(m); }
  const tMol = tex('moldC', 1024, T_MADEIRA(0x5a3218, 0x2a1408), [4, .5]), mMol = fis({ map: tMol, bumpMap: tMol, bumpScale: 1, roughness: .4, clearcoat: .8 });
  [[0, 4.35, 9.4, .7], [0, -4.35, 9.4, .7], [4.35, 0, .7, 8], [-4.35, 0, .7, 8]].forEach(([x, z, w, d]) => g.add(msh(new T.BoxGeometry(w, .26, d), mMol, x, -.1, z)));
  const filete = fis({ color: 0xd4a843, metalness: 1, roughness: .3 }); [[0, 4.02, 8.06, .04], [0, -4.02, 8.06, .04], [4.02, 0, .04, 8.06], [-4.02, 0, .04, 8.06]].forEach(([x, z, w, d]) => g.add(msh(new T.BoxGeometry(w, .03, d), filete, x, .035, z)));
  const letra = (txt) => { const c = tela(128, (x, n) => { x.clearRect(0, 0, n, n); x.font = '700 80px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(236,200,120,.95)'; x.fillText(txt, n / 2, n / 2 + 4); }), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); };
  const pl = new T.PlaneGeometry(.32, .32);
  for (let c = 0; c < 8; c++) [4.35, -4.35].forEach(z => { const m = new T.Mesh(pl, letra('abcdefgh'[c])); m.rotation.x = -Math.PI / 2; m.position.set(c - 3.5, .035, z); if (z < 0) m.rotation.z = Math.PI; g.add(m); });
  for (let rr = 0; rr < 8; rr++) [4.35, -4.35].forEach(x => { const m = new T.Mesh(pl, letra(String(8 - rr))); m.rotation.x = -Math.PI / 2; m.position.set(x, .035, rr - 3.5); if (x < 0) m.rotation.z = Math.PI; g.add(m); });
  const mesa = msh(new T.CylinderGeometry(9, 9, .3, 64), std({ map: tex('mesaC', 512, T_MADEIRA(0x3a2a20, 0x24180f), [3, 3]), roughness: .6 }), 0, -.38, 0); mesa.castShadow = false; g.add(mesa); return g; }
function fundoC() { const c = tela(512, (x, n) => { const g = x.createRadialGradient(n / 2, n * .35, 10, n / 2, n * .5, n * .75); g.addColorStop(0, '#6a5444'); g.addColorStop(1, '#1c1612'); x.fillStyle = g; x.fillRect(0, 0, n, n); }), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
/* ---------- Céu, luz, vaga-lumes ---------- */
function ceu() { const c = tela(512, (x, n) => { const g = x.createLinearGradient(0, 0, 0, n); g.addColorStop(0, '#7fb6e8'); g.addColorStop(.55, '#c9e4f2'); g.addColorStop(.8, '#f6e2c4'); g.addColorStop(1, '#f2c9a8'); x.fillStyle = g; x.fillRect(0, 0, n, n); const r = rnd(3); for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,255,255,.55)'; const cx = r() * n, cy = n * (.15 + r() * .45); for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(cx + (k - 3) * 14, cy + Math.sin(k) * 5, 26, 12, 0, 0, 7); x.fill(); } } }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function ambiente(rend) { const pm = new T.PMREMGenerator(rend), sc = new T.Scene(), s = new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.MeshBasicMaterial({ map: ceu(), side: T.BackSide })); sc.add(s); const l = new T.Mesh(new T.PlaneGeometry(6, 3), new T.MeshBasicMaterial({ color: 0xfff4dc })); l.position.set(4, 6, 3); l.lookAt(0, 0, 0); sc.add(l); const env = pm.fromScene(sc, .02).texture; pm.dispose(); return env; }

/* ---------- Destaques das casas ---------- */
const HL = { grupo: null, sel: null, pontos: [], aneis: [], ult: [], xq: null, dica: [] };
function destaques() { const g = G(); HL.grupo = g; const add = (geo, cor, op, y) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.visible = false; g.add(m); return m; };
  const luzT = tex('luzSel', 128, T_LUZ('rgba(255,230,120,1)'), [1, 1], false), luzX = tex('luzXq', 128, T_LUZ('rgba(255,70,70,1)'), [1, 1], false);
  HL.sel = add(new T.RingGeometry(.36, .46, 48), 0xffe066, .95, .012); HL.selLuz = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), new T.MeshBasicMaterial({ map: luzT, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); HL.selLuz.rotation.x = -Math.PI / 2; HL.selLuz.position.y = .01; HL.selLuz.visible = false; g.add(HL.selLuz);
  for (let i = 0; i < 28; i++) { HL.pontos.push(add(new T.CircleGeometry(.11, 24), 0xbaffc8, .75, .014)); HL.aneis.push(add(new T.RingGeometry(.38, .47, 40), 0xff7a6a, .85, .013)); }
  for (let i = 0; i < 2; i++) HL.ult.push(add(new T.PlaneGeometry(.94, .94), 0xffd84a, .22, .009));
  for (let i = 0; i < 2; i++) HL.dica.push(add(new T.RingGeometry(.3, .46, 40), 0x6ad8ff, .9, .015));
  HL.xq = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: luzX, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); HL.xq.rotation.x = -Math.PI / 2; HL.xq.position.y = .016; HL.xq.visible = false; g.add(HL.xq);
  return g; }
const pos = i => [(i & 7) - 3.5, (i >> 3) - 3.5];
function poeDestaques(e) { SEL = e.sel >= 0 ? e.sel : -1; const xqAnt = XQ; XQ = e.xeque >= 0 ? e.xeque : -1; if (XQ >= 0 && XQ !== xqAnt && BOARD) { const [qx, qz] = pos(XQ); [0, 220, 440].forEach(d => onda(qx, qz, 0xff4a4a, d, 2.4)); } const em = (m, i) => { const [x, z] = pos(i); m.position.x = x; m.position.z = z; m.visible = true; };
  [HL.sel, HL.selLuz, HL.xq, ...HL.pontos, ...HL.aneis, ...HL.ult, ...HL.dica].forEach(m => { m.visible = false; });
  if (e.sel >= 0) { em(HL.sel, e.sel); em(HL.selLuz, e.sel); }
  (e.alvos || []).forEach(([i, come], k) => { if (k < 28) em(come ? HL.aneis[k] : HL.pontos[k], i); });
  (e.ult || []).forEach((i, k) => em(HL.ult[k], i)); if (e.xeque >= 0) em(HL.xq, e.xeque);
  if (e.dica) { em(HL.dica[0], e.dica.de); em(HL.dica[1], e.dica.para); } }

/* ---------- Peças no tabuleiro ---------- */
let PC = {}, ANIMS = [], PETALAS = [], ESPERA = null, ATE = 0, VAGA = null;
function reconcilia(b, novo) { const fica = {}; for (let i = 0; i < 64; i++) { const o = PC[i]; if (o && o.userData.code === b[i]) { fica[i] = o; delete PC[i]; } }
  Object.values(PC).forEach(o => BOARD.remove(o));
  for (let i = 0; i < 64; i++) if (b[i] && !fica[i]) { const o = peca(b[i]), [x, z] = pos(i); o.position.set(x, 0, z); if (novo) { o.scale.setScalar(.01); ANIMS.push({ o, t0: performance.now(), d: 380, f: t => o.scale.setScalar(ESC * (.01 + Math.sin(Math.min(1, t) * Math.PI * .5) * .99 * (1 + Math.sin(t * Math.PI) * .12))) }); } BOARD.add(o); fica[i] = o; }
  PC = fica; }
function cavacos(x, z, cor) { const geo = GC.cavaco || (GC.cavaco = new T.BoxGeometry(.06, .025, .03)), m0 = std({ color: cor, roughness: .5, transparent: true }); for (let i = 0; i < 16; i++) { const m = new T.Mesh(geo, m0.clone()), a = Math.random() * 6.28, v = 1.4 + Math.random() * 2; m.position.set(x, .35, z); m.userData = { vx: Math.cos(a) * v, vy: 2.4 + Math.random() * 2.6, vz: Math.sin(a) * v, rx: Math.random() * 12, rz: Math.random() * 12, vida: 1 + Math.random() * .5 }; BOARD.add(m); PETALAS.push(m); } }
function poeira(x, z) { const m = new T.Mesh(GC.anelP || (GC.anelP = new T.RingGeometry(.25, .34, 32)), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .02, z); BOARD.add(m); const t0 = performance.now(); ANIMS.push({ t0, d: 420, f: u => { m.scale.setScalar(1 + u * 1.4); m.material.opacity = .5 * (1 - u); if (u >= 1) BOARD.remove(m); } }); }
function petalas(x, z, cores) { const geo = GC.petalaFx || (GC.petalaFx = petalaGeo(.08, .06, .4)); for (let i = 0; i < 22; i++) { const m = new T.Mesh(geo, std({ color: cores[i % cores.length], side: T.DoubleSide, roughness: .6, transparent: true })), a = Math.random() * 6.28, v = 1.2 + Math.random() * 1.8;
  m.position.set(x, .4, z); m.userData = { vx: Math.cos(a) * v, vy: 2.2 + Math.random() * 2.4, vz: Math.sin(a) * v, rx: Math.random() * 8, rz: Math.random() * 8, vida: 1.4 + Math.random() * .6 }; BOARD.add(m); PETALAS.push(m); } }

/* Efeitos extras: rastro de brilho, clarão na captura, pilar de luz na promoção, onda no xeque e confete no fim. */
function brilho(x, y, z, cor) { const m = new T.Mesh(GC.brilho || (GC.brilho = new T.SphereGeometry(.035, 8, 6)), new T.MeshBasicMaterial({ color: cor || 0xffe39a, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x + (Math.random() - .5) * .14, y + (Math.random() - .5) * .14, z + (Math.random() - .5) * .14); BOARD.add(m); const t0 = performance.now(), s0 = .7 + Math.random() * .7;
  ANIMS.push({ t0, d: 420 + Math.random() * 200, f: u => { m.material.opacity = (1 - u) * .9; m.scale.setScalar(s0 * (1 - u * .6)); m.position.y += .004; if (u >= 1) { BOARD.remove(m); m.material.dispose(); } } }); }
function clarao(x, z, cor, forca) { const l = new T.PointLight(cor, 0, 4, 2); l.position.set(x, .7, z); BOARD.add(l); const t0 = performance.now(); ANIMS.push({ t0, d: 480, f: u => { l.intensity = (forca || 6) * Math.pow(1 - u, 2); if (u >= 1) BOARD.remove(l); } }); }
function onda(x, z, cor, atraso, max) { const m = new T.Mesh(GC.onda || (GC.onda = new T.RingGeometry(.36, .44, 48)), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.set(x, .03, z); BOARD.add(m); const t0 = performance.now() + (atraso || 0);
  ANIMS.push({ t0, d: 700, f: u => { m.scale.setScalar(1 + u * (max || 2.2)); m.material.opacity = .85 * (1 - u); if (u >= 1) { BOARD.remove(m); m.material.dispose(); } } }); }
function pilar(x, z) { const m = new T.Mesh(new T.CylinderGeometry(.42, .5, 3.2, 32, 1, true), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x, 1.6, z); BOARD.add(m); const t0 = performance.now();
  ANIMS.push({ t0, d: 1100, f: u => { m.material.opacity = Math.sin(u * Math.PI) * .55; m.scale.set(1 - u * .4, .3 + u * .9, 1 - u * .4); m.position.y = (.3 + u * .9) * 1.6; if (Math.random() < .5) brilho(x, Math.random() * 2.4, z, 0xfff1b8); if (u >= 1) { BOARD.remove(m); m.geometry.dispose(); m.material.dispose(); } } }); clarao(x, z, 0xffe08a, 9); onda(x, z, 0xffe08a, 0, 3); }
function confete(x, z) { const geo = GC.confete || (GC.confete = new T.PlaneGeometry(.07, .11)), cores = [0xfde047, 0xf472b6, 0x60a5fa, 0x4ade80, 0xffffff, 0xfb923c];
  for (let i = 0; i < 60; i++) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: cores[i % cores.length], side: T.DoubleSide, transparent: true })), a = Math.random() * 6.28, v = .8 + Math.random() * 2.4; m.position.set(x, .6, z); m.userData = { vx: Math.cos(a) * v, vy: 3 + Math.random() * 3.2, vz: Math.sin(a) * v, rx: Math.random() * 14, rz: Math.random() * 14, vida: 2 + Math.random() }; BOARD.add(m); PETALAS.push(m); } }
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function anima(A, b) { const o = PC[A.de]; if (!o) { reconcilia(b, true); return 0; } const [x0, z0] = pos(A.de), [x1, z1] = pos(A.para), dist = Math.hypot(x1 - x0, z1 - z0), cav = o.userData.code[1] === 'N', d = 380 + dist * 50, alt = cav ? 1.1 + dist * .1 : .3 + dist * .07, t0 = performance.now(), gira = cav ? (Math.random() < .5 ? 1 : -1) * Math.PI * 2 : 0, ry0 = o.rotation.y;
  const comida = A.capEm >= 0 ? PC[A.capEm] : null; if (comida) delete PC[A.capEm]; delete PC[A.de]; PC[A.para] = o; let caiu = false;
  ANIMS.push({ o, t0, d, f: t => { const e = ease(Math.min(1, t)); o.position.set(x0 + (x1 - x0) * e, Math.sin(Math.min(1, t) * Math.PI) * alt, z0 + (z1 - z0) * e); o.rotation.x = Math.sin(t * Math.PI) * (z1 - z0) * -.06; o.rotation.z = Math.sin(t * Math.PI) * (x1 - x0) * .06; o.rotation.y = ry0 + gira * e; if (t < .95 && Math.random() < .7) brilho(o.position.x, o.position.y + .45 * ESC, o.position.z, cav ? 0xc4f1ff : 0xffe39a);
    if (t > .8 && comida && !caiu) { caiu = true; const P = comida.userData.code; clarao(x1, z1, 0xffb060, 7); onda(x1, z1, 0xffc070, 0, 2.6); if (comida.userData.estilo === 'jardim') petalas(x1, z1, P[0] === 'w' ? [0xffffff, 0xffc2d6, 0xf27aa3] : [0x9fd8ff, 0x7b45c8, 0xc4b5fd]); else cavacos(x1, z1, P[0] === 'w' ? 0xe9cf9f : 0x3a2418); const c0 = performance.now(), vx = (x1 - x0) / (dist || 1), vz = (z1 - z0) / (dist || 1), s0 = comida.scale.x; ANIMS.push({ t0: c0, d: 650, f: u => { comida.position.x = x1 + vx * u * 2.2; comida.position.z = z1 + vz * u * 2.2; comida.position.y = Math.sin(u * Math.PI) * 1.4 - u * u * .6; comida.rotation.x = vz * u * 5; comida.rotation.z = -vx * u * 5; comida.scale.setScalar(Math.max(.001, s0 * (1 - u * u))); if (u >= 1) BOARD.remove(comida); } }); }
    if (t >= 1) { o.rotation.x = o.rotation.z = 0; o.rotation.y = ry0; o.position.y = 0; poeira(x1, z1); if (o.userData.code[1] === 'P' && (A.para >> 3 === 0 || A.para >> 3 === 7)) pilar(x1, z1); const s0 = performance.now(); ANIMS.push({ o, t0: s0, d: 260, f: u => { const k = Math.sin(Math.min(1, u) * Math.PI); o.scale.set(ESC * (1 + k * .1), ESC * (1 - k * .14), ESC * (1 + k * .1)); if (u >= 1) o.scale.setScalar(ESC); } }); } } });
  if (A.torre) { const tr = PC[A.torre[0]]; if (tr) { const [a0, b0] = pos(A.torre[0]), [a1] = pos(A.torre[1]); delete PC[A.torre[0]]; PC[A.torre[1]] = tr; ANIMS.push({ o: tr, t0: t0 + 120, d: 420, f: t => { const e = ease(Math.max(0, Math.min(1, t))); tr.position.set(a0 + (a1 - a0) * e, Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * .4, b0); } }); } }
  const tot = d + (A.torre ? 140 : 0) + 260; ATE = performance.now() + tot; ESPERA = b; return tot; }

/* ---------- Laço de desenho ---------- */
let LUZ = null, ULT = 0;
/* Modo leve automático: se o celular não der conta (menos de ~28 quadros por segundo nas animações), baixa a resolução e a sombra; fica lembrado. */
let FPS_N = 0, FPS_S = 0, LEVE = (() => { try { return +localStorage.getItem('mdd_3d_leve') || 0; } catch (e) { return 0; } })();
function aplicaLeve() { if (!R) return; const base = Math.min(FRACO ? 1.25 : 1.75, devicePixelRatio || 1); R.setPixelRatio(Math.max(1, base * (LEVE > 1 ? .62 : LEVE ? .8 : 1))); if (LEVE > 1 && LUZ && LUZ.shadow.mapSize.x > 768) { LUZ.shadow.mapSize.set(768, 768); if (LUZ.shadow.map) { LUZ.shadow.map.dispose(); LUZ.shadow.map = null; } } tam(); }
function mede(ms) { if (!(ms > 0) || ms > 250) return; FPS_N++; FPS_S += ms; if (FPS_N < 90) return; const m = FPS_S / FPS_N; FPS_N = FPS_S = 0; if (m > 36 && LEVE < 2) { LEVE++; try { localStorage.setItem('mdd_3d_leve', LEVE); } catch (e) {} aplicaLeve(); } }
function quadro(t) { RAF = 0; if (!EL || !EL.isConnected) { ATIVO = false; return; }
  if (document.hidden) { ATIVO = false; return; } RAF = requestAnimationFrame(quadro);
  const mexe = ANIMS.length || PETALAS.length || ESPERA || Math.abs(AZ - AZ_ALVO) > .002 || Math.abs(ELEV - ELEV_ALVO) > .002; if (!mexe && !SUJO && t - ULT < 40) return;
  R.shadowMap.needsUpdate = !!(mexe || SUJO); SUJO = false; if (mexe && ULT) mede(t - ULT); const dt = Math.min(.05, (t - (ULT || t)) / 1000); ULT = t;
  { const atual = ANIMS; ANIMS = []; const fica = atual.filter(a => { const u = (t - a.t0) / a.d; if (u < 0) return true; a.f(Math.min(1, u)); return u < 1; }); ANIMS = fica.concat(ANIMS); }
  if (ESPERA && t >= ATE) { const b = ESPERA; ESPERA = null; reconcilia(b, true); }
  PETALAS = PETALAS.filter(m => { const u = m.userData; u.vida -= dt; u.vy -= 7 * dt; m.position.x += u.vx * dt; m.position.y = Math.max(.02, m.position.y + u.vy * dt); m.position.z += u.vz * dt; if (m.position.y > .03) { m.rotation.x += u.rx * dt; m.rotation.z += u.rz * dt; } u.vx *= .96; u.vz *= .96; m.material.opacity = Math.min(1, u.vida * 2); if (u.vida <= 0) { BOARD.remove(m); return false; } return true; });
  vivas(t / 1000, dt); AZ += (AZ_ALVO - AZ) * .14; ELEV += (ELEV_ALVO - ELEV) * .14; posCam(); R.render(CENA, CAM); }
/* Peças vivas: respiram, o cavalo olha em volta, a escolhida flutua, o rei em xeque treme e de vez em quando alguém dá um pulinho. */
let SEL = -1, XQ = -1, PULO = null, PROX_PULO = 2;
function vivas(s, dt) { const anim = new Set(); ANIMS.forEach(a => a.o && anim.add(a.o));
  const pu = Math.sin(s * 4.2); HL.pontos.forEach((m, k) => { if (m.visible) { m.scale.setScalar(1 + Math.sin(s * 4.2 - k * .5) * .16); m.material.opacity = .62 + pu * .18; } }); HL.aneis.forEach(m => { if (m.visible) { m.scale.setScalar(1 + pu * .06); } }); if (HL.selLuz && HL.selLuz.visible) HL.selLuz.material.opacity = .75 + Math.sin(s * 3) * .25;
  PROX_PULO -= dt; if (PROX_PULO <= 0) { PROX_PULO = 2.5 + Math.random() * 3; const ks = Object.keys(PC).filter(k => +k !== SEL); if (ks.length) PULO = { k: ks[Math.floor(Math.random() * ks.length)], t0: s }; }
  for (const k in PC) { const o = PC[k], f = o.userData.fase, sc = o.userData.s || ESC; if (o.userData.tombou || o.userData.voando) continue; if (ANIMS.some(a => a.o === o)) continue;
    const resp = Math.sin(s * 2.1 + f) * .018; let y = 0, rz = 0, rx = 0;
    if (+k === SEL) { y = .16 + Math.sin(s * 3.2) * .035; rz = Math.sin(s * 2.4) * .05; }
    else if (+k === XQ) { rz = Math.sin(s * 38) * .035; }
    else if (PULO && PULO.k === k) { const u = (s - PULO.t0) / .55; if (u >= 1) PULO = null; else { y = Math.sin(u * Math.PI) * .12; rz = Math.sin(u * Math.PI * 2) * .08; } }
    o.position.y = y; o.rotation.z = rz; o.rotation.x = rx; o.scale.set(sc * (1 - resp * .5), sc * (1 + resp), sc * (1 - resp * .5));
    o.userData.bal.forEach(b => { b.rotation.z = Math.sin(s * 1.3 + f) * .05; b.rotation.x = Math.cos(s * 1.1 + f) * .035; });
    if (o.userData.cab) o.userData.cab.rotation.y = (o.userData.estilo === 'jardim' ? 0 : Math.PI / 2) + Math.sin(s * .8 + f) * .35 * (Math.sin(s * .27 + f) > .2 ? 1 : .1); } }
let SUJO = true, ELEV = .9, ELEV_ALVO = .9;
document.addEventListener('visibilitychange', () => { if (!document.hidden) pede(); });
const pede = () => { SUJO = true; if (!ATIVO && EL && EL.isConnected) { ATIVO = true; ULT = 0; RAF = requestAnimationFrame(quadro); } };
/* Câmera: inclinada ou de cima; sempre enquadra o tabuleiro inteiro em qualquer tela. */
const _v = () => new T.Vector3();
let NEVOA_D = 16;
function posCam() { const a = (EU === 'w' ? 0 : Math.PI) + AZ, el = ELEV, alvo = new T.Vector3(0, 0, 0), dir = new T.Vector3(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el));
  CAM.up.set(0, 1, 0); if (el > 1.45) CAM.up.set(-Math.sin(a), 0, -Math.cos(a)); let D = 14; const cantos = []; [-4.75, 4.75].forEach(x => [-4.75, 4.75].forEach(z => [0, el > 1.3 ? 0 : 1.2].forEach(y => cantos.push(new T.Vector3(x, y, z)))));
  for (let k = 0; k < 5; k++) { CAM.position.copy(alvo).addScaledVector(dir, D); CAM.lookAt(alvo); CAM.updateMatrixWorld(); let mx = 0; cantos.forEach(c => { const p = c.clone().project(CAM); mx = Math.max(mx, Math.abs(p.x), Math.abs(p.y)); }); D *= mx / .94; }
  CAM.position.copy(alvo).addScaledVector(dir, D); CAM.lookAt(alvo); NEVOA_D = D; if (CENA && CENA.fog) { CENA.fog.near = D + 4; CENA.fog.far = D + 24; } /* névoa só bem atrás do tabuleiro, nunca em cima dele */ }
function tam() { if (!EL || !R) return; const w = EL.clientWidth || 300, h = EL.clientHeight || 300; R.setSize(w, h, false); CAM.aspect = w / h; CAM.fov = 30; CAM.updateProjectionMatrix(); pede(); }

function cria() { garanteT();
  R = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(FRACO ? 1.25 : 1.75, devicePixelRatio || 1)); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .92;
  R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; R.shadowMap.type = T.PCFSoftShadowMap; R.domElement.className = 'x3d-cv';
  CENA = new T.Scene(); CENA.background = ceu(); CENA.environment = ambiente(R); CENA.fog = new T.Fog(0xe9dcc8, NEVOA_D + 4, NEVOA_D + 24);
  CAM = new T.PerspectiveCamera(31, 1, .1, 80);
  CENA.add(new T.HemisphereLight(0xdcecff, 0x4a3a2a, .42));
  LUZ = new T.DirectionalLight(0xffe8c8, 2.4); LUZ.position.set(-6, 9, 4.5); LUZ.castShadow = true; const sc = LUZ.shadow.camera; sc.left = -6.5; sc.right = 6.5; sc.top = 6.5; sc.bottom = -6.5; sc.near = 2; sc.far = 30; LUZ.shadow.mapSize.set(FRACO ? 1024 : 1536, FRACO ? 1024 : 1536); LUZ.shadow.bias = -.0009; LUZ.shadow.normalBias = .045; LUZ.shadow.radius = 4; CENA.add(LUZ);
  const fill = new T.DirectionalLight(0xc8d8ff, .55); fill.position.set(-6, 5, -4); CENA.add(fill);
  BOARD = G(); CENA.add(BOARD); BOARD.add(destaques()); poeTab(); if (LEVE) aplicaLeve();
  const ray = new T.Raycaster(), v = new T.Vector2(), plano = new T.Plane(new T.Vector3(0, 1, 0), 0), ponto = new T.Vector3(); let x0 = 0, y0 = 0, a0 = 0, arr = false, id = null;
  const cv = R.domElement; cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; a0 = AZ_ALVO; arr = false; try { cv.setPointerCapture(id); } catch (er) {} });
  cv.addEventListener('pointermove', e => { if (id !== e.pointerId) return; const dx = e.clientX - x0; if (Math.abs(dx) > 10 || Math.abs(e.clientY - y0) > 10) arr = true; if (arr) { AZ_ALVO = Math.max(-.6, Math.min(.6, a0 - dx / 280)); pede(); } });
  const solta = e => { if (id !== e.pointerId) return; id = null; if (arr) { setTimeout(() => { AZ_ALVO = 0; pede(); }, 1400); return; } const r0 = cv.getBoundingClientRect(); v.set((e.clientX - r0.left) / r0.width * 2 - 1, -(e.clientY - r0.top) / r0.height * 2 + 1); ray.setFromCamera(v, CAM);
    const hit = ray.intersectObjects(Object.values(PC), true)[0]; let i = -1; if (hit) { let o = hit.object; while (o && o.parent !== BOARD) o = o.parent; const k = Object.keys(PC).find(q => PC[q] === o); if (k != null) i = +k; }
    if (i < 0 && ray.ray.intersectPlane(plano, ponto)) { const c = Math.floor(ponto.x + 4), rr = Math.floor(ponto.z + 4); if (c >= 0 && c < 8 && rr >= 0 && rr < 8) i = rr * 8 + c; }
    if (i >= 0 && ON_CASA) ON_CASA(i); };
  const dedos = new Map();
  cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', e => { id = null; });
  if (window.ResizeObserver) new ResizeObserver(() => tam()).observe(document.body);
}
function poeTab() { if (TAB) BOARD.remove(TAB); TAB = ESTILO === 'jardim' ? tabuleiro() : tabuleiroC(); BOARD.add(TAB); CENA.background = ESTILO === 'jardim' ? ceu() : fundoC(); CENA.fog = ESTILO === 'jardim' ? new T.Fog(0xe9dcc8, NEVOA_D + 4, NEVOA_D + 24) : null; ESC = ESTILO === 'jardim' ? 1.3 : 1; }
function garanteT() { T = window.THREE; if (!T) throw new Error('sem three'); }
/* Vitrine: as 6 peças de um lado girando devagar, bem de perto. */
let VIT = null, VCAM = null, VLADO = 'w', VEL = null;
function vitrineCena() { VIT = new T.Scene(); VIT.background = ceu(); VIT.environment = CENA.environment; VIT.add(new T.HemisphereLight(0xdcecff, 0x4a3a2a, .5));
  const l = new T.DirectionalLight(0xffe8c8, 2.6); l.position.set(-3, 6, 5); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); const sc = l.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 4; sc.bottom = -2; l.shadow.bias = -.0004; l.shadow.normalBias = .02; VIT.add(l);
  const f2 = new T.DirectionalLight(0xc8d8ff, .7); f2.position.set(4, 3, -3); VIT.add(f2);
  const tM = tex('mesaV', 512, T_MADEIRA(0x8a5a32, 0x4a2a12), [3, 1]), mesa = msh(new T.BoxGeometry(14, .3, 6, 4, 1, 4), std({ map: tM, bumpMap: tM, bumpScale: 1.5, roughness: .5 }), 0, -.15, 0); VIT.add(mesa);
  const tg = tex('gramaV', 512, T_GRAMA(0x5a9a42), [6, 2]), gr = msh(new T.PlaneGeometry(14, 6), std({ map: tg, bumpMap: tg, bumpScale: 3 }), 0, .003, 0); gr.rotation.x = -Math.PI / 2; VIT.add(gr);
  VIT.userData.pz = G(); VIT.add(VIT.userData.pz); const ped = msh(lathe('pedestal', [[0, 0], [.95, 0], [1, .04], [1, .12], [.94, .16], [0, .16]], 64), MAT.madeira(PAL('w')), 0, 0, 0); VIT.add(ped); VIT.userData.pz.position.y = .16;
  VCAM = new T.PerspectiveCamera(30, 1, .1, 60); }
const VORD = ['wK', 'wQ', 'wB', 'wN', 'wR', 'wP', 'bK', 'bQ', 'bB', 'bN', 'bR', 'bP']; let VI = 0, VNOME = null, VT0 = 0;
function vitrineLado(i) { VI = (i + VORD.length) % VORD.length; const g = VIT.userData.pz; while (g.children.length) g.remove(g.children[0]); const o = peca(VORD[VI]); o.scale.setScalar(2.3 * ESC / 1.3 * (ESTILO === 'jardim' ? 1 : 1.05)); o.rotation.y = 0; g.add(o); VT0 = performance.now(); if (VNOME) VNOME(VORD[VI]); }
function vquadro(t) { if (!VEL || !VEL.isConnected) { VEL = null; return; } requestAnimationFrame(vquadro); const s = t / 1000, u = Math.min(1, (t - VT0) / 450); VIT.userData.pz.children.forEach((o, i) => { o.rotation.y = s * .5; o.scale.setScalar(2.3 * (ESTILO === 'jardim' ? 1 : 1.05) * (.6 + .4 * (1 - Math.pow(1 - u, 3)))); o.userData.bal.forEach(b => { b.rotation.z = Math.sin(s * 1.3 + i) * .05; }); if (o.userData.cab) o.userData.cab.rotation.y = Math.sin(s * .8 + i) * .3; });
  const w = VEL.clientWidth, h = VEL.clientHeight; if (R.domElement.width !== Math.round(w * R.getPixelRatio())) { R.setSize(w, h, false); } VCAM.aspect = w / h; const fit = Math.max(1, .8 / (w / h)); VCAM.position.set(0, 2.5, 8.6 * fit); VCAM.lookAt(0, 1.55, 0); VCAM.updateProjectionMatrix(); R.shadowMap.needsUpdate = true; R.render(VIT, VCAM); }
window.Xadrez3D = {
  vitrine(el, onNome) { if (!R) cria(); if (!VIT) vitrineCena(); VNOME = onNome; vitrineLado(VI); EL = null; ON_CASA = null; VEL = el; el.appendChild(R.domElement); R.domElement.onclick = e => { const r = el.getBoundingClientRect(); vitrineLado(VI + (e.clientX - r.left < r.width * .35 ? -1 : 1)); }; requestAnimationFrame(vquadro); },
  passa(d) { if (VIT) vitrineLado(VI + d); },
  /* Foto pequena de um estilo (rei e cavalo num pedaço do tabuleiro) para mostrar antes de escolher. */
  foto(estilo, w = 240, h = 170) { if (!R) cria(); const ant = ESTILO, antEsc = ESC; ESTILO = estilo === 'jardim' ? 'jardim' : 'classico'; ESC = ESTILO === 'jardim' ? 1.3 : 1; const sc = new T.Scene(); sc.background = ESTILO === 'jardim' ? ceu() : fundoC(); sc.environment = CENA.environment;
    sc.add(new T.HemisphereLight(0xdcecff, 0x4a3a2a, .55)); const l = new T.DirectionalLight(0xffe8c8, 2.4); l.position.set(-3, 6, 4); l.castShadow = true; sc.add(l); const t = ESTILO === 'jardim' ? tabuleiro() : tabuleiroC(); sc.add(t);
    [['wK', -.5, .5], ['bN', .5, -.5], ['wN', .5, .5], ['bK', -.5, -.5]].forEach(([c, x, z]) => { const o = peca(c); o.position.set(x, 0, z); sc.add(o); });
    const cam = new T.PerspectiveCamera(32, w / h, .1, 50); cam.position.set(0, 2.6, 3.4); cam.lookAt(0, .45, 0); const pw = R.getPixelRatio(), sz = new T.Vector2(); R.getSize(sz); R.setPixelRatio(2); R.setSize(w, h, false); R.shadowMap.needsUpdate = true; R.render(sc, cam); const url = R.domElement.toDataURL('image/jpeg', .86);
    R.setPixelRatio(pw); R.setSize(sz.x, sz.y, false); ESTILO = ant; ESC = antEsc; pede(); return url; },
  monta(el, eu, onCasa) { if (!R) cria(); VEL = null; R.domElement.onclick = null; if (EL !== el && !el.querySelector('canvas.x3d-cv') && !Object.keys(PC).length) { AZ = .85; ELEV = Math.min(1.45, ELEV_ALVO + .3); } EL = el; EU = eu || 'w'; ON_CASA = onCasa; el.appendChild(R.domElement); tam(); pede(); if (window.ResizeObserver && !el._x3dRO) { el._x3dRO = new ResizeObserver(() => tam()); el._x3dRO.observe(el); } },
  atualiza(e, A) { poeDestaques(e); pede(); if (A) return anima(A, e.b); if (ESPERA) { ESPERA = e.b; return 0; } reconcilia(e.b, Object.keys(PC).length > 0); return 0; },
  estilo(k) { k = k === 'jardim' ? 'jardim' : 'classico'; if (k === ESTILO && TAB) return; ESTILO = k; if (BOARD) { Object.values(PC).forEach(o => BOARD.remove(o)); PC = {}; poeTab(); pede(); } else ESC = k === 'jardim' ? 1.3 : 1; },
  vista(v) { VISTA = v === 'cima' ? 'cima' : 'incl'; ELEV_ALVO = VISTA === 'cima' ? 1.5 : .9; AZ_ALVO = 0; pede(); return VISTA; },
  tomba(i) { const o = PC[i]; if (!o || o.userData.tombou) return; o.userData.tombou = 1; pede(); const t0 = performance.now(); ANIMS.push({ o, t0, d: 900, f: t => { const e = 1 - Math.pow(1 - t, 3); o.rotation.z = e * 1.45 * (o.userData.code[0] === 'w' ? 1 : -1); o.position.y = Math.sin(e * Math.PI) * .12 + e * .05; if (t > .9 && !o.userData.pet) { o.userData.pet = 1; const [x, z] = pos(i); if (o.userData.estilo === 'jardim') petalas(x, z, [0xfde047, 0xffffff]); else cavacos(x, z, 0xd4a843); confete(0, 0); clarao(x, z, 0xffe08a, 8); } } }); },
  ver(el, az) { ELEV = ELEV_ALVO = el; AZ = AZ_ALVO = az || 0; pede(); },
  limpa() { Object.values(PC).forEach(o => BOARD && BOARD.remove(o)); PC = {}; ESPERA = null; },
  conta() { return BOARD ? BOARD.children.filter(o => o.userData && o.userData.code).length : 0; },
  pronto: true };
})();
