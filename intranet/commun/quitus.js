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
/* ===== PDF du quitus : deux présentations à comparer (QUITUS_DESIGN = "A" ou "B") ===== */
let QUITUS_DESIGN = "A";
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
  const sc = QUITUS_DESIGN==="B" ? [30,30,30] : Q_ORANGE;
  p.setFont(QUITUS_DESIGN==="B"?"times":"helvetica","bold"); p.setFontSize(10); p.setTextColor(sc[0],sc[1],sc[2]);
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
function qPdf(signed){ return QUITUS_DESIGN==="B" ? qPdfB(signed) : qPdfA(signed); }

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
  return p.output("blob");
}

function qPdfB(signed){
  /* présentation « courrier d'entreprise » : sobre, noir et blanc, comme un document fait sous Word */
  const [p, D] = qNewPdf(); const o = qData();
  const W = D.pageW, m = D.margin + 4, cw = W - 2*m, F = "times";
  const T = (txt, x, y, st, sz, al) => { p.setFont(F, st||"normal"); p.setFontSize(sz||12); p.setTextColor(0,0,0); p.text(txt, x, y, al?{align:al}:undefined); };
  try{ p.addImage(LOGO_B64,"PNG",m,D.y+1,24,24); }catch(e){}
  T("PARIS-OUEST CONSTRUCTION", W-m, D.y+8, "bold", 15, "right");
  T("Entreprise générale de bâtiment depuis 1945", W-m, D.y+14, "italic", 9.5, "right");
  T("78, Bd Saint-Marcel 75005 PARIS - Tél : 01 69 74 14 22", W-m, D.y+19, "normal", 9.5, "right");
  p.setDrawColor(0); p.setLineWidth(0.3); p.line(m, D.y+28, W-m, D.y+28);
  let y = D.y + 44;
  T("Paris, le "+o.dt, W-m, y, "normal", 12, "right"); y += 16;
  T("QUITUS DE LEVÉE DE RÉSERVES", W/2, y, "bold", 16, "center");
  p.setLineWidth(0.4); const tw = p.getTextWidth("QUITUS DE LEVÉE DE RÉSERVES"); p.line(W/2-tw/2, y+1.6, W/2+tw/2, y+1.6); y += 16;
  const lig = [["Chantier", quitus.chantier],["Lieu", quitus.appart]];
  if(o.rex) lig.push(["Réf. expert", o.rex]); if(o.rdo) lig.push(["Réf. DO", o.rdo]);
  lig.forEach(([l,v])=>{ T(l+" :", m, y, "bold", 12); T(String(v||""), m+34, y, "normal", 12); y += 7; });
  y += 8;
  const intro = "Je soussigné(e) "+(o.nom||"……………………………………")+", certifie que les réserves suivantes ont bien été levées :";
  p.setFont(F,"normal"); p.setFontSize(12); const il = p.splitTextToSize(intro, cw); T(il, m, y, "normal", 12); y += il.length*5.8 + 4;
  (o.lignes.length ? o.lignes : ["",""]).forEach((l,i)=>{
    p.setFont(F,"normal"); p.setFontSize(12);
    const ls = l ? p.splitTextToSize(l, cw-12) : [""]; y = qEnsure(D, y, ls.length*5.6+3);
    if(!l){ p.setFont(F,"normal"); const dw=p.getTextWidth("."); T(".".repeat(Math.floor((cw-8)/dw)), m+8, y, "normal", 12); y += 8; return; }
    T((i+1)+".", m+1, y, "normal", 12); T(ls, m+9, y, "normal", 12); y += ls.length*5.6 + 2.4;
  });
  y = qEnsure(D, y+8, 84);
  T("Observations éventuelles :", m, y, "bold", 12); y += 1;
  if(signed){ y += 6; const ol = p.splitTextToSize(o.ob || "SO", cw); T(ol, m, y, "normal", 12); y += (ol.length-1)*5.6; }
  else { p.setFont(F,"normal"); p.setFontSize(12); const dw=p.getTextWidth("."); [7,7].forEach(d=>{ y += d; T(".".repeat(Math.floor(cw/dw)), m, y, "normal", 12); }); }
  y += 14;
  const sx = W/2 + 6;
  if(signed && quitus.sig){ T("Fait le "+o.signedTxt, sx, y, "normal", 12); }
  else { T("Fait à ........................., le "+o.dt, sx, y, "normal", 12); }
  y += 8; T("Nom du signataire : "+o.nom, sx, y, "normal", 12);
  y += 8; T("Lu et approuvé, bon pour accord", sx, y, "italic", 11); y += 3;
  T("Signature :", sx, y+7, "bold", 12);
  if(signed && quitus.sig) pdfFitImage(p, quitus.sig, sx+26, y-1, W-m-(sx+26), 28);
  y += 30;
  p.setFont(F,"italic"); p.setFontSize(10); p.setTextColor(60,60,60);
  const fin = p.splitTextToSize(o.fin, cw); p.text(fin, W/2, Math.max(y+10, 266), {align:"center"}); p.setTextColor(0,0,0);
  return p.output("blob");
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
