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

1. **Diapositive 4** — Mercredi 9 h représente aujourd’hui. Mardi est désactivé, comme tout jour passé. Sélectionnez mercredi ou vendredi puis comparez « Même jour » (9 h–18 h, 1 jour facturé) et « 48 h ». Le cadre rouge délimite le créneau demandé. La Clio peut repartir vendredi à 9 h si le retour précédent a bien eu lieu.
2. **Diapositives 5 et 6** — Retrouvez RG07, RG09, RG27–RG30. Recherchez « date_debut_prevue », « date_obtention_permis », « telephone » puis « tarif » dans le dictionnaire.
3. **Diapositives 7 à 9** — Ouvrez les modèles complets et zoomez. Sur la diapositive 9, consultez les triggers INSERT et UPDATE actualisés qui contrôlent RG07.
4. **Diapositive 10** — Passez de 24 490 à 24 500 km pour ouvrir l’alerte, puis à 25 000 km pour bloquer la location. Comparez une visite technique dans 16 jours et dans 15 jours.
5. **Diapositive 13** — Justifiez les 600 MAD du cas de départ. Comparez 24 h et 25 h de retard et revenez à l’exemple initial.
6. **Diapositive 14** — Simulez un échec lors de la création de la facture. Les opérations de la tentative sont annulées ensemble.
7. **Diapositive 15** — Sélectionnez le nom d’une vue pour lire la requête correspondante.

## Sources et périmètre

- Sujet 2 et livrables du document *Présentation des Projets — Merise et Bases de Données*, pages 2 et 3.
- Version de référence **Motora v2.3**, [commit 3ae19c7](https://github.com/Khalil-os/Agence-de-location/commit/3ae19c7998bd008ccdac53f0c7345a4d2258ffab), dont le correctif du planning du commit 6238320. Base : **agence_location_v2**.
- Les 87 champs et les 30 règles proviennent de **documentation/dictionnaire.md** et **documentation/regles-de-gestion.md**. Le dictionnaire de la présentation précise en plus les contraintes appliquées par les triggers et le backend, notamment RG07 et RG09. Les annexes SQL reproduisent les 9 définitions de table, 3 vues et 8 déclencheurs publiés.
- Les schémas complets et les captures de référence proviennent de **documentation**. Le visuel du garage, les voitures et le logo proviennent de **front end**. Ces captures illustrent l’interface et ne représentent pas les données actuelles de l’agence.
- Les neuf tables, trois vues et huit déclencheurs proviennent des scripts **Creation du database.sql** et **03_vues_alertes.sql**. Les cas de démonstration s’appuient sur **02_insert.sql**, **back end/metier.py**, **back end/app.py** et les tests du dépôt.
- Les 62 tests unitaires Python ont réussi le 24 décembre sur des sources identiques à celles publiées. Les suites **tests/test_frontend.js** et **tests/test_planning_form.js** sont vérifiées sur le commit de référence. Les tests d’intégration sur un serveur MySQL réel restent à exécuter.
- La présentation est une copie autonome à la date de sa création. Si le schéma change, il faudra aussi mettre à jour les annexes de **data.js** et les schémas de **assets**.

## Mise à jour du 25 décembre 2026

La présentation conserve ses 17 diapositives, les illustrations et l'intégralité des annexes. Changements par rapport à la présentation du commit 016e7e4 :

- RG07 : refus des dates antérieures à aujourd'hui (formulaire, backend et triggers INSERT/UPDATE), même si la fin est future. Consultation des contrats historiques maintenue.
- Planning : simulation de location le même jour ou 48 h, jour courant explicite et journées passées désactivées.
- RG09, RG27–RG30 : détails du permis, identité, téléphone E.164, anciennes fiches à régulariser, dommages au retour et réparation confirmée.
- Dictionnaire et SQL : actualisation des contrôles sur les dates sans modifier les 9 tables, les 87 colonnes, les 3 vues, les 8 triggers ou les cardinalités.
- Architecture : séparation données/requête SQL, noms SQL en liste blanche, sessions, Scrypt, DPAPI, privilèges MySQL limités recommandés et explication du lanceur.
- Validation : 62 tests Python sur les mêmes sources, deux suites JavaScript, et limites des tests MySQL réels.

Cette mise à jour concerne uniquement le dossier `presentation/`. Elle ne modifie pas le code métier, le schéma SQL ni les données de l'agence. Pour l'intégrer au dépôt, remplacer le dossier `presentation/` par celui contenu dans l'archive. Vérifier le diff avant de committer.
