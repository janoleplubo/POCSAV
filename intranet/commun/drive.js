/* ===== Enregistrement des PDF sur Google Drive (via un petit script Google Apps Script) =====
   L'adresse du script et le code secret restent sur l'appareil (jamais dans le code publié). */
function driveCfg(){ try{ return JSON.parse(localStorage.getItem("pocDrive")||"null") || {}; }catch(e){ return {}; } }
function driveToast(txt){
  let t = document.getElementById("drivetoast");
  if(!t){ t = document.createElement("div"); t.id = "drivetoast"; t.style.cssText = "position:fixed;left:12px;right:12px;bottom:84px;z-index:99;background:#222;color:#fff;padding:12px 14px;border-radius:4px;font-size:14px;line-height:1.4;"; document.body.appendChild(t); }
  t.textContent = txt; t.style.display = "block"; clearTimeout(t._h); t._h = setTimeout(()=>{ t.style.display = "none"; }, 10000);
}
function driveSetup(){
  const c = driveCfg();
  const u = prompt("Adresse du script Drive (commence par https://script.google.com/) :", c.url||""); if(u===null) return false;
  const k = prompt("Code secret :", c.code||""); if(k===null) return false;
  localStorage.setItem("pocDrive", JSON.stringify({ url:u.trim(), code:k.trim() }));
  driveToast("Réglages du Drive enregistrés sur cet appareil.");
  return true;
}
function driveB64(blob){ return new Promise((ok,ko)=>{ const r = new FileReader(); r.onload = ()=>ok(String(r.result).split(",")[1]); r.onerror = ko; r.readAsDataURL(blob); }); }
/* items : [{file, blob}] ; chantier : nom du sous-dossier */
async function driveSend(items, chantier){
  let c = driveCfg();
  if(!c.url || !c.code){ if(!driveSetup()) return; c = driveCfg(); if(!c.url || !c.code) return; }
  let ok = 0, erreur = "", effacer = false;
  driveToast("Envoi vers le Drive…");
  for(const it of items){
    let r;
    try{
      const body = JSON.stringify({ secret:c.code, chantier:chantier||"Sans chantier", nom:it.file, data:await driveB64(it.blob) });
      r = await fetch(c.url, { method:"POST", headers:{ "Content-Type":"text/plain;charset=utf-8" }, body });
    }catch(e){ erreur = "l'adresse n'a pas répondu (vérifiez l'adresse et le réseau) : "+(e.message||e.name); effacer = true; break; }
    try{
      const j = await r.json();
      if(j && j.ok) ok++; else { erreur = (j && j.erreur) || "refusé"; if(j && j.erreur==="code refusé") effacer = true; }
    }catch(e){ erreur = "Google a répondu autre chose que prévu (code "+r.status+") : l'accès du déploiement n'est peut-être pas réglé sur « Tout le monde »"; effacer = true; break; }
  }
  if(effacer && ok===0){ try{ localStorage.removeItem("pocDrive"); }catch(e){} erreur += ". Les réglages sont effacés : cliquez à nouveau pour les ressaisir"; }
  if(ok===items.length) driveToast(ok+" fichier(s) enregistré(s) sur le Drive, dossier « "+(chantier||"Sans chantier")+" ».");
  else driveToast("Drive : "+ok+" sur "+items.length+" enregistré(s). Problème : "+erreur+".");
}
