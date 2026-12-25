"""Les états des lieux de départ et de retour utilisent les mêmes choix."""
import unittest
from test_metier import Cursor, contract, fixture, m, stamp


class InspectionChoices(unittest.TestCase):
    def setUp(self):
        self.now, self.car, self.client, self.state = fixture()
        self.x = contract(self.now, start=-1, finish=1)
        self.state["contracts"] = [self.x]
        self.obs = dict(time=stamp(self.now), km=self.car["km"], level=90,
                        outside="Bon état", inside="Bon état", notes="Constat avant remise des clés.")

    def start(self, cur, **changes):
        return m.change(cur, self.state, dict(kind="contracts", action="start",
                         id=self.x["id"], data=dict(self.obs, **changes)))

    def test_every_predefined_choice_can_be_recorded_at_departure(self):
        for key, choices in m.INSPECTION_CHOICES.items():
            for choice in choices:
                with self.subTest(key=key, choice=choice):
                    cur = Cursor()
                    self.assertEqual(self.start(cur, **{key: choice}), self.x["id"])
                    sql, args = cur.calls[0]
                    self.assertIn("INSERT INTO etat_des_lieux", sql)
                    self.assertIn(choice, args)
                    self.assertIn("DEPART", args)
                    self.assertIn(self.obs["notes"], args)
                    self.assertNotIn(choice, sql)
                    self.assertEqual(len(cur.calls), 3)
                    self.assertFalse(any("facture" in q or "penalite" in q or
                                         "reparation_requise" in q for q, _ in cur.calls))
                    self.assertEqual(cur.calls[-1][1], ["EN_COURS", self.x["id"]])

    def test_departure_refuses_unknown_or_missing_values_before_writes(self):
        for key in m.INSPECTION_CHOICES:
            for value in ("", None, "Propre", "Texte libre", "' OR 1=1 --", 7):
                with self.subTest(key=key, value=value):
                    cur = Cursor()
                    with self.assertRaises(m.Invalid):
                        self.start(cur, **{key: value})
                    self.assertEqual(cur.calls, [])

    def test_legacy_departure_still_allows_return(self):
        self.x["status"] = "En cours"
        self.x["departure"] = dict(time=self.x["start"], km=self.car["km"],
                                   outside="Bon état", inside="Propre")
        cur = Cursor()
        m.change(cur, self.state, dict(kind="contracts", action="finish", id=self.x["id"],
                 data=dict(self.obs, inside="Tache")))
        self.assertTrue(any("INSERT INTO facture" in q for q, _ in cur.calls))
        self.assertIn("reparation_requise", cur.calls[-2][0])
        self.assertEqual(cur.calls[-1][1], ["CLOTURE", self.x["id"]])


if __name__ == "__main__":
    unittest.main()
