"""MCT Motora — planche Merise, opérations et conditions d'émission.
Régénération : pip install reportlab pymupdf ; python MCT.py
Source : version avec pièces d’identité, RG01–RG30 et metier.py.
"""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import pymupdf as fitz, math
import reportlab

HERE=Path(__file__).resolve().parent
W,H=1684,1191
BLUE='#173450'; INK='#172331'; GREY='#64748b'; EDGE='#c7d4df'
GREEN='#18704b'; RED='#b02c37'
for n,f,d in [('R','DejaVuSans.ttf','Vera.ttf'),('B','DejaVuSans-Bold.ttf','VeraBd.ttf')]:
    paths=[Path('/usr/share/fonts/truetype/dejavu')/f,Path('C:/Windows/Fonts')/f,HERE/f,Path(reportlab.__file__).parent/'fonts'/d]
    pdfmetrics.registerFont(TTFont(n,str(next(p for p in paths if p.exists()))))
c=canvas.Canvas(str(HERE/'MCT.pdf'),pagesize=(W,H),pageCompression=1)
c.setTitle('Motora - MCT classique Merise')
def col(h):return HexColor(h)
def rect(x,y,w,h,fill='#ffffff',stroke=EDGE):
    c.setLineWidth(1.4);c.setFillColor(col(fill));c.setStrokeColor(col(stroke));c.rect(x,H-y-h,w,h,fill=1,stroke=1)
def line(points,color=BLUE,arrow=False):
    c.setStrokeColor(col(color));c.setFillColor(col(color));c.setLineWidth(1.7)
    p=c.beginPath(); p.moveTo(points[0][0],H-points[0][1])
    for x,y in points[1:]:p.lineTo(x,H-y)
    c.drawPath(p)
    if arrow:
        a,b=points[-2],points[-1]; ang=math.atan2(b[1]-a[1],b[0]-a[0]); p=c.beginPath();p.moveTo(b[0],H-b[1])
        for off in [-.50,.50]:p.lineTo(b[0]-10*math.cos(ang+off),H-b[1]+10*math.sin(ang+off))
        p.close(); c.drawPath(p,stroke=0,fill=1)
def text(x,y,s,size=16,font='R',fill=INK,align='center'):
    c.setFont(font,size);c.setFillColor(col(fill))
    getattr(c,'drawCentredString' if align=='center' else 'drawString' if align=='left' else 'drawRightString')(x,H-y,s)
def multiline(x,y,w,h,s,size=15,font='R',fill=INK):
    rows=s.split('\n')
    for row in rows:assert pdfmetrics.stringWidth(row,font,size)<=w-12, (row,w,size)
    for i,row in enumerate(rows):text(x+w/2,y+h/2+(i-(len(rows)-1)/2)*(size+3)+size*.34,row,size,font,fill)
def ellipse(cx,cy,s,kind='input',w=216,h=47):
    fill,stroke,fg={'input':('#e7f0f8','#7393ac',BLUE),'ok':('#e7f4eb','#6eaa88',GREEN),'bad':('#fdf0f0','#d48d91',RED),'neutral':('#edf1f4','#a5b3c0',GREY)}[kind]
    x=cx-w/2;y=cy-h/2
    c.setFillColor(col(fill));c.setStrokeColor(col(stroke));c.setLineWidth(1.5)
    c.ellipse(x,H-y-h,x+w,H-y,fill=1,stroke=1)
    multiline(x,y,w,h,s,15,'B' if kind!='input' else 'R',fg)
    return (cx,y+h)
def op(x,y,title,actions,rule,positive,negative,conditions=('Conforme','Sinon'),neg_type='bad'):
    # Rectangle Merise : titre + actions ininterrompues + règles d'émission.
    w=488; ox=x+16; half=w/2; center=x+260; l=ox+half/2; r=ox+3*half/2
    rect(ox,y,w,95)
    rect(ox,y,w,26,BLUE,BLUE)
    multiline(ox,y,w,26,title,17,'B','#ffffff')
    multiline(ox,y+27,w,33,actions,14,'R',INK)
    text(center,y+69,rule,11,'R',GREY)
    rect(ox,y+73,half,22,'#e7f4eb',EDGE);rect(ox+half,y+73,half,22,'#fdf0f0' if neg_type=='bad' else '#edf1f4',EDGE)
    multiline(ox,y+73,half,22,conditions[0],13.5,'B',GREEN)
    multiline(ox+half,y+73,half,22,conditions[1],13.5,'B',RED if neg_type=='bad' else GREY)
    for px,label,kind in [(l,positive,'ok'),(r,negative,neg_type)]:
        cy=y+127
        line([(px,y+95),(px,cy-23.5)],GREEN if kind=='ok' else RED if kind=='bad' else GREY,True)
        ellipse(px,cy,label,kind)
    return (l,y+150.5)
def single(x,y,label):
    p=ellipse(x+260,y-44,label,w=285,h=47)
    line([p,(x+260,y)],arrow=True)
def sync(x,y,prior,external,gate='ET',pair=None):
    # Both event flows meet at an explicit synchronization gate.
    left=x+138;right=x+382; middle=x+260; sy=y-16
    if pair:
        prior=ellipse(left,y-54,pair,w=216,h=45)
    p=ellipse(right,y-54,external,w=216,h=45)
    line([prior,(prior[0],sy),(middle-20,sy)],arrow=True)
    line([p,(p[0],sy),(middle+20,sy)],arrow=True)
    rect(middle-20,y-27,40,22,'#ffffff',BLUE)
    text(middle,y-12,gate,12,'B',BLUE)
    line([(middle,y-5),(middle,y)],arrow=True)
# Page structure
rect(0,0,W,H,'#ffffff','#ffffff')
text(40,43,'Motora',26,'B',INK,'left')
text(W-40,43,'MERISE  /  MODÈLE CONCEPTUEL DES TRAITEMENTS',15,'B',GREY,'right')
line([(40,59),(W-40,59)],EDGE)
text(40,92,'MCT - Cycle de location, entretien et opérations complémentaires',27,'B',INK,'left')
x1,x2,x3=40,582,1124
for x,title in [(x1,'Location et facturation'),(x2,'Maintenance du véhicule'),(x3,'Traitements complémentaires')]:
    rect(x,109,520,37,BLUE,BLUE);multiline(x,109,520,37,title,19,'B','#ffffff')
for xx in (571,1113):line([(xx,109),(xx,1100)],EDGE)
ys=[220,456,692,928]
# Main rental chain: emitted event becomes next input.
single(x1,ys[0],'Demande de location\nou modification')
p=op(x1,ys[0],'O2 - Planifier la location','Vérifier dates (dès aujourd’hui) et permis.\nVérifier disponibilité ; enregistrer le contrat.','RG06–11 · RG24 · RG27–30','Contrat planifié','Demande refusée')
sync(x1,ys[1],p,'Demande de départ')
p=op(x1,ys[1],'O3 - Enregistrer le départ','Vérifier jour de départ, créneau et permis.\nVérifier disponibilité ; enregistrer le constat.','RG08–12 · RG24 · RG30','Contrat en cours','Départ refusé')
sync(x1,ys[2],p,'Véhicule restitué')
p=op(x1,ys[2],'O4 - Clôturer et facturer','Enregistrer le retour, les dommages et le km.\nCalculer pénalités et facture ; signaler conflits.','RG12–16 · RG22 · RG30','Facture émise\n(non payée)','Retour à corriger',('Constat valide','Sinon'))
sync(x1,ys[3],p,'Règlement intégral\nconfirmé')
op(x1,ys[3],'O5 - Enregistrer le paiement','Enregistrer la date du règlement unique.','RG17 · RG23','Facture payée','Paiement refusé')
# Maintenance chain
single(x2,ys[0],'Demande d’intervention\nou modification')
p=op(x2,ys[0],'O7 - Planifier la maintenance','Vérifier les dates (dès aujourd’hui) et le type.\nVérifier le créneau ; enregistrer l’intervention.','RG05 · RG07–08 · RG18 · RG25','Intervention\nplanifiée','Demande refusée')
sync(x2,ys[1],p,'Demande de\ndémarrage')
p=op(x2,ys[1],'O8 - Démarrer la maintenance','Vérifier le créneau et l’état du véhicule.\nEnregistrer la date réelle de début.','RG08 · RG18','Intervention\nen cours','Démarrage refusé')
sync(x2,ys[2],p,'Fin d’intervention\nconstatée')
op(x2,ys[2],'O9 - Terminer la maintenance','Valider fin, km, coût ; renouveler l’échéance.\nSi réparation, enregistrer la remise en état.','RG18 · RG24–25 · RG30','Intervention terminée\nVéhicule actualisé','Clôture à corriger')
# Compact model reading notes inside unused area, not an invented dataflow.
rect(x2+16,902,488,154,'#f4f7fa',EDGE)
text(x2+34,929,'Lecture du schéma',17,'B',BLUE,'left')
for i,s in enumerate(['Un ovale représente un événement ou un résultat.','Un rectangle contient les actions et les émissions.','ET : les deux événements doivent être réunis.','OU : un événement suffit.','Les branches « Sinon » n’enchaînent pas le cycle.']):
    text(x2+34,953+i*21,s,13.5,'R',INK,'left')
# Complementary flows are independent requests; no forced passage through search.
single(x3,ys[0],'Demande de disponibilité')
op(x3,ys[0],'O1 - Rechercher les véhicules','Vérifier dates (dès aujourd’hui) et blocages.\nRetourner la liste des véhicules libres.','RG05 · RG07–08 · RG24 · RG30','Liste (même vide)','Période invalide',('Période valide','Sinon'))
single(x3,ys[1],'Demande d’annulation')
op(x3,ys[1],'O6 - Annuler une opération','Vérifier que le contrat ou l’entretien\nest planifié ; conserver son historique.','RG11 · RG18','Opération annulée','Annulation refusée')
single(x3,ys[2],'Demande de gestion\nd’une fiche')
op(x3,ys[2],'O11 - Gérer les fiches','Vérifier pièce, permis, véhicule et dates.\nCréer, modifier ou supprimer la fiche.','RG01–05 · RG09 · RG27–29','Fiche actualisée\nou supprimée','Demande refusée')
sync(x3,ys[3],None,'Contrôle périodique',gate='OU',pair='Véhicule créé\nou modifié')
op(x3,ys[3],'O10 - Actualiser les alertes','Vérifier vidange et visite technique.\nOuvrir ou résoudre les alertes.','RG19–21 · RG24','Alerte ouverte\nou résolue','Alertes inchangées',('Évolution','Sans évolution'),'neutral')
line([(40,1106),(W-40,1106)],EDGE)
text(40,1131,'Les résultats valides alimentent le traitement suivant par les flèches. Les demandes de recherche, d’annulation et de gestion des fiches sont indépendantes.',15,'R',GREY,'left')
text(40,1157,'Un retour tardif réel reste enregistré. Un dommage au retour bloque une nouvelle location jusqu’à une réparation avec remise en état confirmée.',15,'R',GREY,'left')
text(40,1180,'RG02. Une même pièce ne peut identifier deux clients. Deux pièces de types différents peuvent porter le même numéro.',12.5,'R',GREY,'left')
c.showPage(); c.save()
with fitz.open(HERE/'MCT.pdf') as doc:
    doc[0].get_pixmap(matrix=fitz.Matrix(1.7,1.7),alpha=False).save(HERE/'MCT.png')
