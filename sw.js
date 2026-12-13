// Offline support: saves the app files on the phone after the first visit.
// When you change any file, change VERSION so phones download the new files.
const VERSION = "devops180-v8.0";
const FILES = [
  "./", "./index.html", "./manifest.json", "./css/app.css",
  "./js/data1.js", "./js/data2.js", "./js/data3.js", "./js/data4.js", "./js/tracks.js", "./js/quiz1.js", "./js/quiz2.js", "./js/quiz3.js", "./js/ai.js", "./js/interview.js", "./js/rich1.js", "./js/rich2a.js", "./js/rich2b.js", "./js/hindi1.js", "./js/hindi2.js", "./js/deep3.js", "./js/deep4a.js", "./js/deep4b.js", "./js/deep5a.js", "./js/deep5b.js", "./js/deep6.js", "./js/deep7.js", "./js/deep8.js", "./js/deep9.js", "./js/lv1a.js", "./js/lv1b.js", "./js/trouble.js", "./js/projects.js", "./js/app.js",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (so updates show up), cache when offline.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html")))
  );
});
