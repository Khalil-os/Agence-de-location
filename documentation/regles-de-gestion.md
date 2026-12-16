# Règles de gestion

## Parc et clients

- **RG01** · Un modèle peut être décliné en plusieurs véhicules ; un véhicule appartient à un seul modèle.
- **RG02** · L’immatriculation, la CIN et le numéro de permis sont uniques.
- **RG03** · Le kilométrage d’un véhicule ne peut pas diminuer.
- **RG04** · La date de mise en circulation ne peut pas être future.
- **RG05** · Un véhicule suspendu ou retiré est indisponible ; un véhicule engagé ne peut ni changer de modèle ni être désactivé.

## Disponibilité et contrats

- **RG06** · Un contrat concerne un seul client et un seul véhicule.
- **RG07** · La date de fin prévue est postérieure à la date de début.
- **RG08** · Deux opérations (location ou maintenance) d’un même véhicule ne se chevauchent pas ; une opération annulée libère son créneau.
- **RG09** · Le permis du client reste valide jusqu’à la date de retour prévue.
- **RG10** · Le tarif journalier est figé dans le contrat.
- **RG11** · Un contrat passe de Planifié à En cours puis Clôturé ; seul un contrat planifié peut être modifié, supprimé ou annulé.
- **RG12** · Un contrat a au plus un état des lieux de départ et un de retour.

## Facturation

- **RG13** · La durée prévue est arrondie à la journée supérieure ; un retour anticipé ne la réduit pas.
- **RG14** · Chaque tranche de 24 h de retard entamée entraîne une pénalité.
- **RG15** · Chaque kilomètre au-delà du forfait du contrat est facturé.
- **RG16** · Une facture au maximum est émise par contrat, à sa clôture.
- **RG17** · Une facture est Non payée jusqu’à confirmation du règlement.

## Maintenance et alertes

- **RG18** · Une maintenance passe de Planifiée à En cours puis Terminée ; elle peut être annulée tant qu’elle est planifiée.
- **RG19** · Une alerte de vidange s’ouvre à 500 km ou moins du seuil.
- **RG20** · Une alerte de visite technique s’ouvre 15 jours ou moins avant l’échéance.
- **RG21** · Un véhicule n’a qu’une alerte ouverte par type ; elle est résolue quand la condition disparaît.
