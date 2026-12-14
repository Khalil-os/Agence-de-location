"""Démarrage local depuis un double-clic, sans dépendances dans OneDrive."""

import os
import subprocess
import sys
import urllib.error
import urllib.request
import webbrowser
from pathlib import Path

BASE = Path(__file__).resolve().parent
LIB = (
    Path(os.environ["LOCALAPPDATA"])
    / "Motora"
    / f"lib-{sys.version_info.major}.{sys.version_info.minor}"
)
ADDRESS = "http://127.0.0.1:5050/"


def main():
    open_browser = "--sans-navigateur" not in sys.argv
    if "--configurer" not in sys.argv:
        try:
            with urllib.request.urlopen(ADDRESS, timeout=2) as r:
                if b"<title>Connexion" not in r.read(512):
                    raise SystemExit("Le port 5050 est occupé par un autre service.")
            if open_browser:
                webbrowser.open(ADDRESS)
            return
        except urllib.error.HTTPError:
            raise SystemExit("Le port 5050 est occupé.")
        except OSError:
            pass
    sys.path.insert(0, str(LIB))
    if not all(
        (LIB / name).exists() for name in ("flask", "mysql/connector", "waitress")
    ):
        subprocess.run(
            [
                sys.executable,
                "-m",
                "pip",
                "install",
                "--target",
                str(LIB),
                "-r",
                str(BASE / "requirements.txt"),
            ],
            check=True,
        )
    import mysql.connector
    from app import app
    from config import FILE, connect
    from configurer import configure
    from installer import install
    from waitress import create_server

    if "--configurer" in sys.argv:
        configure()
        return
    try:
        if not FILE.exists():
            configure()
            if not FILE.exists():
                return
            install(demo=True)
        with connect() as cn, cn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM motora_factures")
            cur.fetchone()
    except mysql.connector.Error as error:
        print(
            "MySQL",
            error.errno,
            "- Vérifiez le service, les accès et le schéma agence_location.",
        )
        raise SystemExit(1)
    server = create_server(
        app, host="127.0.0.1", port=5050, threads=4, max_request_body_size=131072
    )
    print(
        "Motora ouvert sur",
        ADDRESS,
        "\nGardez cette fenêtre ouverte. Ctrl+C pour arrêter.",
        flush=True,
    )
    if open_browser:
        webbrowser.open(ADDRESS)
    server.run()


if __name__ == "__main__":
    main()
