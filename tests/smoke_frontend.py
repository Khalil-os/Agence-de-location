"""Test navigateur avec serveur HTTP statique et réponses API simulées.
Optionnel : installer playwright et un navigateur Chromium.
Ne remplace pas un test bout-en-bout MySQL.
"""
import json
import os
import shutil
import threading
from datetime import datetime,timedelta
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
now=datetime.now().replace(second=0,microsecond=0)
def stamp(h): return (now+timedelta(hours=h)).isoformat(timespec="minutes")
state={
    "models":[dict(id=1,brand="Renault",model="Clio V",category="Citadine",fuel="Essence",gear="Manuelle",seats=5,price=200)],
    "cars":[dict(id=1,mid=1,plate="TEST-1",km=10550,oil=20000,visit=(now.date()+timedelta(days=90)).isoformat(),since="2024-01-01",color="Blanc",admin="Actif")],
    "phoneCountries":{"MA":212,"FR":33,"US":1},
    "documentTypes":{"CIN_CNIE":"CIN / CNIE","PASSEPORT":"Passeport","CARTE_INTERNATIONALE":"Carte d’identité internationale"},
    "clients":[dict(id=1,first="Rayane",last="Test",documentType="CIN_CNIE",documentNumber="DEMO-1",phone="+212600000000",phoneRegion="MA",nationalPhone="600000000",needsCorrection=False,obtained=(now.date()-timedelta(days=1800)).isoformat(),email=None,address=None,license="TEST",expires=(now.date()+timedelta(days=90)).isoformat())],
    "contracts":[dict(id=1,car=1,client=1,created=stamp(-55),start=stamp(-51),finish=stamp(-3),status="Clôturé",price=200,limit=500,extra=2,late=100,
        number="FAC-DEMO-1",issued=stamp(0),paid=True,paidAt=stamp(0),billedClient="Identité figée · DEMO-1",billedCar="Véhicule figé · TEST-1",
        bill=dict(duration=2,delay=1,excess=50,baseCost=400,delayCost=100,extraCost=100,total=600))],
    "maintenance":[], "alerts":[], "conflicts":[], "version":"version-test"
}
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path=urlsplit(self.path).path
        if path=="/api/state": return self.send_json(dict(state=state,user="demo"))
        if path=="/api/availability": return self.send_json(dict(ids=[1]))
        if path=="/agence": self.path="/index.html"
        return super().do_GET()
    def send_json(self,payload):
        data=json.dumps(payload).encode()
        self.send_response(200);self.send_header("Content-Type","application/json");self.end_headers();self.wfile.write(data)
    def log_message(self,*args): pass

def main():
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=ROOT/"front end"))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    errors=[]
    try:
        with sync_playwright() as p:
            executable=os.environ.get("MOTORA_CHROMIUM") or shutil.which("chromium")
            browser=p.chromium.launch(executable_path=executable,headless=True,args=["--no-sandbox"])
            page=browser.new_page(viewport={"width":1440,"height":1000})
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(f"http://127.0.0.1:{server.server_port}/agence")
            expect(page.get_by_role("heading",name="Tableau de bord")).to_be_visible()
            expect(page.get_by_text("Encaissements du mois")).to_be_visible()
            page.locator('aside button[data-do="go cars"]').click()
            selected_day=(now.date()+timedelta(days=2)).isoformat()
            start, finish = selected_day+"T09:00", selected_day+"T18:00"
            start_field, finish_field = page.locator("#from"), page.locator("#until")
            expect(start_field).to_have_attribute("min", now.date().isoformat()+"T00:00")
            page.select_option("#car-sort", "popular")
            expect(page.locator(".rental-count")).to_have_text("1 location")
            start_field.fill((now.date()-timedelta(days=1)).isoformat()+"T23:59")
            expect(page.locator("#availability-error")).to_contain_text("antérieur à aujourd")
            start_field.fill(start)
            expect(finish_field).to_have_attribute("min", selected_day+"T09:01")
            finish_field.fill(start)
            expect(page.locator("#availability-error")).to_contain_text("strictement antérieures")
            assert not finish_field.evaluate("(e) => e.checkValidity()")
            finish_field.fill(finish)
            expect(start_field).to_have_attribute("max", selected_day+"T17:59")
            expect(page.get_by_text("Disponible sur la période",exact=True)).to_be_visible()
            start_field.fill(selected_day+"T19:00")
            expect(page.locator("#availability-error")).to_contain_text("strictement antérieures")
            assert not start_field.evaluate("(e) => e.checkValidity()")
            start_field.fill(start)
            expect(page.get_by_text("Disponible sur la période",exact=True)).to_be_visible()
            page.get_by_role("button",name="Effacer",exact=True).click()
            expect(start_field).to_have_value("")
            expect(finish_field).to_have_value("")
            page.locator('aside button[data-do="go invoices"]').click()
            page.locator('button[data-do="view invoices 1"]').click()
            expect(page.locator("dialog").get_by_text("Identité figée",exact=False)).to_be_visible()
            expect(page.get_by_text("Réglée le",exact=False)).to_be_visible()
            expect(page.locator("dialog")).to_contain_text("600")
            page.locator('dialog button[title="Fermer"]').click()
            page.locator('aside button[data-do="go maintenance"]').click()
            page.locator('button[data-do="edit maintenance"]').click()
            expect(page.locator('select[name="type"]')).to_be_visible()
            expect(page.locator('select[name="type"] option')).to_have_count(5)
            page.fill('[name="start"]', (now.date()-timedelta(days=1)).isoformat()+"T09:00")
            expect(page.locator('dialog button.primary')).to_be_disabled()
            page.fill('[name="start"]', start)
            expect(page.locator('[name="finish"]')).to_have_attribute("min", selected_day+"T09:01")
            page.fill('[name="finish"]', start)
            expect(page.locator('dialog button.primary')).to_be_disabled()
            page.fill('[name="finish"]', finish)
            expect(page.locator('dialog button.primary')).to_be_enabled()
            page.locator('dialog button[title="Fermer"]').click()
            page.locator('aside button[data-do="go clients"]').click()
            page.locator('button[data-do="edit clients"]').click()
            expect(page.locator('[name="documentNumber"]')).to_be_disabled()
            page.select_option('[name="documentType"]','PASSEPORT')
            expect(page.locator('#document-label')).to_have_text("Numéro de passeport")
            page.fill('[name="documentNumber"]', '00001234')
            expect(page.locator('select[name="phoneRegion"]')).to_have_value("MA")
            expect(page.locator('input[name="nationalPhone"]')).to_have_attribute("maxlength","12")
            page.locator('select[name="phoneRegion"]').select_option("FR")
            expect(page.locator('input[name="nationalPhone"]')).to_have_attribute("maxlength","13")
            page.locator('input[name="first"]').fill("Ray2")
            assert not page.locator('input[name="first"]').evaluate("(e) => e.checkValidity()")
            page.locator('input[name="first"]').fill("Élodie")
            assert page.locator('input[name="first"]').evaluate("(e) => e.checkValidity()")
            issued = page.locator('input[name="obtained"]')
            issued.fill((now.date()-timedelta(days=365)).isoformat())
            expect(page.locator('dialog button.primary')).to_be_disabled()
            expect(page.locator('#hint')).to_contain_text('2 ans')
            issued.fill((now.date()-timedelta(days=850)).isoformat())
            expect(page.locator('dialog button.primary')).to_be_enabled()
            page.locator('dialog button[title="Fermer"]').click()
            page.locator('aside button[data-do="go contracts"]').click()
            page.locator('button[data-do="edit contracts"]').click()
            expect(page.locator('select[name="client"]')).to_be_visible()
            page.locator('dialog button[title="Fermer"]').click()
            page.locator('aside button[data-do="go calendar"]').click()
            yesterday=(now.date()-timedelta(days=1)).isoformat()
            past=page.locator(f'button[data-past-day="{yesterday}"]')
            expect(past.first).to_be_disabled()
            expect(page.locator(f'button[data-do="book 1 {yesterday}"]')).to_have_count(0)
            selected=(now.date()+timedelta(days=2)).isoformat()
            page.locator(f'button[data-do="book 1 {selected}"]').click()
            expect(page.locator('input[name="start"]')).to_have_value(selected+'T09:00')
            expect(page.locator('input[name="finish"]')).to_have_value(selected+'T18:00')
            expect(page.locator('dialog button.primary')).to_be_enabled()
            expect(page.locator('#hint')).to_contain_text('1 jour')
            expect(page.locator('input[name="start"]')).to_have_attribute('min',now.date().isoformat()+'T00:00')
            page.locator('input[name="start"]').fill(yesterday+'T09:00')
            expect(page.locator('dialog button.primary')).to_be_disabled()
            expect(page.locator('#hint')).to_contain_text('antérieur à aujourd’hui')
            page.locator('input[name="start"]').fill(selected+'T09:00')
            expect(page.locator('dialog button.primary')).to_be_enabled()

            page.locator('input[name="finish"]').fill(selected+'T09:00')
            expect(page.locator('dialog button.primary')).to_be_disabled()
            expect(page.locator('#hint')).to_contain_text('strictement après')
            page.locator('input[name="finish"]').fill(selected+'T18:00')
            expect(page.locator('dialog button.primary')).to_be_enabled()
            assert not errors,errors
            browser.close()
        print("PASS : tableau de bord, recherche serveur simulée, facture figée et formulaire maintenance.")
    finally: server.shutdown()

if __name__=="__main__":main()
