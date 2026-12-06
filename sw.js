// Grana Pro — service worker
// Abre na hora com a cópia guardada no celular e baixa a versão nova por trás.
// Quando chega versão nova, avisa a tela (aparece "Nova versão — toque para atualizar").
const CACHE = 'grana-pro-v3';
const BASE = '/financas/';
const APP = [BASE, BASE + 'manifest.json', BASE + 'icon.svg'];
const LIBS = [
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(
    [...APP, ...LIBS].map(u => c.add(u).catch(() => {}))
  )));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

// Arquivos com versão no endereço nunca mudam: usa a cópia guardada.
const ehFixo = u =>
  (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) ||
  u.hostname === 'cdn.jsdelivr.net' ||
  u.hostname === 'fonts.gstatic.com';

// Banco e login sempre direto na internet.
const ehBanco = u =>
  /firebaseio\.com$|firebasedatabase\.app$|firebaseapp\.com$/.test(u.hostname) ||
  u.hostname === 'identitytoolkit.googleapis.com' ||
  u.hostname === 'securetoken.googleapis.com';

const ehApp = u =>
  u.origin === self.location.origin && (u.pathname === BASE || u.pathname === BASE + 'index.html');

async function guardar(chave, res) {
  if (res && res.ok && !res.redirected && res.type !== 'opaque') {
    const c = await caches.open(CACHE);
    await c.put(chave, res.clone());
  }
  return res;
}

async function avisarVersaoNova() {
  const telas = await self.clients.matchAll({ type: 'window' });
  telas.forEach(t => t.postMessage({ tipo: 'nova-versao' }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (ehBanco(u)) return;

  // O app (index.html): mostra a cópia guardada e atualiza por trás.
  if (ehApp(u)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const velho = await c.match(BASE);
      const novo = fetch(req, { cache: 'no-cache' }).then(async res => {
        if (res.ok && !res.redirected) {
          const etagVelho = velho && (velho.headers.get('etag') || velho.headers.get('last-modified'));
          const etagNovo = res.headers.get('etag') || res.headers.get('last-modified');
          await c.put(BASE, res.clone());
          if (velho && etagVelho && etagNovo && etagVelho !== etagNovo) avisarVersaoNova();
        }
        return res;
      });
      if (velho) {
        e.waitUntil(novo.catch(() => {}));
        return velho;
      }
      return novo;
    })());
    return;
  }

  if (ehFixo(u)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => guardar(req, res))));
    return;
  }

  // Fonte do Google (CSS): usa a guardada e atualiza por trás.
  if (u.hostname === 'fonts.googleapis.com') {
    e.respondWith(caches.match(req).then(r => {
      const rede = fetch(req).then(res => guardar(req, res));
      if (r) { e.waitUntil(rede.catch(() => {})); return r; }
      return rede;
    }));
    return;
  }

  // O resto (ícones, painel...): internet primeiro, cópia se estiver sem internet.
  e.respondWith(
    fetch(req).then(res => (u.origin === self.location.origin ? guardar(req, res) : res))
      .catch(() => caches.match(req))
  );
});
