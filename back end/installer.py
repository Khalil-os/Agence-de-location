"""Installation explicite. Ne supprime aucune table et n'écrase aucune donnée."""

import argparse
from pathlib import Path

from config import DATABASE, FILE, connect
from configurer import configure

BASE = Path(__file__).resolve().parents[1] / "database"
TABLES = [
    "modele",
    "client",
    "vehicule",
    "contrat",
    "etat_des_lieux",
    "maintenance",
    "penalite",
    "facture",
    "alerte",
]


def execute_file(cur, path):
    delimiter, statement = ";", ""
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        if not line.strip() or line.lstrip().startswith("--"):
            continue
        if line.startswith("DELIMITER "):
            delimiter = line.split()[1]
            continue
        statement += line.rstrip() + "\n"
        if statement.strip().endswith(delimiter):
            cur.execute(statement.strip()[: -len(delimiter)])
            statement = ""
    if statement.strip():
        raise ValueError("Instruction SQL incomplète")


def install(demo=False):
    with connect(schema=None) as cn, cn.cursor() as cur:
        cur.execute(
            "SELECT schema_name FROM information_schema.schemata WHERE schema_name=%s",
            (DATABASE,),
        )
        if not cur.fetchone():
            execute_file(cur, BASE / "Creation du database.sql")
        cur.execute("USE agence_location")
        cur.execute("SHOW TABLES")
        missing = set(TABLES) - {r[0].lower() for r in cur.fetchall()}
        if missing:
            raise RuntimeError("Schéma incomplet : " + ", ".join(sorted(missing)))
        execute_file(cur, BASE / "03_vues_alertes.sql")
        if demo:
            execute_file(cur, BASE / "02_insert.sql")
            cur.execute("SELECT @vide")
            print(
                "Exemples insérés."
                if cur.fetchone()[0]
                else "Base déjà remplie, aucune insertion."
            )
        for table in TABLES:
            cur.execute("SELECT COUNT(*) FROM " + table)
            print(table, cur.fetchone()[0])
        cn.commit()


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--demo", action="store_true")
    options = args.parse_args()
    if not FILE.exists():
        configure()
    if FILE.exists():
        install(options.demo)
    else:
        raise SystemExit("Configuration annulée.")
