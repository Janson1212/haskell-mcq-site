// Offline cache for the Revision Quiz (Haskell + Databases). The version changes on every build, so a new
// build replaces the old cache the next time the app is opened online.
const CACHE = "revision-quiz-ae266d69";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png",
               "icon-maskable-512.png", "apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Pages: network first (so updates arrive), cache when offline.
// Only a good (200) page replaces the cached copy, so if the site ever goes
// down or returns 404, the installed app keeps opening from its saved copy.
// Everything else: cache first.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (!res.ok) return caches.match("index.html").then((hit) => hit || res);
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("index.html", copy));
          return res;
        })
        .catch(() => caches.match("index.html"))
    );
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
