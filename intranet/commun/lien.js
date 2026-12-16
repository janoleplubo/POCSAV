/* ===== Lien à faire signer : le dossier préparé est rangé (compressé) dans l'adresse, après le « # ».
   Rien n'est stocké nulle part ni envoyé au serveur. Les signatures ne sont jamais dans le lien. ===== */
const LIEN_PREFIX = "#lien=";
function lienB64(bytes){ let s=""; for(let i=0;i<bytes.length;i+=0x8000) s+=String.fromCharCode.apply(null, bytes.subarray(i,i+0x8000)); return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
function lienUnB64(t){ t=t.replace(/-/g,"+").replace(/_/g,"/"); while(t.length%4) t+="="; const s=atob(t), b=new Uint8Array(s.length); for(let i=0;i<s.length;i++) b[i]=s.charCodeAt(i); return b; }
async function lienPipe(bytes, stream){ const r = new Response(new Blob([bytes]).stream().pipeThrough(stream)); return new Uint8Array(await r.arrayBuffer()); }
async function lienEncode(obj){
  const raw = new TextEncoder().encode(JSON.stringify(obj, (k,v)=> (k==="sig"||k==="sigEnt"||k==="sigCdt") ? undefined : v));
  if(typeof CompressionStream!=="undefined"){ try{ return "z"+lienB64(await lienPipe(raw, new CompressionStream("deflate-raw"))); }catch(e){} }
  return "r"+lienB64(raw);
}
async function lienDecode(t){
  let bytes = lienUnB64(t.slice(1));
  if(t[0]==="z") bytes = await lienPipe(bytes, new DecompressionStream("deflate-raw"));
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function lienMake(payload){ return location.origin + location.pathname + LIEN_PREFIX + await lienEncode(payload); }
async function lienSend(payload, titre){
  let url; try{ url = await lienMake(payload); }catch(e){ alert("Impossible de créer le lien : "+e.message); return; }
  if(url.length>30000 && !confirm("Ce lien est très long ("+url.length+" caractères) : il risque d'être coupé par certaines messageries. Continuer ?")) return;
  try{ if(navigator.share){ await navigator.share({title:titre, text:titre+" — ouvrir pour signer", url}); return; } }catch(e){ if(e&&e.name==="AbortError") return; }
  try{ await navigator.clipboard.writeText(url); alert("Lien copié. Collez-le dans un mail ou un message."); }
  catch(e){ prompt("Copiez ce lien :", url); }
}
/* envoi du dossier (appli CASVP) */
function lienDossier(){ return lienSend({v:1, t:"d", d:dossier}, (typeof lastPdfFilename!=="undefined" && lastPdfFilename ? lastPdfFilename.replace(/\.pdf$/i,"") : "Dossier à signer")); }
/* envoi du quitus (CASVP et SAV) */
function lienQuitus(){ const q=quitus; return lienSend({v:1, t:"q", q:{chantier:q.chantier,date:q.date,appart:q.appart,nom:q.nom,reserves:q.reserves,refExpert:q.refExpert,refDO:q.refDO,obs:q.obs}}, "Quitus à signer "+(q.chantier||"")); }
/* ouverture d'un lien reçu */
async function lienOpen(){
  if(!location.hash.startsWith(LIEN_PREFIX)) return;
  const tok = location.hash.slice(LIEN_PREFIX.length);
  try{
    const o = await lienDecode(tok);
    history.replaceState(null, "", location.pathname + location.search);
    unlocked = true; gateError = "";
    if(o.t==="d" && typeof startSigning==="function"){
      dossier = Object.assign(makeDossier(), o.d); if(!dossier.quartHeure) dossier.quartHeure = makeDossier().quartHeure;
      currentStep = "pdf"; render(); startSigning();
    } else if(o.t==="q"){
      Object.assign(quitus, o.q, {selected:true, open:true, sig:null}); qGenerate(false); quitus.mode=null; quitus.step="sign"; render();
    }
  }catch(e){ console.error(e); alert("Ce lien n'a pas pu être ouvert (incomplet ou coupé). Demandez-en un nouveau."); }
}
