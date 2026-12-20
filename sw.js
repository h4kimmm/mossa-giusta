// Cache per usare Mossa Giusta anche offline (tranne l'import delle partite).
const C = 'mossagiusta-v2';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'style.css', 'app.js', 'data.js', 'theory.js', 'explain.js', 'train.js', 'puzzles.csv', 'chess.js', 'stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm', 'pieces/cburnett.css', 'pieces/preview.css', 'icon-192.png']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // prima la rete (così gli aggiornamenti arrivano subito), poi la cache se sei offline
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
