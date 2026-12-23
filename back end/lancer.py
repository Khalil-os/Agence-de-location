"""Lanceur Windows : venv propre au projet, données de démonstration sur demande."""
import hashlib
import os
import subprocess
import sys
import urllib.request
import webbrowser
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
VENV = ROOT / ".venv"
ADDRESS = "http://127.0.0.1:5050/"
REQ = BASE / "requirements.txt"

def bootstrap():
    exe = VENV / "Scripts/python.exe"
    if not exe.exists():
        subprocess.run([sys.executable, "-m", "venv", str(VENV)], check=True)
    digest = hashlib.sha256(REQ.read_bytes()).hexdigest()
    stamp = VENV / ".requirements-sha256"
    if not stamp.exists() or stamp.read_text() != digest:
        subprocess.run([str(exe), "-m", "pip", "install", "-r", str(REQ)], check=True)
        subprocess.run([str(exe), "-m", "pip", "check"], check=True)
        stamp.write_text(digest)
    raise SystemExit(subprocess.call([str(exe), str(__file__), "--venv", *sys.argv[1:]]))

def main():
    if "--venv" not in sys.argv:
        bootstrap()
    open_browser = "--sans-navigateur" not in sys.argv
    setup = "--init" in sys.argv or "--demo" in sys.argv
    configuring = "--configurer" in sys.argv
    try:
        with urllib.request.urlopen(ADDRESS+"health", timeout=2) as response:
            if b"motora-v2" not in response.read():
                raise SystemExit("Le port 5050 est occupé par un autre service.")
        if setup or configuring:
            raise SystemExit("Arrêtez Motora avant cette opération.")
        if open_browser:
            webbrowser.open(ADDRESS)
        return
    except urllib.error.HTTPError:
        raise SystemExit("Le port 5050 est occupé par un autre service.")
    except OSError:
        pass

    import mysql.connector
    from app import app, start_alert_worker
    from config import FILE, connect
    from configurer import configure
    from installer import install, verify
    from waitress import create_server

    if configuring:
        configure()
        return
    try:
        if not FILE.exists():
            configure()
            if not FILE.exists():
                return
            if not setup:
                try:
                    with connect() as cn:
                        verify(cn)
                except (mysql.connector.Error, RuntimeError):
                    setup = True
        if setup:
            install(demo="--demo" in sys.argv)
        with connect() as cn:
            verify(cn)
    except (mysql.connector.Error, RuntimeError) as error:
        print("Installation/connexion impossible :", error)
        print("Vérifiez MySQL, les droits et le schéma. Relancez avec --init après correction.")
        raise SystemExit(1)
    server = create_server(app, host="127.0.0.1", port=5050, threads=4, max_request_body_size=131072)
    start_alert_worker()
    print("Motora v2 :", ADDRESS, "\nCtrl+C pour arrêter.", flush=True)
    if open_browser:
        webbrowser.open(ADDRESS)
    server.run()

if __name__ == "__main__":
    main()
