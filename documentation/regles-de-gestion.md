# Règles de gestion — Motora v2
Projet n°2 : agence de location de véhicules (Merise & bases de données).

## Parc et clients

- **RG01** — Un modèle peut être décliné en 0 à N véhicules. Chaque véhicule correspond à un seul modèle.
- **RG02** — L’immatriculation et le numéro de permis sont uniques. Chaque client présente une CIN / CNIE, un passeport ou une carte d’identité internationale. Le couple (type de pièce, numéro) est unique. Les zéros initiaux du numéro sont conservés.
- **RG03** — Le kilométrage courant d'un véhicule est positif ou nul et ne peut diminuer, même lors d'un UPDATE SQL.
- **RG04** — La mise en circulation ne peut être future.
- **RG05** — Un véhicule suspendu ou retiré ne peut être engagé. Un véhicule avec contrat ou intervention planifiée/en cours ne peut changer de modèle ni être désactivé.
- **RG06** — Un contrat concerne exactement un client et un véhicule.
- **RG07** — La recherche de disponibilité et la planification des locations et des interventions acceptent un début à partir du jour courant. La fin doit suivre strictement le début. Pour créer ou modifier une opération planifiée, la fin doit aussi être future. Deux périodes contiguës sont compatibles. Les opérations existantes restent consultables et peuvent être clôturées.
- **RG08** — Les contrats et maintenances non annulés d'un véhicule ne peuvent se chevaucher à la planification. Le serveur utilise les dates réelles lorsqu'elles sont connues. Une opération encore en cours après sa fin prévue empêche toute nouvelle réservation dont la libération dépend de cette opération. Le départ effectif est revérifié sous verrou transactionnel.
- **RG09** — Deux ans de permis révolus sont exigés dès l’inscription et la modification de la fiche ; l'expiration est strictement postérieure à l'obtention. L'obtention + 2 années calendaires (29 février ramené au 28 si nécessaire) est <= date de début prévue. La date d'expiration est >= date de fin prévue (jour inclus). Modifier les dates d'un permis ne doit pas invalider un contrat planifié ou en cours. Contrôles à la création, modification et départ.
- **RG10** — Le tarif journalier, le forfait total et les tarifs de pénalité sont enregistrés dans le contrat; ils peuvent être négociés pendant la planification mais sont immuables dès le départ, indépendamment du tarif courant du modèle.
- **RG11** — PLANIFIE → EN_COURS → CLOTURE ou PLANIFIE → ANNULE. Seul un contrat planifié est modifiable. L'annulation conserve l'historique; pas de suppression physique des contrats par l'application.
- **RG12** — Au maximum un état de départ et un état de retour par contrat. Le départ réel doit se situer dans la plage prévue ; le retour réel ne précède pas le départ et son kilométrage est au moins celui du départ et celui du dernier compteur mémorisé. Pour chaque nouveau constat (DEPART ou RETOUR), l’état extérieur et l’état intérieur sont obligatoires et sélectionnés dans les mêmes listes fermées : extérieur = Bon état, Rayure, Bosse, Vitre cassée, Accident, Autre dommage ; intérieur = Bon état, Tache, Siège déchiré, Équipement cassé, Autre dommage. Le serveur refuse les valeurs absentes ou non autorisées. Les observations restent facultatives et libres. Les constats historiques en texte libre restent consultables.

## Facturation et paiements

- **RG13** — Durée facturée = plafond(durée prévue / 24 h); restitution anticipée ne réduit pas cette durée.
- **RG14** — Jours de retard = max(0, plafond((retour réel − fin prévue) / 24 h)).
- **RG15** — Kilomètres supplémentaires = max(0, compteur retour − compteur départ − forfait); chaque type de pénalité apparaît au maximum une fois par contrat.
- **RG16** — Un contrat clôturé possède ses deux états des lieux et exactement une facture. Le retour, les pénalités, la facture, le compteur et la transition sont atomiques. Les montants utilisent DECIMAL et Decimal.
- **RG17** — Facture non payée à l'émission. Le règlement intégral fixe sa date réelle; le règlement est unique. Montants, quantités et identité affichée sont figés à l'émission; une modification ultérieure du modèle ou du client ne change pas la facture réimprimée. Pas de paiement partiel ni de transaction bancaire dans ce périmètre.
- **RG22** — Si un retour réel est tardif, le fait réel est enregistré sans bloquer la clôture. Les futures opérations affectées sont signalées; l'agent doit les modifier, réaffecter ou annuler. Une restitution n'est jamais inventée.
- **RG23** — Les montants facturés sont regroupés par date d'émission; les encaissements par date réelle de paiement.

## Maintenance et alertes

- **RG18** — PLANIFIEE → EN_COURS → TERMINEE ou PLANIFIEE → ANNULEE. Le début réel est enregistré au démarrage. La fin réelle ne précède pas ce début, et coût/compteur sont obligatoires à la clôture. Annulation conservée.
- **RG19** — Une alerte de vidange s'ouvre à 500 km ou moins du seuil.
- **RG20** — Une alerte de visite technique s'ouvre à 15 jours ou moins de l'échéance.
- **RG21** — Une seule alerte ouverte par véhicule et type; les alertes résolues restent historisées. Les INSERT/UPDATE du véhicule déclenchent la mise à jour; une tâche périodique réconcilie les échéances même sans modification.
- **RG24** — Politique retenue : aucune nouvelle location si vidange échue (compteur >= seuil) ou visite technique expirant avant le jour de fin prévue. La visite est valide jusqu'à son jour d'échéance inclus. Une échéance inconnue (NULL) reste à vérifier, mais ne bloque pas automatiquement. Une maintenance peut être planifiée pour un véhicule actif avec entretien échu.
- **RG25** — Types de maintenance codifiés (VIDANGE, VISITE_TECHNIQUE, REPARATION, PNEUMATIQUES, AUTRE). Une clôture de vidange ou visite exige une nouvelle échéance postérieure.
- **RG26** — Les recherches et changements sont contrôlés côté serveur; le verrou MySQL nommé sérialise les écritures applicatives, le jeton de version écarte les formulaires périmés. Les contrôles SQL locaux complètent ces règles; les écritures externes directes ne sont pas prises en charge.

## Hypothèses et périmètre

Une agence, compte opérateur local unique, devise MAD, dates/heures locales cohérentes entre poste, navigateur et serveur MySQL. Les seuils, le mode de facturation, le blocage d'entretien et la conservation des historiques sont des choix de conception proposés pour ce projet; à valider par l'enseignant. Pas d'extension multiagence, d'encaissement bancaire ni de gestion comptable réglementaire.

## Cohérence des clients

- **RG27** — Nom et prénom : 1 à 20 lettres Unicode chacun. Aucun chiffre, espace, trait d'union ni apostrophe.
- **RG28** — Téléphone international canonique E.164 (indicatif de pays/territoire + numéro national, 15 chiffres maximum hors signe +). Plan national validé par le serveur.
- **RG29** — Une ancienne fiche invalide ou sans date d'obtention est à régulariser avant tout nouveau contrat ou départ ; annulation et retour réel restent possibles.

- **RG30** — Un dommage intérieur ou extérieur constaté au retour (au moins un état différent de « Bon état ») rend le véhicule indisponible pour toute nouvelle location, même si ce dommage était déjà présent au départ. Le constat de départ documente l’état initial sans déclencher automatiquement de réparation ni de facturation. Une réparation clôturée avec confirmation positive de remise en état lève le blocage lié au dommage ; les autres conditions de disponibilité restent applicables.
