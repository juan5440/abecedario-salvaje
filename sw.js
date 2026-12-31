/* Service Worker · Abecedario Salvaje
   Guarda el juego completo en caché para poder jugar sin conexión. */
'use strict';
const VERSION = 'abecedario-salvaje-v1.2.0';
const APP_SHELL = [
  './index.html',
  './css/styles.css',
  './css/gameplay.css',
  './js/data.js',
  './js/audio.js',
  './js/player.js',
  './js/world.js',
  './js/gameplay.js',
  './js/atmosphere.js',
  './js/wildlife.js',
  './js/game.js',
  './vendor/three.min.js',
  './manifest.webmanifest',
  './assets/fonts/cinzel.woff2',
  './assets/fonts/nunito-sans.woff2',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navegación: red primero para detectar versiones nuevas; sin red, index.html en caché.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Recursos estáticos: caché primero (rápido y offline); si falta, red y se guarda.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});