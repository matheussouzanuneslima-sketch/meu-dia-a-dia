const { chromium } = require('playwright'); const dados = require('./dados-exemplo.json');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, locale: 'pt-BR' });
  await ctx.route(/gstatic\.com\/firebasejs/, r => r.abort());
  await ctx.addInitScript(d => { localStorage.setItem('mdd_uid', JSON.stringify('u1')); localStorage.setItem('mdd_cache', JSON.stringify(d)); localStorage.setItem('mdd_modo', JSON.stringify('planilha')); localStorage.setItem('mdd_conexao', JSON.stringify({ url: 'http://localhost:1/x', chave: 'k' })); }, dados);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto(''+(process.env.URL||'http://localhost:8124/')+''); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => { const out = []; for (const t of Object.keys(TELAS)) { try { E.tela = t; render(); await new Promise(r => setTimeout(r, 150)); out.push(t + ':' + ($('main').innerText.length > 20 ? 'ok' : 'vazio')); } catch (e) { out.push(t + ':ERRO ' + e.message); } } return out; });
  console.log(r.join(' ')); console.log('erros', errs); await b.close(); })();
