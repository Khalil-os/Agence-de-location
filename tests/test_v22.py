import unittest
from datetime import datetime, timedelta
from test_metier import Cursor, contract, fixture, m, stamp


class RentalRules(unittest.TestCase):
    def setUp(self):
        self.now, self.car, self.p, self.s = fixture()
        self.cur = Cursor()
        self.x = contract(self.now, "En cours", -1, 1)
        self.x["departure"] = dict(time=self.x["start"], km=10000)
        self.obs = dict(time=stamp(self.now), km=10100, level=50,
                        outside="Bon état", inside="Bon état")

    def test_anniversary(self):
        p = dict(obtained="2022-03-05", expires="2030-01-01")
        end = datetime(2024, 3, 7)
        self.assertTrue(m.licence_error(p, datetime(2024, 3, 4), end))
        self.assertIsNone(m.licence_error(p, datetime(2024, 3, 5), end))

    def test_leap_day(self):
        self.assertIsNone(m.licence_error(dict(obtained="2020-02-29", expires="2025-01-01"),
                                           datetime(2022, 2, 28), datetime(2022, 3, 1)))

    def test_legacy_and_new_licence(self):
        for issued in [None, self.now.date().isoformat()]:
            self.p["obtained"] = issued
            x = contract(self.now, start=-1, finish=2)
            x["start"] = max(x["start"], self.now.date().isoformat()+"T00:00")
            with self.assertRaises(m.Invalid):
                m.edit(self.cur, self.s, "contracts", None, x)
            with self.assertRaises(m.Invalid):
                m.inspect_car(self.cur, self.s, x, self.car, True, self.obs)
        self.assertFalse(self.cur.calls)

    def test_licence_edit(self):
        self.s["contracts"] = [contract(self.now, start=1, finish=2)]
        with self.assertRaisesRegex(m.Invalid, "Deux ans"):
            m.edit(self.cur, self.s, "clients", self.p,
                   dict(self.p, license="TEST", obtained=self.now.date().isoformat()))

    def test_good_return_legacy(self):
        self.p["obtained"] = None
        m.inspect_car(self.cur, self.s, self.x, self.car, False, self.obs)
        self.assertNotIn("reparation_requise", self.cur.calls[-2][0])

    def test_damage_closes_and_blocks(self):
        for key, choices in m.INSPECTION_CHOICES.items():
            for damage in choices[1:]:
                cur = Cursor()
                m.inspect_car(cur, self.s, self.x, self.car, False, dict(self.obs, **{key:damage}))
                self.assertTrue(any("INSERT INTO facture" in sql for sql, _ in cur.calls))
                self.assertIn("reparation_requise", cur.calls[-2][0])
                self.assertEqual(cur.calls[-2][1], [10100, 1, 1])
                self.assertIn("CLOTURE", cur.calls[-1][1])

    def test_unknown_choice_rejected(self):
        with self.assertRaises(m.Invalid):
            m.inspect_car(self.cur, self.s, self.x, self.car, False, dict(self.obs, inside="??"))
        self.assertFalse(self.cur.calls)

    def test_repair_block(self):
        self.car["repair"] = True
        end = self.now + timedelta(hours=3)
        self.assertEqual(m.availability(self.s, self.now, end), [])
        self.assertEqual(m.availability(self.s, self.now, end, rental=False), [1])
        self.s["contracts"] = [contract(self.now, start=-1, finish=1)]
        self.assertIn("Réparation", m.planning_conflicts(self.s)[0]["reason"])
        with self.assertRaisesRegex(m.Invalid, "Réparation"):
            m.inspect_car(self.cur, self.s, self.s["contracts"][0], self.car, True, self.obs)

    def test_repair_confirmation(self):
        self.car["repair"] = True
        x = dict(self.x, type="Réparation", actualStart=self.x["start"])
        data = dict(actual=stamp(self.now), km=10100, cost=350)
        with self.assertRaises(m.Invalid):
            m.service(self.cur, self.s, x, self.car, False, data)
        for kind, answer, release in [("Réparation","Non",False), ("Autre","Oui",False),
                                      ("Réparation","Oui",True)]:
            cur = Cursor()
            m.service(cur, self.s, dict(x,type=kind), self.car, False, dict(data, restored=answer))
            self.assertEqual("reparation_requise" in cur.calls[0][0], release)
            if release:
                self.assertEqual(cur.calls[0][1], [10100,0,1])
