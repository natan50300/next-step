// Network first, so an update arrives at once; the saved copy is for when there is no connection.
const CACHE = "next-step-v5";
const FILES = ["./", "index.html", "styles.css", "app.js", "logic.js", "scenes.js", "words.js", "meds.js", "meds-logic.js", "ocr.js", "manifest.json", "icon-192.png"];
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys()
    .then((k) => Promise.all(k.filter((n) => n.startsWith("next-step-") && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => clients.claim()),
));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok || r.type === "opaque") {
      const copy = r.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
    }
    return r;
  }).catch(async () => (await caches.match(e.request)) ?? Response.error()));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window" }).then((w) => (w[0] ? w[0].focus() : clients.openWindow("./"))));
});
