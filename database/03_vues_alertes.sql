USE agence_location_v2;
SET NAMES utf8mb4;

CREATE OR REPLACE VIEW motora_parc AS
SELECT v.id_vehicule, v.immatriculation, m.marque, m.nom_modele, m.categorie,
       m.tarif_journalier, v.kilometrage_actuel, v.etat_administratif, v.reparation_requise,
       v.km_prochaine_vidange - v.kilometrage_actuel AS km_avant_vidange,
       DATEDIFF(v.date_prochaine_visite, CURDATE()) AS jours_avant_visite
FROM vehicule v JOIN modele m USING (id_modele);

-- Montants et identité figés lors de l'émission, non recalculés sur le catalogue actuel.
CREATE OR REPLACE VIEW motora_factures AS
SELECT f.id_contrat, f.numero_facture, f.date_emission, f.statut_paiement, f.date_paiement,
       f.nom_client_facture, f.vehicule_facture,
       f.jours_factures AS jours, f.jours_retard AS retard, f.km_supplementaires AS km,
       f.montant_location, f.montant_retard AS frais_retard, f.montant_km AS frais_km,
       f.montant_location + f.montant_retard + f.montant_km AS total
FROM facture f;

CREATE OR REPLACE VIEW motora_suivi_maintenance AS
SELECT v.id_vehicule, v.immatriculation, m.marque, m.nom_modele,
       COUNT(i.id_maintenance) AS nb_interventions,
       SUM(CASE WHEN i.statut='TERMINEE' THEN 1 ELSE 0 END) AS nb_terminees,
       COALESCE(SUM(CASE WHEN i.statut='TERMINEE' THEN i.cout ELSE 0 END),0) AS cout_total,
       v.km_prochaine_vidange - v.kilometrage_actuel AS km_avant_vidange,
       DATEDIFF(v.date_prochaine_visite, CURDATE()) AS jours_avant_visite
FROM vehicule v JOIN modele m USING (id_modele)
LEFT JOIN maintenance i USING (id_vehicule)
GROUP BY v.id_vehicule,v.immatriculation,m.marque,m.nom_modele,v.km_prochaine_vidange,
         v.kilometrage_actuel,v.date_prochaine_visite;

DROP TRIGGER IF EXISTS motora_alerte_insert;
DROP TRIGGER IF EXISTS motora_alerte_update;
DROP TRIGGER IF EXISTS motora_vehicule_guard;
DROP TRIGGER IF EXISTS motora_facture_guard;
DROP TRIGGER IF EXISTS motora_contrat_guard;

-- Contrôle des échéances à chaque insertion ou modification du véhicule.
DELIMITER $$
-- Garanties locales simples, y compris pour les écritures SQL directes.
CREATE TRIGGER motora_vehicule_guard
BEFORE UPDATE ON vehicule FOR EACH ROW
BEGIN
    IF NEW.kilometrage_actuel < OLD.kilometrage_actuel THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Kilometrage decroissant interdit';
    END IF;
END$$

CREATE TRIGGER motora_facture_guard
BEFORE UPDATE ON facture FOR EACH ROW
BEGIN
    IF NEW.id_contrat <> OLD.id_contrat OR NEW.numero_facture <> OLD.numero_facture
        OR NEW.date_emission <> OLD.date_emission
        OR NEW.nom_client_facture <> OLD.nom_client_facture
        OR NEW.vehicule_facture <> OLD.vehicule_facture
        OR NEW.jours_factures <> OLD.jours_factures OR NEW.jours_retard <> OLD.jours_retard
        OR NEW.km_supplementaires <> OLD.km_supplementaires
        OR NEW.montant_location <> OLD.montant_location
        OR NEW.montant_retard <> OLD.montant_retard OR NEW.montant_km <> OLD.montant_km
        OR (OLD.statut_paiement='PAYEE' AND (NEW.statut_paiement <> OLD.statut_paiement
            OR NOT (NEW.date_paiement <=> OLD.date_paiement))) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Facture emise immuable';
    END IF;
END$$

CREATE TRIGGER motora_contrat_guard
BEFORE UPDATE ON contrat FOR EACH ROW
BEGIN
    IF OLD.statut <> 'PLANIFIE' AND (
        NEW.id_client <> OLD.id_client OR NEW.id_vehicule <> OLD.id_vehicule
        OR NEW.date_debut_prevue <> OLD.date_debut_prevue OR NEW.date_fin_prevue <> OLD.date_fin_prevue
        OR NEW.tarif_journalier_applique <> OLD.tarif_journalier_applique
        OR NEW.kilometrage_autorise <> OLD.kilometrage_autorise
        OR NEW.tarif_km_supplementaire <> OLD.tarif_km_supplementaire
        OR NEW.tarif_penalite_retard <> OLD.tarif_penalite_retard) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Contrat non planifie immuable';
    END IF;
    IF NEW.statut <> OLD.statut THEN
        IF NOT ((OLD.statut='PLANIFIE' AND NEW.statut IN ('EN_COURS','ANNULE'))
             OR (OLD.statut='EN_COURS' AND NEW.statut='CLOTURE')) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Transition de contrat interdite';
        END IF;
        IF NEW.statut='EN_COURS' AND NOT EXISTS
            (SELECT 1 FROM etat_des_lieux WHERE id_contrat=OLD.id_contrat AND type_etat='DEPART') THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Etat de depart obligatoire';
        END IF;
        IF NEW.statut='CLOTURE' AND (NOT EXISTS
            (SELECT 1 FROM etat_des_lieux WHERE id_contrat=OLD.id_contrat AND type_etat='RETOUR')
            OR NOT EXISTS (SELECT 1 FROM facture WHERE id_contrat=OLD.id_contrat)) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Retour et facture obligatoires';
        END IF;
    END IF;
END$$

CREATE TRIGGER motora_alerte_insert
AFTER INSERT ON vehicule FOR EACH ROW
BEGIN
    IF NEW.etat_administratif <> 'RETIRE' AND NEW.km_prochaine_vidange <= NEW.kilometrage_actuel + 500 THEN
        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE') THEN
            INSERT INTO alerte(type_alerte,message,id_vehicule)
            VALUES ('VIDANGE','Vidange à prévoir',NEW.id_vehicule) ON DUPLICATE KEY UPDATE id_alerte = id_alerte;
        END IF;
    ELSE
        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()
        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE';
    END IF;
    IF NEW.etat_administratif <> 'RETIRE' AND NEW.date_prochaine_visite <= CURDATE() + INTERVAL 15 DAY THEN
        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE') THEN
            INSERT INTO alerte(type_alerte,message,id_vehicule)
            VALUES ('VISITE_TECHNIQUE','Visite technique à prévoir',NEW.id_vehicule) ON DUPLICATE KEY UPDATE id_alerte = id_alerte;
        END IF;
    ELSE
        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()
        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE';
    END IF;
END$$

CREATE TRIGGER motora_alerte_update
AFTER UPDATE ON vehicule FOR EACH ROW
BEGIN
    IF NEW.etat_administratif <> 'RETIRE' AND NEW.km_prochaine_vidange <= NEW.kilometrage_actuel + 500 THEN
        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE') THEN
            INSERT INTO alerte(type_alerte,message,id_vehicule)
            VALUES ('VIDANGE','Vidange à prévoir',NEW.id_vehicule) ON DUPLICATE KEY UPDATE id_alerte = id_alerte;
        END IF;
    ELSE
        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()
        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE';
    END IF;
    IF NEW.etat_administratif <> 'RETIRE' AND NEW.date_prochaine_visite <= CURDATE() + INTERVAL 15 DAY THEN
        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE') THEN
            INSERT INTO alerte(type_alerte,message,id_vehicule)
            VALUES ('VISITE_TECHNIQUE','Visite technique à prévoir',NEW.id_vehicule) ON DUPLICATE KEY UPDATE id_alerte = id_alerte;
        END IF;
    ELSE
        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()
        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE';
    END IF;
END$$

DELIMITER ;
