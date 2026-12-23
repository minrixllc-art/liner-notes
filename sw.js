/* Liner Notes offline cache: the app opens with no internet. Bump VERSION to ship an update. */
const VERSION = "lnoff-7";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./vendor/html2canvas.min.js", "./vendor/jspdf.umd.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== "ln-fonts").map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('/version.json')) return;
  if (url.origin === location.origin) {
    if (req.mode === "navigate") {
      // offline first: show the cached app at once, refresh the cache in the background
      e.respondWith(caches.open(VERSION).then(async c => {
        const hit = await c.match("./index.html");
        const net = fetch(req).then(r => { if (r.ok) c.put("./index.html", r.clone()); return r; }).catch(() => null);
        return hit || (await net) || new Response("Offline", { status: 503 });
      }));
      return;
    }
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => { if (r.ok) caches.open(VERSION).then(c => c.put(req, r.clone())); return r; })));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open("ln-fonts").then(async c => { const hit = await c.match(req); if (hit) return hit; try { const r = await fetch(req); c.put(req, r.clone()); return r; } catch { return new Response("", { status: 504 }); } }));
  }
});
