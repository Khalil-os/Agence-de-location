# Dictionnaire des données — Motora v2

Types physiques MySQL, signification métier et contraintes de colonnes. Les références portent la notation FK; les identifiants, PK. Les valeurs historiques de FACTURE sont des instantanés intentionnels. Le total est calculé par la vue, et la disponibilité ne constitue pas un attribut stocké.

## MODELE

| Donnée | Signification | Type SQL | Contraintes |
|---|---|---|---|
| `id_modele` | Identifiant du modèle (ou référence au modèle) | `INT` | PRIMARY KEY AUTO_INCREMENT |
| `marque` | Constructeur du modèle | `VARCHAR(50)` | NOT NULL |
| `nom_modele` | Désignation commerciale | `VARCHAR(80)` | NOT NULL |
| `categorie` | Catégorie commerciale | `VARCHAR(40)` | NOT NULL |
| `carburant` | Énergie utilisée | `ENUM('ESSENCE', 'DIESEL', 'ELECTRIQUE', 'HYBRIDE')` | NOT NULL |
| `transmission` | Type de boîte | `ENUM('MANUELLE', 'AUTOMATIQUE')` | NOT NULL |
| `nombre_places` | Capacité en personnes | `TINYINT UNSIGNED` | NOT NULL CHECK (nombre_places > 0) |
| `tarif_journalier` | Prix catalogue par 24 h, MAD | `DECIMAL(10,2)` | NOT NULL CHECK (tarif_journalier > 0) |


## CLIENT

| Donnée | Signification | Type SQL | Contraintes |
|---|---|---|---|
| `id_client` | Identifiant du client (ou référence au client) | `INT` | PRIMARY KEY AUTO_INCREMENT |
| `nom` | Nom de famille (1 à 20 lettres) | `VARCHAR(20)` | NOT NULL |
| `prenom` | Prénom (1 à 20 lettres) | `VARCHAR(20)` | NOT NULL |
| `cin` | Identifiant national (sensible) | `VARCHAR(20)` | NOT NULL UNIQUE |
| `telephone` | Numéro international E.164 (+ et 15 chiffres au maximum) | `VARCHAR(16)` | NOT NULL |
| `email` | Adresse électronique | `VARCHAR(150)` | Facultatif |
| `adresse` | Adresse du client | `VARCHAR(255)` | Facultatif |
| `numero_permis` | Identifiant du permis (sensible) | `VARCHAR(30)` | NOT NULL UNIQUE |
| `date_obtention_permis` | Date de délivrance initiale (non future) | `DATE` | NOT NULL |
| `date_expiration_permis` | Dernier jour de validité | `DATE` | NOT NULL |

- Nom/prénom : 1 à 20 lettres Unicode, sans chiffres, espaces ni ponctuation. Téléphone international E.164 ; indicatif et plan national contrôlés par le serveur.
- Obtention <= date du jour ; expiration > obtention. Migration v2 : obtention peut rester NULL sur une fiche historique non régularisée, sans autoriser nouvelle location.

## VEHICULE

| Donnée | Signification | Type SQL | Contraintes |
|---|---|---|---|
| `id_vehicule` | Identifiant du véhicule (ou référence au véhicule) | `INT` | PRIMARY KEY AUTO_INCREMENT |
| `immatriculation` | Plaque unique | `VARCHAR(20)` | NOT NULL UNIQUE |
| `kilometrage_actuel` | Dernier compteur mémorisé, km | `INT` | NOT NULL CHECK (kilometrage_actuel >= 0) |
| `date_mise_circulation` | Date de première circulation | `DATE` | NOT NULL |
| `couleur` | Couleur physique | `VARCHAR(30)` | NOT NULL |
| `etat_administratif` | Activation, suspension ou retrait | `ENUM('ACTIF', 'SUSPENDU', 'RETIRE')` | NOT NULL DEFAULT 'ACTIF' |
| `km_prochaine_vidange` | Seuil kilométrique de vidange, km | `INT` | NOT NULL CHECK (km_prochaine_vidange >= 0) |
| `date_prochaine_visite` | Échéance de la visite technique | `DATE` | Facultatif |
| `reparation_requise` | Remise en état exigée avant nouvelle location | `TINYINT` | NOT NULL DEFAULT 0 CHECK (reparation_requise IN (0,1)) |
| `id_modele` | Identifiant du modèle (ou référence au modèle) | `INT` | FK · NOT NULL |

- FK `id_modele` → `modele.id_modele`, ON DELETE RESTRICT / ON UPDATE RESTRICT.

## CONTRAT

| Donnée | Signification | Type SQL | Contraintes |
|---|---|---|---|
| `id_contrat` | Identifiant du contrat (ou référence au contrat) | `INT` | PRIMARY KEY AUTO_INCREMENT |
| `date_creation` | Horodatage de création | `DATETIME` | NOT NULL DEFAULT CURRENT_TIMESTAMP |
| `date_debut_prevue` | Début réservé inclus | `DATETIME` | NOT NULL |
| `date_fin_prevue` | Fin prévue exclue | `DATETIME` | NOT NULL |
| `tarif_journalier_applique` | Tarif contractuel par jour, MAD | `DECIMAL(10,2)` | NOT NULL CHECK (tarif_journalier_applique > 0) |
| `kilometrage_autorise` | Forfait sur la totalité du contrat, km | `INT` | NOT NULL CHECK (kilometrage_autorise >= 0) |
| `tarif_km_supplementaire` | Prix par km excédentaire, MAD | `DECIMAL(10,2)` | NOT NULL CHECK (tarif_km_supplementaire >= 0) |
| `tarif_penalite_retard` | Prix par tranche de 24 h de retard, MAD | `DECIMAL(10,2)` | NOT NULL CHECK (tarif_penalite_retard >= 0) |
| `statut` | État du cycle de vie (domaine propre à la table) | `ENUM('PLANIFIE', 'EN_COURS', 'CLOTURE', 'ANNULE')` | NOT NULL DEFAULT 'PLANIFIE' |
| `id_client` | Identifiant du client (ou référence au client) | `INT` | FK · NOT NULL |
| `id_vehicule` | Identifiant du véhicule (ou référence au véhicule) | `INT` | FK · NOT NULL |

- FK `id_client` → `client.id_client`, ON DELETE RESTRICT / ON UPDATE RESTRICT.
- FK `id_vehicule` → `vehicule.id_vehicule`, ON DELETE RESTRICT / ON UPDATE RESTRICT.
- Fin prévue strictement supérieure au début; index de disponibilité sur véhicule et dates.

## MAINTENANCE

| Donnée | Signification | Type SQL | Contraintes |
|---|---|---|---|
| `id_maintenance` | Identifiant de l’intervention | `INT` | PRIMARY KEY AUTO_INCREMENT |
| `type_maintenance` | Code stable du type d’intervention | `ENUM('VIDANGE', 'VISITE_TECHNIQUE', 'REPARATION', 'PNEUMATIQUES', 'AUTRE')` | NOT NULL |
| `date_debut` | Début planifié inclus | `DATETIME` | NOT NULL |
| `date_fin_prevue` | Fin prévue exclue | `DATETIME` | NOT NULL |
| `date_debut_reelle` | Instant effectif de démarrage | `DATETIME` | Facultatif |
| `date_fin_reelle` | Instant effectif de clôture | `DATETIME` | Facultatif |
| `kilometrage_intervention` | Compteur relevé à la fin, km | `INT` | CHECK (kilometrage_intervention >= 0) |
| `cout` | Coût réel de l’intervention, MAD | `DECIMAL(10,2)` | CHECK (cout >= 0) |
| `description` | Détail métier ou justification | `TEXT` | Facultatif |
| `statut` | État du cycle de vie (domaine propre à la table) | `ENUM('PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE')` | NOT NULL DEFAULT 'PLANIFIEE' |
| `id_vehicule` | Identifiant du véhicule (ou référence au véhicule) | `INT` | FK · NOT NULL |

- FK `id_vehicule` → `vehicule.id_vehicule`, ON DELETE RESTRICT / ON UPDATE RESTRICT.
- Fin prévue > début prévu; début réel >= début prévu; fin réelle >= début réel. CHECK conditionnel selon le statut (RG18). Index sur véhicule et période.

## ALERTE

| Donnée | Signification | Type SQL | Contraintes |
|---|---|---|---|
| `id_alerte` | Identifiant de l’alerte | `INT` | PRIMARY KEY AUTO_INCREMENT |
| `type_alerte` | Nature de l’échéance suivie | `ENUM('VIDANGE', 'VISITE_TECHNIQUE')` | NOT NULL |
| `date_creation` | Horodatage de création | `DATETIME` | NOT NULL DEFAULT CURRENT_TIMESTAMP |
| `message` | Texte informatif | `VARCHAR(255)` | NOT NULL |
| `statut` | État du cycle de vie (domaine propre à la table) | `ENUM('OUVERTE', 'RESOLUE')` | NOT NULL DEFAULT 'OUVERTE' |
| `date_resolution` | Date de résolution | `DATETIME` | Facultatif |
| `id_vehicule` | Identifiant du véhicule (ou référence au véhicule) | `INT` | FK · NOT NULL |
| `alerte_ouverte` | Clé technique dérivée: 1 ouverte, NULL résolue; exclue du MCD | `TINYINT` | GENERATED ALWAYS AS (CASE WHEN statut='OUVERTE' THEN 1 ELSE NULL END) STORED |

- FK `id_vehicule` → `vehicule.id_vehicule`, ON DELETE RESTRICT / ON UPDATE RESTRICT.
- UNIQUE (id_vehicule, type_alerte, alerte_ouverte); résolution obligatoire et chronologique pour une alerte résolue. Index véhicule/statut.

## ETAT_DES_LIEUX

| Donnée | Signification | Type SQL | Contraintes |
|---|---|---|---|
| `id_etat` | Identifiant du constat | `INT` | PRIMARY KEY AUTO_INCREMENT |
| `type_etat` | Départ ou retour | `ENUM('DEPART', 'RETOUR')` | NOT NULL |
| `date_heure` | Instant du constat | `DATETIME` | NOT NULL |
| `kilometrage` | Compteur relevé, km | `INT` | NOT NULL CHECK (kilometrage >= 0) |
| `niveau_carburant` | Niveau de carburant, % | `TINYINT UNSIGNED` | NOT NULL CHECK (niveau_carburant BETWEEN 0 AND 100) |
| `etat_exterieur` | État extérieur du véhicule | `TEXT` | NOT NULL ; choix applicatifs communs au départ et au retour |
| `etat_interieur` | État de l’habitacle | `TEXT` | NOT NULL ; choix applicatifs communs au départ et au retour |
| `observations` | Informations complémentaires | `TEXT` | Facultatif |
| `id_contrat` | Identifiant du contrat (ou référence au contrat) | `INT` | FK · NOT NULL |

- FK `id_contrat` → `contrat.id_contrat`, ON DELETE RESTRICT / ON UPDATE RESTRICT.
- UNIQUE (id_contrat, type_etat).
- Valeurs applicatives obligatoires pour tout nouveau constat DEPART ou RETOUR : extérieur — Bon état, Rayure, Bosse, Vitre cassée, Accident, Autre dommage ; intérieur — Bon état, Tache, Siège déchiré, Équipement cassé, Autre dommage. Le serveur rejette les valeurs absentes ou hors liste. Le champ observations reste facultatif. Les historiques en texte libre sont conservés ; le type SQL reste TEXT. Un état différent de « Bon état » au retour déclenche RG30, indépendamment de l’état initial ; le départ ne déclenche pas automatiquement de réparation.

## PENALITE

| Donnée | Signification | Type SQL | Contraintes |
|---|---|---|---|
| `id_penalite` | Identifiant de la pénalité | `INT` | PRIMARY KEY AUTO_INCREMENT |
| `type_penalite` | Retard ou kilométrage | `ENUM('RETARD', 'KILOMETRAGE')` | NOT NULL |
| `quantite` | Jours de retard ou km dépassés | `INT` | NOT NULL CHECK (quantite > 0) |
| `montant_unitaire` | Tarif applicable, MAD par unité | `DECIMAL(10,2)` | NOT NULL CHECK (montant_unitaire >= 0) |
| `description` | Détail métier ou justification | `TEXT` | Facultatif |
| `id_contrat` | Identifiant du contrat (ou référence au contrat) | `INT` | FK · NOT NULL |

- FK `id_contrat` → `contrat.id_contrat`, ON DELETE RESTRICT / ON UPDATE RESTRICT.
- UNIQUE (id_contrat, type_penalite).

## FACTURE

| Donnée | Signification | Type SQL | Contraintes |
|---|---|---|---|
| `id_facture` | Identifiant de la facture | `INT` | PRIMARY KEY AUTO_INCREMENT |
| `numero_facture` | Référence unique du document | `VARCHAR(30)` | NOT NULL UNIQUE |
| `date_emission` | Instant d’émission | `DATETIME` | NOT NULL DEFAULT CURRENT_TIMESTAMP |
| `statut_paiement` | Non payée ou payée | `ENUM('NON_PAYEE', 'PAYEE')` | NOT NULL DEFAULT 'NON_PAYEE' |
| `date_paiement` | Instant de règlement intégral | `DATETIME` | Facultatif |
| `nom_client_facture` | Identité et CIN figées sur la facture (sensible) | `VARCHAR(160)` | NOT NULL |
| `vehicule_facture` | Modèle et plaque figés | `VARCHAR(180)` | NOT NULL |
| `jours_factures` | Nombre de jours facturés à l’émission | `INT` | NOT NULL CHECK (jours_factures > 0) |
| `jours_retard` | Nombre de jours de retard figés | `INT` | NOT NULL CHECK (jours_retard >= 0) |
| `km_supplementaires` | Kilomètres supplémentaires figés | `INT` | NOT NULL CHECK (km_supplementaires >= 0) |
| `montant_location` | Montant location figé, MAD | `DECIMAL(20,2)` | NOT NULL CHECK (montant_location > 0) |
| `montant_retard` | Montant retard figé, MAD | `DECIMAL(20,2)` | NOT NULL CHECK (montant_retard >= 0) |
| `montant_km` | Montant km supplémentaires figé, MAD | `DECIMAL(20,2)` | NOT NULL CHECK (montant_km >= 0) |
| `id_contrat` | Identifiant du contrat (ou référence au contrat) | `INT` | FK · NOT NULL UNIQUE |

- FK `id_contrat` → `contrat.id_contrat`, ON DELETE RESTRICT / ON UPDATE RESTRICT.
- Unicité du contrat et du numéro; date de paiement obligatoire au statut PAYEE, nulle sinon; date de paiement >= émission. Index des dates.

## Données non stockées
- Disponibilité sur une période : calcul selon RG05, RG07, RG08, RG24.
- Total facture = montant_location + montant_retard + montant_km.
- Planning menacé et seuils restants : projections calculées.
