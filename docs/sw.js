// sw.js · Service worker PWA di ScuolaBoard
// Strategia: cache-first per gli asset con hashing (immutabili), network-first
// per le navigazioni con fallback all'app shell salvata in cache (offline).
// I dati (Firestore) e le chiamate AI passano comunque dalla rete.
// Cache naming: a ogni deploy con modifiche rilevanti (es. fix di logout)
// BUMPARE CACHE (scuolaboard-vX). L'activate purga comunque in automatico le
// cache "stale": quelle di versioni precedenti senza meta vengono eliminate
// subito, quelle recenti (installate da meno di 30 giorni) restano per non
// rompere l'offline di client ancora aperti sulla shell precedente.
var CACHE = 'scuolaboard-v6';
var META_NAME = '__sb_cache_meta__';
var META_URL = './' + META_NAME;
var CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 giorni

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(function (c) {
        // Pre-cache dell'app shell: il percorso relativo parte da /scuolaboard/
        return c.addAll(['./', './index.html', './manifest.webmanifest', './icon.svg']).catch(function () {});
      })
      .then(function () {
        // Timestamp di installazione, usato dall'activate per la pulizia automatica
        return caches.open(CACHE).then(function (c) {
          return c.put(META_URL, new Response(String(Date.now())));
        });
      })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (k) {
              return k !== CACHE;
            })
            .map(function (k) {
              return caches.open(k).then(function (c) {
                return c.match(META_URL).then(function (meta) {
                  // Senza meta = cache di versioni legacy (pre-v3): elimina subito.
                  if (!meta) return caches.delete(k);
                  return meta.text().then(function (txt) {
                    var installedAt = parseInt(txt, 10);
                    if (isNaN(installedAt)) return caches.delete(k);
                    // Cache recente (altri client potrebbero usarla ancora): tieni.
                    if (Date.now() - installedAt <= CACHE_MAX_AGE_MS) return undefined;
                    return caches.delete(k);
                  });
                });
              });
            })
        );
      })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // La meta di installazione non va mai servita né messa in cache.
  if (url.pathname.indexOf(META_NAME) >= 0) return;

  // Navigazioni: network-first, fallback all'app shell cache (mai undefined).
  // Aggiorna `./index.html` SOLO per la root dell'app: pagine HTML secondarie
  // come `./cose-la-bacheca.html` vanno salvate sotto la propria URL, altrimenti
  // corromperebbero la shell offline dell'app.
  if (req.mode === 'navigate') {
    var p = url.pathname;
    var isAppShell =
      p === '/' || p === '/index.html' || p === '/scuolaboard' || p === '/scuolaboard/' || p === '/scuolaboard/index.html';
    e.respondWith(
      fetch(req)
        .then(function (res) {
          // Evita di sovrascrivere la shell offline con risposte HTTP di errore (es. 404/500).
          if (res && res.ok) {
            var copy = res.clone();
            caches
              .open(CACHE)
              .then(function (c) {
                return c.put(isAppShell ? './index.html' : req, copy);
              })
              .catch(function () {});
          }
          return res;
        })
        .catch(function () {
          return caches
            .match(req)
            .then(function (cachedPage) {
              return cachedPage || caches.match('./index.html');
            })
            .then(function (fallback) {
              return (
                fallback ||
                (typeof Response !== 'undefined' && typeof Response.error === 'function'
                  ? Response.error()
                  : new Response('', { status: 503 }))
              );
            });
        })
    );
    return;
  }

  // Asset Vite con hash (/assets/*): immutabili → cache-first puro dalla cache
  // corrente (nessuna revalidazione di rete superflua a ogni caricamento).
  if (url.pathname.indexOf('/assets/') >= 0) {
    e.respondWith(
      caches.open(CACHE).then(function (cache) {
        return cache.match(req).then(function (cached) {
          if (cached) return cached;
          return fetch(req).then(function (res) {
            if (res && res.ok) {
              var copy = res.clone();
              cache.put(req, copy).catch(function () {});
            }
            return res;
          });
        });
      })
    );
    return;
  }

  // Altri asset statici (manifest, icona, html statici): stale-while-revalidate.
  e.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches
              .open(CACHE)
              .then(function (c) {
                return c.put(req, copy);
              })
              .catch(function () {});
          }
          return res;
        })
        .catch(function () {
          if (cached) return cached;
          return typeof Response !== 'undefined' && typeof Response.error === 'function'
            ? Response.error()
            : new Response('', { status: 503 });
        });
      if (cached && typeof e.waitUntil === 'function') e.waitUntil(network);
      return cached || network;
    })
  );
});
