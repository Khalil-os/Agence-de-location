import sys
from pathlib import Path
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"back end"))
from sql_scripts import statements
class SQLScripts(unittest.TestCase):
    def read(self,name):return list(statements((ROOT/"database"/name).read_text(encoding="utf8")))
    def test_schema_tables(self):
        commands=self.read("Creation du database.sql")
        self.assertEqual(sum(s.startswith("CREATE TABLE ") for s in commands),9)
        self.assertTrue(all("agence_location;" not in s for s in commands))
    def test_triggers_and_views(self):
        commands=self.read("03_vues_alertes.sql")
        triggers=[s for s in commands if s.startswith("CREATE TRIGGER")]
        self.assertEqual(len(triggers),8)
        self.assertTrue(all(s.endswith("END") for s in triggers))
        self.assertEqual(sum(s.startswith("CREATE OR REPLACE VIEW") for s in commands),3)
    def test_client_schema(self):
        ddl=" ".join(self.read("Creation du database.sql"))
        self.assertIn("date_obtention_permis DATE NOT NULL",ddl)
        self.assertIn("nom VARCHAR(20) NOT NULL",ddl)
        self.assertIn("telephone VARCHAR(16) NOT NULL",ddl)
        triggers=" ".join(self.read("03_vues_alertes.sql"))
        self.assertIn("DATE_ADD(permis_obtention, INTERVAL 2 YEAR)",triggers)
        self.assertIn("motora_client_update",triggers)
        self.assertIn("motora_contrat_insert",triggers)

    def test_past_planning_guard(self):
        scripts=self.read("03_vues_alertes.sql")
        for name in ("motora_contrat_insert","motora_contrat_guard"):
            trigger=next(s for s in scripts if s.startswith("CREATE TRIGGER "+name+"\n"))
            self.assertIn("IF NEW.statut='PLANIFIE' AND DATE(NEW.date_debut_prevue) < CURDATE()",trigger)
            self.assertIn("Date de debut de location anterieure a la date du jour",trigger)
        # Les historiques EN_COURS / CLOTURE ne sont pas visés.

    def test_seed_transaction(self):
        commands=self.read("02_insert.sql")
        self.assertIn("START TRANSACTION",commands)
        self.assertEqual(commands[-1],"COMMIT")
        self.assertTrue(any("INSERT INTO facture" in s and "montant_location" in s for s in commands))
    def test_incomplete(self):
        with self.assertRaises(ValueError): list(statements("SELECT 1"))
