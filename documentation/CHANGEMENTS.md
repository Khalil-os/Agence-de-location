# Motora v2 — modifications par rapport aux fichiers transmis

| Priorité | Source | Correction réelle |
|---|---|---|
| 1 | regles-de-gestion.md | 26 RG : périodes semi-ouvertes, permis, historique, interventions, factures et paiements, retards et alertes. |
| 2 | dictionnaire.md, MCD/MLD/MPD | Modèles actualisés avec identité/montants figés, début réel de maintenance, date de paiement; clé générée d'alerte au niveau physique uniquement. |
| 3 | Creation du database.sql | Schéma isolé, InnoDB, unicités conditionnelles, pénalité par type unique, dates conditionnelles, domaines maintenance, snapshot de facture. |
| 4 | 03_vues_alertes.sql | Parc + factures figées + suivi maintenance; triggers insertion/mise à jour d'alertes, compteur non décroissant, contrat et facture. |
| 5 | metier.py | Périodes réelles, indisponibilité si retour incertain, signalement des conflits de planning, vérification permis lors des edits, seuils critiques, clôture et calculs Decimal. |
| 6 | app.py | Verrou MySQL nommé, rollback en cas d'échec, détection de version, recherche de disponibilité serveur, GET d'état sans écriture, tâche périodique alertes, expiration absolue des sessions. |
| 7 | 02_insert.sql | Montants et pénalités dérivés des constats, dates réelles et factures figées pour les données fictives. |
| 8 | front end | Recherche dates reliée à l'API, statuts d'entretien, conflits visibles, type de maintenance contrôlé, date de règlement et encaissements corrects, image assets réparés. |
| 9 | launcher, config, installer | Venv isolé, base/config v2 distinctes, initialisation explicite, contrôle des vues et triggers, jeu de démo optionnel. |
| 10 | tests | Régressions Python/JS et scripts optionnels MySQL/navigateur. |

## Choix par rapport à la version originale

- La suppression d'une location/intervention planifiée devient une annulation historisée. Les fiches sans historique peuvent être supprimées, sous réserve des clés étrangères.
- Le statut de disponibilité n'est pas stocké. Un véhicule peut être actuellement occupé et disponible sur une période future non conflictuelle; une libération inconnue empêche la confirmation d'un nouveau créneau.
- Une maintenance échue empêche une nouvelle location, mais autorise une intervention sur le véhicule actif.
- Les montants facturés sont conservés comme instantanés historiques au lieu d'être recalculés à la réimpression. Cela introduit volontairement des valeurs historiques calculées; elles ne sont pas redondantes avec un prix courant mutable.
- Aucun changement de framework ni de style visuel majeur.
- Pas de modification de la base agence_location d'origine. Import/migration des données historiques à planifier et valider séparément (pour une facture déjà émise, ne pas inventer sa date de règlement ou son identité historique).

## Rectification clients

Ajout de la date d'obtention, validation Unicode des noms, indicatifs internationaux et validation E.164 avec phonenumbers ; 3 nouveaux triggers SQL, migration non destructive, contrôles des périodes et tests supplémentaires. MCD, MLD, MPD et dictionnaire régénérés.
