CREATE DATABASE IF NOT EXISTS agence_location_v2
    CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

USE agence_location_v2;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS modele (
    id_modele INT PRIMARY KEY AUTO_INCREMENT,
    marque VARCHAR(50) NOT NULL,
    nom_modele VARCHAR(80) NOT NULL,
    categorie VARCHAR(40) NOT NULL,
    carburant ENUM('ESSENCE', 'DIESEL', 'ELECTRIQUE', 'HYBRIDE') NOT NULL,
    transmission ENUM('MANUELLE', 'AUTOMATIQUE') NOT NULL,
    nombre_places TINYINT UNSIGNED NOT NULL CHECK (nombre_places > 0),
    tarif_journalier DECIMAL(10,2) NOT NULL CHECK (tarif_journalier > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS client (
    id_client INT PRIMARY KEY AUTO_INCREMENT,
    nom VARCHAR(20) NOT NULL,
    prenom VARCHAR(20) NOT NULL,
    type_piece ENUM('CIN_CNIE', 'PASSEPORT', 'CARTE_INTERNATIONALE') NOT NULL DEFAULT 'CIN_CNIE',
    numero_piece VARCHAR(30) NOT NULL,
    telephone VARCHAR(16) NOT NULL,
    email VARCHAR(150),
    adresse VARCHAR(255),
    numero_permis VARCHAR(30) NOT NULL UNIQUE,
    date_obtention_permis DATE NOT NULL,
    date_expiration_permis DATE NOT NULL,
    CHECK (date_expiration_permis > date_obtention_permis),
    CONSTRAINT uq_client_piece UNIQUE (type_piece, numero_piece),
    CONSTRAINT chk_client_piece CHECK (type_piece <> '' AND CHAR_LENGTH(TRIM(numero_piece)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS vehicule (
    id_vehicule INT PRIMARY KEY AUTO_INCREMENT,
    immatriculation VARCHAR(20) NOT NULL UNIQUE,
    kilometrage_actuel INT NOT NULL CHECK (kilometrage_actuel >= 0),
    date_mise_circulation DATE NOT NULL,
    couleur VARCHAR(30) NOT NULL,
    etat_administratif ENUM('ACTIF', 'SUSPENDU', 'RETIRE') NOT NULL DEFAULT 'ACTIF',
    km_prochaine_vidange INT NOT NULL CHECK (km_prochaine_vidange >= 0),
    date_prochaine_visite DATE,
    reparation_requise TINYINT NOT NULL DEFAULT 0 CHECK (reparation_requise IN (0,1)),
    id_modele INT NOT NULL,
    FOREIGN KEY (id_modele)
        REFERENCES modele(id_modele)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS contrat (
    id_contrat INT PRIMARY KEY AUTO_INCREMENT,
    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_debut_prevue DATETIME NOT NULL,
    date_fin_prevue DATETIME NOT NULL,
    tarif_journalier_applique DECIMAL(10,2) NOT NULL CHECK (tarif_journalier_applique > 0),
    kilometrage_autorise INT NOT NULL CHECK (kilometrage_autorise >= 0),
    tarif_km_supplementaire DECIMAL(10,2) NOT NULL CHECK (tarif_km_supplementaire >= 0),
    tarif_penalite_retard DECIMAL(10,2) NOT NULL CHECK (tarif_penalite_retard >= 0),
    statut ENUM('PLANIFIE', 'EN_COURS', 'CLOTURE', 'ANNULE') NOT NULL DEFAULT 'PLANIFIE',
    id_client INT NOT NULL,
    id_vehicule INT NOT NULL,
    CHECK (date_fin_prevue > date_debut_prevue),
    FOREIGN KEY (id_client)
        REFERENCES client(id_client)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    FOREIGN KEY (id_vehicule)
        REFERENCES vehicule(id_vehicule)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    INDEX idx_disponibilite (
        id_vehicule,
        date_debut_prevue,
        date_fin_prevue
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS maintenance (
    id_maintenance INT PRIMARY KEY AUTO_INCREMENT,
    type_maintenance ENUM('VIDANGE', 'VISITE_TECHNIQUE', 'REPARATION', 'PNEUMATIQUES', 'AUTRE') NOT NULL,
    date_debut DATETIME NOT NULL,
    date_fin_prevue DATETIME NOT NULL,
    date_debut_reelle DATETIME,
    date_fin_reelle DATETIME,
    kilometrage_intervention INT CHECK (kilometrage_intervention >= 0),
    cout DECIMAL(10,2) CHECK (cout >= 0),
    description TEXT,
    statut ENUM('PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE') NOT NULL DEFAULT 'PLANIFIEE',
    id_vehicule INT NOT NULL,
    CHECK (date_fin_prevue > date_debut),
    CHECK (date_debut_reelle IS NULL OR date_debut_reelle >= date_debut),
    CHECK (date_fin_reelle IS NULL OR (date_debut_reelle IS NOT NULL AND date_fin_reelle >= date_debut_reelle)),
    CONSTRAINT chk_maintenance_etapes CHECK (
        (statut IN ('PLANIFIEE','ANNULEE') AND date_debut_reelle IS NULL AND date_fin_reelle IS NULL AND cout IS NULL AND kilometrage_intervention IS NULL)
        OR (statut='EN_COURS' AND date_debut_reelle IS NOT NULL AND date_fin_reelle IS NULL AND cout IS NULL AND kilometrage_intervention IS NULL)
        OR (statut='TERMINEE' AND date_debut_reelle IS NOT NULL AND date_fin_reelle IS NOT NULL AND cout IS NOT NULL AND kilometrage_intervention IS NOT NULL)
    ),
    FOREIGN KEY (id_vehicule)
        REFERENCES vehicule(id_vehicule)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    INDEX idx_maintenance (
        id_vehicule,
        date_debut,
        date_fin_prevue
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS alerte (
    id_alerte INT PRIMARY KEY AUTO_INCREMENT,
    type_alerte ENUM('VIDANGE', 'VISITE_TECHNIQUE') NOT NULL,
    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    message VARCHAR(255) NOT NULL,
    statut ENUM('OUVERTE', 'RESOLUE') NOT NULL DEFAULT 'OUVERTE',
    date_resolution DATETIME,
    id_vehicule INT NOT NULL,
    -- NULL pour les alertes résolues : plusieurs occurrences historiques autorisées.
    alerte_ouverte TINYINT GENERATED ALWAYS AS (CASE WHEN statut='OUVERTE' THEN 1 ELSE NULL END) STORED,
    CONSTRAINT uq_alerte_ouverte UNIQUE (id_vehicule, type_alerte, alerte_ouverte),
    CHECK ((statut='OUVERTE' AND date_resolution IS NULL)
        OR (statut='RESOLUE' AND date_resolution IS NOT NULL AND date_resolution >= date_creation)),
    FOREIGN KEY (id_vehicule)
        REFERENCES vehicule(id_vehicule)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    INDEX idx_alerte (id_vehicule, statut)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS etat_des_lieux (
    id_etat INT PRIMARY KEY AUTO_INCREMENT,
    type_etat ENUM('DEPART', 'RETOUR') NOT NULL,
    date_heure DATETIME NOT NULL,
    kilometrage INT NOT NULL CHECK (kilometrage >= 0),
    niveau_carburant TINYINT UNSIGNED NOT NULL CHECK (niveau_carburant BETWEEN 0 AND 100),
    etat_exterieur TEXT NOT NULL,
    etat_interieur TEXT NOT NULL,
    observations TEXT,
    id_contrat INT NOT NULL,
    UNIQUE (id_contrat, type_etat),
    FOREIGN KEY (id_contrat)
        REFERENCES contrat(id_contrat)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS penalite (
    id_penalite INT PRIMARY KEY AUTO_INCREMENT,
    type_penalite ENUM('RETARD', 'KILOMETRAGE') NOT NULL,
    quantite INT NOT NULL CHECK (quantite > 0),
    montant_unitaire DECIMAL(10,2) NOT NULL CHECK (montant_unitaire >= 0),
    description TEXT,
    id_contrat INT NOT NULL,
    UNIQUE (id_contrat, type_penalite),
    FOREIGN KEY (id_contrat)
        REFERENCES contrat(id_contrat)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS facture (
    id_facture INT PRIMARY KEY AUTO_INCREMENT,
    numero_facture VARCHAR(30) NOT NULL UNIQUE,
    date_emission DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    statut_paiement ENUM('NON_PAYEE', 'PAYEE') NOT NULL DEFAULT 'NON_PAYEE',
    date_paiement DATETIME,
    nom_client_facture VARCHAR(160) NOT NULL,
    vehicule_facture VARCHAR(180) NOT NULL,
    jours_factures INT NOT NULL CHECK (jours_factures > 0),
    jours_retard INT NOT NULL CHECK (jours_retard >= 0),
    km_supplementaires INT NOT NULL CHECK (km_supplementaires >= 0),
    montant_location DECIMAL(20,2) NOT NULL CHECK (montant_location > 0),
    montant_retard DECIMAL(20,2) NOT NULL CHECK (montant_retard >= 0),
    montant_km DECIMAL(20,2) NOT NULL CHECK (montant_km >= 0),
    id_contrat INT NOT NULL UNIQUE,
    FOREIGN KEY (id_contrat)
        REFERENCES contrat(id_contrat)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CHECK ((statut_paiement='NON_PAYEE' AND date_paiement IS NULL)
        OR (statut_paiement='PAYEE' AND date_paiement IS NOT NULL AND date_paiement >= date_emission)),
    INDEX idx_date_emission (date_emission),
    INDEX idx_date_paiement (date_paiement)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
