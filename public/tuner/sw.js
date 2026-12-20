const cacheName = "workbench-guitar-v1";
const files = ["index.html", "tuner.css", "tuner.js", "pitch.js", "icon.svg", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files))));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.href === self.registration.scope) url.pathname += "index.html";
  if (!files.some(file => new URL(file, self.registration.scope).href === url.href)) return;
  e.respondWith(caches.open(cacheName).then(async cache => (await cache.match(url.href)) || fetch(e.request)));
});
