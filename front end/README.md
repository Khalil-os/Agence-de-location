# Motora — Sujet 2

Ouvrir index.html dans Edge, Firefox ou Chrome. Aucun serveur ou téléchargement requis.
Les illustrations sont générées et indicatives. Les noms, plaques et tarifs servent à la démonstration.

## Parcours de démonstration

1. Dans Véhicules, saisir les deux dates, ouvrir une fiche disponible et créer un contrat.
2. Enregistrer le contrat puis remplir l’état de départ. La voiture passe en location.
3. Ouvrir le contrat en cours, saisir le retour et clôturer. Pour tester les deux pénalités, choisir un contrat déjà en retard et dépasser son forfait kilométrique.
4. Imprimer la facture ou simuler son paiement. Les revenus correspondent aux factures payées émises ce mois-ci.
5. Depuis Alertes, planifier une vidange ou une visite technique. Terminer l’intervention en saisissant la prochaine échéance.
6. Paramètres permet de restaurer les données de départ. Le jeu initial est daté du premier lancement.

## Intégration future

- data.js contient les exemples, l’accès à localStorage et les calculs. Remplacer le chargement et la sauvegarde par des appels à votre API. Utiliser seulement des données fictives en local.
- app.js gère la navigation, les listes, les filtres et le calendrier. forms.js gère les formulaires, les validations, les actions et l’impression.
- models et cars correspondent à MODELE et VEHICULE. mid relie le véhicule à son modèle. car et client référencent les identifiants du véhicule et du client.
- contracts regroupe CONTRAT, les deux ETAT_DES_LIEUX (departure et arrival) et l’état de paiement de FACTURE (paid). Les lignes PENALITE sont calculées dans bill(). Les alertes ouvertes sont dérivées de VEHICULE sans historique, les interventions sont dans maintenance.
- Hypothèses modifiables : durée prévue arrondie à la journée supérieure, minimum un jour. Retard par tranche de 24 h entamée. Kilomètres en plus sur le forfait global. Alertes à 500 km ou 15 jours de l’échéance.
- Pour la version connectée, contrôler côté serveur les conflits, les montants, les autorisations et la clôture en transaction. Les déclencheurs SQL et le stockage relationnel restent à implémenter. Le profil affiché est fictif.
