/* ===== Quitus de levée de réserves (SAV) — module indépendant =====
   Écran « Que faut-il préparer ? » → bouton Quitus → formulaire → PDF à imprimer ou à signer sur l'écran. */
/* Fonctions d'appoint si l'appli hôte ne les a pas (autre appli) */
if(typeof dateFr==="undefined") window.dateFr = function(iso){ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||""); return m?(m[3]+"/"+m[2]+"/"+m[1]):(iso||""); };
function qShowPdf(){ if(typeof pdfShowPages==="function") pdfShowPages(lastPdfBlob, lastPdfUrl, [{boxId:"pv", from:1, to:999}]); else showPdf(); }
const quitus = { open:false, step:"form", mode:null, chantier:"", date:"", appart:"", nom:"", reserves:"", obs:"", refExpert:"", refDO:"", locataire:"", sig:null };
function qIsoToday(){ const d=new Date(), p=n=>String(n).padStart(2,"0"); return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()); }
function qOpen(){
  quitus.open = true; quitus.step = "form"; quitus.mode = null; quitus.sig = null;
  if(!quitus.date) quitus.date = qIsoToday();
  if(!quitus.chantier) quitus.chantier = (dossier.affaire||"") || (dossier.nomChantier||"");
  window.scrollTo(0,0); render();
}
function qClose(){ quitus.open = false; render(); }
function qSet(k,v){ quitus[k]=v; }
function qReset(){ Object.assign(quitus,{step:"form",mode:null,chantier:"",date:qIsoToday(),appart:"",nom:"",reserves:"",obs:"",refExpert:"",refDO:"",locataire:"",sig:null}); window.scrollTo(0,0); render(); }

function qFileName(){
  const clean = s=>String(s||"").replace(/[\\/:*?"<>|]+/g,"-").replace(/\s+/g," ").trim();
  return [ "Quitus levée de réserves", clean(quitus.chantier), clean(quitus.appart) ].filter(Boolean).join(" ") + (quitus.mode==="signed"?" signé":"");
}
function qPdf(signed){
  const { jsPDF } = window.jspdf; const pdf = new jsPDF({ unit:"mm", format:"a4", compress:true }); const D = new Doc(pdf); D.showFooter = true; D.band = false; D.newPage();
  const p = pdf, W = D.pageW, m = D.margin, cw = D.contentW;
  /* en-tête redessiné en vectoriel (texte net à l'impression) */
  const hy = D.y + 2;
  try{ p.addImage(LOGO_B64,"PNG",m-2,hy-2,32,32); }catch(e){}
  const hx = m + 36;
  p.setTextColor(20,20,20); p.setFont("helvetica","bold"); p.setFontSize(22); p.text("PARIS-OUEST CONSTRUCTION", hx, hy+9);
  p.setFont("helvetica","normal"); p.setFontSize(8.2);
  ["ENTREPRISE GÉNÉRALE DE BÂTIMENT DEPUIS 1945","TRAVAUX NEUFS  -  RÉHABILITATION  -  MAINTENANCE","RESTAURATION DE MONUMENTS HISTORIQUES"].forEach((t,i)=>p.text(t, hx, hy+15.5+i*4.4));
  p.setFont("helvetica","bold"); p.setFontSize(8.6); p.text("78, Bd Saint-Marcel 75005 PARIS  -  Tél : 01 69 74 14 22", hx, hy+29.5);
  let y = hy + 32 + 24;
  p.setFont("helvetica","bold"); p.setFontSize(20); p.setTextColor(30,30,30); p.text("Quitus de levée de réserves", W/2, y, {align:"center"});
  y += 26;
  const dt = dateFr(quitus.date);
  const infos = [["Chantier", quitus.chantier],["Date", dt],["Lieu", quitus.appart]];
  const rex = (quitus.refExpert||"").trim(), rdo = (quitus.refDO||"").trim();
  const refs = [rex?["Réf. expert", rex]:null, rdo?["Réf. DO", rdo]:null];   /* à droite, sur les lignes Chantier et Date */
  p.setFont("helvetica","bold"); p.setFontSize(12);
  const lwid = ls => Math.max(...ls.map(l=>p.getTextWidth(l)));
  const colL = m + lwid(infos.map(i=>i[0])) + 1.6;                      /* « : » alignés en colonne, à gauche */
  const rl = refs.filter(Boolean);
  let xr = 0, colR = 0;
  if(rl.length){
    p.setFont("helvetica","normal");
    const vw = Math.max(...rl.map(r=>p.getTextWidth(r[1])));
    p.setFont("helvetica","bold"); const lw2 = lwid(rl.map(r=>r[0]));
    xr = W - m - (lw2 + 1.6 + 4 + vw); colR = xr + lw2 + 1.6;       /* « : » alignés en colonne, à droite */
  }
  infos.forEach(([l,v],i)=>{
    p.setFont("helvetica","bold"); p.setFontSize(12); p.text(l, m, y); p.text(":", colL, y);
    p.setFont("helvetica","normal"); p.text(String(v||""), colL+4, y);
    const r = refs[i];
    if(r){ p.setFont("helvetica","bold"); p.text(r[0], xr, y); p.text(":", colR, y); p.setFont("helvetica","normal"); p.text(r[1], colR+4, y); }
    y += 8;
  });
  y += 16;
  p.setFontSize(13); p.setFont("helvetica","normal");
  const nom = (quitus.nom||"").trim();
  const intro = "Je, soussigné(e) "+(nom||"……………………………………")+", certifie que les réserves suivantes ont bien été levées :";
  const il = p.splitTextToSize(intro, cw); p.text(il, m, y); y += il.length*6.6 + 4;
  const lignes = String(quitus.reserves||"").split("\n").map(s=>s.trim()).filter(Boolean);
  p.setFontSize(12);
  (lignes.length?lignes:["",""]).forEach(l=>{
    if(!l){ p.setDrawColor(150); p.setLineWidth(0.2); p.line(m+6,y+2,W-m,y+2); y += 9; return; }
    const ls = p.splitTextToSize(l, cw-8); p.text("-", m+1, y); p.text(ls, m+6, y); y += ls.length*6 + 2.5;
  });
  y = Math.max(y+14, 190)-11;
  /* observations du locataire */
  y += 11; p.setFont("helvetica","italic"); p.setFontSize(13); p.text("Observations éventuelles :", m, y);
  p.setFont("helvetica","normal"); p.setFontSize(12);
  const ob = String(quitus.obs||"").trim();
  if(signed){
    y += 7; const ol = p.splitTextToSize(ob || "SO", cw); p.text(ol, m, y); y += (ol.length-1)*6;
  } else {
    p.setDrawColor(150); p.setLineWidth(0.2); y += 8; p.line(m, y, W-m, y); y += 9; p.line(m, y, W-m, y);
  }
  y += 14; p.setFont("helvetica","italic"); p.setFontSize(13);
  p.text("Nom du signataire : ", m, y); const lw = p.getTextWidth("Nom du signataire : "); p.setFont("helvetica","normal"); p.text(nom, m+lw, y);
  /* date / heure, entre le nom et la signature */
  y += 9; p.setFont("helvetica","italic"); p.setFontSize(13);
  if(signed && quitus.sig){
    const at = (typeof SIG_AT!=="undefined") ? SIG_AT[quitus.sig] : null;
    p.text("Signé le : ", m, y); const sw = p.getTextWidth("Signé le : "); p.setFont("helvetica","normal"); p.text(at ? (at.d+" à "+at.h) : dt, m+sw, y);
  } else {
    p.text("Date : ", m, y); const sw = p.getTextWidth("Date : "); p.setFont("helvetica","normal"); p.text(dt+"      Heure : ........", m+sw, y);
  }
  y += 12; p.setFont("helvetica","italic"); p.setFontSize(13); p.text("Signature :", m, y);
  p.setFont("helvetica","normal"); p.setFontSize(12);
  if(signed && quitus.sig) pdfFitImage(p, quitus.sig, m+28, y-8, 70, 30);
  /* phrase de fin, en bas de page */
  p.setFont("helvetica","italic"); p.setFontSize(10); p.setTextColor(60,60,60);
  const fin = p.splitTextToSize("Sans nouvelle de votre part sous 15 jours à réception de la présente, nous considérerons que les travaux effectués ne donnent pas lieu à commentaire et vous donnent entière satisfaction.", cw);
  p.text(fin, W/2, Math.max(y+16, 266), {align:"center"}); p.setTextColor(30,30,30);
  return pdf.output("blob");
}
function qGenerate(signed){
  try{
    if(!window.jspdf){ genMessage={type:"error",text:"La bibliothèque PDF ne s'est pas chargée, réessayez."}; return false; }
    quitus.mode = signed ? "signed" : "print";
    lastPdfBlob = qPdf(signed); lastPdfFilename = qFileName()+".pdf";
    if(lastPdfUrl) URL.revokeObjectURL(lastPdfUrl); lastPdfUrl = URL.createObjectURL(lastPdfBlob); genMessage=null; return true;
  }catch(e){ console.error(e); genMessage={type:"error",text:"Erreur pendant la génération : "+e.message}; return false; }
}
async function qShare(){
  const name = lastPdfFilename.replace(/\.pdf$/i,"");
  try{ const file=new File([lastPdfBlob],lastPdfFilename,{type:"application/pdf"});
    if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:name,text:name}); return; }
  }catch(e){ if(e&&e.name==="AbortError") return; }
  dlPdf(); location.href="mailto:?subject="+encodeURIComponent(name)+"&body="+encodeURIComponent("Bonjour,\n\nVeuillez trouver ci-joint : "+name+" (fichier téléchargé sur votre appareil, à joindre).\n\nCordialement,\n"+(dossier.cdtNom||""));
}
function qToPdf(){
  const manque=[]; if(!quitus.chantier.trim()) manque.push("chantier"); if(!quitus.appart.trim()) manque.push("lieu"); if(!quitus.nom.trim()) manque.push("nom"); if(!quitus.reserves.trim()) manque.push("réserves");
  if(manque.length && !confirm("Il manque : "+manque.join(", ")+". Continuer quand même ?")) return;
  quitus.step="choice"; window.scrollTo(0,0); render();
}
function qChoose(mode){
  if(mode==="print"){ if(!qGenerate(false)){ render(); return; } quitus.step="done"; }
  else { qGenerate(false); quitus.mode=null; quitus.step="sign"; }
  window.scrollTo(0,0); render();
}
function qSave(){
  if(!quitus.sig && !confirm("Pas de signature. Enregistrer quand même ?")) return;
  if(qGenerate(true)) quitus.step="done"; window.scrollTo(0,0); render();
}
function qDoneBox(title){
  return '<div class="card"><h2>'+title+'</h2>'+(genMessage?'<div class="err-banner">'+esc(genMessage.text)+'</div>':'<div class="success-banner">'+esc(lastPdfFilename)+'</div>')
    + '<button class="btn" style="width:100%;margin-bottom:10px;" onclick="qShare()">✉ Partager par mail</button>'
    + '<button class="btn secondary" style="width:100%;" onclick="dlPdf()">⬇ Télécharger le PDF</button>'
    + '<div id="pv" class="pv" style="margin-top:12px;"></div>'
    + '<div class="row-actions"><button class="btn secondary" onclick="quitus.step=\'choice\';render()">← Retour</button><button class="btn secondary" onclick="qReset()">Nouveau quitus</button></div></div>';
}
function renderQuitus(){
  const q = quitus;
  if(q.step==="form"){
    return '<div class="card"><h2>Quitus de levée de réserves</h2>'
      + '<div class="field"><label>Chantier</label><input type="text" value="'+esc(q.chantier)+'" oninput="qSet(\'chantier\',this.value)"></div>'
      + '<div class="grid2"><div class="field"><label>Date</label><input type="date" value="'+esc(q.date)+'" oninput="qSet(\'date\',this.value)"></div>'
      + '<div class="field"><label>Lieu / localisation</label><input type="text" placeholder="ex. Appt 83023, cage B, toiture" value="'+esc(q.appart)+'" oninput="qSet(\'appart\',this.value)"></div></div>'
      + '<div style="margin:6px 0 10px 14px;padding:8px 12px 2px;border-left:3px solid #1b5fa8;background:#f3f7fb;"><div class="small-note" style="margin:0 0 6px;font-weight:700;color:#1b5fa8;">SAV uniquement (rien d\'imprimé si vide)</div><div class="grid2"><div class="field"><label>Réf. expert</label><input type="text" value="'+esc(q.refExpert)+'" oninput="qSet(\'refExpert\',this.value)"></div><div class="field"><label>Réf. DO</label><input type="text" value="'+esc(q.refDO)+'" oninput="qSet(\'refDO\',this.value)"></div></div></div>'
      + '<div class="field"><label>Nom du soussigné (locataire)</label><input type="text" autocomplete="name" value="'+esc(q.nom)+'" oninput="qSet(\'nom\',this.value)"></div>'
      + '<div class="field"><label>Réserves levées (une par ligne)</label><textarea rows="5" placeholder="ex. FSD 033683 : reprise peinture escalier" oninput="qSet(\'reserves\',this.value)">'+esc(q.reserves)+'</textarea></div>'
      + '<div class="row-actions"><button class="btn secondary" onclick="qClose()">← Retour</button><button class="btn" onclick="qToPdf()">Continuer</button></div></div>';
  }
  if(q.step==="choice"){
    return '<div class="card"><h2>Quel PDF voulez-vous ?</h2>'
      + '<button class="btn" style="width:100%;margin-bottom:6px;" onclick="qChoose(\'print\')">PDF à imprimer</button><p class="small-note" style="margin:0 0 16px;">Nom du locataire inscrit, signature à faire à la main.</p>'
      + '<button class="btn" style="width:100%;margin-bottom:6px;" onclick="qChoose(\'sign\')">PDF à signer</button><p class="small-note" style="margin:0 0 16px;">Le locataire signe au doigt sur l\'écran.</p>'
      + '<button class="btn secondary" style="width:100%;margin-bottom:6px;" onclick="lienQuitus()">🔗 Envoyer un lien à faire signer</button><p class="small-note" style="margin:0 0 6px;">Le locataire ouvre le lien sur son téléphone et signe : le quitus arrive prérempli.</p>'
      + '<div class="row-actions"><button class="btn secondary" onclick="quitus.step=\'form\';render()">← Retour</button></div></div>';
  }
  if(q.step==="sign"){
    return '<div class="card"><h2>Signature du locataire</h2><div id="pv" class="pv"></div>'
      + '<div class="field" style="margin-top:12px;"><label>Nom du signataire</label><input type="text" autocomplete="name" value="'+esc(q.nom)+'" oninput="qSet(\'nom\',this.value)"></div>'
      + '<div class="field"><label>Observations éventuelles</label><textarea rows="3" placeholder="Laisser vide s\'il n\'y en a pas" oninput="qSet(\'obs\',this.value)">'+esc(q.obs)+'</textarea></div>'
      + '<label style="display:block;">Signature (au doigt)</label><canvas class="sigbox" id="qsig"></canvas>'
      + '<div class="sig-actions"><button class="btn ghost" onclick="signPadClear(\'qsig\',v=>{quitus.sig=v;document.getElementById(\'qsig_ok\').textContent=\'\'})">Effacer</button><span class="signed" id="qsig_ok">'+(q.sig?"Signature enregistrée":"")+'</span></div>'
      + '<div class="row-actions"><button class="btn secondary" onclick="quitus.step=\'choice\';render()">← Retour</button><button class="btn" onclick="qSave()">Enregistrer le PDF signé</button></div></div>';
  }
  return qDoneBox(q.mode==="signed"?"Quitus signé":"Quitus prêt à imprimer");
}
/* branchement sur l'appli : bouton sur l'écran de départ + écran dédié */
const _qRender = render, _qSelect = renderStepSelect, _qGoStep = goStep;
quitus.selected = false;
const QICO = '<svg viewBox="0 0 24 24"><path d="M9 4h6v3H9z"/><path d="M8 5.5H6.5A1.5 1.5 0 0 0 5 7v12.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V7a1.5 1.5 0 0 0-1.5-1.5H16"/><path d="M8.5 15.5l2.2 2.2 4.3-4.6"/></svg>';
function qTick(c){ quitus.selected = c; if(c){ Object.keys(dossier.docs).forEach(k=>{ dossier.docs[k] = false; }); } render(); }
renderStepSelect = function(){
  let h = _qSelect();
  const tile = '<label class="tile'+(quitus.selected?' sel':'')+'"><input type="checkbox" '+(quitus.selected?'checked':'')+' onchange="qTick(this.checked)"><span class="tile-ico">'+QICO+'</span><span class="tile-txt"><b>Quitus de levée de réserves</b><small>Quitus à faire signer au locataire : chantier, lieu, réserves levées.</small></span><span class="tile-chk"></span></label>';
  const i = h.lastIndexOf("</label>")+8; h = h.slice(0,i)+tile+h.slice(i);
  if(quitus.selected){
    h = h.replace(/<div class="error-msg"[^>]*>Cochez au moins un document[^<]*<\/div>/, "").replace(' disabled onclick="goNext()"',' onclick="qOpen()"').replace(' onclick="goNext()"',' onclick="qOpen()"');
  }
  return h;
};
const _qToggle = toggleDocOther;
toggleDocOther = function(k,c){ if(c) quitus.selected = false; return _qToggle(k,c); };
if(typeof toggleDocMateriel==='function'){ const _qMat = toggleDocMateriel; toggleDocMateriel = function(c){ if(c) quitus.selected = false; return _qMat(c); }; }
const _qNew = newDossier;
newDossier = function(){ const old = dossier; _qNew(); if(dossier!==old) quitus.selected = false; };
goStep = function(k){ quitus.open = false; return _qGoStep(k); };
render = function(){
  if(!(typeof unlocked!=="undefined" && unlocked && !settingsOpen && quitus.open && CONFIG)) return _qRender();
  const app = document.getElementById("app");
  app.className = ""; app.innerHTML = renderTopbar()+'<main>'+renderQuitus()+'</main><div class="footer-note">Paris Ouest Construction — outil interne créé par Jean Bourdel. Ne pas diffuser en dehors de l\'entreprise.</div>';
  if(typeof autosizeAll==='function') autosizeAll();
  if(quitus.step==="done" || quitus.step==="sign"){ qShowPdf(); }
  if(quitus.step==="sign") signPadInit("qsig", quitus.sig, v=>{ quitus.sig=v; const s=document.getElementById("qsig_ok"); if(s) s.textContent="Signature enregistrée"; });
};
