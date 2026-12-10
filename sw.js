/* Offline support: caches the whole site after the first visit (works when served over http/https). */
const CACHE = "cdj-v2";
const FILES = ["./", "./index.html", "./css/styles.css", "./js/app.js", "./manifest.json", "./assets/icon.svg",
  "./js/data/course.js", "./js/data/days-phase1.js", "./js/data/days-phase2.js", "./js/data/days-phase3.js",
  "./js/data/days-phase4.js", "./js/data/days-phase5.js", "./js/data/projects.js", "./js/data/troubleshooting.js", "./js/data/setup.js", "./js/data/english.js", "./assets/icon-192.png", "./assets/icon-512.png", "./assets/icon-maskable-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // Network first (so edits show up), fall back to cache when offline.
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
