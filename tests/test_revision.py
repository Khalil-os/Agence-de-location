"""Cas limites concernant les modifications et les périodes de réservation."""
import unittest
from datetime import timedelta
from test_metier import Cursor, contract, fixture, m, stamp


class Revision(unittest.TestCase):
    def setUp(self):
        self.now, self.car, self.client, self.state = fixture()
        self.car["color"] = "Bleu"
        self.cur = Cursor()

    def edit_car(self, **changes):
        return m.edit(self.cur, self.state, "cars", self.car, dict(self.car, **changes))

    def test_counter_locked_during_rental_and_service(self):
        for kind in ("contracts", "maintenance"):
            self.state[kind] = [contract(self.now, "En cours", -5, -1)]
            with self.assertRaisesRegex(m.Invalid, "Compteur"):
                self.edit_car(km=11000)
            self.state[kind] = []
        self.assertFalse(self.cur.calls)
        self.edit_car(km=10100)

    def test_rejected_edit_does_not_create_penalty(self):
        x = contract(self.now, "En cours", -2, 2)
        x["departure"] = dict(time=x["start"], km=10000)
        self.state["contracts"] = [x]
        with self.assertRaises(m.Invalid):
            self.edit_car(km=11000)
        m.inspect_car(self.cur, self.state, x, self.car, False,
                      dict(time=stamp(self.now), km=10100, level=80, outside="Bon état", inside="Bon état"))
        self.assertFalse(any("INSERT INTO penalite" in q for q, _ in self.cur.calls))
        self.assertTrue(any("INSERT INTO facture" in q for q, _ in self.cur.calls))

    def test_cannot_bypass_service(self):
        for fields in [dict(oil=99999), dict(visit=None), dict(visit="2099-12-31")]:
            with self.assertRaisesRegex(m.Invalid, "échéances"):
                self.edit_car(**fields)
        self.assertFalse(self.cur.calls)
        self.edit_car(color="Noir")

    def test_initial_values_and_optional_visit(self):
        m.edit(self.cur, self.state, "cars", None, dict(self.car, visit="", oil=25000))
        self.car["visit"] = None
        self.edit_car(visit="", color="Gris")

    def test_service_updates_visit(self):
        x = dict(contract(self.now, "En cours", -2, 2), type="Visite technique",
                 actualStart=stamp(self.now - timedelta(hours=1)))
        m.service(self.cur, self.state, x, self.car, False,
                  dict(km=10001, actual=stamp(self.now), visit="2099-12-31", cost=200))
        self.assertIn("date_prochaine_visite", self.cur.calls[0][0])

    def test_pre_circulation_blocked_for_both_operations(self):
        self.car["since"] = (self.now.date() + timedelta(days=1)).isoformat()
        for rental in (False, True):
            self.assertEqual(m.availability(self.state, self.now,
                             self.now + timedelta(days=2), rental, self.now), [])
            self.assertEqual(m.availability(self.state, self.now + timedelta(days=1),
                             self.now + timedelta(days=2), rental, self.now), [1])

    def test_cannot_move_circulation_after_history(self):
        self.state["contracts"] = [contract(self.now, "Clôturé", -72, -24)]
        with self.assertRaisesRegex(m.Invalid, "circulation"):
            self.edit_car(since=self.now.date().isoformat())

    def test_expired_departure_cannot_be_backdated(self):
        x = contract(self.now, finish=0)
        self.state["contracts"] = [x]
        with self.assertRaisesRegex(m.Invalid, "expirée"):
            m.inspect_car(self.cur, self.state, x, self.car, True,
                          dict(time=x["start"], km=10000, level=80, outside="Bon état", inside="Bon état"))
        self.assertFalse(self.cur.calls)

    def test_expired_alert_and_release(self):
        self.state["contracts"] = [contract(self.now, finish=-1)]
        self.state["maintenance"] = [contract(self.now, "Planifiée", -12, -1)]
        alerts = m.planning_conflicts(self.state, self.now)
        self.assertEqual(len(alerts), 2)
        self.assertTrue(all("expirée" in a["reason"] for a in alerts))
        self.edit_car(admin="Suspendu")
        self.assertEqual(m.availability(self.state, self.now,
                         self.now + timedelta(hours=1), now=self.now), [1])
        m.change(self.cur, self.state, dict(action="cancel", kind="contracts", id=1))
        self.assertIn("ANNULE", self.cur.calls[-1][1])

    def test_future_plan_still_protects_car(self):
        self.state["contracts"] = [contract(self.now, start=1, finish=3)]
        with self.assertRaisesRegex(m.Invalid, "engagé"):
            self.edit_car(admin="Suspendu")
