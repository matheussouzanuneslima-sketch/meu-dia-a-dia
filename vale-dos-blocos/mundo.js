'use strict';
// Mundo em blocos: tipos, texturas, terreno, luz e malhas. Não sabe nada de regras do jogo.
const N = 144, ALT = 72, MAR = 30, NN = N * N, CH = 16, NC = N / CH;
const ix = (x, y, z) => x + z * N + y * NN;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- Tipos de bloco ----------
// t: textura [cima, lado, baixo]; h: dureza; f: ferramenta; n: nível mínimo; d: o que solta; luz: brilho; x: planta em cruz; alt: altura em 1/16
const BLOCOS = {
  ar: {}, grama: { t: ['gramaT', 'gramaL', 'terra'], h: 0.6, f: 'pa', d: 'terra' }, terra: { h: 0.5, f: 'pa' }, pedra: { h: 1.6, f: 'pic', d: 'pedregulho' }, areia: { h: 0.5, f: 'pa' }, agua: { liq: 1 },
  tronco: { t: ['troncoT', 'tronco', 'troncoT'], h: 1.6, f: 'mac' }, folhas: { h: 0.25, vaza: 1 }, tabuas: { h: 1.2, f: 'mac' }, pedregulho: { h: 1.6, f: 'pic' }, tijolo: { h: 1.8, f: 'pic' }, vidro: { h: 0.3, vaza: 1 }, neve: { t: ['neve', 'neveL', 'pedra'], h: 1, f: 'pic', d: 'pedregulho' },
  rocha: { h: Infinity }, carvao: { h: 2, f: 'pic', n: 1 }, cobre: { h: 2.2, f: 'pic', n: 1 }, ferro: { h: 2.6, f: 'pic', n: 2 }, ouro: { h: 3, f: 'pic', n: 3 }, ametista: { h: 2.6, f: 'pic', n: 2, luz: 6 }, esmeralda: { h: 3.2, f: 'pic', n: 3, luz: 5 }, diamante: { h: 3.6, f: 'pic', n: 3, luz: 6 },
  arada: { t: ['arada', 'terra', 'terra'], h: 0.5, f: 'pa', d: 'terra', alt: 15 }, aradam: { t: ['aradam', 'terra', 'terra'], h: 0.5, f: 'pa', d: 'terra', alt: 15 }, planta: { x: 1, h: 0.05 },
  tocha: { x: 1, h: 0.05, luz: 14 }, capim: { x: 1, h: 0.05, d: 'fibra', sub: 1 }, flor: { x: 1, h: 0.05 }, cogumelo: { x: 1, h: 0.05, luz: 3 },
  bancada: { t: ['bancadaT', 'bancada', 'tabuas'], h: 1.2, f: 'mac' }, fornalha: { t: ['pedregulho', 'fornalha', 'pedregulho'], h: 1.8, f: 'pic', luz: 9 }, cama: { t: ['camaT', 'cama', 'tabuas'], h: 0.8, alt: 9 }, caixa: { t: ['caixaT', 'caixa', 'tabuas'], h: 1.2, f: 'mac' },
  lampada: { h: 0.6, luz: 15 }, telha: { h: 1.2, f: 'pic' }, telhaazul: { h: 1.2, f: 'pic' }, caminho: { t: ['caminho', 'terra', 'terra'], h: 0.6, f: 'pa', d: 'terra', alt: 15 }, cristal: { h: 2, f: 'pic', n: 2, d: 'ametista', luz: 9, vaza: 1 }, coracao: { h: 4, f: 'pic', n: 4, luz: 15 }, palha: { h: 0.5 }, muda: { x: 1, h: 0.05 },
  // daqui para baixo: blocos com forma própria (cx = caixas em 1/16). Novos blocos entram sempre no fim, para não trocar os números de mundos salvos.
  laje: { tx: 'tabuas', h: 1, f: 'mac', cx: [[0, 0, 0, 16, 8, 16]] }, lajep: { tx: 'pedregulho', h: 1.4, f: 'pic', cx: [[0, 0, 0, 16, 8, 16]] },
  ...Object.fromEntries([['escada', 'tabuas', 'mac'], ['escadap', 'pedregulho', 'pic']].flatMap(([n, tx, f]) => [[8, 0, 16, 16], [0, 0, 8, 16], [0, 8, 16, 16], [0, 0, 16, 8]].map(([a, b, c, d], i) => [n + i, { tx, h: 1.2, f, d: n, cx: [[0, 0, 0, 16, 8, 16], [a, 8, b, c, 16, d]] }]))),
  cerca: { tx: 'tabuas', h: 1, f: 'mac', cx: [[6, 0, 6, 10, 16, 10]] }, portaX: { tx: 'porta', h: 1, f: 'mac', d: 'porta', cx: [[0, 0, 7, 16, 16, 10]] }, portaXa: { tx: 'porta', h: 1, f: 'mac', d: 'porta', cx: [[0, 0, 0, 3, 16, 16]] }, portaZ: { tx: 'porta', h: 1, f: 'mac', d: 'porta', cx: [[7, 0, 0, 10, 16, 16]] }, portaZa: { tx: 'porta', h: 1, f: 'mac', d: 'porta', cx: [[0, 0, 0, 16, 16, 3]] },
  mesa: { tx: 'tabuas', h: 0.8, f: 'mac', cx: [[0, 12, 0, 16, 15, 16], [1, 0, 1, 3, 12, 3], [13, 0, 1, 15, 12, 3], [1, 0, 13, 3, 12, 15], [13, 0, 13, 15, 12, 15]] }, cadeira: { tx: 'tabuas', h: 0.6, f: 'mac', cx: [[3, 6, 3, 13, 8, 13], [3, 8, 11, 13, 16, 13], [3, 0, 3, 5, 6, 5], [11, 0, 3, 13, 6, 5], [3, 0, 11, 5, 6, 13], [11, 0, 11, 13, 6, 13]] },
  estante: { t: ['tabuas', 'estante', 'tabuas'], h: 1, f: 'mac' }, tapete: { tx: 'laverm', h: 0.2, cx: [[0, 0, 0, 16, 1, 16]] }, la: { h: 0.5 }, laverm: { h: 0.5 }, laazul: { h: 0.5 }, vaso: { tx: 'tijolo', h: 0.2, cx: [[5, 0, 5, 11, 6, 11]] },
  bau: { h: 0.6, f: 'mac', luz: 5, cx: [[1, 0, 1, 15, 13, 15]] }, musgo: { h: 1.6, f: 'pic', d: 'pedregulho' }, irrigador: { h: 0.4, cx: [[6, 0, 6, 10, 9, 10], [3, 9, 3, 13, 12, 13]] },
  tijolop: { h: 1.8, f: 'pic' }, xadrez: { h: 1.6, f: 'pic' }, laam: { h: 0.5 }, laverde: { h: 0.5 }, lapreta: { h: 0.5 }, larosa: { h: 0.5 }, lanterna: { tx: 'lampada', h: 0.4, luz: 14, cx: [[4, 0, 4, 12, 10, 12], [6, 10, 6, 10, 12, 10]] }, blocoouro: { h: 2.4, f: 'pic', n: 2 }, blocodia: { h: 3, f: 'pic', n: 3, luz: 7 }, folhasm: { h: 0.25, vaza: 1 }, folhasf: { h: 0.25, vaza: 1, d: 'manga' }, mudam: { x: 1, h: 0.05 },
  pula: { h: 0.4, cx: [[0, 0, 0, 16, 10, 16]] }, sofa: { tx: 'laazul', h: 0.5, f: 'mac', cx: [[0, 2, 0, 16, 8, 13], [0, 2, 12, 16, 16, 16], [0, 8, 0, 3, 11, 12], [13, 8, 0, 16, 11, 12]] }, fogueira: { x: 1, h: 0.2, luz: 15 }, barril: { h: 0.8, f: 'mac', cx: [[2, 0, 2, 14, 16, 14]] },
};
const NOMEB = Object.keys(BLOCOS), ID = Object.fromEntries(NOMEB.map((k, i) => [k, i]));
const BI = NOMEB.map(k => BLOCOS[k]);
const OPACO = Uint8Array.from(BI, (b, i) => i && !b.liq && !b.vaza && !b.x && !b.alt && !b.cx ? 1 : 0);
const SOLIDO = Uint8Array.from(BI, (b, i) => i && !b.liq && !b.x ? 1 : 0);
const CRUZ = Uint8Array.from(BI, b => b.x ? 1 : 0), LUZB = Uint8Array.from(BI, b => b.luz || 0);
const FILTRA = Uint8Array.from(BI, (b, i) => OPACO[i] ? 15 : b.liq ? 2 : i === ID.folhas ? 2 : 1);

const ehFolha = id => id === ID.folhas || id === ID.folhasm || id === ID.folhasf;
const CUBO1 = [[0, 0, 0, 16, 16, 16]], CXB = BI.map(b => b.cx || (b.alt ? [[0, 0, 0, 16, b.alt, 16]] : CUBO1));
const ehPorta = id => id >= ID.portaX && id <= ID.portaZa;
function caixas(id, x, y, z) { // a cerca se liga aos vizinhos
  if (id !== ID.cerca) return CXB[id]; const l = [CXB[id][0]];
  for (const [a, c, p, q, r, s] of [[-1, 0, 0, 7, 6, 9], [1, 0, 10, 7, 16, 9], [0, -1, 7, 0, 9, 6], [0, 1, 7, 10, 9, 16]]) { const o = pega(x + a, y, z + c); if (o === ID.cerca || OPACO[o]) l.push([p, 6, q, r, 9, s], [p, 12, q, r, 15, s]); } return l;
}

// ---------- Texturas: cada uma vira uma camada de 32×32 ----------
const CAM = {}, camadas = [];
function regBloco(nome, f) {
  const c = mk(16, 16, f); let i = CAM[nome]; if (i === undefined) { i = CAM[nome] = camadas.length; camadas.push(null); }
  const g = mk(32, 32, (r, d, q) => { q.imageSmoothingEnabled = false; q.drawImage(c, 0, 0, 32, 32); }); g.src16 = c; camadas[i] = g; return i;
}
const MEDIDA = {};
function regSprite(nome, c) { let i = CAM[nome]; if (i === undefined) { i = CAM[nome] = camadas.length; camadas.push(null); } camadas[i] = mk(32, 32, (r, d, q) => q.drawImage(c, 0, 32 - c.height)); MEDIDA[nome] = [c.width, c.height]; return i; }
const granula = (r, cores, s, n = 46) => { r(cores[0], 0, 0, 16, 16); for (let i = 0; i < n; i++) r(cores[1 + i % (cores.length - 1)], Math.floor(ruido(i, s) * 16), Math.floor(ruido(s, i) * 16), ruido(i, s, 3) > 0.6 ? 2 : 1, 1); };
const TERRA = ['#8a5a3c', '#7a4c32', '#9c6a48', '#a87850'], PEDRA = ['#8e8a9a', '#7e7a8c', '#a09cac', '#74708a'];
function pedraBase(r, s) { granula(r, PEDRA, s, 26); r('#74708a', 2, 4, 5, 1); r('#74708a', 9, 9, 5, 1); r('#aaa6b6', 3, 11, 4, 1); r('#aaa6b6', 10, 3, 4, 1); }
function minerio(nome) { regBloco(nome, r => { pedraBase(r, 7); const [E, M, C] = COR[nome]; for (const [x, y] of [[2, 2], [9, 1], [6, 6], [12, 7], [2, 10], [9, 11]]) { r(E, x, y, 3, 3); r(M, x, y, 3, 2); r(C, x, y, 1, 1); r('#fff', x + 1, y, 1, 1); } }); }
function texturasFixas() {
  regBloco('terra', r => granula(r, TERRA, 3)); regBloco('pedra', r => pedraBase(r, 7)); regBloco('areia', r => granula(r, ['#ecd9a0', '#dcc588', '#f6e8bc'], 5, 40)); regBloco('rocha', r => granula(r, ['#3c3848', '#28242f', '#5a5668', '#1c1822'], 8, 70));
  regBloco('agua', r => { r('#3a8ed8', 0, 0, 16, 16); for (const [x, y, l] of [[1, 2, 5], [9, 4, 6], [4, 8, 7], [12, 10, 3], [2, 13, 6]]) { r('#5cb0ec', x, y, l, 1); r('#8ad4f8', x + 1, y, 2, 1); } });
  regBloco('tronco', r => { r('#7a5030', 0, 0, 16, 16); for (let x = 0; x < 16; x += 2) r(x % 4 ? '#6a4428' : '#8e6240', x, 0, 1, 16); for (let i = 0; i < 9; i++) r('#553520', Math.floor(ruido(i, 4) * 15), Math.floor(ruido(4, i) * 13), 1, 3); });
  regBloco('troncoT', r => { r('#7a5030', 0, 0, 16, 16); r('#d8a868', 1, 1, 14, 14); r('#b88448', 3, 3, 10, 10); r('#d8a868', 4, 4, 8, 8); r('#b88448', 6, 6, 4, 4); r('#e8c088', 7, 7, 2, 2); });
  const tab = r => { for (let y = 0; y < 16; y += 4) { r(y % 8 ? '#c48c50' : '#d09a5c', 0, y, 16, 4); r('#98683a', 0, y + 3, 16, 1); r('#e0b074', 0, y, 16, 1); r('#98683a', y % 8 ? 4 : 11, y, 1, 4); } };
  regBloco('tabuas', tab);
  const pg = r => { r('#6c687a', 0, 0, 16, 16); for (const [x, y, l, a] of [[0, 0, 5, 4], [6, 0, 6, 5], [13, 0, 3, 4], [0, 5, 4, 5], [5, 6, 5, 4], [11, 5, 5, 5], [0, 11, 6, 5], [7, 11, 4, 5], [12, 11, 4, 5]]) { r('#9894a6', x, y, l, a); r('#b8b4c4', x, y, l, 1); r('#827e92', x, y + a - 1, l, 1); } };
  regBloco('pedregulho', pg);
  regBloco('tijolo', r => { r('#d8c8bc', 0, 0, 16, 16); for (let y = 0; y < 16; y += 4) for (let x = y % 8 ? -4 : 0; x < 16; x += 8) { r('#c4604a', x, y, 7, 3); r('#dc7c60', x, y, 7, 1); } });
  regBloco('vidro', (r, d, g) => { g.clearRect(0, 0, 16, 16); r('#d4f0f8', 0, 0, 16, 1); r('#d4f0f8', 0, 0, 1, 16); r('#a4d0e0', 0, 15, 16, 1); r('#a4d0e0', 15, 0, 1, 16); for (let i = 0; i < 5; i++) { r('#ffffff', 3 + i, 8 - i); r('#ffffff', 9 + i, 13 - i); } });
  regBloco('neve', r => granula(r, ['#f4f8ff', '#e2ebf8', '#ffffff'], 6, 30)); regBloco('neveL', r => { pedraBase(r, 7); r('#f4f8ff', 0, 0, 16, 4); for (let x = 0; x < 16; x += 2) r('#e2ebf8', x, 4, 2, Math.floor(ruido(x, 1) * 3)); });
  regBloco('pula', r => { r('#e8506a', 0, 0, 16, 16); r('#ff8098', 2, 2, 12, 12); r('#fff2d6', 5, 5, 6, 6); r('#e8506a', 7, 7, 2, 2); r('#3c3848', 0, 13, 16, 3); });
  regBloco('barril', r => { for (let x = 0; x < 16; x += 4) { r(x % 8 ? '#a86a36' : '#b87840', x, 0, 4, 16); r('#7a4a28', x, 0, 1, 16); } r('#6c687a', 0, 3, 16, 2); r('#6c687a', 0, 11, 16, 2); r('#9894a6', 0, 3, 16, 1); r('#9894a6', 0, 11, 16, 1); });
  regBloco('tijolop', r => { r('#66627a', 0, 0, 16, 16); for (let y = 0; y < 16; y += 8) for (let x = y ? -4 : 0; x < 16; x += 8) { r('#9490a4', x, y, 7, 7); r('#aeaabc', x, y, 7, 1); r('#7e7a8e', x, y + 6, 7, 1); } });
  regBloco('xadrez', r => { r('#f0ecf4', 0, 0, 16, 16); r('#3c3848', 0, 0, 8, 8); r('#3c3848', 8, 8, 8, 8); r('#5a5668', 0, 0, 8, 1); r('#5a5668', 8, 8, 8, 1); r('#dcd4e4', 8, 7, 8, 1); r('#dcd4e4', 0, 15, 8, 1); });
  for (const [n, a, b, c] of [['blocoouro', '#f8c434', '#c8902c', '#fff0a0'], ['blocodia', '#6ce0f0', '#2a9ab8', '#e4ffff']]) regBloco(n, r => { r(b, 0, 0, 16, 16); r(a, 1, 1, 14, 14); r(c, 1, 1, 14, 1); r(c, 1, 1, 1, 14); r(b, 4, 4, 8, 8); r(a, 5, 5, 7, 7); r(c, 5, 5, 3, 1); });
  for (const n of ['folhasm', 'folhasf']) regBloco(n, r => { const F = ['#2f7a3a', '#246430', '#4c9c4c']; r(F[1], 0, 0, 16, 16); for (let i = 0; i < 80; i++) r(F[i % 3], Math.floor(ruido(i, 23) * 16), Math.floor(ruido(23, i) * 16), 2, 1); if (n === 'folhasf') for (const [x, y] of [[2, 3], [9, 1], [6, 8], [12, 9], [3, 12]]) { r('#e8782c', x, y, 3, 4); r('#ffc040', x, y, 2, 3); } });
  regBloco('bau', r => { tab(r); r('#7a4a28', 0, 0, 16, 2); r('#7a4a28', 0, 14, 16, 2); r('#7a4a28', 0, 0, 2, 16); r('#7a4a28', 14, 0, 2, 16); r('#ffd040', 0, 7, 16, 2); r('#fff0a0', 6, 6, 4, 4); r('#6a3f20', 7, 7, 2, 2); });
  regBloco('musgo', r => { pg(r); for (let i = 0; i < 26; i++) r(i % 2 ? '#5c8a4c' : '#7cac5c', Math.floor(ruido(i, 31) * 15), Math.floor(ruido(31, i) * 15), 2, 1); });
  regBloco('irrigador', r => { r('#b8643c', 0, 0, 16, 16); r('#e08c5c', 0, 0, 16, 5); r('#ffc49c', 2, 1, 8, 1); r('#5cb0ec', 4, 5, 2, 2); r('#5cb0ec', 10, 5, 2, 2); r('#8a4424', 0, 14, 16, 2); });
  regBloco('porta', (r, d, g) => { r('#a8703c', 0, 0, 16, 16); r('#c48c50', 1, 1, 14, 14); for (const y of [2, 9]) { r('#8a5428', 2, y, 5, 5); r('#8a5428', 9, y, 5, 5); r('#b47c44', 3, y + 1, 4, 4); r('#b47c44', 10, y + 1, 4, 4); } r('#ffd040', 13, 7, 2, 2); });
  regBloco('estante', r => { tab(r); for (const y of [2, 9]) { r('#6a4428', 1, y, 14, 5); let x = 1; for (const [c, l] of [['#d04c5c', 2], ['#4a8ae0', 3], ['#ffd040', 1], ['#4c9a34', 2], ['#8a5ac0', 2], ['#e8e4f0', 2], ['#e8902c', 2]]) { r(c, x, y + (x % 3 ? 0 : 1), l, x % 3 ? 5 : 4); x += l; } } });
  for (const [n, a, b, c] of [['la', '#f0ecf4', '#dcd4e4', '#ffffff'], ['laverm', '#d0405a', '#b02c46', '#ea6478'], ['laazul', '#4468c8', '#3450a4', '#6c90ec'], ['laam', '#f0c83c', '#d8a82c', '#ffe47c'], ['laverde', '#4c9a44', '#3a7c36', '#74bc64'], ['lapreta', '#34303c', '#26222c', '#4a4654'], ['larosa', '#f090b4', '#dc7098', '#ffb8d0']]) regBloco(n, r => granula(r, [a, b, c, a], 9, 50));
  for (const m of ['carvao', 'cobre', 'ferro', 'ouro', 'ametista', 'esmeralda', 'diamante']) minerio(m);
  for (const [n, a, b, c] of [['arada', '#94603e', '#7a4a30', '#a8744c'], ['aradam', '#5c3a2c', '#46281e', '#704838']]) regBloco(n, r => { r(a, 0, 0, 16, 16); for (let y = 0; y < 16; y += 4) { r(c, 0, y, 16, 1); r(b, 0, y + 2, 16, 2); } });
  regBloco('caminho', r => granula(r, ['#cfa470', '#bc905c', '#e0b988', '#a87e50'], 11, 40));
  regBloco('bancadaT', r => { tab(r); r('#7a4a28', 0, 0, 16, 1); r('#7a4a28', 0, 15, 16, 1); r('#7a4a28', 0, 0, 1, 16); r('#7a4a28', 15, 0, 1, 16); for (const p of [5, 10]) { r('#7a4a28', p, 2, 1, 12); r('#7a4a28', 2, p, 12, 1); } });
  regBloco('bancada', r => { tab(r); r('#7a4a28', 0, 0, 16, 3); r('#b4b0c2', 3, 5, 4, 2); r('#6a3f20', 5, 7, 1, 6); r('#b4b0c2', 10, 5, 3, 6); r('#6a3f20', 11, 11, 1, 3); });
  regBloco('fornalha', r => { pg(r); r('#4a4658', 3, 3, 10, 2); r('#241c28', 3, 7, 10, 7); r('#ff7830', 4, 10, 8, 4); r('#ffd040', 5, 11, 2, 3); r('#ffd040', 9, 10, 2, 4); r('#fff0a0', 6, 13, 4, 1); });
  regBloco('camaT', r => { r('#d8485c', 0, 0, 16, 16); r('#f06c7c', 0, 6, 16, 2); r('#b83448', 0, 14, 16, 2); r('#fff', 1, 0, 14, 5); r('#dcd8e8', 1, 4, 14, 1); }); regBloco('cama', r => { tab(r); r('#d8485c', 0, 7, 16, 5); r('#f06c7c', 0, 7, 16, 1); });
  regBloco('caixaT', r => { tab(r); r('#7a4a28', 0, 0, 16, 2); r('#7a4a28', 0, 14, 16, 2); r('#7a4a28', 0, 0, 2, 16); r('#7a4a28', 14, 0, 2, 16); }); regBloco('caixa', r => { tab(r); r('#7a4a28', 0, 0, 2, 16); r('#7a4a28', 14, 0, 2, 16); r('#ffd040', 5, 4, 6, 7); r('#b87514', 7, 5, 2, 5); r('#b87514', 6, 6, 4, 1); });
  regBloco('lampada', r => { r('#e8902c', 0, 0, 16, 16); r('#ffd860', 1, 1, 14, 14); r('#fff2b0', 3, 3, 10, 10); r('#fff', 5, 5, 6, 6); r('#e8902c', 7, 0, 2, 16); r('#e8902c', 0, 7, 16, 2); });
  const te = (n, a, b, c) => regBloco(n, r => { for (let y = 0; y < 16; y += 4) { r(b, 0, y, 16, 4); r(c, 0, y, 16, 1); r(a, 0, y + 3, 16, 1); for (let x = y % 8 ? 0 : 4; x < 16; x += 8) r(a, x, y, 1, 4); } }); te('telha', '#a02c40', '#d04c5c', '#ec7480'); te('telhaazul', '#44308c', '#6a50bc', '#907ce0');
  regBloco('palha', r => { r('#e8c050', 0, 0, 16, 16); for (let i = 0; i < 30; i++) r(i % 2 ? '#c89c34' : '#f8dc80', Math.floor(ruido(i, 1) * 16), Math.floor(ruido(1, i) * 13), 1, 4); r('#a84c38', 0, 5, 16, 1); r('#a84c38', 0, 11, 16, 1); });
  regBloco('cristal', r => { const [E, M, C] = COR.ametista; r(M, 0, 0, 16, 16); for (const [x, y, l, a, c] of [[0, 0, 7, 9, '#9a50d4'], [7, 0, 9, 5, '#b26ce8'], [7, 5, 5, 8, '#8c46c4'], [12, 5, 4, 11, '#a65be0'], [0, 9, 7, 7, '#b26ce8'], [7, 13, 5, 3, '#9a50d4']]) { r(c, x, y, l, a); r(C, x, y, l, 1); r(E, x, y + a - 1, l, 1); } r('#fff', 2, 2, 2, 1); r('#fff', 13, 7, 1, 2); });
  regBloco('coracao', r => { const [E, M, C] = COR.coracao; r(M, 0, 0, 16, 16); r(E, 0, 0, 16, 1); r(E, 0, 15, 16, 1); r(E, 0, 0, 1, 16); r(E, 15, 0, 1, 16); r(C, 3, 4, 4, 4); r(C, 9, 4, 4, 4); r(C, 3, 6, 10, 3); r(C, 5, 9, 6, 2); r(C, 7, 11, 2, 2); r('#fff', 4, 5, 2, 1); });
  regBloco('preto', r => r('#14101c', 0, 0, 16, 16)); regBloco('branco', r => r('#fff', 0, 0, 16, 16)); regBloco('chuva', (r, d, g) => { g.clearRect(0, 0, 16, 16); r('#a8d4f4', 7, 0, 1, 16); });
  for (let e = 0; e < 4; e++) regBloco('racha' + e, (r, d, g) => { g.clearRect(0, 0, 16, 16); let x = 8, y = 8; for (let i = 0; i < 10 + e * 26; i++) { if (i % 9 === 0) { x = 8; y = 8; } r('#1c1622', x, y); x = clamp(x + Math.floor(ruido(i, e, 1) * 3) - 1, 0, 15); y = clamp(y + Math.floor(ruido(e, i, 2) * 3) - 1, 0, 15); } });
  regSprite('tocha', mk(16, 16, r => { r('#6a3f20', 7, 7, 2, 9); r('#a86a36', 7, 7, 1, 9); r('#ff8c2c', 6, 3, 4, 4); r('#ffd040', 7, 3, 2, 4); r('#fff8c0', 7, 5, 2, 1); })); regSprite('cogumelo', IC.cogumelo); regSprite('mudam', IC.mudam); regSprite('fogueira', IC.fogueira); regSprite('muda', mk(16, 16, r => { r('#6a4428', 7, 8, 2, 8); r('#3f9b3a', 4, 3, 8, 6); r('#6cc84c', 5, 2, 4, 4); }));
}
function texturasDaEstacao(est) {
  const p = PAL[est], cap = est === 3 ? ['#a8b8a0', '#dce8e0'] : [p.folha[1], p.g[3]];
  regBloco('gramaT', r => granula(r, [p.g[0], p.g[1], p.g[2], p.g[3]], 2, 60)); regBloco('gramaL', r => { granula(r, TERRA, 3); r(p.g[0], 0, 0, 16, 3); r(p.g[1], 0, 0, 16, 1); for (let x = 0; x < 16; x++) r(x % 3 ? p.g[0] : p.g[2], x, 3, 1, Math.floor(ruido(x, 6) * 4)); });
  regBloco('folhas', (r, d, g) => { r(p.folha[1], 0, 0, 16, 16); for (let i = 0; i < 80; i++) r(p.folha[i % 3], Math.floor(ruido(i, 21) * 16), Math.floor(ruido(21, i) * 16), 2, 1); if (est === 0) for (let i = 0; i < 6; i++) r('#ffc4de', Math.floor(ruido(i, 31) * 15), Math.floor(ruido(31, i) * 15), 2, 2); for (let i = 0; i < 26; i++) g.clearRect(Math.floor(ruido(i, 41) * 16), Math.floor(ruido(41, i) * 16), 1, 1); });
  regSprite('capim', mk(16, 16, r => { for (let i = 0; i < 9; i++) { const a = 5 + Math.floor(ruido(i, 3) * 8); r(cap[i % 2], 1 + Math.floor(i * 1.6), 16 - a, 1, a); if (i % 2) r(cap[1], 2 + Math.floor(i * 1.6), 16 - a + 2, 1, 2); } })); regSprite('flor', mk(16, 16, r => { const c = p.flor[0]; r(p.folha[1], 7, 7, 1, 9); r(p.folha[2], 8, 11, 3, 1); r(c, 5, 2, 5, 5); r(c, 4, 3, 7, 3); r('#ffd040', 6, 3, 3, 3); }));
}
const texDe = (id, face) => { const b = BI[id], n = NOMEB[id]; return CAM[b.t ? b.t[face] : b.tx || n]; };

// ---------- Terreno ----------
let SEM = 1;
const h2 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ SEM; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sv = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
function n2(x, z, s = 0) { const X = Math.floor(x), Z = Math.floor(z), u = sv(x - X), v = sv(z - Z); return mix(mix(h2(X, s, Z), h2(X + 1, s, Z), u), mix(h2(X, s, Z + 1), h2(X + 1, s, Z + 1), u), v); }
function n3(x, y, z, s) { const Y = Math.floor(y); return mix(n2(x, z, s + Y * 7), n2(x, z, s + Y * 7 + 7), sv(y - Y)); }
const fbm = (x, z, s) => n2(x, z, s) * 0.55 + n2(x * 2.1, z * 2.1, s + 1) * 0.28 + n2(x * 4.3, z * 4.3, s + 2) * 0.17;
const W = new Uint8Array(NN * ALT), CEU = new Uint8Array(NN * ALT), BRI = new Uint8Array(NN * ALT);
const pega = (x, y, z) => x < 0 || z < 0 || y < 0 || x >= N || z >= N ? ID.rocha : y >= ALT ? 0 : W[ix(x, y, z)];
const poe = (x, y, z, id) => { if (x >= 0 && z >= 0 && y >= 0 && x < N && z < N && y < ALT) W[ix(x, y, z)] = id; };
const VILA = { x: 74, z: 69, y: 33 }, CORACAO = { x: 72, y: 9, z: 30 };
const topo = (x, z) => { for (let y = ALT - 1; y > 0; y--) { const b = W[ix(x, y, z)]; if (SOLIDO[b] && !ehFolha(b)) return y; } return 0; };

// Ruínas com baú: 4 na superfície e 8 salas enterradas. `pula(i, x, y, z)` deixa de fora as que cairiam em cima de algo já construído.
let BAUS = [];
function ruinas(alt, pula) {
  BAUS = []; const usados = [];
  for (let i = 0; i < 12; i++) { const fundo = i > 3; let o = null; for (let t = 0; t < 90 && !o; t++) {
    const x = 14 + Math.floor(h2(i, 700 + t, 1) * (N - 28)), z = 14 + Math.floor(h2(i, 700 + t, 2) * (N - 28)), a = alt[x + z * N], y = fundo ? 7 + Math.floor(h2(i, 700 + t, 3) * 16) : a;
    if (fundo ? a < y + 10 || Math.hypot(x - CORACAO.x, z - CORACAO.z) < 17 : a < MAR + 3 || a > 44 || (Math.abs(x - VILA.x) < 33 && Math.abs(z - VILA.z) < 23) || [[-3, -3], [3, 3], [-3, 3], [3, -3]].some(([p, q]) => Math.abs(alt[x + p + (z + q) * N] - a) > 2)) continue;
    if (usados.some(u => Math.hypot(u.x - x, u.z - z) < 13)) continue; o = { x, y: y + 1, z, fundo };
  }
  if (o) usados.push(o); if (!o || pula(i, o)) { BAUS.push(null); continue; } BAUS.push(o); const { x, z } = o, Y = o.y - 1;
  for (let p = -3; p <= 3; p++) for (let q = -3; q <= 3; q++) { const b = Math.abs(p) === 3 || Math.abs(q) === 3, m = () => h2(x + p, Y + 50, z + q) > 0.5 ? ID.musgo : ID.pedregulho; poe(x + p, Y, z + q, m());
    if (fundo) { for (let y = 1; y < 5; y++) poe(x + p, Y + y, z + q, b && !(p === 0 && y < 3) ? m() : 0); poe(x + p, Y + 5, z + q, m()); }
    else { const h = b ? Math.floor(h2(x + p, 7, z + q) * 4.6) : 0; for (let y = 1; y < 7; y++) poe(x + p, Y + y, z + q, y <= h && !(p === 0 && q === 3) ? (h2(x + p, y, z + q) > 0.5 ? ID.musgo : ID.pedregulho) : 0); for (let y = Y - 1; y > Y - 4; y--) if (!SOLIDO[pega(x + p, y, z + q)]) poe(x + p, y, z + q, ID.pedregulho); } }
  poe(x, Y + 1, z, ID.bau); if (fundo) for (const [p, q] of [[-2, -2], [2, 2]]) poe(x + p, Y + 1, z + q, ID.cogumelo); }
}
function geraMundo(sem, pula = () => false) {
  SEM = sem | 0; W.fill(0); const alt = new Uint8Array(NN);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const r = Math.hypot(x - 72, z - 72) / 72 + (n2(x / 14, z / 14, 60) - 0.5) * 0.18, ilha = sv(clamp((1 - r) / 0.24, 0, 1));
    let h = 24 + ilha * (4 + fbm(x / 26, z / 26, 10) * 13);
    h += Math.exp(-((x - 72) ** 2 / 1000 + (z - 27) ** 2 / 260)) * 27 * (0.55 + fbm(x / 13, z / 13, 20) * 0.9);
    const lago = Math.hypot(x - 104, z - 88) / 10; if (lago < 1) h = mix(26, h, sv(lago));
    const dv = Math.max(Math.abs(x - VILA.x) / 24, Math.abs(z - VILA.z) / 15); h = mix(VILA.y, h, sv(clamp((dv - 0.92) / 0.5, 0, 1)));
    alt[x + z * N] = clamp(Math.round(h), 4, ALT - 8);
  }
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const h = alt[x + z * N], praia = h <= MAR + 1, pico = h > 47 + n2(x / 5, z / 5, 70) * 4, penhasco = h > 42 && !pico;
    for (let y = 0; y <= Math.max(h, MAR); y++) {
      let b;
      if (y > h) b = ID.agua; else if (y === 0 || (y === 1 && h2(x, 1, z) > 0.5)) b = ID.rocha;
      else if (y === h) b = praia ? ID.areia : pico ? ID.neve : penhasco ? ID.pedra : ID.grama; else if (y > h - 4) b = praia ? ID.areia : penhasco || pico ? ID.pedra : ID.terra; else b = ID.pedra;
      if (y > 1 && y <= h && (h > MAR + 2 || y < h - 6)) { // cavernas
        const vila = Math.abs(x - VILA.x) < 26 && Math.abs(z - VILA.z) < 17 && y > 25;
        if (!vila && Math.abs(n3(x / 15, y / 9, z / 15, 100) - 0.5) < 0.052 && Math.abs(n3(x / 15, y / 9, z / 15, 300) - 0.5) < 0.075) b = 0;
        else if (y < 20 && n3(x / 12, y / 7, z / 12, 500) > 0.8) b = 0;
      }
      W[ix(x, y, z)] = b;
    }
  }
  // veios de minério
  const veio = (id, q, a, b, tam) => { for (let i = 0; i < q; i++) { let x = Math.floor(h2(i, id, 1) * N), y = a + Math.floor(h2(i, id, 2) * (b - a)), z = Math.floor(h2(i, id, 3) * N); for (let k = 0; k < tam; k++) { if (pega(x, y, z) === ID.pedra) poe(x, y, z, id); const d = Math.floor(h2(i, id, 10 + k) * 6); x += d === 0 ? 1 : d === 1 ? -1 : 0; y += d === 2 ? 1 : d === 3 ? -1 : 0; z += d === 4 ? 1 : d === 5 ? -1 : 0; } } };
  veio(ID.carvao, 640, 6, 58, 12); veio(ID.cobre, 420, 6, 48, 9); veio(ID.ferro, 460, 3, 34, 8); veio(ID.ouro, 200, 2, 18, 6); veio(ID.ametista, 230, 4, 26, 6); veio(ID.esmeralda, 130, 3, 54, 4); veio(ID.diamante, 130, 2, 11, 5);
  // geodo gigante com o Coração, embaixo da montanha
  const C = CORACAO; for (let y = -7; y <= 7; y++) for (let z = -9; z <= 9; z++) for (let x = -9; x <= 9; x++) { const d = Math.hypot(x, y * 1.35, z); if (d < 9 && C.y + y > 0) poe(C.x + x, C.y + y, C.z + z, d < 7 ? 0 : d < 7.9 ? ID.cristal : ID.pedra); }
  for (const [x, z, a] of [[-4, 2, 3], [3, -4, 4], [4, 3, 2], [-3, -4, 2]]) for (let y = -5; y < -5 + a; y++) poe(C.x + x, C.y + y, C.z + z, ID.cristal);
  for (let y = -6; y < 0; y++) poe(C.x, C.y + y, C.z, ID.cristal); poe(C.x, C.y, C.z, ID.coracao);
  vila(pula); ruinas(alt, pula);
  // árvores e plantinhas
  const longe = (x, z) => x < 46 || x > 95 || Math.abs(z - VILA.z) > 13;
  for (let z = 3; z < N - 3; z++) for (let x = 3; x < N - 3; x++) {
    const h = alt[x + z * N], b = pega(x, h, z), r = h2(x, 900, z); if (b !== ID.grama || pega(x, h + 1, z)) continue; const mata = n2(x / 16, z / 16, 80);
    if (longe(x, z) && r < (mata > 0.55 ? 0.035 : 0.006)) arvore(x, h + 1, z, h > 40 || h2(x, 901, z) > 0.8);
    else if (r > 0.93) poe(x, h + 1, z, ID.capim); else if (r > 0.915) poe(x, h + 1, z, ID.flor); else if (r > 0.91 && mata > 0.55) poe(x, h + 1, z, ID.cogumelo);
  }
}
function arvore(x, y, z, pinheiro) {
  const a = 4 + Math.floor(h2(x, 77, z) * 3), f = (i, j, k) => { if (!pega(x + i, y + j, z + k) || CRUZ[pega(x + i, y + j, z + k)]) poe(x + i, y + j, z + k, ID.folhas); };
  if (pinheiro) for (let j = 2; j <= a + 3; j++) { const r = j > a + 1 ? (j === a + 3 ? 0 : 1) : (a - j) % 2 ? 1 : 2; for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) if (Math.abs(i) + Math.abs(k) <= r + (r > 1 ? 1 : 0)) f(i, j, k); }
  else for (let j = a - 2; j <= a + 1; j++) { const r = j >= a ? 1 : 2; for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) if (Math.abs(i) + Math.abs(k) < r * 2 || (r === 2 && h2(x + i, y + j, z + k) > 0.6)) f(i, j, k); }
  for (let j = 0; j < (pinheiro ? a + 2 : a); j++) poe(x, y + j, z, ID.tronco);
}
// casas dos moradores novos; `pula(12)` e `pula(13)` deixam de fora se já houver construção sua ali
const CASAS2 = [{ x: 53, y: 34, z: 61 }, { x: 53, y: 34, z: 75 }]; let temCasa = [true, true];
function vila(pula) {
  const Y = VILA.y; for (let z = VILA.z - 16; z <= VILA.z + 16; z++) for (let x = VILA.x - 24; x <= VILA.x + 24; x++) if (Math.abs(topo(x, z) - Y) < 1) for (let y = Y + 1; y < Y + 12; y++) poe(x, y, z, 0);
  const casa = (x, z, l, p, parede, telha, chao = ID.tabuas) => {
    for (let k = 0; k < p; k++) for (let i = 0; i < l; i++) { for (let y = Y - 3; y < Y; y++) if (!SOLIDO[pega(x + i, y, z + k)]) poe(x + i, y, z + k, ID.pedregulho); poe(x + i, Y, z + k, chao); const b = !i || !k || i === l - 1 || k === p - 1, q = (!i || i === l - 1) && (!k || k === p - 1); for (let y = 1; y < 4; y++) poe(x + i, Y + y, z + k, q ? ID.tronco : b ? (y === 1 ? ID.pedregulho : parede) : 0); }
    const m = Math.floor(l / 2); poe(x + m, Y + 1, z + p - 1, ID.portaX); poe(x + m, Y + 2, z + p - 1, ID.portaX); poe(x + 1, Y + 2, z + p - 1, ID.vidro); poe(x + l - 2, Y + 2, z + p - 1, ID.vidro); poe(x, Y + 2, z + 2, ID.vidro); poe(x + l - 1, Y + 2, z + 2, ID.vidro); poe(x + m, Y + 2, z, ID.vidro);
    for (let r = 0; r < 5; r++) for (let i = -1 + r; i <= l - r; i++) for (let k = -1 + r; k <= p - r; k++) poe(x + i, Y + 4 + r, z + k, telha); // telhado em degraus
    poe(x + m, Y + 3, z + 1, ID.lampada); poe(x + 1, Y + 4, z + 1, telha);
  };
  casa(58, 58, 7, 6, ID.tabuas, ID.telha); casa(70, 57, 9, 7, ID.palha, ID.telha); casa(83, 58, 7, 6, ID.tijolo, ID.telhaazul); casa(84, 73, 9, 7, ID.pedregulho, ID.telhaazul); temCasa = CASAS2.map((c, i) => !pula(12 + i, c));
  if (temCasa[0]) { casa(50, 58, 6, 6, ID.tabuas, ID.telhaazul); poe(51, Y + 1, 60, ID.cama); poe(54, Y + 1, 59, ID.barril); poe(54, Y + 1, 60, ID.barril); for (let z = 64; z < 67; z++) poe(53, Y, z, ID.caminho); for (let x = 53; x < 58; x++) for (const z of [67, 68]) poe(x, Y, z, ID.caminho); }
  if (temCasa[1]) { casa(50, 72, 6, 6, ID.laam, ID.telha); poe(51, Y + 1, 73, ID.cama); poe(51, Y + 1, 75, ID.cama); poe(54, Y + 1, 73, ID.fornalha); poe(54, Y + 1, 74, ID.mesa); for (let x = 53; x < 58; x++) poe(x, Y, 79, ID.caminho); poe(53, Y, 78, ID.caminho); for (let z = 69; z < 79; z++) poe(57, Y, z, ID.caminho); }
  poe(77, Y + 1, 60, ID.cama); poe(85, Y + 1, 60, ID.cama); poe(85, Y + 1, 77, ID.cama);
  poe(59, Y + 1, 59, ID.cama); poe(59, Y + 1, 61, ID.mesa); poe(60, Y + 1, 61, ID.cadeira); poe(62, Y + 1, 59, ID.estante); poe(61, Y + 1, 61, ID.tapete); poe(62, Y + 1, 61, ID.tapete); for (const x of [87, 88, 89]) poe(x, Y + 1, 74, ID.estante); for (let x = 68; x < 80; x++) for (const z of [71, 82]) if (x !== 74) poe(x, Y + 1, z, ID.cerca); for (let z = 72; z < 82; z++) for (const x of [68, 79]) if (z !== 76) poe(x, Y + 1, z, ID.cerca); poe(61, Y + 1, 59, ID.bancada); poe(63, Y + 1, 60, ID.fornalha); poe(66, Y + 1, 64, ID.caixa); poe(84, Y + 1, 60, ID.fornalha); poe(88, Y + 1, 60, ID.bancada);
  for (const [x, z] of [[86, 75], [90, 75], [90, 77]]) poe(x, Y + 1, z, ID.cristal); for (const [x, z] of [[71, 58], [72, 58], [77, 58]]) poe(x, Y + 1, z, ID.caixa);
  for (let x = 58; x <= 92; x++) for (let z = 67; z < 69; z++) poe(x, Y, z, ID.caminho); for (const [x, a, b] of [[61, 64, 67], [74, 64, 67], [86, 64, 67], [61, 69, 74], [81, 69, 82], [88, 80, 82]]) for (let z = a; z < b; z++) poe(x, Y, z, ID.caminho); for (let x = 81; x < 89; x++) poe(x, Y, 81, ID.caminho);
  for (const [x, z] of [[67, 70], [79, 66], [92, 66], [56, 66], [82, 71]]) { for (let y = 1; y < 4; y++) poe(x, Y + y, z, ID.tronco); poe(x, Y + 4, z, ID.lampada); }
  for (let x = 58; x < 67; x++) { for (const z of [75, 76, 78, 79]) poe(x, Y, z, z < 77 ? ID.aradam : ID.grama); poe(x, Y, 77, ID.agua); poe(x, Y - 1, 77, ID.terra); } // hortinha com canal
}

// ---------- Luz ----------
const fila = new Int32Array(1 << 21);
function espalha(L, n, x0, x1, z0, z1) {
  for (let q = 0; q < n; q++) {
    const i = fila[q], v = L[i]; if (v < 2) continue; const y = Math.floor(i / NN), z = Math.floor((i - y * NN) / N), x = i - y * NN - z * N;
    for (let d = 0; d < 6; d++) {
      let j; if (d === 0) { if (x <= x0) continue; j = i - 1; } else if (d === 1) { if (x >= x1) continue; j = i + 1; } else if (d === 2) { if (z <= z0) continue; j = i - N; } else if (d === 3) { if (z >= z1) continue; j = i + N; } else if (d === 4) { if (!y) continue; j = i - NN; } else { if (y >= ALT - 1) continue; j = i + NN; }
      const w = v - FILTRA[W[j]]; if (w > L[j]) { L[j] = w; if (n < fila.length) fila[n++] = j; }
    }
  }
}
function calculaLuz(x0, x1, z0, z1) {
  x0 = Math.max(0, x0); z0 = Math.max(0, z0); x1 = Math.min(N - 1, x1); z1 = Math.min(N - 1, z1);
  for (const [L, ceu] of [[CEU, 1], [BRI, 0]]) {
    let n = 0; for (let y = 0; y < ALT; y++) for (let z = z0; z <= z1; z++) L.fill(0, ix(x0, y, z), ix(x1, y, z) + 1);
    if (ceu) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = ALT - 1; y >= 0; y--) { const i = ix(x, y, z), f = FILTRA[W[i]]; if (f > 1) break; L[i] = 15; fila[n++] = i; }
    else for (let y = 0; y < ALT; y++) for (let z = z0; z <= z1; z++) for (let i = ix(x0, y, z), e = ix(x1, y, z); i <= e; i++) if (LUZB[W[i]]) { L[i] = LUZB[W[i]]; fila[n++] = i; }
    const borda = (x, z) => { if (x < 0 || z < 0 || x >= N || z >= N) return; for (let y = 0; y < ALT; y++) { const i = ix(x, y, z); if (L[i] > 1) fila[n++] = i; } }; // a luz de fora entra na região
    for (let x = x0; x <= x1; x++) { borda(x, z0 - 1); borda(x, z1 + 1); } for (let z = z0; z <= z1; z++) { borda(x0 - 1, z); borda(x1 + 1, z); }
    espalha(L, n, x0, x1, z0, z1);
  }
}

// ---------- Malhas ----------
const FACES = [
  { n: [0, 1, 0], s: 1, t: 0, c: [[0, 1, 1, 0, 32], [1, 1, 1, 32, 32], [1, 1, 0, 32, 0], [0, 1, 0, 0, 0]], e: [0, 2] }, { n: [0, -1, 0], s: 0.55, t: 2, c: [[0, 0, 0, 0, 32], [1, 0, 0, 32, 32], [1, 0, 1, 32, 0], [0, 0, 1, 0, 0]], e: [0, 2] },
  { n: [0, 0, 1], s: 0.86, t: 1, c: [[0, 0, 1, 0, 32], [1, 0, 1, 32, 32], [1, 1, 1, 32, 0], [0, 1, 1, 0, 0]], e: [0, 1] }, { n: [0, 0, -1], s: 0.86, t: 1, c: [[1, 0, 0, 0, 32], [0, 0, 0, 32, 32], [0, 1, 0, 32, 0], [1, 1, 0, 0, 0]], e: [0, 1] },
  { n: [1, 0, 0], s: 0.72, t: 1, c: [[1, 0, 1, 0, 32], [1, 0, 0, 32, 32], [1, 1, 0, 32, 0], [1, 1, 1, 0, 0]], e: [2, 1] }, { n: [-1, 0, 0], s: 0.72, t: 1, c: [[0, 0, 0, 0, 32], [0, 0, 1, 32, 32], [0, 1, 1, 32, 0], [0, 1, 0, 0, 0]], e: [2, 1] },
];
// Vértice de 16 bytes: posição (3×int16, em 1/16 de bloco), folga, u, v, camada, sombra, luz do céu, luz de blocos, folga
let vb = new ArrayBuffer(1 << 21), i16 = new Int16Array(vb), u8 = new Uint8Array(vb);
function malha(cx, cz, plantaEm) {
  let n = 0; const X0 = cx * CH, Z0 = cz * CH, agua = [], lv = [0, 0, 0, 0], ao = [0, 0, 0, 0], ls = [0, 0, 0, 0], lb = [0, 0, 0, 0];
  const cabe = q => { if ((n + q) * 16 > vb.byteLength) { const v = new ArrayBuffer(vb.byteLength * 2), a = new Uint8Array(v); a.set(u8); vb = v; u8 = a; i16 = new Int16Array(v); } };
  const vert = (x, y, z, u, v, c, s, l1, l2) => { const a = n * 8, b = n * 16; i16[a] = x; i16[a + 1] = y; i16[a + 2] = z; u8[b + 8] = u; u8[b + 9] = v; u8[b + 10] = c; u8[b + 11] = s; u8[b + 12] = l1; u8[b + 13] = l2; u8[b + 14] = mexe; n++; }; let mexe = 0;
  const face = (x, y, z, id, F, alt, liq) => {
    const [dx, dy, dz] = F.n, bx = x + dx, by = y + dy, bz = z + dz, cam = texDe(id, F.t), [e1, e2] = F.e;
    for (let k = 0; k < 4; k++) {
      const c = F.c[k], s1 = c[e1] ? 1 : -1, s2 = c[e2] ? 1 : -1; const p = (a, b) => { const q = [bx, by, bz]; q[e1] += a; q[e2] += b; return q; };
      const A = p(s1, 0), B = p(0, s2), D = p(s1, s2), a = OPACO[pega(...A)], b = OPACO[pega(...B)], d = OPACO[pega(...D)]; ao[k] = a && b ? 0 : 3 - a - b - d;
      let s = 0, l = 0, q = 0; const soma = (X, Y, Z) => { if (X < 0 || Z < 0 || Y < 0 || X >= N || Z >= N) return; if (Y >= ALT) { s += 15; q++; return; } const i = ix(X, Y, Z); if (OPACO[W[i]]) return; s += CEU[i]; l += BRI[i]; q++; };
      if (alt < 16 && dy === 1) soma(x, y + 1, z); soma(bx, by, bz); soma(...A); soma(...B); if (!(a && b)) soma(...D); ls[k] = q ? s / q * 17 : 0; lb[k] = q ? l / q * 17 : 0;
    }
    cabe(4); const ml = ehFolha(id) ? 60 : 0; const gira = ao[0] + ao[2] < ao[1] + ao[3] ? 1 : 0;
    for (let j = 0; j < 4; j++) { const k = (j + gira) % 4, c = F.c[k]; mexe = liq ? (c[1] && alt < 16 ? 120 : 0) : ml; vert((x - X0 + c[0]) * 16, y * 16 + (c[1] ? alt : 0), (z - Z0 + c[2]) * 16, c[3], c[1] || F.t !== 1 ? (F.t === 1 ? 32 - alt * 2 : c[4]) : c[4], cam, 255 * F.s * (liq ? 1 : [0.5, 0.68, 0.85, 1][ao[k]]), ls[k], lb[k]); }
  };
  for (let y = 0; y < ALT; y++) for (let z = Z0; z < Z0 + CH; z++) for (let x = X0; x < X0 + CH; x++) {
    const i = ix(x, y, z), id = W[i]; if (!id) continue;
    if (id === ID.agua) { agua.push(x, y, z); continue; }
    if (CRUZ[id]) {
      let cam = CAM[NOMEB[id]], w = 16, h = 16; if (id === ID.planta) { const p = plantaEm(i); if (p) { cam = CAM[p]; [w, h] = MEDIDA[p]; } } else [w, h] = MEDIDA[NOMEB[id]];
      const X = (x - X0) * 16, Z = (z - Z0) * 16, y0 = y * 16 - (id === ID.planta ? 2 : 0), a = CEU[i] * 17, b = Math.max(BRI[i], LUZB[id]) * 17, m = w * 0.36; cabe(16);
      for (const [p, q, r, s] of [[8 - m, 8 - m, 8 + m, 8 + m], [8 + m, 8 + m, 8 - m, 8 - m], [8 - m, 8 + m, 8 + m, 8 - m], [8 + m, 8 - m, 8 - m, 8 + m]]) { mexe = 0; vert(X + p, y0, Z + q, 0, 32, cam, 250, a, b); vert(X + r, y0, Z + s, w, 32, cam, 250, a, b); mexe = id === ID.tocha ? 0 : 255; vert(X + r, y0 + h, Z + s, w, 32 - h, cam, 250, a, b); vert(X + p, y0 + h, Z + q, 0, 32 - h, cam, 250, a, b); }
      mexe = 0; continue;
    }
    if (BI[id].cx) {
      const cam = texDe(id, 1), X = (x - X0) * 16, Y = y * 16, Z = (z - Z0) * 16, a = CEU[i] * 17, b = BRI[i] * 17; mexe = 0;
      for (const B of caixas(id, x, y, z)) for (const F of FACES) { const e = F.n[0] ? 0 : F.n[1] ? 1 : 2, m = F.n[e] > 0 ? B[e + 3] : B[e]; if (m === (F.n[e] > 0 ? 16 : 0) && OPACO[pega(x + F.n[0], y + F.n[1], z + F.n[2])]) continue; cabe(4); for (const c of F.c) { const p = c[0] ? B[3] : B[0], q = c[1] ? B[4] : B[1], r = c[2] ? B[5] : B[2]; vert(X + p, Y + q, Z + r, (F.n[0] ? r : p) * 2, (F.t === 1 ? 16 - q : r) * 2, cam, 245 * F.s, a, b); } }
      if (id === ID.vaso) { const f = CAM.flor; cabe(16); for (const [p, q, r, s] of [[3, 3, 13, 13], [13, 13, 3, 3], [3, 13, 13, 3], [13, 3, 3, 13]]) { vert(X + p, Y + 4, Z + q, 0, 32, f, 250, a, b); vert(X + r, Y + 4, Z + s, 16, 32, f, 250, a, b); vert(X + r, Y + 20, Z + s, 16, 16, f, 250, a, b); vert(X + p, Y + 20, Z + q, 0, 16, f, 250, a, b); } }
      continue;
    }
    const alt = BI[id].alt || 16;
    for (const F of FACES) { const o = pega(x + F.n[0], y + F.n[1], z + F.n[2]); if ((OPACO[o] && !(alt < 16 && F.t === 0)) || (o === id && !OPACO[id])) continue; if (y === 0 && F.t === 2) continue; face(x, y, z, id, F, alt, false); }
  }
  mexe = 0; const op = n; for (let k = 0; k < agua.length; k += 3) { const x = agua[k], y = agua[k + 1], z = agua[k + 2], a = pega(x, y + 1, z) === ID.agua ? 16 : 14; for (const F of FACES) { const o = pega(x + F.n[0], y + F.n[1], z + F.n[2]); if (o === ID.agua || (OPACO[o] && F.t !== 0)) continue; face(x, y, z, ID.agua, F, a, true); } }
  return { dados: new Uint8Array(vb, 0, n * 16), op: op / 4, ag: (n - op) / 4 };
}
