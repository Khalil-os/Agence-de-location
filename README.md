# Motora v2.3 — Agence de location de véhicules

**Projet n°2 — Systèmes d'information (Merise) et bases de données.** Version révisée de l'application originale. Interface, identité visuelle, Flask/Waitress, JavaScript et MySQL conservés. 9 entités métier, 88 colonnes physiques dont une générée, 3 vues et 8 déclencheurs.

### Pièce d’identité du client

Dans **Clients → Nouveau client**, choisissez **CIN / CNIE**, **Passeport** ou **Carte d’identité internationale**, puis saisissez le numéro (1 à 30 caractères). Les zéros initiaux sont conservés. Deux documents de types différents peuvent avoir le même numéro. Le couple `(type_piece, numero_piece)` est unique.

Pour une base existante, fermez Motora et lancez **Mise-a-jour-Motora.cmd** avec le compte MySQL d’installation. L’installateur applique `database/05_pieces_identite.sql` uniquement si nécessaire. Les anciennes CIN deviennent des pièces **CIN / CNIE** avec le même numéro. Les factures déjà émises gardent leur libellé d’origine.

## Mise à jour depuis une installation existante

1. Arrêter le serveur, sauvegarder la base et extraire le projet dans un nouveau dossier.
2. Exécuter **Mise-a-jour-Motora.cmd** une fois avec le compte MySQL d’installation. Le script met à jour les déclencheurs, ajoute les colonnes manquantes et applique `database/04_migration_demo.sql`. Il démarre ensuite Motora. Les lancements suivants utilisent **Lancer Motora.cmd**.
3. Vérifier les anciennes fiches dans **Clients**. Aucune suppression automatique. Une date inconnue pour un client réel reste à renseigner à partir du permis original.

Seules les anciennes identités de démonstration correspondant aux identifiants, noms, téléphones et adresses électroniques de référence sont normalisées automatiquement. Les permis fictifs sans date reçoivent le 01/01/2015. Les retours fictifs marqués « Propre » avec extérieur en bon état sont harmonisés en « Bon état ». Vérifier manuellement les anciens dommages en texte libre.

La règle des deux ans s’applique le jour de l’inscription, même pour une réservation future. Un permis obtenu le 24/12/2024 permet de créer la fiche dès le 24/12/2026. La date d’expiration reste indépendante. Tout dommage au retour bloque les locations jusqu’à la clôture d’une réparation avec confirmation de remise en état.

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

## Mise à jour des clients — règles de cohérence

Arrêter Motora, puis sauvegarder la base (voir plus bas). Depuis la racine du projet mis à jour, exécuter avec le compte MySQL d'installation :

    python "back end/lancer.py" --init

Le lanceur met à jour les dépendances du venv, ajoute date_obtention_permis si nécessaire et installe les déclencheurs. Aucune suppression des clients ou contrats. La date reste inconnue (NULL) sur les anciennes fiches et les anciens noms/téléphones sont conservés sans troncature ; les corriger manuellement. Les anciennes largeurs SQL sont conservées mais les triggers contrôlent les nouvelles écritures. Une fiche non conforme est signalée et ne permet ni nouvelle réservation ni départ. Replanifier ou annuler un contrat planifié incompatible avant régularisation ; un retour réel et sa facturation restent possibles. Utiliser le compte MySQL d'installation, puis reprendre le compte applicatif à privilèges limités. En cas d'échec de la migration, ne pas démarrer Motora avant correction.

Téléphone : sélection du pays/indicatif puis numéro national sans préfixe de sortie. phonenumbers valide le plan de numérotation de 245 régions ; il ne vérifie pas l'attribution réelle de la ligne. Stockage E.164 : +212612345678, 15 chiffres maximum hors signe +. Le numéro international seul est conservé, y compris pour les pays partageant un indicatif. Nom/prénom : 1 à 20 lettres Unicode sans espaces, traits d'union, apostrophes ni chiffres. Deux années de permis révolues dès la création ou la modification de la fiche ; expiration strictement après obtention ; début au moins deux années calendaires après obtention ; fin au plus tard le jour d'expiration inclus. Le 29 février + 2 ans donne le 28 février de l'année cible non bissextile. Le contrôle SQL couvre les dates, les noms, les indicatifs et la structure du numéro ; le serveur contrôle en plus le plan national.

## Configuration à privilégèges limités

Le compte d'installation MySQL et le compte du site sont distincts. Pour une utilisation régulière, ne pas conserver un compte SQL administrateur dans la configuration du site : après l'installation, créer un utilisateur SQL dédié, par exemple en exécutant dans MySQL Workbench **avec un compte administrateur** (adapter le nom d'hôte et remplacer le mot de passe fictif avant exécution) :

```sql
CREATE USER 'motora_app'@'localhost' IDENTIFIED BY 'REMPLACER_PAR_UN_SECRET_UNIQUE';
GRANT SELECT, INSERT, UPDATE, DELETE ON agence_location_v2.* TO 'motora_app'@'localhost';
```

Arrêter le serveur et exécuter `python "back end/lancer.py" --configurer` avec ce compte. La configuration est chiffrée par DPAPI dans `%LOCALAPPDATA%\MotoraV2`; le mot de passe du site est haché. Réserver les opérations `--init` et `--demo` au compte d'installation et à un serveur arrêté.

## Correctif du planning (base v2.3)

Un clic sur une journée propose un créneau du véhicule sélectionné (9 h–18 h, ou le plus grand créneau libre dans cette plage si elle est partiellement occupée). Pour aujourd'hui, l'heure de début est ajustée à l'heure courante si nécessaire ; après 18 h, la fin proposée est 23 h 59. La location de quelques heures le même jour est facturée un jour. Le véhicule sélectionné n'est pas remplacé automatiquement. Les refus (période terminée, chevauchement, permis, révision, réparation, mise en circulation) affichent une explication. Les règles de la version 2.3 restent en vigueur.

Les jours antérieurs à aujourd'hui sont grisés et désactivés dans le planning. La création et la modification d'une réservation dont le jour de début est antérieur au jour courant sont refusées dans le formulaire, par le serveur et par les déclencheurs MySQL. Aujourd'hui reste autorisé si la fin est future et les autres règles sont respectées, y compris pour une location de quelques heures. Les anciens contrats restent accessibles pour consultation et pour les transitions métier autorisées (départ, retour, annulation). La maintenance n'est pas concernée par cette nouvelle règle.

Pour appliquer ce correctif cumulatif à v2.3, arrêter Motora, sauvegarder la base, remplacer les fichiers et exécuter **Mise-a-jour-Motora.cmd** une fois avec le compte MySQL d'installation, afin de mettre à jour les déclencheurs sans supprimer les données existantes. Rafraîchir ensuite la page (Ctrl+F5). Tests : `node tests/test_frontend.js` et `node tests/test_planning_form.js`.

## États des lieux — départ et retour

Les deux formulaires exigent les mêmes listes pour l’extérieur et l’intérieur, avec validation côté serveur. Les observations servent à préciser les dommages déjà présents ou constatés au retour. Un dommage enregistré au départ est un constat initial : il ne déclenche ni facture ni immobilisation automatique. RG12 exige ces choix à chaque nouveau constat. RG30 déclenche le blocage si au moins un état au retour est différent de « Bon état », même si le dommage figurait déjà au départ. Une réparation clôturée avec confirmation positive de remise en état lève ce blocage ; les autres contrôles de disponibilité restent valables. Les constats historiques en texte libre restent consultables. Pas de migration de la base nécessaire pour le correctif. Pour tester les formulaires : `node tests/test_inspection_form.js`. Le test navigateur optionnel `python tests/smoke_inspection.py` utilise Playwright/Chromium et une API simulée.

## Parcours métier

- **Parc :** rechercher une période dans Véhicules. « Disponible du » doit être strictement antérieur à « au » (date et heure, avec au moins une minute d'écart). Les deux champs limitent réciproquement leur date, signalent une période invalide et bloquent la recherche tant qu'elle n'est pas corrigée. Une période valide le même jour reste possible. Le résultat provient désormais de l'API serveur; les locations ou maintenances qui se chevauchent, les échéances critiques et les véhicules non actifs sont exclus.
- **Contrats :** sélectionner un client valide et un véhicule, planifier, valider le départ dans la plage prévue. Le tarif et le forfait restent figés après le départ.
- **Retour :** enregistrer la date réelle et le compteur. En cas de retard, le fait réel n'est pas rejeté; les réservations affectées sont affichées comme conflits à régulariser.
- **Maintenance :** choisir un type codifié, démarrer puis terminer avec coût, compteur, échéance suivante selon le type. Les alertes se ferment lorsqu'elles ne sont plus justifiées.
- **Factures :** constater les montants et l'identité figés. Marquer payée enregistre la date réelle (ce bouton ne déclenche aucune opération bancaire). Le tableau de bord distingue facturation et encaissements.

Exemple de contrôle : location prévue de 48 h à 200 MAD/j, forfait 500 km, 550 km parcourus, retour 3 h après échéance et tarifs 100 MAD/j de retard + 2 MAD/km. Total = 400 + 100 + 100 = **600 MAD**. Ce cas est testé par `tests/test_metier.py`. Ne pas modifier artificiellement l'horloge pour l'exécuter; les exemples SQL contiennent déjà des historiques.

## Dossier Merise et implémentation

| Pièce | Contenu |
|---|---|
| [Règles de gestion](documentation/regles-de-gestion.md) | RG01–RG29, choix explicites |
| [Dictionnaire](documentation/dictionnaire.md) | Signification, types, contraintes, unité et données historiques |
| [MCD](documentation/MCD.png) · [MLD](documentation/MLD.png) · [MPD](documentation/MPD.png) | Diagrammes actualisés; sources DOT et PDF vectoriels inclus |
| [Création](database/Creation%20du%20database.sql) | 9 tables, clés, contraintes, index, InnoDB |
| [Données](database/02_insert.sql) | 8 modèles, 16 véhicules, 16 clients, 29 contrats, 18 factures fictives |
| [Vues et triggers](database/03_vues_alertes.sql) | Parc, factures, maintenance; alertes et protections SQL |
| [Changements](documentation/CHANGEMENTS.md) | Corrections et périmètre |
| [Validation](documentation/VALIDATION.md) | Tests exécutés et tests restant à effectuer |

L'ordre d'installation SQL est création → migration éventuelle par l'installateur → vues et triggers → insertion facultative. Exécuter les scripts entiers via l'installateur ou MySQL Workbench. Ne pas exécuter l'installation pendant l'utilisation de l'application.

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

Conserver la sauvegarde dans un dossier protégé, hors du dépôt. Pour contrôler une restauration, créer d'abord une base de test distincte (ex. `motora_restore_test`) puis importer le fichier dans cette base; ne pas restaurer sur une base de travail sans sauvegarde ni vérification. Vérifier les 9 tables, 3 vues, 8 triggers et les compteurs. Vérifier les clauses DEFINER et privilèges sur la machine de destination.

## Limites et choix

La v2 est destinée au projet universitaire, pas à une mise en production multi-utilisateur non supervisée. Authentification locale unique, pas de RBAC, de paiement fractionné, de signature électronique ou de journal d'audit complet. Les écritures métier passent par l'API : une modification SQL directe peut contourner certaines règles inter-tables. Pour une vraie agence, prévoir comptes nominatifs, autorisations par action, sauvegardes restaurées, accès HTTPS, traitement des données personnelles validé et tests de concurrence/charge. Les captures dans `documentation/readme` sont les captures originales de référence, et non des captures issues d'un nouveau test bout-en-bout.
