# Motora · Soutenance Merise

Ouvrez **index.html** dans un navigateur récent, puis appuyez sur **F** pour projeter les 17 diapositives en plein écran. Gardez les fichiers et le dossier **assets** ensemble. Le diaporama fonctionne hors ligne. Les simulations restent dans le navigateur et ne modifient aucune donnée de l’agence.

## Pendant la présentation

| Commande | Action |
| --- | --- |
| ← et → ou Page précédente et Page suivante | Changer de diapositive |
| Début et Fin | Aller à la première ou à la dernière diapositive |
| F | Activer ou quitter le plein écran |
| S | Ouvrir le sommaire et les annexes |
| N | Lire les notes orales de la diapositive affichée |
| D | Rechercher un champ dans le dictionnaire |
| R | Rechercher une règle de gestion |
| Échap | Fermer le panneau ouvert |

Les notes s’affichent sur le même écran que les diapositives. Pour une présentation publique, consultez-les pendant la répétition. Sur téléphone, balayez l’écran horizontalement pour avancer ou reculer. En mode portrait, faites défiler les longues diapositives verticalement. Sur ordinateur, chaque segment de la barre du bas mène directement à une diapositive.

## Démonstrations à essayer

1. **Diapositive 4** — Choisissez mercredi, puis vendredi. La Clio peut repartir vendredi à 9 h si la location précédente s’est bien terminée. Le cadre rouge délimite les 48 h demandées.
2. **Diapositives 5 et 6** — Retrouvez la règle RG09 puis recherchez « tarif » pour comparer prix catalogue et prix du contrat. Filtrez par table pour voir les contraintes communes et la définition SQL.
3. **Diapositives 7 à 9** — Ouvrez chacun des modèles complets. Utilisez la molette, les boutons de zoom ou deux doigts. Déplacez le schéma en le faisant glisser.
4. **Diapositive 10** — Passez de 24 490 à 24 500 km pour ouvrir l’alerte, puis à 25 000 km pour bloquer la location. Comparez une visite technique dans 16 jours et dans 15 jours.
5. **Diapositive 13** — Justifiez les 600 MAD du cas de départ. Comparez 24 h et 25 h de retard et revenez à l’exemple initial.
6. **Diapositive 14** — Simulez un échec lors de la création de la facture. Les opérations de la tentative sont annulées ensemble.
7. **Diapositive 15** — Sélectionnez le nom d’une vue pour lire la requête correspondante.

## Sources et périmètre

- Sujet 2 et livrables du document *Présentation des Projets — Merise et Bases de Données*, pages 2 et 3.
- Version de référence du dépôt **Motora v2.3**. La base configurée est **agence_location_v2**.
- Les 87 champs et les 30 règles proviennent de **documentation/dictionnaire.md** et **documentation/regles-de-gestion.md**. Les colonnes et types ont été comparés au script de création.
- Les schémas complets et les captures de référence proviennent de **documentation**. Le visuel du garage, les voitures et le logo proviennent de **front end**. Ces captures illustrent l’interface et ne représentent pas les données actuelles de l’agence.
- Les neuf tables, trois vues et huit déclencheurs proviennent des scripts **Creation du database.sql** et **03_vues_alertes.sql**. Les cas de démonstration s’appuient sur **02_insert.sql**, **back end/metier.py**, **back end/app.py** et les tests du dépôt.
- Les tests mentionnés en diapositive 16 sont ceux de la suite unitaire Python en mode UTF-8 et de **tests/test_frontend.js**. Ils ne couvrent pas une installation complète de MySQL.
- La présentation est une copie autonome à la date de sa création. Si le schéma change, il faudra aussi mettre à jour les annexes de **data.js** et les schémas de **assets**.
