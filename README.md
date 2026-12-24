# Motora v2.2 — Agence de location de véhicules

**Projet n°2 — Systèmes d'information (Merise) et bases de données.** Version révisée de l'application originale. Interface, identité visuelle, Flask/Waitress, JavaScript et MySQL conservés. 9 entités métier, 87 colonnes physiques dont une générée, 3 vues et 5 déclencheurs.

[Start here — setup, first rental and code walkthrough](START-HERE.md)

## Passage de la version 2.1 à la version 2.2

1. Arrêter le serveur Motora et sauvegarder la base MySQL. Extraire le ZIP dans un nouveau dossier.
2. Utiliser le compte MySQL d’installation avec les droits ALTER, CREATE, TRIGGER et de gestion des vues. Au besoin, lancer `python "back end/lancer.py" --configurer` pour changer de compte.
3. Ouvrir **Mise-a-jour-Motora.cmd** une fois. Le lanceur ajoute les colonnes manquantes, actualise les vues et les déclencheurs, puis démarre le serveur sans charger de données de démonstration. Pour les prochains démarrages, utiliser **Lancer Motora.cmd**.
4. Dans **Clients → Modifier**, compléter la date réelle d’obtention du permis des anciens clients. Les anciennes fiches sans date restent consultables. Les retours restent possibles. Vérifier les anciens dommages manuellement, car les anciens commentaires libres ne sont pas reclassés automatiquement.

## Location et remise en état

Le client peut louer dès le deuxième anniversaire de son permis au début prévu, avec une validité couvrant la fin prévue. Par exemple, un permis obtenu le 24/12/2024 permet de louer à partir du 24/12/2026. Pour le 29 février, le seuil retenu est le 28 février deux ans après.

Au retour, sélectionner les deux états. Deux mentions **Bon état** permettent la remise à disposition sous réserve des autres contrôles. Tout autre choix clôture et facture normalement le contrat mais immobilise la voiture. Préciser les dommages dans **Observations**.

Dans **Alertes**, ouvrir **Réparation** puis planifier, démarrer et terminer l’intervention. Répondre **Oui** à la question « Véhicule remis en bon état ? » uniquement après contrôle. **Non** conserve le blocage. Une vidange ou une annulation ne lève pas le blocage. Si une réservation existante gêne la réparation, la réaffecter ou la replanifier.

## Démarrage sous Windows

Préparer **Python 3.12 ou 3.13 avec tkinter** et un **serveur MySQL 8.4 local** (port 3306 conseillé). Cette version a été adaptée pour cet environnement; une installation complète sur Windows/MySQL doit encore être validée.

1. Extraire l'archive entière dans un dossier de travail (ne pas lancer directement depuis le ZIP).
2. Pour la présentation académique, double-cliquer sur **Lancer Motora Demo.cmd**. Pour démarrer sans données fictives, choisir **Lancer Motora.cmd**.
3. Le lanceur crée un environnement virtuel `.venv` propre au projet et installe les dépendances déclarées. Une connexion Internet est nécessaire au premier lancement.
4. Au premier lancement, entrer les accès MySQL d'un compte disposant des droits d'installation (création de la base, tables, index, vues, triggers), puis choisir le compte local Motora et un autre mot de passe.
5. L'application est accessible sur <http://127.0.0.1:5050/>. Garder la console ouverte; Ctrl+C arrête le serveur.

**Important :** la version crée `agence_location_v2` et sa propre configuration Windows protégée par DPAPI. La base historique `agence_location` et l'ancien fichier de configuration sont conservés sans modification. Il n'y a pas de migration automatique des données réelles. Les données de démo sont fictives et ajoutées uniquement sur une base vide.

Si l'installation a été interrompue, corriger les identifiants/droits, arrêter le serveur puis relancer explicitement :

```powershell
python "back end/lancer.py" --configurer
python "back end/lancer.py" --init
# ou, pour charger les exemples sur une base vide :
python "back end/lancer.py" --demo
```

Si le port 5050 est occupé par l'ancienne version, arrêter son serveur d'abord. Les fichiers image sont présents dans les formats attendus.

## Configuration à privilégèges limités

Le compte d'installation MySQL et le compte du site sont distincts. Pour une utilisation régulière, ne pas conserver un compte SQL administrateur dans la configuration du site : après l'installation, créer un utilisateur SQL dédié, par exemple en exécutant dans MySQL Workbench **avec un compte administrateur** (adapter le nom d'hôte et remplacer le mot de passe fictif avant exécution) :

```sql
CREATE USER 'motora_app'@'localhost' IDENTIFIED BY 'REMPLACER_PAR_UN_SECRET_UNIQUE';
GRANT SELECT, INSERT, UPDATE, DELETE ON agence_location_v2.* TO 'motora_app'@'localhost';
```

Arrêter le serveur et exécuter `python "back end/lancer.py" --configurer` avec ce compte. La configuration est chiffrée par DPAPI dans `%LOCALAPPDATA%\MotoraV2`; le mot de passe du site est haché. Réserver les opérations `--init` et `--demo` au compte d'installation et à un serveur arrêté.

## Correctifs de la version 2.1

- Le compteur est verrouillé dans la fiche véhicule pendant une location ou une maintenance en cours. Utilisez le formulaire de retour ou de fin d’intervention pour saisir le relevé réel.
- Une location ou une maintenance doit commencer au plus tôt le jour de la mise en circulation. La modification de cette date respecte les opérations enregistrées.
- Après la fin prévue, une opération encore planifiée ne peut plus démarrer. Elle figure dans **Alertes** après actualisation et ne bloque plus le véhicule. Utilisez **Modifier** pour la replanifier ou **Annuler** pour conserver la trace. Une opération déjà en cours reste bloquante jusqu’au retour ou à la fin réelle.
- Renseignez les échéances à la création du véhicule. Ensuite, seule la clôture d’une vidange ou d’une visite technique modifie l’échéance correspondante dans l’application.
- La recherche utilise les valeurs des fiches, y compris les noms et adresses contenant un caractère &.
- Le schéma MySQL reste inchangé. Les corrections s’appliquent aux nouvelles saisies. Elles ne recalculent aucune facture existante.

## Parcours métier

- **Parc :** rechercher une période dans Véhicules. Le résultat provient désormais de l'API serveur; les locations ou maintenances qui se chevauchent, les échéances critiques et les véhicules non actifs sont exclus.
- **Contrats :** sélectionner un client valide et un véhicule, planifier, valider le départ dans la plage prévue. Le tarif et le forfait restent figés après le départ.
- **Retour :** enregistrer la date réelle et le compteur. En cas de retard, le fait réel n'est pas rejeté; les réservations affectées sont affichées comme conflits à régulariser.
- **Maintenance :** choisir un type codifié, démarrer puis terminer avec coût, compteur, échéance suivante selon le type. Les alertes se ferment lorsqu'elles ne sont plus justifiées.
- **Factures :** constater les montants et l'identité figés. Marquer payée enregistre la date réelle (ce bouton ne déclenche aucune opération bancaire). Le tableau de bord distingue facturation et encaissements.

Exemple de contrôle : location prévue de 48 h à 200 MAD/j, forfait 500 km, 550 km parcourus, retour 3 h après échéance et tarifs 100 MAD/j de retard + 2 MAD/km. Total = 400 + 100 + 100 = **600 MAD**. Ce cas est testé par `tests/test_metier.py`. Ne pas modifier artificiellement l'horloge pour l'exécuter; les exemples SQL contiennent déjà des historiques.

## Dossier Merise et implémentation

| Pièce | Contenu |
|---|---|
| [Règles de gestion](documentation/regles-de-gestion.md) | RG01–RG26, choix explicites |
| [Dictionnaire](documentation/dictionnaire.md) | Signification, types, contraintes, unité et données historiques |
| [MCD](documentation/MCD.png) · [MLD](documentation/MLD.png) · [MPD](documentation/MPD.png) | Diagrammes actualisés; sources DOT et PDF vectoriels inclus |
| [Création](database/Creation%20du%20database.sql) | 9 tables, clés, contraintes, index, InnoDB |
| [Données](database/02_insert.sql) | 8 modèles, 16 véhicules, 16 clients, 29 contrats, 18 factures fictives |
| [Vues et triggers](database/03_vues_alertes.sql) | Parc, factures, maintenance; alertes et protections SQL |
| [Changements](documentation/CHANGEMENTS.md) | Corrections et périmètre |
| [Validation](documentation/VALIDATION.md) | Tests exécutés et tests restant à effectuer |

L'ordre d'installation SQL est création → vues et triggers → insertion facultative. Exécuter les scripts entiers via l'installateur ou MySQL Workbench. Ne pas exécuter l'installation pendant l'utilisation de l'application.

## Architecture

```text
Navigateur HTML/CSS/JS
     │ HTTP/JSON, session
     ▼
Flask / Waitress (app.py)
     │ verrou MySQL + transaction
     ▼
Services métier (metier.py)
     │ SQL paramétré
     ▼
MySQL agence_location_v2
```

`GET /api/state` : lecture de l'état. `GET /api/availability?start=...&finish=...` : véhicules disponibles. `POST /api/change` : commandes CRUD et transitions contrôlées. `GET /health` : identification locale du service. Une tâche de fond réconcilie les alertes chaque minute; les triggers traitent les modifications des véhicules. L'application est volontairement locale à compte unique.

## Tests

Depuis la racine du dossier :

```powershell
python -m unittest discover -s tests -v
node tests/test_frontend.js
```

Pour vérifier avec un vrai serveur MySQL (crée puis supprime **uniquement une base de test unique**; nécessite un compte d'installation) :

```powershell
& ".\.venv\Scripts\python.exe" tests/integration_mysql.py --run --user root
```

Le script optionnel `tests/smoke_frontend.py` nécessite Playwright et Chromium; il simule l'API pour tester les écrans. L'intégration MySQL et ce test navigateur restent à exécuter sur un environnement disposant de ces programmes.

## Sauvegarder et restaurer

Arrêter Motora. Utiliser `mysqldump` avec le compte de sauvegarde; la commande demande le mot de passe sans l'inscrire dans le script :

```powershell
cmd /c "mysqldump -u root -p --single-transaction --triggers --no-tablespaces agence_location_v2 > motora_v2_backup.sql"
```

Conserver la sauvegarde dans un dossier protégé, hors du dépôt. Pour contrôler une restauration, créer d'abord une base de test distincte (ex. `motora_restore_test`) puis importer le fichier dans cette base; ne pas restaurer sur une base de travail sans sauvegarde ni vérification. Vérifier les 9 tables, 3 vues, 5 triggers et les compteurs. Vérifier les clauses DEFINER et privilèges sur la machine de destination.

## Limites et choix

La v2 est destinée au projet universitaire, pas à une mise en production multi-utilisateur non supervisée. Authentification locale unique, pas de RBAC, de paiement fractionné, de signature électronique ou de journal d'audit complet. Les écritures métier passent par l'API : une modification SQL directe peut contourner certaines règles inter-tables. Pour une vraie agence, prévoir comptes nominatifs, autorisations par action, sauvegardes restaurées, accès HTTPS, traitement des données personnelles validé et tests de concurrence/charge. Les captures dans `documentation/readme` sont les captures originales de référence, et non des captures issues d'un nouveau test bout-en-bout.
