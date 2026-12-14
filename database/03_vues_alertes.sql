USE agence_location;
SET NAMES utf8mb4;

CREATE OR REPLACE VIEW motora_parc AS
SELECT v.id_vehicule, v.immatriculation, m.marque, m.nom_modele, m.categorie,
       m.tarif_journalier, v.kilometrage_actuel, v.etat_administratif,
       v.km_prochaine_vidange - v.kilometrage_actuel AS km_avant_vidange,
       DATEDIFF(v.date_prochaine_visite, CURDATE()) AS jours_avant_visite
FROM vehicule v JOIN modele m USING (id_modele);

CREATE OR REPLACE VIEW motora_factures AS
SELECT f.id_contrat, f.numero_facture, f.date_emission, f.statut_paiement,
       CEIL(TIMESTAMPDIFF(SECOND,c.date_debut_prevue,c.date_fin_prevue)/86400) AS jours,
       COALESCE(p.retard,0) AS retard, COALESCE(p.km,0) AS km,
       COALESCE(p.frais_retard,0) AS frais_retard, COALESCE(p.frais_km,0) AS frais_km,
       CEIL(TIMESTAMPDIFF(SECOND,c.date_debut_prevue,c.date_fin_prevue)/86400)
         * c.tarif_journalier_applique + COALESCE(p.frais_retard,0) + COALESCE(p.frais_km,0) AS total
FROM facture f JOIN contrat c USING (id_contrat)
LEFT JOIN (
    SELECT id_contrat,
        SUM(IF(type_penalite='RETARD',quantite,0)) AS retard,
        SUM(IF(type_penalite='KILOMETRAGE',quantite,0)) AS km,
        SUM(IF(type_penalite='RETARD',quantite*montant_unitaire,0)) AS frais_retard,
        SUM(IF(type_penalite='KILOMETRAGE',quantite*montant_unitaire,0)) AS frais_km
    FROM penalite GROUP BY id_contrat
) p USING (id_contrat);

-- Contrôle des échéances à chaque insertion ou modification du véhicule.
DELIMITER $$
CREATE TRIGGER IF NOT EXISTS motora_alerte_insert
AFTER INSERT ON vehicule FOR EACH ROW
BEGIN
    IF NEW.etat_administratif <> 'RETIRE' AND NEW.km_prochaine_vidange <= NEW.kilometrage_actuel + 500 THEN
        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE') THEN
            INSERT INTO alerte(type_alerte,message,id_vehicule)
            VALUES ('VIDANGE','Vidange à prévoir',NEW.id_vehicule);
        END IF;
    ELSE
        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()
        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE';
    END IF;
    IF NEW.etat_administratif <> 'RETIRE' AND NEW.date_prochaine_visite <= CURDATE() + INTERVAL 15 DAY THEN
        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE') THEN
            INSERT INTO alerte(type_alerte,message,id_vehicule)
            VALUES ('VISITE_TECHNIQUE','Visite technique à prévoir',NEW.id_vehicule);
        END IF;
    ELSE
        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()
        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE';
    END IF;
END$$

CREATE TRIGGER IF NOT EXISTS motora_alerte_update
AFTER UPDATE ON vehicule FOR EACH ROW
BEGIN
    IF NEW.etat_administratif <> 'RETIRE' AND NEW.km_prochaine_vidange <= NEW.kilometrage_actuel + 500 THEN
        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE') THEN
            INSERT INTO alerte(type_alerte,message,id_vehicule)
            VALUES ('VIDANGE','Vidange à prévoir',NEW.id_vehicule);
        END IF;
    ELSE
        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()
        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE';
    END IF;
    IF NEW.etat_administratif <> 'RETIRE' AND NEW.date_prochaine_visite <= CURDATE() + INTERVAL 15 DAY THEN
        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE') THEN
            INSERT INTO alerte(type_alerte,message,id_vehicule)
            VALUES ('VISITE_TECHNIQUE','Visite technique à prévoir',NEW.id_vehicule);
        END IF;
    ELSE
        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()
        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE';
    END IF;
END$$

DELIMITER ;
