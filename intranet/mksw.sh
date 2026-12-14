#!/bin/sh
# Usage : ./mksw.sh <dossier racine du déploiement> <version>  -> écrit sw.js avec la liste des fichiers à garder hors ligne
cd "$1" || exit 1
LIST=$(find . -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.pdf' -o -name '*.json' \) ! -name 'sw.js' ! -name 'index_v*' ! -name '*.map' | sed 's#^\./##' | sort | awk '{printf "%s\"%s\"", (NR>1?",":""), $0}')
cat > sw.js <<JS
/* Mode hors ligne : garde l'appli en mémoire (version $2). Réseau d'abord (2,5 s max), sinon copie locale. */
const CACHE = "poc-$2";
const FILES = [$LIST];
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
JS
