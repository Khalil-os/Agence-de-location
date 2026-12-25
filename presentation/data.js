// Motora · règles, dictionnaire et schéma MySQL.
const reference = {
 "tables": {
  "MODELE": {
   "cols": [
    [
     "id_modele",
     "Identifiant du modèle (ou référence au modèle)",
     "INT",
     "PRIMARY KEY AUTO_INCREMENT"
    ],
    [
     "marque",
     "Constructeur du modèle",
     "VARCHAR(50)",
     "NOT NULL"
    ],
    [
     "nom_modele",
     "Désignation commerciale",
     "VARCHAR(80)",
     "NOT NULL"
    ],
    [
     "categorie",
     "Catégorie commerciale",
     "VARCHAR(40)",
     "NOT NULL"
    ],
    [
     "carburant",
     "Énergie utilisée",
     "ENUM('ESSENCE', 'DIESEL', 'ELECTRIQUE', 'HYBRIDE')",
     "NOT NULL"
    ],
    [
     "transmission",
     "Type de boîte",
     "ENUM('MANUELLE', 'AUTOMATIQUE')",
     "NOT NULL"
    ],
    [
     "nombre_places",
     "Capacité en personnes",
     "TINYINT UNSIGNED",
     "NOT NULL CHECK (nombre_places > 0)"
    ],
    [
     "tarif_journalier",
     "Prix catalogue par 24 h, MAD",
     "DECIMAL(10,2)",
     "NOT NULL CHECK (tarif_journalier > 0)"
    ]
   ],
   "rules": []
  },
  "CLIENT": {
   "cols": [
    [
     "id_client",
     "Identifiant du client (ou référence au client)",
     "INT",
     "PRIMARY KEY AUTO_INCREMENT"
    ],
    [
     "nom",
     "Nom de famille",
     "VARCHAR(20)",
     "NOT NULL ; 1 à 20 lettres Unicode (RG27, triggers)"
    ],
    [
     "prenom",
     "Prénom",
     "VARCHAR(20)",
     "NOT NULL ; 1 à 20 lettres Unicode (RG27, triggers)"
    ],
    [
     "type_piece",
     "CIN / CNIE, passeport ou carte d’identité internationale",
     "ENUM('CIN_CNIE', 'PASSEPORT', 'CARTE_INTERNATIONALE')",
     "NOT NULL DEFAULT 'CIN_CNIE'"
    ],
    [
     "numero_piece",
     "Numéro de pièce avec ses zéros initiaux",
     "VARCHAR(30)",
     "NOT NULL · 1 à 30 caractères · UNIQUE avec type_piece"
    ],
    [
     "telephone",
     "Indicatif international et numéro national en E.164",
     "VARCHAR(16)",
     "NOT NULL ; + et 15 chiffres maximum (RG28), plan national validé en Python"
    ],
    [
     "email",
     "Adresse électronique",
     "VARCHAR(150)",
     "Facultatif"
    ],
    [
     "adresse",
     "Adresse du client",
     "VARCHAR(255)",
     "Facultatif"
    ],
    [
     "numero_permis",
     "Identifiant du permis (sensible)",
     "VARCHAR(30)",
     "NOT NULL UNIQUE"
    ],
    [
     "date_obtention_permis",
     "Date de délivrance initiale, non future",
     "DATE",
     "NOT NULL (nouveau schéma) ; obtention + 2 ans ≤ aujourd’hui (RG09)"
    ],
    [
     "date_expiration_permis",
     "Dernier jour de validité du permis inclus",
     "DATE",
     "NOT NULL ; expiration > obtention et ≥ jour de fin prévue (RG09)"
    ]
   ],
   "rules": [
    "RG02. Le couple (type_piece, numero_piece) est unique. Le permis conserve sa propre contrainte d’unicité.",
    "Nom/prénom : 1 à 20 lettres Unicode, sans chiffres, espaces ni ponctuation. Téléphone international E.164 ; indicatif et plan national contrôlés par le serveur.",
    "Obtention <= date du jour ; expiration > obtention. Migration v2 : obtention peut rester NULL sur une fiche historique non régularisée, sans autoriser nouvelle location.",
    "RG09 : obtention + 2 années calendaires ≤ aujourd’hui dès l’inscription ou la modification.",
    "Une fiche ancienne non conforme est à régulariser avant une nouvelle location ou un départ (RG29)."
   ]
  },
  "VEHICULE": {
   "cols": [
    [
     "id_vehicule",
     "Identifiant du véhicule (ou référence au véhicule)",
     "INT",
     "PRIMARY KEY AUTO_INCREMENT"
    ],
    [
     "immatriculation",
     "Plaque unique",
     "VARCHAR(20)",
     "NOT NULL UNIQUE"
    ],
    [
     "kilometrage_actuel",
     "Dernier compteur mémorisé, km",
     "INT",
     "NOT NULL CHECK (kilometrage_actuel >= 0)"
    ],
    [
     "date_mise_circulation",
     "Date de première circulation",
     "DATE",
     "NOT NULL"
    ],
    [
     "couleur",
     "Couleur physique",
     "VARCHAR(30)",
     "NOT NULL"
    ],
    [
     "etat_administratif",
     "Activation, suspension ou retrait",
     "ENUM('ACTIF', 'SUSPENDU', 'RETIRE')",
     "NOT NULL DEFAULT 'ACTIF'"
    ],
    [
     "km_prochaine_vidange",
     "Seuil kilométrique de vidange, km",
     "INT",
     "NOT NULL CHECK (km_prochaine_vidange >= 0)"
    ],
    [
     "date_prochaine_visite",
     "Échéance de la visite technique",
     "DATE",
     "Facultatif"
    ],
    [
     "reparation_requise",
     "Remise en état exigée avant nouvelle location",
     "TINYINT",
     "NOT NULL DEFAULT 0 CHECK (reparation_requise IN (0,1))"
    ],
    [
     "id_modele",
     "Identifiant du modèle (ou référence au modèle)",
     "INT",
     "FK · NOT NULL"
    ]
   ],
   "rules": [
    "FK id_modele → modele.id_modele, ON DELETE RESTRICT / ON UPDATE RESTRICT."
   ]
  },
  "CONTRAT": {
   "cols": [
    [
     "id_contrat",
     "Identifiant du contrat (ou référence au contrat)",
     "INT",
     "PRIMARY KEY AUTO_INCREMENT"
    ],
    [
     "date_creation",
     "Horodatage de création",
     "DATETIME",
     "NOT NULL DEFAULT CURRENT_TIMESTAMP"
    ],
    [
     "date_debut_prevue",
     "Début réservé inclus, à partir d’aujourd’hui",
     "DATETIME",
     "NOT NULL ; DATE(début) ≥ CURDATE() si PLANIFIE (RG07, triggers INSERT/UPDATE)"
    ],
    [
     "date_fin_prevue",
     "Fin prévue exclue (heure), jour couvert par le permis",
     "DATETIME",
     "NOT NULL ; fin > début, fin future au moment de la planification (RG07, RG09)"
    ],
    [
     "tarif_journalier_applique",
     "Tarif contractuel par jour, MAD",
     "DECIMAL(10,2)",
     "NOT NULL CHECK (tarif_journalier_applique > 0)"
    ],
    [
     "kilometrage_autorise",
     "Forfait sur la totalité du contrat, km",
     "INT",
     "NOT NULL CHECK (kilometrage_autorise >= 0)"
    ],
    [
     "tarif_km_supplementaire",
     "Prix par km excédentaire, MAD",
     "DECIMAL(10,2)",
     "NOT NULL CHECK (tarif_km_supplementaire >= 0)"
    ],
    [
     "tarif_penalite_retard",
     "Prix par tranche de 24 h de retard, MAD",
     "DECIMAL(10,2)",
     "NOT NULL CHECK (tarif_penalite_retard >= 0)"
    ],
    [
     "statut",
     "État du cycle de vie (domaine propre à la table)",
     "ENUM('PLANIFIE', 'EN_COURS', 'CLOTURE', 'ANNULE')",
     "NOT NULL DEFAULT 'PLANIFIE'"
    ],
    [
     "id_client",
     "Identifiant du client (ou référence au client)",
     "INT",
     "FK · NOT NULL"
    ],
    [
     "id_vehicule",
     "Identifiant du véhicule (ou référence au véhicule)",
     "INT",
     "FK · NOT NULL"
    ]
   ],
   "rules": [
    "FK id_client → client.id_client, ON DELETE RESTRICT / ON UPDATE RESTRICT.",
    "FK id_vehicule → vehicule.id_vehicule, ON DELETE RESTRICT / ON UPDATE RESTRICT.",
    "Fin prévue strictement supérieure au début; index de disponibilité sur véhicule et dates.",
    "RG07 : pour un contrat planifié créé ou modifié, DATE(date_debut_prevue) ≥ CURDATE(). La fin prévue doit être future ; une location le même jour reste possible.",
    "RG09 : date d’obtention + 2 années calendaires ≤ jour de début ; date d’expiration ≥ jour de fin.",
    "RG13 : nombre de jours facturés = plafond(durée prévue / 24 heures), soit au moins 1 jour."
   ]
  },
  "MAINTENANCE": {
   "cols": [
    [
     "id_maintenance",
     "Identifiant de l’intervention",
     "INT",
     "PRIMARY KEY AUTO_INCREMENT"
    ],
    [
     "type_maintenance",
     "Code stable du type d’intervention",
     "ENUM('VIDANGE', 'VISITE_TECHNIQUE', 'REPARATION', 'PNEUMATIQUES', 'AUTRE')",
     "NOT NULL"
    ],
    [
     "date_debut",
     "Début planifié inclus",
     "DATETIME",
     "NOT NULL"
    ],
    [
     "date_fin_prevue",
     "Fin prévue exclue",
     "DATETIME",
     "NOT NULL"
    ],
    [
     "date_debut_reelle",
     "Instant effectif de démarrage",
     "DATETIME",
     "Facultatif"
    ],
    [
     "date_fin_reelle",
     "Instant effectif de clôture",
     "DATETIME",
     "Facultatif"
    ],
    [
     "kilometrage_intervention",
     "Compteur relevé à la fin, km",
     "INT",
     "CHECK (kilometrage_intervention >= 0)"
    ],
    [
     "cout",
     "Coût réel de l’intervention, MAD",
     "DECIMAL(10,2)",
     "CHECK (cout >= 0)"
    ],
    [
     "description",
     "Détail métier ou justification",
     "TEXT",
     "Facultatif"
    ],
    [
     "statut",
     "État du cycle de vie (domaine propre à la table)",
     "ENUM('PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE')",
     "NOT NULL DEFAULT 'PLANIFIEE'"
    ],
    [
     "id_vehicule",
     "Identifiant du véhicule (ou référence au véhicule)",
     "INT",
     "FK · NOT NULL"
    ]
   ],
   "rules": [
    "FK id_vehicule → vehicule.id_vehicule, ON DELETE RESTRICT / ON UPDATE RESTRICT.",
    "Fin prévue > début prévu; début réel >= début prévu; fin réelle >= début réel. CHECK conditionnel selon le statut (RG18). Index sur véhicule et période."
   ]
  },
  "ALERTE": {
   "cols": [
    [
     "id_alerte",
     "Identifiant de l’alerte",
     "INT",
     "PRIMARY KEY AUTO_INCREMENT"
    ],
    [
     "type_alerte",
     "Nature de l’échéance suivie",
     "ENUM('VIDANGE', 'VISITE_TECHNIQUE')",
     "NOT NULL"
    ],
    [
     "date_creation",
     "Horodatage de création",
     "DATETIME",
     "NOT NULL DEFAULT CURRENT_TIMESTAMP"
    ],
    [
     "message",
     "Texte informatif",
     "VARCHAR(255)",
     "NOT NULL"
    ],
    [
     "statut",
     "État du cycle de vie (domaine propre à la table)",
     "ENUM('OUVERTE', 'RESOLUE')",
     "NOT NULL DEFAULT 'OUVERTE'"
    ],
    [
     "date_resolution",
     "Date de résolution",
     "DATETIME",
     "Facultatif"
    ],
    [
     "id_vehicule",
     "Identifiant du véhicule (ou référence au véhicule)",
     "INT",
     "FK · NOT NULL"
    ],
    [
     "alerte_ouverte",
     "Clé technique dérivée: 1 ouverte, NULL résolue; exclue du MCD",
     "TINYINT",
     "GENERATED ALWAYS AS (CASE WHEN statut='OUVERTE' THEN 1 ELSE NULL END) STORED"
    ]
   ],
   "rules": [
    "FK id_vehicule → vehicule.id_vehicule, ON DELETE RESTRICT / ON UPDATE RESTRICT.",
    "UNIQUE (id_vehicule, type_alerte, alerte_ouverte); résolution obligatoire et chronologique pour une alerte résolue. Index véhicule/statut."
   ]
  },
  "ETAT_DES_LIEUX": {
   "cols": [
    [
     "id_etat",
     "Identifiant du constat",
     "INT",
     "PRIMARY KEY AUTO_INCREMENT"
    ],
    [
     "type_etat",
     "Départ ou retour",
     "ENUM('DEPART', 'RETOUR')",
     "NOT NULL"
    ],
    [
     "date_heure",
     "Instant du constat",
     "DATETIME",
     "NOT NULL"
    ],
    [
     "kilometrage",
     "Compteur relevé, km",
     "INT",
     "NOT NULL CHECK (kilometrage >= 0)"
    ],
    [
     "niveau_carburant",
     "Niveau de carburant, %",
     "TINYINT UNSIGNED",
     "NOT NULL CHECK (niveau_carburant BETWEEN 0 AND 100)"
    ],
    [
     "etat_exterieur",
     "État extérieur du véhicule",
     "TEXT",
     "NOT NULL · liste RG12"
    ],
    [
     "etat_interieur",
     "État intérieur du véhicule",
     "TEXT",
     "NOT NULL · liste RG12"
    ],
    [
     "observations",
     "Informations complémentaires",
     "TEXT",
     "Facultatif"
    ],
    [
     "id_contrat",
     "Identifiant du contrat (ou référence au contrat)",
     "INT",
     "FK · NOT NULL"
    ]
   ],
   "rules": [
    "FK id_contrat → contrat.id_contrat, ON DELETE RESTRICT / ON UPDATE RESTRICT.",
    "UNIQUE (id_contrat, type_etat)."
   ]
  },
  "PENALITE": {
   "cols": [
    [
     "id_penalite",
     "Identifiant de la pénalité",
     "INT",
     "PRIMARY KEY AUTO_INCREMENT"
    ],
    [
     "type_penalite",
     "Retard ou kilométrage",
     "ENUM('RETARD', 'KILOMETRAGE')",
     "NOT NULL"
    ],
    [
     "quantite",
     "Jours de retard ou km dépassés",
     "INT",
     "NOT NULL CHECK (quantite > 0)"
    ],
    [
     "montant_unitaire",
     "Tarif applicable, MAD par unité",
     "DECIMAL(10,2)",
     "NOT NULL CHECK (montant_unitaire >= 0)"
    ],
    [
     "description",
     "Détail métier ou justification",
     "TEXT",
     "Facultatif"
    ],
    [
     "id_contrat",
     "Identifiant du contrat (ou référence au contrat)",
     "INT",
     "FK · NOT NULL"
    ]
   ],
   "rules": [
    "FK id_contrat → contrat.id_contrat, ON DELETE RESTRICT / ON UPDATE RESTRICT.",
    "UNIQUE (id_contrat, type_penalite)."
   ]
  },
  "FACTURE": {
   "cols": [
    [
     "id_facture",
     "Identifiant de la facture",
     "INT",
     "PRIMARY KEY AUTO_INCREMENT"
    ],
    [
     "numero_facture",
     "Référence unique du document",
     "VARCHAR(30)",
     "NOT NULL UNIQUE"
    ],
    [
     "date_emission",
     "Instant d’émission",
     "DATETIME",
     "NOT NULL DEFAULT CURRENT_TIMESTAMP"
    ],
    [
     "statut_paiement",
     "Non payée ou payée",
     "ENUM('NON_PAYEE', 'PAYEE')",
     "NOT NULL DEFAULT 'NON_PAYEE'"
    ],
    [
     "date_paiement",
     "Instant de règlement intégral",
     "DATETIME",
     "Facultatif"
    ],
    [
     "nom_client_facture",
     "Nom, type et numéro de pièce à l’émission",
     "VARCHAR(160)",
     "NOT NULL"
    ],
    [
     "vehicule_facture",
     "Modèle et plaque figés",
     "VARCHAR(180)",
     "NOT NULL"
    ],
    [
     "jours_factures",
     "Nombre de jours facturés à l’émission",
     "INT",
     "NOT NULL CHECK (jours_factures > 0)"
    ],
    [
     "jours_retard",
     "Nombre de jours de retard figés",
     "INT",
     "NOT NULL CHECK (jours_retard >= 0)"
    ],
    [
     "km_supplementaires",
     "Kilomètres supplémentaires figés",
     "INT",
     "NOT NULL CHECK (km_supplementaires >= 0)"
    ],
    [
     "montant_location",
     "Montant location figé, MAD",
     "DECIMAL(20,2)",
     "NOT NULL CHECK (montant_location > 0)"
    ],
    [
     "montant_retard",
     "Montant retard figé, MAD",
     "DECIMAL(20,2)",
     "NOT NULL CHECK (montant_retard >= 0)"
    ],
    [
     "montant_km",
     "Montant km supplémentaires figé, MAD",
     "DECIMAL(20,2)",
     "NOT NULL CHECK (montant_km >= 0)"
    ],
    [
     "id_contrat",
     "Identifiant du contrat (ou référence au contrat)",
     "INT",
     "FK · NOT NULL UNIQUE"
    ]
   ],
   "rules": [
    "FK id_contrat → contrat.id_contrat, ON DELETE RESTRICT / ON UPDATE RESTRICT.",
    "Unicité du contrat et du numéro; date de paiement obligatoire au statut PAYEE, nulle sinon; date de paiement >= émission. Index des dates."
   ]
  }
 },
 "rules": [
  [
   "RG01",
   "Un modèle peut être décliné en 0 à N véhicules. Chaque véhicule correspond à un seul modèle."
  ],
  [
   "RG02",
   "L’immatriculation et le numéro de permis sont uniques. Chaque client présente une CIN / CNIE, un passeport ou une carte d’identité internationale. Le couple (type de pièce, numéro) est unique. Les zéros initiaux du numéro sont conservés."
  ],
  [
   "RG03",
   "Le kilométrage courant d'un véhicule est positif ou nul et ne peut diminuer, même lors d'un UPDATE SQL."
  ],
  [
   "RG04",
   "La mise en circulation ne peut être future."
  ],
  [
   "RG05",
   "Un véhicule suspendu ou retiré ne peut être engagé. Un véhicule avec contrat ou intervention planifiée/en cours ne peut changer de modèle ni être désactivé."
  ],
  [
   "RG06",
   "Un contrat concerne exactement un client et un véhicule."
  ],
  [
   "RG07",
   "La recherche de disponibilité et la planification des locations et des interventions acceptent un début à partir du jour courant. La fin doit suivre strictement le début. Pour créer ou modifier une opération planifiée, la fin doit aussi être future. Deux périodes contiguës sont compatibles. Les opérations existantes restent consultables et peuvent être clôturées."
  ],
  [
   "RG08",
   "Les contrats et maintenances non annulés d'un véhicule ne peuvent se chevaucher à la planification. Le serveur utilise les dates réelles lorsqu'elles sont connues. Une opération encore en cours après sa fin prévue empêche toute nouvelle réservation dont la libération dépend de cette opération. Le départ effectif est revérifié sous verrou transactionnel."
  ],
  [
   "RG09",
   "Deux ans de permis révolus sont exigés dès l’inscription et la modification de la fiche ; l'expiration est strictement postérieure à l'obtention. L'obtention + 2 années calendaires (29 février ramené au 28 si nécessaire) est <= date de début prévue. La date d'expiration est >= date de fin prévue (jour inclus). Modifier les dates d'un permis ne doit pas invalider un contrat planifié ou en cours. Contrôles à la création, modification et départ."
  ],
  [
   "RG10",
   "Le tarif journalier, le forfait total et les tarifs de pénalité sont enregistrés dans le contrat; ils peuvent être négociés pendant la planification mais sont immuables dès le départ, indépendamment du tarif courant du modèle."
  ],
  [
   "RG11",
   "PLANIFIE → EN_COURS → CLOTURE ou PLANIFIE → ANNULE. Seul un contrat planifié est modifiable. L'annulation conserve l'historique; pas de suppression physique des contrats par l'application."
  ],
  [
   "RG12",
   "Au maximum un état de départ et un état de retour par contrat. Le départ réel doit se situer dans la plage prévue ; le retour réel ne précède pas le départ et son kilométrage est au moins celui du départ et celui du dernier compteur mémorisé. Pour chaque nouveau constat (DEPART ou RETOUR), l’état extérieur et l’état intérieur sont obligatoires et sélectionnés dans les mêmes listes fermées : extérieur = Bon état, Rayure, Bosse, Vitre cassée, Accident, Autre dommage ; intérieur = Bon état, Tache, Siège déchiré, Équipement cassé, Autre dommage. Le serveur refuse les valeurs absentes ou non autorisées. Les observations restent facultatives et libres. Les constats historiques en texte libre restent consultables."
  ],
  [
   "RG13",
   "Durée facturée = plafond(durée prévue / 24 h); restitution anticipée ne réduit pas cette durée."
  ],
  [
   "RG14",
   "Jours de retard = max(0, plafond((retour réel − fin prévue) / 24 h))."
  ],
  [
   "RG15",
   "Kilomètres supplémentaires = max(0, compteur retour − compteur départ − forfait); chaque type de pénalité apparaît au maximum une fois par contrat."
  ],
  [
   "RG16",
   "Un contrat clôturé possède ses deux états des lieux et exactement une facture. Le retour, les pénalités, la facture, le compteur et la transition sont atomiques. Les montants utilisent DECIMAL et Decimal."
  ],
  [
   "RG17",
   "Facture non payée à l'émission. Le règlement intégral fixe sa date réelle; le règlement est unique. Montants, quantités et identité affichée sont figés à l'émission; une modification ultérieure du modèle ou du client ne change pas la facture réimprimée. Pas de paiement partiel ni de transaction bancaire dans ce périmètre."
  ],
  [
   "RG18",
   "PLANIFIEE → EN_COURS → TERMINEE ou PLANIFIEE → ANNULEE. Le début réel est enregistré au démarrage. La fin réelle ne précède pas ce début, et coût/compteur sont obligatoires à la clôture. Annulation conservée."
  ],
  [
   "RG19",
   "Une alerte de vidange s'ouvre à 500 km ou moins du seuil."
  ],
  [
   "RG20",
   "Une alerte de visite technique s'ouvre à 15 jours ou moins de l'échéance."
  ],
  [
   "RG21",
   "Une seule alerte ouverte par véhicule et type; les alertes résolues restent historisées. Les INSERT/UPDATE du véhicule déclenchent la mise à jour; une tâche périodique réconcilie les échéances même sans modification."
  ],
  [
   "RG22",
   "Si un retour réel est tardif, le fait réel est enregistré sans bloquer la clôture. Les futures opérations affectées sont signalées; l'agent doit les modifier, réaffecter ou annuler. Une restitution n'est jamais inventée."
  ],
  [
   "RG23",
   "Les montants facturés sont regroupés par date d'émission; les encaissements par date réelle de paiement."
  ],
  [
   "RG24",
   "Politique retenue : aucune nouvelle location si vidange échue (compteur >= seuil) ou visite technique expirant avant le jour de fin prévue. La visite est valide jusqu'à son jour d'échéance inclus. Une échéance inconnue (NULL) reste à vérifier, mais ne bloque pas automatiquement. Une maintenance peut être planifiée pour un véhicule actif avec entretien échu."
  ],
  [
   "RG25",
   "Types de maintenance codifiés (VIDANGE, VISITE_TECHNIQUE, REPARATION, PNEUMATIQUES, AUTRE). Une clôture de vidange ou visite exige une nouvelle échéance postérieure."
  ],
  [
   "RG26",
   "Les recherches et changements sont contrôlés côté serveur; le verrou MySQL nommé sérialise les écritures applicatives, le jeton de version écarte les formulaires périmés. Les contrôles SQL locaux complètent ces règles; les écritures externes directes ne sont pas prises en charge."
  ],
  [
   "RG27",
   "Nom et prénom : 1 à 20 lettres Unicode chacun. Aucun chiffre, espace, trait d'union ni apostrophe."
  ],
  [
   "RG28",
   "Téléphone international canonique E.164 (indicatif de pays/territoire + numéro national, 15 chiffres maximum hors signe +). Plan national validé par le serveur."
  ],
  [
   "RG29",
   "Une ancienne fiche invalide ou sans date d'obtention est à régulariser avant tout nouveau contrat ou départ ; annulation et retour réel restent possibles."
  ],
  [
   "RG30",
   "Un dommage intérieur ou extérieur constaté au retour (au moins un état différent de « Bon état ») rend le véhicule indisponible pour toute nouvelle location, même si ce dommage était déjà présent au départ. Le constat de départ documente l’état initial sans déclencher automatiquement de réparation ni de facturation. Une réparation clôturée avec confirmation positive de remise en état lève le blocage lié au dommage ; les autres conditions de disponibilité restent applicables."
  ]
 ],
 "sql": {
  "MODELE": "CREATE TABLE IF NOT EXISTS modele (\n    id_modele INT PRIMARY KEY AUTO_INCREMENT,\n    marque VARCHAR(50) NOT NULL,\n    nom_modele VARCHAR(80) NOT NULL,\n    categorie VARCHAR(40) NOT NULL,\n    carburant ENUM('ESSENCE', 'DIESEL', 'ELECTRIQUE', 'HYBRIDE') NOT NULL,\n    transmission ENUM('MANUELLE', 'AUTOMATIQUE') NOT NULL,\n    nombre_places TINYINT UNSIGNED NOT NULL CHECK (nombre_places > 0),\n    tarif_journalier DECIMAL(10,2) NOT NULL CHECK (tarif_journalier > 0)\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;",
  "CLIENT": "CREATE TABLE IF NOT EXISTS client (\n    id_client INT PRIMARY KEY AUTO_INCREMENT,\n    nom VARCHAR(20) NOT NULL,\n    prenom VARCHAR(20) NOT NULL,\n    type_piece ENUM('CIN_CNIE', 'PASSEPORT', 'CARTE_INTERNATIONALE') NOT NULL DEFAULT 'CIN_CNIE',\n    numero_piece VARCHAR(30) NOT NULL,\n    telephone VARCHAR(16) NOT NULL,\n    email VARCHAR(150),\n    adresse VARCHAR(255),\n    numero_permis VARCHAR(30) NOT NULL UNIQUE,\n    date_obtention_permis DATE NOT NULL,\n    date_expiration_permis DATE NOT NULL,\n    CHECK (date_expiration_permis > date_obtention_permis),\n    CONSTRAINT uq_client_piece UNIQUE (type_piece, numero_piece),\n    CONSTRAINT chk_client_piece CHECK (type_piece <> '' AND CHAR_LENGTH(TRIM(numero_piece)) > 0)\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;",
  "VEHICULE": "CREATE TABLE IF NOT EXISTS vehicule (\n    id_vehicule INT PRIMARY KEY AUTO_INCREMENT,\n    immatriculation VARCHAR(20) NOT NULL UNIQUE,\n    kilometrage_actuel INT NOT NULL CHECK (kilometrage_actuel >= 0),\n    date_mise_circulation DATE NOT NULL,\n    couleur VARCHAR(30) NOT NULL,\n    etat_administratif ENUM('ACTIF', 'SUSPENDU', 'RETIRE') NOT NULL DEFAULT 'ACTIF',\n    km_prochaine_vidange INT NOT NULL CHECK (km_prochaine_vidange >= 0),\n    date_prochaine_visite DATE,\n    reparation_requise TINYINT NOT NULL DEFAULT 0 CHECK (reparation_requise IN (0,1)),\n    id_modele INT NOT NULL,\n    FOREIGN KEY (id_modele)\n        REFERENCES modele(id_modele)\n        ON DELETE RESTRICT\n        ON UPDATE RESTRICT\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;",
  "CONTRAT": "CREATE TABLE IF NOT EXISTS contrat (\n    id_contrat INT PRIMARY KEY AUTO_INCREMENT,\n    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,\n    date_debut_prevue DATETIME NOT NULL,\n    date_fin_prevue DATETIME NOT NULL,\n    tarif_journalier_applique DECIMAL(10,2) NOT NULL CHECK (tarif_journalier_applique > 0),\n    kilometrage_autorise INT NOT NULL CHECK (kilometrage_autorise >= 0),\n    tarif_km_supplementaire DECIMAL(10,2) NOT NULL CHECK (tarif_km_supplementaire >= 0),\n    tarif_penalite_retard DECIMAL(10,2) NOT NULL CHECK (tarif_penalite_retard >= 0),\n    statut ENUM('PLANIFIE', 'EN_COURS', 'CLOTURE', 'ANNULE') NOT NULL DEFAULT 'PLANIFIE',\n    id_client INT NOT NULL,\n    id_vehicule INT NOT NULL,\n    CHECK (date_fin_prevue > date_debut_prevue),\n    FOREIGN KEY (id_client)\n        REFERENCES client(id_client)\n        ON DELETE RESTRICT\n        ON UPDATE RESTRICT,\n    FOREIGN KEY (id_vehicule)\n        REFERENCES vehicule(id_vehicule)\n        ON DELETE RESTRICT\n        ON UPDATE RESTRICT,\n    INDEX idx_disponibilite (\n        id_vehicule,\n        date_debut_prevue,\n        date_fin_prevue\n    )\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;",
  "MAINTENANCE": "CREATE TABLE IF NOT EXISTS maintenance (\n    id_maintenance INT PRIMARY KEY AUTO_INCREMENT,\n    type_maintenance ENUM('VIDANGE', 'VISITE_TECHNIQUE', 'REPARATION', 'PNEUMATIQUES', 'AUTRE') NOT NULL,\n    date_debut DATETIME NOT NULL,\n    date_fin_prevue DATETIME NOT NULL,\n    date_debut_reelle DATETIME,\n    date_fin_reelle DATETIME,\n    kilometrage_intervention INT CHECK (kilometrage_intervention >= 0),\n    cout DECIMAL(10,2) CHECK (cout >= 0),\n    description TEXT,\n    statut ENUM('PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE') NOT NULL DEFAULT 'PLANIFIEE',\n    id_vehicule INT NOT NULL,\n    CHECK (date_fin_prevue > date_debut),\n    CHECK (date_debut_reelle IS NULL OR date_debut_reelle >= date_debut),\n    CHECK (date_fin_reelle IS NULL OR (date_debut_reelle IS NOT NULL AND date_fin_reelle >= date_debut_reelle)),\n    CONSTRAINT chk_maintenance_etapes CHECK (\n        (statut IN ('PLANIFIEE','ANNULEE') AND date_debut_reelle IS NULL AND date_fin_reelle IS NULL AND cout IS NULL AND kilometrage_intervention IS NULL)\n        OR (statut='EN_COURS' AND date_debut_reelle IS NOT NULL AND date_fin_reelle IS NULL AND cout IS NULL AND kilometrage_intervention IS NULL)\n        OR (statut='TERMINEE' AND date_debut_reelle IS NOT NULL AND date_fin_reelle IS NOT NULL AND cout IS NOT NULL AND kilometrage_intervention IS NOT NULL)\n    ),\n    FOREIGN KEY (id_vehicule)\n        REFERENCES vehicule(id_vehicule)\n        ON DELETE RESTRICT\n        ON UPDATE RESTRICT,\n    INDEX idx_maintenance (\n        id_vehicule,\n        date_debut,\n        date_fin_prevue\n    )\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;",
  "ALERTE": "CREATE TABLE IF NOT EXISTS alerte (\n    id_alerte INT PRIMARY KEY AUTO_INCREMENT,\n    type_alerte ENUM('VIDANGE', 'VISITE_TECHNIQUE') NOT NULL,\n    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,\n    message VARCHAR(255) NOT NULL,\n    statut ENUM('OUVERTE', 'RESOLUE') NOT NULL DEFAULT 'OUVERTE',\n    date_resolution DATETIME,\n    id_vehicule INT NOT NULL,\n    -- NULL pour les alertes résolues : plusieurs occurrences historiques autorisées.\n    alerte_ouverte TINYINT GENERATED ALWAYS AS (CASE WHEN statut='OUVERTE' THEN 1 ELSE NULL END) STORED,\n    CONSTRAINT uq_alerte_ouverte UNIQUE (id_vehicule, type_alerte, alerte_ouverte),\n    CHECK ((statut='OUVERTE' AND date_resolution IS NULL)\n        OR (statut='RESOLUE' AND date_resolution IS NOT NULL AND date_resolution >= date_creation)),\n    FOREIGN KEY (id_vehicule)\n        REFERENCES vehicule(id_vehicule)\n        ON DELETE RESTRICT\n        ON UPDATE RESTRICT,\n    INDEX idx_alerte (id_vehicule, statut)\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;",
  "ETAT_DES_LIEUX": "CREATE TABLE IF NOT EXISTS etat_des_lieux (\n    id_etat INT PRIMARY KEY AUTO_INCREMENT,\n    type_etat ENUM('DEPART', 'RETOUR') NOT NULL,\n    date_heure DATETIME NOT NULL,\n    kilometrage INT NOT NULL CHECK (kilometrage >= 0),\n    niveau_carburant TINYINT UNSIGNED NOT NULL CHECK (niveau_carburant BETWEEN 0 AND 100),\n    etat_exterieur TEXT NOT NULL,\n    etat_interieur TEXT NOT NULL,\n    observations TEXT,\n    id_contrat INT NOT NULL,\n    UNIQUE (id_contrat, type_etat),\n    FOREIGN KEY (id_contrat)\n        REFERENCES contrat(id_contrat)\n        ON DELETE RESTRICT\n        ON UPDATE RESTRICT\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;",
  "PENALITE": "CREATE TABLE IF NOT EXISTS penalite (\n    id_penalite INT PRIMARY KEY AUTO_INCREMENT,\n    type_penalite ENUM('RETARD', 'KILOMETRAGE') NOT NULL,\n    quantite INT NOT NULL CHECK (quantite > 0),\n    montant_unitaire DECIMAL(10,2) NOT NULL CHECK (montant_unitaire >= 0),\n    description TEXT,\n    id_contrat INT NOT NULL,\n    UNIQUE (id_contrat, type_penalite),\n    FOREIGN KEY (id_contrat)\n        REFERENCES contrat(id_contrat)\n        ON DELETE RESTRICT\n        ON UPDATE RESTRICT\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;",
  "FACTURE": "CREATE TABLE IF NOT EXISTS facture (\n    id_facture INT PRIMARY KEY AUTO_INCREMENT,\n    numero_facture VARCHAR(30) NOT NULL UNIQUE,\n    date_emission DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,\n    statut_paiement ENUM('NON_PAYEE', 'PAYEE') NOT NULL DEFAULT 'NON_PAYEE',\n    date_paiement DATETIME,\n    nom_client_facture VARCHAR(160) NOT NULL,\n    vehicule_facture VARCHAR(180) NOT NULL,\n    jours_factures INT NOT NULL CHECK (jours_factures > 0),\n    jours_retard INT NOT NULL CHECK (jours_retard >= 0),\n    km_supplementaires INT NOT NULL CHECK (km_supplementaires >= 0),\n    montant_location DECIMAL(20,2) NOT NULL CHECK (montant_location > 0),\n    montant_retard DECIMAL(20,2) NOT NULL CHECK (montant_retard >= 0),\n    montant_km DECIMAL(20,2) NOT NULL CHECK (montant_km >= 0),\n    id_contrat INT NOT NULL UNIQUE,\n    FOREIGN KEY (id_contrat)\n        REFERENCES contrat(id_contrat)\n        ON DELETE RESTRICT\n        ON UPDATE RESTRICT,\n    CHECK ((statut_paiement='NON_PAYEE' AND date_paiement IS NULL)\n        OR (statut_paiement='PAYEE' AND date_paiement IS NOT NULL AND date_paiement >= date_emission)),\n    INDEX idx_date_emission (date_emission),\n    INDEX idx_date_paiement (date_paiement)\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;",
  "motora_parc": "CREATE OR REPLACE VIEW motora_parc AS\nSELECT v.id_vehicule, v.immatriculation, m.marque, m.nom_modele, m.categorie,\n       m.tarif_journalier, v.kilometrage_actuel, v.etat_administratif, v.reparation_requise,\n       v.km_prochaine_vidange - v.kilometrage_actuel AS km_avant_vidange,\n       DATEDIFF(v.date_prochaine_visite, CURDATE()) AS jours_avant_visite\nFROM vehicule v JOIN modele m USING (id_modele);",
  "motora_factures": "CREATE OR REPLACE VIEW motora_factures AS\nSELECT f.id_contrat, f.numero_facture, f.date_emission, f.statut_paiement, f.date_paiement,\n       f.nom_client_facture, f.vehicule_facture,\n       f.jours_factures AS jours, f.jours_retard AS retard, f.km_supplementaires AS km,\n       f.montant_location, f.montant_retard AS frais_retard, f.montant_km AS frais_km,\n       f.montant_location + f.montant_retard + f.montant_km AS total\nFROM facture f;",
  "motora_suivi_maintenance": "CREATE OR REPLACE VIEW motora_suivi_maintenance AS\nSELECT v.id_vehicule, v.immatriculation, m.marque, m.nom_modele,\n       COUNT(i.id_maintenance) AS nb_interventions,\n       SUM(CASE WHEN i.statut='TERMINEE' THEN 1 ELSE 0 END) AS nb_terminees,\n       COALESCE(SUM(CASE WHEN i.statut='TERMINEE' THEN i.cout ELSE 0 END),0) AS cout_total,\n       v.km_prochaine_vidange - v.kilometrage_actuel AS km_avant_vidange,\n       DATEDIFF(v.date_prochaine_visite, CURDATE()) AS jours_avant_visite\nFROM vehicule v JOIN modele m USING (id_modele)\nLEFT JOIN maintenance i USING (id_vehicule)\nGROUP BY v.id_vehicule,v.immatriculation,m.marque,m.nom_modele,v.km_prochaine_vidange,\n         v.kilometrage_actuel,v.date_prochaine_visite;",
  "motora_vehicule_guard": "CREATE TRIGGER motora_vehicule_guard\nBEFORE UPDATE ON vehicule FOR EACH ROW\nBEGIN\n    IF NEW.kilometrage_actuel < OLD.kilometrage_actuel THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Kilometrage decroissant interdit';\n    END IF;\nEND;",
  "motora_facture_guard": "CREATE TRIGGER motora_facture_guard\nBEFORE UPDATE ON facture FOR EACH ROW\nBEGIN\n    IF NEW.id_contrat <> OLD.id_contrat OR NEW.numero_facture <> OLD.numero_facture\n        OR NEW.date_emission <> OLD.date_emission\n        OR NEW.nom_client_facture <> OLD.nom_client_facture\n        OR NEW.vehicule_facture <> OLD.vehicule_facture\n        OR NEW.jours_factures <> OLD.jours_factures OR NEW.jours_retard <> OLD.jours_retard\n        OR NEW.km_supplementaires <> OLD.km_supplementaires\n        OR NEW.montant_location <> OLD.montant_location\n        OR NEW.montant_retard <> OLD.montant_retard OR NEW.montant_km <> OLD.montant_km\n        OR (OLD.statut_paiement='PAYEE' AND (NEW.statut_paiement <> OLD.statut_paiement\n            OR NOT (NEW.date_paiement <=> OLD.date_paiement))) THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Facture emise immuable';\n    END IF;\nEND;",
  "motora_client_insert": "CREATE TRIGGER motora_client_insert\nBEFORE INSERT ON client FOR EACH ROW\nBEGIN\n    IF NOT (REGEXP_LIKE(NEW.nom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')\n        AND REGEXP_LIKE(NEW.prenom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')\n        AND CHAR_LENGTH(NEW.telephone) <= 16\n        AND REGEXP_LIKE(NEW.telephone, CONCAT('^[+](1|7|20|27|30|31|32|33|34|36|39|40|41|43|44|45|46|47|48|49|51|52|53|54|55|56|57|58|60|61|62|63|64|65|66|81|82|84|86|90|91|92|93|94|95|98|211|212|213|216|218|220|221|222|223|224|225|226|227|228|229|230|231|232|233|234|235|236|237|238|239|240|241|242|243|244|245|246|247|248|249|250|251|252|253|254|255|256|257|258|260|261|262|263|264|265|266|267|268|269|290|291|297|298|299|350|351|352|353|354|355|356|357|358|359|370|371|372|373|374|375|376|377|378|380|381|382|383|385|386|387|389|420|421|423|500|501|502|503|504|505|506|507|508|509|590|591|592|593|594|595|596|597|598|599|670|672|673|674|675|676|677|678|679|680|681|682|683|685|686|687|688|689|690|691|692|850|852|853|855|856|880|886|960|961|962|963|964|965|966|967|968|970|971|972|973|974|975|976|977|992|993|994|995|996|998)[0-9]+', CHAR(92 USING utf8mb4), 'z'), 'c')) THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Nom, prenom ou telephone international invalide';\n    END IF;\n    IF NEW.date_obtention_permis IS NULL OR NEW.date_obtention_permis > CURDATE()\n        OR NEW.date_expiration_permis <= NEW.date_obtention_permis THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Dates du permis invalides';\n    END IF;\n    IF DATE_ADD(NEW.date_obtention_permis, INTERVAL 2 YEAR) > CURDATE() THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Inscription refusee : 2 ans de permis requis';\n    END IF;\nEND;",
  "motora_client_update": "CREATE TRIGGER motora_client_update\nBEFORE UPDATE ON client FOR EACH ROW\nBEGIN\n    DECLARE invalides INT DEFAULT 0;\n    IF NOT (REGEXP_LIKE(NEW.nom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')\n        AND REGEXP_LIKE(NEW.prenom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')\n        AND CHAR_LENGTH(NEW.telephone) <= 16\n        AND REGEXP_LIKE(NEW.telephone, CONCAT('^[+](1|7|20|27|30|31|32|33|34|36|39|40|41|43|44|45|46|47|48|49|51|52|53|54|55|56|57|58|60|61|62|63|64|65|66|81|82|84|86|90|91|92|93|94|95|98|211|212|213|216|218|220|221|222|223|224|225|226|227|228|229|230|231|232|233|234|235|236|237|238|239|240|241|242|243|244|245|246|247|248|249|250|251|252|253|254|255|256|257|258|260|261|262|263|264|265|266|267|268|269|290|291|297|298|299|350|351|352|353|354|355|356|357|358|359|370|371|372|373|374|375|376|377|378|380|381|382|383|385|386|387|389|420|421|423|500|501|502|503|504|505|506|507|508|509|590|591|592|593|594|595|596|597|598|599|670|672|673|674|675|676|677|678|679|680|681|682|683|685|686|687|688|689|690|691|692|850|852|853|855|856|880|886|960|961|962|963|964|965|966|967|968|970|971|972|973|974|975|976|977|992|993|994|995|996|998)[0-9]+', CHAR(92 USING utf8mb4), 'z'), 'c')) THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Nom, prenom ou telephone international invalide';\n    END IF;\n    IF NEW.date_obtention_permis IS NULL OR NEW.date_obtention_permis > CURDATE()\n        OR NEW.date_expiration_permis <= NEW.date_obtention_permis THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Dates du permis invalides';\n    END IF;\n    IF DATE_ADD(NEW.date_obtention_permis, INTERVAL 2 YEAR) > CURDATE() THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Inscription refusee : 2 ans de permis requis';\n    END IF;\n    SELECT COUNT(*) INTO invalides FROM contrat\n        WHERE id_client=OLD.id_client AND statut IN ('PLANIFIE','EN_COURS')\n        AND (DATE_ADD(NEW.date_obtention_permis, INTERVAL 2 YEAR) IS NULL\n          OR DATE_ADD(NEW.date_obtention_permis, INTERVAL 2 YEAR) > DATE(date_debut_prevue)\n          OR NEW.date_expiration_permis < DATE(date_fin_prevue)) FOR UPDATE;\n    IF invalides > 0 THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Permis incompatible avec un contrat engage';\n    END IF;\nEND;",
  "motora_contrat_insert": "CREATE TRIGGER motora_contrat_insert\nBEFORE INSERT ON contrat FOR EACH ROW\nBEGIN\n    DECLARE permis_obtention DATE;\n    DECLARE permis_expiration DATE;\n    DECLARE profil_valide BOOLEAN DEFAULT FALSE;\n    IF NEW.statut='PLANIFIE' AND DATE(NEW.date_debut_prevue) < CURDATE() THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Date de debut de location anterieure a la date du jour';\n    END IF;\n        SELECT date_obtention_permis, date_expiration_permis,\n            (REGEXP_LIKE(nom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')\n        AND REGEXP_LIKE(prenom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')\n        AND CHAR_LENGTH(telephone) <= 16\n        AND REGEXP_LIKE(telephone, CONCAT('^[+](1|7|20|27|30|31|32|33|34|36|39|40|41|43|44|45|46|47|48|49|51|52|53|54|55|56|57|58|60|61|62|63|64|65|66|81|82|84|86|90|91|92|93|94|95|98|211|212|213|216|218|220|221|222|223|224|225|226|227|228|229|230|231|232|233|234|235|236|237|238|239|240|241|242|243|244|245|246|247|248|249|250|251|252|253|254|255|256|257|258|260|261|262|263|264|265|266|267|268|269|290|291|297|298|299|350|351|352|353|354|355|356|357|358|359|370|371|372|373|374|375|376|377|378|380|381|382|383|385|386|387|389|420|421|423|500|501|502|503|504|505|506|507|508|509|590|591|592|593|594|595|596|597|598|599|670|672|673|674|675|676|677|678|679|680|681|682|683|685|686|687|688|689|690|691|692|850|852|853|855|856|880|886|960|961|962|963|964|965|966|967|968|970|971|972|973|974|975|976|977|992|993|994|995|996|998)[0-9]+', CHAR(92 USING utf8mb4), 'z'), 'c'))\n        INTO permis_obtention, permis_expiration, profil_valide\n        FROM client WHERE id_client=NEW.id_client FOR UPDATE;\n        IF NOT profil_valide OR permis_obtention IS NULL OR permis_expiration IS NULL\n            OR permis_obtention > CURDATE() OR permis_expiration <= permis_obtention\n            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) IS NULL\n            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) > CURDATE()\n            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) > DATE(NEW.date_debut_prevue)\n            OR permis_expiration < DATE(NEW.date_fin_prevue) THEN\n            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Client ou permis incompatible avec la periode de location';\n        END IF;\nEND;",
  "motora_contrat_guard": "CREATE TRIGGER motora_contrat_guard\nBEFORE UPDATE ON contrat FOR EACH ROW\nBEGIN\n    DECLARE permis_obtention DATE;\n    DECLARE permis_expiration DATE;\n    DECLARE profil_valide BOOLEAN DEFAULT FALSE;\n    IF NEW.statut='PLANIFIE' AND DATE(NEW.date_debut_prevue) < CURDATE() THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Date de debut de location anterieure a la date du jour';\n    END IF;\n    IF NEW.statut IN ('PLANIFIE','EN_COURS') THEN\n        SELECT date_obtention_permis, date_expiration_permis,\n            (REGEXP_LIKE(nom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')\n        AND REGEXP_LIKE(prenom, CONCAT('^', CHAR(92 USING utf8mb4), 'p{L}{1,20}', CHAR(92 USING utf8mb4), 'z'), 'c')\n        AND CHAR_LENGTH(telephone) <= 16\n        AND REGEXP_LIKE(telephone, CONCAT('^[+](1|7|20|27|30|31|32|33|34|36|39|40|41|43|44|45|46|47|48|49|51|52|53|54|55|56|57|58|60|61|62|63|64|65|66|81|82|84|86|90|91|92|93|94|95|98|211|212|213|216|218|220|221|222|223|224|225|226|227|228|229|230|231|232|233|234|235|236|237|238|239|240|241|242|243|244|245|246|247|248|249|250|251|252|253|254|255|256|257|258|260|261|262|263|264|265|266|267|268|269|290|291|297|298|299|350|351|352|353|354|355|356|357|358|359|370|371|372|373|374|375|376|377|378|380|381|382|383|385|386|387|389|420|421|423|500|501|502|503|504|505|506|507|508|509|590|591|592|593|594|595|596|597|598|599|670|672|673|674|675|676|677|678|679|680|681|682|683|685|686|687|688|689|690|691|692|850|852|853|855|856|880|886|960|961|962|963|964|965|966|967|968|970|971|972|973|974|975|976|977|992|993|994|995|996|998)[0-9]+', CHAR(92 USING utf8mb4), 'z'), 'c'))\n        INTO permis_obtention, permis_expiration, profil_valide\n        FROM client WHERE id_client=NEW.id_client FOR UPDATE;\n        IF NOT profil_valide OR permis_obtention IS NULL OR permis_expiration IS NULL\n            OR permis_obtention > CURDATE() OR permis_expiration <= permis_obtention\n            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) IS NULL\n            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) > CURDATE()\n            OR DATE_ADD(permis_obtention, INTERVAL 2 YEAR) > DATE(NEW.date_debut_prevue)\n            OR permis_expiration < DATE(NEW.date_fin_prevue) THEN\n            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Client ou permis incompatible avec la periode de location';\n        END IF;\n    END IF;\n    IF OLD.statut <> 'PLANIFIE' AND (\n        NEW.id_client <> OLD.id_client OR NEW.id_vehicule <> OLD.id_vehicule\n        OR NEW.date_debut_prevue <> OLD.date_debut_prevue OR NEW.date_fin_prevue <> OLD.date_fin_prevue\n        OR NEW.tarif_journalier_applique <> OLD.tarif_journalier_applique\n        OR NEW.kilometrage_autorise <> OLD.kilometrage_autorise\n        OR NEW.tarif_km_supplementaire <> OLD.tarif_km_supplementaire\n        OR NEW.tarif_penalite_retard <> OLD.tarif_penalite_retard) THEN\n        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Contrat non planifie immuable';\n    END IF;\n    IF NEW.statut <> OLD.statut THEN\n        IF NOT ((OLD.statut='PLANIFIE' AND NEW.statut IN ('EN_COURS','ANNULE'))\n             OR (OLD.statut='EN_COURS' AND NEW.statut='CLOTURE')) THEN\n            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Transition de contrat interdite';\n        END IF;\n        IF NEW.statut='EN_COURS' AND NOT EXISTS\n            (SELECT 1 FROM etat_des_lieux WHERE id_contrat=OLD.id_contrat AND type_etat='DEPART') THEN\n            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Etat de depart obligatoire';\n        END IF;\n        IF NEW.statut='CLOTURE' AND (NOT EXISTS\n            (SELECT 1 FROM etat_des_lieux WHERE id_contrat=OLD.id_contrat AND type_etat='RETOUR')\n            OR NOT EXISTS (SELECT 1 FROM facture WHERE id_contrat=OLD.id_contrat)) THEN\n            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Retour et facture obligatoires';\n        END IF;\n    END IF;\nEND;",
  "motora_alerte_insert": "CREATE TRIGGER motora_alerte_insert\nAFTER INSERT ON vehicule FOR EACH ROW\nBEGIN\n    IF NEW.etat_administratif <> 'RETIRE' AND NEW.km_prochaine_vidange <= NEW.kilometrage_actuel + 500 THEN\n        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE') THEN\n            INSERT INTO alerte(type_alerte,message,id_vehicule)\n            VALUES ('VIDANGE','Vidange à prévoir',NEW.id_vehicule) ON DUPLICATE KEY UPDATE id_alerte = id_alerte;\n        END IF;\n    ELSE\n        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()\n        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE';\n    END IF;\n    IF NEW.etat_administratif <> 'RETIRE' AND NEW.date_prochaine_visite <= CURDATE() + INTERVAL 15 DAY THEN\n        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE') THEN\n            INSERT INTO alerte(type_alerte,message,id_vehicule)\n            VALUES ('VISITE_TECHNIQUE','Visite technique à prévoir',NEW.id_vehicule) ON DUPLICATE KEY UPDATE id_alerte = id_alerte;\n        END IF;\n    ELSE\n        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()\n        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE';\n    END IF;\nEND;",
  "motora_alerte_update": "CREATE TRIGGER motora_alerte_update\nAFTER UPDATE ON vehicule FOR EACH ROW\nBEGIN\n    IF NEW.etat_administratif <> 'RETIRE' AND NEW.km_prochaine_vidange <= NEW.kilometrage_actuel + 500 THEN\n        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE') THEN\n            INSERT INTO alerte(type_alerte,message,id_vehicule)\n            VALUES ('VIDANGE','Vidange à prévoir',NEW.id_vehicule) ON DUPLICATE KEY UPDATE id_alerte = id_alerte;\n        END IF;\n    ELSE\n        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()\n        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VIDANGE' AND statut='OUVERTE';\n    END IF;\n    IF NEW.etat_administratif <> 'RETIRE' AND NEW.date_prochaine_visite <= CURDATE() + INTERVAL 15 DAY THEN\n        IF NOT EXISTS (SELECT 1 FROM alerte WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE') THEN\n            INSERT INTO alerte(type_alerte,message,id_vehicule)\n            VALUES ('VISITE_TECHNIQUE','Visite technique à prévoir',NEW.id_vehicule) ON DUPLICATE KEY UPDATE id_alerte = id_alerte;\n        END IF;\n    ELSE\n        UPDATE alerte SET statut='RESOLUE', date_resolution=NOW()\n        WHERE id_vehicule=NEW.id_vehicule AND type_alerte='VISITE_TECHNIQUE' AND statut='OUVERTE';\n    END IF;\nEND;"
 }
};
