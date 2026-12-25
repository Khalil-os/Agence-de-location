-- Jeu de démonstration Motora. Toutes les identités sont fictives.
-- Exécuter le fichier entier. Aucun ajout si une des neuf tables contient des données.
USE agence_location_v2;
SET NAMES utf8mb4;
START TRANSACTION;
SET @vide = NOT EXISTS (SELECT 1 FROM modele)
        AND NOT EXISTS (SELECT 1 FROM client)
        AND NOT EXISTS (SELECT 1 FROM vehicule)
        AND NOT EXISTS (SELECT 1 FROM contrat)
        AND NOT EXISTS (SELECT 1 FROM etat_des_lieux)
        AND NOT EXISTS (SELECT 1 FROM maintenance)
        AND NOT EXISTS (SELECT 1 FROM penalite)
        AND NOT EXISTS (SELECT 1 FROM facture)
        AND NOT EXISTS (SELECT 1 FROM alerte);
SET @jour = CURDATE();

-- MODELE (8)
INSERT INTO modele (id_modele, marque, nom_modele, categorie, carburant, transmission, nombre_places, tarif_journalier)
SELECT * FROM (
    SELECT 1 AS id_modele, 'Renault' AS marque, 'Clio V' AS nom_modele, 'Citadine' AS categorie, 'ESSENCE' AS carburant, 'MANUELLE' AS transmission, 5 AS nombre_places, 300 AS tarif_journalier
    UNION ALL SELECT 2, 'Dacia', 'Duster', 'SUV', 'DIESEL', 'AUTOMATIQUE', 5, 450
    UNION ALL SELECT 3, 'Peugeot', '208', 'Citadine', 'ESSENCE', 'AUTOMATIQUE', 5, 350
    UNION ALL SELECT 4, 'Volkswagen', 'Golf 8', 'Compacte', 'DIESEL', 'MANUELLE', 5, 550
    UNION ALL SELECT 5, 'Hyundai', 'i10', 'Citadine', 'ESSENCE', 'AUTOMATIQUE', 5, 250
    UNION ALL SELECT 6, 'BMW', 'Série 3', 'Berline', 'DIESEL', 'AUTOMATIQUE', 5, 950
    UNION ALL SELECT 7, 'Dacia', 'Logan', 'Berline', 'ESSENCE', 'MANUELLE', 5, 270
    UNION ALL SELECT 8, 'Hyundai', 'Tucson', 'SUV', 'HYBRIDE', 'AUTOMATIQUE', 5, 650
) AS exemples WHERE @vide;

-- CLIENT (16)
INSERT INTO client (id_client, prenom, nom, numero_piece, telephone, email, adresse, numero_permis, date_obtention_permis, date_expiration_permis)
SELECT * FROM (
    SELECT 1 AS id_client, 'Yassine' AS prenom, 'ElAmrani' AS nom, 'TEST4210' AS numero_piece, '+212600000000' AS telephone, 'yassine@example.org' AS email, 'Casablanca' AS adresse, 'DEMO-9080' AS numero_permis, @jour - INTERVAL 5 YEAR AS date_obtention_permis, @jour + INTERVAL 500 DAY AS date_expiration_permis
    UNION ALL SELECT 2, 'Salma', 'Bennani', 'TEST4211', '+212600000001', 'salma@example.org', 'Rabat', 'DEMO-9081', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 570 DAY
    UNION ALL SELECT 3, 'Mehdi', 'Alaoui', 'TEST4212', '+212600000002', 'mehdi@example.org', 'Marrakech', 'DEMO-9082', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 640 DAY
    UNION ALL SELECT 4, 'Inès', 'Tazi', 'TEST4213', '+212600000003', 'ines@example.org', 'Fès', 'DEMO-9083', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 710 DAY
    UNION ALL SELECT 5, 'Omar', 'Benali', 'TEST4214', '+212600000004', 'omar@example.org', 'Tanger', 'DEMO-9084', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 780 DAY
    UNION ALL SELECT 6, 'Lina', 'Idrissi', 'TEST4215', '+212600000005', 'lina@example.org', 'Casablanca', 'DEMO-9085', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 850 DAY
    UNION ALL SELECT 7, 'Karim', 'Berrada', 'TEST4216', '+212600000006', 'karim@example.org', 'Rabat', 'DEMO-9086', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 920 DAY
    UNION ALL SELECT 8, 'Sara', 'Amrani', 'TEST4217', '+212600000007', 'sara@example.org', 'Marrakech', 'DEMO-9087', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 990 DAY
    UNION ALL SELECT 9, 'Adam', 'Fassi', 'TEST4218', '+212600000008', 'adam@example.org', 'Fès', 'DEMO-9088', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 1060 DAY
    UNION ALL SELECT 10, 'Nora', 'Saadi', 'TEST4219', '+212600000009', 'nora@example.org', 'Tanger', 'DEMO-9089', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 1130 DAY
    UNION ALL SELECT 11, 'Anas', 'ElMansouri', 'TEST4220', '+212600000010', 'anas@example.org', 'Casablanca', 'DEMO-9090', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 1200 DAY
    UNION ALL SELECT 12, 'Aya', 'Lahlou', 'TEST4221', '+212600000011', 'aya@example.org', 'Rabat', 'DEMO-9091', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 1270 DAY
    UNION ALL SELECT 13, 'Rania', 'Tahiri', 'TEST4222', '+212600000012', 'rania@example.org', 'Marrakech', 'DEMO-9092', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 1340 DAY
    UNION ALL SELECT 14, 'Amine', 'Amrani', 'TEST4223', '+212600000013', 'amine@example.org', 'Fès', 'DEMO-9093', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 1410 DAY
    UNION ALL SELECT 15, 'Kenza', 'Naciri', 'TEST4224', '+212600000014', 'kenza@example.org', 'Tanger', 'DEMO-9094', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 1480 DAY
    UNION ALL SELECT 16, 'Adil', 'Benali', 'TEST4225', '+212600000015', 'adil@example.org', 'Casablanca', 'DEMO-9095', @jour - INTERVAL 5 YEAR, @jour + INTERVAL 1550 DAY
) AS exemples WHERE @vide;

-- VEHICULE (16)
INSERT INTO vehicule (id_vehicule, immatriculation, kilometrage_actuel, date_mise_circulation, couleur, km_prochaine_vidange, date_prochaine_visite, id_modele)
SELECT * FROM (
    SELECT 1 AS id_vehicule, '12345 | A | 33' AS immatriculation, 24680 AS kilometrage_actuel, '2024-01-14' AS date_mise_circulation, 'Blanc' AS couleur, 25000 AS km_prochaine_vidange, @jour + INTERVAL 132 DAY AS date_prochaine_visite, 1 AS id_modele
    UNION ALL SELECT 2, '16472 | B | 6', 26030, '2024-02-14', 'Anthracite', 31830, @jour + INTERVAL 133 DAY, 2
    UNION ALL SELECT 3, '20599 | D | 33', 27380, '2024-03-14', 'Bleu', 33180, @jour + INTERVAL 134 DAY, 3
    UNION ALL SELECT 4, '24726 | E | 6', 28730, '2024-04-14', 'Argent', 34530, @jour + INTERVAL 135 DAY, 4
    UNION ALL SELECT 5, '28853 | A | 33', 30080, '2024-05-14', 'Rouge', 35880, @jour + INTERVAL 5 DAY, 5
    UNION ALL SELECT 6, '32980 | B | 6', 31430, '2024-06-14', 'Noir', 37230, @jour + INTERVAL 137 DAY, 6
    UNION ALL SELECT 7, '37107 | D | 33', 32780, '2024-07-14', 'Blanc', 38580, @jour + INTERVAL 138 DAY, 7
    UNION ALL SELECT 8, '41234 | E | 6', 34130, '2024-08-14', 'Bleu nuit', 39930, @jour + INTERVAL 12 DAY, 8
    UNION ALL SELECT 9, '45361 | A | 33', 35480, '2024-01-14', 'Blanc', 41280, @jour + INTERVAL 140 DAY, 1
    UNION ALL SELECT 10, '49488 | B | 6', 36830, '2024-02-14', 'Anthracite', 42630, @jour + INTERVAL 141 DAY, 2
    UNION ALL SELECT 11, '53615 | D | 33', 38180, '2024-03-14', 'Bleu', 43980, @jour + INTERVAL 142 DAY, 3
    UNION ALL SELECT 12, '57742 | E | 6', 39530, '2024-04-14', 'Argent', 45330, @jour + INTERVAL 143 DAY, 4
    UNION ALL SELECT 13, '61869 | A | 33', 40880, '2024-05-14', 'Rouge', 46680, @jour + INTERVAL 144 DAY, 5
    UNION ALL SELECT 14, '65996 | B | 6', 42230, '2024-06-14', 'Noir', 48030, @jour + INTERVAL 145 DAY, 6
    UNION ALL SELECT 15, '70123 | D | 33', 43580, '2024-07-14', 'Blanc', 49380, @jour + INTERVAL 146 DAY, 7
    UNION ALL SELECT 16, '74250 | E | 6', 44930, '2024-08-14', 'Bleu nuit', 50730, @jour + INTERVAL 147 DAY, 8
) AS exemples WHERE @vide;

-- CONTRAT (29)
INSERT INTO contrat (id_contrat, date_creation, date_debut_prevue, date_fin_prevue, tarif_journalier_applique, kilometrage_autorise, tarif_km_supplementaire, tarif_penalite_retard, statut, id_client, id_vehicule)
SELECT * FROM (
    SELECT 1 AS id_contrat, @jour - INTERVAL 6 DAY + INTERVAL 8 HOUR AS date_creation, @jour - INTERVAL 4 DAY + INTERVAL 10 HOUR AS date_debut_prevue, @jour - INTERVAL 1 DAY + INTERVAL 10 HOUR AS date_fin_prevue, 250 AS tarif_journalier_applique, 750 AS kilometrage_autorise, 2 AS tarif_km_supplementaire, 150 AS tarif_penalite_retard, 'CLOTURE' AS statut, 1 AS id_client, 13 AS id_vehicule
    UNION ALL SELECT 2, @jour - INTERVAL 7 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 5 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 2 DAY + INTERVAL 10 HOUR, 950, 750, 2, 150, 'CLOTURE', 2, 14
    UNION ALL SELECT 3, @jour - INTERVAL 8 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 6 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 3 DAY + INTERVAL 10 HOUR, 270, 750, 2, 150, 'CLOTURE', 3, 15
    UNION ALL SELECT 4, @jour - INTERVAL 9 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 7 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 4 DAY + INTERVAL 10 HOUR, 650, 750, 2, 150, 'CLOTURE', 4, 16
    UNION ALL SELECT 5, @jour - INTERVAL 10 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 8 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 5 DAY + INTERVAL 10 HOUR, 250, 750, 2, 150, 'CLOTURE', 5, 13
    UNION ALL SELECT 6, @jour - INTERVAL 11 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 9 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 6 DAY + INTERVAL 10 HOUR, 950, 750, 2, 150, 'CLOTURE', 6, 14
    UNION ALL SELECT 7, @jour - INTERVAL 12 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 10 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 7 DAY + INTERVAL 10 HOUR, 270, 750, 2, 150, 'CLOTURE', 7, 15
    UNION ALL SELECT 8, @jour - INTERVAL 13 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 11 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 8 DAY + INTERVAL 10 HOUR, 650, 750, 2, 150, 'CLOTURE', 8, 16
    UNION ALL SELECT 9, @jour - INTERVAL 14 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 12 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 9 DAY + INTERVAL 10 HOUR, 250, 750, 2, 150, 'CLOTURE', 9, 13
    UNION ALL SELECT 10, @jour - INTERVAL 15 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 13 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 10 DAY + INTERVAL 10 HOUR, 950, 750, 2, 150, 'CLOTURE', 10, 14
    UNION ALL SELECT 11, @jour - INTERVAL 16 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 14 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 11 DAY + INTERVAL 10 HOUR, 270, 750, 2, 150, 'CLOTURE', 11, 15
    UNION ALL SELECT 12, @jour - INTERVAL 17 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 15 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 12 DAY + INTERVAL 10 HOUR, 650, 750, 2, 150, 'CLOTURE', 12, 16
    UNION ALL SELECT 13, @jour - INTERVAL 18 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 16 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 13 DAY + INTERVAL 10 HOUR, 250, 750, 2, 150, 'CLOTURE', 13, 13
    UNION ALL SELECT 14, @jour - INTERVAL 19 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 17 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 14 DAY + INTERVAL 10 HOUR, 950, 750, 2, 150, 'CLOTURE', 14, 14
    UNION ALL SELECT 15, @jour - INTERVAL 20 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 18 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 15 DAY + INTERVAL 10 HOUR, 270, 750, 2, 150, 'CLOTURE', 15, 15
    UNION ALL SELECT 16, @jour - INTERVAL 21 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 19 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 16 DAY + INTERVAL 10 HOUR, 650, 750, 2, 150, 'CLOTURE', 16, 16
    UNION ALL SELECT 17, @jour - INTERVAL 7 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 5 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 1 DAY + INTERVAL 17 HOUR, 450, 1250, 2, 150, 'CLOTURE', 11, 2
    UNION ALL SELECT 18, @jour - INTERVAL 8 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 6 DAY + INTERVAL 10 HOUR, @jour - INTERVAL 3 DAY + INTERVAL 17 HOUR, 550, 1000, 2, 150, 'CLOTURE', 10, 4
    UNION ALL SELECT 19, @jour - INTERVAL 4 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 2 DAY + INTERVAL 8 HOUR, @jour + INTERVAL 1 DAY + INTERVAL 10 HOUR, 300, 1000, 2, 150, 'EN_COURS', 1, 1
    UNION ALL SELECT 20, @jour - INTERVAL 1 DAY + INTERVAL 8 HOUR, @jour + INTERVAL 1 DAY + INTERVAL 10 HOUR, @jour + INTERVAL 4 DAY + INTERVAL 17 HOUR, 450, 1000, 2, 150, 'PLANIFIE', 2, 2
    UNION ALL SELECT 21, @jour - INTERVAL 3 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 1 DAY + INTERVAL 10 HOUR, @jour + INTERVAL 2 DAY + INTERVAL 17 HOUR, 350, 1000, 2, 150, 'EN_COURS', 3, 3
    UNION ALL SELECT 22, LEAST(@jour + INTERVAL 8 HOUR,NOW()), @jour + INTERVAL 2 DAY + INTERVAL 10 HOUR, @jour + INTERVAL 5 DAY + INTERVAL 17 HOUR, 550, 1000, 2, 150, 'PLANIFIE', 4, 4
    UNION ALL SELECT 23, @jour - INTERVAL 5 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 3 DAY + INTERVAL 9 HOUR, @jour + INTERVAL 0 DAY + INTERVAL 16 HOUR, 250, 1000, 2, 150, 'EN_COURS', 5, 5
    UNION ALL SELECT 24, LEAST(@jour + INTERVAL 8 HOUR,NOW()), @jour + INTERVAL 2 DAY + INTERVAL 10 HOUR, @jour + INTERVAL 4 DAY + INTERVAL 17 HOUR, 250, 750, 2, 150, 'PLANIFIE', 6, 5
    UNION ALL SELECT 25, @jour - INTERVAL 6 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 4 DAY + INTERVAL 9 HOUR, @jour + INTERVAL 0 DAY + INTERVAL 19 HOUR, 950, 1250, 2, 150, 'EN_COURS', 7, 6
    UNION ALL SELECT 26, @jour - INTERVAL 3 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 1 DAY + INTERVAL 10 HOUR, @jour + INTERVAL 3 DAY + INTERVAL 17 HOUR, 270, 1250, 2, 150, 'EN_COURS', 8, 7
    UNION ALL SELECT 27, @jour - INTERVAL 4 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 2 DAY + INTERVAL 10 HOUR, @jour + INTERVAL 2 DAY + INTERVAL 17 HOUR, 300, 1250, 2, 150, 'EN_COURS', 9, 9
    UNION ALL SELECT 28, @jour - INTERVAL 8 DAY + INTERVAL 8 HOUR, @jour - INTERVAL 6 DAY + INTERVAL 10 HOUR, @jour + INTERVAL 1 DAY + INTERVAL 17 HOUR, 350, 2000, 2, 150, 'EN_COURS', 10, 11
    UNION ALL SELECT 29, @jour - INTERVAL 1 DAY + INTERVAL 8 HOUR, @jour + INTERVAL 1 DAY + INTERVAL 10 HOUR, @jour + INTERVAL 3 DAY + INTERVAL 17 HOUR, 550, 750, 2, 150, 'PLANIFIE', 12, 12
) AS exemples WHERE @vide;

-- ETAT_DES_LIEUX (43)
INSERT INTO etat_des_lieux (type_etat, date_heure, kilometrage, niveau_carburant, etat_exterieur, etat_interieur, id_contrat)
SELECT * FROM (
    SELECT 'DEPART' AS type_etat, @jour - INTERVAL 4 DAY + INTERVAL 10 HOUR AS date_heure, 40650 AS kilometrage, 95 AS niveau_carburant, 'Bon état' AS etat_exterieur, 'Bon état' AS etat_interieur, 1 AS id_contrat
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 1 DAY + INTERVAL 13 HOUR, 40880, 70, 'Bon état', 'Bon état', 1
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 5 DAY + INTERVAL 10 HOUR, 41434, 95, 'Bon état', 'Bon état', 2
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 2 DAY + INTERVAL 10 HOUR, 42230, 70, 'Bon état', 'Bon état', 2
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 6 DAY + INTERVAL 10 HOUR, 43350, 95, 'Bon état', 'Bon état', 3
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 3 DAY + INTERVAL 10 HOUR, 43580, 70, 'Bon état', 'Bon état', 3
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 7 DAY + INTERVAL 10 HOUR, 44700, 95, 'Bon état', 'Bon état', 4
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 4 DAY + INTERVAL 10 HOUR, 44930, 70, 'Bon état', 'Bon état', 4
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 8 DAY + INTERVAL 10 HOUR, 40420, 95, 'Bon état', 'Bon état', 5
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 5 DAY + INTERVAL 10 HOUR, 40650, 70, 'Bon état', 'Bon état', 5
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 9 DAY + INTERVAL 10 HOUR, 40634, 95, 'Bon état', 'Bon état', 6
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 6 DAY + INTERVAL 13 HOUR, 41434, 70, 'Bon état', 'Bon état', 6
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 10 DAY + INTERVAL 10 HOUR, 43120, 95, 'Bon état', 'Bon état', 7
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 7 DAY + INTERVAL 10 HOUR, 43350, 70, 'Bon état', 'Bon état', 7
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 11 DAY + INTERVAL 10 HOUR, 44470, 95, 'Bon état', 'Bon état', 8
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 8 DAY + INTERVAL 10 HOUR, 44700, 70, 'Bon état', 'Bon état', 8
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 12 DAY + INTERVAL 10 HOUR, 40190, 95, 'Bon état', 'Bon état', 9
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 9 DAY + INTERVAL 10 HOUR, 40420, 70, 'Bon état', 'Bon état', 9
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 13 DAY + INTERVAL 10 HOUR, 39830, 95, 'Bon état', 'Bon état', 10
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 10 DAY + INTERVAL 10 HOUR, 40634, 70, 'Bon état', 'Bon état', 10
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 14 DAY + INTERVAL 10 HOUR, 42890, 95, 'Bon état', 'Bon état', 11
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 11 DAY + INTERVAL 13 HOUR, 43120, 70, 'Bon état', 'Bon état', 11
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 15 DAY + INTERVAL 10 HOUR, 44240, 95, 'Bon état', 'Bon état', 12
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 12 DAY + INTERVAL 10 HOUR, 44470, 70, 'Bon état', 'Bon état', 12
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 16 DAY + INTERVAL 10 HOUR, 39960, 95, 'Bon état', 'Bon état', 13
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 13 DAY + INTERVAL 10 HOUR, 40190, 70, 'Bon état', 'Bon état', 13
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 17 DAY + INTERVAL 10 HOUR, 39022, 95, 'Bon état', 'Bon état', 14
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 14 DAY + INTERVAL 10 HOUR, 39830, 70, 'Bon état', 'Bon état', 14
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 18 DAY + INTERVAL 10 HOUR, 42660, 95, 'Bon état', 'Bon état', 15
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 15 DAY + INTERVAL 10 HOUR, 42890, 70, 'Bon état', 'Bon état', 15
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 19 DAY + INTERVAL 10 HOUR, 44010, 95, 'Bon état', 'Bon état', 16
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 16 DAY + INTERVAL 13 HOUR, 44240, 70, 'Bon état', 'Bon état', 16
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 5 DAY + INTERVAL 10 HOUR, 25800, 95, 'Bon état', 'Bon état', 17
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 1 DAY + INTERVAL 17 HOUR, 26030, 70, 'Bon état', 'Bon état', 17
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 6 DAY + INTERVAL 10 HOUR, 28500, 95, 'Bon état', 'Bon état', 18
    UNION ALL SELECT 'RETOUR', @jour - INTERVAL 3 DAY + INTERVAL 17 HOUR, 28730, 70, 'Bon état', 'Bon état', 18
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 2 DAY + INTERVAL 8 HOUR, 24680, 95, 'Bon état', 'Bon état', 19
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 1 DAY + INTERVAL 10 HOUR, 27380, 95, 'Bon état', 'Bon état', 21
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 3 DAY + INTERVAL 9 HOUR, 30080, 95, 'Bon état', 'Bon état', 23
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 4 DAY + INTERVAL 9 HOUR, 31430, 95, 'Bon état', 'Bon état', 25
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 1 DAY + INTERVAL 10 HOUR, 32780, 95, 'Bon état', 'Bon état', 26
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 2 DAY + INTERVAL 10 HOUR, 35480, 95, 'Bon état', 'Bon état', 27
    UNION ALL SELECT 'DEPART', @jour - INTERVAL 6 DAY + INTERVAL 10 HOUR, 38180, 95, 'Bon état', 'Bon état', 28
) AS exemples WHERE @vide;

-- PENALITE : dérivées des relevés réels des contrats clôturés.
INSERT INTO penalite (type_penalite, quantite, montant_unitaire, id_contrat)
SELECT 'RETARD', CEIL(TIMESTAMPDIFF(SECOND,c.date_fin_prevue,r.date_heure)/86400),
       c.tarif_penalite_retard,c.id_contrat
FROM contrat c JOIN etat_des_lieux r ON r.id_contrat=c.id_contrat AND r.type_etat='RETOUR'
WHERE @vide AND c.statut='CLOTURE' AND r.date_heure > c.date_fin_prevue;
INSERT INTO penalite (type_penalite, quantite, montant_unitaire, id_contrat)
SELECT 'KILOMETRAGE',r.kilometrage-d.kilometrage-c.kilometrage_autorise,
       c.tarif_km_supplementaire,c.id_contrat
FROM contrat c JOIN etat_des_lieux d ON d.id_contrat=c.id_contrat AND d.type_etat='DEPART'
JOIN etat_des_lieux r ON r.id_contrat=c.id_contrat AND r.type_etat='RETOUR'
WHERE @vide AND c.statut='CLOTURE' AND r.kilometrage-d.kilometrage>c.kilometrage_autorise;

-- FACTURE : les identités et montants sont figés. Dates de paiement fictives.
INSERT INTO facture (numero_facture,date_emission,statut_paiement,date_paiement,id_contrat,
  nom_client_facture,vehicule_facture,jours_factures,jours_retard,km_supplementaires,
  montant_location,montant_retard,montant_km)
SELECT CONCAT('FAC-DEMO-',c.id_contrat),r.date_heure,
  CASE WHEN c.id_contrat IN (1,17) THEN 'NON_PAYEE' ELSE 'PAYEE' END,
  CASE WHEN c.id_contrat IN (1,17) THEN NULL ELSE r.date_heure END,c.id_contrat,
  CONCAT(cl.prenom,' ',cl.nom,' · CIN / CNIE ',cl.numero_piece), CONCAT(m.marque,' ',m.nom_modele,' · ',v.immatriculation),
  CEIL(TIMESTAMPDIFF(SECOND,c.date_debut_prevue,c.date_fin_prevue)/86400),
  COALESCE(pr.quantite,0),COALESCE(pk.quantite,0),
  CEIL(TIMESTAMPDIFF(SECOND,c.date_debut_prevue,c.date_fin_prevue)/86400)*c.tarif_journalier_applique,
  COALESCE(pr.quantite*pr.montant_unitaire,0),COALESCE(pk.quantite*pk.montant_unitaire,0)
FROM contrat c JOIN client cl USING(id_client) JOIN vehicule v USING(id_vehicule) JOIN modele m USING(id_modele)
JOIN etat_des_lieux r ON r.id_contrat=c.id_contrat AND r.type_etat='RETOUR'
LEFT JOIN penalite pr ON pr.id_contrat=c.id_contrat AND pr.type_penalite='RETARD'
LEFT JOIN penalite pk ON pk.id_contrat=c.id_contrat AND pk.type_penalite='KILOMETRAGE'
WHERE @vide AND c.statut='CLOTURE';

-- MAINTENANCE (3)
INSERT INTO maintenance (type_maintenance,date_debut,date_fin_prevue,date_debut_reelle,statut,id_vehicule,description)
SELECT * FROM (
    SELECT 'VIDANGE' AS type_maintenance, @jour - INTERVAL 1 DAY + INTERVAL 10 HOUR AS date_debut,
      @jour + INTERVAL 1 DAY + INTERVAL 12 HOUR AS date_fin_prevue, @jour - INTERVAL 1 DAY + INTERVAL 10 HOUR AS date_debut_reelle,
      'EN_COURS' AS statut,4 AS id_vehicule,'Huile et filtre' AS description
    UNION ALL SELECT 'REPARATION',@jour - INTERVAL 1 DAY + INTERVAL 10 HOUR,@jour + INTERVAL 1 DAY + INTERVAL 12 HOUR,
      @jour - INTERVAL 1 DAY + INTERVAL 10 HOUR,'EN_COURS',10,'Remplacement du pare-brise'
    UNION ALL SELECT 'VISITE_TECHNIQUE',@jour + INTERVAL 5 DAY + INTERVAL 10 HOUR,@jour + INTERVAL 5 DAY + INTERVAL 14 HOUR,
      NULL,'PLANIFIEE',8,'Contrôle périodique'
) AS exemples WHERE @vide;

-- Si les triggers sont déjà présents, ils ont créé ces alertes.
INSERT INTO alerte(type_alerte, message, id_vehicule)
SELECT 'VIDANGE', 'Vidange à prévoir', v.id_vehicule FROM vehicule v
WHERE @vide AND v.km_prochaine_vidange <= v.kilometrage_actuel + 500
AND NOT EXISTS (SELECT 1 FROM alerte a WHERE a.id_vehicule=v.id_vehicule AND a.type_alerte='VIDANGE');
INSERT INTO alerte(type_alerte, message, id_vehicule)
SELECT 'VISITE_TECHNIQUE', 'Visite technique à prévoir', v.id_vehicule FROM vehicule v
WHERE @vide AND v.date_prochaine_visite <= CURDATE() + INTERVAL 15 DAY
AND NOT EXISTS (SELECT 1 FROM alerte a WHERE a.id_vehicule=v.id_vehicule AND a.type_alerte='VISITE_TECHNIQUE');
COMMIT;
