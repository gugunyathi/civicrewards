// Minimal service worker — exists only to satisfy PWA installability
// criteria (Chrome/Android require a registered SW with a fetch handler
// before showing an install prompt). Deliberately does no caching: this
// pilot's content changes often and there's no offline-use requirement yet.
// Replace with a real caching strategy if offline support is ever needed.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // No-op: falls through to the network for every request.
});
