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
DROP TRIGGER IF EXISTS motora_client_insert;
DROP TRIGGER IF EXISTS motora_client_update;
DROP TRIGGER IF EXISTS motora_contrat_insert;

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

-- Contrôles de base en SQL, y compris pour les écritures directes.
-- Les règles de numérotation nationales complètes sont validées par l'application.
CREATE TRIGGER motora_client_insert
BEFORE INSERT ON client FOR EACH ROW
BEGIN
    IF NOT (REGEXP_LIKE(NEW.nom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')
        AND REGEXP_LIKE(NEW.prenom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')
        AND CHAR_LENGTH(NEW.telephone) <= 16
        AND REGEXP_LIKE(NEW.telephone, CONCAT('^[+](1|7|20|27|30|31|32|33|34|36|39|40|41|43|44|45|46|47|48|49|51|52|53|54|55|56|57|58|60|61|62|63|64|65|66|81|82|84|86|90|91|92|93|94|95|98|211|212|213|216|218|220|221|222|223|224|225|226|227|228|229|230|231|232|233|234|235|236|237|238|239|240|241|242|243|244|245|246|247|248|249|250|251|252|253|254|255|256|257|258|260|261|262|263|264|265|266|267|268|269|290|291|297|298|299|350|351|352|353|354|355|356|357|358|359|370|371|372|373|374|375|376|377|378|380|381|382|383|385|386|387|389|420|421|423|500|501|502|503|504|505|506|507|508|509|590|591|592|593|594|595|596|597|598|599|670|672|673|674|675|676|677|678|679|680|681|682|683|685|686|687|688|689|690|691|692|850|852|853|855|856|880|886|960|961|962|963|964|965|966|967|968|970|971|972|973|974|975|976|977|992|993|994|995|996|998)[0-9]+', CHAR(92 USING utf8mb4), 'z'), 'c')) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Nom, prenom ou telephone international invalide';
    END IF;
    IF NEW.date_obtention_permis IS NULL OR NEW.date_obtention_permis > CURDATE()
        OR NEW.date_expiration_permis <= NEW.date_obtention_permis THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Dates du permis invalides';
    END IF;
    IF DATE_ADD(NEW.date_obtention_permis, INTERVAL 2 YEAR) > CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Inscription refusee : 2 ans de permis requis';
    END IF;
END$$

CREATE TRIGGER motora_client_update
BEFORE UPDATE ON client FOR EACH ROW
BEGIN
    DECLARE invalides INT DEFAULT 0;
    IF NOT (REGEXP_LIKE(NEW.nom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')
        AND REGEXP_LIKE(NEW.prenom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')
        AND CHAR_LENGTH(NEW.telephone) <= 16
        AND REGEXP_LIKE(NEW.telephone, CONCAT('^[+](1|7|20|27|30|31|32|33|34|36|39|40|41|43|44|45|46|47|48|49|51|52|53|54|55|56|57|58|60|61|62|63|64|65|66|81|82|84|86|90|91|92|93|94|95|98|211|212|213|216|218|220|221|222|223|224|225|226|227|228|229|230|231|232|233|234|235|236|237|238|239|240|241|242|243|244|245|246|247|248|249|250|251|252|253|254|255|256|257|258|260|261|262|263|264|265|266|267|268|269|290|291|297|298|299|350|351|352|353|354|355|356|357|358|359|370|371|372|373|374|375|376|377|378|380|381|382|383|385|386|387|389|420|421|423|500|501|502|503|504|505|506|507|508|509|590|591|592|593|594|595|596|597|598|599|670|672|673|674|675|676|677|678|679|680|681|682|683|685|686|687|688|689|690|691|692|850|852|853|855|856|880|886|960|961|962|963|964|965|966|967|968|970|971|972|973|974|975|976|977|992|993|994|995|996|998)[0-9]+', CHAR(92 USING utf8mb4), 'z'), 'c')) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Nom, prenom ou telephone international invalide';
    END IF;
    IF NEW.date_obtention_permis IS NULL OR NEW.date_obtention_permis > CURDATE()
        OR NEW.date_expiration_permis <= NEW.date_obtention_permis THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Dates du permis invalides';
    END IF;
    IF DATE_ADD(NEW.date_obtention_permis, INTERVAL 2 YEAR) > CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Inscription refusee : 2 ans de permis requis';
    END IF;
    SELECT COUNT(*) INTO invalides FROM contrat
        WHERE id_client=OLD.id_client AND statut IN ('PLANIFIE','EN_COURS')
        AND (DATE_ADD(NEW.date_obtention_permis, INTERVAL 2 YEAR) IS NULL
          OR DATE_ADD(NEW.date_obtention_permis, INTERVAL 2 YEAR) > DATE(date_debut_prevue)
          OR NEW.date_expiration_permis < DATE(date_fin_prevue)) FOR UPDATE;
    IF invalides > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Permis incompatible avec un contrat engage';
    END IF;
END$$

CREATE TRIGGER motora_contrat_insert
BEFORE INSERT ON contrat FOR EACH ROW
BEGIN
    DECLARE permis_obtention DATE;
    DECLARE permis_expiration DATE;
    DECLARE profil_valide BOOLEAN DEFAULT FALSE;
    -- Une nouvelle planification ne peut pas commencer avant la date du jour.
    -- Les contrats historiques du jeu de démonstration restent importables.
    IF NEW.statut='PLANIFIE' AND DATE(NEW.date_debut_prevue) < CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Date de debut de location anterieure a la date du jour';
    END IF;
        SELECT date_obtention_permis, date_expiration_permis,
            (REGEXP_LIKE(nom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')
        AND REGEXP_LIKE(prenom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')
        AND CHAR_LENGTH(telephone) <= 16
        AND REGEXP_LIKE(telephone, CONCAT('^[+](1|7|20|27|30|31|32|33|34|36|39|40|41|43|44|45|46|47|48|49|51|52|53|54|55|56|57|58|60|61|62|63|64|65|66|81|82|84|86|90|91|92|93|94|95|98|211|212|213|216|218|220|221|222|223|224|225|226|227|228|229|230|231|232|233|234|235|236|237|238|239|240|241|242|243|244|245|246|247|248|249|250|251|252|253|254|255|256|257|258|260|261|262|263|264|265|266|267|268|269|290|291|297|298|299|350|351|352|353|354|355|356|357|358|359|370|371|372|373|374|375|376|377|378|380|381|382|383|385|386|387|389|420|421|423|500|501|502|503|504|505|506|507|508|509|590|591|592|593|594|595|596|597|598|599|670|672|673|674|675|676|677|678|679|680|681|682|683|685|686|687|688|689|690|691|692|850|852|853|855|856|880|886|960|961|962|963|964|965|966|967|968|970|971|972|973|974|975|976|977|992|993|994|995|996|998)[0-9]+', CHAR(92 USING utf8mb4), 'z'), 'c'))
        INTO permis_obtention, permis_expiration, profil_valide
        FROM client WHERE id_client=NEW.id_client FOR UPDATE;
        IF NOT profil_valide OR permis_obtention IS NULL OR permis_expiration IS NULL
            OR permis_obtention > CURDATE() OR permis_expiration <= permis_obtention
            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) IS NULL
            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) > CURDATE()
            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) > DATE(NEW.date_debut_prevue)
            OR permis_expiration < DATE(NEW.date_fin_prevue) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Client ou permis incompatible avec la periode de location';
        END IF;
END$$

CREATE TRIGGER motora_contrat_guard
BEFORE UPDATE ON contrat FOR EACH ROW
BEGIN
    DECLARE permis_obtention DATE;
    DECLARE permis_expiration DATE;
    DECLARE profil_valide BOOLEAN DEFAULT FALSE;
    -- Contrôle lors d'une modification de planification, sans bloquer départ, retour ou annulation.
    IF NEW.statut='PLANIFIE' AND DATE(NEW.date_debut_prevue) < CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Date de debut de location anterieure a la date du jour';
    END IF;
    -- Une clôture ou annulation reste possible pour ne pas bloquer un retour réel.
    IF NEW.statut IN ('PLANIFIE','EN_COURS') THEN
        SELECT date_obtention_permis, date_expiration_permis,
            (REGEXP_LIKE(nom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')
        AND REGEXP_LIKE(prenom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')
        AND CHAR_LENGTH(telephone) <= 16
        AND REGEXP_LIKE(telephone, CONCAT('^[+](1|7|20|27|30|31|32|33|34|36|39|40|41|43|44|45|46|47|48|49|51|52|53|54|55|56|57|58|60|61|62|63|64|65|66|81|82|84|86|90|91|92|93|94|95|98|211|212|213|216|218|220|221|222|223|224|225|226|227|228|229|230|231|232|233|234|235|236|237|238|239|240|241|242|243|244|245|246|247|248|249|250|251|252|253|254|255|256|257|258|260|261|262|263|264|265|266|267|268|269|290|291|297|298|299|350|351|352|353|354|355|356|357|358|359|370|371|372|373|374|375|376|377|378|380|381|382|383|385|386|387|389|420|421|423|500|501|502|503|504|505|506|507|508|509|590|591|592|593|594|595|596|597|598|599|670|672|673|674|675|676|677|678|679|680|681|682|683|685|686|687|688|689|690|691|692|850|852|853|855|856|880|886|960|961|962|963|964|965|966|967|968|970|971|972|973|974|975|976|977|992|993|994|995|996|998)[0-9]+', CHAR(92 USING utf8mb4), 'z'), 'c'))
        INTO permis_obtention, permis_expiration, profil_valide
        FROM client WHERE id_client=NEW.id_client FOR UPDATE;
        IF NOT profil_valide OR permis_obtention IS NULL OR permis_expiration IS NULL
            OR permis_obtention > CURDATE() OR permis_expiration <= permis_obtention
            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) IS NULL
            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) > CURDATE()
            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) > DATE(NEW.date_debut_prevue)
            OR permis_expiration < DATE(NEW.date_fin_prevue) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Client ou permis incompatible avec la periode de location';
        END IF;
    END IF;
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
