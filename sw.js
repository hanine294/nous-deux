// Service worker minimal : permet l'installation et un fonctionnement hors ligne de base.
const CACHE = 'nous-deux-v55';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'store.js', 'pet.js', 'characters.js', 'games/index.js', 'games/engine.js', 'games/arcade.js', 'games/turns.js', 'games/words.js', 'games/activities.js', 'games/versus.js', 'coop/games.js', 'coop/treats.js', 'coop/hockey.js', 'coop/plato.js', 'coop/letters.js', 'coop/hide.js', 'coop/golf.js', 'host/shim.js', 'host/push.js', 'host/fb-config.js', 'icons.js', 'scenes.js', 'garden.js', 'rooms.js', 'wordbank.js', 'firebase-config.js', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Réseau d'abord, cache en secours
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request)));
});

// Notifications (version installée) : on affiche toujours ce qui arrive
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data?.text() }; }
  const x = d.data || d.notification || d;
  e.waitUntil(self.registration.showNotification(x.title || 'Nous deux 💕', { body: x.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: x.tag || undefined, data: { url: './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { const c = cs.find((w) => 'focus' in w); return c ? c.focus() : self.clients.openWindow('./'); }));
});
