'use strict';
const $ = (q,el=document)=>el.querySelector(q);
const $$ = (q,el=document)=>Array.from(el.querySelectorAll(q));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage=$('#stage'), slides=$$('.slide'), panel=$('#panel'), content=$('#panel-content');
const pad=n=>String(n).padStart(2,'0');
const fmt=n=>n.toLocaleString('fr-FR');
const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const flat=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[_’'-]/g,' ');
const art={
 right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',
 close:'M6 6l12 12M6 18 18 6',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 notes:'M5 3h14v13l-5 5H5ZM14 21v-5h5M9 8h6M9 12h6',
 reset:'M4 11a8 8 0 1 1 2 7M4 5v6h6',
 search:'M16 16l5 5M3 10.5a7.5 7.5 0 1 1 15 0 7.5 7.5 0 0 1-15 0Z',
 zoom:'M16 16l5 5M3 10.5a7.5 7.5 0 1 1 15 0 7.5 7.5 0 0 1-15 0ZM7.5 10.5h6m-3-3v6'
};
for(const i of $$('[data-icon]'))i.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+art[i.dataset.icon]+'"/></svg>';
const notes=[
 'Notre sujet est le deuxième projet du module Merise et bases de données. Dans une agence, on doit savoir quelle voiture peut sortir et combien le client doit payer à son retour. Nous allons suivre ces deux décisions depuis le modèle de données jusqu’à l’application.',
 'Un client demande une voiture pour vendredi. L’agent vérifie le planning et l’entretien, puis consulte le dossier du client. Il doit aussi pouvoir justifier les frais après le retour. Les captures présentent l’interface de référence fournie avec Motora.',
 'Les véhicules 01 et 09 viennent du jeu de démonstration. Ils partagent le modèle 1 et le même tarif catalogue. Si le premier part à l’atelier, le second peut rester disponible. C’est pourquoi un contrat référence un véhicule précis.',
 'Dans cette simulation, mercredi à 9 h représente aujourd’hui. Lundi et mardi sont passés : impossible de sélectionner mardi, même si le retour serait futur. Sélectionnez mercredi puis vendredi et comparez « Même jour » (9 h–18 h) et « 48 h ». Le vendredi à 9 h, la Clio peut repartir si son retour a bien eu lieu. |RG07 exige que le jour de début soit au moins aujourd’hui, que la fin soit strictement après le début et que la fin soit future. Le planning réel propose 9 h–18 h ou un créneau libre et ajuste l’heure de départ aujourd’hui. Les formulaires et le serveur refusent les dates passées. Les triggers de contrat protègent aussi les locations planifiées. L’intervalle [début, fin[ permet des périodes contiguës. Les anciens contrats restent visibles. La recherche et la maintenance suivent la même borne de début. Le parc permet le tri par marque, tarif journalier ou nombre de locations effectives.',
 'RG02 distingue le type et le numéro de pièce. RG07 autorise un début dès aujourd’hui et exige une fin strictement postérieure, encore à venir lors de la planification. |Pour RG09 : obtention ≤ aujourd’hui ; expiration > obtention ; obtention + 2 années calendaires ≤ aujourd’hui dès l’inscription ou la modification, puis ≤ jour de début ; expiration ≥ jour de fin (inclus). Le 29 février est ramené au 28 si nécessaire. RG27/28 : lettres Unicode uniquement, téléphone E.164 (+ et 15 chiffres maximum) et numéro national validé par phonenumbers. Les anciennes fiches invalides doivent être régularisées avant réservation ou départ. Les retours et annulations restent possibles. |RG30 : le véhicule endommagé est indisponible jusqu’à la clôture d’une réparation avec remise en état confirmée. Si la date de visite manque, l’agent doit la vérifier. Le programme ne bloque pas la location pour ce seul motif. Une première fiche véhicule ne peut avoir une prochaine visite passée. Une visite renseignée ne peut précéder la mise en circulation.',
 'Exemple fictif. Une CIN portant le numéro 00123-A existe dans la base. Le passeport de même numéro est accepté car le type diffère. Choisissez CIN / CNIE pour montrer le refus, puis Carte d’identité internationale pour montrer le troisième choix. |Dans Motora, le choix du type active le champ du numéro. La simulation ne crée aucune fiche. Une contrainte UNIQUE dans MySQL protège aussi les écritures concurrentes. La facture garde le nom et la pièce enregistrés à son émission.',
 'Recherchez « type_piece » puis « numero_piece » dans CLIENT. Le numéro est un texte de 1 à 30 caractères. Les 88 champs comprennent la colonne générée des alertes. |Le script 05_pieces_identite.sql renomme cin en numero_piece et affecte CIN_CNIE aux anciennes lignes. Les 9 tables et leurs cardinalités restent identiques.',
 'Le MCT modélise le quoi, indépendamment de la technologie. Présentez O2 puis O3 : le résultat Contrat planifié est relié directement à la synchronisation ET. Le résultat Contrat en cours alimente ensuite O4. ET signifie que les événements requis doivent être réunis : le contrat existe dans le bon statut et la demande ou le fait réel arrive. Les ovales représentent les événements et résultats ; les rectangles rassemblent les actions et les règles d’émission. |Ouvrez le MCT complet : O1 recherche, O6 annulation conservée en historique, O7 à O9 entretien, O10 réconciliation des alertes et O11 gestion des données de référence. Un dommage au retour exige une réparation confirmée avant une nouvelle location. Les contrôles suivent les règles et le code.',
 'Les rectangles sont des entités et les ovales des associations. Lisez les nombres près de chaque entité comme un minimum et un maximum. Un client peut souscrire plusieurs contrats ou aucun. Chaque contrat dépend d’un seul client. |Le contrat ne possède pas encore de facture au départ. À la clôture, la facture est obligatoire. Le MCD complet contient les attributs métier et exclut les clés étrangères.',
 'Chaque entité devient une relation. Du côté 1,1, le contrat reçoit les identifiants du client et du véhicule. La facture reçoit la clé du contrat avec une contrainte d’unicité. |Les clés étrangères du schéma abrégé sont reliées à leur clé primaire. Ouvrez le MLD complet pour retrouver les neuf relations et tous leurs attributs logiques.',
 'Le CHECK du CONTRAT impose date_fin_prevue > date_debut_prevue. La comparaison avec CURDATE() est dans les deux triggers motora_contrat_insert et motora_contrat_guard : une ligne PLANIFIE ne peut commencer avant le jour courant. La règle s’applique à INSERT et UPDATE, sans bloquer l’enregistrement d’un retour historique. Les contrôles de permis et de cohérence client restent en place. |Dans ETAT_DES_LIEUX, le couple contrat et type est unique. Dans ALERTE, la valeur générée vaut 1 pour une alerte ouverte et NULL après résolution. Les clés étrangères utilisent RESTRICT. Le correctif RG07 ne crée ni table ni attribut ni déclencheur supplémentaire.',
 'Faites varier le compteur de 24 490 à 24 500 km. Une alerte apparaît à 500 km du seuil. À 25 000 km, une nouvelle location est bloquée. Passez à la visite technique et comparez 16 et 15 jours. Un retour prévu après l’échéance bloque la réservation. |Deux déclencheurs d’alerte réagissent aux écritures dans VEHICULE. Les six autres contrôlent le véhicule, la facture, le client et le contrat. L’agent planifie, démarre puis termine l’entretien avec un coût et un compteur. Pour la vidange ou la visite, il indique la prochaine échéance.',
 'L’opérateur utilise un compte Motora distinct du compte MySQL. Scrypt protège le mot de passe du site. La configuration MySQL est chiffrée via Windows DPAPI. Les requêtes POST vérifient notamment le format JSON, l’origine et l’en-tête X-Motora. La session est obligatoire pour les API métier. Le navigateur ne se connecte jamais directement à MySQL. |Dans metier.py, record() transmet les valeurs séparément via les paramètres %s. TABLE et COLUMNS déterminent les noms SQL : aucune donnée utilisateur ne devient une instruction. Les requêtes paramétrées et les noms SQL contrôlés réduisent le risque d’injection. Il reste à tester sur une vraie instance MySQL ; aucune garantie absolue de sécurité. |Le lanceur crée .venv et installe les dépendances de requirements.txt. Pas de fichier .env requis : DPAPI conserve la configuration hors du dépôt. Utiliser un compte MySQL dédié, sans privilèges d’administration en fonctionnement courant. Lancer Motora Demo charge le jeu fictif sur une base vide ; Lancer Motora démarre sans ce peuplement. La mise à jour des triggers nécessite Mise-a-jour-Motora.cmd avec le compte d’installation.',
 'Le regroupement distingue les technologies du fonctionnement local des outils de conception et de test. Le fichier TOOLS.md identifie les six technologies principales. requirements.txt ajoute Flask, Waitress, mysql-connector-python et phonenumbers. Python 3.12 ou 3.13 avec Tkinter et MySQL Server 8.4 sont l’environnement cible ; Workbench et Playwright/Chromium sont complémentaires, pas des dépendances de démarrage. |Merise structure les modèles, Graphviz permet les diagrammes de données et Git/GitHub versionnent le projet.',
 'Il s’agit d’un exemple chiffré. Le contrat peut passer de planifié à annulé, ou de planifié à en cours puis clôturé. Au retour, la différence entre les deux compteurs donne 550 km. Un dépassement de 50 km est donc facturable. |Si le retour révèle un dommage intérieur ou extérieur, l’agent doit clôturer une réparation et confirmer la remise en état avant toute nouvelle location.',
 'Les 48 heures prévues donnent deux jours facturés, même si le client revient plus tôt. Le contrat autorise 500 km. Les 50 km en plus coûtent 100 MAD à 2 MAD par kilomètre. Trois heures de retard entament une tranche de 24 heures à 100 MAD. |Faites passer le retard de 24 à 25 h. Le nombre de tranches passe de une à deux. Le bouton de réinitialisation rétablit le cas de 600 MAD testé dans test_metier.py.',
 'Les pénalités sont écrites seulement si un dépassement existe. Cliquez sur « Simuler un échec ». Si l’écriture de la facture échoue, le retour et les pénalités de cette tentative sont annulés et le contrat reste en cours. On évite une clôture incomplète. |Le verrou ordonne les écritures et le jeton de version protège contre les formulaires obsolètes. Cette animation illustre le mécanisme sans écrire dans la base.',
 'La vue motora_factures additionne la location et les deux pénalités. Les montants et l’identité affichée restent figés lors de l’émission. Le règlement est intégral et unique. Il enregistre une date, sans déclencher d’opération bancaire. |Les trois vues peuvent être consultées en cliquant sur leur nom. Le tableau de bord affiche aussi les retours et les alertes.',
 'Le script 02_insert.sql contient 18 contrats clôturés, 7 en cours et 4 planifiés. Les 18 retours donnent lieu à 18 factures de démonstration. |Les 68 tests Python et les cinq suites JavaScript ont réussi. Sur une base MySQL isolée, trois documents de types distincts ont pu partager le même numéro. Une deuxième pièce de même type et de même numéro a été refusée. Le changement de pièce après émission a laissé la facture intacte. Ces volumes décrivent le jeu initial, avant les saisies de l’agence.',
 'Le modèle distingue la voiture physique du modèle commercial. Le planning évite les conflits, les relevés justifient les frais et le suivi de maintenance conditionne la prochaine location. |Pour les questions, ouvrez le sommaire ou les annexes. Parmi les évolutions possibles figurent des comptes nominatifs, des droits par rôle et une gestion multiagence.'
];
function drawConcept(){
 const nodes=[
  [100,47,190,'Modèle'],[100,220,190,'Maintenance'],[100,393,190,'Alerte'],
  [467,220,190,'Véhicule'],[678,47,177,'Client'],[925,220,179,'Contrat'],
  [1322,47,201,'État des lieux'],[1322,220,201,'Pénalité'],[1322,393,201,'Facture']
 ];
 // Trajet, centre de l’association, libellé, cardinalités à chaque extrémité.
 const links=[
  ['M195 47H467V187',306,47,'Décliner',[221,28,'0,N'],[490,162,'1,1']],
  ['M195 220H372',284,220,'Entretenir',[214,190,'1,1'],[353,190,'0,N']],
  ['M195 393H467V253',306,393,'Signaler',[221,373,'1,1'],[490,278,'0,N']],
  ['M562 220H836',698,220,'Affecter',[592,199,'0,N'],[804,199,'1,1']],
  ['M766 47H925V187',852,47,'Souscrire',[781,16,'0,N'],[902,162,'1,1']],
  ['M981 187V47H1222',1109,47,'Constater',[1005,162,'0,2'],[1197,27,'1,1']],
  ['M1014 220H1222',1115,220,'Pénaliser',[1036,198,'0,2'],[1197,198,'1,1']],
  ['M981 253V393H1222',1109,393,'Facturer',[1005,278,'0,1'],[1197,373,'1,1']]
 ];
 const text=(x,y,s,cls='')=>'<text class="'+cls+'" x="'+x+'" y="'+y+'">'+s+'</text>';
 let paths='',verbs='';
 links.forEach(([d,x,y,s,c1,c2],i)=>{
  paths+='<path class="edge" pathLength="1" d="'+d+'" style="--delay:'+(390+i*62)+'ms"/>';
  verbs+='<g class="node" style="--delay:'+(490+i*62)+'ms"><ellipse class="link" cx="'+x+'" cy="'+y+'" rx="67" ry="28"/>'+text(x,y,s,'verb')+text(...c1,'card')+text(...c2,'card')+'</g>';
 });
 const entities=nodes.map(([x,y,w,s],i)=>'<g class="node" style="--delay:'+(275+i*50)+'ms"><rect class="'+(i===5?'accent':'entity')+'" x="'+(x-w/2)+'" y="'+(y-33)+'" width="'+w+'" height="66" rx="12"/>'+text(x,y,s)+'</g>').join('');
 $('#concept').innerHTML='<svg role="img" aria-label="Modèle conceptuel simplifié, neuf entités et huit associations" viewBox="0 0 1428 440">'+paths+entities+verbs+'</svg>';
}
function drawLogic(){
 const box=$('#logical');
 if(!box.offsetWidth)return;
 $('svg',box)?.remove();
 const keys=$$('.relation',box);
 function point(i,row,side){
  const p=keys[i],field=$$('div',p)[row];
  return [p.offsetLeft+(side?p.offsetWidth:0),p.offsetTop+field.offsetTop+field.offsetHeight/2];
 }
 const wires=[[2,1,0,0],[2,2,1,0],[3,1,2,0]].map(([a,u,b,v],i)=>{
  const [x,y]=point(a,u,false),[xx,yy]=point(b,v,true);
  const mid=(xx+x)/2;
  return '<path class="edge" stroke="#ff6569" stroke-width="3" fill="none" pathLength="1" style="--delay:'+(550+i*165)+'ms" marker-end="url(#arrow)" d="M'+x+' '+y+'H'+mid+'V'+yy+'H'+(xx+3)+'"/>';
 });
 box.insertAdjacentHTML('afterbegin','<svg width="100%" height="100%" aria-hidden="true"><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#ff6569"/></marker></defs>'+wires.join('')+'</svg>');
}
// Simulation pédagogique : mercredi 9 h = J. Chaque colonne dure 24 h.
const TODAY=2;
let selectedDay=4, duration=2;
function timeline(day){
 if(!Number.isInteger(day)||day<TODAY||day>5) return false;
 selectedDay=day;
 const schedule=$('.schedule');
 schedule.style.setProperty('--start',day);
 schedule.style.setProperty('--duration',duration);
 const days=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche','Lundi'];
 $('#dates').textContent=duration===2?days[day]+' → '+days[day+2].toLowerCase():days[day]+' (même jour)';
 $('#schedule-hours').textContent=duration===2?'9 h → 9 h · 2 jours facturés':'9 h → 18 h · 1 jour facturé';
 $$('[data-day]').forEach(b=>{
  b.disabled=Number(b.dataset.day)<TODAY;
  b.setAttribute('aria-pressed',String(Number(b.dataset.day)===day));
 });
 $$('[data-duration]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.duration)===duration)));
 const available=[];
 for(const bar of $$('.track b')){
  const overlap=day<Number(bar.style.getPropertyValue('--b')) && day+duration>Number(bar.style.getPropertyValue('--a'));
  const report=bar.parentElement.nextElementSibling;
  report.textContent=overlap?'Indisponible':'Disponible';
  report.classList.toggle('busy',overlap);
  if(!overlap)available.push(bar.parentElement.previousElementSibling.textContent);
 }
 $('#free').textContent=available.length?'Véhicule'+(available.length>1?'s disponibles':' disponible')+' sur cette période  ·  '+available.join(' et '):'Aucune voiture disponible sur toute la période.';
 return true;
}
function fillRange(range){
 range.style.setProperty('--fill-slider',100*(range.valueAsNumber-Number(range.min))/(Number(range.max)-Number(range.min))+'%');
}
function dial(){
 let ticks='';
 for(let i=0;i<=50;i++)ticks+='<path d="M300 57v'+(i%5?10:22)+'" transform="rotate('+(-120+i*4.8)+' 300 280)" stroke="'+(i%5?'#525968':'#b6bdc9')+'" stroke-width="'+(i%5?2:4)+'"/>';
 const path='M78.3 408 A256 256 0 1 1 521.7 408';
 $('#dial').innerHTML='<svg viewBox="0 0 600 440" aria-hidden="true"><g fill="none" stroke-width="19" stroke-linecap="round"><path stroke="#333947" d="'+path+'"/><path stroke="#ff5158" id="arc" d="'+path+'" pathLength="1" stroke-dasharray="1"/></g>'+ticks+'<g id="needle" style="transform-origin:300px 280px"><path d="M288 36L300 93L312 36Z" fill="#fff"/></g></svg>';
}
function oil(){
 const range=$('#oil'),km=range.valueAsNumber,left=25000-km;
 fillRange(range);
 $('#meter-unit').textContent='km avant vidange';
 $('#kmleft').textContent=fmt(left);
 $('#odometer').textContent=fmt(km)+' km';
 $('#arc').style.strokeDashoffset=left/1000;
 $('#arc').style.stroke=left>500?'#55d4ae':left>0?'#ffaf47':'#ff4c54';
 $('#needle').style.transform='rotate('+(120-left*.24)+'deg)';
 $('#oilstate').textContent=left>500?'Aucune alerte de vidange':left?'Alerte de vidange ouverte':'Vidange échue · location bloquée';
 $('#oilstate').style.color=$('#arc').style.stroke;
}
function visit(){
 const range=$('#visit'),days=range.valueAsNumber;
 fillRange(range);
 $('#kmleft').textContent=Math.abs(days);
 $('#meter-unit').textContent=days<0?'jour de dépassement':days<2?'jour avant la visite':'jours avant la visite';
 $('#visit-text').textContent=days<0?'Hier':days===0?'Aujourd’hui':'Dans '+days+' j';
 $('#arc').style.strokeDashoffset=Math.max(0,days)/30;
 $('#arc').style.stroke=days>15?'#55d4ae':days>=0?'#ffaf47':'#ff4c54';
 $('#needle').style.transform='rotate('+(120-Math.max(0,days)*8)+'deg)';
 $('#oilstate').textContent=days>15?'Aucune alerte de visite':days>=0?'Alerte de visite ouverte':'Visite expirée · location bloquée';
 $('#oilstate').style.color=$('#arc').style.stroke;
}
function switchMeter(isVisit){
 $('#oil-box').hidden=isVisit;
 $('#visit-box').hidden=!isVisit;
 $('#oil-mode').setAttribute('aria-pressed',String(!isVisit));
 $('#visit-mode').setAttribute('aria-pressed',String(isVisit));
 if(isVisit)visit();else oil();
}
$('#oil-mode').onclick=()=>switchMeter(false);
$('#visit-mode').onclick=()=>switchMeter(true);
$('#visit').oninput=visit;
function invoice(){
 const km=$('#distance').valueAsNumber,h=$('#delay').valueAsNumber;
 const extra=Math.max(0,km-500),late=Math.ceil(h/24);
 $('#distance-text').textContent=fmt(km)+' km';
 $('#delay-text').textContent=h+' h';
 $('#kmformula').textContent=extra+' km × 2 MAD';
 $('#lateformula').textContent=late+' tranche'+(late>1?'s':'')+' de 24 h × 100 MAD';
 $('#kmfee').textContent=fmt(extra*2)+' MAD';
 $('#latefee').textContent=fmt(late*100)+' MAD';
 const next=fmt(400+extra*2+late*100)+' MAD';
 if(next!==$('#sum').textContent&&!reduced.matches)$('#sum').animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:175});
 $('#sum').textContent=next;
 for(const range of $$('.bill input'))fillRange(range);
}
$('#reset-bill').onclick=()=>{ $('#distance').value=550;$('#delay').value=3;invoice() };
$('#txchange').onclick=()=>{
 const error=$('#commit').classList.toggle('error');
 $('#txchange').firstChild.nodeValue=error?'Rétablir la facture ':'Simuler un échec ';
 $('#txlabel').textContent=error?'ROLLBACK':'COMMIT';
 $('#txtext').textContent=error?'MySQL annule les écritures de cette tentative. Le contrat reste en cours.':'MySQL valide l’ensemble. Le contrat est clôturé et la facture reste à régler.';
 if(!reduced.matches)$$('.transaction div').forEach((d,i)=>d.animate([{opacity:.2,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:340,delay:90*(error?4-i:i),fill:'backwards'}));
};
for(const range of $$('.bill input'))range.oninput=invoice;
$('#oil').oninput=oil;
$$('[data-day]').forEach(b=>b.onclick=()=>timeline(Number(b.dataset.day)));
$$('[data-duration]').forEach(b=>b.onclick=()=>{duration=Number(b.dataset.duration);timeline(selectedDay);});
drawConcept();dial();oil();timeline(4);invoice();
// Navigation et transitions
let current=-1,seq=0,panelCleanup=()=>{};
const portrait=matchMedia('(max-aspect-ratio:1/1)');
function resize(){
 stage.style.setProperty('--fit',Math.min(innerWidth/1600,innerHeight/900));
 if(slides[current]?.querySelector('#logical'))drawLogic();
}
window.addEventListener('resize',resize);
resize();
slides.forEach((s,i)=>{
 s.setAttribute('role','group');s.setAttribute('aria-roledescription','diapositive');
 s.setAttribute('aria-label',(i+1)+' sur '+slides.length+' · '+s.dataset.title);
 $('#rail').insertAdjacentHTML('beforeend','<button data-go="'+(i+1)+'" title="'+pad(i+1)+' · '+s.dataset.title+'" aria-label="'+s.dataset.title+'"></button>');
 for(const selector of ['.lines article','.rows li','.journey article','.explain p','.sample tbody tr','.views button','.relation','.transaction>div','.stats>div']){
  $$(selector,s).forEach((el,n)=>el.style.setProperty('--delay',(350+n*93)+'ms'));
 }
 $$('h2',s).forEach(el=>el.style.setProperty('--delay','245ms'));
 $$('.hero-copy p,.sub,.split>div>p,.shot',s).forEach(el=>el.style.setProperty('--delay','415ms'));
 $$('.hero-copy button,.outro,.aside,.phone',s).forEach(el=>el.style.setProperty('--delay','610ms'));
});
function go(index,initial=false){
 if(index<0||index>=slides.length||!Number.isInteger(index))return;
 if(panel.open)panel.close();
 if(current===index)return;
 const ticket=++seq;
 const from=slides[current],to=slides[index],dir=index>current?1:-1;
 const animate=!initial&&!reduced.matches&&!portrait.matches;
 if(document.activeElement.closest('.slide'))document.activeElement.blur();
 for(const el of slides){
  el.classList.remove('leaving','active');el.inert=true;
  for(const ani of el.getAnimations())ani.cancel();
 }
 if(from&&animate){
  from.classList.add('leaving');
  from.animate([{transform:'translateX(0)'},{transform:'translateX('+(-75*dir)+'px)',filter:'brightness(.65)'}],{duration:590,fill:'forwards'});
 }
 to.classList.add('active');to.inert=false;to.scrollTop=0;
 if(animate){
  const start=dir===1?'polygon(-27% 0,-1% 0,-27% 100%,-53% 100%)':'polygon(126% 0,152% 0,126% 100%,100% 100%)';
  const end='polygon(-3% 0,132% 0,106% 100%,-29% 100%)';
  to.animate([{clipPath:start},{clipPath:end}],{duration:630,easing:'cubic-bezier(.63,.02,.15,1)',fill:'backwards'});
  $$('.wipe div').forEach((stripe,i)=>{
   stripe.getAnimations().forEach(a=>a.cancel());
   const frames=[{left:'-50%',opacity:0},{left:'-28%',offset:.1,opacity:1},{left:'122%',offset:.92,opacity:1},{left:'127%',opacity:0}];
   stripe.animate(frames,{duration:585,delay:i*41,direction:dir>0?'normal':'reverse',easing:'cubic-bezier(.58,.09,.23,.97)'});
  });
  setTimeout(()=>{if(ticket===seq){from.classList.remove('leaving');from.getAnimations().forEach(a=>a.cancel())}},650);
 }
 current=index;
 stage.classList.toggle('bright',to.classList.contains('light'));
 document.body.style.backgroundColor=to.classList.contains('light')?'#f8f9fb':to.classList.contains('cover')?'#070708':'#0e1016';
 $('#counter').innerHTML='<b>'+pad(index+1)+'</b> / '+slides.length;
 $('#chapter').textContent=to.dataset.chapter;
 $('#live').textContent=(index+1)+' sur '+slides.length+' · '+to.dataset.title;
 $('#prev').disabled=!index;$('#next').disabled=index===slides.length-1;
 $$('#rail button').forEach((b,n)=>{b.classList.toggle('done',n<=index);b.toggleAttribute('aria-current',n===index);if(n===index)b.setAttribute('aria-current','step')});
 if(to.querySelector('#logical'))drawLogic();
 if(to.querySelector('#needle')&&!reduced.matches){
  const opts={duration:1130,delay:285,fill:'backwards',easing:'cubic-bezier(.2,.82,.2,1)'};
  for(const el of [$('#needle'),$('#arc')])el.getAnimations().forEach(a=>a.cancel());
  $('#needle').animate([{transform:'rotate(-120deg)'},{transform:$('#needle').style.transform}],opts);
  $('#arc').animate([{strokeDashoffset:'1'},{strokeDashoffset:$('#arc').style.strokeDashoffset}],opts);
 }
 if(!initial||location.hash)history.replaceState(null,'','#'+(index+1));
}
const openHash=()=>{let n=Number(location.hash.slice(1));go(n>=1&&n<=slides.length&&Number.isInteger(n)?n-1:0,current===-1)};
window.addEventListener('hashchange',openHash);
$('#prev').onclick=()=>go(current-1);
$('#next').onclick=()=>go(current+1);
async function fullscreen(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{openPanel('Plein écran','<p>Utilisez la commande de plein écran du navigateur ou la touche F11.</p>','notes')}
}
$('#full').onclick=fullscreen;
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(panel.open){
  if(e.key==='Escape'){e.preventDefault();panel.close()}
  return;
 }
 if(e.target.matches('input,select,textarea')&&!['Escape','PageUp','PageDown'].includes(e.key))return;
 if(e.key==='Escape')document.activeElement.blur();
 if(e.key===' '&&e.target.closest('button')&&e.target.matches(':focus-visible'))return;
 const key=e.key.toLowerCase();
 if(['arrowright','pagedown',' '].includes(key))go(current+1);
 else if(['arrowleft','pageup','backspace'].includes(key))go(current-1);
 else if(key==='home')go(0);
 else if(key==='end')go(slides.length-1);
 else if(key==='f')fullscreen();
 else if(key==='s')display('plan');
 else if(key==='n')display('notes');
 else if(key==='d')display('dict');
 else if(key==='r')display('rules');
 else return;
 e.preventDefault();
});
let origin;
stage.addEventListener('touchstart',e=>{
 origin=e.target.closest('input,button,table,.calendar,select,#concept,.sample-wrap')||e.touches.length!==1?null:e.touches[0];
},{passive:true});
stage.addEventListener('touchend',e=>{
 if(!origin)return;
 const dx=e.changedTouches[0].clientX-origin.clientX,dy=e.changedTouches[0].clientY-origin.clientY;
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*2)go(current+(dx>0?-1:1));
 origin=null;
},{passive:true});
// Annexes, consultables sans serveur
function openPanel(title,html,view){
 panelCleanup();panelCleanup=()=>{};
 $('#panel-title').textContent=title;
 content.innerHTML=html;
 panel.dataset.view=view;
 if(!panel.open)panel.showModal();
 content.scrollTop=0;
 $('#close').focus({preventScroll:true});
}
panel.addEventListener('close',()=>{if(!panel.open){panelCleanup();panelCleanup=()=>{};content.replaceChildren()}});
$('#close').onclick=()=>panel.close();
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}});
const help='<div class="guide"><span>← → &nbsp; Navigation</span><span>F &nbsp; Plein écran</span><span>N &nbsp; Notes</span><span>S &nbsp; Sommaire</span><span>D &nbsp; Dictionnaire</span><span>R &nbsp; Règles</span><span>Échap &nbsp; Fermer</span></div>';
const annexes='<div class="tabrow"><button data-panel="dict">Dictionnaire</button><button data-panel="rules">Règles de gestion</button><button data-img="MCT">MCT</button><button data-img="MCD">MCD</button><button data-img="MLD">MLD</button><button data-img="MPD">MPD</button><button data-sql="CONTRAT">SQL</button><button data-panel="screens">Captures</button></div>';
function display(which){
 if(which==='plan'){
  openPanel('Sommaire','<div class="plan-grid">'+slides.map((s,i)=>'<button data-go="'+(i+1)+'" '+(i===current?'aria-current="page"':'')+'><b>'+pad(i+1)+'</b>'+s.dataset.title+'</button>').join('')+'</div>'+annexes+help,'plan');
 }else if(which==='notes'){
  openPanel(pad(current+1)+' · '+slides[current].dataset.title,notes[current].split('|').map(t=>'<p>'+esc(t)+'</p>').join('')+help,'notes');
 }else if(which==='screens'){
  openPanel('Captures de référence','<div class="plan-grid">'+Object.entries(images).slice(4).map(([name,title])=>'<button data-img="'+name+'">'+title+'</button>').join('')+'</div>'+annexes,'screens');
 }else if(which==='dict'||which==='rules')library(which);
}
function option(key,label=key){return '<option value="'+esc(key)+'">'+esc(label)+'</option>'}
function library(which){
 const dict=which==='dict';
 openPanel(dict?'Dictionnaire des données':'Règles de gestion',
  '<div class="filters"><input id="query" type="search" aria-label="Rechercher" placeholder="'+(dict?'Champ, type, contrainte…':'Code ou mot-clé…')+'">'+
  (dict?'<select aria-label="Table" id="filter">'+option('','Toutes les tables')+Object.keys(reference.tables).map(k=>option(k)).join('')+'</select>':'')+
  '<span aria-live="polite" id="count"></span></div><div class="results" tabindex="0"></div>',which);
 function render(){
  const query=flat($('#query').value).trim().split(/\s+/);
  const includes=text=>query.every(word=>flat(text).includes(word));
  let count=0,html='';
  if(dict){
   const name=$('#filter').value;
   let rows='';
   for(const [table,ref] of Object.entries(reference.tables)){
    if(name&&name!==table)continue;
    for(const row of ref.cols){
     if(!includes(table+' '+row.join(' ')))continue;
     count++;
     rows+='<tr><td><small>'+table+'</small>'+esc(row[0])+'</td>'+row.slice(1).map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>';
    }
   }
   html='<table><thead><tr><th>Table et champ</th><th>Signification</th><th>Type MySQL</th><th>Contraintes</th></tr></thead><tbody>'+rows+'</tbody></table>';
   if(name&&count){
    html+='<ul>'+reference.tables[name].rules.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul><div class="tabrow"><button data-sql="'+name+'">Voir la définition SQL</button></div>';
   }
  }else{
   const rules=reference.rules.filter(x=>includes(x.join(' ')));
   html=rules.map(([id,rule])=>'<div class="rule"><b>'+id+'</b><p>'+esc(rule)+'</p></div>').join('');
   count=rules.length;
  }
  $('.results').innerHTML=count?html:'<p>Aucun résultat. Essayez un autre mot-clé.</p>';
  $('.results').scrollTop=0;
  $('#count').textContent=count+' / '+(dict?Object.values(reference.tables).reduce((n,t)=>n+t.cols.length,0):reference.rules.length);
 }
 $('#query').oninput=render;
 if(dict)$('#filter').onchange=render;
 render();if(!portrait.matches)$('#query').focus();
}
function sql(name){
 const keys=Object.keys(reference.sql);
 const choices=['Tables','Vues','Déclencheurs'].map((g,i)=>'<optgroup label="'+g+'">'+keys.slice([0,9,12][i],[9,12,20][i]).map(k=>option(k)).join('')+'</optgroup>').join('');
 openPanel('MySQL · agence_location_v2','<div class="filters"><select id="sql-object" aria-label="Objet SQL">'+choices+'</select><span>9 tables · 3 vues · 8 déclencheurs</span></div><div class="results" tabindex="0"><pre></pre></div>','sql');
 const pick=$('#sql-object');
 pick.value=name;
 (pick.onchange=()=>{
  $('.results pre').innerHTML=esc(reference.sql[pick.value]).replace(/\b(CREATE|TRIGGER|BEGIN|END|THEN|IF|BEFORE|AFTER|ON|INSERT|UPDATE|DELETE|WHERE|FROM|VIEW|SELECT|VALUES|GROUP BY|RESTRICT|CHECK|UNIQUE|NOT NULL|PRIMARY KEY|FOREIGN KEY|TABLE|REFERENCES|AUTO_INCREMENT|AS|CASE|WHEN|ELSE|SIGNAL|SET|INTO|LEFT JOIN|JOIN)\b/g,'<b>$1</b>');
  $('.results').scrollTop=0;
 })();
}
const images={MCT:'MCT · Modèle conceptuel des traitements',MCD:'MCD · Modèle conceptuel',MLD:'MLD · Modèle logique',MPD:'MPD · Modèle physique',connexion:'Connexion',cars:'Parc automobile',dashboard:'Tableau de bord',graphs:'Indicateurs','mobile-login':'Connexion mobile',screen390:'Interface mobile'};
function viewImage(name){
 openPanel(images[name],'<div class="zoom-controls"><button id="reduce" aria-label="Réduire">−</button><span id="scale"></span><button id="grow" aria-label="Agrandir">+</button><button id="fit">Vue entière</button><button id="actual">Taille réelle</button><small>Molette ou pincement pour zoomer · Glisser pour déplacer</small></div><div class="viewer"><img alt="'+images[name]+'" draggable="false"></div>','image');
 const area=$('.viewer'),img=$('img',area),pointers=new Map();
 let z=1,fit=1,x=0,y=0;
 const clamp=(v,m)=>Math.max(-m,Math.min(m,v));
 function paint(){
  const w=img.naturalWidth*z,h=img.naturalHeight*z;
  x=clamp(x,Math.max(0,(w-area.clientWidth)/2+10));
  y=clamp(y,Math.max(0,(h-area.clientHeight)/2+10));
  img.style.width=w+'px';img.style.transform='translate('+(x-w/2)+'px,'+(y-h/2)+'px)';
  $('#scale').textContent=Math.round(z*100)+'%';
 }
 function reset(){
  if(!img.naturalWidth||!img.isConnected)return;
  z=fit=Math.min((area.clientWidth-12)/img.naturalWidth,(area.clientHeight-12)/img.naturalHeight,1.5);
  x=0;y=0;paint();
 }
 function zoom(value,cx,cy){
  const rect=area.getBoundingClientRect();
  const dx=cx===undefined?0:cx-rect.x-rect.width/2,dy=cy===undefined?0:cy-rect.y-rect.height/2;
  const prior=z;z=Math.min(5,Math.max(Math.min(fit,1),value));
  x=dx-(dx-x)*z/prior;y=dy-(dy-y)*z/prior;
  paint();
 }
 img.onload=reset;img.src='assets/'+name+'.png';
 const observer=new ResizeObserver(reset);observer.observe(area);
 panelCleanup=()=>observer.disconnect();
 $('#grow').onclick=()=>zoom(z*1.45);$('#reduce').onclick=()=>zoom(z/1.45);
 $('#fit').onclick=reset;$('#actual').onclick=()=>zoom(1);
 area.ondblclick=e=>z>fit*1.1?reset():zoom(Math.max(1,fit*2),e.clientX,e.clientY);
 area.onwheel=e=>{e.preventDefault();zoom(z*Math.exp(-e.deltaY*.002),e.clientX,e.clientY)};
 area.onpointerdown=e=>{area.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
 area.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  pointers.set(e.pointerId,e);
  if(pointers.size===1){x+=e.clientX-prev.clientX;y+=e.clientY-prev.clientY;paint()}
  else if(pointers.size===2){
   const other=Array.from(pointers.values()).find(p=>p.pointerId!==e.pointerId);
   const dist=p=>Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY);
   zoom(z*dist(e)/Math.max(1,dist(prev)),(other.clientX+e.clientX)/2,(other.clientY+e.clientY)/2);
  }
 };
 area.onlostpointercapture=area.onpointercancel=area.onpointerup=e=>pointers.delete(e.pointerId);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.go)go(Number(d.go)-1);
 else if(d.panel)display(d.panel);
 else if(d.sql)sql(d.sql);
 else if(d.img)viewImage(d.img);
});
openHash();
window.addEventListener('beforeprint',drawLogic);
window.addEventListener('afterprint',resize);
const kindSelector=$('#id-kind');
function showIdentityCheck(){
 const output=$('#id-feedback'), duplicate=kindSelector.selectedIndex===0;
 output.classList.toggle('duplicate',duplicate);
 $('strong',output).textContent=duplicate?'Doublon refusé':'Pièce acceptée';
 $('p',output).textContent=duplicate?'Une CIN / CNIE porte déjà ce numéro.':'Le numéro existe sur une CIN, mais le type de pièce est différent.';
 if(!reduced.matches)output.animate([{opacity:.4,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:240});
}
kindSelector.addEventListener('change',showIdentityCheck);
showIdentityCheck();
