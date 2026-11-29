// scripts/build.js troca o nome pelo commit: cada deploy instala um worker novo, que apaga os caches do
// anterior. dados/ e js/ têm o hash do conteúdo no nome e ficam num cache à parte que atravessa deploys.
// PMTiles é lido por pedaços (Range, resposta 206), que a Cache API não guarda: esses passam direto.
const V = 'petroleo-dev';
const DADOS = 'petroleo-dados';
const PRECACHE = ['./', './index.html', './favicon.svg'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).catch(() => {}));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V && k !== DADOS).map((k) => caches.delete(k)))));
  self.clients.claim();
});
const guarda = (e, req, res, nome) => e.waitUntil(caches.open(nome).then((c) => c.put(req, res)).catch(() => {}));

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || u.pathname.endsWith('.pmtiles')) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => { if (res.ok) guarda(e, r, res.clone(), V); return res; })
      .catch(() => caches.match(r).then((h) => h || caches.match('./index.html'))));
    return;
  }
  const nome = /\/(dados|js)\//.test(u.pathname) ? DADOS : V;
  e.respondWith(caches.match(r).then((h) => h || fetch(r).then((res) => {
    if (res.ok && res.status === 200) guarda(e, r, res.clone(), nome);
    return res;
  })));
});
