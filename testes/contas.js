// Contas e regras do app, testadas com valores conhecidos (datas, dinheiro, fórmulas, texto, aniversários, férias e limpeza de HTML).
const { chromium } = require('playwright'); const dados = require('./dados-exemplo.json');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, locale: 'pt-BR' });
  await ctx.route(/gstatic|googleapis/, r => r.abort());
  await ctx.addInitScript(d => { localStorage.setItem('mdd_uid', JSON.stringify('u1')); localStorage.setItem('mdd_cache', JSON.stringify(d)); localStorage.setItem('mdd_modo', JSON.stringify('planilha')); localStorage.setItem('mdd_conexao', JSON.stringify({ url: 'http://localhost:1/x', chave: 'k' })); localStorage.setItem('mdd_dicas_off', '1'); }, dados);
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('PAGEERR', String(e.message).slice(0, 200)));
  await p.goto(process.env.URL || 'http://localhost:8124/'); await p.waitForTimeout(5000);
  const r = await p.evaluate(() => { const c = []; const t = (nome, ok) => c.push([nome, !!ok]);
    // datas
    t('difDias 01/01→01/03 = 59', difDias('2026-01-01', '2026-03-01') === 59);
    t('difDias ano bissexto 2028', difDias('2028-02-28', '2028-03-01') === 2);
    t('somaDias atravessa o mês', somaDias('2026-02-27', 3) === '2026-03-02');
    t('somaDias atravessa o ano', somaDias('2026-12-30', 5) === '2027-01-04');
    t('somaMes dezembro → janeiro', somaMes('2026-12', 1) === '2027-01');
    t('somaMes para trás', somaMes('2026-01', -2) === '2025-11');
    t('semana começa na segunda', inicioSemana('2026-12-30') === '2026-12-28' && inicioSemana('2026-12-28') === '2026-12-28' && inicioSemana('2027-01-03') === '2026-12-28');
    // aniversários
    const hj = hojeIso(); t('aniversário de hoje é hoje', proximaOcorrencia('1990-' + hj.slice(5)) === hj);
    t('aniversário que já passou vai para o ano que vem', proximaOcorrencia('1990-' + somaDias(hj, -1).slice(5)) > hj);
    t('29/02 em ano sem bissexto cai em 28/02 ou 29/02', /-(02-28|02-29)$/.test(proximaOcorrencia('2000-02-29')));
    t('idade de quem nasceu em 1990', idadeEm({ Tipo: 'Aniversário', Data: '1990-05-10' }, '2027-05-10') === 37);
    t('data comemorativa não tem idade', idadeEm({ Tipo: 'Comemorativa', Data: '1990-05-10' }, '2027-05-10') === 0);
    // dinheiro
    const v = brl(1234.5); t('brl formata 1.234,50', /1\.234,50/.test(v) && /R\$/.test(v));
    t('brl de zero', /0,00/.test(brl(0)));
    t('brl negativo mostra o sinal', /-|−/.test(brl(-10)));
    // fórmulas das tabelas das anotações
    const tb = { rows: [] }; const f = x => calcFormula(x, tb, null);
    t('fórmula 2+3*4 = 14', +f('=2+3*4') === 14);
    t('fórmula (2+3)*4 = 20', +f('=(2+3)*4') === 20);
    t('fórmula 10/4 = 2,5', +f('=10/4') === 2.5);
    t('fórmula com vírgula decimal', Math.abs(+f('=1,5+1,5') - 3) < 1e-9);
    // texto formatado (Markdown) das anotações
    const md = mdParaHtml('**negrito** e *itálico*'); t('markdown: negrito', /<(b|strong)>negrito<\/(b|strong)>/.test(md)); t('markdown: itálico', /<(i|em)>itálico<\/(i|em)>/.test(md));
    t('markdown não deixa passar script', !/<script/i.test(mdParaHtml('<script>alert(1)</script>')));
    // limpeza de HTML colado
    const lh = limpaHtml('<img src=x onerror=alert(1)><b>oi</b><a href="javascript:alert(2)">x</a><svg><script>alert(3)</script></svg><div data-a="verNota">n</div><div data-a="sair">m</div>');
    t('colar: tira onerror e javascript:', !/onerror|javascript:|<script|<svg/i.test(lh)); t('colar: mantém o texto', /<b>oi<\/b>/.test(lh));
    t('colar: só deixa ações seguras (verNota sim, sair não)', /data-a="verNota"/.test(lh) && !/data-a="sair"/.test(lh));
    t('esc escapa < > & " \'', esc('<a href="x">&\'</a>') === '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;' || !/[<>"']/.test(esc('<a href="x">\'')));
    // metas que contam sozinhas
    t('dentro do período', dentroDe('2026-05-10', '2026-01-01', '2026-12-31') && !dentroDe('2027-01-01', '2026-01-01', '2026-12-31') && !dentroDe('', '2026-01-01', '2026-12-31'));
    return c; });
  const ruins = r.filter(x => !x[1]); r.forEach(([n, ok]) => console.log((ok ? 'ok ' : 'FALHA ') + n));
  console.log('contas ' + (r.length - ruins.length) + '/' + r.length);
  await b.close(); })();
