"""Test navigateur optionnel (Playwright/Chromium), API simulée."""
from smoke_frontend import Handler, ROOT, state, stamp
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os
import shutil

def main():
    state["cars"].append(dict(state["cars"][0], id=2, plate="TEST-2"))
    common = dict(client=1, created=stamp(-5), start=stamp(-1), finish=stamp(1),
                  price=200, limit=500, extra=2, late=100)
    state["contracts"].extend([
        dict(common,id=2,car=1,status="Planifié"),
        dict(common,id=3,car=2,status="En cours", departure=dict(
            time=stamp(-1),km=10550,level=100,outside="Bon état",inside="Propre"))
    ])
    server = ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=ROOT/"front end"))
    Thread(target=server.serve_forever,daemon=True).start()
    errors = []
    try:
        with sync_playwright() as p:
            executable = os.environ.get("MOTORA_CHROMIUM") or shutil.which("chromium")
            browser = p.chromium.launch(executable_path=executable,headless=True,args=["--no-sandbox"])
            page = browser.new_page(viewport={"width":1440,"height":1000})
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(f"http://127.0.0.1:{server.server_port}/agence")
            expect(page.get_by_role("heading",name="Tableau de bord")).to_be_visible()
            page.locator('aside button[data-do="go contracts"]').click()
            def options(key):
                return page.locator(f'dialog select[name="{key}"] option').all_text_contents()
            page.locator('[data-do="view contracts 2"]').first.click()
            page.locator('dialog button[data-do="start contracts 2"]').click()
            expect(page.get_by_role("heading",name="État des lieux de départ")).to_be_visible()
            outside, inside = options("outside"), options("inside")
            assert outside == ["Choisir…","Bon état","Rayure","Bosse","Vitre cassée","Accident","Autre dommage"]
            assert inside == ["Choisir…","Bon état","Tache","Siège déchiré","Équipement cassé","Autre dommage"]
            for key in ("outside","inside"):
                expect(page.locator(f'dialog select[name="{key}"]')).to_have_attribute("required","")
                expect(page.locator(f'dialog select[name="{key}"]')).to_have_value("")
            page.locator('dialog select[name="outside"]').select_option("Rayure")
            page.locator('dialog select[name="inside"]').select_option("Bon état")
            expect(page.locator("#hint")).to_contain_text("Dommage déjà présent")
            expect(page.locator("dialog button.primary")).to_have_text("Valider")
            screenshot = os.environ.get("MOTORA_INSPECTION_SCREENSHOT")
            if screenshot:
                page.screenshot(path=str(Path(screenshot)))
            page.locator('dialog button[title="Fermer"]').click()
            page.locator('[data-do="view contracts 3"]').first.click()
            page.locator('dialog button[data-do="finish contracts 3"]').click()
            expect(page.get_by_role("heading",name="État des lieux de retour")).to_be_visible()
            assert options("outside") == outside
            assert options("inside") == inside
            page.locator('dialog select[name="inside"]').select_option("Tache")
            expect(page.locator("#hint")).to_contain_text("immobilisé après facturation")
            expect(page.locator("dialog button.primary")).to_have_text("Clôturer et facturer")
            assert not errors, errors
            browser.close()
        print("PASS : les deux formulaires réels utilisent les mêmes listes et leurs boutons métier respectifs.")
    finally:
        server.shutdown()

if __name__ == "__main__":
    main()
