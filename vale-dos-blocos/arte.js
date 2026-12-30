'use strict';
// Arte do jogo: tudo é desenhado por código em telas pequenas (1 tile = 16 px).
const T = 16;
const CONTORNO = '#2b1a33';

// Cria um desenho w×h. `f` recebe r(cor,x,y,l,a) e d(cor,x,y,raio). Com contorno, a tela ganha 1px de cada lado.
function mk(w, h, f, contorno = false) {
  const o = contorno ? 1 : 0;
  const c = document.createElement('canvas');
  c.width = w + o * 2; c.height = h + o * 2;
  const g = c.getContext('2d');
  const r = (cor, x, y, l = 1, a = 1) => { g.fillStyle = cor; g.fillRect(x + o, y + o, l, a); };
  const d = (cor, x, y, raio) => {
    for (let j = -Math.ceil(raio); j <= raio; j++) for (let i = -Math.ceil(raio); i <= raio; i++)
      if (i * i + j * j <= raio * raio + 0.6) r(cor, Math.round(x + i), Math.round(y + j));
  };
  f(r, d, g);
  if (contorno) {
    const im = g.getImageData(0, 0, c.width, c.height), A = im.data, W = c.width, H = c.height;
    const cheio = (x, y) => x >= 0 && y >= 0 && x < W && y < H && A[(y * W + x) * 4 + 3] > 200;
    g.fillStyle = CONTORNO;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (!cheio(x, y) && (cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1))) g.fillRect(x, y, 1, 1);
  }
  return c;
}
// Número "aleatório" fixo por posição, para o cenário ser sempre igual.
const ruido = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };

// ---------- Minerais ---------- [escuro, médio, claro]
const COR = {
  quartzo: ['#a79bc0', '#ded3ee', '#ffffff'], cobre: ['#96441f', '#d9773a', '#ffb878'], ferro: ['#6d4a4a', '#a8807a', '#dcc0b4'],
  ouro: ['#b87514', '#f5c02c', '#fff09a'], carvao: ['#17151f', '#34313f', '#5e5a70'], ametista: ['#6a2ea8', '#a65be0', '#e2b4ff'],
  topazio: ['#c06a10', '#ffa927', '#ffe58c'], aguamarinha: ['#2a8fa8', '#66d3e0', '#d2fbff'], malaquita: ['#0f6b4c', '#22a873', '#83e8b4'],
  fluorita: ['#4b56b8', '#7fa0f2', '#c4f0e0'], esmeralda: ['#0a7a3c', '#1fc763', '#a4ffb8'], opala: ['#c08fb0', '#f4dcea', '#a8f4e4'],
  rubi: ['#8f0f35', '#e62a55', '#ff9fae'], turmalina: ['#0878a0', '#10c8e0', '#9afff2'], diamante: ['#7fb2d8', '#d0f0ff', '#ffffff'],
  coracao: ['#c22a78', '#ff6fa8', '#ffe0ee'],
};
const mapa = (linhas, [e, m, c]) => mk(14, 14, r => {
  const px = Math.floor((14 - linhas[0].length) / 2), py = Math.floor((14 - linhas.length) / 2);
  linhas.forEach((l, y) => [...l].forEach((ch, x) => { const k = { e, m, c, w: '#fff' }[ch]; if (k) r(k, x + px, y + py); }));
}, true);
const LAPIDADA = ['..ccmmmm..', '.cwcmmmme.', 'cwccmmmmee', 'ccccmmmmee', 'eeeeeeeeee', '.cmmmmmee.', '..cmmmme..', '...cmme...', '....me....'];
const PRISMA = ['.....cc...', '....cwme..', '....cwme..', '.cc.cwme..', 'cwmecwme..', 'cwmecwmecc', 'cwmecwmecm', 'cwmecwmecm', 'ccmecmmecm', '.meemmeeme'];
const PEPITA = ['...ccmm...', '.ccwmmmm..', '.cwwmmcmme', 'ccmmmmmmme', 'cmmmcmmmee', 'mmmmmmmeee', '.mmemmeee.', '..eeeee...'];
const FORMA = { cobre: PEPITA, ferro: PEPITA, ouro: PEPITA, carvao: PEPITA, malaquita: PEPITA, opala: PEPITA, quartzo: PRISMA, ametista: PRISMA, aguamarinha: PRISMA, turmalina: PRISMA, fluorita: LAPIDADA, topazio: LAPIDADA, esmeralda: LAPIDADA, rubi: LAPIDADA, diamante: LAPIDADA, coracao: LAPIDADA };

// ---------- Ícones ----------
const IC = {};
for (const k in COR) IC[k] = mapa(FORMA[k], COR[k]);
for (const k of ['cobre', 'ferro', 'ouro']) {
  const [e, m, c] = COR[k];
  IC['barra_' + k] = mk(14, 14, r => { r(e, 1, 6, 12, 5); r(m, 2, 4, 11, 5); r(c, 3, 4, 9, 2); r('#fff', 4, 4, 3, 1); }, true);
}
for (const k in COR) if (!['cobre', 'ferro', 'ouro', 'carvao', 'coracao'].includes(k)) {
  const [e, m, c] = COR[k];
  IC['sc_' + k] = mk(14, 14, r => { r('#6b4a78', 2, 2, 10, 11); r('#8d66a0', 2, 2, 10, 3); r(e, 5, 7, 4, 4); r(m, 5, 6, 3, 4); r(c, 6, 6, 1, 3); r('#d8c0e4', 3, 3, 8, 1); }, true);
}
const planta2 = { // desenho do produto colhido
  nabo: (r, d) => { r('#3f9b3a', 5, 0, 2, 5); r('#62c24c', 8, 1, 2, 4); d('#e9dff0', 7, 8, 4); r('#b45fae', 3, 5, 9, 2); r('#fff', 5, 7, 2, 2); r('#e9dff0', 7, 12, 1, 2); },
  batata: (r, d) => { d('#a8713a', 8, 8, 4); d('#d49a56', 6, 7, 4); r('#efc088', 4, 5, 3, 2); r('#8a5828', 8, 9); r('#8a5828', 5, 9); r('#8a5828', 9, 6); },
  morango: (r, d) => { d('#c91f3c', 7, 7, 4); r('#ee4058', 4, 5, 5, 4); r('#c91f3c', 5, 11, 4, 1); r('#c91f3c', 6, 12, 2, 1); r('#ffd98a', 5, 6); r('#ffd98a', 8, 7); r('#ffd98a', 6, 9); r('#ffd98a', 9, 9); r('#4fae3e', 3, 2, 8, 2); r('#4fae3e', 6, 0, 2, 2); },
  tomate: (r, d) => { d('#c9302a', 7, 8, 5); d('#ee5a40', 6, 7, 3); r('#ffc0a0', 4, 5, 2, 2); r('#3f9b3a', 4, 2, 6, 2); r('#3f9b3a', 6, 1, 2, 1); },
  milho: (r) => { r('#e8a820', 5, 1, 5, 11); r('#ffdc50', 5, 1, 3, 10); for (let i = 2; i < 11; i += 2) r('#c8860f', 5, i, 5, 1); r('#4fae3e', 3, 6, 2, 7); r('#3a8a30', 10, 6, 2, 7); r('#4fae3e', 5, 11, 5, 2); },
  melao: (r, d) => { d('#3f9e58', 7, 8, 5); d('#74cf74', 6, 7, 3); r('#2c7a44', 3, 4, 1, 8); r('#2c7a44', 7, 3, 1, 10); r('#2c7a44', 10, 4, 1, 8); r('#7a5a2c', 6, 1, 2, 2); },
  abobora: (r, d) => { d('#d8661a', 4, 8, 4); d('#d8661a', 10, 8, 4); d('#f98f2e', 7, 8, 4); r('#ffbf6e', 5, 5, 2, 3); r('#b04c10', 4, 6, 1, 5); r('#b04c10', 10, 6, 1, 5); r('#4a7a2c', 6, 1, 3, 3); },
  uva: (r, d) => { for (const [x, y] of [[3, 4], [7, 4], [11, 4], [5, 7], [9, 7], [7, 10]]) { d('#6a2c90', x, y, 2); r('#b47ad8', x - 1, y - 1); } r('#4fae3e', 6, 0, 4, 2); },
  neve: (r, d) => { d('#8fc4dc', 7, 8, 5); d('#d6f2fa', 7, 7, 4); d('#fff', 6, 6, 2); r('#5fa0bc', 7, 6, 1, 7); r('#5fa0bc', 4, 9, 2, 1); r('#5fa0bc', 9, 8, 2, 1); },
};
for (const k in planta2) {
  IC[k] = mk(14, 14, planta2[k], true);
  IC['s_' + k] = mk(14, 14, (r, d, g) => { r('#e8c48c', 2, 1, 10, 12); r('#c99a5c', 2, 1, 10, 2); r('#fff2d6', 3, 4, 8, 8); g.drawImage(IC[k], 4, 5, 8, 8); }, true);
}
Object.assign(IC, {
  madeira: mk(14, 14, (r, d) => { r('#7a4a24', 1, 5, 11, 6); r('#a86a36', 1, 5, 11, 3); r('#5c3418', 3, 9, 5, 1); d('#e2b070', 11, 8, 2); r('#a86a36', 11, 8); }, true),
  pedra: mk(14, 14, (r, d) => { d('#7a7488', 8, 8, 4); d('#a39db2', 6, 7, 4); r('#d0cbdc', 4, 4, 4, 2); }, true),
  fibra: mk(14, 14, r => { r('#3f8b34', 6, 3, 2, 10); r('#62b84a', 3, 4, 2, 8); r('#62b84a', 9, 2, 2, 10); r('#94dc6a', 3, 3, 1, 4); r('#94dc6a', 10, 1, 1, 4); r('#c99a5c', 3, 8, 8, 2); }, true),
  geodo: mk(14, 14, (r, d) => { d('#6a5a6a', 7, 7, 6); d('#8d7a88', 6, 6, 4); d('#3a2348', 8, 8, 3); r('#d88cff', 7, 7, 2, 2); r('#fff', 7, 7); r('#a65be0', 9, 9, 2, 1); }, true),
  gosma: mk(14, 14, (r, d) => { d('#3a9e6a', 7, 8, 5); d('#74e09a', 6, 7, 3); r('#e0ffe8', 4, 5, 2, 2); }, true),
  cogumelo: mk(14, 14, (r, d) => { r('#f0dcc0', 5, 7, 4, 6); d('#c83c50', 7, 5, 5); r('#00000000', 2, 9, 1, 1); r('#f0dcc0', 5, 8, 4, 5); r('#fff', 4, 3, 2, 2); r('#fff', 9, 4, 2, 2); r('#fff', 7, 1, 2, 1); }, true),
  flor: mk(14, 14, (r, d) => { r('#3f9b3a', 6, 7, 2, 7); r('#62c24c', 8, 10, 3, 2); for (const [x, y] of [[4, 4], [10, 4], [7, 2], [5, 7], [9, 7]]) d('#ff8fb8', x, y, 2); d('#ffdc50', 7, 5, 1); }, true),
  pao: mk(14, 14, (r, d) => { d('#b8702c', 4, 7, 4); d('#b8702c', 10, 7, 4); r('#b8702c', 4, 3, 6, 9); r('#e8a858', 2, 4, 9, 4); r('#ffe0a8', 4, 4, 1, 4); r('#ffe0a8', 7, 4, 1, 4); r('#ffe0a8', 10, 5, 1, 3); }, true),
  sopa: mk(14, 14, r => { r('#8a3f5a', 1, 6, 12, 3); r('#8a3f5a', 2, 9, 10, 2); r('#6a2c44', 4, 11, 6, 2); r('#ffb050', 2, 5, 10, 2); r('#ee5a40', 4, 5, 2, 1); r('#62c24c', 8, 5, 2, 1); r('#fff', 5, 0, 1, 3); r('#fff', 8, 1, 1, 3); }, true),
  po: mk(14, 14, r => { r('#c0a0d8', 2, 5, 10, 8); r('#e0c8f0', 2, 5, 4, 8); r('#8a6aa8', 4, 3, 6, 2); r('#fff', 7, 8, 1, 1); r('#ffdc50', 9, 10, 1, 1); r('#ffdc50', 5, 7, 1, 1); }, true),
  bomba: mk(14, 14, (r, d) => { d('#2c2838', 6, 8, 5); r('#6a6480', 3, 5, 3, 2); r('#c99a5c', 9, 2, 1, 3); r('#ffdc50', 10, 0, 2, 2); r('#ff6a30', 11, 1, 2, 2); }, true),
  aspersor: mk(14, 14, (r, d) => { r('#7a5a50', 5, 8, 4, 5); r('#d9773a', 2, 5, 10, 3); r('#ffb878', 2, 5, 10, 1); d('#a8807a', 7, 3, 2); r('#66d3e0', 1, 2, 1, 2); r('#66d3e0', 12, 2, 1, 2); }, true),
  aspersor2: mk(14, 14, (r, d) => { r('#a86a14', 5, 8, 4, 5); r('#f5c02c', 1, 5, 12, 3); r('#fff09a', 1, 5, 12, 1); d('#a65be0', 7, 3, 2); r('#66d3e0', 0, 1, 1, 3); r('#66d3e0', 13, 1, 1, 3); }, true),
  moeda: mk(12, 12, (r, d) => { d('#c8860f', 6, 6, 5); d('#ffd040', 5, 5, 4); r('#fff2a0', 3, 3, 2, 4); r('#c8860f', 6, 4, 2, 5); }, true),
});
// Ferramentas: a cabeça muda de cor conforme o nível.
const METAL = [['#6e6a7c', '#b4b0c2', '#e6e4ee'], COR.cobre, ['#7a7f94', '#c2cbe0', '#ffffff'], COR.ouro];
const cabo = r => { for (let i = 0; i < 9; i++) { r('#8a5428', 2 + i, 11 - i, 2, 2); r('#c98a4c', 2 + i, 11 - i); } };
const FERR = {
  enxada: ([e, m, c]) => mk(14, 14, r => { cabo(r); r(m, 6, 1, 6, 3); r(c, 6, 1, 6, 1); r(e, 5, 3, 2, 3); }, true),
  regador: ([e, m, c]) => mk(14, 14, r => { r(m, 4, 5, 7, 8); r(c, 4, 5, 2, 8); r(e, 9, 6, 2, 7); r(m, 1, 5, 2, 2); r(m, 2, 7, 2, 2); r(e, 5, 2, 5, 1); r(e, 10, 3, 1, 2); r(e, 12, 6, 1, 5); r(e, 11, 6); r(e, 11, 10); r('#66d3e0', 5, 5, 5, 1); }, true),
  picareta: ([e, m, c]) => mk(14, 14, r => { cabo(r); r(m, 4, 0, 6, 2); r(c, 4, 0, 6, 1); r(m, 9, 1, 3, 3); r(m, 11, 3, 2, 6); r(e, 12, 4, 1, 6); r(e, 2, 1, 2, 2); }, true),
  machado: ([e, m, c]) => mk(14, 14, r => { cabo(r); r(m, 6, 0, 5, 5); r(c, 5, 0, 2, 6); r(e, 9, 3, 3, 3); }, true),
  espada: ([e, m, c]) => mk(14, 14, r => { for (let i = 0; i < 9; i++) { r(m, 4 + i, 8 - i, 2, 2); r(c, 4 + i, 8 - i); r(e, 5 + i, 9 - i); } r('#c8860f', 2, 7, 2, 2); r('#c8860f', 5, 10, 2, 2); r('#ffd040', 3, 8, 3, 3); r('#8a5428', 1, 11, 2, 2); }, true),
};
FERR.vara = ([e, m, c]) => mk(14, 14, r => { for (let i = 0; i < 12; i++) r(i < 4 ? '#8a5428' : '#c98a4c', 1 + i, 12 - i, i < 4 ? 2 : 1, 2); r(m, 3, 8, 3, 3); r(c, 3, 8, 2, 1); r(e, 5, 10); r('#e8e4f0', 13, 1, 1, 8); r('#e62a55', 12, 9, 2, 2); }, true);
const FICONE = {};
for (const k in FERR) FICONE[k] = METAL.map(FERR[k]);
const _url = new Map();
const urlDe = c => { if (!_url.has(c)) _url.set(c, c.toDataURL()); return _url.get(c); };

// ---------- Gente ----------
function pessoa(p) {
  const out = {};
  for (const dir of ['b', 'c', 'l']) out[dir] = [0, 1, 2].map(f => mk(14, 22, r => {
    const a = f === 1 ? 2 : 0, b = f === 2 ? 2 : 0;
    r(p.calca, 4, 16, 3, 4 - a); r(p.calca2, 7, 16, 3, 4 - b);
    r('#4a2c30', 4, 19 - a, 3, 2); r('#4a2c30', 7, 19 - b, 3, 2);
    if (dir === 'l') {
      r(p.camisa, 4, 11, 6, 5); r(p.calca, 5, 13, 5, 4); r(p.camisa2, 5 + (f === 1 ? 2 : f === 2 ? -1 : 0), 11, 3, 4); r(p.pele, 5 + (f === 1 ? 2 : f === 2 ? -1 : 0), 15, 3, 1);
      r(p.pele, 4, 5, 7, 6); r(p.cabelo, 2, 4, 4, 7); r(CONTORNO, 9, 7, 1, 2); r(p.pele2, 8, 9, 2, 1);
    } else {
      r(p.camisa, 3, 11, 8, 5); r(p.calca, 4, 13, 6, 4);
      if (dir === 'b') { r(p.calca, 4, 11, 1, 3); r(p.calca, 9, 11, 1, 3); r('#ffd040', 4, 13); r('#ffd040', 9, 13); }
      r(p.camisa2, 2, 11, 2, 4 - a / 2); r(p.camisa2, 10, 11, 2, 4 - b / 2); r(p.pele, 2, 14 - a / 2, 2, 1); r(p.pele, 10, 14 - b / 2, 2, 1);
      r(p.pele, 3, 5, 8, 6); r(p.cabelo, 2, 4, 2, 6); r(p.cabelo, 10, 4, 2, 6);
      if (dir === 'c') r(p.cabelo, 3, 4, 8, 6);
      else { r(CONTORNO, 4, 7, 1, 2); r(CONTORNO, 9, 7, 1, 2); r(p.pele2, 3, 9, 2, 1); r(p.pele2, 9, 9, 2, 1); r('#a04848', 6, 9, 2, 1); }
    }
    if (p.capacete) {
      r('#e09a18', 2, 3, 10, 2); r('#ffc83c', 3, 0, 8, 4); r('#ffeb98', 4, 0, 3, 2); r('#c87c10', dir === 'l' ? 3 : 2, 4, 10, 1);
      if (dir === 'b') { r('#fff', 6, 1, 2, 2); r('#8ff0ff', 5, 2, 1, 1); r('#8ff0ff', 8, 2, 1, 1); }
      if (dir === 'l') { r('#fff', 10, 1, 2, 2); }
    } else if (p.palha) { r('#c99a3c', 0, 4, 14, 1); r('#f0cc6c', 0, 3, 14, 1); r('#f0cc6c', 3, 0, 8, 3); r('#ffe8a0', 4, 0, 4, 1); r('#c8502c', 3, 2, 8, 1); if (p.barba && dir === 'b') { r(p.cabelo, 4, 9, 6, 2); r('#a04848', 6, 9, 2, 1); }
    } else { r(p.cabelo, 2, 1, 10, 4); r(p.cabelo2, 4, 1, 5, 1); if (p.coque) r(p.cabelo, 5, -1, 4, 2); if (p.barba && dir === 'b') { r(p.cabelo, 3, 9, 8, 3); r('#a04848', 6, 10, 2, 1); } }
  }, true));
  return out;
}
const GENTE = {
  eu: pessoa({ capacete: 1, cabelo: '#7a3c28', pele: '#e8a878', pele2: '#e0866a', camisa: '#e8506a', camisa2: '#c23a56', calca: '#3f62b0', calca2: '#32508f' }),
  rosa: pessoa({ cabelo: '#8a2c50', cabelo2: '#c4527c', coque: 1, pele: '#c88458', pele2: '#d86a58', camisa: '#fff0d8', camisa2: '#e8cfa8', calca: '#d8508a', calca2: '#b83c70' }),
  bento: pessoa({ cabelo: '#d8d4e0', cabelo2: '#ffffff', barba: 1, pele: '#9a5c3c', pele2: '#b0603c', camisa: '#5a4458', camisa2: '#483448', calca: '#7a4a2c', calca2: '#5e3620' }),
  tiao: pessoa({ palha: 1, barba: 1, cabelo: '#4a3a3c', pele: '#7a4a30', pele2: '#94583c', camisa: '#3f9ed8', camisa2: '#2f7cb0', calca: '#c8a468', calca2: '#a88448' }),
  iris: pessoa({ cabelo: '#1f2450', cabelo2: '#4c58a8', pele: '#f0c09a', pele2: '#f09a88', camisa: '#38b0a8', camisa2: '#2a8a88', calca: '#6a48a8', calca2: '#543888' }),
};

// ---------- Estações ----------
const PAL = [
  { g: ['#79c453', '#8bd35e', '#66b04a', '#a5e272'], folha: ['#2f7a48', '#46a354', '#7ccf62'], flor: ['#ff8fc0', '#ffffff', '#ffe060'] },
  { g: ['#5cb548', '#6fc552', '#4a9f42', '#90da60'], folha: ['#1f6a44', '#2f9150', '#58bb58'], flor: ['#ffd040', '#ff7858', '#ffffff'] },
  { g: ['#d2a04a', '#deb058', '#bd8a40', '#efc870'], folha: ['#a83c28', '#dd6a2c', '#ffa83c'], flor: ['#c8502c', '#8a3c50', '#ffe08a'] },
  { g: ['#dfe8f6', '#edf4fc', '#c9d6ec', '#ffffff'], folha: ['#5a86a0', '#a4c8dc', '#f4fbff'], flor: ['#b8cce8', '#b8cce8', '#ffffff'] },
];
const ARV = PAL.map((p, est) => [0, 1].map(tipo => mk(32, 44, (r, d) => {
  const [e, m, c] = p.folha;
  r('#5e3620', 13, 30, 6, 13); r('#8a5630', 13, 30, 3, 13); r('#5e3620', 11, 41, 10, 2);
  if (tipo === 0) {
    d(e, 16, 20, 12); d(e, 8, 23, 7); d(e, 24, 23, 7);
    d(m, 14, 16, 10); d(m, 8, 21, 6); d(m, 22, 20, 6);
    d(c, 11, 11, 5); d(c, 6, 18, 3); d(c, 19, 14, 3);
    for (let i = 0; i < 16; i++) r(i % 3 ? m : e, 5 + Math.floor(ruido(i, 1) * 22), 10 + Math.floor(ruido(i, 2) * 16), 2, 1);
    if (est === 0) for (let i = 0; i < 9; i++) r('#ffc0dc', 6 + Math.floor(ruido(i, 5) * 20), 7 + Math.floor(ruido(i, 6) * 18), 2, 2);
  } else for (let k = 0; k < 4; k++) {
    const y0 = 2 + k * 8, larg = 5 + k * 3;
    for (let y = 0; y < 11; y++) { const l = Math.round(2 + larg * y / 10); r(est === 2 ? '#2a5a48' : e, 16 - l, y0 + y, l * 2, 1); r(est === 2 ? '#3f7a54' : m, 16 - l, y0 + y, l, 1); if (y > 7) r(est === 2 ? '#74a860' : c, 16 - l, y0 + y, Math.max(1, l - 5), 1); }
  }
}, true)));
const OBJ = {
  mato: PAL.map(p => mk(14, 12, r => { const [e, m, c] = p.folha; r(e, 2, 5, 2, 7); r(m, 5, 2, 2, 10); r(e, 8, 4, 2, 8); r(m, 11, 6, 2, 6); r(c, 5, 2, 1, 4); r(c, 11, 6, 1, 2); r(m, 0, 8, 2, 4); }, true)),
  caixa: mk(16, 18, r => { r('#7a4a24', 0, 5, 16, 13); r('#a86a36', 1, 6, 14, 11); r('#7a4a24', 1, 11, 14, 1); r('#d08c4c', 0, 2, 16, 5); r('#f0b46c', 0, 2, 16, 1); r('#ffd040', 6, 7, 4, 4); }, true),
  mural: mk(22, 24, r => { r('#6a3f20', 2, 8, 2, 16); r('#6a3f20', 18, 8, 2, 16); r('#8a5630', 0, 2, 22, 15); r('#c98a4c', 2, 4, 18, 11); r('#d8508a', 0, 0, 22, 3); r('#fff', 4, 5, 6, 7); r('#ffe8a8', 12, 6, 6, 7); r('#e62a55', 6, 5); r('#e62a55', 14, 6); r('#9a94a8', 5, 7, 4, 1); r('#9a94a8', 5, 9, 3, 1); r('#9a94a8', 13, 9, 4, 1); }, true),
  poste: mk(8, 28, r => { r('#4a3a5a', 3, 8, 2, 20); r('#4a3a5a', 1, 26, 6, 2); r('#4a3a5a', 0, 0, 8, 2); r('#ffe890', 1, 2, 6, 6); r('#fff', 2, 3, 2, 3); r('#4a3a5a', 1, 8, 6, 1); }, true),
  bau: mk(16, 14, r => { r('#7a3c5a', 0, 2, 16, 12); r('#a8547c', 1, 3, 14, 4); r('#ffd040', 0, 7, 16, 1); r('#ffd040', 7, 6, 3, 4); r('#ffd040', 0, 2, 1, 12); r('#ffd040', 15, 2, 1, 12); }, true),
  escDesce: mk(16, 16, r => { r('#120a1c', 0, 0, 16, 16); r('#8a5630', 3, 0, 2, 16); r('#8a5630', 11, 0, 2, 16); for (let i = 2; i < 16; i += 4) r('#d08c4c', 3, i, 10, 2); }),
  escSobe: mk(16, 28, r => { r('#8a5630', 3, 0, 2, 28); r('#8a5630', 11, 0, 2, 28); for (let i = 2; i < 28; i += 4) r('#d08c4c', 3, i, 10, 2); }, true),
  coracao: mk(44, 56, r => {
    const f = (x, y, l, a, [e, m, c]) => { for (let j = 0; j < a; j++) { const k = Math.min(l / 2, 1 + j * 0.9), v = Math.max(1, Math.floor(k)); r(e, x - v, y + j, v * 2, 1); r(m, x - v, y + j, v + 1, 1); r(c, x - v, y + j, Math.max(1, Math.floor(v / 2)), 1); } r('#fff', x - 1, y + 4, 1, Math.floor(a / 2)); };
    f(9, 26, 11, 30, COR.ametista); f(36, 22, 12, 34, COR.turmalina); f(22, 1, 20, 55, COR.coracao);
  }, true),
};
// Pedras: tom da rocha por região + veio do mineral
const ROCHA = [['#6e5a5c', '#97807c', '#c4ac9c'], ['#56749a', '#84a8c8', '#c4e2f0'], ['#5c2c3c', '#8a4448', '#c47058'], ['#79718a', '#a29bb2', '#d2cddd']];
const _pedra = {};
function pedra(regiao, min) {
  const k = regiao + '|' + (min || '');
  if (_pedra[k]) return _pedra[k];
  const [e, m, c] = ROCHA[regiao];
  return _pedra[k] = mk(14, 14, (r, d) => {
    d(e, 7, 9, 5); r(e, 1, 9, 12, 5); d(m, 6, 7, 5); r(m, 2, 9, 8, 3); r(c, 4, 2, 5, 2); r(c, 2, 4, 3, 3); r(e, 8, 6, 1, 3); r(e, 7, 9, 2, 1);
    if (!min) return;
    if (min === 'geodo') { d('#3a2348', 7, 8, 3); r('#d88cff', 5, 7, 2, 3); r('#fff', 6, 7); r('#a65be0', 8, 8, 2, 2); return; }
    const [E, M, C] = COR[min];
    if (FORMA[min] === PEPITA) for (const [x, y] of [[4, 5], [9, 4], [6, 9], [10, 9]]) { r(E, x, y, 3, 3); r(M, x, y, 2, 2); r(C, x, y); }
    else for (const [x, y, a] of [[3, 3, 7], [7, 0, 10], [10, 5, 6]]) { r(E, x + 1, y + 1, 2, a); r(M, x, y + 1, 2, a); r(C, x, y, 1, a); r('#fff', x, y + 1); }
  }, true);
}

// ---------- Plantas crescendo ----------
const _planta = {};
function planta(id, est) { // est 0..3
  const k = id + est;
  if (_planta[k]) return _planta[k];
  if (id.startsWith('sc_')) {
    const [e, m, c] = COR[id.slice(3)];
    return _planta[k] = mk(14, 20, r => {
      const f = (x, a) => { r(e, x + 1, 20 - a, 2, a); r(m, x, 21 - a, 2, a - 1); r(c, x, 20 - a, 1, a - 1); r('#fff', x, 21 - a, 1, Math.ceil(a / 4)); };
      if (est === 0) { r(m, 4, 18, 2, 2); r(m, 8, 17, 2, 2); } else { f(6, [0, 7, 11, 17][est]); if (est > 1) { f(2, [0, 0, 6, 11][est]); f(10, [0, 0, 5, 9][est]); } if (est > 2) { f(4, 7); f(8, 6); } }
    }, est > 0);
  }
  const alto = ['milho', 'tomate', 'uva'].includes(id);
  return _planta[k] = mk(14, 20, (r, d, g) => {
    const E = '#2f7a3a', M = '#4aa845', C = '#8ada5c';
    if (est === 0) { for (const [x, y] of [[4, 17], [8, 16], [6, 19], [10, 18]]) r('#f0dca8', x, y, 2, 1); return; }
    if (est === 1) { r(E, 6, 16, 2, 4); r(M, 3, 14, 4, 2); r(C, 7, 13, 4, 2); return; }
    const t = est === 2 ? 0 : 1;
    if (alto) { const y = 8 - t * 6; r(E, 6, y, 2, 20 - y); for (let i = y + 1; i < 18; i += 4) { r(M, 2, i, 5, 2); r(C, 7, i + 2, 5, 2); r(M, 1, i + 1, 2, 2); } }
    else { d(E, 7, 16, 4 + t); d(M, 6, 14, 3 + t); d(M, 10, 15, 2 + t); r(C, 3, 12 - t, 4, 2); r(C, 8, 12, 3, 1); }
    if (est === 3) {
      if (alto) { g.drawImage(IC[id], 0, 5, 9, 9); g.drawImage(IC[id], 6, 10, 9, 9); }
      else if (id === 'morango') { g.drawImage(IC[id], 0, 11, 8, 8); g.drawImage(IC[id], 7, 11, 8, 8); }
      else g.drawImage(IC[id], 1, 7, 13, 13);
    }
  }, est > 0);
}

// ---------- Construções (5 tiles de largura) ----------
function casa({ telhado: [e, m, c], parede: [pe, pm], placa, chamine }) {
  return mk(80, 78, (r, d, g) => {
    if (chamine) { r('#6a5a6a', 60, 2, 9, 20); r('#8d7a88', 60, 2, 4, 20); r('#4a3a50', 58, 1, 13, 3); }
    r(pe, 5, 38, 70, 38); r(pm, 5, 38, 66, 38);
    for (let y = 43; y < 74; y += 6) r(pe, 5, y, 70, 1);
    r('#6e5a6a', 4, 73, 72, 5); for (let x = 5; x < 75; x += 8) r('#94808c', x, 73, 6, 3);
    for (let y = 0; y < 34; y++) { // telhado em trapézio com telhas
      const x = Math.max(0, 12 - Math.floor(y * 0.6)), l = 80 - x * 2, faixa = Math.floor(y / 5);
      r(faixa % 2 ? m : c, x, 8 + y, l, 1); if (y % 5 === 4) r(e, x, 8 + y, l, 1);
      else for (let k = x + (faixa % 2) * 4; k < x + l; k += 8) r(e, k, 8 + y, 1, 1);
      r(e, x + l - 4, 8 + y, 4, 1);
    }
    r('#00000033', 5, 42, 70, 3); r(e, 0, 40, 80, 2);
    r('#4a2c30', 32, 50, 16, 26); r('#a8623a', 34, 52, 12, 24); r('#c98050', 34, 52, 5, 24); r('#ffd040', 43, 63, 2, 2);
    for (const x of [11, 55]) { r('#4a2c30', x, 50, 15, 14); r('#7fd0e8', x + 2, 52, 11, 10); r('#d8f8ff', x + 2, 52, 4, 5); r('#4a2c30', x + 7, 52, 1, 10); r('#4a2c30', x + 2, 56, 11, 1); r('#8a5630', x - 1, 64, 17, 3); for (let i = 0; i < 5; i++) r(['#ff8fb8', '#ffd040', '#fff'][i % 3], x + i * 3 + 1, 62, 2, 2); }
    if (placa) { r('#4a2c30', 30, 26, 20, 19); r('#e8c48c', 31, 27, 18, 17); g.drawImage(placa, 33, 29); }
  }, true);
}
const CASAS = {
  casa: casa({ telhado: ['#a82c4c', '#d8506a', '#ee7484'], parede: ['#d8b088', '#f0d0a8'], chamine: 1 }),
  loja: casa({ telhado: ['#c07010', '#f0a030', '#ffc458'], parede: ['#e8d8c8', '#fff4e4'], placa: IC.nabo }),
  forja: casa({ telhado: ['#3c3450', '#5a5074', '#746a90'], parede: ['#8a7078', '#a88c90'], placa: FICONE.picareta[2], chamine: 1 }),
  museu: casa({ telhado: ['#4c2c88', '#7848b8', '#9c6cd8'], parede: ['#b8c0dc', '#dce4f4'], placa: IC.ametista }),
};
const BOCA = mk(48, 44, (r, d) => {
  d('#5c4a5c', 24, 24, 22); r('#5c4a5c', 2, 24, 44, 20); d('#7c687a', 22, 23, 20); r('#7c687a', 2, 24, 40, 20);
  d('#160c22', 24, 27, 15); r('#160c22', 9, 27, 31, 17); r('#6a3f20', 8, 18, 4, 26); r('#6a3f20', 36, 18, 4, 26); r('#8a5630', 5, 15, 38, 5); r('#c98a4c', 5, 15, 38, 1);
  r('#ffe890', 22, 20, 4, 5); r('#4a3a5a', 22, 19, 4, 1); r('#8a5630', 16, 40, 2, 4); r('#8a5630', 30, 40, 2, 4); r('#b4b0c2', 12, 41, 24, 1);
  for (const [x, y, a, k] of [[1, 32, 12, 'ametista'], [43, 34, 10, 'turmalina'], [5, 37, 7, 'rubi'], [40, 38, 6, 'topazio']]) { const [E, M, C] = COR[k]; r(E, x + 1, y, 3, a); r(M, x, y + 1, 3, a - 1); r(C, x, y + 1, 1, a - 1); }
});

// ---------- Bichos da mina ----------
const gosma = (e, m, c) => [0, 1].map(f => mk(16, 13, (r, d) => { const y = f * 3; r(e, 1, 6 + y, 14, 7 - y); d(m, 8, 7 + y / 2, 5); r(m, 2, 7 + y, 12, 5 - y); r(c, 4, 4 + y, 4, 2); r(CONTORNO, 5, 7 + y / 2, 1, 2); r(CONTORNO, 10, 7 + y / 2, 1, 2); }, true));
const BICHO = {
  gosma: gosma('#2f8a5c', '#58d08a', '#c4ffd8'), gelo: gosma('#3a78b8', '#7cc4f0', '#e0faff'), magma: gosma('#a82818', '#ff7830', '#ffe080'),
  morcego: [0, 1].map(f => mk(18, 12, (r, d) => { d('#5a3c80', 9, 6, 3); r('#7a58a8', 7, 4, 3, 3); r('#5a3c80', 6, 1, 2, 3); r('#5a3c80', 11, 1, 2, 3); const y = f ? 6 : 1; r('#46306a', 1, y, 5, 3); r('#46306a', 13, y, 5, 3); r('#46306a', 4, 5, 3, 2); r('#46306a', 12, 5, 3, 2); r('#ffd040', 8, 6); r('#ffd040', 11, 6); }, true)),
};

// ---------- Peixes, criação e companhia ----------
const peixe = (e, m, c, listra, gordo = 0) => mk(14, 14, (r, d) => {
  d(e, 6, 8, 3 + gordo); d(m, 6, 7, 3 + gordo); r(m, 2, 6, 9, 3); r(e, 10, 5, 1, 5); r(m, 11, 4, 2, 3); r(e, 11, 8, 2, 3); r(c, 4, 9, 5, 1); r(e, 5, 3 - gordo, 4, 1);
  r('#fff', 3, 6, 2, 2); r(CONTORNO, 3, 7); if (listra) for (const x of [6, 8, 10]) r(listra, x, 5, 1, 4);
}, true);
Object.assign(IC, {
  lambari: peixe('#8a94a8', '#c8d4e4', '#fff', '#e8a83c'), tilapia: peixe('#6a6a78', '#a09cae', '#dcd8e4', null, 1), traira: peixe('#4a3c30', '#84705a', '#c4b090', '#4a3c30'), tucunare: peixe('#a87c10', '#f0c838', '#fff4b0', '#3c4a2c', 1),
  dourado: peixe('#c86c08', '#ffb020', '#fff0a0', '#e88410', 1), pintado: peixe('#5c6070', '#aeb4c0', '#f4f4f8', '#2c2c3c'), pirarucu: peixe('#7a2430', '#5c8478', '#d8e0c8', '#d8384c', 1), peixe_cristal: peixe('#8a3cc8', '#7ae4f0', '#fff', '#ff8fc8', 1),
  ovo: mk(14, 14, (r, d) => { d('#e0b88c', 7, 8, 4); r('#e0b88c', 5, 2, 5, 4); d('#fce4c4', 6, 7, 3); r('#fff', 5, 4, 2, 3); }, true),
  leite: mk(14, 14, r => { r('#c8d4e8', 4, 4, 7, 9); r('#fff', 4, 5, 5, 8); r('#c8d4e8', 5, 1, 5, 3); r('#4a8ae0', 5, 0, 5, 2); r('#4a8ae0', 4, 8, 7, 3); }, true),
  paodequeijo: mk(14, 14, (r, d) => { d('#c88a2c', 7, 8, 5); d('#f4c45c', 6, 7, 4); r('#fff0b0', 4, 5, 3, 2); r('#c88a2c', 8, 7); r('#c88a2c', 5, 9); r('#c88a2c', 9, 10); }, true),
  moqueca: mk(14, 14, r => { r('#4a3438', 1, 6, 12, 5); r('#6a4c50', 1, 6, 4, 5); r('#4a3438', 3, 11, 8, 2); r('#f08428', 2, 4, 10, 3); r('#fff', 4, 4, 3, 2); r('#e02c34', 8, 5, 2, 1); r('#58b848', 7, 4); r('#58b848', 10, 5); r('#4a3438', 0, 6, 14, 1); r('#fff', 5, 0, 1, 3); r('#fff', 9, 0, 1, 2); }, true),
  bolo: mk(14, 14, r => { r('#e8a830', 1, 6, 12, 6); r('#ffd868', 1, 4, 12, 3); r('#b87418', 1, 11, 12, 2); r('#fff4c0', 3, 4, 3, 1); r('#fff', 8, 5, 2, 1); r('#c88420', 6, 8, 1, 4); }, true),
  coracaozinho: mk(9, 8, r => { r('#ff5a78', 0, 1, 9, 3); r('#ff5a78', 1, 0, 3, 5); r('#ff5a78', 5, 0, 3, 5); r('#ff5a78', 1, 4, 7, 1); r('#ff5a78', 2, 5, 5, 1); r('#ff5a78', 3, 6, 3, 1); r('#ff5a78', 4, 7); r('#ffc0cc', 1, 1, 2, 2); }, true),
});
// Bichos de lado, olhando para a direita; dois quadros de passo
const BICHINHO = {
  galinha: [0, 1].map(f => mk(14, 13, (r, d) => { d('#f4ecf0', 6, 7, 3); r('#d4c4d4', 3, 9, 7, 2); r('#f4ecf0', 1, 4, 3, 4); r('#f4ecf0', 8, 2, 4, 6); r('#e62a45', 9, 0, 3, 2); r('#e62a45', 11, 6, 1, 2); r('#ffb020', 12, 4, 2, 1); r(CONTORNO, 10, 3); r('#d4c4d4', 4, 6, 4, 2); r('#ffb020', 5 - f, 11, 1, 2); r('#ffb020', 7 + f, 11, 1, 2); }, true)),
  vaca: [0, 1].map(f => mk(24, 18, r => { r('#f8f0ec', 2, 4, 15, 9); r('#d8c4c8', 2, 11, 15, 2); r('#4a3038', 4, 4, 5, 5); r('#4a3038', 12, 7, 4, 4); r('#f8f0ec', 16, 2, 6, 7); r('#4a3038', 16, 2, 2, 3); r('#f4a8b0', 19, 6, 4, 3); r(CONTORNO, 19, 4); r('#e8d8a0', 17, 0, 1, 2); r('#e8d8a0', 21, 0, 1, 2); r('#f4a8b0', 6, 13, 4, 1); for (const x of [3 + f, 7 - f, 12 + f, 15 - f]) { r('#f8f0ec', x, 13, 2, 4); r('#4a3038', x, 16, 2, 2); } r('#f8f0ec', 0, 5, 2, 5); r('#4a3038', 0, 9, 2, 2); }, true)),
  tatu: [0, 1].map(f => mk(20, 13, (r, d) => { d('#7a5a78', 8, 7, 5); r('#7a5a78', 2, 7, 13, 4); d('#a884a4', 7, 6, 4); for (const x of [4, 7, 10]) { r('#5c4060', x, 2, 1, 8); } r('#e8c0a0', 14, 6, 4, 3); r('#e8c0a0', 18, 8, 2, 1); r('#7a5a78', 14, 4, 2, 2); r(CONTORNO, 16, 6); r('#e8c0a0', 4 + f, 11, 2, 2); r('#e8c0a0', 11 - f, 11, 2, 2); r('#7a5a78', 0, 9, 3, 1); for (const [x, y, k] of [[5, 0, 'ametista'], [8, 0, 'turmalina'], [11, 1, 'topazio']]) { r(COR[k][1], x, y, 2, 3); r(COR[k][2], x, y, 1, 2); } }, true)),
  caramelo: [0, 1, 2].map(f => mk(18, 14, r => { const s = f === 2, C = '#dc9448', E = '#b06c2c', L = '#f8d4a0'; if (s) { r(C, 4, 5, 7, 8); r(E, 3, 10, 5, 3); r(L, 9, 7, 2, 5); r(C, 9, 10, 2, 4); r(C, 1, 10, 3, 2); } else { r(C, 3, 5, 10, 5); r(E, 3, 9, 9, 1); r(L, 10, 8, 3, 2); r(C, 0, 2 + f, 2, 4); r(C, 1, 5, 2, 2); for (const x of [3 + f, 5 - f, 9 + f, 12 - f]) r(x % 2 ? C : E, x, 10, 2, 4); } r(C, 10, 1, 5, 6); r(L, 13, 4, 4, 3); r('#2b1a33', 16, 4, 2, 1); r('#2b1a33', 13, 3); r(E, 9, 0, 2, 5); r('#e62a55', 9, 7, 4, 1); r('#ff7890', 14, 7, 2, s ? 2 : 1); }, true)),
};
OBJ.cerca = mk(16, 16, r => { r('#8a5630', 2, 0, 3, 16); r('#d08c4c', 2, 0, 1, 16); r('#8a5630', 11, 0, 3, 16); r('#d08c4c', 11, 0, 1, 16); r('#a86a36', 0, 4, 16, 3); r('#e8ac68', 0, 4, 16, 1); r('#a86a36', 0, 10, 16, 3); r('#e8ac68', 0, 10, 16, 1); });
OBJ.cercaV = mk(16, 16, r => { r('#a86a36', 7, 0, 3, 16); r('#e8ac68', 7, 0, 1, 16); r('#8a5630', 6, 5, 5, 10); r('#d08c4c', 6, 5, 2, 10); r('#e8ac68', 6, 4, 5, 2); });
OBJ.placa = mk(18, 20, r => { r('#6a3f20', 8, 10, 3, 10); r('#a86a36', 0, 1, 18, 11); r('#e8c48c', 1, 2, 16, 9); r('#8a5630', 4, 4, 10, 1); r('#8a5630', 4, 6, 8, 1); r('#8a5630', 4, 8, 6, 1); }, true);
CASAS.curral = casa({ telhado: ['#1f6a78', '#34a0a8', '#64ccc8'], parede: ['#a8502c', '#cc6c3c'], placa: IC.ovo });
const COROA = mk(14, 8, r => { r('#f5c02c', 0, 3, 14, 5); for (const x of [0, 6, 12]) r('#f5c02c', x, 0, 2, 4); r('#fff09a', 0, 3, 14, 1); r('#e62a55', 3, 5, 2, 2); r('#10c8e0', 9, 5, 2, 2); }, true);

// ---------- Chão ----------
const VW = 48, VH = 34; // vale
const G = { GRAMA: 0, CAMINHO: 1, AGUA: 2, PAREDAO: 3, PONTE: 4 };
const rioX = y => 20 + Math.round(Math.sin(y / 4) * 1.4);
function chaoDoVale() {
  const g = new Uint8Array(VW * VH), s = (x, y, v) => { if (x >= 0 && y >= 0 && x < VW && y < VH) g[y * VW + x] = v; };
  for (let y = 0; y < 5; y++) for (let x = 0; x < VW; x++) s(x, y, G.PAREDAO);
  for (let x = 7; x < 45; x++) { s(x, 12, G.CAMINHO); s(x, 13, G.CAMINHO); }
  for (const x of [7, 27, 33, 43]) for (let y = 10; y < 12; y++) s(x, y, G.CAMINHO);
  for (let y = 5; y < 12; y++) { s(37, y, G.CAMINHO); s(38, y, G.CAMINHO); }
  for (let y = 14; y < 26; y++) s(30 + Math.round(Math.sin(y / 3)), y, G.CAMINHO);
  for (let y = 0; y < VH; y++) for (let i = 0; i < 3; i++) s(rioX(y) + i, y, y === 12 || y === 13 ? G.PONTE : G.AGUA);
  return g;
}
function pintaVale(chao, est) {
  const p = PAL[est], at = (x, y) => x < 0 || y < 0 || x >= VW || y >= VH ? -1 : chao[y * VW + x];
  return mk(VW * T, VH * T, r => {
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
      const X = x * T, Y = y * T, v = at(x, y);
      // grama por baixo de tudo
      r(p.g[0], X, Y, T, T);
      for (let i = 0; i < 9; i++) { const a = Math.floor(ruido(x, y, i) * 15), b = Math.floor(ruido(y, x, i + 9) * 14); r(p.g[1 + i % 3], X + a, Y + b, i % 4 ? 1 : 3, i % 4 ? 2 : 1); }
      if (v === G.GRAMA && ruido(x, y, 40) > 0.86) { const a = 3 + Math.floor(ruido(x, y, 41) * 9), c = p.flor[Math.floor(ruido(x, y, 42) * 3)]; r(p.g[2], X + a, Y + 9, 1, 3); r(c, X + a - 1, Y + 7, 3, 1); r(c, X + a, Y + 6, 1, 3); r('#ffd040', X + a, Y + 7); }
      if (v === G.CAMINHO) {
        const [e, m, c] = est === 3 ? ['#a8a4b8', '#ccc8d8', '#e4e2ee'] : ['#c08a58', '#dcae76', '#f0ca94'];
        r(m, X, Y, T, T);
        for (let i = 0; i < 5; i++) r(i % 2 ? e : c, X + Math.floor(ruido(x, y, i + 20) * 13), Y + Math.floor(ruido(x, y, i + 30) * 14), 3, 1);
        const gr = q => q === G.GRAMA; // borda irregular
        for (let i = 0; i < T; i += 2) { const h = 1 + Math.floor(ruido(x * 16 + i, y, 3) * 3);
          if (gr(at(x, y - 1))) { r(p.g[0], X + i, Y, 2, h); r(e, X + i, Y + h, 2, 1); } if (gr(at(x, y + 1))) r(p.g[0], X + i, Y + T - h, 2, h);
          if (gr(at(x - 1, y))) r(p.g[0], X, Y + i, h, 2); if (gr(at(x + 1, y))) r(p.g[0], X + T - h, Y + i, h, 2); }
      }
      if (v === G.AGUA || v === G.PONTE) {
        const queda = y < 5;
        r(queda ? '#6cc8ec' : '#3f9ed8', X, Y, T, T);
        if (queda) for (let i = 0; i < 5; i++) r(i % 2 ? '#c8f2ff' : '#4aaee0', X + i * 3 + 1, Y, 1, T);
        else { r('#58b4e4', X + 2, Y + 4 + (x * 5) % 7, 7, 1); r('#3488c4', X + 7, Y + 11, 6, 1); }
        const terra = q => q !== G.AGUA && q !== G.PONTE && q !== -1;
        if (!queda) { if (terra(at(x - 1, y))) { r('#c8a070', X, Y, 2, T); r('#a8e4f8', X + 2, Y, 1, T); } if (terra(at(x + 1, y))) { r('#c8a070', X + T - 2, Y, 2, T); r('#a8e4f8', X + T - 3, Y, 1, T); } }
        if (y === 5) for (let i = 0; i < 6; i++) r('#fff', X + i * 3, Y + Math.floor(ruido(x, i) * 5), 2, 2);
      }
      if (v === G.PONTE) {
        r('#a86a36', X, Y, T, T); for (let i = 0; i < T; i += 4) { r('#d08c4c', X + i, Y, 3, T); r('#e8ac68', X + i, Y, 1, T); }
        if (y === 12) { r('#7a4a24', X, Y, T, 3); r('#c98a4c', X, Y, T, 1); } else { r('#7a4a24', X, Y + 13, T, 3); r('#c98a4c', X, Y + 12, T, 1); }
      }
      if (v === G.PAREDAO) {
        if (y === 0) { r(p.g[2], X, Y + 9, T, 3); }
        else {
          const [e, m, c] = est === 3 ? ['#6a7090', '#8c94b4', '#c0c8e0'] : ['#6a4c62', '#8c6a78', '#b89090'];
          r(y > 3 ? e : m, X, Y, T, T);
          for (let i = 0; i < 4; i++) { const a = Math.floor(ruido(x, y, i + 50) * 12), b = Math.floor(ruido(x, y, i + 60) * 12), l = 3 + Math.floor(ruido(x, y, i + 70) * 6); r(i % 2 ? c : e, X + a, Y + b, Math.min(l, T - a), 2); r(e, X + a, Y + b + 2, Math.min(l, T - a), 1); }
          if (ruido(x, 7) > 0.6) r(e, X + 6, Y, 2, T);
          if (y === 1) for (let i = 0; i < T; i += 2) { const h = 2 + Math.floor(ruido(x * 9 + i, 2) * 6); r(p.g[2], X + i, Y, 2, h); r(p.g[1], X + i, Y, 2, 1); }
          if (y === 4) { r('#4a3448', X, Y + 13, T, 3); }
          if (y > 1 && ruido(x, y, 88) > 0.87) { const [E, M, C] = COR[['ametista', 'quartzo', 'turmalina', 'rubi'][Math.floor(ruido(x, y, 89) * 4)]]; r(E, X + 6, Y + 4, 5, 8); r(M, X + 5, Y + 5, 4, 7); r(C, X + 5, Y + 4, 1, 7); r(M, X + 11, Y + 8, 2, 4); r('#fff', X + 6, Y + 5, 1, 2); }
        }
      }
    }
  });
}
const REG = [ // regiões da mina: chão, chão2, parede topo, parede frente, brilho
  ['#5c4450', '#6c5058', '#2a1c30', '#7c5c60', '#9c7870'], ['#3c5880', '#4a6c94', '#18243f', '#5c88b0', '#a8dcf0'], ['#4a2030', '#5c2a34', '#200c1c', '#8a3830', '#ff9040'],
];
function pintaMina(m) {
  const [a, b, topo, fr, br] = REG[m.reg], livre = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && m.g[y * m.w + x] === 1;
  return mk(m.w * T, m.h * T, r => {
    r(topo, 0, 0, m.w * T, m.h * T);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const X = x * T, Y = y * T;
      if (livre(x, y)) {
        r(a, X, Y, T, T);
        for (let i = 0; i < 5; i++) r(i % 2 ? b : topo + '55', X + Math.floor(ruido(x, y, i + m.n) * 13), Y + Math.floor(ruido(y, x, i + m.n) * 14), 3, 1);
        if (!livre(x, y - 1)) r('#00000044', X, Y, T, 4);
      } else if (livre(x, y + 1)) {
        r(fr, X, Y, T, T); r(br, X, Y, T, 2);
        for (let i = 0; i < 4; i++) r(i % 2 ? a : topo, X + Math.floor(ruido(x, y, i) * 11), Y + 3 + Math.floor(ruido(y, x, i) * 10), 4, 1);
      } else { if (livre(x, y - 1)) r(fr, X, Y, T, 2); if (livre(x - 1, y)) r(fr, X, Y, 2, T); if (livre(x + 1, y)) r(fr, X + T - 2, Y, 2, T); if (ruido(x, y, 5) > 0.7) r(fr + '55', X + 4, Y + 6, 6, 2); }
    }
  });
}
const SOLO = [false, true].map(mol => mk(T, T, r => { const [e, m, c] = mol ? ['#4a2c30', '#633c38', '#7a4c44'] : ['#8a5638', '#a86c46', '#c88a5c']; r(e, 0, 0, T, T); r(m, 1, 1, 14, 14); for (let y = 2; y < 14; y += 4) { r(c, 2, y, 12, 1); r(e, 2, y + 2, 12, 1); } }));
const LUZ = mk(128, 128, (r, d, g) => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 64); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.5, 'rgba(0,0,0,.65)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });

const _arteFer = (nome, cores) => FERR[nome](cores);

BICHINHO.cavalo = [0, 1].map(f => mk(28, 24, r => { const C = '#a8623a', E = '#7e4426', L = '#c88050'; r(C, 5, 9, 16, 7); r(L, 5, 9, 16, 1); r(E, 5, 15, 16, 1); r(C, 18, 3, 5, 9); r(C, 21, 3, 7, 5); r('#e8c8a8', 25, 5, 3, 3); r(CONTORNO, 23, 4); r('#3c2424', 17, 1, 3, 9); r(C, 21, 0, 2, 3); r('#3c2424', 2, 8, 3, 8); r('#c83c50', 10, 8, 6, 4); r('#ffd040', 10, 11, 6, 1); for (const x of [6 + f, 9 - f, 16 + f, 19 - f]) { r(x % 2 ? C : E, x, 16, 2, 6); r('#3c2424', x, 22, 2, 2); } }, true));
BICHINHO.ovelha = [0, 1].map(f => mk(20, 16, (r, d) => { for (const [x, y] of [[4, 5], [8, 4], [12, 5], [4, 9], [8, 9], [12, 9]]) d('#dcd4e4', x, y + 1, 3); for (const [x, y] of [[4, 4], [8, 3], [12, 4], [8, 7]]) d('#faf6fc', x, y, 3); r('#4a3c4c', 14, 4, 5, 6); r('#fff', 16, 5); r(CONTORNO, 17, 5); r('#faf6fc', 13, 2, 4, 3); for (const x of [4 + f, 6 - f, 11 + f, 13 - f]) r('#4a3c4c', x, 12, 1, 4); }, true));

const _ic = f => mk(16, 16, f, true);
IC.r_moeda = _ic(r => { r('#c8942c', 4, 3, 8, 10); r('#c8942c', 3, 4, 10, 8); r('#ffd040', 4, 4, 8, 8); r('#fff0a0', 5, 4, 5, 1); r('#a8701c', 6, 6, 4, 4); r('#ffd040', 7, 7, 2, 2); });
IC.r_jarro = _ic(r => { r('#c4604a', 4, 5, 8, 8); r('#dc7c60', 5, 4, 5, 9); r('#c4604a', 6, 2, 4, 3); r('#e89c80', 5, 1, 6, 1); r('#3450a4', 4, 7, 8, 1); r('#fff2d6', 4, 9, 8, 1); });
IC.r_mascara = _ic(r => { r('#2f7a5c', 3, 2, 10, 9); r('#4cae84', 4, 3, 8, 7); r('#2f7a5c', 5, 11, 6, 2); r('#1c1a24', 5, 5, 2, 2); r('#1c1a24', 9, 5, 2, 2); r('#ffd040', 7, 1, 2, 3); r('#e84a5c', 6, 9, 4, 1); });
IC.r_concha = _ic(r => { r('#e8a0b8', 3, 5, 10, 6); r('#f8d0dc', 4, 3, 8, 7); r('#c87094', 5, 4, 1, 7); r('#c87094', 8, 3, 1, 8); r('#c87094', 10, 4, 1, 7); r('#c87094', 6, 11, 4, 2); });
IC.r_osso = _ic(r => { for (let i = 0; i < 7; i++) r('#f0e8d4', 4 + i, 10 - i, 2, 2); r('#fffaf0', 2, 9, 3, 2); r('#fffaf0', 4, 11, 2, 3); r('#fffaf0', 10, 2, 2, 3); r('#fffaf0', 11, 4, 3, 2); });
IC.r_estrela = _ic(r => { r('#5c8ce8', 7, 1, 2, 13); r('#5c8ce8', 1, 6, 13, 3); r('#8ab4ff', 4, 4, 8, 7); r('#d8e8ff', 6, 5, 4, 4); r('#fff', 7, 6, 2, 2); });
IC.r_sino = _ic(r => { r('#c8942c', 5, 3, 6, 8); r('#ffd040', 6, 3, 3, 8); r('#c8942c', 3, 10, 10, 2); r('#a8701c', 7, 12, 2, 2); r('#8a5428', 7, 1, 2, 2); });
IC.r_livro = _ic(r => { r('#5e3a8c', 3, 2, 10, 12); r('#8a5ac0', 4, 2, 8, 11); r('#fff2d6', 4, 12, 8, 1); r('#ffd040', 6, 5, 4, 4); r('#5e3a8c', 7, 6, 2, 2); });
IC.asa = _ic(r => { for (let i = 0; i < 7; i++) { r(i % 2 ? '#fff2d6' : '#e84a5c', 1 + i, 8 - i, 2, 4); r(i % 2 ? '#fff2d6' : '#e84a5c', 13 - i, 8 - i, 2, 4); } r('#8a5428', 7, 5, 2, 9); r('#8a5428', 5, 12, 6, 1); });
IC.dinamite = _ic(r => { for (const x of [3, 7, 10]) { r('#c83c50', x, 5, 3, 9); r('#ee6a7c', x, 5, 1, 9); } r('#fff2d6', 3, 8, 10, 3); r('#8a8494', 8, 2, 1, 3); r('#ffd040', 9, 0, 2, 2); });
IC.fogos = _ic(r => { r('#8a5428', 7, 9, 1, 6); r('#3450a4', 5, 4, 5, 6); r('#6c90ec', 6, 4, 2, 6); r('#ffd040', 5, 7, 5, 1); r('#e84a5c', 6, 2, 3, 2); r('#e84a5c', 7, 1); });
IC.bota = _ic(r => { r('#2f9ab8', 4, 2, 5, 9); r('#5cc8e0', 5, 2, 2, 9); r('#2f9ab8', 4, 9, 9, 4); r('#fff2d6', 4, 13, 9, 1); r('#ffffff', 1, 4, 3, 2); r('#ffffff', 2, 6, 2, 2); });
IC.mapa = _ic(r => { r('#e8c48c', 2, 3, 12, 10); r('#fff2d6', 3, 4, 10, 8); r('#4c9a34', 4, 5, 4, 3); r('#5cb0ec', 9, 9, 3, 2); r('#d8405c', 9, 5); r('#d8405c', 11, 5); r('#d8405c', 10, 6); r('#d8405c', 9, 7); r('#d8405c', 11, 7); });
BICHO.morcego = [0, 1].map(f => mk(20, 14, r => { const A = '#5a4478', B = '#7c62a0'; r(B, 7, 4, 6, 7); r(A, 7, 9, 6, 2); r(A, 7, 2, 2, 2); r(A, 11, 2, 2, 2); r('#ffd040', 8, 6); r('#ffd040', 11, 6); r('#fff', 9, 9); if (f) { r(A, 1, 2, 6, 3); r(A, 13, 2, 6, 3); r(A, 1, 1, 2, 2); r(A, 17, 1, 2, 2); } else { r(A, 2, 6, 5, 3); r(A, 13, 6, 5, 3); r(A, 1, 8, 2, 4); r(A, 17, 8, 2, 4); } }, true));

BICHINHO.porco = [0, 1].map(f => mk(20, 14, r => { r('#f0a0b0', 2, 3, 13, 8); r('#fcc0cc', 2, 3, 13, 2); r('#d87c90', 2, 10, 13, 1); r('#f0a0b0', 13, 2, 6, 7); r('#fcc0cc', 13, 2, 6, 1); r('#d87c90', 17, 5, 3, 3); r('#8a3c50', 18, 6); r('#d87c90', 13, 1, 2, 2); r(CONTORNO, 16, 4); r('#d87c90', 1, 4, 1, 2); for (const x of [3 + f, 6 - f, 10 + f, 13 - f]) r('#d87c90', x, 11, 2, 3); }, true));
BICHINHO.pato = [0, 1].map(f => mk(14, 13, r => { r('#f4f0e8', 1, 6, 9, 5); r('#ffffff', 2, 5, 7, 3); r('#d8d0c4', 3, 8, 5, 2); r('#2f8a4c', 8, 1, 4, 5); r('#4cb06c', 8, 1, 4, 1); r('#ffffff', 8, 6, 3, 1); r('#ff9c2c', 12, 3, 2, 2); r(CONTORNO, 10, 2); r('#ff9c2c', 4 + f, 11, 1, 2); r('#ff9c2c', 7 - f, 11, 1, 2); }, true));
BICHINHO.gato = [0, 1].map(f => mk(16, 13, r => { r('#6c6878', 2, 5, 9, 5); r('#8c889a', 2, 5, 9, 1); r('#4c4858', 4, 5, 1, 4); r('#4c4858', 7, 5, 1, 4); r('#6c6878', 9, 2, 6, 6); r('#6c6878', 9, 0, 2, 3); r('#6c6878', 13, 0, 2, 3); r('#ffe04c', 11, 4); r('#ffe04c', 13, 4); r('#f4f0e8', 11, 6, 3, 2); r('#e87c90', 12, 6); r('#6c6878', 0, 1 + f, 2, 6); for (const x of [3 + f, 5 - f, 8 + f, 10 - f]) r('#4c4858', x, 10, 1, 3); }, true));
BICHINHO.barco = [mk(30, 13, r => { r('#7a4a28', 1, 3, 28, 3); r('#a86a36', 2, 3, 26, 1); r('#8a5428', 3, 6, 24, 3); r('#a86a36', 3, 6, 24, 1); r('#6a3f20', 6, 9, 18, 3); r('#c98a4c', 0, 1, 3, 3); r('#c98a4c', 27, 1, 3, 3); }, true)];
IC.barco = _ic(r => { r('#7a4a28', 1, 7, 14, 3); r('#a86a36', 1, 7, 14, 1); r('#8a5428', 3, 10, 10, 3); r('#c98a4c', 0, 5, 2, 3); r('#c98a4c', 14, 5, 2, 3); r('#5cb0ec', 0, 13, 16, 2); });
IC.arco = _ic(r => { for (const [x, y] of [[3, 2], [5, 2], [7, 3], [9, 4], [10, 6], [11, 8], [11, 10], [11, 12]]) r('#a86a36', x, y, 2, 2); for (let i = 0; i < 9; i++) r('#f0ecf4', 3 + i, 4 + i); });
IC.flecha = _ic(r => { for (let i = 0; i < 9; i++) r('#c98a4c', 4 + i, 11 - i); r('#c4c0d0', 11, 1, 4, 2); r('#c4c0d0', 13, 1, 2, 4); r('#e84a5c', 2, 10, 2, 3); r('#e84a5c', 3, 12, 3, 2); });
IC.manga = _ic(r => { r('#ff9c2c', 4, 4, 8, 9); r('#ff9c2c', 3, 6, 10, 6); r('#ffd040', 4, 5, 4, 5); r('#e8503c', 9, 5, 3, 6); r('#fff0a0', 5, 6, 2, 2); r('#6a4428', 8, 2, 1, 2); r('#4c9a34', 9, 1, 4, 2); });
IC.trufa = _ic(r => { r('#4a3028', 4, 5, 8, 8); r('#4a3028', 3, 7, 10, 5); r('#6e4a3c', 5, 5, 5, 3); r('#8a6450', 6, 6, 2, 1); r('#2e1c18', 9, 9, 2, 2); });
IC.pamonha = _ic(r => { r('#7cac3c', 4, 3, 8, 11); r('#f0d050', 5, 4, 6, 8); r('#fff0a0', 6, 4, 2, 6); r('#5c8a2c', 4, 8, 8, 2); r('#7cac3c', 6, 1, 4, 3); });
IC.geleia = _ic(r => { r('#d0405a', 4, 5, 8, 9); r('#ea6478', 5, 6, 2, 6); r('#f0ecf4', 4, 2, 8, 3); r('#dcd4e4', 4, 4, 8, 1); r('#fff2d6', 6, 8, 5, 3); });
IC.suco = _ic(r => { r('#d4f0f8', 4, 4, 8, 11); r('#ff9c2c', 5, 6, 6, 8); r('#ffd040', 5, 6, 2, 8); r('#e84a5c', 9, 0, 1, 6); r('#e84a5c', 9, 0, 3, 1); });
IC.bolo = _ic(r => { r('#a86a36', 2, 8, 12, 6); r('#d08c4c', 2, 10, 12, 1); r('#fff2f4', 2, 5, 12, 4); r('#fff2f4', 4, 9, 2, 2); r('#fff2f4', 9, 9, 2, 1); r('#e84a5c', 4, 3, 2, 2); r('#e84a5c', 10, 3, 2, 2); r('#e84a5c', 7, 3, 2, 2); });
IC.mudam = mk(16, 16, r => { r('#6a4428', 7, 8, 2, 8); r('#2f7a3a', 3, 2, 10, 7); r('#58a848', 4, 1, 5, 4); r('#ff9c2c', 5, 6, 2, 2); r('#ff9c2c', 10, 4, 2, 2); });
IC.fogueira = mk(16, 16, r => { r('#6a3f20', 1, 13, 14, 3); r('#8a5428', 3, 12, 10, 2); r('#e8502c', 3, 6, 10, 7); r('#ff8c2c', 4, 3, 3, 9); r('#ff8c2c', 9, 5, 3, 7); r('#ffd040', 5, 7, 6, 5); r('#fff8c0', 7, 9, 2, 3); });
IC.alianca = _ic(r => { r('#ffd040', 4, 6, 8, 8); r('#c8942c', 4, 12, 8, 2); r('#0000', 0, 0, 0, 0); r('#fff0a0', 5, 6, 3, 1); r('#5a3a10', 6, 8, 4, 4); r('#6ce0f0', 6, 2, 4, 4); r('#e4ffff', 7, 2, 2, 2); });
IC.isca = _ic(r => { r('#e87c90', 4, 4, 3, 7); r('#e87c90', 6, 9, 5, 3); r('#ffb0c0', 4, 4, 1, 6); r('#e87c90', 10, 6, 2, 5); r('#1c1a24', 5, 5); });
IC.escondidinho = _ic(r => { r('#8a5428', 1, 9, 14, 5); r('#a86a36', 1, 9, 14, 1); r('#f0c850', 2, 5, 12, 5); r('#ffe890', 3, 5, 5, 2); r('#c8782c', 9, 7, 3, 1); r('#4c9a34', 6, 4, 2, 1); });
