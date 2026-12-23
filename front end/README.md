# Motora — Gestion de location de véhicules

## Lancer le projet

Double-cliquez sur **Lancer Motora.cmd** à la racine du projet. Gardez la fenêtre du serveur ouverte et connectez-vous à [Motora](http://127.0.0.1:5050/) avec le compte choisi dans la fenêtre de configuration. Fermez le serveur avec Ctrl+C. Le serveur écoute uniquement sur cet ordinateur.

Utilisez Python 3.12 ou 3.13 avec tkinter et MySQL 8.4 local (port 3306). Seul **Lancer Motora Demo.cmd** charge les exemples, sur une base vide. Consultez le [guide de prise en main](../START-HERE.md).

Le compte Motora est un compte administrateur local unique. Après 30 minutes sans requête de données, reconnectez-vous. Pour changer les accès, arrêtez le serveur et lancez depuis le dossier du projet dans PowerShell

```powershell
python "back end/lancer.py" --configurer
```

La configuration locale est protégée par Windows DPAPI dans %LOCALAPPDATA%\MotoraV2. Le mot de passe du site est haché avec scrypt. Les identifiants MySQL restent hors du projet. Gardez le projet en local. Pour une utilisation partagée, prévoyez des comptes nominatifs, HTTPS, des sauvegardes et un utilisateur SQL dédié à privilèges limités.

## Parcours de présentation

1. Testez un mot de passe incorrect puis connectez-vous. Basculez entre les modes clair et sombre.
2. Sur le tableau de bord, consultez le planning, les retours et les alertes. Changez la période du graphique des paiements.
3. Ouvrez Véhicules, renseignez deux dates et sélectionnez une voiture libre. Comparez sa fiche avec le tarif du modèle.
4. Créez un contrat, validez l’état de départ, puis ouvrez l’état de retour. Dépassez le forfait kilométrique pour voir la pénalité. Un kilométrage inférieur au dernier relevé est refusé.
5. Imprimez ou enregistrez en PDF la facture, marquez-la payée puis actualisez la page. Les changements sont enregistrés dans MySQL.
6. Ouvrez Maintenance, terminez une vidange avec une nouvelle échéance et vérifiez la mise à jour du véhicule. Les alertes se ferment quand l’échéance sort du seuil.

## Règles et organisation

- Le tarif appliqué est conservé sur chaque contrat. La durée prévue et le retard sont arrondis séparément par tranche de 24 heures entamée. Le forfait de kilomètres porte sur l’ensemble du contrat.
- Les états de départ et de retour, les pénalités et les factures ont leurs propres tables. Clôture, retour, frais, mise à jour du véhicule et facture sont validés dans une transaction.
- Les seuils de maintenance sont fixés à 500 km pour la vidange et 15 jours pour la visite. Le chargement des données détecte aussi les visites devenues proches sans modification du véhicule.
- Les encaissements utilisent la date de règlement, les facturations la date d’émission. Le règlement est enregistré localement sans transaction bancaire.
- Les coordonnées, plaques, tarifs et contrats de départ sont fictifs. Les photos sont des illustrations générées. Les dates des exemples sont relatives au jour de la première insertion, puis restent stables.
- Dans **database**, le lanceur applique la création du schéma, puis 03_vues_alertes.sql (3 vues et 5 déclencheurs), puis éventuellement 02_insert.sql.
- Dans **back end**, app.py gère les sessions, les routes et les transactions. metier.py contient les contrôles, calculs et correspondances avec les colonnes. config.py et configurer.py gèrent les accès. installer.py et lancer.py préparent le démarrage.
- Dans **front end**, session.js et connexion.js gèrent la connexion et le thème. data.js reçoit les données, app.js construit les vues, forms.js pilote les formulaires et insights.js les statistiques et le parc.
- Le navigateur mémorise seulement le thème et, sur demande, l’identifiant. Les anciennes données de démonstration de la version hors ligne ne sont pas importées.
