// Klinik-App Service Worker – hält alles für den Offline-Betrieb bereit.
const VERSION = "350562ffe8";
// eigener Präfix je App, weil private App und Team-App dieselbe Domain nutzen
const PFX = "klinik-" + new URL(self.registration.scope).pathname.replace(/\W+/g, "") + "-";
const CACHE = PFX + VERSION;
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-512.png",
  "pdf.min.mjs", "pdf.worker.min.mjs", "key.json", "data/inhalt.bin", "version.json"];
const PDFS = ["data/p/868f7a40dfe398a0b0bc8428.bin", "data/p/bbc47a2d291df85446a4cd8e.bin", "data/p/90a71fd71f9810890363d368.bin", "data/p/646afd5ae3fbcdc0ad18e8f9.bin", "data/p/c7a54ca12c7f3ed62f48830f.bin", "data/p/d2f1e2e8f4919efa4e571848.bin", "data/p/fd3db014320ce8d0bdad64d8.bin", "data/p/a04ce6ec3ba6267e56c2eba7.bin", "data/p/0fba454ada62455e80ce1505.bin", "data/p/41b3e3c351095c90fbfff416.bin", "data/p/9ef755aa5a0d48cb6359613b.bin"];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
    // PDFs einzeln, damit ein Fehler nicht alles abbricht
    for (const u of PDFS) { try { await c.add(new Request(u, { cache: "reload" })); } catch (_) {} }
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && (k.startsWith(PFX) || /^klinik-[0-9a-f]{10}$/.test(k) && PFX === "klinik-klinikapp-")) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // version.json immer frisch versuchen (zum Erkennen von Updates)
  if (url.pathname.endsWith("version.json")) {
    e.respondWith(fetch(e.request, { cache: "no-store" }).catch(() => caches.open(CACHE).then((c) => c.match(e.request))));
    return;
  }
  e.respondWith(
    caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }))
  );
});
