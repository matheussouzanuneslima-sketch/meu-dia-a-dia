/* Meu Dia — Ilhas no céu: bichinho em quadradinhos pulando de ilha em ilha. Usa three.min.js. */
(function () {
'use strict';
let T = null;
const GC = {}, MC = {};
const FRACO = (() => { try { return (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4; } catch (e) { return false; } })();
function rnd(seed) { let s = (seed >>> 0) || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MC[k] || (MC[k] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0 }, o || {}))); };
// caixa de cantos redondos (o "quadradinho" fofo)
function rgeo(w, h, d, r) {
  const k = [w, h, d, r].join(); if (GC[k]) return GC[k];
  r = Math.min(r, w / 2, h / 2, d / 2) * .999; const s = 5, g = new T.BoxGeometry(w, h, d, s, s, s), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), i = new T.Vector3(), q = new T.Vector3(), hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); i.set(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z))); q.copy(v).sub(i);
    if (q.lengthSq() > 1e-12) { q.normalize(); v.copy(i).addScaledVector(q, r); p.setXYZ(j, v.x, v.y, v.z); n.setXYZ(j, q.x, q.y, q.z); } }
  return (GC[k] = g);
}
const cx = (w, h, d, c, r = .035, o) => { const m = new T.Mesh(rgeo(w, h, d, r), typeof c === 'object' ? c : mat(c, o)); m.castShadow = true; m.receiveShadow = true; return m; };
const at = (m, x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
const grp = (...a) => { const g = new T.Group(); a.forEach(x => x && g.add(x)); return g; };
function cone(r, h, c, seg = 4, o) { const k = 'cone' + [r, h, seg].join(); if (!GC[k]) { const g = new T.ConeGeometry(r, h, seg); if (seg === 4) g.rotateY(Math.PI / 4); GC[k] = g; } const m = new T.Mesh(GC[k], typeof c === 'object' ? c : mat(c, Object.assign({ flatShading: true }, o || {}))); m.castShadow = true; return m; }

/* ---------- Bichinhos ---------- */
const BICHOS = [
  { id: 'pinto', n: 'Pintinho', c: '#ffd54a', r: 0 }, { id: 'porco', n: 'Porquinho', c: '#ffa9bd', r: 0 }, { id: 'coelho', n: 'Coelho', c: '#f6f1f7', r: 10 },
  { id: 'sapo', n: 'Sapinho', c: '#7fd05c', r: 20 }, { id: 'raposa', n: 'Raposa', c: '#f28a3c', r: 30 }, { id: 'panda', n: 'Panda', c: '#f8f8f4', r: 45 },
  { id: 'pinguim', n: 'Pinguim', c: '#34405a', r: 60 }, { id: 'vaca', n: 'Vaquinha', c: '#fbfbfb', r: 80 }, { id: 'gato', n: 'Gatinho', c: '#a4acbf', r: 100 },
  { id: 'dino', n: 'Dino', c: '#5cc48b', r: 130 },
];
function olhos(b, y = .38, sep = .12, z = .252, branco = false) {
  const o = []; [-1, 1].forEach(s => { const e = grp(); if (branco) e.add(at(cx(.12, .13, .02, '#ffffff', .03), 0, 0, -.004));
    e.add(at(cx(.07, .09, .02, '#1d1a22', .025), 0, -.005, .006)); e.add(at(cx(.028, .028, .01, '#ffffff', .01), .015, .018, .018)); b.corpo.add(at(e, s * sep, y, z)); o.push(e); });
  [-1, 1].forEach(s => b.corpo.add(at(cx(.08, .04, .01, '#ff8fa8', .015, { transparent: true, opacity: .75 }), s * (sep + .085), y - .085, z + .003)));
  b.olhos = o;
}
function bicho(id) {
  const B = BICHOS.find(x => x.id === id) || BICHOS[0], cor = B.c, corpo = grp(), g = grp(corpo), b = { g, corpo, pernas: [], id };
  const corp = cx(.52, .46, .5, cor, .08); corpo.add(at(corp, 0, .3, 0));
  const perna = c => [[-.15, .13], [.15, .13], [-.15, -.13], [.15, -.13]].forEach(([x, z]) => { const p = at(cx(.11, .1, .11, c, .03), x, .05, z); g.add(p); b.pernas.push(p); });
  const add = (m, ...p) => corpo.add(at(m, ...p));
  if (id === 'pinto') { perna('#ff9a2e'); olhos(b); add(cx(.12, .08, .1, '#ff9a2e', .02), 0, .3, .28); add(cx(.07, .1, .13, '#ff4d5a', .03), 0, .58, .04); add(cx(.07, .08, .1, '#ff4d5a', .03), 0, .56, -.07);
    [-1, 1].forEach(s => add(cx(.05, .16, .22, '#ffc531', .025), s * .28, .29, -.03)); }
  else if (id === 'porco') { perna('#f28ca6'); olhos(b, .4); add(cx(.2, .13, .06, '#ff8fab', .03), 0, .27, .265); [-1, 1].forEach(s => { add(cx(.03, .05, .01, '#c4506e', .01), s * .045, .27, .298); add(cx(.13, .11, .05, '#ff8fab', .02), s * .17, .56, .04, 0, s * -.45); }); }
  else if (id === 'coelho') { perna('#e7dfe9'); olhos(b, .37); add(cx(.06, .04, .02, '#ff9fba', .015), 0, .3, .26); add(cx(.07, .05, .01, '#ffffff', .01), 0, .245, .257);
    [-1, 1].forEach(s => { const o = grp(cx(.1, .32, .06, cor, .04), at(cx(.055, .22, .01, '#ffb3c8', .02), 0, 0, .033)); add(o, s * .11, .68, -.04, 0, s * -.12); }); }
  else if (id === 'sapo') { perna('#5fb544'); add(cx(.38, .2, .02, '#c8ef98', .03), 0, .2, .255); add(cx(.26, .025, .01, '#2f6a22', .01), 0, .27, .257);
    b.olhos = []; [-1, 1].forEach(s => { add(cx(.16, .14, .15, cor, .05), s * .14, .55, .1); const e = grp(at(cx(.1, .1, .02, '#ffffff', .03), 0, 0, 0), at(cx(.055, .065, .02, '#1d1a22', .02), 0, -.005, .01), at(cx(.022, .022, .01, '#fff', .008), .012, .014, .022)); add(e, s * .14, .56, .18); b.olhos.push(e); });
    [-1, 1].forEach(s => add(cx(.08, .04, .01, '#ff8fa8', .015, { transparent: true, opacity: .7 }), s * .19, .33, .255)); }
  else if (id === 'raposa') { perna('#3b2a22'); olhos(b, .4); add(cx(.3, .16, .02, '#fff3e6', .03), 0, .2, .255); add(cx(.2, .12, .12, '#fff3e6', .04), 0, .25, .29); add(cx(.07, .05, .04, '#2a1f1c', .015), 0, .3, .35);
    [-1, 1].forEach(s => { add(cone(.09, .18, cor), s * .15, .62, 0); add(cone(.04, .08, '#3b2a22'), s * .15, .68, 0); }); add(cx(.15, .15, .28, cor, .06), 0, .32, -.36, 0, 0, .3); add(cx(.14, .14, .1, '#fff3e6', .05), 0, .38, -.52, 0, 0, .3); }
  else if (id === 'panda') { perna('#2b2b33'); [-1, 1].forEach(s => { add(cx(.13, .12, .1, '#2b2b33', .05), s * .19, .56, 0); add(cx(.13, .11, .02, '#2b2b33', .04), s * .12, .37, .252, 0, s * .35); });
    b.olhos = []; [-1, 1].forEach(s => { const e = grp(at(cx(.045, .055, .02, '#ffffff', .018), 0, 0, 0), at(cx(.02, .02, .01, '#1d1a22', .008), .006, .004, .011)); add(e, s * .12, .375, .265); b.olhos.push(e); });
    add(cx(.07, .045, .03, '#2b2b33', .015), 0, .29, .26); [-1, 1].forEach(s => add(cx(.07, .035, .01, '#ff9fb4', .012, { transparent: true, opacity: .75 }), s * .2, .28, .253)); }
  else if (id === 'pinguim') { perna('#ff9a2e'); add(cx(.38, .34, .02, '#ffffff', .07), 0, .27, .255); olhos(b, .39, .11, .268); add(cx(.1, .07, .1, '#ff9a2e', .02), 0, .31, .3); [-1, 1].forEach(s => add(cx(.05, .22, .17, cor, .025), s * .28, .28, 0, 0, s * .2)); }
  else if (id === 'vaca') { perna('#3a3a3a'); olhos(b, .42); add(cx(.3, .14, .08, '#ffb8c8', .04), 0, .25, .27); [-1, 1].forEach(s => { add(cx(.035, .05, .01, '#c4506e', .01), s * .06, .25, .312); add(cx(.06, .09, .06, '#f3e3c3', .02), s * .14, .58, 0); add(cx(.14, .06, .06, '#3a3a3a', .02), s * .31, .47, 0); });
    add(cx(.18, .14, .02, '#2f2f35', .04), .14, .38, -.255); add(cx(.02, .16, .2, '#2f2f35', .03), .262, .3, -.05); add(cx(.02, .12, .14, '#2f2f35', .03), -.262, .22, .05); add(cx(.2, .02, .16, '#2f2f35', .03), -.08, .532, -.1); }
  else if (id === 'gato') { perna('#8b93a6'); olhos(b, .39); add(cx(.05, .035, .02, '#ff8fab', .012), 0, .31, .258); add(cx(.24, .1, .02, '#eef0f6', .03), 0, .24, .255);
    [-1, 1].forEach(s => { add(cone(.09, .17, cor), s * .15, .62, 0); add(cone(.045, .08, '#ffb3c8'), s * .15, .6, .03); }); [-.1, 0, .1].forEach(x => add(cx(.05, .02, .3, '#7d869a', .01), x, .532, -.05)); add(cx(.07, .32, .07, cor, .03), .1, .48, -.3, 0, -.3); }
  else if (id === 'dino') { perna('#46a974'); olhos(b, .4); add(cx(.34, .18, .02, '#bff0c7', .03), 0, .2, .255); add(cx(.2, .02, .01, '#2a6b45', .008), 0, .28, .256);
    [-.16, -.04, .08].forEach((z, i) => add(cone(.07 - i * .008, .14, '#f2b13a'), 0, .59, z)); add(cx(.18, .16, .26, cor, .05), 0, .22, -.34); add(cx(.1, .1, .14, cor, .04), 0, .18, -.5); }
  b.g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return b;
}

/* ---------- Ilhas ---------- */
const BIOMAS = [
  { id: 'campo', n: 'Campo', topo: '#8fd65a', pela: '#7cc44a', terra: '#a06c44', pedra: '#8d7f75', ceu: ['#7cc8ff', '#d8f1ff'] },
  { id: 'outono', n: 'Outono', topo: '#e9b04f', pela: '#d99a3a', terra: '#8d5a3b', pedra: '#7c6a5e', ceu: ['#ffb886', '#ffe7c7'] },
  { id: 'deserto', n: 'Deserto', topo: '#f4d58a', pela: '#e8c271', terra: '#d39a5a', pedra: '#b8804a', ceu: ['#ffc46b', '#fff0c9'] },
  { id: 'neve', n: 'Neve', topo: '#f6fbff', pela: '#e2f1fb', terra: '#9fc3de', pedra: '#7aa2c6', ceu: ['#9ad1ff', '#eef8ff'] },
  { id: 'cristal', n: 'Cristais', topo: '#c4b2ff', pela: '#ad98f5', terra: '#7a62c8', pedra: '#5d4aa6', ceu: ['#6e5ad8', '#e0d6ff'] },
  { id: 'vulcao', n: 'Vulcão', topo: '#5a4848', pela: '#4a3b3b', terra: '#2f2626', pedra: '#241d1d', ceu: ['#5a2a3a', '#ff9f6e'] },
  { id: 'doce', n: 'Doces', topo: '#ffb8d8', pela: '#ff9fc9', terra: '#f2d9b8', pedra: '#e0b98e', ceu: ['#ff9fd6', '#ffe9f6'] },
];
const POR_BIOMA = 20;
const arvore = (r, cs) => { const t = r(), cor = cs[Math.floor(r() * cs.length)], g = grp(at(cx(.09, .34, .09, '#8b5a35', .02), 0, .17, 0));
  if (t < .4) { g.add(at(cx(.44, .36, .44, cor, .08), 0, .5, 0)); g.add(at(cx(.12, .03, .03, '#ffffff', .01, { transparent: true, opacity: .45 }), -.08, .62, .225)); }
  else if (t < .7) { g.add(at(cx(.24, .56, .24, cor, .07), 0, .58, 0)); }
  else { g.add(at(cx(.38, .2, .38, cor, .06), 0, .38, 0)); g.add(at(cx(.28, .18, .28, cor, .05), 0, .56, 0)); g.add(at(cx(.16, .14, .16, cor, .04), 0, .71, 0)); }
  return g; };
const DECO = {
  campo: r => r() < .65 ? arvore(r, ['#5fbf45', '#4fae3f', '#79cf52']) : r() < .5 ? grp(at(cx(.26, .2, .26, '#5fbf45', .07), 0, .1, 0)) : grp(...[0, 1, 2].map(i => grp(at(cx(.02, .12, .02, '#4f9a3a', .005), 0, .06, 0), at(cx(.07, .05, .07, ['#ff6b8a', '#ffd23f', '#ffffff'][i], .02), 0, .13, 0))).map((f, i) => at(f, (i - 1) * .1, 0, (i % 2) * .08))),
  outono: r => r() < .75 ? arvore(r, ['#f08a3a', '#e2553a', '#f4c04a']) : grp(at(cx(.18, .12, .14, '#c96a2e', .05), 0, .06, 0), at(cx(.1, .08, .1, '#e2553a', .03), .12, .04, .08)),
  deserto: r => { if (r() < .6) { const g = grp(at(cx(.15, .48, .15, '#5aa84a', .05), 0, .24, 0)); g.add(at(cx(.08, .2, .08, '#5aa84a', .03), .13, .32, 0)); g.add(at(cx(.08, .07, .08, '#5aa84a', .03), .09, .24, 0)); if (r() < .5) { g.add(at(cx(.08, .16, .08, '#5aa84a', .03), -.13, .26, 0)); g.add(at(cx(.08, .07, .08, '#5aa84a', .03), -.09, .2, 0)); } g.add(at(cx(.06, .05, .06, '#ff6b9a', .02), 0, .5, 0)); return g; }
    return grp(at(cx(.24, .14, .2, '#c98f55', .05), 0, .07, 0), at(cx(.12, .1, .12, '#d8a46a', .04), .14, .05, .1)); },
  neve: r => { if (r() < .6) { const g = grp(at(cx(.08, .14, .08, '#8b5a35', .02), 0, .07, 0)); [[.42, .14], [.32, .3], [.2, .45]].forEach(([w, y]) => { g.add(at(cx(w, .16, w, '#3f9a6a', .05), 0, y, 0)); g.add(at(cx(w * .92, .05, w * .92, '#ffffff', .02), 0, y + .08, 0)); }); return g; }
    const m = mat('#bfe9ff', { transparent: true, opacity: .85, emissive: '#7cc6ff', emissiveIntensity: .25, roughness: .25 }); return grp(at(cx(.09, .36, .09, m, .02), 0, .18, 0, .4, .15), at(cx(.07, .22, .07, m, .02), .1, .11, .05, 0, -.4)); },
  cristal: r => { const c = ['#8f6bff', '#5ad8ff', '#ff7ad9'][Math.floor(r() * 3)], m = mat(c, { emissive: c, emissiveIntensity: .45, roughness: .25, flatShading: true });
    return grp(at(cx(.12, .46, .12, m, .015), 0, .23, 0, .3, .12), at(cx(.09, .3, .09, m, .015), .12, .15, .06, .1, -.35), at(cx(.08, .22, .08, m, .015), -.1, .11, .07, 0, .4)); },
  vulcao: r => r() < .5 ? grp(at(cx(.26, .16, .22, '#3a2f2f', .05), 0, .08, 0), at(cx(.12, .1, .12, '#2a2222', .04), .15, .05, .08)) : grp(at(cx(.12, .02, .42, '#ff6a2a', .005, { emissive: '#ff4a10', emissiveIntensity: 1.2 }), 0, .005, 0, .5)),
  doce: r => { if (r() < .55) { const c = ['#ff5fa2', '#5ad8ff', '#ffd23f'][Math.floor(r() * 3)], g = grp(at(cx(.035, .4, .035, '#ffffff', .01), 0, .2, 0)); g.add(at(cx(.3, .3, .07, c, .14), 0, .46, 0)); g.add(at(cx(.16, .16, .075, '#ffffff', .07), 0, .46, 0)); return g; }
    return grp(at(cx(.18, .18, .18, ['#ff8fc7', '#8fe3ff', '#ffe36b'][Math.floor(r() * 3)], .05), 0, .09, 0, .5), at(cx(.1, .1, .1, '#ffffff', .03), .14, .05, .1, .2)); },
};
function ilha(b, r, comDeco) {
  const B = BIOMAS[b], g = grp();
  g.add(at(cx(1.24, .24, 1.24, B.topo, .07), 0, -.12, 0));
  g.add(at(cx(1.16, .42, 1.16, B.terra, .06), 0, -.42, 0));
  for (let k = 0; k < 4; k++) r();
  const pe = cone(.6, .85, B.pedra); pe.rotation.x = Math.PI; g.add(at(pe, 0, -1.04, 0, 0, 0, Math.PI));
  [[.32, .2], [-.28, -.25], [.15, -.35]].forEach(([x, z], i) => { if (i < 2 || r() < .5) { const s = .18 + r() * .14, c2 = cone(s, s * 1.8, B.pedra); g.add(at(c2, x, -.63 - s * .9, z, 0, 0, Math.PI)); } });
  if (b === 3) [[-.55, .3], [.4, .58], [.58, -.2]].forEach(([x, z]) => { const ic = cone(.05, .2, mat('#dff4ff', { flatShading: true, emissive: '#bfe6ff', emissiveIntensity: .2 })); g.add(at(ic, x, -.36, z, 0, 0, Math.PI)); });
  if (b === 5 && r() < .7) g.add(at(cx(.7, .02, .08, '#ff6a2a', .005, { emissive: '#ff4a10', emissiveIntensity: 1.2 }), (r() - .5) * .3, .005, (r() - .5) * .3, r() * 3));
  if (comDeco) { const cant = [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]].sort(() => r() - .5), n = r() < .35 ? 0 : r() < .75 ? 1 : 2;
    for (let i = 0; i < n; i++) { const d = DECO[B.id](r); d.rotation.y = Math.floor(r() * 4) * Math.PI / 2; g.add(at(d, cant[i][0], 0, cant[i][1], d.rotation.y)); } }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function nuvem(r) { const m = mat('#ffffff', { roughness: 1 }), g = grp(); const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const s = .5 + r() * .7; const c = cx(s * 1.3, s * .7, s, m, .2); c.castShadow = false; g.add(at(c, (i - n / 2) * .7 + r() * .3, r() * .25, (r() - .5) * .6)); } return g; }
function moeda() { const m = cx(.26, .26, .08, '#ffcf3a', .06, { emissive: '#ff9d00', emissiveIntensity: .35, metalness: .25, roughness: .35 }); const g = grp(m, at(cx(.1, .1, .1, '#fff3b0', .03, { emissive: '#ffd84a', emissiveIntensity: .4 }), 0, 0, 0)); return g; }

/* ---------- Jogo ---------- */
const PASSO = 1.62;
function criar(host, o = {}) {
  T = window.THREE; if (!T) throw new Error('sem three');
  const ren = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, FRACO ? 1.5 : 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.outputColorSpace = T.SRGBColorSpace;
  host.appendChild(ren.domElement); ren.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
  const cena = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100);
  const hemi = new T.HemisphereLight('#ffffff', '#b89a7a', 1.15), sol = new T.DirectionalLight('#fff6e8', 1.9); cena.add(hemi, sol, sol.target);
  sol.castShadow = true; sol.shadow.mapSize.set(FRACO ? 1024 : 2048, FRACO ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 40 }); sol.shadow.bias = -.0015; sol.shadow.normalBias = .02;
  const mundo = new T.Group(); cena.add(mundo);
  const nuvens = [], rN = rnd(7); for (let i = 0; i < 14; i++) { const n = nuvem(rN); n.userData.v = .15 + rN() * .25; n.position.set((rN() - .5) * 26, -5 - rN() * 4, (rN() - .5) * 26); n.scale.setScalar(.55 + rN() * .6); cena.add(n); nuvens.push(n); }
  let S = null, bich = null, bichoId = o.bicho || 'pinto', alvoCam = new T.Vector3(), fim = false, vivo = true, raf = 0, ult = performance.now(), fila = [], tPisca = 2;
  function tamanho() { const w = host.clientWidth || 1, h = host.clientHeight || 1, a = w / h, v = a < .8 ? 11 : 8.6; ren.setSize(w, h, false); cam.left = -v * a / 2; cam.right = v * a / 2; cam.top = v / 2; cam.bottom = -v / 2; cam.updateProjectionMatrix(); }
  const ro = 'ResizeObserver' in window ? new ResizeObserver(tamanho) : null; if (ro) ro.observe(host); else addEventListener('resize', tamanho); tamanho();
  function pos(i) { const c = S.cel[i]; return new T.Vector3(c[0] * PASSO, 0, c[1] * PASSO); }
  function poeIlha(i) { const c = S.cel[i], b = Math.floor(i / POR_BIOMA) % BIOMAS.length, r = rnd(S.seed + i * 977), m = ilha(b, r, i > 0);
    m.position.copy(pos(i)); m.userData = { i, vy: 0, t: 0 }; mundo.add(m); S.ilhas[i] = m;
    if (i > 2 && r() < .3) { const md = moeda(); md.position.set(0, .55, 0); m.add(md); m.userData.moeda = md; }
    if (i > 0) { m.position.y = -6; m.userData.sobe = 1; } }
  function proxCel() { const l = S.cel[S.cel.length - 1]; let d; if (S.run > 0) { d = S.dir; S.run--; } else { d = S.r() < .5 ? 0 : 1; S.run = Math.floor(S.r() * 3); } S.dir = d; S.cel.push(d ? [l[0], l[1] + 1, 1] : [l[0] + 1, l[1], 0]); poeIlha(S.cel.length - 1); }
  function novo() {
    if (S) S.ilhas.forEach(m => m && mundo.remove(m)); fim = false; fila = [];
    S = { seed: (Math.random() * 1e9) | 0, cel: [[0, 0, 0]], ilhas: [], i: 0, pts: 0, moe: 0, run: 0, dir: 0, jogando: false, pulo: null, cai: null, tIlha: 0, bio: 0 }; S.r = rnd(S.seed);
    poeIlha(0); S.ilhas[0].position.y = 0; for (let k = 0; k < 13; k++) proxCel(); S.ilhas.forEach((m, k) => { if (k) { m.position.y = 0; m.userData.sobe = 0; } });
    poeBicho(); alvoCam.copy(pos(0)); if (o.aoBioma) o.aoBioma(BIOMAS[0], true);
  }
  function poeBicho() { if (bich) mundo.remove(bich.g); bich = bicho(bichoId); mundo.add(bich.g); bich.g.position.copy(pos(S ? S.i : 0)); bich.g.rotation.y = S && S.cel[S.i + 1] && S.cel[S.i + 1][2] ? 0 : Math.PI / 2; bich.rot = bich.g.rotation.y; }
  function pula(d) {
    if (fim) return; if (!S.jogando) { S.jogando = true; if (o.aoComecar) o.aoComecar(); }
    if (S.pulo || S.cai) { if (fila.length < 2) fila.push(d); return; }
    const de = bich.g.position.clone(), prox = S.cel[S.i + 1], certo = prox && prox[2] === d, c = S.cel[S.i], para = certo ? pos(S.i + 1) : new T.Vector3((c[0] + (d ? 0 : 1)) * PASSO, 0, (c[1] + (d ? 1 : 0)) * PASSO);
    S.pulo = { de, para, t: 0, dur: Math.max(.13, .2 - S.pts * .0006), certo }; bich.rot = d ? 0 : Math.PI / 2;
    const deixada = S.ilhas[S.i]; if (deixada && S.i > 0) setTimeout(() => { deixada.userData.cai = 1; }, 120); else if (deixada) deixada.userData.cai = 1;
    if (o.aoPulo) o.aoPulo();
  }
  function pousa() {
    const P = S.pulo; S.pulo = null;
    if (!P.certo) { S.cai = { vy: 1.5, t: 0 }; if (o.aoQueda) o.aoQueda(); return; }
    S.i++; S.pts++; S.tIlha = 0; poeim(); const m = S.ilhas[S.i]; if (m && m.userData.moeda) { const md = m.userData.moeda; m.userData.moeda = null; md.userData.pega = 0; S.pegas = (S.pegas || []); S.pegas.push(md); S.moe++; if (o.aoMoeda) o.aoMoeda(S.moe); }
    while (S.cel.length < S.i + 14) proxCel();
    const b = Math.floor(S.i / POR_BIOMA) % BIOMAS.length; if (b !== S.bio) { S.bio = b; if (o.aoBioma) o.aoBioma(BIOMAS[b]); }
    if (o.aoPonto) o.aoPonto(S.pts, S.moe);
    if (fila.length) { const d = fila.shift(); setTimeout(() => vivo && !fim && pula(d), 10); }
  }
  const puffs = [];
  function poeim() { const p = bich.g.position; for (let k = 0; k < 6; k++) { const m = cx(.09, .09, .09, '#ffffff', .03, { transparent: true, opacity: .9 }); m.castShadow = false; const a = k / 6 * Math.PI * 2; m.position.set(p.x + Math.cos(a) * .22, .06, p.z + Math.sin(a) * .22); m.userData = { vx: Math.cos(a) * .9, vz: Math.sin(a) * .9, t: 0 }; m.material = m.material.clone(); mundo.add(m); puffs.push(m); } }
  function acaba() { if (fim) return; fim = true; if (o.aoFim) o.aoFim({ pontos: S.pts, moedas: S.moe }); }
  function quadro(agora) {
    if (!host.isConnected) { api.destruir(); return; }
    raf = requestAnimationFrame(quadro); const dt = Math.min(.05, (agora - ult) / 1000); ult = agora; if (!S) return; const t = agora / 1000;
    // bichinho
    const g = bich.g, cp = bich.corpo; g.rotation.y += (bich.rot - g.rotation.y) * Math.min(1, dt * 18);
    if (S.pulo) { const P = S.pulo; P.t += dt / P.dur; const k = Math.min(1, P.t); g.position.lerpVectors(P.de, P.para, k); g.position.y = Math.sin(k * Math.PI) * .62;
      cp.scale.set(1 - Math.sin(k * Math.PI) * .1, 1 + Math.sin(k * Math.PI) * .16, 1 - Math.sin(k * Math.PI) * .1); bich.pernas.forEach(p => { p.position.y = .05 + Math.sin(k * Math.PI) * .05; }); if (P.t >= 1) { g.position.y = 0; cp.scale.set(1.14, .8, 1.14); pousa(); } }
    else if (S.cai) { S.cai.t += dt; S.cai.vy -= 22 * dt; g.position.y += S.cai.vy * dt; g.rotation.x += dt * 5; cp.scale.lerp(new T.Vector3(1, 1, 1), dt * 8); if (S.cai.t > 1.1) acaba(); }
    else { cp.scale.lerp(new T.Vector3(1, 1 + (S.jogando ? 0 : Math.sin(t * 4) * .035), 1), Math.min(1, dt * 14)); }
    tPisca -= dt; if (bich.olhos) { const fecha = tPisca < .12; bich.olhos.forEach(e => { e.scale.y = fecha ? .15 : 1; }); if (tPisca < 0) tPisca = 2 + Math.random() * 2.5; }
    // ilha onde está: treme e cai se demorar
    if (S.jogando && !S.pulo && !S.cai && !fim) { S.tIlha += dt; const lim = Math.max(.75, 1.9 - S.pts * .011), m = S.ilhas[S.i];
      if (m) { const tr = S.tIlha > lim * .5 ? (S.tIlha - lim * .5) / (lim * .5) : 0; m.position.x = pos(S.i).x + (tr ? (Math.random() - .5) * .07 * tr : 0); m.position.z = pos(S.i).z + (tr ? (Math.random() - .5) * .07 * tr : 0); if (o.aoTremer) o.aoTremer(tr); }
      if (S.tIlha > lim) { if (m) m.userData.cai = 1; S.cai = { vy: 0, t: 0 }; if (o.aoQueda) o.aoQueda(); } }
    S.ilhas.forEach((m, i) => { if (!m) return; const u = m.userData;
      if (u.sobe) { m.position.y += (0 - m.position.y) * Math.min(1, dt * 7); if (m.position.y > -.01) { m.position.y = 0; u.sobe = 0; } }
      if (u.cai) { u.vy -= 16 * dt; m.position.y += u.vy * dt; m.rotation.x += dt * .5; m.rotation.z += dt * .35; if (S.cai && i === S.i) { g.position.y = m.position.y; }
        if (m.position.y < -18) { mundo.remove(m); S.ilhas[i] = null; } }
      if (u.moeda) { u.moeda.rotation.y = t * 2.4 + i; u.moeda.position.y = .55 + Math.sin(t * 3 + i) * .06; } });
    (S.pegas || []).forEach((md, k) => { md.userData.pega += dt; const p = md.userData.pega; md.position.y = .55 + p * 3; md.rotation.y += dt * 18; md.scale.setScalar(Math.max(0, 1 - p * 2)); if (p > .5) { md.parent && md.parent.remove(md); S.pegas.splice(k, 1); } });
    for (let k = puffs.length - 1; k >= 0; k--) { const m = puffs[k], u = m.userData; u.t += dt; m.position.x += u.vx * dt; m.position.z += u.vz * dt; m.position.y += dt * .4; m.scale.setScalar(1 + u.t * 2); m.material.opacity = Math.max(0, .9 - u.t * 2.4); if (u.t > .4) { mundo.remove(m); m.material.dispose(); puffs.splice(k, 1); } }
    // câmera, luz e nuvens
    const alvo = S.cai ? alvoCam : new T.Vector3(g.position.x, 0, g.position.z); alvoCam.lerp(alvo, Math.min(1, dt * 5));
    const fx = alvoCam.x + 1.9, fz = alvoCam.z + 1.9; cam.position.set(fx + 9, 11.5, fz + 9); cam.lookAt(fx, 0, fz); cam.updateMatrixWorld();
    sol.position.set(alvoCam.x + 5, 10, alvoCam.z - 1); sol.target.position.set(alvoCam.x + 1, 0, alvoCam.z + 1); sol.target.updateMatrixWorld();
    nuvens.forEach(n => { n.position.x += n.userData.v * dt; const dx = n.position.x - alvoCam.x, dz = n.position.z - alvoCam.z; if (dx > 13) n.position.x -= 26; if (dx < -13) n.position.x += 26; if (dz > 13) n.position.z -= 26; if (dz < -13) n.position.z += 26; });
    ren.render(cena, cam);
  }
  const toque = e => { if (fim || !S || !o.podeJogar || !o.podeJogar()) return; const r = host.getBoundingClientRect(); e.preventDefault(); pula(e.clientX - r.left > r.width / 2 ? 0 : 1); };
  const tecla = e => { if (!o.podeJogar || !o.podeJogar() || fim) return; if (/ArrowRight|KeyD/.test(e.code)) { e.preventDefault(); pula(0); } else if (/ArrowLeft|KeyA/.test(e.code)) { e.preventDefault(); pula(1); } };
  host.addEventListener('pointerdown', toque); addEventListener('keydown', tecla);
  const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && vivo) { ult = performance.now(); raf = requestAnimationFrame(quadro); } };
  document.addEventListener('visibilitychange', vis);
  novo(); raf = requestAnimationFrame(quadro);
  const api = {
    novo, pula, dica: () => S && S.cel[S.i + 1] ? S.cel[S.i + 1][2] : 0,
    bicho: id => { bichoId = id; poeBicho(); bich.g.rotation.y = bich.rot + Math.PI * 2; bich.corpo.scale.set(1.25, .7, 1.25); },
    estado: () => S && { pontos: S.pts, moedas: S.moe, jogando: S.jogando, fim },
    destruir: () => { if (!vivo) return; vivo = false; cancelAnimationFrame(raf); host.removeEventListener('pointerdown', toque); removeEventListener('keydown', tecla); document.removeEventListener('visibilitychange', vis); if (ro) ro.disconnect(); else removeEventListener('resize', tamanho); ren.dispose(); ren.domElement.remove(); },
  };
  return api;
}
/** Foto de cada bicho (para os cards de escolha): um renderizador pequeno, usado uma vez e jogado fora. */
function retratos(px = 220) { T = window.THREE; if (!T) return {}; const out = {};
  const ren = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); ren.setPixelRatio(1); ren.setSize(px, px, false); ren.outputColorSpace = T.SRGBColorSpace;
  const cena = new T.Scene(), cam = new T.OrthographicCamera(-.5, .5, .5, -.5, .1, 20); cam.position.set(1.5, 1.35, 2.6); cam.lookAt(0, .34, 0);
  const hemi = new T.HemisphereLight('#ffffff', '#b89a7a', 1.3), sol = new T.DirectionalLight('#fff6e8', 1.8); sol.position.set(2, 4, 3); cena.add(hemi, sol);
  BICHOS.forEach(B => { const b = bicho(B.id); b.g.rotation.y = -.35; cena.add(b.g); ren.render(cena, cam); out[B.id] = ren.domElement.toDataURL('image/png'); cena.remove(b.g);
    b.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); });
  ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); return out; }
window.Ilhas3D = { criar, BICHOS, BIOMAS, retratos };
})();
