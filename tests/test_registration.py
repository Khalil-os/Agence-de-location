import unittest
from unittest.mock import patch
from datetime import date
from test_metier import Cursor, fixture, m
from client_rules import permit_dates


class Registration(unittest.TestCase):
    def test_identity_documents(self):
        for code in ("CIN_CNIE", "PASSEPORT", "CARTE_INTERNATIONALE"):
            data = dict(documentType=code, documentNumber="  001-A  ")
            self.assertEqual(m.parse(data.keys(), data),
                             dict(documentType=code, documentNumber="001-A"))
        for code, number in [("", "A"), ("UNKNOWN", "A"), (None, "A"),
                             ("PASSEPORT", "  "), ("CIN_CNIE", "X"*31),
                             ("CARTE_INTERNATIONALE", None)]:
            data = dict(documentType=code, documentNumber=number)
            with self.assertRaises(m.Invalid):
                m.parse(data.keys(), data)

    def save(self, issued, editing=False):
        _, _, client, state = fixture()
        data = dict(client, obtained=issued, expires='2035-01-01', license='TEST-123',
                    email='', address='', phoneRegion='MA')
        self.cur = Cursor()
        with patch('client_rules.date', wraps=date) as clock:
            clock.today.return_value = date(2026,12,24)
            m.change(self.cur, state, dict(kind='clients', action='edit',
                     id=1 if editing else None, data=data))

    def test_rejected_before_insert_or_update(self):
        for editing in (False, True):
            with self.assertRaisesRegex(m.Invalid, '2 ans'):
                self.save('2024-12-25', editing)
            self.assertEqual(self.cur.calls, [])

    def test_exact_anniversary(self):
        self.save('2024-12-24')
        self.assertEqual(len(self.cur.calls),1)
        self.assertIn('INSERT INTO client', self.cur.calls[0][0])

    def test_missing_or_future(self):
        for value in (None, '', '2027-01-01'):
            with self.assertRaises(m.Invalid):
                self.save(value)
            self.assertFalse(self.cur.calls)

    def test_leap_day(self):
        values = date(2024,2,29), date(2034,2,28)
        self.assertTrue(permit_dates(*values,date(2026,2,27)))
        self.assertIsNone(permit_dates(*values,date(2026,2,28)))

    def test_demo_profiles(self):
        from pathlib import Path
        from sql_scripts import statements
        import re
        folder = Path(__file__).resolve().parents[1] / 'database'
        sql = (folder/'02_insert.sql').read_text()
        demo = sql.split('-- CLIENT (16)')[1].split(') AS exemples')[0]
        rows = [line for line in demo.splitlines() if "'DEMO-" in line]
        self.assertEqual(len(rows),16)
        migration = (folder/'04_migration_demo.sql').read_text()
        self.assertEqual(len(list(statements(migration))),4)
        for row in rows:
            first,last,cin,phone,email,address,license_id = re.findall("'([^']*)'", row)
            self.assertIsNone(m.client_reason(dict(first=first,last=last,phone=phone,
                                obtained="2015-01-01",expires="2035-01-01")))
            self.assertIn('INTERVAL 5 YEAR', row)
            for marker in [email,cin,license_id]:
                self.assertIn("'"+marker+"'",migration)
        self.assertEqual(len([r for r in sql.splitlines() if "SELECT 'RETOUR'" in r
                              and "'Bon état', 'Bon état'" in r]),18)
        departures = [r for r in sql.splitlines() if "SELECT 'DEPART'" in r]
        self.assertEqual(len(departures), 25)
        self.assertFalse(any("'Propre'" in r for r in departures))

    def test_sql_guards(self):
        from pathlib import Path
        from sql_scripts import statements
        sql = (Path(__file__).resolve().parents[1] / 'database' / '03_vues_alertes.sql').read_text()
        for suffix in ['insert','update']:
            trigger = next(t for t in statements(sql) if t.startswith("CREATE TRIGGER motora_client_"+suffix))
            self.assertIn("DATE_ADD(NEW.date_obtention_permis, INTERVAL 2 YEAR) > CURDATE()", trigger)
