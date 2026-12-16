<p align="center">
  <img src="documentation/readme/motora.svg" width="100%" alt="Motora — Gestion de location de véhicules à Casablanca">
</p>

<p align="center">
  <strong>Python 3.14</strong> &nbsp; · &nbsp; Flask &nbsp; · &nbsp; MySQL &nbsp; · &nbsp; JavaScript &nbsp; · &nbsp; Merise
</p>

<p align="center">
  <a href="#interface">Interface</a> &nbsp; / &nbsp;
  <a href="#installation">Installation</a> &nbsp; / &nbsp;
  <a href="#facturation">Facturation</a> &nbsp; / &nbsp;
  <a href="#merise">Merise</a> &nbsp; / &nbsp;
  <a href="#architecture">Architecture</a>
</p>

**Motora** permet à une agence de suivre une location de la remise des clés au règlement de la facture. Le planning réunit les contrats et les interventions d’entretien pour trouver **les voitures libres aux dates demandées**.

## Interface

[![Tableau de bord en mode sombre avec planning hebdomadaire des locations et des interventions](documentation/readme/dashboard.png)](documentation/readme/dashboard.png)

| Connexion · Thème clair | Parc automobile · Thème sombre |
| :---: | :---: |
| [![Connexion à Motora](documentation/readme/connexion.png)](documentation/readme/connexion.png) | [![Recherche de véhicules par période, statut et modèle](documentation/readme/cars.png)](documentation/readme/cars.png) |

<details>
<summary><strong>Voir l’interface mobile</strong></summary>

<p align="center">
  <img src="documentation/readme/mobile-login.png" width="36%" alt="Connexion sur mobile">
  &nbsp;&nbsp;
  <img src="documentation/readme/screen390.png" width="36%" alt="Planning sur mobile">
</p>

</details>

<details>
<summary><strong>Voir le suivi des paiements sur 7, 14 ou 30 jours</strong></summary>

![Montants des factures payées par jour et part du total déjà réglée](documentation/readme/graphs.png)

Les montants sont regroupés par date d’émission. Le bouton **Marquer payée** enregistre le règlement dans MySQL. Il ne déclenche aucune transaction bancaire.

</details>

## Installation

**Environnement testé** · Windows, Python 3.14 avec `pip` et `tkinter`, MySQL local sur le port `3306`.

```powershell
git clone https://github.com/Khalil-os/Agence-de-location.git
cd Agence-de-location
& ".\Lancer Motora.cmd"
```

Si le dossier est déjà sur votre PC, double-cliquez sur **Lancer Motora.cmd**.

1. Au premier lancement, le programme installe les [dépendances Python](back%20end/requirements.txt). Une connexion Internet est nécessaire pour ce téléchargement.
2. Dans la fenêtre de configuration, saisissez les accès MySQL puis choisissez un identifiant et un mot de passe distinct pour Motora. Le compte MySQL doit pouvoir créer la base, les tables, les vues et les déclencheurs.
3. Ouvrez [Motora sur ce PC](http://127.0.0.1:5050/) et connectez-vous. Gardez la console ouverte pendant l’utilisation. Pour arrêter le serveur, appuyez sur `Ctrl+C`.

> [!NOTE]
> Le lanceur crée `agence_location` si elle n’existe pas. Il charge les données fictives uniquement si les neuf tables sont vides. Les dates du jeu d’essai sont calculées le jour de l’insertion.

## Facturation

**Exemple de retour** · Une voiture est louée deux jours à 200 MAD par jour. Le contrat inclut 500 km. Le client parcourt 550 km et rend le véhicule trois heures après l’heure prévue.

| Ligne de facture | Calcul | Montant |
| --- | --- | ---: |
| Location | 2 jours × 200 MAD | 400 MAD |
| Retard | 1 tranche de 24 h entamée × 100 MAD | 100 MAD |
| Kilométrage supplémentaire | (550 − 500) km × 2 MAD | 100 MAD |
| **Total** | | **600 MAD** |

Le tarif reste celui du contrat même si le prix du modèle change. À la clôture, Motora enregistre l’état de retour, les pénalités, le kilométrage et la facture dans **une seule transaction MySQL**. Si une étape échoue, l’ensemble est annulé.

<details>
<summary><strong>Reproduire cet exemple dans l’application</strong></summary>

1. Dans **Véhicules**, recherchez une voiture libre pendant les dernières 51 heures.
2. Créez un contrat de 48 heures se terminant il y a trois heures. Reprenez le tarif, le forfait et les pénalités du tableau.
3. Dans **État de départ**, saisissez l’heure de début prévue. Relevez le compteur et décrivez l’état du véhicule.
4. Dans **État de retour**, gardez l’heure actuelle et ajoutez 550 km au relevé de départ.
5. Cliquez sur **Clôturer et facturer**, vérifiez les trois lignes puis imprimez la facture ou enregistrez-la en PDF.

Ce parcours ajoute un vrai contrat à la base locale. Utilisez les fiches fictives pour la démonstration.

</details>

## Merise

Projet de fin de module **Systèmes d’information et bases de données** · Sujet 2.

| [MCD · Conceptuel](documentation/MCD.png) | [MLD · Logique](documentation/MLD.png) | [MPD · Physique](documentation/MPD.png) |
| :---: | :---: | :---: |
| [![Entités et associations](documentation/MCD.png)](documentation/MCD.png) | [![Relations et clés étrangères](documentation/MLD.png)](documentation/MLD.png) | [![Tables, types et contraintes MySQL](documentation/MPD.png)](documentation/MPD.png) |

Un **modèle** définit les caractéristiques communes et le tarif de référence. Chaque **véhicule** possède sa propre plaque, son compteur et ses échéances. Deux voitures du même modèle peuvent donc avoir des disponibilités différentes.

**Dossier d’analyse** · [Règles de gestion](documentation/regles-de-gestion.md) · [Dictionnaire des données](documentation/dictionnaire.md)

| Script | Rôle |
| --- | --- |
| [Création du schéma](database/Creation%20du%20database.sql) | 9 tables, clés étrangères et contraintes d’intégrité |
| [Données de démonstration](database/02_insert.sql) | 8 modèles, 16 véhicules, 16 clients, 29 contrats et 18 factures |
| [Vues et déclencheurs](database/03_vues_alertes.sql) | `motora_parc`, `motora_factures` et deux déclencheurs sur `vehicule` |

Une alerte s’ouvre à **500 km** de la prochaine vidange ou à **15 jours** de la visite technique. Le serveur vérifie aussi les visites au chargement des données, car une échéance peut approcher sans modification de la fiche véhicule.

## Architecture

```mermaid
flowchart LR
    A["Interface web<br/>HTML · CSS · JavaScript"] <-->|HTTP · JSON| B["API locale<br/>Flask · Waitress"]
    B <--> C["Règles de gestion<br/>Python"]
    C <-->|SQL| D[("MySQL<br/>agence_location")]
```

| Pour explorer… | Fichiers |
| --- | --- |
| Le planning, le parc et les graphiques | [app.js](front%20end/app.js) · [insights.js](front%20end/insights.js) |
| La saisie des contrats et les états des lieux | [forms.js](front%20end/forms.js) |
| Les sessions et les routes HTTP | [session.js](front%20end/session.js) · [app.py](back%20end/app.py) |
| Les disponibilités, les pénalités et la clôture | [metier.py](back%20end/metier.py) |
| L’installation et le démarrage | [installer.py](back%20end/installer.py) · [lancer.py](back%20end/lancer.py) |

**Utilisation locale** · Motora utilise un compte administrateur unique et écoute sur `127.0.0.1`. Windows protège la configuration avec DPAPI en dehors du dépôt. Le mot de passe du site est haché avec scrypt.

[Guide de prise en main et changement des accès](front%20end/README.md)

