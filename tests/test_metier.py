"""Tests de régression sans serveur MySQL; les écritures observées utilisent un faux curseur."""
import sys
import unittest
from pathlib import Path
from datetime import date, datetime, timedelta
from decimal import Decimal
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "back end"))
import metier as m

def stamp(x): return x.isoformat(timespec="minutes")

def fixture():
    now = datetime.now().replace(second=0, microsecond=0)
    car = dict(id=1, mid=1, admin="Actif", since="2020-01-01", km=10000, oil=20000,
               visit=(now.date()+timedelta(days=90)).isoformat(), plate="TEST-1")
    client = dict(id=1, obtained=(now.date()-timedelta(days=1800)).isoformat(), expires=(now.date()+timedelta(days=120)).isoformat(),
                  first="Ray", last="Test", documentType="CIN_CNIE", documentNumber="TEST", phone="+212600000000")
    model = dict(id=1, brand="Renault", model="Clio")
    state = dict(cars=[car], clients=[client], models=[model], contracts=[], maintenance=[])
    return now, car, client, state

def contract(now, status="Planifié", start=-48, finish=0, ident=1):
    return dict(id=ident, car=1, client=1, status=status, start=stamp(now+timedelta(hours=start)),
                finish=stamp(now+timedelta(hours=finish)), price=200, limit=500, late=100, extra=2)

class Cursor:
    def __init__(self): self.calls=[]; self.lastrowid=99
    def execute(self, statement, args=None): self.calls.append((statement,args))

class Rules(unittest.TestCase):
    def setUp(self):
        self.now,self.car,self.client,self.state=fixture()

    def slot(self,start,end,**kwargs):
        return m.check_slot(self.state,self.car,self.now+timedelta(hours=start),
                            self.now+timedelta(hours=end),now=self.now,**kwargs)

    def test_adjacent_slots(self):
        self.state["contracts"]=[contract(self.now,start=2,finish=4)]
        self.slot(0,2)
        self.slot(4,6)

    def test_same_day_booking_and_invoice(self):
        start=(self.now+timedelta(days=2)).replace(hour=9,minute=0)
        finish=start.replace(hour=18)
        data=dict(car=1,client=1,start=stamp(start),finish=stamp(finish),
                  price=450,limit=500,extra=2,late=150)
        cur=Cursor()
        self.assertEqual(m.edit(cur,self.state,"contracts",None,data),99)
        self.assertIn("INSERT INTO contrat",cur.calls[0][0])
        data["departure"]={"km":self.car["km"],"time":stamp(start)}
        invoice=m.invoice_values(self.state,data,self.car,finish,self.car["km"])
        self.assertEqual(invoice["jours_factures"],1)
        self.assertEqual(invoice["montant_location"],Decimal("450"))

    def test_finished_period_still_rejected(self):
        x=contract(self.now,start=-24,finish=-1)
        with self.assertRaisesRegex(m.Invalid,"déjà terminée"):
            m.edit(Cursor(),self.state,"contracts",None,x)

    def test_backdated_booking_with_future_return_rejected(self):
        start=(self.now-timedelta(days=1)).replace(hour=9,minute=0)
        finish=(self.now+timedelta(days=1)).replace(hour=18,minute=0)
        data=dict(car=1,client=1,start=stamp(start),finish=stamp(finish),
                  price=450,limit=500,extra=2,late=150)
        cur=Cursor()
        with self.assertRaisesRegex(m.Invalid,"antérieur à aujourd"):
            m.edit(cur,self.state,"contracts",None,data)
        with self.assertRaisesRegex(m.Invalid,"antérieur à aujourd"):
            m.edit(cur,self.state,"contracts",dict(data,id=1,status="Planifié"),data)
        self.assertEqual(cur.calls,[])

    def test_no_backdated_availability_or_maintenance(self):
        start = self.now - timedelta(days=1)
        finish = self.now + timedelta(days=1)
        for rental in (False, True):
            with self.assertRaisesRegex(m.Invalid, "antérieur à aujourd"):
                m.availability(self.state, start, finish, rental, self.now)
        data = dict(car=1, start=stamp(start), finish=stamp(finish), type="Vidange")
        cur = Cursor()
        for old in (None, dict(id=1, status="Planifiée")):
            with self.assertRaisesRegex(m.Invalid, "antérieur à aujourd"):
                m.edit(cur, self.state, "maintenance", old, data)
        data["start"] = data["finish"]
        with self.assertRaisesRegex(m.Invalid, "La fin doit suivre"):
            m.edit(cur, self.state, "maintenance", None, data)
        self.assertFalse(cur.calls)
        data["start"] = stamp(self.now.replace(hour=0, minute=0))
        self.assertEqual(m.edit(cur, self.state, "maintenance", None, data), 99)

    def test_booking_today_with_future_return_allowed(self):
        # Le critère demandé est la date calendaire, pas l'heure.
        start=self.now.replace(hour=0,minute=0)
        finish=(self.now+timedelta(days=1)).replace(hour=10,minute=0)
        data=dict(car=1,client=1,start=stamp(start),finish=stamp(finish),
                  price=450,limit=500,extra=2,late=150)
        self.assertEqual(m.edit(Cursor(),self.state,"contracts",None,data),99)

    def test_overlapping_contract(self):
        self.state["contracts"]=[contract(self.now,start=2,finish=4)]
        with self.assertRaises(m.Invalid): self.slot(3,5)

    def test_cancelled_releases(self):
        self.state["contracts"]=[contract(self.now,"Annulé",2,4)]
        self.slot(3,5)

    def test_maintenance_blocks(self):
        self.state["maintenance"]=[contract(self.now,"Planifiée",2,4)]
        with self.assertRaises(m.Invalid): self.slot(3,5)

    def test_overdue_unknown_return(self):
        self.state["contracts"]=[contract(self.now,"En cours",-10,-1)]
        with self.assertRaisesRegex(m.Invalid,"incertaine"): self.slot(72,96)

    def test_actual_return_releases(self):
        x=contract(self.now,"Clôturé",-48,-2)
        x["arrival"]={"time":stamp(self.now-timedelta(hours=1))}
        self.state["contracts"]=[x]
        self.slot(0,1)

    def test_start_second_operation_rejected(self):
        self.state["contracts"]=[contract(self.now,"En cours",-1,1)]
        with self.assertRaises(m.Invalid): self.slot(3,4,starting=True)

    def test_non_active_rejected(self):
        self.car["admin"]="Suspendu"
        with self.assertRaises(m.Invalid): self.slot(3,4)

    def test_due_oil_only_blocks_rental(self):
        self.car["oil"]=self.car["km"]
        with self.assertRaisesRegex(m.Invalid,"Vidange"): self.slot(3,4)
        self.slot(3,4,rental=False)

    def test_visit_end_date(self):
        self.car["visit"]=self.now.date().isoformat()
        with self.assertRaisesRegex(m.Invalid,"Visite"): self.slot(48,72)

    def test_availability(self):
        self.assertEqual(m.availability(self.state,self.now,self.now+timedelta(hours=2),now=self.now),[1])
        self.car["admin"]="Retiré"
        self.assertEqual(m.availability(self.state,self.now,self.now+timedelta(hours=2),now=self.now),[])

    def test_availability_rejects_equal_and_inverted_intervals(self):
        start = self.now.replace(hour=9, minute=0)
        for finish in (start, start-timedelta(minutes=1)):
            for state in (self.state, {**self.state, "cars": []}):
                with self.subTest(finish=finish, cars=len(state["cars"])):
                    with self.assertRaisesRegex(m.Invalid, "La fin doit suivre le début"):
                        m.availability(state, start, finish, now=self.now)
        self.assertEqual(m.availability(self.state, start, start+timedelta(minutes=1),
                                        now=self.now), [1])

    def test_late_return_threatens_next(self):
        x=contract(self.now,"Clôturé",-50,-2)
        x["arrival"]={"time":stamp(self.now-timedelta(minutes=10))}
        y=contract(self.now,"Planifié",-1,24,2)
        self.state["contracts"]=[x,y]
        self.assertEqual([z["id"] for z in m.planning_conflicts(self.state,self.now)],[2])

    def test_overdue_threatens_future_plan(self):
        self.state["contracts"]=[contract(self.now,"En cours",-20,-1),contract(self.now,"Planifié",3,5,2)]
        self.assertEqual(m.planning_conflicts(self.state,self.now)[0]["id"],2)

    def test_permit_edit_does_not_invalidate_engaged_contract(self):
        self.state["contracts"]=[contract(self.now,start=24,finish=48)]
        payload={**self.client,"last":"Test","expires":self.now.date().isoformat(),
                 "license":"DEMO","email":"","address":""}
        with self.assertRaisesRegex(m.Invalid,"permis"): m.edit(Cursor(),self.state,"clients",self.client,payload)

    def test_client_names(self):
        for value in ["Élodie", "محمد", "A"*20]:
            self.assertEqual(m.parse(["first"], {"first":value})["first"], value)
        for value in ["", "A"*21, "Jean-Luc", "El Amrani", "Ray2", "Ray!", "123"]:
            with self.assertRaises(m.Invalid):
                m.parse(["last"], {"last":value})

    def test_international_phone(self):
        for number, region in [("+212612345678","MA"), ("+33612345678","FR"), ("+12025550123","US")]:
            self.assertEqual(m.parse(["phone"], {"phone":number,"phoneRegion":region})["phone"], number)
        for number, region in [("0612345678","MA"),("+2120612345678","MA"),("+999123456789",None),
                               ("+21212","MA"),("+2121234567890123","MA"),("+33612345678","MA"),
                               ("+21261234567a","MA")]:
            with self.assertRaises(m.Invalid):
                m.parse(["phone"], {"phone":number,"phoneRegion":region})

    def test_permit_date_rules(self):
        from client_rules import permit_dates, permit_period, two_years_after
        today=date(2026,12,24)
        obtained=date(2024,12,24)
        expires=date(2027,1,10)
        self.assertIsNotNone(permit_dates(today,expires,today))
        self.assertIsNotNone(permit_dates(date(2026,12,25),expires,today))
        self.assertIsNotNone(permit_dates(obtained,obtained,today))
        self.assertIsNotNone(permit_dates(obtained,date(2024,12,23),today))
        self.assertIsNone(permit_period(obtained,expires,today,expires,today))
        self.assertIsNotNone(permit_period(obtained,expires,date(2026,12,23),expires,today))
        self.assertIsNotNone(permit_period(obtained,expires,today,date(2027,1,11),today))
        self.assertIsNotNone(permit_period(None,expires,today,expires,today))
        self.assertEqual(two_years_after(date(2024,2,29)),date(2026,2,28))

    def test_new_contract_and_departure_require_permit(self):
        x=contract(self.now,start=-1,finish=48)
        x["start"]=max(x["start"],self.now.date().isoformat()+"T00:00")
        self.client["obtained"]=self.now.date().isoformat()
        cur=Cursor()
        with self.assertRaisesRegex(m.Invalid,"2 ans"):
            m.edit(cur,self.state,"contracts",None,x)
        self.state["contracts"]=[x]
        self.assertIn("2 ans",m.planning_conflicts(self.state,self.now)[0]["reason"])
        with self.assertRaisesRegex(m.Invalid,"2 ans"):
            m.inspect_car(cur,self.state,x,self.car,True,dict(time=stamp(self.now),km=self.car["km"],
                level=100,outside="Bon état",inside="Bon état",notes=""))
        self.assertFalse(cur.calls)

    def test_legacy_return_allowed(self):
        self.client["obtained"]=None
        x=contract(self.now,"En cours",-51,-3)
        x["departure"]={"km":10000,"time":x["start"]}
        self.state["contracts"]=[x]
        cur=Cursor()
        m.inspect_car(cur,self.state,x,self.car,False,dict(time=stamp(self.now),km=10550,
                      level=80,outside="Bon état",inside="Bon état",notes=""))
        self.assertIn("CLOTURE",cur.calls[-1][1])

    def test_maintenance_enum(self):
        self.assertEqual(m.parse(["type"],{"type":"Vidange"})["type"],"VIDANGE")
        with self.assertRaises(m.Invalid): m.parse(["type"],{"type":"vidangee"})

    def test_decimal_and_bounds(self):
        self.assertEqual(m.parse(["price"],{"price":0.1})["price"],Decimal("0.1"))
        for bad in [-1,0,0.001,float("nan"),float("inf")]:
            with self.assertRaises(m.Invalid): m.parse(["price"],{"price":bad})
        with self.assertRaises(m.Invalid): m.parse(["car"],{"car":0})

    def test_invoice_600(self):
        x=contract(self.now,"En cours",-51,-3)
        x["departure"]={"km":10000,"time":x["start"]}
        b=m.invoice_values(self.state,x,self.car,self.now,10550)
        self.assertEqual((b["jours_factures"],b["jours_retard"],b["km_supplementaires"]),(2,1,50))
        self.assertEqual(b["montant_location"]+b["montant_retard"]+b["montant_km"],Decimal("600"))
        self.assertEqual(b["nom_client_facture"],"Ray Test · CIN / CNIE TEST")

    def test_invoice_early_return_no_negative_penalty(self):
        x=contract(self.now,"En cours",-12,12)
        x["departure"]={"km":10000,"time":x["start"]}
        b=m.invoice_values(self.state,x,self.car,self.now,10400)
        self.assertEqual((b["jours_factures"],b["jours_retard"],b["km_supplementaires"]),(1,0,0))

    def test_late_return_writes_all_business_rows(self):
        x=contract(self.now,"En cours",-51,-3)
        x["departure"]={"km":10000,"time":x["start"]}
        self.state["contracts"]=[x,contract(self.now,"Planifié",-1,48,2)]
        cur=Cursor()
        m.change(cur,self.state,{"action":"finish","kind":"contracts","id":1,"data":
            {"time":stamp(self.now),"km":10550,"level":80,"outside":"Bon état","inside":"Bon état","notes":""}})
        self.assertEqual(len(cur.calls),6)
        self.assertIn("INSERT INTO etat_des_lieux",cur.calls[0][0])
        self.assertIn("INSERT INTO facture",cur.calls[3][0])
        self.assertIn("UPDATE vehicule",cur.calls[4][0])
        self.assertIn("UPDATE contrat",cur.calls[5][0])

    def test_maintenance_closure_real_start(self):
        x=contract(self.now,"En cours",-3,3); x.update(type="Vidange",actualStart=stamp(self.now-timedelta(hours=1)))
        self.state["maintenance"]=[x]
        cur=Cursor()
        m.change(cur,self.state,{"action":"finish","kind":"maintenance","id":1,"data":
            {"actual":stamp(self.now),"km":10001,"cost":350,"oil":20001}})
        self.assertIn("km_prochaine_vidange",cur.calls[0][0])
        self.assertIn("TERMINEE",cur.calls[1][1])
        with self.assertRaises(m.Invalid):
            m.service(cur,self.state,x,self.car,False,{"actual":stamp(self.now-timedelta(hours=2)),"km":10001,"cost":350,"oil":20001})

    def test_cancel_instead_delete(self):
        self.state["contracts"]=[contract(self.now,start=3,finish=4)]
        cur=Cursor()
        with self.assertRaises(m.Invalid): m.change(cur,self.state,dict(action="delete",kind="contracts",id=1))
        m.change(cur,self.state,dict(action="cancel",kind="contracts",id=1))
        self.assertIn("ANNULE",cur.calls[0][1])

    def test_pay_records_real_date(self):
        x=contract(self.now,"Clôturé"); x.update(number="F",paid=False)
        self.state["contracts"]=[x]
        cur=Cursor()
        m.change(cur,self.state,dict(action="paid",kind="contracts",id=1))
        self.assertIn("date_paiement=NOW()",cur.calls[0][0])
        x["paid"]=True
        with self.assertRaises(m.Invalid): m.change(cur,self.state,dict(action="paid",kind="contracts",id=1))

if __name__=="__main__": unittest.main()
