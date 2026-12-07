/* ===== Supports 1/4h sécurité (service prévention) — module indépendant =====
   Sur la page du 1/4h : interrupteur « Mon 1/4h » / « Support sécurité ». Les supports sont dans supports/liste.js. */
function qhSupport(){ const id = dossier.quartHeure && dossier.quartHeure.support; return id ? (SUPPORTS.find(s=>s.id===id)||null) : null; }
function qhSupportMode(){ return !!(dossier.quartHeure && dossier.quartHeure.mode==="support"); }
function setQhMode(m){ dossier.quartHeure.mode = m; if(m==="support" && !dossier.quartHeure.support && SUPPORTS.length) dossier.quartHeure.support = SUPPORTS[0].id; render(); }
function setQhSupport(id){ dossier.quartHeure.support = id; render(); }
function qhSupportSwitchHtml(){
  const on = qhSupportMode();
  return '<div class="qh-switch" style="display:flex;gap:0;margin:10px 0 14px;border:1.5px solid var(--border);border-radius:12px;overflow:hidden;">'
    + '<button type="button" class="btn '+(on?'ghost':'')+'" style="flex:1;border-radius:0;" onclick="setQhMode(\'mien\')">Mon 1/4h</button>'
    + '<button type="button" class="btn '+(on?'':'ghost')+'" style="flex:1;border-radius:0;" onclick="setQhMode(\'support\')">Support sécurité</button></div>';
}
function qhSupportPickHtml(){
  const cur = qhSupport();
  let h = '<div class="field"><label>Support à présenter</label><select onchange="setQhSupport(this.value)">'
    + SUPPORTS.map(s=>'<option value="'+esc(s.id)+'"'+(cur&&cur.id===s.id?' selected':'')+'>'+esc(s.titre)+' ('+esc(s.date)+')</option>').join('')+'</select></div>';
  h += '<div id="supview" class="pv"></div>';
  return h;
}
const _supDocs = {}, _supPrint = {};
let supAppend = false;
async function getSupDoc(s){
  if(!_supDocs[s.id]){ const r = await fetch(s.fichier); if(!r.ok) throw new Error("support"); _supDocs[s.id] = await pdfjsLib.getDocument({data:await r.arrayBuffer()}).promise; }
  return _supDocs[s.id];
}
async function showSupport(){
  const s = qhSupport(); if(!s) return;
  const boxes = ["supview","supview2"].map(i=>document.getElementById(i)).filter(Boolean); if(!boxes.length) return;
  boxes.forEach(b=>b.innerHTML = '<p class="hint">Chargement du support…</p>');
  try{
    await loadPdfjs(); const doc = await getSupDoc(s);
    for(const box of boxes){
      if(!box.isConnected) continue; box.innerHTML = "";
      for(let n=1;n<=doc.numPages;n++){
        const pg = await doc.getPage(n), v0 = pg.getViewport({scale:1});
        const sc = Math.min(2.2, Math.min(box.clientWidth||360,1100)*Math.max(1,window.devicePixelRatio||1)/v0.width), vp = pg.getViewport({scale:sc});
        const cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height; box.appendChild(cv);
        await pg.render({canvasContext:cv.getContext("2d"), viewport:vp}).promise;
      }
    }
  }catch(e){ boxes.forEach(b=>{ b.innerHTML = '<iframe class="pdf" src="'+esc(s.fichier)+'#view=FitH"></iframe>'; }); }
}
/* images du support pour l'impression (pages ajoutées à la suite de l'émargement) */
async function supPrintImgs(s){
  if(_supPrint[s.id]) return;
  await loadPdfjs(); const doc = await getSupDoc(s), out = [];
  for(let n=1;n<=doc.numPages;n++){
    const pg = await doc.getPage(n), v0 = pg.getViewport({scale:1}), vp = pg.getViewport({scale:1700/v0.width});
    const cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height;
    await pg.render({canvasContext:cv.getContext("2d"), viewport:vp}).promise;
    out.push({ d:cv.toDataURL("image/jpeg",0.82), w:vp.width, h:vp.height });
  }
  _supPrint[s.id] = out;
}
function supSignViewHtml(){
  const s = qhSupportMode() ? qhSupport() : null; if(!s) return "";
  return '<div class="sig-zone"><h3>Support à lire avant de signer</h3><p class="hint">« '+esc(s.titre)+' » — pas joint au PDF signé.</p><div id="supview2" class="pv"></div></div>';
}
const _supChoose = choosePdf;
choosePdf = async function(mode){
  supAppend = (mode==="print");
  const s = qhSupportMode() && dossier.docs.quartHeure ? qhSupport() : null;
  if(supAppend && s){ try{ await supPrintImgs(s); }catch(e){ alert("Le support n'a pas pu être chargé : il ne sera pas imprimé avec le PDF."); } }
  return _supChoose(mode);
};
/* PDF : le support remplace les thèmes dans l'émargement */
const _supRenderQH = renderQuartHeure;
renderQuartHeure = function(D){
  const s = qhSupportMode() ? qhSupport() : null; if(!s) return _supRenderQH(D);
  const q = dossier.quartHeure, keep = { t:q.themesText, p:q.supportPar };
  q.themesText = "## Support présenté\n- "+s.titre+" ("+s.date+")"; q.supportPar = s.par;
  try{ _supRenderQH(D); } finally { q.themesText = keep.t; q.supportPar = keep.p; }
  /* impression : le support complet est joint à la suite (1 page A4 paysage par diapo) */
  if(supAppend && !pdfWithSigs && _supPrint[s.id]) _supPrint[s.id].forEach(im=>{
    D.pdf.addPage("a4","l"); const k = Math.min(281/im.w, 194/im.h), w = im.w*k, h = im.h*k;
    D.pdf.addImage(im.d,"JPEG",(297-w)/2,(210-h)/2,w,h);
  });
};
/* Signatures : phrase adaptée */
const _supSigCard = sigCardHtml;
sigCardHtml = function(id,c,i,qh){
  const h = _supSigCard(id,c,i,qh), s = qh && qhSupportMode() ? qhSupport() : null; if(!s) return h;
  return h.replace("avoir assisté au quart d'heure sécurité et en avoir compris les consignes.", "avoir bien suivi le support « "+esc(s.titre)+" » et en avoir compris les consignes.");
};
const _supRender = render;
render = function(){ _supRender(); if(typeof unlocked!=="undefined" && unlocked && dossier.docs.quartHeure && qhSupportMode() && (currentStep==="apercu" || (currentStep==="pdf" && pdfMode==="sign" && !signedDone))) showSupport(); };
