const SURUM = 54, CACHE = `kinik-bes-pwa-v${SURUM}`, BEKLE = 4000;
const ASSETS = ["./panel.html", "./saha.html", "./lab.html", "./manifest-panel.json", "./manifest-saha.json", "./manifest-lab.json", "./icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
// Eski önbelleği siler. v54'ten önceki sürümler sayfayı kayıtlı kopyadan açıyordu; yalnız onlardan geçerken açık sayfa bir kez yenilenir.
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const eski = (await caches.keys()).filter(k => k.startsWith("kinik-bes-pwa") && k !== CACHE);
    await Promise.all(eski.map(k => caches.delete(k)));
    await self.clients.claim();
    if (eski.some(k => Number(k.split("-v").pop()) < 54)) for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url).catch(() => {});
  })());
});
// Sayfalar önce siteden gelir (her açılışta güncel). İnternet yoksa ya da 4 saniyede cevap gelmezse kayıtlı kopya açılır.
async function sayfa(e, u) {
  const ad = u.pathname.split("/").pop(), anahtar = u.origin + u.pathname + (/\.html$/.test(ad) ? "" : ".html");
  const c = await caches.open(CACHE), hit = await c.match(anahtar);
  const ag = fetch(u.href, { cache: "no-cache" }).then(async res => { if (res.ok) await c.put(anahtar, res.clone()); return res; });
  if (!hit) return ag;
  e.waitUntil(ag.catch(() => null));
  return Promise.race([ag.then(r => r.ok ? r : hit, () => hit), new Promise(r => setTimeout(() => r(hit), BEKLE))]);
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (/\/(panel|saha|lab)(\.html)?$/.test(u.pathname)) { e.respondWith(sayfa(e, u)); return; }
  e.respondWith(
    caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request.url, { cache: "no-cache" }).then(res => {
      if (res && res.status === 200 && !/\/(index\.html)?$/.test(u.pathname)) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return res;
    }))
  );
});
