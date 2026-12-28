/* Mode hors ligne : garde l'appli en mémoire (version v31). Réseau d'abord (2,5 s max), sinon copie locale. */
const CACHE = "poc-v31";
const FILES = ["casvp/app.js","casvp/images.js","casvp/index.html","casvp/reglages-config.js","casvp/signatures.js","casvp/start.js","casvp/style.css","commun/core.js","commun/doc.js","commun/drive.js","commun/entete.js","commun/images.js","commun/jspdf.js","commun/lien.js","commun/pdfjs/pdf.min.js","commun/pdfjs/pdf.worker.min.js","commun/pdfview.js","commun/quitus.js","commun/signpad.js","index.html","sav/app.js","sav/images.js","sav/index.html","sav/reglages-config.js","sav/start.js","sav/style.css","sav/supports.js","sav/supports/2023-10_que-faire-en-cas-d-accident.pdf","sav/supports/2025-12_risque-du-bruit.pdf","sav/supports/liste.js"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(()=>{}))))); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if(r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try{
      const ctl = new AbortController(); const t = setTimeout(()=>ctl.abort(), 2500);
      const res = await fetch(r, {signal: ctl.signal, cache:"no-cache"}); clearTimeout(t);
      if(res && res.ok) cache.put(r, res.clone());
      return res;
    }catch(err){
      let hit = await cache.match(r, {ignoreSearch:true});
      if(!hit && r.url.split("?")[0].endsWith("/")) hit = await cache.match(r.url.split("?")[0] + "index.html");
      return hit || new Response("Hors ligne", {status:503});
    }
  })());
});
