init();
/* utilisation sans réseau : le service worker garde l'appli en mémoire après une première ouverture en ligne */
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("../sw.js").catch(()=>{}));
