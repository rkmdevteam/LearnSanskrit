/* Learn Sanskrit service worker — network-first for pages, cache-first for assets */
var CACHE = "learnsanskrit-v1";
var ASSET_EXT = /\.(js|css|png|jpe?g|webp|gif|svg|ico|woff2?|mp3|m4a|ogg|webmanifest)$/;

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE) return caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Never cache admin or API routes
  if (url.pathname.indexOf("/admin") !== -1 || url.pathname.indexOf("/api/") !== -1) return;

  // Page navigations: network-first, fall back to cache when offline
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          var clone = res.clone();
          caches.open(CACHE).then(function (c) {
            c.put(req, clone);
          });
          return res;
        })
        .catch(function () {
          return caches.match(req);
        })
    );
    return;
  }

  // Static assets & media: cache-first
  if (ASSET_EXT.test(url.pathname) || url.pathname.indexOf("/media/") !== -1) {
    event.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res.ok) {
            var clone = res.clone();
            caches.open(CACHE).then(function (c) {
              c.put(req, clone);
            });
          }
          return res;
        });
      })
    );
  }
});
