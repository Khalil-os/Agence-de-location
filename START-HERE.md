# Motora | Your first rental

The interface is in French. This guide uses the exact menu labels so you can follow along on screen. Use fictitious data on a local Windows PC. Each teammate has a separate database. Pushing code to GitHub does not sync records.

**Upgrading an existing installation** — Stop Motora, back up MySQL, extract this package and run `Mise-a-jour-Motora.cmd` once with the MySQL installation account. Fill in the original licence issue dates for existing clients before renting. The two-year minimum applies at client registration and again at rental start. See README.md for full instructions.

## 1. Start the application

1. Extract the entire ZIP to a fresh folder. Install Python 3.12 or 3.13 with tkinter and start MySQL Server 8.4 on port 3306. Workbench alone is a database client. In PowerShell, check Python with `python --version` and tkinter with `python -m tkinter`.
2. Double-click **Lancer Motora Demo.cmd** for examples. The launcher creates .venv and downloads packages on the first run. It adds examples only if all nine tables are empty. **Lancer Motora.cmd** starts without adding examples. Both use the same agence_location_v2 database. If you already use that database, use a separate practice installation to avoid changing real records.
3. The top two fields require an existing MySQL account with installation rights and its password. The suggested motora_app user must already exist if you use it. In the lower fields choose your own Motora login and a different password of 8–256 characters. Click **Vérifier et enregistrer**.
4. Keep the console open. Go to http://127.0.0.1:5050/ and sign in with the Motora account. Ctrl+C in the console stops the server. For daily use follow the dedicated MySQL account instructions in README.md and launch normally.

## 2. Try a rental and check the bill

1. **Modèles** contains the catalog. A Renault Clio model can have several physical cars. **Véhicules** holds the plate, mileage and maintenance dates for each individual car. If starting empty, add a model, an active car with its next oil change well ahead and its technical inspection valid, then a client under **Clients** with a valid licence. Use unique dummy identifiers.
2. In **Véhicules**, search from the current minute to exactly the same time two days later. Pick an available car and click **Créer un contrat**. Check the plate and select a client whose licence covers both days. Enter 200 MAD/day, 500 km included, 2 MAD per extra km and 100 MAD per late day. Save. If the car becomes unavailable, select another explicitly or change the dates.
3. In **Contrats**, open the planned contract. Choose **État de départ**, keep the current odometer reading, record fuel and describe the interior and exterior. Save. The departure must fall within the booking and cannot be in the future. The status becomes **En cours**.
4. Open **État de retour**. For this practice run, return immediately with 550 km added to the departure reading. Select **Bon état** for both inspection fields in this exercise. Any damage blocks further rentals until a repair is completed and confirmed. The return closes the contract, updates mileage and issues a bill.
5. In **Factures** expect **500 MAD**. The booked 48 hours cost 2 × 200 = 400 MAD. The extra 50 km cost 50 × 2 = 100 MAD. Early return does not reduce the booked duration. Three hours late would add one started late day, bringing the total to 600 MAD.
6. Click **Marquer payée** and reload. Check that the payment date remains visible. This records a payment locally without charging a bank account.

Try booking an overlapping period before step 3. The same car should be unavailable. To undo a planned booking use **Annuler**. Once the rental has started, record its return. Completed contracts remain in the history.

For a maintenance exercise choose **Maintenance**, schedule a **Vidange** starting now, click **Démarrer**, then **Terminer**. Enter the cost, mileage and a new oil threshold more than 500 km ahead. Check **Alertes** for that vehicle.

## 3. Trace a change through the code

Open Developer Tools → Network → Fetch/XHR, then save a practice booking. Inspect POST /api/change. The request includes kind (contracts), action (edit), data and version. New records omit id. Existing records include it.

| File | What to look for |
|---|---|
| front end/forms.js | edit builds the form. commit sends the command. processStep handles inspections. |
| front end/session.js | api sends JSON to Flask with the local session. |
| back end/app.py | The change route checks the version and runs the write in a transaction. A stale form triggers a refresh and HTTP 409. Recheck the entry before retrying. |
| back end/metier.py | change dispatches actions. check_slot validates dates. inspect_car handles departure and return. invoice_values computes the charges. |
| database/Creation du database.sql | contrat links a client and a vehicle. etat_des_lieux stores inspections. penalite and facture store charges. |
| front end/data.js and app.js | hydrate replaces the browser's state. render redraws the screen. |

**First small code exercise.** In front end/forms.js change the default late fee in edit from `late: 150` to `late: 100`. Reload and open a new contract. Existing contracts keep their stored prices. Revert the exercise when done. For a billing rule change, update invoice_values and its Python tests as well as any matching JavaScript preview. Restart the server after Python changes.

To inspect records in MySQL Workbench without changing them, run

```sql
USE agence_location_v2;
SELECT id_contrat, id_client, id_vehicule, statut
FROM contrat ORDER BY id_contrat DESC LIMIT 5;
SELECT id_contrat, numero_facture, total, statut_paiement, date_paiement
FROM motora_factures ORDER BY id_contrat DESC LIMIT 5;
```

## 4. Work together

Keep your existing Git clone and its history. Copy only the changed files from this package onto a feature branch after reviewing local edits. Compare with git diff and review new files with git status. Keep .venv, passwords and local configuration off GitHub.

Version 2.3 includes database changes. Use the whole package, including the database scripts and installer.

Run these in the project root. The second command requires Node.js.

```powershell
python -m unittest discover -s tests -v
node tests/test_frontend.js
```

For a separate integration check after setup, use an installation account with permission to create and drop a temporary test database. The script prompts for the MySQL password and removes the test database at the end.

```powershell
.\.venv\Scripts\python.exe tests/integration_mysql.py --run --user root
```

If login setup failed, stop the server, check the MySQL service and credentials, then run `python "back end/lancer.py" --configurer`. This replaces the local login on confirmation. If installation was interrupted, rerun the demo launcher with installation rights. A populated database will not be reset.
