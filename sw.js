const CACHE = "kinik-bes-pwa-v52";
const ASSETS = ["./panel.html", "./saha.html", "./lab.html", "./manifest-panel.json", "./manifest-saha.json", "./manifest-lab.json", "./icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
// Yeni sürüm gelince eski önbelleği siler ve açık sayfayı bir kez yeniler
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const eski = (await caches.keys()).filter(k => k.startsWith("kinik-bes-pwa") && k !== CACHE);
    await Promise.all(eski.map(k => caches.delete(k)));
    await self.clients.claim();
    if (eski.length) for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url).catch(() => {});
  })());
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request.url, { cache: "no-cache" }).then(res => {
      if (res && res.status === 200 && !/\/(index\.html)?$/.test(new URL(e.request.url).pathname)) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return res;
    }))
  );
});
