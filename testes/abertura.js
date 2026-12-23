const { chromium } = require('playwright'); const dados = require('./dados-exemplo.json');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, locale: 'pt-BR' });
  await ctx.addInitScript(d => { localStorage.setItem('mdd_uid', JSON.stringify('u1')); localStorage.setItem('mdd_cache', JSON.stringify(d)); localStorage.setItem('mdd_g_abertura', String(Date.now()));
    window.__log = []; const t0 = performance.now(); const tick = () => { const m = document.getElementById('main'), c = document.getElementById('capa'); window.__log.push([Math.round(performance.now()), m ? (m.firstElementChild ? m.firstElementChild.className.slice(0, 20) : '-') : 'x', c ? c.className.slice(0, 30) : 'sem capa']); if (performance.now() - t0 < 4000) setTimeout(tick, 100); }; tick(); }, dados);
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('PAGEERR', String(e.stack || e).slice(0, 600))); p.on('console', m => { if (/^T /.test(m.text())) console.log(m.text()); });
  await p.goto(''+(process.env.URL||'http://localhost:8124/')+''); await p.waitForTimeout(4500);
  const l = await p.evaluate(() => window.__log); let prev = ''; l.forEach(x => { const k = x[1] + '|' + x[2]; if (k !== prev) console.log(x.join('  ')); prev = k; }); await b.close(); })();
