const CACHE_NAME = "smart-academy-v20-4-livekit-activation-preserve-ui";
const SHELL = ["./", "./index.html", "./styles.css", "./app.js", "./enhancements.js", "./focus-mode.js", "./study-planner-v20.js", "./console-v20-2.js", "./console-v20-2.css", "./v20-4-design-restoration.css", "./blue-black-theme.css", "./manifest.webmanifest", "./assets/smart-academy-mark.svg", "./live-classroom-v19.css", "./live-classroom-v19.js"];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  const request = event.request; if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Never cache cross-origin API/auth data, private Supabase responses or user-specific content.
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") { event.respondWith(fetch(request).then(response => { if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put("./index.html", response.clone())); return response; }).catch(() => caches.match("./index.html"))); return; }
  if (SHELL.some(path => new URL(path, self.location.href).pathname === url.pathname)) event.respondWith(fetch(request).then(response => { if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone())); return response; }).catch(() => caches.match(request)));
});
