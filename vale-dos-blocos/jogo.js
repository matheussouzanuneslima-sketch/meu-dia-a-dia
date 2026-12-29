'use strict';
{
const $ = id => document.getElementById(id);
const CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), um = l => l[Math.floor(Math.random() * l.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), $n = n => '$\u00a0' + Math.floor(n).toLocaleString('pt-BR');

// ================= Dados =================
const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'], DIAS = 7;
IC.trigo = mk(14, 14, r => { for (const [x, y] of [[3, 2], [6, 0], [9, 2]]) { r('#c8942c', x + 1, y + 5, 1, 9 - y); r('#f0c850', x, y, 3, 7); r('#fff0a0', x, y, 1, 6); r('#c8942c', x + 1, y + 2, 2, 1); r('#c8942c', x + 1, y + 5, 2, 1); } }, true);
IC.s_trigo = mk(14, 14, (r, d, g) => { r('#e8c48c', 2, 1, 10, 12); r('#c99a5c', 2, 1, 10, 2); r('#fff2d6', 3, 4, 8, 8); g.drawImage(IC.trigo, 4, 5, 8, 8); }, true);
const CULT = { // dias, estações, preço da semente, rebrota
  nabo: { d: 2, e: [0], s: 20 }, trigo: { d: 3, e: [0, 1, 2], s: 15 }, batata: { d: 3, e: [0], s: 40 }, morango: { d: 4, e: [0], s: 80, r: 2 }, tomate: { d: 3, e: [1], s: 50, r: 2 }, milho: { d: 4, e: [1, 2], s: 55, r: 2 }, melao: { d: 5, e: [1], s: 80 }, abobora: { d: 5, e: [2], s: 95 }, uva: { d: 3, e: [2], s: 60, r: 2 }, neve: { d: 3, e: [3], s: 40 },
  sc_ametista: { d: 4, e: [0, 1, 2, 3], g: 'ametista' }, sc_esmeralda: { d: 5, e: [0, 1, 2, 3], g: 'esmeralda' }, sc_diamante: { d: 6, e: [0, 1, 2, 3], g: 'diamante' },
};
// item: nome, preço de venda, descrição, bloco que coloca
const IT = {
  terra: ['Terra', 1], pedregulho: ['Pedregulho', 1], pedra: ['Pedra lisa', 3], areia: ['Areia', 1], tronco: ['Tronco', 4, 'Vira 4 tábuas.'], folhas: ['Folhas', 1], tabuas: ['Tábuas', 1], tijolo: ['Tijolo', 4], vidro: ['Vidro', 4], telha: ['Telha vermelha', 4], telhaazul: ['Telha azul', 4], palha: ['Fardo de palha', 12], caminho: ['Trilha', 1],
  tocha: ['Tocha', 3, 'Monstros não nascem perto da luz.'], lampada: ['Lâmpada de cristal', 40, 'A luz mais forte.'], bancada: ['Bancada', 8, 'Fique perto para criar ferramentas.'], fornalha: ['Fornalha', 10, 'Fique perto para fundir minério, vidro e tijolo.'], cama: ['Cama', 20, 'Dorme à noite e vira seu ponto de volta.'], caixa: ['Caixa de vendas', 12, 'Venda sem ir até a vila.'], cristal: ['Bloco de cristal', 90, 'Brilha.'], muda: ['Muda de árvore', 5, 'Plante na grama. Cresce em 2 dias.'], flor: ['Flor', 6], cogumelo: ['Cogumelo', 14, 'Mata um pouco a fome.'],
  carvao: ['Carvão', 6, 'Para tochas e para a fornalha.'], cobre: ['Cobre bruto', 10], ferro: ['Ferro bruto', 16], ouro: ['Ouro bruto', 34], ametista: ['Ametista', 60, 'Plante em terra arada: vira cristal.'], esmeralda: ['Esmeralda', 140, 'Plante em terra arada: vira cristal.'], diamante: ['Diamante', 320, 'Plante em terra arada: vira cristal.'], coracao: ['Coração do Vale', 0, 'Leve para Íris, na vila.'],
  barra_cobre: ['Barra de cobre', 26], barra_ferro: ['Barra de ferro', 42], barra_ouro: ['Barra de ouro', 88], fibra: ['Fibra', 1, 'Vem do capim.'], gosma: ['Gosma', 9, 'Deixada pelas gosmas.'], ovo: ['Ovo caipira', 30, 'Presente das galinhas.'], leite: ['Leite fresco', 55, 'Presente das vacas.'],
  pao: ['Pão', 45, 'Mata bem a fome.'], paodequeijo: ['Pão de queijo', 70, 'Mata a fome e cura.'], sopa: ['Sopa da horta', 130, 'Enche tudo.'], enxada: ['Enxada', 0, 'Use na grama ou na terra para arar.'], regador: ['Regador', 0, 'Use na terra arada. Perto da água ela já fica úmida.'],
  porta: ['Porta', 8, 'Use para abrir e fechar. Monstros não abrem.'], escada: ['Escada de madeira', 2, 'O degrau sobe na direção em que você olha.'], escadap: ['Escada de pedra', 2, 'O degrau sobe na direção em que você olha.'], laje: ['Laje de madeira', 1], lajep: ['Laje de pedra', 1], cerca: ['Cerca', 2, 'Alta demais para pular.'], mesa: ['Mesa', 10], cadeira: ['Cadeira', 6], estante: ['Estante', 16], tapete: ['Tapete', 5], vaso: ['Vaso com flor', 10], la: ['Lã', 14, 'Presente das ovelhas.'], laverm: ['Lã vermelha', 16], laazul: ['Lã azul', 16],
  vara: ['Vara de pesca', 0, 'Use olhando para a água. Puxe quando aparecer o aviso.'], lambari: ['Lambari', 16], tilapia: ['Tilápia', 30], traira: ['Traíra', 65, 'Sai à noite.'], tucunare: ['Tucunaré', 85, 'Sai de dia.'], pintado: ['Pintado', 110, 'Sai na chuva e no inverno.'], pirarucu: ['Pirarucu', 260, 'O gigante.'], moqueca: ['Moqueca', 170, 'Enche tudo e cura.'],
  nabo: ['Nabo', 38], trigo: ['Trigo', 24, 'Três viram um pão.'], batata: ['Batata', 80], morango: ['Morango', 52], tomate: ['Tomate', 40], milho: ['Milho', 56], melao: ['Melão', 190], abobora: ['Abóbora', 230], uva: ['Uva', 46], neve: ['Couve-de-neve', 85],
};
for (const c in CULT) if (!CULT[c].g) IT['s_' + c] = ['Semente de ' + IT[c][0].toLowerCase(), Math.floor(CULT[c].s / 3), `Cresce em ${CULT[c].d} dias regada${CULT[c].r ? ' e dá de novo' : ''}. ${CULT[c].e.map(e => ESTACOES[e]).join(', ')}.`];
const nome = k => IT[k][0], preco = k => IT[k][1], GIRA = { porta: 'portaX', escada: 'escada0', escadap: 'escadap0' }, ehBloco = k => k in GIRA || ID[k] !== undefined && !['carvao', 'cobre', 'ferro', 'ouro', 'ametista', 'esmeralda', 'diamante', 'coracao'].includes(k);
const COMIDA = { cogumelo: [3, 0], pao: [9, 3], paodequeijo: [12, 8], sopa: [20, 20], moqueca: [20, 20], lambari: [2, 0], tilapia: [3, 0], morango: [4, 1], tomate: [4, 1], uva: [3, 1], melao: [8, 3], milho: [3, 0], nabo: [2, 0], ovo: [2, 0], leite: [4, 2] };
const FERR = { pic: ['Picareta', 'picareta'], mac: ['Machado', 'machado'], pa: ['Pá', 'pa'], esp: ['Espada', 'espada'] }, NIVEL = ['', 'de madeira', 'de pedra', 'de ferro', 'de diamante'], MAT = [null, { tabuas: 4 }, { pedregulho: 6, tabuas: 2 }, { barra_ferro: 3, tabuas: 2 }, { diamante: 3, tabuas: 2 }];
const CORF = [['#a86a36', '#d08c4c', '#f0b878'], ['#a86a36', '#d08c4c', '#f0b878'], ['#6e6a7c', '#9894a6', '#c4c0d0'], ['#8a90a8', '#d4dcec', '#fff'], ['#2a8fb8', '#6ce0f0', '#d8ffff']];
const paArte = ([e, m, c]) => mk(14, 14, r => { for (let i = 0; i < 8; i++) { r('#8a5428', 1 + i, 12 - i, 2, 2); r('#c98a4c', 1 + i, 12 - i); } r(m, 8, 1, 5, 5); r(c, 8, 1, 2, 3); r(e, 7, 4, 3, 3); }, true);
const ICF = { pic: CORF.map(c => _arteFer('picareta', c)), mac: CORF.map(c => _arteFer('machado', c)), esp: CORF.map(c => _arteFer('espada', c)), pa: CORF.map(paArte) };
IC.enxada = _arteFer('enxada', CORF[2]); IC.regador = _arteFer('regador', COR.cobre);
const RECEITAS = [ // onde: b = bancada, f = fornalha
  { i: 'tabuas', n: 4, de: { tronco: 1 } }, { i: 'bancada', de: { tabuas: 4 } }, { i: 'tocha', n: 4, de: { carvao: 1, tabuas: 1 } }, { i: 'fornalha', de: { pedregulho: 8 }, o: 'b' }, { i: 'cama', de: { tabuas: 4, fibra: 6 }, o: 'b' }, { i: 'caixa', de: { tabuas: 6 }, o: 'b' }, { i: 'palha', de: { trigo: 4 } }, { i: 'caminho', n: 4, de: { terra: 4, pedregulho: 1 } },
  { i: 'lampada', n: 2, de: { ametista: 1, tocha: 2 }, o: 'b' }, { i: 'cristal', de: { ametista: 3 }, o: 'b' }, { i: 'pao', de: { trigo: 3 } }, { i: 'paodequeijo', n: 3, de: { ovo: 1, leite: 1 }, o: 'f' }, { i: 'sopa', de: { batata: 1, nabo: 1, cogumelo: 1 }, o: 'f' },
  { i: 'porta', de: { tabuas: 5 }, o: 'b' }, { i: 'escada', n: 4, de: { tabuas: 4 }, o: 'b' }, { i: 'escadap', n: 4, de: { pedregulho: 4 }, o: 'b' }, { i: 'laje', n: 4, de: { tabuas: 2 }, o: 'b' }, { i: 'lajep', n: 4, de: { pedregulho: 2 }, o: 'b' }, { i: 'cerca', n: 4, de: { tabuas: 3 }, o: 'b' }, { i: 'mesa', de: { tabuas: 4 }, o: 'b' }, { i: 'cadeira', de: { tabuas: 3 }, o: 'b' }, { i: 'estante', de: { tabuas: 6, fibra: 3 }, o: 'b' }, { i: 'vaso', de: { terra: 2, flor: 1 } }, { i: 'laverm', de: { la: 1, flor: 1 } }, { i: 'laazul', de: { la: 1, uva: 1 } }, { i: 'tapete', n: 3, de: { laverm: 1 } }, { i: 'vara', de: { tabuas: 2, fibra: 3 }, o: 'b' }, { i: 'moqueca', de: { tilapia: 1, tomate: 1 }, o: 'f' },
  { i: 'barra_cobre', n: 2, de: { cobre: 2, carvao: 1 }, o: 'f' }, { i: 'barra_ferro', n: 2, de: { ferro: 2, carvao: 1 }, o: 'f' }, { i: 'barra_ouro', n: 2, de: { ouro: 2, carvao: 1 }, o: 'f' }, { i: 'vidro', n: 4, de: { areia: 4, carvao: 1 }, o: 'f' }, { i: 'tijolo', n: 4, de: { terra: 4, carvao: 1 }, o: 'f' }, { i: 'pedra', n: 4, de: { pedregulho: 4, carvao: 1 }, o: 'f' }, { i: 'telha', n: 4, de: { tijolo: 4 }, o: 'b' }, { i: 'telhaazul', n: 4, de: { tijolo: 4, flor: 1 }, o: 'b' },
];
const METAS = [
  ['Colha 5 plantas', () => [S.st.colhe, 5], 100], ['Coloque 30 blocos', () => [S.st.poe, 30], 100], ['Crie uma picareta de pedra', () => [S.fer.pic, 2], 120], ['Vença 5 monstros', () => [S.st.mata, 5], 200], ['Crie uma picareta de ferro', () => [S.fer.pic, 3], 400], ['Colha um cristal da horta', () => [S.st.gema, 1], 500], ['Coloque 200 blocos', () => [S.st.poe, 200], 500], ['Junte $ 5.000', () => [S.grana, 5000], 500], ['Crie uma picareta de diamante', () => [S.fer.pic, 4], 1500], ['Passe por um ano inteiro', () => [S.ano - 1, 1], 1000], ['Devolva o Coração do Vale', () => [S.fim ? 1 : 0, 1], 5000], ['Pesque 5 peixes', () => [S.st.pesca, 5], 200], ['Monte no cavalo', () => [S.st.monta, 1], 100], ['Vença o Guardião do Coração', () => [S.rei ? 1 : 0, 1], 1500],
];
const GENTES = {
  rosa: { n: 'Rosa', x: 74.5, z: 65.6, f: ['Semente boa é a que você rega. O resto é conversa.', 'Terra a até três blocos da água fica úmida sozinha. Cave um canal!', 'Quando a estação vira, planta fora de época não aguenta.', 'Lua cheia ou não, durma cedo. As gosmas não dormem.'] },
  bento: { n: 'Bento', x: 86.5, z: 65.6, f: ['Tábua, bancada, picareta. Nessa ordem.', 'Ferro fica abaixo da linha do mar. Ouro e diamante, bem mais fundo.', 'Leve tochas. Caverna sem luz é caverna com dono.', 'Diamante só sai com picareta de ferro.'] },
  iris: { n: 'Íris', x: 88.5, z: 81.6, f: ['A montanha do norte é oca. Eu ouço ela cantar à noite.', 'Existe um geodo gigante debaixo da montanha, quase no fundo do mundo. O Coração do Vale está lá.', 'Uma ametista em terra arada e molhada... experimente.', 'O Coração só solta com picareta de diamante.'] },
};
const CASA = [61.5, 34, 68.5];

// ================= Estado =================
function novo() { return { v: 1, sem: sorte(1, 1e9), t: 400, dia: 1, est: 0, ano: 1, grana: 60, hp: 20, fome: 20, x: CASA[0], y: CASA[1], z: CASA[2], yaw: -2.4, pit: -0.12, volta: CASA.slice(), inv: { enxada: 1, regador: 1, s_nabo: 6, pao: 2, tocha: 4 }, bar: ['enxada', 'regador', 's_nabo', 'pao', 'tocha', null, null, null, null], sel: 0, fer: { pic: 0, mac: 0, pa: 0, esp: 0 }, ed: {}, pl: {}, chuva: false, metas: [], st: { colhe: 0, poe: 0, mata: 0, gema: 0, venda: 0, pesca: 0, monta: 0 }, rei: false, pego: 0, fim: false, som: true }; }
function limpa(o) {
  if (!o || typeof o !== 'object' || o.v !== 1) return null; const s = novo(), num = (v, p, a, b) => Number.isFinite(+v) ? clamp(+v, a, b) : p;
  for (const [k, a, b] of [['sem', 1, 1e9], ['dia', 1, DIAS], ['est', 0, 3], ['ano', 1, 999], ['grana', 0, 1e9], ['sel', 0, 8], ['pego', 0, 1e6]]) s[k] = Math.floor(num(o[k], s[k], a, b));
  for (const [k, a, b] of [['t', 0, 1440], ['hp', 1, 20], ['fome', 0, 20], ['x', 1, N - 1], ['y', 2, ALT + 5], ['z', 1, N - 1], ['yaw', -1e4, 1e4], ['pit', -1.55, 1.55]]) s[k] = num(o[k], s[k], a, b);
  if (Array.isArray(o.volta)) s.volta = [0, 1, 2].map(i => num(o.volta[i], CASA[i], 1, N - 1));
  s.inv = {}; for (const k in o.inv) if (Object.hasOwn(IT, k) && o.inv[k] > 0) s.inv[k] = Math.floor(num(o.inv[k], 0, 0, 99999)); s.bar = Array.from({ length: 9 }, (_, i) => Object.hasOwn(IT, o.bar?.[i] || '') ? o.bar[i] : null);
  for (const k in s.fer) s.fer[k] = Math.floor(num(o.fer?.[k], 0, 0, 4)); for (const k in s.st) s.st[k] = Math.floor(num(o.st?.[k], 0, 0, 1e7));
  for (const k in o.ed) { const i = +k; if (Number.isInteger(i) && i >= 0 && i < NN * ALT && BI[o.ed[k]]) s.ed[i] = +o.ed[k]; }
  for (const k in o.pl) { const p = o.pl[k], i = +k; if (Number.isInteger(i) && i >= NN && i < NN * ALT && p && Object.hasOwn(CULT, p.c)) s.pl[i] = { c: p.c, d: num(p.d, 0, 0, 99) }; }
  s.metas = METAS.map((_, i) => i).filter(i => o.metas?.includes(i)); s.chuva = !!o.chuva; s.rei = !!o.rei; s.fim = !!o.fim; s.som = o.som !== false; return s;
}
const CHAVE = 'vale-dos-blocos'; let S = novo(), jogando = false, painel = null, aba = '', salvoOk = true, pronto = false, hudSujo = true;
const salva = () => { if (!jogando) return; try { localStorage.setItem(CHAVE, JSON.stringify(S)); salvoOk = true; } catch { salvoOk = false; } };
const lido = () => { try { return limpa(JSON.parse(localStorage.getItem(CHAVE))); } catch { return null; } };

// ================= Som =================
let ac = null, prox = 2;
function liga() { if (!S.som) return; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; } }
function nota(f, dur = 0.1, tipo = 'square', vol = 0.05, ate = f, ini = 0) { if (!ac || !S.som || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + ini; o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, ate), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur); }
const SOM = { bate: f => nota(f === 'pic' ? 240 : f === 'mac' ? 160 : 110, 0.07, 'triangle', 0.13, 70), quebra: f => { nota(f === 'pic' ? 300 : 170, 0.13, 'square', 0.06, 60); }, poe: () => nota(190, 0.08, 'triangle', 0.18, 110), pega: () => { nota(660, 0.06); nota(990, 0.09, 'square', 0.04, 990, 0.05); }, dor: () => nota(260, 0.2, 'sawtooth', 0.07, 80), nao: () => nota(140, 0.12), agua: () => nota(700, 0.16, 'sine', 0.07, 280), moeda: () => { nota(988, 0.06); nota(1319, 0.16, 'square', 0.05, 1319, 0.06); }, sobe: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.2, 'square', 0.05, f, i * 0.1)), porta: () => { nota(140, 0.1, 'square', 0.05, 90); nota(230, 0.07, 'triangle', 0.1, 160, 0.08); }, late: () => { nota(420, 0.07, 'square', 0.06, 260); nota(460, 0.09, 'square', 0.06, 240, 0.13); } };
function musica(dt) { if ((prox -= dt) > 0) return; const fundo = EU.y < 26, e = fundo ? [147, 175, 220, 262] : noite() ? [220, 262, 330, 392] : [262, 330, 392, 440, 523, 659]; prox = um([0.5, 0.5, 1, 1, 2, 4]) * (fundo ? 1.8 : 1.2); const f = um(e); nota(f, 1.8, 'sine', 0.035); if (Math.random() < 0.35) nota(f / 2, 2.4, 'triangle', 0.03); }

// ================= Ícones =================
const _u = new Map(), urlc = c => { if (!_u.has(c)) _u.set(c, c.toDataURL()); return _u.get(c); };
const _cubo = {};
function icCubo(id) { // desenha o bloco em perspectiva isométrica
  if (_cubo[id]) return _cubo[id]; const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const f = (t, a, b, e, d, x, y, s, [u, v, w, h]) => { g.setTransform(a, b, e, d, x, y); g.drawImage(camadas[t].src16, u, v, w, h, 0, 0, w, h); if (s) { g.fillStyle = `rgba(10,8,24,${s})`; g.fillRect(0, 0, w, h); } };
  const k = 17 / 16, q = 9 / 16, l = 19 / 16, px = (x, y, z) => [20 + (x - z) * k, 2 + (x + z) * q + (16 - y) * l];
  for (const [x0, y0, z0, x1, y1, z1] of [...caixas(id, 0, 0, 0)].sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2])) { const w = x1 - x0, h = y1 - y0, d = z1 - z0; f(texDe(id, 0), k, q, -k, q, ...px(x0, y1, z0), 0, [x0, z0, w, d]); f(texDe(id, 1), k, q, 0, l, ...px(x0, y1, z1), 0.18, [x0, 16 - y1, w, h]); f(texDe(id, 1), k, -q, 0, l, ...px(x1, y1, z1), 0.38, [16 - z1, 16 - y1, d, h]); }
  if (id === ID.vaso) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(camadas[CAM.flor], 0, 16, 16, 16, 8, 0, 24, 24); } return _cubo[id] = c;
}
const icone = k => urlc(ehBloco(k) && !BI[ID[GIRA[k] || k]].x ? icCubo(ID[GIRA[k] || k]) : IC[k] || camadas[CAM[k]]), img = k => `<img src="${icone(k)}" alt="">`;
IC.vara = _arteFer('vara', COR.ferro); IC.tocha = mk(16, 16, r => { r('#6a3f20', 7, 6, 3, 10); r('#a86a36', 7, 6, 1, 10); r('#ff8c2c', 5, 1, 6, 6); r('#ffd040', 6, 2, 4, 5); r('#fff8c0', 7, 4, 2, 2); }); IC.muda = mk(16, 16, r => { r('#6a4428', 7, 9, 2, 7); r('#3f9b3a', 3, 2, 10, 8); r('#6cc84c', 4, 1, 5, 5); });

// ================= Avisos e itens =================
let recentes = {};
function aviso(txt, ic, bom) { const p = document.createElement('p'); p.innerHTML = (ic ? `<img src="${typeof ic === 'string' ? icone(ic) : urlc(ic)}" alt="">` : '') + '<span></span>'; p.lastChild.textContent = txt; if (bom) p.className = 'bom'; $('avisos').append(p); while ($('avisos').children.length > 5) $('avisos').firstChild.remove(); setTimeout(() => p.remove(), bom ? 6000 : 2800); return p; }
function ganha(k, n = 1, quieto) {
  S.inv[k] = (S.inv[k] || 0) + n; hudSujo = true; if (!S.bar.includes(k) && (ehBloco(k) || COMIDA[k] || k.startsWith('s_'))) { const l = S.bar.findIndex(b => !b || !S.inv[b]); if (l >= 0) S.bar[l] = k; } if (quieto) return;
  const a = recentes[k]; if (a?.p.isConnected && performance.now() - a.t < 2600) { a.n += n; a.p.lastChild.textContent = `+${a.n} ${nome(k)}`; } else recentes[k] = { n, t: performance.now(), p: aviso(`+${n} ${nome(k)}`, k) };
}
function gasta(k, n = 1) { S.inv[k] -= n; if (S.inv[k] <= 0) delete S.inv[k]; hudSujo = true; }
const tem = de => Object.entries(de).every(([k, n]) => (S.inv[k] || 0) >= n), naMao = () => { const k = S.bar[S.sel]; return k && S.inv[k] ? k : null; };
function dinheiro(n) { S.grana += n; hudSujo = true; if (n > 0) SOM.moeda(); }

// ================= Mundo vivo =================
const sujos = new Set(); let gerado = 0;
const plantaEm = i => { const p = S.pl[i]; if (!p) return null; const c = CULT[p.c], e = p.d >= c.d ? 3 : Math.min(2, Math.floor(p.d / c.d * 3)); return 'pl_' + p.c + e; };
const marca = (x, z) => { if (x >= 0 && z >= 0 && x < N && z < N) sujos.add(Math.floor(x / CH) + Math.floor(z / CH) * NC); };
function refaz(k) { sujos.delete(k); const cx = k % NC, cz = Math.floor(k / NC); Motor.poePedaco(cx, cz, malha(cx, cz, plantaEm)); }
function bloco(x, y, z, id, grava = true) {
  if (x < 0 || z < 0 || y < 1 || x >= N || z >= N || y >= ALT) return; const i = ix(x, y, z), a = W[i]; W[i] = id; pintaColuna(x, z); if (grava) S.ed[i] = id;
  if (FILTRA[a] !== FILTRA[id] || LUZB[a] || LUZB[id]) { const R = 15, x0 = Math.max(0, x - R), x1 = Math.min(N - 1, x + R), z0 = Math.max(0, z - R), z1 = Math.min(N - 1, z + R); calculaLuz(x0, x1, z0, z1); const alcance = LUZB[a] || LUZB[id] ? 14 : 7; for (let q = Math.floor(Math.max(0, z - alcance) / CH); q <= Math.floor(Math.min(N - 1, z + alcance) / CH); q++) for (let p = Math.floor(Math.max(0, x - alcance) / CH); p <= Math.floor(Math.min(N - 1, x + alcance) / CH); p++) sujos.add(p + q * NC); }
  for (const [p, q] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) marca(x + p, z + q); const k = Math.floor(x / CH) + Math.floor(z / CH) * NC; refaz(k); for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + p, Z = z + q; if (X < 0 || Z < 0 || X >= N || Z >= N) continue; const m = Math.floor(X / CH) + Math.floor(Z / CH) * NC; if (m !== k) refaz(m); }
}
function montaMundo() {
  geraMundo(S.sem); if (!Object.keys(S.ed).length && jogando) { for (let x = 58; x < 67; x += 1) { const i = ix(x, VILA.y + 1, 75); S.ed[i] = W[i] = ID.planta; S.pl[i] = { c: x < 62 ? 'nabo' : 'trigo', d: x < 60 ? 9 : 1 }; } }
  for (const k in S.ed) W[k] = S.ed[k]; for (const k in S.pl) if (W[k] !== ID.planta) delete S.pl[k];
  calculaLuz(0, N - 1, 0, N - 1); for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) pintaColuna(x, z); sujos.clear(); for (let i = 0; i < NC * NC; i++) sujos.add(i); gerado = 0; P = monta = null; EU.a = 1.75; E = []; povoa();
}
const noite = () => S.t < 330 || S.t > 1170;
const luzDia = () => { const t = S.t; const d = t < 300 ? 0 : t < 420 ? (t - 300) / 120 : t < 1080 ? 1 : t < 1230 ? 1 - (t - 1080) / 150 : 0; return d * (S.chuva ? 0.72 : 1); };

// ================= Criaturas =================
let E = [], P = null, monta = null;
const TIPO = { // sprites, tamanho em blocos, vida, dano
  galinha: { s: ['galinha0', 'galinha1'], e: 0.055, v: 1.1 }, vaca: { s: ['vaca0', 'vaca1'], e: 0.068, v: 0.9 }, caramelo: { s: ['caramelo0', 'caramelo1', 'caramelo2'], e: 0.055, v: 4.6 }, ovelha: { s: ['ovelha0', 'ovelha1'], e: 0.064, v: 0.9 }, cavalo: { s: ['cavalo0', 'cavalo1'], e: 0.078, v: 1.2 }, rei: { s: ['gosma0', 'gosma1'], e: 0.19, v: 3.4, hp: 70, d: 5, mau: 1 }, gosma: { s: ['gosma0', 'gosma1'], e: 0.07, v: 2.4, hp: 6, d: 2, mau: 1 }, magma: { s: ['magma0', 'magma1'], e: 0.08, v: 2.8, hp: 12, d: 4, mau: 1 }, zumbi: { s: ['zumbi0', 'zumbi1', 'zumbi2'], e: 0.078, v: 2, hp: 10, d: 3, mau: 1 }, rosa: { s: ['rosa0'], e: 0.075 }, bento: { s: ['bento0'], e: 0.075 }, iris: { s: ['iris0'], e: 0.075 },
};
const cria = (k, x, y, z) => { const e = { k, x, y, z, vx: 0, vy: 0, vz: 0, r: 0.3, a: TIPO[k].e * 18, hp: TIPO[k].hp || 99, t: Math.random() * 9, cd: 0, dir: Math.random() * 6 }; E.push(e); return e; };
function povoa() { for (const g in GENTES) cria(g, GENTES[g].x, 34, GENTES[g].z); for (const [k, x, z] of [['galinha', 67, 73], ['galinha', 70, 75], ['galinha', 72, 72], ['vaca', 70, 80], ['vaca', 74, 78], ['vaca', 76, 74], ['ovelha', 72, 77], ['ovelha', 75, 79], ['ovelha', 77, 73], ['cavalo', 70, 80]]) cria(k, x, topo(x, z) + 1, z); if (S.dia > 1 || S.est || S.ano > 1) cria('caramelo', S.x + 1, S.y, S.z); }
const cheio = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), b = pega(X, Y, Z), p = (x - X) * 16, q = (y - Y) * 16, r = (z - Z) * 16; return SOLIDO[b] && caixas(b, X, Y, Z).some(c => p >= c[0] && p <= c[3] && q >= c[1] && q <= c[4] && r >= c[2] && r <= c[5]); };
// percorre as caixas sólidas que tocam a área (x±r, z±r) entre as alturas y0 e y1
function toca(r, x, z, y0, y1, f) { for (let Y = Math.floor(y0) - 1; Y <= Math.floor(y1); Y++) for (let Z = Math.floor(z - r); Z <= Math.floor(z + r); Z++) for (let X = Math.floor(x - r); X <= Math.floor(x + r); X++) { const b = pega(X, Y, Z); if (!SOLIDO[b]) continue; if (OPACO[b]) { if (Y + 1 > y0 && Y < y1 && f(Y + 1)) return true; continue; } for (const c of caixas(b, X, Y, Z)) { const t = Y + (b === ID.cerca ? 1.7 : c[4] / 16); if (X + c[0] / 16 < x + r && X + c[3] / 16 > x - r && Z + c[2] / 16 < z + r && Z + c[5] / 16 > z - r && Y + c[1] / 16 < y1 && t > y0 && f(t)) return true; } } return false; }
const sim = () => true, bate = (e, x, y, z) => toca(e.r, x, z, y, y + e.a, sim);
const apoio = (e, y) => { let m = -1; toca(e.r, e.x, e.z, y - 1.6, y + 0.02, t => { if (t <= y + 0.02 && t > m) m = t; return false; }); return m; };
function anda(e, dt) { // move com colisão, um eixo por vez; sobe degraus de meio bloco
  const era = e.chao, n = Math.ceil(Math.max(Math.abs(e.vx), Math.abs(e.vy), Math.abs(e.vz)) * dt / 0.35) || 1, h = dt / n; e.trava = false; e.chao = false; if (bate(e, e.x, e.y, e.z)) { e.y += 3 * dt; e.vy = 0; }
  for (let i = 0; i < n; i++) {
    for (const k of ['x', 'z']) { const v = e['v' + k] * h; if (!v) continue; const p = { x: e.x, z: e.z }; p[k] += v; if (!bate(e, p.x, e.y, p.z)) e[k] = p[k]; else if (era && !bate(e, p.x, e.y + 0.56, p.z)) { const y = e.y; e[k] = p[k]; e.y = apoio(e, y + 0.56) + 0.001; e.deg = (e.deg || 0) + e.y - y; } else { e.trava = true; e['v' + k] = 0; } }
    const v = e.vy * h; if (!v) continue; if (!bate(e, e.x, e.y + v, e.z)) e.y += v; else { if (v < 0) { e.chao = true; const t = apoio(e, e.y); if (t > e.y + v - 0.01) e.y = t + 0.001; } e.vy = 0; }
  }
  e.x = clamp(e.x, 1, N - 1); e.z = clamp(e.z, 1, N - 1); e.agua = pega(Math.floor(e.x), Math.floor(e.y + 0.4), Math.floor(e.z)) === ID.agua;
}
function criaturas(dt) {
  for (const e of [...E]) {
    const T = TIPO[e.k], dx = EU.x - e.x, dz = EU.z - e.z, d = Math.hypot(dx, dz); e.t += dt; e.cd -= dt; e.pisca = (e.pisca || 0) - dt; if (GENTES[e.k] || e === monta) continue; let vx = 0, vz = 0;
    if (e.k === 'caramelo') { if (d > 26 || Math.abs(EU.y - e.y) > 9) { e.x = EU.x; e.y = EU.y; e.z = EU.z; } else if (d > 2.6) { vx = dx / d * T.v; vz = dz / d * T.v; } }
    else if (T.mau) {
      if (e.k === 'rei') $('chefe').firstElementChild.style.width = Math.max(0, e.hp / T.hp * 100) + '%';
      if (d < 18 && Math.abs(EU.y - e.y) < 8) { const v = e.k === 'zumbi' ? T.v : Math.sin(e.t * 4) > -0.2 ? T.v : 0.3; vx = dx / d * v; vz = dz / d * v; if (e.chao && v > 1 && e.k !== 'zumbi') e.vy = e.k === 'rei' ? 7.6 : 4.5; } else { vx = Math.sin(e.dir) * 0.6; vz = Math.cos(e.dir) * 0.6; }
      if (d < e.r + 0.65 && Math.abs(EU.y - e.y) < e.a && e.cd < 0) { e.cd = 1; fere(T.d, dx, dz); }
      const sol = CEU[ix(clamp(Math.floor(e.x), 0, N - 1), clamp(Math.floor(e.y + 0.5), 0, ALT - 1), clamp(Math.floor(e.z), 0, N - 1))] > 12 && luzDia() > 0.75; if (sol || d > 46) { if (sol) pó(e.x, e.y + 0.6, e.z, 'branco', 8); E.splice(E.indexOf(e), 1); continue; }
    } else { e.pausa = (e.pausa || 0) - dt; if (e.pausa < 0) { e.pausa = 1 + Math.random() * 4; e.anda = Math.random() < 0.5; e.dir = Math.random() * 6.3; if (Math.hypot(e.x - 71, e.z - 75) > 13) e.dir = Math.atan2(71 - e.x, 75 - e.z); } if (e.anda) { vx = Math.sin(e.dir) * T.v; vz = Math.cos(e.dir) * T.v; } }
    if (T.mau) { if (e.trava && e.chao && !(e.desvia > 0)) { e.desvia = 0.9; e.lado = Math.random() < 0.5 ? -1 : 1; } if ((e.desvia -= dt) > 0) [vx, vz] = [vx * 0.35 - vz * e.lado, vz * 0.35 + vx * e.lado]; } // contorna o que estiver na frente
    e.kx = (e.kx || 0) * 0.88; e.kz = (e.kz || 0) * 0.88; e.vx = vx + e.kx; e.vz = vz + e.kz; e.vy -= (e.agua ? -3 : 24) * dt; if (e.agua) e.vy = Math.min(e.vy, 1.6); e.mov = Math.hypot(vx, vz) > 0.3; anda(e, dt); if (e.trava && e.chao && e.mov) e.vy = 7.6;
  }
  if (!S.rei && !S.fim && Math.hypot(EU.x - CORACAO.x, EU.y - CORACAO.y, EU.z - CORACAO.z) < 10 && !E.some(e => e.k === 'rei')) { const e = cria('rei', CORACAO.x + (EU.x > CORACAO.x ? -2 : 2) + 0.5, CORACAO.y - 3, CORACAO.z + 0.5); e.r = 1.1; e.a = 2.6; aviso('O Guardião do Coração acordou!', 'gosma', true); nota(90, 0.9, 'sawtooth', 0.12, 45); }
  $('chefe').hidden = !E.some(e => e.k === 'rei');
  nasce -= dt; if (nasce < 0) { nasce = 1.6; if (E.filter(e => TIPO[e.k].mau).length < (noite() ? 9 : 5)) tentaNascer(); }
}
let nasce = 3;
function tentaNascer() {
  for (let t = 0; t < 14; t++) { const a = Math.random() * 6.3, r = 13 + Math.random() * 14, x = Math.floor(EU.x + Math.sin(a) * r), z = Math.floor(EU.z + Math.cos(a) * r); if (x < 3 || z < 3 || x > N - 4 || z > N - 4) continue; const y0 = clamp(Math.floor(EU.y) + sorte(-6, 6), 2, ALT - 4);
    for (let y = y0 + 5; y > y0 - 6 && y > 1; y--) { if (pega(x, y, z) || pega(x, y + 1, z) || !SOLIDO[pega(x, y - 1, z)] || pega(x, y - 1, z) === ID.folhas) continue; const i = ix(x, y, z); if (BRI[i] > 4 || CEU[i] / 15 * luzDia() > 0.3 || (Math.abs(x - VILA.x) < 23 && Math.abs(z - VILA.z) < 15 && y > 30)) break; cria(y < 17 ? um(['magma', 'zumbi']) : um(['gosma', 'gosma', 'zumbi']), x + 0.5, y, z + 0.5); return; } }
}

// ================= Jogador =================
const EU = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, deg: 0, r: 0.3, a: 1.75, chao: false, queda: 0, inv: 0, cd: 0, passo: 0 };
let vista = 0, alvo = null, bichoAlvo = null, mina = 0, minaK = -1, autoS = 0, relog = 0, ar = 10;
const olho = () => [EU.x, EU.y + (monta ? 2.25 : 1.58) - EU.deg, EU.z], frente = () => [-Math.sin(S.yaw) * Math.cos(S.pit), Math.sin(S.pit), -Math.cos(S.yaw) * Math.cos(S.pit)];
let part = []; const pó = (x, y, z, c, n = 8) => { if (CALMO) n = Math.min(n, 3); const L = CAM[c]; for (let i = 0; i < n; i++) part.push({ x: x + (Math.random() - 0.5) * 0.7, y: y + (Math.random() - 0.5) * 0.7, z: z + (Math.random() - 0.5) * 0.7, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3.4, vz: (Math.random() - 0.5) * 3, t: 0.35 + Math.random() * 0.4, c: L, u: Math.floor(Math.random() * 7) * 4, v: Math.floor(Math.random() * 7) * 4 }); };
function fere(n, dx = 0, dz = 0) { if (EU.inv > 0) return; EU.inv = 0.5; S.hp -= n; SOM.dor(); hudSujo = true; const d = Math.hypot(dx, dz) || 1; EU.kx = dx / d * 6; EU.kz = dz / d * 6; $('dano').classList.add('on'); setTimeout(() => $('dano').classList.remove('on'), 90); if (S.hp <= 0) morre(); }
function morre() { const p = Math.min(300, Math.floor(S.grana * 0.1)); S.grana -= p; S.hp = 20; S.fome = Math.max(S.fome, 12); desce(); P = null; [EU.x, EU.y, EU.z] = S.volta; EU.vx = EU.vy = EU.vz = EU.queda = 0; EU.inv = 3; E = E.filter(e => !TIPO[e.k].mau); aviso(`Você desmaiou e acordou em casa.${p ? ` Perdeu ${$n(p)}.` : ''} Seus itens estão com você.`, null, true); }
function raio(max) { // caminha bloco a bloco na direção do olhar
  const [ox, oy, oz] = olho(), [dx, dy, dz] = frente(); let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz); const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz), ax = Math.abs(1 / dx), ay = Math.abs(1 / dy), az = Math.abs(1 / dz); let tx = dx ? (sx > 0 ? x + 1 - ox : ox - x) * ax : 1e9, ty = dy ? (sy > 0 ? y + 1 - oy : oy - y) * ay : 1e9, tz = dz ? (sz > 0 ? z + 1 - oz : oz - z) * az : 1e9, t = 0, px = x, py = y, pz = z;
  while (t <= max) { const b = pega(x, y, z); if (b && b !== ID.agua && y < ALT) { let ok = OPACO[b], th = t; if (!ok) { th = 1e9; for (const c of CRUZ[b] ? [[2, 0, 2, 14, 14, 14]] : caixas(b, x, y, z)) { let a = 0, f = max; for (const [o, d, p, q] of [[ox, dx, x + c[0] / 16, x + c[3] / 16], [oy, dy, y + c[1] / 16, y + c[4] / 16], [oz, dz, z + c[2] / 16, z + c[5] / 16]]) { const m = (p - o) / d, n = (q - o) / d; a = Math.max(a, Math.min(m, n)); f = Math.min(f, Math.max(m, n)); } if (a <= f && a < th) { th = a; ok = true; } } } if (ok) return { x, y, z, b, t: th, px, py, pz }; } px = x; py = y; pz = z; if (tx < ty && tx < tz) { x += sx; t = tx; tx += ax; } else if (ty < tz) { y += sy; t = ty; ty += ay; } else { z += sz; t = tz; tz += az; } } return null;
}
function miraBicho(max) { const [ox, oy, oz] = olho(), [dx, dy, dz] = frente(); let m = null, mt = max; for (const e of E) { const h = e.a / 2, vx = e.x - ox, vy = e.y + h - oy, vz = e.z - oz, t = vx * dx + vy * dy + vz * dz; if (t < 0 || t > mt) continue; const hx = Math.hypot(vx - dx * t, vz - dz * t), hy = Math.abs(vy - dy * t); if (e !== monta && hx < e.r + 0.25 && hy < h + 0.25) { m = e; mt = t; } } return m; }
const forca = b => { const f = BI[b].f, n = f ? S.fer[f] : 0; return [1, 2.2, 4, 6.5, 10][n]; };
function quebrando(dt) {
  if (EU.cd > 0) return; if (bichoAlvo && TIPO[bichoAlvo.k].mau) { EU.cd = 0.36; mao(true, 'esp'); const e = bichoAlvo, d = Math.hypot(e.x - EU.x, e.z - EU.z) || 1; e.hp -= 2 + S.fer.esp * 2; e.pisca = 0.15; const em = e.k === 'rei' ? 3 : 9; e.kx = (e.x - EU.x) / d * em; e.kz = (e.z - EU.z) / d * em; if (em > 3) e.vy = 4; nota(320, 0.09, 'square', 0.06, 120); pó(e.x, e.y + 0.6, e.z, 'branco', 5); if (e.hp <= 0) { E.splice(E.indexOf(e), 1); pó(e.x, e.y + 0.6, e.z, 'branco', 16); S.st.mata++; if (e.k === 'rei') { S.rei = true; SOM.sobe(); ganha('diamante', 3); dinheiro(600); aviso('O Guardião caiu! O Coração está livre.', 'coracao', true); return; } ganha(e.k === 'zumbi' ? um(['fibra', 's_trigo', 'carvao']) : 'gosma', sorte(1, 2)); dinheiro(sorte(4, 10)); } return; }
  if (!alvo) { mina = 0; return; } const b = BI[alvo.b], k = ix(alvo.x, alvo.y, alvo.z); if (k !== minaK) { minaK = k; mina = 0; } mao(true, b.f);
  if (alvo.b === ID.coracao && !S.rei && !S.fim) { EU.cd = 0.8; SOM.nao(); return aviso('O Guardião protege o Coração. Vença ele primeiro.', 'gosma'); }
  if (b.h === Infinity) return; const fraco = (b.n || 0) > (b.f ? S.fer[b.f] : 0); mina += dt / Math.max(0.05, b.h * (fraco ? 3.2 : 1.25) / forca(alvo.b));
  if ((EU.passo -= dt) < 0) { EU.passo = 0.22; SOM.bate(b.f); pó(alvo.x + 0.5, alvo.y + 0.5, alvo.z + 0.5, texNome(alvo.b), 2); }
  if (mina >= 1) { mina = 0; minaK = -1; EU.cd = 0.12; if (fraco) { aviso(`Precisa de picareta ${NIVEL[b.n]}.`, ICF.pic[b.n]); SOM.nao(); EU.cd = 0.7; return; } quebra(alvo.x, alvo.y, alvo.z); }
}
const texNome = id => { if (id === ID.planta) return 'gramaT'; const b = BI[id]; return b.t ? b.t[1] : b.tx || NOMEB[id]; };
function quebra(x, y, z) {
  const id = pega(x, y, z), n = NOMEB[id], b = BI[id], i = ix(x, y, z); if (!id) return; pó(x + 0.5, y + 0.5, z + 0.5, texNome(id), 14); SOM.quebra(b.f); S.pego++; if (ehPorta(id)) for (const d of [1, -1]) if (pega(x, y + d, z) === id) { bloco(x, y + d, z, 0); break; }
  if (id === ID.planta) { const p = S.pl[i]; delete S.pl[i]; if (p && p.d >= CULT[p.c].d) colheita(p); else if (p && !CULT[p.c].g) ganha('s_' + p.c); }
  else if (id === ID.folhas) { if (Math.random() < 0.09) ganha('muda'); if (Math.random() < 0.12) ganha('fibra'); } else if (id === ID.capim) { ganha('fibra'); if (Math.random() < 0.16) ganha('s_' + um(Object.keys(CULT).filter(c => !CULT[c].g && CULT[c].e.includes(S.est)))); }
  else if (id === ID.coracao) { ganha('coracao'); SOM.sobe(); aviso('Você tem o Coração do Vale! Leve para Íris, na vila.', 'coracao', true); } else ganha(b.d || n, id === ID.cobre || id === ID.ferro || id === ID.carvao ? sorte(1, 2) : 1);
  // água ao lado entra no buraco: é assim que se cava um canal
  const mol = y <= VILA.y && [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]].some(([a, c, d]) => pega(x + a, y + c, z + d) === ID.agua); bloco(x, y, z, mol ? ID.agua : 0); if (mol) { SOM.agua(); let q = y - 1; while (q > 1 && (!pega(x, q, z) || CRUZ[pega(x, q, z)])) bloco(x, q--, z, ID.agua); }
  const c = pega(x, y + 1, z); if (CRUZ[c]) quebra(x, y + 1, z);
}
function colheita(p) { const c = CULT[p.c]; ganha(c.g || p.c, c.g ? sorte(2, 3) : p.c === 'trigo' ? sorte(1, 3) : 1); S.st.colhe++; if (c.g) S.st.gema++; else if (Math.random() < 0.3) ganha('s_' + p.c); SOM.pega(); }
function usa() {
  if (EU.cd > 0) return; EU.cd = 0.24; const k = naMao(); if (P) return puxa(); mao(true); setTimeout(() => mao(false), 200);
  if (bichoAlvo && !TIPO[bichoAlvo.k].mau) { const e = bichoAlvo; if (GENTES[e.k]) return abre(e.k); if (e.k === 'cavalo') { if (bate({ r: 0.3, a: 2.4 }, EU.x, EU.y + 0.01, EU.z)) return aviso('Aqui não tem altura para montar.'); monta = e; EU.a = 2.4; S.st.monta++; SOM.pega(); hudSujo = true; return; } if (e.k === 'caramelo') { SOM.late(); return aviso('O caramelo abanou o rabo.', IC.coracaozinho); } if (e.deu !== S.dia) { e.deu = S.dia; SOM.pega(); return ganha({ vaca: 'leite', galinha: 'ovo', ovelha: 'la' }[e.k], e.k === 'ovelha' ? 2 : 1); } return aviso({ vaca: 'A vaca já deu leite hoje.', galinha: 'A galinha já botou hoje.', ovelha: 'A ovelha já deu lã hoje.' }[e.k]); }
  if (k === 'vara') return lanca();
  if (alvo) {
    const { x, y, z, b } = alvo, i = ix(x, y, z);
    if (b === ID.bancada || b === ID.fornalha) { abre('mochila'); aba = 'Criar'; return desenhaPainel(); } if (b === ID.caixa) return abre('caixa'); if (b === ID.cama) return abre('cama');
    if (ehPorta(b)) { const n = b === ID.portaX ? ID.portaXa : b === ID.portaXa ? ID.portaX : b === ID.portaZ ? ID.portaZa : ID.portaZ, c = pega(x, y + 1, z) === b ? y + 1 : pega(x, y - 1, z) === b ? y - 1 : y; SOM.porta(); bloco(x, y, z, n); if (c !== y) bloco(x, c, z, n); return; }
    if (b === ID.planta) { const p = S.pl[i], c = p && CULT[p.c]; if (p && p.d >= c.d) { colheita(p); if (c.r) { p.d = c.d - c.r; marca(x, z); } else { delete S.pl[i]; bloco(x, y, z, 0); } return; } if (k === 'regador') return rega(x, y - 1, z); return aviso(p ? `${nome(c.g || p.c)}: faltam ${Math.ceil(c.d - p.d)} dia(s) regando.` : 'Vazio'); }
    if (k === 'enxada' && BI[b].sub) return quebra(x, y, z);
    if (k === 'enxada' && (b === ID.grama || b === ID.terra || b === ID.neve)) { if (pega(x, y + 1, z) && !BI[pega(x, y + 1, z)].sub) return SOM.nao(); if (pega(x, y + 1, z)) quebra(x, y + 1, z); SOM.bate(); pó(x + 0.5, y + 1, z + 0.5, 'terra', 6); return bloco(x, y, z, S.chuva || temAgua(x, y, z) ? ID.aradam : ID.arada); }
    if (k === 'regador' && (b === ID.arada || b === ID.aradam)) return rega(x, y, z);
    const cid = k?.startsWith('s_') ? k.slice(2) : CULT['sc_' + k] ? 'sc_' + k : null; if (cid && (b === ID.arada || b === ID.aradam)) { if (pega(x, y + 1, z)) return SOM.nao(); if (!CULT[cid].e.includes(S.est)) { SOM.nao(); return aviso(`${nome(k)}: não cresce nesta estação.`); } S.pl[ix(x, y + 1, z)] = { c: cid, d: 0 }; gasta(k); SOM.poe(); return bloco(x, y + 1, z, ID.planta); } if (cid && !COMIDA[k]) return aviso('Plante em terra arada. Use a enxada na grama.');
    if (k && ehBloco(k) && !(COMIDA[k] && S.fome < 18)) { let X = alvo.px, Y = alvo.py, Z = alvo.pz; if (BI[b].sub) { X = x; Y = y; Z = z; } const o = pega(X, Y, Z), sx = -Math.sin(S.yaw), sz = -Math.cos(S.yaw), ex = Math.abs(sx) > Math.abs(sz), id = k === 'porta' ? (ex ? ID.portaZ : ID.portaX) : k === 'escada' || k === 'escadap' ? ID[k + (ex ? (sx > 0 ? 0 : 1) : sz > 0 ? 2 : 3)] : ID[k], alta = k === 'porta'; if (alta && (Y >= ALT - 2 || (pega(X, Y + 1, Z) && !BI[pega(X, Y + 1, Z)].sub))) return SOM.nao(); if ((o && o !== ID.agua && !BI[o].sub) || Y >= ALT - 1) return SOM.nao(); if (BI[id].x && !OPACO[pega(X, Y - 1, Z)] && !BI[pega(X, Y - 1, Z)].alt) { SOM.nao(); return aviso(`${nome(k)} precisa de um bloco embaixo.`); } if (k === 'muda' && ![ID.grama, ID.terra].includes(pega(X, Y - 1, Z))) { SOM.nao(); return aviso('A muda pega na grama ou na terra.'); } if (SOLIDO[id] && [EU, ...E].some(e => X + 1 > e.x - e.r && X < e.x + e.r && Z + 1 > e.z - e.r && Z < e.z + e.r && Y + (alta ? 2 : CXB[id].reduce((m, c) => Math.max(m, c[4]), 0) / 16) > e.y + 0.02 && Y < e.y + e.a)) return; gasta(k); S.st.poe++; SOM.poe(); if (alta) bloco(X, Y + 1, Z, id); return bloco(X, Y, Z, id); }
  }
  if (COMIDA[k]) return come(k); if (k === 'regador') aviso('Mire na terra arada.');
}
// ----- cavalo e pesca -----
function desce() { if (!monta) return; monta.x = EU.x + Math.cos(S.yaw) * 0.1; monta.y = EU.y; monta.z = EU.z; monta = null; EU.a = 1.75; hudSujo = true; }
const PEIXES = { lambari: [10, 0.1, () => true], tilapia: [8, 0.25, () => true], traira: [7, 0.45, noiteF], tucunare: [5, 0.5, () => !noite()], pintado: [6, 0.55, () => S.chuva || S.est === 3], pirarucu: [1.4, 0.85, () => true] }; function noiteF() { return noite(); }
function lanca() {
  const [ox, oy, oz] = olho(), [dx, dy, dz] = frente(); let t = 0; for (; t < 9; t += 0.1) { const b = pega(Math.floor(ox + dx * t), Math.floor(oy + dy * t), Math.floor(oz + dz * t)); if (b === ID.agua) break; if (OPACO[b]) t = 99; } if (t >= 9) { SOM.nao(); return aviso('Olhe para a água para pescar.'); }
  P = { x: ox + dx * t, y: Math.floor(oy + dy * t) + 0.86, z: oz + dz * t, f: 'espera', t: 1.5 + Math.random() * 4 }; nota(500, 0.25, 'sine', 0.05, 180); pó(P.x, P.y, P.z, 'agua', 6);
}
function puxa() { if (P.f === 'morde') { const l = Object.keys(PEIXES).filter(k => PEIXES[k][2]()); let r = Math.random() * l.reduce((s, k) => s + PEIXES[k][0], 0); P.k = l.find(k => (r -= PEIXES[k][0]) < 0) || 'lambari'; Object.assign(P, { f: 'luta', dif: PEIXES[P.k][1], pz: 0.15, vz: 0, px: 0.3, alvo: 0.5, prog: 0.35, tam: 0.34, t: 0 }); $('pesca').querySelector('img').src = icone(P.k); SOM.agua(); } else if (P.f === 'espera') { P = null; SOM.agua(); } }
function pescaPasso(dt) {
  P.t -= dt; if (Math.hypot(P.x - EU.x, P.z - EU.z) > 12 || naMao() !== 'vara') { P = null; return; }
  if (P.f === 'espera') { if (P.t < 0) { P.f = 'morde'; P.t = 1.2; nota(880, 0.12); nota(1175, 0.16, 'square', 0.06, 1175, 0.1); pó(P.x, P.y, P.z, 'agua', 14); } return; }
  if (P.f === 'morde') { if (P.t < 0) { P = null; aviso('Escapou! Puxe assim que o peixe morder.'); } return; }
  P.vz += (bu || bq ? 2.4 : -2.1) * dt; P.pz += P.vz * dt; if (P.pz < 0) { P.pz = 0; P.vz *= -0.25; } if (P.pz > 1 - P.tam) { P.pz = 1 - P.tam; P.vz = 0; } if (P.t < 0) { P.t = 0.5 + Math.random() * (1.7 - P.dif); P.alvo = clamp(P.px + (Math.random() - 0.5) * (0.5 + P.dif), 0.03, 0.97); }
  P.px += clamp(P.alvo - P.px, -1, 1) * dt * (1.3 + P.dif * 2.2); const ok = P.px >= P.pz && P.px <= P.pz + P.tam; P.prog += dt * (ok ? 0.34 : -0.2 - P.dif * 0.1); if (Math.random() < 0.2) pó(P.x, P.y, P.z, 'agua', 1);
  const [zona, peixe, , prog] = $('pesca').children; zona.style.cssText = `bottom:${P.pz * 100}%;height:${P.tam * 100}%;background:${ok ? '#7ed04c' : '#c8c84c'}`; peixe.style.bottom = `calc(${P.px * 100}% - 14px)`; prog.style.height = clamp(P.prog, 0, 1) * 100 + '%';
  if (P.prog <= 0) { P = null; SOM.nao(); aviso('Escapou! Segure para subir a barra, solte para descer.'); EU.cd = 0.5; } else if (P.prog >= 1) { ganha(P.k); S.st.pesca++; SOM.sobe(); P = null; EU.cd = 0.6; }
}
// ----- minimapa -----
const corMapa = new Uint32Array(NN), corTex = {}; let tMapa = 0;
function pintaColuna(x, z) {
  let y = ALT - 1; while (y > 0 && (!W[ix(x, y, z)] || CRUZ[W[ix(x, y, z)]])) y--; const id = W[ix(x, y, z)], t = texDe(id, 0) ?? CAM.pedra, c = corTex[t] ||= (() => { const d = camadas[t].getContext('2d').getImageData(0, 0, 32, 32).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return [r / n, g / n, b / n]; })();
  const l = id === ID.agua ? 1 : clamp(0.72 + (y - 28) * 0.018, 0.6, 1.25), q = v => Math.min(255, v * l) | 0; corMapa[x + z * N] = 0xff000000 | q(c[2]) << 16 | q(c[1]) << 8 | q(c[0]);
}
const mctx = $('mapa').getContext('2d'), mim = mctx.createImageData(72, 72), mpx = new Uint32Array(mim.data.buffer);
function minimapa() {
  const X = Math.floor(EU.x) - 36, Z = Math.floor(EU.z) - 36; for (let j = 0; j < 72; j++) for (let i = 0; i < 72; i++) { const x = X + i, z = Z + j; mpx[i + j * 72] = x < 0 || z < 0 || x >= N || z >= N ? 0xffb06a2c : corMapa[x + z * N]; } mctx.putImageData(mim, 0, 0);
  const pt = (x, z, c, r = 2) => { mctx.fillStyle = '#1c1a24'; mctx.fillRect(x - r, z - r, r * 2 + 1, r * 2 + 1); mctx.fillStyle = c; mctx.fillRect(x - r + 1, z - r + 1, r * 2 - 1, r * 2 - 1); }; pt(clamp(Math.round(S.volta[0] - X), 3, 68), clamp(Math.round(S.volta[2] - Z), 3, 68), '#ff5a78', 3); for (const e of E) { const i = Math.round(e.x - X), j = Math.round(e.z - Z); if (i > 1 && j > 1 && i < 70 && j < 70 && (GENTES[e.k] || e.k === 'cavalo')) pt(i, j, e.k === 'cavalo' ? '#c88050' : '#ffd040', 1); }
  mctx.save(); mctx.translate(36.5, 36.5); mctx.rotate(-S.yaw); mctx.fillStyle = '#fff'; mctx.strokeStyle = '#1c1a24'; mctx.lineWidth = 1.5; mctx.beginPath(); mctx.moveTo(0, -6); mctx.lineTo(4.2, 4.5); mctx.lineTo(0, 2); mctx.lineTo(-4.2, 4.5); mctx.closePath(); mctx.stroke(); mctx.fill(); mctx.restore();
}
function rega(x, y, z) { SOM.agua(); let n = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (pega(x + a, y, z + c) === ID.arada) { bloco(x + a, y, z + c, ID.aradam); n++; } pó(x + 0.5, y + 1.2, z + 0.5, 'agua', 10); return n; }
const temAgua = (x, y, z) => { for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) if (pega(x + a, y, z + c) === ID.agua) return true; return false; };
function come(k) { const [f, h] = COMIDA[k]; if (S.fome >= 20 && S.hp >= 20) return aviso('Você está sem fome.'); S.fome = Math.min(20, S.fome + f); S.hp = Math.min(20, S.hp + h); gasta(k); nota(300, 0.08, 'square', 0.05, 200); nota(340, 0.08, 'square', 0.05, 220, 0.12); }
let maoT = ''; function mao(b, f) { const m = $('mao'); if (m.classList.contains('bate') !== b) m.classList.toggle('bate', b); const k = naMao(), u = b && f && S.fer[f] ? urlc(ICF[f][S.fer[f]]) : k ? icone(k) : ''; if (u !== maoT) { maoT = u; m.src = u || 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; } }

function novasCores() { for (const k in corTex) delete corTex[k]; for (const k in _cubo) delete _cubo[k]; for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) pintaColuna(x, z); }
function novoDia(dormiu) {
  S.dia++; for (const k in S.pl) { const i = +k; if (W[i - NN] === ID.aradam) S.pl[k].d++; }
  if (S.dia > DIAS) { S.dia = 1; S.est = (S.est + 1) % 4; if (!S.est) S.ano++; let m = 0; for (const k in S.pl) if (!CULT[S.pl[k].c].e.includes(S.est)) { delete S.pl[k]; W[k] = 0; S.ed[k] = 0; m++; } texturasDaEstacao(S.est); Motor.texturas(); novasCores(); aviso(`Chegou: ${ESTACOES[S.est]}!${m ? ` ${m} planta(s) não resistiram.` : ''}`, null, true); }
  S.chuva = S.est < 3 && Math.random() < 0.24; const mudas = [];
  for (let i = 0; i < W.length; i++) { const b = W[i]; if (b === ID.arada || b === ID.aradam) { const y = Math.floor(i / NN), z = Math.floor((i % NN) / N), x = i % N, m = S.chuva || temAgua(x, y, z) ? ID.aradam : ID.arada; if (m !== b) { W[i] = m; S.ed[i] = m; } } else if (b === ID.muda) mudas.push(i); }
  for (const i of mudas) if (Math.random() < 0.55) { const y = Math.floor(i / NN), z = Math.floor((i % NN) / N), x = i % N; if (x < 3 || z < 3 || x > N - 4 || z > N - 4 || y > ALT - 12 || (Math.abs(EU.x - x) < 2 && Math.abs(EU.z - z) < 2)) continue; const antes = W.slice(y * NN, (y + 10) * NN); W[i] = 0; arvore(x, y, z, Math.random() < 0.25); for (let j = 0; j < antes.length; j++) if (antes[j] !== W[y * NN + j]) S.ed[y * NN + j] = W[y * NN + j]; calculaLuz(x - 17, x + 17, z - 17, z + 17); }
  for (let i = 0; i < NC * NC; i++) sujos.add(i); if (!E.some(e => e.k === 'caramelo')) { cria('caramelo', EU.x + 1.4, EU.y, EU.z + 0.5); SOM.late(); aviso('Um vira-lata caramelo resolveu te seguir!', IC.coracaozinho, true); }
  if (dormiu) aviso(S.chuva ? 'Bom dia! Está chovendo: a horta já está regada.' : 'Bom dia!', null, true); SOM.sobe(); hudSujo = true; salva();
}
function dorme() { fecha(); S.t = 390; S.hp = 20; E = E.filter(e => !TIPO[e.k].mau); if (alvo?.b === ID.cama) S.volta = [EU.x, EU.y, EU.z]; novoDia(true); }

// ================= Painéis =================
const perto = id => { const X = Math.floor(EU.x), Y = Math.floor(EU.y), Z = Math.floor(EU.z); for (let y = -3; y <= 3; y++) for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) if (pega(X + x, Y + y, Z + z) === id) return true; return false; };
const filaU = (u, t, sub, bts = '', cls = '') => `<div class="fila ${cls}"><img src="${u}" alt=""><div><b>${esc(t)}</b><span>${sub}</span></div><div>${bts}</div></div>`, fila2 = (k, ...r) => filaU(icone(k), ...r), bt = (a, t, off) => `<button data-a="${a}" ${off ? 'disabled' : ''}>${t}</button>`;
const custo = de => Object.entries(de).map(([k, n]) => `${S.inv[k] || 0}/${n} ${esc(nome(k).toLowerCase())}`).join(', ');
const vender = () => Object.keys(S.inv).filter(k => preco(k) > 0).sort((a, b) => preco(b) * S.inv[b] - preco(a) * S.inv[a]).map(k => fila2(k, nome(k), `Você tem ${S.inv[k]}. Vale ${$n(preco(k))} cada.`, bt(`vende:${k}:1`, 'Vender 1') + (S.inv[k] > 1 ? bt(`vende:${k}:t`, `Tudo ${$n(preco(k) * S.inv[k])}`) : ''))).join('') || '<p>Nada para vender ainda.</p>';
let vejo = null, fala = '';
const papo = g => `<div class="papo"><img src="${urlc(GENTE[g].b[0])}" alt=""><p>“${esc(fala)}”</p></div>`, loja = l => l.map(([k, p]) => fila2(k, `${nome(k)}, ${$n(p)}`, esc(IT[k][2] || 'Bloco de construção.'), bt(`compra:${k}:${p}:1`, '1', S.grana < p) + bt(`compra:${k}:${p}:5`, '5', S.grana < p * 5))).join('');
const onde = { b: ['perto de uma bancada', () => perto(ID.bancada)], f: ['perto de uma fornalha', () => perto(ID.fornalha)] };
const TELAS = {
  mochila: { t: 'Mochila', abas: ['Itens', 'Ferramentas', 'Criar'], f: a => {
    if (a === 'Ferramentas') { const ok = perto(ID.bancada); return `<p>O jogo usa sozinho a sua melhor ferramenta para cada bloco. ${ok ? '' : 'Para criar, fique perto de uma bancada.'}</p>` + Object.keys(FERR).map(f => { const n = S.fer[f], q = MAT[n + 1]; return filaU(urlc(ICF[f][Math.max(1, n)]), n ? `${FERR[f][0]} ${NIVEL[n]}` : `${FERR[f][0]}: ainda não tem`, q ? `Próxima: ${NIVEL[n + 1]}. ${custo(q)}` : 'A melhor que existe.', q ? bt('ferr:' + f, 'Criar', !ok || !tem(q)) : ''); }).join(''); }
    if (a === 'Criar') { const L = { b: onde.b[1](), f: onde.f[1]() }; return RECEITAS.map((q, i) => ({ q, i, ok: tem(q.de) && (!q.o || L[q.o]) })).sort((x, y) => y.ok - x.ok).map(({ q, i, ok }) => fila2(q.i, nome(q.i) + (q.n ? ` ×${q.n}` : ''), custo(q.de) + (q.o ? `<br>${L[q.o] ? 'Você está' : 'Fique'} ${onde[q.o][0]}` : ''), bt('cria:' + i, 'Criar', !ok))).join(''); }
    const l = Object.keys(S.inv); if (!S.inv[vejo]) vejo = l[0]; const k = vejo; if (!k) return '<p>Mochila vazia.</p>';
    return fila2(k, nome(k), esc(IT[k][2] || (ehBloco(k) ? 'Bloco de construção.' : CULT[k] ? 'Da sua horta.' : 'Funda na fornalha.')) + (preco(k) ? ` Vale ${$n(preco(k))}.` : ''), COMIDA[k] ? bt('come:' + k, 'Comer') : '') + `<p>Toque num espaço da barra para guardar ${esc(nome(k).toLowerCase())} nele:</p><div class="linha">` + S.bar.map((b, i) => `<button data-a="barra:${i}" aria-label="Espaço ${i + 1}" style="width:52px;height:52px;padding:0">${b && S.inv[b] ? `<img src="${icone(b)}" alt="${esc(nome(b))}" style="width:34px;height:34px;object-fit:contain">` : ''}</button>`).join('') + '</div><div class="grade">' + l.map(i => `<button data-a="ver:${i}" aria-pressed="${i === k}" aria-label="${esc(nome(i))}, ${S.inv[i]}">${img(i)}<small>${S.inv[i]}</small></button>`).join('') + '</div>';
  } },
  diario: { t: 'Diário', f: () => `<p>Você está em x ${Math.floor(EU.x)}, z ${Math.floor(EU.z)}, altura ${Math.floor(EU.y)}. A vila fica em x 74, z 69. O norte é onde fica a montanha (z menor).</p><h3>Metas</h3>` + METAS.map(([t, f, p], i) => { const ok = S.metas.includes(i), [v, m] = f(); return fila2(ok ? 'coracao' : 'ouro', t, ok ? 'Feito' : `${Math.min(v, m).toLocaleString('pt-BR')} de ${m.toLocaleString('pt-BR')}. Prêmio: ${$n(p)}<div class="prog"><i style="width:${clamp(v / m, 0, 1) * 100}%"></i></div>`, '', ok ? 'feito' : ''); }).join('') },
  ajustes: { t: 'Menu', f: () => `<div class="linha">${bt('som', S.som ? 'Som: ligado' : 'Som: desligado')}${bt('deita', TELA.quer ? 'Tela: deitada' : 'Tela: em pé')}${bt('cheia', 'Tela cheia')}${bt('vista', vista ? 'Câmera: por trás' : 'Câmera: primeira pessoa')}${bt('salvar', 'Salvar agora')}${bt('volta', 'Voltar para casa')}</div>
    <p>Andar: <kbd>W A S D</kbd>. Pular ou nadar: <kbd>espaço</kbd>. Correr: <kbd>Shift</kbd>. Quebrar: segure o botão esquerdo ou <kbd>F</kbd>. Usar, colocar e conversar: botão direito ou <kbd>R</kbd>. Trocar item: roda do mouse ou <kbd>1</kbd> a <kbd>9</kbd>. Mochila: <kbd>E</kbd>. Câmera: <kbd>V</kbd>. Descer do cavalo: <kbd>X</kbd>. Diário: <kbd>J</kbd>.</p><p>Clique no jogo para o mouse virar a câmera; <kbd>Esc</kbd> solta o mouse. No celular, arraste para olhar, toque rápido para usar e segure o dedo parado para quebrar.</p>
    <h3>Levar o mundo para outro aparelho</h3><p>${salvoOk ? 'O mundo salva sozinho neste navegador.' : 'Este navegador não deixou salvar.'} O código guarda tudo o que você construiu.</p><textarea id="codigo" aria-label="Código do mundo" spellcheck="false">${btoa(JSON.stringify(S))}</textarea><div class="linha">${bt('copiar', 'Copiar código')}${bt('colar', 'Carregar este código')}</div>` },
  cama: { t: 'Cama', f: () => S.t > 1050 || S.t < 330 ? `<p>Dormir cura você, faz a horta crescer e salva o mundo. Você volta para esta cama se desmaiar.</p>${bt('dorme', 'Dormir até amanhã')}` : `<p>Ainda não é noite. Dá para dormir a partir das 17:30.</p>${bt('marca', 'Voltar para cá se desmaiar')}` },
  caixa: { t: 'Caixa de vendas', f: vender },
  rosa: { t: 'Rosa, do armazém', g: 1, abas: ['Comprar', 'Vender'], f: a => a === 'Vender' ? vender() : papo('rosa') + loja([...Object.keys(CULT).filter(c => !CULT[c].g && CULT[c].e.includes(S.est)).map(c => ['s_' + c, CULT[c].s]), ['muda', 15], ['pao', 90], ['palha', 25]]) },
  bento: { t: 'Bento, da forja', g: 1, abas: ['Comprar', 'Vender'], f: a => a === 'Vender' ? vender() : papo('bento') + loja([['tocha', 8], ['carvao', 15], ['tijolo', 9], ['telha', 10], ['telhaazul', 10], ['vidro', 10], ['barra_ferro', 120], ['bancada', 40]]) },
  iris: { t: 'Íris, do museu', g: 1, f: () => papo('iris') + (S.inv.coracao ? `<p>Você trouxe o Coração do Vale!</p>${bt('final', 'Entregar o Coração')}` : S.fim ? '<p>O Coração bate de novo no centro da vila. Obrigada por tudo.</p>' : '<p>O geodo fica ao norte, por volta de x 72, z 30, na altura 9. Só uma picareta de diamante solta o Coração.</p>') + '<h3>Íris paga 30% a mais por pedras</h3>' + (['ametista', 'esmeralda', 'diamante', 'cristal'].filter(k => S.inv[k]).map(k => fila2(k, nome(k), `Você tem ${S.inv[k]}. Aqui vale ${$n(preco(k) * 1.3)}.`, bt('gema:' + k, 'Vender 1'))).join('') || '<p>Volte quando tiver ametistas, esmeraldas ou diamantes.</p>') },
  final: { t: 'O vale acordou', f: () => `<p>Íris colocou o Coração no centro da vila, e a luz dele chega até o mar. Você chegou aqui no ano ${S.ano}, com ${S.st.poe} blocos colocados e ${S.st.colhe} colheitas.</p><p>A ilha é sua. Continue construindo.</p>${bt('fecha', 'Continuar')}` },
};
function abre(p) { if (!TELAS[p]) return; painel = p; aba = TELAS[p].abas?.[0] || ''; if (GENTES[p]) fala = um(GENTES[p].f); solta(); document.body.classList.add('pausa'); if (document.pointerLockElement) document.exitPointerLock(); $('fundo').hidden = false; desenhaPainel(); $('pcorpo').scrollTop = 0; $('painel').querySelector('header button').focus({ preventScroll: true }); }
function fecha() { painel = null; document.body.classList.remove('pausa'); $('fundo').hidden = true; document.activeElement?.blur(); }
function desenhaPainel() { const t = TELAS[painel], foco = document.activeElement?.dataset?.a; $('ptitulo').textContent = t.t; $('pabas').innerHTML = (t.abas || []).map(a => `<button data-a="aba:${a}" aria-pressed="${a === aba}">${a}</button>`).join(''); $('pcorpo').innerHTML = t.f(aba); if (foco) [...$('painel').querySelectorAll('[data-a]')].find(b => b.dataset.a === foco && !b.disabled)?.focus({ preventScroll: true }); }
let confirmado = false;
const ACAO = {
  abre, fecha, aba: a => { aba = a; $('pcorpo').scrollTop = 0; }, ver: k => { vejo = k; }, come, dorme, barra: i => { const j = S.bar.indexOf(vejo); if (j >= 0) S.bar[j] = S.bar[i]; S.bar[i] = vejo; hudSujo = true; }, marca: () => { S.volta = [EU.x, EU.y, EU.z]; aviso('Pronto: você volta para cá se desmaiar.'); fecha(); },
  vende: (k, q) => { if (!S.inv[k]) return; const n = q === 't' ? S.inv[k] : 1; gasta(k, n); S.st.venda += n; dinheiro(preco(k) * n); }, gema: k => { if (!S.inv[k]) return; gasta(k); dinheiro(Math.floor(preco(k) * 1.3)); }, compra: (k, p, n) => { if (S.grana < p * n) return; dinheiro(-p * n); ganha(k, +n); SOM.pega(); },
  cria: i => { const q = RECEITAS[i]; if (!tem(q.de) || (q.o && !onde[q.o][1]())) return; for (const k in q.de) gasta(k, q.de[k]); ganha(q.i, q.n || 1); SOM.pega(); }, ferr: f => { const q = MAT[S.fer[f] + 1]; if (!q || !tem(q) || !perto(ID.bancada)) return; for (const k in q) gasta(k, q[k]); S.fer[f]++; SOM.sobe(); aviso(`${FERR[f][0]} ${NIVEL[S.fer[f]]}!`, ICF[f][S.fer[f]], true); },
  final: () => { if (!S.inv.coracao) return; delete S.inv.coracao; S.fim = true; const y = VILA.y + 1; bloco(78, y, 71, ID.cristal); bloco(78, y + 1, 71, ID.coracao); SOM.sobe(); salva(); abre('final'); },
  desce, deita: () => { TELA.quer = !TELA.quer; try { localStorage.setItem(CHAVE + '-tela', TELA.quer ? 'deitada' : 'em-pe'); } catch { /* só não lembra a escolha */ } Motor.mede(); rotulo(); }, cheia: () => { if (document.fullscreenElement) document.exitFullscreen?.(); else telaCheia(true); },
  som: () => { S.som = !S.som; liga(); }, vista: () => { vista = 1 - vista; }, salvar: () => { guarda(); salva(); aviso(salvoOk ? 'Mundo salvo.' : 'Não deu para salvar aqui. Copie o código.'); }, volta: () => { fecha(); desce(); [EU.x, EU.y, EU.z] = S.volta; EU.vy = EU.queda = 0; },
  copiar: () => { const c = $('codigo'); c.select(); navigator.clipboard?.writeText(c.value).then(() => aviso('Código copiado.'), () => aviso('O código está selecionado: copie à mão.')); }, colar: () => { let s = null; try { s = limpa(JSON.parse(atob($('codigo').value.trim()))); } catch { s = null; } if (!s) return aviso('Esse código não é de um mundo salvo.'); comeca(s); },
  continuar: () => { telaCheia(); const s = lido(); if (s) comeca(s); }, novo: () => { if (lido() && !confirmado) { confirmado = true; $('novo').textContent = 'Apagar o salvo e recomeçar?'; return; } telaCheia(); comeca(novo()); },
};
function rotulo() { $('deitar').hidden = !document.body.classList.contains('toque') || innerWidth > innerHeight; $('deitar').textContent = TELA.quer ? 'Jogar em pé' : 'Jogar deitado'; }
// Tela cheia e trava deitada, onde o aparelho deixa; onde não deixa, o próprio jogo gira
function telaCheia(pedido) { if (!pedido && !document.body.classList.contains('toque')) return; try { document.documentElement.requestFullscreen?.()?.then(() => TELA.quer && screen.orientation?.lock?.('landscape'))?.catch(() => { if (pedido) aviso('Este aparelho não deixou abrir em tela cheia.'); }); } catch { /* segue sem tela cheia */ } }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; liga(); const [a, ...r] = b.dataset.a.split(':'); ACAO[a](...r); if (painel && a !== 'abre') desenhaPainel(); });
$('fundo').addEventListener('pointerdown', ev => { if (ev.target === $('fundo')) fecha(); });

// ================= Controles =================
const tecla = new Set(); let man = { x: 0, y: 0 }, bq = false, bu = false, arr = null, pulaT = false, semTrava = false;
function solta() { tecla.clear(); man = { x: 0, y: 0 }; bq = bu = pulaT = false; arr = null; mina = 0; }
const cv = $('tela'), olha = (dx, dy, k) => { S.yaw -= dx * k; S.pit = clamp(S.pit - dy * k, -1.55, 1.55); };
addEventListener('keydown', ev => {
  if (!jogando || ev.ctrlKey || ev.metaKey || ev.altKey) return; if (ev.target.tagName === 'TEXTAREA' && ev.key !== 'Escape') return; const k = ev.key.toLowerCase(); liga(); if (k === 'escape') return painel ? fecha() : abre('ajustes');
  if (k === 'e' || k === 'j') { const p = k === 'e' ? 'mochila' : 'diario'; return painel ? fecha() : abre(p); } if (painel) return; if (k === ' ' || k.startsWith('arrow')) ev.preventDefault(); tecla.add(k); if (k === 'f') bq = true; if (k === 'r' && !ev.repeat) { usa(); bu = true; } if (k === 'x') desce(); if (k === 'v' && !ev.repeat) vista = 1 - vista; if (/^[1-9]$/.test(k)) { S.sel = k - 1; hudSujo = true; }
});
addEventListener('keyup', ev => { const k = ev.key.toLowerCase(); tecla.delete(k); if (k === 'f') bq = false; if (k === 'r') bu = false; }); addEventListener('blur', solta);
const toque = () => { if (document.body.classList.contains('toque')) return; document.body.classList.add('toque'); Motor?.mede(); rotulo(); };
try { TELA.quer = localStorage.getItem(CHAVE + '-tela') !== 'em-pe'; } catch { TELA.quer = true; } if (matchMedia('(pointer: coarse)').matches) toque(); addEventListener('resize', rotulo);
cv.addEventListener('contextmenu', ev => ev.preventDefault());
cv.addEventListener('pointerdown', ev => {
  if (!jogando || painel) return; liga(); if (ev.pointerType === 'touch') { toque(); if (arr) return; arr = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now(), m: 0, dedo: true }; return; }
  if (!document.pointerLockElement && !semTrava) { try { const p = cv.requestPointerLock?.(); p?.catch?.(() => { semTrava = true; aviso('Arraste para olhar. F quebra, R usa.'); }); if (!cv.requestPointerLock) semTrava = true; } catch { semTrava = true; } return; }
  if (document.pointerLockElement) { if (ev.button === 0) bq = true; if (ev.button === 2) { usa(); bu = true; } } else if (ev.button === 2) { usa(); bu = true; } else arr = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
});
document.addEventListener('pointerlockerror', () => { semTrava = true; });
addEventListener('pointermove', ev => { if (document.pointerLockElement) return olha(clamp(ev.movementX, -200, 200), clamp(ev.movementY, -200, 200), 0.0024); if (arr && arr.id === ev.pointerId) { const [a, b] = local(ev.clientX - arr.x, ev.clientY - arr.y); arr.m += Math.abs(a) + Math.abs(b); if (!arr.dedo || arr.m > 9 || arr.quebra) olha(a, b, 0.0062); arr.x = ev.clientX; arr.y = ev.clientY; } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, ev => { if (arr?.id === ev.pointerId) { if (arr.quebra) bq = false; else if (arr.dedo && t === 'pointerup' && arr.m < 10 && performance.now() - arr.t < 260 && jogando && !painel) usa(); arr = null; } if (ev.pointerType === 'mouse') { if (ev.button === 0) bq = tecla.has('f'); if (ev.button === 2) bu = false; } });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) solta(); });
addEventListener('wheel', ev => { if (jogando && !painel) { S.sel = (S.sel + (ev.deltaY > 0 ? 1 : 8)) % 9; hudSujo = true; } }, { passive: true });
$('atalhos').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { S.sel = +b.dataset.i; hudSujo = true; b.blur(); } });
for (const [id, f, g] of [['tquebra', () => { bq = true; }, () => { bq = false; }], ['tusa', () => { usa(); bu = true; }, () => { bu = false; }], ['tpula', () => { pulaT = true; }, () => { pulaT = false; }]]) { const b = $(id); b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.setPointerCapture(ev.pointerId); liga(); f(); }); b.addEventListener('lostpointercapture', g); b.addEventListener('contextmenu', ev => ev.preventDefault()); }
const mc = $('manche'), mexe = ev => { const r = mc.getBoundingClientRect(), [dx, dy] = local(ev.clientX - r.x - r.width / 2, ev.clientY - r.y - r.height / 2), d = Math.hypot(dx, dy), l = Math.min(1, 44 / (d || 1)), q = Math.min(1, d / 44); man = d < 9 ? { x: 0, y: 0 } : { x: dx / d * q, y: dy / d * q }; mc.firstElementChild.style.transform = `translate(${dx * l}px,${dy * l}px)`; };
mc.addEventListener('pointerdown', ev => { mc.setPointerCapture(ev.pointerId); liga(); mexe(ev); }); mc.addEventListener('pointermove', ev => { if (mc.hasPointerCapture(ev.pointerId)) mexe(ev); }); mc.addEventListener('lostpointercapture', () => { man = { x: 0, y: 0 }; mc.firstElementChild.style.transform = ''; });

// ================= Passo =================
const guarda = () => { S.x = EU.x; S.y = EU.y; S.z = EU.z; };
function passo(dt) {
  if (arr?.dedo && !arr.quebra && arr.m < 9 && performance.now() - arr.t > 330) { arr.quebra = true; bq = true; }
  if (P) pescaPasso(dt); EU.deg *= Math.exp(-dt * 14); EU.cd -= dt; EU.inv -= dt; const at = S.t; S.t += dt * 2; if (at < 360 && S.t >= 360) novoDia(false); if (S.t >= 1440) S.t -= 1440;
  const K = k => tecla.has(k); let f = (K('w') || K('arrowup') ? 1 : 0) - (K('s') || K('arrowdown') ? 1 : 0) - man.y, l = (K('d') || K('arrowright') ? 1 : 0) - (K('a') || K('arrowleft') ? 1 : 0) + man.x; const m = Math.hypot(f, l); if (m > 1) { f /= m; l /= m; }
  const corre = K('shift') && S.fome > 4, v = P?.f === 'luta' ? 0.01 : EU.agua ? 3 : monta ? 9 : corre ? 6.6 : 4.5, sy = Math.sin(S.yaw), cy = Math.cos(S.yaw), q = Math.min(1, dt * (EU.chao ? 14 : 5)); EU.kx = (EU.kx || 0) * 0.9; EU.kz = (EU.kz || 0) * 0.9;
  EU.vx = mix(EU.vx, (-sy * f + cy * l) * v, q) + EU.kx * dt * 8; EU.vz = mix(EU.vz, (-cy * f - sy * l) * v, q) + EU.kz * dt * 8; const pula = K(' ') || pulaT;
  if (EU.agua) { EU.vy += ((pula ? 4.2 : -2) - EU.vy) * Math.min(1, dt * 5); EU.queda = 0; if (pula && EU.trava) EU.vy = 6.5; } else { EU.vy = Math.max(-40, EU.vy - 26 * dt); if (pula && EU.chao) { EU.vy = monta ? 10.5 : 8.5; EU.chao = false; } }
  if (EU.trava && EU.chao && m > 0.4 && (monta || document.body.classList.contains('toque'))) EU.vy = 8.5; // no celular, sobe degraus sozinho
  const vy = EU.vy, y0 = EU.y; anda(EU, dt); if (EU.y < y0) EU.queda += y0 - EU.y; if (EU.chao) { if (EU.queda > 4.2 && vy < -8) fere(Math.floor(EU.queda - 3)); EU.queda = 0; } else if (vy > 0) EU.queda = 0; EU.anda = m > 0.1 && EU.chao ? (EU.anda || 0) + dt * v : 0;
  if (monta) { if (EU.agua) desce(); else { Object.assign(monta, { x: EU.x, y: EU.y, z: EU.z, vx: EU.vx, vz: EU.vz, mov: m > 0.1 }); monta.t += dt; } }
  const cab = pega(Math.floor(EU.x), Math.floor(EU.y + 1.6), Math.floor(EU.z)) === ID.agua; ar = cab ? ar - dt : Math.min(10, ar + dt * 5); if (ar < 0) { ar = 1; fere(2); aviso('Sem ar! Suba para respirar.'); }
  S.fome = Math.max(0, S.fome - dt * (corre && m > 0.1 ? 0.045 : 0.018)); cura -= dt; if (cura < 0) { cura = 3; if (S.fome > 14 && S.hp < 20) { S.hp++; hudSujo = true; } if (S.fome <= 0 && S.hp > 4) { S.hp--; hudSujo = true; } }
  alvo = raio(5); bichoAlvo = miraBicho(Math.min(4.2, alvo ? alvo.t + 0.3 : 9)); if (bq && !P) quebrando(dt); else { mina = 0; mao(EU.cd > 0.02 && $('mao').classList.contains('bate')); } if (bu && EU.cd < -0.02) { const k = naMao(); if (!bichoAlvo && k && (ehBloco(k) || k === 'enxada' || k.startsWith('s_')) && alvo && ![ID.bancada, ID.fornalha, ID.caixa, ID.cama].includes(alvo.b)) usa(); }
  if ((tMapa -= dt) < 0) { tMapa = 0.12; minimapa(); } criaturas(dt); musica(dt); relog += dt; if (relog > 0.5) { relog = 0; hudSujo = true; METAS.forEach(([t, g, p], i) => { if (S.metas.includes(i)) return; const [a, b] = g(); if (a >= b) { S.metas.push(i); dinheiro(p); SOM.sobe(); aviso(`Meta cumprida: ${t}. ${$n(p)}`, null, true); } }); } if ((autoS += dt) > 10) { autoS = 0; guarda(); salva(); }
}
let cura = 3;

// ================= Desenho =================
const misturaC = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
function desenha(tempo) {
  let x, y, z, yaw = S.yaw, pit = S.pit;
  if (jogando) { [x, y, z] = olho(); if (!CALMO && EU.anda && !vista) y += Math.sin(EU.anda * 2.1) * 0.045; if (vista) { const [a, b, c] = frente(); let d = 0; while (d < 4.6 && !cheio(x - a * (d + 0.4), y + 0.5 - b * (d + 0.4), z - c * (d + 0.4))) d += 0.2; x -= a * d; y += 0.5 * Math.min(1, d) - b * d; z -= c * d; } }
  else { const a = CALMO ? 0.5 : tempo / 26000 + 0.5; x = 74 + Math.sin(a) * 27; z = 71 + Math.cos(a) * 27; y = 47; yaw = a; pit = -0.36; }
  const cam = Motor.camera(x, y, z, yaw, pit, jogando && tecla.has('shift') && EU.anda ? 1.32 : 1.22), D = jogando ? luzDia() : 1, t = jogando ? S.t : 640;
  const lz = (X, Y, Z) => { const i = [Math.floor(X), Math.floor(Y), Math.floor(Z)]; if (i[0] < 0 || i[2] < 0 || i[0] >= N || i[2] >= N || i[1] < 0) return [255, 0]; if (i[1] >= ALT) return [255, 0]; const j = ix(...i); return [CEU[j] * 17, BRI[j] * 17]; };
  function fila3(e, n, espelha, pisca) { const [w, h] = MEDIDA[n], s = TIPO[e.k]?.e || 0.078, [a, b] = lz(e.x, e.y + 0.5, e.z), uv = espelha ? [w, 32 - h, 0, 32] : [0, 32 - h, w, 32]; Motor.figura(e.x, e.y - 0.04, e.z, w * s, h * s, CAM[n], uv, pisca ? 130 : 255, pisca ? 255 : a, pisca ? 255 : b); }
  if (P) { Motor.figura(P.x, P.y + (P.f === 'morde' ? -0.12 : Math.sin(tempo / 300) * 0.03), P.z, 0.16, 0.16, CAM.telha, [0, 0, 16, 8], 255, 255, 200); const [a, b, c] = frente(), h = [x + a * 0.9 + cam.r[0] * 0.42, y - 0.12 + b * 0.9, z + c * 0.9 + cam.r[2] * 0.42]; for (let i = 1; i < 26; i++) { const k = i / 26; Motor.figura(mix(h[0], P.x, k), mix(h[1], P.y + 0.1, k) - Math.sin(k * Math.PI) * (P.f === 'luta' ? 0.02 : 0.3), mix(h[2], P.z, k), 0.014 + k * 0.02, 0.014 + k * 0.02, CAM.branco, [0, 0, 32, 32], 255, 255, 180); } }
  for (const e of E) { if (e === monta && !vista) continue; if (Math.hypot(e.x - x, e.z - z) > 60) continue; const s = TIPO[e.k].s, i = s.length === 1 ? 0 : e.k === 'caramelo' ? (e.mov ? Math.floor(e.t * 9) % 2 : 2) : e.mov ? (s.length === 3 ? [1, 0, 2, 0][Math.floor(e.t * 5) % 4] : Math.floor(e.t * 5) % 2) : 0, dir = e.vx * cam.r[0] + e.vz * cam.r[2]; if (Math.abs(dir) > 0.25) e.esp = dir < 0; fila3(e, s[i], !GENTES[e.k] && e.esp, e.pisca > 0); }
  if (jogando && vista) { const s = EU.anda ? [1, 0, 2, 0][Math.floor(EU.anda * 1.6) % 4] : 0; fila3({ k: 'eu', x: EU.x, y: EU.y + (monta ? 0.75 : 0), z: EU.z }, 'eu' + s); }
  for (const p of part) { const [a, b] = lz(p.x, p.y, p.z), s = 0.11; Motor.figura(p.x, p.y, p.z, s, s, p.c, [p.u, p.v, p.u + 4, p.v + 4], 235, a, b); }
  if (jogando && S.chuva && !CALMO) for (let i = 0; i < 200; i++) { const X = Math.floor(x) + (ruido(i, 1) - 0.5) * 26, Z = Math.floor(z) + (ruido(i, 2) - 0.5) * 26, Y = y + 9 - (ruido(i, 3) * 18 + tempo / 1000 * 17) % 18; if (lz(X, Y, Z)[0] > 230) Motor.figura(X, Y, Z, 0.5, 0.7, CAM.chuva, [0, 0, 32, 32], 255, 255, 60); }
  if (jogando && noite() && !S.chuva && S.est < 3) for (let i = 0; i < 40; i++) { const b = Math.sin(tempo / 500 + i * 2); if (b < 0) continue; const X = 74 + (ruido(i, 5) - 0.5) * 60 + Math.sin(tempo / 1900 + i) * 2, Z = 70 + (ruido(i, 6) - 0.5) * 40 + Math.cos(tempo / 1500 + i) * 2; Motor.figura(X, 35.2 + ruido(i, 7) * 1.6 + Math.sin(tempo / 900 + i) * 0.4, Z, 0.07, 0.07, CAM.lampada, [12, 12, 16, 16], 255, 255, 255); }
  if (jogando && !painel && alvo) { const B = CRUZ[alvo.b] ? [[2, 0, 2, 14, 14, 14]] : caixas(alvo.b, alvo.x, alvo.y, alvo.z), a = B.reduce((m, c) => Math.max(m, c[4]), 0) / 16; Motor.aresta(alvo.x, alvo.y, alvo.z, B.reduce((m, c) => m.map((v, i) => i < 3 ? Math.min(v, c[i]) : Math.max(v, c[i]))), CAM.preto); if (mina > 0) { Motor.cubo(alvo.x, alvo.y, alvo.z, CAM['racha' + Math.min(3, Math.floor(mina * 4))], 0.006, a); } }
  const ang = (t - 360) / 1440 * Math.PI * 2, sol = [Math.cos(ang), Math.sin(ang), 0.28], nl = Math.hypot(...sol); const po = clamp(1 - Math.abs(t - 1130) / 100, 0, 1) + clamp(1 - Math.abs(t - 360) / 70, 0, 1); let fog = misturaC([0.05, 0.07, 0.16], S.chuva && jogando ? [0.6, 0.66, 0.74] : [0.72, 0.87, 0.97], D), alto = misturaC([0.02, 0.03, 0.1], S.chuva && jogando ? [0.45, 0.52, 0.62] : [0.25, 0.55, 0.92], D); fog = misturaC(fog, [1, 0.58, 0.36], Math.min(0.7, po) * (S.chuva ? 0.3 : 1)); let neb = (Math.min(innerWidth, innerHeight) < 520 ? 72 : 96) * [1, 0.85, 0.66][Motor.nivel];
  if (jogando && pega(Math.floor(x), Math.floor(y), Math.floor(z)) === ID.agua) { fog = misturaC([0.02, 0.08, 0.2], [0.12, 0.38, 0.66], D); alto = fog; neb = 20; } else if (jogando && y < 28 && lz(x, y, z)[0] < 40) { fog = [0.03, 0.03, 0.05]; alto = fog; neb = 44; }
  Motor.desenha({ dia: D, fog, alto, sol: sol.map(v => v / nl), t: CALMO ? 0 : tempo / 1000, neb: jogando ? neb : 130, lanterna: jogando ? 1 : 0, nub: S.chuva && jogando ? 0.3 : 0.56 });
}
const GUIA = [
  [() => S.st.colhe, () => 'Ao lado da casa tem uma horta: use (botão direito) os nabos maduros'], [() => (S.inv.tronco || 0) + (S.inv.tabuas || 0) > 0 || S.fer.pic, () => 'Quebre troncos de árvore (segure o botão esquerdo)'], [() => S.fer.pic, () => 'Mochila, Criar: faça 4 tábuas. Perto da bancada da casa, crie a picareta'], [() => S.fer.pic > 1, () => 'Quebre pedra na montanha ao norte e crie a picareta de pedra'], [() => S.st.poe > 5, () => 'Escolha blocos na barra e construa algo'], [() => S.dia > 1 || S.est, () => 'Quando anoitecer, durma na cama de casa'],
  [() => S.st.pesca, () => 'Crie uma vara de pesca e pesque no lago, a leste'], [() => S.st.venda, () => 'Venda algo na caixa ao lado da casa ou para Rosa'], [() => S.fer.pic > 2, () => 'Ache ferro abaixo do nível do mar, funda na fornalha e crie a picareta de ferro'], [() => S.st.gema, () => 'Plante uma ametista em terra arada'], [() => S.fer.pic > 3, () => 'Diamante fica abaixo da altura 11: crie a picareta de diamante'], [() => S.fim, () => 'Ache o Coração do Vale sob a montanha (x 72, z 30, altura 9) e leve para Íris'],
];
function dica() {
  if (painel) return ''; const T = document.body.classList.contains('toque'), u = T ? 'Usar' : document.pointerLockElement ? 'Botão direito' : 'R'; if (!T && !document.pointerLockElement && !semTrava) return 'Clique para olhar com o mouse';
  if (P) return P.f === 'espera' ? 'Esperando o peixe...' : P.f === 'morde' ? `${u}: puxe agora!` : 'Segure sobe, solte desce';
  if (bichoAlvo) { const k = bichoAlvo.k; if (GENTES[k]) return `${u}: falar com ${GENTES[k].n}`; if (k === 'cavalo') return `${u}: montar`; if (['vaca', 'galinha', 'ovelha'].includes(k)) return bichoAlvo.deu === S.dia ? '' : `${u}: pegar ${{ vaca: 'leite', galinha: 'ovo', ovelha: 'lã' }[k]}`; if (k === 'caramelo') return `${u}: fazer carinho`; return ''; }
  if (!alvo) return monta && !T ? 'X: descer do cavalo' : ''; const b = alvo.b; if (ehPorta(b)) return `${u}: abrir ou fechar`; if (b === ID.planta) { const p = S.pl[ix(alvo.x, alvo.y, alvo.z)]; return p && p.d >= CULT[p.c].d ? `${u}: colher` : ''; } return { [ID.cama]: `${u}: dormir`, [ID.caixa]: `${u}: vender`, [ID.bancada]: `${u}: criar`, [ID.fornalha]: `${u}: fundir` }[b] || '';
}
let ult = '';
function hud() {
  hudSujo = false; const t = Math.floor(S.t / 10) * 10; $('hora').textContent = `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; $('data').textContent = `${ESTACOES[S.est]}, dia ${S.dia}`; $('grana').innerHTML = `<img src="${urlc(IC.moeda)}" alt="">${Math.floor(S.grana).toLocaleString('pt-BR')}`;
  $('descer').hidden = !monta; const g = GUIA.find(([f]) => !f()), G2 = g ? g[1]() : ''; $('guia').textContent = document.body.classList.contains('toque') ? G2.replace('use (botão direito)', 'toque em Usar mirando').replace('segure o botão esquerdo', 'segure Quebrar') : G2;
  const barra = (v, c, n) => Array.from({ length: 10 }, (_, i) => `<img src="${urlc(c)}" alt="" class="${v >= i * 2 + 1.5 ? '' : v >= i * 2 + 0.5 ? 'meio' : 'off'}">`).join('') + `<span hidden>${n}</span>`; const h = barra(Math.ceil(S.hp), IC.coracaozinho, 'vida') + '|' + barra(S.fome, IC.pao, 'fome') + '|' + S.bar.map((k, i) => { const ok = k && S.inv[k]; return `<button data-i="${i}" aria-pressed="${i === S.sel}" aria-label="${ok ? esc(nome(k)) : 'Vazio'}" title="${ok ? esc(nome(k)) : ''}">${ok ? img(k) + (S.inv[k] > 1 ? `<small>${S.inv[k]}</small>` : '') : ''}</button>`; }).join(''); if (h !== ult) { ult = h; const [a, b, c] = h.split('|'); $('vida').innerHTML = a; $('fome').innerHTML = b; $('atalhos').innerHTML = c; }
}
let ant = 0;
let mq = 0, nq = 0;
function quadro(tempo) {
  if (jogando && gerado > NC * NC && !painel && !document.hidden && tempo - ant < 400) { mq += tempo - ant; if (++nq === 100) { if (mq / nq > 27 && Motor.nivel < 2) Motor.nivel++; mq = nq = 0; } } // engasgou: desenha mais leve
  const dt = Math.min(0.05, (tempo - ant) / 1000 || 0); ant = tempo;
  if (sujos.size) { const t0 = performance.now(), cx = (jogando ? EU.x : 72) / CH, cz = (jogando ? EU.z : 72) / CH, l = [...sujos].map(k => [Math.hypot(k % NC + 0.5 - cx, Math.floor(k / NC) + 0.5 - cz), k]).sort((a, b) => a[0] - b[0]); for (const [, k] of l) { refaz(k); gerado++; if (performance.now() - t0 > (gerado < NC * NC ? 24 : 5)) break; } }
  if (jogando && !painel && !document.hidden && gerado > 9) passo(dt); for (const p of part) { p.t -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } part = part.filter(p => p.t > 0);
  desenha(tempo); $('pesca').hidden = P?.f !== 'luta' || !!painel; if (jogando) { if (hudSujo) hud(); const d = dica(); if ($('dica').textContent !== d) $('dica').textContent = d; } requestAnimationFrame(quadro);
}
function comeca(s) { S = s; jogando = true; texturasDaEstacao(S.est); Motor.texturas(); montaMundo(); EU.x = S.x; EU.y = S.y; EU.z = S.z; for (let i = 0; i < 40 && bate(EU, EU.x, EU.y, EU.z); i++) EU.y += 0.5; EU.vx = EU.vy = EU.vz = EU.queda = 0; EU.inv = 2; part = []; ult = maoT = ''; hudSujo = true; mao(false); $('abertura').hidden = true; $('hud').hidden = false; fecha(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && jogando) { guarda(); salva(); } }); addEventListener('pagehide', () => { if (jogando) { guarda(); salva(); } });
function sprites() {
  texturasFixas(); texturasDaEstacao(0); for (const c in CULT) for (let e = 0; e < 4; e++) regSprite('pl_' + c + e, planta(c, e)); GENTE.zumbi = pessoa({ palha: 1, cabelo: '#2c4a30', pele: '#7cb45c', pele2: '#5c9440', camisa: '#7a5a8a', camisa2: '#5e4470', calca: '#4a5468', calca2: '#3a4254' });
  for (let i = 0; i < 3; i++) { regSprite('zumbi' + i, GENTE.zumbi.b[i]); regSprite('eu' + i, GENTE.eu.c[i]); regSprite('caramelo' + i, BICHINHO.caramelo[i]); } for (const g in GENTES) regSprite(g + '0', GENTE[g].b[0]); for (let i = 0; i < 2; i++) { for (const k of ['galinha', 'vaca', 'ovelha', 'cavalo']) regSprite(k + i, BICHINHO[k][i]); for (const k of ['gosma', 'magma']) regSprite(k + i, BICHO[k][i]); }
}
function inicia(d) {
  sprites(); Motor.texturas(); const s = d?.S && limpa(d.S); if (s) { comeca(s); requestAnimationFrame(quadro); return; } const l = lido(); S = novo(); S.sem = l ? l.sem : 77; montaMundo(); $('continuar').hidden = !l; $('novo').hidden = false; $('chamada').textContent = 'Plante, construa, desça às cavernas e sobreviva à noite, bloco por bloco.'; requestAnimationFrame(quadro);
}
if (!Motor) $('chamada').textContent = 'Este navegador não conseguiu abrir gráficos 3D (WebGL2). Tente outro navegador ou aparelho.';
else { const q = window.claude?.hot; q?.snapshot?.(() => { if (!jogando) return {}; guarda(); return { S }; }); setTimeout(() => { if (q?.ready) q.ready(inicia); else inicia(q?.data ?? {}); }, 30); }
window.__vale = { get P() { return P; }, get monta() { return monta; }, set bu(v) { bu = v; }, bate, apoio, raio, minimapa, get S() { return S; }, EU, get E() { return E; }, get alvo() { return alvo; }, get bichoAlvo() { return bichoAlvo; }, get gerado() { return gerado; }, set bq(v) { bq = v; }, set vista(v) { vista = v; }, usa, quebra, bloco, ganha, abre, fecha, dorme, novoDia, cria, comeca, novo, limpa, ACAO, passo, tecla, tentaNascer };
}
