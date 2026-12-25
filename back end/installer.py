"""Installation explicite. Ne supprime aucune table et n'écrase aucune donnée."""

import argparse
from pathlib import Path

from config import DATABASE, FILE, connect
from configurer import configure
from sql_scripts import statements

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
    for statement in statements(path.read_text(encoding="utf-8-sig")):
        cur.execute(statement)


def migrate_identity(cur):
    cur.execute("SHOW COLUMNS FROM client")
    fields = {row[0] for row in cur.fetchall()}
    if {"type_piece", "numero_piece"} <= fields and "cin" not in fields:
        return
    if "cin" not in fields or fields.intersection({"type_piece", "numero_piece"}):
        raise RuntimeError("Schéma des pièces d’identité inattendu. Vérifiez la table client.")
    execute_file(cur, BASE / "05_pieces_identite.sql")


def install(demo=False):
    with connect(schema=None) as cn, cn.cursor() as cur:
        execute_file(cur, BASE / "Creation du database.sql")
        cur.execute("USE agence_location_v2")
        cur.execute("SHOW TABLES")
        missing = set(TABLES) - {r[0].lower() for r in cur.fetchall()}
        if missing:
            raise RuntimeError("Schéma incomplet : " + ", ".join(sorted(missing)))
        cur.execute("SHOW COLUMNS FROM facture LIKE 'date_paiement'")
        if not cur.fetchone():
            raise RuntimeError("Version de schéma incompatible; ne pas écraser la base.")
        # Migration non destructive : la date des anciens permis n'est pas connue.
        # Les triggers imposent une date pour toute écriture postérieure.
        cur.execute("SHOW COLUMNS FROM client LIKE 'date_obtention_permis'")
        if not cur.fetchone():
            cur.execute("ALTER TABLE client ADD COLUMN date_obtention_permis DATE NULL AFTER numero_permis")
            print("Migration clients : renseignez les dates d’obtention des anciennes fiches.")
        cur.execute("SHOW COLUMNS FROM vehicule WHERE Field='reparation_requise'")
        if not cur.fetchall():
            cur.execute("ALTER TABLE vehicule ADD COLUMN reparation_requise TINYINT NOT NULL "
                        "DEFAULT 0 CHECK (reparation_requise IN (0,1)) AFTER date_prochaine_visite")
        migrate_identity(cur)
        # Exécuter uniquement en mode installation, serveur arrêté.
        execute_file(cur, BASE / "03_vues_alertes.sql")
        cur.execute("SHOW TRIGGERS")
        expected = {"motora_alerte_insert", "motora_alerte_update", "motora_vehicule_guard",
                    "motora_facture_guard", "motora_contrat_guard", "motora_client_insert",
                    "motora_client_update", "motora_contrat_insert"}
        if not expected <= {row[0] for row in cur.fetchall()}:
            raise RuntimeError("Déclencheurs incomplets; relancez l'installation avec les droits TRIGGER.")
        execute_file(cur, BASE / "04_migration_demo.sql")
        cur.execute("SELECT COUNT(*) FROM client WHERE date_obtention_permis IS NULL "
                    "OR DATE_ADD(date_obtention_permis, INTERVAL 2 YEAR) > CURDATE()")
        print("Permis à vérifier ou de moins de deux ans :", cur.fetchone()[0])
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
        verify(cn)


def verify(cn):
    """Contrôle des objets sans écriture, utilisable avec le compte applicatif."""
    with cn.cursor() as cur:
        cur.execute("SELECT reparation_requise FROM vehicule LIMIT 0")
        cur.fetchall()
        cur.execute("SELECT date_obtention_permis, type_piece, numero_piece FROM client LIMIT 0")
        cur.fetchall()
        cur.execute("SELECT id_facture,date_paiement,montant_location FROM facture LIMIT 0")
        cur.fetchall()
        cur.execute("SELECT date_debut_reelle FROM maintenance LIMIT 0")
        cur.fetchall()
        cur.execute("SELECT alerte_ouverte FROM alerte LIMIT 0")
        cur.fetchall()
        for name in ("motora_parc","motora_factures","motora_suivi_maintenance"):
            cur.execute("SELECT * FROM " + name + " LIMIT 0")
            cur.fetchall()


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
