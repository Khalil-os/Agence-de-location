-- Migration de l'ancien schéma. installer.py vérifie les colonnes avant exécution.
-- Une seule opération InnoDB, sans recréer les clients ni toucher aux factures.
ALTER TABLE client
    DROP INDEX cin,
    CHANGE COLUMN cin numero_piece VARCHAR(30) NOT NULL,
    ADD COLUMN type_piece ENUM('CIN_CNIE', 'PASSEPORT', 'CARTE_INTERNATIONALE')
        NOT NULL DEFAULT 'CIN_CNIE' AFTER prenom,
    ADD CONSTRAINT uq_client_piece UNIQUE (type_piece, numero_piece),
    ADD CONSTRAINT chk_client_piece CHECK (type_piece <> '' AND CHAR_LENGTH(TRIM(numero_piece)) > 0);
