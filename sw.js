// Service worker. Bump VERSION on every release so old caches are dropped.
// All URLs are relative (site is served from a sub-path such as /wortkarten/).
const VERSION = "v1";
const CACHE = "wortkarten-" + VERSION;
const FILES = [
  "./", "index.html", "style.css", "app.js", "manifest.webmanifest",
  "src/scheduler.js", "src/storage.js", "src/parser.js", "src/deck.js",
  "data/words.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("wortkarten-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (so an update is picked up when online), cache as offline fallback.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("./")))
  );
});
