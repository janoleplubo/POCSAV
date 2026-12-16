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
  p.setFont("helvetica","bold"); p.setFontSize(10); p.setTextColor(Q_ORANGE[0],Q_ORANGE[1],Q_ORANGE[2]);
  p.text("Quitus de levée de réserves (suite)", D.margin, D.margin+4);
  p.setTextColor(90,90,90); p.setFont("helvetica","normal"); p.text(String(quitus.chantier||""), D.pageW-D.margin, D.margin+4, {align:"right"});
  p.setDrawColor(Q_ORANGE[0],Q_ORANGE[1],Q_ORANGE[2]); p.setLineWidth(0.4); p.line(D.margin, D.margin+7, D.pageW-D.margin, D.margin+7);
  p.setTextColor(30,30,30); p.setFont("helvetica","normal"); p.setFontSize(12);
  return D.margin + 18;
}
function qFin(p, W, cw, m, y, o){
  p.setFont("helvetica","italic"); p.setFontSize(10); p.setTextColor(60,60,60);
  const fin = p.splitTextToSize(o.fin, cw);
  p.text(fin, W/2, Math.max(y+14, 266), {align:"center"}); p.setTextColor(30,30,30);
}
function qPdf(signed){ return QUITUS_DESIGN==="B" ? qPdfB(signed) : qPdfA(signed); }

function qPdfA(signed){
  const [p, D] = qNewPdf(); const o = qData();
  const W = D.pageW, m = D.margin, cw = D.contentW;
  /* en-tête en vectoriel */
  const hy = D.y + 2;
  try{ p.addImage(LOGO_B64,"PNG",m-2,hy-2,32,32); }catch(e){}
  const hx = m + 36;
  p.setTextColor(20,20,20); p.setFont("helvetica","bold"); p.setFontSize(22); p.text("PARIS-OUEST CONSTRUCTION", hx, hy+9);
  p.setFont("helvetica","normal"); p.setFontSize(8.2);
  ["ENTREPRISE GÉNÉRALE DE BÂTIMENT DEPUIS 1945","TRAVAUX NEUFS  -  RÉHABILITATION  -  MAINTENANCE","RESTAURATION DE MONUMENTS HISTORIQUES"].forEach((t,i)=>p.text(t, hx, hy+15.5+i*4.4));
  p.setFont("helvetica","bold"); p.setFontSize(8.6); p.text("78, Bd Saint-Marcel 75005 PARIS  -  Tél : 01 69 74 14 22", hx, hy+29.5);
  let y = hy + 32 + 24;
  p.setFont("helvetica","bold"); p.setFontSize(20); p.setTextColor(Q_ORANGE[0],Q_ORANGE[1],Q_ORANGE[2]); p.text("Quitus de levée de réserves", W/2, y, {align:"center"});
  p.setTextColor(30,30,30); y += 18;
  /* bloc d'informations, dans un cadre léger */
  const infos = [["Chantier", quitus.chantier],["Date", o.dt],["Lieu", quitus.appart]];
  const refs = [o.rex?["Réf. expert", o.rex]:null, o.rdo?["Réf. DO", o.rdo]:null];
  p.setFont("helvetica","bold"); p.setFontSize(12);
  const lwid = ls => Math.max(...ls.map(l=>p.getTextWidth(l)));
  const colL = m + 5 + lwid(infos.map(i=>i[0])) + 1.6;
  const rl = refs.filter(Boolean); let xr = 0, colR = 0;
  if(rl.length){ p.setFont("helvetica","normal"); const vw = Math.max(...rl.map(r=>p.getTextWidth(r[1]))); p.setFont("helvetica","bold");
    const lw2 = lwid(rl.map(r=>r[0])); xr = W - m - 5 - (lw2 + 1.6 + 4 + vw); colR = xr + lw2 + 1.6; }
  const boxY = y - 7, boxH = 8*infos.length + 6;
  p.setDrawColor(200,196,190); p.setLineWidth(0.3); p.roundedRect(m, boxY, cw, boxH, 1.5, 1.5, "S");
  infos.forEach(([l,v],i)=>{
    p.setFont("helvetica","bold"); p.setFontSize(12); p.text(l, m+5, y); p.text(":", colL, y);
    p.setFont("helvetica","normal"); p.text(String(v||""), colL+4, y);
    const r = refs[i];
    if(r){ p.setFont("helvetica","bold"); p.text(r[0], xr, y); p.text(":", colR, y); p.setFont("helvetica","normal"); p.text(r[1], colR+4, y); }
    y += 8;
  });
  y += 14;
  p.setFontSize(13); p.setFont("helvetica","normal");
  const intro = "Je, soussigné(e) "+(o.nom||"……………………………………")+", certifie que les réserves suivantes ont bien été levées :";
  const il = p.splitTextToSize(intro, cw); p.text(il, m, y); y += il.length*6.6 + 4;
  p.setFontSize(12);
  (o.lignes.length?o.lignes:["",""]).forEach(l=>{
    const ls = l ? p.splitTextToSize(l, cw-8) : [""];
    y = qEnsure(D, y, ls.length*6+3);
    if(!l){ p.setDrawColor(150); p.setLineWidth(0.2); p.line(m+6,y+2,W-m,y+2); y += 9; return; }
    p.text("-", m+1, y); p.text(ls, m+6, y); y += ls.length*6 + 2.5;
  });
  /* bloc de fin gardé d'un seul tenant : observations + signature (+ phrase de fin) */
  y = qEnsure(D, y+12, 88);
  p.setFont("helvetica","bold"); p.setFontSize(12); p.text("Observations éventuelles :", m, y);
  p.setFont("helvetica","normal");
  if(signed){ y += 7; const ol = p.splitTextToSize(o.ob || "SO", cw); p.text(ol, m, y); y += (ol.length-1)*6; }
  else { p.setDrawColor(150); p.setLineWidth(0.2); y += 8; p.line(m, y, W-m, y); y += 9; p.line(m, y, W-m, y); }
  y += 20;
  p.setFont("helvetica","bold"); const w1 = p.getTextWidth("Nom du signataire :"); p.text("Nom du signataire :", m, y); p.setFont("helvetica","normal"); p.text(o.nom, m+w1+3, y);
  y += 9; p.setFont("helvetica","bold");
  const l2 = (signed && quitus.sig) ? "Signé le :" : "Date :", w2 = p.getTextWidth(l2); p.text(l2, m, y); p.setFont("helvetica","normal");
  p.text((signed && quitus.sig) ? o.signedTxt : (o.dt+"      Heure : ........"), m+w2+3, y);
  y += 11; p.setFont("helvetica","bold"); p.text("Signature :", m, y);
  if(signed && quitus.sig) pdfFitImage(p, quitus.sig, m+28, y-8, 70, 30);
  qFin(p, W, cw, m, y, o);
  return p.output("blob");
}

function qPdfB(signed){
  const [p, D] = qNewPdf(); const o = qData();
  const W = D.pageW, m = D.margin, cw = D.contentW, G = [110,110,110];
  /* bandeau orange pleine largeur */
  p.setFillColor(Q_ORANGE[0],Q_ORANGE[1],Q_ORANGE[2]); p.rect(0,0,W,40,"F");
  p.setTextColor(255,255,255); p.setFont("helvetica","bold"); p.setFontSize(9); p.text("PARIS-OUEST CONSTRUCTION", m, 13);
  p.setFont("helvetica","normal"); p.setFontSize(7.5); p.text("78, Bd Saint-Marcel 75005 PARIS  -  Tél : 01 69 74 14 22", W-m, 13, {align:"right"});
  p.setFont("helvetica","bold"); p.setFontSize(26); p.text("QUITUS", m, 28);
  const qw = p.getTextWidth("QUITUS");
  p.setFont("helvetica","normal"); p.setFontSize(13); p.text("de levée de réserves", m+qw+4, 28);
  /* cartes d'information */
  let y = 54;
  const gap = 4;
  const rowsC = [ [["CHANTIER", quitus.chantier, 2],["DATE", o.dt, 1]],
                  [["LIEU", quitus.appart, 2]].concat(o.rex?[["RÉF. EXPERT", o.rex, 1]]:[]).concat(o.rdo?[["RÉF. DO", o.rdo, 1]]:[]) ];
  rowsC.forEach((row,ri)=>{
    const tot = row.reduce((a,c)=>a+c[2],0), avail = cw - gap*(row.length-1); let x = m; const yy = y + ri*20;
    row.forEach(c=>{
      const w = avail*c[2]/tot;
      p.setFillColor(245,244,242); p.roundedRect(x, yy, w, 16, 1.5, 1.5, "F");
      p.setFillColor(Q_ORANGE[0],Q_ORANGE[1],Q_ORANGE[2]); p.rect(x, yy, 1.2, 16, "F");
      p.setTextColor(G[0],G[1],G[2]); p.setFont("helvetica","bold"); p.setFontSize(7.5); p.text(c[0], x+5, yy+5.5);
      p.setTextColor(25,25,25); p.setFontSize(11.5); p.text(p.splitTextToSize(String(c[1]||"-"), w-8)[0], x+5, yy+12);
      x += w + gap;
    });
  });
  y += rowsC.length*20 + 8;
  p.setFont("helvetica","normal"); p.setFontSize(12);
  const intro = "Je, soussigné(e) "+(o.nom||"……………………………………")+", certifie que les réserves suivantes ont bien été levées :";
  const il = p.splitTextToSize(intro, cw); p.text(il, m, y); y += il.length*6 + 6;
  /* tableau des réserves */
  const rows = o.lignes.length ? o.lignes : ["",""];
  const head = yy => { p.setFillColor(40,40,40); p.rect(m, yy, cw, 7.5, "F"); p.setTextColor(255,255,255); p.setFont("helvetica","bold"); p.setFontSize(8.5);
    p.text("N°", m+4, yy+5); p.text("RÉSERVE", m+16, yy+5); p.text("LEVÉE", W-m-4, yy+5, {align:"right"}); p.setTextColor(25,25,25); };
  head(y); y += 7.5;
  rows.forEach((l,i)=>{
    p.setFont("helvetica","normal"); p.setFontSize(11);
    const ls = l ? p.splitTextToSize(l, cw-42) : [""]; const h = Math.max(9, ls.length*5.2+4);
    if(y + h > Q_BOTTOM){ y = qEnsure(D, y, h+8); head(y); y += 7.5; p.setFont("helvetica","normal"); p.setFontSize(11); }
    if(i%2===0){ p.setFillColor(248,247,245); p.rect(m, y, cw, h, "F"); }
    p.setDrawColor(225,222,217); p.setLineWidth(0.2); p.line(m, y+h, W-m, y+h);
    p.setTextColor(G[0],G[1],G[2]); p.setFont("helvetica","bold"); p.text(String(i+1), m+4, y+6);
    p.setTextColor(25,25,25); p.setFont("helvetica","normal"); p.text(ls, m+16, y+6);
    /* case « levée » cochée */
    const cx = W-m-9, cy = y+h/2-2.2; p.setDrawColor(90,90,90); p.setLineWidth(0.3); p.rect(cx, cy, 4.4, 4.4, "S");
    if(l){ p.setDrawColor(Q_ORANGE[0],Q_ORANGE[1],Q_ORANGE[2]); p.setLineWidth(0.7); p.line(cx+0.9,cy+2.4,cx+1.9,cy+3.5); p.line(cx+1.9,cy+3.5,cx+3.7,cy+0.9); }
    y += h;
  });
  /* fin : observations à gauche, bloc signature à droite */
  y = qEnsure(D, y+10, 78);
  const bw = 88, bx = W-m-bw;
  p.setFont("helvetica","bold"); p.setFontSize(9); p.setTextColor(G[0],G[1],G[2]); p.text("OBSERVATIONS ÉVENTUELLES", m, y+4);
  p.setTextColor(25,25,25); p.setFont("helvetica","normal"); p.setFontSize(11);
  const obw = cw-bw-8;
  if(signed){ p.text(p.splitTextToSize(o.ob || "SO", obw), m, y+11); }
  else { p.setDrawColor(160); p.setLineWidth(0.2); [12,20,28,36].forEach(d=>p.line(m, y+d, m+obw, y+d)); }
  p.setDrawColor(60,60,60); p.setLineWidth(0.4); p.roundedRect(bx, y, bw, 62, 1.5, 1.5, "S");
  p.setFont("helvetica","bold"); p.setFontSize(9); p.setTextColor(G[0],G[1],G[2]);
  p.text("NOM DU SIGNATAIRE", bx+5, y+7); p.text(signed&&quitus.sig?"SIGNÉ LE":"DATE", bx+5, y+20); p.text("SIGNATURE", bx+5, y+32);
  p.setTextColor(25,25,25); p.setFontSize(11.5); p.text(o.nom, bx+5, y+13);
  p.text(signed&&quitus.sig ? o.signedTxt : (o.dt+"     Heure : ......"), bx+5, y+26);
  if(signed && quitus.sig) pdfFitImage(p, quitus.sig, bx+5, y+34, bw-10, 24);
  qFin(p, W, cw, m, y+62, o);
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
