'use strict';
{
const $ = id => document.getElementById(id);
const CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const um = l => l[Math.floor(Math.random() * l.length)];
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

// ================= Dados =================
const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'], DIAS = 12;
const CULT = { // dias para crescer, estações, rebrota
  nabo: { d: 4, e: [0], s: 20 }, batata: { d: 6, e: [0], s: 45 }, morango: { d: 7, e: [0], s: 95, r: 3 },
  tomate: { d: 6, e: [1], s: 55, r: 3 }, melao: { d: 9, e: [1], s: 85 }, milho: { d: 7, e: [1, 2], s: 65, r: 4 },
  abobora: { d: 9, e: [2], s: 100 }, uva: { d: 6, e: [2], s: 60, r: 3 }, neve: { d: 5, e: [3], s: 45 },
};
const IT = {
  nabo: ['Nabo', 38], batata: ['Batata', 88], morango: ['Morango', 60], tomate: ['Tomate', 42], melao: ['Melão', 210], milho: ['Milho', 65], abobora: ['Abóbora', 260], uva: ['Uva', 48], neve: ['Couve-de-neve', 95],
  cogumelo: ['Cogumelo', 30, 'Dá para comer: recupera 18 de energia.'], flor: ['Flor do vale', 22, 'Cresce solta na mata.'],
  madeira: ['Madeira', 3, 'Vem das árvores.'], pedra: ['Pedra', 2, 'Vem das rochas.'], fibra: ['Fibra', 2, 'Vem do mato.'], gosma: ['Gosma', 9, 'Deixada pelos bichos da mina.'], geodo: ['Geodo', 30, 'Bento abre na forja. Pode ter um mineral raro.'],
  carvao: ['Carvão', 8, 'Combustível para fundir barras.'], cobre: ['Cobre', 9], ferro: ['Hematita', 15], ouro: ['Ouro', 32],
  quartzo: ['Quartzo', 16], ametista: ['Ametista', 70], topazio: ['Topázio', 80], aguamarinha: ['Água-marinha', 110], malaquita: ['Malaquita', 55], fluorita: ['Fluorita', 65], esmeralda: ['Esmeralda', 160], opala: ['Opala', 190], rubi: ['Rubi', 220], turmalina: ['Turmalina Paraíba', 270], diamante: ['Diamante', 420],
  coracao: ['Coração do Vale', 0, 'Leve para Íris, no museu.'],
  barra_cobre: ['Barra de cobre', 65], barra_ferro: ['Barra de ferro', 110], barra_ouro: ['Barra de ouro', 210],
  pao: ['Pão', 20, 'Recupera 35 de energia e 20 de vida.'], sopa: ['Sopa da horta', 90, 'Recupera 80 de energia e 60 de vida.'],
  po: ['Pó mineral', 12, 'Adubo: a planta cresce mais rápido e pode render em dobro.'], bomba: ['Bomba', 25, 'Quebra tudo em volta. Afaste-se!'],
  aspersor: ['Aspersor', 80, 'Toda manhã rega os 4 canteiros ao lado.'], aspersor2: ['Aspersor dourado', 240, 'Toda manhã rega os 24 canteiros em volta.'],
};
const FATO = {
  quartzo: 'Dureza 7. Dióxido de silício, um dos minerais mais comuns da crosta.', cobre: 'Dureza 2,5 a 3. Metal que pode surgir puro na natureza.', ferro: 'Dureza 5 a 6. Óxido de ferro; risca vermelho e é o principal minério de ferro.', ouro: 'Dureza 2,5 a 3. Tão maleável que vira folha finíssima.',
  ametista: 'Dureza 7. É quartzo roxo: a cor vem do ferro e da radiação natural.', topazio: 'Dureza 8. O topázio imperial é famoso em Ouro Preto, Minas Gerais.', aguamarinha: 'Dureza 7,5 a 8. Berilo azul, irmã da esmeralda.', malaquita: 'Dureza 3,5 a 4. Carbonato de cobre, sempre verde.', fluorita: 'Dureza 4. Muitas brilham sob luz ultravioleta: daí vem "fluorescência".',
  esmeralda: 'Dureza 7,5 a 8. Berilo verde, colorido por cromo ou vanádio.', opala: 'Dureza 5,5 a 6,5. Guarda água na estrutura; no Brasil, vem de Pedro II, no Piauí.', rubi: 'Dureza 9. Coríndon vermelho por causa do cromo; o azul é a safira.', turmalina: 'Dureza 7 a 7,5. O azul neon vem do cobre; foi descoberta na Paraíba nos anos 1980.', diamante: 'Dureza 10. Carbono puro, no topo da escala de Mohs.',
};
const MUSEU = Object.keys(FATO), GEMAS = MUSEU.filter(k => !['cobre', 'ferro', 'ouro'].includes(k));
for (const c in CULT) IT['s_' + c] = ['Semente de ' + IT[c][0].toLowerCase(), Math.floor(CULT[c].s / 3), `Cresce em ${CULT[c].d} dias${CULT[c].r ? `, depois dá de novo a cada ${CULT[c].r}` : ''}. ${CULT[c].e.map(e => ESTACOES[e]).join(' e ')}.`];
for (const g of GEMAS) {
  const d = IT[g][1] > 150 ? 8 : IT[g][1] > 60 ? 6 : 4;
  CULT['sc_' + g] = { d, e: [0, 1, 2, 3], gema: g };
  IT['sc_' + g] = ['Muda de ' + IT[g][0].toLowerCase(), Math.floor(IT[g][1] / 2), `Plante em terra arada e regue: vira cristal em ${d} dias, em qualquer estação.`];
}
for (const g of MUSEU) IT[g][2] = FATO[g];
const nome = k => IT[k][0], preco = k => IT[k][1];
const COMIDA = { cogumelo: [18, 5], pao: [35, 20], sopa: [80, 60], morango: [15, 8], tomate: [12, 6], uva: [12, 6], melao: [30, 15], milho: [12, 6] };
const RECEITAS = [
  { i: 'barra_cobre', de: { cobre: 5, carvao: 1 } }, { i: 'barra_ferro', de: { ferro: 5, carvao: 1 } }, { i: 'barra_ouro', de: { ouro: 5, carvao: 1 } },
  { i: 'po', n: 5, de: { quartzo: 1, pedra: 5 } }, { i: 'aspersor', de: { barra_cobre: 1, pedra: 10 } }, { i: 'aspersor2', de: { barra_ouro: 1, barra_ferro: 1, quartzo: 2 } },
  { i: 'bomba', n: 2, de: { carvao: 2, ferro: 2 } }, { i: 'sopa', de: { batata: 1, nabo: 1, cogumelo: 1 } }, { i: 'pao', n: 2, de: { milho: 1, madeira: 2 } },
];
const TOOLS = { enxada: 'Enxada', regador: 'Regador', picareta: 'Picareta', machado: 'Machado', espada: 'Espada' };
const MELHORA = [null, { p: 400, i: 'barra_cobre', q: 3, n: 'de cobre' }, { p: 1200, i: 'barra_ferro', q: 4, n: 'de aço' }, { p: 3500, i: 'barra_ouro', q: 5, n: 'de ouro' }];
const METAS = [
  ['Colha 5 plantas', () => [S.st.colhe, 5], 100], ['Entregue uma encomenda do mural', () => [S.st.enc, 1], 80], ['Chegue ao andar 5 da mina', () => [S.fundo, 5], 150],
  ['Doe 3 minerais ao museu', () => [S.museu.length, 3], 150], ['Melhore uma ferramenta', () => [Math.max(...Object.values(S.tools)), 1], 200], ['Colha uma gema plantada na horta', () => [S.st.gema, 1], 300],
  ['Chegue ao andar 15', () => [S.fundo, 15], 500], ['Doe 8 minerais', () => [S.museu.length, 8], 500], ['Junte $ 10.000', () => [S.grana, 10000], 1000],
  ['Chegue ao andar 30', () => [S.fundo, 30], 1500], ['Complete a coleção do museu', () => [S.museu.length, MUSEU.length], 3000], ['Devolva o Coração ao vale', () => [S.fim ? 1 : 0, 1], 5000],
];

// ================= Vale =================
const PREDIO = [{ k: 'casa', x: 5, y: 7 }, { k: 'loja', x: 25, y: 7, g: 'rosa' }, { k: 'forja', x: 31, y: 7, g: 'bento' }, { k: 'museu', x: 41, y: 7, g: 'iris' }];
const FIXO = [{ k: 'caixa', x: 11, y: 9 }, { k: 'mural', x: 24, y: 10 }];
const POSTES = [[13, 11], [24, 14], [36, 11], [40, 14], [29, 21], [3, 12], [16, 14]];
const chao = chaoDoVale();
const ch = (x, y) => x < 0 || y < 0 || x >= VW || y >= VH ? G.PAREDAO : chao[y * VW + x];
const key = (x, y) => x + ',' + y, un = k => k.split(',').map(Number);
const fixos = new Set();
for (const p of PREDIO) for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) fixos.add(key(p.x + i, p.y + j));
for (const f of FIXO) fixos.add(key(f.x, f.y));
for (const [x, y] of POSTES) fixos.add(key(x, y));
for (const p of PREDIO) if (p.g) fixos.add(key(p.x + 4, p.y + 3));
const livreNoVale = (x, y) => ch(x, y) === G.GRAMA && !fixos.has(key(x, y)) && !PREDIO.some(p => x >= p.x - 1 && x <= p.x + 5 && y >= p.y && y <= p.y + 4) && x > 0 && y < VH - 1;

function novo() {
  const s = { v: 1, dia: 1, est: 0, ano: 1, t: 360, grana: 150, en: 100, hp: 100, x: 7.5 * T, y: 11 * T, inv: { s_nabo: 8, pao: 2 }, tools: { enxada: 0, regador: 0, picareta: 0, machado: 0, espada: 0 }, objs: {}, solo: {}, chuva: false, museu: [], fundo: 0, enc: null, metas: [], st: { colhe: 0, enc: 0, gema: 0 }, bau: [], sel: 'enxada', fim: false, som: true };
  for (let y = 5; y < VH; y++) for (let x = 0; x < VW; x++) {
    if (!livreNoVale(x, y)) continue;
    const n = ruido(x, y, 99), horta = x >= 4 && x <= 17 && y >= 14 && y <= 28, borda = x < 3 || y > 30 || x > 45, mata = x > 24 && y > 15;
    const perto = () => [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]].some(([a, b]) => s.objs[key(x + a, y + b)]?.t === 'arv');
    const beira = [-1, 0, 1].some(a => [-1, 0, 1].some(b => ch(x + a, y + b) !== G.GRAMA));
    const limpo = x >= 6 && x <= 10 && y >= 14 && y <= 18;
    if (limpo) continue;
    const pa = borda ? 0.7 : mata ? 0.42 : horta ? 0.03 : 0.1;
    if (n < pa && !perto() && !beira) s.objs[key(x, y)] = { t: 'arv', k: ruido(x, y, 98) > 0.6 ? 1 : 0, hp: 5 };
    else if (n > 0.93) s.objs[key(x, y)] = { t: 'mato', hp: 1 };
    else if (n > 0.885) s.objs[key(x, y)] = { t: 'pedra', hp: 2 };
    else if (mata && n > 0.865) s.objs[key(x, y)] = { t: 'item', i: um(['cogumelo', 'flor']) };
  }
  return s;
}
// Aceita um jogo salvo (deste navegador ou de um código colado) só com valores conhecidos.
function limpa(o) {
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  const s = novo(), num = (v, p, a, b) => Number.isFinite(+v) ? lim(+v, a, b) : p;
  for (const [k, a, b] of [['dia', 1, DIAS], ['est', 0, 3], ['ano', 1, 999], ['t', 360, 1559], ['grana', 0, 1e9], ['en', 0, 200], ['hp', 1, 100], ['fundo', 0, 30], ['x', 8, VW * T - 8], ['y', 80, VH * T - 2]]) s[k] = num(o[k], s[k], a, b);
  s.dia |= 0; s.est |= 0; s.ano |= 0; s.grana |= 0; s.fundo |= 0;
  s.inv = {}; for (const k in o.inv) if (Object.hasOwn(IT, k) && o.inv[k] > 0) s.inv[k] = num(o.inv[k], 0, 0, 99999) | 0;
  for (const k in s.tools) s.tools[k] = num(o.tools?.[k], 0, 0, 3) | 0;
  s.objs = {}; for (const k in o.objs) if (/^\d+,\d+$/.test(k)) { const b = o.objs[k]; if (['arv', 'mato', 'pedra'].includes(b?.t) || (b?.t === 'item' && Object.hasOwn(IT, b.i)) || (b?.t === 'asp' && /^aspersor2?$/.test(b.i))) s.objs[k] = { t: b.t, k: b.k ? 1 : 0, i: b.i, hp: num(b.hp, 1, 0, 9) }; }
  s.solo = {}; for (const k in o.solo) if (/^\d+,\d+$/.test(k)) { const b = o.solo[k]; s.solo[k] = { m: !!b.m, a: !!b.a, c: Object.hasOwn(CULT, b.c || '') ? b.c : null, d: num(b.d, 0, 0, 99) }; }
  s.museu = MUSEU.filter(m => o.museu?.includes(m)); s.metas = METAS.map((_, i) => i).filter(i => o.metas?.includes(i)); s.bau = [5, 10, 15, 20, 25].filter(i => o.bau?.includes(i));
  for (const k in s.st) s.st[k] = num(o.st?.[k], 0, 0, 1e6) | 0;
  if (o.enc && Object.hasOwn(IT, o.enc.i)) s.enc = { i: o.enc.i, q: num(o.enc.q, 1, 1, 50) | 0, p: num(o.enc.p, 10, 1, 1e5) | 0, ok: !!o.enc.ok };
  s.chuva = !!o.chuva; s.fim = !!o.fim; s.som = o.som !== false;
  s.sel = Object.hasOwn(TOOLS, o.sel) || Object.hasOwn(IT, o.sel) ? o.sel : 'enxada';
  return s;
}
const CHAVE = 'vale-das-gemas';
let S = novo(), M = null, jogando = false, painel = null, aba = '', salvoOk = true;
const EU = { dir: 'b', flip: false, and: 0, f: 0, golpe: 0, cd: 0, inv: 0 };
const maxEn = () => 100 + (S.museu.length >= 7 ? 40 : 0);
function salva() { if (!jogando) return; try { localStorage.setItem(CHAVE, JSON.stringify(S)); salvoOk = true; } catch { salvoOk = false; } }
function lido() { try { return limpa(JSON.parse(localStorage.getItem(CHAVE))); } catch { return null; } }

// ================= Som =================
let ac = null, prox = 0;
function liga() { if (!S.som) return; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; } }
function nota(f, dur = 0.1, tipo = 'square', vol = 0.05, ate = f, ini = 0) {
  if (!ac || !S.som || ac.state !== 'running') return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + ini;
  o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, ate), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
const SOM = {
  terra: () => nota(150, 0.09, 'triangle', 0.16, 70), agua: () => nota(700, 0.16, 'sine', 0.06, 280), pedra: () => { nota(230, 0.06, 'square', 0.06, 110); nota(1300, 0.03, 'triangle', 0.04); }, quebra: () => { nota(190, 0.16, 'sawtooth', 0.06, 50); },
  pega: () => { nota(660, 0.07); nota(990, 0.1, 'square', 0.05, 990, 0.06); }, gema: () => [784, 988, 1175, 1568].forEach((f, i) => nota(f, 0.22, 'triangle', 0.09, f, i * 0.07)), dor: () => nota(260, 0.2, 'sawtooth', 0.07, 80), golpe: () => nota(420, 0.08, 'triangle', 0.08, 180),
  nao: () => nota(140, 0.12, 'square', 0.05), moeda: () => { nota(988, 0.06); nota(1319, 0.16, 'square', 0.05, 1319, 0.06); }, sobe: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.2, 'square', 0.05, f, i * 0.1)),
};
function musica(dt) {
  if ((prox -= dt) > 0) return;
  const mina = !!M, esc = mina ? [220, 262, 330, 392, 440] : [[392, 440, 494, 587, 659, 784], [440, 494, 587, 659, 740, 880], [330, 392, 440, 494, 587, 659], [349, 440, 523, 587, 698, 880]][S.est];
  prox = um([0.4, 0.4, 0.8, 0.8, 1.6]) * (mina ? 1.6 : 1);
  const f = um(esc); nota(f, 1.4, 'sine', 0.035); if (Math.random() < 0.3) nota(f / 2, 2.2, 'triangle', 0.03);
}

// ================= Avisos e inventário =================
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const icone = k => urlDe(k in TOOLS ? FICONE[k][S.tools[k]] : IC[k]);
const img = k => `<img src="${icone(k)}" alt="">`;
let avisosItem = {};
function aviso(txt, ic, bom) {
  const p = document.createElement('p'); p.innerHTML = (ic ? img(ic) : '') + '<span></span>'; p.lastChild.textContent = txt; if (bom) p.className = 'bom';
  $('avisos').append(p); while ($('avisos').children.length > 5) $('avisos').firstChild.remove();
  setTimeout(() => p.remove(), bom ? 6000 : 3200); return p;
}
function ganha(k, n = 1, quieto) {
  S.inv[k] = (S.inv[k] || 0) + n; hudSujo = true;
  if (quieto) return;
  const a = avisosItem[k];
  if (a?.p.isConnected && performance.now() - a.t < 3000) { a.n += n; a.p.lastChild.textContent = `+${a.n} ${nome(k)}`; } else avisosItem[k] = { n, t: performance.now(), p: aviso(`+${n} ${nome(k)}`, k) };
}
function gasta(k, n = 1) { S.inv[k] -= n; if (S.inv[k] <= 0) { delete S.inv[k]; if (S.sel === k) S.sel = 'enxada'; } hudSujo = true; }
const tem = de => Object.entries(de).every(([k, n]) => (S.inv[k] || 0) >= n);
function dinheiro(n) { S.grana += n; hudSujo = true; if (n > 0) SOM.moeda(); }
const $n = n => '$\u00a0' + Math.floor(n).toLocaleString('pt-BR');

let part = [], treme = 0;
function poeira(x, y, cores, n = 7, forca = 50) { if (CALMO) n = Math.min(n, 3); for (let i = 0; i < n; i++) part.push({ x, y, vx: (Math.random() - 0.5) * forca, vy: -Math.random() * forca, t: 0.3 + Math.random() * 0.35, c: um(cores), g: 160 }); }

// ================= Mina =================
function minaNova(n) {
  const reg = n < 11 ? 0 : n < 21 ? 1 : 2, w = 26, h = 20, g = new Uint8Array(w * h);
  const m = { n, reg, w, h, g, obj: {}, bichos: [], bombas: [], desce: null };
  if (n === 30) { for (let y = 4; y < 16; y++) for (let x = 5; x < 21; x++) if (((x - 12.5) / 8) ** 2 + ((y - 9.5) / 6) ** 2 < 1) g[y * w + x] = 1; }
  else {
    let x = 13, y = 10, c = 0; g[y * w + x] = 1;
    while (c < 210) { const [a, b] = um([[1, 0], [-1, 0], [0, 1], [0, -1]]); x = lim(x + a, 2, w - 3); y = lim(y + b, 3, h - 3); for (const [p, q] of [[x, y], [Math.min(x + 1, w - 3), y]]) if (!g[q * w + p]) { g[q * w + p] = 1; c++; } }
  }
  const liv = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y * w + x]) liv.push([x, y]);
  const topo = liv.filter(([x, y]) => !g[(y - 1) * w + x] && g[(y + 1) * w + x]);
  m.sobe = n === 30 ? [15, 11] : um(topo.length ? topo : liv);
  const [sx, sy] = m.sobe; m.ini = g[(sy + 1) * w + sx] ? [sx, sy + 1] : [sx + 1, sy];
  const longe = (x, y, d) => Math.abs(x - sx) + Math.abs(y - sy) > d;
  if (n === 30) { m.coracao = [12, 8]; m.bloq = new Set(['11,8', '12,8', '13,8', '11,7', '12,7', '13,7']); }
  else {
    for (const [x, y] of liv) if (longe(x, y, 1) && !(x === m.ini[0] && y === m.ini[1]) && Math.random() < 0.36) { const i = veio(n); m.obj[key(x, y)] = { t: 'pedra', i, hp: !i ? 2 + reg : i === 'carvao' || i === 'quartzo' || i === 'geodo' ? 3 : i === 'cobre' ? 3 : i === 'ferro' ? 5 : i === 'ouro' ? 7 : 5 + reg * 2 }; }
    const vazio = () => liv.filter(([x, y]) => longe(x, y, 5) && !m.obj[key(x, y)]);
    for (let i = 0; i < 1 + Math.min(5, n / 5) + sorte(0, 1); i++) { const v = vazio(); if (v.length) { const [x, y] = um(v), voa = n > 7 && Math.random() < 0.35; m.bichos.push({ x: x * T + 8, y: y * T + 12, k: voa ? 'morcego' : ['gosma', 'gelo', 'magma'][reg], voa, hp: (voa ? 2 : 3) + Math.floor(n / 4), dano: 7 + Math.floor(n / 2), t: Math.random() * 3, cd: 0 }); } }
    if (n % 5 === 0 && !S.bau.includes(n)) { const v = liv.filter(([x, y]) => longe(x, y, 2) && !m.obj[key(x, y)]); if (v.length) { const [x, y] = um(v); m.obj[key(x, y)] = { t: 'bau' }; } }
  }
  m.chao = pintaMina(m);
  return m;
}
function veio(n) {
  const r = Math.random(); if (r < 0.52) return null;
  if (r < 0.62) return 'carvao'; if (r < 0.69) return 'quartzo'; if (r < 0.725) return 'geodo';
  if (r < 0.9) return n < 8 ? 'cobre' : n < 11 ? um(['cobre', 'ferro']) : n < 21 ? um(['ferro', 'ferro', 'cobre', 'ouro']) : um(['ouro', 'ouro', 'ferro']);
  return n < 11 ? um(['ametista', 'topazio', 'malaquita', 'ametista']) : n < 21 ? um(['aguamarinha', 'fluorita', 'esmeralda', 'topazio']) : um(['rubi', 'opala', 'turmalina', 'diamante', 'esmeralda']);
}
function vaiAndar(n) {
  M = minaNova(n); EU.x = M.ini[0] * T + 8; EU.y = M.ini[1] * T + 13; EU.dir = 'b'; part = []; EU.inv = 1;
  if (n > S.fundo) { S.fundo = n; if (n % 5 === 0 && n < 30) aviso(`Elevador: agora você pode começar no andar ${n}`, 'pedra', true); }
  if (n === 11) aviso('O ar gela. Aqui tem hematita, ouro e gemas azuis.', 'aguamarinha', true);
  if (n === 21) aviso('Calor! Rubis e diamantes moram por aqui.', 'rubi', true);
  if (n === 30) { aviso('Você achou a câmara do Coração do Vale.', 'coracao', true); SOM.gema(); }
  nota(180, 0.3, 'triangle', 0.1, 70); hudSujo = true;
}
function sai() { M = null; EU.x = 38 * T; EU.y = 6 * T; EU.dir = 'b'; part = []; hudSujo = true; }
function quebra(k) {
  const o = M.obj[k]; if (!o || o.t !== 'pedra') return; delete M.obj[k];
  const [x, y] = un(k), X = x * T + 8, Y = y * T + 8;
  poeira(X, Y, ROCHA[M.reg], 12, 90); SOM.quebra(); ganha('pedra', sorte(1, 2));
  if (o.i) { ganha(o.i, ['cobre', 'ferro', 'ouro', 'carvao'].includes(o.i) ? sorte(2, 3) : 1); if (FATO[o.i]) { poeira(X, Y, COR[o.i], 10, 110); if (GEMAS.includes(o.i)) SOM.gema(); } }
  const resta = Object.values(M.obj).filter(b => b.t === 'pedra').length;
  if (!M.desce && (resta === 0 || Math.random() < 0.07 + 1 / (resta + 1))) { M.desce = [x, y]; aviso('Uma escada para baixo!', null, true); }
}

// ================= Regras do mundo =================
function solido(x, y) {
  if (M) return x < 0 || y < 0 || x >= M.w || y >= M.h || !M.g[y * M.w + x] || !!M.obj[key(x, y)] || !!M.bloq?.has(key(x, y)) || (M.sobe[0] === x && M.sobe[1] === y);
  const c = ch(x, y); if (c === G.AGUA || c === G.PAREDAO) return true;
  const k = key(x, y); if (fixos.has(k)) return true;
  const o = S.objs[k]; return !!o && (o.t === 'arv' || o.t === 'pedra' || o.t === 'asp');
}
const bate = (x, y, f = solido) => f(Math.floor((x - 4) / T), Math.floor((y - 5) / T)) || f(Math.floor((x + 4) / T), Math.floor((y - 5) / T)) || f(Math.floor((x - 4) / T), Math.floor(y / T)) || f(Math.floor((x + 4) / T), Math.floor(y / T));
const paredeMina = (x, y) => x < 0 || y < 0 || x >= M.w || y >= M.h || !M.g[y * M.w + x];
const DIRV = { b: [0, 1], c: [0, -1], l: [1, 0] };
function frente() { const [a, b] = DIRV[EU.dir]; return [Math.floor(EU.x / T) + (EU.flip && EU.dir === 'l' ? -a : a), Math.floor((EU.y - 2) / T) + b]; }

function cansa(n) { if (S.en > 0) { S.en = Math.max(0, S.en - n); if (!S.en) aviso('Exausto! Coma algo ou vá dormir: continuar gasta vida.'); } else fere(4, true); }
function fere(n, semInv) {
  if (!semInv) { if (EU.inv > 0) return; EU.inv = 0.9; }
  S.hp -= n; SOM.dor(); if (!CALMO) treme = 0.2; poeira(EU.x, EU.y - 10, ['#ff5a78', '#ffb0c0'], 6);
  if (S.hp <= 0) apaga('Você desmaiou e alguém do vale te levou para casa.');
}
function apaga(txt) { const perde = Math.min(500, Math.floor(S.grana * 0.1)); S.grana -= perde; dorme(true); aviso(txt + (perde ? ` Perdeu ${$n(perde)}.` : ''), null, true); }

const crescido = s => s.c && s.d >= CULT[s.c].d;
function dorme(mal) {
  M = null; fecha();
  for (const k in S.solo) { const s = S.solo[k]; if (s.c && (s.m || S.chuva) && !crescido(s)) s.d += s.a ? 1.34 : 1; if (!s.c && Math.random() < 0.15) delete S.solo[k]; else s.m = false; }
  S.dia++; S.t = 360;
  if (S.dia > DIAS) {
    S.dia = 1; S.est = (S.est + 1) % 4; if (!S.est) S.ano++;
    let m = 0; for (const s of Object.values(S.solo)) if (s.c && !CULT[s.c].e.includes(S.est)) { s.c = null; s.d = 0; s.a = false; m++; }
    aviso(`Chegou: ${ESTACOES[S.est]}!${m ? ` ${m} planta(s) não aguentaram a mudança.` : ''}`, null, true); fundoVale = null;
  }
  S.chuva = S.est < 3 && Math.random() < 0.22;
  regaAspersores(); if (S.chuva) for (const s of Object.values(S.solo)) s.m = true;
  for (let i = 0; i < 9; i++) { // o mato volta aos poucos
    const x = sorte(2, VW - 3), y = sorte(14, VH - 3), k = key(x, y); if (!livreNoVale(x, y) || S.objs[k] || S.solo[k]) continue;
    const mata = x > 24; S.objs[k] = mata ? um([{ t: 'item', i: S.est === 3 ? 'quartzo' : 'cogumelo' }, { t: 'item', i: S.est === 3 ? 'quartzo' : 'flor' }, { t: 'pedra', hp: 2 }]) : Math.random() < 0.5 ? { t: 'mato', hp: 1 } : { t: 'pedra', hp: 2 };
  }
  if (Math.random() < 0.7) { const x = sorte(26, 44), y = sorte(17, 30), k = key(x, y); if (livreNoVale(x, y) && !S.objs[k] && !S.solo[k]) S.objs[k] = { t: 'arv', k: sorte(0, 1), hp: 5 }; }
  S.en = mal ? Math.floor(maxEn() * 0.6) : maxEn(); S.hp = mal ? 60 : 100; S.x = EU.x = 7.5 * T; S.y = EU.y = 11 * T; EU.dir = 'b';
  novaEnc(); part = []; escuro = 1; hudSujo = true; SOM.sobe();
  if (S.chuva) aviso('Está chovendo: a horta já amanheceu regada.', 'regador');
  salva();
}
function regaAspersores() { for (const k in S.objs) { const o = S.objs[k]; if (o.t !== 'asp') continue; const [x, y] = un(k), r = o.i === 'aspersor2' ? 2 : 1; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (r === 1 && i && j) continue; const s = S.solo[key(x + i, y + j)]; if (s) s.m = true; } } }
function novaEnc() {
  if (S.enc && !S.enc.ok && Math.random() < 0.6) return;
  const c = Object.keys(CULT).filter(k => !CULT[k].gema && CULT[k].e.includes(S.est)), l = ['madeira', 'pedra', 'fibra', 'carvao', 'quartzo', 'cobre', ...c, ...c];
  if (S.fundo > 9) l.push('ferro', 'ametista', 'geodo'); if (S.fundo > 19) l.push('ouro', 'esmeralda');
  const i = um(l), p = preco(i), q = p < 5 ? sorte(15, 30) : p < 40 ? sorte(4, 8) : sorte(1, 3); S.enc = { i, q, p: Math.round((p * q * 1.8 + 40) / 5) * 5, ok: false };
}

// Usa o que está na mão no tile alvo. `toque` = tile escolhido com o mouse/dedo.
function age(alvo) {
  if (EU.cd > 0 || painel || !jogando) return;
  let [x, y] = alvo || frente(); const k = key(x, y), X = x * T + 8, Y = y * T + 8;
  const golpe = (f, t = 0.3) => { EU.cd = t; EU.golpe = 0.22; EU.fer = f; };
  // bichos por perto: a espada sai sozinha
  if (M && S.sel in TOOLS) {
    const [a, b] = DIRV[EU.dir], s = EU.dir === 'l' && EU.flip ? -1 : 1, cx = EU.x + a * s * 14, cy = EU.y - 6 + b * 14;
    const perto = M.bichos.filter(e => Math.hypot(e.x - cx, e.y - 5 - cy) < 20);
    if (perto.length || (S.sel === 'espada' && !M.obj[k])) {
      golpe('espada', 0.28); SOM.golpe();
      for (const e of perto) { e.hp -= 2 + S.tools.espada * 2; const d = Math.hypot(e.x - EU.x, e.y - EU.y) || 1; e.kx = (e.x - EU.x) / d * 170; e.ky = (e.y - EU.y) / d * 170; e.pisca = 0.15; poeira(e.x, e.y - 6, ['#fff', '#c4ffd8'], 5); if (e.hp <= 0) { M.bichos.splice(M.bichos.indexOf(e), 1); poeira(e.x, e.y - 5, ['#fff', '#ffd040'], 12, 90); ganha(e.voa ? 'carvao' : 'gosma', 1); if (Math.random() < 0.15) ganha('geodo'); SOM.pega(); } }
      return;
    }
  }
  if (M) {
    if (M.sobe[0] === x && M.sobe[1] === y) { EU.cd = 0.4; return abre('subir'); }
    if (M.desce && M.desce[0] === x && M.desce[1] === y) { EU.cd = 0.4; return vaiAndar(M.n + 1); }
    if (M.desce && Math.floor(EU.x / T) === M.desce[0] && Math.floor((EU.y - 2) / T) === M.desce[1]) { EU.cd = 0.4; return vaiAndar(M.n + 1); }
    if (M.bloq?.has(k)) { EU.cd = 0.5; if (S.inv.coracao || S.fim) return aviso('O cristal pulsa devagar, tranquilo.'); ganha('coracao'); SOM.gema(); poeira(X, Y, COR.coracao, 30, 160); return aviso('Um pedaço do Coração se soltou na sua mão. Leve para Íris.', 'coracao', true); }
    const o = M.obj[k];
    if (o?.t === 'bau') { EU.cd = 0.4; delete M.obj[k]; S.bau.push(M.n); SOM.gema(); poeira(X, Y, COR.ouro, 20, 110); dinheiro(M.n * 40); aviso(`O baú tinha ${$n(M.n * 40)}!`, null, true); ganha('geodo', 2); return ganha(M.n < 11 ? 'barra_cobre' : M.n < 21 ? 'barra_ferro' : 'barra_ouro', 2); }
    if (S.sel === 'bomba' && !o && !paredeMina(x, y)) { EU.cd = 0.5; gasta('bomba'); M.bombas.push({ x, y, t: 1.4 }); return; }
    if (o?.t === 'pedra' && S.sel in TOOLS) { golpe('picareta'); cansa(2 - S.tools.picareta * 0.4); o.hp -= 1 + S.tools.picareta; o.treme = 0.15; SOM.pedra(); poeira(X, Y - 3, ROCHA[M.reg], 5); if (o.hp <= 0) quebra(k); return; }
    return usaItem(null) || (S.sel in TOOLS && golpe(S.sel));
  }
  // ---- vale ----
  const p = PREDIO.find(q => (x === q.x + 2 && y === q.y + 2) || (q.g && x === q.x + 4 && y === q.y + 3));
  if (p) { EU.cd = 0.4; return abre(p.k); }
  const f = FIXO.find(q => q.x === x && q.y === y); if (f) { EU.cd = 0.4; return abre(f.k); }
  if (ch(x, y) === G.PAREDAO && x >= 36 && x <= 39) { EU.cd = 0.4; return S.fundo < 5 ? vaiAndar(1) : abre('mina'); }
  const s = S.solo[k], o = S.objs[k];
  if (o?.t === 'item') { EU.cd = 0.25; delete S.objs[k]; ganha(o.i); return SOM.pega(); }
  if (s && crescido(s)) return colhe(k, s, X, Y);
  const fer = S.sel in TOOLS;
  if (o && fer && o.t !== 'asp') {
    if (o.t === 'mato') { golpe('espada'); delete S.objs[k]; poeira(X, Y, PAL[S.est].folha, 9); SOM.golpe(); ganha('fibra', 1); if (Math.random() < 0.12) { const c = um(Object.keys(CULT).filter(c => !CULT[c].gema && CULT[c].e.includes(S.est))); ganha('s_' + c); } return; }
    const arv = o.t === 'arv', q = arv ? 'machado' : 'picareta'; golpe(q); cansa(2 - S.tools[q] * 0.4); o.hp -= 1 + S.tools[q]; o.treme = 0.2;
    if (arv) { nota(170, 0.08, 'square', 0.07, 90); poeira(X, Y - 20, PAL[S.est].folha, 4, 60); } else SOM.pedra(); poeira(X, Y, arv ? ['#a86a36', '#e2b070'] : ROCHA[3], 5);
    if (o.hp <= 0) { delete S.objs[k]; SOM.quebra(); poeira(X, Y - 10, arv ? PAL[S.est].folha : ROCHA[3], 20, 120); if (arv) ganha('madeira', sorte(6, 9)); else { ganha('pedra', sorte(2, 4)); if (Math.random() < 0.18) ganha('carvao'); if (Math.random() < 0.06) ganha('quartzo'); } }
    return;
  }
  if (o?.t === 'asp' && S.sel === 'picareta') { golpe('picareta'); delete S.objs[k]; ganha(o.i); return SOM.pega(); }
  if (S.sel === 'regador' || (S.sel === 'enxada' && s?.c && !s.m)) {
    golpe('regador'); cansa(1.5 - S.tools.regador * 0.3); SOM.agua();
    for (const [a, b] of area(x, y, S.tools.regador)) { const q = S.solo[key(a, b)]; if (q) q.m = true; poeira(a * T + 8, b * T + 4, ['#66d3e0', '#d2fbff'], 5, 40); } return;
  }
  if (S.sel === 'enxada') {
    golpe('enxada'); let fez = 0;
    for (const [a, b] of area(x, y, S.tools.enxada)) { const q = key(a, b); if (livreNoVale(a, b) && !S.solo[q] && !S.objs[q]) { S.solo[q] = { m: S.chuva, a: false, c: null, d: 0 }; poeira(a * T + 8, b * T + 8, ['#8a5638', '#c88a5c'], 6); fez++; } }
    if (fez) { cansa(2 - S.tools.enxada * 0.4); SOM.terra(); } return;
  }
  if (fer) { golpe(S.sel); return SOM.golpe(); }
  usaItem(s, k, x, y);
}
function area(x, y, nv) { // ferramenta melhor alcança mais tiles à frente
  if (!nv) return [[x, y]];
  const px = Math.floor(EU.x / T), py = Math.floor((EU.y - 2) / T); let dx = Math.sign(x - px), dy = Math.sign(y - py); if (dx && dy) dy = 0; if (!dx && !dy) dy = 1;
  const l = []; const fundo = nv === 1 ? 3 : nv === 2 ? 5 : 5, lado = nv === 3 ? 1 : 0;
  for (let i = 0; i < fundo; i++) for (let j = -lado; j <= lado; j++) l.push([x + dx * i + dy * j, y + dy * i + dx * j]);
  return l;
}
function colhe(k, s, X, Y) {
  EU.cd = 0.22; const c = CULT[s.c], g = c.gema, n = g ? sorte(2, 3) : 1, dobro = s.a && Math.random() < 0.3 ? 2 : 1;
  ganha(g || s.c, n * dobro); S.st.colhe++; if (g) { S.st.gema++; SOM.gema(); poeira(X, Y, COR[g], 20, 120); } else { SOM.pega(); poeira(X, Y, ['#8ada5c', '#4aa845'], 6); }
  if (c.r) s.d = c.d - c.r; else { s.c = null; s.d = 0; s.a = false; }
}
function usaItem(s, k, x, y) {
  const i = S.sel; if (i in TOOLS || !S.inv[i]) return false; EU.cd = 0.25;
  if (COMIDA[i]) { come(i); return true; }
  if (M) { SOM.nao(); return true; }
  const cid = i.startsWith('s_') ? i.slice(2) : i.startsWith('sc_') ? i : null;
  if (cid) {
    if (!s) aviso('Primeiro are a terra com a enxada.'); else if (s.c) SOM.nao(); else if (!CULT[cid].e.includes(S.est)) aviso(`${nome(i)} não cresce nesta estação.`);
    else { s.c = cid; s.d = 0; gasta(i); SOM.terra(); return true; } SOM.nao(); return true;
  }
  if (i === 'po') { if (s && !s.a && !crescido(s)) { s.a = true; gasta(i); SOM.terra(); poeira(x * T + 8, y * T + 8, ['#e0c8f0', '#ffdc50'], 8); } else { SOM.nao(); if (!s) aviso('Use o pó em terra arada.'); } return true; }
  if (i.startsWith('aspersor')) { if (livreNoVale(x, y) && !S.objs[k] && !s?.c) { delete S.solo[k]; S.objs[k] = { t: 'asp', i }; gasta(i); SOM.pega(); } else SOM.nao(); return true; }
  if (i === 'bomba') aviso('Melhor guardar para a mina.');
  return true;
}
function come(i) { const [e, h] = COMIDA[i]; if (S.en >= maxEn() && S.hp >= 100) { aviso('Você já está bem alimentado.'); return; } S.en = Math.min(maxEn(), S.en + e); S.hp = Math.min(100, S.hp + h); gasta(i); nota(300, 0.08, 'square', 0.05, 200); nota(340, 0.08, 'square', 0.05, 220, 0.12); }

// ================= Painéis =================
const fila = (ic, t, sub, bts = '', cls = '') => `<div class="fila ${cls}">${img(ic)}<div><b>${esc(t)}</b><span>${sub}</span></div><div>${bts}</div></div>`;
const bt = (a, t, off) => `<button data-a="${a}" ${off ? 'disabled' : ''}>${t}</button>`;
const custo = de => Object.entries(de).map(([k, n]) => `${S.inv[k] || 0}/${n} ${esc(nome(k).toLowerCase())}`).join(', ');
const vendaveis = () => Object.keys(S.inv).filter(k => k !== 'coracao').sort((a, b) => preco(b) - preco(a));
const vender = () => vendaveis().map(k => fila(k, nome(k), `Você tem ${S.inv[k]}. Vale ${$n(preco(k))} cada.`, bt(`vende:${k}:1`, 'Vender 1') + (S.inv[k] > 1 ? bt(`vende:${k}:t`, `Tudo ${$n(preco(k) * S.inv[k])}`) : ''))).join('') || '<p>Nada para vender ainda. Colha, corte ou minere alguma coisa.</p>';
const metal = (n, f) => n ? `${f} ${MELHORA[n].n}` : f;
let mochSel = null;
const TELAS = {
  mochila: { t: 'Mochila', abas: ['Itens', 'Criar'], f: a => {
    if (a === 'Criar') {
      const r = RECEITAS.map((q, i) => fila(q.i, nome(q.i) + (q.n ? ` ×${q.n}` : ''), `${esc(IT[q.i][2] || 'Usada na forja.')}<br>Precisa: ${custo(q.de)}`, bt('cria:' + i, 'Criar', !tem(q.de)))).join('');
      const gs = GEMAS.filter(g => S.inv[g] || S.museu.includes(g));
      const m = S.museu.length < 3 ? '<p>Íris ensina a plantar gemas quando o museu tiver 3 minerais doados.</p>' : gs.map(g => { const de = { [g]: 1, po: 2, ...(g === 'quartzo' ? { gosma: 1 } : { quartzo: 2 }) }; return fila('sc_' + g, nome('sc_' + g), `${IT['sc_' + g][2]}<br>Precisa: ${custo(de)}`, bt('muda:' + g, 'Criar', !tem(de))); }).join('');
      return r + '<h3>Mudas de cristal</h3>' + m;
    }
    const l = Object.keys(S.inv); if (!l.length) return '<p>Sua mochila está vazia.</p>'; if (!S.inv[mochSel]) mochSel = l[0]; const k = mochSel, usa = COMIDA[k];
    return fila(k, nome(k), esc(IT[k][2] || (CULT[k] ? 'Colhido na sua horta.' : 'Usado na forja.')) + (preco(k) ? ` Vale ${$n(preco(k))}.` : ''), usa ? bt('come:' + k, 'Comer') : '') + '<div class="grade">' + l.map(i => `<button data-a="ver:${i}" aria-pressed="${i === k}" aria-label="${esc(nome(i))}, ${S.inv[i]}">${img(i)}<small>${S.inv[i]}</small></button>`).join('') + '</div>';
  } },
  diario: { t: 'Diário', abas: ['Metas', 'Minerais'], f: a => a === 'Metas' ? encomenda() + '<h3>Metas</h3>' + METAS.map(([t, f, p], i) => { const ok = S.metas.includes(i), [v, m] = f(); return fila(ok ? 'coracao' : 'moeda', t, ok ? 'Feito' : `${Math.min(v, m).toLocaleString('pt-BR')} de ${m.toLocaleString('pt-BR')}. Prêmio: ${$n(p)}<div class="prog"><i style="width:${lim(v / m, 0, 1) * 100}%"></i></div>`, '', ok ? 'feito' : ''); }).join('')
    : `<p>${S.museu.length} de ${MUSEU.length} no museu.</p>` + MUSEU.map(m => S.museu.includes(m) || S.inv[m] ? fila(m, nome(m), FATO[m], S.museu.includes(m) ? 'No museu' : '') : fila('pedra', 'Ainda não encontrado', 'Continue cavando.', '', 'feito')).join('') },
  ajustes: { t: 'Menu', f: () => `<div class="linha">${bt('som', S.som ? 'Som: ligado' : 'Som: desligado')}${bt('salvar', 'Salvar agora')}${bt('abre:casaLonge', 'Desistir do dia')}</div>
    <p>Andar: <kbd>W A S D</kbd> ou setas. Agir: <kbd>espaço</kbd> ou clique (segure para repetir). Trocar item: <kbd>1</kbd> a <kbd>9</kbd>, <kbd>Q</kbd>, <kbd>R</kbd>. Mochila: <kbd>I</kbd>. Diário: <kbd>J</kbd>. Fechar: <kbd>Esc</kbd>.</p>
    <p>Com qualquer ferramenta na mão, o jogo troca sozinho para a certa: machado na árvore, picareta na pedra, espada nos bichos.</p>
    <h3>Levar o jogo para outro aparelho</h3><p>${salvoOk ? 'O jogo salva sozinho neste navegador.' : 'Este navegador não deixou salvar.'} Copie o código para guardar uma cópia ou continuar em outro lugar.</p>
    <textarea id="codigo" aria-label="Código do jogo" spellcheck="false">${btoa(JSON.stringify(S))}</textarea><div class="linha">${bt('copiar', 'Copiar código')}${bt('colar', 'Carregar este código')}</div>` },
  casa: { t: 'Sua casa', f: () => `<p>Dormir encerra o dia, salva o jogo e faz a horta crescer. ${S.chuva ? 'A chuva já regou tudo.' : `Há ${Object.values(S.solo).filter(s => s.c && !s.m && !crescido(s)).length} plantas sem água hoje.`}</p>${bt('dorme', 'Dormir até amanhã')}` },
  casaLonge: { t: 'Desistir do dia', f: () => `<p>Você acorda em casa amanhã, com menos energia e 10% do dinheiro a menos (no máximo $ 500).</p>${bt('desmaia', 'Encerrar o dia')}` },
  caixa: { t: 'Caixa de vendas', f: vender },
  loja: { t: 'Armazém da Rosa', abas: ['Comprar', 'Vender'], f: a => a === 'Vender' ? vender() : `<p>“Bom dia! Estas são as sementes de ${ESTACOES[S.est].toLowerCase()}. Faltam ${DIAS - S.dia} dias para a estação virar.”</p>` + [...Object.keys(CULT).filter(c => !CULT[c].gema && CULT[c].e.includes(S.est)).map(c => ['s_' + c, CULT[c].s]), ['pao', 45], ['po', 30], ['carvao', 25]].map(([k, p]) => fila(k, `${nome(k)}, ${$n(p)}`, esc(IT[k][2]) + (k.startsWith('s_') ? ` Vende por ${$n(preco(k.slice(2)))}.` : ''), bt(`compra:${k}:${p}:1`, '1', S.grana < p) + bt(`compra:${k}:${p}:5`, '5', S.grana < p * 5))).join('') },
  forja: { t: 'Forja do Bento', abas: ['Melhorar', 'Geodos'], f: a => a === 'Geodos' ? fila('geodo', 'Abrir geodo, $ 25', `Você tem ${S.inv.geodo || 0}. Cada um esconde um mineral.`, bt('geodo', 'Abrir', !S.inv.geodo || S.grana < 25)) : '<p>“Traga barras que eu dou jeito. Você funde 5 minérios e 1 carvão na aba Criar da mochila.”</p>' + Object.keys(TOOLS).map(t => { const n = S.tools[t], q = MELHORA[n + 1]; return q ? fila(t, metal(n, TOOLS[t]), `Próxima: ${q.n}, ${$n(q.p)} e ${S.inv[q.i] || 0}/${q.q} ${nome(q.i).toLowerCase()}`, bt('melhora:' + t, 'Melhorar', S.grana < q.p || (S.inv[q.i] || 0) < q.q)) : fila(t, metal(n, TOOLS[t]), 'No máximo.'); }).join('') },
  museu: { t: 'Museu da Íris', f: () => {
    const d = MUSEU.filter(m => S.inv[m] && !S.museu.includes(m));
    return `<p>“${S.fim ? 'O vale inteiro brilha à noite. Obrigada.' : S.inv.coracao ? 'Isso é... o Coração do Vale! Posso colocar no lugar dele?' : S.museu.length < 3 ? `Me traga ${3 - S.museu.length} mineral(is) diferente(s) e eu te ensino a plantar gemas.` : S.museu.length < 7 ? 'Com 7 minerais no museu, te passo minha receita de chá: mais 40 de energia por dia.' : 'Dizem que o Coração do Vale dorme no andar 30 da mina.'}”</p>${S.inv.coracao ? bt('fim', 'Devolver o Coração') : ''}` + d.map(m => fila(m, nome(m), FATO[m], bt('doa:' + m, `Doar, ganhe ${$n(preco(m) * 2)}`))).join('') + `<h3>Coleção: ${S.museu.length} de ${MUSEU.length}</h3><div class="grade">` + MUSEU.map(m => `<button data-a="fato:${m}" class="${S.museu.includes(m) ? '' : 'falta'}" aria-label="${S.museu.includes(m) ? nome(m) : 'Não encontrado'}">${img(m)}</button>`).join('') + '</div>';
  } },
  mural: { t: 'Mural de encomendas', f: () => encomenda(true) },
  mina: { t: 'Elevador da mina', f: () => `<p>Andar mais fundo: ${S.fundo} de 30.</p><div class="linha">` + [1, 5, 10, 15, 20, 25, 30].filter(n => n <= S.fundo).map(n => bt('andar:' + n, 'Andar ' + n)).join('') + '</div>' },
  subir: { t: 'Sair da mina', f: () => `<p>Você está no andar ${M?.n}. ${S.fundo >= 5 ? 'O elevador volta de 5 em 5 andares.' : 'O elevador começa a funcionar no andar 5.'}</p>${bt('sai', 'Voltar para o vale')}` },
  fim: { t: 'O vale acordou', f: () => `<p>O Coração voltou ao lugar. A terra se lembra da mina, a mina se lembra da terra, e toda noite os cristais do paredão acendem para você.</p><p>Você terminou a história no ano ${S.ano}, com ${S.museu.length} de ${MUSEU.length} minerais no museu. A fazenda continua: dá para seguir jogando.</p>${bt('fecha', 'Continuar no vale')}` },
};
function encomenda(entrega) { const e = S.enc; if (!e) return '<p>O mural está vazio. Amanhã tem pedido novo.</p>'; return fila(e.i, e.ok ? 'Entregue' : `${e.q}× ${nome(e.i)}`, e.ok ? 'Amanhã tem pedido novo.' : `Encomenda do mural. Você tem ${S.inv[e.i] || 0}. Paga ${$n(e.p)}.`, entrega && !e.ok ? bt('entrega', 'Entregar', (S.inv[e.i] || 0) < e.q) : ''); }
function abre(p) { if (!TELAS[p]) return; painel = p; document.body.classList.add('pausa'); aba = TELAS[p].abas?.[0] || ''; tecla.clear(); segura = null; $('fundo').hidden = false; desenhaPainel(); $('pcorpo').scrollTop = 0; $('painel').querySelector('header button').focus({ preventScroll: true }); }
function fecha() { painel = null; document.body.classList.remove('pausa'); $('fundo').hidden = true; document.activeElement?.blur(); }
function desenhaPainel() {
  const t = TELAS[painel], foco = document.activeElement?.dataset?.a; $('ptitulo').textContent = t.t;
  $('pabas').innerHTML = (t.abas || []).map(a => `<button data-a="aba:${a}" aria-pressed="${a === aba}">${a}</button>`).join('');
  $('pcorpo').innerHTML = t.f(aba);
  if (foco) [...$('painel').querySelectorAll('[data-a]')].find(b => b.dataset.a === foco && !b.disabled)?.focus({ preventScroll: true });
}
const ACAO = {
  abre: p => abre(p), fecha, aba: a => { aba = a; $('pcorpo').scrollTop = 0; }, ver: k => { mochSel = k; }, come, dorme: () => dorme(false), desmaia: () => apaga('Você encerrou o dia mais cedo.'),
  vende: (k, q) => { const n = q === 't' ? S.inv[k] : 1; if (!S.inv[k]) return; gasta(k, n); dinheiro(preco(k) * n); },
  compra: (k, p, n) => { const c = p * n; if (S.grana < c) return; dinheiro(-c); ganha(k, +n); SOM.pega(); },
  cria: i => { const q = RECEITAS[i]; if (!tem(q.de)) return; for (const k in q.de) gasta(k, q.de[k]); ganha(q.i, q.n || 1); SOM.sobe(); },
  muda: g => { const de = { [g]: 1, po: 2, ...(g === 'quartzo' ? { gosma: 1 } : { quartzo: 2 }) }; if (S.museu.length < 3 || !tem(de)) return; for (const k in de) gasta(k, de[k]); ganha('sc_' + g); SOM.gema(); },
  melhora: t => { const q = MELHORA[S.tools[t] + 1]; if (!q || S.grana < q.p || (S.inv[q.i] || 0) < q.q) return; dinheiro(-q.p); gasta(q.i, q.q); S.tools[t]++; SOM.sobe(); aviso(`${TOOLS[t]} ${q.n}!`, t, true); },
  geodo: () => { if (!S.inv.geodo || S.grana < 25) return; dinheiro(-25); gasta('geodo'); const f = S.fundo, l = ['quartzo', 'malaquita', 'fluorita', 'ametista', 'topazio', 'opala', ...(f > 10 ? ['aguamarinha', 'esmeralda', 'malaquita'] : []), ...(f > 20 ? ['turmalina', 'rubi', 'diamante'] : [])]; ganha(um(l)); SOM.gema(); },
  doa: m => { if (!S.inv[m] || S.museu.includes(m)) return; gasta(m); S.museu.push(m); dinheiro(preco(m) * 2); SOM.gema(); if (S.museu.length === 3) aviso('Aprendeu a criar mudas de cristal! Veja em Mochila, Criar.', 'sc_ametista', true); if (S.museu.length === 7) { aviso('Chá da Íris: sua energia máxima subiu para 140!', null, true); S.en = maxEn(); } },
  fato: m => aviso(S.museu.includes(m) ? `${nome(m)}. ${FATO[m]}` : 'Este espaço ainda está vazio.', S.museu.includes(m) ? m : null),
  entrega: () => { const e = S.enc; if (!e || e.ok || (S.inv[e.i] || 0) < e.q) return; gasta(e.i, e.q); e.ok = true; S.st.enc++; dinheiro(e.p); },
  fim: () => { if (!S.inv.coracao) return; delete S.inv.coracao; S.fim = true; SOM.sobe(); salva(); abre('fim'); }, andar: n => { if (n <= S.fundo) { fecha(); vaiAndar(+n); } }, sai: () => { fecha(); sai(); },
  som: () => { S.som = !S.som; liga(); }, salvar: () => { guardaPos(); salva(); aviso(salvoOk ? 'Jogo salvo.' : 'Não deu para salvar neste navegador. Copie o código.'); },
  copiar: () => { const c = $('codigo'); c.select(); navigator.clipboard?.writeText(c.value).then(() => aviso('Código copiado.'), () => aviso('Não deu para copiar sozinho: o código está selecionado, copie à mão.')); },
  colar: () => { let s = null; try { s = limpa(JSON.parse(atob($('codigo').value.trim()))); } catch { s = null; } if (!s) return aviso('Esse código não é de um jogo salvo.'); comeca(s); aviso('Jogo carregado.', null, true); },
  continuar: () => { const s = lido(); if (s) comeca(s); }, novo: () => { if (lido() && !confirmado) { confirmado = true; $('novo').textContent = 'Apagar o salvo e recomeçar?'; return; } comeca(novo()); aviso('Are a terra, plante os nabos e regue. Depois durma em casa.', 's_nabo', true); novaEnc(); },
};
let confirmado = false;
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; liga(); const [a, ...r] = b.dataset.a.split(':'); ACAO[a](...r); if (painel && a !== 'abre') desenhaPainel(); });
$('fundo').addEventListener('pointerdown', ev => { if (ev.target === $('fundo')) fecha(); });

// ================= Tela, controles =================
const cv = $('tela'), g = cv.getContext('2d'), nt = document.createElement('canvas'), ng = nt.getContext('2d');
let W = 0, H = 0, Z = 3, cam = { x: 0, y: 0 }, fundoVale = null, hudSujo = true, escuro = 0, relog = 0;
function mede() { const w = innerWidth, h = innerHeight; Z = Math.max(2, Math.round(Math.min(w / 270, h / 200))); W = Math.ceil(w / Z); H = Math.ceil(h / Z); cv.width = nt.width = W; cv.height = nt.height = H; cv.style.width = W * Z + 'px'; cv.style.height = H * Z + 'px'; }
addEventListener('resize', mede); mede();
const tecla = new Set(), MV = { w: 'c', arrowup: 'c', s: 'b', arrowdown: 'b', a: 'e', arrowleft: 'e', d: 'd', arrowright: 'd' };
let segura = null, man = { x: 0, y: 0 };
const lista = () => [...Object.keys(TOOLS), ...Object.keys(S.inv).filter(k => k.startsWith('s_') || k.startsWith('sc_') || k.startsWith('aspersor') || ['po', 'bomba', 'pao', 'sopa', 'cogumelo'].includes(k))];
const escolhe = k => { S.sel = k; hudSujo = true; };
addEventListener('keydown', ev => {
  if (ev.target.tagName === 'TEXTAREA' && ev.key !== 'Escape') return; if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const k = ev.key.toLowerCase(); if (!jogando) return; liga();
  if (k === 'escape') return painel ? fecha() : abre('ajustes');
  if (k === 'i' || k === 'j') { const p = k === 'i' ? 'mochila' : 'diario'; return painel === p ? fecha() : painel || abre(p); }
  if (painel) return;
  if (MV[k]) { tecla.add(MV[k]); ev.preventDefault(); }
  if (k === ' ' || k === 'e' || k === 'enter') { ev.preventDefault(); segura ||= { tipo: 'tecla' }; }
  const l = lista(); if (/^[1-9]$/.test(k) && l[k - 1]) escolhe(l[k - 1]);
  if (k === 'q' || k === 'r') escolhe(l[(l.indexOf(S.sel) + (k === 'q' ? l.length - 1 : 1)) % l.length]);
});
addEventListener('keyup', ev => { const k = ev.key.toLowerCase(); if (MV[k]) tecla.delete(MV[k]); if ([' ', 'e', 'enter'].includes(k)) segura = null; });
addEventListener('blur', () => { tecla.clear(); segura = null; man.x = man.y = 0; });
const usaToque = () => document.body.classList.add('toque'); if (matchMedia('(pointer: coarse)').matches) usaToque();
const ponto = ev => { segura = { tipo: 'mouse', id: ev.pointerId, x: ev.clientX / Z, y: ev.clientY / Z }; };
cv.addEventListener('pointerdown', ev => { if (ev.pointerType === 'touch') usaToque(); liga(); if (jogando && !painel) ponto(ev); });
addEventListener('pointermove', ev => { if (segura?.tipo === 'mouse' && segura.id === ev.pointerId) ponto(ev); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, ev => { if (segura && segura.id === ev.pointerId) segura = null; });
$('agir').addEventListener('pointerdown', ev => { ev.preventDefault(); liga(); segura = { tipo: 'tecla', id: ev.pointerId }; });
$('agir').addEventListener('contextmenu', ev => ev.preventDefault());
const mc = $('manche'), mexe = ev => { const r = mc.getBoundingClientRect(), dx = ev.clientX - r.x - r.width / 2, dy = ev.clientY - r.y - r.height / 2, d = Math.hypot(dx, dy), l = Math.min(1, 44 / (d || 1)); man = d < 10 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d }; mc.firstElementChild.style.transform = `translate(${dx * l}px,${dy * l}px)`; };
mc.addEventListener('pointerdown', ev => { mc.setPointerCapture(ev.pointerId); liga(); mexe(ev); }); mc.addEventListener('pointermove', ev => { if (mc.hasPointerCapture(ev.pointerId)) mexe(ev); });
mc.addEventListener('lostpointercapture', () => { man = { x: 0, y: 0 }; mc.firstElementChild.style.transform = ''; });
$('atalhos').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { liga(); escolhe(b.dataset.i); b.blur(); } });
$('atalhos').addEventListener('wheel', ev => { $('atalhos').scrollLeft += ev.deltaY; }, { passive: true });

// ================= Passo do jogo =================
function guardaPos() { if (M) { S.x = 38 * T; S.y = 6 * T; } else { S.x = EU.x; S.y = EU.y; } }
function passo(dt) {
  EU.cd -= dt; EU.golpe -= dt; EU.inv -= dt;
  S.t += dt * 1.6; if (S.t >= 1560) return apaga('Duas da manhã! Você dormiu em pé.');
  let vx = (tecla.has('d') ? 1 : 0) - (tecla.has('e') ? 1 : 0) + man.x, vy = (tecla.has('b') ? 1 : 0) - (tecla.has('c') ? 1 : 0) + man.y;
  const m = Math.hypot(vx, vy);
  if (m > 0.1) {
    vx /= Math.max(1, m); vy /= Math.max(1, m); const v = 84 * dt;
    if (Math.abs(vx) > Math.abs(vy) * 1.05) { EU.dir = 'l'; EU.flip = vx < 0; } else if (Math.abs(vy) > 0.1) EU.dir = vy > 0 ? 'b' : 'c';
    const preso = bate(EU.x, EU.y);
    if (preso || !bate(EU.x + vx * v, EU.y)) EU.x += vx * v; else if (!vy && !bate(EU.x + vx * v, EU.y - 5)) EU.y -= v * 0.7; else if (!vy && !bate(EU.x + vx * v, EU.y + 5)) EU.y += v * 0.7;
    if (preso || !bate(EU.x, EU.y + vy * v)) EU.y += vy * v; else if (!vx && !bate(EU.x - 5, EU.y + vy * v)) EU.x -= v * 0.7; else if (!vx && !bate(EU.x + 5, EU.y + vy * v)) EU.x += v * 0.7;
    const LW = (M ? M.w : VW) * T, LH = (M ? M.h : VH) * T; EU.x = lim(EU.x, 5, LW - 5); EU.y = lim(EU.y, 8, LH - 2);
    EU.and += dt * 8; EU.f = [1, 0, 2, 0][Math.floor(EU.and) % 4];
  } else { EU.f = 0; EU.and = 0; }
  if (!M) { const k = key(Math.floor(EU.x / T), Math.floor((EU.y - 2) / T)), o = S.objs[k]; if (o?.t === 'item') { delete S.objs[k]; ganha(o.i); SOM.pega(); } }
  if (segura) {
    if (segura.tipo === 'mouse') {
      const mx = segura.x + cam.x, my = segura.y + cam.y, px = Math.floor(EU.x / T), py = Math.floor((EU.y - 2) / T), dx = mx - EU.x, dy = my - (EU.y - 6);
      if (EU.cd <= 0) { if (Math.abs(dx) > Math.abs(dy)) { EU.dir = 'l'; EU.flip = dx < 0; } else EU.dir = dy > 0 ? 'b' : 'c'; const tx = Math.floor(mx / T), ty = Math.floor(my / T); if (Math.abs(tx - px) <= 1 && Math.abs(ty - py) <= 1 && !(tx === px && ty === py)) age([tx, ty]); else age(); }
    } else age();
  }
  if (M) bichosEbombas(dt);
  relog += dt; if (relog > 1) { relog = 0; hudSujo = true; METAS.forEach(([t, f, p], i) => { if (S.metas.includes(i)) return; const [v, q] = f(); if (v >= q) { S.metas.push(i); dinheiro(p); SOM.sobe(); aviso(`Meta cumprida: ${t}. ${$n(p)}`, 'moeda', true); } }); }
  if ((autoS += dt) > 8) { autoS = 0; guardaPos(); salva(); }
}
let autoS = 0;
function bichosEbombas(dt) {
  for (const e of M.bichos) {
    e.t += dt; e.pisca = (e.pisca || 0) - dt; const dx = EU.x - e.x, dy = EU.y - e.y, d = Math.hypot(dx, dy) || 1; let vx = 0, vy = 0;
    if (d < 100) { const v = e.voa ? 34 + Math.sin(e.t * 5) * 14 : Math.sin(e.t * 5) > 0 ? 38 : 4; vx = dx / d * v; vy = dy / d * v; if (e.voa) { vx += Math.cos(e.t * 3) * 24; vy += Math.sin(e.t * 4) * 24; } }
    vx += e.kx || 0; vy += e.ky || 0; e.kx = (e.kx || 0) * 0.86; e.ky = (e.ky || 0) * 0.86;
    const f = e.voa ? paredeMina : solido; if (!bate(e.x + vx * dt, e.y, f)) e.x += vx * dt; if (!bate(e.x, e.y + vy * dt, f)) e.y += vy * dt;
    if (d < 11) { fere(e.dano); if (!M) return; }
  }
  for (const b of [...M.bombas]) { b.t -= dt; if (b.t > 0) continue; M.bombas.splice(M.bombas.indexOf(b), 1); nota(120, 0.5, 'sawtooth', 0.16, 30); if (!CALMO) treme = 0.4; poeira(b.x * T + 8, b.y * T + 8, ['#ffdc50', '#ff7830', '#fff'], 40, 220);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 7) quebra(key(b.x + i, b.y + j));
    const perto = (o, r) => Math.hypot(o.x - b.x * T - 8, o.y - b.y * T - 8) < r; M.bichos = M.bichos.filter(e => { if (perto(e, 44)) e.hp -= 10; if (e.hp <= 0) ganha('gosma'); return e.hp > 0; }); if (perto(EU, 38)) { fere(25); if (!M) return; } }
}

// ================= Desenho =================
function desenha(tempo) {
  const LW = (M ? M.w : VW) * T, LH = (M ? M.h : VH) * T;
  let cx, cy; if (jogando) { cx = EU.x - W / 2; cy = EU.y - 8 - H / 2; } else { cx = 33 * T - W / 2 + (CALMO ? 0 : Math.sin(tempo / 9000) * 60); cy = 9.5 * T - H * 0.62; }
  const eixo = (v, l, w) => l < w ? (l - w) / 2 : lim(v, 0, l - w);
  cam.x = Math.round(eixo(cx, LW, W)); cam.y = Math.round(eixo(cy, LH, H));
  const tx = treme > 0 ? sorte(-1, 1) : 0, ty = treme > 0 ? sorte(-1, 1) : 0, ox = -cam.x + tx, oy = -cam.y + ty;
  g.fillStyle = M ? REG[M.reg][2] : PAL[S.est].g[2]; g.fillRect(0, 0, W, H);
  if (!M && !fundoVale) fundoVale = pintaVale(chao, S.est);
  g.drawImage(M ? M.chao : fundoVale, ox, oy);
  const luz = [], cena = [], por = (y, f) => cena.push([y, f]), dentro = (x, y, m = 48) => x + ox > -m && x + ox < W + m && y + oy > -m && y + oy < H + m + 20;
  const sombra = (x, y, l) => { g.fillStyle = 'rgba(30,12,40,.25)'; g.fillRect(Math.round(x - l / 2) + ox, Math.round(y - 2) + oy, l, 3); g.fillRect(Math.round(x - l / 2) + 1 + ox, Math.round(y - 3) + oy, l - 2, 5); };
  const spr = (c, x, y) => g.drawImage(c, Math.round(x - c.width / 2) + ox, Math.round(y - c.height) + oy);
  if (M) {
    if (M.desce) g.drawImage(OBJ.escDesce, M.desce[0] * T + ox, M.desce[1] * T + oy);
    por(M.sobe[1] * T + 14, () => spr(OBJ.escSobe, M.sobe[0] * T + 8, M.sobe[1] * T + 15)); luz.push([M.sobe[0] * T + 8, M.sobe[1] * T, 60]);
    for (const k in M.obj) { const o = M.obj[k], [x, y] = un(k), X = x * T + 8 + (o.treme > 0 ? sorte(-1, 1) : 0), Y = y * T + 16; o.treme = (o.treme || 0) - 0.016; por(Y, () => { sombra(X, Y - 1, 14); spr(o.t === 'bau' ? OBJ.bau : pedra(M.reg, o.i), X, Y); }); if (o.t === 'bau' || (GEMAS.includes(o.i))) luz.push([X, Y - 7, 26]); }
    for (const b of M.bombas) { por(b.y * T + 14, () => spr(IC.bomba, b.x * T + 8, b.y * T + 15 + (b.t * 10 % 2 > 1 ? -1 : 0))); luz.push([b.x * T + 8, b.y * T + 6, 50]); }
    for (const e of M.bichos) { por(e.y, () => { sombra(e.x, e.y, 12); const c = BICHO[e.k][Math.floor(e.t * (e.voa ? 9 : 4)) % 2]; if (e.pisca > 0) g.globalAlpha = 0.5; spr(c, e.x, e.y - (e.voa ? 9 : 0)); g.globalAlpha = 1; }); if (e.k !== 'morcego') luz.push([e.x, e.y - 5, 22]); }
    if (M.coracao) { const X = 12.5 * T, Y = 9 * T; por(Y, () => { sombra(X, Y, 40); spr(OBJ.coracao, X, Y); }); luz.push([X, Y - 24, 110 + Math.sin(tempo / 500) * 8]); if (!CALMO && Math.random() < 0.1) part.push({ x: X + sorte(-30, 30), y: Y - sorte(0, 40), vx: 0, vy: -14, t: 1, c: um(COR.coracao), g: 0 }); }
  } else {
    // brilho da água
    if (!CALMO) for (let y = 0; y < VH; y++) for (let i = 0; i < 3; i++) { const x = rioX(y) + i; if (y === 12 || y === 13 || !dentro(x * T, y * T, 16)) continue; const f = (tempo / (y < 5 ? 40 : 170) + ruido(x, y) * 40) % 16; g.fillStyle = y < 5 ? '#e8fbff' : '#8ad4f4'; g.fillRect(x * T + 3 + Math.floor(ruido(y, x) * 8) + ox, y * T + Math.floor(f) + oy, y < 5 ? 1 : 4, y < 5 ? 5 : 1); }
    for (const k in S.solo) {
      const s = S.solo[k], [x, y] = un(k); if (!dentro(x * T, y * T)) continue; g.drawImage(SOLO[+s.m], x * T + ox, y * T + oy);
      if (s.a) { g.fillStyle = '#e0c8f0'; for (const [a, b] of [[3, 4], [11, 6], [6, 12]]) g.fillRect(x * T + a + ox, y * T + b + oy, 1, 1); }
      if (s.c) { const c = CULT[s.c], e = crescido(s) ? 3 : Math.min(2, Math.floor(s.d / c.d * 3)), X = x * T + 8, Y = y * T + 14; por(Y - (e ? 0 : 10), () => spr(planta(s.c, e), X, Y)); if (c.gema && e) { luz.push([X, Y - 8, 18 + e * 10]); if (e === 3 && !CALMO && Math.random() < 0.02) part.push({ x: X + sorte(-6, 6), y: Y - sorte(2, 16), vx: 0, vy: -10, t: 0.7, c: '#fff', g: 0 }); } }
    }
    for (const k in S.objs) {
      const o = S.objs[k], [x, y] = un(k); if (!dentro(x * T, y * T)) continue; const X = x * T + 8 + (o.treme > 0 ? sorte(-1, 1) : 0), Y = y * T + 15; o.treme = (o.treme || 0) - 0.016;
      por(Y, () => { if (o.t === 'arv') { sombra(X, Y, 20); if (jogando && Y > EU.y + 2 && Y - EU.y < 38 && Math.abs(X - EU.x) < 16) g.globalAlpha = 0.5; spr(ARV[S.est][o.k], X, Y + 1); g.globalAlpha = 1; } else if (o.t === 'mato') spr(OBJ.mato[S.est], X, Y + 1); else if (o.t === 'pedra') { sombra(X, Y, 14); spr(pedra(3), X, Y + 1); } else { sombra(X, Y, 10); spr(IC[o.i], X, Y); } });
      if (o.t === 'item' && o.i === 'quartzo') luz.push([X, Y - 6, 20]);
    }
    for (const p of PREDIO) { const X = (p.x + 2.5) * T, Y = (p.y + 3) * T; por(Y - 2, () => { sombra(X, Y, 84); spr(CASAS[p.k], X, Y + 1); }); luz.push([X - 22, Y - 20, 34], [X + 22, Y - 20, 34]); if (p.g) por(Y + 14, () => { const nx = (p.x + 4) * T + 8; sombra(nx, Y + 14, 12); spr(GENTE[p.g].b[0], nx, Y + 14 + (!CALMO && Math.sin(tempo / 400 + p.x) > 0.6 ? 1 : 0)); }); if (p.k !== 'museu' && p.k !== 'loja' && !CALMO && Math.random() < 0.06) part.push({ x: X + 25, y: Y - 78, vx: 5, vy: -14, t: 1.6, c: '#ffffffaa', g: 0 }); }
    por(3, () => g.drawImage(BOCA, 38 * T - 24 + ox, 5 * T - 43 + oy)); luz.push([38 * T, 5 * T - 20, 60]);
    for (const f of FIXO) { const X = f.x * T + 8, Y = f.y * T + 15; por(Y, () => { sombra(X, Y, 18); spr(OBJ[f.k], X, Y); if (f.k === 'mural' && S.enc && !S.enc.ok) { g.fillStyle = CONTORNO; g.fillRect(X - 2 + ox, Y - 36 + oy, 5, 10); g.fillStyle = '#ffd040'; g.fillRect(X - 1 + ox, Y - 35 + oy, 3, 5); g.fillRect(X - 1 + ox, Y - 29 + oy, 3, 2); } }); }
    for (const [x, y] of POSTES) { const X = x * T + 8, Y = y * T + 14; por(Y, () => { sombra(X, Y, 8); spr(OBJ.poste, X, Y); }); luz.push([X, Y - 22, 58]); }
    if (S.fim) for (let x = 1; x < VW; x += 3) luz.push([x * T, 3 * T, 44]);
  }
  if (jogando) {
    luz.push([EU.x, EU.y - 10, M ? 88 : 54]);
    por(EU.y, () => {
      sombra(EU.x, EU.y, 12); if (EU.inv > 0 && EU.inv < 0.9 && Math.floor(EU.inv * 14) % 2) g.globalAlpha = 0.4;
      const c = GENTE.eu[EU.dir][EU.f], tr = () => { if (EU.golpe <= 0) return; const s = EU.dir === 'l' && EU.flip ? -1 : 1, p = 1 - EU.golpe / 0.22, i = FICONE[EU.fer]?.[S.tools[EU.fer]]; if (!i) return; const [bx, by, a] = EU.dir === 'l' ? [5 * s, -9, -1 + p * 2] : EU.dir === 'b' ? [3, -5, 0.4 + p * 1.6] : [2, -13, -1 + p * 1.4]; g.save(); g.translate(Math.round(EU.x + bx) + ox, Math.round(EU.y + by) + oy); g.scale(s, 1); g.rotate(EU.fer === 'regador' ? 0.3 : a); g.drawImage(i, -1, -14); g.restore(); };
      if (EU.dir === 'c') tr();
      if (EU.flip && EU.dir === 'l') { g.save(); g.translate(Math.round(EU.x) + ox, 0); g.scale(-1, 1); g.drawImage(c, -c.width / 2, Math.round(EU.y - c.height + 1 - (EU.f ? 1 : 0)) + oy); g.restore(); } else spr(c, EU.x, EU.y + 1 - (EU.f ? 1 : 0));
      if (EU.dir !== 'c') tr(); g.globalAlpha = 1;
    });
    if (!painel) { const [x, y] = frente(), a = x * T + ox, b = y * T + oy; g.fillStyle = '#ffffffb0'; for (const [i, j, l, h] of [[0, 0, 4, 1], [0, 0, 1, 4], [12, 0, 4, 1], [15, 0, 1, 4], [0, 15, 4, 1], [0, 12, 1, 4], [12, 15, 4, 1], [15, 12, 1, 4]]) g.fillRect(a + i, b + j, l, h); }
  }
  cena.sort((a, b) => a[0] - b[0]); for (const [, f] of cena) f();
  for (const p of part) { g.fillStyle = p.c; g.fillRect(Math.round(p.x) + ox, Math.round(p.y) + oy, p.t > 0.25 ? 2 : 1, p.t > 0.25 ? 2 : 1); }
  if (!M && (S.chuva || S.est === 3)) { const neve = S.est === 3; g.fillStyle = neve ? '#ffffffd0' : '#bfe6ffa0'; if (!CALMO) for (let i = 0; i < W * H / 900; i++) { const v = neve ? 22 : 260, x = (ruido(i, 1) * W * 2 + tempo / 1000 * (neve ? 10 : -40) - cam.x + 9999 * W) % W, y = (ruido(i, 2) * H * 3 + tempo / 1000 * v * (0.7 + ruido(i, 3) * 0.6) - cam.y + 9999 * H) % H; g.fillRect(x | 0, y | 0, neve ? 2 : 1, neve ? 2 : 6); } }
  // noite e escuridão da mina
  const h = S.t, noite = lim((h - 1050) / 210, 0, 1) * 0.68, a = M ? [0.6, 0.55, 0.6][M.reg] : jogando ? Math.max(noite, S.chuva ? 0.2 : 0) : 0;
  if (a > 0.01) {
    ng.globalCompositeOperation = 'source-over'; ng.clearRect(0, 0, W, H); ng.fillStyle = M ? ['#1a0c24', '#0a1438', '#280818'][M.reg] : '#1c1450'; ng.globalAlpha = a; ng.fillRect(0, 0, W, H); ng.globalAlpha = 1; ng.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of luz) if (dentro(x, y, r)) ng.drawImage(LUZ, Math.round(x - r) + ox, Math.round(y - r) + oy, r * 2, r * 2);
    g.drawImage(nt, 0, 0);
  }
  if (escuro > 0) { g.fillStyle = `rgba(26,15,32,${Math.min(1, escuro)})`; g.fillRect(0, 0, W, H); }
}
function dica() {
  if (painel) return ''; const [x, y] = frente(), k = key(x, y), v = document.body.classList.contains('toque') ? 'Agir' : 'Espaço', q = t => `${v}: ${t}`;
  if (M) { if ((M.desce && ((M.desce[0] === x && M.desce[1] === y) || (Math.floor(EU.x / T) === M.desce[0] && Math.floor((EU.y - 2) / T) === M.desce[1])))) return q('descer'); if (M.sobe[0] === x && M.sobe[1] === y) return q('sair da mina'); if (M.obj[k]?.t === 'bau') return q('abrir baú'); if (M.bloq?.has(k)) return q('tocar o cristal'); return ''; }
  const p = PREDIO.find(p => (x === p.x + 2 && y === p.y + 2) || (p.g && x === p.x + 4 && y === p.y + 3)); if (p) return q({ casa: 'entrar e dormir', loja: 'falar com Rosa, do armazém', forja: 'falar com Bento, da forja', museu: 'falar com Íris, do museu' }[p.k]);
  const f = FIXO.find(f => f.x === x && f.y === y); if (f) return q(f.k === 'caixa' ? 'vender' : 'ver encomendas'); if (ch(x, y) === G.PAREDAO && x >= 36 && x <= 39) return q('entrar na mina');
  const s = S.solo[k]; if (s && crescido(s)) return q('colher'); if (S.dia === 1 && S.ano === 1 && !S.est && S.t < 900) { if (s && !s.c) return S.sel.startsWith('s_') ? q('plantar') : 'Escolha as sementes na barra'; if (s?.c && !s.m) return q('regar'); }
  return '';
}
let ultAtalho = '';
function hud() {
  hudSujo = false; const t = Math.floor(S.t / 10) * 10, hh = Math.floor(t / 60) % 24; $('hora').textContent = `${String(hh).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  $('data').textContent = M ? `Mina, andar ${M.n}` : `${ESTACOES[S.est]}, dia ${S.dia}`; $('grana').innerHTML = `<img src="${urlDe(IC.moeda)}" alt="">${Math.floor(S.grana).toLocaleString('pt-BR')}`;
  $('ben').style.width = S.en / maxEn() * 100 + '%'; $('bhp').style.width = Math.max(0, S.hp) + '%';
  const l = lista(); if (!l.includes(S.sel)) S.sel = 'enxada'; const h = l.map(k => { const n = k in TOOLS ? TOOLS[k] : nome(k); return `<button data-i="${k}" aria-pressed="${k === S.sel}" title="${n}" aria-label="${n}">${img(k)}${S.inv[k] ? `<small>${S.inv[k]}</small>` : ''}</button>`; }).join('');
  if (h !== ultAtalho) { ultAtalho = h; const b = $('atalhos'), sc = b.scrollLeft; b.innerHTML = h; b.scrollLeft = sc; const e = b.querySelector('[aria-pressed=true]'); if (e) { if (e.offsetLeft < b.scrollLeft) b.scrollLeft = e.offsetLeft - 8; else if (e.offsetLeft + 52 > b.scrollLeft + b.clientWidth) b.scrollLeft = e.offsetLeft + 60 - b.clientWidth; } }
}
let ant = 0;
function quadro(tempo) {
  const dt = Math.min(0.05, (tempo - ant) / 1000 || 0); ant = tempo;
  if (jogando && !painel && !document.hidden) { passo(dt); musica(dt); }
  treme -= dt; escuro = Math.max(0, escuro - dt * 1.2); for (const p of part) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; } part = part.filter(p => p.t > 0);
  desenha(tempo); if (jogando) { if (hudSujo) hud(); const d = dica(); if ($('dica').textContent !== d) $('dica').textContent = d; }
  requestAnimationFrame(quadro);
}
function comeca(s) { S = s; M = null; jogando = true; EU.x = S.x; EU.y = S.y; EU.dir = 'b'; EU.cd = 0.3; if (bate(EU.x, EU.y)) { EU.x = 7.5 * T; EU.y = 11 * T; } fundoVale = null; ultAtalho = ''; part = []; escuro = 1; hudSujo = true; $('abertura').hidden = true; $('hud').hidden = false; fecha(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && jogando) { guardaPos(); salva(); } });
addEventListener('pagehide', () => { if (jogando) { guardaPos(); salva(); } });
function inicia(d) { const s = d?.S && limpa(d.S); if (s) comeca(s); else $('continuar').hidden = !lido(); requestAnimationFrame(quadro); }
const quente = window.claude?.hot;
quente?.snapshot?.(() => { if (!jogando) return {}; guardaPos(); return { S }; });
if (quente?.ready) quente.ready(inicia); else inicia(quente?.data ?? {});
// Para os testes automáticos
window.__vale = { get S() { return S; }, get M() { return M; }, EU, age, abre, fecha, dorme, vaiAndar, sai, comeca, novo, limpa, ganha, T, colhe, quebra, ACAO };
}
