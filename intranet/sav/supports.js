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
const _supDocs = {};
async function showSupport(){
  const box = document.getElementById("supview"), s = qhSupport(); if(!box||!s) return;
  box.innerHTML = '<p class="hint">Chargement du support…</p>';
  try{
    await loadPdfjs();
    if(!_supDocs[s.id]){ const r = await fetch(s.fichier); if(!r.ok) throw new Error("support"); _supDocs[s.id] = await pdfjsLib.getDocument({data:await r.arrayBuffer()}).promise; }
    const doc = _supDocs[s.id]; if(document.getElementById("supview")!==box) return;
    box.innerHTML = "";
    for(let n=1;n<=doc.numPages;n++){
      const pg = await doc.getPage(n), v0 = pg.getViewport({scale:1});
      const sc = Math.min(2.2, Math.min(box.clientWidth||360,1100)*Math.max(1,window.devicePixelRatio||1)/v0.width), vp = pg.getViewport({scale:sc});
      const cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height; box.appendChild(cv);
      await pg.render({canvasContext:cv.getContext("2d"), viewport:vp}).promise;
    }
  }catch(e){ box.innerHTML = '<iframe class="pdf" src="'+esc(s.fichier)+'#view=FitH"></iframe>'; }
}
/* PDF : le support remplace les thèmes dans l'émargement */
const _supRenderQH = renderQuartHeure;
renderQuartHeure = function(D){
  const s = qhSupportMode() ? qhSupport() : null; if(!s) return _supRenderQH(D);
  const q = dossier.quartHeure, keep = { t:q.themesText, p:q.supportPar };
  q.themesText = "## Support présenté\n- "+s.titre+" ("+s.date+")"; q.supportPar = s.par;
  try{ return _supRenderQH(D); } finally { q.themesText = keep.t; q.supportPar = keep.p; }
};
/* Signatures : phrase adaptée */
const _supSigCard = sigCardHtml;
sigCardHtml = function(id,c,i,qh){
  const h = _supSigCard(id,c,i,qh), s = qh && qhSupportMode() ? qhSupport() : null; if(!s) return h;
  return h.replace("avoir assisté au quart d'heure sécurité et en avoir compris les consignes.", "avoir bien suivi le support « "+esc(s.titre)+" » et en avoir compris les consignes.");
};
const _supRender = render;
render = function(){ _supRender(); if(typeof unlocked!=="undefined" && unlocked && currentStep==="apercu" && dossier.docs.quartHeure && qhSupportMode()) showSupport(); };
