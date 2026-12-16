# Dictionnaire des données

Généré à partir du script de création. Les clés étrangères et contraintes de table figurent sous chaque tableau.

## modele

| Colonne | Type | Contraintes |
| --- | --- | --- |
| `id_modele` | INT | PRIMARY KEY AUTO_INCREMENT |
| `marque` | VARCHAR(50) | NOT NULL |
| `nom_modele` | VARCHAR(80) | NOT NULL |
| `categorie` | VARCHAR(40) | NOT NULL |
| `carburant` | ENUM('ESSENCE', 'DIESEL', 'ELECTRIQUE', 'HYBRIDE') | NOT NULL |
| `transmission` | ENUM('MANUELLE', 'AUTOMATIQUE') | NOT NULL |
| `nombre_places` | TINYINT UNSIGNED | NOT NULL CHECK (nombre_places > 0) |
| `tarif_journalier` | DECIMAL(10,2) | NOT NULL CHECK (tarif_journalier > 0) |

## client

| Colonne | Type | Contraintes |
| --- | --- | --- |
| `id_client` | INT | PRIMARY KEY AUTO_INCREMENT |
| `nom` | VARCHAR(50) | NOT NULL |
| `prenom` | VARCHAR(50) | NOT NULL |
| `cin` | VARCHAR(20) | NOT NULL UNIQUE |
| `telephone` | VARCHAR(20) | NOT NULL |
| `email` | VARCHAR(150) | Facultatif |
| `adresse` | VARCHAR(255) | Facultatif |
| `numero_permis` | VARCHAR(30) | NOT NULL UNIQUE |
| `date_expiration_permis` | DATE | NOT NULL |

## vehicule

| Colonne | Type | Contraintes |
| --- | --- | --- |
| `id_vehicule` | INT | PRIMARY KEY AUTO_INCREMENT |
| `immatriculation` | VARCHAR(20) | NOT NULL UNIQUE |
| `kilometrage_actuel` | INT | NOT NULL CHECK (kilometrage_actuel >= 0) |
| `date_mise_circulation` | DATE | NOT NULL |
| `couleur` | VARCHAR(30) | NOT NULL |
| `etat_administratif` | ENUM('ACTIF', 'SUSPENDU', 'RETIRE') | NOT NULL DEFAULT 'ACTIF' |
| `km_prochaine_vidange` | INT | NOT NULL CHECK (km_prochaine_vidange >= 0) |
| `date_prochaine_visite` | DATE | Facultatif |
| `id_modele` | INT | NOT NULL |

- `FOREIGN KEY (id_modele) REFERENCES modele(id_modele) ON DELETE RESTRICT ON UPDATE RESTRICT`

## contrat

| Colonne | Type | Contraintes |
| --- | --- | --- |
| `id_contrat` | INT | PRIMARY KEY AUTO_INCREMENT |
| `date_creation` | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP |
| `date_debut_prevue` | DATETIME | NOT NULL |
| `date_fin_prevue` | DATETIME | NOT NULL |
| `tarif_journalier_applique` | DECIMAL(10,2) | NOT NULL CHECK (tarif_journalier_applique > 0) |
| `kilometrage_autorise` | INT | NOT NULL CHECK (kilometrage_autorise >= 0) |
| `tarif_km_supplementaire` | DECIMAL(10,2) | NOT NULL CHECK (tarif_km_supplementaire >= 0) |
| `tarif_penalite_retard` | DECIMAL(10,2) | NOT NULL CHECK (tarif_penalite_retard >= 0) |
| `statut` | ENUM('PLANIFIE', 'EN_COURS', 'CLOTURE', 'ANNULE') | NOT NULL DEFAULT 'PLANIFIE' |
| `id_client` | INT | NOT NULL |
| `id_vehicule` | INT | NOT NULL |

- `CHECK (date_fin_prevue > date_debut_prevue)`
- `FOREIGN KEY (id_client) REFERENCES client(id_client) ON DELETE RESTRICT ON UPDATE RESTRICT`
- `FOREIGN KEY (id_vehicule) REFERENCES vehicule(id_vehicule) ON DELETE RESTRICT ON UPDATE RESTRICT`
- `INDEX idx_disponibilite ( id_vehicule, date_debut_prevue, date_fin_prevue )`

## maintenance

| Colonne | Type | Contraintes |
| --- | --- | --- |
| `id_maintenance` | INT | PRIMARY KEY AUTO_INCREMENT |
| `type_maintenance` | VARCHAR(60) | NOT NULL |
| `date_debut` | DATETIME | NOT NULL |
| `date_fin_prevue` | DATETIME | NOT NULL |
| `date_fin_reelle` | DATETIME | Facultatif |
| `kilometrage_intervention` | INT | CHECK (kilometrage_intervention >= 0) |
| `cout` | DECIMAL(10,2) | CHECK (cout >= 0) |
| `description` | TEXT | Facultatif |
| `statut` | ENUM('PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE') | NOT NULL DEFAULT 'PLANIFIEE' |
| `id_vehicule` | INT | NOT NULL |

- `CHECK (date_fin_prevue > date_debut)`
- `CHECK (date_fin_reelle >= date_debut)`
- `FOREIGN KEY (id_vehicule) REFERENCES vehicule(id_vehicule) ON DELETE RESTRICT ON UPDATE RESTRICT`
- `INDEX idx_maintenance ( id_vehicule, date_debut, date_fin_prevue )`

## alerte

| Colonne | Type | Contraintes |
| --- | --- | --- |
| `id_alerte` | INT | PRIMARY KEY AUTO_INCREMENT |
| `type_alerte` | ENUM('VIDANGE', 'VISITE_TECHNIQUE') | NOT NULL |
| `date_creation` | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP |
| `message` | VARCHAR(255) | NOT NULL |
| `statut` | ENUM('OUVERTE', 'RESOLUE') | NOT NULL DEFAULT 'OUVERTE' |
| `date_resolution` | DATETIME | Facultatif |
| `id_vehicule` | INT | NOT NULL |

- `CHECK (date_resolution >= date_creation)`
- `FOREIGN KEY (id_vehicule) REFERENCES vehicule(id_vehicule) ON DELETE RESTRICT ON UPDATE RESTRICT`
- `INDEX idx_alerte (id_vehicule, statut)`

## etat_des_lieux

| Colonne | Type | Contraintes |
| --- | --- | --- |
| `id_etat` | INT | PRIMARY KEY AUTO_INCREMENT |
| `type_etat` | ENUM('DEPART', 'RETOUR') | NOT NULL |
| `date_heure` | DATETIME | NOT NULL |
| `kilometrage` | INT | NOT NULL CHECK (kilometrage >= 0) |
| `niveau_carburant` | TINYINT UNSIGNED | NOT NULL CHECK (niveau_carburant BETWEEN 0 AND 100) |
| `etat_exterieur` | TEXT | NOT NULL |
| `etat_interieur` | TEXT | NOT NULL |
| `observations` | TEXT | Facultatif |
| `id_contrat` | INT | NOT NULL |

- `UNIQUE (id_contrat, type_etat)`
- `FOREIGN KEY (id_contrat) REFERENCES contrat(id_contrat) ON DELETE RESTRICT ON UPDATE RESTRICT`

## penalite

| Colonne | Type | Contraintes |
| --- | --- | --- |
| `id_penalite` | INT | PRIMARY KEY AUTO_INCREMENT |
| `type_penalite` | ENUM('RETARD', 'KILOMETRAGE') | NOT NULL |
| `quantite` | INT | NOT NULL CHECK (quantite > 0) |
| `montant_unitaire` | DECIMAL(10,2) | NOT NULL CHECK (montant_unitaire >= 0) |
| `description` | TEXT | Facultatif |
| `id_contrat` | INT | NOT NULL |

- `FOREIGN KEY (id_contrat) REFERENCES contrat(id_contrat) ON DELETE RESTRICT ON UPDATE RESTRICT`

## facture

| Colonne | Type | Contraintes |
| --- | --- | --- |
| `id_facture` | INT | PRIMARY KEY AUTO_INCREMENT |
| `numero_facture` | VARCHAR(30) | NOT NULL UNIQUE |
| `date_emission` | DATETIME | NOT NULL DEFAULT CURRENT_TIMESTAMP |
| `statut_paiement` | ENUM('NON_PAYEE', 'PAYEE') | NOT NULL DEFAULT 'NON_PAYEE' |
| `id_contrat` | INT | NOT NULL UNIQUE |

- `FOREIGN KEY (id_contrat) REFERENCES contrat(id_contrat) ON DELETE RESTRICT ON UPDATE RESTRICT`
- `INDEX idx_date_emission (date_emission)`
