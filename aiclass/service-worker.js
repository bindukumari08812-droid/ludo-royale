const CACHE_NAME = "ludo-royale-v29";
const APP_FILES = [
  "./", "./index.html", "./styles.css", "./games.css",
  "./ludo-logic.js", "./script.js", "./games-hub.js",
  "./snakes-ladders.js", "./tic-tac-toe.js", "./memory-match.js",
  "./carrom.js", "./connect-four.js", "./checkers.js", "./game-2048.js", "./snake.js",
  "./progress.js", "./settings.js", "./i18n.js", "./ui-kit.js", "./effects.js",
  "./splash.js", "./splash.css",
  "./manifest.json", "./ludo-logo.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(
    APP_FILES.map(file => new Request(new URL(file, self.location).href, { cache: "reload" }))
  )));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)));
      }
      return response;
    }).catch(() => caches.match(event.request).then(cached => {
      if (cached) return cached;
      return caches.match("./index.html");
    }))
  );
});
