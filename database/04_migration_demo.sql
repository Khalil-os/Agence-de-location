-- Uniquement les 16 identités fictives des anciens jeux Motora.
-- Une date réelle manquante reste inconnue. Aucun effacement de client ou contrat.
USE agence_location_v2;
SET NAMES utf8mb4;
UPDATE client c JOIN (
    SELECT 1 AS id_demo, 'Yassine' AS prenom_demo, 'El Amrani' AS nom_demo, 'TEST4210' AS cin_demo, '0600000000' AS tel_demo, 'yassine@example.org' AS email_demo, 'DEMO-9080' AS permis_demo
    UNION ALL SELECT 2 AS id_demo, 'Salma' AS prenom_demo, 'Bennani' AS nom_demo, 'TEST4211' AS cin_demo, '0600000001' AS tel_demo, 'salma@example.org' AS email_demo, 'DEMO-9081' AS permis_demo
    UNION ALL SELECT 3 AS id_demo, 'Mehdi' AS prenom_demo, 'Alaoui' AS nom_demo, 'TEST4212' AS cin_demo, '0600000002' AS tel_demo, 'mehdi@example.org' AS email_demo, 'DEMO-9082' AS permis_demo
    UNION ALL SELECT 4 AS id_demo, 'Inès' AS prenom_demo, 'Tazi' AS nom_demo, 'TEST4213' AS cin_demo, '0600000003' AS tel_demo, 'ines@example.org' AS email_demo, 'DEMO-9083' AS permis_demo
    UNION ALL SELECT 5 AS id_demo, 'Omar' AS prenom_demo, 'Benali' AS nom_demo, 'TEST4214' AS cin_demo, '0600000004' AS tel_demo, 'omar@example.org' AS email_demo, 'DEMO-9084' AS permis_demo
    UNION ALL SELECT 6 AS id_demo, 'Lina' AS prenom_demo, 'Idrissi' AS nom_demo, 'TEST4215' AS cin_demo, '0600000005' AS tel_demo, 'lina@example.org' AS email_demo, 'DEMO-9085' AS permis_demo
    UNION ALL SELECT 7 AS id_demo, 'Karim' AS prenom_demo, 'Berrada' AS nom_demo, 'TEST4216' AS cin_demo, '0600000006' AS tel_demo, 'karim@example.org' AS email_demo, 'DEMO-9086' AS permis_demo
    UNION ALL SELECT 8 AS id_demo, 'Sara' AS prenom_demo, 'Amrani' AS nom_demo, 'TEST4217' AS cin_demo, '0600000007' AS tel_demo, 'sara@example.org' AS email_demo, 'DEMO-9087' AS permis_demo
    UNION ALL SELECT 9 AS id_demo, 'Adam' AS prenom_demo, 'Fassi' AS nom_demo, 'TEST4218' AS cin_demo, '0600000008' AS tel_demo, 'adam@example.org' AS email_demo, 'DEMO-9088' AS permis_demo
    UNION ALL SELECT 10 AS id_demo, 'Nora' AS prenom_demo, 'Saadi' AS nom_demo, 'TEST4219' AS cin_demo, '0600000009' AS tel_demo, 'nora@example.org' AS email_demo, 'DEMO-9089' AS permis_demo
    UNION ALL SELECT 11 AS id_demo, 'Anas' AS prenom_demo, 'El Mansouri' AS nom_demo, 'TEST4220' AS cin_demo, '0600000010' AS tel_demo, 'anas@example.org' AS email_demo, 'DEMO-9090' AS permis_demo
    UNION ALL SELECT 12 AS id_demo, 'Aya' AS prenom_demo, 'Lahlou' AS nom_demo, 'TEST4221' AS cin_demo, '0600000011' AS tel_demo, 'aya@example.org' AS email_demo, 'DEMO-9091' AS permis_demo
    UNION ALL SELECT 13 AS id_demo, 'Rania' AS prenom_demo, 'Tahiri' AS nom_demo, 'TEST4222' AS cin_demo, '0600000012' AS tel_demo, 'rania@example.org' AS email_demo, 'DEMO-9092' AS permis_demo
    UNION ALL SELECT 14 AS id_demo, 'Amine' AS prenom_demo, 'Amrani' AS nom_demo, 'TEST4223' AS cin_demo, '0600000013' AS tel_demo, 'amine@example.org' AS email_demo, 'DEMO-9093' AS permis_demo
    UNION ALL SELECT 15 AS id_demo, 'Kenza' AS prenom_demo, 'Naciri' AS nom_demo, 'TEST4224' AS cin_demo, '0600000014' AS tel_demo, 'kenza@example.org' AS email_demo, 'DEMO-9094' AS permis_demo
    UNION ALL SELECT 16 AS id_demo, 'Adil' AS prenom_demo, 'Benali' AS nom_demo, 'TEST4225' AS cin_demo, '0600000015' AS tel_demo, 'adil@example.org' AS email_demo, 'DEMO-9095' AS permis_demo
) d ON c.id_client=d.id_demo AND c.type_piece='CIN_CNIE' AND c.numero_piece=d.cin_demo AND c.numero_permis=d.permis_demo
    AND c.email=d.email_demo AND c.prenom=d.prenom_demo
    AND c.nom IN (d.nom_demo,REPLACE(d.nom_demo,' ',''))
    AND c.telephone IN (d.tel_demo, CONCAT('+212',SUBSTRING(d.tel_demo,2)))
SET c.nom=REPLACE(d.nom_demo,' ',''),
    c.telephone=CONCAT('+212',SUBSTRING(d.tel_demo,2)),
    c.date_obtention_permis=COALESCE(c.date_obtention_permis,'2015-01-01')
WHERE (c.date_obtention_permis IS NULL OR c.telephone=d.tel_demo OR c.nom LIKE '% %')
  AND DATE_ADD(COALESCE(c.date_obtention_permis,'2015-01-01'),INTERVAL 2 YEAR)<=CURDATE()
  AND c.date_expiration_permis>COALESCE(c.date_obtention_permis,'2015-01-01');
UPDATE etat_des_lieux e JOIN facture f ON f.id_contrat=e.id_contrat
SET e.etat_interieur='Bon état'
WHERE e.id_contrat BETWEEN 1 AND 18 AND f.numero_facture=CONCAT('FAC-DEMO-',e.id_contrat)
  AND e.type_etat='RETOUR' AND e.etat_interieur='Propre' AND e.etat_exterieur='Bon état';
