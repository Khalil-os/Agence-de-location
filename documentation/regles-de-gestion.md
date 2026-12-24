# Règles de gestion — Motora v2
Projet n°2 : agence de location de véhicules (Merise & bases de données).

## Parc et clients

- **RG01** — Un modèle peut être décliné en 0 à N véhicules. Chaque véhicule correspond à un seul modèle.
- **RG02** — Immatriculation, CIN et numéro de permis sont uniques.
- **RG03** — Le kilométrage courant d'un véhicule est positif ou nul et ne peut diminuer, même lors d'un UPDATE SQL.
- **RG04** — La mise en circulation ne peut être future.
- **RG05** — Un véhicule suspendu ou retiré ne peut être engagé. Un véhicule avec contrat ou intervention planifiée/en cours ne peut changer de modèle ni être désactivé.
- **RG06** — Un contrat concerne exactement un client et un véhicule.
- **RG07** — Début prévu < fin prévue. Une nouvelle opération ne peut avoir une fin déjà passée. L'intervalle réservé est semi-ouvert [début, fin[ : deux périodes contiguës sont compatibles.
- **RG08** — Les contrats et maintenances non annulés d'un véhicule ne peuvent se chevaucher à la planification. Le serveur utilise les dates réelles lorsqu'elles sont connues. Une opération encore en cours après sa fin prévue empêche toute nouvelle réservation dont la libération dépend de cette opération. Le départ effectif est revérifié sous verrou transactionnel.
- **RG09** — Le permis reste valide jusqu'au jour de fin prévue inclus. Modifier l'expiration d'un client ne doit pas invalider un contrat planifié ou en cours. Le contrôle est répété lors du départ.
- **RG10** — Le tarif journalier, le forfait total et les tarifs de pénalité sont enregistrés dans le contrat; ils peuvent être négociés pendant la planification mais sont immuables dès le départ, indépendamment du tarif courant du modèle.
- **RG11** — PLANIFIE → EN_COURS → CLOTURE ou PLANIFIE → ANNULE. Seul un contrat planifié est modifiable. L'annulation conserve l'historique; pas de suppression physique des contrats par l'application.
- **RG12** — Au maximum un état de départ et de retour par contrat. Le départ réel doit se situer dans la plage prévue; une restitution réelle ne précède pas le départ et son kilométrage est au moins celui du départ et celui du dernier compteur mémorisé.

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

- **RG27** — Deux ans de permis révolus à la date de début prévue, vérifiés à la réservation et au départ. Le 29 février donne le 28 février deux ans après. La date est obligatoire pour un nouveau client. Les données manquantes après migration bloquent toute nouvelle location.
- **RG28** — Le retour exige deux choix explicites. Tout choix autre que « Bon état » immobilise le véhicule sans bloquer la facturation. Une alerte de réparation est calculée à partir de reparation_requise.
- **RG29** — Seule une réparation terminée avec confirmation positive de remise en état lève cette immobilisation. Les autres conditions de disponibilité restent applicables.

## Hypothèses et périmètre

Une agence, compte opérateur local unique, devise MAD, dates/heures locales cohérentes entre poste, navigateur et serveur MySQL. Les seuils, le mode de facturation, le blocage d'entretien et la conservation des historiques sont des choix de conception proposés pour ce projet; à valider par l'enseignant. Pas d'extension multiagence, d'encaissement bancaire ni de gestion comptable réglementaire.
