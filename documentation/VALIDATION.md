# Validation de Motora v2

## Vérifications exécutées pendant la révision

| Vérification | Résultat |
|---|---|
| `python -m unittest discover -s tests -v` | 32 tests réussis : 27 métier et 5 lecteur de scripts SQL. |
| `node tests/test_frontend.js` | Assertions JavaScript réussies : disponibilité, chevauchement, retard non résolu, entretien, agrégation monétaire et contrôles de permis/noms. |
| `python -m compileall` | Fichiers Python compilables avec Python 3.12.16 (contrôle de syntaxe, pas d'installation des dépendances). |
| `node --check` | Les 6 fichiers JS passent le contrôle de syntaxe (Node 24). |
| Scripts SQL | Trois scripts découpés sans instruction incomplète; 9 tables, 3 vues, 8 triggers détectés. Ne constitue pas une exécution MySQL. |
| Documentation | 9 entités, 86 colonnes physiques; dictionnaire et diagrammes régénérés; MCD, MLD et MPD régénérés depuis le schéma actuel. |
| Ressources | Les fichiers locaux référencés par les pages HTML et CSS existent. |

Les tests métier simulent le curseur SQL pour les écritures. phonenumbers 9.0.46 a été installé et testé (validité des numéros et pays). Les tests couvrent la limite de 20 lettres, l’indicatif, les longueurs nationales, les dates limites et le 29 février. Ils vérifient notamment le total 600 MAD, les retards, une réservation contiguë, le chevauchement interdit, une fin de maintenance, la protection du permis, la date de règlement et la conservation d'une annulation.

## Tests non exécutés

- **Serveur MySQL réel** : aucun processus ou binaire MySQL utilisable, et aucun serveur MySQL actif dans l'environnement de validation actuel. Le script `tests/integration_mysql.py` est fourni pour vérifier la création des tables, les vues/triggers, données de démo, unicité des alertes, verrou concurrent, rollback, facture et règlement. Il crée une base temporaire distincte et la supprime après le test. Ne pas prétendre que ces tests sont déjà passés.
- **Navigateur** : le test `tests/smoke_frontend.py` a été tenté, mais Chromium est absent (l'exécutable attendu par le wrapper n'existe pas). Le parcours navigateur demeure non validé, y compris sur mobile.
- **Installation Windows** : à effectuer sur un PC Windows disposant de Python, tkinter et MySQL. Les versions de dépendances ont été fixées; leur téléchargement et installation n'ont pas été testés dans cet environnement.

## Critères avant la soutenance

1. Exécuter le test MySQL et corriger toute anomalie avant utilisation de données réelles.
2. Sur une nouvelle extraction, lancer la version démo, puis redémarrer sans perte ni duplication des données.
3. Vérifier le parcours création → départ → retour → facture → règlement, puis recharger le navigateur.
4. Démontrer au moins un chevauchement refusé, un retour tardif, une alerte d'entretien et sa résolution.
5. Vérifier les deux thèmes, la navigation et l'affichage des factures en desktop/mobile.
6. Vérifier la sauvegarde/restauration sur une base distincte si le projet doit conserver des données.
