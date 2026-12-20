const CACHE_NAME = "smart-academy-v20-4-parent-direct-v1-recovery-2";

const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./enhancements.js",
  "./focus-mode.js",
  "./study-planner-v20.js",
  "./console-v20-2.js",
  "./console-v20-2.css",
  "./v20-4-design-restoration.css",
  "./blue-black-theme.css",
  "./manifest.webmanifest",
  "./assets/smart-academy-mark.svg",
  "./live-classroom-v19.css",
  "./live-classroom-v19.js",
  "./mobile-responsive-v204.css",
  "./parent-monitoring-v204.css"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache cross-origin API/auth data.
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            // Clone immediately, before asynchronous cache operations.
            const cacheCopy = response.clone();

            event.waitUntil(
              caches.open(CACHE_NAME)
                .then(cache => cache.put("./index.html", cacheCopy))
                .catch(error => {
                  console.warn("Navigation cache skipped:", error);
                })
            );
          }

          return response;
        })
        .catch(async () => {
          const cached = await caches.match("./index.html");
          if (cached) return cached;
          return Response.error();
        })
    );

    return;
  }

  const shouldCache = SHELL.some(
    path => new URL(path, self.location.href).pathname === url.pathname
  );

  if (!shouldCache) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok) {
          const cacheCopy = response.clone();

          event.waitUntil(
            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, cacheCopy))
              .catch(error => {
                console.warn("Asset cache skipped:", error);
              })
          );
        }

        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        return Response.error();
      })
  );
});
