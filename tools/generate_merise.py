from pathlib import Path
import re, html, subprocess
root=Path(__file__).resolve().parents[1]
sql=(root/'database'/'Creation du database.sql').read_text()
tables={}
constraints={}
for name, body in re.findall(r'CREATE TABLE IF NOT EXISTS (\w+) \(\n(.*?)\n\) ENGINE=',sql,re.S):
    cols=[]
    for line in body.splitlines():
        line=line.strip().rstrip(',')
        m=re.match(r"(\w+)\s+(INT|TINYINT(?: UNSIGNED)?|VARCHAR\(\d+\)|DECIMAL\(\d+,\d+\)|DATETIME|DATE|TEXT|ENUM\([^)]*\))(?=\s|$)(.*)",line)
        if m: cols.append(m.groups())
    tables[name]=cols
    constraints[name]=body
meanings={
'id_modele':'Identifiant du modèle (ou référence au modèle)','marque':'Constructeur du modèle','nom_modele':'Désignation commerciale','categorie':'Catégorie commerciale','carburant':'Énergie utilisée','transmission':'Type de boîte','nombre_places':'Capacité en personnes','tarif_journalier':'Prix catalogue par 24 h, MAD',
'id_client':'Identifiant du client (ou référence au client)','nom':'Nom de famille (1 à 20 lettres)','prenom':'Prénom (1 à 20 lettres)','type_piece':'Type de pièce d’identité','numero_piece':'Numéro de pièce (sensible)','telephone':'Numéro international E.164 (+ et 15 chiffres au maximum)','email':'Adresse électronique','adresse':'Adresse du client','numero_permis':'Identifiant du permis (sensible)','date_obtention_permis':'Date de délivrance initiale (non future)','reparation_requise':'Remise en état exigée avant nouvelle location','date_expiration_permis':'Dernier jour de validité',
'id_vehicule':'Identifiant du véhicule (ou référence au véhicule)','immatriculation':'Plaque unique','kilometrage_actuel':'Dernier compteur mémorisé, km','date_mise_circulation':'Date de première circulation','couleur':'Couleur physique','etat_administratif':'Activation, suspension ou retrait','km_prochaine_vidange':'Seuil kilométrique de vidange, km','date_prochaine_visite':'Échéance de la visite technique',
'id_contrat':'Identifiant du contrat (ou référence au contrat)','date_creation':'Horodatage de création','date_debut_prevue':'Début réservé inclus','date_fin_prevue':'Fin prévue exclue','tarif_journalier_applique':'Tarif contractuel par jour, MAD','kilometrage_autorise':'Forfait sur la totalité du contrat, km','tarif_km_supplementaire':'Prix par km excédentaire, MAD','tarif_penalite_retard':'Prix par tranche de 24 h de retard, MAD','statut':'État du cycle de vie (domaine propre à la table)',
'id_maintenance':'Identifiant de l’intervention','type_maintenance':'Code stable du type d’intervention','date_debut':'Début planifié inclus','date_debut_reelle':'Instant effectif de démarrage','date_fin_reelle':'Instant effectif de clôture','kilometrage_intervention':'Compteur relevé à la fin, km','cout':'Coût réel de l’intervention, MAD','description':'Détail métier ou justification',
'id_alerte':'Identifiant de l’alerte','type_alerte':'Nature de l’échéance suivie','message':'Texte informatif','date_resolution':'Date de résolution','alerte_ouverte':'Clé technique dérivée: 1 ouverte, NULL résolue; exclue du MCD',
'id_etat':'Identifiant du constat','type_etat':'Départ ou retour','date_heure':'Instant du constat','kilometrage':'Compteur relevé, km','niveau_carburant':'Niveau de carburant, %','etat_exterieur':'Description de la carrosserie','etat_interieur':'Description de l’habitacle','observations':'Informations complémentaires',
'id_penalite':'Identifiant de la pénalité','type_penalite':'Retard ou kilométrage','quantite':'Jours de retard ou km dépassés','montant_unitaire':'Tarif applicable, MAD par unité',
'id_facture':'Identifiant de la facture','numero_facture':'Référence unique du document','date_emission':'Instant d’émission','statut_paiement':'Non payée ou payée','date_paiement':'Instant de règlement intégral','nom_client_facture':'Identité et pièce figées sur la facture (sensible)','vehicule_facture':'Modèle et plaque figés','jours_factures':'Nombre de jours facturés à l’émission','jours_retard':'Nombre de jours de retard figés','km_supplementaires':'Kilomètres supplémentaires figés','montant_location':'Montant location figé, MAD','montant_retard':'Montant retard figé, MAD','montant_km':'Montant km supplémentaires figé, MAD'
}
relations=[('modele','vehicule','Décliner','0,N','1,1','id_modele'),('client','contrat','Souscrire','0,N','1,1','id_client'),('vehicule','contrat','Affecter','0,N','1,1','id_vehicule'),('vehicule','maintenance','Entretenir','0,N','1,1','id_vehicule'),('vehicule','alerte','Signaler','0,N','1,1','id_vehicule'),('contrat','etat_des_lieux','Constater','0,2','1,1','id_contrat'),('contrat','penalite','Pénaliser','0,2','1,1','id_contrat'),('contrat','facture','Facturer','0,1','1,1','id_contrat')]
fk={(b,k) for a,b,_,_,_,k in relations}
dictionary=['# Dictionnaire des données — Motora v2','', 'Types physiques MySQL, signification métier et contraintes de colonnes. Les références portent la notation FK; les identifiants, PK. Les valeurs historiques de FACTURE sont des instantanés intentionnels. Le total est calculé par la vue, et la disponibilité ne constitue pas un attribut stocké.', '']
for t,cols in tables.items():
    dictionary += [f'## {t.upper()}', '', '| Donnée | Signification | Type SQL | Contraintes |','|---|---|---|---|']
    for n,ty,c in cols:
        kind='FK · ' if (t,n) in fk else ''
        dictionary.append(f'| `{n}` | {meanings[n]} | `{ty}` | {kind}{c.strip() or "Facultatif"} |')
    dictionary.append('')
    for a,b,verb,lo,hi,k in relations:
        if b==t: dictionary.append(f'- FK `{k}` → `{a}.{k}`, ON DELETE RESTRICT / ON UPDATE RESTRICT.')
    if t=='client': dictionary+=['- UNIQUE (type_piece, numero_piece). Le numéro est obligatoire et conserve ses zéros initiaux.','- Nom/prénom : 1 à 20 lettres Unicode, sans chiffres, espaces ni ponctuation. Téléphone international E.164 ; indicatif et plan national contrôlés par le serveur.','- Obtention <= date du jour ; expiration > obtention. Migration v2 : obtention peut rester NULL sur une fiche historique non régularisée, sans autoriser nouvelle location.']
    if t=='contrat': dictionary+=['- Fin prévue strictement supérieure au début; index de disponibilité sur véhicule et dates.']
    if t=='etat_des_lieux': dictionary+=['- UNIQUE (id_contrat, type_etat).']
    if t=='penalite': dictionary+=['- UNIQUE (id_contrat, type_penalite).']
    if t=='maintenance': dictionary+=['- Fin prévue > début prévu; début réel >= début prévu; fin réelle >= début réel. CHECK conditionnel selon le statut (RG18). Index sur véhicule et période.']
    if t=='alerte':dictionary+=['- UNIQUE (id_vehicule, type_alerte, alerte_ouverte); résolution obligatoire et chronologique pour une alerte résolue. Index véhicule/statut.']
    if t=='facture':dictionary+=['- Unicité du contrat et du numéro; date de paiement obligatoire au statut PAYEE, nulle sinon; date de paiement >= émission. Index des dates.']
    dictionary.append('')
dictionary+=['## Données non stockées','- Disponibilité sur une période : calcul selon RG05, RG07, RG08, RG24.','- Total facture = montant_location + montant_retard + montant_km.','- Planning menacé et seuils restants : projections calculées.']
(root/'documentation'/'dictionnaire.md').write_text('\n'.join(dictionary)+'\n')
def H(v):return html.escape(v)
def label(t,cols,mode):
    rows=[f'<TR><TD BGCOLOR="#173450" ALIGN="CENTER"><FONT COLOR="white"><B>{t.upper()}</B></FONT></TD></TR>']
    for n,ty,c in cols:
        if (mode=='MCD' and ((t,n) in fk or n=='alerte_ouverte')) or (mode=='MLD' and n=='alerte_ouverte'):continue
        key='PK' if 'PRIMARY KEY' in c else 'FK' if (t,n) in fk else ''
        if mode=='MCD': text=f'{n}'+(' [identifiant]' if key=='PK' else '')
        elif mode=='MLD': text=f'{n}'+(f' [{key}]' if key else '')
        else:
            t_short=ty if not ty.startswith('ENUM') else 'ENUM'
            qualifiers=' · '.join(q for q,cq in [('PK','PRIMARY KEY'),('FK',''),('NN','NOT NULL'),('UQ','UNIQUE'),('CK','CHECK'),('GEN','GENERATED')] if (key=='FK' if q=='FK' else cq in c))
            text=f'{n} : {t_short}'+(' · '+qualifiers if qualifiers else '')
        rows.append(f'<TR><TD ALIGN="LEFT"><FONT POINT-SIZE="11">{H(text)}</FONT></TD></TR>')
    return '<TABLE BORDER="1" CELLBORDER="0" COLOR="#97a8b6" CELLSPACING="0" CELLPADDING="5">'+''.join(rows)+'</TABLE>'
for mode in ('MCD','MLD','MPD'):
    title={'MCD':'Modèle conceptuel des données — Motora v2','MLD':'Modèle logique des données — Motora v2','MPD':'Modèle physique des données — Motora v2 (MySQL)'}[mode]
    legend={'MCD':'Cardinalités min,max · Les clés étrangères sont exclues.','MLD':'PK : clé primaire ; FK : clé étrangère. Unicités composées : voir dictionnaire.','MPD':'PK / FK / NN : NOT NULL / UQ : UNIQUE / CK : CHECK / GEN : générée. Domaines ENUM, contraintes de table et index : dictionnaire et DDL.'}[mode]
    lines=['digraph G {',f'graph [rankdir=LR, bgcolor="white", pad="0.3", nodesep="0.38", ranksep="1.0", labelloc=t, labeljust=l, fontname="DejaVu Sans", fontsize=16, label="{title}\\n{legend}"];','node [shape=plain fontname="DejaVu Sans"];','edge [fontname="DejaVu Sans" fontsize=11 color="#41566b" fontcolor="#173450"];']
    for t,cols in tables.items():lines.append(f'{t} [label=<{label(t,cols,mode)}>];')
    for i,(a,b,v,lo,hi,k) in enumerate(relations):
        if mode=='MCD':
            lines.append(f'a{i} [shape=ellipse style=filled fillcolor="#e8f1f8" color="#597b96" label="{v}" fontsize=11];')
            lines.append(f'{a} -> a{i} [dir=none taillabel="{lo}" labeldistance=1.7]; a{i} -> {b} [dir=none headlabel="{hi}" labeldistance=1.7];')
        else:lines.append(f'{a} -> {b} [label="{k}" arrowhead=vee];')
    lines.append('}')
    dest=root/'documentation'/f'{mode}.dot';dest.write_text('\n'.join(lines))
    subprocess.run(['dot','-Tpng','-Gdpi=130',str(dest),'-o',str(dest.with_suffix('.png'))],check=True)
    subprocess.run(['dot','-Tpdf',str(dest),'-o',str(dest.with_suffix('.pdf'))],check=True)
print('Tables', len(tables), 'colonnes',sum(map(len,tables.values())))
