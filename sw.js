// Offline support: saves the app files on the phone after the first visit.
// When you change any file, change VERSION so phones download the new files.
const VERSION = "devops180-v8.14";
const FILES = [
  "./", "./index.html", "./manifest.json", "./css/app.css",
  "./js/data1.js", "./js/data2.js", "./js/data3.js", "./js/data4.js", "./js/tracks.js", "./js/quiz1.js", "./js/quiz2.js", "./js/quiz3.js", "./js/ai.js", "./js/interview.js", "./js/rich1.js", "./js/rich2a.js", "./js/rich2b.js", "./js/hindi1.js", "./js/hindi2.js", "./js/deep3.js", "./js/deep4a.js", "./js/deep4b.js", "./js/deep5a.js", "./js/deep5b.js", "./js/deep6.js", "./js/deep7.js", "./js/deep8.js", "./js/deep9.js", "./js/lv1a.js", "./js/lv1b.js", "./js/lv2a.js", "./js/lv2b.js", "./js/lv2c.js", "./js/lv2d.js", "./js/lv3a.js", "./js/lv3b.js", "./js/lv4a.js", "./js/lv4b.js", "./js/lv4c.js", "./js/lv4d.js", "./js/lv5a.js", "./js/lv5b.js", "./js/lv5c.js", "./js/lv5d.js", "./js/lv6a.js", "./js/lv6b.js", "./js/lv6c.js", "./js/lv7a.js", "./js/lv7b.js", "./js/lv7c.js", "./js/lv8a.js", "./js/lv8b.js", "./js/lv8c.js", "./js/lv9.js", "./js/trouble.js", "./js/projects.js", "./js/app.js",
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
