/* ===== Quitus de levée de réserves (SAV) — module indépendant =====
   Écran « Que faut-il préparer ? » → bouton Quitus → formulaire → PDF à imprimer ou à signer sur l'écran. */
/* Fonctions d'appoint si l'appli hôte ne les a pas (autre appli) */
if(typeof dateFr==="undefined") window.dateFr = function(iso){ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||""); return m?(m[3]+"/"+m[2]+"/"+m[1]):(iso||""); };
function qShowPdf(){ if(typeof pdfShowPages==="function") pdfShowPages(lastPdfBlob, lastPdfUrl, [{boxId:"pv", from:1, to:999}]); else showPdf(); }
const quitus = { open:false, step:"form", mode:null, chantier:"", date:"", appart:"", nom:"", reserves:"", obs:"", refExpert:"", refDO:"", photos:[], locataire:"", sig:null };
function qIsoToday(){ const d=new Date(), p=n=>String(n).padStart(2,"0"); return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()); }
function qOpen(){
  quitus.open = true; quitus.step = "form"; quitus.mode = null; quitus.sig = null;
  if(!quitus.date) quitus.date = qIsoToday();
  if(!quitus.chantier) quitus.chantier = (dossier.affaire||"") || (dossier.nomChantier||"");
  window.scrollTo(0,0); render();
}
function qClose(){ quitus.open = false; render(); }
function qSet(k,v){ quitus[k]=v; }
function qReset(){ Object.assign(quitus,{step:"form",mode:null,chantier:"",date:qIsoToday(),appart:"",nom:"",reserves:"",obs:"",refExpert:"",refDO:"",photos:[],locataire:"",sig:null}); window.scrollTo(0,0); render(); }

/* ===== Photos (annexe 1) : prises sur place ou choisies dans la galerie, réduites avant d'entrer dans le PDF ===== */
const Q_PHOTO_MAX = 20;
async function qShrink(file){
  let bmp;
  try{ bmp = await createImageBitmap(file, {imageOrientation:"from-image"}); }
  catch(e){ bmp = await new Promise((ok,ko)=>{ const u=URL.createObjectURL(file), im=new Image(); im.onload=()=>{ URL.revokeObjectURL(u); ok(im); }; im.onerror=ko; im.src=u; }); }
  const w0 = bmp.width||bmp.naturalWidth, h0 = bmp.height||bmp.naturalHeight, k = Math.min(1, 1400/Math.max(w0,h0));
  const c = document.createElement("canvas"); c.width = Math.round(w0*k); c.height = Math.round(h0*k);
  const x = c.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(bmp,0,0,c.width,c.height);
  return { url:c.toDataURL("image/jpeg",0.8), w:c.width, h:c.height };
}
async function qAddPhotos(inp){
  const files = [...inp.files]; inp.value = "";
  for(const f of files){
    if(quitus.photos.length>=Q_PHOTO_MAX){ alert("Maximum "+Q_PHOTO_MAX+" photos par quitus."); break; }
    try{ const r = await qShrink(f); quitus.photos.push({img:r.url, w:r.w, h:r.h, leg:"", typ:""}); }
    catch(e){ alert("Photo illisible : "+(f.name||"")); }
  }
  if(quitus.step==="sign") qGenerate(false);
  render();
}
function qPhotoSet(i,k,v){ if(quitus.photos[i]) quitus.photos[i][k]=v; }
function qPhotoDel(i){ quitus.photos.splice(i,1); if(quitus.step==="sign") qGenerate(false); render(); }
function qPhotosHtml(){
  const q = quitus;
  let h = '<div class="field"><label>Photos (annexe 1, facultatif)</label>'
    + '<div class="row-actions" style="margin:4px 0 8px;gap:8px;">'
    + '<button type="button" class="btn secondary" onclick="document.getElementById(\'qph_cam\').click()">Prendre une photo</button>'
    + '<button type="button" class="btn secondary" onclick="document.getElementById(\'qph_gal\').click()">Choisir dans la galerie</button></div>'
    + '<input id="qph_cam" type="file" accept="image/*" capture="environment" style="display:none" onchange="qAddPhotos(this)">'
    + '<input id="qph_gal" type="file" accept="image/*" multiple style="display:none" onchange="qAddPhotos(this)">';
  q.photos.forEach((p,i)=>{
    h += '<div style="display:flex;gap:10px;align-items:flex-start;margin:8px 0;padding:8px;border:1px solid var(--border);border-radius:3px;background:#fff;">'
      + '<img src="'+p.img+'" alt="Photo '+(i+1)+'" style="width:76px;height:76px;object-fit:cover;border-radius:2px;flex:none;">'
      + '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">'
      + '<select onchange="qPhotoSet('+i+',\'typ\',this.value)" style="padding:8px;"><option value=""'+(!p.typ?' selected':'')+'>Sans mention</option><option value="Avant"'+(p.typ==="Avant"?' selected':'')+'>Avant</option><option value="Après"'+(p.typ==="Après"?' selected':'')+'>Après</option></select>'
      + '<input type="text" placeholder="Légende (facultatif)" value="'+esc(p.leg)+'" oninput="qPhotoSet('+i+',\'leg\',this.value)">'
      + '<button type="button" class="btn ghost" style="align-self:flex-start;" onclick="qPhotoDel('+i+')">Retirer</button></div></div>';
  });
  return h + '</div>';
}

function qFileName(){
  const clean = s=>String(s||"").replace(/[\\/:*?"<>|]+/g,"-").replace(/\s+/g," ").trim();
  return [ "Quitus levée de réserves", clean(quitus.chantier), clean(quitus.appart) ].filter(Boolean).join(" ") + (quitus.mode==="signed"?" signé":"");
}
/* ===== PDF du quitus (présentation A) ===== */
const Q_ORANGE = [234,79,0], Q_BOTTOM = 277;
function qData(){
  const o = {};
  o.dt = dateFr(quitus.date); o.nom = (quitus.nom||"").trim();
  o.rex = (quitus.refExpert||"").trim(); o.rdo = (quitus.refDO||"").trim();
  o.lignes = String(quitus.reserves||"").split("\n").map(s=>s.trim()).filter(Boolean);
  o.ob = String(quitus.obs||"").trim();
  o.at = (quitus.sig && typeof SIG_AT!=="undefined") ? SIG_AT[quitus.sig] : null;
  o.signedTxt = o.at ? (o.at.d+" à "+o.at.h) : o.dt;
  o.fin = "Sans nouvelle de votre part sous 15 jours à réception de la présente, nous considérerons que les travaux effectués ne donnent pas lieu à commentaire et vous donnent entière satisfaction.";
  return o;
}
function qNewPdf(){
  const { jsPDF } = window.jspdf; const pdf = new jsPDF({ unit:"mm", format:"a4", compress:true });
  const D = new Doc(pdf); D.showFooter = true; D.band = false; D.newPage(); return [pdf, D];
}
/* saut de page si h mm ne tiennent pas ; la page de suite reçoit un petit rappel en haut */
function qEnsure(D, y, h, suite){
  if(y + h <= Q_BOTTOM) return y;
  const p = D.pdf; D.newPage();
  const sc = Q_ORANGE;
  p.setFont("helvetica","bold"); p.setFontSize(10); p.setTextColor(sc[0],sc[1],sc[2]);
  p.text("Quitus de levée de réserves (suite)", D.margin, D.margin+4);
  p.setTextColor(90,90,90); p.setFont("helvetica","normal"); p.text(String(quitus.chantier||""), D.pageW-D.margin, D.margin+4, {align:"right"});
  p.setDrawColor(sc[0],sc[1],sc[2]); p.setLineWidth(0.4); p.line(D.margin, D.margin+7, D.pageW-D.margin, D.margin+7);
  p.setTextColor(30,30,30); p.setFont("helvetica","normal"); p.setFontSize(12);
  return D.margin + 18;
}
function qFin(p, W, cw, m, y, o){
  p.setFont("helvetica","italic"); p.setFontSize(10); p.setTextColor(60,60,60);
  const fin = p.splitTextToSize(o.fin, cw);
  p.text(fin, W/2, Math.max(y+14, 266), {align:"center"}); p.setTextColor(30,30,30);
}
/* ligne de points « ........ » qui remplit une largeur donnée, comme à la main sur un formulaire papier */
function qDots(p, x, y, w){ const dw = p.getTextWidth("."); p.setFont("helvetica","normal"); p.setTextColor(60,60,60); p.text(".".repeat(Math.max(3,Math.floor(w/dw))), x, y); p.setTextColor(30,30,30); }
function qPdf(signed){ return qPdfA(signed); }

function qPdfA(signed){
  const [p, D] = qNewPdf(); const o = qData();
  const W = D.pageW, m = D.margin, cw = D.contentW;
  /* en-tête en vectoriel : le bloc texte a exactement la hauteur du logo (recadré) */
  const hy = D.y + 3, hh = 25.4, lw = hh*249/232;
  try{ p.addImage(LOGO_CROP_B64,"PNG",m,hy,lw,hh); }catch(e){}
  const hx = m + lw + 5.3;
  p.setTextColor(20,20,20); p.setFont("helvetica","bold"); p.setFontSize(18.75); p.text("PARIS-OUEST CONSTRUCTION", hx, hy+5.1);
  p.setFont("helvetica","normal"); p.setFontSize(7.5); p.setTextColor(50,50,50);
  ["ENTREPRISE GÉNÉRALE DE BÂTIMENT DEPUIS 1945","TRAVAUX NEUFS - RÉHABILITATION - MAINTENANCE","RESTAURATION DE MONUMENTS HISTORIQUES"].forEach((t,i)=>p.text(t, hx, hy+11.5+i*3.97));
  p.setFont("helvetica","bold"); p.setFontSize(7.9); p.setTextColor(20,20,20); p.text("78, Bd Saint-Marcel 75005 PARIS - Tél : 01 69 74 14 22", hx, hy+24.8);
  let y = hy + hh + 28;
  p.setFont("helvetica","bold"); p.setFontSize(22.5); p.setTextColor(206,104,58); p.text("Quitus de levée de réserves", W/2, y, {align:"center"});
  p.setTextColor(30,30,30); y += 24;
  /* bloc d'informations, dans un cadre léger */
  const infos = [["Chantier", quitus.chantier],["Date", o.dt],["Lieu", quitus.appart]];
  const refs = [o.rex?["Réf. expert", o.rex]:null, o.rdo?["Réf. DO", o.rdo]:null];
  p.setFont("helvetica","bold"); p.setFontSize(10.5);
  const lwid = ls => Math.max(...ls.map(l=>p.getTextWidth(l)));
  const colL = m + lwid(infos.map(i=>i[0])) + 1.6;
  const rl = refs.filter(Boolean); let xr = 0, colR = 0;
  if(rl.length){ p.setFont("helvetica","normal"); const vw = Math.max(...rl.map(r=>p.getTextWidth(r[1]))); p.setFont("helvetica","bold");
    const lw2 = lwid(rl.map(r=>r[0])); xr = W - m - (lw2 + 1.6 + 4 + vw); colR = xr + lw2 + 1.6; }
  infos.forEach(([l,v],i)=>{
    p.setFont("helvetica","bold"); p.setFontSize(10.5); p.text(l, m, y); p.text(":", colL, y);
    p.setFont("helvetica","normal"); p.text(String(v||""), colL+4, y);
    const r = refs[i];
    if(r){ p.setFont("helvetica","bold"); p.text(r[0], xr, y); p.text(":", colR, y); p.setFont("helvetica","normal"); p.text(r[1], colR+4, y); }
    y += 6.2;
  });
  y += 14;
  p.setFontSize(13); p.setFont("helvetica","normal");
  const intro = "Je, soussigné(e) "+(o.nom||"……………………………………")+", certifie que les réserves suivantes ont bien été levées :";
  const il = p.splitTextToSize(intro, cw); p.text(il, m, y); y += il.length*6.6 + 4;
  p.setFontSize(12);
  (o.lignes.length?o.lignes:["",""]).forEach(l=>{
    const ls = l ? p.splitTextToSize(l, cw-8) : [""];
    y = qEnsure(D, y, ls.length*6+3);
    if(!l){ p.setFontSize(12); qDots(p, m+6, y, cw-6); y += 9; return; }
    p.text("-", m+1, y); p.text(ls, m+6, y); y += ls.length*6 + 3.4;
  });
  /* bloc de fin gardé d'un seul tenant : observations, puis signature à droite */
  const nph = (quitus.photos||[]).length;
  if(nph){
    y = qEnsure(D, y+2, 10);
    p.setFont("helvetica","normal"); p.setFontSize(12); p.text("-", m+1, y);
    p.setFont("helvetica","bold"); p.text("Annexe 1 : photo"+(nph>1?"s":""), m+6, y); p.setFont("helvetica","normal");
    y += 4;
  }
  y = qEnsure(D, y+10, 80);
  p.setFont("helvetica","bold"); p.setFontSize(12); p.text("Observations éventuelles :", m, y);
  p.setFont("helvetica","normal");
  if(signed){ y += 7; const ol = p.splitTextToSize(o.ob || "SO", cw); p.text(ol, m, y); y += (ol.length-1)*6; }
  else { y += 8; qDots(p, m, y, cw); y += 8; qDots(p, m, y, cw); }
  y += 25;
  const sx = W/2 + 8;
  p.setFont("helvetica","bold"); const w1 = p.getTextWidth("Nom du signataire :"); p.text("Nom du signataire :", sx, y); p.setFont("helvetica","normal"); p.text(o.nom, sx+w1+3, y);
  y += 9; p.setFont("helvetica","bold");
  const l2 = (signed && quitus.sig) ? "Signé le :" : "Date :", w2 = p.getTextWidth(l2); p.text(l2, sx, y); p.setFont("helvetica","normal");
  p.text((signed && quitus.sig) ? o.signedTxt : o.dt, sx+w2+3, y);
  y += 11; p.setFont("helvetica","bold"); p.text("Signature :", sx, y);
  if(signed && quitus.sig) pdfFitImage(p, quitus.sig, sx+26, y-7, W-m-(sx+26), 30);
  y += 22;
  qFin(p, W, cw, m, y, o);
  qAnnexe(D, o);
  qNumeroter(D);
  return p.output("blob");
}
/* annexe 1 : 4 photos par page (2 x 2), légende facultative sous chaque photo */
function qAnnexe(D, o){
  const ph = quitus.photos||[]; if(!ph.length) return;
  const p = D.pdf, W = D.pageW, m = D.margin, cw = D.contentW, gap = 8, cellW = (cw-gap)/2, boxH = 92, rowH = boxH + 16;
  for(let s=0; s<ph.length; s+=4){
    D.newPage();
    p.setFont("helvetica","bold"); p.setFontSize(15); p.setTextColor(30,30,30); p.text("Annexe 1 : photos", m, m+7);
    p.setFont("helvetica","normal"); p.setFontSize(9); p.setTextColor(100,100,100);
    p.text("Quitus de levée de réserves - "+[quitus.chantier, quitus.appart].filter(Boolean).join(" - "), m, m+13);
    ph.slice(s, s+4).forEach((it,i)=>{
      const col = i%2, row = Math.floor(i/2), x = m + col*(cellW+gap), y = m + 24 + row*rowH;
      const k = Math.min(cellW/it.w, boxH/it.h), dw = it.w*k, dh = it.h*k, dx = x + (cellW-dw)/2, dy = y + (boxH-dh)/2;
      try{ p.addImage(it.img, "JPEG", dx, dy, dw, dh); }catch(e){}
      p.setDrawColor(200,200,200); p.setLineWidth(0.25); p.rect(dx, dy, dw, dh, "S");
      const txt = [it.typ, (it.leg||"").trim()].filter(Boolean).join(" : ");
      if(txt){ p.setFont("helvetica","normal"); p.setFontSize(9.5); p.setTextColor(40,40,40); p.text(p.splitTextToSize(txt, cellW).slice(0,2), x + cellW/2, y + boxH + 5.5, {align:"center"}); }
    });
    p.setFont("helvetica","italic"); p.setFontSize(8); p.setTextColor(110,110,110);
    p.text("Annexe 1 au quitus de levée de réserves - "+[quitus.chantier, quitus.appart].filter(Boolean).join(" - "), W/2, D.pageH-20, {align:"center"});
    p.setTextColor(30,30,30);
  }
}
/* « 1 sur 2 » en bas de chaque page dès que le quitus a plusieurs pages ; une seule page : numéro inchangé */
function qNumeroter(D){
  const p = D.pdf, N = p.getNumberOfPages(); if(N<2) return;
  for(let n=1; n<=N; n++){
    p.setPage(n); p.setFillColor(255,255,255); p.rect(D.pageW-D.margin-24, D.pageH-15.5, 24.5, 7, "F");
    p.setFont("helvetica","normal"); p.setFontSize(9); p.setTextColor(90,90,90);
    p.text(n+" sur "+N, D.pageW-D.margin, D.pageH-10.5, {align:"right"}); p.setTextColor(30,30,30);
  }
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
  const ch = [quitus.chantier, quitus.appart].filter(Boolean).join(", ");
  const objet = "Quitus de levée de réserves, " + ch;
  const corps = "Bonjour,\n\nVeuillez trouver ci-joint le quitus de levée de réserves du chantier " + ch + (quitus.mode==="signed" ? ", signé ce jour." : ".");
  try{ const file=new File([lastPdfBlob],lastPdfFilename,{type:"application/pdf"});
    if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:objet,text:corps}); return; }
  }catch(e){ if(e&&e.name==="AbortError") return; }
  dlPdf(); location.href="mailto:?subject="+encodeURIComponent(objet)+"&body="+encodeURIComponent(corps+"\n\n(Le fichier est téléchargé sur votre appareil : à joindre à ce mail.)");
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
    + '<button class="btn secondary" style="width:100%;margin-bottom:10px;" onclick="dlPdf()">⬇ Télécharger le PDF</button>'
    + '<button class="btn secondary" style="width:100%;" onclick="driveSend([{file:lastPdfFilename,blob:lastPdfBlob}],quitus.chantier)">☁ Enregistrer sur le Drive</button>'
    + '<button class="btn ghost" style="width:100%;margin-top:10px;" onclick="driveSetup()">Réglages du Drive (adresse et code)</button>'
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
      + '<button class="btn secondary" style="width:100%;margin-bottom:6px;" onclick="lienQuitus()">🔗 Envoyer un lien à faire signer</button><p class="small-note" style="margin:0 0 6px;">Pour envoyer au compagnon : il ouvre le lien sur son téléphone, le quitus arrive prérempli et il le fait signer au locataire.</p>'
      + '<div class="row-actions"><button class="btn secondary" onclick="quitus.step=\'form\';render()">← Retour</button></div></div>';
  }
  if(q.step==="sign"){
    return '<div class="card"><h2>Signature du locataire</h2><div id="pv" class="pv"></div>'
      + '<div class="field" style="margin-top:12px;"><label>Nom du signataire</label><input type="text" autocomplete="name" value="'+esc(q.nom)+'" oninput="qSet(\'nom\',this.value)"></div>'
      + '<div class="field"><label>Observations éventuelles</label><textarea rows="3" placeholder="Laisser vide s\'il n\'y en a pas" oninput="qSet(\'obs\',this.value)">'+esc(q.obs)+'</textarea></div>'
      + qPhotosHtml()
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
