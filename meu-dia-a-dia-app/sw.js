// Meu Dia: guarda o app no aparelho para abrir sem internet.
// Os dados não passam por aqui (ficam no aparelho e na nuvem); só as telas, o ícone, as fontes e o motor 3D.
const VERSAO = 'mdd-v466';
const IMAGENS = 'mdd-imagens'; // capas e fotos da internet: ficam guardadas entre versões para aparecer sem rede
const APP = '471'; // mesma APP_VERSAO do index.html: o Jardim e as Ilhas já ficam guardados para abrir sem internet
const LIBS = 'mdd-libs'; // fontes, Firebase e o motor 3D: não mudam a cada versão, então ficam guardados entre versões
const EXTRAS = ['jardim3d.js?v=' + APP, 'ilhas3d.js?v=' + APP, 'xadrez3d.js?v=' + APP];
const ARQUIVOS = ['./', 'index.html', 'app.min.js?v=' + APP, 'app.min.css?v=' + APP, 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'icone-maskable.png', 'icone-180.png', 'purify.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS).then(() => Promise.all(EXTRAS.map(u => c.add(u).catch(() => {})))))
    .then(() => caches.open(LIBS)).then(c => c.match('three.min.js?v=160').then(t => t || c.add('three.min.js?v=160').catch(() => {})))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomes => Promise.all(nomes.filter(n => n !== VERSAO && n !== IMAGENS && n !== LIBS && n !== 'm3d-1').map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.searchParams.has('checar')) return; // o app conferindo se há versão nova: vai direto à internet // chamadas de dados (POST) vão direto para a internet
  const fonte = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) || (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')); // fonte e o Firebase: guardados para abrir sem internet
  if (url.origin !== location.origin && !fonte) {
    if (req.destination !== 'image' || !/^https:/.test(req.url)) return;
    // Imagem de fora (capa de livro, pôster, foto): mostra a guardada na hora e atualiza por trás
    e.respondWith(caches.open(IMAGENS).then(async cache => {
      const guardada = await cache.match(req);
      const daRede = fetch(req).then(async r => { if (r && (r.ok || r.type === 'opaque')) { await cache.put(req, r.clone()); const ks = await cache.keys(); if (ks.length > 400) await Promise.all(ks.slice(0, ks.length - 400).map(k => cache.delete(k))); } return r; }).catch(() => guardada || Response.error());
      if (guardada) { e.waitUntil(daRede); return guardada; }
      return daRede;
    }));
    return;
  }
  // Abre na hora com o que está guardado e, em paralelo, busca a versão nova para a próxima abertura
  const chave = req.mode === 'navigate' ? 'index.html' : req;
  const fixo = fonte || /three\.min\.js$|baralho-claude[\w-]*\.webp$/.test(url.pathname); // baralho Claude: baixa só quando aparece e fica guardado entre versões
  e.respondWith(caches.open(fixo ? LIBS : VERSAO).then(async cache => {
    // app.js/app.css de outra versão ainda não guardada: usa o que já está no aparelho em vez de abrir sem estilo
    const guardado = await cache.match(chave, { ignoreSearch: req.mode === 'navigate' }) || (/\/(app(\.min)?\.(css|js)|jardim3d\.js|ilhas3d\.js|xadrez3d\.js)$/.test(url.pathname) ? await caches.match(url.pathname.split('/').pop(), { ignoreSearch: true }) : undefined);
    const paraComparar = guardado && req.mode === 'navigate' ? guardado.clone() : null; // a original vai para a página
    // no-cache: confere com o servidor (resposta curta "não mudou" quando está igual), sem usar a cópia do navegador
    const daRede = fetch(fonte ? req : new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then(async r => {
      if (r && (r.ok || r.type === 'opaque')) {
        // Tela do app mudou desde a última vez? Avisa a página para oferecer "Atualizar"
        if (paraComparar && r.ok) {
          const [antes, agora] = await Promise.all([paraComparar.text(), r.clone().text()]);
          if (antes !== agora) self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage({ tipo: 'nova-versao' })));
        }
        await cache.put(chave, r.clone());
      }
      return r;
    }).catch(() => guardado || new Response('', { status: 503, statusText: 'Sem internet' }));
    if (guardado) { e.waitUntil(daRede); return guardado; }
    return daRede;
  }));
});

// Toque no aviso de mensagem: abre o app (ou traz para a frente) direto na conversa
self.addEventListener('notificationclick', e => {
  e.notification.close(); const chat = (e.notification.data || {}).chat, partida = (e.notification.data || {}).partida;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs[0]; if (c) { if (chat) c.postMessage({ tipo: 'abrir-chat', id: chat }); if (partida) c.postMessage({ tipo: 'abrir-partida', id: partida }); return c.focus(); }
    return self.clients.openWindow('./' + (chat ? '?chat=' + encodeURIComponent(chat) : partida ? '?partida=' + encodeURIComponent(partida) : ''));
  }));
});
